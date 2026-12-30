import { DS_JSON, LO_JSON, db, theoLoJson } from '../db.ts';
import { phanCongDangHieuLuc } from '../worklist/scoreDebt.ts';
import { activeAt, phanCongDaNap } from '../permissions.ts';
import { nhomBoSauFinal } from './boTro.ts';
import { HOAT_DONG_O } from '../worklist/hieuLuc.ts';
import { hanKqPaHieuLuc, type DongPaKy } from '../../../shared/domain/index.ts';
import { nguoiLucHan } from './lucHan.ts';
import { caseDangGiu } from './hanChuyenLop.ts';
import { CHU_CON_LAM } from './owner.ts';
import { nhoTheoBang } from '../platform/nguCanhRequest.ts';

/** Rà A2 (1): tài khoản KHÔNG còn làm (cùng `CHU_CON_LAM` của "Case chưa có người") — một câu, nhớ theo bảng; 0 câu khi không dòng nào có chủ. */
export const chuNghi = (): ReadonlySet<number> => nhoTheoBang(['users', 'user_roles'], 'a2-chu-nghi', () =>
  new Set((db().prepare(`SELECT u.id FROM users u WHERE NOT ${CHU_CON_LAM('u.id')}`).all() as { id: number }[]).map((r) => r.id)));

export { nguoiLucHan };

/** Một PA đủ để tìm người giữ việc Kết quả. `classId` = lớp HIỆN TẠI của em trước, lớp của lượt sau (`LOP_CUA_CASE`). */
export type DongGiuKetQua = {
  id: number; topic: string | null; nhomBoTro: string | null; classId: number | null; ownerUserId: number | null;
  /** Dòng nhóm `mt:`: người dạy của CHÍNH PA (`performer_user_id`); dòng Mini Test: `NGUOI_DAY_NHOM` — đã đọc sẵn trong câu của nơi gọi thì không hỏi lại. */
  nguoiDay?: number | null;
  /** N219 A3: dòng là MINI TEST (`id` = id mini_test, không phải PA). */ laMiniTest?: boolean;
  /** Rà A2 (1): chủ Case không còn làm — đã đọc trong câu của nơi gọi (`cauPaGhiKetQua`); không truyền thì đọc `chuNghi()` (một câu). */ chuNghi?: boolean;
  /**
   * N83 (chủ SP 02/12): kỳ ĐÃ QUÁ HẠN thuộc người giữ LÚC HẠN — cần hạn kỳ (`hanKqPaHieuLuc` của các cột PA) + em. Không truyền thì như cũ (người giữ hôm nay).
   */
  pa?: DongPaKy;
  studentId?: number | null;
};

/** `nguoiDay` của một dòng PA đã đọc đủ cột: bộ sau Final (`mt:`) → người dạy của PA đang chạy; PA khác → undefined (không theo người dạy). */
export const nguoiDayPa = (iv: { nhom_bo_tro?: string | null; performer_user_id?: number | null; status?: string }): number | null | undefined =>
  !iv.nhom_bo_tro?.startsWith('mt:') ? undefined : iv.status && iv.status !== 'planned' && iv.status !== 'started' ? null : iv.performer_user_id ?? null;

/** Câu con: Người dạy của nhóm `cot` (cùng luật `nguoiDayNhom`) — cho câu đã đọc nhóm `mt:` (Mini Test), khỏi thêm câu. */
export const NGUOI_DAY_NHOM = (cot: string) => `(SELECT iv.performer_user_id FROM case_interventions iv WHERE iv.nhom_bo_tro = ${cot} AND iv.kind = 'bo_tro_mien_phi'
  AND iv.status IN ('planned', 'started') AND iv.performer_user_id IS NOT NULL ORDER BY iv.id LIMIT 1)`;

/** Đợt 11 · Việc 7 (N331): PA GIỮ Mini Test của nhóm `cot` = PA đang chạy của `NGUOI_DAY_NHOM` (chưa ai có người dạy → id nhỏ nhất). Kết quả cuối của PA này kèm
 *  Mini Test; PA khác trong bộ ghi kết quả của riêng mình. Một luật cho Công việc, hồ sơ, form và nơi ghi. */
