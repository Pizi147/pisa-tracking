/**
 * Đợt 23 (N397): một tin của chuông là LOẠI gì, có phải của riêng người nhận không, gộp với tin nào. Máy chủ ghi ba điều này lúc gửi (`platform/audit.ts`), web chỉ đọc.
 * Khoá tin thắng `kind`, `kind` thắng chữ; khoá dài hơn thắng khoá ngắn hơn. Tin không nhận ra → `khac`: giữ nguyên chữ, không gộp.
 */
import { chuHeThong } from './chuHeThong.ts';
import { laTinViec } from './chuong.ts';

export type LoaiTinChuong =
  // của bạn
  | 'giao' | 'viec_moi' | 'den_luot' | 'con_xong' | 'xin_han' | 'qua_han_toi' | 'hv_vao' | 'sap_nhan' | 'nx_speaking' | 'chuyen_luot'
  | 'khan' | 'nhac_ten' | 'binh_luan' | 'yc_kq' | 'tra_lai' | 'da_sua_vp' | 'sos' | 'xu_ly_vp' | 'head_duyet' | 'tinh_hinh' | 'lam_lai_bg'
  | 'loi_may' | 'cho_duyet' | 'sap_gio'
  // để biết
  | 'bao_ph' | 'xong' | 'dung' | 'doi_nguoi' | 'hop_kq' | 'hop_doi' | 'hop_huy' | 'qua_han' | 'vi_pham' | 'vp_doi' | 'hv_moi_lop'
  | 'nghi_hoc' | 'tam_dung' | 'quay_lai' | 'case_dong' | 'hoc_tiep' | 'co_bg' | 'bc_ph_dot' | 'bc_ph_han' | 'tvv_moi' | 'khong_toi'
  | 'vang_test' | 'cam_xuc' | 'sua_xong' | 'doi_viec' | 'khac';

/** Đuôi khoá của tin "Đã huỷ hẹn" sinh vì HV Kết thúc học (N555): chuông không ẩn tin này. */
export const DUOI_HUY_KT = ':kt';

/** Phần Đợt 23 của một tin trả về web (`/notifications`, `tinMoi.ds`), cộng với các trường đã có. `hv` chỉ có ở tin nhiều HV, đã bỏ HV nghỉ học / đã xoá (có thể rỗng). */
export type TinDoc = {
  loai: LoaiTinChuong; cua_ban: 0 | 1; gop: string | null; boi: number | null; ten_boi: string | null;
  hv: { id: number; ten: string; /** Đợt 79c: lớp đang học. */ lop?: string | null }[] | null;
};

/** Đợt 25c (N405 ⑩): câu của tin khi việc bị rút lại — một chỗ cho việc tính lúc đọc (`ghiDe.ts`), việc giao tay và xoá việc (`mgmttasks.ts`); cùng chữ `hoanTacGiao` (`giaoViec.ts`). */
export const tinRutViec = {
  hoanTac: (viec: string) => `Đã hoàn tác giao việc · ${viec}`,
  veLai: (viec: string) => `Việc về lại bạn · ${viec}`,
  xoa: (ai: string, viec: string) => `${ai} đã xoá việc · ${viec}`,
};

/** Đợt 96 (N637): các ô của việc mà đổi thì báo người theo dõi, theo thứ tự kể trong tin (mô tả cuối vì là lời người gõ). */
export const NHAN_O_DOI = { ten: 'tên', han: 'hạn', nguoi: 'người phụ trách', hang_muc: 'hạng mục', lop: 'lớp', hv: 'HV', lap: 'lịch lặp', mo_ta: 'mô tả' } as const;
export type ODoi = keyof typeof NHAN_O_DOI;
/** Một ô đã đổi, ở thân tin `{ doi: MucDoi[] }`. `tu` / `den`: dấu của giá trị trước, sau (biết đã về như cũ chưa). Người không đọc được nội dung việc thì không có `cu`, `moi`. */
export type MucDoi = { o: ODoi; cu?: string | null; moi?: string | null; tu: string; den: string };

