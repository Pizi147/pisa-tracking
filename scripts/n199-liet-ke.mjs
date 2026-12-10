/**
 * N199 (chủ SP 10/12) — CHỈ ĐỌC: HV có MT lộ trình FT CŨ đã test (tuần test đã tới lúc kết thúc) mà điểm bị gõ vào MT của lộ trình MỚI
 * (ca thật: RF test 17/11, chưa điểm → HV sang lộ trình mới → GV gõ điểm 17/11 vào MT1 lộ trình mới W1 DEC).
 *
 *   ① "Nghi gõ nhầm": lượt MT của lộ trình FT mới có điểm, mà lộ trình FT ngay trước còn lượt chưa điểm (huỷ "Kết thúc lộ trình" hoặc còn chờ)
 *      có tuần test không muộn hơn ngày có điểm ở lượt mới — nơi điểm có thể đúng ra thuộc về (lớp vẫn test tuần đó dù lộ trình đã đóng). Ngày kết quả không phân biệt được (GV ghi theo MT mới), nên
 *      đây là danh sách để người xem từng ca, kèm SOS / tín hiệu / PA sinh từ lượt mới.
 *   ② "Đã test mà bị huỷ": MT chưa điểm của lộ trình đã kết thúc, huỷ "Kết thúc lộ trình" dù tuần test đã tới (N182 trước N199) — chỉ đếm + liệt kê.
 *
 * Không ghi câu nào. Chạy trên BẢN CHÉP: `npm run build:server` rồi `$env:PISA_DB = 'đường dẫn bản chép'; node scripts/n199-liet-ke.mjs [--json tệp]`.
 * Sửa: `scripts/n199-sua.mjs` (chạy thử mặc định).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const nap = (p) => import(pathToFileURL(path.join(GOC, 'dist-server/server/src', p)).href);
const { DB_PATH, closeDb, db } = await nap('db.js');
const { moTaDichDb } = await nap('moiTruong.js');

/** ① — một câu cho cả DB. Lộ trình trước = lộ trình FT `seq` lớn nhất nhỏ hơn của lộ trình mới, cùng em. */
export function lietKeDiemNham(conn) {
  return conn.prepare(
    `WITH moi AS (
       SELECT a.id AS luot_moi, a.attempt_no AS mt_moi, a.student_id, cy.id AS lt_moi, cy.route AS route_moi, cy.seq, substr(cy.started_at, 1, 10) AS bat_dau,
              (SELECT MIN(COALESCE(s.result_date, substr(s.entered_at, 1, 10))) FROM assessment_scores s
                WHERE s.attempt_id = a.id AND (s.band IS NOT NULL OR s.raw_score IS NOT NULL)) AS ngay_diem,
              (SELECT pr.code FROM report_periods pr WHERE pr.id = a.planned_period_id) AS tuan_moi
         FROM assessment_attempts a JOIN learning_cycles cy ON cy.id = a.cycle_id AND cy.route IS NOT NULL
        WHERE a.kind = 'mock' AND a.status != 'cancelled')
     SELECT m.*, st.student_code, st.full_name,
            cu.id AS lt_cu, cu.route AS route_cu, substr(cu.ended_at, 1, 10) AS ket_thuc
       FROM moi m JOIN students st ON st.id = m.student_id
       JOIN learning_cycles cu ON cu.id = (SELECT x.id FROM learning_cycles x WHERE x.student_id = m.student_id AND x.route IS NOT NULL AND x.seq < m.seq ORDER BY x.seq DESC LIMIT 1)
      WHERE m.ngay_diem IS NOT NULL
      ORDER BY st.student_code, m.mt_moi`,
  ).all().map((r) => ({
    ...r,
    /* Lượt cũ đã tới tuần test lúc kết thúc, chưa có điểm (huỷ "Kết thúc lộ trình" hoặc còn chờ). */
    luotCu: conn.prepare(
      `SELECT a.id, a.attempt_no, a.status, a.cancel_reason, pr.code AS tuan
         FROM assessment_attempts a JOIN report_periods pr ON pr.id = a.planned_period_id
        WHERE a.cycle_id = ? AND a.kind = 'mock' AND (a.status = 'planned' OR a.cancel_reason = 'Kết thúc lộ trình') AND pr.week_start <= ?
          AND NOT EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = a.id AND (s.band IS NOT NULL OR s.raw_score IS NOT NULL))
        ORDER BY pr.week_start, a.attempt_no`,
    ).all(r.lt_cu, r.ngay_diem),
    sos: conn.prepare(`SELECT id, status, topic FROM sos_cases WHERE attempt_id = ? ORDER BY id`).all(r.luot_moi),
    tinHieu: conn.prepare(`SELECT id, skill, status FROM case_signals WHERE attempt_id = ? ORDER BY id`).all(r.luot_moi),
    pa: conn.prepare(`SELECT i.id, i.case_id, i.kind, i.status FROM case_interventions i JOIN sos_cases c ON c.id = i.case_id WHERE c.attempt_id = ? ORDER BY i.id`).all(r.luot_moi),
  })).filter((r) => r.luotCu.length);
}

