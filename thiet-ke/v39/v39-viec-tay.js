/* v39 · VIỆC TAY (overhaul phần A — luật N226, bản thiết kế docs/superpowers/specs/2026-12-15-overhaul-viec-tay/01-thiet-ke.md).
   Tạo việc = panel việc ở trạng thái NHÁP (cùng khối, cùng thứ tự như panel đã giao) · Giao việc → panel chuyển sang đã giao tại chỗ.
   Chạy SAU v30 → v34 → v35 → v38: dùng lại khung panel (.pn, .pn-dau, .kgv3, .vb, .hoi, toast, #noi), chỉ thay thân panel việc tay.
   Trạng thái riêng: S.vt = khoá trạng thái (VT_TT) · S.bl = khối bình luận v38. */

const VT_MAC = { vt: null, vtMay: null };
Object.assign(MAC_DINH, VT_MAC); Object.assign(S, VT_MAC);

/* ---------- dữ liệu (demo; hôm nay thứ Hai 30/11/2026) ---------- */
const ngn = (d) => (d ? fmt(d).replace(/\/20(\d\d)$/, '/$1') : ''); /* hạn dd/mm/yy (mockup nền đúng web) */
const THU = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
/* Hạng mục = mục chính thống (HANG_MUC_CV) + Vận hành; Loại việc = nhóm trong hạng mục (task_groups + hang_muc). "Khác" luôn có. */
const HM = [
  ['Vận hành', [['Vận hành', ['Cơ sở vật chất', 'Sự kiện', 'Hành chính', 'Tuyển sinh', 'Khác']], ['Báo cáo PH', ['Khác']]]],
  ['Ý thức & phối hợp', [['Vi phạm', ['Khác']], ['Phối hợp SOS', ['Khác']], ['Trao đổi với PH', ['Gọi PH', 'Khác']]]],
  ['Hồ sơ & lộ trình', [['Chuyển lớp', ['Khác']], ['Chốt lộ trình', ['Khác']], ['Thi thật', ['Đăng ký thi', 'Khác']], ['Bổ sung hồ sơ', ['Khác']]]],
  ['Chấm bài', [['Mock Test', ['Khác']], ['Progress / Final', ['Khác']], ['Checkpoint', ['Khác']], ['Speaking', ['Khác']]]],
  ['Case & phương án', [['Mô tả Case', ['Khác']], ['Phương án', ['Khác']], ['Kết quả PA', ['Khác']]]],
];
if (typeof BL === 'object') BL.vt = [{ id: 61, ai: 'trang', luc: 'Hôm nay 09:10', nd: '<p>Phòng 203 tối nay có lớp bù tới 18:00 — em kiểm tra phòng đó sau ca nhé chị.</p>', con: [] }];
const lvCua = (hm) => HM.flatMap(([, ds]) => ds).find(([t]) => t === hm)[1];
const GOC = {
  ten: 'Kiểm tra phòng học trước ca tối', giao: 'vy', giu: 'trang', theo: ['vy', 'tam'], han: '2026-12-01', khan: 1, hm: 'Vận hành', lv: 'Cơ sở vật chất',
  moTa: '<p>Trước <b>17:30</b>: bật điều hoà, thử loa và máy chiếu phòng 201 – 204.</p><ul><li>Phòng nào hỏng: ghi số phòng vào Kết quả, báo anh Tâm.</li></ul>',
  tep: [['checklist-phong-hoc.pdf', '120 KB']], lq: ['MB FT 101', 'MB FT 102'], lap: [0, 2, 4],
  con: [
    { ten: 'Thử loa phòng thi Listening', giu: 'phong', han: '2026-11-30', theo: [] },
    { ten: 'Ghi số máy chiếu cần sửa', giu: 'trang', han: '2026-11-30', theo: ['tam'], xong: 1 },
  ],
};
const TRONG = { ten: '', giao: null, giu: null, theo: [], han: null, khan: 0, hm: 'Vận hành', lv: 'Khác', moTa: '', tep: [], lq: [], lap: null, con: [] };
const VT_DONG = { id: 'vt1', ma: 'V9', n: 'vanhanh', m: 'Cơ sở vật chất', lop: '', hv: 'Kiểm tra phòng học trước ca tối', ct: 'Hằng tuần T2 · T4 · T6 · 2 việc con', giu: 'trang', han: '2026-12-01', pn: 'tay', giao: 'vy', khan: 1 };
const DN = { han: '2026-12-02', ly: 'Thứ Ba phòng 203 có lớp bù tới 18:00, em kiểm tra sau ca.' };
/* khoá trạng thái → cách vẽ. che: nhap | giao · noi: popover mở sẵn · toast · loi · bam (đã bấm Giao việc khi thiếu ô) */
const VT_TT = {
  trong: { che: 'nhap', d: TRONG },
  du: { che: 'nhap', d: GOC, moMoTa: 1 },
  con: { che: 'nhap', d: GOC, mo: 0 },
  giao: { che: 'giao', d: GOC, toast: 'giao' },
  menu: { che: 'giao', d: GOC, noi: 'menu' },
  lam: { che: 'giao', d: GOC, noi: 'de-nghi' },
  'lam-cho': { che: 'giao', d: { ...GOC, dn: DN } },
  duyet: { che: 'giao', d: { ...GOC, dn: DN } },
  chip: { che: 'giao', d: GOC, noi: 'chip' },
  'chip-xong': { che: 'giao', d: { ...GOC, lv: 'Hành chính' }, toast: 'chip' },
  sao: { che: 'nhap', d: { ...GOC, ten: GOC.ten + ' (bản sao)', con: GOC.con.map((c) => ({ ...c, xong: 0 })) }, sao: 1 },
  dung: { che: 'giao', d: GOC, dung: 1 },
  thieu: { che: 'nhap', d: { ...TRONG, ten: 'Gửi lịch thi tháng 12 cho PH lớp FT', giu: 'mai' }, bam: 1 },
  mang: { che: 'nhap', d: GOC, loi: 'mang' },
};

