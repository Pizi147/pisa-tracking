/**
 * Đợt 55c (N524, chủ SP 27/12): mở khung việc thì tên người còn hai chữ · Mô tả một câu rõ cần làm gì · họp RP 2.1 về CX toàn hệ thống trước ·
 * "Báo PH, không nâng bậc" không qua Head khi chưa đủ 3 vi phạm / 2 tuần · hai lỗi khối Case. Mọi ca ghi chạy trong giao dịch cuộn lại.
 */
import { readFileSync } from 'node:fs';

export async function runPrDot55cTests(t: { check: any; assert: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string; classId: (c: string) => number }) {
  const { check, assert } = t;
  console.log('\nĐợt 55c · N524: tên hai chữ, mô tả rõ việc, CX toàn hệ thống, báo PH không nâng bậc');
  const d: any = await import('../../../shared/domain/index.ts');
  const web = (x: string) => readFileSync(`web/src/${x}`, 'utf8');

  // ------------------------------------------------------------------ Việc 6: tên hai chữ khi mở khung việc
  check('Đ55c-6a · đang mở khung việc: tên rút hai chữ ở mọi bề rộng danh sách; dòng dưới vẫn chỉ rút khi hẹp; đóng khung: tên đủ', () => {
    /** Bỏ mọi khối `@container {…}` / `@media {…}`: phần còn lại là luật áp ở mọi bề rộng. */
    const ngoaiBeRong = (css: string) => { let ra = '', sau = 0, chan = false; for (const dong of css.split('\n')) {
      if (!chan && /^\s*@(container|media)/.test(dong)) { chan = true; sau = 0; }
      if (!chan) { ra += `${dong}\n`; continue; }
      sau += (dong.match(/\{/g) ?? []).length - (dong.match(/\}/g) ?? []).length;
      if (sau <= 0) chan = false;
    } return ra; };
    const css = web('index.css'), moi = ngoaiBeRong(css.replace(/\/\*[\s\S]*?\*\//g, ''));
    assert(/\.co-pn \.cvA-v \.ten-du \{ display: none; \}/.test(moi) && /\.co-pn \.cvA-v \.ten-gon \{ display: inline; \}/.test(moi), 'tên còn theo bề rộng danh sách');
    assert(/@container \(max-width: 560px\) \{\s*\.co-pn \.cvA-v \.cv-kt > \.cv-tuan/.test(css), 'dòng dưới chỉ rút khi danh sách hẹp');
    assert(/\n\s*\.ten-gon \{ display: none; \}/.test(moi) && !/^\s*\.cvA-v \.ten-/m.test(css), 'đóng khung: tên đủ');
  });
  check('Đ55c-6b · mọi tên người ở dòng việc đi qua TenGon; chú thích trong ngoặc của tên nhân viên không giữ tên dài', () => {
    for (const [ca, gon] of [['Lê Bảo An (part time)', 'Bảo An'], ['Nguyễn Thị Hà (tạm nghỉ)', 'Nguyễn Hà'], ['Lê Bảo An', 'Bảo An'], ['3 người', '3 người'], ['Chưa có TVV', 'Chưa có TVV']]) assert(d.tenGon(ca) === gon, `${ca} → ${d.tenGon(ca)}`);
    assert(/<TenGon ten=\{y\.hocVien/.test(web('modules/duyet/YeuCauCuaToi.tsx')), 'Yêu cầu của tôi còn in thẳng tên HV');
  });

  // ------------------------------------------------------------------ Việc 10: hai lỗi khối Case
  check('Đ55c-10a · bước Phương án chỉ ✓ khi có PA đã chạy; Case đóng mà PA chưa bắt đầu / còn chờ xác nhận → chờ', () => {
    const tt = (canDong: boolean, ds: any[], o: any = {}) => d.ttBuocPa({ canDong, ds, cho: false, dangLam: false, ...o });
    const chua = { chuaChay: true }, choXn = { awaitingConfirmation: true }, chay = { status: 'started' };
    for (const [ten, co, can] of [
      ['đóng, PA duy nhất chưa bắt đầu', tt(false, [chua]), 'cho'], ['đóng, PA còn chờ xác nhận', tt(false, [choXn]), 'cho'], ['đóng, không PA', tt(false, []), 'cho'],
      ['đóng, có PA đã chạy', tt(false, [chua, chay]), 'xong'], ['mở, PA đang chạy, hết chờ', tt(true, [chay]), 'xong'], ['mở, còn PA chờ', tt(true, [chay, choXn], { cho: true }), 'dang'],
      ['mở, chỉ PA chưa bắt đầu', tt(true, [chua]), 'dang'], ['mở, chỉ PA chờ xác nhận', tt(true, [choXn], { cho: true }), 'cho'], ['mở, đang làm bước này', tt(true, [], { dangLam: true }), 'dang'],
    ]) assert(co === can, `${ten}: ${co}`);
    const cp = web('modules/cases/CasePanel.tsx');
    assert(/const ttPa = ttBuocPa\(/.test(cp), 'CasePanel dùng ttBuocPa');
    assert(/const ttKq = !dsKq\.length \? 'cho' : !canDong \? 'xong'/.test(cp), 'bước Kết quả trống mà vẫn ✓');
  });
  check('Đ55c-10b · PA loại lạ hiện "Khác", không hiện mã; loại có tên giữ nguyên', () => {
    assert(d.tenLoaiPa('teacher_change_request') === 'Khác' && d.INTERVENTION_KIND_LABEL.teacher_change_request === 'Khác', d.tenLoaiPa('teacher_change_request'));
    assert(d.tenLoaiPa('tutor') === 'Kèm 1-1 với GV' && d.tenLoaiPa('bo_tro') === 'Bổ trợ', 'loại có tên');
  });
}
