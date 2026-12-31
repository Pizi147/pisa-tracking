/**
 * S EXPERT (SV-S-EXPERT, V5 `10` mục 2 · `08` mục 5) — lượt Speaking với chuyên gia bổ sung riêng từng HV. KHÔNG phải lượt MT: bảng riêng `s_expert`,
 * không thay S MT, không vào luồng S chấm chéo; điểm chỉ lưu (band + nhận xét), KHÔNG vào Overall / SOS / Case / KPI / Phân tích / nợ chấm / đếm việc
 * (XM-1 đóng — chủ SP 22/10, `10` mục 7.1; QL nhập hộ không cần lý do). Hiện ở Lịch Test tuần (`lichTest().sEx`) + Kế hoạch Test (`hang[].sEx`),
 * đánh dấu `loai: 's-ex'`, và cạnh điểm S ở Hành trình (`hanhTrinh.ts`).
 *
 * QUYỀN (máy chủ, mỗi lần ghi): thêm / đổi ngày / xoá / khôi phục = `plan.week` của HV (QL, Admin, QT — như "chỉ QL thêm MT tay"); chấm (điểm,
 * nhận xét) = như ô S MT ở lớp đang học của em (`scoreEditPath`: GV S phân công, QL / Admin nhập hộ) hoặc GV Speaking cùng chi nhánh ghi danh ACTIVE
 * (N7: phân công hoặc hồ sơ `user_skills`). Kiểm quyền trước khi báo 404 (không lộ lượt / HV ngoài quyền). Lịch sử: `audit_logs` s_expert.*.
 * SV-LOP (nợ rà #526): xoá MỀM (`xoa_luc`) + khôi phục — luật không khoá cứng; dòng đã xoá không hiện, không sửa được tới khi khôi phục.
 */
import { db, theoLo, tx } from '../db.ts';
import { kiemBand, NHAN_XET_TOI_DA, PERMISSIONS, tuanLich } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { badRequest, chuTuDo, forbidden, isIsoDate, notFound, nowIso, toInt } from '../util.ts';
import { can, coTheXemLuotCham, grantGvNhapDiem, isCoreTeacherOf, laGvSpeaking, qlDiem, scoreEditPath, type Principal } from '../permissions.ts';
import { dangMoSuaLichTest, requireSuaLichTest } from '../platform/moSuaLichTest.ts';
import { writeAudit } from '../platform/audit.ts';
import { kiemChuTrung } from '../fasttrack/attempts.ts';
import { chanCuoiTuan } from '../fasttrack/skillSchedule.ts';
import { mondayOf } from '../platform/week.ts';
import { HV_DANG_HOC_SQL } from '../students/tamDung.ts';
import { nho } from '../platform/nguCanhRequest.ts';

export type DongSEx = {
  id: number; loai: 's-ex'; studentId: number; ten: string; ma: string; classId: number | null; classCode: string | null;
  tuan: string; tuanMa: string; ngay: string | null; diem: number | null; nhanXet: string | null;
  nguoiCham: string | null; chamLuc: string | null; themBoi: string | null; themLuc: string;
  /** Đổi ngày / xoá (QL / Admin) · nhập điểm + nhận xét. */
  sua: boolean; cham: boolean;
};

/** P6 N15: S Ex chung khoá đổi lịch T6 → CN với MT. */
const SEX = { kind: 's_expert' };
const QL_MSG = 'Chỉ Head / Admin thêm, dời, xoá hoặc khôi phục lượt S Expert.';
const CHAM_MSG = 'Chỉ GV Speaking cùng chi nhánh hoặc Head / Admin chấm được S Expert của học viên này.';
const laQl = (p: Principal, studentId: number) => can(p, PERMISSIONS.PLAN_WEEK, { studentId });
/** Có `plan.week` ở phạm vi nào đó — kiểm TRƯỚC khi tra dòng, để vai khác nhận 403 chứ không 404. */
const coQuyenQl = (p: Principal) => p.grants.some((g) => g.permissions.has(PERMISSIONS.PLAN_WEEK)) || coQuyenSuaLich(p);
/** Mở sửa lịch Test (chủ SP 06/11): công tắc BẬT → GVCN lớp mình thêm / dời / xoá / khôi phục lượt S Ex (CHỈ lịch — chấm điểm vẫn `chamDuoc`). */
const coQuyenSuaLich = (p: Principal) => dangMoSuaLichTest() && p.assignments.some((a) => a.isCore);
/** Cùng `laQl` nhưng cộng GVCN của lớp `lopId` khi công tắc BẬT (không câu SQL thêm — lớp đã có trong dòng). */
const laSuaLich = (p: Principal, studentId: number, lopId: number | null | undefined) =>
  laQl(p, studentId) || (!!lopId && dangMoSuaLichTest() && isCoreTeacherOf(p, lopId));

