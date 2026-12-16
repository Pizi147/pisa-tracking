/* v42 · tab Ý thức hồ sơ lớp (Vi phạm / Nhắc nhở · Tình hình học tập) + panel việc "Vi phạm · {em}" (N246).
   Nền = khung web thật (v42-nen.js, main ea0f7d0b7); phần mới vẽ bằng lớp v42-* (v42.css, token web).
   Hôm nay thứ Ba 15/12/26 (W3 DEC) · lớp MB FT 101 · tên giả. ?k=khung · &mau=sang · &chup=1 (ẩn dải chú thích). */
const N = window.NEN;
const Q = new URLSearchParams(location.search);
const MAU = Q.get('mau') === 'sang' ? 'sang' : 'toi';
const CHUP = Q.get('chup') === '1';

/* ---------- người (tên giả) ---------- */
const NG = {
  gvcn: { ten: 'Trần Thu Hà', tat: 'H', vai: 'GVCN' },
  gvbm: { ten: 'Lê Minh Khoa', tat: 'K', vai: 'GV bộ môn (L)' },
  tvv: { ten: 'Vũ Thanh Mai', tat: 'M', vai: 'TVV' },
  admin: { ten: 'Hoàng Lan', tat: 'L', vai: 'Admin' },
};

/* ---------- mảnh nhỏ ---------- */
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const TAB = 'class="-mb-px inline-flex min-h-[44px] shrink-0 cursor-pointer appearance-none items-center whitespace-nowrap border-0 border-b-2 border-solid bg-transparent px-2.5 gap-2 py-3 text-sm font-semibold sm:gap-2 sm:px-3.5 sm:pb-3 sm:pt-[11px] ';
const TAB_ON = 'border-[color:var(--accent)] text-[color:var(--text)]"';
const TAB_OFF = 'border-transparent text-dim hover:text-[color:var(--text)]"';
const soTab = (n, late) => (n ? `<span class="inline-flex h-[22px] min-w-[22px] shrink-0 items-center justify-center rounded-full border px-1.5 text-xs font-bold tabular-nums ${late ? 'border-[rgb(var(--late-line-rgb))] bg-late-bg text-late' : 'text-dim surface-2'}"${late ? '' : ' style="border-color: var(--line-strong);"'}>${n}</span>` : '');
const bac = (b) => (b ? `<span class="v42-bac${/^WL/.test(b) ? ' wl' : ''}">${b}</span>` : '');
const kn = (s) => `<span class="v42-kn">${s}</span>`;
const kns = (k) => (k ? `<span class="v42-kns">${k.split(' ').map(kn).join('')}</span>` : '');
/* hạn dd/mm/yy: đỏ quá hạn · vàng hôm nay → còn ≤ 2 ngày (mốc web `mucHan`) */
const HOM_NAY = Date.UTC(2026, 11, 15);
const han = (d) => { const [a, b, c] = d.split('/').map(Number); const n = Math.round((Date.UTC(2000 + c, b - 1, a) - HOM_NAY) / 864e5); return `<span class="v42-han ${n < 0 ? 'text-late' : n <= 2 ? 'text-soon' : ''}">${n < 0 ? '<span aria-hidden="true">⚠ </span><span class="sr-only">Quá hạn </span>' : ''}${d}</span>`; };
const lsNut = (n, ten, mo) => `<span class="ls nut-ls"><button type="button" aria-expanded="${mo ? 'true' : 'false'}" aria-label="Lịch sử · ${ten}"><svg class="ls-ic" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.5"></circle><path d="M8 5v3l2 1.5"></path></svg><span>Lịch sử · ${n}</span><svg class="ls-chev" viewBox="0 0 16 16" aria-hidden="true"${mo ? ' style="transform:rotate(90deg)"' : ''}><path d="M6 3.5L10.5 8 6 12.5"></path></svg></button></span>`;
const ten = (s) => `<a class="v42-ten" href="#">${s}</a>`;
const vp = (ngay, loai, k, ghi) => `<li${ghi ? ' class="v42-vp-ghi"' : ''}><span class="v42-ngay">${ngay}</span><span class="v42-loai">${loai}</span>${kns(k)}${ghi ? `<span class="v42-ghi">· ✓ ${ghi}</span>` : ''}</li>`;
const cc = (xong, tong) => `<span class="cc" role="img" aria-label="${xong} xong, đang ở bước ${xong + 1}">${Array.from({ length: tong }, (_, i) => `<i class="${i < xong ? 'x' : 'd'}"></i>`).join('')}</span>`;
const nhom = (tieu, so, noi, phu = '') => `<section class="v42-nhom"><div class="v42-nhom-dau"><h3>${tieu}</h3><span class="v42-dem">${so}</span>${phu}</div>${noi}</section>`;

/* ---------- DỮ LIỆU vi phạm ---------- */
const CHO = [   // em có vi phạm chờ GVCN quyết — hạn gần trước
  { id: 'khoi', ten: 'Trần Minh Khôi', bac: 'WL1', ls: 6, han: '14/12/26', batBuoc: true,
    vp: [['09/12', 'BTVN — Nộp thiếu', 'L'], ['11/12', 'Đi muộn', '']], ghi: [['03/12', 'Thái độ — Dùng điện thoại', 'S', 'Đã ghi nhận']] },
  { id: 'banh', ten: 'Phạm Bảo Anh', bac: '', ls: 1, han: '17/12/26',
    vp: [['12/12', 'Thái độ — Dùng điện thoại', 'S']] },
  { id: 'han', ten: 'Nguyễn Gia Hân', bac: 'RP2', ls: 8, han: '19/12/26', them1: true,
    vp: [['14/12', 'BTVN — Nộp thiếu', 'L R W1']], ghi: [['08/12', 'Thái độ — Nói chuyện riêng', 'S', 'Đã ghi nhận']] },
];
const DANG = [  // đang có lần xử lý đi (chỉ đọc ở tab — làm trong tuyến)
  { ten: 'Lê Hoàng Nam', bac: 'RP3', ls: 5, han: '17/12/26', vp: [['04/12', 'BTVN — Nộp thiếu', 'R'], ['07/12', 'Đi muộn', '']],
    da: 'RP3 · 08/12', xong: 2, tong: 3, buoc: 'TVV trao đổi với PH', ai: 'Vũ Thanh Mai' },
  { ten: 'Đặng Thu Trang', bac: 'WL2', ls: 9, han: '16/12/26', vp: [['01/12', 'Thái độ', 'S'], ['03/12', 'BTVN — Nộp thiếu', 'W1'], ['05/12', 'Đi muộn', '']],
    da: 'WL2 · 10/12', xong: 1, tong: 3, buoc: 'Head duyệt', ai: 'Phan Quốc Bảo' },
];
const KHAC = [  // các HV khác — gọn một dòng
  { ten: 'Võ Quốc Việt', bac: 'RP2', ls: 4, gan: '27/11 · BTVN — Nộp thiếu', kq: 'RP2 · 28/11' },
  { ten: 'Bùi Ngọc Diệp', bac: '', ls: 2, gan: '10/12 · Nhắc nhở: Quên sách', kq: 'Chỉ nhắc nhở' },
  { ten: 'Hồ Anh Thư', bac: 'RP1', ls: 2, gan: '02/12 · Đi muộn', kq: '✓ Đã ghi nhận · Trần Thu Hà · 03/12' },
  { ten: 'Mai Đức Long', bac: '', ls: 0 },
];
/* Lịch sử 4 cột — Nguyễn Gia Hân, đủ kiểu Kết quả */
const LS_HAN = [
  ['14/12', 'BTVN — Nộp thiếu', 'L R W1', '<span class="v42-kq-cho">○ Chờ GVCN quyết · hạn 19/12/26</span>', '—'],
  ['10/12', 'Nhắc nhở: Quên sách', '', '<span class="text-dim">Chỉ nhắc nhở</span>', '—'],
  ['08/12', 'Thái độ — Nói chuyện riêng', 'S', '<span class="text-ok">✓ Đã ghi nhận</span> · Trần Thu Hà · 09/12', '—'],
  ['18/11', 'BTVN — Nộp thiếu', 'L', '<a class="link v42-lan" href="#">RP2 · 21/11</a>', '<span class="text-ok">✓</span> 23/11 · Vũ Thanh Mai'],
  ['17/11', 'Đi muộn', '', '<a class="link v42-lan" href="#">RP2 · 21/11</a>', '<span class="text-ok">✓</span> 23/11 · Vũ Thanh Mai'],
  ['06/10', 'BTVN — Chép bài', 'R', '<span class="text-dim">Không xử lý</span>', '—'],
  ['29/09', 'Thái độ', 'S', '<span class="text-faint v42-thu-hoi">Đã thu hồi</span>', '—'],
  ['10/09', 'BTVN — Nộp thiếu', 'W1', '<a class="link v42-lan" href="#">RP1 · 14/09</a>', '<span class="text-ok">✓</span> 16/09 · Vũ Thanh Mai'],
];

