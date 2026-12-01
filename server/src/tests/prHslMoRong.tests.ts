/**
 * PHÉP KIỂM HSL-MO-RONG (chủ SP 02/12): mở rộng một em ở hồ sơ lớp (FT `MoRongEm` · lớp thường `MoRongThuong`) LUÔN có lối "Hồ sơ HV ›"
 * (+ "+ Case" theo quyền) — kể cả khi chưa chọn kỹ năng / môn (em không Case, không trượt kỳ vọng, chưa có điểm). Trước đây hai nút chỉ nằm trong
 * tóm tắt kỹ năng đang chọn (`kn && …`) → em đạt hết / chưa có điểm mở ra không có lối vào hồ sơ.
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { docSach } from './panelUx3.tests.ts';

export async function runPrHslMoRongTests(t: YThucTestKit) {
  const { check, assert } = t as any;
  console.log('\nHSL-MO-RONG · mở rộng em luôn có "Hồ sơ HV ›"');

  /** Thân hàm `ten` (từ `function ten(` tới hàm cấp đầu kế tiếp). */
  const than = (nguon: string, ten: string) => {
    const i = nguon.indexOf(`function ${ten}(`);
    assert(i >= 0, `không thấy hàm ${ten}`);
    const j = nguon.slice(i + 1).search(/\n(?:export )?function /);
    return j < 0 ? nguon.slice(i) : nguon.slice(i, i + 1 + j);
  };

  check('HSL-MO-RONG · FT + lớp thường: chưa chọn kỹ năng / môn vẫn có hàng nút "Hồ sơ HV ›" (+ Case theo quyền)', () => {
    const ft = docSach('web/src/modules/classes/BangHoSoLop.tsx');
    const thuong = docSach('web/src/modules/classes/BangDiemLopThuong.tsx');
    const nut = than(ft, 'NutHoSoEm');
    /* Chủ SP 02/12: một nút nổi — "Hồ sơ HV ›" là nút chính (btn-primary), "+ Case" nút thường. */
    assert(/btn-primary[^\n]*duongHoSoHocVien\(/.test(nut) && !/btn-primary[^\n]*\+ Case/.test(nut), '"Hồ sơ HV ›" phải là nút chính, "+ Case" nút thường');
    /* Tóm tắt kỹ năng / môn: không Case → "Hồ sơ HV ›" chính (có Case thì "Xem chi tiết" chính); "+ Case" luôn nút thường. */
    assert(/\$\{ca \? '' : 'btn-primary '\}no-underline`\} to=\{duongHoSoHocVien/.test(than(ft, 'TomTatKn')), 'FT TomTatKn: không Case thì "Hồ sơ HV ›" phải là nút chính');
    assert(/\$\{c0 \? '' : 'btn-primary '\}no-underline`\} to=\{duongHoSoHocVien/.test(than(thuong, 'MoRongThuong')), 'Lớp thường: không Case thì "Hồ sơ HV ›" phải là nút chính');
    assert(!/btn-primary[^\n]*\+ Case/.test(than(ft, 'TomTatKn') + than(thuong, 'MoRongThuong')), '"+ Case" phải là nút thường');
    assert(/duongHoSoHocVien\(/.test(nut) && nut.includes("t('Hồ sơ HV ›')") && /coTheBaoCase\s*&&/.test(nut), 'NutHoSoEm phải có link hồ sơ + "+ Case" theo quyền');
    /* GV-CU-BO-TRO [XM-2]: máy chủ `xemHoSo: false` (hồ sơ 403) → không link "Hồ sơ HV ›" — nút mới lẫn tóm tắt kỹ năng / môn. */
    assert(/xemHoSo !== false && <Link/.test(nut) && /r\.xemHoSo !== false && <Link/.test(than(ft, 'TomTatKn')) && /s\.xemHoSo !== false && <Link[^\n]*Hồ sơ HV/.test(than(thuong, 'MoRongThuong')),
      '"Hồ sơ HV ›" phải ẩn khi xemHoSo === false');
    assert(/\{!kn && <NutHoSoEm\b/.test(than(ft, 'MoRongEm')), 'FT MoRongEm: chưa chọn kỹ năng phải hiện NutHoSoEm');
    assert(/!kn \? <NutHoSoEm\b/.test(than(thuong, 'MoRongThuong')), 'Lớp thường MoRongThuong: chưa chọn môn phải hiện NutHoSoEm');
  });
}
