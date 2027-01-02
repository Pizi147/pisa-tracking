import { db } from '../db.ts';
import { PERMISSIONS, SO_TIN_GON, addDaysIso, chuHeThong, chuMotDong, moDuocThongBao, ngayTheoGioVN, tenMon, tinCuHon, type NavQuyen } from '../../../shared/domain/index.ts';
import { CO_THE_KHONG_THEO_DOI, LA_CASE_SOS, xuLyCaseMany } from '../cases/sosState.ts';
import { demoToday } from '../demoConfig.ts';
import { trangThaiYThuc } from '../yThuc/trangThai.ts';
import { loi } from '../util.ts';
import { can, loadPrincipal, lopDayDu, type Principal } from '../permissions.ts';
import { KIND_DA_BO_CHUONG } from '../migrate/prChuongTinBo.ts';
import { DUOI_HUY_KT, xepTin } from '../../../shared/domain/tinChuong.ts';
import { BANG_VIEC_MO, LOAI_GIAO } from '../worklist/giaoViec.ts';
import { BANG_KHUNG, khungConMo, laKhung } from '../worklist/khungViec.ts';

/** N638: một lần "Xem thêm" trả tối đa bấy nhiêu tin; tuần nhiều hơn thì bấm tiếp (`con`), không cắt lặng. Đợt 92: mỗi tin một dòng; cột `gop` không còn ai đọc. */
export const THONG_BAO_TOI_DA = 200;

/**
 * THÔNG BÁO CỦA MỘT NGƯỜI (R8, PR-Qb) — thêm `student_id`/`attempt_id` bằng LEFT JOIN đúng bảng của
 * từng `entity_type`, để `duongThongBao` (`shared/domain/duongHoSo.ts`) dựng đúng đường dẫn mà không
 * phải đoán theo chữ. Không đổi schema, không đổi cột cũ (`entity_type`, `entity_id`, `read_at`,
 * `title`, `body`) — Header vẫn đọc y hệt.
 *
 * `skill_move_requests` không tự có `student_id`: phải đi qua `assessment_attempts` của chính lượt
 * mà yêu cầu dời lịch đó thuộc về.
 *
 * PR-VAI-a (Q18, Q21): cùng MỘT câu thêm tên em, môn của Case, lớp em đang học và `con_viec` — Case còn chờ nguyên nhân / thẻ còn chờ
 * người duyệt (1) hay đã xong (0) — để chuông xếp Cần làm / Để biết (`nhomThongBao`) và viết dòng "bấm tới đâu" (`noiDenThongBao`).
 * PR-S6F-a: Case chờ nguyên nhân = CÙNG luật `awaitingCauseCaseIds` (Case từ SOS, không có thẻ "Không cần theo dõi" chờ QL); thẻ Báo QL
 * như thẻ chờ duyệt; thẻ bị từ chối còn việc khi chưa có thẻ cùng loại, cùng người, cùng em / lớp gửi SAU nó (đã sửa gửi lại → Để biết).
 */
/** Case của đối tượng một thẻ duyệt — `sos_case` là chính Case, `intervention` là Case của PA; thẻ khác (Ý thức, lịch…) NULL. */
const CASE_CUA_THE = (y: string) => `(CASE ${y}.doi_tuong_loai WHEN 'sos_case' THEN ${y}.doi_tuong_id
  WHEN 'intervention' THEN (SELECT ci.case_id FROM case_interventions ci WHERE ci.id = ${y}.doi_tuong_id) END)`;
/** Thẻ bị từ chối `y` đã được người xin GỬI LẠI bằng thẻ mới hơn (chuông hết "cần làm", "Yêu cầu của tôi" thôi đếm).
 * PR-Dọn: thẻ gắn Case phải cùng CASE (thẻ cho Case B không xoá việc của thẻ bị từ chối ở Case A); thẻ không gắn Case (Ý thức…) gửi lại là một đối tượng mới, nên so theo HV.
 * ponytail: nối thẻ cũ → thẻ mới bằng cột riêng nếu sau này có luồng gửi lại khác đối tượng. */
export const DA_GUI_LAI = (y: string) => `EXISTS (SELECT 1 FROM yeu_cau_duyet y2 WHERE y2.id > ${y}.id AND y2.loai = ${y}.loai AND y2.nguoi_xin IS ${y}.nguoi_xin
    AND y2.hoc_vien_id IS ${y}.hoc_vien_id AND y2.lop_id IS ${y}.lop_id AND ${CASE_CUA_THE('y2')} IS ${CASE_CUA_THE(y)})`;

