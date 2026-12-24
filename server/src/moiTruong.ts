/**
 * MỘT NƠI ĐỌC BIẾN MÔI TRƯỜNG của bản chính. Nơi khác không đọc thẳng process.env cho các biến này.
 * Tên biến là hợp đồng với TRIEN_KHAI.md — đổi tên ở đây thì sửa TRIEN_KHAI.md cùng commit.
 */
import path from 'node:path';

/** Cờ `BAN_CHINH=1` được đặt TƯỜNG MINH (trên Netlify, `netlify/functions/api.ts` tự đặt). */
export function coCoBanChinh(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.BAN_CHINH === '1';
}

/**
 * CHẾ ĐỘ BẢN CHÍNH: có cờ, HOẶC đang nối Turso. Máy chủ nối Turso (ví dụ `npm run dev` trong cửa sổ PowerShell còn biến
 * Turso của TRIEN_KHAI mục 7/10) KHÔNG BAO GIỜ được mở các đường của bản demo — đăng nhập không mật khẩu, đổi ngày giả,
 * lộ mật khẩu mặc định — trên dữ liệu thật (rà soát 22/09). Các chốt cần phân biệt database thử với bản chính khi CÓ
 * Turso (seed, thu-turso) thì dùng `coCoBanChinh`, không dùng hàm này.
 */
export function laBanChinh(env: NodeJS.ProcessEnv = process.env): boolean {
  return coCoBanChinh(env) || !!env.TURSO_DATABASE_URL?.trim();
}

/**
 * K11-06 (rà 16/12): các đường demo ("Vào nhanh" không mật khẩu, đổi ngày giả, mật khẩu admin mặc định ở /auth/info) mở CHỈ khi bật rõ — cờ `VAO_NHANH=1`,
 * hoặc CSDL là dữ liệu demo (`npm run seed` ghi dấu `du_lieu_demo`, `laDuLieuDemo`). Bản chép dữ liệu thật chạy ở máy: tắt, trừ khi đặt cờ. Bản chính: không bao giờ.
 */
export function moDuongDemo(laDuLieuDemo: () => boolean, env: NodeJS.ProcessEnv = process.env): boolean {
  return !laBanChinh(env) && (env.VAO_NHANH === '1' || laDuLieuDemo());
}

export type CauHinhDb =
  | { kieu: 'file'; duongDan: string }
  | { kieu: 'turso'; url: string; authToken: string };

export function cauHinhDb(env: NodeJS.ProcessEnv = process.env, macDinh = ''): CauHinhDb {
  const url = env.TURSO_DATABASE_URL?.trim();
  if (url) {
    /* Thiếu "libsql://" thì libsql KHÔNG báo lỗi mà lặng lẽ mở/tạo một FILE cục bộ mang tên máy chủ (đã thử 22/09) —
       init-ban-chinh sẽ báo "Xong" trên một file trong thư mục dự án. */
    if (!/^(libsql|https?|wss?|file):/i.test(url)) {
      throw new Error('TURSO_DATABASE_URL phải bắt đầu bằng libsql:// (copy nguyên dòng URL trên trang Turso) — không kết nối.');
    }
    const authToken = env.TURSO_AUTH_TOKEN?.trim();
    if (!authToken) throw new Error('Có TURSO_DATABASE_URL nhưng thiếu TURSO_AUTH_TOKEN — không kết nối.');
    return { kieu: 'turso', url, authToken };
  }
  return { kieu: 'file', duongDan: env.PISA_DB || macDinh || path.resolve('data', 'pisa-demo.sqlite') };
}

/** Đợt 19 (N385): đọc thẳng Turso một lượt mạng mỗi câu (platform/docTurso.ts). `DOC_THANG=0` → trở về đường libsql cũ, không cần sửa mã. */
export function docThang(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.DOC_THANG !== '0';
}
/** Đợt 21 (N399): thao tác ghi gộp nhiều câu mỗi lượt mạng (platform/giaoDichGop.ts). `GHI_GOP=0` → trở về giao dịch libsql từng câu, không cần sửa mã. */
export const ghiGopBat = (env: NodeJS.ProcessEnv = process.env): boolean => env.GHI_GOP !== '0';

/** Tên máy chủ của URL database (viết thường). Dùng để so NGUYÊN tên, không so "có chứa". */
export function tenMayChuDb(url: string): string {
  try { return new URL(url.replace(/^libsql:/, 'https:')).hostname.toLowerCase(); } catch { return ''; }
}

/**
 * Tên máy chủ có dạng database BẢN CHÍNH (`pisatracking-<tổ chức>…`, KHÔNG có `-demo-`)? Tên thật chủ sản phẩm đặt 22/09:
 * bản chính `pisatracking`, bản thử `pisatracking-demo` — tên bản chính nằm trọn trong tên bản thử, nên luôn so phần đầu.
 */
export function laTenDbBanChinh(url: string): boolean {
  const ten = tenMayChuDb(url);
  return ten.startsWith('pisatracking-') && !ten.startsWith('pisatracking-demo-');
}

/** Một dòng cho người chạy lệnh ghi dữ liệu thấy ngay đích là database nào — dán nhầm URL là thấy trước khi ghi. */
export function moTaDichDb(url: string): string {
  const ten = tenMayChuDb(url);
  if (laTenDbBanChinh(url)) return `database BẢN CHÍNH — dữ liệu thật (${ten})`;
  if (ten.startsWith('pisatracking-demo-')) return `database THỬ (${ten})`;
  return `KHÔNG RÕ — tên không bắt đầu bằng pisatracking- hay pisatracking-demo- (${ten || url.split(/[?#]/)[0]}). Kiểm lại URL`;
}

