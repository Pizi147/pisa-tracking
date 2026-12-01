/**
 * PHÉP KIỂM L-1 (PTA 02/12, N92 + N131): Kết quả PA — sổ nghĩa vụ (`nghiaVuKetQuaPa` → `obligations`, nguồn Bảng vận hành / Phân tích GV) và Công việc
 * (`cauPaGhiKetQua`) dùng MỘT điều kiện `PA_NO_KET_QUA`: mọi PA có kỳ chưa ghi đã quá hạn ở sổ ⇔ có dòng Kết quả PA quá hạn ở Công việc (QT Tất cả, kèm > 30 ngày).
 * Ca N46 (lộ trình đã có KQ thi thật — như Tạm dừng): cả hai cùng bỏ (trước: sổ vẫn báo "Chưa làm", Công việc không có việc — bản thật 10 kỳ).
 */
export async function runPrKyKqPaTests(t: any) {
  const { check, assert, conn, P } = t;
  const mt: any = await import('../worklist/metrics.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const { demoToday } = await import('../demoConfig.ts');
  const { xoaNho, trongBoNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nL-1 · Kết quả PA: sổ nghĩa vụ ↔ Công việc cùng điều kiện');
  const cns = (conn.prepare('SELECT id FROM branches ORDER BY id').all() as any[]).map((r) => r.id as number);
  const doc = () => {
    const homNay = demoToday();
    xoaNho();
    const so = trongBoNho(() => mt.nghiaVuKetQuaPa(P.admin, cns, homNay).ct) as Map<number, { han: string; ghi: string | null; iv: number }>;
    const soIv = new Set([...so.values()].filter((x) => !x.ghi && x.han < homNay).map((x) => x.iv));
    xoaNho();
    const items = trongBoNho(() => mw.myWork(P.admin, { nguoi: 'tat-ca', tachCuaToi: true, kemQuaHan30: true }).items) as any[];
    const cvIv = new Set(items.filter((x) => x.group === 'ghi_ket_qua_pa' && x.urgency === 'overdue' && /^action:\d+$/.test(x.key)).map((x) => Number(x.key.slice(7))));
    return { soIv, cvIv };
  };
  check('L-1-1 · PA có kỳ quá hạn chưa ghi ở sổ ⇔ dòng Kết quả PA quá hạn ở Công việc; N46 (lộ trình có KQ thi thật) — cả hai cùng bỏ', () => {
    const { soIv, cvIv } = doc();
    const chiSo = [...soIv].filter((x) => !cvIv.has(x)), chiCv = [...cvIv].filter((x) => !soIv.has(x));
    assert(soIv.size > 0, 'seed phải có kỳ Kết quả PA quá hạn');
    assert(!chiSo.length && !chiCv.length, `lệch: chỉ sổ [${chiSo.slice(0, 8)}] · chỉ Công việc [${chiCv.slice(0, 8)}]`);
    const iv = [...soIv][0];
    const cy = (conn.prepare(`SELECT COALESCE(sc.cycle_id, (SELECT a.cycle_id FROM assessment_attempts a WHERE a.id = sc.attempt_id)) AS cy FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id WHERE iv.id = ?`).get(iv) as any)?.cy;
    assert(cy, `PA ${iv} phải có lộ trình`);
    conn.exec('BEGIN IMMEDIATE');
    try {
      conn.prepare(`UPDATE learning_cycles SET route = COALESCE(route, 'ft'), thi_that_khong_thi = 1, buoc_tiep = NULL WHERE id = ?`).run(cy);
      const sau = doc();
      assert(!sau.soIv.has(iv) && !sau.cvIv.has(iv), `N46: PA ${iv} phải rời cả sổ (${sau.soIv.has(iv)}) lẫn Công việc (${sau.cvIv.has(iv)})`);
    } finally { conn.exec('ROLLBACK'); xoaNho(); }
  });

  check('L-1-2 · PA 1 buổi (N131 ①, #2561): sổ đếm kỳ 7 ngày — cùng `soNgayKyKqPa` với hạn kỳ Công việc; PA nhiều buổi giữ kỳ theo cấu hình', () => {
    const homNay = demoToday();
    const { soIv } = doc();
    const iv = [...soIv][0];
    conn.exec('BEGIN IMMEDIATE');
    try {
      const due = d.addDaysIso(homNay, -16);
      conn.prepare(`UPDATE case_interventions SET so_buoi = 1, action_due = ? WHERE id = ?`).run(due, iv);
      conn.prepare(`DELETE FROM case_followups WHERE intervention_id = ?`).run(iv);
      xoaNho();
      const so = trongBoNho(() => mt.nghiaVuKetQuaPa(P.admin, cns, homNay).ct) as Map<number, { han: string; ghi: string | null; iv: number }>;
      const han = [...so.values()].filter((x) => x.iv === iv && !x.ghi).map((x) => x.han).sort();
      assert(JSON.stringify(han) === JSON.stringify([due, d.addDaysIso(due, 7), d.addDaysIso(due, 14)]), `PA 1 buổi: kỳ sổ phải cách 7 ngày: ${JSON.stringify(han)}`);
      assert(d.soNgayKyKqPa(homNay, 1) === 7 && d.soNgayKyKqPa(homNay, 5) === 7 * d.hanTai('ghi_kq_pa', homNay).kyTuan, 'soNgayKyKqPa: 1 buổi = 7, nhiều buổi = kỳ cấu hình');
    } finally { conn.exec('ROLLBACK'); xoaNho(); }
  });
}
