/**
 * ĐỢT 23 (N397): MỘT DÒNG của chuông. `gopTin` gom các tin để biết cùng `gop` trong cùng ngày Việt Nam; `cauDong` viết câu của dòng (chủ thể in đậm);
 * `hangTrai` là các hàng khi trải; `gioDong` là giờ ở cột phải. Hộp chuông và tin góc màn dùng chung. Hàm thuần, web chạy.
 * Tách việc / HV / lớp từ tiêu đề máy chủ vẫn qua `truongTin`; tiêu đề không khớp mẫu nào thì hiện nguyên chữ, không bỏ tin.
 */
import { dich, t } from '../i18n/index.ts';
import { tenDotBcPh } from './baoCaoPh.ts';
import { O_TRONG, ngayTheoGioVN, ngayNgan, gioVnHm } from './display.ts';
import { tuanLich } from './hienThiNgay.ts';
import { nhomNgayTin, truongTin } from './chuong.ts';
import { tenMonNgan } from './normal.ts';
import { duongHoSoHocVien, type ThongBaoRow } from './duongHoSo.ts';
import type { LoaiTinChuong, TinDoc } from './tinChuong.ts';

export type BieuTuongTin = 'cong' | 'xong' | 'a_cong' | 'tam_giac' | 'quay' | 'dong_ho' | 'nguoi' | 'nguoi_bo' | 'dung' | 'lich' | 'bong_bong' | 'thu_muc' | 'doi' | 'tim' | 'tia' | 'hoi';
export type MauTin = 'nhan' | 'do' | 'la' | 'vang' | 'xam';
/** Một tin như `/notifications` và `tinMoi.ds` trả về. */
export type TinHien = TinDoc & ThongBaoRow & { id: number; title: string; body: string | null; dedup_key: string | null; created_at: string; read_at: string | null; danh_dau: number; theo_doi?: number };
/** `ds` mới trước. `soHv` = HV khác nhau + số tin không gắn HV. */
export type DongTin = { khoa: string; loai: LoaiTinChuong; cuaBan: boolean; ds: TinHien[]; soHv: number; nguoi: string[]; lop: string[]; luc: string; chuaDoc: boolean; traiDuoc: boolean };
export type MauDuoi = 'hom-nay' | 'qua';
export type CauTin = { dau: { chu: string; dam: boolean }[]; viec: string | null; duoi: { chu: string; mau?: MauDuoi; /** mẩu hạn: hàng chật thì các mẩu khác cắt trước */ han?: true }[]; loiNhan: string | null; bieuTuong: BieuTuongTin; mau: MauTin };
export type HangTin = { khoa: string; n: TinHien; ten: string; chu: string; luc: string; dau: boolean };

type HvTin = { khoa: string; ten: string; chu?: string; luc?: string | null; /** Dòng mở chỗ riêng, khác đường của tin. */ duong?: string | null };
const docThan = (n: TinHien): any => { try { return JSON.parse(n.body ?? '') ?? {}; } catch { return {}; } };

/** HV của một tin: cột `hv` → thân JSON của tin vắng Test / lượt chuyển lớp → HV gắn với tin. Tin cũ không có gì thì rỗng. */
function hvCua(n: TinHien, homNay?: string): HvTin[] {
  if (n.kind === 'vang_lop') {
    const em = docThan(n).em;
    if (Array.isArray(em)) return em.map((e: any) => ({ khoa: e.ten, ten: e.ten, luc: e.luc, chu: `MT${e.mt} · ${e.huy ? t('vắng lần 2 · đã huỷ')
      : t('{x} vắng · đã dời sang {tuan}', { x: (e.kn ?? []).map((k: string) => tenMonNgan(null, k)).join(' '), tuan: e.tuanMoi ? tuanLich(e.tuanMoi, homNay) : O_TRONG })}` }));
  }
  if (n.kind === 'cl_luot') {
    const ds = docThan(n).ds;
    if (Array.isArray(ds)) return ds.map((d: any) => ({ khoa: String(d.sid), ten: d.hv, chu: Object.values(d.tin ?? {}).map((c) => dich(String(c))).join(' · ') }));
  }
  if (n.dedup_key?.startsWith('nguoi_nghi:')) {
    const ds = docThan(n).ds;
    if (Array.isArray(ds)) return ds.filter((d: any) => !d.an).map((d: any, i) => ({ khoa: String(i), ten: dich(d.ten), chu: String(d.chu).split(' · ').map((c) => dich(c)).join(' · '), duong: d.duong }));   // Đợt 79c
  }
  if (n.hv?.length) return n.hv.map((h) => ({ khoa: String(h.id), ten: h.ten, ...(n.loai === 'tvv_moi' ? { chu: h.lop ?? '', duong: duongHoSoHocVien(h.id) } : {}) }));   // Đợt 79c: câu "HV mới về bạn" đã ở dòng đầu, mỗi HV chỉ tên và lớp
  return n.student_id && n.ten_hv ? [{ khoa: String(n.student_id), ten: n.ten_hv }] : [];
}

