import { useEffect, useRef, useState, type ReactNode } from 'react';
import { api, invalidate } from '../../lib/api.ts';
import { Modal } from '../../ui/Drawer.tsx';
import { Truong } from '../../ui/KhungPanel.tsx';
import { ChonLop } from '../../ui/ChonLop.tsx';
import { NutChon } from '../../ui/ui.tsx';
import { NutMon } from '../../ui/NutMon.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { dich, t } from '@shared/i18n/index.ts';
import { PanelBuocTiep } from './PanelBuocTiep.tsx';
import { OTarget } from './OTarget.tsx';
import { OThiTiep } from './PanelLoTrinhMoi.tsx';
import { ROUTE_KHAC, ROUTE_LO_TRINH_MOI, ROUTE_NAME, canHoiTarget, docOTarget, type MucTieuLenh } from '@shared/domain/index.ts';

type LopDich = { id: number; code: string; ft: boolean; route: string | null; tenChuongTrinh: string | null; branchCode: string; siSo?: number;
  /** N224 ⑦: lớp FT khi em từ lớp thường — Target sẵn có (null → hỏi ô Target). */ targetSan?: MucTieuLenh | null };
type Cach = 'hoc_tiep' | 'lo_trinh_moi';
type ThongTin = {
  lopCu: { id: number; code: string; daKetThuc: boolean } | null;
  /** Lộ trình có Bước tiếp chờ chọn → cả hai cách làm ở panel Bước tiếp. */ cycleId: number | null;
  /** Lớp cũ đã kết thúc (hoặc chưa có) → chọn lớp. */ chonLop: boolean; lop: LopDich[]; goiYId: number | null;
  /** Em Tạm dừng: Học tiếp sang lớp khác = Quay lại học + Chuyển lớp — chưa có Hoàn tác. */ tamDung: boolean;
  /** N224 ⑦: lớp cũ là FT — chọn lớp FT không cần Target. */ nguonFt?: boolean;
  /** N224 ⑧: lộ trình gần nhất — mặc định Kỹ năng học (môn) + Lộ trình (gợi ý như Bước tiếp). `route` null = lớp thường. */
  loTrinhCuoi?: { route: string | null; mon: string[] | null; routeGoiY: string };
  /** N224 ⑥: từng cách làm được không (cùng cổng POST) + lý do khi không. */
  hocTiep: { duoc: boolean; lyDo: string | null }; loTrinhMoi: { duoc: boolean; lyDo: string | null };
  duoc: boolean; lyDo: string | null;
};
type Em = { id: number; ten: string; lop?: string | null };

const LAM_MOI = ['/students', '/classes', '/hoc-vien-lop', '/cases', '/my-work', '/tong-quan', '/cycles'];
const lamMoi = () => LAM_MOI.forEach((k) => invalidate(k));
const phuLop = (l: LopDich) => [l.ft ? `FT ${l.route ?? ''}`.trim() : l.tenChuongTrinh, l.branchCode, l.siSo != null ? t('{n} HV', { n: l.siSo }) : null].filter(Boolean).join(' · ');
const NHAN_CACH = { hoc_tiep: 'Học tiếp', lo_trinh_moi: 'Lộ trình mới' } as const satisfies Record<Cach, string>;

/**
 * QUAY LẠI HỌC (P7 SV-LO-TRINH, N11 · N224 ⑥ chủ SP 15/12): MỘT nút, MỘT hộp cho em Tạm dừng lẫn em Kết thúc học, ở trang Lưu trữ, hồ sơ và ⋯ — đúng HAI cách:
 * Học tiếp (lộ trình dở mở lại, MT chưa làm xếp tiếp từ tuần quay lại, giữ bậc vi phạm) · Lộ trình mới (từ tuần quay lại, reset bậc vi phạm). Lớp cũ đã kết thúc → chọn lớp
 * trong hộp (gợi ý lớp cùng chương trình, cùng chi nhánh). Lộ trình có Bước tiếp chờ chọn → cách đã chọn mở panel Bước tiếp. Lưu xong: Hoàn tác 10 s.
 */
