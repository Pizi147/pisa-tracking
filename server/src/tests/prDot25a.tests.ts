/**
 * PHÉP KIỂM ĐỢT 25a — vi phạm, Case, điểm, số SOS (docs/superpowers/specs/2026-12-24-dot-25-sua-cuoi/ke-hoach.md; N405–N408).
 * Phần máy chủ chạy hàm thật trên DB phép kiểm; phần web đọc nguồn (mẫu `prDot24b`).
 */
import fs from 'node:fs';
import path from 'node:path';

export async function runPrDot25aTests(t: { check: any; checkAsync: any; assert: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string }) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const loiCua = (fn: () => unknown): any => { try { fn(); } catch (e) { return e; } return null; };
  const doc = (f: string) => fs.readFileSync(path.join(process.cwd(), f), 'utf8');
  const cases: any = await import('../cases/cases.ts');
  const dm: any = await import('../../../shared/domain/index.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const util: any = await import('../util.ts');
  const quyen: any = await import('../permissions.ts');
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const NOW = new Date().toISOString();
  const T2 = week.mondayOf(TODAY) as string;
  const start = addDays(T2, -28);
  let so = 0;
  const nguoi = () => accounts.createAccount(P.admin, { email: `d25a.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d25a', fullName: `Thử D25A ${so}`, roles: [{ role: 'teacher', branches: ['MB'] }] }).userId as number;
  /** Người đăng nhập của một tài khoản. */
  const vai = (id: number) => { xoaNho(); return quyen.loadPrincipal(id); };
  const lopFt = (code: string, o: Record<string, number>) => {
    const id = intake.createClass(P.admin, { code, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: start, startPeriodId: week.ensurePeriod(start).id }).id as number;
    for (const [k, u] of Object.entries(o)) chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`, u, id, k === 'gvcn' ? null : k, k === 'gvcn' ? 1 : 0, NOW);
    return id;
  };
  const hvMoi = (lop: number, target: number | null = 6.5) => {
    const ten = `Thử D25A HV ${++so}`;
    const sid = Number(chay(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`, `PISA-D25A-${so}`, ten, util.normalizeName(ten), MB, NOW).lastInsertRowid);
    chay(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, sid, lop, start, NOW);
    chay(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?,1,'LT1','FT',?,?,?, 'active', ?)`, sid, target, week.ensurePeriod(start).id, start, NOW);
    return sid;
  };
  const caseMoi = (sid: number, category: string | null, owner: number | null, tam = 0) => Number(chay(
    `INSERT INTO sos_cases (student_id, category, topic, owner_user_id, status, created_at, origin_kind, tam) VALUES (?,?,?,?, 'open', ?, 'teacher_report', ?)`, sid, category, category, owner, NOW, tam).lastInsertRowid);

  /* ------------------------------------------------------------------ a1 · hai người cùng sửa Mô tả Case */
  console.log('\nĐỢT 25a — a1: hai người cùng sửa Mô tả Case');
  check('D25a-1a · người lưu sau: 409 kèm chữ người kia vừa lưu + mốc mới, giờ Việt Nam; gửi lại mốc mới là lưu đè được', () => thu(() => {
    const [A, B] = [nguoi(), nguoi()];
    const lop = lopFt('MB D25A-1', { gvcn: A, listening: A });
    const id = caseMoi(hvMoi(lop), 'listening', A);
    const luc0 = cases.caseDetail(vai(A), id).capNhatLuc;
    const nhom = [dm.issuesForTopic('listening', 'FT')[0].code];
    const vao = (chu: string, luc: unknown) => ({ summary: chu, luc, nhom });
    cases.suaCase(P.mbManager, id, vao('Người thứ nhất viết trước.', luc0));
    chay(`UPDATE sos_cases SET updated_at = '2026-12-24T20:15:00.000Z' WHERE id = ?`, id);
    const e = loiCua(() => cases.suaCase(vai(A), id, vao('Người thứ hai viết sau.', luc0)));
    bang([e?.status, e?.details?.luc, e?.details?.moTa, e?.details?.nhom?.length], [409, '2026-12-24T20:15:00.000Z', 'Người thứ nhất viết trước.', 1], '409');
    assert(/03:15/.test(e.message), `giờ trong câu báo phải là giờ Việt Nam: ${e.message}`);
    bang(get('SELECT summary FROM sos_cases WHERE id = ?', id).summary, 'Người thứ nhất viết trước.', '409 không ghi');
    cases.suaCase(vai(A), id, vao('Người thứ hai viết sau.', e.details.luc));
    bang(get('SELECT summary FROM sos_cases WHERE id = ?', id).summary, 'Người thứ hai viết sau.', 'lưu đè');
    bang(loiCua(() => cases.suaCase(vai(B), id, vao('Người ngoài lớp.', luc0)))?.details?.moTa, undefined, 'người không có quyền không được đọc chữ qua câu lỗi');
  }));
  check('D25a-1b · web: ô Mô tả + Nguyên nhân có "Lưu đè" và "Lấy bản mới", lưu đè gửi mốc máy chủ vừa báo, không tự gửi lại khi chưa chọn', () => {
    const o = doc('web/src/modules/cases/TaiCho.tsx'), c = doc('web/src/modules/cases/CasePanel.tsx');
    assert(/t\('Lưu đè'\)/.test(o) && /t\('Lấy bản mới'\)/.test(o), 'hai nút');
    assert((c.match(/luc: luc \?\? data\.capNhatLuc/g) ?? []).length === 2, 'hai chỗ lưu nhận mốc mới');
  });

  /* ------------------------------------------------------------------ a2 · Hoàn tác kết quả PA Tutor */
  console.log('\nĐỢT 25a — a2: Hoàn tác kết quả PA Tutor giữ đủ ô');
  const paTutor = () => {
    const A = nguoi();
    const id = caseMoi(hvMoi(lopFt(`MB D25A-${++so}`, { gvcn: A, listening: A })), 'listening', A);
    cases.suaCase(vai(A), id, { summary: 'Section 1–2 sai 6/20 câu điền số.', nhom: [dm.issuesForTopic('listening', 'FT')[0].code] });
    const r = cases.recordIntervention(vai(A), id, { kind: 'tutor', description: 'Tutor Listening 1-1', status: 'started', startedDate: addDays(TODAY, -7) });
    return { A, id, ivId: Math.max(...r.interventions.map((i: any) => i.id)) as number };
  };
  const ghiTutor = (x: ReturnType<typeof paTutor>, o: Record<string, unknown>) => {
    cases.updateResult(vai(x.A), x.ivId, { decision: 'keep', outcome: 'partial', note: 'Đúng thêm 3 câu', observedOn: TODAY, ...o });
    cases.hoanTacKetQua(vai(x.A), get('SELECT MAX(id) id FROM case_followups WHERE intervention_id = ?', x.ivId).id);
    return cases.caseDetail(vai(x.A), x.id).interventions.find((i: any) => i.id === x.ivId).nhapKetQua;
  };
  check('D25a-2a · hai dòng Tutor, đủ a / b, hình thức, đánh giá → Hoàn tác: form mở lại đủ từng ô như trước khi lưu', () => thu(() => {
    const n = ghiTutor(paTutor(), { soBuoi: 3, buoiDuKien: 4, buoi: [
      { tutor: 'Ms Lan', nhanXet: 'Chữa Section 3 điền bảng', soBuoi: 2, hinhThuc: 'online', chuanBi: true, taiLieu: false, feedbackGv: true, danhGia: 4, nhanXetTutor: 'Dạy kỹ' },
      { tutor: 'Ms Mai', nhanXet: 'Nghe số và tên riêng', soBuoi: 1 }] });
    bang([n?.outcome, n?.note, n?.soBuoi, n?.buoiDuKien], ['partial', 'Đúng thêm 3 câu', 3, 4], 'mức, ghi chú, a / b');
    bang(n?.buoi?.map((b: any) => [b.tutor, b.nhanXet, b.soBuoi, b.hinhThuc, b.chuanBi, b.taiLieu, b.feedbackGv, b.danhGia, b.nhanXetTutor]),
      [['Ms Lan', 'Chữa Section 3 điền bảng', 2, 'online', true, false, true, 4, 'Dạy kỹ'], ['Ms Mai', 'Nghe số và tên riêng', 1, null, null, null, null, null, null]], 'dòng Tutor');
  }));
  check('D25a-2b · một dòng: số buổi của dòng để trống như form (= a) · số buổi trống vẫn giữ Tutor và Nội dung', () => thu(() => {
    const mot = [{ tutor: 'Ms Lan', nhanXet: 'Chữa Section 3 điền bảng' }];
    const n = ghiTutor(paTutor(), { soBuoi: 2, buoiDuKien: 2, buoi: [{ ...mot[0], soBuoi: 2 }] });
    bang([n?.soBuoi, n?.buoi?.length, n?.buoi?.[0]?.soBuoi, n?.buoi?.[0]?.nhanXet], [2, 1, null, 'Chữa Section 3 điền bảng'], 'một dòng');
    const m = ghiTutor(paTutor(), { soBuoi: null, buoiDuKien: null, buoi: mot });
    bang([m?.soBuoi, m?.buoi?.[0]?.tutor, m?.buoi?.[0]?.nhanXet], [undefined, 'Ms Lan', 'Chữa Section 3 điền bảng'], 'số buổi trống');
  }));

  /* ------------------------------------------------------------------ a3 · a4 · hộp "Tạo lần mới" */
  console.log('\nĐỢT 25a — a3, a4: hộp "Tạo lần mới"');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const tt: any = await import('../yThuc/trangThai.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const NOTE = 'Nhắc HV sau giờ, HV hứa sửa';
  /** HV có một lần chờ Head và `n` vi phạm mới còn chờ. */
  const hvCoLanDo = (n: number) => {
    const A = nguoi(), sid = hvMoi(lopFt(`MB D25A-${++so}`, { gvcn: A, listening: A }));
    const B = nguoi(); chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) SELECT ?, class_id, 'reading', 0, '2026-01-01', 'active', ? FROM enrollments WHERE student_id = ?`, B, NOW, sid);
    const vp = (ngay: number) => { const id = viol.recordViolation(vai(B), { studentId: sid, category: 'conduct', ten: 'Nói chuyện riêng trong giờ', occurredOn: addDays(TODAY, ngay) }).violation.id as number; xoaNho(); return id; };
    const m = xu.deXuat(vai(A), sid, { kind: 'meeting_cx', violationIds: [vp(-20)], note: NOTE }).id; xu.guiDeXuat(vai(A), m);
    const moi = Array.from({ length: n }, () => vp(-1));
    return { A, sid, moi, lanDo: m as number };
  };
  const tr = (sid: number, id: number) => { xoaNho(); return tt.trangThaiYThuc([sid]).get(sid).viPham.get(id).t as string; };
  const cho = (sid: number, id: number) => ['moi', 'can_xu_ly', 'qua_han'].includes(tr(sid, id));
  check('D25a-3a · "Tạo lần mới" chỉ tích một: vi phạm không tích ở lại hàng chờ, ở lần xử lý thẳng, đề xuất gửi Head, Head duyệt và Head tự lưu', () => thu(() => {
    const a = hvCoLanDo(2);
    xu.xacNhanXuLy(vai(a.A), a.sid, { violationIds: [a.moi[0]], note: NOTE, taoMoi: true, moLuc: new Date().toISOString() });
    bang([tr(a.sid, a.moi[0]), cho(a.sid, a.moi[1])], ['da_xu_ly', true], `xử lý thẳng (${tr(a.sid, a.moi[1])})`);
    const b = hvCoLanDo(2);
    const m = xu.deXuat(vai(b.A), b.sid, { kind: 'meeting_cx', violationIds: [b.moi[0]], note: NOTE, taoMoi: true, moLuc: new Date().toISOString() }).id;
    xu.guiDeXuat(vai(b.A), m, { taoMoi: true });
    bang([tr(b.sid, b.moi[0]), cho(b.sid, b.moi[1])], ['cho_duyet', true], `gửi Head (${tr(b.sid, b.moi[1])})`);
    yc.duyetYeuCau(P.mbManager, get(`SELECT id FROM yeu_cau_duyet WHERE loai = 'y_thuc' AND doi_tuong_id = ?`, m).id);
    bang(cho(b.sid, b.moi[1]), true, `Head duyệt (${tr(b.sid, b.moi[1])})`);
    const lm = get('SELECT COALESCE(updated_at, created_at) luc FROM discipline_measures WHERE id = ?', m).luc;
    xu.suaLanXuLy(vai(b.A), m, { violationIds: [b.moi[0]], capNhatLuc: lm, kind: 'report_2', note: 'Đổi sang RP2 vì HV tái phạm' });
    bang(cho(b.sid, b.moi[1]), true, `đổi bậc lần đó (${tr(b.sid, b.moi[1])})`);
    const c = hvCoLanDo(2);
    xu.guiDeXuat(P.mbManager, xu.deXuat(P.mbManager, c.sid, { kind: 'meeting_cx', violationIds: [c.moi[0]], note: NOTE, taoMoi: true }).id, { taoMoi: true });
    bang(cho(c.sid, c.moi[1]), true, `Head tự lưu (${tr(c.sid, c.moi[1])})`);
  }));
  check('D25a-3b · đường khác giữ N246: xử lý không qua hộp thì vi phạm bỏ ra là "Đã ghi nhận"', () => thu(() => {
    const a = hvCoLanDo(0);
    yc.duyetYeuCau(P.mbManager, get(`SELECT id FROM yeu_cau_duyet WHERE loai = 'y_thuc' AND doi_tuong_id = ?`, a.lanDo).id);
    const A = nguoi(), sid = hvMoi(lopFt(`MB D25A-${++so}`, { gvcn: nguoi(), listening: A }));
    const ds = [0, 1].map(() => viol.recordViolation(vai(A), { studentId: sid, category: 'conduct', ten: 'Nói chuyện riêng trong giờ', occurredOn: addDays(TODAY, -1) }).violation.id as number);
    xoaNho(); chay(`UPDATE violations SET created_at = '2026-01-01T00:00:00.000Z' WHERE student_id = ?`, sid);
    xu.xacNhanXuLy(P.mbManager, sid, { violationIds: [ds[0]], note: NOTE, moLuc: new Date().toISOString() });
    bang(tr(sid, ds[1]), 'da_ghi_nhan', 'không qua hộp');
  }));
  check('D25a-3c · web: form mở từ hộp ghi "ở lại Chờ xử lý" cho dòng không tích', () => {
    assert(/taoMoi \? t\('ở lại Chờ xử lý'\)/.test(doc('web/src/modules/yThuc/XacNhanXuLyPanel.tsx')), 'nhãn dòng không tích');
  });
  check('D25a-4 · nút "Tạo lần mới" đếm ngược cùng mẫu "· 5s" như các nút khoá giây', () => {
    const o = doc('web/src/modules/yThuc/HopLanDangDo.tsx');
    assert(/t\('Tạo lần mới'\)\}\{con > 0 \? ` · \$\{con\}s` : ''\}/.test(o), 'mẫu số giây');
  });

  /* ------------------------------------------------------------------ a5 · Khôi phục vi phạm đã xoá */
  console.log('\nĐỢT 25a — a5: Khôi phục vi phạm đã xoá');
  const rac: any = await import('../platform/khoiPhucRac.ts');
  const thayDaXoa = (p: any, sid: number, loTrinh?: number) => { xoaNho(); return (rac.viPhamDaXoa(p, sid, loTrinh) as any[]).map((x) => x.thungRacId); };
  const maLoi = (fn: () => unknown) => { xoaNho(); return loiCua(fn)?.status ?? 200; };
  check('D25a-5a · người xoá, GVCN, Head thấy mục đã xoá và khôi phục được; vi phạm về đúng hàng chờ, mục rời danh sách', () => thu(() => {
    const { A, sid, moi } = hvCoLanDo(3);
    const C = nguoi();
    const lop = get(`SELECT class_id c FROM enrollments WHERE student_id = ?`, sid).c;
    const xoa = moi.map((id: number) => { xoaNho(); return viol.deleteViolation(vai(A), id).thungRacId as number; });
    /* A thôi GVCN, còn dạy lớp: không còn sửa được vi phạm, vẫn là người xoá. */
    chay(`UPDATE teacher_assignments SET is_core = 0 WHERE user_id = ? AND class_id = ?`, A, lop);
    chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?, 'writing', 1, '2026-01-01', 'active', ?)`, C, lop, NOW);
    for (const [ten, p, i] of [['người xoá', vai(A), 0], ['GVCN', vai(C), 1], ['Head', P.mbManager, 2]] as const) {
      bang(thayDaXoa(p, sid).includes(xoa[i]), true, `${ten} thấy`);
      bang(maLoi(() => rac.khoiPhucRac(p, xoa[i])), 200, `${ten} khôi phục`);
      bang([cho(sid, moi[i]), thayDaXoa(p, sid).includes(xoa[i])], [true, false], `${ten}: về hàng chờ, rời danh sách`);
    }
    const x = (() => { xoaNho(); return viol.deleteViolation(P.mbManager, moi[0]).thungRacId; })();
    const d = rac.viPhamDaXoa(P.mbManager, sid)[0];
    bang([d.thungRacId, d.ngay, d.nhom, d.categories, !!d.xoaBoi], [x, addDays(TODAY, -1), dm.VIOLATION_CATEGORY_LABEL.conduct, ['conduct'], true], 'nội dung dòng');
  }));
  check('D25a-5b · người không được phép: GV lớp khác, GV cùng lớp không xoá, Head chi nhánh khác, người xoá đã rời lớp → không thấy, máy chủ chặn 403', () => thu(() => {
    const { A, sid, moi } = hvCoLanDo(1);
    const D = nguoi(), F = nguoi();
    const lop = get(`SELECT class_id c FROM enrollments WHERE student_id = ?`, sid).c;
    lopFt(`MB D25A-${++so}`, { gvcn: D, listening: D });
    chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?, 'speaking', 0, '2026-01-01', 'active', ?)`, F, lop, NOW);
    const id = (() => { xoaNho(); return viol.deleteViolation(vai(A), moi[0]).thungRacId; })();
    const khac = accounts.createAccount(P.admin, { email: `d25a.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d25a', fullName: `Thử D25A ${so}`, roles: [{ role: 'manager', branches: [get(`SELECT code FROM branches WHERE code != 'MB' ORDER BY id LIMIT 1`).code] }] }).userId as number;
    chay(`UPDATE teacher_assignments SET status = 'ended', effective_to = ? WHERE user_id = ? AND class_id = ?`, addDays(TODAY, -1), A, lop);
    for (const [ten, u] of [['GV lớp khác', D], ['GV cùng lớp', F], ['Head chi nhánh khác', khac], ['người xoá đã rời lớp', A]] as const) {
      bang([thayDaXoa(vai(u), sid), maLoi(() => rac.khoiPhucRac(vai(u), id))], [[], 403], ten);
    }
    bang(get('SELECT khoi_phuc_luc k FROM thung_rac WHERE id = ?', id).k, null, 'chưa khôi phục');
    /* N425: người xoá đã rời lớp → GVCN mới và Head vẫn khôi phục được mục đó. */
    chay(`UPDATE teacher_assignments SET is_core = 1 WHERE user_id = ? AND class_id = ?`, F, lop);
    for (const [ten, p] of [['GVCN mới', vai(F)], ['Head', P.mbManager]] as const) bang(thayDaXoa(p, sid).includes(id), true, `${ten} thấy`);
    bang(maLoi(() => rac.khoiPhucRac(vai(F), id)), 200, 'GVCN mới khôi phục');
    const id2 = (() => { xoaNho(); return viol.deleteViolation(vai(F), moi[0]).thungRacId; })();
    bang(maLoi(() => rac.khoiPhucRac(P.mbManager, id2)), 200, 'Head khôi phục');
  }));
  check('D25a-5c · quá 30 ngày hoặc đã dọn: không còn trong danh sách; web có nút Khôi phục ở Lịch sử vi phạm', () => {
    thu(() => {
      const { A, sid, moi } = hvCoLanDo(1);
      const id = (() => { xoaNho(); return viol.deleteViolation(vai(A), moi[0]).thungRacId; })();
      chay(`UPDATE thung_rac SET het_han_luc = ? WHERE id = ?`, NOW, id);
      bang(thayDaXoa(P.mbManager, sid), [], 'đã dọn');
      chay(`UPDATE thung_rac SET het_han_luc = NULL, xoa_luc = ? WHERE id = ?`, `${addDays(TODAY, -40)}T00:00:00.000Z`, id);
      bang(thayDaXoa(P.mbManager, sid), [], 'quá hạn');
    });
    assert(/viPhamDaXoa\(principalOf\(req\)/.test(doc('server/src/routes/index.ts')), 'đường đọc xét quyền như lúc bấm');
    assert(/daXoa/.test(doc('web/src/modules/yThuc/StudentYThucSection.tsx')) && /thung-rac\/\$\{x\.thungRacId\}\/khoi-phuc/.test(doc('web/src/modules/yThuc/StudentYThucSection.tsx')), 'nút ở Lịch sử vi phạm');
  });

  /* ------------------------------------------------------------------ a6 · hai lần xử lý cùng chờ duyệt */
  console.log('\nĐỢT 25a — a6: hai lần xử lý của một HV cùng chờ duyệt');
  check('D25a-6 · HV có hai lần cùng chờ: mỗi thẻ có ngày gửi và vài chữ đầu của lý do; HV một lần thì không thêm chữ', () => thu(() => {
    const a = hvCoLanDo(1), b = hvCoLanDo(0);
    const m = xu.deXuat(vai(a.A), a.sid, { kind: 'meeting_cx', violationIds: [a.moi[0]], note: 'HV tái phạm lần hai trong tuần, đã nhắc hai lần', taoMoi: true }).id; xu.guiDeXuat(vai(a.A), m, { taoMoi: true });
    xoaNho();
    const the = yc.theCuaDoiTuong('discipline_measure', [a.lanDo, m, b.lanDo]);
    const idCua = (x: number) => the.find((y: any) => y.doiTuongId === x).id;
    const lan = dm.phanBietLan(the);
    bang([lan.get(idCua(a.lanDo))?.lyDo, lan.get(idCua(m))?.lyDo, !!lan.get(idCua(m))?.luc, lan.has(idCua(b.lanDo))], ['Nhắc HV sau giờ, HV hứa…', 'HV tái phạm lần hai trong…', true, false], 'chữ phân biệt');
    assert(/lan=\{lan\.get\(y\.id\)\}/.test(doc('web/src/modules/duyet/DsDuyet.tsx')), 'dòng Chờ duyệt dùng');
  }));

  /* ------------------------------------------------------------------ a8 · chip Ý thức: "Vi phạm chờ" 0 */
  console.log('\nĐỢT 25a — a8: số vi phạm chờ ở chip Ý thức');
  const { viecHocVienTheoLop }: any = await import('../classes/dongHocVien.ts');
  check('D25a-8 · "Vi phạm chờ" đếm cả vi phạm Mới; hết hàng chờ thì 0 và hộp không vẽ dòng', () => thu(() => {
    const { A, sid, moi: [xuLy, ...moi] } = hvCoLanDo(3);
    xu.xacNhanXuLy(vai(A), sid, { violationIds: [xuLy], note: NOTE, taoMoi: true, moLuc: new Date().toISOString() });   // có bậc → có chip
    const lop = get(`SELECT class_id c FROM enrollments WHERE student_id = ?`, sid).c;
    const hop = () => { xoaNho(); return viecHocVienTheoLop(P.mbManager, { emTheoLop: new Map([[lop, [sid]]]), cases: [], homNay: TODAY }).yThucHop.get(sid); };
    bang([hop()?.viPhamCho, moi.every((id: number) => cho(sid, id))], [2, true], 'hai vi phạm trong hàng chờ');
    for (const id of moi) { xoaNho(); viol.deleteViolation(vai(A), id); }
    bang(hop()?.viPhamCho, 0, 'hết hàng chờ');
    assert(/y\.viPhamCho > 0 && <>/.test(doc('web/src/modules/students/DanhSachHvLop.tsx')), 'hộp ẩn dòng khi 0');
  }));

  /* ------------------------------------------------------------------ a9 · Lưu trữ: số tab "Đã xoá" */
  console.log('\nĐỢT 25a — a9: số tab Đã xoá theo chi nhánh');
  check('D25a-9 · số tab "Đã xoá" = số dòng của chi nhánh đang chọn (Quản trị, Head); Tất cả = mọi mục', () => thu(() => {
    const cn = all(`SELECT id FROM branches ORDER BY id LIMIT 2`).map((x: any) => x.id);
    const them = (b: number | null) => chay(`INSERT INTO thung_rac (loai, doi_tuong_id, nhan, branch_id, du_lieu, xoa_boi, xoa_luc) VALUES ('hoc_vien', 1, 'HV thử', ?, '{"ban":[]}', ?, ?)`, b, P.admin.userId, new Date().toISOString());
    them(cn[0]); them(cn[1]); them(cn[1]); them(null);
    for (const [ten, p] of [['Quản trị', P.admin], ['Head', P.mbManager]] as const) {
      xoaNho();
      const ds = rac.danhSachRac(p, ['hoc_vien', 'viec']) as any[];
      for (const b of cn) bang(rac.demRac(p, ['hoc_vien', 'viec'], b).n, ds.filter((m) => m.chiNhanh?.id === b).length, `${ten} · chi nhánh ${b}`);
      bang(rac.demRac(p, ['hoc_vien', 'viec']).n, ds.length, `${ten} · Tất cả`);
    }
    assert(rac.demRac(P.admin, 'hoc_vien', cn[1]).n >= 2, 'có dữ liệu để so');
  }));

  /* ------------------------------------------------------------------ a10 · Target điền sau khi đã thi */
  console.log('\nĐỢT 25a — a10: Đang SOS và chip hàng lớp cùng Target');
  const { hvSosHienTai }: any = await import('../worklist/danhGia.ts');
  const { standingFor }: any = await import('../students/standing.ts');
  check('D25a-10 · bài chưa có Target, lộ trình có: Đang SOS = chip hàng lớp ở từng lớp; số Case không đổi (N408 ①)', () => thu(() => {
    const lop = all(`SELECT e.class_id c, e.student_id s FROM enrollments e JOIN students st ON st.id = e.student_id AND st.archived_at IS NULL JOIN classes c ON c.id = e.class_id AND c.is_fast_track = 1 WHERE e.status = 'active' ORDER BY 1, 2`);
    const ids = [...new Set(lop.map((x) => x.s as number))];
    const soCase = () => get('SELECT COUNT(*) n, MAX(id) m FROM sos_cases');
    const doc2 = () => {
      xoaNho();
      const sos = hvSosHienTai(P.admin, null, TODAY), dang = new Set<number>(sos.ids ?? [...sos.tamThoi, ...sos.ketQuaCuoi]);
      const st = standingFor(ids);
      const dem = (co: (s: number) => boolean) => { const m: Record<string, number> = {}; for (const x of lop) if (co(x.s)) m[x.c] = (m[x.c] ?? 0) + 1; return m; };
      return { dang: dem((s) => dang.has(s)), chip: dem((s) => (st.get(s)?.sosLevel ?? 0) > 0), tap: dang };
    };
    const truoc = doc2(), case0 = soCase();
    const mat = [...truoc.tap].filter((s) => get(`SELECT 1 x FROM assessment_attempts a JOIN learning_cycles cy ON cy.id = a.cycle_id AND cy.target_score IS NOT NULL WHERE a.student_id = ? AND a.kind = 'mock' AND a.target_at_attempt IS NOT NULL`, s));
    assert(mat.length > 0, 'tiền đề: có HV đang SOS theo Target');
    for (const s of mat) chay(`UPDATE assessment_attempts SET target_at_attempt = NULL WHERE student_id = ? AND kind = 'mock'`, s);
    const sau = doc2();
    bang(sau.dang, sau.chip, 'từng lớp');
    assert(mat.some((s) => sau.tap.has(s)), 'HV thiếu Target ở bài vẫn ở Đang SOS');
    bang(soCase(), case0, 'không sinh Case');
  }));

  /* ------------------------------------------------------------------ N424 · Đang SOS chỉ lộ trình đang học */
  check('D25a-14 · HV lớp thường lên lớp mới, chưa có điểm: bài Final của lộ trình cũ không giữ HV ở Đang SOS; mọi HV Đang SOS = chip hàng lớp; số Case không đổi (N424)', () => thu(() => {
    const ds = all(`SELECT DISTINCT e.student_id s, c.is_fast_track ft FROM enrollments e JOIN students st ON st.id = e.student_id AND st.archived_at IS NULL JOIN classes c ON c.id = e.class_id WHERE e.status = 'active' ORDER BY 1`);
    const ids = ds.map((x) => x.s as number);
    const doc2 = () => { xoaNho(); return { dang: new Set<number>(hvSosHienTai(P.admin, null, TODAY).ids), st: standingFor(ids) }; };
    const lech = () => { const { dang, st } = doc2(); return ids.filter((s) => dang.has(s) !== ((st.get(s)?.sosLevel ?? 0) > 0)); };
    const case0 = get('SELECT COUNT(*) n, MAX(id) m FROM sos_cases');
    const dau = doc2();
    const hv = ds.find((x) => !x.ft && dau.dang.has(x.s) && (dau.st.get(x.s)?.sosLevel ?? 0) > 0 && get(`SELECT 1 x FROM learning_cycles WHERE student_id = ? AND status = 'active'`, x.s))?.s;
    assert(hv, 'tiền đề: có HV lớp thường đang SOS ở lộ trình đang học');
    bang(lech(), [], 'bộ demo');
    chay(`UPDATE learning_cycles SET status = 'completed', ended_at = ? WHERE student_id = ? AND status = 'active'`, TODAY, hv);
    assert(doc2().dang.has(hv), 'vừa xong lộ trình, chưa lên lớp mới: vẫn Đang SOS theo lộ trình gần nhất');
    chay(`INSERT INTO learning_cycles (student_id, seq, programme_code, target_score, started_at, status, created_at) SELECT student_id, seq + 1, programme_code, target_score, ?, 'active', ? FROM learning_cycles WHERE student_id = ? ORDER BY seq DESC LIMIT 1`, TODAY, TODAY, hv);
    assert(!doc2().dang.has(hv), 'đã lên lộ trình mới, chưa có điểm: hết Đang SOS');
    bang(lech(), [], 'sau khi lên lớp');
    bang(get('SELECT COUNT(*) n, MAX(id) m FROM sos_cases'), case0, 'không sinh, không xoá Case');
  }));

  /* ------------------------------------------------------------------ a11 · panel Case: dòng "Chờ Head duyệt" */
  console.log('\nĐỢT 25a — a11: dòng Chờ Head duyệt ở panel Case');
  check('D25a-11 · gửi xin xoá kết quả PA: panel Case có thẻ đang chờ thay nút Xoá; rút thì nút trở lại; mọi yêu cầu của Case đều có dòng (N408 ②)', () => thu(() => {
    const f = all(`SELECT f.id, f.case_id c, s.owner_user_id o FROM case_followups f JOIN sos_cases s ON s.id = f.case_id WHERE s.status != 'done' AND s.owner_user_id IS NOT NULL AND f.intervention_id IS NOT NULL ORDER BY f.id`)
      .find((x: any) => { xoaNho(); try { return cases.caseDetail(vai(x.o), x.c).followups.some((y: any) => y.id === x.id && y.xoa === 'ngay'); } catch { return false; } });
    assert(f, 'tiền đề: kết quả PA người phụ trách xoá được');
    chay(`UPDATE case_interventions SET preset = 1, confirmed_by = ?, confirmed_at = ? WHERE id = (SELECT intervention_id FROM case_followups WHERE id = ?)`, f.o, TODAY, f.id);
    chay('UPDATE sos_cases SET owner_user_id = ? WHERE id = ?', P.mbManager.userId, f.c);   // N420: người phụ trách xoá thẳng — người xin là GV không phụ trách
    const dong = (p: any) => { xoaNho(); const y = cases.caseDetail(p, f.c).followups.find((x: any) => x.id === f.id); return [y.xoa, y.theXoa?.nguoiXinId ?? null]; };
    bang(dong(vai(f.o)), ['xin', null], 'chưa gửi');
    cases.xoaKetQuaPa(vai(f.o), f.id);
    bang(dong(vai(f.o)), ['xin', f.o], 'đang chờ');
    xoaNho();
    const id = cases.caseDetail(vai(f.o), f.c).followups.find((x: any) => x.id === f.id).theXoa.id;
    yc.rutYeuCau(vai(f.o), id);
    bang(dong(vai(f.o)), ['xin', null], 'rút rồi');
    const w = doc('web/src/modules/cases/CasePanel.tsx');
    assert(/const cho = f\.theXoa && <ChoHead/.test(w) && /data\.yeuCauCase && !vw\.canApprove && [^\n]*<ChoHead/.test(w), 'web vẽ dòng');
  }));

  /* ------------------------------------------------------------------ a12 · mã thừa */
  check('D25a-12 · BangLan.tsx không còn ba phần không ai dùng', () => {
    assert(!/OBaoPh|BaoPhDu|ViecBaoPhXem/.test(doc('web/src/modules/yThuc/BangLan.tsx')), 'còn mã thừa');
  });

  /* ------------------------------------------------------------------ soi thêm · cột "Từ" của Đang SOS */
  console.log('\nĐỢT 25a — soi thêm: cột "Từ" ở Đang SOS');
  const { dangSos }: any = await import('../classes/hocVienSos.ts');
  check('D25a-13 · một kỹ năng của bài dời sang W1 FEB 2027: cột "Từ" vẫn là tuần thi của kỹ năng đang dưới kỳ vọng, không theo tuần dời', () => thu(() => {
    const ky = (d: string) => week.ensurePeriod(d);
    const dong = () => { xoaNho(); return dangSos(P.mbManager, {}).rows; };
    const r = dong().find((x: any) => x.ft && x.kyNang.length && all(`SELECT 1 x FROM attempt_skills WHERE attempt_id = ? AND required = 1 AND sit_status != 'cancelled' AND skill NOT IN (SELECT value FROM json_each(?))`, x.attemptId, JSON.stringify(x.kyNang)).length);
    assert(r, 'tiền đề: HV đang SOS có kỹ năng khác');
    const thi = ky(addDays(T2, -7)), sau = ky('2027-02-01');
    chay(`UPDATE attempt_skills SET planned_period_id = CASE WHEN skill IN (SELECT value FROM json_each(?)) THEN ? ELSE ? END WHERE attempt_id = ?`, JSON.stringify(r.kyNang), thi.id, sau.id, r.attemptId);
    chay(`UPDATE assessment_attempts SET planned_period_id = ? WHERE id = ?`, sau.id, r.attemptId);
    bang(dong().find((x: any) => x.attemptId === r.attemptId)?.tuan, addDays(T2, -7), 'cột Từ');
  }));
}