const KHONG_TRAI: ReadonlySet<LoaiTinChuong> = new Set(['binh_luan', 'bc_ph_dot']);
const khacNhau = (ds: (string | null | undefined)[]) => [...new Set(ds.filter((x): x is string => !!x))];
const moiTruoc = (a: TinHien, b: TinHien) => b.created_at.localeCompare(a.created_at) || b.id - a.id;

/** Tin gắn với lớp: máy chủ không trả `lop` (cột đó là lớp của HV) → lấy từ tiêu đề "… vào / tới lớp X (nữa)", "… · 3 HV · X", "… · HV · X". Không khớp thì để trống. */
function coLop(n: TinHien): TinHien {
  if (n.lop || (n.entity_type !== 'class' && n.loai !== 'nghi_hoc')) return n;   // HV nghỉ học đã rời lớp nên không còn lớp đang học
  const doan = n.title.split(' · '), cuoi = doan.pop()!, truoc = doan.pop();
  const lop = / lớp ([^·]+?)(?: nữa)?$/.exec(n.title)?.[1] ?? (truoc && (/^\d+ HV$/.test(truoc) || n.hv?.some((h) => h.ten === truoc)) ? cuoi : null);
  return lop ? { ...n, lop } : n;
}

/** Gộp theo `gop` + ngày Việt Nam, xếp đúng theo giờ mới nhất của dòng. `gop` = false (tab Đã đánh dấu): mỗi tin một dòng. */
export function gopTin(ds: readonly TinHien[], gop: boolean): DongTin[] {
  const nhom = new Map<string, TinHien[]>();
  for (const n of ds.map(coLop).sort(moiTruoc)) {
    const khoa = gop && n.gop ? `${n.gop}|${ngayTheoGioVN(n.created_at)}` : `tin:${n.id}`;
    const cu = nhom.get(khoa);
    if (cu) cu.push(n); else nhom.set(khoa, [n]);
  }
  return [...nhom].map(([khoa, tin]) => {
    const hv = tin.map((n) => hvCua(n));
    return {
      khoa, loai: tin[0].loai, cuaBan: tin.some((n) => !!n.cua_ban), ds: tin, soHv: new Set(hv.flat().map((h) => h.khoa)).size + hv.filter((h) => !h.length).length,
      nguoi: khacNhau(tin.map((n) => n.ten_boi)), lop: khacNhau(tin.map((n) => n.lop)), luc: tin[0].created_at, chuaDoc: tin.some((n) => !n.read_at),
      traiDuoc: !KHONG_TRAI.has(tin[0].loai) && hv.reduce((s, h) => s + Math.max(1, h.length), 0) > 1,
    };
  });
}

const DAU: Record<LoaiTinChuong, [BieuTuongTin, MauTin]> = {
  giao: ['cong', 'nhan'], viec_moi: ['cong', 'nhan'], den_luot: ['cong', 'nhan'], con_xong: ['cong', 'nhan'], xin_han: ['cong', 'nhan'], chuyen_luot: ['cong', 'nhan'], cho_duyet: ['cong', 'nhan'],
  qua_han_toi: ['dong_ho', 'do'], sap_gio: ['dong_ho', 'vang'], hv_vao: ['nguoi', 'nhan'], sap_nhan: ['nguoi', 'nhan'], nx_speaking: ['bong_bong', 'nhan'], binh_luan: ['bong_bong', 'nhan'],
  khan: ['tia', 'do'], nhac_ten: ['a_cong', 'nhan'], yc_kq: ['xong', 'la'], tra_lai: ['quay', 'do'], da_sua_vp: ['xong', 'la'], sos: ['tam_giac', 'do'], xu_ly_vp: ['tam_giac', 'do'],
  head_duyet: ['xong', 'la'], tinh_hinh: ['hoi', 'nhan'], lam_lai_bg: ['quay', 'do'], loi_may: ['tam_giac', 'do'],
  bao_ph: ['xong', 'la'], xong: ['xong', 'la'], dung: ['dung', 'vang'], doi_nguoi: ['doi', 'nhan'], hop_kq: ['lich', 'nhan'], hop_doi: ['lich', 'nhan'], hop_huy: ['lich', 'vang'], qua_han: ['dong_ho', 'do'],
  vi_pham: ['tam_giac', 'do'], vp_doi: ['quay', 'vang'], hv_moi_lop: ['nguoi', 'nhan'], nghi_hoc: ['dung', 'do'], tam_dung: ['dung', 'vang'], quay_lai: ['nguoi', 'la'], case_dong: ['thu_muc', 'la'],
  hoc_tiep: ['nguoi', 'nhan'], co_bg: ['thu_muc', 'nhan'], bc_ph_dot: ['dong_ho', 'do'], bc_ph_han: ['dong_ho', 'vang'], tvv_moi: ['nguoi', 'nhan'], khong_toi: ['doi', 'nhan'], vang_test: ['nguoi_bo', 'vang'],
  cam_xuc: ['tim', 'nhan'], sua_xong: ['quay', 'nhan'], khac: ['cong', 'xam'],
};