export function useQuayLaiHoc(onDone: () => void): { mo: (em: Em) => Promise<void>; dangMo: number | null; panels: ReactNode } {
  const toast = useToast();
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
  /** Lưu xong ở hộp → đóng hộp, làm mới, Hoàn tác 10 s (một đường máy chủ cho mọi cách; trừ Quay lại học + Chuyển lớp — `coHoanTac` false). */
  const daLuu = (em: Em, chu: string, coHoanTac: boolean) => {
    xong();
    if (!coHoanTac) { toast.push('ok', chu); return; }
    toast.hoanTac(chu, async () => {
      try { await api.post(`/students/${em.id}/hoan-tac-quay-lai`, {}); } catch (e: any) { toast.push('error', e.message); return; }
      lamMoi(); onDone(); toast.push('ok', t('Đã hoàn tác'));
    }, { key: `quay-lai:${em.id}` });
  };

  const panels = !mo ? null
    : mo.buocTiep && mo.tt.cycleId ? (
      <PanelBuocTiep cycleId={mo.tt.cycleId} hocVien={{ id: mo.em.id, ten: mo.em.ten }} lop={mo.em.lop ?? mo.tt.lopCu?.code ?? null} chonSan={mo.buocTiep}
        onClose={() => setMo(null)} onDone={() => { lamMoi(); onDone(); }} />
    ) : <HopQuayLai em={mo.em} tt={mo.tt} onClose={() => setMo(null)} onDaLuu={(chu, coHoanTac) => daLuu(mo.em, chu, coHoanTac)} onBuocTiep={(c) => setMo({ ...mo, buocTiep: c })} />;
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

/** Hộp Quay lại học: Học tiếp / Lộ trình mới (cách không làm được tắt, rê chuột thấy lý do) + chọn lớp khi lớp cũ đã kết thúc. Lỗi giữ lựa chọn + Thử lại. */
function HopQuayLai({ em, tt, onClose, onDaLuu, onBuocTiep }: { em: Em; tt: ThongTin; onClose: () => void; onDaLuu: (chu: string, coHoanTac: boolean) => void; onBuocTiep: (c: Cach) => void }) {
  const [cach, setCach] = useState<Cach>(tt.hocTiep.duoc ? 'hoc_tiep' : 'lo_trinh_moi');
  const [lopId, setLopId] = useState<number | null>(tt.goiYId);
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const lop = tt.chonLop ? tt.lop.find((l) => l.id === lopId) ?? null : null;
  const tenLop = lop?.code ?? tt.lopCu?.code ?? '';
  const goiY = tt.lop.find((l) => l.id === tt.goiYId);
  /* Lớp gợi ý (cùng chương trình, cùng chi nhánh) lên đầu danh sách. */
  const ds = [...(goiY ? [goiY] : []), ...tt.lop.filter((l) => l.id !== tt.goiYId)].map((l) => ({ id: l.id, ma: l.code, phu: phuLop(l) }));
  /* N224 ⑦ (bấm nhầm): lớp thường → lớp FT mà em chưa có Target → hỏi Target ngay trong hộp (như Chuyển lớp); có sẵn thì máy chủ dùng Target đó. */
  const [mucTieu, setMucTieu] = useState('');
  const hoiTarget = !!lop && canHoiTarget(!!tt.nguonFt, lop.ft, lop.targetSan ?? null);
  const oTarget = hoiTarget ? docOTarget(mucTieu) : null;
  const [daBam, setDaBam] = useState(false);
  const thieuLop = tt.chonLop && !lopId;
  /* N224 ⑧ (chủ SP 15/12): như Học tiếp ở Bước tiếp — Thi tiếp (ngày / tháng, trống = giữ lịch) + Kỹ năng học; Lộ trình mới thêm Lộ trình LT1 · LT2 · RF · Khác (+ Tên).
     Lộ trình + môn chỉ khi lộ trình FT (Học tiếp: lộ trình dở; Lộ trình mới: lớp đích). */
  const [thi, setThi] = useState('');
  const [mon, setMon] = useState<string[] | null | undefined>(undefined);
  const [route, setRoute] = useState(tt.loTrinhCuoi?.routeGoiY ?? 'LT1');
  const [ten, setTen] = useState('');
  const moi = cach === 'lo_trinh_moi';
  const ft = moi ? (tt.chonLop ? !!lop?.ft : !!tt.nguonFt) : tt.loTrinhCuoi?.route != null;
  const khac = moi && ft && route === ROUTE_KHAC;
  const loiTen = khac && !ten.trim() ? t('Ghi tên lộ trình "Khác".') : null;
  const loiMon = ft && mon?.length === 0 ? t('Chọn ít nhất một môn.') : null;
  /* Em Tạm dừng · lớp cũ đã kết thúc · Học tiếp = Quay lại học + Chuyển lớp: máy chủ chưa đảo được → không Hoàn tác, nói đường lui thật ngay trong hộp. */
  const khongHoanTac = tt.chonLop && cach === 'hoc_tiep';   // em TD và em KT như nhau (rà #2939 ④)
  const luu = async () => {
    if (busy || thieuLop) return;
    if (tt.cycleId) { onBuocTiep(cach); return; }
    if (oTarget?.loi) { setDaBam(true); document.getElementById('o-target-quay-lai')?.focus(); return; }
    if (loiTen || loiMon) { setDaBam(true); if (loiTen) document.getElementById('o-ten-lo-trinh-quay-lai')?.focus(); return; }
    setBusy(true); setLoi(null);
    try {
      await api.post(`/students/${em.id}/quay-lai`, {
        cach, ...(tt.chonLop ? { lopMoiId: lopId } : {}), ...(oTarget?.giaTri !== undefined ? { mucTieu: oTarget.giaTri } : {}),
        ...(thi ? { thiTiep: thi } : {}), ...(ft && mon !== undefined ? { monDangKy: mon } : {}), ...(moi && ft ? { route, ...(khac ? { routeTen: ten.trim() } : {}) } : {}),
      });
      onDaLuu(t('{ten} quay lại học ở {lop} · {cach}', { ten: em.ten, lop: tenLop, cach: t(NHAN_CACH[cach]) }), !khongHoanTac);
    } catch (e: any) { setLoi(e?.message ?? t('Mất kết nối')); setBusy(false); }
  };
  /* N224 ⑨ (chủ SP 15/12 đêm "quá nhiều text"): MỘT dòng kết quả thay khối "Khi lưu, web sẽ" — chỗ học + khác biệt của cách đã chọn (chủ SP 15/12: Học tiếp
     đẩy tiếp MT còn lại, giữ vi phạm; Lộ trình mới reset). Chưa chọn lớp → chưa nói. */
  const ketQua = tt.cycleId || !tenLop ? null : cach === 'hoc_tiep'
    ? t('Vào lại {lop} tuần này · đẩy tiếp MT · giữ bậc vi phạm', { lop: tenLop })
    : t('Vào lại {lop} tuần này · bậc vi phạm về 0', { lop: tenLop });
  return (
    <Modal open onClose={busy ? () => {} : onClose} width="max-w-md"
      title={<span className="flex flex-col"><span>{t('Quay lại học · {ten}', { ten: em.ten })}</span>
        {tt.lopCu && <span className="text-xs font-normal text-slate-400">{tt.lopCu.daKetThuc ? t('{lop} đã kết thúc', { lop: tt.lopCu.code }) : tt.lopCu.code}</span>}</span>}
      footer={(
        <>
          {busy && <span className="mr-auto text-[13px] font-semibold text-[color:var(--accent)]" role="status">{t('Đang lưu…')}</span>}
          <button type="button" className="btn min-h-[44px] sm:min-h-0" onClick={onClose} disabled={busy}>{t('Đóng')}</button>
          <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={() => void luu()} disabled={busy || thieuLop}>
            {tt.cycleId ? t('Tiếp ›') : loi ? t('Thử lại') : t('Quay lại học')}
          </button>
        </>
      )}>
      {/* N224 ⑨: mỗi trường một nhãn (`Truong`), một cột, cách đều 16 px — Cách → Lớp / Target → Lộ trình → Thi tiếp → Kỹ năng học; dòng kết quả tách bằng vạch. */}
      <div className="space-y-4">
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
        {tt.chonLop && (
          <Truong nhan={t('Lớp')} as="div">
            <ChonLop ds={ds} value={lopId} onChange={setLopId} ariaLabel={t('Lớp')} />
          </Truong>
        )}
        {hoiTarget && (
          <Truong nhan="Target" as="div" batBuoc loi={daBam && oTarget?.loi ? dich(oTarget.loi) : undefined}>
            <OTarget value={mucTieu} onChange={setMucTieu} ariaLabel="Target" disabled={busy} oProps={{ id: 'o-target-quay-lai', 'aria-invalid': daBam && !!oTarget?.loi }} />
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
            <input id="o-ten-lo-trinh-quay-lai" className="field w-full" maxLength={80} autoComplete="off" value={ten} disabled={busy} aria-invalid={daBam && !!loiTen}
              placeholder={t('Ví dụ: Luyện Speaking 1–1')} onChange={(e) => setTen(e.target.value)} />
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
        {(ketQua || khongHoanTac) && (
          <div className="space-y-1 border-t border-[color:var(--line)] pt-3 text-sm">
            {ketQua && <p className="m-0 text-slate-200">{ketQua}</p>}
            {khongHoanTac && <p className="m-0 text-soon">{t('Không có Hoàn tác tự động — nhầm thì Chuyển lớp hoặc Tạm dừng lại ở hồ sơ HV')}</p>}
          </div>
        )}
        {loi && (
          <p role="alert" className="m-0 flex gap-2 rounded-lg border border-late/50 bg-late/10 px-3 py-2 text-sm text-slate-100">
            <span aria-hidden className="text-late">⚠</span><span><b className="text-late">{t('Không lưu được')}.</b> {loi}</span>
          </p>
        )}
      </div>
    </Modal>
  );
}
