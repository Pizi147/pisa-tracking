/**
 * N91 (chủ SP 30/11, sửa N78 riêng cho Phối hợp SOS) — VIỆC CHÍNH "SOS · {HV}" của MỘT lần lên SOS (= một lượt Mock FT có việc phối hợp; khoá = id lượt, cùng khoá
 * tuyến `phoi_hop`). Không bảng bước: việc chính TÍNH khi đọc từ việc con sẵn có (việc GVCN `sos_coordination_actions`, việc TVV `viec_bao_ph.phoi_hop_id`, hai phần
 * `meeting_phan`); bảng phụ `viec_sos_cha` chỉ có dòng khi GVCN gia hạn / Hoàn thành; mô tả GVCN sửa ở `viec_mo_ta` (loai 'sos'); lịch sử ở `viec_giao_lan` (loai 'sos').
 *  · Phụ trách = GVCN lớp em đang học (không có → MỘT Head, N74). Hạn mặc định theo bước muộn nhất (`hanCha`, N479; tuyến mở trước mốc Đợt 35c: `sos_chinh` ngày từ lúc lên SOS); GVCN bấm hạn để gia hạn —
 *    KHÔNG dời hạn việc con (PTA chốt).
 *  · Trạng thái: GVCN bấm Hoàn thành → xong (việc con còn mở giữ nguyên — N86) · mọi việc con xong / bỏ → tự xong (lịch sử "Tự xong theo việc con") · còn lại mở.
 *  · Đợt 42a (N479): việc con xong hết = "phối hợp xong" (`xong_luc`); TUYẾN đóng (`dong`) tính khi đọc = phối hợp xong và lượt không còn Case mở (`CASE_MO`), không ghi gì thêm.
 *  · Mô tả: GVCN sửa (lịch sử); chưa sửa → lập sẵn (`moTaSosTuDong`: lượt · Overall / kỳ vọng · kỹ năng thiếu bao nhiêu). Mọi bước của tuyến (việc con) đọc chung.
 */
import { DS_JSON, datXetConSos, db, tx } from '../db.ts';
import { COORDINATION_REMOVE_REASON_LABEL, ENTRY_SKILLS, ENTRY_SKILL_LABEL, ENTRY_SKILL_SHORT, PERMISSIONS, TRAN_CHU_DAI, KHOA_QUA_HAN_CHUNG, type EntrySkill, KHONG_VIEC_GVCN_SOS, KIND_CHON_BUOC, LY_DO_VE_TAM, hanPhoiHop, hanSos, issueLabel, ngayTheoGioVN, paKyCua, tenKhac, toiKyGhi, type DongPaKy } from '../../../shared/domain/index.ts';
import { boVaiBpxl, can, type Principal } from '../permissions.ts';
import { TIN_HIEU_CASE_DA_XOA } from '../cases/signals.ts';
import type { ViecTiepNguoi } from '../cases/caseLop.ts';
import { addDays, badRequest, chuTuDo, conflict, forbidden, isIsoDate, notFound, nowIso } from '../util.ts';
import { notifyLo, writeAudit } from '../platform/audit.ts';
import { ghiTuXong, laNangCap, nguoiLam } from '../platform/nguCanhRequest.ts';
import { demoToday } from '../demoConfig.ts';
import { datGioHan, gioHan, gioHanLo, gioMoiCua, hanKemGio } from '../worklist/hanGio.ts';
import { gopTinDoi, mucDoi, mucHan, mucMoTa, mucThat, nhanDoi, thanDoi } from '../worklist/tinDoi.ts';
import type { MucDoi } from '../../../shared/domain/tinChuong.ts';
import { headCua } from '../worklist/nguoiNhan.ts';
import { giuQuanYThuc, quanYThucNho } from './access.ts';
import { ROI_LOP_SQL, nguoiGiuGoc } from '../cases/lucHan.ts';
import { BUOC_HAN, CHO_DOI_PA, CHON_DA_MO, CHUA_CHON, PA_DE_CHON, SOS_LUC, UNCONFIRMED_PRESET, hanCha } from '../cases/sosState.ts';
import { CHI_NHANH_EM } from './baoPhTvv.ts';
import { hoiDong, moTaSosTuDong } from './phoiHop.ts';
import { LEN_TAY_SQL, hetBoTuyen, nguoiBoSos } from './tuyen.ts';
import { HV_DANG_HOC_SQL, LUOT_SAU_THI_SQL } from '../students/tamDung.ts';
import { GhiDao, daoLai, luuGhiDao, timGhiDao } from '../platform/ghiDao.ts';
import { kiemNguoiNhanLo, laCxThuan, nguoiGiuHop, thuSuaXong, vaiHeadQt, vuaBo } from '../worklist/giaoViec.ts';
import { daBoTheoLichSu, theoDoiMacDinh, type NguoiMacDinh, type VaiMacDinh } from '../worklist/theoDoiMacDinh.ts';

export type ChaSos = {
  /** L17: số MT · cấp SOS · tuần thi (YYYY-MM-DD) của lượt — tiêu đề panel việc chính khi mở ngoài Công việc. */
  attemptNo: number | null; sos: number | null; tuanThi: string | null;
  /** S11 (mockup v35 c1): lúc lên SOS (việc con đầu tiên sinh) — ngày bước "Máy báo SOS" của Tuyến; cùng câu, 0 câu thêm. */
  sosLuc: string | null;
  attemptId: number; studentId: number; ten: string; phuTrach: { id: number; ten: string | null } | null;
  han: string | null; /** N326: giờ của hạn. */ gio: string | null; hanMacDinh: string | null; hanChon: string | null;
  trangThai: 'mo' | 'xong' | 'tu_xong'; xongLuc: string | null; xongBoi: string | null;
  /** N273 c9: việc chính khép vì lượt SOS mới (số MT của lượt mới) — `trangThai` 'tu_xong'. */ thay: number | null;
  /** N273 c19: Head đổi người phụ trách (`viec_sos_cha.phu_trach_id`) · người theo luật (GVCN / người giữ / Head) · người xem đổi được. */
  phuTrachTay: boolean; phuTrachLuat: { id: number; ten: string | null } | null; coTheDoiPhuTrach: boolean;
  /** E1 (mockup v33 e1): Case của lượt theo kỹ năng — chỉ khi panel việc chính cần + người xem được Case (`kemCase`). */
  cases?: CaseLuot[];
  /** N636: kỹ năng chưa đạt mà Case đã xoá; `caseXoaTho` là bản để `kemCha` xét quyền, không gửi web. */ caseXoa?: CaseXoa[]; caseXoaTho?: CaseXoaTho[];
  /** Đợt 41b: kỹ năng đã bỏ của lượt — `kemCha` (tuyen.ts) đưa lên `Tuyen.kyNangBo`. */ kyNangBo?: { caseId: number; ten: string; cho: boolean; lyDo: string }[];
  moTa: string | null; moTaTuDong: boolean; conMo: number; coTheSua: boolean;
  /** Đợt 42a: số Case còn mở của lượt (chỉ gửi cho người xem được Case của HV) · tuyến đã đóng: hết bước và hết Case, hoặc MT mới thay (người không xem được Case: tính theo bước). */
  conCase?: number; dong: boolean;
  /** N541: SOS về tạm nên việc đã rút, không còn việc con nào mở — không phải Hoàn thành; chốt lại thì việc tự về. */ veTam?: true;
  /** Đợt 42a: lượt MT liền trước cùng lộ trình có tuyến SOS (dòng gập "SOS trước") — chỉ khi `kemCase`; không có thì không có khoá này. */
  truoc?: { attemptId: number; mt: number; sos: number | null; tuan: string | null };
  /** Chủ SP 03/12 (dòng "2/4" ↔ Tuyến "Xong 6/6"): tổng việc con — CÙNG `CON_TONG` với dòng Công việc (`dongChaCongViec`); đầu Tuyến SOS đọc số này. */
  conTong: number;
  /** CV-M2b (PTA 02/12): khối Kết quả / ghi chú (`viec_ket_qua` loai 'sos') — GVCN / Head ghi (`coTheSua`), lưu qua `PUT /giao-viec/sos/:id/chu`. */
  /** N434: chưa mở tuyến → id dòng chọn bước (hạn việc chính đọc và ghi ở dòng đó). */ viecChon?: number;
  ketQua: { noiDung: string; suaBoi: string | null; suaLuc: string | null } | null;
  /** `ten`: tên người thêm / bỏ ở dòng `theo_doi`. */
  lichSu: { truong: string; cu: string | null; moi: string | null; nguoi: string | null; luc: string; ten?: string | null }[];
  /** PR SOS-chính (PTA 02/12): chi nhánh của HV (người nhận việc con / người theo dõi) · người theo dõi (`viec_theo_doi` loai 'sos') · việc con tay (`tasks.cha_loai` 'sos'). */
  branchId: number | null;
  /** PR ① (N167, L01a) · N258 · N470: `vai` + `nguon: 'mac_dinh'` = người theo dõi mặc định (GVCN · GVBM · TVV · Head CN · GĐCN — tính khi đọc, không dòng). */
  /** `giu` (N494 ④): đang giữ một bước — có tên ở đây, "Đang theo dõi" không thêm dòng (`sosMacDinh`). */
  theoDoi: { id: number; ten: string | null; vai?: VaiMacDinh; nguon?: 'mac_dinh'; giu?: true }[];
  /** PR ①: người mặc định kể cả người đã bỏ (T1) — thêm / bỏ dùng, web không cần. */
  macDinh: number[];
  viecCon: { id: number; ten: string; nguoi: string | null; han: string | null; gio?: string | null; tienDo: string }[];
  /** GVCN / Head thêm việc con được (việc chính chưa Hoàn thành tay). */
  quanViecCon: boolean;
};

/** Bảng phụ (migrate `prN91`, `schema.sql`). */
export const BANG_SOS_CHA = `CREATE TABLE IF NOT EXISTS viec_sos_cha (
  attempt_id INTEGER PRIMARY KEY REFERENCES assessment_attempts(id), han_chon TEXT, xong_luc TEXT, xong_boi INTEGER REFERENCES users(id), ly_do TEXT, phu_trach_id INTEGER REFERENCES users(id)
)`;
/** N273 c2 · c9: lý do việc chính khép không do người bấm (`viec_sos_cha.ly_do`): hết việc con · lượt SOS mới thay (`thay:{số MT}`). NULL = người bấm Hoàn thành. */
export const LY_DO_TU_XONG_SOS = 'tu_xong';
const THAY = 'thay:';

/** Câu con: việc con CÒN MỞ của lượt `a.id` — việc GVCN chờ (không phải nguồn TVV) · việc TVV mở · phần Meeting mở. */
/** Rà #2629 (2), N134: lượt CÓ việc chính khi còn ít nhất một việc con không do HỆ THỐNG bỏ (đang chờ / đã xong / người dùng bỏ). Lượt về SOS tạm (mọi việc
   hệ thống bỏ, chưa ai làm) → không việc chính, không "Tự xong" (Công việc, Tuyến, panel); lượt chốt lại thì việc hồi → việc chính về. */
/** Đợt 6 (lỗi SOS 2 / SOS 1, HV id 195): mức SOS của lượt = tín hiệu chưa thu hồi mà kỹ năng CÒN điểm — kỹ năng đã huỷ điểm / ghi vắng giữ tín hiệu cũ
 *  (Case xoá để lại 'linked') không còn đẩy mức; cùng mức Mô tả / Tuyến tính lại từ điểm. Đầu panel, dòng Công việc, panel Case cùng câu này. */
/** Mức SOS của lượt `a` (bí danh `assessment_attempts`), cùng mức chip hồ sơ. Ý 86 (Đợt 61): sửa điểm cho kỹ năng thành đạt mà Case còn giữ thì tín hiệu vẫn nối Case,
 *  nên chỉ tính kỹ năng còn dưới kỳ vọng lúc tín hiệu được ghi. */
export const sosLuotSql = (a: string): string => `(SELECT MAX(cs.sos_level) FROM case_signals cs WHERE cs.attempt_id = ${a}.id AND cs.status != 'withdrawn'
  AND EXISTS (SELECT 1 FROM assessment_scores sc WHERE sc.attempt_id = cs.attempt_id AND sc.skill = cs.skill AND sc.band < COALESCE(cs.expectation, 99)))`;
const SOS_LUOT = sosLuotSql('a');
const VIEC_SONG = `(x.status != 'removed' OR COALESCE(x.remove_reason_code, '') NOT LIKE 'system%' OR x.remove_reason_code = 'system_theo_cha')`;
const LUOT_CO_VIEC_SONG = `EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = a.id AND ${VIEC_SONG})`;   // N269 ①: khép theo việc chính vẫn là việc của lượt
/** N434: lượt chưa mở tuyến mà dòng chọn đóng theo Lưu trữ HV — việc chính coi như tự xong, HV học lại thì Mở lại được. */
const CHON_LUU_TRU = `EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = a.id AND x.kind = '${KIND_CHON_BUOC}' AND x.status = 'removed' AND x.remove_reason_code = 'system_luu_tru' AND NOT ${CHON_DA_MO('x')})`;
/** N331 (Đợt 11): lượt mà việc con đều đã "Thay bởi MTn" vẫn mở được việc chính, đủ nội dung (K8). Tách riêng: `LUOT_CO_VIEC_SONG` nằm trong view `v_sos_cha_dem`. */
export const LUOT_XEM_DUOC = `(${LUOT_CO_VIEC_SONG} OR EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = a.id AND x.remove_reason_code = 'system_thay_mt') OR ${CHON_LUU_TRU})`;
/** N541: lượt có việc vừa rút vì SOS về tạm — panel đang mở, link cũ vẫn mở được việc chính, đủ nội dung. Chỉ `dongChaCuaLuot`: hồ sơ, "SOS trước" không tính lượt này. */
const LUOT_VE_TAM = `(a.status != 'cancelled' AND EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = a.id AND x.status = 'removed' AND x.remove_reason_code = '${LY_DO_VE_TAM}'))`;
/** Đợt 42a: số Case còn mở đang ĐỨNG ở lượt `a`. Không đếm qua `case_signals`: Case đi tiếp sang MT sau vẫn còn tín hiệu ở lượt cũ, tuyến cũ sẽ không bao giờ đóng. */
const CASE_MO = (a: string): string => `(SELECT COUNT(*) FROM sos_cases mc WHERE mc.attempt_id = ${a}.id AND mc.tam = 0 AND mc.status != 'done')`;
/** Đợt 42a: Case đứng ở từng lượt MT, theo lô (Đang theo dõi, chỉ hỏi cho tuyến đã hết bước): kỹ năng và người giữ các Case còn mở, ngày Case đóng muộn nhất.
 *  Lượt "Thay bởi MTn" đã đóng hẳn nên không có trong kết quả. Nơi gọi lọc quyền xem Case (`xemCaseHv`). */
