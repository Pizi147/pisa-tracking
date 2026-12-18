/**
 * YT-0 (N126 pha 2 — rà vùng Ý thức & phối hợp, bảng lệch LH8): bộ demo cho các vai / tình huống chưa có, để chủ SP và PTA bấm thử, chụp ảnh cặp.
 * ① tài khoản GĐCN Monbay · Lead TVV Monbay · Lead BPXL (BPXL toàn hệ thống) — N75 / N76 / N118; Kết quả meeting đang mở ở Monbay chốt lại người
 *   theo luật (N74 / N75 → GĐCN);
 * ② TVV trả lại MỘT vi phạm (GV ghi có việc "Sửa vi phạm") + trả lại CẢ lần xử lý (GVCN) — N61;
 * ③ Head duyệt đề xuất Ý thức đang chờ → GVCN có "Thực hiện xử lý"; GVCN gửi "Không nâng" → thẻ Head duyệt mới (N5 / N126 ⑲);
 * ④ TVV hỏi tình hình GVCN — N72; ⑤ hai HV mới vào web 2 ngày trước → GVCN có "Xác nhận cấp bậc HV cũ".
 *
 * Mọi bước qua HÀM DỊCH VỤ (cùng luật với web). CHỈ `npm run seed` gọi (sau `runSeed`): bộ phép kiểm dựng DB bằng `runSeed` nên không đổi;
 * phép kiểm `prYtSeed` chạy hàm này trên bản chép riêng.
 */
import { loadPrincipal } from '../permissions.ts';
import { nowNghiepVu } from '../demoConfig.ts';
import { addDays } from '../util.ts';
import { DEMO_DATE } from './data.ts';
import { taiKhoanDemo } from './ov2aSeed.ts';
import { traLai } from '../yThuc/traLai.ts';
import { guiTinhHinh } from '../yThuc/tinhHinh.ts';
import { deXuat, guiDeXuat } from '../yThuc/xuLy.ts';
import { duyetYeuCau } from '../duyet/yeuCau.ts';
import { chotNguoiLuatMeeting, theoDoiVaiBaoPh } from '../worklist/giaoViec.ts';

export type KetQuaYt = { gdcn: number; leadTvv: number; leadBpxl: number; traLaiViPham: number | null; traLaiLan: number | null; thucHien: number | null;
  khongNang: number | null; tinhHinh: number | null; khaiBac: number[] };

