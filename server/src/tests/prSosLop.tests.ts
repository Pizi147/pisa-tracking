/**
 * PHÉP KIỂM L-2 (PTA 02/12, N83 + N48): SOS hiện tại ở bảng Tổng quan chia lớp bằng MỘT hàm `lopCuaSos`, khớp hồ sơ lớp:
 *   ① FT chuyển giữa khoá → SOS đi theo HV (hàng lớp đang học, không ở hàng lớp cũ) · ② lớp thường đã lên lộ trình mới → hết Đang SOS (N422); chuyển lớp trong cùng lộ trình → không ở hàng lớp mới,
 *   không ở hàng lớp cũ (HV đã rời — N48), dồn hàng dư "HV đã chuyển lớp" · ③ HV ở nguyên → hàng lớp mình. Σ hàng + hàng dư = tổng; SOS 1 / 2 / 3 cùng hàng với cột SOS;
 *   mỗi hàng lớp = SOS của hồ sơ lớp đó (roster).
 */
export async function runPrSosLopTests(t: any) {
  const { check, assert, conn, P } = t;
  const bcn: any = await import('../worklist/bangChiNhanh.ts');
  const dg: any = await import('../worklist/danhGia.ts');
  const cl: any = await import('../classes/classes.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const { demoToday } = await import('../demoConfig.ts');
  const { xoaNho, trongBoNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nL-2 · SOS theo lớp: FT đi theo HV · lớp thường theo lớp phát sinh · khớp hồ sơ lớp');
  const lopLuot = (sid: number, ev: Map<number, any>) => (conn.prepare('SELECT class_id FROM assessment_attempts WHERE id = ?').get(ev.get(sid)?.attemptId ?? -1) as any)?.class_id ?? null;
  const dangHoc = (sid: number) => (conn.prepare(`SELECT MAX(class_id) AS c FROM enrollments WHERE student_id = ? AND status = 'active'`).get(sid) as any)?.c ?? null;
  const laFt = (c: number | null) => !!c && !!(conn.prepare('SELECT is_fast_track FROM classes WHERE id = ?').get(c) as any)?.is_fast_track;
  const bang = (p: any, ct: string) => { xoaNho(); return trongBoNho(() => ({ kq: bcn.tinh(p, { branchId: null, ct, chuY: true }), ev: dg.latestAttempts(dg.studentsInScope(p, null), 'valid', demoToday()) })); };
  const hangCua = (kq: any) => kq.hang.flatMap((h: any) => h.lop ?? [h]);

  check('L-2-1 · mỗi HV SOS ở đúng hàng theo luật (③ ở nguyên · ① FT theo lớp đang học · ② lớp thường đã rời → hàng dư); Σ = tổng; SOS 1/2/3 cùng hàng; HV đã lên lớp không còn Đang SOS (N422)', () => {
    let o3 = 0, o2 = 0;
    for (const p of [P.mbManager, P.admin]) for (const ct of d.CHUONG_TRINH) {
      const { kq, ev } = bang(p, ct);
      const phu = new Set<number>();
      for (const h of hangCua(kq)) for (const sid of h.tap.sos) {
        phu.add(sid);
        const lp = lopLuot(sid, ev), dh = dangHoc(sid);
        assert(dh === h.id && (lp == null || lp === dh || (laFt(lp) && laFt(dh))), `${ct}: HV ${sid} ở hàng ${h.id} (lượt lớp ${lp}, đang học ${dh})`);
        if (lp === dh) o3++;
        assert(h.tap[`sos${Math.min(3, ev.get(sid)?.sosLevel ?? 0)}`]?.has(sid), `${ct}: HV ${sid} khác hàng ở cột SOS 1/2/3`);
      }
      for (const sid of kq.hangConLai?.tap.sos ?? []) {
        phu.add(sid);
        const lp = lopLuot(sid, ev), dh = dangHoc(sid);
        if (lp != null && dh != null && lp !== dh && !(laFt(lp) && laFt(dh))) o2++;
      }
      assert(phu.size === kq.tongTap.sos.size && [...kq.tongTap.sos].every((x: number) => phu.has(x)), `${ct}: Σ hàng + hàng dư ≠ tổng SOS`);
    }
    assert(o3 > 0, 'seed phải có ca ③ HV ở nguyên');
    assert(o2 === 0, `N422: còn ${o2} HV lớp thường đã lên lớp mà Đang SOS theo bài lớp cũ`);
  });

  check('L-2-2 · ① FT chuyển giữa khoá: SOS sang hàng lớp FT mới, rời hàng lớp FT cũ', () => {
    const { kq, ev } = bang(P.admin, 'ft');
    const h0 = hangCua(kq).find((h: any) => [...h.tap.sos].some((sid: number) => lopLuot(sid, ev) === h.id));
    assert(h0, 'seed phải có HV FT SOS ở nguyên lớp');
    const sid = [...h0.tap.sos].find((x: number) => lopLuot(x, ev) === h0.id) as number;
    const moi = (conn.prepare(`SELECT id FROM classes WHERE is_fast_track = 1 AND status = 'active' AND id != ? AND branch_id = (SELECT branch_id FROM classes WHERE id = ?) ORDER BY id LIMIT 1`).get(h0.id, h0.id) as any)?.id;
    assert(moi, 'seed phải có lớp FT thứ hai cùng chi nhánh');
    conn.exec('BEGIN IMMEDIATE');
    try {
      conn.prepare(`UPDATE enrollments SET status = 'transferred', ended_at = ? WHERE student_id = ? AND class_id = ? AND status = 'active'`).run(demoToday(), sid, h0.id);
      conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?, ?, 'active', ?, ?)`).run(sid, moi, demoToday(), new Date().toISOString());
      const sau = bang(P.admin, 'ft').kq;
      const hs = hangCua(sau);
      assert(hs.find((h: any) => h.id === moi)?.tap.sos.has(sid), `HV ${sid} phải ở hàng lớp FT mới ${moi}`);
      assert(!hs.find((h: any) => h.id === h0.id)?.tap.sos.has(sid), `HV ${sid} không còn ở hàng lớp FT cũ ${h0.id}`);
    } finally { conn.exec('ROLLBACK'); xoaNho(); }
  });

  check('L-2-3 · mỗi hàng lớp Tổng quan = SOS của hồ sơ lớp đó (roster, HV đang học)', () => {
    const lech: string[] = [];
    for (const ct of d.CHUONG_TRINH) {
      const { kq } = bang(P.admin, ct);
      for (const h of hangCua(kq)) {
        xoaNho();
        const r = trongBoNho(() => cl.classRoster(P.admin, h.id));
        const rows = (r.rows ?? r.students ?? r) as any[];
        const hs = new Set(rows.filter((x) => x.status === 'active' && (x.sosLevel ?? 0) > 0).map((x) => x.id));
        const tq = h.tap.sos as Set<number>;
        if (hs.size !== tq.size || [...tq].some((x) => !hs.has(x))) lech.push(`${h.nhan}: hồ sơ lớp [${[...hs]}] ↔ Tổng quan [${[...tq]}]`);
      }
    }
    assert(!lech.length, `lệch: ${lech.slice(0, 6).join(' · ')}`);
  });
}