/* ---------- TAB CON + THANH CÔNG CỤ ---------- */
function tabCon(dang, o) {
  return `<div role="tablist" aria-label="Ý thức" class="relative flex gap-1 border-b max-sm:[scrollbar-width:none] overflow-x-auto overflow-y-hidden pt-1" style="border-color: var(--line);">`
    + `<button type="button" role="tab" aria-selected="${dang === 'vp'}" ${TAB}${dang === 'vp' ? TAB_ON : TAB_OFF}>Vi phạm / Nhắc nhở${soTab(o.soVp, o.vpLate)}</button>`
    + `<button type="button" role="tab" aria-selected="${dang === 'th'}" ${TAB}${dang === 'th' ? TAB_ON : TAB_OFF}>Tình hình học tập${soTab(o.soTh)}</button></div>`;
}
const CHIP_ON = 'class="inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-lg border px-3 text-sm max-sm:h-11 border-[color:var(--accent)] bg-[color:var(--accent-soft)] font-bold text-[color:var(--accent)] shadow-[inset_0_0_0_1px_var(--accent)]"';
const CHIP_OFF = 'class="inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-lg border px-3 text-sm max-sm:h-11 border-[color:var(--o-nhap-vien)] bg-[color:var(--o-nhap-nen)] font-medium text-slate-100"';
function thanh(o) {
  const loc = o.loc ? `<div role="group" aria-label="Lọc học viên" class="flex flex-wrap gap-2"><button type="button" aria-pressed="true" ${CHIP_ON}>Tất cả <span class="tabular-nums">${o.loc[0]}</span></button><button type="button" aria-pressed="false" ${CHIP_OFF}>Việc của tôi <span class="tabular-nums">${o.loc[1]}</span></button></div>` : '';
  const nut = (o.nut || []).map(([chu, chinh]) => chu === '⋯'
    ? `<span class="relative inline-flex"><button type="button" title="Thao tác khác" aria-label="Thao tác khác" aria-haspopup="menu" aria-expanded="${o.moMenu ? 'true' : 'false'}" class="btn h-9 min-w-[36px] max-sm:h-11 max-sm:min-w-[44px]">⋯</button>${o.moMenu ? '<div role="menu" class="v42-menu card"><button type="button" role="menuitem">Xác nhận / sửa cấp bậc</button><button type="button" role="menuitem">Chọn nhiều</button></div>' : ''}</span>`
    : `<button type="button" class="btn${chinh ? ' btn-primary max-sm:order-first' : ''} h-9 max-sm:h-11 max-sm:flex-1">${chu}</button>`).join('');
  return `<div class="flex flex-wrap items-center gap-2.5 py-3">${loc}${o.tim === false ? '' : '<input type="search" class="field h-9 w-[200px] py-1 max-sm:h-11 max-sm:w-full" aria-label="Tìm HV" placeholder="Tìm HV" autocomplete="off">'}${nut ? `<span class="ml-auto flex flex-wrap items-center gap-2 max-sm:order-first max-sm:ml-0 max-sm:w-full">${nut}</span>` : ''}</div>`;
}

