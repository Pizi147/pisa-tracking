/**
 * N203 (chủ SP 10/12) — DỌN DỮ LIỆU LÚC DEPLOY. Mặc định CHẠY THỬ (không ghi câu nào); `--ghi` mới ghi. Mọi đóng đều giữ lịch sử, khôi phục được.
 *   (a) Đóng 3 Case sai của HV Tạm dừng (1608, 1818, 1819) — lý do Case "Học viên vào Lưu trữ" (như lúc em Tạm dừng).
 *   (b) Đóng mọi Case (+ PA còn mở) / việc mở quá hạn > 30 ngày — lý do "Dọn quá hạn > 30 ngày (10/12)" (`worklist/dongQuaHan30.ts`, CÙNG hàm hàm đêm dùng).
 *       Việc tính khi đọc (không có dòng để đóng) chỉ liệt kê: Công việc đã ẩn (N81 / N203).
 *   `--mo-lai <id nhật ký>`: trả đúng các dòng một lần (b) đóng.
 * Chạy: `npm run build:server` rồi `$env:PISA_DB = 'đường dẫn'; node scripts/n203-don.mjs [--ghi] [--json tệp]`. Thử trên BẢN CHÉP trước.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const nap = (p) => import(pathToFileURL(path.join(GOC, 'dist-server/server/src', p)).href);
const { DB_PATH, closeDb, db, tx } = await nap('db.js');
const { moTaDichDb } = await nap('moiTruong.js');
const { demoToday } = await nap('demoConfig.js');
const { trongBoNho } = await nap('platform/nguCanhRequest.js');
const { tinhViecChiNhanh, ghiSoViecChiNhanh } = await nap('phanTich/soNghiaVu.js');
const { closeCasesBySystem } = await nap('cases/systemClose.js');
const { dongQuaHan30, moLaiQuaHan30 } = await nap('worklist/dongQuaHan30.js');

export const CASE_SAI = [1608, 1818, 1819];
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };

/** Việc mở quá hạn > 30 ngày, tính lại từ Công việc (không đọc sổ đã ghi — sổ có thể cũ). */
function viecQuaHan(homNay) {
  const moc = new Date(Date.parse(`${homNay}T00:00:00Z`) - 30 * 86_400_000).toISOString().slice(0, 10);
  const cns = db().prepare('SELECT id FROM branches ORDER BY id').all().map((r) => r.id);
  return trongBoNho(() => cns.flatMap((cn) => tinhViecChiNhanh(cn)))
    .filter((d) => d.loai === 'viec' && !d.xongLuc && !d.khongTinh && d.han && d.han < moc)
    .map((d) => ({ kieu: d.kieu, khoa: d.khoa, han: d.han, nguoi: d.nguoi, hocVien: d.hocVien, chiNhanh: d.chiNhanh }));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const ghi = process.argv.includes('--ghi');
  console.log(`[n203-don] Đích: ${moTaDichDb(DB_PATH)} — ${arg('--mo-lai') ? 'MỞ LẠI (ghi)' : ghi ? 'GHI' : 'CHẠY THỬ (không ghi)'}`);
  try {
    const moLai = arg('--mo-lai');
    if (moLai) { console.log('Mở lại:', moLaiQuaHan30(Number(moLai), null)); process.exit(0); }
    const homNay = demoToday();
    /* (a) */
    const cs = db().prepare(`SELECT sc.id, sc.status, COALESCE(sc.student_id, a.student_id) AS sid, st.status AS hv, st.student_code, st.full_name FROM sos_cases sc
        LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id LEFT JOIN students st ON st.id = COALESCE(sc.student_id, a.student_id) WHERE sc.id IN (${CASE_SAI.join(',')})`).all();
    console.log(`\n(a) Case sai của HV Tạm dừng:`);
    for (const c of cs) console.log(`  Case ${c.id} · ${c.student_code} ${c.full_name} (HV ${c.hv}) · Case ${c.status}${c.status === 'done' ? ' — đã đóng, bỏ qua' : ''}`);
    const a = cs.filter((c) => c.status !== 'done');
    if (ghi && a.length) tx(() => { for (const c of a) closeCasesBySystem({ actorUserId: null, studentId: c.sid, reason: 'luu_tru', on: homNay, caseIds: [c.id] }); });
    /* (b) */
    const ds = viecQuaHan(homNay);
    const kq = dongQuaHan30(ds, { homNay, lyDo: 'don_qua_han', ghi, chuong: false });
    const c = kq.chup;
    const nhom = { 'Case (+ PA còn mở)': kq.caseIds, 'Trao đổi với PH': c.baoPh, 'Phối hợp SOS': c.phoiHop, 'Tình hình học tập': c.tinhHinh, 'Meeting': c.meeting,
      'Vi phạm bị trả lại': c.traLai, 'Nhận thông tin': c.nhanTin, 'Vận hành (việc tay)': c.viecTay.map((v) => v.id) };
    console.log(`\n(b) Quá hạn > 30 ngày (hôm nay ${homNay}) — ${ghi ? 'ĐÃ ĐÓNG' : 'sẽ đóng'}:`);
    for (const [ten, ids] of Object.entries(nhom)) console.log(`  ${ten}: ${ids.length}${ids.length ? ` — ${ids.join(', ')}` : ''}`);
    const conLai = ds.filter((d) => !/^viec:(cause|ghi_nhan_xet|support|xnpa-case|bao-ph|phoi_hop_viec|yt_hoi_tinh_hinh|meeting_xep_lich|meeting_ket_qua|yt_tra_lai|nhan_tin):/.test(d.khoa));
    const theoKieu = {};
    for (const d of conLai) (theoKieu[d.kieu] ??= []).push(d.khoa.replace(/^viec:/, ''));
    console.log(`\n  Việc tính khi đọc (không có dòng để đóng — Công việc ẩn): ${conLai.length}`);
    for (const [k, v] of Object.entries(theoKieu)) console.log(`    ${k}: ${v.length} — ${v.join(', ')}`);
    if (ghi) {
      console.log(`\nNhật ký: #${kq.auditId} (mở lại: --mo-lai ${kq.auditId})`);
      trongBoNho(() => { for (const r of db().prepare('SELECT id FROM branches').all()) ghiSoViecChiNhanh(r.id); });   // sổ việc theo dòng vừa đóng
    }
    const j = arg('--json');
    if (j) { fs.writeFileSync(j, JSON.stringify({ homNay, caseSai: cs, nhom, conLai: theoKieu, quaHan: ds, auditId: kq.auditId }, null, 2)); console.log(`Đã ghi ${j}`); }
  } finally { closeDb?.(); }
}
