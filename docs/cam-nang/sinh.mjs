// Sinh 5 sổ tay HTML từ nội dung nút "?" (shared/huongDan): node docs/cam-nang/sinh.mjs <gốc repo> docs/cam-nang
// Rồi in PDF bằng Chrome (A4, in nền): mỗi HTML một PDF cùng tên.
import { writeFileSync } from 'node:fs';
const [ROOT, OUT] = process.argv.slice(2);
const { HUONG_DAN, chenHan } = await import(`file:///${ROOT}/shared/huongDan/index.ts`);

const ch = (x) => { try { return chenHan(x); } catch { return x; } };
const fx = (x) => (x == null ? '' : String(ch(x))).replace(/<k>/g, '<span class="k">').replace(/<\/k>/g, '</span>').replace(/ & /g, ' &amp; ');
const han = (x) => { try { return fx(chenHan(x)); } catch { return fx(x); } };
const CHUNG = new Set(['xem-chuong', 'giao-viec', 'viec-duoc-giao']);   // nằm ở Sổ tay Công việc
const ten = (vai, id) => fx(HUONG_DAN[vai].lam.find((v) => v.id === id)?.ten ?? id);

function hinh(a, chu, lop = '') {
  return `<figure class="${lop || 'rong'}"><img src="anh/${a}.jpg" alt=""><figcaption>${chu}</figcaption></figure>`;
}

function the(v, nhan) {
  const dong = (k, x) => (x ? `<tr><th>${k}</th><td>${x}</td></tr>` : '');
  return `<div class="tv" id="${nhan}-${v.id}">
  <h4>${fx(v.ten)}${v.chiGvcn ? ' <span class="nhan">GVCN</span>' : ''}${v.chiS ? ' <span class="nhan">GV Speaking</span>' : ''}</h4>
  <div class="loi">${fx(v.loiChinh.chu)}</div>
  <table class="the">${dong('Khi có', fx(v.khiCo))}
  <tr><th>Bấm gì</th><td><ol class="buoc">${v.buoc.map((b) => `<li>${fx(b)}</li>`).join('')}</ol></td></tr>
  ${dong('Xong khi', fx(v.xong))}${dong('Hạn', han(v.han))}${dong('Làm sai', fx(v.sai))}${(v.khongDuoc ?? []).map((k) => dong('Vướng', fx(k))).join('')}${dong('Sau đó', fx(v.sau))}</table></div>`;
}

/** Chương "Việc của vai": theo nhịp; mỗi việc một lần; anh: id → [ảnh, chú thích, lớp]. bo: id bỏ qua (đã có ở vai trước). */
function viecCuaVai(vai, nhan, anh = {}, bo = new Set()) {
  const hd = HUONG_DAN[vai];
  const da = new Set([...CHUNG, ...bo]);
  let s = '';
  const nhom = [...(hd.tuan ?? []).map((n) => ({ nhip: n.nhip, viec: n.viec })), { nhip: 'Khác', viec: hd.lam.map((v) => v.id) }];
  for (const n of nhom) {
    const ds = n.viec.filter((id) => !da.has(id)).map((id) => hd.lam.find((v) => v.id === id)).filter(Boolean);
    if (!ds.length) continue;
    s += `<h3 class="nhip-h">${fx(n.nhip)}</h3>`;
    for (const v of ds) {
      da.add(v.id);
      s += the(v, nhan);
      if (anh[v.id]) s += hinh(...anh[v.id]);
    }
  }
  return `<div class="cot">${s}</div>`;
}

function bangNhip(vai, them = '') {
  const hd = HUONG_DAN[vai];
  return `<table class="nhip">${(hd.tuan ?? []).map((n) => `<tr><th>${fx(n.nhip)}</th><td>${n.viec.map((id) => ten(vai, id)).join(' · ')}</td></tr>`).join('')}${them}</table>`;
}

