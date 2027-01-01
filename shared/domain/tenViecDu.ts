/**
 * Đợt 39a-3 (N493, `docs/superpowers/specs/2026-12-26-gop-y-v75/ten-viec.md`): MỘT hàm dựng tên việc, ba phần: việc · đầu việc chính (đậm) · một mẩu nhạt.
 * Dòng danh sách, đầu panel, chuông, Nhắc việc, thư, Đang theo dõi cùng gọi. Chỉ đọc trường máy chủ đã trả: Xếp lịch họp vi phạm không có bậc ở trường nào (N298 ⑤)
 * nên không bao giờ ghi bậc.
 */
import { dich, t } from '../i18n/index.ts';
import { tenDotBcPh } from './baoCaoPh.ts';
import { chuHeThong } from './chuHeThong.ts';
import { boTenEm, laChaSos } from './gopViec.ts';
import { tuanLich } from './hienThiNgay.ts';
import { tenLoaiBai } from './normal.ts';
import { tenHop } from './sos.ts';
import { TEN_GAN_TVV, TEN_GHI_NHAN_XU_LY, nhanMucCv, mucCuaViec, tenMucCua } from './tongQuan.ts';
import { TEN_KHONG_NANG, bacNgan, nhanBacGon } from './yThuc.ts';

export type TenViecDu = { viec: string; dau: string | null; nhat: string | null };
/** Trường tên việc đọc (`WorkItem`, dòng Đã hoàn thành, dòng Đang theo dõi đều đủ). */
export type ViecCoTen = {
  key: string; group: string; tieuDe: string; phu?: string | null; contextLabel?: string | null; statusLabel?: string | null; actionLabel?: string | null; reason?: string | null;
  studentName?: string | null; classCode?: string | null; hocVienLienQuan?: string | null; kind?: string | null; hangMuc?: string | null; nhomViec?: { id: number; ten: string; thuTu: number } | null;
  loaiBaoPh?: string | null; /** N524 ②: lần không nâng bậc. */ chiNhac?: true; nhomChuyenLop?: { lopId: number; chiTiet?: string | null } | null; lopCu?: readonly string[] | null;
  luot?: string | null; attemptNo?: number | null; tuanThi?: string | null; loaiPa?: string | null; /** Case tự tạo / loại PA (việc đã xong). */ ten?: string;
  xuLyId?: number; chonBuoc?: true; conTong?: number; conXong?: number; baiQuaHan?: number; nguoiHoi?: string; nguoiTraLoi?: string; /** N167: tên người dùng đặt lại — luôn thắng. */ tenRieng?: string;
  gopHien?: true; con?: readonly unknown[] | null;
  /** Đợt 50b: tên riêng của bài (lớp có bài tự đặt). */ tenBai?: string;
  /** Dòng chấm: mọi lượt của dòng ("MT1, MT4"). */ luotNhan?: string;
};

const MA_TUAN = /\b(W[1-5] [A-Z]{3}(?: \d{4})?)\b/;
/** Lượt của việc chấm / Case: MT n · Progress · Final · Checkpoint · Test · MT0; không có → null. */
export function luotViec(it: ViecCoTen): string | null {
  if (it.tenBai) return it.tenBai;
  const cham = it.group === 'score';
  if (cham && it.luotNhan?.includes(', ')) return it.luotNhan;   // Đợt 61 ý 77: lớp có HV ở nhiều lượt thì ghi đủ, như tin gửi GV (`attemptNo` chỉ là lượt của HV đầu)
  if (cham && it.kind === 'progress') return 'Progress';
  if (cham && it.kind === 'final') return 'Final';
  if (cham && it.kind === 'checkpoint') return tenLoaiBai(it.kind, it.attemptNo) ?? null;   // Đợt 50a: bài của lớp không có Test tên "Test"
  if (cham && it.kind === 'mt0') return 'MT0';   // MT0 ở lớp thường mang `luot` = 'thuong:mt0'
  const n = /^mt:(\d+)$/.exec(it.luot ?? '')?.[1] ?? /^MT(\d+)$/.exec(it.contextLabel ?? '')?.[1] ?? (cham && it.attemptNo ? String(it.attemptNo) : null);
  return n ? `MT${n}` : /^(Progress|Final|Checkpoint(?: \d+)?|Test(?= ·|$))\b/.exec(it.contextLabel ?? '')?.[1] ?? null;
}
/** Tuần bài Test của một việc: mã tuần trong nhãn, không có thì từ `tuanThi`. */
export const tuanViec = (it: ViecCoTen): string | null => MA_TUAN.exec(it.contextLabel ?? '')?.[1] ?? (it.tuanThi ? tuanLich(it.tuanThi) : null);

