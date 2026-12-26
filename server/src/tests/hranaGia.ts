/**
 * MÁY CHỦ TURSO GIẢ (Đợt 19) — giao thức Hrana 3 (`/v3/pipeline`, `/v3/cursor`) trên MỘT tệp SQLite, tiến trình RIÊNG (libsql và `docTurso` chặn luồng gọi nên
 * không chạy chung tiến trình với phép kiểm được). Dùng cho `prDot19.tests.ts` và `scripts/do-turso-gia.mjs`; không nối Turso thật.
 *
 *   node dist-server/server/src/tests/hranaGia.js <tệp .sqlite> [trễ ms mỗi lượt]      → in `CONG <cổng>`
 *
 * Điều khiển: GET /dem → { luot, noi, cau, dau } từ lần hỏi trước (đếm lại từ 0) · POST /che-do (thân JSON) → `ngatKhiNhan: n` (n lượt tới: ngắt không trả lời),
 * `treo: n` (n lượt tới: giữ kết nối, không trả lời), `http: { ma, n, sau }` (bỏ qua `sau` lượt, n lượt kế: trả mã lỗi HTTP), `ngatKetNoiGiu: true` (đóng mọi kết nối đang giữ),
 * `boLuong: true` (bỏ mọi luồng đang giữ như Turso làm sau ~10 giây rảnh: giao dịch dở bị cuộn lại, lần gọi sau gặp STREAM_EXPIRED),
 * `boLuongKhiThay: chữ` (như `boLuong`, ngay trước lượt đầu tiên có chữ đó — để mất luồng giữa một request),
 * `cuonSau: chữ` (lượt đầu tiên có chữ đó chạy xong, trả thành công, nhưng giao dịch bị cuộn lại và luồng bị bỏ); thêm `giuLuong: true` thì luồng vẫn sống.
 */
import http from 'node:http';
import type { Socket } from 'node:net';
import Database from 'libsql';
import { demThamSo } from '../platform/thamSo.ts';

const [tep, tre = '0'] = process.argv.slice(2);
const TRE = Number(tre);

type GiaTri = { type: 'null' } | { type: 'integer'; value: string } | { type: 'float'; value: number } | { type: 'text'; value: string } | { type: 'blob'; base64: string };
type Cau = { sql?: string; sql_id?: number; args?: GiaTri[]; want_rows?: boolean };

const ranh: Database.Database[] = [];
const moKetNoi = () => {
  const c = new Database(tep);
  c.pragma('foreign_keys = ON');
  return c;
};
const luong = new Map<string, Database.Database>();
let soLuong = 0;

const maHoa = (v: unknown): GiaTri => {
  if (v === null || v === undefined) return { type: 'null' };
  if (typeof v === 'bigint') return { type: 'integer', value: String(v) };
  if (typeof v === 'number') return { type: 'float', value: v };
  if (typeof v === 'string') return { type: 'text', value: v };
  return { type: 'blob', base64: Buffer.from(v as Uint8Array).toString('base64').replace(/=+$/, '') };   // sqld bỏ dấu `=` cuối
};
const giaiMa = (g: GiaTri): unknown =>
  (g.type === 'null' ? null : g.type === 'integer' ? BigInt(g.value) : g.type === 'blob' ? Buffer.from(g.base64, 'base64') : g.value);

const cotCua = (st: any): { name: string; decltype: string | null }[] => {
  try { return st.columns().map((c: any) => ({ name: c.name, decltype: c.type ?? null })); } catch { return []; }
};
const chuanBi = (c: Database.Database, sql: string): any => c.prepare(sql);

