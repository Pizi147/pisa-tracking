/**
 * PHÉP KIỂM ĐỢT 20 · VIỆC 3 (N387) — lần mở ĐẦU của bốn trang nặng (Case, hồ sơ HV, HV theo lớp, hồ sơ lớp): câu không chờ nhau đi chung lượt mạng (`docTruoc`).
 * Gọi API thật qua Turso giả trên CHÍNH tệp SQLite của phép kiểm; tắt nhớ câu (Việc 1) và một kết nối mỗi lô, để một lô đếm một lượt. "Đường cũ" = `DOC_THANG=0`.
 */
import http from 'node:http';
import type Database from 'libsql';
import { tepDbDangDung } from './banSaoDb.ts';
import { moTursoGia } from './prDot19.tests.ts';
import { TRAN_LUOT_HV_LOP } from './tocDoDuong.ts';
import type { YThucTestKit } from './yThuc.tests.ts';

/**
 * Trần lượt mạng lần mở đầu, mọi vai (kế hoạch Việc 3). Hồ sơ lớp: kế hoạch 25, `hoSo` là mức đạt được — riêng `myWork` của "Việc của tôi" đọc nối đuôi 20–24 lượt
 * (`hoSoViec`), PTA cho dừng ở đây thay vì chẻ hàm đó; phần còn lại của hồ sơ là `hoSoBang`.
 */
const TRAN_LUOT = { case: 10, caseThe: 8, hv: 20, hvLop: TRAN_LUOT_HV_LOP.mac, hvLopSos: TRAN_LUOT_HV_LOP.kemSos, hvLopTim: TRAN_LUOT_HV_LOP.tim, hoSo: 32, hoSoBang: 12, hoSoViec: 24 };

