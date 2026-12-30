/**
 * PHÉP KIỂM ĐỢT 75d (`docs/superpowers/specs/2026-12-31-dem/ban-giao-75d.md`): G30 phần trăm SOS chỉ chia cho lượt đủ điểm · G29 ba chữ tình trạng việc.
 * Phần web chạy component thật trên DOM giả (`domGia.ts`), dữ liệu giả. Tên trong ca là tên giả.
 */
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
    assert(chu.includes('44 %') && !chu.includes('18 %'), `tỉ lệ: ${chu.slice(0, 400)}`);
    assert(chu.includes('trên 124 lượt đủ điểm') && !chu.includes('trên lượt MT'), `mẫu số: ${chu.slice(0, 400)}`);
    await g.het();
  });

  await checkAsync('75d-3 · G30: lớp thường dùng cùng phép chia — "1 môn trượt" trên bài đủ điểm', async () => {
    const g = await veTongHop('thuong', { luot: 50, chuaDu: 30, 'gk-1': 5 });
    const chu = g.chu();
    assert(chu.includes('25 %') && !chu.includes('10 %') && chu.includes('trên 20 bài đủ điểm'), chu.slice(0, 400));
    await g.het();
  });
}
