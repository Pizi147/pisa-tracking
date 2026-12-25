/* ② Kết quả PA: một tháng một lần, một ô có dòng mở đầu, không dòng tutor. Lưu xong ô vẫn còn đó và sửa lại được. */
(() => {
  const chuCua = (pn, tu, den) => { const w = document.createTreeWalker(pn, 4); for (let n; (n = w.nextNode());) if (n.textContent.includes(tu)) n.textContent = n.textContent.replaceAll(tu, den); };
  const N = '\u00a0', KY = `W3${N}AUG – W2${N}SEP`;
  function ketQua(g, cuoi) {
    cvHa(g); const pn = $('[data-pn]', g), hanM = '17/09/26', C = cuoi ? { mo: 'W4 JUL', den: 'W2 SEP', mt: 'MT2 W3 JUL', may: '20/07/26', hv: '23/07/26', ph: '24/07/26' } : { mo: 'W2 AUG', den: 'W3 OCT', mt: 'MT2 W1 AUG', may: '10/08/26', hv: '13/08/26', ph: '14/08/26' };
    chuCua(pn, `W4${N}AUG – W1${N}SEP`, KY); chuCua(pn, `Theo quy chế · 1 tháng · đến W3${N}OCT`, `Theo quy chế · đến MT3 · ${C.den}`); chuCua(pn, '08/09/26', hanM); chuCua(pn, 'Reading −1.0', 'Reading −1.5'); chuCua(pn, 'quá hạn ', 'hạn '); chuCua(pn, 'mở W1 SEP', `mở ${C.mo}`); chuCua(pn, `mở W1${N}SEP`, `mở ${C.mo}`); chuCua(pn, 'được khi PA Xếp tự học xong · 1 tháng (đến W3 OCT)', cuoi ? '' : 'khi có điểm MT3 · W3 OCT');
    if (cuoi) chuCua(pn, `Kết quả PA · ${KY}`, `Kết quả cuối · ${KY}`);
    $$('.text-late', pn).forEach((e) => { e.classList.remove('text-late'); e.classList.add('text-soon'); });
    $('.sos-dong', pn)?.remove(); $('h2', pn).before(nutVe(() => mo('③', 'xem', { nen: 'panel-sos-cha-chon', ai: 'chau', toi: HA })));
    $('.pa-than dl dd', pn).innerHTML = cuoi ? 'MT3 · R <span class="font-bold tabular-nums text-kq-bang">✓ 6.5</span> · kỳ vọng 6.5 <span class="font-medium text-dim">· MT2 5.0</span>' : 'MT2 · R <span class="font-bold tabular-nums text-kq-duoi">✗ 5.0</span> · kỳ vọng 6.5';
    const ve = (xong) => { const t = tuyen(`Phối hợp <b>2/2</b>`, buoc({ tt: 'xong', ten: 'Máy báo SOS 1', ng: 'Máy', han: C.may }) + nhomTn('Phối hợp') + buoc({ tt: 'xong', con: 1, ten: 'GVCN meeting với HV', ng: 'Bạn', han: C.hv }) + buoc({ tt: 'xong', con: 1, ten: 'Trao đổi với PH', ng: 'Phan Mai', han: C.ph }) + nhomTn('Kỹ năng cần PA') + (xong ? buoc({ tt: cuoi ? 'xong' : 'dang', con: 1, nay: 1, ten: 'Reading', ng: 'Bạn', ct: xong, han: cuoi ? '14/09/26' : '15/10/26' }) : buoc({ tt: 'dang', con: 1, nay: 1, ten: 'Reading', ng: 'Bạn', ct: cuoi ? 'Chờ kết quả cuối' : 'Chờ kết quả', han: hanM }))); $$('.tn', pn).pop().outerHTML = t; };
    ve();
    const dong = $('.cvA-v.dang-chon', g), li = dong.closest('li'), nay = $$('section', g).find((s) => /^Tuần này/.test($('h2', s)?.textContent.trim() || '')); $('ul', nay).prepend(li); const h = $('.cvA-hn', dong); h.className = 'cvA-hn sap'; h.innerHTML = `<span>${hanM}</span>`; xepHan(g);
    $('#tt-45', pn).firstChild.textContent = 'Tiến triển';
    const o = $('.hop-chon', pn), chon = () => $('[aria-pressed=true]', o)?.textContent, ta = $('textarea', pn), e = html('<div class="field w-full" role="textbox" aria-multiline="true" aria-label="Nhận xét" contenteditable="true" tabindex="0"></div>'); ta.closest('label').outerHTML = ta.closest('label').outerHTML.replace(/^<label/, '<div').replace(/<\/label>$/, '</div>'); $('textarea', pn).replaceWith(e);
    const luu = $$('footer .btn-primary', pn).pop(), nhap = $$('footer .btn', pn).filter((b) => chu(b, 'Lưu nháp')), tl = $('.tt-luu', pn); let daLuu = false;
    $$('.pa-than footer', pn).forEach((f) => f.remove());
    const M = oMau(e, cuoi ? MAU.cuoi : MAU.thang, () => cap(true)); function cap(sua) { luu.disabled = !(chon() && M && !M.rong()) || (daLuu && !sua); if (sua && daLuu) { tl.className = 'tt-luu nhap'; tl.textContent = '● Chưa lưu'; } }
    o.addEventListener('click', (x) => { const b = x.target.closest('button'); if (b) { $$('button', o).forEach((y) => y.setAttribute('aria-pressed', y === b)); cap(true); } });
    /* Quyết định và ngày ghi: điền sẵn, một dòng; bấm Đổi mới mở ô */
    const qd = $('#o-pa45-quyet-dinh', pn), ngay = qd.nextElementSibling; if (cuoi) { qd.remove(); $('.ket-luan', pn).innerHTML = '<label class="inline-flex items-center gap-2 text-[14px] font-semibold k-moi"><input type="checkbox" checked> Lưu xong thì hoàn thành Case</label>'; }
    else { const gon = html('<p class="y2-gon k-moi"><b>Giữ nguyên PA</b><span>· ghi ngày 14/09/26 ·</span><button type="button" class="link">Đổi</button></p>'); qd.before(gon); qd.hidden = ngay.hidden = true; $('button', gon).addEventListener('click', () => { gon.remove(); qd.hidden = ngay.hidden = false; }); qd.addEventListener('click', (x) => { const b = x.target.closest('button'); if (!b) return; const a = $$('button', qd), i = a.indexOf(b); if (b.getAttribute('aria-pressed') === 'true') return; const k = a.map((y) => y.className); a.forEach((y, j) => { y.setAttribute('aria-pressed', j === i); y.className = k[1 - j]; }); cap(true); }); }
    tl.className = 'tt-luu'; tl.textContent = '';
    luu.addEventListener('click', () => {
      const xong = !cuoi || $('.ket-luan input', pn).checked, cho = li.nextElementSibling, ul = li.parentElement, dau = $('.pa-dau .pa-tt', pn), cu = dau.innerHTML, kl = $('[data-ket-luan]', pn), klCu = kl.innerHTML, lai = daLuu; daLuu = true;
      if (li.isConnected) { li.remove(); demCv(g); } dau.innerHTML = `<span class="y2-xong">✓ ${chon()}</span>`; ve(cuoi ? (xong ? `Xong · ${chon()}` : `${chon()} · Case còn mở`) : `${chon()} · kết quả kế`);
      if (cuoi && xong) { kl.dataset.tt = 'xong'; $('.ket-luan', kl).innerHTML = `<span class="y2-xong">✓ Case xong · ${chon()}</span>`; $$('.cs-buoc', pn).forEach((b) => (b.dataset.tt = 'xong')); $$('.muc-phu', pn).filter((x) => /PA đang chạy/.test(x.textContent)).forEach((x) => (x.textContent = '')); }
      const hoan = () => { daLuu = lai; if (!lai) { ul.insertBefore(li, cho); demCv(g); } dau.innerHTML = cu; kl.innerHTML = klCu; kl.dataset.tt = 'cho'; if (cuoi) $$('.cs-buoc', pn)[1].dataset.tt = 'dang'; ve(); $('.y2-luu', pn)?.remove(); luu.hidden = false; nhap.forEach((b) => (b.hidden = false)); tl.textContent = ''; cap(); };
      luu.disabled = true; tl.className = 'tt-luu'; tl.innerHTML = '<span class="y2-xong">✓ Đã lưu</span> <button type="button" class="link">Hoàn tác</button>'; $('button', tl).addEventListener('click', hoan);
    });
    nhap.forEach((b) => b.addEventListener('click', () => { tl.className = 'tt-luu nhap'; tl.textContent = '✓ Đã lưu nháp'; }));
  }
  function moTa(g) {
    gopCham(g, { lop: '2 lớp', con: 12, han: '08/07/26', menu: 6, bam: () => mo('①', 'panel') });
    const pn = $('[data-pn]', g), o = $('.cs-mo-ta .vb-soan-o', pn), chip = $('[data-chip-nhom]', pn), b1 = $$('.cs-buoc', pn)[0], viet = tim('button', 'Viết Mô tả', pn), pa = tim('button', '+ Thêm PA', pn);
    const doi = (rong) => { const du = !rong && $('[aria-pressed=true]', chip); b1.dataset.tt = du ? 'xong' : 'dang'; viet.hidden = du; pa.disabled = !du; pa.classList.toggle('ml-auto', !!du); $('.muc-phu', b1).textContent = du ? 'Writing Task 2 −1.5' : 'chờ mô tả'; const t = $('.kn-tabs [aria-selected=true] span', pn); t.textContent = du ? 'Chờ thêm PA' : 'Chờ mô tả Case'; $('.duoi-o', pn).textContent = rong ? '' : '✓ Đã lưu'; };
    let M; M = oMau(o, MAU.W2, (r) => doi(r)); viet.addEventListener('click', () => o.focus());
    chip.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); b.classList.toggle('btn-primary', on); doi(M.rong()); } });
    $('.sos-dong', pn)?.remove(); $('h2', pn).before(nutVe(() => mo('③', 'xem', { nen: 'panel-case-mota', ai: 'ngoc', toi: LINH })));
    $$('.tn', pn).pop().outerHTML = window.tuyenSos('ngoc', LINH, 'Writing Task 2');
  }
  Y.push({ so: '②', ten: 'Kết quả PA', man: [
    { id: 'thang', ten: 'Kết quả một tháng', nen: 'panel-kq-pa', ve: (g) => ketQua(g) },
    { id: 'cuoi', ten: 'Kết quả cuối, MT kế đã có điểm', nen: 'panel-kq-pa', ve: (g) => ketQua(g, true) },
    { id: 'mota', ten: 'Mô tả Case có dòng mở đầu', nen: 'panel-case-mota', ve: moTa },
  ] });
})();
