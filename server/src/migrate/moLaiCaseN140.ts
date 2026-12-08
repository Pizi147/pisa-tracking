import { DB_PATH, closeDb, db, laDbTuXa, tx } from '../db.ts';
import { choPhepMigrateTurso } from '../moiTruong.ts';
import '../migrate.ts';   // nạp các mô-đun theo thứ tự như `npm run migrate` (nạp thẳng cases/* trước thì vòng import worklist/metrics lỗi TDZ)
import { caseN140Nhom1, dongLaiCaseN140, moLaiCaseN140 } from './prA3DuLieu.ts';

/*
 * N140 nhóm 1 (spec A mục 7, PTA 06/12) — `npm run mo-lai-case-n140`: CHỈ LIỆT KÊ Case máy đóng "Lên FT / lớp thường" mà GV cũ còn kỳ Kết quả quá hạn chưa ghi.
 * `-- --lam`: mở lại + giữ ở GV cũ (máy khép sau kỳ cuối) — CHỈ khi chủ SP duyệt lúc deploy. `-- --khoi-phuc`: đóng lại đúng như trước.
 * Turso: như `npm run migrate` — đặt PISA_CHO_PHEP_MIGRATE_TURSO = nguyên tên máy chủ database, sao lưu trước.
 */
const lam = process.argv.includes('--lam'), khoiPhuc = process.argv.includes('--khoi-phuc');
if ((lam || khoiPhuc) && laDbTuXa() && !choPhepMigrateTurso(DB_PATH, process.env.PISA_CHO_PHEP_MIGRATE_TURSO)) {
  console.error('[mo-lai-case-n140] TỪ CHỐI: đang trỏ tới Turso. SAO LƯU trước (npm run sao-luu), rồi đặt PISA_CHO_PHEP_MIGRATE_TURSO bằng NGUYÊN tên máy chủ.');
  process.exit(1);
}
console.log(`[mo-lai-case-n140] ${DB_PATH}`);
if (khoiPhuc) {
  const ra = tx(() => dongLaiCaseN140(db()));
  console.log(`[mo-lai-case-n140] Khôi phục: đóng lại ${ra.length} Case (${ra.join(', ') || '—'}).`);
} else if (lam) {
  const ra = tx(() => moLaiCaseN140(db()));
  console.log(`[mo-lai-case-n140] Mở lại ${ra.moLai.length} Case (${ra.moLai.join(', ') || '—'}); bỏ qua ${ra.boQua.length} (${ra.boQua.join(', ') || '—'}).`);
} else {
  const ds = caseN140Nhom1(db());
  console.log(`[mo-lai-case-n140] ${ds.length} Case (chỉ liệt kê — thêm -- --lam để mở lại):`);
  for (const c of ds) console.log(`  Case ${c.id} · HV ${c.sid} · chủ ${c.owner} · ${c.reason} · đóng ${c.ngay}`);
}
closeDb();
