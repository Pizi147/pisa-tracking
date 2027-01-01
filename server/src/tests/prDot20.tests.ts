/**
 * PHÉP KIỂM ĐỢT 20 · VIỆC 1 (N387) — máy chủ nhớ danh sách câu đọc của mỗi trang (`platform/nhoCau.ts`), lần sau gửi cả danh sách một lượt mạng.
 * Gọi API thật qua Turso giả (`hranaGia.ts`) trên CHÍNH tệp SQLite của phép kiểm. "Đường cũ" = `DOC_THANG=0`, kết nối riêng.
 */
import type Database from 'libsql';
import { tepDbDangDung } from './banSaoDb.ts';
import { moTursoGia } from './prDot19.tests.ts';
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot20Tests(t: YThucTestKit) {
  const { checkAsync, assert, conn } = t as any;
  const dbMod: any = await import('../db.ts');
  const { createApp } = await import('../app.ts');
  const { createSession, datGocNhin, SESSION_COOKIE } = await import('../auth.ts');
  const { nhoTienTrinh } = await import('../platform/nhoCau.ts');
  const { DUONG_DO } = await import('./tocDoDuong.ts');
  console.log('\nĐỢT 20 · Việc 1 · Nhớ câu đọc của mỗi trang (N387)');

  const gia = await moTursoGia(tepDbDangDung());
  const mo = (cu = false): Database.Database => {
    const truoc = process.env.DOC_THANG;
    if (cu) process.env.DOC_THANG = '0'; else delete process.env.DOC_THANG;
    try { return dbMod.moKetNoiTurso(gia.url, 'gia'); } finally { if (truoc === undefined) delete process.env.DOC_THANG; else process.env.DOC_THANG = truoc; }
  };
  const [moi, cu] = [mo(), mo(true)];
  const may = createApp().listen(0);
  type Tra = { ma: number; than: string; luot: number; cau: string[] };
  const goi = async (c: Database.Database, token: string, url: string, method = 'GET'): Promise<Tra> => {
    dbMod.datKetNoiChoPhepKiem(c);
    await gia.dem();
    try {
      const r = await fetch(`http://127.0.0.1:${(may.address() as any).port}/api${url}`, { method, headers: { cookie: `${SESSION_COOKIE}=${token}` } });
      const than = await r.text();
      const d = await gia.dem();
      return { ma: r.status, than, luot: d.luot, cau: d.cau };
    } finally { dbMod.datKetNoiChoPhepKiem(conn); }
  };
  /** Lượt quét nền còn hạn (`quet` = false) hoặc tới lượt (true). */
  const moc = (quet = false) => { conn.prepare("UPDATE moc_he_thong SET luc = ?, ngay = (SELECT value FROM demo_config WHERE key = 'demo_date') WHERE khoa LIKE 'quet:%'").run(quet ? null : new Date().toISOString()); };
  const mot = (sql: string, ...a: unknown[]) => (conn.prepare(sql).get(...a) as any)?.id as number;
  const vai = (key: string, cn = '') => mot(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = ? ${cn} ORDER BY ur.id LIMIT 1`, key);
  const LOP = mot("SELECT id FROM classes WHERE code = 'MB FT 101'");
  const CN = mot('SELECT branch_id AS id FROM classes WHERE id = ?', LOP);
  const HV = mot("SELECT e.student_id AS id FROM enrollments e JOIN sos_cases s ON s.student_id = e.student_id WHERE e.class_id = ? AND e.status = 'active' ORDER BY s.id LIMIT 1", LOP);
  const CASE = mot('SELECT id FROM sos_cases WHERE student_id = ? ORDER BY id LIMIT 1', HV);
  const GVCN = mot("SELECT user_id AS id FROM teacher_assignments WHERE class_id = ? AND is_core = 1 AND status = 'active'", LOP);
  const HEAD = vai('manager', `AND ur.branch_id = ${CN}`);
  const QT = vai('system_admin');
  const [log, loi] = [console.warn, console.error];
  const giuLog = (): string[] => { const ra: string[] = []; console.warn = (...a) => { ra.push(a.join(' ')); }; return ra; };
  const gon = (s: string) => s.replace(/\s+/g, ' ').trim().slice(0, 110);

  try {
    await checkAsync('CT-1 · mở /my-work hai lần: lần hai không quá 4 lượt mạng, nội dung giống hệt lần một và đường cũ', async () => {
      const sai: string[] = [];
      for (const [ten, id] of [['GVCN', GVCN], ['Head', HEAD], ['QT', QT]] as const) for (const url of id === GVCN ? ['/my-work'] : ['/my-work', '/my-work?nguoi=tat-ca']) {
        const token = createSession(id);
        moc(); await goi(cu, token, url);
        moc(); const a = await goi(cu, token, url);
        moc(); const b1 = await goi(moi, token, url);
        moc(); const b2 = await goi(moi, token, url);
        if (a.ma !== 200 || b1.than !== a.than || b2.than !== a.than) sai.push(`${ten} ${url}: nội dung khác (${a.ma} · ${b1.ma} · ${b2.ma})`);
        if (b2.luot > 4) sai.push(`${ten} ${url}: ${b1.luot} → ${b2.luot} lượt`);
      }
      assert(!sai.length, sai.join('\n      '));
    });

    await checkAsync('CT-2 · nơi khác đổi dữ liệu giữa hai lần → lần hai trả dữ liệu mới: sửa tên, thêm dòng, xoá dòng', async () => {
      const token = createSession(HEAD);
      const url = `/students/${HV}`;
      const ten = (conn.prepare('SELECT full_name AS t FROM students WHERE id = ?').get(HV) as any).t;
      const sai: string[] = [];
      try {
        const a = await goi(moi, token, url);
        conn.prepare('UPDATE students SET full_name = ? WHERE id = ?').run('Tên Mới Đợt 20', HV);
        const b = await goi(moi, token, url);
        if (!b.than.includes('Tên Mới Đợt 20') || a.than.includes('Tên Mới Đợt 20')) sai.push('sửa tên: vẫn trả tên cũ');
        if (b.luot > 4) sai.push(`không dùng danh sách đã nhớ (${b.luot} lượt) — ca vô nghĩa`);
        /* Danh sách id trong tham số đổi: câu nhớ không khớp nữa, phải đọc lẻ. */
        await goi(moi, token, '/my-work?nguoi=tat-ca');
        const dong = conn.prepare("SELECT id, status FROM sos_cases WHERE student_id = ? AND id = ?").get(HV, CASE) as any;
        const dongLop = conn.prepare("SELECT id FROM enrollments WHERE class_id = ? AND status = 'active' AND student_id <> ? ORDER BY id LIMIT 1").get(LOP, HV) as any;
        const lop = `/classes/${LOP}/ho-so?phan=overview,roster,viecCuaToi,cases&tuy=1`;
        const l1 = await goi(moi, token, lop);
        conn.prepare("UPDATE enrollments SET status = 'ended' WHERE id = ?").run(dongLop.id);
        try {
          const [x, y] = [await goi(cu, token, lop), await goi(moi, token, lop)];
          if (x.than !== y.than) sai.push('bớt một HV: khác đường cũ');
          if (y.than === l1.than) sai.push('bớt một HV: vẫn trả danh sách cũ');
        } finally { conn.prepare("UPDATE enrollments SET status = 'active' WHERE id = ?").run(dongLop.id); }
        const z = await goi(moi, token, lop);
        if (z.than !== l1.than) sai.push('trả HV về lớp: không về như trước');
        if (!dong) sai.push('thiếu Case mẫu');
      } finally { conn.prepare('UPDATE students SET full_name = ? WHERE id = ?').run(ten, HV); }
      assert(!sai.length, sai.join('\n      '));
    });

    await checkAsync('CT-3 · đổi góc nhìn, đổi quyền → như đường cũ, không gửi câu nào của lần trước; phiên hết hạn, khoá tài khoản, sai mã → 401, chỉ một câu kiểm phiên', async () => {
      const sai: string[] = [];
      const url = '/my-work?nguoi=tat-ca';
      const vaiGv = conn.prepare("INSERT INTO user_roles (user_id, role_id, branch_id, created_at) SELECT ?, r.id, ?, '2026-01-05T03:00:00.000Z' FROM roles r WHERE r.key = 'teacher'").run(HEAD, CN).lastInsertRowid;
      const token = createSession(HEAD);
      const cauRieng = async (nhan: string, truoc: Tra) => {
        moc(); await goi(cu, token, url);
        moc(); const a = await goi(cu, token, url);
        moc(); const b = await goi(moi, token, url);
        if (a.ma !== b.ma || a.than !== b.than) sai.push(`${nhan}: khác đường cũ (${a.ma} · ${b.ma})`);
        if (b.than === truoc.than) sai.push(`${nhan}: nội dung y như trước khi đổi — ca vô nghĩa`);
        process.env.NHO_CAU = '0';
        moc(); const tat = await goi(moi, token, url).finally(() => { delete process.env.NHO_CAU; });
        const thua = b.cau.filter((x) => !tat.cau.includes(x));
        if (thua.length) sai.push(`${nhan}: gửi câu của lần trước: ${gon(thua[0])}`);
        return b;
      };
      try {
        datGocNhin(token, 'manager');
        moc(); await goi(moi, token, url);
        moc(); const ql = await goi(moi, token, url);
        datGocNhin(token, 'teacher');
        const gv = await cauRieng('đổi góc nhìn', ql);
        datGocNhin(token, 'manager');
        moc(); await goi(moi, token, url);
        const bo = conn.prepare("SELECT * FROM user_roles WHERE user_id = ? AND role_id = (SELECT id FROM roles WHERE key = 'manager')").all(HEAD) as any[];
        conn.prepare("DELETE FROM user_roles WHERE user_id = ? AND role_id = (SELECT id FROM roles WHERE key = 'manager')").run(HEAD);
        try { await cauRieng('gỡ vai Head', ql); } finally {
          for (const r of bo) conn.prepare(`INSERT INTO user_roles (${Object.keys(r).join(',')}) VALUES (${Object.keys(r).map(() => '?').join(',')})`).run(...Object.values(r));
        }
        void gv;
        const TU_CHOI: [string, () => void, () => void][] = [
          ['khoá tài khoản', () => conn.prepare("UPDATE users SET status = 'inactive' WHERE id = ?").run(HEAD), () => conn.prepare("UPDATE users SET status = 'active' WHERE id = ?").run(HEAD)],
          ['phiên hết hạn', () => conn.prepare("UPDATE demo_sessions SET last_seen_at = '2020-01-01T00:00:00.000Z' WHERE token = ?").run(token), () => {}],
          ['phiên đã xoá', () => {}, () => {}],
        ];
        for (const [nhan, lam, tra] of TU_CHOI) {
          const co = conn.prepare('SELECT * FROM demo_sessions WHERE token = ?').get(token) as any;
          if (nhan !== 'phiên đã xoá' && !co) conn.prepare('INSERT INTO demo_sessions (token, user_id, created_at, last_seen_at) VALUES (?,?,?,?)').run(token, HEAD, new Date().toISOString(), new Date().toISOString());
          if (nhan !== 'phiên đã xoá') { const x = await goi(moi, token, url); if (x.ma !== 200) sai.push(`${nhan}: chưa đổi đã ${x.ma}`); }
          lam();
          try {
            const r = await goi(moi, token, url);
            const doc = r.cau.filter((x) => /^\s*(SELECT|WITH)\b/i.test(x));
            if (r.ma !== 401 || doc.length !== 1) sai.push(`${nhan}: mã ${r.ma}, ${doc.length} câu đọc`);
          } finally { tra(); }
        }
      } finally { conn.prepare('DELETE FROM user_roles WHERE id = ?').run(vaiGv); }
      assert(!sai.length, sai.join('\n      '));
    });

    await checkAsync('CT-4 · GET có ghi xen giữa: câu sau lượt ghi đọc mới, gửi lại phần còn lại một lượt; trong giao dịch thấy dòng chưa commit; /my-work đúng lúc quét nền = đường cũ', async () => {
      const { chayTrongRequest, khoNhoCau } = await import('../platform/nguCanhRequest.ts');
      const { moNhoCau } = await import('../platform/nhoCau.ts');
      conn.exec('CREATE TABLE IF NOT EXISTS zz_dot20 (id INTEGER PRIMARY KEY, ten TEXT)');
      const dat = () => { conn.exec('DELETE FROM zz_dot20'); for (const i of [1, 2, 3, 4]) conn.prepare('INSERT INTO zz_dot20 (id, ten) VALUES (?,?)').run(i, 'cũ'); };
      const sai: string[] = [];
      const doc = (id: number) => (moi.prepare('SELECT ten FROM zz_dot20 WHERE id = ?').get(id) as any)?.ten;
      const chay = async (khoa: string, fn: () => unknown[]) => {
        dbMod.datKetNoiChoPhepKiem(moi);
        await gia.dem();
        try {
          const ra = chayTrongRequest('GET', () => { const xong = moNhoCau(khoa); const r = fn(); xong(200); return r; });
          return { ra: ra.join(), luot: (await gia.dem()).luot };
        } finally { dbMod.datKetNoiChoPhepKiem(conn); }
      };
      const GHI: [string, () => void][] = [
        ['run', () => { moi.prepare('UPDATE zz_dot20 SET ten = ? WHERE id >= ?').run('mới', 2); }],
        ['RETURNING', () => { moi.prepare('UPDATE zz_dot20 SET ten = ? WHERE id >= ? RETURNING id').all('mới', 2); }],
        ['exec', () => { moi.exec("UPDATE zz_dot20 SET ten = 'mới' WHERE id >= 2"); }],
        ['tx', () => { dbMod.tx(() => { moi.prepare('UPDATE zz_dot20 SET ten = ? WHERE id >= ?').run('mới', 2); if (doc(2) !== 'mới') sai.push('trong tx: đọc ra dòng cũ'); }); }],
      ];
      try {
        for (const [ten, ghi] of GHI) {
          dat(); await chay(ten, () => [doc(1), doc(2), doc(3), doc(4)]);
          const b = await chay(ten, () => [doc(1), doc(2), doc(3), doc(4)]);
          if (b.luot !== 1 || b.ra !== 'cũ,cũ,cũ,cũ') sai.push(`${ten}: chưa ghi: ${b.luot} lượt, ${b.ra}`);
          dat(); const c = await chay(ten, () => { const x = doc(1); ghi(); return [x, doc(2), doc(3), doc(4), doc(1)]; });
          if (c.ra !== 'cũ,mới,mới,mới,cũ') sai.push(`${ten}: sau ghi ra ${c.ra}`);
        }
        /* Ghi liên tục trong một request: không gửi lại cả danh sách sau mỗi lần ghi. */
        dat(); const nhieu = Array.from({ length: 30 }, (_, i) => i + 1);
        await chay('nhieu', () => nhieu.map(doc));
        dbMod.datKetNoiChoPhepKiem(moi); await gia.dem();
        chayTrongRequest('GET', () => { moNhoCau('nhieu'); for (const i of nhieu) { doc(i); moi.prepare('UPDATE zz_dot20 SET ten = ? WHERE id = ?').run('x', 99); } });
        const thay = (await gia.dem()).cau.filter((x) => x.startsWith('SELECT')).length;
        if (thay > 30 * 3 + 30) sai.push(`ghi liên tục: chạy ${thay} câu đọc`);
        dbMod.datKetNoiChoPhepKiem(moi);
        chayTrongRequest('POST', () => { moNhoCau('ghi'); if (khoNhoCau()) sai.push('request ghi không được nhớ câu'); });
        dbMod.datKetNoiChoPhepKiem(conn);
        /* API thật: lần hai nhận lượt quét nền. */
        const token = createSession(HEAD);
        for (const url of ['/my-work', '/my-work?nguoi=tat-ca']) {
          moc(); await goi(moi, token, url);
          moc(true); const b = await goi(moi, token, url);
          moc(); const a = await goi(cu, token, url);
          if (a.than !== b.than) sai.push(`${url} lúc quét: khác đường cũ`);
          if (!b.cau.some((x) => /UPDATE moc_he_thong/.test(x))) sai.push(`${url}: không có lượt quét — ca vô nghĩa`);
        }
      } finally { dbMod.datKetNoiChoPhepKiem(conn); conn.exec('DROP TABLE zz_dot20'); }
      assert(!sai.length, sai.join('\n      '));
    });

    await checkAsync('CT-5 · hai người cùng địa chỉ, xen kẽ và cùng lúc: mỗi người nhận đúng bản của mình', async () => {
      const sai: string[] = [];
      const nguoi = [GVCN, HEAD, QT].map((id) => createSession(id));
      for (const url of ['/my-work', `/students/${HV}`, `/classes/${LOP}/ho-so?phan=overview,roster,viecCuaToi,cases&tuy=1`]) {
        const dung: string[] = [];
        for (const k of nguoi) { moc(); await goi(cu, k, url); moc(); dung.push((await goi(cu, k, url)).than); }
        if (url === '/my-work' && new Set(dung).size !== 3) sai.push('ba người phải khác nhau — ca vô nghĩa');
        for (let v = 0; v < 2; v++) for (const [i, k] of nguoi.entries()) { moc(); if ((await goi(moi, k, url)).than !== dung[i]) sai.push(`${url} vòng ${v + 1}, người ${i + 1}: khác bản của mình`); }
        moc();
        dbMod.datKetNoiChoPhepKiem(moi);
        try {
          const cung = await Promise.all([0, 1, 2, 1, 0, 2].map(async (i) => [i, await (await fetch(`http://127.0.0.1:${(may.address() as any).port}/api${url}`, { headers: { cookie: `${SESSION_COOKIE}=${nguoi[i]}` } })).text()] as const));
          for (const [i, x] of cung) if (x !== dung[i]) sai.push(`${url} cùng lúc, người ${i + 1}: khác bản của mình`);
        } finally { dbMod.datKetNoiChoPhepKiem(conn); }
      }
      assert(!sai.length, sai.join('\n      '));
    });

    await checkAsync('CT-6 · 60 đường của `tocDoDuong.ts`: lần đầu, lần nhớ câu và đường cũ trùng từng ký tự; lần nhớ câu không nhiều lượt hơn lần đầu', async () => {
      const ID: Record<string, number> = { lopFT: LOP, hv: HV, case: CASE, cn: CN, gv: GVCN, tvv: vai('consultant') };
      const NG: Record<string, number> = { QL: HEAD, GVCN, QT, TVV: vai('consultant'), CX: vai('cx') };
      const ung = DUONG_DO.flatMap((d) => {
        const v = d.vai.find((x) => NG[x] && !d.maChuDich?.[x]);
        const url = d.url.replace(/\{(\w+)\}/g, (m, k) => String(ID[k] ?? m));
        return v && !url.includes('{') ? [{ v, url }] : [];
      }).filter((d, i, ds) => ds.findIndex((x) => x.url === d.url) === i);
      assert(ung.length >= 60, `chỉ còn ${ung.length} đường`);
      const ds = Array.from({ length: 60 }, (_, i) => ung[Math.floor((i * ung.length) / 60)]);   // rải đều mọi nhóm trang
      const token = Object.fromEntries(Object.entries(NG).map(([k, id]) => [k, createSession(id)]));
      const sai: string[] = [];
      let [truoc, sau, ok] = [0, 0, 0];
      const boGio = (t: string) => t.replace(/"bayGio":\d+/, '"bayGio":0');   // N394: `/demo/session` trả giờ máy chủ, mỗi lần một khác
      for (const { v, url } of ds) {
        moc(); await goi(cu, token[v], url);   // việc tự sinh lúc mở lần đầu xong trước khi so
        moc(); const a = await goi(cu, token[v], url);
        moc(); const b1 = await goi(moi, token[v], url);
        moc(); const b2 = await goi(moi, token[v], url);
        if (a.ma === 200) ok++;
        if (a.ma !== b1.ma || boGio(a.than) !== boGio(b1.than)) sai.push(`${v} ${url}: lần đầu khác đường cũ (${a.ma} · ${b1.ma})`);
        if (a.ma !== b2.ma || boGio(a.than) !== boGio(b2.than)) sai.push(`${v} ${url}: lần nhớ câu khác đường cũ (${a.ma} · ${b2.ma})`);
        if (b2.luot > b1.luot) sai.push(`${v} ${url}: ${b1.luot} → ${b2.luot} lượt`);
        truoc += b1.luot; sau += b2.luot;
      }
      for (let i = 0; i < 2; i++) {
        const tu = Date.now(), b = await goi(moi, token.GVCN, '/demo/session'), o = JSON.parse(b.than);
        if (!(o.bayGio >= tu && o.bayGio <= Date.now()) || typeof o.ngayDemo !== 'boolean' || !o.demoDate) sai.push(`/demo/session lần ${i + 1}: thiếu hoặc cũ mốc giờ (${o.bayGio - tu} ms, ${o.ngayDemo}, ${o.demoDate})`);
      }
      assert(ok >= 55, `chỉ ${ok} đường trả 200`);
      assert(!sai.length, sai.join('\n      '));
      assert(sau < truoc / 3, `60 đường: ${truoc} → ${sau} lượt`);
    });

    await checkAsync('CT-7 · lô hỏng → đọc lẻ, vẫn đúng, cảnh báo không lộ tham số hay mã phiên, lần sau không gửi lô đó nữa; `NHO_CAU=0` và `DOC_THANG=0` tắt hẳn', async () => {
      const sai: string[] = [];
      const token = createSession(HEAD);
      const url = `/cases/${CASE}`;
      const a = await goi(cu, token, url);
      const b1 = await goi(moi, token, url);
      await gia.cheDo({ http: { ma: 500, n: 1, sau: 1 } });   // lượt 1 kiểm phiên, lượt 2 là lô
      const w = giuLog();
      const b2 = await goi(moi, token, url);
      console.warn = log;
      await gia.cheDo({});
      if (b2.ma !== 200 || b2.than !== a.than) sai.push(`lô hỏng: ${b2.ma}, ${b2.than === a.than ? 'đúng' : 'khác'} nội dung`);
      if (w.length !== 1 || w[0].includes(token) || !/câu/.test(w[0])) sai.push(`cảnh báo: ${w.join(' | ')}`);
      const b3 = await goi(moi, token, url);
      if (b3.than !== a.than || b3.luot < b1.luot) sai.push(`lần sau: ${b3.luot} lượt (lần đầu ${b1.luot})`);
      for (const [bien, c] of [['NHO_CAU', moi], ['DOC_THANG', cu]] as const) {
        const khac = createSession(HEAD);
        if (bien === 'NHO_CAU') process.env.NHO_CAU = '0';
        try {
          nhoTienTrinh.clear();
          const x1 = await goi(c, khac, url);
          const x2 = await goi(c, khac, url);
          if (nhoTienTrinh.size || x2.luot < x1.luot - 5 || x2.than !== a.than) sai.push(`${bien}=0: ${x1.luot} → ${x2.luot} lượt, nhớ ${nhoTienTrinh.size}`);
        } finally { delete process.env.NHO_CAU; }
      }
      assert(!sai.length, sai.join('\n      '));
    });

    await checkAsync('CT-8 · giới hạn: 500 khoá (bỏ khoá lâu không dùng), 150 câu một khoá; khoá không chứa mã phiên hay địa chỉ', async () => {
      const { chayTrongRequest } = await import('../platform/nguCanhRequest.ts');
      const { moNhoCau } = await import('../platform/nhoCau.ts');
      nhoTienTrinh.clear();
      dbMod.datKetNoiChoPhepKiem(moi);
      const mot = (khoa: string, n = 1) => chayTrongRequest('GET', () => { const xong = moNhoCau(khoa); for (let i = 0; i < n; i++) moi.prepare('SELECT ? AS x').get(i); xong(200); });
      try {
        mot('dai', 170);
        const dai = [...nhoTienTrinh.values()][0].length;
        for (let i = 0; i < 499; i++) mot(`k${i}`);
        mot('dai');   // vừa dùng lại: không phải khoá bị bỏ
        const khoaDai = [...nhoTienTrinh.keys()].at(-1);
        mot('them');
        assert(dai === 150 && nhoTienTrinh.size === 500 && nhoTienTrinh.has(khoaDai!), `${dai} câu · ${nhoTienTrinh.size} khoá`);
        nhoTienTrinh.clear();
        const token = createSession(HEAD);
        await goi(moi, token, `/students/${HV}`);
        const [k, v] = [...nhoTienTrinh][0];
        assert(!k.includes(token) && !k.includes('students') && !JSON.stringify(v).includes(token), 'khoá hoặc danh sách câu chứa mã phiên');
      } finally { dbMod.datKetNoiChoPhepKiem(conn); }
    });

    await checkAsync('CT-9 · lần đầu mở một HV / Case khác, sau hai HV / Case cùng khuôn: bớt ≥ 15 % lượt mạng (trang 9 đến 14 lượt: bớt ít nhất hai; trang đã ≤ 8 lượt: ít nhất một), nội dung như đường cũ; người khác không dùng khuôn đó', async () => {
      const sai: string[] = [];
      const ds = (sql: string) => (conn.prepare(sql).all(LOP) as { id: number }[]).map((x) => x.id);
      const HVS = ds("SELECT student_id AS id FROM enrollments WHERE class_id = ? AND status = 'active' ORDER BY student_id LIMIT 3");
      const CASES = ds("SELECT s.id FROM sos_cases s JOIN enrollments e ON e.student_id = s.student_id AND e.status = 'active' WHERE e.class_id = ? ORDER BY s.id LIMIT 3");
      for (const [khuon, ids] of [['/students/', HVS], ['/cases/', CASES]] as const) {
        assert(ids.length === 3, `${khuon}: thiếu dữ liệu mẫu`);
        const token = createSession(GVCN);
        const url = khuon + ids[2];
        const a = await goi(cu, token, url);
        await goi(moi, token, url); nhoTienTrinh.clear();
        const dau = await goi(moi, token, url); nhoTienTrinh.clear();
        for (const id of ids.slice(0, 2)) await goi(moi, token, khuon + id);
        const b = await goi(moi, token, url);
        if (a.ma !== 200 || b.than !== a.than) sai.push(`${url}: khác đường cũ (${a.ma} · ${b.ma})`);
        /* Đợt 86: chính lần mở đầu đã ít lượt đi (hồ sơ HV còn 14), phần khuôn bớt được còn hai lượt. */
        if (b.luot > (dau.luot > 14 ? dau.luot * 0.85 : dau.luot > 8 ? dau.luot - 2 : dau.luot - 1)) sai.push(`${url}: ${dau.luot} → ${b.luot} lượt`);
        nhoTienTrinh.clear();
        for (const id of ids.slice(0, 2)) await goi(moi, token, khuon + id);
        const khac = createSession(HEAD);
        const y = await goi(cu, khac, url);
        process.env.NHO_CAU = '0';
        const tat = await goi(moi, khac, url).then(() => goi(moi, khac, url)).finally(() => { delete process.env.NHO_CAU; });
        const x = await goi(moi, khac, url);
        if (x.than !== y.than) sai.push(`${url}: người khác nhận sai bản`);
        if (x.luot < tat.luot) sai.push(`${url}: người khác dùng khuôn của người này (${tat.luot} → ${x.luot} lượt)`);
      }
      assert(!sai.length, sai.join('\n      '));
    });

    await checkAsync('CT-10 · lô từ 12 câu đi 3 kết nối song song: kết quả đúng thứ tự; một kết nối đứt thì tự gọi lại; một kết nối lỗi thì cả lô báo lỗi, lần sau không lẫn; `DOC_KET_NOI=1` về một', async () => {
      const { moDocTurso } = await import('../platform/docTurso.ts');
      const bo = moDocTurso(gia.url, 'gia');
      const lo = (n: number, dau = 0) => Array.from({ length: n }, (_, i) => ({ sql: 'SELECT ? AS x', args: [`c${dau + i}`] }));
      const chay = async (n: number, dau = 0) => {
        await gia.dem();
        const dung = bo.doc(lo(n, dau), 20_000).every((d, i) => d.length === 1 && d[0].x === `c${dau + i}`);
        return [dung, (await gia.dem()).luot].join();
      };
      const sai: string[] = [];
      const la = (nhan: string, thay: string, dung: string) => { if (thay !== dung) sai.push(`${nhan}: ${thay} (đúng: ${dung})`); };
      try {
        la('11 câu', await chay(11), 'true,1');
        la('12 câu', await chay(12), 'true,3');
        la('100 câu', await chay(100), 'true,3');
        await gia.cheDo({ ngatKhiNhan: 1 });
        if (!bo.doc(lo(50), 20_000).every((d, i) => d[0].x === `c${i}`)) sai.push('đứt một kết nối: sai kết quả');
        await gia.cheDo({ http: { ma: 500, n: 1 } });
        let nem = '';
        try { bo.doc(lo(50), 20_000); } catch (e) { nem = (e as Error).message; }
        if (!nem.includes('status=500')) sai.push(`một kết nối lỗi: ${nem || 'không báo'}`);
        await gia.cheDo({});
        la('sau lỗi', await chay(40, 1000), 'true,3');
        process.env.DOC_KET_NOI = '1';
        la('DOC_KET_NOI=1', await chay(40), 'true,1');
        process.env.DOC_KET_NOI = 'x';
        la('DOC_KET_NOI sai chữ', await chay(40), 'true,1');
      } finally { delete process.env.DOC_KET_NOI; await gia.cheDo({}); bo.dong(); }
      assert(!sai.length, sai.join('\n      '));
    });
  } finally {
    console.warn = log; console.error = loi;
    dbMod.datKetNoiChoPhepKiem(conn);
    may.close(); may.closeAllConnections();
    gia.dong();
  }
}
