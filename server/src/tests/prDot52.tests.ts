/**
 * PHÉP KIỂM ĐỢT 52 (`docs/superpowers/specs/2026-12-26-dot-52/ke-hoach.md`): bảy lỗi nhỏ gom lại. Mỗi ca ghi trong một giao dịch rồi cuộn lại (`thu`).
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { EN } from '../../../shared/i18n/en.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrDot52Tests(t: any) {
  const { check, assert, conn, P, TODAY, addDays, classId } = t;
  console.log('\nĐợt 52 · bảy lỗi nhỏ gom lại');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho, soCauSql, voiXacNhan } = await import('../platform/nguCanhRequest.ts');
  const { chayHenNgay, tx } = await import('../db.ts');
  const { TRAN_GHI_LO } = await import('./tocDoDuong.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const intake: any = await import('../classes/intake.ts');
  const students: any = await import('../students/students.ts');
  const thv: any = await import('../students/trangThaiHv.ts');
  const bt: any = await import('../loTrinh/buocTiep.ts');
  const cycles: any = await import('../fasttrack/cycles.ts');

  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const thu = (fn: () => void) => () => {
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const CUON = new Error('cuộn lại');
  /** Chạy trong savepoint rồi cuộn lại; trả lỗi (null = chạy được). */
  const cuon = (fn: () => unknown): any => { xoaNho(); try { tx(() => { fn(); throw CUON; }); } catch (e: any) { xoaNho(); return e === CUON ? null : e; } return null; };
  let so = 0;
  const nguoi = (role: string, cn = 'MB') => loadPrincipal(accounts.createAccount(P.admin, { email: `d52.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-dot52', fullName: `Thử D52 ${so}`, roles: [{ role, branches: [cn] }] }).userId);

  // ---------------------------------------------------------------- Việc 1
  const CHAN = 'Head hoặc TVV đặt KCK';
  const ft = classId('MB FT 101');
  /** Vai × đặt được KCK (N52: CX như TVV). */
  const vaiKck = () => [['QT', P.admin, true], ['Head', P.mbManager, true], ['GĐCN', nguoi('branch_director'), true], ['TVV', nguoi('consultant'), true], ['CX', nguoi('cx'), true],
    ['Admin', nguoi('office_admin'), false], ['GVCN', P.coreTeacher, false]] as const;

  for (const [duong, vao] of [
    ['+ Học viên', (target: string) => [{ fullName: 'D52 Có KCK', email: emailThu(), target }, { fullName: 'D52 Không KCK', email: emailThu(), target: '6.5' }]],
    ['Dán Excel', (target: string) => intake.parsePaste(`Họ và tên\tEmail\tTarget\nD52 Có KCK\t${emailThu()}\t${target}\nD52 Không KCK\t${emailThu()}\t6.5`, { classId: ft }).rows],
  ] as const) {
    check(`D52-1 · ${duong}: Admin, GVCN gõ KCK thì ô Target báo, không thêm dòng đó, dòng khác vẫn thêm; Head, GĐCN, TVV, CX, Quản trị thêm được`, thu(() => {
      for (const [vai, p, duoc] of vaiKck()) for (const chu of ['6.5 KCK', '-']) {
        const e = cuon(() => {
          const rows = vao(chu);
          const xem = intake.previewIntake(p, { classId: ft, rows }).rows.map((r: any) => r.issues.filter((i: any) => i.field === 'target' && i.muc === 'loi').map((i: any) => i.message).join());
          assert(xem.join('|') === (duoc ? '|' : `${CHAN}|`), `${vai} "${chu}" xem trước: ${xem.join('|')}`);
          const r = intake.commitIntake(p, { classId: ft, rows });
          const kck = r.studentIds.map((id: number) => one('SELECT khong_cam_ket k FROM learning_cycles WHERE student_id = ?', id).k).join();
          assert(kck === (duoc ? '1,0' : '0') && r.hangDaThem.join() === (duoc ? '1,2' : '2'), `${vai} "${chu}" lưu: KCK ${kck}, dòng ${r.hangDaThem}`);
        });
        if (e) throw e;
      }
    }));
  }

  check('D52-1 · Lộ trình mới, Học tiếp (Bước tiếp), Quay lại học: Admin không thêm được KCK cho HV chưa có; HV sẵn KCK lưu nguyên thì được; Head, TVV thêm được', thu(() => {
    const hv = one(`SELECT s.id sid, cy.id cy FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' AND e.class_id = ? JOIN learning_cycles cy ON cy.student_id = s.id AND cy.status = 'active'
      WHERE s.status = 'active' AND s.archived_at IS NULL AND cy.khong_cam_ket = 0 ORDER BY s.id LIMIT 1`, ft);
    const vai = vaiKck().filter(([v]) => v !== 'GVCN');
    const kckCuoi = () => one('SELECT khong_cam_ket k FROM learning_cycles WHERE student_id = ? ORDER BY seq DESC LIMIT 1', hv.sid).k;
    for (const coKq of [true, false]) for (const san of [0, 1]) for (const [v, p, duoc] of vai) for (const chon of ['lo_trinh_moi', 'hoc_tiep']) {
      if (!coKq && chon === 'hoc_tiep') continue;   // Quay lại học: Target chỉ dùng khi mở lộ trình mới
      const e = cuon(() => {
        conn.prepare('UPDATE learning_cycles SET khong_cam_ket = ? WHERE id = ?').run(san, hv.cy);
        if (coKq) conn.prepare(`UPDATE learning_cycles SET thi_that_l = 7, thi_that_r = 7, thi_that_w = 6.5, thi_that_s = 6.5, thi_that_ngay = ? WHERE id = ?`).run(addDays(TODAY, -3), hv.cy);
        students.setStudentStatus(P.admin, hv.sid, 'finished', TODAY, 'D52');   // Admin chỉ làm Bước tiếp khi HV ở Lưu trữ
        xoaNho();
        if (coKq) bt.chonBuocTiep(p, hv.cy, { chon, mucTieu: '7 KCK' });
        else thv.quayLaiHoc(p, hv.sid, { cach: chon, mucTieu: '7 KCK' });
        assert(kckCuoi() === 1, `${v} ${chon}: lưu xong mà không có KCK`);
      });
      const mong = duoc || san === 1;
      assert(mong ? !e : e?.status === 403 && e.message === CHAN, `${v} · ${coKq ? 'Bước tiếp' : 'Quay lại học'} › ${chon} · sẵn KCK ${san}: ${e ? `${e.status} ${e.message}` : 'lưu được'}`);
    }
  }));

  check('D52-1 · sửa lựa chọn hoặc hẹn mà Head đã đặt KCK: Admin lưu lại nguyên ô được', thu(() => {
    const ad = nguoi('office_admin');
    const hv = one(`SELECT s.id sid, cy.id cy FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' AND e.class_id = ? JOIN learning_cycles cy ON cy.student_id = s.id AND cy.status = 'active'
      WHERE s.status = 'active' AND s.archived_at IS NULL AND cy.khong_cam_ket = 0 ORDER BY s.id LIMIT 1`, ft);
    const d = new Date(`${TODAY}T00:00:00Z`).getUTCDay(), tuan = addDays(TODAY, ((8 - d) % 7) || 7);
    students.setStudentStatus(P.admin, hv.sid, 'finished', TODAY, 'D52');
    xoaNho(); thv.quayLaiHoc(P.mbManager, hv.sid, { cach: 'lo_trinh_moi', tuan, mucTieu: '7 KCK' });
    xoaNho(); thv.quayLaiHoc(ad, hv.sid, { cach: 'lo_trinh_moi', tuan: addDays(tuan, 7), mucTieu: '7 KCK' });
    assert(one('SELECT hen_quay_lai_tuan w FROM students WHERE id = ?', hv.sid).w === addDays(tuan, 7), 'hẹn chưa đổi tuần');
    assert(cuon(() => cycles.createCycle(P.mbManager, { studentId: hv.sid, targetScore: '7 KCK' })) === null, 'Head mở lộ trình có KCK');
  }));

  // ---------------------------------------------------------------- Việc 2
  const htMon: any = await import('../fasttrack/hoanTacMon.ts');
  const ghi: any = await import('../platform/ghiDao.ts');
  const { dongSos } = (await import('../keHoach/hoanTacSos.ts')) as any;
  const deXuat: any = await import('../duyet/deXuatSua.ts');
  const yeuCau: any = await import('../duyet/yeuCau.ts');
  const { ghiSoHocVien } = (await import('../phanTich/soNghiaVu.ts')) as any;
  /** Cả DB trừ nhật ký, sổ ghi đảo: bảng → rowid → dòng. Sổ nghĩa vụ (tính ra từ lịch): bỏ dòng "da-xoa" và giờ ghi. */
  const caDb = () => new Map((conn.prepare(`SELECT name n FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT IN ('audit_logs', 'ghi_dao', 'demo_sessions', 'moc_he_thong')`).all() as any[])
    .map(({ n }) => [n as string, new Map((conn.prepare(`SELECT rowid AS __r, * FROM ${n}${n === 'nghia_vu' ? " WHERE khong_tinh IS NOT 'da-xoa'" : ''}`).all() as any[]).map((r) => [r.__r, JSON.stringify(n === 'nghia_vu' ? { ...r, cap_nhat: 0 } : r)]))]));
  const lech = (a: ReturnType<typeof caDb>) => { const b = caDb(); return [...a].flatMap(([n, x]) => [...new Set([...x.keys(), ...b.get(n)!.keys()])].filter((k) => x.get(k) !== b.get(n)!.get(k)).map((k) => `${n}#${k}: ${x.get(k)} → ${b.get(n)!.get(k)}`.slice(0, 400))); };
  const ma = (fn: () => unknown): number => { xoaNho(); try { fn(); return 200; } catch (e: any) { return e?.status ?? 0; } finally { xoaNho(); } };
  const khongLech = (t0: ReturnType<typeof caDb>, ten: string) => { const l = lech(t0); assert(!l.length, `${ten}: còn khác ${l.length} dòng sau Hoàn tác: ${l.slice(0, 4).join(' | ')}`); };
  const hvFt = () => one(`SELECT s.id sid, cy.id cy, cy.target_score tg FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' AND e.class_id = ? JOIN learning_cycles cy ON cy.student_id = s.id AND cy.status = 'active'
    WHERE s.status = 'active' AND s.archived_at IS NULL AND cy.khong_cam_ket = 0 AND cy.target_score IS NOT NULL ORDER BY s.id LIMIT 1`, ft);

  check('D52-2 · đổi Target (cả KCK) một HV trả `dao`; Hoàn tác: cả DB y như trước (kỳ vọng, KCK, lịch sử Target, Hành trình), nhật ký ghi lần trả; hoàn tác lần hai 409', thu(() => {
    const hv = hvFt();
    for (const [ten, p, goi] of [
      ['Head · Target + KCK', P.mbManager, (q: any) => cycles.doiTargetCoHoanTac(q, hv.cy, { newTarget: '5 KCK', reason: 'D52' })],
      ['Admin · Target', nguoi('office_admin'), (q: any) => cycles.doiTargetCoHoanTac(q, hv.cy, { newTarget: 5, reason: 'D52' })],
      ['Head · PATCH lộ trình (Bổ sung hồ sơ)', P.mbManager, (q: any) => cycles.updateCycleCoHoanTac(q, hv.cy, { targetScore: 5, lyDo: 'D52' })],
    ] as const) {
      const truoc = caDb();
      xoaNho(); const r = goi(p);
      assert(r.dao && one('SELECT target_score t FROM learning_cycles WHERE id = ?', hv.cy).t === 5 && lech(truoc).some((x) => x.startsWith('cycle_target_revisions')), `${ten}: ${JSON.stringify(r).slice(0, 200)}`);
      xoaNho(); cycles.hoanTacTuanBatDau(p, hv.cy, r.dao);
      khongLech(truoc, ten);
      const nk = one(`SELECT after_json a FROM audit_logs WHERE entity_type = 'learning_cycle' AND entity_id = ? ORDER BY id DESC LIMIT 1`, hv.cy);
      assert(JSON.parse(nk.a)._hoan === true && JSON.parse(nk.a).target === hv.tg, `${ten}: nhật ký ${nk.a}`);
      assert(ma(() => cycles.hoanTacTuanBatDau(p, hv.cy, r.dao)) === 409, `${ten}: lần hai phải 409`);
    }
    assert(cycles.doiTargetCoHoanTac(P.mbManager, hv.cy, { newTarget: hv.tg, reason: 'D52' }).dao === undefined, 'không đổi gì thì không có bản ghi');
  }));

  check('D52-2 · Hoàn tác Target: người khác đã đổi Target sau đó → 409, giữ bản mới; người không có quyền → 403; người không đổi được KCK không trả KCK', thu(() => {
    const hv = hvFt();
    const r = cycles.doiTargetCoHoanTac(P.mbManager, hv.cy, { newTarget: 5, reason: 'D52' });
    assert(ma(() => cycles.hoanTacTuanBatDau(P.subjectTeacher, hv.cy, r.dao)) === 403, 'GV bộ môn');
    const g = cuon(() => {
      xoaNho(); cycles.reviseTarget(nguoi('consultant'), hv.cy, { newTarget: 5.5, reason: 'TVV đổi' });
      assert(ma(() => cycles.hoanTacTuanBatDau(P.mbManager, hv.cy, r.dao)) === 409, 'đã có người đổi sau');
      assert(one('SELECT target_score t FROM learning_cycles WHERE id = ?', hv.cy).t === 5.5, 'giữ bản mới');
    });
    if (g) throw g;
    xoaNho(); cycles.hoanTacTuanBatDau(P.mbManager, hv.cy, r.dao);
    xoaNho(); const k = cycles.doiTargetCoHoanTac(P.mbManager, hv.cy, { newTarget: '5 KCK', reason: 'D52' });
    assert(ma(() => cycles.hoanTacTuanBatDau(nguoi('office_admin'), hv.cy, k.dao)) === 403, 'Admin không bỏ KCK qua Hoàn tác');
  }));

  check('D52-2 · đổi Môn một HV (FT và lớp thường, có Case mở, có bài đã chấm) → Hoàn tác: cả DB y như trước; hai lần liền nhau đảo ngược thứ tự được', thu(() => {
    const ds = conn.prepare(`SELECT s.id sid, cy.id cy, cy.route r, cy.programme_code ct, (SELECT COUNT(*) FROM sos_cases sc WHERE sc.student_id = s.id AND sc.status != 'done') nCase,
        (SELECT group_concat(DISTINCT sc.topic) FROM sos_cases sc WHERE sc.cycle_id = cy.id AND sc.status != 'done') td
      FROM students s JOIN learning_cycles cy ON cy.student_id = s.id AND cy.status = 'active' JOIN enrollments e ON e.student_id = s.id AND e.status = 'active'
      WHERE s.status = 'active' AND s.archived_at IS NULL AND EXISTS (SELECT 1 FROM assessment_attempts a WHERE a.cycle_id = cy.id AND a.status != 'cancelled') ORDER BY nCase DESC, s.id`).all() as any[];
    const chon = [...ds.filter((x) => x.r && x.nCase).slice(0, 5), ...ds.filter((x) => x.r && !x.nCase).slice(0, 2), ...ds.filter((x) => !x.r && x.nCase).slice(0, 4), ...ds.filter((x) => !x.r && !x.nCase).slice(0, 1)];
    let dongCase = 0, lan = 0;
    for (const x of chon) {
      const mon = x.r ? [['listening', 'reading'], ['listening', 'reading', 'speaking', 'writing2'], ['writing1', 'writing2', 'speaking']] : [['listening', 'reading'], ['writing', 'speaking']];
      for (const m of mon) {
        const e = cuon(() => {
          ghiSoHocVien([x.sid]);
          const truoc = caDb(); let r: any;
          try { r = htMon.doiMonCoHoanTac(P.admin, x.cy, m); } catch (l: any) { if (l?.status === 400) return; throw l; }   // chương trình không có môn này
          if (!r.doi) return;
          lan += 1; dongCase += r.caseDong;
          assert(r.dao, `HV ${x.sid} ${m}: thiếu dao`);
          ghiSoHocVien([x.sid]);
          const giua = caDb();
          xoaNho(); const r2 = htMon.doiMonCoHoanTac(P.admin, x.cy, null);
          if (r2.dao) { xoaNho(); htMon.hoanTacMon(P.admin, x.cy, r2.dao); khongLech(giua, `HV ${x.sid} (${x.r ?? x.ct}) ${m} → đủ môn`); }
          xoaNho(); htMon.hoanTacMon(P.admin, x.cy, r.dao);
          khongLech(truoc, `HV ${x.sid} (${x.r ?? x.ct}) bỏ còn ${m}`);
          assert(ma(() => htMon.hoanTacMon(P.admin, x.cy, r.dao)) === 409, 'lần hai phải 409');
        });
        if (e) throw e;
      }
    }
    assert(lan >= 12 && dongCase >= 3, `ca thử quá ít: ${lan} lần đổi, ${dongCase} Case đóng`);
  }));

  check('D52-2 · Hoàn tác Môn khi SOS đổi bước (bước có Meeting bị gỡ, bước mới thêm): việc chính SOS còn việc mở thì không tự "Xong"', thu(() => {
    const a = one(`SELECT id, student_id sid, cycle_id cy FROM assessment_attempts WHERE COALESCE(kind, 'mock') = 'mock' AND status = 'done' AND cycle_id IN (SELECT id FROM learning_cycles WHERE status = 'active') AND student_id IN (SELECT id FROM students WHERE status = 'active')
      AND id NOT IN (SELECT attempt_id FROM sos_coordination_actions) AND id NOT IN (SELECT attempt_id FROM viec_sos_cha) ORDER BY id LIMIT 1`);
    const buoc = (kind: string, status: string) => Number(conn.prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, preset, status, created_at) VALUES (?, ?, ?, 1, ?, '2026-09-01T00:00:00Z')`).run(a.id, a.sid, kind, status).lastInsertRowid);
    buoc('talk_student', 'done');
    const ph = buoc('cx_meeting_family', 'pending');
    const mp = Number(conn.prepare(`INSERT INTO meeting_phan (phoi_hop_id, phan, student_id, tao_luc) VALUES (?, 'xep_lich', ?, '2026-09-01T00:00:00Z')`).run(ph, a.sid).lastInsertRowid);
    const dem = () => one('SELECT con_mo > 0 AS mo, song FROM v_sos_cha_dem WHERE attempt_id = ?', a.id);
    assert(dem().mo === 1 && dem().song === 1, `tiền đề: ${JSON.stringify(dem())}`);
    ghiSoHocVien([a.sid]); const truoc = caDb();
    const { g } = ghi.chupKhac(conn, dongSos(a.sid), () => {
      buoc('talk_family', 'pending');
      conn.prepare(`UPDATE sos_coordination_actions SET status = 'removed' WHERE id = ?`).run(ph);
      conn.prepare(`UPDATE meeting_phan SET trang_thai = 'bo' WHERE id = ?`).run(mp);
    });
    xoaNho(); htMon.hoanTacMon(P.admin, a.cy, ghi.luuGhiDao(conn, { loai: 'lo_trinh.mon', bang: 'learning_cycles', id: a.cy, nguoi: P.admin.userId, ghi: g }));
    khongLech(truoc, 'SOS đổi bước');
  }));

  check('D52-2 · đổi Môn làm SOS tự xong: chuông "Xong" gửi trước COMMIT, Hoàn tác gỡ cả chuông', () => {
    const ds = conn.prepare(`SELECT a.id, a.student_id sid, a.cycle_id cy FROM v_sos_cha_dem d JOIN assessment_attempts a ON a.id = d.attempt_id JOIN learning_cycles c ON c.id = a.cycle_id AND c.status = 'active' AND c.route IS NOT NULL
      JOIN students s ON s.id = a.student_id AND s.status = 'active' WHERE d.con_mo > 0 AND d.song ORDER BY a.id`).all() as any[];
    let tuXong = 0;
    for (const a of ds) for (const m of [['listening', 'reading'], ['speaking'], ['writing1', 'writing2']]) {
      if (tuXong >= 2) break;
      const e = cuon(() => {   // `tx` thật: việc hẹn trước COMMIT chỉ chạy khi gọi `chayHenNgay`
        conn.prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, custom_name, status, performed_on, created_at) VALUES (?, ?, 'other', 'D52 đã làm', 'done', '2026-09-01', '2026-09-01T00:00:00Z')`).run(a.id, a.sid);
        ghiSoHocVien([a.sid]); chayHenNgay();
        const truoc = caDb(), chuong = () => one(`SELECT COUNT(*) n FROM notifications WHERE dedup_key LIKE ?`, `gv:sos:${a.id}:xong:%`).n, n0 = chuong();
        const r = htMon.doiMonCoHoanTac(P.admin, a.cy, m); chayHenNgay(); xoaNho();
        if (!r.dao || chuong() === n0) return;
        tuXong += 1;
        htMon.hoanTacMon(P.admin, a.cy, r.dao); chayHenNgay();
        khongLech(truoc, `lượt ${a.id} ${m}`);
      });
      if (e && e.status !== 400) throw e;
    }
    assert(tuXong > 0, 'không có ca SOS tự xong để thử');
  });

  check('D52-2 · Hoàn tác Môn: đã có người đổi môn sau đó → 409, giữ bản mới; GV bộ môn → 403; xem trước không ghi', thu(() => {
    const hv = hvFt();
    const t0 = caDb();
    assert(htMon.doiMonCoHoanTac(P.mbManager, hv.cy, ['listening', 'reading'], { xemTruoc: true }).dao === undefined && !lech(t0).length, 'xem trước');
    const r = htMon.doiMonCoHoanTac(P.mbManager, hv.cy, ['listening', 'reading']);
    assert(ma(() => htMon.hoanTacMon(P.subjectTeacher, hv.cy, r.dao)) === 403, 'GV bộ môn');
    xoaNho(); htMon.doiMonCoHoanTac(nguoi('consultant'), hv.cy, ['speaking', 'reading']);
    const sau = caDb();
    assert(ma(() => htMon.hoanTacMon(P.mbManager, hv.cy, r.dao)) === 409, 'đã có người đổi sau');
    assert(!lech(sau).length, '409 mà vẫn ghi');
  }));

  check('D52-2 · số câu: đổi và Hoàn tác Target, Môn của một HV trong trần', thu(() => {
    const hv = hvFt();
    const nhieuCase = one(`SELECT cy.id FROM learning_cycles cy JOIN students s ON s.id = cy.student_id AND s.status = 'active' AND s.archived_at IS NULL WHERE cy.status = 'active' AND cy.route IS NOT NULL
      ORDER BY (SELECT COUNT(*) FROM sos_cases c WHERE c.cycle_id = cy.id AND c.status != 'done' AND c.topic IN ('speaking', 'writing1', 'writing2')) DESC, cy.id LIMIT 1`).id;
    let a: any, b: any;
    const dem = (fn: () => void) => { xoaNho(); const s0 = soCauSql(); fn(); return soCauSql() - s0; };
    const n = [dem(() => { a = cycles.doiTargetCoHoanTac(P.mbManager, hv.cy, { newTarget: 5, reason: 'D52' }); }), 0, 0, 0];
    n[2] = dem(() => { b = htMon.doiMonCoHoanTac(P.admin, nhieuCase, ['listening', 'reading']); });
    n[3] = dem(() => htMon.hoanTacMon(P.admin, nhieuCase, b.dao));
    n[1] = dem(() => cycles.hoanTacTuanBatDau(P.mbManager, hv.cy, a.dao));
    console.log(`      (đo: ${n.join(' · ')} câu)`);
    const tran = [TRAN_GHI_LO.doiTargetHoanTac, TRAN_GHI_LO.hoanTacTarget, TRAN_GHI_LO.doiMonHoanTac, TRAN_GHI_LO.hoanTacMon];
    assert(n.every((x, i) => x <= tran[i]), `${n.join(' / ')} · trần ${tran.join(' / ')}`);
  }));

  check('D52-2 · một lần lưu đổi Target rồi Môn: Hoàn tác ngược thứ tự trả cả DB; đề xuất Target của GV: Hoàn tác = rút thẻ', thu(() => {
    const hv = hvFt();
    ghiSoHocVien([hv.sid]);
    const truoc = caDb();
    const a = cycles.doiTargetCoHoanTac(P.mbManager, hv.cy, { newTarget: 5, reason: 'D52' });
    xoaNho(); const b = htMon.doiMonCoHoanTac(P.mbManager, hv.cy, ['listening', 'reading']);
    xoaNho(); htMon.hoanTacMon(P.mbManager, hv.cy, b.dao); xoaNho(); cycles.hoanTacTuanBatDau(P.mbManager, hv.cy, a.dao);
    khongLech(truoc, 'Target + Môn');
    const dx = deXuat.guiDeXuatSua(P.coreTeacher, hv.sid, { truong: 'target', moi: 5, lyDo: 'D52' });
    xoaNho(); yeuCau.rutYeuCau(P.coreTeacher, dx.id);
    assert(one('SELECT trang_thai t FROM yeu_cau_duyet WHERE id = ?', dx.id).t === 'tu_dong', 'thẻ đã rút');
  }));

  // ---------------------------------------------------------------- Việc 3
  const pc: any = await import('../classes/phanCongGv.ts');
  const xk: any = await import('../classes/xoaKetThucLop.ts');
  const week: any = await import('../platform/week.ts');
  const MO_LAI = 'Lớp {ds} đã kết thúc — Mở lại lớp để phân công?';

  check('D52-3 · lớp đã kết thúc: đổi mốc, huỷ lịch đổi GV, Hoàn tác (lần lưu, đổi mốc, huỷ lịch) hỏi "Mở lại lớp" như lúc lưu; chưa đồng ý thì không ghi gì, đồng ý thì lớp mở lại có nhật ký', thu(() => {
    const MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id, start = addDays(week.mondayOf(TODAY), -70);
    const [A, B] = ['teacher', 'teacher'].map((r) => nguoi(r).userId);
    const X = intake.createClass(P.admin, { code: 'MB D52-1', branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: start, startPeriodId: week.ensurePeriod(start).id }).id as number;
    for (const k of [null, 'listening', 'reading']) conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`).run(A, X, k, k ? 0 : 1, new Date().toISOString());
    const QL = P.mbManager, W = (n: number) => ({ loai: 'tuan', tuanId: week.ensurePeriod(addDays(week.mondayOf(TODAY), 7 * n)).id });
    const luu = (hieuLuc: object): number => { xoaNho(); return pc.luuPhanCong(QL, { hieuLuc, lop: [{ classId: X, slots: [{ userId: A, skill: null, isCore: true }, { userId: A, skill: 'reading', isCore: false }, { userId: B, skill: 'listening', isCore: false }] }] }).lo; };
    const cho = () => (conn.prepare(`SELECT id FROM doi_phan_cong WHERE class_id = ? AND trang_thai = 'cho'`).all(X) as any[]).map((r) => r.id);
    const ca: [string, () => () => unknown][] = [
      ['lưu', () => () => luu({ loai: 'hom-nay' })],
      ['đổi mốc sang tuần khác', () => { luu(W(2)); const ids = cho(); return () => pc.doiMocCho(QL, ids, W(3)); }],
      ['đổi mốc Ngay hôm nay', () => { luu(W(2)); const ids = cho(); return () => pc.doiMocCho(QL, ids, { loai: 'hom-nay' }); }],
      ['huỷ lịch đổi', () => { luu(W(2)); const ids = cho(); return () => pc.huyCho(QL, ids); }],
      ['Hoàn tác lần lưu hôm nay', () => { const lo = luu({ loai: 'hom-nay' }); return () => pc.hoanTacLuu(QL, { lo }); }],
      ['Hoàn tác lần lưu từ tuần sau', () => { const lo = luu(W(2)); return () => pc.hoanTacLuu(QL, { lo }); }],
      ['Hoàn tác đổi mốc', () => { luu(W(2)); xoaNho(); const { dao } = pc.doiMocCho(QL, cho(), W(3)); return () => pc.hoanTacLuu(QL, { dao }); }],
      ['Hoàn tác huỷ lịch', () => { luu(W(2)); xoaNho(); const { dao } = pc.huyCho(QL, cho()); return () => pc.hoanTacLuu(QL, { dao }); }],
    ];
    const pcNay = () => JSON.stringify([conn.prepare(`SELECT user_id, skill, is_core FROM teacher_assignments WHERE class_id = ? AND status = 'active' ORDER BY id`).all(X), conn.prepare(`SELECT id, trang_thai, hieu_luc FROM doi_phan_cong WHERE class_id = ? ORDER BY id`).all(X)]);
    for (const [ten, dung] of ca) {
      const e = cuon(() => {
        /* Cùng thao tác ở lớp đang chạy: kết quả phân công để so. */
        let mong = '';
        const l = cuon(() => { const lam = dung(); xoaNho(); lam(); mong = pcNay(); }); if (l) throw l;
        const lam = dung(), gocLop = one('SELECT status, finished_at FROM classes WHERE id = ?', X);
        xoaNho(); xk.ketThucLop(P.admin, X);
        const truoc = caDb();
        let hoi: any = null; xoaNho();
        try { lam(); } catch (x) { hoi = x; }
        assert(hoi?.status === 409 && hoi.details?.canXacNhan && hoi.details.ma === MO_LAI, `${ten}: phải hỏi Mở lại lớp, được ${hoi ? `${hoi.status} ${hoi.message}` : 'chạy luôn'}`);
        assert(!lech(truoc).length, `${ten}: chưa đồng ý mà đã ghi ${lech(truoc)[0]}`);
        xoaNho(); voiXacNhan(lam);
        const nay = one('SELECT status, finished_at FROM classes WHERE id = ?', X);
        assert(JSON.stringify(nay) === JSON.stringify(gocLop), `${ten}: lớp ${JSON.stringify(nay)}`);
        assert(one(`SELECT COUNT(*) n FROM audit_logs WHERE entity_type = 'class' AND entity_id = ? AND action = 'class.reopened'`, X).n === 1, `${ten}: nhật ký Mở lại`);
        assert(pcNay() === mong, `${ten}: phân công ${pcNay()} · lớp đang chạy ra ${mong}`);
      });
      if (e) throw e;
    }
  }));

  check('D52-3 · Hoàn tác vướng (ô đã đổi tiếp) ở lớp đã kết thúc: báo vướng ngay, không hỏi mở lớp', thu(() => {
    const [A, B, C] = [1, 2, 3].map(() => nguoi('teacher').userId);
    const start = addDays(week.mondayOf(TODAY), -70);
    const X = intake.createClass(P.admin, { code: 'MB D52-2', branchId: one(`SELECT id FROM branches WHERE code = 'MB'`).id, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: start, startPeriodId: week.ensurePeriod(start).id }).id as number;
    for (const k of [null, 'listening', 'reading']) conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`).run(A, X, k, k ? 0 : 1, new Date().toISOString());
    const luu = (u: number) => { xoaNho(); return pc.luuPhanCong(P.mbManager, { hieuLuc: { loai: 'hom-nay' }, lop: [{ classId: X, slots: [{ userId: A, skill: null, isCore: true }, { userId: A, skill: 'reading', isCore: false }, { userId: u, skill: 'listening', isCore: false }] }] }).lo; };
    const lo = luu(B); luu(C); xoaNho(); xk.ketThucLop(P.admin, X);
    let e: any = null; xoaNho();
    try { pc.hoanTacLuu(P.mbManager, { lo }); } catch (x) { e = x; }
    assert(e?.status === 409 && !e.details?.canXacNhan, `phải báo vướng: ${e?.message}`);
  }));

  // ---------------------------------------------------------------- Việc 4
  check('D52-4 · mọi câu lỗi viết liền trong server/src/yThuc (kể cả câu để ở hằng, ở require_, câu chọn một trong hai) có bản Anh; "Chốt lộ trình" một tên Anh', () => {
    const ts = createRequire(import.meta.url)('typescript') as typeof import('typescript');
    const goc = path.join(process.cwd(), 'server/src/yThuc');
    const ast = fs.readdirSync(goc).filter((x) => x.endsWith('.ts')).map((x) => ts.createSourceFile(x, fs.readFileSync(path.join(goc, x), 'utf8'), ts.ScriptTarget.Latest, true));
    const chu = (n: any): string | null => (!n ? null : ts.isStringLiteralLike(n) ? n.text : ts.isParenthesizedExpression(n) ? chu(n.expression)
      : ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.PlusToken && chu(n.left) !== null && chu(n.right) !== null ? `${chu(n.left)}${chu(n.right)}` : null);
    const hang = new Map<string, string>();
    for (const f of ast) for (const st of f.statements) if (ts.isVariableStatement(st)) for (const d of st.declarationList.declarations) { const c = chu(d.initializer); if (c !== null) hang.set(d.name.getText(), c); }
    const thieu = new Set<string>(); let soCau = 0;
    for (const f of ast) (function duyet(n: any) {
      if (ts.isCallExpression(n) && /^(badRequest|forbidden|notFound|conflict|require_|loi)$/.test(n.expression.getText())) for (const a of n.arguments as any) for (const x of ts.isConditionalExpression(a) ? [a.whenTrue, a.whenFalse] : [a]) {
        const c = chu(x) ?? (ts.isIdentifier(x) ? hang.get(x.text) ?? null : null);
        if (c && /[À-ỹ]/.test(c)) { soCau += 1; if (!(c in EN)) thieu.add(`${f.fileName} "${c}"`); }
      }
      ts.forEachChild(n, duyet);
    })(f);
    assert(soCau > 100 && !thieu.size, `${thieu.size} câu chưa có bản Anh (đọc ${soCau}): ${[...thieu].slice(0, 5).join(' · ')}`);
    const lech = Object.entries(EN).filter(([k, v]) => k.includes('Chốt lộ trình') && typeof v === 'string' && !/set (the )?pathway/i.test(v)).map(([k, v]) => `${k} → ${v}`);
    assert(!lech.length, `"Chốt lộ trình" khác tên: ${lech.slice(0, 4).join(' · ')}`);
  });

  // ---------------------------------------------------------------- Việc 5
  check('D52-5 · hướng dẫn Phân công GV của Head, Admin nói ô trống chọn là lưu, đổi người thì Lưu cuối dòng; có bản Anh', () => {
    for (const [tep, id] of [['ql', 'ql-hvl-phan-cong'], ['admin', 'ad-hvl-phan-cong']]) {
      const dong = fs.readFileSync(path.join(process.cwd(), `shared/huongDan/${tep}.ts`), 'utf8').split('\n').find((x) => x.includes(`id: '${id}'`)) ?? '';
      const buoc = /'(Ô trống: chọn là lưu\. Đổi người: <b>Lưu<\/b> cuối dòng[^']*)'/.exec(dong)?.[1];
      assert(buoc && buoc in EN, `${id}: ${buoc ?? 'chưa nói ô trống chọn là lưu'}`);
    }
  });

  // ---------------------------------------------------------------- Việc 7
  const schedule: any = await import('../classes/schedule.ts');
  const lichSu: any = await import('../students/lichSuSua.ts');
  check('D52-7 · đổi khai giảng lớp FT: mỗi HV bị kéo Tuần bắt đầu có một dòng ở Lịch sử thay đổi của mình (người đổi, tuần cũ → mới, nguồn); HV đứng yên thì không; Hoàn tác cũng ghi; nhật ký một câu cho cả lô', thu(() => {
    const W = (n: number) => week.ensurePeriod(addDays(week.mondayOf(TODAY), 7 * n)).id as number, MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id;
    const lop = (n: number) => {
      const id = intake.createClass(P.admin, { code: `MB D52-7${n}`, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: addDays(week.mondayOf(TODAY), 7), startPeriodId: W(1) }).id as number;
      xoaNho(); const hv = intake.commitIntake(P.admin, { classId: id, rows: Array.from({ length: n }, (_, i) => ({ fullName: `D52 Khai giảng ${i}`, email: emailThu() })) }).studentIds as number[];
      conn.prepare(`UPDATE learning_cycles SET start_period_id = ? WHERE student_id IN (SELECT value FROM json_each(?))`).run(W(1), JSON.stringify(hv));
      return { id, hv, ma: `MB D52-7${n}` };
    };
    const nk = (sid: number) => conn.prepare(`SELECT l.actor_user_id u, l.before_json b, l.after_json f FROM audit_logs l JOIN learning_cycles cy ON cy.id = l.entity_id WHERE l.entity_type = 'learning_cycle' AND l.action = 'cycle.update' AND cy.student_id = ? ORDER BY l.id`).all(sid) as any[];
    const doi = (id: number, vao: object) => { xoaNho(); const s0 = soCauSql(); const r = schedule.setClassProgress(P.mbManager, id, vao); return { r, cau: soCauSql() - s0 }; };
    const a = lop(4), b = lop(1), dung = a.hv[3];
    conn.prepare('UPDATE learning_cycles SET start_period_id = ? WHERE student_id = ?').run(W(5), dung);
    const x = doi(a.id, { startPeriodId: W(3) }), y = doi(b.id, { startPeriodId: W(3) });
    for (const sid of a.hv.slice(0, 3)) {
      const d = nk(sid);
      assert(d.length === 1 && d[0].u === P.mbManager.userId && JSON.parse(d[0].b).start_period_id === W(1) && JSON.parse(d[0].f).start_period_id === W(3), `HV ${sid}: ${JSON.stringify(d)}`);
    }
    assert(!nk(dung).length, 'HV đứng yên mà có dòng');
    xoaNho(); const man = JSON.stringify(lichSu.lichSuSua(P.mbManager, a.hv[0], {}));
    assert(man.includes('Tuần bắt đầu LT') && man.includes(`Đổi khai giảng ${a.ma}`), `Lịch sử thay đổi của HV: ${man.slice(0, 400)}`);
    const h = doi(a.id, { startPeriodId: W(1), dao: x.r.dao });
    const c = nk(a.hv[0]);
    assert(c.length === 2 && JSON.parse(c[1].b).start_period_id === W(3) && JSON.parse(c[1].f).start_period_id === W(1) && JSON.parse(c[1].f)._hoan === true && !nk(dung).length, `Hoàn tác: ${JSON.stringify(c)}`);
    const h1 = doi(b.id, { startPeriodId: W(1), dao: y.r.dao });
    /* Hoàn tác: `daoLai` trả mỗi lộ trình một câu (có từ trước); phần nhật ký một câu cho cả lô. */
    assert(x.cau === y.cau && h.cau - h1.cau <= 2, `số câu theo số HV: đổi ${x.cau} / ${y.cau}, Hoàn tác ${h.cau} / ${h1.cau}`);
  }));
}
