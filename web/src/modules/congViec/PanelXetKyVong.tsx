import { useEffect, useRef, useState } from 'react';
import { api, invalidate, type ApiError } from '../../lib/api.ts';
import { KhungPanel } from '../../ui/KhungPanel.tsx';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { useLoiForm } from '../../ui/loiForm.tsx';
import { HaiBan } from '../../ui/HaiBan.tsx';
import { fmtBand } from '../../lib/format.ts';
import { tenLoaiPa, REGULAR_SKILLS, mocThuong, tutorHvMacDinh, skillShort as tenNgan, type RegularSkill, type ViecSinh } from '@shared/domain/index.ts';
import { useXemViec } from './khoVuaSinh.ts';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { t } from '@shared/i18n/index.ts';
import { BadgeMo } from '../../ui/Nhan.tsx';

type Em = {
  id: number; ten: string; lopId: number; lopFtId: number | null; lopFt: string | null; daChuyen: boolean; moTay: boolean; /** Lệnh Lên FT mới nhất từ lớp này. */ lenh: number;
  /** Kỹ năng trượt mà Lưu sẽ mở Case thật (máy chủ trừ kỹ năng đang có Case, `locCaseSeTao`). */ seTao: RegularSkill[];
  /** Kỹ năng trượt mà Lưu bỏ qua vì đang có Case mở (không gồm kỹ năng đã có Case Kỳ vọng). */ dangCo: RegularSkill[];
  mt0: (Record<RegularSkill, number | null> & { overall: number | null }) | null;
  goiY: { overall: number | null; dat: boolean; monTruot: RegularSkill[] } | null;
  ketLuan: { dat: boolean; nguyenNhan: 'trung_tam' | 'hoc_sinh' | null; mon: string[]; ghiChu: string | null; tutor?: number | null; /** máy suy từ MT0, chưa ai lưu */ tuDong?: true } | null;
};
type Panel = { sua: boolean; lop: { id: number; code: string; ct: string }; nguong: number; em: Em[]; lopFt: string[] };
/** `buoi`: N163 — số buổi Tutor / kỹ năng khi Học viên (chữ đang gõ; 0…mốc Trung tâm). */
type Chon = { dat: boolean | null; nn: 'trung_tam' | 'hoc_sinh' | null; lyDo: string; buoi: string };
const NHAN: Record<RegularSkill, string> = { listening: 'L', reading: 'R', writing: 'W', speaking: 'S' };

/**
 * CV-5a (N107, mockup v30 d27a): "Xét kỳ vọng sau lên FT" mở TẠI CHỖ ở Công việc (trước: chuyển sang Cuối khoá / Kết quả đầu ra của lớp). Đọc / lưu bằng đường sẵn có
 * theo lớp BE/ELE nguồn (`GET` / `PUT /classes/:id/ky-vong` — một lần lưu cả lớp, một tx); dòng việc mang `lopNguon`. Đợt 71a: việc gom nhiều lớp cũ thì mỗi lớp một bảng
 * (mốc Đạt khác nhau), một nút Lưu gửi lần lượt từng lớp; lớp hỏng thì nói đúng lớp đó, lớp đã xong không gửi lại. Máy điền sẵn Đạt / Không đạt từ MT0 (`goiY`);
 * Không đạt → Nguyên nhân Trung tâm (máy tạo Case + PA Tutor từng kỹ năng trượt — nút ghi số Case) / Học viên (ghi phương án; N163: số buổi Tutor 0…mốc, mặc định 5 (`tutorHvMacDinh`), > 0 thì
 * cũng Case + PA Tutor đúng số buổi đó). HV thiếu điểm: "Chờ MT0"; MT0 đã đạt
 * mốc thì "Không đạt" tắt (máy chủ chặn — KHONG_DAT_KHI_DAT). HV của dòng việc: cùng cách gom với `lopKyVong` (đã sang FT → lớp FT, chưa → lớp cũ).
 */
