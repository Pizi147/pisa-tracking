/**
 * N221 (chủ SP 14/12, MB FT 572) — CHỈ ĐỌC: danh sách để người quản lý GÕ LẠI Tuần bắt đầu đúng TRƯỚC khi deploy N221
 * (sau deploy, lượt đang ở tuần đã qua không tự dời về nữa — luật ⓐ `khongVeQua`).
 *
 *   ① Lộ trình FT đang chạy có Tuần bắt đầu SỚM HƠN tuần lộ trình trước (seq liền trước) kết thúc → gợi ý: tuần lộ trình trước kết thúc.
 *   ② Lộ trình có lượt MT tự xếp (`plan_source='auto'`), chưa điểm, xếp ở tuần sớm hơn Tuần bắt đầu của chính lộ trình đó → gợi ý: tuần MT theo
 *      lịch lớp tính từ Tuần bắt đầu (cùng công thức `suggestedMockWeeks`, tính tại chỗ — không gọi `ensurePeriods` vì hàm đó ghi tuần mới).
 *
 * Không ghi câu nào. Chạy trên BẢN CHÉP: `npm run build:server` rồi `$env:PISA_DB = 'đường dẫn bản chép'; node scripts/n221-liet-ke.mjs [--json tệp]`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const nap = (p) => import(pathToFileURL(path.join(GOC, 'dist-server', p)).href);
const { DB_PATH, closeDb, db } = await nap('server/src/db.js');
const { moTaDichDb } = await nap('server/src/moiTruong.js');
const { demoToday } = await nap('server/src/demoConfig.js');
const { lichMtCua } = await nap('server/src/classes/schedule.js');
const { tuanHocCuaMt, tuanLich } = await nap('shared/domain/index.js');

/** Thứ Hai của ngày `d` (ISO) — SQLite: lùi 6 ngày rồi tới Thứ Hai kế. */
const THU_HAI = (d) => `date(substr(${d}, 1, 10), '-6 days', 'weekday 1')`;
/** Chi nhánh · lớp đang học (ghi danh active mới nhất) · HV của lộ trình `cy`. */
const AI = `st.student_code, st.full_name, b.code AS chi_nhanh, c.code AS lop, c.lich_mt, c.route AS route_lop
  FROM learning_cycles cy JOIN students st ON st.id = cy.student_id
  LEFT JOIN enrollments e ON e.id = (SELECT x.id FROM enrollments x WHERE x.student_id = cy.student_id AND x.status = 'active' ORDER BY x.id DESC LIMIT 1)
  LEFT JOIN classes c ON c.id = e.class_id LEFT JOIN branches b ON b.id = c.branch_id`;

/** ① — một câu cho cả DB. */
export function lietKeSomHonTruoc(conn) {
  return conn.prepare(
    `SELECT cy.id AS lt, cy.route, pr.week_start AS tuan_bd, ${THU_HAI('cu.ended_at')} AS goi_y, ${AI}
       JOIN report_periods pr ON pr.id = cy.start_period_id
       JOIN learning_cycles cu ON cu.id = (SELECT x.id FROM learning_cycles x WHERE x.student_id = cy.student_id AND x.seq < cy.seq ORDER BY x.seq DESC LIMIT 1)
      WHERE cy.status = 'active' AND cy.route IS NOT NULL AND cu.ended_at IS NOT NULL AND pr.week_start < ${THU_HAI('cu.ended_at')}
      ORDER BY b.code, c.code, st.student_code`,
  ).all();
}

/** ② — một câu cho cả DB; tuần gợi ý tính trong JS từ lịch lớp. */
export function lietKeMtTruocBatDau(conn) {
  const ds = conn.prepare(
    `SELECT cy.id AS lt, cy.route, cy.status, bd.week_start AS tuan_bd, a.id AS luot, a.attempt_no, pa.week_start AS tuan_mt, ${AI}
       JOIN report_periods bd ON bd.id = cy.start_period_id
       JOIN assessment_attempts a ON a.cycle_id = cy.id AND a.kind = 'mock' AND a.status = 'planned' AND a.plan_source = 'auto'
       JOIN report_periods pa ON pa.id = a.planned_period_id
      WHERE pa.week_start < bd.week_start
        AND NOT EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = a.id AND (s.band IS NOT NULL OR s.raw_score IS NOT NULL))
      ORDER BY b.code, c.code, st.student_code, a.attempt_no`,
  ).all();
  return ds.map((r) => {
    const lich = lichMtCua({ lich_mt: r.lich_mt, route: r.route_lop }, r.route);
    const d = new Date(`${r.tuan_bd}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + 7 * (tuanHocCuaMt(lich, r.attempt_no) - 1));
    return { ...r, goi_y: lich.length ? d.toISOString().slice(0, 10) : null };
  });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(`[n221-liet-ke] Đích: ${moTaDichDb(DB_PATH)} — CHỈ ĐỌC, không sửa gì`);
  try {
    const conn = db();
    const hn = demoToday();
    const w = (d) => (d ? tuanLich(String(d).slice(0, 10), hn) : '—');
    const somHon = lietKeSomHonTruoc(conn);
    console.log(`\n① Tuần bắt đầu sớm hơn lộ trình trước kết thúc: ${somHon.length} lộ trình`);
    for (const r of somHon) {
      console.log(`  ${r.chi_nhanh ?? '—'} · ${r.lop ?? '—'} · ${r.student_code} ${r.full_name} (lộ trình ${r.lt} ${r.route}): Tuần bắt đầu ${w(r.tuan_bd)} → gợi ý ${w(r.goi_y)}`);
    }
    const mt = lietKeMtTruocBatDau(conn);
    console.log(`\n② MT tự xếp chưa điểm ở tuần sớm hơn Tuần bắt đầu: ${mt.length} lượt / ${new Set(mt.map((r) => r.lt)).size} lộ trình`);
    for (const r of mt) {
      console.log(`  ${r.chi_nhanh ?? '—'} · ${r.lop ?? '—'} · ${r.student_code} ${r.full_name} (lộ trình ${r.lt} ${r.route}, ${r.status}, bắt đầu ${w(r.tuan_bd)}): MT${r.attempt_no} ${w(r.tuan_mt)} → gợi ý ${w(r.goi_y)} (lượt ${r.luot})`);
    }
    const i = process.argv.indexOf('--json');
    if (i > 0 && process.argv[i + 1]) { fs.writeFileSync(process.argv[i + 1], JSON.stringify({ somHon, mt }, null, 2)); console.log(`\nĐã ghi ${process.argv[i + 1]}`); }
  } finally { closeDb?.(); }
}