export async function runPrDot20cTests(t: YThucTestKit) {
  const { checkAsync, assert, conn } = t as any;
  const dbMod: any = await import('../db.ts');
  const { createApp } = await import('../app.ts');
  const { cauTruocChuaDung } = await import('../platform/nguCanhRequest.ts');
  const { createSession, datGocNhin, SESSION_COOKIE } = await import('../auth.ts');
  console.log('\nĐỢT 20 · Việc 3 · Gửi trước câu đọc của bốn trang nặng (N387)');

  const gia = await moTursoGia(tepDbDangDung());
  const mo = (cu = false): Database.Database => {
    const truoc = process.env.DOC_THANG;
    if (cu) process.env.DOC_THANG = '0'; else delete process.env.DOC_THANG;
    try { return dbMod.moKetNoiTurso(gia.url, 'gia'); } finally { if (truoc === undefined) delete process.env.DOC_THANG; else process.env.DOC_THANG = truoc; }
  };
  const [moi, cu] = [mo(), mo(true)];
  /* Câu gửi trước mà request không dùng tới, đọc ngay lúc trả lời. */
  let thua: string[] = [];
  const app = createApp();
  const may = http.createServer((q, r) => { const end = r.end; r.end = function (this: any, ...a: any[]) { thua = cauTruocChuaDung(); return (end as any).apply(this, a); } as any; app(q as any, r as any); }).listen(0);
  type Tra = { ma: number; than: string; luot: number; cau: number; thua: string[] };
  const goi = async (c: Database.Database, token: string, url: string): Promise<Tra> => {
    /* Lượt quét nền còn hạn: không quét lẫn vào số đo. */
    conn.prepare("UPDATE moc_he_thong SET luc = ?, ngay = (SELECT value FROM demo_config WHERE key = 'demo_date') WHERE khoa LIKE 'quet:%'").run(new Date().toISOString());
    dbMod.datKetNoiChoPhepKiem(c);
    await gia.dem();
    try {
      const r = await fetch(`http://127.0.0.1:${(may.address() as any).port}/api${url}`, { headers: { cookie: `${SESSION_COOKIE}=${token}` } });
      const than = await r.text();
      const d = await gia.dem();
      return { ma: r.status, than, luot: d.luot, cau: d.cau.length, thua };
    } finally { dbMod.datKetNoiChoPhepKiem(conn); }
  };
  const ds = (sql: string, ...a: unknown[]) => (conn.prepare(sql).all(...a) as any[]).map((r) => r.id as number);
  const LOP = ds("SELECT id FROM classes WHERE code = 'MB FT 101'")[0];
  const CN = ds('SELECT branch_id AS id FROM classes WHERE id = ?', LOP)[0];
  const LOP_THUONG = ds(`SELECT c.id FROM classes c WHERE c.is_fast_track = 0 AND c.status = 'active' AND c.branch_id = ?
    ORDER BY (SELECT COUNT(*) FROM enrollments e WHERE e.class_id = c.id AND e.status = 'active') DESC, c.id LIMIT 1`, CN)[0];
  const vai = (key: string) => ds(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id AND u.status = 'active'
    WHERE r.key = ? AND ur.status = 'active' ORDER BY (ur.branch_id = ?) DESC, ur.id LIMIT 1`, key, CN)[0];
  const day = (lop: number, core: number) => ds("SELECT user_id AS id FROM teacher_assignments WHERE class_id = ? AND is_core = ? AND status = 'active' ORDER BY id LIMIT 1", lop, core)[0];
  const VAI = ([['GVCN', day(LOP, 1), 'teacher'], ['GVBM', day(LOP, 0), 'teacher'], ['GVCN lớp thường', day(LOP_THUONG, 1), 'teacher'], ['Head', vai('manager'), 'manager'], ['QT', vai('system_admin'), 'system_admin'],
    ...['consultant', 'cx', 'office_admin', 'branch_director', 'scheduler', 'lead_consultant'].map((k) => [k, vai(k), k])] as [string, number | undefined, string][])
    .filter((v): v is [string, number, string] => !!v[1]).map(([ten, id, goc]) => { const token = createSession(id); try { datGocNhin(token, goc); } catch { /* vai không có góc nhìn riêng */ } return [ten, token] as const; });
  /* Case nhiều dạng: mỗi trạng thái × (có / không PA) một Case, ưu tiên HV hai lớp mẫu. */
  const CASE = ds(`SELECT MIN(sc.id) AS id FROM sos_cases sc LEFT JOIN enrollments e ON e.student_id = sc.student_id AND e.status = 'active' AND e.class_id IN (?, ?)
    GROUP BY sc.status, sc.origin_kind, e.class_id IS NOT NULL, EXISTS (SELECT 1 FROM case_interventions iv WHERE iv.case_id = sc.id) ORDER BY id LIMIT 14`, LOP, LOP_THUONG);
  const HV = [...ds(`SELECT e.student_id AS id FROM enrollments e WHERE e.class_id IN (?, ?) AND e.status = 'active'
    ORDER BY (SELECT COUNT(*) FROM sos_cases s WHERE s.student_id = e.student_id) DESC, e.student_id LIMIT 3`, LOP, LOP_THUONG), ...ds("SELECT id FROM students WHERE status <> 'active' ORDER BY id LIMIT 1"),
    ...ds("SELECT id FROM students s WHERE status = 'active' AND NOT EXISTS (SELECT 1 FROM sos_cases c WHERE c.student_id = s.id) ORDER BY id LIMIT 1")];
  const FT = 'overview,roster,hvCu,diemTheoLuot,viecCuaToi,xoaKetThuc,cases';
  const HO_SO = [LOP, LOP_THUONG].flatMap((l) => [`/classes/${l}/ho-so?phan=${FT}&tuy=1`]);

  const gon = (s: string) => s.replace(/\s+/g, ' ').trim().slice(0, 110);
  const soTrang = async (urls: string[], tran: number, moDuoc = VAI.length) => {
    const sai = new Set<string>();
    let ok = 0, cao = 0;
    await goi(moi, VAI[0][1], urls[0]);   // bảng dùng chung cả tiến trình (lớp, chương trình, cấu hình) nạp một lần, như đường cũ
    for (const [ten, token] of VAI) for (const url of urls) {
      await goi(cu, token, url);   // bảng nhớ theo tiến trình đã ấm
      const a = await goi(cu, token, url), b = await goi(moi, token, url);
      if (a.ma === 200) ok++;
      cao = Math.max(cao, b.luot);
      if (a.ma !== b.ma || a.than !== b.than) sai.add(`${ten} ${url}: khác đường cũ (${a.ma} · ${b.ma})`);
      if (b.luot > tran) sai.add(`${ten} ${url}: ${b.luot} lượt (trần ${tran}), ${b.cau} câu`);
      for (const x of b.thua) sai.add(`${ten} ${url} gửi thừa: ${gon(x)}`);
    }
    if (ok < moDuoc) sai.add(`chỉ ${ok} lần mở được — ca vô nghĩa`);
    console.log(`    ${ok} lần mở được, nhiều nhất ${cao} lượt`);
    assert(!sai.size, [...sai].slice(0, 30).join('\n      '));
  };

  /** Đợt 24d lỗi 7: mỗi lớp mẫu có 3 HV vừa chuyển sang lớp kia (HV có Case trước) và 1 HV tạm dừng — nhóm "HV cũ" có hàng ở cả lớp FT lẫn lớp thường. Ghi thẳng tệp (Turso giả đọc tệp), xong trả lại. */
  const coHvCu = async (fn: () => Promise<void>) => {
    const ngay = new Date(Date.parse(`${(conn.prepare("SELECT value FROM demo_config WHERE key = 'demo_date'").get() as any).value}T00:00:00Z`) - 5 * 86400000).toISOString().slice(0, 10);
    const roi = [LOP, LOP_THUONG].flatMap((l) => (conn.prepare(`SELECT e.* FROM enrollments e WHERE e.class_id = ? AND e.status = 'active'
      ORDER BY EXISTS (SELECT 1 FROM sos_cases s WHERE s.student_id = e.student_id) DESC, e.id LIMIT 3`).all(l) as any[]).map((e) => ({ ...e, den: l === LOP ? LOP_THUONG : LOP })));
    const dung = [LOP, LOP_THUONG].map((l) => conn.prepare("SELECT e.id, e.student_id, s.status FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = ? AND e.status = 'active' ORDER BY e.id DESC LIMIT 1").get(l) as any);
    const moi: number[] = [];
    try {
      for (const e of roi) {
        conn.prepare("UPDATE enrollments SET status = 'transferred', ended_at = ? WHERE id = ?").run(ngay, e.id);
        moi.push(Number(conn.prepare("INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)").run(e.student_id, e.den, ngay, `${ngay}T00:00:00.000Z`).lastInsertRowid));
      }
      for (const e of dung) { conn.prepare("UPDATE enrollments SET status = 'paused' WHERE id = ?").run(e.id); conn.prepare("UPDATE students SET status = 'inactive' WHERE id = ?").run(e.student_id); }
      for (const l of [LOP, LOP_THUONG]) {
        const r = await goi(cu, VAI[l === LOP ? 0 : VAI.findIndex(([ten]) => ten === 'GVCN lớp thường')][1], `/classes/${l}/hv-cu`);
        assert(r.ma === 200 && JSON.parse(r.than).length >= 3, `lớp ${l}: nhóm HV cũ phải có từ 3 HV (${r.ma}) — ca vô nghĩa`);
      }
      await fn();
    } finally {
      for (const e of dung) { conn.prepare("UPDATE enrollments SET status = 'active' WHERE id = ?").run(e.id); conn.prepare('UPDATE students SET status = ? WHERE id = ?').run(e.status, e.student_id); }
      for (const id of moi) conn.prepare('DELETE FROM enrollments WHERE id = ?').run(id);
      for (const e of roi) conn.prepare('UPDATE enrollments SET status = ?, ended_at = ? WHERE id = ?').run(e.status, e.ended_at, e.id);
    }
  };

  /** Đợt 28d Việc 5: một Case có PA đang chạy, kèm hai thẻ của PA (đã trả lời, đang chờ) và một thẻ của Case — mỗi thẻ đủ người xin, người duyệt, HV, lớp. Xong trả lại. */
  const coThe = async (fn: (id: number) => Promise<void>) => {
    const ca = conn.prepare(`SELECT sc.id, sc.student_id AS hv, e.class_id AS lop, MIN(iv.id) AS pa FROM sos_cases sc JOIN enrollments e ON e.student_id = sc.student_id AND e.status = 'active' AND e.class_id = ?
      JOIN case_interventions iv ON iv.case_id = sc.id WHERE sc.status <> 'done' GROUP BY sc.id ORDER BY SUM(iv.status = 'started') DESC, sc.id LIMIT 1`).get(LOP) as { id: number; hv: number; lop: number; pa: number } | undefined;
    assert(ca, 'không có Case mẫu — ca vô nghĩa');
    const them: number[] = [], luc = '2026-01-05T02:00:00.000Z';
    const the = (loai: string, dt: string, id: number, tt: string, duyet: number | null) => them.push(Number(conn.prepare(`INSERT INTO yeu_cau_duyet (loai, phan_loai, doi_tuong_loai, doi_tuong_id, hoc_vien_id, lop_id, chi_nhanh_id,
      nguoi_xin, ly_do, trang_thai, nguoi_duyet, tao_luc, xu_ly_luc) VALUES (?, 'hoc_vu', ?, ?, ?, ?, ?, ?, 'thử 28d', ?, ?, ?, ?)`).run(loai, dt, id, ca!.hv, ca!.lop, CN, day(LOP, 1), tt, duyet, luc, duyet ? luc : null).lastInsertRowid));
    try {
      the('xin_y_kien', 'intervention', ca!.pa, 'da_tra_loi', vai('manager'));
      the('de_xuat_pa', 'intervention', ca!.pa, 'cho', null);
      the('xin_xoa', 'sos_case', ca!.id, 'cho', null);
      const r = JSON.parse((await goi(cu, VAI.find(([ten]) => ten === 'Head')![1], `/cases/${ca!.id}`)).than);
      assert(JSON.stringify(r).split('thử 28d').length > 3, 'Case phải ra đủ ba thẻ — ca vô nghĩa');
      await fn(ca!.id);
    } finally { for (const id of them) conn.prepare('DELETE FROM yeu_cau_duyet WHERE id = ?').run(id); }
  };

  const env = { NHO_CAU: process.env.NHO_CAU, DOC_KET_NOI: process.env.DOC_KET_NOI };
  Object.assign(process.env, { NHO_CAU: '0', DOC_KET_NOI: '1' });
  const [log, loi] = [console.warn, console.error];
  try {
    await checkAsync(`DC-1 · trang Case mọi vai: nội dung như đường cũ, không câu thừa, không quá ${TRAN_LUOT.case} lượt mạng`, () => soTrang(CASE.map((id) => `/cases/${id}`), TRAN_LUOT.case));
    await checkAsync(`DC-1b · trang Case có thẻ Xin ý kiến, Đề xuất PA và thẻ của Case, mọi vai: nội dung như đường cũ, không câu thừa, không quá ${TRAN_LUOT.caseThe} lượt mạng`, () => coThe((id) => soTrang([`/cases/${id}`], TRAN_LUOT.caseThe, VAI.length - 1)));
    await checkAsync(`DC-2 · hồ sơ HV mọi vai: nội dung như đường cũ, không câu thừa, không quá ${TRAN_LUOT.hv} lượt mạng`, () => soTrang(HV.map((id) => `/students/${id}`), TRAN_LUOT.hv));
    await checkAsync(`DC-3 · HV theo lớp mọi vai: nội dung như đường cũ, không câu thừa, không quá ${TRAN_LUOT.hvLop} lượt mạng (kèm số SOS ${TRAN_LUOT.hvLopSos}, tìm ${TRAN_LUOT.hvLopTim})`, async () => {
      await soTrang(['/hoc-vien-lop', '/hoc-vien-lop?goc=sos', '/hoc-vien-lop?tvv=-'], TRAN_LUOT.hvLop);
      await soTrang(['/hoc-vien-lop?kem=sos-dem'], TRAN_LUOT.hvLopSos);
      await soTrang(['/hoc-vien-lop?q=an&them=1'], TRAN_LUOT.hvLopTim);
    });
    await checkAsync(`DC-4 · hồ sơ lớp mọi vai: nội dung như đường cũ, không câu thừa, không quá ${TRAN_LUOT.hoSo} lượt mạng (tổng quan + bảng HV ${TRAN_LUOT.hoSoBang}, Việc của tôi ${TRAN_LUOT.hoSoViec})`, async () => {
      await soTrang(HO_SO, TRAN_LUOT.hoSo);
      await coHvCu(() => soTrang([...HO_SO, ...[LOP, LOP_THUONG].map((l) => `/classes/${l}/ho-so?phan=overview,roster,hvCu`)], TRAN_LUOT.hoSo));
      await soTrang([LOP, LOP_THUONG].map((l) => `/classes/${l}/ho-so?phan=overview,roster`), TRAN_LUOT.hoSoBang);
      await soTrang([LOP, LOP_THUONG].flatMap((l) => [`/classes/${l}/ho-so?phan=viecCuaToi,xoaKetThuc`, `/classes/${l}/viec-theo-em`]), TRAN_LUOT.hoSoViec);
    });

    await checkAsync('DC-6 · danh sách cột điểm gửi gói đủ mọi cột của bảng điểm', async () => {
      const { COT_DIEM } = await import('../fasttrack/attempts.ts');
      const that = (conn.prepare('PRAGMA table_info(assessment_scores)').all() as any[]).map((c) => String(c.name));
      assert(JSON.stringify([...COT_DIEM].sort()) === JSON.stringify(that.sort()), `lệch cột: ${that.filter((c) => !COT_DIEM.includes(c)).concat(COT_DIEM.filter((c) => !that.includes(c))).join(', ')}`);
    });
    await checkAsync('DC-5 · một lượt mạng hỏng ở bất kì đâu: hoặc báo lỗi, hoặc ra đúng như đường cũ — không lặng lẽ sai', async () => {
      const sai: string[] = [];
      console.warn = console.error = () => {};
      const token = VAI.find(([ten]) => ten === 'Head')![1];
      for (const url of [`/cases/${CASE[0]}`, `/students/${HV[0]}`, '/hoc-vien-lop', HO_SO[0]]) {
        await goi(cu, token, url);
        const dung = await goi(cu, token, url), { luot } = await goi(moi, token, url);
        let ra = 0;
        for (let k = 0; k < luot; k++) {
          await gia.cheDo({ http: { ma: 500, n: 1, sau: k } });
          const r = await goi(moi, token, url);
          await gia.cheDo({});
          if (r.ma === 200) { ra++; if (r.than !== dung.than) sai.push(`${url} lượt ${k + 1}/${luot}: nội dung khác`); } else if (r.ma < 500) sai.push(`${url} lượt ${k + 1}/${luot}: mã ${r.ma}`);
        }
        if (!ra) sai.push(`${url}: không lượt nào hỏng mà vẫn ra — ca vô nghĩa`);
      }
      assert(!sai.length, sai.join('\n      '));
    });
  } finally {
    console.warn = log; console.error = loi;
    for (const [k, v] of Object.entries(env)) if (v === undefined) delete process.env[k]; else process.env[k] = v;
    dbMod.datKetNoiChoPhepKiem(conn);
    may.close(); may.closeAllConnections();
    gia.dong();
  }
}