/* ---------- mảnh nhỏ ---------- */
const tenTheo = (ds) => (ds.length ? ds.map((k) => (k === toi() ? 'Bạn' : tenNgan(k))).join(', ') : '');
const oNgayVt = (d, ten, loi) => `<span class="o ngay vt-ngay ${loi ? 'loi' : ''}"><input placeholder="dd/mm/yy" inputmode="numeric" value="${ngn(d)}" aria-label="${ten}"${loi ? ' aria-invalid="true" aria-describedby="vt-loi-han"' : ''}><button type="button" class="vuong" data-a="lich" aria-label="Mở lịch">${ic('cal')}</button></span>`;
const nutNguoi = (k, ten, loi, sua = true) => (sua ? `<button type="button" class="o-bam vt-ng ${k ? '' : 'trong'} ${loi ? 'loi' : ''}" data-a="toast" data-t="Mở ô tìm người (người có vai ở chi nhánh của bạn)" aria-haspopup="dialog" aria-label="${ten}: ${k ? NG[k].ten : 'chưa chọn'}">${k ? `<b>${k === toi() ? 'Bạn' : NG[k].ten}</b>` : 'Chọn người'}${chev('xo')}</button>` : `<span class="o-bam khoa"><b>${NG[k].ten}</b></span>`);
const CMD_VT = [['bold', 'Đậm', '<b>B</b>'], ['italic', 'Nghiêng', '<i>I</i>'], ['underline', 'Gạch chân', '<u>U</u>'], ['insertUnorderedList', 'Danh sách', ic('list')], ['createLink', 'Liên kết', ic('link')]];
/* Mô tả: trống = một dòng mờ "Thêm mô tả…", bấm là gõ (không mục ⋯ "Thêm mô tả"); 📎 đính tệp nằm trên thanh định dạng (bỏ ô Tệp riêng) */
function moTa(ten, html, mo, sua, tep = [], trong = 'Thêm mô tả…') {
  const nd = html ? `<div class="vb-nd ${sua ? 'bam' : ''}" ${sua ? 'tabindex="0"' : ''}${mo ? ' contenteditable="true" role="textbox" aria-multiline="true" aria-label="' + ten + '"' : ''}>${html}</div>` : `<div class="vb-nd trong vt-mot ${sua ? 'bam' : ''}" ${sua ? 'tabindex="0"' : ''} aria-label="${ten}">${trong}</div>`;
  const tepHtml = tep.length ? `<div class="vt-tep">${tep.map(([t, c]) => `<span class="vt-the tep"><a href="#" data-a="toast" data-t="Tải ${t}">${ic('tep')}${t}</a><small>${c}</small>${sua ? `<button type="button" class="vuong" data-a="toast" data-t="Đã gỡ tệp · Hoàn tác" aria-label="Gỡ tệp ${t}">${ic('x')}</button>` : ''}</span>`).join('')}</div>` : '';
  return `<div class="vb ${mo ? 'sua' : ''}" data-vb><div class="vb-dau"><h4 class="muc-h">${ten}</h4></div>${nd}
  <div class="vb-thanh" role="toolbar" aria-label="Định dạng">${CMD_VT.map(([c, t, h]) => `<button type="button" data-cmd="${c}" aria-label="${t}" title="${t}">${h}</button>`).join('')}<i class="vt-gach" aria-hidden="true"></i><button type="button" data-a="toast" data-t="Mở hộp chọn tệp" aria-label="Đính tệp" title="Đính tệp">${ic('tep')}</button></div>${tepHtml}</div>`;
}
/* Liên quan: MỘT ô (gõ mã lớp hoặc tên HV) — thay hai ô Lớp liên quan + HV liên quan */
const lienQuan = (ds, sua) => `<div class="truong"><span class="lb">Liên quan</span>${sua ? `<span class="o vt-lq">${ds.map((x) => `<span class="vt-the">${x}<button type="button" class="vuong" data-a="toast" data-t="Đã bỏ ${x}" aria-label="Bỏ ${x}">${ic('x')}</button></span>`).join('')}<input placeholder="${ds.length ? 'Thêm…' : 'Gõ mã lớp hoặc tên HV'}" aria-label="Liên quan: gõ mã lớp hoặc tên HV"></span>` : `<span class="vt-lq-doc">${ds.length ? ds.map((x) => `<a href="#" data-a="toast" data-t="Mở hồ sơ lớp ${x}">${x}</a>`).join('') : '–'}</span>`}</div>`;
/* Lặp lại: Không · Hằng ngày · Hằng tuần (một hay nhiều thứ) · Hằng tháng (chọn ngày). Chuỗi dày: hạn tự cắt trước lần lặp kế. */
function lapLai(lap, han, sua, che) {
  const kieu = !lap ? 'Không lặp' : lap.length === 7 ? 'Hằng ngày' : 'Hằng tuần';
  const ke = lap && lap.length > 1 ? lap.find((t) => t > lap[0]) : null;
  const cat = lap && lap.length > 1 && han ? `<p class="vt-nho" id="vt-han-lap">Hạn mỗi lần: <b>tới ${THU[ke - 1]}</b> · đã cắt trước lần lặp kế (${THU[ke]})</p>` : '';
  if (!sua) return `<div class="truong"><span class="lb">Lặp lại</span><span class="vt-lap-doc"><b>${kieu}${lap && lap.length < 7 ? ' · ' + lap.map((t) => THU[t]).join(' · ') : ''}</b>${che === 'giao' ? '<span class="dim">bản tới 02/12/26</span>' : ''}</span>${cat}</div>`;
  return `<div class="truong vt-lap"><span class="lb">Lặp lại</span><span class="vt-lap-hang"><button type="button" class="o-chon" data-a="toast" data-t="Mở ô chọn: Không lặp · Hằng ngày · Hằng tuần · Hằng tháng" aria-haspopup="listbox">${kieu}</button>${che === 'giao' && lap ? `<button type="button" class="nut nut-nho" data-a="toast" data-t="Đã dừng lặp · Hoàn tác">Dừng lặp</button>` : ''}</span>${lap && lap.length < 7 ? `<span class="chon-hang vt-thu" role="group" aria-label="Lặp vào thứ">${THU.map((t, i) => `<button type="button" class="nut-chon ${lap.includes(i) ? 'on' : ''}" aria-pressed="${lap.includes(i)}">${t}</button>`).join('')}</span>` : ''}${cat}</div>`;
}
/* Việc con — dòng nhanh: Mô tả việc con · Người làm · Hạn · Người theo dõi · Mở rộng. Lúc đã giao: dấu trạng thái đầu dòng. */
function dongCon(c, i, che, sua) {
  const dau = che === 'giao' ? `<button type="button" class="vt-tick ${c.xong ? 'xong' : ''}" data-a="toast" data-t="${c.xong ? 'Đã mở lại việc con' : 'Đã hoàn thành việc con · Hoàn tác'}" aria-pressed="${!!c.xong}" aria-label="${c.xong ? 'Đã xong — bấm để mở lại' : 'Đang làm — bấm khi xong'}: ${c.ten}">${c.xong ? ic('check') : ''}</button>` : '';
  const ten = sua ? `<span class="o vt-con-ten"><input value="${c.ten}" placeholder="Mô tả việc con" aria-label="Mô tả việc con ${i + 1}"></span>` : `<span class="vt-con-ten doc">${c.ten}</span>`;
  const theo = sua ? `<button type="button" class="o-bam vt-con-theo ${c.theo.length ? '' : 'trong'}" data-a="toast" data-t="Mở ô chọn người theo dõi" aria-label="Theo dõi việc con: ${c.theo.length ? tenTheo(c.theo) : 'chưa có'}">${ic('nguoi')}<span>${c.theo.length ? tenTheo(c.theo) : 'Theo dõi'}</span></button>` : `<span class="dim vt-con-theo">${c.theo.length ? tenTheo(c.theo) : ''}</span>`;
  return `<div class="vt-con ${che === 'giao' ? 'da' : ''} ${c.xong ? 'xong' : ''}" role="group" aria-label="Việc con ${i + 1}">${dau}${ten}${sua ? nutNguoi(c.giu, 'Người làm việc con') : `<span class="vt-con-ng">${NG[c.giu].ten}</span>`}${sua ? oNgayVt(c.han, 'Hạn việc con') : `<span class="hn ${mucHan(c.han)}">${ngn(c.han)}</span>`}${theo}<button type="button" class="nut nut-nho vt-mr" data-vt-di="con" aria-label="Mở rộng việc con: ${c.ten}">Mở rộng</button>${sua && che === 'nhap' ? `<button type="button" class="vuong vt-bo" data-a="toast" data-t="Đã bỏ việc con · Hoàn tác" aria-label="Bỏ việc con ${i + 1}">${ic('x')}</button>` : ''}</div>`;
}
function khoiCon(d, che, sua) {
  const xong = d.con.filter((c) => c.xong).length;
  const dau = che === 'giao'
    ? `<div class="vt-buoc"><span class="vt-tick xong tinh" aria-hidden="true">${ic('check')}</span><span>Giao việc</span><span class="dim">${NG[d.giao].ten}</span><span class="dim so">30/11/26</span></div><div class="vt-buoc"><span class="vt-tick tinh" aria-hidden="true"></span><span>Thực hiện</span><span class="dim">${NG[d.giu].ten}</span><span class="hn so ${mucHan(d.han)}">${ngn(d.han)}</span></div>`
    : '';
  return `<section class="vt-vc" aria-labelledby="vt-vc-h"><div class="muc-dau"><h4 class="muc-h" id="vt-vc-h">${che === 'giao' ? 'Tuyến' : 'Việc con'}</h4>${d.con.length ? `<span class="muc-so">${che === 'giao' ? `${xong}/${d.con.length} việc con` : d.con.length}</span>` : ''}</div>
    ${dau}${d.con.length ? `<div class="vt-ds-con ${che === 'giao' ? 'thut' : ''}">${d.con.map((c, i) => dongCon(c, i, che, sua)).join('')}</div>` : ''}
    ${sua ? `<button type="button" class="nut nut-nho vt-them-con" data-a="toast" data-t="Thêm một dòng việc con (người làm = người nhận việc chính, hạn = hạn việc chính − 1 ngày)">${ic('plus')}Việc con</button>` : ''}</section>`;
}
/* chip Hạng mục · Loại việc — đầu thân panel. Có quyền: bấm là đổi (ô chọn hạng mục rồi loại việc) · không quyền / việc máy sinh: chỉ đọc */
const chipHm = (hm, lv, sua) => (sua
  ? `<div class="vt-hm"><button type="button" class="vt-chip" data-vt="noi-chip" aria-haspopup="dialog" aria-expanded="false" title="Hạng mục · Loại việc"><span class="sr">Hạng mục · Loại việc: </span><b>${hm}</b><span class="vt-cham" aria-hidden="true">·</span>${lv}${chev('xo')}</button></div>`
  : `<div class="vt-hm"><span class="vt-chip tinh" title="Hạng mục · Loại việc"><span class="sr">Hạng mục · Loại việc: </span><b>${hm}</b>${lv ? `<span class="vt-cham" aria-hidden="true">·</span>${lv}` : ''}</span></div>`);