/** ② — MT đã tới tuần test lúc kết thúc mà bị huỷ "Kết thúc lộ trình" (không điểm). */
export function lietKeHuyDaTest(conn) {
  return conn.prepare(
    `SELECT a.id, a.attempt_no, a.student_id, st.student_code, st.full_name, cy.route, substr(cy.ended_at, 1, 10) AS ket_thuc, a.o_cho_tu, pr.code AS tuan
       FROM assessment_attempts a JOIN learning_cycles cy ON cy.id = a.cycle_id JOIN students st ON st.id = a.student_id
       LEFT JOIN report_periods pr ON pr.id = a.planned_period_id
      WHERE a.status = 'cancelled' AND a.cancel_reason = 'Kết thúc lộ trình' AND cy.route IS NOT NULL AND pr.week_start <= substr(cy.ended_at, 1, 10)
      ORDER BY cy.ended_at DESC, st.student_code`,
  ).all();
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(`[n199-liet-ke] Đích: ${moTaDichDb(DB_PATH)} — CHỈ ĐỌC, không sửa gì`);
  try {
    const conn = db();
    const nham = lietKeDiemNham(conn);
    const huy = lietKeHuyDaTest(conn);
    console.log(`\n① Nghi gõ nhầm sang lộ trình mới: ${nham.length} lượt / ${new Set(nham.map((r) => r.student_id)).size} HV`);
    for (const r of nham) {
      const cu = r.luotCu.map((x) => `MT${x.attempt_no} ${x.tuan} (${x.status === 'cancelled' ? 'đã huỷ' : 'chờ điểm'}, lượt ${x.id})`).join(', ');
      console.log(`  ${r.student_code} ${r.full_name}: ${r.route_cu} → ${r.route_moi} (bắt đầu ${r.bat_dau}) · MT${r.mt_moi} ${r.tuan_moi ?? ''} (lượt ${r.luot_moi}) điểm ngày ${r.ngay_diem}`
        + ` · lộ trình trước ${r.route_cu} (kết thúc ${r.ket_thuc ?? '—'}) còn: ${cu} · SOS ${r.sos.length} · tín hiệu ${r.tinHieu.length} · PA ${r.pa.length}`);
    }
    console.log(`\n② MT đã tới tuần test mà bị huỷ "Kết thúc lộ trình": ${huy.length} lượt / ${new Set(huy.map((r) => r.student_id)).size} HV`);
    for (const r of huy.slice(0, 40)) console.log(`  ${r.student_code} ${r.full_name}: ${r.route} MT${r.attempt_no} ${r.tuan} · kết thúc ${r.ket_thuc}`);
    if (huy.length > 40) console.log(`  … còn ${huy.length - 40} lượt (xem --json)`);
    const i = process.argv.indexOf('--json');
    if (i > 0 && process.argv[i + 1]) { fs.writeFileSync(process.argv[i + 1], JSON.stringify({ nham, huy }, null, 2)); console.log(`\nĐã ghi ${process.argv[i + 1]}`); }
  } finally { closeDb?.(); }
}