export const PA_GIU_MINI_TEST = (cot: string) => `(SELECT iv.id FROM case_interventions iv WHERE iv.nhom_bo_tro = ${cot} AND iv.kind = 'bo_tro_mien_phi'
  AND iv.status IN ('planned', 'started') ORDER BY iv.performer_user_id IS NULL, iv.id LIMIT 1)`;

/** Bộ `cot` còn PA đang chạy KHÁC PA `id`: kết thúc sớm PA `id` thì Mini Test chuyển sang PA đó, chỉ PA cuối của bộ mới bỏ được bài. */
export const BO_CON_PA_CHAY = (cot: string, id: string) => `EXISTS (SELECT 1 FROM case_interventions iv WHERE iv.nhom_bo_tro = ${cot} AND iv.id != ${id}
  AND iv.kind = 'bo_tro_mien_phi' AND iv.status IN ('planned', 'started'))`;

/** Case mở form Mini Test của nhóm `cot`: Case của PA giữ Mini Test; bộ không còn PA chạy → id Case nhỏ nhất. */
export const CASE_GIU_MINI_TEST = (cot: string) => `COALESCE((SELECT ivg.case_id FROM case_interventions ivg WHERE ivg.id = ${PA_GIU_MINI_TEST(cot)}),
  (SELECT MIN(ivg.case_id) FROM case_interventions ivg WHERE ivg.nhom_bo_tro = ${cot}))`;

/**
 * GV-CU-BO-TRO (chủ SP 13/11, A): PA Bổ trợ miễn phí sau Final — Người dạy (GV cũ) giữ việc; GVCN lớp mới theo dõi, làm thay. Người giữ MINI TEST của mỗi nhóm `mt:`
 * = tài khoản trên PA ĐANG CHẠY đầu tiên (id nhỏ) của nhóm — MỘT bài, một người; PA đã khép / huỷ thì hết (về GVCN). Kết quả PA: người dạy của chính PA đó (Việc 7). Một câu mỗi lô nhóm (`idx_ci_nhom_bo_tro`); không có nhóm `mt:` thì không câu nào.
 */
export function nguoiDayNhom(nhom: readonly (string | null | undefined)[]): Map<string, number> {
  const ds = [...new Set(nhom.filter((x): x is string => !!x?.startsWith('mt:')))];
  const out = new Map<string, number>();
  theoLoJson(ds, (json) => {
    for (const r of db().prepare(`SELECT nhom_bo_tro, performer_user_id FROM case_interventions WHERE nhom_bo_tro IN (${DS_JSON}) AND kind = 'bo_tro_mien_phi'
        AND status IN ('planned', 'started') AND performer_user_id IS NOT NULL ORDER BY id`).all(json) as any[]) if (!out.has(r.nhom_bo_tro)) out.set(r.nhom_bo_tro, r.performer_user_id);
  });
  return out;
}

/**
 * PR-PA (§8): NGƯỜI GIỮ việc "Kết quả" của mỗi PA — một luật cho Công việc, chỉ số `pa-can-cap-nhat` và quyền ghi.
 * PA Bổ trợ miễn phí (`mt:{lượt}`) có Người dạy là tài khoản → Người dạy của CHÍNH PA đó (GV-CU-BO-TRO; Đợt 11 · Việc 7).
 * Case `tong_hop` / PA miễn phí `mt:{lượt}` không Người dạy → GVCN lớp hiện tại; còn lại (cả Bổ trợ giữa khoá nhiều môn `gk:{lượt}` — Việc 7) → CHỦ CASE
 * (N219 A2, khuôn 1.1 — trước: GVBM đúng môn ở lớp hiện tại, em chuyển lớp thì kỳ chưa tới hạn sang GV lớp mới); Case chưa có chủ → GVBM đúng môn ở lớp hiện tại
 * (phân công đang hiệu lực, `writing1/2` → `writing` khi lớp không phân công riêng W1/W2). Kỳ đã quá hạn ở nguyên người giữ nó NGÀY HẠN (N556, `giuLucHan`). Theo lô: tối đa hai câu mỗi lô lớp.
 */
