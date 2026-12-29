/**
 * PHÉP KIỂM ĐỢT 20 · VIỆC 2 (N385, N387) — lưu xong chỉ tải lại đường vừa đổi.
 * Phần web: đếm đường ĐANG GẮN bị gọi lại. Phần máy chủ: đường bị bỏ khỏi danh sách tải lại phải THẬT SỰ không đổi sau lần ghi (gọi API thật, theo vai).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { YThucTestKit } from './yThuc.tests.ts';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const doc = (f: string) => fs.readFileSync(path.join(REPO, f), 'utf8');

export async function runPrDot20bTests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, P, TODAY } = t as any;
  console.log('\nĐỢT 20 · Việc 2 · Lưu xong chỉ tải lại đường vừa đổi (N387)');
  const api: any = await import('../../../web/src/lib/api.ts');
  const ua: any = await import('../../../web/src/lib/useApi.ts');
  const lm: any = await import('../../../web/src/lib/lamMoiSauLuu.ts').catch(() => ({}));

  /* ---------- web ---------- */
  const GAN = ['/students/3', '/students/3/y-thuc?pham-vi=tat-ca', '/students/3/bai-tren-lop', '/students/30', '/students?q=an', '/hoc-vien-lop?phamVi=chi-nhanh',
    '/classes/7/overview', '/classes/7/roster', '/classes/7/hv-cu', '/classes/7/viec-theo-em?chi=toi', '/classes/7/xep-lich', '/classes/7/diem-theo-luot', '/classes/7/cham?kind=mt', '/classes/7/bao-cao-ph?dot=T8', '/tong-quan', '/my-work'];
  /** Chạy `f` khi các đường GAN đang gắn; trả đường bị gọi lại (gồm vô hiệu gộp). */
  const biGoi = (f: () => unknown): string[] => {
    const go = GAN.map((p) => ua.ganDuong(p));
    const ra = new Set<string>();
    const thoi = api.onInvalidate((p: string | null) => GAN.forEach((x) => { if (p === null || api.khopTienTo(x, p)) ra.add(x); }));
    try { f(); api.xaGop(); } finally { thoi(); go.forEach((g: () => void) => g()); }
    return GAN.filter((x) => ra.has(x));
  };
  const EM = { id: 3 };
  const giong = (a: string[], b: string[]) => assert(JSON.stringify(a) === JSON.stringify(b), `gọi lại ${JSON.stringify(a)}; cần ${JSON.stringify(b)}`);

  check('D20B-1 · sửa Ghi chú: chỉ gọi lại hồ sơ đúng em', () => {
    giong(biGoi(() => assert(lm.lamMoiSuaHoSo(EM, ['note'], false) === true, 'phải là lần làm mới hẹp')), ['/students/3']);
  });
  check('D20B-2 · sửa SĐT / ngày sinh / email / phụ huynh: thêm danh sách HV, bảng lớp, việc; ngày sinh thêm Báo cáo PH, lưới điểm (N460); không gọi overview, xếp lịch, đường con của em', () => {
    const can = ['/students/3', '/students?q=an', '/hoc-vien-lop?phamVi=chi-nhanh', '/classes/7/roster', '/tong-quan', '/my-work'];
    giong(biGoi(() => lm.lamMoiSuaHoSo(EM, ['dob'], false)), [...can.slice(0, 4), '/classes/7/diem-theo-luot', '/classes/7/cham?kind=mt', '/classes/7/bao-cao-ph?dot=T8', ...can.slice(4)]);
    for (const k of ['phone', 'email', 'parentName', 'parentRelation', 'parentPhone']) giong(biGoi(() => lm.lamMoiSuaHoSo(EM, [k], false)), can);
  });
  check('D20B-3 · đổi họ tên, TVV, hoặc kèm lộ trình / điểm đầu vào, hoặc không rõ ô nào đổi: tải rộng như cũ', () => {
    const [ds, khac]: [string[][], boolean[]] = [[['fullName'], ['phone', 'consultantUserId'], ['note'], []], [false, false, true, false]];
    ds.forEach((k, i) => giong(biGoi(() => assert(lm.lamMoiSuaHoSo(EM, k, khac[i]) === false, `${k} phải tải rộng`)), GAN));
  });
  await checkAsync('D20B-4 · làm mới hẹp vẫn quên bản đã xem: mở lại màn khác của lớp thì gọi máy chủ, không hiện số cũ', async () => {
    const goc = globalThis.fetch;
    const goi: string[] = [];
    globalThis.fetch = (async (u: string) => { goi.push(u); return { ok: true, status: 200, text: async () => '{}' } as Response; }) as typeof fetch;
    try {
      for (const p of ['/classes/7/overview', '/attempts/9', '/hoc-vien-lop/lich-thi?thang=2026-09']) {
        api.invalidateAll(); goi.length = 0;
        await ua.taiVaNho(p);
        ua.taiTruoc(p);
        assert(goi.length === 1, `${p}: bản vừa xem phải dùng lại`);
        lm.lamMoiSuaHoSo(EM, ['phone'], false); api.xaGop();
        ua.taiTruoc(p);
        assert(goi.length === 2, `${p}: sau khi lưu phải gọi lại khi mở`);
        await new Promise((ok) => setTimeout(ok, 0));
      }
    } finally { globalThis.fetch = goc; api.invalidateAll(); }
  });
  check('D20B-5 · nối đúng chỗ: Sửa thông tin (lưu + Hoàn tác), ⋯ dòng không tải lại cả trang khi hẹp, kết quả PA, hai lưới điểm', () => {
    const s = doc('web/src/modules/students/StudentManagePanel.tsx');
    assert((s.match(/lamMoiSuaHoSo\(/g) ?? []).length === 2, 'lưu và Hoàn tác phải cùng một hàm');
    assert(/onDone\(hep\);/.test(s), 'báo nơi gọi lần lưu hẹp');
    assert(/onDone=\{\(hep\) => \(hep === true \? setMo\(null\) : xong\(\)\)\}/.test(doc('web/src/modules/classes/thaoTacDongHocVien.tsx')), '⋯ dòng');
    assert(/else if \(x === '\/my-work' && !vuaTai\) invalidate\(duong\);/.test(doc('web/src/modules/classes/DauTrangLop.tsx')), 'trang lớp phải tự gọi viec-theo-em khi /my-work bị vô hiệu');
    assert(/!ct\.yeuCauCase && !ct\.interventions\.some\(\(x: any\) => x\.yeuCau\)/.test(doc('web/src/modules/cases/CapNhatTuan.tsx')), 'còn thẻ chờ thì phải gọi lại hộp duyệt');
    assert(/if \(thuong && !hoanTac\) quenBanXem\('\/yeu-cau', false\); else invalidate\('\/yeu-cau'\);/.test(doc('web/src/modules/cases/CapNhatTuan.tsx')), 'kết quả PA');
    for (const f of ['web/src/modules/fasttrack/ScoreEntry.tsx', 'web/src/modules/cham/LuoiThuong.tsx']) assert(/\.\.\.\(r\?\.dao && !r\.tuDong( && !r\.doiViec)? \? \[\] : \['\/my-work'\]\)/.test(doc(f)), f);
  });

  /* ---------- máy chủ ---------- */
  const { createApp } = await import('../app.ts');
  const { createSession, SESSION_COOKIE } = await import('../auth.ts');
  const may = createApp().listen(0);
  const ve = new Map<number, string>();
  const goi = async (uid: number, url: string, method = 'GET', body?: unknown) => {
    if (!ve.has(uid)) ve.set(uid, createSession(uid));
    const r = await fetch(`http://127.0.0.1:${(may.address() as any).port}/api${url}`, { method, headers: { cookie: `${SESSION_COOKIE}=${ve.get(uid)}`, 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
    const chu = await r.text();
    return { ma: r.status, chu, j: (() => { try { return JSON.parse(chu); } catch { return null; } })() };
  };
  const chup = async (vai: number[], ds: string[]) => {
    const ra = new Map<string, string>();
    for (const v of vai) for (const u of ds) { const r = await goi(v, u); assert(r.ma < 500, `${u} trả ${r.ma}`); ra.set(`${v} ${u}`, r.chu); }
    return ra;
  };
  const doi = (a: Map<string, string>, b: Map<string, string>) => [...a].filter(([k, x]) => b.get(k) !== x).map(([k]) => k);
  const so = (sql: string, ...a: unknown[]) => (conn.prepare(sql).get(...a) as any)?.id as number;
  const LOP = so("SELECT id FROM classes WHERE code = 'MB FT 101'");
  const GVCN = so("SELECT user_id AS id FROM teacher_assignments WHERE class_id = ? AND is_core = 1 AND status = 'active'", LOP);
  const QT = so("SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'system_admin' ORDER BY ur.id LIMIT 1");
  const HEAD = P.mbManager.userId as number;
  const TVV = (await import('../platform/accounts.ts') as any).createAccount(P.admin, { email: `dot20b.tvv${(await import('../platform/accounts.ts') as any).EMAIL_SUFFIX}`, password: 'matkhau-dot20b', fullName: 'Thử D20B TVV', roles: [{ role: 'consultant', branches: ['MB'] }] }).userId as number;
  const VAI = [GVCN, HEAD, QT];
  try {
    await checkAsync('D20B-6 · máy chủ: sửa ô hẹp thì mọi đường KHÔNG gọi lại đều y nguyên (GVCN, Head, Quản trị)', async () => {
      const sid = so("SELECT student_id AS id FROM enrollments WHERE class_id = ? AND status = 'active' ORDER BY student_id LIMIT 1", LOP);
      const ngoai = [`/students/${sid}/y-thuc?pham-vi=tat-ca`, `/students/${sid}/bai-tren-lop`, ...['overview', 'hv-cu', 'xep-lich', 'diem-theo-luot', 'xoa-ket-thuc', 'bao-cao-ph', 'y-thuc'].map((x) => `/classes/${LOP}/${x}`), `/cases?classId=${LOP}&kemTam=1`];
      const chiNgoaiGhiChu = [`/classes/${LOP}/roster`, `/classes/${LOP}/viec-theo-em?chi=toi`, '/hoc-vien-lop', '/tong-quan', '/my-work'];
      const cu = (await goi(QT, `/students/${sid}`)).j;
      const ghiChuCu = (conn.prepare('SELECT note FROM students WHERE id = ?').get(sid) as any).note;
      for (const than of [{ note: 'Ghi chú thử đợt 20b' }, { phone: '0912345678' }, { dob: '2009-03-04' }, { email: 'dot20b@example.com' }, { parentName: 'Phụ huynh thử', parentPhone: '0987654321' }]) {
        const ds = 'note' in than ? [...ngoai, ...chiNgoaiGhiChu] : 'dob' in than ? ngoai.filter((u) => !/(diem-theo-luot|bao-cao-ph)$/.test(u)) : ngoai;   // N460: ngày sinh có gọi lại hai đường này (D20B-2)
        const a = await chup(VAI, ds);
        /* N412: Ghi chú chỉ TVV sửa; người khác lưu ô khác thì trả lời cũng không kèm Ghi chú. */
        const r = await goi('note' in than ? TVV : QT, `/students/${sid}`, 'PATCH', than);
        assert(('note' in (r.j ?? {})) === ('note' in than), `PATCH ${JSON.stringify(than)}: trường note trong trả lời`);
        assert(r.ma === 200, `PATCH ${JSON.stringify(than)}: ${r.ma} ${r.chu.slice(0, 160)}`);
        const lech = doi(a, await chup(VAI, ds));
        assert(!lech.length, `${Object.keys(than)}: ${lech.join(' · ')} đã đổi mà không được gọi lại`);
      }
      conn.prepare('UPDATE students SET note = ? WHERE id = ?').run(ghiChuCu, sid);
      await goi(QT, `/students/${sid}`, 'PATCH', { dob: cu.dob ?? '', email: cu.email ?? '' });
    });

    await checkAsync('D20B-7 · máy chủ: ghi kết quả PA Giữ nguyên / Điều chỉnh không đổi hộp duyệt và số chờ duyệt; PA đang có thẻ chờ thì trả lời có `yeuCau` (web vẫn gọi lại)', async () => {
      const cases: any = await import('../cases/cases.ts');
      const { issuesForTopic } = await import('../../../shared/domain/index.ts') as any;
      const GV = P.lrTeacher.userId as number;
      for (const [i, than] of [
        { decision: 'keep', outcome: 'partial', note: 'Nghe số đã khá hơn, tên riêng còn sai' },
        { decision: 'adjust', outcome: 'insufficient', note: 'Tuần này chưa có bài nghe mới để nhìn', decisionNote: 'Đổi giờ học buổi tối', adjust: { description: 'Tự học Listening — nghe chép 15 phút buổi sáng' } },
      ].entries()) for (const hoi of [false, true]) {
        const sid = Number(conn.prepare("INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) SELECT ?, ?, ?, branch_id, 'active', created_at FROM classes WHERE id = ?")
          .run(`PISA-D20B-${i}${+hoi}`, `Học viên D20B ${i}${+hoi}`, `hoc vien d20b ${i}${+hoi}`, LOP).lastInsertRowid);
        conn.prepare("INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?, ?, 'active', '2026-07-27', '2026-07-27T01:00:00.000Z')").run(sid, LOP);
        conn.prepare("INSERT INTO learning_cycles (student_id, seq, route, started_at, status, created_at) VALUES (?, 1, 'LT1', '2026-07-27', 'active', '2026-07-27T01:00:00.000Z')").run(sid);
        const c = cases.reportIssue(P.lrTeacher, { studentId: sid, topic: 'listening', title: `Nghe chi tiết còn yếu (D20B ${i}${+hoi})`, summary: 'HV bỏ sót số và tên riêng ở Section 2, sai nhiều câu điền từ.',
          primaryCode: issuesForTopic('listening')[0].code, idempotencyKey: `d20b-${i}${+hoi}` });
        const d = cases.recordIntervention(P.lrTeacher, c.id, { kind: 'self_study', description: 'Tự học Listening — nghe chép 15 phút mỗi ngày', performerSelf: true, status: 'started', startedDate: TODAY });
        const iv = d.interventions.find((x: any) => x.kind === 'self_study').id;
        if (hoi) cases.updateResult(P.lrTeacher, iv, { decision: 'ask_manager', outcome: 'partial', note: 'Nghe số đã khá hơn nhưng chậm', decisionNote: 'Nhờ Head xem giúp hướng bổ trợ' });
        const ds = ['/yeu-cau', `/yeu-cau?studentId=${sid}`, '/yeu-cau/dem', '/yeu-cau/dem?cuaToi=1'];
        const vai = [GV, ...VAI];
        const a = await chup(vai, ds);
        const r = await goi(GV, `/interventions/${iv}/result`, 'POST', than);
        assert(r.ma === 200, `${than.decision}: ${r.ma} ${r.chu.slice(0, 200)}`);
        const coThe = !!r.j.yeuCauCase || r.j.interventions.some((x: any) => x.yeuCau);
        assert(coThe === hoi, `${than.decision}: dấu thẻ chờ sai (${coThe})`);
        if (hoi) continue;
        const lech = doi(a, await chup(vai, ds));
        assert(!lech.length, `${than.decision}: ${lech.join(' · ')} đã đổi`);
      }
    });

    await checkAsync('D20B-8 · máy chủ: lưu điểm có `dao` mà không kèm `doiViec` thì danh sách việc và số chờ duyệt y nguyên; nhập lần đầu luôn kèm `doiViec`', async () => {
      const o = conn.prepare(`SELECT a.id AS at, sc.skill, sc.band FROM assessment_scores sc JOIN assessment_attempts a ON a.id = sc.attempt_id
        WHERE a.kind = 'mock' AND a.status != 'cancelled' AND sc.band BETWEEN 3 AND 7 AND sc.skill IN ('listening','reading','writing1','writing2','speaking') ORDER BY sc.skill, a.id DESC`).all() as any[];
      const chon = ['listening', 'reading', 'writing1', 'writing2', 'speaking'].flatMap((k) => o.filter((x) => x.skill === k).slice(0, 2));
      const ds = ['/my-work', '/my-work?nguoi=tat-ca', '/yeu-cau/dem?cuaToi=1'];
      let coDao = 0;
      for (const x of chon) {
        const a = await chup(VAI, ds);
        const r = await goi(QT, `/attempts/${x.at}/scores/${x.skill}`, 'PUT', { band: x.band + 0.5 });
        if (r.ma !== 200 || !r.j?.dao || r.j.tuDong || r.j.doiViec) continue;
        coDao += 1;
        const lech = doi(a, await chup(VAI, ds));
        assert(!lech.length, `${x.skill}: ${lech.join(' · ')} đã đổi dù không có dấu doiViec`);
      }
      assert(coDao >= 2, `cần ít nhất 2 lần sửa đè không đổi việc, mới có ${coDao} / ${chon.length}`);
      const trong = conn.prepare(`SELECT sk.attempt_id AS at, sk.skill FROM attempt_skills sk JOIN assessment_attempts a ON a.id = sk.attempt_id LEFT JOIN assessment_scores sc ON sc.attempt_id = sk.attempt_id AND sc.skill = sk.skill
        WHERE a.kind = 'mock' AND a.status = 'planned' AND sc.id IS NULL AND sk.skill IN ('listening','reading') ORDER BY a.id LIMIT 5`).all() as any[];
      let nhapDau = 0;
      for (const x of trong) { const r = await goi(QT, `/attempts/${x.at}/scores/${x.skill}`, 'PUT', { band: 5 }); if (r.ma === 200) { nhapDau += 1; assert(r.j?.dao && r.j.doiViec, 'nhập lần đầu: có Hoàn tác (N539 ⑦) và dấu doiViec'); } }
      assert(nhapDau > 0 || !trong.length, 'không nhập được ô trống nào');
    });
  } finally { may.close(); }
}
