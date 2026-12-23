import { NutKhongThi } from './NutKhongThi.tsx';
import { soCuaKhoa } from '../congViec/lamTaiCho.ts';
import { Fragment, useRef, useState, type ReactNode } from 'react';
import { api, invalidate, invalidateGop } from '../../lib/api.ts';
import { HopLich, type HangHien, type LuuBody } from './HangLichThi.tsx';
import { Link } from 'react-router-dom';
import { CHU_DA_XONG, HIEN_PH, LOAI_HAN_CUA_VIEC, bacDu, chuKetQuaKyThi, chuPhuHuynh, chuTamDung, ngay, type LienHe, type TheYeuCauDto } from '@shared/domain/index.ts';
import { IconNhom, thePhu } from '../congViec/DanhSachViec.tsx';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { LoiTaiNho, TargetText } from '../../ui/ui.tsx';
import { ChipHan, Nhan, NhanLich } from '../../ui/Nhan.tsx';
import { HopNeo } from '../../ui/HopNeo.tsx';
import { BadgeDuKien } from '../../ui/BadgeDuKien.tsx';
import { useApi } from '../../lib/useApi.ts';
import { TheYeuCau } from '../duyet/TheYeuCau.tsx';
import { IconGap, IconSang, IconTamDung } from '../../ui/BieuTuong.tsx';
import { dich, dichChu, t, type Bien } from '@shared/i18n/index.ts';

/**
 * ĐẦU HỒ SƠ HỌC VIÊN "hiểu trong 30 giây" (PR-VAI-b, mockup 24) — máy chủ dựng mọi chữ (`dauHoSo`), web chỉ vẽ.
 *   1 · dòng thông tin (em là ai) · 2 · câu tóm tắt (em đang thế nào) · 3 · bốn ô · 4 · thanh việc của NGƯỜI XEM.
 */

/** Việc của em theo người — cùng kiểu `ViecHocVien` ở `server/src/students/viecHocVien.ts`. */
export type Viec = {
  key: string; loai: string; chu: string; khoa?: string; bien?: Bien; kyNang: string | null; caseId: number | null; paId: number | null;
  /** P1-04: id việc Trao đổi với PH — panel Ghi báo PH. */
  viecId?: number;
  /** PR-D: việc họp — panel Meeting theo lần xử lý / lượt SOS. */ xuLyId?: number; phoiHopId?: number;
  han: string | null; quaHanNgay: number | null; tone: 'danger' | 'warn' | 'info' | 'wait';
  /** GD-7a (V22): độ gấp của hạn — màu viên hạn. */
  gap: 'qua-han' | 'gan' | 'chua' | null;
  nguoi: { id: number | null; ten: string; vai: string | null }; cuaBan: boolean; nut: string;
  /** U02: thẻ phụ dưới tên việc (kỳ, PA) — `viecHocVien.ts`. */
  the?: { chu: string; khoa?: string; bien?: Bien }[];
  mo: { loai: 'case'; caseId: number; paId?: number; viec?: 'ghi-ket-qua' | 'xac-nhan' | 'xac-nhan-pa' | 'them-pa' }
    | { loai: 'tab'; tab: 'y-thuc'; sub?: 'phoi-hop' }
    | { loai: 'nhap-diem'; classId: number; luot: string; kns: string[]; tuanThi: string | null; periodId: number | null; kind: string | null; soBai: number | null }
    | { loai: 'tinh-hinh'; viecId: number; cauHoi: string }
    | { loai: 'duong'; href: string } | null;
};

/** PR-EN-c: chữ máy chủ dựng — có khoá thì dịch theo khoá, không thì theo chính chữ. */
/* EN-SOT: biến chữ máy chủ ghép sẵn ("đến MT2 · Listening", "OVR 7.0 · Đạt Target") dịch theo mẫu như `dich`; tên / mã giữ nguyên. */
const chuViec = (x: Viec) => dichChu(x.bien ? { ...x, bien: Object.fromEntries(Object.entries(x.bien).map(([k, v]) => [k, typeof v === 'string' ? dich(v) : v])) } : x);
const nutViec = (x: Viec) => dich(x.nut);

