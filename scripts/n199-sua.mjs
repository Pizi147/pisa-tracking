/**
 * N199 (chủ SP 10/12) — SỬA, mặc định CHẠY THỬ: mở lại MT lộ trình FT đã huỷ "Kết thúc lộ trình" dù tuần test đã tới (N182 trước N199) → lượt về
 * "chờ điểm" ở lộ trình cũ, GV nhập được (luật N199 ①). Danh sách lấy từ `n199-liet-ke.mjs` (②) — chỉ lượt còn đúng điều kiện lúc chạy mới mở.
 *
 *   node scripts/n199-sua.mjs --tat-ca            chạy thử cả nhóm ②
 *   node scripts/n199-sua.mjs --id 255,256         chạy thử vài lượt
 *   … --ghi                                         ghi thật (một giao dịch; mỗi lượt một dòng lịch sử 'reopened' + một dòng nhật ký)
 *
 * Điểm gõ nhầm sang lượt lộ trình mới (①) KHÔNG sửa ở đây: mở lại lượt cũ rồi GV / Head nhập điểm vào lượt cũ, xoá điểm ở lượt mới trên web —
 * nhật ký, SOS, nợ điểm chạy theo luồng sẵn có. Chạy trên BẢN CHÉP trước (`$env:PISA_DB`), bản chính chỉ khi chủ SP duyệt.
 */
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const nap = (p) => import(pathToFileURL(path.join(GOC, 'dist-server/server/src', p)).href);
const { DB_PATH, closeDb, db, tx, chenNhieuDong } = await nap('db.js');
const { moTaDichDb } = await nap('moiTruong.js');
const { writeAuditLo } = await nap('platform/audit.js');
const { LY_DO_HUY_KET_THUC_LT } = await nap('fasttrack/mt0.js');
const { lietKeHuyDaTest } = await import('./n199-liet-ke.mjs');

const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const ghi = process.argv.includes('--ghi');
const LY_DO = 'N199: tuần test đã tới lúc kết thúc lộ trình — chờ điểm';

console.log(`[n199-sua] Đích: ${moTaDichDb(DB_PATH)} — ${ghi ? 'GHI THẬT' : 'CHẠY THỬ, không ghi'}`);
try {
  const conn = db();
  const nhom = lietKeHuyDaTest(conn);
  const chon = process.argv.includes('--tat-ca') ? nhom
    : (() => { const ids = new Set(String(arg('--id') ?? '').split(',').map(Number).filter(Number.isInteger)); return nhom.filter((r) => ids.has(r.id)); })();
  if (!chon.length) { console.log('Không có lượt nào đúng điều kiện (dùng --tat-ca hoặc --id <id,…> từ n199-liet-ke).'); process.exit(0); }
  for (const r of chon) console.log(`  lượt ${r.id} · ${r.student_code} ${r.full_name}: ${r.route} MT${r.attempt_no} ${r.tuan} · kết thúc ${r.ket_thuc}`);
  console.log(`${chon.length} lượt / ${new Set(chon.map((r) => r.student_id)).size} HV`);
  if (!ghi) { console.log('Chạy thử — thêm --ghi để ghi.'); process.exit(0); }
  const now = new Date().toISOString();
  const mo = tx(() => {
    /* Kiểm lại trong giao dịch: chỉ dòng vẫn đang huỷ đúng lý do. */
    const ids = chon.map((r) => r.id).filter((id) => conn.prepare('SELECT 1 FROM assessment_attempts WHERE id = ? AND status = ? AND cancel_reason = ?')
      .get(id, 'cancelled', LY_DO_HUY_KET_THUC_LT));
    for (const id of ids) {
      conn.prepare(`UPDATE assessment_attempts SET status = 'planned', cancel_reason = NULL, cancelled_at = NULL, updated_at = ? WHERE id = ?`).run(now, id);
    }
    chenNhieuDong('INSERT INTO attempt_schedule_history (attempt_id, action, reason, actor_user_id, created_at)', ids.map((id) => [id, 'reopened', LY_DO, null, now]));
    writeAuditLo(ids.map((id) => ({ actorUserId: null, action: 'attempt.reopen', entityType: 'assessment_attempt', entityId: id,
      before: { status: 'cancelled', cancel_reason: LY_DO_HUY_KET_THUC_LT }, after: { status: 'planned', ly_do: LY_DO } })));
    return ids.length;
  });
  console.log(`Đã mở lại ${mo} lượt.`);
} finally { closeDb?.(); }
