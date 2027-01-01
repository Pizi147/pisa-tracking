/**
 * PHÉP KIỂM ĐỢT 86 (N609, giảm compute) — mỗi chỗ sửa một phép: số lượt mạng không được quay lại mức cũ, nội dung vẫn như đường cũ.
 *  (1) `docTruoc` lồng nhau · (2) khuôn câu từ một trang của chính phiên đó · (3) tự lưu Báo cáo PH · (4) câu lùi mốc quét đi cùng lượt `COMMIT` · (5) trần lượt mạng của các trang đã rút.
 */
import http from 'node:http';
import type Database from 'libsql';
import { boPhanBc, tieuChiPhan } from '../../../shared/domain/index.ts';
import { LuongGop } from '../platform/giaoDichGop.ts';
import { khoNhoCau } from '../platform/nguCanhRequest.ts';
import { moNhoCau } from '../platform/nhoCau.ts';
import { tepDbDangDung } from './banSaoDb.ts';
import { moKhungGhiGop } from './khungGhiGop.ts';
import { moTursoGia } from './prDot19.tests.ts';
import type { YThucTestKit } from './yThuc.tests.ts';

/** Lượt mạng lần mở đầu (tắt nhớ câu, lượt quét còn hạn), cao nhất trong các vai. Mức trước Đợt 86 trên cùng dữ liệu: 10 · 9 · 19 · 8 · 16. */
const TRAN = { myWork: 9, daXong: 8, tuyenSos: 15, binhLuan: 5, hoSoHv: 13 };

