import { useEffect, useRef, useState, type ReactNode } from 'react';
import { api, invalidate } from '../../lib/api.ts';
import { Modal } from '../../ui/Drawer.tsx';
import { Truong } from '../../ui/KhungPanel.tsx';
import { ChonLop } from '../../ui/ChonLop.tsx';
import { NutChon } from '../../ui/ui.tsx';
import { NutMon } from '../../ui/NutMon.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { kemGiao, useHopGiaoViec } from '../../ui/HopGiaoViec.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { OTuanBatDau } from '../classes/chuyenLopChung.tsx';
import { dich, t } from '@shared/i18n/index.ts';
import { useViecVuaSinh } from '../congViec/khoVuaSinh.ts';
import { PanelBuocTiep } from './PanelBuocTiep.tsx';
import { OTarget } from './OTarget.tsx';
import { OThiTiep } from './PanelLoTrinhMoi.tsx';
import { ROUTE_KHAC, ROUTE_LO_TRINH_MOI, TEN_LO_TRINH_TOI_DA, ROUTE_NAME, canHoiTarget, docOTarget, hanNhanTin, TUAN_NHAC_MT, tuanChonDuoc, tuanLich, tuanNghi, type MucTieuLenh, type ViecSeGiao, type ViecSinh } from '@shared/domain/index.ts';

type LopDich = { id: number; code: string; ft: boolean; route: string | null; tenChuongTrinh: string | null; branchCode: string; siSo?: number;
  /** N224 ⑦: lớp FT khi em từ lớp thường — Target sẵn có (null → hỏi ô Target). */ targetSan?: MucTieuLenh | null };
type Cach = 'hoc_tiep' | 'lo_trinh_moi';
type ThongTin = {
  lopCu: { id: number; code: string; daKetThuc: boolean } | null;
  /** Lộ trình có Bước tiếp chờ chọn → cả hai cách làm ở panel Bước tiếp. */ cycleId: number | null;
  /** Lớp cũ đã kết thúc (hoặc chưa có) → chọn lớp. */ chonLop: boolean; lop: LopDich[]; goiYId: number | null;
  tamDung: boolean;
  /** N224 ⑦: lớp cũ là FT — chọn lớp FT không cần Target. */ nguonFt?: boolean;
  /** Đợt 53c: false = người này không đặt được KCK (ẩn ô KCK, như Chuyển lớp). */ datKck?: boolean;
  /** N224 ⑧: lộ trình gần nhất — mặc định Kỹ năng học (môn) + Lộ trình (gợi ý như Bước tiếp). `route` null = lớp thường. */
  loTrinhCuoi?: { route: string | null; mon: string[] | null; routeGoiY: string };
  /** N224 ⑥: từng cách làm được không (cùng cổng POST) + lý do khi không. */
  hocTiep: { duoc: boolean; lyDo: string | null }; loTrinhMoi: { duoc: boolean; lyDo: string | null };
  duoc: boolean; lyDo: string | null;
  /** Đợt 13 (N367): việc sẽ giao nếu Lộ trình mới ngay hôm nay, theo lớp. */ viecMoi?: Record<number, ViecSeGiao[]>;
  /** N539 ⑪: ngày bắt đầu nghỉ, chỉ khi người xem xếp được MT thêm cho lộ trình Fast Track này. */ nghiTu?: string | null;
  /** N224 ⑩: nhóm xử lý — ô Lớp chọn được lớp khác (Quay lại học + Chuyển lớp); không → chỉ lớp cũ. */ doiLop?: boolean;
  /** N273 c1: em Tạm dừng còn quyết định chuyển lớp chờ — quay lại từ tuần `tuan` trở đi thì vào `lopMa`. */
  lenhCho?: { tuan: string; lopMa: string; lopId: number } | null;
  /** N224 ⑩: hẹn đang chờ (tuần sau) — hộp mở lại đúng lựa chọn đã hẹn. */
  hen?: { tuan: string; cach: Cach; lopMoiId?: number; /** Rà #2939 ⑩-2: mã lớp đã hẹn (người xem có thể không có lớp đó trong `lop`). */ lopMa?: string | null; mucTieu?: number | string | null; thiTiep?: string | null; monDangKy?: string[] | null; route?: string; routeTen?: string; taoViec?: boolean } | null;
};
type Em = { id: number; ten: string; lop?: string | null };