/**
 * CHUONG-V2 (XM-3): thông báo tự động cũ (đồng bộ đã bỏ — chuông đọc việc từ `/my-work` ở web). Dòng cũ còn trong DB không đọc nữa (lọc trong SQL).
 * ponytail: dòng cũ để nguyên trong bảng (vài dòng / người, đi chỉ mục user_id); xoá hẳn bằng migrate nếu muốn bảng gọn.
 */
const KIND_TU_DONG_CU = ['cham_qua_han', 'case_chua_chot_pa', 'chot_lo_trinh', 'bao_ph_xu_ly', 'xuat_bc_ph_qua_han',
  /* Rà chuông 02/12: loại đã BỎ chuông, không còn sinh — dòng cũ không hiện ở Cập nhật. `huy_vang`: N38 (PR-MT-VANG) vắng 2 lần huỷ "không chuông / thẻ";
     `cham_cheo_qua_han`: T18 (chủ SP 06/11) Speaking chấm chéo quá hạn "chỉ ghi, thấy ở Công việc / Chấm Test, bỏ chuông". */
  ...KIND_DA_BO_CHUONG] as const;

/**
 * N235 (bảng chốt C1, `thiet-ke/v40/v40-ghi-chu.md`): tin vào tab "Đang theo dõi" = tin của việc mình ĐÃ GIAO hoặc ĐANG THEO DÕI (bình luận, xong, đổi hạn, đổi người, quá hạn…).
 * Chỗ gửi đã chọn sẵn link theo vai người nhận (`duongTinViec`: người phụ trách `?viec=`, người theo dõi / người giao `?theo-doi=`) → đọc theo link, không bảng chỗ gửi riêng.
 * Thêm: "Đề nghị hạn mới" gửi người giao (`de-nghi-han:`). Trừ "nhắc tên bạn" (`bl:nhac:` — link Đang theo dõi nhưng là tin cho chính mình). Còn lại (giao cho mình, SOS, tin sáng Báo cáo PH…) chỉ ở Tất cả.
 * ponytail: bình luận việc tay (không phải Vận hành) gửi người phụ trách cũng mang link `?theo-doi=…&bl=` → vào Đang theo dõi; thêm cột vai người nhận nếu cần tách.
 */
const LA_THEO_DOI = (n: string) => `((${n}.duong LIKE '/cong-viec?theo-doi=%' AND ${n}.dedup_key NOT GLOB 'bl:nhac:*') OR ${n}.dedup_key GLOB 'de-nghi-han:*')`;
export const TAB_CHUONG = ['tat-ca', 'theo-doi', 'danh-dau'] as const;
export type TabChuong = (typeof TAB_CHUONG)[number];
const TIN_CUA_TAB: Record<TabChuong, string> = { 'tat-ca': '', 'theo-doi': `AND ${LA_THEO_DOI('n')}`, 'danh-dau': 'AND n.danh_dau = 1' };

/**
 * N279 ①: tin "Việc mới · Trao đổi với PH" ẩn khi việc đã BỎ (GV rút, GVCN thu hồi, Hoàn tác chuyển lớp, lượt huỷ…) — lọc lúc đọc, MỘT chỗ cho mọi
 * đường bỏ việc; việc mở lại thì tin tự hiện lại. Việc xoá hẳn: `donViec` gỡ tin.
 * ponytail: tin lô ("n HV", link /cong-viec) không lọc — tin không giữ id từng việc; cần thì ghi danh sách id vào tin.
 */
const TIN_BAO_PH_DA_BO = `(COALESCE(n.dedup_key, '') GLOB 'bao-ph-moi:*' AND n.duong <> '/cong-viec' AND EXISTS (SELECT 1 FROM viec_bao_ph b WHERE b.id = n.entity_id AND b.trang_thai = 'bo'))`;

/** N279 ②: tin "Duyệt xử lý vi phạm" CHƯA ĐỌC ẩn khi thẻ không còn chờ (duyệt, từ chối, rút, tự chốt…) — lọc lúc đọc như trên; Huỷ quyết định thì thẻ chờ lại, tin tự hiện. Đã đọc: giữ làm lịch sử. */
const TIN_DUYET_DA_XONG = `(COALESCE(n.dedup_key, '') GLOB 'duyet-yt:*' AND n.read_at IS NULL AND COALESCE(ycd.trang_thai, '') <> 'cho')`;

/** N295 ⑩: tin "Việc mới" của họp vi phạm CHƯA ĐỌC ẩn khi phần họp đã bỏ (thu hồi, Head huỷ, huỷ họp) — lọc lúc đọc như trên; họp mở lại thì tin tự hiện. Phần xoá hẳn: `donViec` gỡ tin. */
const HOP_DA_BO = (n: string) => `(COALESCE(${n}.dedup_key, '') GLOB 'hop-moi:*' AND EXISTS (SELECT 1 FROM meeting_phan mp WHERE mp.id = CAST(substr(${n}.dedup_key, 9) AS INTEGER) AND mp.trang_thai = 'bo'))`;
const TIN_HOP_DA_BO = `(n.read_at IS NULL AND ${HOP_DA_BO('n')})`;