/** Một trường của dòng thông tin: nhãn mờ cạnh giá trị (mockup v57 `.nv`). */
const Nv = ({ n, g }: { n: ReactNode; g: ReactNode }) => <span className="nv"><u>{n}</u><b>{g}</b></span>;
const NUT_CHU = 'inline-flex min-h-[28px] appearance-none items-center gap-1 rounded border-0 bg-transparent p-0 font-[inherit] text-[color:var(--accent)] hover:underline';

/**
 * DÒNG THÔNG TIN CHUNG (N354, mockup v57 `.tt`): Lớp › · GVCN · TVV · Ý thức › · thời gian — tên và kết quả lộ trình đã ở tab ngay trên, tuần học cũng ở tab.
 * `cu` = đang xem lộ trình cũ: lớp, thời gian lấy từ bản chụp lộ trình (dữ liệu `tt` luôn theo lớp đang học).
 */
/** P8 (mockup k7): `mon` = "L · R · W2 · S" — chỉ khi em không học đủ 5 môn (null = đủ, không hiện). */
export function DongThongTin({ tt, tvv, mon, deXuatTarget, yThuc, onYThuc, lichThi, thoiGian, ten, cu, phai }: { tt: any; tvv?: string | null; mon?: string | null;
  /** "W1 MAR – nay". */ thoiGian?: string | null;
  /** Tên lộ trình bấm được để sửa nhãn ghi nhầm (N317 ⑥) — null khi không có quyền. */ ten?: ReactNode;
  cu?: { lop: string | null; lopId: number | null; onVe?: () => void } | null;
  /** Cuối dòng, sát phải (Liên hệ). */ phai?: ReactNode;
  /** Lỗi cẩm nang 03/12 (#2607 lệch 3, N108 ⑤): người sửa được lịch thi (cùng quyền `luuLichThi`) — chip "Chưa có lịch" bấm mở ô Lịch thi sẵn có tại chỗ. */
  lichThi?: { cycleId: number; tenHv: string; onDaLuu: () => void };
  /** GD-7 (③ K5, R3.6 · L6 / 2.3): GV lớp, em chưa có Target — ô Target "Chưa có" màu nhắc + "Đề xuất sửa" tại chỗ (không thành việc). */
  deXuatTarget?: () => void;
  /** A3-12 (③ K9d): ô "Ý thức" cuối dòng — bậc đã tới ("WL 2" đỏ, "REPORT 1") + "chờ QL" khi có đề xuất chờ duyệt; dữ liệu `/y-thuc` đã nạp. null = không ô. */
  yThuc?: { bac: string | null; wl: boolean; /** Tên bậc đang chờ Head duyệt. */ duKien: string | null } | null; onYThuc?: () => void }) {
  const [moLich, setMoLich] = useState(false);
  const [ttLich, setTtLich] = useState<HangHien['tt']>(undefined);
  const luuLich = (body: LuuBody) => {
    if (!lichThi) return;
    setTtLich({ kieu: 'luu' });
    api.put(`/hoc-vien-lop/lich-thi/${lichThi.cycleId}`, body)
      .then(() => { setTtLich(undefined); setMoLich(false); invalidate('/hoc-vien-lop'); invalidateGop('/my-work'); lichThi.onDaLuu(); })
      .catch((e: any) => setTtLich({ kieu: 'loi', loi: e?.message ?? t('Không lưu được'), lai: () => luuLich(body) }));
  };
  const chuaCo = <NhanLich loai="chua">{t('Chưa có lịch')}</NhanLich>;
  const target = !tt || cu ? null : ((tt.target !== null && tt.target !== undefined) || (tt.kck && !tt.kyThi))   // OV-9: "6.5 · KCK" · "— · KCK"; P13: KET / PET số nguyên
    ? <Nv key="tg" n="Target" g={<span className="tabular-nums"><TargetText band={tt.target} kck={tt.kck} kyThi={tt.kyThi} /></span>} />
    : deXuatTarget && <Nv key="tg" n="Target" g={<span className="inline-flex flex-wrap items-baseline gap-x-2">
      <span className="font-semibold text-soon">{t('Chưa có')}</span>
      <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold sm:min-h-0" onClick={deXuatTarget}>{t('Đề xuất sửa')}</button>
    </span>} />;
  /* P13 KET-PET: kết quả thi thật "159 · Grade B · B1" (máy tính khi hiện) — chưa đủ 4 điểm thì không hiện. */
  const thiThat = !cu && tt?.kyThi && tt.thiThat
    && <Nv key="tt" n={t('Thi thật {ten}', { ten: tt.kyThi.ten })} g={<span className="tabular-nums">{chuKetQuaKyThi(tt.thiThat)}{tt.thiThat.dat != null && ` · ${tt.thiThat.dat ? t('Đạt Target') : t('Chưa đạt Target')}`}</span>} />;
  const thi = !tt?.lop || cu ? null : tt.thiDuKien
    ? <Nv key="thi" n={tt.lopThuong ? dich(tt.thiDuKien.nhan) : t('Thi thật')} g={<span className="tabular-nums">{tt.lopThuong ? tt.thiDuKien.gt : `${dich(tt.thiDuKien.nhan) === t('Dự kiến thi') ? t('Dự kiến') : dich(tt.thiDuKien.nhan)} ${tt.thiDuKien.gt}`.trim()}</span>} />
    : !tt.lopThuong && <Nv key="thi" n={t('Thi thật')} g={lichThi
      ? <button type="button" aria-expanded={moLich} onClick={() => setMoLich((x) => !x)} title={t('Chốt ngày thi')}
          className="min-h-[44px] appearance-none border-0 bg-transparent p-0 hover:brightness-125 sm:min-h-0">{chuaCo}</button>
      : chuaCo} />;
  const lop = cu ? cu.lop : tt?.lop, lopId = cu ? cu.lopId : tt?.lopId;
  return <>
    <div className="hs-tt">
      {ten && <Nv n={t('Lộ trình')} g={ten} />}
      <Nv n={t('Lớp')} g={!lop ? <span className="text-soon">{t('Chưa xếp lớp')}</span>
        : lopId ? <Link to={`/hoc-vien/lop/${lopId}`} className="link inline-flex items-center gap-1 hover:underline">{lop}<IconSang className="h-3 w-3" /></Link> : lop} />
      {!cu && tt?.lop && tt.gvcn && <Nv n={t('GVCN')} g={tt.gvcn} />}
      {tvv && <Nv n={t('TVV')} g={tvv} />}
      {yThuc && <Nv n={t('Ý thức')} g={
        <button type="button" onClick={onYThuc} className={NUT_CHU}
          aria-label={[t('Ý thức'), yThuc.bac ?? t('Tốt'), yThuc.duKien ? t('Dự kiến {nhan}', { nhan: bacDu(dich(yThuc.duKien)) }) : null, t('mở tab Ý thức & Phối hợp')].filter(Boolean).join(', ')}>
          {(yThuc.bac || !yThuc.duKien) && <span className={yThuc.wl ? 'text-bad' : undefined}>{yThuc.bac ?? t('Tốt')}</span>}
          {yThuc.duKien && <BadgeDuKien nhan={yThuc.duKien} />}<IconSang className="h-3 w-3" />
        </button>} />}
      {cu && <Nhan tone="muted">{CHU_DA_XONG}</Nhan>}
      {thoiGian && <span className="nv"><b className="tabular-nums">{thoiGian}</b></span>}
      {cu?.onVe && <button type="button" className={NUT_CHU} onClick={cu.onVe}>{t('Về lộ trình hiện tại')}<IconSang className="h-3 w-3" /></button>}
      {!cu && !tt?.lopThuong && target}
      {!cu && mon && <Nv n={t('Môn học')} g={mon} />}
      {thi}
      {tt?.lopThuong && target}
      {thiThat}
      {!cu && tt?.thiIelts && <Nv n={t('Thi IELTS dự kiến')} g={<span className="tabular-nums">{tt.thiIelts}</span>} />}
      {phai && <span className="ml-auto">{phai}</span>}
    </div>
    {moLich && lichThi && <div className="ho-so-lich"><HopLich r={{ ten: lichThi.tenHv, lichThi: { trangThai: 'chua-co', ngay: null, thang: null }, noiThi: null, buoc: null, coNgay: false, tt: ttLich } as unknown as HangHien}
      onHuy={() => setMoLich(false)} onLuu={luuLich} /></div>}
  </>;
}

