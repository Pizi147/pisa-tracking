/**
 * KHUNG PHÉP KIỂM GIAO DỊCH GỘP (Đợt 28, N437; cách so như prDot21a): hai bản chép của DB đang kiểm, mỗi bản một Turso giả. "mới" = `ghiGop`, "cũ" = `GHI_GOP=0`
 * (giao dịch libsql từng câu). Gọi API thật trên cả hai rồi so câu trả lời và MỌI bảng. Tạo phiên đăng nhập và sửa dữ liệu mẫu trên `conn` TRƯỚC khi mở khung.
 */
import Database from 'libsql';
import { LuongGop } from '../platform/giaoDichGop.ts';
import { chepDbKiem } from './banSaoDb.ts';
import { moTursoGia, type TursoGia } from './prDot19.tests.ts';
import type { YThucTestKit } from './yThuc.tests.ts';

export type Ban = { gop: boolean; gia: TursoGia; c: Database.Database; tep: Database.Database };
/** `luot` = lượt mạng tới lúc trả lời (không kể lượt ghi mốc quét sau đó). */
export type Tra = { ma: number; than: string; luot: number; cau: string[]; dau: number[] };
/** `dongY` = mã các câu hỏi người dùng đã đồng ý (`x-xac-nhan`). */
export type Goi = { ai: string; method: string; url: string; body?: unknown; dongY?: string[] };
type Doi = (g: Goi) => Promise<[Tra, Tra]>;
export type KhungGhiGop = Awaited<ReturnType<typeof moKhungGhiGop>>;

/** Bỏ dấu giờ và mã ngẫu nhiên: hai lần gọi có thể nằm hai bên mốc đổi giây / phút. */
const gon = (s: string) => s.replace(/\d{4}-\d\d-\d\d[T ]\d\d:\d\d:\d\d(\.\d+)?Z?/g, 'T').replace(/\b\d\d\/\d\d\/\d\d \d\d:\d\d\b/g, 'T').replace(/\blúc \d\d:\d\d\b/g, 'lúc T').replace(/(:sua:\d+):\d{6,}\b/g, '$1:K')   /* khoá chuông theo nửa giờ: chạy vắt qua mốc :00 / :30 thì lệch một số */
  .replace(/[0-9a-f]{32,}/g, 'H').replace(/mã [0-9a-f]{8}|"ma":"[0-9a-f]{8}"/g, 'M');
const BANG_GHI = /^\s*((?:INSERT(?: OR \w+)? INTO|REPLACE INTO|UPDATE|DELETE FROM) \w+)/i;

/**
 * Đọc mọi bảng của một DB (tên → các dòng đã qua `gon`, xếp thứ tự), để gọi lại nhiều lần: SQLite gộp cả bảng thành một chuỗi (`quote` giữ đúng kiểu và giá trị),
 * chuỗi y hệt lần trước thì dùng lại các dòng cũ — phần lớn bảng không đổi giữa hai lần gọi. Bảng tạo hay thêm cột giữa chừng: câu gộp dựng lại theo `sql` của bảng.
 */
export function docMoiBang(d: Database.Database, gon: (s: string) => string): () => Map<string, string[]> {
  const nho = new Map<string, { sql: string; cau: string; k: string | null; ds: string[] }>();
  return () => new Map((d.prepare("SELECT name, sql FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'").all() as { name: string; sql: string }[]).map(({ name, sql }) => {
    const cu = nho.get(name), co = cu?.sql === sql ? cu : undefined;
    const cau = co?.cau ?? `SELECT group_concat(${(d.prepare('SELECT name FROM pragma_table_info(?)').all(name) as any[]).map((x) => `quote("${x.name}")`).join(" || ',' || ")}, char(10)) AS k FROM "${name}"`;
    const k = (d.prepare(cau).get() as any).k as string | null;
    if (co && co.k === k) return [name, co.ds];
    const ds = (d.prepare(`SELECT * FROM "${name}"`).all() as any[]).map((r) => gon(JSON.stringify(r)))
      /* Đợt 86: số đếm việc nhảy cùng lượt COMMIT, request có hai giao dịch thì nhảy hai lần (bản cũ một lần, sau khi trả lời). Số chỉ để biết "có đổi": không so; `prDot86` kiểm nó có nhảy. */
      .map((r) => (name === 'moc_he_thong' ? r.replace(/("khoa":"so-viec","so":)\d+/, '$1N') : r)).sort();
    nho.set(name, { sql, cau, k, ds });
    return [name, ds];
  }));
}

