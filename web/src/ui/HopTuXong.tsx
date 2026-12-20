import { useEffect, useRef, useState } from 'react';
import { t } from '../../../shared/i18n/index.ts';
import { api, ApiError, datKhiHoanTac, datKhiTuXong, invalidate, LAM_MOI_VIEC_CHINH, type ViecTuXong } from '../lib/api.ts';
import { Modal } from './Drawer.tsx';
import { useToast } from './Toast.tsx';

/** PR-C: hộp đang hỏi? — panel chờ trả lời xong mới sang việc tiếp / đóng (hai hộp không chồng nhau). */
let dangHoi = false;
const cho = new Set<() => void>();
export const doiHopTuXong = async () => {
  await new Promise((r) => setTimeout(r));   // header `x-tu-xong` đã đọc trước khi lệnh lưu trả về; một nhịp cho hộp hiện
  if (dangHoi) await new Promise<void>((r) => cho.add(r));
};

/** N295 ㉑ (chủ SP 20/12): vừa xong việc con cuối → việc chính đã tự xong; hỏi một lần. Hoàn thành / Esc / ✕ / nền = giữ xong, Để mở = việc chính mở lại (có Hoàn tác — N298 ④). Nhiều việc một hộp. */
export function HopTuXong() {
  const [ds, setDs] = useState<ViecTuXong[]>([]);
  const [dang, setDang] = useState(false);
  const nut = useRef<HTMLButtonElement>(null);
  const toast = useToast();
  useEffect(() => datKhiTuXong((moi) => { if (moi.length) dangHoi = true; setDs((cu) => [...cu.filter((c) => !moi.some((m) => m.loai === c.loai && m.id === c.id)), ...moi]); }), []);
  useEffect(() => datKhiHoanTac((nk) => setDs((cu) => cu.filter((c) => !c.nk || !nk.includes(c.nk)))), []);   // Hoàn tác trên thông báo: việc chính về trước, hết câu để hỏi
  useEffect(() => { dangHoi = ds.length > 0; if (!dangHoi) { cho.forEach((r) => r()); cho.clear(); } }, [ds.length]);
  useEffect(() => { if (ds.length) nut.current?.focus(); }, [ds.length]);   // sau effect giữ focus của Modal (con chạy trước)
  const dong = () => { if (!dang) setDs([]); };
  useEffect(() => {   // một Esc chỉ đóng hộp: để lan tiếp thì thông báo "Hoàn tác" phía sau cũng đóng theo
    if (!ds.length) return undefined;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); dong(); } };
    document.addEventListener('keydown', esc, true);
    return () => document.removeEventListener('keydown', esc, true);
  });
  if (!ds.length) return null;
  const deMo = async () => {
    if (dang) return;
    setDang(true);
    try {
      const { vuong = [] } = await api.post<{ vuong?: ViecTuXong[] }>('/viec-chinh/de-mo', { viec: ds.map(({ loai, id }) => ({ loai, id })) });
      LAM_MOI_VIEC_CHINH.forEach((p) => invalidate(p));
      const mo = ds.filter((d) => !vuong.some((v) => v.loai === d.loai && v.id === d.id)).map(({ loai, id }) => ({ loai, id }));
      toast.hoanTac(t('Việc chính vẫn mở'), () => {
        api.post('/viec-chinh/de-mo/hoan-tac', { viec: mo })
          .then(() => toast.push('ok', t('Việc chính đã tự xong')), (e: any) => toast.push('error', e?.message ?? t('Không lưu được')))
          .finally(() => LAM_MOI_VIEC_CHINH.forEach((p) => invalidate(p)));
      });
      const ten = ds.filter((d) => d.ten && vuong.some((v) => v.loai === d.loai && v.id === d.id)).map((d) => d.ten).join(', ');
      if (vuong.length) toast.push('error', [ten, t('Việc chính vừa được người khác cập nhật.')].filter(Boolean).join(' · '));
      setDs([]);
    } catch (e: any) {
      toast.push('error', e?.message ?? t('Không lưu được'));
      if (e instanceof ApiError && (e.status === 403 || e.status === 409)) setDs([]);   // việc đã đổi: bấm lại cũng vậy. Lỗi mạng / lỗi lưu: giữ hộp để bấm lại
    }
    setDang(false);
  };
  const coTen = ds.filter((d) => d.ten), thua = ds.length - coTen.length;
  return (
    <Modal open onClose={dong} title={t('Hoàn thành việc chính?')} width="max-w-[420px]" z="z-[90]"
      footer={<>
        <button type="button" className="btn min-h-[44px] sm:min-h-0" aria-disabled={dang || undefined} onClick={() => void deMo()}>{t('Để mở')}</button>
        <button ref={nut} type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" aria-disabled={dang || undefined} onClick={dong}>{t('Hoàn thành')}</button>
      </>}>
      <p className="m-0 text-sm text-slate-300">{t('Mọi việc con đã xong, việc chính đã tự xong.')}</p>
      <ul className="m-0 mt-2 grid max-h-[40vh] list-none gap-1 overflow-y-auto p-0 text-sm font-semibold">
        {coTen.map((d) => <li key={`${d.loai}:${d.id}`} className="break-words">{d.ten}</li>)}
        {thua > 0 && <li className="font-normal text-dim">{t('{n} việc khác', { n: thua })}</li>}
      </ul>
    </Modal>
  );
}