/** N393: tin "thả cảm xúc" ẩn khi bình luận đã xoá (mềm hay cùng việc) — lọc lúc đọc như trên; Hoàn tác thì tin tự hiện, giữ nguyên đã đọc / chưa đọc. */
const TIN_CX_BL_XOA = (n: string) => `(COALESCE(${n}.dedup_key, '') GLOB 'bl:cx:*' AND NOT EXISTS (SELECT 1 FROM viec_binh_luan vb WHERE vb.id = CAST(substr(${n}.dedup_key, 7) AS INTEGER) AND vb.xoa_luc IS NULL))`;

/**
 * Đợt 23 · Việc 6 (N397): tin "Sắp tới giờ hạn" (`sap-gio:{loại}:{id}:{ngày giờ}`) ẩn khi việc đã xong / bỏ hoặc giờ hạn không còn đúng mốc trong khoá — lọc lúc đọc như trên, mở lại
 * thì tin tự hiện. Việc khung tính khi đọc: dòng của nó chỉ đóng ở lượt quét đêm nên trong ngày xét thêm bằng `khungHet`.
 */
const SAP_GIO_HET = (n: string): string => {
  const viec = `substr(${n}.dedup_key, 9, length(${n}.dedup_key) - 25)`, loai = `substr(${viec}, 1, instr(${viec}, ':') - 1)`, id = `CAST(substr(${viec}, instr(${viec}, ':') + 1) AS INTEGER)`;
  const het = ([...LOAI_GIAO, 'van_hanh'] as const).map((l) => (l === 'buoc_tiep' ? `WHEN 'buoc_tiep' THEN EXISTS (SELECT 1 FROM learning_cycles v WHERE v.id = ${id} AND v.buoc_tiep IS NOT NULL)`
    : laKhung(l) ? `WHEN '${l}' THEN EXISTS (SELECT 1 FROM ${BANG_KHUNG[l]} v WHERE v.id = ${id} AND v.trang_thai <> 'mo')`
      : `WHEN '${l}' THEN NOT EXISTS (SELECT 1 FROM ${BANG_VIEC_MO(l)!.bang} v WHERE v.id = ${id} AND ${BANG_VIEC_MO(l)!.mo})`));
  return `(COALESCE(${n}.dedup_key, '') GLOB 'sap-gio:*' AND (NOT EXISTS (SELECT 1 FROM viec_han_gio g WHERE g.loai = ${loai} AND g.ref_id = ${id} AND g.ngay || ' ' || g.gio = substr(${n}.dedup_key, -16))
    OR CASE ${loai} WHEN 'sos' THEN EXISTS (SELECT 1 FROM assessment_attempts a LEFT JOIN viec_sos_cha c ON c.attempt_id = a.id WHERE a.id = ${id} AND (a.status = 'cancelled' OR c.xong_luc IS NOT NULL))
      ${het.join('\n      ')} ELSE 0 END))`;
};
/** Tin "Sắp tới giờ hạn" từ hôm nay của việc khung đã hết mà dòng chưa đóng. ponytail: "Đọc hết" không xét tin này — việc mở lại thì tin hiện lại là đã đọc. */
const khungHet = (ds: readonly { id: number; dedup_key: string | null }[]): number[] => ds.filter((r) => {
  const m = /^sap-gio:(\w+):(\d+):(\S+)/.exec(r.dedup_key ?? '');
  return !!m && laKhung(m[1]) && m[3] >= demoToday() && !khungConMo(m[1], Number(m[2]));
}).map((r) => r.id);

