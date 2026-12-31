/**
 * PHÉP KIỂM ĐỢT 59 (N534): hộp Lọc có Trạng thái, panel không cuộn ngang thừa. Không mở database, không cần trình duyệt: đọc nguồn web.
 * Đợt 59 đã đo mọi panel bằng trình duyệt; phép kiểm này giữ những chỗ từng tràn và bắt panel mới tự thêm khung cuộn ngang mà không nêu lý do.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bamCa, bamMuc, formDauBc, phimDai } from '../../../web/src/lib/nhapBc.ts';
import type { BanGhiBc, MucBc } from '../../../shared/domain/baoCaoPh.ts';

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../web/src');
/** Panel được có khung cuộn ngang, kèm lý do. Thêm tệp vào đây = đã đo ở 1280 và 1440 và nội dung không xếp lại được. */
const CUON_DUOC: Record<string, string> = {
  'students/SuaCaLopPanel.tsx': 'lưới sửa cả lớp, 18 cột theo HV, cột tên đứng yên',
  'students/IntakePanel.tsx': 'lưới dán danh sách HV, 18 cột: vừa khung ở 1440, 1280 còn cuộn, cột tên đứng yên',
  'students/BangDan.tsx': 'vùng dán từ Excel, số cột theo người dùng dán, cột tên đứng yên',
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

  const bai = (muc: Record<string, MucBc>, datSan: string[] = []): BanGhiBc => ({ muc, datSan, chu: 'chữ', diemSua: 6, boDiem: false });
  const la = (co: BanGhiBc, muon: BanGhiBc, noi: string) => assert(JSON.stringify(co) === JSON.stringify(muon), `${noi}: ${JSON.stringify(co)}`);
  check('N535 · bấm lại mức đang chọn thì bỏ chọn: về mức đặt sẵn, không có thì trống; mức đặt sẵn bấm lần đầu là nhận; chữ và điểm giữ', () => {
    la(bamMuc(bai({ a: 'kha', b: 'tot' }), 'a', 'kha', null), bai({ b: 'tot' }), 'không có mức kỳ trước: trống');
    la(bamMuc(bai({ a: 'kha', b: 'tot' }), 'a', 'kha', { a: 'yeu' }), bai({ a: 'yeu', b: 'tot' }, ['a']), 'có mức kỳ trước: về viền đứt');
    la(bamMuc(bai({ a: 'kha', b: 'tot' }), 'a', 'kha', { b: 'yeu' }), bai({ b: 'tot' }), 'kỳ trước chỉ có tiêu chí khác: trống');
    la(bamMuc(bai({ a: 'yeu' }, ['a']), 'a', 'yeu', { a: 'yeu' }), bai({ a: 'yeu' }), 'viền đứt bấm lần đầu: nhận');
    la(bamMuc(bai({ a: 'yeu' }, ['a']), 'a', 'tot', { a: 'yeu' }), bai({ a: 'tot' }), 'chọn mức khác');
    /* Bấm rồi bỏ ngay: bản nháp y như trước, không sinh một lần lưu thừa. */
    const dau = formDauBc({ banGhi: null, mucTruoc: { a: 'yeu', b: 'tot', c: 'kha' } });
    la(bamMuc(bamMuc(dau, 'a', 'kha', { a: 'yeu', b: 'tot', c: 'kha' }), 'a', 'kha', { a: 'yeu', b: 'tot', c: 'kha' }), dau, 'bấm rồi bỏ');
  });
  check('N535 · hàng Cả n tiêu chí: còn viền đứt hoặc khác mức thì đặt hết; đã đặc cùng mức thì bỏ hết', () => {
    const cu: Record<string, MucBc> = { a: 'tot' }, ds = ['a', 'b'];
    la(bamCa(bai({ a: 'tot', b: 'tot' }, ['a']), ds, 'tot', cu), bai({ a: 'tot', b: 'tot' }), 'còn viền đứt: nhận hết');
    la(bamCa(bai({ a: 'tot', b: 'kha' }), ds, 'tot', cu), bai({ a: 'tot', b: 'tot' }), 'khác mức: đặt hết');
    la(bamCa(bai({ a: 'kha', b: 'kha' }), ds, 'kha', cu), bai({ a: 'tot' }, ['a']), 'đặc cùng mức: bỏ hết, a về đặt sẵn, b trống');
    la(bamCa(bai({ a: 'kha', b: 'kha' }), ds, 'kha', null), bai({}), 'không có kỳ trước: trống hết');
  });
  check('N535 · phím: số trùng mức đang chọn thì bỏ chọn; mũi tên ở đầu, cuối dải không làm gì', () => {
    assert(phimDai(5, 2, '3', true) === 2 && phimDai(5, 2, '6', true) === null && phimDai(5, 2, '3') === null, 'phím số');
    assert(phimDai(5, 0, 'ArrowLeft') === null && phimDai(5, 0, 'ArrowUp') === null && phimDai(5, 4, 'ArrowRight') === null && phimDai(5, 4, 'ArrowDown') === null, 'mũi tên ở mép không được gọi lại đúng mức cũ');
    assert(phimDai(5, 1, 'ArrowRight') === 2 && phimDai(5, 1, 'ArrowLeft') === 0 && phimDai(5, -1, 'ArrowRight') === 0 && phimDai(5, -1, 'ArrowLeft') === 0, 'mũi tên ở giữa và khi chưa chọn');
    const vb = doc('modules/classes/VietBc.tsx');
    assert((vb.match(/phimDai\(/g) ?? []).length === 2 && /bamMuc\(f, /.test(vb) && /bamCa\(f, /.test(vb), 'form phải dùng các hàm này');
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
