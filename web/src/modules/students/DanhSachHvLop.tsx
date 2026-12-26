import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { lazyHop } from '../../ui/lazyHop.tsx';
import { Link } from 'react-router-dom';
import { Bang, OBang, type CotBang } from '../../ui/Bang.tsx';
import { MuiTenMo, boQuaNutCon } from '../../ui/HangNhom.tsx';
import { useBamNgoai } from '../../ui/useBamNgoai.ts';
import { NoiTren } from '../../ui/NoiTren.tsx';
import { ChipSos } from '../../ui/ChipSos.tsx';
import { MenuDong, type MucMenu } from '../../ui/MenuDong.tsx';
import { ChipHan, Nhan } from '../../ui/Nhan.tsx';
import { ODiem } from '../../ui/ODiem.tsx';
import { ExamPlanText, TargetText } from '../../ui/ui.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { skillShort } from '../../lib/format.ts';
import { nhapDiemCua, type DongChoMenu, type LopCuaDong, type QuyenDong } from '../classes/thaoTacDongHocVien.tsx';
import { ChipLichThi, kqOverall } from './GocLichThi.tsx';
import { type DongSos } from './BangSos.tsx';
import { TenEm as TenMoRong, bamHang } from '../classes/TenEm.tsx';
import { NutChipViec, chipViecEm } from '../congViec/LopCuaToi.tsx';
import { OPhuHuynh } from './HocVienTheoVai.tsx';
import { NhanSauThi } from './HopGiaHan.tsx';
import { HIEN_PH, bacDu, chuSauThi, boTenEm, kyThiCuaChuongTrinh, chuPhuHuynh, mocTuNhan, dongTieuChi, duongHoSoHocVien, laViecCham, shortDate, tuanLich, type ExamPlan, type GiaiDoanSauThi, type HangHv, type LichThi, type LienHe, type NguCanhDs } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { fmtBand } from '../../lib/format.ts';
/* TD-NGUOI-2: hộp mở bằng thao tác — mảnh riêng, tải khi mở (`ui/lazyHop.tsx`). */
/* PR-30: vùng mở rộng em SOS — mảnh riêng (kéo theo phần dùng chung của hồ sơ lớp), nạp ngầm khi mạng yên như hộp. */
const MoRongSos = lazyHop(() => import('./MoRongSos.tsx').then((x) => x.MoRongSos), () => false);
const QuickReport = lazyHop(() => import('../cases/QuickReport.tsx').then((x) => x.QuickReport));

/** Một em của danh sách gọn (`GET /hoc-vien-lop` → `hocVien`, SV-SO3 `hang` + UI-HV-LOP `tvv` / `lich`). */
export type HvGon = {
  id: number; classId: number; ten: string; khung: 'ft' | 'thuong';
  hang?: HangHv; tvv?: string | null; lich?: LichThi;
  /** Lượt sớm nhất người xem còn ô chờ nhập của em (máy chủ `nhapDiemTheoEm`) — có thì ⋯ có "Nhập điểm". */
  nhapDiem?: { kind: string; attemptNo: number; dot: string | null };
  /** Em Đã thi · chờ KQ: lộ trình + người xem nhập được KQ thi thật (máy chủ) — ⋯ "Ghi KQ thi thật". */
  choKq?: { cycleId: number; coTheNhap: boolean };
};
/** Việc của em (cùng nguồn Công việc `/my-work`) — gấp nhất trước; `it` để bấm làm tại chỗ. */
export type ViecEm = { chu: string; han: string | null; quaHan: boolean; it: WorkItem };
/** Lớp của dòng: mã + chương trình + quyền của người xem ở lớp đó (menu ⋯ của em). */
export type LopGon = { id: number; code: string; programmeCode?: string | null; programmeName: string | null; scoringMode: string | null; viewer: QuyenDong };
/** TVV / CX (`GET /hoc-vien-lop/theo-vai`, một dòng một em): trạng thái, quyền sửa của chính em, phụ huynh, sau thi — ⋯ theo vai + cột Phụ huynh. */
export type EmVai = {
  status: string; ft: boolean; kyThi?: boolean; viewer: { suaThongTin: boolean; suaThem: boolean }; lienHe: LienHe; duKienThi: ExamPlan;
  sauThi: { giaiDoan: GiaiDoanSauThi; han: string | null; quaHan: boolean; daGiaHan: boolean } | null;
};
/** Bảng ở góc nhìn TVV / CX: dữ liệu theo em · có cột Việc không (CX không có Công việc) · bấm nhãn sau thi mở panel một em. */
export type VaiBang = { em: Map<number, EmVai>; coViec: boolean; onMoEm: (id: number) => void };

const chuSo = (n: number | null | undefined) => (n == null ? null : fmtBand(n));
const trong = <span className="text-faint">—</span>;
const KN5 = ['L', 'R', 'W1', 'W2', 'S'] as const;

/** Mục ⋯ của một dòng: hook `useThaoTacDongHocVien` ở TRANG giữ panel, dòng chỉ gọi mở (Đợt 10 việc 8). */
export type MoXuLy = (d: Pick<DongChoMenu, 'id' | 'ten' | 'maLop'>) => void;
export type MucCuaDong = (d: DongChoMenu, lop: LopCuaDong) => MucMenu[];
export const KHONG_QUYEN: QuyenDong = { coTheSuaHocVien: false, coTheBaoCase: false, coTheGhiViPham: false, coTheNhapDiem: false };

/**
 * ⋯ CUỐI DÒNG HỌC VIÊN — cùng menu / panel với hồ sơ lớp (`useThaoTacDongHocVien`, quyền theo lớp của em); "Nhập điểm" mở panel lớp đúng lượt còn nợ.
 * KHÔNG vẽ panel ở đây: lưu xong danh sách tải lại, HV rời lớp / rời bộ lọc thì dòng mất và kéo panel mất theo.
 */