/** Đợt 63a: HV đã Kết thúc học thì tin về HV ẩn, trừ chính tin nói điều đó: Kết thúc học, hẹn Kết thúc học (chưa đọc mà tới tuần), và tin huỷ hẹn sinh cùng lần đó (N553, N555). */
const TIN_KET_THUC = `(COALESCE(x.dedup_key, '') GLOB 'ket-thuc-hoc:*' OR COALESCE(x.dedup_key, '') GLOB 'nghi-hen:*Z:dung_hoc:*' OR COALESCE(x.dedup_key, '') GLOB 'hen-huy:*${DUOI_HUY_KT}')`;
/* Một mẫu câu cho mọi lượt đọc chuông (trang · id chưa đọc · tin chưa đọc của pop-up) — `con_viec`, HV nghỉ học cùng một luật. */
const cau = (trong: string, duoi: string) => `SELECT x.*, s.full_name AS ten_hv,
              /* N401 ⑩: tin cảm xúc lấy chữ bình luận lúc đọc — sửa bình luận thì tin không còn chữ cũ (xepLoai rút gọn). */
              CASE WHEN COALESCE(x.dedup_key, '') GLOB 'bl:cx:*' THEN (SELECT vb.noi_dung FROM viec_binh_luan vb WHERE vb.id = CAST(substr(x.dedup_key, 7) AS INTEGER)) END AS bl_chu,
              /* Đợt 23: id HV của tin nhiều HV → tên, bỏ HV nghỉ học / đã xoá; giữ thứ tự lúc gửi. */
              CASE WHEN x.hv IS NOT NULL THEN (SELECT json_group_array(json_object('id', h.id, 'ten', h.full_name, 'lop', (SELECT c.code FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE e.student_id = h.id AND e.status = 'active' ORDER BY e.id DESC LIMIT 1))) FROM json_each(x.hv) j CROSS JOIN students h
                WHERE h.id = j.value AND (h.status IS NOT 'finished' OR ${TIN_KET_THUC})) END AS hv_ten,
              (SELECT c.code FROM enrollments e JOIN classes c ON c.id = e.class_id
                WHERE e.student_id = x.student_id AND e.status = 'active' ORDER BY e.id DESC LIMIT 1) AS lop
         FROM (
           SELECT n.*, nb.full_name AS ten_boi,
                  COALESCE(sc.student_id, cs.student_id, aa.student_id, aa2.student_id, dm.student_id, ycd.hoc_vien_id,
                           CASE WHEN n.entity_type = 'student' THEN n.entity_id END,
                           CASE WHEN n.entity_type = 'viec_bao_ph' THEN (SELECT vb.student_id FROM viec_bao_ph vb WHERE vb.id = n.entity_id) END) AS student_id,
                  CASE WHEN n.entity_type = 'assessment_attempt' THEN n.entity_id ELSE smr.attempt_id END AS attempt_id,
                  CASE WHEN n.entity_type = 'viec_khoa' THEN (SELECT vk.khoa FROM viec_khoa vk WHERE vk.id = n.entity_id) END AS khoa_viec,
                  COALESCE(sc.category, sc.topic) AS mon_goc, cy.programme_code AS ct, cs.case_id, ycd.han_duyet AS han_the,
                  CASE WHEN ${LA_THEO_DOI('n')} THEN 1 ELSE 0 END AS theo_doi,
                  CASE
                    /* SL1 (C23): Case tạo tay giao người phụ trách — còn việc tới khi Case có PA (hoặc đã đóng). */
                    /* RA-LUONG-19: chỉ người ĐANG phụ trách còn việc — đổi người phụ trách thì chuông của người cũ thành "Để biết" (giữ lịch sử). */
                    WHEN n.kind = 'case_giao' THEN CASE WHEN sc.status != 'done' AND sc.owner_user_id = n.user_id
                      AND NOT EXISTS (SELECT 1 FROM case_interventions ci WHERE ci.case_id = sc.id AND ci.status != 'cancelled') THEN 1 ELSE 0 END
                    /* OV-11f (TQ-7): tín hiệu đã vào Case / đã rút → việc xong (Case có chuông riêng). P1 rà 11/11 G5-05: tín hiệu pending cũng KHÔNG còn việc —
                       hàng chờ "Xác minh" đã bỏ (cases/signals.ts), Công việc không đọc tín hiệu chờ → luôn Để biết. Trao đổi với PH về kết quả Test: còn khi việc phối hợp của lượt chưa làm. */
                    WHEN n.entity_type = 'case_signal' THEN 0
                    /* BAOPH-0 (N72 ⑤): Trao đổi với PH về kết quả Test là việc TVV (chuông từ /my-work của TVV) — tin cũ "nhờ TVV" của GVCN chỉ còn Để biết. */
                    WHEN n.entity_type = 'assessment_attempt' AND n.kind = 'phoi_hop' THEN 0
                    WHEN n.entity_type = 'sos_case' AND n.kind IN ('sos', 'sos_new') THEN
                      CASE WHEN sc.status != 'done' AND ${LA_CASE_SOS('sc')} AND NOT ${CO_THE_KHONG_THEO_DOI('sc')}
                                AND NOT EXISTS (SELECT 1 FROM case_issues ci WHERE ci.case_id = sc.id AND ci.role = 'primary') THEN 1 ELSE 0 END
                    /* SL1 (rà #502): đăng ký còn việc khi tài khoản còn chờ duyệt; đề nghị dời lịch còn việc khi còn chờ. */
                    /* #6 (rà 11/11 G3-7): Head đã duyệt đề xuất Ý thức → GVCN còn việc tới khi ghi "Đã thực hiện" (hoặc lần xử lý đổi khác). */
                    WHEN n.kind = 'yt_da_duyet' THEN CASE WHEN dm.status = 'da_duyet' THEN 1 ELSE 0 END
                    WHEN n.kind = 'dang_ky' AND n.entity_type = 'user' THEN CASE WHEN uu.approval_state = 'pending' THEN 1 ELSE 0 END
                    WHEN n.kind = 'schedule_move' AND n.entity_type = 'skill_move_requests' THEN CASE WHEN smr.status = 'pending' THEN 1 ELSE 0 END
                    WHEN n.entity_type = 'yeu_cau_duyet' AND n.kind IN ('duyet_moi', 'duyet_qua_han', 'bao_len') THEN
                      CASE WHEN ycd.trang_thai = 'cho' THEN 1 ELSE 0 END
                    WHEN n.entity_type = 'yeu_cau_duyet' AND n.kind = 'duyet_tu_choi' THEN
                      CASE WHEN ycd.trang_thai = 'tu_choi' AND NOT ${DA_GUI_LAI('ycd')} THEN 1 ELSE 0 END
                  END AS con_viec
             FROM notifications n
             LEFT JOIN sos_cases sc ON n.entity_type = 'sos_case' AND sc.id = n.entity_id
             LEFT JOIN learning_cycles cy ON cy.id = sc.cycle_id
             LEFT JOIN case_signals cs ON n.entity_type = 'case_signal' AND cs.id = n.entity_id
             LEFT JOIN assessment_attempts aa ON n.entity_type = 'assessment_attempt' AND aa.id = n.entity_id
             LEFT JOIN skill_move_requests smr ON n.entity_type = 'skill_move_requests' AND smr.id = n.entity_id
             LEFT JOIN assessment_attempts aa2 ON aa2.id = smr.attempt_id
             LEFT JOIN discipline_measures dm ON n.entity_type = 'discipline_measure' AND dm.id = n.entity_id
             LEFT JOIN yeu_cau_duyet ycd ON n.entity_type = 'yeu_cau_duyet' AND ycd.id = n.entity_id
             LEFT JOIN users nb ON nb.id = n.boi
             LEFT JOIN users uu ON n.kind = 'dang_ky' AND n.entity_type = 'user' AND uu.id = n.entity_id
            WHERE n.user_id = ? AND n.kind NOT IN (${KIND_TU_DONG_CU.map((k) => `'${k}'`).join(', ')}) AND NOT ${TIN_BAO_PH_DA_BO} AND NOT ${TIN_DUYET_DA_XONG} AND NOT ${TIN_HOP_DA_BO} AND NOT ${TIN_CX_BL_XOA('n')} AND NOT ${SAP_GIO_HET('n')} ${trong}
         ) x
         LEFT JOIN students s ON s.id = x.student_id
        WHERE (s.status IS NOT 'finished' OR ${TIN_KET_THUC})   -- NGHI-HOC-LUU-TRU (chủ SP 05/11): HV đã nghỉ học không hiện ở chuông; Học lại thì hiện lại
        ${duoi}`;