export type CaseCuaLo = { kns: string[]; giu: number[]; nguoi: string[]; dongLuc: string | null };
export function caseMoLo(ids: readonly number[]): Map<number, CaseCuaLo> {
  const ra = new Map<number, CaseCuaLo>();
  if (!ids.length) return ra;
  const ds = db().prepare(`SELECT c.attempt_id AS luot, c.topic AS kn, c.status = 'done' AS xong, c.closed_at AS luc, c.owner_user_id AS giu, u.full_name AS ten
       FROM sos_cases c JOIN assessment_attempts a ON a.id = c.attempt_id LEFT JOIN users u ON u.id = c.owner_user_id
      WHERE c.attempt_id IN (SELECT value FROM json_each(?)) AND c.tam = 0 AND COALESCE(a.kind, 'mock') = 'mock'
        AND NOT EXISTS (SELECT 1 FROM viec_sos_cha v WHERE v.attempt_id = c.attempt_id AND v.ly_do LIKE '${THAY}%')`)
    .all(JSON.stringify(ids)) as { luot: number; kn: EntrySkill; xong: number; luc: string | null; giu: number | null; ten: string | null }[];
  for (const luot of new Set(ds.map((r) => r.luot))) {
    const cua = ds.filter((r) => r.luot === luot).sort((a, b) => ENTRY_SKILLS.indexOf(a.kn) - ENTRY_SKILLS.indexOf(b.kn)), mo = cua.filter((r) => !r.xong);
    ra.set(luot, { kns: [...new Set(mo.map((r) => ENTRY_SKILL_SHORT[r.kn]))], giu: mo.flatMap((r) => r.giu ?? []), nguoi: [...new Set(mo.flatMap((r) => r.ten ?? []))],
      dongLuc: cua.flatMap((r) => (r.xong && r.luc ? ngayTheoGioVN(r.luc) ?? [] : [])).sort().at(-1) ?? null });
  }
  return ra;
}
const CON_MO = `(SELECT COUNT(*) FROM sos_coordination_actions x WHERE x.attempt_id = a.id AND x.status = 'pending' AND x.kind NOT IN (SELECT value FROM json_each(?2)))
  + (SELECT COUNT(*) FROM viec_bao_ph v JOIN sos_coordination_actions x ON x.id = v.phoi_hop_id WHERE x.attempt_id = a.id AND v.trang_thai = 'mo')
  + (SELECT COUNT(*) FROM meeting_phan mp JOIN sos_coordination_actions x ON x.id = mp.phoi_hop_id WHERE x.attempt_id = a.id AND x.status != 'removed' AND mp.trang_thai = 'mo')
  + (SELECT COUNT(*) FROM tasks t WHERE t.cha_loai = 'sos' AND t.cha_id = a.id AND t.progress NOT IN ('done', 'stopped'))`;   // PR SOS-chính: việc con tay (N87)
/** YT-3 (mockup v30 b4 "1/4 việc con"): TỔNG việc con của lượt — cùng tập với `CON_MO` (bỏ việc đã bỏ / dừng), để dòng ghi "xong / tổng". */
const CON_TONG = `(SELECT COUNT(*) FROM sos_coordination_actions x WHERE x.attempt_id = a.id AND (x.status != 'removed' OR x.remove_reason_code = 'system_theo_cha') AND x.kind NOT IN (SELECT value FROM json_each(?2)))
  + (SELECT COUNT(*) FROM viec_bao_ph v JOIN sos_coordination_actions x ON x.id = v.phoi_hop_id WHERE x.attempt_id = a.id AND v.trang_thai != 'bo')
  + (SELECT COUNT(*) FROM meeting_phan mp JOIN sos_coordination_actions x ON x.id = mp.phoi_hop_id WHERE x.attempt_id = a.id AND x.status != 'removed' AND mp.trang_thai != 'bo')
  + (SELECT COUNT(*) FROM tasks t WHERE t.cha_loai = 'sos' AND t.cha_id = a.id AND t.progress != 'stopped')`;

/**
 * N273 c2 (chủ SP 18/12): việc chính hết việc con → TỰ XONG có dòng dữ liệu (`viec_sos_cha.ly_do` 'tu_xong' + lịch sử 'tu_xong_con'). N284 (chủ SP 19/12, thay vế
 * "việc con mở lại → mở lại"): thêm / mở lại việc con KHÔNG kéo việc chính mở lại. Giữ ở MỌI đường ghi việc con (~50 chỗ: GVCN, TVV, Meeting, Lưu trữ, quá hạn 30 ngày, huỷ lượt…) bằng trigger trên bốn bảng việc con — cùng
 * `CON_MO` qua view `v_sos_cha_dem`. Chỉ khép khi lượt còn việc sống (`LUOT_CO_VIEC_SONG` — như luật tính khi đọc trước đây; dòng Meeting CX / nguồn TVV
 * không có trạng thái "xong" riêng nên không chờ chúng). Người bấm Mở lại việc tự xong → mở đến lần đổi việc con kế tiếp.
 */
const KHONG_JSON = `'${JSON.stringify(KHONG_VIEC_GVCN_SOS)}'`;
export const VIEW_SOS_CHA_DEM = `CREATE VIEW IF NOT EXISTS v_sos_cha_dem AS SELECT a.id AS attempt_id, ${CON_MO.replaceAll('?2', KHONG_JSON)} AS con_mo,
  (${LUOT_CO_VIEC_SONG} AND COALESCE(a.kind, 'mock') = 'mock' AND a.status != 'cancelled') AS song
  FROM assessment_attempts a`;
const NOW_SQL = `strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`;
const DA_XONG = (a: string) => `EXISTS (SELECT 1 FROM viec_sos_cha c WHERE c.attempt_id = ${a} AND c.xong_luc IS NOT NULL)`;
const KHEP_SQL = (a: string) => `INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) SELECT 'sos', d.attempt_id, 'tu_xong_con', NULL, NULL, NULL, ${NOW_SQL}
    FROM v_sos_cha_dem d WHERE d.attempt_id = ${a} AND d.con_mo = 0 AND d.song AND NOT ${DA_XONG(a)};
  INSERT INTO viec_sos_cha (attempt_id, xong_luc, ly_do) SELECT d.attempt_id, ${NOW_SQL}, '${LY_DO_TU_XONG_SOS}'
    FROM v_sos_cha_dem d WHERE d.attempt_id = ${a} AND d.con_mo = 0 AND d.song AND NOT ${DA_XONG(a)}
    ON CONFLICT(attempt_id) DO UPDATE SET xong_luc = excluded.xong_luc, xong_boi = NULL, ly_do = excluded.ly_do;`;
const QUA_PH = (r: string) => `(SELECT x.attempt_id FROM sos_coordination_actions x WHERE x.id = ${r}.phoi_hop_id)`;
const TRG = (ten: string, khi: string, a: string) => [ten, `CREATE TRIGGER IF NOT EXISTS ${ten} ${khi}
BEGIN
  ${KHEP_SQL(a)}
END`] as const;
/** Trigger giữ việc chính SOS tự xong theo việc con — migrate `prN273Tuyen` tạo trên DB cũ, `prN283` đổi bản còn tự mở lại; `schema.sql` có bản chép (phép kiểm `prN273e` so khớp). */
export const TRIGGER_SOS_CHA: Record<string, string> = Object.fromEntries([
  TRG('trg_sos_cha_ph_doi', `AFTER UPDATE OF status ON sos_coordination_actions WHEN NEW.status IS NOT OLD.status`, 'NEW.attempt_id'),
  TRG('trg_sos_cha_tvv_doi', `AFTER UPDATE OF trang_thai ON viec_bao_ph WHEN NEW.phoi_hop_id IS NOT NULL AND NEW.trang_thai IS NOT OLD.trang_thai`, QUA_PH('NEW')),
  TRG('trg_sos_cha_tvv_tach', `AFTER UPDATE OF phoi_hop_id ON viec_bao_ph WHEN OLD.phoi_hop_id IS NOT NULL AND NEW.phoi_hop_id IS NOT OLD.phoi_hop_id`, QUA_PH('OLD')),
  TRG('trg_sos_cha_mp_doi', `AFTER UPDATE OF trang_thai ON meeting_phan WHEN NEW.trang_thai IS NOT OLD.trang_thai`, QUA_PH('NEW')),
  TRG('trg_sos_cha_task_doi', `AFTER UPDATE OF progress ON tasks WHEN NEW.cha_loai = 'sos' AND NEW.progress IS NOT OLD.progress`, 'NEW.cha_id'),
]);

/**
 * Việc chính của các lượt (lô) — MỘT câu + lô điểm cho mô tả lập sẵn (chỉ lượt chưa có mô tả sửa tay). Lượt không phải SOS Mock (không việc phối hợp) bị bỏ.
 * `p` (tuỳ chọn): cờ `coTheSua` (GVCN lớp em / Head — quyền quản lý Ý thức em).
 */
/** Tín hiệu `g` của lượt `a` thuộc Case `c`: đang nối, hoặc (N636) Case cũ đã xoá mà GV mở tay Case mới cùng kỹ năng sau đó — Case mở tay không gắn lượt nên không tự nối. */
const TIN_CUA_CASE = (c: string) => `g.attempt_id = a.id AND (g.case_id = ${c}.id OR (g.case_id IS NULL AND ${c}.attempt_id IS NULL AND ${c}.student_id = a.student_id AND ${c}.cycle_id IS a.cycle_id
  AND g.category = ${c}.category AND g.resolution_note = '${TIN_HIEU_CASE_DA_XOA}' AND ${c}.created_at > g.updated_at))`;
/** E1 (mockup v33 e1): Case của lượt theo kỹ năng — CÙNG câu `chaCuaLuot` (cột con JSON), chỉ khi panel việc chính cần (`kemCase`). Case tạm không vào (lượt chưa chốt). */
export const CASE_LUOT_JSON = `json((SELECT json_group_array(json_object('id', c.id, 'cat', c.category, 'ct', c.goc_programme_code, 'xong', c.status = 'done', 'giuId', c.owner_user_id, 'giu', (SELECT u.full_name FROM users u WHERE u.id = c.owner_user_id),   -- Đợt 6 (N317 ①): người giữ Case
      'band', (SELECT g.band FROM case_signals g WHERE ${TIN_CUA_CASE('c')} ORDER BY g.id LIMIT 1),
      'kv', (SELECT g.expectation FROM case_signals g WHERE ${TIN_CUA_CASE('c')} ORDER BY g.id LIMIT 1),
      -- Đợt 42a: Case đã đi tiếp sang MT nào
      'tiepMt', (SELECT a3.attempt_no FROM assessment_attempts a3 WHERE a3.id = c.attempt_id AND a3.id != a.id),
      -- XM #2660 (e1b): "MT trước" = điểm CÙNG kỹ năng ở lượt Mock liền trước của lộ trình (điểm đã huỷ không tính)
      'truoc', (SELECT s.band FROM assessment_scores s JOIN assessment_attempts a2 ON a2.id = s.attempt_id
          WHERE a2.cycle_id = a.cycle_id AND a2.student_id = a.student_id AND COALESCE(a2.kind, 'mock') = 'mock' AND a2.status != 'cancelled' AND a2.attempt_no < a.attempt_no
            AND s.skill = c.category AND s.band IS NOT NULL
            AND NOT EXISTS (SELECT 1 FROM ket_qua_huy k WHERE k.attempt_id = s.attempt_id AND k.loai = 'huy_diem' AND k.khoi_phuc_luc IS NULL AND instr(k.diem_json, '"skill":"' || s.skill || '"') > 0)
          ORDER BY a2.attempt_no DESC, a2.id DESC LIMIT 1),
      'nn', (SELECT i.taxonomy_code FROM case_issues i WHERE i.case_id = c.id AND i.role = 'primary' ORDER BY i.id LIMIT 1),
      'mt', (SELECT i.observation FROM case_issues i WHERE i.case_id = c.id AND i.role = 'primary' ORDER BY i.id LIMIT 1),
      -- N278 ⑥: id dòng Mô tả — nút Dịch (nguồn case_issues/observation) tại khối Case & phương án
      'mtId', (SELECT i.id FROM case_issues i WHERE i.case_id = c.id AND i.role = 'primary' ORDER BY i.id LIMIT 1),
      -- Đợt 11 (N331): mọi PA của Case, cũ trước mới sau — caseLuot lọc PA đang chạy / PA chờ
      'pa', json((SELECT json_group_array(json_object('loai', iv.kind, 'mt', CASE WHEN iv.kind = 'other_proposal' THEN iv.description END, 'tt', iv.status, 'cho', ${UNCONFIRMED_PRESET('iv')}, 'chay', ${PA_DE_CHON('iv')}, 'hieuLuc', iv.closed_reason IS NULL AND NOT (${UNCONFIRMED_PRESET('iv')} AND ${CHO_DOI_PA('iv')})
          AND COALESCE(iv.approval_state, 'approved') = 'approved',
          -- N636: PA còn nợ kết quả kỳ nào (PA_NO_KET_QUA: HV không đang học thì không nợ) — đủ cột cho paKyCua
          'no', CASE WHEN EXISTS (SELECT 1 FROM students s WHERE s.id = c.student_id AND ${HV_DANG_HOC_SQL('s')}) AND iv.action_due IS NOT NULL AND iv.status IN ('planned', 'started') AND COALESCE(iv.approval_state, '') != 'pending' AND NOT ${UNCONFIRMED_PRESET('iv')} THEN json_object('action_due', iv.action_due, 'started_date', iv.started_date,
            'cycle_started_on', iv.cycle_started_on, 'so_buoi', iv.so_buoi, 'followup_due', iv.followup_due, 'preset', iv.preset, 'closed_reason', iv.closed_reason, 'moc_quy_che', iv.moc_quy_che, 'ky_4_tuan_tu', iv.ky_4_tuan_tu) END
          )) FROM (SELECT * FROM case_interventions WHERE case_id = c.id AND status != 'cancelled' ORDER BY id) iv))))
    FROM (SELECT * FROM sos_cases WHERE tam = 0 AND EXISTS (SELECT 1 FROM case_signals g WHERE ${TIN_CUA_CASE('sos_cases')} AND g.status != 'withdrawn')
      ORDER BY category, id) c))`;
const BAN_CHUP = (bang: string) => `json_each(r.du_lieu, '$.ban') b WHERE json_extract(b.value, '$.k') = 'xoa' AND json_extract(b.value, '$.bang') = '${bang}' LIMIT 1`;
/** N636: kỹ năng còn dưới kỳ vọng mà Case đã vào Thùng rác — cùng câu. Mục Thùng rác tìm theo tín hiệu nằm trong bản chụp; quá 30 ngày bản chụp đã bỏ thì còn lại ngày xoá (lúc ghi dấu ở tín hiệu).
 *  ponytail: quét các mục Case của Thùng rác, chỉ cho tín hiệu đã xoá Case; tới hàng nghìn mục thì thêm chỉ mục `hoc_vien_id`. */
