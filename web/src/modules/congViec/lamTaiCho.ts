import { KHOA_CHAM_SPEAKING, laViecChamCheo } from '@shared/domain/index.ts';
import { VIEC_LO_Y_THUC, type WorkItem } from '../worklist/WorkList.tsx';

/* TAI-NHANH-0711: tách khỏi PanelViec.tsx — danh sách việc biết việc nào làm tại chỗ mà không kéo cả mảnh panel (PanelViecLuoi tải lười). */
/** Số sau dấu `:` cuối của khoá việc (`yt_thuc_hien:12`, `mgmt:5`). */
export const soCuaKhoa = (k: string) => Number(k.slice(k.lastIndexOf(':') + 1)) || null;
/**
 * CV-2 (N95) · ĐB-1: việc của một bước Tuyến (`{ loai, id }` máy chủ `ViecBuoc`) ↔ nhóm dòng việc — bấm tên bước mở đúng panel việc (Công việc, hồ sơ HV).
 * `xu_ly` (id = HV): việc Xử lý vi phạm của em.
 */
export const NHOM_BUOC: Record<string, readonly string[]> = { bao_ph: ['bao_ph_yt', 'phoi_hop_tvv'], phoi_hop: ['phoi_hop_sos'], tinh_hinh: ['yt_hoi_tinh_hinh'],
  meeting: ['meeting_xep_lich', 'meeting_ket_qua'], nhan_tin: ['nhan_tin'], da_thuc_hien: ['yt_thuc_hien'], tra_lai: ['yt_tra_lai'], xu_ly: ['yt_xu_ly'],
  /* N137 bản sửa: việc con (việc Vận hành gắn việc cha) là bước Tuyến. */ mgmt: ['mgmt'],
  /* L06 (T4): Bàn giao Chuyển lớp (id = lớp nguồn) · Đổi GV (id = phiếu) — cùng nhóm `ban_giao`, khớp đúng khoá. */ ban_giao: ['ban_giao'], ban_giao_gv: ['ban_giao'],
  /* N204 H3: Bàn giao môn (id = lớp nguồn, `mon`) — dòng `ban_giao_mon:{lớp}:{môn,…}`. */ ban_giao_mon: ['ban_giao'] };
/** Dòng việc `y` có phải việc của bước `v` không (cùng nhóm + cùng id; `xu_ly`: cùng HV; Bàn giao: đúng khoá — `ban_giao_gv:5` không phải Bàn giao lớp 5). */
export const khopBuoc = (v: { loai: string; id: number; mon?: string }, y: Pick<WorkItem, 'group' | 'key' | 'viecId' | 'studentId'>) =>
  !!NHOM_BUOC[v.loai]?.includes(y.group) && !y.key.startsWith('sos_cha:') && (v.loai === 'xu_ly' ? y.studentId === v.id
    : v.loai === 'ban_giao_mon' ? y.key.startsWith(`ban_giao_mon:${v.id}:`) && y.key.split(':')[2].split(',').includes(v.mon ?? '')
    : v.loai.startsWith('ban_giao') ? y.key === `${v.loai}:${v.id}` : y.viecId === v.id || soCuaKhoa(y.key) === v.id);

/**
 * VIỆC NÀO LÀM TẠI CHỖ (OV-5a, mockup M1 §2; OV-12c): Xác nhận Case (Progress) · Mô tả Case (Case MT chưa mô tả) · Thêm PA / Kết quả PA / Xác nhận PA /
 * Mini Test (Ngăn Case, khuôn panel v3 cho Xác nhận Case · Xác nhận PA · Mô tả Case) · Nhập điểm
 * (một lớp · một lượt) · Bàn giao · Ý thức (xử lý, đã thực hiện, khai bậc một em) · việc Vận hành. Còn lại (Phối hợp, Thiếu dữ liệu, thi thật…) mở trang như cũ. OV-13m: Chọn bước tiếp = panel Bước tiếp (`PanelBuocTiep`).
 * R3 (rà 24/11): + Xét lại lộ trình (panel Xét lại cả lớp, T2) · Xác nhận Case Speaking (panel Case, như Mô tả Case, W1) · mốc PA `moc:` (Nhập dự kiến thi =
 * Chốt ngày thi · Xếp lịch MTn = panel Lịch MT, W2).
 */
/**
 * Việc KHÔNG làm tại chỗ → đổi trang có chủ đích (`href` máy chủ). Một luật cho Công việc + Nhắc việc (PTA rà 14/12): không dẫn `/cong-viec?viec=` — trang
 * Công việc chỉ mở panel việc `lamTaiCho`, việc khác (Nhận Case, Báo cáo PH quá hạn, Thiếu dữ liệu…) bị báo sai "đã xong hoặc không còn".
 */
