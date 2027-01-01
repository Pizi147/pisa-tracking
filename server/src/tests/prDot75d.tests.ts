/**
 * PHÉP KIỂM ĐỢT 75d (`docs/superpowers/specs/2026-12-31-dem/ban-giao-75d.md`): G30 phần trăm SOS chỉ chia cho lượt đủ điểm · G29 ba chữ tình trạng việc.
 * Phần web chạy component thật trên DOM giả (`domGia.ts`), dữ liệu giả. Tên trong ca là tên giả.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { moDomGia } from './domGia.ts';

/** Máy chủ giả chưa trả lời — khối gọi nó đứng ở khung xương, không ảnh hưởng ca đang kiểm. */
const TREO = new Promise<never>(() => {});

export async function runPrDot75dTests({ check, checkAsync, assert }: any) {
  console.log('\nĐợt 75d · Phân tích: % SOS trên lượt đủ điểm, ba chữ tình trạng việc');
  const dm: any = await import('../../../shared/domain/index.ts');

  /* ================================================================ G30 */
  check('75d-1 · G30: tỉ lệ chia cho lượt đủ điểm (bỏ Thiếu điểm); chưa lượt nào đủ điểm → không có tỉ lệ', () => {
    assert(dm.tyLeDuDiem(54, { luot: 294, chuaDu: 170 }) === 44, `54 / 124 phải là 44, ra ${dm.tyLeDuDiem(54, { luot: 294, chuaDu: 170 })}`);
    assert(dm.tyLeDuDiem(0, { luot: 3 }) === 0, 'không lượt nào thiếu điểm');
    assert(dm.tyLeDuDiem(0, { luot: 5, chuaDu: 5 }) === null && dm.tyLeDuDiem(0, {}) === null, 'mẫu số 0');
  });

  const veTongHop = async (ct: 'ft' | 'thuong', tong: Record<string, number>) => {
    const d = { ct, theo: 'tuan', hang: [{ khoa: 't1', nhan: 'W2 SEP', o: tong }], tong, soHv: 3, tongCoDot: undefined };
    const g = await moDomGia(`export { TongHopTestSos } from './modules/phanTich/TongHopTestSos.tsx';`,
      { api: (_m, url) => (url.startsWith('/phan-tich/tong-hop?') ? d : url === '/ref/branches' ? [] : TREO) });
    await g.ve('TongHopTestSos', { branchId: null, ct, khoang: { kieu: 'thang', tu: '2026-09-01', den: '2026-09-30' }, classId: null, tenLop: null });
    await g.yen(20);
    return g;
  };

  await checkAsync('75d-2 · G30: ô SOS 3 của Fast Track ghi 44 % "trên 124 lượt đủ điểm", không còn 18 % "trên lượt MT"', async () => {
    const g = await veTongHop('ft', { luot: 294, chuaDu: 170, sos3: 54 });
    const chu = g.chu();
    assert(chu.includes('44\u00a0%') && !chu.includes('18\u00a0%'), `tỉ lệ: ${chu.slice(0, 400)}`);
    assert(chu.includes('trên 124 lượt đủ điểm') && !chu.includes('trên lượt MT'), `mẫu số: ${chu.slice(0, 400)}`);
    await g.het();
  });

  await checkAsync('75d-3 · G30: lớp thường dùng cùng phép chia — "1 môn trượt" trên bài đủ điểm', async () => {
    const g = await veTongHop('thuong', { luot: 50, chuaDu: 30, 'gk-1': 5 });
    const chu = g.chu();
    assert(chu.includes('25\u00a0%') && !chu.includes('10\u00a0%') && chu.includes('trên 20 bài đủ điểm'), chu.slice(0, 400));
    await g.het();
  });

  /* ================================================================ G29 */
  const moVanHanh = async () => {
    const nhom = Object.fromEntries(dm.NHOM_VIEC.map((k: string) => [k, { chua: 0, quaHan: 0 }]));
    const so = { dung: 1, muon: 1, chua: 1, quaHan: 3, nhom: { ...nhom, [dm.NHOM_VIEC[0]]: { chua: 4, quaHan: 3 } } };
    const bang = { cn: null, tenChiNhanh: null, tu: '2026-12-21', den: '2027-01-03', homNay: '2026-12-30', hang: [{ id: 5, ten: 'Người Thử', laGv: false, vai: { TVV: so } }], chuaGiu: { quaHan: 0, chuaLam: 0, cu: 0, nhom } };
    const viec = (khoa: string, trangThai: string, xongLuc: string | null, trongKhung = true) => ({ khoa, vai: 'TVV', nguoi: 5, nguoiTen: 'Người Thử', ten: `Việc ${khoa}`, phu: null, href: '/', hocVien: null, lop: null,
      han: '2026-12-25', xongLuc, treNgay: 2, trangThai, nhom: dm.NHOM_VIEC[0], trongKhung });
    const rows = [viec('mo-qua-han', 'chua', null), viec('mo-cu', 'chua', null, false), viec('mo-toi', 'toi', null), viec('xong-muon', 'muon', '2026-12-28'), viec('xong-dung', 'dung', '2026-12-24')];
    const g = await moDomGia(`export { BangVanHanh } from './modules/phanTich/BangVanHanh.tsx';`,
      { api: (_m, url) => (url.startsWith('/phan-tich/van-hanh/viec') ? { rows } : url.startsWith('/phan-tich/van-hanh?') ? bang : TREO) });
    await g.ve('BangVanHanh', { branchId: null, khoang: { kieu: 'tuan', tu: '2026-12-21', den: '2027-01-03' } });
    await g.yen(20);
    return g;
  };

  await checkAsync('75d-4 · G29: Bảng vận hành ghi "Chưa xong", không còn "Chưa làm" / "Trễ"; tab "Làm muộn" chỉ có việc đã xong sau hạn', async () => {
    const g = await moVanHanh();
    const bang = g.chu();
    assert(bang.includes('Chưa xong') && !/[Cc]hưa làm|Trễ|trễ/.test(bang), `đầu bảng: ${bang.slice(0, 500)}`);
    await g.bam(/Người Thử: 3 việc quá hạn/);
    await g.yen(20);
    const tab = (ten: string) => g.doc.body.querySelectorAll('button').filter((x: any) => x.getAttribute('role') === 'tab').map((x: any) => x.textContent as string).find((x: string) => x.startsWith(ten));
    for (const [ten, chu] of [['Chưa xong', 'Chưa xong3'], ['Quá hạn', '2 quá hạn trong 2 việc'], ['Làm muộn', 'Làm muộn1'], ['Đã xong', 'Đã xong2']] as const) assert(tab(ten)?.includes(chu), `tab ${ten} phải có «${chu}»: ${tab(ten)}`);
    await g.bam('Làm muộn1');
    assert(g.chu().includes('Việc xong-muon') && !g.chu().includes('Việc mo-qua-han'), 'tab Làm muộn: việc còn mở ở tab Quá hạn');
    await g.het();
  });

  await checkAsync('75d-5 · G29: panel Quá hạn cả phạm vi ghi "gồm việc cũ" (số gồm cả việc từ trước khoảng), panel Chưa xong cũng gồm việc cũ (75d-7)', async () => {
    const g = await moVanHanh();
    await g.bam(/Quá hạn: 3 việc, bài — xem theo người/);
    assert(g.chu().includes('Quá hạn · gồm việc cũ') && !g.chu().includes('Quá hạn · trong khung'), g.chu().slice(-400));
    await g.het();
  });

  await checkAsync('75d-7 · G29: chữ khớp số — "Chưa xong" gồm việc cũ, "Làm muộn + quá hạn" chỉ đếm hạn trong khung', async () => {
    /* Số của người thử: nợ 3 quá hạn (2 việc từ trước khoảng), 4 chưa xong, muộn 1. */
    const s = dm.gopVh({ vai: { TVV: { dung: 1, muon: 1, chua: 1, quaHan: 3, nhom: Object.fromEntries(dm.NHOM_VIEC.map((k: string, i: number) => [k, { chua: i ? 0 : 4, quaHan: i ? 0 : 3 }])) } } });
    assert(s.chuaLam === 4 && s.quaHan === 3 && s.tre === 2, `chưa xong gồm việc cũ, muộn + quá hạn chỉ trong khung: ${JSON.stringify(s)}`);
    const g = await moVanHanh();
    const bang = g.chu();
    assert(bang.includes('Chưa xong · gồm việc cũ') && !bang.includes('Chưa xong · trong khung'), `thẻ Chưa xong: ${bang.slice(0, 400)}`);
    assert(bang.includes('muộn + quá hạn / tới hạn · hạn trong khung'), `đầu cột %: ${bang.slice(0, 900)}`);
    await g.bam(/Chưa xong: 4 việc, bài — xem theo người/);
    const hop = g.doc.body.querySelector('[role="dialog"]')?.textContent ?? '';
    assert(hop.includes('Chưa xong · gồm việc cũ') && hop.includes('Việc mo-cu') && !hop.includes('Chưa xong · trong khung'), `panel Chưa xong cả phạm vi: ${hop.slice(0, 500)}`);
    await g.het();
    const goc = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
    assert(fs.readFileSync(path.join(goc, 'web/src/modules/phanTich/BangVanHanh.tsx'), 'utf8').includes("t('Làm muộn + quá hạn · hạn trong khung')"), 'cột Excel');
  });

  const chuTre: any = await import('../../../shared/i18n/chuTre.ts');
  check('75d-6 · G29: tab Giáo viên, panel số, hồ sơ GV, tệp Excel và thẻ Hướng dẫn không còn chữ "Chưa làm"', () => {
    const goc = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
    const tep = ['web/src/modules/phanTich/PhanTichGiaoVien.tsx', 'web/src/modules/phanTich/PanelChuaLam.tsx', 'web/src/ui/BangLuotPanel.tsx', 'web/src/modules/giaoVien/HoSoGiaoVienPage.tsx',
      'shared/i18n/chuTre.ts', 'server/src/phanTich/giaoVien.ts'];
    /* Chỉ chữ hiện ra: chuỗi trong nháy, bỏ dòng chú thích. */
    const con = tep.flatMap((f) => fs.readFileSync(path.join(goc, f), 'utf8').split(/\r?\n/).filter((l) => !/^\s*(\/\/|\/\*|\*|\{\/\*)/.test(l) && /'[^']*[Cc]hưa làm[^']*'/.test(l)).map((l) => `${f}: ${l.trim().slice(0, 90)}`));
    assert(!con.length, con.join('\n'));
    assert(chuTre.chuChuaLam(3) === 'Quá hạn 3 ngày' && chuTre.chuChuaLam(0) === 'Quá hạn', 'chữ trạng thái ở tệp Excel');
    const hd = ['ql.ts', 'gv.ts', 'admin.ts'].flatMap((f) => fs.readFileSync(path.join(goc, 'shared/huongDan', f), 'utf8').split(/\r?\n/).filter((l) => /ql-pt-|hsgv/.test(l) && /[Cc]hưa làm/.test(l)).map((l) => `${f}: ${l.trim().slice(0, 90)}`));
    assert(!hd.length, hd.join('\n'));
  });
}
