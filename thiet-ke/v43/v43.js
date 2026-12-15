/* v43 · Việc tay phần B — dựng từng khung trên KHUÔN web thật (khuon.js) rồi thêm hàng ảnh / xem to.
   khung.html?k=<mã> vẽ một khung đúng bề ngang thật (1440 hoặc 375). Tên trong khuôn đã giả hoá. Hôm nay 15/12/26. */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const IC = {
  x: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>',
  canh: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.5 14 13H2zM8 6.5v3M8 11.2v.1"/></svg>',
  tai: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.5v8M4.5 7 8 10.5 11.5 7M3 13.5h10"/></svg>',
  go: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 9h5.8l.6-9"/></svg>',
  trai: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4.5 7 10l5.5 5.5"/></svg>',
  phai: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7.5 4.5 13 10l-5.5 5.5"/></svg>',
  soDs: '<svg aria-hidden="true" viewBox="0 0 16 16" class="h-4 w-4 fill-none stroke-current" stroke-width="1.6"><path d="M7 4h6.5M7 8h6.5M7 12h6.5"/><text x="1" y="5.6" font-size="5.2" font-weight="700" fill="currentColor" stroke="none" font-family="Inter,sans-serif">1</text><text x="1" y="9.6" font-size="5.2" font-weight="700" fill="currentColor" stroke="none" font-family="Inter,sans-serif">2</text><text x="1" y="13.6" font-size="5.2" font-weight="700" fill="currentColor" stroke="none" font-family="Inter,sans-serif">3</text></svg>',
};

