import { createContext, useContext, type ReactNode } from 'react';
import { CHU_CASE_MO, O_TRONG, addDaysIso, chuNhanSos, deadlineView, fmtBand, lyDoHuyTuMa, mucHan, ngayNgan, nhanHan, nhanQuaHan, TONE_TRANG_THAI, type BadgeTab, type DeadlineKind, type PaKy } from '@shared/domain/index.ts';
import { useNgayNghiepVu } from './ngayNghiepVu.ts';
import { IconKhong } from './BieuTuong.tsx';
import { t } from '@shared/i18n/index.ts';

/**
 * BADGE HẠN — MỘT DÁNG (BADGE-QUA-HAN, chủ SP 15/11 "để thành badge đỏ đi"; mẫu chip hạn dòng việc Công việc): viên 22 px, chữ 12 / 600.
 * `qua` = hạn đã qua (nền đỏ cam nhạt) · `gan` = hôm nay / gần hạn (nền vàng nhạt, viền trong). V22: chỉ màu + chữ, không biểu tượng.
 * MỌI nhãn hạn đã qua đi qua đây (`QuaHan`, `ChipHan`, …) — phép kiểm `kiemBadgeQuaHan` cấm tự dựng. Số đếm tổng ("8 quá hạn") vẫn là chữ đỏ.
 */
const BADGE_HAN = 'inline-flex h-[22px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-[9px] text-xs font-semibold leading-none tabular-nums';
/* NHẸ HƠN (v23 `.chip.qua`): quá hạn = CHIP_NHAN bo 4, nền + viền đỏ nhạt; `gan` (vàng) giữ cho chỗ gọi cũ — hạn sắp tới mới là CHỮ vàng (`ChipHan`, `Han`). */
const MUC_BADGE_HAN = { qua: 'gap-1 shrink-0 border-[rgb(var(--late-line-rgb))] bg-late-bg text-late', gan: 'bg-soon-bg text-soon shadow-[inset_0_0_0_1px_rgb(var(--soon-line-rgb))]' } as const;
/** Lớp của badge hạn — cho chỗ cần dáng này trên phần tử khác `span` (badge bấm được `BadgeViec`). */
export const lopBadgeHan = (muc: keyof typeof MUC_BADGE_HAN) => `${muc === 'qua' ? CHIP_NHAN : BADGE_HAN} ${MUC_BADGE_HAN[muc]}`;
/** N308 (chủ SP 21/12, thay B27): hạn CHỈ bằng màu ngày — không ⚠, không vòng tròn. Còn chữ ẩn cho trình đọc màn hình: "quá hạn" / "sắp tới hạn". */
export const DauHan = ({ muc }: { muc: 'xa' | 'sap' | 'qua' }) => (muc === 'xa' ? null : <span className="sr-only">{muc === 'qua' ? t('quá hạn') : t('sắp tới hạn')} </span>);
/** N326 (mockup v51 k=4): giờ của hạn — dòng nhỏ mờ dưới ngày; hết ngày thì không vẽ. */
export const GioHan = ({ gio }: { gio?: string | null }) => (gio ? <small className="han-gio">{gio}</small> : null);
export const DauQuaHan = () => <DauHan muc="qua" />;
/** Lớp chữ hạn theo `mucHan` — một quy ước toàn web (chủ SP 24/11): HẠN = NGÀY dd/mm/yyyy tô màu — xa = chữ phụ · sắp (hôm nay → còn ≤ 2 ngày) = vàng · quá = đỏ.
 *  Không chữ "quá hạn n ngày", không nền / viền, không chú thích màu; trình đọc màn nghe "quá hạn" / "sắp tới hạn" qua `DauHan`, tooltip có câu đủ. */
export const LOP_MUC_HAN = { xa: 'font-medium text-dim', sap: 'font-semibold text-soon', qua: 'font-semibold text-late' } as const;
/** TL-2 (N61, mockup v22 `.tag.cho-gv`): thẻ nền lam "Chờ GV sửa" / "tạm dừng" — chữ + nền (không chỉ màu), một dáng mọi nơi. */
export function NhanChoGv({ children, title }: { children: ReactNode; title?: string }) {
  return <span title={title} className={`${CHIP_TRON} shrink-0 bg-doing-bg text-doing`}>{children}</span>;
}
export function BadgeHan({ muc, title, children }: { muc: keyof typeof MUC_BADGE_HAN; title?: string; children: ReactNode }) {
  return <span title={title} className={lopBadgeHan(muc)}>{children}</span>;
}

