/**
 * ĐỌC THẲNG TURSO, MỖI LẦN GỌI MỘT LƯỢT MẠNG (Đợt 19, N385). libsql 0.5.29 tốn hai lượt cho mỗi câu mới (`describe` rồi `cursor`); ở đây mọi câu đi chung một
 * `POST /v3/pipeline` (giao thức Hrana 3: các `execute` + một `close`, không giữ `baton`). CHỈ câu đọc ngoài giao dịch — db.ts chọn đường.
 *
 * Mã máy chủ chạy đồng bộ, nên một Worker giữ kết nối và gọi mạng, luồng chính chờ bằng `Atomics.wait`. Worker dùng `http(s).Agent` giữ kết nối (mỗi lô một, lô lớn ba), KHÔNG dùng
 * `fetch` (đã đo: chậm hơn libsql). Mã Worker để trong chuỗi vì Netlify gói cả hàm thành một tệp. Token chỉ đi vào Worker, không có trong lỗi hay log.
 */
import { MessageChannel, receiveMessageOnPort, Worker, type MessagePort } from 'node:worker_threads';
import Database from 'libsql';
import { demTurso } from './nguCanhRequest.ts';

export type CauDoc = { sql: string; args: unknown[] };
export type BoDoc = {
  doc(ds: readonly CauDoc[], hanMs: number): Record<string, unknown>[][];
  /** Đợt 21 (N399): MỘT lượt mạng có giữ luồng (`baton`) cho giao dịch gộp (platform/giaoDichGop.ts). `toi` = địa chỉ Turso bảo dùng tiếp; `thuLai` chỉ khi chưa có gì để ghi hai lần. */
  luong(than: object, hanMs: number, toi: string | null, thuLai: boolean): any;
  dong(): void;
};

/*
 * Lỗi mạng: bỏ kết nối, gọi lại MỘT lần (câu đọc, chạy lại an toàn).
 * ponytail: kết nối rảnh quá 30 s thì bỏ luôn, vì hàm Netlify bị đóng băng giữa hai lời gọi và kết nối có thể chết không báo; số đoán, chỉnh khi có số đo bản chính.
 */
const MA_WORKER = `
const { workerData: { co, cong, url, token } } = require('node:worker_threads');
const u = new URL(url);
const mang = require(u.protocol === 'http:' ? 'node:http' : 'node:https');
const giu = [0, 1, 2].map(() => new mang.Agent({ keepAlive: true, maxSockets: 1 }));
let dungLuc = Date.now();
const tra = (so, r) => { cong.postMessage(r); Atomics.store(co, 0, so); Atomics.notify(co, 0); };
const goi = (i, than, daThu, tra, toi) => {
  let xong = false;
  const hong = (e) => {
    if (xong) return;
    xong = true;
    giu[i].destroy();
    if (daThu) tra({ loi: [e.code, e.message].filter(Boolean).join(' ') }); else goi(i, than, true, tra, toi);
  };
  const q = mang.request(toi ? new URL(toi) : u, { method: 'POST', agent: giu[i], headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json', 'content-length': Buffer.byteLength(than) } }, (r) => {
    const ds = [];
    r.on('data', (d) => ds.push(d));
    r.on('error', hong);
    r.on('end', () => { if (xong) return; xong = true; dungLuc = Date.now(); tra({ ma: r.statusCode, than: Buffer.concat(ds).toString('utf8') }); });
  });
  q.setNoDelay(true);
  q.on('error', hong);
  q.end(than);
};
cong.on('message', ({ so, than, motLan, toi }) => { if (Date.now() - dungLuc > 30000) giu.forEach((a) => a.destroy());
  const kq = []; let con = than.length;
  than.forEach((t, i) => goi(i, t, !!motLan, (r) => { kq[i] = r; if (!--con) tra(so, kq); }, toi));
});
`;

export type GiaTri = { type: string; value?: unknown; base64?: string };

/** Cùng cách libsql gắn tham số: số JS luôn là REAL, bigint là INTEGER, undefined là NULL. */
export function maHoa(v: unknown): GiaTri {
  if (v === null || v === undefined) return { type: 'null' };
  if (typeof v === 'number') return Number.isNaN(v) ? { type: 'null' } : { type: 'float', value: v };
  if (typeof v === 'string') return { type: 'text', value: v };
  if (typeof v === 'bigint') return { type: 'integer', value: String(v) };
  const b = ArrayBuffer.isView(v) ? Buffer.from(v.buffer, v.byteOffset, v.byteLength) : v instanceof ArrayBuffer ? Buffer.from(v) : null;
  if (!b) throw new TypeError('SQLite3 can only bind numbers, strings, bigints, buffers, and null');
  return { type: 'blob', base64: b.toString('base64').replace(/=+$/, '') };
}

/** Cùng kiểu libsql trả: số nguyên → number, blob → ArrayBuffer. */
export function giaiMa(g: GiaTri): unknown {
  if (g.type === 'integer') return Number(g.value);
  if (g.type === 'null') return null;
  if (g.type !== 'blob') return g.value;
  const b = Buffer.from(g.base64 ?? '', 'base64');
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
}

