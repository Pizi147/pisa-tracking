/**
 * SV-YT-TVV (luật 1–2, chủ SP 21–22/10): mỗi lần LƯU xử lý vi phạm sinh việc "Trao đổi với PH · {bậc} · {em}" cho TVV của em (không có → QL chi nhánh).
 * Hạn = 23:59 giờ VN ngày (lưu + 4) — ngày lưu là ngày 1, quá hạn từ 00:00 ngày (lưu + 5). Lưu ngày, so ngày: quá hạn khi hôm nay > hạn.
 */
import { cacBanHan, hanTai } from './hanMacDinh.ts';
import { addDaysIso, laViecTvvBaoPh, theoHanDot35 } from './sos.ts';
import { hanChuNhat, ngayTheoGioVN } from './display.ts';
import { daQuaHan, tuanLich } from './hienThiNgay.ts';
import { mondayOfDate } from './week.ts';
import { BAC_CO_MEETING, KIND_THANG, MEASURE_KIND_LABEL, TEN_KHONG_NANG, bacNgan, kindCuaBac, laKhongNang, nhanLoaiXuLy } from './yThuc.ts';


/** Hạn từ lúc lưu (ngày `YYYY-MM-DD` hoặc ISO có giờ — đổi về ngày giờ VN trước, 23:30 VN không lệch sang ngày UTC). */
/** QTV2-HAN: số ngày cộng thêm = hạn (tính cả ngày lưu) − 1, theo bản tại `moc` (gốc 5 − 1 = 4). */
/** N325: vi phạm và nhắc nhở theo hạn riêng, năm loại còn lại theo `bao_ph_khac`. */
export const khoaHanBaoPh = (loai: LoaiBaoPh) => (loai === 'vi_pham' || loai === 'nhac_nho' ? 'bao_ph_vi_pham' as const : 'bao_ph_khac' as const);
export const ngayCongBaoPh = (loai: LoaiBaoPh, moc?: string | null) => hanTai(khoaHanBaoPh(loai), moc).ngay - 1;
/** Cửa sổ SQL "quay lại": N lớn nhất qua mọi bản (giảm hạn không làm sót việc cũ); `hanBaoPhHieuLuc` lọc lại đúng bản. */
export const ngayCongBaoPhLonNhat = () => Math.max(...cacBanHan().flatMap((b) => [b.v.bao_ph_vi_pham.ngay, b.v.bao_ph_khac.ngay])) - 1;
/**
 * TUYEN-2 (mockup v27 T11c, N72 ⑤ — rà PTA #2273 P2-1): MỘT nguồn cho dòng Trao đổi với PH theo nguồn × đợt ở MỌI đường (/my-work theo luật · việc được giao · Tất cả):
 * nhãn nguồn + lớp của dòng. Việc không theo nguồn (vi phạm, tình hình, Meeting) → null.
 * N193 (chủ SP 10/12): Chuyển lớp gộp theo LỚP MỚI × tuần vào (em từ nhiều lớp cũ cùng sang một lớp = một dòng); lệnh thiếu lớp mới → lớp hiện tại.
 * Nguồn TVV (Phối hợp SOS · Kết quả Progress / Final) trước Chuyển lớp (dòng gộp Final + Chuyển lớp mang nguồn Final).
 */
/**
 * N126 ⑰ (chủ SP 02/12): việc trao đổi với phụ huynh MỘT tên "Trao đổi với PH" (bỏ "Trao đổi với / gia đình"); mỗi việc có rõ "trao đổi về gì" — MỘT nhãn
 * nguồn cho dòng Công việc, đầu panel, Vừa xong: Phối hợp SOS · MT2 · Vi phạm · RP 1.1 · Meeting CX/GĐCN · Tình hình học tập · Kết quả Progress · Chuyển lớp.
 */