const ghep = (...x: (string | null | undefined | false)[]): string | null => x.filter(Boolean).join(' · ') || null;
const sauDau = (x: string | null | undefined): string => (x ?? '').split(' · ').slice(1).join(' · ');
/** "MT1 · MT2 · W3 SEP" → "MT1, 2". */
const cacMt = (x: string | null | undefined): string | null => { const n = [...(x ?? '').matchAll(/MT(\d+(?:\.\d)?)/g)].map((m) => m[1]); return n.length ? `MT${n.join(', ')}` : null; };

/** Trao đổi với PH về gì — theo loại máy chủ trả (`loaiBaoPh`), chữ chi tiết lấy từ nhãn nguồn (`veGiBaoPh`). */
function veBaoPh(it: ViecCoTen): [string | null, string | null] {
  const nhan = it.contextLabel || sauDau(it.phu || boTenEm(it.tieuDe, it.studentName));   // việc đã xong chỉ có `tieuDe`
  if (it.group === 'phoi_hop_tvv' || it.loaiBaoPh === 'meeting') return [t('Kết quả meeting'), null];
  if (it.loaiBaoPh === 'chuyen_lop' || (!it.loaiBaoPh && /(^| · )(Chuyển lớp|Huỷ chuyển lớp)$/.test(nhan) && !/^Kết quả/.test(nhan)))
    return [/Huỷ chuyển lớp$/.test(nhan) ? t('Huỷ chuyển lớp') : t('Chuyển lớp'), ghep(/^Báo lại/.test(nhan) && t('báo lại'), it.nhomChuyenLop?.chiTiet && dich(it.nhomChuyenLop.chiTiet))];
  if (it.loaiBaoPh === 'sos' || /^Phối hợp SOS/.test(nhan)) return ['SOS', cacMt(nhan)];
  if (it.loaiBaoPh === 'vi_pham' || /^Vi phạm/.test(nhan)) return [t('Vi phạm'), it.chiNhac || sauDau(nhan) === TEN_KHONG_NANG ? dich(TEN_KHONG_NANG) : dich(bacNgan(sauDau(nhan))) || null];
  if (it.loaiBaoPh === 'tinh_hinh' || /^Tình hình học/.test(nhan)) return [t('Tình hình học'), it.nguoiTraLoi ? t('{ten} trả lời', { ten: it.nguoiTraLoi }) : null];
  if (it.loaiBaoPh === 'nhac_nho') return [t('Nhắc nhở'), null];
  const [dau, kem] = nhan.split(' · ');
  return [dau ? dich(dau) : null, kem ? t('kèm chuyển lớp') : null];
}

const CASE_VIEC: Record<string, string> = { ghi_nhan_xet: t('Mô tả Case'), cause: t('Xác nhận Case'), xem_nx_s: t('Xác nhận Case'), no_plan: t('Thêm PA'), xac_nhan_pa: t('Xác nhận PA'), ghi_ket_qua_pa: t('Kết quả PA'), mini_test: t('Kết quả PA') };
/** Tên việc Case theo nhóm — đầu panel cùng chữ với dòng Công việc. */
export const tenViecCaseTheoNhom = (nhom: string): string | null => CASE_VIEC[nhom] ?? null;
/** Sự kiện HV / lớp của việc máy tạo (`tuyenLe.ts`): lý do nằm ở tên việc chính ("Việc con của: Quay lại học · {HV}"), không ở tên mục. */
const SU_KIEN = /^Việc con của: (HV mới|Lộ trình mới|Quay lại học|Tạm dừng|Lớp mới|Kết thúc học)(?: · |$)/;