/* ---------- ảnh mẫu (SVG, như ảnh chụp màn hình / ảnh điện thoại) ---------- */
const svgUri = (w, h, body) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="Be Vietnam Pro, Segoe UI, sans-serif">${body}</svg>`);
function lich(tieu, o, mau) {
  const cot = ['', 'T2', 'T3', 'T4', 'T5', 'T6'], ca = ['17:30', '19:00', '20:30'];
  let b = `<rect width="960" height="600" fill="#f6f7fb"/><rect width="960" height="64" fill="#273c8f"/><text x="28" y="41" font-size="24" font-weight="700" fill="#fff">${tieu}</text>`;
  cot.forEach((c, i) => { if (i) b += `<text x="${80 + (i - 1) * 176 + 88}" y="104" font-size="18" font-weight="600" fill="#3a4561" text-anchor="middle">${c}</text>`; });
  ca.forEach((c, j) => { b += `<text x="20" y="${170 + j * 150}" font-size="17" fill="#3a4561">${c}</text>`; for (let i = 0; i < 5; i++) b += `<rect x="${84 + i * 176}" y="${124 + j * 150}" width="168" height="138" rx="8" fill="#fff" stroke="#d9deea"/>`; });
  for (const [i, j, chu, k] of o) {
    const x = 84 + i * 176, y = 124 + j * 150, nen = k === 'do' ? '#fbeaea' : k === 'xanh' ? '#e5f3ea' : '#eef1fa', vien = k === 'do' ? '#c0392b' : k === 'xanh' ? '#3d8b5f' : '#8c9cd6';
    b += `<rect x="${x}" y="${y}" width="168" height="138" rx="8" fill="${nen}" stroke="${vien}" stroke-width="${k ? 3 : 1}"/>`;
    chu.split('|').forEach((d, n) => { b += `<text x="${x + 14}" y="${y + 34 + n * 26}" font-size="${n ? 16 : 19}" font-weight="${n ? 500 : 700}" fill="#141a2b">${d}</text>`; });
  }
  if (mau) b += `<rect x="560" y="548" width="372" height="36" rx="18" fill="${mau[1]}"/><text x="746" y="572" font-size="16" font-weight="700" fill="#fff" text-anchor="middle">${mau[0]}</text>`;
  return svgUri(960, 600, b);
}
function chat() {
  let b = '<rect width="600" height="900" fill="#e9eef5"/><rect width="600" height="88" fill="#0068ff"/><text x="32" y="56" font-size="26" font-weight="700" fill="#fff">Nhóm GV FT 140</text>';
  const tin = [[0, 'Lớp FT 140 tối T4 chuyển sang phòng 5|từ tuần này nhé các thầy cô.'], [1, 'Đã nhận, em báo HV ạ.'], [1, 'Ok chị, T4 em lên phòng 5.'], [0, 'Cảm ơn mọi người!']];
  let y = 130;
  for (const [ben, nd] of tin) { const d = nd.split('|'), h = 30 + d.length * 30, x = ben ? 180 : 28, w = 392; b += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="${ben ? '#d5e6ff' : '#fff'}"/>`; d.forEach((t, i) => { b += `<text x="${x + 20}" y="${y + 38 + i * 30}" font-size="21" fill="#141a2b">${t}</text>`; }); y += h + 24; }
  return svgUri(600, 900, b);
}
function bien() {
  const b = '<rect width="800" height="600" fill="#7c8696"/><rect width="800" height="600" fill="url(#g)"/><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9aa3b2"/><stop offset="1" stop-color="#596273"/></linearGradient></defs>'
    + '<rect x="250" y="70" width="300" height="470" rx="6" fill="#c9a777"/><rect x="270" y="90" width="260" height="430" rx="4" fill="#b8925f"/><circle cx="500" cy="320" r="10" fill="#e6d3a8"/>'
    + '<rect x="300" y="150" width="200" height="110" rx="8" fill="#fff"/><text x="400" y="200" font-size="34" font-weight="800" fill="#273c8f" text-anchor="middle">PHÒNG 5</text><text x="400" y="238" font-size="20" fill="#3a4561" text-anchor="middle">T4 · 19:00 · FT 140</text>';
  return svgUri(800, 600, b);
}
const ANH = {
  cu: { ten: 'lich-phong-3.png', src: lich('Lịch phòng 3 · W3 DEC', [[2, 1, 'FT 140|Cô Trang|TRÙNG CA', 'do'], [2, 1, 'FT 140|FT 138 · Thầy Bảo|TRÙNG CA', 'do'], [0, 1, 'FT 138|Thầy Bảo'], [4, 0, 'FT 141|Cô Hải Anh']], ['T4 19:00: 2 lớp', '#c0392b']) },
  moi: { ten: 'lich-moi.png', src: lich('Lịch mới · W3 DEC', [[2, 1, 'FT 140 → P5|Cô Trang|Phòng 5', 'xanh'], [0, 1, 'FT 138|Thầy Bảo'], [4, 0, 'FT 141|Cô Hải Anh']], ['Đã đổi FT 140', '#3d8b5f']) },
  zalo: { ten: 'anh-zalo.jpg', src: chat() },
  phong: { ten: 'phong-5.jpg', src: bien() },
  gv: { ten: 'lich-gv-trang.png', src: lich('Lịch cô Trang · W3 DEC', [[2, 1, 'FT 140|Phòng 5', 'xanh'], [3, 2, 'FT 142|Phòng 2']]) },
};

