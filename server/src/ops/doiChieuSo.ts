/**
 * SỔ NGHĨA VỤ — ĐỐI CHIẾU ĐÊM (spec 2.3, lưới an toàn): mỗi chi nhánh tính lại từ gốc mọi bài có tuần thi trong 8 tuần gần nhất + mọi bài đang "Chưa làm",
 * và mọi việc. Dòng BÀI lệch (trước ≠ sau) ghi `nghia_vu_lech` — biết thao tác nào quên gọi `ghiSo`. Việc ở PR-1 chỉ ghi theo chi nhánh (không gắn từng
 * đường ghi) nên đổi của việc chỉ đếm (`doiViec`), không ghi nhật ký lệch.
 */
import { db } from '../db.ts';
import { demoToday } from '../demoConfig.ts';
import { addDays } from '../util.ts';
import { ghiSoLuot, ghiSoViecChiNhanh } from '../phanTich/soNghiaVu.ts';
import { xoaNhoHan } from '../platform/cauHinh.ts';
/* SUA-RA-1311: nạp nguồn cấu hình Case & SOS (`datNguonCauHinh` khi nạp module) — thiếu thì gói hàm đêm luôn đọc bản gốc. */
import { quenNhoCauHinh } from '../platform/cauHinhCaseSos.ts';
import { baoQuaHanViecTay, taoViecLap } from '../worklist/mgmttasks.ts';
import { huyQuaHan30 } from '../fasttrack/absence.ts';
import { dienMocQuyChe } from '../cases/sosAuto.ts';
import { moBuocQuaHan } from '../yThuc/chonBuocSos.ts';
import { nhacNhoDem } from '../yThuc/nhacNho.ts';
import { tuyenQuaHanChiNhanh } from '../yThuc/tuyenQuaHan.ts';
import { baoQuaHanToanHt, goQuaHanDaXong, quaHanChiNhanh } from '../worklist/quaHan.ts';
import { dongQuaHan30, viecQuaHan30TuSo } from '../worklist/dongQuaHan30.ts';
import { tinTheoDoiBcPh } from '../classes/theoDoiBcPh.ts';

const COT = 'khoa, loai, kieu, chi_nhanh, lop, hoc_vien, nguoi, s_cheo, pc_nhap_sau, han_goc, han, tuan, xong_luc, nguoi_lam, khong_tinh';
const BAI_CUA = `SELECT ${COT} FROM json_each(?) j JOIN nghia_vu n ON n.khoa >= 'bai:' || j.value || ':' AND n.khoa < 'bai:' || j.value || ';'`;

/**
 * `viecCn`: chi nhánh được tính lại lần này (mặc định: mọi chi nhánh) — cả BÀI lẫn VIỆC. Việc mỗi chi nhánh = một lượt Công việc "Tất cả" (bản chép 07/11: 140 – 1 330 câu) —
 * hàm định kỳ (`netlify/functions/doi-chieu-so.ts`) chạy 5 lần mỗi đêm, mỗi lần MỘT chi nhánh, để không quá giờ hàm.
 * TD-CHAM (17/11, Turso): trước đây bài của MỌI chi nhánh mỗi lần → 5 × 5 lượt bài một đêm (UPDATE "da-xoa" ~10 K dòng đọc mỗi chi nhánh, log 24 h: 29 lần);
 * tính lại lần hai cùng đêm không đổi sổ (cùng dữ liệu gốc) nên mỗi chi nhánh một lần là đủ. Lần đêm lỗi → đêm sau bắt lại (khung 8 tuần).
 */
/** Số lần hàm đêm chạy (`netlify.toml`: 19:20 – 23:20 UTC). */
export const SO_LUOT_DEM = 5;
/**
 * Chi nhánh của lượt đêm thứ `luot` (0 … SO_LUOT_DEM − 1): mỗi lượt một chi nhánh, lượt CUỐI nhận mọi chi nhánh còn lại — có hơn 5 chi nhánh thì chi nhánh
 * thứ 6+ vẫn được đối chiếu mỗi đêm (PTA 17/11). Ngoài khung giờ → [].
 */
