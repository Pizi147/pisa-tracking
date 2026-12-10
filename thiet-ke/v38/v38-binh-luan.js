/* v38 · KHỐI BÌNH LUẬN TRONG VIỆC (N194 — chủ SP 10/12: "phần bình luận trong task, cho tất cả mọi người, có cả reply").
   Một khối cho MỌI panel việc: chèn ngay TRÊN Nhật ký (khung chung); panel lô không có Nhật ký → cuối thân, dưới danh sách HV.
   Ai mở được việc thì đọc + viết (quyền = quyền đọc việc). Trả lời MỘT tầng: trả lời một trả lời vẫn vào cùng luồng.
   Sửa / xoá chỉ của mình (QT / Admin xoá được mọi bình luận) · sửa: rời ô là lưu + Hoàn tác (không nút Huỷ) · xoá mềm + Hoàn tác. */

const BL_MAC = { bl: null, blTra: null, blNhap: '', blNhapTra: '', blTt: null, blMenu: null, blSua: null, blXoa: [], blDaSua: [], blDich: [], blThem: [], blTo: null, blToast: null };
Object.assign(MAC_DINH, BL_MAC); Object.assign(S, BL_MAC);

Object.assign(VIEC.find((x) => x.id === 'gt1'), { _theo: ['ha', 'mai', 'hth'] });

/* ---------- dữ liệu (demo; hôm nay 30/11/2026) ---------- */
const BL = {
  co: [
    { id: 1, ai: 'vy', luc: '28/11/2026 16:40', nd: '<p>Trang xếp giúp chị buổi chiều nhé — PH chỉ rảnh sau 17:00 các ngày trong tuần.</p>', con: [
      { id: 2, ai: 'trang', luc: '29/11/2026 08:15', nd: '<p>Dạ em giữ phòng 204, <b>thứ Năm 03/12/2026 lúc 17:30</b>. Chờ GVCN xác nhận ạ.</p>' },
      { id: 3, ai: 'hth', luc: '29/11/2026 09:02', en: 1, nd: '<p>I can join for 10 minutes to walk the parent through her Speaking results, if that helps.</p>', dich: '<p>Tôi có thể tham gia 10 phút để giải thích kết quả Speaking của em cho PH, nếu cần.</p>' },
    ] },
    { id: 4, ai: 'mai', luc: 'Hôm nay 09:20', sua: 1, nd: '<p>PH (chị Thu Hà) đã xác nhận đi được thứ Năm. Em nhắn lại số phòng rồi ạ.</p>', con: [] },
    { id: 5, ai: 'ha', luc: 'Hôm nay 10:05', nd: '<p>Chị sẽ mang bảng điểm MT2 và lịch sử vi phạm của em.</p>', con: [] },
  ],
  case: [
    { id: 21, ai: 'vy', luc: 'Hôm nay 08:30', nd: '<p>Kết quả PA lần này ghi rõ buổi nào em vắng nhé, để chị đối chiếu điểm danh.</p>', con: [] },
  ],
  lo: [
    { id: 31, ai: 'mai', luc: 'Hôm nay 11:10', nd: '<p>PH em Tô Gia Hân chỉ nghe máy sau 20:00 — em gọi tối nay, mai cập nhật.</p>', con: [
      { id: 32, ai: 'ninh', luc: 'Hôm nay 11:42', nd: '<p>Ok em. Nhắc PH giúp chị em Hân cần đi học bù thứ Bảy.</p>' },
    ] },
  ],
  rong: [],
};
const chuDau = (k) => ten(k).split(' ').slice(-2).map((w) => w[0]).join('');
const laCua = (c) => c.ai === toi();
const xoaDuoc = (c) => laCua(c) || S.vai === 'admin';

function dsBl() { /* dữ liệu gốc + bình luận vừa gửi trong phiên */
  const ds = structuredClone(BL[S.bl] || []);
  S.blThem.forEach((c) => (c.cha ? ds.find((x) => x.id === c.cha).con.push(c) : ds.push({ ...c, con: [] })));
  return ds;
}
const demBl = (ds) => ds.reduce((n, c) => n + (S.blXoa.includes(c.id) ? 0 : 1) + c.con.filter((x) => !S.blXoa.includes(x.id)).length, 0);

