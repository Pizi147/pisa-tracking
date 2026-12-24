/**
 * PHÉP KIỂM BỐ CỤC PHẦN B (N428): dòng phụ thẻ PA nói mỗi tuần một lần (B4); chữ dòng Công việc của BPXL và Báo cáo PH (B2).
 * Hàm thuần, không đụng DB. Tên trong ca là tên giả.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrBoCucBTests(t: YThucTestKit) {
  const { check, assert } = t as any;
  console.log('\nBố cục B · dòng phụ thẻ PA · chữ dòng Công việc');
  const { dongPhuPa, tenViecTrongDong, mauBaoCaoPh }: any = await import('../../../shared/domain/index.ts');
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
  bang('BPXL, một HV', tenViecTrongDong('BPXL nhận thông tin · Lý Minh Khang', ['Lý Minh Khang', 'MB FT 103']), 'Nhận thông tin');
  bang('BPXL, nhiều HV: lớp và số HV đã có cột', tenViecTrongDong('BPXL nhận thông tin · MB FOU 15 · 2 HV', ['Lê Hoàng Anh, Bùi Minh Châu', 'MB FOU 15']), 'Nhận thông tin');
  bang('GVCN cùng việc', tenViecTrongDong('GVCN nhận thông tin · Lý Minh Khang', ['Lý Minh Khang', 'MB FT 103']), 'Nhận thông tin');
  bang('lớp mới, không HV', tenViecTrongDong('BPXL nhận thông tin · MB FOU 15', [undefined, 'MB FOU 15']), 'Nhận thông tin');
  bang('việc giao tay giữ chữ người gõ', tenViecTrongDong('Gọi PH · nhắc học bù', ['Lý Minh Khang', 'MB FT 103']), 'Gọi PH · nhắc học bù');
  bang('tên việc trùng tên lớp không rỗng', tenViecTrongDong('MB FT 103', [undefined, 'MB FT 103']), 'MB FT 103');
  const bc = (contextLabel: string, ghi: boolean, group = 'bao_cao_ph') => mauBaoCaoPh({ group, contextLabel }, ghi);
  bang('Viết báo cáo Final, mục hai loại việc', bc('Báo cáo Final · W2 DEC', true), ['W2 DEC', 'Viết', 'Final']);
  bang('Viết báo cáo Final, mục một loại việc', bc('Báo cáo Final · W2 DEC', false), ['W2 DEC', 'Final']);
  bang('báo cáo tháng', bc('Báo cáo tháng · Tháng 8', true), ['Viết', 'Tháng 8']);
  bang('Checkpoint giữ tháng', bc('Báo cáo Checkpoint · Tháng 8', true), ['Viết', 'Checkpoint', 'Tháng 8']);
  bang('tuần năm khác', bc('Báo cáo Final · W2 DEC 2025', true), ['W2 DEC 2025', 'Viết', 'Final']);
  bang('đợt có tên riêng giữ tên', bc('Báo cáo hè', true), ['Viết', 'Báo cáo hè']);
  bang('quá hạn, mục hai loại việc', bc('Final · W4 AUG · thiếu 2 HV', true, 'bc_ph_qua_han'), ['W4 AUG', 'Final', 'báo cáo quá hạn']);
  bang('quá hạn, đợt tháng', bc('Tháng 8 · thiếu 31 HV', true, 'bc_ph_qua_han'), ['Tháng 8', 'báo cáo quá hạn']);
}