/** Số gọi được trên điện thoại (`tel:`), chữ giữ nguyên như người nhập. */
function So({ sdt }: { sdt: string }) {
  return <a href={`tel:${sdt.replace(/[^\d+]/g, '')}`} className="font-semibold tabular-nums text-slate-100 no-underline hover:underline">{sdt}</a>;
}

/**
 * NÚT LIÊN HỆ cuối dòng thông tin (N354, mockup v57; thay dòng liên hệ OV-10b): MỌI vai, chỉ đọc — SĐT HV · PH tên (quan hệ) · SĐT · email · ngày sinh.
 * Chưa có PH ghi "chưa có" (không đỏ, không bắt nhập). `onSua` = mở Sửa thông tin (người có quyền).
 */
export function NutLienHe({ l, ten, email, dob, tvv, onSua }: { l: LienHe | null | undefined; ten: string; email?: string | null; dob?: string | null; tvv?: string | null; onSua?: () => void }) {
  const [mo, setMo] = useState(false);
  const neo = useRef<HTMLButtonElement>(null);
  const ph = chuPhuHuynh(l);
  const hang: [string, ReactNode][] = [
    [t('HV'), <>{ten}{l?.phone && <> · <So sdt={l.phone} /></>}</>],
    ...(HIEN_PH ? [[t('Phụ huynh'), ph || l?.parentPhone ? <>{ph}{l?.parentPhone && <>{ph ? ' · ' : ''}<So sdt={l.parentPhone} /></>}</> : <span className="text-slate-400">{t('chưa có')}</span>] as [string, ReactNode]] : []),
    ...(email ? [['Email', <span className="break-all">{email}</span>] as [string, ReactNode]] : []),
    ...(dob ? [[t('Ngày sinh'), <span className="tabular-nums">{ngay(dob)}</span>] as [string, ReactNode]] : []),
    ...(tvv ? [[t('TVV'), tvv] as [string, ReactNode]] : []),
  ];
  return <>
    <button ref={neo} type="button" className={NUT_CHU} aria-haspopup="dialog" aria-expanded={mo} onClick={() => setMo(!mo)}>{t('Liên hệ')}<IconGap mo={mo} className="h-3 w-3" /></button>
    {mo && <HopNeo neo={neo} nhan={t('Liên hệ')} rong={400} onNgoai={() => setMo(false)} lop="px-4 pb-3 pt-1">
      <dl className="fld" style={{ gridTemplateColumns: '6rem minmax(0, 1fr)' }}>{hang.map(([n, g]) => <Fragment key={n}><dt>{n}</dt><dd>{g}</dd></Fragment>)}</dl>
      {onSua && <button type="button" className="btn btn-sm mt-2" onClick={() => { setMo(false); onSua(); }}>{t('Sửa')}</button>}
    </HopNeo>}
  </>;
}

