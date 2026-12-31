import { useRef, useState } from 'react';
import { HienLaiPanel, KhungTrongCot } from '../../ui/KhungPanel.tsx';
import { xepCase, type SkillBoardRow } from '../cases/SkillBoard.tsx';
import { NganCase, type DaXoaCase } from './NganCase.tsx';
import { DaiDaXoa } from '../cases/TaiCho.tsx';
import { invalidate } from '../../lib/api.ts';
import { fmtBand } from '../../lib/format.ts';
import { NhanTrangThai } from '../../ui/ui.tsx';
import { CaseMo, DauQuaHan, LOP_MUC_HAN, NhanS } from '../../ui/Nhan.tsx';
import { NutXemThem } from '../../ui/PhanTrang.tsx';
import { useSession } from '../../lib/session.tsx';
import { useDienThoai } from '../../ui/TheDong.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { lopMuc } from '../../ui/TyLe.tsx';
import { CHU_CASE_MO, chuPhanTram, mucDiemThuong, type MucSo, deadlineView, luotMoCase, ngayNgan, tenBaiThuong, tuanLich, type DeadlineKind } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import type { LuotD } from './hoSo/duLieuKn.ts';

/** Mở một Case trong cột (Việc của tôi, chart): `n` đổi → khối Case dựng lại đúng view (`viec`) / cuộn tới PA (`paId`). */
export type MoCot = { caseId: number; paId?: number; viec?: 'ghi-ket-qua' | 'them-pa' | 'xac-nhan' | 'xac-nhan-pa'; n: number };

export type CaseCard = SkillBoardRow['cases'][number];
type Dong = { c: CaseCard; r: SkillBoardRow };
export const dong = (c: CaseCard) => c.status === 'done' || c.trangThaiV4.t === 'da-huy';

/** Quá số này thì Case đã đóng gập bớt, bấm "Xem thêm". */
const DONG_HIEN = 3;
type DiemO = { ten: string; chu: string; thieu: string | null; tren: boolean; iso: string; /** N590: lớp thường, theo ngưỡng của lượt. */ muc: MucSo | null };

/** Điểm của kỹ năng lúc mở Case và ở lần đo mới nhất sau đó (Case đã đóng: tới ngày đóng). Case không gắn lượt nào thì không có. */
function diemCase(c: CaseCard, kn: string, attempts: LuotD[], ratio: boolean): { mo: DiemO | null; sau: DiemO | null } {
  const ds = attempts.filter((a) => a.weekStart && a.status !== 'cancelled').sort((x, y) => x.weekStart!.localeCompare(y.weekStart!) || x.attemptNo - y.attemptNo)
    .flatMap((a) => {
      const o = ratio ? a.skills?.find((x) => x.skill === kn) : null;
      const v = ratio ? (o?.score != null && o.total ? (100 * o.score) / o.total : null) : a.diemKn?.[kn] ?? null;
      if (v == null) return [];
      const kv = ratio ? (a.nguongDat ? a.nguongDat * 100 : null) : a.expectation ?? null, d = kv == null ? 0 : kv - v;
      return [{ a, o: { ten: ratio ? tenBaiThuong(attempts, a) : `MT${a.attemptNo}`, chu: ratio ? chuPhanTram(v) : fmtBand(v)!, thieu: d > 0 ? `-${ratio ? chuPhanTram(d) : fmtBand(d)}` : null, tren: d < 0, iso: a.weekStart!, muc: ratio ? mucDiemThuong(v / 100, a.nguongDat, a.mocNguong) : null } }];
    });
  const mo = luotMoCase(c), i = mo ? ds.findIndex(({ a }) => mo.attemptNo === a.attemptNo && mo.attemptKind === a.kind) : -1;
  if (i < 0) return { mo: null, sau: null };
  return { mo: ds[i].o, sau: ds.slice(i + 1).filter((x) => !dong(c) || !c.closedOn || x.o.iso <= c.closedOn).at(-1)?.o ?? null };
}