/** Pop-up tin mới (PR-TB3, N209 4.2): vài tin CỦA BẠN chưa đọc mới nhất. */
export const TIN_MOI_TOI_DA = 8;
/**
 * PR-TB3: tin CHƯA ĐỌC của chuông (HV nghỉ học bỏ — cùng câu `thongBaoCua`), kèm `/my-work` "Của tôi" (lượt làm mới sẵn có, không request thêm). MỘT câu.
 * Đợt 92 (N629): mỗi tin một dòng nên `n` · `moi` đếm từng tin; `moi` = tin tạo SAU lần mở chuông gần nhất (`users.chuong_xem_luc`, N235) — số trên chuông + "(n)" trên tab.
 * `ds` = `TIN_MOI_TOI_DA` tin của bạn mới nhất, `them` = tin của bạn chưa đọc còn lại. Dòng đếm luôn có, kể cả khi không tin nào là của bạn.
 */
export function tinChuaDoc(userId: number, bo: readonly number[] = [], p?: Principal): { n: number; moi: number; them: number; ds: any[] } {
  const rows = db().prepare(`WITH tin AS MATERIALIZED (${cau('AND n.read_at IS NULL AND n.id NOT IN (SELECT value FROM json_each(?))', '')})
    SELECT c.*, b.* FROM (SELECT COUNT(*) AS tong_dong, SUM(created_at > COALESCE((SELECT u.chuong_xem_luc FROM users u WHERE u.id = ?), '')) AS tong_moi, SUM(cua_ban = 1) AS tong_cua_ban,
        (SELECT json_group_array(json_object('id', id, 'dedup_key', dedup_key)) FROM tin WHERE loai = 'sap_gio') AS sap_gio FROM tin) c
      LEFT JOIN (SELECT * FROM tin WHERE cua_ban = 1 ORDER BY id DESC LIMIT ${TIN_MOI_TOI_DA}) b ON 1 = 1 ORDER BY b.id DESC`).all(userId, JSON.stringify(bo), userId) as any[];
  const { tong_dong, tong_moi, tong_cua_ban, sap_gio } = rows[0];
  const het = khungHet(JSON.parse(sap_gio));
  if (het.length) return tinChuaDoc(userId, het, p);
  const ds = rows.filter((r) => r.id !== null).map(({ tong_dong: _d, tong_moi: _m, tong_cua_ban: _c, sap_gio: _s, ...r }) => xepLoai(r));
  chiDeDoc(ds, userId, p);
  return { n: tong_dong, moi: tong_moi ?? 0, them: (tong_cua_ban ?? 0) - ds.length, ds };
}