const CASE_XOA_JSON = `json((SELECT json_group_array(json_object('kyNang', g.category, 'ct', COALESCE((SELECT json_extract(b.value, '$.dong[0].goc_programme_code') FROM ${BAN_CHUP('sos_cases')}), 'FT'), 'band', d.band, 'kyVong', g.expectation,
      'luc', COALESCE(r.xoa_luc, g.updated_at), 'nguoi', COALESCE((SELECT u.full_name FROM yeu_cau_duyet y JOIN users u ON u.id = y.nguoi_xin WHERE y.doi_tuong_loai = 'sos_case' AND y.doi_tuong_id = r.doi_tuong_id AND y.loai = 'xin_xoa'
        AND json_extract(y.du_lieu, '$.thungRacId') = r.id), (SELECT u.full_name FROM users u WHERE u.id = r.xoa_boi)),
      'lyDo', (SELECT y.ly_do FROM yeu_cau_duyet y WHERE y.doi_tuong_loai = 'sos_case' AND y.doi_tuong_id = r.doi_tuong_id AND y.loai = 'xin_xoa' AND json_extract(y.du_lieu, '$.thungRacId') = r.id),
      'thungRacId', r.id, 'lop', r.class_id, 'sc', json((SELECT json_extract(b.value, '$.dong[0]') FROM ${BAN_CHUP('sos_cases')})), 'pa', json((SELECT json_extract(b.value, '$.dong') FROM ${BAN_CHUP('case_interventions')}))))
    FROM case_signals g JOIN assessment_scores d ON d.attempt_id = g.attempt_id AND d.skill = g.skill AND d.band < g.expectation
    LEFT JOIN thung_rac r ON r.id = (SELECT MAX(t.id) FROM thung_rac t WHERE t.loai = 'case' AND t.hoc_vien_id = a.student_id AND t.khoi_phuc_luc IS NULL AND t.het_han_luc IS NULL
      AND EXISTS (SELECT 1 FROM json_each(t.du_lieu, '$.ban') b, json_each(b.value, '$.dong') x WHERE json_extract(b.value, '$.bang') = 'case_signals' AND json_extract(x.value, '$.id') = g.id))
    WHERE g.attempt_id = a.id AND g.case_id IS NULL AND g.status = 'linked' AND g.resolution_note = '${TIN_HIEU_CASE_DA_XOA}'))`;
/** Kỹ năng chưa đạt mà Case đã xoá. `khoiPhuc`: người xem khôi phục được (`kemCha` ở tuyen.ts, cùng luật Thùng rác). `nguoi`: người xin xoá; Head xoá thẳng thì người xoá; hệ thống dọn thì trống. */
export type CaseXoa = { kyNang: string; ct: string | null; band: number; kyVong: number; luc: string; nguoi: string | null; /** Lý do ở thẻ xin xoá; Head xoá thẳng, thẻ cũ thì trống. */ lyDo: string | null; thungRacId: number | null; khoiPhuc: boolean };
/** Bản chụp để xét quyền khôi phục — không ra khỏi máy chủ. */
export type CaseXoaTho = Omit<CaseXoa, 'khoiPhuc'> & { lop: number | null; sc: any; pa: any[] | null };
/** Đợt 41b: kỹ năng GVCN đã bỏ / đang xin bỏ của lượt; kỹ năng nay có Case mới ở cùng lượt thì thôi. */
const KY_NANG_BO_JSON = `json((SELECT json_group_array(json_object('caseId', c.id, 'topic', c.topic, 'cho', json(CASE WHEN c.chon_sos = 'xin_bo' THEN 'true' ELSE 'false' END), 'lyDo', COALESCE(c.dismiss_reason_text, '')))
    FROM sos_cases c WHERE c.attempt_id = a.id AND c.chon_sos IN ('xin_bo', 'bo') AND NOT EXISTS (SELECT 1 FROM sos_cases m WHERE m.attempt_id = a.id AND m.topic = c.topic AND m.id > c.id)))`;
const kyNangBoCua = (j: string | null): NonNullable<ChaSos['kyNangBo']> => (JSON.parse(j ?? '[]') as { caseId: number; topic: EntrySkill; cho: boolean; lyDo: string }[])
  .sort((x, y) => ENTRY_SKILLS.indexOf(x.topic) - ENTRY_SKILLS.indexOf(y.topic)).map(({ topic, ...k }) => ({ ...k, ten: ENTRY_SKILL_LABEL[topic] }));
/** E1: trạng thái MỘT bộ chữ (N131 ④): Chờ mô tả Case · Chờ PA · Chờ xác nhận PA · Chờ chọn PA (N331) · Đang chạy · Xong (Đợt 6 N317 ①: + Chờ PA). */
export type CaseLuot = { id: number; kyNang: string; /** Chương trình lúc mở Case: tên môn (FOU: G+V, P). */ ct: string | null; band: number | null; kyVong: number | null; nguyenNhan: string | null; moTa: string | null;
  /** N278 ⑥: id `case_issues` của Mô tả (nút Dịch). */ mtId: number | null;
  /** Mọi PA đang chạy + PA chờ xác nhận / chờ chọn (`cho`), cũ trước mới sau; không còn PA nào → PA cuối. `ten`: chỉ PA "Khác" (Tên phương án). */ cacPa: { loai: string; cho: boolean; ten?: string }[];
  /** `cho_ket` (Đợt 42a): mọi PA đã xong mà Case còn mở — tuyến chưa đóng nên không ghi "Xong". */
  trangThai: 'cho_mo_ta' | 'cho_pa' | 'cho_xac_nhan' | 'cho_chon' | 'dang' | 'cho_ket' | 'xong';
  /** N636: `dang` mà có PA đã tới ngày mở ghi, chưa ghi kết quả kỳ đó — hiện "Chờ kết quả". */ choKq?: true;
  /** Đợt 6 (N317 ①): tên người giữ Case (`sos_cases.owner_user_id`) — chỉ ai xem được Case (`kemCase`). */ nguoiGiu: string | null; nguoiGiuId: number | null;
  /** XM #2660 (e1b): "MT trước" = điểm cùng kỹ năng ở lượt Mock liền trước. */ truoc: number | null;
  /** Đợt 42a: Case đang đứng ở MT khác (số MT) → ở tuyến này coi như xong, "Tiếp ở MT{n}". */ tiepMt: number | null;
  /** XM #2660 (e1b): việc kế của Case · người · hạn — chỉ panel việc chính (`kemCha`, lô `chiTietCaseMo`). */ viecTiep?: ViecTiepNguoi | null };
const caseLuot = (x: any): CaseLuot => {
  const tat = x.pa as { loai: string; mt: string | null; tt: string; cho: number; chay: number; hieuLuc: number; no: DongPaKy | null }[];
  const song = tat.filter((y) => y.hieuLuc && y.tt !== 'completed'), cuoi = tat.slice(-1);
  const hien = song.length ? song : cuoi, cho = hien.filter((y) => y.cho && y.tt === 'planned');
  return { id: x.id, kyNang: x.cat, ct: x.ct ?? null, band: x.band ?? null, kyVong: x.kv ?? null, nguyenNhan: x.nn ? issueLabel(x.nn) : null, moTa: x.mt ?? null, mtId: x.mtId ?? null,
    cacPa: hien.map((y) => { const ten = tenKhac({ kind: y.loai, description: y.mt }); return { loai: y.loai, cho: cho.includes(y), ...(ten ? { ten } : {}) }; }), truoc: x.truoc ?? null, tiepMt: x.tiepMt ?? null, nguoiGiu: x.giu ?? null, nguoiGiuId: x.giuId ?? null,
    trangThai: x.xong ? 'xong' : !x.nn && !x.mt ? 'cho_mo_ta' : !hien.length ? 'cho_pa' : cho.some((y) => y.loai !== 'bo_tro') && hien.some((y) => y.chay) ? 'cho_chon'
      : cho.length ? 'cho_xac_nhan' : hien.every((y) => y.tt === 'completed') ? 'cho_ket' : 'dang',
    ...(tat.some((y) => y.no && toiKyGhi(y.no.action_due, demoToday(), paKyCua(y.no))) && { choKq: true as const }) };
};
/** N636: trạng thái để hiện chữ — "Chờ kết quả" tách khỏi "Đang chạy"; `trangThai` giữ nguyên cho nơi xét việc. */
export const ttHien = (c: Pick<CaseLuot, 'trangThai' | 'choKq'>): CaseLuot['trangThai'] | 'cho_kq' => (c.trangThai === 'dang' && c.choKq ? 'cho_kq' : c.trangThai);
/** Đợt 6 (N317 ②): chữ trạng thái Case — Mô tả Trao đổi với PH (cùng bộ chữ khối Case & phương án ở web). */
export const CHU_TT_CASE: Record<CaseLuot['trangThai'] | 'cho_kq', string> = { cho_kq: 'Chờ kết quả', cho_mo_ta: 'Chờ mô tả Case', cho_pa: 'Chờ PA', cho_xac_nhan: 'Chờ xác nhận PA', cho_chon: 'Chờ chọn PA', dang: 'Đang chạy', cho_ket: 'Chờ kết quả cuối', xong: 'Xong' };
/** Đợt 6 (N317 ②): cột `CASE_LUOT_JSON` → Case của lượt (Mô tả Trao đổi với PH theo lô đọc cột này trong câu sẵn có). Nơi gọi lọc quyền xem Case. */
export const caseTuJson = (cs: string | null | undefined): CaseLuot[] => (JSON.parse(cs ?? '[]') as any[]).filter(Boolean).map(caseLuot);
/** Đợt 81b: Case của nhiều lượt, một câu (số "+n" ở tab hồ sơ HV). Nơi gọi lọc quyền xem Case. */
export const caseCuaLuot = (ids: readonly number[]): Map<number, CaseLuot[]> => new Map((db().prepare(`SELECT a.id, ${CASE_LUOT_JSON} AS cs FROM assessment_attempts a WHERE a.id IN (SELECT value FROM json_each(?))`).all(JSON.stringify(ids)) as { id: number; cs: string | null }[]).map((r) => [r.id, caseTuJson(r.cs)]));

/**
 * E2 (mockup v33): panel Case của HV đang SOS — dòng đầu "SOS n · MTn W… · Phối hợp a/b ›" (mở việc chính). Lượt Mock FT MỚI NHẤT của HV còn bước HOẶC còn Case (Đợt 42a: hết bước mà còn
 * Case thì tuyến chưa đóng, `xong` = `tong`); lượt "Thay bởi MTn" không lấy. MỘT câu; số "Xong" CÙNG `CON_TONG` / `CON_MO` với dòng Công việc + đầu Tuyến.
 */
export function tomChaSosCuaHv(studentId: number): { attemptId: number; attemptNo: number; tuan: string | null; sos: number | null; xong: number; tong: number;
  /** XM #2660 (e2): Case của lượt theo kỹ năng — hàng chip đổi Case trong panel (cùng cột con JSON với khối Case & phương án, 0 câu thêm). */
  cases: Pick<CaseLuot, 'id' | 'kyNang' | 'trangThai' | 'choKq'>[] } | null {
  const r = db().prepare(`WITH l AS MATERIALIZED (SELECT a.id, ${CON_MO} AS con_mo, ${CASE_MO('a')} AS con_case FROM assessment_attempts a LEFT JOIN viec_sos_cha vc ON vc.attempt_id = a.id
        WHERE a.student_id = ?1 AND COALESCE(a.kind, 'mock') = 'mock' AND a.status != 'cancelled' AND COALESCE(vc.ly_do, '') NOT LIKE '${THAY}%' AND ${LUOT_CO_VIEC_SONG})
    SELECT a.id, a.attempt_no, (SELECT rp.week_start FROM report_periods rp WHERE rp.id = a.planned_period_id) AS w, l.con_mo, ${CON_TONG} AS con_tong,
      ${CASE_LUOT_JSON} AS cs,
      ${SOS_LUOT} AS sos
     FROM l JOIN assessment_attempts a ON a.id = l.id WHERE l.con_mo > 0 OR l.con_case > 0
    ORDER BY a.attempt_no DESC, a.id DESC LIMIT 1`).get(studentId, JSON.stringify(KHONG_VIEC_GVCN_SOS)) as any;
  if (!r) return null;
  const tong = Math.max(r.con_tong ?? 0, r.con_mo);
  const cases = (JSON.parse(r.cs ?? '[]') as any[]).filter(Boolean).map(caseLuot).map(({ id, kyNang, trangThai, choKq }) => ({ id, kyNang, trangThai, ...(choKq && { choKq }) }));
  return { attemptId: r.id, attemptNo: r.attempt_no, tuan: r.w ?? null, sos: r.sos ?? null, xong: tong - r.con_mo, tong, cases };
}

/** Đợt 42a: "SOS trước" của lượt `a` — lượt MT gần nhất trước nó, cùng lộ trình, có tuyến mở xem được. */
const SOS_TRUOC_JSON = `(SELECT json_object('attemptId', a0.id, 'mt', a0.attempt_no, 'sos', ${sosLuotSql('a0')}, 'tuan', (SELECT rp.week_start FROM report_periods rp WHERE rp.id = a0.planned_period_id))
    FROM assessment_attempts a0 WHERE a0.student_id = a.student_id AND a0.cycle_id IS a.cycle_id AND a0.attempt_no < a.attempt_no AND COALESCE(a0.kind, 'mock') = 'mock' AND a0.status != 'cancelled'
      AND ${LUOT_XEM_DUOC.replace(/\ba\./g, 'a0.')} ORDER BY a0.attempt_no DESC, a0.id DESC LIMIT 1)`;

/** Người xem đọc được điểm / Case của HV (BPXL: không). Không `p` = máy tự hỏi. */
export const xemCaseHv = (p: Principal | undefined, sid: number): boolean => !p || can(boVaiBpxl(p), PERMISSIONS.ATTEMPT_VIEW, { studentId: sid });
/** K6-12 (L14, mockup c1): mô tả LẬP SẴN với người không xem điểm / Case của em (BPXL — như bước "Máy báo SOS" ẩn Overall) bỏ dòng Overall + Kỳ vọng tiếp theo. */
const anDiemMoTa = (p: Principal | undefined, sid: number, moTa: string | null): string | null =>
  moTa && !xemCaseHv(p, sid) ? moTa.split('\n').filter((d) => !/^- (?:Overall|Kỳ vọng tiếp theo)\b/.test(d)).join('\n') : moTa;

/** Điền `md` = hạn mặc định việc chính. N434: lượt chưa mở tuyến → việc chính mang hạn của việc chọn và theo GVCN lớp đang học (không theo lớp của lượt). */
const theoViecChon = (r: any): void => {
  if (!r.chua_chon) { r.md = hanCha(r); return; }
  const [id, luc, han] = JSON.parse(r.chua_chon) as [number, string, string | null];
  Object.assign(r, { viec_chon: id, md: hanPhoiHop(KIND_CHON_BUOC, luc, null), han_chon: han, roi: null });
};

/** N470: người đang giữ một bước còn mở của lượt `a` (HV `s`): việc GVCN giao người khác · Trao đổi với PH (người được giao, không thì TVV) · việc con tay · Case. JSON. */
const GIU_BUOC_JSON = `(SELECT json_group_array(u_) FROM (SELECT x.phu_trach_id AS u_ FROM sos_coordination_actions x WHERE x.attempt_id = a.id AND x.status = 'pending'
    UNION ALL SELECT COALESCE(v.phu_trach_id, s.consultant_user_id) FROM sos_coordination_actions x JOIN viec_bao_ph v ON v.phoi_hop_id = x.id WHERE x.attempt_id = a.id AND v.trang_thai = 'mo'
    UNION ALL SELECT t.assignee_user_id FROM tasks t WHERE t.cha_loai = 'sos' AND t.cha_id = a.id AND t.progress NOT IN ('done', 'stopped')
    UNION ALL SELECT c.owner_user_id FROM case_signals g JOIN sos_cases c ON c.id = g.case_id WHERE g.attempt_id = a.id AND g.status != 'withdrawn' AND c.tam = 0 AND c.status != 'done'))`;
