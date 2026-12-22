/**
 * N274 + N273 c5 c7 (PR-59) — góc nhìn mọi tài khoản ≥ 2 vai, Đã hoàn thành theo bộ lọc người (Tất cả / Của GV · TVV · BPXL), bộ lọc Trạng thái luôn hiện,
 * Lưu trữ cạnh Trạng thái, Speaking chấm chung gập một dòng (c5), chi nhánh mặc định CX / QT "Tất cả" + ô chi nhánh chỉ trong quyền (c7).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), '..');

export async function runPrN274Tests(t: { check: any; assert: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string }) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  const people: any = await import('../../../shared/domain/people.ts');
  const mt: any = await import('../worklist/mgmttasks.ts');
  const vx: any = await import('../phanTich/viecDaXong.ts');
  const xv: any = await import('../worklist/xemViec.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nN274 · PR-59 góc nhìn, Đã hoàn thành theo người, Trạng thái, c5, c7');
  const doc = (f: string) => fs.readFileSync(path.join(REPO, f), 'utf8').replace(/\r/g, '');
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };

  check('N274 · góc nhìn: MỌI tài khoản ≥ 2 vai đổi được (TVV + Admin), một vai thì không; "Về {vai}" = vai rộng nhất', () => {
    assert(people.coTheDoiGocNhin(['consultant', 'office_admin']) === true, 'TVV + Admin phải đổi được góc nhìn');
    assert(people.coTheDoiGocNhin(['teacher', 'cx']) === true, 'GV + CX phải đổi được góc nhìn');
    assert(people.coTheDoiGocNhin(['consultant']) === false, 'một vai không có góc nhìn');
    assert(people.vaiGocCua(['consultant', 'office_admin']) === 'office_admin', 'TVV + Admin: vai gốc Admin');
    assert(people.vaiGocCua(['teacher', 'manager']) === 'manager' && people.vaiGocCua(['manager', 'system_admin']) === 'system_admin', 'Head / Quản trị là vai gốc');
    assert(/vaiGocCua\(vaiGoc\)/.test(doc('server/src/routes/index.ts')), 'đường đổi góc nhìn lấy vai gốc qua vaiGocCua');
  });

  check('N274 · Đã hoàn thành của Leader: "Tất cả" / "Của GV" có việc GV đã xong (người làm = GV); "Của tôi" không; GV không xem được người khác; không lọt chi nhánh ngoài quyền', thu(() => {
    const gv = P.coreTeacher;
    const id = mt.createMgmtTask(P.mbManager, { title: 'Việc N274 GV đã xong', group: 'teacher', assigneeUserId: gv.userId, due: addDays(TODAY, 3) }).id as number;
    xoaNho(); mt.updateMgmtTask(gv, id, { progress: 'done' });
    const key = `mgmt:${id}`;
    xoaNho();
    const ai = xv.nguoiPhamViViec(P.mbManager, 'tat-ca') as number[] | null;
    assert(ai?.includes(gv.userId), `Head MB: phạm vi phải gồm GV lớp MB (${gv.userId}): ${JSON.stringify(ai)}`);
    xoaNho();
    const tatCa = (vx.daXongCua(P.mbManager, { ai: [P.mbManager.userId, ...ai!], khoa: key }).ds as any[]).find((v) => v.key === key);
    assert(tatCa && tatCa.nguoiXong === gv.fullName && tatCa.mine === false && tatCa.owner === gv.fullName, `"Tất cả" phải có việc GV đã xong, người làm = GV (cột Phụ trách, không "của tôi"): ${JSON.stringify(tatCa && { nguoiXong: tatCa.nguoiXong, mine: tatCa.mine, owner: tatCa.owner })}`);
    xoaNho();
    const gvDs = vx.daXongCua(P.mbManager, { ai: xv.nguoiPhamViViec(P.mbManager, 'gv'), boQl: true, khoa: key }).ds as any[];
    assert(gvDs.some((v) => v.key === key), '"Của GV" phải có việc GV đã xong');
    xoaNho();
    assert(!(vx.daXongCua(P.mbManager, { khoa: key }).ds as any[]).some((v) => v.key === key), '"Của tôi" (mặc định) không lẫn việc của GV');
    xoaNho();
    assert(xv.nguoiPhamViViec(gv, 'tat-ca') === null, 'GV thuần không có phạm vi người khác (đường trả 403)');
    /* Bấm thử PR-59: dòng người khác làm chỉ trong chi nhánh của người xem; chi nhánh đang chọn (`cn`) lọc. */
    const mb = conn.prepare('SELECT branch_id AS b FROM tasks WHERE id = ?').get(id).b as number;
    const khac = conn.prepare('SELECT id FROM branches WHERE id != ? ORDER BY id LIMIT 1').get(mb).id as number;
    const co = (o: any) => (vx.daXongCua(P.mbManager, { ai: [P.mbManager.userId, ...ai!], khoa: key, ...o }).ds as any[]).some((v) => v.key === key);
    xoaNho(); assert(co({ cn: mb }) && !co({ cn: khac }), 'chi nhánh đang chọn: đúng chi nhánh thì có, chi nhánh khác thì không');
    conn.prepare('UPDATE tasks SET branch_id = ?, class_id = NULL WHERE id = ?').run(khac, id);
    xoaNho(); assert(!co({}), 'việc GV đã xong ở chi nhánh ngoài quyền Head MB không lọt vào Đã hoàn thành');
    const r = doc('server/src/routes/index.ts');
    assert(/req\.query\.nguoi === 'tat-ca' \|\| req\.query\.nguoi === 'gv'/.test(r) && /nguoiPhamViViec\(p, kieu\)/.test(r) && /if \(!ai\) throw forbidden/.test(r),
      '/my-work/da-xong nhận nguoi=tat-ca|gv, ngoài phạm vi → 403');
  }));

  check('N274 · web Công việc: Trạng thái luôn hiện (cả nhóm chỉ có việc xong), Lưu trữ ở cột bên trái, "Của TVV" / "Của BPXL", Đã hoàn thành gửi nguoi', () => {
    const s = doc('web/src/modules/congViec/HoTroHocVienTab.tsx');
    assert(/const elTt = laViec && \(/.test(s), 'Trạng thái hiện mọi mục danh sách việc, cả khi đang tải / mất mạng (Luật V6), không phụ thuộc có việc xong');
    assert(!/coDaXong/.test(s), 'bỏ điều kiện coDaXong (Trạng thái biến mất khi chưa có việc xong)');
    assert(/key: 'luu-tru', nhan: t\('Lưu trữ'\), so: null, den: duongLuuTru/.test(s), 'N337: Lưu trữ là mục cuối của cột bên trái, mang bộ lọc đang xem');
    assert(/gonLoc \? <>\{elTim\}\{elTtGon\}\{hopLoc\}<\/>/.test(s), 'N338: hàng gọn vẫn hiện Trạng thái, không giấu trong Lọc');
    assert(s.includes("t('Của TVV')") && s.includes("t('Của BPXL')"), 'Lead TVV "Của TVV", Lead BPXL "Của BPXL"');
    assert(/ownerVai\??\.includes\('consultant'\)/.test(s), 'Lead TVV "Của TVV" lọc theo vai người phụ trách');
    assert(/qsDx[\s\S]{0,400}nguoi/.test(s), 'Đã hoàn thành gửi bộ lọc người cho máy chủ');
    assert(/kemVai: laLeadTvv\(p\)/.test(doc('server/src/routes/index.ts')), '/my-work "Tất cả" của Lead TVV kèm vai người phụ trách');
  });

  check('N273 c5 · Speaking chấm chung: một dòng gập sẵn "Speaking chấm chung · n bài", bỏ câu tĩnh "chưa gồm Speaking chấm chung"', () => {
    const d = doc('web/src/modules/congViec/DanhSachViec.tsx');
    assert(d.includes("t('Speaking chấm chung')") && /t\('\{n\} bài'/.test(d), 'nhãn "Speaking chấm chung" + chip số bài');
    assert(/mo:/.test(d), 'mở thì nhớ (khoá mo:)');
    const s = doc('web/src/modules/congViec/HoTroHocVienTab.tsx');
    assert(!s.includes('chưa gồm Speaking chấm chung') && !/coSChung/.test(s), 'bỏ câu tĩnh + biến coSChung');
  });

  check('N273 c7 · chi nhánh: Công việc + số menu CX / QT mặc định "Tất cả"; ô Chi nhánh Công việc chỉ liệt kê chi nhánh trong quyền', () => {
    const h = doc('web/src/ui/chiNhanhMacDinh.ts');
    assert(/x\.role === 'system_admin' \|\| x\.role === 'cx'/.test(h) && /cuoi: moiCn \? null/.test(h), 'useChiNhanhMacDinh({ viec }) bỏ gợi ý chi nhánh cho CX / QT');
    assert(/useChiNhanhMacDinh\(\{ boQuaDich: true, viec: true \}\)/.test(doc('web/src/lib/viecCuaToi.ts')), 'badge (số menu) cùng luật');
    const s = doc('web/src/modules/congViec/HoTroHocVienTab.tsx');
    assert(/useChiNhanhMacDinh\(\{ viec: true(, boQuaDich: !tuLienKet)? \}\)/.test(s), 'trang Công việc cùng luật');   // PR-61 ①: link trỏ việc xét lúc vào trang
    assert((s.match(/<BranchFilter trongQuyen /g) ?? []).length === 2, 'hai ô Chi nhánh của Công việc chỉ trong quyền');
    assert(/trongQuyen && !g\.some\(\(x\) => x\.branchId === null\)/.test(doc('web/src/ui/Filters.tsx')), 'vai toàn hệ thống vẫn thấy mọi chi nhánh');
  });
}
