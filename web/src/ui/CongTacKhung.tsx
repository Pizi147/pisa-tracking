import { BoLocDoan, ChonDangNut } from './ui.tsx';
import { t } from '@shared/i18n/index.ts';

/**
 * CÔNG TẮC HAI KHUNG (MH4, K4-05, Q3, Q8) — `Fast Track · Lớp thường` (Test) hoặc `Tất cả · Fast Track · Lớp thường` (Công việc).
 * Một khung một bộ môn: không trộn môn hai khung (MH5). Nhớ theo máy VÀ theo người (localStorage, khoá `.u{userId}` — PR-S6F-b Q7: máy chung,
 * demo đổi vai; bọc try/catch — trang vẫn chạy khi không đọc được); tham số `loai` trên đường dẫn thắng (nơi gọi đọc URL trước `khungDaNho`).
 * Phạm vi người xem chỉ có một khung → không vẽ gì (UX-2: theo phạm vi, không theo dữ liệu trang; khung rỗng ghi "· 0").
 */
export type KhungLoc = 'ft' | 'thuong' | 'tat-ca';
type Trang = 'lich-test' | 'ke-hoach-test' | 'diem-theo-lop' | 'cong-viec' | 'hoc-vien-lop' | 'tong-quan' | 'phan-tich-gv';

/** Người đang đăng nhập — `SessionProvider` đặt mỗi khi phiên đổi; một chỗ cho mọi trang dùng công tắc. */
let nguoiDung: number | null = null;
/** PR-OV2a: bộ lọc nhớ THEO TỪNG VAI khi đổi góc nhìn — hậu tố `.v{vai}` cho mọi khoá nhớ theo người (khung, chi nhánh, Lịch Test). */
let hauToVai = '';
/** UX-2 (5): khung có lớp trong phạm vi người xem (phiên) — công tắc hiện theo đây, không theo dữ liệu trang. null = chưa biết (theo `dem`). */
let khungCuaPhamVi: { ft: boolean; thuong: boolean } | null = null;
export const datNguoiDungKhung = (id: number | null, gocNhin: string | null = null, khung: { ft: boolean; thuong: boolean } | null = null) => {
  nguoiDung = id; hauToVai = gocNhin ? `.v${gocNhin}` : ''; khungCuaPhamVi = khung;
};
/** Phạm vi người xem có cả hai khung — trang không được ép bỏ khung đang rỗng (công tắc vẫn hiện, ghi "· 0"). */
export const phamViCoHaiKhung = () => !!khungCuaPhamVi?.ft && !!khungCuaPhamVi.thuong;
export const hauToGocNhin = () => hauToVai;
const khoa = (trang: Trang) => `pisa.khung.${trang}${nguoiDung ? `.u${nguoiDung}` : ''}${hauToVai}`;
const hopLe = (v: unknown): v is KhungLoc => v === 'ft' || v === 'thuong' || v === 'tat-ca';

export function khungDaNho(trang: Trang): KhungLoc | null {
  try {
    const v = localStorage.getItem(khoa(trang));
    return hopLe(v) ? v : null;
  } catch { return null; }
}
export function nhoKhung(trang: Trang, k: KhungLoc) {
  try { localStorage.setItem(khoa(trang), k); } catch { /* không lưu được thì thôi — lần sau về mặc định */ }
}

