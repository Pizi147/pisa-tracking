/* v35 · ĐẦU TRANG CÔNG VIỆC (L15 — chủ SP 07/12): không ⓘ ở trang lẫn panel; trợ giúp gom vào nút "?" cạnh tiêu đề.
   Dùng chung bộ A (cong-viec.html) + bộ B (vi-pham.html). Nạp sau v34.js, trước tệp riêng của từng bộ. */
Object.assign(MAC_DINH, { troGiup: false }); Object.assign(S, { troGiup: false });

/* nội dung hộp "?" — bộ A thay bằng bản của mình (cùng ý, thêm Trạng thái / cụm cuối trang) */
let troGiup35 = () => (S.trang === 'lt'
  ? `<li>Lưu trữ giữ việc hoàn thành trước ${fmt(MOC30)} (hơn 30 ngày). Việc gần hơn ở Công việc.</li><li>Hai ô ngày trống = mọi ngày trong Lưu trữ.</li>`
  : `<li><span class="khan-mau">Khẩn</span> nhãn đỏ ở cột hạn: việc khẩn cấp.</li><li><span class="xong-mau">✓</span> đã hoàn thành.</li><li><span class="nhap-mau"></span> vòng vàng nét đứt: có nháp.</li>`)
  + (S.pv === 'gv' && !S.nguoi ? '<li>Của GV: chỉ việc quá hạn, tới hạn trong 2 ngày hoặc Khẩn của mọi GV.</li>' : '')
  + (S.nguoi ? `<li>Đang xem đúng danh sách của ${ten(S.nguoi)}. Bạn làm theo quyền của bạn; nhật ký ghi tên bạn.</li>` : '');
const nutHoi = (noi) => `<span class="tg35-o"><button type="button" class="vuong tg35-nut" data-tg="1" aria-haspopup="dialog" aria-expanded="${S.troGiup}" aria-label="Trợ giúp trang ${noi}">?</button>${S.troGiup ? `<div class="noi tg35" role="dialog" aria-label="Trợ giúp"><b>Đọc danh sách</b><ul>${troGiup35()}</ul></div>` : ''}</span>`;

const veCongViecDt = veCongViec;
veCongViec = function (dt) {
  const t = document.createElement('template'); t.innerHTML = veCongViecDt(dt);
  t.content.querySelectorAll('.nut-i').forEach((x) => x.remove());
  const h1 = t.content.querySelector('.dau-trang h1'); if (h1) h1.insertAdjacentHTML('afterend', nutHoi(S.trang === 'lt' ? 'Lưu trữ' : 'Công việc'));
  return t.innerHTML;
};
const khungPanelDt = khungPanel;
khungPanel = function () { return khungPanelDt().replace(/<button type="button" class="nut-i"[\s\S]*?<\/button>/g, ''); };

document.addEventListener('click', (e) => {
  if (e.target.closest('[data-tg]')) { e.stopPropagation(); e.preventDefault(); S.troGiup = !S.troGiup; S.locMo = false; ve(); return; }
  if (S.troGiup && !e.target.closest('.tg35-o')) { S.troGiup = false; ve(); }
}, true);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && S.troGiup) { S.troGiup = false; ve(); } });
