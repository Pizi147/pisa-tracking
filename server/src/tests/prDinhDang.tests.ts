/**
 * PHÉP KIỂM N126 ② (chủ SP 02/12): Mô tả / Kết quả có định dạng — chuỗi ký hiệu nhẹ đọc / ghi lại không mất (`phanTichChu` ⇄ `kyHieuDoan`), chữ trơn cho chuông
 * (`chuTron`, `notify`), link chỉ http / https / mailto (chữ `javascript:` giữ là chữ), dữ liệu cũ (chữ trơn, `**` / `__` / "- ") đọc được.
 */
export async function runPrDinhDangTests(t: any) {
  const { check, assert, conn } = t;
  const c: any = await import('../../../shared/domain/chuDinhDang.ts');
  const { notify } = await import('../platform/audit.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  console.log('\nN126 ② · Mô tả / Kết quả có định dạng');
  const lai = (s: string) => c.phanTichChu(s).map((k: any) => (k.k === 'dong' ? c.dauTang(k.tang) + c.kyHieuDoan(k.doan) : k.muc.map((m: any) => `${c.dauTang(m.tang)}- ${c.kyHieuDoan(m.doan)}`).join('\n'))).join('\n');

  check('N126②-1 · đọc / ghi lại giữ nguyên (đậm, nghiêng, gạch chân, lồng, link, danh sách, chữ cũ)', () => {
    for (const s of ['**đậm** thường', '***x***', '*nghiêng* và __gạch__', '**__x__**', '[PISA](https://pisa.vn) x', '- a\n- **b**\nc', 'Chữ trơn cũ\nhai dòng', '5*3 = 15', 'a ** b'])
      assert(lai(s) === s, `ghi lại lệch: ${JSON.stringify(s)} → ${JSON.stringify(lai(s))}`);
  });
  check('N126②-2 · chữ trơn: bỏ ký hiệu, link = "chữ (url)", danh sách = "• "', () => {
    assert(c.chuTron('**Đã nhắc** HV, *PH* biết') === 'Đã nhắc HV, PH biết', 'đậm / nghiêng');
    assert(c.chuTron('- a\n- __b__') === '• a\n• b', 'danh sách');
    assert(c.chuTron('Xem [báo giá](https://x.vn/a)') === 'Xem báo giá (https://x.vn/a)', 'link');
    assert(c.chuTron(null) === '' && c.chuTron('') === '', 'rỗng');
  });
  check('N126②-3 · link chỉ http / https / mailto — chữ khác giữ là chữ', () => {
    assert(c.lienKetAnToan('javascript:alert(1)') === null && c.lienKetAnToan('data:text/html,x') === null && c.lienKetAnToan('https://a b') === null, 'chặn giao thức lạ');
    assert(c.lienKetAnToan('https://pisa.vn') === 'https://pisa.vn' && c.lienKetAnToan('mailto:a@b.vn') === 'mailto:a@b.vn' && c.lienKetAnToan('www.pisa.vn') === 'https://www.pisa.vn', 'giữ link đúng');
    const d = c.phanTichChu('[x](javascript:alert(1))')[0].doan;
    assert(d.length === 1 && d[0].k === 'chu', 'link xấu thành chữ, không thành phần tử a');
  });
  check('N126②-4 · chuông: thân tin là chữ trơn', () => {
    conn.exec('BEGIN IMMEDIATE');
    try {
      const u = (conn.prepare('SELECT id FROM users ORDER BY id LIMIT 1').get() as any).id;
      notify({ nhom: 'biet', userId: u, kind: 'thu', title: 'Thử', body: '**Đã báo** PH:\n- hẹn *thứ Sáu*', dedupKey: 'n126-2-thu' });
      const b = (conn.prepare(`SELECT body FROM notifications WHERE dedup_key = 'n126-2-thu'`).get() as any).body;
      assert(b === 'Đã báo PH:\n• hẹn thứ Sáu', `thân tin còn ký hiệu: ${JSON.stringify(b)}`);
    } finally { conn.exec('ROLLBACK'); }
  });
  check('N156-1 · chuỗi lạ: thẻ <script> / HTML là CHỮ (không phần tử), ký hiệu không đóng giữ nguyên', () => {
    const ks = c.phanTichChu('<script>alert(1)</script> **x** <b onclick=y>z</b>');
    const d = ks[0].doan;
    assert(ks.length === 1 && d[0].k === 'chu' && d[0].chu === '<script>alert(1)</script> ' && d[1].k === 'b' && d[2].chu === ' <b onclick=y>z</b>', JSON.stringify(ks));
    assert(c.chuTron('**a** <script>') === 'a <script>', 'chữ trơn giữ nguyên chữ thẻ');
    assert(c.chuTron('5*3 = 15 · a ** b') === '5*3 = 15 · a ** b', 'ký hiệu lẻ = chữ');
  });
  check('N156-2 · mô tả Trao đổi với PH tự sinh: danh sách, nhãn đậm, nhấn nghiêng; chữ trơn sạch ký hiệu', () => {
    const mt = d.dsNoiDung(d.noiDungBaoPh({ ketQua: '2/4 môn đạt', monTruot: ['G+V', 'P'], nguyenNhan: [], boTro: 'Bổ trợ 2 buổi/tuần' }));
    const ks = c.phanTichChu(mt);
    assert(ks.length === 1 && ks[0].k === 'ds' && ks[0].muc.length === 4 && ks[0].muc.every((m: any) => m.doan[0].k === 'b'), `4 gạch đầu dòng nhãn đậm: ${mt}`);
    assert(ks[0].muc[2].doan.some((x: any) => x.k === 'i') && ks[0].muc[3].doan.some((x: any) => x.k === 'i'), 'GVBM chưa xác nhận + khả năng học lại in nghiêng');
    const tron = c.chuTron(mt);
    assert(!/[*_]/.test(tron) && tron.startsWith('• Thực trạng kết quả học tập: 2/4 môn đạt'), tron);
    assert(d.dsNoiDung(['Chữ cũ trơn']) === '- Chữ cũ trơn', 'bản chụp cũ chữ trơn vẫn thành một mục');
  });
  check('PR-C · danh sách số bị danh sách gạch chen giữa giữ số đã ghi (1 → 2)', () => {
    const ks = c.phanTichChu('1. a\n- x\n2. b');
    assert(ks.length === 3 && ks[2].so === 2, JSON.stringify(ks));
    assert(c.chuTron('1. a\n- x\n2. b') === '1. a\n• x\n2. b', c.chuTron('1. a\n- x\n2. b'));
  });
  check('N188-1 · Tab thụt tầng: 2 dấu cách / tab đầu dòng = 1 tầng, đọc / ghi lại giữ tầng; dữ liệu cũ không đổi', () => {
    for (const s of ['- a\n  - b\n    - **c**\n- d', 'Mục\n  chi tiết *thụt*\n    sâu hơn', '**Nhãn:** x\n  - con'])
      assert(lai(s) === s, `ghi lại lệch: ${JSON.stringify(s)} → ${JSON.stringify(lai(s))}`);
    const ks = c.phanTichChu('- a\n  - b\n\t- c\n          - quá sâu\n x');
    assert(ks[0].k === 'ds' && ks[0].muc.map((m: any) => m.tang).join() === '0,1,1,4', `tầng mục: ${JSON.stringify(ks[0])}`);
    assert(ks[1].k === 'dong' && ks[1].tang === 0 && ks[1].doan[0].chu === 'x', 'một dấu cách cũ = tầng 0, chữ giữ');
    assert(c.chuTron('- a\n  - b\n  ghi chú') === '• a\n  • b\n  ghi chú', 'chữ trơn giữ thụt');
    assert(c.chuMotDong('- a\n  - b') === 'a · b', 'một dòng bỏ thụt');
  });
}