export const duongDoiTrang = (it: WorkItem) => (it.group === 'bao_cao_ph' ? `${it.href}&viet=1` : it.href);   /* AU-GON B3-10: "Viết ›" mở thẳng panel viết (`?viet=1`, TabBaoCaoPh) */
export function lamTaiCho(it: WorkItem): boolean {
  if (moCaDong(it) || it.key === KHOA_CHAM_SPEAKING) return true;   // OV-14c: Chấm Speaking — panel hàng đợi từng em
  switch (it.group) {
    case 'cause': case 'ghi_nhan_xet': case 'xem_nx_s': return it.caseId !== null;
    case 'chot_len_ft': return it.classId !== null;
    case 'ky_vong_dau_ra': return !!it.lopNguon?.length;   // CV-5a (N107): Xét kỳ vọng mở panel tại chỗ (lớp BE/ELE nguồn)   // CHOT-LO-TRINH-PANEL (v25): panel Chốt lộ trình tại chỗ. Kỳ vọng KHÔNG ở đây: đi theo `href` máy chủ (Kết quả đầu ra lớp FT / Cuối khoá)
    case 'xac_nhan_pa': case 'ghi_ket_qua_pa': case 'mini_test': return it.caseId !== null && !!it.paId;
    case 'no_plan': return it.caseId !== null;
    case 'nhan_case': return it.caseId !== null;   // N222 ③ (N219 A3): Nhận Case — panel Case tại chỗ (khối Tiếp tục / Dừng hẳn), không sang hồ sơ HV
    case 'score': return (!!it.luot || !!it.periodId) && it.classId !== null;
    case 'ban_giao': return it.classId !== null;
    case 'bao_cao_ph': return it.classId !== null && it.key.startsWith('bc-ph:');   // rà #2353 P1-2 (N83): viết tại chỗ — GV đã rời lớp không mở được trang lớp
    case 'yt_xu_ly': return it.studentId !== null || laLo(it);
    case 'khai_bac': return it.studentId !== null || it.classId !== null;   // OV-13d: nhiều em → Xác nhận cấp bậc theo lô
    case 'phoi_hop_sos': case 'phoi_hop_tvv': return it.classId !== null || it.key.startsWith('sos_cha:') || (it.key.startsWith('phoi_hop_viec:') && !!it.viecId && it.studentId !== null);   // OV-12h · KC-3: một việc Phối hợp mở từ bước Tuyến (đọc theo HV)
    case 'meeting_xep_lich': case 'meeting_ket_qua': return !!it.phoiHopId || !!it.xuLyId;   // GV-2: panel Meeting ba phần tại chỗ · N282: + Meeting của lần xử lý vi phạm
    case 'bc_ph_dot': return true;   // N234 PR-C: Admin theo dõi Báo cáo PH — panel đợt tại chỗ (lớp thiếu → bảng phần × HV, cùng panel)
    case 'xem_viec': return true;   // N152: bước người khác — panel chỉ đọc tại chỗ (không có trang riêng)
    case 'nhan_tin': return soCuaKhoa(it.key) !== null;   // LPB-2a (N73): BPXL Nhận thông tin — panel tại chỗ, một nút Xác nhận
    case 'yt_hoi_tinh_hinh': return soCuaKhoa(it.key) !== null;   // TINH-HINH: GVCN ghi kết quả TVV hỏi tại chỗ
    case 'yt_tra_lai': return soCuaKhoa(it.key) !== null;   // TL-2 (N61): Vi phạm bị trả lại — ba lựa chọn tại chỗ
    case 'yt_thuc_hien': case 'mgmt': case 'buoc_tiep': case 'thi_that': return soCuaKhoa(it.key) !== null;   // OV-13q: Kết quả thi thật tại chỗ
    /* OV-13b (đặc tả OV-13 §1): Điền Target (Thiếu thông tin) · Chọn người phụ trách — tại chỗ. Thiếu thông tin khác (Nhập điểm MT cũ, mốc thi) cần cả trang. */
    case 'bo_sung_ho_so': return !!it.emIds?.length;   // 06/11: sửa thông tin từng em tại chỗ, "Lưu · em tiếp ›"
    case 'missing_data': return (it.studentId !== null && (it.key.startsWith('moc:') || it.key.startsWith('mt-thi:')) && !!it.cycleId)   // R3-W2: mốc PA · MT-QUA-THI: Lịch MT (N108 bỏ Chốt ngày thi)
      /* Đợt 7 · Việc 1: Xếp lại MT trùng tuần / Xếp lại lịch — Lịch MT tại chỗ; Nhập MT cũ — khuôn (Theo dõi · Mô tả) + "Nhập điểm ›". */
      || ((it.key.startsWith('mt-trung:') || it.key.startsWith('xep-lai-vang:')) && !!it.cycleId) || (it.key.startsWith('lich-su:') && it.classId !== null);
    /* UI-CV-TVV: Trao đổi với PH (TVV / QL khi em chưa có TVV). RC02 (PR-28): dòng dựng từ bước tuyến lô (`bao-ph:{id}`, không mang HV) — panel tự đọc HV của việc. */
    case 'bao_ph_yt': return !!it.viecId && (it.studentId !== null || it.key.startsWith('bao-ph:'));
    /* CV-LOI: Phân công GV môn / GVCN còn thiếu — tại chỗ · R1-NO-CU: "Chọn người phụ trách" (lớp đủ người) — hộp đổi người tại chỗ.
       Em không có lớp → hồ sơ em như cũ (không có ai để chọn). */
    case 'no_owner': return it.classId !== null && (!!it.thieuNguoi || it.caseId !== null);
    default: return false;
  }
}

