/** Đợt 45: các nghi vấn cũ dựng lại — sai so với luật đã có thì phép kiểm đỏ trước, sửa rồi xanh. Mỗi ca ghi trong giao dịch rồi cuộn lại. */
import { readFileSync } from 'node:fs';

export async function runPrDot45Tests(t: any) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  const thv: any = await import('../students/trangThaiHv.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { tuanChonDuoc } = await import('../../../shared/domain/index.ts');
  console.log('\nĐợt 45 · Các nghi vấn cũ');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const thu = <T>(fn: () => T) => (): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const loiCua = (fn: () => unknown): any => { conn.exec('SAVEPOINT l45'); try { fn(); return null; } catch (e) { conn.exec('ROLLBACK TO l45'); return e; } finally { conn.exec('RELEASE l45'); xoaNho(); } };
  const bang = all(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`).map((r) => r.name as string).filter((b) => b !== 'audit_logs' && b !== 'ghi_dao');
  const chup = () => new Map(bang.map((b) => [b, all(`SELECT rowid AS __r, * FROM "${b}" ORDER BY rowid`).map((d) => JSON.stringify(b === 'notifications' ? { ...d, read_at: 0, danh_dau: 0 } : d))]));
  const khac = (a: Map<string, string[]>, b: Map<string, string[]>) => bang.flatMap((x) => {
    const cu = new Set(a.get(x)), nay = new Set(b.get(x));
    return [...a.get(x)!.filter((d) => !nay.has(d)).map((d) => `${x} − ${d.slice(0, 260)}`), ...b.get(x)!.filter((d) => !cu.has(d)).map((d) => `${x} + ${d.slice(0, 260)}`)];
  });
  const nhuCu = (truoc: Map<string, string[]>, ten: string) => { const d = khac(truoc, chup()); assert(!d.length, `${ten}: còn khác sau Hoàn tác (${d.length}):\n      ${d.slice(0, 8).join('\n      ')}`); };
  const lop = (code: string) => one('SELECT id FROM classes WHERE code = ?', code).id as number;
  const emCua = (code: string) => one(`SELECT s.id FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = ? AND e.status = 'active' AND s.status = 'active' AND s.archived_at IS NULL
      AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop l WHERE l.student_id = s.id AND l.trang_thai = 'cho')
    ORDER BY (SELECT COUNT(*) FROM sos_cases c WHERE c.student_id = s.id AND c.status != 'done') DESC, s.id LIMIT 1`, lop(code)).id as number;

  /* Ý 2: tin Khẩn (`khanDong.ts`) sinh thật cho từng loại dòng Công việc gắn Case, rồi xoá Case. */
  const mw: any = await import('../worklist/mywork.ts'), kd: any = await import('../worklist/khanDong.ts'), cases: any = await import('../cases/cases.ts'), mv: any = await import('../worklist/moViec.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { khoiPhucRac } = (await import('../platform/khoiPhucRac.ts')) as any;
  check('45-2 · xoá Case có việc đang Khẩn cấp: tin Khẩn còn lại ở chuông đều mở được việc; Khôi phục thì tin trở lại', () => {
    const dong = (mw.myWork(P.mbManager, { nguoi: 'tat-ca' }).items as any[]).flatMap((x) => [x, ...(x.con ?? [])]).filter((x) => x.caseId && x.ownerId && x.ownerId !== P.mbManager.userId); xoaNho();
    const loai = [...new Set(dong.map((x) => x.key.split(':')[0]))];
    assert(['cause', 'action', 'support', 'minitest'].every((l) => loai.includes(l)), `tiền đề: đủ loại dòng (${loai.join()})`);
    const sai: string[] = [];
    for (const l of loai) thu(() => {
      const it = dong.find((x) => x.key.startsWith(`${l}:`));
      kd.datKhanDong(P.mbManager, { khoa: it.key, khan: true, khanCu: false, nhom: it.group }); xoaNho();
      const tin = () => all(`SELECT user_id, duong, dedup_key FROM notifications WHERE dedup_key GLOB 'khan-dong:*' ORDER BY id`);
      const truoc = tin();
      assert(truoc.length === 1, `tiền đề: ${it.key} có một tin Khẩn`);
      const rac = cases.xoaCase(P.mbManager, it.caseId).thungRacId as number; xoaNho();
      for (const t of tin()) { const e = loiCua(() => mv.moViecTheoKhoa(loadPrincipal(t.user_id), new URL(`http://a${t.duong}`).searchParams.get('viec'))); if (e) sai.push(`${t.dedup_key}: ${e.status} ${e.message}`); }
      khoiPhucRac(P.mbManager, rac); xoaNho();
      if (JSON.stringify(tin()) !== JSON.stringify(truoc)) sai.push(`${it.key}: khôi phục không trả tin`);
      if (l !== 'minitest') return;
      /* Mini Test không mất theo PA: xoá PA của người giữ → gỡ; người đó còn PA khác trong nhóm → vẫn giữ việc, tin ở lại và mở được. */
      const xoaGiu = () => { cases.xoaPa(P.mbManager, it.paId); xoaNho(); return tin().length; };
      const thuNho = (fn: () => void) => { const e = loiCua(() => { fn(); throw 0; }); if (e) throw e; };
      thuNho(() => { if (xoaGiu() !== 0) sai.push('xoá PA giữ Mini Test: tin còn'); });
      thuNho(() => {
        conn.prepare(`UPDATE case_interventions SET performer_user_id = ? WHERE nhom_bo_tro = (SELECT nhom_bo_tro FROM case_interventions WHERE id = ?)`).run(it.ownerId, it.paId); xoaNho();
        if (xoaGiu() !== 1) sai.push('còn PA khác của cùng người: tin mất');
        try { mv.moViecTheoKhoa(loadPrincipal(it.ownerId), it.key); } catch (e) { sai.push(`còn PA khác của cùng người: ${(e as Error).message}`); }
      });
    })();
    assert(!sai.length, sai.join('\n      '));
  });

  /* Ý 3 */
  for (const [tu, boiCanh] of [['MB FT 101', 'giua-khoa'], ['MB BE 03', 'cuoi-khoa']] as const) for (const huong of ['bao_luu', 'dung_hoc'] as const) for (const cach of ['hoc_tiep', 'lo_trinh_moi'] as const) {
    check(`45-3 · HV Tạm dừng giữ quyết định ${huong} (${boiCanh}) đã tới tuần, quay lại lớp cũ · ${cach} → Hoàn tác: Tạm dừng, quyết định lại chờ, mọi bảng như trước`, thu(() => {
      const sid = emCua(tu), [t1] = tuanChonDuoc(TODAY);
      const r = lenh.raLenh(P.admin, { lopNguonId: lop(tu), boiCanh, tuanChung: t1, dongs: [{ studentId: sid, huong, toClassId: null, lyDo: 'Thử 45', ngayXemLai: huong === 'bao_luu' ? addDays(TODAY, 30) : null }] }); xoaNho();
      const l = one(`SELECT id FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`, sid);
      assert(l, `tiền đề: có quyết định chờ ${JSON.stringify(r.failed)}`);
      thv.doiTrangThai(P.mbManager, sid, { status: 'inactive', date: addDays(TODAY, -7), reason: 'Thử 45' });
      conn.prepare('UPDATE lenh_chuyen_lop SET tuan_bat_dau = ? WHERE id = ?').run(addDays(TODAY, -7), l.id); xoaNho();
      const soCase = one(`SELECT COUNT(*) AS n FROM thung_rac WHERE loai = 'case' AND id IN (SELECT value FROM json_each((SELECT json_extract(after_json, '$.dongLuuTru.thungRac') FROM audit_logs WHERE entity_type = 'student' AND entity_id = ? AND action = 'student.status' ORDER BY id DESC LIMIT 1)))`, sid).n as number;
      const truoc = chup();
      const ai = cach === 'hoc_tiep' && tu === 'MB FT 101' ? P.coreTeacher : P.mbManager;   // GVCN tự làm thì tự gỡ được (N224 ⑦)
      thv.quayLaiHoc(ai, sid, { cach }); xoaNho();
      assert(one('SELECT status FROM students WHERE id = ?', sid).status === (huong === 'bao_luu' ? 'inactive' : 'finished') && one('SELECT trang_thai FROM lenh_chuyen_lop WHERE id = ?', l.id).trang_thai === 'da_chuyen', 'tiền đề: quyết định đã thi hành');
      const e = loiCua(() => thv.hoanTacQuayLai(ai, sid)); xoaNho();
      assert(!e, `Hoàn tác bị từ chối: ${e?.status} ${e?.message}`);
      nhuCu(truoc, `${huong} ${cach}`);
      /* Lần Quay lại học sau vẫn khôi phục được Case trong Thùng rác (N276). */
      const rac = () => one('SELECT COUNT(*) AS n FROM sos_cases WHERE student_id = ?', sid).n as number;
      const caseCu = rac();
      thv.quayLaiHoc(P.mbManager, sid, { cach: 'hoc_tiep', lopMoiId: lop(tu === 'MB FT 101' ? 'MB FT 102' : 'MB BE 04') }); xoaNho();
      assert(rac() - caseCu === soCase, `Case về từ Thùng rác: ${rac() - caseCu}/${soCase}`);
    }));
  }

  /* Ý 4 */
  const intake: any = await import('../classes/intake.ts');
  check('45-4 · Dán Excel thêm HV: năm hai số (K7: web hiện dd/mm/yy) ra cùng ngày với năm bốn số; thiếu năm vẫn báo lỗi', () => {
    const lopFt = lop('MB FT 105');
    const dan = (...o: string[]) => {
      const d = intake.parsePaste(`Họ tên\tNgày sinh\tDự kiến thi\tTuần bắt đầu\nHV Đợt 45\t${o.join('\t')}`, { classId: lopFt });
      const r = intake.previewIntake(P.mbManager, { classId: lopFt, rows: d.rows }).rows[0]; xoaNho();
      return JSON.stringify([r.dob, r.examDate, r.startWeek, r.issues.filter((x: any) => x.muc === 'loi').map((x: any) => x.field)]);
    };
    for (const [hai, bon] of [[['05/03/09', '05/03/27', '21/09/26'], ['05/03/2009', '05/03/2027', '21/09/2026']], [['5-3-95', '03/2027', '21.9.26'], ['05/03/1995', '03/2027', '21/09/2026']]]) {
      assert(dan(...hai) === dan(...bon) && dan(...bon).endsWith(',[]]'), `${hai.join(' · ')} → ${dan(...hai)}, bốn số → ${dan(...bon)}`);
    }
    assert(dan('05/03', '05/03/27', '21/09/26').includes('"dob"'), 'thiếu năm phải báo lỗi');
  });

  /* Ý 6 */
  const td: any = await import('../classes/theoDoiBcPh.ts');
  const bcPh: any = await import('../classes/baoCaoPh.ts');
  const dx: any = await import('../phanTich/viecDaXong.ts');
  const { setConfig }: any = await import('../demoConfig.ts');
  const { KHOA_MOC_BC_PH_VIEC_GV }: any = await import('../migrate/prBcPhViecGv.ts');
  check('45-6 · Admin: tin "đủ n / n lớp" của Theo dõi Báo cáo PH quá 7 ngày sau hạn vẫn mở được đợt đã xong (N251); Đã hoàn thành vẫn chỉ giữ 7 ngày', () => {
    const MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
    const ad = one(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'office_admin' AND ur.branch_id = ? ORDER BY ur.user_id LIMIT 1`, MB).id as number;
    try {
      thu(() => {
        const den = (ngay: string) => { setConfig('demo_date', ngay); xoaNho(); };
        den('2026-12-25'); setConfig(KHOA_MOC_BC_PH_VIEC_GV, '2026-11-01'); xoaNho();
        const dot = () => (td.dongTheoDoiBcPh([MB], '2026-12-25') as any[]).find((r) => r.ten === 'Báo cáo tháng · Tháng 12' && !r.hanRieng);
        for (const l of dot().lop) {
          const tr = bcPh.trangBaoCaoPh(P.admin, l.id, 'thang:2026-12');
          for (const e of tr.em) for (const ph of tr.phan) conn.prepare(`INSERT INTO bao_cao_ph (class_id, dot, student_id, phan, du, sua_luc) VALUES (?, 'thang:2026-12', ?, ?, 1, '2026-12-25T03:00:00.000Z')
            ON CONFLICT (dot, student_id, phan) DO UPDATE SET du = 1, sua_luc = excluded.sua_luc`).run(l.id, e.id, ph.khoa);
        }
        xoaNho();
        const { key, han, thieu } = dot();
        assert(thieu === 0, 'tiền đề: đợt đủ');
        td.tinTheoDoiBcPh(MB, '2026-12-25'); xoaNho();
        const khoa = new URL(`http://a${one('SELECT duong FROM notifications WHERE user_id = ? AND dedup_key = ?', ad, `bc_ph_dot:xong:${key}`).duong}`).searchParams.get('viec');
        const o30 = () => (dx.daXongCua(loadPrincipal(ad), {}).ds as any[]).some((x) => x.key === key);
        for (const [so, thay] of [[7, true], [8, false]] as const) {
          den(addDays(han, so));
          assert(o30() === thay, `Đã hoàn thành ở ngày ${so} sau hạn: ${!thay}`);
          const e = loiCua(() => { const d = mv.moViecTheoKhoa(loadPrincipal(ad), khoa); assert(d.key === key && d.xong === '2026-12-25', JSON.stringify(d)); td.panelDotBc(loadPrincipal(ad), d.key); });
          assert(!e, `bấm tin ở ngày ${so} sau hạn: ${e?.status} ${e?.message}`);
        }
      })();
    } finally { setConfig('demo_date', TODAY); xoaNho(); }
  });

  /* Ý 8 */
  check('45-8 · Admin mở link việc chính (SOS, vi phạm đang làm / đã xong) và đợt Báo cáo PH: máy chủ mở được, web chỉ bỏ tra dòng chấm điểm', () => {
    const ad = loadPrincipal(one(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN branches b ON b.id = ur.branch_id WHERE r.key = 'office_admin' AND b.code = 'MB' ORDER BY ur.user_id LIMIT 1`).id);
    const lan = one(`SELECT m.id, m.student_id AS sid FROM discipline_measures m JOIN students s ON s.id = m.student_id JOIN branches b ON b.id = s.branch_id WHERE b.code = 'MB' AND m.status = 'done' LIMIT 1`);
    const sos = one(`SELECT x.attempt_id AS id FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id JOIN students s ON s.id = a.student_id JOIN branches b ON b.id = s.branch_id WHERE b.code = 'MB' LIMIT 1`);
    for (const k of [`sos_cha:${sos.id}`, `yt_xu_ly:${lan.sid}`, `yt-xong:${lan.sid}:lan${lan.id}`]) assert(mv.moViecTheoKhoa(ad, k).key === k, k);
    assert(/const khoaViecGiao = !!viec && !viec\.startsWith\('score:'\);/.test(readFileSync('web/src/modules/congViec/HoTroHocVienTab.tsx', 'utf8')), 'Công việc của Admin bỏ tra khoá ngoài dòng chấm điểm → link không mở, không báo');
  });

  /* Ý 10 */
  const xu: any = await import('../yThuc/xuLy.ts'), vi: any = await import('../yThuc/violations.ts'), gv: any = await import('../worklist/giaoViec.ts');
  check('45-10 · mô tả máy tự ghi của lần xử lý đi theo vi phạm (N313 ①): bỏ, thêm, đổi tên, xoá, khôi phục vẫn một dòng đúng số; Hoàn tác về như trước; chữ người gõ giữ', () => {
    const g = P.coreTeacher, L = lop('MB FT 101');
    const hv = all(`SELECT e.student_id AS id FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = ? AND e.status = 'active' AND s.consultant_user_id IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM violations v WHERE v.student_id = s.id) ORDER BY s.id LIMIT 2`, L).map((x) => x.id as number);
    const ghi = (sid: number, ten: string) => { const id = vi.recordViolation(g, { studentId: sid, category: 'homework', ten, occurredOn: TODAY, chiNhac: false }).violation.id as number; xoaNho(); return id; };
    const sai: string[] = [];
    const soi = (lan: number, n: number, ten: string, buoc: string) => {
      xoaNho();
      const m = xu.xemXuLy(g, lan), tvv = gv.xemGiaoViec(P.mbManager, 'bao_ph', one('SELECT id FROM viec_bao_ph WHERE measure_id = ? ORDER BY id LIMIT 1', lan).id).viecChinh;
      if (!m.moTaMay?.includes(` · ${n} vi phạm · `) || m.note !== `**RP 1.1** · ${ten}`) sai.push(`${buoc}: lần xử lý hiện "${m.moTaMay ?? m.note}", lưu "${m.note}"`);
      if (!tvv.tuDong || tvv.moTa !== m.moTaMay) sai.push(`${buoc}: việc TVV hiện "${tvv.moTa}"`);
    };
    const luc = (id: number) => one('SELECT COALESCE(updated_at, created_at) AS l FROM discipline_measures WHERE id = ?', id).l as string;
    thu(() => {
      const [a, b, c] = ['Quên vở', 'Đi muộn 10 phút', 'Nói chuyện'].map((t) => ghi(hv[0], t));
      const lan = xu.xacNhanXuLy(g, hv[0], { violationIds: [a, b] }).id as number;
      soi(lan, 2, 'Quên vở, Đi muộn 10 phút', 'xử lý');
      xu.suaViPhamXuLy(g, lan, { them: [c] }); soi(lan, 3, 'Quên vở, Đi muộn 10 phút, Nói chuyện', 'thêm');
      xu.suaViPhamXuLy(g, lan, { bo: [b] }); soi(lan, 2, 'Quên vở, Nói chuyện', 'bỏ');
      xu.suaViPhamXuLy(g, lan, { them: [b], hoanTac: true }); soi(lan, 3, 'Quên vở, Đi muộn 10 phút, Nói chuyện', 'Hoàn tác bỏ');
      const mocLan = luc(lan);
      vi.editViolation(g, a, { ten: 'Quên vở, sách' }); soi(lan, 3, 'Quên vở, sách, Đi muộn 10 phút, Nói chuyện', 'đổi tên');
      assert(luc(lan) === mocLan, 'đổi tên vi phạm không đổi mốc sửa của lần (đang mở form Sửa cả lần thì 409 oan)');
      const rac = vi.deleteViolation(g, b).thungRacId as number; soi(lan, 2, 'Quên vở, sách, Nói chuyện', 'xoá');
      khoiPhucRac(g, rac); soi(lan, 3, 'Quên vở, sách, Đi muộn 10 phút, Nói chuyện', 'khôi phục');
      const truoc = one('SELECT * FROM discipline_measures WHERE id = ?', lan);
      xu.suaLanXuLy(g, lan, { violationIds: [a], capNhatLuc: luc(lan) }); soi(lan, 1, 'Quên vở, sách', 'Sửa cả lần');
      xu.hoanTacSuaLan(g, lan); xoaNho();
      assert(JSON.stringify(one('SELECT * FROM discipline_measures WHERE id = ?', lan)) === JSON.stringify(truoc), 'Hoàn tác Sửa cả lần: lần xử lý phải y nguyên');
      /* HV có lần còn dở: vi phạm ghi sau tự vào lần (N384). */
      ghi(hv[0], 'Thiếu bài'); soi(lan, 4, 'Quên vở, sách, Đi muộn 10 phút, Nói chuyện, Thiếu bài', 'tự vào lần');
    })();
    thu(() => {
      const [a, b] = ['Quên vở', 'Đi muộn 10 phút'].map((t) => ghi(hv[1], t)), chu = '**RP 1.1** · Quên vở, đã gọi PH';
      const lan = xu.xacNhanXuLy(g, hv[1], { violationIds: [a, b], note: chu }).id as number;
      vi.editViolation(g, a, { ten: 'Quên sách' }); xu.suaViPhamXuLy(g, lan, { bo: [b] }); xoaNho();
      const rac = vi.deleteViolation(g, a).thungRacId as number; khoiPhucRac(g, rac); xoaNho();
      assert(one('SELECT note FROM discipline_measures WHERE id = ?', lan).note === chu, 'chữ GVCN gõ phải giữ nguyên');
    })();
    assert(!sai.length, sai.join('\n      '));
  });
}