/**
 * "quá hạn 15 ngày" — badge đỏ (`BadgeHan`). `gon` bỏ chữ "quá hạn" ("15 ngày") cho chỗ đã có tiêu đề nói rõ — kèm chữ sr-only "quá hạn".
 * `mo`: việc của người khác — chữ mờ, không badge đỏ (đỏ chỉ khi là việc của người xem, LUOT-TEN-GV).
 */
export function QuaHan({ ngay, mo }: { ngay: number | null; /** Chỗ gọi cũ — không còn tác dụng (hạn chỉ là ngày). */ gon?: boolean; mo?: boolean }) {
  const { homNay } = useNgayNghiepVu();
  /* Chủ SP 24/11: hạn = NGÀY đỏ (không "quá hạn n ngày"); máy chủ chỉ trả số ngày trễ → hạn = hôm nay − n (cùng mốc máy chủ đếm). */
  const han = ngay !== null && homNay ? addDaysIso(homNay, -ngay) : null;
  return <span className={`whitespace-nowrap tabular-nums ${mo ? LOP_MUC_HAN.xa : LOP_MUC_HAN.qua}`}><DauQuaHan />{han ? ngayNgan(han) : t('quá hạn')}</span>;
}

/**
 * BADGE V5 — MỘT KÍCH THƯỚC, BỐN NHÓM KHÁC DÁNG (NEN-V5; `thiet-ke/v5/bang-mau.html` mục 3): cao 22, chữ 12 / 600. Mọi chip chữ lấy lớp từ đây.
 *   1 · KẾT QUẢ HỌC TẬP (`NhanKq`, `CHIP_VUONG`): góc 4 px, viền 1 px màu nghĩa, nền thẻ, ✓ ✗ – đứng đầu.
 *   2 · LỊCH THI (`NhanLich`): nền xanh lơ đặc, góc 2 px, không viền màu kết quả — "Đã thi · chờ KQ" không thể nhầm Đạt.
 *   3 · TIẾN ĐỘ XỬ LÝ (`Nhan`, `CHIP_TRON`): viên tròn nền xám nhạt + chấm màu; sắp hạn / quá hạn: nền nhạt cùng họ (V22: chỉ màu, không biểu tượng).
 *   4 · MỨC SOS (`NhanS`, `ChipSos`, `lopSos`): cùng họ góc 4 px với kết quả (C23); mức tách bằng độ đặc nền (rỗng · nền vừa · đặc) + chữ "S1 S2 S3" (N589).
 * Họ tròn viền trong suốt (tông có viền thì đè); tông viền đứt dùng `!border-current`.
 */
/** GV-2 (mockup v22 G1 `.ntd`): chip NGƯỜI (theo dõi) 28 px — tên + vai nhỏ, ✕ tròn 22 px bên trong (`NUT_X_CHIP`; 375: 32 / 28). */
export const CHIP_NGUOI = 'inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-full border pl-2.5 text-[13px] font-medium max-sm:h-8';
export const NUT_X_CHIP = 'grid h-[22px] w-[22px] place-items-center rounded-full border-0 bg-transparent p-0 text-xs leading-none text-faint hover:bg-[color:var(--accent-soft)] hover:text-[color:var(--text)] max-sm:h-7 max-sm:w-7';
export const CHIP_TRON = 'inline-flex h-[22px] items-center whitespace-nowrap rounded-full border border-transparent px-2 text-xs font-semibold leading-none';
/** Ô Trạng thái hồ sơ lượt (cột 150 px, critique 29/10): chip con trực tiếp được xuống dòng thay vì tràn — không cắt chữ ("Vắng lần 1 · chờ xếp lại"). */
export const O_CHIP_XUONG_DONG = 'md:[&>span]:h-auto md:[&>span]:min-h-[22px] md:[&>span]:whitespace-normal md:[&>span]:rounded-[11px] md:[&>span]:py-[3px] md:[&>span]:leading-tight md:[&>span]:[text-wrap:balance]';
/**
 * NHẸ HƠN (v23 `.chip`, 60-30-10): MỘT dáng chip — cao 22 · chữ 12 / 600 · bo 4 · viền 1 px mảnh, KHÔNG NỀN (`.chip-vuong` ở index.css cho viền /
 * chữ mặc định, lớp của chỗ gọi đè được). `CHIP_NHAN` = cùng dáng, CÓ NỀN — chỉ cho SOS 2–3 và quá hạn.
 */
