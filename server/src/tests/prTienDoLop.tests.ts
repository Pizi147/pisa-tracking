/**
 * PHÉP KIỂM S12 TIEN-DO-LOP (mockup `thiet-ke/v37/tien-do-lop.html`, chủ SP 09/12) — Tiến độ trên lớp ở hồ sơ lớp:
 *   (1) ô của LỚP (`tien_do_lop`): ghi / sửa / lưu y nguyên không ghi / chữ rỗng = xoá; nhật ký `tien_do_lop.*` vào Lịch sử lớp;
 *   (2) quyền `cotCua`: GV kỹ năng chỉ cột mình, GVCN / QL mọi cột, QL chi nhánh khác 403; tuần tới 400; ô trống mới không tạo dòng;
 *   (3) ghi bài cả lớp = bài từng em (`bai_tren_lop`) hiện ở GET tuần của lớp; không sinh việc / thông báo (việc KHÔNG bắt buộc);
 *   (4) liên kết hai nơi: hồ sơ HV đọc `lopGhi[]`; tuần rỗng → `ganNhat`; migrate chạy lặp không làm gì.
 * Mỗi ca ghi trong một giao dịch rồi cuộn lại (`thu`).
 */
export async function runPrTienDoLopTests(t: any) {
  const { check, assert, conn, P, classId } = t;
  const tdl: any = await import('../classes/tienDoLop.ts');
  const bai: any = await import('../students/baiTrenLop.ts');
  const { lichSu } = await import('../platform/lichSu.ts');
  const { demoToday } = await import('../demoConfig.ts');
  const { mondayOf } = await import('../platform/week.ts');
  const { addDays } = await import('../util.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { migratePrTienDoLop } = await import('../migrate/prTienDoLop.ts');
  console.log('\nS12 TIEN-DO-LOP · Tiến độ trên lớp ở hồ sơ lớp');

  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const maLoi = (fn: () => unknown): number | string => { try { fn(); return 'không ném'; } catch (e: any) { return e?.status ?? String(e?.message ?? e); } };
  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const LOP = classId('MB FT 101');
  const tuan = mondayOf(demoToday());
  const ems = () => (conn.prepare(`SELECT student_id FROM enrollments WHERE class_id = ? AND status = 'active' ORDER BY student_id LIMIT 2`).all(LOP) as any[])
    .map((r) => r.student_id as number);
  const ghi = (p: any, skill: string, noiDung: unknown, tu = tuan) => tdl.ghiTienDoLop(p, LOP, { skill, tuan: tu, noiDung });
  const o = (skill: string, tu = tuan) => tdl.tienDoLop(P.mbManager, LOP, tu).lop.find((x: any) => x.skill === skill);

  check('TDL-1 · GVCN ghi ô lớp L → GET trả chữ + người ghi; sửa → người sửa; lưu y nguyên không ghi; chữ rỗng = xoá; Lịch sử lớp có "Tiến độ trên lớp"', () => thu(() => {
    const r = ghi(P.coreTeacher, 'listening', '  Part 2 map labelling.  ');
    assert(r.doi && r.moi && r.id && r.noiDung === 'Part 2 map labelling.', `ghi ${JSON.stringify(r)}`);
    const a = o('listening');
    assert(a && a.id === r.id && a.noiDung === 'Part 2 map labelling.' && a.ghiBoi === P.coreTeacher.fullName && a.suaBoi === null, `đọc ${JSON.stringify(a)}`);
    assert(!ghi(P.coreTeacher, 'listening', 'Part 2 map labelling.').doi, 'lưu y nguyên → không ghi');
    assert(ghi(P.mbManager, 'listening', 'Part 2 + Part 3.').doi && o('listening').suaBoi === P.mbManager.fullName, 'sửa → người sửa');
    const x = ghi(P.coreTeacher, 'listening', '   ');
    assert(x.doi && x.noiDung === null && !o('listening'), `xoá ${JSON.stringify(x)}`);
    const nk = (conn.prepare(`SELECT action FROM audit_logs WHERE entity_type = 'class' AND entity_id = ? AND action LIKE 'tien_do_lop.%' ORDER BY id`).all(LOP) as any[])
      .map((d) => d.action).join();
    assert(nk === 'tien_do_lop.ghi,tien_do_lop.ghi,tien_do_lop.xoa', `nhật ký ${nk}`);
    const ls = lichSu(P.mbManager, { loai: 'lop', id: LOP }).dong.flatMap((d: any) => d.truong).filter((x: any) => /^Tiến độ trên lớp · W\d [A-Z]{3} · /.test(x.ten));
    assert(ls.length === 3 && ls[0].moi === null && ls[0].cu === 'Part 2 + Part 3.', `Lịch sử ${JSON.stringify(ls)}`);
  }));

  check('TDL-2 · quyền: GV W1 ghi W1, L → 403; GV Speaking chỉ S; QL chi nhánh khác đọc / ghi 403; tuần tới 400; kỹ năng lạ 400; ô trống mới không tạo dòng', () => thu(() => {
    assert(ghi(P.w1Teacher, 'writing1', 'Task 1 bar chart.').doi, 'GV W1 ghi W1');
    assert(maLoi(() => ghi(P.w1Teacher, 'listening', 'x')) === 403, 'GV W1 ghi L → 403');
    assert(maLoi(() => ghi(P.sTeacher, 'reading', 'x')) === 403 && ghi(P.sTeacher, 'speaking', 'Part 2.').doi, 'GV S chỉ S');
    const cot = tdl.tienDoLop(P.w1Teacher, LOP, null).cot as any[];
    assert(cot.filter((k) => k.ghiDuoc).map((k) => k.skill).join() === 'writing1', `cột ghi được của GV W1 ${JSON.stringify(cot)}`);
    assert(maLoi(() => tdl.tienDoLop(P.cpManager, LOP, null)) === 403 && maLoi(() => ghi(P.cpManager, 'listening', 'x')) === 403, 'QL chi nhánh khác 403');
    assert(maLoi(() => ghi(P.mbManager, 'listening', 'x', addDays(tuan, 7))) === 400, 'tuần tới → 400');
    assert(maLoi(() => ghi(P.mbManager, 'khong-co', 'x')) === 400, 'kỹ năng lạ → 400');
    assert(maLoi(() => tdl.ghiTienDoLop(P.mbManager, LOP, { skill: 'listening', tuan: 'abc', noiDung: 'x' })) === 400, 'tuần sai → 400');
    const n = get('SELECT COUNT(*) AS n FROM tien_do_lop').n;
    assert(!ghi(P.mbManager, 'reading', '').doi && get('SELECT COUNT(*) AS n FROM tien_do_lop').n === n, 'ô trống mới không tạo dòng');
  }));

  check('TDL-3 · ghi bài cả lớp (từng em) → GET tuần của lớp trả bài kèm studentId; GV W1 thấy bài L chỉ đọc; không sinh việc / thông báo', () => thu(() => {
    const dem = () => `${get('SELECT COUNT(*) AS n FROM tasks').n}/${get('SELECT COUNT(*) AS n FROM notifications').n}`;
    const truoc = dem();
    const [a, b] = ems();
    for (const [sid, diem] of [[a, 7], [b, 9]]) bai.themBaiTrenLop(P.coreTeacher, sid, { classId: LOP, skill: 'listening', tuan, tenBai: 'Part 2 Map', diem, thang: 10 });
    const r = tdl.tienDoLop(P.coreTeacher, LOP, tuan);
    const ds = (r.bai as any[]).filter((x) => x.skill === 'listening' && x.tenBai === 'Part 2 Map');
    assert(ds.length === 2 && ds[0].studentId === a && ds[0].diem === 7 && ds[1].studentId === b && ds.every((x) => x.sua), `bài ${JSON.stringify(ds)}`);
    assert((tdl.tienDoLop(P.w1Teacher, LOP, tuan).bai as any[]).filter((x) => x.skill === 'listening').every((x) => !x.sua), 'GV W1: bài L chỉ đọc');
    assert(dem() === truoc, `không sinh việc / thông báo (${truoc} → ${dem()})`);
    assert(r.tuan === tuan && r.sau === null && r.truoc === addDays(tuan, -7), `tuần ${r.tuan} ${r.sau} ${r.truoc}`);
  }));

  check('TDL-4 · hồ sơ HV đọc lopGhi[] (ô của lớp, chỉ đọc); tuần rỗng → ganNhat là tuần gần nhất có ghi; tuần tương lai → tuần này; migrate chạy lặp', () => thu(() => {
    const truoc = addDays(tuan, -14);
    ghi(P.coreTeacher, 'reading', 'True / False / Not Given.', truoc);
    const [sid] = ems();
    const l = (bai.dsBaiTrenLop(P.mbManager, sid).lopGhi as any[]).find((x) => x.classId === LOP && x.tuan === truoc);
    assert(l && l.skill === 'reading' && l.noiDung === 'True / False / Not Given.' && l.lop === 'MB FT 101' && /^W\d [A-Z]{3}$/.test(l.tuanMa) && l.nguoi === P.coreTeacher.fullName,
      `lopGhi ${JSON.stringify(l)}`);
    const rong = tdl.tienDoLop(P.mbManager, LOP, addDays(tuan, -7));
    const coBai = !!get('SELECT 1 AS c FROM bai_tren_lop WHERE class_id = ? AND tuan = ?', LOP, addDays(tuan, -7));
    if (!coBai) assert(rong.lop.length === 0 && rong.ganNhat && rong.ganNhat.weekStart >= truoc, `ganNhat ${JSON.stringify(rong.ganNhat)}`);
    assert(tdl.tienDoLop(P.mbManager, LOP, addDays(tuan, 21)).tuan === tuan, 'tuần tương lai → tuần này');
    const ap: string[] = [];
    migratePrTienDoLop(conn, ap);
    assert(ap.length === 0, `migrate chạy lặp không làm gì: ${ap.join(' | ')}`);
  }));

  check('TDL-5 · N263: lớp FT cột W1 · W2 (không W), lớp thường giữ W; GV W1 / W2 chỉ cột mình, GV Writing chung / GVCN cả hai; "writing" ở FT → 400; hồ sơ HV thấy đúng bài W1 / W2', () => thu(() => {
    const ten = (p: any, lop = LOP) => (tdl.tienDoLop(p, lop, null).cot as any[]);
    assert(ten(P.mbManager).map((k) => k.skill).join() === 'listening,reading,writing1,writing2,speaking', `cột FT ${JSON.stringify(ten(P.mbManager))}`);
    const LOP_THUONG = classId('MB FOU 12');
    const ct = ten(P.mbManager, LOP_THUONG).map((k) => k.skill);
    assert(ct.includes('writing') && !ct.some((k) => k === 'writing1' || k === 'writing2'), `cột lớp thường ${ct}`);
    const ghiDuoc = (p: any) => ten(p).filter((k) => k.ghiDuoc).map((k) => k.skill).join();
    assert(ghiDuoc(P.w2Teacher) === 'writing2' && ghiDuoc(P.coreTeacher) === 'listening,reading,writing1,writing2,speaking', `ghi được W2 ${ghiDuoc(P.w2Teacher)} / GVCN ${ghiDuoc(P.coreTeacher)}`);
    const wChung = { ...P.w1Teacher, assignments: P.w1Teacher.assignments.map((a: any) => (a.classId === LOP && a.skill === 'writing1' ? { ...a, skill: 'writing' } : a)) };
    assert(ghiDuoc(wChung) === 'writing1,writing2', `GV Writing chung ${ghiDuoc(wChung)}`);
    const w = ten(P.mbManager).filter((k) => k.skill.startsWith('writing'));
    assert(w.every((k) => k.gv.length === 1) && w[0].gv[0] === P.w1Teacher.fullName && w[1].gv[0] === P.w2Teacher.fullName, `gợi ý GV ${JSON.stringify(w)}`);
    assert(maLoi(() => ghi(P.w2Teacher, 'writing1', 'x')) === 403 && ghi(P.w2Teacher, 'writing2', 'Task 2 opinion.').doi, 'GV W2: W1 403, W2 được');
    assert(maLoi(() => ghi(P.mbManager, 'writing', 'x')) === 400, '"writing" ở lớp FT → 400');
    const [sid] = ems();
    assert(maLoi(() => bai.themBaiTrenLop(P.mbManager, sid, { classId: LOP, skill: 'writing', tuan, nhanXet: 'x' })) === 400, 'bài "writing" ở lớp FT → 400');
    assert(maLoi(() => bai.themBaiTrenLop(P.w1Teacher, sid, { classId: LOP, skill: 'writing2', tuan, nhanXet: 'x' })) === 403, 'GV W1 ghi bài W2 → 403');
    const b1 = bai.themBaiTrenLop(P.w1Teacher, sid, { classId: LOP, skill: 'writing1', tuan, nhanXet: 'Task 1 overview.' }).id;
    const b2 = bai.themBaiTrenLop(P.w2Teacher, sid, { classId: LOP, skill: 'writing2', tuan, nhanXet: 'Task 2 thesis.' }).id;
    const hs = bai.dsBaiTrenLop(P.w2Teacher, sid);
    const kq = (hs.bai as any[]).filter((x) => x.id === b1 || x.id === b2).map((x) => `${x.skill}:${x.sua}`).sort().join();
    assert(kq === 'writing1:false,writing2:true', `hồ sơ HV (GV W2) ${kq}`);
    assert(hs.lop.find((l: any) => l.classId === LOP).kyNang.join() === 'writing2', 'hồ sơ HV: GV W2 chỉ ghi W2');
  }));
  check('TDL-6 · N265: ô Cả lớp không đè chữ người khác — mốc cũ → 409 kèm chữ mới + người + giờ, không ghi; "Giữ của tôi" (mốc mới) ghi được; xoá cùng luật; ô vừa bị xoá → người xoá; không gửi mốc (Hoàn tác) ghi như cũ; mốc sai kiểu 400', () => thu(() => {
    // Mốc là giờ ghi (mili-giây): chờ sang mili-giây mới để hai lần ghi liền nhau không trùng mốc (như TDL-7).
    const ghiMoc = (p: any, noiDung: unknown, moc: unknown) => { const t0 = Date.now(); while (Date.now() < t0 + 2) { /* chờ */ } return tdl.ghiTienDoLop(p, LOP, { skill: 'listening', tuan, noiDung, moc }); };
    const loiCua = (fn: () => unknown): any => { try { fn(); return null; } catch (e: any) { return e; } };
    // GVCN và QL cùng mở ô trống (mốc null); QL lưu trước → GVCN nhận 409, chữ QL còn nguyên.
    const a = ghiMoc(P.mbManager, 'Part 1 form.', null);
    assert(a.doi && a.moi, `QL ghi ${JSON.stringify(a)}`);
    const e1 = loiCua(() => ghiMoc(P.coreTeacher, 'Part 2 map.', null));
    assert(e1?.status === 409 && e1.details?.xungDot && e1.details.nguoi === P.mbManager.fullName && e1.details.luc === a.luc && e1.details.moc === a.luc
      && e1.details.o?.noiDung === 'Part 1 form.' && e1.details.o.id === a.id, `409 ${JSON.stringify(e1?.details)} ${e1?.message}`);
    assert(o('listening').noiDung === 'Part 1 form.', 'không đè chữ QL');
    // "Giữ của tôi" = gửi lại với mốc vừa nhận → ghi được.
    const b = ghiMoc(P.coreTeacher, 'Part 2 map.', e1.details.moc);
    assert(b.doi && !b.moi && o('listening').noiDung === 'Part 2 map.' && o('listening').suaBoi === P.coreTeacher.fullName, `giữ của tôi ${JSON.stringify(b)}`);
    // QL còn mốc cũ (a.luc) → sửa lại: 409, người sửa = GVCN; xoá (chữ rỗng) cùng luật.
    const e2 = loiCua(() => ghiMoc(P.mbManager, 'Part 3.', a.luc));
    assert(e2?.status === 409 && e2.details.nguoi === P.coreTeacher.fullName && e2.details.o.suaLuc === b.luc, `sửa mốc cũ ${JSON.stringify(e2?.details)}`);
    assert(loiCua(() => ghiMoc(P.mbManager, '  ', a.luc))?.status === 409 && o('listening'), 'xoá mốc cũ → 409, ô còn');
    // Lưu y nguyên dù mốc cũ: không ghi, không báo.
    assert(!ghiMoc(P.mbManager, 'Part 2 map.', a.luc).doi, 'y nguyên → không ghi');
    // GVCN xoá ô (mốc đúng); QL còn mốc b.luc → 409 "vừa xoá", o = null, mốc mới = null → gửi lại được.
    assert(ghiMoc(P.coreTeacher, '', b.luc).doi && !o('listening'), 'xoá với mốc đúng');
    const e3 = loiCua(() => ghiMoc(P.mbManager, 'Part 4.', b.luc));
    assert(e3?.status === 409 && e3.details.o === null && e3.details.moc === null && e3.details.nguoi === P.coreTeacher.fullName && /vừa xoá/.test(e3.message), `ô vừa xoá ${JSON.stringify(e3?.details)} ${e3?.message}`);
    assert(ghiMoc(P.mbManager, 'Part 4.', e3.details.moc).moi, 'gửi lại sau khi ô bị xoá');
    // Không gửi mốc (Hoàn tác) → ghi như cũ.
    assert(ghi(P.coreTeacher, 'listening', 'Part 5.').doi && o('listening').noiDung === 'Part 5.', 'không mốc → ghi');
    assert(maLoi(() => ghiMoc(P.coreTeacher, 'x', 123)) === 400, 'mốc sai kiểu → 400');
  }));
  check('TDL-7 · PR-44b: Hoàn tác trả ô về bản trước lần ghi của chính mình — đủ chữ + người ghi / sửa + giờ (không hiện tên người bấm); ô trống → xoá; người khác sửa tiếp → 409; xung đột với chính mình → "Bạn vừa sửa"; hoanTac thiếu mốc 400', () => thu(() => {
    // Mốc là giờ ghi (mili-giây): chờ sang mili-giây mới để hai lần ghi liền nhau không trùng mốc.
    const cho = () => { const t0 = Date.now(); while (Date.now() < t0 + 2) { /* chờ */ } };
    const ghiMoc = (p: any, b: Record<string, unknown>) => { cho(); return tdl.ghiTienDoLop(p, LOP, { skill: 'listening', tuan, ...b }); };
    const loiCua = (fn: () => unknown): any => { try { fn(); return null; } catch (e: any) { return e; } };
    const a = ghiMoc(P.mbManager, { noiDung: 'Bản QL.', moc: null });
    const goc = o('listening');
    const b = ghiMoc(P.coreTeacher, { noiDung: 'Bản GVCN.', moc: a.luc });
    assert(b.doi && o('listening').suaBoi === P.coreTeacher.fullName, 'GVCN sửa');
    // GVCN Hoàn tác → về đúng bản QL: chữ, người ghi, giờ ghi, không người sửa.
    const h = ghiMoc(P.coreTeacher, { hoanTac: true, moc: b.luc });
    const sau = o('listening');
    assert(h.doi && sau.noiDung === 'Bản QL.' && sau.ghiBoi === P.mbManager.fullName && sau.ghiLuc === goc.ghiLuc && sau.suaBoi === null && sau.suaLuc === null,
      `hoàn tác ${JSON.stringify(sau)} / gốc ${JSON.stringify(goc)}`);
    // Ô trống → GVCN ghi → Hoàn tác = xoá.
    const w = tdl.ghiTienDoLop(P.coreTeacher, LOP, { skill: 'reading', tuan, noiDung: 'R mới.', moc: null });
    assert(tdl.ghiTienDoLop(P.coreTeacher, LOP, { skill: 'reading', tuan, hoanTac: true, moc: w.luc }).doi && !o('reading'), 'hoàn tác ô mới → trống');
    // Người khác sửa tiếp sau lần ghi của mình → Hoàn tác 409, không đè.
    const c = ghiMoc(P.coreTeacher, { noiDung: 'Bản GVCN 2.', moc: goc.ghiLuc });
    ghiMoc(P.mbManager, { noiDung: 'Bản QL 2.', moc: c.luc });
    const e = loiCua(() => ghiMoc(P.coreTeacher, { hoanTac: true, moc: c.luc }));
    assert(e?.status === 409 && o('listening').noiDung === 'Bản QL 2.', `hoàn tác sau khi người khác sửa ${e?.status}`);
    // Xung đột với chính mình (hai thẻ): báo "Bạn vừa sửa", không tên mình.
    const m = o('listening'); const mocCu = m.suaLuc ?? m.ghiLuc;
    ghiMoc(P.mbManager, { noiDung: 'Thẻ 1.', moc: mocCu });
    const e2 = loiCua(() => ghiMoc(P.mbManager, { noiDung: 'Thẻ 2.', moc: mocCu }));
    assert(e2?.status === 409 && /^Bạn vừa sửa/.test(e2.message), `tự xung đột ${e2?.message}`);
    assert(maLoi(() => ghiMoc(P.mbManager, { hoanTac: true })) === 400 && maLoi(() => ghiMoc(P.mbManager, { hoanTac: 'x', moc: null })) === 400, 'hoanTac sai → 400');
    // Lịch sử vẫn chỉ một trường chữ mỗi lần (before thêm người + giờ không lộ ra Lịch sử).
    const ls = lichSu(P.mbManager, { loai: 'lop', id: LOP }).dong.flatMap((d: any) => d.truong).filter((x: any) => /^Tiến độ trên lớp · /.test(x.ten));
    assert(ls.every((x: any) => x.cu === null || typeof x.cu === 'string'), 'Lịch sử chỉ chữ');
  }));
}