/** Đợt 23: `hv` JSON id → `[{ id, ten }]`; tin cũ chưa xếp loại lúc gửi (trước Đợt 23, quá 14 ngày) xếp lúc đọc. */
function xepLoai(r: any) {
  r.title = chuHeThong(r.title); r.body = chuHeThong(r.body);   // N542
  if (r.bl_chu !== null) { const chu = [...chuMotDong(r.bl_chu)]; r.body = chu.length > 40 ? `${chu.slice(0, 40).join('').trimEnd()}…` : chu.join('') || null; }
  delete r.bl_chu;
  r.hv = r.hv_ten === null ? null : JSON.parse(r.hv_ten);
  delete r.hv_ten;
  if (r.loai === null) {
    const x = xepTin({ kind: r.kind, dedupKey: r.dedup_key ?? '', title: r.title, body: r.body, nhom: null });
    r.loai = x.loai; r.cua_ban = x.cua_ban;
  }
  return r;
}

/** Khoá việc trong link `/cong-viec?viec=…` của tin; không có → null. */
const khoaTrongDuong = (duong: string | null): string | null => (duong?.startsWith('/cong-viec?') ? new URLSearchParams(duong.slice(duong.indexOf('?') + 1)).get('viec') : null);
/**
 * Đợt 47 (N499): tin cũ trỏ tới chỗ không còn mở được thì chỉ để đọc — bỏ đường dẫn LÚC ĐỌC, dòng tin trong DB giữ nguyên (lớp mở lại thì bấm được như cũ):
 * ① "Bạn thôi {lớp}" mà người nhận hết quyền xem lớp · ② tin giao bài chấm (`score:{lớp}|…`) của lớp đã kết thúc hoặc đã xoá · ③ tin của hai việc đã bỏ (N500).
 * Quyền đọc từ `p` của request, trạng thái lớp từ bảng lớp đã nhớ (`lopDayDu`) → không thêm câu theo số tin.
 */
function chiDeDoc(rows: any[], userId: number, p?: Principal): void {
  for (const r of rows) {
    const khoa: string | null = r.khoa_viec ?? khoaTrongDuong(r.duong);
    delete r.khoa_viec;
    const lopCham = khoa ? /^score:(\d+)\|/.exec(khoa)?.[1] : undefined;
    const lop = lopCham ? lopDayDu().get(Number(lopCham)) : undefined;
    const bo = r.kind === 'thoi_day' ? r.entity_type === 'class' && !!r.duong && !can(p ??= loadPrincipal(userId), PERMISSIONS.ATTEMPT_VIEW, { classId: r.entity_id })
      : lopCham ? !lop || lop.status === 'finished' : !!khoa && /^(lich-su|bc-ph-qh):/.test(khoa);
    if (bo) { r.duong = null; if (r.entity_type === 'student') r.entity_type = ''; }   // tin gắn HV không có đường riêng thì web tự mở hồ sơ HV (`duongThongBao`)
  }
}

/** N235: mở chuông — số "(n)" về 0 (mọi tab trình duyệt: lần `/my-work` kế). MỘT câu ghi, chỉ dòng của chính người gọi. */
export function xemChuong(userId: number, luc: string): void {
  db().prepare('UPDATE users SET chuong_xem_luc = ? WHERE id = ?').run(luc, userId);
}

/** N235: đánh dấu / bỏ đánh dấu một tin — chỉ tin của CHÍNH người gọi (id người khác: 0 dòng, không báo lỗi lộ). Trả số dòng đổi. */
export function danhDau(userId: number, id: number, co: unknown): number {
  if (typeof co !== 'boolean') throw loi(400, 'Thiếu lựa chọn đánh dấu (co: true / false).');
  return Number(db().prepare('UPDATE notifications SET danh_dau = ? WHERE id = ? AND user_id = ?').run(co ? 1 : 0, id, userId).changes ?? 0);
}