function MenuEm({ h, lop, ev, mucCua }: { h: HvGon; lop: LopGon | undefined; ev?: EmVai; mucCua: MucCuaDong }) {
  const thuong = lop?.scoringMode === 'ratio';
  const nd = h.nhapDiem && lop ? nhapDiemCua(lop.id, thuong, [{ kind: h.nhapDiem.kind, kindLabel: h.nhapDiem.dot ?? h.nhapDiem.kind, myPending: ['*'], attemptNo: h.nhapDiem.attemptNo }]) : null;
  const muc = mucCua({ id: h.id, ten: h.ten, dangHoc: true, nhapDiem: nd, status: ev?.status ?? 'active', ft: ev?.ft ?? !thuong, maLop: lop?.code ?? null,
    xuLyYThuc: !!h.hang?.yThucHop?.canLam, tvv: h.tvv ?? null, ghiKqThi: h.choKq?.coTheNhap ? { cycleId: h.choKq.cycleId } : null,
    ...(ev ? { suaThongTin: ev.viewer.suaThongTin, suaThem: ev.viewer.suaThem, kyThi: !!ev.kyThi } : {}) },
  /* TVV / CX: ⋯ theo vai (Sửa thông tin · Tạm dừng / Thôi học · Kết quả thi thật · Mở hồ sơ), quyền theo chính em (máy chủ) — như bảng V4 của vai. */
  { laLopThuong: thuong, quyen: ev ? { ...KHONG_QUYEN, theoVai: true } : lop?.viewer ?? KHONG_QUYEN, classId: lop?.id ?? null,
    kyThiLop: !!kyThiCuaChuongTrinh(lop?.programmeCode ?? null) });
  return muc.length > 0 ? <MenuDong muc={muc} nhan={t('Thao tác khác')} lopNut="ba-cham" /> : null;
}

/** Chữ khớp ô tìm tô hồng (V14) — so không dấu, không phân biệt hoa thường; giữ nguyên chữ gốc. */
const boDau = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
const khopTim = (chu: string, tim?: string) => { const q = boDau(tim?.trim() ?? ''); return q.length >= 2 ? boDau(chu).indexOf(q) : -1; };
function ToKhop({ chu, tim }: { chu: string; tim?: string }) {
  const i = khopTim(chu, tim);
  if (i < 0) return <>{chu}</>;
  const n = boDau(tim!.trim()).length;
  return <>{chu.slice(0, i)}<span className="khop-tim">{chu.slice(i, i + n)}</span>{chu.slice(i + n)}</>;
}

/** Tên em (link hồ sơ, chữ khớp ô tìm tô hồng) + dòng phụ Tạm dừng (mockup U04 `.dong2`). Chủ SP 06/11: bỏ "TVV {tên}" dưới tên em. */
function TenEm({ h, ev, ds, tim }: { h: HvGon; ev?: EmVai; ds: NguCanhDs; tim?: string }) {
  const phu = ev?.status === 'inactive' ? t('Tạm dừng') : '';
  return (
    <span className="block min-w-0">
      <Link className="ten-hv ten-ho-so khong-mui block" to={`/hoc-vien/${h.id}`} state={{ ds }}><ToKhop chu={h.ten} tim={tim} /></Link>
      {phu && <span className="dong2">{phu}</span>}
    </span>
  );
}

/**
 * HỘP NHỎ TẠI CHỖ (U04-1, K7): nút + hộp ngay dưới nút; Esc / bấm ngoài / cuộn đóng, Esc trả focus về nút. Không panel trượt (chủ SP 03/11).
 * Hộp vẽ qua portal `position: fixed` theo vị trí nút — khung bảng (cuộn ngang, thẻ `overflow-hidden`) không cắt hộp.
 */
function HopNho({ nut, nhan, nutLop, children, rong }: { nut: ReactNode; nhan: string; nutLop: string; children: ReactNode | ((dong: () => void) => ReactNode); rong?: boolean }) {
  const [mo, setMo] = useState(false);
  const nutRef = useRef<HTMLButtonElement>(null);
  const hopRef = useRef<HTMLDivElement>(null);
  /* Mockup 375 (`.dt .hop-tc`): hộp ô kỹ năng trải hết dải 5 môn, dưới hàng ô — neo cả dải, không lệch theo ô. */
  const neo = useRef<HTMLElement | null>(null);
  const qua = useBamNgoai(mo, () => setMo(false), nutRef, hopRef);
  useEffect(() => {
    if (!mo) return undefined;
    const dong = () => setMo(false);
    const phim = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); setMo(false); nutRef.current?.focus(); } };
    window.addEventListener('scroll', dong, true);
    window.addEventListener('resize', dong);
    document.addEventListener('keydown', phim, true);
    return () => { window.removeEventListener('scroll', dong, true); window.removeEventListener('resize', dong); document.removeEventListener('keydown', phim, true); };
  }, [mo]);
  const bat = () => {
    if (mo) { setMo(false); return; }
    const dai = window.innerWidth < 640 ? nutRef.current!.closest<HTMLElement>('.hvl-dai-kn') : null;
    neo.current = dai ?? nutRef.current;
    setMo(true);
  };
  return (
    <>
      <button ref={nutRef} type="button" className={nutLop} aria-expanded={mo} aria-label={nhan} onClick={bat} {...qua}>{nut}</button>
      {/* SUA-2211-A: `NoiTren` — sát đáy màn thì lật lên, không bị cắt. */}
      {mo && <NoiTren ref={hopRef} neo={neo} rongNeo={neo.current !== nutRef.current} className={`hop-nho ${rong ? 'hop-nho-rong' : ''}`} role="dialog" aria-label={nhan} {...qua}>{typeof children === 'function' ? children(() => { setMo(false); nutRef.current?.focus(); }) : children}</NoiTren>}
    </>
  );
}