/* ---------- thành phần ---------- */
/** m: { a: khoá ANH, so, tt: 'xong'|'tai'|'loi'|'tep', x: có ✕ } */
function oAnh(m, dsCuaO) {
  const a = ANH[m.a], li = document.createElement('li');
  li.className = `anh-o ${m.tt && m.tt !== 'xong' ? (m.tt === 'tai' ? 'tai' : 'loi') : ''}`;
  const nhan = m.tt === 'tai' ? `Ảnh ${m.so}, đang tải` : m.tt === 'loi' ? `Ảnh ${m.so}, tải lỗi` : m.tt === 'tep' ? `Ảnh ${m.so}, quá 4 MB` : `Xem ảnh ${m.so} to`;
  li.innerHTML = `<button type="button" class="anh" aria-label="${nhan}"><img src="${a.src}" alt="" loading="lazy"></button><span class="anh-so" aria-hidden="true">${m.so}</span>`
    + (m.tt === 'tai' ? '<span class="anh-tt" role="status"><span class="vong" aria-hidden="true"></span><b>Đang tải</b></span>' : '')
    + (m.tt === 'loi' ? `<span class="anh-tt"><b>${IC.canh}Tải lỗi</b><button type="button" class="anh-thu" aria-label="Thử lại ảnh ${m.so}">Thử lại</button></span>` : '')
    + (m.tt === 'tep' ? `<span class="anh-tt"><b>${IC.canh}Quá 4 MB</b></span>` : '')
    + (m.x ? `<button type="button" class="anh-x" aria-label="Gỡ ảnh ${m.so}" title="Gỡ ảnh ${m.so}">${IC.x}</button>` : '');
  if (!m.tt || m.tt === 'xong') $('.anh', li).addEventListener('click', (e) => { e.stopPropagation(); xemTo(dsCuaO, dsCuaO.indexOf(m), {}); });
  return li;
}
function hang(ds, soan) {
  const ul = document.createElement('ul');
  ul.className = `ha${soan ? ' ha-soan' : ''}`;
  ul.setAttribute('aria-label', 'Ảnh');
  ds.forEach((m) => ul.appendChild(oAnh(m, ds)));
  return ul;
}
/** Ô SOẠN: hàng ảnh trong khung ô (giữa chữ và thanh). */
function ganSoan(vbSoan, ds, loi) {
  const o = $('.vb-soan-o', vbSoan);
  o.classList.add('co-anh');
  o.after(hang(ds, true));
  if (loi) { const p = document.createElement('p'); p.className = 'ha-loi'; p.setAttribute('role', 'alert'); p.textContent = loi; vbSoan.appendChild(p); }
}
/** Chỉ xem: hàng ảnh trong khung chữ, dưới chữ. */
function ganXem(vbNd, ds) { vbNd.appendChild(hang(ds, false)); }
function themNutSo(goc = document) {
  for (const t of $$('.vb-thanh', goc)) {
    const ds = $('button[aria-label="Danh sách"]', t);
    if (!ds || $('.so-ds', t)) continue;
    ds.insertAdjacentHTML('afterend', `<button type="button" class="so-ds" aria-label="Danh sách số" title="Danh sách số" aria-pressed="false">${IC.soDs}</button>`);
  }
}
function toast(chu, nut) {
  document.body.insertAdjacentHTML('beforeend', `<div class="mk-toast" role="status"><span class="flex-1">${chu}</span>${nut ? `<button type="button" class="btn btn-sm btn-ghost">${nut}</button>` : ''}<button type="button" class="btn btn-sm btn-ghost" aria-label="Đóng">✕</button></div>`);
}
/** Xem to: phủ trang; ← → chuyển trong ảnh của CÙNG ô; Esc / ✕ đóng; Tải về; Gỡ ảnh chỉ khi có quyền. */
function xemTo(ds, i, o) {
  $('.xt')?.remove();
  const anh = ds.filter((m) => !m.tt || m.tt === 'xong'), m = anh[i] ?? anh[0], k = anh.indexOf(m);
  const d = document.createElement('div');
  d.className = 'xt'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', `Ảnh ${m.so}`);
  d.innerHTML = `<div class="xt-dau"><div class="xt-ten"><b>Ảnh ${m.so}</b><span>${o.nguon ?? 'Mô tả · Lê Thu Vy dán 15/12/26 09:12'}</span></div>`
    + `<a class="xt-nut" href="${ANH[m.a].src}" download="${ANH[m.a].ten}">${IC.tai}<span class="chu-nut">Tải về</span></a>`
    + (o.go ? `<button type="button" class="xt-nut go" aria-label="Gỡ ảnh ${m.so}">${IC.go}<span class="chu-nut">Gỡ ảnh</span></button>` : '')
    + `<button type="button" class="xt-nut xt-dong" aria-label="Đóng (Esc)" title="Đóng (Esc)">${IC.x}</button></div>`
    + `<div class="xt-giua"><img src="${ANH[m.a].src}" alt="Ảnh ${m.so}: ${ANH[m.a].ten}"></div>`
    + `<div class="xt-duoi"><button type="button" class="xt-qua trai" aria-label="Ảnh trước" ${k === 0 ? 'disabled' : ''}>${IC.trai}</button>`
    + anh.map((x, j) => `<button type="button" class="xt-anh-nho" aria-label="Ảnh ${x.so}" aria-current="${j === k}"><img src="${ANH[x.a].src}" alt=""></button>`).join('')
    + `<span class="xt-so">${k + 1} / ${anh.length}</span><button type="button" class="xt-qua phai" aria-label="Ảnh sau" ${k === anh.length - 1 ? 'disabled' : ''}>${IC.phai}</button></div>`;
  document.body.appendChild(d);
  const di = (j) => { if (j >= 0 && j < anh.length) xemTo(ds, j, o); };
  $('.xt-dong', d).onclick = () => d.remove();
  $('.trai', d).onclick = () => di(k - 1); $('.phai', d).onclick = () => di(k + 1);
  $$('.xt-anh-nho', d).forEach((b, j) => { b.onclick = () => di(j); });
  d.onkeydown = (e) => { if (e.key === 'Escape') d.remove(); if (e.key === 'ArrowLeft') di(k - 1); if (e.key === 'ArrowRight') di(k + 1); };
  setTimeout(() => $('.xt-dong', d).focus());
}
function moTaSoan(chu) { /* thay chữ của ô soạn (giữ cấu trúc web) */ return chu; }
const khoiCo = (nhan) => $$('.vb').find((v) => $('.muc-h', v)?.textContent.trim() === nhan);
function cuonToi(el, khoi = 'center') { el?.scrollIntoView({ block: khoi }); }