/** Đoạn đầu tiêu đề chỉ nói lại loại tin (câu đã nói) → bỏ. Đoạn lạ thì giữ, thà thừa chữ còn hơn mất. */
const DAU_BO = new RegExp(`^(?:${['Việc mới', 'Đến lượt bạn', 'Mọi việc con đã xong', 'Đề nghị hạn mới', 'Quá hạn', 'Khẩn cấp', 'Sắp tới giờ hạn', 'Có kết quả', 'Xong', 'Dừng', 'Dừng hẳn', 'Đã bỏ việc', 'Đổi người phụ trách', 'Đã hoàn tác giao việc', 'Việc về lại bạn',
  'Vi phạm mới', 'Nhắc nhở mới', 'Yêu cầu xử lý', 'Cần xử lý', 'Không xử lý vi phạm', 'Vi phạm bị trả lại', 'Lần xử lý bị trả lại', 'Cần làm lại bàn giao', 'HV mới', 'Nhận xét Speaking chấm chéo', 'TVV hỏi tình hình học tập',
  'GVCN đã trả lời tình hình học tập', 'GV đã sửa', 'GV đã trả lời', 'GV đã xoá vi phạm', 'GVCN đã thu hồi', 'TVV đã rút yêu cầu', 'GVCN đã rút yêu cầu', 'Gửi lại, không sửa',
  '.+ (?:trả lời bình luận|bình luận|nhắc bạn trong bình luận|đã thả cảm xúc|đã sửa kết quả(?: thi thật)?|đã bỏ hoàn thành|đã xong|đã xoá việc)'].join('|')})$`);
const DOAN_HAN = /^(?:hạn|trước|ghi nhận hoặc xử lý trước) (?:\d{2}:\d{2} )?(?:T\d |CN )?\d{2}\/\d{2}/;