/** Một việc của tôi: ô có khung — tên việc (bấm làm tại chỗ) + viên chấm màu + ngày hạn; quá hạn "30/10" đỏ (vòng 2 chủ SP 03/11 khuya). */
function OMotViec({ x, onMo }: { x: ViecEm; onMo: (it: WorkItem) => void }) {
  const { homNay } = useNgayNghiepVu();
  const nhan = dich(x.it.statusLabel);
  const tt = x.quaHan ? 'qua' : nhan === t('Đang làm') ? 'dang' : nhan === t('Chờ duyệt') ? 'cho' : 'chua';
  const ten = { qua: t('Quá hạn'), dang: t('Đang làm'), cho: t('Chờ duyệt'), chua: t('Chưa làm') }[tt];
  const ngay = x.han ? shortDate(x.han, homNay) : null;
  return (
    <span className={`o-viec ${x.quaHan ? 'o-viec-qua' : ''}`}>
      <button type="button" className="o-viec-ten" onClick={() => onMo(x.it)}>{boTenEm(dich(x.chu), x.it.studentName)}</button>
      <span className={`vh vh-${tt}`} role="img" aria-label={[ten, ngay ? t('hạn {ngay}', { ngay }) : null].filter(Boolean).join(', ')}>{ngay}</span>
    </span>
  );
}

/**
 * Ô "Việc cần làm" (GD-13a, ⑥ R6.3 — một tên cột ở Tất cả và Đang SOS): CHỈ việc của người đang xem (nơi gọi lọc `mine`), nút-chip chuẩn "{loại} · {số}"
 * (đỏ khi có việc quá hạn — V22 chỉ màu). Bấm = việc gấp nhất của loại đó, làm tại trang; panel đi tiếp hết loại ("Việc tiếp"). Không việc = ô trống.
 */
export function OViecCan({ v, tvv, onMo }: { v: ViecEm[] | undefined; tvv?: boolean; onMo: MoViec }) {
  /* Chủ SP 29/11: cột HV không kể việc chấm (đã ở Công việc) — bỏ TRƯỚC khi gom, chip Học thuật chỉ đếm Case, SOS. */
  const chip = chipViecEm((v ?? []).map((x) => x.it).filter((x) => !laViecCham(x)));
  if (!chip.length) return null;   // ⑥ R6.3: không việc = ô trống (không "—")
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      {chip.map((c) => <NutChipViec key={c.tab} c={c} onBam={() => onMo(c.dau, c.ds)} />)}
    </span>
  );
}
/** Mở một việc tại trang; `ds` = các việc cùng loại (panel có "Việc tiếp"). */
export type MoViec = (it: WorkItem, ds?: WorkItem[]) => void;

/** Hỗ trợ: chỉ chip SOS + môn (PTA 03/11: Case / PA xem ở dải dưới hàng hoặc hồ sơ — cùng mức hồ sơ lớp U03). */
function OHoTro({ h }: { h: HangHv['hoTro'] }) {
  return h.sos ? <ChipSos muc={h.sos} kyNang={h.kyNang.map((k) => skillShort(k))} /> : trong;
}

/** Overall của MT gần nhất (✓ / = / ✗ trên số); có điểm môn → nút mở dải điểm từng môn dưới hàng. */
function NutOvr({ g, mo, onMo }: { g: HangHv; mo: boolean; onMo: () => void }) {
  const m = g.mtGan!;
  const so = m.ovr == null ? <span className="text-sm text-dim">{t('Chưa có Overall')}</span>
    : <ODiem so={chuSo(m.ovr)} kq={kqOverall(m.ovr, m.kyVong)} kck={g.loTrinh.kck} nhan="Overall" />;
  if (!KN5.some((k) => m.kn[k] != null)) return so;
  return (
    <button type="button" className="o-ovr" aria-expanded={mo} aria-label={t('Điểm từng môn MT{n}', { n: m.mt })} onClick={onMo}>
      {so}<span className="mui-o" aria-hidden>{mo ? '▴' : '▾'}</span>
    </button>
  );
}

/** MT gần nhất: ô Overall + dòng phụ "kỳ vọng 7.5 · MT2 · W4 SEP" (bỏ chữ tắt KV — PTA 03/11). */
function OMtGan({ g, mo, onMo }: { g: HangHv; mo: boolean; onMo: () => void }) {
  const { homNay } = useNgayNghiepVu();
  const m = g.mtGan;
  if (!m) return trong;
  return (
    <span className="block">
      <NutOvr g={g} mo={mo} onMo={onMo} />
      {/* PR-18 (K4-03): cột hẹp (1280, cột chia đều) thì xuống dòng GIỮA các phần, không cắt "…" — mã tuần vẫn một dòng. */}
      <span className="dong2 tabular-nums !whitespace-normal">{[m.kyVong != null ? t('kỳ vọng {kv}', { kv: chuSo(m.kyVong)! }) : null, `MT${m.mt}`, m.tuan ? tuanLich(m.tuan, homNay) : null]
        .filter(Boolean).map((x, i) => <Fragment key={i}>{i > 0 && ' · '}<span className="whitespace-nowrap">{x}</span></Fragment>)}</span>
    </span>
  );
}

/**
 * Ô một kỹ năng trong dải: nhãn + điểm (✓ / ✗ như Overall). L, R có số câu → bấm mở hộp nhỏ "29/40 câu"; chỉ có band → không bấm (U04-1).
 * W1, W2, S có tiêu chí → hộp "TA 6.5 · CC 6.5 · LR 6.5 · GRA 6 → 6.5" (hàm CHUNG `dongTieuChi` của U03, PTA 03/11: không viết hàm thứ hai).
 */
