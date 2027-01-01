/**
 * PHÉP KIỂM ĐỢT 28c · VIỆC 6 — mở app bớt lời gọi: `/demo/session?kem=1` kèm số chờ duyệt + chi nhánh, `/cases/:id` kèm bằng chứng.
 * Máy chủ: phần kèm giống từng chữ câu trả lời của GET lẻ, đủ vai, qua Turso giả. Web: nạp vào bản nhớ, không giữ số của người trước hay trước lần ghi.
 */
import type Database from 'libsql';
import { soSanhLop, thuTuKyHieu, type LopSapXep } from '../../../shared/domain/index.ts';
import { tepDbDangDung } from './banSaoDb.ts';
import { moTursoGia } from './prDot19.tests.ts';
import type { YThucTestKit } from './yThuc.tests.ts';

const DEM = '/yeu-cau/dem?cuaToi=1', CN = '/ref/branches';

export async function runPrDot28cTests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn } = t as any;
  const dbMod: any = await import('../db.ts');
  const { createApp } = await import('../app.ts');
  const { createSession, SESSION_COOKIE } = await import('../auth.ts');
  console.log('\nĐỢT 28c · Việc 6 · Mở app kèm số chờ duyệt, chi nhánh, bằng chứng Case');

  const gia = await moTursoGia(tepDbDangDung());
  const moi: Database.Database = dbMod.moKetNoiTurso(gia.url, 'gia');
  const may = createApp().listen(0);
  const goi = async (token: string, url: string, noi = moi) => {
    dbMod.datKetNoiChoPhepKiem(noi);
    await gia.dem();
    try {
      const r = await fetch(`http://127.0.0.1:${(may.address() as any).port}/api${url}`, { headers: { cookie: `${SESSION_COOKIE}=${token}` } });
      return { ma: r.status, json: await r.json() as any, luot: (await gia.dem()).luot as number };
    } finally { dbMod.datKetNoiChoPhepKiem(conn); }
  };
  const moc = () => { conn.prepare("UPDATE moc_he_thong SET luc = ?, ngay = (SELECT value FROM demo_config WHERE key = 'demo_date') WHERE khoa LIKE 'quet:%'").run(new Date().toISOString()); };
  const s = (x: unknown) => JSON.stringify(x);
  const nguoi = conn.prepare(`SELECT r.key AS vai, MIN(ur.user_id) AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id
    WHERE ur.status = 'active' AND u.status = 'active' GROUP BY r.key`).all() as { vai: string; id: number }[];

  try {
    await checkAsync('KEM-1 · phiên `?kem=1` từng vai: phần kèm = đúng GET lẻ, số chờ duyệt chỉ cho người duyệt; không `kem` thì phiên như cũ; lần hai không thêm lượt mạng', async () => {
      const sai: string[] = [];
      let coDem = 0;
      assert(nguoi.length >= 5, `chỉ có ${nguoi.length} vai để thử`);
      for (const { vai, id } of nguoi) {
        const token = createSession(id);
        moc();
        await goi(token, '/demo/session'); await goi(token, '/demo/session?kem=1');
        const [thuong, kem, dem, cn] = [await goi(token, '/demo/session'), await goi(token, '/demo/session?kem=1'), await goi(token, DEM), await goi(token, CN)];
        const { kem: phan, ...con } = kem.json;
        const boGio = (x: any) => s({ ...x, bayGio: 0 });
        if (thuong.json.kem !== undefined || boGio(con) !== boGio(thuong.json)) sai.push(`${vai}: phiên khác bản không kèm`);
        if (s(phan?.[CN]) !== s(cn.json)) sai.push(`${vai}: chi nhánh kèm ${s(phan?.[CN])} ≠ ${s(cn.json)}`);
        const duyet = !!thuong.json.nav.workApprove;
        if (duyet) coDem++;
        if (duyet ? s(phan?.[DEM]) !== s(dem.json) : DEM in phan) sai.push(`${vai}: số chờ duyệt kèm ${s(phan?.[DEM])} ≠ ${s(dem.json)}`);
        if (kem.luot > thuong.luot) sai.push(`${vai}: ${thuong.luot} → ${kem.luot} lượt mạng`);
      }
      assert(coDem > 0 && coDem < nguoi.length, 'phải có cả vai duyệt lẫn vai không duyệt');
      assert(!sai.length, sai.join('\n      '));
    });

    await checkAsync('KEM-9 · Việc 7.2: phiên đầu tiên của hàm vừa dậy (kết nối mới, chưa nhớ gì) ≤ 10 lượt mạng, kèm hay không, trả đúng bản lúc ấm', async () => {
      const { nhoTienTrinh } = await import('../platform/nhoCau.ts');
      const sai: string[] = [];
      for (const { vai, id } of nguoi) for (const url of ['/demo/session', '/demo/session?kem=1']) {
        const token = createSession(id);
        moc();
        const am = await goi(token, url);
        nhoTienTrinh.clear();
        const lanh = await goi(token, url, dbMod.moKetNoiTurso(gia.url, 'gia'));
        if (s({ ...lanh.json, bayGio: 0 }) !== s({ ...am.json, bayGio: 0 })) sai.push(`${vai} ${url}: khác bản lúc ấm`);
        if (lanh.luot > 10) sai.push(`${vai} ${url}: ${lanh.luot} lượt`);
      }
      assert(!sai.length, sai.join('\n      '));
    });

    await checkAsync('KEM-10 · đến lượt quét yêu cầu: phiên không quét, không kèm số chờ duyệt (web gọi lẻ như cũ); quét xong thì kèm lại', async () => {
      const token = createSession(nguoi.find((n) => n.vai === 'manager')!.id);
      const docMoc = () => (conn.prepare("SELECT luc FROM moc_he_thong WHERE khoa = 'quet:yeu-cau'").get() as any).luc;
      moc();
      conn.prepare("UPDATE moc_he_thong SET luc = NULL WHERE khoa = 'quet:yeu-cau'").run();
      const dau = await goi(token, '/demo/session?kem=1');
      assert(!(DEM in dau.json.kem) && CN in dau.json.kem && docMoc() === null, `phiên vẫn quét: ${s(dau.json.kem)}`);
      const dem = await goi(token, DEM);
      assert(dem.ma === 200 && docMoc() !== null, 'GET lẻ phải quét');
      assert(s((await goi(token, '/demo/session?kem=1')).json.kem[DEM]) === s(dem.json), 'quét xong phải kèm lại');
    });

    await checkAsync('KEM-2 · chưa đăng nhập: `?kem=1` không kèm gì', async () => {
      const r = await goi('khong-co', '/demo/session?kem=1');
      assert(r.json.authenticated === false && !('kem' in r.json), s(r.json));
    });

    await checkAsync('KEM-3 · /cases/:id kèm bằng chứng = đúng GET /attachments, mọi vai; người xem được Case mà không xem được tệp thì không kèm', async () => {
      const { id: pa, case_id: ca } = conn.prepare(`SELECT id, case_id FROM case_interventions WHERE status != 'cancelled' ORDER BY case_id, id LIMIT 1`).get() as { id: number; case_id: number };
      const duong = `/attachments?ownerType=sos_case&ownerId=${ca}`;
      const them = (loai: string, cua: number) => Number(conn.prepare(`INSERT INTO attachments (owner_type, owner_id, kind, display_name, url, uploaded_by, created_at)
        VALUES (?, ?, 'link', 'thử 28c', 'https://example.com/a', ?, '2026-01-05T03:00:00.000Z')`).run(loai, cua, nguoi[0].id).lastInsertRowid);
      const tep = them('sos_case', ca), tepPa = them('case_intervention', pa);
      const chu = conn.prepare('SELECT owner_user_id AS o FROM sos_cases WHERE id = ?').get(ca).o;
      const sai: string[] = [];
      let kemDuoc = 0, hep = 0;
      try {
        for (const { vai, id } of nguoi) for (const giu of [false, true]) {
          conn.prepare('UPDATE sos_cases SET owner_user_id = ? WHERE id = ?').run(giu ? id : chu, ca);
          const token = createSession(id);
          const [c, a] = [await goi(token, `/cases/${ca}`), await goi(token, duong)];
          if (c.ma !== 200) { if ('kem' in c.json) sai.push(`${vai}: ${c.ma} mà có kèm`); continue; }
          const oPa = s((c.json.interventions as any[]).filter((iv) => iv.tep.length).map((iv) => [iv.id, iv.tep.map((x: any) => x.id)]));
          if (oPa !== s([[pa, [tepPa]]])) sai.push(`${vai}: tệp của PA lẫn hoặc mất: ${oPa}`);   // tệp Case và tệp PA đọc chung một câu
          if (a.ma === 200) { kemDuoc++; if (s(c.json.kem?.[duong]) !== s(a.json)) sai.push(`${vai}: kèm ≠ GET lẻ`); if (!a.json.rows.length) sai.push(`${vai}: không thấy tệp vừa thêm`); }
          else { hep++; if ('kem' in c.json) sai.push(`${vai}: GET tệp ${a.ma} mà Case vẫn kèm`); }
        }
      } finally {
        conn.prepare('UPDATE sos_cases SET owner_user_id = ? WHERE id = ?').run(chu, ca);
        conn.prepare('DELETE FROM attachments WHERE id IN (?, ?)').run(tep, tepPa);
      }
      assert(kemDuoc > 0 && hep > 0, `ca vô nghĩa: ${kemDuoc} vai có kèm, ${hep} vai xem Case mà không xem tệp`);
      assert(!sai.length, sai.join('\n      '));
    });
  } finally {
    dbMod.datKetNoiChoPhepKiem(conn);
    may.close(); moi.close(); await gia.dong();
  }

  /* ---- web ---- */
  const api = await import('../../../web/src/lib/api.ts');
  const ua = await import('../../../web/src/lib/useApi.ts');
  const goc = globalThis.fetch, gocNow = Date.now;
  let cho: { url: string; tra: (b: unknown) => void }[] = [];
  globalThis.fetch = ((url: string) => new Promise((res) => { cho.push({ url, tra: (b) => res({ ok: true, status: 200, text: async () => s(b) } as Response) }); })) as typeof fetch;
  const soGoi = (p: string) => cho.filter((c) => c.url === `/api${p}`).length;
  const tra = (p: string, b: unknown) => { const i = cho.findIndex((c) => c.url === `/api${p}`); assert(i >= 0, `không có lời gọi đang chờ ${p}`); cho.splice(i, 1)[0].tra(b); };
  const batDau = () => { api.invalidateAll(); cho = []; };
  const phien = (cn: number) => ({ authenticated: true, kem: { [CN]: [{ id: cn }], [DEM]: { cho: cn } } });
  const TEP = '/attachments?ownerType=sos_case&ownerId=7';
  try {
    await checkAsync('KEM-4 · web nạp phần kèm: badge và ô chi nhánh không gọi riêng (chi nhánh giữ cả sau 10 s), phiên trả ra không còn `kem`', async () => {
      batDau();
      const p = ua.getChung<any>(ua.DUONG_PHIEN_KEM); tra(ua.DUONG_PHIEN_KEM, phien(1));
      assert(!('kem' in await p), 'phiên còn mang `kem`');
      try {
        Date.now = () => gocNow() + 60_000;
        ua.taiTruoc(DEM);
        const cn = await ua.taiVaNho<{ id: number }[]>(CN);
        assert(cho.length === 0 && cn?.d[0].id === 1, `còn ${cho.map((c) => c.url)}`);
      } finally { Date.now = gocNow; }
    });

    await checkAsync('KEM-5 · đổi tài khoản / góc nhìn / đăng xuất: bản kèm của người trước mất hết; phiên cũ về muộn không ghi đè', async () => {
      batDau();
      const cu = ua.getChung<any>(ua.DUONG_PHIEN_KEM); tra(ua.DUONG_PHIEN_KEM, phien(1)); await cu;
      const muon = ua.getChung<any>(ua.DUONG_PHIEN_KEM);
      api.invalidateAll();
      tra(ua.DUONG_PHIEN_KEM, phien(1)); await muon;
      for (const d of [CN, DEM]) { ua.taiTruoc(d); assert(soGoi(d) === 1, `${d}: vẫn dùng bản của người trước`); tra(d, []); }
    });

    await checkAsync('KEM-6 · duyệt xong: số chờ duyệt gọi lại ngay; phiên bắt đầu trước lần ghi về sau không đặt số cũ', async () => {
      batDau();
      const p = ua.getChung<any>(ua.DUONG_PHIEN_KEM); tra(ua.DUONG_PHIEN_KEM, phien(3)); await p;
      api.invalidate('/yeu-cau');
      ua.taiTruoc(DEM); assert(soGoi(DEM) === 1, 'duyệt xong phải gọi lại'); tra(DEM, { cho: 2 });
      batDau();
      const cham = ua.getChung<any>(ua.DUONG_PHIEN_KEM);
      await new Promise((r) => setTimeout(r, 3));
      const ghi = api.api.post('/x', {}); tra('/x', {}); await ghi;
      tra(ua.DUONG_PHIEN_KEM, phien(3)); await cham;
      ua.taiTruoc(DEM); assert(soGoi(DEM) === 1, 'có lần ghi giữa chừng mà vẫn dùng số kèm'); tra(DEM, {});
    });

    await checkAsync('KEM-7 · Case: bằng chứng đi kèm không gọi riêng; vừa thêm tệp thì gọi lại; máy chủ không kèm thì gọi lẻ như cũ', async () => {
      batDau();
      const mo = async (b: unknown) => { const x = ua.taiVaNho<any>('/cases/7'); tra('/cases/7', b); return (await x)!.d; };
      const d = await mo({ id: 7, kem: { [TEP]: { rows: [1] } } });
      assert(s(d) === '{"id":7}', s(d));
      ua.taiTruoc(TEP); await 0; assert(soGoi(TEP) === 0, 'vẫn gọi riêng');
      api.invalidate('/attachments');
      ua.taiTruoc(TEP); await 0; assert(soGoi(TEP) === 1, 'thêm tệp xong phải gọi lại'); tra(TEP, { rows: [1, 2] });
      batDau();
      await mo({ id: 7 });
      ua.taiTruoc(TEP); await 0; assert(soGoi(TEP) === 1, 'không kèm thì gọi lẻ'); tra(TEP, { rows: [] });
      /* Hook (`batDauTai`) mở Case khác cùng số đầu: `/cases/70` không nạp nhầm `/cases/7`. */
      batDau();
      const k = ua.taiVaNho<any>('/cases/70'); tra('/cases/70', { id: 70, kem: { [TEP]: { rows: [9] } } }); await k;
      ua.taiTruoc(TEP); await 0; assert(soGoi(TEP) === 1, 'nạp nhầm Case'); tra(TEP, { rows: [] });
    });
  } finally { batDau(); globalThis.fetch = goc; Date.now = gocNow; }

  /* Việc 7.3 — so tên lớp (Công việc "Tất cả", Tổng quan Quản trị xếp vài nghìn dòng). */
  check('KEM-8 · xếp lớp: thứ tự y như công thức cũ, mỗi tên lớp chỉ dựng biểu thức một lần', () => {
    const cu = (a: LopSapXep, b: LopSapXep, soGiam: boolean): number => {   // chép công thức trước 28c
      if ((a.branchId ?? 0) !== (b.branchId ?? 0)) return (a.branchId ?? 0) - (b.branchId ?? 0);
      const khoa = (x: LopSapXep) => {
        const cn = x.code.trim().split(/[\s-]+/)[0] ?? '';
        const m = new RegExp(`^${cn}[\\s-]+(.+)$`, 'i').exec(x.code.trim());
        const d = m && /^(FT[\s-]*RF|FT|PRE[\s-]*FOU|FOUND|FOU|BE|ELE|[A-Z][A-Z0-9]{1,5})[\s-]+(\d{1,4}[A-Za-z]?)$|^(FT[\s-]*RF|FT|PRE[\s-]*FOU|FOUND|FOU|BE|ELE)(\d{1,4}[A-Za-z]?)$/i.exec(m[1].trim());
        if (!d) return { cn, bac: 99, so: Number.MAX_SAFE_INTEGER, chu: x.code, kh: '' };
        const t = (d[1] ?? d[3]).toUpperCase().replace(/[\s-]/g, ''), so = (d[2] ?? d[4]).toUpperCase();
        const kh = t === 'FTRF' ? 'FT RF' : t === 'PREFOU' ? 'Pre FOU' : t === 'FOUND' ? 'FOU' : t;
        return { cn, bac: thuTuKyHieu(kh), so: parseInt(so, 10), chu: so.replace(/^\d+/, ''), kh };
      };
      const x = khoa(a), y = khoa(b);
      const so = soGiam ? y.so - x.so || y.chu.localeCompare(x.chu) : x.so - y.so || x.chu.localeCompare(y.chu);
      return x.cn.localeCompare(y.cn) || x.bac - y.bac || x.kh.localeCompare(y.kh) || so || a.code.localeCompare(b.code);
    };
    const ma = ['MB FT 9', 'MB FT 10', 'mb ft 10', 'MB-FT-10', 'MB FT RF 2', 'MB FT-RF2', 'MB Pre FOU 03', 'MB PREFOU 3A', 'MB FOUND 1', 'MB FOU 1', 'MB BE 101A', 'MB BE 101B',
      'MB PET 4', 'MB KET 4', 'HD ELE7', 'HD FT 0009', 'HD', '', ' ', 'HD Lớp lạ', 'HD FT', '- 5', 'MB  FT  9 ', 'HD FT 12345'];
    const lop = [1, 2, undefined].flatMap((branchId) => ma.map((code) => ({ code, branchId })));
    const Goc = globalThis.RegExp;
    let dung = 0;
    globalThis.RegExp = new Proxy(Goc, { construct: (T, x) => { dung++; return new T(...(x as [string, string])); } });
    try { for (let i = 0; i < 20; i++) [...lop].sort((a, b) => soSanhLop(a, b)); } finally { globalThis.RegExp = Goc; }
    assert(dung <= ma.length, `dựng ${dung} biểu thức cho ${ma.length} tên lớp`);
    for (const giam of [false, true]) for (const a of lop) for (const b of lop) {
      const [x, y] = [soSanhLop(a, b, giam), cu(a, b, giam)];
      assert(Math.sign(x) === Math.sign(y), `${JSON.stringify([a, b, giam])}: ${x}, trước ${y}`);
    }
  });
}
