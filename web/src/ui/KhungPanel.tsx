import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type Dispatch, type ReactNode, type RefObject, type SetStateAction } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { bacDu, docNhapChuyen, docNhapTuViec, ghiNhap, taoKhoPanel, xoaNhapViec, type KhoNhap, type NguonNhap } from '@shared/domain/index.ts';
import { HopBoChu } from './Drawer.tsx';
import { khoRoiNhap, useChanRoiNhap } from './chanRoiNhap.tsx';
import { DongCanSua, useNoiLoi, type MucThieu } from './loiForm.tsx';
import { useGiuFocus } from './giuFocus.ts';
import { BaoOTrongNhan, coOTuNhan } from './ONgay.tsx';
import { XemCha } from '../lib/quayLai.ts';
import { DuoiPhieu, TrongPhieu } from '../lib/phieuTest.tsx';
import { t } from '@shared/i18n/index.ts';
import type { PanelHd } from '@shared/huongDan/kieu.ts';
import { ghiQuyCheMo, moHuongDan } from '../lib/hdNgCanh.ts';
import { NutLuat } from './NutLuat.tsx';
import { NUT_DONG, boChuRoi, panelDangSua, TrongKhung } from './khungPanelChung.ts';
import { MenuDong, MucDauPanel, type MucMenu } from './MenuDong.tsx';
import { HanNgan } from './hanNgan.ts';

/**
 * NHẸ HƠN (v23 `.pn` top = dưới thanh menu): đáy thanh trên (`header.thanh-xanh`, cộng dải demo / mất mạng phía trên nếu có) — panel bám ngay dưới,
 * không hở, không che menu. Đo khi mở + mỗi lần thanh đổi cao (ResizeObserver) / đổi cỡ cửa sổ.
 */
function useDayThanhTren(): number {
  const [y, setY] = useState(0);
  useLayoutEffect(() => {
    const el = document.querySelector('header.thanh-xanh');
    if (!el) return undefined;
    const doLai = () => setY(Math.max(0, Math.round(el.getBoundingClientRect().bottom)));
    doLai();
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(doLai);
    ro?.observe(el);
    window.addEventListener('resize', doLai);
    return () => { ro?.disconnect(); window.removeEventListener('resize', doLai); };
  }, []);
  return y;
}

/** Kho dùng chung toàn web: mở panel này thì panel đang mở phải đóng (G-8, N-4). */
export const khoPanelChung = taoKhoPanel();
/** Panel đang mở, mở sau ở cuối — Esc chỉ đóng panel cuối (panel vẽ qua portal nên không còn lồng nhau trong DOM). */
const nganPanel: string[] = [];
/** Tên panel nổi đang mở trên cùng: phiếu Test mở từ trong nó ghi "‹ {tên}" (N603). */
const tenKhung = new Map<string, string>();
export const tenPanelDangMo = (): string | null => tenKhung.get(khoPanelChung.dangMo() ?? '') ?? null;
/**
 * HD-V2 (đặc tả 8 + 9.2): panel làm việc đang mở có mục Hướng dẫn riêng (`hd`); "?" đọc panel trên cùng lúc bấm. HD-V3: "trên cùng" = DỰNG SAU
 * (`thu` lấy lúc render — cha trước con): form trong panel (Ghi kết quả PA trong Case) mở cùng lần với panel thì effect của con chạy trước cha.
 */
let demHd = 0;
const panelHd: { hd: PanelHd; thu: number }[] = [];
export const panelHdTren = (): PanelHd | null => panelHd.reduce<{ hd: PanelHd; thu: number } | null>((a, x) => (!a || x.thu > a.thu ? x : a), null)?.hd ?? null;
/* TOC-DO-2511: kho "đang sửa" + hằng nút ✕ ở `khungPanelChung.ts` (gói đầu dùng — Toast, đổi ngôn ngữ — không kéo cả KhungPanel); xuất lại cho nơi cũ. */
export { NUT_DONG, NUT_DONG_NHO, boChuRoi, coPanelDangSua } from './khungPanelChung.ts';

type NhapPanel = { viec: string; /** N272 a3: khoá dòng gộp cũ của việc — nháp chưa có dưới `viec` thì lấy từ đây. */ cu?: string | null; coChu: boolean; bao: (o: string, coChu: boolean) => void; xoa: () => () => void;
  /** Đợt 60b: component VẼ `KhungPanel` gọi `useBaoDangSua` (hook chạy ngoài khung) → báo về đây, panel ngoài cùng của việc đọc. `conGo`: có chữ gõ, không chỉ ô chọn. */ conSua: boolean; conGo: boolean };
const NhapCuaPanel = createContext<NhapPanel | null>(null);
/** Đã ở trong một `KhungPanel` — panel con (hộp mở đè) không tính nháp của việc là "đang sửa" của nó. */
/** 6C-NHO (bảng kê lỗi 4): hộp mở từ ô nằm trong panel (lưới điểm trong Nhập điểm / panel việc) phải `longTrong` — không đóng panel cha. */
export const useTrongKhung = () => useContext(TrongKhung);
const khoNhap = (): KhoNhap | null => { try { return window.sessionStorage; } catch { return null; } };

/**
 * NEN-PANEL (K12): bọc panel của MỘT việc (vd `PanelViec`, khoá = `it.key`) — ô `useNhap` bên trong (kể cả ở component vẽ `KhungPanel`) giữ chữ ở
 * máy theo khoá này; panel ngoài cùng biết còn chữ → ✕ / đổi việc hỏi trước.
 */
export function NhapViec({ khoa, cu, children }: { khoa: string; cu?: string | null; children: ReactNode }) {
  const [coChu, bao, boHet] = useTapCoChu();
  const [conSua, baoSua] = useTapCoChu();
  const [conGo, baoGo] = useTapCoChu();
  const suaNgoai = useContext(BaoSuaPanel), goNgoai = useContext(BaoChuGo);   // đã ở trong một panel: vẫn báo panel đó
  const v = useMemo<NhapPanel>(() => ({ viec: khoa, cu, coChu, conSua, conGo, bao, xoa: () => { const traLai = xoaNhapViec(khoNhap(), khoa); boHet(); return traLai; } }), [khoa, cu, coChu, conSua, conGo, bao, boHet]);
  return <NhapCuaPanel.Provider value={v}><BaoSuaPanel.Provider value={suaNgoai ?? baoSua}><BaoChuGo.Provider value={goNgoai ?? baoGo}>{children}</BaoChuGo.Provider></BaoSuaPanel.Provider></NhapCuaPanel.Provider>;
}
/** Như `NhapViec`, chỉ khi nơi mở chưa có kho nháp (Case mở từ hồ sơ HV, lớp, chuông). Trong Công việc thì dùng kho của việc đang mở. */
export function GiuNhapViec({ khoa, children }: { khoa: string; children: ReactNode }) {
  return useContext(NhapCuaPanel) ? <>{children}</> : <NhapViec khoa={khoa}>{children}</NhapViec>;
}
/** Tập ô (khoá `o`) đang còn chữ: [còn ô nào, báo một ô, bỏ hết]. */
function useTapCoChu(): [boolean, (o: string, co: boolean) => void, () => void] {
  const [oCoChu, setOCoChu] = useState<ReadonlySet<string>>(() => new Set());
  const bao = useCallback((o: string, co: boolean) => setOCoChu((x) => {
    if (x.has(o) === co) return x;
    const n = new Set(x); if (co) n.add(o); else n.delete(o);
    return n;
  }), []);
  const boHet = useCallback(() => setOCoChu(new Set()), []);
  return [oCoChu.size > 0, bao, boHet];
}

/** 6c (bảng kê lỗi 5): form nằm trong CON của `KhungPanel` (không qua `chan`) báo "còn chữ chưa lưu" lên panel gần nhất → ✕ / Esc / nền hỏi một lần. */
const BaoSuaPanel = createContext<((o: string, co: boolean) => void) | null>(null), BaoChuGo = createContext<((o: string, co: boolean) => void) | null>(null);
/** `oChon`: form chỉ có ô chọn (Phân công) — không có chữ gõ, hộp hỏi "Bỏ thay đổi?" (Đợt 25b b12). */
export function useBaoDangSua(co: boolean, oChon = false) {
  const bao = useContext(BaoSuaPanel), baoGo = useContext(BaoChuGo);
  const o = useId();
  useEffect(() => { bao?.(o, co); baoGo?.(o, co && !oChon); }, [bao, baoGo, o, co, oChon]);
  useEffect(() => () => { bao?.(o, false); baoGo?.(o, false); }, [bao, baoGo, o]);
}
/** Đợt 12 mục 17: form trong panel đã có nháp lưu trên máy chủ — "Bỏ chữ" không xoá nháp đó, hộp hỏi phải nói đúng. */
const BaoNhapGiu = createContext<((o: string, co: boolean) => void) | null>(null);
export function useBaoNhapGiu(co: boolean) {
  const bao = useContext(BaoNhapGiu);
  const o = useId();
  useEffect(() => { bao?.(o, co); return () => bao?.(o, false); }, [bao, o, co]);
}
/**
 * Đợt 71b (K7-L01): khung đứng TRONG THÂN một khung khác, không có ✕ riêng (`KhungTrongCot`, `KhungTrongThe`), báo "đang sửa" lên khung ngoài, vì ✕ / Đóng là của khung ngoài.
 * Khi đó chỉ khung ngoài đăng ký hỏi (đổi việc, rời trang, tải lại trang); khung lồng còn hỏi ở Esc / ‹ / Huỷ của chính nó. Khung ngoài `tuHoi` thì không nghe: khung lồng tự lo.
 */
