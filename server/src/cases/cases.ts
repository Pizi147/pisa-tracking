import { tuanKnSql } from '../fasttrack/mt0.ts';
import { gioVnHm, ngayNgan } from '../../../shared/domain/display.ts';   // N268 ⑤
import { DS_JSON, db, docGoi, docKhiMo, docNhoTheoId, docTruoc, docTruocGhi, ghiGop, guiHetGhi, laTrungKhoa, theoKhoaGui, theoLo, tx } from '../db.ts';
import { capNhatMoTaLuc } from '../migrate/prNgayXong0711.ts';
import { boTroCuaCase, quyenBoTro, type BoTroDto } from './boTro.ts';
import { HV_CUA_CASE, MINI_TEST_CHO_SQL, khongLamMiniTestTrongTx, ghiMiniTestTrongTx, hoanThanhCaseMiniTestDaDat, kiemMiniTest, laNguoiGiuMiniTestCuaPa, quyenGhiMiniTest } from '../normal/cuoiKhoa.ts';
import { TIN_HIEU_CASE_DA_XOA } from './signals.ts';
import { O_TRONG, BO_MT_THEM_SQL, TUAN_MT_KE_SQL, mucPaCua, maNhomHopLe, cauHinh, mondayOfDate,
  DISPOSITIONS, INTERVENTION_KINDS, SYSTEM_KINDS, INTERVENTION_KIND_LABEL, INTERVENTION_STATUSES, tenPaViecTiep,
  INTERVENTION_STATUS_LABEL, shortDate,
  FOLLOWUP_OUTCOMES, CASE_DECISIONS, CASE_OUTCOMES, ENTRY_SKILLS,
  ISSUE_ROLES, PERMISSIONS, URGENCY_LEVELS, DEFAULT_URGENCY,
  isNoPlanCase,
  issuesForTopic,
  CASE_CATEGORY_SHORT, CASE_CATEGORIES, FOLLOWUP_OUTCOME_LABEL, ratioResult,
  caseCategoriesFor, chuanKhoaGui, componentsAreCounts, componentsFor,
  CASE_OUTCOME_LABEL, SYSTEM_CLOSE_REASON_LABEL, caseCategoryLabel, caseDedupKey, caseHeadline, caseTitle, categoryOf,
  type SystemCloseReason,
  NEXT_STEP_LABEL, isProposalKind, outcomeLabelFor,
  RESCHEDULE_TARGETS, RESCHEDULE_TARGET_LABEL, RESULT_MODES, RESULT_MODE_LABEL,
  canEndWithOutcome, hanThemPa, stepsForMode, hanKe, hanKyGhiKetQua, LY_DO_KET_THUC_PA_TOI_THIEU,
  hanDuyetNgay, hanTheoNgay, CO_KY_NANG_HANG_MUC_SQL, laMonRieng,
  type NextStep, type RescheduleTarget,
  issueBranchOf, issueLabel, caseTopicLabel, urgencyFromSos, docNhomNguyenNhan, TRAN_CHU, vuotTran,
  SIGNAL_WITHDRAW_SCORE_FIXED, caseTopicsFor, ghepPa, kiemGhiRoKhac, kiemTenPa, laKhac, tenKhac, chanHoanThanh, laLanGhiCuoi, mocChuPa, programmeOf, quyetDinhChoPa, trangThaiCaseV4, viecTiepCuaCase, tenCaseSos, tenCaseThuong, nhanDot, tenMon, tenMonNgan, moiNhatTruoc,
  type CaseOutcome, type FollowUpOutcome, type InterventionKind,
} from '../../../shared/domain/index.ts';
import { HttpError, addDays, badRequest, canXacNhan, conflict, loi, chuTuDo, forbidden, isIsoDate, notFound, nowIso } from '../util.ts';
import { boLopCu, boVaiBpxl, can, isCoreTeacherOf, khongQuyenTam, lopDayDu, moXemCaCn, napTruocPhamVi, require_, scopeFor, vaiPhVoiEm, type Principal } from '../permissions.ts';
import { demoToday, nowNghiepVu } from '../demoConfig.ts';
import { coNho, daXacNhan, datNho, nho, nhoTheoBang, nhoTheoId, trongBoNho } from '../platform/nguCanhRequest.ts';
import { addJourney, ghiHanhTrinh, ghiNhatKy, notify, quanLyCuaChiNhanh, writeAudit } from '../platform/audit.ts';
import { currentCycle, cyclesOf } from '../fasttrack/cycles.ts';
import { expectationFor } from '../fasttrack/scoring.ts';
import { bangHienHanh } from '../platform/bangQuyDoi.ts';
import { CASE_SAU_THI_SQL, dongHocVien, khoangTamDung } from '../students/tamDung.ts';
import { activeClassOf, lopCuoiCuaLoTrinh } from '../yThuc/access.ts';
import { isRatioCycle, nguongDatLop, programmeByCode, programmeCodeOfCycle, tenBaiLop, tenBaiTu } from '../normal/regular.ts';
import { type DongDiem, type EntrySkill, type ODiem, bandTieuChi, bandTuSoCau, kieuDiemCua, loiDiem, oDiemTrong, oDiemTu, tieuChiCua, KIND_CHON_BUOC, TRAN_CHU_DAI, duLyDoBuoc, locLienHe, ngayTheoGioVN } from '../../../shared/domain/index.ts';   // R1-L6: khoá chống trùng theo ngày VN
import { chotTruocDoiNguoi } from '../phanTich/viecDaXong.ts';
import { COT_THIEU_GV_MON, KHONG_CHU_SQL, TEN_CHU_SQL, chuCaseTheoKyNang, doiChuCua, suggestCaseOwner } from './owner.ts';
import { caseKhacChuongTrinh, chuongTrinhCuaLop } from './sos.ts';
import { duLieuChonPa, keoMoc } from './chonPa.ts';
import { duLieuDoiPa, ghiDoiPa, kiemTruocDoiPa, rutDoiPa, type VaoDoiPa } from './doiPa.ts';
import { CASE_THAT, HAN_KQ_NGOAI_TAM, HET_PA_SQL, laCaseSos, LY_DO_DU_PA, LY_DO_KHI_MO_LAI, TOI_DA_PA_CHAY, choDoiPa, conNoCuoi, phaiChonPa, NOT_UNCONFIRMED_PRESET, soPaDangChay, awaitingCauseCaseIds, dongBoTrangThaiCase, kiemCoMoTa, sosCaseState, sosCaseStateMany, xuLyCaseMany, type SosCaseState } from './sosState.ts';
import { khanViecCase } from '../worklist/khanDong.ts';
import { laTheoDoiCase } from '../worklist/viecKhoa.ts';
import { kemKy, kyDai, type PaKy, moGhiKqTu, paKyCua, toiKyGhi, CHU_TOI_THIEU_CASE, MAU_KET_QUA_PA, MAU_MO_TA_CASE, MAU_NOI_DUNG_PA, type NhapQd, docNhapQd, nhapQdQuaTran, luaChonDaGhi, giaTriCuaPa, coNguoiDay, chuThat, giongMau, gonMau, moTaPa, chuanHoaBai, docBai, type DongBai, DANH_MUC_DOI, PLAN_DECISIONS, duocHoanTacPa, canBuoiTutor, coNguoiPa, coSoBuoiKy, coTongBuoi, decisionToStep, duongDotTest, mtTenCase, kiemBuoiTutor, kiemSoBuoiKy, soBuoiTu, tuanLich, knTutorCuaKyNang, nhapGonLuoi, SO_BUOI_TOI_DA, TIEU_CHI_TUTOR, type BuoiTutor, type PlanDecision } from '../../../shared/domain/index.ts';
import { laNguoiHopLe } from '../platform/timNguoi.ts';
import { chenPa, datKy4Tuan } from './taoPa.ts';
import { ganMoTaTuO } from './nguyenNhanO.ts';
import { quyenPhuTrachS } from '../fasttrack/attempts.ts';
import { BO_CON_PA_CHAY, PA_GIU_MINI_TEST, chuNghi, nguoiDayPa, nguoiGiuKetQua, type DongGiuKetQua } from './giuKetQua.ts';
import { loTrinhDaDong, moLaiBoFinal } from './systemClose.ts';
import { LOAI_CHO_SQL, caseDangGiu, ctxLopNhan, datHanThemPaHomNay, giuMatVai } from './hanChuyenLop.ts';
import { type CaseLucXoa, banCuoiCua, dauCase, dongDiKem, dongKetQuaPa, moLaiCoChup, mocDotToi, paMoiCua, paTruocCua } from './hoanTacKetQua.ts';
import { LY_DO_TIEP_TUC, NAP_DIEU_CHINH, apDungDieuChinh, chuanHoaDieuChinh, daDayCua, dongDieuChinhCuaCase, ghiBanDieuChinh, lichSuDieuChinhCuaCase, moTaSauSua, noiDungKy, noiDungTiepTuc, nguoiSauSua, soBuoiMoi } from './planRevisions.ts';
import { chuanHoaNguoiThucHien } from './nguoiThucHien.ts';
import { chinhKyNangCho, xetXongPa } from './chonKyNang.ts';
import { moLaiKyNang } from '../yThuc/chonBuocSos.ts';
import { duocLamChon } from '../yThuc/phoiHop.ts';
import { resultOf } from '../fasttrack/attempts.ts';
import { CAU_RUT_KTD, NUT_RUT_KTD, chanPaSauXacNhan, kiemNoiDungCase, mtCuoiNho, nhatKyXacNhan, rutKhongTheoDoiTrongTx, napTenGiua, tenGiuaCua, traXacNhanNgam, xacNhanCase } from './sosAuto.ts';
import { tepCaseVaPa, tepCuaNhieu, xoaTepSauGiaoDich } from '../platform/attachments.ts';
import { BoChup, docKetQuaDaXoa, ghiThungRac } from '../platform/thungRac.ts';
import { type BanGhiDao, type DongChup, GhiDao, HOAN_TAC_PHUT, cauDaoLai, chayCoChup, chupKhac, daoDuoc, docChupKhac, daoLai, luuGhiDao, timGhiDao } from '../platform/ghiDao.ts';
import { boPhanNoi, boSungYeuCau, chotYeuCau, moiHanThe, taoYeuCau, cauTheDoiTuong, theCuaCacDoiTuong, theCuaDoiTuong } from '../duyet/yeuCau.ts';
import { tomChaSosCuaHv } from '../yThuc/sosCha.ts';
import { demBuocSos } from '../yThuc/tuyen.ts';
/** K2-08: dòng SOS ở Case "xong / tổng" = bước tuyến (cùng `demBuocSos` với khối Tuyến). */
const demSosCha = <T extends { attemptId: number; xong: number; tong: number }>(c: T | null): T | null => { const d = c && demBuocSos([c.attemptId]).get(c.attemptId); return c && d ? { ...c, ...d } : c; };

/**
 * CASE HỌC VỤ — một vòng đời cho cả hai nguồn.
 *
 * Case sinh từ kết quả đánh giá và Case do giáo viên báo đi qua ĐÚNG một bộ máy: cùng
 * trạng thái, cùng hướng xử lý, cùng tác động, cùng cách xem lại. Nếu tách thành hai luồng
 * thì mọi màn hình tổng hợp về sau phải cộng hai nguồn bằng tay, và sẽ lệch.
 *
 * Khác nhau duy nhất là CĂN CỨ MỞ case:
 *   - `mock`: hệ thống tự mở khi có kỹ năng dưới kỳ vọng, `sos_level` là số kỹ năng đó.
 *   - `teacher_report`: giáo viên chủ động báo, `sos_level` để NULL và dùng `urgency`.
 */

/**
 * GIAM-COMPUTE: câu "mỗi Case một câu" của thẻ Case — [tiền tố nhớ, SQL lọc `case_id IN (${DS_JSON})`] cho `docNhoTheoId`. Hàm một Case đọc qua đây;
 * bảng kỹ năng hồ sơ HV (`skillSupportBoard`) nạp trước cả tập Case một câu mỗi loại (trước: ~11 câu × số Case). ORDER BY giữ đúng thứ tự câu một Case cũ
 * (chỉ mục `case_id` — thêm khoá phụ cho chắc khi câu cũ không có ORDER BY).
 */
const NAP_CASE = {
  ten: ['case-ten:', `SELECT m.case_id, m.attempt_no, a.kind, cl.bai_test, cl.programme_code AS ct,
              (SELECT cl2.programme_code FROM case_milestones m2 JOIN assessment_attempts a2 ON a2.id = m2.attempt_id JOIN classes cl2 ON cl2.id = a2.class_id
                WHERE m2.case_id = m.case_id ORDER BY m2.id LIMIT 1) AS ct_goc
         FROM case_milestones m
         LEFT JOIN assessment_attempts a ON a.id = m.attempt_id
         LEFT JOIN classes cl ON cl.id = a.class_id
        WHERE m.case_id IN (${DS_JSON}) AND m.attempt_no IS NOT NULL ORDER BY m.occurred_on, m.id`],
  paChan: ['case-pa-chan:', `SELECT * FROM case_interventions WHERE case_id IN (${DS_JSON}) AND status != 'cancelled' ORDER BY id`],
  mocMt: ['case-moc-mt:', `SELECT m.case_id, m.attempt_no, m.created_at, ${TUAN_MT_KE_SQL('a')} AS tuan_ke FROM case_milestones m LEFT JOIN assessment_attempts a ON a.id = m.attempt_id
      WHERE m.case_id IN (${DS_JSON}) AND m.kind IN ('opened', 'repeat') AND m.attempt_no IS NOT NULL ORDER BY m.created_at DESC, m.id DESC`],
  nhom: ['case-nhom:', `SELECT case_id, taxonomy_code, taxonomy_version, role, observation FROM case_issues WHERE case_id IN (${DS_JSON}) AND role IN ('primary', 'secondary')
               ORDER BY CASE role WHEN 'primary' THEN 0 ELSE 1 END, id`],
  paThe: ['case-pa-the:', `SELECT iv.*, u.full_name AS performer_user_name, rb.full_name AS recorder_user_name,
         ${COT_GV_CU_NGAY('iv', '(SELECT x.student_id FROM sos_cases x WHERE x.id = iv.case_id)')} AS gv_cu_ngay FROM case_interventions iv
         LEFT JOIN users u ON u.id = iv.performer_user_id LEFT JOIN users rb ON rb.id = iv.recorded_by
        WHERE iv.case_id IN (${DS_JSON}) AND iv.status != 'cancelled'
        ORDER BY iv.status IN ('completed'), COALESCE(iv.started_date, iv.planned_date, iv.created_at) DESC, iv.id DESC`],
  theoDoi: ['case-theo-doi:', `SELECT fu.*, u.full_name AS observer, pt.full_name AS phu_trach_account FROM case_followups fu
         LEFT JOIN users u ON u.id = fu.observer_user_id LEFT JOIN users pt ON pt.id = fu.phu_trach_user_id
        WHERE fu.case_id IN (${DS_JSON}) ORDER BY fu.observed_on DESC, fu.id DESC`],
  dot: ['case-dot:', `SELECT m.case_id, m.attempt_no, ${tuanKnSql('a.id', 'sc.topic', 'rp.week_start')} AS week_start, a.kind AS attempt_kind, MAX(a.class_id) AS lop_bai, MAX(m.kind IN ('opened', 'repeat')) AS mo_lap FROM case_milestones m
         JOIN sos_cases sc ON sc.id = m.case_id
         LEFT JOIN assessment_attempts a ON a.id = m.attempt_id
         LEFT JOIN report_periods rp ON rp.id = a.planned_period_id
        WHERE m.case_id IN (${DS_JSON}) AND m.attempt_no IS NOT NULL
        GROUP BY m.case_id, m.attempt_no, 3, a.kind ORDER BY m.attempt_no`],
} as const;

/** TD-QUET: nạp trước câu tên (`NAP_CASE.ten`) cho nhiều Case MỘT câu — `caseTitleOf` từng Case sau đó đọc nhớ (trước: một câu mỗi thẻ Chờ duyệt). Chỉ GET. */
export function napTenCase(rows: Iterable<{ id: number; title?: string | null; origin_kind?: string | null } | undefined>): void {
  if (!coNho()) return;
  const ids = [...rows].filter((c): c is NonNullable<typeof c> => !!c && !((c.title ?? '').trim() && c.origin_kind !== 'mock')).map((c) => c.id);
  if (ids.length) docNhoTheoId(NAP_CASE.ten[0], ids, NAP_CASE.ten[1]);
}

// ---------------------------------------------------------------- quyền

/** Người đang xem có được đóng Case này không: GVCN của lớp, hoặc Quản lý trong phạm vi. */
/**
 * TÊN CASE — tự sinh, cập nhật theo MỐC MỚI NHẤT.
 *
 * Suy lúc đọc chứ không ghi vào database: sửa điểm thì tên đổi theo, không để lại một cái
 * tên cũ nói sai sự thật. Tiền tố `MT{n}` là cách nhận ra Case đã bị điểm chạm vào; Case
 * giáo viên tự báo mà chưa lượt MT nào chạm thì không có tiền tố.
 */
export function caseTitleOf(c: {
  id: number; category?: string | null; topic?: string | null;
  origin_kind?: string | null; sos_level?: number | null; title?: string | null; kck?: number | null;
}): string {
  /*
   * TÊN NGƯỜI TẠO ĐẶT THẮNG TÊN SUY RA. Case tạo tay có tên riêng vì không có gì để suy;
   * và không được tự gán "… dưới kỳ vọng" cho một Case không sinh từ điểm (mục 7.3).
   */
  const own = (c.title ?? '').trim();
  if (own && c.origin_kind !== 'mock') return own;
  const latest = (docNhoTheoId(NAP_CASE.ten[0], [c.id], NAP_CASE.ten[1]).get(c.id) ?? [])
    .sort(moiNhatTruoc as any)[0] as any;   // lớp thường: Final mới hơn Progress dù attempt_no nhỏ hơn
  /* PR-S5F-a: tên môn theo chương trình LÚC MỞ Case (FOU "G+V") — Case bàn giao sang BE vẫn một tên, không lúc "G+V" lúc "Writing". */
  const ctTen = latest?.ct_goc ?? latest?.ct ?? null;
  /* PR-SOS T21: Case SOS Fast Track = `[MT1] {phần giữa} [SOS 3]`; phần giữa người sửa được (`title`), mặc định `{kỹ năng} không đạt`. */
  if (c.origin_kind === 'mock' && (latest?.kind ?? 'mock') === 'mock') {
    const cat = c.category ?? categoryOf(c.topic);
    return tenCaseSos({ mt: latest?.attempt_no ?? null, giua: own || `${cat ? tenMon(ctTen, cat) : caseCategoryLabel(cat)} không đạt`, sos: c.sos_level ?? null, kck: c.kck });
  }
  /* PR-LT2a: Case tự tạo từ Progress Test lớp thường = `[Progress Test] G+V không đạt` — không MT; OV-12c: kèm `[SOS n]` theo số môn trượt. */
  if (c.origin_kind === 'mock' && (latest?.kind === 'progress' || latest?.kind === 'final')) {
    const cat = c.category ?? categoryOf(c.topic);
    return tenCaseThuong({ dot: latest.kind, tenBai: tenBaiTu(latest.bai_test, latest.kind, latest.attempt_no), giua: own || `${cat ? tenMonNgan(ctTen, cat) : caseCategoryLabel(cat)} không đạt`, sos: c.sos_level ?? null });
  }
  if (own) return own;
  return caseTitle({
    category: c.category ?? categoryOf(c.topic),
    latestAttemptNo: latest?.attempt_no ?? null,
    latestAttemptKind: latest?.kind ?? null, tenBai: latest?.kind ? tenBaiTu(latest.bai_test, latest.kind, latest.attempt_no) : null,
    chuongTrinh: ctTen,
  });
}

/**
 * Rà 11/11 G2-12: tên ngắn của Case như Ngăn Case (`tenNganCase` web + "· MTn" của Case SOS FT) — "Case Reading · MT2". Dùng cho thẻ duyệt Xoá Case
 * (một khái niệm một tên; tên dài `[MT2] Reading không đạt [SOS 3]` vẫn ở mô tả Case). Đọc qua bộ nhớ `NAP_CASE` như `caseTitleOf`.
 */
export function tenNganCaseSv(c: { id: number; category?: string | null; topic?: string | null; origin_kind?: string | null }): string {
  const latest = (docNhoTheoId(NAP_CASE.ten[0], [c.id], NAP_CASE.ten[1]).get(c.id) ?? []).sort(moiNhatTruoc as any)[0] as any;
  const cat = c.category ?? categoryOf(c.topic);
  const kn = cat ? tenMon(latest?.ct_goc ?? latest?.ct ?? null, cat) : null;
  const mt = c.origin_kind === 'mock' && (latest?.kind ?? 'mock') === 'mock' ? latest?.attempt_no ?? null : null;
  return [kn ? `Case ${kn}` : 'Case', mt ? `MT${mt}` : null].filter(Boolean).join(' · ');
}

/** Điểm ĐANG CÓ của mốc mở / lặp (bảng `case_milestones m`) — sửa điểm sau khi Case mở thì dải Điểm theo số mới, như bảng Mock Test.
 *  Mốc không gắn lượt / lượt không có ô của môn → số đã chụp; ô có mà chưa có điểm → NULL (lùi về lượt có điểm trước). */
export const DIEM_DANG_CO = `CASE WHEN m.kind IN ('opened', 'repeat') THEN
  (SELECT CASE WHEN COUNT(*) = 0 THEN m.band ELSE MAX(s.band) END FROM sos_cases mc JOIN assessment_scores s
      ON s.attempt_id = m.attempt_id AND s.skill = COALESCE(mc.category, mc.topic) WHERE mc.id = m.case_id) ELSE m.band END`;

/** N433: mốc mở / chưa đạt tiếp ghi tuần HV thi đúng kỹ năng của Case; tuần gốc chỉ trả khi sớm hơn tuần thi (bài dời lùi hoặc thi bù). */
const tuanMoc = (m: any): { tuanThi: string | null; tuanGoc: string | null } => {
  const tuanThi = m.kind === 'opened' || m.kind === 'repeat' ? m.tuan_thi ?? null : null;
  return { tuanThi, tuanGoc: tuanThi && m.tuan_goc < tuanThi ? m.tuan_goc ?? null : null };
};

/** Các mốc của một Case, cũ trước mới sau — màn Case đọc từ trên xuống là ra câu chuyện. */
export function milestonesOf(caseId: number) {
  return (db()
    .prepare(
      `SELECT m.*, ${DIEM_DANG_CO} AS diem_dang_co, u.full_name AS actor_name, a.kind AS attempt_kind, a.class_id AS attempt_class_id,
             ${tuanKnSql('a.id', 'COALESCE(sc.category, sc.topic)', 'rp.week_start')} AS tuan_thi, pg.week_start AS tuan_goc FROM case_milestones m
         JOIN sos_cases sc ON sc.id = m.case_id
         LEFT JOIN assessment_attempts a ON a.id = m.attempt_id
         LEFT JOIN report_periods rp ON rp.id = a.planned_period_id
         LEFT JOIN report_periods pg ON pg.id = a.tuan_goc_id
         LEFT JOIN users u ON u.id = m.created_by
        WHERE m.case_id = ? ORDER BY m.occurred_on, m.id`,
    )
    .all(caseId) as any[])
    .map((m) => ({
      id: m.id, kind: m.kind, attemptId: m.attempt_id, attemptNo: m.attempt_no, dot: m.attempt_kind ? tenBaiLop(m.attempt_class_id, m.attempt_kind, m.attempt_no) ?? nhanDot(m.attempt_kind, m.attempt_no) : null,
      /* PR-UXF-b (G5): mốc MT bấm được tới đúng đợt (FT → hồ sơ Mock; lớp thường → bảng điểm lớp). */
      href: m.attempt_id ? duongDotTest({ id: m.attempt_id, kind: m.attempt_kind, classId: m.attempt_class_id }) : null,
      band: m.diem_dang_co, expectation: m.expectation, sosLevel: m.sos_level,
      occurredOn: m.occurred_on, luc: m.created_at as string, note: m.note, actorName: m.actor_name,
      ...tuanMoc(m),
    }));
}

/**
 * HOÀN THÀNH CASE — MỘT NÚT, MỘT PANEL KẾT LUẬN (mục 9.3).
 *
 * Trước vòng 7 có bốn đường ra khỏi một case: "Chốt kết quả", "Kéo dài theo dõi", "Chọn
 * hướng xử lý" và "Đổi hướng xử lý". Bốn cái tên cho một câu hỏi duy nhất — Case này kết
 * thúc thế nào — nên không ai chắc mình vừa làm gì, và hai Case đóng cùng một kiểu lại có
 * hai dấu vết khác nhau. Nay chỉ còn ĐÚNG MỘT đường.
 *
 * "Kéo dài theo dõi" biến mất vì nó vốn không phải một cách kết thúc: Case chưa xong thì để
 * mở, và việc phải làm nằm ở PHƯƠNG ÁN (tab "Theo dõi thêm" ở mục 9.1), không phải ở
 * một cái nút đóng-mà-không-đóng.
 *
 * CHỈ ĐÓNG ĐƯỢC KHI MỌI PHƯƠNG ÁN ĐÃ KHÉP LẠI. Đóng sớm thì con số "đã xử lý xong" nói dối:
 * vẫn còn một việc treo mà Case đã biến khỏi danh sách của mọi người. Và điểm mới đạt, ngày
 * trôi qua hay "Case không có phương án nào" đều KHÔNG tự đóng được Case — phải có người có
 * quyền kết luận.
 */
/** N271 h: Case tạm (SOS chưa chốt) không Hoàn thành được — chốt SOS sẽ quyết giữ / bỏ. */
const CASE_TAM_CHUA_XONG = 'Chờ chốt SOS — Case tạm chưa Hoàn thành được.';
export function closeCaseOutcome(p: Principal, caseId: number, input: {
  /** Mức tiến bộ — BẮT BUỘC (Case học thuật). */
  outcome?: string | null; note?: string | null;
  /** Ngày hoàn thành thực tế. Bỏ trống thì lấy hôm nay; không nhận ngày tương lai. */
  closedOn?: string | null;
  /** Mã cũ: chỉ còn nhận 'end'. "Kéo dài theo dõi" đã bỏ (mục 9.3). */
  decision?: string | null;
  /** Ghi chi tiết theo thành phần của kỹ năng Case (mục 9.3). TUỲ CHỌN. */
  metrics?: unknown;
}, /** N71: đóng kèm lần ghi kết quả cuối của GV cũ (`updateResult`, quyền đã kiểm ở đó) — PA khác còn mở khép luôn, không hỏi. */ o: { gvCu?: true; /** Đợt 39b: gọi trong lần ghi kết quả cuối này, nơi gọi tự trả Case. */ lanGhi?: number;
  /** Đợt 54: Head duyệt thẻ `ket_thuc_case` (hoặc quá hạn tự duyệt) — không hỏi lại, nhật ký ghi người xin. */ theoThe?: { nguoiXin: number | null }; /** Chốt ngay trong lượt nhập bù: điểm kiểm theo cách cũ. */ nhapBu?: true } = {}) {
  const conn = db();
  const c = loadCase(caseId);
  if (c.tam) throw badRequest(CASE_TAM_CHUA_XONG);
  if (!o.gvCu && !canCloseCase(p, c)) {
    throw forbidden('Chỉ Head, giáo viên dạy đúng môn của Case, hoặc GVCN (Case Ý thức) mới hoàn thành được Case này.');
  }
  const outcome: string = input.outcome ?? '';
  if (!(CASE_OUTCOMES as readonly string[]).includes(outcome)) {
    throw badRequest('Mức độ thành công không hợp lệ.');
  }
  if (input.decision && input.decision !== 'end') {
    throw badRequest('"Kéo dài theo dõi" đã bỏ — Case chưa xong thì để mở và cập nhật ở phương án.');
  }
  void CASE_DECISIONS;
  /*
   * GHI CHÚ BẮT BUỘC KHI HOÀN THÀNH CASE (mục 9.2). Bốn mức "thành công đến đâu" không nói được đã làm gì và vì sao kết thúc —
   * mà đó chính là câu người đọc hồ sơ ba tháng sau cần.
   */
  const closeNote = chuTuDo(input.note, 'Kết luận', TRAN_CHU_DAI) ?? '';   // PR-Dọn (Q4, quét #24)
  /* N56 ⑤ (chủ SP 20/11): "Tiến bộ rõ" — kết luận để trống được; mức khác giữ ≥ 8 ký tự. */
  if (outcome !== 'much_better' && closeNote.length < CHU_TOI_THIEU_CASE) {
    throw loi(400, 'Chốt Case thì phải ghi kết luận — ít nhất {n} ký tự.', { n: CHU_TOI_THIEU_CASE });
  }
  const closedOn = input.closedOn ?? demoToday();
  if (!isIsoDate(closedOn)) throw badRequest('Ngày hoàn thành không hợp lệ.');
  if (closedOn > demoToday()) throw badRequest('Không ghi được ngày hoàn thành ở tương lai.');

  /* Duyệt thẻ: điểm đã kiểm, đã tính band lúc gửi — giữ đúng số Head đọc ở thẻ. */
  const metrics = o.theoThe ? (input.metrics as TeacherMetric[] | undefined) ?? null : chuanDiem(input.metrics, c, o.nhapBu);

  /*
   * MỘT ĐIỀU KIỆN ĐÓNG DUY NHẤT cho cả hai đường vào (mục 7.7 [5]).
   *
   * Trước đây hàm này tự kiểm "còn phương án nào đang chạy không", trong khi nút trên màn
   * hình lại hỏi `closeBlockers`. Hai phép kiểm khác nhau cho cùng một câu hỏi nghĩa là
   * sớm muộn sẽ có đường đóng được Case mà màn hình bảo là chưa đóng được — cụ thể là Case
   * CHƯA CÓ PHƯƠNG ÁN NÀO vẫn lọt qua đây.
   */
  /*
   * RKC-2a (chủ SP 07/11 "không chặn cứng", PTA quyết 5): Case chưa có PA hoàn thành được (kết luận ≥ 8 ký tự đã đủ; N56 ⑤ "Tiến bộ rõ" trống được). Còn PA chưa khép — đang chạy, chờ
   * duyệt, kể cả PA theo quy chế — thì HỎI một câu nêu số PA; đồng ý = kết thúc sớm các PA đó ("Dừng — Case hoàn thành", không tính hiệu quả), thẻ chờ
   * của chúng tự đóng. Chụp ghi đảo để Mở lại Case trả các PA + thẻ về như cũ.
   */
  const paMo = conn.prepare(`SELECT id, preset, status FROM case_interventions WHERE case_id = ? AND status NOT IN ('cancelled', 'completed')`).all(caseId) as any[];
  /* Đợt 54 (N517 ②): còn PA ĐANG CHẠY mà người bấm không có quyền duyệt → gửi Head, Case và PA chưa đổi. Chặn ở đây nên mọi đường khép Case bằng tay đều qua. */
  const soChay = paMo.filter((r) => r.status === 'started').length;
  if (soChay && !o.theoThe && !can(p, PERMISSIONS.CASE_APPROVE, { classId: c.class_id, studentId: c.eff_student_id })) {
    return xinKetThucCase(p, c, { outcome: outcome as CaseOutcome, note: closeNote, closedOn, ...(metrics ? { metrics } : {}) }, soChay, o.lanGhi);
  }
  if (paMo.length && !o.gvCu && !o.theoThe) {
    if (paMo.some((r) => r.preset === 1)) canXacNhan('Còn {n} PA chưa khép, có PA theo quy chế — kết thúc sớm các PA đó rồi chốt Case?', { n: paMo.length }, 'Kết thúc PA, chốt Case');
    else canXacNhan('Còn {n} PA chưa khép — kết thúc các PA đó rồi chốt Case?', { n: paMo.length }, 'Kết thúc PA, chốt Case');
  }

  return tx(() => {
    /* Đợt 54: thẻ của chính Case đóng ngay ở đây (không chờ lượt quét) để Mở lại Case, Huỷ quyết định trả lại được. Thẻ đang được duyệt thì hộp tự chốt. */
    const theCase = (conn.prepare(`SELECT loai FROM yeu_cau_duyet WHERE ${THE_MUC_CASE}`).all(caseId) as { loai: 'ket_thuc_case' | 'khong_theo_doi' }[])
      .filter((y) => !(o.theoThe && y.loai === 'ket_thuc_case'));
    if (paMo.length || theCase.length) {
      const ids = paMo.map((r) => r.id as number), ph = ids.map(() => '?').join(',');
      const g = new GhiDao(conn);
      g.sua('case_interventions', `id IN (${ph})`, ...ids);
      g.sua('yeu_cau_duyet', `trang_thai = 'cho' AND ((doi_tuong_loai = 'intervention' AND doi_tuong_id IN (${ph}))
        OR (doi_tuong_loai = 'sos_case' AND doi_tuong_id = ? AND loai IN (${theCase.map((y) => `'${y.loai}'`).join(',')})))`, ...ids, caseId);
      for (const id of ids) chotYeuCau(conn, { doiTuongLoai: 'intervention', doiTuongId: id }, 'tu_dong', { nguoiDuyet: p.userId, lyDo: 'Case đã hoàn thành' });
      for (const y of theCase) chotYeuCau(conn, { loai: y.loai, doiTuongLoai: 'sos_case', doiTuongId: caseId }, 'tu_dong', { nguoiDuyet: p.userId, lyDo: 'Case đã hoàn thành' });
      conn.prepare(`UPDATE case_interventions SET status = 'cancelled', closed_reason = 'case_hoan_thanh', updated_at = ? WHERE id IN (${ph})`).run(nowIso(), ...ids);
      luuGhiDao(conn, { loai: 'hoan_thanh_case', bang: 'sos_cases', id: caseId, nguoi: p.userId, ghi: g });
    }
    conn
      .prepare(
        `UPDATE sos_cases
            SET outcome = ?, outcome_note = ?, outcome_decision = 'end',
                outcome_by = ?, outcome_at = ?,
                status = 'done', closed_by = ?, closed_at = ?,
                disposition = COALESCE(disposition, 'action'),
                updated_at = ?
          WHERE id = ?`,
      )
      .run(outcome, closeNote, p.userId, nowIso(), p.userId, closedOn, nowIso(), caseId);

    conn
      .prepare(
        `INSERT INTO case_milestones (case_id, kind, occurred_on, note, created_by, created_at, dedup_key)
         VALUES (?,?,?,?,?,?,?)
         ON CONFLICT(dedup_key) DO NOTHING`,
      )
      .run(caseId, 'closed', closedOn,
           [CASE_OUTCOME_LABEL[outcome as CaseOutcome], closeNote].filter(Boolean).join(' — '),
           p.userId, nowIso(), `outcome:${caseId}:${closedOn}:end`);

    /* Đánh giá chi tiết lúc kết luận: lưu thành một dòng cập nhật gắn thẳng vào case. */
    if (metrics) {
      conn
        .prepare(
          `INSERT INTO case_followups (case_id, intervention_id, observed_on, observer_user_id,
                                       note, metrics, created_at)
           VALUES (?, NULL, ?, ?, ?, ?, ?)`,
        )
        .run(caseId, closedOn, p.userId, closeNote, JSON.stringify(metrics), nowIso());
    }

    addJourney({
      studentId: c.eff_student_id, cycleId: c.eff_cycle_id,
      eventType: 'case_closed', eventDate: closedOn,
      /* Chốt 6/mục 10.3 Step 6: nhãn phân biệt mốc nhập bù với mốc ghi tại chỗ. */
      title: `${c.origin_kind === 'backfill' ? '(nhập bù) ' : ''}Chốt Case: ${CASE_OUTCOME_LABEL[outcome as CaseOutcome]}`,
      detail: closeNote || null,
      refTable: 'sos_cases', refId: caseId, createdBy: p.userId,
      dedupKey: `case_outcome:${caseId}:${closedOn}:end`,
    });
    const quaGv = dongQuaGv(p, c);
    writeAudit({ actorUserId: p.userId, action: 'case.outcome', entityType: 'sos_case',
      entityId: caseId, entityLabel: caseTitleOf(c),
      after: { outcome, closedOn, via: quaGv ? 'gv' : 'quan_ly', ...(o.theoThe ? { nguoiXin: o.theoThe.nguoiXin } : {}), ...(paMo.length ? { paKetThuc: paMo.map((r) => r.id) } : {}) } });
    if (quaGv) baoQuanLyCaseDong(p, caseId, c);
    return o.lanGhi !== undefined || o.theoThe ? null : caseDetail(p, caseId);
  });
}

// ---------------------------------------------------------------- Đợt 54 (N517 ②) · xin Chốt Case, Head duyệt

type DuLieuKetThucCase = { outcome: CaseOutcome; note: string; closedOn: string; metrics?: unknown; /** Lần ghi kết quả cuối gửi thẻ này. */ followupId?: number };
/** Thẻ đang chờ ở mức Case mà khép Case thì đóng theo. */
const THE_MUC_CASE = `trang_thai = 'cho' AND doi_tuong_loai = 'sos_case' AND doi_tuong_id = ? AND loai IN ('ket_thuc_case', 'khong_theo_doi')`;
/**
 * Gửi Head thẻ xin Chốt Case (đã qua mọi phép kiểm của `closeCaseOutcome`). Mỗi Case một thẻ chờ: gửi lại đúng nội dung đó thì thôi, nội dung khác thì báo đang chờ
 * (không đè thẻ, chữ còn trên form). Từ lần ghi kết quả cuối (`lanGhi`): không hỏi (nút đã nói), đã có thẻ chờ thì giữ thẻ đó.
 */
function xinKetThucCase(p: Principal, c: any, x: DuLieuKetThucCase, soChay: number, lanGhi?: number) {
  const conn = db(), caseId = c.id as number;
  return tx(() => {
    const cho = conn.prepare(`SELECT nguoi_xin, du_lieu FROM yeu_cau_duyet WHERE loai = 'ket_thuc_case' AND doi_tuong_loai = 'sos_case' AND doi_tuong_id = ? AND trang_thai = 'cho'`).get(caseId) as any;
    if (cho) {
      if (lanGhi !== undefined) return null;
      if (cho.nguoi_xin !== p.userId || cho.du_lieu !== JSON.stringify(x)) throw conflict('Case đang chờ Head duyệt kết thúc.');
      return caseDetail(p, caseId);
    }
    if (lanGhi === undefined) canXacNhan('Còn {n} PA đang chạy, cần Head duyệt', { n: soChay }, 'Xin chốt Case');
    taoYeuCau(conn, { loai: 'ket_thuc_case', doiTuongLoai: 'sos_case', doiTuongId: caseId, hocVienId: c.eff_student_id, lopId: c.class_id ?? null, nguoiXin: p.userId, lyDo: x.note,
      duLieu: lanGhi === undefined ? x : { ...x, followupId: lanGhi } });
    writeAudit({ actorUserId: p.userId, action: 'case.outcome_request', entityType: 'sos_case', entityId: caseId, entityLabel: caseTitleOf(c), after: { outcome: x.outcome, note: x.note, closedOn: x.closedOn } });
    return lanGhi === undefined ? caseDetail(p, caseId) : null;
  });
}
/** Duyệt thẻ `ket_thuc_case` (hộp duyệt, trong giao dịch của hộp): khép Case bằng đúng đường Head tự khép. */
export function apDungKetThucCase(p: Principal, yc: { doi_tuong_id: number; du_lieu: string | null; nguoi_xin: number | null }): void {
  closeCaseOutcome(p, yc.doi_tuong_id, JSON.parse(yc.du_lieu ?? '{}') as DuLieuKetThucCase, { theoThe: { nguoiXin: yc.nguoi_xin } });
}
/** Dòng mà khép Case đổi, cho `dao.duyet` của thẻ `ket_thuc_case` (hộp tự chụp chính thẻ đó). */
export function dongKhepCase(caseId: number): DongChup[] {
  const a = [caseId], the = `(doi_tuong_loai = 'intervention' AND doi_tuong_id IN (${CASE_I})) OR (loai = 'khong_theo_doi' AND doi_tuong_loai = 'sos_case' AND doi_tuong_id = ?1)`;
  return [
    { bang: 'sos_cases', dk: 'id = ?', args: a, k: 'sua' },
    { bang: 'case_interventions', dk: `case_id = ? AND status NOT IN ('cancelled', 'completed')`, args: a, k: 'sua' },
    { bang: 'yeu_cau_duyet', dk: `trang_thai = 'cho' AND (${the})`, args: a, k: 'sua' },
    { bang: 'case_milestones', dk: 'case_id = ?', args: a, k: 'them' },
    { bang: 'case_followups', dk: 'case_id = ?', args: a, k: 'them' },
    { bang: 'journey_events', dk: `ref_table = 'sos_cases' AND ref_id = ?`, args: a, k: 'them' },
    { bang: 'notifications', dk: `dedup_key IN (SELECT 'duyet_ket_qua:' || id FROM yeu_cau_duyet WHERE ${the})`, args: a, k: 'ca' },
    { bang: 'ghi_dao', dk: `loai = 'hoan_thanh_case' AND bang = 'sos_cases' AND doi_tuong_id = ?`, args: a, k: 'them' },
  ];
}
const theChoCuaCaseId = (caseId: number): number[] => (db().prepare(`SELECT y.id FROM yeu_cau_duyet y WHERE y.trang_thai = 'cho' AND ((y.doi_tuong_loai = 'sos_case' AND y.doi_tuong_id = ?1)
  OR (y.doi_tuong_loai = 'intervention' AND y.doi_tuong_id IN (${CASE_I})))`).all(caseId) as { id: number }[]).map((y) => y.id);
/** Đảo xong một lần khép Case: thẻ của Case và của các PA vừa về Chờ duyệt mà hạn đã qua thì có hạn mới. */
export const moiHanTheCuaCase = (caseId: number): void => moiHanThe(theChoCuaCaseId(caseId));

/** Đổi hạn BÁO KẾT QUẢ của case. Mặc định là hết tuần MT kế tiếp, nhưng sửa được. */
export function setFollowUntil(p: Principal, caseId: number, date: string | null) {
  const c = loadCase(caseId);
  requireSuaCase(p, c,
    'Bạn không có quyền đổi hạn theo dõi của Case này.');
  if (date && !isIsoDate(date)) throw badRequest('Hạn theo dõi không hợp lệ.');
  if ((c.follow_until ?? null) === (date ?? null)) return caseDetail(p, caseId);
  tx(() => {
    db().prepare('UPDATE sos_cases SET follow_until = ?, updated_at = ? WHERE id = ?')
      .run(date, nowIso(), caseId);
    /* PR-LUI-a2: đổi hạn theo dõi có nhật ký (trước / sau). */
    writeAudit({ actorUserId: p.userId, action: 'case.follow_until', entityType: 'sos_case', entityId: caseId, entityLabel: caseTitleOf(c),
      before: { followUntil: c.follow_until ?? null }, after: { followUntil: date ?? null } });
  });
  return caseDetail(p, caseId);
}

/**
 * MỞ LẠI CASE ĐÃ HOÀN THÀNH (PR-LUI-a2, chủ sản phẩm 06/10) — Quản lý / Quản trị, và (OV-13h, chủ SP 15/10) mọi người có quyền chốt Case
 * đó (`coTheMoLaiCase`); một bấm, không lý do. Kết luận cũ ở lại trong mốc
 * `closed` + nhật ký; PA đã khép KHÔNG sống lại. Khoá chống trùng đã nhả cho Case mới cùng hạng mục → chặn (mở Case mới đó). Case hệ thống đóng
 * (em kết thúc học…) đi đường riêng của nó (`moLaiCaseHeThongDong`).
 */
/**
 * `hoanTac` (rà 25/11, việc 5c — luật "không khoá cứng, luôn Hoàn tác ngắn"): toast "Đã chốt Case · Hoàn tác" gọi đây — chỉ CHÍNH người vừa hoàn thành,
 * trong `HOAN_TAC_PHUT` phút từ lúc lưu (`outcome_at`), Case vẫn ở đúng lần đóng đó; còn lại 409 (Mở lại Case vẫn là đường đầy đủ). Kiểm ngay trong câu UPDATE (0 câu thêm).
 */
export function moLaiCase(p: Principal, caseId: number, o: { hoanTac?: boolean; /** nơi gọi trả PA về đang chạy ngay sau đó: Case không hết PA, giữ hạn Thêm PA */ paVe?: boolean } = {}) {
  const conn = db();
  const c = loadCase(caseId);
  if (!coTheMoLaiCase(p, c)) throw forbidden('Chỉ Head hoặc người hoàn thành được Case này mở lại được.');
  if (c.status !== 'done') throw badRequest('Case này chưa hoàn thành.');
  const chan = chanMoLai(c);
  if (chan) throw badRequest(chan.loi);
  const today = demoToday();
  if (c.chon_sos === 'bo') {   // Đợt 41b: kỹ năng GVCN bỏ lúc chọn → về Case SOS có PA quy chế, không thành Case thường bỏ mức
    moLaiKyNang(p, dongChonCua(c).id, caseId);
    return caseDetail(p, caseId);
  }
  return tx(() => {
    /* Không PA nào → "Mới mở"; có PA → trạng thái suy như mọi đường khác (`dongBoTrangThaiCase`). */
    const doi = conn.prepare(`UPDATE sos_cases SET status = 'open', outcome = NULL, outcome_note = NULL, outcome_decision = NULL, outcome_by = NULL, outcome_at = NULL,
                   closed_by = NULL, closed_at = NULL, dismiss_reason_code = NULL, dismiss_reason_text = NULL, system_close_reason = NULL,
                   sos_level = CASE WHEN tam = 1 THEN NULL ELSE sos_level END, tam = 0,   -- N406 ④: Case tạm đã rút mà mở lại tay = Case thường
                   chon_sos = CASE WHEN tam = 0 AND chon_sos = 'cho' THEN 'cho' END,   -- Đợt 41b: Case từ MT trước đóng lúc chờ GVCN chọn
                   disposition = CASE WHEN disposition IN ('action', 'other', 'no_action') THEN NULL ELSE disposition END,   -- Đợt 62b: hướng máy đặt lúc đóng; giữ thì Case mở lại không ra việc Thêm PA
                   dedup_key = COALESCE(dedup_key, ?), updated_at = ?
                  WHERE id = ? AND status = 'done'${o.hoanTac ? ' AND outcome_by = ? AND outcome_at >= ?' : ''}`)
      .run(chanMoLaiKhoa(c), nowIso(), caseId, ...(o.hoanTac ? [p.userId, new Date(Date.now() - HOAN_TAC_PHUT * 60_000).toISOString()] : [])).changes;
    if (!doi) throw conflict(o.hoanTac ? 'Không hoàn tác được nữa — bấm Mở lại Case nếu cần.' : 'Case này chưa hoàn thành.');
    /* RKC-2a: lần Hoàn thành đã kết thúc sớm PA chưa khép → trả các PA + thẻ chờ về như cũ (chỉ khi chưa ai đổi chúng sau đó; đổi rồi thì PA giữ đã dừng). */
    const gd = timGhiDao(conn, 'hoan_thanh_case', 'sos_cases', caseId);
    if (gd && daoDuoc(gd)) {
      daoLai(conn, gd, p.userId);
      const ve = theChoCuaCaseId(caseId);
      moiHanThe(ve);
      if (ve.length) conn.prepare(`DELETE FROM notifications WHERE dedup_key IN (${ve.map(() => '?').join(',')})`).run(...ve.map((id) => `duyet_ket_qua:${id}`));   // tin "Tự đóng" của thẻ vừa về chờ đã sai
    }
    const docCoPa = () => conn.prepare('SELECT 1 FROM case_interventions WHERE case_id = ? LIMIT 1').get(caseId);
    const datHan = !o.hoanTac && !o.paVe;
    if (datHan) docTruocGhi([() => datHanThemPaHomNay(caseId), docCoPa]);   // một lượt mạng
    if (datHan) datHanThemPaHomNay(caseId);   // Đợt 62b ④: Case mở lại mà không còn PA → hạn Thêm PA từ hôm nay; Hoàn tác thì về hạn cũ
    if (c.system_close_reason === 'moved_to_ft') moLaiBoFinal(caseId);   // N355 ②
    if (c.chon_sos) chinhKyNangCho(p.userId, c.eff_student_id);   // tuyến đã mở trong lúc Case đóng: chạy, hỏi PA như các kỹ năng khác
    if (docCoPa()) dongBoTrangThaiCase(caseId);
    const moi = (conn.prepare('SELECT status FROM sos_cases WHERE id = ?').get(caseId) as any).status as string;
    conn.prepare(`INSERT INTO sos_case_history (case_id, field, old_value, new_value, actor_user_id, created_at) VALUES (?, 'status', 'done', ?, ?, ?)`)
      .run(caseId, moi, p.userId, nowIso());
    /* Mốc / Hành trình của lần đóng trước đổi khoá (giữ lại làm lịch sử) — đóng lại cùng ngày vẫn ghi được mốc mới. */
    const duoi = `:mo-lai:${nowIso()}`;
    conn.prepare(`UPDATE case_milestones SET dedup_key = dedup_key || ? WHERE case_id = ? AND kind = 'closed' AND dedup_key IS NOT NULL`).run(duoi, caseId);
    conn.prepare(`UPDATE journey_events SET dedup_key = dedup_key || ? WHERE ref_table = 'sos_cases' AND ref_id = ? AND event_type = 'case_closed' AND dedup_key IS NOT NULL`)
      .run(duoi, caseId);
    conn.prepare(`INSERT INTO case_milestones (case_id, kind, occurred_on, note, created_by, created_at, dedup_key) VALUES (?, 'reopened', ?, NULL, ?, ?, ?)`)
      .run(caseId, today, p.userId, nowIso(), `reopen:${caseId}:${nowIso()}`);
    ghiHanhTrinh({
      studentId: c.eff_student_id, cycleId: c.eff_cycle_id, eventType: 'case_reopened', eventDate: today,
      title: 'Mở lại Case', detail: caseTitleOf(c), refTable: 'sos_cases', refId: caseId, createdBy: p.userId,
      dedupKey: `case_reopen:${caseId}:${nowIso()}`,
    });
    ghiNhatKy({ actorUserId: p.userId, action: 'case.reopen', entityType: 'sos_case', entityId: caseId, entityLabel: caseTitleOf(c),
      before: { status: 'done', outcome: c.outcome ?? null, outcomeNote: c.outcome_note ?? null, closedAt: c.closed_at ?? null, closedBy: c.closed_by ?? null,
        dismissReason: c.dismiss_reason_code ?? null },
      after: { status: moi } });
    return caseDetail(p, caseId);
  });
}

/** Sửa được mà không mở lại được Case đã xong (GV lớp cũ, N363): nói ngay, không hỏi "Mở lại và lưu" rồi mới từ chối. */
const LY_DO_NHO_MO_LAI = 'Case đã chốt — nhờ Head mở lại.';
/** OV-13h (chủ SP 15/10): ai mở lại được — Quản lý trong phạm vi, hoặc ai hoàn thành được Case này (`canCloseCase`), không chỉ người đã đóng. */
const dongChonCua = (c: any): any => db().prepare(`SELECT * FROM sos_coordination_actions WHERE attempt_id = ? AND kind = '${KIND_CHON_BUOC}'`).get(c.attempt_id);
function coTheMoLaiCase(p: Principal, c: any): boolean {
  if (c.chon_sos === 'bo') { const r = dongChonCua(c); return !!r && r.status !== 'removed' && duocLamChon(p, r); }   // Đợt 41b: kỹ năng GVCN bỏ → quyền Khôi phục của tuyến
  return can(p, PERMISSIONS.CASE_APPROVE, { classId: c.class_id, studentId: c.eff_student_id }) || canCloseCase(p, c)
    || vuaLamTrongHanHoanTac(p, c.outcome_by, c.outcome_at);   // rà chặn cứng ③: GV cũ (N71) vừa ghi lần cuối → Case xong → chính họ Hoàn tác / Sửa được
}
/** Rà chặn cứng ③: `p` là người vừa làm (`ai`, lúc `luc`) và còn trong `HOAN_TAC_PHUT` — đường lui ngắn cho người không còn quyền theo vai (GV cũ N71). */
const vuaLamTrongHanHoanTac = (p: Principal, ai: unknown, luc: unknown): boolean =>
  ai === p.userId && typeof luc === 'string' && Date.now() - Date.parse(luc) <= HOAN_TAC_PHUT * 60_000;
/** Khoá chống trùng của Case nếu được mở lại (null = Case song song / không khoá). */
export function chanMoLaiKhoa(c: any): string | null {
  return c.parallel ? null : caseDedupKey({ category: c.category ?? categoryOf(c.topic), studentId: c.eff_student_id, cycleId: c.eff_cycle_id });
}
/** Vì sao Case `done` KHÔNG mở lại được (null = được). Dùng chung cho `moLaiCase` và cờ `viewer.coTheMoLai`. */
export function chanMoLai(c: any): { loi: string } | null {
  /* RKC-2a: Case hệ thống đóng (em kết thúc học, Overall đạt…) mở lại tay được — PA đã huỷ theo hệ thống giữ huỷ, thêm PA mới nếu cần. */
  const key = chanMoLaiKhoa(c);
  const giu = key ? db().prepare('SELECT id FROM sos_cases WHERE dedup_key = ?').get(key) as any : null;
  if (giu && giu.id !== c.id) return { loi: `Đã có Case ${c.topic ? caseTopicLabel(c.topic) : 'Ý thức'} mới — mở Case đó.` };
  return null;
}

/**
 * AI HOÀN THÀNH ĐƯỢC CASE — RB-6, quyết định 4.15 (22/09/2026), C02; mở rộng PR-QU (chủ sản phẩm 04/10):
 *   · Quản lý / Quản trị trong phạm vi: mọi Case.
 *   · Case học thuật: GV dạy ĐÚNG kỹ năng của Case ở lớp em (GVBM hay GVCN đều thế — GVCN không đóng Case trái môn, C02).
 *   · Case Ý thức (không kỹ năng): GVCN lớp em đang học.
 * Một luật, một chỗ: `CASE_CLOSE` + `teacherAllows`. `tong_hop` (lớp thường không có ô môn) rơi về GVCN như `sosEditCtx`.
 */
export function canCloseCase(p: Principal, c: { class_id?: number | null; student_id?: number | null; topic?: string | null; owner_user_id?: number | null }): boolean {
  /* PR-Dọn (rà thêm, ngoài 24 mục quét): bỏ dòng `can(MEETING_EDIT, { anyScope: true })` đứng đầu — nó cho Quản lý ở BẤT KỲ chi nhánh
     chốt Case của chi nhánh khác. */
  return can(p, PERMISSIONS.CASE_CLOSE, {
    classId: c.class_id ?? null, studentId: c.student_id ?? null,
    skill: c.topic && c.topic !== 'tong_hop' ? c.topic : undefined,
    nguoiGiu: c.owner_user_id ?? null,   // N219 A2: quyền đi cùng việc
  });
}

/**
 * PR-QU: giáo viên (không phải Quản lý/Quản trị trong phạm vi) vừa chốt Case → báo Quản lý chi nhánh của lớp (để biết, không
 * duyệt) + đánh dấu `via:'gv'` cho nhật ký. Quản lý tự đóng thì không báo ai.
 */
function dongQuaGv(p: Principal, c: { class_id?: number | null; eff_student_id?: number | null }): boolean {
  const ctx = { classId: c.class_id ?? null, studentId: c.eff_student_id ?? null };
  return !p.grants.some((g) => g.roleKey !== 'teacher' && g.permissions.has(PERMISSIONS.CASE_CLOSE) && can({ ...p, grants: [g] }, PERMISSIONS.CASE_CLOSE, ctx));
}
function baoQuanLyCaseDong(p: Principal, caseId: number, c: { class_id?: number | null; eff_student_id?: number | null; topic?: string | null }) {
  const conn = db();
  const lop = c.class_id ? conn.prepare('SELECT branch_id, programme_code FROM classes WHERE id = ?').get(c.class_id) as any : null;
  const hv = c.eff_student_id ? conn.prepare('SELECT full_name, branch_id FROM students WHERE id = ?').get(c.eff_student_id) as any : null;
  const branchId = lop?.branch_id ?? hv?.branch_id ?? null;
  if (!branchId) return;
  const chuDe = c.topic ? `${tenMon(lop?.programme_code ?? null, c.topic)}` : 'Ý thức';
  for (const id of quanLyCuaChiNhanh(branchId)) {
    if (id === p.userId) continue;
    notify({ nhom: 'bo',
      userId: id, kind: 'case_dong_gv', title: `${p.fullName} đã đóng Case ${chuDe} của ${hv?.full_name ?? 'học viên'}`,
      entityType: 'sos_case', entityId: caseId, dedupKey: `case_dong_gv:${caseId}:${ngayTheoGioVN(nowIso())}`,
    });
  }
}

export function loadCase(caseId: number) {
  const c = db()
    .prepare(
      `SELECT sc.*,
              COALESCE(sc.student_id, a.student_id) AS eff_student_id,
              COALESCE(sc.cycle_id, a.cycle_id) AS eff_cycle_id,
              a.class_id AS attempt_class_id, a.attempt_no, a.kind AS attempt_kind,
              (SELECT e.class_id FROM enrollments e
                WHERE e.student_id = COALESCE(sc.student_id, a.student_id) AND e.status = 'active'
                ORDER BY e.id DESC LIMIT 1) AS current_class_id, ${HET_PA_SQL()} AS het_pa
         FROM sos_cases sc
         LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
        WHERE sc.id = ?`,
    )
    .get(caseId) as any;
  if (!c) throw notFound('Case này không còn');
  /* PR-DEPLOY (0b-2): LỚP HIỆN TẠI của em trước, lớp của lượt chỉ khi em không còn ghi danh `active` — cùng một biểu thức với `listCases`
     (`LOP_CUA_CASE`, Q5 Dọn-a): dòng thấy ở danh sách thì mở được, đóng được. Lớp của lượt giữ ở `attempt_class_id` để hiển thị. */
  c.class_id = c.current_class_id ?? c.attempt_class_id ?? null;
  return c;
}

/**
 * NGỮ CẢNH QUYỀN CHO SOS_EDIT (AUTH-01) — MỘT chỗ dựng, dùng ở mọi nơi sửa/xử lý case.
 *
 * Truyền đúng kỹ năng của Case (`c.topic`, ví dụ "listening") để `teacherAllows` so khớp phân công GVBM (C02). Thiếu hàm này thì
 * mỗi nơi gọi `require_`/`can` tự viết một cách khác, và đó chính là kiểu lỗi sinh ra AUTH-01 lần đầu. Ý thức KHÔNG đi qua đây:
 * quyền của nó ở `server/src/yThuc/access.ts` (C02 không áp cho Ý thức).
 */
function sosEditCtx(c: { class_id?: number | null; eff_student_id?: number | null; topic?: string | null; owner_user_id?: number | null }) {
  return {
    classId: c.class_id, studentId: c.eff_student_id, nguoiGiu: c.owner_user_id ?? null,   // N219 A2: chủ Case làm được Case (quyền đi cùng việc, `teacherAllows`)
    /* PR-LT2b (Q14): `tong_hop` không có ô phân công ở lớp FOU/BE/ELE — không kèm kỹ năng thì quyền rơi về GVCN lớp. */
    skill: c.topic === 'tong_hop' ? undefined : c.topic ?? undefined,
  };
}
/**
 * Rà chặn 03/12 (PTA ②, ⑬ "việc hiện ở ai thì người đó làm được"): MỘT hàm "sửa được Case" — quyền theo kỹ năng (`SOS_EDIT`) HOẶC chính
 * NGƯỜI PHỤ TRÁCH Case (`owner_user_id` → `nguoiGiu` của `sosEditCtx`; vd GVCN lớp thường không phân kỹ năng giữ Case Writing).
 * N219 A2 (thay "quyền xem thật của lớp" + nhánh N140 `coVaiPhu`): người phụ trách chỉ cần còn vai ở chi nhánh — em đã rời lớp / lớp cũ kết thúc vẫn làm được.
 * Cờ `canEdit` của web và mọi đường ghi Case đi qua đây (không lệch "nút hiện mà lưu 403").
 */
/**
 * N140 (chủ SP 06/12, spec A T08): Case đang GIỮ ở GV cũ (`henChuyenCase`, chủ vẫn là người giữ) — người khác chỉ XEM tới khi thả (GV lớp mới chưa làm việc
 * của Case cũ); Quản lý duyệt (`CASE_APPROVE`) vẫn làm được. 0 câu khi đã nhớ trong request (`caseDangGiu`).
 */
function giuNguoiKhac(p: Principal, caseId: number | null | undefined, c: { class_id?: number | null; eff_student_id?: number | null; owner_user_id?: number | null }): boolean {
  if (caseId == null) return false;
  const giu = caseDangGiu();
  /* PR-A2: Case chờ người nhận chọn (`cho_nhan`) — GV cũ đã xong, người nhận chưa Tiếp tục: không ai sửa (trừ Quản lý duyệt) tới lúc chọn. */
  const u = giu.choNhan.has(caseId) ? -1 : giu.theoCase.get(caseId);
  return u !== undefined && u !== p.userId && (u === -1 || c.owner_user_id === undefined || c.owner_user_id === u)
    && !can(p, PERMISSIONS.CASE_APPROVE, ctxLopNhan(c.eff_student_id));   // rà #2689 (3): theo lớp em đang học
}
type CaseQuyen = { id?: number; class_id?: number | null; eff_student_id?: number | null; topic?: string | null; owner_user_id?: number | null;
  /** Lộ trình của Case. Thiếu = coi như lộ trình đang học: không mở quyền lớp cũ. */ eff_cycle_id?: number | null };
/**
 * N363 (chủ SP 23/12 "Cho sửa"): Case của lộ trình ĐÃ KẾT THÚC — GV đúng môn (Case Tổng hợp: GVCN) đang dạy lớp cuối của lộ trình đó sửa được khi còn XEM được Case.
 * Phân công thật (`khongQuyenTam`); không đổi người phụ trách, việc, chuông, `CASE_CLOSE`. Chỉ hỏi sau khi quyền thường không cho; lớp cuối nhớ theo lộ trình trong request.
 */
function suaDuocCaseLtCu(p: Principal, c: CaseQuyen): boolean {
  const lt = c.eff_cycle_id;
  if (lt == null || !loTrinhDaDong(lt)) return false;
  const lop = nho(`lop-cuoi-lt:${lt}`, () => lopCuoiCuaLoTrinh(lt));
  return lop != null && can(khongQuyenTam(p), PERMISSIONS.SOS_EDIT, { classId: lop, skill: sosEditCtx(c).skill })
    && can(boVaiBpxl(p), PERMISSIONS.ATTEMPT_VIEW, { classId: c.class_id, studentId: c.eff_student_id });
}
export function suaDuocCase(p: Principal, c: CaseQuyen): boolean {
  if (giuNguoiKhac(p, c.id, c)) return false;
  /* Đợt 3 (N287 ③, chủ SP ①): người phụ trách Case (Head giao — kể cả GV chi nhánh khác) làm được Case khi còn vai có `sos.edit` ở BẤT KÌ chi nhánh nào
     (mất vai → Head làm thay như cũ, rà A2). 0 câu. */
  if (c.owner_user_id != null && c.owner_user_id === p.userId && p.grants.some((g) => g.permissions.has(PERMISSIONS.SOS_EDIT))) return true;
  /* rà A2 (2): người GIỮ Case (N140) làm được ⇔ còn làm theo CÙNG điều kiện Head làm thay (`giuMatVai` — `GIU_CON_LAM_SQL`): mất vai thì Head làm, không kẹt hai phía. */
  if (c.id != null && caseDangGiu().theoCase.get(c.id) === p.userId && !can(p, PERMISSIONS.CASE_APPROVE, ctxLopNhan(c.eff_student_id))) return !giuMatVai().has(c.id);
  return can(p, PERMISSIONS.SOS_EDIT, sosEditCtx(c)) || suaDuocCaseLtCu(p, c);
}
/** N272 a9: người phụ trách Case còn làm được Case (`suaDuocCase`) — sửa được lần ghi Kết quả PA người khác (Head) ghi thay. */
const laPhuTrachCase = (p: Principal, c: Parameters<typeof suaDuocCase>[1]): boolean => c.owner_user_id === p.userId && suaDuocCase(p, c);
/** Như `require_(SOS_EDIT)` nhưng theo `suaDuocCase` — câu lỗi + gợi ý quyền giữ nguyên. */
function requireSuaCase(p: Principal, c: Parameters<typeof suaDuocCase>[1], message: string): void {
  if (suaDuocCase(p, c)) return;
  if (giuNguoiKhac(p, c.id, c)) throw forbidden(message);   // N140: Case đang giữ ở GV cũ — `require_` dưới chỉ xét vai, không biết giữ
  require_(p, PERMISSIONS.SOS_EDIT, sosEditCtx(c), message);
}

/**
 * V5 SV-SO1: ngữ cảnh `SOS_EDIT` của NHIỀU Case một lần (Công việc "Làm thay") — cùng lớp (`loadCase`: lớp em đang học, không thì lớp của lượt) và
 * cùng `sosEditCtx`, không hỏi lẻ từng Case. Case không tìm thấy → không có trong Map.
 */
export function ctxSuaCaseNhieu(caseIds: readonly number[], coSan?: readonly any[]): Map<number, ReturnType<typeof sosEditCtx>> {
  const out = new Map<number, ReturnType<typeof sosEditCtx>>();
  /* TL-VIEC: dòng Case mở Công việc đã đọc (`napCaseMo` — cùng cột) khỏi đọc lại; id ngoài tập (Case đã xong) đọc như cũ. */
  const conLai = new Set(caseIds);
  for (const c of coSan ?? []) if (conLai.delete(c.id)) out.set(c.id, sosEditCtx({ ...c, class_id: c.current_class_id ?? c.attempt_class_id ?? null }));
  theoLo([...conLai], (lo, ph) => {
    for (const c of db().prepare(
      `SELECT sc.id, sc.topic, COALESCE(sc.student_id, a.student_id) AS eff_student_id, a.class_id AS attempt_class_id,
              (SELECT e.class_id FROM enrollments e
                WHERE e.student_id = COALESCE(sc.student_id, a.student_id) AND e.status = 'active'
                ORDER BY e.id DESC LIMIT 1) AS current_class_id
         FROM sos_cases sc LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
        WHERE sc.id IN (${ph})`).all(...lo) as any[]) {
      out.set(c.id, sosEditCtx({ ...c, class_id: c.current_class_id ?? c.attempt_class_id ?? null }));
    }
  });
  return out;
}

/**
 * QUYỀN CỦA MỘT CASE, cho module khác hỏi (kho tệp) thay vì tự dựng lại ngữ cảnh quyền — đúng bài học AUTH-01: mỗi nơi
 * tự viết `can(...)` một kiểu là cách sinh ra lỗi quyền. Xem = quyền xem Case; sửa = `SOS_EDIT` theo đúng kỹ năng (C02).
 */
/** Case đã rút vì điểm nguồn được sửa/huỷ — `retireCaseForCorrectedScore` ghi `outcome_note` bắt đầu bằng `SIGNAL_WITHDRAW_SCORE_FIXED`. */
const laRutSuaDiem = (c: { status?: string; outcome_note?: string | null }) =>
  c.status === 'done' && String(c.outcome_note ?? '').startsWith(SIGNAL_WITHDRAW_SCORE_FIXED);

export function caseAccess(caseId: number) {
  const c = loadCase(caseId);
  return {
    /* BPXL-1 (N57): BPXL không xem Case — bỏ grant BPXL (vai khác của tài khoản giữ nguyên). */
    requireView: (p: Principal, message: string) =>
      require_(boVaiBpxl(p), PERMISSIONS.ATTEMPT_VIEW, { classId: c.class_id, studentId: c.eff_student_id }, message),
    requireEdit: (p: Principal, message: string) => requireSuaCase(p, c, message),
    /** Ngữ cảnh quyền của Case (lớp, học viên, kỹ năng) — cho `cases/boTro.ts` hỏi quyền mà không dựng lại (AUTH-01). */
    ctx: sosEditCtx(c),
    /** PR-LUI-a2: người tạo Case — đính kèm được vào Case mình tạo (kể cả GVCN tạo Case môn không dạy). */
    reportedBy: (c.reported_by ?? null) as number | null,
    topic: (c.topic ?? null) as string | null,
  };
}

/**
 * Ai làm được "Xác nhận Case" Progress — người sửa được Case (GV kỹ năng đó, người phụ trách, QL). PR-64 (a8, chủ SP 17/12): GVCN KHÔNG xác nhận Case kỹ năng
 * của GV khác (bỏ vế "GVCN lớp đang học" của OV-12c). Một hàm cho máy chủ (`xacNhanCase`), Công việc (`cause`) và cờ nút.
 */
export function coTheXacNhanCase(p: Principal, caseId: number): boolean {
  return suaDuocCase(p, loadCase(caseId));
}
/** Vế GVCN của luật trên — không đọc DB (danh sách Công việc / bảng kỹ năng đã có lớp đang học của từng dòng). */
export const laGvcnLopDangHoc = (p: Principal, lopDangHoc: number | null | undefined) => !!lopDangHoc && isCoreTeacherOf(p, lopDangHoc);

// ---------------------------------------------------------------- giáo viên báo vấn đề

/**
 * GIÁO VIÊN BÁO VẤN ĐỀ — không cần chờ Mock, không tạo bài đánh giá giả.
 *
 * `sos_level` để NULL: SOS 1/2/3 là số kỹ năng dưới kỳ vọng ở một bài, giáo viên không có
 * bài nào để đếm. Mức độ gấp là một thang riêng, ghi ở `urgency`.
 *
 * Chống trùng bằng `idempotency_key`: bấm hai lần hoặc thử lại sau lỗi mạng chỉ ra một case.
 */
/** Case đã tạo bằng khoá chống gửi đôi này (`sos_cases.idempotency_key`, UNIQUE) — chung cho Báo vấn đề và Nhập bù (PR-Dọn Q3). */
function caseDaCoTheoKhoa(key: string | null | undefined): number | null {
  if (!key) return null;
  return (db().prepare('SELECT id FROM sos_cases WHERE idempotency_key = ?').get(key) as any)?.id ?? null;
}

export function reportIssue(p: Principal, input: {
  studentId: number;
  cycleId?: number | null;
  /** Tên Case do người tạo đặt (mục 7.3). Chỉ Case tạo tay mới có. */
  title?: string | null;
  /** "Mô tả" — trước vòng 5 ô này tên là "Chuyện gì đang xảy ra". */
  summary: string;
  urgency?: string;
  /** Một trong năm ô L·R·W1·W2·S. */
  topic?: string | null;
  primaryCode?: string | null;
  secondaryCodes?: string[];
  /**
   * BỎ TỪ VÒNG 7 (mục 6.3): "Ghi chú" trùng việc với "Mô tả".
   *
   * Hai ô cùng hỏi một chuyện thì người dùng phải tự chia đôi câu chuyện của mình, và người
   * đọc sau phải ghép lại. Cột vẫn còn trong database để đọc dữ liệu cũ; đường ghi mới đã
   * đóng — truyền vào đây cũng không được lưu.
   */
  note?: string | null;
  observation?: string | null;
  detectedAt?: string | null;
  idempotencyKey?: string;
  /** Người dùng đã thấy cảnh báo Case trùng và chọn "Ghi vào Case đang có". */
  mergeIntoExisting?: boolean;
  /** Người dùng đã thấy cảnh báo và chọn "Đây là vấn đề khác, mở Case riêng". */
  parallel?: boolean;
  /** Người phụ trách chính. Bỏ trống thì hệ thống gợi ý theo phân công của lớp. */
  ownerUserId?: number | null;
  /**
   * NHẬP BÙ MỘT CASE ĐÃ XONG TỪ LÂU (PR-C Task 3, mục 10.3–10.4) — cờ chảy suốt cả chuỗi
   * `reportIssue` → `recordIntervention` → `closeCaseOutcome`.
   *
   * Ba việc khác hẳn đường thường khi cờ này bật:
   *   · `origin_kind = 'backfill'` thay vì `'teacher_report'` — chốt 7, phân biệt được ghi
   *     tại chỗ với nhớ lại rồi điền.
   *   · KHÔNG có `follow_until` (chốt 2) — Case nhập bù không có hạn nào, vì nó là chuyện đã xảy ra, không phải một nghĩa vụ
   *     đang chạy.
   */
  backfill?: boolean;
  /** CASE-NHIEU (`reportIssues`): "mở riêng" vẫn bị chặn khi kỹ năng có Case chờ xác nhận. Đường một kỹ năng giữ như cũ (seed dựng Case song song). */
  kiemChoXacNhan?: boolean;
}) {
  const conn = db();
  const student = conn.prepare('SELECT * FROM students WHERE id = ?').get(input.studentId) as any;
  if (!student) throw notFound('Không tìm thấy học viên');

  const enr = conn
    .prepare(`SELECT class_id FROM enrollments WHERE student_id = ? AND status='active' ORDER BY id DESC LIMIT 1`)
    .get(input.studentId) as any;
  const classId = enr?.class_id ?? null;

  /*
   * Quyền BÁO vấn đề đi theo phạm vi chăm sóc hiện tại, không theo kỹ năng: một giáo viên
   * Listening vẫn được báo "em này hay nghỉ học". Nhưng báo được KHÔNG có nghĩa là được
   * ghi điểm kỹ năng khác — đó là hai quyền riêng.
   */
  require_(p, PERMISSIONS.SOS_REPORT, { classId, studentId: input.studentId },
    'Bạn chỉ báo được vấn đề của học viên trong phạm vi mình phụ trách.');

  /*
   * BỐN TRƯỜNG BẮT BUỘC (mục 6.3): tên, mô tả, mức độ, phân loại.
   *
   * Ba trong bốn cái đó trước đây không bắt buộc, và hệ quả rất cụ thể: hồ sơ đầy những
   * Case tên "Reading dưới kỳ vọng" do máy đặt, mô tả trống, phân loại "Chưa rõ" — mở ra
   * không biết em vướng gì, và không bảng tổng hợp nào đếm được.
   */
  /* PR-Dọn (Q4, quét #24): tên ≤ 200, mô tả ≤ 2 000 ký tự. */
  /* CASE-NHIEU: "Ghi vào Case đang có" không đặt tên mới (05 mục 7.1b) — tên khi đó kiểm sau, chỉ khi không có Case để ghi vào. */
  const title = chuTuDo(input.title, 'Tên Case', 200) ?? '';
  const thieuTen = title.length < 6;
  if (thieuTen && !input.mergeIntoExisting) {
    throw badRequest('Đặt tên cho Case — một câu ngắn nói đúng vấn đề, ví dụ '
      + '"Reading: chưa xử lý được dạng True/False/Not Given".');
  }
  const summary = gonMau(chuTuDo(input.summary, 'Mô tả', TRAN_CHU.moTaCase) ?? '', MAU_MO_TA_CASE);   // N35
  if (chuThat(summary, MAU_MO_TA_CASE).length < CHU_TOI_THIEU_CASE) {   // #4: ngưỡng chung (trước 15)
    throw badRequest('Cần mô tả vấn đề cụ thể hơn: HV sai ở đâu, sai như thế nào.');
  }

  /* Hai mức, không ba: `attention` (hiện là "Bình thường" từ 21/09/2026 — chỉ đổi chữ, mã giữ nguyên) và `urgent` (Gấp). Không chọn thì là `attention`. */
  if (input.urgency && !(URGENCY_LEVELS as readonly string[]).includes(input.urgency)) {
    throw badRequest('Mức độ chỉ còn hai bậc: Bình thường hoặc Gấp.');
  }
  const urgency = input.urgency ?? DEFAULT_URGENCY;
  const detectedAt = input.detectedAt ?? demoToday();
  if (!isIsoDate(detectedAt)) throw badRequest('Ngày phát hiện không hợp lệ.');
  if (detectedAt > demoToday()) throw badRequest('Ngày phát hiện không được ở tương lai.');   // PR-Dọn (quét #19)
  const key = input.idempotencyKey?.trim() || null;
  const daCo = caseDaCoTheoKhoa(key);
  if (daCo) return caseDetail(p, daCo);

  /* Lộ trình: gửi rõ thì dùng; không thì lộ trình đang mở. (PR-LT2a: không còn Case tạo từ tín hiệu — Giữa khoá tự tạo Case.) */
  const wantedCycleId = input.cycleId ?? null;
  const cycle = wantedCycleId
    ? (conn.prepare('SELECT * FROM learning_cycles WHERE id = ? AND student_id = ?')
        .get(wantedCycleId, input.studentId) as any)
    : currentCycle(input.studentId);
  if (wantedCycleId && !cycle) throw badRequest('Lộ trình không thuộc học viên này.');

  /*
   * MỌI VẤN ĐỀ PHẢI CÓ CHỖ CẤT. Năm ô FT (L · R · W1 · W2 · S); lớp thường có thêm MỘT môn Writing (`writing`) — nửa máy chủ của F07,
   * để tín hiệu Writing lớp thường "Tạo Case" được (plan PR-S1 Q5). FT không có Case "Writing chung".
   */
  const topic = (input.topic ?? '').trim() || null;
  if (!topic) {
    throw badRequest('Chọn kỹ năng: Listening, Reading, Writing Task 1, Writing Task 2 hay Speaking.');
  }
  const ratioForTopics = !!(cycle && isRatioCycle(cycle));
  /* T57: chương trình của lộ trình quyết định bộ chủ đề (Pre FOU "Tổng hợp") và bộ nguyên nhân (FOU G+V / P). */
  const ctCuaCase: string | null = cycle ? cycle.programme_code ?? programmeCodeOfCycle(cycle.id) : null;
  const allowedTopics: readonly string[] = !ratioForTopics ? ENTRY_SKILLS
    : programmeOf(ctCuaCase) === 'PREFOU' ? caseTopicsFor(true, ctCuaCase)          // Pre FOU chỉ "Tổng hợp" (PF6)
    : [...new Set([...caseTopicsFor(true, ctCuaCase, programmeByCode(ctCuaCase)?.skills), ...ENTRY_SKILLS])];
  if (!allowedTopics.includes(topic)) throw loi(400, 'Chủ đề không hợp lệ: {topic}', { topic });

  /*
   * CẢNH BÁO CASE TRÙNG (mục 7.13).
   *
   * Hạng mục này đã có Case chưa xong thì mở thêm một cái nữa hiếm khi đúng: hai Case song
   * song cho cùng một môn nghĩa là hai người cùng theo dõi mà không ai thấy việc của người
   * kia. Nên mặc định GHI VÀO CASE ĐANG CÓ; mở riêng vẫn được nhưng phải là quyết định có
   * ý thức — giao diện hỏi trước, và người dùng gửi lại kèm `parallel: true`.
   *
   * Kiểm ở đây chứ không chỉ dựa vào chỉ mục duy nhất: chỉ mục chỉ biết chặn, không nói
   * được cho người dùng biết Case đang vướng là Case nào.
   */
  /*
   * PHÂN LOẠI BẮT BUỘC, và không có lối thoát "Chưa rõ" (mục 6.3).
   *
   * Chọn "Khác" thì được, nhưng lúc đó phải ghi rõ "Khác" là gì (ô Ghi rõ, T13) — nếu không,
   * "Khác" trở thành đúng cái ô "Chưa rõ" vừa bị bỏ, chỉ khác tên.
   */
  const allowed = issuesForTopic(topic, ctCuaCase).map((i) => i.code);
  const primaryCode = (input.primaryCode ?? '').trim();
  if (!primaryCode) throw badRequest('Chọn nhóm nguyên nhân — đây là căn cứ để tổng hợp về sau.');
  /* N126 ⑳: Tạo Case chọn được NHIỀU nhóm như Mô tả / Xác nhận Case — nhóm đầu = chính, còn lại = phụ (cùng bộ của kỹ năng, bỏ trùng). */
  const nhomPhu = [...new Set((Array.isArray(input.secondaryCodes) ? input.secondaryCodes : []).map((x) => String(x ?? '').trim()))]
    .filter((x) => x && x !== primaryCode);
  if (![primaryCode, ...nhomPhu].every((x) => allowed.includes(x))) {
    throw loi(400, 'Phân loại đã chọn không thuộc bộ phân loại của {chuDe}.', { chuDe: caseTopicLabel(topic, ctCuaCase) }, DANH_MUC_DOI);
  }
  /* T13: "Khác" cần ô Ghi rõ ≥ 3 ký tự, lưu ở `case_issues.observation` (Q9). Luật cũ "mô tả ≥ 30 ký tự" đã bỏ. */
  if (laKhac(primaryCode)) {
    const sai = kiemGhiRoKhac(input.observation);
    if (sai) throw loi(400, 'Phân loại "Khác": {loi}.', { loi: sai });
  }

  const category = categoryOf(topic);

  /* CASE-NHIEU: lô (`kiemChoXacNhan`) tra Case đang có KỂ CẢ khi "mở riêng" — "mở riêng" không lách được luật Case chờ xác nhận (K3-23) ngay dưới. */
  const dedupKey = caseDedupKey({
    category, studentId: input.studentId, cycleId: cycle?.id ?? null, parallel: input.parallel && !input.kiemChoXacNhan,
  });
  const caCu = dedupKey
    ? (conn.prepare(`SELECT * FROM sos_cases WHERE dedup_key = ? AND status != 'done'`).get(dedupKey) as any)
    : null;
  /* PR-DEPLOY (0b-3 · R5-5): Case MỞ Ở CHƯƠNG TRÌNH KHÁC (FOU "G+V" của em đã lên BE) không phải "Case đang có" của hạng mục này — báo mới mở Case mới, Case cũ nhả khoá ở bước ghi. */
  const caChuongTrinhKhac = !!caCu && caseKhacChuongTrinh(caCu, chuongTrinhCuaLop(activeClassOf(input.studentId)));
  const existing = caChuongTrinhKhac ? null : caCu;

  /* PR-SOS K3-23 (M4): Case SOS cùng kỹ năng đang chờ (Xác nhận Case / Mô tả Case MT) → không gộp, không mở song song — làm ở Case đó. */
  const stCu = existing ? sosCaseState(existing.id) : null;
  if (existing && (stCu!.awaitingCause || stCu!.choNhanXet)) {
    const mt = existing.attempt_id
      ? (conn.prepare('SELECT attempt_no FROM assessment_attempts WHERE id = ?').get(existing.attempt_id) as any)?.attempt_no ?? null : null;
    const nhan = [mt ? `MT${mt}` : null, existing.sos_level ? `SOS ${existing.sos_level}` : null].filter(Boolean).join(' · ');
    throw loi(400, stCu!.choNhanXet ? '{chuDe} đang có Case chờ mô tả{nhan} — mở Case để ghi mô tả.' : '{chuDe} đang có Case chờ xác nhận{nhan} — mở Case để xác nhận.',
      { chuDe: caseTopicLabel(existing.topic ?? topic, ctCuaCase), nhan: nhan ? ` (${nhan})` : '' },
      { caseChoNguyenNhan: { id: existing.id } },
    );
  }

  if (existing && !input.mergeIntoExisting && !input.parallel) {
    /*
     * Kèm đủ dữ liệu để giao diện dựng pop-up hai lựa chọn mà không phải hỏi lại máy chủ
     * lần nữa — người dùng đang dở tay gõ, không nên bắt chờ thêm một vòng mạng.
     */
    throw loi(400, 'Học viên này đang có case "{ten}" chưa xử lý xong ở hạng mục {hangMuc}.', { ten: caseTitleOf(existing), hangMuc: caseCategoryLabel(category) },
      {
        duplicateCase: {
          id: existing.id,
          title: caseTitleOf(existing),
          category,
          categoryLabel: caseCategoryLabel(category),
          detectedAt: existing.detected_at,
          status: existing.status,
          interventionCount: (conn
            .prepare('SELECT COUNT(*) n FROM case_interventions WHERE case_id = ?')
            .get(existing.id) as any).n,
        },
      },
    );
  }

  if (thieuTen && !existing) {
    throw badRequest('Đặt tên cho Case — một câu ngắn nói đúng vấn đề, ví dụ '
      + '"Reading: chưa xử lý được dạng True/False/Not Given".');
  }

  if (existing && input.mergeIntoExisting) {
    /* CASE-NHIEU: gửi lại cùng khoá (mạng đứt sau khi đã lưu) → không ghi chữ lần hai. Khoá nằm ở audit vì Case đang có đã có khoá riêng. */
    if (key && conn.prepare(`SELECT 1 FROM audit_logs WHERE entity_type = 'sos_case' AND action = 'case.report.merge' AND entity_id = ? AND after_json LIKE ?`)
      .get(existing.id, `%"khoa":${JSON.stringify(key)}%`)) return caseDetail(p, existing.id);
    /* "Ghi vào Case đang có" — thêm chữ của người báo, không tạo bản ghi thứ hai. */
    return tx(() => {
      conn
        .prepare(
          `UPDATE sos_cases
              SET note = TRIM(COALESCE(note || ' · ', '') || ?),
                  urgency = CASE WHEN ? = 'urgent' THEN 'urgent' ELSE urgency END,
                  updated_at = ?
            WHERE id = ?`,
        )
        .run(summary, urgency, nowIso(), existing.id);
      addIssues(existing.id, p.userId, { ...input, topic, secondaryCodes: nhomPhu });
      addJourney({
        studentId: input.studentId, cycleId: cycle?.id ?? null,
        eventType: 'case_opened', eventDate: detectedAt,
        title: 'Giáo viên ghi thêm vào Case đang có', detail: summary,
        refTable: 'sos_cases', refId: existing.id, createdBy: p.userId,
        dedupKey: `case_note:${existing.id}:${detectedAt}:${summary.slice(0, 20)}`,
      });
      writeAudit({ actorUserId: p.userId, action: 'case.report.merge', entityType: 'sos_case',
        entityId: existing.id, entityLabel: `${student.student_code} · ${summary.slice(0, 40)}`,
        after: { mergedInto: existing.id, khoa: key } });
      return caseDetail(p, existing.id);
    });
  }

  return tx(() => {
    /*
     * CASE CŨ ĐÃ ĐÓNG NHẢ KHOÁ CHỐNG TRÙNG RA (mục 6.2 · 7.5).
     *
     * Khoá `(học viên, lộ trình, hạng mục)` luôn thuộc về Case ĐANG MỞ của hạng mục đó. Một
     * Case đã chốt kết thúc mà vẫn giữ khoá thì hạng mục ấy bị khoá vĩnh viễn: vấn đề tái
     * diễn sau đó không mở được Case mới.
     *
     * Nhả khoá KHÔNG đụng gì tới nội dung Case cũ — kết luận, phương án và lịch sử của nó
     * giữ nguyên. Việc nối Case mới vào Case cũ do đường tín hiệu lo, vì chỉ ở đó mới biết
     * đây là tái diễn hay là một vấn đề khác.
     */
    if (dedupKey && !input.parallel) {
      conn.prepare(`UPDATE sos_cases SET dedup_key = NULL, updated_at = ? WHERE dedup_key = ? AND (status = 'done' OR id = ?)`)
        .run(nowIso(), dedupKey, caChuongTrinhKhac ? caCu.id : 0);
    }
    const chuCase = input.ownerUserId ?? suggestCaseOwner({ classId, category });
    const info = conn
      .prepare(
        `INSERT INTO sos_cases (attempt_id, student_id, cycle_id, topic, category, origin_kind,
                                detected_at, reported_by, title, summary, urgency, sos_level, status,
                                note, idempotency_key, dedup_key, parallel, owner_user_id, created_at)
         VALUES (NULL, ?,?,?,?, ?, ?,?,?,?,?, NULL, 'open', ?,?,?,?,?,?)`,
      )
      .run(input.studentId, cycle?.id ?? null, topic, category,
           input.backfill ? 'backfill' : 'teacher_report',
           detectedAt, p.userId, title, summary, urgency,
           null, key,
           input.parallel ? null : dedupKey, input.parallel ? 1 : 0,
           /*
            * NGƯỜI BÁO KHÔNG MẶC NHIÊN LÀ NGƯỜI PHỤ TRÁCH (mục 2.3). Quản lý hoặc người nhập
            * hộ mở Case rất thường xuyên; gán họ làm người phụ trách là ghi sai trách nhiệm.
            * Ai báo thì lưu ở `reported_by`, còn đây là gợi ý theo phân công.
            */
           chuCase,
           nowNghiepVu());
    const caseId = Number(info.lastInsertRowid);

    /*
     * KHÔNG ghi một mốc "Mở Case" ở đây (mục 7.6).
     *
     * Ngày mở và người tạo đã nằm ở đầu Case; thêm một node "Mở Case" vào dòng thời gian
     * nội bộ là lặp lại đúng thông tin đó và đẩy những mốc có nghĩa — hỗ trợ đã làm, kết
     * quả sau hỗ trợ — xuống dưới. Hành trình học tập của TOÀN học viên vẫn có mốc "phát
     * sinh Case" (`addJourney` ngay dưới), vì ở đó nó thật sự là một mốc.
     */

    addIssues(caseId, p.userId, { ...input, topic, primaryCode, secondaryCodes: nhomPhu });

    addJourney({
      studentId: input.studentId, cycleId: cycle?.id ?? null,
      eventType: 'case_opened', eventDate: detectedAt,
      title: `${input.backfill ? '(nhập bù) ' : ''}Giáo viên ghi nhận vấn đề${input.primaryCode ? `: ${issueLabel(input.primaryCode, null, ctCuaCase)}` : ''}`,
      detail: summary,
      refTable: 'sos_cases', refId: caseId, createdBy: p.userId,
      dedupKey: `case_open:${caseId}`,
    });
    /* SL1 (02 4.7 C23): Case tạo tay cho kỹ năng người khác phụ trách → chuông Cần làm của người phụ trách (như Rb §20.11 "Case SOS mới"). */
    if (chuCase && chuCase !== p.userId && !input.backfill) {
      notify({ nhom: 'viec', userId: chuCase, kind: 'case_giao', title: `Thêm PA · Case ${caseTopicLabel(topic, ctCuaCase)} · ${student.full_name}`, body: summary.slice(0, 120),
        entityType: 'sos_case', entityId: caseId, dedupKey: `case_giao:${caseId}`, han: xuLyCaseMany([caseId], demoToday()).get(caseId)?.han ?? null });
    }
    writeAudit({ actorUserId: p.userId, action: input.backfill ? 'case.backfill' : 'case.report',
      entityType: 'sos_case', entityId: caseId,
      entityLabel: `${student.student_code} · ${summary.slice(0, 40)}`, after: { urgency, detectedAt } });
    return caseDetail(p, caseId);
  });
}

/**
 * TẠO CASE NHIỀU KỸ NĂNG MỘT LẦN (CASE-NHIEU · 05 mục 7.1b · 02 B16, C21).
 *
 * Mỗi kỹ năng vẫn MỘT Case độc lập — gọi đúng `reportIssue` n lần (cùng luật, cùng người phụ trách, cùng hạn), trong MỘT giao dịch:
 * một thẻ sai / mất quyền / Case chờ xác nhận → không Case nào được lưu, lỗi mang `details.kyNang` để form chỉ đúng thẻ.
 * Khoá gửi đôi theo lô + kỹ năng (`{khoá}:{kỹ năng}`): gửi lại sau mạng đứt trả đúng các Case đã có.
 */
export function reportIssues(p: Principal, input: {
  studentId: number; cycleId?: number | null; urgency?: string; detectedAt?: string | null; idempotencyKey?: string;
  kyNang: { topic: string; primaryCode?: string | null; secondaryCodes?: string[] | null; observation?: string | null; title?: string | null; summary: string;
    /** Kỹ năng đã có Case mở cùng hạng mục: người dùng chọn trước khi gửi (mục 7.13). */
    gop?: 'ghi-vao' | 'rieng' | null }[];
}) {
  const ds = input.kyNang;
  /* Trần = số kỹ năng nhiều nhất của một chương trình (FT: L · R · W1 · W2 · S); `reportIssue` vẫn kiểm từng kỹ năng thuộc chương trình của em. */
  if (!Array.isArray(ds) || !ds.length || ds.length > caseTopicsFor(true, null).length) throw badRequest('Chọn từ 1 đến 5 kỹ năng.');
  if (ds.some((k) => !k || typeof k.topic !== 'string') || new Set(ds.map((k) => k.topic)).size !== ds.length) {
    throw badRequest('Mỗi kỹ năng chỉ một thẻ.');
  }
  const khoa = input.idempotencyKey?.trim() || null;
  return tx(() => ({
    cases: ds.map((k) => {
      const khoaKn = khoa ? `${khoa}:${k.topic}` : undefined;
      try {
        const c = reportIssue(p, {
          studentId: input.studentId, cycleId: input.cycleId, urgency: input.urgency, detectedAt: input.detectedAt,
          topic: k.topic, primaryCode: k.primaryCode, secondaryCodes: k.secondaryCodes ?? undefined, observation: k.observation, title: k.title, summary: k.summary,
          mergeIntoExisting: k.gop === 'ghi-vao', parallel: k.gop === 'rieng', kiemChoXacNhan: true, idempotencyKey: khoaKn,
        }) as any;
        /* Ghi vào = Case trả về không phải Case mang khoá của thẻ này (`gop: 'ghi-vao'` mà Case cũ vừa đóng thì `reportIssue` mở Case mới). */
        const gop = k.gop === 'ghi-vao' && caseDaCoTheoKhoa(khoaKn) !== c.id;
        return { id: c.id as number, title: c.title as string, topic: k.topic, gop,
          /* Người tạo đính kèm được vào Case mình vừa tạo; ghi vào Case đang có thì theo quyền sửa Case đó. */
          canEdit: !!c.viewer?.canEdit || !gop, viecTiep: c.viecTiep ?? null };
      } catch (e) {
        if (e instanceof HttpError) e.details = { ...(e.details as object ?? {}), kyNang: k.topic };
        throw e;
      }
    }),
  }));
}

/**
 * CHỦ ĐỀ CASE MỞ ĐƯỢC CHO MỘT HỌC VIÊN (F07) — máy chủ và form (`QuickReport.tsx`) đọc CÙNG một bộ.
 *
 * Lớp thường có bốn ô L · R · W · S; Fast Track có năm ô L · R · W1 · W2 · S — đúng bộ mà `reportIssue` đã chấp nhận
 * (Q8), rút về một hàm để form không phải tự đoán lại chương trình của em.
 */
export function caseTopicsOf(p: Principal, studentId: number, cycleId?: number | null) {
  const conn = db();
  const student = conn.prepare('SELECT * FROM students WHERE id = ?').get(studentId) as any;
  if (!student) throw notFound('Không tìm thấy học viên');
  const enr = conn
    .prepare(`SELECT class_id FROM enrollments WHERE student_id = ? AND status='active' ORDER BY id DESC LIMIT 1`)
    .get(studentId) as any;
  require_(boVaiBpxl(p), PERMISSIONS.ATTEMPT_VIEW, { classId: enr?.class_id ?? null, studentId },   // RA-2511 (N57): BPXL không xem Case — form "+ Case"
    'Bạn không có quyền xem học viên này.');
  const cycle = cycleId
    ? (conn.prepare('SELECT * FROM learning_cycles WHERE id = ? AND student_id = ?').get(cycleId, studentId) as any)
    : currentCycle(studentId);
  const ratio = !!(cycle && isRatioCycle(cycle));
  const chuongTrinh: string | null = cycle ? cycle.programme_code ?? programmeCodeOfCycle(cycle.id) : null;
  /* PR-SOS (K3-23): kỹ năng đang có Case chờ xác nhận nguyên nhân — form "+ Case" chấm nhỏ nút đó và dẫn sang Xác nhận Case. */
  const mo = conn.prepare(`SELECT sc.id, sc.topic, sc.category, sc.sos_level, sc.title, sc.origin_kind, sc.kck, sc.detected_at, sc.dedup_key, sc.goc_programme_code,
        a.attempt_no, a.kind AS attempt_kind, a.class_id AS lop_bai, (SELECT COUNT(*) FROM case_interventions iv WHERE iv.case_id = sc.id) AS so_pa FROM sos_cases sc
      LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id WHERE sc.student_id = ? AND sc.status != 'done'`).all(studentId) as any[];
  const cho = new Set(awaitingCauseCaseIds(mo.map((c) => c.id as number)));
  const choNguyenNhan: Record<string, { caseId: number; mt: number | null; sos: number | null; dot: string | null }> = {};
  for (const c of mo) if (cho.has(c.id)) choNguyenNhan[c.topic ?? c.category] = { caseId: c.id, mt: c.attempt_no ?? null, sos: c.sos_level ?? null, dot: c.attempt_kind ? tenBaiLop(c.lop_bai, c.attempt_kind, c.attempt_no) ?? nhanDot(c.attempt_kind, c.attempt_no ?? null) : null };   // lớp thường: `Progress Test` thay `MT2` (T58)
  const topics = caseTopicsFor(ratio, chuongTrinh, programmeByCode(chuongTrinh)?.skills);
  /* OV-11d (HV-19): kỹ năng người xem ghi bù được ("Đã xong từ trước") — CÙNG quyền `recordIntervention` (`SOS_EDIT` theo kỹ năng, C02 giữ). */
  const ghiBuDuoc = topics.filter((t) => can(p, PERMISSIONS.SOS_EDIT, { classId: enr?.class_id ?? null, studentId, skill: t === 'tong_hop' ? undefined : t }));
  /*
   * CASE-NHIEU (05 mục 7.1b): Case mở CÙNG HẠNG MỤC của từng kỹ năng — đúng khoá trùng `reportIssue` dùng (`caseDedupKey`, bỏ Case chương trình
   * khác) — để form hỏi "Ghi vào / mở riêng" ngay khi chọn chip thay vì chờ lỗi 400. Kỹ năng chờ xác nhận đã ở `choNguyenNhan`.
   */
  const ctLop = chuongTrinhCuaLop(enr?.class_id ?? null);
  const dangMo: Record<string, { id: number; title: string; detectedAt: string; soPa: number }> = {};
  for (const k of topics) {
    if (choNguyenNhan[k]) continue;
    const khoa = caseDedupKey({ category: categoryOf(k), studentId, cycleId: cycle?.id ?? null });
    const c = khoa ? mo.find((x) => x.dedup_key === khoa && !caseKhacChuongTrinh(x, ctLop)) : null;
    if (c) dangMo[k] = { id: c.id, title: caseTitleOf(c), detectedAt: c.detected_at, soPa: c.so_pa };
  }
  const phuTrach = chuCaseTheoKyNang(enr?.class_id ?? null, topics);
  return { ratio, topics, chuongTrinh, choNguyenNhan, ghiBuDuoc, dangMo, phuTrach };
}

/**
 * Phân loại NGUYÊN NHÂN bên trong một vấn đề. Chủ đề (kỹ năng) nằm ở chính
 * bản ghi vấn đề; ở đây chỉ nói VÌ SAO, và đó là nhận định của người dạy.
 *
 * "Hoàn cảnh kèm theo" đã bỏ (owner chốt 10/09/2026) — thay bằng ô Ghi chú của vấn đề.
 */
export function addIssues(caseId: number, actor: number | null, input: {
  primaryCode?: string | null; secondaryCodes?: string[];
  topic?: string | null; observation?: string | null;
}) {
  const conn = db();
  const add = (code: string, role: string, obs?: string | null) => {
    if (!code) return;
    conn
      .prepare(
        `INSERT INTO case_issues (case_id, role, taxonomy_code, taxonomy_version, skill, observation, created_by, created_at)
         VALUES (?,?,?,?,?,?,?,?)`,
      )
      .run(caseId, role, code, pbNguyenNhan(), input.topic ?? null, obs ?? null, actor, nowIso());
  };
  if (input.primaryCode) add(input.primaryCode, 'primary', input.observation);
  for (const c of input.secondaryCodes ?? []) add(c, 'secondary', null);
  if (input.primaryCode) capNhatMoTaLuc(conn, caseId);   // XM-VIEC-DUNG-HAN b: ngày xong Xác nhận / Mô tả Case
}

// ---------------------------------------------------------------- tác động và xem lại

/**
 * Ghi một TÁC ĐỘNG. Một Case có nhiều tác động — đây là chỗ các cột cố định cũ không tả được.
 *
 * Người thực hiện tách khỏi người ghi nhận: CS trao đổi với phụ huynh, Admin ghi vào hệ
 * thống, thì phải giữ được cả hai. "Đã xong" bắt buộc có ngày thực tế; không có thì đó mới
 * chỉ là "đang thực hiện".
 */
export function recordIntervention(p: Principal, caseId: number, input: {
  /**
   * "Lùi lịch thi" phải nói rõ LÙI CÁI GÌ (mục 8.1): kế hoạch thi thật của em, hay một phần
   * thi trong đợt MT. Thiếu nó thì người duyệt không biết mình đang đồng ý với chuyện gì, và
   * mã cũ `reschedule_mt` có thể âm thầm sửa nhầm lịch.
   */
  rescheduleTarget?: string | null;
  kind: string; description?: string | null;
  /**
   * `performerSelf` là lời khai TƯỜNG MINH "việc này chính tôi làm". Có nó thì người thực
   * hiện là tài khoản đang đăng nhập. Không có nó thì hệ thống KHÔNG tự suy — người nhập
   * và người làm là hai vai khác nhau, và CS gọi phụ huynh thì người làm là CS chứ không
   * phải giáo viên đang gõ.
   */
  performerSelf?: boolean;
  performerUserId?: number | null; performerName?: string | null;
  /**
   * Giáo viên tự đánh dấu phương án này có cần Quản lý duyệt không. Cần thì nó ở trạng
   * thái ĐANG CHỜ và chưa được ghi là đã làm; không cần thì đi thẳng như trước.
   */
  needsApproval?: boolean;
  status?: string; plannedDate?: string | null; startedDate?: string | null;
  completedDate?: string | null; followupDue?: string | null;
  /** PA đề xuất "Khác" (`other_proposal`, T13): chữ ô Ghi rõ ≥ 3 ký tự — ghép vào đầu mô tả (không có cột riêng, Q9). */
  ghiRoKhac?: string | null;
  /** NHẬP BÙ (PR-C Task 3) — xem ghi chú đầy đủ ở `reportIssue`. Chảy tiếp từ đó. */
  backfill?: boolean;
  /** PA THAY THẾ (nhánh "propose" của Ghi kết quả, rà Dọn-a P2): không qua chặn bấm đúp — nếu không, PA mới trùng loại + mô tả với PA vừa ghi bị gộp và `superseded_by` trỏ về chính nó. */
  thayThe?: boolean;
  /** PR-GVa (F01 = D13): mã của MỘT lần mở form — gửi lại cùng mã trả Case với PA đã ghi, không ghi PA thứ hai. */
  idempotencyKey?: string | null;
  /** PR-PA (§8): Số buổi — chỉ Tutor / Tự học; trống được; số nguyên 1–60. */
  soBuoi?: unknown;
  /** OV-13b: "Đề xuất PA khác" — PA mới chờ duyệt thay PA mặc định `thayPaId` (`doiPa.ts` kiểm trước, kể cả quyền). */
  doiPa?: { thayPaId: number; lyDo: string; goc: { kind: string; chay: boolean }; followupId?: number | null };
}, opts: { daKiemQuyen?: boolean; khongTraCase?: boolean; /** Tên đang lưu của PA "Khác" vừa đảo (`suaKetQua`): giữ nguyên thì không kiểm độ dài. */ tenPaCu?: string | null } = {}) {
  const conn = db();
  const c = loadCase(caseId);
  if (!opts.daKiemQuyen) {
    requireSuaCase(p, c,
      'Bạn không có quyền ghi nhận hỗ trợ cho Case này.');
  }
  const stCase = sosCaseState(caseId);
  kiemCoMoTa(stCase);
  /* SOS-TAM-PA (chủ SP 11/11): Case tạm (SOS chưa chốt) thêm PA được — không hạn ghi kết quả tới khi chốt (`HAN_KQ_NGOAI_TAM`). */
  /* RKC-2a: Case đã hoàn thành → hỏi rồi Mở lại Case trong cùng giao dịch thêm PA. */
  const moLaiTruoc = c.status === 'done';
  if (moLaiTruoc && !coTheMoLaiCase(p, c)) throw forbidden(LY_DO_NHO_MO_LAI);
  if (moLaiTruoc) canXacNhan('Case đã chốt — mở lại Case rồi thêm PA?', undefined, 'Mở lại và lưu');
  /* PR-S3F #2: thẻ "Không cần theo dõi" đang chờ Quản lý duyệt → chưa thêm PA (duyệt xong PA mới thêm sẽ bị huỷ oan). */
  /* RKC-2b (PR-S3F #2 mở): chờ QL duyệt "Không cần theo dõi" → hỏi; đồng ý = rút đề nghị đó cùng giao dịch thêm PA (duyệt sau không huỷ oan PA mới). */
  const rutKtd = !!stCase.choDuyetKhongTheoDoi;
  if (rutKtd) canXacNhan(CAU_RUT_KTD, undefined, NUT_RUT_KTD);
  /* CAU-HINH-CASE-SOS: loại PA = mã cũ chỉ đọc hoặc mục CHƯA ẨN của cấu hình; PA Bổ trợ chỉ máy tạo (PR-LT2a). */
  const mucLoai = mucPaCua(input.kind);
  if ((SYSTEM_KINDS as readonly string[]).includes(input.kind) || (mucLoai ? mucLoai.an : !(INTERVENTION_KINDS as readonly string[]).includes(input.kind))) throw badRequest('Loại hỗ trợ không hợp lệ.', DANH_MUC_DOI);
  const status = input.status && (INTERVENTION_STATUSES as readonly string[]).includes(input.status)
    ? input.status : 'completed';
  for (const [d, label] of [[input.plannedDate, 'Ngày dự kiến'], [input.startedDate, 'Ngày bắt đầu'],
    [input.completedDate, 'Ngày hoàn thành']] as const) {   // PR-SOS Q28-4: `followupDue` không còn nhận
    if (d && !isIsoDate(d)) throw loi(400, '{label} không hợp lệ.', { label });
  }
  /*
   * MÔ TẢ NGẮN BẮT BUỘC (mục 8.2).
   *
   * Tên loại phương án không nói được gì: "Học tutor" không cho người đọc sau ba tuần biết
   * tutor dạy gì, bao nhiêu buổi, đến khi nào. Đó chính là thứ mà một lần cập nhật kết quả
   * cần để so.
   */
  const moTa = gonMau(chuTuDo(input.description, 'Mô tả ngắn', TRAN_CHU.noiDungPa) ?? '', MAU_NOI_DUNG_PA);   // N35: cùng trần với Sửa PA, Điều chỉnh, Xác nhận PA và ô nhập
  if (chuThat(moTa, MAU_NOI_DUNG_PA).length < CHU_TOI_THIEU_CASE) {
    throw loi(400, 'Mô tả ngắn phải nói rõ làm gì cho HV — ít nhất {n} ký tự.', { n: CHU_TOI_THIEU_CASE });
  }
  /* T13, Đợt 39b: PA đề xuất "Khác" cần Tên phương án 3 đến 40 ký tự; không có cột riêng nên ghép `{ghi rõ} — {mô tả}` (Q9). */
  if (input.kind === 'other_proposal') {
    const sai = kiemTenPa(input.ghiRoKhac, opts.tenPaCu);
    if (sai) throw loi(400, 'PA đề xuất "Khác": {loi}.', { loi: sai });
  }
  const description = ghepPa(input.kind, input.ghiRoKhac ?? '', moTa);
  /*
   * LÙI LỊCH THI PHẢI NÓI RÕ LÙI CÁI GÌ (mục 8.1).
   *
   * Người duyệt cần biết mình đang đồng ý dời kế hoạch thi thật của em, hay dời một phần
   * thi trong đợt MT — hai chuyện khác hẳn nhau về hệ quả.
   */
  let rescheduleTarget: RescheduleTarget | null = null;
  if (input.kind === 'reschedule_mt') {
    if (!input.rescheduleTarget
        || !(RESCHEDULE_TARGETS as readonly string[]).includes(input.rescheduleTarget)) {
      throw badRequest('Dời lịch thi thì phải chọn dời cái gì: '
        + RESCHEDULE_TARGETS.map((t) => RESCHEDULE_TARGET_LABEL[t]).join(' hoặc ') + '.');
    }
    rescheduleTarget = input.rescheduleTarget as RescheduleTarget;
  }
  /*
   * PHƯƠNG ÁN CẦN DUYỆT KHÔNG BAO GIỜ BẮT ĐẦU Ở TRẠNG THÁI ĐÃ LÀM (mục 7.7 [2]).
   * Gửi đi rồi thì nó đang CHỜ, và chu kỳ thực hiện chỉ chạy khi Quản lý duyệt.
   */
  const needsApprovalEarly = isProposalKind(input.kind) || !!input.needsApproval;
  const effStatus = needsApprovalEarly ? 'planned' : status;

  // "Đã xong" phải có ngày thực tế; nếu không thì nó mới là "đang thực hiện".
  if (effStatus === 'completed' && !input.completedDate && !input.startedDate) {
    throw badRequest('Ghi "đã xong" thì phải có ngày thực hiện. Chưa có ngày thì chọn "đang thực hiện".');
  }
  /*
   * NHẬP LỊCH SỬ "ĐÃ XONG" PHẢI LÀ NGÀY THẬT, KHÔNG PHẢI NGÀY MAI (mục 8.2).
   *
   * Một việc chưa xảy ra mà đã ghi là xong thì mọi thống kê "đã làm gì cho em" đều sai, và
   * không ai phát hiện ra vì nó nằm im trong quá khứ.
   */
  const today = demoToday();
  if (effStatus === 'completed' && (input.completedDate ?? input.startedDate ?? today) > today) {
    throw badRequest('Không ghi được việc đã xong ở ngày tương lai.');
  }
  /*
   * ĐỀ XUẤT CHỜ DUYỆT thì chưa phải việc đã làm.
   *
   * Việc hỗ trợ thật diễn ra ngoài phần mềm, nên chờ duyệt không làm chậm điều gì — nhưng
   * ghi luôn là "đã xong" trong lúc còn chờ thì sau này không ai biết Quản lý có đồng ý hay
   * không, và dấu vết ai chậm ở khâu nào cũng mất.
   */
  /*
   * Chọn một loại trong nhóm ĐỀ XUẤT tức là đang xin ý kiến — không phải tick thêm gì.
   * Nhờ vậy ô "cần Quản lý duyệt" chỉ còn hiện ở nhóm phương án giáo viên tự làm được.
   */
  const needsApproval = needsApprovalEarly;
  /*
   * Gửi kèm trạng thái "đã làm" cho một phương án cần duyệt là mâu thuẫn — nhưng thay vì
   * báo lỗi và bắt người dùng gõ lại, hệ thống ĐƯA VỀ "đã lên kế hoạch" (xem `effStatus`).
   * Chỉ chặn khi người dùng khai hẳn một ngày hoàn thành, vì lúc đó họ đang nói một điều
   * khác hẳn: việc đã xong rồi mới đi xin duyệt.
   */
  if (needsApproval && input.completedDate) {
    throw badRequest('Việc đã làm xong rồi thì không còn gì để duyệt — phương án cần duyệt phải ở "đã lên kế hoạch".');
  }
  /* PR-PA (§8): Số buổi chỉ ở loại có số buổi; người KHÔNG bắt buộc. Tự học không có người — vẫn kiểm (gửi sai vẫn 400) nhưng không lưu. */
  const soBuoi = soBuoiMoi({ kind: input.kind }, input.soBuoi, 0);
  const nguoi = chuanHoaNguoiThucHien(p, input, { nhom: 'giao_vien', batBuoc: false });
  const performerUserId = coNguoiPa(input.kind) ? nguoi?.userId ?? null : null;
  const performerName = coNguoiPa(input.kind) ? nguoi?.name ?? null : null;

  /*
   * PR-GVa (F01 = D13): gửi lại CÙNG khoá của lần mở form → trả Case với PA đã ghi. Kiểm quyền / dữ liệu ở trên chạy TRƯỚC khi tra khoá.
   * Nhập bù và PA thay thế đi theo đường khác (nhiều dòng có thể giống nhau, cố ý) — không dùng khoá.
   */
  const khoa = input.backfill || input.thayThe ? null : chuanKhoaGui(input.idempotencyKey);
  const taoMoi = () => tx(() => {
    if (theoKhoaGui('case_interventions', 'recorded_by', p.userId, khoa)) return caseDetail(p, caseId);
    /* N157 (chủ SP 09/12): PA chạy song song, tối đa 3 — Thay PA / Đổi PA (thay PA cũ) và PA "đã xong" không tăng số PA đang chạy. Trong giao dịch: hai lần thêm cùng lúc không vượt trần. */
    if (!input.thayThe && !input.doiPa && effStatus !== 'completed' && soPaDangChay(caseId) >= TOI_DA_PA_CHAY) throw badRequest(LY_DO_DU_PA);
    if (moLaiTruoc) moLaiCase(p, caseId);
    if (rutKtd) rutKhongTheoDoiTrongTx(conn, p, caseId);
    /*
     * HẠN QUẢN LÝ PHẢI TRẢ LỜI — `HAN_DUYET_NGAY` (5) ngày, tính cả ngày gửi (T54, K3-18, PR-N1).
     * Quá hạn KHÔNG chặn gì cả; nó nổi lên màn của Quản lý để một đề xuất không nằm
     * im mãi, và thời gian chờ đó tính cho QUẢN LÝ chứ không phải cho giáo viên.
     */
    const approvalDue = needsApproval ? hanTheoNgay(today, hanDuyetNgay(today)) : null;   // QTV2-HAN

    /*
     * CHU KỲ ĐẦU TIÊN bắt đầu NGAY, trừ hai trường hợp:
     *
     *   · phương án CẦN DUYỆT — chỉ bắt đầu khi được duyệt (mục 7.7): thời gian chờ Quản lý
     *     không được tính là giáo viên đã có thời gian làm;
     *   · NGÀY BẮT ĐẦU Ở TƯƠNG LAI — nghĩa vụ cập nhật chỉ chạy khi thật sự đến ngày (mục
     *     8.2), chứ không giả vờ phương án đã chạy từ hôm nay.
     */
    const cycleStart = needsApproval ? null : (input.startedDate ?? today);

    /*
     * HAI MỐC KHÁC NHAU CỦA MỘT PHƯƠNG ÁN (mục 8.3) — trước đây gộp làm một nên không ai
     * phân biệt được "đã đến lúc báo tiến độ" với "đã đến hạn xong việc".
     *
     *   · HẠN GHI KẾT QUẢ (`action_due`): OV-12a — kỳ hai tuần từ tuần bắt đầu, ghi xong trước hết Thứ Ba sau kỳ (`hanKyGhiKetQua`).
     *   · PR-SOS (Q28-4): KHÔNG còn "dự kiến kết thúc" — PA thường `followup_due` luôn NULL (mốc chỉ có ở PA quy chế).
     *
     * CHỐT 1 + 2 (mục 10.4) CHO PHƯƠNG ÁN NHẬP BÙ: không hạn cập nhật, không hạn kết thúc.
     * Phương án bắt đầu từ một ngày quá khứ xa (ví dụ tháng 7) mà vẫn tính hạn kiểu bình
     * thường thì `hanKyGhiKetQua` ra một hạn đã trôi qua từ lâu — chính là "sinh ~10 dòng
     * quá hạn giả" mà chủ sản phẩm cảnh báo. Việc đã xong rồi thì không còn gì để mà tới hạn.
     */
    const updateDue = input.backfill ? null : (!cycleStart ? null : hanKyGhiKetQua(cycleStart, null, soBuoi as any));   // N131 ①: PA 1 buổi → kỳ 1 tuần
    const cycleDue = updateDue;

    const [id] = chenPa(conn, [{
      caseId, kind: input.kind, description, soBuoi, performerUserId, performerName, recordedBy: p.userId, status: effStatus,
      plannedDate: input.plannedDate ?? null, startedDate: input.startedDate ?? null, completedDate: input.completedDate ?? null,
      actionDue: c.tam ? null : cycleDue, cycleStartedOn: cycleStart,
      needsApproval, approvalState: needsApproval ? 'pending' : null, approvalDue,
      rescheduleTarget, idempotencyKey: khoa,
    }]);
    const performerDisplayName = performerName
      ?? (performerUserId
        ? ((conn.prepare('SELECT full_name FROM users WHERE id = ?').get(performerUserId) as any)?.full_name ?? null)
        : null);

    if (needsApproval) {
      /* PR-DUYET (T43, K1-39): đề xuất cần duyệt thành MỘT thẻ ở hộp Chờ duyệt (thông báo `duyet_moi` do hộp gửi). PA không cần
         duyệt không báo QL nữa — chuông chỉ trỏ việc QL phải làm. */
      taoYeuCau(conn, {
        loai: 'de_xuat_pa', doiTuongLoai: 'intervention', doiTuongId: id,
        hocVienId: c.eff_student_id, lopId: c.class_id ?? null, nguoiXin: p.userId,
        lyDo: description || null, hanDuyet: approvalDue, duLieu: input.doiPa,
      });
      /* OV-13b: PA gốc trỏ PA mới tới khi Quản lý trả lời (`CHO_DOI_PA`) — chưa khép. */
      if (input.doiPa) conn.prepare('UPDATE case_interventions SET superseded_by = ?, updated_at = ? WHERE id = ?').run(id, nowIso(), input.doiPa.thayPaId);
    }

    // Có tác động thì Case chuyển sang đang xử lý — trừ khi đã đóng; Case từ SOS theo luật Q28-5.
    dongBoTrangThaiCase(caseId);
    if (!needsApproval && !c.tam && c.sos_level > 0) xetXongPa({ caseId, them: true });
    addJourney({
      studentId: c.eff_student_id, cycleId: c.eff_cycle_id,
      eventType: 'intervention', eventDate: input.completedDate ?? input.startedDate ?? today,
      title: `${input.backfill ? '(nhập bù) ' : ''}Hỗ trợ: ${description.slice(0, 60) || input.kind}`,
      detail: performerDisplayName,
      refTable: 'case_interventions', refId: id, createdBy: p.userId,
      dedupKey: `intervention:${id}`,
    });
    /* N273 c6 (chủ SP 18/12): người khác (Head…) thêm PA về chủ Case → chủ Case nhận tin; việc Kết quả PA đã theo người thực hiện. */
    const nguoiPa = !input.backfill && c.owner_user_id && c.owner_user_id !== p.userId
      ? (conn.prepare('SELECT performer_user_id u FROM case_interventions WHERE id = ?').get(id) as any)?.u as number | null : null;
    if (nguoiPa && nguoiPa === c.owner_user_id) {
      const tenHv = (conn.prepare('SELECT full_name FROM students WHERE id = ?').get(c.eff_student_id) as any)?.full_name ?? '';
      notify({ nhom: 'viec', userId: nguoiPa, kind: 'case_giao', title: `${p.fullName} thêm PA · ${caseTitleOf(c)} · ${tenHv}`, body: description.slice(0, 120),
        entityType: 'sos_case', entityId: caseId, dedupKey: `pa_moi:${id}`, han: c.tam ? null : cycleDue });
    }
    writeAudit({ actorUserId: p.userId, action: 'case.intervention', entityType: 'case_intervention',
      entityId: id, entityLabel: `Case ${caseId} · ${input.kind}`, after: { status } });
    return opts.khongTraCase ? null : caseDetail(p, caseId);
  });
  try { return taoMoi(); }
  catch (e) {
    /* Hai lần gửi đồng thời cùng khoá: lần thua vấp unique index → trả Case với PA lần thắng đã ghi. */
    if (laTrungKhoa(e) && theoKhoaGui('case_interventions', 'recorded_by', p.userId, khoa)) return caseDetail(p, caseId);
    throw e;
  }
}

/**
 * QUẢN LÝ TRẢ LỜI MỘT ĐỀ XUẤT: duyệt (giáo viên tiến hành) hoặc không duyệt (bắt buộc lý do).
 * PR-DUYET (K3-20, Q4): bỏ "Góp ý" — Từ chối có lý do đã đủ. Đường này chốt luôn thẻ ở hộp Chờ duyệt (cùng giao dịch), nên
 * gọi thẳng (đường cũ) hay qua hộp đều ra một kết quả.
 *
 * N334 (chủ SP 22/12): quá hạn mà Head chưa trả lời → hộp Chờ duyệt gọi chính hàm này bằng vai hệ thống (`p.userId` null, `yeuCau.ts` `tuDuyetQuaHan`):
 * PA chạy theo người gửi. Head vẫn huỷ quyết định được.
 */
export function respondToPlan(p: Principal, interventionId: number, input: {
  decision: 'approved' | 'declined'; note?: string | null;
}, opts: {
  /** PR-LUI-a2: hộp Chờ duyệt (duyệt / từ chối nhiều) không dùng Case trả về — bỏ `caseDetail` (~40 câu mỗi thẻ). */
  khongTraCase?: boolean;
} = {}) {
  if ((input.decision as string) === 'comment') throw badRequest('Không còn Góp ý: Duyệt, hoặc Từ chối có lý do.');
  if (input.decision !== 'approved' && input.decision !== 'declined') throw badRequest('Chọn Duyệt hoặc Từ chối.');
  const conn = db();
  const iv = conn
    .prepare(
      /*
       * `sos_cases` KHÔNG có cột lớp — lớp suy ra từ bài đánh giá, hoặc từ lớp em đang học.
       * Giống hệt `loadCase`, để quyền của một Case luôn tính trên cùng một lớp dù vào từ
       * đâu; viết `sc.class_id` là sai và sẽ hỏng ngay khi chạy.
       */
      `SELECT iv.*, sc.student_id, sc.attempt_id, iv.status AS iv_status, sc.status AS case_status,
              COALESCE(sc.student_id, a.student_id) AS eff_student_id,
              COALESCE(sc.cycle_id, a.cycle_id) AS eff_cycle_id,
              COALESCE(a.class_id,
                       (SELECT e.class_id FROM enrollments e
                         WHERE e.student_id = COALESCE(sc.student_id, a.student_id)
                           AND e.status = 'active' ORDER BY e.id DESC LIMIT 1)) AS class_id
         FROM case_interventions iv
         JOIN sos_cases sc ON sc.id = iv.case_id
         LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
        WHERE iv.id = ?`,
    )
    .get(interventionId) as any;
  if (!iv) throw notFound('Không tìm thấy phương án');
  require_(p, PERMISSIONS.CASE_APPROVE, { classId: iv.class_id, studentId: iv.eff_student_id },
    'Chỉ Head mới duyệt được phương án hỗ trợ.');
  if (!iv.needs_approval) throw badRequest('Phương án này không cần duyệt.');
  /* K5-58 (PR-N1): PA đã huỷ / Case đã đóng thì không còn gì để duyệt — trước đây vẫn duyệt được và PA "sống lại". */
  if (iv.iv_status === 'cancelled' || iv.case_status === 'done') throw badRequest('PA này đã huỷ hoặc Case đã đóng — không còn gì để duyệt.');
  /*
   * ĐÃ TRẢ LỜI RỒI THÌ THÔI. Đổi ý là chuyện bình thường, nhưng sửa đè lên câu trả lời cũ
   * sẽ xoá mất lý do đã ghi — giáo viên đọc lại không biết vì sao lúc đầu bị bác. Đổi ý thì
   * đề xuất lại, để hồ sơ giữ cả hai lần.
   */
  if (iv.approval_state === 'approved' || iv.approval_state === 'declined') {
    throw badRequest(
      iv.approval_state === 'approved'
        ? 'Phương án này đã được duyệt rồi.'
        : 'Phương án này đã bị từ chối. Muốn đổi ý thì giáo viên đề xuất lại, để giữ cả lý do lần trước.',
    );
  }

  const note = (input.note ?? '').trim() || null;
  if (input.decision === 'declined' && !note) {
    throw badRequest('Từ chối thì phải ghi lý do, để giáo viên biết nên làm gì tiếp.');
  }

  return tx(() => {
    /*
     * CHU KỲ THỰC HIỆN BẮT ĐẦU TỪ LÚC ĐƯỢC DUYỆT, không phải từ lúc gửi đề xuất (mục 7.7).
     *
     * Quản lý để đề xuất nằm mười ngày rồi mới duyệt thì mười ngày đó là của Quản lý.
     * Tính hạn từ ngày gửi là bắt giáo viên chịu một cái trễ không phải của họ — và cái
     * số "quá hạn" sau đó chỉ ra một người sai.
     */
    const approvedOn = demoToday();
    /* OV-12a: cùng lịch kỳ từ ngày bắt đầu PA (ngày bắt đầu = ngày duyệt nếu chưa có) — hạn đầu = hạn kỳ đầu tiên ≥ ngày duyệt. */
    const startDue = input.decision === 'approved' ? hanKyGhiKetQua(iv.started_date ?? approvedOn, addDays(approvedOn, -1), iv.so_buoi, paKyCua(iv).moc) : null;
    conn
      .prepare(
        `UPDATE case_interventions
            SET approval_state = ?, approval_by = ?, approval_at = ?, approval_note = ?,
                status = CASE WHEN ? = 'declined' THEN 'cancelled'
                              WHEN ? = 'approved' THEN 'started' ELSE status END,
                cycle_started_on = CASE WHEN ? = 'approved' THEN ? ELSE cycle_started_on END,
                started_date    = CASE WHEN ? = 'approved' THEN COALESCE(started_date, ?) ELSE started_date END,
                action_due      = CASE WHEN ? = 'approved' THEN ${HAN_KQ_NGOAI_TAM()} ELSE action_due END,
                updated_at = ?
          WHERE id = ?`,
      )
      .run(input.decision, p.userId, nowIso(), note,
           input.decision, input.decision,
           input.decision, approvedOn,
           input.decision, approvedOn,
           input.decision, startDue,
           nowIso(), interventionId);
    if (startDue) datKy4Tuan(conn, interventionId, iv.kind, iv.started_date ?? approvedOn, iv.so_buoi);

    addJourney({
      studentId: iv.eff_student_id, cycleId: iv.eff_cycle_id,
      eventType: input.decision === 'declined' ? 'plan_declined' : 'plan_approved',
      eventDate: demoToday(),
      title: input.decision === 'declined' ? 'Head từ chối PA' : p.userId == null ? 'PA hỗ trợ tự duyệt · quá hạn' : 'Head duyệt PA hỗ trợ',
      detail: [iv.description, note].filter(Boolean).join(' — ') || null,
      refTable: 'case_interventions', refId: interventionId, createdBy: p.userId,
      dedupKey: `plan-${input.decision}:${interventionId}`,
    });

    /* Người đề xuất nhận `duyet_ket_qua` từ thẻ (thay thông báo `plan-reply` cũ). */
    chotYeuCau(conn, { loai: 'de_xuat_pa', doiTuongLoai: 'intervention', doiTuongId: interventionId },
      input.decision === 'approved' ? 'duyet' : 'tu_choi', { nguoiDuyet: p.userId, lyDo: note });

    writeAudit({ actorUserId: p.userId, action: `case.plan.${input.decision}`,
      entityType: 'case_intervention', entityId: interventionId,
      /* PR-LUI-a2: `before.startedDate` — Huỷ quyết định trả PA về ĐÚNG ngày bắt đầu lúc gửi (duyệt điền ngày duyệt khi trống). */
      entityLabel: iv.description ?? iv.kind, before: { startedDate: iv.started_date ?? null }, after: { decision: input.decision, note } });
    return opts.khongTraCase ? null : caseDetail(p, iv.case_id);
  });
}

/**
 * HUỶ QUYẾT ĐỊNH ĐỀ XUẤT PA BẤM NHẦM (PR-LUI-a2) — đảo `respondToPlan`: PA về đúng như lúc gửi (chờ duyệt, chưa chạy chu kỳ). Gọi TRONG tx
 * của hộp (`huyQuyetDinh` kiểm quyền, trong ngày). Chặn khi PA đã có kết quả hoặc Case đã đóng — lúc đó việc đã thật sự chạy.
 */
export function huyQuyetDinhPa(p: Principal, interventionId: number) {
  const conn = db();
  const iv = conn.prepare(`SELECT iv.*, sc.status AS case_status, COALESCE(sc.student_id, a.student_id) AS eff_student_id,
      COALESCE(sc.cycle_id, a.cycle_id) AS eff_cycle_id FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id
      LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id WHERE iv.id = ?`).get(interventionId) as any;
  if (!iv) throw notFound('Không tìm thấy phương án');
  if (iv.approval_state !== 'approved' && iv.approval_state !== 'declined') throw badRequest('PA này chưa có quyết định để huỷ.');
  /* RKC-3b: Case đã đóng → hỏi rồi Mở lại Case cùng giao dịch; PA đã có kết quả → hỏi, kết quả giữ ở lịch sử (PA về chờ duyệt như lúc gửi). */
  const soKq = (conn.prepare('SELECT COUNT(*) n FROM case_followups WHERE intervention_id = ?').get(interventionId) as any).n as number;
  if (soKq) canXacNhan('PA đã có {n} lần ghi kết quả — vẫn huỷ quyết định? PA về chờ duyệt, kết quả giữ ở lịch sử.', { n: soKq }, 'Vẫn huỷ quyết định');
  if (iv.case_status === 'done') { canXacNhan('Case đã chốt — mở lại Case rồi huỷ quyết định?', undefined, 'Mở lại và lưu'); moLaiCase(p, iv.case_id, { paVe: true }); }
  const nk = conn.prepare(`SELECT before_json FROM audit_logs WHERE entity_type = 'case_intervention' AND entity_id = ? AND action = ?
      ORDER BY id DESC LIMIT 1`).get(interventionId, `case.plan.${iv.approval_state}`) as any;
  let batDau: string | null = iv.started_date ?? null;
  try { if (nk?.before_json) batDau = JSON.parse(nk.before_json).startedDate ?? null; } catch { /* nhật ký cũ không có — giữ ngày đang có */ }
  conn.prepare(`UPDATE case_interventions SET approval_state = 'pending', approval_by = NULL, approval_at = NULL, approval_note = NULL,
      status = 'planned', cycle_started_on = NULL, started_date = ?, action_due = NULL, ky_4_tuan_tu = NULL, updated_at = ? WHERE id = ?`)
    .run(batDau, nowIso(), interventionId);
  /* Mốc Hành trình của quyết định cũ đổi khoá (giữ làm lịch sử) — quyết lại vẫn ghi được mốc mới. */
  conn.prepare(`UPDATE journey_events SET dedup_key = dedup_key || ? WHERE dedup_key = ?`)
    .run(`:huy:${nowIso()}`, `plan-${iv.approval_state}:${interventionId}`);
  addJourney({
    studentId: iv.eff_student_id, cycleId: iv.eff_cycle_id, eventType: 'plan_approval_undone', eventDate: demoToday(),
    title: 'Head huỷ quyết định PA', detail: iv.description ?? null,
    refTable: 'case_interventions', refId: interventionId, createdBy: p.userId, dedupKey: `plan-undo:${interventionId}:${nowIso()}`,
  });
  dongBoTrangThaiCase(iv.case_id);
}

// ---------------------------------------------------------------- PR-LUI-a2 · Sửa Case · Xoá Case · Xoá PA

/** Ai sửa được Case: người sửa Case (`SOS_EDIT` đúng môn), người tạo Case, GVCN lớp em, Quản lý / Quản trị trong phạm vi (C02 giữ cho PA). */
/** RKC-2a: Case đã hoàn thành sửa thẳng được (có lịch sử) — không còn xét trạng thái. */
function coTheSuaCase(p: Principal, c: any): boolean {
  return nguoiSuaCase(p, c);
}
/** `coTheSuaCase` không xét trạng thái — N37: người xoá được Case (cả Case đã hoàn thành). */
function nguoiSuaCase(p: Principal, c: any): boolean {
  /* N271 b: Case tạm — chỉ GV đúng kỹ năng lớp em đang học, người phụ trách, QL theo phạm vi (không người báo / GVCN không kỹ năng). */
  if (c.tam) return suaDuocCase(p, c);
  /* GV-CU-BO-TRO + N48: quyền xem TẠM (người dạy bổ trợ, GV lớp cũ) không mở lại quyền sửa Case mình từng báo — chỉ xem quyền xem thật. */
  const xem = can(khongQuyenTam(p), PERMISSIONS.ATTEMPT_VIEW, { classId: c.class_id, studentId: c.eff_student_id });
  /* N272 a8: bỏ nhánh SOS_EDIT theo LỚP (không kỹ năng) — GVCN / GV kỹ năng khác từng sửa được Case trong khi màn ghi "Chỉ {phụ trách}, Head, GĐCN hoặc QT";
     người sửa = `suaDuocCase` (GV đúng kỹ năng, phụ trách, quản lý theo phạm vi) như cờ `canEdit`. */
  return suaDuocCase(p, c) || (xem && c.reported_by === p.userId);
}
/** Case báo tay / nhập bù — còn lại (từ Test / SOS, Kỳ vọng, việc QL giao) là Case hệ thống. */
const CASE_XOA_DUOC = ['teacher_report', 'backfill'];
/** N37: PA theo quy chế (SOS, Bổ trợ máy sinh) — xoá cần QL duyệt. */
const laPaQuyChe = (iv: any) => !!iv.preset || laBoTro(iv);
/** Case hệ thống hoặc còn PA theo quy chế: chỉ người duyệt được mới xoá ngay, người khác phải xin. */
export const caseXoaPhaiXin = (c: { origin_kind?: string | null }, pas: readonly any[]): boolean => !CASE_XOA_DUOC.includes(c.origin_kind ?? '') || pas.some(laPaQuyChe);
export type CachXoa = 'ngay' | 'xin' | null;
/**
 * N37 (chủ SP 05/11) — người xem xoá MỘT Case thế nào: 'ngay' (vào Thùng rác cùng PA + kết quả PA, Hoàn tác / Khôi phục) · 'xin' (thẻ Chờ duyệt,
 * QL duyệt mới xoá) · null (không quyền). QL / Quản trị trong phạm vi: ngay. Người sửa được Case (GV môn, người tạo, GVCN lớp em): ngay — trừ Case
 * hệ thống (trạng thái SOS…) hoặc Case còn PA theo quy chế → xin. Không chặn Case đã có PA / đã hoàn thành. Một hàm cho máy chủ, cờ nút và Khôi phục.
 */
export function cachXoaCase(p: Principal, c: any, pas: readonly any[]): CachXoa {
  if (can(p, PERMISSIONS.CASE_APPROVE, { classId: c.class_id, studentId: c.eff_student_id })) return 'ngay';
  if (!nguoiSuaCase(p, { ...c, eff_cycle_id: null })) return null;   // N363 chỉ mở SỬA Case lộ trình cũ, không mở xoá
  return caseXoaPhaiXin(c, pas) ? 'xin' : 'ngay';
}
/** N37: như `cachXoaCase` cho MỘT PA — người xoá được Case hoặc ghi được Kết quả PA (`ghi`); PA theo quy chế → xin. */
export function cachXoaPa(p: Principal, iv: any, c: any, ghi: boolean): CachXoa {
  if (can(p, PERMISSIONS.CASE_APPROVE, { classId: c.class_id, studentId: c.eff_student_id })) return 'ngay';
  if (!ghi && !nguoiSuaCase(p, c)) return null;
  return laPaQuyChe(iv) ? 'xin' : 'ngay';
}
/** N37: `cachXoaPa` với `ghi` = quyền ghi Kết quả PA (vai trò hoặc người giữ việc) — xoá PA và Khôi phục PA dùng chung. */
export const quyenXoaPa = (p: Principal, iv: any, c: any): CachXoa =>
  cachXoaPa(p, iv, c, quyenPaTheoVaiTro(p, iv, c) || giuCuaCase(c, [iv]).get(iv.id) === p.userId);
/** N420 (sửa N37): KẾT QUẢ PA — người phụ trách Case (hoặc GV cũ đang giữ Case, N140) xoá thẳng, kể cả PA theo quy chế; người khác như xoá PA. */
const quyenXoaKetQuaTu = (cach: CachXoa, p: Principal, c: any): CachXoa =>
  cach === 'xin' && (laPhuTrachCase(p, c) || (caseDangGiu().theoCase.get(c.id) === p.userId && suaDuocCase(p, c))) ? 'ngay' : cach;
export const quyenXoaKetQua = (p: Principal, iv: any, c: any): CachXoa => quyenXoaKetQuaTu(quyenXoaPa(p, iv, c), p, c);
/** N37: người không phải QL xin xoá (Case hệ thống / PA quy chế) → MỘT thẻ Chờ duyệt; đã có thẻ chờ → 400. N636: xin xoá Case kèm `lyDo`; PA, kết quả PA bấm là gửi. */
function xinXoa(p: Principal, the: { doiTuongLoai: 'sos_case' | 'intervention' | 'case_followup'; doiTuongId: number }, c: any,
  duLieu: Record<string, unknown>, lyDo?: string) {
  return tx(() => {
    const id = taoYeuCau(db(), { loai: 'xin_xoa', ...the, hocVienId: c.eff_student_id, lopId: c.class_id, nguoiXin: p.userId, lyDo, duLieu });
    if (id === null) throw badRequest('Đã gửi Head duyệt xoá — đang chờ; muốn thôi thì Rút ở thẻ Chờ duyệt.');   // ④d
    writeAudit({ actorUserId: p.userId, action: 'xin_xoa.request', entityType: the.doiTuongLoai === 'sos_case' ? 'sos_case' : the.doiTuongLoai === 'case_followup' ? 'case_followup' : 'case_intervention',
      entityId: the.doiTuongId, entityLabel: String(duLieu.ten ?? ''), after: { yeuCauId: id } });
    return { ok: true as const, choDuyet: true as const, yeuCauId: id };
  });
}
/** N37: QL duyệt thẻ xin xoá (trong tx của hộp) — chốt thẻ "Đã duyệt" TRƯỚC khi xoá (xoá tự đóng mọi thẻ chờ của đối tượng), ghi id Thùng rác vào thẻ (Huỷ quyết định = Khôi phục). */
export function apDungXinXoa(p: Principal, yc: { id: number; loai: string; doi_tuong_loai: string; doi_tuong_id: number; du_lieu: string | null }): void {
  const conn = db();
  chotYeuCau(conn, { loai: 'xin_xoa', doiTuongLoai: yc.doi_tuong_loai, doiTuongId: yc.doi_tuong_id }, 'duyet', { nguoiDuyet: p.userId });
  let thungRacId: number;
  if (yc.doi_tuong_loai === 'sos_case') {
    const c = loadCase(yc.doi_tuong_id);
    require_(p, PERMISSIONS.CASE_APPROVE, { classId: c.class_id, studentId: c.eff_student_id }, 'Chỉ Head xoá được Case.');
    thungRacId = xoaCaseTrongTx(p, c).thungRacId;
  } else if (yc.doi_tuong_loai === 'case_followup') {
    const f = conn.prepare('SELECT case_id FROM case_followups WHERE id = ?').get(yc.doi_tuong_id) as any;
    if (!f) throw notFound('Không tìm thấy kết quả PA.');
    const c = loadCase(f.case_id);
    require_(p, PERMISSIONS.CASE_APPROVE, { classId: c.class_id, studentId: c.eff_student_id }, 'Chỉ Head xoá được kết quả PA.');
    thungRacId = xoaKetQuaTrongTx(p, yc.doi_tuong_id).thungRacId;
  } else {
    const iv = conn.prepare('SELECT * FROM case_interventions WHERE id = ?').get(yc.doi_tuong_id) as any;
    if (!iv) throw notFound('Không tìm thấy phương án');
    const c = loadCase(iv.case_id);
    require_(p, PERMISSIONS.CASE_APPROVE, { classId: c.class_id, studentId: c.eff_student_id }, 'Chỉ Head xoá được PA.');
    thungRacId = xoaPaTrongTx(p, iv, c, { datHan: true }).thungRacId;
  }
  conn.prepare('UPDATE yeu_cau_duyet SET du_lieu = ? WHERE id = ?').run(JSON.stringify({ ...JSON.parse(yc.du_lieu ?? '{}'), thungRacId }), yc.id);
}

/**
 * SỬA CASE (PR-LUI-a2, mockup mục 18): tên · mô tả · mức · nhóm nguyên nhân (+ Ghi rõ) · kỹ năng (chỉ khi Case CHƯA có PA). Luật nội dung chung
 * `kiemNoiDungCase` với Xác nhận Case. Mỗi ô đổi một dòng `sos_case_history` + nhật ký `case.edit`; không đổi gì thì không ghi.
 */
/** Đợt 25 a1: Case đã đổi từ lúc mở panel → 409 kèm bản đang lưu (mốc, mô tả, nhóm) — web hiện cạnh chữ đang gõ; gửi lại theo mốc này = lưu đè có chủ ý. */
function loiCaseVuaDoi(caseId: number, laMt: boolean) {
  const c = loadCase(caseId);
  const iss = db().prepare(`SELECT taxonomy_code, observation FROM case_issues WHERE case_id = ? ORDER BY CASE role WHEN 'primary' THEN 0 ELSE 1 END, id`).all(caseId) as { taxonomy_code: string; observation: string | null }[];
  const ma = iss.map((x) => x.taxonomy_code);
  const bo = issuesForTopic(c.topic, ctCuaCase(c.goc_programme_code, c.eff_cycle_id), { giu: ma });
  return loi(409, 'Case vừa được cập nhật lúc {luc} — xem lại rồi bấm Lưu lần nữa để ghi đè', { luc: gioVnHm(c.updated_at) || O_TRONG }, {
    luc: c.updated_at ?? null, moTa: (laMt ? null : c.summary) || iss[0]?.observation || null, nhom: ma.map((code) => ({ code, label: bo.find((i) => i.code === code)?.label ?? code })),
  });
}

/** Đợt 39b: như `luc` của Sửa Case, cho lần ghi cuối và lần sửa nó (kiểm trước khi chính lần ghi đổi mốc của Case). */
function kiemLucCase(caseId: number, luc: string | null | undefined): void {
  if (luc !== undefined && luc !== (loadCase(caseId).updated_at ?? null)) throw loiCaseVuaDoi(caseId, sosCaseState(caseId).laMt);
}
/** Đợt 28a (N437): cả lần sửa (kể cả nhánh Xác nhận Case) đi giao dịch gộp (`ghiGop`, db.ts); luật và câu ghi ở `suaCaseGoc`. */
export const suaCase = (...a: Parameters<typeof suaCaseGoc>): ReturnType<typeof suaCaseGoc> => ghiGop(() => suaCaseGoc(...a));
function suaCaseGoc(p: Principal, caseId: number, input: {
  title?: string | null; summary?: string | null; urgency?: string | null; topic?: string | null;
  primaryCode?: string | null; observation?: string | null;
  /** MO-TA-CASE: nhóm nguyên nhân theo thứ tự chọn (1 = chính, sau = phụ) — như Xác nhận Case; có thì thay `primaryCode` và mọi nhóm phụ. */
  nhom?: unknown;
  /** SV-NX-CASE: `capNhatLuc` của Case lúc mở panel — khác bản đang có → 409 (không ghi đè im lặng); `undefined` = không so. */
  luc?: string | null;
}, o: { khongTraCase?: true } = {}) {
  const traCase = () => (o.khongTraCase ? null : caseDetail(p, caseId));
  const conn = db();
  const docChinh = () => conn.prepare(`SELECT * FROM case_issues WHERE case_id = ? AND role = 'primary' ORDER BY id LIMIT 1`).get(caseId) as any;
  const docPhu = () => conn.prepare(`SELECT taxonomy_code FROM case_issues WHERE case_id = ? AND role = 'secondary' ORDER BY id`).all(caseId) as any[];
  docTruocGhi([() => loadCase(caseId), () => sosCaseState(caseId), () => coTheSuaCase(p, loadCase(caseId)), () => xemDuocCase(p, loadCase(caseId)), docChinh, docPhu, () => maNhomCuaCase(caseId),
    () => { const x = loadCase(caseId); ctCuaCase(x.goc_programme_code, x.eff_cycle_id); }, () => tenGiuaCua(loadCase(caseId))]);
  const c = loadCase(caseId);
  /* RKC-2a: Case đã hoàn thành sửa thẳng được (tên, mô tả, nhóm…) — có lịch sử `sos_case_history` + nhật ký, Case giữ kết luận. */
  const daXong = c.status === 'done';
  const st = sosCaseState(caseId);
  /* RKC-2b ③ (chủ SP 11/11): Case chưa xác nhận (Progress / KCK — Case MT lấy nguyên nhân từ nhận xét) → lưu sửa = Xác nhận Case: cùng luật (nhóm + mô tả ≥ 15),
     quyền (`coTheXacNhanCase`), nhật ký `case.confirm` (+ `nguon`) — Hoàn tác xác nhận dùng được như nút Xác nhận. RKC-2a: Case đã xong không còn bước Xác nhận. */
  if (st.fromSos && !st.hasCause && !st.laMt && !daXong) {
    if (input.topic != null && String(input.topic).trim() !== c.topic) throw badRequest('Case từ kết quả Test — không đổi kỹ năng.');
    /* Không có quyền → `xacNhanCase` báo 403, không lộ chữ của Case qua câu 409. */
    if (input.luc !== undefined && (input.luc ?? null) !== (c.updated_at ?? null) && coTheXacNhanCase(p, caseId)) throw loiCaseVuaDoi(caseId, false);
    return xacNhanCase(p, caseId, {
      nhom: input.nhom ?? (input.primaryCode ? [String(input.primaryCode)] : null), observation: input.observation,
      urgency: input.urgency, moTa: input.summary ?? c.summary, tenGiua: input.title,
    }, { nguon: 'sua_case' });
  }
  if (!coTheSuaCase(p, c)) throw forbidden('Bạn không có quyền sửa Case này — nhờ người phụ trách Case, GV dạy đúng môn hoặc Head.');
  const chinh = docChinh();
  /* Case MT: mô tả đang đi theo nhận xét của bài (`created_by` NULL). Người sửa mô tả / nhóm ở đây → tách hẳn (`created_by` = người sửa), nhận xét sau không đè. */
  const theoNhanXet = st.laMt && !!chinh && chinh.created_by == null;
  const ct = ctCuaCase(c.goc_programme_code, c.eff_cycle_id);
  const topic: string = input.topic === undefined || input.topic === null ? c.topic : String(input.topic).trim();
  const doiKyNang = topic !== c.topic;
  /* SV-NX-CASE: chỉ coi là sửa mô tả khi CÓ gửi nhóm / mô tả — Case MT chưa mô tả mà chỉ đổi tên / mức độ không bị đòi mô tả. */
  const nhom = input.nhom == null ? null : input.nhom;
  if (nhom !== null && (!Array.isArray(nhom) || !nhom.length || !nhom.every((x) => typeof x === 'string') || new Set(nhom).size !== nhom.length)) {
    throw badRequest('Nhóm nguyên nhân không hợp lệ.');
  }
  const guiMoTa = (input.primaryCode != null && input.primaryCode !== '') || input.observation !== undefined || nhom !== null;
  /* N35: mô tả Case MT (`observation`) ≤ 500 — chữ cũ dài gửi lại nguyên văn thì giữ. */
  if (typeof input.observation === 'string' && vuotTran(input.observation, TRAN_CHU.moTaCase, chinh?.observation)) {
    throw loi(400, '{ten}: Tối đa {toiDa} ký tự (đang có {n}).', { ten: 'Mô tả', toiDa: TRAN_CHU.moTaCase, n: input.observation.trim().length });
  }
  const giuMa = maNhomCuaCase(caseId);   // một câu: nhóm đã gắn (kể cả nhóm Quản trị đã ẩn) giữ được khi sửa
  const nd = kiemNoiDungCase(topic, ct, {
    primaryCode: nhom?.[0] ?? input.primaryCode ?? (doiKyNang ? null : chinh?.taxonomy_code ?? null),
    observation: input.observation != null ? gonMau(String(input.observation), MAU_MO_TA_CASE) : input.observation === null ? null : chinh?.observation ?? null,
    urgency: input.urgency ?? c.urgency ?? DEFAULT_URGENCY,
    moTa: input.summary ?? c.summary, tenGiua: input.title ?? c.title ?? tenGiuaCua(c),
  }, { moTaCu: c.summary, khongDoiMoTa: st.laMt, boNguyenNhan: (st.laMt || daXong) && !chinh && !guiMoTa, giu: giuMa });   // OV-13a (Q1): Case MT không có ô Mô tả — mô tả là nhận xét của bài; RKC-2b: Case đã xong chưa từng có nguyên nhân — đổi tên / mức không đòi nhóm
  if (nhom?.slice(1).some((x) => !maNhomHopLe(topic, ct, giuMa).has(x))) {
    throw loi(400, 'Phân loại đã chọn không thuộc bộ phân loại của {chuDe}.', { chuDe: caseTopicLabel(topic, ct) }, DANH_MUC_DOI);
  }
  const phuCu = docPhu().map((x) => x.taxonomy_code as string);
  let khoaMoi: string | null = c.dedup_key ?? null;
  if (doiKyNang) {
    if (c.origin_kind === 'mock') throw badRequest('Case từ kết quả Test — không đổi kỹ năng.');
    /* DUONG-LUI-2 (B1-07): Case đã có PA vẫn đổi được kỹ năng — PA đi theo Case (PA không mang kỹ năng riêng), hỏi một câu nêu số PA; lịch sử `topic`. */
    const soPa = (conn.prepare('SELECT COUNT(*) n FROM case_interventions WHERE case_id = ?').get(caseId) as { n: number }).n;
    if (soPa) canXacNhan('Case có {n} PA — PA đi theo Case sang kỹ năng mới. Đổi kỹ năng?', { n: soPa }, 'Đổi kỹ năng');
    const cycle = c.eff_cycle_id ? conn.prepare('SELECT * FROM learning_cycles WHERE id = ?').get(c.eff_cycle_id) as any : null;
    if (!(caseTopicsFor(!!cycle && isRatioCycle(cycle), ct, programmeByCode(ct)?.skills) as readonly string[]).includes(topic)) throw loi(400, 'Chủ đề không hợp lệ: {topic}', { topic });
    khoaMoi = c.parallel ? null : caseDedupKey({ category: categoryOf(topic), studentId: c.eff_student_id, cycleId: c.eff_cycle_id });
    const giu = khoaMoi ? conn.prepare(`SELECT id, status FROM sos_cases WHERE dedup_key = ? AND id != ?`).get(khoaMoi, caseId) as any : null;
    if (giu && giu.status !== 'done' && !daXong) throw loi(400, 'Đã có Case {chuDe} đang mở — mở Case đó ở Hồ sơ HV thay vì đổi kỹ năng.', { chuDe: caseTopicLabel(topic, ct) });   // rà chặn cứng ⑫
    if (daXong) khoaMoi = null;   // Case đã xong không giữ khoá chống trùng của kỹ năng mới (Mở lại tự lấy lại)
  }
  const truoc: Record<string, unknown> = {
    title: c.title ?? null, summary: c.summary ?? null, urgency: c.urgency ?? null, topic: c.topic ?? null,
    primaryCode: chinh?.taxonomy_code ?? null, observation: chinh?.observation ?? null, nhomPhu: phuCu.join(',') || null,
  };
  const sau: Record<string, unknown> = {
    title: nd.tenGiua, summary: nd.moTa, urgency: nd.urgency, topic, primaryCode: nd.primaryCode || null, observation: nd.observation,
    nhomPhu: nhom ? nhom.slice(1).join(',') || null : phuCu.join(',') || null,
  };
  const doi = Object.keys(sau).filter((k) => (truoc[k] ?? null) !== (sau[k] ?? null));
  if (!doi.length) return traCase();
  const doiMoTa = guiMoTa && (doi.includes('primaryCode') || doi.includes('observation') || doi.includes('nhomPhu') || !chinh);
  if (st.laMt && doiMoTa && chuThat(nd.observation, MAU_MO_TA_CASE).length < CHU_TOI_THIEU_CASE) {   // chủ SP 14/11: Case MT / S dùng ngưỡng chung (trước 10)
    throw loi(400, 'Mô tả Case cần ít nhất {n} ký tự — vấn đề học thuật của kỹ năng.', { n: CHU_TOI_THIEU_CASE });
  }
  const docLuc = () => conn.prepare('SELECT updated_at FROM sos_cases WHERE id = ?').get(caseId) as any;
  docKhiMo([docLuc, () => loadCase(caseId), ...(doiKyNang && !daXong ? [() => suggestCaseOwner({ classId: c.class_id ?? null, category: categoryOf(topic) })] : [])]);
  return tx(() => {
    const ban = docLuc()?.updated_at ?? null;
    if (input.luc !== undefined && (input.luc ?? null) !== ban) throw loiCaseVuaDoi(caseId, st.laMt);
    if (doiKyNang && khoaMoi && !daXong) conn.prepare(`UPDATE sos_cases SET dedup_key = NULL WHERE dedup_key = ? AND status = 'done'`).run(khoaMoi);
    conn.prepare(`UPDATE sos_cases SET title = ?, summary = ?, urgency = ?, topic = ?, category = ?, dedup_key = ?, updated_at = ? WHERE id = ?`)
      .run(nd.tenGiua, nd.moTa, nd.urgency, topic, categoryOf(topic), khoaMoi, nowIso(), caseId);
    if (chinh) {
      /* Đổi nhóm chính → ghi phiên bản đang dùng (nhóm mới có thể chỉ có ở bản này); giữ nhóm cũ → giữ phiên bản lúc chọn. */
      conn.prepare('UPDATE case_issues SET taxonomy_version = CASE WHEN taxonomy_code IS ? THEN taxonomy_version ELSE ? END, taxonomy_code = ?, observation = ?, skill = ?, created_by = ? WHERE id = ?')
        .run(nd.primaryCode, pbNguyenNhan(), nd.primaryCode, nd.observation, topic, doiMoTa ? p.userId : chinh.created_by ?? null, chinh.id);
    } else if (nd.primaryCode) addIssues(caseId, p.userId, { primaryCode: nd.primaryCode, observation: nd.observation, topic });
    if (doi.includes('nhomPhu')) {
      conn.prepare(`DELETE FROM case_issues WHERE case_id = ? AND role = 'secondary'`).run(caseId);
      addIssues(caseId, p.userId, { secondaryCodes: nhom!.slice(1), topic });
    }
    const ls = conn.prepare(`INSERT INTO sos_case_history (case_id, field, old_value, new_value, actor_user_id, created_at) VALUES (?,?,?,?,?,?)`);
    for (const k of doi) ls.run(caseId, k, truoc[k] == null ? null : String(truoc[k]), sau[k] == null ? null : String(sau[k]), p.userId, nowIso());
    if (theoNhanXet && doiMoTa) ls.run(caseId, 'mo_ta_nguon', 'nhan_xet', 'sua_rieng', p.userId, nowIso());   // SV-NX-CASE: từ nay tách khỏi nhận xét
    /* DUONG-LUI-2 (B1-07, rà PTA ⑩): đổi kỹ năng Case đang mở → người phụ trách theo GV kỹ năng mới ở lớp em (luật tạo Case — `suggestCaseOwner`); PA chưa
       khép do người phụ trách cũ làm đi theo người mới. Lịch sử `owner_user_id` / `pa_performer` + báo người mới. Lớp chưa ai dạy kỹ năng mới (→ GVCN) / trùng người: giữ. */
    if (doiKyNang && !daXong) {
      const cu = (c.owner_user_id ?? null) as number | null;
      const moi = suggestCaseOwner({ classId: c.class_id ?? null, category: categoryOf(topic) });
      if (moi && moi !== cu) {
        const luc = nowIso();
        chotTruocDoiNguoi({ caseIds: [caseId] });   // XM-2 N142
        conn.prepare('UPDATE sos_cases SET owner_user_id = ?, updated_at = ? WHERE id = ?').run(moi, luc, caseId);
        ls.run(caseId, 'owner_user_id', cu === null ? null : String(cu), String(moi), p.userId, luc);
        const soPa = cu === null ? 0 : conn.prepare(`UPDATE case_interventions SET performer_user_id = ?, performer_name = NULL, updated_at = ?
            WHERE case_id = ? AND status IN ('planned', 'started') AND closed_reason IS NULL AND performer_user_id = ?`).run(moi, luc, caseId, cu).changes as number;
        if (soPa) {
          const ten = (id: number) => (conn.prepare('SELECT full_name FROM users WHERE id = ?').get(id) as any)?.full_name ?? O_TRONG;
          ls.run(caseId, 'pa_performer', ten(cu!), `${ten(cu!)} → ${ten(moi)} (đổi kỹ năng Case · ${soPa} PA)`, p.userId, luc);
        }
        if (moi !== p.userId) {
          notify({ nhom: 'viec', userId: moi, kind: 'case_giao', title: `Phụ trách Case ${caseTopicLabel(topic, ct)} · ${(conn.prepare('SELECT full_name FROM students WHERE id = ?').get(c.eff_student_id) as any)?.full_name ?? ''}`,
            entityType: 'sos_case', entityId: caseId, dedupKey: `case_giao:${caseId}` });
        }
      }
    }
    if (!chinh && nd.primaryCode) dongBoTrangThaiCase(caseId);
    ghiNhatKy({ actorUserId: p.userId, action: 'case.edit', entityType: 'sos_case', entityId: caseId, entityLabel: caseTitleOf({ ...c, title: nd.tenGiua }),
      before: Object.fromEntries(doi.map((k) => [k, truoc[k]])), after: Object.fromEntries(doi.map((k) => [k, sau[k]])) });
    return traCase();
  });
}

/**
 * SV-NX-CASE (plan.md 1.6 N8 ③, chủ SP 23/10) — XÁC NHẬN CASE SPEAKING CHẤM CHÉO. Người chấm chéo (không phải GV phụ trách S của em) lưu nhận xét ô S →
 * ô chờ (`cho_phu_trach_xem` = 1), nhận xét đó KHÔNG tự thành mô tả. GV phụ trách S (GVCN / Quản lý làm thay — cùng quyền "Nhận xét GV phụ trách", OV-13k) chọn:
 *   `dung` — nhận xét chấm chéo thành mô tả (đi theo nhận xét ô đó, như GV tự nhập) · `giu` — giữ mô tả đang có · `viet` — mô tả khác (`moTa` ≥ 10 ký tự, tách
 *   khỏi nhận xét). Nhóm: giữ nhóm chính đang có, chưa có thì nhóm của ô / "Khác". Xong → hạ cờ, việc hết. Lịch sử `sos_case_history` + nhật ký `case.xac_nhan_s`.
 */
export function xacNhanCaseS(p: Principal, caseId: number, body: { cach?: unknown; moTa?: unknown }) {
  const conn = db();
  const c = loadCase(caseId);
  if (!quyenPhuTrachS(p, c.attempt_class_id ?? null)) throw forbidden('Chỉ GV phụ trách Speaking của lớp, GVCN hoặc Head xác nhận được Case này.');   // PR-27 A8: phạm vi trước trạng thái
  if (c.status === 'done' || c.tam || c.topic !== 'speaking' || c.attempt_kind !== 'mock') throw badRequest('Case này không có nhận xét Speaking chấm chéo chờ xác nhận.');
  const o = conn.prepare(`SELECT * FROM assessment_scores WHERE attempt_id = ? AND skill = 'speaking'`).get(c.attempt_id) as any;
  if (!o?.cho_phu_trach_xem) throw badRequest('Nhận xét Speaking chấm chéo đã được xác nhận.');
  const cach = body.cach;
  if (cach !== 'dung' && cach !== 'giu' && cach !== 'viet') throw badRequest('Chọn: dùng nhận xét chấm chéo, giữ mô tả, hoặc viết mô tả khác.');
  const chinh = conn.prepare(`SELECT * FROM case_issues WHERE case_id = ? AND role = 'primary' ORDER BY id LIMIT 1`).get(caseId) as any;
  const nx = String(o.comment ?? '').trim();
  if (cach === 'dung' && !nx) throw badRequest('Bài chưa có nhận xét chấm chéo — viết mô tả khác.');
  if (cach === 'giu' && !chinh) throw badRequest('Case chưa có mô tả — dùng nhận xét chấm chéo hoặc viết mô tả khác.');
  const moTa = cach === 'viet' ? gonMau(String(body.moTa ?? ''), MAU_MO_TA_CASE) : '';
  if (cach === 'viet' && moTa.length > TRAN_CHU.moTaCase) throw loi(400, '{ten}: Tối đa {toiDa} ký tự (đang có {n}).', { ten: 'Mô tả', toiDa: TRAN_CHU.moTaCase, n: moTa.length });   // N35
  if (cach === 'viet' && chuThat(moTa, MAU_MO_TA_CASE).length < CHU_TOI_THIEU_CASE) {
    throw loi(400, 'Mô tả Case cần ít nhất {n} ký tự — vấn đề học thuật của kỹ năng.', { n: CHU_TOI_THIEU_CASE });
  }
  return tx(() => {
    /* Đọc lại cờ TRONG giao dịch: hai người bấm cùng lúc → người sau 400, không ghi đè mô tả người trước vừa chọn. */
    if (!(conn.prepare('SELECT cho_phu_trach_xem c FROM assessment_scores WHERE id = ?').get(o.id) as any)?.c) throw badRequest('Nhận xét Speaking chấm chéo đã được xác nhận.');
    const luc = nowIso();
    const ls = conn.prepare(`INSERT INTO sos_case_history (case_id, field, old_value, new_value, actor_user_id, created_at) VALUES (?,?,?,?,?,?)`);
    /* Nhóm chính + nhóm phụ TRƯỚC (lịch sử + nhật ký): "dùng nhận xét" thay cả nhóm theo ô — khôi phục được từ đây. */
    const nhomCu = (conn.prepare(`SELECT role, taxonomy_code FROM case_issues WHERE case_id = ? ORDER BY CASE role WHEN 'primary' THEN 0 ELSE 1 END, id`).all(caseId) as any[])
      .map((x) => x.taxonomy_code as string);
    /* HOAN-TAC-XN: chụp nguyên dòng nhóm + nguồn mô tả để Hoàn tác trả đúng. */
    const hoanTac = { issues: conn.prepare('SELECT * FROM case_issues WHERE case_id = ? ORDER BY id').all(caseId) as any[], scoreId: o.id as number,
      moTaAttemptId: (conn.prepare('SELECT mo_ta_attempt_id m FROM sos_cases WHERE id = ?').get(caseId) as any)?.m ?? null };
    if (cach === 'dung') {
      conn.prepare('UPDATE sos_cases SET mo_ta_attempt_id = NULL WHERE id = ?').run(caseId);   // ép ghi lại (kể cả Case đang có mô tả / đã sửa riêng)
      ganMoTaTuO(conn, caseId, 'speaking', c.attempt_id, nx, o.nhom_nguyen_nhan);
      if ((chinh?.observation ?? null) !== nx) ls.run(caseId, 'observation', chinh?.observation ?? null, nx, p.userId, luc);
      if (chinh?.created_by != null) ls.run(caseId, 'mo_ta_nguon', 'sua_rieng', 'nhan_xet', p.userId, luc);
      const nhomMoi = (conn.prepare(`SELECT taxonomy_code FROM case_issues WHERE case_id = ? ORDER BY CASE role WHEN 'primary' THEN 0 ELSE 1 END, id`).all(caseId) as any[])
        .map((x) => x.taxonomy_code as string);
      if (nhomMoi.join() !== nhomCu.join()) ls.run(caseId, 'nhom_nguyen_nhan', nhomCu.length ? JSON.stringify(nhomCu) : null, JSON.stringify(nhomMoi), p.userId, luc);
    } else if (cach === 'viet') {
      const boNhom = issuesForTopic('speaking');
      const code = chinh?.taxonomy_code ?? docNhomNguyenNhan(o.nhom_nguyen_nhan).find((x) => boNhom.some((i) => i.code === x))
        ?? boNhom.find((i) => laKhac(i.code))?.code;
      if (!code) throw badRequest('Chọn nhóm nguyên nhân.');
      if (chinh) conn.prepare('UPDATE case_issues SET observation = ?, created_by = ? WHERE id = ?').run(moTa, p.userId, chinh.id);
      else addIssues(caseId, p.userId, { primaryCode: code, observation: moTa, topic: 'speaking' });
      ls.run(caseId, 'observation', chinh?.observation ?? null, moTa, p.userId, luc);
      if (!chinh || chinh.created_by == null) ls.run(caseId, 'mo_ta_nguon', chinh ? 'nhan_xet' : null, 'sua_rieng', p.userId, luc);
    } else if (hoanTac.moTaAttemptId != null) {
      /* RA-LUONG-6: "giữ" = tách mô tả khỏi nhận xét ô (nguồn NULL, `dongBoNguyenNhanMt` bỏ qua) — không thì lần đồng bộ sau chép nhận xét chấm chéo đè lên. */
      conn.prepare('UPDATE sos_cases SET mo_ta_attempt_id = NULL WHERE id = ?').run(caseId);
      ls.run(caseId, 'mo_ta_nguon', 'nhan_xet', 'sua_rieng', p.userId, luc);   // cùng nghĩa "tách khỏi nhận xét" như sửa riêng
    }
    conn.prepare('UPDATE assessment_scores SET cho_phu_trach_xem = 0 WHERE id = ?').run(o.id);
    conn.prepare('UPDATE sos_cases SET updated_at = ? WHERE id = ?').run(luc, caseId);
    dongBoTrangThaiCase(caseId);
    writeAudit({ actorUserId: p.userId, action: 'case.xac_nhan_s', entityType: 'sos_case', entityId: caseId, entityLabel: caseTitleOf(c),
      before: { moTa: chinh?.observation ?? null, nhom: nhomCu, hoanTac },
      after: { cach, moTa: cach === 'dung' ? nx : cach === 'viet' ? moTa : chinh?.observation ?? null,
        nhom: (conn.prepare(`SELECT taxonomy_code FROM case_issues WHERE case_id = ? ORDER BY CASE role WHEN 'primary' THEN 0 ELSE 1 END, id`).all(caseId) as any[]).map((x) => x.taxonomy_code) } });
    return caseDetail(p, caseId);
  });
}

/**
 * HOÀN TÁC XÁC NHẬN CASE SPEAKING (HOAN-TAC-XN) — đảo `xacNhanCaseS`: nhóm + mô tả (nguyên dòng chụp lúc xác nhận) và nguồn mô tả về cũ, cờ chờ bật lại →
 * việc "Xác nhận Case" hiện lại cùng hạn (hạn ở Case, không đổi). Quyền như Xác nhận Case S + chỉ người vừa xác nhận. Chặn (409): quá giờ · Case đổi sau đó ·
 * PA đã xác nhận / đổi sau đó · Case đã đóng. Lịch sử Case: dòng mô tả đảo lại; nhật ký `case.xac_nhan_s_undo`. Trả Case.
 */
export function hoanTacXacNhanCaseS(p: Principal, caseId: number) {
  const conn = db();
  const c = loadCase(caseId);
  if (!quyenPhuTrachS(p, c.attempt_class_id ?? null)) throw forbidden('Chỉ GV phụ trách Speaking của lớp, GVCN hoặc Head hoàn tác được.');
  return tx(() => {
    const { nk, truoc, sau } = nhatKyXacNhan(p, 'sos_case', caseId, 'case.xac_nhan_s', 'Sửa Case nếu cần.');
    const h = truoc.hoanTac as { issues: any[]; scoreId: number; moTaAttemptId: number | null };
    if ((conn.prepare('SELECT status FROM sos_cases WHERE id = ?').get(caseId) as any)?.status === 'done') throw conflict('Case đã đóng — Mở lại Case trước.');
    const chan = chanPaSauXacNhan(conn, nk, caseId, []);
    if (chan) throw conflict(chan);
    const moTaSau = (conn.prepare(`SELECT observation FROM case_issues WHERE case_id = ? AND role = 'primary' ORDER BY id LIMIT 1`).get(caseId) as any)?.observation ?? null;
    conn.prepare('DELETE FROM case_issues WHERE case_id = ?').run(caseId);
    for (const r of h.issues) {
      conn.prepare(`INSERT INTO case_issues (id, case_id, role, taxonomy_code, taxonomy_version, skill, observation, created_by, created_at) VALUES (?,?,?,?,?,?,?,?,?)`)
        .run(r.id, caseId, r.role, r.taxonomy_code, r.taxonomy_version, r.skill ?? null, r.observation ?? null, r.created_by ?? null, r.created_at);
    }
    capNhatMoTaLuc(conn, caseId);   // XM-VIEC-DUNG-HAN b: hoàn tác về chưa mô tả → ngày xong NULL
    const luc = nowIso();
    conn.prepare('UPDATE sos_cases SET mo_ta_attempt_id = ?, updated_at = ? WHERE id = ?').run(h.moTaAttemptId, luc, caseId);
    conn.prepare('UPDATE assessment_scores SET cho_phu_trach_xem = 1 WHERE id = ?').run(h.scoreId);
    const moTaTruoc = h.issues.find((r) => r.role === 'primary')?.observation ?? null;
    if (moTaSau !== moTaTruoc) {
      conn.prepare(`INSERT INTO sos_case_history (case_id, field, old_value, new_value, actor_user_id, created_at) VALUES (?, 'observation', ?, ?, ?, ?)`)
        .run(caseId, moTaSau, moTaTruoc, p.userId, luc);
    }
    dongBoTrangThaiCase(caseId);
    writeAudit({ actorUserId: p.userId, action: 'case.xac_nhan_s_undo', entityType: 'sos_case', entityId: caseId, entityLabel: caseTitleOf(c),
      before: sau, after: { moTa: truoc.moTa ?? null, nhom: truoc.nhom ?? [] } });
    return caseDetail(p, caseId);
  });
}

/** Tin "Khẩn cấp" của việc theo luật (`khanDong.ts`: khoá `khan-dong:{dòng}:{người giữ}`, entity = HV nên không trúng câu xoá theo Case / PA) — gỡ theo, không thì bấm ra "Không tìm thấy việc". */
/** Loại dòng `/my-work` gắn một Case / PA (khoá `{loại}:{id}`); `LUOT_S` khoá theo lượt của Case Speaking. Thêm loại dòng gắn Case mà thiếu ở đây: phép kiểm XCP-1b đỏ. */
export const DONG_CUA_CASE = ['cause', 'ghi_nhan_xet', 'support', 'owner', 'nhan_case'] as const;
export const DONG_CUA_PA = ['xnpa', 'action', 'moc'] as const;
export const DONG_CUA_LUOT_S = ['xem_nx_s'] as const;
const KHAN_CUA = (loai: readonly string[], id: string) => loai.map((l) => `dedup_key GLOB 'khan-dong:${l}:' || ${id} || ':*'`).join(' OR ');
/** Đợt 45: Mini Test của nhóm bổ trợ KHÔNG mất theo Case / PA (việc sang người dạy PA còn lại / GVCN) → chỉ gỡ tin Khẩn của người dạy PA bị xoá khi nhóm không còn PA nào khác của họ. */
const KHAN_MINI_TEST = (cot: 'id' | 'case_id') => `dedup_key IN (SELECT 'khan-dong:minitest:' || m.id || ':' || i.performer_user_id FROM case_interventions i JOIN mini_test m ON m.nhom_bo_tro = i.nhom_bo_tro
     WHERE i.${cot} = ?1 AND NOT EXISTS (SELECT 1 FROM case_interventions k WHERE k.nhom_bo_tro = i.nhom_bo_tro AND k.${cot} != ?1 AND k.status IN ('planned', 'started') AND k.performer_user_id = i.performer_user_id))`;
/** Câu xoá con → cha của MỘT PA (tham số ?1 = id PA). Tệp đọc riêng trước để xoá trong kho SAU khi chốt. */
const PA_F = 'SELECT id FROM case_followups WHERE intervention_id = ?1';
const CAU_XOA_PA: readonly string[] = [
  `DELETE FROM case_intervention_revisions WHERE intervention_id = ?1 OR followup_id IN (${PA_F})`,
  `DELETE FROM case_followups WHERE intervention_id = ?1`,
  `UPDATE case_interventions SET superseded_by = NULL WHERE superseded_by = ?1`,
  `UPDATE task_students SET intervention_id = NULL WHERE intervention_id = ?1`,
  `DELETE FROM attachments WHERE owner_type = 'case_intervention' AND owner_id = ?1`,
  `DELETE FROM journey_events WHERE ref_table = 'case_interventions' AND ref_id = ?1`,
  `DELETE FROM notifications WHERE entity_type = 'case_intervention' AND entity_id = ?1`,
  `DELETE FROM notifications WHERE ${KHAN_CUA(DONG_CUA_PA, 'CAST(?1 AS INTEGER)')} OR ${KHAN_MINI_TEST('id')}`,
  `DELETE FROM case_interventions WHERE id = ?1`,
];
/** Câu xoá con → cha của MỘT Case báo tay (tham số ?1 = id Case) — mọi bảng trỏ `sos_cases` / PA của nó (đối chiếu `schema.sql`, như `xoaHocVien`). */
const CASE_I = 'SELECT id FROM case_interventions WHERE case_id = ?1';
const CAU_XOA_CASE: readonly string[] = [
  `UPDATE sos_cases SET previous_case_id = NULL WHERE previous_case_id = ?1`,
  `UPDATE tasks SET source_sos_case_id = NULL WHERE source_sos_case_id = ?1`,
  `UPDATE case_signals SET case_id = NULL WHERE case_id = ?1`,
  `UPDATE ban_chup_luot SET case_id = NULL WHERE case_id = ?1`,
  `UPDATE task_students SET case_id = NULL, intervention_id = NULL WHERE case_id = ?1 OR intervention_id IN (${CASE_I})`,
  `DELETE FROM task_case_links WHERE case_id = ?1`,
  `DELETE FROM case_intervention_revisions WHERE case_id = ?1 OR intervention_id IN (${CASE_I})`,
  `DELETE FROM case_followups WHERE case_id = ?1 OR intervention_id IN (${CASE_I})`,
  `UPDATE case_interventions SET superseded_by = NULL WHERE superseded_by IN (${CASE_I}) AND case_id != ?1`,
  `DELETE FROM attachments WHERE (owner_type = 'sos_case' AND owner_id = ?1) OR (owner_type = 'case_intervention' AND owner_id IN (${CASE_I}))`,
  `DELETE FROM journey_events WHERE (ref_table = 'sos_cases' AND ref_id = ?1) OR (ref_table = 'case_interventions' AND ref_id IN (${CASE_I}))`,
  `DELETE FROM notifications WHERE (entity_type = 'sos_case' AND entity_id = ?1) OR (entity_type = 'case_intervention' AND entity_id IN (${CASE_I}))`,
  `DELETE FROM notifications WHERE dedup_key GLOB 'khan-dong:*' AND (${KHAN_CUA(DONG_CUA_CASE, 'CAST(?1 AS INTEGER)')}
     OR EXISTS (SELECT 1 FROM sos_cases s WHERE s.id = ?1 AND s.topic = 'speaking' AND (${KHAN_CUA(DONG_CUA_LUOT_S, 's.attempt_id')}))
     OR EXISTS (SELECT 1 FROM case_interventions i WHERE i.case_id = ?1 AND (${KHAN_CUA(DONG_CUA_PA, 'i.id')}))
     OR ${KHAN_MINI_TEST('case_id')})`,
  `DELETE FROM case_interventions WHERE case_id = ?1`,
  `DELETE FROM case_issues WHERE case_id = ?1`,
  `DELETE FROM case_sources WHERE case_id = ?1`,
  `DELETE FROM case_milestones WHERE case_id = ?1`,
  `DELETE FROM sos_case_history WHERE case_id = ?1`,
  `DELETE FROM sos_cases WHERE id = ?1`,
];

/**
 * XOÁ CASE (PR-LUI-a2; N37 chủ SP 05/11: kể cả Case đã có PA / kết quả, đã hoàn thành) — quyền + cách xoá ở `cachXoaCase` ('xin' → thẻ Chờ duyệt).
 * Xoá hẳn dòng ở mọi bảng trỏ Case; PA + kết quả PA vào Thùng rác CÙNG mục (khôi phục cùng lô); thẻ Chờ duyệt đang chờ tự đóng; nhật ký `case.delete`.
 */
export function xoaCase(p: Principal, caseId: number, lyDo?: unknown): { ok: true; thungRacId: number } | ReturnType<typeof xinXoa> {
  const c = loadCase(caseId);
  const pa = db().prepare('SELECT * FROM case_interventions WHERE case_id = ?').all(caseId) as any[];
  const cach = cachXoaCase(p, c, pa);
  if (!cach) throw forbidden('Bạn không có quyền xoá Case này — nhờ người phụ trách Case hoặc Head.');
  if (cach === 'xin') {
    const chu = typeof lyDo === 'string' ? lyDo.trim() : '';   // N636: bắt buộc; trang mở từ trước bản này không có ô → câu báo chỉ cách làm
    if (!duLyDoBuoc(chu)) throw badRequest('Ghi lý do xin xoá Case (ít nhất 3 chữ cái). Chưa thấy ô Lý do thì tải lại trang.');
    if (chu.length > TRAN_CHU_DAI) throw loi(400, '{label} quá dài (tối đa {max} ký tự).', { label: 'Lý do', max: TRAN_CHU_DAI });
    return xinXoa(p, { doiTuongLoai: 'sos_case', doiTuongId: caseId }, c, {
      ten: tenNganCaseSv(c), soPa: pa.length,
      soKetQua: (db().prepare('SELECT COUNT(*) n FROM case_followups WHERE case_id = ? AND intervention_id IS NOT NULL').get(caseId) as any).n,
    }, chu);
  }
  return tx(() => xoaCaseTrongTx(p, c));
}
/**
 * N206 Q6 (chủ SP 11/12: "Phải case có mô tả mới được xác nhận PA nhé, xóa mấy trường hợp quá cũ đi thôi") — HỆ THỐNG dọn MỘT Case thiếu mô tả quá cũ:
 * cùng đường `xoaCase` (Case + PA chờ vào Thùng rác cùng mục, Khôi phục được), nhật ký riêng. Trong tx của nơi gọi.
 */
export function xoaCaseThieuMoTa(caseId: number): number {
  return xoaCaseTrongTx(null, loadCase(caseId), 'case.don_thieu_mo_ta').thungRacId;
}
/** N271 f: hết SOS khi còn tạm, Case chưa có PA — Case vào Thùng rác (Khôi phục được), không xoá hẳn. Trong tx của nơi gọi. */
export function boCaseTamVaoThungRac(caseId: number): number {
  return xoaCaseTrongTx(null, loadCase(caseId), 'case.bo_tam').thungRacId;
}
const paCuaCase = (caseId: number): any[] => db().prepare('SELECT * FROM case_interventions WHERE case_id = ?').all(caseId) as any[];
/** Thẻ chờ duyệt của Case và của PA trong Case (`?1` = Case). */
const DK_THE_CASE = `trang_thai = 'cho' AND ((doi_tuong_loai = 'sos_case' AND doi_tuong_id = ?1)
    OR (doi_tuong_loai = 'intervention' AND doi_tuong_id IN (${CASE_I})))`;
const theChoCuaCase = (caseId: number): string[] => (db().prepare(`SELECT id FROM yeu_cau_duyet WHERE ${DK_THE_CASE}`).all(caseId) as any[]).map((r) => `duyet_ket_qua:${r.id}`);
const tepCuaCase = (caseId: number): string[] => (db().prepare(`SELECT url FROM attachments WHERE kind = 'file' AND ((owner_type = 'sos_case' AND owner_id = ?1)
      OR (owner_type = 'case_intervention' AND owner_id IN (${CASE_I})))`).all(caseId) as any[]).map((r) => r.url);
const tenHv = (id: number): string | undefined => (db().prepare('SELECT full_name FROM students WHERE id = ?').get(id) as any)?.full_name;
/** Đợt 21: các câu đọc của `xoaCaseTrongTx`, mỗi hàm một câu để đi chung lượt mạng (`docTruocGhi` / `docKhiMo`). */
export function docChoXoaCase(caseId: number, studentId: number): (() => unknown)[] {
  const conn = db(), chup = () => new BoChup(conn);
  return [
    () => caseTitleOf(loadCase(caseId)), () => paCuaCase(caseId), () => chup().ghiGoc('students', studentId), () => theChoCuaCase(caseId), () => chup().chupSua('yeu_cau_duyet', DK_THE_CASE, caseId),
    () => { for (const iv of paCuaCase(caseId)) chotYeuCau(conn, { doiTuongLoai: 'intervention', doiTuongId: iv.id }, 'tu_dong'); }, () => chotYeuCau(conn, { doiTuongLoai: 'sos_case', doiTuongId: caseId }, 'tu_dong'),
    () => tepCuaCase(caseId), () => chup().chupSua('case_signals', 'case_id = ?', caseId), () => tenHv(studentId),
    ...CAU_XOA_CASE.map((sql) => () => chup().chup(sql, caseId)),
  ];
}
/** Phần xoá của `xoaCase` (trong tx của nơi gọi — `xoaCase`, hộp duyệt, dọn hệ thống `xoaCaseThieuMoTa`: `p` null). */
function xoaCaseTrongTx(p: Principal | null, c: any, action = 'case.delete'): { ok: true; thungRacId: number } {
  const conn = db();
  const caseId = c.id as number;
  /* Q-RL2a: chụp mọi dòng sắp mất / đổi vào thùng rác cùng giao dịch — Hoàn tác / Khôi phục 30 ngày; tệp trong kho giữ tới khi dọn thùng rác. */
  const chup = new BoChup(conn);
  const pa = paCuaCase(caseId);
  chup.ghiGoc('students', c.student_id ?? c.eff_student_id);   // khôi phục so lại: id em có thể đã thuộc em khác
  const the = theChoCuaCase(caseId);
  chup.chupSua('yeu_cau_duyet', DK_THE_CASE, caseId);
  /* Chuông "Tự đóng: Case đã xoá" gửi người xin — khôi phục gỡ / trả lại (thẻ về Chờ duyệt). */
  chup.theoDoi('notifications', the.length ? `dedup_key IN (${the.map(() => '?').join(',')})` : '0', the, () => {
    for (const iv of pa) chotYeuCau(conn, { doiTuongLoai: 'intervention', doiTuongId: iv.id }, 'tu_dong', { lyDo: 'Case đã xoá' });
    chotYeuCau(conn, { doiTuongLoai: 'sos_case', doiTuongId: caseId }, 'tu_dong', { lyDo: 'Case đã xoá' });
  });
  chup.tep.push(...tepCuaCase(caseId));
  /* VIEC-SAU-LOGIC ([XM] #923): tín hiệu của Case giữ dấu "Case đã xoá" — nhập lại điểm cùng lượt + kỹ năng không sinh lại (Khôi phục trả lại dòng cũ). */
  chup.chupSua('case_signals', 'case_id = ?', caseId);
  conn.prepare('UPDATE case_signals SET resolution_note = ?, updated_at = ? WHERE case_id = ?').run(TIN_HIEU_CASE_DA_XOA, nowIso(), caseId);
  docTruocGhi(CAU_XOA_CASE.map((sql) => () => new BoChup(conn).chup(sql, caseId)));   // Đợt 21
  for (const sql of CAU_XOA_CASE) chup.chay(sql, caseId);
  const hv = tenHv(c.eff_student_id);
  const thungRacId = ghiThungRac(conn, { loai: 'case', doiTuongId: caseId, nhan: [caseTitleOf(c), hv].filter(Boolean).join(' · '),
    hocVienId: c.eff_student_id, classId: c.class_id, nguoi: p?.userId ?? null, chup });
  ghiNhatKy({ actorUserId: p?.userId ?? null, action, entityType: 'sos_case', entityId: caseId, entityLabel: caseTitleOf(c),
    before: { case: c, pa, soTep: chup.tep.length }, after: { thungRacId } });
  return { ok: true as const, thungRacId };
}

/**
 * OV-12c (chủ SP 14/10): HỆ THỐNG XOÁ HẲN Case SOS MT khi em đạt lại mà Case chưa có PA được xác nhận (`CASE_CHUA_DUNG` — không tệp, không kết
 * quả). Cùng bộ câu xoá với `xoaCase`; thẻ Chờ duyệt đang chờ tự đóng; nhật ký `case.xoa_overall_dat` chụp Case + PA. Chạy trong tx của nơi gọi.
 */
export function xoaCaseHeThong(conn: any, caseId: number, actor: number | null, lyDo: string, action = 'case.xoa_overall_dat') {
  const c = conn.prepare('SELECT * FROM sos_cases WHERE id = ?').get(caseId) as any;
  if (!c) return;
  const pa = conn.prepare('SELECT * FROM case_interventions WHERE case_id = ?').all(caseId) as any[];
  for (const iv of pa) chotYeuCau(conn, { doiTuongLoai: 'intervention', doiTuongId: iv.id }, 'tu_dong', { lyDo });
  chotYeuCau(conn, { doiTuongLoai: 'sos_case', doiTuongId: caseId }, 'tu_dong', { lyDo });
  const ten = caseTitleOf(c);
  for (const sql of CAU_XOA_CASE) conn.prepare(sql).run(caseId);
  ghiNhatKy({ actorUserId: actor, action, entityType: 'sos_case', entityId: caseId, entityLabel: ten, before: { case: c, pa }, after: { lyDo } });
}

/**
 * OV-13a (C, chủ SP 15/10) → N273 c18 (chủ SP 18/12, Q5): ai "Kết thúc sớm…" PA theo quy chế ở thẻ PA (một chỗ bấm) — GV phụ trách PA (người giữ việc /
 * ghi Kết quả theo vai, `gvPhuTrach`), GVCN lớp em đang học, Head / Quản trị trong phạm vi (`CASE_APPROVE`); Mở lại PA cùng quyền. Một hàm cho máy chủ
 * (`ketThucPaQuyChe`, `hoanTacKetThucPa`) và cờ nút (`viewer.coTheKetThucPa` cấp Case + `ketThucSom` từng PA).
 */
function coTheKetThucPa(p: Principal, c: any, gvPhuTrach = false): boolean {
  return gvPhuTrach || laGvcnLopDangHoc(p, c.current_class_id) || can(p, PERMISSIONS.CASE_APPROVE, { classId: c.class_id, studentId: c.eff_student_id });
}
const laGvPhuTrachPa = (p: Principal, iv: any, c: any) => giuCuaCase(c, [iv]).get(iv.id) === p.userId || quyenPaTheoVaiTro(p, iv, c);

/**
 * KẾT THÚC PA THEO QUY CHẾ SỚM (OV-13a C): PA quy chế ĐANG CHẠY (đã xác nhận) → khép `completed` / `ket_thuc_som` từ hôm nay, lý do bắt buộc.
 * Đợt 39b (N495 ⑮): chỉ người có quyền duyệt khép ngay; GV phụ trách, GVCN thì gửi thẻ `ket_thuc_pa`, PA chạy tới khi Head duyệt.
 * Nhật ký: mốc Case `ket_thuc_pa` (lý do + người) + hành trình + `case.intervention.complete`. Hết PA đang chạy → Case Hoàn thành được như mọi PA khép.
 */
export function ketThucPaQuyChe(p: Principal, interventionId: number, input: { lyDo?: unknown }) {
  const conn = db();
  const iv = conn.prepare('SELECT * FROM case_interventions WHERE id = ?').get(interventionId) as any;
  if (!iv) throw notFound('Không tìm thấy phương án.');
  const c = loadCase(iv.case_id);
  if (!coTheKetThucPa(p, c, laGvPhuTrachPa(p, iv, c))) throw forbidden('Chỉ GV phụ trách PA, GVCN lớp HV đang học hoặc Head kết thúc sớm PA theo quy chế.');
  if (iv.preset !== 1 || laBoTro(iv)) throw badRequest('Chỉ PA theo quy chế có "Kết thúc PA" ở đây — PA khác kết thúc khi ghi Kết quả.');
  if (c.status === 'done') throw badRequest('Case đã chốt — không còn PA để kết thúc.');
  chanPaChuaChay(iv, 'PA theo quy chế chưa được xác nhận — chưa chạy thì chưa có gì để kết thúc.');
  const lyDo = String(input?.lyDo ?? '').trim();
  if (lyDo.length < LY_DO_KET_THUC_PA_TOI_THIEU) throw loi(400, 'Ghi lý do kết thúc PA, ít nhất {n} ký tự.', { n: LY_DO_KET_THUC_PA_TOI_THIEU });
  if (lyDo.length > 500) throw badRequest('Lý do tối đa 500 ký tự.');
  /* Đợt 39b (N495 ⑮): không có quyền duyệt → gửi Head, PA chưa đổi. */
  if (!can(p, PERMISSIONS.CASE_APPROVE, { classId: c.class_id, studentId: c.eff_student_id })) {
    return tx(() => {
      guiKetThucPa(conn, iv, c, { nguoiXin: p.userId, lyDo, followupId: null, ngay: demoToday() });
      ghiNhatKy({ actorUserId: p.userId, action: 'case.intervention.end_request', entityType: 'case_intervention', entityId: interventionId, entityLabel: tenPaCua(iv), after: { lyDo } });
      return caseDetail(p, iv.case_id);
    });
  }
  return tx(() => {
    /* Q-RL2c (N24 ②): chụp để "Mở lại PA". Dòng Case không chụp: trạng thái Case suy từ PA (`dongBoTrangThaiCase` chạy lại sau khi đảo). */
    const { g } = chayCoChup(conn, dongKhepPa(interventionId, iv.case_id, 'ket_thuc_pa'), () => {
      dongTheKetThuc(conn, interventionId, p.userId);
      khepPaSom(conn, iv, c, { nguoi: p.userId, lyDo });
    });
    luuGhiDao(conn, { loai: 'ket_thuc_pa', bang: 'case_interventions', id: interventionId, nguoi: p.userId, ghi: g });
    return caseDetail(p, iv.case_id);
  });
}
/** Đợt 39b: gửi Head thẻ xin Kết thúc PA; đang có thẻ chờ thì nối lý do vào thẻ đó. Trong giao dịch của nơi gọi. */
function guiKetThucPa(conn: any, iv: any, c: any, o: { nguoiXin: number; lyDo: string; followupId: number | null; ngay: string; /** Sửa lần ghi có thẻ này: nơi gọi tự viết lại thẻ. */ khongNoi?: boolean }): void {
  const doiTuong = { loai: 'ket_thuc_pa' as const, doiTuongLoai: 'intervention', doiTuongId: iv.id as number };
  const moi = taoYeuCau(conn, { ...doiTuong, hocVienId: c.eff_student_id, lopId: c.class_id ?? null, nguoiXin: o.nguoiXin, lyDo: o.lyDo, duLieu: { followupId: o.followupId } });
  if (moi === null && !o.khongNoi) boSungYeuCau(conn, doiTuong, { lyDo: o.lyDo, duLieu: o.followupId == null ? undefined : { followupId: o.followupId }, ngay: o.ngay, nguoi: o.nguoiXin });
}
const LY_DO_PA_DA_KHEP = 'PA đã kết thúc';
/** PA khép bằng đường khác (Thay PA, lần cuối, Head tự khép) → thẻ xin Kết thúc PA còn chờ đóng ngay. */
export const dongTheKetThuc = (conn: any, paId: number, nguoi: number | null) => chotYeuCau(conn, { loai: 'ket_thuc_pa', doiTuongLoai: 'intervention', doiTuongId: paId }, 'tu_dong', { nguoiDuyet: nguoi, lyDo: LY_DO_PA_DA_KHEP });
/** Đợt 42a: PA đang chờ Head duyệt Kết thúc mà GV xác nhận chạy tiếp → thẻ rút cùng lúc (`theRut` của nhật ký xác nhận), Hoàn tác xác nhận trả lại (`traTheKetThuc`). */
const LY_DO_PA_CHAY_TIEP = 'GV xác nhận PA chạy tiếp';
export const paChoKetThuc = (conn: any, paIds: readonly number[]): number[] => (conn.prepare(`SELECT doi_tuong_id AS id FROM yeu_cau_duyet
  WHERE loai = 'ket_thuc_pa' AND doi_tuong_loai = 'intervention' AND trang_thai = 'cho' AND doi_tuong_id IN (SELECT value FROM json_each(?))`).all(JSON.stringify(paIds)) as { id: number }[]).map((r) => r.id);
export function rutTheKetThuc(conn: any, paIds: readonly number[], nguoi: number): number[] {
  const ds = paChoKetThuc(conn, paIds);
  for (const id of ds) chotYeuCau(conn, { loai: 'ket_thuc_pa', doiTuongLoai: 'intervention', doiTuongId: id }, 'tu_dong', { nguoiDuyet: nguoi, lyDo: LY_DO_PA_CHAY_TIEP });
  return ds;
}
/** PA đã khép thì thẻ không về Chờ duyệt nữa. */
export function traTheKetThuc(conn: any, paIds: readonly number[]): void {
  for (const id of paIds) if (conn.prepare(`SELECT 1 FROM case_interventions WHERE id = ? AND status = 'started'`).get(id)) moLaiTheKetThuc(conn, id, undefined, LY_DO_PA_CHAY_TIEP);
}
const docTheKetThuc = (conn: any, paId: number): any => conn.prepare(`SELECT id, trang_thai, ly_do_dong FROM yeu_cau_duyet
  WHERE loai = 'ket_thuc_pa' AND doi_tuong_loai = 'intervention' AND doi_tuong_id = ? ORDER BY id DESC LIMIT 1`).get(paId);
/** Bản đảo của lần kết thúc sớm: Head tự khép, hoặc quyết định Duyệt của thẻ xin gần nhất (`the`). */
const banKetThucPa = (conn: any, paId: number, the: { id: number; trang_thai: string } | undefined): BanGhiDao | null =>
  timGhiDao(conn, 'ket_thuc_pa', 'case_interventions', paId) ?? (the?.trang_thai === 'duyet' ? timGhiDao(conn, 'quyet_dinh', 'yeu_cau_duyet', the.id) : null);
/** Lần ghi khép PA bị hoàn tác / sửa → thẻ mà nó đóng chờ lại, chuông "Tự đóng" gỡ. */
export function moLaiTheKetThuc(conn: any, paId: number, chup?: BoChup, lyDo = LY_DO_PA_DA_KHEP): void {
  const y = docTheKetThuc(conn, paId);
  if (y?.trang_thai !== 'tu_dong' || y.ly_do_dong !== lyDo) return;
  chup?.chupSua('yeu_cau_duyet', 'id = ?', y.id);
  const xoaChuong = 'DELETE FROM notifications WHERE dedup_key = ?1', khoa = `duyet_ket_qua:${y.id}`;
  if (chup) chup.chay(xoaChuong, khoa); else conn.prepare(xoaChuong).run(khoa);
  conn.prepare(`UPDATE yeu_cau_duyet SET trang_thai = 'cho', nguoi_duyet = NULL, ly_do_dong = NULL, xu_ly_luc = NULL WHERE id = ?`).run(y.id);
  moiHanThe([y.id]);
}
/** Đảo xong một lần khép PA: thẻ của PA vừa về Chờ duyệt mà hạn đã qua thì có hạn mới. */
export function moiHanTheCuaPa(paId: number): void {
  moiHanThe((db().prepare(`SELECT id FROM yeu_cau_duyet WHERE trang_thai = 'cho' AND doi_tuong_loai = 'intervention'
    AND (doi_tuong_id = ?1 OR (loai = 'de_xuat_pa' AND doi_tuong_id = (SELECT superseded_by FROM case_interventions WHERE id = ?1)))`).all(paId) as { id: number }[]).map((y) => y.id));
}
/**
 * Dòng mà `khepPaSom` đổi, cho `chayCoChup` (Head tự khép) và `dao.duyet` (Head duyệt thẻ). `them`: loại thẻ của CHÍNH PA mà nơi gọi đóng cùng lúc
 * (duyệt thẻ thì không khai: hộp tự chụp thẻ đó, chuông của nó hộp tự xử lý khi huỷ).
 */
export function dongKhepPa(paId: number, caseId: number, them?: 'ket_thuc_pa'): DongChup[] {
  /* Thẻ gắn với PA của Case này (chỉ mục theo đối tượng). Điều kiện chuông phải bền qua lúc khép nên không lọc `trang_thai`. */
  const the = `doi_tuong_loai = 'intervention' AND doi_tuong_id IN (SELECT id FROM case_interventions WHERE case_id = ?1)
    AND ((loai = 'de_xuat_pa' AND json_extract(du_lieu, '$.thayPaId') = ?2) OR (loai = ?3 AND doi_tuong_id = ?2))`;
  const args = [caseId, paId, them ?? ''];
  return [
    { bang: 'case_interventions', dk: `id = ?2 OR id IN (SELECT doi_tuong_id FROM yeu_cau_duyet WHERE ${the} AND trang_thai = 'cho')`, args, k: 'sua' },
    { bang: 'yeu_cau_duyet', dk: `${the} AND trang_thai = 'cho'`, args, k: 'sua' },
    { bang: 'case_milestones', dk: `case_id = ? AND kind = 'ket_thuc_pa'`, args: [caseId], k: 'them' },
    { bang: 'journey_events', dk: 'dedup_key = ?', args: [`pa-ket-thuc:${paId}`], k: 'them' },
    { bang: 'notifications', dk: `dedup_key IN (SELECT 'duyet_ket_qua:' || id FROM yeu_cau_duyet WHERE ${the} UNION ALL SELECT 'tu_duyet:' || id FROM yeu_cau_duyet WHERE ${the})`, args, k: 'ca' },
  ];
}
/** Khép PA sớm từ hôm nay (Head tự khép, hoặc duyệt thẻ `ket_thuc_pa`; `nguoi` null = tự duyệt vì quá hạn). Trong giao dịch của nơi gọi. */
function khepPaSom(conn: any, iv: any, c: any, o: { nguoi: number | null; lyDo: string }): void {
  const today = demoToday(), ten = tenPaCua(iv);
  /* OV-13b: PA gốc đang chờ đổi PA → thẻ tự đóng + PA mới huỷ, gỡ con trỏ (Duyệt / Huỷ / Từ chối sau đó không còn đụng PA đã kết thúc). */
  for (const y of conn.prepare(`SELECT * FROM yeu_cau_duyet WHERE loai = 'de_xuat_pa' AND trang_thai = 'cho' AND json_extract(du_lieu, '$.thayPaId') = ?`).all(iv.id) as any[]) {
    chotYeuCau(conn, { loai: 'de_xuat_pa', doiTuongLoai: 'intervention', doiTuongId: y.doi_tuong_id }, 'tu_dong', { nguoiDuyet: o.nguoi, lyDo: 'PA gốc đã kết thúc' });
    rutDoiPa(y);
  }
  conn.prepare(`UPDATE case_interventions SET status = 'completed', completed_date = ?, closed_reason = 'ket_thuc_som', updated_at = ? WHERE id = ?`)
    .run(today, nowIso(), iv.id);
  conn.prepare(`INSERT INTO case_milestones (case_id, kind, occurred_on, note, created_by, created_at) VALUES (?, 'ket_thuc_pa', ?, ?, ?, ?)`)
    .run(iv.case_id, today, `${ten} — ${o.lyDo}`, o.nguoi, nowIso());
  dongBoTrangThaiCase(iv.case_id);
  addJourney({
    studentId: c.eff_student_id, cycleId: c.eff_cycle_id, eventType: 'intervention', eventDate: today, title: `Kết thúc PA: ${ten.slice(0, 60)}`, detail: o.lyDo,
    refTable: 'case_interventions', refId: iv.id, createdBy: o.nguoi, dedupKey: `pa-ket-thuc:${iv.id}`,
  });
  writeAudit({
    actorUserId: o.nguoi, action: 'case.intervention.complete', entityType: 'case_intervention', entityId: iv.id, entityLabel: ten,
    before: { status: iv.status, followupDue: iv.followup_due ?? null }, after: { status: 'completed', closedReason: 'ket_thuc_som', lyDo: o.lyDo },
  });
}
/** Duyệt thẻ `ket_thuc_pa` (hộp duyệt, trong giao dịch của hộp). */
export function apDungKetThucPa(nguoi: number | null, paId: number, lyDo: string): void {
  const iv = docPaTheoId(paId);
  if (iv?.status !== 'started') throw badRequest('PA không còn chạy, không cần kết thúc.');
  khepPaSom(db(), iv, loadCase(iv.case_id), { nguoi, lyDo });
}

/**
 * N131 ② (PR-2): HV VẮNG buổi PA, XẾP BÙ tuần sau → PA chạy tiếp, hạn kỳ kết quả dời +1 tuần; PA quy chế dời cả mốc (`followup_due` — lần sau không thành
 * "Kết quả cuối" sớm); Bổ trợ miễn phí dời cả mốc + hạn Mini Test. Không giới hạn số lần (PTA chốt ④). Áp cho PA + anh em cùng nhóm bổ trợ của CÙNG HV.
 * Quyền = ghi kết quả PA (đường thường — GV cũ chỉ ghi nốt lần cuối, không xếp bù). Chặn: PA chưa chạy / chờ Head duyệt / đã khép, Case đã hoàn thành.
 * Rà #2561: chụp giá trị trước (`ghi_dao` loại `xep_bu`) — `lui` = Hoàn tác lần xếp bù MỚI NHẤT, trả đúng giá trị đã chụp; đã đổi giữa chừng → 409.
 */
export function xepBuPa(p: Principal, interventionId: number, o: { lui?: boolean } = {}) {
  /* Rà chặn cứng ⑦: Case đã hoàn thành → hỏi rồi Mở lại Case cùng giao dịch (thay câu chặn "mở lại Case trước"). */
  if (!o.lui) return moLaiRoiLam(p, caseCuaPa(interventionId), 'Case đã chốt — mở lại Case rồi xếp bù?', () => xepBuPaGoc(p, interventionId, o));
  return xepBuPaGoc(p, interventionId, o);
}
function xepBuPaGoc(p: Principal, interventionId: number, o: { lui?: boolean }) {
  const conn = db();
  const iv = conn.prepare('SELECT * FROM case_interventions WHERE id = ?').get(interventionId) as any;
  if (!iv) throw notFound('Không tìm thấy phương án.');
  const c = loadCase(iv.case_id);
  if (kiemQuyenPa(p, iv, c) === 'gv-cu') throw forbidden('GV cũ chỉ ghi nốt kết quả lần cuối — không xếp bù được.');
  if (o.lui) {
    return tx(() => {
      const g = timGhiDao(conn, 'xep_bu', 'case_interventions', interventionId);
      if (!g) throw conflict('PA này không có lần xếp bù nào để hoàn tác.');
      daoLai(conn, g, p.userId);
      writeAudit({ actorUserId: p.userId, action: 'pa.xep_bu_hoan_tac', entityType: 'case_intervention', entityId: interventionId, entityLabel: 'Hoàn tác xếp bù',
        before: { hanKy: iv.action_due, moc: iv.followup_due }, after: { ghiDaoId: g.id } });
      return caseDetail(p, iv.case_id);
    });
  }
  chanPaChuaChay(iv, 'PA theo quy chế chưa được xác nhận — chưa chạy thì chưa xếp bù được.');
  if (iv.status !== 'started') throw badRequest('PA không đang chạy — không xếp bù được.');
  if (c.status === 'done') throw badRequest('Case đã chốt — mở lại Case trước khi xếp bù.');
  const ds = iv.nhom_bo_tro
    ? conn.prepare(`SELECT iv.* FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id WHERE iv.nhom_bo_tro = ? AND iv.status = 'started' AND ${HV_CUA_CASE()} = ?`).all(iv.nhom_bo_tro, c.eff_student_id) as any[]
    : [iv];
  return tx(() => {
    const g = new GhiDao(conn);
    g.sua('case_interventions', `id IN (${ds.map(() => '?').join(',')})`, ...ds.map((r) => r.id));
    for (const r of ds) {
      const no = r.ky_4_tuan_tu && r.action_due?.slice(0, 10) === r.ky_4_tuan_tu;   // Đợt 35a: dời lần đang nợ thì M dời theo, kỳ sau vẫn đủ 4 tuần
      conn.prepare('UPDATE case_interventions SET action_due = ?, followup_due = ?, ky_4_tuan_tu = ?, updated_at = ? WHERE id = ?')
        .run(r.action_due ? addDays(r.action_due, 7) : r.action_due, (r.preset === 1 || r.kind === 'bo_tro_mien_phi') && r.followup_due ? addDays(r.followup_due, 7) : r.followup_due,
          no ? addDays(r.ky_4_tuan_tu, 7) : r.ky_4_tuan_tu, nowIso(), r.id);
    }
    if (iv.kind === 'bo_tro_mien_phi' && iv.nhom_bo_tro) {
      const mts = conn.prepare(`SELECT id, ngay_du_kien, han FROM mini_test m WHERE nhom_bo_tro = ? AND student_id = ? AND ${MINI_TEST_CHO_SQL()}`).all(iv.nhom_bo_tro, c.eff_student_id) as any[];
      if (mts.length) g.sua('mini_test', `id IN (${mts.map(() => '?').join(',')})`, ...mts.map((m) => m.id));
      for (const m of mts) conn.prepare('UPDATE mini_test SET ngay_du_kien = ?, han = ? WHERE id = ?').run(addDays(m.ngay_du_kien, 7), addDays(m.han, 7), m.id);
    }
    luuGhiDao(conn, { loai: 'xep_bu', bang: 'case_interventions', id: interventionId, nguoi: p.userId, ghi: g });
    writeAudit({ actorUserId: p.userId, action: 'pa.xep_bu', entityType: 'case_intervention', entityId: interventionId, entityLabel: 'HV vắng — xếp bù tuần sau',
      before: { hanKy: iv.action_due, moc: iv.followup_due }, after: { hanKy: iv.action_due ? addDays(iv.action_due, 7) : null } });
    return caseDetail(p, iv.case_id);
  });
}

/**
 * MỞ LẠI PA ĐÃ KẾT THÚC SỚM (Q-RL2c, N24 ② — Hoàn tác 5 s + nút "Mở lại PA"): đảo đúng lần `ketThucPaQuyChe` mới nhất — PA về đang chạy, thẻ đổi PA
 * (nếu đã tự đóng) về chờ, mốc / Hành trình / chuông của lần đó gỡ. Quyền = quyền Kết thúc PA theo Case HIỆN TẠI. Đã có thay đổi sau (ghi kết quả, sửa PA,
 * thẻ đã xử lý, chuông đã đọc…) hoặc Case đã hoàn thành → 409, không đảo nửa chừng. Nhật ký `case.intervention.reopen`.
 */
export function hoanTacKetThucPa(p: Principal, interventionId: number) {
  const conn = db();
  const iv = conn.prepare('SELECT * FROM case_interventions WHERE id = ?').get(interventionId) as any;
  if (!iv) throw notFound('Không tìm thấy phương án.');
  const c = loadCase(iv.case_id);
  if (!coTheKetThucPa(p, c, laGvPhuTrachPa(p, iv, c))) throw forbidden('Chỉ GV phụ trách PA, GVCN lớp HV đang học hoặc Head mở lại PA đã kết thúc.');
  return tx(() => {
    /* Trong giao dịch: Case vừa được Đóng chen giữa lúc kiểm và lúc đảo không lọt qua. */
    /* RKC-2a: Case đã hoàn thành → hỏi rồi Mở lại Case cùng giao dịch. */
    if ((conn.prepare('SELECT status FROM sos_cases WHERE id = ?').get(iv.case_id) as any)?.status === 'done') {
      canXacNhan('Case đã chốt — mở lại Case rồi mở lại PA?', undefined, 'Mở lại và lưu');
      moLaiCase(p, iv.case_id, { paVe: true });
    }
    const the = docTheKetThuc(conn, interventionId), r = banKetThucPa(conn, interventionId, the);
    if (!r) throw conflict('PA này không có lần Kết thúc PA nào để hoàn tác.');
    daoLai(conn, r, p.userId);
    /* PA kết thúc qua thẻ Head duyệt: bản đảo trả thẻ về chờ → đóng luôn, tin "đã duyệt" cũ thay bằng tin mở lại. */
    if (r.bang === 'yeu_cau_duyet') {
      conn.prepare('DELETE FROM notifications WHERE dedup_key IN (?, ?)').run(`duyet_ket_qua:${the.id}`, `tu_duyet:${the.id}`);
      chotYeuCau(conn, { loai: 'ket_thuc_pa', doiTuongLoai: 'intervention', doiTuongId: interventionId }, 'tu_dong', { nguoiDuyet: p.userId, lyDo: 'PA đã được mở lại' });
    }
    moiHanTheCuaPa(interventionId);
    dongBoTrangThaiCase(iv.case_id);
    const sau = conn.prepare('SELECT status, closed_reason FROM case_interventions WHERE id = ?').get(interventionId) as any;
    writeAudit({
      actorUserId: p.userId, action: 'case.intervention.reopen', entityType: 'case_intervention', entityId: interventionId,
      entityLabel: tenPaCua(iv),
      before: { status: iv.status, closedReason: iv.closed_reason ?? null }, after: { status: sau?.status ?? null, closedReason: sau?.closed_reason ?? null, ghiDaoId: r.id },
    });
    return caseDetail(p, iv.case_id);
  });
}

/**
 * XOÁ PA (PR-LUI-a2; N37 chủ SP 05/11) — quyền + cách xoá ở `cachXoaPa` (PA theo quy chế, người không phải QL → thẻ Chờ duyệt), kể cả PA đã ghi kết quả,
 * Case đã hoàn thành. Xoá PA + mọi kết quả tuần + lịch sử điều chỉnh + tệp vào Thùng rác; thẻ Chờ duyệt đang chờ của PA tự đóng. Hết PA → Case về "Mới mở".
 */
export function xoaPa(p: Principal, interventionId: number): { ok: true; caseId: number; thungRacId: number } | ReturnType<typeof xinXoa> {
  const conn = db();
  const iv = conn.prepare('SELECT * FROM case_interventions WHERE id = ?').get(interventionId) as any;
  if (!iv) throw notFound('Không tìm thấy phương án');
  const c = loadCase(iv.case_id);
  const cach = quyenXoaPa(p, iv, c);
  if (!cach) throw forbidden('Bạn không có quyền xoá PA này — nhờ người phụ trách Case hoặc Head.');
  if (cach === 'xin') {
    return xinXoa(p, { doiTuongLoai: 'intervention', doiTuongId: interventionId }, c, {
      ten: tenPaCua(iv), caseId: c.id, tenCase: tenNganCaseSv(c),
      soKetQua: (conn.prepare('SELECT COUNT(*) n FROM case_followups WHERE intervention_id = ?').get(interventionId) as any).n,
    });
  }
  /* Đợt 62b ④: chỉ người có quyền duyệt Case xoá mới đặt lại hạn; GV tự thêm rồi tự xoá thì hạn về đúng hạn trước đó. */
  return tx(() => xoaPaTrongTx(p, iv, c, { datHan: can(p, PERMISSIONS.CASE_APPROVE, { classId: c.class_id, studentId: c.eff_student_id }) }));
}
/** Phần xoá của `xoaPa` (trong tx của nơi gọi — `xoaPa`, hộp duyệt, migrate `prPaTrung0711` với `userId` null). Tệp trong kho giữ tới khi dọn thùng rác. */
export function xoaPaTrongTx(p: { userId: number | null }, iv: any, c: any, { lyDo = 'PA đã xoá', datHan = false }: { lyDo?: string; datHan?: boolean } = {}): { ok: true; caseId: number; thungRacId: number } {
  const conn = db();
  const chup = new BoChup(conn);
  const ketQua = conn.prepare('SELECT * FROM case_followups WHERE intervention_id = ? ORDER BY id').all(iv.id) as any[];
  goPaTrongTx(conn, iv, { lyDo }, chup.tep, chup);
  const docTenHv = () => (conn.prepare('SELECT full_name FROM students WHERE id = ?').get(c.eff_student_id) as any)?.full_name;
  if (datHan) docTruocGhi([() => datHanThemPaHomNay(iv.case_id), docTenHv]);   // một lượt mạng
  const hanThemPaDoi = datHan ? datHanThemPaHomNay(iv.case_id) : null;   // Đợt 62b ④: Head xoá PA cuối cùng → hạn Thêm PA từ hôm nay; Khôi phục trả hạn cũ
  const hv = docTenHv();
  const thungRacId = ghiThungRac(conn, { loai: 'pa', doiTuongId: iv.id, nhan: [iv.description ?? iv.kind, caseTitleOf(c), hv].filter(Boolean).join(' · '),
    hocVienId: c.eff_student_id, classId: c.class_id, nguoi: p.userId, chup, ...(hanThemPaDoi ? { phu: { hanThemPa: hanThemPaDoi } } : {}) });
  writeAudit({ actorUserId: p.userId, action: 'intervention.delete', entityType: 'case_intervention', entityId: iv.id,
    entityLabel: iv.description ?? iv.kind, before: { pa: iv, ketQua, soTep: chup.tep.length }, after: { thungRacId, lyDo } });
  return { ok: true as const, caseId: iv.case_id as number, thungRacId };
}

/**
 * XOÁ MỘT KẾT QUẢ PA (VIEC-SAU-LOGIC, N37 — ⋯ dòng Kết quả ở Lịch sử Case). Quyền `quyenXoaKetQua` (N420): PA theo quy chế, người không phụ trách Case,
 * không phải QL → thẻ Xin xoá. Dòng kết quả (+ buổi Tutor, mốc Hành trình) vào Thùng rác — Hoàn tác / Khôi phục trả lại; dòng Điều chỉnh của lần cũ giữ (bỏ nối). Lần ghi GẦN NHẤT
 * của PA: PA về như ngay trước lần ghi (cùng hàm với Hoàn tác kết quả) để việc Kết quả kỳ đó hiện lại. Không đảo được hệ quả lớn → 400 nói bước tiếp.
 */
export function xoaKetQuaPa(p: Principal, followupId: number): { ok: true; caseId: number; thungRacId: number } | ReturnType<typeof xinXoa> {
  const conn = db();
  const f = conn.prepare('SELECT * FROM case_followups WHERE id = ?').get(followupId) as any;
  if (!f?.intervention_id) throw notFound('Không tìm thấy kết quả PA.');
  const iv = conn.prepare('SELECT * FROM case_interventions WHERE id = ?').get(f.intervention_id) as any;
  const c = loadCase(f.case_id);
  const cach = quyenXoaKetQua(p, iv, c);
  if (!cach) throw forbidden('Bạn không có quyền xoá kết quả PA này — nhờ người đã ghi hoặc Head.');
  /* Rà #2561: chặn TRƯỚC khi gửi thẻ xin xoá — lần ghi cuối có Mini Test / "Không làm Mini Test" chỉ đảo bằng Sửa / Hoàn tác. */
  if (laLanCuoiMiniTest(f) && !conn.prepare('SELECT 1 FROM case_followups WHERE intervention_id = ? AND id > ? LIMIT 1').get(iv.id, f.id)) {
    throw badRequest('Lần ghi này có Mini Test — dùng Sửa kết quả.');
  }
  if (cach === 'xin') {
    return xinXoa(p, { doiTuongLoai: 'case_followup', doiTuongId: f.id }, c, { ten: `${tenPaCua(iv)} · ${shortDate(f.observed_on, demoToday())}`, caseId: c.id, paId: iv.id, tenCase: tenNganCaseSv(c) });
  }
  return tx(() => xoaKetQuaTrongTx(p, f.id));
}
/** Lần ghi CUỐI kèm Mini Test (cả "Không làm Mini Test") — Xoá kết quả không đảo được Mini Test. */
const laLanCuoiMiniTest = (f: any): boolean => f.mini_test_id != null;
/** Tên PA để hiện: PA "Khác" lấy Tên phương án, loại khác lấy mô tả, chưa có thì tên loại. */
const tenPaCua = (iv: any): string => tenKhac(iv) ?? ((iv.description ?? '').trim() || (INTERVENTION_KIND_LABEL[iv.kind as InterventionKind] ?? iv.kind));
/** Phần xoá của `xoaKetQuaPa` (trong tx của nơi gọi — `xoaKetQuaPa` hoặc hộp duyệt). Đọc lại dòng trong giao dịch. */
function xoaKetQuaTrongTx(p: Principal, followupId: number): { ok: true; caseId: number; thungRacId: number } {
  const conn = db();
  const f = conn.prepare('SELECT * FROM case_followups WHERE id = ?').get(followupId) as any;
  if (!f) throw notFound('Không tìm thấy kết quả PA.');
  const iv = conn.prepare('SELECT * FROM case_interventions WHERE id = ?').get(f.intervention_id) as any;
  /* Rà bảo mật #957 (c): quyền xét lại TRONG giao dịch, theo Case / PA vừa đọc (QL duyệt thẻ: CASE_APPROVE → 'ngay'). */
  const c = loadCase(f.case_id);
  if (quyenXoaKetQua(p, iv, c) !== 'ngay') throw forbidden('Bạn không có quyền xoá kết quả PA này.');
  /* (b): thẻ đang chờ (Xin hỗ trợ / Đề xuất PA) gắn với CHÍNH lần ghi này — kết quả nào cũng chặn, không chỉ lần gần nhất. */
  if (conn.prepare(`SELECT 1 FROM yeu_cau_duyet WHERE trang_thai = 'cho' AND loai IN ('xin_y_kien', 'de_xuat_pa', 'ket_thuc_pa', 'ket_thuc_case') AND json_extract(du_lieu, '$.followupId') = ?`).get(f.id)) {
    throw badRequest('Kết quả này đang chờ Head trả lời — rút thẻ Chờ duyệt trước khi xoá.');
  }
  const ganNhat = !conn.prepare('SELECT 1 FROM case_followups WHERE intervention_id = ? AND id > ? LIMIT 1').get(iv.id, f.id);
  const daoPa = ganNhat && !!f.next_step && paKhopLanGhi(f.next_step, iv);
  let dao: number | null = null;   // Đợt 53c: bản đảo của lần mở lại Case
  if (daoPa) {
    if (c.status === 'done') dao = moLaiCoChup(p.userId, c.eff_student_id, c, () => moLaiCaseXong(p, [c.id], 'Case đã chốt — mở lại Case rồi xoá kết quả gần nhất?', 'Mở lại và xoá', { paVe: true }));   // RKC-2b
    if (laLanCuoiMiniTest(f)) throw badRequest('Lần ghi này có Mini Test — dùng Sửa kết quả.');
    if (conn.prepare(`SELECT 1 FROM yeu_cau_duyet WHERE trang_thai = 'cho' AND loai IN ('xin_y_kien', 'de_xuat_pa', 'ket_thuc_pa') AND doi_tuong_loai = 'intervention' AND doi_tuong_id = ?`).get(iv.id)) {
      throw badRequest('PA đang chờ Head trả lời — rút thẻ Chờ duyệt trước khi xoá kết quả.');
    }
  }
  /* Đợt 39b (N494): lần ghi đã Thay PA, hoặc lần cuối mở PA cho đợt theo dõi → PA mới vào cùng mục Thùng rác; PA cũ chạy tiếp thì mốc về như trước. */
  const ban = daoPa ? banCuoiCua(conn, f) : null;
  const paMoi = daoPa ? docPaTheoId(f.next_step === 'propose' ? iv.superseded_by : ban && paMoiCua(ban)) : null;
  if (paMoi && conn.prepare('SELECT 1 FROM case_followups WHERE intervention_id = ? LIMIT 1').get(paMoi.id)) throw badRequest('PA mới đã có kết quả — xoá kết quả của PA mới trước.');
  if (paMoi && (paMoi.approval_state === 'approved' || paMoi.approval_state === 'declined')) throw badRequest('Head đã trả lời PA mới — xoá PA mới trước rồi xoá kết quả này.');
  const chup = new BoChup(conn);
  chup.ghiGoc('case_interventions', iv.id);   // khôi phục so lại: id PA có thể đã thuộc PA khác
  /* Rà bảo mật #957 (P1): KHÔNG chụp dòng Case — khôi phục tính lại trạng thái (`dongBoTrangThaiCase`), không ghi đè thay đổi sau lúc xoá. Dòng PA chỉ chụp
     khi đảo (lần gần nhất); khôi phục chặn 409 nếu PA đã đổi sau lúc xoá (`khoiPhucRac`). */
  if (daoPa) {
    chup.chupSua('case_interventions', 'id = ?', iv.id);
    if (paMoi) goPaTrongTx(conn, paMoi, { nguoiDuyet: p.userId, lyDo: 'Kết quả PA đã xoá' }, chup.tep, chup);
    traDieuChinh(conn, [f.id]);
    const moc = ban && paTruocCua(ban, iv.id);
    if (moc) conn.prepare('UPDATE case_interventions SET followup_due = ?, moc_quy_che = ?, moc_tu_luot = ? WHERE id = ?').run(moc.followup_due, moc.moc_quy_che, moc.moc_tu_luot, iv.id);
    traPaVeTruocLanGhi(conn, f, iv, nowIso());
    if (f.next_step === 'complete' || f.next_step === 'propose') moLaiTheKetThuc(conn, iv.id, chup);
    chup.chay('DELETE FROM case_intervention_revisions WHERE followup_id = ?1', f.id);
  } else chup.chay('UPDATE case_intervention_revisions SET followup_id = NULL WHERE followup_id = ?1', f.id);
  dongTheCho(conn, 'case_followup', f.id, { lyDo: 'Kết quả PA đã xoá' }, chup);
  chup.chay(`DELETE FROM journey_events WHERE ref_table = 'case_followups' AND ref_id = ?1`, f.id);
  chup.chay('DELETE FROM case_followups WHERE id = ?1', f.id);
  dongBoTrangThaiCase(c.id);
  const hv = (conn.prepare('SELECT full_name FROM students WHERE id = ?').get(c.eff_student_id) as any)?.full_name;
  const thungRacId = ghiThungRac(conn, { loai: 'ket_qua_pa', doiTuongId: f.id, nhan: [`Kết quả ${shortDate(f.observed_on, demoToday())}`, tenPaCua(iv), hv].filter(Boolean).join(' · '),
    hocVienId: c.eff_student_id, classId: c.class_id, nguoi: p.userId, chup,
    ...(daoPa && c.status === 'done' ? { phu: { caseXong: { caseId: c.id, hv: c.eff_student_id, dao, dau: dauCase(c.eff_student_id, c.id), luc: nowIso() } satisfies CaseLucXoa } } : {}) });
  writeAudit({ actorUserId: p.userId, action: 'case.result.delete', entityType: 'case_intervention', entityId: iv.id, entityLabel: tenPaCua(iv),
    before: anhLanGhi(f), after: { thungRacId, paVeTruoc: daoPa } });
  return { ok: true as const, caseId: c.id as number, thungRacId };
}

/** Thẻ Chờ duyệt đang chờ của đối tượng sắp xoá tự đóng; có `chup` thì chụp thẻ + chuông để Khôi phục trả lại. */
function dongTheCho(conn: any, doiTuongLoai: 'intervention' | 'case_followup', doiTuongId: number, the: { nguoiDuyet?: number; lyDo: string }, chup?: BoChup): void {
  const chot = () => { chotYeuCau(conn, { doiTuongLoai, doiTuongId }, 'tu_dong', the); };
  if (!chup) return chot();
  const DK_THE = `trang_thai = 'cho' AND doi_tuong_loai = '${doiTuongLoai}' AND doi_tuong_id = ?`;
  const theKhoa = (conn.prepare(`SELECT id FROM yeu_cau_duyet WHERE ${DK_THE}`).all(doiTuongId) as any[]).map((r) => `duyet_ket_qua:${r.id}`);
  chup.chupSua('yeu_cau_duyet', DK_THE, doiTuongId);
  chup.theoDoi('notifications', theKhoa.length ? `dedup_key IN (${theKhoa.map(() => '?').join(',')})` : '0', theKhoa, chot);
}

/** Gỡ MỘT PA trong giao dịch (Xoá PA · Hoàn tác thêm PA): thẻ Chờ duyệt đang chờ của PA tự đóng, xoá con → cha, Case đồng bộ (hết PA → "Mới mở"). */
function goPaTrongTx(conn: any, iv: any, the: { nguoiDuyet?: number; lyDo: string }, khoaTep: string[], chup?: BoChup): void {
  chup?.ghiGoc('sos_cases', iv.case_id);   // khôi phục so lại: id Case có thể đã thuộc Case khác
  dongTheCho(conn, 'intervention', iv.id, the, chup);
  for (const r of conn.prepare(`SELECT url FROM attachments WHERE kind = 'file' AND owner_type = 'case_intervention' AND owner_id = ?`)
    .all(iv.id) as any[]) khoaTep.push(r.url);
  for (const sql of CAU_XOA_PA) if (chup) chup.chay(sql, iv.id); else conn.prepare(sql).run(iv.id);
  if (conn.prepare('SELECT 1 FROM case_interventions WHERE case_id = ? LIMIT 1').get(iv.case_id)) dongBoTrangThaiCase(iv.case_id);
  else conn.prepare(`UPDATE sos_cases SET status = 'open', updated_at = ? WHERE id = ? AND status != 'done'`).run(nowIso(), iv.case_id);   // N37: xoá PA của Case đã hoàn thành không mở lại Case
  xetXongPa({ caseId: iv.case_id, them: true });
}

/**
 * HOÀN TÁC THÊM PA (SV-BAI-LOP-2, mockup `thiet-ke/v7/ho-so-hv.html` "✓ Vừa thêm · Hoàn tác") — chỉ NGƯỜI VỪA THÊM (còn quyền ghi PA của Case), trong
 * `HOAN_TAC_PA_MS` (+5 s mạng), khi PA chưa có kết quả và QL chưa trả lời đề xuất. Gỡ như Xoá PA (`goPaTrongTx`): thẻ Chờ duyệt đóng, mốc Hành trình mất,
 * Case về trạng thái trước. Nhật ký `intervention.undo_add` chụp PA. PA "Đề xuất PA khác" (thay PA gốc) rút ở thẻ, không qua đây. Trả Case.
 */
export function hoanTacThemPa(p: Principal, interventionId: number) {
  const conn = db();
  const iv = conn.prepare('SELECT * FROM case_interventions WHERE id = ?').get(interventionId) as any;
  if (!iv) throw notFound('Không tìm thấy phương án');
  const c = loadCase(iv.case_id);
  requireSuaCase(p, c, 'Bạn không có quyền ghi nhận hỗ trợ cho Case này.');
  if (iv.recorded_by !== p.userId) throw forbidden('Chỉ người vừa thêm PA hoàn tác được — Head dùng "Xoá PA".');
  if (iv.preset === 1 || (SYSTEM_KINDS as readonly string[]).includes(iv.kind)) throw badRequest('PA do hệ thống tạo — không hoàn tác được.');
  if (!duocHoanTacPa(iv.created_at, Date.now())) throw conflict('Đã quá thời gian hoàn tác — xoá PA (người phụ trách / Head) hoặc gửi Xin xoá.');
  const khoaTep: string[] = [];
  tx(() => {
    /* Kiểm trong giao dịch: kết quả / câu trả lời QL ghi chen giữa lúc kiểm và lúc gỡ không bị xoá theo. */
    if (conn.prepare('SELECT 1 FROM case_followups WHERE intervention_id = ? LIMIT 1').get(interventionId)) throw conflict('PA đã có kết quả — Hoàn tác lần ghi kết quả trước, hoặc Xoá PA (người phụ trách / Head).');
    const tt = (conn.prepare('SELECT approval_state FROM case_interventions WHERE id = ?').get(interventionId) as any)?.approval_state;
    if (tt && tt !== 'pending') throw conflict('Head đã trả lời đề xuất — nhờ Head Huỷ quyết định (Chờ duyệt › Đã xử lý · 30 ngày) rồi hoàn tác.');
    if (conn.prepare(`SELECT 1 FROM yeu_cau_duyet WHERE loai = 'de_xuat_pa' AND trang_thai = 'cho' AND doi_tuong_loai = 'intervention' AND doi_tuong_id = ?
        AND json_extract(du_lieu, '$.thayPaId') IS NOT NULL`).get(interventionId)) throw badRequest('PA đề xuất thay PA khác — rút ở thẻ Chờ duyệt.');
    goPaTrongTx(conn, iv, { nguoiDuyet: p.userId, lyDo: 'Giáo viên hoàn tác thêm PA' }, khoaTep);
    writeAudit({ actorUserId: p.userId, action: 'intervention.undo_add', entityType: 'case_intervention', entityId: interventionId,
      entityLabel: iv.description ?? iv.kind, before: { pa: iv }, after: null });
  });
  xoaTepSauGiaoDich(khoaTep);
  return caseDetail(p, iv.case_id);
}

/**
 * NHẬP BÙ MỘT CASE ĐÃ XỬ LÝ XONG TỪ LÂU (PR-C Task 3, mục 10.3–10.4).
 *
 * Ghi lại trí nhớ, không phải một sự kiện mới — nên gọi lại ĐÚNG BA hàm của đường thường
 * (`reportIssue` → `recordIntervention` × N → `closeCaseOutcome`) trong MỘT giao dịch, với
 * cờ `backfill: true` chảy suốt `reportIssue`/`recordIntervention`. Không viết đường ghi
 * database song song — trùng luật là cách sinh ra lỗi lệch giữa hai đường.
 *
 * `recordIntervention` tự nhận đủ `startedDate`/`completedDate`/`status: 'completed'` trong MỘT lần gọi — không cần bước "đã làm" riêng.
 */
export function backfillCase(p: Principal, input: {
  studentId: number; cycleId?: number | null;
  topic: string; primaryCode: string; secondaryCodes?: string[] | null;
  title?: string | null; summary: string;
  /** Phân loại "Khác" (T13): chữ ô Ghi rõ — `reportIssue` kiểm ≥ 3 ký tự. */
  observation?: string | null;
  fromDate: string; toDate: string;
  actions: {
    description: string; performerSelf?: boolean; performerUserId?: number | null; performerName?: string | null;
    fromDate: string; toDate: string;
    /** PR-SOS (YC-12.5.3): kết quả của PA nhập bù — bắt buộc, để hàng PA hiện kết quả thay "Chưa có kết quả". */
    ketQua?: string | null;
  }[];
  outcome: string; note: string;
  metrics?: unknown;
  /** Người dùng đã thấy cảnh báo trùng nhập bù (chốt 6) và xác nhận đây là lần khác. */
  confirmDuplicate?: boolean;
  /** PR-Dọn (Q3): khoá chống gửi đôi — một khoá cho mỗi lần mở form, như `/cases/report`. */
  idempotencyKey?: string;
}) {
  const conn = db();
  const today = demoToday();
  /*
   * PR-Dọn (Q1, quét #6): KIỂM QUYỀN TRƯỚC MỌI BƯỚC — câu kiểm trùng bên dưới trả tên + ngày Case của em; chạy trước khi kiểm quyền
   * thì GV gửi `studentId` của chi nhánh khác đọc được Case nhập bù của em đó. Cùng ngữ cảnh với `reportIssue` (lớp đang học).
   */
  const lopDangHoc = (conn.prepare(`SELECT class_id FROM enrollments WHERE student_id = ? AND status='active' ORDER BY id DESC LIMIT 1`)
    .get(input.studentId) as any)?.class_id ?? null;
  require_(p, PERMISSIONS.SOS_REPORT, { classId: lopDangHoc, studentId: input.studentId },
    'Bạn chỉ báo được vấn đề của học viên trong phạm vi mình phụ trách.');
  const key = typeof input.idempotencyKey === 'string' ? input.idempotencyKey.trim() || null : null;
  if (!isIsoDate(input.fromDate) || !isIsoDate(input.toDate)) {
    throw badRequest('Khoảng ngày "từ → đến" không hợp lệ.');
  }
  if (input.fromDate > input.toDate) throw badRequest('Ngày bắt đầu phải trước ngày kết thúc.');
  if (input.toDate > today) throw badRequest('Không nhập bù được một Case kết thúc ở tương lai.');

  if (!Array.isArray(input.actions) || !input.actions.length) {
    throw badRequest('Ghi ít nhất một dòng "đã làm gì" — nhập bù mà không có việc gì đã làm thì không có gì để ghi.');
  }
  if (input.actions.length > 50) throw badRequest('Tối đa 50 dòng "đã làm gì" cho một Case nhập bù.');   // PR-Dọn (Q6, quét #16)
  for (const [i, a] of input.actions.entries()) {
    if (!(FOLLOWUP_OUTCOMES as readonly string[]).includes(String(a.ketQua ?? ''))) throw loi(400, 'Dòng PA {x}: chọn Kết quả PA.', { x: i + 1 });
    if (!isIsoDate(a.fromDate) || !isIsoDate(a.toDate)) throw badRequest('Một dòng "đã làm gì" có ngày không hợp lệ.');
    if (a.fromDate > a.toDate) throw badRequest('Một dòng "đã làm gì" có ngày bắt đầu sau ngày kết thúc.');
    if (a.toDate > today) throw badRequest('Không ghi được một việc đã xong ở ngày tương lai.');
    /* RA-2511 (N50 ⑥, N35): Nội dung PA nhập bù cùng ngưỡng ≥ 8 / trần 200 với Thêm / Sửa PA. */
    if (chuThat(chuTuDo(a.description, `Dòng PA ${i + 1}`, TRAN_CHU.noiDungPa), MAU_NOI_DUNG_PA).length < CHU_TOI_THIEU_CASE) {
      throw loi(400, 'Dòng PA {x}: nội dung ít nhất {n} ký tự.', { x: i + 1, n: CHU_TOI_THIEU_CASE });
    }
    chuanHoaNguoiThucHien(p, a, { nhom: 'giao_vien', batBuoc: false });   // PR-PA (§8): Người dạy không bắt buộc
  }
  const note = chuTuDo(input.note, 'Kết luận', TRAN_CHU_DAI) ?? '';   // PR-Dọn (Q4, quét #24)
  /*
   * GHI CHÚ KẾT LUẬN BẮT BUỘC — "ngày quá khứ không tự chứng minh hiệu quả" (mục 2 sổ audio).
   * Giao diện đã chặn dưới 10 ký tự, nhưng chặn TAY ở đây nữa: đây là API thật, gọi thẳng
   * (không qua form) mà thiếu ghi chú thì lỗ đúng thứ tính năng này sinh ra để chặn.
   */
  if (note.length < CHU_TOI_THIEU_CASE) {
    throw loi(400, 'Nhập bù phải có ghi chú kết luận — ít nhất {n} ký tự.', { n: CHU_TOI_THIEU_CASE });
  }
  /*
   * CASE-03: nhập bù không có lối thoát "Chưa đủ dữ liệu" — bộ `CASE_OUTCOMES` dùng lại ở
   * đây vốn đã không có mức đó (nó chỉ tồn tại ở `FOLLOWUP_OUTCOMES`, cho MỘT lần xem lại
   * giữa chừng chứ không phải kết luận cuối của cả Case), nên không cần chặn tay thêm.
   */
  if (!(CASE_OUTCOMES as readonly string[]).includes(input.outcome)) {
    throw badRequest('Mức độ thành công không hợp lệ.');
  }

  const category = categoryOf((input.topic ?? '').trim() || null);

  return tx(() => {
    /* PR-Dọn (Q3, quét #25): gửi lại cùng khoá → trả Case đã tạo. Kiểm TRONG giao dịch (BEGIN IMMEDIATE) để hai lần gửi sát nhau không cùng lọt. */
    const daCo = caseDaCoTheoKhoa(key);
    if (daCo) return caseDetail(p, daCo);
    /*
     * CHỐT 6 (mục 10.4): KHÔNG kích hoạt cảnh báo Case trùng như đường thường (đường thường
     * chặn khi hạng mục đã có Case đang mở — Case nhập bù đã đóng ngay khi tạo nên không đụng
     * luật đó). NHƯNG phải cảnh báo khi trùng với MỘT CASE NHẬP BÙ KHÁC cùng khoảng thời gian
     * — đó mới thật sự là nhập hai lần cùng một chuyện.
     */
    if (category && !input.confirmDuplicate) {
      const overlap = conn
        .prepare(
          `SELECT id, title, detected_at, closed_at FROM sos_cases
            WHERE student_id = ? AND category = ? AND origin_kind = 'backfill'
              AND NOT (closed_at < ? OR detected_at > ?)
            ORDER BY detected_at DESC, id DESC LIMIT 1`,
        )
        .get(input.studentId, category, input.fromDate, input.toDate) as any;
      if (overlap) {
        throw badRequest(
          `Học viên này đã có một Case nhập bù "${overlap.title ?? caseCategoryLabel(category)}" `
          + `trùng khoảng ${tuanLich(overlap.detected_at, demoToday())} → ${tuanLich(overlap.closed_at, demoToday())} — có phải cùng một lần không?`,
          { duplicateBackfill: { id: overlap.id, title: overlap.title, from: overlap.detected_at, to: overlap.closed_at } },
        );
      }
    }

    const created = reportIssue(p, {
      studentId: input.studentId, cycleId: input.cycleId,
      topic: input.topic, primaryCode: input.primaryCode, secondaryCodes: input.secondaryCodes ?? undefined,
      title: input.title, summary: input.summary, observation: input.observation ?? null,
      detectedAt: input.fromDate,
      parallel: true,
      backfill: true,
      idempotencyKey: key ?? undefined,
    }) as any;

    for (const a of input.actions) {
      recordIntervention(p, created.id, {
        kind: 'other', description: a.description,
        performerSelf: a.performerSelf, performerUserId: a.performerUserId, performerName: a.performerName,
        status: 'completed', startedDate: a.fromDate, completedDate: a.toDate,
        backfill: true,
      });
      /* YC-12.5.3: kết quả PA nhập bù = một dòng theo dõi (next_step 'complete') — bảng kỹ năng / Ngăn Case đọc kết quả ở đây. */
      const ivId = (conn.prepare('SELECT id FROM case_interventions WHERE case_id = ? ORDER BY id DESC LIMIT 1').get(created.id) as any).id;
      conn.prepare(`INSERT INTO case_followups (case_id, intervention_id, observed_on, observer_user_id, outcome, note, next_step, cycle_no, late, created_at)
                    VALUES (?,?,?,?,?, 'Nhập bù', 'complete', 1, 0, ?)`).run(created.id, ivId, a.toDate, p.userId, a.ketQua, nowIso());
    }

    const closed = closeCaseOutcome(p, created.id, {
      outcome: input.outcome, note, closedOn: input.toDate, metrics: input.metrics,
    }, { nhapBu: true });
    writeAudit({ actorUserId: p.userId, action: 'case.backfill.done', entityType: 'sos_case',
      entityId: created.id, entityLabel: input.title ?? input.summary.slice(0, 40),
      after: { from: input.fromDate, to: input.toDate, actions: input.actions.length } });
    return closed;
  });
}

/**
 * Ghi một lần XEM LẠI. Gắn với một tác động, hoặc gắn thẳng vào Case khi chỉ đang theo dõi.
 *
 * `outcome` là quan sát, KHÔNG phải khẳng định tác động gây ra thay đổi. Vì vậy điểm tăng
 * cũng không tự đóng Case — người có quyền mới quyết định.
 */
export function recordFollowUp(p: Principal, caseId: number, input: {
  interventionId?: number | null; observedOn?: string | null;
  outcome?: string | null; note?: string | null; evidenceAttemptId?: number | null;
  /** PR-GVa (F01 = D13): mã của MỘT lần mở form — gửi lại cùng mã không ghi lần xem lại thứ hai. */
  idempotencyKey?: string | null;
}) {
  const conn = db();
  const c = loadCase(caseId);
  requireSuaCase(p, c,
    'Bạn không có quyền ghi nhận theo dõi cho Case này.');
  const observedOn = input.observedOn ?? demoToday();
  if (!isIsoDate(observedOn)) throw badRequest('Ngày quan sát không hợp lệ.');
  if (input.outcome && !(FOLLOWUP_OUTCOMES as readonly string[]).includes(input.outcome)) {
    throw badRequest('Kết quả quan sát không hợp lệ.');
  }
  if (input.interventionId) {
    const iv = conn.prepare('SELECT case_id, preset, confirmed_at FROM case_interventions WHERE id = ?').get(input.interventionId) as any;
    if (!iv || iv.case_id !== caseId) throw badRequest('Tác động không thuộc Case này.');
    if (iv.preset === 1 && !iv.confirmed_at) {
      throw badRequest('Phương án điền sẵn này chưa được xác nhận — xác nhận (hoặc sửa / thay) trước khi ghi theo dõi.');
    }
  }
  // Bằng chứng phải là bài của CHÍNH học viên đó — không gắn nhầm sang em khác.
  if (input.evidenceAttemptId) {
    const a = conn.prepare('SELECT student_id FROM assessment_attempts WHERE id = ?').get(input.evidenceAttemptId) as any;
    if (!a || a.student_id !== c.eff_student_id) throw badRequest('Bằng chứng không thuộc học viên này.');
  }

  /* PR-GVa (F01 = D13): gửi lại CÙNG khoá của lần mở form → trả Case với lần xem lại đã ghi. Kiểm quyền / dữ liệu ở trên chạy TRƯỚC. */
  const khoa = chuanKhoaGui(input.idempotencyKey);
  const taoMoi = () => tx(() => {
    if (theoKhoaGui('case_followups', 'observer_user_id', p.userId, khoa)) return caseDetail(p, caseId);
    const info = conn
      .prepare(
        `INSERT INTO case_followups (case_id, intervention_id, observed_on, observer_user_id,
                                     outcome, note, evidence_attempt_id, created_at, idempotency_key)
         VALUES (?,?,?,?,?,?,?,?,?)`,
      )
      .run(caseId, input.interventionId ?? null, observedOn, p.userId,
           input.outcome ?? null, input.note ?? null, input.evidenceAttemptId ?? null, nowIso(), khoa);
    const id = Number(info.lastInsertRowid);
    addJourney({
      studentId: c.eff_student_id, cycleId: c.eff_cycle_id,
      eventType: 'followup', eventDate: observedOn,
      title: `Xem lại sau hỗ trợ${input.outcome ? `: ${input.outcome}` : ''}`,
      detail: input.note ?? null,
      refTable: 'case_followups', refId: id, createdBy: p.userId,
      dedupKey: `followup:${id}`,
    });
    return caseDetail(p, caseId);
  });
  try { return taoMoi(); }
  catch (e) {
    if (laTrungKhoa(e) && theoKhoaGui('case_followups', 'observer_user_id', p.userId, khoa)) return caseDetail(p, caseId);
    throw e;
  }
}

// ---------------------------------------------------------------- vòng đời

/**
 * Đổi hướng xử lý và/hoặc đóng case.
 *
 * ĐÓNG CASE BẮT BUỘC CÓ HƯỚNG XỬ LÝ. Không có thì không biết Case kết thúc vì đã giải quyết
 * hay vì bị bỏ quên. Quyền đóng: GVCN của lớp và Quản lý trong phạm vi.
 */
export function setDisposition(p: Principal, caseId: number, input: {
  disposition?: string | null; note?: string | null; status?: string | null;
  /**
   * Ghi chi tiết theo kỹ năng khi kết luận Case (mục 7.7 [5] Option 2) — TUỲ CHỌN.
   * Mặc định chỉ cần ghi chú ngắn; ai muốn ghi kỹ thì ghi thêm điểm mình tự chấm.
   */
  metrics?: unknown;
}) {
  const conn = db();
  const c = loadCase(caseId);
  const closing = input.status === 'done';
  const metrics = normalizeMetrics(input.metrics);

  if (closing) {
    if (c.tam) throw badRequest(CASE_TAM_CHUA_XONG);
    if (!canCloseCase(p, c)) {
      throw forbidden('Chỉ Head, giáo viên dạy đúng môn của Case, hoặc GVCN (Case Ý thức) mới hoàn thành được Case này.');
    }
    const disposition = input.disposition ?? c.disposition;
    if (!disposition) {
      throw badRequest('Chốt Case thì phải chọn hướng xử lý — để biết Case kết thúc vì đã giải quyết hay bị bỏ quên.');
    }
    /*
     * CHỈ ĐÓNG ĐƯỢC KHI MỌI PHƯƠNG ÁN ĐÃ KHÉP LẠI (mục 7.7 [5]).
     *
     * Và một Case CHƯA CÓ PHƯƠNG ÁN NÀO cũng không đủ điều kiện: đếm được "0 phương án còn
     * mở" không có nghĩa là đã làm gì cho em. Thông báo NÓI RÕ còn thiếu gì, thay vì chỉ
     * làm mờ một cái nút và để người dùng tự đoán.
     */
    const blockers = closeBlockers(caseId);
    if (blockers.length) {
      throw loi(400, 'Chưa chốt Case được. {lyDo}', { lyDo: blockers.join(' ') });
    }
    if (disposition === 'monitor') {
      throw badRequest('"Chỉ theo dõi thêm" nghĩa là Case còn mở. Chọn hướng khác nếu muốn đóng.');
    }
  } else {
    requireSuaCase(p, c,
      'Bạn không có quyền cập nhật Case này.');
  }
  if (input.disposition && !(DISPOSITIONS as readonly string[]).includes(input.disposition)) {
    throw badRequest('Hướng xử lý không hợp lệ.');
  }

  return tx(() => {
    const sets: string[] = [];
    const params: unknown[] = [];
    if (input.disposition !== undefined) { sets.push('disposition = ?'); params.push(input.disposition); }
    if (input.note !== undefined) { sets.push('disposition_note = ?'); params.push(input.note); }
    if (input.status) {
      sets.push('status = ?'); params.push(input.status);
      if (closing) {
        sets.push('closed_by = ?', 'closed_at = ?');
        params.push(p.userId, nowIso());
      } else {
        sets.push('closed_by = NULL', 'closed_at = NULL');
      }
    }
    if (!sets.length && !metrics) return caseDetail(p, caseId);
    if (sets.length) {
      sets.push('updated_at = ?'); params.push(nowIso(), caseId);
      conn.prepare(`UPDATE sos_cases SET ${sets.join(', ')} WHERE id = ?`).run(...params);
    }

    /*
     * ĐIỂM KẾT LUẬN ghi thành một dòng cập nhật gắn thẳng vào Case, không gắn vào phương án
     * nào — vì nó là kết luận của CẢ Case, không phải kết quả của một vòng hỗ trợ. Nhờ vậy
     * biểu đồ tiến bộ chỉ phải đọc một chỗ duy nhất để lấy mọi điểm cô tự chấm.
     */
    if (metrics) {
      conn
        .prepare(
          `INSERT INTO case_followups (case_id, intervention_id, observed_on, observer_user_id,
                                       note, metrics, created_at)
           VALUES (?, NULL, ?, ?, ?, ?, ?)`,
        )
        .run(caseId, demoToday(), p.userId, input.note ?? null, JSON.stringify(metrics), nowIso());
    }

    conn
      .prepare(
        `INSERT INTO sos_case_history (case_id, field, old_value, new_value, actor_user_id, created_at)
         VALUES (?, 'disposition', ?, ?, ?, ?)`,
      )
      .run(caseId, c.disposition ?? null, input.disposition ?? c.disposition ?? null, p.userId, nowIso());

    if (closing) {
      addJourney({
        studentId: c.eff_student_id, cycleId: c.eff_cycle_id,
        eventType: 'case_closed', eventDate: demoToday(),
        title: 'Kết thúc theo dõi vấn đề',
        detail: input.note ?? null,
        refTable: 'sos_cases', refId: caseId, createdBy: p.userId,
        dedupKey: `case_closed:${caseId}:${ngayTheoGioVN(nowIso())}`,
      });
    }
    const quaGv = closing && dongQuaGv(p, c);
    writeAudit({ actorUserId: p.userId, action: closing ? 'case.close' : 'case.disposition',
      entityType: 'sos_case', entityId: caseId, entityLabel: `Case ${caseId}`,
      before: { status: c.status, disposition: c.disposition },
      after: { status: input.status ?? c.status, disposition: input.disposition ?? c.disposition, ...(closing ? { via: quaGv ? 'gv' : 'quan_ly' } : {}) } });
    if (quaGv) baoQuanLyCaseDong(p, caseId, c);
    return caseDetail(p, caseId);
  });
}

// ---------------------------------------------------------------- đọc

/**
 * PR-VAI-b (T65, Q11): ngày Tạm dừng gần nhất khi em ĐANG Tạm dừng (`students.status = 'inactive'`), không thì null — giao diện thay "Quá hạn"
 * bằng nhãn vàng "Tạm dừng từ dd/mm". Chỉ đổi chữ: luật số liệu đã lọc em Tạm dừng. Một câu, chỉ khi em đang dừng.
 */
function tamDungTuCua(student: { id: number; status: string } | null | undefined): string | null {
  if (!student || student.status !== 'inactive') return null;
  return khoangTamDung([student.id])[student.id]?.find((k) => k.den === null)?.tu ?? null;
}

const xemDuocCase = (p: Principal, c: any): boolean => can(boVaiBpxl(p), PERMISSIONS.ATTEMPT_VIEW, { classId: c.class_id, studentId: c.eff_student_id });
/** Đợt 28a (N437): câu kiểm quyền của một Case (`caseAccess(…).requireEdit`, rồi `caseDetail`) — khai cho `docTruocGhi` / `docKhiMo`. */
export const docChoQuyenCase = (p: Principal, caseCua: () => number | null | undefined): (() => unknown)[] => [
  () => { const id = caseCua(); if (id) caseAccess(id).requireEdit(p, ''); }, () => { const id = caseCua(); if (id) xemDuocCase(p, loadCase(id)); }];
/** Quyền XEM một Case (đường `GET /cases/:id`) — P14 DICH dùng lại đúng hàm này cho chữ của Case / PA / kết quả PA. */
export function kiemXemCase(p: Principal, caseId: number) {
  /* PR-PA (§8): người giữ việc Kết quả của một PA trong Case xem được Case (vd. chủ Case khi lớp mới chưa phân công môn). */
  /* N207 ②: kèm cột hạn kỳ (`hanKqPaHieuLuc`) — thiếu thì kỳ quá hạn không về người LÚC HẠN (N83) như Công việc: GV cũ có việc ở "Của tôi" mà Case báo không ghi được. */
  const docIv = () => db().prepare(`SELECT id, nhom_bo_tro, status, closed_reason, performer_user_id, kind, preset, action_due, started_date, cycle_started_on, so_buoi, followup_due, ky_4_tuan_tu
    FROM case_interventions WHERE case_id = ?`).all(caseId) as any[];
  docTruoc([() => loadCase(caseId), docIv, () => giuCuaCase(loadCase(caseId), docIv()), () => docIv().length && caseDangGiu(), () => xemDuocCase(p, loadCase(caseId)),
    () => { const c = loadCase(caseId); if (c.owner_user_id !== p.userId && c.current_class_id == null && c.eff_student_id != null) ctxLopNhan(c.eff_student_id); }]);
  const c = loadCase(caseId), ivCuaCase = docIv(), giu = giuCuaCase(c, ivCuaCase);
  /* Chỉ PA đang chạy mở quyền xem — PA đã khép / huỷ thì người giữ việc (vd. chủ Case dự phòng) không còn việc ở đây. */
  /* Việc để sau 07/12 ④: em không còn lớp active (Tạm dừng) → xét thêm LỚP EM ĐANG HỌC (active / paused mới nhất, `ctxLopNhan` — cùng nguồn nút Nhận Case): Head CN mới
     của lớp tạm dừng ở chi nhánh khác bấm được Nhận Case thì mở được Case (trước 403, cả `nhanCase` trả `caseDetail` cũng 403 → lưu bị huỷ). Chỉ thêm quyền, không bớt. */
  if (!ivCuaCase.some((iv) => (iv.status === 'planned' || iv.status === 'started') && giu.get(iv.id) === p.userId)
    && c.owner_user_id !== p.userId   // N219 A2 + Đợt 3 (N287 ③): chủ Case xem được Case mình giữ — em đã rời lớp, lớp cũ kết thúc, hay người được giao ở chi nhánh khác
    && !(c.current_class_id == null && c.eff_student_id != null && can(boVaiBpxl(p), PERMISSIONS.ATTEMPT_VIEW, ctxLopNhan(c.eff_student_id)))
    && !xemDuocCase(p, c)
    && !laTheoDoiCase(p.userId, caseId)) {   // Đợt 3 (N287 ③): người theo dõi đọc đúng Case này (không mở hồ sơ HV) — một câu, chỉ khi các cửa trên đóng
    require_(boVaiBpxl(p), PERMISSIONS.ATTEMPT_VIEW, { classId: c.class_id, studentId: c.eff_student_id }, 'Case này nằm ngoài phạm vi bạn được xem.');   // BPXL-1: không Case
  }
  return { c, ivCuaCase, giu };
}
/** Đợt 43c: Case trong lô mà người này xem được theo lớp, HV (cửa chính của `GET /cases/:id`), số câu không theo số Case. Không hỏi các cửa riêng từng Case (người giữ, người theo dõi). */
export const locXemCase = (nguoi: Principal, ids: readonly number[]): number[] => trongBoNho(() => {
  const p = moXemCaCn(nguoi), ctx = ctxSuaCaseNhieu(ids);
  napTruocPhamVi([...ctx.values()].map((c) => c.studentId));
  return ids.filter((id) => { const c = ctx.get(id); return !!c && xemDuocCase(p, { class_id: c.classId, eff_student_id: c.studentId }); });
});

/** Đợt 61 ý 62: tin cũ trỏ Case đã vào Thùng rác → nói đã xoá ngày nào. Không còn dấu vết, hoặc không xem được HV: null (câu chung, không lộ gì). */
function caseDaXoa(p: Principal, caseId: number): HttpError | null {
  const r = db().prepare(`SELECT hoc_vien_id AS hv, xoa_luc FROM thung_rac WHERE loai = 'case' AND doi_tuong_id = ? AND khoi_phuc_luc IS NULL ORDER BY id DESC LIMIT 1`).get(caseId) as { hv: number | null; xoa_luc: string } | undefined;
  return r?.hv && can(boVaiBpxl(p), PERMISSIONS.ATTEMPT_VIEW, { classId: activeClassOf(r.hv), studentId: r.hv }) ? loi(404, 'Case đã xoá ngày {ngay}.', { ngay: ngayNgan(r.xoa_luc) }) : null;
}

/** `kemTep` (Đợt 28c): trả thêm `kem` = đúng câu trả lời của GET `/attachments` của Case; quyền xem tệp hẹp hơn quyền xem Case → không kèm. */
export function caseDetail(p: Principal, caseId: number, kemTep = false) {
  const conn = db();
  let xem: ReturnType<typeof kiemXemCase>;
  try { xem = kiemXemCase(p, caseId); } catch (e) { throw (e as HttpError)?.status === 404 ? caseDaXoa(p, caseId) ?? e : e; }
  const { c, ivCuaCase, giu } = xem;
  /* logic-cham-case PR3: KHÔNG ghi mốc PA quy chế ở lượt đọc — mốc điền ở đường ghi lịch (`henDienMoc`) + hàm đêm `doi-chieu-so`. */

  const docHv = () => conn
    .prepare('SELECT id, student_code, full_name, status, parent_name, parent_relation, parent_phone, branch_id FROM students WHERE id = ?')
    .get(c.eff_student_id) as any;
  const docLoTrinh = () => c.eff_cycle_id
    ? conn.prepare('SELECT id, seq, route, target_score, exam_month, exam_period_id, programme_code FROM learning_cycles WHERE id = ?')
        .get(c.eff_cycle_id) as any
    : null;
  const docNhom = () => conn
    .prepare(
      `SELECT i.*, u.full_name AS by_name FROM case_issues i
         LEFT JOIN users u ON u.id = i.created_by WHERE i.case_id = ? ORDER BY
         CASE i.role WHEN 'primary' THEN 0 WHEN 'secondary' THEN 1 ELSE 2 END, i.id`,
    )
    .all(caseId) as any[];
  const docNxPhuTrach = () => c.topic === 'speaking' && c.attempt_id
    ? (conn.prepare(`SELECT nhan_xet_phu_trach FROM assessment_scores WHERE attempt_id = ? AND skill = 'speaking'`).get(c.attempt_id) as any)?.nhan_xet_phu_trach ?? null
    : null;
  const docOS = () => c.topic === 'speaking' && c.attempt_kind === 'mock' && c.status !== 'done' && !c.tam
    ? conn.prepare(`SELECT s.comment, s.cho_phu_trach_xem, COALESCE(u.full_name, s.examiner_name) AS nguoi_cham FROM assessment_scores s
        LEFT JOIN users u ON u.id = s.examiner_user_id WHERE s.attempt_id = ? AND s.skill = 'speaking'`).get(c.attempt_id) as any : null;
  const docNguyenNhanTheoLuot = () => conn.prepare(
    `SELECT a.id AS attempt_id, a.attempt_no, s.comment, s.nhom_nguyen_nhan, s.nhan_xet_phu_trach FROM case_milestones m
       JOIN assessment_attempts a ON a.id = m.attempt_id AND a.kind = 'mock'
       LEFT JOIN assessment_scores s ON s.attempt_id = a.id AND s.skill = ?
      WHERE m.case_id = ? AND m.kind IN ('opened', 'repeat') GROUP BY a.id ORDER BY MIN(m.id)`,
  ).all(c.topic ?? '', caseId) as any[];
  const docDaDay = () => conn.prepare('SELECT intervention_id i, COALESCE(SUM(so_buoi), 0) n FROM case_followups WHERE case_id = ? GROUP BY intervention_id')
    .all(caseId) as any[];
  const COT_THE = `y.id AS id, y.loai AS loai, y.doi_tuong_id AS doi_tuong_id, y.du_lieu AS du_lieu, y.trang_thai AS trang_thai, y.xu_ly_luc AS xu_ly_luc,
      y.tao_luc AS tao_luc, y.han_duyet AS han_duyet, y.ly_do_tu_choi AS ly_do_tu_choi, y.ly_do AS ly_do, y.nguoi_xin AS nguoi_xin`;   // DTL1: UNION — cột vế đầu có AS (Turso)
  const docDoiPa = () => conn.prepare(`SELECT ${COT_THE}, iv.kind AS kind_moi FROM yeu_cau_duyet y JOIN case_interventions iv ON iv.id = y.doi_tuong_id
      WHERE y.loai = 'de_xuat_pa' AND y.doi_tuong_loai = 'intervention' AND iv.case_id = ? AND json_extract(y.du_lieu, '$.thayPaId') IS NOT NULL
      UNION ALL SELECT ${COT_THE}, json_extract(y.du_lieu, '$.kindG') AS kind_moi FROM yeu_cau_duyet y JOIN case_interventions iv ON iv.id = y.doi_tuong_id
      WHERE y.loai = 'giu_pa_gv' AND y.trang_thai IN ('cho', 'tu_choi') AND iv.case_id = ?
      ORDER BY id DESC`).all(caseId, caseId) as any[];
  const docPa = () => conn
    .prepare(
      `SELECT iv.*, u.full_name AS performer_account, r.full_name AS recorder_name,
              ap.full_name AS approver_name, ${COT_GV_CU_NGAY('iv', '(SELECT x.student_id FROM sos_cases x WHERE x.id = iv.case_id)')} AS gv_cu_ngay
         FROM case_interventions iv
         LEFT JOIN users u ON u.id = iv.performer_user_id
         LEFT JOIN users r ON r.id = iv.recorded_by
         LEFT JOIN users ap ON ap.id = iv.approval_by
        WHERE iv.case_id = ? ORDER BY
          COALESCE(iv.completed_date, iv.started_date, iv.planned_date, iv.created_at), iv.id`,
    )
    .all(caseId) as any[];
  const docMiniTest = (iv: any) => iv.kind === 'bo_tro_mien_phi' && iv.nhom_bo_tro != null
        ? conn.prepare(`SELECT (SELECT MIN(han) FROM mini_test m WHERE nhom_bo_tro = ?1 AND student_id = ?2 AND ${MINI_TEST_CHO_SQL()} AND ${PA_GIU_MINI_TEST('?1')} = ?4) AS han, ${BO_CON_PA_CHAY('?1', '?4')} AS con_pa,
            (SELECT m2.so_cau_tong FROM mini_test m2 JOIN assessment_attempts a2 ON a2.id = m2.tu_attempt_id
               JOIN assessment_attempts a1 ON a1.id = (SELECT tu_attempt_id FROM mini_test WHERE nhom_bo_tro = ?1 AND student_id = ?2)
              WHERE m2.so_cau_tong IS NOT NULL AND a2.class_id = a1.class_id AND a2.kind = a1.kind AND a2.planned_period_id IS a1.planned_period_id AND a2.attempt_no = a1.attempt_no
                AND EXISTS (SELECT 1 FROM case_interventions i2 JOIN sos_cases s2 ON s2.id = i2.case_id WHERE i2.nhom_bo_tro = m2.nhom_bo_tro AND s2.topic = ?3)
              ORDER BY m2.ghi_luc DESC, m2.id DESC LIMIT 1) AS tong`).get(iv.nhom_bo_tro, c.eff_student_id, c.topic ?? null, iv.id) as any
        : null;
  const docDaGhiKy = (iv: any) => conn
          .prepare('SELECT 1 FROM case_followups WHERE intervention_id = ? AND cycle_no = ?')
          .get(iv.id, iv.cycle_no ?? 1);
  const docTheoDoi = () => conn
    .prepare(
      `SELECT f.*, u.full_name AS observer_name, pt.full_name AS phu_trach_account FROM case_followups f
         LEFT JOIN users u ON u.id = f.observer_user_id LEFT JOIN users pt ON pt.id = f.phu_trach_user_id
        WHERE f.case_id = ? ORDER BY f.observed_on DESC, f.id DESC`,
    )
    .all(caseId) as any[];
  /* N408 ②: chỉ kết quả của PA quy chế mới phải xin xoá — Case không có thì không thêm câu. */
  const docTheKq = (fu = docTheoDoi()) => { const qc = new Set(ivCuaCase.filter(laPaQuyChe).map((r) => r.id)); return qc.size ? theCuaDoiTuong('case_followup', fu.filter((f) => qc.has(f.intervention_id)).map((f) => f.id)) : []; };
  const docBuoi = () => conn.prepare(`SELECT b.followup_id, ${COT_BUOI} FROM case_followup_buoi b JOIN case_followups f ON f.id = b.followup_id
      WHERE f.case_id = ? ORDER BY b.followup_id, b.buoi_so`).all(caseId) as any[];
  const docLichSu = () => conn
    .prepare(
      `SELECT h.*, u.full_name AS actor_name FROM sos_case_history h
         LEFT JOIN users u ON u.id = h.actor_user_id WHERE h.case_id = ? ORDER BY h.id DESC LIMIT 50`,
    )
    .all(caseId) as any[];
  const docTen = (id: number) => conn.prepare('SELECT full_name FROM users WHERE id = ?').get(id) as any;
  const docLuotNguon = () => c.mo_ta_attempt_id ? conn.prepare('SELECT attempt_no FROM assessment_attempts WHERE id = ?').get(c.mo_ta_attempt_id) as any : null;
  const docSoMt = () => conn.prepare(`SELECT MAX(attempt_no) n FROM case_milestones WHERE case_id = ? AND kind IN ('opened', 'repeat')`).get(caseId) as any;
  const coTenSos = c.origin_kind === 'mock' && (c.attempt_kind ?? 'mock') === 'mock';
  /* Dòng giữ / chờ của Case + (43b) mốc đổi người vì đổi lớp, đổi GV + kỳ Kết quả PA lúc đổi. Luôn có ít nhất một dòng (`loai` NULL = không có gì), kèm lớp HV đang học.
     `cung_lop`: người cũ dạy chính lớp HV học ngày đổi người → vì đổi GV. `a` rỗng: `COT_THIEU_GV_MON` xét lớp ĐANG học, không phải lớp của lượt. */
  const docBanGiao = () => conn.prepare(`SELECT h.loai, h.viec_id, h.nguoi_cu, h.nguoi_moi, h.han_cu, h.han_moi, h.ngay, h.mac_dinh, u1.full_name AS ten_cu, u2.full_name AS ten_moi, cl.code AS lop,
          EXISTS (SELECT 1 FROM teacher_assignments t WHERE t.user_id = h.nguoi_cu AND t.class_id = (SELECT e.class_id FROM enrollments e
            WHERE e.student_id = ?2 AND substr(e.started_at, 1, 10) <= h.ngay ORDER BY substr(e.started_at, 1, 10) DESC, e.id DESC LIMIT 1)) AS cung_lop,
          (SELECT g.old_value || '>' || g.new_value FROM sos_case_history g WHERE g.case_id = sc.id AND g.field = 'owner_user_id' ORDER BY g.id DESC LIMIT 1) AS doi_cuoi,
          EXISTS (SELECT 1 FROM teacher_assignments t WHERE t.class_id = cur.class_id AND t.status = 'active' AND t.is_core = 1 AND t.user_id = sc.owner_user_id) AND ${COT_THIEU_GV_MON} AS thieu_gv_mon
        FROM sos_cases sc JOIN (SELECT NULL AS class_id) a
          LEFT JOIN enrollments cur ON cur.id = (SELECT e.id FROM enrollments e WHERE e.student_id = ?2 AND e.status IN ('active', 'paused') ORDER BY e.id DESC LIMIT 1)
          LEFT JOIN classes cl ON cl.id = cur.class_id
          LEFT JOIN viec_han_lan h ON h.id IN (SELECT x.id FROM viec_han_lan x WHERE (x.loai IN ${LOAI_CHO_SQL} OR x.loai = 'chuyen_lop:moc') AND x.viec_id = ?1
            UNION ALL SELECT x.id FROM viec_han_lan x WHERE x.loai = 'chuyen_lop:action_due' AND x.viec_id IN (SELECT iv.id FROM case_interventions iv WHERE iv.case_id = ?1))
          LEFT JOIN users u1 ON u1.id = h.nguoi_cu LEFT JOIN users u2 ON u2.id = h.nguoi_moi
        WHERE sc.id = ?1 ORDER BY h.id`).all(caseId, c.eff_student_id ?? null) as any[];
  const quaHanXemLai = (iv: any) => !!iv.followup_due && iv.followup_due < demoToday() && iv.status !== 'cancelled'
    && !(iv.preset === 1 && !iv.confirmed_at);   // gợi ý điền sẵn chưa xác nhận không có nghĩa vụ xem lại (Q-V3-3)
  const choChonPa = (iv: any) => iv.kind !== 'bo_tro' && iv.preset === 1 && !iv.confirmed_at && iv.status === 'planned' && !choDoiPa(iv) && c.status !== 'done';
  /* Đợt 20 Việc 3 (N387): câu không chờ nhau đi chung lượt mạng. Mỗi mục là đúng hàm mà thân hàm dưới gọi, với đúng tham số đó. */
  const idPa = ivCuaCase.map((r) => r.id as number);
  const xemTep = kemTep && can(boVaiBpxl(p), PERMISSIONS.ATTEMPT_VIEW, { classId: c.class_id, studentId: c.eff_student_id });   // như `caseAccess.requireView`
  const docTep = () => (xemTep ? tepCaseVaPa(caseId, idPa) : [...tepCuaNhieu('case_intervention', idPa).values()].flat());
  const nhomThe = [['intervention', idPa], ['sos_case', [caseId]]] as const;
  const moiPa = (fn: (iv: any) => unknown) => () => docPa().forEach(fn);
  const caseV4 = (st: ReturnType<typeof sosCaseState>, coPaChay: boolean) => ({
    status: c.status, fromSos: st.fromSos, hasCause: st.hasCause, laMt: st.laMt, dismissed: !!st.dismissed, systemClosed: !!c.system_close_reason,
    choDuyetKhongTheoDoi: !!st.choDuyetKhongTheoDoi, coPaChoXacNhan: st.coPaChoXacNhan, choDoiPa: st.choDoiPa, hanXacNhan: st.dueOn, tam: st.tam, chonSos: st.chonSos, boTroFinal: st.boTroFinal, coPaChay,
    lyDoHeThong: c.system_close_reason ? SYSTEM_CLOSE_REASON_LABEL[c.system_close_reason as keyof typeof SYSTEM_CLOSE_REASON_LABEL] ?? null : null,
    rutSuaDiem: laRutSuaDiem(c),
  });
  /* Đợt 28d Việc 5: cờ Khẩn cấp của Case chưa tới lượt PA (chờ mô tả / chưa có PA / hết PA); việc tiếp là Kết quả PA thì khai theo từng PA ở dưới. */
  const docKhanCase = () => {
    const { k } = trangThaiCaseV4(caseV4(sosCaseState(caseId), false), demoToday());
    if (k === 'cho-nguyen-nhan' || k === 'cho-nhan-xet') khanViecCase(p, caseId, k, {}, null);
    else if (k === 'dang-lam' && (c.het_pa || docPa().every((iv) => iv.status === 'cancelled'))) khanViecCase(p, caseId, k, { loaiHan: 'lap-pa' }, null);
  };
  docTruoc([docHv, docLoTrinh, docNhom, docNxPhuTrach, docOS, docNguyenNhanTheoLuot, docDaDay, docDoiPa, docPa, docTheoDoi, docBuoi, docLichSu, docBanGiao,
    () => coTenSos && docSoMt(), () => c.owner_user_id && docTen(c.owner_user_id), () => c.reported_by && docTen(c.reported_by),
    () => c.goc_programme_code || ctCuaCase(docLoTrinh()?.programme_code, c.eff_cycle_id), () => lichSuDieuChinhCuaCase(caseId), ...cauTheDoiTuong(nhomThe), () => docTheKq(),
    () => (c.status !== 'done' ? chanHoanThanhCua(caseId) : coTheMoLaiCase(p, c) && chanMoLai(c)), () => sosCaseState(caseId), docKhanCase, docTep, () => kemTep && docKetQuaDaXoa(c.eff_student_id ?? null), () => tomChaSosCuaHv(c.eff_student_id), () => tamDungTuCua(docHv()),
    () => caseTitleOf(c), () => coTenSos && tenGiuaCua(c), docLuotNguon,
    () => luotCuaCase(caseId), () => doiChuCua(p, caseId), () => milestonesOf(caseId), () => boTroCuaCase([caseId]),
    () => mtKeTheoPa(caseId), () => vaiPhVoiEm(p, c.eff_student_id),   // Đợt 28b (N437)
    ...idPa.flatMap((id) => {
      const mot = (fn: (iv: any) => unknown) => moiPa((iv) => iv.id === id && fn(iv));
      return [mot(docMiniTest), mot((iv) => quaHanXemLai(iv) && docDaGhiKy(iv)), mot((iv) => quyenPaTheoVaiTro(p, iv, c) || hanGvCuGhiPa(p, iv)), mot((iv) => choChonPa(iv) && duLieuChonPa(p, iv)),
        mot((iv) => iv.status === 'started' && khanViecCase(p, caseId, null, { loaiHan: 'cap-nhat-pa', paId: iv.id }, null))];
    })]);

  const student = docHv();
  const cycle = docLoTrinh();
  /* PR-DEPLOY (0b-3): chương trình GỐC của Case (lúc mở) trước, rồi mới tới chương trình lộ trình — Case "G+V" của em đã lên BE vẫn ghi "G+V", bộ nguyên nhân của FOU.
     CAU-HINH-CASE-SOS: cũng là bên (FT / lớp thường) của tên nhóm nguyên nhân. */
  const ctCase = ctCuaCase(c.goc_programme_code ?? cycle?.programme_code, c.eff_cycle_id);   // N213a: cùng hàm máy chủ dùng kiểm nhóm nguyên nhân

  const issues = docNhom()
    .map((i) => ({
      /* CAU-HINH-CASE-SOS: tên nhóm theo phiên bản lúc chọn (Quản trị đổi tên sau đó — Case cũ giữ tên cũ). */
      id: i.id, role: i.role, code: i.taxonomy_code, label: issueLabel(i.taxonomy_code, i.taxonomy_version ?? null, ctCase),
      branch: issueBranchOf(i.taxonomy_code), skill: i.skill, observation: i.observation,
      byName: i.by_name ?? null, /** 6b-2: ngày ghi mô tả (Case A "Mô tả · người · ngày"). */ createdAt: i.created_at ?? null,
    }));
  /* OV-13k: Case MT Speaking — nguyên nhân = nhận xét người chấm + "Nhận xét GV phụ trách" (đọc sống từ ô, lưu riêng) + nhóm. */
  const nxPhuTrach = docNxPhuTrach();
  if (nxPhuTrach) { const chinh = issues.find((i) => i.role === 'primary'); if (chinh) (chinh as any).nhanXetPhuTrach = nxPhuTrach; }
  /* SV-NX-CASE (N8 ②): mô tả đang đi theo nhận xét của bài nào (`moTaTuMt` "MT2") — null = người sửa riêng / chưa có. */
  const chinhMt = issues.find((i) => i.role === 'primary');
  /* Lượt nguồn đã bị xoá (hoàn tác lộ trình…) → coi như không nguồn: không hiện "MT?" (đồng bộ cũng bỏ qua — ô không còn nhận xét). */
  const luotNguon = chinhMt && chinhMt.byName == null ? docLuotNguon() : null;
  if (luotNguon) {
    (chinhMt as any).moTaTuMt = `MT${luotNguon.attempt_no}`;
    (chinhMt as any).moTaTuAttemptId = c.mo_ta_attempt_id;
  }
  /* SV-NX-CASE (N8 ③): nhận xét Speaking chấm chéo đang chờ GV phụ trách xác nhận Case — panel hiện sẵn nhận xét + ba lựa chọn (`xacNhanCaseS`). */
  const oS = docOS();
  const choXacNhanS = oS?.cho_phu_trach_xem
    ? { nhanXet: (oS.comment ?? null) as string | null, nguoiCham: (oS.nguoi_cham ?? null) as string | null, luot: `MT${c.attempt_no}`, han: (c.han_xac_nhan ?? null) as string | null,
        coTheXacNhan: quyenPhuTrachS(p, c.attempt_class_id ?? null) }
    : null;
  /* OV-12c (P5): Case MT — nguyên nhân theo TỪNG lượt (mốc mở / trượt lại ↔ nhận xét + nhóm của ô lượt đó, đọc sống từ ô): "MT1: … · MT2: …". */
  const nguyenNhanTheoLuot = docNguyenNhanTheoLuot().map((r) => ({
    attemptId: r.attempt_id as number, luot: `MT${r.attempt_no}`, nhanXet: (r.comment ?? null) as string | null,
    nhanXetPhuTrach: (r.nhan_xet_phu_trach ?? null) as string | null,
    nhom: docNhomNguyenNhan(r.nhom_nguyen_nhan).map((code) => ({ code, label: issueLabel(code, null, ctCase) })),
  }));

  /* PR-S2 (S2): lịch sử điều chỉnh của mọi PA trong Case, một truy vấn. */
  const revs = lichSuDieuChinhCuaCase(caseId);
  /* PR-DUYET (Task 5, 9): thẻ hộp Chờ duyệt của mọi PA trong Case và của chính Case — nạp chữ một lần cho cả hai. */
  const [theCuaPa, theCase] = theCuaCacDoiTuong(nhomThe);
  const tenChu = c.owner_user_id ? docTen(c.owner_user_id)?.full_name ?? null : null;
  const mtKeCua = mtKeVaTuan(caseId);
  /* PR-PA (§8): PA web tạo — 'ky_vong' = PA Tutor đầu tiên của Case "Kỳ vọng đầu ra…" (Chuyển cấp; `preset 0`, người ghi là Quản lý bấm Lưu);
     'he_thong' = PA quy chế / Bổ trợ / không người ghi; null = PA người tạo tay. */
  const kyVong = c.origin_kind === 'chuyen_cap' && String(c.title ?? '').startsWith('Kỳ vọng đầu ra');
  const paDau = Math.min(...ivCuaCase.map((r) => r.id as number));
  const nguonTaoPa = (iv: any): 'ky_vong' | 'he_thong' | null =>
    kyVong && iv.kind === 'tutor' && iv.id === paDau ? 'ky_vong'
      : iv.preset === 1 || iv.kind === 'bo_tro' || iv.kind === 'bo_tro_mien_phi' || !iv.recorded_by ? 'he_thong' : null;
  /* PR-PA (§8): Đã dạy của mọi PA trong Case — một câu. */
  const daDayTheoPa = new Map(docDaDay().map((r) => [r.i as number, Number(r.n)]));
  /* OV-13b: thẻ "Đề xuất PA khác" mới nhất của mỗi PA gốc (đối tượng thẻ = PA mới, cùng Case) — một câu. */
  const doiPaCua = new Map<number, any>();
  const paMoiDoi = new Set<number>();
  /* SOS-TAM-PA: cùng câu — thẻ "Giữ PA của tôi" (`giu_pa_gv`, đối tượng = PA quy chế chờ) đang chờ: PA quy chế hiện "Chờ duyệt đổi PA → PA của GV". */
  for (const y of docDoiPa()) {
    if (y.loai === 'giu_pa_gv') { if (!doiPaCua.has(y.doi_tuong_id)) doiPaCua.set(y.doi_tuong_id, y); continue; }
    const d = duLieuDoiPa(y)!;
    paMoiDoi.add(y.doi_tuong_id);
    if (!doiPaCua.has(d.thayPaId)) doiPaCua.set(d.thayPaId, y);
  }
  /* Q-RL2c: "Mở lại PA" — chỉ PA đã kết thúc sớm mới đọc bản ghi đảo (không thêm câu cho PA khác). */
  const quyenKetThuc = c.status !== 'done' && coTheKetThucPa(p, c);

  const interventions = docPa().map((iv, _i, ds, vai = giu.get(iv.id) === p.userId || quyenPaTheoVaiTro(p, iv, c),
      gvCuCuoi = !vai && !!hanGvCuGhiPa(p, iv), ghi = vai || gvCuCuoi,
      /*
       * CV-LOI (CV-14) + c2d [XM-c2d-2, PTA 03/12]: PA Bổ trợ miễn phí — hạn Mini Test còn chờ của HV + tổng câu để điền sẵn, trong MỘT câu:
       * lần ghi Mini Test gần nhất của HV có bài Final gốc cùng lớp + cùng lượt (kind · tuần · lượt số) + cùng kỹ năng (Case cùng topic trong nhóm bổ trợ của bạn đó).
       */
      mt = docMiniTest(iv)) => ({   // N71: GV cũ ghi nốt = lần cuối (PA khép; Case hoàn thành khi `gvCuDongCase`)
      id: iv.id, kind: iv.kind, description: iv.description, status: iv.status,
      /** PR-PA (§8): Số buổi của PA (null = không đếm) và Đã dạy (tổng Số buổi tuần này). */
      soBuoi: (iv.so_buoi ?? null) as number | null,
      daDay: daDayTheoPa.get(iv.id) ?? 0,
      /** TU11: có đếm "Đã học x / tổng" không (`coTongBuoi` — PA quy chế SOS không đếm, `soBuoi` cũ chỉ điền sẵn "b"). */
      coTongBuoi: coTongBuoi({ kind: iv.kind, soBuoi: iv.so_buoi ?? null, mocQuyChe: iv.preset === 1 ? iv.moc_quy_che ?? null : null }),
      /** PR-PA (§8): người xem ghi được Kết quả của PA này — quyền theo vai trò hoặc là người giữ việc. */
      ghiDuoc: ghi,
      /** N273 c18 (Q5): "Kết thúc sớm…" / "Mở lại PA" ở thẻ PA — GVCN · Head · QT (`quyenKetThuc`) hoặc GV phụ trách PA này (`vai`). */
      ketThucSom: quyenKetThuc || (c.status !== 'done' && vai),
      /** N37: ⋯ "Xoá PA" — 'ngay' (Thùng rác + Hoàn tác) · 'xin' (PA theo quy chế: gửi QL duyệt) · null; `choXoa` = thẻ xin xoá đang chờ. */
      xoa: cachXoaPa(p, iv, c, ghi),
      choXoa: theCuaPa.some((y) => y.doiTuongId === iv.id && y.loai === 'xin_xoa' && y.trangThai === 'cho'),
      /** CASE-PA-UI (v16 g2 · j2, XM1): thẻ xin xoá đang chờ — người gửi "Rút lại" (`/yeu-cau/:id/rut`), QL "Giữ lại · Duyệt xoá" ngay trên thẻ PA. */
      theXoa: theCuaPa.find((y) => y.doiTuongId === iv.id && y.loai === 'xin_xoa' && y.trangThai === 'cho') ?? null,
      performer: iv.performer_account ?? iv.performer_name ?? null,
      /** Tài khoản người làm hiện tại — panel Điều chỉnh lấy làm giá trị đầu (PR-UX3 Q15); null khi người làm ngoài hệ thống. */
      performerUserId: iv.performer_user_id ?? null,
      // Người ghi khác người làm thì nói rõ, để không đọc nhầm ai đã làm việc đó.
      recordedBy: iv.recorder_name ?? null,
      /** PR-PA (§8): ngày tạo + nguồn PA web tạo — dòng "Web tạo … · 06/10" của Sửa PA, dòng "Tạo" của Nhật ký PA. */
      createdAt: (iv.created_at ?? null) as string | null,
      nguonTao: nguonTaoPa(iv),
      byProxy: !iv.performer_user_id && !!iv.performer_name,
      plannedDate: iv.planned_date, startedDate: iv.started_date, completedDate: iv.completed_date,
      /** NGÀY DỰ KIẾN KẾT THÚC phương án (mục 8.2) — khác hạn cập nhật hằng tuần ở dưới. */
      followupDue: iv.followup_due,
      /** Lùi lịch thi thì lùi cái gì: kế hoạch thi thật, hay một phần thi trong đợt MT. */
      rescheduleTarget: iv.reschedule_target ?? null,
      /*
       * CHU KỲ XỬ LÝ. `cycleNo` là vòng thứ mấy của CHÍNH phương án này — "đã ba vòng mà
       * vẫn chưa chuyển" là một câu khác hẳn "một cái hạn bị đẩy lùi ba lần".
       */
      cycleNo: iv.cycle_no ?? 1,
      cycleStartedOn: iv.cycle_started_on ?? null,
      /** Khép lại VÌ SAO: `done` đã xong · `superseded` bị thay bằng phương án khác. */
      closedReason: iv.closed_reason ?? null,
      /** Q-RL2c: ⋯ "Mở lại PA" — PA kết thúc sớm, người xem kết thúc được, chưa ai đổi gì sau lần Kết thúc PA. */
      coTheHoanTacKetThuc: iv.closed_reason === 'ket_thuc_som' && (quyenKetThuc || (c.status !== 'done' && vai))   // N273 c18: Mở lại cùng quyền Kết thúc sớm
        && daoDuoc(banKetThucPa(conn, iv.id, docTheKetThuc(conn, iv.id))),
      supersededBy: iv.superseded_by ?? null,
      /* HẠN của chu kỳ đang chạy; `ky` (N469) = thông tin để web ra chữ kỳ, ngày mở, "ghi bù n kỳ" bằng đúng hàm của máy chủ. */
      actionDue: iv.action_due ?? null,
      ky: paKyCua(iv),
      /** NHAP-KQ-PA: nháp Ghi kết quả của kỳ đang chạy (người xem đã có quyền xem Case). */
      nhapKetQua: docNhapKetQua(iv.nhap_ket_qua),
      /* CV-LOI (CV-14): PA bổ trợ miễn phí còn chờ Mini Test — hạn của việc là hạn Mini Test (cùng `mini_test.han` của dòng Công việc). Rà #2531: đúng HV của Case.
         Việc 7: chỉ PA GIỮ Mini Test có hạn này = form Kết quả cuối kèm Mini Test; PA khác trong bộ chỉ ghi kết quả của mình (null). */
      miniTestHan: (mt?.han ?? null) as string | null,
      /** Bộ còn PA khác đang chạy → kết thúc sớm PA này không hỏi Mini Test (bài sang PA còn lại). */
      boConPaChay: !!mt?.con_pa,
      /** c2d [XM-c2d-2]: tổng câu Mini Test của bạn cùng lớp + lượt Final + kỹ năng ghi gần nhất — form Kết quả cuối điền sẵn ô tổng (sửa được); chưa có → null. */
      miniTestTong: (mt?.tong ?? null) as number | null,
      actionOverdue: !!iv.action_due && iv.action_due < demoToday()
        && (iv.status === 'planned' || iv.status === 'started')
        && (iv.approval_state ?? '') !== 'pending',
      /*
       * Quá hạn XEM LẠI: có hẹn, tới ngày mà chưa ai ghi kết quả.
       * Trước đây còn đòi `status !== 'completed'` — sai, vì làm xong rồi mới đúng là lúc
       * phải xem lại; điều kiện đó khiến gần như không việc nào bị coi là quá hạn.
       */
      overdue: quaHanXemLai(iv)
        && !docDaGhiKy(iv),
      // NULL = không cần duyệt, khác hẳn 'pending' = đang chờ Quản lý trả lời.
      needsApproval: !!iv.needs_approval,
      /** PA theo quy chế SOS. `awaitingConfirmation` = "Chờ xác nhận" (Q28-3, Q3): chạy khi GVBM bấm Xác nhận PA. */
      preset: iv.preset === 1,
      confirmedAt: (iv.confirmed_at ?? null) as string | null,
      /* PR-LT2a → PR-CT2: PA Bổ trợ KHÔNG có bước Xác nhận PA — chờ Xác nhận Case (`chuaChay`), không phải "Chờ xác nhận". */
      awaitingConfirmation: iv.kind !== 'bo_tro' && iv.preset === 1 && !iv.confirmed_at && iv.status === 'planned' && !choDoiPa(iv),
      chuaChay: iv.kind === 'bo_tro' && iv.preset === 1 && !iv.confirmed_at && iv.status === 'planned',
      /** PR-SOS (T22, T63): PA bắt buộc — không thay, không kết thúc sớm; `mocChu` chữ mốc; `lanCuoi` = lần ghi tới là "Ghi kết quả cuối". */
      batBuoc: iv.preset === 1,
      mocQuyChe: (iv.preset === 1 ? iv.moc_quy_che ?? null : null) as string | null,   // N331: PA của GV kéo mốc theo MT mới vẫn đếm buổi như PA của GV
      mocChu: iv.preset === 1
        ? mocChuPa({ span: iv.moc_quy_che ?? null, followupDue: iv.followup_due ?? null, ...mtKeCua(iv), daXacNhan: !!iv.confirmed_at, mtCuoi: iv.moc_quy_che === 'until_exam' ? mtCuoiNho(c.cycle_id) : null }, demoToday())
        : null,
      lanCuoi: (iv.status === 'started' && laLanGhiCuoi({ preset: iv.preset === 1, followupDue: iv.followup_due ?? null, actionDue: iv.action_due ?? null, duocThay: conNoCuoi(iv), mienPhi: iv.kind === 'bo_tro_mien_phi', buoi: { daDay: daDayTheoPa.get(iv.id) ?? 0, kyNay: 0, tong: iv.so_buoi ?? null } }, demoToday()))
        || gvCuCuoi,
      /** N71: lần ghi tới của GV cũ (PA tự tạo, em vừa chuyển lớp) là lần cuối — PA kết thúc. */
      gvCuCuoi,
      /** N71: … và Case hoàn thành theo (Case GV báo, PA cuối còn mở) — cùng điều kiện `gvCuDongCase` lúc lưu (trừ "Chưa đủ dữ liệu": form tự xét). */
      gvCuDongCase: gvCuCuoi && c.origin_kind === 'teacher_report' && !ds.some((x: any) => x.id !== iv.id && x.status !== 'cancelled' && x.status !== 'completed'),
      approvalState: iv.approval_state as string | null,
      approvalDue: iv.approval_due as string | null,
      approvalNote: iv.approval_note as string | null,
      approvedBy: iv.approver_name ?? null,
      approvalAt: iv.approval_at as string | null,
      /** PR-S2 (S2): mỗi lần sửa nội dung PA, cũ trước mới sau. Hàng chính luôn là bản hiện tại. */
      revisions: revs.get(iv.id) ?? [],
      /** PR-DUYET: thẻ ĐANG CHỜ mới nhất của PA (Đề xuất PA / Xin ý kiến) — Ngăn Case nhúng `TheYeuCau` khi người xem duyệt được. */
      yeuCau: theCuaPa.find((y) => y.doiTuongId === iv.id && y.trangThai === 'cho') ?? null,
      /** OV-13b: đề xuất đổi PA mới nhất của PA gốc này — "chờ" (Rút được bởi người gửi) / "tu_choi" (kèm lý do; "Đề xuất lại"). */
      doiPa: (() => {
        const y = doiPaCua.get(iv.id);
        if (!y || (y.trang_thai !== 'cho' && y.trang_thai !== 'tu_choi')) return null;
        const giu = y.loai === 'giu_pa_gv';
        /* N362 mục 9: Head từ chối "Giữ PA" → máy tự cho PA quy chế chạy với nội dung mẫu; dấu hết khi nội dung được viết lại (sửa nội dung chỉ có sau khi PA chạy). */
        if (giu && y.trang_thai === 'tu_choi' && (iv.status !== 'started' || (revs.get(iv.id) ?? []).some((r) => r.source !== 'confirm_edit' && r.before.description !== r.after.description))) return null;
        if (!giu && y.trang_thai === 'tu_choi' && iv.confirmed_at && iv.confirmed_at > (y.xu_ly_luc ?? '')) return null;   // đã xác nhận PA gốc sau khi bị từ chối
        return { yeuCauId: y.id as number, trangThai: y.trang_thai as 'cho' | 'tu_choi',
          paMoiId: (giu ? JSON.parse(y.du_lieu ?? '{}').paGv?.[0] ?? null : y.doi_tuong_id) as number, loaiMoi: y.kind_moi as string,
          guiLuc: y.tao_luc as string, hanDuyet: (y.han_duyet ?? null) as string | null, lyDoTuChoi: (y.ly_do_tu_choi ?? null) as string | null,
          lyDo: giu ? (y.ly_do ?? '') as string : duLieuDoiPa(y)!.lyDo, laNguoiGui: y.nguoi_xin === p.userId,
          /** SOS-TAM-PA: GV giữ PA của mình — quá hạn QL chưa trả lời thì máy chốt theo GV (không phải "QL hạn"). */
          giuPaGv: giu };
      })(),
      /** OV-13b: PA mới của một đề xuất đổi PA — dòng PA gốc đã nói nó; danh sách PA ẩn khi còn chờ / bị từ chối. */
      laPaDoi: paMoiDoi.has(iv.id),
      /** PR-DUYET (T64): lần Xin ý kiến mới nhất của PA (chờ hoặc đã trả lời) — dòng tím dưới PA. */
      xinYKien: theCuaPa.find((y) => y.doiTuongId === iv.id && y.loai === 'xin_y_kien' && y.trangThai !== 'tu_dong') ?? null,
      /** Đợt 39b: thẻ xin Kết thúc PA đang chờ Head — PA vẫn chạy; `cuaToi` = người xem là người gửi (Rút được). */
      theKetThuc: (() => { const y = theCuaPa.find((x) => x.doiTuongId === iv.id && x.loai === 'ket_thuc_pa' && x.trangThai === 'cho');
        return y ? { id: y.id, lyDo: y.lyDo ?? '', cuaToi: y.nguoiXinId === p.userId } : null; })(),
      /** N331: PA quy chế chờ mà HV còn PA đang chạy ở kỹ năng này → việc "Chọn PA": PA đang chạy, ô chọn sẵn, có cần Head không. */
      chonPa: choChonPa(iv) ? duLieuChonPa(p, iv) : null,
    }));
  /* N157: cùng điều kiện `PA_DANG_CHAY` (sosState) — đọc từ danh sách đã nạp, 0 câu thêm. */
  const paGiuCho = interventions.filter((x) => (x.status === 'planned' || x.status === 'started') && !x.closedReason && x.supersededBy == null && !(x.preset && !x.confirmedAt));
  const soPaChay = paGiuCho.length, soPaCho = paGiuCho.filter((x) => x.approvalState === 'pending').length;

  const dongFu = docTheoDoi(), mocs = milestonesOf(caseId);
  /* OV-7b: "Sửa" — lần ghi Kết quả mới nhất của mỗi PA / lần Xem lại mới nhất của Case; người đã ghi + Quản lý; Case chưa hoàn thành. */
  const quanLyCase = can(p, PERMISSIONS.CASE_APPROVE, { classId: c.class_id, studentId: c.eff_student_id });
  let ptCase: boolean | undefined;   // N272 a9: chỉ tính khi có lần ghi của người khác (đường đọc Case — không thêm câu cho người tự ghi)
  const phuTrachCase = () => (ptCase ??= laPhuTrachCase(p, c));
  const khoaSua = (f: any) => (f.next_step ? `pa:${f.intervention_id}` : f.metrics ? null : 'xem-lai');   // dòng điểm tự chấm lúc kết luận: không sửa
  const moiNhat = new Map<string | null, number>();
  for (const f of dongFu) moiNhat.set(khoaSua(f), Math.max(moiNhat.get(khoaSua(f)) ?? 0, f.id));
  /* OV-12h: dòng buổi Tutor của mọi lần ghi của Case — một câu. */
  const buoiCua = new Map<number, BuoiTutor[]>();
  for (const b of docBuoi()) {
    buoiCua.set(b.followup_id, [...(buoiCua.get(b.followup_id) ?? []), buoiTuDong(b)]);
  }
  const theKq = docTheKq(dongFu);
  /* N469: kỳ của từng lần ghi (PA 4 tuần) — đầu kỳ là lần ghi liền trước của cùng PA. */
  const kyLanGhi = new Map<number, { ky?: PaKy }>();
  for (const iv of interventions) {
    dongFu.filter((f) => f.intervention_id === iv.id && f.cycle_due).sort((a, b) => a.observed_on.localeCompare(b.observed_on) || a.id - b.id)
      .forEach((f, i, ds) => kyLanGhi.set(f.id, kemKy({ ...iv.ky, dauKy: ds[i - 1]?.observed_on ?? null })));
  }
  const noiDungKyCua = (f: any): string | null => {
    const iv = f.next_step ? interventions.find((x) => x.id === f.intervention_id) : null;
    return iv ? moTaPa({ kind: iv.kind, description: noiDungKy(dongDieuChinhCuaCase(caseId).filter((r) => r.intervention_id === iv.id), f, iv.description) }) || null : null;
  };
  const followups = dongFu.map((f) => ({
      id: f.id, interventionId: f.intervention_id, observedOn: f.observed_on,
      observerName: f.observer_name ?? null, outcome: f.outcome, note: f.note,
      evidenceAttemptId: f.evidence_attempt_id,
      nextStep: f.next_step ?? null, cycleNo: f.cycle_no ?? null,
      cycleDue: f.cycle_due ?? null, ...kyLanGhi.get(f.id), late: !!f.late,
      /* Điểm cô tự chấm kèm lần cập nhật này — KHÔNG phải điểm chính thức. */
      metrics: parseMetrics(f.metrics),
      /** Đợt 39b: dòng "Bài, dạng bài" + "Kết quả"; lần ghi cũ: []. */
      bai: docBai(f.metrics),
      /* PR-S2 (S4): vấn đề còn tồn, và lý do (Điều chỉnh/Thay) hoặc ghi chú của quyết định. */
      remainingIssue: (f.remaining_issue ?? null) as string | null,
      decisionNote: (f.decision_note ?? null) as string | null,
      /** Đợt 39b (N494): nội dung PA của kỳ này (Tiếp tục đổi nội dung thì kỳ cũ giữ bản cũ). */
      noiDungKy: noiDungKyCua(f),
      /* PR-PA (§8): Người dạy tuần này (cột cũ `phu_trach_*` — PR-LUI-a2) + Số buổi tuần này. Dòng cũ null. */
      nguoiDay: (f.phu_trach_account ?? f.phu_trach_ten ?? null) as string | null,
      soBuoi: (f.so_buoi ?? null) as number | null,
      /** TU2: "b" — số buổi dự kiến của kỳ ("a / b" = `soBuoi` / `buoiDuKien`). Dòng cũ null. */
      buoiDuKien: (f.buoi_du_kien ?? null) as number | null,
      /** OV-12h · TU3: dòng Tutor (tên · nội dung · số buổi của dòng), theo thứ tự; lần ghi cũ / loại khác: []. */
      buoi: buoiCua.get(f.id) ?? [],
      /* RKC-2b: sửa được cả khi Case đã xong / PA đã đổi (máy chủ: sửa chữ thẳng, đổi lựa chọn thì hỏi Mở lại); xem lại: mọi lần; kết quả PA: lần gần nhất trên web. */
      suaDuoc: (f.observer_user_id === p.userId || quanLyCase || phuTrachCase()) && khoaSua(f) !== null && (khoaSua(f) === 'xem-lai' || moiNhat.get(khoaSua(f)) === f.id),
      /** VIEC-SAU-LOGIC (N37): ⋯ "Xoá" của dòng Kết quả PA — cờ Xoá PA của PA đó + N420 người phụ trách Case ('ngay' · 'xin' · null). Không đọc thêm. */
      xoa: f.intervention_id ? quyenXoaKetQuaTu(interventions.find((iv) => iv.id === f.intervention_id)?.xoa ?? null, p, c) : null,
      /** N408 ②: thẻ xin xoá kết quả này đang chờ Head (dòng trạng thái thay nút Xoá). */
      theXoa: theKq.find((y) => y.doiTuongId === f.id && y.loai === 'xin_xoa' && y.trangThai === 'cho') ?? null,
    }));

  const hoanThanh = c.status === 'done' ? null : chanHoanThanhCua(caseId);
  const sosSt = sosCaseState(caseId);
  const suaDuoc = coTheSuaCase(p, c);
  /* N244 ④ (PR-39): ảnh dán vào ô Nội dung PA — MỘT câu cho mọi PA (không mỗi thẻ PA một GET). */
  const tep = docTep();
  for (const iv of interventions as any[]) iv.tep = tep.filter((x) => x.ownerType === 'case_intervention' && x.ownerId === iv.id);
  const history = docLichSu();

  /* 43b: người cũ dạy chính lớp HV học ngày đổi người → vì đổi GV của lớp. */
  const banGiao = docBanGiao(), viSaoDoi = (x: any) => (x.cung_lop ? 'doi-gv' as const : 'chuyen-lop' as const);
  return {
    ...(xemTep ? { kem: { [`/attachments?ownerType=sos_case&ownerId=${caseId}`]: { rows: tep.filter((x) => x.ownerType === 'sos_case') } } } : {}),
    /** E2 (mockup v33): HV đang SOS → dòng đầu panel Case "SOS n · MTn W… · Phối hợp · Xong a/b ›" mở việc chính (một câu). */
    sosCha: student ? demSosCha(tomChaSosCuaHv(student.id)) : null,
    /** PR-VAI-b (T65): em đang Tạm dừng → ngày dừng (nhãn vàng thay "Quá hạn" ở Ngăn Case). */
    tamDungTu: tamDungTuCua(student),
    id: c.id,
    /** SV-NX-CASE: mốc phiên bản cho Sửa Case (409 khi người khác / máy vừa sửa). */
    capNhatLuc: c.updated_at ?? null,
    originKind: c.origin_kind,
    student: student ? {
      id: student.id, code: student.student_code, name: student.full_name, status: student.status,
      /** OV-12e: Phụ huynh ở Ngăn Case chỉ đọc của TVV / CX (cùng liên hệ đầu hồ sơ — mọi vai xem hồ sơ đã thấy, OV-10b). */
      phuHuynh: locLienHe({ parentName: student.parent_name ?? null, parentRelation: student.parent_relation ?? null, parentPhone: student.parent_phone ?? null }, vaiPhVoiEm(p, student.id)),   // PR-27 A1
    } : null,
    cycle,
    classId: c.class_id,
    attemptId: c.attempt_id, attemptNo: c.attempt_no ?? null,
    /** VIEW-CASE-LUOT: lượt của Case (chip "MT2" / "Progress Test" → link ↗ trang lượt). */
    ...luotCuaCase(c.id),
    /** Chủ đề — kỹ năng của Case; mọi vấn đề đều phải có chỗ cất. */
    topic: c.topic as string | null,
    /** MH2: mã chương trình của lộ trình Case — web gọi `tenMon(chuongTrinh, …)` (FOU G+V/P, Pre FOU Tổng hợp). */
    chuongTrinh: ctCase,
    topicLabel: c.topic ? caseTopicLabel(c.topic, ctCase) : null,
    /** HẠNG MỤC — đơn vị của Case từ vòng 4, dùng chung cho lớp FT và lớp thường. */
    category: c.category ?? categoryOf(c.topic),
    categoryLabel: (c.category ?? categoryOf(c.topic)) ? tenMon(ctCase, c.category ?? categoryOf(c.topic)) : caseCategoryLabel(null),
    /** Tên Case tự sinh theo mốc mới nhất, ví dụ "MT2 - Listening dưới kỳ vọng". */
    title: caseTitleOf(c),
    /*
     * BA VAI KHÁC NHAU, KHÔNG SUY RA TỪ NHAU (mục 2.3):
     *   `owner`    — người phụ trách chính, chịu trách nhiệm điều phối Case
     *   `reportedBy` — người ghi nhận vấn đề, có thể là người nhập hộ
     *   người thực hiện từng phương án — nằm trong chính phương án đó
     */
    ownerUserId: c.owner_user_id ?? null,
    owner: tenChu,
    /** R1-NO-CU (D17): nút "Đổi người…" — quyền (QL / GVCN lớp em) + ứng viên (GV dạy kỹ năng của Case ở lớp + GVCN). */
    doiChu: doiChuCua(p, caseId),
    /** N157: đủ 3 PA đang chạy → lý do (nút "+ Thêm PA" tắt, nói lý do); còn chỗ → null. Máy chủ chặn cùng điều kiện (`recordIntervention`). */
    themPaChan: soPaChay >= TOI_DA_PA_CHAY ? LY_DO_DU_PA : c.status === 'done' && !coTheMoLaiCase(p, c) ? LY_DO_NHO_MO_LAI : null,
    /** N157: "n / 3 PA đang chạy" ở đầu khối PA. PA chờ Head duyệt giữ một chỗ (`themPaChan`) nhưng chưa chạy, không đếm ở đây. */
    paChay: { n: soPaChay - soPaCho, toiDa: TOI_DA_PA_CHAY },
    /** Case mở song song có chủ ý với một Case khác cùng hạng mục. */
    parallel: !!c.parallel,
    /*
     * LỚP NÀY CHẤM KIỂU GÌ. Lớp thường chấm điểm đạt/tổng, lớp Fast Track chấm band 0–9.
     * Ô ghi điểm giáo viên tự chấm phải hỏi đúng kiểu của lớp — hỏi band một lớp thường là
     * hỏi một con số không tồn tại ở đó.
     */
    ratio: isRatioCycle(cycle ?? {}),
    /** Các hạng mục hợp lệ của lớp này — năm ô với FT, bốn ô với Normal. */
    categories: caseCategoriesFor(isRatioCycle(cycle ?? {}) ? 'ratio' : 'ielts_band', ctCase, programmeByCode(ctCase)?.skills)
      .map((k) => ({ code: k, label: tenMon(ctCase, k) })),
    /** Số kỹ năng dưới kỳ vọng của CẢ LƯỢT. NULL với vấn đề giáo viên báo — không phải SOS 0. */
    sosLevel: c.sos_level,
    /** OV-9: Case nhẹ của em KCK — chip trung tính "Dưới kỳ vọng · KCK", không hạn, không PA quy chế. */
    kck: !!c.kck,
    /**
     * Mức độ ưu tiên. Vấn đề sinh từ điểm không ghi mức vào database (hai thang cố tình tách nhau);
     * suy từ SOS lúc hiển thị. Từ vòng 5 mức độ ưu tiên KHÔNG còn quyết định hạn — hạn là chu kỳ
     * hai tuần, xem `cycleDeadline`.
     */
    urgency: c.urgency ?? (c.sos_level !== null ? urgencyFromSos(c.sos_level) : null),
    note: c.note,
    summary: c.summary,
    headline: caseHeadline({
      summary: c.summary, originKind: c.origin_kind, sosLevel: c.sos_level, attemptNo: c.attempt_no ?? null,
      attemptKind: c.attempt_kind ?? null, tenBai: tenBaiLop(c.attempt_class_id, c.attempt_kind, c.attempt_no),
    }),
    detectedAt: c.detected_at,
    reportedBy: c.reported_by === c.owner_user_id ? tenChu : c.reported_by ? docTen(c.reported_by)?.full_name ?? null : null,
    status: c.status,
    /** S16/S17: Case do hệ thống tự đóng — mã và nhãn lý do. `null` khi người đóng hoặc chưa đóng. */
    systemCloseReason: c.system_close_reason ?? null,
    systemCloseLabel: c.system_close_reason ? SYSTEM_CLOSE_REASON_LABEL[c.system_close_reason as SystemCloseReason] ?? null : null,
    disposition: c.disposition,
    dispositionNote: c.disposition_note,
    closedAt: c.closed_at,
    acknowledgedAt: c.acknowledged_at,
    /** Hạn BÁO KẾT QUẢ của cả Case — khác hạn làm từng phương án. */
    followUntil: c.follow_until ?? null,
    followOverdue: !!c.follow_until && c.status !== 'done' && c.follow_until < demoToday(),
    /** Kết quả chung đã chốt, nếu có. */
    outcome: c.outcome ?? null,
    outcomeLabel: c.outcome ? CASE_OUTCOME_LABEL[c.outcome as CaseOutcome] ?? c.outcome : null,
    outcomeNote: c.outcome_note ?? null,
    outcomeDecision: c.outcome_decision ?? null,
    outcomeAt: c.outcome_at ?? null,
    /** N547 ③: điểm giáo viên ghi lúc chốt ("Đánh giá sau Case"); Case đang mở hoặc chốt không ghi điểm → null. */
    diemChot: c.status === 'done' ? diemChotCua(dongFu, mocs.filter((m) => m.kind === 'reopened').at(-1)?.luc ?? null, theCase) : null,
    /*
     * CHỈ CHỐT ĐƯỢC KHI MỌI PHƯƠNG ÁN ĐÃ CÓ KẾT QUẢ. Giao diện dùng cờ này để làm mờ nút
     * thay vì để người dùng bấm rồi mới nhận lỗi.
     */
    canFinish: interventions.every((i: any) => i.status === 'completed' || i.status === 'cancelled'),
    /** Các mốc trong vòng đời Case — cũ trước mới sau, để màn Case kể thành câu chuyện. */
    milestones: mocs,
    /* Ngày demo, để giao diện so hạn mà không phải hỏi thêm một lần nữa. */
    today: demoToday(),
    issues, interventions, followups, nguyenNhanTheoLuot, choXacNhanS,
    /** Trạng thái Case từ SOS (rulebook v3): chờ xác định nguyên nhân, hạn `hanXacNhan` (5 ngày; Gấp / SOS 3: 3), lý do đóng `Không cần theo dõi`. */
    sos: sosSt,
    /** PR-SOS (S4-5): thẻ ĐANG CHỜ ở mức Case ("Không cần theo dõi") — Ngăn Case nhúng `TheYeuCau gon` cho Quản lý. */
    /** N636: các lần xin xoá Case có lý do — dòng ở Lịch sử. */
    xinXoa: theCase.filter((y) => y.loai === 'xin_xoa' && y.lyDo).map(({ id, taoLuc, nguoiXin, lyDo, trangThai, tuDuyet, nguoiDuyet, lyDoDong }) => ({ id, taoLuc, nguoiXin, lyDo, trangThai, tuDuyet, nguoiDuyet, lyDoDong })),
    yeuCauCase: theCase.find((y) => y.trangThai === 'cho' && y.loai === 'khong_theo_doi') ?? null,
    /** Đợt 54: thẻ xin Chốt Case đang chờ Head — khối Kết luận hiện thẻ (Head) hoặc "Chờ Head duyệt" kèm Rút (người gửi). */
    yeuCauKetThuc: theCase.find((y) => y.trangThai === 'cho' && y.loai === 'ket_thuc_case') ?? null,
    /** N560 ⑧: lần xin Chốt Case mới nhất bị từ chối — lý do, người từ chối, và nội dung đã gửi để điền sẵn form (`dien` null = Case đã đổi từ lúc gửi). */
    tuChoiKetThuc: c.status !== 'done' && !c.tam && canCloseCase(p, c) ? tuChoiChotCase(c, theCase, dongFu, mocs) : null,
    /** PR-LT2a (N1, N2): khối PA Bổ trợ Giữa khoá — nhóm, số buổi, chung, môn (PR-CT2: bỏ kế hoạch). `null` = Case không có PA bổ trợ. */
    boTro: boTroCuaCase([caseId]).get(caseId) ?? null,
    /** PR-SOS (T21, §7.3, K3-07): tên Case SOS ba phần · MỘT nhãn trạng thái · MỘT việc tiếp — Ngăn Case chọn nút chính theo đây. */
    tenSos: coTenSos
      ? { mt: mtTenCase([docSoMt()?.n]
            .filter((n): n is number => n != null), c.attempt_no),
          giua: tenGiuaCua(c), sos: c.sos_level ?? null, kck: !!c.kck }
      : null,
    ...(() => {
      const v4 = caseV4(sosSt, interventions.some((x) => x.chonPa?.canHead));
      const pas = interventions.filter((i) => i.status !== 'cancelled').map((i) => ({
        /* PR-LT2a: PA Bổ trợ nói "Bổ trợ" (mô tả dài `Bổ trợ 2 buổi/tuần · …` nằm ở hàng PA) — việc tiếp đọc `Ghi kết quả PA Bổ trợ`. */
        id: i.id, ten: tenPaViecTiep(i.kind, i.description),
        batBuoc: i.batBuoc, choXacNhan: i.awaitingConfirmation, xong: i.status === 'completed', actionDue: i.actionDue, ky: i.ky,
        followupDue: i.followupDue, choDuyet: i.approvalState === 'pending', mienPhi: i.kind === 'bo_tro_mien_phi', duocThay: i.status === 'started' && i.closedReason === 'superseded',
      }));
      const hanLapPa = hanThemPa(c)   /* OV-11c (HV-14): cùng hàm với Công việc, kể cả Case hệ thống mở */;
      const trangThaiV4 = trangThaiCaseV4(v4, demoToday()), viecTiep = viecTiepCuaCase(v4, pas, demoToday(), hanLapPa, !!c.het_pa);
      /* L53: Khẩn cấp của việc tiếp — panel Case mở ngoài Công việc cũng có nút (theo quyền). */
      return { trangThaiV4, viecTiep, khanViec: khanViecCase(p, caseId, trangThaiV4.k, viecTiep, student?.branch_id ?? null) };
    })(),
    history: history.map((h) => ({
      id: h.id, field: h.field, oldValue: h.old_value, newValue: h.new_value,
      actorName: h.actor_name, createdAt: h.created_at,
    })),
    /**
     * N140 PR-A2: Case GIỮ ở GV cũ tới hết kỳ cuối (`giu`: "Đang ở {GV cũ}", Head "Bàn giao ngay") hoặc CHỜ người nhận chọn
     * (`cho_nhan`: khối Tiếp tục / Dừng hẳn). 43b: `cho_gv` = Case sang thẳng, còn chờ lớp mới có GV. null = không. Một câu (chỉ panel Case).
     */
    banGiao: (() => {
      const h = banGiao.find((x) => x.loai && !x.loai.startsWith('chuyen_lop:'));
      if (!h || c.status === 'done' || c.owner_user_id !== h.nguoi_cu) return null;
      const quanLyCase = can(p, PERMISSIONS.CASE_APPROVE, ctxLopNhan(c.eff_student_id));   // rà #2689 (3): cùng ngữ cảnh `nhanCase` / `banGiaoNgay`
      if (h.loai === 'cho_nhan') {
        return { trangThai: 'cho_nhan' as const, nguoiCu: h.ten_cu ?? null, nguoiNhan: h.ten_moi ?? null, han: h.han_moi as string,
          coTheChon: h.nguoi_moi === p.userId || quanLyCase, laNguoiNhan: h.nguoi_moi === p.userId };
      }
      if (h.loai === 'cho_chuyen' && h.mac_dinh > 0) return { trangThai: 'cho_gv' as const, nguoiCu: h.ten_cu ?? null, lop: h.lop ?? null, mon: c.topic ?? c.category ?? null };
      return { trangThai: 'giu' as const, nguoiCu: h.ten_cu ?? null, khep: h.loai === 'cho_khep',
        coTheBanGiaoNgay: h.loai === 'cho_chuyen' && quanLyCase };
    })(),
    /** 43b: người giữ nay nhận Case từ ai, hôm nào — chỉ khi lần đổi người gần nhất chính là lần đó (đổi tay sau đó → null). */
    nhanTu: (() => {
      const m = banGiao.filter((x) => x.loai === 'chuyen_lop:moc').at(-1);
      return m && m.doi_cuoi === `${m.nguoi_cu}>${c.owner_user_id}` ? { ten: m.ten_cu ?? O_TRONG, ngay: m.ngay as string, vi: viSaoDoi(m) } : null;
    })(),
    /** 43b: kỳ Kết quả PA đang dở lúc đổi người; `no` = đã quá hạn lúc đó (nợ của người cũ). */
    kyChuyen: banGiao.filter((x) => x.loai === 'chuyen_lop:action_due' && x.han_cu && x.ngay).map((x) => ({ paId: x.viec_id as number, han: x.han_cu as string, ngay: x.ngay as string,
      ten: (x.ten_cu ?? O_TRONG) as string, no: x.han_cu < x.ngay, vi: viSaoDoi(x) })),
    /** 43b: lớp đang học chưa có GV môn của Case, GVCN giữ thay. */
    choGvMon: c.status !== 'done' && !!banGiao[0]?.thieu_gv_mon,
    /*
     * CÒN THIẾU GÌ ĐỂ HOÀN THÀNH CASE — nói thẳng, không làm mờ một cái nút rồi để người
     * dùng tự đoán (mục 7.7 [5]). Rỗng nghĩa là đủ điều kiện đóng.
     */
    closeBlockers: !hoanThanh ? [] : hoanThanh.an ? [hoanThanh.dong!] : hoanThanh.ly_do,
    /** PR-SOS (K3-09): `an` = ẩn nút Hoàn thành (PA theo quy chế chưa khép) + dòng mờ `dong`. */
    hoanThanh,
    viewer: {
      canEdit: suaDuocCase(p, c),
      /** OV-12c: nút / panel "Xác nhận Case" Progress (GVCN lớp đang học làm được dù không dạy môn). */
      coTheXacNhanCase: sosSt.fromSos && !sosSt.laMt && !sosSt.hasCause && coTheXacNhanCase(p, caseId),
      canClose: !c.tam && canCloseCase(p, c),
      canApprove: quanLyCase,
      /** OV-13a (C): "Kết thúc sớm…" PA theo quy chế đang chạy — GVCN lớp đang học · Quản lý (GV phụ trách: cờ `ketThucSom` từng PA, N273 c18). */
      coTheKetThucPa: quyenKetThuc,
      /* PR-LUI-a2: Mở lại (Case đã hoàn thành) · Sửa · Xoá Case (N37: `cachXoaCase`) · Kỹ năng khoá khi đã có PA. */
      coTheMoLai: c.status === 'done' && coTheMoLaiCase(p, c) && !chanMoLai(c),
      coTheSua: suaDuoc && (c.status === 'done' || !(sosSt.fromSos && !sosSt.hasCause && !sosSt.laMt)),   // SV-NX-CASE: Case MT ghi / sửa mô tả lúc nào cũng được
      /** Ô "Tên Case" của panel Sửa Case: tên riêng, hoặc phần giữa mặc định của Case SOS / Giữa khoá. */
      tenSua: suaDuoc ? (c.title ?? tenGiuaCua(c)) as string : null,
      /** N37: ⋯ "Xoá Case" — 'ngay' · 'xin' (Case hệ thống / còn PA quy chế: gửi QL duyệt) · null; `choXoa` = thẻ xin xoá đang chờ. */
      xoa: cachXoaCase(p, c, interventions),
      choXoa: theCase.some((y) => y.trangThai === 'cho' && y.loai === 'xin_xoa'),
      /** CASE-PA-UI (XM1): thẻ xin xoá Case đang chờ — "Chờ QL duyệt xoá Case · Rút lại" (người gửi) / duyệt tại chỗ (QL). */
      theXoa: theCase.find((y) => y.trangThai === 'cho' && y.loai === 'xin_xoa') ?? null,
      /** Rà 11/11 G2-14: lần xin xoá mới nhất bị QL từ chối (không có lần chờ) — lý do đặt tại nút "Đề nghị QL xoá Case". Cùng câu `theCase`, 0 câu thêm. */
      tuChoiXoa: (() => {
        const y = theCase.find((x) => x.loai === 'xin_xoa');
        return y && y.trangThai === 'tu_choi' ? { lyDo: y.lyDoTuChoi ?? null, luc: y.xuLyLuc ?? null } : null;
      })(),
      khoaKyNang: c.origin_kind === 'mock',   // B1-07: có PA vẫn đổi được (máy chủ hỏi một câu)
    },
  };
}

export type CaseFilters = {
  /** D-01 (N46): bỏ Case của lộ trình đã có KQ thi thật — MỘT công tắc cho mọi số "Case đang mở / chưa có PA" (lọc sau SQL, không vào khoá nhớ). */
  anSauThi?: boolean;
  branchId?: number | null;
  /** RA-2711: nhiều chi nhánh MỘT lần (= hợp các lần `branchId` từng chi nhánh, thứ tự dòng theo chi nhánh như gọi lần lượt) — Học viên & Lớp vai toàn hệ thống. */
  branchIds?: number[] | null;
  classId?: number | null;
  studentId?: number | null;
  /** OV-15f: chỉ Case của các em này (xuất Excel danh sách — không đọc cả chi nhánh); ≤ 500 em một lần. */
  studentIds?: number[] | null;
  status?: string | null;
  /** Chỉ Case chưa xong, lọc ngay trong câu: Case đã xong chỉ tăng theo thời gian, nơi chỉ đếm / liệt kê Case đang mở không phải đọc chúng. */
  chiMo?: boolean;
  origin?: string | null;
  skill?: string | null;
  /** Hàng đợi: new | active | due | review */
  queue?: string | null;
  /** Loại lớp: 'normal' hay 'ft'. Thay cho bộ lọc "Đầu mục" đã bỏ ở vòng 4 (mục 10.1). */
  classKind?: string | null;
  /** Người phụ trách chính — để bảng giáo viên đếm đúng trách nhiệm của từng người. */
  ownerUserId?: number | null;
  /** Chỉ những Case CHƯA CÓ ai phụ trách — một nhóm việc riêng, không phải một trạng thái. */
  noOwner?: boolean;
  /**
   * PHẠM VI LỘ TRÌNH (mục 7.2). Chỉ dùng ở hồ sơ một học viên.
   *
   * Có `cycleId` thì chỉ lấy Case của lộ trình đó; không có thì lấy TOÀN BỘ HÀNH TRÌNH,
   * gồm cả Case đã hoàn thành từ lớp và lộ trình trước. Bộ lọc phải nói rõ phạm vi, để
   * không ai nhìn một danh sách ngắn rồi tưởng lịch sử đã mất.
   */
  cycleId?: number | null;
  /** OV-13a + N271 a: kèm Case tạm — panel một em, bảng HV hồ sơ lớp. Mặc định không: Case tạm không vào danh sách / số đếm nào (`CASE_THAT`). */
  kemTam?: boolean;
};

/**
 * Danh sách Case cho màn quản lý.
 *
 * Bốn hàng đợi trả lời bốn câu hỏi khác nhau, KHÔNG chồng nhau về mục đích:
 *   new    — chưa ai định hướng xử lý
 *   active — đang hỗ trợ hoặc đang theo dõi
 *   due    — đã hẹn xem lại và đã tới hạn
 *   review — mức cao hoặc người báo đánh dấu gấp
 */
/** Ba trạng thái loại trừ nhau dùng cho màn tổng hợp của Quản lý. */
export type CaseState = 'chua_xu_ly' | 'no_plan' | 'working' | 'done';

/** Một dòng trong danh sách Case, sau khi đã dựng xong. */
export type MappedCase = {
  id: number; originKind: string;
  studentId: number | null; studentName: string | null; studentCode: string | null;
  classId: number | null; classCode: string | null; branchId: number | null;
  homeClassId: number | null; homeBranchId: number | null;
  attemptId: number | null; attemptNo: number | null;
  sosLevel: number | null; urgency: string | null;
  /** OV-9: Case nhẹ của em KCK — không mức SOS, không hạn, không PA quy chế. */
  kck: boolean;
  summary: string | null; headline: string;
  /** Tên Case tự sinh theo mốc mới nhất — "MT2 - Listening dưới kỳ vọng". */
  title: string;
  category: string | null; categoryLabel: string | null;
  primaryCode: string | null; primaryLabel: string | null;
  topic: string | null; topicLabel: string | null; issueBranch: string | null;
  classKind: 'ft' | 'normal';
  status: string; disposition: string | null;
  detectedAt: string; reporterName: string | null;
  /** NGƯỜI PHỤ TRÁCH CHÍNH — NULL nghĩa là chưa ai nhận, và đó là một việc phải xử lý. */
  ownerUserId: number | null; ownerName: string | null;
  /** Bốn ô để đọc một Case mà không phải mở ra (mục 6.2 C). */
  currentPlan: string | null; currentPlanDue: string | null;
  lastOutcome: string | null; lastOutcomeOn: string | null; lastNextStep: string | null;
  interventionCount: number; nextDue: string | null; dueOverdue: boolean;
  /** Case mở SONG SONG có chủ ý với một Case khác cùng hạng mục. */
  parallel: boolean;
  /** OV-13a (Q2): Case tạm của lượt chưa chốt — không là việc (Thêm PA, chọn người phụ trách). */
  tam: boolean;
  /** D-01 (N46): Case của lộ trình FT đã có KQ thi thật — ẩn khỏi mọi số "đang mở / chưa có PA" (như em Tạm dừng). */
  sauThi: boolean;
  /** Case này nối tiếp Case nào (vấn đề cũ tái phát sau khi đã chốt). */
  previousCaseId: number | null;
  state: CaseState;
};

/**
 * PR-TD: khoá bộ nhớ của `caseTrongPhamVi` — CHỈ gồm các bộ lọc đi vào SQL (`queue`/`classKind`/`skill` lọc SAU,
 * trong bộ nhớ, không vào khoá) — để các lần gọi cùng bộ lọc SQL, khác `queue` (Tổng quan ~12 lần
 * cùng bộ lọc SQL) dùng chung đúng MỘT kết quả SQL. Bỏ giá trị `null`/`undefined`/`false`, sắp khoá theo tên để cùng
 * một bộ lọc luôn ra cùng một khoá bất kể thứ tự viết trong object.
 */
function khoaDsCase(userId: number, f: CaseFilters): string {
  const fSql: Record<string, unknown> = {};
  for (const k of ['studentId', 'studentIds', 'classId', 'branchId', 'branchIds', 'status', 'cycleId', 'origin', 'ownerUserId', 'noOwner', 'kemTam', 'chiMo'] as const) {
    const v = f[k];
    if (v !== null && v !== undefined && v !== false) fSql[k] = v;
  }
  const sapXep: Record<string, unknown> = {};
  for (const k of Object.keys(fSql).sort()) sapXep[k] = fSql[k];
  return `ds-case:${userId}:${JSON.stringify(sapXep)}`;
}

/**
 * PR-Dọn (Q5, quét #8): LỚP CỦA MỘT CASE cho danh sách — lớp em ĐANG HỌC, chưa xếp lớp thì lớp của lượt. MỘT biểu thức cho bộ lọc
 * `classId`/`branchId`, cho `branchId` trả về và cho lớp đưa vào `can()`: lọc theo lớp nào thì quyền xét theo đúng lớp đó (trước đây
 * lọc theo lớp hiện tại mà xét quyền theo lớp của lượt → em chuyển chi nhánh thì QL cả hai chi nhánh và GVCN mới đều mất Case cũ).
 * Bí danh cố định của câu `caseTrongPhamVi`: `cur` ghi danh đang học, `a` lượt, `cc`/`ac` lớp tương ứng.
 */
const LOP_CUA_CASE = 'COALESCE(cur.class_id, a.class_id)';
/** Lớp quyền của Case thuộc chi nhánh (lớp luôn có chi nhánh — `classes.branch_id` NOT NULL). */
const CASE_CN_SQL = (cn: string) => `${LOP_CUA_CASE} IN (SELECT id FROM classes WHERE branch_id ${cn})`;

/**
 * PHỤ LIỆU DÒNG CASE — lượt MT mới nhất (tên Case tự sinh), PHƯƠNG ÁN ĐANG CHẠY, KẾT QUẢ GẦN NHẤT: hai ô "đang làm gì"
 * và "lần gần nhất ăn thua đến đâu" khiến một dòng Case đọc được mà không phải mở ra. MỘT câu cho cả danh sách (không hỏi từng Case).
 * S3 (giảm dòng đọc Turso): chỉ đọc Case của danh sách đang trả (đi chỉ mục `case_id`), nhớ THEO CASE trong request GET (`nhoTheoId`) — Học viên & Lớp /
 * Tổng quan gọi danh sách theo từng chi nhánh: lần sau chỉ hỏi Case chưa nhớ, không trả thiếu phụ liệu (trước: TD7 đọc cả bốn bảng một lần mỗi request;
 * bảng kỹ năng `case_issues` đọc mà không nơi nào dùng — bỏ). Cùng luật chọn với bản cũ: PA = dòng id lớn nhất; kết quả = observed_on lớn nhất rồi id lớn nhất.
 */
export function phuDsCase(caseIds: number[]) {
  const dong = nhoTheoId('ds-case-phu:', caseIds, (thieu) => {
    const out = new Map<number, any[]>();
    const j = JSON.stringify(thieu);
    for (const r of docGoi(
      `SELECT 'm' AS k, case_id AS case_id, MAX(attempt_no) AS a, NULL AS b, NULL AS c, NULL AS id FROM case_milestones
        WHERE case_id IN (SELECT value FROM json_each(?)) AND attempt_no IS NOT NULL GROUP BY case_id
       UNION ALL SELECT 'p', case_id, kind, description, action_due, id FROM case_interventions
        WHERE case_id IN (SELECT value FROM json_each(?)) AND status IN ('planned','started') AND COALESCE(approval_state,'') != 'pending'
       UNION ALL SELECT 'f', case_id, outcome, next_step, observed_on, id FROM case_followups
        WHERE case_id IN (SELECT value FROM json_each(?)) AND outcome IS NOT NULL`,
      ['k', 'case_id', 'a', 'b', 'c', 'id'], j, j, j)) {
      if (!out.has(r.case_id)) out.set(r.case_id, []);
      out.get(r.case_id)!.push(r);
    }
    return out;
  });
  const latestAttemptByCase = new Map<number, number>();
  const planOf = new Map<number, { kind: string; description: string | null; due: string | null }>();
  const lastResultOf = new Map<number, { outcome: string | null; nextStep: string | null; on: string }>();
  for (const [caseId, ds] of dong) {
    let pa: any = null, kq: any = null;
    for (const r of [...ds].sort((x, y) => x.id - y.id)) {
      if (r.k === 'm') latestAttemptByCase.set(caseId, r.a);
      else if (r.k === 'p') pa = r;   // id tăng dần → dòng cuối là id lớn nhất
      else if (!kq || (r.c ?? '') >= (kq.c ?? '')) kq = r;   // 'f': observed_on lớn nhất (NULL nhỏ nhất như ORDER BY … DESC), hoà thì id lớn nhất
    }
    if (pa) planOf.set(caseId, { kind: pa.a, description: pa.b, due: pa.c });
    if (kq) lastResultOf.set(caseId, { outcome: kq.a, nextStep: kq.b, on: kq.c });
  }
  return { latestAttemptByCase, planOf, lastResultOf };
}

/**
 * PHẦN SQL + LỌC QUYỀN + DỰNG `MappedCase` của `listCases` — tách riêng để nhớ trong request theo bộ lọc SQL
 * (`khoaDsCase`), không phụ thuộc `queue`/`classKind`/`skill` (lọc trong bộ nhớ ở `listCases`, không đổi).
 */
/** DOC-IT-3: phép kiểm bật → đọc như trước (không tập cha theo lớp của GV) để so JSON. */
export const tapChaTheoLopKhiKiem = { tat: false };

function caseTrongPhamVi(p: Principal, f: CaseFilters): MappedCase[] {
  return nho(khoaDsCase(p.userId, f), () => {
    const conn = db();
    const today = demoToday();

  const where: string[] = ['1=1'];
  const params: unknown[] = [];
  /*
   * GIAM-DOC-0611: `COALESCE(...) = ?` không chỉ mục nào dùng được → SCAN cả `sos_cases` (panel một em, Lịch thi). Lọc trước TẬP CHA đi chỉ mục: Case gắn em
   * (`idx_case_student`) ∪ Case của lượt của em (`idx_attempt_student`, `idx_case_attempt`); điều kiện cũ vẫn lọc sau → tập kết quả không đổi. `json_each`: hai tham số.
   */
  const emCua = f.studentId ? [f.studentId] : f.studentIds?.length ? f.studentIds : null;
  if (emCua) {
    where.push(`sc.id IN (SELECT x.id FROM json_each(?) j JOIN sos_cases x ON x.student_id = j.value
                          UNION ALL SELECT x.id FROM json_each(?) j JOIN assessment_attempts a2 ON a2.student_id = j.value JOIN sos_cases x ON x.attempt_id = a2.id)`);
    params.push(JSON.stringify(emCua), JSON.stringify(emCua));
  }
  if (f.studentId) { where.push('COALESCE(sc.student_id, a.student_id) = ?'); params.push(f.studentId); }
  if (f.studentIds?.length) { where.push(`COALESCE(sc.student_id, a.student_id) IN (${f.studentIds.map(() => '?').join(',')})`); params.push(...f.studentIds); }
  /*
   * LỌC THEO LỚP EM ĐANG HỌC, không phải lớp lúc đánh giá.
   *
   * Bảng tổng hợp xếp Case về lớp em đang học (để cột sĩ số và ba cột SOS nói về cùng một
   * nhóm người). Bấm vào con số đó phải ra ĐÚNG danh sách tạo nên nó — nếu bộ lọc ở đây vẫn
   * đi theo lớp lúc đánh giá thì một lớp vừa nhận bốn em chuyển sang sẽ hiện "19 Case" mà
   * bấm vào lại ra danh sách rỗng.
   *
   * Em chưa xếp lớp thì lấy lớp của bài — vẫn hơn là rơi ra khỏi mọi bộ lọc.
   */
  /*
   * TD7: lớp / chi nhánh của Case là biểu thức trên bảng nối (không chỉ mục nào dùng được) → trước mỗi lần lọc phải nối đủ 6 bảng cho MỌI Case.
   * Lọc trước bằng TẬP CHA đi chỉ mục: Case của em đang học lớp ấy (ghi danh active), Case của lượt thuộc lớp ấy, Case chưa gắn em (nối qua lượt);
   * biểu thức cũ vẫn lọc đúng sau đó nên tập kết quả không đổi.
   */
  if (f.classId) {
    where.push(`sc.id IN (SELECT x.id FROM enrollments e JOIN sos_cases x ON x.student_id = e.student_id WHERE e.class_id = ? AND e.status = 'active'
                          UNION ALL SELECT x.id FROM assessment_attempts a2 JOIN sos_cases x ON x.attempt_id = a2.id WHERE a2.class_id = ?
                          UNION ALL SELECT x.id FROM sos_cases x WHERE x.student_id IS NULL)`, `${LOP_CUA_CASE} = ?`);
    params.push(f.classId, f.classId, f.classId);
  }
  if (f.branchId) {
    where.push(`sc.id IN (SELECT x.id FROM classes k JOIN enrollments e ON e.class_id = k.id AND e.status = 'active' JOIN sos_cases x ON x.student_id = e.student_id WHERE k.branch_id = ?
                          UNION ALL SELECT x.id FROM classes k JOIN assessment_attempts a2 ON a2.class_id = k.id JOIN sos_cases x ON x.attempt_id = a2.id WHERE k.branch_id = ?
                          UNION ALL SELECT x.id FROM sos_cases x WHERE x.student_id IS NULL)`, CASE_CN_SQL('= ?'));
    params.push(f.branchId, f.branchId, f.branchId);
  }
  if (f.branchIds?.length) {
    where.push(`sc.id IN (SELECT x.id FROM classes k JOIN enrollments e ON e.class_id = k.id AND e.status = 'active' JOIN sos_cases x ON x.student_id = e.student_id WHERE k.branch_id IN (${DS_JSON})
                          UNION ALL SELECT x.id FROM classes k JOIN assessment_attempts a2 ON a2.class_id = k.id JOIN sos_cases x ON x.attempt_id = a2.id WHERE k.branch_id IN (${DS_JSON})
                          UNION ALL SELECT x.id FROM sos_cases x WHERE x.student_id IS NULL)`, CASE_CN_SQL(`IN (${DS_JSON})`));
    const j = JSON.stringify(f.branchIds);
    params.push(j, j, j);
  }
  if (f.status) { where.push('sc.status = ?'); params.push(f.status); }
  if (f.chiMo) where.push(`sc.status != 'done'`);
  if (f.cycleId) { where.push('COALESCE(sc.cycle_id, a.cycle_id) = ?'); params.push(f.cycleId); }
  if (f.origin) { where.push('sc.origin_kind = ?'); params.push(f.origin); }
  /* Lọc theo NGƯỜI PHỤ TRÁCH — để bảng giáo viên đếm đúng trách nhiệm của từng người. */
  if (f.ownerUserId) { where.push('sc.owner_user_id = ?'); params.push(f.ownerUserId); }
  if (f.noOwner) where.push(KHONG_CHU_SQL);   // L1: chủ đã nghỉ = chưa có người
  if (!f.kemTam) where.push(CASE_THAT('sc'));
  /*
   * DOC-IT-3: người xem chỉ có quyền THEO LỚP (GV — `scopeFor` không chi nhánh, không toàn hệ thống), không lọc lớp / em → trước đọc MỌI Case cả hệ thống
   * (Tổng quan GV: ô Case mở; hồ sơ GV lọc chi nhánh) rồi `can()` dưới bỏ gần hết. Lọc trước TẬP CHA theo mọi lớp có phân công / chỉ xem: Case `can()` cho qua
   * có lớp quyền (`LOP_CUA_CASE`, hoặc mọi lớp em từng ghi danh khi lớp quyền trống) thuộc các lớp đó — qua ghi danh (mọi trạng thái) của em, hoặc lượt của
   * lớp; Case chưa gắn em giữ hết. `can()` vẫn lọc như cũ → kết quả không đổi. Lọc người phụ trách đã đi chỉ mục `idx_case_owner` (hẹp hơn) — bỏ qua.
   */
  /*
   * GIAM-DOC-0611h ([XM-B], Turso câu #3 — 3,8 K dòng / lần × 2,2 K lần): người xem có quyền THEO CHI NHÁNH (QL / Admin / CX / TVV một chi nhánh, không grant toàn hệ
   * thống) cũng đọc MỌI Case cả hệ thống rồi lọc. Grant chi nhánh B phủ Case khi MỌI chi nhánh của ngữ cảnh = B (`grantCovers`), mà chi nhánh của em LUÔN gồm
   * `students.branch_id` (`branchesOfStudent`) → Case của em có `branch_id` ngoài các B không bao giờ lọt. Tập cha = Case của em thuộc các B (hoặc em chưa có chi nhánh,
   * `idx_student_branch`) ∪ phần lớp có phân công / chỉ xem như trên (grant vai Giáo viên) ∪ Case chưa gắn em. `can()` vẫn lọc như cũ.
   */
  const pv = scopeFor(p, PERMISSIONS.ATTEMPT_VIEW);
  /* Đang lọc một chi nhánh người xem có quyền: tập cha chi nhánh ở trên đã hẹp bằng — không lọc thêm lần nữa. */
  if (!pv.all && !(f.branchId && pv.branchIds.includes(f.branchId)) && !f.classId && !f.studentId && !f.studentIds?.length && !f.ownerUserId && !tapChaTheoLopKhiKiem.tat) {
    const lop = [...new Set([...p.assignments.map((a) => a.classId), ...(p.xemTam ?? []).map((x) => x.classId)])];
    const ph = lop.map(() => '?').join(',');
    where.push(`sc.id IN (${lop.length ? `SELECT x.id AS id FROM enrollments e JOIN sos_cases x ON x.student_id = e.student_id WHERE e.class_id IN (${ph})
                          UNION ALL SELECT x.id AS id FROM assessment_attempts a2 JOIN sos_cases x ON x.attempt_id = a2.id WHERE a2.class_id IN (${ph})
                          UNION ALL ` : ''}${pv.branchIds.length ? `SELECT x.id AS id FROM students s2 JOIN sos_cases x ON x.student_id = s2.id WHERE s2.branch_id IN (${DS_JSON})
                          UNION ALL SELECT x.id AS id FROM students s2 JOIN sos_cases x ON x.student_id = s2.id WHERE s2.branch_id IS NULL
                          UNION ALL ` : ''}SELECT x.id AS id FROM sos_cases x WHERE x.student_id IS NULL)`);
    params.push(...lop, ...lop, ...(pv.branchIds.length ? [JSON.stringify(pv.branchIds)] : []));
  }

  const rows = conn
    .prepare(
      /* N201: chỉ cột sos_cases mà phần dựng dòng dưới đọc (bảng 47 cột — Turso trả từng ô kèm vỏ; `sc.*` từng là câu nặng thứ hai của Học viên & Lớp CX). */
      `SELECT sc.id, sc.origin_kind, sc.attempt_id, sc.sos_level, sc.kck, sc.urgency, sc.summary, sc.title, sc.category, sc.topic, sc.status,
              sc.disposition, sc.detected_at, sc.created_at, sc.owner_user_id, sc.parallel, sc.tam, sc.previous_case_id,
              COALESCE(sc.student_id, a.student_id) AS eff_student_id,
              COALESCE(sc.cycle_id, a.cycle_id) AS eff_cycle_id,
              COALESCE(a.class_id, cur.class_id) AS eff_class_id,
              ${LOP_CUA_CASE} AS lop_quyen_id,
              cur.class_id AS home_class_id,
              a.class_id AS lop_bai, sc.goc_programme_code,
              s.full_name, s.student_code,
              a.attempt_no, a.kind AS attempt_kind,
              u.full_name AS reporter_name,
              ${TEN_CHU_SQL('sc.owner_user_id')} AS owner_name,
              ${CASE_SAU_THI_SQL('sc', 'COALESCE(sc.student_id, a.student_id)')} AS sau_thi,   /* D-01 (N46): cờ chung cho mọi số "Case đang mở / chưa có PA" */
              /* PA của Case đọc MỘT lần: [số PA, có PA quy chế, hạn tiếp theo]. PR-N1 (Task 13, K3-02/T53 Q1): hạn tiếp theo = hạn GHI KẾT QUẢ TUẦN (action_due, hết Thứ Hai)
                 của PA đang chạy — KHÔNG phải dự kiến kết thúc (followup_due, không bao giờ là hạn). Cùng luật với ô "Việc cần làm tiếp". */
              (SELECT json_array(COUNT(*), MAX(iv.preset = 1), MIN(CASE WHEN iv.status IN ('planned','started') AND ${NOT_UNCONFIRMED_PRESET('iv')} THEN iv.action_due END))
                 FROM case_interventions iv WHERE iv.case_id = sc.id) AS pa,
              (SELECT ci.taxonomy_code || '|' || ci.taxonomy_version FROM case_issues ci
                WHERE ci.case_id = sc.id AND ci.role = 'primary' ORDER BY ci.id LIMIT 1) AS primary_ref
         FROM sos_cases sc
         LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
         LEFT JOIN students s ON s.id = COALESCE(sc.student_id, a.student_id)
         LEFT JOIN enrollments cur ON cur.student_id = s.id AND cur.status = 'active'
         LEFT JOIN users u ON u.id = sc.reported_by
        WHERE ${where.join(' AND ')}
        GROUP BY sc.id
        ORDER BY COALESCE(sc.detected_at, DATE(sc.created_at)) DESC, sc.id DESC`,
    )
    .all(...params) as any[];
  /* Bốn cột của lớp lấy từ bảng lớp đã nhớ (`lopDayDu`), không nối `classes` hai lần mỗi Case. */
  const lop = rows.length ? lopDayDu() : null;
  for (const r of rows) {
    const ac = lop!.get(r.lop_bai), cc = lop!.get(r.home_class_id);
    const [soPa, coQuyChe, hanTiep] = JSON.parse(r.pa) as [number, number | null, string | null];
    Object.assign(r, {
      eff_branch_id: cc?.branch_id ?? ac?.branch_id ?? null, home_branch_id: cc?.branch_id ?? null, class_code: ac?.code ?? cc?.code ?? null,
      class_is_ft: ac?.is_fast_track ?? cc?.is_fast_track, class_ct: r.goc_programme_code ?? ac?.programme_code ?? cc?.programme_code ?? null,
      intervention_count: soPa, next_due: hanTiep, tu_sos: laCaseSos(!!coQuyChe, r),
    });
  }

  /*
   * PR-TD: nạp trước chi nhánh/lớp của MỌI HV trong một lô, để `can()` dưới đây không hỏi DB từng dòng một.
   * BỎ QUA khi vai đang có phạm vi TOÀN HỆ THỐNG (`scope.all`, ví dụ Quản trị hệ thống): `can()` luôn `true` ngay ở
   * grant `branchId = null` (`grantCovers`), không bao giờ chạm `branchOfClass`/`branchesOfStudent` — nạp trước ở
   * đây chỉ tốn thêm hai câu SQL mà không có gì để lợi (đã tự bắt gặp lúc rà bằng `PR-Qa (17, fix planning) ·
   * classOverview`: nạp trước cho `P.admin` làm số câu tăng dù `can()` chưa từng cần dữ liệu đó).
   */
  /* GIAM-DOC-BC: `can()` duyệt grant theo thứ tự — chỉ khi grant ĐẦU TIÊN có quyền là toàn hệ thống (không phải GV) mới trả ngay; tài khoản kiêm
   * QL chi nhánh + Quản trị có `scope.all` mà grant QL đứng trước → trước đây bỏ nạp trước, `branchesOfStudent` một câu mỗi em (bản chính: 2 × 204 câu / Tổng quan). */
  const dau = p.grants.find((g) => g.permissions.has(PERMISSIONS.ATTEMPT_VIEW));
  if (!(dau && dau.branchId === null && dau.roleKey !== 'teacher')) napTruocPhamVi(rows.map((r) => r.eff_student_id));

  const thay = rows.filter((r) => can(boLopCu(p), PERMISSIONS.ATTEMPT_VIEW, { classId: r.lop_quyen_id, studentId: r.eff_student_id }));   // N48: danh sách Case không gồm em lớp cũ
  const { latestAttemptByCase, planOf, lastResultOf } = phuDsCase(thay.map((r) => r.id as number));
  const all: MappedCase[] = thay
    .map((r) => ({
      id: r.id,
      originKind: r.origin_kind,
      studentId: r.eff_student_id, studentName: r.full_name, studentCode: r.student_code,
      classId: r.eff_class_id, classCode: r.class_code, branchId: r.eff_branch_id,
      /*
       * LỚP EM ĐANG HỌC — khác `classId` là lớp LÚC ĐÁNH GIÁ. Bảng tổng hợp gom theo ô này;
       * hồ sơ và danh sách vẫn hiện lớp lúc đánh giá, vì đó là chỗ người ta đọc lịch sử.
       */
      homeClassId: r.home_class_id ?? r.eff_class_id,
      homeBranchId: r.home_branch_id ?? r.eff_branch_id,
      /* Lớp thường và lớp FT chấm khác nhau, nên bộ lọc loại lớp là bộ lọc ĐẦU TIÊN. */
      classKind: (r.class_is_ft ? 'ft' : 'normal') as 'ft' | 'normal',
      attemptId: r.attempt_id, attemptNo: r.attempt_no, attemptKind: r.attempt_kind ?? null,
      sosLevel: r.sos_level, kck: !!r.kck, urgency: r.urgency,
      summary: r.summary,
      headline: caseHeadline({
        summary: r.summary, originKind: r.origin_kind, sosLevel: r.sos_level, attemptNo: r.attempt_no,
        attemptKind: r.attempt_kind ?? null, tenBai: tenBaiLop(r.lop_bai, r.attempt_kind, r.attempt_no),
      }),
      /*
       * TÊN NGƯỜI DÙNG TỰ ĐẶT LUÔN THẮNG (mục 7.3).
       *
       * Bản trước chỗ này luôn dựng lại tên tự sinh, nên một Case giáo viên đặt tên "Nghe
       * sót số và tên riêng" lên danh sách lại thành "Listening dưới kỳ vọng" — trong khi
       * mở ra xem thì đúng tên đã gõ. Cùng một Case mang hai cái tên ở hai màn là cách
       * chắc chắn để người đọc tưởng đó là hai case.
       */
      title: (r.title ?? '').trim() || caseTitle({
        category: r.category ?? categoryOf(r.topic),
        latestAttemptNo: latestAttemptByCase.get(r.id) ?? r.attempt_no ?? null,
        latestAttemptKind: r.attempt_kind ?? null, tenBai: tenBaiLop(r.lop_bai, r.attempt_kind, r.attempt_no),
        chuongTrinh: r.class_ct ?? null,
      }),
      /** MH2: mã chương trình của lớp Case (tên môn FOU G+V/P, Pre FOU Tổng hợp). */
      chuongTrinh: (r.class_ct ?? null) as string | null,
      category: r.category ?? categoryOf(r.topic),
      categoryLabel: (r.category ?? categoryOf(r.topic)) ? tenMon(r.class_ct, r.category ?? categoryOf(r.topic)) : caseCategoryLabel(null),
      primaryCode: tachMaNhom(r.primary_ref).ma,
      /* CAU-HINH-CASE-SOS: tên nhóm theo phiên bản lúc chọn — cùng tên với màn Case. */
      primaryLabel: tachMaNhom(r.primary_ref).ma ? issueLabel(tachMaNhom(r.primary_ref).ma, tachMaNhom(r.primary_ref).pb, r.class_ct ?? null) : null,
      /** Chủ đề: một trong năm ô L·R·W1·W2·S. */
      topic: r.topic as string | null,
      topicLabel: r.topic ? caseTopicLabel(r.topic, r.class_ct) : null,
      /** Nhánh nhóm nguyên nhân, khi đã có người dạy nhận định. */
      issueBranch: issueBranchOf(tachMaNhom(r.primary_ref).ma),
      status: r.status as string,
      disposition: r.disposition,
      detectedAt: r.detected_at ?? ngayTheoGioVN(r.created_at) ?? '',
      reporterName: r.reporter_name ?? null,
      ownerUserId: r.owner_user_id ?? null,
      ownerName: r.owner_name ?? null,
      /* PHƯƠNG ÁN ĐANG LÀM — tên việc, không phải một con số đếm. */
      currentPlan: (() => {
        const iv = planOf.get(r.id);
        return iv ? tenPaCua(iv) : null;
      })(),
      currentPlanDue: planOf.get(r.id)?.due ?? null,
      /* KẾT QUẢ GẦN NHẤT và bước tiếp theo đã chọn — hai thứ nói "ăn thua đến đâu, rồi sao". */
      lastOutcome: lastResultOf.get(r.id)?.outcome ?? null,
      lastOutcomeOn: lastResultOf.get(r.id)?.on ?? null,
      lastNextStep: lastResultOf.get(r.id)?.nextStep ?? null,
      parallel: !!r.parallel,
      tam: !!r.tam,
      sauThi: !!r.sau_thi,
      previousCaseId: r.previous_case_id ?? null,
      interventionCount: r.intervention_count as number,
      nextDue: r.next_due as string | null,
      dueOverdue: !!r.next_due && r.next_due < today,
      /*
       * BA TRẠNG THÁI LOẠI TRỪ NHAU, cộng lại đúng bằng tổng — khác hẳn bốn hàng đợi ở
       * dưới (bốn câu hỏi, cố tình chồng nhau). Quản lý cần cả hai cách nhìn: hàng đợi để
       * biết làm gì trước, ba trạng thái để biết bức tranh chung đang ở đâu.
       */
      state: (r.status === 'done' ? 'done'
        : isNoPlanCase({ status: r.status, disposition: r.disposition, interventionCount: r.intervention_count as number, tam: !!r.tam }) ? 'no_plan'
        : r.tu_sos && r.status === 'open' ? 'chua_xu_ly'
        : 'working') as CaseState,
    }));

    return all;
  });
}

/*
 * PR-TD: annotation TƯỜNG MINH — tách `caseTrongPhamVi` qua `trongBoNho` (một lời gọi hàm generic riêng) làm mất
 * "mẹo" suy luận kiểu cũ của TypeScript (khi hai `return` object-literal nằm cùng một hàm, TS tự thêm `facets?:
 * undefined` vào nhánh thiếu — nay hai nhánh được suy luận tách rời nên mẹo đó không còn). Không đổi hình dạng JSON
 * trả về, chỉ khai rõ để nơi gọi cũ dùng `.facets!` vẫn qua được typecheck.
 */
export function listCases(p: Principal, f: CaseFilters = {}): {
  rows: MappedCase[];
  scopeEmpty: boolean;
  facets?: ReturnType<typeof facetsOf>;
} {
  p = boVaiBpxl(p);   // BPXL-1 (N57): BPXL không xem Case — danh sách theo các vai khác của tài khoản
  const scope = scopeFor(p, PERMISSIONS.ATTEMPT_VIEW);
  /* N550: GV không còn dạy lớp nào mà còn quyền xem tạm (lớp cũ, bổ trợ) — đi tiếp, `can()` từng Case lọc như GV còn dạy lớp khác. */
  if (scope.none && !p.xemTam?.length && !p.boTro?.length) return { rows: [], scopeEmpty: true };
  return trongBoNho(() => {
    const all = f.anSauThi ? caseTrongPhamVi(p, f).filter((r) => !r.sauThi) : caseTrongPhamVi(p, f);

    /*
     * Hàng đợi lọc TRƯỚC, vì nó là câu hỏi đang đặt ra ("cái nào chưa ai làm?"). Nhóm và kỹ
     * năng là hai chiều đi sâu bên trong câu hỏi đó, nên số đếm ở các chiều ấy phải tính
     * trong phạm vi hàng đợi đang chọn, không phải trên toàn bộ.
     */
    const queued = (list: MappedCase[]) => {
      switch (f.queue) {
        // Chưa ai định hướng: không có hướng xử lý và cũng chưa có tác động nào.
        case 'new':
          return list.filter((r) => r.status !== 'done' && !r.disposition && r.interventionCount === 0);
        case 'active':
          return list.filter((r) => r.status !== 'done' && (!!r.disposition || r.interventionCount > 0));
        // Tới hạn xem lại: CHỈ khi đã hẹn. Theo dõi không hẹn thì không bao giờ quá hạn.
        case 'due':
          return list.filter((r) => r.status !== 'done' && r.dueOverdue);
        case 'review':
          return list.filter((r) => r.status !== 'done' && ((r.sosLevel ?? 0) >= 3 || r.urgency === 'urgent'));
        default:
          return list;
      }
    };

    const base = queued(all);
    let mapped = base;
    /*
     * `skill` là CHỦ ĐỀ (một trong năm ô kỹ năng). 'none' cho chủ đề = vấn đề cũ chưa gắn được kỹ năng —
     * một lựa chọn thật, để các số cộng lại đúng bằng tổng. (Bộ lọc "đầu mục" Học thuật/Ý thức đã bỏ 21/09/2026.)
     */
    if (f.classKind) mapped = mapped.filter((r) => r.classKind === f.classKind);
    if (f.skill === 'none') mapped = mapped.filter((r) => !r.topic);
    else if (f.skill) mapped = mapped.filter((r) => r.topic === f.skill);

    return { rows: mapped, scopeEmpty: false, facets: facetsOf(base, f) };
  });
}

/**
 * ĐẾM CHO TỪNG LỰA CHỌN LỌC, để nhìn thấy con số TRƯỚC KHI bấm.
 *
 * Mỗi chiều được đếm trên tập đã lọc bởi các chiều KHÁC, không phải bởi chính nó — nếu
 * không thì chọn "Listening" xong mọi kỹ năng khác hiện 0, và người dùng mất luôn đường
 * đi tiếp. Đây là cách lọc theo mặt (facet) thông thường, và là điều kiện để dòng
 * "Học viên 18 › Listening 6" nói đúng sự thật.
 */
function facetsOf(all: MappedCase[], f: CaseFilters) {
  /*
   * LOẠI LỚP LÀ BỘ LỌC NGOÀI CÙNG, nên nó thu hẹp MỌI số đếm bên trong. Chọn "Normal" rồi
   * mà chip kỹ năng vẫn đếm cả Case lớp FT thì bấm vào ra danh sách ngắn hơn con số trên
   * chip — đúng kiểu lệch số owner nêu đích danh.
   */
  const base = f.classKind ? all.filter((r) => r.classKind === f.classKind) : all;
  const matchTopic = (r: MappedCase) => (f.skill === 'none' ? !r.topic : r.topic === f.skill);
  const both = f.skill ? base.filter(matchTopic) : base;

  const tally = (list: MappedCase[], key: (r: MappedCase) => string | null) => {
    const m: Record<string, number> = {};
    for (const r of list) { const k = key(r); if (k) m[k] = (m[k] ?? 0) + 1; }
    return m;
  };

  return {
    /** Chủ đề: đếm trên tập chưa lọc theo chủ đề. */
    skill: tally(base, (r) => r.topic),
    /*
     * NGUYÊN NHÂN đã được người dạy nhận định. Trước đây đếm theo NHÁNH phân loại, nhưng
     * nhánh nay trùng với chính chủ đề (Listening → Listening), nên dòng đó chỉ lặp lại
     * hàng chip ở trên. Đếm theo mã nguyên nhân mới nói thêm được điều gì.
     */
    issueBranch: tally(both, (r) => r.primaryCode),
    branch: tally(all, (r) => (r.branchId ? String(r.branchId) : null)),
    /** Số Case theo loại lớp — để chip Normal/FT có con số trước khi bấm. */
    classKind: tally(all, (r) => r.classKind),
    /** Ba trạng thái loại trừ nhau, cộng lại đúng bằng tổng. */
    state: tally(both, (r) => r.state),
    /*
     * Vấn đề cũ CHƯA GẮN ĐƯỢC KỸ NĂNG đếm riêng, để các số cộng lại đúng bằng tổng. Bước
     * nâng cấp cố ý không đoán bừa kỹ năng cho những Case trượt từ hai kỹ năng trở lên.
     */
    skillNone: base.filter((r) => !r.topic).length,
    total: both.length,
  };
}



/** Đợt 28b: câu đọc của `skillSupportBoard` — hồ sơ HV khai chung lượt mạng (`docBangKyNang`), bảng gọi đúng các hàm này. */
function cauBangKyNang(studentId: number, cycle: { id: number } | null | undefined, lopDangHoc: number | null | undefined, xemCase: boolean) {
  const conn = db();
  const docDiem = () => conn
    .prepare(
      `SELECT a.attempt_no, a.id AS attempt_id, a.kind, ${tuanKnSql('a.id', 'sc.skill', 'rp.code', 'code')} AS period_code, a.target_at_attempt, a.kck_at_attempt, a.class_id, a.created_at,
              COALESCE(a.route_at_attempt, (SELECT cy.route FROM learning_cycles cy WHERE cy.id = a.cycle_id)) AS route, (SELECT cy.khong_cam_ket FROM learning_cycles cy WHERE cy.id = a.cycle_id) AS cy_kck,
              sc.skill, sc.band, sc.raw_score, sc.raw_total
         FROM assessment_attempts a
         JOIN assessment_scores sc ON sc.attempt_id = a.id
         LEFT JOIN report_periods rp ON rp.id = a.planned_period_id
        WHERE a.student_id = ? AND COALESCE(a.cycle_id, 0) = ?
          AND a.status != 'cancelled' AND ${BO_MT_THEM_SQL('a')}
          AND (sc.band IS NOT NULL OR (sc.raw_score IS NOT NULL AND sc.raw_total IS NOT NULL))
        ORDER BY a.attempt_no`,
    )
    .all(studentId, cycle?.id ?? 0) as any[];
  const docCaseBang = () => !xemCase ? [] as any[] : conn
    .prepare(
      `SELECT *, (COALESCE(cycle_id, 0) != ?) AS carried_over, (SELECT cy.started_at FROM learning_cycles cy WHERE cy.id = sos_cases.cycle_id) AS lo_trinh_bat_dau,
              goc_programme_code AS ct_attempt,
              (SELECT cl.code FROM classes cl WHERE cl.id = sos_cases.goc_class_id) AS lop_attempt,
              (SELECT a.class_id FROM assessment_attempts a WHERE a.id = sos_cases.attempt_id) AS attempt_class_id,
              (${LUOT_CASE_SQL}) AS luot_json,
              ${TEN_CHU_SQL('sos_cases.owner_user_id')} AS owner_name,
              ${CASE_SAU_THI_SQL('sos_cases', 'sos_cases.student_id')} AS sau_thi, ${HET_PA_SQL('sos_cases')} AS het_pa FROM sos_cases
        WHERE student_id = ?
          AND (COALESCE(cycle_id, 0) = ? OR status != 'done')
        ORDER BY carried_over, (status = 'done'), parallel, id DESC`,
    )
    .all(cycle?.id ?? 0, studentId, cycle?.id ?? 0) as any[];
  const theoCase = (caseRows: any[]) => {
    const idCase = caseRows.map((c) => c.id as number);
    const caseTheoId = new Map(caseRows.map((c) => [c.id as number, c]));
    const lopCase = (c: any) => (lopDangHoc ?? c.attempt_class_id ?? null) as number | null;
    const docXinYKien = () => {
      const ra = new Map<number, any>();
      const idPa: number[] = [];
      theoLo(idCase, (lo, ph) => {
        for (const r of conn.prepare(`SELECT y.doi_tuong_id AS id FROM yeu_cau_duyet y JOIN case_interventions iv ON iv.id = y.doi_tuong_id
           WHERE y.doi_tuong_loai = 'intervention' AND y.loai = 'xin_y_kien' AND iv.case_id IN (${ph})`).all(...lo) as any[]) idPa.push(r.id);
      });
      for (const y of theCuaDoiTuong('intervention', [...new Set(idPa)])) {
        if (y.loai === 'xin_y_kien' && y.trangThai !== 'tu_dong' && !ra.has(y.doiTuongId)) ra.set(y.doiTuongId, y);
      }
      return ra;
    };
    const docTenGiua = () => napTenGiua(caseRows.filter((c) => c.origin_kind === 'mock'));
    const docPaChinh = () => docNhoTheoId('case-pa-chinh:', idCase, `SELECT iv.*, u.full_name AS performer_name_user FROM case_interventions iv
               LEFT JOIN users u ON u.id = iv.performer_user_id
              WHERE iv.case_id IN (${DS_JSON}) ORDER BY iv.id DESC`);
    const docGiu = () => {
      const pa = docPaChinh(), paBang = idCase.flatMap((id) => pa.get(id) ?? []);
      return nguoiGiuKetQua(paBang.map((iv) => {
      const c = caseTheoId.get(iv.case_id);
      return { id: iv.id, topic: c.topic ?? null, nhomBoTro: iv.nhom_bo_tro ?? null, classId: lopCase(c), ownerUserId: c.owner_user_id ?? null, nguoiDay: nguoiDayPa(iv), pa: iv, studentId: c.student_id ?? null };
    }), demoToday());
    };
    const docLanCham = () => docNhoTheoId('case-lan-cham:', idCase, `SELECT case_id, MAX(d) AS d FROM (
              SELECT case_id, MAX(observed_on) d FROM case_followups WHERE case_id IN (SELECT value FROM json_each(?1)) GROUP BY case_id
              UNION ALL SELECT case_id, MAX(COALESCE(completed_date, started_date, planned_date)) FROM case_interventions WHERE case_id IN (SELECT value FROM json_each(?1)) GROUP BY case_id
              UNION ALL SELECT case_id, MAX(occurred_on) FROM case_milestones WHERE case_id IN (SELECT value FROM json_each(?1)) GROUP BY case_id)
            GROUP BY case_id`);
    const docSoLuot = () => docNhoTheoId('case-so-luot:', idCase, `SELECT case_id, COUNT(DISTINCT attempt_id) n FROM case_milestones
              WHERE case_id IN (${DS_JSON}) AND attempt_id IS NOT NULL GROUP BY case_id`);
    const napThe = (() => {
      /* Chỉ Case thật sự hỏi: tên — Case không có tên riêng hoặc Case từ điểm (`caseTitleOf` trả tên riêng khỏi đọc); chặn Hoàn thành — Case chưa xong. */
      const chiCase: Partial<Record<keyof typeof NAP_CASE, number[]>> = {
        ten: caseRows.filter((c) => !((c.title ?? '').trim() && c.origin_kind !== 'mock')).map((c) => c.id as number),
        paChan: caseRows.filter((c) => c.status !== 'done').map((c) => c.id as number),
      };
      return [...Object.entries(NAP_CASE).map(([k, [tienTo, sql]]) => () => docNhoTheoId(tienTo, chiCase[k as keyof typeof NAP_CASE] ?? idCase, sql)), () => docNhoTheoId(NAP_DIEU_CHINH[0], idCase, NAP_DIEU_CHINH[1])];
    })();
    /* Người giữ việc Kết quả hỏi nối tiếp: ba câu sau câu PA không chờ nhau. */
    const coPa = (chu: boolean) => { const pa = docPaChinh(); return idCase.some((id) => pa.get(id)?.length && (!chu || caseTheoId.get(id).owner_user_id != null)); };
    const tat: (() => unknown)[] = [() => demBangChungCase(idCase), () => boTroCuaCase(idCase), docXinYKien, docTenGiua, () => tenNguoiGiu(docGiu()), () => { if (coPa(true)) chuNghi(); }, () => { if (coPa(false)) caseDangGiu(); },
      docLanCham, docSoLuot, ...napThe, () => sosCaseStateMany(idCase)];
    return { idCase, lopCase, docXinYKien, docTenGiua, docPaChinh, docGiu, docLanCham, docSoLuot, napThe, tat };
  };
  return { docDiem, docCaseBang, theoCase };
}
const tenNguoiGiu = (giuId: ReadonlyMap<number, number | null>): Map<number, string> => {
  const out = new Map<number, string>();
  theoLo([...new Set([...giuId.values()].filter((x): x is number => x != null))], (lo, ph) => {
    for (const u of db().prepare(`SELECT id, full_name FROM users WHERE id IN (${ph})`).all(...lo) as any[]) out.set(u.id, u.full_name);
  });
  return out;
};
/** Đợt 28b (`docTruoc`): câu của bảng kỹ năng, cho nơi gọi đã đọc lộ trình và lớp đang học. */
export function docBangKyNang(p: Principal, studentId: number, cycleId?: number | null): (() => unknown)[] {
  const lop = activeClassOf(studentId), cycle = cycleId ? cyclesOf(studentId).find((c) => c.id === cycleId) : currentCycle(studentId);
  const xem = () => can(boVaiBpxl(p), PERMISSIONS.ATTEMPT_VIEW, { classId: lop, studentId });
  const cau = cauBangKyNang(studentId, cycle, lop, true), so = cau.theoCase([]).tat.length;
  return [cau.docDiem, ...Array.from({ length: so }, (_, i) => () => { const ds = xem() ? cau.docCaseBang() : []; if (ds.length) cau.theoCase(ds).tat[i](); })];
}
/**
 * BẢNG THEO DÕI HỖ TRỢ THEO KỸ NĂNG — mục 7.11, trái tim của hồ sơ học viên.
 *
 * Sáu dòng, không bao giờ nhiều hơn: L · R · W1 · W2 · S · Ý thức/Khác. Mỗi dòng trả lời ba
 * câu trong một cái liếc mắt:
 *
 *   1. Em đang ở đâu ở môn này?      → band MT gần nhất, so với kỳ vọng, và so với lần trước
 *   2. Có Case không, đang thế nào?  → trạng thái, đã kéo qua mấy lượt MT
 *   3. Đã áp dụng phương án nào?     → phương án mới nhất và kết quả của nó
 *
 * Hạng mục KHÔNG có Case vẫn hiện một dòng. Đó là điểm khác với danh sách case: người dạy
 * cần thấy cả những môn đang ổn, nếu không thì "không thấy Reading" có hai nghĩa — ổn, hoặc
 * chưa ai nhập điểm — và hai nghĩa ấy dẫn tới hai việc khác hẳn nhau.
 */
export function skillSupportBoard(p: Principal, studentId: number, cycleId?: number | null) {
  const conn = db();
  const student = dongHocVien(studentId);
  if (!student) throw notFound('Không tìm thấy học viên');
  /* PR-Dọn (9c): lớp đang học qua `activeClassOf` (nhớ trong request) — cùng câu, không đọc lại. */
  const lopDangHoc = activeClassOf(studentId);
  require_(p, PERMISSIONS.ATTEMPT_VIEW, { classId: lopDangHoc, studentId },
    'Bạn không có quyền xem học viên này.');
  /* RA-2511 (N57 / N63 ⑤): BPXL xem điểm kỹ năng trên bảng nhưng KHÔNG xem Case / PA — như `kiemXemCase`. */
  const xemCase = can(boVaiBpxl(p), PERMISSIONS.ATTEMPT_VIEW, { classId: lopDangHoc, studentId });

  /*
   * ĐƯỢC SỬA HAY KHÔNG — trả về sẵn cùng bảng kỹ năng.
   *
   * Hồ sơ học viên nay ghi kết quả NGAY TRONG THẺ CASE, nên nó phải biết trước có được ghi
   * hay không: người chỉ có quyền xem thì không thấy nút, thay vì bấm vào rồi nhận một câu
   * từ chối.
   *
   * (AUTH-01) KHÔNG còn một cờ chung cho cả bảng — Case Học thuật siết đúng kỹ năng, nên
   * GV Listening được sửa Case Listening mà KHÔNG được sửa Case Reading trên CÙNG một bảng.
   * Tính riêng cho từng Case ở chỗ dựng thẻ Case bên dưới (`sosEditCtx(c)`), không phải một
   * lần hỏi chung ở đây.
   */

  const cycle = cycleId ? cyclesOf(studentId).find((c) => c.id === cycleId) : currentCycle(studentId);   // PR-Dọn (9d): cùng danh sách đã nhớ

  /*
   * ĐIỂM HAI LƯỢT GẦN NHẤT của từng ô nhập điểm, để nói được "tăng hay giảm".
   * Chỉ lấy lượt đã có điểm và chưa bị huỷ — lượt mới xếp tuần chưa nói gì về em.
   */
  const ratio = isRatioCycle(cycle);
  /*
   * ĐIỂM CỦA TỪNG Ô NHẬP — và LỚP NORMAL KHÔNG DÙNG CỘT `band`.
   *
   * Fast Track chấm band IELTS nên đọc `band`. Lớp thường chấm ĐIỂM ĐẠT trên TỔNG của chính
   * đề đó (21/40), nên `band` của nó luôn trống. Bản trước chỉ đọc `band`, nên hồ sơ một em
   * lớp Foundation có cột "Kết quả gần nhất" trống trơn trong khi bảng điểm ngay bên dưới
   * bày đủ bốn môn — đúng kiểu số liệu đá nhau mà cả mục 4.2 sinh ra để dẹp.
   */
  const { docDiem, docCaseBang, theoCase } = cauBangKyNang(studentId, cycle, lopDangHoc, xemCase);
  docTruoc([docDiem, docCaseBang]);   // Đợt 20 Việc 3 (N387)
  const scoreRows = docDiem();

  type Point = {
    attemptNo: number; attemptId: number; band: number; week: string | null; expectation: number | null;
    /* Lớp thường: điểm đạt/tổng của chính đề đó. Fast Track để trống. */
    score: number | null; total: number | null; passed: boolean | null;
    /** 'mock' | 'progress' | 'final' — lớp thường KHÔNG được gọi bài của mình là "MT" (PR-Form, SkillBoard). */
    attemptKind: string | null;
  };
  const byCategory = new Map<string, Point[]>();
  for (const r of scoreRows) {
    const cat = categoryOf(r.skill);
    if (!cat) continue;
    if (ratio && (r.raw_score === null || r.raw_total === null)) continue;
    if (!ratio && r.band === null) continue;
    const rr = ratio ? ratioResult(r.raw_score, r.raw_total, nguongDatLop(r.class_id, cycle?.programme_code)) : null;
    const list = byCategory.get(cat) ?? [];
    list.push({
      attemptNo: r.attempt_no, attemptId: r.attempt_id,
      band: ratio ? r.raw_score : r.band,
      score: ratio ? r.raw_score : null,
      total: ratio ? r.raw_total : null,
      passed: rr && rr.outcome !== 'chi-diem' ? rr.outcome === 'pass' : null,
      week: r.period_code ?? null,
      /* PR-MT0: MT0 không có kỳ vọng (T5) — chỉ chip SOS hiển thị. */
      expectation: !ratio && r.kind !== 'mt0' && r.target_at_attempt !== null && r.target_at_attempt !== undefined
        ? expectationFor(r.target_at_attempt, r.attempt_no, r.route, r.created_at) : null,
      attemptKind: r.kind ?? null,
    });
    byCategory.set(cat, list);
  }

  /*
   * CASE CỦA LỘ TRÌNH KHÁC VẪN CÒN MỞ THÌ PHẢI HIỆN — dán nhãn rõ, không giấu.
   *
   * Một em học xong LT1 rồi sang LT2 mà Case Listening của LT1 chưa chốt thì đó vẫn là việc
   * đang treo của một đứa trẻ có thật. Lọc bỏ nó đi thì bảng sáu dòng nói "không có Case"
   * trong khi thẻ tên phía trên vẫn hiện SOS 2 — đúng kiểu số liệu đá nhau owner đã nêu.
   *
   * Xếp sau Case của lộ trình đang chọn, nên nó chỉ được chọn làm đại diện khi lộ trình này
   * chưa có Case nào ở hạng mục đó.
   */
  const caseRows = docCaseBang();
  const { idCase, lopCase, docXinYKien, docTenGiua, docPaChinh, docGiu, docLanCham, docSoLuot, napThe } = theoCase(caseRows);
  /* Đợt 20 Việc 3 (N387): mọi phần theo id Case của bảng đi chung lượt mạng. */
  if (idCase.length) docTruoc(theoCase(caseRows).tat);
  /* AN-8: số bằng chứng của MỌI Case trên bảng — một câu hỏi, không phải một câu cho mỗi thẻ. */
  const soBangChung = demBangChungCase(idCase);
  const boTroMap = boTroCuaCase(idCase);   // PR-LT2a: theo TẬP, không hỏi từng Case
  /* PR-UXF-b (O1): thẻ Xin ý kiến của MỌI PA trên bảng — một câu tìm PA có thẻ, rồi MỘT lần `theCuaDoiTuong` (rỗng thì không câu nào). Cùng luật chọn với Ngăn Case. */
  const xinYKienCua = docXinYKien();

  /* PR-PA (§8): người giữ việc Kết quả của MỌI PA trên bảng — cùng `nguoiGiuKetQua` với Công việc / chỉ số / quyền ghi. Lớp như `loadCase`
     (lớp hiện tại trước, lớp của lượt sau). Một câu PA + `nguoiGiuKetQua` theo lô + một câu tên — không câu mỗi thẻ. */
  /* GIAM-COMPUTE: mọi PA của mọi Case trên bảng — MỘT câu dùng cho người giữ việc ở đây và PA của Case đại diện mỗi hàng (`dongKyNang`). */
  docTenGiua();   // TURSO-LOG-1311: `tenSos` của thẻ — một câu cho cả bảng (trước 2 câu mỗi Case)
  const paChinh = docPaChinh();
  const giuId = docGiu(), tenGiu = tenNguoiGiu(giuId);
  const giuKq = new Map([...giuId].map(([iv, id]) => [iv, { id, ten: id == null ? null : tenGiu.get(id) ?? null }]));

  /*
   * BỘ HẠNG MỤC THEO ĐÚNG CHƯƠNG TRÌNH EM ĐANG HỌC.
   *
   * Em lớp Foundation không có Writing Task 1 và Task 2, nên bày hai dòng đó trên hồ sơ em
   * là bày hai dòng vĩnh viễn trống. Em lớp Fast Track thì ngược lại: một dòng "W" gộp mất
   * mất phân biệt giữa hai bài do hai giáo viên khác nhau chấm.
   */
  /*
   * THỨ TỰ CASE TRONG MỘT KỸ NĂNG (mục 4.3): đang mở trước, rồi tới cập nhật NGHIỆP VỤ mới
   * nhất, rồi ngày tạo.
   *
   * "Cập nhật nghiệp vụ" là một lần ai đó làm gì với Case — ghi kết quả, thêm phương án,
   * đổi kết luận. KHÔNG dùng `updated_at` chung: một lần chạy nền chạm vào bản ghi sẽ đẩy
   * Case đó lên đầu như thể vừa có người xử lý, và thứ tự trên màn hình thành vô nghĩa.
   */
  /* GIAM-COMPUTE: một câu cho mọi Case trên bảng (trước: một câu mỗi Case). Case không có dòng nào → null như cũ. */
  const lanCham = docLanCham();
  const lastTouch = (caseId: number): string | null => lanCham.get(caseId)?.[0]?.d ?? null;
  /* Số lượt MT của Case đại diện mỗi hàng — một câu cho mọi Case (trước: một câu mỗi hàng có Case; PA của nó: `paChinh` ở trên). */
  const soLuotMt = docSoLuot();
  /* Phần thẻ Case (`caseCardOf`, `closeBlockers`, `caseTitleOf`) của mọi Case: nạp trước một câu mỗi loại; hàm một Case sau đó đọc nhớ (0 câu).
     Chỉ khi bộ nhớ request mở (GET) — không thì hàm một Case tự đọc như cũ, nạp trước là thừa. */
  if (coNho()) {
    for (const nap of napThe) nap();
    /* N201: lộ trình của Case cho `chanHoanThanhCua` (PA quy chế "tới kỳ thi") — lấy từ dòng Case vừa đọc, không câu riêng mỗi Case. */
    for (const c of caseRows) if (c.status !== 'done') datNho(CASE_CYCLE[0] + c.id, [{ case_id: c.id, cycle_id: c.cycle_id }]);
  }
  const sosCua = sosCaseStateMany(idCase);

  /* MH2 + PF6: bảng kỹ năng theo chương trình lộ trình — FOU G+V/P, Pre FOU một hàng "Tổng hợp". */
  const ctBang: string | null = cycle ? cycle.programme_code ?? programmeCodeOfCycle(cycle.id) : null;
  /*
   * PR-S5F-a: Case có hạng mục NGOÀI ô chuẩn của chương trình đang học (vd. Case "Cuối khoá Pre FOU · Tổng hợp không đạt" đi theo em lên FOU) vẫn
   * phải có dòng — không thì bảng và thẻ tóm tắt nói "không có Case" trong khi Case còn mở. Dòng thêm xếp sau các ô chuẩn.
   */
  const oChuan: readonly string[] = caseCategoriesFor(isRatioCycle(cycle) ? 'ratio' : 'ielts_band', ctBang, programmeByCode(ctBang)?.skills);
  /*
   * PR-UXF-b (R5-5): Case ĐANG MỞ mà lớp GỐC lúc mở nó (`ct_attempt` = `sos_cases.goc_programme_code`, PR-DEPLOY 0b-3 — không còn đọc theo lượt: lượt đổi theo thời gian, Case tay không có lượt) có TÊN MÔN khác chương trình đang xem (FOU "G+V" / "P" → BE "Writing" / "Speaking") không nằm ở hàng cùng khoá
   * dữ liệu — hàng Writing của BE đọc thành "em yếu Writing" (khi chuyển lớp, Case bàn giao sang lộ trình mới nên không dựa vào `carried_over`). Chúng thành nhóm "Case bàn giao" cuối
   * bảng, tên môn theo chương trình của LỚP đó. Tên giống nhau (L, R) giữ hàng. Chương trình / mã lớp đọc cùng câu SQL nạp Case (không thêm câu).
   */
  const tuLopTruoc = new Map<number, { ct: string | null; lop: string }>();
  for (const c of caseRows) {
    const cat = (c.category ?? categoryOf(c.topic)) as string | null;
    if (c.status !== 'done' && cat && ctBang && c.ct_attempt && tenMonNgan(c.ct_attempt, cat) !== tenMonNgan(ctBang, cat)) tuLopTruoc.set(c.id, { ct: c.ct_attempt, lop: c.lop_attempt });
  }
  const oNgoai = [...new Set(caseRows.filter((c) => !tuLopTruoc.has(c.id) && (c.status !== 'done' || !c.carried_over)).map((c) => (c.category ?? categoryOf(c.topic)) as string | null)
    .filter((k): k is string => !!k && !oChuan.includes(k)))];
  const dongKyNang = (category: string, thuCu?: { ct: string | null; lop: string; cases: any[] }) => {
    /* Hàng "Case bàn giao": không mượn điểm của lộ trình đang xem. */
    const points = thuCu ? [] : byCategory.get(category) ?? [];
    const latest = points[points.length - 1] ?? null;
    const prev = points.length > 1 ? points[points.length - 2] : null;

    /*
     * Case ĐẠI DIỆN cho hạng mục: ưu tiên cái đang mở, mới nhất. Không có cái nào đang mở
     * thì lấy cái đã đóng gần nhất — "đã từng có vấn đề và đã xử lý xong" là một câu trả
     * lời khác hẳn "chưa từng có vấn đề", và người dạy cần phân biệt hai câu đó.
     */
    const mine = thuCu ? thuCu.cases : caseRows.filter((c) => !tuLopTruoc.has(c.id) && (c.category ?? categoryOf(c.topic)) === category);
    const primary = mine.find((c) => c.status !== 'done') ?? mine[0] ?? null;

    let interventions: any[] = [];
    let milestoneCount = 0;
    if (primary) {
      interventions = paChinh.get(primary.id) ?? [];
      milestoneCount = soLuotMt.get(primary.id)?.[0]?.n ?? 0;
    }
    const openIv = interventions.filter((i) => i.status === 'planned' || i.status === 'started');

    /*
     * TRẠNG THÁI HIỂN THỊ — bốn mức, và mỗi mức dẫn tới một việc khác nhau:
     *   none      chưa từng có Case ở hạng mục này
     *   no_plan   có Case mà CHƯA AI đề ra phương án   → cần người quyết
     *   working   đang xử lý                            → chờ kết quả
     *   done      đã chốt kết thúc                      → để tra lại
     */
    const state = !primary ? 'none'
      : primary.status === 'done' ? 'done'
      : (!primary.disposition && interventions.length === 0) ? 'no_plan'
      : primary.status === 'open' && interventions.some((i) => i.preset) ? 'chua_xu_ly'
      : 'working';

    const overdueAction = openIv.find((i) => i.action_due && i.action_due < demoToday()
      && (i.approval_state ?? '') !== 'pending') ?? null;

    return {
      category,
      label: tenMon(thuCu ? thuCu.ct : ctBang, category),
      short: tenMonNgan(thuCu ? thuCu.ct : ctBang, category),
      chuongTrinh: thuCu ? thuCu.ct : ctBang,
      /** PR-UXF-b (R5-5): mã lớp cũ của nhóm "Case bàn giao" (dòng phụ "từ MB FOU 12"); null = hàng chuẩn. */
      tuLopTruoc: thuCu ? thuCu.lop : null,
      /* Band MT gần nhất — chưa có điểm thì để trống chứ không ghi 0. */
      band: latest?.band ?? null,
      bandAttemptNo: latest?.attemptNo ?? null,
      /** PR-VAI-b (G5): id lượt của `bandAttemptNo` — "MT1" ở bảng kỹ năng mở hồ sơ Mock của đúng lượt, cuộn tới kỹ năng. */
      bandAttemptId: latest?.attemptId ?? null,
      bandWeek: latest?.week ?? null,
      expectation: latest?.expectation ?? null,
      /*
       * HAI SỐ, HAI CÂU HỎI KHÁC NHAU — chốt 17/09, PR18 làm sai nên phải sửa lại.
       *
       * `gap`   còn thiếu bao nhiêu để đạt kỳ vọng CỦA CHÍNH ĐỢT ĐÓ. Đây là số hiện mặc định.
       * `trend` tăng giảm so với lượt trước. Vẫn giữ, nhưng hiện bằng CHỮ trung tính — mũi
       *         tên xanh cạnh một điểm còn dưới kỳ vọng là khen sớm.
       */
      gap: latest && latest.expectation !== null
        ? Math.round((latest.band - latest.expectation) * 10) / 10 : null,
      trend: latest && prev ? Math.round((latest.band - prev.band) * 10) / 10 : null,
      trendFrom: prev ? prev.attemptNo : null,
      /*
       * ĐƯỜNG ĐI qua các lượt, tối đa bốn mốc gần nhất.
       *
       * Owner xin thêm thông tin vào thanh thu gọn, và đây là thứ đáng thêm nhất: một con số
       * 5.0 đứng một mình không phân biệt được em đang lên hay đang tụt, mà đó lại là câu
       * quyết định có cần làm gì không. Cắt còn bốn mốc để dòng không bao giờ dài quá tầm mắt.
       */
      points: points.slice(-4).map((pt) => ({
        attemptNo: pt.attemptNo, band: pt.band, expectation: pt.expectation,
        score: pt.score, total: pt.total, passed: pt.passed, attemptKind: pt.attemptKind,
      })),
      /* Lớp thường: điểm đạt/tổng của đề gần nhất, để giao diện ghi "21/40" chứ không ghi band. */
      score: latest?.score ?? null,
      total: latest?.total ?? null,
      ratio,
      kck: !!cycle?.khong_cam_ket,
      /*
       * DƯỚI KỲ VỌNG — hai chương trình, hai cách hỏi. Fast Track so band với kỳ vọng của
       * chính lượt đó; lớp thường so tỷ lệ đạt với ngưỡng của chương trình.
       */
      missed: ratio
        ? (latest ? latest.passed === false : null)
        : (latest?.expectation !== null && latest?.expectation !== undefined && latest
          ? latest.band < latest.expectation : null),
      state,
      caseId: primary?.id ?? null,
      caseTitle: primary ? caseTitleOf(primary) : null,
      /** Case này thuộc lộ trình KHÁC lộ trình đang xem — giao diện phải nói rõ. */
      carriedOver: !!primary?.carried_over,
      caseStatus: primary?.status ?? null,
      sosLevel: primary?.sos_level ?? null,
      /** Case đã kéo qua mấy lượt MT — đây là thứ nói "phương án cũ chưa đạt kết quả". */
      attemptsSpanned: milestoneCount,
      parallelCount: mine.filter((c) => c.status !== 'done').length,
      followUntil: primary?.follow_until ?? null,
      followOverdue: !!primary && primary.status !== 'done' && !!primary.follow_until
        && primary.follow_until < demoToday(),
      outcome: primary?.outcome ?? null,
      outcomeLabel: primary?.outcome ? CASE_OUTCOME_LABEL[primary.outcome as CaseOutcome] ?? null : null,
      openActions: openIv.length,
      overdueActionDue: overdueAction?.action_due ?? null,
      /** Hạn ghi kết quả tuần gần nhất của PA đang chạy (bỏ PA chờ duyệt) — ô "Việc cần làm tiếp" dùng (K3-02). */
      nextActionDue: openIv.filter((i) => i.action_due && (i.approval_state ?? '') !== 'pending')
        .map((i) => i.action_due as string).sort()[0] ?? null,
      pendingApproval: interventions.some((i) => i.approval_state === 'pending'),

      /*
       * ĐỦ CÁC CASE CỦA KỸ NĂNG NÀY (mục 4.2) — không chỉ một Case đại diện.
       *
       * Em có hai Case Reading song song thì cái thứ hai phải có đường vào. Trước đây bảng
       * này chỉ trỏ được vào một Case, nên Case còn lại chỉ tồn tại ở một khối khác bên
       * dưới — và khối ấy chính là danh sách lặp mà mục 4.2 bảo bỏ đi.
       *
       * Đang mở trước; trong nhóm mở xếp theo lần cập nhật nghiệp vụ mới nhất rồi ngày tạo.
       */
      cases: mine
        .map((c) => ({
          id: c.id as number,
          title: caseTitleOf(c),
          status: c.status as string,
          urgency: c.urgency ?? null,
          sosLevel: c.sos_level ?? null,
          carriedOver: !!c.carried_over,
          /* N46: Case của lộ trình đã có KQ thi thật — thanh việc hồ sơ HV bỏ việc của nó (cùng `CASE_SAU_THI_SQL` với Công việc). Chỉ gửi khi đúng. */
          ...(c.sau_thi ? { sauThi: true } : {}),
          parallel: !!c.parallel,
          openedOn: c.detected_at ?? null,
          touchedOn: lastTouch(c.id) ?? c.detected_at ?? null,
          /*
           * `c` ở đây đến từ `SELECT * FROM sos_cases` thẳng (không JOIN ra `class_id` như
           * `loadCase()`) — dùng `classId`/`studentId` đã có sẵn trong phạm vi hàm này, chỉ
           * lấy riêng `skill` theo đúng Case (`sosEditCtx` không dùng được thẳng ở đây vì
           * khác tên trường `class_id`/`eff_student_id`).
           */
          canEdit: suaDuocCase(p, { id: c.id, class_id: lopDangHoc, eff_student_id: studentId, eff_cycle_id: c.cycle_id, topic: c.topic, owner_user_id: c.owner_user_id }),   // Rà chặn ②: + người phụ trách
          /* nút "Xác nhận Case" — cùng luật `coTheXacNhanCase` (PR-64 a8: chỉ người sửa được Case, GVCN không), không thêm câu SQL mỗi Case. */
          coTheXacNhanCase: suaDuocCase(p, { id: c.id, class_id: lopDangHoc, eff_student_id: studentId, eff_cycle_id: c.cycle_id, topic: c.topic, owner_user_id: c.owner_user_id }),
          /*
           * HOÀN THÀNH CASE NGAY TRÊN THẺ (PR-D). Khối `CasePanel` nhúng bên dưới thẻ đã bị
           * gỡ, nên thẻ tự nói: người xem có chốt được không, và còn gì đang chặn. Lấy đúng
           * hai hàm mà nút "Chốt Case" ở trang riêng vẫn hỏi — không phép tính thứ hai.
           */
          canClose: !c.tam && canCloseCase(p, { class_id: lopDangHoc, student_id: studentId, topic: c.topic, owner_user_id: c.owner_user_id }),
          closeBlockers: c.status === 'done' ? [] : closeBlockers(c.id),
          /* Đủ thứ để vẽ MỘT THẺ CASE mà không phải gọi thêm một đường nữa (mục 1 · 2). */
          ...caseCardOf(p, c.id, { ...c, class_id: lopCase(c), eff_student_id: studentId, eff_cycle_id: c.cycle_id }, soBangChung, boTroMap.get(c.id) ?? null, xinYKienCua, giuKq, sosCua),
        }))
        .sort((a, b) => {
          const open = (x: typeof a) => (x.status === 'done' ? 1 : 0);
          if (open(a) !== open(b)) return open(a) - open(b);
          const t = (b.touchedOn ?? '').localeCompare(a.touchedOn ?? '');
          if (t !== 0) return t;
          return b.id - a.id;
        }),
    };
  };
  const nhomTruoc = new Map<string, { ct: string | null; lop: string; cases: any[] }>();
  for (const c of caseRows) {
    const t = tuLopTruoc.get(c.id); if (!t) continue;
    const k = `${c.category ?? categoryOf(c.topic)}|${t.ct}|${t.lop}`;
    (nhomTruoc.get(k) ?? nhomTruoc.set(k, { ...t, cases: [] }).get(k)!).cases.push(c);
  }
  const rows = [
    ...[...oChuan, ...oNgoai].map((category) => dongKyNang(category)),
    ...[...nhomTruoc].map(([k, g]) => dongKyNang(k.split('|')[0], g)),
  ];

  return { studentId, cycleId: cycle?.id ?? null, chuongTrinh: ctBang, rows, tamDungTu: tamDungTuCua(student), ...(xemCase ? {} : { khongXemCase: true as const }) };   // K6-07: BPXL — web nói rõ, không "Không có Case."
}

/**
 * SỐ BẰNG CHỨNG CỦA NHIỀU CASE MỘT LƯỢT (AN-8, PR-AN). Trước đây mỗi thẻ Case một câu `COUNT(*)` — một em năm Case là năm lượt
 * mạng Turso chỉ để in "Bằng chứng (n)". Case không có dòng nào → không có trong bản đếm (đọc bằng `?? 0`).
 */
export function demBangChungCase(caseIds: number[]): Map<number, number> {
  const ra = new Map<number, number>();
  if (!caseIds.length) return ra;
  const rows = db()
    .prepare(
      `SELECT owner_id AS id, COUNT(*) AS n FROM attachments
        WHERE owner_type = 'sos_case' AND owner_id IN (SELECT value FROM json_each(?))
        GROUP BY owner_id`,
    )
    .all(JSON.stringify(caseIds)) as any[];
  for (const r of rows) ra.set(Number(r.id), Number(r.n));
  return ra;
}

/**
 * MỘT THẺ CASE, ĐỦ ĐỂ ĐỌC MÀ KHÔNG PHẢI MỞ THÊM GÌ.
 *
 * Hồ sơ học viên bày Case thành các khối gọn: phân loại, câu mô tả, rồi MỖI PHƯƠNG ÁN MỘT
 * KHỐI NHỎ có tên, người làm, kết quả gần nhất kèm ngày, hạn cập nhật và ngày dự kiến xong.
 *
 * Gộp sẵn ở máy chủ vì giao diện cần cả mấy thứ này CÙNG LÚC cho từng Case, và một em có thể
 * có năm case: để giao diện tự gọi từng Case một là năm lần gọi cho một lần mở trang.
 *
 * (Trước 21/09/2026 thẻ này còn trả "báo cáo nguồn" của Case Ý thức; Ý thức nay là vi phạm và biện pháp xử lý ở một bảng riêng.)
 */
/** VIEW-CASE-LUOT: lượt mà Case đang gắn (`sos_cases.attempt_id`) — id, loại, lớp (web dựng đường bằng `duongDotTest`), nhãn "MT2" / "Progress Test", tuần thi của kỹ năng Case (N383). */
const LUOT_CASE_SQL = `SELECT json_object('id', a.id, 'kind', a.kind, 'class_id', a.class_id, 'attempt_no', a.attempt_no, 'week_start', ${tuanKnSql('a.id', 'sos_cases.topic', 'rp.week_start')})
  FROM assessment_attempts a LEFT JOIN report_periods rp ON rp.id = a.planned_period_id WHERE a.id = sos_cases.attempt_id`;
type LuotCase = { id: number; kind: string; classId: number | null; dot: string; tuan: string | null };
function luotTuJson(j: string | null | undefined): LuotCase | null {
  if (!j) return null;
  const a = JSON.parse(j);
  return { id: a.id, kind: a.kind, classId: a.class_id ?? null, dot: tenBaiLop(a.class_id, a.kind, a.attempt_no) ?? nhanDot(a.kind, a.attempt_no ?? null), tuan: a.week_start ?? null };
}
/** PR-49 ③: cùng câu — `coTuyenPhoiHop` = lượt của Case có việc Phối hợp (tuyến `phoi_hop` tồn tại); web chỉ GET `/tuyen/phoi_hop/{lượt}` khi có (trước: 404 ngầm ở ~70 % Case từ Test). */
/** Đợt 62b (N539 ⑤): HV vắng (dời, huỷ vì vắng, huỷ không thi) kỹ năng của Case ở một MT SAU lượt của Case, và chưa MT nào sau đó có điểm kỹ năng này. */
const VANG_MT_SQL = `EXISTS (SELECT 1 FROM assessment_attempts g JOIN assessment_attempts m ON m.student_id = g.student_id AND m.cycle_id = g.cycle_id AND m.kind = 'mock' AND m.attempt_no > g.attempt_no
    JOIN attempt_skills k ON k.attempt_id = m.id AND k.skill = CASE WHEN sos_cases.topic LIKE 'writing%' THEN 'writing' ELSE sos_cases.topic END
  WHERE g.id = sos_cases.attempt_id AND g.kind = 'mock' AND (k.absence_move_count > 0 OR k.sit_status IN ('absent', 'cancelled')))
  AND NOT EXISTS (SELECT 1 FROM assessment_attempts g JOIN assessment_attempts m ON m.student_id = g.student_id AND m.cycle_id = g.cycle_id AND m.kind = 'mock' AND m.attempt_no > g.attempt_no
    JOIN assessment_scores d ON d.attempt_id = m.id AND d.skill = sos_cases.topic AND d.band IS NOT NULL WHERE g.id = sos_cases.attempt_id)`;
function luotCuaCase(caseId: number): { luot: LuotCase | null; coTuyenPhoiHop: boolean; vangMt: boolean } {
  const r = db().prepare(`SELECT (${LUOT_CASE_SQL}) AS j, EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = sos_cases.attempt_id) AS ph, ${VANG_MT_SQL} AS vang FROM sos_cases WHERE id = ?`).get(caseId) as any;
  return { luot: luotTuJson(r?.j), coTuyenPhoiHop: !!r?.ph, vangMt: !!r?.vang };
}

function caseCardOf(p: Principal, caseId: number, c: any, soBangChung: Map<number, number>, boTro: BoTroDto | null,
  xinYKienCua: ReadonlyMap<number, unknown>, giuKq: ReadonlyMap<number, { id: number | null; ten: string | null }>, sosCua: ReadonlyMap<number, SosCaseState>) {
  const conn = db();
  const today = demoToday();

  /* Hotfix 15/10 (L2): nhóm chính + phụ + nhận xét (Case MT: nhận xét của bài) cho dòng phụ ở hồ sơ HV. */
  const nhomCase = docNhoTheoId(NAP_CASE.nhom[0], [caseId], NAP_CASE.nhom[1]).get(caseId) ?? [];
  const issue = nhomCase.find((i) => i.role === 'primary');

  const ivs = docNhoTheoId(NAP_CASE.paThe[0], [caseId], NAP_CASE.paThe[1]).get(caseId) ?? [];

  const follows = docNhoTheoId(NAP_CASE.theoDoi[0], [caseId], NAP_CASE.theoDoi[1]).get(caseId) ?? [];
  /* PR-S2 (S2): lịch sử điều chỉnh, một truy vấn cho cả Case (gộp nhiều Case: xem plan PR-S2 Q18). */
  const revs = lichSuDieuChinhCuaCase(caseId);
  const mtKe = mtKeVaTuan(caseId);
  /* PR-S5F-a: Case đã đi theo em sang lộ trình mới — PA bổ trợ bắt đầu TRƯỚC lộ trình này là PA của lớp cũ (người dạy cũ ghi tiếp). */
  const batDauLoTrinh: string | null = c.lo_trinh_bat_dau ?? null;   // đọc sẵn trong câu Case của bảng kỹ năng — không thêm câu mỗi thẻ
  const laPaLopCu = (iv: any) => iv.kind === 'bo_tro' && !!batDauLoTrinh
    && (ngayTheoGioVN(iv.cycle_started_on ?? iv.started_date ?? iv.planned_date ?? iv.created_at) ?? '') < batDauLoTrinh;

  const plans = ivs.map((iv) => {
    const last = follows.find((f) => f.intervention_id === iv.id && f.outcome) ?? null;
    const open = iv.status === 'planned' || iv.status === 'started';
    const pending = (iv.approval_state ?? '') === 'pending';
    return {
      id: iv.id as number,
      kind: iv.kind as string,
      kindLabel: tenKhac(iv) ?? INTERVENTION_KIND_LABEL[iv.kind as InterventionKind] ?? iv.kind,
      /* Tên phương án là câu người dạy viết; thiếu thì lùi về tên loại, không để trống. */
      name: tenPaCua(iv),
      /* PA theo quy chế SOS (§3.2, PR-K): từ PR-N1 (S4-1) chạy ngay lúc tạo — giao diện hiện dấu `🔒 theo quy chế` cạnh tên. */
      preset: iv.preset === 1,
      confirmedAt: iv.confirmed_at ?? null,
      /* PR-SOS: PA bắt buộc · Chờ xác nhận · chữ mốc · lần ghi tới là "Ghi kết quả cuối" (HangPA, T22, K3-14). */
      batBuoc: iv.preset === 1,
      choXacNhan: iv.kind !== 'bo_tro' && iv.preset === 1 && !iv.confirmed_at && iv.status === 'planned' && !choDoiPa(iv),
      chuaChay: iv.kind === 'bo_tro' && iv.preset === 1 && !iv.confirmed_at && iv.status === 'planned',
      mocChu: iv.preset === 1 ? mocChuPa({ span: iv.moc_quy_che ?? null, followupDue: iv.followup_due ?? null, ...mtKe(iv), daXacNhan: !!iv.confirmed_at, mtCuoi: iv.moc_quy_che === 'until_exam' ? mtCuoiNho(c.cycle_id) : null }, today) : null,
      lanCuoi: (iv.status === 'started' && laLanGhiCuoi({ preset: iv.preset === 1, followupDue: iv.followup_due ?? null, actionDue: iv.action_due ?? null, duocThay: conNoCuoi(iv), mienPhi: iv.kind === 'bo_tro_mien_phi', buoi: { daDay: follows.reduce((n: number, f: any) => n + (f.intervention_id === iv.id ? Number(f.so_buoi ?? 0) : 0), 0), kyNay: 0, tong: iv.so_buoi ?? null } }, today))
        || (giuKq.get(iv.id)?.id !== p.userId && !quyenPaTheoVaiTro(p, iv, c) && !!hanGvCuGhiPa(p, iv)),   // N71: GV cũ ghi = lần cuối
      performer: iv.performer_user_name ?? iv.performer_name ?? null,
      /** PR-PA (§8): Số buổi + Đã dạy (tổng Số buổi tuần này, từ `follows` đã nạp) — dòng phụ "3/10 buổi" ở bảng kỹ năng. */
      soBuoi: (iv.so_buoi ?? null) as number | null,
      daDay: follows.reduce((n, f) => n + (f.intervention_id === iv.id ? Number(f.so_buoi ?? 0) : 0), 0),
      /** PR-PA (§8): người giữ việc Kết quả (`nguoiGiuKetQua`, bên gọi tính theo lô) — cùng Công việc 2b, chỉ số pa-can-cap-nhat và quyền ghi. */
      nguoiId: giuKq.get(iv.id)?.id ?? null,
      nguoiTen: giuKq.get(iv.id)?.ten ?? null,
      /** PR-PA: người xem ghi được Kết quả PA này không — cùng luật `kiemQuyenPa` (người giữ việc hoặc quyền theo vai trò). */
      ghiDuoc: giuKq.get(iv.id)?.id === p.userId || quyenPaTheoVaiTro(p, iv, c) || !!hanGvCuGhiPa(p, iv),   // N71: GV cũ ghi nốt tới T3 tuần sau
      /** N71: PA tự tạo, em vừa chuyển lớp — Người dạy (GV cũ) giữ việc Kết quả tới `han` (thứ Ba tuần sau ngày chuyển). Chỉ hỏi DB khi Người dạy ≠ người giữ việc. */
      gvCu: iv.performer_user_id && giuKq.get(iv.id)?.id !== iv.performer_user_id && hanGvCuCuaPa(iv)
        ? { nguoiId: iv.performer_user_id as number, han: hanGvCuCuaPa(iv)! } : null,
      nhom: (iv.nhom_bo_tro ?? null) as string | null,
      status: iv.status as string,
      statusLabel: INTERVENTION_STATUS_LABEL[iv.status as keyof typeof INTERVENTION_STATUS_LABEL] ?? iv.status,
      startedOn: iv.started_date ?? iv.planned_date ?? null,
      completedOn: iv.completed_date ?? null,
      /* HAI HẠN KHÁC NHAU của cùng một phương án, và chúng không được gộp một dòng. */
      actionDue: open ? iv.action_due ?? null : null,
      ky: paKyCua(iv),
      actionOverdue: !!(open && !pending && iv.action_due && iv.action_due < today),
      followupDue: open ? iv.followup_due ?? null : null,
      followupOverdue: !!(open && iv.followup_due && iv.followup_due < today && !(iv.preset === 1 && !iv.confirmed_at)),
      pendingApproval: pending,
      approvalDue: pending ? iv.approval_due ?? null : null,
      xinYKien: xinYKienCua.get(iv.id) ?? null,
      /*
       * PR-S2: KHÉP LẠI VÌ SAO và PA NÀO THAY NÓ. `superseded` = Được thay thế; `supersededBy` trỏ PA mới.
       * Hành trình (PR-Qb) nối các khối PA theo đúng chuỗi này.
       */
      closedReason: (iv.closed_reason ?? null) as string | null,
      supersededBy: (iv.superseded_by ?? null) as number | null,
      /** PR-S2 (S2): mỗi lần sửa nội dung PA: bản cũ, bản mới, ngày, ai, vì sao. Cũ trước mới sau. */
      revisions: revs.get(iv.id) ?? [],
      lastOutcome: last?.outcome ?? null,
      lastOutcomeLabel: last?.outcome
        ? outcomeLabelFor(last.outcome) : null,
      lastOutcomeOn: last?.observed_on ?? null,
      lastNote: last?.note ?? null,
      /*
       * MỌI LẦN CÓ NGƯỜI NHÌN LẠI VÀ GHI KẾT QUẢ, theo thứ tự thời gian.
       *
       * Dòng thời gian ở tab Hành trình vẽ chúng thành MỐC CÓ NGÀY — không phải mấy cái chấm
       * trắng không đọc được. Một cái chấm không nói được ngày nào, ai ghi, kết quả ra sao,
       * nên nó chỉ là trang trí.
       */
      updates: follows
        .filter((f) => f.intervention_id === iv.id && f.outcome)
        /* PR-S2: `follows` xếp MỚI trước; lật bản sao lại để hai lần CÙNG NGÀY (vd. Điều chỉnh rồi Thay) vẫn đúng thứ tự ghi (sort dưới giữ thứ tự khi trùng ngày). */
        .reverse()
        .map((f) => ({
          on: f.observed_on as string,
          outcome: f.outcome as string,
          label: outcomeLabelFor(f.outcome),
          by: f.observer ?? null,
          /* Mở lịch sử ngay tại dòng phương án (PR-D) thì phải đọc được câu người dạy viết. */
          note: (f.note as string | null) ?? null,
          cycleNo: (f.cycle_no as number | null) ?? null,
          late: !!f.late,
          /* PR-S2 (S4): quyết định của lần đó (continue | adjust | propose | complete | ask_manager | monitor), vấn đề còn tồn, lý do/ghi chú. */
          decision: (f.next_step as string | null) ?? null,
          remainingIssue: (f.remaining_issue as string | null) ?? null,
          decisionNote: (f.decision_note as string | null) ?? null,
          /* PR-PA (§8): Người dạy tuần này (cột cũ `phu_trach_*`). */
          nguoiDay: (f.phu_trach_account ?? f.phu_trach_ten ?? null) as string | null,
        }))
        .sort((a, b) => a.on.localeCompare(b.on)),
    };
  });

  const sos = sosCua.get(caseId) ?? sosCaseState(caseId);
  const v4 = {
    status: c.status, fromSos: sos.fromSos, hasCause: sos.hasCause, laMt: sos.laMt, dismissed: !!sos.dismissed, systemClosed: !!c.system_close_reason,
    choDuyetKhongTheoDoi: !!sos.choDuyetKhongTheoDoi, coPaChoXacNhan: sos.coPaChoXacNhan, choDoiPa: sos.choDoiPa, hanXacNhan: sos.dueOn, tam: sos.tam, chonSos: sos.chonSos, boTroFinal: sos.boTroFinal, coPaChay: phaiChonPa(ivs),
    lyDoHeThong: c.system_close_reason ? SYSTEM_CLOSE_REASON_LABEL[c.system_close_reason as keyof typeof SYSTEM_CLOSE_REASON_LABEL] ?? null : null,
    rutSuaDiem: laRutSuaDiem(c),
  };
  const viecTiep = viecTiepCuaCase(v4, plans.map((pl) => ({
    lopCu: laPaLopCu(ivs.find((iv) => iv.id === pl.id)),
    id: pl.id, ten: tenPaViecTiep(pl.kind, pl.name), batBuoc: pl.batBuoc, choXacNhan: pl.choXacNhan, xong: pl.status === 'completed',
    actionDue: pl.actionDue, ky: pl.ky, followupDue: pl.followupDue, choDuyet: pl.pendingApproval, mienPhi: pl.kind === 'bo_tro_mien_phi', duocThay: pl.status === 'started' && pl.closedReason === 'superseded',
  })), today, hanThemPa(c), !!c.het_pa)   // OV-11c (HV-14);
  /* Lượt đánh giá mà Case này đã đi qua — "MT2 · 17/08" ở chân thẻ (lớp thường: "Giữa khoá"/"Cuối khoá" thay MT{n}). */
  const dot = docNhoTheoId(NAP_CASE.dot[0], [caseId], NAP_CASE.dot[1]).get(caseId) ?? [];
  const attempts = dot.map((r) => ({ attemptNo: r.attempt_no as number, week: r.week_start ?? null, attemptKind: r.attempt_kind ?? null, tenBai: tenBaiLop(r.lop_bai, r.attempt_kind, r.attempt_no) }));

  return {
    /* Chủ đề gốc của Case (§7.5, PR-K) — để giao diện mở đúng danh mục phân loại (`issuesForTopic`) khi "Xác định nguyên nhân". */
    topic: c.topic ?? null,
    issueCode: issue?.taxonomy_code ?? null,
    issueLabel: issue?.taxonomy_code ? issueLabel(issue.taxonomy_code, issue.taxonomy_version ?? null, c.goc_programme_code ?? null) : null,
    nhomPhu: nhomCase.filter((i) => i.role === 'secondary').map((i) => issueLabel(i.taxonomy_code, i.taxonomy_version ?? null, c.goc_programme_code ?? null)),
    nhanXet: (issue?.observation ?? null) as string | null,
    summary: c.summary ?? null,
    /* Case tự tạo từ SOS còn chờ GVBM xác định nguyên nhân / xác nhận phương án điền sẵn (§3.2, §7.5 — PR-K). */
    sos,
    /** PR-SOS (T21): tên Case SOS tách ba phần để giao diện vẽ chip `[MT1]` + phần giữa + chip `[SOS 3]` — null với Case tay / lớp thường. */
    tenSos: c.origin_kind === 'mock' && attempts.every((x) => (x.attemptKind ?? 'mock') === 'mock')
      ? { mt: mtTenCase(dot.filter((r) => r.mo_lap).map((r) => r.attempt_no as number), JSON.parse(c.luot_json ?? 'null')?.attempt_no), giua: tenGiuaCua(c), sos: c.sos_level ?? null, kck: !!c.kck } : null,
    /** PR-SOS (§7.3, K3-07): MỘT nhãn trạng thái + MỘT việc tiếp của Case — bảng kỹ năng, Ngăn Case, đầu hồ sơ đọc chung. */
    trangThaiV4: trangThaiCaseV4(v4, today),
    viecTiep,
    nguoiLam: nguoiLamCua(viecTiep, c, plans),
    /** Người phụ trách Case (`owner_user_id`) — việc Xác nhận nguyên nhân / Xác nhận PA của Công việc (Q2). */
    ownerId: (c.owner_user_id ?? null) as number | null,
    plans,
    attempts,
    /** VIEW-CASE-LUOT: lượt của Case — chip lượt ở khối Case hồ sơ HV là link ↗ trang lượt. */
    luot: luotTuJson(c.luot_json),
    followUntil: c.follow_until ?? null,
    followOverdue: c.status !== 'done' && !!c.follow_until && c.follow_until < today,
    outcomeLabel: c.outcome ? CASE_OUTCOME_LABEL[c.outcome as CaseOutcome] ?? null : null,
    outcomeNote: c.outcome_note ?? null,
    closedOn: c.closed_at ? String(c.closed_at).slice(0, 10) : null,
    /*
     * NHẬP BÙ (PR-C Task 3, chốt 7) — "ai nhập, nhập lúc nào" phải hiện ngay trên thẻ Case,
     * không giấu trong tooltip. `created_at` là lúc GÕ VÀO hệ thống, khác hẳn `detected_at`
     * (lúc chuyện thật sự xảy ra) — đúng khác biệt chốt 7 đòi phải phân biệt được.
     */
    backfilledBy: c.origin_kind === 'backfill'
      ? ((conn.prepare('SELECT full_name FROM users WHERE id = ?').get(c.reported_by) as any)?.full_name ?? null)
      : null,
    backfilledOn: c.origin_kind === 'backfill' ? ngayTheoGioVN(c.created_at) : null,
    /* Số bằng chứng của Case (PR-HV) — để nhãn "Bằng chứng (n)" thu gọn mà không phải tải danh sách tệp. Đếm sẵn cả bảng (AN-8). */
    attachmentCount: soBangChung.get(caseId) ?? 0,
    /** PR-LT2a: khối PA Bổ trợ (xem `boTroCuaCase`) — `null` với Case không có PA bổ trợ. */
    boTro,
  };
}

/**
 * NGƯỜI LÀM VIỆC TIẾP của một Case (PR-VAI-b Q3) — tính MỘT chỗ; cột Việc tiếp, thẻ điện thoại và thanh việc cùng đọc. Cùng luật người làm
 * với Công việc (Q2): Xác nhận nguyên nhân / Xác nhận PA / Thêm PA → người phụ trách Case · Ghi kết quả → người ghi PA ·
 * Chờ Quản lý duyệt → "Quản lý" (vai, không tên). Tên đọc sẵn trong câu Case / câu PA (JOIN) — không câu thêm.
 */
function nguoiLamCua(v: { chu: string; paId?: number } | null, c: any, plans: { id: number; nguoiId: number | null; nguoiTen: string | null }[]): { id: number | null; ten: string | null } | null {
  if (!v) return null;
  if (v.chu.startsWith('Chờ Head')) return { id: null, ten: 'Head' };
  const pa = v.paId ? plans.find((pl) => pl.id === v.paId) : null;
  const [id, ten] = pa ? [pa.nguoiId, pa.nguoiTen] : [c.owner_user_id ?? null, c.owner_name ?? null];
  return id ? { id, ten } : null;
}

// ================================================================ điểm GV tự đánh giá

/**
 * Một con số giáo viên tự chấm khi cập nhật kết quả hoặc kết luận case.
 *
 * `component` là THÀNH PHẦN cụ thể trong kỹ năng — Section 3 của Listening, Lexical
 * Resource của Speaking (mục 9.3). Để trống nghĩa là chấm chung cả kỹ năng. Mỗi kỹ năng chỉ
 * ghi một dòng chung, nhưng ghi được nhiều thành phần khác nhau trong cùng một lần.
 */
export type TeacherMetric = DongDiem;

/**
 * ĐIỂM GIÁO VIÊN TỰ ĐÁNH GIÁ — kiểm tra và chuẩn hoá (mục 7.7 [5] Option 2).
 *
 * Đây là con số CÔ TỰ CHẤM, không phải điểm phòng thi. Nó được lưu riêng, không ghi đè điểm
 * chính thức, không đổi mức SOS, và trên biểu đồ tiến bộ nó là ký hiệu khác — không nối
 * chung một đường với điểm chính thức. Trộn hai loại điểm vào một đường là tự tạo ra một
 * "xu hướng" mà không ai chấm cả hai đầu bằng cùng một thước.
 *
 * Hai cách ghi, tuỳ lớp:
 *   · có TỔNG ĐIỂM → hiểu là điểm đạt/tổng, ví dụ 24/40 (lớp thường, hoặc số câu đúng)
 *   · không có tổng → hiểu là BAND 0–9 bước 0,5 (lớp Fast Track)
 */
export function parseMetrics(raw: unknown): TeacherMetric[] | null {
  if (typeof raw !== 'string' || !raw) return null;
  try {
    const v = JSON.parse(raw);
    const diem = Array.isArray(v) ? (v as TeacherMetric[]).filter((x) => x?.skill) : [];   // Đợt 39b: cùng cột còn có dòng bài (`docBai`)
    return diem.length ? diem : null;
  } catch { return null; }
}
/** Đợt 39b: cột `metrics` = điểm tự chấm rồi tới dòng bài; cả hai trống thì NULL. */
const gopMetrics = (diem: TeacherMetric[] | null, bai: readonly DongBai[]): string | null => (diem?.length || bai.length ? JSON.stringify([...(diem ?? []), ...bai]) : null);
const baiTuThan = (v: unknown): DongBai[] => { try { return chuanHoaBai(v); } catch (e: any) { throw badRequest(e.message); } };

export function normalizeMetrics(input: unknown): TeacherMetric[] | null {
  if (input === undefined || input === null) return null;
  if (!Array.isArray(input)) throw badRequest('Điểm đánh giá phải là một danh sách.');
  const out: TeacherMetric[] = [];
  const seen = new Set<string>();
  for (const raw of input) {
    const m = raw as any;
    const skill = String(m?.skill ?? '');
    if (!(CASE_CATEGORIES as readonly string[]).includes(skill) && !laMonRieng(skill)) {
      throw badRequest('Điểm đánh giá phải gắn với một kỹ năng cụ thể.');
    }
    /*
     * THÀNH PHẦN phải thuộc đúng kỹ năng đó (mục 9.3): không ghi "Passage 2" cho một Case
     * Listening. Danh mục thành phần là của chung, nên chỉ có một chỗ quyết định.
     */
    const component = (m?.component ?? '').toString().trim() || null;
    if (component && !(componentsFor(skill) as readonly string[]).includes(component)) {
      throw loi(400, '"{component}" không phải thành phần của {kyNang}.', { component, kyNang: caseCategoryLabel(skill) });
    }
    const key = `${skill}::${component ?? ''}`;
    if (seen.has(key)) {
      throw badRequest('Mỗi thành phần chỉ ghi được một điểm trong cùng một lần cập nhật.');
    }
    seen.add(key);
    /*
     * L/R KHÔNG CÓ BAND THEO SECTION/PASSAGE. Ghi "Section 3: 5.0" thì ba tháng sau người
     * đọc tưởng đó là band IELTS — một con số không tồn tại. Bắt ghi đạt/tổng.
     */
    if (component && componentsAreCounts(skill)
        && (m?.total === null || m?.total === undefined || m?.total === '')) {
      throw loi(400, '{component} ghi theo số câu đạt/tổng số câu, không phải band.', { component });
    }
    const score = Number(m?.score);
    if (!Number.isFinite(score) || score < 0) throw badRequest('Điểm đánh giá phải là số không âm.');
    const total = m?.total === null || m?.total === undefined || m?.total === '' ? null : Number(m.total);
    if (total !== null) {
      if (!Number.isFinite(total) || total <= 0) throw badRequest('Tổng điểm phải là số lớn hơn 0.');
      if (score > total) throw badRequest('Điểm đạt không thể lớn hơn tổng điểm.');
    } else {
      if (score > 9) throw badRequest('Không có tổng điểm thì đây là band, phải nằm trong 0–9.');
      if (Math.round(score * 2) !== score * 2) throw badRequest('Band chỉ nhận bước 0,5.');
    }
    out.push({ skill, component, score, total });
  }
  return out.length ? out : null;
}

/** Case của lớp thường (chấm đạt / tổng), cùng phép xét `ratio` của `caseDetail`. */
const laCaseTiLe = (c: any): boolean => isRatioCycle(db().prepare('SELECT * FROM learning_cycles WHERE id = ?').get(c.eff_cycle_id ?? null) as any ?? {});
/**
 * Điểm giáo viên tự chấm của một Case (N547 ③) — đúng kỹ năng của Case, kiểm cùng câu với form (`loiDiem`), máy chủ tính band: L / R từ số câu / 40, W / S từ bốn tiêu chí.
 * Lượt nhập bù (`nhapBu`) và dòng điểm Section, Passage giữ cách kiểm cũ; Case nhập bù đã mở lại thì như Case thường.
 */
function chuanDiem(raw: unknown, c: any, nhapBu = false): TeacherMetric[] | null {
  const ds = normalizeMetrics(raw);
  if (!ds) return null;
  if (c.category && ds.some((m) => m.skill !== c.category)) throw badRequest('Phần đánh giá chi tiết chỉ ghi cho đúng kỹ năng của Case này.');
  if (nhapBu) return ds;
  const skill = ds[0].skill, chung = ds.find((m) => !m.component);
  const tiLe = laCaseTiLe(c), kieu = kieuDiemCua(skill, tiLe);
  if (tiLe) throw badRequest('Lớp thường chốt Case bằng nhận xét, không ghi điểm.');
  const kiem = (o: Partial<ODiem>) => { const l = loiDiem(kieu!, skill, { ...oDiemTrong(kieu!), ...o }); if (l) throw badRequest(l.chu); };
  if (kieu === 'tc') {
    const tc = tieuChiCua(skill as EntrySkill)!.map((k) => ds.find((m) => m.component === k));
    if (!tc.some(Boolean)) { if (chung?.total != null) throw badRequest('Band từ 0 đến 9, bậc 0.5'); return ds; }
    kiem({ cach: 'phu', phu: tc.map((m) => (m ? String(m.score) : '')) });
    return [...tc.map((m) => m!), { skill, component: null, score: bandTieuChi(tc.map((m) => m!.score)), total: null }];
  }
  if (kieu === null || !chung || chung.total == null) return ds;
  if (chung.total !== 40) throw badRequest('Số câu đúng từ 0 đến 40');
  kiem({ cach: 'phu', phu: [String(chung.score)] });
  return ds.map((m) => (m === chung ? { ...m, band: bandTuSoCau(bangHienHanh(), skill as 'listening' | 'reading', m.score) ?? undefined } : m));
}
/** Điểm ghi cùng lần chốt đang có hiệu lực: dòng lúc Chốt Case hoặc lần ghi kết quả cuối, sau lần Mở lại gần nhất. Lần ghi đã gửi thẻ Chốt Case thì chỉ tính khi thẻ đó được duyệt (từ chối, rút thì không). `the` mới trước. */
function diemChotCua(fu: readonly any[], moLai: string | null, the: readonly { loai: string; trangThai: string; duLieu: Record<string, unknown> | null }[]): TeacherMetric[] | null {
  const khongDuyet = (id: number) => { const y = the.find((x) => x.loai === 'ket_thuc_case' && x.duLieu?.followupId === id); return !!y && y.trangThai !== 'duyet'; };
  const f = [...fu].sort((a, b) => b.id - a.id).find((x) => (x.intervention_id == null || x.next_step === 'complete') && (!moLai || x.created_at > moLai) && !khongDuyet(x.id) && parseMetrics(x.metrics));
  return f ? parseMetrics(f.metrics) : null;
}

/** N560 ⑧: thẻ `ket_thuc_case` mới nhất là Từ chối → nội dung đã gửi, đọc từ chính thẻ (điểm của lần ghi kết quả cuối đọc ở lần ghi đó). Sau lúc gửi có kết quả PA, mốc Case (khép, mở lại, lượt mới) hoặc điểm mới thì không điền. */
function tuChoiChotCase(c: any, the: readonly { loai: string; trangThai: string; taoLuc: string; lyDoTuChoi: string | null; nguoiDuyet: string | null; duLieu: Record<string, unknown> | null }[], fu: readonly any[], mocs: readonly { luc: string }[]) {
  const y = the.find((x) => x.loai === 'ket_thuc_case');
  if (y?.trangThai !== 'tu_choi') return null;
  const x = (y.duLieu ?? {}) as Partial<DuLieuKetThucCase>, lanGhi = fu.find((f) => f.id === x.followupId);
  const daDoi = fu.some((f) => f !== lanGhi && f.created_at > y.taoLuc) || mocs.some((m) => m.luc > y.taoLuc) || (x.followupId != null && !lanGhi)
    || !!db().prepare(`SELECT 1 FROM assessment_attempts a JOIN assessment_scores s ON s.attempt_id = a.id WHERE a.student_id = ? AND s.skill IN (?, ?) AND s.entered_at > ? LIMIT 1`).get(c.eff_student_id, c.topic ?? null, c.category ?? null, y.taoLuc);
  return { lyDo: y.lyDoTuChoi, nguoi: y.nguoiDuyet, dien: daDoi || !x.outcome ? null : { outcome: x.outcome, note: x.note ?? '', diem: (x.metrics as TeacherMetric[] | undefined) ?? parseMetrics(lanGhi?.metrics) } };
}

// ================================================================ chu kỳ xử lý

/**
 * CẬP NHẬT KẾT QUẢ — HAI TAB, HAI VIỆC KHÁC NHAU (mục 9.1).
 *
 *   · TIẾP TỤC THEO DÕI — ghi kết quả của tuần vừa rồi rồi lưu. Phương án VẪN ĐANG CHẠY,
 *     không phải chọn thêm bước tiếp theo, và không đẻ ra một phương án thứ hai giống hệt
 *     chỉ để sang tuần mới.
 *   · KẾT THÚC PHƯƠNG ÁN — cần NGÀY HOÀN THÀNH THẬT và một bước tiếp theo có nghĩa.
 *
 * Chỉ tab kết thúc (hoặc nhập lịch sử "đã xong" có ngày thật) mới khép được một phương án.
 * "Chưa đủ dữ liệu" không đóng được gì: nó là câu trả lời trung thực khi chưa có bài mới,
 * chứ không phải một kết luận.
 *
 * Hạn cũ và việc cập nhật trễ được GIỮ NGUYÊN trong lịch sử. Mở chu kỳ mới không xoá dấu
 * vết chu kỳ cũ đã quá hạn; che quá hạn đi thì con số "bao nhiêu việc trễ" mất nghĩa.
 */
/**
 * OV-12a: hạn kế sau một lần ghi Kết quả — `hanKe` theo lịch kỳ từ ngày bắt đầu PA. Bổ trợ miễn phí ghi trước ngày Mini Test (chưa phải lần cuối):
 * GIỮ hạn hiện tại — PA khép ở Mini Test, hạn kỳ đầu thường sau ngày đó. Một hàm cho dòng chính và dòng chép của nhóm.
 */
function hanKeSauGhi(iv: any, ngayGhi: string): string {
  if (iv.kind === 'bo_tro_mien_phi' && iv.action_due) return iv.action_due;
  return hanKe(iv.started_date ?? iv.cycle_started_on ?? ngayGhi, iv.action_due ?? null, ngayGhi, iv.so_buoi, paKyCua(iv).moc, iv.ky_4_tuan_tu);   // N131 ①: PA 1 buổi → kỳ 1 tuần; N469: kỳ cuối gộp theo mốc
}

/** N151: chặn ghi trước kỳ — LUÔN `true` ở máy chủ thật. Chỉ `server/src/tests/run.ts` tắt sau seed (phép kiểm cũ ghi ngay sau khi tạo PA); phép kiểm N151 bật lại
 *  và kiểm không tệp nào ngoài `server/src/tests` ghi biến này. */
export const kyGhi = { chan: true };
type PaMoiVao = { kind: string; description?: string | null; performerSelf?: boolean; performerUserId?: number | null; performerName?: string | null;
  rescheduleTarget?: string | null; ghiRoKhac?: string | null; soBuoi?: unknown };
/** Đợt 39b: lần ghi cuối thì Chốt Case (`muc` chỉ dùng khi "Chưa đủ dữ liệu", còn lại suy từ Tiến triển), hoặc Tiếp tục theo dõi (mô tả mới + PA cho đợt tới). */
export type VaoCuoi = { ket: 'ket_thuc'; muc?: string | null } | { ket: 'theo_doi'; moTa: string; nhom?: string[]; luc?: string | null; paMoi: PaMoiVao };
/** Kiểm lựa chọn ở lần ghi cuối trước khi ghi gì; quyền và nội dung mô tả, PA do `closeCaseOutcome`, `suaCaseGoc`, `recordIntervention` kiểm trong cùng giao dịch. */
function kiemCuoi(input: { cuoi?: VaoCuoi | null; outcome: string }, iv: any, lanCuoi: boolean): VaoCuoi | null {
  const x = input.cuoi;
  if (x == null) return null;
  if (!lanCuoi || iv.kind === 'bo_tro_mien_phi') throw badRequest('Chốt Case, Tiếp tục theo dõi chỉ chọn ở kết quả cuối của PA.');
  if (x.ket === 'ket_thuc') {
    const muc = mucCaseTuKetQuaPa(input.outcome) ?? x.muc;
    if (!(CASE_OUTCOMES as readonly unknown[]).includes(muc)) throw badRequest('"Chưa đủ dữ liệu" thì chọn mức kết quả của Case.');
    return { ket: 'ket_thuc', muc };
  }
  if (x.ket !== 'theo_doi') throw badRequest('Chọn Chốt Case hoặc Tiếp tục theo dõi.');
  if (typeof x.moTa !== 'string' || !gonMau(x.moTa, MAU_MO_TA_CASE)) throw badRequest('Tiếp tục theo dõi thì viết Mô tả Case cho đợt tới.');
  if (typeof x.paMoi?.kind !== 'string') throw badRequest('Tiếp tục theo dõi thì chọn PA cho đợt tới.');
  return x;
}
/** Đợt 28a (N437): cả lần ghi đi giao dịch gộp (`ghiGop`, db.ts; đang trong giao dịch của `suaKetQua` thì chạy thẳng); luật và câu ghi ở `updateResultGoc`. */
export const updateResult = (...a: Parameters<typeof updateResultGoc>): ReturnType<typeof updateResultGoc> => ghiGop(() => updateResultGoc(...a));
function updateResultGoc(p: Principal, interventionId: number, input: {
  /** 'monitor' = tiếp tục theo dõi (mặc định) · 'end' = kết thúc phương án. */
  mode?: string;
  outcome: string;
  note?: string | null;
  nextStep?: string;
  observedOn?: string | null;
  /** Chỉ tab KẾT THÚC: ngày phương án thật sự hoàn thành. */
  completedOn?: string | null;
  evidenceAttemptId?: number | null;
  /** Chỉ dùng khi `nextStep = 'propose'`: phương án mới thay cho phương án này. */
  newPlan?: {
    kind: string; description?: string | null;
    performerUserId?: number | null; performerName?: string | null;
    rescheduleTarget?: string | null;
    performerSelf?: boolean;
    /** Phương án mới là đề xuất "Khác" (`other_proposal`): chữ ô Ghi rõ (T13). */
    ghiRoKhac?: string | null;
    /** PR-PA (§8): Số buổi của PA mới (Thay PA dùng cùng form Thêm PA). */
    soBuoi?: unknown;
  } | null;
  /** Như `newPlan.ghiRoKhac` — nhận cả ở cấp ngoài cho tiện gửi từ form. */
  ghiRoKhac?: string | null;
  /**
   * PR-S2 (S4): quyết định của lần cập nhật: keep | adjust | replace | end | ask_manager. Có thì thay cho cặp `mode`/`nextStep`
   * (dịch bằng `decisionToStep`). Payload cũ không có `decision` giữ nguyên ý nghĩa.
   */
  decision?: string;
  /** PR-LT2b (M-05): PA Bổ trợ miễn phí — lần ghi CUỐI bắt buộc kèm Mini Test (% · ngày làm). */
  miniTest?: { tyLe?: unknown; ngay?: unknown; dung?: unknown; tong?: unknown; /** N131 PR-2: "Không làm Mini Test" — lý do (chỉ khi kết thúc PA sớm). */ khongLam?: unknown } | null;
  /** N131 ② (PR-2): HV vắng, KHÔNG xếp bù → PA kết thúc tại lần ghi này (lần cuối, số buổi thật; lý do bắt buộc). */
  ketThucVang?: boolean;
  /** PR-S2 (S4): vấn đề còn tồn. Tuỳ chọn, tối đa 500 ký tự. */
  remainingIssue?: string | null;
  /** PR-S2: lý do (bắt buộc khi Điều chỉnh hoặc Thay) hoặc ghi chú (tuỳ chọn). */
  decisionNote?: string | null;
  /**
   * PR-S2 (S2): nội dung mới khi Điều chỉnh. Trường không gửi = giữ nguyên. Không có `kind`: đổi loại là Thay.
   * Với `decision: 'adjust'`, `performerSelf`/`performerUserId`/`performerName` ở cấp ngoài bị bỏ qua (người thực hiện của
   * Điều chỉnh thắng), và `followup_due` không đổi thì giữ đúng như cũ.
   */
  adjust?: {
    description?: string | null;
    performerSelf?: boolean; performerUserId?: number | null; performerName?: string | null;
    followupDue?: string | null;
    /** PR-PA (§8): Số buổi mới của PA — ≥ đã dạy (tính cả tuần này); null = xoá. */
    soBuoi?: unknown;
  } | null;
  /** Người thực hiện chu kỳ vừa rồi, nếu chưa ghi lúc lên kế hoạch. */
  performerSelf?: boolean; performerUserId?: number | null; performerName?: string | null;
  /** Điểm GIÁO VIÊN TỰ CHẤM kèm theo — không phải điểm chính thức. */
  metrics?: unknown;
  /** Đợt 39b: dòng bài đã làm; không gửi (web cũ, lưới) = lấy từ nháp. */
  bai?: unknown;
  /** Đợt 39b (N494): nội dung PA cho đợt tới, chỉ đi cùng `decision: 'keep'`; không gửi = lấy từ nháp, không có thì giữ. */
  noiDung?: unknown;
  /**
   * PR-PA (§8): Người dạy tuần này — tài khoản nhân viên hoặc tên ngoài (lưu cột cũ `phu_trach_*`, X2). Không đổi người của PA.
   * Bắt buộc khi PA có Số buổi và `soBuoi ≥ 1`; Tự học không có ô người (bỏ qua).
   */
  nguoiDay?: { performerUserId?: number | null; performerName?: string | null } | null;
  /** PR-PA (§8): Số buổi tuần này — bắt buộc khi PA có Số buổi, số nguyên 0–60 (0 = em nghỉ). TU2: "a" (đã học). */
  soBuoi?: unknown;
  /** TU2-1: "b" — số buổi dự kiến của kỳ, 1–60 hoặc trống (`kiemSoBuoiKy`). */
  buoiDuKien?: unknown;
  /** OV-12h · TU3: PA Tutor — 1…a dòng Tutor, Σ số buổi các dòng = a; a = 0 không dòng (`kiemBuoiTutor`). */
  buoi?: unknown;
  /** OV-13b: "Lưu kết quả · gửi QL duyệt" — kết quả kỳ lưu như Giữ nguyên + Đề xuất PA khác cho PA mặc định đang chạy (`doiPa.ts`). */
  deXuatPa?: VaoDoiPa | null;
  /**
   * AUDIT-1454 (N03): kỳ (`cycle_no`) + `luc` của nháp máy chủ mà form đang mở đã đọc (null = không có nháp). Có thì kiểm TRONG giao dịch: kỳ đã chốt (gửi lại,
   * tab cũ) → 409 `daChot`; phiên khác vừa lưu nháp khác → 409 `nhapMoi` (chưa ghi gì). Không gửi = không kiểm (nơi gọi khác, Sửa).
   */
  ky?: unknown; nhapCoSo?: unknown;
  /** T1 (rà #1872): lời gọi từ lưới Kết quả PA — nháp Tutor lưới không chứa hết (`nhapGonLuoi`) thì 409 `moDay`, không ghi đè. */
  tuLuoi?: unknown;
  /** Đợt 39b (N494): lựa chọn ở lần ghi CUỐI, lưu cùng kết quả. Không gửi = chỉ khép PA như trước. */
  cuoi?: VaoCuoi | null;
}, opts: {
  /** OV-7b (`suaKetQua`): nơi gọi tự trả Case — bỏ `caseDetail` trong giao dịch. */
  /** Đợt 39b: điểm tự chấm của lần ghi vừa đảo — thân không gửi `metrics` thì giữ. */ diemCu?: TeacherMetric[] | null;
  khongTraCase?: boolean;
  /** Đợt 39b, `suaKetQua`: lần ghi đang sửa đã xin kết thúc PA (`xin`: vẫn là thẻ chờ, Head sửa hộ không thành duyệt) hoặc đã khép PA (`xong`: vẫn khép, không cần duyệt lại). */
  giuKetThuc?: 'xin' | 'xong';
  /** OV-7b: (loại) thẻ Xin ý kiến / Kết thúc PA đang chờ là của CHÍNH lần ghi đang sửa — nơi gọi tự viết lại, không nối "Bổ sung" + chuông lần hai. */
  giuYeuCau?: string;
  /** `suaKetQua`: thẻ `giuYeuCau` chỉ của lần ghi đang sửa (không nối vào thẻ gửi trước) → sửa sang lựa chọn khác thì đóng. */
  theRieng?: boolean;
  /** OV-12h: sửa lần ghi CŨ của Tutor chưa từng có số buổi — không hỏi Số buổi kỳ này / dòng buổi (giữ như trước). */
  giuCu?: boolean;
  /** TU-a: `suaKetQua` đường đảo — dòng buổi của lần ghi đang sửa (đọc TRƯỚC khi đảo): giữ `ghi_luc` / `lop_id` (TU5: 3 ô tuỳ chọn ở mọi lần ghi). */
  buoiTruoc?: DongBuoiCu[];
  /** TU2-1 (rà #1862): `suaKetQua` đường đảo — Người dạy kỳ này của lần ghi cũ; thân không có `nguoiDay` (web mới: PA Tutor không còn ô) thì giữ, không xoá. */
  nguoiDayCu?: { userId: number | null; name: string | null };
  /** S4-LUAT (a): `suaKetQua` đường đảo — ghi chú của lần ghi cũ; gửi lại đúng chữ đó thì không chặn ≥ 8 ký tự (lần ghi trước luật). */
  noteCu?: string;
  /** `suaKetQua` đường đảo: tên PA "Khác" của lần Thay PA đang sửa (PA đặt tên trước trần 40). */
  tenPaCu?: string | null;
  /** N151: bỏ chặn kỳ — Sửa lần ghi cũ (`suaKetQua`) và dữ liệu mẫu (seed ghi lần đã qua). */
  boQuaKy?: boolean;
  /** `suaKetQua`: lần ghi cũ đã kết thúc sớm PA thường (trước N273 c18) → gửi lại `ketThucVang` được. */
  vangCu?: boolean;
} = {}): ReturnType<typeof caseDetail> | null {
  const conn = db();
  const docIv = () => conn.prepare('SELECT * FROM case_interventions WHERE id = ?').get(interventionId) as any;
  docTruocGhi([docIv, () => loadCase(docIv().case_id), () => kiemQuyenPa(p, docIv(), loadCase(docIv().case_id)), () => daDayCua(interventionId),
    () => { const x = loadCase(docIv().case_id); can(p, PERMISSIONS.CASE_APPROVE, { classId: x.class_id, studentId: x.eff_student_id }); }, () => xemDuocCase(p, loadCase(docIv().case_id))]);
  const iv = docIv();
  if (!iv) throw notFound('Không tìm thấy phương án.');
  const c = loadCase(iv.case_id);
  const duong = kiemQuyenPa(p, iv, c);
  /* N364 (chủ SP 23/12, thay L50): Mô tả chỉ đòi lúc CHỌN PA (`kiemCoMoTa`); PA đã chọn thì ghi kết quả bình thường, không đòi viết bù. */
  /* N151 (chủ SP 07/12, thay RKC-2b ③ 11/11 "ghi KQ lần đầu = Xác nhận PA"): PA quy chế phải được XÁC NHẬN trước, rồi chạy đủ kỳ mới ghi kết quả. */
  if (iv.preset === 1 && !iv.confirmed_at) throw conflict('Xác nhận PA trước, rồi mới ghi kết quả PA.');
  chanPaChuaChay(iv, 'Phương án điền sẵn này chưa được xác nhận — xác nhận (hoặc sửa / thay) trước khi ghi kết quả.');

  /*
   * PR-S2 (S4): `decision` là cách gọi mới, dịch về ĐÚNG cặp `mode`/`nextStep` mà mọi luật bên dưới đã kiểm.
   */
  let modeIn = input.mode;
  let stepIn = input.nextStep;
  if (input.decision !== undefined) {
    if (!(PLAN_DECISIONS as readonly string[]).includes(input.decision)) throw badRequest('Quyết định không hợp lệ.');
    ({ mode: modeIn, nextStep: stepIn } = decisionToStep(input.decision as PlanDecision));
  }
  let mode = modeIn && (RESULT_MODES as readonly string[]).includes(modeIn)
    ? modeIn : 'monitor';
  if (!(FOLLOWUP_OUTCOMES as readonly string[]).includes(input.outcome)) {
    throw badRequest('Kết quả không hợp lệ với loại Case này.');
  }
  /*
   * GHI CHÚ CỤ THỂ LÀ BẮT BUỘC (mục 9.1).
   *
   * Một dòng "Tiến bộ một phần" trơ trọi không giúp được người đọc ở tuần sau: tiến bộ ở
   * đâu, còn kẹt chỗ nào, tuần tới làm gì. Đó mới là thứ để so giữa hai chu kỳ.
   */
  /* PTA 03/12 (luật cứng "ít thao tác"): Kết thúc PA vì HV vắng — Lý do kết thúc đủ nói chuyện gì; Nhận xét không bắt buộc, trống thì lưu bằng chính lý do đó. */
  const vangKt = input.ketThucVang === true;
  const note = nhanXetGon(input.note, opts.noteCu) || (vangKt ? String(input.decisionNote ?? '').trim() : '');
  if (note !== opts.noteCu && !vangKt && !tutorKhongBuoi(iv, input.soBuoi, !!opts.giuCu) && chuThat(note, MAU_KET_QUA_PA).length < CHU_TOI_THIEU_CASE) throw loi(400, 'Ghi chú phải nói rõ quan sát được gì — ít nhất {n} ký tự.', { n: CHU_TOI_THIEU_CASE });
  /* N35: nhận xét kết quả PA ≤ 200 — trừ PA Tutor (ghi chú ghép từ nhận xét từng buổi). */
  if (iv.kind !== 'tutor' && vuotTran(note, TRAN_CHU.ketQuaPa)) throw loi(400, '{ten}: Tối đa {toiDa} ký tự (đang có {n}).', { ten: 'Ghi chú', toiDa: TRAN_CHU.ketQuaPa, n: note.length });

  const observedOn = input.observedOn ?? demoToday();
  if (!isIsoDate(observedOn)) throw badRequest('Ngày cập nhật không hợp lệ.');
  if (observedOn > demoToday()) throw badRequest('Không ghi được ngày cập nhật ở tương lai.');

  /*
   * PR-SOS (T22, T63, K3-12, M-17): ở form Kết quả, PA THEO QUY CHẾ không thay, không kết thúc sớm. Lần ghi chạm/qua mốc (`laLanGhiCuoi`) là "Ghi kết
   * quả cuối": bỏ qua quyết định, PA khép `het_moc` — không tự đóng im lặng. OV-13a (C): kết thúc sớm là việc của GVCN / QL (`ketThucPaQuyChe`, có lý do).
   */
  const batBuoc = iv.preset === 1;
  /* N71 (chủ SP 25/11: "case tự tạo ghi kết quả kia là lần cuối luôn, không thêm gì nữa kết thúc case luôn"): GV cũ ghi trong hạn (thứ Ba tuần sau ngày em chuyển)
     = lần ghi CUỐI — PA khép, Case hoàn thành ngay trong cùng giao dịch (`closeCaseOutcome`, Mở lại Case như mọi Case đã hoàn thành). */
  const gvCuCuoi = duong === 'gv-cu';   // ghi được CHỈ nhờ hạn GV cũ (`kiemQuyenPa`) — 0 câu thêm
  /* N131 ② + L13 (PR-2): kết thúc SỚM = HV vắng không bù (người ghi chọn) hoặc Head chọn "Kết thúc PA" trên Bổ trợ miễn phí → lần ghi này là lần CUỐI
     (Bổ trợ miễn phí: Mini Test hoặc "Không làm Mini Test" + lý do — không còn khép PA mà bỏ qua Mini Test). */
  /* N273 c18 (chủ SP 18/12, Q5): MỘT chỗ kết thúc PA sớm = "Kết thúc sớm…" ở thẻ PA. Bỏ "HV vắng · Kết thúc PA" (giữ Xếp bù) và "Kết thúc PA" ở Quyết định PA
     quy chế của Head. Bổ trợ miễn phí: nút ở thẻ PA mở form Kết quả ở lần cuối (`ketThucVang` — Mini Test / "Không làm Mini Test" + lý do). Sửa lần ghi cũ
     đã khép PA kiểu đó (`vangCu`) giữ cờ cũ. Head kết thúc Bổ trợ miễn phí KHÔNG theo quy chế ở Quyết định giữ (PA thường: kết luận kỳ, L13). */
  if (input.ketThucVang === true && iv.kind !== 'bo_tro_mien_phi' && !opts.vangCu) throw badRequest('Kết thúc PA sớm ở thẻ PA — bấm "Kết thúc sớm…".');
  const ketThucSom = iv.status === 'started' && (input.ketThucVang === true
    || (iv.kind === 'bo_tro_mien_phi' && iv.preset !== 1 && input.decision === 'end' && can(p, PERMISSIONS.CASE_APPROVE, { classId: c.class_id, studentId: c.eff_student_id })));
  if (ketThucSom && !String(input.decisionNote ?? '').trim()) throw badRequest('Kết thúc PA sớm thì ghi Lý do.');
  /* N151 (chủ SP 07/12): lần ghi MỚI chỉ khi tới kỳ (PA nhiều buổi: 2 tuần, từ N469 là 4 tuần, tính từ tuần bắt đầu · PA 1 buổi: 1 tuần — hạn kỳ `action_due`, N131), cùng ngưỡng việc
     Kết quả PA ở Công việc (`toiKyGhi`). Sửa lần ghi cũ, GV cũ ghi lần cuối (N71), kết thúc sớm (HV vắng không bù / Head) không theo kỳ. */
  /* PR-49 ① (bấm thử N266): hai người cùng mở một kỳ — người lưu sau gặp kỳ đã sang kỳ sau (chưa tới hạn) → câu "đã được lưu, tải lại", không "Chưa tới kỳ".
     Cùng phép so `kiemKyVaNhap` (trong giao dịch), chạy trước chặn kỳ; 0 câu thêm (đã đọc `iv`). */
  if (!opts.khongTraCase && input.ky !== undefined) { kiemKy(input.ky); if (khep(iv) || (iv.cycle_no ?? 1) !== input.ky) throw conflict(CAU_DA_CHOT, { daChot: true }); }
  if (kyGhi.chan && !opts.boQuaKy && !gvCuCuoi && !ketThucSom && !conNoCuoi(iv) && iv.action_due && !toiKyGhi(iv.action_due, demoToday(), paKyCua(iv))) {   // không hạn (Case tạm, STP-2) → ghi được
    const mo = moGhiKqTu(iv.action_due, paKyCua(iv));
    throw loi(409, 'Chưa tới kỳ ghi kết quả — mở từ {ngay}.', { ngay: ngayNgan(mo) });
  }
  const lanCuoi = gvCuCuoi || ketThucSom || laLanGhiCuoi({ duocThay: conNoCuoi(iv), preset: batBuoc, followupDue: iv.followup_due ?? null, actionDue: iv.action_due ?? null, mienPhi: iv.kind === 'bo_tro_mien_phi',
    /* N131: Bổ trợ miễn phí — lần cuối khi lần ghi này làm ĐỦ tổng buổi (số buổi kỳ này kiểm lại ở `chuKetQuaTuan`). */
    buoi: { daDay: daDayCua(interventionId), kyNay: Math.max(0, Number(input.soBuoi) || 0), tong: iv.so_buoi ?? null } },
    input.cuoi ? demoToday() : observedOn);   // form hỏi lựa chọn cuối theo hôm nay: lùi Ngày ghi về trước mốc vẫn là lần cuối
  /* RKC-2c (PTA 07/11, luật chung: GV theo luật, QL / Admin vượt kèm xác nhận nêu luật + lịch sử): Quản lý trong phạm vi Case vượt được. */
  const qlVuot = can(p, PERMISSIONS.CASE_APPROVE, { classId: c.class_id, studentId: c.eff_student_id });
  /* Đợt 39b (N494): Kết thúc PA cần Head duyệt. Người có quyền duyệt gửi `xin_ket_thuc` = khép ngay; còn lại PA chạy tiếp, thẻ gửi ở cuối giao dịch.
     Lần cuối (kể cả GV cũ, Bổ trợ miễn phí kết thúc sớm) không qua đây. */
  const xinKetThuc = !lanCuoi && stepIn === 'xin_ket_thuc';
  const cuoi = kiemCuoi(input, iv, lanCuoi);
  const theoDoi = cuoi?.ket === 'theo_doi' ? cuoi : null;
  /* Theo dõi tiếp bằng đúng loại PA đang ghi → PA này chạy đợt mới. "Khác" là phương án khác tên; PA đã được thay thì không chạy tiếp được. */
  const chayTiep = !!theoDoi && theoDoi.paMoi.kind === iv.kind && !laKhac(iv.kind) && !conNoCuoi(iv);
  const dotMoi = chayTiep ? { ...nguoiSauSua(p, iv, theoDoi.paMoi), description: moTaSauSua(iv, { description: theoDoi.paMoi.description }) } : null;
  if (xinKetThuc && iv.kind === 'bo_tro_mien_phi') throw badRequest('Bổ trợ miễn phí kết thúc ở thẻ PA: bấm "Kết thúc sớm…".');
  if (!lanCuoi && mode === 'end' && stepIn === 'complete' && !qlVuot && opts.giuKetThuc !== 'xong') throw badRequest('Kết thúc PA cần Head duyệt, tải lại trang.');
  const khepNgay = xinKetThuc && (opts.giuKetThuc ? opts.giuKetThuc === 'xong' : qlVuot);
  if (khepNgay) { mode = 'end'; stepIn = 'complete'; }
  if (batBuoc && !lanCuoi && !khepNgay) {
    const cam = input.decision !== undefined ? input.decision === 'replace' : mode === 'end';
    /* N273 c18: kết thúc sớm PA quy chế chỉ ở thẻ PA — Head cũng không vượt ở đây (Thay vẫn vượt được, RKC-2c). */
    if (input.decision === 'end') throw badRequest('Kết thúc PA sớm ở thẻ PA — bấm "Kết thúc sớm…".');
    if (cam && !qlVuot) throw badRequest('PA theo quy chế — không thay ở đây: chọn "Xin ý kiến" để đề xuất; kết thúc sớm: "Kết thúc sớm…" ở thẻ PA.');
    if (cam) canXacNhan('PA theo quy chế — luật không thay / kết thúc sớm ở form Kết quả. Vẫn lưu?', undefined, 'Vẫn lưu kết quả');
  }

  /*
   * TAB THEO DÕI không hỏi bước tiếp theo: ghi xong là lưu, phương án chạy tiếp một chu kỳ
   * mới. Đó là cả điểm của việc tách hai tab.
   */
  let nextStep = chayTiep ? 'continue' : lanCuoi ? 'complete' : mode === 'end' ? (stepIn ?? '') : (stepIn === 'adjust' || stepIn === 'xin_ket_thuc' ? stepIn : 'continue');
  let completedOn: string | null = null;

  if (lanCuoi) {
    /* K3-13: "Chưa đủ dữ liệu" ở lần cuối được, kèm lý do — PA khép, không vào hiệu quả. */
    completedOn = observedOn;
    if (!canEndWithOutcome(input.outcome) && !String(input.decisionNote ?? '').trim()) {
      throw badRequest('"Chưa đủ dữ liệu" ở lần ghi cuối thì ghi Lý do.');   // T7 (PR-MTa): không tối thiểu ký tự
    }
  } else if (mode === 'end') {
    /* PR-S2 (Q2): Chưa đủ dữ liệu vẫn không Kết thúc suông, nhưng THAY được (`endStepsFor('insufficient')` = ['propose']). */
    /* RKC-2c ①: GV giữ luật (câu chỉ đường "Xin hỗ trợ Quản lý"); Quản lý vượt được — hỏi một câu nêu luật. */
    const allowed = stepsForMode('end', input.outcome);
    const traiLuat = !khepNgay && ((!canEndWithOutcome(input.outcome) && nextStep !== 'propose') || !(allowed as readonly string[]).includes(nextStep));
    if (traiLuat && !qlVuot) {
      if (!canEndWithOutcome(input.outcome) && nextStep !== 'propose') {
        throw badRequest('"Chưa đủ dữ liệu" thì chưa kết thúc phương án được — chọn Tiếp tục, Điều chỉnh hoặc Thay PA; cần kết thúc thì nhờ Head.');
      }
      throw badRequest(
        `Kết quả "${outcomeLabelFor(input.outcome)}" chỉ kết thúc được bằng: `
        + allowed.map((x) => NEXT_STEP_LABEL[x]).join(' · ') + ' — cần kết thúc khác thì nhờ Head.',
      );
    }
    if (traiLuat) canXacNhan('Kết quả "{x}" — luật chưa cho kết thúc PA theo cách này. Vẫn lưu?', { x: outcomeLabelFor(input.outcome) }, 'Vẫn lưu kết quả');
    completedOn = input.completedOn ?? observedOn;
    if (!isIsoDate(completedOn)) throw badRequest('Ngày hoàn thành không hợp lệ.');
    if (completedOn > demoToday()) throw badRequest('Không ghi được ngày hoàn thành ở tương lai.');
    if (nextStep === 'propose' && !input.newPlan?.kind) {
      throw badRequest('Chọn "Thay PA" thì phải nói rõ phương án mới là gì.');
    }
  }
  /*
   * PR-S2: VÌ SAO ĐỔI là điều luật bắt buộc audit (rulebook §18.2 điểm 2). Điều chỉnh và Thay phải có lý do.
   * Kiểm SAU các lỗi của `mode === 'end'` để câu "phương án mới là gì" vẫn báo trước (phép kiểm [9.1]).
   */
  const decisionNote = String(input.decisionNote ?? '').trim() || null;
  if ((nextStep === 'adjust' || nextStep === 'propose') && !decisionNote) {
    throw badRequest('Điều chỉnh hoặc thay phương án thì phải ghi Lý do.');   // T7 (PR-MTa): không tối thiểu ký tự
  }
  if (xinKetThuc && (decisionNote ?? '').length < LY_DO_KET_THUC_PA_TOI_THIEU) throw loi(400, 'Ghi lý do kết thúc PA, ít nhất {n} ký tự.', { n: LY_DO_KET_THUC_PA_TOI_THIEU });
  /* PR-DUYET (T64): câu hỏi gửi Quản lý là nội dung của thẻ Xin ý kiến — bắt buộc. */
  if (nextStep === 'ask_manager' && (decisionNote ?? '').length < CHU_TOI_THIEU_CASE) {
    throw loi(400, 'Xin ý kiến thì ghi rõ cần Head giúp gì, ít nhất {n} ký tự.', { n: CHU_TOI_THIEU_CASE });
  }
  /* T13: thay sang PA đề xuất "Khác" — báo thiếu Ghi rõ TRƯỚC khi ghi gì (`recordIntervention` kiểm lại lần nữa). */
  if (nextStep === 'propose' && input.newPlan?.kind === 'other_proposal') {
    const sai = kiemTenPa(input.newPlan.ghiRoKhac ?? input.ghiRoKhac, opts.tenPaCu);
    if (sai) throw loi(400, 'PA đề xuất "Khác": {loi}.', { loi: sai });
  }
  /* PR-LT2b: lần ghi cuối của PA GIỮ Mini Test = ghi Mini Test (một bài cho cả bộ). PA khác của bộ không đòi (Đợt 11 · Việc 7). Kiểm TRƯỚC khi ghi gì. */
  const mtCho = iv.kind === 'bo_tro_mien_phi' && lanCuoi
    ? conn.prepare(`SELECT m.*, ${PA_GIU_MINI_TEST('m.nhom_bo_tro')} AS pa_giu, ${BO_CON_PA_CHAY('m.nhom_bo_tro', '?3')} AS con_pa FROM mini_test m WHERE nhom_bo_tro = ?1 AND student_id = ?2 AND ${MINI_TEST_CHO_SQL()}`).get(iv.nhom_bo_tro, c.eff_student_id, interventionId) as any : null;   // rà #2531: đúng HV
  const khongLam = String(input.miniTest?.khongLam ?? '').trim();
  /* Kết thúc sớm mà bộ còn PA chạy: không đòi, không bỏ bài — PA còn lại giữ Mini Test. Có điểm thật thì vẫn ghi; Sửa lần ghi cũ đã "Không làm" thì giữ như cũ. */
  const mtChuyen = ketThucSom && !!mtCho?.con_pa && (!input.miniTest || (!!khongLam && !opts.boQuaKy));
  const mtDong = mtCho && !mtChuyen && (input.miniTest || mtCho.pa_giu === interventionId) ? mtCho : null;
  if (khongLam && !ketThucSom) throw badRequest('"Không làm Mini Test" chỉ khi kết thúc PA sớm (HV vắng không bù / Head kết thúc).');
  if (khongLam.length > 500) throw loi(400, 'Lý do không làm Mini Test tối đa {n} ký tự.', { n: 500 });
  /* Rà chặn cứng ⑧: HV học đủ buổi mà vắng Mini Test → chỉ lối "Xếp bù tuần sau" (N131 ②). */
  if (mtDong && !input.miniTest) throw badRequest('Kết quả cuối của bổ trợ miễn phí thì nhập Mini Test (số câu đúng / tổng và ngày làm). HV vắng Mini Test → "Xếp bù tuần sau"; kết thúc sớm → "Không làm Mini Test" + lý do.');
  const mtGhi = mtDong && !khongLam ? kiemMiniTest(mtDong, input.miniTest!) : null;
  const kq = chuKetQuaTuan(p, iv, c, input, !!opts.giuCu);
  const { remainingIssue, soBuoiTuan, buoiDuKien } = kq;
  const metrics = gopMetrics(input.metrics === undefined ? opts.diemCu ?? null : kq.metrics, kq.bai ?? docNhapKetQua(iv.nhap_ket_qua)?.bai ?? []);
  const nguoiDay = input.nguoiDay === undefined && opts.nguoiDayCu ? opts.nguoiDayCu : kq.nguoiDay;
  /* Rà #1862: sửa lần ghi chưa có dòng Tutor (trước OV-12h) mà không gửi dòng → giữ như cũ, không đòi dòng (như Sửa chữ). */
  const buoi = opts.giuCu || (input.buoi === undefined && opts.buoiTruoc && !opts.buoiTruoc.length) ? null
    : buoiTutorCua(iv, soBuoiTuan, input.buoi, opts.buoiTruoc);
  /* Điều chỉnh: chuẩn hoá TRƯỚC giao dịch; sai thì không ghi gì. Số buổi mới ≥ đã dạy SAU tuần này. */
  const adjustPatch = nextStep === 'adjust'
    ? chuanHoaDieuChinh(p, iv, input.adjust, observedOn, daDayCua(interventionId) + (soBuoiTuan ?? 0)) : null;
  const nhap = opts.khongTraCase ? null : docNhapKetQua(iv.nhap_ket_qua);   // Sửa lần ghi cũ: nháp là của kỳ đang chạy
  const tiepTuc = input.decision === 'keep' && nextStep === 'continue' && !chayTiep ? noiDungTiepTuc(iv, input.noiDung ?? nhap?.noiDung) : null;
  if (input.deXuatPa) {
    /* Câu nói đúng vì sao: lần ghi cuối thì PA khép (không còn gì để đổi); còn lại chỉ đi cùng Giữ nguyên. */
    if (lanCuoi) throw badRequest('Đây là lần ghi kết quả cuối — PA kết thúc, không đề xuất PA khác.');
    if (nextStep !== 'continue') throw badRequest('Đề xuất PA khác chỉ đi cùng quyết định Tiếp tục — PA hiện tại chạy tới khi Head duyệt.');
    kiemTruocDoiPa(p, iv, input.deXuatPa);
  }

  const khepPa = nextStep === 'complete' || nextStep === 'propose';
  const coTheKetThuc = () => conn.prepare(`SELECT 1 FROM yeu_cau_duyet WHERE trang_thai = 'cho' AND loai = 'ket_thuc_pa' AND doi_tuong_loai = 'intervention' AND doi_tuong_id = ?`).get(interventionId);
  docKhiMo([() => docKyNhap(interventionId), () => loadCase(iv.case_id), ...(khepPa ? [coTheKetThuc] : [])]);
  const themPaMoi = (np: PaMoiVao, traGon?: true) => recordIntervention(p, iv.case_id, {
    thayThe: true, kind: np.kind, description: np.description ?? null,
    performerSelf: np.performerSelf ?? false, performerUserId: np.performerUserId ?? null, performerName: np.performerName ?? null,
    status: 'started', startedDate: observedOn, rescheduleTarget: np.rescheduleTarget ?? null, ghiRoKhac: np.ghiRoKhac ?? input.ghiRoKhac ?? null, soBuoi: np.soBuoi,
  }, { tenPaCu: opts.tenPaCu, khongTraCase: traGon });
  return tx(() => {
    /* Sửa sang lựa chọn khác: thẻ của chính lần ghi đó đóng TRƯỚC, để nhánh khép PA không ghi nó là "PA đã kết thúc" (lý do ấy cho thẻ sống lại khi bỏ lần khép). */
    if (opts.theRieng && nextStep !== (opts.giuYeuCau === 'ket_thuc_pa' ? 'xin_ket_thuc' : 'ask_manager')) {
      chotYeuCau(conn, { loai: opts.giuYeuCau as 'ket_thuc_pa' | 'xin_y_kien', doiTuongLoai: 'intervention', doiTuongId: interventionId }, 'tu_dong',
        { nguoiDuyet: p.userId, lyDo: opts.giuYeuCau === 'ket_thuc_pa' ? 'Giáo viên sửa kết quả — bỏ Kết thúc PA' : 'Giáo viên sửa kết quả — bỏ Xin ý kiến' });
    }
    if (theoDoi) kiemLucCase(iv.case_id, theoDoi.luc);
    if (!opts.khongTraCase) kiemKyVaNhap(interventionId, input.ky, input.nhapCoSo, { outcome: input.outcome, note, bai: kq.bai ?? undefined, noiDung: input.noiDung }, input.tuLuoi === true);
    const cycleNo = iv.cycle_no ?? 1;
    const cycleDue = iv.action_due ?? iv.followup_due ?? null;
    /* Cập nhật SAU hạn vẫn ghi đúng là trễ — không reset để che. */
    const late = cycleDue !== null && observedOn > cycleDue ? 1 : 0;

    const fInfo = conn
      .prepare(
        `INSERT INTO case_followups (case_id, intervention_id, observed_on, observer_user_id,
                                     outcome, note, evidence_attempt_id,
                                     next_step, cycle_no, cycle_due, late, metrics,
                                     remaining_issue, decision_note, created_at, phu_trach_user_id, phu_trach_ten, so_buoi, buoi_du_kien, mini_test_id)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      )
      .run(iv.case_id, interventionId, observedOn, p.userId,
           input.outcome, note, input.evidenceAttemptId ?? null,
           nextStep, cycleNo, cycleDue, late, metrics,
           remainingIssue, decisionNote, nowIso(), nguoiDay?.userId ?? null, nguoiDay?.name ?? null, soBuoiTuan, buoiDuKien, mtDong?.id ?? null);
    const followupId = Number(fInfo.lastInsertRowid);
    ghiBuoiTutor(conn, p, followupId, buoi, c.class_id ?? null, opts.buoiTruoc ?? []);

    /*
     * PR-Form: CHỈ CHUẨN HOÁ VÀ GHI ĐÈ KHI BODY THẬT SỰ GỬI MỘT TRONG BA TRƯỜNG NGƯỜI THỰC HIỆN. Trước đây
     * `performer_name = COALESCE(?, performer_name)` giữ tên cũ khi chỉ gửi `performerUserId` — kết quả là CẢ HAI cột
     * cùng có giá trị, phá luật "chỉ một trong hai" (Q5). Nay không gửi gì thì giữ nguyên cả hai cột đúng như cũ.
     */
    const nguoiGuiLen = coNguoiPa(iv.kind) && (input.performerSelf || input.performerUserId != null || (input.performerName ?? '').trim())   // PR-PA: Tự học không người
      ? chuanHoaNguoiThucHien(p, input, { nhom: 'giao_vien', batBuoc: false })
      : null;
    const performerUserId = nguoiGuiLen ? nguoiGuiLen.userId : iv.performer_user_id;
    const performerNameToSave = nguoiGuiLen ? nguoiGuiLen.name : iv.performer_name;
    let created: number | null = null;

    if (nextStep === 'complete') {
      /* Khép lại vì ĐÃ XONG — khác hẳn khép lại vì bị thay thế. */
      conn
        .prepare(
          `UPDATE case_interventions
              SET status = 'completed', completed_date = ?, closed_reason = ?,
                  started_date = COALESCE(started_date, cycle_started_on, ?),
                  performer_user_id = ?, performer_name = ?,
                  updated_at = ?
            WHERE id = ?`,
        )
        .run(completedOn, ketThucSom ? 'ket_thuc_som' : lanCuoi && !gvCuCuoi ? 'het_moc' : 'done', completedOn, performerUserId ?? null, performerNameToSave ?? null,
             nowIso(), interventionId);
    } else if (nextStep === 'monitor' || nextStep === 'continue' || nextStep === 'adjust' || nextStep === 'ask_manager' || nextStep === 'xin_ket_thuc') {
      /*
       * MỞ CHU KỲ MỚI trên CHÍNH phương án này. Không tạo một phương án thứ hai giống hệt:
       * đó vẫn là cùng một việc, chỉ là làm tiếp thêm một vòng nữa.
       *
       * HẠN GHI KẾT QUẢ (OV-12a, N469): hạn CỐ ĐỊNH theo lịch kỳ của PA (`hanKe`) — ghi sớm / muộn đều khép kỳ đang đòi, ghi bù
       * khép mọi kỳ đã qua, ghi thêm khi kỳ đang đòi chưa bắt đầu thì giữ hạn. Ghi đúng ngày hạn → hạn kỳ sau, không phải hôm nay.
       *
       * MỐC giữ nguyên (PR-SOS Q28-4: không còn "dự kiến kết thúc" mặc định — PA thường luôn NULL, PA quy chế giữ mốc quy chế).
       *
       * PR-DUYET (T64, K3-11): "Xin hỗ trợ QL" lưu y như Giữ nguyên — PA KHÔNG dừng, không mất mốc (T22) — rồi gửi câu hỏi
       * thành thẻ Xin ý kiến (ngay dưới). Trước đây PA dừng hẳn chờ Quản lý.
       */
      const nextDue = hanKeSauGhi(iv, observedOn);
      conn
        .prepare(
          `UPDATE case_interventions
              SET status = 'started', cycle_no = ?, cycle_started_on = ?, action_due = ${HAN_KQ_NGOAI_TAM()},
                  started_date = COALESCE(started_date, cycle_started_on, ?),   -- OV-12a: ngày bắt đầu = gốc lịch kỳ, không lấy ngày ghi
                  performer_user_id = ?, performer_name = ?,
                  updated_at = ?
            WHERE id = ?`,
        )
        .run(cycleNo + 1, observedOn, nextDue, observedOn,
             performerUserId ?? null, performerNameToSave ?? null, nowIso(), interventionId);
      /* PR-S2 (S2): Điều chỉnh = cùng PA, đợt mới như Giữ nguyên, rồi đưa bản mới vào và ghi MỘT dòng lịch sử (bản cũ là `iv`). */
      if (nextStep === 'adjust') {
        apDungDieuChinh(iv, adjustPatch!, { followupId, actorUserId: p.userId, reason: decisionNote!, on: observedOn });
      }
      if (tiepTuc) apDungDieuChinh(iv, { ...tiepTuc, performerUserId: performerUserId ?? null, performerName: performerNameToSave ?? null }, { followupId, actorUserId: p.userId, reason: LY_DO_TIEP_TUC, on: observedOn, source: 'tiep_tuc' });
      datKy4Tuan(conn, interventionId, iv.kind, iv.started_date ?? iv.cycle_started_on ?? observedOn, nextStep === 'adjust' ? adjustPatch!.soBuoi : iv.so_buoi);
    } else if (nextStep === 'propose') {
      /*
       * PHƯƠNG ÁN CŨ ĐƯỢC THAY, KHÔNG PHẢI ĐÃ THÀNH CÔNG. Ghi rõ lý do "Được thay thế" và
       * nối sang phương án mới, để lịch sử không đọc thành "đã hoàn thành tốt đẹp".
       */
      themPaMoi(input.newPlan!);
      created = (conn
        .prepare('SELECT id FROM case_interventions WHERE case_id = ? ORDER BY id DESC LIMIT 1')
        .get(iv.case_id) as any)?.id ?? null;
      conn
        .prepare(
          `UPDATE case_interventions
              SET status = 'completed', completed_date = ?, closed_reason = 'superseded',
                  superseded_by = ?, updated_at = ?
            WHERE id = ?`,
        )
        .run(completedOn ?? observedOn, created, nowIso(), interventionId);
    }
    if (input.deXuatPa) ghiDoiPa(p, interventionId, input.deXuatPa, followupId);
    if (khepPa && coTheKetThuc()) dongTheKetThuc(conn, interventionId, p.userId);
    /* Head sửa hộ lần ghi mà thẻ đã rút: không gửi lại thẻ đứng tên Head. */
    if (nextStep === 'xin_ket_thuc' && !(qlVuot && opts.giuKetThuc === 'xin' && !opts.giuYeuCau)) guiKetThucPa(conn, iv, c, { nguoiXin: p.userId, lyDo: decisionNote!, followupId, ngay: observedOn, khongNoi: opts.giuYeuCau === 'ket_thuc_pa' });
    if (nextStep === 'ask_manager') {
      const doiTuong = { loai: 'xin_y_kien' as const, doiTuongLoai: 'intervention', doiTuongId: interventionId };
      /* Lần 1 còn chờ (một thẻ chờ cho mỗi PA): KHÔNG ném lỗi — kết quả tuần đã lưu; câu hỏi mới nối vào thẻ đang chờ + báo lại QL. */
      const moi = taoYeuCau(conn, {
        ...doiTuong, hocVienId: c.eff_student_id, lopId: c.class_id ?? null, nguoiXin: p.userId,
        lyDo: decisionNote, duLieu: { followupId },
      });
      if (moi === null && opts.giuYeuCau !== 'xin_y_kien') boSungYeuCau(conn, doiTuong, { lyDo: decisionNote, duLieu: { followupId }, ngay: observedOn });
    }

    dongBoTrangThaiCase(iv.case_id);
    /* Đợt 11 · Việc 7 (N331): kết quả PA này không chép sang môn khác. PA khép khi Mini Test của bộ đã đạt → Case của nó hoàn thành như lúc ghi Mini Test. */
    if (!mtDong && nextStep === 'complete' && iv.kind === 'bo_tro_mien_phi' && iv.nhom_bo_tro) hoanThanhCaseMiniTestDaDat(conn, p, iv, c.eff_student_id, observedOn, input.outcome);
    if (mtDong && mtGhi) ghiMiniTestTrongTx(conn, p, mtDong, mtGhi, input.outcome);
    else if (mtDong && khongLam) khongLamMiniTestTrongTx(conn, p, mtDong, khongLam, observedOn);   // N131 PR-2 · OV-11c: Case theo mức GV chọn

    ghiHanhTrinh({
      studentId: c.eff_student_id, cycleId: c.eff_cycle_id,
      eventType: 'followup', eventDate: observedOn,
      title: `Kết quả sau hỗ trợ: ${outcomeLabelFor(input.outcome)}`,
      detail: chiTietKetQua(iv, nextStep, note, decisionNote, remainingIssue),
      refTable: 'case_followups', refId: followupId, createdBy: p.userId,
      dedupKey: `followup:${followupId}`,
    });
    ghiNhatKy({
      actorUserId: p.userId, action: 'case.result.update',
      entityType: 'case_intervention', entityId: interventionId,
      entityLabel: iv.description ?? iv.kind,
      after: { outcome: input.outcome, mode, nextStep, late: !!late, cycleNo, remainingIssue, decisionNote, adjust: adjustPatch, ...(cuoi ? { cuoi } : {}) },
    });
    /* NHAP-KQ-PA: chốt kết quả kỳ này → bỏ nháp (Sửa lần ghi cũ — `khongTraCase` — không đụng nháp của kỳ đang chạy). */
    if (!opts.khongTraCase) conn.prepare('UPDATE case_interventions SET nhap_ket_qua = NULL WHERE id = ? AND nhap_ket_qua IS NOT NULL').run(interventionId);
    /*
     * N71: lần ghi cuối của GV cũ — PA khép (ở trên). Case hoàn thành CHỈ khi Case GV báo (`teacher_report`, không SOS / quy chế) VÀ PA này là PA cuối còn mở VÀ kết quả
     * có mức Case mặc định (`mucCaseTuKetQuaPa`, như form Chốt Case); còn lại Case + PA khác để chủ Case. Đóng thì báo chủ Case mới.
     */
    if (cuoi) {
      const { g } = chupKhac(conn, dongDiKem(c.eff_student_id, iv.case_id, interventionId, chayTiep), () => {
        if (cuoi.ket === 'ket_thuc') { closeCaseOutcome(p, iv.case_id, { outcome: cuoi.muc, note, closedOn: observedOn }, { lanGhi: followupId }); return; }
        suaCaseGoc(p, iv.case_id, { [sosCaseState(iv.case_id).laMt ? 'observation' : 'summary']: cuoi.moTa, nhom: cuoi.nhom }, { khongTraCase: true });
        if (!dotMoi) { themPaMoi(cuoi.paMoi, true); return; }
        const moc = keoMoc(docPaTheoId(interventionId), mocDotToi(iv));
        conn.prepare(`UPDATE case_interventions SET action_due = ${HAN_KQ_NGOAI_TAM()} WHERE id = ?`).run(hanKeSauGhi({ ...iv, followup_due: moc }, observedOn), interventionId);
        if (dotMoi.description !== (iv.description ?? null) || dotMoi.performerUserId !== (iv.performer_user_id ?? null) || dotMoi.performerName !== (iv.performer_name ?? null)) {
          apDungDieuChinh(iv, { ...dotMoi, followupDue: moc, soBuoi: iv.so_buoi ?? null, startedDate: iv.started_date ?? null },
            { followupId, actorUserId: p.userId, reason: LY_DO_TIEP_TUC, on: observedOn, source: 'tiep_tuc' });
        }
      });
      luuGhiDao(conn, { loai: 'ket_qua_cuoi', bang: 'case_interventions', id: interventionId, nguoi: p.userId, ghi: g });
    }
    const mucDong = gvCuCuoi && !cuoi ? gvCuDongCase(c, iv.case_id, interventionId, input.outcome) as CaseOutcome | null : null;
    if (mucDong) {
      closeCaseOutcome(p, iv.case_id, { outcome: mucDong, note, closedOn: observedOn }, { gvCu: true });
      if (c.owner_user_id && c.owner_user_id !== p.userId) {
        notify({ nhom: 'biet' /* chủ SP 11/12: việc mình phụ trách đã hoàn thành */, userId: c.owner_user_id, kind: 'case_dong_gv', title: `${p.fullName} ghi kết quả cuối, Case ${caseTitleOf(c)} đã hoàn thành`,
          entityType: 'sos_case', entityId: iv.case_id, dedupKey: `case_dong_gv_cu:${iv.case_id}` });
      }
    }
    return opts.khongTraCase ? null : caseDetail(p, iv.case_id);
  });
}

/**
 * NHAP-KQ-PA: nháp Ghi kết quả PA lưu trên máy chủ — KHÔNG phải kết quả: việc, hạn, sổ nghĩa vụ không đổi. TU7 (TU2-1): giữ cả phần Tutor — a (`soBuoi`),
 * b (`buoiDuKien`), dòng Tutor (`buoi`); khoá chỉ có khi đã gõ (nháp cũ / PA khác giữ đúng JSON cũ).
 */
export type NhapKetQuaPa = { outcome: string; note: string; luc: string; boiId: number; boi: string; soBuoi?: number | null; buoiDuKien?: number | null; buoi?: BuoiTutor[]; /** Đợt 39b */ bai?: DongBai[]; /** Nội dung cho đợt tới; chỉ có khi khác nội dung PA. */ noiDung?: string; /** Đợt 39b-5: Quyết định và các ô đi kèm. */ quyetDinh?: NhapQd };
export const docNhapKetQua = (v: unknown): NhapKetQuaPa | null => {
  if (typeof v !== 'string' || !v) return null;
  try { return JSON.parse(v) as NhapKetQuaPa; } catch { return null; }
};

const CAU_DA_CHOT = 'Kết quả kỳ này đã được lưu — tải lại để xem, cần đổi thì bấm Sửa';   // không dấu chấm: chân nối ". Chữ đang gõ vẫn giữ."
const CAU_NHAP_MOI = 'Có bản nháp mới hơn — bản của bạn chưa lưu.';
/** T1 (rà #1872): lưới chỉ ghi a / b + một Tutor + Nội dung — nháp có hơn (ghi ở form đầy đủ) thì không để lưới ghi đè làm mất dòng / 3 nút / đánh giá. */
function chanLuoiDeNhap(cu: NhapKetQuaPa | null, tuLuoi: boolean): void {
  if (tuLuoi && cu && !nhapGonLuoi(cu.buoi)) throw conflict('Nháp có nhiều dòng Tutor hoặc đánh giá — Mở đầy đủ để ghi tiếp', { moDay: true, nhap: cu });
}
const kiemKy = (v: unknown) => { if (v !== undefined && !Number.isInteger(v)) throw badRequest('Kỳ không hợp lệ.'); };
const kiemCoSo = (v: unknown) => { if (v !== undefined && v !== null && typeof v !== 'string') throw badRequest('Bản gốc của nháp không hợp lệ.'); };
const khep = (iv: any) => iv.status === 'completed' || iv.status === 'cancelled';

/**
 * AUDIT-1454 (N03): chốt kết quả — gọi TRONG giao dịch của `updateResult`, đọc lại PA (phiên khác có thể vừa ghi). Kỳ khác / PA đã khép = kết quả kỳ này đã lưu
 * (gửi lại, tab cũ) → 409, không ghi lần hai. Nháp máy chủ khác bản form đã đọc mà khác chữ đang chốt → 409 kèm bản mới (không xoá chữ phiên khác im lặng).
 */
const docKyNhap = (id: number) => db().prepare('SELECT cycle_no, status, nhap_ket_qua, kind, description FROM case_interventions WHERE id = ?').get(id) as any;
function kiemKyVaNhap(interventionId: number, ky: unknown, coSo: unknown, dang: { outcome: string; note: string; bai?: DongBai[]; noiDung?: unknown }, tuLuoi = false): void {
  if (ky === undefined && coSo === undefined) return;
  kiemKy(ky); kiemCoSo(coSo);
  const hien = docKyNhap(interventionId);
  if (ky !== undefined && (khep(hien) || (hien.cycle_no ?? 1) !== ky)) throw conflict(CAU_DA_CHOT, { daChot: true });
  const cu = docNhapKetQua(hien.nhap_ket_qua);
  chanLuoiDeNhap(cu, tuLuoi);
  if (coSo === undefined || !cu || cu.luc === coSo) return;
  if (cu.outcome === dang.outcome && nhanXetGon(cu.note) === dang.note && (!dang.bai || JSON.stringify(cu.bai ?? []) === JSON.stringify(dang.bai))
    && (typeof dang.noiDung !== 'string' || giongMau(cu.noiDung ?? moTaPa(hien), dang.noiDung, MAU_NOI_DUNG_PA)) && !cu.quyetDinh) return;   // nháp mới đúng bằng chữ đang chốt: không mất gì
  throw conflict(CAU_NHAP_MOI, { nhapMoi: cu });
}

/**
 * NHAP-KQ-PA (chủ SP 13/11): GV lưu tạm nhận xét + mức của kỳ đang chạy (vd sau mỗi buổi), chốt sau bằng "Lưu". Không bắt đủ ô; mỗi lần đè bản cũ
 * + một dòng nhật ký. Quyền = quyền ghi kết quả PA (`kiemQuyenPa`). Cả hai ô trống = bỏ nháp. Trả `{ nhap }` (không trả cả Case — đọc ít).
 *
 * AUDIT-1454 (N01, N03): đọc, so, ghi + nhật ký trong MỘT giao dịch. `ky` = kỳ form đang mở (kỳ đã chốt → 409 `daChot`, nháp không sống lại sang kỳ sau);
 * `coSo` = `luc` nháp form đã đọc (null = không có) — khác bản đang có → 409 `nhapMoi` (bản mới, hoặc null nếu đã bị xoá), không đè. Gửi lại đúng chữ
 * đang có (mất phản hồi, hai tab) = đã lưu, không ghi thêm. `luc` tăng ngặt nên dùng được làm bản gốc.
 */
export function luuNhapKetQua(p: Principal, interventionId: number, input: { outcome?: unknown; note?: unknown; ky?: unknown; coSo?: unknown;
  soBuoi?: unknown; buoiDuKien?: unknown; buoi?: unknown; bai?: unknown; noiDung?: unknown; quyetDinh?: unknown; tuLuoi?: unknown }): { nhap: NhapKetQuaPa | null } {
  const conn = db();
  const outcome = typeof input.outcome === 'string' ? input.outcome : '';
  if (outcome && !(FOLLOWUP_OUTCOMES as readonly string[]).includes(outcome)) throw badRequest('Kết quả không hợp lệ với loại Case này.');
  const note = typeof input.note === 'string' ? input.note.trim() : '';
  if (vuotTran(note, TRAN_CHU.ketQuaPa)) throw loi(400, '{ten}: Tối đa {toiDa} ký tự (đang có {n}).', { ten: 'Nhận xét', toiDa: TRAN_CHU.ketQuaPa, n: note.length });
  kiemKy(input.ky); kiemCoSo(input.coSo);
  const tutor = phanTutorNhap(input);
  const baiGui = input.bai === undefined ? null : baiTuThan(input.bai);
  const ndGui = typeof input.noiDung === 'string' ? gonMau(input.noiDung, MAU_NOI_DUNG_PA) : null;
  if (ndGui && vuotTran(ndGui, TRAN_CHU.noiDungPa)) throw loi(400, '{ten}: Tối đa {toiDa} ký tự (đang có {n}).', { ten: 'Nội dung', toiDa: TRAN_CHU.noiDungPa, n: ndGui.length });
  const qdGui = input.quyetDinh === undefined ? undefined : docNhapQd(input.quyetDinh), qua = nhapQdQuaTran(qdGui ?? null);
  if (qua) throw loi(400, '{ten}: Tối đa {toiDa} ký tự (đang có {n}).', { ten: qua[0], toiDa: qua[1], n: qua[2] });
  return tx(() => {
    const iv = conn.prepare('SELECT * FROM case_interventions WHERE id = ?').get(interventionId) as any;
    if (!iv) throw notFound('Không tìm thấy phương án.');
    kiemQuyenPa(p, iv, loadCase(iv.case_id));
    /* Form có kỳ (web mới): PA khép / kỳ khác = kết quả đã lưu ở phiên khác → 409 daChot (web không mời Thử lại). Không kỳ: câu cũ. */
    if (input.ky !== undefined && (khep(iv) || (iv.cycle_no ?? 1) !== input.ky)) throw conflict(CAU_DA_CHOT, { daChot: true });
    if (khep(iv)) throw badRequest('Phương án này đã khép — không lưu nháp được.');
    const cu = docNhapKetQua(iv.nhap_ket_qua);
    chanLuoiDeNhap(cu, input.tuLuoi === true);
    const bai = baiGui ?? cu?.bai ?? [];   // không gửi (web cũ, lưới): giữ dòng bài đang có
    const noiDung = ndGui === null ? cu?.noiDung ?? '' : giongMau(moTaPa(iv), ndGui, MAU_NOI_DUNG_PA) ? '' : ndGui;
    const quyetDinh = qdGui === undefined ? cu?.quyetDinh ?? null : qdGui;   // không gửi (web cũ, lưới): giữ
    const trong = !outcome && !note && !Object.keys(tutor).length && !bai.length && !noiDung && !quyetDinh;
    if (cu ? noiDungNhap(cu) === noiDungNhap({ outcome, note, ...tutor, bai, noiDung, quyetDinh: quyetDinh ?? undefined }) : trong) return { nhap: cu };
    if (input.coSo !== undefined && (cu?.luc ?? null) !== input.coSo) throw conflict(CAU_NHAP_MOI, { nhapMoi: cu });
    let luc = nowIso();
    if (cu && luc <= cu.luc) luc = new Date(Date.parse(cu.luc) + 1).toISOString();   // cùng mili-giây / đồng hồ lệch: bản gốc vẫn khác nhau
    const nhap: NhapKetQuaPa | null = trong ? null : { outcome, note, luc, boiId: p.userId, boi: p.fullName, ...tutor, ...(bai.length ? { bai } : {}), ...(noiDung ? { noiDung } : {}), ...(quyetDinh ? { quyetDinh } : {}) };
    conn.prepare('UPDATE case_interventions SET nhap_ket_qua = ? WHERE id = ?').run(nhap ? JSON.stringify(nhap) : null, interventionId);
    writeAudit({
      actorUserId: p.userId, action: nhap ? 'case.result.draft' : 'case.result.draft_clear',
      entityType: 'case_intervention', entityId: interventionId, entityLabel: iv.description ?? iv.kind,
      before: cu, after: nhap,
    });
    return { nhap };
  });
}

/** Nháp so bằng nội dung (không so người / lúc): trùng = đã lưu, không ghi thêm. */
const noiDungNhap = (n: Partial<NhapKetQuaPa>) => JSON.stringify([n.outcome ?? '', n.note ?? '', n.soBuoi ?? null, n.buoiDuKien ?? null, n.buoi ?? [], n.bai ?? [], n.noiDung ?? '', n.quyetDinh ?? null]);
const nguyenTu = (v: unknown, tu: number, den: number) => v == null || (Number.isInteger(v) && (v as number) >= tu && (v as number) <= den);
/** TU7: phần Tutor của nháp — KHÔNG bắt đủ (nháp giữa kỳ), chỉ kiểm kiểu + trần (cùng trần lúc chốt: tên ≤ 100, chữ ≤ 1000, ≤ 60 buổi). Trả khoá có giá trị. */
function phanTutorNhap(input: { soBuoi?: unknown; buoiDuKien?: unknown; buoi?: unknown }): Pick<NhapKetQuaPa, 'soBuoi' | 'buoiDuKien' | 'buoi'> {
  const so = (v: unknown, tu: number, ten: string) => {
    if (v === undefined || v === null || v === '') return null;
    if (!nguyenTu(v, tu, SO_BUOI_TOI_DA)) throw loi(400, '{ten}: số nguyên từ {tu} đến {den}, hoặc để trống.', { ten, tu, den: SO_BUOI_TOI_DA });
    return v as number;
  };
  const soBuoi = so(input.soBuoi, 0, 'Số buổi đã học');
  const buoiDuKien = so(input.buoiDuKien, 1, 'Số buổi dự kiến');
  if (input.buoi != null && (!Array.isArray(input.buoi) || input.buoi.length > SO_BUOI_TOI_DA)) throw badRequest('Dòng Tutor của nháp không hợp lệ.');
  const buoi = ((input.buoi ?? []) as any[]).map((b, i): BuoiTutor => {
    const x = i + 1;
    const chu = (v: unknown, toiDa: number) => {
      if (v != null && typeof v !== 'string') throw loi(400, 'Nháp · dòng Tutor {x}: chữ không hợp lệ.', { x });
      const s = String(v ?? '').trim();
      if (s.length > toiDa) throw loi(400, 'Nháp · dòng Tutor {x}: tối đa {toiDa} ký tự.', { x, toiDa });
      return s;
    };
    if (!b || typeof b !== 'object' || ![b.tutorId, b.gvId].every((v) => nguyenTu(v, 1, Number.MAX_SAFE_INTEGER)) || !nguyenTu(b.soBuoi, 1, SO_BUOI_TOI_DA)
      || !nguyenTu(b.danhGia, 1, 5) || TIEU_CHI_TUTOR.some(({ k }) => b[k] != null && typeof b[k] !== 'boolean')
      || (b.hinhThuc != null && b.hinhThuc !== 'offline' && b.hinhThuc !== 'online')) throw loi(400, 'Nháp · dòng Tutor {x} không hợp lệ.', { x });
    return {
      tutorId: b.tutorId ?? null, gvId: b.gvId ?? null, soBuoi: b.soBuoi ?? null, tutor: chu(b.tutor, 100), nhanXet: chu(b.nhanXet, 1000),
      hinhThuc: b.hinhThuc ?? null, chuanBi: b.chuanBi ?? null, taiLieu: b.taiLieu ?? null, feedbackGv: b.feedbackGv ?? null, danhGia: b.danhGia ?? null,
      nhanXetTutor: chu(b.nhanXetTutor, TRAN_CHU_DAI) || null,
    };
  });
  return { ...(soBuoi != null ? { soBuoi } : {}), ...(buoiDuKien != null ? { buoiDuKien } : {}), ...(buoi.length ? { buoi } : {}) };
}

/** Đợt 39b: Nhận xét để lưu — bỏ nhãn mẫu chưa viết gì; chữ đang lưu gửi lại y nguyên thì giữ nguyên. */
const nhanXetGon = (v: unknown, cu?: string | null): string => { const x = String(v ?? '').trim(); return x === (cu ?? '').trim() ? x : gonMau(x, MAU_KET_QUA_PA); };

/** TU6: PA Tutor ghi "0 / b" (0 buổi kỳ này) — không cần Nội dung / ghi chú. */
const tutorKhongBuoi = (iv: any, soBuoi: unknown, cu: boolean) => canBuoiTutor({ kind: iv.kind, cu }) && soBuoiTu(soBuoi) === 0;

/** Phần chữ của một lần ghi Kết quả — Vấn đề còn tồn, Số buổi / Người dạy tuần này, điểm tự chấm, bằng chứng. Ghi lần đầu và Sửa chữ (OV-7b) dùng chung. */
function chuKetQuaTuan(p: Principal, iv: any, c: any, input: {
  remainingIssue?: string | null; soBuoi?: unknown; buoiDuKien?: unknown; metrics?: unknown; bai?: unknown; evidenceAttemptId?: number | null;
  nguoiDay?: { performerUserId?: number | null; performerName?: string | null } | null;
}, cu = false) {
  const remainingIssue = String(input.remainingIssue ?? '').trim() || null;
  if (remainingIssue && remainingIssue.length > TRAN_CHU_DAI) throw loi(400, 'Vấn đề còn tồn / Ghi chú tối đa {n} ký tự.', { n: TRAN_CHU_DAI });
  /* PR-PA (§8), N339: loại có ô Số buổi (`coSoBuoiKy`) — trống được, có gõ thì 0–60. Loại khác: không lưu số.
     PR-CT2: Người dạy tuần này KHÔNG bắt buộc; có thì vẫn kiểm (tài khoản đang làm việc / tên ngoài). */
  const coDem = coSoBuoiKy({ kind: iv.kind, soBuoi: iv.so_buoi ?? null, cu });   // OV-12h: mọi PA Tutor có ô này
  const loiTuan = coDem ? kiemSoBuoiKy(input.soBuoi, input.buoiDuKien) : null;   // TU2-1: "a / b"
  if (loiTuan) throw loi(400, 'Số buổi: {loi}.', { loi: loiTuan });
  const soBuoiTuan = coDem ? soBuoiTu(input.soBuoi) : null;
  const buoiDuKien = coDem ? soBuoiTu(input.buoiDuKien) : null;
  const nguoiDay = coNguoiPa(iv.kind)
    ? chuanHoaNguoiThucHien(p, input.nguoiDay ?? {}, { nhom: 'nhan_vien', batBuoc: false, nhan: 'Người dạy tuần này' }) : null;
  const metrics = chuanDiem(input.metrics, c);
  if (input.evidenceAttemptId) {
    const a = db().prepare('SELECT student_id FROM assessment_attempts WHERE id = ?').get(input.evidenceAttemptId) as any;
    if (!a || a.student_id !== c.eff_student_id) throw badRequest('Bằng chứng không thuộc học viên này.');
  }
  return { remainingIssue, soBuoiTuan, buoiDuKien, nguoiDay, metrics, /** null = không gửi. */ bai: input.bai === undefined ? null : baiTuThan(input.bai) };
}

/**
 * OV-12h · TU3–TU6: MỌI PA Tutor → 1…a dòng Tutor, Σ số buổi = a (a = 0 không dòng; N339: a trống vẫn ghi dòng, Nội dung bắt buộc); loại khác → null (không ghi bảng).
 * `tutorId` phải có trong danh bạ; `gvId` (TU4) phải là GV đang làm việc — dòng danh bạ của GV tìm / tạo trong giao dịch ghi (`ghiBuoiTutor`).
 */
function buoiTutorCua(iv: any, soBuoiTuan: number | null, buoi: unknown, truoc: readonly DongBuoiCu[] = []): BuoiTutor[] | null {
  if (!canBuoiTutor({ kind: iv.kind })) return null;
  /* Lần ghi đang sửa: tutor đã có thì giữ (kể cả GV đã nghỉ) · Nội dung cũ giữ nguyên không bị chặn ≥ 8 ký tự. */
  const giuTutor = new Set(truoc.flatMap((r) => (r.tutor_id ? [r.tutor_id] : [])));
  /* ponytail: web cũ (trước TU2-3) chọn dòng GV của `/tutors/chon` gửi `tutorId` = −gvId (GV chưa có dòng danh bạ) — đổi về `gvId`; gỡ khi TU2-3 merge. */
  const vao = Array.isArray(buoi) ? buoi.map((b) => (b && Number.isInteger(b.tutorId) && b.tutorId < 0 && b.gvId == null ? { ...b, tutorId: null, gvId: -b.tutorId } : b)) : buoi ?? [];
  const sai = kiemBuoiTutor(soBuoiTuan, vao, new Set(truoc.map((r) => String(r.nhan_xet ?? '').trim())));
  if (sai) throw loi(400, 'Buổi tutor: {loi}.', { loi: sai });
  const ds: BuoiTutor[] = (vao as any[]).map((b) => ({
    tutorId: b.gvId ? null : b.tutorId ?? null, gvId: b.gvId ?? null, soBuoi: soBuoiTuan === null ? null : b.soBuoi ?? 1, tutor: String(b.tutor ?? '').trim(), nhanXet: String(b.nhanXet).trim(),
    hinhThuc: b.hinhThuc ?? null, chuanBi: b.chuanBi ?? null, taiLieu: b.taiLieu ?? null, feedbackGv: b.feedbackGv ?? null, danhGia: b.danhGia ?? null,
    nhanXetTutor: String(b.nhanXetTutor ?? '').trim() || null,
  }));
  /* "Tutor khác" (gõ tay): 2–100 ký tự (đặc tả mục 5.1); để trống được (CRM 29/11 (6): tên Tutor tuỳ chọn — lưu ''). */
  const ngan = ds.findIndex((b) => !b.tutorId && !b.gvId && b.tutor.length === 1);
  if (ngan >= 0) throw loi(400, 'Buổi tutor: dòng {x}: tên tutor ít nhất 2 ký tự.', { x: ngan + 1 });
  const ids = [...new Set(ds.flatMap((b) => (b.tutorId ? [b.tutorId] : [])))];
  if (ids.length) {
    /* Tutor danh sách: tên lưu = tên trong danh sách lúc ghi (bản chụp), không theo chữ web gửi; dòng của GV = tên tài khoản lúc ghi (T3). */
    const dong = new Map((db().prepare(`SELECT t.id, COALESCE(gu.full_name, t.ten) AS ten, t.user_id FROM tutors t LEFT JOIN users gu ON gu.id = t.user_id
      WHERE t.id IN (${ids.map(() => '?').join(',')})`).all(...ids) as any[]).map((r) => [r.id as number, r]));
    const i = ds.findIndex((b) => b.tutorId && !dong.has(b.tutorId));
    if (i >= 0) throw loi(400, 'Buổi tutor: dòng {x}: tutor không có trong danh sách.', { x: i + 1 });
    for (const b of ds) if (b.tutorId) b.tutor = dong.get(b.tutorId).ten;
    /* Rà #1862: dòng danh bạ của GV đã nghỉ / xoá tài khoản — không ghi buổi MỚI dưới tên đó (lần ghi đang sửa đã có thì giữ, không chặn sửa). */
    const iNghi = ds.findIndex((b) => b.tutorId && dong.get(b.tutorId).user_id && !giuTutor.has(b.tutorId) && !laNguoiHopLe(dong.get(b.tutorId).user_id, 'giao_vien'));
    if (iNghi >= 0) throw loi(400, 'Buổi tutor: dòng {x}: {ten} không còn là GV đang làm việc — chọn tutor / GV khác, hoặc gõ tên.', { x: iNghi + 1, ten: ds[iNghi].tutor });
  }
  const iGv = ds.findIndex((b) => b.gvId && !laNguoiHopLe(b.gvId, 'giao_vien'));
  if (iGv >= 0) throw loi(400, 'Buổi tutor: dòng {x}: GV không còn làm việc hoặc không phải GV.', { x: iGv + 1 });
  return ds;
}
/**
 * TU4: dòng danh bạ của GV `gvId` — có thì dùng lại (chỉ mục UNIQUE `tutors.user_id`), chưa có thì tạo: tên = họ tên tài khoản, kỹ năng = kỹ năng hồ sơ,
 * nơi dạy = chi nhánh đầu của GV. Trong giao dịch của nơi ghi. → `{ id, ten }`.
 */
export function tutorCuaGv(conn: any, p: Principal, gvId: number): { id: number; ten: string } {
  const co = conn.prepare('SELECT t.id, u.full_name AS ten FROM tutors t JOIN users u ON u.id = t.user_id WHERE t.user_id = ?').get(gvId) as any;   // T3: tên tài khoản hiện tại
  if (co) return co;
  const u = conn.prepare(`SELECT u.full_name,
      (SELECT GROUP_CONCAT(s.skill) FROM user_skills s WHERE s.user_id = u.id) AS kn,
      (SELECT ur.branch_id FROM user_roles ur WHERE ur.user_id = u.id AND ur.status = 'active' AND ur.branch_id IS NOT NULL ORDER BY ur.id LIMIT 1) AS cn
    FROM users u WHERE u.id = ?`).get(gvId) as any;
  const id = Number(conn.prepare(`INSERT INTO tutors (ten, noi_day_branch_id, chi_online, ky_nang, created_at, created_by, user_id) VALUES (?,?,0,?,?,?,?)`)
    .run(u.full_name, u.cn ?? null, knTutorCuaKyNang(u.kn), nowIso(), p.userId, gvId).lastInsertRowid);
  return { id, ten: u.full_name };
}
/**
 * T3 (rà #1872): dòng danh bạ của GV (`tutors.user_id`) — tên / kỹ năng / nơi dạy đọc từ TÀI KHOẢN lúc đọc (cột của `tutors` chỉ là bản chụp lúc tạo, dòng GV
 * không ai sửa ở trang Tutor). Cột cho câu có bí danh `t` + `LEFT JOIN users gu ON gu.id = t.user_id`; mỗi dòng đọc xong qua `chuanTutor` (kỹ năng hồ sơ → mã tutor).
 * Nơi dạy = chi nhánh đầu của GV (như lúc tạo dòng — `tutorCuaGv`).
 */
export const COT_TUTOR_TK = `COALESCE(gu.full_name, t.ten) AS ten,
  CASE WHEN t.user_id IS NULL THEN t.noi_day_branch_id ELSE COALESCE((SELECT ur.branch_id FROM user_roles ur WHERE ur.user_id = t.user_id AND ur.status = 'active'
    AND ur.branch_id IS NOT NULL ORDER BY ur.id LIMIT 1), t.noi_day_branch_id) END AS noi_day_branch_id,
  CASE WHEN t.user_id IS NULL THEN t.ky_nang ELSE (SELECT GROUP_CONCAT(s.skill) FROM user_skills s WHERE s.user_id = t.user_id) END AS ky_nang`;
export const chuanTutor = <T extends { user_id?: number | null; ky_nang?: string | null }>(r: T): T => (r.user_id != null ? { ...r, ky_nang: knTutorCuaKyNang(r.ky_nang) } : r);
/** TU-a: dòng buổi đã ghi (để giữ `ghi_luc` / `lop_id` khi sửa; `nhan_xet` cũ không bị chặn ≥ 8 ký tự). */
type DongBuoiCu = { buoi_so: number; tutor_id: number | null; nhan_xet?: string | null; chuan_bi: number | null; tai_lieu: number | null; feedback_gv: number | null; danh_gia: number | null; ghi_luc: string | null; lop_id: number | null };
/** Một câu đọc đủ cột (giữ `ghi_luc` / `lop_id`, nhật ký trước → sau qua `buoiTuDong`). */
const docBuoiCu = (conn: any, followupId: number): DongBuoiCu[] =>
  conn.prepare(`SELECT b.buoi_so, b.ghi_luc, b.lop_id, ${COT_BUOI} FROM case_followup_buoi b WHERE b.followup_id = ? ORDER BY b.buoi_so`).all(followupId);
/** N339: số buổi của dòng Tutor (bí danh `b`) — lần ghi để TRỐNG số buổi thì NULL (cột `b.so_buoi` là NOT NULL, lưu 1 cho đủ cột); mọi nơi đọc / cộng buổi qua đây. */
export const SO_BUOI_DONG = '(SELECT CASE WHEN fs.so_buoi IS NOT NULL THEN b.so_buoi END FROM case_followups fs WHERE fs.id = b.followup_id)';
/** Cột buổi trả web (caseDetail, Sửa kết quả) — bí danh `b`. */
const COT_BUOI = `b.tutor_id, b.tutor_ten, b.nhan_xet, b.hinh_thuc, b.chuan_bi, b.tai_lieu, b.feedback_gv, b.danh_gia, b.nhan_xet_tutor, ${SO_BUOI_DONG} AS so_buoi`;
const coKhong = (v: number | null) => (v == null ? null : v === 1);
const buoiTuDong = (b: any): BuoiTutor => ({
  tutorId: b.tutor_id ?? null, soBuoi: b.so_buoi ?? null, tutor: b.tutor_ten, nhanXet: b.nhan_xet, hinhThuc: b.hinh_thuc ?? null,
  chuanBi: coKhong(b.chuan_bi), taiLieu: coKhong(b.tai_lieu), feedbackGv: coKhong(b.feedback_gv), danhGia: b.danh_gia ?? null, nhanXetTutor: b.nhan_xet_tutor ?? null,
});
/**
 * Ghi (thay) các dòng buổi của một lần ghi Kết quả — trong giao dịch của nơi gọi. `null` = không đụng. TU-a (mục 3.2): dòng cùng `buoi_so` mà 3 ô + đánh giá
 * không đổi giữ `ghi_luc` cũ (mốc nhóm tutor cần xem lại ở trang Tutor), đổi thì `ghi_luc` = lúc sửa; `lop_id` = lớp chụp lần đầu (giữ khi sửa), không có thì lớp em lúc này.
 */
function ghiBuoiTutor(conn: any, p: Principal, followupId: number, buoi: BuoiTutor[] | null, lopId: number | null, truoc: DongBuoiCu[] = docBuoiCu(conn, followupId)): void {
  if (!buoi) return;
  /* TU4: dòng chọn GV → dòng danh bạ của GV đó (tìm / tạo), lưu `tutor_id` như tutor thường. */
  for (const b of buoi) if (b.gvId) ({ id: b.tutorId, ten: b.tutor } = tutorCuaGv(conn, p, b.gvId));
  const cu = new Map(truoc.map((r) => [r.buoi_so, r]));
  const luc = nowIso();
  const so = (v: boolean | null | undefined) => (v == null ? null : v ? 1 : 0);
  conn.prepare('DELETE FROM case_followup_buoi WHERE followup_id = ?').run(followupId);
  buoi.forEach((b, i) => {
    const gt = [so(b.chuanBi), so(b.taiLieu), so(b.feedbackGv), b.danhGia ?? null];
    const c = cu.get(i + 1);
    const giu = !!c && [c.chuan_bi, c.tai_lieu, c.feedback_gv, c.danh_gia].every((v, k) => (v ?? null) === gt[k]);
    conn.prepare(`INSERT INTO case_followup_buoi (followup_id, buoi_so, tutor_ten, nhan_xet, tutor_id, hinh_thuc, chuan_bi, tai_lieu, feedback_gv, danh_gia,
        nhan_xet_tutor, lop_id, ghi_luc, so_buoi) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .run(followupId, i + 1, b.tutor, b.nhanXet, b.tutorId ?? null, b.hinhThuc ?? null, ...gt, b.nhanXetTutor ?? null,
        c?.lop_id ?? lopId, giu ? c!.ghi_luc : gt.some((v) => v != null) ? luc : null, b.soBuoi ?? 1);
  });
}

/** Dòng chi tiết Hành trình của một lần ghi Kết quả (ghi lần đầu và Sửa chữ dùng chung). */
function chiTietKetQua(iv: { kind: string; description?: string | null }, nextStep: string, note: string, decisionNote: string | null, remainingIssue: string | null): string {
  return [
    tenKhac(iv) ?? INTERVENTION_KIND_LABEL[iv.kind as InterventionKind] ?? iv.kind,
    NEXT_STEP_LABEL[nextStep as NextStep],
    note || null,
    decisionNote ? `${nextStep === 'adjust' || nextStep === 'propose' ? 'Lý do' : 'Ghi chú'}: ${decisionNote}` : null,
    remainingIssue ? `Còn tồn: ${remainingIssue}` : null,
  ].filter(Boolean).join(' · ');
}

// ---------------------------------------------------------------- OV-7b · Sửa sau khi lưu: Kết quả PA gần nhất · Xem lại sau hỗ trợ

type VaoKetQua = Parameters<typeof updateResult>[2];

/** PA còn đúng trạng thái mà lần ghi Kết quả (gần nhất) để lại — khép bằng đường khác (Mini Test ở hồ sơ, huỷ) thì lần ghi đó không đảo được nữa. */
function paKhopLanGhi(nextStep: string, pa: { status: string; closed_reason?: string | null } | undefined): boolean {
  if (!pa) return false;
  /* Rà #2561: `ket_thuc_som` do CHÍNH lần ghi (HV vắng không bù / Head kết thúc ở form) — Sửa / Hoàn tác / Xoá đảo được như lần cuối thường. */
  if (nextStep === 'complete') return pa.status === 'completed' && (pa.closed_reason === 'done' || pa.closed_reason === 'het_moc' || pa.closed_reason === 'ket_thuc_som');
  if (nextStep === 'propose') return pa.status === 'completed' && pa.closed_reason === 'superseded';
  return pa.status === 'started';
}
/** Quyết định (nút web) của một lần ghi Kết quả. `null` = "Kết quả cuối" PA quy chế / bổ trợ (không có khối Quyết định). */
function quyetDinhCuaLanGhi(f: any, iv: any): PlanDecision | null {
  if (f.next_step === 'adjust') return 'adjust';
  if (f.next_step === 'propose') return 'replace';
  if (f.next_step === 'ask_manager' || f.next_step === 'xin_ket_thuc') return f.next_step;
  if (f.next_step === 'complete') return iv.closed_reason === 'het_moc' || iv.closed_reason === 'ket_thuc_som' ? null : 'end';
  return 'keep';   // continue · monitor (dòng cũ)
}
/** Đuôi `boSungYeuCau` nối vào thẻ Xin ý kiến đang chờ khi lần ghi này hỏi tiếp. */
const duoiBoSung = (f: { observed_on: string; decision_note: string | null }, ngay = ngayNgan(f.observed_on)) =>
  `\nBổ sung ${ngay}: ${f.decision_note ?? ''}`;
/**
 * Phần của người khác còn lại trên thẻ khi bỏ câu của lần ghi `f` (null = thẻ chỉ có lần ghi này). `f` nối vào cuối thẻ · Đợt 53c: có người bấm Kết thúc sớm… SAU lần ghi
 * (`noiBoi`) thì câu của `f` nằm giữa, hoặc đứng đầu: khi đó `nguoiXin` = người nối kế, thẻ còn lại đứng tên họ.
 */
function phanConLai(the: { ly_do: string | null; du_lieu: string | null }, f: any): { lyDo: string; nguoiXin?: number } | null {
  const chu = String(the.ly_do ?? ''), cu = duoiBoSung(f, ngayNgan(f.observed_on).replace(/\/\d\d$/, '')), duoi = chu.includes(cu) ? cu : duoiBoSung(f), NOI = '\nBổ sung ';   // `cu`: thẻ viết trước N589, ngày không năm
  if (chu !== f.decision_note && chu.endsWith(duoi)) return { lyDo: chu.slice(0, -duoi.length) };
  const giua = chu.lastIndexOf(duoi + NOI);
  if (giua > 0) return { lyDo: chu.slice(0, giua) + chu.slice(giua + duoi.length) };
  const nguoiXin = ((JSON.parse(the.du_lieu ?? '{}').noiBoi as number[] | undefined) ?? []).find((u) => u !== f.observer_user_id);
  return nguoiXin && f.decision_note && chu.startsWith(f.decision_note + NOI) ? { lyDo: chu.slice(f.decision_note.length + 1).replace(/^Bổ sung \d\d\/\d\d(?:\/\d\d)?: /, ''), nguoiXin } : null;
}
/** Chữ trên thẻ khi lần ghi đổi Lý do thành `duoi` (đuôi nối) / `lyDo`: câu đứng đầu thì sửa tại chỗ, câu nối thì viết lại ở cuối. */
const chuTheMoi = (x: { the: any; lyDoTruoc: string | null; nguoiXinSau: number | null; chinh: any }, moi: { observed_on: string; decision_note: string | null }): string | null =>
  (x.nguoiXinSau ? `${moi.decision_note}${String(x.the.ly_do).slice(x.chinh.decision_note.length)}` : x.lyDoTruoc ? `${x.lyDoTruoc}${duoiBoSung(moi)}` : moi.decision_note);
const anhLanGhi = (f: any) => ({
  followupId: f.id, observedOn: f.observed_on, outcome: f.outcome, nextStep: f.next_step, note: f.note, decisionNote: f.decision_note,
  remainingIssue: f.remaining_issue, soBuoi: f.so_buoi, buoiDuKien: f.buoi_du_kien ?? null, nguoiDay: f.phu_trach_user_id ?? f.phu_trach_ten ?? null,
  ...(docBai(f.metrics).length ? { bai: docBai(f.metrics) } : {}),
});

const docPaTheoId = (id: number) => db().prepare('SELECT * FROM case_interventions WHERE id = ?').get(id) as any;
/** Lần ghi `f`: PA có lần ghi sau nó chưa (`sau`), thẻ xin Chốt Case nó gửi còn chờ không (`the`, Đợt 54), có bản đi kèm lần cuối không (`ban`, đọc cùng câu để lần thường không thêm lượt mạng). */
const quanhLanGhi = (f: any) => db().prepare(`SELECT EXISTS (SELECT 1 FROM case_followups WHERE intervention_id = ?1 AND id > ?2) AS sau,
    EXISTS (SELECT 1 FROM ghi_dao WHERE bang = 'case_interventions' AND doi_tuong_id = ?1 AND loai = 'ket_qua_cuoi' AND dao_luc IS NULL) AS ban,
    (SELECT json_object('id', id, 'muc', json_extract(du_lieu, '$.outcome')) FROM yeu_cau_duyet WHERE loai = 'ket_thuc_case' AND doi_tuong_loai = 'sos_case' AND doi_tuong_id = ?3 AND trang_thai = 'cho'
      AND json_extract(du_lieu, '$.followupId') = ?2) AS the`).get(f.intervention_id, f.id, f.case_id) as { sau: number; ban: number; the: string | null };
/** Phần quyền của `nguCanhSuaKetQua` (403 / 404), đọc trước mọi câu khác. */
function quyenSuaKetQua(p: Principal, followupId: number) {
  const conn = db();
  const f = conn.prepare('SELECT * FROM case_followups WHERE id = ?').get(followupId) as any;
  if (!f || !f.intervention_id || !f.next_step) throw notFound('Không tìm thấy lần ghi kết quả PA.');
  const cF = loadCase(f.case_id);
  /* Rà #2542 (N131 ③): lần ghi CUỐI của Bổ trợ miễn phí (đã ghi Mini Test) — cùng người được ghi / sửa Mini Test (`quyenGhiMiniTest`, nút "Sửa" ở hồ sơ HV). */
  const mt = f.mini_test_id == null ? null
    : (conn.prepare(`SELECT m.* FROM mini_test m JOIN case_interventions i ON i.nhom_bo_tro = m.nhom_bo_tro WHERE m.id = ? AND i.id = ? AND (m.ty_le IS NOT NULL OR m.khong_lam IS NOT NULL)`)
      .get(f.mini_test_id, f.intervention_id) as any) ?? null;
  /* N272 a9 (K5, N142 · N88): + người phụ trách Case (còn quyền làm Case) — kết quả Head ghi thay không khoá cứng với GV phụ trách. */
  if (f.observer_user_id !== p.userId && !can(p, PERMISSIONS.CASE_APPROVE, { classId: cF.class_id, studentId: cF.eff_student_id }) && !laPhuTrachCase(p, cF)) {
    if (!mt || !quyenGhiMiniTest(p, mt)) throw forbidden('Chỉ người đã ghi lần này hoặc Head sửa được.');
  }
  return { f, cF, mt };
}
/**
 * NGỮ CẢNH SỬA MỘT LẦN GHI KẾT QUẢ PA (OV-7b) — chỉ đọc + kiểm. 403: không phải người đã ghi / Quản lý. 400 (không sửa được gì): không phải lần gần
 * nhất của PA, Case đã hoàn thành (trừ Case do Mini Test đóng), PA đã đổi bằng đường khác. `chanDoi`: lý do không ĐỔI được lựa chọn (PA thay thế
 * đã chạy / Quản lý đã trả lời) — sửa chữ vẫn được. PA bổ trợ nhiều môn: chỉ lần ghi của CHÍNH PA này (Đợt 11 · Việc 7); `mt` = Mini Test lần này đã ghi.
 */
function nguCanhSuaKetQua(p: Principal, followupId: number) {
  const conn = db();
  const { f, cF, mt } = quyenSuaKetQua(p, followupId);
  /* RKC-2b (chủ SP 07/11 "không chặn cứng"): lần ghi CŨ, PA đã đổi trạng thái → vẫn SỬA CHỮ được (không đảo gì); chỉ đổi
     lựa chọn mới cần là lần gần nhất (`chanDoi`). Case đã hoàn thành → đổi lựa chọn = hỏi rồi Mở lại Case (`caseXong`); sửa chữ không cần mở. */
  let chanDoi: string | null = null;
  const quanh = quanhLanGhi(f), laGanNhat = !quanh.sau;
  if (!laGanNhat) chanDoi = 'Lần ghi cũ — chỉ sửa được chữ; đổi kết quả / quyết định ở lần ghi gần nhất.';
  const iv = docPaTheoId(f.intervention_id);
  /* Case do Mini Test tự hoàn thành: Sửa / Hoàn tác tự mở lại (`daoKetQua`), không hỏi. */
  const caseXong: number[] = cF.status === 'done' && !(iv.kind === 'bo_tro_mien_phi' && String(cF.outcome_note ?? '').startsWith('Mini Test ')) ? [cF.id] : [];
  if (!paKhopLanGhi(f.next_step, iv)) {
    chanDoi ??= iv.status === 'cancelled' ? 'PA đã huỷ — chỉ sửa được chữ.'
      : 'PA đã đổi trạng thái sau lần ghi này (vd đã khép khi ghi Mini Test) — chỉ sửa được chữ.';
  }
  /* Đợt 39b: lần ghi cuối có phần đi kèm (Case kết thúc, hoặc PA của đợt theo dõi) → đảo cả hai bằng bản chụp, không hỏi mở lại Case. Chốt Case mà Case đã mở lại
     hay sửa bằng nút khác, hoặc người xem không mở lại được Case: đi đường cũ. */
  let ban = laGanNhat && quanh.ban ? banCuoiCua(conn, f) : null;
  const paDotToi = ban ? paMoiCua(ban) ?? paTruocCua(ban, iv.id)?.id ?? null : null;
  if (ban && !daoDuoc(ban)) { if (paDotToi) chanDoi ??= 'Case hoặc PA của đợt theo dõi đã đổi sau lần ghi này — chỉ sửa được chữ.'; else ban = null; }
  /* Đợt 54: lần cuối còn PA khác chạy thì phần đi kèm chỉ là thẻ chờ Head: đảo bản chụp là thẻ mất, Case không phải mở lại. */
  const theCase = laGanNhat && quanh.the ? JSON.parse(quanh.the) as { id: number; muc: string } : null;
  if (ban && !paDotToi && !theCase && (cF.status !== 'done' || !coTheMoLaiCase(p, cF))) ban = null;
  if (ban && !paDotToi) caseXong.length = 0;
  /* Thay PA: PA mới đã chạy (có kết quả) hoặc Quản lý đã trả lời đề xuất → không bỏ được lựa chọn Thay. */
  const paMoi = f.next_step === 'propose' && iv.superseded_by
    ? (conn.prepare('SELECT * FROM case_interventions WHERE id = ?').get(iv.superseded_by) as any) ?? null : null;
  if (chanDoi) { /* đã có lý do — không đọc thêm */ }
  else if (paMoi && conn.prepare('SELECT 1 FROM case_followups WHERE intervention_id = ? LIMIT 1').get(paMoi.id)) {
    chanDoi = 'PA thay thế đã có kết quả — chỉ sửa được chữ. Muốn bỏ Thay PA thì nhờ Head xoá PA mới trước.';
  } else if (paMoi && (paMoi.approval_state === 'approved' || paMoi.approval_state === 'declined')) {
    chanDoi = `Head đã ${paMoi.approval_state === 'approved' ? 'duyệt' : 'từ chối'} PA thay thế — chỉ sửa được chữ; ghi kết quả tuần mới ở PA mới.`;
  }
  /* Xin hỗ trợ, xin Kết thúc PA: thẻ của CHÍNH lần này (`du_lieu.followupId`). Đang chờ → viết lại thẳng thẻ; Quản lý đã trả lời → không đổi được. */
  let the: any = null;
  const loaiThe = f.next_step === 'ask_manager' ? 'xin_y_kien' : f.next_step === 'xin_ket_thuc' ? 'ket_thuc_pa' : null;
  if (loaiThe) {
    const y = conn.prepare(`SELECT * FROM yeu_cau_duyet WHERE loai = '${loaiThe}' AND doi_tuong_loai = 'intervention' AND doi_tuong_id = ?
      ORDER BY id DESC LIMIT 1`).get(iv.id) as any;
    let fid: unknown = null;
    try { fid = JSON.parse(y?.du_lieu ?? '{}').followupId; } catch { /* du_lieu hỏng — không phải thẻ của lần này */ }
    if (y && fid === f.id && y.trang_thai === 'cho') the = y;
    else if (y && fid === f.id && y.trang_thai !== 'tu_dong' && loaiThe === 'ket_thuc_pa') chanDoi = y.trang_thai === 'duyet' ? 'Head đã duyệt kết thúc PA — nhờ Head Huỷ quyết định (Chờ duyệt › Đã xử lý · 30 ngày) rồi sửa.'
      : 'Head đã từ chối kết thúc PA — chỉ sửa được chữ; ghi kết quả kỳ mới nếu cần.';
    else if (y && fid === f.id && y.trang_thai !== 'tu_dong') chanDoi = 'Head đã trả lời Xin ý kiến — chỉ sửa được chữ; ghi kết quả tuần mới nếu cần.';
  }
  /* Câu hỏi lần này NỐI vào thẻ của lần trước ("Bổ sung dd/mm: …") → phần trước giữ lại khi viết lại / bỏ câu hỏi. */
  const phanKhac = the ? phanConLai(the, f) : null, lyDoTruoc = phanKhac?.lyDo ?? null;
  return { f, chinh: f, iv, c: cF, mt, paMoi, paDotToi, the, lyDoTruoc, nguoiXinSau: phanKhac?.nguoiXin ?? null, chanDoi, caseXong, ban, theCase, cuoi: theCase ? { ket: 'ket_thuc', muc: theCase.muc } as VaoCuoi : ban ? cuoiDaGhi(cF, paDotToi) : null,
    quyetDinh: ban ? null : quyetDinhCuaLanGhi(f, iv) };
}
type NguCanhSua = ReturnType<typeof nguCanhSuaKetQua>;
/** Lựa chọn của lần ghi cuối theo Case và PA hiện có (`paId` = PA của đợt theo dõi, null = Chốt Case). */
function cuoiDaGhi(c: any, paId: number | null): VaoCuoi {
  if (paId === null) return { ket: 'ket_thuc', muc: c.outcome };
  const nhom = db().prepare(`SELECT taxonomy_code ma, observation FROM case_issues WHERE case_id = ? ORDER BY CASE role WHEN 'primary' THEN 0 ELSE 1 END, id`).all(c.id) as { ma: string; observation: string | null }[];
  const pa = docPaTheoId(paId);
  return { ket: 'theo_doi', moTa: (sosCaseState(c.id).laMt ? nhom[0]?.observation : c.summary) ?? '', nhom: nhom.map((x) => x.ma),
    paMoi: { kind: pa?.kind ?? '', description: pa ? moTaPa(pa) : '', ghiRoKhac: pa ? tenKhac(pa) : null, soBuoi: pa?.so_buoi ?? null, performerUserId: pa?.performer_user_id ?? null, performerName: pa?.performer_name ?? null } };
}
/** Lần sửa gửi lại đúng lựa chọn đang có (khoá không gửi = giữ). */
function giongCuoi(cu: VaoCuoi | null, moi: VaoCuoi, outcome: string): boolean {
  if (cu?.ket === 'ket_thuc' && moi.ket === 'ket_thuc') return (mucCaseTuKetQuaPa(outcome) ?? moi.muc) === cu.muc;
  if (cu?.ket !== 'theo_doi' || moi.ket !== 'theo_doi') return false;
  const a = cu.paMoi, b = moi.paMoi;
  const coNguoi = coNguoiPa(a.kind) && (['performerSelf', 'performerUserId', 'performerName'] as const).some((k) => b?.[k] !== undefined);
  return giongMau(cu.moTa, String(moi.moTa ?? ''), MAU_MO_TA_CASE) && (!moi.nhom || moi.nhom.join() === cu.nhom!.join()) && a.kind === b?.kind
    && giongMau(a.description ?? '', b.description ?? '', MAU_NOI_DUNG_PA) && (a.ghiRoKhac ?? '') === (b.ghiRoKhac ?? '').trim() && (b.soBuoi === undefined || soBuoiTu(b.soBuoi) === a.soBuoi)
    && (!coNguoi || (!b.performerSelf && (b.performerUserId ?? null) === a.performerUserId && (b.performerName?.trim() || null) === a.performerName));
}

/** Đợt 39b: nội dung đợt tới mà lần ghi Tiếp tục này đặt (null = lần đó không đổi nội dung). */
const revTiepTuc = (x: Pick<NguCanhSua, 'chinh'>) => docDieuChinh(db(), [x.chinh.id]).find((r) => r.source === 'tiep_tuc') ?? null;
const noiDungDaGhi = (x: Pick<NguCanhSua, 'chinh' | 'iv'>): string | null => { const r = revTiepTuc(x); return r ? moTaPa({ kind: x.iv.kind, description: r.new_description }) : null; };

/** Điểm đã ghi → ô của khối Đánh giá, để về nháp khi hoàn tác. */
const oDiemCuaCase = (c: any, ds: TeacherMetric[] | null): ODiem | undefined => {
  const kieu = ds && kieuDiemCua(ds[0].skill, laCaseTiLe(c));
  return kieu ? oDiemTu(kieu, ds![0].skill, ds) : undefined;
};
/** Đợt 39b-5: lựa chọn, Lý do, Mô tả, PA mới của lần ghi sắp hoàn tác, để trả về nháp. `doi` = thẻ Đề xuất PA khác gửi cùng lần ghi. Kết thúc sớm không có Quyết định, chỉ giữ Lý do. */
function nhapQdDaGhi(x: NguCanhSua, doi: readonly any[]): NhapQd | null {
  const f = x.chinh, som = f.next_step === 'complete' && x.iv.closed_reason === 'ket_thuc_som';
  const ten = (id: number | null) => (id ? (db().prepare('SELECT full_name FROM users WHERE id = ?').get(id) as any)?.full_name ?? null : null);
  /* Loại không có ô người trên form thì khỏi đọc tên. */
  const nguoi = (kind: string, id: number | null, tenCo: string | null) => (coNguoiDay(kind) ? { performerUserId: id, performer: ten(id) ?? tenCo } : {});
  const cuaPa = (pa: any) => pa && giaTriCuaPa({ kind: pa.kind, description: pa.description, soBuoi: pa.so_buoi, ...nguoi(pa.kind, pa.performer_user_id, pa.performer_name) });
  const theoDoi = x.cuoi?.ket === 'theo_doi' ? x.cuoi : null, m = theoDoi?.paMoi;
  const deXuat = doi[0] && docPaTheoId(doi[0].doi_tuong_id);
  return docNhapQd({
    chon: som ? '' : deXuat ? 'de_xuat' : luaChonDaGhi({ decision: x.quyetDinh, cuoi: x.cuoi }) ?? '',
    lyDo: deXuat ? duLieuDoiPa(doi[0])?.lyDo : f.decision_note, muc: x.cuoi?.ket === 'ket_thuc' && f.outcome === 'insufficient' ? x.cuoi.muc : '', moTa: theoDoi?.moTa,
    paMoi: m ? { ...giaTriCuaPa({ kind: m.kind, soBuoi: m.soBuoi as number | null, ...nguoi(m.kind, m.performerUserId ?? null, m.performerName ?? null) }), description: m.description ?? '', ghiRo: m.ghiRoKhac ?? '' }
      : cuaPa(deXuat || x.paMoi),
    diem: oDiemCuaCase(x.c, parseMetrics(f.metrics)),
  });
}

/** Thân lần sửa đã điền phần không gửi; `giuLuaChon` = chỉ sửa chữ. */
function vaoSuaKetQua(x: NguCanhSua, input: VaoKetQua): { vao: VaoKetQua; giuLuaChon: boolean } {
  const { chinh, iv } = x;
  const vao: VaoKetQua = {
    ...input, observedOn: input.observedOn ?? chinh.observed_on,
    completedOn: input.completedOn ?? (x.quyetDinh === 'end' ? iv.completed_date : undefined),
    buoiDuKien: input.buoiDuKien === undefined ? chinh.buoi_du_kien : input.buoiDuKien,   // TU2-1: web cũ không gửi "b" → giữ
  };
  /* Đợt 39b: lần ghi cũ đã khép PA, form mới gọi cùng lựa chọn đó là `xin_ket_thuc`. */
  const quyetDinh = x.quyetDinh === 'end' && input.decision === 'xin_ket_thuc' ? 'end' : input.decision ?? null;
  return { vao, giuLuaChon: input.outcome === chinh.outcome && quyetDinh === x.quyetDinh && vao.observedOn === chinh.observed_on
    && (x.quyetDinh !== 'end' || vao.completedOn === iv.completed_date)
    && input.adjust == null && input.newPlan == null && input.miniTest == null && (input.cuoi == null || giongCuoi(x.cuoi, input.cuoi, input.outcome)) };
}
/** `n` câu độc lập khai riêng cho `docKhiMo`: gộp trong một hàm thì mỗi câu là một lượt mạng. */
const tungCau = (n: number, cau: (i: number) => () => unknown) => Array.from({ length: n }, (_, i) => cau(i));
/** Câu đọc của lần sửa / Hoàn tác (`input` = null), gửi cùng `BEGIN` (`docKhiMo`): qua cửa quyền rồi mới đọc phần còn lại. */
function docTruocSuaKetQua(p: Principal, followupId: number, input: VaoKetQua | null, them: readonly (() => unknown)[] = []): void {
  const lan = () => quyenSuaKetQua(p, followupId).f, ngu = () => nguCanhSuaKetQua(p, followupId);
  const dao = (viec: (x: NguCanhSua) => unknown) => () => { const x = ngu(); if (!x.chanDoi && !(input && vaoSuaKetQua(x, input).giuLuaChon)) viec(x); };
  docKhiMo([ngu, () => quanhLanGhi(lan()), () => docPaTheoId(lan().intervention_id), () => docBuoiCu(db(), lan().id), () => docDieuChinh(db(), [lan().id]),
    ...tungCau(24, (i) => dao((x) => { if (x.ban) cauDaoLai(db(), x.ban)[i]?.(); })), dao((x) => kiemQuyenPa(p, x.iv, x.c)), dao((x) => docLanGhiTruoc(db(), x.iv.id, x.chinh.id)),
    dao((x) => { if (x.chinh.next_step === 'complete' || x.chinh.next_step === 'propose') docTheKetThuc(db(), x.iv.id); }), ...them]);
}

/**
 * SỬA LẦN GHI KẾT QUẢ PA GẦN NHẤT (OV-7b; chủ SP 13/10) — người đã ghi + Quản lý, cùng thân `POST /interventions/:id/result`. Giữ lựa chọn (kết quả,
 * quyết định, ngày) và không gửi lại Điều chỉnh / PA thay / Mini Test = SỬA CHỮ: cập nhật dòng, không đảo gì. Còn lại: ĐẢO hệ quả lần cũ (`daoKetQua`)
 * rồi chạy `updateResult` lần mới — MỘT giao dịch; người ghi giữ như cũ (Quản lý sửa hộ). Nhật ký `case.result.edit` (trước → sau).
 * Đợt 28d (N456): cả lần sửa đi giao dịch gộp; `updateResult` bên trong chạy thẳng trong giao dịch này.
 * Đợt 39b (A10): mọi dòng lần sửa đổi được chụp vào `ghi_dao` loại `sua_ket_qua` → `hoanTacSuaKetQua`.
 */
export const suaKetQua = (...a: Parameters<typeof suaKetQuaGoc>): ReturnType<typeof suaKetQuaGoc> => ghiGop(() => suaKetQuaGoc(...a));
function suaKetQuaGoc(p: Principal, followupId: number, input: VaoKetQua) {
  const conn = db();
  const dongSua = (x: Pick<NguCanhSua, 'iv' | 'c'>) => dongKetQuaPa(x.c.eff_student_id, x.iv.nhom_bo_tro
    ? (conn.prepare('SELECT DISTINCT case_id c FROM case_interventions WHERE nhom_bo_tro = ? ORDER BY case_id').all(x.iv.nhom_bo_tro) as { c: number }[]).map((r) => r.c) : [x.c.id]);
  /* Đọc + kiểm TRONG giao dịch ghi: hai người sửa cùng lúc thì người sau đọc đúng trạng thái người trước để lại (lần ghi cũ đã thay → 404). */
  docTruocSuaKetQua(p, followupId, input, tungCau(dongKetQuaPa(0, []).length, (i) => () => {
    const { f, cF } = quyenSuaKetQua(p, followupId);
    docChupKhac(conn, dongSua({ iv: docPaTheoId(f.intervention_id), c: cF })[i]);
  }));
  const caseId = tx(() => {
    const x = nguCanhSuaKetQua(p, followupId);
    const { g } = chupKhac(conn, dongSua(x), () => suaTrongTx(p, x, input));
    /* Bản rỗng cũng lưu: Hoàn tác tìm bản mới nhất của PA, thiếu nó thì đảo nhầm lần sửa trước. */
    luuGhiDao(conn, { loai: 'sua_ket_qua', bang: 'case_interventions', id: x.iv.id, nguoi: p.userId, ghi: g });
    return x.f.case_id as number;
  });
  // shortcut: tệp của PA thay bị sửa bỏ vẫn nằm trong kho (Hoàn tác cần nó), dọn khi có việc quét tệp không còn dòng `attachments`.
  return caseDetail(p, caseId);
}
function suaTrongTx(p: Principal, x: NguCanhSua, input: VaoKetQua): void {
    const conn = db();
    const { chinh, iv } = x;
    const { vao, giuLuaChon } = vaoSuaKetQua(x, input);
    if (giuLuaChon) { suaChuKetQua(p, x, vao); return; }
    if (x.chanDoi) throw badRequest(x.chanDoi);
    moLaiCaseXong(p, x.caseXong, 'Case đã chốt — mở lại Case rồi đổi kết quả PA?');   // RKC-2b
    /* Đợt 39b: web cũ không gửi nội dung đợt tới → giữ bản lần ghi này đã đặt (đảo trả PA về bản cũ). PA đã sửa tiếp sau đó thì đảo không đụng, để nguyên. */
    if (vao.decision === 'keep' && vao.noiDung === undefined && revTiepTuc(x)?.new_description === iv.description) vao.noiDung = moTaPa(iv);
    const buoiTruoc = docBuoiCu(conn, chinh.id);   // TU-a: đọc TRƯỚC khi đảo (xoá lần ghi xoá theo dòng buổi)
    if (vao.cuoi?.ket === 'theo_doi') { kiemLucCase(x.c.id, vao.cuoi.luc); vao.cuoi = { ...vao.cuoi, luc: undefined }; }
    else vao.cuoi ??= x.cuoi;
    if (x.ban) daoLai(conn, x.ban, p.userId);
    daoKetQua(conn, p, x, []);
    const docMax = () => (conn.prepare('SELECT COALESCE(MAX(id), 0) m FROM case_followups').get() as any).m as number;
    docTruocGhi([docMax, () => docPaTheoId(iv.id), () => daDayCua(iv.id)]);   // hai câu sau: `updateResult` đọc đầu tiên
    const truocMax = docMax();
    updateResult(p, iv.id, vao.bai === undefined ? { ...vao, bai: docBai(chinh.metrics) } : vao, { boQuaKy: true, vangCu: chinh.next_step === 'complete' && iv.closed_reason === 'ket_thuc_som', diemCu: parseMetrics(chinh.metrics), khongTraCase: true,
      giuYeuCau: x.the?.loai, theRieng: !!x.the && !x.lyDoTruoc, giuKetThuc: x.quyetDinh === 'end' ? 'xong' : chinh.next_step === 'xin_ket_thuc' ? 'xin' : undefined, giuCu: laLanGhiCu(chinh, vao, buoiTruoc), buoiTruoc,
      nguoiDayCu: { userId: chinh.phu_trach_user_id ?? null, name: chinh.phu_trach_ten ?? null }, noteCu: String(chinh.note ?? '').trim(), tenPaCu: x.paMoi ? tenKhac(x.paMoi) : x.cuoi?.ket === 'theo_doi' ? x.cuoi.paMoi.ghiRoKhac : null });   // OV-12h: lần ghi cũ không số buổi
    const moi = conn.prepare('SELECT * FROM case_followups WHERE intervention_id = ? ORDER BY id DESC LIMIT 1').get(iv.id) as any;
    /* Quản lý sửa hộ: lần ghi vẫn là của người đã ghi (họ còn sửa tiếp được); ai sửa nằm ở nhật ký. */
    if (chinh.observer_user_id !== p.userId) {
      conn.prepare('UPDATE case_followups SET observer_user_id = ? WHERE id > ? AND observer_user_id = ?').run(chinh.observer_user_id, truocMax, p.userId);
    }
    if (x.the) {
      if (moi.next_step === chinh.next_step) {
        let du: Record<string, unknown> = {};
        try { du = JSON.parse(x.the.du_lieu ?? '{}'); } catch { du = {}; }
        conn.prepare('UPDATE yeu_cau_duyet SET ly_do = ?, du_lieu = ? WHERE id = ?')
          .run(chuTheMoi(x, moi), JSON.stringify({ ...du, followupId: moi.id }), x.the.id);
      } else if (x.lyDoTruoc) {
        boPhanNoi(conn, x.the, x.lyDoTruoc, x.nguoiXinSau);
      }
    }
    /* Báo QL Mini Test của lần cũ còn chờ mà lần mới không ghi Mini Test (ngày ghi sửa về trước mốc) → tự đóng. */
    if (x.mt && (conn.prepare(`SELECT 1 FROM mini_test m WHERE m.id = ? AND ${MINI_TEST_CHO_SQL()}`).get(x.mt.id))) {
      chotYeuCau(conn, { loai: 'bao_len_mini_test', doiTuongLoai: 'mini_test', doiTuongId: x.mt.id }, 'tu_dong', { lyDo: 'Kết quả cuối đã sửa' });
    }
    writeAudit({ actorUserId: p.userId, action: 'case.result.edit', entityType: 'case_intervention', entityId: iv.id,
      entityLabel: iv.description ?? iv.kind, before: anhLanGhi(chinh), after: anhLanGhi(moi) });
}
/**
 * Đợt 39b (A10): HOÀN TÁC LẦN SỬA KẾT QUẢ PA gần nhất, mọi quyết định: trả đúng các dòng lần sửa đã đổi. Chỉ người vừa sửa, trong `HOAN_TAC_PHUT`, còn quyền ghi
 * kết quả PA; đã có thay đổi sau đó (kỳ sau, Head trả lời…) → 409, không đổi dòng nào. Nhật ký `case.result.edit_undo`.
 */
export const hoanTacSuaKetQua = (p: Principal, paId: number) => ghiGop(() => {
  const conn = db();
  const lanGhi = () => conn.prepare('SELECT * FROM case_followups WHERE intervention_id = ? ORDER BY id DESC LIMIT 1').get(paId) as any;
  /* Lần sửa mới nhất, kể cả đã hoàn tác: bấm hai lần không lùi tiếp về lần sửa trước nữa. */
  const ban = () => conn.prepare(`SELECT * FROM ghi_dao WHERE loai = 'sua_ket_qua' AND bang = 'case_interventions' AND doi_tuong_id = ? ORDER BY id DESC LIMIT 1`).get(paId) as BanGhiDao | undefined;
  docKhiMo([() => { const iv = docPaTheoId(paId); if (iv) loadCase(iv.case_id); }, lanGhi, ...tungCau(24, (i) => () => { const g = ban(); if (g && !g.dao_luc) cauDaoLai(conn, g)[i]?.(); })]);
  const caseId = tx(() => {
    const iv = docPaTheoId(paId);
    if (!iv) throw notFound('Không tìm thấy phương án.');
    const c = loadCase(iv.case_id), f = lanGhi(), g = ban();
    const mt = f?.mini_test_id ? conn.prepare('SELECT * FROM mini_test WHERE id = ?').get(f.mini_test_id) as any : null;
    if (!vuaLamTrongHanHoanTac(p, f?.observer_user_id, f?.created_at) && !(mt && quyenGhiMiniTest(p, mt))) kiemQuyenPa(p, iv, c);
    if (g && g.nguoi !== p.userId) throw forbidden('Chỉ người vừa sửa mới hoàn tác được.');
    if (!g || g.dao_luc || Date.now() - Date.parse(g.luc) > HOAN_TAC_PHUT * 60_000) throw conflict('Không hoàn tác được nữa.');
    /* Sau lần sửa đã có thẻ khác chờ cùng (loại, đối tượng) với thẻ sắp về chờ: `ux_ycd_dang_cho` chỉ cho một. */
    if (conn.prepare(`SELECT 1 FROM json_each(?1) m JOIN json_each(m.value, '$.truoc') t JOIN yeu_cau_duyet y ON y.trang_thai = 'cho' AND y.doi_tuong_loai = json_extract(t.value, '$.doi_tuong_loai')
        AND y.doi_tuong_id = json_extract(t.value, '$.doi_tuong_id') AND y.loai = json_extract(t.value, '$.loai')
      WHERE json_extract(m.value, '$.bang') = 'yeu_cau_duyet' AND json_extract(t.value, '$.trang_thai') = 'cho'
        AND y.id NOT IN (SELECT json_extract(t2.value, '$.__r') FROM json_each(?1) m2 JOIN json_each(m2.value, '$.truoc') t2 WHERE json_extract(m2.value, '$.bang') = 'yeu_cau_duyet') LIMIT 1`).get(g.du_lieu)) {
      throw conflict('Đã có yêu cầu mới đang chờ cho cùng việc này, không hoàn tác được.');
    }
    conn.pragma('defer_foreign_keys = ON');   // chèn lại dòng con trước dòng cha
    daoLai(conn, g, p.userId);
    moiHanTheCuaPa(paId);
    writeAudit({ actorUserId: p.userId, action: 'case.result.edit_undo', entityType: 'case_intervention', entityId: paId, entityLabel: iv.description ?? iv.kind,
      before: f ? anhLanGhi(f) : null, after: anhLanGhi(lanGhi()) });
    return iv.case_id as number;
  });
  return caseDetail(p, caseId);
});

/** OV-12h: lần ghi Tutor CŨ chưa có số buổi lẫn dòng Tutor, sửa mà không gửi phần Tutor → giữ như trước (không hỏi). TU18: gửi số buổi = sửa đủ phần Tutor.
    N339: lần ghi để trống số buổi vẫn có dòng Tutor — không phải lần ghi cũ. */
const laLanGhiCu = (f: any, vao: { soBuoi?: unknown; buoi?: unknown }, truoc: readonly DongBuoiCu[]) =>
  f.so_buoi == null && soBuoiTu(vao.soBuoi) === null && !truoc.length && !(Array.isArray(vao.buoi) && vao.buoi.length);

/**
 * HOÀN TÁC LẦN GHI KẾT QUẢ VỪA LƯU (OV-13b: "✓ Đã lưu · Hoàn tác" ở dòng ghi nhanh / panel) — cùng quyền + chặn như Sửa (`nguCanhSuaKetQua`): đảo hệ quả
 * (`daoKetQua`), bỏ thẻ Xin hỗ trợ của chính lần này, rút đề xuất đổi PA gửi cùng lần này. Không cần lý do; nhật ký `case.result.undo`.
 * Đợt 45: đi giao dịch gộp như `suaKetQua`.
 */
export const hoanTacKetQua = (...a: Parameters<typeof hoanTacKetQuaGoc>): ReturnType<typeof hoanTacKetQuaGoc> => ghiGop(() => hoanTacKetQuaGoc(...a));
function hoanTacKetQuaGoc(p: Principal, followupId: number) {
  const conn = db();
  const khoaTep: string[] = [];
  const daDuyetDoi = () => conn.prepare(`SELECT 1 FROM yeu_cau_duyet WHERE loai = 'de_xuat_pa' AND trang_thai = 'duyet' AND json_extract(du_lieu, '$.followupId') = ?`).get(followupId);
  const choDoi = () => conn.prepare(`SELECT * FROM yeu_cau_duyet WHERE loai = 'de_xuat_pa' AND trang_thai = 'cho' AND json_extract(du_lieu, '$.followupId') = ?`).all(followupId) as any[];
  docTruocSuaKetQua(p, followupId, null, [daDuyetDoi, choDoi]);
  const caseId = tx(() => {
    /* OV-13b: lần ghi kèm đề xuất đổi PA mà QL đã duyệt — PA mới đang chạy, PA gốc đã khép: không đảo được (nói trước câu chặn chung). */
    if (daDuyetDoi()) {
      throw badRequest('Head đã duyệt đổi PA — nhờ Head Huỷ quyết định (Chờ duyệt › Đã xử lý · 30 ngày) rồi Hoàn tác.');   // PTA 03/12 (④b): lối lui = Head huỷ quyết định
    }
    const x = nguCanhSuaKetQua(p, followupId);
    /* Rà #2600 (PTA): Hoàn tác = quyền ghi PA HIỆN TẠI (`kiemQuyenPa`) — hoặc người ghi lần đó còn trong `HOAN_TAC_PHUT` (GV cũ N71), hoặc người ghi / sửa được
       Mini Test của lần cuối Bổ trợ miễn phí. GV cũ hết hạn N71 không hoàn tác lần ghi nhiều ngày trước. */
    if (!vuaLamTrongHanHoanTac(p, x.chinh.observer_user_id, x.chinh.created_at) && !(x.mt && quyenGhiMiniTest(p, x.mt))) kiemQuyenPa(p, x.iv, x.c);
    if (x.chanDoi) throw badRequest(x.chanDoi);
    moLaiCaseXong(p, x.caseXong, 'Case đã chốt — mở lại Case rồi hoàn tác kết quả PA?', 'Mở lại và hoàn tác', { paVe: true });   // RKC-2b
    /* Lý do lần này nối vào thẻ gửi trước (có thể của người khác): bỏ phần nối, thẻ đó vẫn chờ. */
    if (x.the && x.lyDoTruoc) boPhanNoi(conn, x.the, x.lyDoTruoc, x.nguoiXinSau);
    else if (x.the) chotYeuCau(conn, { loai: x.the.loai, doiTuongLoai: 'intervention', doiTuongId: x.iv.id }, 'tu_dong', { nguoiDuyet: p.userId, lyDo: 'Giáo viên hoàn tác kết quả' });
    const choDoiTruoc = choDoi();
    for (const y of choDoiTruoc) {
      chotYeuCau(conn, { loai: 'de_xuat_pa', doiTuongLoai: 'intervention', doiTuongId: y.doi_tuong_id }, 'tu_dong', { nguoiDuyet: p.userId, lyDo: 'Giáo viên hoàn tác kết quả' });
      rutDoiPa(y);
    }
    const kq = x.chinh;
    /* Đợt 25a (a2): dòng Tutor đọc TRƯỚC khi đảo (đảo là xoá dòng). Một dòng thì số buổi của dòng để trống, form lấy theo a. */
    const buoi = canBuoiTutor({ kind: x.iv.kind }) ? docBuoiCu(conn, kq.id).map(buoiTuDong) : [];
    if (buoi.length === 1) buoi[0].soBuoi = null;
    const noiDung = x.ban ? null : noiDungDaGhi(x), quyetDinh = nhapQdDaGhi(x, choDoiTruoc);
    if (x.ban) daoLai(conn, x.ban, p.userId);
    daoKetQua(conn, p, x, khoaTep);
    /* PR-64 (K5): chữ vừa ghi không mất — thành nháp của PA (mở lại "Ghi kết quả" thấy ngay mức + nhận xét + phần Tutor). Đã có nháp thì giữ nháp đó. */
    const bai = docBai(kq.metrics);
    if (kq.outcome || kq.note || kq.so_buoi != null || buoi.length || bai.length || noiDung || quyetDinh) conn.prepare('UPDATE case_interventions SET nhap_ket_qua = ? WHERE id = ? AND nhap_ket_qua IS NULL')
      .run(JSON.stringify({ outcome: kq.outcome ?? '', note: kq.note ?? '', luc: nowIso(), boiId: p.userId, boi: p.fullName, ...(kq.so_buoi != null ? { soBuoi: kq.so_buoi } : {}),
        ...(kq.buoi_du_kien != null ? { buoiDuKien: kq.buoi_du_kien } : {}), ...(buoi.length ? { buoi } : {}), ...(bai.length ? { bai } : {}), ...(noiDung ? { noiDung } : {}), ...(quyetDinh ? { quyetDinh } : {}) }), x.iv.id);
    writeAudit({ actorUserId: p.userId, action: 'case.result.undo', entityType: 'case_intervention', entityId: x.iv.id,
      entityLabel: x.iv.description ?? x.iv.kind, before: anhLanGhi(x.chinh), after: null });
    traXacNhanNgam(p, x.iv.id);   // RKC-2b ③: lần ghi đầu đã xác nhận ngầm PA → PA về chờ xác nhận như trước
    return x.f.case_id as number;
  });
  xoaTepSauGiaoDich(khoaTep);
  return caseDetail(p, caseId);
}

/**
 * Rà chặn cứng ⑦ (mẫu RKC-2a "hỏi rồi mở lại"; rà #2603 PTA): thao tác trên PA của Case ĐÃ HOÀN THÀNH → hỏi một câu, đồng ý thì Mở lại Case (`moLaiCase`,
 * trả PA lần Hoàn thành đã khép nếu còn đảo được) rồi làm — cùng MỘT giao dịch (thao tác hỏng → Case không mở lại). Case chưa xong → làm thẳng.
 * Trước khi hỏi: người không mở lại được Case → câu "nhờ Head"; rồi THỬ cả lượt (mở lại + thao tác) trong giao dịch cuộn lại — thao tác sẽ hỏng (quyền,
 * điều kiện của chính nó) thì báo đúng lỗi đó, không hỏi một câu đồng ý xong vẫn hỏng.
 */
export function moLaiRoiLam<T>(p: Principal, caseId: number | null | undefined, cau: Parameters<typeof canXacNhan>[0], fn: () => T): T {
  if (!caseId || trangThaiCase(caseId) !== 'done') return fn();
  if (!coTheMoLaiCase(p, loadCase(caseId))) throw forbidden('Case đã chốt — nhờ Head (hoặc người hoàn thành được Case) mở lại Case rồi làm tiếp.');
  if (!daXacNhan(cau)) {
    const thu = { thuXong: true };
    try { tx(() => { moLaiCase(p, caseId); fn(); guiHetGhi(); throw thu; }); } catch (e) { if (e !== thu) throw e; }
    canXacNhan(cau, undefined, 'Mở lại và lưu');
  }
  return tx(() => { moLaiCase(p, caseId); return fn(); });
}
/** Case của một PA (null = không có PA — nơi gọi tự báo 404). */
export const caseCuaPa = (paId: number): number | null => (db().prepare('SELECT case_id FROM case_interventions WHERE id = ?').get(paId) as any)?.case_id ?? null;
const trangThaiCase = (id: number): string | undefined => (db().prepare('SELECT status FROM sos_cases WHERE id = ?').get(id) as any)?.status;
export const trangThaiCaseCuaPa = (paId: number) => { const id = caseCuaPa(paId); return id && trangThaiCase(id); };

/** RKC-2b: thao tác đảo kết quả PA trên Case đã hoàn thành → hỏi một câu rồi Mở lại (các) Case đó trong giao dịch của nơi gọi. */
function moLaiCaseXong(p: Principal, caseIds: readonly number[], cau: Parameters<typeof canXacNhan>[0], nut: Parameters<typeof canXacNhan>[2] = 'Mở lại và lưu', o: Parameters<typeof moLaiCase>[2] = {}): void {
  if (!caseIds.length) return;
  if (caseIds.some((id) => !coTheMoLaiCase(p, loadCase(id)))) throw forbidden(LY_DO_NHO_MO_LAI);
  canXacNhan(cau, undefined, nut);
  for (const id of new Set(caseIds)) moLaiCase(p, id, o);
}

const docDieuChinh = (conn: any, ids: readonly number[]) => conn.prepare(`SELECT * FROM case_intervention_revisions WHERE followup_id IN (${ids.map(() => '?').join(',')})`).all(...ids) as any[];
const docLanGhiTruoc = (conn: any, paId: number, id: number) => conn.prepare('SELECT observed_on FROM case_followups WHERE intervention_id = ? AND id < ? ORDER BY id DESC LIMIT 1').get(paId, id) as any;
/** Điều chỉnh của các lần ghi `ids` → nội dung PA về bản trước (`daoKetQua`, Xoá kết quả PA). */
function traDieuChinh(conn: any, ids: readonly number[]): void {
  /* Điều chỉnh: chỉ ô chưa ai đổi sau lần ghi (Sửa PA sau đó được giữ). Mọi CASE so với giá trị CŨ của dòng — SQLite đọc dòng trước khi ghi. */
  for (const r of docDieuChinh(conn, ids)) {
    conn.prepare(`UPDATE case_interventions SET
        description = CASE WHEN description IS ? THEN ? ELSE description END,
        performer_user_id = CASE WHEN performer_user_id IS ? AND performer_name IS ? THEN ? ELSE performer_user_id END,
        performer_name = CASE WHEN performer_user_id IS ? AND performer_name IS ? THEN ? ELSE performer_name END,
        followup_due = CASE WHEN followup_due IS ? THEN ? ELSE followup_due END,
        so_buoi = CASE WHEN so_buoi IS ? THEN ? ELSE so_buoi END
      WHERE id = ?`).run(r.new_description, r.old_description,
      r.new_performer_user_id, r.new_performer_name, r.old_performer_user_id,
      r.new_performer_user_id, r.new_performer_name, r.old_performer_name,
      r.new_followup_due, r.old_followup_due, r.new_so_buoi, r.old_so_buoi, r.intervention_id);
  }
}
/** PA về ngay trước lần ghi `r`: Kết thúc / Thay → đang chạy (đợt, hạn không đổi lúc đó); chu kỳ mới → đợt, hạn của chính lần ghi (`daoKetQua`, Xoá kết quả PA). */
function traPaVeTruocLanGhi(conn: any, r: any, pa: any, now: string): void {
  if (r.next_step === 'complete' || r.next_step === 'propose') {
    /* N331: Kết quả cuối của PA "Được thay" → về đúng "Được thay, còn nợ Kết quả cuối". */
    conn.prepare(`UPDATE case_interventions SET status = 'started', completed_date = NULL, closed_reason = ${LY_DO_KHI_MO_LAI},
        superseded_by = CASE WHEN ${LY_DO_KHI_MO_LAI} IS NOT NULL THEN superseded_by END, updated_at = ? WHERE id = ?`)
      .run(now, pa.id);
  } else {
    // shortcut: ngày mở đợt trước = ngày ghi lần trước (đợt đầu: ngày bắt đầu PA) — PA chạy từ ngày duyệt / xác nhận khác ngày bắt đầu lệch vài ngày, chỉ hiển thị; cần đúng tuyệt đối thì chụp PA vào nhật ký lúc ghi.
    const truoc = docLanGhiTruoc(conn, pa.id, r.id);
    conn.prepare(`UPDATE case_interventions SET status = 'started', cycle_no = ?, action_due = ${HAN_KQ_NGOAI_TAM()}, cycle_started_on = ?, updated_at = ? WHERE id = ?`)
      .run(r.cycle_no ?? 1, r.cycle_due ?? null, truoc?.observed_on ?? pa.started_date ?? null, now, pa.id);
  }
}

/**
 * ĐẢO hệ quả của một lần ghi Kết quả — TRONG giao dịch của `suaKetQua`, sau khi `nguCanhSuaKetQua` đã kiểm. Theo mẫu Huỷ
 * quyết định PA: Điều chỉnh (nội dung PA về bản trước, bỏ dòng lịch sử) · Thay PA (xoá PA mới chưa chạy + thẻ của nó) · Mini Test về "chưa ghi" (Case do
 * nó đóng mở lại) · PA về trạng thái ngay trước lần ghi (đợt, hạn) · bỏ dòng kết quả + mốc Hành trình · trạng thái Case. Thẻ Xin hỗ trợ: nơi gọi xử lý.
 */
function daoKetQua(conn: any, p: Principal, x: NguCanhSua, khoaTep: string[]): void {
  const { chinh } = x;
  const now = nowIso();
  traDieuChinh(conn, [chinh.id]);
  conn.prepare('DELETE FROM case_intervention_revisions WHERE followup_id = ?').run(chinh.id);
  /* Thay PA: PA mới chưa chạy (đã kiểm) xoá hẳn như Xoá PA; thẻ Đề xuất PA của nó tự đóng, không báo người sửa. */
  if (x.paMoi) {
    chotYeuCau(conn, { doiTuongLoai: 'intervention', doiTuongId: x.paMoi.id }, 'tu_dong', { nguoiDuyet: p.userId, lyDo: 'Giáo viên sửa kết quả — bỏ Thay PA' });
    for (const r of conn.prepare(`SELECT url FROM attachments WHERE kind = 'file' AND owner_type = 'case_intervention' AND owner_id = ?`)
      .all(x.paMoi.id) as any[]) khoaTep.push(r.url);
    for (const sql of CAU_XOA_PA) conn.prepare(sql).run(x.paMoi.id);
  }
  /* Case do Mini Test đóng mở lại (bỏ mốc đóng): lần ghi kèm Mini Test → mọi Case của bộ; lần khác (Mini Test đạt sẵn) → chỉ Case của PA này. */
  if (x.iv.kind === 'bo_tro_mien_phi') {
    for (const c of conn.prepare(`SELECT DISTINCT sc.id, sc.closed_at FROM case_interventions i JOIN sos_cases sc ON sc.id = i.case_id
        WHERE i.nhom_bo_tro = ? AND sc.status = 'done' AND sc.outcome_note LIKE 'Mini Test %≥ %' AND ${HV_CUA_CASE()} = ? AND (? OR sc.id = ?)`)
      .all(x.iv.nhom_bo_tro, x.c.eff_student_id, x.mt ? 1 : 0, chinh.case_id) as any[]) {
      conn.prepare(`UPDATE sos_cases SET status = 'open', outcome = NULL, outcome_note = NULL, outcome_decision = NULL, outcome_by = NULL, outcome_at = NULL,
          closed_by = NULL, closed_at = NULL, updated_at = ? WHERE id = ?`).run(now, c.id);
      conn.prepare('DELETE FROM case_milestones WHERE dedup_key = ?').run(`outcome:${c.id}:${c.closed_at}:end`);
    }
  }
  /* Mini Test về "chưa ghi". Thẻ Báo QL để `ghiMiniTestTrongTx` lần mới viết lại / đóng. */
  if (x.mt) {
    /* Rà #2561: "Không làm Mini Test" cũng về "chưa ghi" — thẻ Báo Head của nó đóng (lần mới ghi lại thì tạo lại). */
    if (x.mt.khong_lam != null) chotYeuCau(conn, { loai: 'bao_len_mini_test', doiTuongLoai: 'mini_test', doiTuongId: x.mt.id }, 'tu_dong', { lyDo: 'Kết quả cuối đã sửa / hoàn tác' });
    conn.prepare('UPDATE mini_test SET ty_le = NULL, khong_lam = NULL, ngay_lam = NULL, ghi_boi = NULL, ghi_luc = NULL, so_cau_dung = NULL, so_cau_tong = NULL WHERE id = ?').run(x.mt.id);
  }
  traPaVeTruocLanGhi(conn, chinh, x.iv, now);
  /* Đợt 54: thẻ xin Chốt Case của lần ghi này còn chờ mà bản chụp không đảo được (Head đã huỷ quyết định), hoặc vừa sống lại theo Mở lại Case → đóng. */
  if ((x.theCase || x.caseXong.length) && quanhLanGhi(chinh).the) {
    chotYeuCau(conn, { loai: 'ket_thuc_case', doiTuongLoai: 'sos_case', doiTuongId: chinh.case_id }, 'tu_dong', { nguoiDuyet: p.userId, lyDo: 'Giáo viên hoàn tác kết quả' });
  }
  if (chinh.next_step === 'complete' || chinh.next_step === 'propose') moLaiTheKetThuc(conn, x.iv.id);
  conn.prepare("DELETE FROM journey_events WHERE ref_table = 'case_followups' AND ref_id = ?").run(chinh.id);
  conn.prepare('DELETE FROM case_followups WHERE id = ?').run(chinh.id);
  dongBoTrangThaiCase(chinh.case_id);
}

/**
 * Sửa CHỮ của một lần ghi (giữ lựa chọn): dòng ghi, lý do Điều chỉnh, câu hỏi thẻ Xin hỗ trợ đang chờ, chi tiết Hành trình. Không đảo gì,
 * không chuông. Gọi TRONG giao dịch của `suaKetQua`.
 */
function suaChuKetQua(p: Principal, x: NguCanhSua, vao: VaoKetQua): void {
  const conn = db();
  const { chinh, iv } = x;
  /* Cùng quyền như lúc ghi (đường đảo kiểm qua `updateResult`); rà chặn cứng ③: người ghi (GV cũ N71, PA đã khép) sửa chữ lần của mình trong `HOAN_TAC_PHUT`. */
  if (!vuaLamTrongHanHoanTac(p, chinh.observer_user_id, chinh.created_at)) kiemQuyenPa(p, iv, x.c);
  const truocBuoi = docBuoiCu(conn, chinh.id);
  const cu = laLanGhiCu(chinh, vao, truocBuoi);   // OV-12h: lần ghi cũ (không số buổi) giữ như trước
  const vangKt = vao.ketThucVang === true;   // PTA 03/12: như `updateResult` — Kết thúc vì vắng: Nhận xét trống = lý do kết thúc
  const note = nhanXetGon(vao.note, chinh.note) || (vangKt ? String(vao.decisionNote ?? '').trim() : '');
  /* S4-LUAT (a): ghi chú (Tutor: ghép từ Nội dung các dòng) giữ nguyên chữ lần ghi cũ → không chặn ≥ 8 (lần ghi trước luật), như `kiemBuoiTutor`. */
  if (note !== String(chinh.note ?? '').trim() && !vangKt && !tutorKhongBuoi(iv, vao.soBuoi, cu) && chuThat(note, MAU_KET_QUA_PA).length < CHU_TOI_THIEU_CASE) throw loi(400, 'Ghi chú phải nói rõ quan sát được gì — ít nhất {n} ký tự.', { n: CHU_TOI_THIEU_CASE });
  if (iv.kind !== 'tutor' && vuotTran(note, TRAN_CHU.ketQuaPa, chinh.note)) throw loi(400, '{ten}: Tối đa {toiDa} ký tự (đang có {n}).', { ten: 'Ghi chú', toiDa: TRAN_CHU.ketQuaPa, n: note.length });   // N35
  const decisionNote = String(vao.decisionNote ?? '').trim() || null;
  if ((chinh.next_step === 'adjust' || chinh.next_step === 'propose') && !decisionNote) throw badRequest('Điều chỉnh hoặc thay phương án thì phải ghi Lý do.');
  if (chinh.next_step === 'ask_manager' && (decisionNote ?? '').length < CHU_TOI_THIEU_CASE) {
    throw loi(400, 'Xin ý kiến thì ghi rõ cần Head giúp gì, ít nhất {n} ký tự.', { n: CHU_TOI_THIEU_CASE });
  }
  if (chinh.next_step === 'xin_ket_thuc' && (decisionNote ?? '').length < LY_DO_KET_THUC_PA_TOI_THIEU) throw loi(400, 'Ghi lý do kết thúc PA, ít nhất {n} ký tự.', { n: LY_DO_KET_THUC_PA_TOI_THIEU });
  if (x.quyetDinh === null && chinh.outcome === 'insufficient' && !decisionNote) throw badRequest('"Chưa đủ dữ liệu" ở lần ghi cuối thì ghi Lý do.');
  if (chinh.next_step === 'ask_manager' && !x.the && x.chanDoi && decisionNote !== chinh.decision_note) {
    throw badRequest('Head đã trả lời Xin ý kiến — muốn hỏi thêm: gửi Xin ý kiến mới.');
  }
  const t = chuKetQuaTuan(p, iv, x.c, vao, cu);   // `vao.buoiDuKien`: web cũ không gửi "b" → `suaKetQua` đã điền "b" cũ
  /* OV-12h · TU18: sửa lần ghi Tutor (mọi lần, kể cả lần cũ) — gửi dòng Tutor, hoặc lần ghi đã có dòng, thì kiểm như lúc ghi và thay; lần ghi cũ không gửi thì giữ. */
  const buoi = cu || (vao.buoi === undefined && !truocBuoi.length) ? null
    : buoiTutorCua(iv, t.soBuoiTuan, vao.buoi, truocBuoi);
  /* Rà #1862: thân không có `nguoiDay` (web mới: PA Tutor không còn ô Người dạy kỳ này) → giữ người đã ghi, không xoá. */
  const nd = vao.nguoiDay === undefined ? { userId: chinh.phu_trach_user_id ?? null, name: chinh.phu_trach_ten ?? null } : t.nguoiDay;
  const sau = { ...chinh, note, decision_note: decisionNote, remaining_issue: t.remainingIssue, so_buoi: t.soBuoiTuan, buoi_du_kien: t.buoiDuKien,
    phu_trach_user_id: nd?.userId ?? null, phu_trach_ten: nd?.name ?? null,
    metrics: vao.metrics === undefined && t.bai === null ? chinh.metrics : gopMetrics(vao.metrics === undefined ? parseMetrics(chinh.metrics) : t.metrics, t.bai ?? docBai(chinh.metrics)) };
  const doi = (['note', 'decision_note', 'remaining_issue', 'so_buoi', 'buoi_du_kien', 'phu_trach_user_id', 'phu_trach_ten', 'metrics'] as const)
    .some((k) => (sau[k] ?? null) !== (chinh[k] ?? null)) || vao.evidenceAttemptId !== undefined || buoi !== null;
  const doiNoiDung = suaNoiDungTiepTuc(p, x, vao.noiDung);
  if (!doi) { if (doiNoiDung) ghiNkSuaKetQua(p, x, { noiDung: doiNoiDung.truoc }, { noiDung: doiNoiDung.sau }); return; }
  /* TU18: lịch sử ghi cả dòng Tutor trước → sau (chỉ khi có gửi dòng Tutor). */
  const buoiTruoc = buoi ? truocBuoi.map(buoiTuDong) : null;
  ghiBuoiTutor(conn, p, chinh.id, buoi, x.c.class_id ?? null, truocBuoi);
  conn.prepare(`UPDATE case_followups SET note = ?, decision_note = ?, remaining_issue = ?, so_buoi = ?, buoi_du_kien = ?, phu_trach_user_id = ?, phu_trach_ten = ?,
      metrics = ?, evidence_attempt_id = CASE WHEN ? = 1 THEN ? ELSE evidence_attempt_id END
    WHERE id = ?`)
    .run(note, decisionNote, t.remainingIssue, t.soBuoiTuan, t.buoiDuKien, sau.phu_trach_user_id, sau.phu_trach_ten,
      sau.metrics ?? null,
      vao.evidenceAttemptId !== undefined ? 1 : 0, vao.evidenceAttemptId ?? null, chinh.id);
  if (chinh.next_step === 'adjust') conn.prepare('UPDATE case_intervention_revisions SET reason = ? WHERE followup_id = ?').run(decisionNote, chinh.id);
  if (x.theCase && note !== chinh.note) conn.prepare(`UPDATE yeu_cau_duyet SET ly_do = ?1, du_lieu = json_set(du_lieu, '$.note', ?1) WHERE id = ?2`).run(note, x.theCase.id);   // Đợt 54: Head đọc đúng kết luận mới
  if (x.the && decisionNote !== chinh.decision_note) {
    conn.prepare('UPDATE yeu_cau_duyet SET ly_do = ? WHERE id = ?')
      .run(chuTheMoi(x, { observed_on: chinh.observed_on, decision_note: decisionNote }), x.the.id);
  }
  conn.prepare(`UPDATE journey_events SET detail = ? WHERE ref_table = 'case_followups' AND ref_id = ?`)
    .run(chiTietKetQua(iv, chinh.next_step, note, decisionNote, t.remainingIssue), chinh.id);
  ghiNkSuaKetQua(p, x, { ...anhLanGhi(chinh), ...(buoiTruoc ? { buoi: buoiTruoc } : {}), ...(doiNoiDung ? { noiDung: doiNoiDung.truoc } : {}) },
    { ...anhLanGhi(sau), ...(buoi ? { buoi } : {}), ...(doiNoiDung ? { noiDung: doiNoiDung.sau } : {}) });
}
const ghiNkSuaKetQua = (p: Principal, x: NguCanhSua, before: object, after: object) => writeAudit({ actorUserId: p.userId, action: 'case.result.edit', entityType: 'case_intervention', entityId: x.iv.id,
  entityLabel: x.iv.description ?? x.iv.kind, before, after });
/**
 * Đợt 39b: sửa nội dung đợt tới của lần Tiếp tục gần nhất, không đảo gì (lần ghi giữ id, kỳ cũ giữ nội dung cũ). Còn đúng bản lần ghi đặt thì viết lại dòng lịch sử đó,
 * không thì thêm dòng gắn với lần ghi. Trả bản trước, sau để ghi nhật ký; null = không đổi.
 */
function suaNoiDungTiepTuc(p: Principal, x: NguCanhSua, noiDung: unknown): { truoc: string | null; sau: string | null } | null {
  const { chinh, iv } = x;
  const patch = x.quyetDinh === 'keep' ? noiDungTiepTuc(iv, noiDung) : null;
  if (!patch) return null;
  if (x.chanDoi) throw badRequest(x.chanDoi);
  const r = revTiepTuc(x);
  if (r && r.new_description === iv.description) {
    if (patch.description === r.old_description) db().prepare('DELETE FROM case_intervention_revisions WHERE id = ?').run(r.id);
    else db().prepare('UPDATE case_intervention_revisions SET new_description = ? WHERE id = ?').run(patch.description, r.id);
    db().prepare('UPDATE case_interventions SET description = ?, updated_at = ? WHERE id = ?').run(patch.description, nowIso(), iv.id);
  } else apDungDieuChinh(iv, patch, { followupId: chinh.id, actorUserId: p.userId, reason: LY_DO_TIEP_TUC, on: chinh.observed_on, source: 'tiep_tuc' });
  return { truoc: iv.description ?? null, sau: patch.description };
}

/**
 * ĐIỀN SẴN form Sửa kết quả (OV-7b) — PA như NGAY TRƯỚC lần ghi (đợt, hạn, nội dung trước Điều chỉnh, Đã dạy trừ tuần này), giá trị đã ghi (kể cả nội
 * dung Điều chỉnh, PA thay, Mini Test), `chan` = câu chặn đổi lựa chọn. Quyền + chặn như `suaKetQua`.
 */
export function moSuaKetQua(p: Principal, followupId: number) {
  const conn = db();
  const x = nguCanhSuaKetQua(p, followupId);
  const { f, iv } = x;
  const ten = (id: number | null) => (id ? (conn.prepare('SELECT full_name FROM users WHERE id = ?').get(id) as any)?.full_name ?? null : null);
  const rev = conn.prepare('SELECT * FROM case_intervention_revisions WHERE followup_id = ? ORDER BY id LIMIT 1').get(f.id) as any;
  const truoc = rev
    ? { description: rev.old_description, performerUserId: rev.old_performer_user_id, performer: ten(rev.old_performer_user_id) ?? rev.old_performer_name,
        soBuoi: rev.old_so_buoi, followupDue: rev.old_followup_due }
    : { description: iv.description, performerUserId: iv.performer_user_id, performer: ten(iv.performer_user_id) ?? iv.performer_name,
        soBuoi: iv.so_buoi, followupDue: iv.followup_due };
  const doiDot = f.next_step !== 'complete' && f.next_step !== 'propose';
  const daDay = Number((conn.prepare('SELECT COALESCE(SUM(so_buoi), 0) n FROM case_followups WHERE intervention_id = ? AND id != ?').get(iv.id, f.id) as any).n);
  const pm = x.paMoi;
  return {
    followupId: f.id as number, caseId: f.case_id as number, chan: x.chanDoi,
    /** Đợt 61: Case còn PA khác chạy, không kể PA chính lần ghi này mở (đổi lựa chọn thì PA đó mất) → nút lưu nói đúng "chốt" hay "xin chốt". */
    conPaChay: (conn.prepare(`SELECT id FROM case_interventions WHERE case_id = ? AND status = 'started'`).all(f.case_id) as { id: number }[])
      .some((r) => ![iv.id, x.paDotToi, pm?.id].includes(r.id)),
    pa: {
      id: iv.id as number, kind: iv.kind as string, description: (truoc.description ?? null) as string | null, performer: (truoc.performer ?? null) as string | null,
      performerUserId: (truoc.performerUserId ?? null) as number | null,
      actionDue: (doiDot ? f.cycle_due : iv.action_due) ?? null as string | null, cycleNo: (doiDot ? f.cycle_no : iv.cycle_no) ?? 1,
      batBuoc: iv.preset === 1, lanCuoi: x.quyetDinh === null,
      mocChu: iv.preset === 1
        ? mocChuPa({ span: iv.moc_quy_che ?? null, followupDue: truoc.followupDue ?? null, ...mtKeVaTuan(iv.case_id)(iv), daXacNhan: !!iv.confirmed_at,
          mtCuoi: iv.moc_quy_che === 'until_exam' ? mtCuoiNho((db().prepare('SELECT cycle_id FROM sos_cases WHERE id = ?').get(iv.case_id) as any)?.cycle_id) : null }, demoToday())
        : null,
      soBuoi: (truoc.soBuoi ?? null) as number | null, daDay,
      /** TU2-3: web đếm "Đã học x / tổng" theo `coTongBuoi` — PA quy chế SOS không đếm. */
      mocQuyChe: (iv.preset === 1 ? iv.moc_quy_che ?? null : null) as string | null,
    },
    giaTri: {
      outcome: f.outcome as string, note: (f.note ?? '') as string, bai: docBai(f.metrics), /** N547 ③: điểm đã ghi. */ diem: parseMetrics(f.metrics), remainingIssue: (f.remaining_issue ?? '') as string, decision: x.quyetDinh,
      decisionNote: (f.decision_note ?? '') as string, observedOn: f.observed_on as string,
      completedOn: (x.quyetDinh === 'end' ? iv.completed_date : null) as string | null, soBuoi: (f.so_buoi ?? null) as number | null,
      buoiDuKien: (f.buoi_du_kien ?? null) as number | null,
      /* OV-12h: dòng buổi Tutor đã ghi (lần ghi cũ: []); TU-a: đủ trường (3 ô trống = lần ghi trước TU-a, Sửa không bắt). */
      buoi: (conn.prepare(`SELECT ${COT_BUOI} FROM case_followup_buoi b WHERE b.followup_id = ? ORDER BY b.buoi_so`).all(f.id) as any[]).map(buoiTuDong),
      nguoiDay: f.phu_trach_user_id ? { userId: f.phu_trach_user_id as number, ten: ten(f.phu_trach_user_id) ?? `#${f.phu_trach_user_id}` }
        : f.phu_trach_ten ? { userId: null, ten: f.phu_trach_ten as string } : null,
      miniTest: x.mt ? { tyLe: x.mt.ty_le == null ? null : Math.round(x.mt.ty_le * 1000) / 10, ngay: x.mt.ngay_lam as string, dung: x.mt.so_cau_dung ?? null, tong: x.mt.so_cau_tong ?? null,
        khongLam: (x.mt.khong_lam ?? null) as string | null } : null,
      /** Rà #2561: lần ghi này kết thúc PA sớm (HV vắng không bù / Head kết thúc) — form Sửa mở lại đúng nhánh đó. */
      ketThucVang: f.next_step === 'complete' && iv.closed_reason === 'ket_thuc_som',
      /** Đợt 39b: nội dung cho đợt tới đang chạy; null = lần ghi cũ, chỉ sửa chữ. */
      noiDung: doiDot && !x.chanDoi ? moTaPa(iv) : null,
      /** Lựa chọn ở lần ghi cuối (null = lần thường, hoặc chỉ khép PA). */
      cuoi: x.cuoi,
      adjust: rev?.source === 'adjust' ? { description: rev.new_description as string | null, soBuoi: rev.new_so_buoi as number | null, performerUserId: rev.new_performer_user_id as number | null,
        performer: (ten(rev.new_performer_user_id) ?? rev.new_performer_name ?? null) as string | null } : null,
      newPlan: pm ? { kind: pm.kind as string, description: pm.description as string | null, soBuoi: pm.so_buoi as number | null,
        performerUserId: pm.performer_user_id as number | null, performer: (ten(pm.performer_user_id) ?? pm.performer_name ?? null) as string | null } : null,
    },
  };
}

/**
 * GỢI Ý ô "Bài, dạng bài" (Đợt 39b): chữ đã gõ ở 300 lần ghi mới nhất cùng kỹ năng — của chính người xem, hoặc có ở từ hai HV (chữ một GV khác gõ cho một HV
 * thì không ra). Chỉ trả tên bài, không trả kết quả. Quyền xem Case thường, không kèm quyền chỉ xem cả chi nhánh.
 */
export function goiYBai(p: Principal, caseId: number): string[] {
  const { c } = kiemXemCase(p, caseId);
  const rows = db().prepare(`SELECT ${HV_CUA_CASE()} AS hv, f.observer_user_id, f.metrics FROM case_followups f CROSS JOIN sos_cases sc ON sc.id = f.case_id
      WHERE sc.topic IS ? ORDER BY f.id DESC LIMIT 300`).all(c.topic ?? null) as { hv: number | null; observer_user_id: number | null; metrics: string | null }[];
  const gom = new Map<string, { chu: string; cuaToi: boolean; hv: Set<number | null> }>();
  for (const r of rows) for (const { bai } of docBai(r.metrics)) {
    if (!bai) continue;
    const khoa = bai.toLocaleLowerCase('vi');
    const g = gom.get(khoa) ?? { chu: bai, cuaToi: false, hv: new Set<number | null>() };
    g.cuaToi ||= r.observer_user_id === p.userId; g.hv.add(r.hv);
    gom.set(khoa, g);
  }
  return [...gom.values()].filter((g) => g.cuaToi || g.hv.size > 1).slice(0, 20).map((g) => g.chu);
}

/**
 * SỬA "XEM LẠI SAU HỖ TRỢ" lần mới nhất của Case (OV-7b, `recordFollowUp`) — người đã ghi + Quản lý, tại chỗ: kết quả quan sát, ghi chú, ngày.
 * Hành trình cùng dòng đổi chữ; nhật ký `case.followup.edit` trước → sau. Case đã hoàn thành: Mở lại trước.
 */
export function suaXemLai(p: Principal, followupId: number, input: { outcome?: string | null; note?: string | null; observedOn?: string | null }) {
  const conn = db();
  const f = conn.prepare('SELECT * FROM case_followups WHERE id = ?').get(followupId) as any;
  if (!f || f.next_step || f.metrics) throw notFound('Không tìm thấy lần xem lại.');
  const c = loadCase(f.case_id);
  if (f.observer_user_id !== p.userId && !can(p, PERMISSIONS.CASE_APPROVE, { classId: c.class_id, studentId: c.eff_student_id })) {
    throw forbidden('Chỉ người đã ghi lần xem lại này hoặc Head sửa được.');
  }
  requireSuaCase(p, c, 'Bạn không có quyền ghi nhận theo dõi cho Case này.');   // cùng quyền như `recordFollowUp`
  /* RKC-2a: lần xem lại không có hệ quả → sửa được cả khi Case đã hoàn thành (nhật ký `case.followup.edit`). */
  /* RKC-2b: lần xem lại không có hệ quả đảo → sửa được MỌI lần (nhật ký `case.followup.edit`), không chỉ lần gần nhất. */
  const outcome = input.outcome === undefined ? f.outcome : input.outcome || null;
  if (outcome && !(FOLLOWUP_OUTCOMES as readonly string[]).includes(outcome)) throw badRequest('Kết quả quan sát không hợp lệ.');
  const note = input.note === undefined ? f.note : chuTuDo(input.note, 'Ghi chú', TRAN_CHU_DAI);
  const observedOn = input.observedOn ?? f.observed_on;
  if (!isIsoDate(observedOn)) throw badRequest('Ngày quan sát không hợp lệ.');
  if (observedOn > demoToday()) throw badRequest('Không ghi được ngày quan sát ở tương lai.');
  if (outcome === f.outcome && note === f.note && observedOn === f.observed_on) return caseDetail(p, f.case_id);
  return tx(() => {
    conn.prepare('UPDATE case_followups SET outcome = ?, note = ?, observed_on = ? WHERE id = ?').run(outcome, note, observedOn, f.id);
    conn.prepare(`UPDATE journey_events SET title = ?, detail = ?, event_date = ? WHERE ref_table = 'case_followups' AND ref_id = ?`)
      .run(`Xem lại sau hỗ trợ${outcome ? `: ${outcome}` : ''}`, note, observedOn, f.id);
    writeAudit({ actorUserId: p.userId, action: 'case.followup.edit', entityType: 'case_followup', entityId: f.id, entityLabel: caseTitleOf(c),
      before: { outcome: f.outcome, note: f.note, observedOn: f.observed_on }, after: { outcome, note, observedOn } });
    return caseDetail(p, f.case_id);
  });
}

/** PR-PA (§8): người giữ việc Kết quả của các PA trong MỘT Case (`c` từ `loadCase`: lớp hiện tại trước). */
const giuCuaCase = (c: any, ivs: readonly any[]) => nguoiGiuKetQua(ivs.map((iv) => ({
  id: iv.id, topic: c.topic ?? null, nhomBoTro: iv.nhom_bo_tro ?? null, classId: c.class_id ?? null, ownerUserId: c.owner_user_id ?? null, nguoiDay: nguoiDayPa(iv),
  pa: iv, studentId: c.eff_student_id ?? null,   // N83: kỳ quá hạn → người giữ lúc hạn (quyền ghi theo cùng người)
})), demoToday());
const laBoTro = (iv: any) => iv.kind === 'bo_tro' || iv.kind === 'bo_tro_mien_phi';
/**
 * N71 (chủ SP 25/11: "case tự tạo thì cho thêm sang đến t3 tuần sau ghi nốt kết quả cuối"): PA GV TỰ TẠO (không theo quy chế, không bổ trợ) đang chạy mà em vừa
 * chuyển lớp — Người dạy (GV cũ) giữ việc "Ghi kết quả PA" + quyền ghi tới THỨ BA TUẦN SAU ngày chuyển (`hanGvCuGhiPa`), ghi một lần là xong; sau đó việc về chủ Case
 * mới như cũ (M-04). PA theo quy chế / bổ trợ đi luật riêng (`quyenBoTro`, GV-CU-BO-TRO). Ngày chuyển = ngày bắt đầu ghi danh đang học, khi có ghi danh khác rời
 * đúng ngày đó. Một câu nhỏ, chỉ khi người xem là Người dạy của PA tự tạo đang chạy.
 */
export const hanGvCuTuNgayChuyen = (ngayChuyen: string): string => addDays(mondayOfDate(ngayChuyen), 8);
/**
 * Ngày chuyển (null = không thuộc luật): em đang học lớp mới từ ngày đó, ghi danh lớp CŨ rời đúng ngày đó (`transferred` / `completed`) và lớp cũ là lớp Người dạy
 * có phân công; Người dạy chưa ghi kết quả từ ngày đó. Cùng câu cho quyền (`hanGvCuCuaPa`), Công việc 2b', bảng kỹ năng, Ngăn Case, chỉ số. `sid` = biểu thức id em.
 * M-04 (chuyển lớp) chỉ đổi chủ Case, không đổi `performer_user_id` — Người dạy giữ nguyên (phép kiểm N71).
 */
/**
 * N79 (rà PTA #2367): Case (category `cat`) thuộc ô của lần đổi `dg` — CÙNG luật `chonViecChuyen` / `caseThuocO`: ô môn → đúng kỹ năng (W chung = W1 · W2);
 * ô GVCN → Case không kỹ năng, hoặc kỹ năng GV cũ thôi dạy ở lớp; PA không kỹ năng của GV rời hẳn lớp (`roiLop`). GV dạy L + R đổi R: PA L không thuộc lần đổi.
 */
export function SQL_DOI_KHOP_CASE(dg: string, cat: string): string {
  const kn = `(CASE WHEN ${CO_KY_NANG_HANG_MUC_SQL(cat)} THEN ${cat} END)`;
  const day = (them: string) => `EXISTS (SELECT 1 FROM teacher_assignments tk WHERE tk.class_id = ${dg}.class_id AND tk.user_id = ${dg}.nguoi_cu AND tk.status = 'active'${them})`;
  return `((${dg}.khoa != 'gvcn' AND (${kn} = ${dg}.khoa OR (${dg}.khoa = 'writing' AND ${kn} IN ('writing1', 'writing2'))))
    OR (${dg}.khoa = 'gvcn' AND (${kn} IS NULL OR NOT ${day(` AND tk.is_core = 0 AND tk.skill = ${kn}`)}))
    OR (${kn} IS NULL AND NOT ${day('')}))`;
}
/*
 * N79 (chủ SP 28/11, PTA 30/11): nhánh thứ hai — ĐỔI GV ở lớp em đang học (lần đổi đã áp, Người dạy = GV cũ, Case / PA chưa chuyển — `chuyenCaseSauHan`):
 * GV cũ ghi kết quả cuối tới THỨ BA tuần hiệu lực (mốc + 1). Trả `hiệu lực − 7 ngày` để `hanGvCuTuNgayChuyen` (thứ Hai + 8) ra đúng thứ Ba đó — cùng cột,
 * cùng nơi dùng (quyền, Công việc 2b', Ngăn Case, chỉ số). Đổi giữa tuần (thứ Tư…) → hạn đã qua (Case chuyển ngay lúc áp như cũ).
 */
export function SQL_GV_CU_GHI_PA(iv: string, sid: string): string { return `SELECT NULLIF(MAX(COALESCE((SELECT substr(cur.started_at, 1, 10) FROM enrollments cur
   WHERE cur.student_id = ${sid} AND cur.status = 'active'
     AND EXISTS (SELECT 1 FROM enrollments x WHERE x.student_id = cur.student_id AND x.id != cur.id AND x.status IN ('transferred', 'completed')
                   AND substr(x.ended_at, 1, 10) = substr(cur.started_at, 1, 10)
                   AND EXISTS (SELECT 1 FROM teacher_assignments ta WHERE ta.class_id = x.class_id AND ta.user_id = ${iv}.performer_user_id AND ta.status = 'active'))
     AND NOT EXISTS (SELECT 1 FROM case_followups f WHERE f.intervention_id = ${iv}.id AND date(f.created_at, '+7 hours') >= substr(cur.started_at, 1, 10))
   ORDER BY cur.id DESC LIMIT 1), ''),
   COALESCE((SELECT date(dg.hieu_luc, '-7 days') FROM doi_phan_cong dg
   WHERE dg.nguoi_cu = ${iv}.performer_user_id AND dg.trang_thai = 'da_ap' AND dg.nguoi_moi IS NOT NULL AND dg.nguoi_moi != dg.nguoi_cu
     AND dg.class_id IN (SELECT eg.class_id FROM enrollments eg WHERE eg.student_id = ${sid} AND eg.status = 'active')
     AND ${SQL_DOI_KHOP_CASE('dg', `(SELECT scg.category FROM sos_cases scg WHERE scg.id = ${iv}.case_id)`)}
     AND NOT EXISTS (SELECT 1 FROM case_followups f WHERE f.intervention_id = ${iv}.id AND date(f.created_at, '+7 hours') >= dg.hieu_luc)
   ORDER BY dg.hieu_luc DESC LIMIT 1), '')), '') AS ngay`; }
/** Cột `gv_cu_ngay` cho câu đọc PA sẵn có (0 câu thêm) — chỉ tính ở PA tự tạo đang chạy có Người dạy. */
export function COT_GV_CU_NGAY(iv: string, sid: string): string { return `CASE WHEN ${iv}.status IN ('planned', 'started') AND COALESCE(${iv}.preset, 0) != 1
  AND ${iv}.kind NOT IN ('bo_tro', 'bo_tro_mien_phi') AND ${iv}.performer_user_id IS NOT NULL THEN (${SQL_GV_CU_GHI_PA(iv, sid)}) END` }
/** Hạn GV cũ (Người dạy) của MỘT PA, không theo người xem — null = không trong hạn / không thuộc luật. Dòng có cột `gv_cu_ngay` thì không hỏi DB. */
export function hanGvCuCuaPa(iv: any, homNay = demoToday()): string | null {
  if (!iv.performer_user_id || iv.preset === 1 || laBoTro(iv) || (iv.status !== 'planned' && iv.status !== 'started')) return null;
  const ngay = ('gv_cu_ngay' in iv ? iv.gv_cu_ngay : nho(`gv-cu-pa:${iv.id}`, () => (db().prepare(`SELECT (${SQL_GV_CU_GHI_PA('iv', 'sc.student_id')}) AS ngay FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id WHERE iv.id = ?`)
    .get(iv.id) as any)?.ngay ?? null)) as string | null;
  if (!ngay) return null;
  const han = hanGvCuTuNgayChuyen(ngay);
  return homNay <= han ? han : null;
}
export const hanGvCuGhiPa = (p: Principal, iv: any, homNay = demoToday()): string | null => (iv.performer_user_id === p.userId ? hanGvCuCuaPa(iv, homNay) : null);
/** Mức Case mặc định từ kết quả PA — cùng luật form Chốt Case (nhãn trùng nhau; "Chưa đủ dữ liệu" không có mức → null). */
export const mucCaseTuKetQuaPa = (outcome: string): CaseOutcome | null =>
  CASE_OUTCOMES.find((x) => CASE_OUTCOME_LABEL[x] === FOLLOWUP_OUTCOME_LABEL[outcome as keyof typeof FOLLOWUP_OUTCOME_LABEL]) ?? null;
/** N71: lần ghi cuối của GV cũ có chốt Case không (`outcome` undefined = chưa chọn: chỉ xét Case + PA). Một câu đếm PA còn mở khác. */
export function gvCuDongCase(c: any, caseId: number, paId: number, outcome?: string): CaseOutcome | null | true {
  if (c.origin_kind !== 'teacher_report' || c.status === 'done') return null;
  if (outcome !== undefined && !mucCaseTuKetQuaPa(outcome)) return null;
  const khac = db().prepare(`SELECT 1 FROM case_interventions WHERE case_id = ? AND id != ? AND status NOT IN ('cancelled', 'completed') LIMIT 1`).get(caseId, paId);
  if (khac) return null;
  return outcome === undefined ? true : mucCaseTuKetQuaPa(outcome);
}
/** PR-LT2a (Q9): PA Bổ trợ do người dạy (mặc định GVCN cho FOU) ghi — `quyenBoTro`; PA khác theo kỹ năng (C02). */
const quyenPaTheoVaiTro = (p: Principal, iv: any, c: any) => laBoTro(iv)
  ? quyenBoTro(p, { ...iv, ctx: { classId: c.class_id ?? null, studentId: c.eff_student_id ?? null, topic: c.topic ?? null } }) || laNguoiGiuMiniTestCuaPa(p, iv)
  : (can(p, PERMISSIONS.SOS_EDIT, sosEditCtx(c)) || suaDuocCaseLtCu(p, c)) && !giuNguoiKhac(p, iv.case_id, c);   // N140: Case giữ ở GV cũ — GV lớp mới chưa ghi   // PA có luật riêng (người giữ việc `giuCuaCase`, GV cũ N71) — không qua `suaDuocCase` của Case

/**
 * OV-12e: `ghiDuoc` của NHIỀU PA một lần (dòng panel số liệu) — CÙNG luật `caseDetail` (người giữ việc || `quyenPaTheoVaiTro`), ngữ cảnh lấy từ cột
 * đã JOIN (`class_id` = lớp hiện tại của em trước, lớp của lượt sau — như `loadCase`), kèm cổng xem Case của `caseDetail`. Người giữ việc theo lô.
 * shortcut: PA bổ trợ miễn phí (`mt:`) mà người xem không có quyền theo vai hỏi thêm `laNguoiGiuMiniTestCuaPa` từng PA (hiếm: chỉ GVBM giữ Mini Test) — gom lô nếu đo thấy chậm.
 */
export function ghiDuocPaMany(p: Principal, rows: readonly {
  id: number; kind: string; performer_user_id: number | null; case_id: number; nhom_bo_tro: string | null;
  topic: string | null; class_id: number | null; eff_student_id: number | null; owner_user_id: number | null;
}[]): Map<number, boolean> {
  const ngay = demoToday();
  /* Cổng xem của `caseDetail`: giữ việc một PA đang chạy của Case, hoặc ATTEMPT_VIEW — không qua thì Ngăn Case 403, nút "Ghi kết quả" vô ích
     (vd. người dạy PA bổ trợ khi em đã chuyển lớp). PA đang chạy của các Case: một câu mỗi lô. */
  const caseCua = new Map(rows.map((r) => [r.case_id, r]));
  const dangChay: (DongGiuKetQua & { caseId: number })[] = [];
  theoLo([...caseCua.keys()], (lo, ph) => {
    for (const iv of db().prepare(`SELECT id, case_id, nhom_bo_tro, performer_user_id, kind, action_due, started_date, cycle_started_on, so_buoi, followup_due, preset, closed_reason, ky_4_tuan_tu FROM case_interventions WHERE case_id IN (${ph}) AND status IN ('planned', 'started')`)
      .all(...lo) as any[]) {
      const c = caseCua.get(iv.case_id)!;
      dangChay.push({ id: iv.id, caseId: iv.case_id, topic: c.topic, nhomBoTro: iv.nhom_bo_tro ?? null, classId: c.class_id, ownerUserId: c.owner_user_id, nguoiDay: nguoiDayPa(iv), pa: iv, studentId: c.eff_student_id });
    }
  });
  const giuChay = nguoiGiuKetQua(dangChay, ngay);
  const giuCase = new Set(dangChay.filter((d) => giuChay.get(d.id) === p.userId).map((d) => d.caseId));
  /* N207 ②: người giữ việc của PA đang chạy lấy từ `giuChay` (dòng đủ cột hạn — kỳ quá hạn về người LÚC HẠN, N83, như Công việc); nơi gọi (panel số liệu)
     không gửi cột hạn. PA không chạy → tính từ dòng nơi gọi như cũ. */
  const conLai = rows.filter((r) => !giuChay.has(r.id));
  const giuKhac = conLai.length ? nguoiGiuKetQua(conLai.map((r) => ({ id: r.id, topic: r.topic, nhomBoTro: r.nhom_bo_tro, classId: r.class_id, ownerUserId: r.owner_user_id,
    pa: r, studentId: r.eff_student_id })), ngay) : new Map<number, number | null>();
  const giu = { get: (id: number) => (giuChay.has(id) ? giuChay.get(id) : giuKhac.get(id)) };
  const xem = (r: typeof rows[number]) => giuCase.has(r.case_id) || can(p, PERMISSIONS.ATTEMPT_VIEW, { classId: r.class_id, studentId: r.eff_student_id })
    || (r.owner_user_id === p.userId && suaDuocCase(p, { id: r.case_id, class_id: r.class_id, eff_student_id: r.eff_student_id, topic: r.topic, owner_user_id: r.owner_user_id }));   // N219 A2: như `kiemXemCase`
  return new Map(rows.map((r) => [r.id, xem(r) && (giu.get(r.id) === p.userId || quyenPaTheoVaiTro(p, r, r) || !!hanGvCuGhiPa(p, r))]));   // N71
}

/** PR-PA: quyền ghi Kết quả / Sửa PA của MỘT PA — một chỗ. Người giữ việc (§8) luôn ghi được, dù không qua quyền theo vai trò. */
export function kiemQuyenPa(p: Principal, iv: any, c: any, msg = 'Bạn không có quyền cập nhật kết quả của Case này.', /** N71: chỉ đường GHI KẾT QUẢ (không Sửa / Đổi PA). */ ketQua = true) {
  if (quyenPaTheoVaiTro(p, iv, c) || giuCuaCase(c, [iv]).get(iv.id) === p.userId) return 'thuong' as const;
  if (ketQua && hanGvCuGhiPa(p, iv)) return 'gv-cu' as const;   // N71: GV cũ ghi nốt kết quả tới T3 tuần sau ngày em chuyển
  if (laBoTro(iv)) throw forbidden(msg);
  requireSuaCase(p, c, msg);   // ném kèm gợi ý quyền
}

/** PR-PA: PA chưa chạy (quy chế chưa xác nhận, chờ Quản lý duyệt) hoặc đã khép → không ghi Kết quả, không Sửa PA. */
function chanPaChuaChay(iv: any, chuaXacNhan: string) {
  if (iv.preset === 1 && !iv.confirmed_at) throw badRequest(chuaXacNhan);
  if (iv.approval_state === 'pending') throw badRequest('Phương án này đang chờ Head duyệt — việc thực hiện chưa bắt đầu.');
  if (iv.status === 'cancelled') throw badRequest('Phương án này đã huỷ — thêm PA mới nếu cần.');
  if (iv.status === 'completed') throw badRequest('Phương án này đã kết thúc — muốn ghi tiếp thì Hoàn tác / Sửa lần ghi cuối, hoặc Mở lại PA ở thẻ PA.');   // rà chặn cứng ⑥
}

/**
 * SỬA PA (PR-PA §8) — cùng form Thêm PA; Loại khoá (đổi loại là Thay). Quyền như Kết quả (`kiemQuyenPa`).
 * Số buổi ≥ đã dạy (null = xoá); Ngày bắt đầu chỉ đổi khi PA chưa có Kết quả. Ô người: gửi BẤT KỲ khoá nào trong ba
 * (`performerSelf` / `performerUserId` / `performerName`) = đặt lại (cả ba trống = xoá người); không gửi khoá nào = giữ. Tự học: bỏ qua người.
 * Không đổi gì → trả Case, không ghi. Đổi → MỘT dòng nhật ký `sua_pa` (cũ → mới) + audit `intervention.edit` cho mỗi dòng đổi.
 * PA bổ trợ nhiều môn: chỉ đổi PA này (Đợt 11 · Việc 7).
 */
export function suaPa(p: Principal, interventionId: number, input: {
  description?: string | null; /** Đợt 39b: đổi Tên phương án của PA "Khác". */ ghiRoKhac?: string | null; soBuoi?: unknown; kind?: string; startedDate?: string | null;
  performerSelf?: boolean; performerUserId?: number | null; performerName?: string | null;
}) {
  const conn = db();
  const iv = conn.prepare('SELECT * FROM case_interventions WHERE id = ?').get(interventionId) as any;
  if (!iv) throw notFound('Không tìm thấy phương án.');
  kiemQuyenPa(p, iv, loadCase(iv.case_id), 'Bạn không có quyền sửa PA này.', false);
  /* RKC-2b: PA đã kết thúc vẫn sửa được nội dung / số buổi / người (ghi `sua_pa` + nhật ký) — chỉ PA chưa chạy (chờ xác nhận / chờ duyệt, N3) và PA đã huỷ còn chặn. */
  if (iv.status !== 'completed') chanPaChuaChay(iv, 'PA theo quy chế chưa xác nhận — sửa ngay trong Xác nhận PA.');
  if (input.kind !== undefined && input.kind !== iv.kind) throw badRequest('Không đổi được Loại PA — đổi loại thì chọn Thay PA.');
  const description = moTaSauSua(iv, input);
  const soBuoi = soBuoiMoi(iv, input.soBuoi, daDayCua(interventionId));
  const { performerUserId, performerName } = nguoiSauSua(p, iv, input);
  /* RKC-2b: PA đã có Kết quả vẫn đổi Ngày bắt đầu được — chỉ không sau lần ghi Kết quả đầu (dữ liệu không thể đúng); hạn kỳ đã ghi giữ nguyên. */
  const kqDau = (id: number) => (conn.prepare('SELECT MIN(observed_on) d FROM case_followups WHERE intervention_id = ?').get(id) as any)?.d as string | null;
  let startedDate = (iv.started_date ?? null) as string | null;
  if (input.startedDate && input.startedDate !== startedDate) {
    if (!isIsoDate(input.startedDate)) throw badRequest('Ngày bắt đầu không hợp lệ.');
    const dau = kqDau(interventionId);
    if (dau && input.startedDate > dau) throw loi(400, 'Ngày bắt đầu phải trước lần ghi Kết quả đầu ({x}).', { x: ngayNgan(dau) });
    startedDate = input.startedDate;
  }
  const mat = (r: any) => ({
    description: (r.description ?? null) as string | null, soBuoi: (r.so_buoi ?? null) as number | null,
    performerUserId: (r.performer_user_id ?? null) as number | null, performerName: (r.performer_name ?? null) as string | null,
    startedDate: (r.started_date ?? null) as string | null,
  });
  type Mat = ReturnType<typeof mat>;
  const sau: Mat = { description, soBuoi, performerUserId, performerName, startedDate };
  const truoc = mat(iv);
  const doi = (Object.keys(sau) as (keyof Mat)[]).filter((k) => sau[k] !== truoc[k]);
  if (!doi.length) return caseDetail(p, iv.case_id);
  return tx(() => {
    /* Chu kỳ đầu đang chạy (chưa có Kết quả) tính lại từ Ngày bắt đầu mới — như lúc Thêm PA. */
    const doiChuKy = sau.startedDate !== truoc.startedDate && iv.status === 'started' && !!iv.cycle_started_on && !!sau.startedDate && !kqDau(iv.id);
    /* Rà #2561 (N131 ①): đổi Số buổi 1 ↔ nhiều trên PA đang chạy → lưới kỳ đổi (1 tuần ↔ 2 / 4 tuần): hạn kỳ tính lại = kỳ đầu sau lần ghi gần nhất. */
    const doiLuoi = !doiChuKy && iv.status === 'started' && !!iv.action_due && (Number(sau.soBuoi) === 1) !== (Number(truoc.soBuoi) === 1);
    const ghiCuoi = doiLuoi ? (conn.prepare('SELECT MAX(observed_on) d FROM case_followups WHERE intervention_id = ? AND next_step IS NOT NULL').get(iv.id) as any)?.d ?? null : null;
    const { batDau, moc, ky4Tu } = paKyCua(iv);
    const hanMoi = doiChuKy ? hanKyGhiKetQua(sau.startedDate!, null, sau.soBuoi, moc)
      : doiLuoi ? hanKyGhiKetQua(batDau, ghiCuoi && kyDai(batDau, null, ky4Tu) ? addDays(ghiCuoi, 2) : ghiCuoi, sau.soBuoi, moc, ky4Tu) : iv.action_due ?? null;   // PA 4 tuần: ghi sớm tới 2 ngày vẫn là đã ghi kỳ đó
    conn.prepare(`UPDATE case_interventions SET description = ?, so_buoi = ?, performer_user_id = ?, performer_name = ?, started_date = ?,
        cycle_started_on = ?, action_due = ${HAN_KQ_NGOAI_TAM()}, ky_4_tuan_tu = CASE WHEN ? THEN NULL ELSE ky_4_tuan_tu END, updated_at = ? WHERE id = ?`)
      .run(sau.description, sau.soBuoi, sau.performerUserId, sau.performerName, sau.startedDate,
        doiChuKy ? sau.startedDate : iv.cycle_started_on ?? null, hanMoi, doiChuKy ? 1 : 0, nowIso(), iv.id);   // đổi ngày bắt đầu khi chưa ghi: M tính lại từ hạn đầu mới
    datKy4Tuan(conn, iv.id, iv.kind, sau.startedDate ?? batDau, sau.soBuoi);
    ghiBanDieuChinh({
      iv, source: 'sua_pa', reason: 'Sửa PA', on: demoToday(), actorUserId: p.userId, followupId: null,
      after: { ...sau, followupDue: iv.followup_due ?? null },
    });
    writeAudit({
      actorUserId: p.userId, action: 'intervention.edit', entityType: 'case_intervention', entityId: iv.id,
      entityLabel: `Case ${iv.case_id} · ${iv.kind}`, before: truoc, after: sau,
    });
    return caseDetail(p, iv.case_id);
  });
}

/**
 * CÒN GÌ CHẶN VIỆC HOÀN THÀNH CASE — mục 7.7 [5].
 *
 * Case chỉ đóng được khi MỌI phương án đã khép lại và không còn gì đang chờ. Và một Case
 * CHƯA CÓ PHƯƠNG ÁN NÀO cũng không đủ điều kiện đóng: đếm được "0 phương án còn mở" không
 * có nghĩa là đã làm gì cho em.
 *
 * Trả về danh sách lý do để giao diện nói rõ CÒN THIẾU GÌ, thay vì làm mờ một cái nút và
 * để người dùng tự đoán.
 */
export function closeBlockers(caseId: number): string[] {
  const r = chanHoanThanhCua(caseId);
  return r.an ? [r.dong!] : r.ly_do;
}

/** N201: lộ trình của Case — nhớ theo request (bảng kỹ năng hồ sơ HV nạp sẵn từ dòng Case, trước: một câu mỗi Case có PA "tới kỳ thi"). */
const CASE_CYCLE = ['case-cycle:', `SELECT id AS case_id, cycle_id FROM sos_cases WHERE id IN (${DS_JSON})`] as const;
/** PR-SOS (K3 §4a, K3-09): chặn Hoàn thành — PA theo quy chế chưa khép thì ẨN nút (`an`) + một dòng; còn lại lý do như cũ. */
export function chanHoanThanhCua(caseId: number) {
  const rows = docNhoTheoId(NAP_CASE.paChan[0], [caseId], NAP_CASE.paChan[1]).get(caseId) ?? [];
  const mtKe = mtKeVaTuan(caseId);
  const mtCuoi = rows.some((r) => r.preset === 1 && r.moc_quy_che === 'until_exam') ? mtCuoiNho(docNhoTheoId(CASE_CYCLE[0], [caseId], CASE_CYCLE[1]).get(caseId)?.[0]?.cycle_id) : null;
  return chanHoanThanh(rows.map((r) => ({
    batBuoc: r.preset === 1, xong: r.status === 'completed', choDuyet: r.approval_state === 'pending', followupDue: r.followup_due ?? null,
    mocChu: r.preset === 1 ? mocChuPa({ span: r.moc_quy_che ?? null, followupDue: r.followup_due ?? null, ...mtKe(r), daXacNhan: !!r.confirmed_at, mtCuoi }, demoToday()) : '',
  })));
}

/** Số thứ tự của một lượt + tuần thi của MT kế nó — nhớ theo request. */
const soLuot = (id: number) =>
  nhoTheoBang(['assessment_attempts', 'attempt_skills'], `so-luot:${id}`, () => db().prepare(`SELECT a.attempt_no, ${TUAN_MT_KE_SQL('a')} AS tuan_ke FROM assessment_attempts a WHERE a.id = ?`).get(id) as { attempt_no: number; tuan_ke: string | null });
/**
 * MT kế tiếp của lượt mà mỗi PA quy chế tính mốc (số + Thứ Hai tuần thi): `moc_tu_luot` (N331), không có thì mốc `opened`/`repeat` mới nhất không muộn hơn PA.
 * MỘT câu cho cả Case.
 */
export function mtKeVaTuan(caseId: number): (iv: { created_at: string; moc_tu_luot?: number | null }) => { mtKe: number | null; tuanMtKe: string | null } {
  const moc = docNhoTheoId(NAP_CASE.mocMt[0], [caseId], NAP_CASE.mocMt[1]).get(caseId) ?? [];
  return (iv) => {
    const m = iv.moc_tu_luot ? soLuot(iv.moc_tu_luot) : moc.find((x) => x.created_at <= iv.created_at) ?? moc[moc.length - 1];
    return { mtKe: m ? m.attempt_no + 1 : null, tuanMtKe: m?.tuan_ke ?? null };
  };
}
export const mtKeTheoPa = (caseId: number) => { const x = mtKeVaTuan(caseId); return (iv: Parameters<typeof x>[0]) => x(iv).mtKe; };

/** CAU-HINH-CASE-SOS: phiên bản nhóm nguyên nhân ghi vào `case_issues.taxonomy_version` (bản gốc = 1 như dữ liệu cũ). */
export const pbNguyenNhan = (): number => cauHinh('nguyen_nhan').id || 1;
/**
 * N213a (chủ SP 13/12): chương trình của Case — GỐC lúc mở (`goc_programme_code`, PR-DEPLOY 0b-3) trước, rồi lộ trình. MỘT hàm cho panel (`caseDetail`) và mọi
 * chỗ kiểm nhóm nguyên nhân (`xacNhanCase`, `suaCase`, nhận xét ô) — trước đây máy chủ kiểm theo lộ trình mới (BE) trong khi panel đưa nhóm G+V của FOU → 400.
 * Có gốc (mọi Case từ PR-DEPLOY): 0 câu; không có: một câu theo lộ trình.
 */
export function ctCuaCase(goc: string | null | undefined, cycleId: number | null | undefined): string | null {
  if (goc) return goc;
  if (!cycleId) return null;
  return (db().prepare('SELECT programme_code FROM learning_cycles WHERE id = ?').get(cycleId) as any)?.programme_code ?? programmeCodeOfCycle(cycleId);
}
/** Mã nhóm đang gắn trên Case — sửa / xác nhận Case giữ được nhóm Quản trị đã ẩn. */
export const maNhomCuaCase = (caseId: number): string[] =>
  (db().prepare('SELECT taxonomy_code FROM case_issues WHERE case_id = ?').all(caseId) as any[]).map((x) => x.taxonomy_code as string);
/** `primary_ref` = "mã|phiên bản" (một câu con cho cả hai) → { ma, pb }. */
export const tachMaNhom = (ref: string | null | undefined): { ma: string | null; pb: number | null } => {
  if (!ref) return { ma: null, pb: null };
  const i = ref.lastIndexOf('|');
  return i < 0 ? { ma: ref, pb: null } : { ma: ref.slice(0, i), pb: Number(ref.slice(i + 1)) || null };
};