/** Tin đang hiện của một tab, mới nhất trên cùng, cũ hơn `truoc`. Việc khung đã hết chỉ biết bằng mã (`khungHet`) → có thì đọc lại bỏ các tin đó, để đủ `soDong`. */
function docTin(userId: number, tab: TabChuong, truoc?: [string, number] | null, soDong?: number, bo: number[] = []): any[] {
  const rows = db().prepare(cau(`${TIN_CUA_TAB[tab]} ${truoc ? 'AND (n.created_at, n.id) < (?, ?)' : ''} AND n.id NOT IN (SELECT value FROM json_each(?))`,
    `ORDER BY x.created_at DESC, x.id DESC${soDong ? ` LIMIT ${soDong}` : ''}`)).all(userId, ...(truoc ?? []), JSON.stringify(bo)) as any[];
  const het = khungHet(rows);
  return het.length ? docTin(userId, tab, truoc, soDong, [...bo, ...het]) : rows;
}
const kiemTab = (tab: TabChuong) => { if (!(TAB_CHUONG as readonly string[]).includes(tab)) throw loi(400, 'Tab thông báo không hợp lệ.'); };

/** N235: tin của một tab chuông — Tất cả · Đang theo dõi (`LA_THEO_DOI`) · Đã đánh dấu. Không `soDong` = mọi tin. */
export function thongBaoCua(userId: number, tab: TabChuong = 'tat-ca', p?: Principal, soDong?: number) {
  kiemTab(tab);
  return hoanThien(docTin(userId, tab, null, soDong), userId, p);
}

/** Số tin của lần "Xem thêm" này: đủ 7 ngày gần nhất nếu tin kế tiếp còn nằm trong đó, không thì 7 ngày tính từ tin ấy (giờ VN, trọn ngày). */
function soTinTuan(ds: readonly any[]): number {
  const ngay = (n: any) => ngayTheoGioVN(n.created_at)!, gan = addDaysIso(demoToday(), -6);
  if (!ds.length) return 0;
  const tu = ngay(ds[0]) >= gan ? gan : addDaysIso(ngay(ds[0]), -6), k = ds.findIndex((n) => ngay(n) < tu);
  return Math.min(k < 0 ? ds.length : k, THONG_BAO_TOI_DA);
}

/**
 * N638: một trang chuông. Không `truoc` = lúc mở: `SO_TIN_GON` tin mới nhất + id mọi tin CHƯA ĐỌC của tab (`chuaDoc`; `theoDoi` = phần thuộc Đang theo dõi) để web đếm
 * đúng và "Đã xem hết" cả tin chưa tải. Có `truoc` (`mocTin` của tin cuối đang thấy) = bấm "Xem thêm": 7 ngày kế. `con` = còn tin cũ hơn nữa.
 * `nav` (Góc nhìn khác vai gốc, CA1-2): chỉ tin vai đang chọn mở được. ponytail: lúc đó đọc hết tin rồi lọc bằng mã; người nhiều tin nhất ~1.400 tin.
 */
export function trangTin(p: Principal, tab: TabChuong = 'tat-ca', truoc?: string | null, nav?: Partial<NavQuyen> | null) {
  kiemTab(tab);
  const m = truoc ? /^(\d{4}-\d\d-\d\dT[\d:.]+Z)_(\d+)$/.exec(truoc) : null;
  if (truoc && !m) throw loi(400, 'Mốc thông báo không hợp lệ.');
  const moc: [string, number] | null = m && [m[1], Number(m[2])], lay = (moc ? THONG_BAO_TOI_DA : SO_TIN_GON) + 1;
  const tat = nav ? thongBaoCua(p.userId, tab, p).filter((n) => moDuocThongBao(n, nav)) : null;
  const rows = tat ? tat.filter((n) => !moc || tinCuHon(n, { created_at: moc[0], id: moc[1] })).slice(0, lay) : docTin(p.userId, tab, moc, lay);
  const cat = rows.slice(0, moc ? soTinTuan(rows) : SO_TIN_GON), ds = tat ? cat : hoanThien(cat, p.userId, p), con = rows.length > cat.length;
  if (moc) return { ds, con };
  const chua = tat ? tat.filter((n) => !n.read_at) : chuaDocCua(p.userId, tab);
  return { ds, con, chuaDoc: chua.map((n) => n.id as number), theoDoi: chua.filter((n) => n.theo_doi).map((n) => n.id as number) };
}
/** Id tin chưa đọc đang hiện của tab — MỘT câu, một dòng trả về. */
function chuaDocCua(userId: number, tab: TabChuong): { id: number; theo_doi: number }[] {
  const ds = JSON.parse((db().prepare(`SELECT json_group_array(json_object('id', id, 'theo_doi', theo_doi, 'dedup_key', CASE WHEN dedup_key GLOB 'sap-gio:*' THEN dedup_key END)) AS ds
    FROM (${cau(`AND n.read_at IS NULL ${TIN_CUA_TAB[tab]}`, '')})`).get(userId) as any).ds) as { id: number; theo_doi: number; dedup_key: string | null }[];
  const het = new Set(khungHet(ds));
  return ds.filter((n) => !het.has(n.id));
}