/** Viên hạn (V22, ⑤ B1 `.han-v`): CÙNG `ChipHan vien` với dòng Công việc — đỏ quá hạn · vàng gần tới · xám chưa tới, chỉ màu. Không hạn → trống (trình đọc màn nghe). */
function HanGap({ x }: { x: Viec }) {
  if (!x.han) return <span className="sr-only">{t('không hạn')}</span>;
  return <ChipHan vien loai={LOAI_HAN_CUA_VIEC[NHOM_PANEL[x.loai] ?? ''] ?? 'viec-van-hanh'} han={x.han} />;
}

/* ③ K1 `.vl-luoi .viec.dt-lop`: [ô vuông 28 | tên + lý do cạnh tên | hạn 150 | nút 118] từ 640 px, dòng 44 px (chủ SP 20/12); 375 [ô | tên + lý do, hạn dưới | ›] — chạm cả dòng. */
const DONG_VIEC = 'grid min-h-[44px] grid-cols-[28px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-3 py-2 text-left sm:grid-cols-[28px_minmax(0,1fr)_150px_118px] sm:px-4 sm:py-1';

/**
 * THANH "VIỆC CẦN LÀM" (GD-7, mockup ③ K1 `.vl-hs` + ⑤ B — dòng việc chuẩn, lời 24): MỘT thẻ nhóm — dải "Việc cần làm · n việc · n quá hạn" rồi ĐỦ việc của
 * NGƯỜI XEM với em (máy chủ `viecHocVien.ts`: Case, Ý thức, Nhập điểm, Trả lời tình hình…), quá hạn lên đầu. Dòng: ô vuông · tên việc ngắn · thẻ phụ
 * (kỹ năng → kỳ / tuần → số) · viên hạn · nút động từ; lớp + tên em đã ở đầu hồ sơ nên không lặp ([XM-1]). Một cột (SUA-2211-B), không title trùng chữ nút.
 * Bấm dòng = panel việc tại chỗ (nơi gọi — `onLam`). Người xem không có việc → không vẽ (T72).
 */
