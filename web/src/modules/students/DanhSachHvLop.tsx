import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { lazyHop } from '../../ui/lazyHop.tsx';
import { Link } from 'react-router-dom';
import { Bang, OBang, type CotBang } from '../../ui/Bang.tsx';
import { MuiTenMo, boQuaNutCon, MuiChev } from '../../ui/HangNhom.tsx';
import { useBamNgoai } from '../../ui/useBamNgoai.ts';
import { NoiTren } from '../../ui/NoiTren.tsx';
import { ChipSos } from '../../ui/ChipSos.tsx';
import { MenuDong, type MucMenu } from '../../ui/MenuDong.tsx';
import { CaseMo, OTrong, ChipCham, ChipHan, NhanS } from '../../ui/Nhan.tsx';
import { BacVp } from '../../ui/BadgeDuKien.tsx';
import { DauMuc } from '../../ui/DauMuc.tsx';
import { ODiem } from '../../ui/ODiem.tsx';
import { ExamPlanText } from '../../ui/ui.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { skillShort } from '../../lib/format.ts';
import { nhapDiemCua, type DongChoMenu, type LopCuaDong, type QuyenDong } from '../classes/thaoTacDongHocVien.tsx';
import { ChipLichThi, kqOverall } from './GocLichThi.tsx';
import { type DongSos } from './BangSos.tsx';
import { bamHang } from '../classes/TenEm.tsx';
import { OPhuHuynh } from './HocVienTheoVai.tsx';
import { NhanSauThi } from './HopGiaHan.tsx';
import { CHU_VIEC, O_TRONG, GIAI_THICH_KCK, HIEN_PH, KCK, bacDu, chuDuTen, chuSauThi, chuTenViec, kyThiCuaChuongTrinh, chuPhuHuynh, mocTuNhan, dongTieuChi, duongDotTest, duongHoSoHocVien, laDuyetHanVh, laViecCham, ngayNgan, nhanThang, shortDate, tenGon, tenMon, tenMonNgan, tenViecDu, tuanLich, type ExamPlan, type GiaiDoanSauThi, type HangHv, type LichThi, type LienHe, type NguCanhDs, type YThucDongHv } from '@shared/domain/index.ts';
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
  /** Đợt 40c-1: HV ngoài danh sách lớp (TVV / CX: Tạm dừng, chưa xếp lớp) không có bốn trường này. */
  ngaySinh?: string | null; dauVao?: number | null; dauVaoMt0?: true; dauVaoDu?: string; target?: { so: number | null; kck: boolean }; yThuc?: YThucDongHv;
  /** Lượt sớm nhất người xem còn ô chờ nhập của em (máy chủ `nhapDiemTheoEm`) — có thì ⋯ có "Nhập điểm". */
  nhapDiem?: { kind: string; attemptNo: number; luotLop?: number; dot: string | null };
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
/** Mức SOS + kỹ năng của dòng (cùng tập với tab Đang SOS). */
export type SosDong = { muc: number; kyNang: readonly string[]; tam?: boolean };

