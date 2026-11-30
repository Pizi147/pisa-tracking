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
  const { ghiNhan } = await import('../yThuc/xuLy.ts');
  const { xemViecBaoPh } = await import('../yThuc/baoPhTvv.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const { loadPrincipal } = await import('../permissions.ts');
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

  check('G3-1 → LG-11 · seed: vi phạm Mới không hạn, không quá hạn "xem" — HV chỉ có vi phạm Mới không ở nhóm Quá hạn, không việc yt_xem; "Đã xem" vẫn chạy', () => {
    const lop = all(`SELECT DISTINCT e.class_id, e.student_id FROM enrollments e JOIN violations v ON v.student_id = e.student_id WHERE e.status = 'active'`);
    xoaNho();
    const tt = trangThaiYThuc([...new Set(lop.map((r) => r.student_id as number))]);
    assert(![...tt.values()].some((x: any) => [...x.viPham.values()].some((v: any) => v.lyDoQuaHan === 'xem')), 'không còn quá hạn lý do xem');
    const em = [...tt.values()].filter((x: any) => x.soMoi > 0 && x.soBatBuoc === 0 && !x.deXuat && x.gvcnId && !x.tamDung);
    assert(em.length > 0, 'seed: có HV chỉ có vi phạm Mới');
    for (const x of em as any[]) {
      assert(x.nhom === 'moi' && x.hanXem === null, `HV ${x.studentId}: nhóm ${x.nhom}, hạn xem ${x.hanXem}`);
      const gvcn = loadPrincipal(x.gvcnId);
      xoaNho();
      const keys = [...new Set<string>((myWork(gvcn, {}) as any).items.map((i: any) => String(i.key)))].filter((k) => k.endsWith(`:${x.studentId}`));
      assert(!keys.some((k) => k.startsWith('yt_')), `HV ${x.studentId}: Công việc ${keys.join(', ')}`);
      const ids = [...x.viPham].filter(([, v]: any) => v.t === 'moi').map(([id]: any) => id);
      conn.exec('BEGIN IMMEDIATE');
      try { xoaNho(); assert(ghiNhan(gvcn, x.studentId, ids).soGhiNhan === ids.length, 'Đã xem được'); } finally { conn.exec('ROLLBACK'); xoaNho(); }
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
    const lop = all(`SELECT ta.class_id AS id, MIN(ta.user_id) AS gvcn FROM teacher_assignments ta WHERE ta.is_core = 1 AND ta.status = 'active' GROUP BY ta.class_id ORDER BY ta.class_id LIMIT 3`);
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
      assert(b.dongThoiGian.length <= 150, 'dongThoiGian vẫn trần 150');
    }
    assert(/emLop/.test(nguon('web/src/modules/yThuc/ClassYThucCard.tsx')) && /LsTai/.test(nguon('web/src/modules/yThuc/ClassYThucCard.tsx')), 'web dùng emLop + đọc lịch sử HV khi bị cắt');
  });
}
