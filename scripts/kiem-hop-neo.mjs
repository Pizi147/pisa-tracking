// Hộp Tuần dạy sập trang 24/11: HopNeo đo cao bằng `scrollHeight` — số này tính cả MŨI (`mui`) nhô ra ngoài hộp, mà mũi đổi chỗ theo vị trí hộp
// → đặt vị trí ↔ đo cao lặp vô tận ("Maximum update depth exceeded", ErrorBoundary). Chưa bị kẹp `maxHeight` phải đo bằng `offsetHeight`.
import fs from 'node:fs';
const f = 'web/src/ui/HopNeo.tsx';
const s = fs.readFileSync(f, 'utf8');
const loi = [];
if (/const cao = hop\.current\?\.scrollHeight/.test(s)) loi.push('cao hộp đo thẳng bằng scrollHeight (gồm mũi) — vòng lặp vị trí ↔ cao');
if (!/offsetHeight/.test(s)) loi.push('thiếu đo offsetHeight khi hộp chưa bị kẹp maxHeight');
// Đợt 50b: đang kẹp thì `scrollHeight` thiếu 2 px viền — chỗ trống hụt đúng 1–2 px thì kẹp / thả luân phiên, sập trang (Quản trị › Mốc Test của BE, màn cao 899–902).
if (!/scrollHeight \+ h\.offsetHeight - h\.clientHeight/.test(s)) loi.push('cao hộp đang kẹp maxHeight không cộng viền — lặp vô tận khi hụt 1–2 px');
// Đổi vai tại dòng tài khoản cuối bảng sập trang 26/11: `useLayoutEffect(datViTri)` (không deps) + `setViTri(v => …)` — còn cập nhật treo ở làn thấp
// (ResizeObserver / cuộn) thì React tính lại từ trạng thái cũ, hàm luôn trả object mới → vẽ lại → effect lại đặt → lặp vô tận. So với vị trí ĐÃ VẼ.
if (/setViTri\(\s*\(/.test(s)) loi.push('setViTri dạng hàm trong effect chạy mỗi lần vẽ — lặp vô tận khi còn cập nhật treo; so với viTriDang rồi đặt giá trị thẳng');
if (!/const cu = viTriDang\.current;[\s\S]*?\) return;\s*setViTri\(\{/.test(s)) loi.push('datViTri không bỏ qua khi vị trí đã vẽ (viTriDang) không đổi');
// Chủ SP 25/11 (panel Nhập điểm ở Công việc): hộp nhập điểm cuộn `<main>` của danh sách bên trái — ô nằm trong panel `position: fixed` nên không
// dời, `dat()` (gọi lại theo sự kiện cuộn) cuộn tiếp mãi → danh sách cuộn không ngừng. Tìm khung cuộn phải dừng ở phần tử fixed.
const f2 = 'web/src/modules/fasttrack/HopNhapDiemHop.tsx';
const s2 = fs.readFileSync(f2, 'utf8');
const khung = s2.match(/export function khungCuonCuaO[\s\S]*?\r?\n}\r?\n/)?.[0] ?? '';
if (!/position === 'fixed'\) return null/.test(khung)) loi.push(`${f2}: khungCuonCuaO không dừng ở phần tử position: fixed — hộp cuộn danh sách ngoài panel`);
if (!/const m = khungCuonCuaO\(anchor\)/.test(s2)) loi.push(`${f2}: dat() không tìm khung cuộn qua khungCuonCuaO`);
// CRM 29/11 (5): ô chọn có tìm không đóng khi bấm ra chỗ không lấy focus — `ChonNguoi` chỉ đóng theo blur. Phải đi qua `useBamNgoai` như mọi hộp nổi.
const f3 = 'web/src/ui/PeoplePicker.tsx';
if (!/useBamNgoai\(open && !manMo,/.test(fs.readFileSync(f3, 'utf8'))) loi.push(`${f3}: ChonNguoi không đóng bằng useBamNgoai — bấm chỗ không lấy focus thì danh sách đứng mãi`);
// N278 ② (chủ SP 18/12): trang Công việc — hàng lọc kẹt "Lọc · n" và hộp Lọc đóng khi bấm trong "Chọn người" (HopNeo vẽ qua portal).
const f4 = 'web/src/modules/congViec/HoTroHocVienTab.tsx';
const s4 = fs.readFileSync(f4, 'utf8');
// ① `canDu` đo một lần lúc gọn (Của GV + số + Khẩn) rồi kẹt: nội dung hàng đổi thì phải thử lại dạng đủ.
if (!/useLayoutEffect\(\(\) => \{ if \(gonDo && !locMo\) \{ canDu\.current = 0; setGonDo\(false\); \} \}, \[noiDungHang, locMo\]\)/.test(s4)) loi.push(`${f4}: hàng lọc gọn không thử lại dạng đủ khi nội dung hàng đổi (canDu kẹt)`);
// ② bấm ô Tìm tên / một tên trong Chọn người (portal) là "trong" hộp Lọc theo cây React — rải giá trị useBamNgoai vào hộp.
if (!/const quaLoc = useBamNgoai\(locMo,/.test(s4) || !/ref=\{hopLocRef\} \{\.\.\.quaLoc\}/.test(s4)) loi.push(`${f4}: hộp Lọc bỏ onMouseDownCapture của useBamNgoai — bấm trong Chọn người đóng cả hộp Lọc`);
// ③ Esc từng lớp: focus ở hộp con (dialog / danh sách nổi ngoài hộp Lọc) thì Esc của hộp Lọc nhường. N285: thân hộp Lọc ở portal (`hopLocDs`) vẫn là "trong".
if (!/!hopLocRef\.current\?\.contains\(f\) && !hopLocDs\.current\?\.contains\(f\) && f\.closest\('\[role="dialog"\], \[data-noi-tren\]'\)\) return;/.test(s4)) loi.push(`${f4}: Esc trong Chọn người đóng luôn hộp Lọc`);
// ④ Q6 (chủ SP 18/12 tối): ô tìm cố định ~200, focus / có chữ ~280, không giãn 420.
if (/flex-\[0_1_420px\]/.test(s4) || !/basis-\[200px\] focus-within:basis-\[280px\]/.test(s4)) loi.push(`${f4}: ô tìm Công việc còn giãn 420 px (Q6: ~200, focus / có chữ ~280)`);
/* N337 (Luật V6, thay N322): Lưu trữ là mục cuối của cột mục, vẫn mang nhóm / chữ tìm / người đang xem. */
if (!/\{ key: 'luu-tru', nhan: t\('Lưu trữ'\), so: null, den: duongLuuTru \}\],/.test(s4)) loi.push(`${f4}: "Lưu trữ" không còn là mục cuối cột mục`);
// N285: hộp Lọc rộng theo nội dung — khoá bề rộng thì hàng Trạng thái / Chi nhánh (GV ≥ 3 chi nhánh) lòi ra ngoài hộp.
if (!/aria-label=\{t\('Lọc việc'\)\} className="[^"]*\bw-max min-w-\[360px\]/.test(s4)) loi.push(`${f4}: hộp Lọc khoá bề rộng — hàng nút dài lòi ra ngoài hộp (N285)`);
// N285: panel Hướng dẫn nằm trên thanh đầu — mở chuông / Tài khoản / ô tìm mà không đóng nó thì hộp bung ra bị che kín.
const f5 = 'web/src/modules/platform/Header.tsx';
const s5 = fs.readFileSync(f5, 'utf8');
for (const [ten, rx] of [['Thông báo', /'notif'\); setMoTimDt\(false\); setMoHd\(false\);/], ['Tài khoản', /'account'\); setMoTimDt\(false\); setMoHd\(false\);/], ['ô tìm', /if \(moHd\) \{ setMoHd\(false\); setTimeout\(\(\) => oTim\.current\?\.focus\(\)\); \}/]]) {
  if (!rx.test(s5)) loi.push(`${f5}: mở ${ten} không đóng panel Hướng dẫn — hộp bị che kín (N285)`);
}
// N285: hộp hỏi "Xoá Case" nằm cuối thân panel — mở từ ⋯ mà không cuộn tới thì nó ở dưới đáy, bấm xong như không có gì.
if (!/if \(hoi\) hopHoi\.current\?\.scrollIntoView/.test(fs.readFileSync('web/src/modules/cases/CasePanel.tsx', 'utf8'))) loi.push('CasePanel.tsx: hộp hỏi Xoá Case mở mà không cuộn vào tầm nhìn (N285)');
// N285 (chủ SP 19/12: "Đừng có để bộ lọc hay BẤT KÌ BOX THÔNG TIN NÀO BỊ CLIPPED RA NGOÀI"): hộp Lọc Công việc là `div absolute` tự vẽ trong `<main>` cuộn —
// canh mép phải nút thì lệch ra ngoài mép trái màn, màn thấp thì `<main>` cắt đáy. Hộp nổi (dialog / listbox / menu) phải đi qua thành phần chung
// (`NoiTren` / `HopNeo` / `MenuDong`: portal + fixed + ép vào màn), không tự `absolute` trong trang. Ngoại lệ ghi lý do.
const MIEN_ABS = {
  'web/src/modules/platform/Header.tsx': 'menu Tài khoản neo mép phải thanh đầu (thanh không cuộn, không khung cắt) — rà 1440 / 1280: thấy 100 %',
};
const tsx = fs.readdirSync('web/src', { recursive: true }).filter((x) => x.endsWith('.tsx')).map((x) => `web/src/${x.replace(/\\/g, '/')}`);
for (const t of tsx) {
  if (MIEN_ABS[t]) continue;
  const noi = fs.readFileSync(t, 'utf8');
  // role trước hay className trước đều bắt; `[^<]` giữ trong một thẻ mở.
  for (const m of noi.matchAll(/<(?:div|ul|section|span)\b(?:[^<]*?role="(?:dialog|listbox|menu)"[^<]*?className=[^<]*?\babsolute\b|[^<]*?className=[^<]*?\babsolute\b[^<]*?role="(?:dialog|listbox|menu)")/g)) {
    loi.push(`${t}:${noi.slice(0, m.index).split('\n').length}: hộp nổi tự vẽ \`absolute\` trong trang — sát mép / khung cuộn sẽ cắt; dùng NoiTren (N285)`);
  }
}
// Hình học `viTriNoi` (vị trí của `NoiTren`) ở 1440 và 1280: ô neo sát mép trái / phải / đáy / dưới thanh đầu, hộp hẹp → to (360 = hộp Lọc) → hộp
// nằm TRỌN trong màn: cách mép trái / phải ≥ 8, không đè thanh đầu, đáy (kể cả khi thấp lại + cuộn trong) trên đáy màn.
const { transform } = await import('esbuild');
const ma = (await transform(fs.readFileSync('web/src/ui/viTriNoi.ts', 'utf8'), { loader: 'ts', format: 'esm' })).code;
const { viTriNoi } = await import(`data:text/javascript;base64,${Buffer.from(ma).toString('base64')}`);
const MEP_TREN = 105;   // thanh đầu 97 px + 8
for (const [vw, vh] of [[1440, 900], [1280, 900], [1280, 640]]) {
  for (const [rong, cao] of [[220, 160], [360, 349], [460, 420], [360, 900]]) {
    for (const x of [8, 228, vw / 2, vw - 120, vw - 40]) {
      for (const y of [MEP_TREN, 349, vh / 2, vh - 60]) {
        for (const canh of ['trai', 'phai']) {
          const r = { left: x, right: x + 95, top: y, bottom: y + 36 };
          const v = viTriNoi(r, rong, cao, vw, vh, MEP_TREN, canh, 6);
          const day = v.top + (v.maxH ?? cao);
          if (v.left < 8 || v.left + rong > vw - 8 || v.top < MEP_TREN || day > vh - 8 + 0.5) {
            loi.push(`viTriNoi ${vw}x${vh} hộp ${rong}x${cao} neo (${x},${y}) ${canh}: ra ngoài màn — left ${v.left} top ${v.top} đáy ${day} (N285)`);
          }
        }
      }
    }
  }
}
if (loi.length) { console.error(`kiem-hop-neo: ${f}\n - ${loi.join('\n - ')}`); process.exit(1); }
console.log('kiem-hop-neo: ok');