const KN_SKILL = { W1: 'writing1', W2: 'writing2', S: 'speaking' } as const;
function OKn({ k, g }: { k: (typeof KN5)[number]; g: HangHv }) {
  const m = g.mtGan!;
  const v = m.kn[k];
  const ruot = <><span className="okn-t">{k}</span>{v == null ? <span className="text-faint">–</span> : <ODiem so={chuSo(v)} kq={kqOverall(v, m.kyVong)} kck={g.loTrinh.kck} nhan={k} />}</>;
  if (v == null) return <span className="okn">{ruot}</span>;
  if (k === 'L' || k === 'R') {
    const [cau, tong] = m.tp?.[k] ?? [];
    if (cau == null) return <span className="okn">{ruot}</span>;
    return <HopNho nutLop="okn" nhan={`${k} ${chuSo(v)} · ${t('số câu')}`} nut={ruot}><span className="tabular-nums">{tong != null ? `${cau}/${tong}` : cau} {t('câu')}</span></HopNho>;
  }
  const d = dongTieuChi(KN_SKILL[k], m.tp?.[k]);
  if (!d) return <span className="okn">{ruot}</span>;
  return <HopNho nutLop="okn" nhan={`${k} ${chuSo(v)} · ${t('điểm thành phần')}`} nut={ruot}><span className="whitespace-nowrap tabular-nums">{d.map(([n, x]) => `${n} ${x}`).join(' · ')} → {chuSo(v)}</span></HopNho>;
}

/**
 * DẢI DƯỚI HÀNG EM (U04 ý 2 + 25, chủ SP 03/11: rời hàng em, mở dưới hàng, KHÔNG panel trượt): điểm 5 môn của lượt (tiêu đề "MT2 · W4 SEP · kỳ vọng 7.0") ·
 * Hỗ trợ (Case · PA đang mở) · Ý thức · Việc cần làm (mọi việc, mỗi việc một ô). Dữ liệu đã nạp — không request.
 */
function DaiEm({ g, v, onMoViec }: { g: HangHv | undefined; v: ViecEm[] | undefined; onMoViec: MoViec }) {
  const { homNay } = useNgayNghiepVu();
  const m = g?.mtGan;
  return (
    <div className="hvl-dai">
      {m && g && KN5.some((k) => m.kn[k] != null) && (
        <div className="hvl-dai-k">
          <span className="hvl-dai-t">{[`MT${m.mt}`, m.tuan ? tuanLich(m.tuan, homNay) : null].filter(Boolean).join(' · ')}{m.kyVong != null && <span className="text-faint"> · {t('kỳ vọng {kv}', { kv: chuSo(m.kyVong)! })}</span>}</span>
          <span className="hvl-dai-kn">{KN5.map((k) => <OKn key={k} k={k} g={g} />)}</span>
        </div>
      )}
      {g && g.hoTro.soCase > 0 && (
        <div className="hvl-dai-k"><span className="hvl-dai-t">{t('Hỗ trợ')}</span><span className="text-sm tabular-nums">{t('{c} Case · {p} PA', { c: g.hoTro.soCase, p: g.hoTro.soPa })}</span></div>
      )}
      {/* GD-13a (⑥ K1): khối Ý thức trong dải — bậc viết đủ (ô Ý thức của hàng vẫn bấm được). */}
      {g && <div className="hvl-dai-k"><span className="hvl-dai-t">{t('Ý thức')}</span><span className="text-sm">{g.yThuc ? bacDu(dich(g.yThuc)).toUpperCase() : t('Chưa có vi phạm')}</span></div>}
      {!!v?.length && (
        <div className="hvl-dai-k">
          <span className="hvl-dai-t">{t('Việc cần làm')} · <span className="tabular-nums">{v.length}</span></span>
          <ul className="hvl-dai-v">{v.map((x) => <li key={x.it.key}><OMotViec x={x} onMo={onMoViec} /></li>)}</ul>
        </div>
      )}
    </div>
  );
}

/**
 * Ý THỨC (K7 của U10, chủ SP 03/11): chip bậc bấm → hộp nhỏ ngay dưới chip — Cần làm · Vi phạm chờ · Đã tới · Lần này · Trao đổi với PH; "Hồ sơ ›" sang tab Ý thức hồ sơ HV;
 * "Xác nhận xử lý" (người ghi vi phạm được, khi em đang cần xử lý) mở panel Xác nhận của TRANG như ⋯ (Đợt 22 Việc 10: dòng đổi chỗ khi tải lại, panel vẫn còn). Dữ liệu từ trạng thái Ý thức trang đã đọc (+1 câu Trao đổi với PH).
 */
