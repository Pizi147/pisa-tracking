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
  const { getConfig, setConfig } = await import('../demoConfig.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const intake: any = await import('../classes/intake.ts');
  const { chotCaLop } = await import('../classes/hoanTacChuyenNgay.ts');
  const { xemChuyenLop } = await import('../classes/luatLoTrinh.ts');
  const { thongTinQuayLai } = await import('../students/trangThaiHv.ts');
  const { docOTarget } = await import('../../../shared/domain/index.ts');
  const { duyetYeuCau } = await import('../duyet/yeuCau.ts');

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

  check('D53b-3 · ba đường còn lại (chốt cả lớp, duyệt thẻ đề xuất, sửa quyết định đang chờ): Admin, GVCN không thêm được KCK, Head, Quản trị thêm được, TVV, CX không bị chặn vì KCK; thẻ đề xuất không giữ KCK người gửi nhét vào', thu(() => {
    const { lop, hv: [a] } = nguonKck(), gv = nguoi('teacher'), tuan = thuHai(1), sai: string[] = [];
    conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, is_core, effective_from, status, created_at) VALUES (?, ?, 1, '2026-01-01', 'active', ?)`).run(gv.userId, lop, `${TODAY}T00:00:00Z`);
    const lopTruong = loadPrincipal(gv.userId);
    const the = () => lenh.guiDeXuatChuyenLop(lopTruong, a.sid, { toClassId: ft, tuan, lyDo: 'PH xin', mucTieu: '6.5 KCK' }).id as number;
    const duong: [string, (p: any) => unknown][] = [
      ['chốt cả lớp', (p) => chotCaLop(p, lop, { tuanChung: tuan, dongs: [{ studentId: a.sid, huong: 'fast_track', toClassId: ft, mucTieu: '6.5 KCK', lyDo: 'PH xin' }] })],
      ['duyệt thẻ', (p) => { const id = the(); xoaNho(); return duyetYeuCau(p, id, { duLieu: { lopDichId: ft, tuan, mucTieu: '6.5 KCK' } }); }],
      ['sửa quyết định', (p) => { lenFt(P.mbManager, lop, [[a.sid, 6.5]], tuan); const id = one(`SELECT id FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`, a.sid).id; xoaNho(); return lenh.suaLenh(p, id, { mucTieu: '6.5 KCK' }); }],
    ];
    const vai = [['QT', P.admin], ['Head', P.mbManager], ['TVV', nguoi('consultant')], ['CX', nguoi('cx')], ['Admin', nguoi('office_admin')], ['GVCN', lopTruong]] as const;
    for (const [ten, lam] of duong) for (const [v, p] of vai) cuon(() => {
      let loi = '';
      try { const r = lam(p) as any; loi = r?.failed?.[0]?.message ?? ''; } catch (e: any) { loi = e.message; }
      const co = kckLenh(a.sid) === 1;
      if (v === 'Admin' || v === 'GVCN' ? co || !loi : loi === CHAN || ((v === 'QT' || v === 'Head') && !co)) sai.push(`${ten} · ${v}: KCK ${co} · "${loi}"`);
    });
    cuon(() => { const d = one('SELECT du_lieu d FROM yeu_cau_duyet WHERE id = ?', the()).d as string; if (/KCK|mucTieu/.test(d)) sai.push(`thẻ giữ ${d}`); });
    assert(!sai.length, sai.join('\n      '));
  }));

  check('D53b-3 · panel Chuyển lớp: máy chủ trả cờ `datKck` để ẩn ô KCK với Admin; TVV, CX, Head, Quản trị thấy; HV đã có KCK thì ai cũng thấy; ô không cho KCK thì gõ KCK báo lỗi', thu(() => {
    const { hv: [a, b] } = nguonKck(), ad = nguoi('office_admin'), sai: string[] = [];
    const co = (p: any, h: { sid: number }) => { xoaNho(); return (xemChuyenLop(p, h.sid, ft) as any).datKck; };
    for (const h of [a, b]) conn.prepare('UPDATE learning_cycles SET target_score = NULL, khong_cam_ket = 0 WHERE id = ?').run(h.cy);
    for (const [v, p, mong] of [['QT', P.admin, true], ['Head', P.mbManager, true], ['TVV', nguoi('consultant'), true], ['CX', nguoi('cx'), true], ['Admin', ad, false]] as const)
      if (co(p, a) !== mong) sai.push(`${v}: ${co(p, a)}, mong ${mong}`);
    conn.prepare('UPDATE learning_cycles SET khong_cam_ket = 1 WHERE id = ?').run(b.cy);
    if (co(ad, b) !== true) sai.push(`Admin, HV sẵn KCK: ${co(ad, b)}`);
    const doc = (v: string, kck?: boolean) => (docOTarget as any)(v, kck);
    if (doc('6,5', false).giaTri !== 6.5 || doc('6.5 KCK', false).loi !== 'Gõ band 0–9, bước 0,5 (ví dụ 6.5)' || doc('kck', false).giaTri !== undefined || doc('6.5 KCK').loi) sai.push(`ô Target: ${JSON.stringify([doc('6,5', false), doc('6.5 KCK', false), doc('kck', false), doc('6.5 KCK')])}`);
    assert(!sai.length, sai.join(' · '));
  }));

  check('D53b-3 · số câu: người đặt được KCK thì không thêm câu; Admin gửi Target thêm đúng một câu cho cả lô', thu(() => {
    const { lop, hv } = nguonKck(), ad = nguoi('office_admin');
    nguoi('office_admin');   // Đợt 70 (N569): bỏ người bấm ra vẫn còn hai Admin như khi Head bấm, để câu chọn người bằng nhau
    conn.prepare(`UPDATE learning_cycles SET khong_cam_ket = 1, target_score = 6.5 WHERE id IN (${hv.map((x: any) => x.cy).join()})`).run();   // sẵn KCK: mọi lượt cùng đi hết đường ghi
    const dem = (p: any, chu: string | number | null) => { let n = 0; cuon(() => chayTrongRequest('POST', () => { const d = soCauSql(); lenFt(p, lop, hv.map((x: any) => [x.sid, chu]), thuHai(1)); n = soCauSql() - d; })); return n; };
    const [adKck, hSo, hKck] = [dem(ad, '6.5 KCK'), dem(P.mbManager, 6.5), dem(P.mbManager, '6.5 KCK')];
    console.log(`      (đo, ba HV một lô: Head ${hSo} → ${hKck} câu · Admin ${adKck} câu)`);
    assert(adKck - hKck === 1 && hKck === hSo, `Head ${hSo} → ${hKck} · Admin ${adKck}`);
  }));

  check('53c-4 · KCK hai chiều: HV đang có KCK (lộ trình, hoặc quyết định Head đặt) mà gửi Target thường thì Admin bị chặn, HV khác cùng lô vẫn chuyển; Head, TVV, CX, Quản trị bỏ được; bỏ trống Target, đổi tuần không chặn', thu(() => {
    const { lop, hv: [a, b, c] } = nguonKck(), ad = nguoi('office_admin'), BO = 'Chỉ Head, Quản trị và Tư vấn viên tích / bỏ KCK.', T1 = thuHai(1);
    conn.prepare('UPDATE learning_cycles SET khong_cam_ket = 1, target_score = 6.5 WHERE id = ?').run(a.cy);
    for (const [vai, p, duoc] of [['QT', P.admin, true], ['Head', P.mbManager, true], ['TVV', nguoi('consultant'), true], ['CX', nguoi('cx'), true], ['Admin', ad, false]] as const) cuon(() => {
      const r = lenFt(p, lop, [[a.sid, 6.5], [b.sid, 6.5]], T1), loi = r.failed.map((f: any) => `${f.studentId === a.sid ? 'A' : 'B'} ${f.message}`).join();
      assert(loi === (duoc ? '' : `A ${BO}`) && kckLenh(a.sid) === (duoc ? 0 : null) && kckLenh(b.sid) === 0, `${vai}: "${loi}" · KCK A ${kckLenh(a.sid)} B ${kckLenh(b.sid)}`);
    });
    cuon(() => { const r = lenFt(ad, lop, [[a.sid, null], [b.sid, 6]], T1); assert(!r.failed.length && kckLenh(a.sid) === 1, `bỏ trống Target: ${JSON.stringify(r.failed)} · KCK ${kckLenh(a.sid)}`); });
    /* Quyết định Head đặt KCK cho HV chưa có: Admin không bỏ được, đổi tuần được. Head đã bỏ KCK trong quyết định: Admin đổi tuần được. */
    lenFt(P.mbManager, lop, [[c.sid, '6.5 KCK'], [a.sid, 6.5]], T1);
    const id = (sid: number) => one(`SELECT id FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`, sid).id;
    let loi = ''; xoaNho(); try { lenh.suaLenh(ad, id(c.sid), { mucTieu: 6.5 }); } catch (e: any) { loi = e.message; }
    assert(loi === BO && kckLenh(c.sid) === 1, `sửa quyết định: "${loi}" · ${kckLenh(c.sid)}`);
    for (const [h, k] of [[c, 1], [a, 0]] as const) { xoaNho(); lenh.suaLenh(ad, id(h.sid), { tuan: thuHai(2) }); assert(kckLenh(h.sid) === k, `đổi tuần: ${kckLenh(h.sid)}, mong ${k}`); }
  }));

  check('53c-5 · hộp Quay lại học: lớp FT mà HV chưa có Target thì máy chủ trả cờ `datKck`; Admin không thấy ô KCK, Head, TVV, CX, Quản trị thấy; hẹn đã ghi KCK thì ai cũng thấy', thu(() => {
    const { hv: [a] } = nguonKck(), ad = nguoi('office_admin');
    conn.prepare('UPDATE learning_cycles SET target_score = NULL WHERE id = ?').run(a.cy);
    conn.prepare(`UPDATE students SET status = 'inactive' WHERE id = ?`).run(a.sid);
    const xem = (p: any) => { xoaNho(); return thongTinQuayLai(p, a.sid) as any; };
    assert(xem(ad).lop.some((l: any) => l.targetSan === null), 'không có lớp FT phải ghi Target');
    const co = [P.admin, P.mbManager, nguoi('consultant'), nguoi('cx'), ad].map((p) => xem(p).datKck);
    assert(co.join() === 'true,true,true,true,false', `QT, Head, TVV, CX, Admin: ${co}`);
    conn.prepare('UPDATE students SET hen_quay_lai_tuan = ?, hen_quay_lai = ? WHERE id = ?').run(thuHai(1), JSON.stringify({ vao: { cach: 'hoc_tiep', lopMoiId: ft, mucTieu: '6.5 KCK' } }), a.sid);
    assert(xem(ad).datKck === true, 'hẹn đã ghi KCK');
  }));

  // ---------------------------------------------------------------- Việc 4 (ghi thật qua HTTP: `tx` của từng HV phải COMMIT như trên web)
  const { createApp } = await import('../app.ts');
  const { createSession } = await import('../auth.ts');
  const { moKhungGhiGop } = await import('./khungGhiGop.ts');
  const { boLichTuTao, luotThu } = await import('./luotThu.ts');
  const week: any = await import('../platform/week.ts');
  const svc: any = await import('../fasttrack/attempts.ts');
  const kh: any = await import('../keHoach/keHoachTest.ts');
  const scoring: any = await import('../fasttrack/scoring.ts');
  const may = createApp().listen(0);
  const goc = `http://127.0.0.1:${(may.address() as any).port}/api`;
  const phien = new Map<number, string>();
  const goi = async (ai: number, url: string, body?: unknown, dongY = '') => {
    if (!phien.has(ai)) {
      const s = await fetch(`${goc}/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: ai }) });
      phien.set(ai, (s.headers.get('set-cookie') ?? '').split(';')[0]);
    }
    const r = await fetch(`${goc}${url}`, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json', cookie: phien.get(ai)!, ...(dongY ? { 'x-xac-nhan': encodeURIComponent(dongY) } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
    const kq: any = await r.json().catch(() => null);
    xoaNho();
    return { ma: r.status, loi: kq?.error as string | undefined, kq };
  };
  const HEAD = P.mbManager.userId;
  const pid = (k: number) => week.ensurePeriod(week.mondayOf(addDays(TODAY, 7 * k))).id as number;
  /** HV mới ở MB FT 101, MT1 đủ điểm từ hai tuần trước: L (và môn khác) dưới kỳ vọng nên có Case, PA quy chế, việc SOS. */
  const luot = (diem: Record<string, number> = { listening: 4, reading: 5, writing1: 5, writing2: 5, speaking: 5 }, tuan = -2) => {
    const ten = `D53b HV ${++so}`;
    intake.commitIntake(P.admin, { classId: ft, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `d53b-${so}` });
    const sid = one('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    const cy = one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", sid).id as number;
    boLichTuTao(conn, cy);
    const id = luotThu(conn, svc.createAttempt, P.admin, { studentId: sid, cycleId: cy, classId: ft, no: 1, periodId: pid(tuan) }).id as number;
    conn.prepare('UPDATE assessment_attempts SET lich_su = 0 WHERE id = ?').run(id);   // MT ở tuần trước khi HV vào web thành MT cũ, không thi lại được (T37)
    for (const [k, b] of Object.entries(diem)) svc.saveScore(P.admin, id, k, { ...(k === 'listening' ? { rawScore: scoring.LISTENING_BY_RAW.indexOf(b) } : k === 'reading' ? { rawScore: scoring.READING_BY_RAW.indexOf(b) } : { criteria: tieuChiThu(b) }), lyDo: 'Phép kiểm' });
    xoaNho();
    return { sid, id };
  };
  type Hv = ReturnType<typeof luot>;
  const caseL = (h: Hv) => one(`SELECT id, status s FROM sos_cases WHERE student_id = ? AND category = 'listening' ORDER BY id DESC LIMIT 1`, h.sid);
  const bandL = (h: Hv) => one(`SELECT band b FROM assessment_scores WHERE attempt_id = ? AND skill = 'listening'`, h.id)?.b ?? null;
  /** Xếp hàng loạt Listening của MT1: HV trong `lai` thi lại, HV còn lại chỉ xếp. */
  const thanLo = (ds: Hv[], lai: Hv[] = ds, tuan = 1) => ({ classId: ft, attemptNo: 1, kyNang: ['listening'], studentIds: ds.map((h) => h.sid), tuan: { listening: pid(tuan) },
    dotTheoEm: Object.fromEntries(lai.map((h) => [h.sid, 1])), thiLai: Object.fromEntries(lai.map((h) => [h.sid, ['listening']])), lyDo: 'Đề L lỗi', force: true });
  const xepLo = (ds: Hv[], lai: Hv[] = ds, { tuan = 1, dongY = '' } = {}) => goi(HEAD, '/ke-hoach-test/hang-loat', thanLo(ds, lai, tuan), dongY);
  const hoanTac = (dao: number | number[]) => goi(HEAD, '/ke-hoach-test/hoan-tac', { dao });
  /** Mọi bảng trừ nhật ký, bản ghi Hoàn tác, phiên, bộ đếm phiên bản: rowid → cả dòng. */
  /** Tin gộp nhiều HV: HV ra khỏi tin rồi về lại lúc Hoàn tác thì đứng cuối (N541), không phải khác. */
  const xepHv = (d: any) => (typeof d.hv === 'string' && String(d.dedup_key).startsWith('case-mt:') ? { ...d, hv: JSON.stringify(JSON.parse(d.hv).sort()) } : d);
  const caDb = () => new Map((conn.prepare(`SELECT name n FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT IN ('audit_logs', 'ghi_dao', 'demo_sessions', 'moc_he_thong')`).all() as { n: string }[])
    .map(({ n }) => [n, new Map((conn.prepare(`SELECT rowid AS r_, * FROM ${n}`).all() as any[]).map((d) => [d.r_, JSON.stringify(xepHv(d))]))]));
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

    await checkAsync('D53b-4 · Thi lại hàng loạt khi PA của Case đang chạy: PA khép theo; Hoàn tác thì PA chạy tiếp, Case mở lại, cả DB như trước', async () => {
      const a = luot(), b = luot(), pa = () => (conn.prepare('SELECT DISTINCT status s FROM case_interventions WHERE case_id IN (?, ?)').all(caseL(a).id, caseL(b).id) as any[]).map((r) => r.s);
      conn.prepare(`UPDATE case_interventions SET status = 'started', confirmed_at = ?, started_date = ?, action_due = ?, followup_due = ? WHERE case_id IN (?, ?)`)
        .run(`${TODAY}T01:00:00.000Z`, TODAY, addDays(TODAY, 6), addDays(TODAY, 20), caseL(a).id, caseL(b).id);
      conn.prepare(`UPDATE sos_cases SET status = 'in_progress' WHERE id IN (?, ?)`).run(caseL(a).id, caseL(b).id); xoaNho();
      const truoc = caDb(); assert(pa().join() === 'started', `tiền đề: ${pa()}`);
      const r = await xepLo([a, b]); assert(r.ma === 200 && r.kq.daLuu === 2 && !pa().includes('started'), `lưu: ${r.ma} ${r.loi} · PA ${pa()}`);
      const h = await hoanTac(r.kq.dao), l = lech(truoc);
      assert(h.ma === 200 && !l.length, `hoàn tác: ${h.ma} ${h.loi} · còn khác ${inLech(l)}`);
    });

    await checkAsync('D53b-4 · sau lúc lưu có người bình luận ở Case L của một HV: Hoàn tác giữ Case đó, Case của HV kia vẫn mở lại, điểm cả hai về', async () => {
      const a = luot(), b = luot(), r = await xepLo([a, b]);
      conn.prepare(`INSERT INTO viec_binh_luan (loai, ref_id, nguoi_id, noi_dung, tao_luc) VALUES ('case', ?, ?, 'Đã gặp HV', ?)`).run(caseL(a).id, P.coreTeacher.userId, new Date(Date.now() + 5).toISOString());
      const h = await hoanTac(r.kq.dao), soBl = (x: typeof a) => one(`SELECT COUNT(*) n FROM viec_binh_luan WHERE loai = 'case' AND ref_id = ?`, caseL(x).id).n;
      assert(h.ma === 200 && caseL(a).s === 'done' && soBl(a) === 1 && caseL(b).s === 'open' && bandL(a) === 4 && bandL(b) === 4, `${h.ma} ${h.loi} · A ${caseL(a).s} ${bandL(a)} · B ${caseL(b).s} ${bandL(b)}`);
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

    /** Chạy `fn` khi có trigger tạm: việc xảy ra đúng lúc máy đang lưu HV `h`. */
    const xen = async (h: Hv, luc: 'BEFORE' | 'AFTER', lam: string, fn: () => Promise<void>) => {
      conn.exec(`CREATE TEMP TRIGGER d53b_xen ${luc} UPDATE OF band ON main.assessment_scores WHEN old.attempt_id = ${h.id} AND old.band IS NOT NULL AND new.band IS NULL BEGIN ${lam}; END`);
      try { await fn(); } finally { conn.exec('DROP TRIGGER IF EXISTS temp.d53b_xen'); }
    };

    await checkAsync('D53b-4 · máy đang lưu HV sau thì có người sửa Case của HV trước: Hoàn tác giữ chữ của họ, HV kia vẫn trả đủ', async () => {
      const a = luot(), b = luot(), cA = caseL(a).id as number;
      let r: any;
      await xen(b, 'AFTER', `UPDATE sos_cases SET summary = 'GV viết giữa chừng' WHERE id = ${cA}`, async () => { r = await xepLo([a, b]); });
      const h = await hoanTac(r.kq.dao), chu = one('SELECT summary s FROM sos_cases WHERE id = ?', cA).s;
      assert(r.kq.daLuu === 2 && h.ma === 200 && chu === 'GV viết giữa chừng' && caseL(b).s === 'open' && bandL(a) === 4 && bandL(b) === 4, `${h.ma} ${h.loi} · Case A "${chu}" · B ${caseL(b).s} · điểm ${bandL(a)} ${bandL(b)}`);
    });

    await checkAsync('D53b-4 · một HV lỗi giữa lô: HV đó y nguyên, HV khác vẫn lưu, Hoàn tác trả đủ; HV không có Case cũng vậy', async () => {
      const a = luot(), b = luot(), c = luot({ listening: 7, reading: 7, writing1: 7, writing2: 7, speaking: 7 }), truoc = caDb();
      let r: any;
      await xen(b, 'BEFORE', `SELECT RAISE(ABORT, 'thử lỗi giữa lô')`, async () => { r = await xepLo([a, b, c]); });
      assert(r.ma === 200 && r.kq.daLuu === 2 && bandL(a) === null && bandL(b) === 4 && caseL(b).s === 'open' && bandL(c) === null, `lưu: ${r.ma} ${r.loi} ${JSON.stringify(r.kq?.dong?.map((d: any) => d.loi))}`);
      const h = await hoanTac(r.kq.dao), l = lech(truoc);
      assert(h.ma === 200 && !l.length, `hoàn tác: ${h.ma} ${h.loi} · còn khác ${inLech(l)}`);
    });

    await checkAsync('D53b-4 · Hoàn tác hai lần lưu một lượt thì cả DB như trước; cùng HV được chấm lại rồi Thi lại lần hai: Hoàn tác cả hai bị từ chối trọn vẹn, Hoàn tác lần hai được', async () => {
      const a = luot(), b = luot(), truoc = caDb(), r1 = await xepLo([a]), r2 = await xepLo([b]);
      const h = await hoanTac([r1.kq.dao, r2.kq.dao]), l = lech(truoc);
      assert(h.ma === 200 && !l.length, `hai lần lưu: ${h.ma} ${h.loi} · còn khác ${inLech(l)}`);
      const l1 = await xepLo([a], [a], { tuan: 0 });
      svc.saveScore(P.admin, a.id, 'listening', { rawScore: scoring.LISTENING_BY_RAW.indexOf(4.5), lyDo: 'Phép kiểm' }); xoaNho();
      const giua = caDb(), l2 = await xepLo([a]), sau2 = caDb();
      assert(l1.kq?.daLuu === 1 && l2.kq?.daLuu === 1, JSON.stringify([l1.kq?.dong, l2.kq?.dong]));
      const ca = await hoanTac([l1.kq.dao, l2.kq.dao]);
      assert(ca.ma === 409 && !lech(sau2).length, `cả hai: ${ca.ma} ${ca.loi} · đổi ${inLech(lech(sau2))}`);
      const sau = await hoanTac(l2.kq.dao), l3 = lech(giua);
      assert(sau.ma === 200 && !l3.length, `lần hai: ${sau.ma} ${sau.loi} · còn khác ${inLech(l3)}`);
    });

    await checkAsync('D53b-4 · thứ Sáu, một HV của lô có MT tuần trước (khoá cuối tuần): máy hỏi TRƯỚC khi ghi HV nào; đồng ý thì lưu cả lô, một lần Hoàn tác trả đủ', async () => {
      const a = luot(), b = luot(undefined, -1), truoc = caDb(), ngay = getConfig('demo_date');
      try {
        setConfig('demo_date', addDays(week.mondayOf(TODAY), 4)); xoaNho();
        const hoi = await xepLo([a, b], [a, b], { tuan: 3 }), l0 = lech(truoc).filter((x) => !x.startsWith('demo_config#'));
        assert(hoi.ma === 409 && hoi.kq?.details?.canXacNhan && !l0.length, `chưa đồng ý: ${hoi.ma} ${hoi.loi} · đã ghi ${inLech(l0)}`);
        const r = await xepLo([a, b], [a, b], { tuan: 3, dongY: hoi.kq.details.ma });
        assert(r.ma === 200 && r.kq.daLuu === 2, `đồng ý: ${r.ma} ${r.loi} ${JSON.stringify(r.kq?.dong?.map((d: any) => d.loi))}`);
        const h = await hoanTac(r.kq.dao);
        assert(h.ma === 200, `hoàn tác: ${h.ma} ${h.loi}`);
      } finally { setConfig('demo_date', ngay); xoaNho(); }
      const l = lech(truoc).filter((x) => !x.startsWith('demo_config#'));
      assert(!l.length, `còn khác ${inLech(l)}`);
    });

    await checkAsync('D53b-4 · lưu gộp (Turso giả): lưu lô Thi lại (kể cả một HV lỗi giữa lô) rồi Hoàn tác ra đúng như đường từng câu; mất kết nối giữa lúc Hoàn tác thì không bảng nào đổi', async () => {
      const a = luot(), b = luot(), phienHead = createSession(HEAD), k = await moKhungGhiGop(t, 'dot53b');
      try {
        const luu = { ai: phienHead, method: 'POST', url: '/ke-hoach-test/hang-loat', body: thanLo([a, b]) }, truoc = k.bang(k.moi), dao = () => (k.moi.tep.prepare(`SELECT MAX(id) i FROM ghi_dao WHERE loai = 'ke_hoach.lich'`).get() as any).i as number;
        const hai = (sql: string) => { for (const x of [k.moi, k.cu]) x.tep.exec(sql); };
        const { sai: tatCa } = await k.chayDoi(async (lam) => {
          hai(`CREATE TRIGGER zz_hong BEFORE UPDATE OF band ON assessment_scores WHEN old.attempt_id = ${b.id} BEGIN SELECT RAISE(ABORT, 'thử lỗi giữa lô'); END`);
          const [mot] = await lam(luu); hai('DROP TRIGGER zz_hong');
          hai(`UPDATE audit_logs SET after_json = NULL WHERE action = 'ke_hoach.hang_loat'`);   // chữ lỗi SQL thô của hai đường khác nhau
          assert(JSON.parse(mot.than).daLuu === 1, `một HV lỗi: ${mot.ma} ${mot.than.slice(0, 600)}`);
          await lam({ ...luu, url: '/ke-hoach-test/hoan-tac', body: { dao: dao() } });
          const [m, c] = await lam(luu); console.log(`      (đo lưu 2 HV: ${c.luot} → ${m.luot} lượt mạng)`);
          assert(JSON.parse(m.than).daLuu === 2 && m.than === c.than, `lưu: ${m.ma} ${m.than.slice(0, 600)}`);
        });
        const sai = tatCa.filter((x) => !x.startsWith('POST /ke-hoach-test/hang-loat'));   // chữ lỗi SQL thô khác nhau; câu trả lời của lần lưu đủ đã so ở trên
        assert(!sai.length, `gộp khác từng câu:\n      ${sai.slice(0, 8).join('\n      ')}`);
        const mat = await k.matLuong({ ...luu, url: '/ke-hoach-test/hoan-tac', body: { dao: dao() } });
        assert(!mat.sai.length && mat.hong > 3, `mất kết nối (${mat.hong} lần hỏng):\n      ${mat.sai.slice(0, 8).join('\n      ')}`);
        const chuan = (ds: readonly string[]) => ds.map((d) => (d.includes('case-mt:') ? [...d].sort().join('') : d)).join();   // như `xepHv`: chỉ khác thứ tự HV
        const sau = k.bang(k.moi), khac = [...truoc].filter(([n, ds]) => !/^(audit_logs|ghi_dao|demo_sessions|moc_he_thong)$/.test(n) && (n === 'notifications' ? chuan(ds) !== chuan(sau.get(n)!) : ds.join() !== sau.get(n)!.join())).map(([n]) => n);
        assert(!khac.length, `sau Hoàn tác còn khác: ${khac.join(', ')}`);
      } finally { k.dong(); }
    });

    check('D53b-4 · số câu mỗi HV của lô, có và không có Thi lại, trong trần', () => {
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
      assert(k3 - k1 <= 95 && l3 - l1 <= 235, `mỗi HV thêm: không thi lại ${k3 - k1} (trần 95) · thi lại ${l3 - l1} (trần 235)`);   // trước Đợt 53b: 60 · 98; Đợt 53c chụp lịch riêng từng HV: 91 · 181; Đợt 62g (N541) lượt đang SOS thì rút việc, tin: 91 · 231, đi gộp lượt mạng
    });

    // ---------------------------------------------------------------- Việc 5
    await checkAsync('D53b-5 · HV đã sang chi nhánh khác, mở MT ở lớp cũ: Head chi nhánh cũ kiêm GV lớp mới, Admin chi nhánh cũ giữ việc MT của HV thấy nút Xoá kỹ năng tắt, Head thấy cả Xoá MT, Khôi phục tắt (lượt lớp thường cũng vậy), đúng với lúc bấm (403); HV còn ở chi nhánh cũ thì sáng và xoá được; Quản trị không đổi', async () => {
      const h = luot({ listening: 7 }), ad = nguoi('office_admin'), lopMoi = classId('CP FT 110');
      const headGv = loadPrincipal(accounts.createAccount(P.admin, { email: `d53b.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-dot53', fullName: `Thử D53b ${so}`, roles: [{ role: 'manager', branches: ['MB'] }, { role: 'teacher', branches: ['CP'] }] }).userId);
      const mo = (p: any) => goi(p.userId, `/attempts/${h.id}`);
      const bam = async (p: any, skipped: boolean) => (await goi(p.userId, `/attempts/${h.id}/skills/speaking/skip`, { skipped })).ma;
      const vai = [['Head kiêm GV lớp mới', headGv, false], ['Admin giữ việc MT', ad, false], ['Quản trị', P.admin, true]] as const;
      for (const [ten, p] of vai) {
        const v = (await mo(p)).kq?.viewer, c = v?.canSkipSkill, b = await bam(p, true);
        assert(v?.canPlanWeek === true && v?.canCancel === (p !== ad), `${ten}, HV còn ở MB: Xoá MT ${v?.canPlanWeek} · Khôi phục ${v?.canCancel}`);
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
        /* Xoá MT (`canPlanWeek`) và Khôi phục kết quả (`canCancel`) cũng hỏi cả lớp và HV như lúc bấm. */
        const v = r.kq.viewer, x = await goi(p.userId, `/attempts/${h.id}/xoa`, {}), xoaDuoc = x.ma !== 403;   // 409 = máy hỏi huỷ điểm, tức là có quyền
        assert(v.canPlanWeek === duoc && xoaDuoc === duoc && v.canCancel === duoc, `${ten}, HV đã sang CP: Xoá MT ${v.canPlanWeek}, bấm ${x.ma} ${x.loi} · Khôi phục ${v.canCancel}`);
      }
      /* Lượt lớp thường: cờ Khôi phục cùng luật. */
      const pg = one(`SELECT a.id, a.student_id sid FROM assessment_attempts a JOIN classes c ON c.id = a.class_id JOIN branches b ON b.id = c.branch_id JOIN enrollments e ON e.student_id = a.student_id AND e.class_id = a.class_id AND e.status = 'active'
        WHERE a.kind = 'progress' AND b.code = 'MB' AND c.status = 'active' ORDER BY a.id LIMIT 1`);
      const moPg = async (p: any) => { const r = await goi(p.userId, `/regular/attempts/${pg.id}`); assert(r.ma === 200, `mở lượt lớp thường: ${r.ma} ${r.loi}`); return r.kq.canCancel; };
      assert(await moPg(headGv) === true, 'Progress, HV còn ở MB: Head khôi phục được');
      conn.prepare(`UPDATE enrollments SET status = 'transferred', ended_at = ? WHERE student_id = ? AND status = 'active'`).run(TODAY, pg.sid);
      conn.prepare(`INSERT INTO enrollments (student_id, class_id, started_at, status, created_at) VALUES (?, ?, ?, 'active', ?)`).run(pg.sid, lopMoi, TODAY, `${TODAY}T00:00:00Z`);
      xoaNho();
      const [ch, cq] = [await moPg(headGv), await moPg(P.admin)];
      assert(ch === false && cq === true, `Progress, HV đã sang CP: Head ${ch} · Quản trị ${cq}`);
    });
  } finally { await new Promise((r) => may.close(r)); }

  // ---------------------------------------------------------------- Việc 6
  check('D53b-6 · hướng dẫn Admin nói xoá, khôi phục được từng kỹ năng của MT; có bản Anh', () => {
    const cau = HD_ADMIN.luat.find((x) => x.id === 'ad-luat-quyen')!.buoc[0];
    const anh = String((EN as Record<string, unknown>)[cau] ?? 'chưa có bản Anh');
    assert(/xoá \/ khôi phục MT và từng kỹ năng của MT/.test(cau) && /each skill/.test(anh), `${cau} → ${anh}`);
  });

  // ---------------------------------------------------------------- Việc 7
  check('D53b-7 · mã Phối hợp SOS không ai gọi đã gỡ: tệp cũ, đường thêm việc và thẻ kết quả SOS không còn', () => {
    const doc = (f: string) => fs.readFileSync(f, 'utf8');
    assert(!fs.existsSync('web/src/modules/yThuc/PhoiHopSosSection.tsx'), 'PhoiHopSosSection.tsx còn');   // Đợt 60b ý 7: ba tệp congViec đã lấy kiểu ở kieuPhoiHop.ts
    assert(/export type CoordTurn = /.test(doc('web/src/modules/yThuc/kieuPhoiHop.ts')), 'kiểu chưa ở kieuPhoiHop.ts');
    assert(!fs.existsSync('web/src/ui/TheKetQuaSos.tsx'), 'TheKetQuaSos.tsx còn');
    assert(!/'\/attempts\/:id\/phoi-hop-sos'/.test(doc('server/src/routes/index.ts')), 'POST /attempts/:id/phoi-hop-sos còn');
  });
}