/** Phần Meeting còn mở của lượt `a` cho `nguoiGiuHop`. */
const HOP_MO_JSON = `(SELECT json_group_array(json_array(mp.phan, mp.phu_trach_id, mp.nguoi_luat)) FROM sos_coordination_actions x JOIN meeting_phan mp ON mp.phoi_hop_id = x.id
    WHERE x.attempt_id = a.id AND x.status != 'removed' AND mp.trang_thai = 'mo')`;
/** Người theo dõi mặc định của dòng việc chính `r` (`dongChaCuaLuot`): GVBM theo lớp HV ĐANG học (N256 ②), không theo lớp của lượt. */
const macDinhSos = (r: any, gvcn: number | null | undefined, phuTrach: number | null): NguoiMacDinh[] => theoDoiMacDinh({ nhom: 'sos', cn: r.cn ?? null, gvcn, lop: JSON.parse(r.lop_em), tvv: [r.tvv], tru: [phuTrach],
  giuBuoc: [...JSON.parse(r.giu_buoc), ...nguoiGiuHop(r.hop_mo, r.cn ?? null, r.tvv, false)] });

const NGAY_XONG = "date(vc.xong_luc, '+7 hours')";
/** Đợt 71g: GVCN lớp HV (`s`) học đúng ngày việc chính `vc` xong; chỉ đọc khi đã xong. Ghi danh cũ thiếu ngày kết thúc xếp sau. */
export const GVCN_XONG = `CASE WHEN vc.xong_luc IS NOT NULL THEN (SELECT ta.user_id FROM enrollments e JOIN teacher_assignments ta ON ta.class_id = e.class_id AND ta.is_core = 1 AND ta.status IN ('active', 'ended')
                AND ta.effective_from <= ${NGAY_XONG} AND (ta.effective_to IS NULL OR ta.effective_to >= ${NGAY_XONG})
              WHERE e.student_id = s.id AND substr(e.started_at, 1, 10) <= ${NGAY_XONG} AND (COALESCE(e.ended_at, '') = '' OR substr(e.ended_at, 1, 10) > ${NGAY_XONG})
              ORDER BY COALESCE(e.ended_at, '') = '' AND e.status NOT IN ('active', 'paused'), e.started_at DESC, e.id DESC, ta.id DESC LIMIT 1) END`;
/** Dòng việc chính của các lượt — `chaCuaLuot` sửa tại chỗ nên không nhớ; `docChaCuaLuot` khai cùng câu. */
const dongChaCuaLuot = (ids: readonly number[], kemCase: boolean): any[] => db().prepare(
    `SELECT a.id, a.student_id AS sid, s.full_name AS ten, ${CHI_NHANH_EM} AS cn,
            -- N470: TVV · lớp đang học · người giữ bước (người theo dõi mặc định) — cùng câu, 0 câu thêm
            s.consultant_user_id AS tvv, (SELECT json_group_array(e.class_id) FROM enrollments e WHERE e.student_id = s.id AND e.status = 'active') AS lop_em, ${GIU_BUOC_JSON} AS giu_buoc, ${HOP_MO_JSON} AS hop_mo,
            -- L17 (tiêu đề panel việc chính "SOS n · MTn – HV" ở mọi đường mở): số MT · cấp SOS · tuần thi — cùng câu, 0 câu thêm
            a.attempt_no AS mt_so, ${SOS_LUOT} AS sos_muc,
            (SELECT rp.week_start FROM report_periods rp WHERE rp.id = a.planned_period_id) AS tuan_thi,
            (SELECT ta.user_id FROM enrollments e JOIN teacher_assignments ta ON ta.class_id = e.class_id AND ta.is_core = 1 AND ta.status = 'active'
                AND ta.effective_from <= ?3 AND (ta.effective_to IS NULL OR ta.effective_to >= ?3) WHERE e.student_id = s.id AND e.status = 'active' ORDER BY e.id DESC, ta.id LIMIT 1) AS gvcn,
            ${GVCN_XONG} AS gvcn_xong, ${NGAY_XONG} AS ngay_xong,
            ${SOS_LUC} AS sos_luc, ${BUOC_HAN}, ${CHUA_CHON} AS chua_chon, ${CHON_LUU_TRU} AS chon_luu_tru,
            ${ROI_GOC} AS roi, (SELECT c_g.branch_id FROM classes c_g WHERE c_g.id = a.class_id) AS cn_goc,   -- N219 A3: HV rời lớp của lượt → người lớp đó giữ
            (SELECT value FROM demo_config WHERE key = '${KHOA_QUA_HAN_CHUNG}') AS moc_b,   -- PR-B (rà #2505 (2)): việc chính xong trước mốc giữ hạn cũ (+ 5)
            ${CON_MO} AS con_mo, ${CON_TONG} AS con_tong, ${LUOT_VE_TAM} AS ve_tam, ${CASE_MO('a')} AS con_case, vc.han_chon, vc.xong_luc, vc.ly_do, vc.phu_trach_id AS pt_tay, xu.full_name AS xong_ten, mt.noi_dung AS mo_ta, kq.noi_dung AS kq, kq.sua_luc AS kq_luc, ku.full_name AS kq_ten,
            json((SELECT json_group_array(json_object('truong', l.truong, 'cu', l.cu, 'moi', l.moi, 'nguoi', lu.full_name, 'luc', l.luc,
                'ten', CASE WHEN l.truong = 'theo_doi' THEN (SELECT full_name FROM users WHERE id = COALESCE(l.moi, l.cu)) END,
                -- N273 c19: đổi người phụ trách — tên cũ / mới (NULL = theo luật)
                'cuTen', CASE WHEN l.truong = 'phu_trach' THEN (SELECT full_name FROM users WHERE id = l.cu) END,
                'moiTen', CASE WHEN l.truong = 'phu_trach' THEN (SELECT full_name FROM users WHERE id = l.moi) END))
              FROM viec_giao_lan l LEFT JOIN users lu ON lu.id = l.boi WHERE l.loai = 'sos' AND l.ref_id = a.id)) AS lan,
            -- PR SOS-chính: người theo dõi + việc con tay — cùng câu, 0 câu thêm
            json((SELECT json_group_array(json_object('id', u.id, 'ten', u.full_name)) FROM viec_theo_doi td JOIN users u ON u.id = td.user_id
              WHERE td.loai = 'sos' AND td.ref_id = a.id)) AS td,
            ${kemCase ? CASE_LUOT_JSON : 'NULL'} AS cs, ${kemCase ? KY_NANG_BO_JSON : 'NULL'} AS kn_bo, ${kemCase ? CASE_XOA_JSON : 'NULL'} AS cs_xoa, ${kemCase ? SOS_TRUOC_JSON : 'NULL'} AS sos_truoc,
            json((SELECT json_group_array(json_object('id', tk.id, 'ten', tk.title, 'nguoi', tu.full_name, 'han', tk.due_date, 'tienDo', tk.progress))
              FROM (SELECT * FROM tasks WHERE cha_loai = 'sos' AND cha_id = a.id ORDER BY id) tk LEFT JOIN users tu ON tu.id = tk.assignee_user_id)) AS vcon
       FROM assessment_attempts a JOIN students s ON s.id = a.student_id
       LEFT JOIN viec_sos_cha vc ON vc.attempt_id = a.id LEFT JOIN users xu ON xu.id = vc.xong_boi
       LEFT JOIN viec_mo_ta mt ON mt.loai = 'sos' AND mt.ref_id = a.id
       LEFT JOIN viec_ket_qua kq ON kq.loai = 'sos' AND kq.ref_id = a.id LEFT JOIN users ku ON ku.id = kq.sua_boi   -- CV-M2b: cùng câu, 0 câu thêm
      WHERE a.id IN (SELECT value FROM json_each(?1)) AND COALESCE(a.kind, 'mock') = 'mock'
        AND (${LUOT_XEM_DUOC} OR ${LUOT_VE_TAM})`,
  ).all(JSON.stringify([...new Set(ids)]), JSON.stringify(KHONG_VIEC_GVCN_SOS), demoToday()) as any[];
/** Case của lượt, đọc từ dòng việc chính (cùng câu `chaCuaLuot` có `kemCase`). */
export const caseTrongDong = (luot: number): { id: number }[] => (JSON.parse(dongChaCuaLuot([luot], true)[0]?.cs ?? '[]') as any[]).filter(Boolean);
/** Đợt 28b (`docTruoc`): các câu sau dòng việc chính không chờ nhau. */
export const docChaCuaLuot = (idLuot: () => number | null | undefined, p: Principal, kemCase: () => boolean): (() => unknown)[] => {
  const dong = () => { const l = idLuot(); return l ? dongChaCuaLuot([l], kemCase())[0] : undefined; };
  return [() => { const l = idLuot(); if (l) chaCuaLuot([l], p, { kemCase: kemCase() }); }, () => { const r = dong(); if (r) macDinhSos(r, r.gvcn, r.pt_tay ?? r.gvcn ?? headCua(r.cn)); },
    () => { const r = dong(); if (r && r.mo_ta == null) moTaSosTuDong([r.id]); }];
};

export function chaCuaLuot(ids: readonly number[], p?: Principal, o: { kemCase?: boolean; boMoTa?: boolean } = {}): Map<number, ChaSos> {
  const out = new Map<number, ChaSos>();
  if (!ids.length) return out;
  const homNay = demoToday(), gioHan = gioHanLo();
  const rows = dongChaCuaLuot(ids, !!o.kemCase);
  const tuDong = o.boMoTa ? new Map<number, string>() : moTaSosTuDong(rows.filter((r) => r.mo_ta == null).map((r) => r.id as number));   // `boMoTa`: nơi chỉ đọc người theo dõi (danh sách Đang theo dõi) — bỏ ~6 câu
  for (const r of rows) theoViecChon(r);
  const giuCua = rows.map((r) => ({ id: r.id as number, sid: r.sid, han: r.han_chon ?? r.md, roi: r.roi, cnGoc: r.cn_goc }));
  /* Khoá âm: người giữ ở NGÀY XONG (lần rời lớp sau ngày đó chưa có) — chung một câu với người giữ hôm nay; quyền sửa vẫn theo hôm nay. */
  const giuGoc = nguoiGiuCha([...giuCua, ...giuCua.flatMap((g, i) => { const ngay = rows[i].ngay_xong as string | null; return ngay && g.roi && g.roi.slice(0, 10) <= ngay ? [{ ...g, id: -g.id, ngay }] : []; })], homNay);
  const gvcnLop = new Map(rows.map((r) => [r.id as number, r.gvcn as number | null]));   // GVCN lớp hôm nay (trước khi thay bằng người giữ)
  for (const r of rows) r.gvcn = (r.ngay_xong ? giuGoc.get(-r.id) ?? r.gvcn_xong : giuGoc.get(r.id)) ?? r.gvcn;   // người giữ việc chính: lớp gốc (em rời trước hạn / quá hạn) → GVCN hôm nay → Head; đã xong: cùng luật tại ngày xong
  /* N470 (chủ SP 25/12, sửa N258): người theo dõi mặc định việc chính SOS = GVCN · Head CN · GĐCN · GVBM lớp HV đang học · TVV, trừ người phụ trách; GVBM / TVV đang giữ một bước mang cờ `giu` (N494 ④) — tên đọc chung câu tên phụ trách (0 câu thêm).
     Bước con của tuyến (Case · PA · Kết quả PA) không tự thêm ai — mỗi SOS một dòng ở "Đang theo dõi". */
  const mdCua = new Map(rows.map((r) => [r.id as number, macDinhSos(r, gvcnLop.get(r.id), r.pt_tay ?? r.gvcn ?? headCua(r.cn))]));
  const nguoi = [...rows.flatMap((r) => [r.gvcn ?? headCua(r.cn), r.pt_tay]), ...[...mdCua.values()].flat().map((x) => x.u)].filter(Boolean) as number[];
  const tenCua = new Map<number, string>(nguoi.length ? (db().prepare(`SELECT id, full_name FROM users WHERE id IN (SELECT value FROM json_each(?))`).all(JSON.stringify([...new Set(nguoi)])) as any[]).map((u) => [u.id, u.full_name]) : []);
  for (const r of rows) {
    const luat = (r.gvcn ?? headCua(r.cn)) as number | null;
    const pt = (r.pt_tay ?? luat) as number | null;   // N273 c19: Head đổi người phụ trách → người đó, không thì theo luật
    const ketThuc = r.xong_luc ?? null;
    const md = !r.viec_chon && ketThuc && (r.moc_b == null || (!!r.moc_b && String(ketThuc).slice(0, 10) < String(r.moc_b).slice(0, 10))) ? hanSos(r.sos_luc, true) : r.md;
    const lichSu = (JSON.parse(r.lan ?? '[]') as any[]).filter((l) => l && l.luc).sort((x, y) => String(x.luc).localeCompare(String(y.luc)));
    /* N273 c2 · c9: tự xong / thay bởi lượt mới đọc từ dòng dữ liệu (trigger `TRIGGER_SOS_CHA`, `khepLuotCu`) — không suy từ số việc con. */
    const tuDongKhep = r.ly_do === LY_DO_TU_XONG_SOS || String(r.ly_do ?? '').startsWith(THAY);
    const trangThai = r.xong_luc ? (tuDongKhep ? 'tu_xong' : 'xong') : r.chon_luu_tru ? 'tu_xong' : 'mo';
    /* N219 A3 mục 2: người giữ lớp gốc. N253 ② · N203: CX thuần chỉ XEM việc chính (quyền Ý thức gộp từ CX không thành người sửa) — cùng luật `giuChinh` ở giaoViec. */
    const coTheSua = !!p && ((quanYThucNho(p, r.sid) && !laCxThuan(p, r.cn ?? null)) || giuQuanYThuc(p, r.sid, giuGoc.get(r.id)) || (r.pt_tay != null && r.pt_tay === p.userId));
    const td: ChaSos['theoDoi'] = JSON.parse(r.td ?? '[]'), thay = String(r.ly_do ?? '').startsWith(THAY) ? Number(String(r.ly_do).slice(THAY.length)) : null;
    const conCase = xemCaseHv(p, r.sid) ? r.con_case as number : undefined;
    const daBo = daBoTheoLichSu(lichSu);
    for (const x of mdCua.get(r.id) ?? []) if (!daBo(x.u) && !td.some((t) => t.id === x.u)) td.push({ id: x.u, ten: tenCua.get(x.u) ?? null, vai: x.k, nguon: 'mac_dinh', ...(x.giu && { giu: true as const }) });
    out.set(r.id, {
      attemptId: r.id, attemptNo: r.mt_so ?? null, sos: r.sos_muc ?? null, tuanThi: r.tuan_thi ?? null, sosLuc: r.sos_luc ?? null, studentId: r.sid, ten: `SOS · ${r.ten}`, phuTrach: pt ? { id: pt, ten: tenCua.get(pt) ?? null } : null,
      han: r.han_chon ?? md, gio: gioHan('sos', r.id, r.han_chon ?? md), hanMacDinh: md, hanChon: r.han_chon ?? null, trangThai, xongLuc: r.xong_luc ?? null, xongBoi: r.xong_ten ?? null,
      thay, ...(r.ve_tam && !r.con_mo && trangThai === 'mo' && { veTam: true as const }), ...(conCase !== undefined && { conCase }), dong: thay != null || (trangThai !== 'mo' && !r.con_mo && !conCase),
      phuTrachTay: r.pt_tay != null, phuTrachLuat: luat ? { id: luat, ten: tenCua.get(luat) ?? null } : null, coTheDoiPhuTrach: !!p && vaiHeadQt(p, r.cn ?? null),
      moTa: r.mo_ta ?? anDiemMoTa(p, r.sid, tuDong.get(r.id) ?? null), moTaTuDong: r.mo_ta == null, conMo: r.con_mo, conTong: Math.max(r.con_tong ?? 0, r.con_mo), coTheSua, lichSu,
      branchId: r.cn ?? null, theoDoi: td, macDinh: (mdCua.get(r.id) ?? []).map((x) => x.u), viecCon: (JSON.parse(r.vcon ?? '[]') as ChaSos['viecCon']).map((c) => ({ ...c, gio: gioHan('van_hanh', c.id, c.han) })), ...(o.kemCase ? { cases: (JSON.parse(r.cs ?? '[]') as any[]).filter(Boolean).map(caseLuot), kyNangBo: kyNangBoCua(r.kn_bo), caseXoaTho: JSON.parse(r.cs_xoa ?? '[]') as CaseXoaTho[] } : {}), quanViecCon: coTheSua,
      ...(r.viec_chon ? { viecChon: r.viec_chon as number } : {}), ...(r.sos_truoc ? { truoc: JSON.parse(r.sos_truoc) } : {}),
      ketQua: r.kq != null ? { noiDung: r.kq, suaBoi: r.kq_ten ?? null, suaLuc: r.kq_luc ?? null } : null,
    });
  }
  return out;
}

