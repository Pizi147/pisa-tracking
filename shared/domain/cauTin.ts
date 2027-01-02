/**
 * ĐỢT 23 (N397), viết lại ở ĐỢT 92 (N629–N631, mẫu `thiet-ke/v82/chuong.html` ①): MỘT TIN = MỘT DÒNG của chuông. `cauDong` viết câu "ai làm gì, của HV nào" và hàng dưới lớp · nội dung · hạn;
 * `hangTrai` là từng HV khi trải tin nhiều HV; `gioDong` là giờ ở cột phải. Hộp chuông và tin góc màn dùng chung. Hàm thuần, web chạy.
 * Tách việc / HV / lớp từ tiêu đề máy chủ vẫn qua `truongTin`; tiêu đề không khớp mẫu nào thì hiện nguyên chữ, không bỏ tin.
 */
import { dich, t } from '../i18n/index.ts';
import { tenDotBcPh } from './baoCaoPh.ts';
import { O_TRONG, ngayTheoGioVN, ngayNgan, gioVnHm } from './display.ts';
import { tuanLich } from './hienThiNgay.ts';
import { NHAN_LOAI_VIEC, nhomNgayTin, truongTin } from './chuong.ts';
import { THU_NGAN } from './chuyenLop.ts';
import { tenGon } from './congViecNhe.ts';
import { bacNgan } from './yThuc.ts';
import { tenMonNgan } from './normal.ts';
import { duongHoSoHocVien, type ThongBaoRow } from './duongHoSo.ts';
import { NHAN_O_DOI, type LoaiTinChuong, type MucDoi, type TinDoc } from './tinChuong.ts';

export type BieuTuongTin = 'cong' | 'xong' | 'a_cong' | 'tam_giac' | 'quay' | 'dong_ho' | 'nguoi' | 'nguoi_bo' | 'dung' | 'lich' | 'bong_bong' | 'thu_muc' | 'doi' | 'tim' | 'tia' | 'hoi';
export type MauTin = 'nhan' | 'do' | 'la' | 'vang' | 'xam';
/** Một tin như `/notifications` và `tinMoi.ds` trả về. */
export type TinHien = TinDoc & ThongBaoRow & { id: number; title: string; body: string | null; dedup_key: string | null; created_at: string; read_at: string | null; danh_dau: number; theo_doi?: number };
/** Một dòng = một tin. `hv` = các HV của tin; `traiDuoc` = bấm thì mở từng HV tại chỗ. */
export type DongTin = { n: TinHien; hv: HvTin[]; traiDuoc: boolean };
export type MauDuoi = 'hom-nay' | 'qua';
/** `duoi` = hàng dưới: mỗi ô tối đa một mẩu, thứ tự lớp · nội dung · hạn. */
/** `mui` = đoạn cuối của danh sách HV, chỗ đặt mũi tên trải. `trich` = lời người gõ, hiện trong ngoặc kép. */
export type CauTin = { dau: { chu: string; dam: boolean; mui?: boolean }[]; duoi: { o: 'lop' | 'nd' | 'han'; chu: string; mau?: MauDuoi }[]; loiNhan: string | null; trich: boolean; /** người câu bắt đầu bằng, khi tin do máy gửi (việc quá hạn: người giữ) */ nguoi?: string; bieuTuong: BieuTuongTin; mau: MauTin };
export type HangTin = { khoa: string; n: TinHien; ten: string; chu: string };

type HvTin = { khoa: string; ten: string; /** Các mẩu nội dung riêng của HV. */ chu?: string[]; /** Dòng mở chỗ riêng, khác đường của tin. */ duong?: string | null };
/** Thân tin do máy ghi, không phải chữ người gõ bắt đầu bằng "{". */
const laJson = (s: string): boolean => { try { return typeof JSON.parse(s) === 'object'; } catch { return false; } };
const docThan = (n: TinHien): any => { try { return JSON.parse(n.body ?? '') ?? {}; } catch { return {}; } };

/** HV của một tin: thân JSON của tin vắng Test / lượt chuyển lớp → cột `hv` → HV gắn với tin → tên trong tiêu đề ("2 HV: A, B"). Tin cũ không có gì thì rỗng. */
function hvCua(n: TinHien, homNay?: string): HvTin[] {
  const than = docThan(n);
  if (n.kind === 'vang_lop' && Array.isArray(than.em)) {
    return than.em.map((e: any) => ({ khoa: e.ten, ten: e.ten, chu: [`MT${e.mt}`, (e.kn ?? []).map((k: string) => tenMonNgan(null, k)).join(' '), e.huy ? t('vắng lần 2, đã huỷ') : t('dời sang {tuan}', { tuan: e.tuanMoi ? tuanLich(e.tuanMoi, homNay) : O_TRONG })].filter(Boolean) }));
  }
  if (n.kind === 'cl_luot' && Array.isArray(than.ds)) return than.ds.map((d: any) => ({ khoa: String(d.sid), ten: d.hv, chu: Object.values(d.tin ?? {}).flatMap((c) => String(c).split(' · ')) }));
  if (n.dedup_key?.startsWith('nguoi_nghi:') && Array.isArray(than.ds)) {   // Đợt 79c
    return than.ds.filter((d: any) => !d.an).map((d: any, i: number) => ({ khoa: String(i), ten: dich(d.ten), chu: String(d.chu).split(' · '), duong: d.duong }));
  }
  /* Đợt 79c: HV mới về TVV thì mỗi HV ghi lớp, mở hồ sơ HV đó. */
  if (n.hv?.length) return n.hv.map((h) => ({ khoa: String(h.id), ten: h.ten, ...(than.rieng?.[h.id] ? { chu: [than.rieng[h.id]] } : {}), ...(n.loai === 'tvv_moi' ? { ...(h.lop ? { chu: [h.lop] } : {}), duong: duongHoSoHocVien(h.id) } : {}) }));
  if (n.student_id && n.ten_hv) return [{ khoa: String(n.student_id), ten: n.ten_hv }];
  const ke = /(?:^| · )\d+ HV: (.+)$/.exec(n.title ?? '')?.[1].split(', ');
  /* Việc tay, việc của lớp: tin không gắn HV, tên HV là một đoạn đứng SAU tên việc ("Chuyển lớp · Trần Gia Hân"). Đoạn ngay sau nhãn sự kiện là tên việc, việc tay hay viết hoa từng chữ ("Việc mới · Họp Phụ Huynh"). */
  const [dau, ...sau] = (n.title ?? '').split(' · ');
  return (ke ?? sau.slice(DAU_SU_KIEN.test(dau) ? 1 : 0).filter(laTen).slice(0, 1)).map((ten, i) => ({ khoa: String(i), ten }));
}
/** Đoạn chữ là họ tên: 2–6 từ viết hoa chữ đầu, có dấu tiếng Việt ("Final Test" thì không). */
const laTen = (s: string): boolean => /^\p{Lu}\p{Ll}*(?: \p{Lu}\p{Ll}*){1,5}$/u.test(s) && /[^\x20-\x7e]/.test(s);

/** Tin gắn với lớp: máy chủ không trả `lop` (cột đó là lớp của HV) → lấy từ tiêu đề "… vào / tới lớp X (nữa)", "… · 3 HV · X", "… · HV · X". Không khớp thì để trống. */
function coLop(n: TinHien): TinHien {
  if (n.lop || (n.entity_type !== 'class' && n.loai !== 'nghi_hoc')) return n;   // HV nghỉ học đã rời lớp nên không còn lớp đang học
  const doan = n.title.split(' · '), cuoi = doan.pop()!, truoc = doan.pop();
  const lop = / lớp ([^·]+?)(?: nữa)?$/.exec(n.title)?.[1] ?? (truoc && (/^\d+ HV$/.test(truoc) || n.hv?.some((h) => h.ten === truoc)) ? cuoi : null);
  return lop ? { ...n, lop } : n;
}