export function veGiBaoPh(r: { phKind?: string | null; phLuot?: number | null; nhan: string; meeting?: boolean; viPham?: boolean }): string {
  if (r.phKind === 'talk_family') return `Phối hợp SOS${r.phLuot ? ` · MT${r.phLuot}` : ''}`;
  if (r.meeting) return '';   // PR-C (N293): việc của TVV sau buổi họp gọi đúng "Trao đổi với PH"
  if (r.viPham) return `Vi phạm · ${bacNgan(r.nhan)}`;   // N346: việc cũ lưu "Report 1" → tên mới, gộp cùng bậc với việc mới
  return r.nhan;   // Kết quả Progress / Final · Chuyển lớp · Tình hình học tập (nhãn máy ghi lúc sinh việc)
}
/** "Trao đổi với PH · {về gì} · {HV}" — bỏ phần rỗng. */
export const tenBaoPh = (ve: string, hv?: string | null): string => ['Trao đổi với PH', ve, hv].filter(Boolean).join(' · ');
/**
 * N280 ② (chủ SP 19/12), N301: bảy loại Trao đổi với PH — dòng "n HV" chỉ gộp CÙNG LOẠI. Thứ tự nhánh như `viecBaoPhCuaToi`
 * (dòng gộp Final + Chuyển lớp mang nguồn Final = 'test'). `LOAI_BP_SQL` là bản SQL của cùng hàm (phép kiểm so hai bản trên bản chép).
 */
export type LoaiBaoPh = 'vi_pham' | 'nhac_nho' | 'tinh_hinh' | 'sos' | 'meeting' | 'test' | 'chuyen_lop';
export const loaiBaoPh = (r: { phoiHopId?: number | null; phKind?: string | null; lenhChuyenId?: number | null; tinhHinhId?: number | null; nhacNhoId?: number | null }): LoaiBaoPh =>
  r.phoiHopId != null ? (r.phKind === 'talk_family' ? 'sos' : r.phKind === 'bao_ph_tvv' ? 'test' : 'meeting')
    : r.lenhChuyenId != null ? 'chuyen_lop' : r.tinhHinhId != null ? 'tinh_hinh' : r.nhacNhoId != null ? 'nhac_nho' : 'vi_pham';
/** `v` = bí danh `viec_bao_ph`; kind của Phối hợp nguồn đọc theo `v.phoi_hop_id` (một câu con, chỉ hàng có Phối hợp). */
export const LOAI_BP_SQL = (v: string) => `(CASE WHEN ${v}.phoi_hop_id IS NOT NULL THEN COALESCE((SELECT CASE k.kind WHEN 'talk_family' THEN 'sos' WHEN 'bao_ph_tvv' THEN 'test' END
  FROM sos_coordination_actions k WHERE k.id = ${v}.phoi_hop_id), 'meeting') WHEN ${v}.lenh_chuyen_id IS NOT NULL THEN 'chuyen_lop' WHEN ${v}.tinh_hinh_id IS NOT NULL THEN 'tinh_hinh' WHEN ${v}.nhac_nho_id IS NOT NULL THEN 'nhac_nho' ELSE 'vi_pham' END)`;
/**
 * N524 ②, N525: cách của lần xử lý `m` ('khong_nang' | 'vuot' | 'ngoai'; null = nâng một bậc, lưu thẳng) — đọc QUYẾT ĐỊNH ĐÃ GHI: tên lần · thẻ gửi Head (`y_thuc`) · Head áp thẳng
 * (nhật ký `discipline.apply`). Không so với bậc: bậc khai lại sau đó làm lần đã nâng thật đọc thành "không nâng". Thẻ cũ không ghi cách: loại trên thang = không nâng (LUAT-5).
 */