/* ---------- panel ---------- */
function panelVt() {
  const tt = VT_TT[S.vt]; const t = toi();
  const d = { ...tt.d, giao: tt.d.giao || t, theo: tt.d.theo.length || tt.che === 'giao' ? tt.d.theo : [t] };
  const nhap = tt.che === 'nhap';
  const laGiao = d.giao === t; const laLam = d.giu === t; const ql = !!S.ql;
  const quyenGiao = nhap || laGiao || ql; /* người giao = người tạo (cố định) + quản lý */
  const suaTen = nhap || quyenGiao || laLam;
  if (tt.mo != null) return panelCon(tt, d);
  const thieu = nhap ? [!d.ten && 'Tên', !d.giu && 'Phụ trách', !d.han && 'Hạn'].filter(Boolean) : [];
  const loiO = (o) => tt.bam && thieu.includes(o);
  /* đầu panel: Tên = ô tiêu đề (bắt buộc). Đã giao: bấm tên là sửa (không màn "Sửa nội dung"). Bỏ dòng Trong kỳ / Dài hạn. */
  const tieu = nhap
    ? `<label class="sr" for="vt-ten">Tên việc (bắt buộc)</label><span class="o vt-ten ${loiO('Tên') ? 'loi' : ''}"><textarea id="vt-ten" rows="1" placeholder="Tên việc" aria-required="true"${loiO('Tên') ? ' aria-invalid="true"' : ''}>${d.ten}</textarea></span>`
    : `<h2 tabindex="-1" class="vt-h2 ${suaTen ? 'sua-duoc' : ''}" ${suaTen ? 'title="Bấm để sửa tên"' : ''}>${d.ten}</h2>`;
  const goc = nhap ? '' : `<button type="button" class="vuong" data-vt="noi-menu" aria-haspopup="menu" aria-expanded="false" aria-label="Thao tác khác">${ic('them')}</button>`;
  const dau = `<header class="pn-dau"><button type="button" class="vuong quay" data-vt="dong" aria-label="Quay lại">${ic('lui')}</button><div class="td">${tieu}${nhap ? `<div class="meta"><span>${tt.sao ? 'Bản sao · chưa giao' : 'Việc mới · chưa giao'}</span></div>` : ''}</div><div class="goc">${goc}<button type="button" class="vuong" data-vt="dong" aria-label="Đóng">${ic('x')}</button></div></header>`;
  /* khối đầu (kgv3 của web): [Trạng thái] · Phụ trách · Theo dõi / Hạn · Khẩn cấp */
  const ht = nhap ? '' : `<span class="cum cum-ht"><span class="lb">Trạng thái</span><span class="gt">${laLam || quyenGiao ? `<button type="button" class="nut-ht" aria-pressed="false" data-a="toast" data-t="Đã hoàn thành · Hoàn tác" aria-label="Đang làm — bấm khi hoàn thành"><i class="vong" aria-hidden="true"></i>Đang làm</button>` : '<span class="dim">Đang làm</span>'}</span></span>`;
  const sao = (o) => (nhap ? ' <span class="sao" aria-hidden="true">*</span>' : '');
  const pt = `<span class="cum c-pt"><span class="lb">Phụ trách${sao()}</span>${nutNguoi(d.giu, 'Phụ trách', loiO('Phụ trách'), quyenGiao)}</span>`;
  const theo = `<span class="cum c-theo"><span class="lb">Theo dõi</span>${quyenGiao ? `<button type="button" class="o-bam" data-a="toast" data-t="Mở ô chọn người theo dõi" aria-label="Theo dõi: ${tenTheo(d.theo) || 'chưa có'}">${d.theo.length ? `<b>${tenTheo(d.theo)}</b>` : 'Thêm người'}${chev('xo')}</button>` : `<span>${tenTheo(d.theo)}</span>`}</span>`;
  let han;
  if (nhap) han = `${oNgayVt(d.han, 'Hạn (bắt buộc)', loiO('Hạn'))}`;
  else if (quyenGiao) han = `<button type="button" class="o-bam han ${mucHan(d.han)}" data-a="toast" data-t="Mở hộp đổi hạn (ô gõ + lịch) — người giao đổi thẳng" aria-haspopup="dialog" aria-label="Hạn: ${ngn(d.han)} — bấm để đổi">${ngn(d.han)}</button>`;
  else if (laLam) han = d.dn ? `<span class="o-bam khoa han">${ngn(d.han)}</span>` : `<button type="button" class="o-bam han ${mucHan(d.han)}" data-vt="noi-de-nghi" aria-haspopup="dialog" aria-expanded="false" aria-label="Hạn: ${ngn(d.han)} — Đề nghị hạn mới">${ngn(d.han)}<span class="vt-dn-nhan">Đề nghị hạn mới</span></button>`;
  else han = `<span class="o-bam khoa han">${ngn(d.han)}</span>`;
  const cHan = `<span class="cum c-han"><span class="lb">Hạn${sao()}</span><span class="gt">${han}</span></span>`;
  const khan = `<span class="cum c-khan">${quyenGiao ? `<button type="button" class="nut-khan" aria-pressed="${!!d.khan}" data-a="toast" data-t="${d.khan ? 'Đã tắt Khẩn cấp' : 'Đã bật Khẩn cấp'}">${khanIc()}Khẩn cấp</button>` : d.khan ? `<span class="nut-khan tinh">${khanIc()}Khẩn cấp</span>` : ''}</span>`;
  /* đề nghị hạn mới: người làm thấy "chờ duyệt + Rút"; người giao (và Head / QT chi nhánh) duyệt NGAY ở khối Hạn */
  const dn = d.dn ? (laLam && !quyenGiao
    ? `<div class="vt-dn cho" role="status">${ic('cal')}<span>Đã đề nghị hạn <b class="so">${ngn(d.dn.han)}</b> · chờ ${NG[d.giao].ten} duyệt</span><button type="button" class="nut nut-nho" data-a="toast" data-t="Đã rút đề nghị · Hoàn tác">Rút</button></div>`
    : `<div class="vt-dn" role="group" aria-label="Đề nghị hạn mới">${ic('cal')}<span class="vt-dn-chu"><b>${NG[d.giu].ten}</b> đề nghị hạn <b class="so">${ngn(d.dn.han)}</b> <span class="dim">(đang ${ngn(d.han)})</span><span class="vt-dn-ly">“${d.dn.ly}”</span></span><span class="vt-dn-nut"><button type="button" class="nut nut-nho" data-a="toast" data-t="Mở ô lý do từ chối (tuỳ chọn) · chuông báo ${NG[d.giu].ten}">Từ chối</button><button type="button" class="nut nut-nho nut-chinh" data-a="toast" data-t="Đã duyệt hạn ${ngn(d.dn.han)} · Hoàn tác">Duyệt</button></span></div>`) : '';
  const loiHan = loiO('Hạn') ? `<p class="vt-loi" id="vt-loi-han" role="alert">Chọn hạn để giao việc.</p>` : '';
  const kgv = `<div class="kgv kgv3 vt-kgv ${ht ? 'co-ht' : ''}">${ht}${pt}${theo}${cHan}${khan}${dn}${loiHan}</div>`;
  /* thân: chip Hạng mục · Loại việc → Mô tả (📎) → Liên quan · Lặp lại → [Kết quả] → Việc con / Tuyến → [Bình luận · Nhật ký] */
  const may = false;
  const than = [
    chipHm(d.hm, d.lv, quyenGiao && !may),
    moTa('Mô tả', d.moTa, nhap && tt.moMoTa, suaTen, d.tep),
    `<div class="hang2 vt-2">${lienQuan(d.lq, quyenGiao)}${lapLai(d.lap, d.han, quyenGiao, tt.che)}</div>`,
    nhap ? '' : moTa('Kết quả / ghi chú', '', false, laLam || quyenGiao, [], 'Ghi kết quả, ghi chú…'),
    khoiCon(d, tt.che, quyenGiao),
    nhap ? '' : (typeof khoiBl === 'function' ? khoiBl() : ''),
    nhap ? '' : `<details class="gap" data-nho="ct-vt"><summary><span class="ten-gap muc-h">Nhật ký</span><span class="tom"><span>Người giao</span><span>Lịch sử</span></span>${chev('')}</summary><div class="gap-than"><div class="kv3"><span>Người giao</span><span>${NG[d.giao].ten}</span><span>Theo dõi</span><span>${d.theo.map(ten).join(' · ')}</span></div><ul class="ls"><li><time>30/11/2026</time><span>${NG[d.giao].ten} giao cho ${NG[d.giu].ten} · 2 việc con · lặp Hằng tuần T2 · T4 · T6</span></li></ul></div></details>`,
  ].join('');
  /* Dừng việc: hộp chỉ còn ô Lý do + Dừng hẳn (bỏ ba chip trạng thái) */
  const conMo = d.con.filter((c) => !c.xong);
  const hoi = tt.dung ? `<div class="hoi vt-dung" role="alertdialog" aria-labelledby="vt-dung-h" aria-describedby="vt-dung-ds"><b id="vt-dung-h">Dừng việc này và ${conMo.length} việc con đang mở?</b><ul id="vt-dung-ds">${conMo.map((c) => `<li>${c.ten} · ${NG[c.giu].ten} · ${ngn(c.han)}</li>`).join('')}<li>Chuỗi lặp Hằng tuần T2 · T4 · T6 dừng theo.</li></ul><div class="truong"><label class="lb" for="vt-ly">Lý do</label><span class="o lon"><textarea id="vt-ly" placeholder="Vì sao dừng (người nhận đọc được)"></textarea></span></div><div class="hang"><button type="button" class="nut" data-vt-di="giao">Không dừng</button><button type="button" class="nut nut-chinh nut-xau" data-a="toast" data-t="Đã dừng ${conMo.length + 1} việc · Hoàn tác">Dừng hẳn</button></div></div>` : '';
  /* chân: nháp → còn thiếu gì / nháp chưa giao / lỗi mạng + Giao việc · đã giao → trạng thái lưu + Đóng */
  let luu; let phai;
  if (nhap) {
    const du = !thieu.length;
    luu = tt.loi === 'mang' ? `<span class="luu loi" role="alert">${ic('canh')}<span>Mất kết nối, chưa giao<span class="vt-dai"> · chữ đang gõ còn nguyên</span></span><button type="button" class="nut nut-ma" data-vt-di="giao">Thử lại</button></span>`
      : !du ? `<span class="luu vt-thieu ${tt.bam ? 'loi' : ''}" ${tt.bam ? 'role="alert"' : 'aria-live="polite"'}>Còn thiếu: <b>${thieu.join(' · ')}</b></span>`
        : `<span class="luu nhap">${tt.sao ? 'Bản sao' : 'Nháp'}${d.con.length ? ` · kèm ${d.con.length} việc con` : ' · chưa giao'}</span>`;
    phai = `<button type="button" class="nut nut-chinh" ${du ? 'data-vt-di="giao"' : 'aria-disabled="true" data-vt-di="thieu"'}>Giao việc</button>`;
  } else {
    luu = tt.toast === 'giao' ? '<span class="luu da">✓ Đã giao 15:40</span>' : '<span class="luu da">✓ Đã lưu 15:40</span>';
    phai = `<button type="button" class="nut" data-vt="dong">Đóng</button>`;
  }
  return `<aside class="pn vt ${nhap ? 'nhap' : 'da-giao'}" role="dialog" aria-label="${d.ten || 'Việc mới'}">${dau}${kgv}<div class="pn-than" data-cuon="pn-vt-${S.vt}">${than}</div>${hoi}<footer class="pn-chan">${luu}<div class="phai">${phai}</div></footer></aside>`;
}
/* Việc con — Mở rộng: đủ ô trong CÙNG panel, "‹ Quay lại việc chính" (L16). Không chip Hạng mục · Loại việc (theo việc chính). */
function panelCon(tt, d) {
  const c = d.con[tt.mo];
  const dau = `<header class="pn-dau"><button type="button" class="vuong quay" data-vt-di="du" aria-label="Quay lại việc chính">${ic('lui')}</button><div class="td"><nav class="duong-cha vt-lui" aria-label="Việc chính"><button type="button" data-vt-di="du">${ic('lui')}Quay lại việc chính</button><span class="dim">${d.ten}</span></nav><label class="sr" for="vt-ten-con">Mô tả việc con</label><span class="o vt-ten"><textarea id="vt-ten-con" rows="1" placeholder="Mô tả việc con">${c.ten}</textarea></span></div><div class="goc"><button type="button" class="vuong" data-vt="dong" aria-label="Đóng">${ic('x')}</button></div></header>`;
  const kgv = `<div class="kgv kgv3 vt-kgv"><span class="cum c-pt"><span class="lb">Người làm</span>${nutNguoi(c.giu, 'Người làm')}</span><span class="cum c-theo"><span class="lb">Theo dõi</span><button type="button" class="o-bam" data-a="toast" data-t="Mở ô chọn người theo dõi">Thêm người${chev('xo')}</button></span><span class="cum c-han"><span class="lb">Hạn</span><span class="gt">${oNgayVt(c.han, 'Hạn việc con')}</span></span><span class="cum c-khan"><button type="button" class="nut-khan" aria-pressed="false" data-a="toast" data-t="Đã bật Khẩn cấp">${khanIc()}Khẩn cấp</button></span></div>`;
  const than = [
    moTa('Mô tả việc con', '<p>Bật đủ 4 loa, phát đoạn nghe mẫu Part 1 ở mức âm lượng thi.</p>', true, true, []),
    `<div class="hang2 vt-2">${lienQuan(['MB FT 101'], true)}${lapLai(null, c.han, true, 'nhap')}</div>`,
  ].join('');
  return `<aside class="pn vt nhap vt-pcon" role="dialog" aria-label="Việc con: ${c.ten}">${dau}${kgv}<div class="pn-than" data-cuon="pn-vt-con">${than}</div><footer class="pn-chan"><span class="luu nhap">Nháp · lưu cùng việc chính</span><div class="phai"><button type="button" class="nut nut-chinh" data-vt-di="giao">Giao việc</button></div></footer></aside>`;
}

