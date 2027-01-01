/**
 * ⋮ HỒ SƠ LỚP › XOÁ LỚP / KẾT THÚC LỚP / MỞ LẠI LỚP (PR-UX3, chủ sản phẩm chốt 24/09; PR-LUI-b 06/10). Cả ba: Quản lý của lớp (`class.edit`) hoặc Quản trị
 * (OV-12a, chủ SP 14/10: Quản lý xoá được lớp TRỐNG — trước đây chỉ Quản trị) — Quản lý mở lại nhầm thì kết thúc lại được. Kiểm ở MÁY CHỦ
 * (giáo viên gọi API đều nhận 403, không chỉ bị ẩn nút).
 *
 *   Xoá lớp      chỉ lớp CHƯA có dữ liệu nào: chưa học viên nào từng ghi danh, chưa lượt Test / điểm, chưa vi phạm hay phương án xử lý,
 *                chưa công việc, tín hiệu, ước lượng, lộ trình tiếp theo gắn lớp, và không lớp nào học tiếp từ nó. Xoá trong MỘT
 *                giao dịch (phân công GV, kỹ năng lớp, dòng lớp) + `audit_logs`. DUONG-LUI-2 (B1-02, lời 32): đi qua Thùng rác 30 ngày
 *                (Hoàn tác / Khôi phục ở Đã xoá), không bắt gõ lại mã lớp.
 *   Kết thúc lớp cho lớp đã có dữ liệu: còn học viên đang học thì CHẶN; không còn ai thì `status = 'finished'`, `finished_at` = hôm nay
 *                (cùng luật lớp tự kết thúc của PR-LT), lớp vào khu Lưu trữ (chỉ xem) + `audit_logs`.
 */
import { db, tx } from '../db.ts';
import { CHU_CHUYEN_LOP, PERMISSIONS, khongCoTest, laLienTuc, tuanLich } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { addDays, badRequest, canXacNhan, chuTuDo, conflict, loi, notFound, nowIso } from '../util.ts';
import { can, duocKetThucLop, require_, type Principal } from '../permissions.ts';
import { notifyLo, writeAudit } from '../platform/audit.ts';
import { XEP_LICH_SQL, adminO, headCua } from '../worklist/nguoiNhan.ts';
import { conLam } from '../worklist/hieuLuc.ts';
import { emChuaCoLenh, huyNhieuLenh, khoaLenhNguoiKhac, quyenLenh } from './lenhChuyen.ts';
import { doiTrangThai } from '../students/trangThaiHv.ts';
import { DAU_ADMIN, boChuongKetThuc, gomKetThucHoc } from '../worklist/tuyenLe.ts';
import { quetMoiNgay, type ViecQuet } from '../platform/mocHeThong.ts';
import { docTruocKhung, dongKhungHetViec, donTheoDoiCu } from '../worklist/giaoViec.ts';
import { BoChup, ghiThungRac } from '../platform/thungRac.ts';
import { DA_DOI_SAU, GhiDao, HOAN_TAC_PHUT, daoLai, luuGhiDao, timGhiDao } from '../platform/ghiDao.ts';
import { hoiBaoPhRoiLop, rutBaoPhRoiLop } from '../yThuc/phoiHop.ts';
import { CON_O_SQL } from '../fasttrack/attempts.ts';
import { CO_KET_QUA_THI_SQL, LUOT_HIEN_TAI_SQL } from '../students/tamDung.ts';
import { classProgressMany, mocKetKhoa, type ClassProgress } from './schedule.ts';
import { lopDuBaoCaoPh } from './baoCaoPh.ts';

const CHI_QL_LOP = 'Chỉ Head của lớp này, Admin chi nhánh hoặc Quản trị hệ thống mới kết thúc hoặc mở lại được lớp.';

/** Bảng có cột `class_id` mà một dòng ở đó nghĩa là "lớp đã có dữ liệu" (`teacher_assignments`, `class_skills` là cấu hình, không tính). */
const BANG_DU_LIEU: [string, string][] = [
  ['assessment_attempts', 'lượt Test'], ['case_signals', 'Case chờ xác nhận nguyên nhân'], ['teacher_estimates', 'ước lượng của giáo viên'],
  ['tasks', 'công việc'], ['violations', 'vi phạm'], ['discipline_measures', 'lần xử lý vi phạm'],
];

/** Nhật ký `class.finish_scheduled` còn hiệu lực của lớp `id`: sau đó chưa Mở lại, chưa Huỷ hẹn (N602 ③), không HV nào vào lớp. Một chỗ cho màn và lượt quét. */
const HEN_SQL = (id: string) => `SELECT h.id FROM audit_logs h WHERE h.entity_type = 'class' AND h.action = 'class.finish_scheduled' AND h.entity_id = ${id}
           AND NOT EXISTS (SELECT 1 FROM audit_logs a WHERE a.entity_type = 'class' AND a.action IN ('class.reopened', 'class.finish_cancelled') AND a.entity_id = ${id} AND a.id > h.id)
           AND NOT EXISTS (SELECT 1 FROM enrollments e WHERE e.class_id = ${id} AND substr(e.started_at, 1, 10) > substr(h.created_at, 1, 10))`;
const dangHen = (classId: number) => !!db().prepare(`${HEN_SQL('?1')} LIMIT 1`).get(classId);

function docLop(classId: number) {
  const c = db().prepare(
    `SELECT c.id, c.code, c.status, c.finished_at, c.is_fast_track, c.branch_id, b.name AS branch_name
       FROM classes c JOIN branches b ON b.id = c.branch_id WHERE c.id = ?`,
  ).get(classId) as { id: number; code: string; status: string; finished_at: string | null; is_fast_track: number; branch_id: number; branch_name: string } | undefined;
  if (!c) throw notFound('Không tìm thấy lớp');
  return c;
}

