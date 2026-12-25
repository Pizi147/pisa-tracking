/* ⑤ Vi phạm một loại: bỏ "Chỉ nhắc nhở"; GVCN Chỉ ghi nhận hoặc Xử lý, trong Xử lý có Không nâng. Form dựng trên đúng form đang chạy. Dữ liệu giả. */
(() => {
  const CHON = '!border-[color:var(--accent)] !bg-[color:var(--accent-soft)]', THANG = ['RP 1.1', 'RP 1.2', 'WL1', 'RP 2.1 + M', 'RP 2.2', 'WL2', 'RP 3.1'], NGAY = '14/09/26';
  const nutChon = (t, c, ma) => `<button type="button" aria-pressed="${c}" data-${ma}="${t}" class="btn relative min-w-0 gap-1">${c ? '<span aria-hidden="true">✓</span>' : ''}${t}</button>`;
  /* bac: số bậc đang có · vp: [ngày, nhóm, tên, môn, người ghi] */
  const GOC = () => ({
    'Vũ Hải Đăng': { bac: 0, han: '08/09/26', tvv: 'Lê Thu', vp: [['04/09/26', 'Chuyên cần', 'Vắng buổi Speaking không xin phép', 'S', THUTRANG]] },
    'Lê Quang Huy': { bac: 0, han: NGAY, tvv: 'Lê Thu', vp: [['10/09/26', 'Chuyên cần', 'Nghỉ học không báo trước', '', HA], ['09/09/26', 'Kỷ luật lớp học', 'Ra ngoài giữa giờ không xin phép', 'W2', LINH], ['08/09/26', 'BTVN', 'Không nộp bài Writing Task 1 buổi 08/09', 'W1', KHOA]] },
    'Kiều Minh Đức': { bac: 0, han: '16/09/26', tvv: MAI, phai: 'Head từ chối Đình chỉ học tạm thời', vp: [['10/09/26', 'Thái độ / hành vi', 'Quay video bạn trong giờ học và đăng lên nhóm lớp', 'S', THUTRANG], ['09/09/26', 'Thái độ / hành vi', 'Xô đẩy bạn trong giờ nghỉ, bạn bị trầy tay', 'W1', KHOA]] },
    'Nguyễn Minh An': { bac: 3, han: '16/09/26', tvv: MAI, vp: [['12/09/26', 'BTVN', 'Không nộp bài Writing Task 1 buổi 12/09', 'W1', KHOA]] },
    'Mạc Tuấn Kiệt': { bac: 5, han: '16/09/26', tvv: MAI, vp: [['12/09/26', 'BTVN', 'Không nộp bài Writing Task 1 buổi 12/09', 'W1', KHOA]] },
  });
  let HV = GOC();
  const KHAC = ['Trịnh Bảo Ngọc', 'Kiều Thảo Nhi', 'Lý Minh Châu', 'Ngô Bảo Châu', 'Phạm Khánh Linh', 'Hoàng Bảo Ngọc', 'Lý Thanh Tâm', 'Bùi Thảo Vy', 'Võ Minh Triết'];
  const cho = () => Object.keys(HV).filter((t) => !HV[t].xong && !HV[t].gn), lyDo = (h) => (h.vp.length >= 3 ? '3 vi phạm trong 2 tuần — phải xử lý' : h.phai ? 'Phải xử lý' : '');
  const motLoai = (g) => { const w = document.createTreeWalker(g, 4); for (let n; (n = w.nextNode());) if (/Vi phạm \/ Nhắc nhở/.test(n.textContent)) n.textContent = n.textContent.replace('Vi phạm / Nhắc nhở', 'Vi phạm');
    $$('[role=group]', g).forEach((d) => { if ($$('button', d).some((x) => /Chỉ nhắc nhở/.test(x.textContent))) d.parentElement.remove(); }); };

  /* Panel Xử lý: pn = khung panel, ten = HV, r = { dong, doi(xong thì báo nơi mở), tiep } */
  function panelXl(pn, ten, r, moi) {
    const h = HV[ten], chon = new Set(h.vp.map((_, i) => i)); let c = h.xong?.c ?? 0, loai = h.xong?.loai ?? '', khac = '', tep = h.xong?.tep || [];
    pn.innerHTML = $('[data-pn]', NEN('panel-xuly-vipham')).innerHTML; const T = $('h2 a', pn); T.textContent = ten;
    const vp = $('#o-vi-pham', pn), xl = $('.xl-the', pn), [oBac, oMt, oTep] = xl.children, tn = $('.tn', pn), hanEl = $('.kgv-han .tabular-nums', pn), f = $('footer > div', pn), ke = THANG[h.bac];
    hanEl.lastChild.textContent = h.han; oBac.insertAdjacentHTML('afterend', '<div data-loai hidden></div>'); const oL = $('[data-loai]', xl);
    const soan = $('.vb-soan-o', oMt), mau = $('.vp-dong', vp).outerHTML;
    const cach = ['nang', 'giu', 'vuot', 'ngoai'], ten4 = [`${ke} · kế tiếp`, 'Không nâng', 'Vượt bậc', 'Ngoài thang'], chip = () => (c === 2 ? THANG.slice(h.bac + 1) : ['WL3', 'Meeting CX/GĐCN', 'Đình chỉ học tạm thời', 'Khác']);
    const dich = () => (c === 0 ? ke : c === 1 ? 'Không nâng' : loai === 'Khác' ? khac.trim() || 'Khác' : loai), head = () => c > 1, laWl = () => /^WL/.test(dich());
    const thieu = () => [head() && !soan.textContent.trim() && 'Lý do', loai === 'Khác' && head() && !khac.trim() && 'Ghi rõ', laWl() && !tep.length && 'Thư WL'].filter(Boolean);
    const veVp = () => {
      vp.innerHTML = $('.vp-cot', vp).outerHTML + `<li class="vp-nhom ${h.xong ? '' : 'cho'}">${h.xong ? (h.xong.head ? 'Chờ Head duyệt' : 'Đã xử lý') : 'Chờ xử lý'}<b>${chon.size && h.xong ? chon.size : h.vp.length}</b></li>`;
      h.vp.forEach((v, i) => { if (h.xong && !chon.has(i)) return; const d = html(mau); $('.vp-ngay', d).textContent = v[0]; $('.vp-ten span', d).textContent = v[2]; $('.vp-nguoi', d).textContent = v[4]; $('.vp-loai', d).innerHTML = `${v[3] ? `<span class="vp-kn">${v[3]}</span>` : ''}<span>${v[1]}</span>${moi === i ? '<span class="vp-moi">Vừa ghi</span>' : ''}`;
        const o = $('input', d); if (h.xong) o.closest('.vp-tich').remove(); else { o.checked = chon.has(i); o.setAttribute('aria-label', `Đưa vào xử lý: ${v[2]}`); o.addEventListener('change', () => { o.checked ? chon.add(i) : chon.delete(i); veVp(); ve(); }); if (!chon.has(i)) $('.vp-nd', d).insertAdjacentHTML('beforeend', `<div class="vp-duoi">→ ${lyDo(h) ? 'Vẫn chờ xử lý' : 'Đã ghi nhận'}</div>`); }
        vp.append(d); });
    };
    const ve = () => {
      const n = chon.size, tt = thieu(), hd = head();
      $('[role=group]', oBac.querySelector('.grid') || oBac).outerHTML = doan('Bậc xử lý', ten4, c, 'bac');
      oL.hidden = !hd; if (hd) { const dau = $('[data-khac]', oL) === document.activeElement; oL.innerHTML = `<span>${c === 2 ? 'Lên bậc' : 'Loại'}<span aria-hidden="true" class="text-bad"> *</span></span><div class="grid gap-2"><div class="flex flex-wrap gap-1.5">${chip().map((t) => nutChon(t, loai === t, 'loaichon')).join('')}</div>${loai === 'Khác' ? `<input class="field w-full" data-khac maxlength="60" aria-label="Ghi rõ" placeholder="Ví dụ: Gặp phụ huynh tại trung tâm">` : ''}<p role="note" class="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-2.5 rounded-lg border border-soon-line bg-soon-bg px-3 py-2.5 text-sm leading-snug text-slate-100"><span aria-hidden="true" class="font-bold text-soon">⚠</span><span><b class="font-semibold">Head duyệt trước khi áp.</b> Duyệt trong 3 ngày (tới 17/09/26); quá hạn giữ ${dich() === 'Khác' ? 'mức này' : dich()}.</span></p></div>`; const k = $('[data-khac]', oL); if (k) { k.value = khac; k.addEventListener('input', () => { khac = k.value; veChan(); veTn(); }); if (dau) k.focus(); } }
      $('span > span', oMt).innerHTML = hd ? 'Lý do<span class="text-bad"> *</span>' : 'Mô tả cho TVV'; soan.setAttribute('aria-label', hd ? 'Lý do' : 'Mô tả cho TVV');
      soan.dataset.goiY = hd ? '' : 'Ghi việc cần TVV nói với PH';
      $('span > span', oTep).innerHTML = laWl() ? 'Thư WL<span class="text-bad"> *</span>' : 'Tệp đính kèm';
      $('.bc', oTep).previousElementSibling?.remove(); if (tep.length) $('.bc', oTep).insertAdjacentHTML('beforebegin', `<div class="flex flex-wrap gap-1.5">${tep.map((t, i) => `<span class="chip-em"><span>${t}</span><button type="button" data-botep="${i}" aria-label="Bỏ ${t}">✕</button></span>`).join('')}</div>`);
      const ds = h.vp.filter((_, i) => chon.has(i)).map((v) => v[0].slice(0, 5)).sort((a, b) => (a.slice(3) + a > b.slice(3) + b ? 1 : -1));
      $('[data-o=moTa] .vb-nd', pn).innerHTML = `<b>${dich()}</b>${c ? '' : ' (bậc kế)'} · ${n} vi phạm${n ? ` · ${ds[0]}${ds.length > 1 ? ` – ${ds.at(-1)}` : ''}` : ''}`;
      $('#o-vi-pham', pn).closest('section').querySelector('.phai-h').innerHTML = h.xong ? '' : `${lyDo(h) ? `<span class="text-[13px] font-semibold text-late mr-3">${lyDo(h)}</span>` : ''}<span class="vp-phai" aria-live="polite">Đưa vào xử lý <b class="so">${n}</b> / ${h.vp.length}</span>`;
      const dm = xl.previousElementSibling; dm.innerHTML = `Xử lý${h.xong ? `<span class="phai-h"><span class="vp-phai">${h.xong.head ? 'Chờ Head duyệt' : `<span class="font-bold text-ok">✓</span> Đã xử lý · ${NGAY}`}</span></span>` : ''}`;
      veTn(); veChan();
    };
    const veTn = () => {
      const x = h.xong, hd = head(), ng = [...new Set(h.vp.map((v) => v[4]))], ban = '<span class="ban">Bạn</span>';
      $('.tn-ds', tn).innerHTML = buoc({ tt: 'xong', ten: `GV ghi ${h.vp.length} vi phạm`, ng: ng[0] + (ng.length > 1 ? ` +${ng.length - 1}` : ''), han: h.vp[0][0] }) + buoc({ tt: x ? 'xong' : 'dang', ten: 'GVCN xử lý', ng: ban, ct: dich(), han: x ? NGAY : h.han, nay: !x, lopHan: x ? '' : 'gan' })
        + (hd ? buoc({ tt: x ? 'dang' : 'cho', ten: 'Head duyệt', ng: VY, ct: x ? '' : '3 ngày sau khi gửi', han: x ? '17/09/26' : '' }) : '') + buoc({ tt: x && !hd ? 'dang' : 'cho', ten: 'TVV trao đổi với PH', ng: h.tvv, ct: hd ? 'sau khi duyệt' : '', han: x && !hd ? '17/09/26' : '' });
      $('.tien', tn).innerHTML = `Xong <b>${x ? 2 : 1}/${hd ? 4 : 3}</b>`;
    };
    const veChan = () => {
      const n = chon.size, tt = thieu(), tat = !n || tt.length ? 'disabled' : '';
      f.innerHTML = h.xong ? `<button type="button" class="btn" data-x="dong">Đóng</button><span class="flex-1"></span>${cho().length ? '<button type="button" class="btn btn-primary px-4 font-bold" data-x="tiep">Việc tiếp ›</button>' : ''}`
        : `<button type="button" class="btn" data-x="dong">Đóng</button>${!n ? '<span class="text-[13px] text-bad">Tích ít nhất 1 vi phạm</span>' : tt.length ? `<span class="text-[13px] text-dim">Còn thiếu: ${tt.join(', ')}</span>` : ''}<span class="flex-1"></span>${lyDo(h) ? '' : `<button type="button" class="btn" data-x="gn">Chỉ ghi nhận · ${h.vp.length} vi phạm</button>`}<button type="button" class="btn px-4 font-bold" data-x="luu" ${tat}>${head() ? 'Gửi Head duyệt' : 'Lưu xử lý'} · ${n} vi phạm</button><button type="button" class="btn btn-primary px-4 font-bold" data-x="luutiep" ${tat}>Lưu · việc tiếp ›</button>`;
    };
    const tiep = () => { const t = cho()[0]; t ? panelXl(pn, t, r) : r.dong(); };
    pn.onclick = (e) => {
      const t = (s) => e.target.closest(s), b = t('[data-bac]'), l = t('[data-loaichon]'), x = t('[data-x]')?.dataset.x, bt = t('[data-botep]');
      if (b) { c = +b.dataset.bac; loai = c > 1 ? chip()[0] : ''; if (h.xong) { h.xong = { c, loai, head: head(), dich: dich(), tep }; veVp(); r.doi(ten); bao('✓ Đã lưu'); } ve(); }
      if (l) { loai = l.dataset.loaichon; ve(); $('[data-khac]', oL)?.focus(); }
      if (bt) { tep = tep.filter((_, i) => i !== +bt.dataset.botep); ve(); }
      if (t('.link-nho')) { tep = [...tep, laWl() ? `thu-${dich()}-${ten.split(' ').at(-1)}.pdf` : `anh-${tep.length + 1}.jpg`]; ve(); }
      if (t('.vb-thanh-phai .btn') && oMt.contains(e.target)) { soan.classList.remove('trong'); soan.textContent = `${dich()} · ${h.vp.filter((_, i) => chon.has(i)).map((v) => v[2]).join(', ')}`; veChan(); }
      if (x === 'dong' || t('header [aria-label="Đóng"]')) r.dong(); if (x === 'tiep') tiep();
      if (x === 'gn') { h.gn = true; r.doi(ten); r.dong(); bao(`Đã ghi nhận · ${h.vp.length} vi phạm · ${ten}`, () => { delete h.gn; r.doi(ten); }); }
      if (x === 'luu' || x === 'luutiep') { h.xong = { c, loai, head: head(), dich: dich(), tep }; r.doi(ten); bao(`${head() ? 'Đã gửi Head duyệt' : 'Đã xử lý'} · ${ten}`, () => { delete h.xong; r.doi(ten); if (pn.isConnected) panelXl(pn, ten, r); }); if (x === 'luutiep') tiep(); else { veVp(); ve(); } }
    };
    soan.addEventListener('input', () => { soan.classList.toggle('trong', !soan.textContent.trim()); veChan(); });
    veVp(); ve(); $('.pn-than', pn).scrollTop = 0; r.mo?.(ten);
  }

  /* Hộp bên phải mở ngay trên trang lớp, đúng khung của web */
  function hopLop(g, ve) { $('.y5-hop', g)?.remove(); const d = $('[data-pn]', NEN('lop-them-vp')).parentElement; d.classList.add('y5-hop'); g.append(d); motLoai(d); const dong = () => { d.remove(); document.removeEventListener('keydown', esc); }, esc = (e) => { if (e.key === 'Escape') dong(); }; document.addEventListener('keydown', esc); khiRoi(() => document.removeEventListener('keydown', esc)); d.firstElementChild.addEventListener('click', dong); ve($('[data-pn]', d), dong); return d; }

  /* xong ở khối Công việc của hồ sơ lớp thì xong cả ở danh sách vi phạm, và ngược lại */
  const sauXl = (t) => { const h = HV[t]; return h.xong ? { viec: h.xong.head ? 'Head duyệt xử lý' : 'Trao đổi với PH · Vi phạm', ai: h.xong.head ? VY : h.tvv } : h.gn ? {} : undefined; };
  window.xuLyTai = (g, t, doi) => { const goc1 = g.firstElementChild; if (!goc1._hv) { HV = GOC(); goc1._hv = 1; } hopLop(g, (pn, dong) => panelXl(pn, t, { dong, doi: (x) => doi(x, sauXl(x)) })); };

  function lop(g, moForm) {
    HV = GOC(); motLoai(g); const K = window.khoiLop(g, { xl: (t) => xl(t) });
    const sec = (t) => $$('#ho-so-lop-vung section[aria-label]', g).find((s) => s.getAttribute('aria-label') === t), A = sec('Chờ xử lý'), B = sec('Vi phạm đang chờ'), hang = (s, t) => $$('.scroll-mt-24', s).find((d) => $('a', d)?.textContent.trim() === t), so = (s) => $('h3', s).nextElementSibling;
    $$('.text-xs', B).filter((e) => /^Đã ghi nhận/.test(e.textContent)).forEach((e) => e.insertAdjacentHTML('beforeend', '<span class="y5-ph k-moi">Chưa báo PH</span>'));
    const bang = B.children[1], bangA = A.children[1], mauWl = hang(B, 'Lương Gia Bảo').outerHTML, mauGn = hang(B, 'Đỗ Minh Khôi').outerHTML, chipRp = $('[aria-label^="Thang"]', hang(B, 'Phạm Bảo Ngọc')).parentElement.outerHTML, mauCho = hang(A, 'Vũ Hải Đăng').outerHTML, tongB = 6;
    const mon = (li, v) => { $('.shrink-0', li).textContent = v[0].slice(0, 5); const t = $('.underline', li); t.textContent = `${v[1]} · ${v[2]}`; const k = $$('span', li).find((s) => /^[LRSW]$/.test(s.textContent.trim()) && !s.children.length); if (k) v[3] ? (k.textContent = v[3][0]) : (k.closest('.-ml-0\\.5') || k.parentElement).remove(); return li; };
    const datBac = (d, b) => { const o = $('[aria-label^="Thang"]', d)?.parentElement; if (!b) return o?.remove(); const m = /^WL/.test(b) ? $('[aria-label^="Thang"]', html(mauWl)).parentElement : html(chipRp); $('span', $('button', m)).textContent = b; o ? o.replaceWith(m) : $('a', d).after(m); };
    function dongDang(t) {
      const h = HV[t], x = h.xong, d = html(x ? mauWl : mauGn), ul = $('ul', d), li0 = $('li:nth-child(2)', html(mauWl).querySelector('ul')) , nhan = ul.previousElementSibling; d.id = ''; d.classList.add('y5-them'); $('a', d).textContent = t; $$('.nut-ls', d).forEach((e) => e.remove()); const ls = $('.nut-ls', hang(A, t)); if (ls) $('a', d).parentElement.append(ls.parentElement.cloneNode(true));
      ul.innerHTML = ''; h.vp.forEach((v) => ul.append(mon(li0.cloneNode(true), v))); datBac(d, x && !x.head && x.c === 0 ? x.dich : h.bac ? THANG[h.bac - 1] : '');
      nhan.innerHTML = x ? (x.head ? `Chờ Head duyệt · ${h.vp.length}` : `Chờ báo PH · ${h.vp.length}`) : `Đã ghi nhận · ${h.vp.length}<span class="y5-ph">Chưa báo PH</span>`;
      if (x) { const nd = $$('[role=button] > span', d), cuoi = nd.at(-1), han = nd.at(-2); $$('span', han).filter((s) => !s.children.length && /\d/.test(s.textContent)).forEach((s) => { s.textContent = '17/09/26'; }); const [b1, b2] = cuoi.firstElementChild.children; b1.textContent = x.head ? 'Head duyệt' : 'TVV trao đổi với PH'; b2.textContent = x.head ? VY : h.tvv; if (x.head || x.c === 1) ul.insertAdjacentHTML('afterend', `<span class="text-[13px] text-dim"><span class="cv-nhan cv-nhan-dk">${x.head ? 'Dự kiến ' : ''}${x.dich}</span></span>`); }
      return d;
    }
    function ve() {
      $$('.y5-them', g).forEach((d) => d.remove()); const c = cho(), dang = Object.keys(HV).filter((t) => !c.includes(t));
      Object.keys(HV).forEach((t) => {
        let d = hang(A, t); if (!d) { d = html(mauCho); d.id = ''; $('a', d).textContent = t; $$('button[aria-label*="Vũ Hải Đăng"],[role=button]', d).forEach((b) => b.setAttribute('aria-label', b.getAttribute('aria-label').replace('Vũ Hải Đăng', t))); bangA.append(d); }
        d.hidden = !c.includes(t); const h = HV[t], ul = $('ul', d); if (ul.children.length !== h.vp.length) { const li = $('li', html(mauCho)); ul.innerHTML = ''; [...h.vp].reverse().forEach((v) => ul.append(mon(li.cloneNode(true), v))); let n = ul.previousElementSibling; if (!n) { n = html('<span class="text-xs font-semibold text-faint"></span>'); ul.before(n); } n.textContent = `${h.vp.length} vi phạm chờ xử lý`; if (lyDo(h) && !$('.y5-phai', d) && !/phải xử lý/i.test(d.textContent)) { ul.after(html(`<span class="y5-phai mt-1 text-[13px] font-semibold text-late">${lyDo(h)}</span>`)); $$('button', d).find((b) => chu(b, 'Chỉ ghi nhận'))?.remove(); } }
      });
      so(A).textContent = `${c.length} HV`; so(B).textContent = `${tongB + dang.length} HV`; dang.forEach((t) => bang.firstElementChild.after(dongDang(t)));
      const vc = tim('button', 'Việc của tôi', g); if (vc) $('.tabular-nums', vc).textContent = c.length; Object.keys(HV).forEach((t) => K.doi(t, sauXl(t)));
    }
    const xl = (t, moi) => { HV[t] ||= { bac: 0, han: NGAY, tvv: 'Lê Thu', vp: [] }; delete HV[t].gn; hopLop(g, (pn, dong) => panelXl(pn, t, { dong, doi: ve }, moi)); };
    const them = () => hopLop(g, (pn, dong) => formGhi(pn, dong, (ds, v, luonXl) => { const cu = structuredClone(HV); ds.forEach((t) => { if (HV[t] && !HV[t].gn && !HV[t].xong) HV[t].vp.unshift(v); else HV[t] = { bac: HV[t]?.bac || 0, han: NGAY, tvv: 'Lê Thu', gn: true, vp: [v] }; }); ve(); dong(); if (luonXl) xl(ds[0], 0); bao(`Đã lưu vi phạm · ${ds.length > 1 ? `${ds.length} HV` : ds[0]}`, luonXl ? 0 : () => { HV = cu; ve(); }); }));
    const f = (e) => { if (e.target.closest('.y5-hop,.k-hop')) return; const b = e.target.closest('button, a'), d = e.target.closest('.scroll-mt-24'), t = d && $('a', d)?.textContent.trim();
      if (b && chu(b, '+ Vi phạm')) return them(); if (!d || !t) return;
      if (b && chu(b, 'Chỉ ghi nhận')) { HV[t].gn = true; ve(); return bao(`Đã ghi nhận · ${HV[t].vp.length} vi phạm · ${t}`, () => { delete HV[t].gn; ve(); }); }
      if (HV[t] && (!b || chu(b, 'Xử lý')) && e.target.closest('[role=button]')) xl(t); else if (b && chu(b, 'Xử lý')) bao(`Mở form Xử lý của ${t}`); };
    g.addEventListener('click', f); khiRoi(() => g.removeEventListener('click', f)); if (moForm === true) them();
  }

  function formGhi(pn, dong, luu) {
    const oc = $('.oc', pn), o = $('input', oc), chon = []; let nhom = ''; const f = $('footer > div', pn), ten = $('#o-ten-1', pn), monCua = { Listening: 'L', Reading: 'R', 'Writing Task 1': 'W1', 'Writing Task 2': 'W2', Speaking: 'S' }; let mon = '';
    ten.placeholder = 'Ví dụ: Không nộp bài Reading'; const khong = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
    const veChan = () => { const du = chon.length && nhom && ten.value.trim(); f.innerHTML = `<button type="button" class="btn" data-x="dong">Đóng</button><span class="flex-1"></span>${chon.length === 1 ? `<button type="button" class="btn" data-x="xl" ${du ? '' : 'disabled'}>Lưu và xử lý</button>` : ''}<button type="button" class="btn btn-primary" data-x="luu" ${du ? '' : 'disabled'}>Lưu vi phạm</button>`; };
    const veHv = () => { $$('.chip-em', oc).forEach((x) => x.remove()); chon.forEach((t) => o.before(html(`<span class="chip-em"><span class="ten-hv">${t}</span><button type="button" data-bo="${t}" aria-label="Bỏ ${t}">✕</button></span>`))); $('.dem-chon', oc).textContent = `${chon.length} / 60`; veChan(); };
    const dsHv = () => { $('.oc-ds', pn)?.remove(); const q = khong(o.value), ds = [...Object.keys(HV), ...KHAC].filter((t, i, a) => a.indexOf(t) === i && !chon.includes(t) && khong(t).includes(q)).slice(0, 6); if (ds.length) oc.after(html(`<div class="oc-ds" role="listbox">${ds.map((t) => `<button type="button" class="oc-muc" role="option" data-hv="${t}"><span class="t">${t}</span></button>`).join('')}</div>`)); };
    o.addEventListener('focus', dsHv); o.addEventListener('input', dsHv); ten.addEventListener('input', veChan);
    pn.addEventListener('mousedown', (e) => { const h = e.target.closest('[data-hv]'); if (h) { e.preventDefault(); chon.push(h.dataset.hv); o.value = ''; veHv(); dsHv(); } else if (!e.target.closest('.oc-vung')) $('.oc-ds', pn)?.remove(); });
    pn.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const nh = b.closest('.flex.flex-wrap.gap-1\\.5');
      if (b.dataset.hv && !chon.includes(b.dataset.hv)) { chon.push(b.dataset.hv); veHv(); $('.oc-ds', pn)?.remove(); }
      if (b.dataset.bo) { chon.splice(chon.indexOf(b.dataset.bo), 1); veHv(); }
      if (nh) { const bo = b.getAttribute('aria-pressed') === 'true'; $$('button', nh).forEach((x) => { const on = x === b && !bo; x.setAttribute('aria-pressed', on); CHON.split(' ').forEach((k) => x.classList.toggle(k, on)); $('[data-dau]', x)?.remove(); if (on) x.insertAdjacentHTML('afterbegin', '<span aria-hidden="true" data-dau>✓</span>'); }); const chuB = bo ? '' : b.textContent.replace('✓', '').trim(); if (chuB in monCua || (bo && nh.getAttribute('aria-label') === 'Môn')) mon = monCua[chuB] || ''; else nhom = chuB; veChan(); }
      if (b.dataset.x === 'dong' || b.getAttribute('aria-label') === 'Đóng') dong();
      if (b.dataset.x === 'luu' || b.dataset.x === 'xl') luu([...chon], [NGAY, nhom, ten.value.trim(), mon, HA], b.dataset.x === 'xl'); });
    veHv();
  }

  function xuly(g) {
    HV = GOC(); cvHa(g); const pn = $('[data-pn]', g), dongTrai = (t) => $$('.cvA-v', g).find((v) => $('.cvA-ten', v)?.textContent.trim() === t.split(' ').slice(-2).join(' ') && /vi phạm|Xử lý/.test(v.textContent));
    const doi = (t) => { if (HV[t].xong || HV[t].gn) dongTrai(t)?.closest('li').setAttribute('hidden', ''); else $$('li[hidden]', g).forEach((l) => l.removeAttribute('hidden')); };
    panelXl(pn, 'Lê Quang Huy', { dong: () => { pn.remove(); $$('.cvA-v.dang-chon', g).forEach((v) => v.classList.remove('dang-chon')); }, doi, mo: (t) => { $$('.cvA-v.dang-chon', g).forEach((v) => v.classList.remove('dang-chon')); dongTrai(t)?.classList.add('dang-chon'); } });
  }

  /* TVV: GVCN chọn Không nâng thì TVV vẫn có việc gọi PH */
  function tvv(g) {
    const pn = $('[data-pn]', g), cu = $('.cvA-v.dang-chon', g), li = cu.closest('li'), m = li.cloneNode(true); cu.classList.remove('dang-chon');
    const w = document.createTreeWalker(m, 4); for (let n; (n = w.nextNode());) n.textContent = n.textContent.replace('Gia Bảo', 'Minh An').replace('WL3', 'Không nâng').replace('18/09/26', '17/09/26'); li.before(m); demCv(g);
    $('header a', pn).textContent = 'Nguyễn Minh An'; $$('header span', pn).find((s) => s.textContent === 'WL3' && !s.children.length).textContent = 'WL1'; $('.kgv-han .tabular-nums', pn).textContent = '17/09/26';
    $('[data-o=moTaChinh] .vb-nd', pn).textContent = 'Đã nhắc An trước lớp, hẹn nộp bù bài trong tuần này.'; $('[data-o=moTaChinh] .vp-phai', pn).innerHTML = 'Xử lý <b>Không nâng</b>';
    const vp = $$('.vp-dong', pn); vp[0].remove(); vp[1].remove(); $('.vp-ngay', vp[2]).textContent = '12/09/26'; $('.vp-ten span', vp[2]).textContent = 'Không nộp bài Writing Task 1 buổi 12/09';
    $('[data-o=moTa] .vb-nd', pn).textContent = 'Trao đổi với PH về 1 vi phạm. Không nâng, giữ WL1.';
    $('.tn-ds', pn).innerHTML = buoc({ tt: 'xong', ten: 'GV ghi 1 vi phạm', ng: KHOA, han: '12/09/26' }) + buoc({ tt: 'xong', ten: 'GVCN xử lý', ng: HA, ct: 'Không nâng', han: NGAY }) + buoc({ tt: 'dang', ten: 'TVV trao đổi với PH', ng: '<span class="ban">Bạn</span>', han: '17/09/26', nay: true }); $('.tien', pn).innerHTML = 'Xong <b>2/3</b>';
    const ht = $('.nut-ht', pn); ht.addEventListener('click', () => { const x = ht.getAttribute('aria-pressed') !== 'true'; ht.setAttribute('aria-pressed', x); ht.lastChild.textContent = x ? 'Đã hoàn thành' : 'Chưa hoàn thành'; ht.classList.toggle('xong', x); });
  }
  Y.push({ so: '⑤', ten: 'Vi phạm', man: [
    { id: 'lop', ten: 'Danh sách của lớp', nen: 'lop-ft-gvcn-ythuc', ve: (g) => lop(g) },
    { id: 'ghi', ten: 'GV ghi', nen: 'lop-ft-gvcn-ythuc', ve: (g) => lop(g, true) },
    { id: 'xuly', ten: 'GVCN xử lý', nen: 'panel-xuly-vipham', ve: xuly },
    { id: 'tvv', ten: 'TVV, sau khi Không nâng', nen: 'panel-tvv-vp', ve: tvv },
  ] });
})();
