/* ④ Hồ sơ HV: thêm SOS và PA vào đầu trang, khối Công việc của HV, bỏ dòng điểm lặp (N468), bấm "MT n" mở Phiếu MT tại chỗ. Dữ liệu giả. */
const PHIEU = {
  ngoc: { ten: 'Trịnh Bảo Ngọc', tg: '6.5', luot: {
    MT1: { tuan: 'W4 AUG', ovr: '5.0', kv: '5.5', sos: 2, kn: { L: ['6.0', '23 câu', 'Section 4 bỏ trống 2 câu cuối.'], R: ['4.5', '13 câu', 'Passage 3 không kịp làm.', 'Chờ mô tả'], W1: ['4.0', '', '', 'Chờ mô tả'], W2: ['4.0', '', 'Thân bài 2 chưa có ví dụ.', 'Chờ mô tả'], W: ['4.0'], S: ['6.0', '', ''] } } } },
  huy: { ten: 'Lê Quang Huy', tg: '6.5', luot: {
    MT1: { tuan: 'W2 JUL', ovr: '5.5', kv: '5.5', kn: { L: ['5.0', '19 câu', 'Nghe được từ khoá nhưng không kịp ghi.', 'Đang làm'], R: ['5.5', '22 câu', 'Hết giờ ở Passage 3.', 'Xong'], W1: ['5.5', '', ''], W2: ['5.5', '', 'Chưa lập dàn ý.', 'Đang làm'], W: ['5.5'], S: ['6.0', '', '', 'Xong'] } },
    MT2: { tuan: 'W3 AUG', ovr: '6.0', kv: '6.0', kn: { L: ['5.5', '22 câu', 'Section 3 điền bảng còn chậm.', 'Đang làm'], R: ['6.0', '26 câu', ''], W1: ['6.0', '', ''], W2: ['6.0', '', '', 'Đang làm'], W: ['6.0'], S: ['6.0', '', ''] } },
    MT3: { tuan: 'W2 SEP', ovr: '6.5', kv: '6.5', kn: { L: ['6.5', '27 câu', '', 'Đang làm'], R: ['6.5', '27 câu', ''], W1: ['6.0', '', ''], W2: ['6.0', '', '', 'Đang làm'], W: ['6.0'], S: ['6.0', '', '', 'Đang làm'] } } } },
};
/* Phiếu MT mở tại chỗ, thay trang riêng Hồ sơ MT. sua: kỹ năng người xem được nhập; ds: các HV để lật ‹ › khi mở từ bảng lớp */
function moPhieu(h, luot, { sua = ['L', 'R'], head = false, ds } = {}) {
  const m = h.luot[luot], cac = Object.keys(h.luot), i = ds ? ds.indexOf(h) : -1, tt = (d) => (+d > +m.kv ? 'vuot' : +d === +m.kv ? 'bang' : 'duoi');
  const o = (k) => { const [d] = m.kn[k]; if (!d && (m.chua || m.kn[k][4])) return `<span class="y4-d xem trong">${m.kn[k][4] ? `<small>${m.kn[k][4]}</small>` : '–'}</span>`; const t = d && tt(d), nd = d ? `<i>${t === 'duoi' ? '✗' : '✓'}</i>${d}` : 'Nhập'; return sua.includes(k) ? `<button type="button" class="y4-d ${t ? 'text-kq-' + t : 'trong'}" data-d="${k}">${nd}</button>` : `<span class="y4-d xem ${t ? 'text-kq-' + t : 'trong'}">${d ? nd : '–'}</span>`; };
  const hang = (ten, ks) => { const co = ks.some((k) => sua.includes(k)), nx = ks.map((k) => m.kn[k][2] ? (ks.length > 1 ? `<b>${k}</b> ` : '') + m.kn[k][2] : '').filter(Boolean).join('<br>'), ca = ks.map((k) => m.kn[k][3] && [k, m.kn[k][3]]).filter(Boolean), c = m.kn[ks[0]][1];
    return `<li><b>${ten}${c ? `<em>${c}</em>` : ''}${ks.length > 1 && m.kn.W?.[0] ? `<em>Writing ${m.kn.W[0]}</em>` : ''}</b><span class="y4-ds">${ks.map((k) => (ks.length > 1 ? `<span><small>${k}</small>${o(k)}</span>` : o(k))).join('')}</span>${co ? `<button type="button" class="y4-nx" data-nx="${ks[0]}">${nx || (ks.some((k) => m.kn[k][0]) ? '<span class="text-soon font-semibold">Chưa nhận xét</span>' : '<span class="text-faint">–</span>')}</button>` : `<span class="y4-nx xem">${nx || '<span class="text-faint">–</span>'}</span>`}<span class="y4-ca">${ca.map(([k, t]) => `Case${ks.length > 1 ? ' ' + k : ''}<em>${t}</em>`).join('')}</span><span class="y4-ct">${co ? `<button type="button" class="btn btn-sm" data-ct aria-label="Thao tác khác · ${ten}">⋯</button>` : 'Chỉ xem'}</span></li>`; };
  const dat = +m.ovr >= +m.kv, p = moPanel({
    ten: h.ten, phu: `MB FT 101 · Target ${h.tg}`,
    phai: ds ? `<span class="flex items-center gap-1 text-[13px] font-semibold text-dim"><button type="button" class="nut-mui" data-lat="-1" aria-label="HV trước" ${i ? '' : 'disabled'}>‹</button><span class="px-1.5 tabular-nums">${i + 1}/${ds.length}</span><button type="button" class="nut-mui" data-lat="1" aria-label="HV sau" ${i < ds.length - 1 ? '' : 'disabled'}>›</button></span>` : '',
    than: `<div class="pt-4 grid gap-4 y4-phieu">${doan('Lượt', cac.map((k) => `${k} · ${h.luot[k].tuan}`), cac.indexOf(luot), 'luot')}
      <div class="y4-ovr"><span>Overall</span><b class="${m.ovr ? 'text-kq-' + tt(m.ovr) : 'text-faint'}">${m.ovr || '–'}</b><span>Kỳ vọng <strong>${m.kv}</strong></span>${m.sos ? `<span class="inline-flex h-[22px] items-center rounded px-2 text-xs font-semibold ${S_LOP[m.sos]}">SOS ${m.sos}</span>` : m.ovr && dat ? '<span class="text-kq-bang font-semibold">✓ Đạt kỳ vọng</span>' : ''}</div>
      <ul class="y4-kn">${hang('Listening', ['L'])}${hang('Reading', ['R'])}${hang('Writing', ['W1', 'W2'])}${hang('Speaking', ['S'])}</ul></div>`,
    chan: `<button type="button" class="btn sm:min-h-0" data-dong>Đóng</button><span class="flex-1"></span>${head ? '<button type="button" class="btn sm:min-h-0">Chỉnh lịch</button>' : ''}${sua.length ? '<button type="button" class="btn sm:min-h-0" data-lop>Nhập điểm lớp ›</button>' : ''}`,
  });
  const lai = (hv, l) => { p.dong(); moPhieu(hv, l, { sua, head, ds }); };
  const luu = (k, vt, moi, nhan) => { const cu = m.kn[k][vt]; if (moi === cu) return lai(h, luot); m.kn[k][vt] = moi; lai(h, luot); bao(nhan, () => { m.kn[k][vt] = cu; $('.k-pn', goc)?.remove(); moPhieu(h, luot, { sua, head, ds }); }); };
  p.addEventListener('click', (e) => {
    const t = (s) => e.target.closest(s), l = t('[data-luot]'), lat = t('[data-lat]'), d = t('[data-d]'), nx = t('[data-nx]'), ct = t('[data-ct]');
    if (l) lai(h, cac[+l.dataset.luot]);
    if (lat) { const h2 = ds[i + +lat.dataset.lat], ks = Object.keys(h2.luot); lai(h2, ks.includes(luot) ? luot : ks.at(-1)); }
    if (t('[data-lop]')) return mo('①', 'gvcn', { k: 'truoc', lop: 'MB FT 101' });
    if (ct) hopNho(ct, { nhan: 'Thao tác khác', rong: 180, than: '<div class="grid p-1.5"><button type="button" class="y4-m" data-dong-hop>Báo vắng</button><button type="button" class="y4-m" data-dong-hop>Đề xuất dời lịch</button><button type="button" class="y4-m" data-dong-hop>Lịch sử</button></div>' });
    if (d && !$('input', d)) { const k = d.dataset.d, n = html(`<input class="field y4-go" value="${m.kn[k][0] || ''}" inputmode="decimal" aria-label="Điểm">`); d.replaceWith(n); n.select(); let bo = false; n.addEventListener('blur', () => { const v = n.value.trim().replace(',', '.'); luu(k, 0, !bo && /^[0-9](\.[05])?$/.test(v) ? (+v).toFixed(1) : m.kn[k][0], '✓ Đã lưu điểm'); }); n.addEventListener('keydown', (x) => { if (x.key === 'Enter') n.blur(); if (x.key === 'Escape') { x.stopPropagation(); bo = true; n.blur(); } }); }
    if (nx) { const k = nx.dataset.nx, n = html('<textarea class="field y4-gx" rows="2" aria-label="Nhận xét"></textarea>'); n.value = m.kn[k][2]; nx.replaceWith(n); n.focus(); n.addEventListener('blur', () => luu(k, 2, n.value.trim(), '✓ Đã lưu nhận xét')); }
  });
  return p;
}
(() => {
  const HD = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M4 14V2.5h7.5L10 5.5l1.5 3H4"/></svg>', ONG = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="6" cy="5" r="2.4"/><path d="M1.8 13.5c.3-2.6 2-4 4.2-4s3.9 1.4 4.2 4M10.5 3a2.2 2.2 0 010 4.2M12 9.8c1.4.5 2.2 1.8 2.3 3.7"/></svg>';
  const viec = ([ten, ai, han, nut, toi, qua]) => `<li class="${toi ? '' : 'mo-nhat'}">${/PH/.test(ten) ? ONG : HD}<span class="min-w-0"><b>${ten}</b><span class="phu">${ai ? `<span class="truncate">${ai}</span>` : ''}${han ? `<span class="text-[13px] tabular-nums font-medium ${qua || 'text-dim'}">${han}</span>` : ''}</span></span><span class="flex gap-1.5">${nut ? `<button type="button" class="btn btn-sm whitespace-nowrap" ${toi || nut === 'Mở' ? `data-mo4="${toi || 'tuyen'}"` : ''}>${nut}</button>` : ''}</span></li>`;
  /* Một việc một dòng; việc của mình đứng trước. [tên, người khác làm, hạn, nút, màn mở] */
  const NGOC = { gvcn: [['SOS MT1', '', '20/09/26', 'Mở', '③/tuyen'], ['Mô tả Case Reading', '', '18/09/26', 'Mô tả Case', '③/case-r'], ['Mô tả Case Writing Task 1', KHOA, '18/09/26', 'Xem', ''], ['Mô tả Case Writing Task 2', LINH, '18/09/26', 'Xem', ''], ['Trao đổi với PH', `${MAI} · sau khi chọn PA`, '', 'Xem', '']],
    tvv: [['Trao đổi với PH', 'Sau khi GV chọn PA', '', 'Xem', '③/xem'], ['SOS MT1', HA, '20/09/26', 'Xem', ''], ['Mô tả Case Reading', HA, '18/09/26', 'Xem', ''], ['Mô tả Case Writing Task 1', KHOA, '18/09/26', 'Xem', ''], ['Mô tả Case Writing Task 2', LINH, '18/09/26', 'Xem', '']] };
  const HUY = [['Xử lý vi phạm', '', '14/09/26', 'Xử lý', '⑤/xuly', 'text-soon'], ['Kết quả PA Writing Task 2', '', '22/09/26', 'Mở Case', '-'], ['Thêm PA Speaking', `${THUTRANG} · chờ Head`, '09/09/26', 'Xem', '', 'text-late']];
  const PA = { ngoc: [0, 3, [['Reading', 'Chờ chọn PA', HA, '18/09/26'], ['Writing Task 1', 'Chờ chọn PA', KHOA, '18/09/26'], ['Writing Task 2', 'Chờ chọn PA', LINH, '18/09/26']]], huy: [2, 1, [['Listening', 'Nghe lại một bài mỗi tuần, chép lại đoạn sai', 'Bạn', 'W1 OCT'], ['Writing Task 2', 'Mỗi tuần viết một dàn ý rồi nộp chữa', 'Bạn', 'W3 SEP'], ['Speaking', 'Chờ Head duyệt PA', THUTRANG, '18/09/26']]] };
  const di = (g, d) => { if (d === '-') return bao('Mở như ở ② Kết quả PA'); const [y, m] = d.split('/'); if (m === 'case-r') mo('③', 'tuyen', { kn: 2 }); else if (m === 'xem') mo('③', 'xem', { nen: 'panel-tvv-ph', ai: 'ngoc', toi: MAI }); else mo(y, m); };
  function congViec(g, ds) {
    const s = $('.hs-chu-y', g), them = ds.length - 4; let het = false; s.classList.add('k-moi'); s.setAttribute('aria-label', 'Công việc');
    const ve = () => { s.innerHTML = `<h2>Công việc<span class="so">${ds.length}</span></h2><ul>${(het ? ds : ds.slice(0, 4)).map(viec).join('')}</ul>${them > 0 ? `<button type="button" class="hs-them">${het ? 'Thu gọn' : `${them} việc nữa`}</button>` : ''}`; }; ve();
    s.addEventListener('click', (e) => { if (e.target.closest('.hs-them')) { het = !het; ve(); } const b = e.target.closest('[data-mo4]'); if (b) di(g, b.dataset.mo4); });
  }
  const nutPa = (x) => `<button type="button" class="y4-nut" data-pa="${x}"><b>${PA[x][0]}</b><span>đang chạy</span>${PA[x][1] ? `<span class="text-soon font-semibold">${PA[x][1]} chờ</span>` : ''}<svg class="y4-mui" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg></button>`;
  const nutSos = '<button type="button" class="y4-nut" data-sos><span class="y4-s ' + S_LOP[2] + '">SOS 2</span><span class="text-dim">MT1</span></button>';
  function ganNut(g, tvv) {
    $('[data-sos]', g)?.addEventListener('click', () => di(g, tvv ? '③/xem' : '③/tuyen'));
    const b = $('[data-pa]', g); b?.addEventListener('click', () => hopNho(b, { nhan: 'Phương án', rong: 620, than: `<ul class="y4-hop">${PA[b.dataset.pa][2].map(([k, t, ai, han]) => `<li class="${/^Chờ/.test(t) ? 'cho' : ''}"><b>${k}</b><span>${t}</span><span>${ai === HA && !tvv ? 'Bạn' : ai}</span><em>${han}</em></li>`).join('')}</ul>` }));
  }
  /* bỏ dòng điểm lặp dưới biểu đồ, một cách viết "MT1", bấm vào lượt nào mở phiếu lượt đó */
  function chungHs(g, x, tvv) {
    $$('.hs-tt > .nv', g).forEach((e) => { if (/– nay/.test(e.textContent) && !$('u', e)) e.remove(); }); $('.hs-doc', g)?.remove(); $('#hanh-trinh-kn', g).classList.add('y4-dem');
    const w = document.createTreeWalker($('main', g), 4); for (let n; (n = w.nextNode());) n.textContent = n.textContent.replace(/MT (\d)/g, 'MT$1');
    const con = $('.hs-m-dich em', g), so = con && $('u', con); if (so && /^-/.test(so.textContent)) con.innerHTML = `<strong class="y4-con">còn ${so.textContent.slice(1)}</strong>`;
    $$('.hs-kn-dau > span', g).forEach((e) => { if (/^MT/.test(e.textContent)) e.innerHTML = `<button type="button" class="y4-mt k-moi">${e.textContent}</button>`; });
    const bat = (e) => { const b = e.target.closest('.y4-mt, .hs-moc button'), l = b?.textContent.match(/MT\d/)?.[0]; if (l && PHIEU[x].luot[l]) moPhieu(PHIEU[x], l, { sua: tvv ? [] : ['L', 'R'] }); };
    g.addEventListener('click', bat); khiRoi(() => g.removeEventListener('click', bat)); ganNut(g, tvv);
  }
  const themO = (g, ds) => $('.hs-so', g).insertAdjacentHTML('beforeend', ds.map(([t, o]) => `<div class="k-moi"><dt>${t}</dt><dd>${o}</dd></div>`).join(''));
  function cach1(g) { themO(g, [['SOS', nutSos], ['PA', nutPa('ngoc')]]); congViec(g, NGOC.gvcn); chungHs(g, 'ngoc'); }
  function tvv(g) { themO(g, [['SOS', nutSos], ['PA', nutPa('ngoc')]]); congViec(g, NGOC.tvv); chungHs(g, 'ngoc', true); }
  window.hoSoTvv = tvv;
  function cach2(g) {
    const yt = $$('.hs-tt > .nv', g).find((e) => /Ý thức/.test(e.textContent)), nutYt = $('button', yt).outerHTML, yeu = $('.hs-yeu', g).outerHTML; yt.remove();
    $('.hs-tt', g).insertAdjacentHTML('afterend', `<dl class="y4-nam k-moi"><div><dt>Overall · MT1</dt><dd><b>5.0</b></dd><dd class="phu">Kỳ vọng 5.5 <i>−0.5</i></dd></div><div><dt>Thiếu nhiều nhất</dt><dd>${yeu}</dd></div><div><dt>SOS</dt><dd>${nutSos}</dd></div><div><dt>PA</dt><dd>${nutPa('ngoc')}</dd></div><div><dt>Ý thức</dt><dd>${nutYt}</dd></div></dl>`);
    $('.hs-so', g).remove(); $('.hs-duong-dau', g).style.marginTop = '0'; congViec(g, NGOC.gvcn); chungHs(g, 'ngoc');
  }
  function khong(g) {
    themO(g, [['PA', nutPa('huy')]]); congViec(g, HUY); chungHs(g, 'huy');
    [['Listening', 'Nghe lại một bài mỗi tuần, chép lại đoạn sai'], ['Writing Task 2', 'Mỗi tuần viết một dàn ý rồi nộp chữa']].forEach(([k, t]) => { const h = $$('.hs-ca', g).find((e) => $('b', e).textContent === k), o = h && $$('.line-clamp-2', h).find((e) => /Tutor/.test(e.textContent)); if (o) { o.textContent = t; o.parentElement.removeAttribute('title'); } });
  }
  Y.push({ so: '④', ten: 'Hồ sơ HV', man: [
    { id: 'cach1', ten: 'Cách 1: thêm hai ô', nen: 'hv-gvcn-sos', ve: cach1 },
    { id: 'cach2', ten: 'Cách 2: năm ô bằng nhau', nen: 'hv-gvcn-sos', ve: cach2 },
    { id: 'khong', ten: 'HV không SOS', nen: 'hv-gvcn-hocthuat-overall', ve: khong },
    { id: 'phieu', ten: 'Bấm "MT3"', nen: 'hv-gvcn-hocthuat-overall', ve: (g) => { khong(g); moPhieu(PHIEU.huy, 'MT3'); } },
    { id: 'tvv', ten: 'TVV xem', nen: 'hv-tvv-sos', ve: tvv },
  ] });
})();