export const CHIP_VUONG = 'chip-vuong inline-flex h-[22px] items-center whitespace-nowrap rounded border px-[7px] text-xs font-semibold leading-none tabular-nums';
export const CHIP_NHAN = 'inline-flex h-[22px] items-center whitespace-nowrap rounded border px-[7px] text-xs font-semibold leading-none tabular-nums';

/** ③ K9e `.trang-pa` (A3-09): chip trạng thái có chấm màu theo TRẠNG THÁI — vàng chờ · xanh dương đang làm · xanh lá ✓ xong · xám; đỏ chỉ dành cho hạn. */
const MAU_CHAM = { soon: 'bg-soon-bg text-soon', doing: 'bg-doing-bg text-doing', ok: 'bg-ok-bg text-ok', muted: 'bg-muted-bg text-muted' } as const;
export function ChipCham({ tone, title, children }: { tone: keyof typeof MAU_CHAM; title?: string; children: ReactNode }) {
  return (
    <span title={title} className={`inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[12px] font-semibold ${MAU_CHAM[tone]}`}>
      {tone === 'ok' ? <span aria-hidden>✓</span> : <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current" />}{children}
    </span>
  );
}

/**
 * DÁNG CHIP SOS — MỘT CHỖ (C23 + MAU-MUC chủ SP 28/10): vàng → cam → ĐỎ (không hồng); ba mức tách bằng ĐỘ ĐẶC nền, đọc được cả khi không phân biệt màu:
 * SOS 1 rỗng (viền mảnh trên nền thẻ) · SOS 2 nền cam vừa · SOS 3 nền đỏ đặc chữ trắng; cùng viền 1 px, cùng chữ 600.
 * Tạm = GIỮ nền của mức, mép viền đứt (SOS 2 / 3: 2 px, `bg-clip-padding` để khe hở lộ nền thẻ) + chữ "tạm".
 * `SCORE_CHIP` (ô kết quả) dùng lại lớp này.
 */
export function lopSos(muc: number, tam?: boolean): string {
  if (muc <= 1) return `bg-[color:var(--surface)] border border-sos1 text-sos1-chu ${tam ? '!border-dashed' : ''}`;
  const vien = tam ? 'border-2 !px-[7px] border-dashed bg-clip-padding' : 'border';
  if (muc === 2) return `${vien} border-sos2 bg-[color:var(--sos2-nen)] text-sos2-chu`;
  return `${vien} ${tam ? 'border-sos3' : 'border-[color:var(--sos3-vien)]'} bg-[color:var(--sos3-nen)] text-[color:var(--sos3-tren)]`;
}
/**
 * Ô ĐIỂM ĐÃ HUỶ (SUA-2211-B, chủ SP 22/11 ý 11 "thể hiện rõ hơn thay vì có mỗi 1 chữ 'đã hủy' ở dưới… lôm côm, lệch"): MỘT chip trung tính "Đã huỷ"
 * cao 22 px, đứng giữa ô, cùng hàng với ô khác — lý do (vắng 2 lần, Head từ chối dời…) ở title / tên đọc màn. Dùng ở lưới FT, lưới lớp thường, panel nhập điểm.
 */
export function ChipDaHuy({ ly, onMo }: { ly?: string | null;
  /** PTA [XM] 22/11: ô người xem nhập được — chip là nút, bấm / Tab vào thành ô nhập (gõ điểm = tự khôi phục, Hoàn tác ở toast). */
  onMo?: () => void }) {
  const chu = ly ? `${t('Đã huỷ')} · ${ly}` : t('Đã huỷ');
  const lop = `${CHIP_VUONG} border-muted-line bg-muted-bg text-muted`;
  if (onMo) {
    const nhan = `${chu} — ${t('bấm để nhập điểm')}`;
    return <button type="button" title={nhan} aria-label={nhan} onClick={onMo} onFocus={onMo} className={`${lop} cursor-text hover:border-[color:var(--accent)] max-sm:min-h-[44px]`}>{t('Đã huỷ')}</button>;
  }
  return <span title={chu} aria-label={chu} className={lop}>{t('Đã huỷ')}</span>;
}
/**
 * N484, N501: ô quá 30 ngày CHƯA CHẤM — chữ mờ đúng chỗ một ô điểm, không khung, không nền, không vàng. `onMo`: bấm / Tab vào để nhập. Không phải "Đã huỷ":
 * bài vẫn còn thiếu điểm.
 */
export const LOP_CHUA_CHAM = 'whitespace-nowrap text-[13px] font-normal text-dim';
export function OChuaCham({ onMo }: { onMo?: () => void }) {
  if (!onMo) return <span className={LOP_CHUA_CHAM}>{t('chưa chấm')}</span>;
  return <button type="button" aria-label={`${t('chưa chấm')} — ${t('bấm để nhập điểm')}`} onClick={onMo} onFocus={onMo}
    className={`${LOP_CHUA_CHAM} min-h-8 cursor-text appearance-none rounded border-0 bg-transparent px-1.5 hover:text-[color:var(--text)] max-sm:min-h-[44px]`}>{t('chưa chấm')}</button>;
}
/** Kỹ năng không điểm vì đã huỷ (mã lý do), hoặc mã 3 = chưa chấm. */
export const OHuyTheoMa = ({ ma }: { ma: number }) => (ma === 3 ? <OChuaCham /> : <ChipDaHuy ly={lyDoHuyTuMa(ma)} />);
/** N314: mã lý do huỷ của kỹ năng `k` — dòng kỹ năng ghi `writing`, cột bảng có thể là `writing1` / `writing2`. */
export const maHuyKn = (huyKn: Readonly<Record<string, number>> | null | undefined, k: string): number | undefined =>
  huyKn?.[k] ?? (k.startsWith('writing') ? huyKn?.writing : undefined);
export const dangVangKn = (vangKn: readonly string[] | null | undefined, k: string): boolean =>
  !!vangKn?.some((x) => x === k || (x === 'writing' && k.startsWith('writing')));
/** N314 (chủ SP 21/12): ô kỹ năng KHÔNG điểm của bảng điểm MT — bị huỷ → chip "Đã huỷ" (rê thấy lý do) · quá 30 ngày → "chưa chấm" · đang vắng → "Vắng" · còn lại "–" (chưa có điểm). */
export function OKhongDiem({ huyKn, vangKn, k }: { huyKn?: Readonly<Record<string, number>> | null; vangKn?: readonly string[] | null; k: string }) {
  const ma = maHuyKn(huyKn, k);
  if (ma !== undefined) return <OHuyTheoMa ma={ma} />;
  return dangVangKn(vangKn, k) ? <span className="text-dim">{t('Vắng')}</span> : <>{fmtBand(null)}</>;
}
/** N589: ô chưa có số, một kiểu cả web — "–" mờ. Chỗ cần chuỗi (không phải JSX): `O_TRONG` (shared). */
export const OTrong = () => <span className="text-faint">{O_TRONG}</span>;
/**
 * N589: SOS CỦA MỘT HV — nhãn "S1 · S2 · S3" ngay sau tên, mọi màn (dáng dòng việc Công việc). Tạm = viền đứt + chữ "tạm".
 * Kỹ năng là ô riêng, chỉ ở chỗ cần (`KnSos`). Cần hộp "Vì sao" thì dùng `ChipSos`.
 */
export const NhanS = ({ muc, tam }: { muc: number; tam?: boolean }) => (
  <span className={`cv-nhan ${lopSos(muc, tam)} ${tam ? '!h-5' : ''}`}><span aria-hidden>{chuNhanSos(muc, tam)}</span><span className="sr-only">{tam ? t('SOS {n} tạm', { n: muc }) : `SOS ${muc}`}</span></span>
);
export const KnSos = ({ kn }: { kn: readonly string[] }) => (kn.length ? <span className="cv-kn-nhom">{kn.map((k) => <span key={k} className="cv-kn">{k}</span>)}</span> : null);
/** N589: SỐ HV THEO MỨC SOS — "S3 1  S2 2  S1 4", mức nặng trước, số ngoài nhãn; mức 0 HV không hiện. `onMuc`: bấm lọc / mở danh sách. */
export function DemMuc({ dem, onMuc, doc }: { dem: Readonly<Partial<Record<1 | 2 | 3, number>>>; onMuc?: (muc: 1 | 2 | 3) => void; /** Tên đọc của một mức, mặc định "SOS 3: 1 HV". */ doc?: (muc: 1 | 2 | 3, n: number) => string }) {
  return <>{([3, 2, 1] as const).map((m) => {
    const n = dem[m] ?? 0;
    if (!n) return null;
    const ten = doc?.(m, n) ?? t('SOS {muc}: {n} HV', { muc: m, n });
    const than = <><span aria-hidden className="contents"><span className={`cv-nhan ${lopSos(m)}`}>S{m}</span><span>{n}</span></span><span className="sr-only">{ten}</span></>;
    return onMuc ? <button key={m} type="button" className="sos-dem nut" title={ten} onClick={() => onMuc(m)}>{than}</button> : <span key={m} className="sos-dem" title={ten}>{than}</span>;
  })}</>;
}
/** N589: CASE CHƯA CHỐT — "Đang mở" viền tròn, không nền, không chấm. Case "Đang chờ" và trạng thái khác dùng nhãn riêng của chúng. */
export const CaseMo = () => <span className="case-mo">{CHU_CASE_MO}</span>;
/** Khung chip SOS (cùng họ góc 4 px với kết quả — C23). N589: chữ mới dùng `NhanS` / `DemMuc`; lớp này còn cho chip kết quả "Đạt" cạnh cột SOS. */
export const CHIP_SOS = 'inline-flex h-[22px] min-w-[30px] shrink-0 items-center justify-center whitespace-nowrap rounded px-2 text-xs font-semibold leading-none tabular-nums';

/** Nhóm 1 — KẾT QUẢ HỌC TẬP: Đạt ✓ · Chưa đạt ✗ · Chưa đủ dữ liệu – (viền đứt). Ký hiệu đứng đầu, không chỉ màu. */
const KQ: Record<'vuot' | 'dat' | 'chua-dat' | 'thieu', { lop: string; dau: string }> = {
  vuot: { lop: 'text-kq-vuot border-ok-line', dau: '✓' },   // THI-THAT: Exceed (vượt Target) xanh lá
  dat: { lop: 'text-kq-bang border-doing-line', dau: '✓' },   // MAU-THONG-NHAT: Đạt (không biết vượt) xanh dương
  'chua-dat': { lop: 'text-bad border-bad-line', dau: '✗' },
  thieu: { lop: 'text-faint border-dashed border-[color:var(--thieu-vien)]', dau: '–' },
};
export function NhanKq({ kq, title, children }: { kq: keyof typeof KQ; title?: string; children: ReactNode }) {
  return <span title={title} className={`${CHIP_VUONG} gap-1 ${KQ[kq].lop}`}><span aria-hidden>{KQ[kq].dau}</span>{children}</span>;
}

/** Nhóm 2 — TÌNH TRẠNG LỊCH THI: có ngày (nền lơ đặc) · dự kiến (viền lơ) · chưa có lịch (viền xám) · đã thi chờ KQ (nền lơ đặc). */
const LICH: Record<'co' | 'du-kien' | 'chua' | 'da-thi', string> = {
  co: 'bg-[color:var(--lich-nen)] text-[color:var(--lich-chu)]',
  'da-thi': 'bg-[color:var(--lich-nen)] text-[color:var(--lich-chu)]',
  'du-kien': 'bg-transparent text-[color:var(--lich-chu)] shadow-[inset_0_0_0_1px_var(--lich-vien)]',
  chua: 'bg-transparent text-faint shadow-[inset_0_0_0_1px_var(--thieu-vien)]',
};
export function NhanLich({ loai, title, children, haiDong }: { loai: keyof typeof LICH; title?: string; children: ReactNode; /** Dòng thứ hai TRONG chip (vd "chờ KQ") — cột hẹp, chip cao hai dòng thay vì cắt chữ. */ haiDong?: ReactNode }) {
  if (haiDong) return <span title={title} className={`inline-flex flex-col items-start justify-center gap-[3px] whitespace-nowrap rounded-[2px] px-2 py-[5px] text-xs font-semibold leading-none tabular-nums ${LICH[loai]}`}><span>{children}</span><span className="font-medium opacity-80">{haiDong}</span></span>;
  return <span title={title} className={`inline-flex h-[22px] items-center whitespace-nowrap rounded-[2px] px-2 text-xs font-semibold leading-none tabular-nums ${LICH[loai]}`}>{children}</span>;
}

/** U03 (mockup `.ket`): chip tròn Kết quả PA không chấm — tiến bộ xanh · một phần / không đổi vàng · kém đỏ · chưa đủ dữ liệu xám (`OUTCOME_TONE`). */
const KET_PA: Record<string, string> = { ok: 'bg-ok-bg text-ok', warn: 'bg-soon-bg text-soon', danger: 'bg-bad-bg text-bad', muted: 'bg-muted-bg text-dim' };
export function NhanKetPa({ tone, children }: { tone: string; children: ReactNode }) {
  return <span className={`inline-flex h-6 items-center whitespace-nowrap rounded-full px-2.5 text-[13px] font-semibold ${KET_PA[tone] ?? KET_PA.muted}`}>{children}</span>;
}

/** HSL-THUONG (mockup `.vien`): viên trạng thái Case — chữ + nền nhạt + viền trong (không chỉ màu); tông theo `TrangThai` chung. */
const VIEN_CASE: Record<string, string> = {
  'dang-lam': 'bg-[rgb(var(--doing-bg-rgb))] text-doing shadow-[inset_0_0_0_1px_color-mix(in_srgb,currentColor_35%,transparent)]',
  'can-lam': 'bg-soon-bg text-soon shadow-[inset_0_0_0_1px_rgb(var(--soon-line-rgb))]',
};
export function NhanVienCase({ tt, title, children }: { tt: string; title?: string; children: ReactNode }) {
  if (tt === 'qua-han') return <BadgeHan muc="qua" title={title}>{children}</BadgeHan>;   // BADGE-QUA-HAN XM-1 (PTA 15/11)
  return <span title={title} className={`inline-flex h-6 items-center justify-self-start whitespace-nowrap rounded-full px-2.5 text-[13px] font-semibold ${VIEN_CASE[tt] ?? 'bg-muted-bg text-dim shadow-[inset_0_0_0_1px_var(--line-strong)]'}`}>{children}</span>;
}

export type ToneNhan = 'ok' | 'done' | 'bad' | 'late' | 'soon' | 'doing' | 'muted';

/** Nhóm 3 (V5): viên nền xám nhạt + chấm màu đầu (`CHAM`) cho TRẠNG THÁI. V22 (chủ SP 14/11, PTA rà #1649): tông báo hạn / việc chờ — `late` quá hạn, `soon` sắp hạn / chờ — CHỈ MÀU, không chấm, không biểu tượng. */
const CHAM = "gap-1.5 before:h-[7px] before:w-[7px] before:shrink-0 before:rounded-full before:bg-current before:content-['']";
const NHAN: Record<ToneNhan, string> = {
  ok: `bg-[color:var(--surface-2)] text-ok ${CHAM}`, done: `bg-[color:var(--surface-2)] text-dim ${CHAM}`, bad: `bg-bad-bg text-bad ${CHAM}`,
  late: 'bg-late-bg text-late', soon: 'bg-soon-bg text-soon',
  doing: `bg-[color:var(--surface-2)] text-doing ${CHAM}`, muted: `bg-[color:var(--surface-2)] text-dim ${CHAM} before:!bg-slate-600`,
};



/** Bảng trạng thái → tone ở shared (PR-GVb U01) — re-export để chỗ gọi cũ (`KhoiNo`) không đổi import. */
export { TONE_TRANG_THAI };

/**
 * MỘT BADGE = MỘT TRẠNG THÁI NGẮN (≤ 3 từ + số; B-1). Xanh dương = đang chạy · xám = chờ (`TONE_TRANG_THAI`, OV-15a bỏ tím) · vàng = cần chú ý ·
 * xám = chưa bắt đầu, thông tin · xanh lá = ổn · đỏ = chỉ SOS 3 và "Chưa đạt" · đỏ cam = quá hạn (V22: chỉ màu + chữ, không biểu tượng) · viền đứt (`dut`) = số tạm.
 * Có `onClick` thì là nút (≥ 28px cao; điện thoại nới vùng bấm ẩn lên 44px — PR-HK1 K3); không thì chỉ là chữ.
 */
export function Nhan({ tone, dut, title, onClick, cham = true, children }: {
  tone: ToneNhan; dut?: boolean; title?: string; onClick?: () => void;
  /** V22 (PTA rà #1649): false = badge đếm việc chờ / hạn (vd badge lớp "21 bài chờ chấm") — chỉ màu, không chấm đầu. */ cham?: boolean;
  children: ReactNode;
}) {
  const cls = `${CHIP_TRON} ${NHAN[tone]} ${dut ? 'bg-transparent border-dashed !border-current' : ''} ${cham ? '' : 'before:!content-none'}`;
  if (onClick) {
    return (
      <button type="button" title={title} onClick={onClick} className={`${cls} relative min-h-[28px] hover:brightness-125 max-sm:after:absolute max-sm:after:-inset-y-3 max-sm:after:inset-x-0 max-sm:after:content-['']`}>{children}</button>
    );
  }
  return <span title={title} className={cls}>{children}</span>;
}

/**
 * CHIP VIỆC CỦA LỚP (GD-6, lời 35, mockup ② `.b-lop`): MỘT thành phần cho đầu hồ sơ lớp và hộp lớp ở Học viên & Lớp — "loại · số", màu theo luật
 * badge (`toneBadgeLop`), không chấm; bấm được thì "›" (đổi trang / mở việc). `nhan` thay chữ khi nơi vẽ cần nói rõ phạm vi ("Quá hạn của lớp · 15").
 */
export function ChipBadgeLop({ x, nhan, onClick }: { x: { key: string; nhan: string; title?: string; tone: 'danger' | 'warn' | 'info' | 'wait' | 'muted' }; nhan?: string; onClick?: () => void }) {
  return (
    <Nhan tone={toneBadgeLop(x)} cham={false} title={x.title} onClick={onClick}>
      {nhan ?? x.nhan}{onClick && <span aria-hidden className="ml-1 font-bold">›</span>}
    </Nhan>
  );
}

/** Badge hộp lớp → tone `Nhan`; "n việc quá hạn" là chữ cam (OV-15a; V22 không biểu tượng), không chip đỏ. */
export function toneBadgeLop(x: { key: string; tone: 'danger' | 'warn' | 'info' | 'wait' | 'muted' }): ToneNhan {
  return x.key === 'qua-han' ? 'late' : toneNhanTuBadge(x.tone);
}

/** Tone của luật badge hộp lớp (`badgeLop`) → tone `Nhan`: đỏ · vàng · xanh dương · xám (chờ, OV-15a). */
export function toneNhanTuBadge(t: 'danger' | 'warn' | 'info' | 'wait' | 'muted'): ToneNhan {
  return t === 'danger' ? 'bad' : t === 'warn' ? 'soon' : t === 'info' ? 'doing' : 'muted';
}

/**
 * DẤU "DƯỚI KỲ VỌNG / CHƯA ĐẠT" cạnh một con số — OV-15a (C05): ✗ trơn SVG (không ▾, không vòng tròn), cùng màu chữ. Không chỉ dựa vào màu.
 */
export function DauDuoi() {
  return <span className="mr-1 inline-flex align-middle" style={{ marginTop: -2 }}><IconKhong size={11} /></span>;
}

/** OV-12e: "n quá hạn" ở đầu panel số liệu — SỐ ĐẾM tổng: chữ đỏ, không badge (BADGE-QUA-HAN mục 4). */
export function ChipSoQuaHan({ n }: { n: number }) {
  return <span className="inline-flex shrink-0 items-center whitespace-nowrap text-[13px] font-semibold tabular-nums text-late">{t('{n} quá hạn', { n })}</span>;
}
/**
 * MỘT nhãn hạn (chủ SP 24/11): CHỈ ngày dd/mm/yy ở MỌI trang (K7, PR-39 — không phụ thuộc vùng `HanNgan`), màu chữ đỏ quá hạn · vàng hôm nay → còn ≤ 2 ngày · xa hơn chữ phụ. Mức ở MỘT chỗ: `mucHan`.
 */
/** PR-62 (K8): panel của việc ĐÃ XONG — hạn trong panel vẽ thường (không đỏ / ⚠); `PanelViec` bọc khi `it.xong`, kèm hạn của chính việc đó
 *  (ô Hạn đầu panel Case đọc hạn này, không đọc hạn "việc tiếp" của Case). */
export const HanViecXong = createContext<{ han: string | null } | null>(null);
export function ChipHan({ loai, han, gio, ky, chuThuong = false }: { loai: DeadlineKind; han: string | null; /** N326: giờ của hạn. */ gio?: string | null;
  /** N469: kỳ của PA 4 tuần (chữ kỳ ở tooltip). */ ky?: PaKy | null;
  /** Giữ cho chỗ gọi cũ — mọi nơi nay chỉ ngày tô màu. */
  chuThuong?: boolean;
  /** Giữ cho chỗ gọi cũ (viên xám cột hạn) — NHẸ HƠN: hạn không còn là viên, cùng dáng chữ. */
  vien?: boolean }) {
  const { homNay, gioNay } = useNgayNghiepVu();
  const xong = !!useContext(HanViecXong);
  if (!han) return null;
  const v = deadlineView({ kind: loai, due: han, today: homNay, ky });
  const muc = xong || loai === 'du-kien-ket-thuc' ? 'xa' : mucHan(han, homNay, gio, gioNay);
  return (
    <span title={xong ? undefined : v.text} className={`inline-flex min-h-[22px] shrink-0 items-center whitespace-nowrap text-[13px] tabular-nums ${LOP_MUC_HAN[muc]}`}>
      <DauHan muc={muc} /><span>{ngayNgan(han)}<GioHan gio={gio} /></span>
    </span>
  );
}

/** Chip kỹ năng (R · W1 …) — cùng kiểu chip ô nhỏ của khung V5 (`.ky`); hồ sơ GV + Tổng quan GV. */
export const ChipKy = ({ k }: { k: string }) => (
  <span className="inline-flex h-5 min-w-6 items-center justify-center rounded bg-[color:var(--accent-soft)] px-1.5 text-xs font-bold tabular-nums text-[color:var(--accent)]">{k}</span>
);

/**
 * Badge tab Công việc — AUDIT-UI B3 (chủ SP 08/11, mockup `thiet-ke/2026-11-08-audit-ui-mockup.html` `.bd`): số dòng cần làm ngay (quá hạn + gần hạn, N148), như badge
 * menu V13; đỏ khi có quá hạn, vàng khi chỉ gần hạn; 0 → không vẽ. Rê chuột / trình đọc màn: "4 quá hạn trong 7 việc" (màu không mang nghĩa một mình).
 */
export const chuBadgeTab = (b: BadgeTab) => {
  const phan = [b.quaHan ? t('{n} quá hạn', { n: b.quaHan }) : null, b.ganHan ? t('{n} gần hạn', { n: b.ganHan }) : null].filter(Boolean).join(', ');
  return b.yeuCau ? t('{phan} trong {n} yêu cầu', { phan, n: b.n }) : t('{phan} trong {n} việc', { phan, n: b.n });
};
/** N590: SỐ CẠNH TIÊU ĐỀ / TAB — mỗi số một viên tròn nhỏ nền nhạt (cao 18), chỉ đếm; dùng ở `HangTab` (`so`), tiêu đề khối, tab Chấm Speaking. Quá hạn: `BadgeTabSo` (viên đỏ). Tên cũ giữ cho chỗ gọi. */
export const BadgeMo = ({ so, chu }: { so: ReactNode; chu?: string }) => (
  <span title={chu} className="so-dem">{so}</span>
);
const BADGE_TAB = 'inline-flex h-[22px] min-w-[22px] shrink-0 items-center justify-center rounded-full border px-1.5 text-xs font-bold tabular-nums';
const BADGE_DO = 'border-[rgb(var(--late-line-rgb))] bg-late-bg text-late';
export function BadgeTabSo({ b }: { b: BadgeTab }) {
  /* GD-4a (chủ SP lời 33) → V22 (chủ SP 14/11 "Có, đỏ như mọi nơi"): tab Chấm Speaking — số = số bài; có bài quá hạn → badge ĐỎ như mọi badge,
     không thì viên MỜ đếm bài. Không biểu tượng. Vẫn không cộng vào badge menu / chuông (lời 33). */
  if (b.bai) {
    if (!b.bai.n) return null;
    const chu = b.bai.quaHan ? t('{n} bài, {q} quá hạn', { n: b.bai.n, q: b.bai.quaHan }) : t('{n} bài', { n: b.bai.n });
    /* AUDIT-2111 B2-07 (N63): badge đỏ = số bài QUÁ HẠN (cùng nghĩa "cần làm ngay" như tab khác), tổng bài ở `title`; không quá hạn → viên mờ tổng bài. */
    const so = <><span aria-hidden>{b.bai.quaHan || b.bai.n}</span><span className="sr-only">{chu}</span></>;
    return b.bai.quaHan ? <span title={chu} className={`${BADGE_TAB} ${BADGE_DO}`}>{so}</span> : <BadgeMo so={so} chu={chu} />;
  }
  if (!b.so) return null;
  return (
    <span title={chuBadgeTab(b)} className={`${BADGE_TAB} ${b.quaHan ? BADGE_DO : 'border-[rgb(var(--soon-line-rgb))] bg-soon-bg text-soon'}`}>
      <span aria-hidden>{b.so}</span><span className="sr-only">{chuBadgeTab(b)}</span>
    </span>
  );
}
