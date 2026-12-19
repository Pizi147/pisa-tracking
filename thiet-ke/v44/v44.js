/* v44 · Tuyến gọn + Vi phạm — dựng từng khung trên KHUÔN web thật (khuon.js), chỉ thay phần đổi.
   khung.html?k=<mã> vẽ một khung 1440. Tên trong khuôn đã giả hoá. Hôm nay: thứ Bảy 19/12/26 · W3 DEC. */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const nen = (k) => new DOMParser().parseFromString(KHUON[k], 'text/html').body;
const nut = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

/* ---------- biểu tượng (đúng nét web) ---------- */
const V = '<svg viewBox="0 0 16 16"><path d="M3.5 8.5 6.5 11.5 12.5 4.5"/></svg>';
const XUONG = '<svg aria-hidden="true" viewBox="0 0 12 12" class="h-3.5 w-3.5 fill-none stroke-current text-faint" stroke-width="1.6"><path d="M3 4.5L6 7.5 9 4.5"/></svg>';
const MUI_NHO = '<svg aria-hidden="true" width="8" height="5" viewBox="0 0 8 5" fill="none" stroke="currentColor" stroke-width="1.5" class="ml-1.5 inline-block align-middle text-slate-500"><path d="M1 1l3 3 3-3"/></svg>';
const LICH = '<svg aria-hidden="true" viewBox="0 0 16 16" class="h-4 w-4 fill-none stroke-current" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h10v9H3zM3 7h10M5.5 2.5V5M10.5 2.5V5"/></svg>';

/* ---------- mảnh chung ---------- */
const goc = nen('cv-meeting');
const manhSoan = $('.vb-soan', goc), manhBl = $('section.bl', goc), manhLs = $('details.ls', goc), khanSvg = $('.nut-khan svg', goc).outerHTML;

function soan(ten, { goiY = '', nd = '', thap = false } = {}) {
  const e = manhSoan.cloneNode(true), o = $('.vb-soan-o', e);
  e.classList.toggle('thap', thap);
  o.removeAttribute('id'); o.setAttribute('aria-label', ten); o.setAttribute('data-goi-y', goiY);
  o.classList.toggle('trong', !nd); o.innerHTML = nd;
  return e.outerHTML;
}
const sao = '<span aria-hidden="true" class="text-bad"> *</span><span class="sr-only"> (bắt buộc)</span>';
const truong = (nhan, o, { bb = false, lop = '' } = {}) => `<div class="block min-w-0 ${lop}" role="group" aria-label="${nhan}"><span class="mb-2 flex items-baseline gap-2 text-[14px] font-bold leading-snug text-[color:var(--text)]"><span class="min-w-0 flex-1">${nhan}${bb ? sao : ''}</span></span>${o}</div>`;
const oNgay = (nhan, v) => `<div class="w-[220px]"><span class="flex min-w-0 items-stretch gap-1.5"><input class="field min-w-0 flex-1 tabular-nums" inputmode="numeric" aria-label="${nhan}" placeholder="dd/mm/yy" value="${v}"><button type="button" class="btn flex-none justify-center px-0 sm:min-w-[36px]" aria-label="Mở lịch" aria-haspopup="dialog">${LICH}</button></span></div>`;

/* Khối việc: ht = 'mo' | 'xong' | 'xem' (chữ, chưa xong) | 'xem-xong' (chữ, đã xong) | null (không có ô). Xử lý vi phạm có luồng riêng (N105): chỉ 'xem-xong' hoặc null. */
function kgv({ ht = null, pt, theo, han, gan = false, sua = true, khan = true, con = '', chan: loi = '' }) {
  const vong = '<svg class="vong vong-xong" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 4.5"/></svg>', rong = '<i aria-hidden="true" class="vong"></i>';
  const o = { mo: `<button type="button" class="nut-ht" aria-pressed="false" title="Bấm khi xong việc">${rong}Hoàn thành</button>`,
    xong: `<button type="button" class="nut-ht" aria-pressed="true" title="Bấm để mở lại">${vong}Hoàn thành</button>`,
    xem: `<span class="nut-ht tinh">${rong}Chưa hoàn thành</span>`, 'xem-xong': `<span class="nut-ht tinh">${vong}Hoàn thành</span>` }[ht];
  const nguoi = (nhan, ten) => sua ? `<button type="button" class="o-bam" aria-haspopup="dialog" aria-label="${nhan}: ${ten}"><b>${ten}</b><span aria-hidden="true" class="mui">▾</span></button>` : `<span class="o-bam khoa"><b>${ten}</b></span>`;
  const mau = gan ? 'font-semibold text-soon' : 'font-medium text-dim';
  return `<div role="group" aria-label="Trạng thái, phụ trách, hạn, theo dõi" class="kgv ${ht ? 'co-ht' : ''}">${ht ? `<span class="kgv-ht">${o}${con ? `<span class="kgv-con tabular-nums">${con}</span>` : ''}${loi ? `<span class="kgv-con chan" role="alert">${loi}</span>` : ''}</span>` : ''}
    <span class="kgv-o kgv-pt"><span class="kgv-nhan">Phụ trách</span><span class="kgv-gt">${nguoi('Đổi người phụ trách', pt)}</span></span>
    ${theo ? `<span class="kgv-o kgv-theo"><span class="kgv-nhan">Theo dõi</span><span class="kgv-gt">${nguoi('Người theo dõi', theo)}</span></span>` : ''}
    ${han ? `<span class="kgv-o kgv-han"><span class="kgv-nhan">Hạn</span><span class="kgv-gt">${sua ? `<button type="button" aria-label="Sửa hạn ${han}" class="o-bam han"><span class="whitespace-nowrap tabular-nums text-sm ${mau}">${han}</span></button>` : `<span class="whitespace-nowrap tabular-nums text-sm ${mau}">${han}</span>`}${sua && khan ? `<button type="button" class="nut-khan" aria-pressed="false"><span class="text-faint">${khanSvg}</span>Khẩn cấp</button>` : ''}</span></span>` : ''}</div>`;
}
const moTa = (html, { nhan = 'Mô tả', sua = true, vuaLuu = false } = {}) => `<div class="vb muc-pn"><div class="vb-dau"><h3 class="muc-h">${nhan}</h3>${vuaLuu ? '<span class="ml-auto flex items-center gap-2 text-[13px] text-ok" role="status">✓ Đã lưu<button type="button" class="link-nho">Hoàn tác</button></span>' : ''}</div><div ${sua ? `role="group" tabindex="0" aria-label="Sửa ${nhan}"` : ''} class="vb-nd ${sua ? 'bam' : ''}">${html}</div></div>`;
const dongDoc = (k, v, ng, chua = false) => `<div class="dong-doc ${chua ? 'chua' : ''}"><span class="k">${k}</span><span class="v tabular-nums">${v}</span><span class="ng">${ng}</span></div>`;

/* Tuyến. Bước: { tt, ten, ng, ct, ngay, gan, nay, con, mo:'viec'|'nd'|null } · { nhom:'Cùng lúc · n bước' }. */
function tuyen(xong, buoc) {
  const li = (b) => {
    if (b.nhom) return `<li class="nhom"><span>${b.nhom}</span></li>`;
    const doc = { xong: 'Xong: ', dang: 'Đang làm: ', cho: 'Chưa tới lượt: ' }[b.tt];
    const ten = b.nay ? `${b.ten}<span class="chip-nay">Việc này</span>` : b.mo?.startsWith('viec') ? `<button type="button" class="tb-lk" aria-label="Mở việc ${b.ten}">${b.ten}</button>` : b.ten;
    return `<li class="tb ${b.tt} ${b.con ? 'con' : ''} ${b.nay ? 'nay' : ''}" ${b.nay ? 'aria-current="step"' : ''}><span class="tb-dau" aria-hidden="true">${b.tt === 'xong' ? V : ''}</span><span class="tb-ten"><span class="sr-only">${doc}</span>${ten}</span><span class="tb-ng">${b.ng === 'Bạn' ? '<span class="ban">Bạn</span>' : b.ng}</span><span class="tb-ct">${b.ct || ''}</span><span class="tb-ngay ${b.gan ? 'gan' : ''}">${b.ngay || ''}</span>${b.mo?.endsWith('nd') ? `<button type="button" class="tb-mo" aria-expanded="${!!b.nd}" aria-label="${b.nd ? 'Thu gọn' : 'Xem nội dung'} ${b.ten}">${b.nd ? XUONG.replace('M3 4.5L6 7.5 9 4.5', 'M3 7.5L6 4.5 9 7.5') : XUONG}</button>` : '<span></span>'}</li>${b.nd ? `<li class="nd"><div class="nd-than"><span class="k">Kết quả</span><div>${b.nd}</div></div></li>` : ''}`;
  };
  return `<section class="tn muc-pn" aria-label="Tuyến"><div class="tn-dau"><h3 class="muc-h">Tuyến</h3><span class="phai"><span class="tien">Xong <b>${xong}</b></span></span></div><ul class="tn-ds">${buoc.map(li).join('')}</ul></section>`;
}
const VIEC_CON = '<button type="button" class="btn btn-sm min-h-[44px] w-fit sm:min-h-[32px]">+ Việc con</button>';
const binhLuan = () => { const e = manhBl.cloneNode(true); return e.outerHTML; };
function nhatKy(dong = [], mo = false) {
  const e = manhLs.cloneNode(true);
  $('.dem', e)?.remove();
  if (dong.length) $('.muc-h', e).insertAdjacentHTML('beforeend', ` <span class="dem">${dong.length}</span>`);
  $('ul.ls-ds, p.ls-rong', e).outerHTML = dong.length ? `<ul class="ls-ds">${dong.map(([g, ai, v]) => `<li><time>${g}</time><span class="min-w-0 break-words"><span class="ai">${ai}</span> ${v}</span><span></span></li>`).join('')}</ul>` : '<p class="ls-rong">Chưa có thay đổi nào.</p>';
  e.toggleAttribute('open', mo);
  return e.outerHTML;
}
const N = { dong: '<button type="button" class="btn min-h-[40px] px-4">Đóng</button>', luu: '<button type="button" class="btn">Lưu</button>', tiep: '<button type="button" class="btn btn-primary">Lưu · việc tiếp ›</button>', dan: '<span class="flex-1"></span>' };
const chiXem = (ai) => `${N.dong}<span class="flex min-w-0 flex-1 items-center text-[13px] text-dim">Chỉ xem · ${ai} làm</span>`;

