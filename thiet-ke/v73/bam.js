/* v73 · bấm thử trên màn Báo cáo PH chụp từ web. Dữ liệu giả, không lưu ở đâu. */
(() => {
  const $ = (s, g = document) => g.querySelector(s), $$ = (s, g = document) => [...g.querySelectorAll(s)];
  const TEN = { chung: 'Nhận xét chung', listening: 'Listening', reading: 'Reading', writing1: 'Writing 1', writing2: 'Writing 2', speaking: 'Speaking' };
  const DANG = ['Phùng Hạ Vy', 'Ninh Thanh Hải', 'Cao Khánh Linh', 'Tạ Đông Quân'];
  const TUNG = [['Lương Bảo Châu', 'đến 12/10/26'], ['Đinh Gia Khoa', 'đến 28/08/26']];
  const NGOAI = ['Bạch Thu Trang', 'Kiều Anh Tuấn', 'Thái Ngọc Mai', 'Vương Nhật Nam', 'Lục Hoài An', 'Tôn Minh Khuê'];
  const khong = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
  const bang = $('.bang-bc table'), cot = $$('col', bang).map((c) => c.dataset.cot);
  const luat = {}, doi = {}, rieng = {}; let vai = 'head', luu = null, hop = null, pn = null;
  $$('thead th', bang).forEach((th, i) => { const s = $('.bang-chu-thich', th); if (s) { luat[cot[i]] = s.textContent.trim(); s.remove(); th.insertAdjacentHTML('beforeend', '<span class="v-o"></span>'); } });
  const hangs = $$('tbody tr.do-hang', bang).map((tr, i) => {
    const a = $('a.ten-hv', tr), sinh = `${String(3 + (i * 7) % 26).padStart(2, '0')}/${String(1 + (i * 5) % 12).padStart(2, '0')}/${i % 3 ? '10' : '09'}`;
    const w = document.createElement('span'); a.replaceWith(w); w.append(a); w.insertAdjacentHTML('beforeend', `<span class="v-sinh" title="Ngày sinh">${sinh}</span>`);
    return { ten: a.textContent, sinh, tr };
  });
  const cua = (k, hv) => (hv && rieng[`${hv}|${k}`]) || doi[k] || luat[k];
  const sua = () => vai !== 'gv';
  const nut = (k, hv, to) => sua() ? `<button type="button" class="v-gv${to ? ' to' : ''}" data-doi="${k}" ${hv ? `data-hv="${hv}"` : ''} aria-haspopup="dialog" aria-expanded="false" title="Đổi người viết">${cua(k, hv)}<span class="mui" aria-hidden="true">▾</span></button>` : `<span class="${to ? '' : 'bang-chu-thich'}" ${to ? 'style="color:var(--text);font-weight:600"' : ''}>${cua(k, hv)}</span>`;
  const daLuu = (khoa) => luu?.khoa === khoa ? '<span class="v-luu" role="status">✓ Đã lưu · <button type="button" data-hoan>Hoàn tác</button></span>' : '';

  function ve() {
    $$('thead th', bang).forEach((th, i) => { const o = $('.v-o', th); if (o) o.innerHTML = nut(cot[i]) + daLuu(cot[i]); });
    hangs.forEach(({ ten, tr }) => $$('td', tr).forEach((td, i) => {
      $('.v-rieng', td)?.remove(); const g = rieng[`${ten}|${cot[i]}`];
      if (g) td.insertAdjacentHTML('beforeend', `<span class="v-rieng">${g}</span>`);
    }));
    if (pn) vePanel();
  }
  function dat(k, hv, gv) {
    const kho = hv ? rieng : doi, khoa = hv ? `${hv}|${k}` : k, cu = kho[khoa];
    const goc = hv ? doi[k] || luat[k] : luat[k];
    if (gv === null || gv === goc) delete kho[khoa]; else kho[khoa] = gv;
    if (kho[khoa] !== cu) luu = { khoa, tra: () => { if (cu) kho[khoa] = cu; else delete kho[khoa]; } };
    dongHop(); ve(); $(`[data-doi="${k}"]${hv ? `[data-hv="${hv}"]` : ':not([data-hv])'}`)?.focus();
  }

  /* Hộp nhỏ ngay dưới chỗ vừa bấm */
  function moHop(neo, html, lop = '') {
    dongHop(); hop = document.createElement('div'); hop.className = `v-hop ${lop}`; hop.innerHTML = html; document.body.append(hop); hop.neo = neo; neo.setAttribute('aria-expanded', 'true'); datCho(); (hop.querySelector('[data-san]') || $('button', hop))?.focus();
  }
  function datCho() { const r = hop.neo.getBoundingClientRect(), w = hop.offsetWidth, h = hop.offsetHeight; hop.style.left = `${Math.max(12, Math.min(r.left, innerWidth - w - 12))}px`; hop.style.top = `${r.bottom + 6 + h > innerHeight - 12 ? Math.max(12, innerHeight - h - 12) : r.bottom + 6}px`; }
  function dongHop() { if (!hop) return; hop.neo.setAttribute?.('aria-expanded', 'false'); hop.remove(); hop = null; }
  function hopNguoi(neo) {
    const k = neo.dataset.doi, hv = neo.dataset.hv || '', dang = cua(k, hv);
    const phan = (g) => cot.filter((c) => luat[c] && (doi[c] || luat[c]) === g).map((c) => ({ chung: 'Chung', listening: 'L', reading: 'R', writing1: 'W1', writing2: 'W2', speaking: 'S' })[c]).join(' ');
    const d = (g, phu) => `<button type="button" class="v-dong" data-chon="${g}" ${g === dang ? 'data-san' : ''}><span class="tick" aria-hidden="true">${g === dang ? '✓' : ''}</span>${g}<small>${phu}</small></button>`;
    const la = ![...DANG, ...TUNG.map((x) => x[0])].includes(dang), khac = hv ? rieng[`${hv}|${k}`] : doi[k];
    moHop(neo, `<div role="dialog" aria-label="Đổi người viết"><h4>${TEN[k]} · ${hv || 'cả lớp'}</h4>${la ? d(dang, '') : ''}
      <div class="v-nhom">Đang dạy lớp</div>${DANG.map((g) => d(g, phan(g))).join('')}
      <div class="v-nhom">Từng dạy lớp</div>${TUNG.map(([g, p]) => d(g, p)).join('')}
      <div class="v-ke"></div><div class="v-khac"><button type="button" class="v-dong" data-khac><span class="tick"></span>Người khác…</button></div>
      ${khac ? `<button type="button" class="v-dong" data-ve><span class="tick"></span>Về mặc định<small>${hv ? doi[k] || luat[k] : luat[k]}</small></button>` : ''}</div>`);
    const chon = (g) => dat(k, hv, g);
    hop.onclick = (e) => { e.stopPropagation(); /* nút vừa bấm có thể đã bị thay, đừng để document tưởng là bấm ra ngoài */
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.chon) chon(b.dataset.chon); else if ('ve' in b.dataset) chon(null);
      else if ('khac' in b.dataset) {
        const o = $('.v-khac', hop); o.innerHTML = '<input type="text" placeholder="Gõ tên người" aria-label="Tìm người khác"><div class="v-kq"></div>';
        const i = $('input', o), kq = () => { const q = khong(i.value), ds = NGOAI.filter((n) => khong(n).includes(q)); $('.v-kq', o).innerHTML = ds.map((g) => d(g, '')).join('') || '<div class="v-nhom">Không thấy ai</div>'; };
        i.oninput = kq; kq(); datCho(); hop.scrollTop = hop.scrollHeight; i.focus();
      }
    };
  }

  /* Panel viết: chọn HV rồi đổi người viết riêng HV đó */
  function vePanel() {
    const { k, hv } = pn.s, i = cot.indexOf(k), tt = (h) => $('button.o-bc', $$('td', h.tr)[i])?.textContent.trim();
    const than = $('.v-ds', pn)?.scrollTop;
    pn.innerHTML = `<header><h2>${TEN[k]} · Tháng 12</h2><span style="font-size:14px;color:var(--text-dim)">MB FT 901</span><span style="font-size:14px;color:var(--text-dim)">Phụ trách ${nut(k, '', 1)}</span><button type="button" class="x" data-dong aria-label="Đóng">✕</button></header>
      <div class="v-than"><ul class="v-ds" aria-label="Học viên">${hangs.map((h) => `<li><button type="button" class="v-dong" data-em="${h.ten}" aria-current="${h.ten === hv}"><span>${h.ten}<span class="v-sinh">${h.sinh}</span>${rieng[`${h.ten}|${k}`] ? `<span class="v-rieng">${rieng[`${h.ten}|${k}`]} viết</span>` : ''}</span>${tt(h) === '✓' ? '<span class="text-ok" aria-label="Đủ">✓</span>' : ''}</button></li>`).join('')}</ul>
      <div><div class="v-nguoi"><span>Người viết cho ${hv}</span>${nut(k, hv, 1)}${daLuu(`${hv}|${k}`)}</div>
        ${['Nắm nội dung bài học', 'Hoàn thành bài về nhà', 'Tham gia trên lớp'].map((t, n) => `<div class="grid gap-1.5 py-1.5"><span class="text-sm">${t}</span><span class="thang-bc rong" role="radiogroup" aria-label="${t}">${['Kém', 'Yếu', 'Trung bình', 'Khá', 'Tốt'].map((m, x) => `<button type="button" role="radio" aria-checked="${x === 3 - (n === 1)}">${m}</button>`).join('')}</span></div>`).join('')}
        <label class="mb-1.5 mt-4 block text-[14px] font-bold" for="v-chu">Nhận xét ${TEN[k]}</label><textarea id="v-chu" class="field w-full" rows="5" placeholder="Viết cho phụ huynh: HV cần cải thiện gì, ở nhà giúp thế nào"></textarea></div></div>
      <div class="v-chan"><span>còn ${hangs.filter((h) => tt(h) !== '✓').length} / ${hangs.length} HV</span><button type="button" class="btn" data-dong>Đóng</button><button type="button" class="btn btn-primary font-semibold" data-tiep>Lưu · HV tiếp ›</button></div>`;
    if (than) $('.v-ds', pn).scrollTop = than;
  }
  function moPanel(k, hv) { dongPanel(); const nen = document.createElement('div'); nen.className = 'v-nen'; nen.onclick = dongPanel; pn = document.createElement('aside'); pn.className = 'v-pn'; pn.setAttribute('role', 'dialog'); pn.setAttribute('aria-label', 'Báo cáo PH'); pn.s = { k, hv }; pn.nen = nen; document.body.append(nen, pn); vePanel(); $(`[data-em][aria-current=true]`, pn).focus(); }
  function dongPanel() { if (!pn) return; dongHop(); pn.nen.remove(); pn.remove(); pn = null; }
  function toast(t) { $('.v-toast')?.remove(); const d = document.createElement('div'); d.className = 'v-toast'; d.setAttribute('role', 'status'); d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), 2600); }

  /* + Task */
  const task = $$('button[aria-haspopup=menu]').filter((b) => b.textContent.trim() === '+ Task'); task.forEach((b) => { b.title = ''; b.setAttribute('aria-label', '+ Task'); b.dataset.task = ''; });
  const moTask = (b) => { moHop(b, ['Việc tuỳ chỉnh', '', 'Case', 'Vi phạm / Nhắc nhở', 'Tình hình học tập'].map((t) => t ? `<button type="button" class="v-dong" data-viec>${t}</button>` : '<div class="v-ke"></div>').join(''), 'v-menu'); hop.onclick = (e) => { const v = e.target.closest('[data-viec]')?.textContent; if (v) { dongHop(); toast(`Mở: ${v} · Liên quan: MB FT 901`); } }; };

  document.addEventListener('click', (e) => {
    const b = e.target.closest('button,a'); if (hop && !hop.contains(e.target) && !(b && b === hop.neo)) dongHop();
    if (!b || hop?.contains(b)) return;
    if (b.dataset.doi) return hop?.neo === b ? dongHop() : hopNguoi(b);
    if ('task' in b.dataset) return hop?.neo === b ? dongHop() : moTask(b);
    if ('hoan' in b.dataset) { luu.tra(); luu = null; return ve(); }
    if (b.dataset.vai) { vai = b.dataset.vai; $$('[data-vai]').forEach((x) => x.setAttribute('aria-pressed', x === b)); luu = null; dongPanel(); return ve(); }
    if ('lai' in b.dataset) return location.reload();
    if ('dong' in b.dataset) return dongPanel();
    if (b.dataset.em) { pn.s.hv = b.dataset.em; luu = null; vePanel(); return $('[data-em][aria-current=true]', pn).focus(); }
    if ('tiep' in b.dataset) { const i = hangs.findIndex((h) => h.ten === pn.s.hv); pn.s.hv = hangs[(i + 1) % hangs.length].ten; luu = null; return vePanel(); }
    if (b.getAttribute('role') === 'radio' && pn?.contains(b)) return $$('button', b.parentNode).forEach((x) => x.setAttribute('aria-checked', x === b));
    if (b.classList.contains('o-bc')) { const td = b.closest('td'); return moPanel(cot[td.cellIndex], $('a.ten-hv', td.parentNode).textContent); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (hop) { const n = hop.neo; dongHop(); n.focus(); } else dongPanel(); }
    if (hop && /^Arrow(Up|Down)$/.test(e.key)) { const ds = $$('button,input', hop), i = ds.indexOf(document.activeElement); e.preventDefault(); ds[(i + (e.key === 'ArrowDown' ? 1 : -1) + ds.length) % ds.length].focus(); }
  });
  addEventListener('resize', () => hop && datCho());
  document.addEventListener('scroll', (e) => { if (hop && !hop.contains(e.target)) dongHop(); }, true);
  $('#root > div').insertAdjacentHTML('afterbegin', '<div class="v-thanh">Bản bấm thử, đang xem với vai <button type="button" data-vai="head" aria-pressed="true">Head / Admin</button><button type="button" data-vai="gv" aria-pressed="false">Giáo viên</button><button type="button" class="cuoi" data-lai>Làm lại từ đầu</button></div>');
  ve(); document.documentElement.dataset.san = '1';
})();