export type TinXep = {
  kind: string; dedupKey: string; title: string; body?: string | null;
  /** null = tin cũ, chưa ghi nhóm. */
  nhom: 'viec' | 'biet' | null;
  /** Người giao tay (không phải máy sinh việc theo luật). */
  tay?: boolean;
  /** Tin để biết nhưng gửi đích danh người này: kết quả yêu cầu của mình, lời đáp cho mình. */
  cuaBan?: boolean;
  /** Khoá gộp chỗ gửi tự đặt. */
  gop?: string | null;
};
type Xep = LoaiTinChuong | ((n: TinXep) => LoaiTinChuong);

/** Loại để biết: gộp theo tên loại, trừ `KHONG_GOP`. */
const DE_BIET = new Set<LoaiTinChuong>(['bao_ph', 'xong', 'dung', 'doi_nguoi', 'hop_kq', 'hop_doi', 'hop_huy', 'qua_han', 'vi_pham', 'vp_doi', 'hv_moi_lop', 'nghi_hoc', 'tam_dung', 'quay_lai',
  'case_dong', 'hoc_tiep', 'co_bg', 'bc_ph_dot', 'bc_ph_han', 'tvv_moi', 'khong_toi', 'vang_test', 'cam_xuc', 'sua_xong', 'doi_viec']);
const KHONG_GOP = new Set<LoaiTinChuong>(['bc_ph_han', 'vang_test', 'cam_xuc', 'sua_xong', 'doi_viec']);
/** Của người nhận dù gửi nhóm để biết. */
const LUON_CUA_BAN = new Set<LoaiTinChuong>(['tinh_hinh', 'da_sua_vp', 'sap_gio', 'den_luot', 'con_xong']);

const giaoHoacDoi: Xep = (n) => (n.nhom === 'viec' ? (n.tay ? 'giao' : 'viec_moi') : n.nhom === 'biet' || /^(Việc chuyển sang|Đã hoàn tác giao việc)/.test(n.title) ? 'doi_nguoi' : 'viec_moi');
const vaoLop: Xep = (n) => (n.nhom === 'viec' ? 'hv_vao' : 'hv_moi_lop');
const viPham: Xep = (n) => (n.kind === 'discipline' ? 'xu_ly_vp' : 'vi_pham');