/* Nhớ trong request: `dong()` gọi `chamDuoc` cho từng lượt của Kế hoạch Test / Lịch Test — không một câu SQL mỗi lượt (Turso). */
const lopDangHoc = (studentId: number) => nho('sex-lop:' + studentId, () => db().prepare(
  `SELECT c.id, c.branch_id FROM enrollments e JOIN classes c ON c.id = e.class_id JOIN students s ON s.id = e.student_id
    WHERE e.student_id = ? AND e.status = 'active' AND ${HV_DANG_HOC_SQL('s')}`,
).all(studentId) as { id: number; branch_id: number | null }[]);

/** Như ô S MT ở một lớp đang học của em (GV S phân công · QL / Admin nhập hộ) hoặc GV Speaking cùng chi nhánh ghi danh active (N7). */
export function chamDuoc(p: Principal, studentId: number): boolean {
  if (qlDiem(p, { studentId })) return true;   // QL / Admin nhập hộ (BPXL-1: BPXL chỉ xếp lịch S Ex, không chấm) cả khi em đã rời lớp (không kẹt lượt cũ)
  const gvS = laGvSpeaking(p) ? grantGvNhapDiem(p) : [];
  return lopDangHoc(studentId).some((l) => scoreEditPath(p, l.id, 'speaking') !== null
    || gvS.some((g) => g.branchId === null || g.branchId === l.branch_id));
}

/** Lớp đang học (một lớp, id nhỏ nhất) của em — để Lịch Test lọc theo phạm vi / lớp và hiện mã lớp. */
const COT = `x.*, s.full_name AS ten, s.student_code AS ma, c.id AS lop_id, c.code AS lop_code, c.branch_id AS lop_cn,
  uc.full_name AS cham_ten, ut.full_name AS them_ten
  FROM s_expert x JOIN students s ON s.id = x.student_id AND x.xoa_luc IS NULL
  LEFT JOIN classes c ON c.id = (SELECT e.class_id FROM enrollments e WHERE e.student_id = x.student_id AND e.status = 'active' ORDER BY e.id DESC LIMIT 1)
  LEFT JOIN users uc ON uc.id = x.cham_boi LEFT JOIN users ut ON ut.id = x.them_boi`;

function dong(p: Principal, r: any, today: string): DongSEx & { branchId: number | null } {
  return {
    id: r.id, loai: 's-ex', studentId: r.student_id, ten: r.ten, ma: r.ma, classId: r.lop_id ?? null, classCode: r.lop_code ?? null, branchId: r.lop_cn ?? null,
    tuan: r.tuan, tuanMa: tuanLich(r.tuan, today), ngay: r.ngay ?? null, diem: r.diem ?? null, nhanXet: r.nhan_xet ?? null,
    nguoiCham: r.cham_ten ?? null, chamLuc: r.cham_luc ?? null, themBoi: r.them_ten ?? null, themLuc: r.them_luc,
    sua: laSuaLich(p, r.student_id, r.lop_id), cham: chamDuoc(p, r.student_id),
  };
}

/** Kế hoạch Test: lượt S Ex của các em (mới trước) — lưới đã lọc quyền theo lớp. */
export function sExCuaHv(p: Principal, studentIds: readonly number[], today: string = demoToday()): Map<number, DongSEx[]> {
  const m = new Map<number, DongSEx[]>();
  theoLo([...studentIds], (lo, ph) => {
    for (const r of db().prepare(`SELECT ${COT} WHERE x.student_id IN (${ph}) ORDER BY x.tuan DESC, x.id DESC`).all(...lo) as any[]) {
      const { branchId: _b, ...d } = dong(p, r, today);
      (m.get(d.studentId) ?? m.set(d.studentId, []).get(d.studentId)!).push(d);
    }
  });
  return m;
}

