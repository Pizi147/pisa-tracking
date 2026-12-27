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
}
