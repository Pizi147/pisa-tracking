/* v40-c · CHUÔNG — 3 tab + đánh dấu + số tab trình duyệt (đặc tả mục 7). Nền = hộp chuông web hiện tại (HopChuong.tsx ⇄ khuôn nhac-viec 12/12:
   đầu "Thông báo" + số chưa đọc + Đã xem hết + ✕ · nhóm theo ngày · một tin = loại · ai … giờ / việc / HV · lớp · hạn · ✓ đã xem · chân "Xem tất cả ›" · gợi ý bật đẩy).
   MỚI: hộp 480 · 3 tab · nút đánh dấu mỗi tin · số "(n)" tab trình duyệt + số trên chuông = tin mới từ lần mở chuông trước. Người xem: Admin Vũ Thanh Hương. */

const LOAI40 = {
  bc: ['Báo cáo PH', 'i-bc', ''],
  moi: ['Việc mới', 'i-viec', ''],
  tag: ['Nhắc tên bạn', 'i-tag', ''],
  binh: ['Bình luận', 'i-binh', ''],
  xong: ['Đã xong', 'i-check', 'ok'],
  doi: ['Đổi hạn', 'i-cal', ''],
  duyet: ['Được duyệt', 'i-check', 'ok'],
};
/* n = nhóm ngày · chua = chưa đọc · moi = đến sau lần mở chuông trước · td = thuộc "Đang theo dõi" (việc mình giao / theo dõi) · dd = đã đánh dấu */
const TIN = [
  { l: 'bc', g: '07:00', n: 'hn', chua: 1, moi: 1, v: 'Báo cáo tháng · Tháng 12: 5 lớp chưa đủ', p: ['MB FT 101', 'MB FT 105', 'MB PET 3', '+2 lớp'] },
  { l: 'bc', g: '07:00', n: 'hn', chua: 1, moi: 1, v: 'Báo cáo tuần · W3 DEC: 1 lớp chưa đủ', p: ['MB FT 113'] },
  { l: 'binh', g: '09:42', n: 'hn', chua: 1, moi: 1, td: 1, ai: 'Lê Minh Khoa', v: 'Gọi PH xác nhận lịch MT3', p: ['“Chiều nay em gọi, báo lại chị”'] },
  { l: 'moi', g: '08:15', n: 'hn', chua: 1, moi: 1, v: 'Xếp lịch Progress', p: ['MB FOU 21', 'Cả lớp'], han: '08/01/2027' },
  { l: 'xong', g: '08:05', n: 'hn', chua: 1, moi: 1, td: 1, ai: 'Trần Ngọc Hà', v: 'Nhập điểm MT3 cho HV mới', p: ['MB FT 101', '2 HV'] },
  { l: 'tag', g: '16:30', n: 'hq', dd: 1, ai: 'Phan Mai Anh', v: 'Bổ sung hồ sơ', p: ['Tô Ngọc Hân', 'MB FT 101'] },
  { l: 'doi', g: '11:10', n: 'hq', td: 1, ai: 'Ngô Bảo Nam', v: 'Chấm bài Final', p: ['MB FOU 12', '→ 06/01'] },
  { l: 'duyet', g: '15:20', n: 'tr', ngay: '31/12', ai: 'Nguyễn Khánh Vy', v: 'Dời lịch MT3', p: ['MB FT 102', '→ W2 JAN'] },
  { l: 'bc', g: '07:00', n: 'tr', ngay: '28/12', dd: 1, v: 'Báo cáo Final · W4 DEC: đủ 3 / 3 lớp', p: ['MB FOU 11', 'MB Pre FOU 02', 'MB FOU 14'] },
  { l: 'binh', g: '10:05', n: 'tr', ngay: '27/12', td: 1, ai: 'Võ Mỹ Duyên', v: 'Gửi PH lịch nghỉ Tết', p: ['“Em gửi rồi ạ”'] },
];
const NHOM40 = { hn: 'Hôm nay · 04/01', hq: 'Hôm qua · 03/01', tr: 'Trước đó' };
const TAB40 = [['tat', 'Tất cả'], ['td', 'Đang theo dõi'], ['dd', 'Đã đánh dấu']];