type KetQua = { type: 'ok'; response: { result: { cols: { name: string }[]; rows: GiaTri[][] } } } | { type: 'error'; error: { message: string; code?: string } };
const SqliteError = (Database as unknown as { SqliteError: new (m: string, code: string) => Error }).SqliteError;

/** Cùng dạng lỗi libsql ném. */
export const loiSql = ({ message, code = 'SQLITE_ERROR' }: { message: string; code?: string }): Error =>
  new SqliteError(`Hrana(StreamError(Error { message: ${JSON.stringify(message)}, code: ${JSON.stringify(code)} }))`, code);

function dongCua(k: KetQua): Record<string, unknown>[] {
  if (k.type === 'error') throw loiSql(k.error);
  const { cols, rows } = k.response.result;
  return rows.map((r) => thanhDong(cols.map((c) => c.name), r.map(giaiMa)));
}
/** Cột trùng tên: cột sau thắng, như libsql. */
export function thanhDong(cot: readonly string[], o: readonly unknown[]): Record<string, unknown> {
  const ra: Record<string, unknown> = {};
  for (let i = 0; i < cot.length; i++) ra[cot[i]] = o[i];
  return ra;
}

/**
 * Đợt 20 (N387): lô lớn chia đều qua 3 kết nối song song — đo trên Turso giả nhiều tiến trình: cả trang nhanh thêm 23–27 %. Lô nhỏ không lợi.
 * ponytail: 3 và 12 là số đo trên Turso giả; bản chính không nhanh hơn thì đặt `DOC_KET_NOI=1`.
 */
const CHIA_TU_CAU = 12;
const soKetNoi = (): number => Math.min(Math.max(Math.trunc(Number(process.env.DOC_KET_NOI ?? 3)) || 1, 1), 3);

export function moDocTurso(url: string, token: string): BoDoc {
  const dich = `${new URL(url.replace(/^(libsql|wss):/i, 'https:').replace(/^ws:/i, 'http:')).origin}/v3/pipeline`;
  let tho: { w: Worker; cong: MessagePort; co: Int32Array; so: number } | null = null;
  const mo = () => {
    const { port1, port2 } = new MessageChannel();
    const co = new Int32Array(new SharedArrayBuffer(4));
    const w = new Worker(MA_WORKER, { eval: true, workerData: { co, cong: port2, url: dich, token }, transferList: [port2] });
    w.unref();
    w.on('error', (e) => { console.error(`[turso] luồng đọc hỏng: ${e.message}`); if (tho?.w === w) tho = null; });
    return { w, cong: port1, co, so: 0 };
  };
  const dong = () => { void tho?.w.terminate(); tho = null; };
  /** Gửi các thân (thân i đi kết nối i), chờ đủ câu trả lời; trả nội dung JSON từng thân. */
  const gui = (than: string[], hanMs: number, motLan = false, toi: string | null = null): any[] => {
    const t = (tho ??= mo());
    const so = ++t.so, batDau = performance.now();
    t.cong.postMessage({ so, than, motLan, toi });
    const hetLuc = batDau + hanMs;
    while (Atomics.load(t.co, 0) !== so) {
      const con = hetLuc - performance.now();
      if (con <= 0) { dong(); throw new Error(`Turso không trả lời trong ${Math.round(hanMs)} ms`); }   // bỏ cả Worker: lời gọi dở không trả lời lẫn vào câu sau
      Atomics.wait(t.co, 0, so - 1, con);
    }
    const ms = performance.now() - batDau;
    const kq = (receiveMessageOnPort(t.cong)!.message as { loi?: string; ma?: number; than?: string }[]).map((m) => {
      if (m.loi !== undefined) throw new Error(`Hrana(Http(${JSON.stringify(m.loi)}))`);   // khớp LOI_MAT_KET_NOI (db.ts)
      if (m.ma !== 200) throw new Error(`Hrana(Api(${JSON.stringify(`status=${m.ma}, body=${(m.than ?? '').slice(0, 300)}`)}))`);
      return JSON.parse(m.than!);
    });
    let doc = 0;
    for (const r of kq.flatMap((k) => k.results ?? [])) {   // câu lẻ, hoặc lô ghi (`step_results`)
      const x = r.response?.result;
      for (const c of [x, ...(x?.step_results ?? [])]) doc += c?.rows_read ?? 0;
    }
    demTurso(ms, doc);
    return kq;
  };
  return {
    dong,
    luong: (than, hanMs, toi, thuLai) => gui([JSON.stringify(than)], hanMs, !thuLai, toi && `${new URL(toi).origin}/v3/pipeline`)[0],
    doc(ds, hanMs) {
      const n = ds.length < CHIA_TU_CAU ? 1 : soKetNoi();   // câu i đi kết nối i % n
      const kq = gui(Array.from({ length: n }, (_, k) => JSON.stringify({
        baton: null,
        requests: [...ds.filter((_c, i) => i % n === k).map((c) => ({ type: 'execute', stmt: { sql: c.sql, args: c.args.map(maHoa), want_rows: true } })), { type: 'close' }],
      })), hanMs);
      return ds.map((_, i) => dongCua((kq[i % n] as { results: KetQua[] }).results[Math.floor(i / n)]));
    },
  };
}