export function CongTacKhung({ trang, value, onChange, dem, coTatCa = false, kieu = 'doan', chuTatCa, v8, giuSo }: {
  trang: Trang; value: KhungLoc; onChange: (k: KhungLoc) => void;
  /** Số hiện cạnh tên khung (lớp, việc…); khung có số 0 coi như không có dữ liệu. */
  dem?: Partial<Record<KhungLoc, number>>;
  coTatCa?: boolean;
  /** `chon` = ô chọn "Loại lớp: …" (Học viên & Lớp, K1 — không có hai chữ "Tất cả" cạnh nhau); `chip` = chip rời (Lịch tuần V5, dieu-chinh-cuoi khu a); mặc định phân đoạn. */
  kieu?: 'doan' | 'chon' | 'chip';
  /** `chon` không tiền tố "Loại lớp:" — mục đầu là chữ này (Công việc V8: "Mọi khung"), mục sau "Fast Track n". */
  chuTatCa?: string;
  /** V8 (mockup v8 `.doan`): nút đoạn liền cao 36 (375: 44 full bề rộng), mục chọn viền + chữ đậm (N589) — `BoLocDoan v8`. */
  v8?: boolean;
  /** GD-11a (⑦ A6): 375 vẫn hiện số sau tên — Fast Track 1. */
  giuSo?: boolean;
}) {
  /* SUA-NHO-UI U2 (chủ SP 30/10 "làm hết cả thể"): MỌI kiểu (đoạn · chip · ô chọn) gọn "Fast Track 4" — số sau tên, không "·", không đơn vị. */
  /* UX-2 (5): hiện theo lớp trong phạm vi người xem; chưa biết phạm vi thì theo dữ liệu đang xem như cũ. */
  /* KIEM-TAY-1011: khung ngoài phạm vi dạy nhưng trang có dữ liệu (GV S chỉ dạy FT thấy lớp thường có MT0 S — #1285) vẫn hiện, không thì không vào được. */
  const coDuLieu = khungCuaPhamVi ? (['ft', 'thuong'] as const).filter((k) => khungCuaPhamVi![k] || (dem?.[k] ?? 0) > 0) : (['ft', 'thuong'] as const).filter((k) => (dem?.[k] ?? 1) > 0);
  if (coDuLieu.length < 2) return null;
  if (kieu === 'chon') {
    const chu = (ten: string, k: KhungLoc) => (dem?.[k] != null ? `${ten} ${dem[k]}` : ten);
    if (chuTatCa) return (
      <ChonDangNut className="max-sm:w-full" aria-label={t('Khung lớp')} value={value}
        onChange={(e) => { const k = e.target.value as KhungLoc; nhoKhung(trang, k); onChange(k); }}>
        <option value="tat-ca">{chuTatCa}</option>
        <option value="ft">{chu('Fast Track', 'ft')}</option>
        <option value="thuong">{chu(t('Lớp thường'), 'thuong')}</option>
      </ChonDangNut>
    );
    return (
      <select className="field h-8 w-auto !py-0 text-xs max-sm:min-h-[44px] max-sm:w-full" aria-label={t('Loại lớp')} value={value}
        onChange={(e) => { const k = e.target.value as KhungLoc; nhoKhung(trang, k); onChange(k); }}>
        {coTatCa && <option value="tat-ca">{t('Loại lớp: {loai}', { loai: chu(t('Tất cả'), 'tat-ca') })}</option>}
        <option value="ft">{t('Loại lớp: {loai}', { loai: chu('Fast Track', 'ft') })}</option>
        <option value="thuong">{t('Loại lớp: {loai}', { loai: chu(t('Lớp thường'), 'thuong') })}</option>
      </select>
    );
  }
  if (kieu === 'chip') {
    const muc: [KhungLoc, string][] = [...(coTatCa ? [['tat-ca', t('Tất cả')] as [KhungLoc, string]] : []), ['ft', 'Fast Track'], ['thuong', t('Lớp thường')]];
    return (
      <span className="inline-flex flex-wrap items-center gap-2" role="group" aria-label={t('Khung lớp')}>
        {muc.map(([k, ten]) => (
          <button key={k} type="button" aria-pressed={value === k} onClick={() => { nhoKhung(trang, k); onChange(k); }}
            className={`h-8 whitespace-nowrap rounded-full border px-3 text-[13px] max-sm:h-11 ${value === k
              ? 'border-[color:var(--accent)] bg-[color:var(--accent-soft)] font-semibold text-[color:var(--accent)]'
              : 'border-[color:var(--line-strong)] font-medium bg-[color:var(--surface)] text-slate-300 hover:text-slate-100'}`}>
            {ten}{dem?.[k] != null && k !== 'tat-ca' && <span className="ml-1.5 tabular-nums opacity-80">{dem[k]}</span>}
          </button>
        ))}
      </span>
    );
  }
  return (
    <BoLocDoan<KhungLoc> ariaLabel={t('Khung lớp')} value={value} v8={v8} giuSo={giuSo}
      onChange={(k) => { nhoKhung(trang, k); onChange(k); }}
      /* SUA-NHO-UI U2 (chủ SP 30/10): đoạn gọn "Fast Track 4" mọi màn — số đứng sau tên, không đơn vị. */
      muc={[
        ...(coTatCa ? [{ key: 'tat-ca' as const, nhan: t('Tất cả'), so: dem?.['tat-ca'] ?? null }] : []),
        { key: 'ft', nhan: 'Fast Track', so: dem?.ft ?? null },
        { key: 'thuong', nhan: t('Lớp thường'), so: dem?.thuong ?? null },
      ]} />
  );
}
