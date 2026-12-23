/**
 * PHÉP KIỂM ĐỢT 24b — gom lỗi nhỏ trên màn (docs/superpowers/specs/2026-12-24-loi-gom-dem/ke-hoach.md; N401 ④ ⑥ ⑦ ⑫).
 * Phần web đọc nguồn (mẫu `prDot22c`), phần máy chủ chạy hàm thật trên DB phép kiểm.
 */
import fs from 'node:fs';
import path from 'node:path';

export async function runPrDot24bTests(t: any) {
  const { check, assert } = t;
  const doc = (f: string) => fs.readFileSync(path.join(process.cwd(), f), 'utf8');
  console.log('\nĐỢT 24b — lỗi nhỏ trên màn');

  check('24B-④ · Duyệt đề xuất chuyển lớp: bấm Duyệt là lưu, không mở hộp thứ hai; bảng ở panel lấy đúng danh sách việc máy chủ dựng', () => {
    const s = doc('web/src/modules/students/ChuyenLopPanel.tsx');
    assert(/if \(!duyet && viecGiao\.length && daHoi\.current\?\.viec !== viec\) \{[^\n]*\n\s*hop\.mo\(/.test(s), 'hộp chỉ mở khi KHÔNG phải duyệt');
    const kh = s.slice(s.indexOf('function SeGiao('), s.indexOf('export type DuyetDeXuat'));
    assert(/xepViecSeGiao\(/.test(kh) && /nguoiNhan\(/.test(kh), 'bảng vẽ từ danh sách việc thật (cùng thứ tự, cùng cách ghi tên với hộp)');
    assert(/<SeGiao thuc=\{!!duyet\}/.test(s), 'chỉ panel duyệt đổi; panel tự quyết giữ bảng cũ + hộp');
  });

  check('24B-⑦ · Nút đếm giây của hai hộp giao việc ghi "· 5s", không "(5)"', () => {
    for (const f of ['web/src/ui/HopGiaoViec.tsx', 'web/src/modules/classes/HopLuuPhanCong.tsx']) {
      const s = doc(f);
      assert(s.includes('` · ${con}s`') && !s.includes('(${con})'), f);
    }
  });

  check('24B-7 · Tin cảm xúc / bình luận của Case: cuộn tới dòng trong khối của mình, không lấy dòng đầu tiên của cả trang (bản nền)', () => {
    const s = doc('web/src/modules/congViec/BinhLuanViec.tsx');
    assert(!s.includes('document.getElementById(`bl-${to}`)'), 'tìm cả trang → trúng bản nền');
    assert(s.includes('khoi.current?.querySelector(`#bl-${to}`)?.scrollIntoView('), 'tìm trong khối');
  });

  check('24B-4 · Câu lỗi rồi "Chữ còn nguyên.": đúng MỘT dấu chấm giữa hai câu (câu hết phiên không có dấu chấm, câu máy chủ có)', () => {
    const { noiCau } = t.dm;
    assert(noiCau('Bạn cần đăng nhập lại để lưu', 'Chữ còn nguyên.') === 'Bạn cần đăng nhập lại để lưu. Chữ còn nguyên.', 'thiếu dấu chấm');
    assert(noiCau('Không lưu được. ', 'Chữ còn nguyên.') === 'Không lưu được. Chữ còn nguyên.', 'hai dấu chấm');
    for (const f of ['web/src/modules/congViec/BinhLuanViec.tsx', 'web/src/modules/congViec/KhoiEmBaoPh.tsx'])
      assert(/noiCau\([^)]*t\('Chữ còn nguyên\.'\)\)/.test(doc(f)), f);
  });

  check('24B-⑥ · Ô hạn có giờ thì ghi giờ: hồ sơ HV, tab Ý thức, Trao đổi với PH; không còn chỗ chỉ tô màu theo giờ mà giấu giờ', () => {
    const quet = (d: string): string[] => fs.readdirSync(path.join(process.cwd(), d), { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? quet(`${d}/${x.name}`) : /\.tsx?$/.test(x.name) ? [`${d}/${x.name}`] : []));
    const con = quet('web/src').filter((f) => doc(f).includes('gioMau'));
    assert(!con.length, `còn giấu giờ: ${con.join(', ')}`);
    assert(/function HanO\([\s\S]{0,400}<GioHan gio=\{gio\} \/>/.test(doc('web/src/modules/yThuc/NhomYThucLop.tsx')), 'dòng tab Ý thức của lớp');
    assert(/ngayNgan\(y\.han\)\}<GioHan gio=\{y\.gio\} \/>/.test(doc('web/src/modules/yThuc/TraLai.tsx')), 'dải Chờ GV sửa ở Trao đổi với PH');
  });
}
