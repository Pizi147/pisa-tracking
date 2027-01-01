import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { docKnMock, docNguCanhDs, docPhieu, keBen } from '@shared/domain/index.ts';
import { attemptHref } from '../../lib/format.ts';
import { invalidate, onInvalidate, xaGop } from '../../lib/api.ts';
import { tenPanelDangMo } from '../../ui/KhungPanel.tsx';
import { PhieuMt } from './PhieuMt.tsx';
import { LuotThuong } from './LuotThuongPage.tsx';
import type { PanelPhieu } from './KhungPhieu.tsx';

/**
 * PHIẾU TEST TẠI CHỖ (N603): link Test bấm ở đâu thì phiếu mở ngay trên trang đó. Đổi HV, đổi bài thay đường dẫn; đóng = lùi về trang nền.
 * `state.ds` = danh sách HV của nơi bấm ("‹ n/N ›"); đổi sang bài khác của cùng HV thì `goc` nhớ HV đó ở đâu trong danh sách.
 */
export function PhieuTaiCho() {
  const that = useLocation(), navigate = useNavigate(), [thamSo] = useSearchParams();
  const [, loai, so] = that.pathname.split('/'), id = Number(so), st = that.state as { ds?: unknown; goc?: number; loaiDs?: string };
  const goc = st.goc ?? id, loaiDs = st.loaiDs ?? loai, ds = docNguCanhDs(st.ds, 'luot', goc), ben = ds && keBen(ds.ids, goc);
  const sang = (j: number | null | undefined) => (j ? (kn?: string) => navigate({ pathname: `/${loaiDs}/${j}`, search: kn ? `?kn=${encodeURIComponent(kn)}` : '' }, { replace: true, state: { ds } }) : null);
  const dong = () => navigate(-docPhieu(that)!.sau);
  const [tenCha] = useState(tenPanelDangMo);

  const doi = useRef(false);
  useEffect(() => {
    /* Hộp nổi của trang nền (hộp điểm, menu, lịch) nghe cú bấm ra ngoài: phiếu mở thì đóng theo, không nằm đè lên phiếu. */
    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    xaGop();   // điểm vừa lưu ở trang nền: phiếu đọc số mới
    const thoi = onInvalidate((p) => { if (p === '/attempts' || p === '/regular') doi.current = true; });
    return () => {
      xaGop(); thoi();
      if (doi.current) for (const p of ['/cham', '/ke-hoach-test', '/students']) invalidate(p);
    };
  }, []);

  const panel: PanelPhieu = { viTri: ben?.viTri ?? 0, tong: ben?.tong ?? 0, truoc: sang(ben?.truoc), sau: sang(ben?.sau), onDong: dong, ...(tenCha ? { quayLai: { nhan: tenCha, onClick: dong } } : {}),
    onDoi: () => { doi.current = true; invalidate('/classes'); } };
  const doiLuot = (r: { id: number; kind: string; classId: number | null }, studentId: number) => navigate(attemptHref({ ...r, studentId }), { replace: true, state: ds ? { ds, goc, loaiDs } : {} });
  const kn = thamSo.get('kn');
  return loai === 'mock-test' ? <PhieuMt id={id} kn={docKnMock(kn)} onDoiLuot={doiLuot} emTiep={sang(ben?.sau)} panel={panel} />
    : <LuotThuong id={id} kn={kn} onDoiLuot={doiLuot} panel={panel} />;
}
