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

  check('TDL-2 · quyền: GV W1 ghi W, L → 403; GV Speaking chỉ S; QL chi nhánh khác đọc / ghi 403; tuần tới 400; kỹ năng lạ 400; ô trống mới không tạo dòng', () => thu(() => {
    assert(ghi(P.w1Teacher, 'writing', 'Task 1 bar chart.').doi, 'GV W1 ghi W');
    assert(maLoi(() => ghi(P.w1Teacher, 'listening', 'x')) === 403, 'GV W1 ghi L → 403');
    assert(maLoi(() => ghi(P.sTeacher, 'reading', 'x')) === 403 && ghi(P.sTeacher, 'speaking', 'Part 2.').doi, 'GV S chỉ S');
    const cot = tdl.tienDoLop(P.w1Teacher, LOP, null).cot as any[];
    assert(cot.filter((k) => k.ghiDuoc).map((k) => k.skill).join() === 'writing', `cột ghi được của GV W1 ${JSON.stringify(cot)}`);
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
}