const KhungNghe = createContext(false);
/** Hiện con sau `ms`. */
function Cham({ ms, children }: { ms: number; children: ReactNode }) {
  const [ra, setRa] = useState(!ms);
  useEffect(() => { if (ra) return undefined; const h = setTimeout(() => setRa(true), ms); return () => clearTimeout(h); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  return ra ? <>{children}</> : null;
}
/** N353: danh sách có form mở TẠI DÒNG, không nằm trong panel ("Yêu cầu của tôi") — form còn chữ (`useBaoDangSua`) thì đổi mục, đổi dòng, rời trang đều hỏi như panel. */
export function GacChuDo({ viec, children }: { viec: string; children: ReactNode }) {
  const id = useId();
  const [co, bao] = useTapCoChu();
  const [hoi, setHoi] = useState<{ nut: string; tiep: () => void; o?: () => void } | null>(null);
  useChanRoiNhap(co, t('{viec} chưa lưu — chữ đang gõ sẽ mất.', { viec }), CUNG_TRANG);
  useEffect(() => {
    if (!co) return undefined;
    panelDangSua.set(id, (tiep, o, nut) => setHoi({ tiep, o, nut: nut ?? t('Bỏ chữ, sang việc khác') }));
    return () => { panelDangSua.delete(id); };
  }, [id, co]);
  return <BaoSuaPanel.Provider value={bao}>{children}
    {hoi && <HopBoChu viec={viec} nut={hoi.nut} onO={() => { setHoi(null); hoi.o?.(); }} onBo={() => { setHoi(null); hoi.tiep(); }} />}
  </BaoSuaPanel.Provider>;
}
/* App tự đổi URL trong cùng trang thì nơi bấm đã hỏi qua `boChuRoi`; Back / tiến thì bộ chặn gốc hỏi. */
const CUNG_TRANG: NguonNhap['conTrong'] = (a, b, kieu) => kieu !== 'POP' && a.pathname === b.pathname;

/** N294 ① (PR-C): khối đầu việc (`KhoiGiaoViec`) đăng ký hàm gác — chạy khi bấm Đóng / ✕ / "Việc tiếp ›"; trả false = ở lại panel. Esc, bấm nền, đổi việc: không hỏi. */
export type GacRoi = (nut: HTMLElement) => Promise<boolean>;
export const GacRoiPanel = createContext<((fn: GacRoi | null) => void) | null>(null);
const RoiPanel = createContext<((nut: HTMLElement, tiep: () => void) => void) | null>(null);
/** "Việc tiếp ›" của chân chung (`chanViec`): còn chữ chưa gửi (lý do Trả lại…) thì hỏi như Đóng / ✕ (K5). */
export function NutTiep({ onClick, chinh = true }: { onClick: () => void; chinh?: boolean }) {
  const roi = useContext(RoiPanel);
  return <button type="button" className={`btn ${chinh ? 'btn-primary ' : ''}min-h-[44px] sm:min-h-0`} onClick={(e) => (roi ? roi(e.currentTarget, () => boChuRoi(onClick)) : onClick())}>{t('Việc tiếp ›')}</button>;
}
/** RC10 (PR-36): khe nút ở chân panel ngoài cùng — form lồng trong thẻ (Xác nhận PA, Kết quả PA trong panel Case) đưa hàng nút lưu xuống đây,
 *  nút lưu thấy ngay khi mở (không nằm dưới nếp gấp). `null` = không có panel ngoài → form giữ hàng nút tại chỗ (dính đáy vùng cuộn, `.hang-luu-dinh`). */
type Khe = { el: HTMLElement | null; /** Chân đã có nút Đóng của panel. */ dong: boolean; chu: string | null; /** Hơn một form cùng mở: nút ở chân phải nói rõ lưu gì. */ nhieu: boolean; giu: (id: string) => void; tha: (id: string) => void };
const KheChan = createContext<Khe | null>(null);
/** `can` = form này muốn đưa nút xuống chân. Nhiều form cùng mở (Case Listening + Reading xếp chồng, hai PA cùng HV) → form mở SAU CÙNG (người dùng
 *  vừa bấm) nhận khe, form khác giữ nút tại chỗ — chân không bao giờ lưu nhầm form (bấm thử PR-36: Lưu nháp ở chân ghi rỗng vào PA đầu);
 *  N560 ⑨: sau đó bấm hoặc gõ vào form nào (`hop`) thì khe theo form đó. Nghe `click`, `keyup`, `input` chứ không `focusin`: nút đổi chỗ giữa lúc nhấn và nhả chuột là mất cú bấm;
 *  thân đang ẩn (CaseLo giữ thân HV khác — `HienLaiPanel` khác null) không nhận. */
export function useKheChan(can: boolean, hop: RefObject<HTMLElement | null>) {
  const khe = useContext(KheChan);
  const dangAn = !!useContext(HienLaiPanel);   // gọi ngoài `&&`: khe hiện sau lần vẽ đầu, gọi trong `&&` thì số hook đổi giữa hai lần vẽ
  const muon = can && !!khe?.el && !dangAn;
  const id = useId();
  useEffect(() => { if (!muon || !khe) return undefined; khe.giu(id); return () => khe.tha(id); }, [muon, khe?.giu, id]);   // eslint-disable-line react-hooks/exhaustive-deps
  const canh = muon && khe.nhieu && khe.chu !== id;
  useEffect(() => {
    const el = hop.current;
    if (!canh || !el) return undefined;
    const nhan = (e: Event) => {
      if ((e.target as Element).closest?.('footer, [data-nut-form]')) return;   // bấm nút Lưu tại chỗ: nút không được dời đi giữa cú bấm
      /* Form trên hiện lại hàng nút tại chỗ, đẩy form này xuống: cuộn bù để ô đang gõ đứng yên. */
      const y = el.getBoundingClientRect().top;
      flushSync(() => khe!.giu(id));
      const cuon = el.closest('.overflow-y-auto');
      if (cuon) cuon.scrollTop += el.getBoundingClientRect().top - y;
    };
    const SK = ['click', 'keyup', 'input'] as const;
    for (const s of SK) el.addEventListener(s, nhan);
    return () => { for (const s of SK) el.removeEventListener(s, nhan); };
  }, [canh, khe?.giu, id]);   // eslint-disable-line react-hooks/exhaustive-deps
  return muon && khe?.chu === id ? khe.el : null;
}
/** Đang nhiều form: hàng nút tại chỗ thôi dính đáy (`!static`), nếu không hai hàng nút Lưu chồng nhau ngay trên chân khung. */
export const useNhieuForm = () => !!useContext(KheChan)?.nhieu;
/** PR-20b B5-02: khối Phụ trách · Hạn (`KhoiGiaoViec`) báo việc đã Hoàn thành → đầu panel thôi vẽ hạn (không còn tô quá hạn khi vừa bấm Hoàn thành). */
const BaoXongPanel = createContext<((xong: boolean) => void) | null>(null);
/** `null` = khối phụ (khối gọn của phần người khác) — không báo. */
export function useBaoXongViec(xong: boolean | null) {
  const bao = useContext(BaoXongPanel);
  const bat = xong !== null;
  useEffect(() => { if (bat) bao?.(!!xong); }, [bao, bat, xong]);
  useEffect(() => (bat ? () => bao?.(false) : undefined), [bao, bat]);
}

/**
 * HOAN-TAC-XN (luật không mất chữ): Hoàn tác một lần lưu đặt lại nội dung vừa gửi theo tên ô (`traLaiO`); ô đó gắn lại (form mở lại) thì điền sẵn MỘT lần —
 * dùng được cả ngoài panel việc (Ngăn Case, hồ sơ HV, toast), nơi không có kho nháp. Trong panel việc kho nháp đọc trước.
 */
const traLaiNgoai = new Map<string, unknown>();
export const traLaiO = (o: string, v: unknown): void => { traLaiNgoai.set(o, v); };

/**
 * Ô GIỮ NHÁP (K12, T15, T16): như `useState`, thêm — trong panel có khoá việc — chữ ghi vào `sessionStorage` theo khoá việc + `o`, mở lại
 * đúng việc thì chữ còn; panel biết còn chữ → ✕ / đổi việc hỏi trước. Lưu thành công thì nơi gọi gọi `useXoaNhap()`. Ngoài panel việc = `useState`.
 */
export function useNhap<T>(o: string, dau: T, oCu?: string): [T, Dispatch<SetStateAction<T>>, (daGui: T) => void] {
  const n = useContext(NhapCuaPanel);
  /* `oCu`: khoá cũ của chính ô này (đổi khoá) — chữ còn dưới khoá cũ chuyển sang khoá mới một lần (`docNhapChuyen`). */
  const [v, setV] = useState<T>(() => (n ? (oCu ? docNhapChuyen<T>(khoNhap(), n.viec, o, oCu) : docNhapTuViec<T>(khoNhap(), n.viec, o, n.cu)) : undefined) ?? (traLaiNgoai.get(o) as T | undefined) ?? dau);
  const [goc] = useState(() => JSON.stringify(dau));
  const lanDau = useRef(true);
  /* AUDIT-1454 (N02): máy chủ vừa nhận `daGui` → bỏ nháp trình duyệt của RIÊNG ô này, chỉ khi ô vẫn đúng chữ đã gửi (gõ tiếp trong lúc gửi thì giữ). */
  const moi = useRef(v);
  moi.current = v;
  const daLuu = useCallback((daGui: T) => {
    if (!n || JSON.stringify(moi.current) !== JSON.stringify(daGui)) return;
    ghiNhap(khoNhap(), n.viec, o, daGui, true);
    n.bao(o, false);
  }, [n, o]);
  useEffect(() => {
    if (!n) return;
    const trong = JSON.stringify(v) === goc;
    if (!lanDau.current) ghiNhap(khoNhap(), n.viec, o, v, trong);   // lần đầu: giá trị vừa đọc từ kho / ban đầu — không ghi lại
    lanDau.current = false;
    n.bao(o, !trong);
  }, [v]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { traLaiNgoai.delete(o); return () => n?.bao(o, false); }, []);   // eslint-disable-line react-hooks/exhaustive-deps -- trả lại dùng một lần · ô gỡ: không còn chữ để hỏi; nháp vẫn trong kho
  return [v, setV, daLuu];
}
/**
 * N269 ④ (PTA 18/12): chữ gõ dở dưới khoá `o` (kho nháp của việc, hoặc trả lại ngoài panel) — KHÔNG nạp vào ô; nơi gọi mời "Dùng".
 * `bo()` sau khi đã dùng (chữ đã sang ô khác). Không dùng thì nháp giữ nguyên.
 */
export function useNhapCho<T>(o: string): [T | undefined, () => void] {
  const n = useContext(NhapCuaPanel);
  const [v, setV] = useState<T | undefined>(() => (n ? docNhapTuViec<T>(khoNhap(), n.viec, o, n.cu) : undefined) ?? (traLaiNgoai.get(o) as T | undefined));
  const bo = useCallback(() => { if (n) ghiNhap(khoNhap(), n.viec, o, null, true); traLaiNgoai.delete(o); setV(undefined); }, [n, o]);
  return [v, bo];
}
/**
 * Lưu xong: bỏ nháp của việc (mọi ô) — panel thôi coi là "đang sửa" tới khi gõ tiếp. Trả hàm ghi lại nháp đó (HOAN-TAC-XN: Hoàn tác lần lưu → mở lại
 * việc thì chữ còn). Ngoài panel việc: không có kho, hàm rỗng.
 */
export function useXoaNhap(): () => () => void {
  const n = useContext(NhapCuaPanel);
  return useCallback(() => n?.xoa() ?? (() => {}), [n]);
}

/** CV-LOI (CV-05): panel đang hiện "✓ Đã lưu · Hoàn tác" còn bấm được — hàng đợi Công việc không tự sang việc kế (Hoàn tác không bị thay). */
const choHoanTac = new Set<symbol>();
export function useChoHoanTac(con: boolean) {
  useEffect(() => {
    if (!con) return undefined;
    const k = Symbol('hoan-tac');
    choHoanTac.add(k);
    return () => { choHoanTac.delete(k); };
  }, [con]);
}

/**
 * OV-5a: PANEL TẠI CHỖ — cột phải trang Công việc (mockup M1 §1). Panel nằm ngay trong context này vẽ trong luồng trang (thẻ dính, cao tối đa
 * một màn), không phủ nền, không khoá cuộn, không giữ focus, không vào `khoPanelChung` (mở việc khác = nơi gọi thay nội dung). Panel mở TỪ BÊN
 * TRONG nó (hộp con, ngăn phụ) vẫn phủ như cũ — context bị đặt lại `false` trong thân. Nơi gọi đặt cột dính (`sticky`) — thẻ cao tối đa vùng nhìn của
 * `<main>` (trừ thanh trên). Điện thoại: thẻ thay chỗ danh sách, nơi gọi có "‹ Công việc".
 */
export const KhungTaiCho = createContext(false);
/** N241 (PR-31, chủ SP 17/12): panel số `so720` (chỉ đọc) có NỀN MỜ bên trái — bấm nền thì đóng, khoá cuộn trang như panel nổi. Trang báo cáo thuần
 *  (Phân tích) bọc context này; mặc định `false` = như cũ (trang bên trái vẫn bấm được — Tổng quan, hồ sơ lớp). Chỉ áp `so720`: panel có ô nhập không đổi. */
export const NenMoPanel720 = createContext(false);
/**
 * UI-HO-SO-HV-2: panel đặt THẲNG trong một cột của trang (cột Case & PA hồ sơ HV — Case A + form tại chỗ): như `KhungTaiCho` nhưng không vỏ thẻ, không ✕
 * (nơi gọi giữ khối luôn mở; ‹ / Huỷ / Esc về view trước), không dòng loại "VIỆC", không dòng em · lớp (đang ở chính hồ sơ em), cao theo nội dung.
 */
export const KhungTrongCot = createContext(false);
/** U02: thân của panel đang đặt trong cột (KhungTrongCot bị đặt lại false cho panel con) — thân Case vẽ dạng khung trường (`DauMuc`). */
export const ThanTrongCot = createContext(false);
/**
 * CASE-PA-UI (mockup v16 d1 · e1 · h2 · k5): form việc của Case (Xác nhận PA, Ghi kết quả, Thêm PA, Hoàn thành…) đặt THẲNG trong thẻ PA / mục của panel Case —
 * như `KhungTrongCot` nhưng không đầu panel (một dòng đầu mục `.muc-h` thay), không đệm ngang, chân không dính đáy. Không đổi view, không panel lồng panel.
 */
export const KhungTrongThe = createContext(false);
/** V5 UI-CONG-VIEC: trang Công việc nói panel việc đang mở thuộc nhóm nào ("VIỆC · CASE HỌC THUẬT" / "THEO DÕI · …"). */
/** M6 6b-3 `dai`: dải "✓ Đã lưu … · Hoàn tác" của việc vừa làm — đầu thân panel của việc kế (mockup panel-pilot ②b). */
export const DauViecCongViec = createContext<{ loai: string; dai?: ReactNode;
  /** Khuôn A (24/11): nút ⋯ đầu panel của việc (vd "Bỏ qua") — dùng khi panel con không tự khai `dau.ghim`. */
  ghim?: ReactNode;
  /** KC-1b (N127): nút Khẩn cấp việc theo luật khi panel KHÔNG có khối đầu `.kgv` (có khối thì nút nằm cạnh Hạn trong khối). */
  khan?: ReactNode;
  /** UI-CONG-VIEC (khung A3) · bcph 30/11: việc của người khác — dải sự kiện thêm "Phụ trách {tên}" (trường bình thường, không dải "làm thay"). */
  nguoiLam?: string | null;
  /** A3-05: người xem không làm được việc (CX với việc chấm chưa có người) — panel đổi tiêu đề "Điểm …" + một dòng "Chỉ xem · GV / Head nhập". */
  chiXem?: boolean } | null>(null);
/** UI-CONG-VIEC (mockup `.truong > .nhan` 15 / 700): panel việc ở Công việc — nhãn ô nhập đậm, sáng; nơi khác giữ nhãn nhỏ. */
export const NhanTruongDam = createContext(false);
/** M6 6b-3: lớp panel đang ẨN (form việc khi đang "Xem Case" trong panel việc) — cần hỏi "Bỏ chữ?" thì hiện lại lớp đó trước (hộp hỏi vẽ trong panel). */
export const HienLaiPanel = createContext<(() => void) | null>(null);
/** Đợt 81b: khung nổi bao ngoài (id ở `khoPanelChung`) — khung mở từ trong nó không đóng nó. */
const KhungCha = createContext<string | null>(null);
/** HV-LOP-VIEC: nơi mở một panel việc THAY nội dung panel của mình (panel một em → PanelViec) cấp "← tên em" cho panel NGOÀI CÙNG bên trong
 *  (không phải sửa từng panel việc); prop `quayLai` riêng thắng; panel / hộp lồng trong không nhận lại. */
/** GD-4b (lời 36, dòng 40c ⓪): hàm đóng của panel đang chứa (cùng đường ✕ / Esc — đang gõ dở thì hỏi "Bỏ chữ, đóng"). `NutVaTiep` đọc để vẽ nút "Đóng"
 *  trước nút việc; null khi panel trong cột hồ sơ (`trongCot`, không có ✕) HOẶC chân thường đã có nút "Đóng" mặc định (`huy`) — một chân một nút "Đóng" (GD-4d). */
export const DongKhungPanel = createContext<(() => void) | null>(null);
export const QuayLaiPanel = createContext<{ nhan: string; onClick: () => void; xem?: boolean; /** Khoá việc của view trước — trùng `DuongCha.khoa` thì gộp một hàng. */ khoa?: string;
  /** N204 ④: view trước CHÍNH là việc chính (mở bước từ khung việc chính) — nút ‹ là "Quay lại việc chính", không thêm nút việc chính thứ hai. */ cha?: boolean;
  /** RC07: view trước là lô / màn con của CHÍNH việc này — giữ nút ‹ về đó, không đổi thành "Quay lại việc chính". */ giu?: boolean;
  /** Đợt 98 (mockup v83): nút ghi đủ "Quay lại …", cùng hàng với tên khung khi đủ chỗ. */ dayDu?: boolean } | null>(null);
/**
 * CV-2 (mockup v30 d11 `.duong-cha`): dòng mờ "SOS · {HV} ›" TRÊN tên panel việc con — thân panel (khối việc) báo lên khung; `onClick` null = chỉ chữ (việc chính không mở được ở đây).
 */
export type DuongCha = { nhan: string; onClick: (() => void) | null; /** Khoá việc chính (`sos_cha:{lượt}`). */ khoa?: string };
export const BaoDuongCha = createContext<((d: DuongCha | null) => void) | null>(null);
/** N204 ④ (L16): thân panel việc con báo việc chính lên khung (một chỗ cho panel tự dựng khung — Vận hành). `d` null = không có. */
export function BaoCha({ d }: { d: DuongCha | null }) {
  const bao = useContext(BaoDuongCha);
  useEffect(() => {
    if (!bao || !d) return undefined;
    bao(d);
    return () => bao(null);
  }, [bao, d?.khoa]);   // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
/** N637: chỗ tên việc ở đầu khung: thân khung (`OTen`) vẽ tên bấm-là-sửa vào `el` thì chữ của khung ẩn (`.pn-ten-khe` trong index.css). `ten` = tên khung đang dùng, `duoi` = phần sau tên, ngoài ô gõ. */
export const KheTen = createContext<{ el: HTMLElement | null; ten: string; duoi: ReactNode } | null>(null);
/** N137: thân panel đưa thao tác ít dùng (vd "Thêm việc con") lên ⋯ đầu panel — `null` = gỡ. Ngoài panel (không khung) → null: nơi gọi tự vẽ nút như cũ. */
export const BaoMucDau = createContext<((key: string, m: MucMenu | null) => void) | null>(null);
/** CV-CHUNG PR3 (N126 ⑯): mục ⋯ do NƠI MỞ panel gửi (Đang theo dõi: "Bỏ theo dõi") — panel ngoài cùng gộp vào ⋯ của nó; panel lồng bên trong không nhận lại. */
export const MucDauNgoai = createContext<readonly MucMenu[] | null>(null);
/** GD-6 (mockup ② K2 `.dem-pn`): panel việc mở từ chip "Việc cần làm" — "i / n" trong các việc cùng loại ở lớp, đứng trước ✕ (dòng loại việc). */
export const DemViecPanel = createContext<{ i: number; n: number; nhan: string } | null>(null);

/**
 * KHUÔN PANEL CHUNG (PR-UX0, N-4 → NHẸ HƠN v23 → PANEL-GON v24 `cong-viec-gon.html`, chủ SP 24/11 "panel to quá"). Cao từ ngay dưới thanh menu
 * tới đáy, không hở. Rộng: MỘT khung 720 px cho mọi panel việc (`rong` 'viec' · 'bang' · tên cũ 'hep' / 'rong' / 'vua' / 'so' / 'nguoi-day' — cùng 720;
 * lưới nhiều cột cuộn ngang TRONG lưới, cột tên dính trái); 'toan' tới 1440; màn < 720 toàn màn. Panel tại chỗ của Công việc (≥ 1024) bám mép phải
 * 720, danh sách trái min(680, 100vw − 760) (nơi gọi).
 * Đầu ≥ 52 px MỘT dòng: ‹ · tên việc · em · lớp · hạn (`phu` / `dau.dong2` / `dau.han`) · ⓘ quy chế · ⋯ · ✕; tab (nếu có) dính dưới đầu.
 * Thân chia KHỐI (`Khoi`, tiêu đề nhỏ, luật dài vào ⓘ), nhãn TRÊN ô (`Truong`), ≤ 2 ô một hàng (`Hang2`).
 * Chân CỐ ĐỊNH: trái Huỷ / Xoá (viền đỏ), phải nút phụ + MỘT nút chính; dòng xám "n ô cần sửa ↑" trên chân (PR-N1,
 * `DongCanSua`) — chỉ truyền `conThieu` SAU khi bấm Lưu; lý do từng ô nằm dưới ô (`Truong loi`). CHỈ thân cuộn, trang sau khoá cuộn. Mở việc khác thì THAY nội dung, không
 * chồng panel (`khoPanelChung`). Không chữ dev; chữ mẫu bắt đầu "Ví dụ:".
 */

/**
 * LPB-3 (N73 ⑤): nơi mở panel bọc THÂN panel chính của việc (Công việc: khối Phụ trách · Hạn · Theo dõi + Việc con — `KhungViecChung`). Chỉ panel không có "‹ quay lại"
 * (view con tự truyền `quayLai` — Bàn giao từ Chốt lộ trình, Lịch sử… — không bọc; "‹ danh sách" của Tổng quan đi context, vẫn bọc); panel lồng bên trong không bọc lại.
 */
export const BocThanPanel = createContext<((than: ReactNode) => ReactNode) | null>(null);

export function KhungPanel({ tieuDe: tieuDeGoc, hocVien, lop, phu, rong: rongRieng, tabs, vungTab, ngCanh, quayLai: quayLaiRieng, chan, quyChe, daSua: daSuaRieng, nhapGiu, longTrong, an, z = 'z-50', dau, anDau = false, hd, onDong, children: thanGoc }: {
  tieuDe: string;
  /** NHẸ HƠN: phần phụ CÙNG DÒNG đầu panel, sau tên việc (em · lớp · hạn) — chữ phụ, "·" giữa các mục. */
  phu?: ReactNode;
  /** U02: khung trong cột đã có dòng đầu riêng (dòng tóm tắt Case) — không vẽ đầu panel khi không có "‹ view trước". */
  anDau?: boolean; hocVien?: string | null; lop?: string | null;
  /** Dòng loại "Việc · …" — NHẸ HƠN (v23: đầu một dòng) KHÔNG còn vẽ; giữ cho chỗ gọi cũ. */
  loai?: string | null;
  /** OV-12c — ĐẦU PANEL v3 (mockup panel v3 §1): dòng 1 tên việc 17 px + MỘT chip hạn (`ChipHan`) + ✕; dòng 2 em (link) · lớp · ngữ cảnh.
   *  Có `dau` thì `hocVien` / `lop` không vẽ ở đầu một dòng cũ. */
  dau?: { han?: ReactNode; /** A3-16: nút ⋯ ghim cạnh ✕ (không xuống dòng khi tiêu đề dài — EN 375). */ ghim?: ReactNode; dong2: ReactNode[]; loai?: string;
    /** U01 #6 (audit 03/11, mockup `.facts`): DẢI SỰ KIỆN thay dòng 2 — nhãn nhỏ trên, giá trị đậm dưới (Học viên · Lớp · Lượt · Mức · Hạn · Phụ trách). */
    su?: [string, ReactNode][];
    /** PANEL-RIENG (XM-1, mockup v10 `.pn-tieu`): nội dung dòng tiêu đề thay chữ `tieuDe` — tên em là link + chip SOS, hay tên số liệu + số + đơn vị + ⓘ. */
    tieu?: ReactNode;
    /** N637: `ten` = riêng tên việc trong tiêu đề (không truyền = `tieuDe`) · `duoiTen` = phần sau tên (tên HV, "n HV", thẻ), không vào ô sửa tên. */ ten?: string; duoiTen?: ReactNode };
  /** Lớp z — panel mở từ một popover `z-[60]` (hộp xếp lịch `HopKyNang`) cần nằm trên popover đó (PR-LM). */
  z?: string;
  /** Không vào `khoPanelChung`: panel con mở đè (Chuyển tiếp → Tạo lớp) không đóng panel này, state giữ nguyên.
   *  Esc chỉ đóng panel mở sau cùng (`nganPanel`) — panel dưới không cần tự chặn Esc. */
  longTrong?: boolean;
  /** Đợt 42b: hộp con đang THAY RUỘT panel này — vẫn gắn (giữ chữ, chỗ cuộn), không vẽ. */
  an?: boolean;
  /** `toan`: lưới nhập hàng loạt nhiều cột (Thêm học viên) — rộng theo màn tới 1440px, không ép 10 cột vào ngăn hẹp. */
  /** `vua` 1180 px: panel bàn giao (mockup v11 — bảng hai cột không trải hết 1440). */
  rong?: 'viec' | 'hep' | 'rong' | 'vua' | 'toan' | /** PT-a (mockup v19 khung 2a): panel sổ nghĩa vụ bài chấm của một GV — 640. */ 'so' | /** PT-PANEL (mockup v13 A1) + chủ SP 09/11: panel bảng số rộng 1040 — cột ngắn co theo nội dung, cột tên / việc thoải mái, không cắt chữ. */ 'bang' | /** TU2-6 (mockup Ⓣ2 P1): panel một người dạy — 880. */ 'nguoi-day' | /** SO-720 (chủ SP 24/11, mockup v24 `phan-tich-panel-so.html` B0): panel số của Phân tích — 720, CAO HẾT như panel Công việc (chủ SP 25/11, #2119: dưới thanh menu tới đáy, danh sách ngắn chừa trống), KHÔNG nền mờ (trang bên trái vẫn đọc / bấm được, bấm số khác thì đổi nội dung); thân sát mép, không chân. ≤ 639 toàn màn. */ 'so720';
  tabs?: ReactNode; ngCanh?: ReactNode;
  /** DON-NHO-3 (TAB-A11Y): thân cuộn là vùng của `tabs` (`role="tabpanel"`, id = `panelId` của HangTab) — chỉ gắn thuộc tính, không bọc thêm (Khoi `first:` giữ khoảng cách). */
  vungTab?: { id: string; nhan: string };
  /** M6 6b-3: `xem` = không phải lùi mà vào view kế ("Xem Case" của panel việc) — vẽ thành link cuối dòng 2 của đầu, không thành nút ‹. */
  quayLai?: { nhan: string; onClick: () => void; xem?: boolean; khoa?: string; cha?: boolean; giu?: boolean;
    /** N251 ③: màn con ‹ là CHÍNH việc đang mở (bước của panel Sau thi…) — vẫn bọc khung chung (`BocThanPanel`), không mất khối việc / Tuyến. */ cung?: boolean; dayDu?: boolean };
  chan?: {
    /** `null` = không vẽ nút trái (panel tự có nút Đóng ở `chinh`, ví dụ ngăn Tổng kết lộ trình). */
    huy?: { nhan?: string; onClick: () => void; disabled?: boolean; /** GD-20c ([XM-8] ⑫): 375 ẩn nút Đóng (✕ / ‹ ở đầu panel) — chân còn hai nút. */ an375?: boolean } | null; xoa?: { onClick: () => void; nhan?: string };
    phu?: ReactNode; chinh?: ReactNode; conThieu?: (string | MucThieu)[];
    /** NEN-PANEL (`.panel-chan .trai`): trạng thái lưu (`TrangThaiLuu` / `ChuLuu`) đầu hàng nút, trước Lưu / Lưu · việc tiếp ›. */
    /** PR-20b K2-05: hàm = nhận `daSua` của khung (ô `useNhap` còn chữ / form con báo `useBaoDangSua`) — chỉ báo "nháp" khi đã gõ thật. */
    trai?: ReactNode | ((daSua: boolean) => ReactNode);
    /** Luật S3 (I1): form đã sửa → nút trái mặc định "Huỷ thay đổi", chưa sửa → "Đóng". `huy.nhan` riêng (Xong, ‹ Sửa…) thắng. */
    daSua?: boolean;
    /** Phần `daSua` chỉ là ô chọn (tích, tuần), không có chữ gõ: hộp hỏi "Bỏ thay đổi?" như `useBaoDangSua(…, true)`. */
    chiChon?: boolean;
    /** TINH-HINH (mockup v20 D1): nút Đóng / Huỷ đứng bên PHẢI cạnh nút chính, trạng thái lưu (`trai`) ở mép trái. */
    huyPhai?: boolean;
    /** OV-14a (F12): nơi gọi tự hỏi khi đóng (hộp nêu đúng số em bị ảnh hưởng) — khung không hỏi thêm lần nữa ở ✕ / Esc / nền. */
    tuHoi?: boolean;
    /** Ô tự lưu khi rời ô: bấm đi là ô vừa rời và đang lưu → hộp hỏi hiện chậm 0,3 giây, lưu kịp thì không hiện. */
    tuLuu?: boolean;
    /** Một dòng riêng NGAY TRÊN hàng nút (ví dụ dòng xem trước trên điện thoại — PR-XLMT). Nơi gọi tự ẩn/hiện theo cỡ màn. */
    dongTren?: ReactNode;
    /** OV-12c — CHÂN v3: không nút trái; ≥ 640 px nút chính nằm trong khối Cần làm (nơi gọi) nên chân chỉ hiện khi có `dongTren`
     *  (trạng thái lưu); 375: dòng trạng thái trên nút chính rộng hết khung, dính đáy. */
    v3?: boolean;
  };
  /** Quy chế của việc (`shared/domain/quyChe.ts`) — L15 (chủ SP 07/12): không ⓘ — câu ghi vào thẻ việc của "?" Hướng dẫn; 375 tại chỗ (panel che thanh trên) có "?" ở đầu panel. */
  quyChe?: { chu: string; chiTiet?: string } | null;
  /** 6c (lỗi 5): như `chan.daSua` cho panel KHÔNG có chân (form + nút lưu nằm trong thân). */
  daSua?: boolean;
  /** Đợt 12 mục 17: đã có nháp lưu trên máy chủ (form ngoài dùng prop này, form lồng trong panel dùng `useBaoNhapGiu`). */
  nhapGiu?: boolean;
  /** HD-V2: panel Case (`ngan-case`) / Nhập điểm — bấm "?" khi panel này mở thì tab Màn này đưa mục của panel lên trước (kể cả panel trong cột hồ sơ). */
  hd?: PanelHd;
  onDong: () => void; children: ReactNode;
}) {
  const id = useId();
  const khung = useRef<HTMLDivElement>(null);
  const quayLaiNgoai = useContext(QuayLaiPanel);
  const quayLai = quayLaiRieng ?? quayLaiNgoai ?? undefined;
  const [duongCha, setDuongCha] = useState<DuongCha | null>(null);
  const [oTen, setOTen] = useState<HTMLElement | null>(null);
  const [mucDau, setMucDau] = useState<Record<string, MucMenu>>({});
  const baoMucDau = useCallback((key: string, m: MucMenu | null) => setMucDau((cu) => {
    if (m) return { ...cu, [key]: m };
    if (!(key in cu)) return cu;
    const { [key]: _bo, ...con } = cu;
    return con;
  }), []);
  const mucNgoai = useContext(MucDauNgoai);
  /* N153 ③: mục nguy hiểm (Xoá) luôn cuối ⋯ dù thân panel gửi lên trước. */
  const mucThem = useMemo(() => [...Object.values(mucDau), ...(mucNgoai ?? [])].sort((a, b) => Number(!!a.nguyHiem) - Number(!!b.nguyHiem)), [mucDau, mucNgoai]);
  const boc = useContext(BocThanPanel);
  const children = boc && (!quayLaiRieng || quayLaiRieng.cung) ? boc(thanGoc) : thanGoc;
  /* GD-4d (⑤ H5): tên bậc trong tiêu đề panel viết hoa, viết đủ (panel là nơi quyết) — chuỗi máy chủ "Trao đổi với PH · Report 1" → "REPORT 1". */
  const tieuDe = bacDu(tieuDeGoc);
  const dongRef = useRef(onDong);
  dongRef.current = onDong;
  const trongThe = useContext(KhungTrongThe);
  const trongCot = useContext(KhungTrongCot) || trongThe;
  const taiCho = useContext(KhungTaiCho) || trongCot;
  /* M6 6b-2 (khu K D6): một chuỗi view một bề rộng — panel trong chuỗi `XemCha` lấy bề rộng của chuỗi khi không tự đặt. */
  const chuoi = useContext(XemCha);
  const rong = rongRieng ?? chuoi?.rong ?? 'viec';
  const kheNgoai = useContext(KheChan);
  const [kheRieng, setKheRieng] = useState<HTMLElement | null>(null);
  const [hangKhe, setHangKhe] = useState<string[]>([]);
  const giuKhe = useCallback((id: string) => setHangKhe((h) => (h.at(-1) === id ? h : [...h.filter((x) => x !== id), id])), []);
  const thaKhe = useCallback((id: string) => setHangKhe((h) => h.filter((x) => x !== id)), []);
  const coDong = !!chan && !chan.v3 && chan.huy !== null;
  const kheMoi = useMemo<Khe>(() => ({ el: kheRieng, dong: coDong, chu: hangKhe.at(-1) ?? null, nhieu: hangKhe.length > 1, giu: giuKhe, tha: thaKhe }), [kheRieng, coDong, hangKhe.at(-1), hangKhe.length > 1, giuKhe, thaKhe]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* RC10: panel ngoài cùng tạo khe nút ở chân; form trong thẻ có chân thường (không v3) đưa hàng nút vào khe đó. */
  const taoKhe = !trongCot;
  const kheThe = useKheChan(trongThe && !!chan && !chan.v3, khung);
  const la720 = rong === 'so720';   // SO-720: không nền mờ, không khoá cuộn trang, cao hết như panel Công việc
  const nenMo720 = useContext(NenMoPanel720) && la720;   // N241: trừ khi trang bật nền mờ (Phân tích)
  const laBang = rong === 'bang' || rong === 'vua' || rong === 'so' || la720;
  const top = useDayThanhTren();
  /* NEN-PANEL (K12): panel ngoài cùng của việc — ô `useNhap` còn chữ → coi là đang sửa như `chan.daSua`. */
  const nhap = useContext(NhapCuaPanel);
  const trongKhung = useContext(TrongKhung);
  /* L15 (chủ SP 07/12): không ⓘ ở đầu panel — câu quy chế vẫn ghi cho thẻ việc của "?" Hướng dẫn (nút "?" nổi cạnh panel / thanh trên). */
  useEffect(() => { if (quyChe) ghiQuyCheMo({ chu: quyChe.chu, chiTiet: quyChe.chiTiet }); }, [quyChe?.chu, quyChe?.chiTiet]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* 6c (lỗi 5): form trong con báo qua `useBaoDangSua` — chữ chỉ ở state như `chan.daSua`. */
  const [conSua, baoSua] = useTapCoChu();
  const [conGo, baoGo] = useTapCoChu();
  const vietSua = !trongKhung && !!nhap?.conSua, conSuaDu = conSua || vietSua;   // Đợt 60b: + chữ do chính component vẽ panel này giữ
  const daSua = !!chan?.daSua || !!daSuaRieng || conSuaDu || (!trongKhung && !!nhap?.coChu);
  const chiOChon = daSua && !conGo && !(vietSua && nhap?.conGo) && !(chan?.daSua && !chan.chiChon) && !daSuaRieng && !nhap?.coChu;
  const [conNhapGiu, baoNhapGiu] = useTapCoChu();
  /* Không gồm nháp của việc (`nhap`): khung ngoài cùng tự đọc nháp đó. */
  const baoLen = useContext(KhungNghe) && trongCot;
  useBaoDangSua(baoLen && (!!chan?.daSua || !!daSuaRieng || conSua), chiOChon);
  useBaoNhapGiu(baoLen && (!!nhapGiu || conNhapGiu));
  const trai = typeof chan?.trai === 'function' ? chan.trai(daSua) : chan?.trai;
  const [xongViec, setXongViec] = useState(false);
  const hanDau = xongViec ? null : dau?.han;
  const hienLai = useContext(HienLaiPanel);
  const hienLaiRef = useRef(hienLai);
  hienLaiRef.current = hienLai;
  /* Đợt 81b: khung nổi vẫn gắn để giữ chữ, nhưng khung khác (Case mở từ Tuyến) đang đứng thay: không vẽ, không giữ chỗ "một khung một lúc", không nghe Esc, không khoá cuộn.
     Vẽ ra <body> nên `hidden` của thẻ bọc không với tới; còn giữ chỗ thì khung thay vừa mở đã đóng cả hai. */
  const dangAn = !!hienLai && !taiCho, khungCha = useContext(KhungCha);
  /* N603: phiếu Test đang đứng thay panel này. Chỉ thôi vẽ; chỗ "một khung một lúc" giữ nguyên, khung mở từ phiếu chồng lên nó. */
  const duoiPhieu = useContext(DuoiPhieu) && !taiCho, trongPhieu = useContext(TrongPhieu);
  /* Hotfix 15/10 (L5) · NEN-PANEL (T16): ✕ / Esc / bấm nền / ← / đổi việc đi chung một đường — đang sửa dở thì hộp "Bỏ chữ đang gõ?" (Ở lại /
     Bỏ chữ), không mất chữ âm thầm. Bỏ chữ = xoá nháp của việc rồi làm tiếp. */
  const [hoi, setHoi] = useState<{ nut: string; tiep: () => void; o?: () => void } | null>(null);
  const daSuaRef = useRef(false);
  daSuaRef.current = daSua && !chan?.tuHoi;
  /* CHAN-ROI-NHAP-2: đã trả lời "Bỏ chữ" ở hộp này → việc vừa bấm (đóng, sang việc khác, rời trang) không bị bộ chặn gốc hỏi lần hai. */
  const daBo = useRef(false);
  const dong = () => { if (daSuaRef.current) setHoi({ nut: t('Bỏ chữ, đóng'), tiep: () => dongRef.current() }); else dongRef.current(); };
  /* Bấm đúp "Bỏ chữ, …": lần hai còn đọc `hoi` cũ (chưa vẽ lại) → đóng / quay lại / rời trang hai lần. Mỗi hộp chạy một lần. */
  const daTra = useRef<typeof hoi>(null);
  const diTiep = () => { const h = hoi; if (!h || daTra.current === h) return; daTra.current = h; setHoi(null); h.tiep(); };
  const boChu = () => { if (!hoi || daTra.current === hoi) return; daBo.current = true; nhap?.xoa(); diTiep(); };
  /* Đợt 61 ý 24: hộp còn mở mà ô đã tự lưu xong → không còn gì để mất, làm tiếp việc vừa bấm. */
  useEffect(() => { if (hoi && !daSua) diTiep(); });

  const gac = useRef<GacRoi | null>(null);
  const dkGac = useCallback((fn: GacRoi | null) => { gac.current = fn; }, []);
  const dangRoi = useRef(false);
  const roi = useCallback((nut: HTMLElement, tiep: () => void) => {
    if (dangRoi.current) return;
    if (!gac.current) { tiep(); return; }
    dangRoi.current = true;
    void gac.current(nut).then((di) => { if (di) tiep(); }).finally(() => { dangRoi.current = false; });
  }, []);

  const [thuHd] = useState(() => ++demHd);
  useEffect(() => {
    if (!hd) return undefined;
    const o = { hd, thu: thuHd };
    panelHd.push(o);
    return () => { panelHd.splice(panelHd.indexOf(o), 1); };
  }, [hd, thuHd]);

  useEffect(() => {
    if (longTrong || taiCho || dangAn) return undefined;
    khoPanelChung.mo(id, () => dongRef.current(), khungCha ?? (trongPhieu ? khoPanelChung.dangMo() : null));
    tenKhung.set(id, tieuDe);
    return () => { khoPanelChung.dong(id); tenKhung.delete(id); };
  }, [id, longTrong, taiCho, dangAn, khungCha]);   // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (taiCho || dangAn || (la720 && !nenMo720)) return undefined;
    const cu = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = cu; };
  }, [taiCho, dangAn, la720, nenMo720]);

  /* Panel tại chỗ của Công việc không giữ focus (danh sách bên trái vẫn đi phím được) — nhưng đóng (✕ / Esc) thì trả focus về dòng đã mở nó, không rơi về <body>.
     Chỉ khi focus đang ở <body> (không giành focus của chỗ người dùng đã chuyển sang). Panel mở sau thay panel cũ: dòng mở là dòng đang focus lúc dựng. */
  const [moTu] = useState(() => (document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null));
  const dongMoi = useRef(dong);
  dongMoi.current = dong;
  useEffect(() => {
    if (!taiCho || trongCot) return undefined;
    /* Esc khi focus còn ở danh sách / nền (panel không giữ focus): đóng panel — lớp trên cùng của trang. Ô gõ, hộp, menu, danh sách chọn, toast có Esc riêng, đứng trước. */
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      const a = document.activeElement as HTMLElement | null;
      if (khung.current?.contains(a)) return;   // focus trong panel: `onKeyDown` của khung lo
      if (a && a !== document.body && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) return;
      if (document.querySelector('[aria-modal="true"], [role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], .vung-toast > *')) return;
      dongMoi.current();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      const a = document.activeElement;
      if ((!a || a === document.body) && moTu?.isConnected) moTu.focus({ preventScroll: true });
    };
  }, [taiCho, trongCot, moTu]);

  useEffect(() => {
    if (taiCho || dangAn) return undefined;   // tại chỗ: Esc chỉ khi focus trong panel (`onKeyDown` dưới)
    /* Esc chỉ đóng lớp TRÊN CÙNG: panel mở sau cùng (`nganPanel`); `Modal` mở chồng trong panel (không portal) tự đóng bằng Esc — panel đứng yên. */
    if (duoiPhieu) nganPanel.unshift(id); else nganPanel.push(id);   // tải lại trang: panel của trang nền dựng sau phiếu
    const onKey = (e: KeyboardEvent) => {
      /* M6 6b-4: hộp nổi vẽ qua portal NGOÀI panel (hộp điểm của lưới Nhập điểm) nghe Esc sau panel — focus đang ở đó thì để hộp tự đóng,
         không đóng cả panel (mất ô đang gõ). */
      /* Đợt 83c: bấm Hoàn tác trong hộp xong nút biến mất, focus rơi về <body> → vẫn là hộp nổi mở sau cùng (đứng cuối trang). */
      const dang = document.activeElement as HTMLElement | null;
      const hop = dang && dang !== document.body ? dang.closest('[role="dialog"]') : [...document.querySelectorAll('[role="dialog"]')].filter((x) => x.getClientRects().length).pop();
      if (hop && khung.current && !khung.current.contains(hop) && !hop.contains(khung.current)) return;
      if (e.key === 'Escape' && !e.defaultPrevented && nganPanel[nganPanel.length - 1] === id
        && !khung.current?.querySelector('[aria-modal="true"]')) dong();
    };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); nganPanel.splice(nganPanel.indexOf(id), 1); };
  }, [id, taiCho, dangAn]);

  /* Chữ chỉ ở state (không qua `useNhap`): rời trang là mất. Chữ ở nháp máy: rời trang còn (mở lại việc là thấy), chỉ đổi tài khoản / đăng xuất mới mất. */
  const mat = !!chan?.daSua || !!daSuaRieng || conSua || (vietSua && !quayLaiRieng);   // `quayLai` riêng = view Case trong panel việc: chữ của form việc (ẩn, vẫn gắn) do panel việc giữ
  useEffect(() => {
    if (!daSua || baoLen) { daBo.current = false; return undefined; }
    const hoiBo = (nut: string) => (tiep: () => void, o?: () => void, nutRieng?: string) => { if (daBo.current) { tiep(); return; } hienLaiRef.current?.(); setHoi({ nut: nutRieng ?? nut, tiep, o }); };   // vừa Bỏ chữ ở hộp này (chưa vẽ lại) → không hỏi lần hai
    panelDangSua.set(id, hoiBo(t('Bỏ chữ, sang việc khác')));
    /* CHAN-ROI-NHAP-2: link sang trang khác, Back / tiến của trình duyệt (kể cả cùng trang — đóng panel; trừ lùi từ view Case về chính form đang ẩn này), đổi tài khoản → bộ chặn gốc (`ChanRoiNhapGoc`)
       gọi chính hộp này. App tự đổi URL trong cùng trang (đổi việc, lọc, việc tiếp sau khi lưu) thì panel tự lo như cũ. */
    khoRoiNhap.dat(id, { moTa: tieuDe, trongPhieu, conTrong: (a, b, kieu) => daBo.current || !mat || (a.pathname === b.pathname && (kieu !== 'POP' || !!hienLaiRef.current)), hoi: hoiBo(t('Bỏ chữ, rời đi')) });
    return () => { panelDangSua.delete(id); khoRoiNhap.dat(id, null); };
  }, [id, daSua, mat, tieuDe, baoLen]);
  /* N272 a10 (K5): chữ chỉ ở state (ô lưu lỗi, ô chưa lưu) → tải lại / đóng thẻ hỏi bằng hộp trình duyệt như trang (`useChanRoiNhap`). */
  useEffect(() => {
    if (baoLen) return undefined;
    if (!daSua || !mat) return undefined;
    const chan = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', chan);
    return () => window.removeEventListener('beforeunload', chan);
  }, [daSua, mat, baoLen]);

  /* M6 6b-1 (luật Quay lại): ‹ lùi một view KHÔNG hỏi khi chữ đã ở nháp (`useNhap` — mở lại view là còn); form chỉ giữ chữ trong state (`chan.daSua`)
     thì vẫn hỏi (cùng hộp), không mất chữ âm thầm — kể cả khi nơi gọi `tuHoi` (nơi gọi chỉ tự hỏi ở ✕ / Esc / nền). */
  const lui = quayLai && !quayLai.xem ? quayLai : undefined;
  const veLai = () => {
    if (mat) setHoi({ nut: t('Bỏ chữ, quay lại'), tiep: () => lui?.onClick() });
    else lui?.onClick();
  };
  /* 6b-3: "Xem Case" — form việc vẫn gắn (ẩn) dưới view Case, không mất chữ nên không hỏi. */
  const nutXem = quayLai?.xem && (
    <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 text-left text-sm font-semibold sm:min-h-0" onClick={quayLai.onClick}>{quayLai.nhan}</button>
  );
  const dauCv = useContext(DauViecCongViec);
  const cvNgoai = dauCv && !trongKhung ? dauCv : null;
  const ngu = [hocVien, lop].filter(Boolean).join(' · ');
  /* AUDIT-LOI (PTA 03/11): nút Đóng / Huỷ ở chân gọi đúng `onDong` (mặc định, hoặc nơi gọi truyền lại chính hàm đó) → đi đường `dong` như ✕ / Esc:
     đang có chữ thì hộp "Bỏ chữ, đóng". DON-CHU: gọi đúng hàm của ‹ Quay lại (vd Sửa công việc: Huỷ = về việc) → đi đường `veLai` như ‹.
     Nơi gọi tự truyền hàm khác (vd `dongSauKhiLuu` của bàn giao — chờ lưu xong, báo ô chưa lưu) tự lo, giữ nguyên. */
  const huyGoc = chan?.huy === null ? null : chan?.huy ?? { onClick: onDong };
  const huy = !huyGoc ? huyGoc
    : huyGoc.onClick === onDong ? { ...huyGoc, onClick: dong }
    : lui && huyGoc.onClick === lui.onClick ? { ...huyGoc, onClick: veLai } : huyGoc;
  const nutHuy = (huy: { nhan?: string; onClick: () => void; disabled?: boolean; an375?: boolean }, chan: { daSua?: boolean }) =>
    <button type="button" className={`btn min-h-[44px] sm:min-h-0 ${huy.an375 ? 'max-sm:!hidden' : ''}`} onClick={(e) => (huy.onClick === dong ? roi(e.currentTarget, () => dongMoi.current()) : huy.onClick())} disabled={huy.disabled}>{huy.nhan ?? (chan.daSua ? t('Huỷ thay đổi') : t('Đóng'))}</button>;
  useGiuFocus(khung, !taiCho);
  /* `!mt-0`: panel đứng trong trang có `space-y-*` thì bị cộng margin-top 12–16 px → lệch xuống, lộ dải demo bar/đầu trang (PR-DH, DH-13).
     Vẽ qua portal ra <body>: panel mở từ ô bảng (GV chấm ở tiêu đề cột dính, hộp bốn tiêu chí trong ô điểm) không bị kẹt dưới
     lớp xếp chồng của ô, không kế thừa chữ in hoa / căn phải của ô. Sự kiện React vẫn nổi theo cây React như cũ. */
  const dem = useContext(DemViecPanel);
  const oDem = dem && dem.n > 1 && (
    <span className="mx-1 inline-flex h-[22px] shrink-0 items-center whitespace-nowrap rounded-full bg-[color:var(--surface-2)] px-2 text-xs font-semibold tabular-nums text-dim"
      title={dem.nhan}><span className="sr-only">{dem.nhan}: </span>{dem.i}/{dem.n}</span>
  );
  /* GD-4a: ✕ một dáng `NUT_DONG` (36 / 44), cùng ô với ⋯ (`dau.ghim`) và ⓘ quy chế — cùng tâm dọc trong hàng đầu. */
  /* L15: panel tại chỗ 375 phủ kín màn (che "?" thanh trên) → "?" Hướng dẫn trong đầu panel, chỉ khi việc có quy chế; ≥ 640 không có (thanh trên / "?" nổi). */
  const hoi375 = quyChe && taiCho && !trongCot ? <button type="button" className={`${NUT_DONG} sm:hidden`} aria-label={t('Hướng dẫn việc này')} onClick={moHuongDan}>?</button> : null;
  /* K4: không ⋯ một mục — mục duy nhất thành chữ bấm thẳng (vd "Lịch sử" ở panel chỉ xem). */
  const m1 = mucThem.length === 1 && !mucThem[0].tieuDe ? mucThem[0] : null;
  const nutMotMuc = m1 && <button type="button" className={`link min-h-[44px] shrink-0 appearance-none border-0 bg-transparent px-2 py-0 text-[13px] sm:min-h-0 ${m1.nguyHiem ? 'text-late' : ''}`}
    disabled={m1.tat} title={m1.title} onClick={m1.onChon}>{m1.nhan}</button>;
  const nutDong = trongCot ? null : <button type="button" className={NUT_DONG} onClick={(e) => roi(e.currentTarget, () => dongMoi.current())} aria-label={t('Đóng')}>✕</button>;
  /* NHẸ HƠN (v23 `.pn-dau`): ĐẦU MỘT DÒNG ≥ 52 px — ‹ view trước · tên việc 16 / 700 · phần phụ (em · lớp · hạn, chữ phụ 14, "·" giữa) · góc ⓘ · i / n · ⋯ · ✕.
     Bỏ dòng loại "Việc · …". Thiếu chỗ thì phần phụ xuống dòng (375: tên + góc dòng 1, phần phụ dòng 2). Mỗi mục mang "·" ĐỨNG TRƯỚC, khung cắt ngang
     (6c #641 XM-3) → mục đầu mỗi dòng mất dấu, không "·" mồ côi. */
  /* PTA soi #2719 (08/12, lần 3): MỌI nút ‹ (view trước · "Quay lại việc chính" L16) cùng MỘT kiểu, cùng MỘT hàng riêng trên cùng (cùng hàng ⓘ ⋯ ✕);
     dưới là tên việc + dòng HV thẳng mép trái. View trước CHÍNH là việc chính (`gopCha`) → một nút. */
  /* RC07 (PR-20b, rà UX 17/12): lối về việc chính MỘT kiểu — việc con chỉ có MỘT nút "‹ Quay lại việc chính". View trước là một việc khác (bấm bước
     trong tuyến) mà việc chính mở được → bỏ nút "‹ {view trước}", chỉ còn nút việc chính; không còn dòng chữ "Việc chính: …".
     Trừ `giu` (lô → một em, màn con của chính việc): nút ‹ về lô / về việc, không thêm nút thứ hai. */
  const gopCha = !!lui && (!!lui.cha || (!!duongCha?.khoa && lui.khoa === duongCha.khoa));
  const coNutCha = !!duongCha && !trongCot && !!duongCha.onClick && !gopCha && !lui?.giu;
  const luiHien = coNutCha ? undefined : lui;
  const nutQuayLai = (onClick: () => void, nhan: string, chu: ReactNode) => (
    <button type="button" onClick={onClick} aria-label={nhan} title={nhan}
      className="inline-flex min-h-[44px] min-w-0 max-w-full appearance-none items-center gap-1 rounded-md border bg-transparent px-2.5 text-left text-sm font-semibold text-[color:var(--accent)] hover:bg-[color:var(--accent-soft)] sm:min-h-9"
      style={{ borderColor: 'var(--line-strong)' }}>
      <span aria-hidden className="shrink-0 text-[16px] leading-none">‹</span>{chu}
    </button>
  );
  const hangLui = (luiHien || coNutCha) && (
    <div className={`flex min-w-0 flex-wrap items-center gap-2 ${lui?.dayDu ? '' : 'basis-full'}`}>
      {luiHien && (gopCha ? nutQuayLai(veLai, t('Quay lại việc chính: {x}', { x: luiHien.cha ? luiHien.nhan : duongCha!.nhan }), t('Quay lại việc chính'))
        : nutQuayLai(veLai, t('Quay lại {x}', { x: luiHien.nhan }), <ChuLui nhan={lui?.dayDu ? t('Quay lại {x}', { x: luiHien.nhan }) : luiHien.nhan} />))}
      {coNutCha && nutQuayLai(duongCha!.onClick!, t('Quay lại việc chính: {x}', { x: duongCha!.nhan }), t('Quay lại việc chính'))}
    </div>
  );
  /* bcph 30/11: panel tự khai "Phụ trách" (bàn giao) thì không thêm lần hai từ Công việc. */
  const nguoiLam = cvNgoai?.nguoiLam && !dau?.su?.some(([n, v]) => n === t('Phụ trách') && v) ? [[t('Phụ trách'), cvNgoai.nguoiLam] as [string, ReactNode]] : [];
  const meta = (trongCot ? [] : [
    phu, ...(dau ? dau.dong2 : [ngu]), hanDau,
    ...[...(dau?.su ?? []), ...nguoiLam].filter(([, v]) => v !== null && v !== undefined && v !== '').map(([n, v]) => (
      <span key={n} className={`inline-flex items-baseline gap-1.5 ${n === t('Phụ trách') ? 'pn-pt' : ''}`}><span className="whitespace-nowrap text-xs font-semibold text-faint">{n}</span><span className="font-semibold text-[color:var(--text)]">{v}</span></span>
    )),
    cvNgoai?.khan,   // KC-1b: panel không khối đầu — Khẩn cấp cuối dòng phụ (sau Hạn)
    nutXem,
  ]).filter((x) => x !== null && x !== undefined && x !== false && x !== '');
  const dauMot = (
    <header className={`flex min-h-[52px] shrink-0 flex-wrap items-center gap-x-3.5 gap-y-0.5 border-b py-1.5 pr-2 sm:items-start sm:py-2 max-sm:pr-1 ${trongCot ? 'pl-0' : 'pl-5 max-sm:pl-4'}`} style={{ borderColor: 'var(--line)' }}>
      {/* PANEL-GON: tên + phần phụ trong MỘT khối co giãn — panel 720 thiếu chỗ thì phần phụ xuống dòng dưới tên; ≥ 640 đầu căn trên, dòng tên cao 36
          = cùng tâm với ‹ và góc ⓘ · ⋯ · ✕ (vẫn ở dòng 1, mép phải). */}
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3.5 gap-y-0.5">
      {/* L16 (chủ SP 07/12 ảnh 9): việc con của một việc chính → NÚT "‹ Quay lại việc chính" (trong `hangLui`), tính từ việc đang mở (thân panel báo
          `BaoDuongCha`), không theo lịch sử; việc độc lập không có nút. Việc chính không mở được ở đây → không nút, không chữ (RC07). */}
      {hangLui}
      <h2 className={`m-0 min-w-0 font-bold leading-snug text-slate-100 max-sm:flex-1 max-sm:py-2 sm:flex sm:min-h-9 sm:max-w-full sm:shrink-0 sm:items-center ${trongCot ? 'text-[14px]' : 'text-[16px]'}${dau?.tieu ? ' flex flex-wrap items-center gap-x-2 gap-y-1' : ''}`}><span ref={setOTen} className="pn-ten-khe" /><span className="contents">{dau?.tieu ?? tieuDe}</span></h2>
      {meta.length > 0 && (
        <div className="-ml-1 min-w-0 basis-full overflow-x-clip pl-1 text-sm leading-snug text-dim max-sm:order-3 max-sm:pb-1">
          <p className="m-0 -ml-5 flex flex-wrap items-center gap-y-0.5">
            {meta.map((x, i) => (
              <span key={i} className="flex min-w-0 items-center"><span aria-hidden className="w-5 flex-none text-center text-faint">·</span><span className="min-w-0">{x}</span></span>
            ))}
          </p>
        </div>
      )}
      </div>
      {(hoi375 || oDem || (dau?.ghim ?? cvNgoai?.ghim) || mucThem.length > 0 || nutDong) && (
        <span className="ml-auto flex shrink-0 items-center max-sm:self-start">{hoi375}{oDem}
          {/* N137: ⋯ của panel nối thêm mục thân panel gửi lên (`BaoMucDau`); panel chưa có ⋯ → ⋯ riêng chỉ các mục đó. */}
          {(dau?.ghim ?? cvNgoai?.ghim) ? <MucDauPanel.Provider value={mucThem}>{dau?.ghim ?? cvNgoai?.ghim}</MucDauPanel.Provider>
            : nutMotMuc ?? (mucThem.length > 0 && <MenuDong giuMenu nhan={t('Thao tác phụ')} lopNut={NUT_DONG} muc={mucThem} />)}{nutDong}</span>
      )}
    </header>
  );
  const than = (
    <>
        {trongThe ? (
          /* Chỉ form có hạn riêng (Kết quả PA · tuần + hạn — v16 e1) mới cần dòng đầu; Thêm PA / Hoàn thành đã có tên ở thẻ / mục. */
          hanDau && dau ? <div className="muc-h mt-3 flex-wrap">{dau.tieu ?? tieuDe}<span className="phai-h">{hanDau}</span></div> : null
        ) : anDau && !lui ? null : dauMot}
        {tabs && <div className="shrink-0 border-b px-4" style={{ borderColor: 'var(--line)' }}>{tabs}</div>}
        {/* PR-KHUNG: pb-2 — thân cuộn bắt đầu cách dòng ngữ cảnh; không có thì ô bị cắt ngay sát chữ, trông như đè nhãn (rà LUI-a1, 375). */}
        {ngCanh && <div className="shrink-0 truncate px-4 pb-2 pt-2 text-xs text-slate-400 max-sm:whitespace-normal">{ngCanh}</div>}
        {/* AUDIT-LOI F06: luật cuộn theo loại khung. Nổi: thân cuộn riêng, chặn cuộn xuyên xuống nền. Tại chỗ: cuộn riêng khi bị giới hạn cao (lg),
            hết thì cuộn tiếp trang. Trong cột: cao theo nội dung, không cuộn riêng — `overscroll-contain` trên khung không cuộn được vẫn nuốt
            bánh xe chuột, trỏ vào Case là trang đứng yên. */}
        <div id={vungTab?.id} role={vungTab ? 'tabpanel' : undefined} aria-label={vungTab?.nhan} className={`pn-than min-h-0 flex-1 ${trongThe || la720 ? 'px-0' : 'px-4 sm:px-5'} ${trongCot ? 'pb-1' : taiCho ? 'pb-4 overflow-y-auto' : la720 ? 'overflow-y-auto overscroll-contain' : 'pb-4 overflow-y-auto overscroll-contain'}`}>{cvNgoai?.dai && <div className="pt-3">{cvNgoai.dai}</div>}<BocThanPanel.Provider value={null}><KheTen.Provider value={{ el: oTen, ten: dau?.ten ?? tieuDe, duoi: dau?.duoiTen ?? null }}><BaoDuongCha.Provider value={setDuongCha}><BaoMucDau.Provider value={baoMucDau}><MucDauNgoai.Provider value={null}><BaoXongPanel.Provider value={setXongViec}><GacRoiPanel.Provider value={trongCot ? null : dkGac}><KheChan.Provider value={taoKhe ? kheMoi : kheNgoai}><BaoNhapGiu.Provider value={baoNhapGiu}><KhungNghe.Provider value={!chan?.tuHoi}><BaoSuaPanel.Provider value={baoSua}><BaoChuGo.Provider value={baoGo}>{children}</BaoChuGo.Provider></BaoSuaPanel.Provider></KhungNghe.Provider></BaoNhapGiu.Provider></KheChan.Provider></GacRoiPanel.Provider></BaoXongPanel.Provider></MucDauNgoai.Provider></BaoMucDau.Provider></BaoDuongCha.Provider></KheTen.Provider></BocThanPanel.Provider></div>
        {chan?.v3 && (
          /* Tại chỗ ở 375 (thẻ trong `main` cuộn): chân dính đáy, sát trên thanh điều hướng dưới — mép dính tính từ đệm `pb-20` (80 px) của `main`,
             thanh dưới cao 57 px + vùng an toàn → lùi 23 px. */
          <footer className={`flex shrink-0 flex-col gap-2 border-t ${trongThe ? 'px-0' : 'px-4'} pb-3.5 pt-2.5 ${chan.dongTren || chan.conThieu?.length ? '' : 'sm:hidden'} ${taiCho && !trongThe ? 'chan-dinh-375' : ''}`} style={{ borderColor: 'var(--line-strong)', background: 'var(--surface)' }}>
            {chan.conThieu?.length ? <DongCanSua muc={chan.conThieu} /> : null}
            {chan.dongTren && <div className="flex min-h-6 items-center gap-2 text-[13px] text-slate-400">{chan.dongTren}</div>}
            {chan.chinh && <div className="sm:hidden [&>button]:min-h-[48px] [&>button]:w-full [&>button]:justify-center [&>button]:text-[14px] [&>button]:font-bold">{chan.chinh}</div>}
          </footer>
        )}
        {taoKhe && (!chan || chan.v3) && (
          <div ref={setKheRieng} className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t px-5 py-2.5 empty:hidden sm:[&_.btn]:h-9 max-sm:px-4" style={{ borderColor: 'var(--line)', background: 'var(--surface)' }} />
        )}
        {kheThe && chan && createPortal(<>
          {chan.xoa && <button type="button" className="btn btn-danger min-h-[44px] sm:min-h-0" onClick={chan.xoa.onClick}>{chan.xoa.nhan ?? t('Xoá')}</button>}
          {trai ? <span className="flex min-w-0 items-center gap-2 text-[13px]">{trai}</span> : null}
          {/* Đợt 38: chân đã có "Đóng" của panel → form chưa sửa không vẽ "Đóng" thứ hai; đã sửa thì "Huỷ thay đổi" như cũ. */}
          {huy && (chan.huy || chan.daSua || !kheNgoai?.dong) && nutHuy(huy, chan)}{chan.phu}{chan.chinh}
        </>, kheThe)}
        {kheThe && chan?.conThieu?.length ? <DongCanSua muc={chan.conThieu} /> : null}
        {chan && !chan.v3 && !kheThe && (
          /* U02 (mockup c2, PTA 04/11): trong cột — chân không nền, không kẻ, không dải trống: nút về phải ngay dưới hàng cuối. */
          <footer className={`shrink-0 ${trongCot ? `${trongThe ? `hang-luu-dinh ${kheNgoai?.nhieu ? '!static' : ''}` : 'mx-4'} [&>div]:min-h-0 [&>div]:px-0 [&>div]:pb-3 [&>div]:pt-0` : 'border-t'} ${taiCho && !trongThe ? 'chan-dinh-375' : ''}`} style={{ borderColor: 'var(--line)', background: trongCot && !trongThe ? 'transparent' : 'var(--surface)' }}>
            {chan.conThieu?.length ? <div className={trongCot ? undefined : 'sm:px-1'}><DongCanSua muc={chan.conThieu} /></div> : null}   {/* thẳng mép phải hàng nút */}
            {chan.dongTren}
            {/* RA-UI-1 (mockup `v7/khai-bac-lo.html` #w375): 375 — dòng trạng thái / đếm lên đầu chân, mọi nút chia đều MỘT hàng (Huỷ | Lưu, Lưu không còn nhỏ lệch trái). */}
            {/* NHẸ HƠN (v23 `.pn-chan`): chân MỘT hàng mỏng ≥ 52 px — trái trạng thái lưu, phải nút. */}
            <div className="flex min-h-[52px] flex-wrap items-center gap-2 py-2 px-5 [&:has([data-con-thieu])>.chan-trai]:hidden sm:[&_.btn]:h-9 max-sm:px-4 max-sm:[&>.btn]:flex-1 max-sm:[&>.btn]:justify-center">
              {huy && !chan.huyPhai && nutHuy(huy, chan)}
              {chan.xoa && <button type="button" className="btn btn-danger min-h-[44px] sm:min-h-0" onClick={chan.xoa.onClick}>{chan.xoa.nhan ?? t('Xoá')}</button>}
              {trai ? <span className="chan-trai flex min-w-0 flex-1 items-center gap-2 text-[13px] max-sm:order-first max-sm:basis-full has-[[role=alert]]:order-first has-[[role=alert]]:basis-full">{trai}</span> : <span className="chan-trai flex-1 max-sm:hidden" />}
              {huy && chan.huyPhai && nutHuy(huy, chan)}
              {taoKhe && <span ref={setKheRieng} className="contents" />}
              {chan.phu}
              {chan.chinh}
            </div>
          </footer>
        )}
        {hoi && <Cham ms={chan?.tuLuu ? 300 : 0}>{chiOChon
          ? <HopBoChu tieuDe={t('Bỏ thay đổi?')} than={t('{viec} chưa lưu — thay đổi sẽ mất.', { viec: tieuDe })} nut={t('Bỏ thay đổi')} onO={() => { setHoi(null); hoi.o?.(); }} onBo={boChu} />
          : <HopBoChu viec={tieuDe} than={nhapGiu || conNhapGiu ? t('{viec}: chữ chưa lưu sẽ mất, nháp đã lưu vẫn còn.', { viec: tieuDe }) : undefined}
            nut={hoi.nut} onO={() => { setHoi(null); hoi.o?.(); }} onBo={boChu} />}</Cham>}
    </>
  );
  /* N246 (PTA rà #3047): mọi hạn / ngày trong panel dạng `dd/mm/yy` (như trang Công việc, N176 ②) — ô nhập `ONgay` không đổi. */
  const voi = (x: ReactNode) => <HanNgan.Provider value><RoiPanel.Provider value={roi}><TrongKhung.Provider value><KhungCha.Provider value={taiCho || longTrong ? khungCha : id}><QuayLaiPanel.Provider value={null}><DongKhungPanel.Provider value={trongCot || (chan && !chan.v3 && huy) ? null : dong}>{x}</DongKhungPanel.Provider></QuayLaiPanel.Provider></KhungCha.Provider></TrongKhung.Provider></RoiPanel.Provider></HanNgan.Provider>;
  if (taiCho) {
    /* OV-14c: Esc từ hộp nằm trong portal (hộp nhập điểm) nổi bọt qua cây React — chỉ đóng panel khi Esc phát ra TRONG khung panel. */
    return (
      /* 375 toàn màn (08 NEN-PANEL, `.dt-toan`): `-mx-4` bù đệm `p-4` của <main> — thẻ tràn sát hai mép, không bo góc. */
      <section ref={khung} tabIndex={-1} aria-label={tieuDe} onKeyDown={(e) => { if (e.key === 'Escape' && !e.defaultPrevented && khung.current?.contains(e.target as Node) && !khung.current.querySelector('[aria-modal="true"]')) { e.preventDefault(); dong(); } }}
        /* NHẸ HƠN (v23 P1) + PANEL-GON (v24): ≥ 1024 panel tại chỗ BÁM MÉP PHẢI từ ngay dưới thanh menu tới đáy, 720 px — danh sách trái (nơi gọi)
           vẫn thấy, bấm dòng khác = đổi việc. < 1024 giữ thẻ trong luồng trang (375 toàn màn). */
        style={{ '--pn-top': `${top}px` } as CSSProperties} data-pn={laBang ? 'bang' : 'viec'}
        className={trongCot ? 'flex min-w-0 flex-col -outline-offset-2' : `card flex flex-col -outline-offset-2 max-sm:fixed max-sm:inset-0 max-sm:z-[60] max-sm:!m-0 max-sm:rounded-none max-sm:border-0 sm:max-lg:max-h-[calc(100dvh-8rem)] lg:fixed lg:!mt-0 lg:bottom-0 lg:right-0 lg:top-[var(--pn-top)] lg:z-30 lg:rounded-none lg:border-y-0 lg:border-r-0 lg:shadow-2xl lg:w-[var(--pn-w,720px)] ${chan ? 'max-sm:overflow-visible sm:overflow-hidden' : 'overflow-hidden'}`}>
        <KhungTrongThe.Provider value={trongThe}><KhungTrongCot.Provider value={false}><KhungTaiCho.Provider value={false}><ThanTrongCot.Provider value={trongCot && !trongThe}>{voi(than)}</ThanTrongCot.Provider></KhungTaiCho.Provider></KhungTrongCot.Provider></KhungTrongThe.Provider>
      </section>
    );
  }
  if (la720) {
    /* SO-720 (chủ SP 25/11, #2119): CAO HẾT như panel Công việc — từ dưới thanh menu tới đáy; danh sách ngắn chừa trống bên dưới. Bọc `pointer-events-none`:
       chỉ panel nhận chuột, trang bên trái vẫn bấm được. ≤ 639 toàn màn. */
    return createPortal(
      <div className={`${nenMo720 ? '' : 'pointer-events-none '}fixed inset-x-0 !mt-0 ${z} ${dangAn || duoiPhieu ? 'hidden' : 'flex'} items-stretch justify-end`} style={{ top, bottom: 'var(--ban-phim, 0px)' }}>
        {/* N241: nền mờ cùng dáng panel nổi (`bg-black/60`, từ dưới thanh menu) — bấm nền = ✕. */}
        {nenMo720 && <div aria-hidden className="absolute inset-0 bg-black/60" onClick={dong} />}
        <div ref={khung} tabIndex={-1} role="dialog" aria-modal={nenMo720 || undefined} aria-label={tieuDe} data-pn="so720"
          className="pointer-events-auto relative flex h-full w-full flex-col rounded-none border-l shadow-2xl -outline-offset-2 max-sm:border-l-0 sm:w-[720px] sm:max-w-full"
          style={{ background: 'var(--surface)', borderColor: 'var(--line-strong)' }}>
          {voi(than)}
        </div>
      </div>,
      document.body,
    );
  }
  return createPortal(
    /* T21: `bottom` = phần bàn phím ảo che (`useBanPhim` — đo một nơi ở `App`, `ui/banPhim.ts`) — panel co lên, chân lưu nằm ngay trên bàn phím. */
    /* NHẸ HƠN (v23): khung bắt đầu NGAY DƯỚI thanh menu (menu không bị phủ), tới đáy. */
    <div className={`fixed inset-x-0 !mt-0 ${z} justify-end ${an || dangAn || duoiPhieu ? 'hidden' : 'flex'}`} style={{ top, bottom: 'var(--ban-phim, 0px)' }} role="dialog" aria-modal="true" aria-label={tieuDe}>
      <div className="absolute inset-0 bg-black/60" onClick={dong} />
      <div ref={khung} tabIndex={-1} data-pn={rong === 'toan' ? undefined : laBang ? 'bang' : 'viec'} data-toan={rong === 'toan' || undefined} className={`relative flex h-full w-full flex-col rounded-none border-l shadow-2xl -outline-offset-2 ${rong === 'toan' ? 'max-w-[1440px]' : 'sm:w-[720px] sm:max-w-full'}`}
        style={{ background: 'var(--surface)', borderColor: 'var(--line-strong)' }}>
        {voi(than)}
      </div>
    </div>,
    document.body,
  );
}