export function buildYtDemo(conn: any): KetQuaYt {
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const mb = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const id = (ten: string) => one('SELECT id FROM users WHERE full_name = ?', ten)?.id as number | undefined;

  /* ① Ba vai (tên GIẢ; "Hoàng Quốc Bình" như mockup v30 a10). */
  const gdcn = taiKhoanDemo(conn, 'Hoàng Quốc Bình', 'binh.hoangquoc', 'Giám đốc Chi nhánh Monbay', 'branch_director', mb);
  const leadTvv = taiKhoanDemo(conn, 'Mai Anh Thư', 'thu.mai', 'Lead TVV Monbay', 'lead_consultant', mb);
  const leadBpxl = taiKhoanDemo(conn, 'Phùng Lan Anh', 'anh.phung', 'Lead Chuyên viên Xếp lịch', 'scheduler', null);
  const kq = (conn.prepare(`SELECT mp.id FROM meeting_phan mp WHERE mp.phan = 'ket_qua' AND mp.trang_thai = 'mo' AND mp.branch_id = ?`).all(mb) as any[]).map((r) => r.id as number);
  if (kq.length) chotNguoiLuatMeeting(kq);

  /* ② Trả lại: lần xử lý còn Trao đổi với PH mở, của HV có TVV. Một VI PHẠM (lần thứ nhất) · CẢ lần xử lý (lần thứ hai, HV khác). */
  const lanMo = conn.prepare(
    `SELECT m.id, m.student_id, s.consultant_user_id AS tvv FROM discipline_measures m JOIN students s ON s.id = m.student_id
       JOIN viec_bao_ph b ON b.measure_id = m.id AND b.trang_thai = 'mo'
      WHERE s.consultant_user_id IS NOT NULL ORDER BY m.id`).all() as any[];
  let traLaiViPham: number | null = null; let traLaiLan: number | null = null;
  const a = lanMo[0];
  if (a) {
    const vp = one('SELECT violation_id AS id FROM measure_violations WHERE measure_id = ? ORDER BY violation_id LIMIT 1', a.id)?.id as number | undefined;
    if (vp) traLaiViPham = traLai(loadPrincipal(a.tvv), { violationId: vp, lyDo: 'Ngày ghi chưa khớp buổi học, nhờ thầy / cô kiểm lại.' }).id;
  }
  const b = lanMo.find((x) => x.student_id !== a?.student_id);
  if (b) traLaiLan = traLai(loadPrincipal(b.tvv), { measureId: b.id, lyDo: 'PH báo HV đã nộp bù đủ bài, nhờ GVCN xem lại lần xử lý.' }).id;

  /* ③ Head duyệt đề xuất Ý thức đang chờ (N278 ②: xong ngay → việc TVV), rồi GVCN gửi một "Không nâng" mới (→ thẻ Head). */
  const head = id('Nguyễn Khánh Vy')!;
  let thucHien: number | null = null;
  const cho = one(`SELECT id, doi_tuong_id FROM yeu_cau_duyet WHERE loai = 'y_thuc' AND trang_thai = 'cho' AND chi_nhanh_id = ? ORDER BY id LIMIT 1`, mb);
  if (cho) { duyetYeuCau(loadPrincipal(head), cho.id, { ghiChu: 'Đồng ý, GVCN thực hiện trong tuần.' }); thucHien = cho.doi_tuong_id as number; }
  let khongNang: number | null = null;
  const gvcn = id('Trần Ngọc Hà')!;
  const hv = one(`SELECT s.id FROM students s WHERE s.full_name = 'Phạm Bảo Ngọc'`)?.id as number | undefined;
  if (hv) {
    const ds = (conn.prepare(`SELECT v.id FROM violations v WHERE v.student_id = ? AND v.valid = 1 AND v.rut_luc IS NULL AND v.chi_nhac = 0
        AND NOT EXISTS (SELECT 1 FROM measure_violations mv JOIN discipline_measures m ON m.id = mv.measure_id AND m.status NOT IN ('thu_hoi', 'tu_choi', 'huy', 'nhap')
                         WHERE mv.violation_id = v.id) ORDER BY v.id`).all(hv) as any[]).map((r) => r.id as number);
    if (ds.length) {
      const nhap = deXuat(loadPrincipal(gvcn), hv, { kind: 'report_1', violationIds: ds, note: 'HV đã tiến bộ, xin giữ Report 1 thay vì nâng bậc.' });
      guiDeXuat(loadPrincipal(gvcn), nhap.id);
      khongNang = nhap.id;
    }
  }

  /* ④ TVV hỏi tình hình GVCN về một HV của mình ở lớp MB FT 101. */
  const hoi = one(`SELECT s.id, s.consultant_user_id AS tvv FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active'
      JOIN classes c ON c.id = e.class_id AND c.code = 'MB FT 101' WHERE s.consultant_user_id IS NOT NULL AND s.full_name <> 'Phạm Bảo Ngọc' ORDER BY s.id LIMIT 1`);
  const tinhHinh = hoi ? guiTinhHinh(loadPrincipal(hoi.tvv), { chieu: 'tvv_gvcn', studentIds: [hoi.id], noiDung: 'Nhờ cô cho biết tình hình học tập của HV hai tuần gần đây.' }).ids[0] ?? null : null;
  /* Lỗi cẩm nang 03/12: hàm dịch vụ ghi giờ thật (Hoàn tác 2 phút cần) — bộ demo đặt lại về mốc nghiệp vụ (bẫy 11), Tuyến không hiện ngày giờ thật. */
  if (tinhHinh) conn.prepare('UPDATE tinh_hinh_hoc_tap SET tao_luc = ? WHERE id = ?').run(nowNghiepVu(), tinhHinh);

  /* ⑤ Hai HV MB FT 101 chưa có xử lý / vi phạm: hồ sơ tạo 2 ngày trước demo → việc "Xác nhận cấp bậc HV cũ" (`tuNgayKhaiBac`). */
  const moi = (conn.prepare(`SELECT s.id FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active'
      JOIN classes c ON c.id = e.class_id AND c.code = 'MB FT 101'
     WHERE NOT EXISTS (SELECT 1 FROM violations v WHERE v.student_id = s.id) AND NOT EXISTS (SELECT 1 FROM discipline_measures m WHERE m.student_id = s.id)
     ORDER BY s.id DESC LIMIT 2`).all() as any[]).map((r) => r.id as number);
  for (const s of moi) conn.prepare('UPDATE students SET created_at = ? WHERE id = ?').run(`${addDays(DEMO_DATE, -2)}T09:00:00.000Z`, s);
  theoDoiVaiBaoPh();   // N76: Lead TVV mới vào người theo dõi mặc định của Trao đổi với PH — cùng hàm seed / migrate TD-HEAD-CX (seed → migrate không đổi dòng)

  return { gdcn, leadTvv, leadBpxl, traLaiViPham, traLaiLan, thucHien, khongNang, tinhHinh, khaiBac: moi };
}
