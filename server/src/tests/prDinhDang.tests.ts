/**
 * PHÉP KIỂM N126 ② (chủ SP 02/12): Mô tả / Kết quả có định dạng — chuỗi ký hiệu nhẹ đọc / ghi lại không mất (`phanTichChu` ⇄ `kyHieuDoan`), chữ trơn cho chuông
 * (`chuTron`, `notify`), link chỉ http / https / mailto (chữ `javascript:` giữ là chữ), dữ liệu cũ (chữ trơn, `**` / `__` / "- ") đọc được.
 */
export async function runPrDinhDangTests(t: any) {
  const { check, assert, conn } = t;
  const c: any = await import('../../../shared/domain/chuDinhDang.ts');
  const { notify } = await import('../platform/audit.ts');
  console.log('\nN126 ② · Mô tả / Kết quả có định dạng');
  const lai = (s: string) => c.phanTichChu(s).map((k: any) => (k.k === 'dong' ? c.kyHieuDoan(k.doan) : k.muc.map((m: any) => `- ${c.kyHieuDoan(m)}`).join('\n'))).join('\n');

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
      notify({ userId: u, kind: 'thu', title: 'Thử', body: '**Đã báo** PH:\n- hẹn *thứ Sáu*', dedupKey: 'n126-2-thu' });
      const b = (conn.prepare(`SELECT body FROM notifications WHERE dedup_key = 'n126-2-thu'`).get() as any).body;
      assert(b === 'Đã báo PH:\n• hẹn thứ Sáu', `thân tin còn ký hiệu: ${JSON.stringify(b)}`);
    } finally { conn.exec('ROLLBACK'); }
  });
}
