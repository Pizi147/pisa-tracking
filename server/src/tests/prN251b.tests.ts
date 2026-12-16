/**
 * PHÉP KIỂM PR-38b · N251 (chủ SP 16/12, xem ảnh #3071): panel Bước tiếp đã chọn hiện + sửa tại chỗ chi tiết đã lưu.
 *  · `trangThaiBuocTiep().chiTiet` đủ cho ba loại lựa chọn (Lộ trình mới hẹn / ngay, Học tiếp, Kết thúc / Tạm dừng).
 *  · Sửa một ô = gửi lại `vao` + ô mới (`sua: true`); Hoàn tác (`boChonBuocTiep`) về đúng giá trị cũ.
 *  · Lộ trình mới đã có dữ liệu → sửa tại chỗ 409, không đổi gì (không "đi thẳng" nửa vời).
 *  · Quyền: người không chọn được (Head chi nhánh khác) → `suaDuoc` false, gửi sửa 403; TVV chi nhánh sửa được.
 * Mỗi ca cuộn lại (`thu`).
 */
import { emailThu } from '../seed/emailThu.ts';

export async function runPrN251bTests(t: { check: any; assert: any; conn: any; P: any; TODAY: string; classId: (c: string) => number; addDays: (d: string, n: number) => string }) {
  const { check, assert, conn, P, TODAY, classId } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const thiThat: any = await import('../loTrinh/thiThat.ts');
  const bt: any = await import('../loTrinh/buocTiep.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const mo: any = await import('../worklist/moViec.ts');
  console.log('\nPR-38b · N251 Bước tiếp: chi tiết đã chọn, sửa tại chỗ');

  const QL = P.mbManager;
  const LOP = classId('MB FT 101');
  const tuanNay = week.mondayOf(TODAY);
  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const loi = (fn: () => unknown): { status: number; msg: string } => {
    try { fn(); return { status: 0, msg: '' }; } catch (e: any) { return { status: e?.status ?? -1, msg: String(e?.message ?? e) }; }
  };
  let dem = 0;
  /** Em mới ở MB FT 101, Target 7, đã có KQ thi thật (chờ Bước tiếp). */
  const emCoKq = () => {
    const r = intake.commitIntake(P.admin, { classId: LOP, rows: [{ fullName: `N251b HV ${++dem}`, target: 6.5, startWeek: tuanNay, email: emailThu(), dob: '2010-01-01' }] });
    assert(r.added === 1, `thêm HV: ${JSON.stringify(r.failed)}`);
    const sid = r.studentIds[0] as number;
    const cy = (conn.prepare('SELECT id FROM learning_cycles WHERE student_id = ?').get(sid) as any).id as number;
    conn.prepare('UPDATE learning_cycles SET target_score = 7, khong_cam_ket = 0 WHERE id = ?').run(cy);
    thiThat.datKetQuaThiThat(QL, cy, { ngayThi: TODAY, l: 6, r: 6, w: 6, s: 6 });
    xoaNho();
    return { sid, cy };
  };
  const sua = (p: any, cy: number, them: Record<string, unknown>) => {
    const vao = bt.trangThaiBuocTiep(p, cy).chiTiet.vao;
    const r = bt.chonBuocTiepCoHoanTac(p, cy, { ...vao, ...them, sua: true });
    xoaNho();
    return r;
  };
  const hoanTac = (p: any, cy: number) => { const r = bt.boChonBuocTiep(p, cy, true); xoaNho(); return r; };   // N254: Hoàn tác ô = `?sua=1` (một bước)
  const tvvMb = () => loadPrincipal(accounts.createAccount(P.admin, { email: `n251b.${++dem}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-n251b', fullName: `Thử N251b ${dem}`,
    roles: [{ role: 'consultant', branches: ['MB'] }] }).userId);
  /** Lớp FT khác cùng chi nhánh hợp lộ trình `route` (luật chung `kiemLopLoTrinhMoi`). */
  const lopKhac = (route: string): { id: number; code: string } => {
    const ds = conn.prepare(`SELECT id, code, is_fast_track, route FROM classes WHERE is_fast_track = 1 AND status = 'active' AND id != ?
      AND branch_id = (SELECT branch_id FROM classes WHERE id = ?) ORDER BY id`).all(LOP, LOP) as any[];
    const l = ds.find((x) => !d.kiemLopLoTrinhMoi(route, { code: x.code, ft: true, route: x.route }));
    assert(l, `tiền đề: cần lớp ${route} khác ở chi nhánh MB`);
    return l;
  };

  check('N251b-1 · Lộ trình mới HẸN: chiTiet đủ 6 ô (Lộ trình · Target · Môn · Lớp · Tuần · Số MT), sửa Số MT / Target / lớp lưu, Hoàn tác về đúng giá trị cũ', () => thu(() => {
    const { cy } = emCoKq();
    const hen = week.mondayOf(t.addDays(TODAY, 7));
    bt.chonBuocTiep(QL, cy, { chon: 'lo_trinh_moi', batDau: hen, mucTieu: '7.5' });
    xoaNho();
    let ct = bt.trangThaiBuocTiep(QL, cy).chiTiet;
    assert(ct.suaDuoc && ct.vao?.chon === 'lo_trinh_moi', `sửa được: ${JSON.stringify(ct)}`);
    assert(ct.loTrinh && ct.target === '7.5' && ct.tuan === hen && ct.lop === 'MB FT 101' && ct.soMt === null && 'mon' in ct, `chi tiết hẹn: ${JSON.stringify(ct)}`);
    sua(QL, cy, { soMt: 5 });
    ct = bt.trangThaiBuocTiep(QL, cy).chiTiet;
    assert(ct.soMt === 5 && ct.target === '7.5' && ct.tuan === hen, `sau sửa Số MT: ${JSON.stringify(ct)}`);
    hoanTac(QL, cy);
    ct = bt.trangThaiBuocTiep(QL, cy).chiTiet;
    assert(ct.soMt === null && ct.target === '7.5' && ct.tuan === hen, `Hoàn tác Số MT: ${JSON.stringify(ct)}`);
    sua(QL, cy, { mucTieu: '8' });
    assert(bt.trangThaiBuocTiep(QL, cy).chiTiet.target === '8.0', 'sửa Target hẹn');
    hoanTac(QL, cy);
    assert(bt.trangThaiBuocTiep(QL, cy).chiTiet.target === '7.5', 'Hoàn tác Target hẹn');
    const lk = lopKhac(ct.vao.route ?? d.routeGoiYLoTrinhMoi('LT1'));
    sua(QL, cy, { lopMoiId: lk.id });
    ct = bt.trangThaiBuocTiep(QL, cy).chiTiet;
    assert(ct.lop === lk.code && ct.vao.lopMoiId === lk.id, `sửa lớp: ${JSON.stringify(ct)}`);
    hoanTac(QL, cy);
    ct = bt.trangThaiBuocTiep(QL, cy).chiTiet;
    assert(ct.lop === 'MB FT 101' && !ct.vao.lopMoiId, `Hoàn tác lớp: ${JSON.stringify(ct)}`);
    assert(!(conn.prepare(`SELECT COUNT(*) n FROM lenh_chuyen_lop WHERE student_id = (SELECT student_id FROM learning_cycles WHERE id = ?) AND trang_thai = 'cho'`).get(cy) as any).n,
      'Hoàn tác lớp: lệnh chuyển lớp chờ đã huỷ');
  }));

  check('N251b-2 · Lộ trình mới NGAY (đã bắt đầu tuần này): chiTiet đọc lộ trình mới; sửa Target → lộ trình mới Target mới, Hoàn tác về Target cũ; có dữ liệu → sửa 409, không đổi', () => thu(() => {
    const { sid, cy } = emCoKq();
    bt.chonBuocTiep(QL, cy, { chon: 'lo_trinh_moi', mucTieu: '7.5' });
    xoaNho();
    const moiId = () => (conn.prepare('SELECT id FROM learning_cycles WHERE student_id = ? ORDER BY seq DESC LIMIT 1').get(sid) as any).id as number;
    const tgMoi = () => (conn.prepare('SELECT target_score FROM learning_cycles WHERE id = ?').get(moiId()) as any).target_score;
    assert(moiId() !== cy, 'tiền đề: đã mở lộ trình mới');
    let ct = bt.trangThaiBuocTiep(QL, cy).chiTiet;
    assert(ct.suaDuoc && ct.target === '7.5' && ct.tuan === tuanNay && ct.lop === 'MB FT 101', `chi tiết đã bắt đầu: ${JSON.stringify(ct)}`);
    conn.prepare('UPDATE learning_cycles SET buoc_tiep_luc = ? WHERE id = ?').run(`${TODAY}T09:00:00.000Z`, cy);   // dữ liệu cũ / seed: ngày giờ ISO
    assert(bt.trangThaiBuocTiep(QL, cy).chiTiet.suaDuoc, 'buoc_tiep_luc ngày giờ ISO cùng tuần → vẫn sửa được, không lỗi ngày');
    sua(QL, cy, { mucTieu: '8' });
    assert(tgMoi() === 8 && bt.trangThaiBuocTiep(QL, cy).chiTiet.target === '8.0', `Target lộ trình mới sau sửa: ${tgMoi()}`);
    hoanTac(QL, cy);
    assert(tgMoi() === 7.5 && bt.trangThaiBuocTiep(QL, cy).chiTiet.target === '7.5', `Hoàn tác Target: ${tgMoi()}`);
    conn.prepare(`UPDATE assessment_attempts SET status = 'done' WHERE id = (SELECT id FROM assessment_attempts WHERE cycle_id = ? ORDER BY attempt_no LIMIT 1)`).run(moiId());
    xoaNho();
    const truoc = { moi: moiId(), json: (conn.prepare('SELECT buoc_tiep_json j FROM learning_cycles WHERE id = ?').get(cy) as any).j };
    const r = loi(() => sua(QL, cy, { mucTieu: '8.5' }));
    assert(r.status === 409, `có dữ liệu → 409: ${JSON.stringify(r)}`);
    assert(moiId() === truoc.moi && tgMoi() === 7.5 && (conn.prepare('SELECT buoc_tiep_json j FROM learning_cycles WHERE id = ?').get(cy) as any).j === truoc.json, '409 mà vẫn đổi');
  }));

  check('N251b-3 · Học tiếp: chiTiet có vao; TVV chi nhánh sửa Target → lộ trình Target mới, Hoàn tác về Target cũ (vẫn Học tiếp)', () => thu(() => {
    const { cy } = emCoKq();
    const tvv = tvvMb();
    bt.chonBuocTiep(QL, cy, { chon: 'hoc_tiep' });
    xoaNho();
    const tg = () => (conn.prepare('SELECT target_score FROM learning_cycles WHERE id = ?').get(cy) as any).target_score;
    let s = bt.trangThaiBuocTiep(tvv, cy);
    assert(s.coTheChon && s.chiTiet?.suaDuoc && s.chiTiet.vao?.chon === 'hoc_tiep', `TVV sửa được: ${JSON.stringify(s.chiTiet)}`);
    sua(tvv, cy, { mucTieu: '7.5' });
    s = bt.trangThaiBuocTiep(tvv, cy);
    assert(tg() === 7.5 && s.chon === 'hoc_tiep' && s.target.startsWith('7.5'), `sau sửa Target: ${tg()} · ${s.chon}`);
    hoanTac(tvv, cy);
    s = bt.trangThaiBuocTiep(tvv, cy);
    assert(tg() === 7 && s.chon === 'hoc_tiep', `Hoàn tác Target Học tiếp: ${tg()} · ${s.chon}`);
  }));

  check('N251b-4 · Kết thúc học: chiTiet Từ ngày + Lý do; sửa Lý do lưu; bật "Có thể quay lại học" → Tạm dừng; Hoàn tác về Kết thúc', () => thu(() => {
    const { cy } = emCoKq();
    const ngay = TODAY;   // luật có sẵn: ngày Tạm dừng không trước lần quay lại học gần nhất (gỡ Kết thúc = hôm nay)
    bt.chonBuocTiep(QL, cy, { chon: 'ket_thuc', date: ngay, lyDo: 'Đi du học' });
    xoaNho();
    let ct = bt.trangThaiBuocTiep(QL, cy).chiTiet;
    assert(ct.suaDuoc && ct.ngay === ngay && ct.lyDo === 'Đi du học', `chi tiết Kết thúc: ${JSON.stringify(ct)}`);
    sua(QL, cy, { lyDo: 'Chuyển trường' });
    ct = bt.trangThaiBuocTiep(QL, cy).chiTiet;
    assert(ct.lyDo === 'Chuyển trường' && ct.ngay === ngay, `sửa Lý do: ${JSON.stringify(ct)}`);
    sua(QL, cy, { chon: 'tam_dung' });
    let s = bt.trangThaiBuocTiep(QL, cy);
    assert(s.chon === 'tam_dung' && s.chiTiet.lyDo === 'Chuyển trường', `bật quay lại học → Tạm dừng: ${s.chon}`);
    s = hoanTac(QL, cy);
    assert(s.chon === 'ket_thuc' && s.chiTiet.lyDo === 'Chuyển trường', `Hoàn tác về Kết thúc: ${s.chon} · ${JSON.stringify(s.chiTiet)}`);
  }));

  check('N251b-6 · Sửa kèm: /my-work/mo (việc khung Bước tiếp mở bằng link) trả reason chuỗi, không null — null làm sập Công việc (bacNgan) khi lưu trong panel', () => thu(() => {
    const { cy } = emCoKq();
    bt.chonBuocTiep(QL, cy, { chon: 'hoc_tiep' });
    xoaNho();
    const { moViecTheoKhoa } = mo;
    const w = moViecTheoKhoa(QL, `buoc_tiep:${cy}`);
    assert(w.key === `buoc_tiep:${cy}` && typeof w.reason === 'string', `reason: ${JSON.stringify(w.reason)}`);
  }));

  check('N251b-5 · Quyền: Head chi nhánh khác → coTheChon false, suaDuoc false; gửi sửa 403, không đổi', () => thu(() => {
    const { cy } = emCoKq();
    bt.chonBuocTiep(QL, cy, { chon: 'hoc_tiep' });
    xoaNho();
    const s = bt.trangThaiBuocTiep(P.cpManager, cy);
    assert(s.coTheChon === false && s.chiTiet?.suaDuoc === false, `ngoài quyền chỉ xem: ${JSON.stringify({ c: s.coTheChon, ct: s.chiTiet })}`);
    const vao = bt.trangThaiBuocTiep(QL, cy).chiTiet.vao;
    const r = loi(() => bt.chonBuocTiepCoHoanTac(P.cpManager, cy, { ...vao, mucTieu: '8', sua: true }));
    assert(r.status === 403, `gửi sửa ngoài quyền: ${JSON.stringify(r)}`);
    assert((conn.prepare('SELECT target_score FROM learning_cycles WHERE id = ?').get(cy) as any).target_score === 7, 'ngoài quyền mà vẫn đổi Target');
  }));
}