/* ô soạn = OSoan (thanh B · I · U · • · 🔗) + Gửi ở cuối thanh; Ctrl + Enter gửi */
const CMD = [['bold', 'Đậm', '<b>B</b>'], ['italic', 'Nghiêng', '<i>I</i>'], ['underline', 'Gạch chân', '<u>U</u>'], ['insertUnorderedList', 'Danh sách', ic('list')], ['createLink', 'Liên kết', ic('link')]];
function oSoan({ k, nhap, nhan, loi, sua }) {
  const co = !!(nhap || '').trim();
  const gui = sua ? '' : `<span class="phai">${S.blTt === 'dang' && !sua ? '<button type="button" class="nut nut-chinh" disabled>Đang gửi…</button>' : `<button type="button" class="nut nut-chinh" data-bl="${loi ? 'gui-lai' : 'gui'}" data-k="${k}" ${co ? '' : 'disabled'}>${loi ? 'Gửi lại' : 'Gửi'}</button>`}</span>`;
  return `<div class="bl-o ${co || sua ? 'mo' : ''} ${loi ? 'loi' : ''}" data-bl-o="${k}">
    <div class="vb-nd bam bl-go" contenteditable="true" role="textbox" aria-multiline="true" aria-label="${nhan}" data-ph="${nhan}…" ${loi ? 'aria-invalid="true" aria-describedby="bl-loi"' : ''}>${nhap || ''}</div>
    <div class="vb-thanh" role="toolbar" aria-label="Định dạng">${CMD.map(([c, t, h]) => `<button type="button" data-cmd="${c}" aria-label="${t}" title="${t}">${h}</button>`).join('')}${gui}</div>
    ${loi ? '<p class="bl-loi" id="bl-loi" role="alert">Chưa gửi được — chữ còn nguyên.</p>' : ''}
  </div>`;
}

function dongBl(c, cha) {
  if (S.blXoa.includes(c.id)) {
    const conCon = !cha && c.con.some((x) => !S.blXoa.includes(x.id));
    return conCon || S.blToast === 'xoa' ? `<div class="bl-dong xoa" id="bl-${c.id}"><span class="bl-av rong" aria-hidden="true"></span><p class="bl-xoa">Bình luận đã xoá</p></div>` : '';
  }
  const ai = NG[c.ai] || { ten: ten(c.ai), vai: '' };
  const sua = S.blSua === c.id; const daSua = c.sua || S.blDaSua.includes(c.id);
  const dich = c.en && S.blDich.includes(c.id);
  const menu = S.blMenu === c.id ? `<div class="bl-menu" role="menu">${laCua(c) ? '<button type="button" role="menuitem" data-bl="sua" data-k="' + c.id + '">Sửa</button>' : ''}<button type="button" role="menuitem" class="xau" data-bl="xoa" data-k="${c.id}">Xoá</button></div>` : '';
  const nd = sua ? oSoan({ k: 'sua-' + c.id, nhap: c.nd, nhan: 'Sửa bình luận', sua: 1 }) : `<div class="bl-nd">${dich ? c.dich : c.nd}</div>`;
  const nutDich = c.en ? `<button type="button" class="link" data-bl="dich" data-k="${c.id}">${dich ? 'Xem bản gốc' : 'Dịch'}</button>` : '';
  const nhapTra = S.blTra !== (cha || c.id) && S.blNhapTra && (cha || c.id) === 1 ? '<i class="dau-nhap" role="img" aria-label="Có nháp trả lời"></i>' : '';
  return `<div class="bl-dong ${S.blTo === c.id ? 'to' : ''} ${sua ? 'dang-sua' : ''}" id="bl-${c.id}">
    <span class="bl-av" aria-hidden="true">${chuDau(c.ai)}</span>
    <div class="bl-than">
      <div class="bl-tren"><b class="bl-ten">${ai.ten}</b><span class="bl-vai">${ai.vai}</span>${cha ? `<span class="bl-tra-ai"><span class="bl-mui" aria-hidden="true">↳</span> trả lời <b>${ten(c.traAi || c.chaAi)}</b></span>` : ''}<span class="bl-luc"><time>${c.luc}</time>${daSua ? ' · đã sửa' : ''}</span>${xoaDuoc(c) && !sua ? `<button type="button" class="vuong bl-them" data-bl="menu" data-k="${c.id}" aria-haspopup="menu" aria-expanded="${S.blMenu === c.id}" aria-label="Thao tác với bình luận">${ic('them')}</button>` : ''}${menu}</div>
      ${nd}
      ${sua ? '' : `<div class="bl-duoi"><button type="button" class="link" data-bl="tra" data-k="${cha || c.id}" data-ai="${c.ai}">Trả lời${nhapTra}</button>${nutDich}${dich ? '<span class="bl-da-dich">Đã dịch</span>' : ''}${!cha && c.nCon ? `<span class="bl-dem">${c.nCon} trả lời</span>` : ''}</div>`}
    </div>
  </div>`;
}