/* ---------- chip, vi phạm ---------- */
const BAC = (b) => `<span class="inline-flex h-5 shrink-0 items-center whitespace-nowrap rounded border px-1.5 text-xs font-bold ${b.startsWith('WL') || b === 'Đình chỉ' ? 'text-late" style="border-color: rgb(var(--bad-line-rgb)); background: rgb(var(--bad-bg-rgb));' : 'text-[color:var(--text)]" style="border-color: var(--line-strong); background: var(--surface-2);'}">${b}</span>`;
const chipMon = (m) => `<span class="chip-mon mr-2 inline-flex h-5 shrink-0 items-center justify-center whitespace-nowrap rounded border px-1 text-xs font-bold tabular-nums text-slate-300 surface-2" style="border-color: var(--line-strong);${m ? '' : ' visibility: hidden;'}">${m ? `<span class="sr-only">Môn </span>${m}` : '–'}</span>`;
const so = (n) => `<span class="inline-grid h-5 min-w-[22px] place-items-center rounded-[10px] border px-1.5 text-xs font-semibold tabular-nums" style="background: var(--surface); border-color: var(--line-strong);">${n}</span>`;
/* Một vi phạm trong panel. tich: true / false / undefined (không ô tích). */
const dongVp = (coMon) => ({ ngay, mon = '', ten, gv, tich, moi, sua, nd, tra, duoi = '' }) => `<li class="min-h-[48px] px-3 py-2 text-sm text-slate-200"><div class="flex min-w-0 items-start gap-2">${tich === undefined ? '' : `<label class="-m-3 shrink-0 cursor-pointer p-3"><input type="checkbox" class="mt-0.5 block h-[18px] w-[18px] accent-[color:var(--accent)]" aria-label="Đưa vào xử lý: ${ten} ${ngay}" ${tich ? 'checked' : ''}></label>`}<div class="min-w-0 flex-1"><div class="grid grid-cols-[6rem_minmax(0,1fr)] gap-2"><span class="whitespace-nowrap pt-px tabular-nums text-slate-400">${ngay}</span><button type="button" aria-expanded="${!!nd}" class="flex min-w-0 appearance-none items-start border-0 bg-transparent p-0 text-left font-[inherit] text-inherit hover:text-[color:var(--accent)] hover:underline">${coMon ? chipMon(mon) : ''}<span class="min-w-0 break-words">${ten}${MUI_NHO}</span></button></div><div class="grid grid-cols-[6rem_minmax(0,1fr)] gap-2"><span></span><div class="min-w-0 text-xs text-dim">${gv}</div></div>${nd ? `<div class="grid grid-cols-[6rem_minmax(0,1fr)] gap-2 pt-1"><span></span><div class="min-w-0 break-words text-sm text-slate-200">${nd}</div></div>` : ''}</div>${moi ? `<span class="inline-flex h-[22px] shrink-0 items-center whitespace-nowrap rounded border px-[7px] text-xs font-semibold" style="border-color: var(--accent-line); background: var(--accent-soft); color: var(--text);">Vừa ghi</span>` : ''}${sua ? '<button type="button" class="vp-sua btn btn-sm">Sửa</button>' : ''}${tra ? `<button type="button" class="vp-tra btn btn-sm" aria-label="Trả lại: ${ten} ${ngay}">Trả lại</button>` : ''}</div>${duoi}</li>`;
const dsVp = (vp) => `<ul class="m-0 list-none divide-y divide-[color:var(--line)] rounded-lg border p-0" style="background: var(--surface); border-color: var(--line);">${vp.map(dongVp(vp.some((v) => v.mon))).join('')}</ul>`;
const khoiVp = (dau, vp, duoi = '') => `<section aria-label="Vi phạm" class="grid grid-cols-[minmax(0,1fr)] gap-2.5 rounded-[10px] border px-3.5 pb-2.5 pt-3" style="background: var(--surface-2); border-color: var(--line);"><div class="flex min-h-[30px] flex-wrap items-center gap-x-2.5 gap-y-1">${dau}</div>${dsVp(vp)}${duoi}</section>`;
const tep = (ds = []) => `<div class="grid gap-1.5 border-t pt-2.5" style="border-color: var(--line);"><span class="text-[13px] font-semibold text-slate-300">Tệp hoặc liên kết</span><div class="flex flex-wrap items-center gap-x-3 gap-y-1">${ds.map((x) => `<a class="link-nho" href="#">${x}</a>`).join('')}<button type="button" class="link-nho">+ Tệp</button><button type="button" class="link-nho">+ Liên kết</button></div></div>`;

/* ---------- chỉnh khuôn trang ---------- */
function boDemo(b) {
  const d = $$('[class~="contents"]', b).find((x) => x.className.includes('print:hidden'));
  d?.remove();
  $$('[role="dialog"]', b).forEach((x) => { if (x.style.top) x.style.top = '56px'; });
  $$('[style*="--pn-top"]', b).forEach((x) => x.style.setProperty('--pn-top', '56px'));
  return b;
}
function taiKhoan(b, ten) {
  const n = $('[data-hd="tai-khoan"]', b);
  n.setAttribute('aria-label', `Tài khoản ${ten}`); n.lastElementChild.textContent = ten;
}
/* Số cạnh "Công việc" trên thanh điều hướng. */
function huyHieu(b, n) {
  const s = $('[data-hd="nav-cong-viec"] span', b);
  s.textContent = n; s.title = `${n} việc cần làm ngay`; s.className = s.className.replaceAll('late', 'soon');
  s.nextElementSibling.textContent = `, ${n} việc cần làm ngay`;
}
function dauPanel(p, { lui, h2, dong2 }) {
  const khoi = $('header > div', p);
  const cu = $('button[aria-label^="Quay lại"]', khoi)?.parentElement;
  if (lui) { if (cu) $('button', cu).setAttribute('aria-label', `Quay lại việc chính: ${lui}`), $('button', cu).setAttribute('title', `Quay lại việc chính: ${lui}`); } else cu?.remove();
  $('h2', khoi).innerHTML = h2;
  $('p', khoi).innerHTML = dong2.map((x) => `<span class="flex min-w-0 items-center"><span aria-hidden="true" class="w-5 flex-none text-center text-faint">·</span><span class="min-w-0">${x}</span></span>`).join('');
}
const hvDam = (t) => `<a class="font-bold text-slate-100 no-underline hover:underline" href="#">${t}</a>`;
function than(p, ...manh) { $('.pn-than', p).innerHTML = `<div class="relative flex flex-col gap-4 pt-4">${manh.flat().join('')}</div>`; }
function chan(p, ...n) {
  let f = $('footer', p);
  if (!f) { $('.pn-than', p).nextElementSibling?.remove(); f = nut('<footer class="shrink-0 border-t" style="border-color: var(--line); background: var(--surface);"><div></div></footer>'); p.append(f); }
  f.firstElementChild.className = 'flex min-h-[52px] flex-wrap items-center gap-2 py-2 pl-5 pr-3';
  f.firstElementChild.innerHTML = n.flat().join('');
}
/* Danh sách Công việc bên trái: một mục, các dòng [lớp, HV, việc, hạn, gần, đang mở]. */
function danhSach(b, ten, dong, { motNhom = false } = {}) {
  const muc = ($('.dang-chon', b) || $('[data-hd="cv-dong"]', b)).closest('section[data-muc]');
  $$('section[data-muc]', b).forEach((s) => s !== muc && s.remove());
  muc.setAttribute('aria-label', ten);
  $('h2 .font-bold', muc).textContent = ten;
  const chuaXong = dong.filter((d) => !d[2].startsWith('Xong')).length;
  $('h2 b', muc).textContent = chuaXong;
  $('ul', muc).innerHTML = dong.map(([lop, hv, ct, han, gan, dang]) => `<li class="cvA-sub"><div class="cvA-sub"><div data-hd="cv-dong" class="cvA-v ${dang ? 'dang-chon' : ''}"><span class="cvA-lop">${lop}</span><span class="cvA-ai"><button type="button" class="cvA-ten" ${dang ? 'aria-current="true"' : ''}><span>${hv}</span></button></span><span class="cvA-ct"><span class="cv-kt"><span class="cv-them">${ct}</span></span></span><span class="cvA-hn ${gan ? 'sap' : ''}">${han}</span></div></div></li>`).join('');
  const nhom = $$('.cv-nhom-bang .cv-nhom-o', b);
  $('.cv-nhom-so', nhom[0]).textContent = chuaXong;
  if (motNhom) nhom.slice(1).forEach((x) => x.remove());
  const tong = $$('.cv-nhom-so', b).reduce((t, x) => t + Number(x.textContent), 0);
  $('[data-hd="cv-tom"] b', b).textContent = tong; huyHieu(b, tong);
}
const panel = (b) => $('[data-pn="viec"]', b);
/* Khung Công việc + một panel việc. */
function congViec({ tk, muc, dong, motNhom, lui, h2, dong2, manh, chanNut, khuon = 'cv-meeting' }) {
  const b = boDemo(nen(khuon)), p = panel(b);
  if (tk) taiKhoan(b, tk);
  danhSach(b, muc, dong, { motNhom });
  p.setAttribute('aria-label', h2.replace(/<[^>]+>/g, ''));
  dauPanel(p, { lui, h2, dong2 });
  than(p, manh); chan(p, chanNut);
  return b;
}
const CHAN_LAM = [N.dan, N.dong, N.luu, N.tiep].join('');