function truongHop(vai, bo = new Set()) {
  const ds = (HUONG_DAN[vai].tinhHuong ?? []).filter((t) => !bo.has(t.id));
  if (!ds.length) return '';
  return `<div class="cot">${ds.map((t) => `<div class="tv th"><h4>${fx(t.ten)}</h4><table class="the">
    ${t.may?.length ? `<tr><th>Máy làm</th><td>${t.may.map(fx).join('<br>')}</td></tr>` : ''}
    ${t.ban ? `<tr><th>Bạn làm</th><td>${fx(t.ban)}</td></tr>` : ''}
    ${t.ai?.length && t.ai.some(Boolean) ? `<tr><th>Người khác</th><td>${t.ai.filter(Boolean).map(fx).join('<br>')}</td></tr>` : ''}</table></div>`).join('')}</div>`;
}

const khongPhai = (vai) => `<ul class="khong">${(HUONG_DAN[vai].vaiKhac ?? []).map((k) => `<li>${fx(k.ten)} — <b>${fx(k.cua)}</b></li>`).join('')}</ul>`;

function trang({ tep, tieuDe, h1, phu, chuong }) {
  const ml = chuong.map((c, i) => `<li><a href="#${c.id}">${c.ten}</a></li>`).join('');
  const than = chuong.map((c, i) => `<section class="chuong${c.lien ? ' lien' : ''}" id="${c.id}"><h2>${i + 1}. ${c.ten}</h2>${c.html}</section>`).join('\n');
  writeFileSync(`${OUT}/${tep}`, `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<title>${tieuDe} · PISA Tracking</title>
<link rel="stylesheet" href="cam-nang.css">
</head>
<body>
<section class="bia">
  <div class="logo"><span>PISA</span> TRACKING</div>
  <h1>${h1}</h1>
  <div class="phu">${phu}</div>
  <p class="ghi">Bản 17/12/2026 — theo web đang chạy.<br>Ảnh chụp từ bản demo (ngày demo 14/09/26): mọi tên người, lớp, số điện thoại là dữ liệu giả.<br>Trên web, nút <b>?</b> đầu trang có cùng nội dung, luôn mới nhất.</p>
  <div class="ml"><h3>Trong sổ</h3><ol>${ml}</ol></div>
</section>
${than}
</body>
</html>
`);
  console.log('viet', tep);
}

const XEM_CHUNG = '<p class="luu-y">Cách dùng Công việc, panel việc, chuông, Giao việc, Đã hoàn thành, Lưu trữ: xem <b>Sổ tay Công việc</b>. Sổ này chỉ nói việc riêng của vai.</p>';

