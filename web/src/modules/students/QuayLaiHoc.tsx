import { useEffect, useRef, useState, type ReactNode } from 'react';
import { api, invalidate } from '../../lib/api.ts';
import { Modal } from '../../ui/Drawer.tsx';
import { Truong } from '../../ui/KhungPanel.tsx';
import { ChonLop } from '../../ui/ChonLop.tsx';
import { NutChon } from '../../ui/ui.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { dich, t } from '@shared/i18n/index.ts';
import { PanelBuocTiep } from './PanelBuocTiep.tsx';
import { KhoiKhiLuu } from './HopTamDungKetThuc.tsx';
import { OTarget } from './OTarget.tsx';
import { canHoiTarget, docOTarget, type MucTieuLenh } from '@shared/domain/index.ts';

type LopDich = { id: number; code: string; ft: boolean; route: string | null; tenChuongTrinh: string | null; branchCode: string; siSo?: number;
  /** N224 ⑦: lớp FT khi em từ lớp thường — Target sẵn có (null → hỏi ô Target). */ targetSan?: MucTieuLenh | null };
type Cach = 'hoc_tiep' | 'lo_trinh_moi';
type ThongTin = {
  lopCu: { id: number; code: string; daKetThuc: boolean } | null;
  /** Lộ trình có Bước tiếp chờ chọn → cả hai cách làm ở panel Bước tiếp. */ cycleId: number | null;
  /** Lớp cũ đã kết thúc (hoặc chưa có) → chọn lớp. */ chonLop: boolean; lop: LopDich[]; goiYId: number | null;
  /** Em Tạm dừng: Học tiếp sang lớp khác = Quay lại học + Chuyển lớp — chưa có Hoàn tác. */ tamDung: boolean;
  /** N224 ⑦: lớp cũ là FT — chọn lớp FT không cần Target. */ nguonFt?: boolean;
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
  /* Em Tạm dừng · lớp cũ đã kết thúc · Học tiếp = Quay lại học + Chuyển lớp: máy chủ chưa đảo được → không Hoàn tác, nói đường lui thật ngay trong hộp. */
  const khongHoanTac = tt.chonLop && cach === 'hoc_tiep';   // em TD và em KT như nhau (rà #2939 ④)
  const luu = async () => {
    if (busy || thieuLop) return;
    if (tt.cycleId) { onBuocTiep(cach); return; }
    if (oTarget?.loi) { setDaBam(true); document.getElementById('o-target-quay-lai')?.focus(); return; }
    setBusy(true); setLoi(null);
    try {
      await api.post(`/students/${em.id}/quay-lai`, { cach, ...(tt.chonLop ? { lopMoiId: lopId } : {}), ...(oTarget?.giaTri !== undefined ? { mucTieu: oTarget.giaTri } : {}) });
      onDaLuu(t('{ten} quay lại học ở {lop} · {cach}', { ten: em.ten, lop: tenLop, cach: t(NHAN_CACH[cach]) }), !khongHoanTac);
    } catch (e: any) { setLoi(e?.message ?? t('Mất kết nối')); setBusy(false); }
  };
  const khiLuu = tt.cycleId ? [] : [
    tenLop ? t('Bỏ lưu trữ · HV đang học ở {lop}', { lop: tenLop }) : '',
    ...(tt.chonLop && lop ? [t('Chuyển lớp theo luật Chuyển lớp')] : []),
    cach === 'hoc_tiep' ? t('Lộ trình dở chạy tiếp · MT chưa làm xếp tiếp từ tuần này · giữ bậc vi phạm') : t('Lộ trình mới từ tuần này · reset bậc vi phạm'),
    t('Case chạy hạn lại'),
    ...(khongHoanTac ? [t('Không có Hoàn tác tự động — nhầm thì Chuyển lớp hoặc Tạm dừng lại ở hồ sơ HV')] : []),
  ].filter(Boolean);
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
      <div className="space-y-3">
        <div role="radiogroup" aria-label={t('Cách quay lại')} className="grid grid-cols-2 gap-2">
          {(['hoc_tiep', 'lo_trinh_moi'] as const).map((k) => {
            const c = k === 'hoc_tiep' ? tt.hocTiep : tt.loTrinhMoi;
            return <NutChon key={k} chon={cach === k} disabled={!c.duoc || busy} title={c.lyDo ? dich(c.lyDo) : undefined} onClick={() => setCach(k)}>{t(NHAN_CACH[k])}</NutChon>;
          })}
        </div>
        {/* Cách bị tắt: lý do hiện thành chữ (màn 375 không rê chuột được). */}
        {[tt.hocTiep, tt.loTrinhMoi].filter((c) => c.lyDo).map((c) => <p key={c.lyDo} className="m-0 text-xs text-slate-400">{dich(c.lyDo!)}</p>)}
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
        {tt.cycleId && <p className="m-0 text-sm text-slate-300">{t('Lộ trình cũ đã có kết quả thi thật — làm tiếp ở Bước tiếp.')}</p>}
        <KhoiKhiLuu dong={khiLuu} vang={khongHoanTac} />
        {loi && (
          <p role="alert" className="m-0 flex gap-2 rounded-lg border border-late/50 bg-late/10 px-3 py-2 text-sm text-slate-100">
            <span aria-hidden className="text-late">⚠</span><span><b className="text-late">{t('Không lưu được')}.</b> {loi}</span>
          </p>
        )}
      </div>
    </Modal>
  );
}