/* ---------- dữ liệu tuyến ---------- */
const SOS = (nay, xong, ngay, ai) => {
  const x = (k, ten, ng, han, gan) => ({ con: true, ten, ng: ai === k ? 'Bạn' : ng, tt: xong[k] ? 'xong' : 'dang', ngay: xong[k] || `<span class="sr-only">hạn </span>${han}`, gan: !xong[k] && gan, nay: nay === k, mo: nay === k ? null : 'viec' });
  return tuyen(`${Object.keys(xong).length}/4`, [
    { tt: 'xong', ten: 'Máy báo SOS 3', ng: 'Máy', ct: `Overall ${ngay.diem || '5.0'}`, ngay: ngay.bao, mo: 'nd' }, { nhom: 'Cùng lúc · 4 bước' },
    x('gvcn', 'GVCN meeting với HV', 'Đỗ Quỳnh Như', ngay.gvcn, true), x('bpxl', 'BPXL xếp lịch họp', 'Bùi Thị Ngân', ngay.bpxl, ngay.bpxlGan),
    x('tvv', 'TVV trao đổi với PH', 'Vũ Thanh Mai', ngay.tvv), x('cx', 'GĐCN/CX ghi kết quả họp', 'Hoàng Lan Anh', ngay.cx)]);
};
const NGAY_SOS = { bao: '16/12/26', gvcn: '20/12/26', bpxl: '18/12/26', tvv: '22/12/26', cx: '29/12/26' };
/* Tuyến vi phạm RP4+M (N282): ba việc cùng lúc. `nay` = bước đang mở; `la` = ai đang xem. */
const HEAD = 'Phan Đức Huy';
const VP_HOP = (nay, la, xong = {}, thuHoi = false) => {
  const x = (k, ten, ng, han, gan) => ({ con: true, ten, ng: la === k ? 'Bạn' : ng, tt: xong[k] ? 'xong' : 'dang', ngay: xong[k] || `<span class="sr-only">hạn </span>${han}`, gan: !xong[k] && gan && !thuHoi, ct: !xong[k] && thuHoi ? 'Tạm khoá' : '', nay: nay === k, mo: nay === k ? null : 'viec' });
  return tuyen(`${2 + Object.keys(xong).length}/${thuHoi ? 6 : 5}`, [
    { tt: 'xong', ten: 'GV ghi 1 vi phạm', ng: 'Đặng Minh Quân', ngay: '14/12/26', mo: 'nd' },
    { tt: 'xong', ten: 'Ghi nhận / Xử lý', ng: la === 'gvcn' ? 'Bạn' : 'Trần Thu Hà', ct: 'RP4+M', ngay: '15/12/26', nay: nay === 'xuly', mo: nay === 'xuly' ? null : 'viec' },
    { nhom: 'Cùng lúc · 3 bước' },
    x('tvv', 'TVV trao đổi với PH', 'Vũ Thanh Mai', '20/12/26', true), x('bpxl', 'BPXL xếp lịch họp', 'Bùi Thị Ngân', '21/12/26', true), x('cx', 'GĐCN/CX ghi kết quả họp', 'Hoàng Lan Anh', '28/12/26'),
    ...(thuHoi ? [{ tt: 'dang', ten: 'Thu hồi · Head duyệt', ng: HEAD, ngay: '<span class="sr-only">hạn </span>23/12/26', mo: 'nd' }] : [])]);
};

/* ---------- phần C ---------- */
const DS_TVV = (chon) => [['CP FT 116', 'Phạm Minh Châu', 'Vi phạm · Meeting CX/GĐCN', '20/12/26', true], ['CP FT 143', 'Ngô Gia Bảo', 'Meeting CX/GĐCN', '22/12/26'], ['CP FT 116', 'Dương Văn Loan', 'Vi phạm', '22/12/26'], ['CP FT RF 01', 'Nguyễn Xuân Lâm', 'Meeting CX/GĐCN', '22/12/26'], ['CP FT 116', 'Phạm Minh Châu', 'Tình hình học tập', '22/12/26']].map((d, i, a) => [...d.slice(0, 4), d[4], i === a.findIndex((x) => x[1] === chon)]);
const KQ_GOI_Y = 'Đã báo PH gì, PH nói gì, hẹn gì';
const baoPh = (nd = '') => [truong('Kết quả', soan('Kết quả', { goiY: KQ_GOI_Y, nd }), { bb: true }), truong('Ngày', oNgay('Ngày', '19/12/26'))].join('');
/* Trả lại một vi phạm ngay tại dòng (câu 5; N61, TraLai.tsx): ô Lý do mở dưới dòng · gửi rồi thì dòng "Chờ GV sửa" + Rút. */
const traLaiMo = (ve, han) => `<div class="tra-lai">${truong('Lý do trả lại', '<textarea class="field w-full" rows="2" aria-label="Lý do trả lại" placeholder="Ghi rõ cần GV sửa gì, PH sẽ hỏi">Mẹ gửi ảnh bài nộp lúc 20:30 hôm đó. Nhờ GV kiểm tra lại.</textarea>', { bb: true })}<div class="chan-nho"><span>Về ${ve} · hạn sửa ${han}</span><button type="button" class="btn btn-sm">Đóng</button><button type="button" class="btn btn-sm btn-primary">Trả lại</button></div></div>`;
const choGvSua = (ve, han, lyDo) => `<div class="cho-gv"><b>Chờ GV sửa</b><span>${ve} · ${han}</span><button type="button" class="btn btn-sm">Rút</button><p>${lyDo}</p></div>`;
const ndBaoPh = (bac, vp, mt) => `<section aria-label="Nội dung báo PH" class="grid grid-cols-[minmax(0,1fr)] gap-2.5 rounded-[10px] border px-3.5 pb-3 pt-3" style="background: var(--surface-2); border-color: var(--line);"><div class="flex min-h-[22px] items-center gap-2"><h3 class="m-0 text-[14px] font-bold">Nội dung báo PH</h3>${BAC(bac)}<span class="ml-auto text-[13px] text-dim">Trần Thu Hà · ${mt.ngay}</span></div>${dsVp(vp)}<div class="text-sm leading-relaxed text-slate-200">${mt.nd}</div></section>`;

const DIEM_MT4 = dongDoc('MT4', 'Overall 5.0 · kỳ vọng 6.5 · L −2.5 · S −2.0 · W −1.5 · R −0.5', 'SOS 3');
const LICH_HOP = dongDoc('Lịch họp', 'T4 23/12/26 18:00 · Phòng 2', 'Họp với Hoàng Lan Anh');
function c1() {
  const b = boDemo(nen('cv-sos')), p = panel(b);
  danhSach(b, 'Trao đổi với PH', DS_TVV('Ngô Gia Bảo'));
  $('section.tn', p).insertAdjacentHTML('afterend', VIEC_CON); ten2(p);
  return b;
}
const c2 = () => congViec({ muc: 'Trao đổi với PH', dong: DS_TVV('Ngô Gia Bảo'), lui: 'SOS · Ngô Gia Bảo', h2: 'Trao đổi với PH · Meeting CX/GĐCN', dong2: [hvDam('Ngô Gia Bảo'), 'CP FT 143'],
  manh: [kgv({ ht: 'mo', pt: 'Vũ Thanh Mai', theo: 'Quỳnh Như, Lan Anh', han: '22/12/26' }), DIEM_MT4, LICH_HOP, baoPh(),
    SOS('tvv', { bpxl: '17/12/26' }, NGAY_SOS, 'tvv'), VIEC_CON, binhLuan(), nhatKy([['17/12/26 15:40', 'Bùi Thị Ngân', 'Xếp lịch họp · Hoàn thành']])], chanNut: CHAN_LAM });
const c3 = () => congViec({ tk: 'Bùi Thị Ngân', motNhom: true, muc: 'Xếp lịch họp', dong: [['CP FT 129', 'Tạ Hồng Phúc', 'Meeting CX/GĐCN', '20/12/26', true, true], ['CP FT 116', 'Phạm Minh Châu', 'Meeting CX/GĐCN', '21/12/26', true], ['CP FT 151', 'Đoàn Hải Nam', 'Meeting CX/GĐCN', '22/12/26']],
  lui: 'SOS · Tạ Hồng Phúc', h2: 'Xếp lịch họp', dong2: [hvDam('Tạ Hồng Phúc'), 'CP FT 129'],
  manh: [kgv({ ht: 'mo', pt: 'Bùi Thị Ngân', theo: 'Quỳnh Như', han: '20/12/26', gan: true }),
    `<div class="hang-o">${truong('Ngày họp', oNgay('Ngày họp', '24/12/26'), { bb: true })}${truong('Giờ', '<input class="field w-[92px] tabular-nums" inputmode="numeric" aria-label="Giờ" placeholder="hh:mm" value="17:45">', { bb: true })}</div>`,
    truong('Ghi chú', soan('Ghi chú', { goiY: 'Phòng, người dự, link họp', nd: 'Phòng 1. Mẹ HV xin họp sau 17:30.', thap: true })),
    SOS('bpxl', {}, { bao: '17/12/26', gvcn: '21/12/26', bpxl: '20/12/26', bpxlGan: true, tvv: '22/12/26', cx: '30/12/26' }, 'bpxl'), VIEC_CON, binhLuan(), nhatKy()], chanNut: CHAN_LAM });
const c4 = () => congViec({ tk: 'Hoàng Lan Anh', muc: 'GĐCN/CX ghi kết quả họp', dong: [['CP FT 143', 'Ngô Gia Bảo', 'Meeting CX/GĐCN', '29/12/26'], ['CP FT 116', 'Phạm Minh Châu', 'Meeting CX/GĐCN', '28/12/26'], ['CP FT 129', 'Tạ Hồng Phúc', 'Meeting CX/GĐCN', '30/12/26'], ['CP FT 138', 'Lâm Nhật Yến', 'Xong 18/12', '', false, true]].sort((a, z) => (a[3] || '99').localeCompare(z[3] || '99')),
  lui: 'SOS · Lâm Nhật Yến', h2: 'GĐCN/CX ghi kết quả họp', dong2: [hvDam('Lâm Nhật Yến'), 'CP FT 138'],
  manh: [kgv({ ht: 'xong', con: '18/12/26', pt: 'Hoàng Lan Anh', theo: 'Quỳnh Như, Thanh Mai' }), DIEM_MT4.replace('5.0 · kỳ vọng 6.5 · L −2.5 · S −2.0 · W −1.5 · R −0.5', '5.5 · kỳ vọng 6.5 · L −2.0 · W −1.5 · R −1.0 · S −0.5'), dongDoc('Lịch họp', 'T6 18/12/26 18:00 · Phòng 1', ''),
    moTa('<p>Mẹ và HV cùng dự. HV đuối Listening vì nghỉ 3 buổi, buổi tối hay mệt.</p><ul class="chu-ds"><li>Học bù Listening T3 và T5, hai tuần.</li><li>PH kiểm tra BTVN mỗi Chủ nhật.</li><li>Xem lại sau MT5.</li></ul>', { nhan: 'Kết quả', vuaLuu: true }),
    SOS('cx', { gvcn: '16/12/26', bpxl: '15/12/26', tvv: '16/12/26', cx: '18/12/26' }, { ...NGAY_SOS, bao: '14/12/26', diem: '5.5' }, 'cx'), VIEC_CON, binhLuan(),
    nhatKy([['19/12/26 09:05', 'Hoàng Lan Anh', 'Sửa Kết quả'], ['18/12/26 19:25', 'Hoàng Lan Anh', 'Hoàn thành'], ['18/12/26 19:20', 'Hoàng Lan Anh', 'Ghi kết quả họp'], ['15/12/26 10:05', 'Bùi Thị Ngân', 'Xếp lịch họp · T6 18/12/26 18:00']])], chanNut: [N.dan, N.dong] });