/* ---------- popover mở sẵn theo trạng thái ---------- */
const noiMenu = () => {
  const tt = VT_TT[S.vt]; const d = tt.d; const quyen = d.giao === toi() || S.ql;
  return `<button type="button" role="menuitem" data-vt-di="sao">Nhân bản</button>${quyen || d.giu === toi() ? '<button type="button" role="menuitem" data-vt-di="dung">Dừng việc…</button>' : ''}${quyen ? '<button type="button" role="menuitem" class="xau" data-a="toast" data-t="Đã xoá việc (giao nhầm) · Hoàn tác">Xoá việc</button>' : ''}`;
};
const noiChip = () => {
  const d = VT_TT[S.vt].d;
  const trai = HM.map(([nhom, ds]) => `<span class="noi-nhom">${nhom}</span>${ds.map(([hm]) => `<button type="button" role="menuitemradio" aria-checked="${hm === d.hm}">${hm}</button>`).join('')}`).join('');
  const phai = lvCua(d.hm).map((lv) => `<button type="button" role="menuitemradio" aria-checked="${lv === d.lv}" data-vt-di="chip-xong">${lv}</button>`).join('');
  return `<div class="vt-noi-hm"><div class="cot"><span class="noi-dau">Hạng mục</span><div class="cuon">${trai}</div></div><div class="cot"><span class="noi-dau">Loại việc · ${d.hm}</span>${phai}</div></div>`;
};
const noiDeNghi = () => `<div class="vt-noi-dn"><b>Đề nghị hạn mới</b><span class="dim">Hạn hiện tại <b class="so">${ngn(GOC.han)}</b> · ${NG[GOC.giao].ten} duyệt</span><div class="truong"><span class="lb">Hạn mới</span>${oNgayVt('2026-12-02', 'Hạn mới')}</div><div class="truong"><label class="lb" for="vt-dn-ly">Lý do</label><span class="o lon"><textarea id="vt-dn-ly">${DN.ly}</textarea></span></div><div class="hang"><button type="button" class="nut nut-chinh" data-vt-di="lam-cho">Gửi đề nghị</button></div></div>`;
const NOI = { menu: [noiMenu, 'menu'], chip: [noiChip, 'menu vt-hop-hm'], 'de-nghi': [noiDeNghi, 'vt-hop-dn'] };
function moNoiVt(k, neo) {
  const [h, lop] = NOI[k]; moNoi(neo, h(), lop);
  const n = $('#noi'); if (n && k !== 'menu') n.setAttribute('role', 'dialog');
  if (n && k === 'de-nghi') n.setAttribute('aria-label', 'Đề nghị hạn mới');
  if (n && k === 'chip') n.setAttribute('aria-label', 'Đổi Hạng mục · Loại việc');
}