// ───────────── Sổ tay Công việc (chung) ─────────────
trang({
  tep: 'So-tay-Cong-viec.html', tieuDe: 'Sổ tay Công việc', h1: 'Sổ tay Công việc', phu: 'Dùng chung cho mọi vai: tìm việc, làm việc, theo dõi việc',
  chuong: [
    { id: 'gom-gi', ten: 'Công việc gồm gì', html: `
<p>Đăng nhập là vào <b>Công việc</b>: mọi việc cần làm của bạn ở một chỗ. Mỗi dòng là một việc của một HV, một lớp hoặc một nhóm HV.</p>
${hinh('c01-cong-viec', 'Công việc của GVCN: tab theo nhóm việc, hàng lọc, danh sách chia mục; bên phải Lớp của tôi.', 'mo')}
<table class="the">
<tr><th>Tab</th><td>Năm nhóm: <b>Chấm bài</b> · <b>Case &amp; phương án</b> · <b>Ý thức &amp; phối hợp</b> · <b>Hồ sơ &amp; lộ trình</b> · <b>Vận hành</b>. Số cạnh tab = việc đang làm. Nhóm không có việc thì ẩn.</td></tr>
<tr><th>Mục trong tab</th><td>Chấm bài: Mock Test, Progress / Final, Checkpoint, Speaking. Case &amp; phương án: Nhận Case, Mô tả Case, Phương án, Kết quả PA. Ý thức &amp; phối hợp: Vi phạm, Phối hợp SOS, Trao đổi với PH. Hồ sơ &amp; lộ trình: Chuyển lớp, Lộ trình, Thi thật, Lịch MT, Bổ sung hồ sơ, Phân công. Vận hành: Báo cáo PH, Việc được giao, Khác.</td></tr>
<tr><th>Bên phải</th><td><b>Đang theo dõi</b>: việc bạn theo dõi. <b>Chờ duyệt</b>: yêu cầu chờ quản lý duyệt (chỉ quản lý).</td></tr>
<tr><th>Đầu trang</th><td>Số việc đang làm, số quá hạn. <b>+ Giao việc</b> (mọi vai); GV, TVV có thêm <b>+ Task</b> (Hỏi tình hình học tập).</td></tr>
<tr><th>Dòng việc</th><td>Lớp · HV · Chi tiết · Hạn. Quá hạn: hạn đỏ có ⚠. Khẩn: nhãn Khẩn, lên đầu mục.</td></tr>
</table>
<h3>Hàng lọc</h3>
${hinh('c02-loc', 'Hàng lọc của quản lý: Của tôi · Của GV · Tất cả, Chọn người, ô tìm, Mọi lớp, Trạng thái, Lưu trữ ›.')}
<ul>
<li><b>Của tôi · Của GV · Tất cả</b> (quản lý; Lead TVV: <b>Của TVV</b>; Lead BPXL: <b>Của BPXL</b>). Một người: chọn ở <b>Chọn người</b>.</li>
<li>Ô tìm: tên HV, mã HV, lớp, tên việc. <b>Mọi lớp</b>: chọn một lớp.</li>
<li><b>Trạng thái</b> luôn có: <b>Chưa hoàn thành</b> · <b>Đã hoàn thành</b> · <b>Tất cả</b> — cả khi xem việc người khác, cả khi danh sách trống.</li>
<li><b>Lưu trữ ›</b> luôn ở cạnh Trạng thái: việc xong hơn 30 ngày.</li>
<li>Chi nhánh: chỉ thấy việc chi nhánh của mình; CX, Quản trị mặc định <b>Tất cả</b> chi nhánh.</li>
<li><b>Góc nhìn</b> (thanh trên): tài khoản có từ 2 vai trở lên chọn vai đang làm; Công việc đổi theo vai đó.</li>
</ul>` },
    { id: 'mo-viec', ten: 'Mở một việc: panel một khung', html: `
<p>Bấm dòng: <b>panel việc</b> mở bên phải, làm xong không rời trang. Mọi loại việc dùng <b>một khung</b>; việc đã xong vẫn đủ nội dung, vẫn sửa được.</p>
${hinh('c03-panel', 'Panel việc Phối hợp SOS: Hoàn thành · Phụ trách · Hạn · Theo dõi; Mô tả việc chính; Kết quả / ghi chú; Tuyến.', 'nua')}
<table class="the">
<tr><th>Hoàn thành</th><td>Bấm vòng <b>Hoàn thành</b> khi làm xong. Ngay sau đó có <b>Hoàn tác</b>. Việc cần Kết quả mà ô trống: web báo ghi Kết quả trước.</td></tr>
<tr><th>Phụ trách</th><td>Người làm việc. Bấm ô, chọn người › <b>Giao</b>; <b>Về mặc định</b> trả về người theo luật. Người mới nhận việc + chuông.</td></tr>
<tr><th>Hạn</th><td>Bấm ô Hạn, chọn ngày. Việc người khác giao cho bạn: <b>Đề nghị hạn mới</b> (ngày + lý do), người giao quyết.</td></tr>
<tr><th>Khẩn cấp</th><td><b>+ Khẩn cấp</b> cạnh Hạn: chỉ người giao việc hoặc quản lý bật / tắt. Việc Khẩn lên đầu danh sách.</td></tr>
<tr><th>Theo dõi</th><td>Người được báo khi việc xong, dừng hoặc quá hạn. Bấm ô để thêm / bỏ người.</td></tr>
<tr><th>Mô tả · Kết quả</th><td>Bấm thẳng vào chữ để sửa; chữ tự lưu, cạnh ô hiện <b>✓ Đã lưu · Hoàn tác</b>.</td></tr>
<tr><th>Bình luận</th><td>Hỏi, trả lời ngay trong việc; người phụ trách và người theo dõi nhận tin.</td></tr>
<tr><th>Nhật ký</th><td>Người giao · Theo dõi · Lịch sử: ai làm gì, lúc nào.</td></tr>
<tr><th>Chân panel</th><td><b>Đóng</b> · <b>Việc tiếp ›</b> (sang việc sau, không về danh sách).</td></tr>
</table>
<h3>Tuyến và việc con</h3>
${hinh('c04-tuyen', 'Tuyến SOS: “Cùng lúc · 4 bước”, Xong 1/4; mỗi bước một người, một hạn; + Việc con.', 'nua')}
<ul>
<li><b>Tuyến</b>: các bước của cả câu chuyện (vd SOS: TVV trao đổi với PH · GVCN meeting · BPXL xếp lịch họp · GĐCN/CX ghi kết quả họp), ai làm, hạn. Đầu khối ghi <b>Xong n/m</b>. Bấm một bước xem bước đó.</li>
<li>Các bước con <b>có cùng lúc</b>, không chờ nhau. Ai có bước của mình thì làm ngay.</li>
<li>Hết bước con: <b>việc chính tự xong</b> (có Hoàn tác).</li>
<li><b>+ Việc con</b>: tách việc nhỏ; mặc định người nhận là người làm việc chính, sửa người / hạn khi cần.</li>
<li>Việc con có <b>‹ Quay lại việc chính</b> ở đầu panel.</li>
</ul>` },
    { id: 'sai', ten: 'Hoàn tác, Mở lại, Xoá', html: `
<table class="the">
<tr><th>Vừa bấm nhầm</th><td>Bấm <b>Hoàn tác</b> trên thông báo hoặc ở ô vừa sửa.</td></tr>
<tr><th>Việc đã xong</th><td>Mở việc (Trạng thái › <b>Đã hoàn thành</b>), bấm <b>Mở lại</b>. Hộp hỏi nói rõ: việc nào về Đang làm, hạn mới, ai được báo; bấm <b>Mở lại việc</b> hoặc <b>Để nguyên</b>. Việc con giữ nguyên.</td></tr>
<tr><th>Việc giao tay</th><td>Không còn cần: <b>Xoá việc</b> (có Hoàn tác, khôi phục được ở Lưu trữ › Đã xoá). Chưa làm kịp: sửa Hạn.</td></tr>
<tr><th>Mọi lần sửa</th><td>Ghi ở Nhật ký › Lịch sử.</td></tr>
</table>
${hinh('c05-viec-tay', 'Việc giao tay đang mở: Hoàn thành · Phụ trách · Hạn · + Khẩn cấp; Tuyến Giao việc → Thực hiện.', 'nua')}` },
    { id: 'giao', ten: 'Giao việc', html: `
${hinh('c06-giao-viec', 'Giao việc: Tên việc, Phụ trách, Hạn, Theo dõi, + Khẩn cấp, nhóm, Mô tả, Liên quan, Lặp lại, Việc con.', 'nua')}
<ol class="buoc">
<li>Bấm <b>+ Giao việc</b> (đầu trang Công việc), gõ <b>Tên việc</b>, chọn <b>Phụ trách</b> và <b>Hạn</b>.</li>
<li>Cần thì: <b>Mô tả</b>, <b>Liên quan</b> (lớp / HV), <b>Lặp lại</b>, <b>+ Khẩn cấp</b>, <b>+ Việc con</b>.</li>
<li>Bấm <b>Giao việc</b>. Thiếu ô bắt buộc: chân panel ghi “Còn thiếu”.</li>
</ol>
<p>Người nhận thấy việc ở <b>Vận hành › Việc được giao</b> + chuông. Bạn theo dõi việc ở <b>Đang theo dõi</b>; người nhận làm xong thì bạn nhận tin.</p>
<p class="luu-y">Người nhận cần thêm ngày: bấm Hạn › <b>Đề nghị hạn mới</b>. Hỏi người giao: viết ở <b>Bình luận</b>.</p>` },
    { id: 'chuong', ten: 'Chuông', html: `
<div class="hai"><div>${hinh('c07-chuong', 'Chuông: Tất cả · Đang theo dõi · Đã đánh dấu; ✓ đã xem, đánh dấu.')}</div><div>
<ul>
<li>Bấm chuông (thanh trên): tin mới ở trên; bấm tin mở đúng việc. Số trên tab trình duyệt = tin chưa đọc.</li>
<li>Tab <b>Tất cả</b> · <b>Đang theo dõi</b> · <b>Đã đánh dấu</b>.</li>
<li>Đọc xong: <b>✓</b> từng tin hoặc <b>Đã xem hết</b> (có Hoàn tác). Giữ tin: <b>Đánh dấu</b>. Tin cũ: <b>Xem tất cả ›</b>.</li>
</ul>
<h3>Ai nhận tin gì</h3>
<table class="the">
<tr><th>Việc mới</th><td>Người nhận việc.</td></tr>
<tr><th>Bước con xong</th><td>Người giữ việc chính.</td></tr>
<tr><th>Việc xong</th><td>Người giao việc.</td></tr>
<tr><th>Theo dõi</th><td>Chỉ khi việc Xong, Dừng hoặc quá hạn.</td></tr>
<tr><th>Quá hạn</th><td>Một tin, ngày đầu quá hạn.</td></tr>
<tr><th>HV mới</th><td>Head chi nhánh: một tin cho mỗi nhóm HV mới (trừ khi Head tự thêm).</td></tr>
</table></div></div>` },
    { id: 'theo-doi', ten: 'Đang theo dõi, Đã hoàn thành, Lưu trữ', html: `
${hinh('c09-theo-doi', 'Đang theo dõi (bên phải hàng tab): việc bạn theo dõi, mỗi dòng ghi việc đang ở bước nào.', 'mo')}
<ul>
<li><b>Đang theo dõi</b>: việc bạn đã giao, được tag, tự thêm mình, và việc SOS (GVCN, Head, GĐCN tự theo dõi). Bấm dòng SOS xem cả tuyến.</li>
<li><b>Trạng thái › Đã hoàn thành</b>: việc xong trong 30 ngày, theo người đang xem; mở lại, sửa được.</li>
</ul>
${hinh('c08-da-xong', 'Đã hoàn thành: việc xong 30 ngày, cột Hoàn thành ghi ngày.', 'mo')}
<ul><li><b>Lưu trữ ›</b>: việc xong hơn 30 ngày (lọc theo ngày, theo tab) và việc <b>Đã xoá</b> (khôi phục được).</li></ul>
${hinh('c11-luu-tru', 'Lưu trữ › Công việc: lọc Ngày hoàn thành, theo nhóm việc.')}` },
    { id: 'hoi', ten: 'Nút ? Hướng dẫn', html: `
<div class="hai"><div>${hinh('c10-huong-dan', 'Hướng dẫn › Tôi muốn…: việc của vai theo nhịp.')}</div><div>
<ul>
<li>Bấm <b>?</b> đầu trang: <b>Trang này</b> (việc làm ở màn đang mở) · <b>Tôi muốn…</b> (mọi việc của vai, lọc theo nhịp Hằng ngày · Sau tuần Test · 2 tuần một lần · Hằng tháng · Khi có) · <b>Trường hợp</b>.</li>
<li>Ô tìm: gõ “hạn”, “vắng”, “chuyển lớp”… ra đúng việc; việc của vai khác hiện một dòng “việc của …”.</li>
<li>Mỗi việc một thẻ: Khi có · Bấm gì · Xong khi · Hạn · Làm sai · Sau đó; <b>Chỉ cho tôi</b> khoanh chỗ bấm trên trang.</li>
<li>Quản lý, Quản trị: chọn vai khác để xem hướng dẫn của vai đó.</li>
</ul></div></div>` },
  ],
});

