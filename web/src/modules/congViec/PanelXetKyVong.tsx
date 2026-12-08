import { useState } from 'react';
import { api, invalidate } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { KhungPanel } from '../../ui/KhungPanel.tsx';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { useLoiForm } from '../../ui/loiForm.tsx';
import { useSession } from '../../lib/session.tsx';
import { fmtBand } from '../../lib/format.ts';
import { REGULAR_SKILLS, mocThuong, tutorHvMacDinh, skillShort as tenNgan, type RegularSkill } from '@shared/domain/index.ts';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { t } from '@shared/i18n/index.ts';
import { NutKhanDong } from '../../ui/NutKhanDong.tsx';

type Em = {
  id: number; ten: string; lopFtId: number | null; lopFt: string | null; daChuyen: boolean; moTay: boolean;
  mt0: (Record<RegularSkill, number | null> & { overall: number | null }) | null;
  goiY: { overall: number | null; dat: boolean; monTruot: RegularSkill[] } | null;
  ketLuan: { dat: boolean; nguyenNhan: 'trung_tam' | 'hoc_sinh' | null; mon: string[]; ghiChu: string | null; tutor?: number | null; /** máy suy từ MT0, chưa ai lưu */ tuDong?: true } | null;
};
type Panel = { lop: { id: number; code: string; ct: string }; nguong: number; em: Em[]; lopFt: string[] };
/** `buoi`: N163 — số buổi Tutor / kỹ năng khi Học viên (chữ đang gõ; 0…mốc Trung tâm). */
type Chon = { dat: boolean | null; nn: 'trung_tam' | 'hoc_sinh' | null; lyDo: string; buoi: string };
const NHAN: Record<RegularSkill, string> = { listening: 'L', reading: 'R', writing: 'W', speaking: 'S' };

/**
 * CV-5a (N107, mockup v30 d27a): "Xét kỳ vọng sau lên FT" mở TẠI CHỖ ở Công việc (trước: chuyển sang Cuối khoá / Kết quả đầu ra của lớp). Đọc / lưu bằng đường sẵn có
 * theo lớp BE/ELE nguồn (`GET` / `PUT /classes/:id/ky-vong` — một lần lưu cả lớp, một tx); dòng việc mang `lopNguon`. Máy điền sẵn Đạt / Không đạt từ MT0 (`goiY`);
 * Không đạt → Nguyên nhân Trung tâm (máy tạo Case + PA Tutor từng kỹ năng trượt — nút ghi số Case) / Học viên (ghi phương án; N163: số buổi Tutor 0…mốc, mặc định 5 (`tutorHvMacDinh`), > 0 thì
 * cũng Case + PA Tutor đúng số buổi đó). HV thiếu điểm: "Chờ MT0"; MT0 đã đạt
 * mốc thì "Không đạt" tắt (máy chủ chặn — KHONG_DAT_KHI_DAT). Chỉ HV của dòng việc (lớp FT đích) khi lớp nguồn có HV đi nhiều lớp.
 */
