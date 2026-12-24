/**
 * PHÉP KIỂM ĐỢT 28a (N437). Việc 1: khuôn câu đọc dùng chung giữa người cùng vai (`platform/nhoCau.ts`). Việc 2: các lần lưu đi giao dịch gộp (`ghiGop`).
 * Gọi API thật qua Turso giả (`hranaGia.ts`), như prDot20 và prDot21a.
 */
import { mock } from 'node:test';
import type Database from 'libsql';
import { tepDbDangDung } from './banSaoDb.ts';
import { moTursoGia } from './prDot19.tests.ts';
import type { YThucTestKit } from './yThuc.tests.ts';

type Tra = { ma: number; than: string; luot: number; cau: string[] };

export async function runPrDot28aTests(t: YThucTestKit) {
  await khuonChung(t);
}

async function khuonChung(t: YThucTestKit) {
  const { checkAsync, assert, conn } = t as any;
  const dbMod: any = await import('../db.ts');
  const { createApp } = await import('../app.ts');
  const { createSession, resolveSession, SESSION_COOKIE } = await import('../auth.ts');
  const { cungKhuon, moNhoCau, nhoTienTrinh } = await import('../platform/nhoCau.ts');
  const { chayTrongRequest, khoNhoCau } = await import('../platform/nguCanhRequest.ts');
  console.log('\nĐỢT 28a · Việc 1 · Khuôn câu đọc dùng chung giữa người cùng vai (N437)');

  const gia = await moTursoGia(tepDbDangDung());
  const moi: Database.Database = dbMod.moKetNoiTurso(gia.url, 'gia');
  const may = createApp().listen(0);
  const goi = async (token: string, url: string, nho = true): Promise<Tra> => {
    dbMod.datKetNoiChoPhepKiem(moi);
    if (!nho) process.env.NHO_CAU = '0';
    await gia.dem();
    try {
      const r = await fetch(`http://127.0.0.1:${(may.address() as any).port}/api${url}`, { headers: { cookie: `${SESSION_COOKIE}=${token}` } });
      const than = await r.text();
      const d = await gia.dem();
      return { ma: r.status, than, luot: d.luot, cau: d.cau };
    } finally { delete process.env.NHO_CAU; dbMod.datKetNoiChoPhepKiem(conn); }
  };
  const quen = () => { nhoTienTrinh.clear(); cungKhuon.clear(); };
  /** Không lượt quét nền nào chen vào phép so. */
  const moc = () => { conn.prepare("UPDATE moc_he_thong SET luc = ?, ngay = (SELECT value FROM demo_config WHERE key = 'demo_date') WHERE khoa LIKE 'quet:%'").run(new Date().toISOString()); };
  const vaiCua = (uid: number) => [...resolveSession(createSession(uid))!.roleKeys].sort().join();
  type Gv = { gv: number; lop: number; cn: number; hv: number };
  /** GVCN lớp FT chỉ có vai GV, mỗi người một lớp, kèm một HV của lớp. */
  const GVCN = (conn.prepare(`SELECT ta.user_id AS gv, MIN(c.id) AS lop, c.branch_id AS cn FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id
      WHERE ta.is_core = 1 AND ta.status = 'active' AND c.status = 'active' AND c.is_fast_track = 1 GROUP BY ta.user_id ORDER BY ta.user_id`).all() as Gv[])
    .flatMap((x) => {
      const hv = (conn.prepare("SELECT MIN(student_id) AS id FROM enrollments WHERE class_id = ? AND status = 'active'").get(x.lop) as any).id as number | null;
      return hv && vaiCua(x.gv) === 'teacher' ? [{ ...x, hv }] : [];
    });
  const BA = GVCN.filter((x, i) => GVCN.findIndex((y) => y.lop === x.lop) === i).slice(0, 3);
  const TRANG: [string, (x: Gv) => string][] = [
    ['/my-work', () => '/my-work'], ['da-xong', () => '/my-work/da-xong'], ['y-thuc HV', (x) => `/students/${x.hv}/y-thuc`], ['bai-tren-lop', (x) => `/students/${x.hv}/bai-tren-lop`],
    ['diem-theo-luot', (x) => `/classes/${x.lop}/diem-theo-luot`], ['viec-theo-em', (x) => `/classes/${x.lop}/viec-theo-em?chi=toi`], ['roster', (x) => `/classes/${x.lop}/roster`],
  ];
  /** Việc tự sinh lúc mở lần đầu xong trước khi so. */
  const lamAm = async (ds: readonly Gv[]) => { for (const x of ds) { const k = createSession(x.gv); for (const [, u] of TRANG) { moc(); await goi(k, u(x), false); } } quen(); };

  try {
    await checkAsync('KC-1 · ba GVCN khác lớp: người thứ ba mở lần đầu bớt lượt mạng ở mọi trang, nội dung như `NHO_CAU=0`', async () => {
      assert(BA.length === 3, `thiếu dữ liệu mẫu: ${GVCN.length} GVCN`);
      await lamAm(BA);
      const sai: string[] = [], do_: string[] = [];
      for (const [ten, u] of TRANG) {
        quen();
        const k = createSession(BA[2].gv), url = u(BA[2]);
        moc(); const tat = await goi(k, url, false);
        for (const x of BA.slice(0, 2)) { moc(); await goi(createSession(x.gv), u(x)); }
        moc(); const ba = await goi(k, url);
        do_.push(`${ten} ${tat.luot} → ${ba.luot}`);
        if (tat.ma !== 200 || ba.than !== tat.than) sai.push(`${ten}: khác bản tắt (${tat.ma} · ${ba.ma})`);
        if (ba.luot >= tat.luot) sai.push(`${ten}: ${tat.luot} → ${ba.luot} lượt`);
      }
      console.log(`      người thứ ba: ${do_.join(' · ')}`);
      assert(!sai.length, sai.join('\n      '));
    });

    await checkAsync('KC-2 · khuôn chung đổi mã người và số trong địa chỉ; câu khác nhau ở hai người, khác vai, khác ngày, chỉ một người đã mở → không gửi trước', async () => {
      const token = 'phien-bi-mat';
      const mo = (uid: number, vai: string, url: string, cau: [string, unknown[]][]) => chayTrongRequest('GET', () => {
        const xong = moNhoCau(url, [`${token}-${uid}`], `${token}-${uid}`, { uid, vai }), n = khoNhoCau()!, cho = [...n.cho.values()].map((c) => `${c.sql}|${JSON.stringify(c.args)}`);
        for (const [sql, args] of cau) n.dung.set(`${sql}${JSON.stringify(args)}`, { sql, args } as any);
        xong(200);
        return cho;
      }) as string[];
      const cua = (uid: number, lop: number, rieng: number): [string, unknown[]][] => [['toi', [uid]], ['lop', [lop]], ['chuoi', [String(lop)]], ['mang', [`[${uid}]`]], ['chung', ['x']], ['rieng', [rieng]]];
      const sai: string[] = [];
      const la = (nhan: string, thay: string[], dung: string[]) => { if (thay.join(' ') !== dung.join(' ')) sai.push(`${nhan}: ${thay.join(' ') || 'không câu nào'}`); };
      const DUNG = ['toi|[33]', 'lop|[903]', 'chuoi|["903"]', 'mang|["[33]"]', 'chung|["x"]'];
      quen();
      mo(11, 'teacher', '/api/classes/901/roster?chi=toi', cua(11, 901, 501));
      la('mới một người mở', mo(12, 'teacher', '/api/classes/902/roster?chi=toi', cua(12, 902, 502)), []);
      la('khác vai', mo(34, 'manager', '/api/classes/903/roster?chi=toi', []), []);
      la('khác trang', mo(34, 'teacher', '/api/classes/903/roster', []), []);
      la('người thứ ba', mo(33, 'teacher', '/api/classes/903/roster?chi=toi', cua(33, 903, 503)), DUNG);
      /* Cùng một người mở hai lớp: khuôn chung vẫn phải là hai người khác nhau. */
      quen();
      mo(11, 'teacher', '/api/classes/901/roster', cua(11, 901, 501));
      mo(11, 'teacher', '/api/classes/904/roster', cua(11, 904, 504));
      la('một người mở hai lớp', mo(12, 'teacher', '/api/classes/902/roster', []), []);
      /* Khuôn của chính người đó thắng khuôn chung: `rieng` giống nhau ở hai lần của họ thì được gửi. */
      quen();
      for (const [uid, lop] of [[11, 901], [12, 902], [33, 905], [33, 906]]) mo(uid, 'teacher', `/api/classes/${lop}/roster`, cua(uid, lop, uid * 10));
      la('khuôn của chính người đó', mo(33, 'teacher', '/api/classes/903/roster', []), [...DUNG, 'rieng|[330]']);
      quen();
      for (const uid of [11, 12]) mo(uid, 'teacher', '/api/my-work', [['toi', [uid]]]);
      la('địa chỉ không có số', mo(33, 'teacher', '/api/my-work', []), ['toi|[33]']);
      mock.timers.enable({ apis: ['Date'], now: Date.now() + 86_400_000 });
      try { la('khác ngày', mo(34, 'teacher', '/api/my-work', []), []); } finally { mock.timers.reset(); }
      /* Không lộ mã phiên, số khoá có trần. */
      const giu = JSON.stringify([...cungKhuon, ...nhoTienTrinh]);
      if (giu.includes(token) || giu.includes('/api/')) sai.push('mã phiên hoặc địa chỉ nằm trong bộ nhớ');
      for (let i = 0; i < 300; i++) for (const uid of [11, 12]) mo(uid, 'teacher', `/api/trang${i}/7`, [['a', [i]]]);
      if (cungKhuon.size > 500 || nhoTienTrinh.size > 500) sai.push(`${cungKhuon.size} · ${nhoTienTrinh.size} khoá`);
      quen();
      assert(!sai.length, sai.join('\n      '));
    });

    await checkAsync('KC-3 · GVCN chi nhánh A mở sau hai GVCN chi nhánh B, và Head A sau hai Head B: nội dung như `NHO_CAU=0`, không có tên HV của B', async () => {
      const sai: string[] = [];
      const daCo: string[] = [];
      const heads = (conn.prepare(`SELECT ur.user_id AS gv, MIN(ur.branch_id) AS cn FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'manager' AND ur.branch_id IS NOT NULL
        GROUP BY ur.user_id HAVING COUNT(DISTINCT ur.branch_id) = 1 ORDER BY ur.user_id`).all() as { gv: number; cn: number }[]);
      /* Ba người cùng bộ vai: hai ở một chi nhánh, một ở chi nhánh khác. */
      const bo = <T extends { gv: number; cn: number }>(ds: T[]): [T, T, T] | null => {
        for (const b of ds) for (const b2 of ds) if (b2.gv !== b.gv && b2.cn === b.cn && vaiCua(b.gv) === vaiCua(b2.gv)) { const a = ds.find((x) => x.cn !== b.cn && vaiCua(x.gv) === vaiCua(b.gv)); if (a) return [b, b2, a]; }
        return null;
      };
      for (const [nhom, ba, trang] of [['GVCN', bo(GVCN), TRANG.map(([, u]) => u)], ['Head', bo(heads), [() => '/my-work?nguoi=tat-ca', () => '/my-work']]] as [string, any[] | null, ((x: any) => string)[]][]) {
        if (!ba) continue;
        daCo.push(nhom);
        const tenB = (conn.prepare(`SELECT DISTINCT s.full_name AS t FROM students s JOIN enrollments e ON e.student_id = s.id JOIN classes c ON c.id = e.class_id WHERE c.branch_id = ?
          AND s.full_name NOT IN (SELECT s2.full_name FROM students s2 JOIN enrollments e2 ON e2.student_id = s2.id JOIN classes c2 ON c2.id = e2.class_id WHERE c2.branch_id <> ?)`).all(ba[0].cn, ba[0].cn) as any[]).map((x) => x.t as string);
        for (const u of trang) {
          const k = createSession(ba[2].gv), url = u(ba[2]);
          for (const x of ba) { moc(); await goi(createSession(x.gv), u(x), false); }
          quen();
          moc(); const tat = await goi(k, url, false);
          for (const x of ba.slice(0, 2)) { moc(); await goi(createSession(x.gv), u(x)); }
          moc(); const a = await goi(k, url);
          if (tat.ma !== 200 || a.than !== tat.than) sai.push(`${nhom} ${url}: khác bản tắt (${tat.ma} · ${a.ma})`);
          const lo = tenB.find((x) => a.than.includes(x));
          if (lo && !tat.than.includes(lo)) sai.push(`${nhom} ${url}: có HV của chi nhánh kia`);
        }
      }
      console.log(`      đã so: ${daCo.join(', ')}`);
      assert(daCo.length > 0, `ca vô nghĩa: ${GVCN.length} GVCN, ${heads.length} Head, không đủ ba người hai chi nhánh`);
      assert(!sai.length, sai.join('\n      '));
    });
  } finally {
    dbMod.datKetNoiChoPhepKiem(conn);
    quen();
    may.close(); may.closeAllConnections();
    gia.dong();
  }
}