export function nguoiGiuKetQua(rows: readonly DongGiuKetQua[], ngay: string,
  /** N85: id PA mà người giữ là người LÚC HẠN (khác lớp / phân công hôm nay) — "Của tôi" của GV hôm nay không hiện dòng đó. */ lucHan?: Set<number>): Map<number, number | null> {
  /* N219 A3: Mini Test (`laMiniTest`) có chủ Case → chủ Case giữ (không GVCN lớp mới); chưa có chủ → GVCN lớp hiện tại như cũ. */
  /* rà A2 (1): chủ nghỉ / mất mọi vai → như Case chưa có chủ (GVBM lớp hiện tại — luật cũ; Case vào việc chọn người `no_owner`). */
  const nghi = rows.some((r) => r.ownerUserId != null && r.chuNghi === undefined) ? chuNghi() : new Set<number>();
  const chuCua = (r: DongGiuKetQua) => (r.ownerUserId != null && !(r.chuNghi ?? nghi.has(r.ownerUserId)) ? r.ownerUserId : null);
  const chung = (r: DongGiuKetQua) => r.topic === 'tong_hop' || (!!r.nhomBoTro && nhomBoSauFinal(r.nhomBoTro) && !(r.laMiniTest && chuCua(r) != null));
  const lop = (ds: readonly DongGiuKetQua[]) => [...new Set(ds.map((r) => r.classId).filter((x): x is number => x != null))];
  const gvbm = phanCongDangHieuLuc(lop(rows.filter((r) => !chung(r) && chuCua(r) == null)), ngay);   // N219 A2: chỉ dòng chưa có chủ
  const gvcn = new Map<number, number>();
  const day = nguoiDayNhom(rows.filter((r) => r.laMiniTest && r.nguoiDay === undefined).map((r) => r.nhomBoTro));
  const dayPa = new Map<number, number>();
  theoLoJson(rows.filter((r) => !r.laMiniTest && r.nguoiDay === undefined && r.nhomBoTro?.startsWith('mt:')).map((r) => r.id), (json) => {
    for (const r of db().prepare(`SELECT id, performer_user_id AS u FROM case_interventions WHERE id IN (${DS_JSON}) AND status IN ('planned', 'started') AND performer_user_id IS NOT NULL`)
      .all(json) as any[]) dayPa.set(r.id, r.u);
  });
  const da = phanCongDaNap(), lopChung = new Set(lop(rows.filter(chung)));
  if (da) {
    for (const r of da) if (r.isCore && activeAt(r, ngay) && lopChung.has(r.classId) && !gvcn.has(r.classId)) gvcn.set(r.classId, r.userId);
  } else theoLoJson([...lopChung], (json) => {
    for (const r of db()
      .prepare(`SELECT class_id, user_id FROM teacher_assignments WHERE class_id IN (${DS_JSON}) AND is_core = 1 AND status = 'active'
                   AND effective_from <= ? AND (effective_to IS NULL OR effective_to >= ?) ORDER BY id`)
      .all(json, ngay, ngay) as any[]) if (!gvcn.has(r.class_id)) gvcn.set(r.class_id, r.user_id);
  });
  const mon = (r: DongGiuKetQua) => gvbm.get(`${r.classId}|${r.topic}`)?.userId
    ?? (r.topic === 'writing1' || r.topic === 'writing2' ? gvbm.get(`${r.classId}|writing`)?.userId : undefined);
  const nguoiDayCua = (r: DongGiuKetQua) => (r.nguoiDay !== undefined ? r.nguoiDay ?? undefined : !r.laMiniTest ? dayPa.get(r.id) : r.nhomBoTro ? day.get(r.nhomBoTro) : undefined);
  const luc = giuLucHan(rows.filter((r) => nguoiDayCua(r) === undefined), ngay, chung, (r) => chuCua(r) != null);
  /* N140 (chủ SP 06/12): PA của Case đang GIỮ ở GV cũ (`henChuyenCase`) → GV cũ giữ việc tới hết kỳ cuối, không về GV lớp hôm nay (0 câu khi đã nhớ trong request). */
  const giuPa = caseDangGiu().theoPa;
  /* chủ đã đổi tay (khác người giữ) → không còn giữ (dòng giữ dọn ở lần thả kế — `banGiaoCaseCho`) */
  const giu = (r: DongGiuKetQua) => { const u = r.laMiniTest ? undefined : giuPa.get(r.id); /* N219 A3: id Mini Test không phải id PA */ return u !== undefined && (r.ownerUserId == null || r.ownerUserId === u) ? u : undefined; };
  for (const r of rows) if (nguoiDayCua(r) === undefined && (luc.has(r.id) || giu(r) !== undefined)) lucHan?.add(r.id);
  return new Map(rows.map((r) => [r.id, (nguoiDayCua(r) ?? giu(r) ?? luc.get(r.id)
    ?? (r.classId == null ? undefined : chung(r) ? gvcn.get(r.classId) : chuCua(r) ?? mon(r))) ?? chuCua(r) ?? null]));
}