const KHOA: Record<string, Xep> = {
  'vh:lap:': 'viec_moi', 'hop-moi:': 'viec_moi', 'bao-ph-moi:': 'viec_moi', 'kl-ft:': 'viec_moi', 'case_giao:': 'viec_moi', 'case_nhan:': 'viec_moi', 'nhan_case:': 'viec_moi', 'pa_moi:': 'viec_moi',
  'phan_cong_moi:': 'viec_moi', 'sap_day:': 'viec_moi', 'doi-gv:': 'viec_moi', 'cl-bg:': 'viec_moi', 'cl-nt:': 'viec_moi', 'signal:': 'viec_moi', 'sos-case:': 'viec_moi', 'case-mt:': 'viec_moi', 'case_review:': 'viec_moi', 'bo-tro-mien-phi:': 'viec_moi',
  'ghi-de:': giaoHoacDoi, 'bc-ph-nguoi:': giaoHoacDoi, 'doi-cham:': giaoHoacDoi, 'nguoi_nghi:': giaoHoacDoi, 'doi-cn:': giaoHoacDoi, 'xep-lich-lop:': giaoHoacDoi,
  'chot-ho:': 'den_luot', 'de-nghi-han:': 'xin_han', 'khan-dong:': 'khan', 'bl:nhac:': 'nhac_ten', 'bl:cx:': 'cam_xuc', 'bl:': 'binh_luan',
  'duyet_moi:': 'cho_duyet', 'duyet-yt:': 'cho_duyet', 'dang_ky:': 'cho_duyet', 'qua_han_duyet:': 'cho_duyet',
  'duyet_ket_qua:': 'yc_kq', 'duyet_huy:': 'yc_kq', 'sua_tra_loi:': 'yc_kq', 'tu_duyet:': 'yc_kq',
  'tinh-hinh-hoi:': 'tinh_hinh', 'tinh-hinh-tra-loi:': 'tinh_hinh', 'tinh-hinh-tu-chot:': 'tinh_hinh', 'tinh-hinh-bao:': 'bao_ph', 'bao-ph-vp:': 'bao_ph',
  'tra-lai-kp:': 'da_sua_vp', 'tra-lai-mo:': 'khac',
  /* Phía GV cùng khoá: TVV rút / đã báo PH — không phải "GV đã sửa". */
  'tra-lai-kq:': (n) => (/^(TVV đã|GVCN đã rút|Hệ thống rút)/.test(n.title) ? 'khac' : 'da_sua_vp'),
  'tra-lai:': (n) => (/^tra-lai:\d+:nhan:/.test(n.dedupKey) ? 'viec_moi' : /^tra-lai:\d+:cu:/.test(n.dedupKey) ? 'doi_nguoi' : 'tra_lai'),
  'lenh_loi:': 'loi_may', 'phan_cong_loi:': 'loi_may', 'buoc_tiep_loi:': 'loi_may', 'hen_quay_lai_loi:': 'loi_may', 'tu_duyet_loi:': 'loi_may',
  'lam_lai_ban_giao:': 'lam_lai_bg', 'sos:': 'sos', 'vang-thuong:': 'sos', 'yt-bat-buoc:': 'xu_ly_vp', 'yt-yc:': 'xu_ly_vp', 'vp-cn:': 'xu_ly_vp', 'nxs:': 'nx_speaking',
  'transfer:': vaoLop, 'hv-moi:': vaoLop, 'tuyen-le:hv_moi:': vaoLop,
  'sap_nhan:': (n) => (n.title.startsWith('Đã nhận') ? (n.nhom === 'viec' ? 'hv_vao' : 'hv_moi_lop') : 'sap_nhan'),
  'cl-luot:': 'chuyen_luot', 'cl-ngay:': 'chuyen_luot', 'vang_lop:': 'vang_test', 'xoa-vh:': 'dung', 'hop-bo:': 'hop_huy',
  'qua-han-vh:': (n) => (n.nhom === 'viec' ? 'qua_han_toi' : 'qua_han'), 'qua-han:': 'qua_han', 'qua-han-30:': 'qua_han',
  'vp-tvv:': 'vi_pham', 'yt-vao-lan:': 'vi_pham', 'yt-moi:': viPham,
  'yt-khong:': 'vp_doi', 'yt-thu-hoi:': 'vp_doi', 'yt-thay-the:': 'vp_doi', 'yt-khoi-phuc:': 'vp_doi', 'bac-tinh-lai:': 'vp_doi', 'sua-lan:': 'vp_doi', 'bao-ph-dong:': 'vp_doi', 'vp-rut:': 'vp_doi', 'vp-xoa:': 'vp_doi',
  'yt-da-duyet:': (n) => (n.kind === 'yt_da_duyet' ? 'head_duyet' : 'vp_doi'),
  'ket-thuc-hoc:': 'nghi_hoc', 'tuyen-le:dung_hoc:': 'nghi_hoc', 'tuyen-le:tam_dung:': 'tam_dung', 'tam-dung-lo:': 'tam_dung', 'tuyen-le:quay_lai:': 'quay_lai', 'quay-lai-lo:': 'quay_lai',
  'tuyen-le:hoc_tiep:': (n) => (n.kind === 'hoc_tiep' ? 'hoc_tiep' : 'khac'),
  'case_dong_gv:': 'case_dong', 'case_dong_gv_cu:': 'case_dong', 'hoc_tiep:': 'hoc_tiep', 'ban_giao_xong:': 'co_bg', 'bc_ph_dot:': 'bc_ph_dot', 'bc-ph-han:': 'bc_ph_han', 'bc-ph-them:': 'viec_moi',
  'doi-tvv:': (n) => (n.nhom === null ? 'khac' : 'tvv_moi'), 'khong-toi:': 'khong_toi', 'sap-gio:': 'sap_gio',
};
const DAU_KHOA = Object.keys(KHOA).sort((a, b) => b.length - a.length);

const KIND: Record<string, Xep> = {
  discipline: 'xu_ly_vp', yt_da_duyet: 'head_duyet', dang_ky: 'cho_duyet', duyet_moi: 'cho_duyet', duyet_ket_qua: 'yc_kq', duyet_tu_choi: 'yc_kq',
  /* "Khôi phục phần thi…" và tin gửi để biết không có gì phải duyệt. */
  schedule_move: (n) => (n.nhom === 'biet' || (n.nhom === null && n.title.startsWith('Khôi phục')) ? 'khac' : 'cho_duyet'),
};

