/* Khuôn panel việc chung (chủ SP 20/12): mọi việc = việc tạo tay + Mô tả, Case từ việc chính. BPXL không có ô ngày giờ riêng. */
const CASE = $('.cpa-bo', nen('cv-sos')).outerHTML;
const doc = (html, nhan = 'Mô tả') => moTa(html, { nhan, sua: false });
/* Việc chính: cùng kiểu mục, khung mảnh = chỉ đọc; chỉ người giao / Head / GĐCN sửa. Việc con: một dòng máy điền sẵn, bấm là sửa. */
const chinh = (html, them = '') => doc(html, 'Mô tả việc chính') + (them && `<div>${them}</div>`);
const con = (html) => moTa(html, { nhan: 'Mô tả việc con' });
const o = (ten, goiY = 'Ghi kết quả, ghi chú') => `<div class="vb muc-pn"><div class="vb-dau"><h3 class="muc-h">${ten}</h3></div><div role="group" tabindex="0" aria-label="Sửa ${ten}" class="vb-nd bam trong"><span class="text-faint">${goiY}</span></div></div>`;
const MT_SOS = '<span class="block"><b>Ngô Gia Bảo</b> đang ở trạng thái <b>SOS 3</b> sau <b>MT4 · W2 DEC</b>.</span><ul class="chu-ds"><li>Overall <b>5.0:</b> Listening <b>−2.5</b> · Speaking <b>−2.0</b> · Writing <b>−1.5</b> · Reading <b>−0.5</b></li><li>Kỳ vọng tiếp theo: MT5 · W1 JAN 2027 · <b>6.5</b> · Target <b>6.5</b></li></ul>';
const CHAN = [N.dong, N.dan, '<button type="button" class="btn btn-primary">Việc tiếp ›</button>'].join('');
const SOS3 = '<span class="inline-flex h-5 items-center rounded px-1.5 text-xs font-bold" style="background: rgb(var(--bad-bg-rgb)); color: var(--text);">SOS 3</span>';
/* N296 (chủ SP 20/12): Tuyến chỉ là danh sách bước, mọi bước ĐÓNG khi mở panel; bấm mũi tên mới đọc Kết quả. */
const SOS_KQ = (nay) => {
  const t = document.createElement('div');
  t.innerHTML = SOS(nay, { bpxl: '17/12/26' }, NGAY_SOS, nay);
  const li = [...t.querySelectorAll('li.tb')].find((x) => x.textContent.includes('BPXL'));
  const mui = document.createElement('button');
  mui.className = 'tb-mo'; mui.setAttribute('aria-expanded', 'false'); mui.setAttribute('aria-label', 'Mở BPXL xếp lịch họp');
  mui.innerHTML = XUONG;
  li.lastElementChild.replaceWith(mui);
  return t.innerHTML;
};
const dsSos = [['CP FT 143', 'Ngô Gia Bảo', 'SOS 3 · MT4', '22/12/26', false, true], ['CP FT RF 01', 'Nguyễn Xuân Lâm', 'SOS 3 · MT4', '22/12/26'], ['CP FT 116', 'Dương Văn Loan', 'Vi phạm · RP2', '22/12/26']];
const BA = { lui: 'SOS · Ngô Gia Bảo', dong2: [hvDam('Ngô Gia Bảo'), 'CP FT 143', SOS3] };
Object.assign(KHUNG, {
  truoc: { ve: () => boDemo(nen('cv-meeting')) },
  tay: { ve: () => congViec({ muc: 'Việc khác', dong: [['CP FT 143', 'Ngô Gia Bảo', 'Gọi PH xin lịch thi', '22/12/26', false, true]], h2: 'Gọi PH xin lịch thi', dong2: [hvDam('Ngô Gia Bảo'), 'CP FT 143'],
    manh: [kgv({ ht: 'mo', pt: 'Vũ Thanh Mai', theo: 'Quỳnh Như', han: '22/12/26' }), moTa('Hỏi PH tháng thi dự kiến, báo lại GVCN trước buổi họp lớp.'), o('Kết quả / ghi chú'),
      tuyen('1/2', [{ tt: 'xong', ten: 'Tạo việc', ng: 'Đỗ Quỳnh Như', ngay: '18/12/26' }, { tt: 'dang', ten: 'Thực hiện', ng: 'Bạn', ngay: '22/12/26', nay: true }]), VIEC_CON, binhLuan(), nhatKy()], chanNut: CHAN }) },
  tvv: { ve: () => congViec({ muc: 'Trao đổi với PH', dong: dsSos, ...BA, h2: 'Trao đổi với PH',
    manh: [kgv({ ht: 'mo', pt: 'Vũ Thanh Mai', theo: 'Quỳnh Như, Lan Anh', han: '22/12/26' }), chinh(MT_SOS), CASE, con('Trao đổi với PH về SOS 3 sau MT4.'), o('Kết quả / ghi chú', KQ_GOI_Y), SOS_KQ('tvv'), VIEC_CON, binhLuan(), nhatKy()], chanNut: CHAN }) },
  cx: { ve: () => congViec({ tk: 'Hoàng Lan Anh', muc: 'Ghi kết quả họp', dong: dsSos.slice(0, 2).map((d) => [...d.slice(0, 3), '29/12/26', false, d[5]]), ...BA, h2: 'GĐCN/CX ghi kết quả họp',
    manh: [kgv({ ht: 'mo', pt: 'Hoàng Lan Anh', theo: 'Quỳnh Như, Thanh Mai', han: '29/12/26' }), chinh(MT_SOS), CASE, con('Họp với HV và PH về SOS 3 sau MT4, ghi kết quả họp.'), o('Kết quả / ghi chú', 'HV, PH nói gì, thống nhất gì'), SOS_KQ('cx'), VIEC_CON, binhLuan(), nhatKy()], chanNut: CHAN }) },
  bpxl: { ve: () => congViec({ tk: 'Bùi Thị Ngân', motNhom: true, muc: 'Xếp lịch họp', dong: dsSos.slice(0, 2).map((d) => [d[0], d[1], 'Họp CX/GĐCN', '20/12/26', true, d[5]]), ...BA, dong2: BA.dong2.slice(0, 2), h2: 'Xếp lịch họp',
    manh: [kgv({ ht: 'mo', pt: 'Bùi Thị Ngân', theo: 'Quỳnh Như', han: '20/12/26', gan: true }), moTa('Xếp lịch họp CX/GĐCN với HV và PH sau MT4.'),
      o('Kết quả / ghi chú', 'Họp ngày nào, mấy giờ, phòng nào'), SOS('bpxl', {}, { ...NGAY_SOS, bpxl: '20/12/26', bpxlGan: true }, 'bpxl'), VIEC_CON, binhLuan(), nhatKy()], chanNut: CHAN }) },
  cxvp: { ve: () => congViec({ tk: 'Hoàng Lan Anh', muc: 'Ghi kết quả họp', dong: [['CP FT 116', 'Dương Văn Loan', 'Vi phạm · RP4+M', '29/12/26', false, true], ['CP FT 143', 'Ngô Gia Bảo', 'SOS 3 · MT4', '29/12/26']], lui: 'Xử lý · Dương Văn Loan', h2: 'GĐCN/CX ghi kết quả họp', dong2: [hvDam('Dương Văn Loan'), 'CP FT 116', BAC('RP4+M')],
    manh: [kgv({ ht: 'mo', pt: 'Hoàng Lan Anh', theo: 'Thu Hà, Thanh Mai', han: '29/12/26' }),
      chinh('Loan thiếu BTVN hai buổi liền, đã nhắc ở RP3 mà chưa đổi. Nhờ GĐCN họp cùng PH để chốt giờ làm bài ở nhà.', `<div style="margin-top: -8px">${dsVp([{ ngay: '15/12/26', mon: 'R', ten: 'BTVN — Không nộp Reading W2 DEC', gv: 'Lê Minh Khoa' }, { ngay: '16/12/26', mon: 'W2', ten: 'BTVN — Nộp thiếu Writing W3 DEC', gv: 'Đặng Minh Quân' }])}</div>`), con('Họp với HV và PH về 2 vi phạm, ghi kết quả họp.'),
      o('Kết quả / ghi chú', 'HV, PH nói gì, thống nhất gì'), tuyen('3/5', [{ tt: 'xong', ten: 'GV ghi 2 vi phạm', ng: '2 GV', ngay: '16/12/26', mo: 'nd' }, { tt: 'xong', ten: 'GVCN xử lý', ng: 'Trần Thu Hà', ct: 'RP4+M', ngay: '17/12/26', mo: 'viec' }, { tt: 'dang', ten: 'TVV trao đổi với PH', ng: 'Vũ Thanh Mai', ngay: '22/12/26', mo: 'viec' }, { tt: 'xong', ten: 'BPXL xếp lịch họp', ng: 'Bùi Thị Ngân', ngay: '18/12/26', mo: 'viec' }, { tt: 'dang', ten: 'GĐCN/CX ghi kết quả họp', ng: 'Bạn', ngay: '29/12/26', nay: true }]), VIEC_CON, binhLuan(), nhatKy()], chanNut: CHAN }) },
  vp: { ve: () => congViec({ muc: 'Trao đổi với PH', dong: dsSos.map((d, i) => [...d.slice(0, 5), i === 2]), lui: 'Xử lý · Dương Văn Loan', h2: 'Trao đổi với PH', dong2: [hvDam('Dương Văn Loan'), 'CP FT 116', BAC('RP2')],
    manh: [kgv({ ht: 'mo', pt: 'Vũ Thanh Mai', theo: 'Thu Hà, Minh Quân', han: '22/12/26' }),
      chinh('Loan thiếu BTVN hai buổi liền. Nhờ PH nhắc HV làm bài trước 21:00 và chụp vở gửi nhóm lớp.', `<div style="margin-top: -8px">${dsVp([{ ngay: '15/12/26', mon: 'R', ten: 'BTVN — Không nộp Reading W2 DEC', gv: 'Lê Minh Khoa', tra: true }, { ngay: '16/12/26', mon: 'W2', ten: 'BTVN — Nộp thiếu Writing W3 DEC', gv: 'Đặng Minh Quân', tra: true }])}</div>`), con('Trao đổi với PH về 2 vi phạm, xử lý RP2.'),
      o('Kết quả / ghi chú', KQ_GOI_Y), tuyen('2/3', [{ tt: 'xong', ten: 'GV ghi 2 vi phạm', ng: '2 GV', ngay: '16/12/26', mo: 'nd' }, { tt: 'xong', ten: 'Ghi nhận / Xử lý', ng: 'Trần Thu Hà', ct: 'RP2', ngay: '17/12/26', mo: 'viec' }, { tt: 'dang', ten: 'TVV trao đổi với PH', ng: 'Bạn', ngay: '22/12/26', nay: true }]), VIEC_CON, binhLuan(), nhatKy()], chanNut: CHAN }) },
});