const LAM_MOI = ['/students', '/classes', '/hoc-vien-lop', '/cases', '/my-work', '/tong-quan', '/cycles'];
const lamMoi = () => LAM_MOI.forEach((k) => invalidate(k));
const phuLop = (l: LopDich) => [l.ft ? `FT ${l.route ?? ''}`.trim() : l.tenChuongTrinh, l.branchCode, l.siSo != null ? t('{n} HV', { n: l.siSo }) : null].filter(Boolean).join(' · ');
const NHAN_CACH = { hoc_tiep: 'Học tiếp', lo_trinh_moi: 'Lộ trình mới' } as const satisfies Record<Cach, string>;
/** Đường Hoàn tác của từng kiểu lưu (⑩: hẹn có Hoàn tác riêng — về hẹn trước / khôi phục hẹn đã huỷ). */
const HOAN_TAC = { 'quay-lai': ['hoan-tac-quay-lai', {}], hen: ['hen-quay-lai', { lam: 'hoan_tac' }], 'huy-hen': ['hen-quay-lai', { lam: 'khoi_phuc' }] } as const;
type HoanTac = keyof typeof HOAN_TAC;

/**
 * QUAY LẠI HỌC (P7 SV-LO-TRINH, N11 · N224 ⑥ chủ SP 15/12): MỘT nút, MỘT hộp cho em Tạm dừng lẫn em Kết thúc học, ở trang Lưu trữ, hồ sơ và ⋯ — đúng HAI cách:
 * Học tiếp (lộ trình dở mở lại, MT chưa làm xếp tiếp từ tuần quay lại, giữ bậc vi phạm) · Lộ trình mới (từ tuần quay lại, reset bậc vi phạm). Lớp cũ đã kết thúc → chọn lớp
 * trong hộp (gợi ý lớp cùng chương trình, cùng chi nhánh). Lộ trình có Bước tiếp chờ chọn → cách đã chọn mở panel Bước tiếp. Lưu xong: Hoàn tác 10 s.
 */
export function useQuayLaiHoc(onDone: () => void): { mo: (em: Em) => Promise<void>; dangMo: number | null; panels: ReactNode } {
  const toast = useToast(), moVuaSinh = useViecVuaSinh();
  const [dangMo, setDangMo] = useState<number | null>(null);
  const [mo, setMo] = useState<{ em: Em; tt: ThongTin; buocTiep?: Cach } | null>(null);
  const xong = () => { setMo(null); lamMoi(); onDone(); };

  /* Rà 11/11 G4-20: chặn bằng ref (state `dangMo` cũ trong lần gọi thứ hai cùng lúc — StrictMode / re-mount gọi effect hai lần → GET hai lần). */
  const dangGoi = useRef<Promise<void> | null>(null);
  const batDau = (em: Em): Promise<void> => {
    if (dangGoi.current) return dangGoi.current;   // lần gọi thứ hai chờ đúng lần đầu (nơi gọi `.then` vẫn đúng lúc)
    if (dangMo) return Promise.resolve();
    dangGoi.current = goi(em).finally(() => { dangGoi.current = null; });
    return dangGoi.current;
  };
  const goi = async (em: Em) => {
    setDangMo(em.id);
    try {
      const tt = await api.get<ThongTin>(`/students/${em.id}/quay-lai`);
      if (!tt.duoc) { toast.push('error', dich(tt.lyDo || 'Chỉ người xử lý Lưu trữ (Head, GĐCN, Admin, Lead TVV, TVV, CX) làm được việc này.')); return; }   // N224: ngoài quyền → nói lý do, không mở hộp gửi ra 403
      setMo({ em, tt });
    } catch (e: any) { toast.push('error', e.message); } finally { setDangMo(null); }
  };
  /** Lưu xong ở hộp → đóng hộp, làm mới, Hoàn tác 10 s: quay lại ngay · lưu hẹn · Huỷ hẹn (⑩). `luc`: lần lưu hẹn (Hoàn tác chỉ đảo đúng lần đó). */
  const daLuu = (em: Em, chu: string, hoanTac: HoanTac, luc?: string, ds?: ViecSinh[], so?: number) => {
    xong();
    const hoan = async () => {
      try { await api.post(`/students/${em.id}/${HOAN_TAC[hoanTac][0]}`, { ...HOAN_TAC[hoanTac][1], ...(luc ? { luc } : {}) }); } catch (e: any) { toast.push('error', e.message); return false; }
      lamMoi(); onDone(); toast.push('ok', t('Đã hoàn tác'));
      return true;
    };
    if (!moVuaSinh(ds, { chu, so, hoan })) toast.hoanTac(chu, () => void hoan(), { key: `quay-lai:${em.id}` });
  };

  const panels = !mo ? null
    : mo.buocTiep && mo.tt.cycleId ? (
      <PanelBuocTiep cycleId={mo.tt.cycleId} hocVien={{ id: mo.em.id, ten: mo.em.ten }} lop={mo.em.lop ?? mo.tt.lopCu?.code ?? null} chonSan={mo.buocTiep}
        onClose={() => setMo(null)} onDone={() => { lamMoi(); onDone(); }} />
    ) : <HopQuayLai em={mo.em} tt={mo.tt} onClose={() => setMo(null)} onDaLuu={(...x) => daLuu(mo.em, ...x)} onBuocTiep={(c) => setMo({ ...mo, buocTiep: c })} />;
  return { mo: batDau, dangMo, panels };
}