function dongTin40(x, o = {}) {
  const [ten, icId, cls] = LOAI40[x.l];
  const chua = !o.daXemHet && x.chua;
  const dd = x.dd || o.ddThem === x;
  const gio = x.ngay ? `${x.ngay} · ${x.g}` : x.g;
  return `<li class="tb-dong${chua ? ' chua' : ''}" tabindex="0"><span class="c" aria-hidden="true"></span>
    <div class="tb-than"><div class="tb-tren"><span class="tb-loai ${cls}">${ic(icId)}${ten}</span>${x.ai ? `<span class="tb-ai">${x.ai}</span>` : ''}${chua ? '<span class="sr">chưa đọc</span>' : ''}<time>${gio}</time></div>
    <div class="tb-nd"><div class="tb-v"><b>${x.v}</b></div><div class="tb-p">${x.p.map((s) => f(s)).join('')}${x.han ? f(han(x.han)) : ''}</div></div></div>
    <span class="tb-nut"><button type="button" class="vuong xem" aria-label="Đánh dấu đã xem">${ic('i-check')}</button><button type="button" class="vuong dd" aria-pressed="${!!dd}" aria-label="${dd ? 'Bỏ đánh dấu' : 'Đánh dấu'}">${ic('i-dd')}${o.goiY === x ? '<span class="goi-y-dd" role="tooltip">Đánh dấu</span>' : ''}</button></span></li>`;
}

/* o: { tab, tatCa, daXemHet, rongDd, goiY (tin đang rê nút đánh dấu) } */
function hopChuong40(o = {}) {
  const tab = o.tab ?? 'tat';
  const loc = { tat: () => true, td: (x) => x.td, dd: (x) => x.dd }[tab];
  const ds = o.rongDd && tab === 'dd' ? [] : TIN.filter(loc);
  const chuaDoc = o.daXemHet ? 0 : TIN.filter((x) => x.chua).length;
  const chuaTd = o.daXemHet ? 0 : TIN.filter((x) => x.chua && x.td).length;
  const tabs = `<div class="tabs" role="tablist">${TAB40.map(([k, t]) => `<button type="button" class="tab" role="tab" aria-selected="${k === tab}">${t}${k === 'td' && chuaTd ? `<span class="bd" aria-label="${chuaTd} chưa đọc">${chuaTd}</span>` : ''}</button>`).join('')}</div>`;
  const gom = {};
  const hien = o.tatCa || tab !== 'tat' ? ds : ds.slice(0, 6);
  hien.forEach((x) => (gom[x.n] ??= []).push(x));
  const than = !ds.length
    ? (tab === 'dd'
      ? `<div class="tb-rong-dd">${ic('i-dd')}<b>Chưa đánh dấu tin nào</b><p>Bấm ${ic('i-dd', 'ic nho')} ở một tin để giữ lại xem sau. Tin đã đánh dấu không bị dọn.</p></div>`
      : `<div class="nv-rong">${ic('i-check')}<b>Chưa có tin</b></div>`)
    : `<ul class="tb-ds">${Object.keys(NHOM40).filter((k) => gom[k]).map((k) => `<li class="tb-nhom" role="presentation"><b>${NHOM40[k].split(' · ')[0]}</b>${NHOM40[k].includes('·') ? ` · ${NHOM40[k].split(' · ')[1]}` : ''}</li>${gom[k].map((x) => dongTin40(x, o)).join('')}`).join('')}</ul>`;
  const dem = chuaDoc ? `<span class="bd so xanh" aria-label="${chuaDoc} chưa đọc">${chuaDoc}</span>` : '';
  const phai = `<span class="phai">${chuaDoc ? '<button type="button" class="nut nut-ma nut-nho">Đã xem hết</button>' : ''}<button type="button" class="vuong" aria-label="Đóng">${ic('i-x')}</button></span>`;
  const dau = o.tatCa
    ? `<div class="tb-dau"><button type="button" class="vuong quay" aria-label="Về thông báo mới">${ic('i-lui')}</button><h2>Tất cả thông báo</h2>${dem}${phai}</div>`
    : `<div class="tb-dau"><h2>Thông báo</h2>${dem}${phai}</div>`;
  const conLai = ds.length - hien.length;
  const chan = o.tatCa || !ds.length ? '' : `<div class="tb-chan"><span class="lb">${conLai > 0 ? `+${conLai} tin cũ` : ''}</span><button type="button" class="nut nut-ma">Xem tất cả ${ic('i-chev')}</button></div>`;
  return `<div class="tb-hop${o.tatCa ? ' tat-ca' : ' gon'}" role="dialog" aria-label="Thông báo">${dau}${tabs}${than}${chan}</div>`;
}

const SO_MOI = TIN.filter((x) => x.moi).length; // 5 tin đến sau lần mở chuông trước
const nenC = (o = {}) => ttB({ chuong: o.moi ? SO_MOI : 0, moChuong: o.mo }) + trangCvAd() + nutNv();
const nenCdt = (o = {}) => thanhTrenDt({ chuong: o.moi ? SO_MOI : 0, moChuong: o.mo }) + (o.mo ? '' : trangCvAd({ dt: 1 }) + navDuoiB());
const voTab = (n, html, dt) => `<div class="khung-bo">${tabTr(n, 'Công việc · PISA Tracking', dt)}${html}</div>`;