/**
 * Cho `npm run seed` (XOÁ SẠCH rồi dựng demo) chạy vào Turso? Chỉ khi biến cho phép là NGUYÊN tên máy chủ của
 * database đang trỏ tới. Lý do (22/09): tên bản chính `pisatracking` nằm trọn trong tên bản thử
 * `pisatracking-demo`, nên so "có chứa" sẽ để lọt bản chính. Tên máy chủ kiểu bản chính thì LUÔN từ chối, bất kể biến
 * cho phép — dán nhầm tên bản chính vào biến cũng không xoá được bản chính.
 */
export function choPhepSeedTurso(url: string, choPhep: string | undefined): boolean {
  if (laTenDbBanChinh(url)) return false;
  const ten = tenMayChuDb(url);
  return !!ten && !!choPhep && ten === choPhep.trim().toLowerCase();
}

/**
 * Cho `npm run migrate` (nâng cấp schema, GIỮ dữ liệu) chạy vào Turso? Cùng luật "nguyên tên máy chủ" như seed, nhưng
 * KHÔNG chặn tên bản chính — sau mỗi bản mới cần đổi schema, chính database bản chính phải nâng cấp được (có sao lưu trước).
 */
export function choPhepMigrateTurso(url: string, choPhep: string | undefined): boolean {
  const ten = tenMayChuDb(url);
  return !!ten && !!choPhep && ten === choPhep.trim().toLowerCase();
}

/**
 * P14 DICH (N19): cấu hình nút "Dịch". Khoá OpenAI chỉ đọc ở đây, KHÔNG in ra log / phản hồi. Không khoá hoặc `DICH_TAT=1` → tắt.
 * `DICH_GIA` (`1` = bản dịch giả, `loi` = luôn lỗi) chỉ cho dev / ảnh chụp — bản chính bỏ qua.
 */
export type CauHinhDich = { bat: boolean; khoa: string; model: string; tranNgay: number; tranNguoi: number; gia: '' | '1' | 'loi' };

export function cauHinhDich(env: NodeJS.ProcessEnv = process.env): CauHinhDich {
  const so = (v: string | undefined, macDinh: number) => { const n = Number(v); return Number.isInteger(n) && n >= 0 && v?.trim() ? n : macDinh; };
  const gia = !laBanChinh(env) && (env.DICH_GIA === '1' || env.DICH_GIA === 'loi') ? env.DICH_GIA : '';
  const khoa = env.OPENAI_API_KEY?.trim() ?? '';
  return {
    bat: env.DICH_TAT !== '1' && (!!khoa || !!gia),
    khoa,
    model: env.DICH_MODEL?.trim() || 'gpt-6-luna',
    tranNgay: so(env.DICH_TRAN_NGAY, 300),
    tranNguoi: so(env.DICH_TRAN_NGUOI, 50),
    gia,
  };
}

/**
 * S5 PR 2 (L44): Web Push. Khoá VAPID chỉ đọc ở đây (chủ SP đặt trên Netlify khi deploy), KHÔNG in ra log / phản hồi.
 * Thiếu một trong ba biến (khoá công khai, khoá riêng, `VAPID_SUBJECT` = `mailto:…` hoặc `https://…`) → tắt: không gửi, web ẩn chỗ bật.
 */
export type CauHinhDay = { bat: boolean; khoaCong: string; khoaRieng: string; chuDe: string };
export function cauHinhDay(env: NodeJS.ProcessEnv = process.env): CauHinhDay {
  const khoaCong = env.VAPID_PUBLIC_KEY?.trim() ?? '';
  const khoaRieng = env.VAPID_PRIVATE_KEY?.trim() ?? '';
  const chuDe = env.VAPID_SUBJECT?.trim() ?? '';
  return { bat: !!khoaCong && !!khoaRieng && /^(mailto:|https:\/\/)/.test(chuDe), khoaCong, khoaRieng, chuDe };
}

/**
 * Đợt 15 (N368 ②): thư gửi từ Gmail của trung tâm. Khoá ứng dụng chỉ đọc ở đây (chủ SP đặt trên Netlify), KHÔNG in ra log / phản hồi.
 * Google hiện khoá theo nhóm 4 chữ → bỏ khoảng trắng. Thiếu một trong hai biến → tắt.
 * `MAIL_GIA` (`1` = giữ thư trong bộ nhớ, `loi` = luôn lỗi) chỉ cho dev / phép kiểm / ảnh chụp — bản chính bỏ qua.
 */
export type CauHinhThu = { bat: boolean; nguoiGui: string; khoa: string; gia: '' | '1' | 'loi' };
export function cauHinhThu(env: NodeJS.ProcessEnv = process.env): CauHinhThu {
  const nguoiGui = env.MAIL_USER?.trim() ?? '';
  const khoa = env.MAIL_APP_PASSWORD?.replace(/\s+/g, '') ?? '';
  const gia = !laBanChinh(env) && (env.MAIL_GIA === '1' || env.MAIL_GIA === 'loi') ? env.MAIL_GIA : '';
  return { bat: !!gia || (!!nguoiGui && !!khoa), nguoiGui, khoa, gia };
}

/** Địa chỉ web cho nút trong thư — Netlify đặt sẵn biến `URL` (địa chỉ chính của site). Không có / không phải http(s) → rỗng: thư bỏ nút. */
export function diaChiWeb(env: NodeJS.ProcessEnv = process.env): string {
  const u = env.URL?.trim().replace(/\/+$/, '') ?? '';
  return /^https?:\/\/[^\s/]+/.test(u) ? u : '';
}