/* ---------- dữ liệu từng ô ---------- */
const MO_TA_GIAO = [{ a: 'cu', so: 1, x: 1 }, { a: 'moi', so: 2, x: 1 }];
const KQ_LAM = [{ a: 'phong', so: 1, x: 1 }, { a: 'zalo', so: 2, x: 1 }];
const MO_TA_XEM = MO_TA_GIAO.map((m) => ({ ...m, x: 0 }));
const CHU_KQ = '<div>Đã đổi FT 140 sang phòng 5 từ T4 tuần này (ảnh 1).</div><div>GV đã nhận trong nhóm Zalo lớp (ảnh 2).</div>';
const CHU_KQ_XEM = '<span class="block">Đã đổi FT 140 sang phòng 5 từ T4 tuần này (ảnh 1).</span><span class="block">GV đã nhận trong nhóm Zalo lớp (ảnh 2).</span>';
function ketQuaXem(ds) {
  const v = khoiCo('Kết quả / ghi chú'), nd = $('.vb-nd', v);
  nd.classList.remove('trong'); nd.innerHTML = CHU_KQ_XEM; nd.setAttribute('aria-label', 'Sửa Kết quả / ghi chú');
  if (ds) ganXem(nd, ds);
  return v;
}
function moTaLink() {
  const nd = $('.vb-nd', khoiCo('Mô tả'));
  nd.insertAdjacentHTML('beforeend', '<span class="block">Lịch chung: <a class="link" href="#" onclick="return false">www.pisa.vn/lich-phong</a></span>');
  return nd;
}