const c5 = () => congViec({ tk: 'Đỗ Quỳnh Như', muc: 'Phối hợp SOS', dong: [['CP FT 143', 'Ngô Gia Bảo', 'SOS 3 · MT4', '20/12/26', true, true], ['CP FT 129', 'Tạ Hồng Phúc', 'SOS 3 · MT4', '21/12/26', true], ['CP FT 143', 'Hà Tuấn Kiệt', 'SOS 2 · MT4', '23/12/26']],
  lui: 'SOS · Ngô Gia Bảo', h2: 'Trao đổi với PH · Meeting CX/GĐCN', dong2: [hvDam('Ngô Gia Bảo'), 'CP FT 143'],
  manh: [kgv({ ht: 'xem-xong', con: '19/12/26', pt: 'Vũ Thanh Mai', theo: 'Quỳnh Như, Lan Anh', sua: false }), DIEM_MT4, LICH_HOP,
    moTa('Đã gọi mẹ. Mẹ đồng ý họp T4, đi cùng HV, lo phần Listening. Hẹn nhắn lại sáng T4.', { nhan: 'Kết quả', sua: false }), dongDoc('Ngày', '19/12/26', ''),
    SOS('tvv', { bpxl: '17/12/26', tvv: '19/12/26' }, NGAY_SOS, 'gvcn'), VIEC_CON, binhLuan(), nhatKy([['19/12/26 10:12', 'Vũ Thanh Mai', 'Hoàn thành'], ['17/12/26 15:40', 'Bùi Thị Ngân', 'Xếp lịch họp · Hoàn thành']])], chanNut: [chiXem('Vũ Thanh Mai, Head hoặc QT')] });
const KQ_LOAN = 'Đã gọi mẹ. Mẹ nói HV làm bài khuya nên quên nộp, sẽ kiểm tra vở mỗi tối.';
const viecLoan = ({ kgvThem = { ht: 'mo' }, kq, xong = false, chanNut = CHAN_LAM, vp2 = { tra: true } }) => congViec({ muc: 'Trao đổi với PH', dong: DS_TVV('Dương Văn Loan').map((d) => xong && d[5] ? [d[0], d[1], 'Xong 19/12', '', false, true] : d), lui: 'Xử lý · Dương Văn Loan', h2: 'Trao đổi với PH · Vi phạm', dong2: [hvDam('Dương Văn Loan'), 'CP FT 116'],
  manh: [kgv({ pt: 'Vũ Thanh Mai', theo: 'Thu Hà, Minh Quân', han: xong ? '' : '22/12/26', ...kgvThem }),
    ndBaoPh('RP2', [{ ngay: '15/12/26', mon: 'R', ten: 'BTVN — Không nộp Reading W2 DEC', gv: 'Lê Minh Khoa', tra: true }, { ngay: '16/12/26', mon: 'W2', ten: 'BTVN — Nộp thiếu Writing W3 DEC', gv: 'Đặng Minh Quân', ...vp2 }], { ngay: '17/12/26', nd: 'Loan thiếu BTVN hai buổi liền. Nhờ PH nhắc HV làm bài trước 21:00 và chụp vở gửi nhóm lớp.' }),
    kq,
    tuyen(xong ? '3/3' : '2/3', [{ tt: 'xong', ten: 'GV ghi 2 vi phạm', ng: '2 GV', ngay: '16/12/26', mo: 'nd' }, { tt: 'xong', ten: 'Ghi nhận / Xử lý', ng: 'Trần Thu Hà', ct: 'RP2', ngay: '17/12/26', mo: 'viec' }, { tt: xong ? 'xong' : 'dang', ten: 'TVV trao đổi với PH', ng: 'Bạn', ngay: xong ? '19/12/26' : '<span class="sr-only">hạn </span>22/12/26', nay: true }]),
    VIEC_CON, binhLuan(), nhatKy(xong ? [['19/12/26 10:20', 'Vũ Thanh Mai', 'Hoàn thành']] : [])], chanNut });
const c6 = () => viecLoan({ kq: baoPh(KQ_LOAN) });
const VP_1412 = { ngay: '14/12/26', ten: 'Kỷ luật lớp học — Dùng điện thoại trong giờ', gv: 'Đặng Minh Quân' };
const MT_1512 = 'Châu dùng điện thoại trong giờ Writing, nhắc tại chỗ vẫn dùng tiếp. Mời PH họp với CX/GĐCN để thống nhất cam kết.';
const c7 = () => congViec({ muc: 'Trao đổi với PH', dong: DS_TVV('Phạm Minh Châu'), lui: 'Xử lý · Phạm Minh Châu', h2: 'Trao đổi với PH · Vi phạm', dong2: [hvDam('Phạm Minh Châu'), 'CP FT 116'],
  manh: [kgv({ ht: 'mo', pt: 'Vũ Thanh Mai', theo: 'Thu Hà, Lan Anh', han: '20/12/26', gan: true }), dongDoc('Lịch họp', 'Chưa xếp', 'Bùi Thị Ngân · hạn 21/12/26', true),
    ndBaoPh('RP4+M', [{ ...VP_1412, tra: true }], { ngay: '15/12/26', nd: MT_1512 }), baoPh(), VP_HOP('tvv', 'tvv'), VIEC_CON, binhLuan(), nhatKy()], chanNut: CHAN_LAM });

const toast = (b, chu, nutChu = 'Hoàn tác') => { const v = $('.vung-toast', b); v.classList.add('ben-trai'); v.innerHTML = `<div class="card flex items-center gap-3 border border-[color:var(--line-strong)] py-3 pl-4 pr-2 text-sm text-slate-100 shadow-xl"><span class="min-w-0 flex-1">${chu}</span><button type="button" class="btn btn-sm">${nutChu}</button><button type="button" class="grid h-8 w-8 place-items-center rounded border-0 bg-transparent text-dim" aria-label="Đóng">✕</button></div>`; return b; };
/* Bấm Hoàn thành khi Kết quả trống: câu chặn ngắn ngay dưới nút (cột khối việc không giãn), ô Kết quả viền đỏ. */
function c8() {
  const b = viecLoan({ kgvThem: { ht: 'mo', chan: 'Thiếu Kết quả' }, kq: baoPh() });
  const o = $('.vb-soan-o', panel(b)); o.setAttribute('aria-invalid', 'true'); o.closest('.vb-soan').classList.add('loi');
  return b;
}
const c9 = () => toast(viecLoan({ xong: true, kgvThem: { ht: 'xong', con: '19/12/26' }, kq: [moTa(KQ_LOAN, { nhan: 'Kết quả' }), truong('Ngày', oNgay('Ngày', '19/12/26'))].join(''), chanNut: [N.dan, N.dong, '<button type="button" class="btn btn-primary">Việc tiếp ›</button>'] }), 'Đã lưu · Hoàn thành');
/* Câu 8 (chủ SP 20/12): Kết quả đã có chữ mà chưa Hoàn thành, bấm Lưu / Lưu · việc tiếp → hỏi ngay trên nút vừa bấm. Nút xanh mặc định (Enter) = Hoàn thành. */
function c11() {
  const b = viecLoan({ kq: baoPh(KQ_LOAN) }), f = $('footer', panel(b));
  f.style.position = 'relative';
  f.insertAdjacentHTML('beforeend', '<div class="hoi-ht" role="alertdialog" aria-label="Hoàn thành luôn?"><b>Hoàn thành luôn?</b><span class="hang"><button type="button" class="btn">Chỉ lưu</button><button type="button" class="btn btn-primary mac-dinh">Hoàn thành</button></span></div>');
  return b;
}
const c12 = () => viecLoan({ kq: baoPh(), vp2: { duoi: traLaiMo('Đặng Minh Quân', '22/12/26') } });
function c13() {
  const b = viecLoan({ kq: baoPh(), vp2: { duoi: choGvSua('Đặng Minh Quân', '22/12/26', 'Mẹ gửi ảnh bài nộp lúc 20:30 hôm đó. Nhờ GV kiểm tra lại.') } });
  hanDung(b, 'Chờ GV sửa');
  return toast(b, 'Đã trả lại cho Đặng Minh Quân');
}
/* Hạn tạm dừng: ngày mờ, không tô màu sắp tới hạn (DanhSachViec.tsx `choGvSua`). */
function hanDung(b, chu) {
  const h = $('.kgv-han .tabular-nums', panel(b)); h.className = 'whitespace-nowrap tabular-nums text-sm font-medium text-dim'; h.insertAdjacentHTML('beforeend', ' · tạm dừng');
  const o = $('.dang-chon .cvA-hn, .dang-chon [class*="cvA-h"]', b); if (o) { o.classList.remove('sap'); o.innerHTML = `<span class="cho-nho">${chu}</span>`; }
}
const LY_DO_TH = 'Điện thoại của bạn cùng bàn, ghi nhầm HV';
/* Câu 7 (chủ SP 20/12 "khóa nhé"): GVCN đang xin thu hồi → việc của TVV / BPXL / GĐCN/CX khoá tới khi Head trả lời hoặc GVCN rút. Chữ đã gõ giữ nguyên, Bình luận vẫn mở. */
function c10() {
  const b = congViec({ muc: 'Trao đổi với PH', dong: DS_TVV('Phạm Minh Châu'), lui: 'Xử lý · Phạm Minh Châu', h2: 'Trao đổi với PH · Vi phạm', dong2: [hvDam('Phạm Minh Châu'), 'CP FT 116'],
    manh: [kgv({ ht: 'xem', pt: 'Vũ Thanh Mai', theo: 'Thu Hà, Lan Anh', han: '20/12/26', sua: false }), dongDoc('Tạm khoá', `Chờ Head duyệt thu hồi<span class="ly">${LY_DO_TH}</span>`, `${HEAD} · 23/12/26`).replace('dong-doc ', 'dong-doc cho-duyet '), dongDoc('Lịch họp', 'Chưa xếp', 'Bùi Thị Ngân', true),
      ndBaoPh('RP4+M', [VP_1412], { ngay: '15/12/26', nd: MT_1512 }), moTa('Đã gọi mẹ lần 1, chưa nghe máy.', { nhan: 'Kết quả', sua: false }), VP_HOP('tvv', 'tvv', {}, true), VIEC_CON, binhLuan(), nhatKy([['18/12/26 20:10', 'Trần Thu Hà', 'Xin thu hồi']])],
    chanNut: [N.dan, N.dong, '<button type="button" class="btn btn-primary">Việc tiếp ›</button>'] });
  hanDung(b, 'Tạm khoá');
  return b;
}