export const CACH_LAN_SQL = (m: string) => `COALESCE(CASE WHEN ${m}.kind = 'other' AND ${m}.custom_name = '${TEN_KHONG_NANG}' THEN 'khong_nang' END,
  (SELECT COALESCE(json_extract(kn_.du_lieu, '$.cach'), CASE WHEN ${m}.kind IN (${KIND_THANG.map((k) => `'${k}'`).join(', ')}) THEN 'khong_nang' ELSE 'ngoai' END) FROM yeu_cau_duyet kn_
    WHERE kn_.doi_tuong_loai = 'discipline_measure' AND kn_.doi_tuong_id = ${m}.id AND kn_.loai = 'y_thuc' ORDER BY kn_.id DESC LIMIT 1),
  (SELECT json_extract(kn_.after_json, '$.cach') FROM audit_logs kn_ WHERE kn_.entity_type = 'discipline_measure' AND kn_.action = 'discipline.apply' AND kn_.entity_id = ${m}.id ORDER BY kn_.id DESC LIMIT 1))`;
export const KHONG_NANG_SQL = (m: string) => `(${CACH_LAN_SQL(m)} IS 'khong_nang')`;
/** Đợt 61: tên riêng của lần xử lý `m` để HIỆN (`nhanLoaiXuLy`): lần không nâng bậc qua Head lưu `kind` = bậc đang giữ, đọc `custom_name` trần thì thành tên bậc đó. Chữ so với câu máy ghi trong `note` (`ghiChuNguoiGo`) vẫn đọc `custom_name`. */
export const TEN_LAN_SQL = (m: string) => `CASE WHEN ${KHONG_NANG_SQL(m)} THEN '${TEN_KHONG_NANG}' ELSE ${m}.custom_name END`;
/** Tên lưu ở việc Trao đổi với PH (`viec_bao_ph` bí danh `v`), bậc đọc theo mã BÂY GIỜ của lần xử lý: N568 đổi mã theo lộ trình RF, tên lưu lúc sinh giữ tên cũ. Cùng luật `nhanViec` (baoPhTvv.ts). */
export const NHAN_BP_SQL = (v: string) => `COALESCE((SELECT CASE n_.kind ${(['report_1', 'report_2', 'report_4_meeting', 'report_5', 'rp_1', 'rp_2_meeting'] as const).map((k) => `WHEN '${k}' THEN '${MEASURE_KIND_LABEL[k]}'`).join(' ')} END
  || CASE WHEN ${v}.bao_lai_cua IS NULL THEN '' WHEN ${v}.vi_pham_them IS NULL THEN ' đã thu hồi' ELSE ' bổ sung' END
  FROM discipline_measures n_ WHERE n_.id = COALESCE(${v}.measure_id, ${v}.bao_lai_cua) AND ${v}.nhan NOT LIKE '${TEN_KHONG_NANG}%'), ${v}.nhan)`;
/** Dữ kiện của câu Mô tả việc Trao đổi với PH. Cờ 1 / 0 từ SQL. */
export type CauPh = { loai: LoaiBaoPh; nhan?: string | null; /** MTn của lượt nguồn. */ luot?: number | null; kind?: string | null; ten?: string | null; khongNang?: unknown; /** Lần có việc họp thật (lần cũ trước N282 thì không); bỏ trống = theo bậc (form chưa lưu). */ hop?: unknown;
  /** Báo lại vì thu hồi · báo bổ sung vi phạm thêm sau. */ lai?: unknown; them?: unknown; /** Tình hình học tập: TVV hỏi, GVCN trả lời (không phải GV gửi). */ hoi?: unknown; /** Lớp mới, tuần vào (thứ Hai) của lệnh chuyển lớp. */ lop?: string | null; tuan?: string | null;
  /** Đợt 76b (N581 câu 20): Head sửa cấp bậc sau khi có việc, trước lần báo đầu — [bậc mới, lộ trình RF]. */ sua?: [number, unknown] | null };
