/** PHÉP KIỂM ĐỢT 63, phần 63c · Điểm, Case, Tuyến (`docs/superpowers/specs/2026-12-30-dot-63/ke-hoach.md`). Mỗi ca cuộn lại (`thu`). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { YThucTestKit } from './yThuc.tests.ts';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');

export async function runPrDot63cTests(t: YThucTestKit) {
  const { check, assert, conn, P, TODAY, addDays, classId } = t as any;
  console.log('\nĐợt 63c · Hoàn tác xoá điểm, Case có người viết, Hoàn tác dời một kỹ năng, chữ và hình');
  const d: any = await import('../../../shared/domain/index.ts');
  const intake: any = await import('../classes/intake.ts');
  const att: any = await import('../fasttrack/attempts.ts');
  const absence: any = await import('../fasttrack/absence.ts');
  const ss: any = await import('../fasttrack/skillSchedule.ts');
  const ht: any = await import('../fasttrack/hoanTacDiem.ts');
  const hl: any = await import('../keHoach/hoanTacLich.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const cases: any = await import('../cases/cases.ts');
  const week: any = await import('../platform/week.ts');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const { tx, chayHenNgay }: any = await import('../db.ts');

  const ma = (f: string) => fs.readFileSync(path.join(REPO, f), 'utf8').replace(/\r\n/g, '\n');
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const TRA_LAI = new Error('trả lại');
  const thu = (fn: () => void) => () => { xoaNho(); try { tx(() => { fn(); throw TRA_LAI; }); } catch (e) { if (e !== TRA_LAI) throw e; } finally { xoaNho(); } };
  const lam = <T>(fn: () => T): T => { xoaNho(); const r = fn(); xoaNho(); return r; };
  const HEAD = P.mbManager, GV = P.admin, FT = classId('MB FT 101'), T2 = week.mondayOf(TODAY) as string;
  const pid = (w: string) => week.ensurePeriod(w).id as number;
  let so = 0;
  const hvFt = () => {
    so += 1;
    const sid = intake.commitIntake(P.admin, { classId: FT, rows: [{ fullName: `Thu D63c ${so}`, target: 6.5, dob: '2010-01-01', email: `dot63c.${so}@thu.vn` }], idempotencyKey: `dot63c-${so}` }).studentIds[0] as number;
    const cy = one(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid).id as number;
    for (const a of all('SELECT id FROM assessment_attempts WHERE cycle_id = ?', cy)) {
      for (const b of ['attempt_skills', 'attempt_schedule_history', 'assessment_scores']) conn.prepare(`DELETE FROM ${b} WHERE attempt_id = ?`).run(a.id);
      conn.prepare('DELETE FROM assessment_attempts WHERE id = ?').run(a.id);
    }
    const mt = lam(() => att.createAttempt(HEAD, { studentId: sid, cycleId: cy, attemptNo: 1, periodId: pid(T2) })).id as number;
    return { sid, cy, mt };
  };
  const nhap = (aid: number, skill: string, patch: object, p = GV) => lam(() => { const r = att.saveScore(p, aid, skill, patch, TODAY, { hoanTacXoa: true }); chayHenNgay(); return r; });
  const S: object = { band: 3.5, nhanXet: 'nói ngắn', gvCham: { performerName: 'GV ngoài' } };
  const THAP: [string, object][] = [['listening', { rawScore: 8, nhanXet: 'nghe yếu' }], ['reading', { rawScore: 9, nhanXet: 'đọc chậm' }], ['writing1', { criteria: [3, 3, 3, 3], nhanXet: 'thiếu ý' }],
    ['writing2', { criteria: [3, 4, 3, 3], nhanXet: 'sai ngữ pháp' }], ['speaking', S]];
  const NGHE = { rawScore: 8, nhanXet: 'nghe yếu' };
  const nhapHet = (aid: number, bo?: string) => { for (const [k, x] of THAP) if (k !== bo) nhap(aid, k, x); };
  const xoaDiem = (aid: number, k: string) => nhap(aid, k, k === 'listening' || k === 'reading' ? { rawScore: null } : { criteria: [null, null, null, null], band: undefined });
  const caseMo = (aid: number) => all(`SELECT id, topic, tam FROM sos_cases WHERE attempt_id = ? AND status != 'done' ORDER BY id`, aid);
  const viecCho = (aid: number) => all(`SELECT id FROM sos_coordination_actions WHERE attempt_id = ? AND status = 'pending'`, aid).length;
  const CAC_BANG = all(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT IN ('audit_logs', 'ghi_dao')`).map((r) => r.name as string);
  const moiBang = () => { lam(() => chayHenNgay()); return new Map(CAC_BANG.map((b): [string, string[]] => [b, all(`SELECT * FROM "${b}"`).map((r) => JSON.stringify(r))])); };
  const lech = (a: Map<string, string[]>, b: Map<string, string[]>) => [...a.keys()].flatMap((x) => {
    const u = a.get(x)!, v = b.get(x)!, su = new Set(u), sv = new Set(v);
    return u.length === v.length && u.every((r) => sv.has(r)) ? [] : [`${x}: mất ${u.filter((r) => !sv.has(r)).slice(0, 2).join(' ')} · thừa ${v.filter((r) => !su.has(r)).slice(0, 2).join(' ')}`];
  });
  const hoanTac = (dao: unknown, p = GV) => lam(() => { const r = ht.hoanTacSuaDiem(p, dao); chayHenNgay(); return r; });

  // ---------------------------------------------------------------- ý 1 · xoá trắng điểm có Hoàn tác
  check('D63c-1a · xoá trắng một điểm của HV đã ra SOS: SOS về tạm, rút việc (N541) và báo "về tạm"; Hoàn tác trả MỌI bảng như trước; môn nào cũng vậy', thu(() => {
    const h = hvFt(), sai: string[] = [];
    nhapHet(h.mt);
    assert(viecCho(h.mt) > 0 && caseMo(h.mt).some((c) => !c.tam), 'ca vô nghĩa: chưa ra SOS');
    for (const [k] of THAP) {
      const truoc = moiBang(), r = xoaDiem(h.mt, k);
      bang([!!r.dao, r.sosVeTam, r.result.chot, viecCho(h.mt)], [true, true, false, 0], `xoá ${k}`);
      hoanTac(r.dao);
      sai.push(...lech(truoc, moiBang()).map((x) => `${k} · ${x}`));
    }
    bang(sai, [], 'lệch');
  }));
  check('D63c-1b · xoá điểm khi lượt chưa ra SOS: có Hoàn tác, không báo "về tạm"; xoá lần hai (ô đã trống) và Thi lại thì không có Hoàn tác ở đường này', thu(() => {
    const h = hvFt();
    nhap(h.mt, 'listening', { rawScore: 8, nhanXet: 'nghe yếu' });
    const truoc = moiBang(), r = xoaDiem(h.mt, 'listening');
    bang([!!r.dao, r.sosVeTam ?? null], [true, null], 'lần đầu');
    hoanTac(r.dao);
    bang(lech(truoc, moiBang()), [], 'lệch');
    xoaDiem(h.mt, 'listening');
    bang(xoaDiem(h.mt, 'listening').dao ?? null, null, 'ô đã trống');
  }));
  check('D63c-1c · đã có người nhập lại ô vừa xoá: Hoàn tác báo 409, điểm mới giữ nguyên; người khác 403', thu(() => {
    const h = hvFt();
    nhapHet(h.mt);
    const r = xoaDiem(h.mt, 'reading');
    const ma409 = (fn: () => unknown) => { try { fn(); return null; } catch (e: any) { return e.status; } };
    bang(ma409(() => hoanTac(r.dao, HEAD)), 403, 'người khác');
    nhap(h.mt, 'reading', { rawScore: 12 }, HEAD);
    bang([ma409(() => hoanTac(r.dao)), one(`SELECT raw_score r FROM assessment_scores WHERE attempt_id = ? AND skill = 'reading'`, h.mt).r], [409, 12], 'nhập lại');
  }));

  // ---------------------------------------------------------------- ý 2 · Case đã có người viết
  const VIET: [string, (id: number) => unknown][] = [
    ['viết mô tả', (id) => cases.suaCase(HEAD, id, { observation: 'Chưa biết triển khai ý, cần luyện dàn bài' })],
    ['đổi tên', (id) => cases.suaCase(HEAD, id, { title: 'Triển khai ý' })],
    ['thêm vấn đề', (id) => { const c = one('SELECT topic FROM sos_cases WHERE id = ?', id).topic, ma2 = d.issuesForTopic(c).map((i: any) => i.code); return cases.suaCase(HEAD, id, { nhom: ma2.slice(0, 2), observation: one('SELECT observation o FROM case_issues WHERE case_id = ?', id)?.o ?? 'Chưa biết triển khai ý' }); }],
  ];
  for (const [ten, viet] of VIET) for (const tam of [true, false]) {
    check(`D63c-2 · Head ${ten} ở Case ${tam ? 'tạm' : 'thật'} rồi GV Hoàn tác điểm: Case vẫn mở, câu trả về nêu tên; lưu tiếp ô khác không rút Case đó`, thu(() => {
      const h = hvFt();
      if (!tam) nhapHet(h.mt, 'listening');
      const r = nhap(h.mt, 'listening', NGHE), c = caseMo(h.mt).find((x) => x.topic === 'listening');
      assert(c && !!c.tam === tam, `ca vô nghĩa: ${JSON.stringify(c)}`);
      lam(() => viet(c.id));
      const kq = hoanTac(r.dao), sau = one('SELECT status, tam FROM sos_cases WHERE id = ?', c.id);
      bang([sau?.status === 'done', kq.giuCase?.length, one(`SELECT band b FROM assessment_scores WHERE attempt_id = ? AND skill = 'listening'`, h.mt)?.b ?? null], [false, 1, null], JSON.stringify([sau, kq.giuCase]));
      bang([sau.tam, viecCho(h.mt)], [0, 0], 'Case thường, không còn việc SOS');
      nhap(h.mt, 'reading', { rawScore: 9 });
      assert(one('SELECT status FROM sos_cases WHERE id = ?', c.id).status !== 'done', 'lưu ô khác thì Case bị rút');
    }));
  }
  check('D63c-2d · Case trống thì Hoàn tác vẫn rút; sửa điểm lên đạt (không phải Hoàn tác) thì Case tạm có mô tả vẫn vào lịch sử "Đã rút" như N406 ④', thu(() => {
    const h = hvFt(), r = nhap(h.mt, 'listening', NGHE), c = caseMo(h.mt)[0];
    const kq = hoanTac(r.dao);
    bang([caseMo(h.mt), kq.giuCase ?? null], [[], null], 'Case trống');
    nhap(h.mt, 'listening', NGHE);
    const c2 = caseMo(h.mt)[0];
    lam(() => VIET[0][1](c2.id));
    nhap(h.mt, 'listening', { rawScore: 38 });
    bang([!!c, one('SELECT status FROM sos_cases WHERE id = ?', c2.id)?.status], [true, 'done'], 'sửa lên đạt');
  }));

  // ---------------------------------------------------------------- ý 5, 6 · dời một kỹ năng
  const doi = (aid: number, skill: string, w: string, p = HEAD) => lam(() => hl.emCoHoanTac(p, true, { attemptId: aid }, () => ss.setSkillWeek(p, aid, skill, pid(w), { force: true, today: TODAY })));
  const traLich = (dao: unknown, p = HEAD) => lam(() => { const r = hl.hoanTacXep(p, dao); chayHenNgay(); return r; });
  const W3 = addDays(T2, 14);
  check('D63c-5a · dời lịch một kỹ năng rồi Hoàn tác: MỌI bảng như trước (kỹ năng đang xếp; kỹ năng đã vắng; kỹ năng đã huỷ ở lượt đã ra SOS)', thu(() => {
    const sai: string[] = [], thuDoi = (ten: string, aid: number, skill: string, w: string) => {
      const truoc = moiBang(), r = doi(aid, skill, w);
      assert(r.dao, `${ten}: không có Hoàn tác`);
      traLich(r.dao);
      sai.push(...lech(truoc, moiBang()).map((x) => `${ten} · ${x}`));
    };
    pid(W3); pid(addDays(T2, 7));
    const a = hvFt();
    thuDoi('đang xếp', a.mt, 'speaking', W3);
    const b = hvFt();
    nhap(b.mt, 'speaking', { noShow: true });
    lam(() => absence.baoVang(HEAD, b.mt, 'reading', null, TODAY));
    thuDoi('vắng một lần', b.mt, 'reading', W3);
    const c = hvFt();
    nhapHet(c.mt, 'speaking');
    lam(() => absence.huyDiemKn(P.admin, c.mt, 'speaking', true, 'HV không thi'));
    assert(viecCho(c.mt) > 0, 'ca vô nghĩa: lượt chưa ra SOS');
    thuDoi('đã huỷ, SOS về tạm', c.mt, 'speaking', W3);
    thuDoi('đã huỷ, cùng tuần', c.mt, 'speaking', T2);
    const e = hvFt();
    lam(() => doi(e.mt, 'speaking', addDays(T2, 7)));
    thuDoi('dời lần hai trong ngày', e.mt, 'speaking', W3);
    bang(sai, [], 'lệch');
  }));
  check('D63c-5b · HV vắng duy nhất của lớp: dời lại thì tin "1 HV vắng" mất, Hoàn tác thì tin có lại đúng HV đó', thu(() => {
    const h = hvFt(), khoa = `vang_lop:${FT}:${T2}`, hv = () => all(`SELECT hv FROM notifications WHERE dedup_key GLOB ? || ':*'`, khoa).flatMap((n) => JSON.parse(n.hv) as number[]);
    lam(() => absence.baoVang(HEAD, h.mt, 'reading', null, TODAY));
    assert(hv().includes(h.sid), 'ca vô nghĩa: không có tin vắng');
    const r = doi(h.mt, 'reading', W3);
    assert(!hv().includes(h.sid), 'dời xong tin vẫn kể HV');
    traLich(r.dao);
    bang(hv().includes(h.sid), true, 'sau Hoàn tác');
  }));
  check('D63c-5c · GVCN dời kỹ năng của tuần đã qua (việc GVCN vốn làm được) thì tự Hoàn tác được; người khác không Hoàn tác hộ', thu(() => {
    const h = hvFt(), cu = addDays(T2, -14), cu2 = addDays(T2, -7);
    conn.prepare('UPDATE attempt_skills SET planned_period_id = ? WHERE attempt_id = ?').run(pid(cu), h.mt);
    conn.prepare('UPDATE assessment_attempts SET planned_period_id = ? WHERE id = ?').run(pid(cu), h.mt);
    const gvcn = loadPrincipal(one("SELECT user_id u FROM teacher_assignments WHERE class_id = ? AND is_core = 1 AND status = 'active' ORDER BY id LIMIT 1", FT).u);
    const KHAC = loadPrincipal(one(`SELECT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'consultant' LIMIT 1`).u);
    pid(cu2);
    const truoc = moiBang(), r = doi(h.mt, 'reading', cu2, gvcn);
    let loi = null;
    try { traLich(r.dao, KHAC); } catch (e: any) { loi = e.status; }
    bang(loi, 403, 'người khác');
    traLich(r.dao, gvcn);
    bang(lech(truoc, moiBang()), [], 'lệch');
  }));

  // ---------------------------------------------------------------- ý 7, 9 · chữ, số buổi
  check('D63c-7 · thẻ chờ Head của Case MT ghi "Case {kỹ năng} · MTn", không chữ thô; Case có tên người đặt thì giữ tên đó', thu(() => {
    const h = hvFt();
    nhapHet(h.mt);
    const c = caseMo(h.mt).find((x) => x.topic === 'reading')!;
    conn.prepare(`INSERT INTO yeu_cau_duyet (loai, phan_loai, doi_tuong_loai, doi_tuong_id, hoc_vien_id, nguoi_xin, ly_do, du_lieu, trang_thai, tao_luc) VALUES ('ket_thuc_case', 'hoc-thuat', 'sos_case', ?, ?, ?, 'đã đọc tốt hơn', '{}', 'cho', ?)`).run(c.id, h.sid, P.lrTeacher.userId, `${TODAY}T01:00:00.000Z`);
    const the = () => { xoaNho(); return yc.theCuaDoiTuong('sos_case', [c.id])[0]; };
    bang([the().truong.ht[0], the().dong[0]], ['Case Reading · MT1', 'Case Reading · MT1'], 'tên máy đặt');
    conn.prepare('UPDATE sos_cases SET title = ? WHERE id = ?').run('Reading không đạt', c.id);
    bang(the().truong.ht[0], 'Case Reading · MT1', 'tên máy đặt đã ghi vào Case');
    conn.prepare('UPDATE sos_cases SET title = ? WHERE id = ?').run('Đọc chậm passage 3', c.id);
    bang(the().truong.ht[0], 'Đọc chậm passage 3', 'tên người đặt');
  }));
  check('D63c-9 · Số buổi: 2.5 · 2,5 · 2. báo "Nhập số nguyên"; 2, 0, để trống nhận; 61, -1 báo khoảng; ô gõ đủ chữ, không cắt', () => {
    bang(['2.5', '2,5', '2.', 2.5].map(d.kiemSoBuoiTuan), Array(4).fill('Nhập số nguyên'), 'không nguyên');
    bang(['2', 0, '', null, '60'].map(d.kiemSoBuoiTuan), [null, null, null, null, null], 'nhận');
    bang(['61', '-1', 'a'].map(d.kiemSoBuoiTuan), Array(3).fill('Từ 0 đến 60 buổi'), 'ngoài khoảng');
    assert(/maxLength=\{4\} \{\.\.\.o\('so-buoi-tuan'\)\}/.test(ma('web/src/modules/cases/CapNhatTuan.tsx')), 'ô Số buổi');
  });
  check('D63c-web · ý 1, 3 đến 8 nối đúng chỗ ở web', () => {
    const w = (f: string) => ma(`web/src/modules/${f}`);
    assert(/r\.sosVeTam \? t\('Đã bỏ điểm \{mon\}\{ai\} — \{viec\}'/.test(w('fasttrack/ScoreEntry.tsx')), '1 câu báo');
    assert(/MoCaseTaiCho\.Provider value=\{\(id\) => \{ if \(!kv\?\.mo\(id, true\)\) xem\.vao/.test(w('congViec/PanelViec.tsx')), '3 Tuyến mở đúng dòng');
    assert(/\n +\{daXoa\.map\(\(x\) => <DongDaXoaKq/.test(w('cases/CasePanel.tsx')), '4 dòng Khôi phục');
    const mt = w('fasttrack/HopThaoTacMt.tsx');
    assert(/\/week`, \{[^}]*hoanTac: true \}/.test(mt) && /baoXepCoHoanTac\(toast, \[daoLich\]/.test(mt), '5 Hoàn tác');
    assert(/!laThuong && \(row\.sit === 'cancelled' \|\| row\.sit === 'absent'\)/.test(mt) && ['cham/thaoTacO.tsx', 'fasttrack/PhieuMt.tsx', 'test/keHoach/HopKyNang.tsx'].every((f) => /sit: /.test(w(f))), '6 cùng tuần');
    assert(!/cô chấm|Điểm giáo viên tự chấm/.test(w('cases/CasePanel.tsx')) && !/t\('Người chấm/.test(w('fasttrack/HopNhapDiemHop.tsx')), '7 tên cũ');
    assert(/tam=\{veTam\}/.test(w('congViec/PanelViec.tsx')) && /tenVua\(tenNguoi\)/.test(w('yThuc/KhoiTuyen.tsx')), '8 chip tạm, tên dài');
  });
}