/** N223 (mockup ⑥c): nguồn ngắn của một em trong lô (em nhiều nội dung: mọi nguồn) — cùng luật `nguonNgan` máy chủ. */
export const nguonEm = (c: Pick<WorkItem, 'noiDung' | 'contextLabel'>) => c.noiDung?.nguon ?? [(c.contextLabel ?? '').split(' · ')[0].replace(/^Kết quả /, '')];
/** N252 (PR-39): chữ nguồn chung của lô Trao đổi với PH — HV khác bậc ("Vi phạm · Report 1" / "· Writing Late 1") thì bỏ bậc; dòng danh sách và đầu panel cùng hàm. */
export const nguonLoChung = (it: Pick<WorkItem, 'con' | 'contextLabel'>): string[] => {
  const ds = [...new Set((it.con?.length ? it.con : [it]).map((c) => c.contextLabel ?? ''))];
  const p = ds[0].split(' · ');
  return ds.length === 1 ? p : p.slice(0, 1);
};
/** OV-13d: dòng gộp Ý thức theo lớp (Xác nhận xử lý · Ghi nhận) → panel lô của đúng các em trong dòng. */
export const laLo = (it: WorkItem) => !!it.con?.length && it.classId !== null && VIEC_LO_Y_THUC.has(it.group);

/**
 * OV-13c (mockup OV-13 §3a): dòng gộp làm CẢ DÒNG trong một panel — Xác nhận PA cùng lúc (Case SOS FT cùng lớp + tuần thi + mức SOS) · Nhập điểm theo tuần
 * thi (lưới điểm từng lớp của tuần đó). Bấm dòng mở panel, không mở danh sách em; "việc tiếp" đi qua cả dòng.
 */
/* OV-13g: Speaking chấm chéo KHÔNG mở lưới cả tuần — bấm mở danh sách lớp, mỗi lớp "Chấm" → panel nhập điểm S (mockup OV-13 §3b). */
/* CV-M1 (N109 ⑤): Case cùng mục + lớp + người gộp một dòng dù khác loại việc / kỳ — panel cả dòng chỉ khi mọi việc cùng loại (Kết quả PA: cùng kỳ, Xác nhận PA: không "Chọn PA"); khác thì danh sách HV. */
export const moCaDong = (it: WorkItem): boolean => !!it.con?.length && !laViecChamCheo(it) && (NHOM_CASE_LO.has(it.group)
  /* CV-3b (N106, mockup v30 d4 · d4b · d5c): việc Case gộp nhiều HV — MỌI loại trong cùng mục (Phương án = Thêm PA + Xác nhận PA + Chọn PA; Kết quả PA = kỳ + Mini Test)
     → khung lô (HV trái + thân Case phải), mỗi HV mở đúng phần của việc mình. Thay lưới cùng kỳ (GD-20c) và bung "n HV ˅" (XM-1 CV-1). */
  ? it.con.every((c) => NHOM_CASE_LO.has(c.group) && c.caseId !== null)
  : it.con.every((c) => c.group === it.group)
  && (it.group === 'score' ? it.con.every((c) => !!c.periodId && c.classId !== null)
    /* N223 (mockup ⑥c, câu C2): Trao đổi với PH theo lớp × người giữ — bấm dòng mở panel lô (mỗi em một dòng, mở dòng = nội dung của em + một ô kết quả), mọi nguồn. */
    : it.group === 'bao_ph_yt' && it.con.every((c) => !!c.viecId)));
/** CV-3b: loại việc Case mở trong khung lô (`CaseLo`). */
export const NHOM_CASE_LO: ReadonlySet<string> = new Set(['cause', 'ghi_nhan_xet', 'xem_nx_s', 'nhan_case', 'xac_nhan_pa', 'no_plan', 'ghi_ket_qua_pa', 'mini_test']);   // N222 ③: cùng `PANEL_CASE` (gopViec)