/** ⋯ hồ sơ › Quay lại học: chạy đúng đường của nút ở Lưu trữ; đóng khi không còn hộp / panel nào mở. */
export function QuayLaiTuMenu({ em, onClose, onDone }: { em: Em; onClose: () => void; onDone: () => void }) {
  const q = useQuayLaiHoc(onDone);
  const [xong, setXong] = useState(false);
  useEffect(() => { void q.mo(em).then(() => setXong(true)); }, []);   // eslint-disable-line react-hooks/exhaustive-deps -- chạy một lần khi mở
  useEffect(() => { if (xong && !q.panels) onClose(); }, [xong, q.panels, onClose]);
  return <>{q.panels}</>;
}

/**
 * Hộp Quay lại học: Học tiếp / Lộ trình mới (cách không làm được tắt, lý do thành chữ) · Lớp · Tuần bắt đầu. Lỗi giữ lựa chọn + Thử lại.
 * N224 ⑩ (chủ SP 15/12 đêm): Lớp + Tuần LUÔN có — lớp mặc định = lớp cũ còn mở, không thì lớp gợi ý; lớp khác = Quay lại học + Chuyển lớp (nhóm xử lý).
 * Tuần mặc định = tuần này (làm ngay); tuần sau = HẸN — em ở Lưu trữ tới tuần đó, mở lại hộp để sửa / Huỷ hẹn.
 */
