import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { useBamNgoai } from './useBamNgoai.ts';

/**
 * HỘP NỔI NEO MỘT Ô (QTV2-TK) — sửa nhỏ ngay tại dòng bảng (đổi vai, kỹ năng). Vẽ RA NGOÀI bảng (portal, `fixed`) như `MenuDong`: bảng cuộn ngang
 * trong thẻ sẽ cắt hộp nếu vẽ bên trong. Đủ chỗ thì mở xuống, không thì mở lên; HVL-TINH-HINH (PTA rà #1708): cả hai phía đều thiếu → mở về phía rộng hơn,
 * ô neo ở mép phải (⋯ cuối dòng) thì đặt CẠNH trái ô neo; không thì hộp thấp lại và cuộn bên trong (không kẹp sát mép trên đè thanh đầu trang / chính ô neo). Cuộn / đổi cỡ màn thì đặt lại vị trí (không đóng — đang gõ dở).
 * Bấm ngoài / Esc → `onNgoai` (nơi gọi quyết: chưa đổi thì đóng, đã đổi thì hỏi). Mở xong focus ô nhập đầu tiên (không có thì nút đầu tiên); đóng trả focus về ô neo.
 */
type ViTriHop = { top: number; left: number; xuong: boolean; muiX: number; maxH: number | null; canh: boolean };