// ───────────── GV + GVCN ─────────────
trang({
  tep: 'So-tay-GV.html', tieuDe: 'Sổ tay GV, GVCN', h1: 'Sổ tay GV và GVCN', phu: 'Việc của giáo viên bộ môn và giáo viên chủ nhiệm',
  chuong: [
    { id: 'nhip', ten: 'Nhịp làm việc', html: `
<p>Mở <b>Công việc</b> mỗi ngày. GV bộ môn làm điểm, Case, PA của kỹ năng mình dạy. GVCN làm thêm việc có nhãn <b>GVCN</b>: Ý thức, Phối hợp SOS, chuyển lớp, cuối khoá.</p>
${bangNhip('gv')}
${hinh('g01-case', 'Công việc của GVCN › Case &amp; phương án: Mô tả Case, Phương án, Kết quả PA; bên phải Lớp của tôi.', 'mo')}
${XEM_CHUNG}` },
    { id: 'viec', ten: 'Việc của GV, GVCN', html: viecCuaVai('gv', 'gv', {
      'nhap-diem': ['g02-nhap-diem', 'Nhập điểm MT1 một lớp: mỗi HV một dòng, Việc tiếp ›.', 'nho'],
      'mo-ta-case': ['g03-mo-ta', 'Mô tả Case 5 HV: chọn Nhóm nguyên nhân, gõ Mô tả; HV tiếp ›.', 'nho'],
      'xac-nhan-pa': ['g04-pa', 'Phương án: Xác nhận PA hoặc Xác nhận cả n HV.', 'nho'],
      'ket-qua-pa': ['g05-kq-pa', 'Kết quả PA: Tiến triển, Nhận xét, Quyết định; mỗi HV ghi riêng.', 'nho'],
      'xu-ly-vi-pham': ['g06-vi-pham', 'Xử lý vi phạm nhiều HV: mỗi HV một dòng, Sửa riêng.', 'nho'],
      'ban-giao': ['g08-ban-giao', 'Bàn giao chuyển lớp: mỗi HV một dòng; ghi phần môn, Nhận xét; Xác nhận.', 'nho'],
      'bao-cao-ph': ['g09-bc-ph', 'Báo cáo PH: tab Chung · kỹ năng; mỗi tiêu chí một hàng mức; Lưu · HV tiếp ›.', 'nho'],
    }) },
    { id: 'truong-hop', ten: 'Trường hợp hay gặp', html: truongHop('gv') },
    { id: 'khong', ten: 'Không phải việc của GV', lien: true, html: khongPhai('gv') },
  ],
});

