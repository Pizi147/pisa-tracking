/**
 * ⋮ SỬA THÔNG TIN LỚP (PR-Qa, đặc tả §3.7; PR-LOP YC-2) — phần SỐ của tên lớp, lộ trình (chỉ FT), ghi chú; chương trình và lộ trình
 * CHỈ khi lớp chưa có học viên và chưa có bài Test (Q6, K2-18 — khoá, không "đổi kèm cảnh báo"). Tên lớp máy ghép lại theo mẫu
 * `{CN} {ký hiệu} {số}` mỗi khi số/chương trình/lộ trình đổi. Quyền `duocSuaThongTinLop`: `class.edit`, hoặc Admin chi nhánh lớp (N496 ⑪; N499 ①: cả ghi chú).
 */
import { db, tx } from '../db.ts';
import {
  CHO_TAO_PRE_FOU, PERMISSIONS, PROGRAMME_TEMPLATES, SO_TEST_GOC, chuanHoaMaLop, ghepMaLop, docBaiTest, dsBai, ghiBaiTest, khoaBai, khoaMaLopSql, khongCoTest, kiemSoLop, laMonRieng, moRongPhanCong, programmeOf, tachSoLop, tenMonNgan, type SlotPhanCong,
} from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { badRequest, canXacNhan, notFound, loi } from '../util.ts';
import { duocDoiChuongTrinhLop, duocSuaThongTinLop, require_, type Principal } from '../permissions.ts';
import { writeAudit } from '../platform/audit.ts';
import { boOKhongDoi } from '../platform/oVuaDoi.ts';
import { ghiPhanCong } from './classes.ts';
import { traVeGiu } from '../cases/hanChuyenLop.ts';
import { mocChupVaoLop, programmeByCode } from '../normal/regular.ts';
import { activeRouteCodes } from '../platform/sysconfig.ts';

/** Đợt 50b-2: đổi sang / khỏi chương trình có bài tự đặt — bài cũ không có ở chương trình mới giữ dòng `bo: 1`: lượt đã có đọc đúng tên, còn cột ở Kế hoạch Test. */
function giuTenBaiCu(c: any, moi: Record<string, any>): string | null {
  const cu = docBaiTest(c.bai_test), sau = docBaiTest(moi.bai_test);
  if (!cu.bai.length && !sau.bai.length && !cu.lap) return moi.bai_test;
  const khoa = (b: { k: string; so?: number }) => khoaBai(b.k, b.so);
  const luot = new Set((db().prepare(`SELECT DISTINCT kind, attempt_no AS no FROM assessment_attempts WHERE class_id = ? AND kind IN ('progress', 'final', 'checkpoint')`).all(c.id) as any[]).map((r) => khoaBai(r.kind, r.no)));
  const co = new Set((moi.moc_lap == null ? dsBai(sau, moi.tuan_giua_khoa, moi.tuan_cuoi_khoa) : []).map(khoa)), giu = [];
  for (const b of [...(c.moc_lap == null ? dsBai(cu, c.tuan_giua_khoa, c.tuan_cuoi_khoa) : []), ...cu.bai]) if (luot.has(khoa(b)) && !co.has(khoa(b))) { co.add(khoa(b)); giu.push({ ...b, bo: 1 as const }); }
  return ghiBaiTest([...sau.bai, ...giu], sau.lap ?? (moi.moc_lap || ![...luot].some((k) => k.startsWith('checkpoint:') && Number(k.slice(11)) <= SO_TEST_GOC) ? null : cu.lap));
}

const nguoiSuaLop = (classId: number) => (db().prepare(`SELECT u.full_name AS ten FROM audit_logs a JOIN users u ON u.id = a.actor_user_id
  WHERE a.entity_type = 'class' AND a.action = 'class.info' AND a.entity_id = ? ORDER BY a.id DESC LIMIT 1`).get(classId) as any)?.ten;