export async function runPrDot86Tests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn } = t as any;
  const dbMod: any = await import('../db.ts');
  const { createApp } = await import('../app.ts');
  const { chayTrongRequest, cauTruocChuaDung } = await import('../platform/nguCanhRequest.ts') as any;
  const { createSession, datGocNhin, SESSION_COOKIE } = await import('../auth.ts');
  console.log('\nĐỢT 86 · Giảm compute (N609)');
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const phien = (id: number, goc: string): string => { const x = createSession(id); try { datGocNhin(x, goc); } catch { /* vai không có góc nhìn riêng */ } return x; };

  check('ĐỢT 86 (2) · phiên mới mở một trang: trang cùng loại thứ hai mượn câu theo địa chỉ, mã người, chữ; id riêng của trang cũ và phiên khác thì không', () => {
    const mo = (token: string, uid: number, url: string, cau: [string, unknown[]][]) => chayTrongRequest('GET', () => {
      const xong = moNhoCau(url, [token], token, { uid, vai: 'zz86' }), n = khoNhoCau()!, cho = [...n.cho.values()].map((c) => `${c.sql}|${JSON.stringify(c.args)}`);
      for (const [sql, args] of cau) n.dung.set(`${sql}${JSON.stringify(args)}`, { sql, args } as any);
      xong(200);
      return cho.join(' ');
    }) as string;
    mo('p1', 7, '/api/zz86/901/xem', [['lop', [901]], ['mang', ['[901]']], ['toi', [7]], ['ngay', ['2026-08-21']], ['chu', ['x']], ['rieng', [555]], ['riengMang', ['[555,556]']], ['riengChu', ['mt:555']]]);
    const ra = mo('p1', 7, '/api/zz86/902/xem', []), khac = mo('p2', 8, '/api/zz86/903/xem', []);
    assert(ra === 'lop|[902] mang|["[902]"] toi|[7] ngay|["2026-08-21"] chu|["x"]', ra);
    assert(khac === '', `phiên khác: ${khac}`);
  });

  const env = { NHO_CAU: process.env.NHO_CAU, DOC_KET_NOI: process.env.DOC_KET_NOI };
  Object.assign(process.env, { NHO_CAU: '0', DOC_KET_NOI: '1' });
  const gia = await moTursoGia(tepDbDangDung());
  const mo = (cu = false): Database.Database => {
    const truoc = process.env.DOC_THANG;
    if (cu) process.env.DOC_THANG = '0'; else delete process.env.DOC_THANG;
    try { return dbMod.moKetNoiTurso(gia.url, 'gia'); } finally { if (truoc === undefined) delete process.env.DOC_THANG; else process.env.DOC_THANG = truoc; }
  };
  const [moi, cu] = [mo(), mo(true)];
  let thua: string[] = [];
  const app = createApp();
  const may = http.createServer((q, r) => { const end = r.end; r.end = function (this: any, ...a: any[]) { thua = cauTruocChuaDung(); return (end as any).apply(this, a); } as any; app(q as any, r as any); }).listen(0);
  const [log, canh] = [console.warn, console.error];
  try {
    await checkAsync('ĐỢT 86 (1) · `docTruoc` lồng trong hàm đang chạy thử: câu đầu của mọi hàm con đi chung lượt, kết quả như cũ; tắt được; hàm con lỗi không kéo hàm khác', async () => {
      const ten = (id: number) => (dbMod.db().prepare('SELECT full_name AS t FROM users WHERE id = ?').get(id) as any)?.t as string;
      const ids = (conn.prepare('SELECT id FROM users ORDER BY id LIMIT 5').all() as any[]).map((r) => r.id as number);
      const chay = async (long: boolean, loi = false) => {
        dbMod.datKetNoiChoPhepKiem(moi);
        await gia.dem();
        try {
          const ra = chayTrongRequest('GET', () => {
            const trong = () => { dbMod.docTruoc([() => ten(ids[0]), ...(loi ? [() => { throw new Error('hỏng'); }] : []), () => ten(ids[1]), () => ten(ids[2])], long); return ids.slice(0, 3).map(ten); };
            dbMod.docTruoc([trong, () => ten(ids[3])]);
            return [...trong(), ten(ids[3])];
          });
          const d = await gia.dem();
          return { ra: ra.join(), luot: d.dau.length, cau: d.cau.length };
        } finally { dbMod.datKetNoiChoPhepKiem(conn); }
      };
      await chay(true);   // mở kết nối
      const mau = ids.slice(0, 4).map((id) => mot('SELECT full_name AS t FROM users WHERE id = ?', id).t).join();
      const [a, b, c] = [await chay(true), await chay(false), await chay(true, true)];
      assert([a, b, c].every((x) => x.ra === mau && x.cau === 4), JSON.stringify([a, b, c]));
      assert(a.luot === 1 && c.luot === 1 && b.luot > 1, `lượt: lồng ${a.luot}, tắt ${b.luot}, có hàm lỗi ${c.luot}`);
    });

    const LOP = mot("SELECT id FROM classes WHERE code = 'MB FT 101'").id as number, CN = mot('SELECT branch_id AS b FROM classes WHERE id = ?', LOP).b as number;
    const vai = (k: string) => mot(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id AND u.status = 'active'
      WHERE r.key = ? AND ur.status = 'active' ORDER BY (ur.branch_id = ?) DESC, ur.id LIMIT 1`, k, CN)?.id as number | undefined;
    const day = (core: number) => mot("SELECT user_id AS id FROM teacher_assignments WHERE class_id = ? AND is_core = ? AND status = 'active' ORDER BY id LIMIT 1", LOP, core)?.id as number | undefined;
    const VAI = ([['GVCN', day(1), 'teacher'], ['GVBM', day(0), 'teacher'], ['Head', vai('manager'), 'manager'], ['TVV', vai('consultant'), 'consultant']] as [string, number | undefined, string][])
      .filter((v): v is [string, number, string] => !!v[1]).map(([ten, id, goc]) => [ten, phien(id, goc)] as const);
    const goi = async (c: Database.Database, token: string, url: string) => {
      conn.prepare("UPDATE moc_he_thong SET luc = ?, ngay = (SELECT value FROM demo_config WHERE key = 'demo_date') WHERE khoa LIKE 'quet:%'").run(new Date().toISOString());
      dbMod.datKetNoiChoPhepKiem(c);
      await gia.dem();
      try {
        const r = await fetch(`http://127.0.0.1:${(may.address() as any).port}/api${url}`, { headers: { cookie: `${SESSION_COOKIE}=${token}` } });
        const than = await r.text();
        return { ma: r.status, than, luot: (await gia.dem()).luot, thua };
      } finally { dbMod.datKetNoiChoPhepKiem(conn); }
    };
    console.warn = console.error = () => {};
    const SOS = (conn.prepare(`SELECT x.attempt_id AS id, MIN(v.id) AS bp FROM sos_coordination_actions x LEFT JOIN viec_bao_ph v ON v.phoi_hop_id = x.id WHERE x.attempt_id IS NOT NULL
      GROUP BY x.attempt_id ORDER BY COUNT(*) DESC, x.attempt_id LIMIT 4`).all() as { id: number; bp: number | null }[]);
    const BP = (conn.prepare('SELECT id FROM viec_bao_ph ORDER BY id LIMIT 6').all() as any[]).map((r) => r.id as number);
    const HV = (conn.prepare("SELECT student_id AS id FROM enrollments WHERE class_id = ? AND status = 'active' ORDER BY student_id LIMIT 3").all(LOP) as any[]).map((r) => r.id as number);
    const TRANG: [string, number, string[], string[]?][] = [
      ['Công việc', TRAN.myWork, ['/my-work']],
      ['Đã hoàn thành', TRAN.daXong, ['/my-work/da-xong?nhom=tat-ca']],
      ['tuyến SOS', TRAN.tuyenSos, SOS.map((x) => `/tuyen/phoi_hop/${x.id}`)],
      ['bình luận việc Trao đổi với PH', TRAN.binhLuan, BP.map((id) => `/binh-luan/bao_ph/${id}`)],
      ['hồ sơ HV', TRAN.hoSoHv, HV.map((id) => `/students/${id}`)],
    ];
    for (const [ten, tran, urls] of TRANG) {
      await checkAsync(`ĐỢT 86 (5) · ${ten}, bốn vai: nội dung như đường cũ, không quá ${tran} lượt mạng, câu gửi thừa không tăng`, async () => {
        const sai: string[] = [], luot: number[] = []; let ok = 0;
        await goi(moi, VAI[0][1], urls[0]);
        for (const [v, token] of VAI) for (const url of urls) {
          await goi(cu, token, url);   // bảng nhớ theo tiến trình đã ấm
          const a = await goi(cu, token, url), b = await goi(moi, token, url);
          if (a.ma === 200) { ok++; luot.push(b.luot); }
          if (a.ma !== b.ma || a.than !== b.than) sai.push(`${v} ${url}: khác đường cũ (${a.ma} · ${b.ma})`);
          if (b.luot > tran) sai.push(`${v} ${url}: ${b.luot} lượt`);
          for (const x of b.thua) sai.push(`${v} ${url} gửi thừa: ${x.replace(/\s+/g, ' ').slice(0, 100)}`);
        }
        log(`      đo ${ten}: ${ok} lần mở được, lượt ${luot.join(' ')}`);
        assert(ok >= 2 && !sai.length, `${ok} lần mở được · ${sai.slice(0, 12).join('\n      ')}`);
      });
    }
  } finally {
    console.warn = log; console.error = canh;
    for (const [k, v] of Object.entries(env)) if (v === undefined) delete process.env[k]; else process.env[k] = v;
    may.close(); may.closeAllConnections(); gia.dong();
  }

  /* ---------- đường ghi ---------- */
  const GV = conn.prepare(`SELECT ta.class_id AS lop, ta.user_id AS id FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id WHERE ta.status = 'active' AND c.status = 'active' ORDER BY ta.class_id, ta.id LIMIT 30`).all() as { lop: number; id: number }[];
  const ai = GV.map((g) => ({ ...g, phien: phien(g.id, 'teacher') }));
  const k = await moKhungGhiGop(t, 'dot86');
  try {
    let o: { ai: string; url: string; dot: string; phan: string; tc: string[]; em: number[] } | null = null;
    for (const g of ai) {
      const url = `/classes/${g.lop}/bao-cao-ph`, tr = JSON.parse((await k.goi(k.moi, { ai: g.phien, method: 'GET', url })).than), ph = (tr?.phan ?? []).filter((x: any) => x.cuaToi).at(-1);
      if (!tr?.dot || !ph || tr.em.length < 4) continue;
      o = { ai: g.phien, url, dot: tr.dot, phan: ph.khoa, tc: tieuChiPhan(boPhanBc(tr.lop.ct)!.find((x) => x.khoa === ph.khoa)!).map((x) => x.khoa), em: tr.em.map((e: any) => e.id) };
      break;
    }
    assert(o, 'dữ liệu mẫu không có ô Báo cáo PH nào');
    const x = o!;
    const than = (em: number, chu: string, them: object = {}) => ({ ai: x.ai, method: 'PUT', url: x.url, body: { dot: x.dot, phan: x.phan, studentId: em, muc: Object.fromEntries(x.tc.slice(0, 2).map((c) => [c, 'tot'])), chu, ...them } });
    const so = () => (k.moi.tep.prepare("SELECT so FROM moc_he_thong WHERE khoa = 'so-viec'").get() as any)?.so as number;
    const MOC = /^\s*UPDATE moc_he_thong SET so = CASE/;

    await checkAsync('ĐỢT 86 (3) · tự lưu Báo cáo PH gõ liền tay: không quá 4 lượt mạng, lịch sử và mọi bảng như `GHI_GOP=0`; người khác vừa sửa → 409, chữ họ còn nguyên', async () => {
      const luot: number[] = []; let vet = '';
      const r = await k.chayDoi(async (lam) => {
        await lam(than(x.em[0], 'Nghe', { suaLuc: null }));
        await lam(than(x.em[0], 'Nghe ổn'));
      });
      /* Gõ liền tay trên một bản (hai bản xen nhau thì lần mở trước là của bản kia), rồi bản kia lưu đúng chuỗi đó để so bảng. */
      for (const b of [k.moi, k.cu]) for (const chu of ['Nghe ổn hơn', 'Nghe ổn hơn trước', 'Nghe ổn hơn trước nhiều']) {
        const a = await k.goi(b, than(x.em[0], chu));
        assert(a.ma === 200, `${a.ma} ${a.than}`);
        if (b === k.moi) { luot.push(a.luot); vet = k.vet(a); }
      }
      for (const b of [k.moi, k.cu]) b.tep.prepare("UPDATE bao_cao_ph SET chu = 'Chữ người khác', sua_luc = '2026-08-21T09:00:00.000Z' WHERE dot = ? AND student_id = ? AND phan = ?").run(x.dot, x.em[0], x.phan);
      const r2 = await k.chayDoi(async (lam) => { await lam(than(x.em[0], 'Đè', { suaLuc: '2026-08-21T08:00:00.000Z' })); });
      const con = (k.moi.tep.prepare('SELECT chu FROM bao_cao_ph WHERE dot = ? AND student_id = ? AND phan = ?').get(x.dot, x.em[0], x.phan) as any)?.chu;
      console.log(`      đo lượt tự lưu: ${luot.join(' ')}`);
      assert(!r.sai.length && !r2.sai.length && r2.ma[409] === 1 && con === 'Chữ người khác', `${JSON.stringify([r.ma, r2.ma])} ${con} ${[...r.sai, ...r2.sai].join(' · ')}`);
      assert(Math.max(...luot.slice(1)) <= 4, `${luot.join(' ')} lượt\n${vet}`);
    });

    await checkAsync('ĐỢT 86 (4) · câu lùi mốc quét đi cùng lượt `COMMIT`, chạy đúng một lần; giao dịch bị cuộn thì không chạy; câu đó không tới được thì chạy lại lúc trả lời, lần lưu vẫn là đã lưu', async () => {
      const chot = LuongGop.prototype.chot, kem: boolean[] = [];
      /* `khungGhiGop` bỏ lượt của câu mốc khỏi `dau`, nên xem thẳng giao dịch: câu có đi cùng `COMMIT` và đã chạy không. */
      LuongGop.prototype.chot = function (sql, sau) { const r = chot.call(this, sql, sau); kem.push(!!sau && MOC.test(sau.sql) && r); return r; };
      try {
        await new Promise((ok) => setTimeout(ok, 50));
        const s0 = so(), a = await k.goi(k.moi, than(x.em[1], 'Một lần'));
        await new Promise((ok) => setTimeout(ok, 80));
        assert(a.ma === 200 && so() === s0 + 1 && kem.length === 1 && kem[0], `mã ${a.ma}, số ${s0} → ${so()}, đi cùng COMMIT: ${kem}`);
      } finally { LuongGop.prototype.chot = chot; }
      /* Cuộn cả giao dịch: 409, 400 không tăng số. */
      const s1 = so(), b = await k.goi(k.moi, than(x.em[1], 'Sai bản', { suaLuc: null }));
      await new Promise((ok) => setTimeout(ok, 80));
      assert(b.ma === 409 && so() === s1, `bị chặn: ${b.ma}, số ${s1} → ${so()}`);
      /* Câu sau COMMIT không chạy được (khoá bận): lần lưu vẫn xong, lúc trả lời chạy lại. */
      LuongGop.prototype.chot = function (sql, sau) { return chot.call(this, sql, sau && { sql: 'UPDATE zz_khong_co SET a = 1', args: [] }); };
      const loi = console.warn; console.warn = () => {};
      try {
        const s2 = so(), c = await k.goi(k.moi, than(x.em[1], 'Hai lần'));
        for (let n = 0; n < 40 && so() === s2; n++) await new Promise((ok) => setTimeout(ok, 25));
        const chu = (k.moi.tep.prepare('SELECT chu FROM bao_cao_ph WHERE dot = ? AND student_id = ? AND phan = ?').get(x.dot, x.em[1], x.phan) as any)?.chu;
        assert(c.ma === 200 && chu === 'Hai lần' && so() === s2 + 1, `câu sau COMMIT hỏng: ${c.ma} ${chu}, số ${s2} → ${so()}`);
      } finally { LuongGop.prototype.chot = chot; console.warn = loi; }
    });
  } finally { k.dong(); }
}
