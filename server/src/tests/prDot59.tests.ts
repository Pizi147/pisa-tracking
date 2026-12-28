/**
 * PHÉP KIỂM ĐỢT 59 (N534): hộp Lọc có Trạng thái, panel không cuộn ngang thừa. Không mở database, không cần trình duyệt: đọc nguồn web.
 * Đợt 59 đã đo mọi panel bằng trình duyệt; phép kiểm này giữ những chỗ từng tràn và bắt panel mới tự thêm khung cuộn ngang mà không nêu lý do.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../web/src');
/** Panel được có khung cuộn ngang, kèm lý do. Thêm tệp vào đây = đã đo ở 1280 và 1440 và nội dung không xếp lại được. */
const CUON_DUOC: Record<string, string> = {
  'students/SuaCaLopPanel.tsx': 'lưới sửa cả lớp, 18 cột theo HV, cột tên đứng yên',
  'students/IntakePanel.tsx': 'lưới dán danh sách HV, 18 cột: vừa khung ở 1440, 1280 còn cuộn, cột tên đứng yên',
  'test/keHoach/NganXuatKeHoach.tsx': 'xem trước đúng cột của tệp Excel',
  'test/keHoach/NganXepLichMt.tsx': 'vừa khung từ 1280, chỉ cuộn ở màn hẹp hơn 960',
  'test/keHoach/XepTheoHocVien.tsx': 'vừa khung từ 1280, chỉ cuộn ở màn hẹp hơn 860',
  'test/keHoach/NganXepHangLoat.tsx': 'vừa khung 720 (sàn 520)',
  'students/NganTongKet.tsx': 'vừa khung 720 (sàn 560)',
  'students/StudentPlanPanel.tsx': 'vừa khung 720, khung chỉ phòng chữ dài bất thường',
  'students/ChuyenLopPanel.tsx': 'nhiều HV, panel rộng hết màn, vừa khung ở 1280',
  'students/StudentDetailPage.tsx': 'bảng nằm ở trang, không ở panel',
  'huongDan/NutHuongDan.tsx': 'hàng chip, chỉ cuộn ở màn dưới 640',
  'dev/ThanhPhanDemo.tsx': 'trang mẫu của người làm',
};

export function runPrDot59Tests({ check, assert }: { check: (ten: string, fn: () => void) => void; assert: (dk: unknown, loi: string) => void }) {
  console.log('\nĐợt 59 · hộp Lọc có Trạng thái, panel không cuộn ngang thừa');
  const doc = (f: string) => fs.readFileSync(path.join(WEB, f), 'utf8').replace(/\r\n/g, '\n');

  check('N534 ① hộp Lọc ở Công việc có hàng Trạng thái đầu tiên, cùng giá trị với ô xổ ngoài hộp', () => {
    const s = doc('modules/congViec/HoTroHocVienTab.tsx');
    const hop = s.slice(s.indexOf('const hopLoc ='), s.indexOf("t('Bỏ lọc')}</button></div>}\n        </NoiTren>"));
    assert(/\(\[\[t\('Trạng thái'\), elTt\]/.test(hop), 'hàng đầu của hộp Lọc phải là Trạng thái (elTt)');
    assert(s.includes('const hangDk = gonLoc ? <>{elTim}{elTtGon}{hopLoc}</>'), 'ô trạng thái ngoài hộp phải còn (N274, N338)');
  });

  check('N534 ② các chỗ từng đẩy panel cuộn ngang không quay lại', () => {
    const dai = doc('modules/fasttrack/ODiemLon.tsx');
    assert(!/grid-cols-5/.test(dai), 'dải điểm Lịch MT: lưới 5 cột bằng nhau làm bảng tràn panel 720');
    const css = doc('index.css');
    assert(!css.includes('.o-mo input:not([type="checkbox"]) {'), 'ô chọn tệp ẩn trong `.o-mo` phải được chừa (sr-only), không kéo 100 %');
    assert(/\.pn-bang \.bang:has\(> colgroup > col\[data-kieu="diem"\]\) :is\(th, td\)\[data-kieu="ten"\] \{[^}]*white-space: normal/.test(css), 'bảng điểm trong panel số: tên HV phải được xuống dòng');
    assert(!doc('modules/test/keHoach/NganXepLichMt.tsx').includes('sm:flex-nowrap sm:gap-1.5'), 'Xếp nhiều MT: ô MT phải xuống hàng, cột "Sẽ xếp" luôn thấy');
    assert(!/: <XemThem \{\.\.\.pt\}/.test(doc('ui/BangLuotPanel.tsx')), '"Xem thêm" có lề âm 16 px, trong panel số thân sát mép phải bọc px-4');
  });

  check('N534 ② panel mới thêm khung cuộn ngang phải nêu lý do ở CUON_DUOC', () => {
    const goc = path.join(WEB, 'modules');
    const la: string[] = [];
    for (const f of fs.readdirSync(goc, { recursive: true }) as string[]) {
      if (!f.endsWith('.tsx')) continue;
      const ten = f.replace(/\\/g, '/');
      const s = fs.readFileSync(path.join(goc, f), 'utf8');
      if (/<KhungPanel\b/.test(s) && /overflow-x-(auto|scroll)/.test(s) && !CUON_DUOC[ten]) la.push(ten);
    }
    assert(la.length === 0, `panel có khung cuộn ngang chưa nêu lý do: ${la.join(' · ')}`);
  });
}