/** Một KHỐI trong thân panel: tiêu đề nhỏ (luật dài vào ⓘ), khối sau có vạch trên. */
/**
 * DÒNG QUY CHẾ (GD-3, mockup v21 `.quy-che`): "Quy chế" · một câu · ⓘ chi tiết. `KhungPanel` vẽ ngay trên chân (`quyChe`); panel có chân v3 (nút nằm
 * trong thân) vẽ trực tiếp ngay trên hàng nút với `px="px-0"`.
 */
/** HD3-1: ⓘ dòng quy chế = mở panel "?" đúng thẻ việc (thẻ có câu quy chế + chi tiết ở đầu). Dáng ⓘ như `NutLuat`. */
/** NHẸ HƠN: ⓘ quy chế ở góc đầu panel (thay hàng "Quy chế …"): cùng ô 36 × 36 với ⋯ / ✕; rê thấy câu quy chế; bấm mở Hướng dẫn đúng thẻ việc. */
/* PTA soi #2719 (lần 3): chữ nút ‹ MỘT dòng — tên HV không cắt (N55: `ten-hv`, không co), phần phụ co trước: mã lớp / đợt (chữ hoa + số) co đầu tiên, rồi loại việc; tên dài hơn cả hàng mới xuống dòng.
   ponytail: đoán phần theo " · " (đầu = loại việc, chữ hoa + số = mã, còn lại = tên HV); nhãn có trường HV riêng thì dùng trường đó. */