/** Số học viên từng ghi danh / đang học và những thứ đang gắn lớp — một lần đếm cho cả hai việc. */
export function tinhTrangLop(classId: number) {
  /* TOC-4: MỘT câu (trước 15 câu COUNT riêng — mỗi câu một vòng mạng Turso). `?1` = classId ở mọi câu con. */
  const r = db().prepare(
    `SELECT (SELECT COUNT(*) FROM enrollments WHERE class_id = ?1) AS tung,
            (SELECT COUNT(*) FROM enrollments WHERE class_id = ?1 AND status = 'active') AS dang,
            (SELECT COUNT(*) FROM lenh_chuyen_lop WHERE lop_dich_id = ?1 AND trang_thai = 'cho') AS sap_nhan,
            ${BANG_DU_LIEU.map(([bang], i) =>
              /* VH-1b (N62): việc tay (Vận hành) gắn lớp chỉ là liên kết — không làm lớp "có dữ liệu"; xoá lớp thì gỡ liên kết. */
              `(SELECT COUNT(*) FROM ${bang} WHERE class_id = ?1${bang === 'tasks' ? " AND kind != 'branch_ops'" : ''}) AS b${i},`).join('\n')}
            (SELECT COUNT(*) FROM lo_trinh_tiep_theo WHERE class_id = ?1 OR lop_du_kien_id = ?1) AS lo_trinh,
            (SELECT COUNT(*) FROM lenh_chuyen_lop WHERE (lop_nguon_id = ?1 OR lop_dich_id = ?1) AND trang_thai != 'huy') AS lenh,   -- PR-02 (B2-10): quyết định đã huỷ không làm lớp "có dữ liệu"
            (SELECT COUNT(*) FROM classes WHERE previous_class_id = ?1) AS hoc_tiep,
            (SELECT COUNT(*) FROM mini_test m JOIN assessment_attempts a ON a.id = m.tu_attempt_id WHERE a.class_id = ?1 AND m.ty_le IS NULL AND m.khong_lam IS NULL) AS mini,   -- N131 PR-2: "Không làm" thôi treo
            (SELECT COUNT(*) FROM lenh_chuyen_lop WHERE lop_nguon_id = ?1 AND trang_thai = 'cho') AS cho_n,
            (SELECT MIN(tuan_bat_dau) FROM lenh_chuyen_lop WHERE lop_nguon_id = ?1 AND trang_thai = 'cho') AS cho_tu`,
  ).get(classId) as Record<string, number> & { cho_tu: string | null };
  const soTungGhiDanh = r.tung;
  const soDangHoc = r.dang;
  /* PR-LUI-b: quyết định chuyển lớp CHƯA thi hành mà lớp này là lớp ĐẾN ("Sắp nhận n em") — kết thúc lớp sẽ làm chúng hỏng. */
  const soSapNhan = r.sap_nhan;
  const gan: string[] = [];
  BANG_DU_LIEU.forEach(([, nhan], i) => { if (r[`b${i}`] > 0) gan.push(`${r[`b${i}`]} ${nhan}`); });
  if (r.lo_trinh > 0) gan.push(`${r.lo_trinh} lộ trình tiếp theo`);
  if (r.lenh > 0) gan.push(`${r.lenh} quyết định chuyển lớp`);
  if (r.hoc_tiep > 0) gan.push(`${r.hoc_tiep} lớp học tiếp từ lớp này`);
  /* PR-LT2b (K2-35): việc còn treo — KHÔNG chặn Kết thúc lớp, chỉ nói ra: Mini Test của em từ lớp này chưa ghi. */
  const nMiniTest = r.mini;
  /* K2-35: quyết định chuyển lớp CHƯA tới tuần chuyển — nói ra cùng chỗ (chữ chuyển lớp một nguồn `CHU_CHUYEN_LOP`, tuần là mã tuần). */
  const cho = { n: r.cho_n, tu: r.cho_tu };
  const treo = [
    nMiniTest > 0 ? `${nMiniTest} Mini Test chưa ghi` : null,
    cho.n > 0 && cho.tu ? `${CHU_CHUYEN_LOP.sapChuyen(tuanLich(cho.tu, demoToday()))} (${cho.n} HV)` : null,
  ].filter(Boolean);
  return { soTungGhiDanh, soDangHoc, soSapNhan, gan, coDuLieu: soTungGhiDanh > 0 || gan.length > 0, conTreo: treo.length ? `Còn treo: ${treo.join(' · ')}` : null };
}

/**
 * Câu chặn Kết thúc lớp khi còn em đang học — nói đúng việc phải làm theo loại lớp (K2-35): FT chuyển từng em; lớp thường (CA2-4) đếm em chưa chốt
 * Lộ trình tiếp theo cùng hàm badge "n HV chưa chốt lộ trình" (`emChuaCoLenh`), đã chốt hết thì chỉ còn chờ tới tuần chuyển.
 */
function lyDoConEm(c: { id: number; is_fast_track: number }, soDangHoc: number): string {
  if (c.is_fast_track) return `Còn ${soDangHoc} học viên đang học — chuyển lớp từng HV hoặc chuyển nhiều HV trước.`;
  const chuaChot = emChuaCoLenh([c.id]).get(c.id)?.length ?? 0;
  return chuaChot > 0 ? `Còn ${chuaChot} HV chưa chốt Lộ trình tiếp theo.` : `Còn ${soDangHoc} HV chờ tới tuần chuyển lớp.`;
}

const lyDoSapNhan = (n: number) => `Còn ${n} quyết định chuyển lớp ĐẾN lớp này — huỷ hoặc đổi lớp đến trước.`;

