/* window.BP: hàm trả chuỗi HTML. Mọi chữ người dùng gõ phải đi qua BP.esc. */
(function () {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ICON = {
    tim: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>', chuong: '<path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7"/><path d="M10 20h4"/>',
    trai: '<path d="m15 5-7 7 7 7"/>', phai: '<path d="m9 5 7 7-7 7"/>', xuong: '<path d="m5 9 7 7 7-7"/>', len: '<path d="m5 15 7-7 7 7"/>',
    tich: '<path d="m4 12.5 5.5 5.5L20 6.5"/>', sai: '<path d="m6 6 12 12M18 6 6 18"/>', them: '<path d="M12 5v14M5 12h14"/>', ba: '<g fill="currentColor" stroke="none"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></g>',
    goi: '<path d="M5 4h4l1.5 5-2.3 1.6a12 12 0 0 0 5.2 5.2L15 13.5l5 1.5v4a1.5 1.5 0 0 1-1.7 1.5C10.5 19.7 4.3 13.5 3.5 5.7A1.5 1.5 0 0 1 5 4Z"/>',
    lich: '<rect x="4" y="5.5" width="16" height="15" rx="2"/><path d="M4 10h16M8.5 3v4M15.5 3v4"/>', nguoi: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.8-4 3.7-6 7.5-6s6.7 2 7.5 6"/>',
    sua: '<path d="m4 20 1-4L16.5 4.5a2 2 0 0 1 3 3L8 19l-4 1Z"/>', chu_y: '<path d="M12 3.5 2.5 20h19L12 3.5Z"/><path d="M12 10v4.5M12 17v.5"/>', dong_ho: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
    tai: '<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>', chuyen: '<path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4"/>', chat: '<path d="M4 5h16v11H10l-4.5 4V16H4Z"/>', loc: '<path d="M4 6h16M7 12h10M10 18h4"/>', hoan: '<path d="M8 5 4 9l4 4"/><path d="M4 9h10a5.5 5.5 0 0 1 0 11h-4"/>',
  };
  const icon = (t, co = 18) => `<svg width="${co}" height="${co}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[t] || ''}</svg>`;
  /* Thuộc tính chung: lam/arg (gọi pa.lam[ten]), di (hash), khu, muc, luat, id, title. */
  const tt = (o = {}) => [['lam', 'data-lam'], ['arg', 'data-arg'], ['di', 'data-di'], ['khu', 'data-khu'], ['muc', 'data-muc'], ['luat', 'data-doi-luat'], ['id', 'id'], ['mo', 'title'], ['ten', 'aria-label']]
    .filter(([k]) => o[k] !== undefined && o[k] !== null && o[k] !== false).map(([k, a]) => ` ${a}="${esc(o[k])}"`).join('');
  const nut = (chu, o = {}) => `<button type="button" class="nut ${o.loai || ''} ${o.co || ''}${o.icon && !chu ? ' vuong' : ''}"${tt(o)}${o.bat === undefined ? '' : ` aria-pressed="${!!o.bat}"`}${o.tat ? ' disabled' : ''}>${o.icon ? icon(o.icon, o.co === 'nho' ? 15 : 17) : ''}${chu ? esc(chu) : ''}</button>`;
  const link = (chu, o = {}) => `<button type="button" class="link"${tt(o)}>${esc(chu)}</button>`;
  const chip = (chu, loai = '', o = {}) => (o.lam || o.di) ? `<button type="button" class="chip ${loai}"${tt(o)}>${esc(chu)}</button>` : `<span class="chip ${loai}"${tt(o)}>${esc(chu)}</span>`;
  /* s = {muc, tam, ky}. bấm = mở "Vì sao" do khung lo sẵn, truyền hv. */
  const sos = (s, hv) => !s || !s.muc ? '' : hv
    ? `<button type="button" class="sos m${s.muc}${s.tam ? ' tam' : ''}" data-k="sos" data-arg="${esc(hv)}" aria-label="Vì sao SOS ${s.muc}">SOS ${s.muc}${s.tam ? ' tạm' : ''}</button>`
    : `<span class="sos m${s.muc}${s.tam ? ' tam' : ''}">SOS ${s.muc}${s.tam ? ' tạm' : ''}</span>`;
  const so = (v) => typeof v === 'number' ? v.toFixed(1) : v;
  /* v: số band | [đúng, tổng] | null | 'huy'. o.dat true/false = có dấu ✓ / ✗ + màu; bỏ trống = không tô. */
  const diem = (v, o = {}) => {
    if (v === 'huy') return chip('Đã huỷ');
    if (v === null || v === undefined || v === '') return '<span class="diem trong" aria-label="Chưa có điểm">–</span>';
    const chu = Array.isArray(v) ? `${v[0]}/${v[1]}` : o.pt ? `${v}%` : so(v);
    return `<span class="diem${o.dat === true ? ' dat' : o.dat === false ? ' duoi' : ''}">${o.dat === true && !o.khongDau ? icon('tich') : o.dat === false && !o.khongDau ? icon('sai') : ''}${chu}</span>`;
  };
  const tat = (ten) => { const x = String(ten).trim().split(/\s+/); return ((x[x.length - 2] || '')[0] || '') + (x[x.length - 1][0] || ''); };
  const avatar = (ten, co = '') => `<span class="anh ${co}" aria-hidden="true">${esc(tat(ten).toUpperCase())}</span>`;
  const p2 = (n) => String(n).padStart(2, '0');
  const ngay = (d) => d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(2, 4)}` : '–';
  const doan = (ds, chon, o = {}) => `<div class="doan-chon" role="group"${tt(o)}>${ds.map((x) => `<button type="button" aria-pressed="${x.ma === chon}"${tt({ lam: x.lam, arg: x.lam ? x.ma : undefined, di: x.di })}>${esc(x.ten)}</button>`).join('')}</div>`;
  const tabs = (ds, chon, o = {}) => `<div class="tabs" role="tablist"${tt(o)}>${ds.map((x) => `<button type="button" role="tab" aria-selected="${x.ma === chon}"${tt({ di: x.di ?? `tab=${x.ma}` })}>${esc(x.ten)}${x.so ? `<span class="chip ${x.loai || ''}">${x.so}</span>` : ''}</button>`).join('')}</div>`;
  const loc = (chu, bat, o = {}) => `<button type="button" class="loc" aria-pressed="${!!bat}"${tt(o)}>${esc(chu)}${o.so === undefined ? '' : ` <span class="so">${o.so}</span>`}</button>`;
  /* cot: [{ten, rong:'120px'|'auto', kieu:'giua'|'phai'}]; hang: [{o:[html…], muc, di, lam, arg, chon, luat, duoi:html}] */
  const bang = (cot, hang, o = {}) => `<div class="bang-cuon"><table class="bang ${o.lop || ''}"${tt(o)}><colgroup>${cot.map((c) => `<col${c.rong && c.rong !== 'auto' ? ` style="width:${c.rong}"` : ''}>`).join('')}</colgroup><thead><tr>${cot.map((c) => `<th scope="col" class="${c.kieu || ''}">${c.ten ? esc(c.ten) : `<span class="an">${esc(c.an || 'Thao tác')}</span>`}</th>`).join('')}</tr></thead><tbody${o.ds ? ` data-ds="${o.ds}"` : ''}>${hang.map((h) =>
    `<tr${tt(h)}${h.muc !== undefined || h.di || h.lam ? ' tabindex="0"' : ''}${h.chon === undefined ? '' : ` aria-selected="${!!h.chon}"`}>${h.o.map((x, i) => `<td class="${cot[i].kieu || ''}">${x ?? ''}</td>`).join('')}</tr>${h.duoi ? `<tr class="duoi"><td colspan="${cot.length}">${h.duoi}</td></tr>` : ''}`).join('')}</tbody></table></div>`;
  const oTim = (gt, o = {}) => `<label class="o-tim">${icon('tim', 16)}<input class="o vua" type="search" value="${esc(gt)}" placeholder="${esc(o.goiY || 'Tìm HV')}" aria-label="${esc(o.goiY || 'Tìm HV')}" data-go="${esc(o.go || 'loc')}"${o.id ? ` id="${o.id}"` : ''}></label>`;
  const chon = (ds, gt, o = {}) => `<select class="o ${o.co || 'vua'}" data-doi="${esc(o.doi || '')}"${tt(o)}>${ds.map((x) => { const m = x.ma ?? x, t = x.ten ?? x; return `<option value="${esc(m)}"${String(m) === String(gt ?? '') ? ' selected' : ''}>${esc(t)}</option>`; }).join('')}</select>`;
  const nhan = (ten, o) => `<label class="nhan"><span>${esc(ten)}</span>${o}</label>`;
  const tich = (chu, bat, o = {}) => `<label class="tich"><input type="checkbox"${bat ? ' checked' : ''}${tt(o)}${o.tat ? ' disabled' : ''}><span>${esc(chu)}${o.phu ? `<br><span class="phu">${esc(o.phu)}</span>` : ''}</span></label>`;
  const tien = (n, tong) => `<span class="tien" role="img" aria-label="${n} trên ${tong}"><i style="width:${tong ? Math.round(n / tong * 100) : 0}%"></i></span>`;
  const rong = (chu, them = '') => `<div class="rong"><p>${esc(chu)}</p>${them}</div>`;
  const veLai = (chu) => `<button type="button" class="ve-lai" data-k="ve">${icon('trai', 16)}${esc(chu)}</button>`;
  window.BP = { esc, icon, tt, nut, link, chip, sos, so, diem, avatar, tat, ngay, p2, doan, tabs, loc, bang, oTim, chon, nhan, tich, tien, rong, veLai };
})();
