/**
 * N225 (chủ SP 17/12): ĐỔI NGƯỜI CHẤM bài đã thi — nhóm lớp × môn × tuần thi chọn giữa GV lúc thi (mặc định N71 Q2) và GV đang dạy môn.
 * Có dòng `doi_nguoi_cham` = nhóm theo GV đang dạy. Nợ điểm, Công việc, Lịch Test, quyền nhập, sổ nghĩa vụ đi theo vì cùng `nguoiGiuO`.
 * Mỗi phép kiểm cuộn lại (SAVEPOINT). API thật qua `createApp`.
 */
export async function runPrN225Tests(t: any) {
  const { check, checkAsync, assert, conn, P, TODAY } = t;
  console.log('\nN225 · đổi người chấm bài đã thi (GV lúc thi ↔ GV đang dạy)');
  const { scoreDebtCells, luaChonCham, monNhomCham } = await import('../worklist/scoreDebt.ts');
  const { tinhBai } = await import('../phanTich/soNghiaVu.ts');
  const canCham: any = await import('../cham/canCham.ts');
  const { mondayOf } = await import('../platform/week.ts');
  const { addDays } = await import('../util.ts');
  const { loadPrincipal, scoreEditPath } = await import('../permissions.ts');
  const { listAttempts } = await import('../fasttrack/attempts.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { capNhatConOCho } = await import('../fasttrack/conOCho.ts');
  const { myWork, viecCuaNguoi } = await import('../worklist/mywork.ts');
  const { createApp } = await import('../app.ts');
  const { soCauSql, chayTrongRequest } = await import('../platform/nguCanhRequest.ts');
  const { doiNguoiCham } = await import('../worklist/doiNguoiCham.ts');
  const { TRAN_DOI_NGUOI_CHAM } = await import('./tocDoDuong.ts');

  const thu = async (ten: string, fn: () => void | Promise<void>) => {
    conn.exec(`SAVEPOINT ${ten}`);
    try { xoaNho(); await fn(); } finally { conn.exec(`ROLLBACK TO ${ten}`); conn.exec(`RELEASE ${ten}`); xoaNho(); }
  };
  async function voiMayChu(fn: (goi: (userId: number, body: unknown) => Promise<{ status: number; body: any }>) => Promise<void>) {
    const may = createApp().listen(0);
    const cong = (may.address() as any).port as number;
    const phien = new Map<number, string>();
    const goi = async (userId: number, body: unknown) => {
      if (!phien.has(userId)) {
        const s = await fetch(`http://127.0.0.1:${cong}/api/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId }) });
        phien.set(userId, (s.headers.get('set-cookie') ?? '').split(';')[0]);
      }
      const r = await fetch(`http://127.0.0.1:${cong}/api/doi-nguoi-cham`, { method: 'POST', headers: { 'content-type': 'application/json', cookie: phien.get(userId)! }, body: JSON.stringify(body) });
      xoaNho();
      return { status: r.status, body: await r.json().catch(() => null) };
    };
    try { await fn(goi); } finally { may.close(); }
  }

  /* Ô L FT chưa chấm, tuần thi trước hôm nay, GV môn chỉ có vai GV (như SUA-N71 ④). */
  const o = conn.prepare(`SELECT a.id, a.class_id, c.branch_id, ta.user_id AS gv, rp.week_start AS tuan FROM assessment_attempts a
      JOIN classes c ON c.id = a.class_id AND c.status = 'active' AND c.is_fast_track = 1
      JOIN students s ON s.id = a.student_id AND s.status = 'active' AND s.archived_at IS NULL
      JOIN teacher_assignments ta ON ta.class_id = a.class_id AND ta.skill = 'listening' AND ta.status = 'active' AND ta.is_core = 0
        AND NOT EXISTS (SELECT 1 FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = ta.user_id AND ur.status = 'active' AND r.key != 'teacher')
      JOIN attempt_skills k ON k.attempt_id = a.id AND k.skill = 'listening' AND k.required = 1 AND k.sit_status = 'scheduled'
      JOIN report_periods rp ON rp.id = k.planned_period_id AND rp.week_start < ?
     WHERE a.status = 'planned' AND a.lich_su = 0 AND a.o_cho_tu <= ?
       AND NOT EXISTS (SELECT 1 FROM assessment_scores sc WHERE sc.attempt_id = a.id AND sc.skill = 'listening' AND sc.band IS NOT NULL)
     ORDER BY a.id LIMIT 1`).get(TODAY, TODAY) as any;
  const gvKhac = (khac: number[]) => conn.prepare(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id AND r.key = 'teacher' JOIN users u ON u.id = ur.user_id AND u.status = 'active'
      WHERE ur.status = 'active' AND (ur.branch_id = ? OR ur.branch_id IS NULL) AND ur.user_id NOT IN (${khac.join(',')})
        AND NOT EXISTS (SELECT 1 FROM user_roles x JOIN roles y ON y.id = x.role_id WHERE x.user_id = ur.user_id AND x.status = 'active' AND y.key != 'teacher')
      ORDER BY ur.user_id LIMIT 1`).get(o.branch_id)?.id as number | undefined;
  const vai = (key: string) => conn.prepare(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id AND r.key = ? JOIN users u ON u.id = ur.user_id AND u.status = 'active'
      WHERE ur.status = 'active' AND (ur.branch_id = ? OR ur.branch_id IS NULL) ORDER BY ur.branch_id IS NULL, ur.user_id LIMIT 1`).get(key, o?.branch_id)?.id as number | undefined;
  if (!o) { check('N225 · seed', () => assert(false, 'seed: cần ô L FT chưa chấm, tuần thi trước hôm nay')); return; }
  const moi = gvKhac([o.gv])!;
  const ba = gvKhac([o.gv, moi])!;
  const head = vai('manager')!;
  const cx = vai('cx');
  const kn = 'listening';

  /** Đổi GV môn "Ngay hôm nay": GV cũ rời hẳn lớp, GV mới nhận từ hôm nay. */
  const doiGv = (tu: number, sang: number) => {
    conn.prepare(`UPDATE teacher_assignments SET status = 'ended', effective_to = ? WHERE class_id = ? AND user_id = ? AND status = 'active'`).run(TODAY, o.class_id, tu);
    conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?, ?, 'listening', 0, ?, 'active', ?)`)
      .run(sang, o.class_id, TODAY, new Date().toISOString());
    xoaNho();
  };
  const nguoiO = () => { xoaNho(); return scoreDebtCells(P.admin, TODAY, null, [o.class_id]).find((c: any) => c.attemptId === o.id && c.skill === kn)?.userId ?? null; };
  const lc = () => { xoaNho(); return luaChonCham([o.class_id], TODAY)(o.class_id, kn, o.tuan); };
  const cuaToiCv = (uid: number) => { xoaNho(); return !!listAttempts(loadPrincipal(uid), { classIds: [o.class_id], chiDangHoc: true, chiConO: true }).rows
    .find((r: any) => r.id === o.id)?.myPendingDetail?.some((x: any) => x.skill === kn); };
  const chuong = (uid: number) => conn.prepare(`SELECT COUNT(*) n FROM notifications WHERE user_id = ? AND dedup_key LIKE 'doi-cham:%' AND read_at IS NULL`).get(uid).n as number;
  const body = (theoDangDay: boolean, nguoiGiu: number | null, hoanTac = false) => ({ classId: o.class_id, kn, tuan: o.tuan, theoDangDay, nguoiGiu, ...(hoanTac ? { hoanTac } : {}) });

  await checkAsync('① lựa chọn chỉ có khi GV lúc thi ≠ GV đang dạy: chưa đổi GV · chưa thi → không; đổi "Ngay hôm nay" → GV lúc thi (mặc định) + GV đang dạy', async () => {
    const thuong = conn.prepare(`SELECT id FROM classes WHERE is_fast_track = 0 ORDER BY id LIMIT 1`).get().id;
    assert(monNhomCham(thuong, 'writing1') === 'writing' && monNhomCham(thuong, 'writing2') === 'writing', 'lớp thường: W1 / W2 gộp nhóm writing');
    assert(monNhomCham(o.class_id, 'writing1') === 'writing1' && monNhomCham(o.class_id, kn) === kn, 'FT: W1 / W2 phân công riêng, không gộp');
    await thu('n225a', () => {
      assert(lc() === null, 'chưa đổi GV: cùng một người, không có lựa chọn');
      doiGv(o.gv, moi);
      const l = lc();
      assert(l?.lucThi.userId === o.gv && l?.dangDay.userId === moi && l?.theoDangDay === false, `lựa chọn sai: ${JSON.stringify(l)}`);
      assert(nguoiO() === o.gv, 'mặc định N71 Q2: GV lúc thi giữ bài');
      assert(luaChonCham([o.class_id], TODAY)(o.class_id, kn, addDays(mondayOf(TODAY), 7)) === null, 'chưa thi: không có lựa chọn');
    });
  });

  await checkAsync('② đổi GV lần hai sau khi đã chuyển → bài theo GV mới nhất; người nhận nghỉ (không ai dạy) → bài về GV lúc thi', async () => {
    const chuyen = () => conn.prepare(`INSERT INTO doi_nguoi_cham (class_id, mon, tuan, tao_boi, tao_luc) VALUES (?, ?, ?, ?, ?)`).run(o.class_id, kn, o.tuan, o.gv, new Date().toISOString());
    await thu('n225e', () => {
      doiGv(o.gv, moi);
      chuyen();
      xoaNho();
      assert(nguoiO() === moi, 'đã chuyển: GV mới');
      conn.prepare(`UPDATE teacher_assignments SET status = 'ended', effective_to = ? WHERE class_id = ? AND user_id = ? AND status = 'active'`).run(TODAY, o.class_id, moi);
      conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?, ?, 'listening', 0, ?, 'active', ?)`)
        .run(ba, o.class_id, TODAY, new Date().toISOString());
      const l = lc();
      assert(nguoiO() === ba && l?.dangDay.userId === ba && l?.lucThi.userId === o.gv && l?.theoDangDay, `đổi GV lần hai: phải GV mới nhất ${ba} (được ${nguoiO()}, ${JSON.stringify(l)})`);
    });
    await thu('n225f', () => {
      doiGv(o.gv, moi);
      chuyen();
      conn.prepare(`UPDATE teacher_assignments SET status = 'ended', effective_to = ? WHERE class_id = ? AND user_id = ? AND status = 'active'`).run(TODAY, o.class_id, moi);
      conn.prepare(`UPDATE users SET status = 'deleted' WHERE id = ?`).run(moi);
      assert(nguoiO() === o.gv && lc() === null, `người nhận nghỉ, không ai dạy: bài về GV lúc thi (được ${nguoiO()})`);
    });
  });

  await checkAsync('D24c-11g (N401 ⑪) · Hoàn tác gỡ tin chưa đọc của đúng lượt vừa chuyển; tin cũ hơn về cùng nhóm bài còn nguyên', async () => {
    await thu('n225h', () => {
      doiGv(o.gv, moi);
      const h = loadPrincipal(head), tin = (uid: number) => conn.prepare(`SELECT title FROM notifications WHERE user_id = ? AND dedup_key LIKE 'doi-cham:%' ORDER BY id`).all(uid).map((n: any) => n.title) as string[];
      doiNguoiCham(h, body(true, o.gv)); xoaNho();
      doiNguoiCham(h, body(false, moi)); xoaNho();
      const cu = [moi, o.gv].map(tin);
      assert(cu.every((x) => x.length === 2), `dựng, mỗi lượt một tin: ${JSON.stringify(cu)}`);
      doiNguoiCham(h, body(true, o.gv)); xoaNho();
      doiNguoiCham(h, body(false, moi, true)); xoaNho();
      assert(JSON.stringify([moi, o.gv].map(tin)) === JSON.stringify(cu), `sau Hoàn tác: ${JSON.stringify([moi, o.gv].map(tin))}`);
    });
  });

  await checkAsync('③ Công việc: dòng chấm mang lựa chọn cho người bấm được; người thứ ba không có; Công việc · nợ điểm cùng số sau khi chuyển', async () => {
    await thu('n225g', () => {
      doiGv(o.gv, moi);
      const dong = (uid: number) => { xoaNho(); return (myWork(loadPrincipal(uid), {}).items as any[]).filter((x) => x.classId === o.class_id && x.doiCham); };
      const cua = dong(o.gv);
      const m = cua.flatMap((x) => x.doiCham).find((x: any) => x.kn === kn && x.tuan === o.tuan);
      assert(m?.lucThi?.id === o.gv && m?.dangDay?.id === moi && m?.theoDangDay === false, `dòng việc GV cũ thiếu lựa chọn: ${JSON.stringify(cua.map((x) => x.doiCham))}`);
      assert(!dong(ba).length, 'người thứ ba: không có lựa chọn');
      /* Xem "việc của GV" (việc dựng theo góc nhìn GV): ô đổi theo NGƯỜI XEM — Head có, CX chỉ thấy tên (N52; bấm thử 15/12 bắt lỗi CX thấy ô). */
      const cuaGvXem = (uid: number) => { xoaNho(); return (viecCuaNguoi(loadPrincipal(uid), o.gv).items as any[]).some((x) => x.classId === o.class_id && x.doiCham); };
      assert(cuaGvXem(head), 'Head xem việc GV: có ô đổi người chấm');
      if (cx) assert(!cuaGvXem(cx), 'CX xem việc GV: không có ô đổi người chấm');
      conn.prepare(`INSERT INTO doi_nguoi_cham (class_id, mon, tuan, tao_boi, tao_luc) VALUES (?, ?, ?, ?, ?)`).run(o.class_id, kn, o.tuan, o.gv, new Date().toISOString());
      for (const uid of [o.gv, moi]) {
        xoaNho();
        const no = scoreDebtCells(P.admin, TODAY, null, [o.class_id]).filter((c: any) => c.userId === uid).length;
        const cv = listAttempts(loadPrincipal(uid), { classIds: [o.class_id], chiDangHoc: true, chiConO: true }).rows.reduce((s: number, r: any) => s + (r.myPendingDetail ?? []).length, 0);
        assert(cv === no, `GV ${uid}: Công việc ${cv} ≠ nợ điểm ${no}`);
      }
      /* Sổ nghĩa vụ ô ĐÃ XONG: nhóm đã chuyển, GV đang dạy nhập → tính cho GV đang dạy; người khác nhập (vd Head) → giữ người lúc thi như cũ. */
      const nhap = (uid: number) => {
        conn.prepare(`DELETE FROM assessment_scores WHERE attempt_id = ? AND skill = ?`).run(o.id, kn);
        conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill, raw_score, band, entered_by, entered_at, nhap_dau_ngay) VALUES (?, ?, 30, 6.5, ?, ?, ?)`).run(o.id, kn, uid, `${TODAY}T03:00:00Z`, TODAY);
        xoaNho();
        return tinhBai(o.id).find((d: any) => d.kieu === kn);
      };
      let d = nhap(moi);
      assert(d?.xongLuc && d?.nguoi === moi, `sổ ô đã xong (GV đang dạy nhập): phải ${moi} (được ${d?.nguoi}, xong ${d?.xongLuc})`);
      d = nhap(head);
      assert(d?.nguoi === o.gv, `sổ ô đã xong (người khác nhập): giữ người lúc thi ${o.gv} (được ${d?.nguoi})`);
      conn.prepare(`DELETE FROM assessment_scores WHERE attempt_id = ? AND skill = ?`).run(o.id, kn);
      xoaNho();
      const cuaMoi = dong(moi).flatMap((x) => x.doiCham).find((x: any) => x.kn === kn && x.tuan === o.tuan);
      assert(cuaMoi?.theoDangDay === true, 'GV mới (đang giữ) thấy lựa chọn để trả lại');
    });
  });
  await checkAsync('⑦ tốc độ: POST đổi người chấm · /my-work người nhận có nhóm đã chuyển — trong trần (không lớn theo số bài)', async () => {
    await thu('n225h', () => {
      doiGv(o.gv, moi);
      const c0 = soCauSql();
      const r = chayTrongRequest('POST', () => doiNguoiCham(loadPrincipal(o.gv), body(true, o.gv)));
      const soPost = soCauSql() - c0;
      assert(r.theoDangDay === true, 'đổi được');
      xoaNho();
      const c1 = soCauSql();
      const mw = chayTrongRequest('GET', () => myWork(loadPrincipal(moi), {}));
      const soMw = soCauSql() - c1;
      console.log(`    (đo: POST /doi-nguoi-cham ${soPost} câu · /my-work người nhận ${soMw} câu)`);
      assert((mw.items as any[]).some((x) => x.doiCham?.some((m: any) => m.kn === kn && m.theoDangDay)), '/my-work người nhận: dòng có lựa chọn đã chuyển');
      assert(soPost <= TRAN_DOI_NGUOI_CHAM.post, `POST ${soPost} câu > trần ${TRAN_DOI_NGUOI_CHAM.post}`);
      assert(soMw <= TRAN_DOI_NGUOI_CHAM.myWork, `/my-work ${soMw} câu > trần ${TRAN_DOI_NGUOI_CHAM.myWork}`);
    });
  });
  await checkAsync('⑧ chuyển MỘT PHẦN (PTA rà ảnh 15/12): GV giữ L + môn khác, chuyển riêng L → việc GV cũ còn môn kia (cùng key), L sang GV mới; GV mới trả L → GV cũ lại đủ môn, một dòng', async () => {
    await thu('n225i', () => {
      /* Môn thứ hai của cùng nhóm bài (tuần thi, lớp) chưa chấm — GV lúc thi dạy luôn môn đó từ trước (không đổi GV môn này → không có lựa chọn). */
      const k2 = conn.prepare(`SELECT k.skill FROM attempt_skills k JOIN assessment_attempts a ON a.id = k.attempt_id JOIN report_periods rp ON rp.id = k.planned_period_id
          WHERE a.class_id = ? AND rp.week_start = ? AND k.skill NOT IN ('listening', 'speaking') AND k.required = 1 AND k.sit_status = 'scheduled'
            AND NOT EXISTS (SELECT 1 FROM assessment_scores sc WHERE sc.attempt_id = k.attempt_id AND sc.skill = k.skill AND sc.band IS NOT NULL)
          ORDER BY k.skill LIMIT 1`).get(o.class_id, o.tuan)?.skill as string | undefined;
      assert(k2, 'seed: cần môn thứ hai chưa chấm cùng tuần thi');
      conn.prepare(`UPDATE teacher_assignments SET status = 'ended', effective_to = ? WHERE class_id = ? AND skill = ? AND status = 'active'`).run(TODAY, o.class_id, k2);
      conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?, ?, ?, 0, '2000-01-01', 'active', ?)`)
        .run(o.gv, o.class_id, k2, new Date().toISOString());
      doiGv(o.gv, moi);
      const viec = (uid: number) => { xoaNho(); return (myWork(loadPrincipal(uid), {}).items as any[]).filter((x) => x.group === 'score' && x.classId === o.class_id && x.tuanThi === o.tuan); };
      const truoc = viec(o.gv);
      assert(truoc.length === 1 && truoc[0].kns.includes(kn) && truoc[0].kns.includes(k2), `trước: một dòng có ${kn} + ${k2} (được ${JSON.stringify(truoc.map((x) => x.kns))})`);
      doiNguoiCham(loadPrincipal(o.gv), body(true, o.gv));
      const cu = viec(o.gv), moiV = viec(moi);
      assert(cu.length === 1 && cu[0].key === truoc[0].key && !cu[0].kns.includes(kn) && cu[0].kns.includes(k2) && cu[0].ownerId === o.gv,
        `sau chuyển L: việc GV cũ còn ${k2}, bỏ ${kn}, cùng key (được ${JSON.stringify(cu.map((x) => [x.key, x.kns, x.ownerId]))})`);
      assert(!cu[0].doiCham?.length, 'việc GV cũ: không còn nhóm L (không đứng tên hai người)');
      assert(moiV.length === 1 && moiV[0].ownerId === moi && JSON.stringify(moiV[0].kns) === JSON.stringify([kn]) && moiV[0].doiCham?.some((m: any) => m.kn === kn && m.theoDangDay),
        `việc GV mới: chỉ ${kn}, có lựa chọn trả lại (được ${JSON.stringify(moiV.map((x) => [x.kns, x.ownerId, x.doiCham]))})`);
      /* Kiểm ngược: GV mới trả L về GV lúc thi. */
      doiNguoiCham(loadPrincipal(moi), body(false, moi));
      const lai = viec(o.gv);
      assert(lai.length === 1 && lai[0].key === truoc[0].key && lai[0].kns.includes(kn) && lai[0].kns.includes(k2) && lai[0].ownerId === o.gv,
        `trả lại: GV cũ một dòng đủ ${kn} + ${k2} (được ${JSON.stringify(lai.map((x) => [x.key, x.kns]))})`);
      assert(!viec(moi).length, 'trả lại: GV mới hết việc chấm của nhóm');
    });
  });
  /* API thật: máy chủ cuộn lại giao dịch bỏ dở ở đầu mỗi request (kể cả SAVEPOINT) → các ca API chạy CUỐI, tuần tự, trên bản chép DB gốc của tệp (DOC_LAP). */
  await checkAsync('④ đổi qua lại qua API: GV cũ chuyển → việc / nợ / Lịch Test / sổ / quyền nhập theo GV mới, chuông người nhận; Hoàn tác về GV cũ, chuông chưa đọc gỡ', async () => {
    {
      doiGv(o.gv, moi);
      await voiMayChu(async (goi) => {
        let r = await goi(o.gv, body(true, moi));
        assert(r.status === 409, `người giữ lệch phải 409 (được ${r.status})`);
        r = await goi(o.gv, { ...body(true, o.gv), tuan: 'x' });
        assert(r.status === 400, `tuần sai dạng phải 400 (được ${r.status})`);
        r = await goi(o.gv, body(true, o.gv));
        assert(r.status === 200, `GV cũ chuyển phải 200 (được ${r.status} ${JSON.stringify(r.body)})`);
        assert(r.body?.theoDangDay === true && r.body?.dangDay?.id === moi && r.body?.lucThi?.id === o.gv, `trả về sai: ${JSON.stringify(r.body)}`);
        assert(nguoiO() === moi, 'nợ điểm: ô phải của GV mới');
        assert(cuaToiCv(moi) && !cuaToiCv(o.gv), 'Công việc: việc rời GV cũ, vào GV mới');
        const cu = loadPrincipal(o.gv), gvMoi = loadPrincipal(moi);
        assert(scoreEditPath(cu, o.class_id, kn, { lich_su: 0, kind: 'mock', id: o.id }) === null, 'GV cũ hết quyền nhập ô đã chuyển');
        assert(scoreEditPath(gvMoi, o.class_id, kn, { lich_su: 0, kind: 'mock', id: o.id }) === 'assigned', 'GV mới nhập được');
        assert(tinhBai(o.id).find((d: any) => d.kieu === kn)?.nguoi === moi, 'sổ nghĩa vụ: ô chưa xong của GV mới');
        const kp = conn.prepare(`SELECT id FROM report_periods WHERE week_start = ?`).get(o.tuan).id;
        xoaNho();
        assert((canCham.lichTest(gvMoi, kp, null, TODAY, {}).lop.find((l: any) => l.classId === o.class_id)?.conBaiCuaToi ?? 0) > 0, 'Lịch Test GV mới: thiếu bài đã chuyển');
        assert(chuong(moi) === 1 && chuong(o.gv) === 0, `chuông: GV mới 1, người bấm 0 (được ${chuong(moi)}, ${chuong(o.gv)})`);
        const nk = conn.prepare(`SELECT COUNT(*) n FROM audit_logs WHERE action = 'doi_nguoi_cham.doi' AND actor_user_id = ?`).get(o.gv).n;
        assert(nk === 1, `nhật ký đổi: ${nk}`);
        /* Hoàn tác (toast của người bấm): GV cũ đưa nhóm về GV lúc thi. */
        r = await goi(o.gv, body(false, moi, true));
        assert(r.status === 200 && r.body?.theoDangDay === false, `Hoàn tác phải 200 (được ${r.status} ${JSON.stringify(r.body)})`);
        assert(nguoiO() === o.gv && cuaToiCv(o.gv) && !cuaToiCv(moi), 'Hoàn tác: bài về GV cũ');
        assert(chuong(moi) === 0, 'Hoàn tác: chuông chưa đọc của GV mới gỡ');
        assert(conn.prepare(`SELECT COUNT(*) n FROM audit_logs WHERE action = 'doi_nguoi_cham.hoan_tac'`).get().n === 1, 'nhật ký Hoàn tác');
        /* GV mới (đang dạy, không giữ) KHÔNG tự kéo bài về mình — chỉ Hoàn tác của chính lần đổi. */
        r = await goi(moi, body(true, o.gv));
        assert(r.status === 403, `GV đang dạy không giữ bài kéo về mình phải 403 (được ${r.status})`);
        /* Bấm lại cùng chiều (đã theo GV lúc thi) → không đổi gì, trả lựa chọn hiện tại. */
        r = await goi(o.gv, body(false, o.gv));
        assert(r.status === 200 && r.body?.theoDangDay === false, `bấm lại cùng chiều: ${r.status}`);
      });
    }
  });

  await checkAsync('⑤ ai bấm được: người thứ ba 403 · Head chi nhánh 200 (chuông người nhận + người bị chuyển) · CX chỉ xem 403 (N52)', async () => {
    {
      await voiMayChu(async (goi) => {
        let r = await goi(ba, body(true, o.gv));
        assert(r.status === 403, `người thứ ba phải 403 (được ${r.status})`);
        r = await goi(ba, body(false, moi, true));
        assert(r.status === 403, `người thứ ba "Hoàn tác" phải 403 (được ${r.status})`);
        r = await goi(head, body(true, o.gv));
        assert(r.status === 200, `Head phải 200 (được ${r.status} ${JSON.stringify(r.body)})`);
        assert(nguoiO() === moi, 'Head chuyển: ô của GV mới');
        assert(chuong(moi) === 1 && chuong(o.gv) === 1, `Head bấm: chuông GV mới + GV cũ (được ${chuong(moi)}, ${chuong(o.gv)})`);
        /* Hai người cùng bấm: GV cũ còn màn cũ (người giữ = mình) → 409. */
        r = await goi(o.gv, body(true, o.gv));
        assert(r.status === 409, `màn cũ phải 409 (được ${r.status})`);
        r = await goi(head, body(false, moi));
        assert(r.status === 200 && nguoiO() === o.gv, 'Head đưa về GV lúc thi');
        if (cx) {
          r = await goi(cx, body(true, o.gv));
          assert(r.status === 403, `CX chỉ xem người chấm (N52) — phải 403 (được ${r.status})`);
        }
      });
    }
  });

  await checkAsync('⑥ nhóm không còn bài chưa chấm / không có lựa chọn → 409; lớp không có → 404', async () => {
    {
      await voiMayChu(async (goi) => {
        let r: any;
        /* Chấm hết ô L chưa chấm của nhóm → không còn gì để chuyển. */
        conn.prepare(`UPDATE attempt_skills SET planned_period_id = (SELECT id FROM report_periods WHERE week_start = ?) WHERE skill = 'listening' AND planned_period_id = (SELECT id FROM report_periods WHERE week_start = ?)
            AND attempt_id IN (SELECT id FROM assessment_attempts WHERE class_id = ?)`).run(addDays(mondayOf(TODAY), 14), o.tuan, o.class_id);
        capNhatConOCho(conn.prepare(`SELECT id FROM assessment_attempts WHERE class_id = ?`).all(o.class_id).map((x: any) => x.id));
        r = await goi(o.gv, body(true, o.gv));
        assert(r.status === 409, `nhóm hết bài chưa chấm phải 409 (được ${r.status})`);
        r = await goi(o.gv, { ...body(true, o.gv), classId: 99999999 });
        assert(r.status === 404, `lớp không có phải 404 (được ${r.status})`);
      });
    }
  });

}
