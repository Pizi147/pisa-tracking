import { useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ApiError, api, invalidate } from '../../lib/api.ts';
import { useToast } from '../../ui/Toast.tsx';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { bacDu, khoaDongGiao } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import type { BuocTuyen } from '../yThuc/kieu.ts';
import { CaseKhacViec } from './CaseKhacViec.tsx';
import { OKetQua, hoanThanhGv, lamMoiGiaoViec, thaoTacChung, useGiaoViec, type KhoiGv, type LoaiGiao } from './KhoiGiaoViec.tsx';

const laTay = (loai: string) => loai === 'mgmt' || loai === 'van_hanh';

/**
 * Đợt 74 (N574): bấm ô tròn của một bước = nút Hoàn thành ở khung của chính việc đó — cùng đường ghi, máy chủ kiểm quyền lại ở đó.
 * Trả hàm bấm, các bước đang gửi, và ô Kết quả của bước còn thiếu (vẽ ngay dưới dòng).
 */
export function useHoanThanhBuoc(sid: number | null) {
  const toast = useToast();
  const dang = useRef(new Set<string>());   // khoá ngay trong lượt bấm: bấm đôi không gửi hai lần
  const [, ve] = useState(0);
  const [moKq, setMoKq] = useState<string | null>(null);
  const goc = useId();
  const idO = (b: BuocTuyen) => `${goc}-${b.khoa}`;
  /* Trang Công việc: như làm việc khác trong khung (N552) — danh sách và số ở menu tải lại một lần, dòng của việc đó ✓. */
  const khac = useContext(CaseKhacViec);
  const lamMoi = ({ loai, id }: { loai: string; id: number }) => { lamMoiGiaoViec(sid); invalidate('/giao-viec'); invalidate('/mgmt-tasks'); khac?.lam(khoaDongGiao(laTay(loai) ? 'van_hanh' : loai, id) ?? ''); };
  const gui = async (b: BuocTuyen, xong: boolean, nhanh = false): Promise<void> => {
    if (dang.current.has(b.khoa)) return;
    const { loai, id } = b.viec!, ten = dich(bacDu(b.ten)).split(' · ')[0];
    dang.current.add(b.khoa); ve((n) => n + 1);
    try {
      let daCo: unknown;
      if (laTay(loai)) await api.post(`/mgmt-tasks/${id}/update`, { progress: xong ? 'done' : nhanh && b.ht?.cb ? 'not_started' : 'doing', ...(nhanh ? { nhanh } : { phienBan: b.ht?.pb }) });
      /* Hoàn tác "Mở lại" của Trao đổi với PH giữ ngày báo cũ (N294 ②). */
      else daCo = (await hoanThanhGv({ loai, id, lichSu: [] } as unknown as KhoiGv, xong, nhanh ? { nhanh, ...(xong && loai === 'bao_ph' && b.ngay && { ngay: b.ngay }) } : {}) as { daCo?: true }).daCo;
      setMoKq(null);
      if (daCo) toast.push('ok', xong ? t('Việc đã xong từ trước — đã tải lại') : t('Việc đã mở từ trước — đã tải lại'));
      else if (!nhanh) toast.hoanTac(`${xong ? t('Hoàn thành') : t('Mở lại')} · ${ten}`, () => void gui(b, !xong, true), { key: `ht:${loai}:${id}` });
      lamMoi(b.viec!);
    } catch (e: any) {
      if (xong && e instanceof ApiError && e.details?.thieuNoiDung) setMoKq(b.khoa);
      else { toast.push('error', e?.message ?? t('Không lưu được')); if (e instanceof ApiError && e.status === 409) lamMoi(b.viec!); }
    } finally { dang.current.delete(b.khoa); ve((n) => n + 1); }
  };
  const bam = (b: BuocTuyen) => {
    const xong = b.trangThai !== 'xong';
    if (moKq === b.khoa) { setMoKq(null); return; }   // chữ đang gõ đã lưu khi rời ô
    if (xong && b.ht?.kq) setMoKq(b.khoa); else void gui(b, xong);
  };
  const oKq = (b: BuocTuyen, ten: string): ReactNode => (moKq === b.khoa
    ? <KetQuaBuoc loai={b.viec!.loai as LoaiGiao} id={b.viec!.id} ten={ten} dang={dang.current.has(b.khoa)} onHoanThanh={async () => { await gui(b, true); document.getElementById(idO(b))?.focus(); }} /> : null);
  return { bam, oKq, idO, dangGui: (b: BuocTuyen) => dang.current.has(b.khoa), dangMo: (b: BuocTuyen) => moKq === b.khoa };
}

/** Ô Kết quả của chính việc đó, mở ngay dưới dòng: chữ tự lưu như ở khung việc; Hoàn thành chờ chữ lưu xong (N129, N272 a1). */
function KetQuaBuoc({ loai, id, ten, dang, onHoanThanh }: { loai: LoaiGiao; id: number; ten: string; dang: boolean; onHoanThanh: () => Promise<void> }) {
  const { g, error, reload, dat } = useGiaoViec(loai, id);
  const luu = useRef<Promise<string> | null>(null), ghiNgoai = useRef<(() => void) | null>(null);
  const [thieu, setThieu] = useState(0);
  const idThieu = useId();
  useEffect(() => { if (g?.ketQua?.noiDung?.trim()) setThieu(0); }, [g?.ketQua?.noiDung]);
  if (error) return <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} />;
  if (!g) return <Skeleton rows={2} />;
  if (!g.coTheSuaKetQua) return <p role="status" className="m-0 text-[13px] text-dim">{t('Chờ người phụ trách ghi Kết quả.')}</p>;
  const luuKq = (_k: 'mo_ta' | 'ket_qua' | 'mo_ta_chinh', cu: string | null) => (noiDung: string) => {
    const p = thaoTacChung.suaChu!(g, 'ket_qua', noiDung, cu ?? '').then((moi) => { dat(moi); lamMoiGiaoViec(g.studentId); return noiDung; });
    luu.current = p;
    const bo = () => { if (luu.current === p) luu.current = null; };
    p.then(bo, bo);
    return p.then(() => {});
  };
  const xong = async () => {
    if (dang) return;
    let chu = g.ketQua?.noiDung ?? '';
    if (!luu.current && ghiNgoai.current) { ghiNgoai.current(); if (!luu.current) return; }   // quá dài: ô tự báo
    if (luu.current) { try { chu = await luu.current; } catch { return; } }   // lưu lỗi: ô tự báo "Chưa lưu · Thử lại"
    if (!chu.trim()) { setThieu((n) => n + 1); return; }
    await onHoanThanh();
  };
  return <>
    <OKetQua key={thieu} g={g} moSan chuTep={`gv_${loai}`} loiTu={thieu ? idThieu : undefined} ghiNgoai={ghiNgoai} luu={luuKq} reload={reload} />
    {thieu > 0 && <span id={idThieu} role="alert" className="sr-only">{t('Ghi Kết quả trước khi Hoàn thành.')}</span>}
    <button type="button" className="btn btn-primary btn-sm min-h-[32px] w-fit justify-self-end" aria-disabled={dang || undefined} aria-label={t('Hoàn thành {ten}', { ten })} onClick={() => void xong()}>{dang ? t('Đang lưu…') : t('Hoàn thành')}</button>
  </>;
}