export function PanelXetKyVong({ it, onDong, onDaLam, onTiep }: { it: WorkItem; onDong: () => void; onDaLam: () => void; onTiep?: (() => void) | null }) {
  const nguon = it.lopNguon?.[0] ?? null;
  const { data, error, reload } = useApi<Panel>(nguon ? `/classes/${nguon}/ky-vong` : null, [nguon]);
  const toast = useToast();
  const lf = useLoiForm();
  const toi = useSession().session?.user?.fullName ?? null;
  const [chon, setChon] = useState<Record<number, Chon>>({});
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const tutor = mocThuong().khongDatKyVong.tutor;
  const emIds = new Set(it.emIds ?? []);
  /* Dòng việc theo lớp FT đích: chỉ HV đi lớp đó (hoặc còn chờ chuyển ở lớp nguồn). */
  const ds = (data?.em ?? []).filter((e) => emIds.has(e.id) || (it.classId !== null && e.lopFtId === it.classId) || it.classId === data?.lop.id);
  const coMt0 = (e: Em) => !!e.mt0 || e.moTay;
  const cua = (e: Em): Chon => chon[e.id] ?? {
    dat: e.ketLuan ? e.ketLuan.dat : e.goiY ? e.goiY.dat : null,
    nn: e.ketLuan?.nguyenNhan ?? (e.goiY && !e.goiY.dat ? 'trung_tam' : null), lyDo: e.ketLuan?.ghiChu ?? '', buoi: String(e.ketLuan?.nguyenNhan === 'hoc_sinh' ? e.ketLuan.tutor ?? 0 : tutorHvMacDinh()),
  };
  /** Số buổi Tutor hợp lệ (số nguyên 0…mốc) hoặc null khi đang gõ sai. */
  const buoiSo = (c: Chon): number | null => (/^\d{1,2}$/.test(c.buoi.trim()) && Number(c.buoi) <= tutor ? Number(c.buoi) : null);
  /** Kết luận này có Case + PA Tutor: Trung tâm luôn; Học viên khi số buổi > 0 (N163). */
  const coCase = (dat: boolean | null, nn: Chon['nn'], buoi: number | null) => dat === false && (nn === 'trung_tam' || (nn === 'hoc_sinh' && (buoi ?? 0) > 0));
  const dat = (e: Em, p: Partial<Chon>) => setChon((m) => ({ ...m, [e.id]: { ...cua(e), ...p } }));
  const monTruot = (e: Em) => (e.goiY?.monTruot ?? []) as RegularSkill[];
  /* Gửi: HV chưa có kết luận đã lưu (hoặc máy tự suy) + HV vừa đổi trong lần mở — lưu lại HV đã lưu không đổi gì (máy chủ không tạo trùng) nên không đếm. */
  const daLuu = (e: Em) => !!e.ketLuan && !e.ketLuan.tuDong;
  const guiDuoc = ds.filter((e) => coMt0(e) && cua(e).dat !== null && (!daLuu(e) || !!chon[e.id]));
  const soCase = guiDuoc.filter((e) => coCase(cua(e).dat, cua(e).nn, buoiSo(cua(e))) && e.daChuyen && !(daLuu(e) && coCase(false, e.ketLuan!.nguyenNhan, e.ketLuan!.tutor ?? 0)))
    .reduce((n, e) => n + monTruot(e).length, 0);
  const thieu = guiDuoc.find((e) => cua(e).dat === false && cua(e).nn === 'hoc_sinh' && !cua(e).lyDo.trim());
  const saiBuoi = guiDuoc.find((e) => cua(e).dat === false && cua(e).nn === 'hoc_sinh' && buoiSo(cua(e)) === null);
  const luu = async () => {
    lf.bam();
    if (!nguon || !guiDuoc.length) return;
    if (thieu) { setLoi(t('{ten}: ghi phương án của HV.', { ten: thieu.ten })); return; }
    if (saiBuoi) { setLoi(t('{ten}: số buổi Tutor là số nguyên từ 0 đến {n}.', { ten: saiBuoi.ten, n: tutor })); return; }
    setBusy(true); setLoi(null);
    try {
      const dong = guiDuoc.map((e) => { const c = cua(e); return c.dat ? { sid: e.id, dat: true } : { sid: e.id, dat: false, nguyenNhan: c.nn, mon: monTruot(e), lyDo: c.nn === 'hoc_sinh' ? c.lyDo.trim() : null, ...(c.nn === 'hoc_sinh' ? { tutor: buoiSo(c) } : {}) }; });
      const kq = await api.put<{ luu: number; taoCase: number }>(`/classes/${nguon}/ky-vong`, { dong });
      toast.push('ok', kq.taoCase ? t('Đã lưu {n} HV · tạo {m} Case', { n: kq.luu, m: kq.taoCase }) : t('Đã lưu {n} HV', { n: kq.luu }));
      for (const d of ['/my-work', '/cases', '/students', '/classes', '/tong-quan']) invalidate(d);
      setChon({}); reload(); onDaLam();
    } catch (e: any) { setLoi(e?.message ?? t('Không lưu được')); } finally { setBusy(false); }
  };
  const mau = (v: number | null) => (v == null || !data ? '' : v >= data.nguong ? '' : 'kv-duoi');
  const chan = {
    huy: null,
    trai: loi ? <span role="alert" className="text-[13px] text-bad">⚠ {loi}</span> : undefined,
    phu: onTiep ? <button type="button" className="btn min-h-[44px] sm:min-h-[36px]" onClick={onTiep}>{t('Việc tiếp ›')}</button> : undefined,
    chinh: <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-[36px]" disabled={busy || !guiDuoc.length} onClick={() => void luu()}>
      {busy ? t('Đang lưu…') : soCase ? t('Lưu · tạo {n} Case', { n: soCase }) : t('Lưu · {n} HV', { n: guiDuoc.length })}</button>,
  };
  return (
    <KhungPanel hd="lo-trinh" tieuDe={`${t('Xét kỳ vọng sau lên FT')} · ${data?.lop.code ?? it.classCode ?? ''}`} onDong={onDong} chan={chan}
      dau={{ dong2: [t('{n} HV', { n: ds.length }), data?.lopFt.length ? t('lên {lop}', { lop: data.lopFt.join(', ') }) : null].filter(Boolean) as string[] }}
      quyChe={{ chu: t('Đạt: MT0 ≥ 4.0 (FOU, BE) / ≥ 4.5 (ELE). Không đạt do Trung tâm → Case + Tutor {n} buổi / kỹ năng trượt; do HV → ghi PA, Tutor 0–{n} buổi (0 = không Case).', { n: tutor }) }}>
      <div className="kgv mt-4">
        <div className="kgv-o"><span className="kgv-nhan">{t('Phụ trách')}</span><span className="kgv-gt font-semibold">{it.owner ?? toi ?? '—'}</span></div>
        <div className="kgv-o kgv-han"><span className="kgv-nhan">{t('Hạn')}</span><span className="kgv-gt"><span className="text-faint">{it.due ?? '—'}</span><NutKhanDong /></span></div>
      </div>
      {error ? <div className="pt-4"><ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /></div>
        : !data ? <div className="pt-4"><Skeleton rows={6} /></div> : (
          <div className="kv-bang mt-4" role="table" aria-label={t('Xét kỳ vọng')}>
            <div className="kv-hang kv-dau" role="row">
              <span role="columnheader">{t('HV')}</span>
              {REGULAR_SKILLS.map((k) => <span key={k} role="columnheader" className="kv-so" title={tenNgan(k)}>{NHAN[k]}</span>)}
              <span role="columnheader" className="kv-so">{t('Overall')}</span>
              <span role="columnheader" className="kv-kl">{t('Kết luận')}</span>
            </div>
            {ds.map((e) => {
              const c = cua(e);
              return (
                <div key={e.id} className="kv-nhom" role="rowgroup">
                  <div className="kv-hang" role="row">
                    <span role="cell" className="ten-hv font-semibold">{e.ten}</span>
                    {REGULAR_SKILLS.map((k) => <span key={k} role="cell" className={`kv-so ${mau(e.mt0?.[k] ?? null)}`}>{e.mt0?.[k] != null ? fmtBand(e.mt0[k]!) : '–'}</span>)}
                    <span role="cell" className={`kv-so font-bold ${e.mt0?.overall != null ? (mau(e.mt0.overall) || 'kv-tren') : ''}`}>{e.mt0?.overall != null ? fmtBand(e.mt0.overall) : '–'}</span>
                    <span role="cell" className="kv-kl">
                      {!coMt0(e) ? <span className="text-[13px] text-dim">{t('Chờ MT0 · chưa đủ 3 kỹ năng có điểm')}</span> : (
                        <span className="hop-chon kv-chon" role="group" aria-label={t('Kết luận {ten}', { ten: e.ten })}>
                          <button type="button" className="hop-chon-o" aria-pressed={c.dat === true} onClick={() => dat(e, { dat: true })}>{t('Đạt')}</button>
                          <button type="button" className="hop-chon-o" aria-pressed={c.dat === false} disabled={!!e.goiY?.dat}
                            title={e.goiY?.dat ? t('MT0 đã đạt mốc — Kết quả đầu ra là Đạt') : undefined}
                            onClick={() => dat(e, { dat: false, nn: c.nn ?? 'trung_tam' })}>{t('Không đạt')}</button>
                        </span>
                      )}
                    </span>
                  </div>
                  {coMt0(e) && c.dat === false && (
                    <div className="kv-nn">
                      <span className="text-[13px] font-semibold text-dim">{t('Nguyên nhân')}</span>
                      <span className="hop-chon kv-chon" role="group" aria-label={t('Nguyên nhân {ten}', { ten: e.ten })}>
                        <button type="button" className="hop-chon-o" aria-pressed={c.nn === 'trung_tam'} onClick={() => dat(e, { nn: 'trung_tam' })}>{t('Trung tâm')}</button>
                        <button type="button" className="hop-chon-o" aria-pressed={c.nn === 'hoc_sinh'} onClick={() => dat(e, { nn: 'hoc_sinh' })}>{t('Học viên')}</button>
                      </span>
                      {c.nn === 'hoc_sinh' && (
                        <label className="inline-flex items-center gap-2 text-[13px] text-dim">
                          {t('Tutor')}
                          <input className="field w-16 text-center tabular-nums" inputMode="numeric" maxLength={2} value={c.buoi}
                            aria-label={t('Số buổi Tutor / kỹ năng của {ten} (0–{n})', { ten: e.ten, n: tutor })} aria-invalid={buoiSo(c) === null || undefined}
                            onChange={(ev) => dat(e, { buoi: ev.target.value })} />
                          {t('buổi')}
                        </label>
                      )}
                      {coCase(false, c.nn, buoiSo(c)) && (
                        <span className="text-[13px] text-dim">{e.daChuyen
                          ? t('tạo {n} Case + PA Tutor {b} buổi: {kn}', { n: monTruot(e).length, b: c.nn === 'hoc_sinh' ? buoiSo(c)! : tutor, kn: monTruot(e).map((k) => NHAN[k]).join(' · ') })
                          : t('tạo Case khi HV vào lớp FT')}</span>
                      )}
                      {c.nn === 'hoc_sinh' && (
                        <input className="field min-w-0 basis-full" maxLength={2000} value={c.lyDo} aria-label={t('Phương án của {ten}', { ten: e.ten })}
                          placeholder={t('Phương án của HV, ví dụ: tự học thêm 1 tháng')} onChange={(ev) => dat(e, { lyDo: ev.target.value })} />
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
    </KhungPanel>
  );
}