function OYThuc({ h, g, lop, onXuLy }: { h: HvGon; g: HangHv; lop: LopGon | undefined; onXuLy: () => void }) {
  const { homNay } = useNgayNghiepVu();
  const y = g.yThucHop;
  if (!g.yThuc) return trong;
  const chip = mocTuNhan(dich(g.yThuc));   // N346: đủ tên bậc ("RP 2.1 + M")
  if (!y) return <Nhan tone="doing">{chip}</Nhan>;
  const cl = y.canLam;
  const tieu = t('Ý thức · {ten}', { ten: h.ten });
  return (
    <HopNho nutLop="chip-bac" nhan={tieu} rong nut={chip}>{(dong) => <>
      <b className="block text-[14px]">{tieu}</b>
      <dl className="hop-dl">
        <dt>{t('Cần làm')}</dt>
        <dd>{!cl ? '—' : (cl.han ?? null) ? <ChipHan loai="xu-ly-vi-pham" han={cl.han!} /> : t('Bắt buộc xử lý')}</dd>
        {y.viPhamCho > 0 && <><dt>{t('Vi phạm chờ')}</dt><dd className="tabular-nums">{y.viPhamCho}</dd></>}
        <dt>{t('Mốc')}</dt><dd>{chip}</dd>
        <dt>{t('Lần này')}</dt><dd>{bacDu(dich(y.lanNay))}</dd>
        {y.baoPh && <><dt>{t('Trao đổi với PH')}</dt><dd>{t('lần {lan}', { lan: bacDu(dich(y.baoPh.lan)) })} <span className={`vh ${y.baoPh.xong ? 'vh-xong' : 'vh-chua'}`}>
          {y.baoPh.xong ? (y.baoPh.ngay ? t('Đã báo {ngay}', { ngay: shortDate(y.baoPh.ngay, homNay) }) : t('Đã báo PH')) : t('Chưa báo')}</span></dd></>}
      </dl>
      <span className="hop-chan">
        <Link className="btn btn-sm" to={duongHoSoHocVien(h.id, { tab: 'y-thuc' })}>{t('Hồ sơ')} ›</Link>
        {cl && lop?.viewer.coTheGhiViPham && <button type="button" className="btn btn-sm btn-primary" onClick={() => { dong(); onXuLy(); }}>{t('Xác nhận xử lý')}</button>}
      </span>
    </>}</HopNho>
  );
}

/*
 * U04 cân đối cột (chủ SP 03/11 khuya: vừa màn 1280, không cuộn ngang): Học viên 190 · Lộ trình 128 · MT gần nhất 150 · Hỗ trợ 172 (chip "SOS 3 · L, R, W, S" đủ) · Ý thức 100 · Lịch thi 150 ·
 * Việc cần làm giãn · ⋯ cuối 48. Tổng cố định 956 + Việc ≥ 240 < bề ngang thẻ ở 1280.
 */
const COT_HV: CotBang[] = [
  { key: 'ten', nhan: t('Học viên'), kieu: 'ten', rong: 190 },
  { key: 'lo', nhan: t('Lộ trình'), kieu: 'chu', rong: 128 },   // PR-18 (K4-03): "LT2 · MT 0/3" / "Target 6.5 · KCK" một dòng, không cắt
  { key: 'mt', nhan: t('MT gần nhất'), kieu: 'chu', rong: 150 },   // chủ SP 26/11: −18 cho cột Lịch thi; PR-18 (K4-03): −32 cho Lộ trình — tổng giữ 956
  { key: 'ho', nhan: t('Hỗ trợ'), kieu: 'chu', rong: 172 },
  { key: 'y', nhan: t('Ý thức'), kieu: 'chu', rong: 116 },   // PTA rà #1685: chip "RP 2.1 + M" vừa — không "…"
  { key: 'lich', nhan: t('Lịch thi'), kieu: 'chu', rong: 152 },   // GD-13a: ô Lịch thi nay là chữ (⑥ .lt-nho) — bớt 16 px cho Ý thức, tổng cố định giữ 956
  { key: 'viec', nhan: t('Việc cần làm'), kieu: 'viec' },
  { key: 'nut', nhan: '', kieu: 'nut', rong: 48 },
];
/** CX (không có Công việc): cột Việc thành cột Phụ huynh giãn (SĐT bấm gọi). TVV: không cột Phụ huynh (chủ SP 27/10 — SĐT ở thẻ 375 và hồ sơ). */
/* L42 (chủ SP 07/12): tạm ẩn PH → CX không cột Phụ huynh (bỏ luôn cột Việc — CX không có Công việc). */
const cotHv = (vai?: VaiBang): CotBang[] => (!vai || vai.coViec ? COT_HV
  : HIEN_PH ? COT_HV.map((c) => (c.key === 'viec' ? { key: 'ph', nhan: t('Phụ huynh'), kieu: 'viec' } : c)) : COT_HV.filter((c) => c.key !== 'viec'));

/**
 * Ô Lịch thi: MỘT trạng thái (N153, chủ SP 08/12). Sau thi thật → chỉ nhãn "Thi thật xong · chờ KQ / chờ bước tiếp" — giai đoạn từ máy chủ (`sauThi` TVV / CX,
 * `choKq` mọi vai — cùng nguồn lọc "Đã thi · chờ kết quả"), KHÔNG suy từ ngày thi đã qua (trước đây chip "Đã thi … · chờ KQ" theo ngày nằm cạnh nhãn "chờ bước tiếp").
 * TVV / CX bấm nhãn = panel một em. Còn lại: chip lịch; em ngoài danh sách lớp chưa có `lich` → dự kiến thi.
 */
function OLich({ h, ev, onMoEm }: { h: HvGon; ev?: EmVai; onMoEm?: (id: number) => void }) {
  const sau = ev?.sauThi ?? (h.choKq ? { giaiDoan: 'da_thi_cho_kq' as const, quaHan: false } : null);
  if (sau && chuSauThi(sau)) return ev?.sauThi && onMoEm
    ? <button type="button" className="inline-flex cursor-pointer appearance-none border-0 bg-transparent p-0 align-top hover:underline" onClick={() => onMoEm(h.id)}><NhanSauThi s={sau} /></button>
    : <NhanSauThi s={sau} />;
  return h.lich || !ev ? <ChipLichThi l={h.lich} /> : <span className="text-xs text-slate-300"><ExamPlanText plan={ev.duKienThi} /></span>;
}

