/**
 * Đợt 37a (N489): Quay lại học › Học tiếp sang LỚP KHÁC ngay hôm nay có Hoàn tác — bản ghi đảo `quay_lai.doi_lop`, đường `POST /students/:id/hoan-tac-quay-lai`.
 * So cả DB trước / sau (trừ nhật ký, bản ghi đảo; chuông bỏ qua dấu đã đọc). Mỗi ca ghi trong giao dịch rồi cuộn lại.
 */
import fs from 'node:fs';
import path from 'node:path';
import { moKhungGhiGop, type Goi } from './khungGhiGop.ts';

export async function runPrDot37aTests(t: any) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays } = t;
  const thv: any = await import('../students/trangThaiHv.ts');
  const students: any = await import('../students/students.ts');
  const htcn: any = await import('../classes/hoanTacChuyenNgay.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const { VIEC_CUOI_SQL, docViecCuoi, loaiHoanTac } = await import('../students/tamDung.ts');
  const { xoaNho, soCauSql } = await import('../platform/nguCanhRequest.ts');
  const { tuanChonDuoc } = await import('../../../shared/domain/index.ts');
  console.log('\nĐợt 37a · Quay lại học sang lớp khác có Hoàn tác');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const thu = <T>(fn: () => T) => (): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const loiCua = (fn: () => unknown): any => { conn.exec('SAVEPOINT l37'); try { fn(); return null; } catch (e) { conn.exec('ROLLBACK TO l37'); return e; } finally { conn.exec('RELEASE l37'); xoaNho(); } };

  const bang = all(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`).map((r) => r.name as string).filter((b) => b !== 'audit_logs' && b !== 'ghi_dao');
  const chup = () => new Map(bang.map((b) => [b, all(`SELECT rowid AS __r, * FROM "${b}" ORDER BY rowid`).map((d) => JSON.stringify(b === 'notifications' ? { ...d, read_at: 0, danh_dau: 0 } : d))]));
  const khac = (a: Map<string, string[]>, b: Map<string, string[]>) => bang.flatMap((x) => {
    const cu = new Set(a.get(x)), nay = new Set(b.get(x));
    return [...a.get(x)!.filter((d) => !nay.has(d)).map((d) => `${x} − ${d.slice(0, 260)}`), ...b.get(x)!.filter((d) => !cu.has(d)).map((d) => `${x} + ${d.slice(0, 260)}`)];
  });
  const nhuCu = (truoc: Map<string, string[]>, ten: string) => { const d = khac(truoc, chup()); assert(!d.length, `${ten}: còn khác sau Hoàn tác (${d.length}):\n      ${d.slice(0, 12).join('\n      ')}`); };

  const lop = (code: string) => one('SELECT id FROM classes WHERE code = ?', code).id as number;
  /** HV đang học lớp `code`, không quyết định chuyển lớp chờ; nhiều Case / PA mở đứng trước (tạm dừng thì vào Thùng rác). */
  const emCua = (code: string) => one(`SELECT s.id FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = ? AND e.status = 'active' AND s.status = 'active' AND s.archived_at IS NULL
      AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop l WHERE l.student_id = s.id AND l.trang_thai = 'cho')
    ORDER BY (SELECT COUNT(*) FROM sos_cases c LEFT JOIN case_interventions iv ON iv.case_id = c.id WHERE c.student_id = s.id AND c.status != 'done') DESC, s.id LIMIT 1`, lop(code)).id as number;
  const soCaseMo = (sid: number) => one(`SELECT COUNT(*) n FROM sos_cases WHERE student_id = ? AND status != 'done'`, sid).n as number;
  const hv = (sid: number) => one('SELECT status, archived_at, finished_at, hen_quay_lai_tuan AS hen, hen_quay_lai AS hj FROM students WHERE id = ?', sid);
  const lopNay = (sid: number) => one(`SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'active'`, sid)?.class_id;
  const soDao = () => one('SELECT COUNT(*) n FROM ghi_dao').n as number;
  const vaoLuuTru = (sid: number, st: 'inactive' | 'finished') => { thv.doiTrangThai(P.mbManager, sid, { status: st, date: addDays(TODAY, -7), reason: 'Thử 37a', huyLenh: true }); xoaNho(); };
  const quayLai = (sid: number, den: string, them: Record<string, unknown> = {}, p = P.mbManager) => { const r = thv.quayLaiHoc(p, sid, { cach: 'hoc_tiep', lopMoiId: lop(den), mucTieu: 6.5, ...them }); xoaNho(); return r; };
  const hoanTac = (sid: number, p = P.mbManager) => { const r = thv.hoanTacQuayLai(p, sid); xoaNho(); return r; };
  const cuoi = (sid: number) => docViecCuoi(one(`SELECT ${VIEC_CUOI_SQL('?')} AS j`, sid).j);

  for (const st of ['inactive', 'finished'] as const) {
    const ten = st === 'inactive' ? 'Tạm dừng' : 'Kết thúc học';
    for (const [tu, den] of [['MB FT 101', 'MB FT 102'], ['MB FT 101', 'MB FT RF 12'], ['MB BE 03', 'MB BE 04'], ['MB BE 03', 'MB FT 101'], ['MB FT 102', 'MB BE 04'], ['MB FT 101', 'CP FT 110']] as const) {
      for (const taoViec of [true, false]) {
        check(`37a-1 · HV ${ten} · ${tu} → ${den} · ${taoViec ? 'tạo việc' : 'chỉ chuông'} → Hoàn tác: mọi bảng như trước`, thu(() => {
          const sid = emCua(tu);
          vaoLuuTru(sid, st);
          const h0 = hv(sid), truoc = chup();
          quayLai(sid, den, { taoViec });
          assert(hv(sid).status === 'active' && lopNay(sid) === lop(den), 'tiền đề: đang học lớp mới');
          if (taoViec) assert(one(`SELECT COUNT(*) n FROM tasks WHERE tuyen_loai = 'quay_lai' AND tuyen_khoa = ?`, sid).n === 1, 'tiền đề: có việc Quay lại học');
          conn.prepare('UPDATE notifications SET read_at = ? WHERE id = (SELECT MAX(id) FROM notifications)').run(TODAY);   // người nhận đã đọc tin không chặn Hoàn tác
          const r = hoanTac(sid);
          assert(r?.status === st && r.archived_at === h0.archived_at, `trả về HV: ${r?.status} ${r?.archived_at}`);
          nhuCu(truoc, `${tu} → ${den}`);
          assert(cuoi(sid)?.action === (st === 'inactive' ? 'student.resume_undo' : 'student.rejoin_undo'), `nhật ký: ${cuoi(sid)?.action}`);
          if (st === 'finished') assert(loaiHoanTac(st, cuoi(sid)) === 'ket_thuc', 'nút Hoàn tác Kết thúc học hiện lại');
        }));
      }
    }
  }

  check('37a-2 · HV Kết thúc học: sau Hoàn tác, Hoàn tác Kết thúc học vẫn chạy (HV đang học lớp cũ)', thu(() => {
    const sid = emCua('MB FT 101');
    vaoLuuTru(sid, 'finished');
    quayLai(sid, 'MB FT 102'); hoanTac(sid);
    students.hoanTacKetThuc(P.mbManager, sid);
    assert(hv(sid).status === 'active' && lopNay(sid) === lop('MB FT 101'), JSON.stringify([hv(sid), lopNay(sid)]));
  }));

  check('37a-3 · Case trong Thùng rác vì Tạm dừng (N276): quay lại → về; Hoàn tác → lại vào Thùng rác; quay lại lần nữa → về đủ', thu(() => {
    const sid = one(`SELECT c.student_id AS id FROM sos_cases c JOIN students s ON s.id = c.student_id JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' JOIN classes k ON k.id = e.class_id AND k.status = 'active'
      WHERE c.status != 'done' AND s.status = 'active' AND s.archived_at IS NULL AND k.code LIKE 'MB FT%' AND k.code != 'MB FT 102' AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop l WHERE l.student_id = s.id AND l.trang_thai = 'cho')
      GROUP BY c.student_id ORDER BY (SELECT COUNT(*) FROM case_interventions iv JOIN sos_cases c2 ON c2.id = iv.case_id WHERE c2.student_id = s.id AND c2.status != 'done') DESC, s.id LIMIT 1`).id as number;
    const cs = one(`SELECT id FROM sos_cases WHERE student_id = ? AND status != 'done' ORDER BY id LIMIT 1`, sid).id as number;
    /* Bảng con của Case mà seed có thể không có dòng. */
    conn.prepare(`INSERT INTO attachments (owner_type, owner_id, kind, url, display_name, uploaded_by, created_at) VALUES ('sos_case', ?, 'link', 'https://vi-du.test/37a', 'Thử 37a', ?, ?)`).run(cs, P.mbManager.userId, TODAY);
    const so = soCaseMo(sid);
    vaoLuuTru(sid, 'inactive');
    const rac = () => one(`SELECT COUNT(*) n FROM thung_rac WHERE loai = 'case' AND hoc_vien_id = ? AND khoi_phuc_luc IS NULL`, sid).n as number;
    assert(so > 0 && soCaseMo(sid) === 0 && rac() === so, `tiền đề: ${so} Case vào Thùng rác, thấy ${rac()}`);
    const truoc = chup();
    quayLai(sid, 'MB FT 102', { taoViec: true });
    assert(soCaseMo(sid) >= so && rac() === 0, 'Case về khi quay lại');
    hoanTac(sid);
    assert(soCaseMo(sid) === 0 && rac() === so, `Hoàn tác: Case lại vào Thùng rác — ${soCaseMo(sid)} mở, ${rac()} trong thùng`);
    nhuCu(truoc, 'Case trong Thùng rác');
    quayLai(sid, 'MB FT 102');
    assert(soCaseMo(sid) >= so && rac() === 0, 'quay lại lần nữa: Case về');
  }));

  check('37a-4 · lớp cũ đã kết thúc: Hoàn tác không mở lại lớp cũ, mọi bảng như trước (HV Tạm dừng, Kết thúc học)', () => {
    for (const st of ['inactive', 'finished'] as const) thu(() => {
      const sid = emCua('MB FT 101');
      vaoLuuTru(sid, st);
      conn.prepare(`UPDATE classes SET status = 'finished', finished_at = ? WHERE id = ?`).run(addDays(TODAY, -3), lop('MB FT 101'));
      xoaNho();
      const truoc = chup();
      quayLai(sid, 'MB FT 102'); hoanTac(sid);
      nhuCu(truoc, st);
      assert(one('SELECT status FROM classes WHERE id = ?', lop('MB FT 101')).status === 'finished', 'lớp cũ vẫn kết thúc');
    })();
  });

  check('37a-5 · kèm Thi tiếp + bớt môn: Hoàn tác trả lịch thi, môn, Case của môn bỏ về như cũ', () => {
    for (const st of ['inactive', 'finished'] as const) thu(() => {
      const sid = emCua('MB FT 101');
      vaoLuuTru(sid, st);
      const truoc = chup();
      quayLai(sid, 'MB FT 102', { thiTiep: addDays(TODAY, 60), monDangKy: ['listening'] });
      const cy = one(`SELECT exam_date, mon_dang_ky FROM learning_cycles WHERE student_id = ? AND status = 'active' ORDER BY seq DESC LIMIT 1`, sid);
      assert(cy.exam_date === addDays(TODAY, 60) && cy.mon_dang_ky === '["listening"]', `tiền đề: ${JSON.stringify(cy)}`);
      hoanTac(sid);
      nhuCu(truoc, st);
    })();
  });

  check('37a-6 · đang có hẹn quay lại học: Hoàn tác trả lại đúng hẹn đó', () => {
    for (const st of ['inactive', 'finished'] as const) thu(() => {
      const sid = emCua('MB FT 101');
      vaoLuuTru(sid, st);
      const [t1] = tuanChonDuoc(TODAY);
      thv.quayLaiHoc(P.mbManager, sid, { cach: 'hoc_tiep', tuan: t1 }); xoaNho();
      const truoc = chup(), h0 = hv(sid);
      quayLai(sid, 'MB FT 102');
      assert(!hv(sid).hen, 'tiền đề: hẹn bỏ khi quay lại ngay');
      hoanTac(sid);
      assert(hv(sid).hen === t1 && hv(sid).hj === h0.hj, `hẹn: ${hv(sid).hen}`);
      nhuCu(truoc, st);
    })();
  });

  check('37a-7 · Chuyển lớp tiếp rồi mới Hoàn tác → 409, dữ liệu không đổi; Hoàn tác lần hai → 409; quá 15 phút → 409 có câu chỉ đường', () => {
    for (const st of ['inactive', 'finished'] as const) thu(() => {
      const sid = emCua('MB FT 101');
      vaoLuuTru(sid, st);
      quayLai(sid, 'MB FT 102');
      assert(loiCua(() => { students.transferStudent(P.mbManager, sid, lop('MB FT RF 12'), TODAY, 'Thử', { note: 'Thử' }); xoaNho(); const truoc = chup(); const e = loiCua(() => hoanTac(sid));
        assert(e?.status === 409 && !khac(truoc, chup()).length && lopNay(sid) === lop('MB FT RF 12'), `chuyển tiếp: ${e?.status} ${e?.message}`); throw new Error('cuộn'); })?.message === 'cuộn', 'chuyển tiếp rồi Hoàn tác');
      const luc = one(`SELECT id, luc FROM ghi_dao ORDER BY id DESC LIMIT 1`);
      conn.prepare('UPDATE ghi_dao SET luc = ? WHERE id = ?').run(new Date(Date.now() - 16 * 60_000).toISOString(), luc.id);
      const muon = loiCua(() => hoanTac(sid));
      assert(muon?.status === 409 && /15 phút/.test(muon.message) && /Chuyển lớp/.test(muon.message) && hv(sid).status === 'active', `quá 15 phút: ${muon?.status} ${muon?.message}`);
      conn.prepare('UPDATE ghi_dao SET luc = ? WHERE id = ?').run(luc.luc, luc.id);
      hoanTac(sid);
      const truoc = chup(), hai = loiCua(() => hoanTac(sid));
      assert(hai?.status === 409 && !khac(truoc, chup()).length, `lần hai: ${hai?.status} ${hai?.message}`);
    })();
  });

  check('37a-8 · quyền: GVCN gọi thẳng → 403, HV đứng yên; Head đưa HV sang lớp chi nhánh khác tự Hoàn tác được; Quản lý chi nhánh ngoài → 403', () => {
    thu(() => {
      const sid = emCua('MB FT 101');
      vaoLuuTru(sid, 'inactive');
      quayLai(sid, 'MB FT 102');
      for (const [ten, p] of [['GVCN', P.coreTeacher], ['Quản lý chi nhánh ngoài', P.cpManager]] as const) assert(loiCua(() => hoanTac(sid, p))?.status === 403 && hv(sid).status === 'active', `${ten} phải 403`);
      assert(loiCua(() => hoanTac(sid, P.admin)) === null, 'Quản trị hoàn tác được');
    })();
    thu(() => {
      const sid = emCua('MB FT 101');
      vaoLuuTru(sid, 'inactive');
      quayLai(sid, 'CP FT 110');
      assert(loiCua(() => hoanTac(sid, P.coreTeacher))?.status === 403, 'GVCN lớp cũ phải 403');
      const e = loiCua(() => hoanTac(sid));
      assert(e === null, `người vừa làm: ${e?.status} ${e?.message}`);
    })();
  });

  check('37a-9 · về lớp cũ, hẹn tuần sau, máy chạy hẹn sang lớp khác, Lộ trình mới: không có bản ghi đảo; Hoàn tác về lớp cũ như trước', () => {
    const [t1] = tuanChonDuoc(TODAY);
    for (const st of ['inactive', 'finished'] as const) thu(() => {
      const sid = emCua('MB FT 101');
      vaoLuuTru(sid, st);
      const n = soDao();
      thv.quayLaiHoc(P.mbManager, sid, { cach: 'hoc_tiep', lopMoiId: lop('MB FT 101') }); xoaNho();
      assert(lopNay(sid) === lop('MB FT 101') && soDao() === n, `${st} về lớp cũ`);
      hoanTac(sid);
      assert(hv(sid).status === st, `${st}: Hoàn tác về lớp cũ`);
      quayLai(sid, 'MB FT 102', { cach: 'lo_trinh_moi' });
      assert(soDao() === n, `${st} Lộ trình mới`);
      hoanTac(sid);
      assert(hv(sid).status === st, `${st}: Hoàn tác Lộ trình mới`);
      quayLai(sid, 'MB FT 102', { tuan: t1 });
      assert(hv(sid).hen === t1 && soDao() === n, `${st} hẹn`);
    })();
    thu(() => {
      const sid = emCua('MB FT 101');
      vaoLuuTru(sid, 'inactive');
      quayLai(sid, 'MB FT 102', { tuan: t1 });
      conn.prepare(`UPDATE students SET hen_quay_lai_tuan = ? WHERE id = ?`).run(TODAY, sid);
      const n = soDao();
      thv.chayHenQuayLai(TODAY); xoaNho();
      assert(lopNay(sid) === lop('MB FT 102') && soDao() === n, 'máy chạy hẹn không chụp');
    })();
  });

  check('37a-10 · quay lại sang lớp khác, Tạm dừng, rồi quay lại LỚP CŨ (là lớp mới lần trước): Hoàn tác đúng lần cuối, không đụng bản ghi cũ', thu(() => {
    const sid = emCua('MB FT 101');
    vaoLuuTru(sid, 'inactive');
    quayLai(sid, 'MB FT 102');
    thv.doiTrangThai(P.mbManager, sid, { status: 'inactive', date: TODAY, reason: 'Thử' }); xoaNho();
    thv.quayLaiHoc(P.mbManager, sid, { cach: 'hoc_tiep' }); xoaNho();
    hoanTac(sid);
    assert(hv(sid).status === 'inactive' && one(`SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'paused'`, sid)?.class_id === lop('MB FT 102'), 'về Tạm dừng ở lớp của lần cuối');
  }));

  check('37a-11 · đo câu SQL: quay lại ngay sang lớp khác (có chụp) · Hoàn tác', thu(() => {
    const sid = emCua('MB FT 101');
    vaoLuuTru(sid, 'inactive');
    let c0 = soCauSql(); quayLai(sid, 'MB FT 102'); const luu = soCauSql() - c0;
    c0 = soCauSql(); hoanTac(sid); const ht = soCauSql() - c0;
    console.log(`    (đo 37a: lưu ${luu} câu · Hoàn tác ${ht} câu)`);
    assert(luu <= 452 && ht <= 90, `vượt trần: lưu ${luu}, Hoàn tác ${ht}`);   // HV nhiều Case trong Thùng rác nhất lớp (HV thường: `TRAN_QUAY_LAI.ngay`, N224-31)
  }));

  /* Rà PTA #3536: việc phát sinh GIỮA lượt quay lại và lượt Hoàn tác. */
  const caseSvc: any = await import('../cases/cases.ts');
  const tinhHinh: any = await import('../yThuc/tinhHinh.ts');
  const mgmt: any = await import('../worklist/mgmttasks.ts');
  const { vietBinhLuan } = await import('../worklist/binhLuan.ts') as any;
  const { suaKetQuaRieng } = await import('../worklist/hoanThanh.ts') as any;
  const { addLink } = await import('../platform/attachments.ts') as any;
  /** Kỹ năng HV chưa có Case: cùng kỹ năng thì chỉ một Case giữ được khoá chống trùng. */
  const caseMoi = (sid: number) => {
    const topic = ['listening', 'reading', 'speaking', 'writing1', 'writing2'].find((k) => !one('SELECT 1 FROM sos_cases WHERE student_id = ? AND topic = ?', sid, k))!;
    return { studentId: sid, title: 'Thử 37a: kỹ năng còn yếu', summary: 'HV làm sai nhiều câu cùng một dạng, cần luyện thêm hai tuần', topic, primaryCode: `student.${topic.replace(/\d/, '')}.other`, observation: 'HV làm sai nhiều câu cùng một dạng, cần luyện thêm hai tuần', idempotencyKey: `k37a-${sid}` };
  };

  await checkAsync('37a-13 · ghi gộp trên Turso: lưu, Hoàn tác, lưu lại, bị chặn → cùng câu trả lời và cùng dữ liệu như `GHI_GOP=0`', async () => {
    const { createSession, datGocNhin } = await import('../auth.ts');
    const phien = (id: number, vai: string) => { const x = createSession(id); datGocNhin(x, vai as any); return x; };
    const head = phien(P.mbManager.userId, 'manager'), gv = phien(P.coreTeacher.userId, 'teacher');
    const td = emCua('MB FT 101'), kt = emCua('MB BE 03');
    const [ftTd, ftKt] = all(`SELECT e.student_id AS id FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = ? AND e.status = 'active' AND s.status = 'active' AND s.archived_at IS NULL AND s.id != ?
        AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop l WHERE l.student_id = s.id AND l.trang_thai = 'cho') ORDER BY s.id LIMIT 2`, lop('MB BE 03'), kt).map((r) => r.id as number);
    const k = await moKhungGhiGop(t, 'dot37a');
    try {
      const gui = (sid: number, duong: string, body: object = {}, ai = head): Goi => ({ ai, method: 'POST', url: `/students/${sid}/${duong}`, body });
      const den = (code: string, them: object = {}) => ({ cach: 'hoc_tiep', lopMoiId: lop(code), mucTieu: 6.5, ...them });
      const sai: string[] = [];
      const r = await k.chayDoi(async (lam) => {
        const luu = async (ten: string, ma: number, tran: number, g: Goi) => {
          const [a, b] = await lam(g);
          console.log(`      ${ten}: ${a.ma} · lượt mạng ${b.luot} → ${a.luot} · câu ${b.cau.length} → ${a.cau.length}`);
          if (a.ma !== ma || a.luot > tran) sai.push(`${ten}: ${a.ma} ${a.than.slice(0, 200)} · ${a.luot} lượt mạng (trần ${tran})`);
        };
        for (const [sid, st, den1] of [[td, 'inactive', 'MB FT 102'], [kt, 'finished', 'MB BE 04']] as const) {
          await luu(`${st} · vào Lưu trữ`, 200, 45, gui(sid, 'status', { status: st, date: addDays(TODAY, -7), reason: 'Thử 37a', huyLenh: true }));
          await luu(`${st} · quay lại, lớp khác`, 200, 140, gui(sid, 'quay-lai', den(den1, { taoViec: true })));
          await luu(`${st} · GVCN Hoàn tác`, 403, 5, gui(sid, 'hoan-tac-quay-lai', {}, gv));
          await luu(`${st} · Hoàn tác`, 200, 70, gui(sid, 'hoan-tac-quay-lai'));   // 15 câu + 6 lượt để đóng việc mới như đường cũ (`dongViecLuuTru`)
          await luu(`${st} · Hoàn tác lần hai`, 409, 8, gui(sid, 'hoan-tac-quay-lai'));
          await luu(`${st} · quay lại lần nữa`, 200, 130, gui(sid, 'quay-lai', den(den1)));
        }
        /* Rà PTA #3536: lượt quay lại mở lộ trình mới (lên FT), GV báo Case trong đó → Hoàn tác báo đúng câu, không ra lỗi ràng buộc dữ liệu, không đổi gì. */
        const duLieu = () => JSON.stringify([...k.bang(k.moi)].filter(([b]) => !/moc_he_thong|sessions/.test(b)));
        for (const [sid, st] of [[ftTd, 'inactive'], [ftKt, 'finished']] as const) {
          await luu(`lên FT, ${st} · vào Lưu trữ`, 200, 45, gui(sid, 'status', { status: st, date: addDays(TODAY, -7), reason: 'Thử 37a', huyLenh: true }));
          await luu(`lên FT, ${st} · quay lại`, 200, 140, gui(sid, 'quay-lai', den('MB FT 101')));
          await luu(`lên FT, ${st} · báo Case`, 200, 999, { ai: head, method: 'POST', url: '/cases/report', body: caseMoi(sid) });   // không đo: đường của Case
          const truoc = duLieu(), [a] = await lam(gui(sid, 'hoan-tac-quay-lai'));
          if (a.ma !== 409 || !a.than.includes('đã có thay đổi sau thao tác này') || truoc !== duLieu()) sai.push(`lên FT, ${st} · Hoàn tác khi đã có Case: ${a.ma} ${a.than.slice(0, 200)}`);
        }
      });
      assert(!sai.length && !r.sai.length, [...sai, ...r.sai].join('\n      '));
    } finally { k.dong(); }
  });

  check('37a-14 · HV Tạm dừng: quay lại sang lớp khác, có Case / Tình hình học tập / việc tay mới rồi Hoàn tác → các việc đó đóng như đường về lớp cũ (N203); quay lại lần nữa: Case cũ và mới về đủ', thu(() => {
    const sid = emCua('MB FT 101'), so = soCaseMo(sid);
    vaoLuuTru(sid, 'inactive');
    quayLai(sid, 'MB FT 102', { taoViec: true });
    const coSan = soCaseMo(sid);
    caseSvc.reportIssue(P.mbManager, caseMoi(sid)); xoaNho();
    assert(so > 0 && soCaseMo(sid) === coSan + 1, `tiền đề: Case cũ ${so}, mới ${soCaseMo(sid) - coSan}`);
    tinhHinh.guiTinhHinh(P.mbManager, { chieu: 'gv_tvv', studentIds: [sid], noiDung: 'HV vắng nhiều, cần báo PH' });
    mgmt.createMgmtTask(P.mbManager, { title: 'Thử 37a', assigneeUserId: P.mbManager.userId, dueDate: addDays(TODAY, 3), studentIds: [sid], classId: lop('MB FT 102') }); xoaNho();
    const mo = () => ({ case: soCaseMo(sid), tinhHinh: one(`SELECT COUNT(*) n FROM tinh_hinh_hoc_tap WHERE student_id = ? AND trang_thai = 'mo'`, sid).n, baoPh: one(`SELECT COUNT(*) n FROM viec_bao_ph WHERE student_id = ? AND trang_thai = 'mo'`, sid).n,
      viecTay: one(`SELECT COUNT(*) n FROM tasks t JOIN task_students ts ON ts.task_id = t.id WHERE ts.student_id = ? AND t.title = 'Thử 37a' AND t.progress != 'stopped'`, sid).n });
    assert(mo().tinhHinh === 1 && mo().viecTay === 1, `tiền đề: ${JSON.stringify(mo())}`);
    hoanTac(sid);
    assert(Object.values(mo()).every((n) => n === 0) && hv(sid).status === 'inactive', `HV về Lưu trữ mà việc còn mở: ${JSON.stringify(mo())}`);
    quayLai(sid, 'MB FT 102');
    assert(soCaseMo(sid) === coSan + 1, `quay lại lần nữa: ${soCaseMo(sid)} Case, phải ${coSan + 1}`);
  }));

  check('37a-15 · có người ghi bình luận / tệp / kết quả vào việc Quay lại học hay Case vừa về → Hoàn tác 409, chữ và tệp còn nguyên', () => {
    const ghi: Record<string, (viec: number, cs: number) => unknown> = {
      'bình luận việc': (viec) => vietBinhLuan(P.mbManager, 'van_hanh', viec, { noiDung: 'Đã gọi PH, HV học từ thứ Hai' }),
      'tệp việc': (viec) => addLink(P.mbManager, { ownerType: 'task', ownerId: viec, url: 'https://vi-du.test/37a', displayName: 'Thử' }),
      'kết quả việc': (viec) => suaKetQuaRieng(P.mbManager, 'van_hanh', viec, { khoi: 'ket_qua', noiDung: 'Đã gọi PH', noiDungCu: '' }),
      'bình luận Case': (_, cs) => vietBinhLuan(P.mbManager, 'case', cs, { noiDung: 'HV đã khá hơn' }),
      'tệp Case': (_, cs) => addLink(P.mbManager, { ownerType: 'sos_case', ownerId: cs, url: 'https://vi-du.test/37a', displayName: 'Thử' }),
    };
    const sai: string[] = [];
    for (const [ten, viet] of Object.entries(ghi)) thu(() => {
      const sid = emCua('MB FT 101');
      vaoLuuTru(sid, 'inactive');
      quayLai(sid, 'MB FT 102', { taoViec: true });
      viet(one(`SELECT id FROM tasks WHERE tuyen_loai = 'quay_lai' AND tuyen_khoa = ? ORDER BY id DESC LIMIT 1`, sid).id, one(`SELECT id FROM sos_cases WHERE student_id = ? AND status != 'done' ORDER BY id LIMIT 1`, sid).id); xoaNho();
      const truoc = chup(), e = loiCua(() => hoanTac(sid));
      if (e?.status !== 409 || !/đã có thay đổi sau thao tác này/.test(e.message) || khac(truoc, chup()).length) sai.push(`${ten}: ${e?.status} ${e?.message}`);
    })();
    assert(!sai.length, sai.join('\n      '));
  });

  check('37a-16 · chuyển tiếp sang chi nhánh khác rồi Hoàn tác lần chuyển đó: Head chi nhánh cũ vẫn Hoàn tác Quay lại được, nhật ký ghi đúng lớp cũ', () => {
    const sai: string[] = [];
    for (const st of ['inactive', 'finished'] as const) thu(() => {
      const sid = emCua('MB FT 101'), giua = lop('MB FT 102'), xa = lop('CP FT 110');
      vaoLuuTru(sid, st);
      const truoc = chup();
      quayLai(sid, 'MB FT 102');
      const r = htcn.chuyenNgayCoHoanTac(P.admin, sid, [giua, xa], () => lenh.raLenh(P.admin, { lopNguonId: giua, boiCanh: 'giua-khoa', tuanChung: TODAY,
        dongs: [lenh.dongTuBody({ studentId: sid, huong: 'chuyen_lop', toClassId: xa, lyDo: 'Thử 37a' })] }), (x: any) => x.daChuyen.includes(sid));
      xoaNho();
      assert(lopNay(sid) === xa, `tiền đề: đã sang lớp thứ ba ${JSON.stringify(r.failed)}`);
      htcn.hoanTacChuyenNgay(P.admin, sid, r.dao); xoaNho();
      assert(lopNay(sid) === giua, 'tiền đề: đã Hoàn tác lần chuyển tiếp');
      const e = loiCua(() => hoanTac(sid));
      if (e) { sai.push(`${st}: ${e.status} ${e.message}`); return; }
      if (cuoi(sid)?.after?.classId !== lop('MB FT 101')) sai.push(`${st}: nhật ký ghi lớp ${cuoi(sid)?.after?.classId}, phải ${lop('MB FT 101')}`);
      if (hv(sid).status !== st) sai.push(`${st}: ${hv(sid).status}`);
      const lech = khac(truoc, chup()).filter((d) => !d.startsWith('moc_he_thong'));
      if (lech.length) sai.push(`${st}: ${lech.slice(0, 4).join(' | ')}`);
    })();
    assert(!sai.length, sai.join('\n      '));
  });

  check('37a-12 · web: chọn lớp khác cũng mời Hoàn tác, bỏ câu "Không có Hoàn tác tự động"', () => {
    const goc = [process.cwd(), path.resolve(process.cwd(), '..')].find((d) => fs.existsSync(path.join(d, 'web/src')))!;
    const s = fs.readFileSync(path.join(goc, 'web/src/modules/students/QuayLaiHoc.tsx'), 'utf8');
    assert(!s.includes('khongHoanTac') && !s.includes('Không có Hoàn tác tự động'), 'còn nhánh không Hoàn tác');
  });
}