/* ---------- phần D ---------- */
const CC = (s) => `<span class="cc" role="img" aria-label="${[['x', 'xong'], ['d', 'đang ở'], ['c', 'chưa tới lượt']].map(([k, t]) => [s.split(k).length - 1, t]).filter(([n]) => n).map((x) => x.join(' ')).join(', ')}">${[...s].map((x) => `<i class="${x}"></i>`).join('')}</span>`;
const vpNho = (ngay, ten, mon, mo) => `<li><button type="button" aria-expanded="false" class="group -ml-1 inline-flex min-h-6 max-w-full cursor-pointer items-center gap-1.5 whitespace-nowrap rounded border-0 bg-transparent px-1 text-left text-[13px] font-medium text-[color:var(--text)] hover:bg-[color-mix(in_srgb,var(--accent)_22%,transparent)]">${ngay ? `<span class="shrink-0 text-xs font-medium tabular-nums text-dim">${ngay}</span>` : ''}<span class="min-w-0 truncate" title="${ten}">${mo ? `<span class="mo-lan">${ten}</span>` : ten}${mon ? ` · <span class="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded px-0.5 align-middle text-xs font-bold tabular-nums" style="background: rgb(var(--muted-bg-rgb));">${mon}</span>` : ''}</span></button></li>`;
const vanDe = (nhan, vp, vang) => `<span class="grid min-w-0 gap-px"><span class="text-xs font-semibold ${vang ? 'text-soon' : 'text-dim'}">${nhan}</span><ul class="m-0 grid list-none gap-px p-0">${vp.map((v) => vpNho(...v)).join('')}</ul></span>`;
const buoc = (cc, ten, ai, them = '') => `<span class="flex min-w-0 flex-wrap items-baseline gap-x-2.5"><span class="inline-flex shrink-0 items-baseline gap-x-2">${CC(cc)}${them ? `<span class="whitespace-nowrap text-xs text-dim">${them}</span>` : ''}</span><span class="inline-flex min-w-0 flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-sm"><button type="button" class="link min-h-6 appearance-none border-0 bg-transparent p-0 text-left text-sm font-semibold underline decoration-1 underline-offset-[3px]">${ten}</button><span class="whitespace-nowrap text-dim">${ai === 'Bạn' ? '<b class="font-bold text-[color:var(--text)]">Bạn</b>' : ai}</span></span></span>`;
const KHONG = '<span class="text-[13px] text-faint">–</span>';
const daXuLy = (bac, ai) => `<span class="inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[13px]">${bac ? BAC(bac) : ''}<span class="text-[color:var(--text)]">${ai}</span></span>`;

function dangCho(b, { ten = 'Vi phạm đang chờ', rong = 'Không có vi phạm đang chờ', cot = [, 'Vi phạm'], dong, dem = `<b class="font-bold text-[color:var(--text)]">${dong.length}</b>`, phai = '', vang = dong.length > 0 }) {
  const s = $('section[aria-label="Ý thức đang chờ"]', b), dau = s.firstElementChild, khoi = s.children[1], mau = $('[role="button"]', khoi).parentElement;
  s.setAttribute('aria-label', ten); $('h3', dau).textContent = ten;
  $('h3', dau).nextElementSibling.innerHTML = dong.length ? dem : '';
  if (phai) dau.insertAdjacentHTML('beforeend', `<span class="ml-auto">${phai}</span>`);
  if (!vang) dau.className = dau.className.split(' ').filter((c) => !c.startsWith('shadow-')).join(' ');
  if (cot) [...$('[aria-hidden="true"]', khoi).children].forEach((x, i) => { if (cot[i] !== undefined) x.textContent = cot[i]; });
  if (!dong.length) { khoi.innerHTML = `<p class="m-0 px-4 py-4 text-sm text-dim">${rong}</p>`; return s; }
  const hang = dong.map((d) => {
    const e = mau.cloneNode(true), o = $('[role="button"]', e).children;
    o[0].textContent = d.ngay; o[1].innerHTML = d.vd; o[2].innerHTML = d.xl || KHONG; o[3].innerHTML = d.buoc || KHONG;
    o[4].innerHTML = d.han ? `<span class="whitespace-nowrap text-[13px] tabular-nums ${d.gan ? 'font-semibold text-soon' : 'font-medium text-dim'}">${d.han}</span>` : KHONG;
    return e;
  });
  mau.replaceWith(...hang);
  return s;
}
const PH = (n) => n ? `<span class="tabular-nums"><span aria-hidden="true" class="text-ok">✓ </span><span class="sr-only">Đã báo PH </span>${n}</span>` : KHONG;
function lichSu(b, dong, { ten = 'Lịch sử vi phạm', cot, loc = ['Tất cả', 'Vi phạm', 'Nhắc nhở'], nhom = true } = {}) {
  const s = $('section[aria-label="Lịch sử vi phạm"]', b);
  s.setAttribute('aria-label', ten); $('h3', s).textContent = ten;
  $('.text-dim', s.children[1]).textContent = `${dong.length} lần`;
  const l = $('[aria-label="Lọc theo loại"]', s);
  if (loc) [...l.children].forEach((x) => { if (!loc.includes(x.textContent.trim())) x.remove(); }); else l.remove();
  if (!nhom) $('select', s)?.remove();
  if (cot) $$('thead th', s).forEach((x, i) => { x.textContent = cot[i]; });
  const tr = $('tbody tr', s), tb = $('tbody', s);
  tb.innerHTML = '';
  dong.forEach((d) => { const e = tr.cloneNode(true); [...e.children].forEach((td, i) => { td.innerHTML = d[i]; }); tb.append(e); });
  return s;
}
const ngayO = (n) => `<span class="whitespace-nowrap tabular-nums">${n}</span>`;
const moLan = (t) => `<button type="button" class="appearance-none border-0 bg-transparent p-0 text-left mo-lan text-[13px] font-medium text-[color:var(--text)]">${t}</button>`;
const LS_CHAU = [
  [ngayO('26/11/26'), moLan('Kỷ luật lớp học'), daXuLy('WL1', 'Trần Thu Hà'), PH('27/11/26')],
  [ngayO('11/11/26'), moLan('BTVN ×2, Chuyên cần'), daXuLy('RP2', 'Trần Thu Hà'), PH('12/11/26')],
  [ngayO('10/11/26'), moLan('Chuyên cần'), '<span class="text-dim">Đã ghi nhận · Trần Thu Hà</span>', KHONG],
  [ngayO('19/10/26'), moLan('BTVN ×2'), daXuLy('RP1', 'Trần Thu Hà'), PH('20/10/26')],
  [ngayO('06/10/26'), moLan('BTVN · Writing Task 2'), '<span class="text-dim">Nhắc nhở · Đặng Minh Quân</span>', KHONG]];
const dem = (n, mau) => `<span class="inline-flex h-[22px] min-w-[22px] shrink-0 items-center justify-center rounded-full border px-1.5 text-xs font-bold tabular-nums ${mau === 'soon' ? 'border-[rgb(var(--soon-line-rgb))] bg-soon-bg text-soon' : 'text-dim surface-2'}" ${mau === 'soon' ? '' : 'style="border-color: var(--line-strong);"'}>${n}</span>`;
/* Hai tab con của hồ sơ HV, đúng tên hồ sơ lớp. */
function tabCon(b, chon, soVp, soTh) {
  const t = $$('[role="tablist"][aria-label="Ý thức"] [role="tab"]', b), mo = t[0].className, tat = t[1].className;
  const lop = mo.includes('font-bold') || t[0].getAttribute('aria-selected') === 'true' ? [mo, tat] : [tat, mo];
  const dat = (e, ten, d, on) => { e.innerHTML = ten + d; e.className = on ? lop[0] : lop[1]; e.setAttribute('aria-selected', String(on)); e.tabIndex = on ? 0 : -1; };
  dat(t[0], 'Vi phạm / Nhắc nhở', soVp, chon === 'vp'); dat(t[1], 'Tình hình học tập', soTh, chon === 'th');
}
function capBac(b, toi, ke) {
  $$('section[aria-label="Cấp bậc"] button', b).filter((x) => /tình hình/.test(x.textContent)).forEach((x) => x.remove());
}
/* Trang hồ sơ HV Phạm Minh Châu, tab Vi phạm / Nhắc nhở. vai = gvcn | tvv | head. */
function hvVp(khuon, vai, { cho, ls = LS_CHAU, so: soTab } = {}) {
  const b = boDemo(nen(khuon));
  $$('[role="dialog"]', b).forEach((x) => { if (khuon === 'hv-ythuc' || khuon === 'hv-tvv' || khuon === 'hv-head') x.remove(); });
  if ($('section[aria-label="Ý thức đang chờ"]', b)) {
    tabCon(b, 'vp', soTab ?? dem(4, 'soon'), dem(2));
    capBac(b);
    dangCho(b, { dong: cho ?? CHO(vai) });
    lichSu(b, ls);
  }
  return b;
}
const CHO = (vai) => [
  { ngay: '16/12/26', vd: vanDe('Chưa xử lý · 1', [['', 'Nộp thiếu BTVN', 'W2']], true), buoc: buoc('xdc', 'Ghi nhận / Xử lý', vai === 'gvcn' ? 'Bạn' : 'Trần Thu Hà'), han: '21/12/26', gan: true },
  { ngay: '15/12/26', vd: vanDe('Chờ báo PH, họp · 1', [['14/12', 'Dùng điện thoại', '', true]]), xl: daXuLy('RP4+M', 'Trần Thu Hà'), buoc: buoc('xxddd', 'TVV trao đổi với PH', vai === 'tvv' ? 'Bạn' : 'Vũ Thanh Mai', '+2 bước'), han: '20/12/26', gan: true },
  { ngay: '12/12/26', vd: vanDe('Đã ghi nhận · 1', [['', 'Đi trễ 20 phút']]), xl: daXuLy('', 'Trần Thu Hà') },
  { ngay: '09/12/26', vd: vanDe('Nhắc nhở · 1', [['', 'Không làm việc nhóm']]), xl: daXuLy('', 'Đặng Minh Quân') }];