/** GET /classes/:id/xoa-ket-thuc — cho panel biết nên hiện nút nào và vì sao. Quản lý của lớp hoặc Quản trị (OV-12a: cả hai xoá được lớp trống). */
export function xemXoaKetThuc(p: Principal, classId: number) {
  if (!duocKetThucLop(p, classId)) require_(p, PERMISSIONS.CLASS_EDIT, { classId }, CHI_QL_LOP);
  const c = docLop(classId);
  const t = tinhTrangLop(classId);
  const daKetThuc = c.status === 'finished';
  return {
    id: c.id, ma: c.code, chiNhanh: c.branch_name, daKetThuc,
    soDangHoc: t.soDangHoc, soTungGhiDanh: t.soTungGhiDanh, coDuLieu: t.coDuLieu, dangGan: t.gan, conTreo: t.conTreo,
    /** Xoá: chỉ lớp trống hẳn, người có `class.edit` (Admin không — N143). Kết thúc: lớp còn hoạt động và không còn học viên đang học. */
    coTheXoa: !t.coDuLieu && can(p, PERMISSIONS.CLASS_EDIT, { classId }),
    /* RKC-4a / 4b: còn quyết định chuyển ĐẾN / còn em đang học → vẫn Kết thúc được (máy chủ hỏi nêu đúng hệ quả). `lyDoConEm` thành lưu ý. */
    coTheKetThuc: !daKetThuc,
    lyDoChanKetThuc: daKetThuc ? 'Lớp đã kết thúc.' : null,
    luuYKetThuc: !daKetThuc && t.soDangHoc > 0 ? lyDoConEm(c, t.soDangHoc) : null,
    /** Lớp thường: Kết thúc lớp chỉ kết thúc học HV chưa chốt lộ trình (`emChuaCoLenh`); lớp FT: mọi HV. */
    giuHvDaChot: !c.is_fast_track,
    soSapNhan: t.soSapNhan,
    /** N602 ③: lớp đang hẹn kết thúc, còn mấy HV chờ chuyển đi. */
    hen: !daKetThuc && dangHen(classId) ? { conCho: t.soDangHoc } : null,
  };
}

/** POST /classes/:id/xoa — xoá lớp còn trống vào Thùng rác (trả `thungRacId` để Hoàn tác). Quản lý của lớp hoặc Quản trị (OV-12a). */
export function xoaLop(p: Principal, classId: number) {
  require_(p, PERMISSIONS.CLASS_EDIT, { classId }, 'Chỉ Head của lớp này hoặc Quản trị hệ thống mới xoá được lớp.');
  const c = docLop(classId);
  const t = tinhTrangLop(classId);
  if (t.coDuLieu) throw badRequest('Lớp đã có dữ liệu — dùng Kết thúc lớp.');
  const conn = db();
  return tx(() => {
    const chup = new BoChup(conn);
    /* LPB-1 (N73 ⑤, rà PTA #2280): khung việc của lớp trống (Bàn giao · Bàn giao môn · Bàn giao đổi GV · Chốt / Xét lại) — người theo dõi / lịch sử / mô tả /
       bản ghi đảo / việc con (cha_id NULL — giữ cha_loai: không lên bảng Vận hành) rồi dòng bảng phụ. TRƯỚC khi xoá ban_giao_gv (tập id đọc từ nó). */
    const KHUNG_LOP = (l: string, r: string) => `((${l} IN ('ban_giao', 'chot_lo_trinh', 'xet_lai') AND ${r} = ?1)
      OR (${l} = 'ban_giao_mon' AND ${r} IN (SELECT id FROM viec_ban_giao_mon WHERE lop_id = ?1)) OR (${l} = 'ban_giao_gv' AND ${r} IN (SELECT id FROM ban_giao_gv WHERE class_id = ?1)))`;
    for (const b of ['viec_theo_doi', 'viec_giao_lan', 'viec_mo_ta', 'viec_ten', 'viec_han_gio', 'viec_binh_luan', 'viec_ket_qua', 'viec_khan']) chup.chay(`DELETE FROM ${b} WHERE ${KHUNG_LOP('loai', 'ref_id')}`, classId);
    chup.chay(`DELETE FROM viec_han_lan WHERE ${KHUNG_LOP('loai', 'viec_id')}`, classId);
    chup.chay(`DELETE FROM ghi_dao WHERE loai = 'giao_viec' AND ${KHUNG_LOP(`CASE bang WHEN 'viec_ban_giao' THEN 'ban_giao' WHEN 'viec_chot_lo_trinh' THEN 'chot_lo_trinh'
      WHEN 'viec_xet_lai' THEN 'xet_lai' WHEN 'viec_ban_giao_mon' THEN 'ban_giao_mon' WHEN 'ban_giao_gv' THEN 'ban_giao_gv' END`, 'doi_tuong_id')}`, classId);
    chup.chay(`UPDATE tasks SET cha_id = NULL WHERE ${KHUNG_LOP('cha_loai', 'cha_id')}`, classId);
    for (const b of ['viec_ban_giao', 'viec_chot_lo_trinh', 'viec_xet_lai']) chup.chay(`DELETE FROM ${b} WHERE id = ?`, classId);
    chup.chay('DELETE FROM viec_ban_giao_mon WHERE lop_id = ?', classId);
    /* PR-B: việc bàn giao đổi GV của lớp trống (trỏ `doi_phan_cong`) — xoá trước. */
    chup.chay('DELETE FROM ban_giao_gv_em WHERE ban_giao_id IN (SELECT id FROM ban_giao_gv WHERE class_id = ?)', classId);
    chup.chay('DELETE FROM ban_giao_gv_mon WHERE ban_giao_id IN (SELECT id FROM ban_giao_gv WHERE class_id = ?)', classId);
    chup.chay('DELETE FROM ban_giao_gv WHERE class_id = ?', classId);
    chup.chay('DELETE FROM viec_nhan_tin_dong WHERE viec_id IN (SELECT id FROM viec_nhan_tin WHERE class_id = ?)', classId);   // LPB-0: việc BPXL Nhận thông tin của lớp trống
    chup.chay('DELETE FROM viec_nhan_tin WHERE class_id = ?', classId);
    chup.chay('DELETE FROM doi_phan_cong WHERE class_id = ?', classId);   // PC-GV-A: lịch / lần đổi phân công của lớp trống
    chup.chay('DELETE FROM teacher_assignments WHERE class_id = ?', classId);
    chup.chay('DELETE FROM class_skills WHERE class_id = ?', classId);
    chup.chay('DELETE FROM tong_cau_lop WHERE class_id = ?', classId);   // Đợt 81a
    chup.chay('DELETE FROM ghi_chu_lich_thi WHERE class_id = ?', classId);
    chup.chay('DELETE FROM bai_chung WHERE class_id = ?', classId);   // Đợt 42d-1: bài chung chưa HV nào có điểm của lớp trống
    chup.chay('DELETE FROM tien_do_lop WHERE class_id = ?', classId);   // S12: ô Tiến độ trên lớp của lớp trống   // OV-15c: ghi chú lớp của lớp trống
    chup.chay('DELETE FROM bao_cao_ph_dot WHERE class_id = ?', classId);
    chup.chay('DELETE FROM bao_cao_ph_han WHERE class_id = ?', classId);   // N281: hạn đợt đã sửa của lớp trống
    chup.chay('DELETE FROM bao_cao_ph_nguoi WHERE class_id = ?', classId);   // Đợt 32b: người viết đã đổi của lớp trống
    chup.chay('DELETE FROM bao_cao_ph_ls WHERE class_id = ?', classId);   // N172: lịch sử còn lại sau Hoàn tác đặt nhanh (bài đã xoá dòng)
    chup.chay('DELETE FROM bao_cao_ph_bo_em WHERE class_id = ?', classId);   // BO-BAO-CAO-PH: em đã rời lớp trống từng được bỏ báo cáo ở lớp này   // BC-DOT-QL: đợt báo cáo PH bỏ / thêm của lớp trống (cấu hình)
    /* PR-02 (B2-10): quyết định chuyển lớp ĐÃ HUỶ gắn lớp — gỡ liên kết (lớp đến → NULL; lớp nguồn bắt buộc nên bỏ dòng); Khôi phục trả lại. */
    chup.chay("UPDATE lenh_chuyen_lop SET lop_dich_id = NULL WHERE lop_dich_id = ? AND trang_thai = 'huy'", classId);
    chup.chay("DELETE FROM lenh_chuyen_lop WHERE lop_nguon_id = ? AND trang_thai = 'huy'", classId);
    /* N569: việc "Admin nhận thông tin" của lớp vừa tạo dừng, tin chưa đọc của nó gỡ. */
    const viecAdmin = `class_id = ?1 AND title LIKE '${DAU_ADMIN}%' AND progress NOT IN ('done', 'stopped') AND parent_task_id IN (SELECT id FROM tasks WHERE tuyen_loai = 'lop_moi')`;
    chup.chay(`DELETE FROM notifications WHERE read_at IS NULL AND id IN (SELECT n.id FROM tasks t JOIN notifications n ON n.dedup_key >= 'gv:van_hanh:' || t.id || ':giao:' AND n.dedup_key < 'gv:van_hanh:' || t.id || ':giao;' WHERE t.id IN (SELECT id FROM tasks WHERE ${viecAdmin}))`, classId);
    chup.chupSua('tasks', viecAdmin, classId);
    conn.prepare(`UPDATE tasks SET progress = 'stopped', stop_reason = 'Lớp đã bị xoá', updated_at = ?2 WHERE ${viecAdmin}`).run(classId, new Date().toISOString());
    chup.chay("UPDATE tasks SET class_id = NULL WHERE class_id = ? AND kind = 'branch_ops'", classId);   // VH-1b: việc tay gắn lớp — gỡ liên kết (Khôi phục trả lại)
    chup.chay('DELETE FROM classes WHERE id = ?', classId);
    const thungRacId = ghiThungRac(conn, { loai: 'lop', doiTuongId: classId, nhan: `${c.code} · ${c.branch_name}`, branchId: c.branch_id, nguoi: p.userId, chup });
    writeAudit({
      actorUserId: p.userId, action: 'class.delete', entityType: 'class', entityId: classId, entityLabel: c.code,
      before: { code: c.code, branch: c.branch_name, status: c.status }, after: { thungRacId },
    });
    return { ok: true, ma: c.code, thungRacId };
  });
}