/** `CauPh` của một hàng `viec_bao_ph` (bí danh `v`) dạng JSON — cột con trong câu đọc việc sẵn có, không thêm câu. */
export const CAU_PH_SQL = (v: string) => `(SELECT json_object('loai', ${LOAI_BP_SQL(v)}, 'nhan', ${v}.nhan, 'luot', (SELECT a_.attempt_no FROM sos_coordination_actions x_ JOIN assessment_attempts a_ ON a_.id = x_.attempt_id WHERE x_.id = ${v}.phoi_hop_id),
  'kind', m_.kind, 'ten', m_.custom_name, 'khongNang', CASE WHEN m_.id IS NULL THEN 0 ELSE ${KHONG_NANG_SQL('m_')} END, 'hop', EXISTS (SELECT 1 FROM meeting_phan h_ WHERE h_.xu_ly_id = m_.id AND h_.trang_thai <> 'bo'), 'lai', ${v}.bao_lai_cua IS NOT NULL AND ${v}.vi_pham_them IS NULL, 'them', ${v}.vi_pham_them IS NOT NULL,
  'hoi', (SELECT h_.chieu = 'tvv_gvcn' FROM tinh_hinh_hoc_tap h_ WHERE h_.id = ${v}.tinh_hinh_id), 'lop', (SELECT c_.code FROM classes c_ WHERE c_.id = l_.lop_dich_id), 'tuan', l_.tuan_bat_dau,
  'sua', json(CASE WHEN k_.bac > 0 AND NOT EXISTS (SELECT 1 FROM viec_bao_ph_lan b_ WHERE b_.viec_id = ${v}.id AND b_.ghi_luc < k_.sua_luc) THEN json_array(k_.bac, (SELECT y_.route = 'RF' FROM learning_cycles y_ WHERE y_.student_id = ${v}.student_id ORDER BY y_.seq DESC LIMIT 1)) END))
  FROM (SELECT 1) LEFT JOIN discipline_measures m_ ON m_.id = COALESCE(${v}.measure_id, ${v}.bao_lai_cua) LEFT JOIN lenh_chuyen_lop l_ ON l_.id = ${v}.lenh_chuyen_id
    LEFT JOIN y_thuc_khai_bac k_ ON ${v}.measure_id IS NOT NULL AND k_.student_id = ${v}.student_id AND k_.sua_luc > ${v}.tao_luc ORDER BY k_.sua_luc DESC LIMIT 1)`;
const CHI_NHAC = '**Chỉ nhắc nhở, không report.**';
/**
 * N524 ② ③ (chủ SP 27/12): MỘT câu cho Mô tả việc Trao đổi với PH — khung việc, thẻ nội dung, danh sách, Tuyến, chuông, dòng TVV ở việc chính vi phạm. Nói ai báo gì với PH;
 * điểm, phương án, danh sách vi phạm đã ở khối bên dưới. Dữ kiện nào không có thì bỏ vế đó. `ai` là dòng việc chính ("- **TVV:**") thì không kể việc của BPXL (có dòng riêng).
 */