function khoiBl() {
  const ds = dsBl(); const n = demBl(ds);
  const luong = ds.map((c) => {
    const con = c.con.map((x) => dongBl({ chaAi: c.ai, ...x }, c.id)).filter(Boolean);
    c.nCon = con.length;
    const tra = S.blTra === c.id ? `<div class="bl-tra"><div class="bl-tra-dau"><span>Trả lời <b>${ten(S.blTraAi || c.ai)}</b></span><button type="button" class="vuong" data-bl="dong-tra" aria-label="Đóng ô trả lời (giữ nháp)">${ic('x')}</button></div>${oSoan({ k: 'tra', nhap: S.blNhapTra, nhan: `Trả lời ${ten(S.blTraAi || c.ai)}` })}</div>` : '';
    const goc = dongBl(c);
    if (!goc && !con.length) return '';
    return `<li class="bl-luong">${goc}${con.length || tra ? `<div class="bl-con">${con.join('')}${tra}</div>` : ''}</li>`;
  }).join('');
  return `<section class="bl" aria-labelledby="bl-dau" data-bl-khoi>
    <div class="muc-dau"><h4 class="muc-h" id="bl-dau">Bình luận</h4>${n ? `<span class="muc-so">${n}</span>` : ''}</div>
    ${luong ? `<ol class="bl-ds">${luong}</ol>` : ''}
    ${oSoan({ k: 'moi', nhap: S.blNhap, nhan: 'Viết bình luận', loi: S.blTt === 'loi' })}
  </section>`;
}

/* ---------- chèn vào panel: trên Nhật ký; không có Nhật ký → cuối thân ---------- */
const khungPanelBl = khungPanel;
khungPanel = function () {
  let h = khungPanelBl();
  if (!S.bl || S.tao || S.td || !S.viec) return h;
  const t = document.createElement('template'); t.innerHTML = h;
  const than = t.content.querySelector('.pn-than'); if (!than) return h;
  const nk = than.querySelector('details.gap[data-nho^="ct"]');
  if (nk) nk.insertAdjacentHTML('beforebegin', khoiBl()); else than.insertAdjacentHTML('beforeend', khoiBl());
  /* N196: mọi mục dùng chung tiêu đề `.muc-h` */
  than.querySelectorAll(':scope > .vb > .vb-dau > h4, :scope > .tn > .tn-dau > h3, :scope > details.gap > summary > .ten-gap').forEach((h) => h.classList.add('muc-h'));
  const lo = than.querySelector(':scope > .lo-ds');
  if (lo) lo.insertAdjacentHTML('beforebegin', `<div class="muc-dau"><h4 class="muc-h">Học viên</h4><span class="muc-so">${lo.children.length}</span></div>`);
  return t.innerHTML;
};

const veBlGoc = ve;
ve = function () {
  if (S.blToast === 'xoa' && !HT) baoToast('Đã xoá bình luận', 'Hoàn tác', () => day({ blXoa: [], blToast: null }, true));
  veBlGoc();
  if (S.bl && ve.blMk !== S.mk) { /* mockup: cuộn sẵn tới khối (như người dùng cuộn xuống) */
    ve.blMk = S.mk;
    requestAnimationFrame(() => {
      const p = document.querySelector('.pn-than'); if (!p) return;
      const dich = document.querySelector('.bl-tra, .bl-o.mo, .bl-o.loi, .dang-sua, .bl-menu') || document.querySelector(S.blTo ? `#bl-${S.blTo}` : '[data-bl-khoi]');
      if (!dich) return;
      const r = dich.getBoundingClientRect(); const rp = p.getBoundingClientRect();
      p.scrollTop += dich.matches('[data-bl-khoi]') || S.blTo ? r.top - rp.top - (S.blTo ? 160 : 260) : r.bottom - rp.bottom + 96;
    });
  }
};