export function PanelXetKyVong({ it, onDong, onDaLam, onTiep }: { it: WorkItem; onDong: () => void; onDaLam: () => void; onTiep?: (() => void) | null }) {
  const nguons = it.lopNguon ?? [];
  const [nap, setNap] = useState<{ ds: Panel[] | null; loi: ApiError | null }>({ ds: null, loi: null });
  const lan = useRef(0);   // chỉ nhận lần đọc mới nhất
  const tai = async () => {
    const n = ++lan.current;
    let kq: { ds: Panel[] | null; loi: ApiError | null };
    try { kq = { ds: await Promise.all(nguons.map((nguon) => api.get<Panel>(`/classes/${nguon}/ky-vong`))), loi: null }; } catch (e) { kq = { ds: null, loi: e as ApiError }; }
    if (n === lan.current) setNap(kq);
  };
  useEffect(() => { void tai(); }, [nguons.join()]);   // eslint-disable-line react-hooks/exhaustive-deps
  const toast = useToast(), xemViec = useXemViec();
  const lf = useLoiForm();
  const [chon, setChon] = useState<Record<number, Chon>>({});
  /** HV mà người khác vừa chốt khác: chờ chọn giữa hai bản, chưa gửi lại. */
  const [trung, setTrung] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const tutor = mocThuong().khongDatKyVong.tutor;
  const emIds = new Set(it.emIds ?? []);
  /* HV có lệnh Lên FT ở hai lớp cũ: chỉ dòng của lệnh mới nhất, như dòng việc. */
  const lenhMoi = new Map<number, number>();
  for (const e of (nap.ds ?? []).flatMap((x) => x.em)) lenhMoi.set(e.id, Math.max(e.lenh, lenhMoi.get(e.id) ?? 0));
  const nhom = (nap.ds ?? []).map((x) => ({ ...x, em: x.em.filter((e) => e.lenh === lenhMoi.get(e.id) && (emIds.has(e.id) || (e.daChuyen && e.lopFtId !== null ? e.lopFtId : e.lopId) === it.classId)) })).filter((x) => x.em.length);
  const ds = nhom.flatMap((x) => x.em);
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
  const canGui = (e: Em) => !trung[e.id] && coMt0(e) && cua(e).dat !== null && (!daLuu(e) || !!chon[e.id]);
  const guiDuoc = nhom.filter((x) => x.sua).flatMap((x) => x.em.filter(canGui));
  const soCase = guiDuoc.filter((e) => coCase(cua(e).dat, cua(e).nn, buoiSo(cua(e)))).reduce((n, e) => n + e.seTao.length, 0);
  const thieu = guiDuoc.find((e) => cua(e).dat === false && cua(e).nn === 'hoc_sinh' && !cua(e).lyDo.trim());
  const saiBuoi = guiDuoc.find((e) => cua(e).dat === false && cua(e).nn === 'hoc_sinh' && buoiSo(cua(e)) === null);
  const luu = async () => {
    lf.bam();
    if (!guiDuoc.length) return;
    if (thieu) { setLoi(t('{ten}: ghi phương án của HV.', { ten: thieu.ten })); return; }
    if (saiBuoi) { setLoi(t('{ten}: số buổi {pa} là số nguyên từ 0 đến {n}.', { ten: saiBuoi.ten, pa: tenLoaiPa('tutor'), n: tutor })); return; }
    setBusy(true); setLoi(null);
    let n = 0, m = 0, boQua = 0, hong: string | null = null;
    const sinh: ViecSinh[] = [], xong = new Set<number>(), cho: Record<number, string> = {}, giu: Record<number, Chon> = {};
    for (const x of nhom) {
      const em = x.sua ? x.em.filter(canGui) : [];
      if (!em.length) continue;
      const dong = em.map((e) => { const c = cua(e); return c.dat ? { sid: e.id, dat: true } : { sid: e.id, dat: false, nguyenNhan: c.nn, mon: monTruot(e), lyDo: c.nn === 'hoc_sinh' ? c.lyDo.trim() : null, ...(c.nn === 'hoc_sinh' ? { tutor: buoiSo(c) } : {}) }; }).map((d, i) => ({ ...d, cu: em[i].ketLuan }));
      try {
        const kq = await api.put<{ luu: number; taoCase: number; boQua: number; viecSinh?: ViecSinh[]; trung?: { sid: number; ai: string | null; luc: string }[] }>(`/classes/${x.lop.id}/ky-vong`, { dong });
        n += kq.luu; m += kq.taoCase; boQua += kq.boQua; sinh.push(...(kq.viecSinh ?? []));
        const lech = new Map((kq.trung ?? []).map((y) => [y.sid, y.ai ? t('{nguoi} vừa sửa lúc {luc}', { nguoi: y.ai, luc: y.luc }) : t('Ô này vừa có người sửa')]));
        for (const e of em) { const bao = lech.get(e.id); if (bao) { cho[e.id] = bao; giu[e.id] = cua(e); } else xong.add(e.id); }
      } catch (e: any) { const ly = e?.message ?? t('Không lưu được'); hong = [hong, nhom.length > 1 ? t('{lop} chưa lưu: {loi}', { lop: x.lop.code, loi: ly }) : ly].filter(Boolean).join(' · '); }
    }
    const coCho = Object.keys(cho).length > 0;
    if (xong.size) {
      toast.push('ok', [m ? t('Đã lưu {n} HV · tạo {m} Case', { n, m }) : t('Đã lưu {n} HV', { n }), boQua ? t('{n} HV đang có Case', { n: boQua }) : null].filter(Boolean).join(' · '), { phu: xemViec(sinh) });
      for (const d of ['/my-work', '/cases', '/students', '/classes', '/tong-quan']) invalidate(d);
    }
    if (xong.size || coCho) {
      setChon((c) => ({ ...Object.fromEntries(Object.entries(c).filter(([id]) => !xong.has(Number(id)))), ...giu }));
      setTrung((x) => ({ ...x, ...cho }));
      await tai();   // đọc lại xong mới mở nút: lớp đã lưu không bị gửi lần nữa, bản người kia vừa chốt hiện ra
    }
    setBusy(false);
    if (hong) setLoi(hong); else if (!coCho) onDaLam();
  };
  /** Chọn xong một HV: giữ bản của mình thì Lưu lần nữa mới gửi (nút đếm lại Case), nhận bản kia thì bỏ phần mình chọn. */
  const chonBan = (e: Em, giuMinh: boolean) => {
    const bo = <T,>(m: Record<number, T>) => Object.fromEntries(Object.entries(m).filter(([id]) => Number(id) !== e.id)) as Record<number, T>;
    setTrung(bo);
    if (!giuMinh) { setChon(bo); if (Object.keys(trung).length === 1 && !guiDuoc.length) onDaLam(); }
  };
  const chuKl = (k: Em['ketLuan']) => (!k || k.tuDong ? null : k.dat ? t('Đạt')
    : [t('Không đạt'), k.nguyenNhan === 'hoc_sinh' ? t('Học viên') : t('Trung tâm'), k.nguyenNhan === 'hoc_sinh' ? `${tenLoaiPa('tutor')} ${k.tutor ?? 0} ${t('buổi')}` : null, k.ghiChu].filter(Boolean).join(' · '));
  /** Đợt 3: người phụ trách / theo dõi không quyền Head chỉ xem — tắt mọi ô chọn / ô gõ, không nút Lưu. */
  const chiXem = nhom.every((x) => !x.sua);
  const mau = (v: number | null, nguong: number) => (v == null || v >= nguong ? '' : 'kv-duoi');
  const lopFt = [...new Set(ds.flatMap((e) => (e.lopFt ? [e.lopFt] : [])))].sort();
  const chan = {
    trai: loi ? <span role="alert" className="text-[13px] text-bad">⚠ {loi}</span> : undefined,
    phu: onTiep ? <button type="button" className="btn min-h-[44px] sm:min-h-[36px]" onClick={onTiep}>{t('Việc tiếp ›')}</button> : undefined,
    chinh: nap.ds && chiXem ? undefined : <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-[36px]" disabled={busy || !guiDuoc.length} onClick={() => void luu()}>
      {busy ? t('Đang lưu…') : soCase ? t('Lưu · tạo {n} Case', { n: soCase }) : t('Lưu · {n} HV', { n: guiDuoc.length })}</button>,
  };
  return (
    <KhungPanel hd="lo-trinh" tieuDe={t('Xét kỳ vọng sau lên FT')} onDong={onDong} chan={chan}
      dau={{ dong2: [nhom.map((x) => x.lop.code).join(', ') || it.classCode, t('{n} HV', { n: ds.length }), lopFt.length ? t('lên {lop}', { lop: lopFt.join(', ') }) : null].filter(Boolean) as string[] }}
      quyChe={{ chu: t('Đạt: MT0 ≥ 4.0 (FOU, BE) / ≥ 4.5 (ELE). Không đạt do Trung tâm → Case + {pa} {n} buổi / kỹ năng trượt; do HV → ghi PA, {pa} 0–{n} buổi (0 = không Case).', { pa: tenLoaiPa('tutor'), n: tutor }) }}>
      {nap.loi ? <div className="pt-4"><ErrorState message={nap.loi.message} hint={nap.loi.hint} status={nap.loi.status} onRetry={() => void tai()} /></div>
        : !nap.ds ? <div className="pt-4"><Skeleton rows={6} /></div> : nhom.map(({ lop, nguong, sua, em }) => (
          <section key={lop.id} aria-label={lop.code}>
          {nhom.length > 1 && <h3 className="mb-0 mt-4 flex items-center gap-1.5 text-sm font-semibold">{lop.code} <BadgeMo so={em.length} /></h3>}
          <div className={`kv-bang ${nhom.length > 1 ? 'mt-2' : 'mt-4'}`} role="table" aria-label={t('Xét kỳ vọng')}>
            <div className="kv-hang kv-dau" role="row">
              <span role="columnheader">{t('HV')}</span>
              {REGULAR_SKILLS.map((k) => <span key={k} role="columnheader" className="kv-so" title={tenNgan(k)}>{NHAN[k]}</span>)}
              <span role="columnheader" className="kv-so">{t('Overall')}</span>
              <span role="columnheader" className="kv-kl">{t('Kết luận')}</span>
            </div>
            {em.map((e) => {
              const c = cua(e), xem = !sua || !!trung[e.id];
              return (
                <div key={e.id} className="kv-nhom" role="rowgroup">
                  <div className="kv-hang" role="row">
                    <span role="cell" className="ten-hv font-semibold">{e.ten}</span>
                    {REGULAR_SKILLS.map((k) => <span key={k} role="cell" className={`kv-so ${mau(e.mt0?.[k] ?? null, nguong)}`}>{e.mt0?.[k] != null ? fmtBand(e.mt0[k]!) : '–'}</span>)}
                    <span role="cell" className={`kv-so font-bold ${e.mt0?.overall != null ? (mau(e.mt0.overall, nguong) || 'kv-tren') : ''}`}>{e.mt0?.overall != null ? fmtBand(e.mt0.overall) : '–'}</span>
                    <span role="cell" className="kv-kl">
                      {!coMt0(e) ? <span className="text-[13px] text-dim">{t('Chờ MT0 · chưa đủ 3 kỹ năng có điểm')}</span> : (
                        <span className="hop-chon kv-chon" role="group" aria-label={t('Kết luận {ten}', { ten: e.ten })}>
                          <button type="button" className="hop-chon-o" aria-pressed={c.dat === true} disabled={xem} onClick={() => dat(e, { dat: true })}>{t('Đạt')}</button>
                          <button type="button" className="hop-chon-o" aria-pressed={c.dat === false} disabled={xem || !!e.goiY?.dat}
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
                        <button type="button" className="hop-chon-o" aria-pressed={c.nn === 'trung_tam'} disabled={xem} onClick={() => dat(e, { nn: 'trung_tam' })}>{t('Trung tâm')}</button>
                        <button type="button" className="hop-chon-o" aria-pressed={c.nn === 'hoc_sinh'} disabled={xem} onClick={() => dat(e, { nn: 'hoc_sinh' })}>{t('Học viên')}</button>
                      </span>
                      {c.nn === 'hoc_sinh' && (
                        <label className="inline-flex items-center gap-2 text-[13px] text-dim">
                          {tenLoaiPa('tutor')}
                          <input className="field w-16 text-center tabular-nums" inputMode="numeric" maxLength={2} value={c.buoi} disabled={xem}
                            aria-label={t('Số buổi {pa} / kỹ năng của {ten} (0–{n})', { pa: tenLoaiPa('tutor'), ten: e.ten, n: tutor })} aria-invalid={buoiSo(c) === null || undefined}
                            onChange={(ev) => dat(e, { buoi: ev.target.value })} />
                          {t('buổi')}
                        </label>
                      )}
                      {coCase(false, c.nn, buoiSo(c)) && (!e.daChuyen || e.seTao.length > 0 || e.dangCo.length > 0) && (
                        <span className="flex flex-col text-[13px] text-dim">
                          {(!e.daChuyen || e.seTao.length > 0) && <span>{e.daChuyen
                            ? t('tạo {n} Case + PA {pa} {b} buổi: {kn}', { pa: tenLoaiPa('tutor'), n: e.seTao.length, b: c.nn === 'hoc_sinh' ? buoiSo(c)! : tutor, kn: e.seTao.map((k) => NHAN[k]).join(' · ') })
                            : t('tạo Case khi HV vào lớp FT')}</span>}
                          {e.dangCo.length > 0 && <span>{t('{kn} đang có Case', { kn: e.dangCo.map((k) => NHAN[k]).join(' · ') })}</span>}
                        </span>
                      )}
                      {c.nn === 'hoc_sinh' && (
                        <input className="field min-w-0 basis-full" maxLength={2000} value={c.lyDo} disabled={xem} aria-label={t('Phương án của {ten}', { ten: e.ten })}
                          placeholder={t('Phương án của HV, ví dụ: tự học thêm 1 tháng')} onChange={(ev) => dat(e, { lyDo: ev.target.value })} />
                      )}
                    </div>
                  )}
                  {trung[e.id] && <HaiBan bao={trung[e.id]} kia={chuKl(e.ketLuan)} onGiu={() => chonBan(e, true)} onDung={() => chonBan(e, false)} />}
                </div>
              );
            })}
          </div>
          </section>
        ))}
    </KhungPanel>
  );
}
