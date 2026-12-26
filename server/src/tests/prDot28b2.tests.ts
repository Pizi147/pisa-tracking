/**
 * PHÉP KIỂM ĐỢT 28b · VIỆC 5b–5e (N437) — đọc trước cho trang mở lần đầu: Ý thức HV, Trao đổi với PH, bài trên lớp, hồ sơ lớp, bảng HV, Chấm, điểm theo lượt,
 * lượt Test, lịch Test, Tổng quan. Cùng cách đo với `prDot20c` (API thật qua Turso giả, tắt nhớ câu, một kết nối mỗi lô). "Đường cũ" = `DOC_THANG=0`.
 */
import http from 'node:http';
import type Database from 'libsql';
import { tepDbDangDung } from './banSaoDb.ts';
import { moTursoGia } from './prDot19.tests.ts';
import type { YThucTestKit } from './yThuc.tests.ts';

/** Trần lượt mạng lần mở đầu, mọi vai — mức đạt được (đích kế hoạch 6 / 8; chỗ cao hơn có lý do ở `ban-giao-dot-28b2.md`). */
const TRAN = {
  yThucHv: 7, baiTrenLop: 6, baoPh: 12, viecBaoPh: /* Đợt 39d: 9 → 10, tên người theo dõi việc chính */ 10, viecVanHanh: 10,
  roster: 9, cham: 6, dsLuot: 6, bangLuot: 8, yThucLop: 11,
  luot: 10, lichTest: 11,
  tongQuan: 10, tongQuanKem: 30, tvvEm: 8,   // kèm việc: gồm cả `myWork`
};
/** Câu gửi thừa được phép: hai phần cùng lượt hỏi hai tập lượt Test giao nhau (Tổng quan), hai tập lớp giao nhau (lịch Test). Chờ nhau thì hết thừa nhưng thêm lượt mạng. */
const THUA = { lichTest: 1, tongQuan: 2, rosterNgoai: 1 };

