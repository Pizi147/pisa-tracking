/**
 * PHÉP KIỂM ĐỢT 53b (`docs/superpowers/specs/2026-12-26-dot-53/ke-hoach.md`, việc 3 đến 7): năm lỗi treo. Mỗi ca ghi trong một giao dịch rồi cuộn lại (`thu`).
 */
import fs from 'node:fs';
import { HD_ADMIN } from '../../../shared/huongDan/admin.ts';
import { EN } from '../../../shared/i18n/en.ts';
import { emailThu } from '../seed/emailThu.ts';
import { tieuChiThu } from '../seed/tieuChiThu.ts';

export async function runPrDot53bTests(t: any) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays, classId } = t;
  console.log('\nĐợt 53b · năm lỗi treo');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho, soCauSql, chayTrongRequest } = await import('../platform/nguCanhRequest.ts');
  const { tx } = await import('../db.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const intake: any = await import('../classes/intake.ts');

  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const thu = (fn: () => void) => () => {
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const CUON = new Error('cuộn lại');
  /** Chạy trong savepoint rồi cuộn lại; lỗi thì ném tiếp. */
  const cuon = (fn: () => void): void => { xoaNho(); try { tx(() => { fn(); throw CUON; }); } catch (e) { if (e !== CUON) throw e; } finally { xoaNho(); } };
  let so = 0;
  const nguoi = (role: string, cn = 'MB') => loadPrincipal(accounts.createAccount(P.admin, { email: `d53b.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-dot53', fullName: `Thử D53b ${so}`, roles: [{ role, branches: [cn] }] }).userId);

  // ---------------------------------------------------------------- Việc 3
  const CHAN = 'Head hoặc TVV đặt KCK';
  const ft = classId('MB FT 101');
  /** Lớp thường MB có từ 3 HV đang học, lộ trình chưa có KCK, chưa có quyết định chuyển lớp. */
  const nguonKck = () => {
    const ds = conn.prepare(`SELECT e.class_id lop, s.id sid, cy.id cy FROM enrollments e JOIN classes c ON c.id = e.class_id AND c.status = 'active' AND c.is_fast_track = 0 AND c.kind IN ('FOU', 'PRE', 'ELE', 'BE', 'IE')
        JOIN students s ON s.id = e.student_id AND s.status = 'active' AND s.archived_at IS NULL JOIN learning_cycles cy ON cy.student_id = s.id AND cy.status = 'active' AND cy.khong_cam_ket = 0
      WHERE e.status = 'active' AND c.branch_id = (SELECT id FROM branches WHERE code = 'MB') AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop l WHERE l.student_id = s.id AND l.trang_thai = 'cho') ORDER BY e.class_id, s.id`).all() as any[];
    const lop = [...new Set(ds.map((x) => x.lop))].find((l) => ds.filter((x) => x.lop === l).length >= 3);
    assert(lop, 'không có lớp thường đủ ba HV để thử');
    return { lop, hv: ds.filter((x) => x.lop === lop).slice(0, 3) };
  };
  const thuHai = (k: number) => { const d = new Date(`${TODAY}T00:00:00Z`).getUTCDay(); return addDays(TODAY, (((8 - d) % 7) || 7) + 7 * (k - 1)); };
  const lenFt = (p: any, lop: number, ds: [number, string | number | null][], tuan: string) => {
    xoaNho();
    return lenh.raLenh(p, { lopNguonId: lop, boiCanh: 'giua-khoa', tuanChung: tuan, dongs: ds.map(([studentId, mucTieu]) => lenh.dongTuBody({ studentId, huong: 'fast_track', toClassId: ft, lyDo: 'D53b', mucTieu })) });
  };
  const kckLenh = (sid: number) => one(`SELECT khong_cam_ket k FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`, sid)?.k ?? null;
  const kckHv = (sid: number) => one(`SELECT khong_cam_ket k FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid)?.k ?? null;

  check('D53b-3 · chuyển lên FT, gõ "6.5 KCK" hoặc "KCK": Admin thì dòng đó báo, HV khác cùng lô vẫn chuyển; Head, GĐCN, TVV, CX, Quản trị đặt được (từ tuần sau và Ngay hôm nay)', thu(() => {
    const { lop, hv: [a, b] } = nguonKck();
    for (const [vai, p, duoc] of [['QT', P.admin, true], ['Head', P.mbManager, true], ['GĐCN', nguoi('branch_director'), true], ['TVV', nguoi('consultant'), true], ['CX', nguoi('cx'), true], ['Admin', nguoi('office_admin'), false]] as const)
      for (const chu of ['6.5 KCK', 'KCK']) for (const tuan of [thuHai(1), TODAY]) cuon(() => {
        const ten = `${vai} "${chu}" ${tuan === TODAY ? 'hôm nay' : 'tuần sau'}`;
        const r = lenFt(p, lop, [[a.sid, chu], [b.sid, 6.5]], tuan);
        const loi = r.failed.map((f: any) => `${f.studentId === a.sid ? 'A' : 'B'} ${f.message}`).join();
        assert(loi === (duoc ? '' : `A ${CHAN}`) && r.ok.join() === (duoc ? [a.sid, b.sid] : [b.sid]).join(), `${ten}: ok ${r.ok} · lỗi "${loi}"`);
        const doc = tuan === TODAY ? kckHv : kckLenh;
        assert(doc(a.sid) === (duoc ? 1 : tuan === TODAY ? 0 : null) && doc(b.sid) === 0, `${ten}: KCK A ${doc(a.sid)} · B ${doc(b.sid)}`);
      });
  }));

  check('D53b-3 · KCK đã có thì Admin không bị chặn: đổi tuần quyết định Head đặt KCK, HV sẵn KCK gửi lại ô cũ, bỏ trống Target để máy điền; lệnh máy ra khi thẻ tự duyệt', thu(() => {
    const { lop, hv: [a, b, c] } = nguonKck(), ad = nguoi('office_admin');
    lenFt(P.mbManager, lop, [[a.sid, '6.5 KCK']], thuHai(1));
    const id = one(`SELECT id FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`, a.sid).id;
    xoaNho(); lenh.suaLenh(ad, id, { tuan: thuHai(2) });
    const l = one('SELECT tuan_bat_dau t, khong_cam_ket k FROM lenh_chuyen_lop WHERE id = ?', id);
    assert(l.t === thuHai(2) && l.k === 1, `Admin đổi tuần: ${JSON.stringify(l)}`);
    conn.prepare('UPDATE learning_cycles SET khong_cam_ket = 1, target_score = 6.5 WHERE id IN (?, ?)').run(b.cy, c.cy);
    const r = lenFt(ad, lop, [[b.sid, '6.5 KCK'], [c.sid, null]], thuHai(1));
    assert(!r.failed.length && kckLenh(b.sid) === 1 && kckLenh(c.sid) === 1, `HV sẵn KCK: ${JSON.stringify(r.failed)}`);
    cuon(() => {
      conn.prepare(`DELETE FROM lenh_chuyen_lop WHERE student_id = ?`).run(b.sid);
      conn.prepare('UPDATE learning_cycles SET khong_cam_ket = 0 WHERE id = ?').run(b.cy);
      const may = { ...ad, userId: null };
      const m = lenh.raLenh(may, { lopNguonId: lop, boiCanh: 'giua-khoa', tuanChung: thuHai(1), nguoiRaLenh: ad.userId, dongs: [lenh.dongTuBody({ studentId: b.sid, huong: 'fast_track', toClassId: ft, mucTieu: '6.5 KCK' })] });
      assert(!m.failed.length && kckLenh(b.sid) === 1, `lệnh máy: ${JSON.stringify(m.failed)}`);
    });
  }));

  check('D53b-3 · số câu: không gửi KCK, hoặc người được đặt KCK, thì không thêm câu; Admin gửi KCK thêm đúng một câu cho cả lô', thu(() => {
    const { lop, hv } = nguonKck(), ad = nguoi('office_admin');
    conn.prepare(`UPDATE learning_cycles SET khong_cam_ket = 1, target_score = 6.5 WHERE id IN (${hv.map((x: any) => x.cy).join()})`).run();   // sẵn KCK: hai lượt cùng đi hết đường ghi
    const dem = (p: any, chu: string | number) => { let n = 0; cuon(() => chayTrongRequest('POST', () => { const d = soCauSql(); lenFt(p, lop, hv.map((x: any) => [x.sid, chu]), thuHai(1)); n = soCauSql() - d; })); return n; };
    const [adSo, adKck, hSo, hKck] = [dem(ad, 6.5), dem(ad, '6.5 KCK'), dem(P.mbManager, 6.5), dem(P.mbManager, '6.5 KCK')];
    console.log(`      (đo, ba HV một lô: Admin ${adSo} → ${adKck} câu · Head ${hSo} → ${hKck} câu)`);
    assert(adKck - adSo === 1 && hKck === hSo, `Admin ${adSo} → ${adKck} · Head ${hSo} → ${hKck}`);
  }));

  // ---------------------------------------------------------------- Việc 4 (ghi thật qua HTTP: `tx` của từng HV phải COMMIT như trên web)
  const { createApp } = await import('../app.ts');
  const { boLichTuTao, luotThu } = await import('./luotThu.ts');
  const week: any = await import('../platform/week.ts');
  const svc: any = await import('../fasttrack/attempts.ts');
  const kh: any = await import('../keHoach/keHoachTest.ts');
  const scoring: any = await import('../fasttrack/scoring.ts');
  const may = createApp().listen(0);
  const goc = `http://127.0.0.1:${(may.address() as any).port}/api`;
  const phien = new Map<number, string>();
  const goi = async (ai: number, url: string, body?: unknown) => {
    if (!phien.has(ai)) {
      const s = await fetch(`${goc}/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: ai }) });
      phien.set(ai, (s.headers.get('set-cookie') ?? '').split(';')[0]);
    }
    const r = await fetch(`${goc}${url}`, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json', cookie: phien.get(ai)! }, ...(body ? { body: JSON.stringify(body) } : {}) });
    const kq: any = await r.json().catch(() => null);
    xoaNho();
    return { ma: r.status, loi: kq?.error as string | undefined, kq };
  };
  const HEAD = P.mbManager.userId;
  const pid = (k: number) => week.ensurePeriod(week.mondayOf(addDays(TODAY, 7 * k))).id as number;
  /** HV mới ở MB FT 101, MT1 đủ điểm từ hai tuần trước: L (và môn khác) dưới kỳ vọng nên có Case, PA quy chế, việc SOS. */
  const luot = (diem: Record<string, number> = { listening: 4, reading: 5, writing1: 5, writing2: 5, speaking: 5 }) => {
    const ten = `D53b HV ${++so}`;
    intake.commitIntake(P.admin, { classId: ft, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `d53b-${so}` });
    const sid = one('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    const cy = one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", sid).id as number;
    boLichTuTao(conn, cy);
    const id = luotThu(conn, svc.createAttempt, P.admin, { studentId: sid, cycleId: cy, classId: ft, no: 1, periodId: pid(-2) }).id as number;
    conn.prepare('UPDATE assessment_attempts SET lich_su = 0 WHERE id = ?').run(id);   // MT ở tuần trước khi HV vào web thành MT cũ, không thi lại được (T37)
    for (const [k, b] of Object.entries(diem)) svc.saveScore(P.admin, id, k, { ...(k === 'listening' ? { rawScore: scoring.LISTENING_BY_RAW.indexOf(b) } : k === 'reading' ? { rawScore: scoring.READING_BY_RAW.indexOf(b) } : { criteria: tieuChiThu(b) }), lyDo: 'Phép kiểm' });
    xoaNho();
    return { sid, id };
  };
  type Hv = ReturnType<typeof luot>;
  const caseL = (h: Hv) => one(`SELECT id, status s FROM sos_cases WHERE student_id = ? AND category = 'listening' ORDER BY id DESC LIMIT 1`, h.sid);
  const bandL = (h: Hv) => one(`SELECT band b FROM assessment_scores WHERE attempt_id = ? AND skill = 'listening'`, h.id)?.b ?? null;
  /** Xếp hàng loạt Listening của MT1: HV trong `lai` thi lại, HV còn lại chỉ xếp. */
  const xepLo = (ds: Hv[], lai: Hv[] = ds) => goi(HEAD, '/ke-hoach-test/hang-loat', { classId: ft, attemptNo: 1, kyNang: ['listening'], studentIds: ds.map((h) => h.sid), tuan: { listening: pid(1) },
    dotTheoEm: Object.fromEntries(lai.map((h) => [h.sid, 1])), thiLai: Object.fromEntries(lai.map((h) => [h.sid, ['listening']])), lyDo: 'Đề L lỗi', force: true });
  const hoanTac = (dao: number | number[]) => goi(HEAD, '/ke-hoach-test/hoan-tac', { dao });
  /** Mọi bảng trừ nhật ký, bản ghi Hoàn tác, phiên, bộ đếm phiên bản: rowid → cả dòng. */
  const caDb = () => new Map((conn.prepare(`SELECT name n FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT IN ('audit_logs', 'ghi_dao', 'demo_sessions', 'moc_he_thong')`).all() as { n: string }[])
    .map(({ n }) => [n, new Map((conn.prepare(`SELECT rowid AS r_, * FROM ${n}`).all() as any[]).map((d) => [d.r_, JSON.stringify(d)]))]));
  const lech = (a: ReturnType<typeof caDb>) => { const b = caDb(); return [...a].flatMap(([n, x]) => [...new Set([...x.keys(), ...b.get(n)!.keys()])].filter((r) => x.get(r) !== b.get(n)!.get(r)).map((r) => `${n}#${r}: ${x.get(r)} → ${b.get(n)!.get(r)}`)); };
  const inLech = (l: string[]) => `${l.length} dòng\n      ${l.join('\n      ').slice(0, 3000)}`;

  try {
    await checkAsync('D53b-4 · Xếp hàng loạt có Thi lại L cho hai HV: Case L của cả hai đóng; Hoàn tác thì điểm, Case, PA, việc SOS và cả DB y như trước lúc lưu; lưu lại rồi Hoàn tác lần nữa cũng vậy', async () => {
      const a = luot(), b = luot(), truoc = caDb();
      assert(caseL(a)?.s === 'open' && caseL(b)?.s === 'open', `chưa có Case L: ${JSON.stringify([caseL(a), caseL(b)])}`);
      for (const lan of [1, 2]) {
        const r = await xepLo([a, b]);
        assert(r.ma === 200 && r.kq.daLuu === 2 && r.kq.dao && [a, b].every((h) => bandL(h) === null && caseL(h).s === 'done'), `lần ${lan}, lưu: ${r.ma} ${r.loi} ${JSON.stringify(r.kq?.dong?.map((d: any) => d.loi))} ${JSON.stringify([caseL(a), caseL(b)])}`);
        const h = await hoanTac(r.kq.dao), l = lech(truoc);
        assert(h.ma === 200 && !l.length, `lần ${lan}, hoàn tác: ${h.ma} ${h.loi} · còn khác ${inLech(l)}`);
      }
    });

    await checkAsync('D53b-4 · sau lúc lưu có người bình luận ở Case L của một HV: Hoàn tác giữ Case đó, Case của HV kia vẫn mở lại, điểm cả hai về', async () => {
      const a = luot(), b = luot(), r = await xepLo([a, b]);
      conn.prepare(`INSERT INTO viec_binh_luan (loai, ref_id, nguoi_id, noi_dung, tao_luc) VALUES ('case', ?, ?, 'Đã gặp HV', ?)`).run(caseL(a).id, P.coreTeacher.userId, new Date(Date.now() + 5).toISOString());
      const h = await hoanTac(r.kq.dao);
      assert(h.ma === 200 && caseL(a).s === 'done' && caseL(b).s === 'open' && bandL(a) === 4 && bandL(b) === 4, `${h.ma} ${h.loi} · A ${caseL(a).s} ${bandL(a)} · B ${caseL(b).s} ${bandL(b)}`);
    });

    await checkAsync('D53b-4 · lô không có Thi lại thì không chụp thêm phần SOS; lô trộn chỉ chụp cho HV thi lại, Hoàn tác vẫn trả cả lô', async () => {
      const chup = () => one(`SELECT COUNT(*) n FROM ghi_dao WHERE loai = 'ke_hoach.lich.sos'`).n as number;
      const a = luot(), b = luot({ reading: 7 }), truoc = caDb(), n0 = chup();
      const r = await xepLo([b], []);
      assert(r.ma === 200 && r.kq.daLuu === 1 && chup() === n0, `không thi lại: ${r.ma} ${r.loi} · thêm ${chup() - n0} bản chụp`);
      assert((await hoanTac(r.kq.dao)).ma === 200 && !lech(truoc).length, 'hoàn tác lô không thi lại');
      const r2 = await xepLo([a, b], [a]);
      assert(r2.kq.daLuu === 2 && chup() === n0 + 1, `lô trộn: ${JSON.stringify(r2.kq?.dong)} · thêm ${chup() - n0}`);
      const h2 = await hoanTac(r2.kq.dao), l = lech(truoc);
      assert(h2.ma === 200 && !l.length, `lô trộn, hoàn tác: ${h2.ma} ${h2.loi} · còn khác ${inLech(l)}`);
    });

    check('D53b-4 · số câu: lô không có Thi lại không đổi; mỗi HV thi lại thêm trong trần', () => {
      const ba = [luot(), luot(), luot()], trong = [luot({ reading: 7 }), luot({ reading: 7 }), luot({ reading: 7 })];
      const dem = (ds: Hv[], lai: boolean) => chayTrongRequest('POST', () => {
        const d = soCauSql();
        const r = kh.xepHangLoat(P.mbManager, { classId: ft, attemptNo: 1, kyNang: ['listening'], studentIds: ds.map((h) => h.sid), tuan: { listening: pid(1) }, force: true,
          ...(lai ? { dotTheoEm: Object.fromEntries(ds.map((h) => [h.sid, 1])), thiLai: Object.fromEntries(ds.map((h) => [h.sid, ['listening']])) } : {}) });
        assert(r.daLuu === ds.length, JSON.stringify(r.dong));
        return soCauSql() - d;
      });
      const [k1, k3, l1, l3] = [dem(trong.slice(0, 1), false), dem(trong.slice(1), false), dem(ba.slice(0, 1), true), dem(ba.slice(1), true)];
      console.log(`      (đo: không thi lại, 1 HV ${k1} · 2 HV ${k3} câu; thi lại, 1 HV ${l1} · 2 HV ${l3} câu)`);
      assert(k3 - k1 <= 65 && l3 - l1 <= 155, `mỗi HV thêm: không thi lại ${k3 - k1} (trần 65) · thi lại ${l3 - l1} (trần 155)`);   // trước Đợt 53b: 60 · 98
    });

    // ---------------------------------------------------------------- Việc 5
    await checkAsync('D53b-5 · HV đã sang chi nhánh khác, mở MT ở lớp cũ: Head chi nhánh cũ kiêm GV lớp mới, Admin chi nhánh cũ giữ việc MT của HV thấy nút Xoá kỹ năng tắt, đúng với lúc bấm (403); HV còn ở chi nhánh cũ thì sáng và xoá được; Quản trị không đổi', async () => {
      const h = luot({ listening: 7 }), ad = nguoi('office_admin'), lopMoi = classId('CP FT 110');
      const headGv = loadPrincipal(accounts.createAccount(P.admin, { email: `d53b.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-dot53', fullName: `Thử D53b ${so}`, roles: [{ role: 'manager', branches: ['MB'] }, { role: 'teacher', branches: ['CP'] }] }).userId);
      const mo = (p: any) => goi(p.userId, `/attempts/${h.id}`);
      const bam = async (p: any, skipped: boolean) => (await goi(p.userId, `/attempts/${h.id}/skills/speaking/skip`, { skipped })).ma;
      const vai = [['Head kiêm GV lớp mới', headGv, false], ['Admin giữ việc MT', ad, false], ['Quản trị', P.admin, true]] as const;
      for (const [ten, p] of vai) {
        const c = (await mo(p)).kq?.viewer?.canSkipSkill, b = await bam(p, true);
        assert(c === true && b === 200 && await bam(p, false) === 200, `${ten}, HV còn ở MB: cờ ${c} · bấm ${b}`);
      }
      conn.prepare(`UPDATE enrollments SET status = 'transferred', ended_at = ? WHERE student_id = ? AND status = 'active'`).run(TODAY, h.sid);
      conn.prepare(`INSERT INTO enrollments (student_id, class_id, started_at, status, created_at) VALUES (?, ?, ?, 'active', ?)`).run(h.sid, lopMoi, TODAY, `${TODAY}T00:00:00Z`);
      conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?, ?, 'reading', 0, '2026-01-01', 'active', ?)`).run(headGv.userId, lopMoi, `${TODAY}T00:00:00Z`);
      conn.prepare(`INSERT INTO viec_khoa (loai, khoa, hv_id, phu_trach_id, tao_luc) VALUES ('du_kien_thi', ?, ?, ?, ?)`).run(`d53b:${h.sid}`, h.sid, ad.userId, `${TODAY}T00:00:00Z`);
      xoaNho();
      assert((await mo(P.mbManager)).ma === 403, 'Head chỉ ở chi nhánh cũ: vốn không mở được lượt');
      for (const [ten, p, duoc] of vai) {
        const r = await mo(p), c = r.kq?.viewer?.canSkipSkill, b = await bam(p, true);
        assert(r.ma === 200 && c === duoc && b === (duoc ? 200 : 403), `${ten}, HV đã sang CP: mở ${r.ma} ${r.loi ?? ''} · cờ ${c} · bấm ${b}`);
      }
    });
  } finally { await new Promise((r) => may.close(r)); }

  // ---------------------------------------------------------------- Việc 6
  check('D53b-6 · hướng dẫn Admin nói xoá, khôi phục được từng kỹ năng của MT; có bản Anh', () => {
    const cau = HD_ADMIN.luat.find((x) => x.id === 'ad-luat-quyen')!.buoc[0];
    const anh = String((EN as Record<string, unknown>)[cau] ?? 'chưa có bản Anh');
    assert(/xoá \/ khôi phục MT và từng kỹ năng của MT/.test(cau) && /each skill/.test(anh), `${cau} → ${anh}`);
  });

  // ---------------------------------------------------------------- Việc 7
  check('D53b-7 · mã Phối hợp SOS không ai gọi đã gỡ: tệp cũ chỉ còn dòng chuyển kiểu, đường thêm việc và thẻ kết quả SOS không còn', () => {
    const doc = (f: string) => fs.readFileSync(f, 'utf8');
    const cu = doc('web/src/modules/yThuc/PhoiHopSosSection.tsx');
    assert(!/function |useState|api\./.test(cu) && /export type \{ CoordAction, CoordTurn \} from '\.\/kieuPhoiHop\.ts';/.test(cu), 'PhoiHopSosSection.tsx còn thân component');
    assert(/export type CoordTurn = /.test(doc('web/src/modules/yThuc/kieuPhoiHop.ts')), 'kiểu chưa ở kieuPhoiHop.ts');
    assert(!fs.existsSync('web/src/ui/TheKetQuaSos.tsx'), 'TheKetQuaSos.tsx còn');
    assert(!/'\/attempts\/:id\/phoi-hop-sos'/.test(doc('server/src/routes/index.ts')), 'POST /attempts/:id/phoi-hop-sos còn');
  });
}