// ───────────── Head + GĐCN + QT ─────────────
const qlIds = new Set(HUONG_DAN.ql.lam.map((v) => v.id));
const qlTh = new Set((HUONG_DAN.ql.tinhHuong ?? []).map((t) => t.id));
trang({
  tep: 'So-tay-Head.html', tieuDe: 'Sổ tay Head, GĐCN, Quản trị', h1: 'Sổ tay Head, GĐCN<br>và Quản trị', phu: 'Theo dõi, duyệt, làm thay trong chi nhánh',
  chuong: [
    { id: 'nhip', ten: 'Nhịp làm việc của Head', html: `
<p>Mỗi sáng: <b>Tổng quan</b> (người quá hạn, Chờ duyệt, HV SOS) rồi <b>Công việc</b>. Head thấy việc cả chi nhánh: <b>Của tôi · Của GV · Tất cả</b>; làm thay được mọi việc, lịch sử ghi tên bạn, việc vẫn của người giữ.</p>
${bangNhip('ql')}
<div class="hai2">${hinh('h01-tong-quan', 'Tổng quan của Head: Người quá hạn, Chờ duyệt, HV SOS cần chú ý; bảng người quá hạn, Lớp cần chú ý.')}
${hinh('h03-cua-gv', 'Công việc › Của GV: việc của GV trong chi nhánh, cột Phụ trách; Chọn người để xem một người.')}</div>
${XEM_CHUNG}` },
    { id: 'viec', ten: 'Việc của Head', html: viecCuaVai('ql', 'ql', {
      duyet: ['h02-cho-duyet', 'Chờ duyệt: lọc theo loại; mỗi thẻ Từ chối · Duyệt.', ''],
      'chot-lo-trinh': ['h04-chot', 'Chốt lộ trình cuối khoá: mỗi HV chọn Bước tiếp, Lớp mới, Tuần.', 'nho'],
    }) },
    { id: 'truong-hop', ten: 'Trường hợp hay gặp', html: truongHop('ql') },
    { id: 'gdcn', ten: 'GĐCN', html: `
<p>GĐCN theo dõi chi nhánh như Head: <b>Tổng quan</b>, <b>Công việc</b> (Của tôi · Tất cả), <b>Phân tích</b>. Mọi việc SOS của chi nhánh tự có GĐCN ở <b>Theo dõi</b>: xem ở <b>Đang theo dõi</b>, bấm dòng xem cả tuyến.</p>
<table class="the">
<tr><th>Việc của GĐCN</th><td><b>GĐCN/CX ghi kết quả họp</b> — bước của tuyến SOS khi GVCN chọn Meeting CX/GĐCN.</td></tr>
<tr><th>Khi có</th><td>HV lên SOS và GVCN giữ Meeting. Có cùng lúc với các bước khác (TVV trao đổi với PH, BPXL xếp lịch họp).</td></tr>
<tr><th>Bấm gì</th><td><ol class="buoc"><li>Công việc › <b>Ý thức &amp; phối hợp</b> › Phối hợp SOS, bấm dòng <b>GĐCN/CX ghi kết quả họp</b>.</li><li>Đọc <b>Mô tả việc chính</b> (điểm, kỹ năng trượt, kỳ vọng), xem lịch họp ở Tuyến.</li><li>Họp xong: ghi <b>Kết quả / ghi chú</b>, bấm <b>Hoàn thành</b>.</li></ol></td></tr>
<tr><th>Người làm</th><td>Mặc định GĐCN; chưa có GĐCN: CX, rồi Head. GĐCN / Head đổi sang CX ở ô <b>Phụ trách</b>.</td></tr>
<tr><th>Làm sai</th><td><b>Hoàn tác</b>; về sau: <b>Mở lại</b>, sửa Kết quả.</td></tr>
</table>
${hinh('h05-gdcn-hop', 'GĐCN/CX ghi kết quả họp: Mô tả việc chính SOS, Mô tả việc con, Kết quả / ghi chú.', 'nua')}` },
    { id: 'qt', ten: 'Quản trị hệ thống', html: `
<p>Quản trị làm được mọi việc của Head ở mọi chi nhánh (Công việc mặc định <b>Tất cả</b> chi nhánh), thêm các việc dưới đây.</p>
${viecCuaVai('qt', 'qt', {}, qlIds)}
<h3>Trường hợp hay gặp</h3>${truongHop('qt', qlTh)}` },
  ],
});

