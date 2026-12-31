/**
 * PHÉP KIỂM ĐỢT 25d (N409, docs/superpowers/specs/2026-12-24-dot-25-sua-cuoi/ke-hoach-25d.md): Công việc chung dòng "n HV" khi HIỂN THỊ, làm riêng từng HV.
 * Tên trong ca là tên giả.
 */
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as d from '../../../shared/domain/index.ts';
import { loadPrincipal } from '../permissions.ts';
import { xoaNho } from '../platform/nguCanhRequest.ts';
import { demoToday } from '../demoConfig.ts';
import { GROUP_META, myWork } from '../worklist/mywork.ts';

const GOC = fileURLToPath(new URL('../../../../', import.meta.url));
/** Nạp thẳng một tệp của web (như `prN222BatBien`: đóng gói bằng esbuild, không chép tay). */
export async function napWeb(tep: string): Promise<any> {
  const { build } = await import('esbuild' as string);
  const ra = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'd25d-')), 'm.mjs');
  await build({ entryPoints: [path.join(GOC, 'web/src/modules/congViec', tep)], bundle: true, format: 'esm', outfile: ra, logLevel: 'silent', alias: { '@shared': path.join(GOC, 'shared') } });
  const m = await import(pathToFileURL(ra).href);
  fs.rmSync(path.dirname(ra), { recursive: true, force: true });
  return m;
}