export function HopNeo({ neo, nhan, rong = 420, onNgoai, lop = 'grid gap-3 p-4', mui = false, phai: moc, ngayDuoi = false, children }: {
  neo: RefObject<HTMLElement | null>; nhan: string; rong?: number; onNgoai: () => void;
  /** Lớp thân hộp (mặc định lưới đệm 16 px) — hộp Tuần dạy tự kẻ vạch sát mép (`hop-tuan-day`). */ lop?: string;
  /** Mũi nhỏ chỉ vào giữa ô neo (mockup v20) — lật theo hướng mở. */ mui?: boolean;
  /** N412: khối lấy mép phải để canh hộp, khi nút neo không đứng sát mép (nút Ghi chú bên trái Liên hệ). Vắng = theo ô neo. */ phai?: RefObject<HTMLElement | null>;
  /** Hộp luôn nằm trên / dưới ô neo (thiếu chỗ thì cuộn trong hộp), không nhảy sang cạnh khi nội dung dài ra. */ ngayDuoi?: boolean; children: ReactNode;
}) {
  const hop = useRef<HTMLDivElement>(null);
  const viTriDang = useRef<ViTriHop | null>(null);
  const daDung = useRef(false);
  const dungHop = () => { daDung.current = true; };
  const ngoai = useRef(onNgoai);
  ngoai.current = onNgoai;   // Esc nghe một lần lúc mở — luôn gọi bản mới nhất (biết "đã đổi" chưa)
  const [viTri, setViTri] = useState<ViTriHop | null>(null);
  const datViTri = () => {
    const r = neo.current?.getBoundingClientRect();
    /* Cao THẬT của nội dung. Chưa bị kẹp `maxHeight` → `offsetHeight`: `scrollHeight` tính cả MŨI (`mui`, nhô ra ngoài hộp ~10 px) nên cao đổi theo việc mũi
     * nằm ở đâu → vị trí đặt theo cao, cao đổi theo vị trí → vòng lặp vô tận, trang sập (hộp Tuần dạy, 24/11). Đang bị kẹp thì chỉ `scrollHeight` biết nội dung thật. */
    /* Đợt 50b: `scrollHeight` không tính viền (2 px) → cộng vào, không thì chỗ trống vừa hụt 1–2 px là kẹp / thả luân phiên, cũng vòng lặp vô tận. */
    const h = hop.current, cao = !h ? 0 : viTriDang.current?.maxH ? h.scrollHeight + h.offsetHeight - h.clientHeight : h.offsetHeight;
    if (!r || !neo.current?.isConnected) return;   // ô neo vừa bị vẽ lại / gỡ: giữ chỗ đang đứng, không nhảy về góc màn
    const cach = mui ? 10 : 6;
    /* Mép trên dùng được = dưới thanh đầu trang (thanh xanh luôn hiện, trang cuộn trong `main`) — hộp không đè thanh đầu (PTA rà #1708). */
    const mepTren = Math.max(8, (document.querySelector('header.thanh-xanh')?.getBoundingClientRect().bottom ?? 0) + 8);
    const duoi = window.innerHeight - 8 - (r.bottom + cach);
    const tren = r.top - cach - mepTren;
    /* Trên / dưới đều thiếu mà bên trái ô neo đủ rộng (⋯ cuối dòng) → đặt CẠNH ô neo, dọc trong khoảng dưới thanh đầu → đáy màn; không thì phía rộng hơn + cuộn trong. */
    const canh = !ngayDuoi && cao > duoi && cao > tren && r.left - cach - rong >= 8 && cao <= window.innerHeight - 8 - mepTren;
    /* `ngayDuoi`: đã bấm / gõ trong hộp thì giữ phía đang mở — nội dung dài ra thì cuộn trong hộp, không lật lên / xuống dưới tay. Trước đó (danh sách
     * còn đang tải) vẫn được chọn lại phía đủ chỗ. */
    const xuong = ngayDuoi && daDung.current && viTriDang.current ? viTriDang.current.xuong : cao <= duoi || (cao > tren && duoi >= tren);
    const maxH = canh || cao <= (xuong ? duoi : tren) ? null : Math.max(160, xuong ? duoi : tren);
    const top = canh ? Math.min(Math.max(mepTren, r.top), window.innerHeight - 8 - cao)
      : xuong ? r.bottom + cach : Math.max(mepTren, r.top - cach - Math.min(cao, tren));
    /* GD-17b: hộp nằm trong thẻ chứa ô neo (vùng bảng) — gặp mép phải thẻ thì dịch vào trong, không đè cột bên cạnh (Nhật ký). Thẻ hẹp hơn hộp thì theo màn. */
    const the = neo.current?.closest('.card')?.getBoundingClientRect();
    const vua = !!the && the.width >= rong + 16;
    const trai = vua ? Math.max(8, the.left + 8) : 8;
    const phai = vua ? Math.min(window.innerWidth, the.right) - 8 : window.innerWidth - 8;
    /* Sát mép phải (nút ở góc phải trang) → mép phải hộp thẳng mép phải nút. */
    const mep = moc?.current?.getBoundingClientRect().right ?? r.right;
    const left = canh ? r.left - cach - rong : Math.max(trai, Math.min(mui ? r.left + r.width / 2 - 70 : r.left, phai - rong, ...(r.left + rong > phai && mep <= phai ? [mep - rong] : [])));
    const muiX = r.left + r.width / 2 - left - 6;
    /* So với vị trí ĐÃ VẼ, không đặt state khi không đổi. Không dùng `setViTri(v => …)`: còn một cập nhật treo ở làn ưu tiên thấp (ResizeObserver / cuộn)
     * thì React tính lại hàng đợi từ trạng thái cũ, hàm luôn trả object MỚI → vẽ lại → effect này gọi lại → "Maximum update depth", trang sập
     * (đổi vai tại dòng tài khoản cuối bảng, 26/11). */
    const cu = viTriDang.current;
    if (cu && cu.top === top && cu.left === left && cu.xuong === xuong && cu.muiX === muiX && cu.maxH === maxH && cu.canh === canh) return;
    setViTri({ top, left, xuong, muiX, maxH, canh });
  };
  viTriDang.current = viTri;
  useLayoutEffect(datViTri);   // mỗi lần vẽ: nội dung đổi cao (thêm hàng, hiện lỗi) thì hộp vẫn nằm trong màn
  useEffect(() => {
    const phim = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      /* Esc từng lớp: đang ở hộp hỏi / lịch / danh sách mở TỪ hộp này thì lớp đó tự đóng, hộp này đứng yên (khung chứa ô neo thì không tính). */
      const lop = document.activeElement?.closest('[role="dialog"], [data-noi-tren]');
      if (lop && lop !== hop.current && !lop.contains(neo.current)) return;
      e.stopPropagation(); e.preventDefault(); ngoai.current();
    };
    document.addEventListener('keydown', phim, true);
    window.addEventListener('scroll', datViTri, true);
    window.addEventListener('resize', datViTri);
    /* Nội dung con tự đổi cao (tải xong, đổi kỹ năng) mà HopNeo không vẽ lại → đặt lại vị trí theo cỡ thật. */
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(datViTri);
    if (hop.current) ro?.observe(hop.current);
    /* Ô `autoFocus` giữ focus. Không thì ô nhập đầu tiên: mở ra gõ được ngay (Đợt 61 ý 85: con trỏ đứng ở nút Đóng, chữ không vào ô, dấu cách đóng hộp). Hộp không có ô nhập: nút đầu, bỏ qua ✕. */
    const tim = (q: string) => hop.current?.querySelector<HTMLElement>(q);
    if (!hop.current?.contains(document.activeElement)) (tim('select:not(:disabled), textarea:not(:disabled), input:not(:disabled):not([type="checkbox"]):not([type="radio"])')
      ?? tim('select, button:not([data-dong-hop]), input'))?.focus({ preventScroll: true });
    const o = neo.current;
    return () => {
      document.removeEventListener('keydown', phim, true);
      window.removeEventListener('scroll', datViTri, true);
      window.removeEventListener('resize', datViTri);
      ro?.disconnect();
      o?.focus({ preventScroll: true });
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const qua = useBamNgoai(true, onNgoai, hop, neo);
  return createPortal(
    <div ref={hop} role="dialog" aria-label={nhan} {...qua} onPointerDownCapture={dungHop} onKeyDownCapture={dungHop}
      className={`card fixed z-[60] shadow-2xl ${lop}`}
      style={{ width: rong, maxWidth: 'calc(100vw - 16px)', top: viTri?.top ?? -9999, left: viTri?.left ?? 0, borderColor: 'var(--line-strong)',
        ...(viTri?.maxH ? { maxHeight: viTri.maxH, overflowY: 'auto' as const, overscrollBehavior: 'contain' as const } : {}) }}>
      {mui && viTri && !viTri.canh && <span aria-hidden className="hop-mui" style={viTri.xuong ? { left: viTri.muiX, top: -7 } : { left: viTri.muiX, bottom: -7, transform: 'rotate(225deg)' }} />}
      {children}
    </div>,
    document.body,
  );
}