/** Một lớp của danh sách theo lớp (HV-LOP-SUA): `dau` = các ô của hàng lớp (nơi gọi dựng, lưới thẳng cột — bài học UX-A); `hv` chỉ vẽ khi `mo`. */
export type NhomLop = { id: number; nhan: string; dau: ReactNode; mo: boolean; onMo: () => void; hv: HvGon[] };
type PropsBang = {
  nhom: NhomLop[]; lop: Map<number, LopGon>; viec: Map<number, ViecEm[]>; nguCanh: NguCanhDs; onMoViec: MoViec;
  moXuLy: MoXuLy; mucCua: MucCuaDong; vai?: VaiBang;
  /** Người xem là TVV — chip việc gom theo tab Công việc của TVV. */
  tvv?: boolean;
  /** Chữ ô tìm (≥ 2 chữ) — tô hồng chữ khớp + nền dòng khớp. */
  tim?: string;
  /** Việc của người xem đã tải xong (`/my-work`) — chưa tải thì giữ cột Việc, tải xong mà không em nào có việc thì bỏ cột (chủ SP 26/11: không cột trống rộng). */
  viecDaTai?: boolean;
};

/** Hàng lớp (mockup U04 `.hl-lop`): ▸ + các ô lưới; bấm cả hàng mở / gập, bấm link / nút con thì để yên (`boQuaNutCon`). */
function HangLop({ g }: { g: NhomLop }) {
  return (
    <div className={`hl-lop ${g.mo ? 'mo-lop' : ''}`} onClick={(e) => boQuaNutCon(e, g.onMo)}>
      <MuiTenMo mo={g.mo} onMo={g.onMo} nhan={g.nhan} />
      {g.dau}
    </div>
  );
}

/** Khoá dải đang mở của em (dữ liệu chuyển lớp dở có thể có cùng em ở hai lớp → khoá theo lớp + em). */
const khoaEm = (h: HvGon) => `${h.classId}:${h.id}`;
function useDai() {
  const [dai, setDai] = useState<ReadonlySet<string>>(new Set());
  return { co: (k: string) => dai.has(k), doi: (k: string) => setDai((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; }) };
}

/**
 * BẢNG "TẤT CẢ" THEO LỚP (V11 U04, chủ SP duyệt 03/11): hàng lớp rồi — chỉ lớp đang mở — bảng em có tiêu đề cột riêng (B10: lớp gập không có hàng tiêu đề).
 * Cột: Học viên · Lộ trình · MT gần nhất · Hỗ trợ · Ý thức · Lịch thi · Việc cần làm · ⋯. Bấm ô Overall → dải dưới hàng em.
 */
export function BangHvGon({ nhom, lop, viec, nguCanh, onMoViec, moXuLy, mucCua, vai, tim, tvv, viecDaTai }: PropsBang) {
  const dai = useDai();
  /* Chủ SP 26/11 ("cột Việc cần làm trống mà rộng"): không em nào (trong mọi lớp đang lọc) có việc của người xem → bỏ cột; cột Học viên co giãn nhận phần dư
     (luật cột NH9: Học viên vừa đủ tên, các cột còn lại chia đều). CX giữ cột Phụ huynh. ponytail: chỉ xét lớp đang hiện — lọc đổi thì bảng tính lại. */
  const khongViec = !!viecDaTai && (!vai || vai.coViec) && !nhom.some((g) => g.hv.some((h) => viec.get(h.id)?.length));
  const cot = khongViec ? cotHv(vai).filter((c) => c.key !== 'viec') : cotHv(vai);
  const o = (h: HvGon, c: CotBang) => {
    const g = h.hang;
    const ev = vai?.em.get(h.id);
    const k = khoaEm(h);
    switch (c.key) {
      case 'ten': return <TenEm h={h} ev={ev} ds={nguCanh} tim={tim} />;
      case 'lo': return g
        ? <span className="block whitespace-normal"><b className="block font-medium tabular-nums text-slate-100" aria-label={g.loTrinh.soMt ? `${g.loTrinh.khacLop ? `${t('Lộ trình')} ${g.loTrinh.khacLop} · ` : ''}${t('MT đã xong / đã tạo')}: ${g.loTrinh.mt}/${g.loTrinh.soMt}` : undefined}>
            {/* #9: em khác lộ trình lớp (RF trong lớp LT1…) — lộ trình trước "MT x/y". */}
            {g.loTrinh.khacLop && `${g.loTrinh.khacLop} · `}{g.loTrinh.soMt ? `MT ${g.loTrinh.mt}/${g.loTrinh.soMt}` : '—'}</b>
            <span className="dong2">Target <TargetText band={g.loTrinh.target} kck={g.loTrinh.target != null && g.loTrinh.kck} /></span></span>
        : <span className="block whitespace-normal text-xs text-faint">{lop.get(h.classId)?.programmeName ? dich(lop.get(h.classId)!.programmeName!) : '—'}</span>;
      case 'mt': return g ? <OMtGan g={g} mo={dai.co(k)} onMo={() => dai.doi(k)} /> : trong;
      case 'ho': return g ? <OHoTro h={g.hoTro} /> : trong;
      case 'y': return g ? <OYThuc h={h} g={g} lop={lop.get(h.classId)} onXuLy={() => moXuLy({ id: h.id, ten: h.ten, maLop: lop.get(h.classId)?.code ?? null })} /> : trong;
      case 'lich': return <OLich h={h} ev={ev} onMoEm={vai?.onMoEm} />;
      case 'viec': return <OViecCan v={viec.get(h.id)} tvv={tvv} onMo={onMoViec} />;
      case 'ph': return ev ? <span className="block text-sm"><OPhuHuynh l={ev.lienHe} /></span> : trong;
      default: return <MenuEm h={h} lop={lop.get(h.classId)} ev={ev} mucCua={mucCua} />;
    }
  };
  return (
    <div className="bang-hv" data-khong-viec={khongViec || undefined}>
      {nhom.map((g) => (
        <section key={g.id} aria-label={g.nhan}>
          <HangLop g={g} />
          {g.mo && g.hv.length > 0 && (
            <Bang ten={t('Danh sách học sinh')} cot={cot} hang={g.hv} khoa={khoaEm} khung={false} the375={false} dinh
              hangRieng={(h) => (
                <>
                  <tr className={`do-hang ${khopTim(h.ten, tim) >= 0 ? 'hang-khop' : ''}`}>
                    {cot.map((c) => <OBang key={c.key} c={c}>{o(h, c)}</OBang>)}
                  </tr>
                  {dai.co(khoaEm(h)) && <tr className="hang-dai"><td colSpan={cot.length}><DaiEm g={h.hang} v={viec.get(h.id)} onMoViec={onMoViec} /></td></tr>}
                </>
              )} />
          )}
        </section>
      ))}
    </div>
  );
}

