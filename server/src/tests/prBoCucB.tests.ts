/**
 * PHÉP KIỂM BỐ CỤC PHẦN B (N428): dòng phụ thẻ PA nói mỗi tuần một lần (B4); chữ dòng Công việc của BPXL và Báo cáo PH (B2).
 * Hàm thuần, không đụng DB. Tên trong ca là tên giả.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrBoCucBTests(t: YThucTestKit) {
  const { check, assert } = t as any;
  console.log('\nBố cục B · dòng phụ thẻ PA · chữ dòng Công việc');
  const { dongPhuPa, tenViecDu, chuDuTen }: any = await import('../../../shared/domain/index.ts');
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

  const bang = (ten: string, duoc: unknown, mong: unknown) => check(`BCB chữ dòng việc · ${ten}`, () => assert(JSON.stringify(duoc) === JSON.stringify(mong), `mong ${JSON.stringify(mong)}\n      được ${JSON.stringify(duoc)}`));
  /* Đợt 39a-3: chữ dòng dựng ở `tenViecDu` (ô HV, ô Lớp đã ghi ai, lớp nào). */
  const viec = (tieuDe: string, o: any = {}) => chuDuTen(tenViecDu({ key: 'mgmt:1', group: 'mgmt', tieuDe, contextLabel: 'Công việc quản lý', hocVienLienQuan: 'Lý Minh Khang', classCode: 'MB FT 103', ...o }));
  bang('BPXL, một HV', viec('BPXL nhận thông tin · Lý Minh Khang'), 'Nhận thông tin');
  bang('BPXL, nhiều HV: lớp và số HV đã có cột', viec('BPXL nhận thông tin · MB FOU 15 · 2 HV', { hocVienLienQuan: 'Lê Hoàng Anh, Bùi Minh Châu', classCode: 'MB FOU 15' }), 'Nhận thông tin');
  bang('GVCN cùng việc', viec('GVCN nhận thông tin · Lý Minh Khang'), 'Nhận thông tin');
  bang('lớp mới, không HV', viec('BPXL nhận thông tin · MB FOU 15', { hocVienLienQuan: undefined, classCode: 'MB FOU 15' }), 'Nhận thông tin');
  bang('việc giao tay giữ chữ người gõ', viec('Gọi PH · nhắc học bù'), 'Gọi PH · nhắc học bù');
  bang('tên việc trùng tên lớp không rỗng', viec('MB FT 103'), 'MB FT 103');
  const bc = (contextLabel: string) => chuDuTen(tenViecDu({ key: 'bc-ph:1', group: 'bao_cao_ph', tieuDe: 'Viết Báo cáo PH', contextLabel }));
  bang('báo cáo Final', bc('Báo cáo Final · W2 DEC'), 'Báo cáo PH · Final · W2 DEC');
  bang('báo cáo tháng', bc('Báo cáo tháng · Tháng 8'), 'Báo cáo PH · Tháng 8');
  bang('Checkpoint giữ tháng', bc('Báo cáo Checkpoint · Tháng 8'), 'Báo cáo PH · Checkpoint · Tháng 8');
  bang('tuần năm khác', bc('Báo cáo Final · W2 DEC 2025'), 'Báo cáo PH · Final · W2 DEC 2025');
  bang('đợt có tên riêng giữ tên', bc('Báo cáo hè'), 'Báo cáo PH · Hè');
}
