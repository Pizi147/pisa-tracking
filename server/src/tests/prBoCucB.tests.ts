/**
 * PHÉP KIỂM BỐ CỤC PHẦN B (N428): dòng phụ thẻ PA nói mỗi tuần một lần (B4).
 * Hàm thuần, không đụng DB. Tên trong ca là tên giả.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrBoCucBTests(t: YThucTestKit) {
  const { check, assert } = t as any;
  console.log('\nBố cục B · dòng phụ thẻ PA');
  const { dongPhuPa }: any = await import('../../../shared/domain/index.ts');
  const NAY = '2026-12-24';
  const pa = (ten: string, x: Record<string, unknown>, mong: string) => check(`BCB dòng phụ PA · ${ten}`, () => {
    const duoc = dongPhuPa({ quyChe: false, mocChu: null, tu: null, den: null, ketQua: null, nguoi: null, buoi: [], ...x }, NAY);
    assert(duoc === mong, `mong "${mong}"\n      được "${duoc}"`);
  });
  const XONG = { quyChe: true, tu: '2026-11-02', den: '2026-12-09', nguoi: 'Lê Minh Khoa' };
  pa('đã xong, mốc và kết quả trùng tuần cuối', { ...XONG, mocChu: 'đến MT2 · W2 DEC', ketQua: '2026-12-10' }, 'Theo quy chế · W1 NOV → W2 DEC · Lê Minh Khoa');
  pa('đã xong, kết quả khác tuần cuối thì giữ', { ...XONG, ketQua: '2026-12-16' }, 'Theo quy chế · W1 NOV → W2 DEC · Lê Minh Khoa · KQ W3 DEC');
  pa('đã xong, mốc khác tuần cuối thì giữ', { ...XONG, mocChu: 'đến MT2 · W4 DEC' }, 'Theo quy chế · đến MT2 · W4 DEC · W1 NOV → W2 DEC · Lê Minh Khoa');
  pa('đang chạy giữ mốc và kết quả', { quyChe: true, mocChu: 'đến MT2 · W4 DEC', ketQua: '2026-12-16', nguoi: 'Lê Minh Khoa', buoi: ['1/2 buổi', null] },
    'Theo quy chế · đến MT2 · W4 DEC · Lê Minh Khoa · 1/2 buổi · KQ W3 DEC');
  pa('không theo quy chế, không người', { tu: '2026-11-02', den: '2026-12-09', ketQua: '2026-12-09' }, 'W1 NOV → W2 DEC');
}