/** Điện thoại (< 640 px): hàng lớp (▾ + `dau`) rồi mỗi em một thẻ ≤ 4 dòng (B26): tên + ⋯ · TVV · lộ trình · Overall · SOS · Ý thức · Lịch thi · 1 việc. */
export function TheHvGon({ nhom, ...p }: PropsBang) {
  const dai = useDai();
  return (
    <div className="bang-hv">
      {nhom.map((g) => (
        <section key={g.id} aria-label={g.nhan}>
          <HangLop g={g} />
          {g.mo && g.hv.map((h) => <TheEm key={khoaEm(h)} h={h} mo={dai.co(khoaEm(h))} onMo={() => dai.doi(khoaEm(h))} {...p} />)}
        </section>
      ))}
    </div>
  );
}

function TheEm({ h, mo, onMo, lop, viec, nguCanh, onMoViec, moXuLy, mucCua, vai, tim, tvv }: Omit<PropsBang, 'nhom'> & { h: HvGon; mo: boolean; onMo: () => void }) {
  const g = h.hang;
  const v = viec.get(h.id);
  const ev = vai?.em.get(h.id);
  const ph = ev ? chuPhuHuynh(ev.lienHe) : null;
  const m = g?.mtGan;
  return (
    <article className="the-em">
      <div className="the-em-1">
        <Link className="ten-ho-so khong-mui min-w-0" to={`/hoc-vien/${h.id}`} state={{ ds: nguCanh }}><ToKhop chu={h.ten} tim={tim} /></Link>
        <span className="shrink-0"><MenuEm h={h} lop={lop.get(h.classId)} ev={ev} mucCua={mucCua} /></span>
      </div>
      <div className="the-em-2">
        {ev?.status === 'inactive' && <span>{t('Tạm dừng')}</span>}
        {g && g.loTrinh.soMt > 0 && <span className="tabular-nums">MT {g.loTrinh.mt}/{g.loTrinh.soMt}</span>}
        {m && g && <span className="inline-flex items-center gap-1"><NutOvr g={g} mo={mo} onMo={onMo} />
          {m.ovr != null && <span className="tabular-nums">{m.kyVong != null ? `${t('kỳ vọng {kv}', { kv: chuSo(m.kyVong)! })} · ` : ''}MT{m.mt}</span>}</span>}
      </div>
      <div className="the-em-3">
        {g?.hoTro.sos ? <ChipSos muc={g.hoTro.sos} kyNang={g.hoTro.kyNang.map((k) => skillShort(k))} /> : null}
        {g?.yThuc && <span className="inline-flex items-center gap-1 text-[13px] text-dim">{t('Ý thức')} <OYThuc h={h} g={g} lop={lop.get(h.classId)} onXuLy={() => moXuLy({ id: h.id, ten: h.ten, maLop: lop.get(h.classId)?.code ?? null })} /></span>}
        <OLich h={h} ev={ev} onMoEm={vai?.onMoEm} />
      </div>
      {vai && !vai.coViec ? (HIEN_PH && ev && (ph || ev.lienHe.parentPhone) && (
        <div className="flex min-w-0 items-baseline gap-1.5 text-xs text-slate-400">
          <span className="shrink-0">{t('Phụ huynh')}</span>
          {ph && <span className="min-w-0 truncate text-slate-300">{ph}</span>}
          {ev.lienHe.parentPhone && <a href={`tel:${ev.lienHe.parentPhone.replace(/[^\d+]/g, '')}`} className="inline-flex min-h-[44px] items-center tabular-nums text-slate-300 no-underline">{ev.lienHe.parentPhone}</a>}
        </div>
      )) : !!v?.length && <OViecCan v={v} tvv={tvv} onMo={onMoViec} />}
      {mo && <DaiEm g={g} v={v} onMoViec={onMoViec} />}
    </article>
  );
}

/** Trạng thái Case · PA của một em SOS: quá hạn · chưa có PA · đang làm. */
function trangThaiCase(r: DongSos): { chu: string; tone: 'late' | 'doing' } {
  const soPa = r.cases.reduce((s, c) => s + c.pa.length, 0);
  if (coPaQuaHan(r)) return { chu: t('Quá hạn'), tone: 'late' };
  if (!soPa) return { chu: t('Chưa có PA'), tone: 'late' };
  return { chu: t('Đang làm'), tone: 'doing' };
}
export const coPaQuaHan = (r: DongSos) => r.cases.some((c) => c.viecTiep?.quaHan);

const COT_SOS: CotBang[] = [
  { key: 'ten', nhan: t('Học viên'), kieu: 'ten', rong: 240 },
  { key: 'muc', nhan: t('Mức · kỹ năng'), kieu: 'chu', rong: 180 },
  { key: 'tu', nhan: t('Từ'), kieu: 'tuan', rong: 100 },
  { key: 'ovr', nhan: t('Overall / kỳ vọng'), kieu: 'chu', rong: 170 },
  { key: 'case', nhan: t('Case · PA'), kieu: 'chu', rong: 260 },
  { key: 'viec', nhan: t('Việc cần làm'), kieu: 'viec', rong: 240 },
];