/** Lịch Test tuần: lượt S Ex của tuần, em đang học, cùng bộ lọc lớp / chi nhánh với hàng lớp; người xem thấy lớp (đường chấm) hoặc chấm được em. */
export function sExTuan(p: Principal, weekStart: string, o: { branchId?: number | null; giuLop: (classId: number) => boolean }, today: string): DongSEx[] {
  return (db().prepare(`SELECT ${COT} WHERE x.tuan = ? AND ${HV_DANG_HOC_SQL('s')} ORDER BY c.code, s.full_name, x.id`).all(weekStart) as any[])
    .map((r) => dong(p, r, today))
    .filter((d) => d.classId && (!o.branchId || d.branchId === o.branchId) && o.giuLop(d.classId)
      && (d.cham || coTheXemLuotCham(p, { classId: d.classId })))
    .map(({ branchId: _b, ...d }) => d);
}

// ------------------------------------------------------------------ ghi

type Than = { tuan: string; ngay: string | null; diem: number | null; nhanXet: string | null };
/** `tuDoi`: điểm nhập trước tuần của lượt → máy dời lượt về tuần này (B1-05, như Mock / MT0 — `doiVeTuanNayNeuChua`). Không lưu vào bảng. */
type ThanDoc = Than & { tuDoi: boolean };

function docLich(body: Record<string, unknown>): Pick<Than, 'tuan' | 'ngay'> {
  if (body.ngay != null) {
    if (!isIsoDate(body.ngay)) throw badRequest('Ngày không hợp lệ.');
    return { tuan: mondayOf(body.ngay), ngay: body.ngay };
  }
  if (!isIsoDate(body.tuan)) throw badRequest('Thiếu ngày / tuần của lượt S Expert.');
  return { tuan: mondayOf(body.tuan), ngay: null };
}

/** Thân yêu cầu gộp lên bản cũ: khoá có mặt mới đổi. Band 0..9 bậc 0.5 — không suy luật điểm nào khác (XM-1 đóng: không tính). */
function docThan(body: Record<string, unknown>, cu: Than | null, today: string): ThanDoc {
  const guiLich = 'ngay' in body || 'tuan' in body;
  const lich = cu && !guiLich ? { tuan: cu.tuan, ngay: cu.ngay } : docLich(body);
  let diem = cu?.diem ?? null;
  if ('diem' in body) {
    if (body.diem !== null && kiemBand(body.diem)) throw badRequest(kiemBand(body.diem)!);
    diem = body.diem as number | null;
  }
  const nhanXet = 'nhanXet' in body ? chuTuDo(body.nhanXet, 'Nhận xét', NHAN_XET_TOI_DA) : cu?.nhanXet ?? null;
  /*
   * DUONG-LUI-2 (B1-05): điểm trước tuần → tự dời lượt về tuần này (chỉ tuần), nhật ký ghi `tuDoi`; trước 14/11 là chặn 400. Rà PTA ⑦: CHỈ khi không gửi
   * ngày / tuần mới (gửi lại đúng lịch đang có cũng tính là không đổi) — người chủ động chọn ngày tương lai kèm điểm thì giữ ý họ: 400 nói đường làm.
   */
  if (diem !== null && lich.tuan > mondayOf(today)) {
    const giuLich = !guiLich || (!!cu && lich.tuan === cu.tuan && (lich.ngay ?? lich.tuan) === (cu.ngay ?? cu.tuan));
    if (!giuLich) throw badRequest('Chưa tới tuần của lượt S Expert — chọn ngày từ tuần này trở về trước, hoặc lưu điểm giữ nguyên ngày để hệ thống dời về tuần này.');
    return { tuan: mondayOf(today), ngay: null, diem, nhanXet, tuDoi: true };
  }
  return { ...lich, diem, nhanXet, tuDoi: false };
}

const anh = (id: number, t: Than | ThanDoc) => {
  const { tuDoi, ...x } = t as ThanDoc;
  return { id, ...x, ...(tuDoi ? { tuDoi: 'diem' } : {}) };
};
const nhan = (studentId: number, tuan: string, today: string) => {
  const s = db().prepare('SELECT student_code AS ma FROM students WHERE id = ?').get(studentId) as { ma: string };
  return `${s.ma} · ${tuanLich(tuan, today)} · S Expert`;
};