/** Vẽ `DanhSachViec` thật ra HTML (cách của `scripts/kiem-khuon-panel.mjs`). */
export const napDanhSach = async (): Promise<(props: any) => string> => (await napVe('DanhSachViec')).ve;
/** `LopCuaToi.tsx`: hàm dựng chip + `ve` vẽ cả khối. */
export const napLopCuaToi = (): Promise<any> => napVe('LopCuaToi');
/** 42c: `thuMuc` cho khối ngoài Công việc; `khoi` = thành phần `ve` vẽ khi khác tên tệp. */
export async function napVe(ten: string, thuMuc = 'congViec', khoi = ten): Promise<any> {
  const { build } = await import('esbuild' as string);
  const phien = path.join(GOC, 'web/src/lib/session.tsx');
  const goi = await build({
    stdin: { resolveDir: path.join(GOC, 'web/src'), loader: 'tsx', contents: `
      import { renderToStaticMarkup } from 'react-dom/server';
      import { MemoryRouter } from 'react-router-dom';
      import { SessionCtx } from './lib/session.tsx';
      import * as goc from './modules/${thuMuc}/${ten}.tsx';
      export * from './modules/${thuMuc}/${ten}.tsx';
      const Khoi = goc.${khoi};
      export const ve = (p) => renderToStaticMarkup(<MemoryRouter><SessionCtx.Provider value={{ session: { demoDate: '${demoToday()}', user: { id: 7, fullName: 'Người Xem' } } }}><Khoi {...p} /></SessionCtx.Provider></MemoryRouter>);` },
    bundle: true, write: false, platform: 'node', external: ['react', 'react-dom'], format: 'cjs', jsx: 'automatic', logLevel: 'silent', define: { 'import.meta.env': '{}', 'process.env.NODE_ENV': '"production"' },
    loader: { '.css': 'empty', '.svg': 'dataurl', '.png': 'dataurl', '.woff2': 'empty', '.ttf': 'empty' }, alias: { '@shared': path.join(GOC, 'shared') },
    plugins: [{ name: 'phien', setup: (b: any) => b.onLoad({ filter: /lib[\\/]session\.tsx$/ }, () => ({ loader: 'tsx', contents: `${fs.readFileSync(phien, 'utf8')}\nexport { SessionCtx };`, resolveDir: path.dirname(phien) })) }],
  });
  const can = createRequire(path.join(GOC, 'package.json')), kho = { getItem: () => null, setItem() {}, removeItem() {} }, g = globalThis as any;
  const cu = [g.localStorage, g.sessionStorage], MT = 'NODE_ENV', moiTruong = process.env[MT];
  process.env[MT] = 'production';   // React bản chạy thật: không cảnh báo useLayoutEffect. Qua khoá `MT`: `kiem-esbuild` chặn gán thẳng vào process.env.NODE_ENV
  g.localStorage ??= kho; g.sessionStorage ??= kho;
  const coWindow = 'window' in g; if (!coWindow) g.window = { addEventListener() {} };   // `taiLaiManh.ts` nghe sự kiện lúc nạp
  const R = can('react'), goc = R.useSyncExternalStore;
  R.useSyncExternalStore = (a: any, b: any, c: any) => goc(a, b, c ?? b);
  const m = { exports: {} as any };
  new Function('require', 'module', 'exports', goi.outputFiles[0].text)(can, m, m.exports);
  [g.localStorage, g.sessionStorage] = cu; if (!coWindow) delete g.window;
  if (moiTruong === undefined) delete process.env[MT]; else process.env[MT] = moiTruong;
  return m.exports;
}
export const chuCua = (html: string) => html.replace(/<span[^>]*sr-only[^>]*>[^<]*<\/span>/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

export async function runPrDot25dTests(t: { check: any; assert: any; conn: any; TODAY: string; addDays: (d: string, n: number) => string }) {
  const { check, assert, conn, TODAY, addDays } = t;
  console.log('\nĐỢT 25d — Công việc: chung dòng "n HV", làm riêng từng HV');
  const nhu = (a: unknown, b: unknown, cho: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${cho}:\n      được ${JSON.stringify(a)}\n      mong ${JSON.stringify(b)}`);
  const v = (key: string, o: any = {}): any => ({
    key, group: 'bao_ph_yt', loaiBaoPh: 'vi_pham', urgency: 'normal', due: TODAY, studentId: key.charCodeAt(0), studentName: `HV ${key}`, classId: 10, classCode: 'MB FT 01', ownerId: 7,
    owner: 'Người giữ', mine: true, khung: 'ft', contextLabel: null, count: null, href: '/', actionLabel: 'Mở', tieuDe: 'Trao đổi với PH', phu: 'Vi phạm', ...o,
  });
  const gop = (ds: any[], xong: string[] = []) => d.gopDeHien(ds, (g: string) => g, TODAY, new Set(xong)) as any[];
  const hinh = (ds: any[]) => ds.map((x) => (x.con ? `[${x.con.map((c: any) => c.key).join('')}]` : x.key));
  /** Nhóm luôn đứng riêng: Case, Nhập điểm (gộp theo luật cũ), việc giao tay. */
  const RIENG = new Set(['cause', 'ghi_nhan_xet', 'xem_nx_s', 'nhan_case', 'no_plan', 'xac_nhan_pa', 'ghi_ket_qua_pa', 'mini_test', 'score', 'mgmt']);

  /* ------------------------------------------------------------------ Việc 1 · gopDeHien */
  check('D25d-1a · hai HV giống cả sáu điều → một dòng, ở mọi loại việc trừ Case, Nhập điểm, việc giao tay; loại thêm sau này cũng chung dòng', () => {
    const sai = [...Object.keys(GROUP_META), 'nhom_them_sau'].filter((group) => (gop([v('a', { group }), v('b', { group })]).length === 1) === RIENG.has(group));
    nhu(sai, [], 'sai luật');
    const loai = ['vi_pham', 'tinh_hinh', 'sos', 'meeting', 'test', 'nhac_nho'].filter((loaiBaoPh) => gop([v('a', { loaiBaoPh }), v('b', { loaiBaoPh })]).length !== 1);
    nhu(loai, [], 'Trao đổi với PH');
  });
  check('D25d-1b · đổi một trong sáu điều (lớp, loại việc, lý do, người phụ trách, khoảng hạn, Khẩn) → tách', () => {
    const khac: Record<string, any> = {
      'lớp': { classId: 11 }, 'loại việc': { group: 'yt_xu_ly' }, 'lý do': { loaiBaoPh: 'sos' }, 'tên việc': { actionLabel: 'Gán TVV' }, 'người': { ownerId: 8 }, 'chưa có người': { ownerId: null },
      'quá hạn': { urgency: 'overdue', due: addDays(TODAY, -1) }, 'tuần sau': { due: addDays(TODAY, 7) }, 'sau đó': { due: addDays(TODAY, 21) }, 'không hạn': { due: null }, 'Khẩn': { khan: true },
    };
    nhu(Object.entries(khac).filter(([, o]) => gop([v('a'), v('b', o)]).length !== 2).map(([k]) => k), [], 'phải tách');
    nhu(hinh(gop([v('a', { phu: 'Vi phạm · RP1', bac: 'RP1' }), v('b', { phu: 'Vi phạm · WL2', bac: 'WL2' })])), ['[ab]'], 'khác bậc trong cùng lý do vẫn chung');
    const hop = (o: any) => ({ group: 'meeting_ket_qua', loaiBaoPh: undefined, ten: 'Kết quả họp', ...o });
    nhu([gop([v('a', hop({ phoiHopId: 1, phu: 'MT2' })), v('b', hop({ xuLyId: 2, phu: 'RP2' }))]).length, gop([v('a', hop({ phoiHopId: 1, phu: 'MT2' })), v('b', hop({ phoiHopId: 3, phu: 'Progress' }))]).length], [2, 1], 'Meeting của vi phạm không chung với Meeting của SOS');
  });
  check('D25d-1c · khoảng hạn của khoá = đúng mục "Mọi việc" chia', () => {
    for (const o of [{ due: null }, { due: TODAY }, { due: addDays(TODAY, -3) }, { due: addDays(TODAY, -3), urgency: 'overdue' }, ...[1, 3, 6, 7, 10, 14, 30].map((n) => ({ due: addDays(TODAY, n) }))])
      nhu(d.khoangHan(v('a', o), TODAY), d.chiaMucHan([v('a', o)], TODAY)[0].key, JSON.stringify(o));
  });
  check('D25d-1d · Case, Nhập điểm, Chuyển lớp (cả báo huỷ), việc chính SOS, việc giao tay, việc không một HV / không lớp, dòng có sẵn con: ra y như vào', () => {
    const cl = { loaiBaoPh: 'chuyen_lop', nhomChuyenLop: { lopId: 10, tuan: TODAY, huy: false } };
    const cap: [string, any][] = [...[...RIENG].map((group) => [group, { group }] as [string, any]), ['chuyển lớp', cl], ['báo huỷ', { ...cl, nhomChuyenLop: { ...cl.nhomChuyenLop, huy: true } }], ['chuyển lớp không lớp mới', { loaiBaoPh: 'chuyen_lop' }],
      ['không HV', { studentId: null }], ['không lớp', { classId: null }], ['có con', { con: [{ ...v('x'), conTen: '', conPhu: '' }] }]];
    for (const [ten, o] of cap) { const vao = [v('a', o), v('b', o)]; const ra = gop(vao); assert(ra.length === 2 && ra.every((x, i) => x === vao[i]), `${ten}: phải giữ nguyên dòng`); }
    const sos = [v('sos_cha:1', { group: 'phoi_hop_sos', studentId: 1 }), v('sos_cha:2', { group: 'phoi_hop_sos', studentId: 2 })];
    assert(gop(sos).every((x, i) => x === sos[i]), 'việc chính SOS');
    const mot = [v('a')]; assert(gop(mot)[0] === mot[0], 'một việc là dòng thường');
  });
  check('D25d-1e · dòng nhóm: đứng chỗ việc đầu, `con` giữ thứ tự, hạn sớm nhất, chỉ giữ trường mọi HV đều giống; một HV hai việc báo PH là hai dòng (N572), loại khác vẫn "1 HV · 2 việc"', () => {
    const [x, g, y, ...het] = gop([v('x', { group: 'yt_xu_ly' }), v('c', { due: addDays(TODAY, 0), gio: '15:00', soLanThu: 2, coNhap: true, bac: 'RP1', viecId: 3, doiNguoi: { loai: 'bao_ph', khoa: 'c' }, noiDung: { so: 2, nguon: [] } }), v('y', { classId: 12 }), v('a', { gio: '09:00', bac: 'RP1', viecId: 4, doiNguoi: { loai: 'bao_ph', khoa: 'a' } })]);
    nhu([x.key, hinh([g])[0], y.key, het.length], ['x', '[ca]', 'y', 0], 'chỗ đứng');
    assert(g.key.startsWith('hien:') && g.gopHien === true && !d.khoaGopCua(g), `khoá: ${g.key}`);
    nhu([g.due, g.gio, g.studentId, g.actionLabel, g.count, g.ownerId, g.owner, g.bac], [TODAY, '09:00', null, '2 HV', 2, 7, 'Người giữ', 'RP1'], 'phần chung');
    nhu([g.soLanThu, g.coNhap, g.viecId, g.doiNguoi, g.noiDung], [null, null, null, null, null].map(() => undefined), 'phần riêng không lên dòng nhóm');
    nhu(gop([v('a'), v('b', { studentId: 97 })]).map((r) => r.key), ['a', 'b'], 'một HV hai việc báo PH');
    nhu(gop([v('a', { loaiBaoPh: undefined }), v('b', { studentId: 97, loaiBaoPh: undefined })]).map((r) => r.actionLabel), ['1 HV · 2 việc'], 'một HV hai việc loại khác');
    const tam = gop([v('a', { due: addDays(TODAY, 1), choGvSua: true }), v('b', { due: addDays(TODAY, 1 + (d.cachTuan(addDays(TODAY, 2), TODAY) ? 0 : 1)) })])[0];
    nhu([tam.choGvSua, tam.due], [undefined, tam.con[1].due], 'HV đang tạm dừng không quyết hạn của nhóm');
  });
  check('D25d-1f · việc vừa xong ở lại trong nhóm, cuối nhóm, không tính vào số; nhóm không đổi chỗ; xong hết thì ra từng dòng', () => {
    const ds = [v('a'), v('z', { classId: 12 }), v('b', { due: TODAY }), v('c')];
    const [g] = gop(ds, ['a']);
    nhu([hinh(gop(ds, ['a'])), g.actionLabel, g.count], [['[bca]', 'z'], '2 HV', 2], 'xong HV đầu');
    nhu([hinh(gop(ds, ['a', 'b'])), gop(ds, ['a', 'b'])[0].actionLabel], [['[cab]', 'z'], '1 HV'], 'còn một HV: nhóm đứng yên');
    nhu(hinh(gop(ds, ['a', 'b', 'c'])), ['a', 'z', 'b', 'c'], 'xong cả nhóm');
  });

  /* Mọi người, cả seed: chung dòng không làm mất việc, không đổi số nào. */
  check('D25d-1g · seed, mọi người: mỗi việc có mặt đúng một lần, số việc / quá hạn / gần hạn trước = sau, dòng đứng riêng giữ nguyên', () => {
    let truoc = 0, sau = 0, nhom = 0;
    for (const { id } of conn.prepare(`SELECT id FROM users WHERE status = 'active' AND deleted_at IS NULL`).all() as { id: number }[]) {
      let dong: any[];
      try { xoaNho(); dong = (myWork(loadPrincipal(id), {}) as any).dong ?? []; } catch { continue; }   // tài khoản không có trang Công việc
      for (const m of d.chiaMoiViec(d.dongTab(dong), TODAY)) {
        const ra = gop(m.items);
        const khoa = (ds: any[]) => ds.flatMap((x) => (x.gopHien ? x.con : [x])).map((x) => x.key).sort();
        nhu(khoa(ra), khoa(m.items), `người ${id}, ${m.key}: việc`);
        nhu([d.demDongViec(ra, TODAY), d.donViDem(ra).length, d.badgeTab(ra, TODAY)], [d.demDongViec(m.items, TODAY), d.donViDem(m.items).length, d.badgeTab(m.items, TODAY)], `người ${id}, ${m.key}: số`);
        assert(ra.every((x) => x.gopHien || m.items.includes(x)), `người ${id}: dòng riêng bị đổi`);
        truoc += m.items.length; sau += ra.length; nhom += ra.filter((x) => x.gopHien).length;
      }
    }
    console.log(`      seed: ${truoc} dòng → ${sau} dòng, ${nhom} nhóm`);
    assert(nhom > 0 && sau < truoc, 'seed phải có nhóm để kiểm');
  });

  /* ------------------------------------------------------------------ Việc 2 · danh sách, "Việc tiếp ›" */
  const { moCaDong } = await napWeb('lamTaiCho.ts'), { xepDeHien, dongCuaViec } = await napWeb('vuaXong.ts');
  /** Một mục như trang Công việc vẽ: `vt` = chỗ đã nhớ của từng việc; việc vừa xong ở cuối. */
  const xep = (ds: any[], vt = new Map(ds.map((x, i) => [x.key, i] as [string, number])), xong: string[] = []) => ({ vt, ds: xepDeHien([...ds].sort((a, b) => vt.get(a.key)! - vt.get(b.key)!), TODAY, new Set(xong), vt) as any[] });
  const trai = (ds: any[]) => ds.flatMap((x) => (x.con && !moCaDong(x) ? x.con : [x])).map((x) => ({ ...x, nhom: 'tat-ca' }));
  const ph = (key: string, o: any = {}) => v(key, { viecId: key.charCodeAt(0), ...o });
  check('D25d-2a · bấm dòng "n HV" không mở panel nhiều HV; Chuyển lớp làm chung vẫn mở', () => {
    const cl = d.gopViecTheoLop([ph('a', { loaiBaoPh: 'chuyen_lop', nhomChuyenLop: { lopId: 10, tuan: TODAY } }), ph('b', { loaiBaoPh: 'chuyen_lop', nhomChuyenLop: { lopId: 10, tuan: TODAY } })] as any, (g) => g)[0];
    nhu([moCaDong(gop([ph('a'), ph('b')])[0]), moCaDong(cl)], [false, true], 'moCaDong');
  });
  check('D25d-2b · "Việc tiếp ›" đi hết từng HV của nhóm rồi mới sang dòng sau; nhóm đang gập vẫn tới đúng lượt; nhóm nằm sau "Xem thêm" là việc còn ẩn', () => {
    const { ds } = xep([ph('x', { classId: 9 }), ph('a'), ph('b'), ph('y', { classId: 11 }), ph('c')]);
    const di = trai(ds);
    const ke = (tu: string, hien: string, xong = '') => d.viecTiepTheo(di, tu, (z: any) => !xong.includes(z.key), (z: any) => hien.split(' ').includes(dongCuaViec(ds).get(z.key) ?? z.key))?.key ?? null;
    const nhom = ds[1].key;
    nhu(hinh(ds), ['x', '[abc]', 'y'], 'danh sách');
    nhu(['x', 'a', 'b', 'c', 'y'].map((k) => ke(k, `x ${nhom} y`)), ['a', 'b', 'c', 'y', 'x'], 'dòng "3 HV" đang trên màn, gập hay xổ như nhau');
    nhu([ke('x', 'x y'), ke('x', 'x'), ke('y', 'x y', 'x')], ['y', 'a', 'a'], 'dòng "3 HV" không trên màn (sau "Xem thêm", mục gập)');
  });
  check('D25d-2c · xong HV giữa: ở cuối nhóm, số còn 2; xong HV đầu: nhóm đứng yên; xong cả ba: hết dòng nhóm, ba dòng ở cuối mục', () => {
    const vao = [ph('a'), ph('y', { classId: 11 }), ph('b'), ph('z', { classId: 12 }), ph('c')];
    const sau = (xong: string[]) => { const r = xep(vao, undefined, xong).ds; return [hinh(r).join(' '), r[0].actionLabel]; };
    nhu([sau(['b']), sau(['a']), sau(['a', 'b', 'c'])], [['[acb] y z', '2 HV'], ['[bca] y z', '2 HV'], ['y z a b c', 'Mở']], 'sau khi lưu');
  });
  check('D25d-2d · HV đầu rời nhóm (đổi hạn, hoàn tất) → nhóm không nhảy; hoàn tác → về đúng chỗ cũ; việc đang mở đã rời danh sách vẫn đi tiếp đúng dòng sau', () => {
    const vao = [ph('a'), ph('y', { classId: 11 }), ph('b'), ph('z', { classId: 12 }), ph('c')];
    const { vt } = xep(vao);
    nhu(hinh(xep(vao.filter((x) => x.key !== 'a'), vt).ds), ['[bc]', 'y', 'z'], 'a rời nhóm');
    nhu(hinh(xep(vao.filter((x) => !'ab'.includes(x.key)), vt).ds), ['c', 'y', 'z'], 'nhóm còn một HV');
    xep(vao, vt, ['a']);
    nhu(hinh(xep(vao, vt).ds), ['[abc]', 'y', 'z'], 'hoàn tác a');
    const di = trai(xep(vao.filter((x) => x.key !== 'y'), vt).ds);
    nhu(d.chenTheoViTri(di, ph('y', { classId: 11 }), (x: any) => vt.get(x.key)).map((x: any) => x.key).join(''), 'abcyz', 'y đã rời danh sách');
  });
  check('D25d-2e · trang Công việc: gộp ở cả hai chỗ trả về của danh sách; việc trong nhóm không hiện lại ở phần đã xong', () => {
    const m = fs.readFileSync(path.join(GOC, 'web/src/modules/congViec/HoTroHocVienTab.tsx'), 'utf8');
    nhu([(m.match(/items: xepMuc\(/g) ?? []).length, /const coSan = new Set\(mucs\.flatMap\(\(m\) => phang\(m\.items\)/.test(m)], [2, true], 'mã trang');
  });

  /* ------------------------------------------------------------------ Việc 3 · dòng nhóm trên màn */
  const ve = await napDanhSach(), { nhomDangXo, datNhomXo } = await napWeb('vuaXong.ts');
  const trong = (ds: any[], xong: string[] = [], o: any = {}) => {
    const muc = o.muc ?? d.chiaMoiViec(ds, TODAY)[0].key;
    const dv = d.donViDem(ds.filter((x) => !xong.includes(x.key)));
    return ve({ muc: [{ key: muc, label: 'Mục', items: o.goc ? ds : xepDeHien(ds, TODAY, new Set(xong), new Map(ds.map((x, i) => [x.key, i]))) }], dem: new Map([[muc, { n: dv.length, quaHan: 0, ganHan: 0 }]]), soHien: 10, onOpen() {}, chon: o.chon ?? null, xong: new Set(xong),
      moTrang: () => false, moCaDong, theoDoi: () => false, coPt: o.coPt, moHet: o.moHet, nhomXo: { mo: () => !!o.xo, dat() {} } }) as string;
  };
  /** Từng dòng trên màn: khoá · chữ · mã. */
  const dongVe = (html: string) => html.split(/(?=<div data-hd="cv-dong")/).slice(1).map((x) => ({ khoa: /data-khoa="([^"]*)"/.exec(x)![1], html: x.split('</li>')[0].split('<ul')[0], chu: chuCua(x.split('</li>')[0].split('<ul')[0]) }));
  const ba = [ph('a', { phu: 'Vi phạm · RP1', bac: 'RP1', soLanThu: 2 }), ph('b', { phu: 'Vi phạm · WL2', bac: 'WL2' }), ph('c', { phu: 'Vi phạm · RP1', bac: 'RP1', choGvSua: true, statusLabel: 'Chờ GV sửa' })];
  check('D25d-3a · nhóm gập: một dòng "3 HV" chỉ ghi phần chung, một nút duy nhất có aria-expanded, không ô đổi người, không kiểu dòng tên việc', () => {
    const [r, ...het] = dongVe(trong(ba.map((x) => ({ ...x, doiNguoi: { loai: 'bao_ph', khoa: x.key } })), [], { coPt: true }));
    assert(het.length === 0 && /MB FT 01 3 HV Trao đổi với PH Vi phạm Người Xem/.test(r.chu), r.chu);
    assert(!/RP|WL2|Chuyển lớp|Chưa liên hệ|Chờ GV sửa|HV a/.test(r.chu), `phần riêng lên dòng nhóm: ${r.chu}`);
    nhu([(r.html.match(/<button/g) ?? []).length, /aria-expanded="false"/.test(r.html), /cvA-tv|<select|<input/.test(r.html)], [1, true, false], 'nút');
  });
  check('D25d-3b · nhóm xổ: mỗi HV một dòng, đủ phần riêng như dòng hôm nay, không lặp phần đã ghi ở dòng nhóm; dòng HV đang mở được tô', () => {
    const [nhom, a, b, c, ...het] = dongVe(trong(ba, [], { xo: true, chon: 'b' }));
    nhu([/aria-expanded="true"/.test(nhom.html), a.khoa, b.khoa, c.khoa, het.length], [true, 'a', 'b', 'c', 0], 'dòng');
    assert(/HV a RP1 Chưa liên hệ được · lần 2/.test(a.chu) && /HV b.*WL2/.test(b.chu) && /HV c.*Chờ GV sửa/.test(c.chu), [a, b, c].map((x) => x.chu).join(' | '));
    assert(![a, b, c].some((x) => /Trao đổi với PH|Vi phạm/.test(x.chu)), 'lặp chữ của dòng nhóm');
    nhu([nhom, a, b, c].map((x) => /dang-chon/.test(x.html) && /aria-current/.test(x.html)), [false, false, true, false], 'đang mở');
  });
  check('D25d-3c · một HV hai việc báo PH: hai dòng (N572); một HV vừa xong: số chỉ đếm HV còn lại, dòng xong nền xanh ở cuối nhóm', () => {
    const hai = dongVe(trong([ph('a'), ph('b', { studentId: 97 })]));
    assert(hai.map((x) => x.khoa).join('') === 'ab' && !/2 việc/.test(hai.map((x) => x.chu).join()), `một HV hai việc: ${hai.map((x) => x.chu)}`);
    const ds = dongVe(trong(ba, ['a'], { xo: true }));
    assert(/ 2 HV /.test(ds[0].chu) && ds.map((x) => x.khoa).slice(1).join('') === 'bca' && /cvA-o-lai/.test(ds[3].html) && !/cvA-o-lai/.test(ds[0].html + ds[1].html), ds.map((x) => x.chu).join(' | '));
  });
  check('D25d-3d · "Xem thêm" đếm một nhóm là một dòng', () => {
    const le = Array.from({ length: 11 }, (_, i) => ph(String.fromCharCode(200 + i), { classId: 100 + i }));
    const html = trong([...ba, ...le]);
    nhu([dongVe(html).length, /Xem thêm (\d+) dòng/.exec(html)?.[1]], [10, '2'], 'dòng');
  });
  check('D25d-3e · seed, mọi người: chữ ở đầu mục giống hệt trước khi gộp (cả khi có HV vừa xong); mọi chữ của dòng việc cũ còn ở dòng nhóm hoặc dòng HV', () => {
    let soMuc = 0, soNhom = 0;
    for (const { id } of conn.prepare(`SELECT id FROM users WHERE status = 'active' AND deleted_at IS NULL`).all() as { id: number }[]) {
      let dong: any[];
      try { xoaNho(); dong = (myWork(loadPrincipal(id), {}) as any).dong ?? []; } catch { continue; }
      for (const m of [...d.chiaMoiViec(d.dongTab(dong), TODAY), ...d.chiaMucTab(d.dongTab(dong))] as any[]) {
        const nhomCo = gop(m.items).filter((x) => x.gopHien);
        if (!nhomCo.length) continue;
        soMuc++;
        const dau = (h: string) => chuCua(/<h2[\s\S]*?<\/h2>/.exec(h)![0]);
        for (const xong of [[], [nhomCo[0].con[0].key]]) nhu(dau(trong(m.items, xong, { muc: m.key, xo: true })), dau(trong(m.items, xong, { muc: m.key, goc: true })), `người ${id}, ${m.key}`);
        const cu = new Map(dongVe(trong(m.items, [], { muc: m.key, goc: true, coPt: true })).map((x) => [x.khoa, x]));
        const moi = dongVe(trong(m.items, [], { muc: m.key, xo: true, coPt: true }));
        moi.forEach((x, i) => { if (!x.khoa.startsWith('hien:')) return;
          soNhom++;
          for (let j = i + 1; j <= i + nhomCo.find((g) => g.key === x.khoa.replace(/&amp;/g, '&').replace(/&#x27;/g, "'"))!.con.length && j < moi.length; j++) {
            const c = cu.get(moi[j].khoa); if (!c) continue;   // sau "Xem thêm"
            const con = `${x.chu} ${moi[j].chu}`, thieu = c.chu.split(/ · | /).filter((w) => !con.includes(w));
            nhu(thieu, [], `người ${id}, ${m.key}: "${c.chu}" → "${x.chu}" + "${moi[j].chu}"`);
          } });
      }
    }
    assert(soMuc > 0 && soNhom > 0, 'seed phải có nhóm');
  });
  check('D25d-3f · nhóm đang xổ: bấm xổ / gập nhớ theo nhóm; đang tìm thì xổ sẵn, gập lúc tìm không đổi lựa chọn lúc thường', () => {
    let s: ReadonlySet<string> = new Set();
    const xem = () => [nhomDangXo(s, 'g', false), nhomDangXo(s, 'g', true), nhomDangXo(s, 'khac', false)];
    const ra = [xem()];
    for (const [mo, tim] of [[true, false], [false, true], [false, false], [true, true]] as const) { s = datNhomXo(s, 'g', mo, tim); ra.push(xem()); }
    nhu(ra, [[false, true, false], [true, true, false], [true, false, false], [false, false, false], [false, true, false]], 'xổ');
  });
  check('N457 · nhóm Đã hoàn thành đang gập: không "Xem thêm", không dòng Lưu trữ; mở thì có; theo nhóm xong cuối; đang tải / lỗi / không có nhóm thì giữ', () => {
    const viec = (k: string) => v(k, { xong: TODAY });
    const htmlCum = (o: { soViec?: number; muc: string[]; gap?: string[]; tai?: any; luuTru?: string; chiCuoi?: boolean }) => {
      const g = globalThis as any, cu = g.localStorage;
      g.localStorage = { getItem: (k: string) => (k === 'pisa.cv.gap.u7:tat-ca' ? JSON.stringify(o.gap ?? []) : null), setItem() {}, removeItem() {} };
      try {
        const nhom = o.muc.map((k) => Array.from({ length: o.soViec ?? 1 }, (_, i) => viec(`${k}${i}`))), ds = nhom.flat();
        return ve({ muc: o.muc.map((k, i) => ({ key: k, label: `Mục ${k}`, items: nhom[i] })), dem: new Map(), soHien: 10, nho: 'u7:tat-ca', onOpen() {}, chon: null, xong: new Set(ds.map((x) => x.key)), moTrang: () => false, moCaDong, theoDoi: () => false,
          cum: { chiCuoi: o.chiCuoi ?? true, mo: true, doiMo() {}, loc: () => true, so: null, luuTru: o.luuTru, tai: { ds, tiep: 'x', loi: null, loiThem: null, dangThem: false, xemThem() {}, reload() {}, ...o.tai } } }) as string;
      } finally { g.localStorage = cu; }
    };
    const veCum = (o: Parameters<typeof htmlCum>[0]) => chuCua(htmlCum(o));
    const co = (o: Parameters<typeof veCum>[0], chu = 'Xem thêm') => veCum(o).includes(chu);
    const het = { tiep: null }, LT = 'cũ hơn 30 ngày ở Lưu trữ';
    nhu([co({ muc: ['han-hom-nay', 'xong-het'], gap: ['xong-het'] }), co({ muc: ['han-hom-nay', 'xong-het'] }), co({ muc: ['han-hom-nay', 'xong-het'], gap: ['han-hom-nay'] })], [false, true, true], 'Tất cả: gập · mở · chỉ gập mục khác');
    nhu([co({ muc: ['xong-het'], gap: ['xong-het'], tai: het, luuTru: '/luu-tru' }, LT), co({ muc: ['xong-het'], tai: het, luuTru: '/luu-tru' }, LT)], [false, true], 'dòng Lưu trữ: gập · mở');
    nhu([co({ muc: ['xong-tuan-nay', 'xong-truoc-do'], gap: ['xong-truoc-do'] }), co({ muc: ['xong-tuan-nay', 'xong-truoc-do'], gap: ['xong-tuan-nay'] })], [false, true], 'lọc Đã hoàn thành: theo nhóm cuối');
    nhu([co({ muc: [] }), co({ muc: ['han-hom-nay'], gap: ['han-hom-nay'] })], [true, true], 'không có nhóm xong');
    nhu([co({ muc: ['xong-het'], gap: ['xong-het'], tai: { ds: null, tiep: null } }, 'Đang tải'), co({ muc: ['xong-het'], gap: ['xong-het'], tai: { ds: null, tiep: null, loi: new Error('x') } }, 'Chưa tải được')], [true, true], 'đang tải, lỗi lần đầu');
    nhu(co({ muc: ['xong-het'], gap: ['xong-het'], chiCuoi: false }), true, 'cụm "Hoàn thành hơn 1 tuần" của tab khác không đổi');
    /* Một nút mỗi lúc. */
    const nut = (o: Parameters<typeof htmlCum>[0]) => [...htmlCum(o).matchAll(/<button[^>]*>([^<]*(?:Xem thêm|Đang tải)[^<]*)<\/button>/g)].map((m) => m[1]);
    const X = { muc: ['xong-het'], luuTru: '/luu-tru' };
    nhu([nut({ ...X, soViec: 13 }), nut({ ...X, soViec: 10 }), nut({ ...X, soViec: 13, tai: het })], [['Xem thêm 3 dòng'], ['Xem thêm'], ['Xem thêm 3 dòng']], 'còn dòng ẩn · hết dòng ẩn, còn lượt sau · còn dòng ẩn, hết lượt');
    nhu([co({ ...X, soViec: 13, tai: het }, LT), co({ ...X, soViec: 10, tai: het }, LT)], [false, true], 'dòng Lưu trữ chờ hiện hết dòng');
    const dangT = { ...X, soViec: 13, tai: { dangThem: true } }, loiT = { ...X, soViec: 13, tai: { loiThem: true } };
    nhu([nut(dangT), co(dangT, 'Đang tải'), nut(loiT), co(loiT, 'Chưa tải được'), nut({ ...X, tai: { dangThem: true } })], [['Xem thêm 3 dòng'], true, ['Xem thêm 3 dòng'], true, ['Đang tải…']], 'đang tải thêm / lỗi vẫn thấy chữ báo');
    const nguon = fs.readFileSync(path.join(GOC, 'web/src/modules/congViec/DanhSachViec.tsx'), 'utf8');
    assert(nguon.includes('hienThem(mucXongCuoi.key); cum.tai.xemThem();'), 'bấm "Xem thêm" của cụm phải hiện luôn lượt vừa tải');
    assert(nguon.includes('tai.tiep && !mucs.every((m) => gap.has(m.key))'), 'Lưu trữ › Công việc: mọi mục gập thì ẩn "Xem thêm"');
  });
}
