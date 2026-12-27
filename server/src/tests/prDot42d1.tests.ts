/**
 * PHÉP KIỂM ĐỢT 42d-1 (N494 ⑤, N496 ⑤, N497 ③, N501 ③; `docs/superpowers/specs/2026-12-26-sau-v75/42d-tien-do-bao-cao.md` Việc 1 đến 6):
 * Tiến độ trên lớp gõ như bảng tính, mỗi HV một nhận xét và 0, 1 hoặc nhiều bài. Phần máy chủ dựng trong giao dịch rồi cuộn lại (`thu`).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'libsql';

export async function runPrDot42d1Tests(t: any) {
  const { assert, conn, P, classId } = t;
  const check = t.check as (ten: string, fn: () => void) => void;
  console.log('\nĐợt 42d-1 · Tiến độ trên lớp: lưới gõ điểm cả lớp');
  const d: any = await import('../../../shared/domain/index.ts');
  const { migratePrDot42d }: any = await import('../migrate/prDot42d.ts');
  const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
  const doc = (f: string) => fs.readFileSync(path.join(REPO, f), 'utf8').replace(/\r\n/g, '\n');
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);

  check('42d1-1 · migrate: 3 HV cùng "Test 5" /40 → 1 bài chung, 3 dòng có id; tên khác, HV lẻ, không tên → bài riêng; HV hai dòng trùng → dòng id nhỏ; điểm, nhận xét không đổi; lần hai không làm gì, kể cả khi sau đó có bài riêng trùng tên', () => {
    const m = new (Database as any)(':memory:');
    m.exec(`CREATE TABLE users (id INTEGER PRIMARY KEY); CREATE TABLE classes (id INTEGER PRIMARY KEY); CREATE TABLE students (id INTEGER PRIMARY KEY);
      INSERT INTO users VALUES (1), (2); INSERT INTO classes VALUES (1); INSERT INTO students VALUES (1), (2), (3), (4), (5);`);
    m.exec(/CREATE TABLE bai_tren_lop \([\s\S]*?\n\);/.exec(doc('server/src/schema.sql'))![0].replace(/,\n  bai_chung_id[\s\S]*?\n\);/, '\n);'));
    const them = (hv: number, ten: string | null, diem: number | null, thang: number | null, band: number | null, nx: string | null, boi = 1) => Number(m.prepare(
      `INSERT INTO bai_tren_lop (student_id, class_id, skill, ten_bai, diem, thang, band, tuan, nhan_xet, ghi_boi, ghi_luc) VALUES (?,1,'reading',?,?,?,?,'2026-12-14',?,?,?)`,
    ).run(hv, ten, diem, thang, band, nx, boi, `2026-12-15T0${hv}:00:00.000Z`).lastInsertRowid);
    const a = [them(1, 'Test 5', 20, 40, null, 'Tốt', 2), them(2, 'Test 5', 25, 40, null, null), them(3, 'Test 5', 30, 40, null, null)];
    const khac = them(4, 'Test 6', 30, 40, null, null), khacThang = them(5, 'Test 5', 5, 10, null, null), trung = them(1, 'Test 5', 22, 40, null, null);
    const nx = [them(4, 'Skimming', null, null, null, 'Chậm'), them(5, 'Skimming', null, null, null, 'Ổn')], khongTen = [them(4, null, null, null, null, 'x'), them(5, null, null, null, null, 'y')];
    const gt = () => m.prepare('SELECT id, student_id, ten_bai, diem, thang, band, nhan_xet, ghi_boi, ghi_luc, sua_boi, sua_luc FROM bai_tren_lop ORDER BY id').all(), truoc = JSON.stringify(gt());
    const ap: string[] = [];
    migratePrDot42d(m, ap);
    assert(ap.length > 0 && JSON.stringify(gt()) === truoc, 'dữ liệu cũ đổi');
    const bc = m.prepare('SELECT * FROM bai_chung ORDER BY id').all() as any[];
    bang(bc.map((x) => [x.ten, x.kieu, x.thang, x.ghi_boi]), [['Test 5', 'diem', 40, 2], ['Skimming', 'khong', null, 1]], 'bài chung');
    const cua = (ids: number[]) => ids.map((id) => (m.prepare('SELECT bai_chung_id AS b FROM bai_tren_lop WHERE id = ?').get(id) as any).b);
    bang(cua([...a, ...nx]), [bc[0].id, bc[0].id, bc[0].id, bc[1].id, bc[1].id], 'dòng gắn');
    bang(cua([khac, khacThang, trung, ...khongTen]), [null, null, null, null, null], 'dòng riêng');
    bang(m.prepare('SELECT SUM(khong_lam) AS s FROM bai_tren_lop').get(), { s: 0 }, 'khong_lam');
    them(4, 'Riêng', 5, 10, null, null); them(5, 'Riêng', 6, 10, null, null);
    const hai: string[] = [];
    migratePrDot42d(m, hai);
    bang([hai, (m.prepare('SELECT COUNT(*) AS n FROM bai_chung').get() as any).n], [[], 2], 'chạy lần hai');
    let loi = ''; try { m.prepare('UPDATE bai_tren_lop SET bai_chung_id = ? WHERE id = ?').run(bc[0].id, trung); } catch (e: any) { loi = String(e.message); }
    assert(/UNIQUE/.test(loi), `một HV hai dòng cùng bài chung phải bị chặn: ${loi}`);
    const cot = (c: any, b: string) => (c.prepare(`SELECT name FROM pragma_table_info('${b}')`).all() as any[]).map((x) => x.name).join();
    bang([cot(m, 'bai_chung'), cot(m, 'bai_tren_lop')], [cot(conn, 'bai_chung'), cot(conn, 'bai_tren_lop')], 'cột khớp schema.sql');
    m.close();
  });

  check('42d1-2a · đọc số vừa gõ: 7,5 · 7/10 · 7. · 07 · band 65 = 6.5; "-" = không làm; rỗng = trống; vượt thang, band lẻ, chữ → lỗi, không đoán', () => {
    const o = (s: string, kieu = 'diem', thang: number | null = 10) => { const r = d.docDiemGo(s, kieu, thang); return r.loi ?? r.gt; };
    bang(['7,5', '7/10', '7.', '07', ' 8 ', '0', '-', '–', ''].map((s) => o(s)), [7.5, 7, 7, 7, 8, 0, '-', '-', null], 'điểm');
    bang(['11', '7/40', 'abc', '7.555', '-1', '/10'].map((s) => o(s)), Array(6).fill('0 đến 10'), 'điểm sai');
    bang(['65', '6', '6,5', '90', '-', ''].map((s) => o(s, 'band', null)), [6.5, 6, 6.5, 9, '-', null], 'band');
    bang(['6.3', '10', '95', '9.5'].map((s) => o(s, 'band', null)), Array(4).fill('0 đến 9, bước 0.5'), 'band sai');
    bang(o('32,5', 'diem', 40), 32.5, 'thang 40');
  });

  check('42d1-2b · chọn HV được điền: cả lớp chỉ ô trống; đã tích thì đúng các HV đó; đã đúng số thì bỏ qua; Ghi đè lấy hết phần còn lại; gộp nhận xét', () => {
    const o = [8, 7, null, null, 8].map((gt, i) => ({ hv: i + 1, gt }));
    bang(d.chonDien(o, 8, new Set(), false), { ghi: [3, 4], conLai: [2] }, 'cả lớp');
    bang(d.chonDien(o, 8, new Set([2]), false), { ghi: [2], conLai: [] }, 'tích HV đã có');
    bang(d.chonDien(o, 8, new Set(), true), { ghi: [2, 3, 4], conLai: [] }, 'ghi đè');
    bang(d.chonDien(o, 8, new Set([1, 5]), false), { ghi: [], conLai: [] }, 'đã đúng số');
    bang([d.gopNhanXet([{ nhanXet: 'A' }, { nhanXet: null }, { nhanXet: ' B ' }, { nhanXet: 'A' }]), d.gopNhanXet([])], ['A\nB', ''], 'gộp nhận xét');
    const k = (b: object) => d.kieuBai({ diem: null, thang: null, band: null, ...b });
    bang([k({ diem: 7, thang: 10 }), k({ thang: 10 }), k({ band: 6 }), k({ thang: 0 }), k({})], ['diem', 'diem', 'band', 'band', 'khong'], 'kiểu bài');
  });

  /* ----------------------------------------------------- Việc 3, 4: máy chủ */
  const svc: any = await import('../classes/ghiTienDo.ts');
  const tdl: any = await import('../classes/tienDoLop.ts');
  const hs: any = await import('../students/baiTrenLop.ts');
  const { lichSu }: any = await import('../platform/lichSu.ts');
  const xoaHV: any = await import('../students/xoaHocVien.ts');
  const { khoiPhucRac }: any = await import('../platform/khoiPhucRac.ts');
  const { xoaNho, chayTrongRequest, soCauSql }: any = await import('../platform/nguCanhRequest.ts');
  const { demoToday }: any = await import('../demoConfig.ts');
  const { mondayOf }: any = await import('../platform/week.ts');
  const { addDays }: any = await import('../util.ts');
  const { TRAN_GHI_LO }: any = await import('./tocDoDuong.ts');
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const LOP = classId('MB FT 101'), tuan = mondayOf(demoToday()) as string;
  const ems = (conn.prepare('SELECT DISTINCT student_id AS id FROM enrollments WHERE class_id = ? ORDER BY 1').all(LOP) as any[]).map((r) => r.id as number);
  /* Mốc là giờ ghi (mili-giây): sang mili-giây mới để hai lần ghi liền nhau không trùng mốc. */
  const cho = () => { const t0 = Date.now(); while (Date.now() < t0 + 2) { /* chờ */ } };
  const ghi = (p: any, b: object, lop = LOP) => { cho(); return svc.ghiLoTienDo(p, lop, { skill: 'listening', tuan, ...b }); };
  const lui = (p: any, luot: number) => { cho(); return svc.hoanTacLuotTienDo(p, LOP, { luot }); };
  const loi = (fn: () => unknown): any => { try { fn(); return { status: 'không ném' }; } catch (e: any) { return e; } };
  const dong = () => (conn.prepare(`SELECT id, student_id, ten_bai, diem, thang, band, nhan_xet, ghi_boi, ghi_luc, sua_boi, sua_luc, bai_chung_id, khong_lam FROM bai_tren_lop WHERE class_id = ? AND skill = 'listening' AND tuan = ? ORDER BY id`).all(LOP, tuan) as any[])
    .map(({ _metadata, ...r }) => r);
  const bcs = () => (conn.prepare(`SELECT * FROM bai_chung WHERE class_id = ? ORDER BY id`).all(LOP) as any[]).map(({ _metadata, ...r }) => r);
  const sach = () => { conn.prepare('DELETE FROM bai_tren_lop WHERE class_id = ?').run(LOP); conn.prepare('DELETE FROM bai_chung WHERE class_id = ?').run(LOP); conn.prepare('DELETE FROM tien_do_lop WHERE class_id = ?').run(LOP); };
  const nk = (viec: string) => (conn.prepare('SELECT COUNT(*) AS n FROM audit_logs WHERE action LIKE ?').get(viec) as any).n as number;
  const GV = P.coreTeacher, QL = P.mbManager;
  const baiMoi = (p: any = GV, them: object = {}) => ghi(p, { viec: 'bai', ten: 'Section 4', kieu: 'diem', thang: 10, ...them }).baiMoi as number;

  check('42d1-3a · 21 HV trống gõ 8 → một lần ghi: 21 dòng, 21 nhật ký HV, 1 lượt; Hoàn tác → 0 dòng; ghi đè 10 HV rồi Hoàn tác → đúng 10 số cũ, người ghi và giờ cũ; Hoàn tác lần hai 409', thu(() => {
    sach();
    const ds = ems.slice(0, 21), bai = baiMoi(), a0 = nk('bai_tren_lop.%'), l0 = nk('tien_do_lop.luot');
    assert(ds.length === 21, `lớp thử có ${ems.length} HV`);
    const r = ghi(GV, { viec: 'diem', bai, o: ds.map((hv) => ({ hv, gt: 8, moc: null })) });
    bang([r.ghi.length, r.bo.length, dong().length, nk('bai_tren_lop.%') - a0, nk('tien_do_lop.luot') - l0], [21, 0, 21, 21, 1], 'ghi cả lớp');
    assert(r.bai.length === 21 && r.bai.every((x: any) => x.diem === 8 && x.thang === 10 && x.baiChungId === bai && x.tenBai === 'Section 4' && !x.khongLam), 'trả về');
    lui(GV, r.luot);
    bang([dong().length, bcs().length], [0, 1], 'Hoàn tác');
    const muoi = ds.slice(0, 10), cu = ghi(QL, { viec: 'diem', bai, o: muoi.map((hv, i) => ({ hv, gt: i % 7 })) }), truoc = JSON.stringify(dong());
    const de = ghi(GV, { viec: 'diem', bai, o: cu.bai.map((x: any) => ({ hv: x.studentId, gt: 9, moc: x.suaLuc ?? x.ghiLuc })) });
    assert(dong().every((x) => x.diem === 9 && x.ghi_boi === QL.userId && x.sua_boi === GV.userId), 'ghi đè');
    lui(GV, de.luot);
    assert(JSON.stringify(dong()) === truoc, `Hoàn tác ghi đè\n${JSON.stringify(dong())}\n${truoc}`);
    bang(loi(() => lui(GV, de.luot)).status, 409, 'Hoàn tác lần hai');
    const ls = lichSu(QL, { loai: 'bai-lop', id: muoi[1] }).dong.flatMap((x: any) => x.truong);
    assert(ls.some((x: any) => x.ten === 'Điểm' && x.cu === '1 / 10' && x.moi === '9 / 10'), `Lịch sử HV ${JSON.stringify(ls.slice(0, 4))}`);
  }));

  check('42d1-3b · người khác sửa 1 HV giữa chừng → ghi 20, bỏ 1 kèm tên; một ô lệch mốc → 409 kèm số mới; Hoàn tác sau khi có người sửa → 409, không trả ô nào', thu(() => {
    sach();
    const ds = ems.slice(0, 21), bai = baiMoi();
    ghi(QL, { viec: 'diem', bai, o: [{ hv: ds[4], gt: 5, moc: null }] });
    const r = ghi(GV, { viec: 'diem', bai, o: ds.map((hv) => ({ hv, gt: 8, moc: null })) });
    bang([r.ghi.length, r.bo.length, r.bo[0].hv, r.bo[0].nguoi], [20, 1, ds[4], QL.fullName], 'lô');
    bang(dong().find((x) => x.student_id === ds[4]).diem, 5, 'số người khác còn nguyên');
    const e = loi(() => ghi(GV, { viec: 'diem', bai, o: [{ hv: ds[4], gt: 9, moc: null }] }));
    assert(e.status === 409 && e.details.xungDot && e.details.nguoi === QL.fullName && e.details.o[0].diem === 5, `một ô ${e.status} ${JSON.stringify(e.details?.o)}`);
    ghi(QL, { viec: 'diem', bai, o: [{ hv: ds[0], gt: 1 }] });
    const truoc = JSON.stringify(dong());
    bang(loi(() => lui(GV, r.luot)).status, 409, 'Hoàn tác');
    assert(JSON.stringify(dong()) === truoc, 'không trả ô nào');
    /* Xoá điểm rồi người khác ghi tiếp vào đúng ô đó → Hoàn tác 409. */
    const x = ghi(GV, { viec: 'diem', bai, o: [{ hv: ds[1], gt: null }] });
    ghi(QL, { viec: 'diem', bai, o: [{ hv: ds[1], gt: 3 }] });
    bang(loi(() => lui(GV, x.luot)).status, 409, 'ô vừa xoá đã có số mới');
    /* Đổi thang ở máy khác: số gõ theo thang cũ không được ghi. */
    ghi(QL, { viec: 'bai', id: bai, ten: 'Section 4', kieu: 'diem', thang: 40 });
    bang(loi(() => ghi(GV, { viec: 'diem', bai, kieu: 'diem', thang: 10, o: [{ hv: ds[2], gt: 6 }] })).status, 409, 'thang vừa đổi');
  }));

  check('42d1-3c · quyền: GV kỹ năng khác 403, người ngoài lớp 403, HV lớp khác 400, tuần tới 400, vượt thang / band lẻ 400; GV khác Hoàn tác lượt của mình 403', thu(() => {
    sach();
    const bai = baiMoi(), o = [{ hv: ems[0], gt: 8 }];
    bang(loi(() => ghi(P.w1Teacher, { viec: 'diem', bai, o })).status, 403, 'GV W1 ghi L');
    bang(loi(() => ghi(P.cpManager, { viec: 'diem', bai, o })).status, 403, 'ngoài phạm vi');
    const ngoai = (conn.prepare('SELECT id FROM students WHERE id NOT IN (SELECT student_id FROM enrollments WHERE class_id = ?) LIMIT 1').get(LOP) as any).id;
    bang([[{ hv: ngoai, gt: 8 }], [{ hv: ems[0], gt: 11 }], [{ hv: ems[0], gt: 'x' }], [], [o[0], o[0]]].map((x) => loi(() => ghi(GV, { viec: 'diem', bai, o: x })).status), [400, 400, 400, 400, 400], 'đầu vào');
    bang(loi(() => svc.ghiLoTienDo(GV, LOP, { skill: 'listening', tuan: addDays(tuan, 7), viec: 'diem', bai, o })).status, 400, 'tuần tới');
    bang([{ ten: '', kieu: 'diem', thang: 10 }, { ten: 'x', kieu: 'diem', thang: 0 }, { ten: 'x', kieu: 'la' }].map((x) => loi(() => ghi(GV, { viec: 'bai', ...x })).status), [400, 400, 400], 'bài sai');
    const r = ghi(GV, { viec: 'diem', bai, o });
    bang(loi(() => lui(QL, r.luot)).status, 403, 'Hoàn tác lượt người khác');
    assert(dong().length === 1 && !nk('tien_do_lop.hoan_tac'), 'không đổi gì');
  }));

  check('42d1-3d · một nhận xét: ô cũ hai nhận xét, sửa → một chữ, Hoàn tác về hai dòng; xoá bài có 5 điểm, 2 nhận xét → còn 2 dòng nhận xét, Hoàn tác đủ; đổi thang thấp hơn điểm 400; sửa một dòng ở Hồ sơ HV → bài riêng, bài chung không đổi', thu(() => {
    sach();
    const [a, b, c, d1, e] = ems;
    for (const [ten, nx] of [['Bài 1', 'Nghe kịp.'], ['Bài 2', 'Sai chính tả.']]) hs.themBaiTrenLop(GV, a, { classId: LOP, skill: 'listening', tuan, tenBai: ten, diem: 7, thang: 10, nhanXet: nx });
    hs.themBaiTrenLop(GV, b, { classId: LOP, skill: 'listening', tuan, nhanXet: 'Chỉ nhận xét.' });
    const hai = JSON.stringify(dong());
    const r = ghi(QL, { viec: 'nhan-xet', o: [{ hv: a, chu: 'Nghe kịp, sai chính tả.' }, { hv: b, chu: null }, { hv: c, chu: 'Mới.' }] });
    bang(dong().map((x) => [x.student_id, x.ten_bai, x.nhan_xet]), [[a, 'Bài 1', 'Nghe kịp, sai chính tả.'], [a, 'Bài 2', null], [c, null, 'Mới.']], 'gộp');
    lui(QL, r.luot);
    assert(JSON.stringify(dong()) === hai, `Hoàn tác nhận xét ${JSON.stringify(dong())}`);
    sach();
    const bai = baiMoi();
    ghi(GV, { viec: 'diem', bai, o: [a, b, c, d1, e].map((hv, i) => ({ hv, gt: i === 4 ? '-' : 5 + i })) });
    for (const hv of [a, b]) { const x = dong().find((y) => y.student_id === hv); hs.suaBaiTrenLop(GV, x.id, { skill: 'listening', tuan, tenBai: x.ten_bai, diem: x.diem, thang: x.thang, nhanXet: `NX ${hv}` }); }
    assert(dong().every((x) => x.bai_chung_id === bai), 'chỉ thêm nhận xét ở Hồ sơ HV: vẫn là bài chung');
    bang([dong()[4].khong_lam, dong()[4].diem], [1, null], 'không làm bài');
    bang(loi(() => ghi(GV, { viec: 'bai', id: bai, ten: 'Section 4', kieu: 'diem', thang: 6 })).message, '2 HV có điểm trên 6', 'thang thấp hơn điểm');
    const du = JSON.stringify([dong(), bcs()]);
    const x = ghi(GV, { viec: 'xoa-bai', id: bai });
    bang([dong().map((y) => [y.student_id, y.ten_bai, y.diem, y.nhan_xet, y.bai_chung_id]), bcs().length], [[[a, null, null, `NX ${a}`, null], [b, null, null, `NX ${b}`, null]], 0], 'xoá bài');
    lui(GV, x.luot);
    assert(JSON.stringify([dong(), bcs()]) === du, `Hoàn tác xoá bài\n${JSON.stringify([dong(), bcs()])}\n${du}`);
    const doi = ghi(GV, { viec: 'bai', id: bai, ten: 'Section 3', kieu: 'diem', thang: 20 });
    assert(dong().every((y) => y.ten_bai === 'Section 3' && y.thang === 20 && y.bai_chung_id === bai) && bcs()[0].ten === 'Section 3', 'đổi tên cả bài');
    lui(GV, doi.luot);
    assert(JSON.stringify([dong(), bcs()]) === du, 'Hoàn tác đổi tên');
    const kieu = ghi(GV, { viec: 'bai', id: bai, ten: 'Section 4', kieu: 'band' });
    bang(dong().map((y) => [y.student_id, y.bai_chung_id, y.khong_lam, d.kieuBai(y)]), [[a, null, 0, 'khong'], [b, null, 0, 'khong'], [e, bai, 1, 'band']], 'đổi cách chấm: bỏ điểm cũ, giữ nhận xét và "không làm"');
    lui(GV, kieu.luot);
    assert(JSON.stringify([dong(), bcs()]) === du, 'Hoàn tác đổi cách chấm');
    const m = dong().find((y) => y.student_id === c);
    hs.suaBaiTrenLop(GV, m.id, { skill: 'listening', tuan, tenBai: 'Tên khác', diem: 7, thang: 10, nhanXet: null });
    bang([dong().find((y) => y.id === m.id).bai_chung_id, dong().filter((y) => y.bai_chung_id === bai).length, bcs()[0].ten], [null, 4, 'Section 4'], 'sửa ở Hồ sơ HV');
    hs.suaBaiTrenLop(GV, m.id, { skill: 'listening', tuan, tenBai: 'Section 4', diem: 7, thang: 10, nhanXet: null, baiChungId: bai });
    bang(dong().find((y) => y.id === m.id).bai_chung_id, bai, 'Hoàn tác ở Hồ sơ HV: về bài chung');
  }));

  check('42d1-3e · bài riêng: thêm cho 1 HV kèm điểm, cho nhóm HV chưa điểm; sửa, xoá, Hoàn tác; bài chung chưa ai có điểm vẫn còn; band chưa chấm vẫn là band; id cũ đã bị dùng lại vẫn trả đúng dòng', thu(() => {
    sach();
    const [a, b] = ems;
    ghi(GV, { viec: 'bai', ten: 'Section 1', kieu: 'diem', thang: 10, hv: [a], gt: 8 });
    ghi(GV, { viec: 'bai', ten: 'Discussion', kieu: 'band', hv: [a, b] });
    ghi(GV, { viec: 'bai', ten: 'Chép', kieu: 'khong', hv: [b] });
    bang(dong().map((x) => [x.student_id, x.ten_bai, x.diem, x.band, d.kieuBai(x), x.bai_chung_id]),
      [[a, 'Section 1', 8, null, 'diem', null], [a, 'Discussion', null, null, 'band', null], [b, 'Discussion', null, null, 'band', null], [b, 'Chép', null, null, 'khong', null]], 'thêm');
    const x = dong()[1];
    const s = ghi(GV, { viec: 'bai', dong: x.id, ten: 'Discussion', kieu: 'band', gt: 6.5, moc: x.ghi_luc });
    bang([dong()[1].band, dong()[1].thang], [6.5, null], 'chấm');
    bang(loi(() => ghi(GV, { viec: 'bai', dong: x.id, ten: 'D', kieu: 'band', gt: 6, moc: x.ghi_luc })).status, 409, 'mốc cũ');
    lui(GV, s.luot);
    assert(JSON.stringify(dong()[1]) === JSON.stringify(x), 'Hoàn tác sửa bài riêng');
    const cuoi = dong()[3], xoa = ghi(GV, { viec: 'xoa-rieng', dong: cuoi.id });
    hs.themBaiTrenLop(GV, a, { classId: LOP, skill: 'reading', tuan, nhanXet: 'dùng lại id' });
    lui(GV, xoa.luot);
    bang(dong().map((y) => [y.student_id, y.ten_bai]), [[a, 'Section 1'], [a, 'Discussion'], [b, 'Discussion'], [b, 'Chép']], 'Hoàn tác xoá khi id đã dùng lại');
    bang((conn.prepare(`SELECT nhan_xet FROM bai_tren_lop WHERE class_id = ? AND skill = 'reading' AND tuan = ?`).all(LOP, tuan) as any[]).map((y) => y.nhan_xet), ['dùng lại id'], 'dòng kỹ năng khác không bị đè');
  }));

  check('42d1-4 · đọc: bài chung chưa HV nào có điểm vẫn trả về, tuần đó không tính là rỗng; tuần trước ở truocBai / truocLop, không lẫn; Hồ sơ HV trả khongLam; số câu không theo số HV', thu(() => {
    sach();
    const t0 = addDays(tuan, -7), [a] = ems;
    hs.themBaiTrenLop(GV, a, { classId: LOP, skill: 'listening', tuan: t0, tenBai: 'Tuần trước', diem: 6, thang: 10 });
    tdl.ghiTienDoLop(GV, LOP, { skill: 'listening', tuan: t0, noiDung: 'Part 1.' });
    const bai = baiMoi(), r = tdl.tienDoLop(P.w1Teacher, LOP, tuan);
    bang(r.baiChung.map((x: any) => [x.id, x.skill, x.ten, x.kieu, x.thang, x.sua]), [[bai, 'listening', 'Section 4', 'diem', 10, false]], 'bài chung');
    bang([r.bai.length, r.lop.length, r.ganNhat, r.truocBai.map((x: any) => x.tenBai), r.truocLop], [0, 0, null, ['Tuần trước'], [{ skill: 'listening', noiDung: 'Part 1.' }]], 'tuần trước');
    assert(tdl.tienDoLop(GV, LOP, tuan).baiChung[0].sua, 'GVCN sửa được');
    ghi(GV, { viec: 'diem', bai, o: [{ hv: a, gt: '-' }] });
    const h = hs.dsBaiTrenLop(GV, a).bai.find((x: any) => x.tenBai === 'Section 4');
    assert(h.khongLam && h.diem === null, `Hồ sơ HV ${JSON.stringify(h)}`);
    const dem = (kieu: string, fn: () => unknown) => { xoaNho(); let n = 0; chayTrongRequest(kieu, () => { const c0 = soCauSql(); fn(); n = soCauSql() - c0; }); return n; };
    const mot = dem('POST', () => ghi(GV, { viec: 'diem', bai, o: [{ hv: ems[1], gt: 7 }] })), lo = dem('POST', () => ghi(GV, { viec: 'diem', bai, o: ems.slice(2).map((hv) => ({ hv, gt: 7 })) }));
    let luot = 0; const de = dem('POST', () => { luot = ghi(GV, { viec: 'diem', bai, o: ems.map((hv) => ({ hv, gt: 9 })) }).luot; }), ht = dem('POST', () => lui(GV, luot)), doc1 = dem('GET', () => tdl.tienDoLop(GV, LOP, tuan));
    console.log(`    đo: ghi 1 HV ${mot} · ${ems.length - 2} HV ${lo} · ghi đè ${ems.length} HV ${de} · Hoàn tác ${ht} · GET ${doc1} câu`);
    assert(mot === lo, `số câu theo số HV: ${mot} ≠ ${lo}`);
    assert(Math.max(mot, lo, de) <= TRAN_GHI_LO.ghiTienDoLop && ht <= TRAN_GHI_LO.hoanTacTienDoLop, `trần ${de} ${ht}`);
  }));

  check('42d1-3f · khôi phục HV từ thùng rác: bài chung còn thì về bài chung; đã xoá, hoặc id nay là bài khác, thì thành bài riêng, vẫn khôi phục được', thu(() => {
    for (const kieu of ['con', 'xoa', 'khac'] as const) {
      sach();
      const bai = baiMoi(), hv = ems[0];
      ghi(GV, { viec: 'diem', bai, o: [{ hv, gt: 7 }] });
      const rac = xoaHV.xoaHocVien(P.admin, hv).thungRacId;
      if (kieu !== 'con') ghi(GV, { viec: 'xoa-bai', id: bai });
      if (kieu === 'khac') conn.prepare(`INSERT INTO bai_chung (id, class_id, skill, tuan, ten, kieu, thang, ghi_luc) VALUES (?, ?, 'listening', ?, 'Bài khác', 'diem', 10, 'x')`).run(bai, LOP, tuan);
      khoiPhucRac(P.admin, rac);
      bang(dong().map((x) => [x.ten_bai, x.diem, x.bai_chung_id]), [['Section 4', 7, kieu === 'con' ? bai : null]], kieu);
    }
  }));

  check('42d1-3g · hai GV ghi cùng lúc: ghi và Hoàn tác đọc bản đang có, so mốc TRONG giao dịch', () => {
    const s = doc('server/src/classes/ghiTienDo.ts');
    for (const ten of ['ghiLoTienDo', 'hoanTacLuotTienDo']) {
      const than = s.slice(s.indexOf(`export function ${ten}(`)), moTx = than.indexOf('return tx(() => {');
      assert(moTx > 0 && moTx < than.search(/cauBaiLop\(/), `${ten}: đọc trước khi mở giao dịch`);
    }
  });

  check('42d1-5a · web: bấm ô điểm chọn cả số ngay lúc nhấn (không setTimeout), xem tuần không gọi resolveWeek, ghi cả lớp một request (không gọi /bai-tren-lop theo HV), sau lưu không tải lại', () => {
    const luoi = doc('web/src/modules/classes/LuoiTienDo.tsx'), man = doc('web/src/modules/classes/TienDoLop.tsx'), loc = doc('web/src/ui/Filters.tsx');
    assert(/onMouseDown: nhanChon/.test(luoi) && /nhanChon = [^\n]*preventDefault\(\)[^\n]*focus\(\)[^\n]*select\(\)/.test(luoi), 'chọn số ngay lúc nhấn');
    assert(!/setTimeout\([^\n]*\.select\(/.test(luoi), 'setTimeout quanh select: gõ nhanh mất chữ số đầu');
    assert(!/resolveWeek/.test(man + luoi) && /<ThanhTuan /.test(man) && /if \(gon\) return <ThanhTuan /.test(loc), 'một thanh tuần dùng chung, xem tuần không tạo dòng report_periods');
    assert(!/api\.\w+[^\n]*bai-tren-lop/.test(man + luoi), 'ghi theo từng HV');
    assert(!/taiLai|td\.reload\(\)/.test(man), 'sau lưu tải lại');
    assert(/useChanRoiNhap\(/.test(luoi) && /taoOLuu\(/.test(luoi), 'chữ chưa lưu');
  });
}