export async function runPrDot28b2Tests(t: YThucTestKit) {
  const { checkAsync, assert, conn } = t as any;
  const dbMod: any = await import('../db.ts');
  const { createApp } = await import('../app.ts');
  const { cauTruocChuaDung } = await import('../platform/nguCanhRequest.ts');
  const { createSession, datGocNhin, SESSION_COOKIE } = await import('../auth.ts');
  console.log('\nĐỢT 28b · Việc 5b–5e · Đọc trước cho trang mở lần đầu (N437)');

  const gia = await moTursoGia(tepDbDangDung());
  const mo = (cu = false): Database.Database => {
    const truoc = process.env.DOC_THANG;
    if (cu) process.env.DOC_THANG = '0'; else delete process.env.DOC_THANG;
    try { return dbMod.moKetNoiTurso(gia.url, 'gia'); } finally { if (truoc === undefined) delete process.env.DOC_THANG; else process.env.DOC_THANG = truoc; }
  };
  const [moi, cu] = [mo(), mo(true)];
  let thua: string[] = [];
  const app = createApp();
  const may = http.createServer((q, r) => { const end = r.end; r.end = function (this: any, ...a: any[]) { thua = cauTruocChuaDung(); return (end as any).apply(this, a); } as any; app(q as any, r as any); }).listen(0);
  type Tra = { ma: number; than: string; luot: number; cau: number; thua: string[] };
  const goi = async (c: Database.Database, token: string, url: string): Promise<Tra> => {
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
  const HAI_LOP = [LOP, LOP_THUONG];
  /* Ca bị từ chối: lớp có thật ở chi nhánh khác, mã không có. */
  const KHONG_CO = 99_999_999;
  const NGOAI = ds("SELECT id FROM classes WHERE branch_id != ? AND status = 'active' ORDER BY is_fast_track DESC, id LIMIT 1", CN);
  const HV = [...new Set([...ds(`SELECT e.student_id AS id FROM enrollments e WHERE e.class_id IN (?, ?) AND e.status = 'active'
    ORDER BY (SELECT COUNT(*) FROM violations v WHERE v.student_id = e.student_id) DESC, e.student_id LIMIT 3`, ...HAI_LOP),
    ...ds('SELECT student_id AS id FROM viec_bao_ph GROUP BY 1 ORDER BY COUNT(*) DESC, 1 LIMIT 2')])];
  /* Mỗi nguồn × trạng thái của việc Trao đổi với PH một việc. */
  const BAO_PH = ds(`SELECT MIN(id) AS id FROM viec_bao_ph GROUP BY trang_thai, measure_id IS NULL, phoi_hop_id IS NULL, lenh_chuyen_id IS NULL, tinh_hinh_id IS NULL, nhac_nho_id IS NULL, bao_lai_cua IS NULL`);
  const LUOT = ds('SELECT MIN(a.id) AS id FROM assessment_attempts a GROUP BY a.kind, a.status, a.class_id IN (?, ?) LIMIT 10', ...HAI_LOP);

  const gon = (s: string) => s.replace(/\s+/g, ' ').trim().slice(0, 110);
  const soTrang = async (urls: string[], tran: number, choThua: number) => {
    const sai = new Set<string>();
    let ok = 0, cao = 0, cauCu = 0, cauMoi = 0;
    const chan = { lan: 0, quyen: 0, cu: 0, moi: 0 };
    assert(urls.length > 0, 'không có dữ liệu mẫu — ca vô nghĩa');
    for (const url of urls) await goi(moi, VAI[0][1], url);   // bảng nhớ theo kết nối đã ấm như đường cũ (N479: mốc hạn đọc một lần mỗi kết nối)
    for (const [ten, token] of VAI) for (const url of urls) {
      await goi(cu, token, url);   // bảng nhớ theo tiến trình đã ấm
      const a = await goi(cu, token, url), b = await goi(moi, token, url);
      if (a.ma === 200) { ok++; cauCu += a.cau; cauMoi += b.cau; }
      cao = Math.max(cao, b.luot);
      if (a.ma !== b.ma || a.than !== b.than) sai.add(`${ten} ${url}: khác đường cũ (${a.ma} · ${b.ma})`);
      if (b.luot > tran) sai.add(`${ten} ${url}: ${b.luot} lượt (trần ${tran}), ${b.cau} câu`);
      if (a.ma === 200 && b.cau > a.cau * 1.1 + 1) sai.add(`${ten} ${url}: ${b.cau} câu, đường cũ ${a.cau}`);
      if (a.ma !== 200) {   // kiểm quyền trước, đọc trước sau: bị từ chối thì không tốn câu nào hơn đường cũ
        chan.lan++; if (a.ma === 403) chan.quyen++;
        chan.cu = Math.max(chan.cu, a.cau); chan.moi = Math.max(chan.moi, b.cau);
        if (b.cau > a.cau) sai.add(`${ten} ${url}: bị từ chối (${a.ma}) mà đọc ${b.cau} câu, đường cũ ${a.cau}`);
      }
      if (a.ma === 200 && b.thua.length > choThua) for (const x of b.thua) sai.add(`${ten} ${url} gửi thừa: ${gon(x)}`);
    }
    if (!ok) sai.add('không lần nào mở được — ca vô nghĩa');
    if (urls.some((u) => u.includes(String(KHONG_CO))) && !chan.quyen) sai.add('không lần nào bị từ chối vì quyền — ca vô nghĩa');
    console.log(`    ${ok} lần mở được, nhiều nhất ${cao} lượt, câu ${cauCu} → ${cauMoi} · bị từ chối ${chan.lan} lần, câu nhiều nhất ${chan.cu} → ${chan.moi}`);
    assert(!sai.size, [...sai].slice(0, 30).join('\n      '));
  };

  const env = { NHO_CAU: process.env.NHO_CAU, DOC_KET_NOI: process.env.DOC_KET_NOI };
  Object.assign(process.env, { NHO_CAU: '0', DOC_KET_NOI: '1' });
  const [log, loi] = [console.warn, console.error];
  const kiem = (ma: string, ten: string, urls: string[], tran: number, choThua = 0) =>
    checkAsync(`${ma} · ${ten} mọi vai: nội dung như đường cũ, ${choThua ? `nhiều nhất ${choThua} câu thừa` : 'không câu thừa'}, không quá ${tran} lượt mạng`, () => soTrang(urls, tran, choThua));
  try {
    /* 5b */
    await kiem('DB2-1', 'Ý thức của HV', [...HV, KHONG_CO].flatMap((h) => [`/students/${h}/y-thuc`, `/students/${h}/y-thuc?pham-vi=tat-ca`, `/students/${h}/y-thuc?lo-trinh=${KHONG_CO}`]), TRAN.yThucHv);
    await kiem('DB2-2', 'Trao đổi với PH', [...BAO_PH, KHONG_CO].map((id) => `/y-thuc/bao-ph/${id}`), TRAN.baoPh);
    await kiem('DB2-3', 'phần giao việc của Trao đổi với PH', [...BAO_PH, KHONG_CO].map((id) => `/giao-viec/bao_ph/${id}`), TRAN.viecBaoPh);
    await kiem('DB2-4', 'bài trên lớp của HV', [...HV, KHONG_CO].map((h) => `/students/${h}/bai-tren-lop`), TRAN.baiTrenLop);
    /* 5c */
    await kiem('DB2-5', 'bảng HV của lớp', [...HAI_LOP, KHONG_CO].map((l) => `/classes/${l}/roster`), TRAN.roster);
    await kiem('DB2-5b', 'bảng HV của lớp chi nhánh khác', NGOAI.map((l) => `/classes/${l}/roster`), TRAN.roster, THUA.rosterNgoai);
    await kiem('DB2-6', 'Chấm của lớp', [...HAI_LOP, ...NGOAI, KHONG_CO].flatMap((l) => [`/classes/${l}/cham`, `/classes/${l}/cham?kind=mt0`]), TRAN.cham);
    await kiem('DB2-7', 'danh sách lượt của lớp', [...HAI_LOP, ...NGOAI, KHONG_CO].map((l) => `/classes/${l}/diem-theo-luot`), TRAN.dsLuot);
    const head = VAI.find(([ten]) => ten === 'Head')![1];
    const MA_LUOT: string[] = [];
    for (const l of HAI_LOP) {
      const b = JSON.parse((await goi(cu, head, `/classes/${l}/diem-theo-luot`)).than);
      const ma = (b.luot ?? []).map((x: any) => x.ma);
      for (const m of new Set([b.macDinh, ma[0], ma.at(-1)].filter(Boolean))) MA_LUOT.push(`/classes/${l}/diem-theo-luot/${encodeURIComponent(m as string)}`);
    }
    await kiem('DB2-8', 'điểm một lượt của lớp', [...MA_LUOT, ...[...NGOAI, KHONG_CO].map((l) => `/classes/${l}/diem-theo-luot/mt%3A1`), `/classes/${LOP}/diem-theo-luot/sai`], TRAN.bangLuot);
    await kiem('DB2-9', 'Ý thức của lớp', [...HAI_LOP, ...NGOAI, KHONG_CO].map((l) => `/classes/${l}/y-thuc`), TRAN.yThucLop);
    /* 5d */
    await kiem('DB2-10', 'lượt Test', [...LUOT, KHONG_CO].map((id) => `/attempts/${id}`), TRAN.luot);
    await kiem('DB2-11', 'lịch Test', ['/cham/lich-test', '/cham/lich-test?phamVi=tat-ca', '/cham/lich-test?phamVi=cua-toi'], TRAN.lichTest, THUA.lichTest);
    /* 5e */
    await kiem('DB2-12', 'Tổng quan', ['/tong-quan/v5?ct=ft', '/tong-quan/v5?ct=thuong', `/tong-quan/v5?ct=ft&branchId=${CN}`], TRAN.tongQuan, THUA.tongQuan);
    await kiem('DB2-13', 'Tổng quan kèm việc', ['/tong-quan/v5?ct=ft&gon=1&kemViec=1&cuaToi=0', `/tong-quan/v5?ct=thuong&gon=1&kemViec=1&cuaToi=${CN}&branchId=${CN}`], TRAN.tongQuanKem, THUA.tongQuan);
    await kiem('DB2-14', 'HV của TVV', ['/tong-quan/tvv/em'], TRAN.tvvEm);

    await kiem('DB2-16', 'việc vận hành', [...ds('SELECT id FROM tasks ORDER BY id LIMIT 4'), KHONG_CO].map((id) => `/mgmt-tasks/${id}`), TRAN.viecVanHanh);
    await checkAsync('DB2-15 · một lượt mạng hỏng ở bất kì đâu: hoặc báo lỗi, hoặc ra đúng như đường cũ — không lặng lẽ sai', async () => {
      const sai: string[] = [];
      let ra = 0, baoLoi = 0;
      console.warn = console.error = () => {};
      const thu: string[] = [];
      for (const u of [`/students/${HV[0]}/y-thuc`, ...BAO_PH.map((id) => `/y-thuc/bao-ph/${id}`), `/giao-viec/bao_ph/${BAO_PH[0]}`, `/students/${HV[0]}/bai-tren-lop`, `/classes/${LOP}/roster`, `/classes/${LOP}/cham`,
        MA_LUOT[0], `/classes/${LOP}/y-thuc`, `/attempts/${LUOT[0]}`, '/cham/lich-test', '/tong-quan/v5?ct=ft', '/tong-quan/v5?ct=ft&gon=1&kemViec=1&cuaToi=0']) thu.push(u);
      for (const url of thu) {
        await goi(cu, head, url);
        const dung = await goi(cu, head, url), { luot } = await goi(moi, head, url);
        if (dung.ma !== 200) continue;
        for (let k = 0; k < luot; k++) {
          await gia.cheDo({ http: { ma: 500, n: 1, sau: k } });
          const r = await goi(moi, head, url);
          await gia.cheDo({});
          if (r.ma === 200) { ra++; if (r.than !== dung.than) sai.push(`${url} lượt ${k + 1}/${luot}: nội dung khác`); } else if (r.ma < 500) sai.push(`${url} lượt ${k + 1}/${luot}: mã ${r.ma}`); else baoLoi++;
        }
      }
      if (!ra || !baoLoi) sai.push(`${ra} lần vẫn ra, ${baoLoi} lần báo lỗi — phải có cả hai, không thì ca vô nghĩa`);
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