function chay(c: Database.Database, s: Cau): { cols: unknown[]; rows: GiaTri[][]; affected_row_count: number; last_insert_rowid: string | null } {
  const args = (s.args ?? []).map(giaiMa);
  const can = demThamSo(s.sql!);
  /* sqld từ chối thừa tham số — tệp cục bộ thì bỏ qua (log bản chính 22/12: "expected 2, got 3"). */
  if (args.length > can) throw Object.assign(new Error(`bind parameter count mismatch: expected ${can}, got ${args.length}`), { code: 'SQLITE_MISUSE' });
  const st = chuanBi(c, s.sql!);
  const cols = cotCua(st);
  /* Luôn bọc mảng: một Buffer làm tham số duy nhất giết tiến trình (cảnh báo ở db.ts). */
  if (!cols.length) {
    const r = st.run(args);
    return { cols: [], rows: [], affected_row_count: Number(r.changes ?? 0), last_insert_rowid: String(r.lastInsertRowid ?? 0) };
  }
  const rows = st.raw(true).safeIntegers(true).all(args) as unknown[][];
  return { cols, rows: rows.map((r) => r.map(maHoa)), affected_row_count: 0, last_insert_rowid: null };
}
const loiCua = (e: any) => ({ message: `SQLite error: ${e.message}`, code: e.code ?? 'SQLITE_ERROR' });

/** `dau[i]` = vị trí trong `cau` của câu đầu lượt thứ i. */
const dem = { luot: 0, noi: 0, cau: [] as string[], dau: [] as number[] };
/** Lô có điều kiện (`batch` / `cursor`): bước không đủ điều kiện → undefined. */
function chayLo(c: Database.Database, buoc: { condition?: unknown; stmt: Cau }[]): ({ q?: ReturnType<typeof chay>; loi?: ReturnType<typeof loiCua> } | undefined)[] {
  const xong: boolean[] = [];
  const dk = (k: any): boolean => (!k ? true : k.type === 'ok' ? xong[k.step] === true : k.type === 'error' ? xong[k.step] === false : k.type === 'not' ? !dk(k.cond)
    : k.type === 'and' ? k.conds.every(dk) : k.type === 'or' ? k.conds.some(dk) : k.type === 'is_autocommit' ? !c.inTransaction : true);
  return buoc.map((b, i) => {
    if (!dk(b.condition)) return undefined;
    dem.cau.push(b.stmt.sql!);
    try { const q = chay(c, b.stmt); xong[i] = true; return { q }; } catch (e) { xong[i] = false; return { loi: loiCua(e) }; }
  });
}

const cheDo: { ngatKhiNhan?: number; treo?: number; http?: { ma: number; n: number; sau?: number }; boLuongKhiThay?: string; cuonSau?: string; giuLuong?: boolean } = {};
const boLuong = () => { for (const c of luong.values()) { if (c.inTransaction) c.exec('ROLLBACK'); ranh.push(c); } luong.clear(); };
const noi = new Set<Socket>();

