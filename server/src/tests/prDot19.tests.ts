/**
 * PHÉP KIỂM ĐỢT 19 (N385) — đường đọc database: đọc thẳng Turso một lượt mạng mỗi câu, gửi trước nhiều câu, gói dòng, sai số tham số.
 * Turso giả (`hranaGia.ts`, tiến trình riêng) phục vụ CHÍNH tệp SQLite của phép kiểm. Không nối Turso thật.
 */
import { spawn, type ChildProcess } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import Database from 'libsql';
import { tepDbDangDung } from './banSaoDb.ts';
import type { YThucTestKit } from './yThuc.tests.ts';

export type TursoGia = { url: string; dem(): Promise<{ luot: number; noi: number; cau: string[]; dau: number[] }>; cheDo(m: object): Promise<void>; dong(): void };
export async function moTursoGia(tep: string, treMs = 0): Promise<TursoGia> {
  const ma = fileURLToPath(new URL(`./hranaGia.${import.meta.url.endsWith('.ts') ? 'ts' : 'js'}`, import.meta.url));
  const con: ChildProcess = spawn(process.execPath, [ma, tep, String(treMs)], { stdio: ['ignore', 'pipe', 'inherit', 'ipc'] });
  const cong = await new Promise<string>((ok, hong) => {
    let ra = '';
    con.stdout!.on('data', (d) => { ra += d; const m = /CONG (\d+)/.exec(ra); if (m) ok(m[1]); });
    con.on('exit', (m) => hong(new Error(`Turso giả thoát sớm (mã ${m})`)));
  });
  const url = `http://127.0.0.1:${cong}`;
  return {
    url,
    dem: async () => (await fetch(`${url}/dem`)).json() as any,
    cheDo: async (m) => { await (await fetch(`${url}/che-do`, { method: 'POST', body: JSON.stringify(m) })).text(); },
    dong: () => { con.removeAllListeners('exit'); con.kill(); },
  };
}

