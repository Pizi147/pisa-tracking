import { DB_PATH, closeDb, db, tuChoiXoaSachNeuTuXa } from '../db.ts';
import { runSeed } from './seed.ts';
import { buildChoChonDemo } from './n434Seed.ts';
import { buildYtDemo } from './ytSeed.ts';
import { TUAN_GOC_DIEN_NGUOC_SQL } from '../migrate/prN204TuanGoc.ts';

/*
 * `npm run seed` XOÁ SẠCH database — chỉ dành cho máy dev. Đang trỏ tới Turso thì từ chối (luật ở `tuChoiXoaSachNeuTuXa`,
 * cũng được `recreateSchema` tự gọi). Hỏi trước ở đây để lệnh dừng gọn với một dòng dễ đọc.
 */
try { tuChoiXoaSachNeuTuXa(); } catch (e) {
  console.error('[seed] ' + (e as Error).message);
  process.exit(1);
}

const force = process.argv.includes('--force');
console.log(`[seed] Đang tạo lại dữ liệu demo tại ${DB_PATH}${force ? ' (--force)' : ''}`);
const summary: Record<string, unknown> = runSeed();
/* YT-0 (N126): vai GĐCN / Lead TVV / Lead BPXL + tình huống Ý thức (trả lại, Thực hiện xử lý, Không nâng, Hỏi tình hình, cấp bậc HV cũ) — CHỈ bản demo, bộ phép kiểm giữ seed cũ. */
const yt = buildYtDemo(db());
summary['Bộ Ý thức YT-0 (GĐCN · Lead TVV · Lead BPXL · trả lại · Thực hiện · Không nâng · tình hình · cấp bậc HV cũ)'] =
  `${yt.gdcn} · ${yt.leadTvv} · ${yt.leadBpxl} · ${[yt.traLaiViPham, yt.traLaiLan].filter(Boolean).length} · ${yt.thucHien ? 1 : 0} · ${yt.khongNang ? 1 : 0} · ${yt.tinhHinh ? 1 : 0} · ${yt.khaiBac.length}`;
summary['HV SOS chờ GVCN chọn bước (N434)'] = buildChoChonDemo(db());
/* N204 ①: seed xếp / dời tuần bằng SQL thẳng (không qua `recomputeCompletionWeek`) → tuần gốc theo đúng luật điền ngược (chỉ vắng / nghỉ giữ gốc). */
db().prepare(TUAN_GOC_DIEN_NGUOC_SQL).run();
/* K11-06: dấu "CSDL demo" — "Vào nhanh" chỉ tự mở trên CSDL có dấu này (`moDuongDemo`); bản chép dữ liệu thật không có → cần cờ VAO_NHANH=1. */
db().prepare("INSERT OR REPLACE INTO demo_config (key, value, updated_at) VALUES ('du_lieu_demo', '1', datetime('now'))").run();
console.log('[seed] Hoàn tất. Toàn bộ dữ liệu là dữ liệu giả.');
for (const [k, v] of Object.entries(summary)) console.log(`  - ${k}: ${v}`);
// Đóng kết nối trước khi thoát để native addon dọn dẹp gọn gàng.
closeDb();

console.log('\n[seed] Chạy `npm run dev` rồi mở http://localhost:5173');
