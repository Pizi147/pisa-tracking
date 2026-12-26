/**
 * PHÉP KIỂM ĐỢT 41b (N479, `docs/superpowers/specs/2026-12-26-sau-v75/41b-chon-buoc-sos.md`): GVCN chọn kỹ năng nào làm Case và bước phối hợp nào làm, một lần.
 * Bộ kiểm chạy với `TU_CHON.bat = true`; ở đây tắt tại chỗ. Mỗi phép một giao dịch rồi cuộn lại (`thu`), cuối phép kiểm bất biến `sai41b`.
 */
export async function runPrDot41bTests(t: any) {
  const { check, assert, conn } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const { themCotDot41b: themCot } = await import('../migrate/dot41b.ts');
  console.log('\nĐợt 41b · GVCN chọn kỹ năng và bước SOS một lần');
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];

  check('41b-1 · migrate thêm đúng một cột, chạy hai lần an toàn; nhãn trạng thái Case chờ GVCN chọn', () => {
    const cot = all('PRAGMA table_info(sos_cases)').map((c) => c.name as string);
    assert(cot.includes('chon_sos'), 'schema.sql thiếu cột chon_sos');
    const giu = cot.filter((c) => c !== 'chon_sos');
    conn.exec('BEGIN IMMEDIATE');
    try {
      const chep = () => JSON.stringify(all(`SELECT ${giu.map((c) => `"${c}"`).join(', ')} FROM sos_cases ORDER BY id`));
      const truoc = chep();
      conn.exec('ALTER TABLE sos_cases DROP COLUMN chon_sos');
      const a1: string[] = [], a2: string[] = [];
      themCot(conn, a1); themCot(conn, a2);
      assert(a1.length === 1 && a2.length === 0, `applied: ${a1.length} rồi ${a2.length}`);
      assert(chep() === truoc, 'cột khác của sos_cases đổi');
      assert(all('SELECT 1 FROM sos_cases WHERE chon_sos IS NOT NULL').length === 0, 'cột mới phải NULL');
    } finally { conn.exec('ROLLBACK'); }
    const goc = { status: 'open', fromSos: true, hasCause: false, laMt: true, dismissed: false, systemClosed: false, choDuyetKhongTheoDoi: false, coPaChoXacNhan: true, hanXacNhan: '2026-01-01' };
    const chu = (o: object) => d.trangThaiCaseV4({ ...goc, ...o }, '2026-02-01').chu;
    assert(chu({ tam: true, chonSos: 'cho' }) === 'Chờ GVCN chọn', chu({ tam: true, chonSos: 'cho' }));
    assert(chu({ tam: true, chonSos: 'xin_bo' }) === 'Chờ Head duyệt bỏ', chu({ tam: true, chonSos: 'xin_bo' }));
    assert(chu({ tam: true, chonSos: null }) === 'Chờ chốt SOS', chu({ tam: true, chonSos: null }));
    assert(chu({ status: 'done', tam: true, dismissed: true, chonSos: 'bo' }) === 'Đã bỏ', 'Case đã bỏ');
    assert(chu({ chonSos: 'cho' }) === chu({}), 'Case thật đang mở giữ nhãn cũ');
    assert(d.viecTiepCuaCase({ ...goc, tam: true, chonSos: 'cho' }, [], '2026-02-01') === null, 'chờ chọn thì chưa có việc tiếp');
  });
}
