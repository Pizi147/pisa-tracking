import { emailThu } from '../seed/emailThu.ts';

/**
 * Đợt 93 (N632, N635): Dịch được Mô tả, Kết quả, Bình luận của mọi việc (máy chủ tự đọc chữ qua đúng cổng đọc, tên HV che trước khi gửi) ·
 * sửa bình luận giữ bản cũ. Mọi ca chạy trong giao dịch cuộn lại; `fetch` giả ghi lại đúng chữ gửi đi, không gọi mạng.
 */
export async function runPrDot93Tests(t: any) {
  const { check, checkAsync, assert, conn, TODAY, P, classId, addDays } = t;
  const mg: any = await import('../worklist/mgmttasks.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const ht: any = await import('../worklist/hoanThanh.ts');
  const bl: any = await import('../worklist/binhLuan.ts');
  const ty: any = await import('../yThuc/tuyen.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const svc: any = await import('../dich/dich.ts');
  const intake: any = await import('../classes/intake.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nĐợt 93 · Dịch Mô tả, Kết quả, Bình luận; sửa bình luận giữ bản cũ (N632, N635)');

  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const het = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const cuon = async (fn: () => unknown) => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); await fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const maDong = (fn: () => unknown): number => { try { xoaNho(); fn(); return 200; } catch (e: any) { return e?.status ?? 500; } finally { xoaNho(); } };
  const ENV = ['OPENAI_API_KEY', 'DICH_TAT', 'DICH_GIA', 'DICH_TRAN_NGAY', 'DICH_TRAN_NGUOI', 'DICH_MODEL'], envCu = Object.fromEntries(ENV.map((k) => [k, process.env[k]]));
  for (const k of ENV) delete process.env[k];
  Object.assign(process.env, { OPENAI_API_KEY: 'sk-test-khong-that', DICH_TRAN_NGAY: '9999', DICH_TRAN_NGUOI: '9999' });
  /** Chữ nằm trong <ghi_chu> của từng lời gọi (đã che). */
  let gui: string[] = [];
  svc.datFetchDich(async (_u: string, o: any) => {
    const che = /<ghi_chu>([\s\S]*)<\/ghi_chu>/.exec(JSON.parse(o.body).messages[1].content)![1];
    gui.push(che);
    const vi = / into Vietnamese/.test(JSON.parse(o.body).messages[0].content);
    return { ok: true, json: async () => ({ choices: [{ message: { content: `${vi ? 'Bản dịch tiếng Việt' : 'English version'}: ${(che.match(/\[\[P\d+\]\]/g) ?? []).join(' ')}` }, finish_reason: 'stop' }] }) } as any;
  });
  /** Một lần bấm Dịch → mã + chữ đã gửi. */
  const dich = async (p: any, b: object, den = 'en'): Promise<{ ma: number; gui: string; ban: string; bam: string }> => {
    gui = []; xoaNho();
    try { const r = await svc.dich(p, { ...b, den }); return { ma: 200, gui: gui.join('|'), ban: r.banDich, bam: r.gocBam }; }
    catch (e: any) { if (!e?.status) throw e; return { ma: e.status, gui: gui.join('|'), ban: '', bam: '' }; } finally { xoaNho(); }
  };
  const { createHash } = await import('node:crypto');
  const bam = (s: string) => createHash('sha256').update(s.trim()).digest('hex').slice(0, 16);

  let so = 0;
  const tk = (role: string, ten: string) => loadPrincipal(accounts.createAccount(P.admin, { email: `dot93.${++so}${accounts.EMAIL_SUFFIX}`, password: `matkhau-dot93-${so}`, fullName: ten, roles: [{ role, branches: ['MB'] }] }).userId as number);
  const lop = classId('MB FT 101'), gvcn = P.coreTeacher, ql = P.mbManager;
  const moiEm = (ten: string, tvv?: any): number => {
    intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `dot93-${ten}` } as any);
    const id = mot('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    boLichTuTao(conn, mot("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", id).id);
    if (tvv) chay('UPDATE students SET consultant_user_id = ? WHERE id = ?', tvv.userId, id);
    chay('UPDATE students SET parent_name = ? WHERE id = ?', `Trần Thị Phhuỵnh${++so}`, id);
    return id;
  };
  /** Hai HV cùng lớp, TVV của HV đầu, GV ngoài lớp; một lần xử lý vi phạm → việc Trao đổi với PH. */
  const dung = () => {
    const tvv = tk('consultant', 'D93 Tư Vấn'), ngoai = tk('teacher', 'D93 Ngoài Lớp');
    const a = moiEm('Phạm Thị Zuyên', tvv), b = moiEm('Lê Văn Quoắng', tvv);
    const vid = viol.recordViolation(P.w1Teacher, { studentId: a, category: 'conduct', ten: 'Nói chuyện riêng trong giờ', occurredOn: addDays(TODAY, -2) }).violation.id;
    const m = xu.xacNhanXuLy(gvcn, a, { violationIds: [vid], performedOn: TODAY, performerName: null, note: 'Nhắc Zuyên và Quoắng sau giờ học' }); xoaNho();
    return { tvv, ngoai, a, b, mid: m.id as number, bp: mot('SELECT id FROM viec_bao_ph WHERE measure_id = ?', m.id).id as number };
  };
  const coTen = (s: string) => /Zuyên|Quoắng|Phhuỵnh/.test(s);
  const KQ = 'Đã gọi cho mẹ của Zuyên, Quoắng cũng có mặt';

  try {
    await checkAsync('D93-1 · Kết quả và Mô tả của việc hệ thống sinh: dịch hai chiều, đúng chữ đang hiện, tên mọi HV của lớp đã che; người ngoài 403', () => cuon(async () => {
      const x = dung();
      ht.suaKhoiChu(x.tvv, 'bao_ph', x.bp, { khoi: 'ket_qua', noiDung: KQ, noiDungCu: null }); xoaNho();
      gv.suaMoTa(ql, 'bao_ph', x.bp, { moTa: 'Nhờ TVV gọi lại cho PH của Zuyên', moTaCu: null }); xoaNho();
      for (const [bang, chu] of [['giao_viec_ket_qua', KQ], ['giao_viec_mo_ta', 'Nhờ TVV gọi lại cho PH của Zuyên'], ['giao_viec_mo_ta_chinh', 'Nhắc Zuyên và Quoắng sau giờ học']]) for (const den of ['en', 'vi']) {
        const r = await dich(x.tvv, { bang, cot: 'bao_ph', id: x.bp }, den);
        assert(r.ma === 200 && r.bam === bam(chu) && r.gui && !coTen(r.gui), `${bang} ${den}: ${JSON.stringify(r)}`);
        assert(/Zuyên/.test(r.ban), `${bang}: bản dịch phải trả lại tên: ${r.ban}`);
      }
      for (const bang of ['giao_viec_ket_qua', 'giao_viec_mo_ta', 'giao_viec_mo_ta_chinh']) assert((await dich(x.ngoai, { bang, cot: 'bao_ph', id: x.bp })).ma === 403, `${bang}: người ngoài phải 403`);
      /* Chữ vừa đổi: băm theo chữ mới, web không gắn bản dịch của chữ cũ. */
      ht.suaKhoiChu(x.tvv, 'bao_ph', x.bp, { khoi: 'ket_qua', noiDung: `${KQ}, hẹn mai`, noiDungCu: KQ }); xoaNho();
      const moi = await dich(x.tvv, { bang: 'giao_viec_ket_qua', cot: 'bao_ph', id: x.bp });
      assert(moi.bam === bam(`${KQ}, hẹn mai`) && moi.bam !== bam(KQ), 'băm theo chữ mới');
    }));

    await checkAsync('D93-2 · Kết quả cũ của Trao đổi với PH (ghi chú của lần báo) dịch được như đang hiện', () => cuon(async () => {
      const x = dung();
      chay("INSERT INTO viec_bao_ph_lan (viec_id, ket_qua, ngay, ghi_chu, ghi_boi, ghi_luc) VALUES (?, 'da_bao', ?, 'PH của Zuyên đồng ý', ?, '2026-01-01T00:00:00Z')", x.bp, TODAY, x.tvv.userId);
      chay("UPDATE viec_bao_ph SET trang_thai = 'xong' WHERE id = ?", x.bp); xoaNho();
      const hien = gv.xemGiaoViec(x.tvv, 'bao_ph', x.bp).ketQua?.noiDung;
      const r = await dich(x.tvv, { bang: 'giao_viec_ket_qua', cot: 'bao_ph', id: x.bp });
      assert(hien === 'PH của Zuyên đồng ý' && r.ma === 200 && r.bam === bam(hien) && !coTen(r.gui), `${hien} ${JSON.stringify(r)}`);
    }));

    await checkAsync('D93-3 · việc giao tay: Mô tả, Kết quả, Mô tả việc chính ở việc con; HV chỉ gắn ở việc chính vẫn che; việc không HV, không lớp che theo lớp người hỏi xem được', () => cuon(async () => {
      const x = dung();
      const v = mg.createMgmtTask(ql, { title: 'D93 việc', note: 'Mời PH của Zuyên và Quoắng đến họp', assigneeUserId: x.tvv.userId, due: addDays(TODAY, 3), studentIds: [x.a],
        viecCon: [{ title: 'D93 con', note: 'Gọi trước cho Quoắng', assigneeUserId: x.tvv.userId, due: addDays(TODAY, 2) }] }).id as number; xoaNho();
      const con = mot('SELECT id FROM tasks WHERE parent_task_id = ?', v).id as number;
      ht.suaKetQuaRieng(x.tvv, 'van_hanh', v, { khoi: 'ket_qua', noiDung: KQ, noiDungCu: null }); xoaNho();
      for (const [bang, id, chu] of [['giao_viec_mo_ta', v, 'Mời PH của Zuyên và Quoắng đến họp'], ['giao_viec_ket_qua', v, KQ], ['giao_viec_mo_ta', con, 'Gọi trước cho Quoắng'], ['giao_viec_mo_ta_chinh', con, 'Mời PH của Zuyên và Quoắng đến họp']] as [string, number, string][]) {
        const r = await dich(x.tvv, { bang, cot: 'van_hanh', id });
        assert(r.ma === 200 && r.bam === bam(chu) && !coTen(r.gui) && /\[\[P|^$/.test(r.gui), `${bang} ${id === con ? 'con' : 'chính'}: ${JSON.stringify(r)}`);
        assert((await dich(x.ngoai, { bang, cot: 'van_hanh', id })).ma === 403, `${bang}: người ngoài phải 403`);
      }
      const tron = mg.createMgmtTask(ql, { title: 'D93 trơn', note: 'Nhắc Quoắng nộp bài', assigneeUserId: x.tvv.userId, due: addDays(TODAY, 3) }).id as number; xoaNho();
      const r = await dich(ql, { bang: 'giao_viec_mo_ta', cot: 'van_hanh', id: tron });
      assert(r.ma === 200 && !coTen(r.gui), `không HV, không lớp: ${JSON.stringify(r)}`);
    }));

    await checkAsync('D93-4 · việc chính SOS và dòng nhắc: Mô tả, Kết quả dịch được; người không xem được tuyến bị chặn', () => cuon(async () => {
      const k = het('SELECT DISTINCT attempt_id AS id FROM sos_coordination_actions WHERE attempt_id IS NOT NULL ORDER BY 1').map((r) => r.id as number).find((id) => { xoaNho(); try { return !!ty.xemTuyen(P.admin, { loai: 'phoi_hop', khoa: String(id) }).cha; } catch { return false; } })!;
      assert(k, 'seed: cần lượt SOS có việc chính');
      const ngoai = tk('teacher', 'D93 Ngoài Lớp');
      chay("INSERT OR REPLACE INTO viec_mo_ta (loai, ref_id, noi_dung, sua_boi, sua_luc) VALUES ('sos', ?, 'Kèm thêm phần viết cho HV', ?, '2026-01-01T00:00:00Z')", k, P.admin.userId);
      chay("INSERT OR REPLACE INTO viec_ket_qua (loai, ref_id, noi_dung, sua_boi, sua_luc) VALUES ('sos', ?, 'HV đã khá hơn nhiều', ?, '2026-01-01T00:00:00Z')", k, P.admin.userId); xoaNho();
      const cha = ty.xemTuyen(P.admin, { loai: 'phoi_hop', khoa: String(k) }).cha;
      for (const [bang, chu] of [['giao_viec_mo_ta', cha.moTa], ['giao_viec_ket_qua', cha.ketQua?.noiDung ?? cha.ketQua]]) {
        const r = await dich(P.admin, { bang, cot: 'sos', id: k });
        assert(chu && r.ma === 200 && r.bam === bam(chu), `${bang}: ${chu} ${JSON.stringify(r)}`);
        assert([403, 404].includes((await dich(ngoai, { bang, cot: 'sos', id: k })).ma), `${bang}: người ngoài`);
      }
      const nk = Number(chay("INSERT INTO viec_khoa (loai, khoa, tao_luc, lop_id) VALUES ('khai_bac', ?, '2026-01-01T00:00:00Z', ?) ON CONFLICT(loai, khoa) DO UPDATE SET lop_id = excluded.lop_id", `khai_bac:${lop}`, lop).lastInsertRowid)
        && mot("SELECT id FROM viec_khoa WHERE loai = 'khai_bac' AND khoa = ?", `khai_bac:${lop}`).id as number;
      const em = moiEm('Lê Văn Quoắng');
      chay("INSERT OR REPLACE INTO viec_mo_ta (loai, ref_id, noi_dung, sua_boi, sua_luc) VALUES ('k:khai_bac', ?, 'Xem kỹ hồ sơ của Quoắng', ?, '2026-01-01T00:00:00Z')", nk, ql.userId); xoaNho();
      const r = await dich(ql, { bang: 'giao_viec_mo_ta', cot: 'khoa', id: nk });
      assert(em && r.ma === 200 && r.bam === bam('Xem kỹ hồ sơ của Quoắng') && !coTen(r.gui), `dòng nhắc: ${JSON.stringify(r)}`);
      assert((await dich(ngoai, { bang: 'giao_viec_mo_ta', cot: 'khoa', id: nk })).ma === 403, 'dòng nhắc: người ngoài phải 403');
    }));

    await checkAsync('D93-5 · người chỉ xem qua Tuyến: kèm khoá tuyến thì dịch được chữ mình thấy, không kèm 403; bước không cho đọc nội dung 403; Nội dung của bước dịch được', () => cuon(async () => {
      const keys = (het(`SELECT 'vi_pham' AS l, id AS k FROM discipline_measures WHERE status != 'nhap' UNION ALL SELECT DISTINCT 'phoi_hop', attempt_id FROM sos_coordination_actions WHERE attempt_id IS NOT NULL
        UNION ALL SELECT DISTINCT 'vi_pham', 'em' || student_id FROM violations
        UNION ALL SELECT 'tinh_hinh', id FROM tinh_hinh_hoc_tap UNION ALL SELECT 'chuyen_lop', id FROM lenh_chuyen_lop UNION ALL SELECT 'doi_gv', id FROM viec_nhan_tin WHERE loai = 'doi_gv'`)).map((r) => ({ loai: r.l, khoa: String(r.k) }));
      const ids = het("SELECT DISTINCT ur.user_id AS id FROM user_roles ur JOIN users u ON u.id = ur.user_id WHERE ur.status = 'active' AND u.status = 'active' ORDER BY 1").map((r) => r.id as number);
      let doc: any, kin: any, buoc: any;
      for (const id of ids) {
        if (doc && kin && buoc) break;
        xoaNho();
        const p = loadPrincipal(id);
        for (const tn of ty.dungTuyenLo(p, keys)) for (const b of tn.buoc) {
          const k = { loai: tn.loai, khoa: tn.khoa };
          if (!buoc && b.noiDung) buoc = { p, k, b };
          if (!b.viec?.xem || b.viec.loai === 'mgmt' || (doc && kin)) continue;
          xoaNho();
          const g = ty.xemViecQuaTuyen(p, k, b.viec.loai, b.viec.id);
          if (maDong(() => gv.xemGiaoViec(p, b.viec.loai, b.viec.id)) !== 403) continue;
          if (g.khongDoc) kin ??= { p, k, v: b.viec }; else if (!['meeting', 'tinh_hinh'].includes(b.viec.loai)) doc ??= { p, k, v: b.viec };
        }
      }
      assert(doc && kin && buoc, `seed: cần người chỉ xem qua tuyến (đọc ${!!doc}, kín ${!!kin}, bước ${!!buoc})`);
      for (const x of [doc, kin].filter(Boolean)) {
        for (const b of ['viec_mo_ta', 'viec_ket_qua']) chay(`INSERT OR REPLACE INTO ${b} (loai, ref_id, noi_dung, sua_boi, sua_luc) VALUES (?, ?, 'PH hẹn gọi lại tối mai', ?, '2026-01-01T00:00:00Z')`, x.v.loai, x.v.id, P.admin.userId);
        const tuyen = `${x.k.loai}:${x.k.khoa}`;
        for (const bang of ['giao_viec_mo_ta', 'giao_viec_ket_qua']) {
          assert((await dich(x.p, { bang, cot: x.v.loai, id: x.v.id })).ma === 403, `${bang}: không kèm tuyến phải 403`);
          const r = await dich(x.p, { bang, cot: x.v.loai, id: x.v.id, tuyen });
          assert(r.ma === (x === kin ? 403 : 200), `${bang} ${x === kin ? 'kín' : 'đọc'}: ${JSON.stringify(r)}`);
        }
        assert([400, 404].includes((await dich(x.p, { bang: 'giao_viec_mo_ta', cot: x.v.loai, id: x.v.id + 100000, tuyen })).ma), 'việc ngoài tuyến');
      }
      const r = await dich(buoc.p, { bang: 'tuyen_buoc', cot: 'noi_dung', tuyen: `${buoc.k.loai}:${buoc.k.khoa}`, buoc: buoc.b.khoa });
      xoaNho();
      const thay = ty.xemTuyen(buoc.p, buoc.k).buoc.find((b: any) => b.khoa === buoc.b.khoa).noiDung;
      assert(r.ma === 200 && r.bam === bam(thay), `bước: ${thay} ${JSON.stringify(r)}`);
      assert((await dich(tk('teacher', 'D93 Ngoài Lớp'), { bang: 'tuyen_buoc', cot: 'noi_dung', tuyen: `${buoc.k.loai}:${buoc.k.khoa}`, buoc: buoc.b.khoa })).ma === 404, 'bước: người ngoài tuyến');
      assert((await dich(buoc.p, { bang: 'tuyen_buoc', cot: 'noi_dung' })).ma === 400, 'bước: thiếu khoá tuyến');
    }));

    await checkAsync('D93-6 · bình luận và trả lời: che mọi HV của lớp, kể cả HV thứ hai; việc giao tay không gắn HV cũng che; người ngoài 403, đã xoá 404', () => cuon(async () => {
      const x = dung();
      const c = bl.vietBinhLuan(x.tvv, 'bao_ph', x.bp, { noiDung: 'Mẹ của Zuyên nhờ nhắn cả Quoắng' }).id as number; xoaNho();
      const tl = bl.vietBinhLuan(gvcn, 'bao_ph', x.bp, { noiDung: 'Quoắng đã biết rồi', traLoiId: c }).id as number; xoaNho();
      for (const [id, ten] of [[c, 'bình luận'], [tl, 'trả lời']] as [number, string][]) {
        const r = await dich(x.tvv, { bang: 'viec_binh_luan', cot: 'noi_dung', id });
        assert(r.ma === 200 && r.gui && !coTen(r.gui), `${ten}: ${JSON.stringify(r)}`);
        assert((await dich(x.ngoai, { bang: 'viec_binh_luan', cot: 'noi_dung', id })).ma === 403, `${ten}: người ngoài`);
      }
      const v = mg.createMgmtTask(ql, { title: 'D93 trơn', assigneeUserId: x.tvv.userId, due: addDays(TODAY, 3) }).id as number; xoaNho();
      const d = bl.vietBinhLuan(x.tvv, 'van_hanh', v, { noiDung: 'Hỏi Quoắng trước nhé' }).id as number; xoaNho();
      const r = await dich(x.tvv, { bang: 'viec_binh_luan', cot: 'noi_dung', id: d });
      assert(r.ma === 200 && !coTen(r.gui), `việc giao tay: ${JSON.stringify(r)}`);
      bl.xoaBinhLuan(x.tvv, c, true); xoaNho();
      assert((await dich(x.tvv, { bang: 'viec_binh_luan', cot: 'noi_dung', id: c })).ma === 404, 'bình luận đã xoá');
    }));

    await checkAsync('D93-7 · ghi chú lần xử lý và dòng Phối hợp: đúng chữ màn đang hiện, người ngoài 403', () => cuon(async () => {
      const x = dung();
      const r = await dich(gvcn, { bang: 'discipline_measures', cot: 'note', id: x.mid });
      assert(r.ma === 200 && r.bam === bam(xu.xemXuLy(gvcn, x.mid).note) && !coTen(r.gui), `lần xử lý: ${JSON.stringify(r)}`); xoaNho();
      assert((await dich(x.ngoai, { bang: 'discipline_measures', cot: 'note', id: x.mid })).ma === 403, 'lần xử lý: người ngoài');
      const ph = mot("SELECT x.id FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id WHERE x.kind NOT IN ('meeting_cx', 'bao_ph_tvv') AND a.status != 'cancelled' ORDER BY x.id LIMIT 1").id as number;
      chay("UPDATE sos_coordination_actions SET status = 'done', performed_on = ?, note = 'Đã nói chuyện với HV' WHERE id = ?", TODAY, ph); xoaNho();
      const p = await dich(P.admin, { bang: 'sos_coordination_actions', cot: 'note', id: ph });
      assert(p.ma === 200 && p.bam === bam('Đã nói chuyện với HV'), `Phối hợp: ${JSON.stringify(p)}`);
      assert((await dich(x.ngoai, { bang: 'sos_coordination_actions', cot: 'note', id: ph })).ma === 403, 'Phối hợp: người ngoài');
    }));
  } finally {
    svc.datFetchDich(null);
    for (const k of ENV) { if (envCu[k] === undefined) delete process.env[k]; else process.env[k] = envCu[k]; }
  }
  void check;
}
