/**
 * Đợt 7 (22/12, N287 ③ phần còn lại): giao / theo dõi được BẤT KÌ AI ở mọi loại việc — dòng nhắc MT có khuôn (Theo dõi · Mô tả · Nhật ký), Nhập điểm giao bất kì ai,
 * Nhập MT cũ, Bình luận Theo dõi BC đợt. Mỗi ca ghi trong một giao dịch rồi cuộn lại (`thu`).
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot7Tests(t: YThucTestKit) {
  const { check, assert, conn, P } = t as any;
  console.log('\nĐợt 7 · giao / theo dõi bất kì ai (phần còn lại)');
  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const ma = (fn: () => unknown): number => { try { fn(); return 200; } catch (e: any) { if (e?.status) return e.status; throw e; } };
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const td: any = await import('../worklist/theoDoiViec.ts');
  const bl: any = await import('../worklist/binhLuan.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const { headCua } = await import('../worklist/nguoiNhan.ts');
  let so = 0;
  const taiKhoan = (ten: string, role: string, cn: string) => loadPrincipal(accounts.createAccount(P.admin, {
    email: `dot7.${ten}.${++so}${accounts.EMAIL_SUFFIX}`, password: `matkhau-dot7-${ten}`, fullName: `DOT7 ${ten.toUpperCase()} ${so}`, roles: [{ role, branches: [cn] }],
  }).userId as number);

  /* ---------------------------------------------------------------- Việc 1 · dòng nhắc MT có khuôn */
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const lop = mot(`SELECT id FROM classes WHERE code = 'MB FT 101'`).id as number;
  const viecMt = (key: string) => { xoaNho(); return (mw.myWork(P.mbManager, { nguoi: 'tat-ca', chiNhom: new Set(['missing_data']) }).items as any[]).find((x) => x.key === key); };
  /* Một MT chưa thi có tuần (≥ tuần này) của HV đang học MB FT 101 — nền dựng dòng MT (như phép kiểm MT-QUA-THI). */
  const mtCo = () => mot(`SELECT a.id AS aid, a.cycle_id AS cy, a.student_id AS sid, rp.week_start AS w, rp.id AS per,
        (SELECT k.skill FROM attempt_skills k WHERE k.attempt_id = a.id AND k.required = 1 AND k.sit_status != 'cancelled' ORDER BY k.skill LIMIT 1) AS kn
      FROM assessment_attempts a JOIN report_periods rp ON rp.id = a.planned_period_id JOIN learning_cycles lc ON lc.id = a.cycle_id JOIN students s ON s.id = a.student_id
     WHERE a.class_id = ? AND a.kind = 'mock' AND a.status = 'planned' AND a.lich_su = 0 AND lc.route IS NOT NULL AND lc.status = 'active' AND s.status = 'active' AND s.archived_at IS NULL
       AND EXISTS (SELECT 1 FROM attempt_skills k WHERE k.attempt_id = a.id AND k.required = 1 AND k.sit_status != 'cancelled')
       AND EXISTS (SELECT 1 FROM assessment_attempts b WHERE b.cycle_id = a.cycle_id AND b.id != a.id AND b.kind = 'mock' AND b.status = 'planned')
     ORDER BY rp.week_start DESC, a.id LIMIT 1`, lop);
  /** Dựng một dòng của loại (trong giao dịch của ca) → khoá + lộ trình mong đợi; `mo` = dòng có ở Công việc của Head. */
  const DUNG: Record<string, () => { key: string; cy: number | null; mo: boolean }> = {
    mt_cu: () => ({ key: `lich-su:${mot(`SELECT id FROM classes WHERE id IN (SELECT class_id FROM assessment_attempts WHERE lich_su = 1) ORDER BY id LIMIT 1`)?.id ?? 3}`, cy: null, mo: true }),
    mt_thi: () => {
      const a = mtCo();
      conn.prepare(`UPDATE learning_cycles SET exam_date = date(?, '-1 day'), thi_that_ngay = NULL, thi_that_khong_thi = 0, outcome_score = NULL WHERE id = ?`).run(a.w, a.cy);
      return { key: `mt-thi:${a.cy}`, cy: a.cy, mo: true };
    },
    xep_lai_vang: () => {
      const a = mtCo();
      conn.prepare(`UPDATE attempt_skills SET planned_period_id = NULL, absence_move_count = 1, sit_status = 'scheduled' WHERE attempt_id = ? AND skill = ?`).run(a.aid, a.kn);
      return { key: `xep-lai-vang:${a.aid}:${a.kn}`, cy: a.cy, mo: true };
    },
    mt_trung: () => {
      const a = mtCo();
      const b = mot(`SELECT id FROM assessment_attempts WHERE cycle_id = ? AND id != ? AND kind = 'mock' AND status = 'planned' ORDER BY id LIMIT 1`, a.cy, a.aid).id;
      conn.prepare(`UPDATE attempt_skills SET planned_period_id = ? WHERE attempt_id = ? AND required = 1`).run(a.per, b);
      return { key: `mt-trung:${a.sid}:${a.w}`, cy: a.cy, mo: true };
    },
    /* Nhập dự kiến thi: dòng đã xong (không còn ở Công việc) — panel mở từ Đang theo dõi vẫn có lộ trình (K8). */
    du_kien_thi: () => {
      const iv = mot(`SELECT iv.id, a.cycle_id AS cy FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id JOIN assessment_attempts a ON a.id = sc.attempt_id
          WHERE a.cycle_id IS NOT NULL ORDER BY iv.id LIMIT 1`);
      return { key: `moc:${iv.id}`, cy: iv.cy, mo: false };
    },
  };

  check('Dot7-1 · dòng nhắc MT (5 loại): Head thêm người theo dõi chi nhánh khác → người đó thấy ở Đang theo dõi (mở panel của việc), khuôn chỉ xem, sửa Mô tả 403; người ngoài 403', () => {
    for (const [loai, dung] of Object.entries(DUNG)) thu(() => {
      const { key, cy, mo } = dung();
      const it = viecMt(key);
      assert(!mo || it, `${loai}: dựng xong mà Head không có dòng ${key}`);
      const head = P.mbManager;
      const xa = taiKhoan(`td${loai}`, 'teacher', 'CP'), ngoai = taiKhoan(`ng${loai}`, 'teacher', 'CP');
      const k0 = td.docKhoiKhoa(head, loai, key);
      assert(k0.coTheSuaTheoDoi && k0.coTheSuaMoTa && !k0.theoDoi.length && k0.ghiDe?.coThe === true, `${loai}: khuôn của Head sai: ${JSON.stringify(k0)}`);
      assert(ma(() => td.docKhoiKhoa(ngoai, loai, key)) === 403, `${loai}: người ngoài đọc được khuôn`);
      td.themTheoDoiKhoa(head, loai, key, { userIds: [xa.userId] });
      xoaNho();
      const kx = td.docKhoiKhoa(xa, loai, key);
      assert(!kx.coTheSuaMoTa && !kx.coTheSuaTheoDoi && kx.ghiDe?.coThe === false && kx.theoDoi.some((x: any) => x.id === xa.userId), `${loai}: người theo dõi phải chỉ xem: ${JSON.stringify(kx)}`);
      assert(ma(() => td.suaMoTaKhoa(xa, loai, key, { moTa: 'x', moTaCu: null })) === 403, `${loai}: người theo dõi sửa được Mô tả`);
      assert(ma(() => td.themTheoDoiKhoa(xa, loai, key, { userIds: [ngoai.userId] })) === 403, `${loai}: người theo dõi thêm được người khác`);
      const d = (td.nhomTheoDoiViec(xa) as any[]).flatMap((g) => [...g.mo, ...g.vuaXong]).find((x: any) => x.khoa === key);
      assert(d && d.loai === loai && d.tieuDe && d.trangThai === (mo ? 'mo' : 'xong'), `${loai}: Đang theo dõi sai: ${JSON.stringify(d)}`);
      /* Panel của việc mở từ Đang theo dõi: dòng Công việc của việc (Lịch MT cần lộ trình; Nhập MT cũ cần lớp). */
      assert(d.viec?.key === key && d.viec.group === 'missing_data' && d.viec.mine === false && (loai === 'mt_cu' ? !!d.viec.classId : d.viec.cycleId === cy && d.studentId),
        `${loai}: Đang theo dõi thiếu dòng việc để mở panel: ${JSON.stringify(d)}`);
      if (loai !== 'mt_cu') assert(!d.tieuDe.includes(d.studentName), `${loai}: tên việc lưu kèm tên HV: ${d.tieuDe}`);
      td.suaMoTaKhoa(head, loai, key, { moTa: 'Ghi chú Đợt 7', moTaCu: null });
      xoaNho();
      assert(td.docKhoiKhoa(xa, loai, key).moTa?.noiDung === 'Ghi chú Đợt 7', `${loai}: người theo dõi không thấy Mô tả`);
    });
  });

  /* ---------------------------------------------------------------- Việc 2 · giao Nhập điểm cho bất kì ai */
  const att: any = await import('../fasttrack/attempts.ts');
  const gd: any = await import('../worklist/ghiDe.ts');
  const sd: any = await import('../worklist/scoreDebt.ts');
  const perm: any = await import('../permissions.ts');
  const cham: any = await import('../cham/canCham.ts');
  const dl: any = await import('../cham/diemTheoLuot.ts');
  const rg: any = await import('../normal/regular.ts');
  const mv: any = await import('../worklist/moViec.ts');
  const { demoToday } = await import('../demoConfig.ts');
  const KHOA_CHAM = /^score:(\d+)\|([a-z0-9_]+)\|p(\d+)\|u(\d+)$/;

  check('Dot7-2 · Head giao Nhập điểm cho GV chi nhánh khác → GV đó nhập đúng ô của việc (lớp · bài · tuần), ô khác 403; người giữ theo luật vẫn nhập; Nợ điểm thuộc người được giao; Hoàn tác về như cũ', () => thu(() => {
    const today = demoToday();
    const head = P.mbManager;
    xoaNho();
    const ds = (mw.myWork(head, { nguoi: 'tat-ca', chiNhom: new Set(['score']) }).items as any[]).flatMap((x) => [x, ...(x.con ?? [])]);
    const it = ds.find((x) => KHOA_CHAM.test(x.key) && Number(KHOA_CHAM.exec(x.key)![4]) > 0);
    assert(it, 'seed: cần một việc Nhập điểm có người giữ (khoá theo đợt)');
    const [, cid, kind, per, u] = KHOA_CHAM.exec(it.key)!.map((x, i) => (i === 2 ? x : Number(x))) as any[];
    const tuan = String(mot('SELECT week_start AS w FROM report_periods WHERE id = ?', per).w).slice(0, 10);
    const loaiLuot = (aid: number) => mot('SELECT kind FROM assessment_attempts WHERE id = ?', aid).kind ?? 'mock';
    const oViec = () => (sd.noDiemKemTuan(head, today, [cid]) as any[]).filter((c) => !c.chamCheo && c.tuanThi?.slice(0, 10) === tuan && loaiLuot(c.attemptId) === kind);
    const truoc = new Map(oViec().map((c) => [`${c.attemptId}|${c.skill}`, c.userId]));
    const o = oViec().find((c) => c.userId === u);
    assert(o, `seed: việc ${it.key} không có ô nợ`);
    const khac = (sd.scoreDebtCells(head, today, null) as any[]).find((c) => !c.chamCheo && c.classId !== cid);
    assert(khac, 'seed: cần một ô nợ ở lớp khác');
    const luat = loadPrincipal(u);
    const xa = taiKhoan('giaocham', 'teacher', 'CP'), la = taiKhoan('lacham7', 'teacher', 'CP');
    const quyen = (q: any, c: any) => perm.scoreEditPath(q, c.classId, c.skill, { lich_su: 0, kind: loaiLuot(c.attemptId), id: c.attemptId });
    assert(quyen(xa, o) === null, 'trước khi giao: GV chi nhánh khác không nhập được');
    assert(quyen(luat, o) !== null, 'seed: người giữ theo luật nhập được');
    /* Hộp đổi người: Head mở được; GV không. */
    assert(gd.xemHopGhiDe(head, 'cham', it.key).tieuDe, 'Head mở hộp đổi người Nhập điểm');
    assert(ma(() => gd.doiGhiDe(luat, 'cham', { khoa: it.key, userId: xa.userId, phuTrachCu: null })) === 403, 'GV tự giao việc Nhập điểm: 403');
    assert(ma(() => gd.doiGhiDe(head, 'cham', { khoa: `score:${cid}|${kind}|p${per}|u${u}|cc`, userId: xa.userId, phuTrachCu: null })) === 400, 'khoá chấm chéo: 400');
    gd.doiGhiDe(head, 'cham', { khoa: it.key, userId: xa.userId, phuTrachCu: null });
    xoaNho();
    assert(quyen(xa, o) === 'assigned', 'người được giao nhập được ô của việc');
    assert(quyen(xa, khac) === null, 'người được giao không nhập ô lớp khác');
    assert(quyen(luat, o) !== null, 'người giữ theo luật vẫn nhập được (N225)');
    assert(quyen(la, o) === null, 'người không liên quan: không nhập được');
    /* Lưới tuần của việc: người được giao đọc được, ô của việc sửa được. */
    const luoi = cham.chamSheet(xa, cid, { periodId: per, kind }) as any;
    const hang = ((luoi.ft ?? luoi.thuong)?.rows ?? []) as any[];
    const oLuoi = hang.flatMap((r) => (r.cells ?? r.skills ?? []).map((x: any) => ({ ...x, attemptId: x.attemptId ?? r.attemptId }))).find((x: any) => x.attemptId === o.attemptId && x.skill === o.skill);
    assert(!luoi.ft || oLuoi?.canEdit === true, `lưới: ô của việc phải sửa được: ${JSON.stringify(oLuoi)}`);
    /* Ghi thật một ô. */
    const ghi = luoi.ft ? { band: 6 } : { rawScore: 10 };
    assert(ma(() => att.saveScore(xa, o.attemptId, o.skill, ghi)) === 200, 'người được giao lưu điểm được');
    assert(ma(() => att.saveScore(xa, khac.attemptId, khac.skill, ghi)) === 403, 'ô lớp khác: 403');
    xoaNho();
    /* Nợ điểm: ô còn lại của việc thuộc người được giao, không còn ô nào của người giữ theo luật ở việc này. */
    const sau = oViec();
    assert(sau.every((c) => c.userId !== u) && sau.some((c) => c.userId === xa.userId) === (sau.length > 0), `Nợ điểm phải thuộc người được giao: ${JSON.stringify(sau)}`);
    /* Công việc: người được giao có dòng, người theo luật không còn. */
    const cv = (q: any) => (mw.myWork(q, {}).items as any[]).flatMap((x) => [x, ...(x.con ?? [])]).some((x) => x.key === it.key);
    if (sau.length) assert(cv(xa) && !cv(luat), 'Công việc: dòng thuộc người được giao');
    /* Bấm thử Đợt 7: chuông người được giao mở đúng việc (`?viec=` khoá) + mã lớp; hộp đổi người biết người theo luật ("Về mặc định" vẽ lại tên ngay). */
    const tin = mot(`SELECT title, duong FROM notifications WHERE user_id = ? AND kind = 'giao_viec' ORDER BY id DESC LIMIT 1`, xa.userId);
    const maLop = mot('SELECT code FROM classes WHERE id = ?', cid).code;
    assert(tin?.duong === `/cong-viec?viec=${encodeURIComponent(it.key)}` && String(tin.title).includes(maLop), `chuông mở đúng việc + mã lớp: ${JSON.stringify(tin)}`);
    assert(gd.xemHopGhiDe(head, 'cham', it.key).macDinh?.id === u, 'hộp đổi người: người theo luật (Về mặc định)');
    /* Bấm thử Đợt 7: người được giao nhập hết ô → việc xong; Head mở lại theo khoá ra đúng việc của người được giao (không ra việc cũ của người theo luật). */
    const cuaXa = sau.filter((c) => c.userId === xa.userId);
    let du = cuaXa.length > 0;
    for (const c of cuaXa) if (ma(() => att.saveScore(xa, c.attemptId, c.skill, luoi.ft ? { band: 6 } : { rawScore: 10 })) !== 200) du = false;
    xoaNho();
    assert(du && !oViec().some((c) => c.userId === xa.userId), 'người được giao nhập hết ô của việc');
    {
      const r = mv.moViecTheoKhoa(head, it.key);
      assert(r.key === it.key && r.xong && r.owner === xa.fullName, `mở lại việc đã xong: đúng người được giao: ${JSON.stringify({ key: r.key, xong: r.xong, owner: r.owner })}`);
      assert(mv.moViecTheoKhoa(luat, it.key).owner === xa.fullName, 'người theo luật mở link cũ: việc đã xong của người được giao');
      assert(ma(() => mv.moViecTheoKhoa(la, it.key)) === 403, 'người ngoài mở việc đã xong: 403');
    }
    /* Hoàn tác: về người theo luật. */
    gd.doiGhiDe(head, 'cham', { khoa: it.key, userId: null, phuTrachCu: xa.userId });
    xoaNho();
    assert(quyen(xa, o) === null, 'Hoàn tác: người được giao hết quyền');
    assert(oViec().every((c) => truoc.get(`${c.attemptId}|${c.skill}`) === c.userId), 'Hoàn tác: Nợ điểm về người theo luật');
  }));

  check('Dot7-2b · Theo dõi Nhập điểm: Head thêm người theo dõi chi nhánh khác → người đó thấy ở Đang theo dõi, mở lưới tuần của việc chỉ xem (không ô nào sửa được, lưu 403); người ngoài 403', () => thu(() => {
    const today = demoToday();
    const moc30 = new Date(Date.parse(today) - 30 * 86_400_000).toISOString().slice(0, 10);
    const head = P.mbManager;
    xoaNho();
    const it = (mw.myWork(head, { nguoi: 'tat-ca', chiNhom: new Set(['score']) }).items as any[]).flatMap((x) => [x, ...(x.con ?? [])])
      .find((x) => KHOA_CHAM.test(x.key) && Number(KHOA_CHAM.exec(x.key)![4]) > 0 && (!x.due || x.due >= moc30));   // N81: quá hạn > 30 ngày không hiện ở Đang theo dõi
    assert(it, 'seed: cần một việc Nhập điểm có người giữ, chưa quá hạn 30 ngày');
    const [, cid, kind, per] = KHOA_CHAM.exec(it.key)!.map((x, i) => (i === 2 ? x : Number(x))) as any[];
    const o = (sd.noDiemKemTuan(head, today, [cid]) as any[]).find((c) => !c.chamCheo);
    assert(o, 'seed: lớp của việc không có ô nợ');
    const xem = taiKhoan('tdcham7', 'teacher', 'CP'), ngoai = taiKhoan('ngcham7', 'teacher', 'CP');
    assert(ma(() => cham.chamSheet(ngoai, cid, { periodId: per, kind })) === 403, 'người ngoài mở được lưới');
    td.themTheoDoiViec(head, 'cham', it.key, { userIds: [xem.userId] });
    xoaNho();
    const d = (td.nhomTheoDoiViec(xem) as any[]).flatMap((g) => [...g.mo, ...g.vuaXong]).find((x: any) => x.khoa === it.key);
    assert(d && d.loai === 'cham', `Đang theo dõi thiếu việc Nhập điểm ${it.key}: ${JSON.stringify(d)}`);
    const luoi = cham.chamSheet(xem, cid, { periodId: per, kind }) as any;
    const bang = luoi.ft ?? luoi.thuong;
    assert(bang?.rows?.length, 'người theo dõi phải thấy lưới tuần của việc');
    const sua = JSON.stringify(bang).match(/"canEdit(?:[A-Za-z]*)?":true/g);
    assert(!sua, `người theo dõi: lưới phải chỉ xem, thấy ${sua?.length} ô sửa được`);
    assert(perm.scoreEditPath(xem, cid, o.skill, { lich_su: 0, kind, id: o.attemptId }) === null, 'người theo dõi: không có quyền nhập');
    assert(ma(() => att.saveScore(xem, o.attemptId, o.skill, luoi.ft ? { band: 6 } : { rawScore: 10 })) === 403, 'người theo dõi lưu điểm: 403');
    assert(ma(() => cham.chamSheet(ngoai, cid, { periodId: per, kind })) === 403, 'sau khi thêm theo dõi: người ngoài vẫn 403');
    /* Giao việc cho người khác → dòng Đang theo dõi + panel ghi Phụ trách là người được giao. */
    const nhan = taiKhoan('nhancham7', 'teacher', 'CP');
    gd.doiGhiDe(head, 'cham', { khoa: it.key, userId: nhan.userId, phuTrachCu: null });
    xoaNho();
    const d2 = (td.nhomTheoDoiViec(xem) as any[]).flatMap((g) => [...g.mo, ...g.vuaXong]).find((x: any) => x.khoa === it.key);
    assert(d2?.phuTrach === nhan.fullName && d2?.viec?.owner === nhan.fullName, `Đang theo dõi: Phụ trách phải là người được giao: ${JSON.stringify({ pt: d2?.phuTrach, owner: d2?.viec?.owner })}`);
  }));

  /** Việc Nhập điểm (khoá theo đợt) ở "Tất cả" của Head, lọc thêm theo `loc` → khoá tách + ô nợ của việc (không chấm chéo, đúng tuần, đúng loại bài). */
  const viecCham = (head: any, loc: (it: any, cid: number, kind: string) => boolean) => {
    xoaNho();
    const ds = (mw.myWork(head, { nguoi: 'tat-ca', chiNhom: new Set(['score']) }).items as any[]).flatMap((x) => [x, ...(x.con ?? [])]);
    const it = ds.find((x) => { const k = KHOA_CHAM.exec(x.key); return k && loc(x, Number(k[1]), k[2]); });
    if (!it) return null;
    const [, cid, kind, per, u] = KHOA_CHAM.exec(it.key)!.map((x, i) => (i === 2 ? x : Number(x))) as any[];
    const tuan = String(mot('SELECT week_start AS w FROM report_periods WHERE id = ?', per).w).slice(0, 10);
    const oViec = () => (sd.noDiemKemTuan(head, demoToday(), [cid]) as any[])
      .filter((c) => !c.chamCheo && c.tuanThi?.slice(0, 10) === tuan && (mot('SELECT kind FROM assessment_attempts WHERE id = ?', c.attemptId).kind ?? 'mock') === kind);
    return { it, cid, kind, per, u, oViec };
  };

  check('Dot7-2c · môn CHƯA phân công: Head giao việc Nhập điểm (khoá u{Head}) cho GV chi nhánh khác → GV đó nhập được ô, Nợ điểm thuộc GV đó; người ngoài 403', () => thu(() => {
    const head = P.mbManager;
    const goc = viecCham(head, (x, _c, k) => Number(KHOA_CHAM.exec(x.key)![4]) > 0 && k === 'mock');
    assert(goc, 'seed: cần một việc Nhập điểm Mock có người giữ');
    const o0 = goc!.oViec()[0];
    assert(o0, 'seed: việc không có ô nợ');
    /* Bỏ mọi phân công môn đó ở lớp → môn chưa phân công: dòng "Tất cả" đứng tên Head chi nhánh. */
    conn.prepare('DELETE FROM teacher_assignments WHERE class_id = ? AND skill = ?').run(goc!.cid, o0.skill);
    const h = headCua(mot('SELECT branch_id AS b FROM classes WHERE id = ?', goc!.cid).b);
    const v = viecCham(head, (x, c, k) => c === goc!.cid && k === 'mock' && x.key.endsWith(`|p${goc!.per}|u${h}`));
    assert(v, `môn chưa phân công phải ra việc khoá u{Head} (${h}) ở lớp ${goc!.cid}`);
    const o = v!.oViec().find((c) => c.skill === o0.skill);
    assert(o, 'ô của môn chưa phân công phải còn trong Nợ điểm');
    const xa = taiKhoan('chuapc7', 'teacher', 'CP'), la = taiKhoan('chuapcla7', 'teacher', 'CP');
    const quyen = (q: any) => perm.scoreEditPath(q, o.classId, o.skill, { lich_su: 0, kind: 'mock', id: o.attemptId });
    assert(quyen(xa) === null, 'trước khi giao: không nhập được');
    gd.doiGhiDe(head, 'cham', { khoa: v!.it.key, userId: xa.userId, phuTrachCu: null });
    xoaNho();
    assert(quyen(xa) === 'assigned', 'người được giao nhập được ô môn chưa phân công');
    assert(quyen(la) === null, 'người không liên quan: không nhập được');
    assert(v!.oViec().filter((c) => c.skill === o0.skill).every((c) => c.userId === xa.userId), `Nợ điểm môn chưa phân công phải thuộc người được giao: ${JSON.stringify(v!.oViec())}`);
    assert(ma(() => att.saveScore(xa, o.attemptId, o.skill, { band: 6 })) === 200, 'người được giao lưu điểm được');
  }));

  check('Dot7-2d · lớp THƯỜNG: Head giao việc Nhập điểm (Progress / Final…) cho GV chi nhánh khác → GV đó lưu được điểm lớp thường (trước giao 403); người ngoài 403', () => thu(() => {
    const head = P.mbManager;
    const v = viecCham(head, (x, _c, k) => Number(KHOA_CHAM.exec(x.key)![4]) > 0 && k !== 'mock' && k !== 'mt0');
    assert(v, 'seed: cần một việc Nhập điểm lớp thường có người giữ');
    const o = v!.oViec().find((c) => sd.laNguoiGiuO({ userId: v!.u }, v!.cid, c.skill, c.tuanThi, demoToday()));   // ô của chính việc (người giữ theo luật = đuôi khoá)
    assert(o, 'seed: việc lớp thường không có ô nợ');
    const xa = taiKhoan('thuong7', 'teacher', 'CP'), la = taiKhoan('thuongla7', 'teacher', 'CP');
    const luu = (q: any) => ma(() => rg.saveRegularScore(q, o.attemptId, o.skill, { score: 1, total: 10 }, demoToday()));
    assert(luu(xa) === 403, 'trước khi giao: GV chi nhánh khác lưu điểm lớp thường: 403');
    gd.doiGhiDe(head, 'cham', { khoa: v!.it.key, userId: xa.userId, phuTrachCu: null });
    xoaNho();
    assert(luu(la) === 403, 'người không liên quan: 403');
    assert(luu(xa) === 200, 'người được giao lưu điểm lớp thường được');
  }));

  check('Dot7-3 · Head giao Nhập MT cũ cho GV chi nhánh khác → người đó mở trang Điểm theo lớp đúng lượt MT của lớp, nhập ô MT cũ (ô lượt thường / lớp khác 403); người theo dõi chỉ xem; người ngoài 403; Hoàn tác về như cũ', () => thu(() => {
    const head = P.mbManager;
    const LUOT_CU = `SELECT a.id AS aid, a.class_id AS cid, a.attempt_no AS so, k.skill AS kn FROM assessment_attempts a JOIN classes c ON c.id = a.class_id
        JOIN attempt_skills k ON k.attempt_id = a.id AND k.required = 1 AND k.sit_status != 'cancelled' AND k.skill IN ('listening', 'reading')
       WHERE a.lich_su = ? AND a.kind = 'mock' AND a.status = 'planned' AND c.status = 'active' AND c.branch_id = (SELECT branch_id FROM classes WHERE id = ?)
         AND NOT EXISTS (SELECT 1 FROM assessment_scores sc WHERE sc.attempt_id = a.id AND sc.skill = k.skill) ORDER BY a.id LIMIT 1`;
    const mb = mot(`SELECT c.id FROM classes c JOIN assessment_attempts a ON a.class_id = c.id WHERE a.lich_su = 1 AND a.kind = 'mock' AND a.status = 'planned' AND c.status = 'active'
        AND c.branch_id IN (SELECT branch_id FROM user_roles WHERE user_id = ?) ORDER BY c.id LIMIT 1`, head.userId)?.id;
    assert(mb, 'seed: cần lớp FT có lượt MT cũ ở chi nhánh của Head');
    const o = mot(LUOT_CU.replace('c.branch_id = (SELECT branch_id FROM classes WHERE id = ?)', 'c.id = ?'), 1, mb);
    assert(o, 'seed: lượt MT cũ còn ô trống L / R');
    const key = `lich-su:${o.cid}`;
    const thuong = mot(LUOT_CU.replace('c.branch_id = (SELECT branch_id FROM classes WHERE id = ?)', 'c.id = ?'), 0, o.cid);
    const lopKhac = mot(LUOT_CU.replace('c.branch_id = (SELECT branch_id FROM classes WHERE id = ?)', 'c.id != ?'), 1, o.cid);
    const xa = taiKhoan('giaomtcu7', 'teacher', 'CP'), xem = taiKhoan('tdmtcu7', 'teacher', 'CP'), ngoai = taiKhoan('ngmtcu7', 'teacher', 'CP');
    const quyen = (q: any, c: any) => perm.scoreEditPath(q, c.cid, c.kn, { lich_su: c === thuong ? 0 : 1, kind: 'mock', id: c.aid });
    const bang = (q: any) => dl.bangTheoLuot(q, o.cid, `mt:${o.so}`);
    const oLuoi = (b: any) => (b.ft?.rows ?? []).find((r: any) => r.attemptId === o.aid)?.cells?.find((x: any) => x.skill === o.kn);
    assert(quyen(xa, o) === null && ma(() => bang(xa)) === 403, 'trước khi giao: GV chi nhánh khác không xem / nhập được');
    assert(ma(() => gd.doiGhiDe(xa, 'mt_cu', { khoa: key, userId: xa.userId, phuTrachCu: null })) === 403, 'GV tự nhận việc Nhập MT cũ: 403');
    gd.doiGhiDe(head, 'mt_cu', { khoa: key, userId: xa.userId, phuTrachCu: null });
    xoaNho();
    assert(quyen(xa, o) === 'lich_su', `người được giao nhập được ô MT cũ: ${quyen(xa, o)}`);
    assert(!thuong || quyen(xa, thuong) === null, 'người được giao không nhập ô lượt thường của lớp');
    assert(!lopKhac || quyen(xa, lopKhac) === null, 'người được giao không nhập ô MT cũ lớp khác');
    assert(quyen(ngoai, o) === null, 'người ngoài không nhập được');
    const ds = dl.danhSachLuot(xa, o.cid);
    assert(ds.luot.some((l: any) => l.ma === `mt:${o.so}`) && ds.luot.every((l: any) => /^mt:[1-9]/.test(l.ma)), `danh sách lượt của trang: chỉ lượt MT, có mt:${o.so}`);
    const b = bang(xa);
    assert(oLuoi(b)?.canEdit === true, `trang Điểm theo lớp: ô MT cũ của người được giao phải sửa được: ${JSON.stringify(oLuoi(b))}`);
    assert(ma(() => att.saveScore(xa, o.aid, o.kn, { band: 6 })) === 200, 'người được giao lưu điểm MT cũ được');
    if (thuong) assert(ma(() => att.saveScore(xa, thuong.aid, thuong.kn, { band: 6 })) === 403, 'ô lượt thường: 403');
    xoaNho();
    assert((mw.myWork(xa, {}).items as any[]).some((x) => x.key === key) || !(mw.myWork(head, { nguoi: 'tat-ca' }).items as any[]).some((x) => x.key === key),
      'Công việc của người được giao có dòng Nhập MT cũ (khi việc còn mở)');
    /* Người theo dõi: xem trang, không ô nào sửa được, lưu 403. */
    td.themTheoDoiKhoa(head, 'mt_cu', key, { userIds: [xem.userId] });
    xoaNho();
    const bx = bang(xem);
    assert(bx.ft?.rows?.length && !JSON.stringify(bx.ft).includes('"canEdit":true'), 'người theo dõi: trang chỉ xem');
    assert(quyen(xem, o) === null && ma(() => att.saveScore(xem, o.aid, o.kn, { band: 5 })) === 403, 'người theo dõi lưu điểm: 403');
    assert(ma(() => bang(ngoai)) === 403 && ma(() => dl.danhSachLuot(ngoai, o.cid)) === 403, 'người ngoài mở trang: 403');
    /* Hoàn tác: về GVCN / Head. */
    gd.doiGhiDe(head, 'mt_cu', { khoa: key, userId: null, phuTrachCu: xa.userId });
    xoaNho();
    assert(quyen(xa, o) === null && ma(() => bang(xa)) === 403, 'Hoàn tác: người được giao hết quyền');
  }));

  /* ---------------------------------------------------------------- Việc 4 · Bình luận Theo dõi BC đợt */
  check('Dot7-4 · Theo dõi BC đợt có Bình luận: người theo dõi (chi nhánh khác) đọc + viết; Admin chi nhánh + người theo dõi nhận chuông; "@" người chưa xem → vào Theo dõi (Hoàn tác bỏ); người ngoài 403', () => thu(() => {
    const MB = mot('SELECT branch_id AS b FROM classes WHERE id = ?', lop).b as number;
    const khoa = `bc-dot:${MB}:2026-12-31:${encodeURIComponent('Tháng 12')}`;
    const xa = taiKhoan('td4', 'teacher', 'CP'), ngoai = taiKhoan('ngoai4', 'teacher', 'CP'), duocNhac = taiKhoan('nhac4', 'teacher', 'CP');
    /* Khuôn chưa có dòng `viec_khoa`: người xem được lấy id (tạo dòng); người ngoài 403. */
    assert(ma(() => td.idKhoa(ngoai, 'bc_ph_dot', khoa)) === 403, 'người ngoài lấy id dòng nhắc: 403');
    const id = td.idKhoa(P.mbManager, 'bc_ph_dot', khoa).id as number;
    assert(id > 0 && td.idKhoa(P.mbManager, 'bc_ph_dot', khoa).id === id, 'id dòng nhắc ổn định');
    td.themTheoDoiKhoa(P.mbManager, 'bc_ph_dot', khoa, { userIds: [xa.userId] });
    xoaNho();
    assert(ma(() => bl.dsBinhLuan(ngoai, 'bc_ph_dot', id)) === 403 && ma(() => bl.vietBinhLuan(ngoai, 'bc_ph_dot', id, { noiDung: 'x' })) === 403, 'người ngoài đọc / viết bình luận: 403');
    const r = bl.vietBinhLuan(xa, 'bc_ph_dot', id, { noiDung: 'Lớp này còn thiếu', nhac: [duocNhac.userId] });
    assert(bl.dsBinhLuan(xa, 'bc_ph_dot', id).some((d: any) => d.id === r.id), 'người theo dõi đọc được bình luận vừa viết');
    assert(r.daThem.some((n: any) => n.id === duocNhac.userId), '"@" người chưa xem → vào Theo dõi');
    xoaNho();
    assert(ma(() => bl.dsBinhLuan(duocNhac, 'bc_ph_dot', id)) === 200 && td.docKhoiKhoa(P.mbManager, 'bc_ph_dot', khoa).theoDoi.some((n: any) => n.id === duocNhac.userId),
      'người được nhắc: thấy ở Theo dõi của dòng, đọc được bình luận');
    assert(mot('SELECT duong FROM notifications WHERE user_id = ? AND dedup_key = ?', duocNhac.userId, `bl:nhac:${r.id}:${duocNhac.userId}`)?.duong === `/cong-viec?theo-doi=bc_ph_dot:${id}&bl=${r.id}`,
      'người được nhắc nhận chuông mở Đang theo dõi');
    const admin = mot(`SELECT ur.user_id AS u FROM user_roles ur JOIN roles ro ON ro.id = ur.role_id WHERE ro.key = 'office_admin' AND ur.status = 'active' AND (ur.branch_id = ? OR ur.branch_id IS NULL) LIMIT 1`, MB)?.u;
    if (admin) assert(mot('SELECT duong FROM notifications WHERE user_id = ? AND dedup_key = ?', admin, `bl:bc_ph_dot:${id}:${r.id}`)?.duong === `/cong-viec?viec=${encodeURIComponent(khoa)}&bl=${r.id}`,
      'Admin chi nhánh (người phụ trách) nhận chuông mở đúng dòng');
    const r2 = bl.vietBinhLuan(P.mbManager, 'bc_ph_dot', id, { noiDung: 'Đã nhắc GV' });
    assert(mot('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND dedup_key = ?', xa.userId, `bl:bc_ph_dot:${id}:${r2.id}`).n === 1, 'người theo dõi nhận chuông bình luận');
    /* Hoàn tác "Đã thêm vào theo dõi". */
    bl.boNhac(xa, r.id, { userIds: [duocNhac.userId] });
    xoaNho();
    assert(ma(() => bl.dsBinhLuan(duocNhac, 'bc_ph_dot', id)) === 403, 'Hoàn tác "@": người được nhắc hết quyền đọc');
    /* id không phải Theo dõi BC đợt: 404. */
    const khac = mot(`SELECT id FROM viec_khoa WHERE loai != 'bc_ph_dot' LIMIT 1`)?.id;
    if (khac) assert(ma(() => bl.dsBinhLuan(P.admin, 'bc_ph_dot', khac)) === 404, 'id dòng khác loại: 404');
  }));
}