const d1 = () => hvVp('hv-ythuc', 'gvcn');
function d2() {
  const b = hvVp('hv-ythuc', 'gvcn'), vung = $('section[aria-label="Ý thức & Phối hợp"]', b);
  tabCon(b, 'th', dem(4, 'soon'), dem(2));
  const cho = $('section[aria-label="Vi phạm đang chờ"]', b), ls = $('section[aria-label="Lịch sử vi phạm"]', b);
  const goc2 = boDemo(nen('hv-ythuc')), cho2 = $('section[aria-label="Ý thức đang chờ"]', goc2);
  cho.replaceWith(cho2);
  dangCho(b, { ten: 'Tình hình đang mở', cot: ['Ngày', 'Tình hình', 'Người báo', 'Bước đang làm', 'Hạn'], phai: '<button type="button" class="btn btn-sm">Báo tình hình</button>',
    dong: [{ ngay: '17/12/26', vd: '<button type="button" class="min-h-6 appearance-none border-0 bg-transparent p-0 text-left mo-lan text-sm font-medium text-[color:var(--text)]">Buổi tối hay mệt, làm Writing chưa kịp giờ</button>', xl: daXuLy('', 'Đặng Minh Quân'), buoc: buoc('xd', 'TVV trao đổi với PH', 'Vũ Thanh Mai'), han: '22/12/26' }] });
  const luoi = cho2.parentElement; luoi.replaceWith(cho2);
  const sos = $('section[aria-label="Phối hợp SOS"]', boDemo(nen('hv-phoihop')));
  cho2.after(document.importNode(sos, true));
  lichSuTinhHinh(ls, b);
  vung.append(ls);
  return b;
}
function lichSuTinhHinh(s, b) {
  s.setAttribute('aria-label', 'Lịch sử vi phạm');
  lichSu(b, [
    [ngayO('24/11/26'), moLan('Nghỉ ốm 3 buổi, cần bù Listening'), daXuLy('', 'Trần Thu Hà'), PH('25/11/26')],
    [ngayO('02/11/26'), moLan('Tự tin hơn khi nói, điểm Speaking lên'), daXuLy('', 'Daniel Moore'), PH('04/11/26')],
    [ngayO('12/10/26'), moLan('Hay đi trễ ca T3'), daXuLy('', 'Trần Thu Hà'), PH('13/10/26')]],
  { ten: 'Lịch sử tình hình', cot: ['Ngày', 'Tình hình', 'Người báo', 'Trao đổi với PH'], loc: null, nhom: false });
}
const LS_HEAD = [
  [ngayO('16/12/26'), moLan('BTVN'), '<span class="text-dim">Đã ghi nhận · Trần Thu Hà</span>', KHONG],
  [ngayO('15/12/26'), moLan('Kỷ luật lớp học'), daXuLy('RP4+M', 'Trần Thu Hà'), PH('17/12/26')], ...LS_CHAU];
const d3 = () => { const b = hvVp('hv-head', 'head', { cho: [], ls: LS_HEAD.slice(1), so: '' }); taiKhoan(b, HEAD); return b; };
function d4() {
  const b = hvVp('hv-tvv', 'tvv'), s = $('section[aria-label="Việc cần làm"]', b), li = $('li', s), e = li.cloneNode(true);
  [...$('h2', s).querySelectorAll('span')].at(-2).firstChild.nodeValue = '2';
  e.innerHTML = e.innerHTML.replaceAll('Meeting CX/GĐCN', 'Vi phạm').replaceAll('22/12/26', '20/12/26').replaceAll('font-medium text-dim"', 'font-semibold text-soon"');
  li.innerHTML = li.innerHTML.replaceAll('Meeting CX/GĐCN', 'Tình hình học tập');
  li.before(e); li.classList.add('border-t'); huyHieu(b, 6);
  return b;
}
/* BPXL: thêm "Việc cần làm" (khối web) vì lần xử lý có Meeting sinh việc Xếp lịch họp cho BPXL (N282); không thấy Ý thức (N63 ⑤). */
function d5() {
  const b = boDemo(nen('hv-bpxl')), s = document.importNode($('section[aria-label="Việc cần làm"]', nen('hv-tvv')), true);
  s.innerHTML = s.innerHTML.replaceAll('Trao đổi với PH', 'Xếp lịch họp').replaceAll('22/12/26', '21/12/26').replaceAll('font-medium text-dim"', 'font-semibold text-soon"').replaceAll('Ghi KQ', 'Xếp lịch');
  $('[role="tablist"][aria-label="Nội dung hồ sơ học viên"]', b).before(s); s.classList.add('mb-4'); huyHieu(b, 3);
  $$('#hshv-vung span', b).filter((x) => x.textContent === '1/2 việc xong').forEach((x) => { x.textContent = '2/4 việc xong'; });
  return b;
}
function d6() {
  const b = boDemo(nen('lop-ythuc')), khac = $('section[aria-label="Các HV khác"]', b), cho = $('section[aria-label="Chờ bạn quyết"]', b);
  const moi = cho.cloneNode(true), bang = moi.children[1];
  moi.setAttribute('aria-label', 'Vi phạm đang chờ'); $('h3', moi).textContent = 'Vi phạm đang chờ'; $('h3', moi).nextElementSibling.textContent = '4 HV';
  [...bang.firstElementChild.children].forEach((x, i) => { x.textContent = ['Học viên', 'Vi phạm', 'Hạn', 'Bước đang làm'][i]; });
  const mau = bang.children[1];
  const dong = (id, nd, han, gan, buocO) => {
    const e = mau.cloneNode(true), o = $('[role="button"]', e), hv = $(`#yt-em-${id} .grid > span:first-child`, b).cloneNode(true);
    e.id = `yt-em-dang-${id}`; if (buocO) o.setAttribute('aria-label', `Mở việc Vi phạm · ${$('a', hv).textContent}`); else ['role', 'tabindex', 'aria-label'].forEach((a) => o.removeAttribute(a));
    const c = o.children; c[0].innerHTML = hv.innerHTML; c[1].innerHTML = nd;
    c[2].innerHTML = han ? `<span class="whitespace-nowrap text-[13px] tabular-nums ${gan ? 'font-semibold text-soon' : 'font-medium text-dim'}">${han}</span>` : KHONG;
    c[3].className = c[3].className.replace('justify-end', 'justify-start').replace('self-center', ''); c[3].innerHTML = buocO || KHONG;
    e.children[1]?.remove();
    return e;
  };
  const buocGon = (ten, ai) => `<span class="min-w-0 text-[13px]"><button type="button" class="link block min-h-6 appearance-none border-0 bg-transparent p-0 text-left text-[13px] font-semibold underline decoration-1 underline-offset-[3px]">${ten}</button><span class="text-dim">${ai}</span></span>`;
  const r0 = dong(106, vanDe('Chờ báo PH, họp · 1', [['14/12', 'Kỷ luật lớp học — Dùng điện thoại trong giờ']]) + vanDe('Đã ghi nhận · 1', [['12/12', 'Chuyên cần — Đi trễ 20 phút']]) + vanDe('Nhắc nhở · 1', [['09/12', 'Thái độ / hành vi — Không làm việc nhóm']]), '20/12/26', true, buocGon('TVV trao đổi với PH', 'Vũ Thanh Mai · +2 bước'));
  const r1 = dong(105, vanDe('Chờ báo PH · 2', [['15/12', 'BTVN — Không nộp Reading W2 DEC', 'R'], ['16/12', 'BTVN — Nộp thiếu Writing W3 DEC', 'W2']]), '22/12/26', false, buocGon('TVV trao đổi với PH', 'Vũ Thanh Mai'));
  const r2 = dong(103, vanDe('Đã ghi nhận · 1', [['12/12', 'Chuyên cần — Vào lớp trễ']]), '', false, '');
  const r3 = dong(104, vanDe('Nhắc nhở · 1', [['10/12', 'Thái độ / hành vi — Nói chuyện riêng']]), '', false, '');
  mau.replaceWith(r0, r1, r2, r3);
  [105, 103, 104].forEach((i) => $(`#yt-em-${i}`, khac).remove());
  $('h3', khac).nextElementSibling.textContent = '3 HV';
  cho.after(moi);
  $$('[style*="--muted-bg-rgb"]', cho).forEach((x) => { if (x.textContent.trim() === 'W') x.textContent = 'W2'; });
  [cho, moi].forEach((x) => { x.innerHTML = x.innerHTML.replaceAll('Lịch sử · 7', 'Lịch sử · 5'); });
  $('[role="tablist"][aria-label="Ý thức"] [role="tab"] > span', b).outerHTML = dem(4, 'soon');
  boQuaHan(b);
  return b;
}
/* Không dòng nào trong khung quá hạn: số đỏ của khuôn về vàng, bỏ "1 quá hạn". */
function boQuaHan(b) {
  $$('b.text-late', b).filter((x) => x.textContent === '1 quá hạn').forEach((x) => { x.previousSibling.remove(); x.remove(); });
  $$('[title*="quá hạn"], [aria-label^="Quá hạn"]', b).filter((x) => !x.closest('[data-hd="nav-cong-viec"]')).forEach((x) => {
    x.className = x.className.replaceAll('late', 'soon');
    const doi = (t) => t.replace('1 quá hạn, 1 gần hạn', '2 gần hạn').replace('1 quá hạn', '1 gần hạn').replace('Quá hạn', 'Gần hạn');
    ['title', 'aria-label'].forEach((a) => x.hasAttribute(a) && x.setAttribute(a, doi(x.getAttribute(a))));
    $$('.sr-only', x).forEach((y) => { y.textContent = doi(y.textContent); });
  });
}

/* ---------- phần E ---------- */
const dauXl = (bac, dong, nutPhai = '') => `<h4 class="m-0 flex items-center gap-1.5 text-sm font-semibold">Đã xử lý${so(1)}</h4><span class="ml-auto flex items-center gap-2 text-[13px] text-dim">${BAC(bac)}${dong}</span>${nutPhai}`;
const nutLan = (t) => `<button type="button" class="btn btn-sm min-h-[44px] sm:min-h-[30px]">${t}</button>`;
function moLanXuLy({ khuon = 'hv-xuly', bac, ngay, manh, chanNut = [N.dan, N.dong], vai = 'gvcn', lan = {}, them = null }) {
  const cho = CHO(vai); Object.assign(cho[1], lan); if (them) cho.unshift(them);   // dòng 15/12 ở trang nền khớp lần đang mở
  const b = hvVp(khuon, vai, { cho }), p = panel(b);
  dauPanel(p, { h2: 'Xử lý · <a class="text-inherit no-underline hover:underline" href="#">Phạm Minh Châu</a>', dong2: ['CP FT 116', bac, ngay].filter(Boolean) });
  if (them) $('[role="tablist"][aria-label="Ý thức"] [role="tab"] > span', b).outerHTML = dem(5, 'soon');
  than(p, manh); chan(p, chanNut);
  return b;
}
const VP_KL = { ngay: '25/11/26', ten: 'Kỷ luật lớp học — Nói chuyện riêng, đổi chỗ', gv: 'Đặng Minh Quân' };
const T3 = (tt3, nay, ngay, bac, d1x, d2x, ndPh) => tuyen(tt3 === 'xong' ? '3/3' : '2/3', [{ tt: 'xong', ten: 'GV ghi 1 vi phạm', ng: 'Đặng Minh Quân', ngay: d1x, mo: 'nd' }, { tt: 'xong', ten: 'Ghi nhận / Xử lý', ng: 'Bạn', ct: bac, ngay: d2x, nay: true }, { tt: tt3, ten: 'TVV trao đổi với PH', ng: 'Vũ Thanh Mai', ngay, mo: tt3 === 'xong' ? 'viec+nd' : 'viec', nd: ndPh }]);
const e1 = () => moLanXuLy({ bac: 'WL1', ngay: '26/11/26', manh: [kgv({ ht: 'xem-xong', con: '26/11/26', pt: 'Trần Thu Hà', theo: 'Minh Quân, Lan Anh' }),
  moTa('Châu nói chuyện riêng và tự đổi chỗ trong giờ Writing. Đã chuyển chỗ, HV ký cam kết.'),
  khoiVp(dauXl('WL1', 'Trần Thu Hà · 26/11/26', nutLan('Thu hồi…')), [{ ...VP_KL, sua: true }], tep(['cam-ket-25-11.pdf'])),
  T3('xong', true, '27/11/26', 'WL1', '25/11/26', '26/11/26', 'Đã gọi bố. Gia đình đồng ý đổi chỗ, nhắc HV giữ cam kết, hẹn xem lại sau hai tuần.'), VIEC_CON, binhLuan(),
  nhatKy([['27/11/26 18:30', 'Vũ Thanh Mai', 'Trao đổi với PH · Hoàn thành'], ['26/11/26 20:15', 'Trần Thu Hà', 'Đã thực hiện · 26/11/26'], ['26/11/26 20:10', 'Trần Thu Hà', 'Xử lý · WL1']], true)] });
