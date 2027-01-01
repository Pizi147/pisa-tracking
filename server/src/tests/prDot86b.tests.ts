/**
 * PHÉP KIỂM ĐỢT 86 · VIỆC 3 — các GET nhỏ mở cùng lúc đi chung một `GET /gop`. Máy chủ: từng phần giống từng chữ câu trả lời của GET lẻ (cả 403 / 404), đủ vai.
 * Web: nhiều đường cùng lượt vẽ = một lời gọi, một đường = gọi lẻ, lỗi phần nào báo đúng phần đó, cả lời gọi lỗi thì tự gọi lẻ.
 */
import { GOP_TOI_DA, duongGop, gopDuoc } from '../../../shared/domain/gopGet.ts';
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot86bTests(t: YThucTestKit) {
  const { checkAsync, assert, conn } = t as any;
  const { createApp } = await import('../app.ts');
  const { createSession, SESSION_COOKIE } = await import('../auth.ts');
  console.log('\nĐỢT 86 · Việc 3 · Gộp lời gọi nhỏ');
  const s = (x: unknown) => JSON.stringify(x);
  const may = createApp().listen(0);
  const goi = async (token: string, url: string) => {
    const r = await fetch(`http://127.0.0.1:${(may.address() as any).port}/api${url}`, { headers: { cookie: `${SESSION_COOKIE}=${token}` } });
    return { ma: r.status, json: await r.json() as any };
  };
  const nguoi = conn.prepare(`SELECT r.key AS vai, MIN(ur.user_id) AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id
    WHERE ur.status = 'active' AND u.status = 'active' GROUP BY r.key`).all() as { vai: string; id: number }[];
  const mot = (bang: string) => conn.prepare(`SELECT id FROM ${bang} ORDER BY id LIMIT 3`).all().map((x: any) => x.id) as number[];

  try {
    await checkAsync('GOP-1 · mỗi phần của /gop = đúng GET lẻ, mọi vai: nội dung, mã lỗi, câu lỗi', async () => {
      const ca = mot('sos_cases');
      const bo = [...mot('students').map((h) => [`/giao-viec/xu_ly/${h}`, `/binh-luan/xu_ly/${h}`]), ...mot('tasks').map((v) => [`/mgmt-tasks/${v}`, `/binh-luan/van_hanh/${v}`]),
        ...ca.map((c) => [`/binh-luan/case/${c}`, `/theo-doi-viec/case?khoa=${c}`, `/attachments?ownerType=sos_case&ownerId=${c}`]), ['/mgmt-tasks/99999999', '/binh-luan/case/99999999']];
      const sai: string[] = [], ma = new Set<number>();
      for (const { vai, id } of nguoi) {
        const token = createSession(id);
        for (const ds of bo) {
          const g = await goi(token, duongGop(ds));
          assert(g.ma === 200 && g.json.length === ds.length, `${vai} ${ds}: ${g.ma} ${s(g.json)}`);
          for (const [i, d] of ds.entries()) {
            const le = await goi(token, d), p = g.json[i];
            ma.add(le.ma);
            if (p.status !== le.ma || (le.ma === 200 ? s(p.data) !== s(le.json) : s({ ...p, status: undefined }) !== s(le.json))) sai.push(`${vai} ${d}: ${s(p).slice(0, 150)} ≠ ${le.ma} ${s(le.json).slice(0, 150)}`);
          }
        }
      }
      assert(ma.has(200) && ma.has(404), `phải thử cả phần được lẫn phần không: ${[...ma]}`);
      assert(!sai.length, sai.slice(0, 6).join('\n      '));
    });

    await checkAsync('GOP-2 · chưa đăng nhập 401; đường ngoài danh sách, quá nhiều, rỗng: 400', async () => {
      const token = createSession(nguoi[0].id), nho = '/binh-luan/case/1';
      assert((await goi('khong-co', duongGop([nho, nho]))).ma === 401, 'chưa đăng nhập phải 401');
      for (const u of ['/gop', duongGop([nho, '/my-work']), duongGop(['/gop?d=/binh-luan/case/1']), duongGop(['/binh-luan/case/1/../../my-work']), duongGop(Array(GOP_TOI_DA + 1).fill(nho))]) assert((await goi(token, u)).ma === 400, `${u} phải 400`);
      assert(!gopDuoc('/students/1') && !gopDuoc('/students/1/y-thuc') && !gopDuoc('/my-work'), 'GET nặng không được vào lời gọi gộp');
    });

    await checkAsync('GOP-3 · phiên mở app kèm ảnh người = đúng GET lẻ', async () => {
      for (const { vai, id } of nguoi) {
        const token = createSession(id), { kem } = (await goi(token, '/demo/session?kem=1')).json;
        assert(s(kem['/anh-nguoi']) === s((await goi(token, '/anh-nguoi')).json), `${vai}: ảnh người`);
      }
    });
  } finally { may.close(); }

  await checkAsync('GOP-7 · sao lưu: bảng nhiều đoạn, đứt kết nối giữa bảng thì đọc lại đúng đoạn đó; đủ dòng, đúng nội dung, không trùng', async () => {
    const { docBang } = await import('../ops/saoLuu.ts');
    const { default: Database } = await import('libsql');
    const d = new Database(':memory:');
    d.exec('CREATE TABLE b (id INTEGER PRIMARY KEY, chu TEXT, so)');
    d.exec("WITH RECURSIVE n(i) AS (SELECT -3 UNION ALL SELECT i + 1 FROM n WHERE i < 5200) INSERT INTO b SELECT i * 2, 'x' || i, 9007199254740993 FROM n");
    let cau = 0, lan = 0;
    const nguon = { prepare: (q: string) => { if (++cau % 3 === 0) throw new Error('connection closed'); return d.prepare(q); } };
    const r = docBang(nguon, 'b', (f) => { for (;;) try { return f(); } catch { lan++; } });
    const goc = d.prepare('SELECT * FROM b ORDER BY id').safeIntegers(true).all() as any[];
    const chu = (x: any[]) => x.map((y) => r.cot.map((c) => String(y[c])).join('|')).join();
    assert(lan > 0 && r.dong.length === 5204 && chu(r.dong) === chu(goc), `${lan} lần đứt · ${r.dong.length} dòng`);
    d.close();
  });

  /* ---- web ---- */
  const api = await import('../../../web/src/lib/api.ts');
  const ua = await import('../../../web/src/lib/useApi.ts');
  const goc = globalThis.fetch;
  const B = '/binh-luan/sos/5', T = '/attachments?ownerType=gv_sos&ownerId=5', G = '/theo-doi-viec/cham?khoa=5:listening';
  let url: string[] = [], dap: (u: string) => [number, unknown] = () => [200, {}];
  globalThis.fetch = (async (u: string) => { url.push(u.slice(4)); const [ma, b] = dap(u.slice(4)); return { ok: ma < 400, status: ma, text: async () => s(b) } as Response; }) as unknown as typeof fetch;
  const moi = () => { api.invalidateAll(); url = []; };
  try {
    await checkAsync('GOP-4 · web: ba đường cùng lượt = một lời gọi, đúng phần về đúng khối; một đường = gọi lẻ; GET nặng không gộp', async () => {
      moi();
      dap = (u) => [200, u.startsWith('/gop') ? [{ status: 200, data: 'b' }, { status: 200, data: 't' }, { status: 200, data: 'g' }] : u];
      const ra = await Promise.all([B, T, G, '/students/5'].map((p) => ua.getChung<string>(p)));
      assert(s(ra) === s(['b', 't', 'g', '/students/5']) && s([...url].sort()) === s([duongGop([B, T, G]), '/students/5'].sort()), `${s(ra)} · ${s(url)}`);
      moi();
      assert(await ua.getChung<string>(B) === B && s(url) === s([B]), `một đường: ${s(url)}`);
    });
    await checkAsync('GOP-5 · web: phần 403 báo lỗi đúng khối đó, phần kia vẫn có; cả lời gọi lỗi thì từng đường tự gọi lẻ', async () => {
      moi();
      dap = () => [200, [{ status: 403, error: 'Không được xem.' }, { status: 200, data: 't' }]];
      const [b, tep] = await Promise.allSettled([ua.getChung(B), ua.getChung(T)]);
      assert(b.status === 'rejected' && (b.reason as any).status === 403 && b.reason.message === 'Không được xem.' && tep.status === 'fulfilled' && tep.value === 't' && url.length === 1, s([b, tep, url]));
      moi();
      dap = (u) => (u.startsWith('/gop') ? [500, {}] : [200, u]);
      assert(s(await Promise.all([ua.getChung(B), ua.getChung(T)])) === s([B, T]) && url.length === 3, s(url));
      for (const hong of [null, {}, [{ status: 200, data: 'b' }]]) {   // trả thiếu, sai dạng: không được chờ mãi
        moi();
        dap = (u) => [200, u.startsWith('/gop') ? hong : u];
        assert(s(await Promise.all([ua.getChung(B), ua.getChung(T)])) === s([B, T]) && url.length === 3, `${s(hong)}: ${s(url)}`);
      }
    });
    await checkAsync('GOP-6 · web: mở việc thì hỏi luôn bình luận của nó trong một lời gọi; lưu xong tải lại việc thì không hỏi lại bình luận', async () => {
      for (const [v, bl] of [['/giao-viec/bao_ph/7', '/binh-luan/bao_ph/7'], ['/mgmt-tasks/7', '/binh-luan/van_hanh/7']]) {
        moi();
        dap = (u) => [200, u.startsWith('/gop') ? [bl, v].map((data) => ({ status: 200, data })) : u];
        const viec = await ua.getChung(v); ua.taiTruoc(bl); await 0;   // khối Bình luận hiện ra: đã có bản
        assert(viec === v && s(url) === s([duongGop([bl, v])]), `${v}: ${s(url)}`);
        url = []; api.invalidate(v);
        assert(await ua.getChung(v) === v && s(url) === s([v]), `tải lại: ${s(url)}`);
      }
    });
  } finally { globalThis.fetch = goc; api.invalidateAll(); }
}