/* ---------- TAB VI PHẠM / NHẮC NHỞ ---------- */
function dongCho(e, o) {
  const luat = e.batBuoc ? '<p class="v42-luat text-late">3 vi phạm trong 2 tuần — phải xử lý</p>'
    : e.them1 ? '<p class="v42-luat text-soon">Thêm 1 vi phạm trong 2 tuần → phải xử lý</p>' : '';
  const nut = o.lam
    ? `<span class="v42-nut">${e.batBuoc ? '' : '<button type="button" class="btn h-9 max-sm:h-11">Chỉ ghi nhận</button>'}<button type="button" class="btn btn-primary h-9 max-sm:h-11">Xử lý</button></span>`
    : '<span class="v42-nut"></span>';
  const ls = o.moLs === e.id ? `<div class="v42-ls-mo">${bangLs(LS_HAN)}</div>` : '';
  return `<div class="v42-dong v42-dong-cho" role="button" tabindex="0" aria-label="Mở việc Vi phạm · ${e.ten}">
    <span class="v42-em">${ten(e.ten)}<span class="v42-em-phu">${bac(e.bac)}${lsNut(e.ls, e.ten, o.moLs === e.id)}</span></span>
    <span class="v42-vp"><span class="v42-nhan-o">${e.vp.length} vi phạm chờ quyết${e.ghi ? ` · ${e.ghi.length} đã ghi nhận trong 2 tuần` : ''}</span><ul class="v42-ds-vp">${e.vp.map((v) => vp(...v)).join('')}${(e.ghi || []).map((v) => vp(...v)).join('')}</ul>${luat}</span>
    <span class="v42-han-o"><span class="v42-nhan-o v42-chi-dt">Hạn</span>${han(e.han)}</span>${nut}<span class="v42-ls-duoi">${lsNut(e.ls, e.ten, o.moLs === e.id)}</span></div>${ls}`;
}
const laCuaBan = (e, vai) => vai === 'tvv' && e.ai === 'Vũ Thanh Mai';
function dongDang(e, vai) {
  const ban = laCuaBan(e, vai);
  return `<div class="v42-dong v42-dong-dang${ban ? ' v42-cua-ban' : ''}" role="button" tabindex="0" aria-label="Mở tuyến xử lý · ${e.ten}">
    <span class="v42-em">${ten(e.ten)}<span class="v42-em-phu">${bac(e.bac)}${lsNut(e.ls, e.ten)}</span></span>
    <span class="v42-vp"><span class="v42-nhan-o">Trong đợt xử lý · ${e.vp.length}</span><ul class="v42-ds-vp">${e.vp.map((v) => vp(...v)).join('')}</ul></span>
    <span class="v42-da"><span class="v42-nhan-o v42-chi-dt">Đã xử lý</span><b>${e.da}</b></span>
    <span class="v42-buoc">${cc(e.xong, e.tong)}<span><a class="link v42-buoc-ten" href="#">${e.buoc}</a> <span class="text-dim">· ${e.ai}</span>${ban ? ' <span class="v42-ban">Bạn</span>' : ''}</span></span>
    <span class="v42-han-o"><span class="v42-nhan-o v42-chi-dt">Hạn</span>${han(e.han)}</span><span class="v42-ls-duoi">${lsNut(e.ls, e.ten)}</span></div>`;
}
function dongKhac(e, moLs) {
  return `<div class="v42-dong v42-dong-khac">
    <span class="v42-em">${ten(e.ten)}<span class="v42-em-phu">${bac(e.bac)}${e.ls ? lsNut(e.ls, e.ten, moLs) : ''}</span></span>
    ${e.ls ? `<span class="v42-gan"><span class="text-dim">${e.gan}</span><span class="v42-gan-kq">${e.kq}</span></span>` : '<span class="v42-gan text-faint">Chưa có vi phạm</span>'}${e.ls ? `<span class="v42-ls-duoi">${lsNut(e.ls, e.ten, moLs)}</span>` : ''}</div>`
    + (moLs ? `<div class="v42-ls-mo">${bangLs(LS_HAN)}</div>` : '');
}
function bangLs(rows) {
  return `<table class="v42-ls"><thead><tr><th>Ngày</th><th>Vi phạm</th><th>Kết quả</th><th>Trao đổi với PH</th></tr></thead><tbody>${rows.map(([d, l, k, kq, ph]) =>
    `<tr><td class="v42-ngay">${d}</td><td><span class="v42-loai">${l}</span> ${kns(k)}</td><td data-n="Kết quả">${kq}</td><td data-n="Trao đổi với PH">${ph}</td></tr>`).join('')}</tbody></table>`;
}
function tabViPham(o) {
  const ai = o.vai === 'gvcn' ? 'Chờ bạn quyết' : 'Chờ GVCN quyết';
  const cho = o.cho ?? CHO;
  const khac = o.khac ?? KHAC;
  const dauCot = (cot) => `<div class="v42-dau-cot ${cot}" aria-hidden="true">${{ cho: '<span>Học viên</span><span>Vi phạm chờ quyết</span><span>Hạn</span><span></span>', dang: '<span>Học viên</span><span>Vấn đề</span><span>Đã xử lý</span><span>Bước đang làm</span><span>Hạn</span>' }[cot]}</div>`;
  let h = '';
  const cuaBan = DANG.filter((e) => laCuaBan(e, o.vai)), dang = DANG.filter((e) => !laCuaBan(e, o.vai));
  if (cuaBan.length && o.dang !== false) h += nhom('Chờ bạn trao đổi với PH', `${cuaBan.length} HV`, `<div class="v42-bang">${dauCot('dang')}${cuaBan.map((e) => dongDang(e, o.vai)).join('')}</div>`);
  if (cho.length) h += nhom(ai, `${cho.length} HV`, `<div class="v42-bang${o.vai === 'gvcn' ? '' : ' v42-doc'}">${dauCot('cho')}${cho.map((e) => dongCho(e, { lam: o.vai === 'gvcn', moLs: o.moLs })).join('')}</div>`);
  if (o.dang !== false && dang.length) h += nhom('Đang xử lý', `${dang.length} HV`, `<div class="v42-bang">${dauCot('dang')}${dang.map((e) => dongDang(e, o.vai)).join('')}</div>`);
  h += nhom('Các HV khác', `${khac.length} HV`, `<div class="v42-bang v42-bang-gon">${khac.map((e) => dongKhac(e, o.moLsKhac === e.ten)).join('')}</div>`);
  return h;
}

/* ---------- TAB TÌNH HÌNH HỌC TẬP ---------- */
const CHIP_HOI = '<span class="inline-flex h-5 items-center whitespace-nowrap rounded border px-[7px] text-xs font-semibold border-[color:var(--line-strong)] bg-doing-bg text-doing">TVV hỏi</span>';
const CHIP_BAO = '<span class="inline-flex h-5 items-center whitespace-nowrap rounded border px-[7px] text-xs font-semibold border-[color:var(--accent)] bg-[color:var(--accent-soft)] text-[color:var(--accent-strong)]">Báo tình hình</span>';
const CHIP_SOS = (lv, m) => `<span class="v42-sos">SOS ${lv} · ${m}</span>`;
const LUOT = {
  hoi: { em: 'Lê Hoàng Nam', chip: CHIP_HOI, chu: 'PH hỏi dạo này em làm BTVN đủ chưa, có cần kèm thêm R không?', tu: 'Vũ Thanh Mai · 14/12', han: '16/12/26', ai: 'gvcn', cua: 'tvv' },
  bao: { em: 'Trần Minh Khôi', chip: CHIP_BAO, chu: 'Em hay ngủ gật tiết L, điểm nghe tuần này giảm rõ. Nhờ TVV báo PH.', tu: 'Lê Minh Khoa · 11/12', han: '15/12/26', ai: 'tvv', cua: 'gvbm' },
};
function dongLuot(x, vai) {
  const toiLam = x.ai === vai;
  const buoc = toiLam
    ? `<span class="v42-buoc-th"><span class="text-[13px] text-dim">hạn ${han(x.han)}</span><button type="button" class="btn btn-primary h-9 max-sm:h-11">${x.ai === 'gvcn' ? 'Ghi kết quả' : 'Ghi kết quả báo PH'}</button></span>`
    : `<span class="v42-buoc-th"><span class="text-[13px] text-slate-500">○ Chờ ${x.ai === 'gvcn' ? 'GVCN <b class="font-semibold text-slate-300">Trần Thu Hà</b>' : 'TVV <b class="font-semibold text-slate-300">Vũ Thanh Mai</b>'}</span><span class="text-[13px] text-dim">hạn ${han(x.han)}</span>${(x.cua === vai) ? '<span class="v42-sua-rut"><button type="button" class="link-nho">Sửa</button><button type="button" class="link-nho">Rút</button></span>' : ''}</span>`;
  return `<div class="v42-dong v42-dong-th"><span class="v42-em">${ten(x.em)}</span>
    <span class="v42-luot">${x.chip}<span class="v42-luot-chu">${x.chu}</span><span class="text-xs text-slate-500">${x.tu}</span></span>${buoc}</div>`;
}
/* SOS cùng nguồn với đầu trang (SOS 4: SOS 1 · 1 em, SOS 2 · 3 em) và Phối hợp SOS ở Công việc */
const DONG_XONG = [
  `<div class="v42-dong v42-dong-th"><span class="v42-em">${ten('Nguyễn Gia Hân')}</span><span class="v42-luot">${CHIP_SOS(2, 'MT2')}<span class="v42-luot-chu">đang ở <b>GVCN lập Case</b> · Trần Thu Hà</span></span><span class="v42-buoc-th"><a class="link v42-mo-tuyen" href="#">Mở tuyến</a></span></div>`,
  `<div class="v42-dong v42-dong-th"><span class="v42-em">${ten('Nguyễn Gia Hân')}</span><span class="v42-luot">${CHIP_SOS(1, 'MT1')}<span class="v42-luot-chu">đang ở <b>TVV trao đổi với PH</b> · Vũ Thanh Mai</span></span><span class="v42-buoc-th"><a class="link v42-mo-tuyen" href="#">Mở tuyến</a></span></div>`,
  `<div class="v42-dong v42-dong-th"><span class="v42-em">${ten('Phạm Bảo Anh')}</span><span class="v42-luot">${CHIP_SOS(2, 'MT2')}<span class="v42-luot-chu">đang ở <b>Meeting</b> · Phan Quốc Bảo</span></span><span class="v42-buoc-th"><a class="link v42-mo-tuyen" href="#">Mở tuyến</a></span></div>`,
  `<div class="v42-dong v42-dong-th"><span class="v42-em">${ten('Đặng Thu Trang')}</span><span class="v42-luot">${CHIP_SOS(2, 'MT2')}<span class="v42-luot-chu">đang ở <b>GVBM lập PA</b> · Lê Minh Khoa</span></span><span class="v42-buoc-th"><a class="link v42-mo-tuyen" href="#">Mở tuyến</a></span></div>`,
  `<div class="v42-dong v42-dong-th"><span class="v42-em">${ten('Hồ Anh Thư')}</span><span class="v42-luot">${CHIP_SOS(1, 'MT2')}<span class="v42-luot-chu">đang ở <b>GVCN lập Case</b> · Trần Thu Hà</span></span><span class="v42-buoc-th"><a class="link v42-mo-tuyen" href="#">Mở tuyến</a></span></div>`,
  `<div class="v42-dong v42-dong-th"><span class="v42-em">${ten('Võ Quốc Việt')}</span><span class="v42-luot">${CHIP_BAO}<span class="v42-luot-chu">Em quên ôn R ở nhà, 2 bài đọc gần nhất dưới 5.</span><span class="text-xs text-slate-500">Đỗ Quang Huy · 02/12</span></span><span class="v42-buoc-th"><span class="text-sm font-semibold text-ok">✓ Đã báo PH · 04/12</span><span class="text-[13px] text-slate-300">PH đã nắm, sẽ nhắc em ôn R buổi tối.</span></span></div>`,
  `<div class="v42-dong v42-dong-th"><span class="v42-em">${ten('Bùi Ngọc Diệp')}</span><span class="v42-luot">${CHIP_HOI}<span class="v42-luot-chu">PH muốn biết W của em có lên không.</span><span class="text-xs text-slate-500">Vũ Thanh Mai · 05/12</span></span><span class="v42-buoc-th"><span class="text-sm font-semibold text-ok">✓ Đã trả lời · 06/12</span><span class="text-[13px] text-slate-300">Em tiến bộ, W lên 5.5 ở bài gần nhất.</span></span></div>`,
  `<div class="v42-dong v42-dong-th"><span class="v42-em">${ten('Võ Quốc Việt')}</span><span class="v42-luot">${CHIP_SOS(1, 'MT1')}<span class="v42-luot-chu"><span class="text-ok">✓</span> xong 20/11</span></span><span class="v42-buoc-th"><a class="link v42-mo-tuyen" href="#">Mở tuyến</a></span></div>`,
];
function tabTinhHinh(o) {
  const vai = o.vai;
  if (o.rong) return `<p class="v42-rong">Lớp chưa có lượt Báo / Hỏi tình hình hay SOS nào.</p>`;
  const cua = Object.values(LUOT).filter((x) => x.ai === vai);
  const khac = Object.values(LUOT).filter((x) => x.ai !== vai);
  let h = '';
  if (cua.length) h += nhom(vai === 'tvv' ? 'Chờ bạn báo PH' : 'Chờ bạn trả lời', `${cua.length} lượt`, `<div class="v42-bang">${cua.map((x) => dongLuot(x, vai)).join('')}</div>`);
  h += nhom(cua.length ? 'Các lượt khác' : 'Các lượt', `${khac.length + DONG_XONG.length} lượt`, `<div class="v42-bang">${khac.map((x) => dongLuot(x, vai)).join('')}${DONG_XONG.join('')}</div>`);
  h += '<p class="v42-chua-co"><span class="text-faint">Chưa có lượt:</span> Mai Đức Long</p>';
  return h;
}