/** Mỗi tin một dòng (N629), mới nhất trên cùng; chưa đọc không nhảy lên. */
export const dongTinChuong = (ds: readonly TinHien[]): DongTin[] => ds.map(coLop).sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id)
  .map((n) => { const hv = hvCua(n); return { n, hv, traiDuoc: hv.length > 1 }; });

const DAU: Record<LoaiTinChuong, [BieuTuongTin, MauTin]> = {
  giao: ['cong', 'nhan'], viec_moi: ['cong', 'nhan'], den_luot: ['cong', 'nhan'], con_xong: ['cong', 'nhan'], xin_han: ['lich', 'nhan'], chuyen_luot: ['cong', 'nhan'], cho_duyet: ['cong', 'nhan'],
  qua_han_toi: ['dong_ho', 'do'], sap_gio: ['dong_ho', 'vang'], hv_vao: ['nguoi', 'nhan'], sap_nhan: ['nguoi', 'nhan'], nx_speaking: ['bong_bong', 'nhan'], binh_luan: ['bong_bong', 'nhan'],
  khan: ['tia', 'do'], nhac_ten: ['a_cong', 'nhan'], yc_kq: ['xong', 'la'], tra_lai: ['quay', 'do'], da_sua_vp: ['xong', 'la'], sos: ['tam_giac', 'do'], xu_ly_vp: ['tam_giac', 'do'],
  head_duyet: ['xong', 'la'], tinh_hinh: ['hoi', 'nhan'], lam_lai_bg: ['quay', 'do'], loi_may: ['tam_giac', 'do'],
  bao_ph: ['xong', 'la'], xong: ['xong', 'la'], dung: ['dung', 'vang'], doi_nguoi: ['doi', 'nhan'], hop_kq: ['lich', 'nhan'], hop_doi: ['lich', 'nhan'], hop_huy: ['lich', 'vang'], qua_han: ['dong_ho', 'do'],
  vi_pham: ['tam_giac', 'do'], vp_doi: ['quay', 'vang'], hv_moi_lop: ['nguoi', 'nhan'], nghi_hoc: ['dung', 'do'], tam_dung: ['dung', 'vang'], quay_lai: ['nguoi', 'la'], case_dong: ['thu_muc', 'la'],
  hoc_tiep: ['nguoi', 'nhan'], co_bg: ['thu_muc', 'nhan'], bc_ph_dot: ['dong_ho', 'do'], bc_ph_han: ['dong_ho', 'vang'], tvv_moi: ['nguoi', 'nhan'], khong_toi: ['doi', 'nhan'], vang_test: ['nguoi_bo', 'vang'],
  cam_xuc: ['tim', 'nhan'], sua_xong: ['quay', 'nhan'], doi_viec: ['quay', 'nhan'], khac: ['cong', 'xam'],
};

/** Đoạn đầu tiêu đề chỉ nói lại loại tin (câu đã nói) → bỏ. Đoạn lạ thì giữ, thà thừa chữ còn hơn mất. */
const DAU_VIEC = ['Việc mới', 'Đến lượt bạn', 'Mọi việc con đã xong', 'Đề nghị hạn mới', 'Quá hạn', 'Chờ duyệt', 'Quá hạn duyệt', 'Đổi hạn', 'Khẩn cấp', 'Sắp tới giờ hạn', 'Có kết quả', 'Xong', 'Dừng', 'Dừng hẳn', 'Đã bỏ việc', 'Đổi người phụ trách', 'Đã hoàn tác giao việc', 'Việc về lại bạn',
  '.+ (?:trả lời bình luận|bình luận|nhắc bạn trong bình luận|đã thả \\S+(?: xúc)?|đã sửa kết quả(?: thi thật)?|đã bỏ hoàn thành|đã xong|đã xoá việc)'];
const DAU_HV = ['Vi phạm mới', 'Nhắc nhở', 'Nhắc nhở mới', 'Yêu cầu xử lý', 'Cần xử lý', 'Không xử lý vi phạm', 'Vi phạm bị trả lại', 'Lần xử lý bị trả lại', 'Cần làm lại bàn giao', 'HV mới', 'Nhận xét Speaking chấm chéo', 'TVV hỏi tình hình học tập',
  'GVCN đã trả lời tình hình học tập', 'GV đã sửa', 'GV đã trả lời', 'GV đã xoá vi phạm', 'GVCN đã thu hồi', 'TVV đã rút yêu cầu', 'GVCN đã rút yêu cầu', 'Gửi lại, không sửa'];
const DAU_BO = new RegExp(`^(?:${[...DAU_VIEC, ...DAU_HV].join('|')})$`);
/** Nhãn sự kiện mà đoạn kế là tên việc, không phải HV. */
const DAU_SU_KIEN = new RegExp(`^(?:${[...DAU_VIEC, 'Việc (?:lặp lại|chính đã huỷ|chuyển sang .+)', 'Cập nhật(?: tiến độ)?', 'Đã huỷ', 'Đã sửa', 'Đổi kết quả', '.+ đã (?:sửa|đổi) .+'].join('|')})$`);
const DOAN_HAN = /^(?:hạn|trước|ghi nhận hoặc xử lý trước) (?:\d{2}:\d{2} )?(?:T\d |CN )?\d{2}\/\d{2}/;