/* ---------- các khung ---------- */
const KHUNG = {
  a1: { khuon: 'giao-1440', ten: 'Người giao · dán 3 ảnh vào Mô tả: xong · đang tải · tải lỗi', ve() {
    const v = khoiCo('Mô tả');
    ganSoan($('.vb-soan', v), [{ a: 'cu', so: 1, x: 1 }, { a: 'moi', so: 2, x: 1, tt: 'tai' }, { a: 'zalo', so: 3, x: 1, tt: 'loi' }], 'Ảnh 3 chưa tải được: mất kết nối. Chữ đang gõ vẫn còn.');
  } },
  a2: { khuon: 'lam-1440', ten: 'Người làm · xem ảnh người giao (không ✕) · ghi Kết quả kèm 2 ảnh · vừa gỡ 1 ảnh (Hoàn tác)', ve() {
    ganXem($('.vb-nd', khoiCo('Mô tả')), MO_TA_XEM);
    const v = khoiCo('Kết quả / ghi chú'), o = $('.vb-soan-o', v);
    o.classList.remove('trong'); o.innerHTML = CHU_KQ;
    ganSoan($('.vb-soan', v), KQ_LAM);
    const bc = $('.bc[data-bang-chung]');
    bc?.insertAdjacentHTML('beforeend', '<ul class="m-0 flex list-none flex-wrap gap-1.5 p-0" aria-label="Tệp và liên kết"><li class="inline-flex h-[26px] items-center gap-1 rounded-full border px-2.5 text-[13px] font-medium" style="border-color: var(--line-strong); background: var(--surface-2);"><span aria-hidden="true">📎</span><a class="link" href="#" onclick="return false">quy-dinh-phong-hoc.pdf</a></li></ul>');
    toast('Đã gỡ ảnh 3 · Kết quả', 'Hoàn tác');
  } },
  a3: { khuon: 'lam-1440', ten: 'Người làm · bấm ảnh 2 → xem to phủ trang (← → · Esc · Tải về, không Gỡ)', ve() {
    ganXem($('.vb-nd', khoiCo('Mô tả')), MO_TA_XEM);
    xemTo(MO_TA_XEM, 1, {});
  } },
  a4: { khuon: 'td-1440', ten: 'Người theo dõi · chỉ xem ảnh · bình luận kèm ảnh (ảnh của bình luận chỉ người viết gỡ)', ve() {
    ganXem(moTaLink(), MO_TA_XEM);
    ketQuaXem(KQ_LAM.map((m) => ({ ...m, x: 0 })));
    const bl = $('section.bl');
    $('.bl-o', bl).classList.add('mo');
    const o = $('.vb-soan-o', bl); o.classList.remove('trong'); o.innerHTML = '<div>Phòng 5 tối T4 cũng có lớp FT 142 lúc 20:30, mình xếp liền ca được không? (ảnh 1)</div>';
    ganSoan($('.vb-soan', bl), [{ a: 'gv', so: 1, x: 1 }]);
    for (const n of $$('button', bl)) if (n.textContent.trim() === 'Gửi') { n.disabled = false; n.removeAttribute('aria-disabled'); }
    $('.vb-thanh button[aria-label="Liên kết"]', bl)?.insertAdjacentHTML('afterend', '<button type="button" aria-label="Đính ảnh / tệp vào bình luận" title="Đính ảnh / tệp vào bình luận"><svg aria-hidden="true" viewBox="0 0 16 16" class="h-4 w-4 fill-none stroke-current" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10.5 4.5 5.6 9.4a1.6 1.6 0 0 0 2.3 2.3l5-5a3 3 0 0 0-4.3-4.3l-5 5a4.4 4.4 0 0 0 6.2 6.2l4.2-4.2"/></svg></button>');
    $('.bl-o', bl).insertAdjacentHTML('beforebegin', '<ol class="bl-ds" style="margin-bottom:12px"><li class="bl-luong"><div class="bl-dong"><span class="bl-av" aria-hidden="true">T</span><div class="bl-than"><div class="bl-tren"><b class="bl-ten">Đỗ Minh Trang</b><span class="bl-vai">GV</span><span class="bl-luc"><time>Hôm nay 10:05</time></span></div><div class="bl-nd">Em đã dán lịch phòng 5 vào Kết quả. Đây là ảnh bảng tên phòng mới ạ (ảnh 1).</div><div class="bl-duoi"><button type="button" class="link-nho">Trả lời</button></div></div></div></li></ol>');
    ganXem($('.bl-nd', bl), [{ a: 'phong', so: 1, x: 0 }]);
    cuonToi(bl, 'end');
  } },
  a5: { khuon: 'nhap-1440', ten: 'Panel nháp (Giao việc) · ảnh chờ tải khi Giao việc · ảnh GIF quá 4 MB báo ngay', ve() {
    const v = khoiCo('Mô tả'), o = $('.vb-soan-o', v);
    o.classList.remove('trong'); o.innerHTML = '<div>Lịch phòng 3 bị trùng ca tối thứ Tư (xem ảnh 1).</div><ol><li>Đổi FT 140 sang phòng 5</li><li>Báo lại GV đứng lớp (ảnh 2 là lịch mới)</li></ol>';
    $('.so-ds', v)?.setAttribute('aria-pressed', 'true');
    ganSoan($('.vb-soan', v), [{ a: 'cu', so: 1, x: 1 }, { a: 'moi', so: 2, x: 1 }, { a: 'zalo', so: 3, x: 1, tt: 'tep' }], 'Ảnh 3 quá 4 MB nên không gửi kèm (ảnh động không thu nhỏ được).');
  } },
  a6: { khuon: 'giao-1440', ten: 'Người giao · xem to có Gỡ ảnh (người dán + người sửa được việc)', ve() {
    ganSoan($('.vb-soan', khoiCo('Mô tả')), MO_TA_GIAO);
    xemTo(MO_TA_GIAO, 0, { go: 1 });
  } },
  m1: { khuon: 'giao-375', rong: 375, ten: '375 · Người giao dán ảnh vào Mô tả', ve() {
    const v = khoiCo('Mô tả');
    ganSoan($('.vb-soan', v), [{ a: 'cu', so: 1, x: 1 }, { a: 'moi', so: 2, x: 1, tt: 'tai' }, { a: 'zalo', so: 3, x: 1, tt: 'loi' }], 'Ảnh 3 chưa tải được: mất kết nối. Chữ đang gõ vẫn còn.');
    cuonToi(v, 'start');
  } },
  m2: { khuon: 'lam-375', rong: 375, ten: '375 · Người làm xem ảnh + ghi Kết quả kèm ảnh', ve() {
    ganXem($('.vb-nd', khoiCo('Mô tả')), MO_TA_XEM);
    const v = khoiCo('Kết quả / ghi chú'), o = $('.vb-soan-o', v);
    o.classList.remove('trong'); o.innerHTML = CHU_KQ;
    ganSoan($('.vb-soan', v), KQ_LAM);
    cuonToi(khoiCo('Mô tả'), 'start');
  } },
  m3: { khuon: 'lam-375', rong: 375, ten: '375 · Xem to (vuốt / ← → · Tải về · ✕)', ve() {
    ganXem($('.vb-nd', khoiCo('Mô tả')), MO_TA_XEM);
    xemTo(MO_TA_XEM, 0, {});
  } },
};

function ve() {
  const k = new URLSearchParams(location.search).get('k') || 'a1', f = KHUNG[k];
  document.title = `v43 · ${k} · ${f.ten}`;
  document.body.innerHTML = KHUON[f.khuon];
  themNutSo();
  /* Gợi ý trong ô trống nói luôn là dán ảnh được (tự mất khi gõ). */
  for (const o of $$('.vb-soan-o[data-goi-y]')) o.dataset.goiY = o.dataset.goiY.replace(/…$/, '') + ' · dán ảnh được';
  for (const o of $$('.vb-nd.trong')) o.textContent = o.textContent.trim().replace(/…$/, '') + ' · dán ảnh được';
  f.ve();
}
