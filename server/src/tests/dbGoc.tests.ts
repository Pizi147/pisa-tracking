/** PHÉP KIỂM CN-1 — DB gốc (`dbGoc.ts`): tệp `DOC_LAP` chạy trên bản chép DB ngay sau seed, không lọt sang / từ DB chuỗi. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import Database from 'libsql';
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runDbGocTests(t: YThucTestKit) {
  const { check, assert, conn, classId } = t;
  const { db } = await import('../db.ts');
  const { moBanGoc, chiaThamLam, nhomCuaTep } = await import('./dbGoc.ts');
  const { chiaGoi } = await import('./chiaNhom.ts');
  const { docMoiBang } = await import('./khungGhiGop.ts');
  const { chepDbKiem } = await import('./banSaoDb.ts');
  const { scoringModeOf } = await import('../fasttrack/skillSchedule.ts');
  const { batBienDb } = await import('./prTk.tests.ts');
  const { emailThu } = await import('../seed/emailThu.ts');
  console.log('\nCN-1 · DB gốc');
  const dem = (c: any) => (c.prepare('SELECT COUNT(*) n FROM assessment_attempts').get() as any).n as number;
  const ten = (c: any, id: number) => (c.prepare('SELECT full_name n FROM students WHERE id = ?').get(id) as any).n as string;

  check('DG-1 · bản gốc: COUNT(*) assessment_attempts qua conn mới = số ngay sau seed; ghi một HV vào bản gốc không thấy ở chuỗi', () => {
    const b = moBanGoc('dg1');
    try {
      assert(b.conn !== conn && db() === b.conn, 'db() trỏ bản gốc');
      assert(dem(b.conn) === dem(conn) && dem(conn) > 0, `${dem(b.conn)} vs ${dem(conn)}`);   // chuỗi lúc này mới qua seed + prSeedUx (chỉ đọc)
      assert((b.conn.prepare('SELECT MAX(id) m FROM students').get() as any).m === t.seedMax.students, 'HV seed');
      b.conn.prepare('UPDATE students SET full_name = ? WHERE id = 1').run('DG-1 gốc');
      assert(ten(b.conn, 1) === 'DG-1 gốc' && ten(conn, 1) !== 'DG-1 gốc', 'chuỗi không thấy');
    } finally { b.dong(); }
    assert(db() === conn, 'dong() trả kết nối chuỗi');
  });

  check('DG-2 · chepDbKiem trong lúc mở bản gốc chép đúng tệp bản gốc (HV vừa ghi có trong bản sao)', () => {
    const b = moBanGoc('dg2');
    try {
      b.conn.prepare('UPDATE students SET full_name = ? WHERE id = 1').run('DG-2 gốc');
      const { tep } = chepDbKiem('dg2');
      const ban = new Database(tep);
      try { assert(ten(ban, 1) === 'DG-2 gốc', ten(ban, 1)); } finally { ban.close(); }
    } finally { b.dong(); }
  });

  check('DG-3 · đổi sysconfig + cách chấm + số đếm email thử trong bản gốc A → mở bản gốc B đọc lại giá trị seed', () => {
    const lop = classId('MB FT 101');
    const cfg = (c: any) => (c.prepare(`SELECT value v FROM demo_config WHERE key = 'normal_pass_threshold'`).get() as any).v;
    const seedCfg = cfg(conn);
    const seedMode = scoringModeOf({ class_id: lop });
    let emailA = '';
    const a = moBanGoc('dg3a');
    try {
      a.conn.prepare(`UPDATE demo_config SET value = '0.1' WHERE key = 'normal_pass_threshold'`).run();
      a.conn.prepare(`UPDATE programmes SET scoring_mode = ? WHERE code = (SELECT programme_code FROM classes WHERE id = ?)`).run(seedMode === 'band' ? 'ratio' : 'band', lop);
      assert(scoringModeOf({ class_id: lop }) !== seedMode, 'A thấy cách chấm vừa đổi (bộ nhớ đệm đã bỏ khi mở)');
      emailA = emailThu(); emailThu();
    } finally { a.dong(); }
    const b = moBanGoc('dg3b');
    try {
      assert(cfg(b.conn) === seedCfg, `B: ${cfg(b.conn)}`);
      assert(scoringModeOf({ class_id: lop }) === seedMode, 'B: cách chấm seed (không giữ bộ nhớ đệm của A)');
      assert(emailThu() === emailA, 'B: email thử đếm lại từ số lúc chụp gốc (HV tạo trong B không phụ thuộc A)');
    } finally { b.dong(); }
    assert(scoringModeOf({ class_id: lop }) === seedMode, 'chuỗi: cách chấm seed');
  });

  check('DG-4 · hàm ném lỗi giữa chừng → sau dong() db() === kết nối chuỗi, inTransaction false', () => {
    const b = moBanGoc('dg4');
    let nem = false;
    try {
      b.conn.exec('BEGIN IMMEDIATE');
      b.conn.prepare('UPDATE students SET full_name = ? WHERE id = 1').run('DG-4');
      throw new Error('giả lỗi');
    } catch { nem = true; } finally { b.dong(); }
    assert(nem && db() === conn && !conn.inTransaction && ten(conn, 1) !== 'DG-4', 'trả chuỗi sạch');
  });

  check('DG-5 · tệp giả để lại dòng vi phạm bất biến trên bản gốc → batBienDb ném', () => {
    const b = moBanGoc('dg5');
    try {
      const kit = { conn: b.conn, assert, seedMax: t.seedMax };
      batBienDb(kit);   // bản gốc sạch
      const cy = (b.conn.prepare(`SELECT id FROM learning_cycles WHERE status = 'active' LIMIT 1`).get() as any).id;
      b.conn.prepare(`DELETE FROM ban_chup_lo_trinh WHERE cycle_id = ?`).run(cy);
      b.conn.prepare(`UPDATE learning_cycles SET status = 'completed' WHERE id = ?`).run(cy);
      let nem = false;
      try { batBienDb(kit); } catch { nem = true; }
      assert(nem, 'lộ trình đóng thiếu bản chụp phải đỏ');
    } finally { b.dong(); }
  });

  check('DG-6 · chiaThamLam: 3 nhóm, thời gian {a:5, b:4, c:3, d:3} + chuỗi 2 → không nhóm nào vượt nhóm nhẹ nhất quá tệp lớn nhất; tệp ngoài DOC_LAP → 1; SO_NHOM 1 → mọi tệp 1', () => {
    const tg = { a: 5, b: 4, c: 3, d: 3 };
    const m = chiaThamLam(tg, 2, 3);
    assert([...m.keys()].sort().join() === 'a,b,c,d', JSON.stringify([...m]));
    const tai = [2, 0, 0];
    for (const [ten, k] of m) tai[k - 1] += (tg as any)[ten];
    assert(Math.max(...tai) - Math.min(...tai) <= 5, `tải ${tai}`);
    /* CN-3a (rà #743): kiểm thật hàm run.ts dùng (`nhomCuaTep`) — trước `(m.get('x') ?? 1) === 1` luôn đúng. */
    const ngoai = [...m.entries()].find(([, k]) => k !== 1)![0];   // tệp ở nhóm ≠ 1 khi độc lập
    assert(nhomCuaTep(m, false, ngoai) === 1, 'tệp ngoài DOC_LAP (chuỗi) → nhóm 1 dù có trong bảng chia');
    assert(nhomCuaTep(m, true, ngoai) === m.get(ngoai), 'tệp độc lập → nhóm theo bảng chia');
    assert(nhomCuaTep(m, true, 'x') === 1, 'tệp độc lập chưa có trong bảng chia → nhóm 1');
    assert([...chiaThamLam(tg, 2, 1).values()].every((k) => k === 1), 'một nhóm → mọi tệp 1');
    assert(JSON.stringify([...chiaThamLam(tg, 2, 3)]) === JSON.stringify([...m]), 'tất định');
  });

  const { docGio, gopGio, GIO_MAC_DINH, dsDangKy, docChiNhom } = await import('./chayNhom.ts');

  check('DG-7 · gopGio: tệp không chạy giữ giờ cũ, tên đã bỏ đăng ký thì mất, tệp mới vào; xếp theo tên, làm tròn 100 ms; nửa check không có nhóm 1 giữ giờ chuỗi cũ', () => {
    const cu = { chuoi: 5000, tep: { b: 200, daXoa: 900, a: 300 } };
    const g = gopGio(cu, { chuoi: 6049, tep: { b: 1234, c: 7 } }, ['c', 'b', 'a', 'b', 'chuaChay']);
    assert(JSON.stringify(g) === JSON.stringify({ chuoi: 6000, tep: { a: 300, b: 1200, c: 100 } }), JSON.stringify(g));
    assert(gopGio(cu, { tep: {} }, ['a']).chuoi === 5000, 'không đo chuỗi → giữ');
  });

  check('DG-8 · docGio: bảng giờ thiếu / hỏng / sai dạng → cảnh báo, mọi tệp tính mặc định, không ném', () => {
    const thuMuc = fs.mkdtempSync(path.join(os.tmpdir(), 'z2-gio-'));
    const tep = path.join(thuMuc, 'gio.json');
    const canhBao: string[] = [];
    const cu = console.warn;
    console.warn = (...x: unknown[]) => { canhBao.push(x.join(' ')); };
    try {
      for (const noiDung of [null, '{ hỏng', '{}', '{"chuoi":1,"tep":{"a":"x"}}']) {
        if (noiDung !== null) fs.writeFileSync(tep, noiDung);
        assert(JSON.stringify(docGio(tep)) === JSON.stringify({ chuoi: GIO_MAC_DINH, tep: {} }), `${noiDung}`);
      }
      assert(canhBao.length === 4, `${canhBao.length} cảnh báo`);
      fs.writeFileSync(tep, '{"chuoi":1,"tep":{"a":2}}');
      assert(docGio(tep).tep.a === 2 && canhBao.length === 4, 'bảng đúng thì đọc, không cảnh báo');
      assert(Object.keys(docGio().tep).length > 0 && canhBao.length === 4, 'bảng trong kho đọc được');
    } finally { console.warn = cu; fs.rmSync(thuMuc, { recursive: true, force: true }); }
  });

  check('DG-9 · chia 6 nhóm từ danh sách đăng ký thật: hợp hai nửa = đủ mọi tệp, không tệp nào ở hai nhóm; cùng bảng giờ → cùng cách chia; tệp chuỗi ở nhóm 1', () => {
    const ds = dsDangKy(), chuoi = new Set(['dbGoc', 'prYt4']), gio = docGio();
    assert(ds.length > 600 && chuoi.size === ds.filter((x) => chuoi.has(x)).length, `${ds.length} tệp đăng ký`);
    const chiaRa = () => {
      const m = chiaThamLam(Object.fromEntries(ds.filter((x) => !chuoi.has(x)).map((x) => [x, gio.tep[x] ?? GIO_MAC_DINH])), gio.chuoi, 6);
      return [1, 2, 3, 4, 5, 6].map((k) => ds.filter((x) => nhomCuaTep(m, !chuoi.has(x), x) === k));
    };
    const nhom = chiaRa();
    const nua = (cs: number[]) => cs.flatMap((k) => nhom[k - 1]);
    const hop = [...nua(docChiNhom('1,2,3', 6)), ...nua(docChiNhom('4,5,6', 6))];
    assert(hop.length === ds.length && new Set(hop).size === ds.length, `hai nửa ${hop.length}, khác nhau ${new Set(hop).size}, đăng ký ${ds.length}`);
    assert(nhom.every((x) => x.length > 0) && [...chuoi].every((x) => nhom[0].includes(x)), 'nhóm nào cũng có tệp; chuỗi ở nhóm 1');
    assert(JSON.stringify(chiaRa()) === JSON.stringify(nhom), 'tất định');
  });

  check('DG-10 · PISA_CHI_NHOM: không đặt → mọi nhóm; số ngoài 1…N, trùng, rỗng, chữ lạ → ném', () => {
    assert(docChiNhom(undefined, 3).join() === '1,2,3' && docChiNhom('6, 4,5', 6).join() === '4,5,6', 'đọc đúng');
    for (const sai of ['', ' ', '0', '7', '1,1', '1,,2', '1,2,', 'a', '1.5', '-1']) {
      let loi = '';
      try { docChiNhom(sai, 6); } catch (e) { loi = (e as Error).message; }
      assert(/PISA_CHI_NHOM/.test(loi), `"${sai}" phải bị từ chối`);
    }
  });

  check('DG-11 · chiaGoi: đủ mọi tệp, không tệp nào hai lần; tệp chưa có giờ đứng đầu một mình; gói không quá giờ trần trừ khi một tệp đã quá', () => {
    const g: Record<string, number> = { a: 90_000, b: 20_000, c: 6_000, d: 5_000, e: 100 };
    assert(JSON.stringify(chiaGoi(['e', 'moi', 'c', 'a', 'd', 'b'], (x) => g[x])) === JSON.stringify([['moi'], ['a'], ['b'], ['c', 'd', 'e']]), JSON.stringify(chiaGoi(['e', 'moi', 'c', 'a', 'd', 'b'], (x) => g[x])));
    const ds = dsDangKy(), gio = docGio(), goi = chiaGoi(ds, (x) => gio.tep[x]);
    assert(goi.flat().length === ds.length && new Set(goi.flat()).size === ds.length && goi.every((x) => x.length > 0), `${goi.flat().length} / ${ds.length}`);
  });

  check('DG-12 · docMoiBang: dùng lại bảng không đổi mà kết quả vẫn y như đọc thẳng — đổi giá trị, đổi kiểu, NULL và chuỗi rỗng, byte, xoá dòng, thêm cột, bảng mới', () => {
    const d = new Database(':memory:'), thang = () => JSON.stringify((d.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as any[])
      .map(({ name }) => [name, (d.prepare(`SELECT * FROM "${name}"`).all() as any[]).map((r) => JSON.stringify(r)).sort()]));
    const doc = docMoiBang(d, (x) => x), dung = (buoc: string) => assert(JSON.stringify([...doc()]) === thang(), buoc);
    d.exec("CREATE TABLE a (id INTEGER PRIMARY KEY, x, \"KEY\" TEXT); CREATE TABLE b (y); INSERT INTO a VALUES (1, 5, 'm'), (2, NULL, 'n'); INSERT INTO b VALUES ('it''s')");
    dung('lần đầu');
    const b1 = doc().get('b');
    for (const sql of ["UPDATE a SET x = 6 WHERE id = 1", "UPDATE a SET x = '6' WHERE id = 1", "UPDATE a SET x = '' WHERE id = 2", "UPDATE a SET x = x'00ff' WHERE id = 2", 'DELETE FROM a WHERE id = 1',
      'ALTER TABLE a ADD COLUMN z DEFAULT 1', 'CREATE TABLE c (t); INSERT INTO c VALUES (1)', 'DELETE FROM a']) { d.exec(sql); dung(sql); }
    assert(doc().get('b') === b1, 'bảng không đổi: dùng lại, không đọc lại');
    d.close();
  });
}