const MA_PHU = /^[A-Z0-9][A-Z0-9 .\/-]*$/;
function ChuLui({ nhan }: { nhan: string }) {
  const phan = nhan.split(' · ');
  return <>{phan.map((p, i) => {
    const chu = `${i ? '· ' : ''}${p}`;
    if (MA_PHU.test(p)) return <span key={i} className="min-w-0 truncate" style={{ flexShrink: 10 }}>{chu}</span>;
    if (i === 0 && phan.length > 1) return <span key={i} className="min-w-0 truncate">{chu}</span>;
    return <span key={i} className="ten-hv min-w-0">{chu}</span>;   // tên quá dài cho cả hàng (375, > ~25 chữ) → xuống dòng trong nút, không tràn, không cắt · N200: bỏ max-width % (nút co theo chữ → "‹ Thi thật" bị bẻ hai dòng ở 1440)
  })}</>;
}

const NutHdQuyChe = () => (
  <button type="button" className="-m-[15px] cursor-pointer border-0 bg-transparent p-[15px] text-sm font-normal leading-none text-slate-500 hover:text-slate-200 sm:m-0 sm:p-0"
    title={t('Hướng dẫn việc này')} aria-label={t('Hướng dẫn việc này')} onClick={moHuongDan}>ⓘ</button>
);
export function DongQuyChe({ qc, px = 'px-4', vien = true, nhanQuyChe = true, kieu = 'dong' }: { qc: { chu: string; chiTiet?: string }; px?: string; /** false: đứng đầu chân (chân đã có vạch trên) — vạch DƯỚI tách khỏi hàng nút. */ vien?: boolean;
  /** N71: false = câu hậu quả không phải quy chế (vd GV cũ ghi kết quả cuối Case tự tạo) — cùng kiểu dòng, không nhãn "Quy chế". */ nhanQuyChe?: boolean;
  /** N126 ㉑ (bỏ chữ không ai đọc): 'i' = câu vào ⓘ cạnh tiêu đề / hàng nút, không dòng chữ riêng. */ kieu?: 'dong' | 'i' }) {
  /* HD3-1: "?" đọc câu quy chế đang hiện (dòng gắn sau cùng) cho đầu thẻ việc. */
  useEffect(() => ghiQuyCheMo({ chu: qc.chu, chiTiet: qc.chiTiet }), [qc.chu, qc.chiTiet]);
  const trongPanel = useContext(TrongKhung);   // L15: trong panel không ⓘ — chi tiết ở thẻ việc của "?" Hướng dẫn
  if (kieu === 'i') {
    return <span data-quy-che className="inline-flex align-middle"><NutLuat label={nhanQuyChe ? t('Quy chế') : t('Lưu ý')}><span className="block">{qc.chu}</span>{qc.chiTiet && <span className="mt-1 block">{qc.chiTiet}</span>}</NutLuat></span>;
  }
  return (
    <div data-quy-che className={`flex min-h-9 shrink-0 items-center gap-2 ${vien ? 'border-t' : 'border-b'} ${px} py-1.5 text-[13px] leading-snug text-dim`} style={{ borderColor: 'var(--line)' }}>
      {nhanQuyChe && <span className="shrink-0 text-xs font-semibold text-faint">{t('Quy chế')}</span>}
      {/* GD-20c (PTA rà #1738) + PANEL-GON (panel 720): câu xuống dòng đủ chữ, không "…" ở mọi bề rộng. HD3-1 (15 mục 8.1): ⓘ mở panel "?" chồng lên,
          đúng thẻ việc (thẻ có câu này + chi tiết ở đầu) — không còn hộp chữ riêng; ⓘ vẫn chỉ khi có chi tiết. */}
      <span className="min-w-0 flex-1">{qc.chu}</span>
      {qc.chiTiet && !trongPanel && <NutHdQuyChe />}
    </div>
  );
}