function HopQuayLai({ em, tt, onClose, onDaLuu, onBuocTiep }: { em: Em; tt: ThongTin; onClose: () => void; onDaLuu: (chu: string, hoanTac: HoanTac, luc?: string, viecSinh?: ViecSinh[], so?: number) => void; onBuocTiep: (c: Cach) => void }) {
  const h = tt.hen ?? null;
  const [cach, setCach] = useState<Cach>(h?.cach ?? (tt.hocTiep.duoc ? 'hoc_tiep' : 'lo_trinh_moi'));
  const lopCuMo = !tt.chonLop && tt.lopCu ? tt.lopCu : null;
  /* Rà #2939 ⑩-2: hẹn sang lớp khác — người không đổi được lớp chỉ xem (máy chủ 403); nhóm xử lý mà lớp đó không còn mở → ô trống, chọn lại (không âm thầm về lớp cũ). */
  const khoaHen = !!h?.lopMoiId && !tt.doiLop;
  const henMatLop = !!h?.lopMoiId && !!tt.doiLop && !tt.lop.some((l) => l.id === h.lopMoiId);
  const [lopId, setLopId] = useState<number | null>(henMatLop ? null : h?.lopMoiId ?? (tt.chonLop ? tt.goiYId : lopCuMo?.id ?? null));
  const { homNay } = useNgayNghiepVu();
  /* N394: null = tuần này (làm ngay) — hộp mở qua nửa đêm vẫn là làm ngay, không thành hẹn về hôm qua. */
  const [tuanHen, setTuanHen] = useState<string | null>(h?.tuan ?? null);
  const tuan = tuanHen ?? homNay;
  const setTuan = (w: string) => setTuanHen(w === homNay ? null : w);
  const ngay = tuan === homNay;
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  /** Lớp ĐẾN khi khác lớp cũ (null = về lớp cũ). */
  const lop = tt.lop.find((l) => l.id === lopId) ?? null;
  const thieuLop = (tt.chonLop || henMatLop) && !lopId;
  const tenLop = lop?.code ?? (khoaHen ? h?.lopMa ?? '' : thieuLop ? '' : tt.lopCu?.code ?? '');
  const goiY = tt.lop.find((l) => l.id === tt.goiYId);
  /* Lớp cũ còn mở lên đầu, rồi lớp gợi ý (cùng chương trình, cùng chi nhánh). */
  /* Đợt 61: tuần đã chọn tới tuần của quyết định chuyển lớp → HV vào lớp của quyết định, ô Lớp ghi lớp đó thay "Lớp cũ" (vẫn gửi như về lớp cũ: máy chủ thi hành quyết định). */
  const lenh = lopCuMo && tt.lenhCho && tuan >= tt.lenhCho.tuan ? tt.lenhCho : null;
  const ds = [...(lopCuMo ? [{ id: lopCuMo.id, ma: lenh?.lopMa ?? lopCuMo.code, phu: lenh ? t('Theo quyết định chuyển lớp') : t('Lớp cũ') }] : []),
    ...[...(goiY ? [goiY] : []), ...tt.lop.filter((l) => l.id !== tt.goiYId)].filter((l) => l.id !== lenh?.lopId).map((l) => ({ id: l.id, ma: l.code, phu: phuLop(l) }))];
  /* N224 ⑦ (bấm nhầm): lớp thường → lớp FT mà em chưa có Target → hỏi Target ngay trong hộp (như Chuyển lớp); có sẵn thì máy chủ dùng Target đó. */
  const [mucTieu, setMucTieu] = useState(h?.mucTieu != null ? String(h.mucTieu) : '');
  const hoiTarget = !!lop && canHoiTarget(!!tt.nguonFt, lop.ft, lop.targetSan ?? null);
  const coKck = tt.datKck !== false;
  const oTarget = hoiTarget ? docOTarget(mucTieu, coKck) : null;
  const [daBam, setDaBam] = useState(false);
  /* N224 ⑧ (chủ SP 15/12): như Học tiếp ở Bước tiếp — Thi tiếp (ngày / tháng, trống = giữ lịch) + Kỹ năng học; Lộ trình mới thêm Lộ trình LT1 · LT2 · RF · Khác (+ Tên).
     Lộ trình + môn chỉ khi lộ trình FT (Học tiếp: lộ trình dở; Lộ trình mới: lớp đích). */
  const [thi, setThi] = useState(h?.thiTiep ?? '');
  const [mon, setMon] = useState<string[] | null | undefined>(h?.monDangKy);
  const [route, setRoute] = useState(h?.route ?? tt.loTrinhCuoi?.routeGoiY ?? 'LT1');
  const [ten, setTen] = useState(h?.routeTen ?? '');
  const moi = cach === 'lo_trinh_moi';
  const ft = moi ? (lop ? lop.ft : !tt.chonLop && !!tt.nguonFt) : tt.loTrinhCuoi?.route != null;
  const khac = moi && ft && route === ROUTE_KHAC;
  const loiTen = khac && !ten.trim() ? t('Ghi tên lộ trình "Khác".') : null;
  const loiMon = ft && mon?.length === 0 ? t('Chọn ít nhất một môn.') : null;
  /** Đợt 13 (N367): Học tiếp không giao việc → không hộp. N543: hẹn tuần sau cũng giao ngay lúc lưu, hạn theo tuần đó. */
  const viec = ((moi && tt.viecMoi?.[(!ngay && !lop && lenh?.lopId) || (lopId ?? tt.lopCu?.id ?? 0)]) || []).map((v) => ({ ...v, han: hanNhanTin(v.vai, tuan, homNay) }));
  /** Sửa ô khác của hẹn đang có: việc đã giao đổi theo, giữ câu trả lời cũ. */
  const giuGiao = !!h && !ngay && h.cach === cach && (h.lopMoiId ?? null) === (lop?.id ?? null);
  const hop = useHopGiaoViec();
  /** `giao` chỉ có khi lưu từ hộp báo giao việc: false = "Chỉ lưu". */
  const luu = async (giao?: boolean) => {
    if (busy || thieuLop || khoaHen || !tuan) return;
    if (tt.cycleId) { onBuocTiep(cach); return; }
    if (oTarget?.loi) { setDaBam(true); document.getElementById('o-target-quay-lai')?.focus(); return; }
    if (loiTen || loiMon) { setDaBam(true); if (loiTen) document.getElementById('o-ten-lo-trinh-quay-lai')?.focus(); return; }
    if (viec.length && giao === undefined && !giuGiao) {
      hop.mo({ tieuDe: t('Quay lại học và giao {n} việc', { n: viec.length }), viec, chi: t('Chỉ lưu'), chinh: t('Lưu và giao việc'), luu });
      return;
    }
    setBusy(true); setLoi(null);
    try {
      const kq = await api.post<{ luc?: string; viecSinh?: ViecSinh[] }>(`/students/${em.id}/quay-lai`, {
        cach, tuan, ...(lop ? { lopMoiId: lop.id } : {}), ...(oTarget?.giaTri !== undefined ? { mucTieu: oTarget.giaTri } : {}),
        ...(thi ? { thiTiep: thi } : {}), ...(ft && mon !== undefined ? { monDangKy: mon } : {}), ...(moi && ft ? { route, ...(khac ? { routeTen: ten.trim() } : {}) } : {}),
        ...(giao === false || (giao === undefined && giuGiao && h.taoViec === false) ? { taoViec: false } : {}),
      });
      if (ngay) onDaLuu(kemGiao(t('{ten} quay lại học ở {lop} · {cach}', { ten: em.ten, lop: theoLenh ?? tenLop, cach: t(NHAN_CACH[cach]) }), giao ? viec.length : 0), 'quay-lai', undefined, kq?.viecSinh, giao ? viec.length : 0);
      else onDaLuu(kemGiao(t('Đã hẹn {ten} quay lại {lop} từ {tuan}', { ten: em.ten, lop: theoLenh ?? tenLop, tuan: tuanLich(tuan, homNay) }), giao ? viec.length : 0), 'hen', kq?.luc, kq?.viecSinh, giao ? viec.length : 0);
    } catch (e: any) { if (giao !== undefined) { setBusy(false); throw e; } setLoi(e?.message ?? t('Mất kết nối')); setBusy(false); }
  };
  /* ⑩: Huỷ hẹn — một bấm + Hoàn tác (khôi phục đúng hẹn). */
  const huyHen = async () => {
    if (busy) return;
    setBusy(true); setLoi(null);
    try {
      await api.post(`/students/${em.id}/hen-quay-lai`, { lam: 'huy' });
      onDaLuu(t('Đã huỷ hẹn quay lại học · {ten}', { ten: em.ten }), 'huy-hen');
    } catch (e: any) { setLoi(e?.message ?? t('Mất kết nối')); setBusy(false); }
  };
  /* N224 ⑨ (chủ SP 15/12 đêm "quá nhiều text"): MỘT dòng kết quả thay khối "Khi lưu, web sẽ" — chỗ học + khác biệt của cách đã chọn (chủ SP 15/12: Học tiếp
     đẩy tiếp MT còn lại, giữ vi phạm; Lộ trình mới reset). Chưa chọn lớp → chưa nói. */
  const khi = ngay ? t('tuần này') : t('từ {tuan}', { tuan: tuanLich(tuan, homNay) });
  const theoLenh = !lop && !thieuLop && tt.lenhCho && tuan >= tt.lenhCho.tuan ? tt.lenhCho.lopMa : null;
  const ketQua = tt.cycleId || !tenLop ? null : theoLenh ? t('Vào {lop} {khi} · theo quyết định chuyển lớp', { lop: theoLenh, khi }) : cach === 'hoc_tiep'
    ? t('Vào lại {lop} {khi} · đẩy tiếp MT · giữ bậc vi phạm', { lop: tenLop, khi })
    : t('Vào lại {lop} {khi} · bậc vi phạm về 0', { lop: tenLop, khi });
  const nghi = !moi && tt.nghiTu ? tuanNghi(tt.nghiTu, tuan) : 0;
  return (<>
    <Modal open onClose={busy || hop.hop ? () => {} : onClose} width="max-w-md"
      title={<span className="flex flex-col"><span>{t('Quay lại học · {ten}', { ten: em.ten })}</span>
        {tt.lopCu && <span className="text-xs font-normal text-slate-400">{tt.lopCu.daKetThuc ? t('{lop} đã kết thúc', { lop: tt.lopCu.code }) : tt.lopCu.code}</span>}</span>}
      footer={(
        <>
          {busy ? <span className="mr-auto text-[13px] font-semibold text-[color:var(--accent)]" role="status">{t('Đang lưu…')}</span>
            : h && <button type="button" className="btn mr-auto min-h-[44px] sm:min-h-0" onClick={() => void huyHen()} disabled={khoaHen}>{t('Huỷ hẹn')}</button>}
          <button type="button" className="btn min-h-[44px] sm:min-h-0" onClick={onClose} disabled={busy}>{t('Đóng')}</button>
          <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={() => void luu()} disabled={busy || thieuLop || khoaHen || !tuan}>
            {tt.cycleId ? t('Tiếp ›') : loi ? t('Thử lại') : ngay ? t('Quay lại học') : h ? t('Lưu hẹn') : t('Hẹn quay lại')}
          </button>
        </>
      )}>
      {/* N224 ⑨ · ⑩: mỗi trường một nhãn (`Truong`), một cột, cách đều 16 px — Cách → Lớp / Target → Tuần bắt đầu → Lộ trình → Thi tiếp → Kỹ năng học; dòng kết quả tách bằng vạch. */}
      <div className="space-y-4">
        {h && <p className="m-0 text-sm font-semibold text-slate-100">{t('Đã hẹn quay lại {lop} từ {tuan}', { lop: (h.lopMoiId ? h.lopMa : tt.lenhCho && h.tuan >= tt.lenhCho.tuan ? tt.lenhCho.lopMa : tt.lopCu?.code) ?? '', tuan: tuanLich(h.tuan, homNay) })}</p>}
        {khoaHen && <p className="m-0 text-xs text-slate-400">{t('Chỉ quản lý, TVV, CX hoặc Admin cho HV quay lại học ở lớp khác.')}</p>}
        <Truong nhan={t('Cách quay lại')} as="div">
          <div role="radiogroup" aria-label={t('Cách quay lại')} className="grid grid-cols-2 gap-2">
            {(['hoc_tiep', 'lo_trinh_moi'] as const).map((k) => {
              const c = k === 'hoc_tiep' ? tt.hocTiep : tt.loTrinhMoi;
              return <NutChon key={k} chon={cach === k} disabled={!c.duoc || busy} title={c.lyDo ? dich(c.lyDo) : undefined} onClick={() => setCach(k)}>{t(NHAN_CACH[k])}</NutChon>;
            })}
          </div>
          {/* Cách bị tắt: lý do hiện thành chữ (màn 375 không rê chuột được). */}
          {[tt.hocTiep, tt.loTrinhMoi].filter((c) => c.lyDo).map((c) => <p key={c.lyDo} className="m-0 mt-1.5 text-xs text-slate-400">{dich(c.lyDo!)}</p>)}
        </Truong>
        {!tt.cycleId && (
          <Truong nhan={t('Lớp')} as="div" loi={henMatLop && !lopId ? t('Lớp {lop} đã hẹn không còn nhận HV — chọn lại lớp.', { lop: h?.lopMa ?? '' }) : undefined}>
            {ds.length > 1 || tt.chonLop ? <ChonLop ds={ds} value={lopId} onChange={setLopId} ariaLabel={t('Lớp')} />
              : <p className="m-0 text-sm font-semibold text-slate-100">{theoLenh ?? tenLop}</p>}
          </Truong>
        )}
        {hoiTarget && (
          <Truong nhan="Target" as="div" batBuoc loi={daBam && oTarget?.loi ? dich(oTarget.loi) : undefined}>
            <OTarget value={mucTieu} onChange={setMucTieu} ariaLabel="Target" coKck={coKck} disabled={busy} oProps={{ id: 'o-target-quay-lai', 'aria-invalid': daBam && !!oTarget?.loi }} />
          </Truong>
        )}
        {!tt.cycleId && (
          <Truong nhan={t('Tuần bắt đầu LT')} as="div">
            <OTuanBatDau tuanChon={tuanChonDuoc(homNay)} tuan={tuan} setTuan={setTuan} homNay={homNay} oProps={{}} />
          </Truong>
        )}
        {!tt.cycleId && moi && ft && (
          <Truong nhan={t('Lộ trình')} as="div">
            <div role="radiogroup" aria-label={t('Lộ trình')} className="flex flex-wrap gap-1.5">
              {ROUTE_LO_TRINH_MOI.map((k) => <NutChon key={k} chon={route === k} disabled={busy} className="max-sm:flex-1" onClick={() => setRoute(k)}>{k === ROUTE_KHAC ? ROUTE_NAME.KHAC : k}</NutChon>)}
            </div>
          </Truong>
        )}
        {!tt.cycleId && khac && (
          <Truong nhan={t('Tên lộ trình')} batBuoc loi={daBam ? loiTen : null}>
            <input id="o-ten-lo-trinh-quay-lai" className="field w-full" maxLength={TEN_LO_TRINH_TOI_DA} autoComplete="off" value={ten} disabled={busy} aria-invalid={daBam && !!loiTen}
              placeholder={t('Ví dụ: Speaking 1-1')} onChange={(e) => setTen(e.target.value)} />
          </Truong>
        )}
        {!tt.cycleId && (
          <Truong nhan={t('Thi tiếp')} tuyChon as="div"><OThiTiep ngan value={thi} onChange={setThi} disabled={busy} /></Truong>
        )}
        {!tt.cycleId && ft && (
          <Truong nhan={t('Kỹ năng học')} tuyChon as="div" loi={loiMon}>
            <NutMon ariaLabel={t('Kỹ năng học')} value={mon !== undefined ? mon : tt.loTrinhCuoi?.route != null ? tt.loTrinhCuoi.mon : null} disabled={busy} onChange={setMon} />
          </Truong>
        )}
        {tt.cycleId && <p className="m-0 text-sm text-slate-300">{t('Lộ trình cũ đã có kết quả thi thật — làm tiếp ở Bước tiếp.')}</p>}
        {ketQua && (
          <div className="space-y-1 border-t border-[color:var(--line)] pt-3 text-sm">
            <p className="m-0 text-slate-200">{ketQua}</p>
            {nghi >= TUAN_NHAC_MT && <p className="m-0 text-slate-200">{t('Nghỉ {n} tuần, xem có cần MT thêm', { n: nghi })}</p>}
            {!ngay && <p className="m-0 text-slate-400">{t('Tới tuần đó HV vẫn ở Lưu trữ · sửa hoặc huỷ hẹn ở đây')}</p>}
          </div>
        )}
        {loi && (
          <p role="alert" className="m-0 flex gap-2 rounded-lg border border-late/50 bg-late/10 px-3 py-2 text-sm text-slate-100">
            <span aria-hidden className="text-late">⚠</span><span><b className="text-late">{t('Không lưu được')}.</b> {loi}</span>
          </p>
        )}
      </div>
    </Modal>
    {hop.hop}
  </>);
}