const chuSo = (n: number | null | undefined) => (n == null ? null : fmtBand(n));
const trong = <OTrong />;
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
  const nd = h.nhapDiem && lop ? nhapDiemCua(lop.id, thuong, [{ kind: h.nhapDiem.kind, kindLabel: h.nhapDiem.dot ?? h.nhapDiem.kind, myPending: ['*'], attemptNo: h.nhapDiem.attemptNo, luotLop: h.nhapDiem.luotLop }]) : null;
  const muc = mucCua({ id: h.id, ten: h.ten, dangHoc: true, nhapDiem: nd, status: ev?.status ?? 'active', ft: ev?.ft ?? !thuong, maLop: lop?.code ?? null,
    xuLyYThuc: !!h.yThuc?.hop.canLam, tvv: h.tvv ?? null, ghiKqThi: h.choKq?.coTheNhap ? { cycleId: h.choKq.cycleId } : null,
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

/** Tên HV (link hồ sơ, chữ khớp ô tìm tô hồng) · ngày sinh cạnh tên (bảng hẹp thì ẩn) · dòng phụ Tạm dừng; mũi trước tên mở dải dưới dòng (`DaiEm`). */
function TenEm({ h, ev, ds, tim, mo, onMo }: { h: HvGon; ev?: EmVai; ds: NguCanhDs; tim?: string; mo: boolean; onMo: () => void }) {
  return (
    <span className="hvl-ten">
      <MuiTenMo mo={mo} onMo={onMo} nhan={h.ten} />
      <span className="min-w-0">
        <Link className="ten-hv ten-ho-so khong-mui" to={`/hoc-vien/${h.id}`} state={{ ds }}><ToKhop chu={h.ten} tim={tim} /></Link>
        {ev?.status === 'inactive' && <span className="dong2">{t('Tạm dừng')}</span>}
      </span>
      {h.ngaySinh && <span className="hvl-ns" title={t('Ngày sinh')}>{ngayNgan(h.ngaySinh)}</span>}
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

/** Đợt 71i (U1-L01): viết nguyên tên lớp — ghép chữ lúc chạy (`vh-${tt}`) thì Tailwind bỏ luật, viên quá hạn hiện xám. */
const LOP_VH = { qua: 'vh vh-qua', cho: 'vh vh-cho', chua: 'vh vh-chua' } as const;
/** Một việc của tôi: ô có khung — tên việc (bấm làm tại chỗ) + viên chấm màu + ngày hạn; quá hạn "30/10" đỏ (vòng 2 chủ SP 03/11 khuya). */
function OMotViec({ x, onMo }: { x: ViecEm; onMo: (it: WorkItem) => void }) {
  const { homNay } = useNgayNghiepVu();
  const tt = x.quaHan ? 'qua' : laDuyetHanVh(x.it) ? 'cho' : 'chua';   // theo mã việc, không so chữ (đổi ngôn ngữ là lệch)
  const ten = { qua: CHU_VIEC.quaHan, cho: t('Chờ duyệt'), chua: CHU_VIEC.chuaXong }[tt];
  const ngay = x.han ? shortDate(x.han, homNay) : null;
  return (
    <span className={`o-viec ${x.quaHan ? 'o-viec-qua' : ''}`}>
      <button type="button" className="o-viec-ten" onClick={() => onMo(x.it)}>{bacDu(chuTenViec(tenViecDu(x.it)))}</button>
      <span className={LOP_VH[tt]} role="img" aria-label={[ten, ngay ? t('hạn {ngay}', { ngay }) : null].filter(Boolean).join(', ')}>{ngay}</span>
    </span>
  );
}

/** Chip một việc: tên việc + đầu việc chính in đậm (`tenViecDu`, cùng tên với Công việc); quá hạn thì chip đỏ (V22). */
function ChipViec({ x, onBam }: { x: ViecEm; onBam: () => void }) {
  const { homNay } = useNgayNghiepVu();
  const v = tenViecDu(x.it), chu = [bacDu(chuDuTen(v)), x.han && t('hạn {ngay}', { ngay: shortDate(x.han, homNay) })].filter(Boolean).join(' · ');
  return (
    <button type="button" className={`hvl-chip ${x.quaHan ? 'qua' : ''}`} title={chu} aria-label={x.quaHan ? `${t('Quá hạn')}: ${chu}` : chu} onClick={onBam}>
      <span>{v.viec && bacDu(v.viec)}{v.dau && <b> {bacDu(v.dau)}</b>}</span>
    </button>
  );
}
/** Ô "Việc của bạn" (N493): CHỈ việc của người đang xem — chip việc gấp nhất, bấm là làm tại chỗ; từ việc thứ hai gộp "+n", bấm ra danh sách. Không việc = ô trống. */
export function OViecCan({ v, onMo }: { v: ViecEm[] | undefined; onMo: MoViec }) {
  const { homNay } = useNgayNghiepVu();
  const hien = v?.filter((x) => !laViecCham(x.it)) ?? [];   // chủ SP 29/11: dòng HV không kể việc chấm
  if (!hien.length) return null;
  const ds = hien.map((x) => x.it), con = hien.slice(1);
  return (
    <span className="hvl-viec">
      <ChipViec x={hien[0]} onBam={() => onMo(hien[0].it, ds)} />
      {con.length > 0 && <MenuDong luonHien lopNut="hvl-chip nua" mat={<>+{con.length}</>} nhan={t('Thêm {n} việc', { n: con.length })}
        muc={con.map((x) => ({ key: x.it.key, nhan: [bacDu(chuDuTen(tenViecDu(x.it))), x.han && shortDate(x.han, homNay)].filter(Boolean).join(' · '), onChon: () => onMo(x.it, ds) }))} />}
    </span>
  );
}
/** Mở một việc tại trang; `ds` = các việc cùng loại (panel có "Việc tiếp"). */
export type MoViec = (it: WorkItem, ds?: WorkItem[]) => void;

/** Overall của MT gần nhất (✓ / = / ✗ trên số); có điểm môn → nút mở dải điểm từng môn dưới hàng. */
function NutOvr({ g, mo, onMo }: { g: HangHv; mo: boolean; onMo: () => void }) {
  const m = g.mtGan!;
  const so = m.ovr == null ? <span className="text-sm text-dim">{t('Chưa có Overall')}</span>
    : <ODiem so={chuSo(m.ovr)} kq={kqOverall(m.ovr, m.kyVong)} kck={g.loTrinh.kck} nhan="Overall" />;
  if (!KN5.some((k) => m.kn[k] != null)) return so;
  return (
    <button type="button" className="o-ovr" aria-expanded={mo} aria-label={t('Điểm từng môn MT{n}', { n: m.mt })} onClick={onMo}>
      {so}<MuiChev noi nho mo={mo} />
    </button>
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
 * DẢI DƯỚI DÒNG HV (U04 ý 2 + 25; Đợt 40c-1 nhận thêm các ô đã rời bảng): điểm lượt gần nhất (Overall + 5 môn, tiêu đề "MT2 · W4 SEP · kỳ vọng 7.0") · Lộ trình ·
 * Case · PA đang mở · Trao đổi với PH · mọi việc. Dữ liệu đã nạp — không request.
 */
function DaiEm({ h, g, v, lop, onMoViec }: { h: HvGon; g: HangHv | undefined; v: ViecEm[] | undefined; lop: LopGon | undefined; onMoViec: MoViec }) {
  const { homNay } = useNgayNghiepVu();
  const m = g?.mtGan, lt = g?.loTrinh, ph = h.yThuc?.hop.baoPh;
  const loTrinh = lt ? [lt.khacLop, lt.soMt ? `MT ${lt.mt}/${lt.soMt}` : null].filter(Boolean).join(' · ') : lop?.programmeName ? dich(lop.programmeName) : '';
  const khoi = (ten: ReactNode, ruot: ReactNode) => <div className="hvl-dai-k"><DauMuc cap="span" chu={ten} /><span className="text-sm tabular-nums">{ruot}</span></div>;
  return (
    <div className="hvl-dai">
      {m && g && (m.ovr != null || KN5.some((k) => m.kn[k] != null)) && (
        <div className="hvl-dai-k">
          <DauMuc cap="span" chu={<span><Link className="link" to={duongDotTest({ id: m.id })}>MT{m.mt}</Link>{m.tuan ? ` · ${tuanLich(m.tuan, homNay)}` : ''}{m.kyVong != null && <span className="font-medium text-faint"> · {t('kỳ vọng {kv}', { kv: chuSo(m.kyVong)! })}</span>}</span>} />
          <span className="hvl-dai-kn">
            {m.ovr != null && <span className="okn"><span className="okn-t">Overall</span><ODiem so={chuSo(m.ovr)} kq={kqOverall(m.ovr, m.kyVong)} kck={g.loTrinh.kck} nhan="Overall" /></span>}
            {KN5.map((k) => <OKn key={k} k={k} g={g} />)}
          </span>
        </div>
      )}
      {loTrinh && khoi(t('Lộ trình'), loTrinh)}
      {g && g.hoTro.soCase > 0 && khoi('Case · PA', t('{c} Case · {p} PA', { c: g.hoTro.soCase, p: g.hoTro.soPa }))}
      {ph && khoi(t('Trao đổi với PH'), <>{t('lần {lan}', { lan: bacDu(dich(ph.lan)) })} <OBaoPh ph={ph} /></>)}
      {!!v?.length && (
        <div className="hvl-dai-k">
          <DauMuc cap="span" chu={t('Việc của bạn')} so={v.length} />
          <ul className="hvl-dai-v">{v.map((x) => <li key={x.it.key}><OMotViec x={x} onMo={onMoViec} /></li>)}</ul>
        </div>
      )}
    </div>
  );
}
function OBaoPh({ ph }: { ph: NonNullable<YThucDongHv['hop']['baoPh']> }) {
  const { homNay } = useNgayNghiepVu();
  return <span className={`vh ${ph.xong ? 'vh-xong' : 'vh-chua'}`}>{ph.xong ? (ph.ngay ? t('Đã báo {ngay}', { ngay: shortDate(ph.ngay, homNay) }) : t('Đã báo PH')) : t('Chưa báo')}</span>;
}

/**
 * Ý THỨC (K7 của U10, chủ SP 03/11): chip bậc bấm → hộp nhỏ ngay dưới chip — Cần làm · Vi phạm chờ · Đã tới · Lần này · Trao đổi với PH; "Hồ sơ ›" sang tab Ý thức hồ sơ HV;
 * "Xác nhận xử lý" (người ghi vi phạm được, khi em đang cần xử lý) mở panel Xác nhận của TRANG như ⋯ (Đợt 22 Việc 10: dòng đổi chỗ khi tải lại, panel vẫn còn). Dữ liệu từ trạng thái Ý thức trang đã đọc (+1 câu Trao đổi với PH).
 */
function OYThuc({ h, lop, onXuLy }: { h: HvGon; lop: LopGon | undefined; onXuLy: () => void }) {
  if (!h.yThuc) return null;
  const y = h.yThuc.hop, chip = mocTuNhan(dich(h.yThuc.bac));   // N346: đủ tên bậc ("RP 2.1 + M")
  const cl = y.canLam;
  const tieu = t('Ý thức · {ten}', { ten: h.ten }), bac = h.yThuc.bac;
  return (
    <HopNho nutLop="nut-bac" nhan={[tieu, chip, h.yThuc.dang && t('đang xử lý')].filter(Boolean).join(' · ')} rong
      nut={h.yThuc.dang ? <ChipCham tone="doing">{chip}</ChipCham> : <BacVp nhan={bac} />}>{(dong) => <>
      <b className="block text-[14px]">{tieu}</b>
      <dl className="hop-dl">
        <dt>{t('Cần làm')}</dt>
        <dd>{!cl ? O_TRONG : (cl.han ?? null) ? <ChipHan loai="xu-ly-vi-pham" han={cl.han!} /> : t('Bắt buộc xử lý')}</dd>
        {y.viPhamCho > 0 && <><dt>{t('Vi phạm chờ')}</dt><dd className="tabular-nums">{y.viPhamCho}</dd></>}
        <dt>{t('Mốc')}</dt><dd>{chip}</dd>
        <dt>{t('Lần này')}</dt><dd>{bacDu(dich(y.lanNay))}</dd>
        {y.baoPh && <><dt>{t('Trao đổi với PH')}</dt><dd>{t('lần {lan}', { lan: bacDu(dich(y.baoPh.lan)) })} <OBaoPh ph={y.baoPh} /></dd></>}
      </dl>
      <span className="hop-chan">
        <Link className="btn btn-sm" to={duongHoSoHocVien(h.id, { tab: 'y-thuc' })}>{t('Hồ sơ')} ›</Link>
        {cl && lop?.viewer.coTheGhiViPham && <button type="button" className="btn btn-sm btn-primary" onClick={() => { dong(); onXuLy(); }}>{t('Xác nhận xử lý')}</button>}
      </span>
    </>}</HopNho>
  );
}

/*
 * CỘT CỦA TẤT CẢ (N493, khung v75 màn 1). `rong` = bề ngang ít nhất để không chữ nào đè nhau, gồm đệm 8 px mỗi bên (tổng 1036 = khung ở 1280 khi cột lọc đang mở);
 * phần dư chia đều theo tỉ lệ (`deu`), ngày sinh và đệm 12 px chỉ khi bảng rộng (index.css `@container`). Hẹp hơn tổng thì bảng cuộn ngang. Không đo bằng JS (N497).
 */
const COT_HV: CotBang[] = [
  { key: 'ten', nhan: t('Học viên'), kieu: 'ten', rong: 194 },
  { key: 'vao', nhan: t('Đầu vào'), kieu: 'so', rong: 64 },
  { key: 'target', nhan: 'Target', kieu: 'so', rong: 58 },
  { key: 'thi', nhan: t('Dự kiến thi'), kieu: 'so', rong: 94 },
  { key: 'tvv', nhan: t('TVV'), kieu: 'chu', rong: 114 },
  { key: 'y', nhan: t('Ý thức'), kieu: 'chu', rong: 98 },
  { key: 'sos', nhan: 'SOS', kieu: 'chu', rong: 138 },
  { key: 'viec', nhan: t('Việc của bạn'), kieu: 'viec', rong: 228 },
  { key: 'nut', nhan: '', kieu: 'nut', rong: 48 },
];
/** CX không có Công việc: không cột Việc (có PH thì là cột Phụ huynh, `HIEN_PH`). BPXL không xem Ý thức. TVV đang xem "HV của tôi": không cột TVV. */
const cotHv = (vai: VaiBang | undefined, xemYThuc: boolean, anTvv: boolean): CotBang[] => COT_HV
  .map((c): CotBang => (HIEN_PH && c.key === 'viec' && vai && !vai.coViec ? { key: 'ph', nhan: t('Phụ huynh'), kieu: 'viec', rong: 228 } : c))
  .filter((c) => (c.key !== 'viec' || !vai || vai.coViec) && (c.key !== 'y' || xemYThuc) && (c.key !== 'tvv' || !anTvv))
  .map((c) => (c.key === 'nut' && !xemYThuc ? { ...c, rong: 128 } : c));   // BPXL chỉ có "Việc tuỳ chỉnh": nút chữ, không ⋯ một mục (K4)

/** Ô Dự kiến thi: ngày đã chốt / đã thi, không có thì tháng (tuần ở `title`); chưa có lịch thì trống. Đã thi thì dòng phụ "chờ KQ" / "chờ bước tiếp" — cùng nguồn với `OLich`. */
function ODuKienThi({ h, ev, onMoEm }: { h: HvGon; ev?: EmVai; onMoEm?: (id: number) => void }) {
  const { homNay } = useNgayNghiepVu();
  const sau = ev?.sauThi ?? (h.choKq ? { giaiDoan: 'da_thi_cho_kq' as const, quaHan: false } : null), l = h.lich;
  const moc = l?.ngay ? ngayNgan(l.ngay) : l?.thang ? nhanThang(l.thang) : !l && ev && ev.duKienThi.confidence !== 'none' ? <ExamPlanText plan={ev.duKienThi} /> : null;
  const chu = sau && chuSauThi(sau) ? <span className="dong2" style={sau.quaHan ? { color: 'rgb(var(--late-rgb))' } : undefined} title={chuSauThi(sau)!}>{sau.giaiDoan === 'da_thi_cho_kq' ? t('chờ KQ') : t('chờ bước tiếp')}</span> : null;
  return <span className="block" title={[l?.trangThai === 'chua-chot-ngay' && t('Chưa chốt ngày thi'), l?.tuan && tuanLich(l.tuan, homNay)].filter(Boolean).join(' · ') || undefined}>{moc}{chu && (ev?.sauThi && onMoEm ? <button type="button" className="tai-cho" onClick={() => onMoEm(h.id)}>{chu}</button> : chu)}</span>;
}

/**
 * Ô Lịch thi: MỘT trạng thái (N153, chủ SP 08/12). Sau thi thật → chỉ nhãn "Thi thật xong · chờ KQ / chờ bước tiếp" — giai đoạn từ máy chủ (`sauThi` TVV / CX,
 * `choKq` mọi vai — cùng nguồn lọc "Đã thi · chờ kết quả"), KHÔNG suy từ ngày thi đã qua (trước đây chip "Đã thi … · chờ KQ" theo ngày nằm cạnh nhãn "chờ bước tiếp").
 * TVV / CX bấm nhãn = panel một em. Còn lại: chip lịch; em ngoài danh sách lớp chưa có `lich` → dự kiến thi.
 */
function OLich({ h, ev, onMoEm }: { h: HvGon; ev?: EmVai; onMoEm?: (id: number) => void }) {
  const sau = ev?.sauThi ?? (h.choKq ? { giaiDoan: 'da_thi_cho_kq' as const, quaHan: false } : null);
  if (sau && chuSauThi(sau)) return ev?.sauThi && onMoEm
    ? <button type="button" className="tai-cho inline-flex cursor-pointer appearance-none border-0 bg-transparent p-0 align-top" onClick={() => onMoEm(h.id)}><NhanSauThi s={sau} /></button>
    : <NhanSauThi s={sau} />;
  return h.lich || !ev ? <ChipLichThi l={h.lich} /> : <span className="text-xs text-slate-300"><ExamPlanText plan={ev.duKienThi} /></span>;
}

/** Một lớp của danh sách theo lớp (HV-LOP-SUA): `dau` = các ô của hàng lớp (nơi gọi dựng, lưới thẳng cột — bài học UX-A); `hv` chỉ vẽ khi `mo`. */
export type NhomLop = { id: number; nhan: string; dau: ReactNode; mo: boolean; onMo: () => void; hv: HvGon[] };
type PropsBang = {
  nhom: NhomLop[]; lop: Map<number, LopGon>; viec: Map<number, ViecEm[]>; nguCanh: NguCanhDs; onMoViec: MoViec;
  moXuLy: MoXuLy; mucCua: MucCuaDong; vai?: VaiBang;
  /** Ô SOS của dòng · vai xem được Ý thức không · TVV đang xem "HV của tôi" (không cột TVV). */
  sosCua: (h: HvGon) => SosDong | undefined; xemYThuc: boolean; anTvv: boolean;
  /** Chữ ô tìm (≥ 2 chữ) — tô hồng chữ khớp + nền dòng khớp. */
  tim?: string;
  /** Việc của người xem đã tải xong (`/my-work`) — chưa tải thì giữ cột Việc, tải xong mà không em nào có việc thì bỏ cột (chủ SP 26/11: không cột trống rộng). */
  viecDaTai?: boolean;
};

/** Hàng lớp (mockup U04 `.hl-lop`): ▸ + các ô lưới; bấm cả hàng mở / gập, bấm link / nút con thì để yên (`boQuaNutCon`). */
function HangLop({ g }: { g: Pick<NhomLop, 'nhan' | 'dau' | 'mo' | 'onMo'> }) {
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

/** BẢNG "TẤT CẢ" THEO LỚP: hàng lớp rồi — chỉ lớp đang mở — bảng HV có tiêu đề cột riêng (B10: lớp gập không có hàng tiêu đề). Cột: `COT_HV`; mũi trước tên → dải dưới dòng. */
export function BangHvGon({ nhom, lop, viec, nguCanh, onMoViec, moXuLy, mucCua, vai, tim, sosCua, xemYThuc, anTvv, viecDaTai }: PropsBang) {
  const dai = useDai();
  /* Chủ SP 26/11 ("cột Việc cần làm trống mà rộng"): không HV nào (trong mọi lớp đang lọc) có việc của người xem → bỏ cột. ponytail: chỉ xét lớp đang hiện — lọc đổi thì bảng tính lại. */
  const khongViec = !!viecDaTai && (!vai || vai.coViec) && !nhom.some((g) => g.hv.some((h) => viec.get(h.id)?.some((v) => !laViecCham(v.it))));
  const cot = cotHv(vai, xemYThuc, anTvv).filter((c) => !khongViec || c.key !== 'viec');
  const o = (h: HvGon, c: CotBang) => {
    const ev = vai?.em.get(h.id), l = lop.get(h.classId), k = khoaEm(h);
    switch (c.key) {
      case 'ten': return <TenEm h={h} ev={ev} ds={nguCanh} tim={tim} mo={dai.co(k)} onMo={() => dai.doi(k)} />;
      case 'vao': return h.dauVaoMt0 || h.dauVaoDu ? <>{chuSo(h.dauVao)}<span className="dong2 dong2-mt0" title={h.dauVaoDu && t('{du} kỹ năng', { du: h.dauVaoDu })}>{[h.dauVaoMt0 && 'MT0', h.dauVaoDu].filter(Boolean).join(' · ')}</span></> : chuSo(h.dauVao);
      case 'target': return h.target?.so != null ? <>{chuSo(h.target.so)}{h.target.kck && <span className="dong2" title={GIAI_THICH_KCK}>{KCK}</span>}</> : h.target?.kck ? <span title={GIAI_THICH_KCK}>{KCK}</span> : null;
      case 'thi': return <ODuKienThi h={h} ev={ev} onMoEm={vai?.onMoEm} />;
      case 'tvv': return h.tvv ? <span title={h.tvv}>{tenGon(h.tvv)}</span> : <span className="text-faint">{t('Chưa có TVV')}</span>;
      case 'y': return <OYThuc h={h} lop={l} onXuLy={() => moXuLy({ id: h.id, ten: h.ten, maLop: l?.code ?? null })} />;
      case 'sos': { const s = sosCua(h); return s && <ChipSos muc={s.muc} kyNang={s.kyNang.map((x) => skillShort(x))} tam={s.tam} ten={h.ten} thuong={l?.scoringMode === 'ratio'} />; }
      case 'viec': return <OViecCan v={viec.get(h.id)} onMo={onMoViec} />;
      case 'ph': return ev ? <span className="block text-sm"><OPhuHuynh l={ev.lienHe} /></span> : trong;
      default: return <MenuEm h={h} lop={l} ev={ev} mucCua={mucCua} />;
    }
  };
  return (
    <div className="bang-hv">
      {nhom.map((g) => (
        <section key={g.id} aria-label={g.nhan}>
          <HangLop g={g} />
          {g.mo && g.hv.length > 0 && (
            <Bang ten={t('Danh sách học sinh')} cot={cot} hang={g.hv} khoa={khoaEm} khung={false} the375={false} dinh deu
              hangRieng={(h) => (
                <>
                  <tr className={`do-hang ${khopTim(h.ten, tim) >= 0 ? 'hang-khop' : ''}`}>
                    {cot.map((c) => <OBang key={c.key} c={c}>{o(h, c)}</OBang>)}
                  </tr>
                  {dai.co(khoaEm(h)) && <tr className="hang-dai"><td colSpan={cot.length}><DaiEm h={h} g={h.hang} v={viec.get(h.id)} lop={lop.get(h.classId)} onMoViec={onMoViec} /></td></tr>}
                </>
              )} />
          )}
          {g.mo && g.hv.length === 0 && <p className="hvl-trong">{t('Chưa có HV')}</p>}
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

function TheEm({ h, mo, onMo, lop, viec, nguCanh, onMoViec, moXuLy, mucCua, vai, tim, sosCua }: Omit<PropsBang, 'nhom'> & { h: HvGon; mo: boolean; onMo: () => void }) {
  const g = h.hang;
  const v = viec.get(h.id);
  const ev = vai?.em.get(h.id);
  const ph = ev ? chuPhuHuynh(ev.lienHe) : null;
  const m = g?.mtGan, s = sosCua(h);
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
        {s && <ChipSos muc={s.muc} kyNang={s.kyNang.map((k) => skillShort(k))} tam={s.tam} />}
        {h.yThuc && <span className="inline-flex items-center gap-1 text-[13px] text-dim">{t('Ý thức')} <OYThuc h={h} lop={lop.get(h.classId)} onXuLy={() => moXuLy({ id: h.id, ten: h.ten, maLop: lop.get(h.classId)?.code ?? null })} /></span>}
        <OLich h={h} ev={ev} onMoEm={vai?.onMoEm} />
      </div>
      {vai && !vai.coViec ? (HIEN_PH && ev && (ph || ev.lienHe.parentPhone) && (
        <div className="flex min-w-0 items-baseline gap-1.5 text-xs text-slate-400">
          <span className="shrink-0">{t('Phụ huynh')}</span>
          {ph && <span className="min-w-0 truncate text-slate-300">{ph}</span>}
          {ev.lienHe.parentPhone && <a href={`tel:${ev.lienHe.parentPhone.replace(/[^\d+]/g, '')}`} className="inline-flex min-h-[44px] items-center tabular-nums text-slate-300 no-underline">{ev.lienHe.parentPhone}</a>}
        </div>
      )) : !!v?.length && <OViecCan v={v} onMo={onMoViec} />}
      {mo && <DaiEm h={h} g={g} v={v} lop={lop.get(h.classId)} onMoViec={onMoViec} />}
    </article>
  );
}

export const coPaQuaHan = (r: DongSos) => r.cases.some((c) => c.viecTiep?.quaHan);
/** Chưa mở Case nào, hoặc còn Case chưa có phương án (khung v75 `doc().chua`). HV chỉ còn Case tạm / ẩn sau thi thật (`caseAn`): không tính, như Tổng quan CX. */
export const chuaCoPa = (r: DongSos) => (!r.cases.length && !r.caseAn) || r.cases.some((c) => !c.done && !c.pa.length);
/** Trạng thái Case · PA của một HV SOS: quá hạn · n chưa có PA · n chờ xác nhận; còn lại "Đang mở" (null). */
function trangThaiCase(r: DongSos): { chu: string; tone: 'qua' | 'cho' } | null {
  if (coPaQuaHan(r)) return { chu: t('Quá hạn'), tone: 'qua' };
  if (chuaCoPa(r)) { const n = r.cases.filter((c) => !c.done && !c.pa.length).length; return { chu: n < r.cases.length ? t('{n} chưa có PA', { n }) : t('Chưa có PA'), tone: 'qua' }; }
  const cho = r.cases.filter((c) => c.pa.some((p) => p.choXacNhan)).length;
  return cho ? { chu: t('{n} chờ xác nhận', { n: cho }), tone: 'cho' } : null;
}

/* CỘT CỦA ĐANG SOS (N493, khung v75 `c-1-sos.js`) — `rong` như `COT_HV`. */
const COT_SOS: CotBang[] = [
  { key: 'ten', nhan: t('Học viên'), kieu: 'ten', rong: 192 },
  { key: 'muc', nhan: 'SOS', kieu: 'chu', rong: 108 },
  { key: 'kn', nhan: t('Kỹ năng yếu'), kieu: 'chu', rong: 116 },
  { key: 'tu', nhan: t('Từ tuần'), kieu: 'chu', rong: 104 },
  { key: 'ovr', nhan: t('Overall / kỳ vọng'), kieu: 'chu', rong: 148 },
  { key: 'case', nhan: t('Case · PA'), kieu: 'chu', rong: 134 },
  { key: 'ph', nhan: t('Phối hợp'), kieu: 'so', rong: 76 },
  { key: 'viec', nhan: t('Việc của bạn'), kieu: 'viec', rong: 160 },
];

/** Một lớp ở Đang SOS: hàng lớp + các HV của lớp nằm trên trang này. */
export type NhomSos = Pick<NhomLop, 'id' | 'nhan' | 'dau' | 'mo' | 'onMo'> & { rows: DongSos[] };

/**
 * ĐANG SOS THEO LỚP (N493 ②, N494): lớp mở sẵn, gập được; trong lớp mức cao trước. Bấm dòng HV = mở vùng Case ngay dưới (`MoRongSos`, một HV một lúc; 375 cuối thẻ).
 * Ghi vẫn qua panel: bấm dòng Case → panel một HV, Case đó mở sẵn (`onMo`); Tuyến SOS → panel việc chính (`onTuyen`).
 */
export function BangSosGon({ nhom, hang, nguCanh, onMo, onTuyen, viec, onMoViec, lop, onDoi }: {
  nhom: NhomSos[]; hang: Map<number, HangHv | undefined>; nguCanh: NguCanhDs; onMo: (r: DongSos, caseId: number | null) => void; onTuyen: (r: DongSos) => void; viec: Map<number, ViecEm[]>; onMoViec: MoViec;
  /** Quyền của người xem theo lớp của em (`coTheBaoCase` → "+ Case" trong vùng mở rộng). */ lop: ReadonlyMap<number, LopGon>; onDoi: () => void;
}) {
  const { homNay } = useNgayNghiepVu();
  const [mo, setMo] = useState<number | null>(null);
  const [baoCase, setBaoCase] = useState<DongSos | null>(null);
  const doiMo = (r: DongSos) => setMo((m) => (m === r.attemptId ? null : r.attemptId));
  const o = (r: DongSos, c: CotBang) => {
    switch (c.key) {
      case 'ten': return (
        <span className="hvl-ten">
          <MuiTenMo mo={mo === r.attemptId} onMo={() => doiMo(r)} nhan={r.ten} aria-controls={`mo-${r.studentId}`} />
          <Link className="ten-hv ten-ho-so khong-mui min-w-0" to={`/hoc-vien/${r.studentId}`} state={{ ds: nguCanh }}>{r.ten}</Link>
        </span>);
      case 'muc': return <NhanS muc={r.sosLevel} tam={r.tam} />;
      case 'kn': return <span className="hvl-kn">{r.kyNang.map((k) => <span key={k} className="cv-kn" title={r.ft ? undefined : tenMon(r.ct, k)}>{r.ft ? skillShort(k) : tenMonNgan(r.ct, k)}</span>)}</span>;
      case 'tu': return <span className="hvl-2d"><span>{tuanLich(r.tuan, homNay)}</span><small>{r.luot.replace(/ Test$/, '')}</small></span>;
      case 'ovr': {
        const m = hang.get(r.studentId)?.mtGan, ke = hang.get(r.studentId)?.ke;
        return m ? (
          <span className="hvl-2d">
            <span>{m.ovr != null ? <ODiem so={chuSo(m.ovr)} kq={kqOverall(m.ovr, m.kyVong)} nhan="Overall" /> : <span className="text-dim">{t('Chưa đủ điểm')}</span>}{m.kyVong != null && ` / ${chuSo(m.kyVong)}`}</span>
            {ke && <small>→ {ke.luot}{ke.kyVong != null && ` ${t('kỳ vọng {kv}', { kv: chuSo(ke.kyVong)! })}`}</small>}
          </span>) : null;
      }
      case 'case': {
        const tt = trangThaiCase(r);
        return (
          <span className="hvl-2d">
            <b>{r.cases.length ? t('{c} Case · {p} PA', { c: r.cases.length, p: r.cases.reduce((s, x) => s + x.pa.length, 0) }) : r.caseAn ? `${r.caseAn} Case` : t('Chưa mở Case')}</b>
            {tt ? <small className={`hvl-tt ${tt.tone}`}>{tt.chu}</small> : <CaseMo />}
          </span>);
      }
      case 'ph': return r.phoiHop ? <b className={r.phoiHop.xong >= r.phoiHop.tong ? 'text-ok' : ''}>{r.phoiHop.xong}/{r.phoiHop.tong}</b> : <span className="text-faint">–</span>;
      default: return <OViecCan v={viec.get(r.studentId)} onMo={onMoViec} />;
    }
  };
  const moRong = (r: DongSos) => (
    <MoRongSos r={r} ds={nguCanh} coTheBaoCase={!!lop.get(r.classId)?.viewer.coTheBaoCase}
      onChiTiet={(caseId) => onMo(r, caseId)} onTuyen={() => onTuyen(r)} onThemCase={() => setBaoCase(r)} />
  );
  /* Bảng: hàng tự vẽ để có hàng mở ngay dưới; 375: vùng mở cuối thẻ (`sauThe`) — bấm trong vùng mở không đóng thẻ. */
  const hangCua = (r: DongSos) => (
    <Fragment key={r.attemptId}>
      <tr className={`cursor-pointer ${mo === r.attemptId ? 'hvl-dang-mo' : ''}`} onClick={bamHang(() => doiMo(r))}>
        {COT_SOS.map((c) => <OBang key={c.key} c={c}>{o(r, c)}</OBang>)}
      </tr>
      {mo === r.attemptId && <tr id={`mo-${r.studentId}`} className="hang-dai"><td colSpan={COT_SOS.length}>{moRong(r)}</td></tr>}
    </Fragment>
  );
  return (
    <div className="bang-hv bang-sos">
      {nhom.map((g) => (
        <section key={g.id} aria-label={g.nhan}>
          <HangLop g={g} />
          {g.mo && <Bang ten={t('Đang SOS')} cot={COT_SOS} hang={g.rows} khoa={(r) => r.attemptId} oCua={o} khung={false} deu hangRieng={hangCua}
            onHang={doiMo} dangMo={(r) => mo === r.attemptId}
            sauThe={(r) => mo === r.attemptId && <div id={`mo-${r.studentId}`} className="-mx-3 -mb-2.5 mt-2 px-3 pb-3 [background:var(--surface-2)]" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>{moRong(r)}</div>} dinh />}
        </section>
      ))}
      {baoCase && <QuickReport open onClose={() => setBaoCase(null)} studentId={baoCase.studentId} studentName={baoCase.ten} lop={baoCase.classCode}
        onDone={() => { setBaoCase(null); onDoi(); }} />}
    </div>
  );
}
