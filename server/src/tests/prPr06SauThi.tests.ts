/**
 * PR-06 (rà toàn web 16/12 — `docs/superpowers/specs/2026-12-16-ra-toan-web/02-ke-hoach-sua.md` mục PR-06): sau thi thật.
 * B2-01 một nguồn hạn Chọn bước tiếp · K10-10 (N237 ②) Bước tiếp / KQ thi thật không ẩn sau 30 ngày · B2-09 một luật ngày thi ≥ ngày bắt đầu ·
 * B2-08 câu 403 đúng vai · B2-03 / B2-05 / B2-06 / B2-07 (đọc nguồn web).
 * Mỗi ca ghi trong giao dịch rồi cuộn lại.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');   // dist-server/server/src/tests → gốc repo (như prSuaLoi01)
const docNguon = (p: string) => fs.readFileSync(path.join(ROOT, p), 'utf8') as string;

export async function runPrPr06SauThiTests(t: { check: any; assert: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string }) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  const bt: any = await import('../loTrinh/buocTiep.ts');
  const thiThat: any = await import('../loTrinh/thiThat.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const cycles: any = await import('../fasttrack/cycles.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { anQuaHan30 } = await import('../../../shared/domain/congViec.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nPR-06 · Sau thi thật: một nguồn hạn Bước tiếp · không ẩn 30 ngày · ngày thi ≥ bắt đầu · câu 403 đúng vai');

  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const loi = (fn: () => unknown): any => { try { fn(); return null; } catch (e: any) { return e; } };
  let seq = 0;
  const nguoi = (role: string) => {
    seq += 1;
    return loadPrincipal(accounts.createAccount(P.admin, { email: `pr06.${seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-pr06', fullName: `Thử PR-06 ${seq}`, roles: [{ role, branches: ['MB'] }] }).userId);
  };
  /** Em đang học MB FT 101, lộ trình đang chạy, có KQ thi thật (`ngayThi`) → đang chờ Chọn bước tiếp. */
  const emCoKq = (ngayThi: string): { sid: number; cy: number } => {
    const a = get(`SELECT s.id AS sid, cy.id AS cy FROM students s
        JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' JOIN classes c ON c.id = e.class_id AND c.code = 'MB FT 101'
        JOIN learning_cycles cy ON cy.student_id = s.id AND cy.status = 'active'
       WHERE s.status = 'active' AND s.archived_at IS NULL ORDER BY s.id LIMIT 1`);
    conn.prepare(`UPDATE learning_cycles SET started_at = ?, buoc_tiep = NULL, han_sau_thi = NULL, thi_that_l = 7, thi_that_r = 7, thi_that_w = 6.5, thi_that_s = 6.5, thi_that_ngay = ? WHERE id = ?`)
      .run(addDays(ngayThi, -90), ngayThi, a.cy);
    xoaNho();
    return a;
  };

  check('hanSauThiMotNguon · Sửa hạn ở Công việc → panel Bước tiếp, hồ sơ, Công việc, hạn luật cùng một hạn; gia hạn ở hồ sơ thay hạn đặt tay (B2-01)', () => thu(() => {
    const a = emCoKq(addDays(TODAY, -2));
    const luat = bt.trangThaiBuocTiep(P.admin, a.cy).han;
    const X = addDays(TODAY, 12);
    assert(luat !== X, 'tiền đề: hạn luật phải khác hạn đặt tay');
    gv.suaHan(P.admin, 'buoc_tiep', a.cy, { han: X, hanCu: null });
    xoaNho();
    const viec = (bt.viecBuocTiep(P.admin, { today: TODAY, branchId: null, tatCa: true }) as any[]).find((x) => x.key === `buoc_tiep:${a.cy}`);
    const noi = {
      panel: bt.trangThaiBuocTiep(P.admin, a.cy).han,
      hoSo: thiThat.sauThiCuaEm(P.admin, a.sid)?.han,
      motLoTrinh: thiThat.sauThiCuaLoTrinh(a.cy)?.han,
      bang: thiThat.sauThiTheoEm([a.sid]).get(a.sid)?.han,
      congViec: viec?.due,
    };
    const lech = Object.entries(noi).filter(([, h]) => h !== X);
    assert(viec && !lech.length, `hạn phải cùng ${X}: ${JSON.stringify(noi)}`);
    /* Gia hạn ở hồ sơ (HopGiaHan) = lần sửa mới nhất → bỏ hạn đặt tay, mọi nơi theo hạn gia hạn. */
    const Y = addDays(TODAY, 20);
    thiThat.datHanSauThi(P.admin, a.cy, { han: Y, lyDo: 'PR-06' });
    xoaNho();
    assert(get('SELECT han_chon FROM viec_buoc_tiep WHERE id = ?', a.cy)?.han_chon == null, 'gia hạn hồ sơ phải xoá hạn đặt tay');
    const lan = get(`SELECT han_cu, han_moi FROM viec_han_lan WHERE loai = 'buoc_tiep' AND viec_id = ? ORDER BY id DESC LIMIT 1`, a.cy);
    assert(lan?.han_cu === X && lan?.han_moi === Y, `lịch sử hạn của việc phải ghi ${X} → ${Y}: ${JSON.stringify(lan)}`);
    const sau = [bt.trangThaiBuocTiep(P.admin, a.cy).han, thiThat.sauThiCuaEm(P.admin, a.sid)?.han,
      (bt.viecBuocTiep(P.admin, { today: TODAY, branchId: null, tatCa: true }) as any[]).find((x) => x.key === viec.key)?.due];
    assert(sau.every((h) => h === Y), `sau gia hạn phải cùng ${Y}: ${JSON.stringify(sau)}`);
  }));

  check('buocTiepKhongAn30Ngay · Chọn bước tiếp quá hạn > 30 ngày vẫn ở Công việc; loại khác vẫn ẩn (K10-10, N237 ②)', () => thu(() => {
    assert(!anQuaHan30('buoc_tiep', addDays(TODAY, -60), TODAY) && !anQuaHan30('thi_that', addDays(TODAY, -60), TODAY), 'Bước tiếp / KQ thi thật không được ẩn');
    assert(anQuaHan30('tinh_hinh', addDays(TODAY, -31), TODAY) && !anQuaHan30('tinh_hinh', addDays(TODAY, -30), TODAY), 'loại khác: ẩn khi quá hạn > 30 ngày (N81)');
    const a = emCoKq(addDays(TODAY, -60));
    const it = (mw.myWork(P.mbManager, { nguoi: 'tat-ca' }).items as any[]).find((x) => x.key === `buoc_tiep:${a.cy}`);
    assert(it && it.urgency === 'overdue', `Chọn bước tiếp hạn ${bt.trangThaiBuocTiep(P.admin, a.cy).han} phải còn ở Công việc (quá hạn): ${JSON.stringify(it ?? null)}`);
  }));

  check('B2-09 · Chốt ngày thi (Dự kiến thi / Lịch thi) và KQ thi thật cùng chặn ngày thi trước ngày bắt đầu lộ trình', () => thu(() => {
    const a = emCoKq(addDays(TODAY, -2));
    const bd = String(get('SELECT started_at FROM learning_cycles WHERE id = ?', a.cy).started_at).slice(0, 10);
    const truoc = addDays(bd, -5);
    const e1 = loi(() => cycles.updateCycle(P.admin, a.cy, { examDate: truoc }));
    const e2 = loi(() => thiThat.datKetQuaThiThat(P.admin, a.cy, { ngayThi: truoc }));
    assert(e1?.status === 400 && e2?.status === 400 && e1.message === e2.message, `cả hai phải 400 cùng câu: ${e1?.message} | ${e2?.message}`);
    const thangTruoc = addDays(`${bd.slice(0, 7)}-01`, -1).slice(0, 7);
    assert(loi(() => cycles.updateCycle(P.admin, a.cy, { examDate: thangTruoc }))?.status === 400, `tháng thi ${thangTruoc} trước tháng bắt đầu ${bd} → 400`);
    assert(!loi(() => cycles.updateCycle(P.admin, a.cy, { examDate: addDays(TODAY, 20) })), 'ngày thi sau ngày bắt đầu phải lưu được');
  }));

  check('B2-08 · ai Chọn bước tiếp được (QT · Head · GĐCN · Lead TVV · TVV · CX của chi nhánh, N499 ②: GVCN của lớp) — câu 403 nêu đúng các vai đó', () => thu(() => {
    const a = emCoKq(addDays(TODAY, -2));
    const vai: Record<string, any> = { QT: P.admin, Head: P.mbManager, 'GĐCN': nguoi('branch_director'), 'Lead TVV': nguoi('lead_consultant'), TVV: nguoi('consultant'), CX: nguoi('cx'), GVCN: P.coreTeacher, Admin: nguoi('office_admin') };
    const duoc = Object.fromEntries(Object.entries(vai).map(([k, p]) => [k, bt.trangThaiBuocTiep(p, a.cy)?.coTheChon === true]));
    const mong = { QT: true, Head: true, 'GĐCN': true, 'Lead TVV': true, TVV: true, CX: true, GVCN: true, Admin: false };
    assert(JSON.stringify(duoc) === JSON.stringify(mong), `ma trận vai lệch: ${JSON.stringify(duoc)}`);
    const nguon = docNguon('server/src/loTrinh/buocTiep.ts');
    const cau = /const CHI_QL = '([^']+)'/.exec(nguon)?.[1] ?? '';
    for (const ten of ['GVCN', 'TVV', 'CX', 'Lead TVV', 'Head', 'GĐCN', 'Quản trị', 'người được giao']) assert(cau.includes(ten), `câu 403 thiếu "${ten}": ${cau}`);
    assert(!cau.includes('TVV của HV'), 'câu 403 không được nói "TVV của HV" (mọi TVV chi nhánh đều chọn được)');
  }));

  check('B2-03 / B2-05 / B2-06 / B2-07 · panel: Lộ trình mới chờ bản đủ · Học tiếp ở hồ sơ có lộ trình · không <p> bọc hộp · đầu panel không "Đã xong" khi chưa chọn', () => {
    const doc = (f: string) => docNguon(`web/src/modules/${f}`);
    const st = doc('congViec/PanelSauThi.tsx');
    /* Đợt 40c-2: Lộ trình mới vẽ ngay trong khung — xem trước chỉ gọi khi buoc-tiep có cycleId, Target điền từ bản đó. */
    assert(/useLoTrinhMoi\(\{ bt: b, hocVien: em, mo: chon === 'lo_trinh_moi' && !!bt\.data\?\.cycleId/.test(st) && /if \(!tgTay && chon === 'lo_trinh_moi'\) lt\.setTg\(tgGoi\)/.test(st), 'loTrinhMoiGiuTarget: chỉ gọi xem trước khi buoc-tiep có cycleId (không cycles/undefined, giữ Target)');
    const pb = doc('students/PanelBuocTiep.tsx');
    assert(pb.includes('loTrinh={bt.route ?? null}') && !pb.includes('loTrinh={null}'), 'Học tiếp / Kết thúc ở hồ sơ phải nhận mã lộ trình như panel Công việc');
    const kq = pb.slice(pb.indexOf('const dongKetQua'), pb.indexOf('const dongKetQua') + 2500);
    assert(/const dongKetQua = \(\s*<div/.test(kq) && kq.includes('HopGiaHan'), 'dòng kết quả chứa HopGiaHan phải là <div> (validateDOMNesting)');
    assert(!/ngCanh:[^,]*CHU_DA_XONG/.test(pb), 'N251: đầu panel không lặp trạng thái "Đã xong" (một dòng trạng thái ở chân)');
    xoaNho();
    const a = get(`SELECT cy.id FROM learning_cycles cy WHERE cy.route IS NOT NULL AND cy.thi_that_l IS NOT NULL LIMIT 1`);
    if (a) { const r = bt.trangThaiBuocTiep(P.admin, a.id); assert(!r || 'route' in r, 'GET buoc-tiep phải trả route'); }
  });
}