function motViec(it: ViecCoTen): [string, (string | null)?, (string | null)?] {
  const g = it.group, dauTen = it.tieuDe.split(' · ')[0];
  if (it.tenRieng) return [it.tenRieng];
  if (g === 'score') {
    const viec = nhanMucCv(mucCuaViec(it));   // "Chấm Test" · "Speaking chung": một tên với đầu mục
    return it.classCode ? [viec, luotViec(it), tuanViec(it)] : [viec, null, it.baiQuaHan ? `${it.baiQuaHan} ${t('quá hạn')}` : null];
  }
  if (CASE_VIEC[g]) {
    const dau = luotViec(it) ?? (it.ten ? dich(it.ten) : it.loaiPa === 'bo_tro_mien_phi' ? t('Bổ trợ miễn phí') : null);
    return [/^Chọn PA/.test(it.tieuDe) ? t('Chọn PA') : CASE_VIEC[g], dau, /^kỳ /.test(it.contextLabel ?? '') ? dich(it.contextLabel!) : tuanViec(it)];
  }
  if (g === 'nhan_case') { const tu = /(?:^| · )(từ .+)$/.exec(it.tieuDe)?.[1]; return [t('Nhận Case'), null, tu ? dich(tu) : null]; }
  if (g === 'bao_ph_yt' || g === 'phoi_hop_tvv') return [it.actionLabel === TEN_GAN_TVV ? t('Gán TVV') : t('Trao đổi với PH'), ...veBaoPh(it)];
  if (g === 'nhan_tin') {
    if (it.phu === 'Đổi GV') return [t('Nhận thông tin'), t('Đổi GV'), /\bGVCN\b/.test(it.contextLabel ?? '') ? 'GVCN' : null];
    const cu = it.lopCu ?? [];
    return [t('Nhận thông tin'), it.phu ? dich(it.phu) : null, cu.length === 1 ? t('từ {lop}', { lop: cu[0] }) : cu.length ? t('từ {n} lớp', { n: cu.length }) : null];
  }
  if (g === 'meeting_xep_lich' || g === 'meeting_ket_qua')
    return [tenHop(g === 'meeting_xep_lich' ? 'xep_lich' : 'ket_qua', !!it.xuLyId), it.xuLyId ? t('Vi phạm') : 'SOS', it.xuLyId ? null : it.phu ? dich(it.phu) : null];
  if (g === 'ban_giao') {
    if (it.key.startsWith('ban_giao_gv:') || /^Bàn giao đổi GV$/.test(it.tieuDe)) { const moi = /^cho (.+?) · /.exec(it.contextLabel ?? '')?.[1]; return [t('Bàn giao'), t('Đổi GV'), moi ? `→ ${moi}` : null]; }
    const n = it.contextLabel?.startsWith('→') ? it.contextLabel.split(' · ').length : 0;   // từ ba lớp trở lên ghi số lớp, như tên tuyến
    const sang = n > 2 ? t('→ {n} lớp', { n }) : n ? it.contextLabel : /→ .+$/.exec(it.tieuDe)?.[0];
    return [t('Bàn giao'), t('Chuyển lớp'), sang ?? null];
  }
  if (g === 'phoi_hop_sos') {
    const mt = it.attemptNo ? `MT${it.attemptNo}` : cacMt(it.contextLabel);
    if (laChaSos(it)) return it.chonBuoc ? [t('Chọn bước SOS'), mt] : [t('Phối hợp SOS'), mt, it.conTong ? `${it.conXong ?? 0}/${it.conTong}` : null];
    if (dauTen === 'Chọn bước SOS') return [t('Chọn bước SOS'), mt];   // tên đã có SOS, không lặp
    return dauTen === 'Phối hợp SOS' ? [t('Phối hợp SOS'), mt] : [dich(boTenEm(it.tieuDe, it.studentName)), 'SOS', mt];
  }
  if (g === 'yt_xu_ly') { const n = /(\d+) vi phạm/.exec(it.phu ?? '')?.[1]; return [it.actionLabel === 'Ghi nhận / Xử lý' ? TEN_GHI_NHAN_XU_LY : t('Xử lý'), n ? t('{n} vi phạm', { n: Number(n) }) : t('Vi phạm')]; }
  if (g === 'khai_bac') return [t('Xác nhận cấp bậc'), t('HV cũ')];
  if (g === 'yt_tra_lai') return [t('Sửa vi phạm'), null, it.phu ? bacNgan(dich(it.phu)) : null];
  if (g === 'yt_thuc_hien') return [t('Thực hiện xử lý')];
  if (g === 'yt_hoi_tinh_hinh') return [t('Tình hình học tập'), null, it.nguoiHoi ? t('{ten} hỏi', { ten: it.nguoiHoi }) : null];
  if (g === 'missing_data') {
    if (it.key.startsWith('mt-thi:')) return [t('MT sau ngày thi'), /^MT\d+(?:, \d+)*/.exec(it.tieuDe)?.[0] ?? null, it.statusLabel ? dich(it.statusLabel) : null];
    if (it.key.startsWith('mt-trung:')) return [t('Xếp lại'), t('MT trùng tuần'), cacMt(it.phu)];
    if (it.key.startsWith('xep-lai-vang:')) return [t('Xếp lại'), t('MT vắng'), it.contextLabel ?? null];
    const mt = /^Xếp lịch (MT\d+)/.exec(it.tieuDe)?.[1];
    return mt ? [t('Xếp lịch'), mt] : [dich(dauTen)];
  }
  if (g === 'thi_that') return [t('Nhập KQ'), t('Thi thật'), /\d{2}\/\d{2}\/\d{2}(?:\d{2})?/.exec(it.contextLabel ?? '')?.[0] ?? null];
  if (g === 'buoc_tiep') { const o = /^OVR ([\d.]+)/.exec(it.contextLabel ?? '')?.[1]; return [t('Chọn bước tiếp'), t('Thi thật'), o ? `Overall ${o}` : it.contextLabel ? dich(it.contextLabel.split(' · ')[0]) : null]; }
  if (g === 'bo_sung_ho_so') return [t('Bổ sung hồ sơ'), null, (it.reason ?? '').split(' · ').map((x) => dich(x.replace(/ \d+$/, ''))).filter(Boolean).join(' · ') || null];   // "Email 1 · Target 1" → "Email · Target"
  if (g === 'chot_len_ft') { const n = /(\d+) HV chờ duyệt/.exec(it.contextLabel ?? '')?.[1]; return [t('Chốt lộ trình'), null, n ? t('{n} chờ duyệt', { n: Number(n) }) : null]; }
  if (g === 'ky_vong_dau_ra') return [t('Xét kỳ vọng'), t('Sau lên FT'), /^lên ([^·]+?)(?: · |$)/.exec(it.contextLabel ?? '')?.[1] ?? (it.contextLabel ? dich(it.contextLabel) : null)];
  if (g === 'no_owner') {
    const gv = /^Phân công (.+)$/.exec(it.tieuDe)?.[1], luot = luotViec(it);
    return [gv ? t('Phân công') : dich(dauTen), gv ? dich(gv) : null, luot && `Case ${luot}`];
  }
  if (g === 'bc_ph_dot') { const [viec, ...sau] = tenDotBcPh(it.tieuDe).split(' · '); return [dich(viec), null, sau.length ? dich(sau.join(' · ')) : null]; }   // N551
  if (g === 'bao_cao_ph') {
    const [loai, ...sau] = (it.contextLabel ?? '').split(' · '), dau = loai.replace(/^Báo cáo ?/, ''), duoi = sau.join(' · ');
    const viec = t('Báo cáo PH');
    return dau === 'tháng' && duoi ? [viec, dich(duoi)] : [viec, dau ? dich(dau.charAt(0).toUpperCase() + dau.slice(1)) : null, duoi ? dich(duoi) : null];
  }
  if (g === 'mgmt') {
    const nt = /^(?:(GVCN|BPXL|CVXL|Admin) nhận thông tin|(Trao đổi với PH|Gỡ lịch MT))(?: · |$)/.exec(it.tieuDe), sk = SU_KIEN.exec(it.contextLabel ?? '')?.[1];
    if (nt && (sk || nt[1])) return [nt[1] ? t('Nhận thông tin') : dich(nt[2]), sk ? dich(sk) : null];
    if (/^Trao đổi với PH · kết luận FT(?: · |$)/.test(it.tieuDe)) return [t('Trao đổi với PH'), t('Kết luận FT')];
    const muc = mucCuaViec(it);
    /* Việc giao tay: chữ người gõ, bỏ tên HV và mã lớp đã ở ô riêng; mục nhỏ là mẩu nhạt ("Khác" không nói gì nên bỏ). */
    const bo = it.tieuDe.split(' · ').filter((x) => x !== it.hocVienLienQuan && x !== it.classCode).join(' · ') || it.tieuDe;
    return [bo.split(' · ').map((x) => dich(x)).join(' · '), null, it.phu ? dich(it.phu) : muc.startsWith('khac') ? null : tenMucCua(it)];
  }
  return [dich(boTenEm(it.tieuDe, it.studentName).split(' · ')[0])];
}

