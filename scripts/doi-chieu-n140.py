"""N140 / A3 (spec docs/superpowers/specs/2026-12-06-ra-soat/A-trach-nhiem-case.md mục 7): đối chiếu Case / PA khi chuyển lớp, đổi GV, đổi chương trình.

  python -I scripts/doi-chieu-n140.py <db.sqlite>

CHỈ ĐỌC (mode=ro). Nhóm 1 (A) = Case lệnh `npm run mo-lai-case-n140` sẽ mở lại; nhóm 2 (B) = cần kiểm; D = nợ cũ sang GV mới; I = 3 PA N157.
"""
import sqlite3, sys
sys.stdout.reconfigure(encoding='utf-8')
c = sqlite3.connect(f"file:{sys.argv[1]}?mode=ro", uri=True)
q = lambda s, *a: c.execute(s, a).fetchall()
LY_DO = "('moved_to_ft','moved_to_normal','ket_thuc_lo_trinh')"

print("Nhật ký mới nhất:", q("SELECT MAX(created_at) FROM audit_logs")[0][0])
print("Case theo trạng thái:", q("SELECT status, COUNT(*) FROM sos_cases GROUP BY status"))
print("Máy đóng theo lý do:", q("SELECT system_close_reason, COUNT(*) FROM sos_cases WHERE system_close_reason IS NOT NULL GROUP BY 1"))
print("PA huỷ theo closed_reason:", q("SELECT closed_reason, COUNT(*) FROM case_interventions WHERE status='cancelled' GROUP BY 1"))
print("PA máy huỷ còn kỳ quá hạn chưa ghi lúc đóng (theo lý do Case):", q("""
 SELECT sc.system_close_reason, COUNT(*) FROM case_interventions iv JOIN sos_cases sc ON sc.id=iv.case_id
 WHERE iv.status='cancelled' AND iv.closed_reason IN ('system_closed','ket_thuc_lo_trinh','khong_con_hoc_mon')
   AND iv.action_due IS NOT NULL AND substr(iv.action_due,1,10) < substr(sc.closed_at,1,10) GROUP BY 1"""))

print("\nA. Nhóm 1 — Case máy đóng đổi chương trình / lộ trình, PA huỷ còn kỳ quá hạn chưa ghi (case, lý do, ngày đóng, chủ, số PA, hạn sớm nhất):")
for r in q(f"""SELECT sc.id, sc.system_close_reason, substr(sc.closed_at,1,10), sc.owner_user_id, COUNT(*), MIN(substr(iv.action_due,1,10)), sc.status
 FROM case_interventions iv JOIN sos_cases sc ON sc.id=iv.case_id
 WHERE iv.status='cancelled' AND iv.closed_reason='system_closed' AND sc.system_close_reason IN {LY_DO}
 AND iv.action_due IS NOT NULL AND substr(iv.action_due,1,10) < substr(sc.closed_at,1,10) GROUP BY sc.id"""): print("  ", r)
print("   Đã mở lại bằng lệnh (nhật ký case.mo_lai_n140):", q("SELECT entity_id FROM audit_logs WHERE action='case.mo_lai_n140' ORDER BY entity_id"))

print("\nB. Nhóm 2 (cần kiểm) — Case máy đóng còn bước Case quá hạn lúc đóng:", q(f"""SELECT sc.system_close_reason, COUNT(*) FROM sos_cases sc
 WHERE sc.system_close_reason IN {LY_DO}
 AND ((sc.han_xac_nhan IS NOT NULL AND substr(sc.han_xac_nhan,1,10) < substr(sc.closed_at,1,10)) OR (sc.han_them_pa IS NOT NULL AND substr(sc.han_them_pa,1,10) < substr(sc.closed_at,1,10))) GROUP BY 1"""))
print("B2. Case máy đóng theo tháng:", q("SELECT substr(closed_at,1,7), system_close_reason, COUNT(*) FROM sos_cases WHERE system_close_reason IN ('moved_to_ft','ket_thuc_lo_trinh') GROUP BY 1,2"))