/** Việc chính để vẽ khung (đọc, trả về sau khi sửa): người đã bỏ theo dõi cả tuyến không còn tên. Nơi gửi tin đọc `chaCuaLuot`. */
export function chaChoKhung(p: Principal, attemptId: number, o: { kemCase?: boolean } = {}): ChaSos | undefined {
  const c = chaCuaLuot([attemptId], p, o).get(attemptId), bo = c && nguoiBoSos(attemptId);
  return bo?.size ? { ...c!, theoDoi: c!.theoDoi.filter((x) => !bo.has(x.id)) } : c;
}
export function chaSua(p: Principal, attemptId: number): ChaSos {
  const c = chaCuaLuot([attemptId], p).get(attemptId);
  if (!c) throw notFound('Không tìm thấy việc chính của lần lên SOS này.');
  if (!c.coTheSua) throw forbidden('Chỉ GVCN của học viên hoặc Head sửa được việc chính.');
  return c;
}
const ghiLanSos = (id: number, truong: string, cu: string | null, moi: string | null, boi: number | null) =>
  db().prepare('INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) VALUES (?,?,?,?,?,?,?)').run('sos', id, truong, cu, moi, boi, nowIso());
/** Chủ SP 09/12 trưa: sửa việc chính ĐÃ XONG / bỏ hoàn thành → chuông người phụ trách (trừ người sửa), gộp 30 phút như `baoSuaXong` (khoá `gv:sos:…:sua:…`).
 *  N273 c3: người theo dõi chỉ nhận Xong / Dừng / quá hạn — không nhận "A đã sửa / mở lại". */
export function baoSuaCha(c: ChaSos, p: Principal, muc: string): void {
  const u = c.phuTrach?.id;
  if (!u || u === p.userId) return;
  notifyLo([{ nhom: 'biet', userId: u, kind: 'giao_viec', title: `${p.fullName ?? 'Ai đó'} đã ${muc} · ${c.ten}`, entityType: 'student', entityId: c.studentId,
    dedupKey: `gv:sos:${c.attemptId}:sua:${p.userId}:${Math.floor(Date.now() / 1_800_000)}`, duong: `/cong-viec?viec=sos_cha:${c.attemptId}` }]);
}
/** Đợt 96 (N637), TRONG tx: người bấm đổi mô tả, hạn, người phụ trách việc chính → người phụ trách + người theo dõi một tin (`tinDoi.ts`). */
function baoDoiCha(c: ChaSos, p: Principal, khoa: number, muc: MucDoi, boQua: readonly (number | null)[] = []): void {
  if (!mucThat([muc]).length) return;
  const goc = `gv:sos:${c.attemptId}`, { go, sua } = gopTinDoi(goc, p.userId, [muc], c.studentId), bo = nguoiBoTinSos(c.attemptId), than = thanDoi([muc]).du;
  const nhan = [...new Set([c.phuTrach?.id, ...c.theoDoi.map((t) => t.id)])].filter((u): u is number => !!u && u !== p.userId && !bo.has(u) && !go.includes(u) && !boQua.includes(u));
  notifyLo(nhan.map((u) => ({ nhom: 'biet', userId: u, kind: 'giao_viec', title: sua.get(u)?.title ?? `${nhanDoi(p.fullName, [muc])} · ${c.ten}`, body: sua.get(u)?.body ?? than, entityType: 'student', entityId: c.studentId,
    dedupKey: sua.get(u)?.khoa ?? `${goc}:doi:${p.userId}:${khoa}`, duong: `/cong-viec?viec=sos_cha:${c.attemptId}` })));
}
/** N539 ㉒: người đã bỏ theo dõi tuyến SOS của lượt, ở Đang theo dõi (cả tuyến) hoặc ở khung việc chính; trừ người đang phụ trách việc chính. Hai câu (+ việc chính khi có người bỏ). */
export function nguoiBoTinSos(attemptId: number): Set<number> {
  const bo = nguoiBoSos(attemptId), daBo = daBoTheoLichSu(db().prepare(`SELECT truong, cu, moi FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ? AND truong = 'theo_doi' ORDER BY id`).all(attemptId) as { truong: string; cu: string | null; moi: string | null }[]);
  for (const { u } of db().prepare(`SELECT DISTINCT CAST(cu AS INTEGER) AS u FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ? AND truong = 'theo_doi' AND moi IS NULL`).all(attemptId) as { u: number }[]) if (daBo(u)) bo.add(u);
  if (bo.size) bo.delete(chaCuaLuot([attemptId], undefined, { boMoTa: true }).get(attemptId)?.phuTrach?.id ?? 0);
  return bo;
}
/** N273 c3 ("SOS xong không báo ai"): Hoàn thành việc chính → người phụ trách + người theo dõi (trừ người bấm) "A đã xong · SOS · HV". Hoàn tác trên toast gỡ tin chưa đọc. */
export const KHOA_XONG_SOS = (id: number) => `gv:sos:${id}:xong:`;
/** `lai` (N298 ④): Hoàn tác "Mở lại" — chỉ người không còn tin Xong nào và không phải người đã Hoàn thành; chữ không ghi người. */
function baoXongCha(c: ChaSos, p: Principal, lai = false): void {
  const bo = nguoiBoTinSos(c.attemptId), nhan = new Set([c.phuTrach?.id, ...c.theoDoi.map((t) => t.id)].filter((u): u is number => !!u && u !== p.userId && !bo.has(u)));
  const khoa = `${KHOA_XONG_SOS(c.attemptId)}${nowIso()}`;
  if (lai) for (const { u } of db().prepare(`SELECT user_id AS u FROM notifications WHERE dedup_key GLOB ?1 UNION SELECT (SELECT boi FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ?2 AND truong IN ('xong', 'tu_xong_con')
      AND id < (SELECT MAX(id) FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ?2 AND truong = 'mo_lai') ORDER BY id DESC LIMIT 1)`).all(`${KHOA_XONG_SOS(c.attemptId)}*`, c.attemptId) as { u: number }[]) nhan.delete(u);
  notifyLo([...nhan].map((u) => ({ nhom: 'biet', userId: u, kind: 'giao_viec', title: `${lai ? (c.conCase ? 'Phối hợp xong' : 'Xong') : `${p.fullName ?? 'Ai đó'} đã xong`} · ${c.ten}`, entityType: 'student', entityId: c.studentId,
    dedupKey: khoa, duong: `/cong-viec?viec=sos_cha:${c.attemptId}` })));
}
/**
 * N295 ㉑: việc chính SOS tự xong do trigger — chụp mốc trước câu ghi việc con đầu tiên, trước COMMIT đọc các lượt VỪA tự xong (thường 0 dòng → dừng): người phụ trách +
 * người theo dõi MỘT tin (trừ người bấm); người bấm có nhật ký `sos_cha.tu_xong` (khoá của "Để mở") + hộp hỏi. Máy đóng việc con (lưu trữ HV, huỷ lượt, đổi SOS…:
 * lý do hệ thống, không người bỏ) → chỉ tin, ghi "Dừng" + lý do (Đợt 71g: không ai làm xong). Đợt 42a: lượt còn Case mở thì tuyến chưa đóng → tin ghi "Phối hợp xong", không hộp (`ngam`).
 */
/** Vì sao máy đóng việc con của lượt: một dòng dưới tên tin. */
const lyDoMayDong = (ma: string): string => (ma === 'tam_dung' ? 'HV tạm dừng' : COORDINATION_REMOVE_REASON_LABEL[ma as keyof typeof COORDINATION_REMOVE_REASON_LABEL] ?? 'Hệ thống đóng việc con');
export const mocTuXongSos = () => db().prepare('SELECT (SELECT MAX(id) FROM viec_giao_lan) AS l, (SELECT MAX(id) FROM notifications) AS n /* mot */').get() as { l: number | null; n: number | null };
export function xetTuXongSos(boi: number | null = nguoiLam()): () => void {
  const m = mocTuXongSos();
  /* ponytail: `removed_at` lấy giờ TRƯỚC câu ghi vài ms → lùi 5 giây; người xong việc con của lượt máy vừa dọn trong 5 giây đó chỉ mất hộp hỏi, tin vẫn có. */
  const tu = new Date(Date.now() - 5000).toISOString();
  return () => {
    if (laNangCap()) return;
    const ds = db().prepare(`SELECT l.ref_id AS id, MAX(l.luc) AS luc,
          (SELECT CASE WHEN x.remove_reason_code = 'system_luu_tru' AND s.status = 'inactive' THEN 'tam_dung' ELSE x.remove_reason_code END FROM sos_coordination_actions x JOIN students s ON s.id = x.student_id
            WHERE x.attempt_id = l.ref_id AND x.status = 'removed' AND x.removed_by IS NULL AND x.updated_at >= ?2 ORDER BY x.updated_at DESC LIMIT 1) AS may
        FROM viec_giao_lan l JOIN viec_sos_cha c ON c.attempt_id = l.ref_id AND c.xong_luc IS NOT NULL AND c.ly_do = 'tu_xong'
       WHERE l.id > ?1 AND l.loai = 'sos' AND l.truong = 'tu_xong_con' GROUP BY l.ref_id`).all(m.l ?? 0, tu) as { id: number; luc: string; may: string | null }[];
    if (!ds.length) return;
    const cha = chaCuaLuot(ds.map((d) => d.id), undefined, { boMoTa: true });
    for (const d of ds) {
      const c = cha.get(d.id);
      if (!c) continue;
      const duong = `/cong-viec?viec=sos_cha:${d.id}`;
      const bo = nguoiBoTinSos(d.id), nhan = new Set([c.phuTrach?.id, ...c.theoDoi.map((t) => t.id)].filter((u): u is number => !!u && u !== boi && !bo.has(u)));
      /* Một lần bấm một tin: tin kết quả / Xong của ĐÚNG các việc con lượt này cho người nhận tin việc chính (N298 ③: cả người theo dõi) → thay bằng tin Xong này. Tin khác về HV (việc mới, việc tay ngoài lượt) giữ. */
      if (nhan.size) db().prepare(`DELETE FROM notifications WHERE id > ?1 AND user_id IN (SELECT value FROM json_each(?2)) AND dedup_key NOT GLOB '*+' AND EXISTS (SELECT 1 FROM (
          SELECT 'gv:phoi_hop:' || id || s.k AS k FROM sos_coordination_actions, (SELECT ':ket_qua:*' AS k UNION ALL SELECT ':bo:*') s WHERE attempt_id = ?3
          UNION ALL SELECT 'gv:bao_ph:' || b.id || ':bo:*' FROM sos_coordination_actions x JOIN viec_bao_ph b ON b.phoi_hop_id = x.id WHERE x.attempt_id = ?3
          UNION ALL SELECT 'gv:van_hanh:' || id || ':dung:*' FROM tasks WHERE cha_loai = 'sos' AND cha_id = ?3
          UNION ALL SELECT 'gv:bao_ph:' || b.id || ':ket_qua:*' FROM sos_coordination_actions x JOIN viec_bao_ph b ON b.phoi_hop_id = x.id WHERE x.attempt_id = ?3
          UNION ALL SELECT 'gv:meeting:' || mp.id || ':ket_qua:*' FROM sos_coordination_actions x JOIN meeting_phan mp ON mp.phoi_hop_id = x.id WHERE x.attempt_id = ?3
          UNION ALL SELECT 'gv:van_hanh:' || id || ':xong:*' FROM tasks WHERE cha_loai = 'sos' AND cha_id = ?3) WHERE dedup_key GLOB k)`)
        .run(m.n ?? 0, JSON.stringify([...nhan]), d.id);
      notifyLo([...nhan].map((u) => ({ nhom: 'biet', userId: u, kind: 'giao_viec', title: `${d.may ? (c.conCase ? 'Phối hợp dừng' : 'Dừng') : c.conCase ? 'Phối hợp xong' : 'Xong'} · ${c.ten}`,
        ...(d.may ? { body: lyDoMayDong(d.may) } : !c.conCase && { body: 'Tự xong theo việc con' }), entityType: 'student', entityId: c.studentId,
        dedupKey: `${KHOA_XONG_SOS(d.id)}${d.luc}`, duong })));
      if (!boi || d.may) continue;
      const nk = writeAudit({ actorUserId: boi, action: 'sos_cha.tu_xong', entityType: 'assessment_attempt', entityId: d.id, entityLabel: c.ten });
      ghiTuXong([{ loai: 'sos', id: d.id, nk, ten: c.ten, ...(c.conCase && { ngam: true }) }]);
    }
  };
}
datXetConSos(() => xetTuXongSos());
/** N295 ㉑: việc con SOS mở lại → việc chính giữ xong (N284), tin Xong chưa đọc gỡ. Việc chính người bấm Hoàn thành thì giữ tin. CAST: libsql gắn số thành số thực, ghép khoá ra `682.0`. */
export function goTinTuXongSos(o: { phoiHop?: readonly (number | null | undefined)[]; luot?: number | null }): void {
  const ph = (o.phoiHop ?? []).filter((x): x is number => !!x);
  if (!ph.length && !o.luot) return;
  db().prepare(`DELETE FROM notifications WHERE id IN (SELECT n.id FROM (SELECT attempt_id AS a FROM sos_coordination_actions WHERE id IN (${DS_JSON}) UNION SELECT CAST(? AS INTEGER)) j
      JOIN viec_sos_cha c ON c.attempt_id = j.a AND (c.xong_luc IS NULL OR c.ly_do = 'tu_xong')
      JOIN notifications n ON n.dedup_key >= 'gv:sos:' || j.a || ':xong:' AND n.dedup_key < 'gv:sos:' || j.a || ':xong;' WHERE n.read_at IS NULL)`).run(JSON.stringify(ph), o.luot ?? null);
}
/** N295 ㉑ "Để mở": việc chính vừa tự xong → mở, giữ hạn. TRONG tx, đã kiểm quyền (`tuXong.ts`). */
export function moChaTuXong(id: number, boi: number): void {
  db().prepare('UPDATE viec_sos_cha SET xong_luc = NULL, xong_boi = NULL, ly_do = NULL WHERE attempt_id = ?').run(id);
  ghiLanSos(id, 'mo_lai', null, null, boi);
}
/** N298 ④: Hoàn tác "Để mở" — lần `mo_lai` cuối của CHÍNH người này đứng ngay sau lần tự xong, việc chính chưa ai đụng, không còn bước con mở → tự xong như trước. TRONG tx. */
export function veTuXongSos(id: number, boi: number): boolean {
  const [mo, tu] = db().prepare(`SELECT l.id, l.truong, l.boi, l.luc FROM viec_giao_lan l JOIN viec_sos_cha c ON c.attempt_id = l.ref_id AND c.xong_luc IS NULL
      WHERE l.loai = 'sos' AND l.ref_id = ? AND l.truong IN ('xong', 'tu_xong_con', 'thay', 'mo_lai') ORDER BY l.id DESC LIMIT 2`).all(id) as { id: number; truong: string; boi: number | null; luc: string }[];
  if (mo?.truong !== 'mo_lai' || mo.boi !== boi || tu?.truong !== 'tu_xong_con') return false;
  if ((db().prepare('SELECT con_mo FROM v_sos_cha_dem WHERE attempt_id = ?').get(id) as { con_mo: number } | undefined)?.con_mo) return false;
  db().prepare(`UPDATE viec_sos_cha SET xong_luc = ?, xong_boi = NULL, ly_do = '${LY_DO_TU_XONG_SOS}' WHERE attempt_id = ?`).run(tu.luc, id);
  db().prepare('DELETE FROM viec_giao_lan WHERE id = ?').run(mo.id);
  return true;
}
/** Gỡ lần tự xong đang đứng khi việc chính còn việc con mở (`veTam`, N541: cả khi hết việc con vì SOS về tạm): bỏ luôn dòng lịch sử, như chưa từng khép. Trả false khi không có gì để gỡ. TRONG tx. */
export function goTuXongSos(id: number, veTam = false): boolean {
  if (!veTam && !(db().prepare('SELECT con_mo FROM v_sos_cha_dem WHERE attempt_id = ?').get(id) as { con_mo: number } | undefined)?.con_mo) return false;
  if (!db().prepare(`UPDATE viec_sos_cha SET xong_luc = NULL, xong_boi = NULL, ly_do = NULL WHERE attempt_id = ? AND ly_do = '${LY_DO_TU_XONG_SOS}'`).run(id).changes) return false;
  db().prepare(`DELETE FROM viec_giao_lan WHERE id = (SELECT MAX(id) FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ? AND truong = 'tu_xong_con')`).run(id);
  return true;
}
/**
 * Đợt 35d: Hoàn tác trả từng dòng việc con một, giữa chừng có lúc lượt hết việc con mở nên trigger khép việc chính. Gọi TRƯỚC khi trả; hàm nhận về gọi SAU: lần khép
 * vừa sinh chỉ giữ khi trạng thái cuối đúng luật (lượt còn việc sống, hết việc con mở), còn lại gỡ cùng dòng lịch sử. Giờ lấy của SQLite như trigger. TRONG tx.
 */
