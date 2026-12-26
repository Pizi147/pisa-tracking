/**
 * LICH-THI-NOI-THI (Việc để sau GD-13b, mockup ⑥ K4 "Nơi thi IDP / BC"): cột `learning_cycles.noi_thi` + lưu qua `PUT /hoc-vien-lop/lich-thi/:cycleId`
 * (cùng quyền sửa ngày thi, kiểm độ dài, nhật ký trong dòng `lich_thi.luu`, Hoàn tác = PUT lại giá trị cũ), danh sách đọc chung câu cũ.
 */
export async function runPrNoiThiTests(t: any) {
  const { check, assert, assertThrows, conn, P } = t;
  console.log('\nLICH-THI-NOI-THI · nơi thi ở tab Lịch thi');
  const lt: any = await import('../classes/lichThi.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const mig: any = await import('../migrate/prNoiThi.ts');
  const Database = (await import('libsql')).default as any;
  const fs = await import('node:fs');
  const path = await import('node:path');
  const MB = (conn.prepare("SELECT id FROM branches WHERE code = 'MB'").get() as any).id as number;
  const cy = (conn.prepare(`SELECT cy.id FROM learning_cycles cy JOIN students s ON s.id = cy.student_id
    WHERE cy.status = 'active' AND s.branch_id = ? AND s.archived_at IS NULL ORDER BY cy.id LIMIT 1`).get(MB) as any).id as number;
  const noiThi = () => (conn.prepare('SELECT noi_thi FROM learning_cycles WHERE id = ?').get(cy) as any).noi_thi as string | null;
  const nhatKy = () => conn.prepare(`SELECT after_json, before_json FROM audit_logs WHERE entity_type = 'lich_thi' AND entity_id = ? AND action = 'lich_thi.luu' ORDER BY id DESC LIMIT 1`).get(cy) as any;

  check('NOI-THI (1) · QL lưu nơi thi (chỉ nơi thi, không kết luận) → cột + hàng trả về + nhật ký; khoảng trắng gộp; "" = bỏ; Hoàn tác về giá trị cũ', () => {
    const r = lt.luuLichThi(P.mbManager, cy, { noiThi: '  IDP   Hà Nội ' });
    assert(r.noiThi === 'IDP Hà Nội' && noiThi() === 'IDP Hà Nội', JSON.stringify(r.noiThi));
    const nk = nhatKy();
    assert(JSON.parse(nk.after_json).noiThi === 'IDP Hà Nội' && JSON.parse(nk.before_json).noiThi === null, nk.after_json);
    lt.luuLichThi(P.mbManager, cy, { noiThi: 'BC' });
    const ls = lt.lichSuLichThi([cy], 3).get(cy) ?? [];
    assert(ls[0]?.noiThi === 'BC', JSON.stringify(ls[0]));
    lt.luuLichThi(P.mbManager, cy, { noiThi: 'IDP Hà Nội' });   // Hoàn tác: PUT lại giá trị cũ
    assert(noiThi() === 'IDP Hà Nội', 'Hoàn tác');
    lt.luuLichThi(P.mbManager, cy, { noiThi: '' });
    assert(noiThi() === null, 'bỏ nơi thi');
  });

  check('NOI-THI (2) · kiểm: quá 40 ký tự → 400; QL chi nhánh khác → 403 (cùng quyền sửa ngày thi); dữ liệu không đổi', () => {
    assertThrows(() => lt.luuLichThi(P.mbManager, cy, { noiThi: 'x'.repeat(41) }), /tối đa/, 'không chặn nơi thi quá dài');
    assertThrows(() => lt.luuLichThi(P.cpManager, cy, { noiThi: 'IDP' }), /quyền/, 'Head CP sửa được lịch thi HV MB');
    assert(noiThi() === null, 'dữ liệu bị đổi khi lỗi');
  });

  check('NOI-THI (3) · migrate prNoiThi: thêm đúng cột noi_thi TEXT NULL như schema.sql; chạy lần hai không làm gì', () => {
    const tam = new Database(':memory:');
    tam.exec('CREATE TABLE learning_cycles (id INTEGER PRIMARY KEY)');
    const ap: string[] = [];
    mig.themCotPrNoiThi(tam, ap); mig.themCotPrNoiThi(tam, ap);
    assert(ap.length === 1, JSON.stringify(ap));
    const cot = (c: any) => c.prepare(`SELECT name, type, "notnull" AS nn, dflt_value AS dv FROM pragma_table_info('learning_cycles') WHERE name = 'noi_thi'`).all().map((x: any) => `${x.name}:${x.type}:${x.nn}:${x.dv}`).join(',');
    assert(cot(tam) === cot(conn) && cot(conn) === 'noi_thi:TEXT:0:null', `${cot(tam)} ≠ ${cot(conn)}`);
    tam.close();
  });

  check('N121 (1) · MỘT ô lịch thi: gõ dd/mm/yyyy = chốt ngày, mm/yyyy = tháng dự kiến; sai dạng báo tại ô; tháng đã qua bị chặn', () => {
    const H = '2026-12-01';
    const ngay = d.docONgay('19/12/2026', 'ngay-hoac-thang', H).iso;
    const thang = d.docONgay('01/2027', 'ngay-hoac-thang', H).iso;
    assert(ngay === '2026-12-19' && thang === '2027-01', `đọc hai dạng: ${ngay} · ${thang}`);
    assert(d.docONgay('13/2027', 'ngay-hoac-thang', H).loi && d.docONgay('abc', 'ngay-hoac-thang', H).loi && d.docONgay('31/02/2027', 'ngay-hoac-thang', H).loi, 'sai dạng phải có lỗi');
    assert(JSON.stringify(d.boLichTuONgay(ngay, H)) === JSON.stringify({ ketLuan: 'chot-ngay', ngay: '2026-12-19' }), 'ngày → chot-ngay');
    assert(JSON.stringify(d.boLichTuONgay(thang, H)) === JSON.stringify({ ketLuan: 'chuyen-thang', thang: '2027-01' }), 'tháng → chuyen-thang');
    assert(d.boLichTuONgay('2026-11', H) === null && d.boLichTuONgay('', H) === null && d.boLichTuONgay(null, H) === null, 'tháng đã qua / trống → không lưu');
    assert(d.boLichTuONgay('2026-12', H)?.thang === '2026-12' && d.boLichTuONgay('2026-11-20', H)?.ngay === '2026-11-20', 'tháng này được; ngày đã qua vẫn ghi được (ghi muộn ngày đã thi)');
    /* Máy chủ: tháng gõ vào ô lịch đè ngày đã chốt (về "Dự kiến"), ngày gõ vào đè tháng. */
    const r1 = lt.luuLichThi(P.mbManager, cy, d.boLichTuONgay('2027-03-10', H));
    const r2 = lt.luuLichThi(P.mbManager, cy, d.boLichTuONgay('2027-04', H));
    assert(r1.coNgay && r1.lichThi.ngay === '2027-03-10' && !r2.coNgay && r2.thangDuKien === '2027-04', `${JSON.stringify(r1.lichThi)} · ${JSON.stringify(r2.lichThi)}`);
  });

  check('N121 (2) · hộp sửa lịch thi: MỘT ô ONgay "ngay-hoac-thang" (đã thi: chỉ ngày), không nút chuyển Tháng dự kiến / Ngày thi, không ô ghi chú; ghi chú chỉ ở cột Ghi chú', () => {
    const src = fs.readFileSync(path.resolve('web/src/modules/students/HangLichThi.tsx'), 'utf8');
    const goc = fs.readFileSync(path.resolve('web/src/modules/students/GocLichThi.tsx'), 'utf8');
    const hop = src.slice(src.indexOf('export function HopLich'), src.indexOf('const CHU_KET_LUAN'));
    assert((hop.match(/<ONgay /g) ?? []).length === 1 && /kieu=\{r\.buoc === 'cho-kq' \? 'ngay' : 'ngay-hoac-thang'\}/.test(hop), 'hộp phải có đúng MỘT ô ONgay ngày-hoặc-tháng');
    assert(!/Tháng dự kiến/.test(hop) && !/setNgayKieu|aria-pressed/.test(hop), 'còn nút chuyển Tháng dự kiến / Ngày thi');
    assert(!/ghiChu|Ghi chú/.test(hop), 'hộp lịch còn ô ghi chú (trùng cột Ghi chú)');
    assert(/disabled=\{!body \|\| khoa\}/.test(hop), 'nút chính phải tắt khi chưa có ngày / tháng hợp lệ');
    assert(!/hanh\.suaGhi|suaGhi: \(/.test(src) && !/suaGhi: setSuaGhi/.test(goc) && !/\+ \$\{t\('Ghi chú'\)\}|Sửa ghi chú'\)/.test(src.slice(src.indexOf('export function DaiMo'))), 'còn nút "+ Ghi chú" / "Sửa ghi chú" ở Làm tiếp');
  });

  check('N121 (3) · cột Ghi chú nhìn ra bấm được: rê hiện khung (T6 N506, thay gạch chấm), trống = "+ Ghi chú" mờ (không "—"), tên đọc "Sửa ghi chú lịch thi"', () => {
    const src = fs.readFileSync(path.resolve('web/src/modules/students/HangLichThi.tsx'), 'utf8');
    const css = fs.readFileSync(path.resolve('web/src/index.css'), 'utf8');
    const cot = src.slice(src.indexOf('export function CotGhi'), src.indexOf('export function NutMo'));
    assert(/`\+ \$\{t\('Ghi chú'\)\}`/.test(cot) && !/'—'\}<\/span><\/button>/.test(cot), 'ô trống bấm được phải là "+ Ghi chú", không "—"');
    assert((cot.match(/Sửa ghi chú lịch thi \{ten\}/g) ?? []).length >= 2, 'nút ghi chú (trống / có chữ) thiếu tên đọc "Sửa ghi chú lịch thi"');
    assert(!/\.lt-ghi[^{]*\{[^}]*underline/.test(css) && /button\.lt-ghi:hover \{[^}]*background: var\(--accent-soft\); box-shadow: inset/.test(css), 'T6 (N506): ghi chú đứng yên không gạch, rê thì hiện khung');
  });
}