/** POST /s-expert { studentId, ngay | tuan, diem?, nhanXet? } — chỉ QL / Admin (máy chủ kiểm, vai khác 403). */
export function themSEx(p: Principal, body: Record<string, unknown>) {
  const today = demoToday();
  if (!coQuyenQl(p)) throw forbidden(QL_MSG);
  const studentId = toInt(body.studentId);
  if (!studentId) throw badRequest('Thiếu học viên.');
  if (!db().prepare('SELECT 1 AS c FROM students WHERE id = ?').get(studentId)) throw notFound('Không tìm thấy học viên.');
  requireSuaLichTest(p, { studentId }, QL_MSG);
  if (!lopDangHoc(studentId).length) throw badRequest('Học viên không có lớp đang học (hoặc đang tạm dừng) — xếp HV vào lớp / cho HV học lại trước khi thêm lượt S Expert.');
  const t = docThan(body, null, today);
  /* BPXL-1 (N57): tạo lượt kèm điểm / nhận xét = chấm → người chấm được (`chamDuoc`); BPXL chỉ tạo lượt trống. */
  if ((t.diem !== null || t.nhanXet) && !chamDuoc(p, studentId)) throw forbidden(CHAM_MSG);
  chanCuoiTuan(p, { ...SEX, student_id: studentId }, [t.tuan]);
  const luc = nowIso();
  const chamBoi = t.diem !== null || t.nhanXet ? p.userId : null;
  return tx(() => {
    const id = Number(db().prepare(
      'INSERT INTO s_expert (student_id, tuan, ngay, diem, nhan_xet, cham_boi, cham_luc, them_boi, them_luc) VALUES (?,?,?,?,?,?,?,?,?)',
    ).run(studentId, t.tuan, t.ngay, t.diem, t.nhanXet, chamBoi, chamBoi ? luc : null, p.userId, luc).lastInsertRowid);
    writeAudit({ actorUserId: p.userId, action: 's_expert.them', entityType: 'student', entityId: studentId, entityLabel: nhan(studentId, t.tuan, today), before: null, after: anh(id, t) });
    return { id, themBoi: p.fullName, themLuc: luc, ...(t.tuDoi ? { tuan: t.tuan } : {}) };
  });
}

/** Đọc lượt (gọi TRONG `tx`). `daXoa`: true = chỉ dòng đã xoá mềm (khôi phục), false = chỉ dòng còn. */
function docLuot(id: number, daXoa = false) {
  const r = db().prepare(`SELECT id, student_id, tuan, ngay, diem, nhan_xet, cham_boi, cham_luc FROM s_expert WHERE id = ? AND xoa_luc IS ${daXoa ? 'NOT ' : ''}NULL`).get(id) as any;
  if (!r) throw notFound('Không tìm thấy lượt S Expert.');
  return { studentId: r.student_id as number, cham: { ai: r.cham_boi as number | null, luc: r.cham_luc as string | null }, t: { tuan: r.tuan, ngay: r.ngay ?? null, diem: r.diem ?? null, nhanXet: r.nhan_xet ?? null } as Than };
}

/** Ghi đúng một dòng — không đổi được dòng nào (vừa bị xoá / khôi phục song song) thì 404, `tx` cuộn lại, không ghi nhật ký. */
function motDong(r: { changes: number | bigint }) {
  if (Number(r.changes) === 0) throw notFound('Không tìm thấy lượt S Expert.');
}

/**
 * PUT /s-expert/:id { ngay | tuan?, diem?, nhanXet? } — khoá có mặt mới đổi. Đổi ngày → QL / Admin; điểm / nhận xét → GV Speaking cùng chi nhánh
 * hoặc QL / Admin (ghi người chấm). Lưu y nguyên = không ghi. `diemLucMo`, `nhanXetLucMo` = bản lúc mở (`kiemChuTrung`).
 */