/** Phần chung mọi tab: loại tin, môn, `con_viec` Ý thức, hạn của dòng. */
function hoanThien(rows: any[], userId: number, p?: Principal) {
  /* SL1 (N1): hạn của dòng — lưu sẵn (tự động, Case giao) → hạn thẻ duyệt → hạn việc tiếp của Case (`xuLyCaseMany`, một câu mỗi lô). */
  const caseCan = [...new Set(rows.filter((r) => !r.han && r.entity_type === 'sos_case').map((r) => r.entity_id as number))];
  const xl = caseCan.length ? xuLyCaseMany(caseCan, demoToday()) : null;
  /* SL1 (rà #502): "Cần xử lý" (Ý thức) còn việc khi em còn vi phạm bắt buộc xử lý chưa gửi — CÙNG `trangThaiYThuc` của Công việc. */
  const emYt = [...new Set(rows.filter((r) => r.kind === 'discipline' && r.entity_type === 'student').map((r) => r.entity_id as number))];
  const yt = emYt.length ? trangThaiYThuc(emYt, demoToday()) : null;
  for (const r of rows) {
    xepLoai(r);
    r.mon = r.mon_goc ? tenMon(r.ct ?? null, r.mon_goc) : null;
    if (yt && r.kind === 'discipline' && r.entity_type === 'student') {
      const em = yt.get(r.entity_id);
      r.con_viec = em?.conViecXuLy ? 1 : 0;   // LG-11: vi phạm mới chưa xem không còn là việc
    }
    r.han = r.han ?? r.han_the ?? (r.entity_type === 'sos_case' ? xl?.get(r.entity_id)?.han ?? null : null);
    delete r.mon_goc; delete r.ct; delete r.han_the;
  }
  chiDeDoc(rows, userId, p);
  return rows;
}

/** DON-LUONG A6: "Đánh dấu đã đọc" nhiều dòng — MỘT câu `json_each`, chỉ dòng của CHÍNH người gọi (id người khác bỏ qua, không báo lỗi lộ). */
export const DOC_NHIEU_TOI_DA = 2000;   // N638: "Đã xem hết" gồm cả tin chưa tải, một lần gửi cho trọn
export function docNhieu(userId: number, vao: unknown, ngay: string | null): number {
  const ids = Array.isArray(vao) ? vao.map(Number) : null;
  if (!ids?.length || ids.length > DOC_NHIEU_TOI_DA || ids.some((n) => !Number.isInteger(n) || n <= 0)) {
    throw loi(400, 'Danh sách thông báo không hợp lệ (tối đa {n} dòng).', { n: DOC_NHIEU_TOI_DA });
  }
  /* GD-19: `ngay` null = BỎ đọc (Hoàn tác "Đã xem hết" 10 giây) — cùng một câu, chỉ dòng của người gọi. */
  return Number(db().prepare(`UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS ${ngay ? 'NULL' : 'NOT NULL'} AND id IN (SELECT value FROM json_each(?))`)
    .run(ngay, userId, JSON.stringify(ids)).changes ?? 0);
}

/** "Đọc hết" (Q18): MỘT câu — chỉ tắt chấm chưa đọc của CHÍNH người gọi, không xoá dòng. Trả số dòng đã đánh dấu. */
export function docHet(userId: number, ngay: string): number {
  return Number(db().prepare(`UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL
      AND NOT (COALESCE(dedup_key, '') GLOB 'duyet-yt:*' AND NOT EXISTS (SELECT 1 FROM yeu_cau_duyet y WHERE y.id = entity_id AND y.trang_thai = 'cho'))
      AND NOT ${HOP_DA_BO('notifications')} AND NOT ${TIN_CX_BL_XOA('notifications')} AND NOT ${SAP_GIO_HET('notifications')}`)   /* N279 ②: tin đang ẩn (TIN_DUYET_DA_XONG, TIN_HOP_DA_BO, TIN_CX_BL_XOA, SAP_GIO_HET) không thành "đã đọc" */
    .run(ngay, userId).changes ?? 0);
}