export const cnCuaLuot = (cns: readonly number[], luot: number): number[] =>
  luot < 0 || luot >= SO_LUOT_DEM ? [] : cns.slice(luot, luot === SO_LUOT_DEM - 1 ? undefined : luot + 1);

/** `coLap`: tạo việc Vận hành lặp lại — MỘT lần mỗi đêm (hàm định kỳ: lượt đầu). */
export function doiChieuSo(homNay = demoToday(), viecCn?: readonly number[], coLap = true): { cn: number; bai: number; lechBai: number; doiViec: number; lap: { goc: number; tao: number; loi: number } | null } {
  const conn = db();
  xoaNhoHan();   // QTV2-HAN: hạn mặc định đọc lại một lần mỗi lượt (lambda ấm giữ bản cũ)
  quenNhoCauHinh();   // SUA-RA-1311: cấu hình Case & SOS cũng vậy
  /* VH-1 (N59): việc Vận hành lặp lại tới kỳ → bản mới — chạy lại không tạo trùng (khoá việc gốc × kỳ). Lỗi ở đây KHÔNG làm hỏng đối chiếu sổ (PTA mục 3). */
  let lap: { goc: number; tao: number; loi: number } | null = null;
  if (coLap) {
    try { lap = taoViecLap(homNay); } catch (e) { console.error('[doi-chieu-so] việc lặp lại lỗi', e); }
    /* N81 (2): ô chưa chấm quá hạn > 30 ngày → "Đã huỷ · quá hạn chấm" — TRƯỚC ghi sổ để sổ đêm nay đã thấy. Lỗi không làm hỏng đối chiếu; đêm sau bắt lại. */
    try { huyQuaHan30(homNay); } catch (e) { console.error('[doi-chieu-so] huỷ quá hạn chấm lỗi', e); }
    /* logic-cham-case PR2 (B8): mốc PA quy chế có lịch rồi thì điền — Công việc không ghi mốc trong lượt đọc nữa. */
    try { dienMocQuyChe({ tatCa: true }); } catch (e) { console.error('[doi-chieu-so] điền mốc PA quy chế lỗi', e); }
    /* PR-B: dòng theo dõi "quá hạn" của việc đã đóng tự gỡ — một lần mỗi đêm. */
    try { goQuaHanDaXong(); } catch (e) { console.error('[doi-chieu-so] gỡ theo dõi quá hạn lỗi', e); }
    try { baoQuaHanToanHt(homNay); } catch (e) { console.error('[doi-chieu-so] báo quá hạn việc Toàn hệ thống lỗi', e); }   // N203 (P3)
    try { baoQuaHanViecTay(homNay); } catch (e) { console.error('[doi-chieu-so] báo quá hạn việc tay lỗi', e); }   // N273 c16: một tin ngày đầu quá hạn
    /* N203: việc Vận hành Toàn hệ thống quá hạn > 30 ngày tự đóng (việc của chi nhánh: trong lượt chi nhánh, sau sổ). */
    try { dongQuaHan30([], { homNay, lyDo: 'qua_han_30', ghi: true, viecTayCn: null, chuong: true }); } catch (e) { console.error('[doi-chieu-so] tự đóng quá hạn Toàn hệ thống lỗi', e); }
  }
  const tu = addDays(homNay, -56);
  let bai = 0, lechBai = 0, doiViec = 0, cn = 0;
  for (const b of conn.prepare(`SELECT id FROM branches ORDER BY id`).all() as any[]) {
    if (viecCn && !viecCn.includes(b.id)) continue;
    cn += 1;
    const ids = (conn.prepare(`SELECT a.id AS id FROM assessment_attempts a JOIN classes c ON c.id = a.class_id LEFT JOIN report_periods rp ON rp.id = a.planned_period_id
        WHERE c.branch_id = ? AND (rp.week_start >= ? OR EXISTS (SELECT 1 FROM attempt_skills k JOIN report_periods r2 ON r2.id = k.planned_period_id
          WHERE k.attempt_id = a.id AND r2.week_start >= ?))
      UNION SELECT CAST(substr(khoa, 5, instr(substr(khoa, 5), ':') - 1) AS INTEGER) AS id FROM nghia_vu
        WHERE loai = 'bai' AND chi_nhanh = ? AND xong_luc IS NULL AND khong_tinh IS NULL AND han < ?`).all(b.id, tu, tu, b.id, homNay) as any[]).map((r) => r.id as number);
    bai += ids.length;
    const chup = (sql: string, ...a: unknown[]) => new Map((conn.prepare(sql).all(...a) as any[]).map((r) => [r.khoa as string, JSON.stringify(r)]));
    const truoc = chup(BAI_CUA, JSON.stringify(ids));
    const viecTruoc = chup(`SELECT ${COT} FROM nghia_vu WHERE loai IN ('viec', 'bcph') AND chi_nhanh = ?`, b.id);
    ghiSoLuot(ids);
    /* N301: nhắc nhở chờ đủ 3 ngày → việc của TVV, TRƯỚC sổ (việc mới vào sổ cùng đêm). Lỗi không làm hỏng đối chiếu; đêm sau bắt lại. */
    try { nhacNhoDem(b.id, homNay); } catch (e) { console.error('[doi-chieu-so] nhắc nhở lỗi', b.id, e); }
    /* N434 Q10: GVCN quá hạn chưa chọn bước Phối hợp SOS → máy mở đủ, TRƯỚC sổ (việc mới vào sổ cùng đêm). Lỗi không làm hỏng đối chiếu; đêm sau bắt lại. */
    try { moBuocQuaHan(b.id, homNay); } catch (e) { console.error('[doi-chieu-so] mở bước SOS quá hạn lỗi', b.id, e); }
    ghiSoViecChiNhanh(b.id);
    /* Tuyến quá hạn PR-A (N125, spec 02/12 4.2): SAU sổ (trễ ghi trước) — trả lại im lặng quá mốc → máy rút / thu hồi; lần `huy` quá 3 ngày → Thùng rác.
       Lỗi không làm hỏng đối chiếu; đêm sau bắt lại. */
    try { tuyenQuaHanChiNhanh(b.id, homNay); } catch (e) { console.error('[doi-chieu-so] tuyến quá hạn lỗi', e); }
    /* PR-B (spec 5.2): tự chốt Hỏi tình hình / Nhận thông tin + báo quá hạn ≥ 7 ngày (đọc sổ vừa ghi) — mỗi phần tự bắt lỗi. */
    quaHanChiNhanh(b.id, homNay);
    /* N203 (chủ SP 10/12): việc / Case quá hạn > 30 ngày TỰ ĐÓNG — đọc sổ vừa ghi (hạn mới nhất), chuông cho người phụ trách. Lỗi không làm hỏng đối chiếu. */
    try {
      if (dongQuaHan30(viecQuaHan30TuSo(homNay, b.id), { homNay, lyDo: 'qua_han_30', ghi: true, viecTayCn: b.id, chuong: true }).auditId) ghiSoViecChiNhanh(b.id);
    } catch (e) { console.error('[doi-chieu-so] tự đóng quá hạn > 30 ngày lỗi', b.id, e); }
    /* N234 PR-C C3: tin sáng Admin theo dõi Báo cáo PH (qua hạn còn thiếu / vừa đủ hết). Lỗi không làm hỏng đối chiếu; đêm sau bắt lại. */
    try { tinTheoDoiBcPh(b.id, homNay); } catch (e) { console.error('[doi-chieu-so] tin theo dõi Báo cáo PH lỗi', b.id, e); }
    const sau = chup(BAI_CUA, JSON.stringify(ids));
    const luc = new Date().toISOString();
    for (const [k, v] of sau) {
      if (truoc.get(k) === v) continue;
      lechBai += 1;
      conn.prepare(`INSERT INTO nghia_vu_lech (khoa, truoc, sau, luc) VALUES (?, ?, ?, ?)`).run(k, truoc.get(k) ?? null, v, luc);
    }
    for (const [k, v] of chup(`SELECT ${COT} FROM nghia_vu WHERE loai IN ('viec', 'bcph') AND chi_nhanh = ?`, b.id)) if (viecTruoc.get(k) !== v) doiViec += 1;
  }
  return { cn, bai, lechBai, doiViec, lap };
}