export function ThanhViec({ viec, onLam, dangMo }: {
  viec: { cuaBan: Viec[]; nguoiKhac: Viec[] } | null | undefined; onLam: (x: Viec) => void;
  /** Khoá việc đang mở trong panel — dòng tô nhấn. */
  dangMo?: string | null;
}) {
  const ds = viec?.cuaBan ?? [];
  if (!ds.length) return null;
  const quaHan = ds.filter((x) => x.gap === 'qua-han').length;
  return (
    <section aria-label={t('Việc cần làm')} className="card overflow-clip p-0">
      <h2 className="m-0 flex min-h-[44px] items-center gap-2 border-b border-l-[3px] pl-[13px] pr-2 text-[14px] font-bold leading-snug"
        style={{ background: 'var(--surface-2)', borderBottomColor: 'var(--line)', borderLeftColor: 'var(--accent)' }}>
        <svg viewBox="0 0 16 16" aria-hidden className="h-4 w-4 shrink-0 fill-none stroke-current text-[color:var(--accent)]" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"><path d="M3 4l1.5 1.5L7 3M3 9l1.5 1.5L7 8M9 4.5h4M9 9.5h4M3 13h10" /></svg>
        <span className="text-[color:var(--text)]">{t('Việc cần làm')}</span>
        <span className="inline-flex h-[22px] min-w-[22px] items-center justify-center whitespace-nowrap rounded border px-[7px] text-xs font-semibold tabular-nums text-[color:var(--text)]"
          style={{ borderColor: 'var(--line-strong)', background: 'var(--surface)' }}>{ds.length}<span className="max-sm:sr-only">&nbsp;{t('việc')}</span></span>
        {quaHan > 0 && <span className="whitespace-nowrap text-[13px] font-bold tabular-nums text-late">{quaHan}<span className="max-sm:sr-only"> {t('quá hạn')}</span></span>}
      </h2>
      {/* SUA-2211-B (chủ SP 22/11 ý 2): một cột — dòng việc dàn hết chiều ngang như dòng ở Công việc (hai cột để một việc chỉ chiếm nửa trái). */}
      <ul className="m-0 grid list-none p-0">
        {ds.map((x, i) => (
          <li key={x.key} className={`min-w-0 ${i > 0 ? 'border-t' : ''}`} style={{ borderColor: 'var(--line)' }}>
            <DongViecHs x={x} onLam={onLam} dangMo={dangMo === x.key} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Một dòng việc: cả dòng bấm được (nút động từ bên phải cùng việc); việc không mở được tại hồ sơ → dòng chữ, không nút. */
function DongViecHs({ x, onLam, dangMo }: { x: Viec; onLam: (x: Viec) => void; dangMo: boolean }) {
  const chu = chuViec(x);
  const nut = nutViec(x).replace(/ ›$/, '');
  /* Tên việc thường bắt đầu bằng nhãn nút ("Ghi kết quả PA · Reading") → tên = nhãn, phần sau thành thẻ phụ; không thì đoạn đầu của chữ. */
  const ten = chu.startsWith(nut) ? nut : chu.split(' · ')[0];
  /* N126 ③: tên bậc trong thẻ phụ dạng ngắn ("RP2", "WL1"). */
  const the = thePhu([chu.slice(ten.length).replace(/^[\s·]+/, ''), ...(x.the ?? []).map((th) => dichChu(th))]).map(bacDu);
  const bam = x.mo ? () => onLam(x) : undefined;
  return (
    <div data-hd="hs-viec" data-khoa={x.key} onClick={bam}
      className={`${DONG_VIEC} ${bam ? 'cursor-pointer hover:bg-[color:var(--accent-soft)]' : ''} ${dangMo ? 'bg-[color:var(--accent-soft)] shadow-[inset_3px_0_0_var(--accent)]' : ''}`}>
      <span aria-hidden className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[color:var(--accent-soft)] text-[color:var(--accent)] max-sm:self-start"><IconNhom k="ca-lop" /></span>
      <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
        {bam
          ? <button type="button" aria-label={[ten, ...the].join(', ')} aria-expanded={dangMo} onClick={(e) => { e.stopPropagation(); bam(); }}
              className="min-w-0 appearance-none border-0 bg-transparent p-0 text-left text-[14px] font-semibold leading-snug text-[color:var(--text)]">{ten}</button>
          : <span className="text-[14px] font-semibold leading-snug text-[color:var(--text)]">{ten}</span>}
        {the.length > 0 && <span className="min-w-0 break-words text-[13px] font-medium text-dim">{the.slice(0, 2).join(' · ')}</span>}
        {/* SAU-THI-GON (chủ SP 21/11): "Cập nhật kết quả thi thật" (đã thi, chưa KQ) — "Không thi" bấm tại chỗ; chỉ khi việc mở được ở đây (người xem nhập được). */}
        {x.loai === 'thi-that' && bam && soCuaKhoa(x.key) && <span className="flex self-center"><NutKhongThi cycleId={soCuaKhoa(x.key)!} /></span>}
        <span className="mt-0.5 basis-full sm:hidden"><HanGap x={x} /></span>
      </span>
      <span className="max-sm:hidden"><HanGap x={x} /></span>
      {bam ? <>
        <span className="flex max-sm:hidden"><button type="button" tabIndex={-1} aria-hidden className="btn btn-sm h-[30px] min-h-[30px] w-full justify-center whitespace-nowrap px-2.5 text-[13px] font-semibold"
          onClick={(e) => { e.stopPropagation(); bam(); }}>{nut}</button></span>
        <span aria-hidden className="text-[14px] text-faint sm:hidden">›</span>
      </> : <span />}
    </div>
  );
}

/** Loại việc hồ sơ → nhóm việc của Công việc (`PanelViec` mở đúng panel theo `group`). Không có ở đây → mở như cũ (tab / trang). */
const NHOM_PANEL: Partial<Record<string, string>> = {
  'de-ra-pa': 'no_plan', 'xac-nhan-pa': 'xac_nhan_pa', 'ghi-ket-qua': 'ghi_ket_qua_pa', 'mini-test': 'mini_test',
  'y-thuc': 'yt_xu_ly', 'nhap-diem': 'score', 'tinh-hinh': 'yt_hoi_tinh_hinh',
  'buoc-tiep': 'buoc_tiep', 'thi-that': 'thi_that',
  /* P1-04: Phối hợp SOS · Trao đổi với PH (vi phạm / sau Meeting CX) · Bổ sung hồ sơ — cùng panel Công việc, chỉ em này. */
  'phoi-hop-sos': 'phoi_hop_sos', 'phoi-hop-tvv': 'phoi_hop_tvv', 'bao-ph-yt': 'bao_ph_yt', 'bo-sung': 'bo_sung_ho_so',
  /* B2-06 (AUDIT-2111): việc Vận hành có em này là HV liên quan — panel Vận hành tại chỗ. */
  'van-hanh': 'mgmt',
};

/**
 * GD-7 (③ R3.2, [XM-3]): việc của thanh "Việc cần làm" → `WorkItem` cho CÙNG panel việc của Công việc (`PanelViec`) — khoá việc trùng khoá `myWork` (Q2),
 * nên panel đọc / ghi đúng đường cũ, không đường mới. `null` = việc mở chỗ khác (Trao đổi với PH → tab Phối hợp, Bàn giao → trang lớp).
 */
export function viecSangPanel(x: Viec, em: { id: number; ten: string; lopId: number | null; lop: string | null }): WorkItem | null {
  const m = x.mo;
  const group = /^meeting_(xep_lich|ket_qua):/.test(x.key) ? x.key.split(':')[0] : x.loai === 'nguyen-nhan' ? (x.key.startsWith('cause:') ? 'cause' : 'ghi_nhan_xet') : NHOM_PANEL[x.loai];
  if (!m || !group) return null;
  const nd = m.loai === 'nhap-diem' ? m : null;
  return {
    key: x.key, group, urgency: x.gap === 'qua-han' ? 'overdue' : x.han && x.gap === 'gan' ? 'today' : 'normal',
    studentId: em.id, studentName: em.ten, classId: nd?.classId ?? em.lopId, classCode: em.lop,
    attemptId: null, attemptNo: null, caseId: x.caseId, paId: x.paId, level: null,
    reason: m.loai === 'tinh-hinh' ? m.cauHoi : chuViec(x), actionLabel: x.nut, href: m.loai === 'duong' ? m.href : '',
    tieuDe: chuViec(x), ownerId: x.nguoi.id, owner: x.nguoi.ten, mine: x.cuaBan, due: x.han, statusLabel: '',
    contextLabel: null, count: null,
    ...(nd ? { luot: nd.luot, kn: nd.kns[0], kns: nd.kns, tuanThi: nd.tuanThi, periodId: nd.periodId, kind: nd.kind, soBai: nd.soBai ?? undefined, emIds: [em.id] } : {}),
    ...(m.loai === 'tinh-hinh' ? { viecId: m.viecId } : x.viecId ? { viecId: x.viecId } : {}),
    ...(x.xuLyId ? { xuLyId: x.xuLyId } : {}), ...(x.phoiHopId ? { phoiHopId: x.phoiHopId } : {}),
    /* P1-04: Phối hợp SOS — khoá việc nằm trong khoá dòng (`phoi_hop_sos:{lớp}:{việc}`); Bổ sung hồ sơ — panel lần lượt chỉ em này. */
    ...(group === 'phoi_hop_sos' ? { phoiHop: { kind: '', khoa: x.key.split(':').slice(2).join(':') } } : {}),
    ...(group === 'bo_sung_ho_so' ? { emIds: [em.id] } : {}),
  };
}

/**
 * DẢI TẠM DỪNG (T65, K3-41, mockup 24 D1) — ngay dưới khung thông tin, trên bốn ô: mọi hạn của em đang dừng. Nền vàng nhạt, biểu tượng
 * tạm dừng SVG; dòng phụ: Quay lại học thì Case trở lại (N276), việc khác không mở lại (Lưu trữ, chủ SP 26/11). < 640 px chữ xuống dòng trọn, không dồn.
 */
export function DaiTamDung({ tamDung, onQuayLai }: {
  tamDung: { tu: string; lyDo: string | null; boi: string | null } | null | undefined;
  /** OV-11d (CA2-12): người được Quay lại học (máy chủ `lopHoc.quyen.quayLai`) có nút ngay trên dải. */
  onQuayLai?: () => void;
}) {
  if (!tamDung) return null;
  const ngayDung = ngay(tamDung.tu);
  return (
    <section aria-label={t('Học viên đang tạm dừng')} className="flex items-start gap-2.5 rounded-[10px] bg-soon-bg px-3 py-2.5 shadow-[inset_3px_0_0_rgb(var(--soon-rgb))]">
      <span className="mt-[3px] text-soon"><IconTamDung /></span>
      <span className="min-w-0 text-[13px] text-slate-100">
        <b className="font-semibold text-soon">{chuTamDung(ngayDung)}</b> · {t('mọi hạn đang dừng')}
        {tamDung.lyDo && <> · {t('lý do:')} <span lang="vi">{tamDung.lyDo}</span></>}
        {tamDung.boi && <> · {t('người ghi:')} {tamDung.boi}</>}
        <span className="block text-[12px] text-slate-400">{t('Quay lại học: Case trở lại, việc khác không mở lại')}</span>
      </span>
      {onQuayLai && <button type="button" className="btn btn-sm ml-auto shrink-0 min-h-[44px] sm:min-h-0" onClick={onQuayLai}>{t('Quay lại học')}</button>}
    </section>
  );
}

/**
 * DẢI "n YÊU CẦU CHỜ BẠN DUYỆT" (V1/K3-47, mockup 24 B) — Quản lý quyết ngay trong hồ sơ, đúng thẻ của hộp Chờ duyệt (`TheYeuCau`: Duyệt /
 * Từ chối… / Duyệt = ra lệnh). Nguồn `GET /yeu-cau?studentId=` (đã lọc quyền, quá hạn lên đầu). Nơi gọi chỉ vẽ khi `viewer.coTheDuyet`.
 * Không có thẻ → không vẽ. Xong một thẻ → tải lại dải + hồ sơ.
 */
export function DaiChoDuyet({ studentId, homNay, onDoi, onThemPa }: {
  studentId: number; homNay: string | null; onDoi: () => void;
  /** Thẻ Xin ý kiến có nút "+ Thêm PA" như hộp Chờ duyệt (Q9 — đúng thẻ của hộp). */
  onThemPa?: (caseId: number) => void;
}) {
  const { data, error, reload } = useApi<{ the: TheYeuCauDto[] }>(`/yeu-cau?studentId=${studentId}`, [studentId]);
  const [mo, setMo] = useState(true);
  const ds = data?.the ?? [];
  if (error) return <LoiTaiNho chu={t('Không tải được yêu cầu chờ duyệt.')} onRetry={reload} className="rounded-[10px] bg-muted-bg px-3 py-[9px]" />;
  if (!ds.length) return null;
  const quaHan = ds.filter((y) => !!y.hanDuyet && !!homNay && y.hanDuyet < homNay).length;
  return (
    <section aria-label={t('Yêu cầu chờ bạn duyệt')} className="rounded-[10px] bg-muted-bg">
      <button type="button" aria-expanded={mo} onClick={() => setMo(!mo)}
        className="flex w-full flex-wrap items-center gap-x-2.5 gap-y-1 border-0 bg-transparent px-3 py-[9px] text-left text-[13px] text-slate-100">
        {/* CD-GON (M3, M5): "Chờ duyệt" + "n yêu cầu chờ bạn duyệt" nói hai lần → một tên "Chờ bạn duyệt" (như Công việc) + số + số quá hạn đỏ. */}
        <span className="whitespace-nowrap text-[13px] font-semibold text-slate-100">{t('Chờ bạn duyệt')}</span>
        <span className="text-dim">{t('{n} yêu cầu', { n: ds.length })}
          {quaHan > 0 && <span className="font-semibold text-bad"> · {t('{n} quá hạn', { n: quaHan })}</span>}</span>
        <span className="text-muted"><IconGap mo={mo} /></span>
      </button>
      {mo && (
        <div className="flex flex-col gap-2 px-2.5 pb-2.5">
          {ds.map((y) => <TheYeuCau key={y.id} yc={y} gon onXong={() => { reload(); onDoi(); invalidate(`/students/${studentId}/y-thuc`); }} onThemPa={onThemPa} />)}
        </div>
      )}
    </section>
  );
}
