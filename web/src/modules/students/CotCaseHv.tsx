import { useState } from 'react';
import { KhungTrongCot } from '../../ui/KhungPanel.tsx';
import { xepCase, type SkillBoardRow } from '../cases/SkillBoard.tsx';
import { NganCase, type DaXoaCase } from './NganCase.tsx';
import { DaiDaXoa } from '../cases/TaiCho.tsx';
import { invalidate } from '../../lib/api.ts';
import { ChipSos } from '../../ui/ChipSos.tsx';
import { NhanTrangThai } from '../../ui/ui.tsx';
import { DauQuaHan, LOP_MUC_HAN } from '../../ui/Nhan.tsx';
import { IconGap, IconNguoi } from '../../ui/BieuTuong.tsx';
import { useSession } from '../../lib/session.tsx';
import { useDienThoai } from '../../ui/TheDong.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { deadlineView, ngayNgan, type DeadlineKind } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';

/** Mở một Case trong cột (Việc của tôi, chart): `n` đổi → khối Case dựng lại đúng view (`viec`) / cuộn tới PA (`paId`). */
export type MoCot = { caseId: number; paId?: number; viec?: 'ghi-ket-qua' | 'them-pa' | 'xac-nhan' | 'xac-nhan-pa'; n: number };

type CaseCard = SkillBoardRow['cases'][number];
type Dong = { c: CaseCard; r: SkillBoardRow };
const dong = (c: CaseCard) => c.status === 'done' || c.trangThaiV4.t === 'da-huy';

/**
 * CASE & PHƯƠNG ÁN — cột phải hồ sơ HV (U02, mockup `thiet-ke/audit-0311/u02-ho-so-hv.html`, UA-Q1 / N33 ①): mỗi Case MỘT dòng tóm tắt (thẻ kỹ năng · tên · SOS ·
 * hạn | thẻ điểm MT · PA · phụ trách) đọc từ bảng kỹ năng đã nạp — không gọi thêm. Xếp: việc của người xem → quá hạn → còn lại; Case của người xem (hoặc Case duy nhất)
 * mở sẵn, bấm dòng mở / gập, mở nhiều được; Case đã đóng / huỷ gập "n Case đã đóng". Case mở = Ngăn Case đặt THẲNG trong cột (`KhungTrongCot`, giữ mọi thao tác)
 * — chỉ Case đang mở mới gọi `/cases/:id`. Nút việc của người xem ở dòng tóm tắt (một việc một chỗ).
 */
