/**
 * PHÉP KIỂM ĐỢT 98 (N640): việc giao tay lặp lại có khung riêng — lịch, giờ xuất hiện, hạn theo giờ / ngày, sửa khung, tạm dừng, sinh việc không trùng không sót, chuyển chuỗi cũ sang khung.
 */
import { cacLan, congPhut, hanCuaLan, hanTruocBatDau, lanGanNhat, lanKe, type HanLap, type LichLap } from '../../../shared/domain/index.ts';

export async function runPrDot98Tests(t: any) {
  const { check, assert } = t;
  console.log('\nĐợt 98 · Việc lặp có khung riêng (N640)');
  const bang = (co: unknown, can: unknown, ten: string) => assert(JSON.stringify(co) === JSON.stringify(can), `${ten}: có ${JSON.stringify(co)}, cần ${JSON.stringify(can)}`);
  const lich = (kieu: 'tuan' | 'thang', ngay: number[], batDau: string, gio = '08:00'): LichLap => ({ kieu, ngay, batDau, gio });

  // ---------------------------------------------------------------- lịch và hạn (hàm thuần; 2027-01-04 là thứ Hai)
  check('D98-1 · lần tới: lần đầu đã qua, đúng lúc, chưa tới; ngày bắt đầu sau này; ngày đã hiện thì không hiện lại; ngày 31 ở tháng ngắn; qua năm', () => {
    const l = lich('tuan', [1, 4], '2027-01-04');
    bang(cacLan(l, { tuNgay: '2027-01-04' }, 3), ['2027-01-04 08:00', '2027-01-07 08:00', '2027-01-11 08:00'], 'lúc tạo: kể cả hôm nay dù đã qua giờ');
    bang(cacLan(l, { tuNgay: '2027-01-04', sau: '2027-01-04 08:00' }), ['2027-01-07 08:00'], 'đúng lúc 08:00 thì lần đó đã tới');
    bang(cacLan(l, { tuNgay: '2027-01-04', sau: '2027-01-04 07:59' }), ['2027-01-04 08:00'], 'chưa tới giờ');
    bang(cacLan({ ...l, batDau: '2027-03-01' }, { tuNgay: '2027-01-04' }), ['2027-03-01 08:00'], 'bắt đầu sau này');
    bang(cacLan({ ...l, gio: '23:45' }, { tuNgay: '2027-01-04', sau: '2027-01-04 09:00', boNgay: '2027-01-04' }), ['2027-01-07 23:45'], 'đổi giờ trong ngày đã hiện: không hiện lại hôm đó');
    bang(cacLan(lich('thang', [31], '2027-01-01'), { tuNgay: '2027-01-01' }, 4), ['2027-01-31 08:00', '2027-02-28 08:00', '2027-03-31 08:00', '2027-04-30 08:00'], 'ngày 31');
    bang(cacLan(lich('thang', [30], '2026-12-31'), { tuNgay: '2026-12-31' }, 2), ['2027-01-30 08:00', '2027-02-28 08:00'], 'qua năm');
    bang(lanKe(lich('tuan', [1, 2, 3, 4, 5, 6, 7], '2026-12-01', '00:00'), '2026-12-31 00:00'), '2027-01-01 00:00', 'hằng ngày lúc 00:00');
  });
  check('D98-2 · lỡ nhiều lần chỉ lấy lần cuối; lỡ một lần lấy đúng lần đó', () => {
    const ngay = lich('tuan', [1, 2, 3, 4, 5, 6, 7], '2026-12-01', '23:45'), tuan = lich('tuan', [1], '2026-12-01');
    bang(lanGanNhat(ngay, '2027-01-04 23:45', '2027-01-05 00:00'), '2027-01-04 23:45', '23:45 chạy lúc 00:00 hôm sau');
    bang(lanGanNhat(ngay, '2027-01-01 23:45', '2027-01-05 00:00'), '2027-01-04 23:45', 'lỡ bốn đêm');
    bang(lanGanNhat(tuan, '2026-12-14 08:00', '2027-01-04 08:00'), '2027-01-04 08:00', 'lỡ ba tuần, đúng lúc lần mới');
    bang(lanGanNhat(tuan, '2026-12-14 08:00', '2027-01-04 07:59'), '2026-12-28 08:00', 'lỡ hai tuần');
    bang(lanGanNhat(lich('thang', [15], '2026-01-01'), '2026-06-15 08:00', '2027-01-04 08:00'), '2026-12-15 08:00', 'hằng tháng lỡ nửa năm');
  });
  check('D98-3 · hạn: 2 giờ, 30 giờ, 1,5 giờ, 0 ngày, 3 ngày, 3 ngày lúc 17:00; chuỗi dày cắt trước lần kế một phút; chuỗi thưa không cắt', () => {
    const thua = lich('tuan', [1], '2027-01-04'), day = lich('tuan', [1, 4], '2027-01-04'), L = '2027-01-04 08:00';
    const h = (so: number, dv: HanLap['dv'], gio: string | null = null): HanLap => ({ so, dv, gio });
    bang(hanCuaLan(thua, h(2, 'gio'), L), { ngay: '2027-01-04', gio: '10:00', cat: false }, '2 giờ');
    bang(hanCuaLan(thua, h(30, 'gio'), L), { ngay: '2027-01-05', gio: '14:00', cat: false }, '30 giờ');
    bang(hanCuaLan(thua, h(1.5, 'gio'), L), { ngay: '2027-01-04', gio: '09:30', cat: false }, '1,5 giờ');
    bang(hanCuaLan(thua, h(0, 'ngay'), L), { ngay: '2027-01-04', gio: null, cat: false }, '0 ngày, hết ngày');
    bang(hanCuaLan(thua, h(3, 'ngay', '17:00'), L), { ngay: '2027-01-07', gio: '17:00', cat: false }, '3 ngày lúc 17:00');
    bang(hanCuaLan(thua, h(20, 'ngay'), L), { ngay: '2027-01-24', gio: null, cat: false }, 'thưa: hạn dài hơn một tuần vẫn giữ');
    bang(hanCuaLan(day, h(2, 'ngay', '17:00'), L), { ngay: '2027-01-06', gio: '17:00', cat: false }, 'dày: trước lần kế thì giữ');
    bang(hanCuaLan(day, h(3, 'ngay'), L), { ngay: '2027-01-07', gio: '07:59', cat: true }, 'dày: T2 cắt trước T5 08:00');
    bang(hanCuaLan(day, h(3, 'ngay'), '2027-01-07 08:00'), { ngay: '2027-01-10', gio: null, cat: false }, 'dày: T5 còn bốn ngày tới T2');
    bang(hanCuaLan(lich('tuan', [1, 2, 3, 4, 5, 6, 7], '2027-01-04', '00:00'), h(0, 'ngay'), '2027-01-04 00:00'), { ngay: '2027-01-04', gio: null, cat: false }, 'hằng ngày lúc 00:00, hạn hết ngày');
    assert(hanTruocBatDau(h(0, 'gio'), '08:00') && hanTruocBatDau(h(0, 'ngay', '08:00'), '08:00') && !hanTruocBatDau(h(0, 'ngay', '08:15'), '08:00') && !hanTruocBatDau(h(0, 'ngay'), '23:45'), 'hạn phải sau giờ bắt đầu');
    bang(congPhut('2026-12-31 23:45', 30), '2027-01-01 00:15', 'cộng phút qua năm');
  });
}