export function goKhepGiuaChung(luot: readonly number[]): () => void {
  const conn = db(), { tu } = conn.prepare(`SELECT ${NOW_SQL} AS tu`).get() as { tu: string };
  return () => {
    for (const t of conn.prepare(`SELECT l.id, l.ref_id AS luot, l.luc FROM viec_giao_lan l JOIN v_sos_cha_dem d ON d.attempt_id = l.ref_id LEFT JOIN viec_sos_cha c ON c.attempt_id = l.ref_id AND c.xong_luc = l.luc
        WHERE l.loai = 'sos' AND l.ref_id IN (SELECT value FROM json_each(?1)) AND l.truong = 'tu_xong_con' AND l.luc >= ?2 AND NOT (c.attempt_id IS NOT NULL AND d.song AND d.con_mo = 0)`).all(JSON.stringify(luot), tu) as { id: number; luot: number; luc: string }[]) {
      conn.prepare('DELETE FROM viec_giao_lan WHERE id = ?').run(t.id);
      conn.prepare('UPDATE viec_sos_cha SET xong_luc = NULL, xong_boi = NULL, ly_do = NULL WHERE attempt_id = ? AND xong_luc = ?').run(t.luot, t.luc);
      conn.prepare('DELETE FROM viec_sos_cha WHERE attempt_id = ? AND COALESCE(xong_luc, han_chon, phu_trach_id) IS NULL').run(t.luot);   // dòng trống = chưa có dòng
    }
  };
}
/**
 * N273 c3: bước con của lượt SOS (Phối hợp · Meeting · Trao đổi với PH gắn Phối hợp) có kết quả → người giữ việc chính SOS nhận tin, link mở thẳng việc chính.
 * Hai câu (lượt của việc Phối hợp · việc chính); không phải bước của lượt SOS → không ai.
 */
export function giuChinhSos(phoiHopId: number | null | undefined): { rieng: number[]; duongRieng?: string } {
  const a = phoiHopId ? (db().prepare('SELECT attempt_id AS a FROM sos_coordination_actions WHERE id = ?').get(phoiHopId) as { a: number | null } | undefined)?.a : null;
  const u = a ? chaCuaLuot([a], undefined, { boMoTa: true }).get(a)?.phuTrach?.id : null;
  return u ? { rieng: [u], duongRieng: `/cong-viec?viec=sos_cha:${a}` } : { rieng: [] };
}

/** Đợt 28b: câu đọc của `giuChinhSos` khai trước — biết sẵn lượt (`attempt`) thì câu lượt và câu việc chính đi cùng lượt. */
export const docGiuChinhSos = (phoiHopId: number | null | undefined, attempt?: number | null): (() => unknown)[] =>
  (phoiHopId ? [() => giuChinhSos(phoiHopId), ...(attempt ? [() => chaCuaLuot([attempt], undefined, { boMoTa: true })] : []), () => headCua(null)] : []);

/** GVCN sửa mô tả việc chính (trống = về mô tả lập sẵn). So-và-đổi: `moTaCu` khác bản đang lưu → 409. */
export function suaMoTaCha(p: Principal, attemptId: number, body: { moTa?: unknown; moTaCu?: unknown }): ChaSos {
  const c = chaSua(p, attemptId);
  const moi = chuTuDo(body.moTa, 'Mô tả', TRAN_CHU_DAI)?.trim() || null;
  const dangLuu = c.moTaTuDong ? null : c.moTa;
  const cu = body.moTaCu == null || body.moTaCu === '' ? null : String(body.moTaCu);
  if (!c.moTaTuDong && cu !== dangLuu) throw conflict('Mô tả vừa được người khác sửa — mở lại để xem.');
  if (moi === dangLuu) return chaChoKhung(p, attemptId)!;
  tx(() => {
    if (moi) db().prepare(`INSERT INTO viec_mo_ta (loai, ref_id, noi_dung, sua_boi, sua_luc) VALUES ('sos', ?, ?, ?, ?)
        ON CONFLICT(loai, ref_id) DO UPDATE SET noi_dung = excluded.noi_dung, sua_boi = excluded.sua_boi, sua_luc = excluded.sua_luc`).run(attemptId, moi, p.userId, nowIso());
    else db().prepare(`DELETE FROM viec_mo_ta WHERE loai = 'sos' AND ref_id = ?`).run(attemptId);
    ghiLanSos(attemptId, 'mo_ta', dangLuu, moi, p.userId);
    const aid = writeAudit({ actorUserId: p.userId, action: 'sos_cha.mo_ta', entityType: 'assessment_attempt', entityId: attemptId, entityLabel: c.ten, before: { moTa: dangLuu }, after: { moTa: moi } });
    baoDoiCha(c, p, aid, mucMoTa(dangLuu, moi));
  });
  return chaChoKhung(p, attemptId)!;
}

/** GVCN bấm hạn việc chính để gia hạn (`han` null = về mặc định) — KHÔNG dời hạn việc con. So-và-đổi theo `hanCu`. */
export function suaHanCha(p: Principal, attemptId: number, body: { han?: unknown; hanCu?: unknown; gio?: unknown; gioCu?: unknown }): ChaSos {
  const c = chaSua(p, attemptId);
  if (c.viecChon) throw conflict('Mở tuyến trước rồi mới đổi được hạn.');   // N434: hạn chọn bước cố định, dời được thì máy không bao giờ tự mở
  const han = body.han == null || body.han === '' ? null : String(body.han);
  if (han !== null && !isIsoDate(han)) throw badRequest('Hạn không hợp lệ (YYYY-MM-DD).');
  const hanCu = body.hanCu == null || body.hanCu === '' ? null : String(body.hanCu);
  if (hanCu !== c.hanChon) throw conflict('Hạn vừa được người khác sửa — mở lại để xem.');
  const { gioCu, gio } = gioMoiCua('sos', attemptId, body, c.han, han);   // N326
  if (han === c.hanChon && gio === gioCu) return chaChoKhung(p, attemptId)!;
  tx(() => {
    db().prepare(`INSERT INTO viec_sos_cha (attempt_id, han_chon) VALUES (?, ?) ON CONFLICT(attempt_id) DO UPDATE SET han_chon = excluded.han_chon`).run(attemptId, han);
    datGioHan('sos', attemptId, han ?? c.hanMacDinh, gio, p.userId);
    ghiLanSos(attemptId, 'han', hanKemGio(c.han, gioCu), hanKemGio(han ?? c.hanMacDinh, gio), p.userId);
    const aid = writeAudit({ actorUserId: p.userId, action: 'sos_cha.han', entityType: 'assessment_attempt', entityId: attemptId, entityLabel: c.ten, before: { han: hanKemGio(c.han, gioCu) }, after: { han: hanKemGio(han ?? c.hanMacDinh, gio) } });
    baoDoiCha(c, p, aid, mucHan(hanKemGio(c.han, gioCu), hanKemGio(han ?? c.hanMacDinh, gio)));
  });
  return chaChoKhung(p, attemptId)!;
}

/** N434: HV đang học, lượt chưa huỷ, lộ trình chưa đóng — điều kiện mở lại bước / dòng chọn đã đóng theo HV hay lượt. */
export function kiemHocLai(attemptId: number): void {
  if (!db().prepare(`SELECT 1 FROM assessment_attempts a JOIN students s ON s.id = a.student_id LEFT JOIN learning_cycles cy ON cy.id = a.cycle_id
      WHERE a.id = ? AND a.status != 'cancelled' AND ${HV_DANG_HOC_SQL('s')} AND COALESCE(cy.status, 'active') NOT IN ('completed', 'abandoned')`).get(attemptId)) {
    throw conflict('HV chưa học lại hoặc lượt Test đã đóng, chưa khôi phục được bước này.');
  }
}
const LOAI_MO_LAI_CHON = 'mo_lai_chon';
/** N434: dòng chọn của lượt CHƯA mở tuyến bị máy đóng vì MT mới thay / Lưu trữ HV. */
const chonBiDong = (attemptId: number): { id: number } | undefined => db().prepare(`SELECT x.id FROM sos_coordination_actions x WHERE x.attempt_id = ? AND x.kind = '${KIND_CHON_BUOC}' AND x.status = 'removed'
    AND x.remove_reason_code IN ('system_thay_mt', 'system_luu_tru') AND NOT ${CHON_DA_MO('x')}`).get(attemptId) as { id: number } | undefined;
/** Mở lại việc chính của lượt chưa mở tuyến: dòng chọn về đang chờ, hạn từ hôm nay. Chụp để Hoàn tác trên toast trả đúng "Thay bởi MTn" / đóng theo Lưu trữ. */
const ghiMoLaiChon = (actor: number | null, attemptId: number, chonId: number): void => {
  hoiDong(chonId, nowIso());
  db().prepare('UPDATE viec_sos_cha SET xong_luc = NULL, xong_boi = NULL, ly_do = NULL WHERE attempt_id = ?').run(attemptId);
  ghiLanSos(attemptId, 'mo_lai', null, null, actor);
};
function moLaiChon(p: Principal, c: ChaSos, chon: { id: number }): ChaSos {
  const id = c.attemptId;
  kiemHocLai(id);
  tx(() => {
    const g = new GhiDao(db());
    g.sua('viec_sos_cha', 'attempt_id = ?', id);
    g.sua('sos_coordination_actions', 'id = ?', chon.id);
    g.theoDoi('viec_giao_lan', "loai = 'sos' AND ref_id = ?", [id], () => {
      ghiMoLaiChon(p.userId, id, chon.id);
    });
    luuGhiDao(db(), { loai: LOAI_MO_LAI_CHON, bang: 'assessment_attempts', id, nguoi: p.userId, ghi: g });
    baoSuaCha(c, p, 'mở lại');
    writeAudit({ actorUserId: p.userId, action: 'sos_cha.mo_lai', entityType: 'assessment_attempt', entityId: id, entityLabel: c.ten, after: { chonBuoc: chon.id } });
  });
  return chaChoKhung(p, id)!;
}

/**
 * GVCN bấm Hoàn thành việc chính bất cứ lúc nào (việc con còn mở giữ nguyên — N86) · `hoanTac` = mở lại.
 * PR-10 (K2-02): `nhanh` = Hoàn tác ngay trên toast — về nguyên trạng (hạn giữ, không chuông); không có = "Mở lại" (dời hạn đã qua + chuông; việc con giữ nguyên — N273 c8).
 */