/**
 * N83 (chủ SP 30/11 + 02/12 "hạn đã quá từ lâu, nhưng giờ lại tính cho GV mới"): kỳ Kết quả PA có hạn TRƯỚC hôm nay thuộc người giữ LÚC HẠN. Em chuyển lớp /
 * lớp đổi GV SAU hạn → GV cũ vẫn giữ, GV mới không nhận, không quá hạn.
 * N556 (chủ SP 30/12 "Người đang giữ"): người lúc hạn = người luật trên chỉ ra vào CHÍNH ngày hạn, việc không nhảy sang GV dạy môn khi vừa đỏ:
 *  · Case có chủ (`coChu`) → chủ Case ngày hạn: chưa đổi chủ sau hạn → không ghi đè (chủ nay); có mốc chuyển (`chuyen_lop:moc`) sau hạn → người cũ của lần đó;
 *  · Case chưa có chủ → GVBM đúng môn, Case / nhóm chung → GVCN: của lớp em học ngày hạn, phân công hiệu lực ngày đó (cả dòng đã kết thúc).
 * Người lúc hạn đã nghỉ (không còn vai) hoặc lớp lúc hạn không ai → không ghi đè (người giữ hôm nay như cũ — N69). Tối đa hai câu mỗi lô, chỉ khi có kỳ quá hạn.
 */
function giuLucHan(rows: readonly DongGiuKetQua[], ngay: string, chung: (r: DongGiuKetQua) => boolean, coChu: (r: DongGiuKetQua) => boolean): Map<number, number> {
  const theoLop: { k: number; sid: number; han: string; mon: string | null }[] = [], theoChu: [number, string | null, string][] = [];
  for (const r of rows) {
    const han = r.pa && r.studentId != null ? hanKqPaHieuLuc(r.pa, ngay)?.slice(0, 10) : null;
    if (!han || han >= ngay) continue;
    if (!chung(r) && coChu(r)) theoChu.push([r.id, r.laMiniTest ? r.nhomBoTro : null, han]);
    else theoLop.push({ k: r.id, sid: r.studentId!, han, mon: chung(r) ? null : r.topic });
  }
  const out = nguoiLucHan(theoLop, ngay);
  const o = (i: number) => `json_extract(j.value, '$[${i}]')`;
  for (let i = 0; i < theoChu.length; i += LO_JSON) {
    for (const d of db().prepare(`SELECT ${o(0)} AS id, h.nguoi_cu AS u, ${HOAT_DONG_O('h.nguoi_cu', 's.branch_id')} AS con_lam FROM json_each(?) j
        JOIN sos_cases sc ON sc.id = CASE WHEN ${o(1)} IS NULL THEN (SELECT iv0.case_id FROM case_interventions iv0 WHERE iv0.id = ${o(0)}) ELSE ${CASE_GIU_MINI_TEST(o(1))} END
        JOIN viec_han_lan h ON h.id = (SELECT h1.id FROM viec_han_lan h1 WHERE h1.loai = 'chuyen_lop:moc' AND h1.viec_id = sc.id AND h1.ngay > ${o(2)} ORDER BY h1.ngay, h1.id LIMIT 1)
        LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id JOIN students s ON s.id = COALESCE(sc.student_id, a.student_id)
       WHERE h.nguoi_cu IS NOT NULL`).all(JSON.stringify(theoChu.slice(i, i + LO_JSON))) as any[]) if (d.con_lam) out.set(d.id, d.u);
  }
  return out;
}