export async function runPrDot19Tests(t: YThucTestKit) {
  const { checkAsync, check, assert, conn } = t as any;
  const dbMod: any = await import('../db.ts');
  const { chayVoiHan } = await import('../platform/hanGio.ts');
  console.log('\nĐỢT 19 · Đường đọc database (N385)');

  const gia = await moTursoGia(tepDbDangDung());
  const TOKEN = 'ma-bi-mat-dot19';
  /** Kết nối như bản chính (`db()` khi có biến Turso) tới Turso giả; `cu` = tắt đường đọc thẳng. */
  const mo = (cu = false): Database.Database => {
    const truoc = process.env.DOC_THANG;
    if (cu) process.env.DOC_THANG = '0'; else delete process.env.DOC_THANG;
    try { return dbMod.moKetNoiTurso(gia.url, TOKEN); } finally { if (truoc === undefined) delete process.env.DOC_THANG; else process.env.DOC_THANG = truoc; }
  };
  const voiKetNoi = <T>(c: Database.Database, fn: () => T): T => { dbMod.datKetNoiChoPhepKiem(c); try { return fn(); } finally { dbMod.datKetNoiChoPhepKiem(conn); } };
  const loiCua = (fn: () => unknown): any => { try { fn(); return null; } catch (e) { return e; } };
  /** So cả kiểu: ArrayBuffer (blob của libsql), -0, thứ tự cột. */
  const ta = (v: any): string => (v instanceof ArrayBuffer ? `ab:${Buffer.from(v).toString('hex')}` : Array.isArray(v) ? `[${v.map(ta).join()}]`
    : v && typeof v === 'object' ? `{${Object.entries(v).map(([k, x]) => `${k}=${ta(x)}`).join()}}` : `${typeof v}:${Object.is(v, -0) ? '-0' : String(v)}`);

  try {
    conn.exec('CREATE TABLE IF NOT EXISTS zz_dot19 (id INTEGER PRIMARY KEY, ten TEXT, so REAL, tep BLOB, "ACTION" TEXT, "KEY" TEXT)');
    conn.prepare('INSERT INTO zz_dot19 (id, ten, so, tep, "ACTION", "KEY") VALUES (?,?,?,?,?,?)').run(1, 'Đỗ "A"\n', 6.5, Buffer.from([0, 255, 7]), 'x', 'k1');
    conn.prepare('INSERT INTO zz_dot19 (id, ten, so, tep, "ACTION", "KEY") VALUES (?,?,?,?,?,?)').run(2, null, 7, null, null, null);

    const CAU: [string, unknown[]][] = [
      ['SELECT * FROM zz_dot19 ORDER BY id', []],
      ['SELECT 9007199254740993 AS lon, -5 AS am, 1.0 AS thuc, 0.1 + 0.2 AS le, NULL AS trong', []],
      ['SELECT x\'0102\' AS b, x\'\' AS b0, \'\' AS chu0', []],
      ['SELECT 1 AS a, 2 AS b, 3 AS a', []],
      ['SELECT typeof(?) AS t1, typeof(?) AS t2, typeof(?) AS t3, typeof(?) AS t4', [1, 'a', null, undefined]],
      ['SELECT ?2 AS hai, ?1 AS mot, ?1 AS motNua', ['m', 6.5]],
      ['SELECT ? AS lon, ? AS le', [9007199254740993n, 2.25]],
      ['SELECT ? AS b, ? AS n', [Buffer.from('ab'), 1]],
      ['SELECT id FROM zz_dot19 WHERE id IN (SELECT value FROM json_each(?)) ORDER BY id DESC', [JSON.stringify([1, 2])]],
      ['WITH a(x) AS (SELECT id FROM zz_dot19) SELECT COUNT(*) AS n FROM a WHERE x >= ?', [2]],
      ['SELECT id FROM zz_dot19 WHERE ten IS ?', [null]],
      ['  \n SELECT id FROM zz_dot19 WHERE id > ?', [99]],
    ];

    await checkAsync('D19-1a · 12 câu đủ kiểu: đọc thẳng = đường cũ qua Turso = tệp cục bộ, từng ô kể cả kiểu (all và get)', async () => {
      const [thang, cu] = [mo(), mo(true)];
      for (const [sql, args] of CAU) {
        for (const m of ['all', 'get'] as const) {
          const [a, b, c] = [thang, cu, conn].map((x) => ta((x.prepare(sql) as any)[m](...args)));
          assert(a === b && b === c, `${m} ${sql}\n   thẳng ${a}\n   cũ    ${b}\n   tệp   ${c}`);
        }
      }
      const r: any = thang.prepare('SELECT * FROM zz_dot19 WHERE id = 1').get();
      assert(r.action === 'x' && r.key === 'k1' && !('_metadata' in r), `khoá chữ thường: ${ta(r)}`);
      assert((thang.prepare('SELECT id FROM zz_dot19 WHERE id IN (?, ?) ORDER BY id').all([1, 2]) as any[]).length === 2, 'mảng tham số');
      assert((loiCua(() => thang.prepare('SELECT @s AS s').get({ s: 1 }))?.message ?? '').includes('tham số đặt tên'), 'tham số đặt tên vẫn bị cấm');
      assert(loiCua(() => thang.prepare('SELECT ? AS s').all(true)) instanceof TypeError, 'boolean phải ném TypeError');
    });

    await checkAsync('D19-1b · 54 câu khác nhau tốn đúng 54 lượt mạng, một kết nối; đếm câu / dòng như cũ; `DOC_THANG=0` đi đường cũ', async () => {
      const { soCauSql, soDongSql } = await import('../platform/nguCanhRequest.ts');
      const chay = (c: Database.Database) => { for (let i = 0; i < 54; i++) assert((c.prepare(`SELECT ${i} AS n`).get() as any).n === i, `câu ${i}`); };
      const thang = mo(); const cu = mo(true);
      thang.prepare('SELECT 0 AS am').get(); cu.prepare('SELECT 0 AS am').get();
      await gia.dem();
      const [c0, d0] = [soCauSql(), soDongSql()];
      chay(thang);
      const [c1, d1] = [soCauSql(), soDongSql()];
      const d = await gia.dem();
      assert(d.luot === 54 && d.cau.length === 54, `đọc thẳng: ${d.luot} lượt, ${d.cau.length} câu`);
      assert(c1 - c0 === 54 && d1 - d0 === 54, `bộ đếm: ${c1 - c0} câu, ${d1 - d0} dòng`);
      chay(cu);
      const e = await gia.dem();
      assert(e.luot === 108, `đường cũ phải 108 lượt (describe + cursor), thấy ${e.luot}`);
    });

    await checkAsync('D19-1c · ghi ngoài giao dịch rồi đọc thấy ngay; đọc trong tx() thấy dòng chưa commit, kể cả câu chuẩn bị trước giao dịch; cuộn lại thì hết', async () => {
      const c = mo();
      voiKetNoi(c, () => {
        const dem = () => (c.prepare('SELECT COUNT(*) AS n FROM zz_dot19').get() as any).n as number;
        const san = c.prepare('SELECT COUNT(*) AS n FROM zz_dot19');
        c.prepare('INSERT INTO zz_dot19 (id, ten) VALUES (?, ?)').run(3, 'ba');
        assert(dem() === 3, `sau ghi lẻ: ${dem()}`);
        assert((c.prepare('UPDATE zz_dot19 SET ten = ? WHERE id = ? RETURNING ten').get('ba mới', 3) as any).ten === 'ba mới', 'RETURNING');
        assert((c.prepare('SELECT ten FROM zz_dot19 WHERE id = 3').get() as any).ten === 'ba mới', 'đọc sau RETURNING');
        const e = loiCua(() => dbMod.tx(() => {
          c.prepare('INSERT INTO zz_dot19 (id, ten) VALUES (?, ?)').run(4, 'bốn');
          assert(dem() === 4, `trong tx: ${dem()}`);
          assert((san.get() as any).n === 4, 'câu chuẩn bị trước giao dịch phải đọc trong giao dịch');
          throw new Error('cuộn lại');
        }));
        assert(e?.message === 'cuộn lại', String(e?.message));
        assert(dem() === 3, `sau cuộn lại: ${dem()}`);
        c.prepare('DELETE FROM zz_dot19 WHERE id = 3').run();
      });
    });

    await checkAsync('D19-1d · kết nối đang giữ bị ngắt → câu sau vẫn đúng, thử lại đúng một lần; ngắt hẳn → lỗi mất kết nối được `laLoiMatKetNoiTurso` nhận', async () => {
      const c = mo();
      const hoi = () => (c.prepare('SELECT COUNT(*) AS n FROM zz_dot19').get() as any).n;
      hoi();
      await gia.cheDo({ ngatKetNoiGiu: true });
      assert(hoi() === 2, 'sau khi kết nối giữ bị đóng');
      await gia.dem();
      await gia.cheDo({ ngatKhiNhan: 1 });
      assert(hoi() === 2, 'sau một lần ngắt');
      const d = await gia.dem();
      assert(d.luot === 2, `một lần ngắt: ${d.luot} lượt (đợi 2)`);
      await gia.cheDo({ ngatKhiNhan: 9 });
      const e = loiCua(hoi);
      assert(e && dbMod.laLoiMatKetNoiTurso(e), `ngắt hẳn: ${e?.name} ${e?.message}`);
      assert((await gia.dem()).luot === 2, 'ngắt hẳn chỉ thử lại một lần');
      await gia.cheDo({});
      assert(hoi() === 2, 'máy chủ sống lại thì đọc được');
    });

    await checkAsync('D19-1e · câu sai → SqliteError kèm thông điệp SQLite, không coi là mất kết nối; mã lỗi HTTP → lỗi có mã, không lộ token', async () => {
      const c = mo();
      const e = loiCua(() => c.prepare('SELECT * FROM khong_co_bang').all());
      assert(e instanceof (Database as any).SqliteError && e.name === 'SqliteError' && e.code === 'SQLITE_ERROR' && /no such table: khong_co_bang/.test(e.message), `${e?.name} ${e?.code} ${e?.message}`);
      assert(!dbMod.laLoiMatKetNoiTurso(e), 'câu sai không phải mất kết nối');
      await gia.cheDo({ http: { ma: 401, n: 1 } });
      const h = loiCua(() => c.prepare('SELECT 1 AS n').all());
      assert(h && /status=401/.test(h.message) && !String(h.stack).includes(TOKEN), `${h?.message}`);
      assert((c.prepare('SELECT 1 AS n').get() as any).n === 1, 'câu sau vẫn chạy');
    });

    await checkAsync('D19-1f · máy chủ không trả lời → dừng trong hạn của lời gọi, câu sau vẫn chạy', async () => {
      const c = mo();
      c.prepare('SELECT 1 AS n').get();
      await gia.cheDo({ treo: 1 });
      const t0 = performance.now();
      const e = loiCua(() => chayVoiHan(Date.now() + 1200, () => c.prepare('SELECT 1 AS n').get()));
      const ms = performance.now() - t0;
      assert(e && /không trả lời/.test(e.message) && ms < 1200, `${Math.round(ms)} ms · ${e?.message}`);
      assert((c.prepare('SELECT 7 AS n').get() as any).n === 7, 'câu sau vẫn chạy');
    });

    await checkAsync('D19-1g · câu không đọc thẳng được vẫn đi libsql: PRAGMA, raw, pluck, safeIntegers, last_insert_rowid', async () => {
      const c = mo();
      assert((c.pragma('foreign_keys') as any)[0].foreign_keys === 1, 'pragma');
      const SQL = 'SELECT id, ten FROM zz_dot19 ORDER BY id';
      assert(ta(c.prepare(SQL).raw(true).all()) === ta(conn.prepare(SQL).raw(true).all()), 'raw');
      assert(ta(c.prepare(SQL).pluck().all()) === ta(conn.prepare(SQL).pluck().all()), 'pluck');
      assert(typeof (c.prepare(SQL).safeIntegers(true).all() as any)[0].id === 'bigint', 'safeIntegers');
      voiKetNoi(c, () => {
        dbMod.tx(() => {
          c.prepare('INSERT INTO zz_dot19 (id) VALUES (?)').run(77);
          assert((c.prepare('SELECT last_insert_rowid() AS id').get() as any).id === 77, 'last_insert_rowid');
        });
        c.prepare('DELETE FROM zz_dot19 WHERE id = ?').run(77);
      });
    });

    /* ---------- Việc 2 · gửi trước nhiều câu trong một lượt ---------- */
    const { chayTrongRequest, soCauSql, soDongSql, cauTruocChuaDung } = await import('../platform/nguCanhRequest.ts') as any;
    const SQL2 = 'SELECT id, ten FROM zz_dot19 WHERE id = ?';
    const doc2 = (id: number) => dbMod.db().prepare(SQL2).all(id);

    await checkAsync('D19-2a · gửi trước 3 câu: một lượt mạng, kết quả như đọc lẻ, dùng một lần', async () => {
      const c = mo();
      await gia.dem();
      const [ra, conThua, cau] = voiKetNoi(c, () => chayTrongRequest('GET', () => {
        const c0 = soCauSql();
        dbMod.docTruoc([() => doc2(1), () => doc2(2), () => doc2(99), () => doc2(2)]);
        const r = [doc2(1), doc2(2), doc2(99)];
        return [ta(r), cauTruocChuaDung(), soCauSql() - c0];
      }));
      const d = await gia.dem();
      assert(d.luot === 1 && cau === 3 && conThua.length === 0, `${d.luot} lượt · ${cau} câu · thừa ${conThua.length}`);
      assert(ra === ta([1, 2, 99].map((id) => conn.prepare(SQL2).all(id))), ra);
      voiKetNoi(c, () => chayTrongRequest('GET', () => { dbMod.docTruoc([() => doc2(1), () => doc2(2)]); doc2(1); doc2(1); }));
      assert((await gia.dem()).luot === 2, 'lần đọc thứ hai của cùng câu phải đi mạng');
    });

    await checkAsync('D19-2b · ghi xen giữa (run, RETURNING, exec, trong tx) → đọc lại, không dùng kết quả gửi trước', async () => {
      const c = mo();
      const GHI: [string, () => void][] = [
        ['run', () => { c.prepare('UPDATE zz_dot19 SET ten = ? WHERE id = ?').run('mới', 2); }],
        ['RETURNING', () => { c.prepare('UPDATE zz_dot19 SET ten = ? WHERE id = ? RETURNING id').all('mới', 2); }],
        ['exec', () => { c.exec("UPDATE zz_dot19 SET ten = 'mới' WHERE id = 2"); }],
        ['tx', () => { dbMod.tx(() => { c.prepare('UPDATE zz_dot19 SET ten = ? WHERE id = ?').run('mới', 2); assert((doc2(2)[0] as any).ten === 'mới', 'trong tx'); }); }],
      ];
      for (const [ten, ghi] of GHI) {
        conn.prepare('UPDATE zz_dot19 SET ten = NULL WHERE id = ?').run(2);
        const r = voiKetNoi(c, () => chayTrongRequest('GET', () => { dbMod.docTruoc([() => doc2(1), () => doc2(2)]); ghi(); return doc2(2); })) as any[];
        assert(r[0].ten === 'mới', `${ten}: ${ta(r)}`);
      }
      conn.prepare('UPDATE zz_dot19 SET ten = NULL WHERE id = ?').run(2);
    });

    await checkAsync('D19-2c · hàm gửi trước không ghi được gì, lỗi trong hàm không lọt ra; câu sai → đọc lẻ báo lỗi như cũ; ngoài request / tệp cục bộ không làm gì', async () => {
      const c = mo();
      const ghi = () => { c.prepare('INSERT INTO zz_dot19 (id) VALUES (?)').run(55); };
      const [r, loi] = voiKetNoi(c, () => chayTrongRequest('GET', () => {
        dbMod.docTruoc([ghi, () => c.exec('INSERT INTO zz_dot19 (id) VALUES (56)'), () => dbMod.tx(ghi), () => { throw new Error('x'); }, () => doc2(1), () => c.prepare('SELECT khong_co FROM zz_dot19').all()]);
        return [doc2(1), loiCua(() => c.prepare('SELECT khong_co FROM zz_dot19').all())];
      })) as any;
      assert(r.length === 1 && /no such column/.test(loi?.message), `${r.length} · ${loi?.message}`);
      assert(!conn.prepare('SELECT 1 FROM zz_dot19 WHERE id >= ?').get(55), 'không ghi');
      await gia.dem();
      voiKetNoi(c, () => dbMod.docTruoc([() => doc2(1), () => doc2(2)]));
      let chay = 0;
      chayTrongRequest('GET', () => dbMod.docTruoc([() => { chay++; }]));
      assert((await gia.dem()).luot === 0 && chay === 0, 'không gửi');
    });

    /* Đợt 21 Việc 6: `motLanTinh` — lượt chạy thử tới hết thì lượt thật nhận luôn kết quả, đúng một lần. */
    await checkAsync('D21-6a · hàm bọc motLanTinh: chạy thử xong thì lượt thật không tính lại, lần gọi sau tính như thường; ngoài docTruoc / tệp cục bộ như cũ', async () => {
      const c = mo();
      const tao = () => { const d = { xong: 0 }; return { d, fn: dbMod.motLanTinh(() => { const r = [...doc2(1), ...doc2(2)]; d.xong++; return r; }) }; };
      const dung = ta([...conn.prepare(SQL2).all(1), ...conn.prepare(SQL2).all(2)]);
      const x = tao();
      const dem = voiKetNoi(c, () => chayTrongRequest('GET', () => {
        dbMod.docTruoc([x.fn, () => [x.fn(), doc2(99), doc2(1)]]);
        const n = [x.d.xong], r = [x.fn()]; n.push(x.d.xong);
        r.push(x.fn()); n.push(x.d.xong);
        assert(r.every((y) => ta(y) === dung), ta(r));
        assert(r[0] !== r[1], 'hai lần gọi thật không dùng chung một mảng');
        return n;
      })) as number[];
      assert(dem.join() === '1,1,2', `số lần tính ${dem.join()}`);
      const y = tao();
      voiKetNoi(c, () => chayTrongRequest('GET', () => { y.fn(); y.fn(); }));
      chayTrongRequest('GET', () => { dbMod.docTruoc([y.fn, y.fn]); y.fn(); });
      assert(y.d.xong === 3, `không chạy thử: tính ${y.d.xong} lần`);
    });
    await checkAsync('D21-6c · ngày nghiệp vụ nhớ theo giờ = định dạng thẳng ở hai bên mọi mốc nửa đêm VN, hỏi lùi / tới xen kẽ; ngày hỏng vẫn ném lỗi', async () => {
      const { todayInBusinessTz } = await import('../util.ts');
      const thang = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' });
      const NUA_DEM = Date.UTC(2026, 11, 31, 17);
      for (const lech of [-1, 0, 1, -3_600_001, 3_599_999, 3_600_000, -86_400_000, 86_399_999, 0, -1]) {
        const d = new Date(NUA_DEM + lech);
        assert(todayInBusinessTz(d) === thang.format(d), `${d.toISOString()}: ${todayInBusinessTz(d)}`);
      }
      assert(loiCua(() => todayInBusinessTz(new Date(NaN))) instanceof RangeError, 'ngày hỏng phải ném lỗi');
    });
    await checkAsync('D21-6b · ghi xen giữa, hàm lỗi, hàm nuốt tín hiệu → lượt thật tính lại, không nhận kết quả cũ', async () => {
      const c = mo();
      const cu = process.env.PISA_DONG_BANG_NHO; delete process.env.PISA_DONG_BANG_NHO;
      try {
        const doc = dbMod.motLanTinh(() => doc2(2));
        const r = voiKetNoi(c, () => chayTrongRequest('GET', () => { dbMod.docTruoc([doc, () => doc2(1)]); c.prepare('UPDATE zz_dot19 SET ten = ? WHERE id = ?').run('mới', 2); return doc(); })) as any[];
        assert(r[0].ten === 'mới', `ghi xen giữa: ${ta(r)}`);
        const loi = dbMod.motLanTinh(() => { doc2(1); throw new Error('lỗi thật'); });
        const e = loiCua(() => voiKetNoi(c, () => chayTrongRequest('GET', () => { dbMod.docTruoc([loi, () => doc2(2)]); return loi(); })));
        assert(e?.message === 'lỗi thật', `hàm lỗi: ${e?.message}`);
        const nuot = dbMod.motLanTinh(() => { try { return doc2(1).length; } catch { return -1; } });
        const n = voiKetNoi(c, () => chayTrongRequest('GET', () => { dbMod.docTruoc([nuot, () => doc2(2)]); return nuot(); }));
        assert(n === 1, `nuốt tín hiệu: ${n}`);
      } finally {
        if (cu !== undefined) process.env.PISA_DONG_BANG_NHO = cu;
        conn.prepare('UPDATE zz_dot19 SET ten = NULL WHERE id = ?').run(2);
      }
    });

    const { loadPrincipal } = await import('../permissions.ts');
    const { myWork } = await import('../worklist/mywork.ts');
    const { demoToday } = await import('../demoConfig.ts');
    const { docMoc } = await import('../platform/mocHeThong.ts');
    const { datMoc } = await import('../platform/nguCanhRequest.ts');
    const nguoi = (sql: string) => (conn.prepare(sql).get() as any).id as number;
    const VAI: [string, number][] = [
      ['GVCN', nguoi("SELECT user_id AS id FROM teacher_assignments WHERE is_core = 1 AND status = 'active' ORDER BY id LIMIT 1")],
      ['Head', nguoi("SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'manager' AND ur.branch_id IS NOT NULL ORDER BY ur.id LIMIT 1")],
      ['Admin', nguoi("SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'system_admin' ORDER BY ur.id LIMIT 1")],
    ];
    /* Như request có phiên: lượt quét nền vừa chạy (< 60 s) nên không quét lại; bảng tham chiếu vẫn đọc mới. */
    const vua = { luc: new Date(Date.now() + 60_000).toISOString(), ngay: demoToday() };
    const QUET = { 'quet:yeu-cau': vua, 'quet:lenh': vua, 'quet:doi-qua-han': vua, 'quet:lop-trong': vua };
    /* Admin kiêm GV: chỉ thấy việc Chấm điểm (`xemViec`) — lô 2 không được gửi. Vai GV thêm tạm, gỡ ở cuối. */
    const kiem = conn.prepare("SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'office_admin' ORDER BY ur.id LIMIT 1").get() as any;
    const vaiThem = conn.prepare("INSERT INTO user_roles (user_id, role_id, branch_id, created_at) SELECT ?, r.id, (SELECT branch_id FROM user_roles WHERE user_id = ? LIMIT 1), '2026-01-05T03:00:00.000Z' FROM roles r WHERE r.key = 'teacher'").run(kiem.id, kiem.id).lastInsertRowid;
    VAI.push(['Admin kiêm GV', kiem.id]);
    await checkAsync('D19-2d · Công việc bốn vai: có / không gửi trước bằng nhau từng byte, không quá 30 lượt mạng, không câu nào gửi thừa', async () => {
      const [c, cu] = [mo(), mo(true)];
      const sai: string[] = [];
      const MOC = { ...docMoc(null), quet: QUET };
      for (const [ten, id] of VAI) for (const nguoiXem of [undefined, 'tat-ca'] as const) {
        const chay = (k: any, moc: unknown = MOC) => voiKetNoi(k, () => chayTrongRequest('GET', () => { if (moc) datMoc(moc); const w = myWork(loadPrincipal(id), { nguoi: nguoiXem }); return [JSON.stringify(w), cauTruocChuaDung()]; })) as [string, string[]];
        chay(cu, null);   // lượt quét nền chạy xong trước khi so
        const [a] = chay(cu);
        await gia.dem();
        const [b, thua] = chay(c);
        const { luot } = await gia.dem();
        if (a !== b) sai.push(`${ten} ${nguoiXem ?? 'toi'}: nội dung khác`);
        if (luot > 30 && !nguoiXem) sai.push(`${ten}: ${luot} lượt`);
        for (const x of thua) sai.push(`${ten} ${nguoiXem ?? 'toi'} gửi thừa: ${x.replace(/\s+/g, ' ').trim().slice(0, 110)}`);
      }
      assert(!sai.length, sai.join('\n      '));
    });
    conn.prepare('DELETE FROM user_roles WHERE id = ?').run(vaiThem);

    await checkAsync('D19-2e · một lượt mạng hỏng ở bất kì đâu lúc dựng Công việc: hoặc báo lỗi như cũ, hoặc ra đúng như đường cũ — không lặng lẽ sai', async () => {
      const [c, cu] = [mo(), mo(true)];
      const sai: string[] = [];
      const warn = console.warn; console.warn = () => {};
      try {
        for (const [ten, id] of VAI.slice(0, 2)) {
          const p = loadPrincipal(id);
          const chay = (k: any) => voiKetNoi(k, () => chayTrongRequest('GET', () => { datMoc({ ...docMoc(null), quet: { ...QUET } }); return JSON.stringify(myWork(p, { nguoi: 'tat-ca' })); })) as string;
          chay(cu);
          const dung = chay(cu);
          await gia.dem(); chay(c);
          const { luot } = await gia.dem();
          let ra = 0;
          for (let k = 0; k < luot; k++) {
            await gia.cheDo({ http: { ma: 500, n: 1, sau: k } });
            let w: string | null = null;
            const e = loiCua(() => { w = chay(c); });
            if (e && !/status=500/.test(e.message)) sai.push(`${ten} lượt ${k + 1}: ${e.message.slice(0, 120)}`);
            if (w !== null) { ra++; if (w !== dung) sai.push(`${ten} lượt ${k + 1}/${luot}: nội dung khác`); }
          }
          if (!ra) sai.push(`${ten}: không lượt nào hỏng mà vẫn ra — ca vô nghĩa`);
          await gia.cheDo({});
        }
      } finally { console.warn = warn; }
      assert(!sai.length, sai.join('\n      '));
    });

    await checkAsync('D19-2f · hàm nuốt tín hiệu ở câu 1 rồi dừng ở câu 2 → bị bắt; ba chỗ `catch` có thật ném lại tín hiệu', async () => {
      const { nho } = await import('../platform/nguCanhRequest.ts');
      const c = mo();
      const nuot = () => { nho('zz-dot19', () => { try { return doc2(1).length; } catch { return -1; } }); return doc2(2); };
      const thu = (bat: boolean, fn: () => unknown) => {
        const cu = process.env.PISA_DONG_BANG_NHO;
        if (bat) process.env.PISA_DONG_BANG_NHO = '1'; else delete process.env.PISA_DONG_BANG_NHO;
        try { return voiKetNoi(c, () => chayTrongRequest('GET', fn)); } finally { if (cu === undefined) delete process.env.PISA_DONG_BANG_NHO; else process.env.PISA_DONG_BANG_NHO = cu; }
      };
      const e = loiCua(() => thu(true, () => dbMod.docTruoc([nuot, () => doc2(1)])));
      const kq = [/nuốt tín hiệu/.test(e?.message ?? '') ? '' : `phép kiểm không bắt: ${e?.message}`];
      kq.push(thu(false, () => { dbMod.docTruoc([nuot, () => doc2(1)]); return nho('zz-dot19', () => doc2(1).length); }) === 1 ? '' : 'giá trị sai nằm lại trong bộ nhớ');
      const ghiKq = (ten: string, fn: () => unknown) => { let r: unknown; const l = loiCua(() => { r = fn(); }); if (l || r === false) kq.push(`${ten}: ${l?.message ?? 'nhớ nhầm giá trị'}`); };

      const { trangThaiMoSua, KHOA_MO_SUA_LICH_TEST } = await import('../platform/moSuaLichTest.ts');
      const { quetDoiDenHan } = await import('../classes/phanCongGv.ts');
      const { duocGiao, giaoKhung } = await import('../worklist/khungViec.ts') as any;
      const { docViecKhung } = await import('../worklist/khungDoc.ts') as any;
      const cuMo = conn.prepare('SELECT value FROM demo_config WHERE key = ?').get(KHOA_MO_SUA_LICH_TEST) as any;
      conn.prepare('INSERT INTO demo_config (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(KHOA_MO_SUA_LICH_TEST, '{"bat":true}');
      try {
        ghiKq('mở sửa lịch Test', () => (thu(true, () => { dbMod.docTruoc([trangThaiMoSua, () => doc2(1)]); return trangThaiMoSua(); }) as any).bat);
      } finally {
        if (cuMo) conn.prepare('UPDATE demo_config SET value = ? WHERE key = ?').run(cuMo.value, KHOA_MO_SUA_LICH_TEST); else conn.prepare('DELETE FROM demo_config WHERE key = ?').run(KHOA_MO_SUA_LICH_TEST);
      }
      ghiKq('quét đổi phân công', () => thu(true, () => dbMod.docTruoc([() => quetDoiDenHan(), () => doc2(1)])));
      /* HV thiếu hồ sơ, việc giao cho GV: bảng giao đã nạp, "còn mở" là câu đọc kế. */
      const hv = (conn.prepare("SELECT id FROM students WHERE status = 'active' AND archived_at IS NULL AND id NOT IN (SELECT id FROM viec_bo_sung_ho_so) ORDER BY id").all() as any[])
        .find((x) => { try { return docViecKhung('bo_sung_ho_so', x.id).mo; } catch { return false; } });
      assert(hv, 'dữ liệu mẫu thiếu HV thiếu hồ sơ');
      const cn = (conn.prepare('SELECT branch_id AS b FROM students WHERE id = ?').get(hv.id) as any).b;
      const gv = (conn.prepare("SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id WHERE r.key = 'teacher' AND ur.status = 'active' AND u.status = 'active' AND ur.branch_id = ? ORDER BY ur.id LIMIT 1").get(cn) as any).id;
      const pGv = loadPrincipal(gv);
      conn.prepare("INSERT INTO viec_bo_sung_ho_so (id, phu_trach_id, giao_boi, tao_luc) VALUES (?, ?, ?, '2026-01-05T03:00:00.000Z')").run(hv.id, gv, gv);
      try {
        ghiKq('việc khung còn mở', () => thu(true, () => { giaoKhung(); dbMod.docTruoc([() => duocGiao(pGv, 'bo_sung_ho_so', hv.id), () => doc2(1)]); return duocGiao(pGv, 'bo_sung_ho_so', hv.id); }));
      } finally { conn.prepare('DELETE FROM viec_bo_sung_ho_so WHERE id = ?').run(hv.id); }
      assert(!kq.some(Boolean), kq.filter(Boolean).join('\n      '));
    });

    await checkAsync('D19-2g · lô gửi trước hỏng → một dòng cảnh báo có lý do và số câu, không có tham số', async () => {
      const c = mo();
      const ghi: string[] = []; const warn = console.warn; console.warn = (...a: unknown[]) => { ghi.push(a.join(' ')); };
      const SQL = 'SELECT id FROM zz_dot19 WHERE ten = ?';
      const doc = (x: string) => dbMod.db().prepare(SQL).all(x);
      try {
        await gia.cheDo({ http: { ma: 500, n: 1 } });
        voiKetNoi(c, () => chayTrongRequest('GET', () => dbMod.docTruoc([() => doc('BI-MAT-1'), () => doc('BI-MAT-2')])));
      } finally { console.warn = warn; await gia.cheDo({}); }
      assert(ghi.length === 1 && /2 câu/.test(ghi[0]) && /status=500/.test(ghi[0]) && !/BI-MAT/.test(ghi[0]) && !ghi[0].includes(TOKEN), ta(ghi));
    });
    /* ---- Rà PTA lượt hai · luồng ghi bị Turso bỏ sau ~10 giây rảnh: câu đọc không còn chạm luồng này nên lệnh ghi đầu tiên gặp ---- */
    const demBang = (ten: string) => (conn.prepare('SELECT COUNT(*) AS n FROM zz_dot19 WHERE ten = ?').get(ten) as any).n as number;
    const CHEN = 'INSERT INTO zz_dot19 (ten) VALUES (?)';
    /** Câu `RETURNING` (như câu nhận lượt quét của Công việc) để lại một luồng đang giữ; Turso bỏ nó. */
    const matLuong = async (c: Database.Database) => { c.prepare('UPDATE zz_dot19 SET ten = ten WHERE id = ? RETURNING id').all(1); await gia.cheDo({ boLuong: true }); await gia.dem(); };

    await checkAsync('D19-5a · API thật: mở Công việc → rảnh, Turso bỏ luồng → lưu trong giao dịch và ghi lẻ đều thành công, đúng một lần', async () => {
      const { createApp } = await import('../app.ts');
      const accounts: any = await import('../platform/accounts.ts');
      const may = createApp().listen(0);
      const goi = async (method: string, url: string, body?: unknown, cookie = '') => {
        const r = await fetch(`http://127.0.0.1:${(may.address() as any).port}/api${url}`, { method, headers: { 'content-type': 'application/json', cookie }, body: body === undefined ? undefined : JSON.stringify(body) });
        return { ma: r.status, chu: (await r.text()).slice(0, 200), cookie: (r.headers.get('set-cookie') ?? '').split(';')[0] };
      };
      const [log, loi] = [console.warn, console.error]; console.warn = () => {}; console.error = () => {};
      const sai: string[] = [];
      try {
        const tk = { email: `d19.luong${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d19' };
        accounts.createAccount(loadPrincipal(VAI[2][1]), { ...tk, fullName: 'Thử D19', roles: [{ role: 'teacher', branches: ['MB'] }] });
        const c = mo();
        dbMod.datKetNoiChoPhepKiem(c);
        const vao = await goi('POST', '/auth/login', tk);
        if (vao.ma !== 200) throw new Error(`đăng nhập: ${vao.ma} ${vao.chu}`);
        const phien = () => (conn.prepare('SELECT COUNT(*) AS n FROM demo_sessions s JOIN users u ON u.id = s.user_id WHERE u.email = ?').get(tk.email) as any).n as number;
        const hoTen = () => (conn.prepare('SELECT full_name AS t FROM users WHERE email = ?').get(tk.email) as any).t as string;
        const mat = async () => {
          conn.prepare('UPDATE moc_he_thong SET luc = NULL').run();   // quá 60 giây: lần mở này nhận lượt quét
          const r = await goi('GET', '/my-work', undefined, vao.cookie);
          if (r.ma !== 200) sai.push(`mở Công việc ${r.ma} ${r.chu}`);
          await gia.cheDo({ boLuong: true }); await gia.dem();
        };
        const dem = async (chu: string) => (await gia.dem()).cau.filter((x) => x.replace(/\s+/g, ' ').includes(chu)).length;
        await goi('PATCH', '/me/profile', { fullName: 'Lần một' }, vao.cookie);
        await mat();
        const luu = await goi('PATCH', '/me/profile', { fullName: 'Lần hai' }, vao.cookie);
        if (luu.ma !== 200 || hoTen() !== 'Lần hai') sai.push(`lưu trong giao dịch ${luu.ma} ${luu.chu} — tên "${hoTen()}"`);
        const n = await dem('UPDATE users SET full_name');
        if (n !== 1) sai.push(`ghi tên ${n} lần`);
        dbMod.datKetNoiChoPhepKiem(c); await mat();
        const truoc = phien();
        const lan2 = await goi('POST', '/auth/login', tk);
        if (lan2.ma !== 200 || phien() !== truoc + 1) sai.push(`ghi lẻ (đăng nhập) ${lan2.ma} ${lan2.chu} — phiên ${truoc} → ${phien()}`);
        /* Mất luồng GIỮA giao dịch: báo lỗi, không ghi gì; lần lưu sau chạy bình thường. */
        dbMod.datKetNoiChoPhepKiem(c);
        await gia.cheDo({ boLuongKhiThay: 'UPDATE users SET full_name' });
        const giua = await goi('PATCH', '/me/profile', { fullName: 'Giữa chừng' }, vao.cookie);
        if (giua.ma !== 500 || hoTen() !== 'Lần hai') sai.push(`giữa giao dịch: ${giua.ma} ${giua.chu} — tên "${hoTen()}"`);
        dbMod.datKetNoiChoPhepKiem(mo());   // `app.ts` đã bỏ kết nối chết; `db()` của phép kiểm sẽ mở nhầm tệp chính
        const sau = await goi('PATCH', '/me/profile', { fullName: 'Lần ba' }, vao.cookie);
        if (sau.ma !== 200 || hoTen() !== 'Lần ba') sai.push(`sau khi hỏng: ${sau.ma} ${sau.chu} — tên "${hoTen()}"`);
      } finally { console.warn = log; console.error = loi; dbMod.datKetNoiChoPhepKiem(conn); await gia.cheDo({}); may.close(); }
      assert(!sai.length, sai.join('\n      '));
    });

    await checkAsync('D19-5b · mất luồng: tx(), ghi lẻ, RETURNING, câu mới — chạy được trên CÙNG kết nối, mỗi câu một lần; biến `conn` lấy trước tx vẫn ghi trong giao dịch', async () => {
      const c = mo();
      const sai: string[] = [];
      const thu = async (ten: string, fn: () => unknown) => {
        c.prepare(CHEN).run('mồi');   // câu đã chuẩn bị sẵn
        await matLuong(c);
        const e = loiCua(() => voiKetNoi(c, fn));
        const n = demBang(ten);
        if (e || n !== 1) sai.push(`${ten}: ${n} dòng, ${e?.message?.slice(0, 90) ?? 'không lỗi'}`);
      };
      await thu('tx', () => dbMod.tx(() => dbMod.db().prepare(CHEN).run('tx')));
      await thu('lẻ', () => dbMod.db().prepare(CHEN).run('lẻ'));
      await thu('returning', () => { const r = dbMod.db().prepare(`${CHEN} RETURNING id`).all('returning'); if (r.length !== 1) throw new Error(`trả ${r.length} dòng`); });
      await thu('câu mới', () => dbMod.db().prepare('INSERT INTO zz_dot19 (ten, so) VALUES (?, 1)').run('câu mới'));
      await matLuong(c);
      const e = loiCua(() => voiKetNoi(c, () => { const k = dbMod.db(); dbMod.tx(() => { k.prepare(CHEN).run('cuộn'); throw new Error('cố ý'); }); }));
      if (e?.message !== 'cố ý' || demBang('cuộn') !== 0) sai.push(`cuộn lại: ${e?.message}, còn ${demBang('cuộn')} dòng`);
      assert(!sai.length, sai.join('\n      '));
    });

    await checkAsync('D19-5c · không ghi hai lần: đứt mạng ở câu ghi lẻ, mất luồng giữa giao dịch → báo lỗi, không chạy lại câu nào', async () => {
      const c = mo();
      voiKetNoi(c, () => c.prepare(CHEN).run('mồi'));
      await gia.dem(); await gia.cheDo({ ngatKhiNhan: 1 });
      const e1 = loiCua(() => voiKetNoi(c, () => c.prepare(CHEN).run('đứt')));
      const d1 = await gia.dem();
      assert(dbMod.laLoiMatKetNoiTurso(e1) && d1.luot === 1 && demBang('đứt') === 0, `đứt mạng: ${e1?.message}, ${d1.luot} lượt, ${demBang('đứt')} dòng`);
      const c2 = mo(); const loi = console.error; console.error = () => {};
      await gia.cheDo({ boLuongKhiThay: 'giữa-2' });
      const e2 = loiCua(() => voiKetNoi(c2, () => dbMod.tx(() => { const k = dbMod.db(); k.prepare(CHEN).run('giữa-1'); k.prepare(CHEN).run('giữa-2'); k.prepare(CHEN).run('giữa-3'); })));
      console.error = loi;
      assert(dbMod.laLoiMatKetNoiTurso(e2) && dbMod.loiTrongGiaoDich(e2), `giữa giao dịch: ${e2?.message}`);
      assert(demBang('giữa-1') + demBang('giữa-2') + demBang('giữa-3') === 0, 'giữa giao dịch: có dòng đã ghi');
      /* Giao dịch không do `tx` mở, và câu ghi của Hoàn tác ngay trước COMMIT (`henCommit` đã trống): không câu nào được ghi lẻ sau khi giao dịch mất. */
      const sai: string[] = [];
      const { layHoanTac } = await import('../platform/nguCanhRequest.ts');
      const { hoanTacTuXong } = await import('../worklist/tuXong.ts');
      for (const cheDo of ['boLuongKhiThay', 'cuonSau', 'giuLuong'] as const) {
        const [a, b] = [`${cheDo}-a`, `${cheDo}-b`];
        const kiem = async (ten: string, lam: (k: Database.Database) => unknown) => {
          const k = mo(); console.error = () => {};
          await gia.cheDo(cheDo === 'boLuongKhiThay' ? { [cheDo]: b } : { cuonSau: a, giuLuong: cheDo === 'giuLuong' });
          const e = loiCua(() => voiKetNoi(k, () => lam(k)));
          console.error = loi; await gia.cheDo({});
          if (!e || demBang(a) + demBang(b) !== 0) sai.push(`${ten} · ${cheDo}: ${e ? 'có lỗi' : 'KHÔNG báo lỗi'}, ${demBang(a)} + ${demBang(b)} dòng`);
          /* Giao dịch đã kết thúc bằng lỗi: chính kết nối đó phải ghi tiếp được, đúng một lần. */
          const s = `${cheDo}-sau`;
          const e2 = loiCua(() => k.prepare(CHEN).run(s));
          if (e2 || demBang(s) !== 1) sai.push(`${ten} · ${cheDo}: ghi sau đó ${e2 ? 'lỗi ' + String(e2) : demBang(s) + ' dòng'}`);
          conn.prepare('DELETE FROM zz_dot19 WHERE ten IN (?, ?, ?)').run(a, b, s);
        };
        await kiem('transaction()', (k) => k.transaction(() => { k.prepare(CHEN).run(a); k.prepare(CHEN).run(b); })());
        await kiem('tx() lồng', () => dbMod.tx(() => { dbMod.db().prepare(CHEN).run(a); dbMod.tx(() => dbMod.db().prepare(CHEN).run(b)); }));
        dbMod.datXetHoanTac(() => { dbMod.db().prepare(CHEN).run(b); });
        try {
          await kiem('Hoàn tác', () => chayTrongRequest('POST', () => { assert(layHoanTac().length === 1, 'thiếu header Hoàn tác'); return dbMod.tx(() => dbMod.db().prepare(CHEN).run(a)); }, undefined, [1]));
        } finally { dbMod.datXetHoanTac(() => hoanTacTuXong()); }
      }
      assert(!sai.length, sai.join('\n      '));
    });

    await checkAsync('D19-5d · lượt quét nền gặp luồng đã mất: vẫn nhận được lượt và ghi được, không nuốt lỗi rồi bỏ', async () => {
      const { quetTheoMoc } = await import('../platform/mocHeThong.ts');
      const c = mo(); const ghi: string[] = [];
      const loi = console.error; console.error = (...a: unknown[]) => { ghi.push(a.map(String).join(' ').slice(0, 160)); };
      conn.prepare("UPDATE moc_he_thong SET luc = NULL WHERE khoa = 'quet:lenh'").run();
      await matLuong(c);
      try {
        voiKetNoi(c, () => chayTrongRequest('GET', () => {
          datMoc({ ...docMoc(null), quet: { 'quet:lenh': { luc: null, ngay: null } } });
          quetTheoMoc('quet:lenh', demoToday(), () => { try { dbMod.tx(() => dbMod.db().prepare(CHEN).run('quét')); } catch (e) { console.error('quét', e); } });
        }));
      } finally { console.error = loi; }
      assert(demBang('quét') === 1 && !ghi.length, `${demBang('quét')} dòng · ${ghi.join(' | ')}`);
    });
    conn.exec('DELETE FROM zz_dot19 WHERE id > 2');
    /* ---- Việc 3 · gói dòng ---- */
    check('D19-3a · gói dòng = đọc thường: thứ tự, null, chữ có dấu / nháy / xuống dòng, số lẻ, rỗng; cả qua mạng', () => {
      const COT = ['id', 'ten', 'so', 'viec', 'khoa'] as const;
      const Q = 'SELECT id, ten, so, "ACTION" AS viec, "KEY" AS khoa FROM zz_dot19 WHERE id > ? ORDER BY id DESC';
      for (const c of [conn, mo()]) voiKetNoi(c, () => {
        for (const tu of [0, 1, 99]) assert(ta(dbMod.docGoi(Q, COT, tu)) === ta(conn.prepare(Q).all(tu)), `từ ${tu}: ${ta(dbMod.docGoi(Q, COT, tu))} ≠ ${ta(conn.prepare(Q).all(tu))}`);
        const W = 'WITH ids(id) AS (SELECT value FROM json_each(?)) SELECT z.id, z.ten FROM zz_dot19 z WHERE z.id IN ids UNION ALL SELECT NULL, 7';
        assert(ta(dbMod.docGoi(W, ['id', 'ten'], '[1,2]')) === ta(conn.prepare(W).all('[1,2]')), 'WITH … UNION ALL');
        for (const [tu, n] of [[0, 2], [99, 0]]) assert(chayTrongRequest('GET', () => { const d0 = soDongSql(); dbMod.docGoi(Q, COT, tu); return soDongSql() - d0; }) === n, `đếm dòng từ ${tu}`);
      });
    });

    const { loadSkillRows } = await import('../fasttrack/skillSchedule.ts');
    const { attemptsNewestFirst } = await import('../worklist/danhGia.ts');
    const { nghiaVuBcPh } = await import('../classes/xuatBaoCaoPh.ts');
    check('D19-3b · lịch kỹ năng, lượt theo HV, HV của đợt báo cáo: câu đã gói, đúng danh sách cột, dòng = câu cũ', () => {
      const id = (b: string) => (conn.prepare(`SELECT id FROM ${b} ORDER BY id`).all() as any[]).map((r) => r.id as number);
      const NOI: [string, () => unknown, RegExp][] = [
        ['loadSkillRows', () => loadSkillRows(id('assessment_attempts')), /FROM attempt_skills ask/],
        ['attemptsNewestFirst', () => attemptsNewestFirst(id('students')), /AS _co_diem/],
        ['emTheoLo', () => nghiaVuBcPh(id('branches'), (t as any).TODAY, ''), /FROM enrollments e JOIN students s[^]*ORDER BY s\.id/],
      ];
      for (const [ten, chay, nhan] of NOI) {
        const bat: { sql: string; args: unknown[] }[] = [];
        const goc = conn.prepare;
        (conn as any).prepare = (sql: string) => { const st = goc.call(conn, sql); return !nhan.test(sql) ? st : { get: (...args: unknown[]) => { bat.push({ sql, args }); return st.get(...args); }, all: (...args: unknown[]) => { bat.push({ sql, args }); return st.all(...args); } }; };
        try { chay(); } finally { delete (conn as any).prepare; }
        assert(bat.length > 0, `${ten}: không thấy câu`);
        for (const { sql, args } of bat) {
          /* Đợt 48 lượt 2: câu lịch gói thẳng hai ô (`o` lịch, `mon` môn đăng ký) trong MỘT dòng — vẫn một dòng qua mạng, dữ liệu = đọc thẳng bảng. */
          const lich = /SELECT \(SELECT json_group_array\(json_array\((.*?)\)\) (FROM attempt_skills ask WHERE [^)]*)\) AS o, \(SELECT json_group_array\(/.exec(sql);
          if (lich) {
            const ra = conn.prepare(sql).all(...args) as any[], thang = (conn.prepare(`SELECT ${lich[1]} ${lich[2].replace('IN ids', 'IN (SELECT value FROM json_each(?))')}`).all(...args) as any[]).map((r) => Object.values(r));
            assert(ra.length === 1 && thang.length > 5 && ta(JSON.parse(ra[0].o)) === ta(thang), `${ten}: ${ra.length} dòng gói, ${thang.length} dòng lịch, dữ liệu khác câu thẳng`);
            continue;
          }
          const m = /^SELECT json_group_array\(json_array\((.*?)\)\) AS goi FROM \(([^]*)\)$/.exec(sql);
          assert(m, `${ten}: câu chưa gói`);
          const cot = m![1].split(',').map((x) => x.replace(/"/g, ''));
          const cu = conn.prepare(m![2]).all(...args) as any[];
          assert(cu.length > 5, `${ten}: ${cu.length} dòng`);
          assert(ta(Object.keys(cu[0])) === ta(cot), `${ten}: cột ${cot} ≠ ${Object.keys(cu[0])}`);
          assert(ta(dbMod.docGoi(m![2], cot, ...args)) === ta(cu), `${ten}: dòng khác`);
        }
      }
    });
    /* ---- Việc 4 · sai số tham số ---- */
    const { demThamSo } = await import('../platform/thamSo.ts');
    check('D19-4a · đếm tham số của câu: ?, ?n, trong nháy / ngoặc / chú thích, IN nhiều ô, câu con', () => {
      const CA: [string, number][] = [
        ['SELECT 1', 0], ['SELECT ?, ?', 2], ['SELECT ?2, ?1, ?1', 2], ['SELECT ?3, ?', 4], ["SELECT '?', ?, 'a''?'", 1], ['SELECT "?", [?], `?`, ?', 1],
        ['SELECT ? -- ?\n, ?', 2], ['SELECT ? /* ? \n ? */', 1], ['SELECT * FROM t WHERE a IN (?,?,?) AND EXISTS (SELECT 1 FROM u WHERE b = ?)', 4],
      ];
      for (const [sql, n] of CA) assert(demThamSo(sql) === n, `${sql}: ${demThamSo(sql)} ≠ ${n}`);
    });

    check('D19-4b · thừa / thiếu tham số → ném lỗi kèm câu, cả tệp cục bộ lẫn đường mạng, mọi cách gọi; đủ thì chạy; không in giá trị', () => {
      assert(process.env.PISA_KIEM_THAM_SO === '1', 'bộ phép kiểm phải bật PISA_KIEM_THAM_SO');
      const Q = 'SELECT id FROM zz_dot19 WHERE id = ? AND ten IS NOT ?';
      for (const [ten, c] of [['cục bộ', conn], ['mạng', mo()]] as const) voiKetNoi(c, () => {
        for (const goi of ['all', 'get'] as const) {
          for (const args of [[1], [1, 'mat-khau', 3], []]) {
            const e = loiCua(() => (dbMod.db().prepare(Q) as any)[goi](...args));
            assert(/zz_dot19/.test(e?.message ?? '') && e.message.includes(`cần 2, truyền ${args.length}`) && !/mat-khau/.test(e.message), `${ten} ${goi} ${args.length}: ${e?.message}`);
          }
          assert(!loiCua(() => (dbMod.db().prepare(Q) as any)[goi](1, null)), `${ten} ${goi}: đủ mà báo lỗi`);
          assert(!loiCua(() => (dbMod.db().prepare(Q) as any)[goi]([1, null])), `${ten} ${goi}: mảng đủ mà báo lỗi`);
        }
        assert(loiCua(() => dbMod.db().prepare('UPDATE zz_dot19 SET ten = ? WHERE id = ?').run('x', 2, 3)), `${ten} run thừa phải báo`);
        assert(!loiCua(() => dbMod.db().prepare('UPDATE zz_dot19 SET ten = ? WHERE id = ?').run(null, 2)), `${ten} run đủ`);
        assert(!loiCua(() => dbMod.db().prepare('SELECT ? AS a').get(null)), `${ten}: một null`);
      });
    });

    const { doiChuCua } = await import('../cases/owner.ts');
    check('D19-4c · Case của HV không còn lớp đang học: chi nhánh = chi nhánh của HV (trước thiếu một tham số nên ra trống)', () => {
      const qt = loadPrincipal((conn.prepare(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'system_admin' LIMIT 1`).get() as any).id);
      const ds = conn.prepare(`SELECT sc.id, s.id AS sid, s.branch_id AS cn FROM sos_cases sc JOIN students s ON s.id = sc.student_id WHERE sc.status != 'done' AND s.branch_id IS NOT NULL`).all() as any[];
      const x = ds.find((r) => doiChuCua(qt as any, r.id).duoc);
      assert(x, 'không có Case đổi được người phụ trách');
      conn.exec('BEGIN');
      try {
        conn.prepare(`UPDATE enrollments SET status = 'withdrawn' WHERE student_id = ? AND status = 'active'`).run(x.sid);
        const r = doiChuCua(qt as any, x.id);
        assert(r.duoc && r.branchId === x.cn, `chi nhánh ${r.branchId} ≠ ${x.cn}`);
      } finally { conn.exec('ROLLBACK'); }
    });
    const { nhomTheoDoiViec } = await import('../worklist/theoDoiViec.ts');
    const { xoaNho } = await import('../platform/nguCanhRequest.ts');
    check('D19-4d · Đang theo dõi, dòng nhắc MT đã xong đủ bốn loại: đúng số tham số, trả đúng lộ trình', () => {
      const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
      const uid = mot(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'teacher' ORDER BY ur.user_id LIMIT 1`).id;
      /* Lượt đã chấm, tuần đó HV không có lượt khác → không loại nào còn nhắc: dòng "đã xong", lộ trình đọc lại từ khoá. */
      const a = mot(`SELECT a.id, a.cycle_id cy, a.student_id sid, pr.week_start w, k.skill kn FROM assessment_attempts a JOIN attempt_skills k ON k.attempt_id = a.id
          JOIN report_periods pr ON pr.id = k.planned_period_id
         WHERE a.cycle_id > 1 AND a.status NOT IN ('planned', 'cancelled') AND NOT EXISTS (SELECT 1 FROM assessment_attempts b JOIN attempt_skills kb ON kb.attempt_id = b.id
           WHERE b.student_id = a.student_id AND b.id != a.id AND kb.planned_period_id = k.planned_period_id) ORDER BY a.id DESC LIMIT 1`);
      const iv = mot(`SELECT iv.id, a.cycle_id cy FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id JOIN assessment_attempts a ON a.id = sc.attempt_id
         WHERE a.cycle_id > 1 ORDER BY iv.id DESC LIMIT 1`);
      assert(a && iv, 'dữ liệu mẫu thiếu lượt đã chấm hoặc PA');
      const mong: Record<string, [string, number]> = {
        mt_thi: [`mt-thi:${a.cy}`, a.cy], xep_lai_vang: [`xep-lai-vang:${a.id}:${a.kn}`, a.cy], du_kien_thi: [`moc:${iv.id}`, iv.cy], mt_trung: [`mt-trung:${a.sid}:${a.w}`, a.cy],
      };
      const sai: string[] = [];
      for (const [loai, [khoa, cy]] of Object.entries(mong)) {
        conn.exec('BEGIN');
        try {
          const id = conn.prepare(`INSERT INTO viec_khoa (loai, khoa, nhan, tao_luc) VALUES (?, ?, ?, '2026-01-05T03:00:00.000Z')`).run(`k:${loai}`, khoa, loai).lastInsertRowid;
          conn.prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, luc) VALUES (?, ?, ?, '2026-01-05T03:00:00.000Z')`).run(`k:${loai}`, id, uid);
          xoaNho();
          const d = nhomTheoDoiViec(loadPrincipal(uid) as any).flatMap((g) => g.vuaXong).find((x) => x.khoa === khoa);
          if ((d?.viec as any)?.cycleId !== cy) sai.push(`${loai}: lộ trình ${d ? (d.viec as any)?.cycleId : '(không có dòng)'} ≠ ${cy}`);
        } catch (e) { sai.push(`${loai}: ${(e as Error).message.slice(0, 60)}`); } finally { conn.exec('ROLLBACK'); xoaNho(); }
      }
      assert(!sai.length, sai.join(' · '));
    });
  } finally {
    dbMod.datKetNoiChoPhepKiem(conn);
    conn.exec('DROP TABLE IF EXISTS zz_dot19');
    gia.dong();
  }
}
