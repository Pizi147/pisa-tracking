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

/** Việc máy tự tạo trong Công việc (có loại việc web), trừ việc người khác giao tay. */
const tuDen = (v) => v.viecWeb?.length && !['mgmt'].includes(v.viecWeb[0]);

/** Một bước của mạch: tiêu đề, đoạn giải thích, ảnh (tuỳ chọn). */
const buoc = (tieu, chu, anh) => `<div class="buoc-m"><h4>${tieu}</h4>${chu}${anh ? hinh(...anh) : ''}</div>`;
const mach = (...b) => `<div class="mach">${b.join('')}</div>`;

function the(v, nhan) {
  const dong = (k, x) => (x ? `<tr><th>${k}</th><td>${x}</td></tr>` : '');
  return `<div class="tv" id="${nhan}-${v.id}">
  <h4>${fx(v.ten)}${v.chiGvcn ? ' <span class="nhan">GVCN</span>' : ''}${v.chiS ? ' <span class="nhan">GV Speaking</span>' : ''}${tuDen(v) ? ' <span class="loai tu">Việc tự đến</span>' : ''}</h4>
  <table class="the">${dong(tuDen(v) ? 'Khi nào đến' : 'Khi cần', fx(v.khiCo))}
  ${dong('Ở đâu', fx(v.loiChinh.chu) + (v.loiChinh.chi?.chu ? ': ' + fx(v.loiChinh.chi.chu) : ''))}
  <tr><th>Làm thế nào</th><td><ol class="buoc">${v.buoc.map((b) => `<li>${fx(b)}</li>`).join('')}</ol></td></tr>
  ${dong('Xong khi', fx(v.xong))}${dong('Hạn', han(v.han))}${dong('Tiếp theo', fx(v.sau))}${dong('Nếu nhầm', fx(v.sai))}${(v.khongDuoc ?? []).map((k) => dong('Lưu ý', fx(k))).join('')}</table></div>`;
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

const tieuTH = (h) => (h ? '<h3>Trường hợp hay gặp</h3>' + h : '');
const khongPhai = (vai) => `<ul class="khong">${(HUONG_DAN[vai].vaiKhac ?? []).map((k) => `<li>${fx(k.ten)} — <b>${fx(k.cua)}</b></li>`).join('')}</ul>`;

function trang({ tep, tieuDe, h1, phu, chuong }) {
  const ml = chuong.map((c, i) => `<li><a href="#${c.id}">${c.ten}</a></li>`).join('');
  const than = chuong.map((c, i) => `<section class="chuong${c.lien ? ' lien' : ''}${c.trang ? ' trang' : ''}" id="${c.id}"><h2>${i + 1}. ${c.ten}</h2>${c.html}</section>`).join('\n');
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
    { id: 'tu-sinh', trang: true, ten: 'Việc tự sinh: khi nào, ở đâu', html: `
<p>Phần lớn việc trong Công việc do <b>máy tự tạo</b> khi có một sự việc: đến tuần Test, HV dưới kỳ vọng, HV lên SOS, có vi phạm, HV chuyển lớp, HV đi thi… Không cần ai giao: việc tự hiện ở đúng tab, kèm chuông, có sẵn người làm và hạn. Làm xong thì máy tạo tiếp việc cho người sau.</p>
<p>Mỗi việc tự sinh có <b>một người nhận</b>, chọn theo vai: GV dạy kỹ năng đó, GVCN của lớp, TVV của HV, BPXL của chi nhánh… Vai có nhiều người: người đang ít việc mở nhất (bằng nhau: người được gán vai sớm hơn). Việc xếp lịch về BPXL đã nhận lớp đó. Không có ai đúng vai: máy chuyển cho người dự phòng của việc (thường là Head chi nhánh).</p>
<h3>Năm chuỗi việc hay gặp</h3>
${mach(
  buoc('Test → Case → Phương án', `<p><b>Thứ Hai tuần Test</b>: GV có <b>Nhập điểm</b> (tab Chấm bài), hạn thứ Tư tuần sau. Lượt chốt, HV dưới kỳ vọng: GV kỹ năng đó có <b>Mô tả Case</b> hoặc <b>Xác nhận Case</b> (tab Case &amp; phương án), rồi <b>Xác nhận PA</b>. PA chạy theo kỳ 2 tuần: mỗi kỳ có <b>Ghi kết quả PA</b>. Kết quả cuối đạt: Case tự hoàn thành. HV chuyển lớp: GV mới có <b>Nhận Case</b> (Tiếp tục hoặc Dừng).</p>`, ['g01-case', 'Tab Case &amp; phương án: Mô tả Case, Phương án, Kết quả PA.', 'nua']),
  buoc('Mock Test có SOS → Phối hợp SOS', `<p>Lượt Mock FT chốt, HV lên SOS: GVCN có việc chính <b>SOS · tên HV</b> (Ý thức &amp; phối hợp › Phối hợp SOS). <b>Cùng lúc</b>, máy tạo các việc con theo mức SOS: GVCN <b>Phối hợp SOS</b> (xác nhận từng HV) · TVV <b>Trao đổi với PH</b> · BPXL <b>Xếp lịch họp</b> · GĐCN/CX <b>ghi kết quả họp</b>. Ai có việc của mình thì làm ngay, không chờ nhau. Việc con cuối xong: việc chính <b>tự xong</b>. Mọi người trong tuyến xem tiến độ ở khối <b>Tuyến</b> của panel.</p>`, ['c04-tuyen', 'Tuyến SOS: Cùng lúc · 4 bước, Xong 1/4; mỗi bước một người, một hạn.', 'nua']),
  buoc('Vi phạm → Xử lý → Trao đổi với PH', `<p>GV ghi vi phạm ở hồ sơ lớp: GVCN có <b>Xử lý vi phạm</b> (Ý thức &amp; phối hợp › Vi phạm), hạn 5 ngày. Chọn <b>Chỉ ghi nhận</b> hoặc xử lý (chọn bậc, <b>Lưu xử lý</b>). Lưu xong: TVV có ngay <b>Trao đổi với PH</b>. Bậc khác mặc định thì chờ Head duyệt; duyệt xong GVCN có <b>Ghi "Đã thực hiện"</b>. TVV thấy vi phạm ghi sai: <b>Trả lại</b>, GV đã ghi có việc sửa.</p>`),
  buoc('Chuyển lớp, đổi GV', `<p>Head ra quyết định chuyển lớp "Từ tuần …" (chuyển "ngay hôm nay" thì không tạo việc). Máy tạo cùng lúc: GVCN lớp cũ <b>Bàn giao chuyển lớp</b> (GV bộ môn ghi phần môn mình) · BPXL <b>Nhận thông tin chuyển lớp</b> · TVV <b>Trao đổi với PH</b>. Hạn: Chủ nhật tuần ra quyết định. HV vẫn chuyển đúng tuần dù việc chưa xong. Đổi GV có tích <b>Tạo việc bàn giao</b>: GV cũ có <b>Bàn giao đổi GV</b>, BPXL nhận thông tin.</p>`, ['g08-ban-giao', 'Bàn giao chuyển lớp: mỗi HV một dòng; ghi phần môn, Nhận xét; Xác nhận.', 'nua']),
  buoc('HV đi thi thật → bước tiếp', `<p><b>Ngày sau ngày thi</b> của HV FT: TVV có <b>Cập nhật kết quả thi thật</b> (hạn 14 ngày tính cả ngày thi). Có kết quả: <b>Chọn bước tiếp</b> (Tạm dừng, Kết thúc học, Học tiếp, Lộ trình mới), hạn 7 ngày. Thi thật không tự kết thúc lộ trình: phải chọn bước tiếp.</p>`),
)}
<h3>Các việc tự sinh khác</h3>
<table class="the">
<tr><th>Báo cáo PH</th><td>Đợt báo cáo mở: GV có một dòng mỗi lớp ở tab <b>Vận hành</b> (lớp FT: từ ngày 20, hạn ngày 30; lớp thường: thứ Hai tuần Test, hạn thứ Ba tuần sau). Admin có <b>Theo dõi Báo cáo PH</b> của chi nhánh; quá hạn hơn 7 ngày: Head có <b>Báo cáo PH quá hạn</b>.</td></tr>
<tr><th>Hồ sơ HV</th><td>HV thiếu ngày sinh, email, tuần bắt đầu hoặc Target: TVV có <b>Bổ sung hồ sơ thiếu</b>. HV học ở trung tâm trước khi có web: GVCN có <b>Xác nhận cấp bậc vi phạm HV cũ</b>.</td></tr>
<tr><th>HV mới, lộ trình mới</th><td>Người thêm HV để tích <b>Tạo việc</b> (mặc định bật): GVCN và BPXL <b>nhận thông tin</b>. Không tích: chỉ có chuông. Head chi nhánh nhận chuông HV mới (trừ khi Head tự thêm).</td></tr>
<tr><th>Hỏi tình hình</th><td>TVV hoặc Head hỏi về một HV (nút <b>+ Task</b>): GVCN có <b>Tình hình học tập</b>, hạn 3 ngày; 7 ngày không trả lời thì máy chốt "Không có trả lời".</td></tr>
<tr><th>Cuối khoá</th><td>Lớp thường, từ thứ Hai tuần trước Final: Head có <b>Chốt lộ trình</b>. Lớp FOU, BE, ELE có HV lên FT: Head có <b>Chốt Kết quả đầu ra</b>.</td></tr>
<tr><th>Thiếu người, thiếu lịch</th><td>Case chưa có người phụ trách: Head có <b>Phân công</b>. PA cần MT kế hoặc ngày thi mà chưa có: <b>Xếp lịch MT, nhập ngày thi cho PA</b>.</td></tr>
<tr><th>Cần duyệt</th><td>Đề xuất PA khác, sửa thông tin HV, chuyển lớp, xin xoá, xử lý vi phạm khác mặc định: vào <b>Chờ duyệt</b> của Head; quá hạn thì máy làm theo luật.</td></tr>
</table>
<h3>Quá hạn</h3>
<p>Việc quá hạn vẫn của người giữ, vẫn làm được; hạn tô đỏ, có ⚠, người giữ nhận một chuông ngày đầu quá hạn. Từ 7 ngày: người theo dõi theo vai (Lead TVV, Lead BPXL, GĐCN; không có thì Head) tự vào <b>Đang theo dõi</b> và nhận một chuông. Bốn việc còn gửi thẻ <b>Báo Head</b>: Xác nhận Case, Xử lý vi phạm, Bàn giao chuyển lớp, Mini Test chưa đạt.</p>
<h3>Khi HV đổi trạng thái</h3>
<ul>
<li><b>Tạm dừng</b>: việc Phối hợp SOS, Trao đổi với PH, Tình hình học tập tự đóng; Case, PA vào <b>Thùng rác</b>. <b>Quay lại học</b>: Case trở lại. Hoàn tác Tạm dừng: các việc vừa đóng mở lại.</li>
<li><b>Kết thúc học</b>: các việc trên đóng, Case đóng với lý do "Học viên kết thúc khoá".</li>
<li><b>Chuyển lớp</b>: Case, PA ở GV cũ tới hết kỳ cuối rồi sang GV mới (Nhận Case). Vi phạm chưa xử lý về GVCN mới.</li>
<li><b>Lộ trình mới</b>: Case, PA của lộ trình cũ tự đóng.</li>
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
<tr><th>Bình luận</th><td>Hỏi, trả lời ngay trong việc.</td></tr>
<tr><th>Nhật ký</th><td>Người giao · Theo dõi · Lịch sử: ai làm gì, lúc nào.</td></tr>
<tr><th>Chân panel</th><td><b>Đóng</b> · <b>Việc tiếp ›</b> (sang việc sau, không về danh sách).</td></tr>
</table>
<h3>Tuyến và việc con</h3>
${hinh('c04-tuyen', 'Tuyến SOS: “Cùng lúc · 4 bước”, Xong 1/4; mỗi bước một người, một hạn; + Việc con.', 'nua')}
<ul>
<li><b>Tuyến</b>: các bước của cả câu chuyện (vd SOS: GVCN phối hợp · TVV trao đổi với PH · BPXL xếp lịch họp · GĐCN/CX ghi kết quả họp), ai làm, hạn. Đầu khối ghi <b>Xong n/m</b>. Bấm một bước xem bước đó.</li>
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
<p>Người nhận thấy việc ở <b>Vận hành › Việc được giao</b> + chuông. Bạn theo dõi việc ở <b>Đang theo dõi</b>; việc xong, dừng hoặc quá hạn thì bạn nhận tin.</p>
<p class="luu-y">Người nhận cần thêm ngày: bấm Hạn › <b>Đề nghị hạn mới</b>. Hỏi người giao: viết ở <b>Bình luận</b>.</p>` },
    { id: 'chuong', ten: 'Chuông', html: `
<div class="hai"><div>${hinh('c07-chuong', 'Chuông: Tất cả · Đang theo dõi · Đã đánh dấu; ✓ đã xem, đánh dấu.')}</div><div>
<ul>
<li>Bấm chuông (thanh trên): tin mới ở trên; bấm tin mở đúng việc. Số trên tab trình duyệt = tin chưa đọc.</li>
<li>Tab <b>Tất cả</b> · <b>Đang theo dõi</b> (việc bạn theo dõi xong, dừng, quá hạn) · <b>Đã đánh dấu</b>.</li>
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
    { id: 'thay', ten: 'Mở web, bạn thấy gì', html: `
<p>Đăng nhập là vào trang <b>Công việc</b>. Đây là chỗ làm việc chính: mọi việc cần làm của bạn nằm ở đây, phần lớn do <b>máy tự tạo</b> khi có sự việc (đến tuần Test, HV dưới kỳ vọng, có vi phạm, HV chuyển lớp…). Bạn không phải nhớ việc: mở Công việc, làm từ trên xuống.</p>
${hinh('g01-case', 'Công việc của GVCN. Hàng tab trên cùng là năm nhóm việc; bên phải là Lớp của tôi.', 'mo')}
<ul>
<li><b>Hàng tab</b>: Chấm bài · Case &amp; phương án · Ý thức &amp; phối hợp · Hồ sơ &amp; lộ trình · Vận hành. Số cạnh tab là số việc còn phải làm. Tab không có việc thì ẩn.</li>
<li><b>Danh sách</b>: mỗi dòng là một việc của một HV hoặc một nhóm HV. Việc quá hạn lên đầu, hạn tô đỏ.</li>
<li><b>Lớp của tôi</b> (bên phải): mỗi lớp bạn dạy một dòng; ô số là việc của lớp đó, bấm để lọc.</li>
<li>Bấm một dòng: <b>panel việc</b> mở bên phải; làm xong ngay ở đó, không rời trang.</li>
</ul>
<p>GV bộ môn làm điểm, Case, phương án (PA) của kỹ năng mình dạy. GVCN làm thêm các việc có nhãn <span class="nhan">GVCN</span>: vi phạm, Phối hợp SOS, chuyển lớp, cuối khoá.</p>
${XEM_CHUNG}` },
    { id: 'mach', ten: 'Một vòng làm việc', html: `
<p>Thứ tự dưới đây là đường đi thường gặp của một kỳ học. Mỗi bước: việc gì tự đến, hiện ở đâu, bạn làm gì, rồi ai làm tiếp.</p>
${mach(
  buoc('Tuần Test: nhập điểm', `<p>Từ <b>thứ Hai tuần Test</b>, tab <b>Chấm bài</b> có việc <b>Nhập điểm</b> cho từng lớp, từng kỹ năng bạn dạy (Mock Test, Progress / Final, Checkpoint, Speaking). Bấm dòng, gõ điểm từng HV; HV vắng gõ <b>-</b>. Bấm <b>Lưu · bài tiếp ›</b>. Đủ điểm thì việc tự xong.</p>`, ['g11-cham-bai', 'Tab Chấm bài: Mock Test, Progress / Final, Checkpoint; việc quá hạn ở đầu.']),
  buoc('Lượt MT chốt: Case tự đến', `<p>Khi lượt Mock Test chốt, HV nào dưới kỳ vọng thì máy mở <b>Case</b> cho GV dạy kỹ năng đó. Việc hiện ở tab <b>Case &amp; phương án</b>: <b>Mô tả Case</b> (chọn nhóm nguyên nhân, viết vài dòng), rồi <b>Xác nhận PA</b> mà máy đề xuất theo quy chế. Muốn PA khác: chọn PA khác, Head duyệt.</p>`, ['g03-mo-ta', 'Mô tả Case nhiều HV: chọn Nhóm nguyên nhân, gõ Mô tả; HV tiếp ›.', 'nua']),
  buoc('Mỗi kỳ PA: ghi kết quả', `<p>PA chạy theo kỳ (thường 2 tuần). Từ Chủ nhật trước hạn, việc <b>Ghi kết quả PA</b> tự đến ở <b>Case &amp; phương án › Kết quả PA</b>. Ghi tiến triển, nhận xét, chọn tiếp tục hay kết thúc. Kết quả cuối đạt: Case hoàn thành.</p>`, ['g05-kq-pa', 'Kết quả PA: Tiến triển, Nhận xét, Quyết định; mỗi HV ghi riêng.', 'nua']),
  buoc('GVCN: vi phạm và SOS', `<p>Tab <b>Ý thức &amp; phối hợp</b> là việc của GVCN. GV khác ghi vi phạm cho HV lớp bạn → việc <b>Xử lý vi phạm</b>: không cần xử lý thì <b>Chỉ ghi nhận</b>; cần thì <b>Xử lý vi phạm</b>, chọn bậc, <b>Lưu xử lý</b> (bậc khác mặc định: <b>Gửi Head duyệt</b>). Nâng bậc thì TVV có việc Trao đổi với PH.</p>
<p>Lượt Mock có HV lên <b>SOS</b> → việc <b>Phối hợp SOS</b> cho GVCN: bấm <b>Phối hợp</b> ở dòng lớp, <b>Xác nhận</b> từng HV (ngày, nội dung), <b>Lưu</b>. Cùng lúc, TVV trao đổi với PH, BPXL xếp lịch họp, GĐCN/CX ghi kết quả họp; không ai chờ ai. Bạn xem tiến độ ở khối <b>Tuyến</b> hoặc <b>Đang theo dõi</b>.</p>`, ['g12-y-thuc', 'Tab Ý thức &amp; phối hợp: Vi phạm, Phối hợp SOS; bên phải Lớp của tôi.']),
  buoc('Khi có: chuyển lớp, hỏi tình hình', `<p>Head quyết định HV chuyển lớp → việc <b>Bàn giao chuyển lớp</b> ở tab <b>Hồ sơ &amp; lộ trình</b>: GV mỗi môn một câu, GVCN viết nhận xét rồi <b>GVCN xác nhận bàn giao</b>. TVV hoặc Head hỏi về một HV → việc <b>Tình hình học tập</b> ở Ý thức &amp; phối hợp: gõ kết quả, <b>Lưu · gửi TVV</b>.</p>`, ['g08-ban-giao', 'Bàn giao chuyển lớp: mỗi HV một dòng; ghi phần môn, Nhận xét; Xác nhận.', 'nua']),
  buoc('Hằng tháng: Báo cáo PH', `<p>Đợt báo cáo phụ huynh mở → tab <b>Vận hành</b> có <b>Viết Báo cáo PH</b>: GV viết phần môn mình, GVCN viết phần Chung. Xong thì Admin xuất gửi phụ huynh. Việc người khác giao cho bạn (nút + Giao việc) cũng ở Vận hành.</p>`, ['g14-van-hanh', 'Tab Vận hành: Báo cáo PH theo đợt, Yêu cầu của tôi.']),
  buoc('Xong việc thì sao', `<p>Việc xong rời danh sách <b>Chưa hoàn thành</b>, sang <b>Đã hoàn thành</b> (30 ngày), vẫn mở lại, sửa được. Người làm bước sau nhận việc và chuông. Bấm nhầm: <b>Hoàn tác</b>.</p>`),
)}` },
    { id: 'viec', trang: true, ten: 'Từng việc của GV, GVCN', html: `<p>Đủ mọi việc, xếp theo nhịp, cùng tên và thứ tự với nút <b>?</b> trên web. Nhãn <span class="loai tu">Việc tự đến</span>: máy tự tạo, bạn chỉ cần làm.</p>` + viecCuaVai('gv', 'gv', {
      'nhap-diem': ['g02-nhap-diem', 'Nhập điểm MT1 một lớp: mỗi HV một dòng, Việc tiếp ›.', 'nua'],
      'xac-nhan-pa': ['g04-pa', 'Phương án: Xác nhận PA hoặc Xác nhận cả n HV.', 'nua'],
      'xu-ly-vi-pham': ['g06-vi-pham', 'Xử lý vi phạm nhiều HV: mỗi HV một dòng, Sửa riêng.', 'nua'],
      'phoi-hop-sos': ['g15-sos', 'Panel Phối hợp SOS: Mô tả việc chính (điểm, kỹ năng trượt, ai làm gì), Tuyến cùng lúc.', 'nua'],
      'tinh-hinh': ['g10-tinh-hinh', 'Tình hình học tập do TVV hỏi: Mô tả, Kết quả / ghi chú, Tuyến 2 bước.', 'nua'],
      'bao-cao-ph': ['g09-bc-ph', 'Báo cáo PH: tab Chung · kỹ năng; mỗi tiêu chí một hàng mức; Lưu · HV tiếp ›.', 'nua'],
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
    { id: 'thay', ten: 'Mở web, bạn thấy gì', html: `
<p>Head có hai trang chính. <b>Tổng quan</b> cho biết chi nhánh đang ổn hay không: ai quá hạn, bao nhiêu yêu cầu chờ duyệt, HV nào SOS. <b>Công việc</b> là nơi làm: việc của bạn và việc của mọi GV, TVV trong chi nhánh.</p>
${hinh('h01-tong-quan', 'Tổng quan của Head: Người quá hạn, Chờ duyệt, HV SOS cần chú ý; bảng người quá hạn, Lớp cần chú ý.', 'mo')}
<ul>
<li>Trên Tổng quan, mọi ô số bấm được: mở đúng danh sách tạo nên số đó.</li>
<li>Trên Công việc, hàng lọc có <b>Của tôi · Của GV · Tất cả</b>; xem một người: <b>Chọn người</b>.</li>
<li>Head <b>làm thay</b> được mọi việc: lịch sử ghi tên bạn, việc vẫn thuộc người giữ.</li>
</ul>
${XEM_CHUNG}` },
    { id: 'mach', ten: 'Một vòng làm việc', html: mach(
  buoc('Mỗi sáng: Tổng quan', `<p>Mở <b>Tổng quan</b>. Ba ô đầu: <b>Người quá hạn</b>, <b>Chờ duyệt</b>, <b>HV SOS cần chú ý</b>. Bấm số để xem danh sách; bấm tên người để mở việc của người đó. Bảng dưới: người quá hạn, lớp cần chú ý.</p>`),
  buoc('Duyệt yêu cầu', `<p>GV, TVV gửi yêu cầu cần Head quyết: PA khác quy chế, sửa thông tin HV, chuyển lớp, xin xoá, xử lý vi phạm khác mặc định… Tất cả ở <b>Chờ duyệt</b> (bên phải hàng tab Công việc). Đọc dòng <b>Nếu duyệt</b>, bấm <b>Duyệt</b> hoặc <b>Từ chối…</b> kèm lý do; người gửi nhận chuông. Quá hạn mà Head chưa quyết thì máy làm theo luật (ví dụ PA của GV chạy).</p>`, ['h02-cho-duyet', 'Chờ duyệt: lọc theo loại; mỗi thẻ Từ chối · Duyệt.', 'nua']),
  buoc('Theo dõi việc của GV', `<p>Công việc › <b>Của GV</b>: việc của mọi GV trong chi nhánh, cột Phụ trách cho biết ai giữ. Việc quá hạn vẫn của người giữ. Quá hạn từ 7 ngày: người theo dõi theo vai (Lead TVV, Lead BPXL, GĐCN; không có thì Head) tự vào <b>Đang theo dõi</b> và nhận một chuông. Bốn việc quá hạn còn gửi thẻ <b>Báo Head</b> vào Chờ duyệt: Xác nhận Case, Xử lý vi phạm, Bàn giao chuyển lớp, Mini Test chưa đạt. Cần thì mở việc, đổi <b>Phụ trách</b>, <b>Hạn</b>, hoặc làm thay.</p>`, ['h03-cua-gv', 'Công việc › Của GV: việc của GV trong chi nhánh, cột Phụ trách; Chọn người để xem một người.', 'nua']),
  buoc('Việc tự đến cho Head', `<p>Máy giao thẳng cho Head khi không có người hợp lệ hoặc cần người quản lý: <b>Phân công người phụ trách Case</b> (lớp chưa có GV môn đó), <b>Xếp lịch MT, nhập ngày thi cho PA</b>, <b>Báo cáo PH quá hạn</b>. Có HV mới vào chi nhánh: một chuông cho mỗi nhóm HV. Việc hiện ở tab <b>Hồ sơ &amp; lộ trình</b> và <b>Vận hành</b>.</p>`),
  buoc('Chuyển lớp, đổi GV', `<p>Head ra quyết định chuyển lớp ở hồ sơ HV (hoặc duyệt đề xuất). Máy tạo cùng lúc: GV bàn giao cho lớp mới, BPXL nhận thông tin xếp lịch, TVV trao đổi với PH. Head theo dõi ở <b>Đang theo dõi</b>.</p>`),
  buoc('Lớp sắp hết khoá', `<p>Từ thứ Hai tuần trước tuần Final, lớp thường có việc <b>Chốt lộ trình cuối khoá</b>: mỗi HV chọn Bước tiếp, lớp mới, tuần. Thứ Hai tuần bắt đầu, máy chuyển lớp. Lớp FOU, BE, ELE có HV lên FT: <b>Chốt Kết quả đầu ra</b>.</p>`, ['h04-chot', 'Chốt lộ trình cuối khoá: mỗi HV chọn Bước tiếp, Lớp mới, Tuần.', 'nua']),
) },
    { id: 'viec', trang: true, ten: 'Việc của Head', html: viecCuaVai('ql', 'ql', {
    }) },
    { id: 'truong-hop', ten: 'Trường hợp hay gặp', html: truongHop('ql') },
    { id: 'gdcn', trang: true, ten: 'GĐCN', html: `
<p>GĐCN theo dõi chi nhánh như Head: <b>Tổng quan</b>, <b>Công việc</b> (Của tôi · Tất cả), <b>Phân tích</b>. Mọi việc SOS của chi nhánh tự có GĐCN ở <b>Theo dõi</b>: xem ở <b>Đang theo dõi</b>, bấm dòng xem cả tuyến.</p>
<table class="the">
<tr><th>Việc của GĐCN</th><td><b>GĐCN/CX ghi kết quả họp</b> — bước của tuyến SOS khi mức SOS cần họp CX/GĐCN.</td></tr>
<tr><th>Khi có</th><td>HV lên SOS sau lượt Mock: việc sinh ngay, cùng lúc với các bước khác (TVV trao đổi với PH, BPXL xếp lịch họp).</td></tr>
<tr><th>Bấm gì</th><td><ol class="buoc"><li>Công việc › <b>Ý thức &amp; phối hợp</b> › Phối hợp SOS, bấm dòng <b>GĐCN/CX ghi kết quả họp</b>.</li><li>Đọc <b>Mô tả việc chính</b> (điểm, kỹ năng trượt, kỳ vọng), xem lịch họp ở Tuyến.</li><li>Họp xong: ghi <b>Kết quả / ghi chú</b>, bấm <b>Hoàn thành</b>.</li></ol></td></tr>
<tr><th>Người làm</th><td>Mặc định GĐCN; chưa có GĐCN: CX, rồi Head. GĐCN / Head đổi sang CX ở ô <b>Phụ trách</b>.</td></tr>
<tr><th>Làm sai</th><td><b>Hoàn tác</b>; về sau: <b>Mở lại</b>, sửa Kết quả.</td></tr>
</table>
${hinh('h05-gdcn-hop', 'GĐCN/CX ghi kết quả họp: Mô tả việc chính SOS, Mô tả việc con, Kết quả / ghi chú.', 'nua')}` },
    { id: 'qt', trang: true, ten: 'Quản trị hệ thống', html: `
<p>Quản trị làm được mọi việc của Head ở mọi chi nhánh (Công việc mặc định <b>Tất cả</b> chi nhánh), thêm các việc dưới đây.</p>
${viecCuaVai('qt', 'qt', {}, qlIds)}
${tieuTH(truongHop('qt', qlTh))}` },
  ],
});

// ───────────── TVV + CX ─────────────
const tvvIds = new Set(HUONG_DAN.tvv.lam.map((v) => v.id));
const tvvTh = new Set((HUONG_DAN.tvv.tinhHuong ?? []).map((t) => t.id));
trang({
  tep: 'So-tay-TVV-CX.html', tieuDe: 'Sổ tay TVV, CX', h1: 'Sổ tay TVV, Lead TVV<br>và CX', phu: 'Trao đổi với PH, thi thật, hồ sơ HV',
  chuong: [
    { id: 'thay', ten: 'Mở web, bạn thấy gì', html: `
<p>Đăng nhập là vào trang <b>Công việc</b>. TVV là người nói chuyện với phụ huynh, giữ hồ sơ HV và theo HV đi thi. Hầu hết việc của bạn do máy tự tạo khi GV, GVCN, Head làm xong phần của họ.</p>
${hinh('t01-cong-viec', 'Công việc của TVV: Trao đổi với PH (mọi nguồn trên một danh sách); bên phải HV của tôi.', 'mo')}
<ul>
<li><b>Ý thức &amp; phối hợp</b>: mọi việc <b>Trao đổi với PH</b>, dù đến từ vi phạm, SOS, chuyển lớp hay kết quả Test. Mỗi HV một việc; nguồn mới cộng thêm nội dung vào việc đang mở.</li>
<li><b>Hồ sơ &amp; lộ trình</b>: Sau thi (kết quả thi thật, chọn bước tiếp), Bổ sung hồ sơ.</li>
<li><b>Vận hành</b>: việc người khác giao cho bạn.</li>
<li><b>HV của tôi</b> (bên phải): HV bạn phụ trách, theo lớp; số SOS cạnh tên.</li>
</ul>
${XEM_CHUNG}` },
    { id: 'mach', ten: 'Một vòng làm việc', html: mach(
  buoc('Trao đổi với PH', `<p>Việc tự đến khi: GVCN lưu xử lý vi phạm, HV lên SOS, HV chuyển lớp, HV có kết quả Test cần báo, hoặc GV báo tình hình. Bấm dòng: panel có khối <b>Phụ huynh</b> (tên, số gọi). Gọi xong chọn <b>Đã báo PH</b> hoặc <b>Chưa liên hệ được</b>, gõ <b>Nội dung</b>, <b>Lưu · việc tiếp ›</b>. Hạn 5 ngày. Người gửi (GVCN, GV) nhận tin.</p>`, ['t02-bao-ph', 'Trao đổi với PH · Vi phạm: Mô tả, Kết quả, Tuyến.', 'nua']),
  buoc('SOS: Trao đổi với PH và họp', `<p>HV lên SOS sau lượt Mock: việc <b>Trao đổi với PH · Meeting CX/GĐCN</b> đến ngay, cùng lúc với việc của GVCN, BPXL, GĐCN/CX; không ai chờ ai. Nhiều HV một lớp gộp một dòng: <b>Ghi kết quả chung</b> hoặc ghi riêng từng HV.</p>`, ['t03-nhom', 'Trao đổi với PH nhiều HV: Kết quả chung, Ghi kết quả chung · Hoàn thành n HV.', 'nua']),
  buoc('Hồ sơ HV', `<p>HV thiếu ngày sinh, email, tuần bắt đầu hoặc Target: <b>Bổ sung hồ sơ thiếu</b> (một dòng tổng ở Hồ sơ &amp; lộ trình). Mở, gõ ô còn thiếu từng HV. Có Target thì máy tính được kỳ vọng MT. Muốn hỏi GVCN về một HV: nút <b>+ Task</b> › Hỏi tình hình học tập; GVCN trả lời, bạn nhận chuông.</p>`, ['t05-bo-sung', 'Bổ sung hồ sơ: mỗi HV một dòng, gõ ô còn thiếu.', 'nua']),
  buoc('HV đi thi thật', `<p>Ngày thi chốt ở <b>Học viên &amp; Lớp › Lịch thi</b> (HV chưa chốt ngày thi ở đầu danh sách). Ngày sau ngày thi: việc <b>Cập nhật kết quả thi thật</b> tự đến (hạn 14 ngày). Gõ điểm từng kỹ năng, <b>Lưu điểm</b>; ngay trong panel chọn <b>Bước tiếp</b>: Tạm dừng, Kết thúc học, Học tiếp hoặc Lộ trình mới.</p>`),
  buoc('Hằng tháng', `<p>Xuất danh sách HV (Học viên &amp; Lớp › Xuất Excel), xem và xuất Báo cáo PH của lớp ở hồ sơ lớp, tab Báo cáo PH.</p>`),
) },
    { id: 'viec', trang: true, ten: 'Việc của TVV', html: viecCuaVai('tvv', 'tvv', {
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
    { id: 'cx', trang: true, ten: 'CX', html: `
<p>CX theo dõi HV mọi chi nhánh: <b>Tổng quan</b> mỗi sáng, <b>Công việc</b> (mặc định Tất cả chi nhánh; <b>Chi nhánh</b> để chọn một). Làm được việc của TVV khi cần; việc riêng của CX:</p>
${hinh('t07-cx-tq', 'Tổng quan của CX: HV SOS 2–3, Meeting chờ kết quả, Chưa chốt bước tiếp; HV cần chú ý của mọi chi nhánh.', 'mo')}
${hinh('t06-cx', 'Công việc của CX: Của tôi · Của GV · Tất cả, ô Chi nhánh, Trạng thái, Lưu trữ ›.', 'mo')}
${viecCuaVai('cx', 'cx', {}, tvvIds)}
${tieuTH(truongHop('cx', tvvTh))}
<h3>Không phải việc của CX</h3>${khongPhai('cx')}` },
  ],
});

// ───────────── BPXL + Admin ─────────────
const bpIds = new Set(HUONG_DAN.bpxl.lam.map((v) => v.id));
trang({
  tep: 'So-tay-BPXL-Admin.html', tieuDe: 'Sổ tay BPXL, Admin', h1: 'Sổ tay BPXL, Lead BPXL<br>và Admin', phu: 'Lịch Test, lịch họp, điểm, Báo cáo PH',
  chuong: [
    { id: 'thay', ten: 'Mở web, bạn thấy gì', html: `
<p>BPXL làm ở hai chỗ: <b>Test › Kế hoạch Test</b> để xếp, dời lịch Mock Test, và <b>Công việc</b> cho các việc máy giao: <b>Ý thức &amp; phối hợp</b> (Xếp lịch họp SOS) · <b>Hồ sơ &amp; lộ trình</b> (Nhận thông tin chuyển lớp, đổi GV) · <b>Vận hành</b> (việc được giao).</p>
${hinh('b01-bpxl', 'Công việc của BPXL: Phối hợp SOS › Xếp lịch họp CX/GĐCN.', 'mo')}
${XEM_CHUNG}` },
    { id: 'mach', ten: 'Một vòng làm việc', html: mach(
  buoc('Hằng ngày: lịch Mock Test', `<p>Mở <b>Test › Kế hoạch Test</b>: <b>Xếp nhiều MT…</b> (lớp FT) hoặc <b>Xếp lịch Test…</b> (lớp thường). Dời một kỹ năng: bấm ô MT, chọn tuần ở <b>Dời</b>, <b>Lưu</b>. Từ thứ Sáu tới Chủ nhật, máy hỏi lại trước khi đổi lịch tuần tới.</p>`),
  buoc('HV lên SOS: Xếp lịch họp', `<p>Mức SOS cần họp với CX/GĐCN: việc <b>Xếp lịch họp</b> tự đến ở <b>Ý thức &amp; phối hợp › Phối hợp SOS</b>, cùng lúc với việc của GVCN và TVV. Mở dòng, đọc <b>Mô tả việc chính</b>, ghi ngày giờ họp nếu muốn, bấm <b>Hoàn thành</b>. GĐCN/CX nhận việc ghi kết quả họp.</p>`, ['b02-xep-hop', 'Xếp lịch họp: Mô tả việc chính SOS, Ngày giờ họp (tuỳ chọn), Hoàn thành.', 'nua']),
  buoc('Chuyển lớp, đổi GV: Nhận thông tin', `<p>Head ra quyết định chuyển lớp "Từ tuần …" hoặc đổi GV có tích <b>Tạo việc bàn giao</b>: việc <b>Nhận thông tin</b> tự đến ở <b>Hồ sơ &amp; lộ trình › Chuyển lớp</b>, một việc cho mỗi lớp nhận. Xem bảng HV (lớp cũ → lớp mới, tuần vào, Mock), xếp lịch, bấm <b>Xác nhận đã nhận</b>. Sau 7 ngày kể từ lúc HV vào lớp, máy tự chốt.</p>`, ['b03-nhan-tin', 'BPXL nhận thông tin chuyển lớp: GV lớp mới theo môn.', 'nua']),
) },
    { id: 'viec', trang: true, ten: 'Việc của BPXL', html: viecCuaVai('bpxl', 'bpxl', {
    }) + `<h3>Lead BPXL</h3><ul><li>Hàng lọc có <b>Của tôi · Của BPXL · Tất cả</b>; một người: chọn ở ô cạnh đó.</li><li>Làm thay, đổi người, đổi hạn ngay trong panel việc.</li></ul>` },
    { id: 'khong', ten: 'Không phải việc của BPXL', lien: true, html: khongPhai('bpxl') },
    { id: 'admin', trang: true, ten: 'Admin: một vòng làm việc', html: `
<p>Admin theo dõi điểm và Báo cáo PH của chi nhánh. Công việc của Admin có ba tab: <b>Tất cả</b> · <b>Điểm</b> · <b>Báo cáo PH</b>; hàng lọc có <b>Trạng thái</b> và <b>Lưu trữ ›</b>.</p>
${hinh('b04-admin', 'Công việc của Admin: Tất cả · Điểm · Báo cáo PH; bài chấm của mọi lớp, quá hạn đỏ.', 'mo')}
${mach(
  buoc('Hằng ngày: số của chi nhánh', `<p>Mở <b>Tổng quan</b>: dải số đầu trang (Lượt MT tuần này, Bài chưa nhập điểm…) bấm được, mở đúng danh sách. Khối <b>GV chấm quá hạn</b>: mỗi GV một dòng (kỹ năng · lớp · số bài); bấm dòng mở bài của GV đó để nhắc hoặc nhập bù.</p>`),
  buoc('Sau tuần Test: nhập bù điểm', `<p>Công việc › tab <b>Điểm</b>: bài chưa có điểm của mọi lớp. Tìm lớp, bấm dòng, gõ điểm (HV vắng: <b>-</b>), <b>Lưu · bài tiếp ›</b>. Việc của GV tự hết khi đủ điểm.</p>`),
  buoc('Đợt Báo cáo PH', `<p>Đợt báo cáo mở: việc <b>Theo dõi Báo cáo PH</b> tự đến ở tab <b>Báo cáo PH</b>, một dòng mỗi đợt. Mở để xem lớp nào đủ, lớp nào thiếu phần nào; đủ thì việc tự xong. Xuất báo cáo gửi phụ huynh ở hồ sơ lớp › <b>Báo cáo PH</b> › <b>Xuất PDF lớp</b>.</p>`, ['b05-admin-dot', 'Báo cáo PH một đợt: số lớp đủ / thiếu, từng phần còn mấy ngày.', 'nua']),
)}
<p>Xếp, dời lịch MT, sửa lịch lớp thường: làm như BPXL (mục 2).</p>` },
    { id: 'admin-viec', ten: 'Việc của Admin', html: viecCuaVai('admin', 'admin', {
    }, bpIds) + tieuTH(truongHop('admin')) + `<h3>Không phải việc của Admin</h3>${khongPhai('admin')}` },
  ],
});