/**
 * CHẾ ĐỘ ĐANG SOS (khu d — làm lại theo dõi SOS): Học viên · Mức · kỹ năng · Từ (tuần của lượt SOS) · Overall / kỳ vọng · Case · PA · Việc cần làm (GD-13a: việc CỦA TÔI, như Tất cả).
 * PR-30 (mockup `mockup-sos-mo-rong-em-2026-12-17.html`): tên = link hồ sơ · nút ▾ · bấm chỗ trống của hàng · ô "n Case · n PA" = MỞ RỘNG em ngay dưới hàng
 * (`MoRongSos`, một em một lúc; 375 cuối thẻ). Ghi vẫn qua panel: "Xem chi tiết" → panel một em, Case đang chọn mở sẵn (`onMo`).
 */
export function BangSosGon({ rows, hang, nguCanh, onMo, viec, tvv, onMoViec, lop, onDoi }: {
  rows: DongSos[]; hang: Map<number, HangHv | undefined>; nguCanh: NguCanhDs; onMo: (r: DongSos, caseId: number | null) => void; viec: Map<number, ViecEm[]>; tvv?: boolean; onMoViec: MoViec;
  /** Quyền của người xem theo lớp của em (`coTheBaoCase` → "+ Case" trong vùng mở rộng). */ lop: ReadonlyMap<number, LopGon>; onDoi: () => void;
}) {
  const { homNay } = useNgayNghiepVu();
  const [mo, setMo] = useState<number | null>(null);
  const [baoCase, setBaoCase] = useState<{ r: DongSos; kn: string | null } | null>(null);
  const doiMo = (r: DongSos) => setMo((m) => (m === r.attemptId ? null : r.attemptId));
  const o = (r: DongSos, c: CotBang) => {
    switch (c.key) {
      case 'ten': return (
        <span className="block min-w-0">
          <TenMoRong s={{ id: r.studentId, fullName: r.ten }} mo={mo === r.attemptId} onMo={() => doiMo(r)} ds={nguCanh} />
          <span className="block text-xs font-normal text-slate-400">{r.classCode}</span>
        </span>);
      case 'muc': return <ChipSos muc={r.sosLevel} kyNang={r.kyNang.map((k) => skillShort(k))} dot={r.luot} ten={r.ten} thuong={!r.ft} />;
      case 'tu': return <span className="tabular-nums">{tuanLich(r.tuan, homNay)}</span>;
      case 'ovr': {
        const m = hang.get(r.studentId)?.mtGan;
        const ke = hang.get(r.studentId)?.ke;
        return m ? (
          <span className="inline-flex flex-wrap items-baseline gap-1">
            <ODiem so={chuSo(m.ovr)} kq={kqOverall(m.ovr, m.kyVong)} nhan="Overall" /><span className="text-slate-400">/ {chuSo(m.kyVong) ?? '—'}</span>
            {ke && <span className="text-xs text-slate-400">→ {ke.luot}{ke.kyVong != null ? ` ${chuSo(ke.kyVong)}` : ''}</span>}
          </span>) : trong;
      }
      case 'case': {
        const tt = trangThaiCase(r);
        return (
          <span className="flex flex-wrap items-center gap-1.5">
            <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 tabular-nums sm:min-h-0" onClick={() => doiMo(r)}
              aria-expanded={mo === r.attemptId} aria-controls={`mo-${r.studentId}`} aria-label={t('Case của {ten}', { ten: r.ten })}>{t('{c} Case · {p} PA', { c: r.cases.length, p: r.cases.reduce((s, x) => s + x.pa.length, 0) })}</button>
            <Nhan tone={tt.tone}>{tt.chu}</Nhan>
          </span>);
      }
      default: return <OViecCan v={viec.get(r.studentId)} tvv={tvv} onMo={onMoViec} />;
    }
  };
  const moRong = (r: DongSos) => (
    <MoRongSos r={r} viec={viec.get(r.studentId)} ds={nguCanh} coTheBaoCase={!!lop.get(r.classId)?.viewer.coTheBaoCase}
      onChiTiet={(caseId) => onMo(r, caseId)} onThemCase={(kn) => setBaoCase({ r, kn })} />
  );
  /* Bảng: hàng tự vẽ để có hàng mở ngay dưới (`tr.mo-em`, như hồ sơ lớp); 375: vùng mở cuối thẻ (`sauThe`) — bấm trong vùng mở không đóng thẻ. */
  const hangCua = (r: DongSos) => (
    <Fragment key={r.attemptId}>
      <tr className={`cursor-pointer ${mo === r.attemptId ? 'dang-mo' : ''}`} onClick={bamHang(() => doiMo(r))}>
        {COT_SOS.map((c) => <OBang key={c.key} c={c}>{o(r, c)}</OBang>)}
      </tr>
      {mo === r.attemptId && (
        <tr id={`mo-${r.studentId}`} className="mo-em">
          <td colSpan={COT_SOS.length} className="!h-auto !px-4 !pb-3.5 !pt-0 [background:var(--surface-2)]">{moRong(r)}</td>
        </tr>
      )}
    </Fragment>
  );
  return <>
    <Bang ten={t('Đang SOS')} cot={COT_SOS} hang={rows} khoa={(r) => r.attemptId} oCua={o} khung={false} deu hangRieng={hangCua}
      onHang={doiMo} dangMo={(r) => mo === r.attemptId}
      sauThe={(r) => mo === r.attemptId && <div id={`mo-${r.studentId}`} className="-mx-3 -mb-2.5 mt-2 px-3 pb-3 [background:var(--surface-2)]" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>{moRong(r)}</div>} dinh />
    {baoCase && <QuickReport open onClose={() => setBaoCase(null)} studentId={baoCase.r.studentId} studentName={baoCase.r.ten} lop={baoCase.r.classCode}
      kyNangDau={baoCase.kn} onDone={() => { setBaoCase(null); onDoi(); }} />}
  </>;
}