// ───────────── TVV + CX ─────────────
const tvvIds = new Set(HUONG_DAN.tvv.lam.map((v) => v.id));
const tvvTh = new Set((HUONG_DAN.tvv.tinhHuong ?? []).map((t) => t.id));
trang({
  tep: 'So-tay-TVV-CX.html', tieuDe: 'Sổ tay TVV, CX', h1: 'Sổ tay TVV, Lead TVV<br>và CX', phu: 'Trao đổi với PH, thi thật, hồ sơ HV',
  chuong: [
    { id: 'nhip', ten: 'Nhịp làm việc của TVV', html: `
<p>Đăng nhập là vào <b>Công việc</b>: việc của bạn ở các tab <b>Ý thức &amp; phối hợp</b> (Trao đổi với PH) · <b>Hồ sơ &amp; lộ trình</b> (Chuyển lớp, Thi thật, Bổ sung hồ sơ) · <b>Vận hành</b>. Bên phải: <b>HV của tôi</b>.</p>
${bangNhip('tvv')}
${hinh('t01-cong-viec', 'Công việc của TVV: Trao đổi với PH (mọi nguồn trên một danh sách); bên phải HV của tôi.', 'mo')}
${XEM_CHUNG}` },
    { id: 'viec', ten: 'Việc của TVV', html: viecCuaVai('tvv', 'tvv', {
      'bao-ph': ['t02-bao-ph', 'Trao đổi với PH · Vi phạm: Mô tả, Kết quả, Tuyến; GV sửa vi phạm thì có dòng “Chờ GV sửa”.', 'nho'],
      'bao-ph-meeting': ['t03-nhom', 'Trao đổi với PH nhiều HV: Kết quả chung, Ghi kết quả chung · Hoàn thành n HV.', 'nho'],
      'bo-sung': ['t05-bo-sung', 'Bổ sung hồ sơ: mỗi HV một dòng, gõ ô còn thiếu.', 'nho'],
    }) },
    { id: 'lead', ten: 'Lead TVV', lien: true, html: `
<ul>
<li>Hàng lọc có <b>Của tôi · Của TVV · Tất cả</b>: việc của TVV trong đội; một người: <b>Chọn TVV</b>.</li>
<li>Làm thay ngay trong panel việc của TVV; đổi người, hạn ở ô <b>Phụ trách</b>, <b>Hạn</b>.</li>
<li>Việc TVV quá hạn: bạn nhận tin, việc vẫn của TVV.</li>
</ul>
${hinh('t04-lead', 'Lead TVV › Hồ sơ &amp; lộ trình › Tất cả: Chuyển lớp của mọi TVV, cột Phụ trách.', 'mo')}` },
    { id: 'truong-hop', ten: 'Trường hợp hay gặp', html: truongHop('tvv') },
    { id: 'khong', ten: 'Không phải việc của TVV', lien: true, html: khongPhai('tvv') },
    { id: 'cx', ten: 'CX', html: `
<p>CX theo dõi HV mọi chi nhánh: <b>Tổng quan</b> mỗi sáng, <b>Công việc</b> (mặc định Tất cả chi nhánh; <b>Chi nhánh</b> để chọn một). Làm được việc của TVV khi cần; việc riêng của CX:</p>
${hinh('t06-cx', 'Công việc của CX: Của tôi · Của GV · Tất cả, ô Chi nhánh, Trạng thái, Lưu trữ ›.', 'mo')}
${viecCuaVai('cx', 'cx', {}, tvvIds)}
<h3>Trường hợp hay gặp</h3>${truongHop('cx', tvvTh)}
<h3>Không phải việc của CX</h3>${khongPhai('cx')}` },
  ],
});

