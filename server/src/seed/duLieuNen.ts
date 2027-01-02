/**
 * DỮ LIỆU NỀN DÙNG CHUNG — quyền, vai trò (kể cả vai `retired`), lộ trình, chương trình học + kỹ năng + mốc.
 * Bộ demo (`seed.ts`) và bản chính (`ops/initBanChinh.ts`, PR-Z2) cùng gọi hàm này, nên hai bên không bao giờ lệch nhau.
 * KHÔNG tạo chi nhánh, người dùng, lớp, học viên hay cấu hình demo nào (chỉ ba dòng dấu ở `demo_config` — ngưỡng, khoá backfill, DB mới — xem cuối hàm).
 * Mã bên dưới chuyển NGUYÊN VĂN từ `runSeed()`.
 */
import { PERMISSION_LABEL, PROGRAMME_TEMPLATES } from '../../../shared/domain/index.ts';
import { seedRoutes } from '../platform/sysconfig.ts';
import { dienCauHinh } from '../migrate/prOv6b1.ts';
import { chenPetKet } from '../migrate/prOv6b2.ts';
import { KHOA_MOC_BC_PH_VIEC_GV, KHOA_BO_BC_PH_CU } from '../migrate/prBcPhViecGv.ts';
import { KHOA_N206_Q2, KHOA_N206_Q6, KHOA_N219_CHU_LUOT_CU } from '../migrate/prN206.ts';
import { KHOA_PR_N246 } from '../migrate/prN246.ts';
import { KHOA_PR_B504 } from '../migrate/prB504.ts';
import { KHOA_PR_N258 } from '../migrate/prN258.ts';
import { KHOA_PR_N271 } from '../migrate/prN271.ts';
import { KHOA_PR_N273_TUYEN } from '../migrate/prN273Tuyen.ts';
import { KHOA_BAOPH0 } from '../migrate/prBaoPh0.ts';
import { KHOA_PR_VAN_HANH, dienNhomKhoiDau } from '../migrate/prVanHanh.ts';
import { KHOA_HAN_BPXL, KHOA_HAN_DOT35, KHOA_HAN_DOT90, KHOA_HAN_MEETING, KHOA_N91, KHOA_QUA_HAN_CHUNG, KHOA_TRA_LAI_MOC, KHOA_YT3 } from '../../../shared/domain/index.ts';
import { KHOA_CHU_CASE_LOP_MOI } from '../migrate/prChuCaseLopMoi.ts';
import { KHOA_N219_HAN_HOC_TIEP } from '../migrate/prN219HocTiep.ts';
import { KHOA_N134 } from '../migrate/prN134.ts';
import { KHOA_DOT62G } from '../migrate/dot62g.ts';
import { KHOA_N182 } from '../migrate/prN182.ts';
import { KHOA_N315 } from '../migrate/prN315.ts';
import { KHOA_DOT62F } from '../migrate/prDot62f.ts';
import { KHOA_N317 } from '../migrate/prN317.ts';
import { KHOA_THAY_MT } from '../migrate/prDot11Case.ts';
import { KHOA_N182B } from '../migrate/prN182b.ts';
import { KHOA_MOC_N199 } from '../fasttrack/loTrinhDong.ts';
import { KHOA_N166 } from '../migrate/prN166.ts';
import { KHOA_N170 } from '../migrate/prN170.ts';
import { KHOA_TB2, KHOA_TB3 } from '../migrate/prChuongTinBo.ts';
import { ngayTheoGioVN } from '../../../shared/domain/index.ts';
import { RETIRED_ROLES, ROLES, ROLE_PERMISSIONS } from './data.ts';

