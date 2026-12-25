/**
 * `fetch` cho phép kiểm: `fetch` của Node trên Windows tốn khoảng 14 ms mỗi lần gọi tới 127.0.0.1, `http.request` 0,2 ms (đo 25/12, Node 24.20). Thay toàn cục trong tiến
 * trình phép kiểm, chỉ cho máy chủ cục bộ và thân là chữ / byte; còn lại (FormData, signal, redirect, địa chỉ khác) đi `fetch` gốc. Chỉ dùng trong `tests/`.
 */
import http from 'node:http';

const goc = globalThis.fetch;
const agent = new http.Agent({ keepAlive: true });

function goi(url: string, init: RequestInit, lan = 0): Promise<Response> {
  return new Promise((ok, hong) => {
    const than = init.body as string | Uint8Array | null | undefined;
    const dau = Object.fromEntries(new Headers(init.headers));
    if (typeof than === 'string') dau['content-type'] ??= 'text/plain;charset=UTF-8';
    if (than != null) dau['content-length'] = String(Buffer.byteLength(than));
    const q = http.request(url, { method: init.method ?? 'GET', headers: dau, agent }, (r) => {
      const ds: Buffer[] = [];
      r.on('data', (d) => ds.push(d));
      r.on('error', (e) => hong(new TypeError('terminated', { cause: e })));
      r.on('end', () => {
        const h = new Headers();
        for (let i = 0; i < r.rawHeaders.length; i += 2) h.append(r.rawHeaders[i], r.rawHeaders[i + 1]);
        ok(new Response([204, 205, 304].includes(r.statusCode!) ? null : Buffer.concat(ds), { status: r.statusCode, statusText: r.statusMessage, headers: h }));
      });
    });
    /* Kết nối giữ sẵn vừa bị máy chủ đóng: gọi lại một lần trên kết nối mới, như `fetch`. */
    q.on('error', (e: NodeJS.ErrnoException) => (q.reusedSocket && e.code === 'ECONNRESET' && !lan ? goi(url, init, 1).then(ok, hong) : hong(new TypeError('fetch failed', { cause: e }))));
    q.end(than ?? undefined);
  });
}

globalThis.fetch = ((u: string | URL | Request, init: RequestInit = {}) => {
  const b = init.body;
  const nhanh = !(u instanceof Request) && /^http:\/\/(127\.0\.0\.1|localhost):/.test(String(u)) && !init.signal && !init.redirect
    && (b == null || typeof b === 'string' || b instanceof Uint8Array);
  return nhanh ? goi(String(u), init) : goc(u, init);
}) as typeof fetch;
