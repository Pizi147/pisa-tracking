/* 12 · Việc nào hiện ở đâu: bảng cho người đọc, không phải màn của web */
const K = null, m = (chu, phu = '') => ({ d: 1, chu, phu }), g = (chu) => ({ d: 0, chu, phu: '' });
/* đã có ở mốc của Test hoặc SOS */
const TRONG = { chu: 'Không có mốc riêng' }, QH = '"Người quá hạn", khi quá hạn';
const NHOM = [
  ['Chấm bài', [['Chấm Test', '1 dòng mỗi tuần: "11 bài · Chấm Test"', 'Khối "Chưa chấm đủ"', 'Nút "Chấm Test 8 ›"', '"Chấm MT3" của người chấm', m('MT3 · 5.5', 'hiện khi có điểm đầu tiên')],
    ['MT còn thiếu điểm', K, 'Khối "Chưa chấm đủ"', 'Nút "Chấm Test 8 ›"', 'Ô điểm trống', m('MT3 · thiếu W2', 'chưa có SOS, chưa có Case')],
    ['Bài quá 30 ngày chưa chấm', K, 'Khối "Chưa chấm đủ", nút quá 30 ngày', K, 'Ô "GV chưa chấm"', TRONG]]],
  ['Học thuật', [
    ['SOS: gặp HV, họp', '"2 HV · GVCN gặp HV"', '"Lớp cần chú ý", cột Họp', '"Phối hợp SOS · 2 HV"', 'Từng bước của người xem', m('SOS 2 · Case L, W1 · 1 / 2 xong', 'cả tuyến một mốc')],
    ['Mô tả Case, Phương án, Kết quả PA', '1 dòng mỗi việc', '"Lớp cần chú ý", cột Case chưa PA', '"Kết quả PA · 3 HV"', '1 dòng mỗi Case', TRONG],
    ['Case mở tay, không có SOS', '1 dòng', QH, '1 dòng', '1 dòng', m('Case W1 · đang theo dõi')],
    ['Tình hình học tập', '1 dòng', QH, '1 dòng mỗi HV', '1 dòng', g('Tình hình học tập')],
    ['Xét kỳ vọng sau lên FT', '1 dòng, Head làm', QH, '1 dòng mỗi HV', '1 dòng', TRONG],
  ]],
  ['Ý thức & PH', [
    ['Vi phạm', '1 dòng mỗi HV', QH, '"Xử lý vi phạm · 2 HV"', '1 dòng', m('RP 1.2 · 3 vi phạm · đã báo PH', 'hiện khi có xử lý')],
    ['Vi phạm chỉ ghi nhận', K, K, K, K, g('2 vi phạm, chỉ ghi nhận')],
    ['Trao đổi với PH do SOS', '"2 HV · Trao đổi với PH"', QH, '"Trao đổi với PH · 2 HV"', '1 dòng', TRONG],
    ['Trao đổi với PH khác', '1 dòng mỗi HV', QH, '1 dòng mỗi HV', '1 dòng', g('Trao đổi với PH · học tập')],
  ]],
  ['Hồ sơ & lộ trình', [
    ['Chuyển lớp, bàn giao', '1 dòng mỗi HV', QH, '"Chuyển lớp · 3 HV", ở cả hai lớp', '1 dòng', m('MB FT 101 › MB FT RF 12', 'hiện ngay khi có lệnh')],
    ['Đổi GV', '1 dòng cả lớp', QH, '1 dòng cả lớp', K, g('Đổi GV Writing 2')],
    ['Cuối khoá, chốt lộ trình', '1 dòng cả lớp', QH, '1 dòng cả lớp', K, m('Lên Fast Track', 'theo quyết định của từng HV')],
    ['Thi thật', '1 dòng mỗi HV', QH, '1 dòng mỗi HV', '1 dòng', m('Thi thật 6.0 · Đạt')],
    ['Xếp lịch MT, bổ sung hồ sơ', '1 dòng', QH, '"Lịch MT · 3 HV"', '1 dòng của người làm', K],
    ['Tạm dừng, quay lại, đổi Target', K, K, K, K, m('Tạm dừng')],
  ]],
  ['Vận hành', [
    ['Báo cáo PH', '1 dòng cả lớp', QH, '1 dòng cả lớp, "2 / 4 GV xong"', K, g('Chữ nhỏ ở mốc Test')],
    ['Phân công GV', '1 dòng cả lớp', QH, '1 dòng cả lớp', K, K],
    ['Việc tự tạo, có HV', '1 dòng', QH, '1 dòng', 'Người làm, người giao, người theo dõi', g('Việc khác · n, từ lúc tạo')],
    ['Việc tự tạo, chỉ có lớp', '1 dòng', QH, '1 dòng', K, K],
    ['Chờ duyệt', 'Head: "Chờ duyệt"', 'Thẻ và khối "Chờ duyệt"', '"Chờ Head duyệt" ở dòng gốc', 'Như Hồ sơ Lớp', K],
  ]],
];
const o = (x) => (x == null || x === TRONG ? `<span class="c-mo-nhat">${x?.chu || 'Không hiện'}</span>` : typeof x === 'string' ? x : `<span class="c-moc ${x.d ? 'moc' : ''}"><i aria-hidden="true"></i><span>${x.chu}${x.phu ? `<small>${x.phu}</small>` : ''}</span></span>`);
MAN('12', [{ id: 'bang', ten: 'Bảng tra', vai: 'Head', nen: 'a-tq-head', ve: (goc) => {
  $('header', goc)?.remove(); let loc = 0; const pg = $('main .page', goc); pg.className = 'page c-tra';
  const ve = () => { pg.innerHTML = `<div class="c-tra-dau"><h1>Việc nào hiện ở đâu</h1>${doan('Hạng mục', ['Tất cả', ...NHOM.map(([t]) => t)], loc, 'n')}<span class="c-chu-giai"><span class="c-moc moc"><i></i>Mốc, luôn thấy</span><span class="c-moc"><i></i>Gập trong "Việc khác · n"</span></span></div><div class="card c-khung k-moi"><table class="c-bang"><colgroup><col style="width:18%"><col style="width:16%"><col style="width:17%"><col style="width:17%"><col style="width:14%"><col></colgroup><thead><tr><th>Việc</th><th>Công việc</th><th>Tổng quan</th><th>Hồ sơ Lớp</th><th>Hồ sơ HV</th><th>Hành trình</th></tr></thead><tbody>${NHOM.filter((_, i) => !loc || i === loc - 1).map(([t, ds]) => `<tr class="c-nhom1"><th colspan="6" scope="rowgroup">${t}</th></tr>${ds.map(([v, ...x]) => `<tr><td><b>${v}</b></td>${x.map((y) => `<td>${o(y)}</td>`).join('')}</tr>`).join('')}`).join('')}</tbody></table></div>`; $$('[data-n]', pg).forEach((b) => b.addEventListener('click', () => { loc = +b.dataset.n; ve(); $(`[data-n="${loc}"]`, pg).focus(); })); };
  ve();
} }]);
