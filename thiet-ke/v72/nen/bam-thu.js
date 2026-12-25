/* Thanh trên cùng của ba tệp bấm thử: tên trang, bản đang xem, người xem, màn, vài chỗ nên bấm. Tệp đặt window.BAM_THU = 'lop' | 'ds' | 'pc'. */
(function () {
  const HT = ['hien-trang', 'Hiện nay', 'Web đang dùng. Chỉ để so, không bấm được.'];
  const O = (k) => `[data-lam="${k}"]`, D = (k) => `[data-di^="${k}"]`, HV = 'Bấm một HV';
  const TRANG = {
    lop: {
      ten: 'Hồ sơ Lớp',
      ban: [HT,
        ['lop-a', 'A · Việc trước', 'Việc gấp thành khối riêng ở trên, bảng HV ở dưới.'],
        ['lop-b', 'B · Bàn làm việc', 'Danh sách bên trái, chọn HV thì làm bên phải.'],
        ['lop-c', 'C · Hai mặt', 'Mỗi HV một dòng: Học thuật và Phối hợp cạnh nhau.'],
        ['lop-x', 'Đề xuất', 'Danh sách tự xếp theo việc, mỗi HV có lý do và một nút làm ngay.']],
      man: [
        ['Mở lớp', { lop: 'ft' }],
        ['Một HV', { lop: 'ft' }, { 'lop-a': { hv: 3 }, 'lop-b': { hv: 1 }, 'lop-c': { hv: 3 }, 'lop-x': { hv: 12 } }],
        ['Điểm', { lop: 'ft' }, { 'hien-trang': { tab: 'phan-tich' }, 'lop-a': { tab: 'phan-tich' }, 'lop-b': { tab: 'phan-tich' }, 'lop-x': { tab: 'diem' } }],
        ['Trên lớp', { lop: 'ft' }, { 'hien-trang': { tab: 'tien-do' }, 'lop-a': { tab: 'tien-do' }, 'lop-b': { tab: 'tren-lop' }, 'lop-c': { tab: 'tien-do' }, 'lop-x': { tab: 'tren-lop' } }],
        ['Ý thức', { lop: 'ft', tab: 'y-thuc' }],
        ['Báo cáo PH', { lop: 'ft', tab: 'bao-cao' }],
        ['Cuối khoá', { lop: 'th', tab: 'cuoi-khoa', vai: 'leader' }],
        ['Lớp đã kết thúc', { lop: 'ft-kt', vai: 'leader' }]],
      thu: {
        'lop-a': [['Ghi cho cả lớp', O('tienDo')], ['Xử lý một vi phạm', `${O('moVp')}[data-arg^="v"]`], [HV, `${O('moVp')}[data-arg^="c"]`], ['Viết một nhận xét', O('moBc')], ['Bấm một ô điểm', D('a_ky=R&a_luot=MT3')], ['Đổi Bước tiếp', '[data-doi="ckBuoc"]'], ['Chốt', O('ckChot')], ['Mở một việc gấp', O('moViec')], ['Nhắc người giữ việc', O('nhac')], ['Lọc SOS', D('loc=sos')], [HV, O('moHv')], ['Ghi', O('ghi')]],
        'lop-b': [['Ghi cho cả lớp', O('ghiTienDo')], ['Viết một nhận xét', D('hv=2&p=')], ['Lọc theo kỹ năng', 'button[data-di="xem=ky:R"]'], ['Chốt một HV', O('ckChot')], ['Chọn một HV', '[data-di="hv=2&v="], [data-di="hv=14&v="], [data-di="hv=12&v="], [data-di="hv=23&v="], [data-di="hv=46&v="]'], ['Nhắc người giữ việc', O('nhac')], ['Lọc SOS', D('xem=sos')], ['Nhập điểm', D('nhap=1')], ['+ Task', O('menuTask')]],
        'lop-c': [['Ghi cho cả lớp', O('ghiTd')], ['Trả lời PH', O('traLoi')], ['Viết tiếp', O('bcTiep')], ['Điền gợi ý', O('ckGoiY')], ['Chốt', O('ckChot')], [HV, O('mo')], ['Nút làm ngay', O('viec')], ['Nhắc người giữ việc', O('nhac')], ['Lọc SOS', `${O('loc')}[data-arg="sos"]`], ['Nhập điểm', O('nhapTrong')]],
        'lop-x': [['Ghi cho cả lớp', O('luuTl')], ['Riêng một HV', O('themTl')], ['Xử lý một vi phạm', `${O('moYt')}, ${O('xuLy')}`], ['Đặt nhanh', O('datNhanh')], ['Chọn mức', O('bcMuc')], ['Bấm một ô điểm', D('luot=MT3&ky=R')], ['Chốt một HV', O('chotMot')], ['Chọn các HV đủ căn cứ', O('chotDu')], ['Nút làm ngay', O('form')], ['Nhắc người giữ việc', O('nhac')], ['Lọc SOS', `${O('loc')}[data-arg="sos"]`], ['Lọc Lệch nhịp', `${O('loc')}[data-arg="lech"]`], [HV, 'tr[data-di^="hv="], button[data-di^="hv="][data-di$="&lam="]:not([data-di="hv=&lam="])'], ['Tích để chọn nhiều HV', O('tich')], ['Mở Hồ sơ HV', `tr${O('hoSo')}`]],
      },
    },
    ds: {
      ten: 'Học viên & Lớp',
      ban: [HT,
        ['ds-a', 'A · Một danh sách', 'Một danh sách HV, xếp theo ba cách: cần chú ý, theo lớp, theo TVV.'],
        ['ds-b', 'B · Lớp trước, HV sau', 'Chọn lớp bên trái, HV của lớp hiện bên phải.'],
        ['ds-c', 'C · Hôm nay của tôi', 'Mở ra là việc hôm nay, làm xong HV này sang HV kế.'],
        ['ds-x', 'Đề xuất', 'Leader mở vào Lớp, các vai khác mở vào HV; việc gấp nằm trên.']],
      man: [
        ['Mở trang', {}],
        ['Một HV', { vai: 'tvv' }, { 'ds-a': { dong: 3 }, 'ds-b': { dong: 3 }, 'ds-x': { hv: 3 } }],
        ['Theo người giữ việc', { vai: 'leader' }, { 'ds-x': { tab: 'nguoi' } }],
        ['Lịch thi', { vai: 'tvv' }, { 'hien-trang': { tab: 'lich-thi' }, 'ds-c': { c_nhom: 'lt' }, 'ds-x': { tab: 'lich-thi' } }]],
      thu: {
        'ds-a': [[HV, O('xem')], ['Nút làm ngay', O('lamViec')], ['Nhắc người giữ việc', O('nhac')], ['Đổi cách xếp', O('doiXep')], ['Lọc Dưới Target', `${O('loc')}[data-arg="duoi"]`]],
        'ds-b': [['Chọn một lớp', O('chonLop')], [HV, O('moDong')], ['Nút làm ngay', O('lamViec')], ['Nhắc người giữ việc', O('nhac')]],
        'ds-c': [['Đổi nhóm việc', O('nhom')], ['Chọn một dòng', O('chon')], ['Ghi kết quả với PH', O('ph')], ['Trả lời PH', O('traLoi')], ['Chọn một tuần thi', O('tuan')], ['Lọc Dưới Target', O('duoi')], ['Nhắc một lần cho mọi HV', O('nhacHet')], ['Nhắc về một HV', O('nhac')]],
        'ds-x': [['Chọn một người', `${O('nguoi')}:not([aria-pressed="true"]):not([aria-selected="true"])`], ['Nhắc một lần cho mọi HV', O('nhacNguoi')], ['Chọn một tuần thi', O('tuan')], ['Lọc Dưới Target', O('duoi')], ['Sửa ngày thi', O('ngay')], ['Mở một lớp', O('moLop')], ['Bấm số để lọc sẵn', O('moLopLoc')], ['Nút làm ngay', O('form')], [HV, 'tr[data-di^="hv="]'], ['Lọc Lâu chưa trao đổi', `${O('loc')}[data-arg="lau"]`]],
      },
    },
    pc: {
      ten: 'Phân công GV', vai: false,
      ban: [HT,
        ['pc-1', '1 · Lưới lớp × kỹ năng', 'Mỗi lớp một dòng, mỗi kỹ năng một ô. Bấm ô để chọn GV.'],
        ['pc-2', '2 · Theo GV', 'Chỗ thiếu ở trên, GV và số lớp ở dưới. Giao từ phía GV.']],
      man: [],
      thu: {
        'pc-1': [['Điền gợi ý cho mọi chỗ thiếu', O('dien')], ['Bấm một ô để chọn GV', O('o')], ['Lọc theo kiểu lớp', '[data-doi="kieu"]']],
        'pc-2': [['Bấm một chỗ thiếu', O('o')], ['Giao cho GV được gợi ý', O('giao')], ['Mở một GV', O('mo')]],
      },
    },
  };
  const T = TRANG[window.BAM_THU], GIU = ['trang', 'pa', 'vai', 'lop', 'mat'], $ = (s) => document.querySelector(s);
  const nut = (k, v, t, on) => `<button type="button" data-bt="${k}" data-v="${v}" aria-pressed="${on}">${t}</button>`;
  const tt = () => ({ ...KHUNG.tt, trang: KHUNG.tt.trang || window.BAM_THU });
  const kho = (m, pa) => m[2] ? m[2][pa] && { ...m[1], ...m[2][pa] } : m[1];   // màn này của bản này; không có thì undefined
  const manMo = (t) => T.man.map((m) => kho(m, t.pa)).map((k, i) => ({ i, k })).filter(({ k }) => k && ['lop', 'tab', 'c_nhom'].every((x) => x === 'lop' ? !k.lop || k.lop === t.lop : (k[x] || '') === (t[x] || '')) && (!!(k.hv || k.dong) === !!(t.hv || t.dong)))[0]?.i ?? -1;
  let man = 0;
  /* Sang bản / màn khác: bỏ mọi khoá riêng của bản cũ, giữ dữ liệu đang có. */
  function toi(pa, i, vai) {
    const t = KHUNG.tt, m = T.man[i], k = m && kho(m, pa) || kho(T.man[0] || ['', {}], pa) || {}, bo = Object.fromEntries(Object.keys(t).filter((x) => !GIU.includes(x)).map((x) => [x, null]));
    KHUNG.di({ ...bo, trang: window.BAM_THU, pa, ...k, ...(vai ? { vai } : {}) });
  }
  const thuDuoc = () => { const t = KHUNG.tt; return t.trang !== window.BAM_THU ? [] : (T.thu[t.pa] || []).map(([c, s]) => [c, s, [...document.querySelectorAll(`.k-than :is(${s})`)].find((e) => e.offsetParent && !e.disabled)]).filter((x) => x[2]).slice(0, 4); };
  function ve() {
    const o = $('.k-trinh'), t = KHUNG.tt, dung = t.trang === window.BAM_THU, ban = T.ban.find((x) => x[0] === t.pa), f = o.contains(document.activeElement) && document.activeElement.dataset;
    if (dung) man = Math.max(0, manMo(t));
    const m = T.man.map((x, i) => [x, i]).filter(([x]) => kho(x, dung ? t.pa : T.ban.at(-1)[0])), thu = thuDuoc();
    o.innerHTML = `<div class="bt-hang"><span class="bt-ten">${T.ten.replace('&', '&amp;')}</span><span class="doan bt-ban" role="group" aria-label="Bản">${T.ban.map(([ma, ten]) => nut('ban', ma, ten, dung && t.pa === ma)).join('')}</span><button type="button" class="bt-lai" data-bt="lai">Làm lại từ đầu</button></div>
      ${T.vai === false ? '' : `<div class="bt-hang"><span class="bt-nhom">Người xem<span class="doan" role="group" aria-label="Người xem">${KHUNG.VAI.map(([v, c]) => nut('vai', v, c, t.vai === v)).join('')}</span></span>
      <span class="bt-nhom">Màn<span class="doan" role="group" aria-label="Màn">${m.map(([x, i]) => nut('man', i, x[0], dung && man === i && manMo(t) === i)).join('')}</span></span></div>`}
      <div class="bt-hang"><p class="bt-noi">${dung ? `<b>${ban?.[1] || ''}</b>: ${ban?.[2] || ''}` : `Đang ở trang khác. Bấm một bản ở trên để về ${T.ten.replace('&', '&amp;')}.`}</p>
      ${thu.length ? `<span class="bt-nhom bt-thu">Thử bấm${thu.map(([c], i) => `<button type="button" data-bt="thu" data-v="${i}">${c}</button>`).join('')}</span>` : ''}</div>`;
    if (f?.bt) o.querySelector(`[data-bt="${f.bt}"][data-v="${f.v}"]`)?.focus({ preventScroll: true });
  }
  /* Chỉ chỗ: cuộn tới, viền vàng 3 giây. Người xem tự bấm vào đó. */
  function chi(e) { document.querySelectorAll('.bt-cho').forEach((x) => x.classList.remove('bt-cho')); e.scrollIntoView({ block: 'center' }); e.classList.add('bt-cho'); setTimeout(() => e.classList.remove('bt-cho'), 3000); }
  document.addEventListener('khung-ve-xong', ve);
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest?.('[data-bt]'); if (!b) return; const { bt, v } = b.dataset, t = KHUNG.tt, dung = t.trang === window.BAM_THU;
    if (bt === 'ban') toi(v, dung ? Math.max(0, manMo(t)) : 0);
    else if (bt === 'man') toi(dung ? t.pa : T.ban.at(-1)[0], +v);
    else if (bt === 'vai') { const i = Math.max(0, manMo(t)); toi(dung ? t.pa : T.ban.at(-1)[0], T.man[i]?.[1].vai && T.man[i][1].vai !== v ? 0 : i, v); }
    else if (bt === 'lai') { history.replaceState(null, '', `#trang=${window.BAM_THU}&pa=${dung ? t.pa : T.ban.at(-1)[0]}&vai=${T.vai === false ? 'leader' : t.vai}`); location.reload(); }   // nạp lại: xoá cả bản nháp riêng của từng bản
    else if (bt === 'thu') { const x = thuDuoc()[+v]; if (x) chi(x[2]); }
  });
  window.BAM_THU_T = T;
})();