export function cauBaoPh(o: CauPh, homNay: string, ai = 'TVV'): string {
  const mt = o.luot ? `MT${o.luot} ` : '', tuan = o.tuan ? ` từ ${tuanLich(o.tuan, homNay)}` : '';
  const chuyen = `chuyển ${o.lop ? `sang lớp ${o.lop}` : 'lớp'}${tuan}`;
  switch (o.loai) {
    case 'sos': return `${ai} báo PH điểm ${mt}của con và những gì trung tâm đang hỗ trợ.`;
    case 'meeting': return `${ai} báo PH điểm ${mt}của con, kết quả meeting và những gì trung tâm đang hỗ trợ.`;
    case 'test': return `${ai} báo PH kết quả ${/^Kết quả ([^·]+)/.exec(o.nhan ?? '')?.[1].trim() || 'Test'} của con${o.lop || o.tuan ? ` và việc ${chuyen}` : ''}.`;
    case 'tinh_hinh': return `${ai} báo PH tình hình học tập ${o.hoi ? 'GVCN trả lời' : 'GV đã gửi'}.`;
    case 'chuyen_lop': return /Huỷ chuyển lớp$/.test(o.nhan ?? '') ? `${ai} báo lại PH: con không chuyển lớp nữa.` : `${ai} ${/^Báo lại/.test(o.nhan ?? '') ? 'báo lại' : 'báo'} PH: con ${chuyen}.`;
    case 'nhac_nho': return `${ai} báo PH các vi phạm của con. ${CHI_NHAC}`;
  }
  const nhac = !!o.khongNang || laKhongNang(o.kind ?? '', o.ten ?? null), hop = BAC_CO_MEETING.includes(o.kind ?? '') && (o.hop === undefined || !!o.hop);
  const bac = o.kind ? bacNgan(nhanLoaiXuLy(o.kind, o.ten ?? null)).replace(/ \+ M$/, '') : '';
  if (o.lai) return nhac ? `${ai} báo lại PH: lần nhắc nhở đã thu hồi.` : bac ? `${ai} báo lại PH: ${bac} đã thu hồi.` : `${ai} báo lại PH các vi phạm của con.`;
  if (o.them) return `${ai} báo PH các vi phạm mới thêm của con.${nhac ? ` ${CHI_NHAC}` : ''}`;
  const xep = hop && !ai.startsWith('-') ? ' CVXL xếp lịch meeting.' : '';
  const sua = o.sua ? ` Bậc đã sửa thành ${nhanLoaiXuLy(kindCuaBac(o.sua[0], !!o.sua[1]))}.` : '';
  if (nhac) return `${ai} báo PH các vi phạm của con. ${CHI_NHAC}${sua}`;   // N525: không nâng bậc thì không họp
  const xuLy = o.kind === 'meeting_cx' ? 'meeting với CX' : [bac, hop && 'có meeting với CX'].filter(Boolean).join(', ');
  return `${ai} báo PH các vi phạm của con${xuLy ? `, xử lý lần này: ${xuLy}` : ''}.${xep}${sua}`;
}
export function nguonBaoPh(r: { phKind?: string | null; phLuot?: number | null; nhan: string; lenh?: boolean; lopMoi?: { id: number; code: string } | null; tuan?: string | null }):
  { nguon: string; lop: { id: number; code: string } | null } | null {
  if (r.phKind && laViecTvvBaoPh(r.phKind)) {
    const nguon = veGiBaoPh(r);
    return { nguon, lop: null };
  }
  if (r.lenh) return { nguon: r.nhan, lop: r.lopMoi ?? null };

  return null;
}
/** N479: năm loại ngoài vi phạm / nhắc nhở = Chủ nhật, tối thiểu 4 ngày. Hạn GHI lúc sinh (`viec_bao_ph.han`) nên việc đang mở không đổi. */
export const hanBaoPh = (luu: string, loai: LoaiBaoPh): string => { const d = ngayTheoGioVN(luu) ?? luu.slice(0, 10); return khoaHanBaoPh(loai) === 'bao_ph_khac' ? hanChuNhat(d, 4) : addDaysIso(d, ngayCongBaoPh(loai, d)); };
/**
 * N333 (chủ SP 22/12): hạn các việc chuyển lớp / đổi GV "Từ tuần …" = Chủ nhật TRƯỚC tuần vào. Vào T2 11/01 → CN 10/01.
 * N479: tối thiểu 3 ngày từ `homNay`, kể cả khi rơi sau ngày vào lớp; Head duyệt truyền `toiThieu` = 0. `schedule.ts` (`doiViecTheoMoc`) có bản SQL của công thức này.
 */