/** Đợt 83c: GV từng môn mà lần đổi chương trình gần nhất của lớp, trong hôm nay, đã gỡ. Môn đã có người khác đứng, GV đã nghỉ thì bỏ. */
function gvVuaGo(classId: number, ngay: string, kyNang: readonly string[], dang: readonly SlotPhanCong[]): SlotPhanCong[] {
  const conn = db(), a = conn.prepare(`SELECT after_json AS j FROM audit_logs WHERE entity_type = 'class' AND action = 'class.assign' AND entity_id = ? ORDER BY id DESC LIMIT 1`).get(classId) as { j: string } | undefined;
  const sau = JSON.parse(a?.j ?? '{}') as { via?: string; truoc?: string[] };
  if (sau.via !== 'doi_ct') return [];
  const go = conn.prepare(`SELECT ta.user_id AS u, ta.skill FROM teacher_assignments ta JOIN users u ON u.id = ta.user_id AND u.status = 'active' AND u.deleted_at IS NULL
    WHERE ta.class_id = ? AND ta.status = 'ended' AND ta.effective_to = ? AND ta.is_core = 0 ORDER BY ta.id DESC`).all(classId, ngay) as { u: number; skill: string }[];
  return go.filter((x, i) => kyNang.includes(x.skill) && sau.truoc?.includes(`${x.skill}:${x.u}`) && !dang.some((d) => d.skill === x.skill) && go.findIndex((y) => y.skill === x.skill && y.u === x.u) === i)
    .map((x) => ({ userId: x.u, skill: x.skill, isCore: false }));
}