/** Mọi trường của một Case ở dạng để vẽ — cột Case (tab Học thuật). */
export function tinhCase(c: CaseCard, r: SkillBoardRow, { attempts, ratio, homNay, toi, daThi = false }: { attempts: LuotD[]; ratio: boolean; homNay: string; toi: number | null; daThi?: boolean }) {
  const v = c.viecTiep;
  const han = !daThi && !dong(c) && v?.han && v.loaiHan && homNay ? deadlineView({ kind: v.loaiHan as DeadlineKind, due: v.han, today: homNay, ky: v.ky }) : null;
  const pa = c.plans.find((x) => x.status === 'started' || x.status === 'planned') ?? null;
  const nguoi = dong(c) ? c.plans.find((p) => p.performer)?.performer ?? null : c.nguoiLam?.ten ? (c.nguoiLam.id && c.nguoiLam.id === toi ? t('bạn') : c.nguoiLam.id ? c.nguoiLam.ten : dich(c.nguoiLam.ten)) : null;
  const chuHan = han && v?.han ? <span title={han.text} className={`inline-flex items-center tabular-nums ${LOP_MUC_HAN[han.quaHan ? 'qua' : han.ganHan ? 'sap' : 'xa']}`}>{han.quaHan && <DauQuaHan />}{ngayNgan(v.han)}</span> : null;   // chủ SP 24/11: chỉ ngày tô màu
  const ten = c.tenSos ? dich(r.label) : c.title;
  const lyDo = c.issueLabel ? dich(c.issueLabel) : c.title.replace(/\s*\[SOS \d\]\s*$/, '');
  /* #3 (G2-04): mọi PA đã khép mà Case chưa xong → "n PA xong · chờ Hoàn thành" (không phải "Chưa có PA"). */
  const paHien = pa ?? (dong(c) ? c.plans.at(-1) ?? null : null);
  const chuPa = paHien ? paHien.name : dong(c) ? '–' : c.plans.length ? t('{n} PA xong · chờ Hoàn thành', { n: c.plans.length }) : t('Chưa có PA');
  const phuPa = !dong(c) && pa?.mocChu && !pa.name.includes(pa.mocChu) ? dich(pa.mocChu) : null;
  const d = diemCase(c, r.category, attempts, ratio);
  const tuan = c.openedOn ? `${tuanLich(c.openedOn, homNay)} – ${dong(c) ? (c.closedOn ? tuanLich(c.closedOn, homNay) : '…') : t('nay')}` : '';
  const chuTt = dich(c.trangThaiV4.chu);
  const chuDau = chuTt.split(' · ')[0], tt = chuDau === CHU_CASE_MO ? <span title={chuTt}><CaseMo /></span> : <NhanTrangThai cham t={dong(c) ? 'da-huy' : 'qua-han'} chu={chuDau} title={chuTt} />;   // N589: chưa chốt = "Đang mở"; chờ = vàng, đã đóng = xám
  return { nguoi, chuHan, ten, lyDo, paHien, chuPa, phuPa, d, tuan, tt };
}

/**
 * CASE (N373 phần 4, mockup `thiet-ke/v57/ho-so-hv.html` `dongCase`): mỗi Case một hàng, mỗi trường một cột có tên: Tuần (Overall: Kỹ năng) · trạng thái · Nguyên nhân ·
 * Phương án · Kết quả (điểm lúc mở → lần đo mới nhất) · Người thực hiện · Mở. Đọc từ bảng kỹ năng và lượt Test đã nạp, không gọi thêm. Xếp: việc của người xem → quá hạn → còn
 * lại; Case đã đóng ngay dưới, chữ mờ. Bấm hàng = Ngăn Case mở NGAY DƯỚI hàng (`KhungTrongCot`, giữ mọi thao tác), chỉ Case đang mở mới gọi `/cases/:id`.
 */