/* ---------- bấm / gõ ---------- */
const chuO = (k) => { const o = document.querySelector(`[data-bl-o="${k}"] .bl-go`); return o ? o.innerHTML.trim() : ''; };
let blId = 100;
function guiBl(k) {
  const nd = chuO(k); if (!nd.replace(/<[^>]+>|&nbsp;/g, '').trim()) return;
  const cha = k === 'tra' ? S.blTra : null;
  const moi = { id: ++blId, ai: toi(), luc: 'Hôm nay 15:40', nd: /^<(p|ul|ol)/.test(nd) ? nd : `<p>${nd}</p>`, cha, traAi: cha && S.blTraAi && S.blTraAi !== dsBl().find((x) => x.id === cha).ai ? S.blTraAi : null };
  day(cha ? { blThem: [...S.blThem, moi], blTra: null, blNhapTra: '', blTt: null, blTo: moi.id } : { blThem: [...S.blThem, moi], blNhap: '', blTt: null, blTo: moi.id }, true);
  setTimeout(() => { if (S.blTo === moi.id) day({ blTo: null }, true); }, 2500);
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-bl]');
  if (!b) { if (S.blMenu && !e.target.closest('.bl-menu')) day({ blMenu: null }, true); return; }
  e.stopPropagation(); e.preventDefault();
  const k = +b.dataset.k || b.dataset.k;
  ({
    tra: () => day({ blTra: k, blTraAi: b.dataset.ai, blMenu: null }, true),
    'dong-tra': () => day({ blTra: null }, true),
    gui: () => guiBl(k),
    'gui-lai': () => { day({ blTt: 'dang' }, true); setTimeout(() => guiBl('moi'), 700); },
    menu: () => day({ blMenu: S.blMenu === k ? null : k }, true),
    sua: () => { day({ blSua: k, blMenu: null }, true); const o = document.querySelector(`[data-bl-o="sua-${k}"] .bl-go`); if (o) o.focus(); },
    xoa: () => { const truoc = S.blXoa; day({ blXoa: [...S.blXoa, k], blMenu: null }, true); baoToast('Đã xoá bình luận', 'Hoàn tác', () => day({ blXoa: truoc }, true)); },
    dich: () => day({ blDich: S.blDich.includes(k) ? S.blDich.filter((x) => x !== k) : [...S.blDich, k] }, true),
  })[b.dataset.bl]();
}, true);
document.addEventListener('input', (e) => {
  const o = e.target.closest && e.target.closest('[data-bl-o]'); if (!o) return;
  const k = o.dataset.blO; const chu = e.target.innerHTML;
  if (k === 'moi') S.blNhap = chu; else if (k === 'tra') S.blNhapTra = chu;
  o.classList.toggle('mo', !!e.target.textContent.trim());
  const g = o.querySelector('[data-bl="gui"], [data-bl="gui-lai"]'); if (g) g.disabled = !e.target.textContent.trim();
}, true);
document.addEventListener('keydown', (e) => {
  const o = e.target.closest && e.target.closest('[data-bl-o]'); if (!o) return;
  const k = o.dataset.blO;
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !e.isComposing) { e.preventDefault(); if (!k.startsWith('sua-')) guiBl(k); else e.target.blur(); }
  if (e.key === 'Escape' && k.startsWith('sua-')) { e.preventDefault(); e.stopPropagation(); S.blBo = true; day({ blSua: null }, true); }
}, true);
document.addEventListener('focusout', (e) => {
  const o = e.target.closest && e.target.closest('[data-bl-o^="sua-"]'); if (!o) return;
  if (S.blBo) { S.blBo = false; return; }
  const id = +o.dataset.blO.slice(4);
  setTimeout(() => { day({ blSua: null, blDaSua: [...new Set([...S.blDaSua, id])] }, true); baoToast('Đã lưu sửa bình luận', 'Hoàn tác', () => day({ blDaSua: S.blDaSua.filter((x) => x !== id) }, true)); }, 0);
}, true);