/* ---------- gắn vào khung ---------- */
const khungPanelVt = khungPanel;
khungPanel = function () {
  if (S.vt && VT_TT[S.vt]) return panelVt();
  const h = khungPanelVt();
  if (!S.vtMay) return h;
  /* việc máy sinh: chip Hạng mục · Loại việc CHỈ ĐỌC, không Nhân bản / đổi chip */
  const t = document.createElement('template'); t.innerHTML = h;
  const than = t.content.querySelector('.pn-than'); if (than) than.insertAdjacentHTML('afterbegin', chipHm('Trao đổi với PH', '', false));
  return t.innerHTML;
};
/* "+ Giao việc" cho MỌI vai, trên trang Công việc; GV / TVV giữ "+ Task" (nút chính) và "+ Giao việc" đứng cạnh */
const veCvVt = veCongViec;
veCongViec = function (dt) {
  const t = document.createElement('template'); t.innerHTML = veCvVt(dt);
  if (S.tao) { /* panel nháp mở: ẩn cột phải như khi mở panel việc (v34 chỉ xét S.viec) */
    const pc = t.content.querySelector('.phai-cot'); if (pc) pc.remove();
    const cv = t.content.querySelector('.cvx.co-phai'); if (cv) cv.classList.remove('co-phai');
  }
  const d = t.content.querySelector('.dau-trang');
  if (d) {
    const cu = d.querySelector(':scope > .phai'); if (cu) cu.remove();
    const coTask = S.vai === 'gv' || S.vai === 'tvv';
    const nutTask = `<button type="button" class="nut nut-chinh" data-a="toast" data-t="Mở menu + Task (Case · Vi phạm / Nhắc nhở · Tình hình học tập) — như nay">+ Task</button>`;
    d.insertAdjacentHTML('beforeend', `<span class="phai vt-tao">${coTask && !dt ? nutTask : ''}<button type="button" class="nut ${coTask && !dt ? '' : 'nut-chinh'}" data-vt-di="trong">+ Giao việc</button></span>`);
    if (coTask && dt) t.content.firstElementChild?.insertAdjacentHTML('beforeend', nutTask.replace('class="nut nut-chinh"', 'class="nut nut-chinh vt-task-noi" aria-label="+ Task"'));
  }
  return t.innerHTML;
};
const veVtGoc = ve;
ve = function () {
  const tt = S.vt && VT_TT[S.vt];
  if (tt && tt.toast && !HT && ve.vtToast !== S.mk) { ve.vtToast = S.mk; HT = tt.toast === 'giao' ? { chu: 'Đã giao việc cho ' + NG[tt.d.giu].ten, nut: 'Hoàn tác' } : { chu: 'Đã chuyển sang Vận hành · Hành chính', nut: 'Hoàn tác' }; }
  ve.blMk = S.mk; /* v38 tự cuộn tới khối bình luận — ở mockup này không cần */
  /* việc vừa giao hiện trong danh sách Vận hành (chỉ ở các trạng thái đã giao) */
  const i = VIEC.findIndex((x) => x.id === 'vt1');
  if (tt && tt.che === 'giao' && i < 0) VIEC.unshift(VT_DONG); else if (!(tt && tt.che === 'giao') && i >= 0) VIEC.splice(i, 1);
  veVtGoc();
  if (tt && tt.noi && ve.vtNoi !== S.mk) {
    ve.vtNoi = S.mk;
    requestAnimationFrame(() => { const neo = $(`[data-vt="noi-${tt.noi}"]`); if (neo) moNoiVt(tt.noi, neo); });
  }
  if (tt && (tt.bam || tt.loi)) requestAnimationFrame(() => { const o = $('.pn.vt .o.loi input'); if (o) o.focus({ preventScroll: true }); });
  if (tt && tt.dung) requestAnimationFrame(() => { const o = $('#vt-ly'); if (o) o.focus({ preventScroll: true }); });
};

/* ---------- bấm ---------- */
function diVt(k) { /* sang trạng thái k, giữ khung 1440 / 375 đang xem */
  const ds = MUC_LUC.flatMap((g) => g[1]); const dt = S.kb === '375';
  const m = ds.find((x) => x.s.vt === k && (x.s.kb === '375') === dt) || ds.find((x) => x.s.vt === k);
  if (m) { location.hash = 'mk=' + m.id; moMk(m.id); if (dt && m.s.kb !== '375') day({ kb: '375' }, true); }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-vt-di], [data-vt]'); if (!b || !b.closest('#khung')) return;
  e.preventDefault(); e.stopPropagation();
  if (b.dataset.vtDi) { dongNoi(); diVt(b.dataset.vtDi); return; }
  const k = b.dataset.vt;
  if (k === 'dong') { dongNoi(); day({ vt: null, tao: false, viec: null, bl: null }, true); return; }
  if (k.startsWith('noi-')) { const n = k.slice(4); if ($('#noi') && noiNeo === b) dongNoi(true); else moNoiVt(n, b); }
}, true);
