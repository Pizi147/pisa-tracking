/**
 * PHÉP KIỂM ĐỢT 25d (N409, docs/superpowers/specs/2026-12-24-dot-25-sua-cuoi/ke-hoach-25d.md): Công việc chung dòng "n HV" khi HIỂN THỊ, làm riêng từng HV.
 * Tên trong ca là tên giả.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as d from '../../../shared/domain/index.ts';
import { loadPrincipal } from '../permissions.ts';
import { xoaNho } from '../platform/nguCanhRequest.ts';
import { GROUP_META, myWork } from '../worklist/mywork.ts';

const GOC = fileURLToPath(new URL('../../../../', import.meta.url));
/** Nạp thẳng một tệp của web (như `prN222BatBien`: đóng gói bằng esbuild, không chép tay). */
async function napWeb(tep: string): Promise<any> {
  const { build } = await import('esbuild' as string);
  const ra = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'd25d-')), 'm.mjs');
  await build({ entryPoints: [path.join(GOC, 'web/src/modules/congViec', tep)], bundle: true, format: 'esm', outfile: ra, logLevel: 'silent', alias: { '@shared': path.join(GOC, 'shared') } });
  const m = await import(pathToFileURL(ra).href);
  fs.rmSync(path.dirname(ra), { recursive: true, force: true });
  return m;
}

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
      'lớp': { classId: 11 }, 'loại việc': { group: 'yt_xu_ly' }, 'lý do': { loaiBaoPh: 'sos' }, 'tên việc': { ten: 'Ghi nhận / Xử lý' }, 'người': { ownerId: 8 }, 'chưa có người': { ownerId: null },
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
  check('D25d-1e · dòng nhóm: đứng chỗ việc đầu, `con` giữ thứ tự, hạn sớm nhất, chỉ giữ trường mọi HV đều giống; một HV hai việc ghi "1 HV · 2 việc"', () => {
    const [x, g, y, ...het] = gop([v('x', { group: 'yt_xu_ly' }), v('c', { due: addDays(TODAY, 0), gio: '15:00', soLanThu: 2, coNhap: true, bac: 'RP1', viecId: 3, doiNguoi: { loai: 'bao_ph', khoa: 'c' }, noiDung: { so: 2, nguon: [] } }), v('y', { classId: 12 }), v('a', { gio: '09:00', bac: 'RP1', viecId: 4, doiNguoi: { loai: 'bao_ph', khoa: 'a' } })]);
    nhu([x.key, hinh([g])[0], y.key, het.length], ['x', '[ca]', 'y', 0], 'chỗ đứng');
    assert(g.key.startsWith('hien:') && g.gopHien === true && !d.khoaGopCua(g), `khoá: ${g.key}`);
    nhu([g.due, g.gio, g.studentId, g.actionLabel, g.count, g.ownerId, g.owner, g.bac], [TODAY, '09:00', null, '2 HV', 2, 7, 'Người giữ', 'RP1'], 'phần chung');
    nhu([g.soLanThu, g.coNhap, g.viecId, g.doiNguoi, g.noiDung], [null, null, null, null, null].map(() => undefined), 'phần riêng không lên dòng nhóm');
    nhu(gop([v('a'), v('b', { studentId: 97 })]).map((r) => r.actionLabel), ['1 HV · 2 việc'], 'một HV hai việc');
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
  const { moCaDong } = await napWeb('lamTaiCho.ts'), { xepDeHien } = await napWeb('vuaXong.ts');
  /** Một mục như trang Công việc vẽ: `vt` = chỗ đã nhớ của từng việc; việc vừa xong ở cuối. */
  const xep = (ds: any[], vt = new Map(ds.map((x, i) => [x.key, i] as [string, number])), xong: string[] = []) => ({ vt, ds: xepDeHien([...ds].sort((a, b) => vt.get(a.key)! - vt.get(b.key)!), TODAY, new Set(xong), vt) as any[] });
  const trai = (ds: any[]) => ds.flatMap((x) => (x.con && !moCaDong(x) ? x.con : [x])).map((x) => ({ ...x, nhom: 'tat-ca' }));
  const ph = (key: string, o: any = {}) => v(key, { viecId: key.charCodeAt(0), ...o });
  check('D25d-2a · bấm dòng "n HV" không mở panel nhiều HV; Chuyển lớp làm chung vẫn mở', () => {
    const cl = d.gopViecTheoLop([ph('a', { loaiBaoPh: 'chuyen_lop', nhomChuyenLop: { lopId: 10, tuan: TODAY } }), ph('b', { loaiBaoPh: 'chuyen_lop', nhomChuyenLop: { lopId: 10, tuan: TODAY } })] as any, (g) => g)[0];
    nhu([moCaDong(gop([ph('a'), ph('b')])[0]), moCaDong(cl)], [false, true], 'moCaDong');
  });
  check('D25d-2b · "Việc tiếp ›" đi hết từng HV của nhóm rồi mới sang dòng sau; HV trong nhóm đang gập là việc còn ẩn, vẫn tới được', () => {
    const { ds } = xep([ph('x', { classId: 9 }), ph('a'), ph('b'), ph('y', { classId: 11 }), ph('c')]);
    const di = trai(ds);
    const ke = (tu: string, hien: string, xong = '') => d.viecTiepTheo(di, tu, (z: any) => !xong.includes(z.key), (z: any) => hien.includes(z.key))?.key ?? null;
    nhu(hinh(ds), ['x', '[abc]', 'y'], 'danh sách');
    nhu([ke('x', 'xabcy'), ke('a', 'xabcy'), ke('b', 'xabcy'), ke('c', 'xabcy')], ['a', 'b', 'c', 'y'], 'nhóm đang xổ');
    nhu([ke('x', 'xy'), ke('y', 'xy', 'x'), ke('x', 'x')], ['y', 'a', 'a'], 'nhóm đang gập');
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
}