const e2 = () => moLanXuLy({ them: { ngay: '18/12/26', vd: vanDe('Chờ Head duyệt · 1', [['17/12', 'Bỏ ra ngoài giữa giờ']]), xl: daXuLy('Đình chỉ', 'Trần Thu Hà'), buoc: buoc('xxdc', 'Head duyệt', HEAD), han: '23/12/26' }, bac: 'Đình chỉ', manh: [kgv({ pt: 'Trần Thu Hà', theo: 'Minh Quân, Lan Anh' }),
  moTa('Châu tự ý bỏ ra ngoài giữa giờ, hai ngày sau RP4+M. Đề nghị đình chỉ 1 buổi, PH ký cam kết trước khi học lại.'),
  khoiVp(`<h4 class="m-0 flex items-center gap-1.5 text-sm font-semibold">Đề xuất${so(1)}</h4><span class="ml-auto flex items-center gap-2 text-[13px] text-dim">${BAC('Đình chỉ')}<span><span class="font-semibold text-soon">Chờ Head duyệt</span> · gửi 18/12/26</span></span>${nutLan('Rút đề xuất')}`, [{ ngay: '17/12/26', ten: 'Kỷ luật lớp học — Bỏ ra ngoài giữa giờ', gv: 'Đặng Minh Quân', sua: true }], tep()),
  tuyen('2/4', [{ tt: 'xong', ten: 'GV ghi 1 vi phạm', ng: 'Đặng Minh Quân', ngay: '17/12/26', mo: 'nd' }, { tt: 'xong', ten: 'Ghi nhận / Xử lý', ng: 'Bạn', ct: 'đề xuất Đình chỉ', ngay: '18/12/26', nay: true }, { tt: 'dang', ten: 'Head duyệt', ng: HEAD, ngay: '<span class="sr-only">hạn </span>23/12/26', mo: 'viec' }, { tt: 'cho', ten: 'TVV trao đổi với PH', ng: 'Vũ Thanh Mai', mo: 'nd' }]),
  VIEC_CON, binhLuan(), nhatKy([['18/12/26 20:40', 'Trần Thu Hà', 'Gửi Head duyệt · Đình chỉ']])] });
const E3_MANH = (nhanNut, dau, xem, thuHoi, lyDo) => [kgv({ ht: 'xem-xong', con: 'còn 3 việc con', pt: 'Trần Thu Hà', theo: 'Minh Quân, Lan Anh', sua: !xem }), moTa(MT_1512, { sua: !xem }),
  khoiVp(dauXl('RP4+M', dau, nhanNut) + (lyDo ? `<p class="m-0 w-full text-[13px] text-dim">Lý do: <span class="text-slate-200">${lyDo}</span></p>` : ''), [{ ...VP_1412, sua: !xem }], xem ? '' : tep()), VP_HOP('xuly', xem ? 'khac' : 'gvcn', {}, thuHoi), xem ? '' : VIEC_CON, binhLuan()];
const e3 = () => moLanXuLy({ bac: 'RP4+M', ngay: '15/12/26', manh: [...E3_MANH(nutLan('Thu hồi…'), 'Trần Thu Hà · 15/12/26'), nhatKy([['15/12/26 21:05', 'Trần Thu Hà', 'Xử lý · RP4+M']])] });
const e4 = () => moLanXuLy({ lan: { vd: vanDe('Chờ duyệt thu hồi · 1', [['14/12', 'Dùng điện thoại', '', true]]), buoc: buoc('xxdddd', 'Thu hồi · Head duyệt', HEAD, '+3 bước'), han: '23/12/26', gan: false }, bac: 'RP4+M', ngay: '15/12/26', manh: [...E3_MANH(nutLan('Rút yêu cầu thu hồi'), '<span><span class="font-semibold text-soon">Chờ Head duyệt thu hồi</span> · gửi 18/12/26</span>', false, true, LY_DO_TH), nhatKy([['18/12/26 20:10', 'Trần Thu Hà', `Xin thu hồi · «${LY_DO_TH}»`], ['15/12/26 21:05', 'Trần Thu Hà', 'Xử lý · RP4+M']], true)] });
function e5() {
  const b = boDemo(nen('hv-gvbm')), hop = $('[role="dialog"]', nen('hv-xuly')), d = document.importNode(hop, true);
  hop.style.top = '56px'; d.style.top = '56px';
  $$('[role="dialog"]', b).forEach((x) => x.remove());
  if ($('section[aria-label="Ý thức đang chờ"]', b)) { tabCon(b, 'vp', dem(4, 'soon'), dem(2)); capBac(b); dangCho(b, { dong: CHO('gv') }); lichSu(b, LS_CHAU); }
  b.append(d);
  const p = panel(b);
  dauPanel(p, { h2: 'Xử lý · <a class="text-inherit no-underline hover:underline" href="#">Phạm Minh Châu</a>', dong2: ['CP FT 116', 'RP4+M', '15/12/26'] });
  than(p, [...E3_MANH('', 'Trần Thu Hà · 15/12/26', true), nhatKy([['15/12/26 21:05', 'Trần Thu Hà', 'Xử lý · RP4+M']])]); chan(p, chiXem('Trần Thu Hà, Head hoặc QT'));
  return b;
}

/* ---------- phần F ---------- */
function ghi({ trang = 'hv-ghi', nhieu = false, nhac = false, nuts }) {
  const nguon = boDemo(nen('hv-ghi'));
  let b;
  if (trang === 'hv-ghi') b = hvVpTrang(nguon); else {
    b = trang === 'lop-ythuc' ? d6() : boDemo(nen(trang)); $$('[role="dialog"]', b).forEach((x) => x.remove());
    if ($('section[aria-label="Ý thức đang chờ"]', b)) { tabCon(b, 'vp', dem(4, 'soon'), dem(2)); capBac(b); dangCho(b, { dong: CHO('gv') }); lichSu(b, LS_CHAU); }
    b.append(document.importNode($('[role="dialog"]', nguon), true));
  }
  const p = panel(b), f = $('fieldset', p);
  if (nhieu) {
    $('p', $('header', p)).innerHTML = '<span class="flex min-w-0 items-center"><span aria-hidden="true" class="w-5 flex-none text-center text-faint">·</span><span class="min-w-0">CP FT 116</span></span>';
    f.insertAdjacentHTML('afterbegin', `<div class="block min-w-0" role="group" aria-label="Học viên"><span class="mb-1 flex items-baseline gap-2 text-[12px] font-medium text-slate-200"><span class="min-w-0 flex-1">Học viên${sao}</span></span><div class="hv-chon">${['Phạm Minh Châu', 'Dương Văn Loan', 'Kiều Đức Trí'].map((x) => `<span>${x}<button type="button" aria-label="Bỏ ${x}">✕</button></span>`).join('')}<button type="button" class="btn btn-sm" style="width:auto;height:36px;border:1px dashed var(--line-strong);border-radius:8px;padding:0 12px;font-size:14px">+ Học viên</button></div></div>`);
  }
  const loai = $$('[aria-label="Loại ghi"] button', p);
  if (nhac) { const [a, z] = loai, c = a.className; a.className = z.className; z.className = c; a.setAttribute('aria-pressed', 'false'); z.setAttribute('aria-pressed', 'true'); $$('.flex-1', f).forEach((x) => { if (x.firstChild?.nodeValue?.trim() === 'Vi phạm') x.firstChild.nodeValue = 'Nhắc nhở'; }); }
  const bat = (t) => $$('button[aria-pressed]', f).filter((x) => x.textContent.trim() === t).forEach((x) => x.setAttribute('aria-pressed', 'true'));
  bat(nhac ? 'Thái độ / hành vi' : 'BTVN');
  if (!nhac) bat('Reading');
  $('input[maxlength="60"]', f).setAttribute('value', nhac ? 'Ngủ gật trong giờ' : 'Không nộp BTVN Reading W3 DEC');
  const o = $('.vb-soan-o', f); o.classList.remove('trong'); o.textContent = nhac ? 'Đã nhắc riêng cuối giờ.' : 'Thiếu cả 2 passage, hẹn nộp bù T2.';
  if (nhac) $$('button', f).filter((x) => x.textContent.trim() === '+ Thêm vi phạm').forEach((x) => { x.textContent = '+ Thêm nhắc nhở'; });
  chan(p, nuts);
  return b;
}
function hvVpTrang(b, dong = CHO('gvcn')) { tabCon(b, 'vp', dem(4, 'soon'), dem(2)); capBac(b); dangCho(b, { dong }); lichSu(b, LS_CHAU); return b; }
const CHINH = (t) => `<button type="button" class="btn btn-primary">${t}</button>`, THUONG = (t) => `<button type="button" class="btn">${t}</button>`;
const f1 = () => ghi({ nuts: [N.dan, N.dong, THUONG('Lưu và xử lý'), CHINH('Lưu vi phạm')] });
const f2 = () => ghi({ trang: 'lop-ythuc', nhieu: true, nuts: [N.dan, N.dong, CHINH('Lưu vi phạm')] });
const f3 = () => ghi({ trang: 'hv-gvbm', nuts: [N.dan, N.dong, CHINH('Lưu vi phạm')] });
const f4 = () => ghi({ nhac: true, nuts: [N.dan, N.dong, CHINH('Lưu nhắc nhở')] });
/* Tên người theo dõi: một cách gọi ở mọi khung. */
const ten2 = (p) => $$('.kgv-theo b', p).forEach((x) => { x.textContent = 'Minh Quân, Lan Anh'; });
function f5() {
  const b = boDemo(nen('hv-xuly')), p = panel(b);
  const cho = CHO('gvcn'); cho[0].vd = vanDe('Chưa xử lý · 2', [['16/12', 'Nộp thiếu BTVN', 'W2'], ['19/12', 'Không nộp BTVN', 'R']], true); cho[0].ngay = '19/12/26';
  hvVpTrang(b, cho);
  $$('[title="vi phạm (1)"]', b).forEach((x) => { x.title = x.textContent = 'vi phạm (2)'; });
  $('h2', p).firstChild.nodeValue = 'Xử lý · ';
  $$('button', p).filter((x) => x.textContent.startsWith('Lịch sử')).forEach((x) => { $('span', x).textContent = LS_CHAU.length; });
  ten2(p);
  const vp = $('section[aria-label="Vi phạm"]', p), ds = $('#o-vi-pham', vp);
  $('h4 span', vp).textContent = 2;
  $('[aria-live]', vp).innerHTML = 'Đưa vào xử lý <b class="font-semibold text-slate-100 tabular-nums">4</b> / 4';
  ds.outerHTML = `${dsVp([{ ngay: '19/12/26', mon: 'R', ten: 'BTVN — Không nộp BTVN Reading W3 DEC', gv: 'Bạn', tich: true, moi: true }, { ngay: '16/12/26', mon: 'W2', ten: 'BTVN — Nộp thiếu BTVN W1 DEC', gv: 'Đặng Minh Quân', tich: true }])}
    <h4 class="m-0 mt-1 flex items-center gap-1.5 text-sm font-semibold">Đã ghi nhận, nhắc nhở${so(2)}</h4>
    ${dsVp([{ ngay: '12/12/26', ten: 'Chuyên cần — Đi trễ 20 phút', gv: 'Ghi nhận · Trần Thu Hà', tich: true }, { ngay: '09/12/26', ten: 'Thái độ / hành vi — Không làm việc nhóm', gv: 'Nhắc nhở · Đặng Minh Quân', tich: true }])}`;
  $('.vb-nd', p).innerHTML = '<b>Phạm Minh Châu</b> đang ở <b>RP4+M</b>. 2 vi phạm chờ GVCN quyết · nếu xử lý: <b>RP5</b>.';
  $$('.tb-ten', p).forEach((x) => { x.innerHTML = x.innerHTML.replace('GV ghi 1 vi phạm', 'GV ghi 2 vi phạm'); });
  $('.tb .tb-ng', p).textContent = '2 GV'; $('.tb .tb-ngay', p).textContent = '19/12/26';
  $$('.vb-soan-o', p).forEach((x) => { const g = x.getAttribute('data-goi-y'); if (g) x.setAttribute('data-goi-y', g.replace('Nộp thiếu BTVN W1 DEC', '4 vi phạm')); });
  const n = $$('footer .btn', p); n[1].textContent = 'Chỉ ghi nhận · 2 vi phạm'; n[2].textContent = 'Lưu xử lý · 4 vi phạm';
  /* Câu 2: bỏ ô Ngày + Người thực hiện, máy lấy ngày lưu và người lưu. */
  $$('span, label', vp).find((x) => x.textContent.trim().startsWith('Người thực hiện')).closest('.grid').remove();
  /* Câu 6: một tên cho chữ GVCN viết — đây là thứ TVV đọc cho PH (khối "Nội dung báo PH", mô tả lần xử lý). */
  $$('span', vp).filter((x) => x.childNodes.length === 1 && x.textContent.trim() === 'Ghi chú xử lý').forEach((x) => { x.textContent = 'Mô tả cho TVV'; });
  $$('[aria-label="Ghi chú xử lý"]', vp).forEach((x) => x.setAttribute('aria-label', 'Mô tả cho TVV'));
  return toast(b, 'Đã lưu vi phạm');
}

