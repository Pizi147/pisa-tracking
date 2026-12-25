/* ③ SOS: GVCN tích kỹ năng cần PA cùng chỗ với bước phối hợp; Case là việc con trong tuyến. Một bộ số cho cả ③ ④ ⑧. Dữ liệu giả. */
(() => {
  const HV = {
    ngoc: { ten: 'Trịnh Bảo Ngọc', m: 2, luot: 'MT1', tuan: 'W4 AUG', ovr: '5.0', ovrL: '−0.5', kv: '5.5', ke: 'MT2 · W2 OCT', keKv: '6.0', tg: '6.5', buoc: [['Trao đổi với PH', MAI, '']],
      kn: [['Writing Task 1', KHOA, '4.0', '−1.5', 1], ['Writing Task 2', LINH, '4.0', '−1.5', 1], ['Reading', HA, '4.5', '−1.0', 1]], dat: ['Listening', 'Speaking'] },
    nhi: { ten: 'Kiều Thảo Nhi', m: 3, luot: 'MT2', tuan: 'W3 AUG', ovr: '5.5', ovrL: '−0.5', kv: '6.0', ke: 'MT3 · W4 DEC', keKv: '6.5', tg: '6.5', buoc: [['Trao đổi với PH', MAI, ''], ['GVCN meeting với HV', HA, ''], ['Meeting CX / GĐCN · HV', XEPLICH, 'Bình ghi kết quả']],
      kn: [['Reading', HA, '5.5', '−0.5', 'chay'], ['Listening', HA, '5.5', '−0.5', 1], ['Writing Task 1', KHOA, '5.5', '−0.5', 1], ['Writing Task 2', LINH, '5.5', '−0.5', 1], ['Speaking', THUTRANG, '5.5', '−0.5', 1]], dat: [] },
    chau: { ten: 'Lý Minh Châu', m: 1, luot: 'MT2', tuan: 'W1 AUG', ovr: '6.0', ovrL: '−0.5', kv: '6.5', ke: 'MT3 · W3 OCT', keKv: '6.5', tg: '7.0', buoc: [['Trao đổi với PH', MAI, ''], ['GVCN meeting với HV', HA, '']], kn: [['Reading', HA, '5.0', '−1.5', 1]], dat: ['Listening', 'Writing', 'Speaking'] },
  };
  const MA = { Listening: 'L', Reading: 'R', 'Writing Task 1': 'W1', 'Writing Task 2': 'W2', Speaking: 'S' };
  let ai, toi, st;
  const moi = () => { st = {}; Object.keys(HV).forEach((x) => (st[x] = { mo: x === 'chau', pa: x === 'chau', b: HV[x].buoc.map(() => true), k: HV[x].kn.map((k) => k[4] === 1), ly: {} })); };
  moi();
  const pill = (m) => `<span class="inline-flex h-[22px] items-center rounded px-2 text-xs font-semibold ${S_LOP[m]}">SOS ${m}</span>`;
  const la = (n) => (n === toi ? 'Bạn' : n);
  const bo = (x) => { const h = HV[x], s = st[x]; return [...h.buoc.map((b, i) => ['b' + i, b[0], !s.b[i]]), ...h.kn.map((k, i) => ['k' + i, k[0], k[4] === 1 && !s.k[i]])].filter((r) => r[2]); };
  const thieuLy = (x) => bo(x).some(([k]) => (st[x].ly[k] || '').trim().length < 3);
  const soTich = (x) => st[x].b.filter(Boolean).length + st[x].k.filter(Boolean).length;
  const gop = (h) => { const r = []; h.kn.forEach((k) => { const t = k[0].replace(/ Task \d/, ''); if (!r.some((x) => x[0] === t)) r.push([t, k[3]]); }); return r; };
  const so = (t) => parseFloat(t.replace('−', '-'));
  const moTa = (h) => { const g = gop(h), nho = Math.min(...g.map((x) => so(x[1]))); return `<span class="block"><b>${h.ten}</b> đang ở trạng thái <b>SOS ${h.m}</b> sau <b>${h.luot} · ${h.tuan}</b>.</span><ul class="chu-ds"><li class="chu-o-diem"><span>Overall <b>${h.ovr}<i> ${h.ovrL}</i></b> <small>Kỳ vọng ${h.kv}</small></span>${g.map(([t, l]) => `<span class="${so(l) === nho ? 'nang' : ''}">${t} <b>${l}</b></span>`).join('')}${h.dat.map((t) => `<span>${t} <b>Đạt</b></span>`).join('')}</li><li>Kỳ vọng tiếp theo: ${h.ke} · <b>${h.keKv}</b> · Target <b>${h.tg}</b></li></ul>`; };
  const dongLy = (t) => (t ? `<li class="y3-ly"><span>${t}</span></li>` : '');
  /* Tuyến sau khi mở. PH tới lượt khi GV đã chọn PA. */
  function dsTuyen(x, nay) {
    const h = HV[x], s = st[x], cho = !s.pa && h.kn.some((k, i) => s.k[i]);
    if (x === 'chau') return tuyen('Phối hợp <b>2/2</b>', buoc({ tt: 'xong', ten: 'Máy báo SOS 1', ng: 'Máy', han: '10/08/26' }) + nhomTn('Phối hợp') + buoc({ tt: 'xong', con: 1, ten: 'GVCN meeting với HV', ng: la(HA), han: '13/08/26' }) + buoc({ tt: 'xong', con: 1, ten: 'Trao đổi với PH', ng: la(MAI), han: '14/08/26' }) + nhomTn('Kỹ năng cần PA') + buoc({ tt: 'dang', con: 1, ten: 'Reading', ng: la(HA), ct: 'PA đang chạy, chờ kết quả', han: '17/09/26' }));
    const chua = bo(x).length && !s.pa ? 'Chờ Head duyệt bỏ' : 'Không cần PA';
    return tuyen(`Phối hợp <b>0/${s.b.filter(Boolean).length}</b>`, buoc({ tt: 'xong', ten: `Máy báo SOS ${h.m}`, ng: 'Máy', ct: `Overall ${h.ovr}`, han: '14/09/26' }) + buoc({ tt: 'xong', ten: 'Chọn bước SOS', ng: la(HA), han: '14/09/26' }) + nhomTn('Phối hợp') +
      h.buoc.map((b, i) => { const ph = /PH/.test(b[0]); return !s.b[i] ? buoc({ tt: 'bo', con: 1, ten: b[0], ct: s.pa ? 'Đã bỏ' : 'Chờ Head duyệt bỏ' }) + dongLy(s.ly['b' + i]) : ph && cho ? buoc({ tt: 'cho', con: 1, ten: b[0], ng: la(b[1]), ct: 'Sau khi GV chọn PA' }) : buoc({ tt: 'dang', con: 1, ten: b[0], ng: la(b[1]), ct: b[2], han: '18/09/26', nay: nay === b[0] }); }).join('') +
      (h.kn.some((k, i) => k[4] === 'chay' || s.k[i] || k[4] === 1) ? `<li class="nhom k-moi"><span>Kỹ năng cần PA</span></li>` : '') +
      h.kn.map((k, i) => { const chay = k[4] === 'chay'; if (!chay && !s.k[i]) return k[4] === 1 ? buoc({ tt: 'bo', con: 1, ten: k[0], ct: chua }) + dongLy(s.ly['k' + i]) : '';
        const c = chay || s.pa; return buoc({ tt: 'dang', con: 1, ten: k[0], ng: la(k[1]), ct: c ? 'PA đang chạy' : 'Mô tả Case', han: c ? `đến ${h.ke.split(' · ')[1]}` : '18/09/26', bam: nay === k[0] ? '' : 'k' + i, nay: nay === k[0] }); }).join(''));
  }
  window.tuyenSos = (x, nguoi, nay) => { toi = nguoi; moi(); st[x].mo = true; return dsTuyen(x, nay).replaceAll('class="tb-lk"', 'class="tb-lk" disabled'); };
  const theo = (h, tru) => [...new Set([HA, ...h.kn.map((k) => k[1]), MAI, VY, BINH])].filter((n) => n !== tru);

  /* ---- panel SOS: chọn, hoặc đã mở ---- */
  function panel(pn, goc0, veLai, xemThoi) {
    const h = HV[ai], s = st[ai], cu = pn; pn = html(goc0); cu.replaceWith(pn);
    const h2 = $('h2', pn); h2.children[0].outerHTML = pill(h.m); h2.children[1].innerHTML = `${h.luot} – ${h.ten}`; $$('.min-w-0', h2.nextElementSibling).filter((e) => !e.children.length)[1].textContent = h.tuan;
    $('.vb-nd', pn).innerHTML = moTa(h); $('.kgv-pt .kgv-gt', pn).innerHTML = `<span class="min-w-0">${anh(HA, 1)}${toi === HA ? '<span class="ban"> (bạn)</span>' : ''}</span>`; $('.kgv-theo .ds-nguoi', pn).outerHTML = dsAnh(theo(h, HA)); $('.cpa-bo', pn)?.remove();
    const khung = $('.tn', pn).parentElement, chan = $('footer > div', pn), han = $('.kgv-han .kgv-gt', pn);
    const oTich = (loai, i, ten, ng, ct) => { const on = s[loai][i], id = `y3-${loai}${i}`, can = !on && !(loai === 'k' && h.kn[i][4] === 0); return `<li class="tb con chon-b ${on ? '' : 'tat'}"><input type="checkbox" id="${id}" data-tich="${loai}${i}" ${on ? 'checked' : ''}><label class="tb-ten" for="${id}">${ten}</label><span class="tb-ng">${ng === 'Bạn' ? '<span class="ban">Bạn</span>' : ng}</span><span class="tb-ct">${ct}</span></li>${can ? `<li class="chon-ld"><input class="field w-full" data-ly="${loai}${i}" value="${s.ly[loai + i] || ''}" placeholder="Lý do bỏ" aria-label="Lý do bỏ ${ten}"></li>` : ''}`; };
    const diem = (k) => `<span class="y3-d"><b>${k[2]}</b> <i>${k[3]}</i></span>`;
    const ve = () => {
      if (s.mo) { khung.innerHTML = dsTuyen(ai); han.innerHTML = `<span class="text-sm font-medium tabular-nums text-dim">${ai === 'chau' ? 'đến W3 OCT' : '20/09/26'}</span>`; return; }
      const n = soTich(ai), t = h.buoc.length + h.kn.filter((x) => x[4] !== 'chay').length;
      khung.innerHTML = tuyen(`Chọn <b>${n}/${t}</b>`, buoc({ tt: 'xong', ten: `Máy báo SOS ${h.m}`, ng: 'Máy', ct: `Overall ${h.ovr}`, han: '14/09/26' }) + nhomTn('Phối hợp') + h.buoc.map((b, i) => oTich('b', i, b[0], la(b[1]), b[2])).join('') + '<li class="nhom k-moi"><span>Kỹ năng cần PA</span></li>' + h.kn.map((x, i) => (x[4] === 'chay' ? buoc({ tt: 'dang', con: 1, ten: x[0], ng: la(x[1]), ct: 'PA đang chạy', bam: 'k' + i }) : oTich('k', i, x[0], la(x[1]), diem(x)))).join(''));
      $('[data-mot]', chan)?.remove(); chan.insertAdjacentHTML('beforeend', `<button type="button" class="btn btn-primary k-moi" data-mot ${thieuLy(ai) ? 'disabled' : ''}>${n ? 'Mở tuyến' : 'Gửi Head duyệt'}</button>`);
    };
    ve();
    if (xemThoi) $$('.tb-lk', pn).forEach((b) => { const k = h.kn[+b.dataset.bam?.slice(1)]; if (!k) b.replaceWith(b.textContent); });
    pn.addEventListener('change', (e) => { const t = e.target.dataset.tich; if (!t) return; s[t[0]][+t.slice(1)] = e.target.checked; ve(); (e.target.checked ? $(`[data-tich=${t}]`, pn) : $(`[data-ly=${t}]`, pn))?.focus(); });
    pn.addEventListener('input', (e) => { const t = e.target.dataset.ly; if (t) { s.ly[t] = e.target.value; $('[data-mot]', pn).disabled = thieuLy(ai); } });
    pn.addEventListener('click', (e) => { const x = ai; if (e.target.closest('[data-mot]')) { s.mo = true; veLai(); bao('✓ Đã mở tuyến', () => { st[x].mo = false; ai = x; veLai(); }); } const b = e.target.closest('[data-bam^=k]'); if (b) moCase(pn, +b.dataset.bam.slice(1), veLai); });
    return pn;
  }
  /* ---- Case mở ngay trong panel đang mở ---- */
  function moCase(pn, i, ve) { const p2 = $('[data-pn]', NEN('panel-case-mota')); pn.replaceWith(p2); sua(p2, i, ve); return p2; }
  function sua(p2, i, ve) {
    const h = HV[ai], s = st[ai], k = h.kn[i], chay = k[4] === 'chay' || s.pa, cua = k[1] === toi, h2 = $('h2', p2);
    h2.textContent = `${chay ? 'Case' : 'Mô tả Case'} · ${h.ten}`; h2.before(nutVe(ve)); $('.sos-dong', p2)?.remove();
    const w = document.createTreeWalker(h2.nextElementSibling, 4); for (let n; (n = w.nextNode());) n.textContent = n.textContent.replace('Writing Task 2', k[0]).replace('MT1', h.luot).replace(/W4.AUG/, h.tuan);
    const p = $$('*', h2.nextElementSibling).find((e) => !e.children.length && /^SOS \d$/.test(e.textContent.trim())); if (p) p.outerHTML = pill(h.m);
    $('.kgv-pt .kgv-gt', p2).innerHTML = `<span class="min-w-0">${anh(k[1], 1)}${cua ? '<span class="ban"> (bạn)</span>' : ''}</span>`;
    if (chay) $('.kgv-han .kgv-gt', p2).innerHTML = `<span class="text-sm font-medium tabular-nums text-dim">đến ${h.ke.split(' · ')[1]}</span>`;
    const co = h.kn.map((x, j) => [x, j]).filter(([x, j]) => x[4] === 'chay' || s.k[j]);
    $('.kn-tabs', p2).innerHTML = co.map(([x, j]) => `<button type="button" role="tab" data-tab="${j}" aria-selected="${j === i}" tabindex="${j === i ? 0 : -1}"><b>${x[0]}</b><span>${x[4] === 'chay' || s.pa ? 'PA đang chạy' : 'Chờ mô tả Case'}</span></button>`).join('');
    const d = $$('.cs-diem b', p2); d[0].textContent = k[2]; d[1].textContent = h.kv; d[2].textContent = k[3]; $('.cs-diem-luot a', p2).textContent = `${h.luot} · ${h.tuan}`;
    const nn = { Reading: ['Từ vựng / ngữ pháp', 'Kỹ năng làm bài', 'Tư duy logic', 'Quản lý thời gian', 'Khác'], Listening: ['Từ vựng / ngữ pháp', 'Tư duy và kỹ năng làm bài', 'Tâm lý và độ tập trung', 'Ngôn ngữ', 'Khác'], Speaking: ['Trôi chảy / mạch lạc', 'Từ vựng', 'Ngữ pháp', 'Phát âm', 'Khác'] }[k[0]], chip = $('[data-chip-nhom]', p2), b1 = $$('.cs-buoc', p2), viet = tim('button', 'Viết Mô tả', p2), pa = tim('button', '+ Thêm PA', p2);
    if (nn) { const m = chip.children[0]; chip.innerHTML = ''; nn.forEach((t) => { const c = m.cloneNode(true); c.textContent = t; chip.append(c); }); }
    const bat = (b, on) => { b.setAttribute('aria-pressed', on); b.classList.toggle('btn-primary', on); };
    const doi = (rong) => { const du = !rong && $('[aria-pressed=true]', chip); b1[0].dataset.tt = du ? 'xong' : 'dang'; viet.hidden = !!du || !cua; pa.disabled = !du; pa.hidden = !cua; pa.classList.toggle('ml-auto', !!du); $('.muc-phu', b1[0]).textContent = du ? `${k[0]} ${k[3]}` : 'chờ mô tả'; };
    const o = $('.cs-mo-ta .vb-soan-o', p2); let M; M = oMau(o, MAU[MA[k[0]]], (r) => doi(r)); viet.addEventListener('click', () => o.focus());
    chip.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && cua) { bat(b, b.getAttribute('aria-pressed') !== 'true'); doi(M.rong()); } });
    if (chay) { bat(chip.children[0], true); M.dat(['Passage 3, True/False/Not Given đúng 3/6', 'đọc chậm, đoán theo từ giống', 'câu 31, 33 bỏ trống']); b1[1].dataset.tt = 'dang'; const the = $('.the-pa', p2); the.parentElement.classList.remove('cho-luot'); $('.phu-pa', the).textContent = `Theo quy chế · đến ${h.ke}`; $('.tt-pa', the).textContent = 'Đang chạy'; $('.ly-do', p2).textContent = `khi có điểm ${h.ke}`; }
    if (!cua) { o.contentEditable = false; $('.vb-thanh', o.parentElement)?.remove(); $$('button', chip).forEach((b) => (b.disabled = b.getAttribute('aria-pressed') !== 'true')); if (!chay) o.innerHTML = '<div class="text-faint">Chưa có mô tả</div>'; tim('button', 'Hoàn thành Case', p2).disabled = true; }
    $$('.tn', p2).pop().outerHTML = dsTuyen(ai, k[0]);
    p2.addEventListener('click', (e) => { const t = e.target.closest('[data-tab],[data-bam^=k]'); if (t) moCase(p2, +(t.dataset.tab ?? t.dataset.bam.slice(1)), ve); else if (e.target.closest('[aria-label=Đóng]') || e.target.textContent === 'Đóng') ve(); });
  }
  /* ---- GVCN: danh sách bên trái đổi theo tuyến đã mở ---- */
  function manHa(g) {
    toi = HA; cvHa(g); const goc0 = $('[data-pn]', g).outerHTML, nhom = $('[data-khoa^="hien:phoi-hop:chon_buoc"]', g).closest('li'), ul = nhom.parentElement;
    const lop = 'MB FT 101', dg = (x, viec, luot, them, han, khoa) => html(dongCv({ lop, ten: tenGon(HV[x].ten), nhan: sos(HV[x].m), viec, luot, them, han, qua: han < '17' ? 'sap' : '', khoa, moi: 1 }));
    const veLai = () => {
      $$('[data-y3]', ul).forEach((e) => e.remove()); const ds = [], ca = ['ngoc', 'nhi'], mo1 = ca.some((x) => st[x].mo); nhom.hidden = mo1;
      if (mo1) ca.forEach((x) => { const h = HV[x], s = st[x]; if (!s.mo) return ds.push(dg(x, 'Chọn bước SOS', h.luot, '', '15/09/26', 'sos:' + x)); ds.push(dg(x, 'SOS', h.luot, soTich(x) ? '' : '<span class="cv-them">Chờ Head duyệt</span>', '20/09/26', 'sos:' + x)); h.buoc.forEach((b, i) => { if (s.b[i] && b[1] === HA) ds.push(dg(x, b[0].replace('GVCN meeting', 'Meeting'), h.luot, '', '18/09/26', 'sos:' + x)); }); h.kn.forEach((k, i) => { if (s.k[i] && k[1] === HA) ds.push(dg(x, 'Mô tả Case', h.luot, kn(MA[k[0]]), '18/09/26', `case:${x}:${i}`)); }); });
      ds.forEach((d) => { d.dataset.y3 = 1; ul.append(d); }); if (nhom.hidden) nhom.remove(); else if (!nhom.isConnected) ul.append(nhom); xepHan(g);
      $$('.cvA-v', g).forEach((e) => { const k = e.dataset.mo || { 'sos_cha:185': 'sos:ngoc', 'sos_cha:221': 'sos:nhi' }[e.dataset.khoa]; e.classList.toggle('dang-chon', k === 'sos:' + ai && !/Meeting/.test(e.textContent)); });
      panel($('[data-pn]', g), goc0, veLai);
    };
    g.onclick = (e) => { const d = e.target.closest('.cvA-v'), k = d && (d.dataset.mo || { 'sos_cha:185': 'sos:ngoc', 'sos_cha:221': 'sos:nhi' }[d.dataset.khoa]); if (!k || !/^(sos|case):/.test(k)) return; const [l, x, i] = k.split(':'); ai = x; veLai(); if (l === 'case') { moCase($('[data-pn]', g), +i, veLai); $$('.cvA-v', g).forEach((r) => r.classList.toggle('dang-chon', r.dataset.mo === k)); } };
    khiRoi(() => (g.onclick = null)); veLai();
  }
  /* ---- Xem tuyến từ việc con: GV môn, TVV ---- */
  function xem(g, bu = { ai: 'ngoc', toi: MAI }) {
    if (!bu.giu) moi(); ({ ai, toi } = bu); st[ai].mo = true; if (bu.pa) datPa(); const pn = $('[data-pn]', g), goc0 = $('[data-pn]', NEN('panel-sos-cha-chon')).outerHTML;
    if (toi === MAI) dsTheoDoi(g, ai); else if (toi === HA) cvHa(g); else gopCham(g, { lop: '2 lớp', con: 12, han: '08/07/26', bam: () => mo('①', 'panel') });
    if (toi === HA) $$('.cvA-v', g).forEach((e) => e.classList.toggle('dang-chon', new RegExp(HV[ai].ten.split(' ').slice(-2).join(' ')).test(e.textContent) && /Kết quả PA/.test(e.textContent)));
    const ve = () => panel($('[data-pn]', g), goc0, ve, true); ve(); g.onclick = (e) => { const x = e.target.closest('[data-mo^="td:"]')?.dataset.mo.slice(3); if (x) { ai = x; st[x].mo = x !== 'nhi'; if (x === 'nhi') st[x].mo = true; dsTheoDoi(g, x); ve(); } }; khiRoi(() => (g.onclick = null));
  }
  /* ---- TVV: Trao đổi với PH khi GV đã chọn PA ---- */
  const datPa = () => { const s = st.ngoc; s.mo = s.pa = true; s.k[0] = false; s.ly.k0 = 'Đang học thêm Task 1 ở nhà, tháng sau xem lại'; };
  function tvvPh(g) {
    toi = MAI; ai = 'ngoc'; moi(); datPa(); const h = HV.ngoc, s = st.ngoc, pn = $('[data-pn]', g);
    const nhom = $('[data-khoa^="hien:bao-ph:bao_ph_yt:3"]', g).closest('li'); $('[data-khoa="bao-ph:5"]', nhom).closest('li').remove(); $('.cvA-ten span', nhom).textContent = '2 HV'; $('.dang-chon', nhom)?.classList.remove('dang-chon'); nhom.after(html(dongCv({ lop: 'MB FT 101', ten: tenGon(h.ten), nhan: sos(2), viec: 'Trao đổi với PH', them: '<span class="cv-them">MT1 · Phối hợp SOS</span>', han: '18/09/26', chon: 1, moi: 1 }))); xepHan(g);
    $('[aria-label^="Quay lại"]', pn).addEventListener('click', () => mo('③', 'xem', { nen: 'panel-tvv-ph', ai: 'ngoc', toi: MAI, pa: 1 }));
    const w = document.createTreeWalker(pn, 4); for (let n; (n = w.nextNode());) n.textContent = n.textContent.replace('Ngô Bảo Châu', h.ten).replace('SOS 3 sau MT2', 'SOS 2 sau MT1');
    const p = $$('*', $('h2', pn).nextElementSibling).find((e) => !e.children.length && /^SOS \d$/.test(e.textContent.trim())); if (p) p.outerHTML = pill(2);
    $('[data-o=moTaChinh] .vb-nd', pn).innerHTML = moTa(h); $('.kgv-theo .ds-nguoi', pn).outerHTML = dsAnh(theo(h, MAI));
    const PA = { Reading: 'Mỗi tuần hai bài Matching Headings, cô Hà chữa', 'Writing Task 2': 'Mỗi tuần viết một dàn ý Task 2, cô Linh chữa' };
    $('[data-o=casePa]', pn).innerHTML = `<div class="k-moi y3-pa"><h3 class="muc-h">Case & phương án</h3><ul>${h.kn.slice().reverse().map((k) => { const i = h.kn.indexOf(k); return s.k[i] ? `<li><b>${k[0]}</b><span>Xếp tự học · đến MT2 · W2 OCT<small>${PA[k[0]]}</small></span><i>${k[1]}</i></li>` : `<li class="mo"><b>${k[0]}</b><span>Không cần PA<small>${s.ly['k' + i]}</small></span><i>${HA}</i></li>`; }).join('')}</ul></div>`;
    $$('.tn', pn).pop().outerHTML = dsTuyen('ngoc', 'Trao đổi với PH'); const ht = $('.nut-ht', pn);
    ht.addEventListener('click', () => { const on = ht.getAttribute('aria-pressed') !== 'true'; ht.setAttribute('aria-pressed', on); ht.lastChild.textContent = on ? 'Hoàn thành' : 'Chưa hoàn thành'; if (on) bao('✓ Đã hoàn thành', () => ht.click()); });
    pn.addEventListener('click', (e) => { const b = e.target.closest('[data-bam^=k]'); if (b) moCase(pn, +b.dataset.bam.slice(1), () => mo('③', 'tvv')); });
  }
  /* ---- Đang theo dõi ---- */
  function dsTheoDoi(g, chon) {
    const m = $$('.cv-m', g); m.forEach((b) => { const on = /Đang theo dõi/.test(b.textContent); if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); b.classList.remove('dang'); });
    const that = $('.cvA', NEN('cv-tvv-theodoi')), c = $('.cvA', g); const cu = Object.fromEntries($$('.cvA-v', that).map((d) => [d.dataset.khoa, d.closest('li')]));
    c.className = chon ? c.className : that.className; if (!chon) c.innerHTML = that.innerHTML; const ds = (o) => { const l = html(dongCv(o)); if (o.pt) $('.cvA-hn', l).insertAdjacentHTML('beforebegin', `<span class="cvA-pt">${tenGon(o.pt)}</span>`); return l.outerHTML; }, lop = 'MB FT 101';
    const hv = (x, viec, luot, them, han, qua = '') => ds({ lop, ten: tenGon(HV[x].ten), nhan: sos(HV[x].m), viec, luot, them: `<span class="cv-them">${them}</span>`, han, qua, pt: HA, khoa: 'td:' + x, chon: chon === x, moi: 1 });
    const than = mucCv('Tuần này', 0, hv('nhi', 'Chọn bước SOS', 'MT2', '', '15/09/26', 'sap') + hv('ngoc', 'SOS', 'MT1', 'chờ chọn PA 3', '20/09/26') + Object.values(cu).map((l) => l.outerHTML).join('')) + mucCv('Đang chạy PA', 0, hv('chau', 'SOS', 'MT2', 'còn 1 Case · tháng 1: Tiến bộ một phần', 'đến W3 OCT'));
    if (chon) c.innerHTML = than; else { $$('section', c).forEach((x) => x.remove()); c.insertAdjacentHTML('beforeend', than); }
    $$('section', c).forEach((x) => x.classList.add('mb-0')); xepHan(g); const n = $$('.cvA-v', c).length, d = $('.cv-dem', g); if (d) d.innerHTML = `<b class="font-semibold tabular-nums text-[color:var(--text)]">${n}</b> việc đang theo dõi`; const m0 = $('.cv-m-so', g); if (m0) m0.textContent = 14;
  }
  /* ---- Head duyệt: một thẻ cho một HV ---- */
  function duyet(g) {
    moi(); datPa(); $$('.dyc-chip', g).filter((e) => e.textContent === 'Tutor').forEach((e) => (e.textContent = 'Xếp tự học'));
    $$('.dyc-vd', g).forEach((e) => { if (/Không nâng · RP 1\.1/.test(e.textContent)) e.lastChild.textContent = 'Vượt bậc · RP 1.2'; });
    const the = $('#the-4', g), the2 = $('#the-2', g), n = (t) => (the.closest('section').querySelector('.dyc-dau span').firstChild.textContent = `${t} yêu cầu · `);
    const the_ = (t, ten, ds, giu, sosChu, mo) => { t.classList.add('k-moi'); $('.dyc-vd', t).lastChild.textContent = 'Bỏ ' + ten; $('.dyc-lq', t).textContent = 'Trần Ngọc Hà gửi'; $$('.dyc-sos .inline-flex,.dyc-sos2 .inline-flex', t).forEach((e) => (e.textContent = sosChu)); $$('[title]', t).forEach((e) => e.removeAttribute('title'));
      const ct = html(`<ul class="y3-duyet">${ds.map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join('')}<li><b>Giữ lại</b><span>${giu}</span></li></ul>`), nut = $('.dyc-mo', t), dat = (on) => { ct.hidden = !on; nut.setAttribute('aria-expanded', on); }; t.append(ct); dat(mo); nut.addEventListener('click', () => dat(ct.hidden)); };
    the_(the2, 'GVCN meeting với HV · Reading', [['GVCN meeting với HV', 'Vừa nói chuyện với HV hôm 12/09 khi xử lý vi phạm'], ['Reading −0.5', 'Sai do hết giờ, đang luyện cùng cả lớp']], 'Trao đổi với PH · Meeting CX / GĐCN · Listening · Speaking', 'SOS 3 · L, R, S', false);
    the_(the, 'Writing Task 1', [['Writing Task 1 −1.5', st.ngoc.ly.k0]], 'Trao đổi với PH · Reading · Writing Task 2', 'SOS 2 · R, W', true);
    const dem = (k) => { $$('*', g).filter((e) => !e.children.length && e.textContent.trim() === String(k + 1) && e.closest('.cv-dem,[aria-label="Lọc yêu cầu"] [aria-pressed=true],[data-hd=cv-nhom-duyet]')).forEach((e) => (e.textContent = k)); n(k - 4); };
    const di = (t) => { the.hidden = true; dem(9); bao(t, () => { the.hidden = false; $$('.cv-dem b', g)[0].textContent = 10; $('[data-hd=cv-nhom-duyet] .cv-m-so', g).textContent = 10; $('[aria-label="Lọc yêu cầu"] button span', g).textContent = 10; n(6); }); };
    $('.btn-primary', the).addEventListener('click', () => di('✓ Đã duyệt · Trịnh Bảo Ngọc'));
    $('.dyc-nut .btn', the).addEventListener('click', (e) => { const p = hopNho(e.currentTarget, { nhan: 'Từ chối', rong: 320, than: '<div class="flex flex-col gap-3 p-4"><label class="block"><span class="mb-1.5 block text-[14px] font-semibold">Lý do từ chối</span><input class="field w-full"></label><button type="button" class="btn btn-primary self-end" disabled>Từ chối</button></div>' }), i = $('input', p), b = $('button', p); i.addEventListener('input', () => (b.disabled = i.value.trim().length < 3)); b.addEventListener('click', () => { p.dong(); di('✓ Đã từ chối · hai mục giữ trong tuyến'); }); });
  }
  Y.push({ so: '③', ten: 'SOS và Case', man: [
    { id: 'chon', ten: 'GVCN chọn', nen: 'panel-sos-cha-chon', ve: (g, bu) => { moi(); ai = bu?.ai || 'ngoc'; manHa(g); } },
    { id: 'tuyen', ten: 'Sau khi mở tuyến', nen: 'panel-sos-cha-chon', ve: (g, bu) => { moi(); ai = 'ngoc'; st.ngoc.mo = true; manHa(g); if (bu?.kn != null) $(`[data-mo="case:ngoc:${bu.kn}"]`, g).click(); } },
    { id: 'case', ten: 'GV Writing mở Case', nen: 'panel-case-mota', ve: (g) => { moi(); ai = 'ngoc'; toi = LINH; st.ngoc.mo = true; gopCham(g, { lop: '2 lớp', con: 12, han: '08/07/26', bam: () => mo('①', 'panel') }); sua($('[data-pn]', g), 1, () => mo('③', 'xem', { nen: 'panel-case-mota', ai: 'ngoc', toi: LINH })); } },
    { id: 'tvv', ten: 'TVV gọi PH', nen: 'panel-tvv-ph', ve: tvvPh },
    { id: 'theodoi', ten: 'TVV · Đang theo dõi', nen: 'cv-tvv-theodoi', ve: (g) => { toi = MAI; moi(); dsTheoDoi(g); g.onclick = (e) => { const x = e.target.closest('[data-mo^="td:"]')?.dataset.mo.slice(3); if (x) mo('③', 'xem', { nen: 'panel-tvv-ph', ai: x, toi: MAI }); }; khiRoi(() => (g.onclick = null)); } },
    { id: 'duyet', ten: 'Head duyệt', nen: 'cv-head-duyet', ve: duyet },
    { id: 'xem', ten: 'Xem tuyến', nen: 'panel-tvv-ph', an: true, ve: xem },
  ] });
})();