export function hoanThanhCha(p: Principal, attemptId: number, body: { hoanTac?: unknown; nhanh?: unknown }): ChaSos {
  const c = chaSua(p, attemptId);
  const lai = body.hoanTac === true;
  const boXong = lai && body.nhanh !== true;
  /* N273 c2: việc tự xong (hết việc con / lượt mới thay) cũng Mở lại được — mở đến lần đổi việc con kế tiếp (trigger). */
  if (lai ? c.trangThai === 'mo' : c.trangThai !== 'mo') throw conflict(lai ? 'Việc chính chưa Hoàn thành — không có gì để hoàn tác.' : 'Việc chính đã Hoàn thành.');
  const chon = lai ? chonBiDong(attemptId) : undefined;
  if (chon) return moLaiChon(p, c, chon);
  /* N434: chưa mở tuyến mà Hoàn thành = bỏ mọi bước không ai duyệt. */
  if (!lai && db().prepare(`SELECT 1 FROM sos_coordination_actions c WHERE c.attempt_id = ?1 AND c.kind = ?2 AND c.status = 'pending'
      AND NOT EXISTS (SELECT 1 FROM sos_coordination_actions b WHERE b.attempt_id = ?1 AND b.preset = 1 AND b.kind != ?2)`).get(attemptId, KIND_CHON_BUOC)) {
    const g = body.nhanh === true ? timGhiDao(db(), LOAI_MO_LAI_CHON, 'assessment_attempts', attemptId) : null;
    if (!g || g.nguoi !== p.userId) throw conflict('Chọn bước SOS rồi bấm "Mở tuyến" trước.');
    tx(() => {
      daoLai(db(), g, p.userId);
      thuSuaXong({ loai: 'sos', id: attemptId, tieuDe: c.ten } as any, p, 'mở lại');
      writeAudit({ actorUserId: p.userId, action: 'sos_cha.hoan_tac_mo_lai', entityType: 'assessment_attempt', entityId: attemptId, entityLabel: c.ten });
    });
    return chaChoKhung(p, attemptId)!;
  }
  /* N295 ⑲: Hoàn tác "Mở lại" — lần mở lại vừa dời hạn (dòng hạn ngay sau dòng mở) thì trả hạn cũ. */
  const [lanHan, lanMo] = !lai && body.nhanh === true
    ? db().prepare(`SELECT truong, cu, moi FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ? ORDER BY id DESC LIMIT 2`).all(attemptId) as any[] : [];
  const hanVe: string | null = lanHan?.truong === 'han' && lanMo?.truong === 'mo_lai' && lanHan.moi?.slice(0, 10) === c.hanChon ? lanHan.cu?.slice(0, 10) ?? null : null;   // N326: lịch sử có thể mang giờ
  tx(() => {
    db().prepare(`INSERT INTO viec_sos_cha (attempt_id, xong_luc, xong_boi) VALUES (?1, ?2, ?3) ON CONFLICT(attempt_id) DO UPDATE SET xong_luc = ?2, xong_boi = ?3, ly_do = NULL`)
      .run(attemptId, lai ? null : nowIso(), lai ? null : p.userId);
    ghiLanSos(attemptId, lai ? 'mo_lai' : 'xong', null, lai ? null : String(c.conMo), p.userId);
    /* N269 ① (PTA chốt 18/12): Hoàn thành khép trong dữ liệu việc con GVCN còn mở CỦA CHÍNH người bấm (giao riêng cho họ, hoặc người bấm là phụ trách việc chính và việc
       chưa giao riêng) — hết nhắc hạn / chuông; việc chờ Head duyệt bỏ giữ nguyên (không bỏ dở thẻ duyệt); việc của người khác giữ (N86). Hoàn tác mở lại đúng các việc đó, hạn giữ. */
    const luc = nowIso();
    /* N273 c8 (Q6): chỉ Hoàn tác trên toast (`nhanh`) mở lại việc con đã khép theo; "Mở lại" về sau → chỉ việc chính về Đang làm, việc con giữ nguyên. */
    if (lai && !boXong) db().prepare(`UPDATE sos_coordination_actions SET status = 'pending', remove_reason_code = NULL, remove_reason_text = NULL, removed_by = NULL, removed_at = NULL, updated_at = ?2
        WHERE attempt_id = ?1 AND status = 'removed' AND remove_reason_code = 'system_theo_cha'`).run(attemptId, luc);
    else if (!lai) db().prepare(`UPDATE sos_coordination_actions SET status = 'removed', remove_reason_code = 'system_theo_cha', remove_reason_text = NULL, removed_by = ?2, removed_at = ?3, updated_at = ?3
        WHERE attempt_id = ?1 AND status = 'pending' AND kind NOT IN (SELECT value FROM json_each(?4)) AND (phu_trach_id = ?2 OR (phu_trach_id IS NULL AND ?5))
          AND NOT EXISTS (SELECT 1 FROM yeu_cau_duyet y WHERE y.loai = 'bo_phoi_hop' AND y.trang_thai = 'cho' AND y.doi_tuong_id = sos_coordination_actions.id)`)
      .run(attemptId, p.userId, luc, JSON.stringify([...KHONG_VIEC_GVCN_SOS, KIND_CHON_BUOC]) /* N434: dòng chọn chờ duyệt đóng theo thẻ */, c.phuTrach?.id === p.userId ? 1 : 0);
    /* Chủ SP 09/12 trưa: bỏ hoàn thành — hạn đã qua → hôm nay + 3 (như `suaHanCha`) · chuông người theo dõi. */
    if (boXong && c.han && c.han < demoToday()) {
      const moi = addDays(demoToday(), 3);
      db().prepare('UPDATE viec_sos_cha SET han_chon = ? WHERE attempt_id = ?').run(moi, attemptId);
      ghiLanSos(attemptId, 'han', c.han, moi, p.userId);
    }
    if (hanVe) {
      db().prepare('UPDATE viec_sos_cha SET han_chon = ? WHERE attempt_id = ?').run(hanVe === c.hanMacDinh ? null : hanVe, attemptId);
      ghiLanSos(attemptId, 'han', c.han, hanVe, p.userId);
    }
    if (boXong) baoSuaCha(c, p, 'mở lại');
    /* N273 c3: Hoàn thành → tin Xong · Hoàn tác trên toast, Mở lại (N298 ④) → gỡ tin Xong chưa đọc · Hoàn tác "Mở lại" (`nhanh` khi Hoàn thành) → rút "mở lại" khỏi chuông, chỉ báo lại người vừa mất tin. */
    if (!lai && body.nhanh === true) { thuSuaXong({ loai: 'sos', id: attemptId, tieuDe: c.ten } as any, p, 'mở lại'); baoXongCha(c, p, true); }
    else if (!lai) baoXongCha(c, p);
    else db().prepare('DELETE FROM notifications WHERE dedup_key GLOB ? AND read_at IS NULL').run(`${KHOA_XONG_SOS(attemptId)}*`);
    writeAudit({ actorUserId: p.userId, action: lai ? 'sos_cha.mo_lai' : 'sos_cha.xong', entityType: 'assessment_attempt', entityId: attemptId, entityLabel: c.ten, after: { conMo: c.conMo } });
  });
  return chaChoKhung(p, attemptId)!;
}

/**
 * Đợt 42a (N479): tuyến tự đóng khi hết bước và hết Case, không ai bấm Hoàn thành. Đường API chỉ còn nhận Mở lại (`hoanTac`) và Hoàn tác "Mở lại" trên thông báo (`nhanh`, chính người
 * vừa mở) → về đúng lần xong trước, bỏ các dòng lịch sử vừa thêm (như `veTuXongSos`). `hoanThanhCha` giữ nguyên thân cho Mở lại, Hoàn tác và tuyến cũ đã Hoàn thành tay.
 */
export function bamTrangThaiCha(p: Principal, attemptId: number, body: { hoanTac?: unknown; nhanh?: unknown }): ChaSos {
  if (body.hoanTac === true) return hoanThanhCha(p, attemptId, { hoanTac: true, nhanh: body.nhanh });
  type Lan = { id: number; truong: string; moi: string | null; boi: number | null; luc: string };
  const [mo, cu] = db().prepare(`SELECT id, truong, moi, boi, luc FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ? AND truong IN ('xong', 'tu_xong_con', 'thay', 'mo_lai') ORDER BY id DESC LIMIT 2`).all(attemptId) as Lan[];
  /* Hoàn tác "Mở lại": chính người vừa mở; tuyến đã hết bước thì ai sửa được việc chính cũng đóng lại được (không để việc rỗng nằm ở Công việc). */
  if (body.nhanh !== true || mo?.truong !== 'mo_lai' || (mo.boi !== p.userId && chaSua(p, attemptId).conMo)) {
    chaSua(p, attemptId);
    throw conflict('Tuyến tự đóng khi hết bước và hết Case.');
  }
  return tx(() => {
    const c = hoanThanhCha(p, attemptId, { nhanh: true });
    /* Lượt chưa mở tuyến (`moLaiChon`): `hoanThanhCha` đã trả nguyên bản chụp, dòng mở lại không còn. */
    if (!cu || !db().prepare('SELECT 1 FROM viec_giao_lan WHERE id = ?').get(mo.id)) return chaChoKhung(p, attemptId)!;
    /* Từ lúc mở lại tuyến có thêm bước chờ (lấy lại, việc con mới): hoàn tác thì khép luôn bước đó mà không qua Head → chặn. */
    if ((cu.truong === 'tu_xong_con' && c.conMo) || db().prepare(`SELECT 1 FROM sos_coordination_actions WHERE attempt_id = ? AND remove_reason_code = 'system_theo_cha' AND removed_at >= ?`).get(attemptId, mo.luc))
      throw conflict('Tuyến đã có bước mới từ lúc mở lại nên không hoàn tác được. Làm hoặc bỏ bước đó thì tuyến tự đóng.');
    db().prepare('UPDATE viec_sos_cha SET xong_luc = ?, xong_boi = ?, ly_do = ? WHERE attempt_id = ?')
      .run(cu.luc, cu.truong === 'xong' ? cu.boi : null, cu.truong === 'xong' ? null : cu.truong === 'thay' ? `${THAY}${cu.moi?.slice(2)}` : LY_DO_TU_XONG_SOS, attemptId);
    /* Dòng hạn: chỉ bỏ cặp "dời ra lúc mở, trả về lúc hoàn tác"; người đó tự đổi hạn ở giữa thì hạn và dòng lịch sử giữ. */
    const lan = db().prepare(`SELECT id, truong, cu, moi FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ? AND id >= ? AND boi IN (?, ?) AND truong IN ('mo_lai', 'han', 'xong') ORDER BY id`).all(attemptId, mo.id, p.userId, mo.boi) as { id: number; truong: string; cu: string | null; moi: string | null }[];
    const han = lan.filter((l) => l.truong === 'han'), hanVe = han[0]?.cu === han.at(-1)?.moi;
    db().prepare('DELETE FROM viec_giao_lan WHERE id IN (SELECT value FROM json_each(?))').run(JSON.stringify(lan.filter((l) => l.truong !== 'han' || hanVe).map((l) => l.id)));
    return chaChoKhung(p, attemptId)!;
  });
}

/**
 * PR SOS-chính (PTA 02/12): người theo dõi việc chính — GVCN / Head thêm (người có vai đang hiệu lực ở chi nhánh HV, `kiemNguoiNhanLo`); bỏ: GVCN / Head bỏ ai cũng
 * được, mỗi người tự bỏ mình. Lịch sử `viec_giao_lan` (theo_doi: moi = thêm, cu = bớt). Lưu rồi đọc lại việc chính (một câu).
 */