export function CotCaseHv({ rows, attempts, ratio, tenKn, mo, hocVien, lop, onReport, onChanged, onMoNgan, daThi = false, khongXem = false }: {
  rows: SkillBoardRow[]; attempts: LuotD[]; ratio: boolean; tenKn: string; mo: MoCot | null; hocVien: string; lop?: string | null;
  /** Đang chọn một kỹ năng thì form mở sẵn kỹ năng đó; Overall (null) thì người báo tự chọn. */
  onReport?: (category: string | null) => void; onChanged: () => void;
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
  /* Bấm hàng: mở / gập. Mặc định gập hết, đúng mockup v57 (trước: Case của người xem mở sẵn, đẩy cả bảng xuống). */
  const [tay, setTay] = useState<Record<number, boolean>>({});
  const [moDong, setMoDong] = useState(false);
  /* Case đã mở thì gập chỉ ẩn thân (như khung nhiều HV): chữ đang gõ còn nguyên khi mở lại; rời trang mà còn chữ thì mở đúng Case đó rồi hỏi. Giá trị = yêu cầu mở gần nhất. */
  const daMo = useRef(new Map<number, number>());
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
  const mot = rows.length === 1 ? rows[0] : null;
  const yeuCau = mo;

  const veDong = ({ c, r }: Dong) => {
    const ep = yeuCau?.caseId === c.id && daDong[c.id] !== yeuCau.n ? yeuCau : null;
    const moRa = !ngan && (!!ep || !!tay[c.id]);
    if (moRa) daMo.current.set(c.id, ep?.n ?? daMo.current.get(c.id) ?? 0);
    const { nguoi, chuHan, ten, lyDo, paHien, chuPa, phuPa, d, tuan, tt } = tinhCase(c, r, { attempts, ratio, homNay, toi, daThi });
    /* Rà ngoài 01 B3: gập khi đang mở theo yêu cầu (ep) phải tiêu yêu cầu đó, không thì `!!ep` giữ Case mở. Yêu cầu mới (`mo.n` khác) vẫn mở đúng PA. */
    const bat = () => {
      if (ngan) return onMoNgan!(c.id);
      if (ep && moRa) setDaDong((x) => ({ ...x, [c.id]: ep.n }));
      setTay((x) => ({ ...x, [c.id]: !moRa }));
    };
    return (
      <li key={c.id} id={`case-${c.id}`}>
        <button type="button" className={`hs-ca ${dong(c) ? 'xong' : ''}`} aria-expanded={ngan ? undefined : moRa} onClick={bat}>
          <span>{mot ? <b>{tuan}</b> : <><b>{dich(r.label)}</b><em>{tuan}</em></>}</span>
          <span className="hs-ca-tt">{tt}</span>
          <span title={ten}>
            <span className="line-clamp-2">{lyDo}</span>
            {(c.sosLevel || (d.mo && !d.sau)) && <em className="hs-ca-phu">{d.mo && !d.sau && <span>{d.mo.ten}: {d.mo.chu}</span>}{c.sosLevel ? <NhanS muc={c.sosLevel} /> : null}</em>}
          </span>
          <span title={paHien ? `${paHien.name} · ${dich(paHien.statusLabel).toLowerCase()}` : undefined}><span className={`line-clamp-2 ${paHien ? '' : 'mo-nhat'}`}>{chuPa}</span>{phuPa && <em>{phuPa}</em>}</span>
          {d.mo && d.sau ? (
            <span className="hs-ca-kq"><span><b><span className={lopMuc(d.mo.muc)}>{d.mo.chu}</span> → <span className={lopMuc(d.sau.muc)}>{d.sau.chu}</span></b>{d.sau.thieu ? <u className="hs-kem"><span className={lopMuc(d.sau.muc)}>{d.sau.thieu}</span></u> : <u className="dat"><span className={lopMuc(d.sau.muc)}>{d.sau.tren ? t('trên kỳ vọng') : t('đúng kỳ vọng')}</span></u>}</span><em>{d.sau.ten}</em></span>
          ) : <span className="mo-nhat">{dong(c) && c.outcomeLabel ? dich(c.outcomeLabel) : t('Chưa có')}</span>}
          <span>{nguoi && <span className="line-clamp-2 first-letter:uppercase" title={nguoi}>{nguoi}</span>}{dong(c) ? c.closedOn && <em>{t('đóng {tuan}', { tuan: tuanLich(c.closedOn, homNay) })}</em> : chuHan && <em>{t('hạn')} {chuHan}</em>}</span>
          <span className="hs-ca-mo">{moRa ? t('Gập') : t('Mở')}</span>
        </button>
        {!ngan && daMo.current.has(c.id) && (
          <div className="cs-mo" hidden={!moRa}>
            <HienLaiPanel.Provider value={moRa ? null : () => setTay((x) => ({ ...x, [c.id]: true }))}><KhungTrongCot.Provider value>
              <NganCase key={`${c.id}:${daMo.current.get(c.id)}:${lai[c.id] ?? 0}`} caseId={c.id} paId={ep?.paId} viec={ep?.viec} hocVien={hocVien} lop={lop}
                onClose={() => { if (ep) { setDaDong((x) => ({ ...x, [c.id]: ep.n })); setTay((x) => ({ ...x, [c.id]: true })); } setLai((x) => ({ ...x, [c.id]: (x[c.id] ?? 0) + 1 })); }} onChanged={onChanged}
                onDoiChu={() => {}} /* S5: lưu chữ tại chỗ — `ThanCase.nhan` đã làm mới đúng hồ sơ + thẻ kỹ năng của em */
                onDaXoa={(x) => setVuaXoa((ds) => [...ds, { id: c.id, i: Math.max(0, dangMo.findIndex((d) => d.c.id === c.id)), x }])} />
            </KhungTrongCot.Provider></HienLaiPanel.Provider>
          </div>
        )}
      </li>
    );
  };

  const daiXoa = (v: (typeof vuaXoa)[number]) => (
    <li key={`xoa-${v.id}`} className="py-3">
      <DaiDaXoa chu={<>{t('Đã xoá Case')} <b>{v.x.ten}</b>{v.x.soPa ? ` ${t('cùng {n} PA', { n: v.x.soPa })}` : ''}</>} thungRacId={v.x.thungRacId}
        onKhoiPhuc={() => { boXoa(v.id); invalidate('/my-work'); onChanged(); }} onHet={() => boXoa(v.id)}
        phu={t('Việc của Case này cũng rời danh sách.')} />
    </li>
  );
  const hangMo = dangMo.map(veDong);
  for (const v of [...vuaXoa].sort((a, b) => a.i - b.i)) hangMo.splice(Math.min(v.i, hangMo.length), 0, daiXoa(v));
  const gapDuoc = daDongDs.length > DONG_HIEN + 1 && !daDongDs.some((x) => x.c.id === yeuCau?.caseId), hienHet = moDong || !gapDuoc;
  const rong = !hangMo.length && !daDongDs.length;
  const pham = !tenKn ? null : mot ? tenKn : t('Tất cả kỹ năng');   // '' = trang không có chỗ đổi môn (Đợt 50a)
  return (
    <section className={`card hs-the ${rong ? 'gon' : ''}`} aria-label={t('Case & phương án · {kn}', { kn: tenKn })}>
      <div className="hs-the-dau">
        <h2>Case</h2>
        <span>{khongXem ? t('Bạn không có quyền xem Case / PA của học viên này.') : rong ? (pham ? `${pham}, ${t('chưa có')}` : t('Chưa có')) : pham}</span>
        {onReport && !khongXem && <button type="button" className="btn btn-sm hs-nut ml-auto" onClick={() => onReport(mot?.category ?? null)}>+ Case</button>}
      </div>
      {daThi && dangMo.length > 0 && <p className="hs-the-ghi">{t('Đã có KQ thi thật · không còn việc Case / PA')}</p>}
      {!rong && (
        <ul className="hs-ca-bang">
          <li className="hs-ca-dau" aria-hidden><span>{mot ? t('Tuần') : t('Kỹ năng')}</span><span /><span>{t('Nguyên nhân')}</span><span>{t('Phương án')}</span><span>{t('Kết quả')}</span><span>{t('Người thực hiện')}</span><span /></li>
          {hangMo}
          {(hienHet ? daDongDs : daDongDs.slice(0, DONG_HIEN)).map(veDong)}
        </ul>
      )}
      {gapDuoc && <NutXemThem n={daDongDs.length - DONG_HIEN} mo={moDong} onBam={() => setMoDong(!moDong)} donVi="Case" />}
    </section>
  );
}