/* ---------- TRANG HỒ SƠ LỚP ---------- */
function vo(vai, main) {
  const n = NG[vai];
  return N.vo.replace('Tài khoản Trần Thu Hà', `Tài khoản ${n.ten}`)
    .replace(/(place-items-center rounded-full text-\[13px\] font-bold sm:hidden" style="[^"]*">)L</, `$1${n.tat}<`)
    .replace('truncate text-slate-200 sm:inline">Trần Thu Hà<', `truncate text-slate-200 sm:inline">${n.ten}<`)
    .replace(/<main id="noi-dung"[^>]*><!--MAIN--><\/main>/, main.startsWith('<main') ? () => main : (m) => m.replace('<!--MAIN-->', () => main));
}
function trangLop(vai, noi, o = {}) {
  let l = N.lop;
  /* "Việc cần làm" đầu trang: chỉ GVCN có việc Ý thức ở lớp này */
  l = l.replace(/<section aria-label="Việc cần làm"[\s\S]*?<\/section>/, o.viec === false || !['gvcn', 'tvv'].includes(vai) ? '' : (m) => m
    .replace('2 việc</b>', `${o.soViec ?? 3} việc</b>`).replace('2 quá hạn</b>', `${o.soQua ?? 1} quá hạn</b>`)
    .replace('Ý thức · 2 · 2 việc', `Ý thức · ${o.soViec ?? 3}`).replace('title="2 việc"', `title="${o.soViec ?? 3} việc"`)
    .replace('<span class="tabular-nums">2</span>', `<span class="tabular-nums">${o.soViec ?? 3}</span>`)
    .replace(/ · <b class="tabular-nums text-late">0 quá hạn<\/b>/, '').replace(/aria-label="Quá hạn: (Ý thức · 0 · )?/, (m) => (o.soQua === 0 ? 'aria-label="' : m))
    .replace('border-late-line bg-late-bg text-late hover:brightness-110', o.soQua === 0 ? 'surface-2 text-slate-200 border-[color:var(--line-strong)] hover:brightness-110' : 'border-late-line bg-late-bg text-late hover:brightness-110'));
  /* tab lớn: "Ý thức & Phối hợp" → "Ý thức" */
  l = l.replace(/Ý thức &amp; Phối hợp<span title="2 quá hạn trong 2 việc"[\s\S]*?<\/span><\/span>/, `Ý thức${['gvcn', 'tvv'].includes(vai) && o.viec !== false ? soTab(o.soViec ?? 3, (o.soQua ?? 1) > 0) : ''}`)
    .replace('aria-label="Ý thức &amp; Phối hợp" class="space-y-4', 'aria-label="Ý thức" class="space-y-4')
    .replace('<!--NOI_DUNG-->', `<section class="[container-type:inline-size] v42-yt"><h2 class="sr-only">Ý thức</h2>${noi}</section>`);
  return vo(vai, l);
}
const NUT_VP = { gvcn: [['+ Vi phạm / Nhắc nhở', 1], ['⋯']], gvbm: [['+ Vi phạm / Nhắc nhở', 1]], tvv: [], admin: [] };
const NUT_TH = { gvcn: [['Báo tình hình', 1]], gvbm: [['Báo tình hình', 1]], tvv: [['Hỏi tình hình', 1]], admin: [] };
function lopVp(vai, o = {}) {
  const lam = vai === 'gvcn';
  const soVp = o.soVp ?? (lam ? 3 : vai === 'tvv' ? 1 : 0);
  const soTh = (lam || vai === 'tvv') && !o.rong ? 1 : 0;
  const soQua = o.soQua ?? (lam ? 1 : 0);   // TVV: bước "TVV trao đổi với PH" của Lê Hoàng Nam
  return trangLop(vai, tabCon('vp', { soVp, vpLate: soQua > 0, soTh })
    + thanh({ loc: (lam || vai === 'tvv') && soVp ? [9, soVp] : null, nut: NUT_VP[vai], tim: !o.rong, moMenu: o.moMenu })
    + (o.rong ? '<p class="v42-rong">Lớp chưa có vi phạm hay nhắc nhở nào.</p>' : tabViPham({ vai, ...o })), { ...o, soQua, soViec: soVp + soTh, viec: soVp + soTh > 0 });
}
function lopTh(vai, o = {}) {
  const lam = vai === 'gvcn' || vai === 'tvv';
  return trangLop(vai, tabCon('th', { soVp: vai === 'gvcn' ? 3 : vai === 'tvv' ? 1 : 0, vpLate: vai === 'gvcn', soTh: lam && !o.rong ? 1 : 0 })
    + thanh({ loc: lam && !o.rong ? [9, 1] : null, nut: NUT_TH[vai], tim: !o.rong })
    + tabTinhHinh({ vai, ...o }), { ...o, soQua: vai === 'gvcn' ? 1 : 0, soViec: (vai === 'gvcn' ? 3 : vai === 'tvv' ? 1 : 0) + (lam && !o.rong ? 1 : 0) });
}

/* ---------- TOAST (Toast.tsx) ---------- */
const toast = (chu) => `<div class="vung-toast fixed bottom-20 md:bottom-4 right-4 z-[100] flex max-w-[min(28rem,calc(100vw-2rem))] flex-col gap-2 v42-toast" role="status" aria-live="polite"><div class="card flex items-center gap-3 border py-3 pl-4 pr-2 text-sm shadow-xl" style="border-color: rgb(var(--ok-line-rgb));"><span class="text-ok" aria-hidden="true">✓</span><span>${chu}</span><button type="button" class="btn btn-sm btn-ghost">Hoàn tác</button></div></div>`;

/* ---------- PANEL VIỆC "Vi phạm · {em}" (khung XacNhanXuLyPanel) ---------- */
const P = N.panel;
const cat = (a, b) => { const i = P.indexOf(a); const j = P.indexOf(b, i); return P.slice(i, j); };
const P_DAU = P.slice(0, P.indexOf('<div class="pn-than'));
const P_FORM = cat('<div class="flex flex-col gap-4 border-t pt-3"', '</section></div>   <section class="bl muc-pn"');
const P_BL = cat('<section class="bl muc-pn"', '</div></div><footer');
const P_LS_NUT = cat('<button type="button" class="flex min-h-[44px] items-center gap-1.5 appearance-none border-0 border-t', '<div class="flex flex-col gap-4 border-t pt-3"');
function liVp(ngay, k, loai, ai, o = {}) {
  const hop = `<label class="-m-3 shrink-0 cursor-pointer p-3"><input type="checkbox" class="mt-0.5 block h-[18px] w-[18px] accent-[color:var(--accent)]" aria-label="Đưa vào xử lý: ${loai} ${ngay}"${o.tich ? ' checked' : ''}></label>`;
  return `<li class="min-h-[48px] px-3 py-2 text-sm text-slate-200"><div class="flex min-w-0 items-start gap-2">${hop}<div class="min-w-0 flex-1"><div class="grid grid-cols-[6rem_minmax(0,1fr)] gap-2 max-sm:grid-cols-1 max-sm:gap-0"><span class="whitespace-nowrap pt-px tabular-nums max-sm:pt-0 text-slate-400">${ngay}</span><span class="min-w-0">${k ? `<span class="mr-2 inline-flex h-5 min-w-[26px] shrink-0 items-center justify-center rounded border px-1 text-xs font-bold tabular-nums text-slate-300 surface-2" style="border-color: var(--line-strong);">${k}</span>` : ''}<span class="break-words">${loai}</span></span></div><div class="grid grid-cols-[6rem_minmax(0,1fr)] gap-2 max-sm:grid-cols-1"><span class="max-sm:hidden"></span><div class="min-w-0 text-xs text-slate-500">${o.phu ?? ai}</div></div></div></div></li>`;
}
/* KHỐI TUYẾN — đúng markup KhoiTuyen.tsx (không "?" trong panel, L15) */
const DAU_TB = { xong: '<svg viewBox="0 0 12 12"><path d="M2.5 6.2l2.3 2.3 4.7-4.9"></path></svg>', bo: '<svg viewBox="0 0 12 12"><path d="M3.5 3.5l5 5M8.5 3.5l-5 5"></path></svg>', dang: '', cho: '' };
const DOC_TB = { xong: 'Xong', dang: 'Đang ở bước này', cho: 'Chưa tới lượt', bo: 'Đã bỏ' };
const tb = (tt, tenB, ct, ng, ngay, muc = '') => `<li class="tb ${tt}"><span class="tb-dau" aria-hidden="true">${DAU_TB[tt]}</span><span class="tb-ten"><span class="sr-only">${DOC_TB[tt]}: </span>${tenB}</span><span class="tb-ct">${ct}</span><span class="tb-ng">${ng}</span><span class="tb-ngay${muc}">${ngay}</span><span class="tb-phu2"><span class="tb-phu2-t">${[ng, ct].filter(Boolean).join(' · ')}</span>${ngay ? `<span class="tb-ngay2${muc}">${ngay}</span>` : ''}</span></li>`;
function tuyen(o) {
  const ban = '<span class="ban">Bạn</span>';
  const qua = han(o.han).includes('text-late') ? ' qua' : '';
  const ds = o.xong
    ? tb('xong', 'GVCN quyết', 'Đã ghi nhận', ban, '15/12') + tb('bo', 'Head duyệt', 'không cần', 'Phan Quốc Bảo', '') + tb('bo', 'TVV trao đổi với PH', 'không cần', 'Vũ Thanh Mai', '')
    : tb('dang', 'GVCN quyết', o.batBuoc ? 'phải xử lý' : '', ban, `<span class="chu">hạn </span>${o.han}`, qua) + tb('cho', 'Head duyệt', '', 'Phan Quốc Bảo', '') + tb('cho', 'TVV trao đổi với PH', '', 'Vũ Thanh Mai', '');
  return `<section class="tn muc-pn" aria-label="Tuyến · Vi phạm · ${o.em}"><div class="tn-dau"><h3 class="muc-h">Tuyến</h3><span class="phai"><span class="tien">Xong <b>${o.xong ? '1/1' : '0/3'}</b></span></span></div><ul class="tn-ds">${ds}</ul></section>`;
}
const panel = (o) => panel0(o).replace(/<button[^>]*data-hd="nut-hd-noi"[^>]*>[\s\S]*?<\/button>/, '').replace(/\b(\d\d\/\d\d)\/20(\d\d)\b/g, '$1/$2').replace(/dd\/mm\/yyyy/g, 'dd/mm/yy');
function panel0(o) {
  const dau = P_DAU.replace('aria-label="Xử lý vi phạm"', `aria-label="Vi phạm · ${o.em}"`)
    .replace(/Xử lý · <a([^>]*)>Nguyễn Gia Hân<\/a>/, `Vi phạm · <a$1>${o.em}</a>`)
    .replace('<span class="min-w-0">MB FT 101</span>', `<span class="min-w-0">MB FT 101</span></span><span class="flex min-w-0 items-center"><span aria-hidden="true" class="w-5 flex-none text-center text-faint">·</span><span class="min-w-0">${o.bac || 'Chưa có bậc'}</span>`);
  const kgv = cat('<div role="group" aria-label="Trạng thái, phụ trách, hạn, theo dõi"', '<div class="vb muc-pn">')
    .replace('<span class="text-sm text-faint">Chưa có hạn</span>', `<span class="text-sm${o.xong ? ' text-dim' : ' font-semibold'}">${o.xong ? o.han : han(o.han)}</span>`);
  const moTa = `<div class="vb muc-pn"><div class="vb-dau"><h3 class="muc-h">Mô tả</h3></div><div class="vb-nd">${o.moTa}</div></div>`;
  const xong = o.xong ? `<p class="v42-da-ghi"><span class="text-ok">✓ Đã ghi nhận</span> · Trần Thu Hà · 15/12 <span class="text-dim">— ${o.cho.length} vi phạm, không lên bậc. Vẫn tích được để xử lý.</span></p>` : '';
  const dem = `<span aria-live="polite" class="ml-auto text-[13px] text-dim">Đưa vào xử lý <b class="font-semibold text-slate-100 tabular-nums">${o.xong ? 0 : o.dua}</b> / ${o.cho.length + (o.ghiNhan?.length || 0)}</span>`;
  const luat = o.luat ? `<p class="v42-luat ${o.luat[1]}">${o.luat[0]}</p>` : '';
  const ds = o.cho.map((v) => liVp(...v, o.xong ? { phu: `${v[3]} · <span class="text-ok">✓ Đã ghi nhận</span> · Trần Thu Hà · 15/12` } : { tich: 1 })).join('')
    + (o.ghiNhan?.length && !o.xong ? '<li class="v42-ghi-dau">Đã ghi nhận</li>' : '') + (o.ghiNhan || []).map((v) => liVp(v[0], v[1], v[2], v[3], { tich: o.tichGhiNhan, phu: `${v[3]} · <span class="text-ok">✓ Đã ghi nhận</span> · Trần Thu Hà · ${v[4]}` })).join('');
  const sec = `<section aria-label="Vi phạm" class="grid grid-cols-[minmax(0,1fr)] gap-2.5 rounded-[10px] border px-3.5 pb-2.5 pt-3 max-sm:px-2.5" style="background: var(--surface-2); border-color: var(--accent-line);"><div class="flex min-h-[30px] flex-wrap items-center gap-2.5"><h4 class="m-0 flex items-center gap-1.5 text-sm font-semibold">${o.xong ? 'Vi phạm' : 'Chờ quyết'}<span class="inline-grid h-5 min-w-[22px] place-items-center rounded-[10px] border px-1.5 text-xs font-semibold tabular-nums" style="background: var(--surface); border-color: var(--line-strong);">${o.xong ? o.cho.length + (o.ghiNhan?.length || 0) : o.cho.length}</span></h4>${dem}</div>${luat}<ul class="m-0 list-none divide-y divide-[color:var(--line)] rounded-lg border p-0" style="background: var(--surface); border-color: var(--line);">${ds}</ul>${P_LS_NUT.replace(/>2<\/span>/, `>${o.ls}</span>`)}${P_FORM.replace(/RP7 → RP8/g, `${o.bac} → ${o.ke}`).replace('RP8 · kế tiếp', `${o.ke} · kế tiếp`).replace('Giữ RP7', `Giữ ${o.bac}`).replace(/Report 8/g, o.ke.replace('RP', 'Report ').replace('WL', 'Warning Letter ')).replace('Nộp thiếu BTVN&quot;', `${o.cho[0][2]}&quot;`)}</section>`;
  const than = `<div class="pn-than min-h-0 flex-1 px-4 sm:px-5 pb-4 overflow-y-auto overscroll-contain"><div class="flex flex-col gap-4 pt-4"><div class="relative flex flex-col gap-4">${kgv}${xong}${moTa}${sec}${tuyen(o)}</div>${P_BL}</div></div>`;
  const chan = o.xong
    ? '<button type="button" class="btn min-h-[44px] sm:min-h-0">Đóng</button><span class="flex-1 max-sm:hidden"></span><button type="button" class="btn min-h-[40px] px-4">Bỏ ghi nhận</button><button type="button" class="btn btn-primary min-h-[40px] px-4 font-bold">Việc tiếp ›</button>'
    : `<button type="button" class="btn min-h-[44px] sm:min-h-0">Thôi</button><span class="flex-1 max-sm:hidden"></span>${o.batBuoc
      ? '<span class="v42-ly-do">3 vi phạm trong 2 tuần — phải xử lý</span>'
      : `<button type="button" class="btn min-h-[40px] px-4">Chỉ ghi nhận · ${o.cho.length} vi phạm</button>`}<button type="button" class="btn btn-primary min-h-[40px] px-4 font-bold">Lưu xử lý · ${o.dua} vi phạm</button>`;
  return `${dau}${than}<footer class="shrink-0 border-t" style="border-color: var(--line); background: var(--surface);"><div class="flex min-h-[52px] flex-wrap items-center gap-2 py-2 pl-5 pr-3 max-sm:px-4 max-sm:[&amp;&gt;.btn]:flex-1 max-sm:[&amp;&gt;.btn]:justify-center">${chan}</div></footer></div></div>`;
}
const PN_HAN = { em: 'Nguyễn Gia Hân', bac: 'RP2', ke: 'RP3', han: '19/12/26', ls: 8, dua: 1,
  moTa: '<b>Nguyễn Gia Hân</b> đang ở <b>RP2</b>. 1 vi phạm chờ quyết; nếu xử lý, bậc kế tiếp <b>RP3</b>.',
  luat: ['Thêm 1 vi phạm trong 2 tuần → phải xử lý', 'text-soon'],
  cho: [['14/12/26', 'L · R · W1', 'BTVN — Nộp thiếu', 'Lê Minh Khoa']],
  ghiNhan: [['08/12/26', 'S', 'Thái độ — Nói chuyện riêng', 'Ngô Bảo Ngọc', '09/12']] };
const PN_KHOI = { em: 'Trần Minh Khôi', bac: 'WL1', ke: 'WL2', han: '14/12/26', ls: 6, dua: 3, batBuoc: true, tichGhiNhan: true,
  moTa: '<b>Trần Minh Khôi</b> đang ở <b>WL1</b>. 3 vi phạm trong 2 tuần → bậc kế tiếp <b>WL2</b>.',
  luat: ['3 vi phạm trong 2 tuần — phải xử lý', 'text-late'],
  cho: [['09/12/26', 'L', 'BTVN — Nộp thiếu', 'Lê Minh Khoa'], ['11/12/26', '', 'Đi muộn', 'Trần Thu Hà']],
  ghiNhan: [['03/12/26', 'S', 'Thái độ — Dùng điện thoại', 'Ngô Bảo Ngọc', '04/12']] };
const coPanel = (nen, pn) => nen.replace('</main>', () => '</main>' + pn);   // panel phủ trên trang (đúng chỗ web gắn: sau main)

/* Công việc: nền trang Công việc thật (vai GVCN) */
function trangCv(o = {}) {
  const c = N.cv;
  const a = c.lastIndexOf('<section', c.indexOf('Phối hợp SOS'));
  const sos = c.slice(a, c.indexOf('</section>', a) + 10);
  const dong = (em, bac, ct, hn, cls, chon) => `<li class="cvA-sub"><div class="cvA-sub"><div data-hd="cv-dong" class="cvA-v${chon ? ' dang-chon' : ''}"><span class="cvA-lop">MB FT 101<span class="ml-1.5 inline-flex h-[18px] items-center rounded-[5px] border px-1.5 align-[1px] text-xs font-semibold text-dim" style="border-color: var(--line-strong);">MB</span></span><span class="cvA-ai"><button type="button" class="cvA-ten"><span>${em}</span></button>${bac ? `<span class="cv-nhan ${/^WL/.test(bac) ? 'cv-nhan-khan' : 'text-dim'}" style="${/^WL/.test(bac) ? '' : 'border-color: var(--line-strong);'}">${bac}</span>` : ''}</span><span class="cvA-ct"><span class="cv-kt">${ct}</span></span><span class="cvA-hn ${cls}">${hn}</span></div></div></li>`;
  const vp = sos.replace(/data-muc="phoi-hop"/, 'data-muc="vi-pham"').replace('aria-label="Phối hợp SOS"', 'aria-label="Vi phạm"').replace(/aria-controls="muc-phoi-hop"/, '')
    .replace('>Phối hợp SOS<', '>Vi phạm<').replace('id="muc-phoi-hop"', '')
    .replace('<b class="tabular-nums">3</b> quá hạn', '<b class="tabular-nums">1</b> quá hạn')
    .replace(/<ul class="cvA-sub">[\s\S]*<\/ul>/, () => '<ul class="cvA-sub">'
      + dong('Trần Minh Khôi', 'WL1', '<b class="cv-luot">2 vi phạm chờ quyết</b><span class="cv-them text-late">· phải xử lý</span>', '14/12/26', 'qua')
      + dong('Phạm Bảo Anh', '', '<b class="cv-luot">1 vi phạm chờ quyết</b>', '17/12/26', 'sap')
      + (o.xong ? '' : dong('Nguyễn Gia Hân', 'RP2', '<b class="cv-luot">1 vi phạm chờ quyết</b>', '19/12/26', '', true)) + '</ul>')
    .replace('<b class="font-semibold tabular-nums text-[color:var(--text)]">3</b> việc', `<b class="font-semibold tabular-nums text-[color:var(--text)]">${o.xong ? 2 : 3}</b> việc`);
  const so = o.xong ? 5 : 6;
  const cv = (c.slice(0, a) + vp + c.slice(a)).replace('Ý thức &amp; phối hợp · 3 việc', `Ý thức &amp; phối hợp · ${so} việc`).replace('cv-nhom-so do">3<', `cv-nhom-so do">${so}<`);
  const ON = 'border-[color:var(--hong)] font-bold text-[color:var(--dieu-huong-chu-mo)]"';
  const OFF = 'border-transparent font-medium text-[color:var(--dieu-huong-chu)] hover:bg-[color:var(--dieu-huong-hover)] hover:text-[color:var(--dieu-huong-chu-mo)]"';
  return vo('gvcn', cv).replace(`data-hd="nav-cong-viec" class="inline-flex h-14 shrink-0 items-center border-b-[3px] px-3 text-sm no-underline whitespace-nowrap transition-colors ${OFF}`, `aria-current="page" data-hd="nav-cong-viec" class="inline-flex h-14 shrink-0 items-center border-b-[3px] px-3 text-sm no-underline whitespace-nowrap transition-colors ${ON}`)
    .replace(`<a aria-current="page" data-hd="nav-hoc-vien" class="inline-flex h-14 shrink-0 items-center border-b-[3px] px-3 text-sm no-underline whitespace-nowrap transition-colors ${ON}`, `<a data-hd="nav-hoc-vien" class="inline-flex h-14 shrink-0 items-center border-b-[3px] px-3 text-sm no-underline whitespace-nowrap transition-colors ${OFF}`);
}

/* ---------- DANH SÁCH KHUNG ---------- */
const CHO_SAU = CHO.filter((e) => e.id !== 'han');
// sau Chỉ ghi nhận: số thanh trên + nút Nhắc việc giảm 1 (cùng nguồn với tab)
const sauGN = (h) => h.replace(/title="7 việc cần làm ngay, 4 quá hạn"([^>]*)>7</g, 'title="6 việc cần làm ngay, 4 quá hạn"$1>6<')
  .replace('Nhắc việc, 5 việc, 4 muộn', 'Nhắc việc, 4 việc, 4 muộn').replace('<span class="nv-so do" aria-hidden="true">5</span>', '<span class="nv-so do" aria-hidden="true">4</span>');
const KHAC_A5 = [
  { ten: 'Trần Minh Khôi', bac: 'WL2', ls: 7, gan: '11/12 · Đi muộn', kq: 'WL2 · 15/12' },
  { ten: 'Phạm Bảo Anh', bac: '', ls: 1, gan: '12/12 · Thái độ — Dùng điện thoại', kq: '✓ Đã ghi nhận · Trần Thu Hà · 15/12' },
  { ten: 'Nguyễn Gia Hân', bac: 'RP2', ls: 8, gan: '14/12 · BTVN — Nộp thiếu', kq: '✓ Đã ghi nhận · Trần Thu Hà · 15/12' }, ...KHAC];
const KHAC_SAU = [{ ten: 'Nguyễn Gia Hân', bac: 'RP2', ls: 8, gan: '14/12 · BTVN — Nộp thiếu', kq: '✓ Đã ghi nhận · Trần Thu Hà · 15/12' }, ...KHAC];
const MK = [
  { id: 'a1', p: 'a', t: 'GVCN · Vi phạm / Nhắc nhở', k: () => lopVp('gvcn'),
    g: 'Ba nhóm theo việc: <b>Chờ bạn quyết</b> (hạn gần trước) · Đang xử lý (chỉ đọc, làm trong tuyến) · Các HV khác (một dòng / em). Khôi đủ 3 / 2 tuần: không có "Chỉ ghi nhận". Câu "Thêm 1 vi phạm…" chỉ ở em còn thiếu 1. Bấm dòng chờ = mở panel việc tại chỗ (c1).' },
  { id: 'a8', p: 'a', t: 'GVCN · mở Lịch sử một em', k: () => lopVp('gvcn', { moLs: 'han' }),
    g: 'Lịch sử 4 cột Ngày · Vi phạm · Kết quả · Trao đổi với PH, đủ kiểu Kết quả. "RP2 · 21/11 ›" mở lần xử lý đó (tuyến, N238). Hai vi phạm chung một lần xử lý: mỗi dòng đều chỉ tới lần đó.' },
  { id: 'a9', p: 'a', t: 'GVCN · ⋯ mở', k: () => lopVp('gvcn', { moMenu: true }),
    g: 'N250: hộp nhỏ mở ngay dưới nút ⋯ đã bấm, mép phải theo nút. Giữ hai thao tác cũ: Xác nhận / sửa cấp bậc · Chọn nhiều (N236, khi ≥ 2 em gộp được).' },
  { id: 'a2', p: 'a', t: 'GV bộ môn · Vi phạm', k: () => lopVp('gvbm'),
    g: 'Nhóm đổi tên "Chờ GVCN quyết"; không nút Chỉ ghi nhận / Xử lý; không bộ lọc "Việc của tôi" (không có việc, U5). Nút: + Vi phạm / Nhắc nhở.' },
  { id: 'a3', p: 'a', t: 'TVV · Vi phạm', k: () => lopVp('tvv'),
    g: 'Nhóm có việc của TVV lên đầu: <b>Chờ bạn trao đổi với PH</b> (nhãn Bạn) → mở tuyến; rồi Chờ GVCN quyết (chỉ đọc) · Đang xử lý · Các HV khác. Việc vẫn nằm ở Công việc của TVV.' },
  { id: 'a4', p: 'a', t: 'Admin · Vi phạm (chỉ đọc)', k: () => lopVp('admin'),
    g: 'Không nút nào trong tab (đặc tả mục 5). Dòng vẫn bấm được để xem.' },
  { id: 'a5', p: 'a', t: 'GVCN · lớp không ai chờ quyết', k: () => lopVp('gvcn', { cho: [], khac: KHAC_A5, soVp: 0, soQua: 0 }),
    g: 'Không vẽ nhóm "Chờ bạn quyết" rỗng; không bộ lọc; tab không số. "Việc cần làm" đầu trang ẩn.' },
  { id: 'a6', p: 'a', t: 'GVCN · sau Chỉ ghi nhận', k: () => sauGN(lopVp('gvcn', { cho: CHO_SAU, khac: KHAC_SAU, soVp: 2 })) + toast('Đã ghi nhận 1 vi phạm · Nguyễn Gia Hân'),
    g: 'Bấm "Chỉ ghi nhận" ở dòng (không mở panel): Gia Hân xuống "Các HV khác" với "✓ Đã ghi nhận · Trần Thu Hà · 15/12"; số tab 3 → 2; toast Hoàn tác (đúng Toast web).' },
  { id: 'a7', p: 'a', t: 'GVCN · lớp chưa có gì', k: () => lopVp('gvcn', { rong: true, soVp: 0, soQua: 0 }),
    g: 'Một dòng chữ, không bảng rỗng; nút "+ Vi phạm / Nhắc nhở" vẫn ở thanh.' },
  { id: 'ma1', p: 'a', n: 375, t: 'GVCN · Vi phạm', k: () => lopVp('gvcn'), g: '375: dòng xếp dọc — tên + bậc · vi phạm · hạn · hai nút cao 44 chia đôi.' },
  { id: 'ma2', p: 'a', n: 375, t: 'GVCN · Lịch sử một em', k: () => lopVp('gvcn', { moLs: 'han' }), g: '375: bảng lịch sử thành thẻ từng dòng, nhãn Kết quả / Trao đổi với PH đứng trước giá trị.' },
  { id: 'b1', p: 'b', t: 'GVCN · Tình hình học tập', k: () => lopTh('gvcn'),
    g: 'Lượt chờ người xem trả lời lên đầu ("Chờ bạn trả lời", nút <b>Ghi kết quả</b> — chữ của web). SOS: mỗi lần lên SOS một dòng, "Mở tuyến ›" (một lối vào tuyến). Em chưa có lượt gom một dòng.' },
  { id: 'b2', p: 'b', t: 'TVV · Tình hình', k: () => lopTh('tvv'),
    g: 'TVV: "Chờ bạn báo PH" + nút <b>Ghi kết quả báo PH</b> (chữ web); nút thanh "Hỏi tình hình".' },
  { id: 'b3', p: 'b', t: 'GV bộ môn · Tình hình', k: () => lopTh('gvbm'),
    g: 'Lượt của chính mình có Sửa · Rút; không có lượt chờ mình → không nhóm "Chờ bạn…". Nút thanh "Báo tình hình".' },
  { id: 'b4', p: 'b', t: 'Admin · Tình hình (chỉ đọc)', k: () => lopTh('admin'), g: 'Không nút.' },
  { id: 'b5', p: 'b', t: 'GVCN · Tình hình rỗng', k: () => lopTh('gvcn', { rong: true }), g: 'Một dòng chữ; nút "Báo tình hình" vẫn ở thanh.' },
  { id: 'mb1', p: 'b', n: 375, t: 'GVCN · Tình hình', k: () => lopTh('gvcn'), g: '375.' },
  { id: 'c1', p: 'c', t: 'Panel việc · ca thường (từ Công việc)', k: () => coPanel(trangCv(), panel(PN_HAN)),
    g: 'Khung XacNhanXuLyPanel. Tiêu đề "Vi phạm · {em}"; Hạn thật; mục "Chờ quyết". Vi phạm "Đã ghi nhận" còn trong 2 tuần hiện chưa tích, tích được. Chân: Thôi · <b>Chỉ ghi nhận · 1 vi phạm</b> (phụ) · Lưu xử lý (chính).' },
  { id: 'c2', p: 'c', t: 'Panel việc · đủ 3 / 2 tuần (từ tab lớp)', k: () => coPanel(lopVp('gvcn'), panel(PN_KHOI)),
    g: 'Bắt buộc: nút "Chỉ ghi nhận" ẩn, lý do đặt đúng chỗ nút. Ba vi phạm làm nên ngưỡng tích sẵn (cả vi phạm đã ghi nhận 03/12). Mở từ tab lớp: cùng panel, không panel lồng.' },
  { id: 'c3', p: 'c', t: 'Panel việc · sau Chỉ ghi nhận', k: () => sauGN(coPanel(trangCv({ xong: true }), panel({ ...PN_HAN, xong: true, luat: null, moTa: '<b>Nguyễn Gia Hân</b> giữ bậc <b>RP2</b>.' }))) + toast('Đã ghi nhận 1 vi phạm · Nguyễn Gia Hân'),
    g: 'N251: cùng panel, cùng nội dung + một dòng "✓ Đã ghi nhận · Trần Thu Hà · 15/12". Vẫn tích vi phạm + xử lý được (tích → nút Lưu xử lý · n). Tuyến: bước GVCN ✓, hai bước sau × không cần. Chân Đóng · Bỏ ghi nhận (= về chưa xong) · Việc tiếp ›. Toast Hoàn tác.' },
  { id: 'mc1', p: 'c', n: 375, t: 'Panel · ca thường', k: () => coPanel(trangCv(), panel(PN_HAN)), g: '375: panel toàn màn; chân hai nút chia đôi.' },
  { id: 'mc2', p: 'c', n: 375, t: 'Panel · bắt buộc', k: () => coPanel(lopVp('gvcn'), panel(PN_KHOI)), g: '375.' },
];
const PHAN = { a: 'a · Tab Vi phạm / Nhắc nhở', b: 'b · Tab Tình hình học tập', c: 'c · Panel việc Vi phạm' };

/* ---------- vẽ ---------- */
const m = MK.find((x) => x.id === Q.get('k')) || MK[0];
document.documentElement.dataset.theme = MAU === 'sang' ? 'light' : 'dark';
document.getElementById('root').innerHTML = m.k();
if (!CHUP) {
  const d = document.createElement('aside');
  d.className = 'v42-dai';
  d.innerHTML = `<details open><summary>v42 · ${m.id} · ${m.t} · ${m.n || 1440} ${MAU === 'sang' ? 'sáng' : 'tối'}</summary><p>${m.g}</p>`
    + Object.entries(PHAN).map(([p, t]) => `<h3>${t}</h3>${MK.filter((x) => x.p === p).map((x) => `<a href="?k=${x.id}&mau=${x.n ? 'sang' : 'toi'}"${x === m ? ' aria-current="true"' : ''}>${x.id} · ${x.n || 1440} · ${x.t}</a>`).join('')}`).join('')
    + '<p class="v42-dai-phu">Nền vàng = chú thích, không lên web. 375 mở ở cửa sổ hẹp 375.</p></details>';
  document.body.appendChild(d);
}
window.MK_DS = MK.map((x) => ({ id: x.id, n: x.n || 1440 }));