export async function moKhungGhiGop(t: YThucTestKit, ten: string) {
  const { conn } = t as any;
  const dbMod: any = await import('../db.ts');
  const { createApp } = await import('../app.ts');
  const { SESSION_COOKIE } = await import('../auth.ts');
  const { demoToday } = await import('../demoConfig.ts');
  conn.prepare("UPDATE moc_he_thong SET luc = '2099-01-01T00:00:00.000Z', ngay = ? WHERE khoa LIKE 'quet:%'").run(demoToday());   // không lượt quét nền nào chen vào phép so

  const moBan = async (gop: boolean): Promise<Ban> => {
    const { tep } = chepDbKiem(`${ten}-${gop ? 'moi' : 'cu'}`);
    const gia = await moTursoGia(tep);
    const c = dbMod.moKetNoiTurso(gia.url, 'gia');
    c.pragma('foreign_keys');   // kết nối đã ấm: hai lượt bật khoá ngoại (Đợt 28d Việc 7) không lẫn vào lần lưu đầu tiên
    return { gop, gia, c, tep: new Database(tep) };
  };
  const [moi, cu] = [await moBan(true), await moBan(false)];
  const may = createApp().listen(0);

  const goi = async (b: Ban, { ai, method, url, body, dongY }: Goi): Promise<Tra> => {
    const truoc = process.env.GHI_GOP;
    if (b.gop) delete process.env.GHI_GOP; else process.env.GHI_GOP = '0';
    dbMod.datKetNoiChoPhepKiem(b.c);
    try {
      await b.gia.dem();
      const r = await fetch(`http://127.0.0.1:${(may.address() as any).port}/api${url}`, { method, headers: { 'content-type': 'application/json', cookie: `${SESSION_COOKIE}=${ai}`, ...(dongY ? { 'x-xac-nhan': dongY.map(encodeURIComponent).join() } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
      const than = await r.text();
      const d = await b.gia.dem(), moc = d.cau.findIndex((c) => /^\s*UPDATE moc_he_thong SET so = CASE/.test(c));   // `luiMocQuetSauGhi`: chạy sau khi đã trả lời
      const dau = moc < 0 ? d.dau : d.dau.filter((i) => i < moc);
      while (moc >= 0 && dau.length > 1 && dau.at(-1) === moc) dau.pop();
      return { ma: r.status, than, cau: d.cau, dau, luot: dau.length };
    } finally {
      dbMod.datKetNoiChoPhepKiem(conn);
      if (truoc === undefined) delete process.env.GHI_GOP; else process.env.GHI_GOP = truoc;
    }
  };
  const doc = new Map([moi, cu].map((b) => [b, docMoiBang(b.tep, gon)])), bang = (b: Ban) => doc.get(b)!();
  const khacBang = (): string[] => {
    const [a, b] = [bang(moi), bang(cu)];
    return [...a].flatMap(([k, ds]) => { const x = b.get(k)!; const i = ds.findIndex((r, j) => r !== x[j]); return i < 0 && ds.length === x.length ? [] : [`${k}: ${ds.length} | ${x.length} dòng · ${ds[i]?.slice(0, 300)} | ${x[i]?.slice(0, 300)}`]; });
  };

  return {
    moi, cu, goi, bang, khacBang,
    /** Các lượt mạng của một lần gọi, mỗi lượt một dòng — để thấy câu nào còn đi lẻ. */
    vet: (r: Tra): string => r.dau.map((d, i) => `        ${i + 1}. ${r.cau.slice(d, r.dau[i + 1]).map((c) => c.replace(/\s+/g, ' ').slice(0, 90)).join(' ¦ ')}`).join('\n'),
    /** Cùng một chuỗi trên hai bản: `sai` = các chỗ khác nhau, `ma` = số lần mỗi mã trả về. */
    chayDoi: async (viec: (lam: Doi) => Promise<unknown>): Promise<{ sai: string[]; ma: Record<number, number> }> => {
      const sai: string[] = [], ma: Record<number, number> = {};
      await viec(async (g) => {
        const [a, b] = [await goi(moi, g), await goi(cu, g)];
        ma[a.ma] = (ma[a.ma] ?? 0) + 1;
        if (a.ma !== b.ma || gon(a.than) !== gon(b.than)) sai.push(`${g.method} ${g.url} ${JSON.stringify(g.body)?.slice(0, 120)}: ${a.ma} ${gon(a.than).slice(0, 240)} | ${b.ma} ${gon(b.than).slice(0, 240)}`);
        return [a, b];
      });
      return { sai: [...sai, ...khacBang()], ma };
    },
    /** `sql` chạy bằng kết nối khác đúng lúc giữa các câu kiểm đầu và `BEGIN` (một lần mỗi bản), rồi `viec`. Trả số lần đã chen ở mỗi bản. */
    chenTruocBegin: async (sql: string, args: unknown[], viec: () => Promise<unknown>): Promise<[number, number]> => {
      const cuMo = LuongGop.prototype.mo, execCu = cu.c.exec, chen = (b: Ban) => b.tep.prepare(sql).run(...args);
      let [a, b] = [0, 0];
      LuongGop.prototype.mo = function (...x) { if (!a++) chen(moi); return cuMo.apply(this, x); };
      (cu.c as any).exec = function (this: any, s: string) { if (/^BEGIN/.test(s) && !b++) chen(cu); return execCu.call(this, s); };
      try { await viec(); } finally { LuongGop.prototype.mo = cuMo; delete (cu.c as any).exec; }
      return [a, b];
    },
    /**
     * Mất luồng ngay trước lượt mang từng câu ghi, và ngay sau khi câu đó chạy (giao dịch bị cuộn lại): mỗi lần hoặc báo lỗi (giao dịch bị cuộn thì câu đọc sau có thể ra 404) và KHÔNG bảng nào đổi, hoặc 200. Rồi lưu lại
     * phải được và hai bản giống nhau. Trả các chỗ sai và số lần hỏng thật.
     */
    matLuong: async (g: Goi): Promise<{ sai: string[]; hong: number }> => {
      const sai: string[] = [];
      let hong = 0, xong = false;
      const mau = await goi(cu, g);
      const chuGhi = [...new Set(mau.cau.flatMap((c) => BANG_GHI.exec(c)?.[1] ?? []))].filter((c) => !/moc_he_thong|sessions/.test(c));
      const truoc = bang(moi), loi = console.error, canh = console.warn;
      console.error = () => {}; console.warn = () => {};
      try {
        for (const kieu of ['boLuongKhiThay', 'cuonSau']) for (const chu of [...chuGhi, ...(kieu === 'cuonSau' ? [] : ['COMMIT'])]) {
          if (xong) break;
          await moi.gia.cheDo({ [kieu]: chu });
          const r = await goi(moi, g);
          await moi.gia.cheDo({});
          const doi = [...bang(moi)].filter(([k, ds]) => ds.join('\n') !== truoc.get(k)!.join('\n')).map(([k]) => k);
          if (r.ma === 200) { xong = true; if (!doi.length) sai.push(`${kieu} · ${chu}: báo 200 mà không bảng nào đổi`); }   // câu đi cùng lượt với COMMIT, hoặc sau COMMIT
          else if (r.ma < 400 || doi.length) sai.push(`${kieu} · ${chu}: ${r.ma} ${r.than.slice(0, 120)}, bảng đã đổi: ${doi.join(', ') || 'không'}`); else hong++;
        }
      } finally { console.error = loi; console.warn = canh; await moi.gia.cheDo({}); }
      if (!xong) { const r = await goi(moi, g); if (r.ma !== mau.ma || mau.ma !== 200) sai.push(`lưu lại: ${r.ma} ${r.than.slice(0, 160)} (bản cũ ${mau.ma})`); }
      return { sai: [...sai, ...khacBang()], hong };
    },
    dong: () => { dbMod.datKetNoiChoPhepKiem(conn); may.close(); may.closeAllConnections(); for (const b of [moi, cu]) { b.tep.close(); b.gia.dong(); } },
  };
}