/**
 * S5 L44a (PTA 08/12): người kết thúc lớp → chuông "để biết" cho GV lớp + người xếp lịch (CVXL lớp, chưa ai nhận → BPXL chi nhánh), trừ người bấm.
 * N206 câu 5: tin đó đang tắt (nhóm `bo`); N569: Admin chi nhánh thì có. Hệ thống tự đóng lớp trống (`p = null`) không báo. Hai câu: đọc người nhận + chèn tin theo lô.
 */
function baoKetThucLop(p: Principal, c: any, ngay: string, /** Lớp còn từng này HV sẽ chuyển đi: báo Admin ngay lúc bấm (N570), lúc lớp tự đóng không báo lại. */ conCho = 0) {
  const r = db().prepare(`SELECT (SELECT json_group_array(DISTINCT user_id) FROM teacher_assignments WHERE class_id = ?1 AND status = 'active') AS gv,
    ${XEP_LICH_SQL('?1', '?2')} AS xl`).get(c.id, c.branch_id) as any;
  const ds = new Set<number>([r?.gv, r?.xl].flatMap((x) => JSON.parse(x ?? '[]') as number[]));
  const ad = adminO(c.branch_id), luc = nowIso();
  notifyLo([...new Set(conCho ? ad : [...ds, ...ad])].filter((u) => u !== p.userId).map((userId) => ({ nhom: ad.includes(userId) ? 'biet' : 'bo', userId, kind: /* `ket_thuc_lop` đã bỏ chuông: máy chủ khởi động là đánh dấu đã đọc */ ad.includes(userId) ? 'giao_viec' : 'ket_thuc_lop', title: conCho ? `Lớp ${c.code} sắp kết thúc` : `Lớp ${c.code} đã kết thúc`, body: conCho ? `${p.fullName} kết thúc lớp. Còn ${conCho} HV sẽ chuyển lớp.` : `${p.fullName} kết thúc lớp.`,
    entityType: 'class', entityId: c.id, dedupKey: `ket-thuc-lop:${c.id}:${ad.includes(userId) ? luc : ngay}`, duong: `/hoc-vien/lop/${c.id}` })));
}

