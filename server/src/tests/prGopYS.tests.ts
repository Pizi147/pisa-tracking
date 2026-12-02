/**
 * PHÉP KIỂM GOPY-S (góp ý GV 03/12 "S: 1 GV chấm tất cả · lệch tên GV chấm"): N104 — "GV chấm" mặc định = người đang dùng; N42 — không ghi ngầm
 * người nhập là người chấm. ① GV Speaking đổi "GV chấm" sang người khác KHÔNG thành mặc định đã nhớ của cả lớp × đợt (lần mở sau về "Tôi");
 * QL / Admin (không phải GV Speaking) vẫn nhớ lựa chọn (họ bắt buộc chọn — đỡ chọn lại). ② panel Chấm Speaking không hiện người NHẬP làm "GV chấm".
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { YThucTestKit } from './yThuc.tests.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');

export async function runPrGopYSTests(t: YThucTestKit) {
  const { check, assert, conn, P } = t as any;
  const perm: any = await import('../permissions.ts');
  const gc: any = await import('../cham/gvChamCot.ts');
  console.log('\nGOPY-S · GV chấm Speaking mặc định = người đang dùng');
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;

  check('GOPY-S ① · GV Speaking chọn người khác một lần → lần đọc sau vẫn "Tôi" (không nhớ thành mặc định cả đợt); QL vẫn nhớ', () => {
    const lop = get(`SELECT id FROM classes WHERE code = 'MB FT 101'`).id as number;
    const mb = get(`SELECT branch_id FROM classes WHERE id = ?`, lop).branch_id as number;
    const ds = conn.prepare(`SELECT u.id FROM users u JOIN user_skills us ON us.user_id = u.id AND us.skill = 'speaking' JOIN user_roles ur ON ur.user_id = u.id AND ur.status = 'active'
      JOIN roles r ON r.id = ur.role_id AND r.key = 'teacher' AND ur.branch_id = ? WHERE u.status = 'active' ORDER BY u.id LIMIT 2`).all(mb) as any[];
    assert(ds.length === 2, 'seed: cần 2 GV Speaking ở MB');
    const gvS = perm.loadPrincipal(ds[0].id), khac = ds[1].id as number;
    const dot = '998';
    gc.ghiGvChamCot(gvS, { classId: lop, dot, gv: { kieu: 'tai_khoan', id: khac } });
    assert(gc.docGvChamCot(gvS, lop, dot)?.kieu === 'toi', `GV Speaking: mặc định phải là "Tôi" (N104), đang ${JSON.stringify(gc.docGvChamCot(gvS, lop, dot))}`);
    const lo = gc.docGvChamCotLo(gvS, [lop]);
    const v = `${lop}:${dot}` in lo.chon ? lo.chon[`${lop}:${dot}`] : lo.macDinh;
    assert(v?.kieu === 'toi', `panel Chấm Speaking (theo lô): phải "Tôi", đang ${JSON.stringify(v)}`);
    assert(!get('SELECT 1 FROM gv_cham_cot WHERE user_id = ? AND class_id = ? AND dot = ?', gvS.userId, lop, dot), 'không lưu lựa chọn của GV Speaking');
    const ql = P.mbManager;
    gc.ghiGvChamCot(ql, { classId: lop, dot, gv: { kieu: 'tai_khoan', id: khac } });
    assert(gc.docGvChamCot(ql, lop, dot)?.id === khac, 'QL (không phải GV Speaking) vẫn nhớ GV chấm đã chọn');
    gc.ghiGvChamCot(ql, { classId: lop, dot, gv: null });
  });

  check('GOPY-S ② · panel Chấm Speaking: "GV chấm: …" chỉ từ người chấm đã ghi, không lấy người nhập (N42)', () => {
    const s = fs.readFileSync(path.join(ROOT, 'web/src/modules/congViec/PanelChamSpeaking.tsx'), 'utf8');
    assert(!/gvCham\?\.ten \?\? r\.cell\.enteredByName/.test(s) && !/enteredByName/.test(s), 'còn lấy enteredByName làm GV chấm');
  });
}
