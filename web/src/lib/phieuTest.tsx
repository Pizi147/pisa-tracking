import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import { UNSAFE_LocationContext, parsePath, useLocation, useNavigate, useNavigationType, type Location, type createBrowserRouter } from 'react-router-dom';
import { dichPhieu, docPhieu } from '@shared/domain/index.ts';

/** Vị trí thật trên thanh địa chỉ. Mọi thứ trong app đọc `useLocation` thì nhận trang NỀN khi phiếu Test đang mở (`NenPhieu`). */
const ViTriThat = createContext<Location | null>(null);
export function useViTriThat(): Location { const nen = useLocation(); return useContext(ViTriThat) ?? nen; }
/** Trang đang nằm DƯỚI phiếu Test: panel của nó ẩn (giữ chữ), phiếu đứng thay. */
export const DuoiPhieu = createContext(false);
/** Ở trong phiếu Test: chữ gõ dở mất khi đóng phiếu, khác chữ của trang nền. */
export const TrongPhieu = createContext(false);

/** Mọi lần chuyển trang trong app (`Link`, `navigate`, `<Navigate>`) qua một chỗ: link Test thành phiếu trên trang đang đứng (N603). Gọi MỘT lần lúc tạo router. */
export function ganPhieu<R extends ReturnType<typeof createBrowserRouter>>(router: R): R {
  const goc = router.navigate as (to: any, o?: any) => Promise<void>;
  router.navigate = ((to: any, o?: any) => {
    const doi = to === null || typeof to === 'number' ? null : dichPhieu(router.state.location, typeof to === 'string' ? parsePath(to) : to, o);
    return doi ? goc(doi.den ?? to, { ...o, ...doi.o }) : goc(to, o);
  }) as R['navigate'];
  return router;
}

/** Bọc cả app: phiếu mở thì app vẫn thấy vị trí của trang nền, nên không tải lại, không cuộn về đầu, không mất chữ đang gõ. */
export function NenPhieu({ children }: { children: ReactNode }) {
  const that = useLocation(), kieu = useNavigationType(), navigate = useNavigate();
  const p = docPhieu(that), moi = (p?.nen ?? that) as Location, giu = useRef(moi), cu = giu.current;
  /* Cùng một mục lịch sử thì giữ nguyên object: đóng phiếu không phải là đổi trang. Ô lọc trang nền đổi lúc phiếu mở (`p.nen` mới hơn) thì đóng phiếu vẫn giữ. */
  const nen = moi.key === cu.key && (!p || moi.search === cu.search) ? cu : moi;
  const lech = !p && nen.search !== that.search;
  useLayoutEffect(() => { giu.current = nen; }, [nen]);
  useLayoutEffect(() => { if (lech) navigate({ pathname: nen.pathname, search: nen.search, hash: nen.hash }, { replace: true, state: nen.state }); }, [lech]);   // eslint-disable-line react-hooks/exhaustive-deps
  const viTri = useMemo(() => ({ location: nen, navigationType: kieu }), [nen]);   // eslint-disable-line react-hooks/exhaustive-deps
  return <ViTriThat.Provider value={that}><UNSAFE_LocationContext.Provider value={viTri}>{children}</UNSAFE_LocationContext.Provider></ViTriThat.Provider>;
}

/** N608: mở thẳng bằng link (dán link, tab mới) thì hồ sơ HV làm trang nền, phiếu mở trên đó; đóng phiếu là đứng ở hồ sơ HV. */
export function MoTrenHoSo({ hv }: { hv: number }) {
  const that = useViTriThat(), navigate = useNavigate();
  useEffect(() => { void (async () => { await navigate(`/hoc-vien/${hv}`, { replace: true }); navigate({ pathname: that.pathname, search: that.search }); })(); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

/** Nội dung phiếu: đọc đường dẫn thật (`useLocation`, `Link`, `navigate` như một trang). */
export function TrenNen({ children }: { children: ReactNode }) {
  const that = useViTriThat(), kieu = useNavigationType();
  const viTri = useMemo(() => ({ location: that, navigationType: kieu }), [that, kieu]);
  return <UNSAFE_LocationContext.Provider value={viTri}><TrongPhieu.Provider value>{children}</TrongPhieu.Provider></UNSAFE_LocationContext.Provider>;
}