function xuLy(url: string, than: any, r: http.ServerResponse): void {
  let c: Database.Database;
  if (than.baton) {
    const l = luong.get(than.baton);
    if (!l) { r.statusCode = 404; r.end(JSON.stringify({ message: 'The stream has expired due to inactivity', code: 'STREAM_EXPIRED' })); return; }
    luong.delete(than.baton);
    c = l;
  } else c = ranh.pop() ?? moKetNoi();
  let dong = false;
  const cuon = !!cheDo.cuonSau && JSON.stringify(than).includes(cheDo.cuonSau);
  if (cuon) cheDo.cuonSau = undefined;
  const cuonNeu = () => { if (cuon && c.inTransaction) c.exec('ROLLBACK'); };
  const giu = () => {   // sqld luôn trả baton khi luồng còn mở
    if (dong) { if (c.inTransaction) c.exec('ROLLBACK'); ranh.push(c); return null; }
    const b = `b${++soLuong}`;
    if (cuon && !cheDo.giuLuong) ranh.push(c); else luong.set(b, c);   // `cuonSau`: baton trả về đã chết
    return b;
  };
  if (url.endsWith('/cursor')) {
    const kqLo = chayLo(c, than.batch.steps);
    cuonNeu();
    const ra = kqLo.flatMap((k, i): unknown[] => (!k ? [] : k.loi ? [{ type: 'step_error', step: i, error: k.loi }]
      : [{ type: 'step_begin', step: i, cols: k.q!.cols }, ...k.q!.rows.map((row) => ({ type: 'row', row })),
        { type: 'step_end', affected_row_count: k.q!.affected_row_count, last_insert_rowid: k.q!.last_insert_rowid }]));
    r.end([{ baton: giu(), base_url: null }, ...ra].map((x) => JSON.stringify(x)).join('\n') + '\n');
    return;
  }
  const results = (than.requests as any[]).map((q) => {
    try {
      const ok = (response: object) => ({ type: 'ok', response: { type: q.type, ...response } });
      switch (q.type) {
        case 'close': dong = true; return ok({});
        case 'execute': { dem.cau.push(q.stmt.sql); const r = chay(c, q.stmt); return ok({ result: { ...r, rows_read: r.rows.length, rows_written: 0, query_duration_ms: 0 } }); }
        case 'batch': {
          const kq = chayLo(c, q.batch.steps);
          return ok({ result: { step_results: kq.map((k) => k?.q ?? null), step_errors: kq.map((k) => k?.loi ?? null) } });
        }
        case 'sequence': dem.cau.push(q.sql); c.exec(q.sql); return ok({});
        case 'describe': {
          const st = chuanBi(c, q.sql);
          return ok({ result: { params: Array.from({ length: demThamSo(q.sql) }, () => ({ name: null })), cols: cotCua(st), is_explain: false, is_readonly: /^\s*(SELECT|WITH|PRAGMA)\b/i.test(q.sql) } });
        }
        case 'get_autocommit': cuonNeu(); return ok({ is_autocommit: !c.inTransaction });
        default: throw new Error(`Turso giả chưa có lệnh ${q.type}`);
      }
    } catch (e) { return { type: 'error', error: loiCua(e) }; }
  });
  r.setHeader('content-type', 'application/json');
  r.end(JSON.stringify({ baton: giu(), base_url: null, results }));
}

const may = http.createServer((q, r) => {
  const batDau = performance.now();
  let than = '';
  q.setEncoding('utf8');
  q.on('data', (d) => { than += d; });
  q.on('end', () => {
    if (q.url === '/dem') { r.end(JSON.stringify({ ...dem })); Object.assign(dem, { luot: 0, noi: 0, cau: [], dau: [] }); return; }
    if (q.url === '/che-do') {
      const m = JSON.parse(than);
      if (m.ngatKetNoiGiu) for (const s of noi) if (s !== q.socket) s.destroy();
      if (m.boLuong) boLuong();
      Object.assign(cheDo, { ngatKhiNhan: 0, treo: 0, http: undefined, boLuongKhiThay: undefined, cuonSau: undefined, giuLuong: undefined }, m);
      r.end('{}');
      return;
    }
    dem.luot++; dem.dau.push(dem.cau.length);
    if (cheDo.boLuongKhiThay && than.includes(cheDo.boLuongKhiThay)) { cheDo.boLuongKhiThay = undefined; boLuong(); }
    if (cheDo.ngatKhiNhan) { cheDo.ngatKhiNhan--; q.socket.destroy(); return; }
    if (cheDo.treo) { cheDo.treo--; return; }
    if (cheDo.http?.sau) cheDo.http.sau--;
    else if (cheDo.http?.n) { cheDo.http.n--; r.statusCode = cheDo.http.ma; r.end('hong'); return; }
    const tra = () => { try { xuLy(q.url!, JSON.parse(than), r); } catch (e: any) { r.statusCode = 500; r.end(String(e?.stack ?? e)); } };
    /* Đồng hồ Windows chỉ mịn 15 ms: chờ trễ bằng vòng setImmediate, không setTimeout. */
    const cho = () => (performance.now() - batDau >= TRE ? tra() : setImmediate(cho));
    cho();
  });
});
may.on('connection', (s) => { dem.noi++; noi.add(s); s.setNoDelay(true); s.on('close', () => noi.delete(s)); });
may.listen(0, '127.0.0.1', () => console.log(`CONG ${(may.address() as { port: number }).port}`));
process.on('disconnect', () => process.exit(0));