/* ---------- mục lục ---------- */
const KHUNG = {
  c1: { ten: 'Việc chính SOS', vai: 'TVV Vũ Thanh Mai mở từ việc con. Thông tin chung nằm ở đây.', ve: c1 },
  c2: { ten: 'Việc con TVV · đang làm', vai: 'TVV Vũ Thanh Mai. Lịch họp là một dòng chỉ đọc.', ve: c2 },
  c3: { ten: 'Việc con Xếp lịch họp · đang làm', vai: 'BPXL Bùi Thị Ngân.', ve: c3 },
  c4: { ten: 'Việc con ghi kết quả họp · đã xong', vai: 'GĐCN/CX Hoàng Lan Anh. Kết quả vẫn bấm vào sửa được.', ve: c4 },
  c5: { ten: 'Việc con TVV · đã xong, người khác xem', vai: 'GVCN Đỗ Quỳnh Như bấm từ Tuyến.', ve: c5 },
  c6: { ten: 'Việc con vi phạm · đang làm', vai: 'TVV Vũ Thanh Mai, lần xử lý RP2.', ve: c6 },
  c7: { ten: 'Việc con vi phạm có Meeting · lịch họp chưa xếp', vai: 'TVV Vũ Thanh Mai, lần xử lý RP4+M (N282).', ve: c7 },
  c8: { ten: 'Việc con vi phạm · bấm Hoàn thành khi chưa ghi Kết quả', vai: 'TVV Vũ Thanh Mai.', ve: c8 },
  c9: { ten: 'Việc con vi phạm · vừa xong', vai: 'TVV Vũ Thanh Mai. Hoàn tác được, Kết quả vẫn sửa được.', ve: c9 },
  c10: { ten: 'Việc con vi phạm · khoá khi đang xin thu hồi', vai: 'TVV Vũ Thanh Mai. BPXL, GĐCN/CX cũng khoá như vậy.', ve: c10 },
  c11: { ten: 'Đã ghi Kết quả, bấm Lưu · hỏi Hoàn thành luôn', vai: 'TVV Vũ Thanh Mai. Enter là Hoàn thành.', ve: c11 },
  c12: { ten: 'Việc con vi phạm · TVV bấm Trả lại', vai: 'TVV Vũ Thanh Mai, ngay tại dòng vi phạm.', ve: c12 },
  c13: { ten: 'Việc con vi phạm · đã trả lại, chờ GV sửa', vai: 'TVV Vũ Thanh Mai. Rút được, hạn báo PH tạm dừng.', ve: c13 },
  d1: { ten: 'Hồ sơ HV · Vi phạm / Nhắc nhở', vai: 'GVCN Trần Thu Hà. Bốn loại đang chờ.', ve: d1, cao: 1200 },
  d2: { ten: 'Hồ sơ HV · Tình hình học tập', vai: 'GVCN Trần Thu Hà.', ve: d2, cao: 1000 },
  d3: { ten: 'Hồ sơ HV · không có vi phạm đang chờ', vai: 'Head Phan Đức Huy.', ve: d3, cao: 1000 },
  d4: { ten: 'Hồ sơ HV · việc báo PH của bạn', vai: 'TVV Vũ Thanh Mai.', ve: d4, cao: 1200 },
  d5: { ten: 'Hồ sơ HV · người không xem Ý thức', vai: 'BPXL Bùi Thị Ngân. Thấy việc Xếp lịch họp của mình, không thấy Ý thức.', ve: d5 },
  d6: { ten: 'Hồ sơ lớp · Vi phạm / Nhắc nhở', vai: 'GVCN Trần Thu Hà.', ve: d6, cao: 1200 },
  e1: { ten: 'Lần xử lý · đã xong', vai: 'GVCN bấm dòng 26/11 ở Lịch sử. "Đã thực hiện" cũ nằm ở Nhật ký.', ve: e1, cao: 1100 },
  e2: { ten: 'Lần xử lý · chờ Head duyệt', vai: 'GVCN Trần Thu Hà, rút đề xuất được.', ve: e2, cao: 1100 },
  e3: { ten: 'Lần xử lý · chờ báo PH và họp', vai: 'GVCN Trần Thu Hà, RP4+M (N282).', ve: e3, cao: 1100 },
  e4: { ten: 'Lần xử lý · đang xin thu hồi', vai: 'GVCN Trần Thu Hà.', ve: e4, cao: 1100 },
  e5: { ten: 'Lần xử lý · chỉ xem', vai: 'GV bộ môn Lê Minh Khoa. Không có "+ Việc con" vì không giữ việc.', ve: e5, cao: 1100 },
  f1: { ten: 'GVCN ghi cho 1 HV · có "Lưu và xử lý"', vai: 'GVCN Trần Thu Hà.', ve: f1 },
  f2: { ten: 'GVCN ghi cho nhiều HV · không có nút', vai: 'GVCN Trần Thu Hà, từ hồ sơ lớp.', ve: f2 },
  f3: { ten: 'GV khác ghi · không có nút', vai: 'GV bộ môn Lê Minh Khoa.', ve: f3 },
  f4: { ten: 'Chỉ nhắc nhở · không có nút', vai: 'GVCN Trần Thu Hà.', ve: f4 },
  f5: { ten: 'Sau khi bấm "Lưu và xử lý"', vai: 'GVCN Trần Thu Hà, cùng panel đổi nội dung.', ve: f5, cao: 1200 },
};
/* Ba ý chủ SP duyệt 20/12 (soát unslop) + chỗ tương tự; CSS ở cuối v44.css. */
function gon(b) {
  // Điểm trắng, đỏ chỉ ở phần lệch.
  $$('.text-kq-duoi', b).forEach((x) => {
    const so = x.parentElement.getAttribute('aria-label')?.match(/([\d.]+) — Dưới kỳ vọng ([\d.]+)/);
    if (so) x.insertAdjacentHTML('afterend', `<span class="lech">−${(so[2] - so[1]).toFixed(1)}</span>`);
  });
  $$('.nut-ls', b).forEach((x) => x.parentElement.parentElement.classList.add('cot-hv'));
  // Chân panel và đầu trang: nút cùng hàng cùng cỡ.
  $$('button', b).filter((x) => x.textContent.trim() === 'Đóng' || x.textContent.trim() === 'Thôi')
    .forEach((x) => x.parentElement.classList.add('chan-nut'));
}

function ve() {
  const k = new URLSearchParams(location.search).get('k') || 'c1', f = KHUNG[k];
  document.title = `${k.toUpperCase()} · ${f.ten}`;
  document.body.replaceChildren(...document.importNode(f.ve(), true).childNodes);
  gon(document.body);
  document.addEventListener('click', (e) => { if (e.target.closest('a[href]')) e.preventDefault(); });
}