export function Khoi({ tieuDe, luat, so, children }: { tieuDe: string; luat?: ReactNode; /** Số bước trong vòng tròn nhỏ trước tiêu đề (panel nhiều bước, mockup MT phần 1). */ so?: number; children: ReactNode }) {
  return (
    <section className="mt-3.5 border-t pt-3.5 first:mt-0 first:border-t-0 first:pt-3.5" style={{ borderColor: 'var(--line)' }}>
      <h3 className="mb-2.5 mt-0 flex items-center gap-1.5 text-[12px] font-semibold text-slate-500">
        {so !== undefined && <span aria-hidden className="inline-grid h-[18px] w-[18px] place-items-center rounded-full bg-doing-bg text-[12px] font-bold tabular-nums text-doing">{so}</span>}
        {tieuDe}{luat && <NutLuat>{luat}</NutLuat>}
      </h3>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

/** N35: bộ đếm `212 / 200` — hiện từ 80 % trần (không rối lúc gõ vài câu), quá trần chữ đỏ + đậm (không chỉ bằng màu: số vượt trần đứng đầu). */
export function DemChu({ n, toiDa }: { n: number; toiDa: number }) {
  /* UI-CONG-VIEC (mockup U01 `.dem-chu`): panel việc ở Công việc luôn hiện "n / trần"; nơi khác từ 80 % trần. */
  const luon = useContext(NhanTruongDam);
  if (!luon && n < toiDa * 0.8) return null;
  return <span className={`text-xs tabular-nums ${n > toiDa ? 'font-semibold text-bad' : 'font-normal text-slate-500'}`} aria-live="polite">{n}/{toiDa}</span>;
}

/**
 * Một TRƯỜNG: nhãn ở TRÊN ô, `*` khi bắt buộc, chữ phụ ≤ 1 dòng, `loi` chỉ khi người gọi truyền (sau khi bấm Lưu / rời ô).
 * Có `loi` → ô viền đỏ + lý do dưới ô (YC-12.5.2; người gọi đặt `aria-invalid` lên ô). `dem.toiDa` (N35): từ 80 % trần hiện `212 / 200`, quá trần chữ đỏ;
 * `dem.can` (tối thiểu) không vẽ — kiểm khi lưu (AUDIT-1611 A1-19). `tuyChon`: chỉ đánh dấu ở nơi gọi, không vẽ "(không bắt buộc)" — ô bắt buộc đã có * (A3-20).
 */
export function Truong({ nhan, batBuoc, thieu, phu, phuNhan, luat, nutI, loi, dem, as = 'label', children }: {
  /** OV-13f: ô bắt buộc mà trống vẫn lưu được (Email) — chữ "Thiếu" cam cạnh nhãn. */
  thieu?: boolean;
  nhan: string; batBuoc?: boolean; tuyChon?: boolean; phu?: string; loi?: string | null; dem?: { co: number; can?: number; toiDa?: number };
  /** GD-19 (mockup ⑪ K6a "Lý do * gửi Vũ Thu Lan"): chữ mờ CẠNH nhãn (khác `phu` — dưới ô). */
  phuNhan?: ReactNode;
  /** AUDIT-1611 A3-20: giải thích tĩnh (luật nhập) → ⓘ cạnh nhãn, không chữ dưới ô. */
  luat?: ReactNode;
  /** c2d (v33): ⓘ dựng sẵn (vd `DongQuyChe kieu="i"` — giữ ngữ cảnh "?") cạnh nhãn, thay `luat`. */
  nutI?: ReactNode;
  as?: 'label' | 'div'; children: ReactNode;
}) {
  /* Ô ngày / ô chọn người bên trong báo id → nhãn `<label htmlFor>`, không bọc nút lịch (`BaoOTrongNhan`). Thẻ khung chỉ theo props. */
  const [idO, setIdO] = useState<string | null>(null);
  /* AUDIT-1611 A3-20: có ⓘ (`luat`) thì khung là div — nút trong <label> sẽ thành ô được nhãn trỏ tới (ô nhập mất tên). */
  const Vo = as === 'div' || luat || nutI || coOTuNhan(children) ? 'div' : 'label';
  /* `as="div"` không có ô để nhãn trỏ vào (nhóm NutChon…) → nhóm mang tên của nhãn, trình đọc màn hình đọc "Mức độ, nhóm". */
  const idNhan = useId();
  const dam = useContext(NhanTruongDam);   // UI-CONG-VIEC: ô không bắt buộc không ghi "(không bắt buộc)" — ô bắt buộc đã có *
  /* UI-CONG-VIEC → AUDIT-1611 A1-19 (mọi nơi): MỘT bộ đếm "n / trần"; mức tối thiểu không vào bộ đếm — báo lỗi khi lưu. */
  const troO = Vo === 'div' ? idO : null;
  const nhom = Vo === 'div' && !idO ? { role: 'group', 'aria-labelledby': idNhan } : {};
  const chu = <>
    <span className="min-w-0 flex-1">
      {nhan}{batBuoc && <><span aria-hidden className="text-bad"> *</span><span className="sr-only"> {t('(bắt buộc)')}</span></>}
      {phuNhan && <span className="whitespace-nowrap font-normal text-slate-400"> {phuNhan}</span>}
      {thieu && <span className="ml-1.5 text-xs font-semibold text-late">{t('Thiếu')}</span>}
    </span>
    {dem?.toiDa ? <DemChu n={dem.co} toiDa={dem.toiDa} /> : null}
  </>;
  const lopNhan = dam ? 'mb-2 flex items-baseline gap-2 text-[14px] font-bold leading-snug text-[color:var(--text)]'
    : 'mb-1 flex items-baseline gap-2 text-[12px] font-medium text-slate-200';   // D10: nhãn trường 500 (luật chữ: nhãn 500)
  const noi = useNoiLoi(loi);
  const the = troO ? <label htmlFor={troO} className={lopNhan}>{chu}</label> : <span id={idNhan} className={lopNhan}>{chu}</span>;
  return (
    <BaoOTrongNhan.Provider value={setIdO}>
      {/* Đợt 12 mục 30: ô bên trong đang tự báo lỗi gõ (`data-loi-o`, vd "Ngày không có thật") thì không thêm dòng "Chọn ngày …" của form. */}
      <Vo className="block min-w-0 [&:has([data-loi-o])>[data-loi-truong]]:hidden" {...nhom}>
        {luat || nutI ? <span className="flex items-baseline gap-1">{the}{luat ? <NutLuat label={nhan}>{luat}</NutLuat> : nutI}</span> : the}
        {/* Luôn cùng một lớp bọc (`contents`, không đổi bố cục): bọc/bỏ bọc theo `loi` làm ô dựng lại → mất focus khi đang gõ. */}
        <div ref={noi.ref} className={loi ? 'contents [&_.field]:border-late [&_.field]:ring-1 [&_.field]:ring-late/40' : 'contents'}>{children}</div>
        {phu && <span className="mt-1 block truncate text-xs text-slate-500">{phu}</span>}
        {loi && <span id={noi.id} data-loi-truong className="mt-1 block text-xs text-late">{loi}</span>}
      </Vo>
    </BaoOTrongNhan.Provider>
  );
}

/** Hai ô một hàng khi thật ngắn: 2 cột từ sm, 1 cột dưới sm. */
export function Hang2({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{children}</div>;
}