type Tach = { dau: string; viec: string; hv: string | null; ghi: string | null };
/** Tiêu đề máy chủ → đoạn đầu (nguyên chữ) + việc + HV. `truongTin` tách HV và lớp; ở đây chỉ bỏ các đoạn câu đã nói. */
function tach(n: TinHien, tieuDe = n.title ?? ''): Tach {
  const title = tieuDe.replace(/^Việc được giao cho bạn: /, 'Việc mới · ')   // tin gửi trước Đợt 25
    .replace(/ — Tiếp tục hoặc Dừng hẳn$/, '').replace(/^Phối hợp (?:xong|dừng) · SOS · /, 'Xong · Phối hợp SOS · ');   // Đợt 42a: hết bước mà còn Case → "Phối hợp SOS đã xong"
  const doan = title.split(' · '), dau = doan[0];
  if (doan.length > 1 && (DAU_BO.test(dau) || ((n.loai === 'sua_xong' || n.loai === 'doi_viec') && / đã /.test(dau)))) doan.shift();   // Đợt 71c (K1-L06): "A đã sửa hạn, đổi phụ trách…" câu đầu đã nói
  let ghi: string | null = null;
  const con = doan.flatMap((d) => {
    if (DOAN_HAN.test(d) || /^ghi ["“]/.test(d) || d === n.ten_boi) return [];
    const g = /^(.+) ghi$/.exec(d); if (g) { ghi = g[1]; return []; }
    const h = n.ten_hv && d.startsWith(`${n.ten_hv} (`) ? /\((.+)\)$/.exec(d) : null;   // "HV (Thiếu BTVN)"
    return h ? [h[1], n.ten_hv!] : [d];
  });
  const x = truongTin({ kind: null, title: ['Tin', ...con].join(' · '), ten_hv: n.ten_hv, lop: n.lop });
  return { dau, viec: con.length && x.viec !== x.loai ? x.viec : '', hv: x.hv, ghi };
}

const HAN_TRONG_CHU = /(?:hạn|trước|hạn mới:|hạn sớm hơn,) (?:(\d{2}:\d{2}) )?(?:T\d |CN )?(\d{2})\/(\d{2})(?:\/(\d{2,4}))?(?: (\d{2}:\d{2}))?/i;   // giờ đứng trước ngày, hoặc sau ngày (`hanTin`)
/** Thân là lời người gõ → không dò hạn trong đó. */
const THAN_LA_LOI: ReadonlySet<LoaiTinChuong> = new Set(['nhac_ten', 'binh_luan', 'xin_han', 'tra_lai', 'da_sua_vp', 'vp_doi', 'lam_lai_bg', 'loi_may', 'yc_kq']);
function hanCua(n: TinHien): { ngay: string; gio: string | null } | null {
  const khoa = /^sap-gio:.*(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})/.exec(n.dedup_key ?? '');
  if (khoa) return { ngay: khoa[1], gio: khoa[2] };
  const m = HAN_TRONG_CHU.exec(n.title ?? '') ?? (THAN_LA_LOI.has(n.loai) ? null : HAN_TRONG_CHU.exec(n.body ?? ''));
  const gio = m?.[1] ?? m?.[5] ?? null;
  if (n.han) {   // cột hạn thường chỉ có ngày: giờ lấy ở chữ, khi chữ nói đúng ngày đó
    const ngay = n.han.slice(0, 10);
    return { ngay, gio: /[T ](\d{2}:\d{2})/.exec(n.han)?.[1] ?? (m && ngay.slice(5) === `${m[3]}-${m[2]}` ? gio : null) };
  }
  if (!m) return null;
  const ghi = ngayTheoGioVN(n.created_at) ?? '';
  /* Thiếu năm: năm của lúc gửi; tháng đã lùi quá nửa năm thì là năm sau (tin tháng 12, hạn tháng 1). */
  const nam = m[4] ? (m[4].length === 2 ? `20${m[4]}` : m[4]) : String(Number(ghi.slice(0, 4)) + (Number(ghi.slice(5, 7)) - Number(m[3]) > 6 ? 1 : 0));
  return { ngay: `${nam}-${m[3]}-${m[2]}`, gio };
}

/** Ký tự không hiện đứng ngay sau danh sách HV: `dam` đổi thành `mui`. */
const MUI = '\u2060';
const dam = (s: string): CauTin['dau'] => s.split('**').reduce<CauTin['dau']>((ra, x, i) => {
  const mui = x.startsWith(MUI) && ra.length > 0, chu = x.replace(MUI, '');
  if (mui) ra[ra.length - 1].mui = true;
  if (chu) ra.push({ chu, dam: i % 2 === 1 });
  return ra;
}, []);
const hoaDau = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Tuần bắt đầu của tin một hẹn (`viecHen.ts`, `tuyenLe.ts`): "Bắt đầu W2 JAN 2027" hoặc "{lớp} · bắt đầu W2 JAN · không tạo việc". */
const TUAN_HEN = /^bắt đầu (W\d [A-Z]{3}(?: \d{4})?)$/i;
const MA_LOP = /^[A-Z]{2} (?:[A-Z]{2,6} ){1,2}\d{1,4}$/;
/** Loại tin mà hạn còn có ích; việc đã xong, đã bỏ thì hàng dưới không ghi hạn. */
const CO_HAN: ReadonlySet<LoaiTinChuong> = new Set(['giao', 'viec_moi', 'den_luot', 'con_xong', 'khan', 'sap_gio', 'qua_han_toi', 'qua_han', 'cho_duyet', 'head_duyet', 'sos', 'xu_ly_vp', 'tinh_hinh', 'tra_lai', 'lam_lai_bg', 'bc_ph_dot', 'bc_ph_han', 'khac']);
/** Thân tin chỉ nói lại câu, hoặc nhắc cách dùng → không đưa lên dòng. */
const THAN_THUA = /^(?:Phụ trách: |Được giao cho |Hạn mới: |Hạn \d|Việc vẫn của người giữ|Hoàn thành$|Xong$|Tự xong theo việc con$|không tạo việc$|Giữ lịch sử|Vắng từ lần hai trở đi|để biết$|chấm bởi )/;
const THAN_KHAC = new Set(['lenh_doi', 'tvv_lam_not', 'thoi_day']);
/** Tên người ở đầu tiêu đề máy chủ: tin cũ không ghi `boi`. Chữ chỉ vai thì không phải tên. */
const TEN_DAU = /^(.+?) (?:trả lời bình luận|bình luận|nhắc bạn trong bình luận|đã thả |(?:và \d+ người khác )?đã thả |đã xong · |đã xoá việc · |đã bỏ |đã sửa |đã mở lại|đã đóng Case |đã xác nhận bàn giao |đã đổi |đổi quyết định |huỷ quyết định )/;
/* Viết tắt toàn chữ hoa (GVCN, TVV), hoặc có từ viết thường (Hệ thống, Mọi việc con, tên vai cũ): không phải họ tên. */
const LA_VAI = /^(?:\p{Lu}+|Head|Máy)$| \p{Ll}|\d/u;
/** Câu theo việc: có người làm / không rõ người làm. */
const hai = (ai: string | null, co: (ai: string) => string, khong: () => string) => (ai ? co(ai) : khong());

/**
 * Câu của một dòng: đoạn `dam` in đậm. Có người làm thì bắt đầu bằng người đó; không có (hệ thống gửi, tin cũ) thì bắt đầu bằng HV hoặc tên việc.
 * Tên người và HV rút gọn (`tenGon`), nhiều HV thì hai tên rồi "và n HV" (đúng ba thì đủ ba). `du` = họ tên đủ, đủ HV (chữ khi rê, trình đọc màn hình).
 */
export function cauDong({ n, hv: hvs }: DongTin, homNay: string, gioNay: string, du = false): CauTin {
  const x = tach(n), tieuDe = n.title ?? '', nguyen = dich(tieuDe);
  let [bieuTuong, mau] = DAU[n.loai] ?? DAU.khac;
  const gon = (ten: string) => (du ? ten : tenGon(ten)), dm = (s: string) => `**${s}**`, liet = (ds: string[], donVi: (so: number) => string) => {
    const hien = du || ds.length === 3 ? ds : ds.slice(0, 2), con = ds.length - hien.length;
    return con ? t('{ds} và **{n}**', { ds: hien.map(dm).join(', '), n: donVi(con) }) : hien.map(dm).join(', ');
  };
  const tenDau = TEN_DAU.exec(tieuDe)?.[1], tenAi = n.ten_boi ?? (tenDau && !LA_VAI.test(tenDau) ? tenDau : x.ghi), ai = tenAi ? gon(tenAi) : null;
  const than = n.body && !laJson(n.body) ? n.body : null;
  /* Mẩu của thân tin dùng làm nội dung: ngắn, không nói lại câu. */
  const manh = than && than.length <= 120 ? than.split(' · ').filter((m) => !THAN_THUA.test(m) && !DOAN_HAN.test(m) && !(hvs.length && m.split(', ').every((ten) => hvs.some((h) => h.ten === ten)))) : [];
  const soHv = /(?:^| )(\d+) (?:HV|em)\b/.exec(tieuDe)?.[1];
  const H = hvs.length ? liet(hvs.map((h) => gon(h.ten)), (so) => t('{n} HV', { n: so })) + (hvs.length > 1 ? MUI : '') : soHv ? dm(t('{n} HV', { n: Number(soHv) })) : null;

  /* Việc = đoạn đầu (tên loại việc), các đoạn sau là nội dung; lớp và "n HV" có chỗ riêng. */
  const doan = x.viec.split(' · ').filter((d) => d && !/^\d+ HV(?:: |$)/.test(d) && !THAN_THUA.test(d) && !hvs.some((h) => h.ten === d));
  const lopChu = doan.find((d, i) => i > 0 && MA_LOP.test(d)) ?? manh.find((m) => MA_LOP.test(m));
  const [viec0 = '', ...ndViec] = doan.filter((d) => d !== lopChu), bcPh = /^(Viết Báo cáo PH) (\S.*)$/.exec(viec0);
  const viec = dich(bcPh ? bcPh[1] : viec0 === 'SOS' ? NHAN_LOAI_VIEC.phoi_hop_sos : viec0);
  if (bcPh) ndViec.push(bcPh[2].split(/, ?/).join(', '));
  const coTen = hvs.some((h) => viec0.includes(h.ten));
  const V = !viec ? H ?? '' : !H || coTen ? dm(viec) : /^HV mới$/i.test(viec) && !hvs.length ? dm(t('{n} HV mới', { n: Number(soHv) })) : viec.startsWith('HV ') ? `${dm(viec)} ${H}` : t('{viec} của {hv}', { viec: dm(viec), hv: H });

  /* Hàng dưới: "A → B" nói theo lớp của dòng; nhiều HV thì chỉ mẩu chung của mọi HV, mẩu riêng nằm ở phần trải. */
  const chung = chungCua(hvs).filter((c) => hvs.length < 2 || !c.startsWith('GVCN ')), toi = /^(.+) → (.+)$/.exec([...ndViec, ...manh, ...chung].find((m) => / → /.test(m) && !/\d\/\d/.test(m)) ?? '');
  let lop = n.lop ?? lopChu ?? toi?.[2] ?? chung.map((c) => /^Chuyển vào lớp (.+)$/.exec(c)?.[1]).find(Boolean) ?? null;
  const nd = (...ds: (string | null | undefined)[]): CauTin['duoi'] => {
    const con = [...new Set(ds.filter((s): s is string => !!s).map((s) => {
      const m = / → /.test(s) && !/\d\/\d/.test(s) ? /^(.+) → (.+)$/.exec(s) : null;
      return m && m[2] === lop ? t('từ {lop}', { lop: m[1] }) : m && m[1] === lop ? t('sang {lop}', { lop: m[2] }) : s === lop || s === `Chuyển vào lớp ${lop}` ? '' : s.includes(' (trước: ') ? s.split(', ').map((y) => dich(y)).join(', ') : dich(s.replace(/^vào lớp từ /, '').replace(/^chấm bởi .+$/, ''));   // N559
    }).filter(Boolean))];
    return [...(lop ? [{ o: 'lop' as const, chu: lop }] : []), ...(con.length ? [{ o: 'nd' as const, chu: hoaDau(con.join(' · ')) }] : []), ...han];
  };
  const h = CO_HAN.has(n.loai) ? hanCua(n) : null;
  const han: CauTin['duoi'] = !h ? [] : h.ngay === homNay ? [{ o: 'han', chu: h.gio ? t('hạn {gio} hôm nay', { gio: h.gio }) : t('hạn hôm nay'), mau: h.gio && h.gio < gioNay ? 'qua' : 'hom-nay' }]
    : [{ o: 'han', chu: t('hạn {d}', { d: h.gio ? `${h.gio} ${ngayNgan(h.ngay)}` : ngayNgan(h.ngay) }), ...(h.ngay < homNay ? { mau: 'qua' as const } : {}) }];
  const ra = (dau: string, duoi: CauTin['duoi'] = nd(...ndViec, ...manh, ...chung), loiNhan: string | null = null): CauTin => ({ dau: dam(dau), duoi, loiNhan, trich: n.loai !== 'loi_may' && !THAN_KHAC.has(n.kind ?? ''), bieuTuong, mau });
  /** Câu kèm lời người gõ: thân tin là lời nhắn, không vào nội dung. */
  const loi = (dau: string, nhan = than) => ra(dau, nd(...ndViec), nhan && !THAN_THUA.test(nhan) ? nhan : null);
  /** Không khớp mẫu nào: nguyên chữ của tin, tên rút gọn và đậm, lớp và hạn xuống hàng dưới. */
  const nguyenChu = (dau = nguyen): CauTin => {
    let chu = dau.split(' · ').filter((d, i) => d !== lop && !DOAN_HAN.test(d) && d !== 'để biết' && d !== tenAi && !(i && d === toi?.[0])).join(' · ') || dau;
    const [mot, hai2, ...con] = chu.split(' · ');
    if (H && hai2 && !con.length && hvs.length === 1 && hai2 === hvs[0].ten) return ra(t('{viec} của {hv}', { viec: dm(mot), hv: H }), nd(tieuDe.includes(' · ') ? toi?.[0] : null, ...manh));
    for (const ten of new Set([...hvs.map((e) => e.ten), n.ten_hv, tenAi])) if (ten) chu = chu.replaceAll(ten, () => dm(gon(ten)));
    return THAN_KHAC.has(n.kind ?? '') ? ra(chu, nd(), than) : ra(chu, nd(tieuDe.includes(' · ') ? toi?.[0] : null, ...manh.map((m) => (n.ten_hv ? m.replace(` của ${n.ten_hv}`, '') : m))));
  };
  const dauHieu = (b: BieuTuongTin, m: MauTin) => { bieuTuong = b; mau = m; };

  /* N565: tên GV đã nghỉ, lớp nào thiếu ở hàng dưới. */
  if (n.kind === 'nghi_chua_nguoi') return ra(nguyen, nd(than));
  const nghi = /^Bạn nhận việc của (.+?)(?:: (.*))?$/.exec(tieuDe);
  if (nghi) return ra(hai(ai, (a) => t('**{ai}** giao bạn việc của **{x}**', { ai: a, x: gon(nghi[1]) }), () => t('Bạn nhận việc của **{x}**', { x: gon(nghi[1]) })), nd(nghi[2]));
  /* Đợt 71c (K1-L17): Case tự đóng khi HV Tạm dừng; tin gửi trước Đợt 62 ghi "vào Thùng rác". */
  const dong = n.dedup_key?.startsWith('case-tam-dung:') && /^Case (.+?) (đã đóng|vào Thùng rác)(?: · |$)/.exec(tieuDe);
  if (dong && H) { dauHieu('dung', 'vang'); return ra(dong[2] === 'đã đóng' ? t('**Case {x}** của {hv} đã đóng, HV tạm dừng', { x: dich(dong[1]), hv: H }) : t('**Case {x}** của {hv} vào Thùng rác, HV tạm dừng', { x: dich(dong[1]), hv: H }), nd()); }
  const nhanLop = /^(?:Bạn|Sắp) nhận (.+)$/.exec(tieuDe);   // phân công lớp: "Bạn nhận MB FT 101 · S"
  if (nhanLop && n.entity_type === 'class' && n.loai !== 'sap_nhan') return ra(hai(ai, (a) => t('**{ai}** giao bạn {viec}', { ai: a, viec: dm(nhanLop[1]) }), () => t('Việc mới {viec}', { viec: dm(nhanLop[1]) })), han);
  if (!V) return nguyenChu();

  switch (n.loai) {
    case 'giao': case 'viec_moi': return ra(hai(ai, (a) => t('**{ai}** giao bạn {viec}', { ai: a, viec: V }), () => t('Việc mới {viec}', { viec: V })), nd(...ndViec, ...manh, ...chung));
    case 'den_luot': return ra(t('Đến lượt bạn {viec}', { viec: V.replace(/^\*\*Bạn sẽ chốt: /, '**') }), nd(...ndViec));
    case 'con_xong': return ra(t('Việc con đã xong, bạn làm tiếp {viec}', { viec: V }), nd(...ndViec));
    case 'xin_han': {
      const doi = / · hạn (\S.* → .+)$/.exec(tieuDe)?.[1];
      return ra(hai(ai, (a) => t('**{ai}** đề nghị hạn mới cho {viec}', { ai: a, viec: V }), () => t('Đề nghị hạn mới cho {viec}', { viec: V })), nd(...ndViec, doi && t('Hạn {x}', { x: doi })), than);
    }
    case 'qua_han_toi': return ra(t('{viec} đã quá hạn', { viec: V }), nd(...ndViec));
    case 'sap_gio': return ra(t('{viec} sắp tới hạn', { viec: V }), nd(...ndViec));
    case 'khan': return ra(hai(ai, (a) => t('**{ai}** đặt Khẩn cấp {viec}', { ai: a, viec: V }), () => t('Khẩn cấp {viec}', { viec: V })), nd(...ndViec));
    case 'cho_duyet': {
      if (n.kind === 'dang_ky') return ra(t('Chờ bạn duyệt {viec}', { viec: V }), nd(...ndViec, ...manh));
      const v = V.replace(/^\*\*(?:Duyệt )?(.)/, (_, c: string) => `**${c.toUpperCase()}`), dauCho = x.dau === 'Quá hạn duyệt';
      return loi(dauCho ? t('{viec} đã quá hạn duyệt', { viec: v }) : hai(ai, (a) => (v.startsWith('**Xin ') ? t('**{ai}** chờ bạn duyệt {viec}', { ai: a, viec: v }) : t('**{ai}** xin duyệt {viec}', { ai: a, viec: v })), () => t('Chờ bạn duyệt {viec}', { viec: v })));
    }
    case 'nhac_ten': return loi(hai(ai, (a) => t('**{ai}** nhắc bạn ở việc {viec}', { ai: a, viec: V }), () => t('Nhắc tên bạn ở việc {viec}', { viec: V })));
    case 'binh_luan': return loi(hai(ai, (a) => (/ trả lời bình luận$/.test(x.dau) ? t('**{ai}** trả lời bạn ở việc {viec}', { ai: a, viec: V }) : t('**{ai}** bình luận ở việc {viec}', { ai: a, viec: V })), () => t('Bình luận mới ở việc {viec}', { viec: V })));
    case 'hv_vao': case 'hv_moi_lop': case 'sap_nhan': {
      if (!H) return nguyenChu();
      lop = / lớp ([^·]+?)$/.exec(tieuDe)?.[1] ?? lop;
      const duoi = nd(...manh.map((m) => (m.startsWith(`${hvs[0]?.ten}: `) ? m.slice(hvs[0].ten.length + 2) : m)));
      if (n.loai === 'sap_nhan') return ra(hai(ai, (a) => t('**{ai}** sắp chuyển {hv} tới lớp bạn', { ai: a, hv: H }), () => t('{hv} sắp chuyển tới lớp bạn', { hv: H })), duoi);
      if (/^HV mới/.test(tieuDe)) return ra(hai(ai, (a) => t('**{ai}** thêm {hv} vào lớp', { ai: a, hv: H }), () => t('{hv} mới vào lớp', { hv: H })), duoi);
      return ra(hai(ai, (a) => (n.loai === 'hv_vao' ? t('**{ai}** chuyển {hv} vào lớp bạn', { ai: a, hv: H }) : t('**{ai}** chuyển {hv} vào lớp', { ai: a, hv: H })), () => t('{hv} mới vào lớp', { hv: H })), duoi);
    }
    case 'nx_speaking': {
      const ten = ai ?? /chấm bởi (.+)$/.exec(than ?? '')?.[1];
      return H ? ra(hai(ten ? gon(ten) : null, (a) => t('**{ai}** nhận xét Speaking của {hv}', { ai: a, hv: H }), () => t('Nhận xét Speaking của {hv}', { hv: H })), nd(/ · (MT\d+(?:\.\d)?)/.exec(tieuDe)?.[1])) : nguyenChu();
    }
    case 'chuyen_luot': {
      if (!H) return nguyenChu();
      if (n.cua_ban) return ra(hai(ai, (a) => t('**{ai}** giao bạn {viec}', { ai: a, viec: lucChuyen(tieuDe, H) }), () => t('Việc mới {viec}', { viec: lucChuyen(tieuDe, H) })), nd(...tieuDe.split(' · ').slice(1, -1), ...chung));
      return /^Chuyển lớp · /.test(tieuDe) ? ra(hai(ai, (a) => t('**{ai}** chuyển lớp {hv}', { ai: a, hv: H }), () => t('{hv} chuyển lớp', { hv: H })), nd(toi?.[0], ...manh, ...chung)) : nguyenChu();
    }
    case 'yc_kq': {
      const m = /^(.*?) · (Đã duyệt|Bị từ chối|Đã trả lời|Tự đóng)(?:: ?([\s\S]*))?$/.exec(tieuDe);
      if (!m) {
        const [dau, ...sau] = tieuDe.split(' · ');
        dauHieu('cong', 'nhan');
        return sau.length && !/^Yêu cầu /.test(dau) && H ? ra(`${dich(dau)} ${t('{viec} của {hv}', { viec: dm(dich(sau[0])), hv: H })}`, nd(), than) : nguyenChu();
      }
      const ten = m[1].replace(/^Yêu cầu /, '').split(' · ')[0], viecYc = H ? t('{viec} của {hv}', { viec: dm(dich(ten)), hv: H }) : dm(dich(ten)), nhan = m[3]?.trim() || than, duoi = nd();
      if (m[2] === 'Đã duyệt') return ra(hai(ai, (a) => t('**{ai}** đã duyệt yêu cầu {viec}', { ai: a, viec: viecYc }), () => t('Yêu cầu {viec} đã được duyệt', { viec: viecYc })), duoi, nhan);
      if (m[2] === 'Bị từ chối') { dauHieu('quay', 'do'); return ra(hai(ai, (a) => t('**{ai}** từ chối yêu cầu {viec}', { ai: a, viec: viecYc }), () => t('Yêu cầu {viec} bị từ chối', { viec: viecYc })), duoi, nhan); }
      if (m[2] === 'Đã trả lời') { dauHieu('bong_bong', 'nhan'); return ra(hai(ai, (a) => t('**{ai}** trả lời yêu cầu {viec}', { ai: a, viec: viecYc }), () => t('Yêu cầu {viec} đã có câu trả lời', { viec: viecYc })), duoi, nhan); }
      dauHieu('dung', 'vang');
      return ra(t('Yêu cầu {viec} tự đóng', { viec: viecYc }), duoi, nhan);
    }
    case 'tra_lai': {
      if (!H) return nguyenChu();
      const lan = /^Lần xử lý/.test(x.dau);
      return loi(hai(ai, (a) => (lan ? t('**{ai}** trả lại lần xử lý của {hv}', { ai: a, hv: H }) : t('**{ai}** trả lại vi phạm của {hv}', { ai: a, hv: H })), () => (lan ? t('Lần xử lý của {hv} bị trả lại', { hv: H }) : t('Vi phạm của {hv} bị trả lại', { hv: H }))));
    }
    case 'da_sua_vp': {
      const CAU: Partial<Record<string, (a: string, y: string) => string>> = {
        'GV đã sửa': (a, y) => t('**{ai}** đã sửa vi phạm của {hv}', { ai: a, hv: y }), 'GV đã trả lời': (a, y) => t('**{ai}** đã trả lời vi phạm của {hv}', { ai: a, hv: y }), 'GV đã xoá vi phạm': (a, y) => t('**{ai}** đã xoá vi phạm của {hv}', { ai: a, hv: y }),
        'GVCN đã thu hồi': (a, y) => t('**{ai}** đã thu hồi vi phạm của {hv}', { ai: a, hv: y }), 'TVV đã rút yêu cầu': (a, y) => t('**{ai}** đã rút yêu cầu sửa vi phạm của {hv}', { ai: a, hv: y }), 'GVCN đã rút yêu cầu': (a, y) => t('**{ai}** đã rút yêu cầu sửa vi phạm của {hv}', { ai: a, hv: y }),
        'Gửi lại, không sửa': (a, y) => t('**{ai}** gửi lại, không sửa vi phạm của {hv}', { ai: a, hv: y }),
      };
      const cau = CAU[x.dau], cu = !ai && ndViec.length === 0 && viec0 ? viec0 : null;   // tin cũ: tên GV đứng cuối tiêu đề
      return cau && H && (ai || cu) ? ra(cau(ai ?? gon(cu!), H), nd(), than) : nguyenChu();
    }
    case 'sos': return H && /^SOS \d/.test(x.dau) ? ra(t('{hv} vào **{sos}**, bạn chọn bước', { hv: H, sos: x.dau }), nd(...manh)) : nguyenChu();
    case 'xu_ly_vp': {
      if (!H) return nguyenChu();
      const can = x.dau !== 'Vi phạm mới', duoi = nd(...(hvs.length > 1 ? [] : doan));   // N503: "Vi phạm mới" chờ GVCN quyết, chưa bắt buộc xử lý
      return ra(hai(ai, (a) => (can ? t('**{ai}** ghi vi phạm của {hv}, cần bạn xử lý', { ai: a, hv: H }) : t('**{ai}** ghi vi phạm của {hv}', { ai: a, hv: H })), () => (can ? t('Cần xử lý vi phạm của {hv}', { hv: H }) : t('{hv} có vi phạm mới', { hv: H }))), duoi);
    }
    case 'head_duyet': if (!/^[^·]+? đã duyệt /.test(tieuDe)) return nguyenChu(); return ra(t('Head đã duyệt {viec}, bạn làm tiếp', { viec: V.replace(/^\*\*[^·*]+? đã duyệt /, '**') }), nd(...ndViec));
    case 'tinh_hinh': {
      if (!H) return nguyenChu();
      if (/hỏi tình hình/.test(x.dau)) return ra(hai(ai, (a) => t('**{ai}** hỏi tình hình học tập của {hv}', { ai: a, hv: H }), () => t('TVV hỏi tình hình học tập của {hv}', { hv: H })), nd(), than);
      if (/trả lời tình hình/.test(x.dau)) return ra(hai(ai, (a) => t('**{ai}** trả lời tình hình học tập của {hv}', { ai: a, hv: H }), () => t('GVCN trả lời tình hình học tập của {hv}', { hv: H })), nd(), than);
      return ra(t('Tình hình học tập của {hv}', { hv: H }), nd(...doan.filter((d) => d !== 'Hỏi tình hình')));
    }
    case 'lam_lai_bg': return H ? loi(hai(ai, (a) => t('**{ai}** cần bạn làm lại bàn giao của {hv}', { ai: a, hv: H }), () => t('Cần làm lại bàn giao của {hv}', { hv: H }))) : nguyenChu();
    case 'loi_may': return ra(`${t('Chưa làm được')}: ${nguyenChu(nguyen.replace(/^Chưa làm theo được: /, '')).dau.map((d) => (d.dam ? dm(d.chu) : d.chu)).join('')}`, nd(), than);

    // ---- để biết
    case 'bao_ph': {
      const ndPh = x.viec.replace(/^TVV đã báo PH (.)/, (_, c: string) => c.toUpperCase()).split(' · ').filter((d) => !/^(?:Trao đổi với|Báo) PH$/.test(d) && !hvs.some((e) => e.ten === d));
      return H ? ra(hai(ai, (a) => t('**{ai}** đã trao đổi với PH của {hv}', { ai: a, hv: H }), () => t('Đã trao đổi với PH của {hv}', { hv: H })), nd(...ndPh), than) : nguyenChu();
    }
    case 'vi_pham': {
      if (!H) return nguyenChu();
      const nhac = /^Nhắc nhở/.test(tieuDe), vao = doan.find((d) => /^đã vào /.test(d));
      return ra(hai(ai, (a) => (nhac ? t('**{ai}** ghi nhắc nhở của {hv}', { ai: a, hv: H }) : t('**{ai}** ghi vi phạm của {hv}', { ai: a, hv: H })), () => (nhac ? t('{hv} có nhắc nhở mới', { hv: H }) : t('{hv} có vi phạm mới', { hv: H }))), nd(...(manh.length ? manh : doan.filter((d) => d !== vao)), vao));
    }
    case 'vp_doi': {
      if (!H) return nguyenChu();
      const gv = ai ?? (doan.length > 1 && laTen(doan.at(-1)!) ? gon(doan.pop()!) : null);   // tin cũ: tên GVCN đứng cuối tiêu đề
      if (x.dau === 'Không xử lý vi phạm') return ra(hai(gv, (a) => t('**{ai}** không xử lý vi phạm của {hv}', { ai: a, hv: H }), () => t('GVCN không xử lý vi phạm của {hv}', { hv: H })), nd(...doan.filter((d) => d !== tenAi)), than);
      return thuXuLy() ?? nguyenChu();
    }
    case 'qua_han': {
      if (/tự đóng/.test(tieuDe)) return nguyenChu();
      const giu = /^Phụ trách: ([^·]+?)(?: · |$)/.exec(than ?? '')?.[1];
      if (/^Việc quá hạn ≥/.test(tieuDe)) return H ? ra(t('{hv} có việc quá hạn', { hv: H }), nd()) : nguyenChu();
      return { ...ra(giu ? t('**{ai}** quá hạn {viec}', { ai: gon(giu), viec: V }) : t('{viec} đã quá hạn', { viec: V }), nd(...ndViec, /(?:^| · )(Việc con: .+?)(?: · |$)/.exec(than ?? '')?.[1])), ...(giu ? { nguoi: giu } : {}) };
    }
    case 'case_dong': {
      const mon = / đã đóng Case (.+?) của /.exec(tieuDe)?.[1];
      return H ? ra(hai(ai, (a) => t('**{ai}** đã đóng Case của {hv}', { ai: a, hv: H }), () => t('Case của {hv} đã đóng', { hv: H })), nd(mon)) : nguyenChu();
    }
    case 'bc_ph_dot': {
      const m = /^(.*): (?:(\d+) lớp thiếu|đủ (\d+ ?\/ ?\d+) lớp)$/.exec(tieuDe);
      if (!m) return nguyenChu();
      const ten = m[1].replace(/^Báo cáo PH · /, '').split(' · ').length > 1 && !/^Báo cáo PH · /.test(m[1]) ? tenDotBcPh(m[1]) : m[1].replace(/^Báo cáo PH · /, '');
      if (m[3]) { dauHieu('xong', 'la'); return ra(t('**{ten}** đã đủ **{so} lớp**', { ten: dich(ten), so: m[3].replace(/ /g, '') }), []); }
      const ma = (than ?? '').replace(/ \+\d+(?: lớp)?$/, '').split(', ').filter(Boolean).slice(0, Number(m[2]) === 3 ? 3 : 2), con = Number(m[2]) - ma.length;
      const lopThieu = con > 0 ? (ma.length ? t('{ds} và **{n}**', { ds: ma.map(dm).join(', '), n: t('{n} lớp', { n: con }) }) : dm(t('{n} lớp', { n: con }))) : ma.map(dm).join(', ');
      return ra(t('**{ten}** còn thiếu {lop}', { ten: dich(ten), lop: lopThieu }), han);
    }
    case 'bc_ph_han': return h ? ra(t('**Hạn Báo cáo PH** sớm hơn'), nd(...manh)) : nguyenChu();
    case 'vang_test': {
      const v = docThan(n);
      lop ??= v.lop ?? null;
      return H && Array.isArray(v.em) ? ra(hai(ai, (a) => t('**{ai}** ghi vắng Test của {hv}', { ai: a, hv: H }), () => t('{hv} vắng Test', { hv: H })), nd(...(hvs.length === 1 ? chungCua(hvCua(n, homNay)) : [v.tuan ? tuanLich(v.tuan, homNay) : null]))) : nguyenChu();
    }
    case 'cam_xuc': {
      const m = /^.+?(?: và (\d+) người khác)? đã thả (.+)$/.exec(x.dau);
      if (!m || !ai) return nguyenChu();
      const hvDau = hvs.length && viec ? hvs.map((e) => gon(e.ten)).join(', ') : null;
      return ra(m[1] ? t('**{ai}** và {n} người khác thả cảm xúc vào bình luận của bạn', { ai, n: Number(m[1]) }) : m[2] === 'cảm xúc' ? t('**{ai}** thả cảm xúc vào bình luận của bạn', { ai }) : t('**{ai}** thả {x} vào bình luận của bạn', { ai, x: m[2] }), nd(viec || null, coTen ? null : hvDau), than);
    }
    case 'sua_xong': {
      const m = / (đã .+)$/.exec(x.dau);
      if (!m || !ai || x.dau === tieuDe) return nguyenChu();
      return ra(m[1] === 'đã sửa kết quả thi thật' && H ? t('**{ai}** đã sửa kết quả thi thật của {hv}', { ai, hv: H }) : H && m[1].endsWith(viec.toLowerCase()) ? t('{viec} của {hv}', { viec: `**${ai}** ${dich(m[1])}`, hv: H }) : `**${ai}** ${dich(m[1])} ${V}`, nd(...ndViec));
    }
    /* Đợt 96 (N637): một lần Lưu một tin; một ô thì câu riêng, nhiều ô thì kể đủ ô ở câu và ở hàng dưới. */
    case 'doi_viec': {
      const ds: MucDoi[] = docThan(n).doi ?? [], co = ds.filter((m) => m.moi !== undefined), moTa = co.find((m) => m.o === 'mo_ta'), m = ds[0];
      if (!ai || !m) return nguyenChu();
      const mui = (x: MucDoi): string => {
        const gia = (v: string | null | undefined) => (v ? (x.o === 'hv' ? liet(v.split(', ').map(gon), (so) => t('{n} HV', { n: so })).replaceAll('**', '') : x.o === 'nguoi' ? gon(v) : x.o === 'lap' ? chuLap(v) : dich(v))
          : x.o === 'han' ? t('không hạn') : x.o === 'lap' ? t('không lặp') : x.o === 'nguoi' ? t('chưa giao') : t('không có'));
        return x.o === 'ten' ? dich(x.moi ?? '') : `${gia(x.cu)} → ${gia(x.moi)}`;
      };
      const mot = ds.length === 1, chu = co.filter((x) => x !== moTa).map((x) => { if (mot) return mui(x); const c = `${hoaDau(dich(NHAN_O_DOI[x.o]))}: ${mui(x)}`; return x.o === 'han' ? c.replaceAll(' ', '\u00a0') : c; });
      if (moTa && !moTa.moi) chu.push(t('Đã xoá mô tả'));
      const duoi: CauTin['duoi'] = [...(lop ? [{ o: 'lop' as const, chu: lop }] : []), ...(chu.length ? [{ o: 'nd' as const, chu: hoaDau(chu.join(' · ')) }] : [])];
      if (mot && m.o === 'nguoi') { dauHieu('doi', 'nhan'); return ra(m.moi ? t('**{ai}** chuyển {viec} cho **{x}**', { ai, viec: V, x: gon(m.moi) }) : t('**{ai}** đổi người phụ trách {viec}', { ai, viec: V }), nd()); }
      if (mot && m.o === 'han') dauHieu('lich', 'nhan');
      return ra(!mot || !(m.o === 'ten' || m.o === 'mo_ta' || m.o === 'han') ? t('**{ai}** đổi {ds} {viec}', { ai, ds: ds.map((x) => dich(NHAN_O_DOI[x.o])).join(', '), viec: V })
        : m.o === 'ten' ? t('**{ai}** đổi tên việc {viec}', { ai, viec: V }) : m.o === 'mo_ta' ? t('**{ai}** sửa mô tả {viec}', { ai, viec: V }) : t('**{ai}** đổi hạn {viec}', { ai, viec: V }), duoi, moTa?.moi || null);
    }
    case 'xong': {
      const aiXong = than?.startsWith('Tự xong') ? null : ai;
      return loi(hai(aiXong, (a) => t('**{ai}** đã xong {viec}', { ai: a, viec: V }), () => t('{viec} đã xong', { viec: V })));
    }
    case 'dung': {
      const xoa = / đã xoá việc$/.test(x.dau), bo = x.dau === 'Đã bỏ việc', nhan = than?.replace(/^Dừng hẳn(?: · |$)/, '') || null;
      return loi(hai(ai, (a) => (xoa ? t('**{ai}** đã xoá việc {viec}', { ai: a, viec: V }) : bo ? t('**{ai}** đã bỏ việc {viec}', { ai: a, viec: V }) : t('**{ai}** đã dừng việc {viec}', { ai: a, viec: V })),
        () => (xoa ? t('{viec} đã xoá', { viec: V }) : bo ? t('{viec} đã bỏ', { viec: V }) : t('{viec} đã dừng', { viec: V }))), nhan);
    }
    case 'doi_nguoi': {
      if (x.dau === 'Đã hoàn tác giao việc') return ra(hai(ai, (a) => t('**{ai}** đã hoàn tác giao {viec}', { ai: a, viec: V }), () => t('Đã hoàn tác giao {viec}', { viec: V })), nd(...ndViec));
      const sang = /^Việc chuyển sang (.+?)(?: · |: )(.+)$/.exec(tieuDe), moi = sang?.[1] ?? /^Phụ trách: ([^·]+?)(?: · |$)/.exec(than ?? '')?.[1];
      const v = sang ? cauViec({ ...n, title: `Việc mới · ${sang[2]}` }) : { V, nd: ndViec };
      if (!moi) return ra(hai(ai, (a) => t('**{ai}** đổi người phụ trách {viec}', { ai: a, viec: V }), () => t('{viec} đổi người phụ trách', { viec: V })), nd(...ndViec));
      return ra(hai(ai, (a) => t('**{ai}** chuyển {viec} cho **{x}**', { ai: a, viec: v.V, x: gon(moi) }), () => t('{viec} chuyển cho **{x}**', { viec: v.V, x: gon(moi) })), nd(...v.nd));
    }
    case 'hop_kq': case 'hop_doi': case 'hop_huy': {
      if (!H) return nguyenChu();
      const k = n.loai, duoi = nd(...doan.filter((d) => !/^(?:Huỷ |Đã huỷ |.* )?(?:họp|meeting)(?: |$)/i.test(d) || /^Meeting /.test(d)));
      const cau = hai(ai, (a) => (k === 'hop_kq' ? t('**{ai}** đã ghi kết quả meeting với {hv}', { ai: a, hv: H }) : k === 'hop_doi' ? t('**{ai}** đã đổi lịch meeting với {hv}', { ai: a, hv: H }) : t('**{ai}** đã huỷ meeting với {hv}', { ai: a, hv: H })),
        () => (k === 'hop_kq' ? t('Meeting với {hv} đã có kết quả', { hv: H }) : k === 'hop_doi' ? t('Meeting với {hv} đổi lịch', { hv: H }) : t('Meeting với {hv} đã huỷ', { hv: H })));
      return ra(cau, duoi, than && !THAN_THUA.test(than) ? than : null);
    }
    case 'nghi_hoc': case 'tam_dung': case 'quay_lai': case 'hoc_tiep': {
      if (!H) return nguyenChu();
      const k = n.loai, tuan = manh.map((m) => TUAN_HEN.exec(m)?.[1]).find(Boolean), duoi = nd(tuan && t('từ {lop}', { lop: tuan }), ...manh.filter((m) => !TUAN_HEN.test(m)));
      return ra(hai(ai, (a) => (k === 'nghi_hoc' ? t('**{ai}** cho {hv} nghỉ học', { ai: a, hv: H }) : k === 'tam_dung' ? t('**{ai}** cho {hv} tạm dừng', { ai: a, hv: H }) : k === 'quay_lai' ? t('**{ai}** cho {hv} quay lại học', { ai: a, hv: H }) : t('**{ai}** cho {hv} học tiếp', { ai: a, hv: H })),
        () => (k === 'nghi_hoc' ? t('{hv} nghỉ học', { hv: H }) : k === 'tam_dung' ? t('{hv} tạm dừng', { hv: H }) : k === 'quay_lai' ? t('{hv} quay lại học', { hv: H }) : t('{hv} học tiếp', { hv: H }))), duoi);
    }
    case 'co_bg': if (!H) return nguyenChu(); lop = toi?.[2] ?? lop; return ra(hai(ai, (a) => t('**{ai}** đã bàn giao {hv} cho bạn', { ai: a, hv: H }), () => t('{hv} đã có bàn giao', { hv: H })), nd(toi?.[0], ...manh));
    case 'tvv_moi': return H ? ra(hai(ai, (a) => t('**{ai}** chuyển {hv} cho bạn', { ai: a, hv: H }), () => t('{hv} mới về bạn', { hv: H })), nd()) : nguyenChu();
    case 'khong_toi': return H ? ra(hai(ai, (a) => t('**{ai}** không chuyển {hv} tới lớp nữa', { ai: a, hv: H }), () => t('{hv} không chuyển tới nữa', { hv: H })), nd(...manh)) : nguyenChu();
  }
  /* Loại `khac`: các tin thường gặp vẫn có câu riêng. */
  const ve = /^HV về lại (lớp|lộ trình) cũ · /.exec(tieuDe);   // N558
  if (ve && H) { dauHieu('nguoi', 'nhan'); return ra(ve[1] === 'lớp' ? hai(ai, (a) => t('**{ai}** chuyển {hv} về lại lớp cũ', { ai: a, hv: H }), () => t('{hv} về lại lớp cũ', { hv: H })) : hai(ai, (a) => t('**{ai}** chuyển {hv} về lại lộ trình cũ', { ai: a, hv: H }), () => t('{hv} về lại lộ trình cũ', { hv: H })), nd(...manh)); }
  if (/ đã xác nhận bàn giao /.test(tieuDe) && ai && H) { dauHieu('thu_muc', 'nhan'); lop = tieuDe.split(' · ').at(-1)!; return ra(t('**{ai}** đã xác nhận bàn giao {hv}', { ai, hv: H }), nd()); }
  if (/^Đổi hạn · /.test(tieuDe)) { dauHieu('lich', 'nhan'); return ra(hai(ai, (a) => t('**{ai}** đổi hạn {viec}', { ai: a, viec: V }), () => t('Đổi hạn {viec}', { viec: V })), nd(...ndViec)); }
  const lich = /^doi-(?:mt|thuong)(?:-lop)?:/.test(n.dedup_key ?? '') && /^([^·]+) · .+ · (?:dời (sang .+)|đổi lịch)$/.exec(tieuDe);
  if (lich && H) {
    const nguoi = /^(.+) đổi lịch\.$/.exec(than ?? '')?.[1] ?? tenAi, viecLich = t('{viec} của {hv}', { viec: dm(lich[1]), hv: H });
    dauHieu('lich', 'nhan');
    return ra(hai(nguoi ? gon(nguoi) : null, (a) => t('**{ai}** đổi lịch {viec}', { ai: a, viec: viecLich }), () => t('{viec} đổi lịch', { viec: viecLich })), nd(lich[2]));
  }
  return thuXuLy() ?? nguyenChu();

  /** "Đã xử lý WL 1 · HV", "Đã thu hồi Report 1 · HV", "Head đã duyệt RP 1.1 · HV" (tin cũ viết tắt tên vai hai chữ hoa). */
  function thuXuLy(): CauTin | null {
    const m = /^(?:(?:Head|\p{Lu}{2}) )?[Đđ]ã (xử lý|thu hồi|duyệt) (.+)$/u.exec(tieuDe.split(' · ')[0]);
    if (!m || !H) return null;
    const lan = t('{viec} của {hv}', { viec: dm(dich(bacNgan(m[2]))), hv: H }), v = m[1];
    return ra(v === 'duyệt' ? t('Head đã duyệt {viec}', { viec: lan }) : hai(ai, (a) => (v === 'xử lý' ? t('**{ai}** đã xử lý {viec}', { ai: a, viec: lan }) : t('**{ai}** đã thu hồi {viec}', { ai: a, viec: lan })), () => (v === 'xử lý' ? t('Đã xử lý {viec}', { viec: lan }) : t('Đã thu hồi {viec}', { viec: lan }))), nd(), than && than.length > 1 ? than : null);
  }
  /** Việc + nội dung của một tiêu đề khác (việc nằm sau tên người nhận). */
  function cauViec(m: TinHien): { V: string; nd: string[] } {
    const y = tach(m), d = y.viec.split(' · ').filter((s) => s && !hvs.some((e) => e.ten === s)), ten = dm(dich(d[0] === 'SOS' ? NHAN_LOAI_VIEC.phoi_hop_sos : d[0] ?? ''));
    return { V: H && !hvs.some((e) => y.viec.includes(e.ten)) ? t('{viec} của {hv}', { viec: ten, hv: H }) : ten, nd: d.slice(1) };
  }
}
/** Lịch lặp của việc trong tin: "tuan:1,4" → "hằng tuần · T2, T5", "thang:25" → "hằng tháng · ngày 25". */
const chuLap = (s: string): string => { const [kieu, ngay] = s.split(':'); return kieu === 'tuan' ? t('hằng tuần · {thu}', { thu: ngay.split(',').map((x) => THU_NGAN[Number(x) % 7]).join(', ') }) : t('hằng tháng · ngày {n}', { n: ngay }); };
/** Lượt chuyển lớp: việc là đoạn đầu tiêu đề ("Nhận thông tin · Chuyển lớp · 3 HV"). */
const lucChuyen = (tieuDe: string, hv: string) => t('{viec} của {hv}', { viec: `**${dich(tieuDe.split(' · ')[0])}**`, hv });
/** Mẩu nội dung mọi HV của tin cùng có. */
const chungCua = (hv: readonly HvTin[]): string[] => (hv[0]?.chu ?? []).filter((c) => hv.every((h) => h.chu?.includes(c)));

/** Các hàng khi trải: mỗi HV một hàng, họ tên đủ, nội dung riêng (mẩu mọi HV cùng có đã ở hàng dưới của dòng). */
export function hangTrai(d: DongTin, homNay?: string): HangTin[] {
  const hv = hvCua(d.n, homNay), chung = new Set(hv.length > 1 && d.n.kind === 'cl_luot' ? chungCua(hv).filter((c) => !c.startsWith('GVCN ')) : []);
  return hv.map((h) => ({ khoa: h.khoa, n: h.duong ? { ...d.n, duong: h.duong } : d.n, ten: h.ten, chu: (h.chu ?? []).filter((c) => !chung.has(c)).map((c) => dich(c)).join(' · ') }));
}

/** Giờ ở cột phải: Hôm nay, Hôm qua chỉ giờ · Tuần này "T3 17:20" · Trước đó dd/mm/yy. */
export function gioDong(iso: string, homNay: string): string {
  const k = nhomNgayTin(iso, homNay);
  if (k === 'truoc') return ngayNgan(iso);
  return k === 'tuan-nay' ? `${THU_NGAN[new Date(`${ngayTheoGioVN(iso)}T00:00:00Z`).getUTCDay()]} ${gioVnHm(iso)}` : gioVnHm(iso);
}