export const hanTruocTuanVao = (tuanVao: string, homNay: string, toiThieu = 3): string => {
  const cn = addDaysIso(mondayOfDate(tuanVao.slice(0, 10)), -1), som = addDaysIso(homNay, toiThieu);
  return cn > som ? cn : som;
};
/**
 * N543 (chủ SP 29/12): hạn việc Nhận thông tin của GVCN (chưa có thì Head), BPXL. `tuan` = ngày chuyện xảy ra (tuần vào lớp, khai giảng, GV mới dạy): không sau Chủ nhật của tuần
 * trước đó, không trước hôm nay. BPXL: Chủ nhật tuần giao việc (N430) nếu sớm hơn. Làm ngay, hoặc không có tuần: `hanChuNhat` như cũ.
 */
export const hanNhanTin = (vai: string, tuan: string | null | undefined, homNay: string): string => {
  const giao = hanChuNhat(homNay);
  if (!tuan || tuan <= homNay) return giao;
  const cn = hanTruocTuanVao(tuan, homNay, 0);
  return vai === 'BPXL' && giao < cn ? giao : cn;
};
/**
 * TL-1 (rà #1927 (3)): MỘT luật quá hạn cho việc Trao đổi với PH ở mọi nơi đọc (Công việc, panel, tab lớp, hồ sơ HV, Đang theo dõi): đang "Chờ GV sửa" (`viec_bao_ph.tra_lai_id`
 * / `WorkItem.choGvSua`) → hạn tạm dừng, không quá hạn. `han` = hạn hiệu lực (`hanBaoPhHieuLuc`).
 */
export const quaHanBaoPh = (han: string | null | undefined, homNay: string, choGvSua?: unknown, gio?: string | null, gioNay = '00:00'): boolean => !choGvSua && daQuaHan(han, gio, homNay, gioNay);   // N326: + giờ
/** TL-1 (N61): hạn GV xử lý vi phạm bị trả lại — `tra_lai_vi_pham` (gốc 3) ngày tính cả ngày trả, theo bản tại ngày trả. */
export const hanTraLai = (ngay: string): string => addDaysIso(ngay, hanTai('tra_lai_vi_pham', ngay).ngay - 1);
/** Tuyến quá hạn (spec 02/12 4.1): GV im lặng quá 2 ngày SAU hạn hiệu lực của việc trả lại → máy tự rút / tự thu hồi (gốc: ngày 5 tính cả ngày trả). */
export const NGAY_SAU_HAN_TU_RUT = 2;
/** Hoãn hạn một kiểu (spec 4.1): việc con chốt → hạn việc chính = muộn hơn (hạn cũ, `hanTheoNgay(ngày chốt, 3)`). */
export const NGAY_HOAN_VIEC_CON = 3;
/** Khoá `demo_config` migrate tuyến quá hạn (PR-A): trả lại đang mở đã quá mốc tự rút lúc lên bản → hạn mới từ ngày lên bản (một lần). */
export const KHOA_TRA_LAI_MOC = 'pr_tra_lai_moc_da_chay';

/**
 * QTV2 (PTA): số ngày cộng của BẢN LÚC SINH việc (không phải bản tại ngày hạn). `han` = ngày sinh + N(bản tại ngày sinh) → thử từng N của các bản:
 * N đúng khi bản tại (han − N) cho đúng N. Không cột thêm (ngày sinh suy từ hạn gốc). Không N nào khớp (dữ liệu trước phiên bản) → bản tại ngày hạn như cũ.
 * Nhiều N cùng khớp (đổi hạn hai lần sát nhau) → N lớn nhất (ngày sinh sớm nhất — Tạm dừng không bị bỏ sót).
 */
function ngayCongLucSinh(han: string, loai: LoaiBaoPh): number {
  const khop = [...new Set(cacBanHan().map((b) => b.v[khoaHanBaoPh(loai)].ngay - 1))].filter((n) => ngayCongBaoPh(loai, addDaysIso(han, -n)) === n);
  return khop.length ? Math.max(...khop) : ngayCongBaoPh(loai, han);
}

