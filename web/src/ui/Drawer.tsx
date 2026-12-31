import { createContext, useContext, useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { useGiuFocus } from './giuFocus.ts';
import { NUT_DONG } from './khungPanelChung.ts';
import { HopNeo } from './HopNeo.tsx';
import { t } from '@shared/i18n/index.ts';

/** E-6: hàm đóng CÓ HỎI của `Modal` — nút "Đóng" ở chân hộp dùng `NutDongHop` để cùng đường với nền / Esc / ✕. */
const DongHop = createContext<(() => void) | null>(null);
export function NutDongHop({ children, ...rest }: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick' | 'type'>) {
  const dong = useContext(DongHop);
  return <button type="button" {...rest} onClick={dong ?? undefined}>{children}</button>;
}

export function Modal({ open, onClose, title, children, footer, width = 'max-w-lg', z = 'z-50', daSua = false, viecChuaLuu, neo }: {
  open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode; width?: string;
  /** Lớp z — hộp mở TRÊN một popover `z-[60]` (HopKyNang) cần cao hơn. */
  z?: string;
  /** E-6 (bảng kê 25/11): hộp đang có chữ chưa lưu — nền / Esc / ✕ hỏi MỘT lần "Bỏ chữ đang gõ?" (`HopBoChu`), không mất chữ âm thầm. Nơi gọi tự tắt khi đang lưu. */
  daSua?: boolean;
  /** Tên phần đang gõ trong câu hỏi ("{viec} chưa lưu…"); bỏ trống = "Lý do". */
  viecChuaLuu?: string;
  /** Đồng bộ v60 (B1–B4): form ngắn → HỘP CẠNH NÚT (`HopNeo`), neo vào nút vừa bấm; cùng đường đóng có hỏi. Không có nút để neo thì vẫn là hộp giữa màn. */
  neo?: { rong: number; nhan: string };
}) {
  const [hoi, setHoi] = useState(false);
  /* Nút vừa bấm = ô đang focus lúc vẽ đầu (như `useGiuFocus`); mục của danh sách nổi sẽ mất khi danh sách đóng nên không neo vào đó. */
  const [nut] = useState(() => {
    const o = document.activeElement;
    return neo && o instanceof HTMLElement && o !== document.body && !o.closest('[data-noi-tren], [role="listbox"]') ? o : null;
  });
  const dong = hoi ? () => {} : daSua ? () => setHoi(true) : onClose;
  useEffect(() => {
    if (!open || nut) return;   // hộp neo tự nghe Esc
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented) dong(); };   // Esc đã có nơi xử lý (vd Esc vừa mở chính hộp này từ panel) → không đóng ngay
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, dong, nut]);

  if (!open) return null;
  const hopHoi = hoi && <HopBoChu viec={viecChuaLuu ?? t('Lý do')} nut={t('Bỏ chữ, đóng')} onO={() => setHoi(false)} onBo={() => { setHoi(false); onClose(); }} />;
  if (neo && nut) return (
    <DongHop.Provider value={dong}>
      <HopNeo neo={{ current: nut }} nhan={neo.nhan} rong={neo.rong} onNgoai={dong} lop="flex flex-col">
        <RuotHop onClose={dong} title={title} footer={footer}>{children}</RuotHop>
        {hopHoi}
      </HopNeo>
    </DongHop.Provider>
  );
  return (
    <DongHop.Provider value={dong}>
      <KhungModal onClose={dong} title={title} footer={footer} width={width} z={z}>{children}</KhungModal>
      {hopHoi}
    </DongHop.Provider>
  );
}

/** Đầu (tên + ✕) · thân · chân — chung cho hộp giữa màn và hộp cạnh nút. */
function RuotHop({ onClose, title, children, footer, idTen }: { onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode; idTen?: string }) {
  return (
    <>
      <header className="flex items-center justify-between gap-3 py-2 pl-5 pr-2 border-b" style={{ borderColor: 'var(--line)' }}>
        <h2 id={idTen} className="m-0 text-[16px] font-bold leading-6 text-slate-100">{title}</h2>
        <button type="button" data-dong-hop className={NUT_DONG} onClick={onClose} aria-label={t('Đóng')}>✕</button>
      </header>
      <div className="p-5 overflow-y-auto">{children}</div>
      {footer && <footer className="px-5 py-3 border-t flex justify-end gap-2" style={{ borderColor: 'var(--line)' }}>{footer}</footer>}
    </>
  );
}

/** Tách khỏi `Modal` để hook giữ focus chạy đúng lúc mở/đóng (Modal trả `null` khi `open = false`). */
function KhungModal({ onClose, title, children, footer, width, z }: {
  onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode; width: string; z: string;
}) {
  const khung = useRef<HTMLDivElement>(null);
  useGiuFocus(khung);
  const idTen = useId();
  return (
    /* 6c-2 (critique 375): bàn phím ảo mở (ô lý do autoFocus) → hộp căn giữa phần màn còn thấy, không để chân hộp dưới bàn phím (`--ban-phim` của KhungPanel). */
    <div className={`fixed inset-0 !mt-0 ${z} flex items-center justify-center p-4`} style={{ bottom: 'var(--ban-phim, 0px)' }} role="dialog" aria-modal="true" aria-labelledby={idTen}>
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div ref={khung} tabIndex={-1} className={`relative w-full ${width} card shadow-2xl max-h-full flex flex-col -outline-offset-2`}>
        <RuotHop onClose={onClose} title={title} footer={footer} idTen={idTen}>{children}</RuotHop>
      </div>
    </div>
  );
}

