/**
 * PHÉP KIỂM N314 (chủ SP 21/12): kỹ năng BỊ HUỶ nói rõ là huỷ; "–" chỉ cho chưa có điểm.
 *   N314-1 — chữ dùng chung `chuBiHuy` (gộp theo lý do) + `nhanDocTheSos` nối "bị huỷ …".
 *   N314-2 — mô tả SOS lập sẵn có dòng "Bị huỷ n kỹ năng"; kỹ năng chưa có điểm không bị ghi là huỷ; lượt chưa chốt không ghi "Điểm đã chốt".
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrN314Tests(t: YThucTestKit) {
  const { check, assert, conn } = t as any;
  console.log('\nN314 · kỹ năng bị huỷ nói rõ là huỷ');
  const d: any = await import('../../../shared/domain/index.ts');
  const ph: any = await import('../yThuc/phoiHop.ts');
  const nc: any = await import('../platform/nguCanhRequest.ts');
  const { xoaNho } = nc;
  const prof: any = await import('../students/profile.ts');
  const classes: any = await import('../classes/classes.ts');
  const th: any = await import('../phanTich/tongHop.ts');

  check('N314-1 · chuBiHuy gộp theo lý do; nhanDocTheSos nêu kỹ năng huỷ', () => {
    const huy = [{ kn: 'L', ma: 2 }, { kn: 'R', ma: 1 }, { kn: 'W', ma: 1 }];
    assert(d.chuBiHuy(huy) === 'L (huỷ tay) · R, W (vắng 2 lần)', d.chuBiHuy(huy));
    assert(d.chuBiHuy([{ kn: 'S', ma: 3 }]) === '', 'N484: quá 30 ngày chưa chấm không phải bị huỷ');
    assert(d.chuBiHuy([{ kn: 'S', ma: 0 }]) === 'S (Head từ chối dời)', 'mã cũ');
    assert(d.lyDoHuyTuMa(2) === 'huỷ tay', 'chip huỷ tay rê thấy lý do');   // bấm thử 21/12
    const the = { luot: 'MT5', ovr: null, moc: 6.5, truot: ['S'], tam: false, huy };
    assert(d.nhanDocTheSos(the).includes('bị huỷ L (huỷ tay) · R, W (vắng 2 lần)'), d.nhanDocTheSos(the));
    assert(!d.nhanDocTheSos({ ...the, huy: undefined }).includes('huỷ'), 'không huỷ thì không chữ');
  });

  check('N314-2 · mô tả SOS, nội dung báo PH và thẻ cùng nói kỹ năng huỷ; chưa có điểm thì không', () => {
    /* Lượt SOS có việc con, đủ 4 kỹ năng, đã chốt. */
    const id = (conn.prepare(`SELECT DISTINCT x.attempt_id AS id FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id
        WHERE x.status != 'removed' AND a.status != 'cancelled' AND a.kind = 'mock'
          AND (SELECT COUNT(*) FROM attempt_skills s WHERE s.attempt_id = a.id AND s.required = 1) = 4 LIMIT 1`).get() as any).id as number;
    conn.exec('SAVEPOINT n314');
    try {
      for (const [k, ma] of [['listening', 2], ['reading', 1]] as const) {
        conn.prepare('DELETE FROM assessment_scores WHERE attempt_id = ? AND skill = ?').run(id, k);
        conn.prepare(`UPDATE attempt_skills SET sit_status = 'cancelled', huy_vang = ? WHERE attempt_id = ? AND skill = ?`).run(ma, id, k);
      }
      xoaNho();
      const s = ph.moTaSosTuDong([id]).get(id) as string;
      assert(/^- \*\*Bị huỷ 2 kỹ năng:\*\* L \(huỷ tay\) · R \(vắng 2 lần\)/m.test(s), s);
      assert(!s.includes('Overall **—:**'), 'không Overall thì không "Overall —:" (PTA 21/12)');
      /* Đổi R thành chưa có điểm: không còn trong câu huỷ. */
      conn.prepare(`UPDATE attempt_skills SET sit_status = 'scheduled', huy_vang = 0 WHERE attempt_id = ? AND skill = 'reading'`).run(id);
      xoaNho();
      const s2 = ph.moTaSosTuDong([id]).get(id) as string;
      assert(/^- \*\*Bị huỷ 1 kỹ năng:\*\* L \(huỷ tay\)$/m.test(s2) && !s2.includes('Điểm đã chốt'), s2);
    } finally { conn.exec('ROLLBACK TO n314; RELEASE n314'); xoaNho(); }
  });

  check('N314-3 · hồ sơ HV: huyKn (mã lý do) · vangKn; kỹ năng có điểm / không phải học không có mặt; số câu trong trần', () => {
    const P = (t as any).P;
    const a = conn.prepare(`SELECT a.id, a.student_id, a.cycle_id FROM assessment_attempts a WHERE a.kind = 'mock' AND a.status != 'cancelled'
        AND (SELECT COUNT(*) FROM attempt_skills s WHERE s.attempt_id = a.id AND s.required = 1) = 4 ORDER BY a.id LIMIT 1`).get() as any;
    const { chayTrongRequest, soCauSql } = nc;
    const doc = () => { xoaNho(); const truoc = soCauSql(); const hs: any = chayTrongRequest('GET', () => prof.studentProfile(P.admin, a.student_id, a.cycle_id));
      return { x: hs.attempts.find((y: any) => y.id === a.id), so: soCauSql() - truoc }; };
    const goc = doc();
    conn.exec('SAVEPOINT n314b');
    try {
      conn.prepare(`INSERT OR IGNORE INTO assessment_scores (attempt_id, skill, band) VALUES (?, 'speaking', 6)`).run(a.id);
      conn.prepare(`UPDATE assessment_scores SET band = 6 WHERE attempt_id = ? AND skill = 'speaking'`).run(a.id);
      conn.prepare(`DELETE FROM assessment_scores WHERE attempt_id = ? AND skill IN ('listening', 'reading', 'writing1', 'writing2')`).run(a.id);
      conn.prepare(`UPDATE attempt_skills SET sit_status = 'cancelled', huy_vang = 2 WHERE attempt_id = ? AND skill = 'listening'`).run(a.id);
      conn.prepare(`UPDATE attempt_skills SET sit_status = 'absent' WHERE attempt_id = ? AND skill = 'reading'`).run(a.id);
      conn.prepare(`UPDATE attempt_skills SET sit_status = 'cancelled', huy_vang = 1, required = 0 WHERE attempt_id = ? AND skill = 'writing'`).run(a.id);
      const { x, so } = doc();
      assert(x.huyKn?.listening === 2 && !('writing' in x.huyKn) && !('speaking' in x.huyKn), JSON.stringify(x.huyKn));
      assert(x.vangKn.includes('reading') && !x.vangKn.includes('speaking'), JSON.stringify(x.vangKn));
      assert(goc.so <= 90 && so <= 90, `số câu ${goc.so} / ${so} vượt trần 90 (tocDoDuong)`);
      console.log(`    · số câu /students/{hv}: ${goc.so} (ca dựng: ${so})`);
    } finally { conn.exec('ROLLBACK TO n314b; RELEASE n314b'); xoaNho(); }
  });

  check('N314-4 · hồ sơ lớp (classes.ts) + bảng lượt Phân tích (tongHop.ts): cùng kỹ năng huỷ, ô có điểm thì không', () => {
    const P = (t as any).P;
        const a = conn.prepare(`SELECT a.id, a.class_id FROM assessment_attempts a WHERE a.kind = 'mock' AND a.status != 'cancelled' AND a.class_id IS NOT NULL
        AND (SELECT COUNT(*) FROM attempt_skills s WHERE s.attempt_id = a.id AND s.required = 1) = 4
        AND EXISTS (SELECT 1 FROM assessment_scores x WHERE x.attempt_id = a.id AND x.skill = 'speaking' AND x.band IS NOT NULL) ORDER BY a.id DESC LIMIT 1`).get() as any;
    conn.exec('SAVEPOINT n314c');
    try {
      conn.prepare(`DELETE FROM assessment_scores WHERE attempt_id = ? AND skill IN ('listening', 'writing1', 'writing2')`).run(a.id);
      conn.prepare(`UPDATE attempt_skills SET sit_status = 'cancelled', huy_vang = 1 WHERE attempt_id = ? AND skill IN ('listening', 'writing')`).run(a.id);
      conn.prepare(`UPDATE attempt_skills SET sit_status = 'cancelled', huy_vang = 2 WHERE attempt_id = ? AND skill = 'speaking'`).run(a.id);   // huỷ nhưng còn điểm
      xoaNho();
      const h = (classes.classRoster(P.admin, a.class_id) as any[]).flatMap((r) => r.history ?? []).find((x: any) => x.id === a.id);
      assert(h && h.huyKn?.listening === 1 && h.huyKn?.writing === 1, `classes: ${JSON.stringify(h?.huyKn)}`);
      xoaNho();
      const d = th.dongLuotDiemCua(P.admin, [a.id]).get(a.id);
      assert(d.huyKn?.l === 1 && d.huyKn?.w1 === 1 && d.huyKn?.w2 === 1 && d.huyKn?.s === undefined && d.kn.s !== null, `tongHop: ${JSON.stringify(d.huyKn)}`);
    } finally { conn.exec('ROLLBACK TO n314c; RELEASE n314c'); xoaNho(); }
  });
}