/**
 * HAN-BAO-PH (chủ SP 03/11, 17.1–17.3): `hanChon` (cột `han_chon`, NULL = mặc định) thắng mọi tính toán; mọi nơi (Công việc, hồ sơ, tab lớp, chuông,
 * Tổng quan TVV "đúng hạn") gọi hàm này với cùng ba tham số.
 * K7 (v4b L2): em Tạm dừng thì việc ẩn, không quá hạn; Quay lại học → hạn mới = ngày quay lại + 4 (không sớm hơn hạn gốc).
 * `khoang` = khoảng Tạm dừng của em (`khoangTamDung`); chỉ khoảng đã kết thúc, bắt đầu không sau hạn gốc, kết thúc từ ngày lưu (= hạn gốc − 4).
 * N479: loại ngoài vi phạm / nhắc nhở sinh từ mốc Đợt 35c (`taoLuc` = `viec_bao_ph.tao_luc`, hạn Chủ nhật nên không suy ngược được ngày sinh) → muộn hơn giữa
 * hạn đang có và Chủ nhật tối thiểu 4 ngày từ ngày quay lại. Câu đọc thiếu cột → báo lỗi, không lặng lẽ tính luật cũ.
 */
export function hanBaoPhHieuLuc(han: string, loai: LoaiBaoPh, khoang: readonly { tu: string; den: string | null }[] = [], hanChon?: string | null, taoLuc?: string | null): string {
  if (hanChon) return hanChon;   // HAN-BAO-PH (chủ SP 03/11): hạn người dùng chọn dùng ĐÚNG ngày đó — không trượt theo Tạm dừng
  const theoChuNhat = khoaHanBaoPh(loai) === 'bao_ph_khac';
  if (theoChuNhat && taoLuc === undefined) throw new Error(`hanBaoPhHieuLuc: việc loại ${loai} thiếu tao_luc`);
  if (!khoang.some((k) => k.den)) return han;   // HV không dừng: khỏi hỏi mốc, bảng Hạn (mỗi thứ một câu ở kết nối mới)
  if (theoChuNhat) {
    const tao = ngayTheoGioVN(taoLuc);
    if (tao && theoHanDot35(tao)) return khoang.reduce((h, k) => (k.den && k.tu <= h && k.den >= tao ? [h, hanChuNhat(k.den, 4)].sort()[1] : h), han);
  }
  const n = ngayCongLucSinh(han, loai);
  const taoNgay = addDaysIso(han, -n);
  let h = han;
  for (const k of khoang) if (k.den && k.tu <= h && k.den >= taoNgay) h = [h, addDaysIso(k.den, n)].sort()[1];
  return h;
}

export const KET_QUA_BAO_PH = ['da_bao', 'chua_lien_he'] as const;
export type KetQuaBaoPh = (typeof KET_QUA_BAO_PH)[number];

/**
 * PR-85 khung ⑤ (N292, unslop 20/12 đã duyệt): ô Mô tả của MỘT HV trong panel nhóm Chuyển lớp lặp nguyên văn đầu panel — dòng phụ "Chuyển lớp · A → B",
 * dòng HV ghi tên — thì bỏ tên ở đầu ô, câu đầu "TVV báo PH: con chuyển…" và dòng "Lớp". Chỉ khi đầu panel ghi đúng một lớp cũ VÀ một lớp mới, và
 * trùng lớp của HV. Báo lại (đổi / huỷ lệnh) → giữ (đầu panel không nói). SOS / Test (đạt / chưa đạt, lượt) → luôn giữ.
 */
export function moTaLapDauPanel(moTa: { cauDau: string; dong: { nhan: string }[] }, em: { lopCu?: string | null; lopMoi?: string | null },
  dau: { lopCu: string | null; lopMoi: string | null } | null): boolean {
  if (!dau?.lopCu || !dau.lopMoi || em.lopCu !== dau.lopCu || em.lopMoi !== dau.lopMoi) return false;
  return !moTa.cauDau.includes(' báo lại PH') && moTa.dong.some((d) => d.nhan === 'Lớp');
}