MK.push(
  { id: 'c1', p: 'c', n: '1440', t: 'C1 · Trước khi mở — tab "(5)", chuông 5', k: () => voTab(SO_MOI, `<div class="man">${nenC({ moi: 1 })}</div>`), g: `<p><b>Số "(n)" trên tab trình duyệt = số trên chuông = tin mới từ lần mở chuông trước</b> (5 tin đến sau 07:00).</p>
    <ul><li>Việc không ảnh hưởng số này — nút Nhắc việc góc trái giữ số của nó (5).</li><li>Số đỏ cạnh "Công việc" ở menu = việc quá hạn, không đổi.</li></ul>` },
  { id: 'c2', p: 'c', n: '1440', t: 'C2 · Mở chuông — số về 0, tin chưa đọc vẫn sáng', k: () => voTab(0, `<div class="man">${nenC({ mo: 1 })}${hopChuong40({ goiY: TIN[0] })}</div>`), g: `<p>Mở chuông → số tab + số chuông về 0 (ghi giờ mở, một câu). Tin chưa bấm vẫn <b>nền sáng + chấm</b> tới khi bấm tin / ✓ / "Đã xem hết"; số "4" đầu hộp = chưa đọc (như nay).</p>
    <ul><li>Hộp rộng 480. Hàng <b>3 tab</b>: Tất cả · Đang theo dõi (số chưa đọc) · Đã đánh dấu.</li>
    <li>Mỗi tin: ✓ đã xem (chỉ tin chưa đọc) + <b>nút đánh dấu</b>; rê → gợi ý "Đánh dấu". Tin đã đánh dấu: biểu tượng đặc, bấm lại bỏ.</li>
    <li>Tin "Báo cáo PH" sáng 07:00 = tin gộp của đợt (b).</li></ul>` },
  { id: 'c3', p: 'c', n: '1440', t: 'C3 · Tab Đang theo dõi', k: () => voTab(0, `<div class="man">${nenC({ mo: 1 })}${hopChuong40({ tab: 'td' })}</div>`), g: `<p>Tin về việc mình <b>đã giao / đang theo dõi</b>: bình luận, đã xong, đổi hạn. Không cắt 6 tin.</p><p><span class="xm">XM</span>Phân loại từng chỗ gửi tin vào "Đang theo dõi" — xem ghi chú [XM-C1].</p>` },
  { id: 'c4', p: 'c', n: '1440', t: 'C4 · Tab Đã đánh dấu', k: () => voTab(0, `<div class="man">${nenC({ mo: 1 })}${hopChuong40({ tab: 'dd' })}</div>`), g: '<p>Tin đã đánh dấu, mới nhất trước; không bị dọn tin cũ. Bỏ đánh dấu → tin rời tab (giữ trong Tất cả).</p>' },
  { id: 'c5', p: 'c', n: '1440', t: 'C5 · Đã đánh dấu — rỗng', k: () => voTab(0, `<div class="man">${nenC({ mo: 1 })}${hopChuong40({ tab: 'dd', rongDd: 1 })}</div>`), g: '<p>Rỗng nói cách dùng trong một câu.</p>' },
  { id: 'c6', p: 'c', n: '1440', t: 'C6 · Xem tất cả — cùng 3 tab', k: () => voTab(0, `<div class="man">${nenC({ mo: 1 })}${hopChuong40({ tatCa: 1 })}</div>`), g: '<p>"Xem tất cả ›" = cùng hộp, cao hết màn, đủ tin, cùng 3 tab (tab đang chọn giữ). ‹ về hộp gọn.</p>' },
  { id: 'c7', p: 'c', n: '1440', t: 'C7 · Đã xem hết', k: () => voTab(0, `<div class="man">${nenC({ mo: 1 })}${hopChuong40({ daXemHet: 1 })}</div>`), g: '<p>"Đã xem hết" → mọi tin nền thường, ✓ ẩn, nút đánh dấu còn. (Hoàn tác như nay.)</p>' },
  { id: 'mc1', p: 'c', n: '375', t: 'c375-1 · Trước khi mở', k: () => voTab(SO_MOI, `<div class="dt">${nenCdt({ moi: 1 })}</div>`, true), g: '<p>Tab "(5)" + số trên chuông.</p>' },
  { id: 'mc2', p: 'c', n: '375', t: 'c375-2 · Mở chuông', k: () => voTab(0, `<div class="dt">${nenCdt({ mo: 1 })}${hopChuong40()}</div>`, true), g: '<p>Toàn màn dưới thanh trên. 3 tab chia đều, cao 44; ✓ và đánh dấu xếp dọc, mỗi nút 44.</p>' },
  { id: 'mc3', p: 'c', n: '375', t: 'c375-3 · Đã đánh dấu rỗng', k: () => voTab(0, `<div class="dt">${nenCdt({ mo: 1 })}${hopChuong40({ tab: 'dd', rongDd: 1 })}</div>`, true), g: '<p>Như C5.</p>' },
);
