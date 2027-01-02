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
  const cs: any = await import('../cases/cases.ts'), mc: any = await import('../worklist/moTaChinh.ts');
  const intake: any = await import('../classes/intake.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { migratePrBinhLuan, migratePrN197, migratePrDot93 }: any = await import('../migrate/prBinhLuan.ts');
  const { migratePrDich } = await import('../migrate/prDich.ts');
  const { soDong }: any = await import('../../../web/src/modules/congViec/soDong.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const { xoaNho, soCauSql } = await import('../platform/nguCanhRequest.ts') as any;
  const { TRAN_DICH } = await import('./tocDoDuong.ts');
  console.log('\nĐợt 93 · Dịch Mô tả, Kết quả, Bình luận; sửa bình luận giữ bản cũ (N632, N635)');

  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const het = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const cuon = async (fn: () => unknown) => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); await fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const cuonDong = (fn: () => void) => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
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

    await checkAsync('D93-11 · Lịch sử vi phạm (kết quả báo PH, kết quả họp), mốc Case và nội dung PA từng kỳ: dịch đúng chữ đang hiện, che tên, người ngoài 403', () => cuon(async () => {
      const x = dung();
      chay("INSERT INTO viec_bao_ph_lan (viec_id, ket_qua, ngay, ghi_chu, ghi_boi, ghi_luc) VALUES (?, 'da_bao', ?, 'Mẹ của Zuyên đã nghe', ?, '2026-01-01T00:00:00Z')", x.bp, TODAY, x.tvv.userId);
      chay("INSERT INTO meeting_phan (xu_ly_id, phan, trang_thai, ket_qua, tao_luc) VALUES (?, 'ket_qua', 'xong', 'Gia đình của Zuyên đồng ý', '2026-01-01T00:00:00Z')", x.mid); xoaNho();
      for (const [b, chu] of [[{ bang: 'viec_bao_ph_lan', cot: 'ghi_chu', id: x.bp }, 'Mẹ của Zuyên đã nghe'], [{ bang: 'discipline_measures', cot: 'hop', id: x.mid }, 'Gia đình của Zuyên đồng ý']] as [any, string][]) {
        const r = await dich(gvcn, b);
        assert(r.ma === 200 && r.bam === bam(chu) && r.gui && !coTen(r.gui), `${b.bang}: ${JSON.stringify(r)}`);
        assert((await dich(x.ngoai, b)).ma === 403, `${b.bang}: người ngoài`);
      }
      const m = mot('SELECT id FROM case_milestones ORDER BY id LIMIT 1').id;
      chay("UPDATE case_milestones SET note = 'Mở lại vì điểm đọc còn thấp' WHERE id = ?", m); xoaNho();
      const r = await dich(P.admin, { bang: 'case_milestones', cot: 'note', id: m });
      assert(r.ma === 200 && r.bam === bam('Mở lại vì điểm đọc còn thấp') && (await dich(x.ngoai, { bang: 'case_milestones', cot: 'note', id: m })).ma === 403, `mốc: ${JSON.stringify(r)}`);
      const kt = mot('SELECT id FROM sos_cases ORDER BY id LIMIT 1').id;
      chay("UPDATE sos_cases SET outcome_note = 'Đạt kỳ vọng, khép lại' WHERE id = ?", kt); xoaNho();
      assert((await dich(P.admin, { bang: 'sos_cases', cot: 'outcome_note', id: kt })).bam === bam('Đạt kỳ vọng, khép lại'), 'câu kết của Case');
      const f = mot("SELECT f.id, f.case_id, f.intervention_id AS iv FROM case_followups f JOIN case_interventions i ON i.id = f.intervention_id WHERE f.next_step IS NOT NULL AND i.kind != 'other_proposal' ORDER BY f.id LIMIT 1");
      chay("UPDATE case_interventions SET description = 'Luyện đọc nhanh mỗi tối' WHERE id = ?", f.iv); xoaNho();
      const hien = cs.caseDetail(P.admin, f.case_id).followups.find((y: any) => y.id === f.id).noiDungKy; xoaNho();
      const k = await dich(P.admin, { bang: 'case_followups', cot: 'noi_dung_ky', id: f.id });
      assert(hien && k.ma === 200 && k.bam === bam(hien) && (await dich(x.ngoai, { bang: 'case_followups', cot: 'noi_dung_ky', id: f.id })).ma === 403, `nội dung kỳ: ${hien} ${JSON.stringify(k)}`);
    }));

    await checkAsync('D93-12 · dòng gập "Mô tả việc chính" của Chuyển lớp: chỉ phần chữ người gõ, người không mở được việc chính 403', () => cuon(async () => {
      const v = mot("SELECT t.id, t.tuyen_khoa AS k FROM tasks t JOIN lenh_chuyen_lop l ON l.id = t.tuyen_khoa WHERE t.tuyen_loai = 'chuyen_lop' ORDER BY t.id DESC LIMIT 1");
      assert(v, 'seed: cần việc chính Chuyển lớp');
      chay("UPDATE tasks SET note = COALESCE(note, '') || char(10) || 'Gọi PH trước thứ Sáu' WHERE id = ?", v.id); xoaNho();
      const ds = mc.moTaChinhChuyenLop(P.admin, [Number(v.k)]).flatMap((m: any) => m.viec ?? []); xoaNho();
      const y = ds.find((d: any) => d.id === v.id);
      const r = await dich(P.admin, { bang: 'mo_ta_chuyen_lop', cot: 'note', id: v.id });
      assert(y?.chu.endsWith('Gọi PH trước thứ Sáu') && r.ma === 200 && r.bam === bam(y.chu), `${JSON.stringify(ds)} ${JSON.stringify(r)}`);
      assert((await dich(tk('teacher', 'D93 Ngoài Lớp'), { bang: 'mo_ta_chuyen_lop', cot: 'note', id: v.id })).ma === 403, 'người ngoài');
    }));

    check('D93-8 · sửa bình luận giữ bản cũ: hai lần sửa ra hai bản đúng thứ tự, chữ giống hệt không thêm bản, Hoàn tác về đúng như cũ, hết bản cũ thì hết dấu "đã sửa"', () => cuonDong(() => {
      const x = dung();
      const c = bl.vietBinhLuan(x.tvv, 'bao_ph', x.bp, { noiDung: 'Bản một' }); xoaNho();
      const sua = (b: object) => { const r = bl.suaBinhLuan(x.tvv, c.id, b); xoaNho(); return r; };
      const dong = () => { const r = bl.dsBinhLuan(x.tvv, 'bao_ph', x.bp).find((d: any) => d.id === c.id); xoaNho(); return r; };
      const su = () => { const r = bl.banCuBinhLuan(x.tvv, c.id); xoaNho(); return r; };
      assert(dong().coBanCu === false && !su().ban.length, 'chưa sửa: không có bản cũ');
      const s1 = sua({ noiDung: 'Bản hai', suaLuc: null });
      assert(s1.coBanCu === true && s1.suaLuc && !('banCu' in s1) && !JSON.stringify(dong()).includes('Bản một'), 'danh sách chỉ trả cờ');
      const s2 = sua({ noiDung: 'Bản ba', suaLuc: s1.suaLuc });
      sua({ noiDung: 'Bản ba', suaLuc: s2.suaLuc });
      let h = su();
      assert(h.hien === 'Bản ba' && JSON.stringify(h.ban.map((b: any) => b.chu)) === '["Bản một","Bản hai"]' && h.ban[0].luc === s1.suaLuc && h.ban[1].luc === s2.suaLuc, JSON.stringify(h));
      assert(dong().suaLuc === s2.suaLuc, 'lưu chữ giống hệt không đổi lúc sửa');
      const h1 = sua({ hoanTac: true, suaLuc: s2.suaLuc });
      assert(h1.noiDung === 'Bản hai' && h1.suaLuc === s1.suaLuc && h1.coBanCu, `Hoàn tác lần hai: ${JSON.stringify(h1)}`);
      const h2 = sua({ hoanTac: true, suaLuc: s1.suaLuc });
      assert(h2.noiDung === 'Bản một' && h2.suaLuc === null && !h2.coBanCu, `Hoàn tác lần đầu: ${JSON.stringify(h2)}`);
      assert(maDong(() => bl.suaBinhLuan(x.tvv, c.id, { hoanTac: true, suaLuc: null })) === 409, 'không còn bản cũ');
      /* Lần sửa trước khi có bản này: dấu "đã sửa" cũ giữ nguyên sau Hoàn tác. */
      chay("UPDATE viec_binh_luan SET sua_luc = '2026-01-01T00:00:00.000Z' WHERE id = ?", c.id); xoaNho();
      const s3 = sua({ noiDung: 'Bản bốn', suaLuc: '2026-01-01T00:00:00.000Z' });
      const h3 = sua({ hoanTac: true, suaLuc: s3.suaLuc });
      assert(h3.suaLuc === '2026-01-01T00:00:00.000Z' && !h3.coBanCu && h3.noiDung === 'Bản một', `dấu cũ: ${JSON.stringify(h3)}`);
    }));

    check('D93-9 · hai nơi cùng sửa: 409, chữ trên máy chủ giữ nguyên · chỉ người viết sửa và Hoàn tác · lịch sử: người ngoài 403, đã xoá 404', () => cuonDong(() => {
      const x = dung();
      const c = bl.vietBinhLuan(x.tvv, 'bao_ph', x.bp, { noiDung: 'Bản một' }).id as number; xoaNho();
      const s1 = bl.suaBinhLuan(x.tvv, c, { noiDung: 'Máy A', suaLuc: null }); xoaNho();
      assert(maDong(() => bl.suaBinhLuan(x.tvv, c, { noiDung: 'Máy B', suaLuc: null })) === 409, 'máy B phải 409');
      assert(maDong(() => bl.suaBinhLuan(x.tvv, c, { hoanTac: true, suaLuc: null })) === 409, 'Hoàn tác cũ phải 409');
      assert(mot('SELECT noi_dung AS c FROM viec_binh_luan WHERE id = ?', c).c === 'Máy A', 'chữ máy A giữ nguyên');
      assert(maDong(() => bl.suaBinhLuan(gvcn, c, { hoanTac: true, suaLuc: s1.suaLuc })) === 403, 'người khác không Hoàn tác được');
      assert(maDong(() => bl.banCuBinhLuan(gvcn, c)) === 200 && maDong(() => bl.banCuBinhLuan(x.ngoai, c)) === 403, 'lịch sử: cùng cổng đọc bình luận');
      bl.xoaBinhLuan(x.tvv, c, true);
      assert(maDong(() => bl.banCuBinhLuan(x.tvv, c)) === 404, 'bình luận đã xoá không lộ bản cũ');
      assert(maDong(() => bl.banCuBinhLuan(x.tvv, 99_999_999)) === 404, 'không có bình luận');
    }));

    check('D93-13 · so hai bản theo dòng: dòng giữ, dòng bỏ, dòng thêm đúng thứ tự; ghép lại ra đúng hai bản', () => {
      const ky = (a: string, b: string) => soDong(a, b).map((x: any) => `${{ giu: '=', bo: '-', them: '+' }[x.k as 'giu']}${x.chu}`).join('|');
      assert(ky('A\n- x\n- y', 'A\n- x\n- z') === '=A|=- x|-- y|+- z', ky('A\n- x\n- y', 'A\n- x\n- z'));
      assert(ky('một', 'hai') === '-một|+hai' && ky('a', 'a\nb') === '=a|+b' && ky('a\nb', 'b') === '-a|=b', 'ca nhỏ');
      const [a, b] = ['1\n2\n3\n\n4', '0\n2\n\n4\n5'], ds = soDong(a, b) as any[];
      assert(ds.filter((x) => x.k !== 'them').map((x) => x.chu).join('\n') === a && ds.filter((x) => x.k !== 'bo').map((x) => x.chu).join('\n') === b, JSON.stringify(ds));
    });

    await checkAsync('D93-14 · tốc độ: số câu SQL một lần bấm Dịch và một lần xem các lần sửa dưới trần, không tăng theo số HV của lớp', () => cuon(async () => {
      const x = dung();
      ht.suaKhoiChu(x.tvv, 'bao_ph', x.bp, { khoi: 'ket_qua', noiDung: KQ, noiDungCu: null }); xoaNho();
      const v = mg.createMgmtTask(ql, { title: 'D93 việc', note: 'Mời PH của Zuyên', assigneeUserId: x.tvv.userId, due: addDays(TODAY, 3), studentIds: [x.a] }).id as number; xoaNho();
      const c = bl.vietBinhLuan(x.tvv, 'bao_ph', x.bp, { noiDung: 'Mẹ của Zuyên nhờ nhắn' }).id as number; xoaNho();
      const b = ty.xemTuyen(gvcn, { loai: 'vi_pham', khoa: String(x.mid) }).buoc.find((y: any) => y.noiDung && !y.khongQuyen);
      const do1 = async (p: any, y: object) => { chay('DELETE FROM ban_dich'); xoaNho(); const n = soCauSql(); const r = await svc.dich(p, { ...y, den: 'en' }); assert(r.banDich, 'dịch được'); return soCauSql() - n; };
      const ca = async () => ({ viec: await do1(x.tvv, { bang: 'giao_viec_ket_qua', cot: 'bao_ph', id: x.bp }), giaoTay: await do1(x.tvv, { bang: 'giao_viec_mo_ta', cot: 'van_hanh', id: v }),
        tuyen: b ? await do1(gvcn, { bang: 'tuyen_buoc', cot: 'noi_dung', tuyen: `vi_pham:${x.mid}`, buoc: b.khoa }) : 0, binhLuan: await do1(x.tvv, { bang: 'viec_binh_luan', cot: 'noi_dung', id: c }),
        lanSua: (() => { xoaNho(); const n = soCauSql(); bl.banCuBinhLuan(x.tvv, c); return soCauSql() - n; })() }) as Record<string, number>;
      const it = await ca();
      for (let i = 0; i < 6; i++) moiEm(`Vũ Thị Thêm${i}`, x.tvv);
      const nhieu = await ca();
      console.log(`      đo ${JSON.stringify(it)} · thêm 6 HV ${JSON.stringify(nhieu)}`);
      assert(b, 'tuyến vi phạm cần một bước có nội dung');
      for (const [k, n] of Object.entries(nhieu)) assert(n <= (TRAN_DICH as any)[k] && n <= it[k], `${k}: ${it[k]} → ${n}, trần ${(TRAN_DICH as any)[k]}`);
    }));

    await checkAsync('D93-15 · gộp Đợt 96: cổng Dịch theo quyền ĐỌC, không theo quyền sửa; việc đã xong vẫn dịch được, sửa Mô tả rồi thì dịch đúng chữ mới; việc tự giao không theo dõi thì 403', () => cuon(async () => {
      const x = dung();
      const theoDoi = (id: number, u: number) => { chay("INSERT OR IGNORE INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) VALUES ('van_hanh', ?, ?, 'tay', 1, ?)", id, u, TODAY); xoaNho(); };
      const moTa = (p: any, id: number) => dich(p, { bang: 'giao_viec_mo_ta', cot: 'van_hanh', id });
      const v = mg.createMgmtTask(ql, { title: 'D93 xong', note: 'Mời PH của Zuyên', assigneeUserId: x.tvv.userId, due: addDays(TODAY, 3), studentIds: [x.a] }).id as number; xoaNho();
      const xem = tk('teacher', 'D93 Chỉ Xem'); theoDoi(v, xem.userId);
      mg.updateMgmtTask(x.tvv, v, { progress: 'done' }); xoaNho();
      assert(mg.mgmtTaskDetail(xem, v).viewer.canSuaTen === false, 'người theo dõi chỉ xem');
      const r1 = await moTa(xem, v);
      assert(r1.ma === 200 && r1.bam === bam('Mời PH của Zuyên') && !coTen(r1.gui), `chỉ xem, việc đã xong: ${JSON.stringify(r1)}`);
      mg.editMgmtTask(ql, v, { note: 'Đổi giờ hẹn PH của Quoắng' }); xoaNho();
      const r2 = await moTa(xem, v);
      assert(r2.ma === 200 && r2.bam === bam('Đổi giờ hẹn PH của Quoắng') && !coTen(r2.gui), `sửa sau khi xong: ${JSON.stringify(r2)}`);
      assert((await moTa(x.ngoai, v)).ma === 403, 'người ngoài');
      const tu = mg.createMgmtTask(x.tvv, { title: 'D93 tự giao', note: 'Nhắc mình gọi PH', assigneeUserId: x.tvv.userId, due: addDays(TODAY, 3) }).id as number; xoaNho();
      assert((await moTa(ql, tu)).ma === 403, 'Head chưa theo dõi việc tự giao');
      theoDoi(tu, ql.userId);
      assert((await moTa(ql, tu)).ma === 200, 'Head đang theo dõi');
    }));

    await checkAsync('D93-16 · Ý thức (N63 ⑤): CVXL xem được HV mà không xem Ý thức nên không dịch được vi phạm, kết quả báo PH, kết quả họp; GV dạy lớp, GVCN, TVV, Head, CX như cũ', () => cuon(async () => {
      const x = dung(), vid = mot('SELECT id FROM violations WHERE student_id = ? ORDER BY id DESC LIMIT 1', x.a).id as number;
      const TEN = 'Nói chuyện riêng trong giờ học của Zuyên', MO_TA = 'Zuyên nhắc hai lần vẫn nói';
      chay('UPDATE violations SET ten = ?, description = ? WHERE id = ?', TEN, MO_TA, vid);
      chay("INSERT INTO viec_bao_ph_lan (viec_id, ket_qua, ngay, ghi_chu, ghi_boi, ghi_luc) VALUES (?, 'da_bao', ?, 'Mẹ của Zuyên đã nghe', ?, '2026-01-01T00:00:00Z')", x.bp, TODAY, x.tvv.userId);
      chay("INSERT INTO meeting_phan (xu_ly_id, phan, trang_thai, ket_qua, tao_luc) VALUES (?, 'ket_qua', 'xong', 'Gia đình của Zuyên đồng ý', '2026-01-01T00:00:00Z')", x.mid); xoaNho();
      const cvxl = tk('scheduler', 'D93 Vai Lịch'), cx = tk('cx', 'D93 Chăm Sóc');
      const { can, PERMISSIONS }: any = { ...(await import('../permissions.ts')), ...(await import('../../../shared/domain/index.ts')) };
      assert(can(cvxl, PERMISSIONS.STUDENT_VIEW, { studentId: x.a }), 'CVXL phải xem được HV thì phép này mới có nghĩa');
      for (const [b, chu] of [[{ bang: 'violations', cot: 'ten', id: vid }, TEN], [{ bang: 'violations', cot: 'mo_ta', id: vid }, MO_TA],
        [{ bang: 'viec_bao_ph_lan', cot: 'ghi_chu', id: x.bp }, 'Mẹ của Zuyên đã nghe'], [{ bang: 'discipline_measures', cot: 'hop', id: x.mid }, 'Gia đình của Zuyên đồng ý']] as [any, string][]) {
        const nhan = `${b.bang}.${b.cot}`, r = await dich(cvxl, b);
        assert(r.ma === 403 && !r.gui, `${nhan}: CVXL phải 403, không gửi gì: ${JSON.stringify(r)}`);
        for (const [ai, u] of Object.entries({ gvbm: P.w1Teacher, gvcn, tvv: x.tvv, head: ql, cx, qt: P.admin })) {
          const y = await dich(u, b);
          assert(y.ma === 200 && y.bam === bam(chu), `${nhan}: ${ai} ${JSON.stringify(y)}`);
        }
        assert((await dich(x.ngoai, b)).ma === 403, `${nhan}: người ngoài`);
      }
      /* N63 ⑤: CVXL vẫn xem bảng Phối hợp SOS, chỉ ghi chú gửi Meeting là ẩn → Dịch trả đúng chữ bảng đang cho xem, không hơn. */
      const ph = (kind: string) => mot("SELECT x.id FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id WHERE x.student_id IN (SELECT e.student_id FROM enrollments e WHERE e.class_id = ? AND e.status = 'active') AND x.kind = ? AND a.status != 'cancelled' ORDER BY x.id LIMIT 1", lop, kind)?.id as number | undefined;
      const hop = ph('cx_meeting_family') ?? ph('gvcn_meeting')!;
      chay("UPDATE sos_coordination_actions SET kind = 'cx_meeting_family', note = 'Gia đình muốn đổi lộ trình' WHERE id = ?", hop); xoaNho();
      assert((await dich(gvcn, { bang: 'sos_coordination_actions', cot: 'note', id: hop })).ma === 200, 'ghi chú Meeting: GVCN');
      const p = await dich(cvxl, { bang: 'sos_coordination_actions', cot: 'note', id: hop });
      assert(p.ma !== 200 && !p.gui, `ghi chú Meeting: CVXL ${JSON.stringify(p)}`);
    }));

    check('D93-10 · migrate: bảng cũ thêm cột, chữ và số bình luận giữ nguyên, bỏ bản dịch còn tên HV một lần, chạy lần hai không đổi gì', () => {
      const d = new (Object.getPrototypeOf(conn).constructor)(':memory:');
      d.exec(`CREATE TABLE users (id INTEGER PRIMARY KEY)`);
      const a: string[] = [];
      migratePrBinhLuan(d, a); migratePrN197(d, a); migratePrDich(d, a);
      d.exec(`INSERT INTO users VALUES (1); INSERT INTO viec_binh_luan (loai, ref_id, nguoi_id, noi_dung, tao_luc) VALUES ('case', 1, 1, 'Giữ nguyên', 'x'); INSERT INTO ban_dich (khoa, den, ban_dich, tao_luc) VALUES ('k', 'en', 'Old', 'x')`);
      const b: string[] = []; migratePrDot93(d, b);
      const dem = (x: string) => d.prepare(`SELECT COUNT(*) AS n FROM ${x}`).get().n;
      assert(b.length === 1 && dem('ban_dich') === 0 && d.prepare('SELECT noi_dung AS c, ban_cu AS b FROM viec_binh_luan').get().c === 'Giữ nguyên', JSON.stringify(b));
      d.exec(`INSERT INTO ban_dich (khoa, den, ban_dich, tao_luc) VALUES ('m', 'en', 'New', 'x')`);
      const c: string[] = []; migratePrDot93(d, c);
      assert(!c.length && dem('ban_dich') === 1 && dem('viec_binh_luan') === 1, 'lần hai không làm gì');
      const cot = (q: any) => q.prepare('PRAGMA table_info(viec_binh_luan)').all().map((r: any) => r.name).join();
      assert(cot(d) === cot(conn), `khớp schema.sql: ${cot(d)} | ${cot(conn)}`);
      d.close();
    });
  } finally {
    svc.datFetchDich(null);
    for (const k of ENV) { if (envCu[k] === undefined) delete process.env[k]; else process.env[k] = envCu[k]; }
  }
}