print("\nC. viec_han_lan: loại", q("SELECT CASE WHEN loai LIKE 'chuyen_lop:%' OR loai LIKE 'cho_%' THEN loai ELSE 'khác' END, COUNT(*) FROM viec_han_lan GROUP BY 1"))
print("C2. chuyen_lop:* quá hạn lúc chuyển (loại, tổng, quá hạn, không người cũ):", q("SELECT loai, COUNT(*), SUM(han_cu < ngay), SUM(nguoi_cu IS NULL) FROM viec_han_lan WHERE loai LIKE 'chuyen_lop:%' GROUP BY 1"))
print("D. Đổi chủ 'bàn giao khi chuyển lớp' (dòng, Case):", q("SELECT COUNT(*), COUNT(DISTINCT case_id) FROM sos_case_history WHERE new_value='bàn giao khi chuyển lớp'"))
print("D2. … lúc đổi PA còn kỳ quá hạn chưa ghi (ước lượng, PA còn chạy):", q("""SELECT COUNT(DISTINCT h.case_id) FROM sos_case_history h JOIN case_interventions iv ON iv.case_id=h.case_id AND iv.status='started'
 WHERE h.new_value='bàn giao khi chuyển lớp' AND NOT EXISTS (SELECT 1 FROM case_followups f WHERE f.intervention_id=iv.id AND f.observed_on <= substr(h.created_at,1,10) AND f.cycle_due >= substr(h.created_at,1,10))
 AND EXISTS (SELECT 1 FROM viec_han_lan v WHERE v.loai='chuyen_lop:action_due' AND v.viec_id=iv.id AND v.han_cu < v.ngay)"""))

print("\nE. Case mở, chủ không dạy lớp đang học (case, chủ, lớp, có lịch sử đổi chủ, PA chạy, đang giữ):")
for r in q("""SELECT sc.id, sc.owner_user_id, cur.class_id, EXISTS(SELECT 1 FROM sos_case_history h WHERE h.case_id=sc.id AND h.field IN ('owner','owner_user_id')),
 (SELECT COUNT(*) FROM case_interventions iv WHERE iv.case_id=sc.id AND iv.status='started'),
 EXISTS(SELECT 1 FROM viec_han_lan v WHERE v.viec_id=sc.id AND v.loai IN ('cho_chuyen','cho_khep','cho_nhan'))
 FROM sos_cases sc JOIN enrollments cur ON cur.student_id=sc.student_id AND cur.status='active'
 WHERE sc.status!='done' AND sc.owner_user_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM teacher_assignments t WHERE t.class_id=cur.class_id AND t.status='active' AND t.user_id=sc.owner_user_id)"""): print("  ", r)
print("F. Case mở chủ đã nghỉ:", q("""SELECT COUNT(*) FROM sos_cases sc WHERE sc.status!='done' AND sc.owner_user_id IS NOT NULL AND NOT EXISTS
 (SELECT 1 FROM users u JOIN user_roles ur ON ur.user_id=u.id WHERE u.id=sc.owner_user_id AND u.status='active' AND u.deleted_at IS NULL AND ur.status='active')"""),
 "· không chủ:", q("SELECT COUNT(*) FROM sos_cases WHERE status!='done' AND owner_user_id IS NULL"))
print("G. Trùng dedup_key:", q("SELECT COUNT(*) FROM (SELECT dedup_key FROM sos_cases WHERE dedup_key IS NOT NULL GROUP BY 1 HAVING COUNT(*)>1)"),
 "· cùng em + kỹ năng >1 Case mở:", q("SELECT COUNT(*) FROM (SELECT student_id, category FROM sos_cases WHERE status!='done' GROUP BY 1,2 HAVING COUNT(*)>1)"))
print("H. PA đang chạy, người thực hiện ≠ chủ Case:", q("""SELECT COUNT(*) FROM case_interventions iv JOIN sos_cases sc ON sc.id=iv.case_id WHERE iv.status IN ('planned','started') AND sc.status!='done' AND iv.performer_user_id IS NOT NULL AND iv.performer_user_id != sc.owner_user_id"""),
 "· kết quả do người khác ghi:", q("SELECT COUNT(*) FROM case_followups WHERE phu_trach_user_id IS NOT NULL AND observer_user_id != phu_trach_user_id"))

print("\nI. N157 — PA GV bị Xác nhận PA quy chế khép 'Được thay thế' (PA, Case, trạng thái, hạn):")
for r in q("""SELECT iv.id, iv.case_id, iv.status, iv.closed_reason, substr(iv.action_due,1,10) FROM audit_logs a, json_each(a.after_json, '$.paGvThay') j
 JOIN case_interventions iv ON iv.id = json_extract(j.value, '$.id') WHERE lower(a.action)='case.preset.confirm' AND a.after_json LIKE '%paGvThay%' ORDER BY iv.id"""): print("  ", r)
print("   Đã mở lại (nhật ký case.intervention.mo_lai_n157):", q("SELECT entity_id FROM audit_logs WHERE action='case.intervention.mo_lai_n157' ORDER BY entity_id"))
