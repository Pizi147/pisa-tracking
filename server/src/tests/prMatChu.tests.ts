/**
 * PHÉP KIỂM MẤT CHỮ (bảng kê ra luật 25/11, mục 2): đọc nguồn khi không kiểm được hành vi (hành vi đã bấm thử bằng Playwright, ảnh trong PR).
 *   MC-1 (C-1)  ô chữ chung của panel việc (việc họp cũng vậy, PR-C): chữ / ảnh chưa lưu báo `useBaoDangSua` → Đóng panel hỏi "Bỏ chữ đang gõ?"
 *   MC-2 (C-2)  Chờ duyệt mở tại dòng: đổi bộ lọc (`setParam` / `chonLoc`) hỏi `HopBoChu` khi còn ô lý do đang mở / lý do Từ chối nhiều
 *   MC-3 (C-3)  Thẻ Sửa cấp bậc (N70): người gửi có nút Rút trên thẻ (`chiRut` gồm `sua_khai_bac`), máy chủ cho rút (`khiRut`)
 *   MC-4 (E-6)  `Modal` chung có `daSua` (nền / Esc / ✕ / NutDongHop hỏi `HopBoChu`); S Ex, Tạm dừng / Kết thúc, Khôi phục KQ truyền `daSua`
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const doc = (p: string) => fs.readFileSync(path.join(REPO, p), 'utf8').replace(/\r\n/g, '\n');

export async function runPrMatChuTests(t: any) {
  const { check, assert } = t;
  console.log('\nMẤT CHỮ (C-1 · C-2 · C-3 · E-6)');
  check('MC-1 · Việc họp: chữ Kết quả (ngày giờ họp ghi ở đây) chưa lưu → useBaoDangSua', () => {
    /* PR-C (N293): việc họp dùng thân chung, ngày giờ họp ghi trong ô Kết quả — không còn ô ngày / giờ riêng. */
    const m = doc('web/src/modules/congViec/PanelMeeting.tsx'), s = doc('web/src/modules/congViec/KhoiGiaoViec.tsx');
    assert(/<ThanViec\b/.test(m) && !/<textarea|<OSoan|<ONgay/.test(m), 'việc họp có ô nhập riêng ngoài thân chung');
    assert(/useBaoDangSua\(\(sua && doi\) \|\| !!anh\?\.o\.conDo\)/.test(s), 'ô chữ chung chưa báo chữ / ảnh chưa lưu');
  });
  check('MC-2 · Chờ duyệt mở tại dòng: đổi bộ lọc khi ô lý do có chữ chưa gửi thì hỏi HopBoChu', () => {
    const s = doc('web/src/modules/duyet/HopChoDuyet.tsx');
    assert(/const hoiTruocKhiDoi = \(chay: \(\) => void, nut = t\('Bỏ chữ, đổi bộ lọc'\)\) => \{ if \(dangChu\.size > 0 \|\| !!lyDoTc\?\.trim\(\)\)/.test(s), 'chưa có cổng hỏi theo dangChu / lyDoTc');
    assert(/const setParam = \(k: string, v: string \| null\) => hoiTruocKhiDoi\(/.test(s), 'setParam chưa qua cổng hỏi');
    assert(/const chonLoc = \(x: typeof xem, p: KhoaChip \| null\) => hoiTruocKhiDoi\(/.test(s), 'chonLoc chưa qua cổng hỏi');
    assert(/<HopBoChu[^>]*nut=\{choDoi\.nut\}/.test(s.replace(/\n/g, ' ')), 'chưa vẽ HopBoChu');
  });
  check('MC-3 · Thẻ Sửa cấp bậc N70: người gửi Rút được trên thẻ; máy chủ cho rút', () => {
    const s = doc('web/src/modules/duyet/TheYeuCau.tsx');
    assert(/const chiRut = cho && yc\.nguoiXinId != null && yc\.nguoiXinId === session\?\.user\?\.id && \(yc\.loai === 'xin_xoa' \|\| yc\.loai === 'sua_khai_bac'(?: \|\| yc\.loai === '\w+')*\)/.test(s), 'chiRut chưa gồm sua_khai_bac (người gửi)');
    assert(/\(nguoiGuiSua \|\| chiRut\) && <button[\s\S]{0,260}?t\('Rút'\)/.test(s), 'nút Rút trên thẻ không đi theo chiRut');
    const y = doc('shared/domain/yeuCauDuyet.ts');
    assert(!/LOAI_NGUOI_XIN_SUA: readonly LoaiYeuCau\[\] = \[[^\]]*sua_khai_bac/.test(y), 'sua_khai_bac không được vào LOAI_NGUOI_XIN_SUA (không có khiSua)');
    assert(/khiRut/.test(doc('server/src/duyet/loaiYeuCau.ts').split("loai: 'sua_khai_bac'")[1] ?? ''), 'máy chủ sua_khai_bac phải có khiRut');
  });
  check('MC-4 · Modal chung: daSua hỏi HopBoChu; ba hộp (S Ex, Tạm dừng / Kết thúc, Khôi phục KQ) truyền daSua', () => {
    const d = doc('web/src/ui/Drawer.tsx');
    assert(/daSua\?: boolean;/.test(d) && /const dong = hoi \? \(\) => \{\} : daSua \? \(\) => setHoi\(true\) : onClose;/.test(d), 'Modal chưa có đường đóng có hỏi');
    assert(/<KhungModal onClose=\{dong\}/.test(d) && /\{hoi && <HopBoChu/.test(d), 'nền / ✕ chưa qua dong có hỏi hoặc chưa vẽ HopBoChu');
    assert(/export function NutDongHop/.test(d), 'thiếu NutDongHop cho nút Đóng ở chân hộp');
    assert(/daSua=\{!busy && \(\(nxGui \?\? ''\) !== /.test(doc('web/src/modules/test/keHoach/HopSEx.tsx')), 'HopSEx chưa truyền daSua');
    assert(/daSua=\{!busy && !hop\.hop && !!lyDo\.trim\(\)\}/.test(doc('web/src/modules/students/HopTamDungKetThuc.tsx')), 'HopTamDungKetThuc chưa truyền daSua');
    assert(/daSua=\{!!lyDo\.trim\(\)\}/.test(doc('web/src/modules/test/keHoach/HopKhoiPhucKetQua.tsx')), 'HopKhoiPhucKetQua chưa truyền daSua');
  });
}