/** 43b: quyết định chuyển ĐẾN lớp mà người bấm không huỷ được → báo ngay, trước mọi câu hỏi, nêu đúng người phải nhờ: Head đã chốt lộ trình (còn làm), không thì Head chi nhánh lớp cũ. */
function chanLenhNgoaiQuyen(p: Principal, classId: number): void {
  const sai = (db().prepare(`SELECT l.*, c.code AS lop, c.branch_id AS cn FROM lenh_chuyen_lop l JOIN classes c ON c.id = l.lop_nguon_id WHERE l.lop_dich_id = ? AND l.trang_thai = 'cho' ORDER BY l.id`)
    .all(classId) as any[]).filter((l) => !quyenLenh(p, l));
  if (!sai.length) return;
  const nho = new Set(sai.map((l) => (khoaLenhNguoiKhac(p, l) && conLam(l.nguoi_ra_lenh) ? l.nguoi_ra_lenh as number : headCua(l.cn))));
  const ten = [...nho].map((u) => (u && (db().prepare('SELECT full_name FROM users WHERE id = ?').get(u) as any)?.full_name) || 'Head');
  throw loi(400, '{n} HV hẹn chuyển từ {lop} sang lớp này. Nhờ {ten} huỷ trước.', { n: sai.length, lop: [...new Set(sai.map((l) => l.lop))].join(', '), ten: ten.join(', ') });
}

/**
 * POST /classes/:id/ket-thuc — kết thúc lớp không còn học viên đang học; lớp vào khu Lưu trữ. Quản lý của lớp, Admin chi nhánh (N499 ①) hoặc Quản trị.
 * `p = null`: HỆ THỐNG (LOP-TRONG `dongLopTrong`) — không kiểm quyền, nhật ký người làm "Hệ thống" + `lyDo`.
 */
export function ketThucLop(p: Principal | null, classId: number, o: { lyDo?: string } = {}) {
  if (p && !duocKetThucLop(p, classId)) require_(p, PERMISSIONS.CLASS_EDIT, { classId }, CHI_QL_LOP);
  const c = docLop(classId);
  if (c.status === 'finished') throw badRequest('Lớp đã kết thúc.');
  const t = tinhTrangLop(classId);
  if (p && t.soSapNhan > 0) chanLenhNgoaiQuyen(p, classId);
  /*
   * RKC-4b (PTA 07/11 ①; trước: chặn "Còn n em đang học"): người làm được HỎI một câu nêu số em, rồi Kết thúc học từng em (vào Lưu trữ; lệnh chuyển lớp
   * chờ của em huỷ có dấu → Hoàn tác Kết thúc học trả lại). Lớp thường: em ĐÃ chốt Lộ trình tiếp (có quyết định chờ tới tuần chuyển) KHÔNG đụng — lớp
   * "hẹn kết thúc": các em chuyển đi thì lượt quét kế đóng lớp (`dongLopTrong` nhánh hẹn — không chờ Báo cáo PH / điểm). Hệ thống (`p = null`) giữ chặn.
   */
  let ketThucEm: number[] = [];
  let conCho = 0;
  if (t.soDangHoc > 0) {
    if (!p) throw badRequest(lyDoConEm(c, t.soDangHoc));
    const dangHoc = (db().prepare(`SELECT student_id FROM enrollments WHERE class_id = ? AND status = 'active'`).all(classId) as any[]).map((r) => r.student_id as number);
    ketThucEm = c.is_fast_track ? dangHoc : (emChuaCoLenh([classId]).get(classId) ?? []);
    conCho = dangHoc.length - ketThucEm.length;
    if (conCho) canXacNhan('Còn {n} HV đang học — Kết thúc học {k} HV (vào Lưu trữ); {c} HV đã chốt Lộ trình tiếp giữ nguyên, lớp tự vào Lưu trữ khi các HV chuyển đi. Tiếp tục?', { n: dangHoc.length, k: ketThucEm.length, c: conCho }, 'Kết thúc học các HV');
    else canXacNhan('Còn {n} HV đang học — Kết thúc học {n} HV (vào Lưu trữ) rồi kết thúc lớp?', { n: dangHoc.length }, 'Kết thúc học và kết thúc lớp');
  }
  /* RKC-4a (chủ SP 07/11; trước: "huỷ hoặc đổi lớp đến trước"): người làm được hỏi MỘT câu nêu số quyết định đến, đồng ý = huỷ cùng giao dịch (lý do ghi
     rõ, Khôi phục ở Chuyển lớp). Hệ thống (`p = null`, lớp trống) không hỏi — giữ chặn. */
  if (t.soSapNhan > 0 && !p) throw badRequest(lyDoSapNhan(t.soSapNhan));
  if (t.soSapNhan > 0) canXacNhan('Còn {n} quyết định chuyển ĐẾN lớp này — huỷ các quyết định đó rồi kết thúc lớp?', { n: t.soSapNhan }, 'Huỷ và kết thúc lớp');
  const ngay = demoToday();
  const conn = db();
  tx(() => {
    if (p && t.soSapNhan > 0) {
      const ids = (conn.prepare(`SELECT id FROM lenh_chuyen_lop WHERE lop_dich_id = ? AND trang_thai = 'cho'`).all(classId) as any[]).map((r) => r.id as number);
      const r = huyNhieuLenh(p, ids, `Lớp ${c.code} kết thúc`);
      if (r.failed.length) throw loi(400, '{x} — huỷ quyết định đó ở Chuyển lớp rồi kết thúc lớp.', { x: r.failed[0].message });
    }
    if (ketThucEm.length) gomKetThucHoc(p!.userId, () => { boChuongKetThuc(adminO(c.branch_id)); for (const sid of ketThucEm) doiTrangThai(p!, sid, { status: 'finished', date: ngay, reason: `Lớp ${c.code} kết thúc`, huyLenh: true }); });   // N553: một tin mỗi người cho cả lớp
    if (conCho) {
      writeAudit({ actorUserId: p!.userId, action: 'class.finish_scheduled', entityType: 'class', entityId: classId, entityLabel: c.code,
        after: { ketThucHoc: ketThucEm, conCho } });
      baoKetThucLop(p!, c, ngay, conCho);
      return;
    }
    conn.prepare(`UPDATE classes SET status = 'finished', finished_at = ? WHERE id = ?`).run(ngay, classId);
    rutBaoPhRoiLop({ classIds: [classId] });   // N215: Trao đổi với PH chưa làm của bài lớp này rút
    writeAudit({
      actorUserId: p?.userId ?? null, action: 'class.finished', entityType: 'class', entityId: classId, entityLabel: c.code,
      before: { status: c.status }, after: { status: 'finished', on: ngay, ...(o.lyDo ? { lyDo: o.lyDo } : {}), ...(ketThucEm.length ? { ketThucHoc: ketThucEm } : {}) },
    });
    if (p) baoKetThucLop(p, c, ngay);
  });
  /* `ketThucHoc`: em vừa Kết thúc học cùng lớp — web Hoàn tác (Hoàn tác Kết thúc học hàng loạt + Mở lại lớp). `hen`: lớp chờ các em đã chốt chuyển đi. */
  return { ok: true, ma: c.code, finishedAt: conCho ? null : ngay, ketThucHoc: ketThucEm, hen: conCho > 0, conCho };
}

