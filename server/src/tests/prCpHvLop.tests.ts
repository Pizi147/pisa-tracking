/**
 * PHÉP KIỂM CP-HV-LOP (PTA 01/12, đề xuất #2 của do-compute.md): `GET /hoc-vien-lop` nhớ trong tiến trình 60 s theo (principal + URL + mốc ghi của trình
 * duyệt), mọi câu GHI DB xoá bộ nhớ; ETag + `private, no-cache` → 304 khi không đổi. Web: dùng lại bản vừa xem 5 phút nếu chưa ghi gì từ lúc bản bắt đầu tải.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrCpHvLopTests(t: YThucTestKit) {
  const { checkAsync, assert, conn, P } = t;
  const { createApp } = await import('../app.ts');
  const { soCauSql } = await import('../platform/nguCanhRequest.ts');
  console.log('\nCP-HV-LOP · /hoc-vien-lop nhớ theo phạm vi người xem, ghi thì xoá, ETag / 304');

  const cn = (ma: string) => (conn.prepare('SELECT id FROM branches WHERE code = ?').get(ma) as any).id as number;
  const may = createApp().listen(0);
  const cong = (may.address() as any).port as number;
  const vao = async (userId: number) => (await fetch(`http://127.0.0.1:${cong}/api/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId }) }))
    .headers.get('set-cookie')?.split(';')[0] ?? '';
  /** GET một đường; trả mã, thân (chuỗi), header, số câu SQL máy chủ chạy cho lần gọi này. */
  const doc = async (cookie: string, url: string, them: Record<string, string> = {}) => {
    const truoc = soCauSql();
    const res = await fetch(`http://127.0.0.1:${cong}/api${url}`, { headers: { cookie, ...them } });
    const than = await res.text();
    return { status: res.status, than, etag: res.headers.get('etag'), cc: res.headers.get('cache-control') ?? '', cau: soCauSql() - truoc };
  };
  const urlMb = `/hoc-vien-lop?phamVi=chi-nhanh&branchId=${cn('MB')}&kem=sos-dem`;
  const urlCp = `/hoc-vien-lop?phamVi=chi-nhanh&branchId=${cn('CP')}&kem=sos-dem`;

  try {
    await checkAsync('CP-HV-LOP-1 · hai QL khác chi nhánh: mỗi người lần hai lấy từ bộ nhớ (≤ 3 câu) và chỉ thấy đúng dữ liệu của mình', async () => {
      const ckMb = await vao(P.mbManager.userId), ckCp = await vao(P.cpManager.userId);
      const a1 = await doc(ckMb, urlMb), b1 = await doc(ckCp, urlCp);
      assert(a1.status === 200 && b1.status === 200 && a1.cau > 10 && b1.cau > 10, `lần đầu phải tính thật: ${a1.status}/${a1.cau} · ${b1.status}/${b1.cau}`);
      assert(a1.than !== b1.than, 'hai chi nhánh phải khác dữ liệu');
      /* Cùng URL của người kia: phạm vi quyền của mình quyết định, không lấy bản người kia đã nhớ. */
      const bCuaA = await doc(ckCp, urlMb);
      assert(bCuaA.than !== a1.than, 'QL CP gọi URL chi nhánh MB nhận đúng bản QL MB đã nhớ — lộ dữ liệu ngoài phạm vi');
      const a2 = await doc(ckMb, urlMb), b2 = await doc(ckCp, urlCp);
      assert(a2.cau <= 3 && b2.cau <= 3, `lần hai phải dùng bộ nhớ: ${a2.cau} · ${b2.cau} câu`);
      assert(a2.than === a1.than && b2.than === b1.than, 'bản nhớ phải trùng từng byte bản tính thật');
      const a3 = await doc(ckMb, urlMb, { 'x-lu-ghi': '123' });
      assert(a3.cau > 10 && a3.than === a1.than, `mốc ghi khác của trình duyệt (x-lu-ghi) → tính lại: ${a3.cau} câu`);
    });

    await checkAsync('CP-HV-LOP-2 · ghi HV qua HTTP (PATCH tên) hoặc ghi thẳng DB → lần đọc sau thấy dữ liệu mới', async () => {
      const ck = await vao(P.mbManager.userId);
      const em = conn.prepare(`SELECT s.id, s.full_name AS ten FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active'
        JOIN classes c ON c.id = e.class_id AND c.branch_id = ? WHERE s.archived_at IS NULL AND s.status = 'active' ORDER BY s.id LIMIT 1`).get(cn('MB')) as any;
      assert(em, 'seed: cần một HV đang học ở MB');
      try {
        assert((await doc(ck, urlMb)).than.includes(em.ten), 'trang phải có tên em');
        await doc(ck, urlMb);   // chắc chắn đã nhớ
        const r = await fetch(`http://127.0.0.1:${cong}/api/students/${em.id}`, { method: 'PATCH', headers: { 'content-type': 'application/json', cookie: ck }, body: JSON.stringify({ fullName: 'Tên Mới CPHVLOP' }) });
        assert(r.ok, `PATCH: ${r.status} ${await r.text()}`);
        assert((await doc(ck, urlMb)).than.includes('Tên Mới CPHVLOP'), 'ghi qua HTTP xong vẫn trả bản cũ');
        conn.prepare('UPDATE students SET full_name = ? WHERE id = ?').run('Tên Thẳng CPHVLOP', em.id);
        assert((await doc(ck, urlMb)).than.includes('Tên Thẳng CPHVLOP'), 'ghi thẳng DB xong vẫn trả bản cũ');
      } finally {
        conn.prepare('UPDATE students SET full_name = ? WHERE id = ?').run(em.ten, em.id);
      }
    });

    await checkAsync('CP-HV-LOP-3 · ETag + private, no-cache: không đổi → 304 không thân; có ghi → 200 bản mới', async () => {
      const ck = await vao(P.mbManager.userId);
      const a = await doc(ck, urlMb);
      assert(a.etag && /private/.test(a.cc) && /no-cache/.test(a.cc) && !/no-store/.test(a.cc), `header: etag=${a.etag} cc=${a.cc}`);
      const b = await doc(ck, urlMb, { 'if-none-match': a.etag!, 'cache-control': 'max-age=0' });   // fetch tự thêm `no-cache` khi có If-None-Match; trình duyệt tự hỏi lại thì không
      assert(b.status === 304 && b.than === '' && b.cau <= 3, `không đổi phải 304 từ bộ nhớ: ${b.status} · ${b.cau} câu`);
      const em = conn.prepare('SELECT id, full_name AS ten FROM students WHERE archived_at IS NULL ORDER BY id LIMIT 1').get() as any;
      conn.prepare('UPDATE students SET full_name = full_name WHERE id = ?').run(em.id);   // ghi không đổi dữ liệu: tính lại, cùng ETag → vẫn 304
      const c = await doc(ck, urlMb, { 'if-none-match': a.etag!, 'cache-control': 'max-age=0' });
      assert(c.status === 304 && c.cau > 10, `ghi không đổi dữ liệu: tính lại rồi 304: ${c.status} · ${c.cau}`);
      const d = await doc(ck, '/hoc-vien-lop/ids');
      assert(/no-store/.test(d.cc), 'đường khác giữ no-store');
    });
  } finally { may.close(); }

  /* ------------------------------------------------------------------ web */
  const api = await import('../../../web/src/lib/api.ts');
  const ua = await import('../../../web/src/lib/useApi.ts');
  const goc = globalThis.fetch;
  let cho: { url: string; method: string; headers: Record<string, string>; tra: (body: unknown) => void }[] = [];
  globalThis.fetch = ((url: string, init?: RequestInit) => new Promise((res) => {
    cho.push({ url, method: init?.method ?? 'GET', headers: (init?.headers ?? {}) as Record<string, string>, tra: (body) => res({ ok: true, status: 200, text: async () => JSON.stringify(body) } as Response) });
  })) as typeof fetch;
  const tra = (p: string, body: unknown, method = 'GET') => {
    const i = cho.findIndex((c) => c.url === `/api${p}` && c.method === method);
    assert(i >= 0, `không có lời gọi đang chờ ${method} ${p}`);
    cho.splice(i, 1)[0].tra(body);
  };
  const soGoi = (p: string) => cho.filter((c) => c.url === `/api${p}` && c.method === 'GET').length;
  const gocNow = Date.now;
  const veSau = (ms: number) => { Date.now = () => gocNow() + ms; };
  const nap = async (p: string) => { const x = ua.taiVaNho(p); tra(p, { p }); await x; };
  try {
    await checkAsync('CP-HV-LOP-4 · web: /hoc-vien-lop[?…] dùng lại 5 phút khi chưa ghi; + /theo-vai; ghi bất kỳ → gọi lại; đường con (lich-thi) vẫn 10 s', async () => {
      api.invalidateAll(); cho = [];
      try {
        const trang = '/hoc-vien-lop?phamVi=chi-nhanh&kem=sos-dem';
        const theoVai = '/hoc-vien-lop/theo-vai?theoTrang=1';   // PR-21 (K9-02): trang CX / TVV (~1 MB) cùng luật 5 phút
        for (const p of ['/hoc-vien-lop', trang, theoVai, '/hoc-vien-lop/lich-thi?thang=2026-09']) await nap(p);
        veSau(4 * 60_000);
        for (const p of ['/hoc-vien-lop', trang, theoVai, '/hoc-vien-lop/lich-thi?thang=2026-09']) ua.taiTruoc(p);
        assert(soGoi('/hoc-vien-lop') === 0 && soGoi(trang) === 0 && soGoi(theoVai) === 0, 'trang còn trong 5 phút phải dùng lại');
        assert(soGoi('/hoc-vien-lop/lich-thi?thang=2026-09') === 1, 'đường con quá 10 s phải gọi lại');
        tra('/hoc-vien-lop/lich-thi?thang=2026-09', {});
        const ghi = api.api.put('/classes/1/bao-cao-ph', {});
        tra('/classes/1/bao-cao-ph', {}, 'PUT');
        await ghi;
        ua.taiTruoc(trang);
        assert(soGoi(trang) === 1, 'có ghi sau lúc bản bắt đầu tải → phải gọi lại');
        assert(Number(cho.find((c) => c.url === `/api${trang}`)?.headers['x-lu-ghi']) > 0, 'GET sau lần ghi phải gửi x-lu-ghi (máy chủ khác bản hàm không trả bản nhớ cũ)');
        tra(trang, {});
        veSau(6 * 60_000);
        ua.taiTruoc('/hoc-vien-lop');
        assert(soGoi('/hoc-vien-lop') === 1, 'quá 5 phút phải gọi lại');
        tra('/hoc-vien-lop', {});
      } finally {
        Date.now = gocNow;
        /* Ghi giả theo giờ thật: `luGhi` của api.ts không để lại mốc tương lai cho tệp chạy sau (prDot28c treo ở KEM-4). */
        const veGioThat = api.api.put('/classes/1/bao-cao-ph', {});
        tra('/classes/1/bao-cao-ph', {}, 'PUT');
        await veGioThat;
      }
    });
  } finally { globalThis.fetch = goc; Date.now = gocNow; }
}
