/**
 * PHÉP KIỂM L-2 (PTA 02/12, theo N83 — việc / lượt phát sinh thuộc người / lớp lúc đó): SOS hiện tại ở bảng Tổng quan chia theo LỚP PHÁT SINH (lớp của lượt mới nhất
 * hợp lệ), không theo lớp đang học — HV chuyển / lên lớp sau Final có SOS không mang SOS sang hàng lớp mới (hồ sơ lớp mới cũng không đếm). Σ hàng + "Lớp đã kết thúc" = tổng;
 * SOS 1 / 2 / 3 cùng lớp với cột SOS.
 */
export async function runPrSosLopTests(t: any) {
  const { check, assert, conn, P } = t;
  const bcn: any = await import('../worklist/bangChiNhanh.ts');
  const dg: any = await import('../worklist/danhGia.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const { demoToday } = await import('../demoConfig.ts');
  const { xoaNho, trongBoNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nL-2 · SOS theo lớp phát sinh (Tổng quan)');
  check('L-2-1 · mọi HV SOS ở hàng lớp = lớp của lượt SOS; Σ hàng + Lớp đã kết thúc = tổng; SOS 1/2/3 cùng lớp; có ca HV đã chuyển lớp', () => {
    let chuyen = 0, soHang = 0;
    for (const p of [P.mbManager, P.admin]) for (const ct of d.CHUONG_TRINH) {
      xoaNho();
      trongBoNho(() => {
        const kq = bcn.tinh(p, { branchId: null, ct, chuY: true });
        const ev = dg.latestAttempts(dg.studentsInScope(p, null), 'valid', demoToday());
        const lopLuot = (sid: number) => (conn.prepare('SELECT class_id FROM assessment_attempts WHERE id = ?').get(ev.get(sid)?.attemptId ?? -1) as any)?.class_id ?? null;
        const hangs = kq.hang.flatMap((h: any) => h.lop ?? [h]);
        const phu = new Set<number>();
        for (const h of hangs) for (const sid of h.tap.sos) {
          phu.add(sid); soHang++;
          const l = lopLuot(sid);
          assert(l == null || l === h.id, `${ct}: HV ${sid} ở hàng lớp ${h.id} nhưng lượt SOS thuộc lớp ${l}`);
          const dangHoc = (conn.prepare(`SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'active' ORDER BY id DESC LIMIT 1`).get(sid) as any)?.class_id;
          if (l != null && dangHoc != null && dangHoc !== l) chuyen++;
          const muc = Math.min(3, ev.get(sid)?.sosLevel ?? 0);
          assert(h.tap[`sos${muc}`]?.has(sid), `${ct}: HV ${sid} SOS ${muc} không ở cột SOS ${muc} cùng hàng`);
        }
        for (const sid of kq.hangConLai?.tap.sos ?? []) phu.add(sid);
        assert([...kq.tongTap.sos].every((sid: number) => phu.has(sid)) && phu.size === kq.tongTap.sos.size, `${ct}: Σ hàng ≠ tổng SOS (${phu.size} ≠ ${kq.tongTap.sos.size})`);
      });
    }
    assert(soHang > 0, 'seed phải có HV SOS ở hàng lớp');
    assert(chuyen > 0, 'seed phải có HV SOS đã chuyển / lên lớp (ca L-2)');
  });
}