/**
 * LỚP TỰ VÀO LƯU TRỮ (N229, chủ SP 15/12 khuya — THAY LOP-TRONG 7 ngày của 07/11). Hệ thống Kết thúc lớp (`ketThucLop`, cùng đường QL bấm; "Mở lại lớp" như cũ)
 * khi lớp đang chạy, 0 em đang học, KHÔNG có kế hoạch nhận HV, và:
 *   · FT — điều nào đến trước: trống đủ `NGAY_LOP_TRONG` (14) ngày, HOẶC mọi HV từng học lớp có KQ thi thật / "Không thi" ở (mọi) lộ trình FT trùng thời gian
 *     học lớp (`CO_KET_QUA_THI_SQL` — cùng điều kiện Bước tiếp);
 *   · lớp thường — KHÔNG đóng ngay lúc hết khoá (bỏ `dongLopNeuHet`): hết khoá (`mocKetKhoa`; lớp liên tục KET / PET không có hết khoá, và lớp không tính được hết
 *     khoá — thiếu mốc khai giảng / số tuần — thì thay bằng trống đủ 14 ngày, PTA chốt rà #2949) + không còn ô chờ điểm là việc (`CON_O_SQL` mọi tuần, lượt hiện tại — cùng luật việc Nhập điểm; ô huỷ / vắng không tính, "-" vẫn tính) + đủ Báo cáo PH
 *     (`lopDuBaoCaoPh`, cùng tập đợt với việc GV).
 * "Kế hoạch nhận HV" = em Tạm dừng còn giữ chỗ (ghi danh `paused`) · quyết định chuyển ĐẾN lớp đang chờ · Lộ trình tiếp theo dự kiến về lớp chưa áp dụng · hẹn bắt
 * đầu Lộ trình mới về lớp (`buoc_tiep_hen`; không chọn lớp khác = lớp cũ của em). Lớp chưa từng có em (chờ khai giảng) không tự đóng. "14 ngày" tính từ ngày em
 * cuối rời lớp (`MAX(ended_at)`). Lớp Mở lại trong `NGAY_LOP_TRONG` ngày không tự đóng (mọi loại — mở lại không bị đóng ngay hôm sau).
 * HẸN KẾT THÚC (PTA chốt rà #2949): QL đã bấm Kết thúc lớp khi còn HV chốt chuyển đi (`HEN_SQL`: chưa Mở lại, chưa Huỷ hẹn, không HV nào vào lớp sau hẹn)
 * → quyết định QL thắng: trống là đóng ở lượt quét kế, không chờ hết khoá / Báo cáo PH / điểm (như Kết thúc lớp bằng tay).
 */
export const NGAY_LOP_TRONG = 14;
const LY_DO_LOP_TRONG = `Tự động — lớp trống ${NGAY_LOP_TRONG} ngày`;
const LY_DO_DU_KQ = 'Tự động — HV đã có KQ thi thật';
const LY_DO_THUONG = 'Tự động — hết khoá, đủ Báo cáo PH và điểm';
const LY_DO_HEN = 'Tự động — Head đã hẹn kết thúc, các HV đã chuyển đi';

const LA_FT = `(c.is_fast_track = 1 OR c.programme_code = 'FT')`;
/** Lộ trình FT `cy` của em trùng thời gian ghi danh `e` (bắt đầu chậm nhất ngày rời lớp — ghi danh vào và rời cùng ngày vẫn có lộ trình; kết thúc SAU ngày vào lớp —
 *  lộ trình cũ kết thúc đúng ngày vào lớp không tính). */
const LT_CUA_GHI_DANH = `cy.student_id = e.student_id AND cy.route IS NOT NULL AND substr(cy.started_at, 1, 10) <= COALESCE(substr(e.ended_at, 1, 10), '9999')
  AND COALESCE(substr(cy.ended_at, 1, 10), '9999') > substr(e.started_at, 1, 10)`;
/**
 * Lớp ứng viên (MỘT câu cho mọi lớp; `?1` = hôm nay − 14 ngày; ô chờ điểm mọi tuần, cả tuần chưa tới): chỉ lớp `active` không còn em `active`/`paused` mới tới các câu con.
 * Dựng khi gọi (hằng của module khác — tránh vòng import lúc nạp).
 */