/** `gv:{loại việc}:{id}:{sự kiện}…` */
const SU_KIEN: Record<string, (n: TinXep, viec: string) => LoaiTinChuong> = {
  giao: (n) => (giaoHoacDoi as (n: TinXep) => LoaiTinChuong)(n),
  pt: (n) => (giaoHoacDoi as (n: TinXep) => LoaiTinChuong)(n),
  ket_qua: (n, v) => (v === 'bao_ph' ? 'bao_ph' : n.title.startsWith('Đến lượt bạn') ? 'den_luot' : v === 'meeting' ? 'hop_kq' : 'xong'),
  doi_ket_qua: (n, v) => (v === 'bao_ph' ? 'bao_ph' : v !== 'meeting' ? 'xong' : chuHeThong(n.title).includes('Xếp lịch meeting') ? 'hop_doi' : 'hop_kq'),
  xong: (n, v) => (n.title.startsWith('Mọi việc con đã xong') ? 'con_xong' : /^(?:Phối hợp d|D)ừng · /.test(n.title) ? 'dung' : v === 'bao_ph' ? 'bao_ph' : 'xong'),
  dung: (n) => (n.title.startsWith('Đã huỷ · ') ? 'khac' : 'dung'), bo: () => 'dung', huy_cha: () => 'dung', huy_hop: () => 'hop_huy', khan: () => 'khan', sua: () => 'sua_xong', doi: () => 'doi_viec', binh_luan: () => 'binh_luan',
};

function loaiCua(n: TinXep): LoaiTinChuong {
  const gv = /^gv:([^:]+):[^:]+:([^:]+)/.exec(n.dedupKey);
  if (gv) return SU_KIEN[gv[2]]?.(n, gv[1]) ?? 'khac';
  const dau = DAU_KHOA.find((k) => n.dedupKey.startsWith(k));
  const x = dau ? KHOA[dau] : KIND[n.kind] ?? 'khac';
  return typeof x === 'string' ? x : x(n);
}

/** `nhom` null = tin cũ lúc migrate: `cua_ban` theo mặc định của loại; loại `khac` theo `laTinViec`. */
export function xepTin(n: TinXep): { loai: LoaiTinChuong; cua_ban: 0 | 1; gop: string | null } {
  let loai = loaiCua(n);
  if (n.nhom === 'viec' && DE_BIET.has(loai)) loai = 'khac';   // việc của người nhận không bao giờ xếp thành để biết (sẽ bị gộp, không lên hộp góc màn)
  const cuaBan = n.nhom === 'viec' || !!n.cuaBan || LUON_CUA_BAN.has(loai)
    || (n.nhom === null && (loai === 'khac' ? laTinViec({ kind: n.kind }) : !DE_BIET.has(loai)));
  return { loai, cua_ban: cuaBan ? 1 : 0, gop: n.gop ?? gopCua(n, loai, cuaBan) };
}
function gopCua(n: TinXep, loai: LoaiTinChuong, cuaBan: boolean): string | null {
  if (loai === 'binh_luan') return `bl:${n.dedupKey.split(':').slice(1, 3).join(':')}`;   // `gv:{loại}:{id}:binh_luan:…` và `bl:{loại}:{id}:…`
  if (loai === 'bc_ph_dot') {   // `bc_ph_dot:{đợt}:{ngày}` = còn thiếu · `bc_ph_dot:xong:{đợt}` = đủ
    const du = n.dedupKey.startsWith('bc_ph_dot:xong:');
    return `bc_ph_dot:${du ? n.dedupKey.slice(15) : n.dedupKey.slice(10).replace(/:[^:]*$/, '')}:${du ? 'du' : 'thieu'}`;
  }
  /* `qua-han-30:` = "N việc … đã tự đóng": gộp vào dòng quá hạn thì mất ý tự đóng. */
  return cuaBan || !DE_BIET.has(loai) || KHONG_GOP.has(loai) || n.dedupKey.startsWith('qua-han-30:') ? null : loai;
}