export function themTheoDoiCha(p: Principal, attemptId: number, body: { userIds?: unknown }): ChaSos {
  const c = chaCuaLuot([attemptId], p).get(attemptId);
  if (!c) throw notFound('Không tìm thấy việc chính của lần lên SOS này.');
  const tho = (Array.isArray(body.userIds) ? body.userIds : [body.userIds]).slice(0, 20);
  /* PR ① (T1): người theo dõi mặc định tự thêm lại sau khi đã bỏ — không cần quyền sửa việc chính. Đợt 45: người được thêm tay thì chỉ Hoàn tác lần vừa tự bỏ (`vuaBo`). */
  const tuThemLai = !c.coTheSua && tho.length === 1 && Number(tho[0]) === p.userId && (c.macDinh.includes(p.userId) || vuaBo('sos', attemptId, [p.userId], p.userId).has(p.userId));
  if (!c.coTheSua && !tuThemLai) throw forbidden('Chỉ GVCN của học viên hoặc Head sửa được việc chính.');
  const ds = tuThemLai ? [p.userId] : kiemNguoiNhanLo(tho);
  if (!ds.length) throw badRequest('Chọn người theo dõi.');
  tx(() => {
    const moi = themDongTheoDoi(c, ds, p.userId, undefined, true);
    hetBoTuyen('sos', attemptId, ds);
    if (moi.length) writeAudit({ actorUserId: p.userId, action: 'sos_cha.theo_doi', entityType: 'assessment_attempt', entityId: attemptId, entityLabel: c.ten, after: { them: moi } });
  });
  return chaChoKhung(p, attemptId)!;
}
/** TRONG tx: thêm người theo dõi việc chính SOS + lịch sử; trả người vừa thêm. `tay`: người đang theo dõi chỉ vì việc con thành thêm tay. Nơi tự thêm (N287) bỏ người đang phụ trách trước khi gọi. */
export function themDongTheoDoi(c: ChaSos, ds: readonly number[], boi: number, luc = nowIso(), tay = false): number[] {
  /* Tự thêm (N287, `tay` false): GVBM / TVV đang giữ một bước vẫn ghi dòng như trước, để việc họ giao còn ở "Đang theo dõi" khi bước của họ xong. */
  const giu = new Set(tay ? [] : c.theoDoi.filter((t) => t.giu).map((t) => t.id));
  const md = new Set(c.macDinh.filter((u) => !giu.has(u)));
  /* Người mặc định: không dòng — đã bỏ thì một dòng lịch sử "thêm" (hết bỏ), đang theo dõi thì thôi. */
  const moi = [...(db().prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) SELECT 'sos', ?1, CAST(value AS INTEGER), 'tay', ?2, ?3 FROM json_each(?4) WHERE true
        ${tay ? LEN_TAY_SQL() : 'ON CONFLICT(loai, ref_id, user_id) DO NOTHING'} RETURNING user_id`).all(c.attemptId, boi, luc, JSON.stringify(ds.filter((u) => !md.has(u)))) as { user_id: number }[]).map((r) => r.user_id),
    ...ds.filter((u) => md.has(u) && !c.theoDoi.some((t) => t.id === u))];
  if (moi.length) db().prepare(`INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) SELECT 'sos', ?1, 'theo_doi', NULL, value, ?2, ?3 FROM json_each(?4)`)
    .run(c.attemptId, boi, luc, JSON.stringify(moi.map(String)));
  return moi;
}
export function boTheoDoiCha(p: Principal, attemptId: number, uid: number): ChaSos {
  const c = chaCuaLuot([attemptId], p).get(attemptId);
  if (!c) throw notFound('Không tìm thấy việc chính của lần lên SOS này.');
  if (uid !== p.userId && !c.coTheSua) throw forbidden('Chỉ GVCN của học viên hoặc Head bỏ được người theo dõi khác.');
  tx(() => {
    /* PR ① (T1): bỏ người mặc định (không dòng) = một dòng lịch sử "bỏ" — ẩn khi đọc, thêm lại được. */
    if (!db().prepare(`DELETE FROM viec_theo_doi WHERE loai = 'sos' AND ref_id = ? AND user_id = ?`).run(attemptId, uid).changes
      && !(c.macDinh.includes(uid) && c.theoDoi.some((t) => t.id === uid))) return;
    ghiLanSos(attemptId, 'theo_doi', String(uid), null, p.userId);
    writeAudit({ actorUserId: p.userId, action: 'sos_cha.theo_doi', entityType: 'assessment_attempt', entityId: attemptId, entityLabel: c.ten, after: { bo: uid } });
  });
  return chaChoKhung(p, attemptId)!;
}

/**
 * N273 c19 (chủ SP 18/12): Head / Quản trị chi nhánh đổi người phụ trách việc chính tại ô Phụ trách (`viec_sos_cha.phu_trach_id`; null = theo luật: GVCN / người giữ /
 * Head). Việc con giữ người của mình. So-và-đổi theo `phuTrachCu` (người được đổi đang thấy, null = theo luật). Lịch sử 'phu_trach' (cu / moi = id, NULL = theo luật).
 */
export function doiPhuTrachCha(p: Principal, attemptId: number, body: { userId?: unknown; phuTrachCu?: unknown }): ChaSos {
  const c = chaCuaLuot([attemptId], p).get(attemptId);
  if (!c) throw notFound('Không tìm thấy việc chính của lần lên SOS này.');
  if (!c.coTheDoiPhuTrach) throw forbidden('Chỉ Head hoặc Quản trị của chi nhánh đổi được người phụ trách việc chính.');
  if (!('phuTrachCu' in body)) throw badRequest('Thiếu người phụ trách đang xem — mở lại việc rồi đổi.');
  const cu = c.phuTrachTay ? c.phuTrach?.id ?? null : null;
  if ((body.phuTrachCu == null || body.phuTrachCu === '' ? null : Number(body.phuTrachCu)) !== cu) throw conflict('Người phụ trách vừa được người khác đổi — mở lại việc để xem.');
  const chon = body.userId == null || body.userId === '' ? null : kiemNguoiNhanLo([body.userId])[0];
  const moi = chon === c.phuTrachLuat?.id ? null : chon;   // chọn đúng người theo luật = về mặc định
  if (moi === cu) return chaChoKhung(p, attemptId)!;
  ghiPhuTrach(p, c, cu, moi, () => { if (moi !== null && moi !== p.userId) themDongTheoDoi(c, [p.userId], p.userId); });   // N287 ②: người giao tự theo dõi
  return chaChoKhung(p, attemptId)!;
}
/** N273 c19: Hoàn tác lần đổi người phụ trách gần nhất — 409 khi sau đó đã đổi tiếp. */
export function hoanTacPhuTrachCha(p: Principal, attemptId: number): ChaSos {
  const c = chaCuaLuot([attemptId], p).get(attemptId);
  if (!c) throw notFound('Không tìm thấy việc chính của lần lên SOS này.');
  const l = db().prepare(`SELECT cu, moi, boi, luc FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ? AND truong = 'phu_trach' ORDER BY id DESC LIMIT 1`).get(attemptId) as { cu: string | null; moi: string | null; boi: number | null; luc: string } | undefined;
  if (!l) throw conflict('Không có lần đổi người phụ trách nào để hoàn tác.');
  if (!c.coTheDoiPhuTrach && l.boi !== p.userId) throw forbidden('Chỉ người đã đổi, Head hoặc Quản trị hoàn tác được.');
  const cu = c.phuTrachTay ? c.phuTrach?.id ?? null : null;
  if ((l.moi == null ? null : Number(l.moi)) !== cu) throw conflict('Người phụ trách đã đổi tiếp — mở lại việc để xem.');
  ghiPhuTrach(p, c, cu, l.cu == null ? null : Number(l.cu), () => {   // N287 ②: gỡ theo dõi mà chính lần giao đó thêm cho người giao
    if (db().prepare(`DELETE FROM viec_theo_doi WHERE loai = 'sos' AND ref_id = ?1 AND user_id = ?2 AND them_boi = ?2 AND luc >= ?3`).run(attemptId, l.boi, l.luc).changes) ghiLanSos(attemptId, 'theo_doi', String(l.boi), null, p.userId);
  }, true);
  return chaChoKhung(p, attemptId)!;
}
/** Lần đổi người phụ trách gần nhất của việc chính (`?2` = lượt). */
const LUOT_PT = `SELECT id, actor_user_id AS u FROM audit_logs WHERE entity_type = 'assessment_attempt' AND action = 'sos_cha.phu_trach' AND entity_id = ?2 ORDER BY id DESC LIMIT 1`;
/** Ô người phụ trách của tin báo sửa: về theo luật (`moi` null) thì ghi tên người theo luật. */
const mucNguoiCha = (c: ChaSos, cu: number | null, moi: number | null): MucDoi => mucDoi('nguoi', cu == null ? null : String(cu), moi == null ? null : String(moi),
  [null, moi == null ? c.phuTrachLuat?.ten ?? null : (db().prepare('SELECT full_name AS t FROM users WHERE id = ?').get(moi) as { t: string } | undefined)?.t ?? null]);
function ghiPhuTrach(p: Principal, c: ChaSos, cu: number | null, moi: number | null, theoDoi: () => void, hoanTac = false): void {
  tx(() => {
    db().prepare(`INSERT INTO viec_sos_cha (attempt_id, phu_trach_id) VALUES (?1, ?2) ON CONFLICT(attempt_id) DO UPDATE SET phu_trach_id = ?2`).run(c.attemptId, moi);
    ghiLanSos(c.attemptId, 'phu_trach', cu == null ? null : String(cu), moi == null ? null : String(moi), p.userId);
    theoDoi();
    /* N401 ⑪: Hoàn tác gỡ tin CHƯA ĐỌC của lượt vừa đổi (khoá mang id nhật ký của lượt); người cũ chưa từng được báo mất việc nên cũng không nhận tin "giao bạn". */
    if (hoanTac) db().prepare(`DELETE FROM notifications WHERE read_at IS NULL AND dedup_key IN (SELECT ?1 || 'pt:' || id FROM (${LUOT_PT}) UNION ALL SELECT ?1 || 'doi:' || u || ':' || id FROM (${LUOT_PT}))`).run(`gv:sos:${c.attemptId}:`, c.attemptId);
    const aid = writeAudit({ actorUserId: p.userId, action: 'sos_cha.phu_trach', entityType: 'assessment_attempt', entityId: c.attemptId, entityLabel: c.ten, before: { phuTrach: cu }, after: { phuTrach: moi } });
    /* Người vừa nhận việc chính (theo luật khi về mặc định) — một tin; luật chuông chung của PR-58 thay sau. */
    const nhan = moi ?? c.phuTrachLuat?.id ?? null;
    if (!hoanTac && nhan && nhan !== p.userId) notifyLo([{ nhom: 'viec', userId: nhan, kind: 'giao_viec', title: `${p.fullName ?? 'Ai đó'} giao bạn phụ trách · ${c.ten}`, entityType: 'student', entityId: c.studentId,
      dedupKey: `gv:sos:${c.attemptId}:pt:${aid}`, duong: `/cong-viec?viec=sos_cha:${c.attemptId}`, tay: true }]);
    if (!hoanTac) baoDoiCha(c, p, aid, mucNguoiCha(c, cu, moi), [nhan]);   // N637
  });
}

/** Các lượt Mock TRƯỚC lượt đang xét (`a`; ?1 HV · ?2 lượt · ?3 số MT · ?4 lộ trình): lộ trình cũ hơn, hoặc cùng lộ trình mà số MT nhỏ hơn. */
export const LUOT_MOCK_TRUOC = `a.student_id = ?1 AND a.id != ?2 AND (COALESCE(a.cycle_id, 0) < COALESCE(?4, 0) OR (a.cycle_id IS ?4 AND a.attempt_no < ?3))
        AND COALESCE(a.kind, 'mock') = 'mock' AND a.status != 'cancelled'`;
/**
 * N273 c9 (chủ SP 18/12): lượt SOS MỚI mở (lượt sinh việc phối hợp lần đầu) → việc chính các lượt Mock TRƯỚC của HV còn mở tự khép "Thay bởi MTn"
 * (`ly_do` 'thay:n', lịch sử 'thay'). Việc con chưa làm của lượt cũ đóng theo: `dongViecLuotCu` (N331, thay N86). TRONG tx. Người bấm Mở lại được (`hoanThanhCha`).
 */
export function khepLuotCu(attempt: { id: number; student_id: number; attempt_no: number; cycle_id?: number | null }): void {
  const ids = (db().prepare(`SELECT a.id FROM assessment_attempts a LEFT JOIN viec_sos_cha vc ON vc.attempt_id = a.id
      WHERE ${LUOT_MOCK_TRUOC}
        AND vc.xong_luc IS NULL AND ${LUOT_CO_VIEC_SONG}`).all(attempt.student_id, attempt.id, attempt.attempt_no, attempt.cycle_id ?? null) as { id: number }[]).map((r) => r.id);
  if (!ids.length) return;
  const luc = nowIso();
  db().prepare(`INSERT INTO viec_sos_cha (attempt_id, xong_luc, ly_do) SELECT value, ?2, ?3 FROM json_each(?1) WHERE true
      ON CONFLICT(attempt_id) DO UPDATE SET xong_luc = excluded.xong_luc, xong_boi = NULL, ly_do = excluded.ly_do`).run(JSON.stringify(ids), luc, `${THAY}${attempt.attempt_no}`);
  db().prepare(`INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) SELECT 'sos', value, 'thay', NULL, ?2, NULL, ?3 FROM json_each(?1)`)
    .run(JSON.stringify(ids), `MT${attempt.attempt_no}`, luc);
}

/**
 * Dòng Công việc "SOS · {HV}" (nhóm Phối hợp SOS, khoá `sos_cha:{lượt}`) — MỘT câu cho tập lớp, KHÔNG lô điểm (mô tả chỉ đọc khi mở). Chỉ lượt mà việc chính còn mở
 * (chưa Hoàn thành, còn việc con mở) và người phụ trách (GVCN) KHÔNG còn việc con nào của mình (việc GVCN chờ chưa giao ai) — có việc con thì chính dòng việc con là
 * việc của họ, không cộng thêm dòng việc chính (N91: không nhân đôi nghĩa vụ / chuông). Không vào sổ nghĩa vụ (việc con đã tính).
 */
/* YT-3 (N91 một mô hình, PTA 02/12): `caCoConGvcn` → cả lượt mà GVCN CÒN việc con của mình — dòng "SOS · HV" luôn là việc chính, việc con của GVCN lồng dưới (`con`),
   đếm theo việc con (`donViDem`) nên không nhân đôi. Không cờ: như cũ (chỉ lượt GVCN đã hết việc con). */
export function dongChaCongViec(classIds: readonly number[], caCoConGvcn = false): { attemptId: number; attemptNo: number; studentId: number; ten: string; classId: number; han: string | null; /** N326 */ gio: string | null; hanChon: string | null; conMo: number;
  /** YT-3 (mockup v30 b4): mức SOS của lượt (`case_signals.sos_level` — cùng mức chip hồ sơ) · tổng việc con · thứ Hai tuần thi. CÙNG câu (câu con), 0 câu thêm. */ sos: number | null; conTong: number; tuanThi: string | null;
  /** N219 A3: em đang học lớp trong tập (`dang`) · ngày rời lớp của lượt + chi nhánh lớp đó (`nguoiGiuCha`). */ dang: boolean; roi: string | null; cnGoc: number | null;
  /** N273 c19: người Head đổi phụ trách (null = theo luật). */ phuTrachId: number | null;
  /** N434: dòng chọn bước của lượt chưa mở tuyến. */ viecChon: number | null;
  /** N295 ⑳: lần đổi trạng thái cuối là người mở lại. */ moTay: boolean }[] {
  if (!classIds.length) return [];
  const gioHan = gioHanLo();
  return (db().prepare(
    `SELECT a.id, a.attempt_no, a.student_id AS sid, s.full_name AS ten, COALESCE(e.class_id, a.class_id) AS class_id, e.class_id IS NOT NULL AS dang, vc.han_chon, vc.phu_trach_id, vc.attempt_id IS NOT NULL AND ${MO_TAY_SOS} AS mo_tay,
            ${ROI_GOC} AS roi, (SELECT c_g.branch_id FROM classes c_g WHERE c_g.id = a.class_id) AS cn_goc, ${SOS_LUC} AS sos_luc, ${BUOC_HAN}, ${CHUA_CHON} AS chua_chon, ${CON_MO} AS con_mo,
            ${CON_TONG} AS con_tong, ${SOS_LUOT} AS sos,
            (SELECT rp.week_start FROM report_periods rp WHERE rp.id = a.planned_period_id) AS tuan_thi
       FROM assessment_attempts a JOIN students s ON s.id = a.student_id AND s.archived_at IS NULL
       LEFT JOIN enrollments e ON e.student_id = a.student_id AND e.status = 'active' AND e.class_id IN (SELECT value FROM json_each(?1))
       LEFT JOIN viec_sos_cha vc ON vc.attempt_id = a.id
      WHERE (e.id IS NOT NULL OR a.class_id IN (SELECT value FROM json_each(?1)))   -- N219 A3: + lượt của lớp này mà HV đã rời (người lớp gốc giữ)
        AND COALESCE(a.kind, 'mock') = 'mock' AND a.status != 'cancelled' AND vc.xong_luc IS NULL
        AND a.id IN (SELECT x.attempt_id FROM sos_coordination_actions x WHERE ${VIEC_SONG})   -- cùng điều kiện LUOT_CO_VIEC_SONG, đi từ lượt SOS (không quét cả bảng lượt)
        AND NOT ${LUOT_SAU_THI_SQL('a')}
        AND (?3 OR NOT EXISTS (SELECT 1 FROM sos_coordination_actions g WHERE g.attempt_id = a.id AND g.status = 'pending' AND g.phu_trach_id IS NULL
          AND g.kind NOT IN (SELECT value FROM json_each(?2))))
      GROUP BY a.id`,   // một lượt một dòng (HV hai ghi danh đang học trong tập lớp)
  ).all(JSON.stringify([...new Set(classIds)]), JSON.stringify(KHONG_VIEC_GVCN_SOS), caCoConGvcn ? 1 : 0) as any[])
    .filter((r) => r.con_mo > 0 || r.mo_tay)   // N295 ⑳: người đã tự mở lại (việc con xong hết) → việc chính vẫn là việc của người phụ trách
    .map((r) => (theoViecChon(r), { attemptId: r.id, viecChon: (r.viec_chon ?? null) as number | null, attemptNo: r.attempt_no, studentId: r.sid, sos: r.sos ?? null, conTong: Math.max(r.con_tong ?? 0, r.con_mo), tuanThi: r.tuan_thi ?? null, ten: r.ten, classId: r.class_id, conMo: r.con_mo,
      han: r.han_chon ?? r.md, gio: gioHan('sos', r.id, r.han_chon ?? r.md), hanChon: r.han_chon ?? null, dang: !!r.dang, roi: r.roi ?? null, cnGoc: r.cn_goc ?? null, phuTrachId: r.phu_trach_id ?? null, moTay: !!r.mo_tay }));
}
/** N295 ⑳: lần đổi trạng thái cuối của việc chính SOS là Mở lại (tay / "Để mở"); N541: SOS về tạm sau đó thì thôi. */
const MO_TAY_SOS = `COALESCE((SELECT l.truong = 'mo_lai' FROM viec_giao_lan l WHERE l.loai = 'sos' AND l.ref_id = a.id AND l.truong IN ('xong', 'tu_xong_con', 'thay', 'mo_lai', 've_tam') ORDER BY l.id DESC LIMIT 1), 0)`;

/** N219 A3: câu con ngày em rời lớp của lượt `a` (null = vẫn học lớp đó). */
export const ROI_GOC = ROI_LOP_SQL('a.student_id', 'a.class_id');
/**
 * N219 A3 (khuôn 1.1): người giữ việc chính SOS theo LỚP CỦA LƯỢT — em rời lớp đó trước hạn → GVCN lớp đó lúc rời; quá hạn → GVCN lúc hạn; mất vai → Head chi nhánh
 * lớp đó; không Head / em chưa rời và chưa quá hạn → không khoá (nơi gọi: GVCN hôm nay → Head). CÙNG hàm với việc con (`nguoiGiuGoc`) — Công việc + panel + quyền.
 */
export function nguoiGiuCha(rows: readonly { id: number; sid: number; han: string | null; roi: string | null; cnGoc: number | null; /** Ngày tính, thay hôm nay. */ ngay?: string }[], homNay: string): Map<number, number> {
  return nguoiGiuGoc(rows.filter((r) => r.roi).map((r) => ({ k: r.id, sid: r.sid, han: r.han, roi: r.roi, cnGoc: r.cnGoc, ngay: r.ngay })), homNay);
}
