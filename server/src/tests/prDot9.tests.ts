/**
 * Đợt 9 (chủ SP 22/12): đầu trang Công việc (N322, N328), thứ tự việc con SOS (N323), lớp tuần cuối, Phân tích việc sau thi cho TVV (N6),
 * "Thi tuần" khi nhập điểm phần đã huỷ, báo GV khi HV cũ vào lớp (N329). Mỗi ca ghi trong một giao dịch rồi cuộn lại (`thu`).
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot9Tests(t: YThucTestKit) {
  const { check, assert } = t as any;
  console.log('\nĐợt 9 · đầu trang Công việc, việc con SOS, sửa nhỏ');
  const { readFileSync } = await import('node:fs');
  const { join } = await import('node:path');
  const doc = (f: string) => readFileSync(join(process.cwd(), f), 'utf8').replace(/\r\n/g, '\n');

  check('Dot9-1 · đầu trang Công việc: số luôn "n việc · m quá hạn" (không "Khớp" / "đang làm"), chỗ xem ở đầu trang, năm nhóm một hàng có tên ngắn, "Tất cả | Đã giao n" luôn hiện', () => {
    const s = doc('web/src/modules/congViec/HoTroHocVienTab.tsx');
    assert(!/t\('(Khớp:|đang làm|việc đang làm|việc khớp|Việc gấp|việc đã hoàn thành · 30 ngày)'\)/.test(s), 'bỏ chữ Khớp / đang làm / Việc gấp ở đầu trang');
    const dau = s.slice(s.indexOf('<header className="cv-dau"'), s.indexOf('</header>'));
    assert(dau.indexOf('{elCn}') > 0 && dau.indexOf('{elCn}') < dau.indexOf("elDem('')") && dau.indexOf("elDem('')") < dau.indexOf('<CapXem') && dau.indexOf('<CapXem') < dau.indexOf('{nutTao}'), 'hàng 1: chi nhánh · số việc · chỗ xem · nút tạo');
    assert(!/elCn/.test(s.slice(s.indexOf('const hopLoc = ('), s.indexOf('const soO ='))) && !/elCn|elXem/.test(s.slice(s.indexOf('const hangDk ='), s.indexOf('const nhomKhop'))), 'chi nhánh không còn trong hộp Lọc / hàng lọc');
    assert(!/branchId|cnLoc/.test(/const soLocKhac = .*/.exec(s)![0]), '"Lọc · n" không đếm chi nhánh');
    const css = doc('web/src/index.css');
    assert(/@container cv-cot \(max-width: 759px\) \{\s*\.cv-nhom-dai, \.cv-ten-dai \{ display: none; \}/.test(css), 'cột < 760: tên ngắn');
    assert(/\.cv-nhom \{ display: flex; align-items: center;/.test(css) && !/\.cv-nhom-bang/.test(css), 'năm nhóm một hàng, không xuống hàng');
    const td = doc('web/src/modules/congViec/TabTheoDoi.tsx');
    assert(!/giaoKhoa\.size > 0 \|\| chiGiao/.test(td) && (td.match(/<div>\{elGiao\}/g) ?? []).length >= 4, '"Tất cả | Đã giao" hiện cả khi 0, đang tải, lỗi, trống');
  });

  check('Dot9-1b · ô chi nhánh: người chỉ có một chi nhánh không thấy; GV dùng cùng ô, giữ `cn=`, có số việc từng chi nhánh', () => {
    const f = doc('web/src/ui/Filters.tsx'), s = doc('web/src/modules/congViec/HoTroHocVienTab.tsx');
    assert(/if \(ds\.length <= 1 \|\| \(branchCount <= 1 && !luon\)\) return null;/.test(f), 'BranchFilter tự ẩn khi một chi nhánh');
    assert(/const elCn = dsCn\.length > 1 \? \(\s*<OChiNhanh branches=\{dsCn\} branchId=\{cnLoc\} dem=\{demCn\} onBranch=\{\(id\) => setParam\('cn', id \? String\(id\) : null\)\}/.test(s), 'GV > 1 chi nhánh: cùng ô, `cn=`');
    assert(!/<select/.test(f.slice(f.indexOf('export function OChiNhanh'))), 'một mẫu ô mới cho mọi trang');
  });
}
