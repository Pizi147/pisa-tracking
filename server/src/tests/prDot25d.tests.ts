/**
 * PHÉP KIỂM ĐỢT 25d (N409, docs/superpowers/specs/2026-12-24-dot-25-sua-cuoi/ke-hoach-25d.md): Công việc chung dòng "n HV" khi HIỂN THỊ, làm riêng từng HV.
 * Tên trong ca là tên giả.
 */
import * as d from '../../../shared/domain/index.ts';
import { loadPrincipal } from '../permissions.ts';
import { xoaNho } from '../platform/nguCanhRequest.ts';
import { GROUP_META, myWork } from '../worklist/mywork.ts';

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
}