/** T16 (mockup `cong-viec.html` `.hop-hoi`): hộp nhỏ, "Ở lại" là nút chính và nhận focus; bỏ chữ là nút thường nói rõ việc sẽ làm. `tieuDe` + `than`: nháp không phải chữ gõ. */
export function HopBoChu({ viec, tieuDe, than, nut, onO, onBo }: { viec?: string; tieuDe?: string; than?: string; nut: string; onO: () => void; onBo: () => void }) {
  const oLai = useRef<HTMLButtonElement>(null);
  /* sau effect giữ focus của Modal (con chạy trước) — focus vào "Ở lại". Hỏi vì bấm ra ngoài hộp cạnh nút: trình duyệt dời focus sang chỗ vừa bấm SAU effect này → đặt lại một nhịp sau. */
  useEffect(() => { oLai.current?.focus(); const h = setTimeout(() => oLai.current?.focus(), 0); return () => clearTimeout(h); }, []);
  return (
    <Modal open onClose={onO} title={tieuDe ?? t('Bỏ chữ đang gõ?')} width="max-w-[420px]" z="z-[70]"
      footer={<>
        <button type="button" className="btn min-h-[44px] sm:min-h-0" onClick={onBo}>{nut}</button>
        <button ref={oLai} type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={onO}>{t('Ở lại')}</button>
      </>}>
      <p className="m-0 text-sm text-slate-300">{than ?? t('{viec} chưa lưu — chữ đang gõ sẽ mất.', { viec })}</p>
    </Modal>
  );
}

/** Xác nhận rõ ràng cho thao tác không dùng autosave (chuyển lớp, cảnh báo, import, đổi quyền). */
export function ConfirmDialog({ open, onClose, onConfirm, title, body, confirmLabel = t('Xác nhận'), danger, busy, closeLabel = t('Đóng'), onKhong, z, confirmDisabled, confirmTitle, daSua, busyLabel = t('Đang xử lý…'), khoa }: {
  open: boolean; onClose: () => void; onConfirm: () => void; title: string;
  body: ReactNode; confirmLabel?: string; danger?: boolean; busy?: boolean;
  closeLabel?: string; z?: string;
  /** Nút không làm có nghĩa riêng ("Giữ bản đó"), khác Esc / ✕ / nền. */
  onKhong?: () => void;
  /** Nút xác nhận mờ (ví dụ ô lý do bắt buộc còn trống). */
  confirmDisabled?: boolean;
  /** Tooltip nút xác nhận — nói vì sao đang mờ (ví dụ câu lỗi của ô lý do). */
  confirmTitle?: string;
  /** 6c-2 (bảng kê lỗi 5 + 9): hộp có ô lý do đang gõ — Esc / nền / ✕ / Đóng hỏi MỘT lần (`HopBoChu`), không mất chữ âm thầm. */
  daSua?: boolean;
  /** 6c-2: chữ nút xác nhận khi đang chạy — nói đúng việc ("Đang xoá…", "Đang gửi…"). */
  busyLabel?: string;
  /** N367: số giây nút xác nhận còn khoá (`useKhoaGiay`) — bỏ trống khi hộp không giao việc. */
  khoa?: number;
}) {
  const [hoi, setHoi] = useState(false);
  /* OV-14a (F11): đang chạy thì Esc / bấm nền / ✕ không đóng — hộp là chỗ duy nhất hiện lỗi của thao tác. */
  const dong = busy ? () => {} : daSua ? () => setHoi(true) : onClose;
  return (
    <Modal open={open} onClose={dong} title={title} width="max-w-md" z={z}
      footer={
        <>
          <button className="btn min-h-[44px] sm:min-h-0" onClick={onKhong ?? dong} disabled={busy}>{closeLabel}</button>
          <button className={`btn min-h-[44px] sm:min-h-0 ${danger ? 'btn-danger' : 'btn-primary'} ${khoa === undefined ? '' : 'nut-khoa-giay'}`} onClick={onConfirm} disabled={busy || confirmDisabled || !!khoa} title={confirmDisabled ? confirmTitle : undefined}>
            {busy ? busyLabel : confirmLabel}{khoa && !busy ? ` · ${khoa}s` : ''}
          </button>
        </>
      }>
      <div className="text-sm text-slate-300 leading-relaxed">{body}</div>
      {hoi && <HopBoChu viec={t('Lý do')} nut={t('Bỏ chữ, đóng')} onO={() => setHoi(false)} onBo={() => { setHoi(false); onClose(); }} />}
    </Modal>
  );
}
