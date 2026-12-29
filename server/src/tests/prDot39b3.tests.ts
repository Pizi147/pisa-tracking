/**
 * Đợt 39b-3 (N499 ⑤): HV đổi lớp / quay lại học thì hạn việc tính lại từ ngày đó — Kết quả PA đủ 4 tuần cả các kỳ sau, hạn Thêm PA, quyết định Bảo lưu / Dừng học đã
 * tới tuần thì bỏ. Mỗi ca trong một giao dịch rồi cuộn lại; ba bản hạn như DB thật, "hôm nay" dời sang 2027 để PA kỳ 4 tuần có đủ kỳ.
 */

export async function runPrDot39b3Tests(t: any) {
  const { check, assert, conn, P } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const han: any = await import('../../../shared/domain/hanMacDinh.ts');
  const ch: any = await import('../platform/cauHinh.ts');
  const cases: any = await import('../cases/cases.ts');
  const hcl: any = await import('../cases/hanChuyenLop.ts');
  const students: any = await import('../students/students.ts');
  const sosAuto: any = await import('../cases/sosAuto.ts');
  const thv: any = await import('../students/trangThaiHv.ts');
  const htcn: any = await import('../classes/hoanTacChuyenNgay.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const mg: any = await import('../migrate/prDot35Pa4Tuan.ts');
  const week: any = await import('../platform/week.ts');
  const { chayHenNgay, tx } = await import('../db.ts');
  const { chenPa }: any = await import('../cases/taoPa.ts');
  const { getConfig, setConfig } = await import('../demoConfig.ts');
  const { xoaNho, soCauSql } = await import('../platform/nguCanhRequest.ts');
  console.log('\nĐỢT 39b-3 · Đổi lớp, quay lại học thì hạn tính lại');

  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} (mong ${JSON.stringify(b)})`);
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const chay = (sql: string, ...a: unknown[]) => { conn.prepare(sql).run(...a); xoaNho(); };
  const NGAY_GOC = getConfig('demo_date');
  const sang = (ngay: string) => { setConfig('demo_date', ngay); xoaNho(); };
  const CUON = new Error('cuộn lại');
  /** `that`: mở giao dịch bằng `tx` như máy chủ thật, việc hẹn trước COMMIT (điền mốc PA…) chỉ chạy khi gọi `chayHenNgay`. */
  const thu = (homNay: string, fn: () => void, that = false) => () => {
    if (that) { try { tx(() => { chuanBi(homNay, fn); throw CUON; }); } catch (e) { if (e !== CUON) throw e; } finally { donDep(); } return; }
    conn.exec('BEGIN IMMEDIATE');
    try { chuanBi(homNay, fn); } finally { conn.exec('ROLLBACK'); donDep(); }
  };
  const donDep = () => { setConfig('demo_date', NGAY_GOC); ch.xoaNhoHan(); xoaNho(); };
  const chuanBi = (homNay: string, fn: () => void) => {
    const chanCu = cases.kyGhi.chan; cases.kyGhi.chan = true;
    try {
      conn.exec(`DELETE FROM cau_hinh_phien_ban WHERE loai = 'han_mac_dinh'`);
      /* 17:00 UTC hôm trước = 00:00 giờ VN ngày hiệu lực. */
      for (const [luc, kyTuan] of [['2026-12-22', 2], ['2026-12-26', 4]] as const) conn.prepare(`INSERT INTO cau_hinh_phien_ban (loai, du_lieu, tao_luc) VALUES ('han_mac_dinh', ?, ?)`)
        .run(JSON.stringify({ ...han.HAN_MAC_DINH_GOC, ghi_kq_pa: { kyTuan, thu: 5 } }), `${luc}T17:00:00.000Z`);
      ch.xoaNhoHan(); sang(homNay); fn();
    } finally { cases.kyGhi.chan = chanCu; }
  };

  const tenBang = all(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`).map((r) => r.name as string).filter((b) => !['audit_logs', 'ghi_dao', 'demo_config', 'moc_he_thong'].includes(b));
  const chup = () => new Map(tenBang.map((b) => [b, all(`SELECT rowid AS __r, * FROM "${b}" ORDER BY rowid`).map((r) => JSON.stringify(b === 'notifications' ? { ...r, read_at: 0, danh_dau: 0 } : r))]));
  const nhuCu = (truoc: Map<string, string[]>, ten: string) => {
    const sau = chup();
    const k = tenBang.flatMap((b) => { const cu = new Set(truoc.get(b)), nay = new Set(sau.get(b)); return [...truoc.get(b)!.filter((x) => !nay.has(x)).map((x) => `${b} − ${x.slice(0, 300)}`), ...sau.get(b)!.filter((x) => !cu.has(x)).map((x) => `${b} + ${x.slice(0, 300)}`)]; });
    assert(!k.length, `${ten}: còn khác sau Hoàn tác (${k.length}):\n      ${k.slice(0, 10).join('\n      ')}`);
  };

  const lop = (code: string) => one('SELECT id FROM classes WHERE code = ?', code).id as number;
  const A = lop('MB FT 101'), B = lop('MB FT 102');
  const QL = P.mbManager;
  /** HV đang học lớp A có Case Reading / Listening đang xử lý, chủ là GV đang dạy đúng môn đó ở A. */
  const goc = one(`SELECT sc.id, sc.student_id AS sid, sc.owner_user_id AS gv, sc.category FROM sos_cases sc JOIN students s ON s.id = sc.student_id AND s.status = 'active' AND s.archived_at IS NULL
      JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' AND e.class_id = ?
      JOIN teacher_assignments t ON t.class_id = e.class_id AND t.status = 'active' AND t.user_id = sc.owner_user_id AND t.skill = sc.category
     WHERE sc.status = 'in_progress' AND sc.tam = 0 AND sc.topic IS NOT NULL AND EXISTS (SELECT 1 FROM case_issues ci WHERE ci.case_id = sc.id AND ci.role = 'primary')
       AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop l WHERE l.student_id = s.id AND l.trang_thai = 'cho') ORDER BY sc.id LIMIT 1`, A);
  assert(goc, 'tiền đề: Case có chủ dạy môn đó ở MB FT 101');
  /** HV chỉ còn Case này, không PA nào chạy. */
  const don = () => { chay(`UPDATE case_interventions SET status = 'cancelled' WHERE case_id IN (SELECT id FROM sos_cases WHERE student_id = ?)`, goc.sid); chay(`UPDATE sos_cases SET status = 'done' WHERE student_id = ? AND id != ?`, goc.sid, goc.id); };
  /** GV của Case dạy luôn môn đó ở lớp B → đổi sang B thì Case ở nguyên người. */
  const dayCaB = () => { chay(`UPDATE teacher_assignments SET user_id = ? WHERE class_id = ? AND status = 'active' AND skill = ?`, goc.gv, B, goc.category); };
  /** Ngược lại: GV khác dạy môn đó ở B, GV cũ không dạy gì ở B → Case chờ bàn giao. */
  const gvKhac = one(`SELECT t.user_id AS id FROM teacher_assignments t JOIN users u ON u.id = t.user_id AND u.status = 'active' JOIN user_roles ur ON ur.user_id = u.id AND ur.status = 'active' AND ur.branch_id = (SELECT branch_id FROM classes WHERE id = ?)
      WHERE t.status = 'active' AND t.user_id != ? ORDER BY t.id LIMIT 1`, B, goc.gv).id as number;
  const nguoiKhacB = () => { chay(`UPDATE teacher_assignments SET user_id = ? WHERE class_id = ? AND status = 'active' AND (user_id = ? OR skill = ?)`, gvKhac, B, goc.gv, goc.category); };
  const pa = (batDau: string, hanPa: string | null, x: Record<string, unknown> = {}, caseId = goc.id) => {
    const [id] = chenPa(conn, [{ caseId, kind: 'self_study', description: 'Làm lại đề, GV kiểm tra ghi chú.', status: 'started', startedDate: batDau, cycleStartedOn: batDau, actionDue: hanPa, recordedBy: goc.gv }]);
    const cot = { ky_4_tuan_tu: null, ...x };
    chay(`UPDATE case_interventions SET ${Object.keys(cot).map((k) => `${k} = ?`).join(', ')} WHERE id = ?`, ...Object.values(cot), id);
    return id as number;
  };
  const iv = (id: number) => one('SELECT * FROM case_interventions WHERE id = ?', id);
  const hm = (id: number) => { const r = iv(id); return [r.action_due, r.ky_4_tuan_tu]; };
  const KQ = { outcome: 'partial', note: 'HV làm đủ bài, còn sai Part 3.' };
  /** Ghi Kết quả đúng hạn → hạn kỳ kế. */
  const ghi = (id: number, ngay = iv(id).action_due as string) => { sang(ngay); cases.updateResult(P.admin, id, KQ); xoaNho(); return iv(id).action_due as string; };
  const doiLop = (ngay: string, den = B) => { sang(ngay); students.transferStudent(QL, goc.sid, den, ngay, 'Thử 39b-3', { note: 'Thử 39b-3' }); xoaNho(); };
  const tamDung = (ngay: string) => { sang(ngay); thv.doiTrangThai(QL, goc.sid, { status: 'inactive', date: ngay, reason: 'Thử 39b-3' }); xoaNho(); };
  const quayLai = (ngay: string, them: Record<string, unknown> = {}, ai = QL) => { sang(ngay); const r = thv.quayLaiHoc(ai, goc.sid, { cach: 'hoc_tiep', ...them }); xoaNho(); return r; };
  const giu = () => one(`SELECT loai FROM viec_han_lan WHERE viec_id = ? AND loai IN ('cho_chuyen', 'cho_nhan', 'cho_khep')`, goc.id)?.loai ?? null;

  /* ================================================= Việc 11 · Kỳ Kết quả PA kế đủ 4 tuần */
  const [K0, K1, K2, K3] = ['2026-12-28', '2027-01-28', '2027-02-25', '2027-03-25'];   // PA mới bắt đầu 28/12/26: lưới 4 tuần của chính nó

  check('39b3-1 · Đổi lớp giữa kỳ, Case ở nguyên GV: hạn kế và MỌI kỳ sau đủ 4 tuần từ tuần vào lớp mới (PA mới, PA cũ có mốc Đợt 35a)', () => {
    for (const [ten, batDau, m] of [['PA mới', K0, null], ['PA cũ', '2026-12-07', '2027-01-05']] as const) thu('2027-01-13', () => {
      don(); dayCaB();
      const id = pa(batDau, K1, { ky_4_tuan_tu: m });
      doiLop('2027-01-13');
      assert(giu() === null, `tiền đề: Case không chờ bàn giao, thấy ${giu()}`);
      bang([hm(id), ghi(id), ghi(id)], [['2027-02-11', '2027-01-11'], '2027-03-11', '2027-04-08'], ten);
    })();
  });

  check('39b3-2 · Đổi lớp khi đang nợ kỳ, Case ở nguyên GV: kỳ đang nợ giữ hạn cũ, ghi xong thì kỳ kế đủ 4 tuần từ tuần vào lớp mới', thu('2027-02-03', () => {
    don(); dayCaB();
    const id = pa(K0, K1);
    doiLop('2027-02-03');
    bang([iv(id).action_due, ghi(id, '2027-02-04'), ghi(id)], [K1, '2027-03-04', '2027-04-01'], 'đang nợ');
  }));

  check('39b3-2b · Tính lại lưới không đổi số kỳ của các hạn đã qua (sổ nghĩa vụ, ghi bù), kỳ nợ quá 30 ngày sang thẳng lưới mới', thu('2027-03-10', () => {
    const cu = [
      ['PA cũ (mốc 35a)', { started_date: '2026-12-07', cycle_started_on: '2027-01-05', ky_4_tuan_tu: '2027-01-05' }, [['2026-12-08', '2026-12-24'], ['2027-01-05', '2027-02-03'], ['2027-02-04', '2027-02-26'], ['2027-02-04', '2027-03-04']]],
      ['PA cũ nợ từ trước ngày lên bản', { started_date: '2026-11-23', cycle_started_on: '2026-11-23', ky_4_tuan_tu: '2026-12-22' }, [['2026-12-08', '2027-01-20'], ['2026-12-22', '2027-01-06']]],
      ['PA mới đã đổi lớp một lần', { started_date: K0, cycle_started_on: K0, ky_4_tuan_tu: '2027-01-11' }, [['2027-02-11', '2027-03-01']]],
      ['PA mới', { started_date: K0, cycle_started_on: K0, ky_4_tuan_tu: null }, [[K1, '2027-02-20'], [K1, '2027-03-01']]],
    ] as [string, any, [string, string][]][];
    for (const [ten, x, ds] of cu) for (const [h, den] of ds) {
      const xem = (m: string | null) => { const p = d.paKyCua({ kind: 'self_study', action_due: h, ...x, ky_4_tuan_tu: m }); return [d.hanGhiBu(h, den, p), d.soNgayKyCuaHan(p, h) > 14]; };
      const a = xem(x.ky_4_tuan_tu), b = xem('2027-03-08');
      bang(b[0].length, a[0].length, `${ten}, hạn ${h} ghi ${den}: số kỳ ${JSON.stringify(b[0])} mong ${JSON.stringify(a[0])}`);
    }
    const no = d.paKyCua({ kind: 'self_study', action_due: '2027-02-04', started_date: '2026-12-07', cycle_started_on: '2027-01-05', ky_4_tuan_tu: '2027-03-08' });
    bang([d.kyGhiKetQua('2027-02-04', '2027-03-10', no), d.hanKqPaHieuLuc({ kind: 'self_study', action_due: '2027-02-04', started_date: '2026-12-07', cycle_started_on: '2027-01-05', ky_4_tuan_tu: '2027-03-08' }, '2027-03-10')],
      [d.kyGhiKetQua('2027-02-04', '2027-03-10', { ...no, ky4Tu: '2027-01-05' }), '2027-04-08'], 'kỳ đang nợ: chữ kỳ như trước, quá 30 ngày thì kỳ mới');
  }));

  check('39b3-2c · PA cũ có hạn rơi thứ Hai (dữ liệu thật: 12/10/26): migrate không để mốc rơi thứ Hai, mở lại PA thì hạn tính như trước, không thành "vừa tính lại lưới"', thu('2026-12-26', () => {
    const id = pa('2026-10-08', '2026-10-12');
    mg.dienKy4Tuan(conn, '2026-12-26', [id]);
    const r = iv(id), p = d.paKyCua(r);
    bang([r.ky_4_tuan_tu, d.tinhLai(r.ky_4_tuan_tu), d.hanKyGhiKetQua(p.batDau, null, p.soBuoi, p.moc, p.ky4Tu), d.hanKyGhiKetQua(p.batDau, '2026-12-26', p.soBuoi, p.moc, p.ky4Tu), d.hanGhiBu('2026-10-12', '2026-12-26', p).length],
      ['2026-12-22', false, '2026-10-20', '2027-01-21', 6], 'mốc, hạn đầu, hạn kế, số kỳ đã lỡ');
  }));

  check('39b3-3 (43b thay N140) · Đổi lớp sang GV khác: Case sang GV mới ngay, 4 tuần từ tuần đổi lớp, kỳ sau cũng vậy', thu('2027-01-13', () => {
    don(); nguoiKhacB();
    const id = pa(K0, K1);
    doiLop('2027-01-13');
    bang([giu() ?? null, one('SELECT owner_user_id u FROM sos_cases WHERE id = ?', goc.id).u, hm(id)], [null, gvKhac, ['2027-02-11', '2027-01-11']], 'sang ngay');
    bang(ghi(id), '2027-03-11', 'kỳ sau');
  }));

  /* N539 ① (chủ SP 29/12) thay phần "quay lại học thì hạn việc tính lại" của N499 ⑤: việc cũ thôi hẳn, không còn hạn nào để tính. */
  check('39b3-4 (N539 ①) · Quay lại học (bấm tay, sang lớp khác, hẹn máy chạy): Case, PA cũ giữ đóng, hạn và mốc lưới đứng yên; Hoàn tác Quay lại rồi Hoàn tác Tạm dừng: mọi bảng như trước', () => {
    const cach: [string, () => void][] = [['bấm tay', () => quayLai('2027-02-17')], ['lớp khác', () => quayLai('2027-02-17', { lopMoiId: B })],
      ['hẹn', () => { quayLai('2027-02-10', { tuan: '2027-02-15' }); sang('2027-02-15'); assert(thv.chayHenQuayLai('2027-02-15') === 1, 'tiền đề: máy chạy một hẹn'); xoaNho(); }]];
    const ttHv = () => one('SELECT status FROM students WHERE id = ?', goc.sid).status;
    for (const [ten, lam] of cach) thu('2027-01-04', () => {
      don(); nguoiKhacB(); chay('UPDATE sos_cases SET han_them_pa = ? WHERE id = ?', '2027-01-07', goc.id);
      const id = [pa(K0, K1), pa('2026-12-07', '2027-01-05', { ky_4_tuan_tu: '2027-01-05' }), pa('2027-01-04', '2027-01-14', { so_buoi: 1 }),
        pa(K0, K1, { preset: 1, confirmed_at: '2026-12-28T03:00:00.000Z', followup_due: '2027-06-01', moc_quy_che: 'until_next_mt' }), pa(K0, K1, { kind: 'bo_tro_mien_phi' })];
      const xem = () => [...id.map((x) => [...hm(x), iv(x).followup_due]), one('SELECT han_them_pa, owner_user_id FROM sos_cases WHERE id = ?', goc.id)];
      const chupKg = () => new Map([...chup()].filter(([b]) => !/_history$|^(viec_giao_lan|viec_han_lan|nghia_vu)$/.test(b)).map(([b, r]) => [b, r.map((x) => x.replace(/"updated_at":("[^"]*"|null)/, ''))]));   // giờ sửa, lịch sử thì đổi
      const truoc = chupKg(), hanCu = xem();
      tamDung('2027-01-04'); lam();
      bang([ttHv(), one('SELECT status, system_close_reason AS r FROM sos_cases WHERE id = ?', goc.id), id.filter((x) => ['planned', 'started'].includes(iv(x).status)), giu() ?? null], ['active', { status: 'done', r: 'luu_tru' }, [], null], ten);
      bang(xem(), hanCu, `${ten}, hạn, người giữ`);
      thv.hoanTacQuayLai(QL, goc.sid); xoaNho(); students.hoanTacTamDung(QL, goc.sid); xoaNho();
      bang([ttHv(), xem()], ['active', hanCu], `${ten}, Hoàn tác hai bước`);
      const nay = chupKg(), khac = [...nay].flatMap(([b, r]) => { const cu = new Set(truoc.get(b)); return r.filter((x) => !cu.has(x)).map((x) => `${b} + ${x.slice(0, 700)}`); });
      assert(!khac.length, `${ten}: còn khác sau hai lần Hoàn tác (${khac.length}):\n      ${khac.slice(0, 8).join('\n      ')}`);
    })();
  });

  check('39b3-8 · Đổi lớp rồi Hoàn tác: mọi bảng như trước, cả hạn và mốc lưới', thu('2027-01-13', () => {
    don(); dayCaB();
    const id = pa(K0, K1), truoc = chup();
    const r = htcn.chuyenNgayCoHoanTac(QL, goc.sid, [A, B], () => { students.transferStudent(QL, goc.sid, B, '2027-01-13', 'Thử 39b-3', { note: 'Thử 39b-3' }); return {}; }, () => true); xoaNho();
    assert(iv(id).action_due === '2027-02-11' && r.dao, `tiền đề: hạn đã tính lại, có bản ghi đảo ${JSON.stringify([hm(id), r])}`);
    htcn.hoanTacChuyenNgay(QL, goc.sid, r.dao); xoaNho();
    nhuCu(truoc, 'đổi lớp');
  }));

  check('39b3-9b · Quay lại sang lớp khác rồi Hoàn tác: mọi bảng như trước', thu('2027-01-04', () => {
    don(); pa(K0, K1); tamDung('2027-01-04'); sang('2027-02-17');
    const truoc = chup();
    quayLai('2027-02-17', { lopMoiId: B }); thv.hoanTacQuayLai(QL, goc.sid); xoaNho();
    nhuCu(truoc, 'lớp khác');
  }));

  check('39b3-11 · Số câu SQL không tăng theo số Case, số PA: tính lại hạn khi quay lại học, khi đổi lớp', () => {
    const dem = (n: number, lam: () => void) => {
      let so = 0;
      thu('2027-01-04', () => {
        don(); pa(K0, K1);
        for (let i = 1; i < n; i++) {
          chay(`INSERT INTO sos_cases (student_id, cycle_id, category, topic, summary, status, tam, owner_user_id, origin_kind, detected_at, created_at, updated_at, han_xac_nhan, urgency)
            SELECT student_id, cycle_id, category, topic, summary, status, tam, owner_user_id, origin_kind, detected_at, created_at, updated_at, han_xac_nhan, urgency FROM sos_cases WHERE id = ?`, goc.id);
          const c = one('SELECT MAX(id) AS id FROM sos_cases').id;
          if (i % 2) { pa(K0, K1, {}, c); pa(K0, K1, {}, c); } else chay(`UPDATE sos_cases SET han_xac_nhan = '2027-01-08' WHERE id = ?`, c);   // Case có PA chạy · Case chờ xác nhận, chưa PA (hạn xác nhận + hạn Thêm PA)
        }
        sang('2027-01-13');
        const c0 = soCauSql(); lam(); so = soCauSql() - c0; xoaNho();
      })();
      return so;
    };
    for (const [ten, lam] of [['quay lại', () => sosAuto.datLaiHanCase(goc.sid, '2027-01-13')], ['đổi lớp', () => hcl.kyMoiKhiDoiLop([goc.sid], '2027-01-13')]] as const) {
      const it = dem(3, lam), nhieu = dem(11, lam);
      assert(it > 0 && nhieu === it, `${ten}: 3 Case ${it} câu, 11 Case ${nhieu} câu`);
    }
  });


  /* ================================================= Việc 13 · Quay lại học bỏ quyết định Bảo lưu / Dừng học đã tới tuần */
  const raQuyetDinh = (huong: string, tuan: string, den: number | null = null) => {
    const r = lenh.raLenh(P.admin, { lopNguonId: A, boiCanh: 'giua-khoa', tuanChung: tuan, dongs: [{ studentId: goc.sid, huong, toClassId: den, lyDo: 'Thử 39b-3', ngayXemLai: huong === 'bao_luu' ? '2027-06-01' : null }] }); xoaNho();
    const l = one(`SELECT id FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`, goc.sid);
    assert(l, `tiền đề: có quyết định chờ ${JSON.stringify(r.failed)}`);
    return l.id as number;
  };
  const qd = (id: number) => { const l = one('SELECT trang_thai, tuan_bat_dau, ly_do_huy, huy_luc FROM lenh_chuyen_lop WHERE id = ?', id); return [l.trang_thai, l.tuan_bat_dau, l.ly_do_huy, !!l.huy_luc]; };
  const st = () => one('SELECT status FROM students WHERE id = ?', goc.sid).status;
  const quet = (ngay: string) => { sang(ngay); lenh.thiHanhLenhDenHan(ngay); xoaNho(); };
  const tinHuy = (id: number) => all('SELECT user_id, body FROM notifications WHERE dedup_key = ?', `lenh_huy:${id}`).map((r) => [r.user_id, r.body]);
  /** Mọi cách HV Tạm dừng quay lại học vào ngày 15/02/27 (thứ Hai). */
  const CACH: [string, () => void][] = [
    ['bấm tay, lớp cũ', () => quayLai('2027-02-15')],
    ['Lộ trình mới, lớp cũ', () => quayLai('2027-02-15', { cach: 'lo_trinh_moi' })],
    ['sang lớp khác', () => quayLai('2027-02-15', { lopMoiId: B })],
    ['hẹn, máy chạy', () => { quayLai('2027-02-10', { tuan: '2027-02-15' }); sang('2027-02-15'); assert(thv.chayHenQuayLai('2027-02-15') === 1, 'tiền đề: máy chạy một hẹn'); xoaNho(); }],
    ['đổi trạng thái ở hồ sơ', () => { sang('2027-02-15'); thv.doiTrangThai(QL, goc.sid, { status: 'active', date: '2027-02-15' }); xoaNho(); }],
  ];

  for (const huong of ['bao_luu', 'dung_hoc']) check(`39b3-14 · Quyết định ${huong} đã tới tuần: quay lại học cách nào HV cũng đang học, quyết định bị bỏ, lượt quét sau không đưa HV đi; người ra quyết định có tin (N503)`, () => {
    for (const [ten, lam] of CACH) thu('2027-01-04', () => {
      don();
      const id = raQuyetDinh(huong, '2027-01-11');
      tamDung('2027-01-04'); lam();
      bang([st(), qd(id)], ['active', ['huy', '2027-01-11', 'HV đã quay lại học', true]], ten);
      bang(tinHuy(id), [[P.admin.userId, 'HV đã quay lại học']], `${ten}, chuông`);
      quet('2027-02-22');
      bang(st(), 'active', `${ten}, sau lượt quét`);
    })();
  });

  check('39b3-15 · Quyết định Bảo lưu chưa tới tuần: quay lại học thì giữ nguyên, tới tuần vẫn thi hành', thu('2027-01-04', () => {
    don();
    const id = raQuyetDinh('bao_luu', '2027-01-18');
    tamDung('2027-01-04'); quayLai('2027-01-13');
    bang([st(), qd(id)], ['active', ['cho', '2027-01-18', null, false]], 'chưa tới tuần');
    quet('2027-01-18');
    bang([st(), qd(id)[0]], ['inactive', 'da_chuyen'], 'tới tuần');
  }));

  check('39b3-16 · Quyết định chuyển lớp đã tới tuần giữ cách Đợt 37a: vào lớp đích ngay trong lượt quay lại', thu('2027-01-04', () => {
    don();
    const id = raQuyetDinh('chuyen_lop', '2027-01-11', B);
    tamDung('2027-01-04'); quayLai('2027-02-15');
    bang([st(), qd(id)[0], one(`SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'active'`, goc.sid).class_id], ['active', 'da_chuyen', B], 'chuyển lớp');
  }));

  check('39b3-17 · Người ra quyết định tự cho HV quay lại: không tự báo cho mình', thu('2027-01-04', () => {
    don();
    const id = raQuyetDinh('bao_luu', '2027-01-11');
    tamDung('2027-01-04'); quayLai('2027-02-15', {}, P.admin);
    bang([qd(id)[0], tinHuy(id)], ['huy', []], 'chuông');
  }));

  check('39b3-18 · Hoàn tác Quay lại học: HV Tạm dừng, quyết định lại chờ đúng tuần cũ, tin huỷ gỡ; kể cả máy chạy hẹn, quá 15 phút, hoặc hạn đã có người đổi sau; lượt quét sau không đưa HV đi', () => {
    const muon = () => { chay(`UPDATE ghi_dao SET luc = '2020-01-01T00:00:00.000Z'`); };
    const doiSau = () => { chay(`UPDATE case_interventions SET action_due = '2027-03-25' WHERE case_id = ?`, goc.id); };
    for (const [ten, lam] of [...CACH.filter(([t]) => t !== 'sang lớp khác'), ['bấm tay, quá 15 phút', () => { quayLai('2027-02-15'); muon(); }], ['Lộ trình mới, quá 15 phút', () => { quayLai('2027-02-15', { cach: 'lo_trinh_moi' }); muon(); }],
      ['bấm tay, hạn đổi sau', () => { quayLai('2027-02-15'); doiSau(); }]] as [string, () => void][]) thu('2027-01-04', () => {
      don(); pa(K0, K1);
      const id = raQuyetDinh('bao_luu', '2027-01-11');
      tamDung('2027-01-04'); lam();
      thv.hoanTacQuayLai(QL, goc.sid); xoaNho();
      bang([st(), qd(id), tinHuy(id)], ['inactive', ['cho', '2027-01-11', null, false], []], ten);
      quet('2027-02-22'); bang([st(), qd(id)[0]], ['inactive', 'cho'], `${ten}, sau lượt quét`);
      quayLai('2027-02-24'); bang([st(), qd(id)[0]], ['active', 'huy'], `${ten}, quay lại lần nữa`);
    })();
  });

  /* ================================================= Đợt 39b-4 · Hoàn tác và đổi lớp */
  check('39b4-1 · Quay lại sang lớp khác khi Case có Kết quả PA ghi theo buổi: Hoàn tác được, mọi bảng như trước', thu('2027-01-04', () => {
    don();
    const id = pa(K0, K1), kq = Number(conn.prepare(`INSERT INTO case_followups (case_id, intervention_id, observed_on, outcome, note, created_at) VALUES (?, ?, '2027-01-02', 'partial', 'Còn sai Part 3', '2027-01-02T03:00:00.000Z')`).run(goc.id, id).lastInsertRowid);
    for (const n of [1, 2]) chay(`INSERT INTO case_followup_buoi (followup_id, buoi_so, tutor_ten, nhan_xet) VALUES (?, ?, 'Tutor A', 'Học đủ')`, kq, n);
    tamDung('2027-01-04'); sang('2027-02-17');
    const truoc = chup();
    quayLai('2027-02-17', { lopMoiId: B });
    bang(one('SELECT COUNT(*) n FROM case_followup_buoi b JOIN case_followups f ON f.id = b.followup_id WHERE f.intervention_id = ?', id).n, 2, 'tiền đề: hai buổi về cùng Case');
    thv.hoanTacQuayLai(QL, goc.sid); xoaNho();
    nhuCu(truoc, 'Kết quả theo buổi');
  }));

  /** POST /students/:id/transfer cho HV đang Tạm dừng: xếp thẳng sang lớp khác, không qua hộp Quay lại học. */
  const xepThang = (ngay: string) => { sang(ngay); thv.xepLopCoHoanTac(QL, goc.sid, B, () => students.transferStudent(QL, goc.sid, B, ngay, 'Thử 39b-4', { note: 'Thử 39b-4' })); xoaNho(); };
  for (const huong of ['bao_luu', 'dung_hoc']) check(`39b4-2 · HV Tạm dừng xếp thẳng sang lớp khác, quyết định ${huong} đã tới tuần: bỏ quyết định, người ra quyết định có tin; Hoàn tác trả mọi bảng như trước, quyết định lại chờ`, thu('2027-01-04', () => {
    don(); pa(K0, K1);
    const id = raQuyetDinh(huong, '2027-01-11');
    tamDung('2027-01-04');
    /* Hạn đặt lúc HV đang nghỉ: xếp lớp không tính lại (N539 ①). */
    chay(`INSERT INTO mini_test (student_id, cycle_id, tu_attempt_id, nhom_bo_tro, so_buoi, ngay_du_kien, han) SELECT student_id, cycle_id, id, 'thu-39b4', 4, '2027-01-10', '2027-01-12' FROM assessment_attempts WHERE student_id = ? ORDER BY id LIMIT 1`, goc.sid);
    sang('2027-02-15'); const truoc = chup();
    xepThang('2027-02-15');
    bang([st(), qd(id), tinHuy(id)], ['active', ['huy', '2027-01-11', 'HV đã quay lại học', true], [[P.admin.userId, 'HV đã quay lại học']]], 'xếp thẳng');
    bang(one(`SELECT han FROM mini_test WHERE nhom_bo_tro = 'thu-39b4'`).han, '2027-01-12', 'hạn cũ đứng yên');
    thv.hoanTacQuayLai(QL, goc.sid); xoaNho();
    nhuCu(truoc, 'xếp thẳng');
    quet('2027-02-22'); bang([st(), qd(id)[0]], ['inactive', 'cho'], 'sau lượt quét');
  }));

  check('39b4-3 · Xếp thẳng khi quyết định Bảo lưu chưa tới tuần: giữ nguyên; GV không hoàn tác được; HV đang học thì không chụp gì', thu('2027-01-04', () => {
    don();
    const id = raQuyetDinh('bao_luu', '2027-03-01');
    tamDung('2027-01-04'); xepThang('2027-02-15');
    bang([st(), qd(id)[0]], ['active', 'cho'], 'chưa tới tuần');
    let ma = 0; try { thv.hoanTacQuayLai(P.lrTeacher, goc.sid); } catch (e: any) { ma = e.status; }
    bang(ma, 403, 'GV hoàn tác');
    const n = () => one('SELECT COUNT(*) n FROM ghi_dao').n, n0 = n();
    thv.xepLopCoHoanTac(QL, goc.sid, A, () => 1); bang(n(), n0, 'HV đang học');
  }));

  check('39b4-4 · Chọn ngày chuyển lùi, Case ở nguyên GV: kỳ đã quá hạn so với hôm nay giữ hạn cũ (việc trễ còn nguyên), ghi xong thì kỳ kế đếm từ tuần vào lớp; kỳ tới hạn đúng hôm nay thì dời', () => {
    for (const [ten, nay, han] of [['đã quá hạn', '2027-02-03', K1], ['tới hạn hôm nay', K1, '2027-02-18']] as const) thu(nay, () => {
      don(); dayCaB();
      const id = pa(K0, K1);
      sang(nay); students.transferStudent(QL, goc.sid, B, '2027-01-20', 'Thử 39b-4', { note: 'Thử 39b-4' }); xoaNho();
      bang([giu(), hm(id)], [null, [han, '2027-01-18']], ten);
      if (han === K1) bang(ghi(id, '2027-02-04'), '2027-02-18', `${ten}, ghi xong`);
    })();
  });
}