const sqlLopTrong = () => `
  SELECT c.id, c.moc_lap, ${LA_FT} AS ft,
         EXISTS (${HEN_SQL('c.id')}) AS hen,
         substr((SELECT MAX(COALESCE(e.ended_at, e.started_at)) FROM enrollments e WHERE e.class_id = c.id), 1, 10) <= ?1 AS du_ngay,   -- K10-07: so NGÀY với ngày (ended_at có thể là dấu thời gian ISO)
         CASE WHEN ${LA_FT} THEN NOT EXISTS (SELECT 1 FROM enrollments e WHERE e.class_id = c.id
           AND (NOT EXISTS (SELECT 1 FROM learning_cycles cy WHERE ${LT_CUA_GHI_DANH})
             OR EXISTS (SELECT 1 FROM learning_cycles cy WHERE ${LT_CUA_GHI_DANH} AND NOT ${CO_KET_QUA_THI_SQL('cy')}))) END AS du_kq,
         CASE WHEN NOT ${LA_FT} THEN EXISTS (SELECT 1 FROM assessment_attempts a JOIN students s ON s.id = a.student_id
           WHERE a.class_id = c.id AND ${CON_O_SQL.replace('?', "'9999-12-31'")} AND ${LUOT_HIEN_TAI_SQL('a', 's')}) END AS thieu_diem
    FROM classes c
   WHERE c.status = 'active'
     AND EXISTS (SELECT 1 FROM enrollments e WHERE e.class_id = c.id)
     AND NOT EXISTS (SELECT 1 FROM enrollments e WHERE e.class_id = c.id AND e.status IN ('active', 'paused'))
     AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop l WHERE l.lop_dich_id = c.id AND l.trang_thai = 'cho')
     AND NOT EXISTS (SELECT 1 FROM lo_trinh_tiep_theo t WHERE t.lop_du_kien_id = c.id AND t.da_ap_dung_luc IS NULL)
     AND NOT EXISTS (SELECT 1 FROM learning_cycles lc WHERE lc.buoc_tiep = 'lo_trinh_moi' AND lc.buoc_tiep_hen IS NOT NULL
           AND (json_extract(lc.buoc_tiep_json, '$.lopMoiId') = c.id
             OR (json_extract(lc.buoc_tiep_json, '$.lopMoiId') IS NULL AND lc.student_id IN (SELECT e.student_id FROM enrollments e WHERE e.class_id = c.id))))
     AND NOT EXISTS (SELECT 1 FROM audit_logs a WHERE a.entity_type = 'class' AND a.action = 'class.reopened' AND a.entity_id = c.id AND substr(a.created_at, 1, 10) > ?1)
   ORDER BY c.id`;

/** Lớp đủ luật N229 để đóng + lý do (chỉ đọc). Số câu: 1 (ứng viên) + 4 khi có lớp thường hết khoá (tiến độ, Báo cáo PH theo lô). */
function lopCanDong(homNay: string): [number, string][] {
  const rows = db().prepare(sqlLopTrong()).all(addDays(homNay, -NGAY_LOP_TRONG)) as
    { id: number; moc_lap: number | null; ft: number; hen: number; du_ngay: number; du_kq: number; thieu_diem: number }[];
  const thuong = rows.filter((r) => !r.ft && !r.hen && !r.thieu_diem && !khongCoTest(r));   // Đợt 50a: lớp không có Test chỉ kết thúc bằng tay (hoặc đã hẹn)
  const tienDo = thuong.length ? classProgressMany(thuong.map((r) => r.id)) : new Map<number, ClassProgress>();
  /* Hết khoá: lớp liên tục (không có hết khoá) và lớp không tính được hết khoá (thiếu mốc khai giảng / số tuần) → trống đủ 14 ngày (PTA chốt rà #2949). */
  const hetKhoa = (r: (typeof rows)[number]) => {
    const pr = tienDo.get(r.id);
    return laLienTuc(r) || !pr?.startWeekStart || !pr.totalWeeks ? !!r.du_ngay : mocKetKhoa(pr, homNay).hetKhoa;
  };
  const duBc = lopDuBaoCaoPh(thuong.filter(hetKhoa).map((r) => r.id), homNay, tienDo);
  return rows.flatMap((r): [number, string][] => r.hen ? [[r.id, LY_DO_HEN]]
    : r.ft ? (r.du_ngay ? [[r.id, LY_DO_LOP_TRONG]] : r.du_kq ? [[r.id, LY_DO_DU_KQ]] : [])
    : duBc.has(r.id) ? [[r.id, LY_DO_THUONG]] : []);
}
/** Đóng các lớp đủ luật N229; lỗi một lớp không chặn lớp khác. Trả id lớp đã đóng. */
export function dongLopTrong(homNay = demoToday()): number[] {
  const xong: number[] = [];
  for (const [id, lyDo] of lopCanDong(homNay)) {
    try { ketThucLop(null, id, { lyDo }); xong.push(id); } catch (e) { console.error('[lop-trong]', id, e); }
  }
  return xong;
}

/**
 * Lượt quét MỘT lần mỗi ngày nghiệp vụ (mốc `quet:lop-trong`): đã quét hôm nay → 0 câu. Gọi cùng lượt quét lệnh chuyển lớp (`quetLenhDenHan`).
 * B2-13 (TURSO-5): cùng lượt dọn dòng theo dõi của việc đóng > 30 ngày (`donTheoDoiCu`, 1 câu đọc; ghi chỉ khi có dòng) — lỗi chỉ ghi log, không chặn lượt đóng lớp.
 */
export const quetLopTrong = (homNay = demoToday()): boolean => quetMoiNgay('quet:lop-trong', homNay, viecQuetLopTrong(homNay).chay);
export const viecQuetLopTrong = (homNay: string): ViecQuet => ({
  khoa: 'quet:lop-trong', nuotLoi: '[lop-trong] quét', doc: [() => lopCanDong(homNay), () => donTheoDoiCu(homNay), ...docTruocKhung()],
  chay: () => {
    dongLopTrong(homNay);
    try { donTheoDoiCu(homNay); } catch (e) { console.error('[theo-doi] dọn', e); }
    try { dongKhungHetViec(); } catch (e) { console.error('[khung] đóng việc hết', e); }   // LPB-1 (N73 ⑤)
  },
});