/** `dauMuc` = tên đầu mục đang đứng: phần trùng đúng chữ để trống (mục "Trao đổi với PH" → còn "Vi phạm WL3"). Dòng gộp: phần mọi việc đều giống. */
export function tenViecDu(it: ViecCoTen, o: { dauMuc?: string | null } = {}): TenViecDu {
  const [viec, dau, nhat] = motViec(it.tieuDe ? it : { ...it, tieuDe: '' });   // dòng dựng từ bước Tuyến cũ có thể thiếu tiêu đề
  const x: TenViecDu = it.con?.length && !laChaSos(it) ? tenViecNhom((it.con as readonly ViecCoTen[]).map((c) => tenViecDu(c))) : { viec, dau: dau || null, nhat: nhat || null };
  /* Ý 77: dòng gộp hai kỹ năng / nhiều lớp của việc chấm ghi đủ các lượt, không "MT" trống số. */
  if (it.group === 'score' && x.dau === 'MT') x.dau = [...new Set((it.con as readonly ViecCoTen[]).flatMap((c) => tenViecDu(c).dau?.split(', ') ?? []))].sort((a, b) => Number(a.slice(2)) - Number(b.slice(2))).join(', ');
  const muc = o.dauMuc;
  if (!muc) return x;
  const bo = { viec: x.viec === muc ? '' : x.viec, dau: x.dau === muc ? null : x.dau, nhat: x.nhat === muc ? null : x.nhat };
  /* Khung v75 (`boTrung`): chỉ còn mẩu nhạt thì mẩu đó là chữ chính; không còn chữ nào thì giữ tên việc, ô không trống. */
  return !bo.viec && !bo.dau ? (bo.nhat ? { viec: '', dau: bo.nhat, nhat: null } : x) : bo;
}
/** "Nhận thông tin · Chuyển lớp" (không mẩu nhạt) — chuông, thư, hộp báo giao việc. */
export const chuTenViec = (x: TenViecDu): string => ghep(x.viec, x.dau) ?? '';
/** Đủ ba phần thành một chuỗi — `title` khi rê chuột, trình đọc màn hình. */
export const chuDuTen = (x: TenViecDu): string => ghep(x.viec, x.dau, x.nhat) ?? '';