export function suaSEx(p: Principal, id: number, body: Record<string, unknown>) {
  const today = demoToday();
  if (!coQuyenQl(p) && !grantGvNhapDiem(p).length) throw forbidden(CHAM_MSG);
  return tx(() => {
    const { studentId, t: cu, cham } = docLuot(id);
    /* Kiểm quyền theo HV TRƯỚC mọi phản hồi khác ("lưu y nguyên", 400) — người ngoài phạm vi chỉ nhận 403. */
    if (!laQl(p, studentId) && !coQuyenSuaLich(p) && !chamDuoc(p, studentId)) throw forbidden(CHAM_MSG);
    const t = docThan(body, cu, today);
    const doiLich = t.tuan !== cu.tuan || t.ngay !== cu.ngay;
    const doiDiem = t.diem !== cu.diem || t.nhanXet !== cu.nhanXet;
    if (!doiLich && !doiDiem) return { id, doi: false };
    /* B1-05: lịch đổi CHỈ vì máy tự dời theo điểm → như Mock: không cần quyền sửa lịch; khoá cuối tuần N15 vẫn áp (rà PTA ⑦). */
    if (doiLich && !t.tuDoi) requireSuaLichTest(p, { studentId }, QL_MSG);
    if (doiLich) chanCuoiTuan(p, { ...SEX, student_id: studentId }, [cu.tuan, t.tuan]);
    if (doiDiem && !chamDuoc(p, studentId)) throw forbidden(CHAM_MSG);
    /* Đợt 71e (K8-L05): chỉ so ô có gửi. `cham` = người chấm cuối của cả lượt (bảng chỉ giữ một người cho band và nhận xét). */
    const band = (v: unknown) => (typeof v === 'number' ? String(v) : v as string | null);
    if ('diem' in body) {
      if (typeof body.diemLucMo === 'string') throw badRequest('Bản lúc mở không hợp lệ.');
      kiemChuTrung(p, { truong: 'diem', cu: band(body.diemLucMo), nay: band(cu.diem), moi: band(t.diem), cuoi: () => cham }, today);
    }
    if ('nhanXet' in body) kiemChuTrung(p, { truong: 'nhanXet', cu: body.nhanXetLucMo, nay: cu.nhanXet, moi: t.nhanXet, cuoi: () => cham }, today);
    const luc = nowIso();
    motDong(db().prepare(`UPDATE s_expert SET tuan = ?, ngay = ?, diem = ?, nhan_xet = ?, sua_boi = ?, sua_luc = ?
      ${doiDiem ? ', cham_boi = ?, cham_luc = ?' : ''} WHERE id = ? AND xoa_luc IS NULL`)
      .run(t.tuan, t.ngay, t.diem, t.nhanXet, p.userId, luc, ...(doiDiem ? [p.userId, luc] : []), id));
    writeAudit({
      actorUserId: p.userId, action: doiLich ? 's_expert.sua' : 's_expert.cham', entityType: 'student', entityId: studentId,
      entityLabel: nhan(studentId, t.tuan, today), before: anh(id, cu), after: anh(id, t),
    });
    return { id, doi: true, suaBoi: p.fullName, suaLuc: luc, ...(t.tuDoi ? { tuan: t.tuan } : {}) };
  });
}

/** DELETE /s-expert/:id — chỉ QL / Admin; xoá MỀM (`xoa_luc`), khôi phục được; nhật ký giữ bản trước khi xoá. */
export function xoaSEx(p: Principal, id: number) {
  return doiXoa(p, id, true);
}

/** POST /s-expert/:id/khoi-phuc — chỉ QL / Admin; lượt hiện lại y như trước khi xoá. */
export function khoiPhucSEx(p: Principal, id: number) {
  return doiXoa(p, id, false);
}

function doiXoa(p: Principal, id: number, xoa: boolean) {
  const today = demoToday();
  if (!coQuyenQl(p)) throw forbidden(QL_MSG);
  return tx(() => {
    const { studentId, t } = docLuot(id, !xoa);
    requireSuaLichTest(p, { studentId }, QL_MSG);
    /* BPXL-1 (N57, PTA rà #1923): lượt đã chấm (điểm / nhận xét) — xoá / khôi phục là đụng điểm → chỉ người chấm được; BPXL chỉ lượt trống. */
    if ((t.diem !== null || t.nhanXet) && !chamDuoc(p, studentId)) throw forbidden(CHAM_MSG);
    chanCuoiTuan(p, { ...SEX, student_id: studentId }, [t.tuan]);
    motDong(db().prepare(`UPDATE s_expert SET xoa_luc = ?, xoa_boi = ? WHERE id = ? AND xoa_luc IS ${xoa ? '' : 'NOT '}NULL`)
      .run(xoa ? nowIso() : null, xoa ? p.userId : null, id));
    writeAudit({
      actorUserId: p.userId, action: xoa ? 's_expert.xoa' : 's_expert.khoi_phuc', entityType: 'student', entityId: studentId,
      entityLabel: nhan(studentId, t.tuan, today), before: xoa ? anh(id, t) : null, after: xoa ? null : anh(id, t),
    });
    return xoa ? { id, xoa: true } : { id, khoiPhuc: true };
  });
}