// ───────────── BPXL + Admin ─────────────
const bpIds = new Set(HUONG_DAN.bpxl.lam.map((v) => v.id));
trang({
  tep: 'So-tay-BPXL-Admin.html', tieuDe: 'Sổ tay BPXL, Admin', h1: 'Sổ tay BPXL, Lead BPXL<br>và Admin', phu: 'Lịch Test, lịch họp, điểm, Báo cáo PH',
  chuong: [
    { id: 'nhip', ten: 'Nhịp làm việc của BPXL', html: `
<p>Việc của BPXL ở <b>Test › Kế hoạch Test</b> (xếp, dời lịch MT) và <b>Công việc</b>: <b>Ý thức &amp; phối hợp</b> (Xếp lịch họp) · <b>Hồ sơ &amp; lộ trình</b> (Nhận thông tin chuyển lớp, đổi GV).</p>
${bangNhip('bpxl')}
${hinh('b01-bpxl', 'Công việc của BPXL: Phối hợp SOS › Xếp lịch họp CX/GĐCN.')}
${XEM_CHUNG}` },
    { id: 'viec', ten: 'Việc của BPXL', html: viecCuaVai('bpxl', 'bpxl', {
      'xep-lich-hop': ['b02-xep-hop', 'Xếp lịch họp: Mô tả việc chính SOS, Ngày giờ họp (tuỳ chọn), Hoàn thành.', 'nho'],
      'nhan-tin': ['b03-nhan-tin', 'BPXL nhận thông tin chuyển lớp: GV lớp mới theo môn.', 'nho'],
    }) + `<h3>Lead BPXL</h3><ul><li>Hàng lọc có <b>Của tôi · Của BPXL · Tất cả</b>; một người: chọn ở ô cạnh đó.</li><li>Làm thay, đổi người, đổi hạn ngay trong panel việc.</li></ul>` },
    { id: 'khong', ten: 'Không phải việc của BPXL', lien: true, html: khongPhai('bpxl') },
    { id: 'admin', ten: 'Admin: nhịp làm việc', html: `
<p>Admin theo dõi điểm và Báo cáo PH của chi nhánh. Công việc của Admin có ba tab: <b>Tất cả</b> · <b>Điểm</b> · <b>Báo cáo PH</b>; hàng lọc có <b>Trạng thái</b> và <b>Lưu trữ ›</b>.</p>
${bangNhip('admin')}
<p class="nho">Xếp, dời lịch MT · Xem Test tuần này · Sửa lịch lớp thường: làm như BPXL (mục 2).</p>
${hinh('b04-admin', 'Công việc của Admin: Tất cả · Điểm · Báo cáo PH; bài chấm của mọi lớp, quá hạn đỏ.', 'mo')}` },
    { id: 'admin-viec', ten: 'Việc của Admin', html: viecCuaVai('admin', 'admin', {
      'theo-doi-bc-ph': ['b05-admin-dot', 'Báo cáo PH một đợt: số lớp đủ / thiếu, từng phần còn mấy ngày.', 'nho'],
    }, bpIds) + '<h3>Trường hợp hay gặp</h3>' + truongHop('admin') + `<h3>Không phải việc của Admin</h3>${khongPhai('admin')}` },
  ],
});
