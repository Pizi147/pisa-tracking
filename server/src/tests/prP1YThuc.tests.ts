/**
 * P1-Y-THUC (rà toàn bộ 11/11, chủ SP "sửa lỗi P1 luôn"):
 * G3-1 em chỉ quá hạn "xem" (không vi phạm bắt buộc) → tab Ý thức xếp nhóm Mới, giữ "Đã xem" — cùng phân loại Công việc (`yt_xem`) + máy chủ (`ghiNhan` cho phép).
 * G3-2 việc Trao đổi với PH của TVV khi lần xử lý còn chờ QL duyệt → panel ô ② "Chờ QL duyệt" (`choQlDuyet`), không "✓ WL 3" như đã xong.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export async function runPrP1YThucTests(t: any) {
  const { check, assert, conn } = t;
  console.log('\nP1-Y-THUC · quá hạn "xem" về nhóm Mới · Trao đổi với PH chờ QL duyệt');
  const d: any = await import('../../../shared/domain/index.ts');
  const { trangThaiYThuc } = await import('../yThuc/trangThai.ts');
  const { bangYThucLop } = await import('../yThuc/board.ts');
  const await_emCuaLop = await import('../yThuc/trangThai.ts');
  const { xemViecBaoPh } = await import('../yThuc/baoPhTvv.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { demoToday } = await import('../demoConfig.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
  const nguon = (f: string) => fs.readFileSync(path.join(ROOT, f), 'utf8');

  check('G3-1 · quaHanChiXem: chỉ quá hạn xem → true; có bắt buộc / đề xuất / nhóm khác → false', () => {
    assert(typeof d.quaHanChiXem === 'function', 'có hàm chung quaHanChiXem');
    assert(d.quaHanChiXem('qua_han', { soBatBuoc: 0, deXuat: null }), 'chỉ xem');
    assert(!d.quaHanChiXem('qua_han', { soBatBuoc: 1, deXuat: null }), 'có bắt buộc');
    assert(!d.quaHanChiXem('qua_han', { soBatBuoc: 0, deXuat: { id: 1 } }), 'đề xuất quá hạn');
    assert(!d.quaHanChiXem('bat_buoc', { soBatBuoc: 0, deXuat: null }) && !d.quaHanChiXem('moi', { soBatBuoc: 0, deXuat: null }), 'nhóm khác');
  });

  check('G3-1 → N246 · seed: HV chỉ có vi phạm chờ GVCN quyết → có hạn chờ quyết; quá hạn thì nhóm Quá hạn (lý do "xem"), chưa thì Mới; GVCN có ĐÚNG MỘT việc yt_xu_ly', () => {
    const lop = all(`SELECT DISTINCT e.class_id, e.student_id FROM enrollments e JOIN violations v ON v.student_id = e.student_id WHERE e.status = 'active'`);
    xoaNho();
    const tt = trangThaiYThuc([...new Set(lop.map((r) => r.student_id as number))]);
    const em = [...tt.values()].filter((x: any) => x.soMoi > 0 && x.soBatBuoc === 0 && !x.deXuat && !x.lanDangDi && x.gvcnId && !x.tamDung);
    assert(em.length > 0, 'seed: có HV chỉ có vi phạm chờ quyết');
    for (const x of em as any[]) {
      const quaHan = [...x.viPham.values()].some((v: any) => v.lyDoQuaHan === 'xem');
      assert(x.hanXem !== null && x.nhom === (quaHan ? 'qua_han' : 'moi') && (!quaHan || d.quaHanChiXem(x.nhom, x)), `HV ${x.studentId}: nhóm ${x.nhom}, hạn xem ${x.hanXem}`);
      const gvcn = loadPrincipal(x.gvcnId);
      xoaNho();
      const keys = [...new Set<string>((myWork(gvcn, {}) as any).items.map((i: any) => String(i.key)))].filter((k) => k.endsWith(`:${x.studentId}`) && k.startsWith('yt_'));
      assert(keys.length === 1 && keys[0] === `yt_xu_ly:${x.studentId}`, `HV ${x.studentId}: Công việc ${keys.join(', ')}`);
    }
  });

  check('G3-2 · Trao đổi với PH TVV: lần xử lý chờ QL duyệt → choQlDuyet (hạn QL trả lời); đã xử lý → null; panel ô ② dùng choQlDuyet', () => {
    const cho = all(`SELECT v.id, s.consultant_user_id AS tvv, y.han_duyet FROM viec_bao_ph v JOIN discipline_measures m ON m.id = v.measure_id JOIN students s ON s.id = v.student_id
      LEFT JOIN yeu_cau_duyet y ON y.loai = 'y_thuc' AND y.doi_tuong_loai = 'discipline_measure' AND y.doi_tuong_id = m.id AND y.trang_thai = 'cho'
      WHERE m.status = 'cho_duyet' AND s.consultant_user_id IS NOT NULL`);
    /* TINH-HINH (N1 sửa 12/11): lần chờ QL KHÔNG sinh việc TVV — seed không còn việc như vậy; `choQlDuyet` chỉ còn cho việc cũ (trước deploy). */
    assert(cho.length === 0 && all(`SELECT 1 FROM discipline_measures WHERE status = 'cho_duyet'`).length > 0, 'seed: lần chờ QL duyệt có, nhưng không có việc Trao đổi với PH');
    for (const r of cho) {
      xoaNho();
      const v: any = xemViecBaoPh(loadPrincipal(r.tvv), r.id);
      assert(v.choQlDuyet && v.choQlDuyet.han === (r.han_duyet ?? null), `việc ${r.id}: ${JSON.stringify(v.choQlDuyet)}`);
    }
    const xong = all(`SELECT v.id, s.consultant_user_id AS tvv FROM viec_bao_ph v JOIN discipline_measures m ON m.id = v.measure_id JOIN students s ON s.id = v.student_id
      WHERE m.status = 'done' AND s.consultant_user_id IS NOT NULL LIMIT 3`);
    assert(xong.length > 0, 'seed: có việc Trao đổi với PH của lần đã xử lý');
    for (const r of xong) { xoaNho(); assert((xemViecBaoPh(loadPrincipal(r.tvv), r.id) as any).choQlDuyet === null, `việc ${r.id}: đã xử lý → null`); }
    assert(/choQlDuyet/.test(nguon('web/src/modules/congViec/PanelBaoPhTvv.tsx')), 'PanelBaoPhTvv đọc choQlDuyet');
  });

  check('YT-lt · HV đã Lưu trữ không có trong danh sách lớp Ý thức (emCuaLop)', () => {
    const { emCuaLop } = await_emCuaLop;
    const r = conn.prepare(`SELECT e.class_id AS lop, e.student_id AS sid, s.archived_at AS luu FROM enrollments e JOIN students s ON s.id = e.student_id
      WHERE e.status IN ('active', 'paused') AND s.archived_at IS NULL ORDER BY e.id LIMIT 1`).get() as any;
    assert(!!r, 'seed: có HV đang học');
    try {
      xoaNho(); assert(emCuaLop(r.lop).includes(r.sid), 'HV chưa lưu trữ có trong danh sách');
      conn.prepare('UPDATE students SET archived_at = ? WHERE id = ?').run('2026-01-01', r.sid);
      xoaNho(); assert(!emCuaLop(r.lop).includes(r.sid), 'HV đã lưu trữ bị loại');
    } finally { conn.prepare('UPDATE students SET archived_at = NULL WHERE id = ?').run(r.sid); xoaNho(); }
  });

  check('YT-a · bảng lớp trả MỌI HV (emLop, theo tên), soLs = số dòng lịch sử, catLs; không thêm câu đọc', () => {
    const { emCuaLop } = await_emCuaLop;
    const lop = all(`SELECT ta.class_id AS id, MIN(ta.user_id) AS gvcn FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id AND c.status != 'finished' WHERE ta.is_core = 1 AND ta.status = 'active' GROUP BY ta.class_id ORDER BY ta.class_id LIMIT 3`);
    assert(lop.length > 0, 'seed: có lớp có GVCN');
    for (const l of lop) {
      xoaNho();
      const b: any = bangYThucLop(loadPrincipal(l.gvcn), l.id);
      const ids = emCuaLop(l.id);
      assert(b.emLop.length === ids.length && b.emLop.every((e: any) => ids.includes(e.studentId)), `lớp ${l.id}: emLop đủ ${ids.length} HV`);
      for (let i = 1; i < b.emLop.length; i++) assert(d.soTenVi(b.emLop[i - 1].ten, b.emLop[i].ten) <= 0, `lớp ${l.id}: emLop theo tên`);
      const laLs = d.laDongLs;   // GD-19: vi phạm Mới (không việc) cũng ở Lịch sử — cùng hàm máy chủ đếm soLs
      if (!b.catLs) for (const e of b.emLop) {
        const n = b.dongThoiGian.filter((x: any) => x.studentId === e.studentId && laLs(x)).length;
        assert(e.soLs === n, `lớp ${l.id} HV ${e.studentId}: soLs ${e.soLs} = ${n} dòng lịch sử đã nạp`);
      }
      assert(b.dongThoiGian.filter(laLs).length <= 150, 'phần Lịch sử vẫn trần 150');
    }
    assert(/emLop/.test(nguon('web/src/modules/yThuc/ClassYThucCard.tsx')) && /LsTai/.test(nguon('web/src/modules/yThuc/ClassYThucCard.tsx')), 'web dùng emLop + đọc lịch sử HV khi bị cắt');
  });

  check('PR-D · viPhamDangCho: từng loại dòng đang chờ tới khi nào (N451: đã ghi nhận chờ 15 ngày từ ngày ghi, ngày 16 vào Lịch sử)', () => {
    const H = '2026-12-20';
    const vp = (o: object) => d.viPhamDangCho({ loai: 'vi-pham', ngay: H, trangThai: 'da_ghi_nhan', ...o }, H);
    assert(vp({ ngay: '2026-12-06' }) && vp({ ngay: '2026-12-05' }) && !vp({ ngay: '2026-12-04' }), 'ghi nhận: 14 · 15 ngày còn chờ, 16 ngày vào Lịch sử');
    /* N451: tính theo ngày GHI, không theo ngày xảy ra. N479: nhắc nhở (chỉ còn dòng cũ) theo việc của TVV, không theo ngày. */
    for (const chiNhac of [false, true]) {
      const sau = (n: number, o: object) => d.viPhamDangCho({ loai: 'vi-pham', trangThai: 'da_ghi_nhan', chiNhac, ...(chiNhac ? { nhacPh: { trangThai: 'mo' } } : {}), ...o }, d.addDaysIso(H, n));
      for (const n of [0, 15, 16, 90, 400]) assert(sau(n, { ngay: H, ngayGhi: H }) === (chiNhac || n <= 15), `ghi ${H}, chiNhac ${chiNhac}: sau ${n} ngày`);
      assert(sau(0, { ngay: d.addDaysIso(H, -40), ngayGhi: H }), 'ghi hôm nay cho buổi 40 ngày trước: vẫn đang chờ');
      assert(sau(15, { ngay: H, ngayGhi: '2026-12-19' }) === chiNhac && sau(14, { ngay: H, ngayGhi: '2026-12-19' }), 'ghi 19/12: chờ đủ 15 ngày');
      for (const o of [{ rutLuc: H }, { dung: true }, { khongXuLy: { luc: H } }, { trangThai: 'da_xu_ly' }]) assert(!sau(0, { ngay: H, ngayGhi: H, ...o }), `ra khỏi đang chờ: ${JSON.stringify(o)}`);
    }
    for (const t of ['moi', 'can_xu_ly', 'qua_han']) assert(vp({ trangThai: t, ngay: '2026-01-01' }), `${t}: chờ GVCN quyết, không hết theo ngày`);
    for (const t of ['cho_duyet', 'da_xu_ly']) assert(!vp({ trangThai: t }), `${t}: đã nằm trong dòng của lần xử lý`);
    for (const o of [{ rutLuc: H, chiNhac: true }, { dung: true }, { khongXuLy: { luc: H, lyDo: '', boiName: null } }]) assert(!vp(o), `vào thẳng Lịch sử: ${JSON.stringify(o)}`);
    assert(vp({ trangThai: 'can_xu_ly', khongXuLy: { luc: H, lyDo: '', boiName: null } }), 'từng Không xử lý, sau đó thành bắt buộc: lại chờ GVCN');
    const xl = (o: object) => d.viPhamDangCho({ loai: 'xu-ly', ngay: '2026-01-01', status: 'done', baoPh: null, baoLai: null, ...o }, H);
    assert(xl({ status: 'cho_duyet' }) && xl({ status: 'da_duyet' }) && !xl({ status: 'tu_choi' }), 'chờ Head / Head đã duyệt còn chờ; bị từ chối thì không');
    assert(xl({ baoPh: { trangThai: 'mo' } }) && !xl({ baoPh: { trangThai: 'xong' } }) && !xl({ baoPh: { trangThai: 'bo' } }) && !xl({}), 'lần đã chốt: tới khi báo PH xong; không việc / việc bị bỏ → Lịch sử ngay');
    assert(xl({ baoPh: { trangThai: 'xong' }, hopMo: true }) && xl({ baoPh: { trangThai: 'mo' }, hopMo: true }), 'còn phần Meeting thì còn chờ dù TVV đã báo');
    assert(xl({ status: 'thu_hoi', baoLai: { trangThai: 'mo' } }) && !xl({ status: 'thu_hoi', baoPh: { trangThai: 'mo' } }), 'thu hồi: chỉ còn chờ khi có việc Báo lại PH');
    assert(!d.laDongLs({ loai: 'xu-ly', status: 'done', dangCho: true }) && d.laDongLs({ loai: 'xu-ly', status: 'done' }) && !d.laDongLs({ loai: 'vi-pham', trangThai: 'da_ghi_nhan', dangCho: true }), 'một dòng chỉ ở một nơi');
  });

  check('PR-D · lớp nhiều dòng: dòng đang chờ (và vi phạm của lần đó) luôn gửi đủ, chỉ cắt phần còn lại ở 150', () => {
    const l = all(`SELECT ta.class_id AS id, MIN(ta.user_id) AS gvcn, MIN(e.student_id) AS sid FROM teacher_assignments ta JOIN enrollments e ON e.class_id = ta.class_id AND e.status = 'active'
      WHERE ta.is_core = 1 AND ta.status = 'active' GROUP BY ta.class_id ORDER BY ta.class_id LIMIT 1`)[0];
    conn.exec('BEGIN IMMEDIATE');
    try {
      const them = conn.prepare(`INSERT INTO violations (student_id, class_id, category, occurred_on, reported_on, reported_by, description, created_at, chi_nhac, ten) VALUES (?, ?, 'homework', ?, ?, ?, 'x', ?, ?, 'Lỗi')`);
      const hom = demoToday(), cu = d.addDaysIso(hom, -31);
      for (let i = 0; i < 170; i++) them.run(l.sid, l.id, hom, hom, l.gvcn, `${hom}T01:00:00.000Z`, 0);
      for (let i = 0; i < 170; i++) them.run(l.sid, l.id, cu, cu, l.gvcn, `${cu}T01:00:00.000Z`, 1);   // nhắc nhở cũ không có việc → Lịch sử (N479)
      xoaNho();
      const b: any = bangYThucLop(loadPrincipal(l.gvcn), l.id);
      const cho = b.dongThoiGian.filter((x: any) => x.dangCho);
      assert(cho.length >= 170 && b.catLs === true, `đủ dòng đang chờ: ${cho.length}`);
      assert(b.dongThoiGian.filter(d.laDongLs).length <= 150, 'phần Lịch sử vẫn trần 150');
      assert(b.emLop.find((e: any) => e.studentId === l.sid).soLs >= 170, 'soLs đếm đủ dù dòng bị cắt');
    } finally { conn.exec('ROLLBACK'); xoaNho(); }
  });
}