export function capNhatThongTinLop(
  p: Principal, classId: number,
  input: { so?: unknown; loTrinh?: unknown; note?: unknown; programmeCode?: unknown; /** ý 84: giá trị lúc mở form. */ cu?: unknown; /** Nút Hoàn tác: GV các môn mà lần đổi chương trình vừa rồi gỡ trở lại. */ hoanTac?: unknown },
) {
  const conn = db();
  const c = conn.prepare(
    `SELECT c.*, b.code AS branch_code FROM classes c JOIN branches b ON b.id = c.branch_id WHERE c.id = ?`,
  ).get(classId) as any;
  if (!c) throw notFound('Không tìm thấy lớp');
  if (!duocSuaThongTinLop(p, classId)) require_(p, PERMISSIONS.CLASS_EDIT, { classId }, 'Bạn không có quyền sửa thông tin lớp này.');
  const cn = String(c.branch_code);
  input = boOKhongDoi(input, { so: tachSoLop(c.code, cn), loTrinh: c.route, note: c.note, programmeCode: c.programme_code ?? programmeOf(c.kind) },
    { so: 'Số lớp', loTrinh: 'Lộ trình', note: 'Ghi chú', programmeCode: 'Chương trình' }, { ai: () => nguoiSuaLop(classId), chuan: (k, v) => (k === 'so' ? String(v ?? '').toUpperCase() : v) });

  /* Số lớp: chỉ phần số — ký hiệu/tiền tố do máy ghép (PR-Dọn Q22: bỏ khoá `code` kiểu cũ). */
  let soMoi: string | null = null;
  if (input.so !== undefined) {
    soMoi = String(input.so ?? '').trim().toUpperCase();
    const loi = kiemSoLop(soMoi);
    if (loi) throw badRequest(loi);
  }

  const cu = (c.programme_code ?? programmeOf(c.kind)) as string | null;
  let chuongTrinh = cu;
  if (input.programmeCode !== undefined) {
    const pc = programmeOf(String(input.programmeCode ?? ''));
    const prog = pc ? programmeByCode(pc) : null;   // OV-6b2: mã mới đọc bảng `programmes` (mã lạ không có trong bảng → không hợp lệ)
    if (!pc || !prog) throw badRequest('Chương trình không hợp lệ.');
    if (!prog.active && pc !== cu) throw loi(400, 'Chương trình {pc} đã ngừng dùng — chọn chương trình khác.', { pc });
    if (pc === 'PREFOU' && !CHO_TAO_PRE_FOU && pc !== cu) throw badRequest('Lớp Pre FOU chưa mở — sẽ mở cùng đợt cập nhật hệ môn học.');
    chuongTrinh = pc;
  }
  let route: string | null = chuongTrinh === 'FT' ? (c.route ?? 'LT1') : null;
  const loTrinh = input.loTrinh;
  if (loTrinh !== undefined) {
    if (chuongTrinh !== 'FT') throw badRequest('Chỉ lớp Fast Track có lộ trình.');
    route = String(loTrinh ?? '');
    if (!activeRouteCodes().includes(route)) throw badRequest('Chọn lộ trình LT1, LT2, LT3 hoặc RF.');
  }

  const doiCt = chuongTrinh !== cu;
  const doiLt = !doiCt && loTrinh !== undefined && route !== c.route;
  /* RA-2511 Q3 (N52): chương trình / lịch MT mặc định của lớp là học thuật (MT / Test) — CX (`class.edit` để sửa lớp) không đổi; số lớp, ghi chú vẫn sửa được. */
  if ((doiCt || doiLt) && !duocDoiChuongTrinhLop(p, classId)) throw loi(403, 'CX không đổi chương trình / lịch MT của lớp — nhờ Head.');
  /* Kỹ năng lớp đi theo CHƯƠNG TRÌNH (như lúc tạo lớp); phân công kỹ năng không còn thì kết thúc, không xoá (giữ lịch sử). */
  const kyNang = (doiCt && chuongTrinh ? [...(programmeByCode(chuongTrinh)?.skills
    ?? PROGRAMME_TEMPLATES[chuongTrinh as keyof typeof PROGRAMME_TEMPLATES]?.skills ?? [])] : []) as string[];
  const pcCu = doiCt ? (conn.prepare(`SELECT user_id, skill, is_core FROM teacher_assignments WHERE class_id = ? AND status = 'active'`).all(classId) as any[])
    .map((a) => ({ userId: a.user_id as number, skill: a.skill as string | null, isCore: a.is_core === 1 })) : [];
  const giu = doiCt && chuongTrinh ? moRongPhanCong(chuongTrinh, kyNang, [...pcCu.filter((a) => a.skill === null || kyNang.includes(a.skill)), ...(input.hoanTac === true ? gvVuaGo(classId, demoToday(), kyNang, pcCu) : [])]) : [];   // lớp 0 môn: GVCN nhận ô Tổng hợp
  if (doiCt || doiLt) {
    /* RKC-4b (PTA 07/11; trước Q6 K2-18 chặn): lớp đã có học viên / bài Test → HỎI nêu đúng hệ quả rồi đổi. Lộ trình của các em giữ nguyên, bài cũ giữ
       chương trình lúc làm, bài mới theo chương trình mới. Hoàn tác = đổi lại (web gửi lại chương trình / lộ trình cũ). */
    const n = (conn.prepare(`SELECT COUNT(DISTINCT student_id) n FROM enrollments WHERE class_id = ? AND status IN ('active', 'paused')`).get(classId) as any).n as number;
    const m = (conn.prepare('SELECT COUNT(*) n FROM assessment_attempts WHERE class_id = ?').get(classId) as any).n as number;
    if (n || m) {
      /* N605: môn cũ có GV mà môn mới trống (W của lớp thường sang W1, W2 của Fast Track) thì nói trước. */
      const trong = pcCu.some((a) => a.skill !== null && !kyNang.includes(a.skill)) ? kyNang.filter((k) => !giu.some((g) => g.skill === k)).map((k) => tenMonNgan(chuongTrinh, k)).join(', ') : '';
      if (doiCt && trong) canXacNhan('Lớp có {n} học viên, {m} bài Test — vẫn đổi chương trình? Lộ trình {n} HV giữ nguyên, bài cũ giữ chương trình cũ, bài mới theo chương trình mới. {mon} chưa có GV.', { n, m, mon: trong }, 'Đổi chương trình');
      else canXacNhan(doiCt
        ? 'Lớp có {n} học viên, {m} bài Test — vẫn đổi chương trình? Lộ trình {n} HV giữ nguyên, bài cũ giữ chương trình cũ, bài mới theo chương trình mới.'
        : 'Lớp có {n} học viên, {m} bài Test — vẫn đổi lộ trình? Lộ trình {n} HV giữ nguyên, bài cũ giữ lộ trình cũ, bài mới theo lộ trình mới.', { n, m }, doiCt ? 'Đổi chương trình' : 'Đổi lộ trình');
    }
  }

  const moi: Record<string, unknown> = {};
  if (input.note !== undefined) moi.note = String(input.note ?? '').trim() || null;
  if (doiCt) {
    moi.kind = chuongTrinh;
    moi.programme_code = chuongTrinh;
    moi.is_fast_track = chuongTrinh === 'FT' ? 1 : 0;
  }
  if (doiCt || doiLt) {
    moi.route = route;
    Object.assign(moi, mocChupVaoLop(chuongTrinh, route));   // PF1 + OV-6b1: số tuần, tuần MT, ngưỡng đạt theo chương trình / lộ trình mới
    if (doiCt) moi.bai_test = giuTenBaiCu(c, moi);
  }
  if (soMoi !== null || doiCt || doiLt) {
    /* Tên theo mẫu (T1): FT ↔ FT RF, BE → FOU… đổi tên trong cùng UPDATE. Lớp cũ tên lạ (không tách được số) phải gõ số. */
    const so = soMoi ?? tachSoLop(c.code, cn);
    if (!so) throw badRequest('Tên lớp chưa theo mẫu — gõ số lớp để hệ thống đặt lại tên.');
    const code = ghepMaLop(cn, chuongTrinh!, route, so);
    if (code !== c.code) {
      if (conn.prepare(`SELECT id FROM classes WHERE ${khoaMaLopSql()} = ? AND id != ?`).get(chuanHoaMaLop(code), classId)) {
        throw loi(400, 'Đã có lớp {code}.', { code });   // so chuẩn hoá — khớp chỉ mục ux_classes_ma_chuan (Q3)
      }
      moi.code = code;
    }
  }
  if (!Object.keys(moi).length) return conn.prepare('SELECT * FROM classes WHERE id = ?').get(classId);

  const today = demoToday();
  tx(() => {
    const cot = Object.keys(moi);
    conn.prepare(`UPDATE classes SET ${cot.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`).run(...cot.map((k) => moi[k]), classId);
    if (doiCt && chuongTrinh) {
      /* Đợt 50a, 50b: từ / sang chương trình không có Test hoặc có môn tự đặt → bài cũ giữ môn cũ (câu hỏi ở trên đã hứa) — chụp `bo_mon` như khi Quản trị đổi môn. */
      const monCu = programmeByCode(cu)?.scoringMode === 'ratio' ? programmeByCode(cu)!.skills : [];
      if (monCu.length && (khongCoTest(c) || khongCoTest(moi) || [...monCu, ...kyNang].some(laMonRieng)) && [...monCu].sort().join() !== [...kyNang].sort().join()) {
        conn.prepare(`UPDATE assessment_attempts SET bo_mon = ? WHERE class_id = ? AND kind NOT IN ('mock', 'mt0', 'mtp') AND bo_mon IS NULL`).run(JSON.stringify(monCu), classId);
      }
      conn.prepare('DELETE FROM class_skills WHERE class_id = ?').run(classId);
      for (const k of kyNang) conn.prepare('INSERT INTO class_skills (class_id, skill, sessions_per_week) VALUES (?,?,1)').run(classId, k);
      /* OV-15i1: kết thúc qua `ghiPhanCong` (giữ dòng còn khớp) — Lịch sử lớp có mục phân công trước → sau, nguồn "Đổi chương trình". */
      const tom = (ds: SlotPhanCong[]) => ds.map((x) => `${x.isCore ? 'GVCN' : x.skill}:${x.userId}`).sort();
      const sau = tom(giu);
      if (tom(pcCu).join() !== sau.join()) {
        ghiPhanCong(p, classId, giu, today, { via: 'doi_ct', truoc: tom(pcCu), sau, ...(input.hoanTac === true ? { hoanTac: true } : {}) });
        traVeGiu(pcCu.filter((a) => !giu.some((g) => g.userId === a.userId && g.skill === a.skill)).map((a) => ({ classId, userId: a.userId })));   // Đợt 34: như gỡ GV
      }
    }
    writeAudit({
      actorUserId: p.userId, action: 'class.info', entityType: 'class', entityId: classId,
      entityLabel: String(moi.code ?? c.code),
      before: { code: c.code, route: c.route, note: c.note, programmeCode: cu }, after: moi,
    });
  });
  return conn.prepare('SELECT * FROM classes WHERE id = ?').get(classId);
}