/** Tin "Lớp … sắp kết thúc / đã kết thúc" chưa đọc của lớp. */
const TIN_KET_THUC = 'dedup_key >= ? AND dedup_key < ? AND read_at IS NULL';
const khoaTin = (classId: number) => [`ket-thuc-lop:${classId}:`, `ket-thuc-lop:${classId};`];

/** HUỶ HẸN KẾT THÚC LỚP (N602 ③): cùng quyền Kết thúc lớp. Lượt quét không đóng lớp theo hẹn nữa; tin chưa đọc của Admin gỡ. HV đã Kết thúc học lúc hẹn không tự quay lại. */
export function huyHenKetThuc(p: Principal, classId: number) {
  if (!duocKetThucLop(p, classId)) require_(p, PERMISSIONS.CLASS_EDIT, { classId }, CHI_QL_LOP);
  const c = docLop(classId);
  if (c.status === 'finished') throw badRequest('Lớp đã kết thúc.');
  if (!dangHen(classId)) throw badRequest('Lớp không có hẹn kết thúc.');
  const conn = db();
  tx(() => {
    const ghi = new GhiDao(conn), tin = khoaTin(classId);
    ghi.xoa('notifications', TIN_KET_THUC, ...tin);
    conn.prepare(`DELETE FROM notifications WHERE ${TIN_KET_THUC}`).run(...tin);
    writeAudit({ actorUserId: p.userId, action: 'class.finish_cancelled', entityType: 'class', entityId: classId, entityLabel: c.code });
    luuGhiDao(conn, { loai: 'huy_hen_ket_thuc', bang: 'classes', id: classId, nguoi: p.userId, ghi });
  });
  return { ok: true, ma: c.code };
}

/** Hoàn tác Huỷ hẹn: hẹn và tin về như trước. Lớp đã đổi sau lúc huỷ (kết thúc, hẹn lại, HV mới vào) thì từ chối. */
export function hoanTacHuyHen(p: Principal, classId: number) {
  if (!duocKetThucLop(p, classId)) require_(p, PERMISSIONS.CLASS_EDIT, { classId }, CHI_QL_LOP);
  const c = docLop(classId), conn = db();
  tx(() => {
    const g = timGhiDao(conn, 'huy_hen_ket_thuc', 'classes', classId);
    if (!g) throw conflict('Thao tác này đã được hoàn tác.');
    if (Date.parse(nowIso()) - Date.parse(g.luc) > HOAN_TAC_PHUT * 60_000) throw conflict('Không hoàn tác được nữa.');
    const cuoi = conn.prepare(`SELECT action FROM audit_logs WHERE entity_type = 'class' AND entity_id = ? AND action IN ('class.finish_scheduled', 'class.finish_cancelled', 'class.finished', 'class.reopened') ORDER BY id DESC LIMIT 1`).get(classId) as { action: string } | undefined;
    if (c.status === 'finished' || cuoi?.action !== 'class.finish_cancelled'
      || conn.prepare('SELECT 1 FROM enrollments WHERE class_id = ? AND substr(started_at, 1, 10) > substr(?, 1, 10)').get(classId, g.luc)) throw loi(409, DA_DOI_SAU);
    daoLai(conn, g, p.userId);
    writeAudit({ actorUserId: p.userId, action: 'class.finish_scheduled', entityType: 'class', entityId: classId, entityLabel: c.code, after: { conCho: tinhTrangLop(classId).soDangHoc, hoanTac: true } });
  });
  return { ok: true, ma: c.code };
}

/**
 * MỞ LẠI LỚP ĐÃ KẾT THÚC (PR-LUI-b, chủ sản phẩm 06/10) — ngược của `ketThucLop`. Quản lý của lớp (`class.edit`), Admin chi nhánh (N499 ①) hoặc Quản trị. Học viên đã kết thúc học KHÔNG tự
 * quay lại (mỗi học viên Học lại riêng). Gọi được từ giao dịch khác (`hocLai` mở lớp cùng lúc — `tx` lồng = savepoint).
 * N229: lớp mở lại không bị lượt quét ngày (`dongLopTrong`) đóng lại trong `NGAY_LOP_TRONG` ngày; Học lại một học viên vào lớp (ghi danh `active`) thì lớp ở lại.
 */
export function moLaiLop(p: Principal, classId: number, o: { lyDo?: unknown; /** OV-8b: lớp tự đóng vì việc đang được hoàn tác — nơi gọi đã kiểm quyền việc đó. */ heQua?: true;
  /** RKC-4b: thao tác vòng đời bấm ở lớp đã kết thúc ("thêm học viên", "phân công"…) — hỏi "Mở lại lớp để …?" rồi mở. */
  deViec?: unknown } = {}) {
  if (!o.heQua && !duocKetThucLop(p, classId)) require_(p, PERMISSIONS.CLASS_EDIT, { classId }, CHI_QL_LOP);
  const c = docLop(classId);
  if (c.status !== 'finished') throw badRequest('Lớp chưa kết thúc.');
  const deViec = typeof o.deViec === 'string' ? o.deViec.trim().slice(0, 60) : '';
  if (deViec) canXacNhan('Lớp đã kết thúc — Mở lại lớp để {viec}?', { viec: deViec }, 'Mở lại lớp');
  const lyDo = chuTuDo(o.lyDo, 'Lý do', 2000);
  const conn = db();
  tx(() => {
    conn.prepare(`UPDATE classes SET status = 'active', finished_at = NULL WHERE id = ? AND status = 'finished'`).run(classId);
    conn.prepare(`DELETE FROM notifications WHERE ${TIN_KET_THUC}`).run(...khoaTin(classId));
    hoiBaoPhRoiLop([classId]);   // N215 (rà PTA #2897): Trao đổi với PH rút vì lớp kết thúc hồi khi em còn ghi danh
    writeAudit({
      actorUserId: p.userId, action: 'class.reopened', entityType: 'class', entityId: classId, entityLabel: c.code,
      before: { status: 'finished', finishedAt: c.finished_at }, after: { status: 'active', lyDo },
    });
  });
  return { ok: true, ma: c.code, finishedAt: c.finished_at as string | null };
}