export function napDuLieuNen(conn: any, now: string): { roleId: Map<string, number>; permId: Map<string, number> } {
  // ---------------------------------------------------------------- vai trò & quyền
  const permId = new Map<string, number>();
  for (const [key, label] of Object.entries(PERMISSION_LABEL)) {
    const info = conn.prepare('INSERT INTO permissions (key, name_vi) VALUES (?,?)').run(key, label);
    permId.set(key, Number(info.lastInsertRowid));
  }
  const roleId = new Map<string, number>();
  for (const r of ROLES) {
    const info = conn.prepare("INSERT INTO roles (key, name_vi, status) VALUES (?,?,'active')")
      .run(r.key, r.name);
    roleId.set(r.key, Number(info.lastInsertRowid));
    for (const p of ROLE_PERMISSIONS[r.key]) {
      conn.prepare('INSERT INTO role_permissions (role_id, permission_id) VALUES (?,?)')
        .run(Number(info.lastInsertRowid), permId.get(p)!);
    }
  }
  /*
   * VAI TRÒ ĐÃ BỎ vẫn có dòng trong bảng, ở trạng thái `retired` và KHÔNG kèm quyền nào.
   *
   * Bộ demo cần nó để chứng minh đúng một điều: một database đã chạy thật, có người từng
   * mang vai đó, thì sau khi bỏ vai vẫn đọc được lịch sử. Không tài khoản demo nào được
   * giao vai này.
   */
  for (const r of RETIRED_ROLES) {
    const info = conn.prepare("INSERT INTO roles (key, name_vi, status) VALUES (?,?,'retired')")
      .run(r.key, r.name);
    roleId.set(r.key, Number(info.lastInsertRowid));
  }

  /*
   * LỘ TRÌNH nay là DỮ LIỆU (mục 7.3) — nạp lần đầu từ danh sách viết cứng, sau đó Quản trị
   * hệ thống thêm sửa trong màn quản trị mà không phải đụng vào mã nguồn.
   */
  seedRoutes(conn);

  // ---------------------------------------------------------------- chương trình học
  for (const t of Object.values(PROGRAMME_TEMPLATES)) {
    conn.prepare('INSERT INTO programmes (code, name, weeks, scoring_mode, status, created_at) VALUES (?,?,?,?,?,?)')
      .run(t.code, t.name, t.weeks, t.scoringMode, 'active', now);
    t.skills.forEach((skill, i) => {
      conn.prepare('INSERT INTO programme_skills (programme_code, skill, seq) VALUES (?,?,?)').run(t.code, skill, i);
    });
    for (const cp of t.checkpoints) {
      conn.prepare('INSERT INTO programme_checkpoints (programme_code, kind, study_week) VALUES (?,?,?)')
        .run(t.code, cp.kind, cp.studyWeek);
    }
  }
  dienCauHinh(conn);   // OV-6b1: tuần MT lộ trình + ngưỡng đạt — cùng luật với migrate
  chenPetKet(conn);    // OV-6b2: PET, KET — cùng hàm với migrate
  /*
   * DẤU NGƯỠNG ĐẠT LỚP NORMAL (PR-Z2c-b). Ngưỡng thật là hằng RATIO_PASS_THRESHOLD trong mã; dòng này chỉ là dấu cho bước
   * migrate `migrateNormalPassThreshold` biết database đã ở luật 70%. Thiếu dấu thì lần migrate đầu trên một database MỚI
   * (bản chính vừa khởi tạo) ghi audit "đổi luật 60% → 70%" — sai sự thật: database đó chưa từng có luật 60%.
   */
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run('normal_pass_threshold', '0.7', now);
  /* DB mới chưa từng có em thôi học kiểu cũ — khoá trước để migrate không lưu trữ lại em QL đã Bỏ lưu trữ (DEP-1, `migrateXoaDuLieu`). */
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run('xoa_du_lieu_backfill_at', now, now);
  /* PR-QU: DB mới đã cấp `case.close` cho Giáo viên theo `ROLE_PERMISSIONS` — khoá trước để migrate không cấp lại ô Quản trị đã gỡ. */
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run('pr_qu_case_close_gv_at', now, now);
  /* OV-13p: DB mới đã cấp `class.create` + `student.add` theo `ROLE_PERMISSIONS` — khoá trước như PR-QU. */
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run('pr_ov13p_tvv_cx_tao_lop_at', now, now);
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run('pr_ov13q_han_sau_thi_at', now, now);   // OV-13q: hạn sau thi theo luật mới từ đầu
  /* PR-CT2: DB mới không có Kết quả Tutor kỳ vọng kiểu cũ — khoá trước để migrate không điền Số buổi tuần này cho dòng mới. */
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run('pr_ct2_dien_buoi', now, now);
  /* PR-OV13a (d): DB mới không có Case "Chờ chốt SOS" kiểu cũ — khoá trước để migrate không chạy `prOv1c` (chỉ chạy một lần trên DB cũ). */
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run('pr_ov1c_da_chay', now, now);
  /* SOS-TAM-PA: DB mới chốt SOS theo luật PA GV ↔ PA quy chế từ đầu — khoá trước, migrate `prSosTamPa` chỉ chạy một lần trên DB cũ. */
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run('pr_sos_tam_pa_da_chay', now, now);
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run('lich_su_thay_doi_tu', now, now);
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run('pr_n169_w_tron_xuong_tu', '', now);   // N169: DB mới không lượt W cũ (`KHOA_N169`)   // OV-15g: DB mới = lịch sử ghi từ lúc khởi tạo (`MOC_LICH_SU`)
  /* SUA-NO-RA: DB mới không có Case cũ trống chủ — khoá trước để migrate không chạy bước gán chủ `prCvLoi` (chỉ một lần trên DB cũ). */
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run('pr_cv_loi_gan_chu_case_at', now, now);
  /* MON-CT-1311 · KET-PET-4KN: DB mới đã có PET / KET L · S · R · W — khoá trước, hai migrate đổi môn chỉ chạy một lần trên DB cũ. */
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run('pr_mon_ct_1311_at', now, now);
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run('pr_ket_pet_4kn_at', now, now);
  /* N52 (chủ SP 18/11): vai CX dựng từ ROLE_PERMISSIONS đã đủ quyền mới — đánh dấu để `migratePrCxN52` không chạy trên DB mới. */
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run('pr_cx_n52_quyen_at', now, now);
  /* SUA-2211-B: vai TVV dựng từ ROLE_PERMISSIONS đã không có `analysis.view` — `migratePrTvvPt` không chạy trên DB mới. */
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run('pr_tvv_bo_phan_tich_at', now, now);
  /* SUA-2211-B2: TVV dựng từ ROLE_PERMISSIONS đã có `test.view` — `migratePrTvvTest` không chạy trên DB mới. */
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run('pr_tvv_xem_test_at', now, now);
  /* HOTFIX-3: như trên cho `prOv1b` (dọn "-" cũ) — khoá trước, migrate chỉ ghi khoá trên DB cũ. */
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run('pr_ov1b_da_chay', now, now);
  /* PR-MT-VANG-RESET (N38 L5): DB mới đã theo luật chọn tuần = lần vắng 0 — khoá trước, migrate chỉ đặt lại một lần trên DB cũ. */
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run('pr_mt_vang_reset_da_chay', now, now);
  /* NGHI-HOC-LUU-TRU: DB mới — Kết thúc học đã luôn vào Lưu trữ; khoá trước, migrate chỉ lưu trữ một lần trên DB cũ. */
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run('pr_nghi_hoc_luu_tru_da_chay', now, now);
  /* RESET-HAN-CASE: DB mới không có việc Case quá hạn kiểu cũ — khoá trước, migrate chỉ đặt lại hạn một lần trên DB cũ. */
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run('pr_reset_han_case_da_chay', '', now);   // giá trị = ngày reset; rỗng = không có lần ghi trễ cũ nào bị loại
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run('pr_pa_trung_0711_da_chay', now, now);   // PA-TRUNG: DB mới không có PA trùng cũ
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run('pr_w_lech_da_chay', now, now);   // W-LECH: DB mới đã theo luật "-" một W = cả buổi
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run('pr_k316_da_chay', now, now);   // K3-16: DB mới không có PA cũ chạy cạnh PA mới
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run('pr_don_nguoi_cham_s_da_chay', now, now);   // DON-NGUOI-CHAM-S: DB mới đã theo luật 2.4 (#1545)
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run('pr_tinh_lui_phan_cong_da_chay', now, now);
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run('pr_ve_lop_luc_thi_da_chay', now, now);   // VE-LOP-LUC-THI: DB mới — chuyển lớp đã giữ lượt ở lớp lúc thi (#2175)
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run('pr_luu_tru_dong_da_chay', now, now);   // LUU-TRU-DONG: DB mới — vào Lưu trữ đã đóng việc từ đầu
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run('pr_ky_vong_tu_dat_da_chay', now, now);
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run('pr_vai_moi_chot_meeting_da_chay', now, now);   // QUYỀN-DÒNG (N74): DB mới — phần Meeting chốt người lúc sinh, không chốt bù   // KY-VONG-MT0: DB mới không có "Không đạt" cũ khi MT0 đạt   // TINH-LUI-PC: DB mới — phân công khai đúng ngày từ đầu, không tính lùi
  /* LG-3: mốc bật việc GV "Viết Báo cáo PH" = ngày dựng DB (giờ VN); seed ghi đè = ngày demo. */
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_MOC_BC_PH_VIEC_GV, ngayTheoGioVN(now) ?? now, now);
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_BO_BC_PH_CU, now, now);   // N124: DB mới không có việc Báo cáo PH cũ
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_N206_Q2, now, now);   // N206 Q2: DB mới không có Kết quả meeting sinh sớm
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_BAOPH0, now, now);   // rà #2914 (1): DB mới đã đúng — việc TVV chờ Báo cáo PH do lượt đêm sinh khi tới điểm thả, không do migrate một lần
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_N206_Q6, now, now);   // N206 Q6: DB mới không có Case thiếu mô tả cũ
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_N219_CHU_LUOT_CU, now, now);   // N219 A5: DB mới đã theo luật A2
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_PR_N246, now, now);   // N246: DB mới — vi phạm ghi theo luật mới từ đầu
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_PR_B504, now, now);   // B5-04: DB mới dùng Mốc SOS gốc — SOS3 đã có Trao đổi với PH
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_PR_N258, now, now);   // N258: DB mới không có dòng theo dõi máy thêm ở tuyến SOS
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_PR_N271, now, now);   // N271 d: DB mới — Case tạm đã theo GV lớp đang học từ đầu
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_PR_N273_TUYEN, now, now);   // N273 Q9: DB mới — việc con sinh cùng lúc từ đầu
  /* VH-1 (N59): 4 nhóm Vận hành khởi đầu + khoá — migrate `prVanHanh` chỉ chuyển group_key / người theo dõi cũ một lần trên DB cũ. */
  dienNhomKhoiDau(conn);
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_PR_VAN_HANH, now, now);
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_N91, now, now);   // N91: DB mới — việc chờ đã theo luật hạn 5 ngày từ đầu
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_TRA_LAI_MOC, now, now);   // Tuyến quá hạn: DB mới — không trả lại cũ để dời hạn
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_QUA_HAN_CHUNG, '', now);
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_YT3, '', now);   // YT-3: DB mới — mọi việc Phối hợp xong mang khoá việc con   // PR-B: DB mới — không việc cũ để dời hạn ('' = không mốc lên bản)
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_HAN_MEETING, '', now);   // PR-63: DB mới — mọi phần Meeting theo hạn Case & SOS
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_HAN_BPXL, '', now);   // N430: DB mới — mọi Xếp lịch họp hạn Chủ nhật tuần giao
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_HAN_DOT35, '', now);   // N479: DB mới — mọi việc theo hạn mới
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_HAN_DOT90, '', now);   // N625: DB mới — mọi việc Chọn bước SOS hạn 2 ngày
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_CHU_CASE_LOP_MOI, '', now);   // rà soát 03/12 (N83): DB mới — chủ Case theo luật mới từ đầu, không đổi chủ một lần
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_N134, '', now);   // N134: DB mới — lượt chốt SOS theo luật đủ điểm từ đầu
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_DOT62G, '', now);   // N541: DB mới — hết chốt thì rút việc SOS từ đầu
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_N182, '', now);   // N182: DB mới — không sinh Case trên lộ trình đã đóng từ đầu
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_N315, '', now);   // N315: DB mới — chuyển lớp đã theo lớp mới từ đầu
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_DOT62F, '', now);   // N540: DB mới — rời lớp thường đã theo luật mới từ đầu
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_N317, '', now);   // N317 ④: DB mới — lộ trình FT đóng đã đóng Phối hợp từ đầu
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_THAY_MT, '', now);   // N331: DB mới — MT mới chốt là đóng việc MT cũ từ đầu
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_N182B, '', now);   // N182 mở rộng: DB mới — lộ trình đóng từ đầu đã tự huỷ MT
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_MOC_N199, '', now);   // N199: DB mới — "chờ điểm" áp từ đầu
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_N166, '', now);   // N166: DB mới — không việc Phối hợp cũ để xoá
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_N170, '', now);   // N170: DB mới — không bước Chọn phối hợp
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_TB2, '', now);   // PR-TB2: DB mới — không bước ngày chuyển
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_TB3, '', now);   // PR-TB3: DB mới — không có tin cũ để đánh dấu
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_N219_HAN_HOC_TIEP, '', now);   // N219 A4: DB mới — Học tiếp đặt hạn Case / PA từ ngày chọn từ đầu
  /* DẤU DB MỚI (DEP-2): database dựng bằng mã hiện hành (init / seed) không có dữ liệu kiểu cũ — các bước CHUYỂN DỮ LIỆU CŨ của migrate bỏ qua. */
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run('khoi_tao_moi_at', now, now);
  return { roleId, permId };
}