export function CotCaseHv({ rows, tenKn, mo, hocVien, lop, onReport, onChanged, onMoNgan, daThi = false, khongXem = false }: {
  rows: SkillBoardRow[]; tenKn: string; mo: MoCot | null; hocVien: string; lop?: string | null;
  onReport?: (category: string) => void; onChanged: () => void;
  /** GD-7 (③ K8a): điện thoại — bấm dòng Case mở Ngăn Case toàn màn (nơi gọi), không bung Case trong trang. */
  onMoNgan?: (caseId: number) => void;
  /** A3-21 · N46 (③ K9a): em đã có KQ thi thật — việc Case / PA không còn (máy chủ ẩn): một câu đầu cột, ô hạn trống; Case vẫn hiện (dữ liệu giữ). */
  daThi?: boolean;
  /** K6-07 (N57 · N63 ⑤): vai không xem Case / PA (BPXL) — máy chủ không trả Case; câu nói rõ thay "Không có Case.". */
  khongXem?: boolean;
}) {
  const toi = useSession().session?.user?.id ?? null;
  const { homNay } = useNgayNghiepVu();
  /* ③ K8a: 375 = danh sách dòng gọn (kỹ năng · tên · SOS · PA · người · hạn ›), bấm mở Case toàn màn; ≥ 640 giữ mở tại chỗ. */
  const ngan = useDienThoai() && !!onMoNgan;
  /* Huỷ form trong một khối → dựng lại khối đó ở view Case (chuỗi view của Ngăn Case là cục bộ). */
  const [lai, setLai] = useState<Record<number, number>>({});
  /* Lần mở (`mo.n`) đã đóng — dựng lại không mở form lần nữa. */
  const [daDong, setDaDong] = useState<Record<number, number>>({});
  /* Bấm dòng: mở / gập do tay (thắng mặc định). Nút việc ở dòng: mở Case thẳng view việc. */
  const [tay, setTay] = useState<Record<number, boolean>>({});
  const [moDong, setMoDong] = useState(false);
  /* P1 G2-01: Case vừa xoá — dải "Đã xoá … Hoàn tác" giữ ĐÚNG chỗ dòng Case (`i`) 10 giây dù danh sách đã tải lại (Case rời `rows`), như Xoá PA / panel Case. */
  const [vuaXoa, setVuaXoa] = useState<{ id: number; i: number; x: DaXoaCase }[]>([]);
  const boXoa = (id: number) => setVuaXoa((ds) => ds.filter((v) => v.id !== id));
  const daXoaIds = new Set(vuaXoa.map((v) => v.id));
  const theoCase = new Map(rows.flatMap((r) => r.cases.map((c) => [c.id, r] as const)));
  const cuaToi = (c: CaseCard) => !!toi && c.nguoiLam?.id === toi && !!c.viecTiep;
  const thu = (c: CaseCard) => (cuaToi(c) ? 0 : c.trangThaiV4.t === 'qua-han' ? 1 : 2);
  const tat = xepCase(rows.flatMap((r) => r.cases)).filter((c) => !daXoaIds.has(c.id));
  const dangMo: Dong[] = tat.filter((c) => !dong(c)).sort((a, b) => thu(a) - thu(b)).map((c) => ({ c, r: theoCase.get(c.id)! }));
  const daDongDs: Dong[] = tat.filter(dong).map((c) => ({ c, r: theoCase.get(c.id)! }));
  /* Case duy nhất mở sẵn chỉ với người làm được việc ở Case (vai xem TVV / CX: không Case nào mở sẵn — U02 dòng 15). */
  const moSan = (c: CaseCard) => cuaToi(c) || (dangMo.length === 1 && c.canEdit);
  const mot = rows.length === 1 ? rows[0] : null;
  const yeuCau = mo;

  const veDong = ({ c, r }: Dong) => {
    const ep = yeuCau?.caseId === c.id && daDong[c.id] !== yeuCau.n ? yeuCau : null;
    const moRa = !ngan && (!!ep || (tay[c.id] ?? (!dong(c) && moSan(c))));
    const v = c.viecTiep;
    const han = !daThi && !dong(c) && v?.han && v.loaiHan && homNay ? deadlineView({ kind: v.loaiHan as DeadlineKind, due: v.han, today: homNay }) : null;
    const pa = c.plans.find((x) => x.status === 'started' || x.status === 'planned') ?? null;
    /* Rà ngoài 01 B3: gập khi đang mở theo yêu cầu (ep) phải tiêu yêu cầu đó, không thì `!!ep` giữ Case mở. Yêu cầu mới (`mo.n` khác) vẫn mở đúng PA. */
    const bat = () => {
      if (ngan) return onMoNgan!(c.id);
      if (ep && moRa) setDaDong((x) => ({ ...x, [c.id]: ep.n }));
      setTay((x) => ({ ...x, [c.id]: !moRa }));
    };
    /* Ảnh chủ SP 06/12 ② (xau-thi-sua-luon): ≥ 740 các cột CO GIÃN theo tỉ lệ hết bề ngang (tên · PA · người), trạng thái rộng đúng chip (không đè chữ PA).
       B12 (mockup audit-ui 08/11, M10): tách trường — trạng thái = viên · PA = chữ mờ · người = chữ mờ + biểu tượng · hạn = cột phải. Bỏ tình trạng PA
       ("đã lên kế hoạch") vì trạng thái Case đã nói (rê chuột vẫn đọc được). Khung ≥ 640 px: mỗi trường một cột; hẹp hơn: dòng 2 gói lại. */
    const nguoi = !dong(c) && c.nguoiLam?.ten ? (c.nguoiLam.id && c.nguoiLam.id === toi ? t('bạn') : c.nguoiLam.id ? c.nguoiLam.ten : dich(c.nguoiLam.ten)) : null;
    const chuHan = dong(c) ? null
      : han && v?.han ? <span title={han.text} className={`inline-flex items-center whitespace-nowrap text-[13px] tabular-nums ${LOP_MUC_HAN[han.quaHan ? 'qua' : han.ganHan ? 'sap' : 'xa']}`}>{han.quaHan && <DauQuaHan />}{ngayNgan(v.han)}</span> : null;   // chủ SP 24/11: chỉ ngày tô màu
    /* #3 (G2-04): mọi PA đã khép mà Case chưa xong → "n PA xong · chờ Hoàn thành" (không phải "Chưa có PA"). */
    const ten = c.tenSos ? dich(r.label) : c.title;
    const chuPa = pa ? `PA ${pa.name}` : dong(c) ? null : c.plans.length ? t('{n} PA xong · chờ Hoàn thành', { n: c.plans.length }) : t('Chưa có PA');
    return (
      <div key={c.id} id={`case-${c.id}`} className="border-t px-4 first:border-t-0" style={{ borderColor: 'var(--line)' }}>
        <div className={`grid min-h-[52px] grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-x-2.5 py-1.5 [@container(min-width:740px)]:grid-cols-[34px_minmax(0,1.3fr)_max-content_minmax(0,1.5fr)_minmax(0,.8fr)_96px_24px] [@container(min-width:740px)]:gap-x-3 ${dong(c) ? 'opacity-[.85]' : ''}`}>
          <span className="the-kn dac self-start mt-[3px] [@container(min-width:740px)]:mt-0 [@container(min-width:740px)]:self-center">{r.short}</span>
          <button type="button" aria-expanded={ngan ? undefined : moRa} onClick={bat}
            className={`flex min-h-[44px] min-w-0 appearance-none flex-wrap items-center gap-x-2 gap-y-0.5 border-0 bg-transparent p-0 text-left [@container(min-width:740px)]:col-span-4 [@container(min-width:740px)]:grid [@container(min-width:740px)]:grid-cols-subgrid`}>
            {/* Ảnh chủ SP 06/12 ②: tên tối đa 2 dòng (đủ tên ở title); "[SOS n]" cuối tên bỏ khi đã có chip SOS cạnh tên (cùng nghĩa). */}
            <b className="flex basis-full items-center gap-2 text-[14px] font-semibold text-slate-100" title={ten}>
              <span className="line-clamp-2 min-w-0 [overflow-wrap:anywhere]">{c.sosLevel ? ten.replace(/\s*\[SOS \d\]\s*$/, '') : ten}</span>
              {c.sosLevel ? <span className="shrink-0"><ChipSos muc={c.sosLevel} hienKyNang={false} tinh /></span> : null}
            </b>
            {/* A3-09 (③ K9e): ≥ 640 cột cố định trạng thái │ PA │ người (PA dài xuống dòng trong cột); 375 trạng thái + PA một hàng. */}
            <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 [@container(min-width:740px)]:contents">
              <span className="shrink-0"><NhanTrangThai cham t={c.trangThaiV4.t} chu={dich(c.trangThaiV4.chu)} /></span>
              <span className="min-w-0 basis-full text-[13px] leading-snug text-dim [@container(min-width:740px)]:basis-auto" title={pa ? `PA ${pa.name} · ${dich(pa.statusLabel).toLowerCase()}` : chuPa ?? undefined}>{chuPa}</span>
            </span>
            <span className="inline-flex min-w-0 items-center gap-1 text-[13px] text-dim">{nguoi && <><IconNguoi /><span className="min-w-0">{nguoi}</span></>}</span>
            {/* Khung hẹp (375): hạn đi cùng dòng chi tiết để tên + SOS có đủ chỗ; khung rộng: cột hạn riêng bên phải. */}
            {chuHan && <span className="[@container(min-width:740px)]:hidden">{chuHan}</span>}
          </button>
          <span className={`flex items-center gap-2 [@container(min-width:740px)]:contents`}>
            <span className="hidden [@container(min-width:740px)]:inline-flex">{chuHan}</span>
            {ngan ? <span aria-hidden className="w-6 text-center text-[16px] text-faint">›</span>
              : <button type="button" className="mui-pa" aria-label={moRa ? t('Gập Case') : t('Mở Case')} aria-expanded={moRa} onClick={bat}><IconGap mo={moRa} /></button>}
          </span>
        </div>
        {moRa && (
          <div className="cs-mo">
            <KhungTrongCot.Provider value>
              <NganCase key={`${c.id}:${ep?.n ?? 0}:${lai[c.id] ?? 0}`} caseId={c.id} paId={ep?.paId} viec={ep?.viec} hocVien={hocVien} lop={lop}
                onClose={() => { if (ep) { setDaDong((x) => ({ ...x, [c.id]: ep.n })); setTay((x) => ({ ...x, [c.id]: true })); } setLai((x) => ({ ...x, [c.id]: (x[c.id] ?? 0) + 1 })); }} onChanged={onChanged}
                onDoiChu={() => {}} /* S5: lưu chữ tại chỗ — `ThanCase.nhan` đã làm mới đúng hồ sơ + thẻ kỹ năng của em */
                onDaXoa={(x) => setVuaXoa((ds) => [...ds, { id: c.id, i: Math.max(0, dangMo.findIndex((d) => d.c.id === c.id)), x }])} />
            </KhungTrongCot.Provider>
          </div>
        )}
      </div>
    );
  };

  const daiXoa = (v: (typeof vuaXoa)[number]) => (
    <div key={`xoa-${v.id}`} className="border-t px-4 py-3 first:border-t-0" style={{ borderColor: 'var(--line)' }}>
      <DaiDaXoa chu={<>{t('Đã xoá Case')} <b>{v.x.ten}</b>{v.x.soPa ? ` ${t('cùng {n} PA', { n: v.x.soPa })}` : ''}</>} thungRacId={v.x.thungRacId}
        onKhoiPhuc={() => { boXoa(v.id); invalidate('/my-work'); onChanged(); }} onHet={() => boXoa(v.id)}
        phu={t('Việc của Case này cũng rời danh sách.')} />
    </div>
  );
  const hangMo = dangMo.map(veDong);
  for (const v of [...vuaXoa].sort((a, b) => a.i - b.i)) hangMo.splice(Math.min(v.i, hangMo.length), 0, daiXoa(v));
  return (
    <section className="card flex min-w-0 flex-col overflow-hidden [container-type:inline-size]" aria-label={t('Case & phương án · {kn}', { kn: tenKn })}>
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 border-b px-4 py-3" style={{ borderColor: 'var(--line)' }}>
        <h2 className="m-0 text-[16px] font-bold text-slate-100">{mot ? t('Case & phương án · {kn}', { kn: tenKn }) : t('Case & phương án')}</h2>
        {dangMo.length > 0 && <span className="the-phu"><b>{dangMo.length}</b> {t('đang mở')}</span>}
      </div>
      {daThi && dangMo.length > 0 && <p className="m-0 border-b px-4 py-2.5 text-[13px] text-dim" style={{ borderColor: 'var(--line)', background: 'var(--surface-2)' }}>{t('Đã có KQ thi thật · không còn việc Case / PA')}</p>}
      {!dangMo.length && vuaXoa.length > 0 && <div>{vuaXoa.map(daiXoa)}</div>}
      {!dangMo.length && !daDongDs.length ? (
        <p className="m-0 flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-4 text-[14px] text-slate-400">
          {khongXem ? t('Bạn không có quyền xem Case / PA của học viên này.') : mot ? t('Không có Case {kn}.', { kn: tenKn }) : t('Không có Case.')}
          {mot && onReport && <button type="button" className="btn btn-sm max-sm:min-h-[44px]" onClick={() => onReport(mot.category)}>{t('+ Case cho {label}', { label: dich(mot.label) })}</button>}
        </p>
      ) : (
        <>
          {dangMo.length > 0 ? <div>{hangMo}</div> : (
            <p className="m-0 flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 text-[14px] text-slate-400">
              {mot ? t('Không có Case {kn} đang mở.', { kn: tenKn }) : t('Không có Case đang mở.')}
              {mot && onReport && <button type="button" className="btn btn-sm max-sm:min-h-[44px]" onClick={() => onReport(mot.category)}>{t('+ Case cho {label}', { label: dich(mot.label) })}</button>}
            </p>
          )}
          {daDongDs.length > 0 && (
            <>
              <button type="button" aria-expanded={moDong} onClick={() => setMoDong(!moDong)}
                className="flex min-h-[44px] w-full appearance-none items-center gap-2 border-0 border-t bg-transparent px-4 py-3 text-left text-[14px] font-semibold text-slate-400 hover:text-slate-200"
                style={{ borderColor: 'var(--line-strong)' }}>
                <IconGap mo={moDong} />{t('{n} Case đã đóng', { n: daDongDs.length })}
              </button>
              {(moDong || daDongDs.some((x) => x.c.id === yeuCau?.caseId)) && <div className="border-t" style={{ borderColor: 'var(--line)' }}>{daDongDs.map(veDong)}</div>}
            </>
          )}
        </>
      )}
    </section>
  );
}
