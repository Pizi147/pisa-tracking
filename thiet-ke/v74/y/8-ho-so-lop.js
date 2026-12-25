/* ⑧ Hồ sơ Lớp: khối Công việc mở danh sách tại chỗ, cùng bộ dòng với trang Công việc; điểm Mock Test cả lớp là một cách xem của danh sách HV, chỉ để xem. Dữ liệu giả. */
(() => {
  const BA = [['Ngô Bảo Châu', 3], ['Phạm Khánh Linh', 3], ['Lý Thanh Tâm', 3]];
  /* [nhóm, việc, lượt, kỹ năng, người làm, hạn, HV (tên, mức SOS, lượt riêng), bấm mở gì] */
  const VIEC = [
    ['yt', 'Ghi nhận / Xử lý', '', [], HA, '08/09/26', [['Vũ Hải Đăng']], 'xl'], ['yt', 'Xử lý vi phạm', '', [], HA, '14/09/26', [['Lê Quang Huy']], 'xl'],
    ['sos', 'Chọn bước SOS', '', [], HA, '15/09/26', [['Trịnh Bảo Ngọc', 2, 'MT1'], ['Kiều Thảo Nhi', 3, 'MT2']], 'chon'], ['case', 'Mô tả Case', 'MT2', ['L', 'R'], HA, '16/09/26', BA],
    ['case', 'Xác nhận PA', 'MT1', ['L'], HA, '16/09/26', [['Vũ Ngọc Lan', 3]]], ['yt', 'Ghi nhận / Xử lý', '', [], HA, '16/09/26', [['Nguyễn Minh An'], ['Mạc Tuấn Kiệt']], 'xl'],
    ['yt', 'Xử lý vi phạm', '', [], HA, '16/09/26', [['Kiều Minh Đức']], 'xl'], ['yt', 'Tình hình học tập', '', [], HA, '16/09/26', [['Trần Thu Hà']]], ['case', 'Kết quả PA', 'MT2', ['R'], HA, '17/09/26', [['Lý Minh Châu', 1]], 'kq'],
    ['case', 'Mô tả Case', 'MT2', ['W2'], LINH, '16/09/26', BA], ['yt', 'Tình hình học tập', '', [], KHOA, '17/09/26', [['Bùi Thảo Vy'], ['Lê Minh Khang'], ['Trịnh Gia Bảo']]], ['yt', 'Tình hình học tập', '', [], LINH, '17/09/26', [['Hồ Gia Hân'], ['Tô Ngọc Hân']]],
    ['sos', 'Trao đổi với PH · SOS', 'MT2', [], MAI, '18/09/26', BA], ['yt', 'Head duyệt xử lý', '', [], VY, '18/09/26', [['Phạm Bảo Ngọc']]], ['yt', 'Trao đổi với PH · Vi phạm', '', [], MAI, '18/09/26', [['Lương Gia Bảo']]], ['yt', 'Trao đổi với PH · Vi phạm', '', [], 'Lê Thu', '', [['Hà Phương Linh']]],
  ];
  const TEN = { case: 'Case', yt: 'Ý thức', sos: 'Việc SOS' }, sap = (h) => (!h ? '' : h.slice(3, 5) + h < '0914' ? 'qua' : h.slice(3, 5) + h < '0917' ? 'sap' : '');
  const no = { bai: 39, cua: 11 };                       /* đã thi mà chưa có điểm: cả lớp, riêng người đăng nhập; đếm lại từ bảng */
  function khoi(g, { xl, toi = HA } = {}) {
    const h = $('header > section', g) || tim('section', 'Việc cần làm', g), doiVp = {}; let loc = null, xo = null;
    tim('button', 'Nhập điểm', $('header', g.querySelector('main')) || g)?.remove();
    const ds = () => VIEC.map((v) => (v[7] === 'xl' ? [...v.slice(0, 6), v[6].filter(([t]) => !doiVp[t]), v[7]] : v)).concat(Object.entries(doiVp).filter(([, x]) => x?.viec).map(([t, x]) => ['yt', x.viec, '', [], x.ai, '17/09/26', [[t]]])).filter((v) => v[6].length);
    const dem = (l, k) => l.filter((v) => v[0] === k).reduce((n, v) => n + v[6].length * (v[3].length || 1), 0);
    const viec = (v, hv) => `<span>${v[1]}${v[2] || hv?.[2] ? ` <strong>${v[2] || hv[2]}</strong>` : ''}${v[3].length ? kn(...v[3]) : ''}</span>`;
    const ve = () => {
      const l = ds(), xem = l.filter((v) => loc === 'tat' || v[0] === loc).sort((a, b) => (a[5] || '99').split('/').reverse().join('').localeCompare((b[5] || '99').split('/').reverse().join('')));
      const hang = (v) => { const i = `${v[1]}|${v[4]}|${v[5]}`, mot = v[6].length === 1, hv = v[6][0], ai = `<span class="y8-ai">${v[4] === toi ? 'Bạn' : v[4]}</span><em class="${sap(v[5])}">${v[5] || '–'}</em>`;
        return `<li><button type="button" class="y8-v" ${mot ? `data-hv="${hv[0]}" data-toi="${v[7] || ''}" data-ten="${v[1]}"` : `data-xo="${i}" aria-expanded="${xo === i}"`}><b>${mot ? `${hv[0]}${hv[1] ? sos(hv[1]) : ''}` : `${v[6].length} HV<i aria-hidden="true">${xo === i ? '▴' : '▾'}</i>`}</b>${viec(v, mot && hv)}${ai}</button>${!mot && xo === i ? `<ul>${v[6].map((x) => `<li><button type="button" class="y8-v con" data-hv="${x[0]}" data-toi="${v[7] || ''}" data-ten="${v[1]}"><b>${x[0]}${x[1] ? sos(x[1]) : ''}</b>${viec(v, x)}${ai}</button></li>`).join('')}</ul>` : ''}</li>`; };
      const cua = xem.filter((v) => v[4] === toi), khac = xem.filter((v) => v[4] !== toi), qh = l.filter((v) => sap(v[5]) === 'qua').reduce((n, v) => n + v[6].length, 0);
      h.className = 'y8-khoi k-moi'; h.setAttribute('aria-label', 'Công việc');
      h.innerHTML = `<div class="y8-dau"><button type="button" class="y8-ten" data-cv="tat" aria-expanded="${loc === 'tat'}"><b>Công việc</b><i aria-hidden="true">${loc === 'tat' ? '▴' : '▾'}</i></button>${qh ? `<span class="text-late font-semibold">${qh} quá hạn</span>` : ''}${Object.keys(TEN).map((k) => `<button type="button" class="y8-chip ${l.some((v) => v[0] === k && sap(v[5]) === 'qua') ? 'qua' : ''}" data-cv="${k}" aria-expanded="${loc === k}">${TEN[k]} <b>${dem(l, k)}</b></button>`).join('')}<button type="button" class="y8-test" data-test>Chấm Test <b>của bạn ${no.cua} · cả lớp ${no.bai}</b><span aria-hidden="true">›</span></button></div>${loc ? `<ul class="card y8-ds">${cua.length ? `<li class="y8-nhom">Của bạn</li>${cua.map(hang).join('')}` : ''}${khac.length ? `<li class="y8-nhom">Đang theo dõi</li>${khac.map(hang).join('')}` : ''}</ul>` : ''}`;
    };
    h.addEventListener('click', (e) => {
      const t = (s) => e.target.closest(s), c = t('[data-cv]'), x = t('[data-xo]'), v = t('[data-hv]');
      if (c) { loc = loc === c.dataset.cv ? null : c.dataset.cv; xo = null; ve(); } if (x) { xo = xo === x.dataset.xo ? null : x.dataset.xo; ve(); } if (t('[data-test]')) mo('①', 'gvcn', { k: 'qua', lop: 'MB FT 101' });
      if (v) { const { hv, toi: m, ten } = v.dataset; m === 'xl' ? xl(hv) : m === 'chon' ? mo('③', 'chon', { ai: hv === 'Kiều Thảo Nhi' ? 'nhi' : 'ngoc' }) : m === 'kq' ? mo('②', 'thang') : bao(`Mở ${ten} · ${hv}, như ở Công việc`); }
    });
    ve(); return { ve, doi: (t, x) => { doiVp[t] = x; ve(); } };
  }
  window.khoiLop = khoi;

  /* ---- Bảng điểm một lượt: chỉ xem. Ô có điểm và "MT2 ›" mở phiếu đúng HV; ô đã thi mà chưa có điểm ghi tên người còn nợ ---- */
  const COT = { listening: 'L', reading: 'R', writing1: 'W1', writing2: 'W2', speaking: 'S' }, GV = { L: HA, R: HA, W1: KHOA, W2: LINH, S: THUTRANG }, THANG = { JUL: 7, AUG: 8, SEP: 9, OCT: 10, NOV: 11, DEC: 12 };
  const daThi = (w) => { const m = w.match(/W(\d) (\w+)/); return m && THANG[m[2]] * 10 + +m[1] < 93; };          /* trước W3 SEP, tuần đang chạy */
  const ten = (r) => $('.ten-hv', r)?.textContent.trim();
  function docBang(b, mt, hs, tg) {
    let con = 0, cua = 0; const theo = {};
    $$(':scope > tbody > tr', b).forEach((r) => {
      const t = ten(r), o = $$('td[data-kn]', r), phu = $('.bang-phu', r); if (!t || !o.length) return;
      const lk = $('.link, [data-phieu]', phu); if (lk) lk.outerHTML = `<button type="button" class="link y8-mt" data-phieu>MT${mt}&nbsp;›</button>`;
      const w = [...(phu?.textContent.matchAll(/W\d (?:JUL|AUG|SEP|OCT|NOV|DEC)/g) || [])].pop()?.[0] || '', cu = daThi(w) && o.some((td) => ['writing1', 'writing2', 'speaking'].includes(td.dataset.kn) && $('.o-sua', td)) && !o.some((td) => /\d\.\d/.test(td.textContent)), kq = r.cells[r.cells.length - 1], l = { tuan: w, kn: {}, chua: !daThi(w) || cu };
      o.forEach((td) => {
        const k = COT[td.dataset.kn], x = td.textContent, d = x.match(/\d\.\d/)?.[0], c = $('[data-phu-odiem]', td)?.textContent.match(/\d+ câu/)?.[0] || '', mau = $('[class*=text-kq-]', td)?.className.match(/text-kq-\w+/)?.[0] || ''; l.kn[k] = [d || '', c, '', '', d ? '' : /huỷ/i.test(x) ? 'Đã huỷ' : /Vắng/.test(x) ? 'Vắng' : ''];
        if (d) td.innerHTML = `<button type="button" class="y8-d ${mau}" data-phieu aria-label="${k} ${d} · ${t}">${/duoi/.test(mau) ? '✗' : '✓'} ${d}${c ? `<small>${c}</small>` : ''}</button>`;
        else if (/huỷ|Vắng/i.test(x)) td.innerHTML = `<span class="text-[13px] text-dim">${/huỷ/i.test(x) ? 'Đã huỷ' : 'Vắng'}</span>`;
        else if (daThi(w) && !cu) { con++; theo[k] = (theo[k] || 0) + 1; r.dataset.no = 1; if (GV[k] === HA) { cua++; td.innerHTML = '<button type="button" class="link" data-cham>Chấm ›</button>'; } else td.innerHTML = `<span class="y8-gv">${GV[k].split(' ').pop()}</span>`; }
        else td.innerHTML = '<span class="text-faint">–</span>';
      });
      const W = r.cells[5]; if (W && !W.dataset.kn) { const d = W.textContent.match(/\d\.\d/)?.[0]; l.kn.W = [d || '']; if (!d) W.innerHTML = '<span class="text-faint">–</span>'; }
      const n = r.cells.length; l.kv = r.cells[n - 3].textContent.match(/\d\.\d/)?.[0] || ''; l.ovr = r.cells[n - 2].textContent.match(/\d\.\d/)?.[0] || ''; l.sos = +(kq.textContent.match(/SOS (\d)/)?.[1] || 0); if (!/SOS|Đạt|W\d/.test(kq.textContent)) kq.innerHTML = cu ? '<button type="button" class="link" data-cu>MT cũ ›</button>' : '<span class="text-faint">–</span>';
      const p = (hs[t] ||= { ten: t, tg: tg[t] || '–', luot: {} }), san = Object.values(PHIEU).find((q) => q.ten === t)?.luot[`MT${mt}`]; if (san) Object.keys(l.kn).forEach((k) => { if (l.kn[k][0] && san.kn[k]) [2, 3].forEach((i) => (l.kn[k][i] = san.kn[k][i])); }); p.luot[`MT${mt}`] = l;
    });
    $$('thead th', b).forEach((th) => { $('.y8-no', th)?.remove(); const k = th.textContent.trim(); if (theo[k]) th.insertAdjacentHTML('beforeend', `<span class="y8-no k-moi">còn ${theo[k]}</span>`); });
    return { con, cua };
  }
  function bang(g, moSan) {
    const b0 = $('#khoi-diem-lop-bang', g), cu = b0.closest('section'), the = $('#ho-so-lop-vung .card', g), dau = the.firstElementChild, nhom = $('[role=group]', dau), nut = $$('button', nhom), tg = {};
    $$('tbody tr', the).forEach((r) => { if (ten(r)) tg[ten(r)] = r.cells[1]?.textContent.trim(); });
    cu.remove(); const m = nut[1].cloneNode(true); m.classList.add('k-moi'); m.innerHTML = '<span class="min-w-0 truncate">Mock Test</span>'; nut[0].after(m);
    const boLoc = [...dau.children].slice(1), than = [...the.children].slice(1); b0.className = 'p-4 pt-3'; the.append(b0);
    const cuon = $('.table-scroll', b0), B = { 2: $('table', cuon), 1: $('table', NEN('bang-mt1')), 3: $('table', NEN('bang-mt3')), 4: $('table', NEN('bang-mt4')) }, hs = {}, tabs = $$('[role=tab]', b0), mon = $$('[aria-label="Môn"] button', b0), trong = $('input[type=checkbox]', b0), so = {}; let mt = 2, k = 0;
    [1, 2, 3, 4].forEach((i) => { so[i] = docBang(B[i], i, hs, tg); }); no.bai = [1, 2, 3, 4].reduce((n, i) => n + so[i].con, 0); no.cua = [1, 2, 3, 4].reduce((n, i) => n + so[i].cua, 0);
    tabs.forEach((t, i) => { if (so[i + 1].con) t.lastElementChild.insertAdjacentHTML('beforeend', ` <b class="y8-tab k-moi">· còn ${so[i + 1].con}</b>`); t.lastElementChild.firstChild.textContent = t.lastElementChild.firstChild.textContent.replace(' có điểm đủ', ' đủ điểm'); });
    trong.parentElement.lastChild.textContent = ' Còn thiếu điểm'; const hangMon = $('[aria-label="Môn"]', b0); hangMon.append(trong.parentElement); trong.parentElement.classList.add('y8-thieu');
    const locB = () => { const c = [null, 1, 2, 3, 4, 6][k], b = B[mt], hep = mt === 4 ? [null, 1, 2, 3, 4, 5][k] : c; $$('tr', b).forEach((r) => { if (r.closest('tbody')) r.hidden = trong.checked && !r.dataset.no; [...r.cells].forEach((x, i) => { if (!x.colSpan || x.colSpan < 2) x.hidden = !!k && i > 0 && i < (mt === 4 ? 6 : 7) && i !== hep; }); }); $$('col', b).forEach((x, i) => { x.style.display = k && i > 0 && i < (mt === 4 ? 6 : 7) && i !== hep ? 'none' : ''; x.dataset.r ??= x.style.width; x.style.width = !k ? x.dataset.r : x.style.display === 'none' ? '0' : i ? '18%' : '28%'; }); };
    const luot = (i) => { mt = i; cuon.replaceChildren(B[i]); B[i].style.minWidth = i === 2 && !k ? '1150px' : '0'; B[i].style.width = '100%'; tabs.forEach((x, j) => { const on = j === i - 1; x.setAttribute('aria-selected', on); x.classList.toggle('bg-[color:var(--accent-soft)]', on); x.classList.toggle('border-[color:var(--accent-line)]', on); x.classList.toggle('border-[color:var(--line-strong)]', !on); x.firstElementChild.className = `font-semibold text-sm ${on ? 'text-[color:var(--accent-strong)]' : 'text-slate-200'}`; }); const [tr, sa] = $$('button[aria-label^="Lượt "]', b0); if (tr) { tr.disabled = i === 1; sa.disabled = i === 4; } locB(); };
    const phieu = (t, l) => { const ds = $$('tbody tr', B[mt]).filter((r) => !r.hidden && hs[ten(r)]?.luot[l]).map((r) => hs[ten(r)]); moPhieu(hs[t], l, { ds }); };
    b0.addEventListener('click', (e) => {
      const t = (s) => e.target.closest(s), tab = t('[role=tab]'), mu = t('button[aria-label^="Lượt "]'), r = t('tr'), mo0 = t('[aria-label="Môn"] button');
      if (tab) luot(tabs.indexOf(tab) + 1); if (mu) luot(mt + (/trước/.test(mu.getAttribute('aria-label')) ? -1 : 1));
      if (mo0) { k = mon.indexOf(mo0); mon.forEach((x) => { const on = x === mo0; x.setAttribute('aria-pressed', on); ['border-[color:var(--accent-line)]', 'bg-[color:var(--accent-soft)]', 'text-[color:var(--accent-strong)]'].forEach((c) => x.classList.toggle(c, on)); }); locB(); }
      if (t('[data-phieu]') || t('.ten-hv')) { e.preventDefault(); if (t('[data-phieu]')) phieu(ten(r), `MT${mt}`); } if (t('[data-cham]')) mo('①', 'gvcn', { k: daThi(hs[ten(r)].luot[`MT${mt}`].tuan) && /W2 SEP/.test(r.textContent) ? 'truoc' : 'qua', lop: 'MB FT 101' }); if (t('[data-cu]')) bao(`Mở Nhập điểm MT cũ · ${ten(r)}`);
    });
    trong.addEventListener('change', locB);
    const xem = (o) => { [...nhom.children].forEach((b) => { const on = b === (o ? m : nut[0]); b.setAttribute('aria-pressed', on); ['bg-[color:var(--accent-soft)]', 'font-bold', 'text-slate-100', 'shadow-[inset_0_-2px_0_var(--accent)]'].forEach((c) => b.classList.toggle(c, on)); ['bg-transparent', 'font-medium', 'text-slate-400'].forEach((c) => b.classList.toggle(c, !on)); }); boLoc.forEach((x) => { x.hidden = o; x.style.display = o ? 'none' : ''; }); than.forEach((x) => { x.style.display = o ? 'none' : ''; }); b0.style.display = o ? '' : 'none'; };
    nhom.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b === m) xem(true); else if (b === nut[0]) xem(false); }); luot(2); xem(!!moSan);
    /* bảng Tổng hợp: bấm "MT3" ở cột MT gần nhất cũng ra phiếu */
    than.forEach((x) => x.addEventListener('click', (e) => { const a = e.target.closest('a'), r = e.target.closest('tr'), l = a?.textContent.trim(); if (/^MT\d$/.test(l) && hs[ten(r)]?.luot[l]) { e.preventDefault(); moPhieu(hs[ten(r)], l); } }));
  }
  function man(g, moSan) { bang(g, moSan); const K = khoi(g, { xl: (t) => window.xuLyTai(g, t, K.doi) }); }
  Y.push({ so: '⑧', ten: 'Hồ sơ Lớp', man: [
    { id: 'lop', ten: 'Khối Công việc', nen: 'lop-ft-gvcn-diem-mt', ve: (g) => man(g) },
    { id: 'mt', ten: 'Mock Test cả lớp', nen: 'lop-ft-gvcn-diem-mt', ve: (g) => man(g, true) },
    { id: 'tvv', ten: 'Hồ sơ HV, TVV xem', nen: 'hv-tvv-sos', ve: (g) => window.hoSoTvv(g) },
  ] });
})();