/** Tên máy đặt ở máy chủ → nhóm việc của danh sách. */
const NHOM_TEN_MAY: Record<string, string> = { 'Cập nhật KQ thi thật': 'thi_that', 'Chọn bước tiếp': 'buoc_tiep', 'Bổ sung hồ sơ thiếu': 'bo_sung_ho_so', 'Bàn giao': 'ban_giao', 'Bàn giao đổi GV': 'ban_giao',
  'Vi phạm bị trả lại': 'yt_tra_lai', 'Lần xử lý bị trả lại': 'yt_tra_lai' };
const VE_PH_MAY = /^(?:|Phối hợp SOS(?: · MT\d+)?|Tình hình học tập|Kết quả (?:Progress|Final|Checkpoint \d+) · Chuyển lớp)$/;
/** Đợt 39f (N496 ⑮): `tieuDe` ở máy chủ ("Trao đổi với PH · Phối hợp SOS · MT2 · {HV}") → chữ trong tin, cùng tên với danh sách. Không phải mẫu của máy (N167, việc tay) → giữ nguyên.
 *  Không truyền tên đã kín (`tenKin`): "Trao đổi với PH · {HV}" ở đây là việc sau họp. */
export function tenTin(loai: string, tieuDe: string): string {
  const [dau, ...sau] = tieuDe.split(' · '), ve = sau.slice(0, -1).join(' · ');
  if (!sau.length) return tieuDe;
  const ten = (group: string) => chuDuTen(tenViecDu({ key: '', group, tieuDe: dau, contextLabel: ve }));
  if (loai === 'van_hanh') return tieuDe.replace(/^(?:GVCN|BPXL|CVXL|Admin) nhận thông tin · /, 'Nhận thông tin · ').replace(/^Trao đổi với PH · kết luận FT · /, 'Trao đổi với PH · Kết luận FT · ');
  if (loai === 'bao_ph' && dau === 'Trao đổi với PH') return VE_PH_MAY.test(ve) ? `${ten(ve ? 'bao_ph_yt' : 'phoi_hop_tvv')} · ${sau.at(-1)}` : tieuDe;
  return NHOM_TEN_MAY[dau] ? [ten(NHOM_TEN_MAY[dau]), ...sau].join(' · ') : tieuDe;
}
/** Tin về một dòng danh sách: tên của dòng · kỹ năng (danh sách để ở cột riêng) · HV hoặc lớp. */
export function tenTinDong(it: ViecCoTen & { studentId?: number | null }): string {
  if (it.group === 'mgmt' && !it.tenRieng) return tenTin('van_hanh', it.tieuDe);
  const [dau, mon] = it.tieuDe.split(' · '), hv = it.studentId ? it.studentName : it.classCode;
  const kyNang = it.tenRieng ? null : it.group === 'score' ? /^Nhập điểm (.+)$/.exec(dau)?.[1] : (CASE_VIEC[it.group] || it.group === 'nhan_case') && mon !== hv && !/^MT\d/.test(mon ?? '') ? mon : null;
  return ghep(chuDuTen(tenViecDu(it)), kyNang, hv) ?? it.tieuDe;
}