type Tach = { dau: string; viec: string; hv: string | null; ghi: string | null };
/** Tiêu đề máy chủ → đoạn đầu (nguyên chữ) + việc + HV. `truongTin` tách HV và lớp; ở đây chỉ bỏ các đoạn câu đã nói. */
function tach(n: TinHien, tieuDe = n.title ?? ''): Tach {
  const title = tieuDe.replace(/^Việc được giao cho bạn: /, 'Việc mới · ')   // tin gửi trước Đợt 25
    .replace(/^Phối hợp (?:xong|dừng) · SOS · /, 'Xong · Phối hợp SOS · ');   // Đợt 42a: hết bước mà còn Case → "Phối hợp SOS đã xong"
  const doan = title.split(' · '), dau = doan[0];
  if (doan.length > 1 && (DAU_BO.test(dau) || (n.loai === 'sua_xong' && / đã /.test(dau)))) doan.shift();   // Đợt 71c (K1-L06): "A đã sửa hạn, đổi phụ trách…" câu đầu đã nói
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

const dam = (s: string) => s.split('**').map((chu, i) => ({ chu, dam: i % 2 === 1 })).filter((x) => x.chu);
const hoaDau = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const noi = (...ds: (string | null | undefined)[]) => ds.filter(Boolean).join(' · ');
/** Tuần bắt đầu của tin một hẹn (`viecHen.ts`, `tuyenLe.ts`): "Bắt đầu W2 JAN 2027" hoặc "{lớp} · bắt đầu W2 JAN · không tạo việc". Tin gộp chỉ ghi khi mọi tin cùng một tuần. */
const tuanHen = (ds: readonly TinHien[]): string | null => {
  const tuan = new Set(ds.map((n) => /(?:^Bắt đầu| · bắt đầu) (W\d [A-Z]{3}(?: \d{4})?)(?: · |$)/.exec(n.body ?? '')?.[1] ?? null));
  return tuan.size === 1 ? [...tuan][0] : null;
};
const nhieuNguoi = (ds: string[]) => (ds.length > 1 ? t('{ten} và {n} người khác', { ten: ds[0], n: ds.length - 1 }) : ds[0] ?? null);

/** Câu của tin để biết đếm theo HV: `x` = tên HV hoặc "5 HV", `tuan` = tuần của hẹn. */
const CAU_HV: Partial<Record<LoaiTinChuong, (x: string, tuan?: string | null) => string>> = {
  bao_ph: (x) => t('**{x}** đã trao đổi với PH', { x }), hv_moi_lop: (x) => t('**{x}** mới vào lớp', { x }), nghi_hoc: (x) => t('**{x}** nghỉ học', { x }), tam_dung: (x) => t('**{x}** tạm dừng', { x }),
  quay_lai: (x, tuan) => (tuan ? t('**{x}** quay lại học từ {tuan}', { x, tuan }) : t('**{x}** quay lại học', { x })), hoc_tiep: (x, tuan) => (tuan ? t('**{x}** học tiếp từ {tuan}', { x, tuan }) : t('**{x}** học tiếp', { x })), co_bg: (x) => t('**{x}** đã có bàn giao', { x }), tvv_moi: (x) => t('**{x}** mới về bạn', { x }),
  khong_toi: (x) => t('**{x}** không chuyển tới nữa', { x }), chuyen_luot: (x) => t('**{x}** chuyển lớp', { x }),
};
/** Câu đếm theo tin: `x` = tên việc hoặc "4 việc" / "2 cuộc họp". */
const CAU_VIEC: Partial<Record<LoaiTinChuong, (x: string) => string>> = {
  xong: (x) => t('**{x}** đã xong', { x }), dung: (x) => t('**{x}** đã dừng', { x }), doi_nguoi: (x) => t('**{x}** đổi người phụ trách', { x }),
  hop_kq: (x) => t('**{x}** đã có kết quả', { x }), hop_doi: (x) => t('**{x}** đổi lịch', { x }), hop_huy: (x) => t('**{x}** đã huỷ', { x }),
};
const THAN_KHAC = new Set(['lenh_doi', 'tvv_lam_not', 'thoi_day']);

/** Câu của một dòng: đoạn `dam` in đậm. `duoi` = các mẩu hàng dưới, không gãy trong một mẩu. `theoDoi` = tab Đang theo dõi (bỏ vế "đã vào Đang theo dõi"). */
export function cauDong(d: DongTin, homNay: string, gioNay: string, theoDoi = false): CauTin {
  const n = d.ds[0], nhieu = d.ds.length > 1, x = tach(n), hvs = hvCua(n, homNay);
  const [bieuTuong, mau] = DAU[d.loai] ?? DAU.khac;
  const ai = n.ten_boi, than = n.body && !n.body.trimStart().startsWith('{') ? n.body : null, manh = than ? than.split(' · ') : [];
  const h = hanCua(n);
  const han: CauTin['duoi'] = !h ? [] : h.ngay === homNay ? [{ chu: h.gio ? t('hạn {gio} hôm nay', { gio: h.gio }) : t('hạn hôm nay'), han: true, mau: h.gio && h.gio < gioNay ? 'qua' : 'hom-nay' }]
    : [{ chu: t('hạn {d}', { d: h.gio ? `${h.gio} ${ngayNgan(h.ngay)}` : ngayNgan(h.ngay) }), han: true, ...(h.ngay < homNay ? { mau: 'qua' as const } : {}) }];
  const mau_ = (...ds: (string | null | undefined)[]): CauTin['duoi'] => ds.filter((s): s is string => !!s).map((chu) => ({ chu: chu.includes(' (trước: ') ? chu.split(', ').map((m) => dich(m)).join(', ') : dich(chu) }));   // N559: "LT2 (trước: LT1), Target 7, KQ 6.0"
  const hv = d.soHv > 1 ? null : hvs[0]?.ten ?? n.ten_hv;
  const tenHv = hvs.length > 1 && hvs.length < 3 && !nhieu ? hvs.map((e) => e.ten).join(', ') : d.soHv > 1 ? t('{n} HV', { n: d.soHv }) : hv;
  const tuan = tuanHen(d.ds), nguyen = dich(tuan ? (n.title ?? '').replace(/^Lộ trình mới(?= · )/, `Lộ trình mới từ ${tuan}`) : n.title ?? '');
  const ra = (dau: string, viec: string | null, duoi: CauTin['duoi'], o: Partial<CauTin> = {}): CauTin => ({ dau: dam(dau), viec: viec ? dich(viec) : null, duoi, loiNhan: null, bieuTuong, mau, ...o });
  /** Tin của bạn: câu · việc + HV · lớp + hạn. */
  const viecHv = noi(x.viec, x.viec && hv && x.viec.includes(hv) ? null : hv) || nguyen;
  const cua = (dau: string, o: Partial<CauTin> = {}) => ra(dau, viecHv, [...mau_(n.lop), ...han], o);
  /** Để biết: `truoc` = mẩu riêng của tin, rồi người · (HV) · lớp; từ hai người / hai lớp thì đếm. */
  const biet = (dau: string, truoc: (string | null)[] = [], o: Partial<CauTin> = {}, hvSau: string | null = null) =>
    ra(dau, null, mau_(...truoc, d.nguoi.length > 1 ? t('{n} người', { n: d.nguoi.length }) : d.nguoi[0], hvSau, d.lop.length > 1 ? t('{n} lớp', { n: d.lop.length }) : d.lop[0] && [dau, ...truoc].some((c) => c?.includes(d.lop[0])) ? null : d.lop[0]), o);
  const nguyenChu = () => biet(nguyen, [], { loiNhan: THAN_KHAC.has(n.kind ?? '') ? than : null });

  /* N565: tên GV đã nghỉ, lớp nào thiếu đứng ngay hàng dưới, không để tên người xoá tài khoản chiếm chỗ. */
  if (n.kind === 'nghi_chua_nguoi') return ra(nguyen, null, mau_(than));
  if (n.dedup_key?.startsWith('nguoi_nghi:')) return ra(ai ? t('**{x}** giao bạn', { x: ai }) : t('Việc mới'), nguyen, []);

  /* Đợt 71c (K1-L17): Case tự đóng khi HV Tạm dừng; tin gửi trước Đợt 62 ghi "vào Thùng rác". */
  const dong = n.dedup_key?.startsWith('case-tam-dung:') && /^Case (.+?) (đã đóng|vào Thùng rác)(?: · |$)/.exec(n.title ?? '');
  if (dong) return ra(dong[2] === 'đã đóng' ? t('**Case {x}** đã đóng, HV tạm dừng', { x: dich(dong[1]) }) : t('**Case {x}** vào Thùng rác, HV tạm dừng', { x: dich(dong[1]) }), hv, mau_(n.lop), { bieuTuong: 'dung', mau: 'vang' });

  switch (d.loai) {
    case 'giao': return cua(ai ? t('**{x}** giao bạn', { x: ai }) : t('Việc mới'));
    case 'viec_moi': return cua(t('Việc mới'));
    case 'den_luot': {
      const chot = /^Bạn sẽ chốt: (.+)$/.exec(x.viec);
      return ra(t('Đến lượt bạn'), chot ? noi(chot[1], hv) : viecHv, [...mau_(n.lop), ...han]);
    }
    case 'con_xong': return cua(t('Việc con đã xong'));
    case 'xin_han': return cua(ai ? t('**{x}** đề nghị hạn mới', { x: ai }) : t('Đề nghị hạn mới'), { loiNhan: than });
    case 'qua_han_toi': return cua(ngayTheoGioVN(n.created_at) === homNay ? t('Quá hạn từ hôm nay') : t('Đã quá hạn'));
    case 'sap_gio': return cua(t('Sắp tới giờ hạn'));
    case 'khan': return cua(ai ? t('**{x}** đặt Khẩn cấp', { x: ai }) : t('Khẩn cấp'));
    case 'cho_duyet': return ra(ai ? t('**{x}** chờ duyệt', { x: ai }) : t('Chờ bạn duyệt'), null, han.length ? han : mau_(n.lop), { viec: hoaDau(dich(viecHv.replace(/^Duyệt /, ''))) });
    case 'nhac_ten': return cua(ai ? t('**{x}** nhắc bạn', { x: ai }) : t('Nhắc tên bạn'), { loiNhan: than });
    case 'binh_luan':
      if (nhieu) return ra(t('**{n} bình luận** mới', { n: d.ds.length }), viecHv, mau_(nhieuNguoi(d.nguoi), d.lop[0]));
      return cua(/ trả lời bình luận$/.test(x.dau) && ai ? t('**{x}** trả lời bạn', { x: ai }) : ai ? t('**{x}** bình luận', { x: ai }) : t('Bình luận mới'), { loiNhan: than });
    case 'hv_vao': case 'sap_nhan': {
      const sap = d.loai === 'sap_nhan', so = /(\d+) HV/.exec(n.title ?? ''), lop = /vào lớp (.+)$/.exec(n.title ?? '')?.[1] ?? n.lop;
      const tu = manh.filter((m) => /^Từ /.test(m)), con = manh.filter((m) => !/^Từ /.test(m)).map((m) => (tenHv && m.startsWith(`${tenHv}: `) ? m.slice(tenHv.length + 2) : m.replace(/^vào lớp từ /, '')));
      return ra(sap ? t('HV sắp chuyển tới') : t('HV mới vào lớp'), tenHv ?? (so ? t('{n} HV', { n: Number(so[1]) }) : nguyen), mau_(...tu, lop && sap ? t('vào {lop}', { lop }) : lop, ...con));
    }
    case 'nx_speaking': {
      const ten = nhieuNguoi(d.nguoi) ?? /chấm bởi (.+)$/.exec(than ?? '')?.[1];
      return ra(ten ? t('**{x}** nhận xét Speaking', { x: ten }) : t('Nhận xét Speaking'), tenHv ?? nguyen, mau_(...d.lop, / · (MT\d+(?:\.\d)?)/.exec(n.title ?? '')?.[1]));
    }
    case 'chuyen_luot': {
      const dau = x.dau, mot = hvs.length === 1 ? hvs[0] : null;
      /* N493: tên việc hai phần ("Nhận thông tin · Chuyển lớp") — bỏ đúng mẩu tên HV ở cuối, không cắt sau phần đầu. */
      const ten = (n.title ?? '').split(' · ').slice(0, -1).join(' · ') || dau;
      if (d.cuaBan) return ra(t('Việc mới'), mot ? noi(ten, mot.ten) : nguyen, mau_(...(mot?.chu?.split(' · ') ?? [])));
      return hvs.length && dau === 'Chuyển lớp' ? biet(CAU_HV.chuyen_luot!(mot?.ten ?? t('{n} HV', { n: d.soHv })), mot?.chu?.split(' · ') ?? (mot ? manh : [])) : nguyenChu();
    }
    case 'yc_kq': {
      const m = /^(.*?) · (Đã duyệt|Bị từ chối|Đã trả lời|Tự đóng)(?:: ?([\s\S]*))?$/.exec(n.title ?? '');
      const viecCua = (title: string) => { const v = tach(n, title).viec; return noi(v, hv && v.includes(hv) ? null : hv) || nguyen; };
      if (!m) {
        const doan = (n.title ?? '').split(' · ');
        return doan.length > 1 && !/^Yêu cầu /.test(doan[0]) ? ra(dich(doan[0]), viecCua(doan.slice(1).join(' · ')), mau_(n.lop), { loiNhan: than, bieuTuong: 'cong', mau: 'nhan' }) : cua(t('Yêu cầu có kết quả'), { loiNhan: than });
      }
      const viec = viecCua(m[1].replace(/^Yêu cầu /, '')), duoi = mau_(n.lop), loiNhan = m[3]?.trim() || than;
      if (m[2] === 'Đã duyệt') return ra(ai ? t('**{x}** đã duyệt yêu cầu', { x: ai }) : t('Yêu cầu đã được duyệt'), viec, duoi, { loiNhan });
      if (m[2] === 'Bị từ chối') return ra(ai ? t('**{x}** từ chối yêu cầu', { x: ai }) : t('Yêu cầu bị từ chối'), viec, duoi, { loiNhan, bieuTuong: 'quay', mau: 'do' });
      if (m[2] === 'Đã trả lời') return ra(ai ? t('**{x}** trả lời yêu cầu', { x: ai }) : t('Yêu cầu đã có câu trả lời'), viec, duoi, { loiNhan, bieuTuong: 'bong_bong', mau: 'nhan' });
      return ra(t('Yêu cầu tự đóng'), viec, duoi, { loiNhan, bieuTuong: 'dung', mau: 'vang' });
    }
    case 'tra_lai': {
      const lan = /^Lần xử lý/.test(x.dau);
      return cua(ai ? (lan ? t('**{x}** trả lại lần xử lý', { x: ai }) : t('**{x}** trả lại vi phạm', { x: ai })) : lan ? t('Lần xử lý bị trả lại') : t('Vi phạm bị trả lại'), { loiNhan: than });
    }
    case 'da_sua_vp': {
      const CAU: Partial<Record<string, (x: string) => string>> = {
        'GV đã sửa': (y) => t('**{x}** đã sửa vi phạm', { x: y }), 'GV đã trả lời': (y) => t('**{x}** đã trả lời', { x: y }), 'GV đã xoá vi phạm': (y) => t('**{x}** đã xoá vi phạm', { x: y }),
        'GVCN đã thu hồi': (y) => t('**{x}** đã thu hồi vi phạm', { x: y }), 'TVV đã rút yêu cầu': (y) => t('**{x}** đã rút yêu cầu', { x: y }), 'GVCN đã rút yêu cầu': (y) => t('**{x}** đã rút yêu cầu', { x: y }), 'Gửi lại, không sửa': (y) => t('**{x}** gửi lại, không sửa', { x: y }),
      };
      const cau = CAU[x.dau];
      return cua(cau && ai ? cau(ai) : DAU_BO.test(x.dau) ? dich(x.dau) : t('Vi phạm đã sửa'), { loiNhan: than });
    }
    case 'sos': {
      const sos = / · /.test(n.title ?? '');
      return ra(!sos ? 'SOS' : /^SOS \d/.test(x.dau) ? `**${x.dau}**` : dich(x.dau), sos ? noi(...x.viec.split(' · ').filter((s) => s !== dich(x.dau)), hv) || nguyen : nguyen, [...mau_(n.lop, ...manh), ...han]);
    }
    case 'xu_ly_vp': {
      const moi = x.dau === 'Vi phạm mới';   // N503: chờ GVCN quyết, chưa bắt buộc xử lý
      return ra(moi ? t('Vi phạm mới') : t('Cần xử lý vi phạm'), moi && d.soHv > 1 ? tenHv : viecHv, [...mau_(ai ?? x.ghi, n.lop), ...han]);
    }
    case 'head_duyet': return ra(t('Head đã duyệt'), viecHv.replace(/^Head đã duyệt /, ''), [...mau_(n.lop), ...han]);
    case 'tinh_hinh': {
      const hoi = /hỏi tình hình/.test(x.dau), tra = /trả lời tình hình/.test(x.dau);
      return cua(ai && hoi ? t('**{x}** hỏi tình hình học tập', { x: ai }) : ai && tra ? t('**{x}** trả lời tình hình học tập', { x: ai }) : hoi || tra ? dich(x.dau) : t('Tình hình học tập'), { loiNhan: hoi || tra ? than : null });
    }
    case 'lam_lai_bg': return cua(t('Cần làm lại bàn giao'), { loiNhan: than });
    case 'loi_may': return ra(t('Chưa làm được'), nguyen.replace(/^Chưa làm theo được: /, ''), han, { loiNhan: than });

    // ---- để biết
    case 'vi_pham': {
      const so = d.ds.reduce((s, m) => s + Math.max(1, m.hv?.length ?? 0), 0);
      const nhac = d.ds.every((m) => /^Nhắc nhở/.test(m.title ?? ''));
      if (so > 1) return biet(nhac ? t('**{n} nhắc nhở** mới', { n: so }) : t('**{n} vi phạm** mới', { n: so }));
      return hv ? biet(nhac ? t('**{x}** có nhắc nhở mới', { x: hv }) : t('**{x}** có vi phạm mới', { x: hv }), [x.viec]) : nguyenChu();
    }
    case 'vp_doi': {
      if (nhieu) return biet(t('**{n} vi phạm** đã đổi', { n: d.ds.length }));
      return hv ? biet(t('**{x}** có vi phạm đã đổi', { x: hv }), [x.dau === 'Không xử lý vi phạm' ? t('GVCN không xử lý') : x.dau], { loiNhan: than }) : nguyenChu();
    }
    case 'qua_han': {
      if (/tự đóng/.test(n.title ?? '')) return nguyenChu();
      if (nhieu) return biet(theoDoi ? t('**{n} việc** quá hạn', { n: d.ds.length }) : t('**{n} việc** quá hạn, đã vào Đang theo dõi', { n: d.ds.length }));
      return hv ? biet(theoDoi ? t('**{x}** có việc quá hạn', { x: hv }) : t('**{x}** có việc quá hạn, đã vào Đang theo dõi', { x: hv })) : nguyenChu();
    }
    case 'case_dong':
      return nhieu ? biet(t('**{n} Case** đã đóng', { n: d.ds.length })) : hv ? biet(t('**{x}** đã đóng Case', { x: hv })) : nguyenChu();
    case 'bc_ph_dot': {
      const m = /^(.*): (?:(\d+) lớp thiếu|đủ (\d+ ?\/ ?\d+) lớp)$/.exec(n.title ?? '');
      if (!m) return nguyenChu();
      const ten = mau_(...tenDotBcPh(m[1].replace(/^Báo cáo PH · /, '')).split(' · '));
      return m[2] ? ra(t('**{n} lớp** còn thiếu Báo cáo PH', { n: Number(m[2]) }), null, ten) : ra(t('Báo cáo PH đủ **{so} lớp**', { so: m[3].replace(/ /g, '') }), null, ten, { bieuTuong: 'xong', mau: 'la' });
    }
    case 'bc_ph_han': return h ? ra(t('**Hạn Báo cáo PH** sớm hơn'), null, [...mau_(n.lop), ...han, ...mau_(...manh)]) : nguyenChu();
    case 'vang_test': {
      const v = docThan(n), em: any[] = Array.isArray(v.em) ? v.em : [];
      if (!em.length) return nguyenChu();
      const huy = em.filter((e) => e.huy).length, doi = em.length - huy;
      const sau = [doi ? t('{n} đã dời lịch', { n: doi }) : null, huy ? t('{n} đã huỷ', { n: huy }) : null].filter(Boolean).join(', ');
      return ra(`${t('**{n} HV** vắng Test', { n: v.soEm ?? d.soHv })}, ${sau}`, null, mau_(v.lop ?? n.lop, v.tuan ? tuanLich(v.tuan, homNay) : null));
    }
    case 'cam_xuc': {
      const m = /^(.+?)(?: và (\d+) người khác)? đã thả cảm xúc$/.exec(x.dau);
      if (!m) return nguyenChu();
      return ra(m[2] ? t('**{x}** và {n} người khác thả cảm xúc', { x: m[1], n: Number(m[2]) }) : t('**{x}** thả cảm xúc', { x: m[1] }), null, mau_(viecHv), { loiNhan: than });
    }
    case 'sua_xong': {
      const m = /^(.+?) (đã .+)$/.exec(x.dau);
      if (hv && m?.[2] === 'đã sửa kết quả thi thật') return ra(t('**{x}** · Sửa kết quả thi thật', { x: hv }), null, mau_(n.lop, ai ?? m[1]));
      return m && / · /.test(n.title) ? ra(`**${ai ?? m[1]}** ${dich(m[2])}`, null, mau_(viecHv)) : nguyenChu();
    }
  }
  if (d.loai === 'doi_nguoi' && !nhieu && x.dau === 'Đã hoàn tác giao việc') return biet(`**${t('Đã hoàn tác giao việc')}**`, [], { viec: dich(viecHv) });
  if (d.loai === 'dung' && d.ds.every((m) => / đã xoá việc · /.test(m.title ?? ''))) {
    if (nhieu) return biet(t('**{n} việc** đã xoá', { n: d.ds.length }));
    return ra(t('**{x}** đã xoá việc', { x: ai ?? x.dau.replace(/ đã xoá việc$/, '') }), viecHv, mau_(n.lop));
  }
  const cauViec = CAU_VIEC[d.loai];
  if (cauViec) {
    const hop = d.loai === 'hop_kq' || d.loai === 'hop_doi' || d.loai === 'hop_huy';
    if (nhieu) return biet(cauViec(hop ? t('{n} meeting', { n: d.ds.length }) : t('{n} việc', { n: d.ds.length })));
    /* Đợt 71c (K1-L16): "Huỷ họp · {HV}" không có tên việc riêng. */
    if (d.loai === 'hop_huy' && hv && /^Huỷ (?:họp|meeting) · /.test(n.title ?? '')) return biet(t('**Meeting với {x}** đã huỷ', { x: hv }));
    const r = biet(cauViec(x.viec || nguyen), [], {}, hv);
    return than && (d.loai === 'doi_nguoi' || d.loai === 'hop_doi') ? { ...r, duoi: [...r.duoi, ...mau_(than)] } : r;
  }
  const cauHv = CAU_HV[d.loai];
  if (cauHv && (tenHv || nhieu)) return biet(cauHv(d.soHv > 1 ? t('{n} HV', { n: d.soHv }) : tenHv ?? t('{n} HV', { n: d.soHv }), tuan));
  /* N577: xác nhận bàn giao nhiều HV của một lớp là một dòng. */
  if (nhieu && n.dedup_key?.startsWith('ban_giao_xn:')) return ra(t('**{x}** đã xác nhận bàn giao {n} HV', { x: nhieuNguoi(d.nguoi) ?? 'GVCN', n: d.soHv }), null, mau_((n.title ?? '').split(' · ').at(-1)), { bieuTuong: 'thu_muc', mau: 'nhan' });
  const ve = /^HV về lại (lớp|lộ trình) cũ · /.exec(n.title ?? '');   // N558
  if (ve && hv) return ra(ve[1] === 'lớp' ? t('**{x}** về lại lớp cũ', { x: hv }) : t('**{x}** về lại lộ trình cũ', { x: hv }), null, mau_(n.lop ?? (n.title ?? '').split(' · ').at(-1), ...manh), { bieuTuong: 'nguoi', mau: 'nhan' });
  return nguyenChu();
}

/** Nhiều tin góc màn cùng hiện (N429): mã lớp đứng sau câu. Tin gộp nhiều lớp, hoặc câu / việc đã có mã lớp, thì không thêm. */
export const lopGon = (d: DongTin, c: CauTin): string | null =>
  d.lop.length === 1 && !`${c.dau.map((x) => x.chu).join('')} ${c.viec ?? ''}`.includes(d.lop[0]) ? d.lop[0] : null;

/** Các hàng khi trải: mỗi HV của mỗi tin một hàng, mới trước. `dau` = hàng đầu của tin (chỗ đặt nút đánh dấu). */
export function hangTrai(d: DongTin, homNay?: string): HangTin[] {
  const lop = (n: TinHien) => (d.lop.length > 1 ? n.lop : null);
  return d.ds.flatMap((n) => {
    const viec = d.loai === 'case_dong' ? /Case(?: \S+)?(?= của )/.exec(n.title ?? '')?.[0] ?? '' : tach(n, (n.title ?? '').replace(/^TVV đã báo PH (.)/, (_, c: string) => c.toUpperCase())).viec.replace(`${t('Trao đổi với PH')} · `, '');   // câu đầu dòng đã nói "đã trao đổi với PH"
    const hv = hvCua(n, homNay);
    if (!hv.length) return [{ khoa: `${n.id}:0`, n, ten: viec || dich(n.title ?? ''), chu: lop(n) ?? '', luc: n.created_at, dau: true }];
    return hv.map((h, i) => ({ khoa: `${n.id}:${i}`, n: h.duong ? { ...n, duong: h.duong } : n, ten: h.ten, chu: h.chu ?? noi(viec === h.ten ? null : viec, lop(n)), luc: h.luc ?? n.created_at, dau: i === 0 }));
  });
}

const THU = [t('Chủ nhật'), t('Thứ Hai'), t('Thứ Ba'), t('Thứ Tư'), t('Thứ Năm'), t('Thứ Sáu'), t('Thứ Bảy')];
/** Giờ ở cột phải: Hôm nay, Hôm qua chỉ giờ · Tuần này "Thứ Ba 17:20" · Trước đó dd/mm/yy. */
export function gioDong(iso: string, homNay: string): string {
  const k = nhomNgayTin(iso, homNay);
  if (k === 'truoc') return ngayNgan(iso);
  return k === 'tuan-nay' ? `${THU[new Date(`${ngayTheoGioVN(iso)}T00:00:00Z`).getUTCDay()]} ${gioVnHm(iso)}` : gioVnHm(iso);
}
