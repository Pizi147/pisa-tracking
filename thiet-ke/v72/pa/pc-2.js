/* Phân công GV, cách 2: theo GV. Trái là chỗ cần GV, phải là sức dạy từng người (ít lớp trước); bấm Giao hoặc kéo thả.
   Bấm lớp trong một GV để chuyển lớp đó sang người khác. Lựa chọn chưa lưu dùng chung với pc-1. Khoá hash: p2_o (chỗ đang chọn), p2_gv (GV đang mở). */
(function () {
  const B = window.BP, e = B.esc, P = window.PHANCONG, { nhap } = P;
  const tenCho = (kh) => { const [l, k] = kh.split('|'); return `${DL.lop(l).ma} · ${DL.tenKy(k, DL.lop(l))}`; };
  const thieu = () => P.mo().sort((a, b) => P.nang0(b) - P.nang0(a)).flatMap((l) => P.thieuKy(l).map((k) => `${l.id}|${k}`));
  /* Đã giao nhưng tuần này chưa ai dạy: vẫn nằm trong danh sách, xuống dưới */
  const sau = () => P.mo().flatMap((l) => P.trongKy(l).map((k) => `${l.id}|${k}`));
  /* Lớp của một GV theo lựa chọn hiện tại: [{kh, sap}] */
  const lopCua = (g) => P.mo().flatMap((l) => P.KYS[l.loai].map((k) => { const kh = `${l.id}|${k}`, ch = l.choDoi.find((c) => c.ky === k); return { kh, l, k, gv: nhap[kh] || ch?.gv || l.gv[k], moi: !!nhap[kh], tu: !nhap[kh] && ch?.tu, het: !nhap[kh] && ch && l.gv[k] === g && ch.gv !== g && ch.tu }; })).filter((x) => x.gv === g || x.het);
  const kyCua = (xs) => ['L', 'R', 'W', 'S'].map((k) => [k, xs.filter((x) => x.k[0] === k && !x.het).length]).filter((x) => x[1]).map(([k, n]) => `${k} ${n}`).join(' · ');
  function ve(goc, tt) {
    P.sach(); goc.dataset.nhung = 'pc-2'; const sua = P.sua(tt), rieng = tt.trang === 'pc', cho = thieu(), ca = [...cho, ...sau()], chuyen = Object.keys(nhap).filter((k) => !ca.includes(k));
    const o = sua ? (tt.p2_o && DL.lop(tt.p2_o.split('|')[0]) ? tt.p2_o : cho.find((k) => !nhap[k])) || null : null, [lid, ky] = (o || '|').split('|');
    const t = P.tai(nhap), tb = P.tb(t), max = Math.max(...Object.values(t), 1), q = DL.khong((tt.loc || '').trim());
    const gs = (o ? P.goiY(lid, ky, nhap) : P.gvs().map((g) => ({ ...g, so: t[g.id] })).sort((a, b) => a.so - b.so)).filter((g) => !q || DL.khong(g.ten).includes(q) || lopCua(g.id).some((x) => DL.khong(x.l.ma).includes(q)));
    const dongCho = (kh) => { const [li, k] = kh.split('|'), l = DL.lop(li), g = nhap[kh], ch = l.choDoi.find((c) => c.ky === k), ai = P.KYS[l.loai].filter((x) => x !== k && l.gv[x]).map((x) => `${DL.nganKy(x, l)} ${DL.nguoi(l.gv[x]).ngan}`).join(' · ');
      return `<div class="pc-2-cho${kh === o ? ' chon' : ''}"${sua ? ` draggable="true" data-keo="${kh}"` : ''}><${sua ? `button type="button" data-lam="o" data-arg="${kh}" data-muc="${kh}"${kh === o ? ' aria-current="true"' : ''}` : 'div'} class="pc-2-nd"><span class="hang" style="gap:8px"><b>${e(l.ma)}</b><span class="${g || l.gv[k] ? '' : 'do'}">${e(DL.tenKy(k, l))}</span></span><span class="phu">${g ? `<b class="xanh">${e(DL.nguoi(g).ten)}</b>${l.gv[k] ? ` thay ${e(DL.nguoi(l.gv[k]).ngan)}` : ''}` : l.gv[k] ? `đang là ${e(DL.nguoi(l.gv[k]).ten)}` : ch ? `<span class="do">Trống đến ${DL.tuan(ch.tu)}</span>, ${e(DL.nguoi(ch.gv).ngan)} nhận` : e(ai)}</span></${sua ? 'button' : 'div'}>${g ? B.nut('', { icon: 'sai', loai: 'tron', lam: 'thoi', arg: kh, ten: `Bỏ chọn ${tenCho(kh)}` }) : ''}</div>`; };
    const dongGv = (g) => { const xs = lopCua(g.id), mo = tt.p2_gv === g.id, nay = o && (nhap[o] || DL.lop(lid).gv[ky]) === g.id;
      return `<div class="pc-2-gv${mo ? ' mo-ra' : ''}" data-tha="${g.id}"><button type="button" class="pc-2-ten" data-lam="mo" data-arg="${g.id}" aria-expanded="${mo}"${xs.length ? '' : ' disabled'}><b class="mot-dong">${e(g.ten)}</b><span class="phu mot-dong">${xs.length ? kyCua(xs) : 'Chưa có lớp'}</span></button>
        <div class="pc-2-tai${P.nang(g.so, t) ? ' nang' : ''}" role="img" aria-label="${g.so} lớp, trung bình ${tb.toFixed(1)}"><i style="width:${g.so / max * 100}%"></i><u style="left:${tb / max * 100}%"></u></div><span class="so pc-2-so">${g.so} lớp</span>
        <span class="phu pc-2-ly">${o ? P.chuTrung(g) || (g.quen ? 'dạy lớp này' : '') : ''}</span>${sua ? `<span class="phai">${nay ? '<span class="phu">đang giữ</span>' : o ? B.nut('Giao', { co: 'nho', loai: g === gs[0] ? 'chinh' : '', lam: 'giao', arg: g.id, ten: `Giao ${tenCho(o)} cho ${g.ten}` }) : ''}</span>` : ''}
        ${mo ? `<div class="pc-2-lop">${xs.map((x) => { const c = `${e(x.l.ma)} <span class="phu">${e(DL.nganKy(x.k, x.l))}${x.moi ? ', chưa lưu' : x.het ? `, đến ${DL.tuan(x.het)}` : x.tu ? `, từ ${DL.tuan(x.tu)}` : ''}</span>`; return sua ? `<button type="button" class="loc" data-lam="o" data-arg="${x.kh}" aria-pressed="${x.kh === o}" draggable="true" data-keo="${x.kh}">${c}</button>` : `<span class="loc">${c}</span>`; }).join('')}</div>` : ''}</div>`; };
    goc.innerHTML = `<div class="${rieng ? 'trang ' : ''}cot pc-2" data-khu="phan-cong" style="gap:16px">${rieng ? `<div class="hang" style="gap:20px"><h1 class="h1">Phân công GV</h1><div style="width:240px">${B.oTim(tt.loc || '', { goiY: 'Lọc theo GV, lớp' })}</div></div>` : ''}
      <div class="pc-2-hai"><section><h2 class="h3">Thiếu GV <span class="phu">còn ${cho.filter((k) => !nhap[k]).length} chỗ</span></h2><div class="pc-2-ds" data-ds="chon">${ca.length ? [...ca].sort((a, b) => !!nhap[a] - !!nhap[b]).map(dongCho).join('') : B.rong('Lớp nào cũng đủ GV')}</div>${chuyen.length || (o && !ca.includes(o)) ? `<h2 class="h3 pc-2-h">Đổi GV</h2><div class="pc-2-ds">${[...new Set([...chuyen, ...(o && !ca.includes(o) ? [o] : [])])].map(dongCho).join('')}</div>` : ''}</section>
      <section class="pc-2-phai"><div class="hang gian pc-2-dau"><h2 class="h3">${o ? e(tenCho(o)) : 'Sức dạy'}</h2><span class="phu so">trung bình ${tb.toFixed(1)} lớp</span></div>${gs.length ? o ? [[`Đang dạy ${DL.tenKy(ky[0], 'mb-be-91')}`, gs.filter((g) => g.day)], ['GV khác', gs.filter((g) => !g.day)]].map(([ten, xs]) => xs.length ? `<div class="phu pc-2-nhom">${e(ten)}</div>${xs.map(dongGv).join('')}` : '').join('') : gs.map(dongGv).join('') : B.rong('Không có GV nào khớp')}</section></div>${P.thanhLuu()}</div>`;
    const r = goc.firstElementChild; let kh = null;
    r.addEventListener('dragstart', (ev) => { kh = ev.target.closest?.('[data-keo]')?.dataset.keo; if (kh) { ev.dataTransfer.setData('text/plain', kh); ev.dataTransfer.effectAllowed = 'move'; } });
    r.addEventListener('dragover', (ev) => { const g = ev.target.closest('[data-tha]'); r.querySelectorAll('.tha').forEach((x) => x !== g && x.classList.remove('tha')); if (g && kh) { ev.preventDefault(); g.classList.add('tha'); } });
    r.addEventListener('dragend', () => { kh = null; r.querySelectorAll('.tha').forEach((x) => x.classList.remove('tha')); });
    r.addEventListener('drop', (ev) => { const g = ev.target.closest('[data-tha]'); if (g && kh) { ev.preventDefault(); giao(kh, g.dataset.tha); } });
  }
  function giao(kh, g) { nhap[kh] = g; P.sach(); KHUNG.di({ p2_o: null }, { thay: true }); }
  PA.them({ ma: 'pc-2', trang: 'pc', ten: 'Phân công ② Theo GV', loi: 'Thấy ai còn sức dạy, thả lớp vào.', troGiup: Object.fromEntries(['leader', 'cx'].map((v) => [v, [['Thiếu GV', 'Chọn chỗ bên trái, giao GV bên phải, hoặc kéo thả'], ['Cùng ca', 'GV đã có lớp khác cùng thứ, cùng giờ'], ['Thanh vàng', 'Dạy nhiều hơn hẳn mức chung']]])), ve, lam: {
    o: (kh) => KHUNG.di({ p2_o: KHUNG.tt.p2_o === kh ? null : kh, loc: null }, { thay: true }), mo: (g) => KHUNG.di({ p2_gv: KHUNG.tt.p2_gv === g ? null : g }, { thay: true }),
    giao: (g) => giao(KHUNG.tt.p2_o || thieu().find((k) => !nhap[k]), g), thoi: (kh) => { delete nhap[kh]; KHUNG.di({ p2_o: null }, { thay: true }); }, bo: () => { P.xoa(); P.veLai(); }, luu: P.luu, tu: P.doiTu, tuDoi: P.doiTuDoi,
  } });
})();