/** Dòng Đang theo dõi (`GET /my-work/theo-doi`): `tuyen` = dòng một tuyến; `khungTuyen` = việc chính máy tạo của tuyến người xem không mở được. */
/** Đợt 71g (L2-L08): việc đang chờ GV / GVCN sửa vi phạm (nhãn máy chủ "Đang ở GVCN sửa · {tên}") → chữ ở ô Việc; việc khác → null. */
export const choSuaCua = (nhan: string): string | null => {
  const m = /^(?:Đang ở|Chờ) (GVCN|GV) sửa(?: · |$)/.exec(nhan);
  return m ? (m[1] === 'GVCN' ? t('Chờ GVCN sửa') : t('Chờ GV sửa')) : null;
};
export type DongCoTen = { loai: string; tieuDe: string; studentName?: string | null; classCode?: string | null; tuyen?: { loai: string; /** Đợt 42a: "Đang ở {bước} · {người}", bậc (đã ở nhãn cạnh tên HV), trạng thái tuyến SOS. */ nhan?: string; gan?: { ten: string }; bac?: { ten: string }; chiConCase?: true; choSos?: 'chon' | 'duyet' } | null; khungTuyen?: string; lopCu?: readonly string[]; tuLop?: string | null; viec?: ViecCoTen };
/** "A → B": ghi "→ B"; HV đã ở B (cột Lớp đang là B) thì ghi "từ A", không lặp mã lớp. */
function sangLop(con: string, lop?: string | null): string | null {
  const [, cu, moi] = /^([^→·]+) → ([^·]+)/.exec(con) ?? [];
  return !moi ? null : moi.trim() === lop ? t('từ {lop}', { lop: cu.trim() }) : `→ ${moi.trim()}`;
}
/** Bước đang ở của tuyến Vi phạm, chữ của danh sách việc: "Xử lý", "Trao đổi với PH", "Head duyệt"; tuyến xong thì trống. */
const buocViPham = (x: { nhan?: string; gan?: { ten: string } }): string => {
  const b = (x.gan?.ten ?? /^Đang ở ([^·—]+)/.exec(x.nhan ?? '')?.[1] ?? '').trim().replace(/^(?:GV cũ|GVCN|GVBM|GV|Lead TVV|TVV|BPXL|CVXL|CX|GĐCN)\s+/, '');   // người giữ đã ở cột Phụ trách
  return !b ? '' : b === 'Xử lý vi phạm' ? t('Xử lý') : dich(b.charAt(0).toUpperCase() + b.slice(1));
};
/** Tên ở Đang theo dõi (khung v75 màn 5): Vi phạm ghi bước đang ở + "Vi phạm", bậc ở nhãn cạnh tên HV; SOS "Phối hợp SOS MT2", chỉ còn Case thì "Case MT2"; tuyến khác đậm + một mẩu ("Chuyển lớp → MB BE 09"); việc lẻ cùng chữ với danh sách. Tên người dùng đặt lại (N167) không khớp mẫu của máy → giữ nguyên chữ. */
export function tenTheoDoi(d: DongCoTen): TenViecDu {
  if (d.viec) return tenViecDu(d.viec);
  const [dau, ...sau] = chuHeThong(d.tieuDe).split(' · ').filter((x) => x !== d.studentName && x !== d.classCode), con = sau.join(' · ');
  const tuyen = (d.tuyen || d.khungTuyen) && /^(Vi phạm|Phối hợp SOS|Chuyển lớp|Đổi GV)$/.test(dau);
  if (d.tuyen?.bac && dau === 'Vi phạm') return { viec: buocViPham(d.tuyen), dau: t('Vi phạm'), nhat: nhanBacGon(d.tuyen.bac.ten) ? null : dich(bacNgan(d.tuyen.bac.ten)) || null };
  if (d.tuyen?.choSos === 'chon') return { viec: t('Chọn bước SOS'), dau: cacMt(con), nhat: null };
  if (d.tuyen?.chiConCase) return { viec: '', dau: 'Case', nhat: cacMt(con) };
  if (tuyen) return { viec: '', dau: dich(dau), nhat: dau === 'Vi phạm' ? dich(bacNgan(con)) || null : dau === 'Phối hợp SOS' ? cacMt(con) : dau === 'Chuyển lớp' ? sangLop(con, d.classCode) : null };
  const it = (group: string, o: Partial<ViecCoTen> = {}): TenViecDu => tenViecDu({ key: `${d.loai}:`, group, tieuDe: d.tieuDe, studentName: d.studentName, classCode: d.classCode, ...o });
  if (dau === 'Trao đổi với PH bổ sung') return it('bao_ph_yt', { contextLabel: 'Vi phạm · bổ sung' });
  if (dau === 'Trao đổi với PH' && d.loai !== 'van_hanh') return it(sau[0] === 'Meeting CX/GĐCN với HV' ? 'phoi_hop_tvv' : 'bao_ph_yt', { contextLabel: con, ...(d.tuLop ? { nhomChuyenLop: { lopId: 0, chiTiet: d.tuLop } } : {}) });
  if (d.loai === 'nhan_tin' && dau === 'Nhận thông tin') return it('nhan_tin', { phu: sau[0], lopCu: d.lopCu });
  if (d.loai === 'meeting') for (const viPham of [true, false]) for (const phan of ['xep_lich', 'ket_qua'] as const)
    if (dau === tenHop(phan, viPham)) return { viec: dich(dau), dau: viPham ? t('Vi phạm') : 'SOS', nhat: null };
  if (d.loai === 'tra_lai' && /^(Vi phạm|Lần xử lý) bị trả lại$/.test(dau)) return it('yt_tra_lai');
  if (dau === 'Tình hình học tập') return it('yt_hoi_tinh_hinh');
  return { viec: [dau, ...sau].filter(Boolean).map((x) => dich(x)).join(' · '), dau: null, nhat: null };
}

/** Dòng "n HV": phần nào mọi HV giống hệt mới giữ. Số đếm của từng HV ("3 vi phạm", "0/2", "2 nội dung") không lên dòng nhóm — đứng cạnh "n HV" dễ đọc thành tổng (N409). */
export function tenViecNhom(ds: readonly TenViecDu[]): TenViecDu {
  if (ds.length < 2) return ds[0] ?? { viec: '', dau: null, nhat: null };
  const chung = (f: (x: TenViecDu) => string | null) => { const a = f(ds[0]); return ds.every((x) => f(x) === a) ? a : null; };
  const laDem = (x: string | null) => !!x && (/^\d+ /.test(x) || /^\d+\/\d+$/.test(x));
  const dau = ds.some((x) => laDem(x.dau)) ? t('Vi phạm') : chung((x) => x.dau) ?? (ds.every((x) => /^MT[MT\d, ]+$/.test(x.dau ?? '') || x.dau?.startsWith('MT ')) ? 'MT' : null);
  const nhat = chung((x) => x.nhat);
  return { viec: chung((x) => x.viec) ?? ds[0].viec, dau, nhat: laDem(nhat) ? null : nhat };
}
