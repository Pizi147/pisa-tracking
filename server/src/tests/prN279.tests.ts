/**
 * PR-76 (N279 ②–⑦, chủ SP 19/12): chuông Head khi có xử lý vi phạm cần duyệt · người theo dõi việc Trao đổi với PH · một sự việc một tin ·
 * lý do từ chối · "đang chờ GVCN sửa" · Hoàn tác Huỷ quyết định. Mọi ca ghi chạy trong giao dịch cuộn lại.
 */
import { emailThu } from '../seed/emailThu.ts';

export async function runPrN279Tests(t: { check: any; assert: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string; classId: (c: string) => number }) {
  const { check, assert, conn, P, TODAY, addDays, classId } = t;
  const intake: any = await import('../classes/intake.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const bp: any = await import('../yThuc/baoPhTvv.ts');
  const attachments: any = await import('../platform/attachments.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts') as any;
  const { loadPrincipal } = await import('../permissions.ts');
  console.log('\nPR-76 · N279 ②–⑦: chuông và theo dõi');
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const gvcn = P.coreTeacher, QL = P.mbManager;
  let seq = 0;
  /** HV mới ở MB FT 101 (có TVV chi nhánh MB) + một vi phạm Mới. */
  const emMoi = () => {
    seq += 1;
    const ten = `N279 ${seq} ${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: classId('MB FT 101'), rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `n279-${ten}` } as any);
    const sid = one('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    boLichTuTao(conn, one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", sid).id);
    const tvv = one(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN branches b ON b.id = ur.branch_id
      WHERE r.key = 'consultant' AND ur.status = 'active' AND b.code = 'MB' ORDER BY ur.user_id`).id as number;
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv, sid);
    const vp = viol.recordViolation(P.subjectTeacher, { studentId: sid, category: 'homework', ten: 'Không làm bài N279', occurredOn: addDays(TODAY, -1) }).violation.id as number;
    xoaNho();
    return { sid, vp, tvv, ten };
  };
  /** GVCN gửi Head duyệt (kind ngoài thang / WL 3). */
  const deXuat = (kind = 'wl_3') => {
    const e = emMoi();
    const nhap = xu.deXuat(gvcn, e.sid, { kind, violationIds: [e.vp], note: 'HV vi phạm nhiều lần, cần Head quyết' });
    attachments.addLink(gvcn, { ownerType: 'discipline_measure', ownerId: nhap.id, url: 'https://example.com/bang-chung', displayName: 'Biên bản' });
    xu.guiDeXuat(gvcn, nhap.id);
    xoaNho();
    return { ...e, mid: nhap.id as number, the: one(`SELECT id FROM yeu_cau_duyet WHERE loai = 'y_thuc' AND doi_tuong_id = ? ORDER BY id DESC`, nhap.id).id as number };
  };
  const mocTin = () => one('SELECT COALESCE(MAX(id), 0) m FROM notifications').m as number;
  const tinMoi = (u: number, moc: number) => all('SELECT id, kind, title, dedup_key, read_at FROM notifications WHERE user_id = ? AND id > ? ORDER BY id', u, moc);
  const chu = (ds: any[]) => JSON.stringify(ds.map((x) => `${x.title} [${x.dedup_key}]`));

  // ------------------------------------------------------------------ ④ một sự việc một tin
  check('N279 ④a · Head quá hạn, hệ thống tự chốt theo GVCN → GVCN đúng MỘT tin', thu(() => {
    const x = deXuat();
    conn.prepare('UPDATE yeu_cau_duyet SET han_duyet = ? WHERE id = ?').run(addDays(TODAY, -1), x.the);
    const moc = mocTin();
    xu.quetYThucHetHan(conn, TODAY);
    const tin = tinMoi(gvcn.userId, moc);
    assert(tin.length === 1 && tin[0].dedup_key === `yt-da-duyet:${x.mid}`, chu(tin));
  }));
  check('N279 ④b · Head duyệt rồi Huỷ khi GVCN CHƯA đọc → gỡ im lặng, GVCN không còn tin nào của lần này', thu(() => {
    const x = deXuat(), moc = mocTin();
    yc.duyetYeuCau(QL, x.the);
    assert(tinMoi(gvcn.userId, moc).length === 1, 'duyệt: một tin');
    yc.huyQuyetDinh(QL, x.the);
    assert(!tinMoi(gvcn.userId, moc).length, chu(tinMoi(gvcn.userId, moc)));
    yc.duyetYeuCau(QL, x.the);
    assert(tinMoi(gvcn.userId, moc).length === 1, `duyệt lại: một tin ${chu(tinMoi(gvcn.userId, moc))}`);
  }));
  check('N279 ④c · Head duyệt, GVCN ĐÃ đọc, Head Huỷ → đúng một tin "Head huỷ quyết định"; tin cũ giữ làm lịch sử; duyệt lại báo được', thu(() => {
    const x = deXuat(), moc = mocTin();
    yc.duyetYeuCau(QL, x.the);
    conn.prepare('UPDATE notifications SET read_at = ? WHERE user_id = ? AND id > ?').run(TODAY, gvcn.userId, moc);
    yc.huyQuyetDinh(QL, x.the);
    const tin = tinMoi(gvcn.userId, moc), chua = tin.filter((r) => !r.read_at);
    assert(tin.length === 2 && chua.length === 1 && /^Head huỷ quyết định/.test(chua[0].title), chu(tin));
    yc.duyetYeuCau(QL, x.the);
    assert(tinMoi(gvcn.userId, moc).filter((r) => !r.read_at && r.dedup_key === `yt-da-duyet:${x.mid}`).length === 1, 'duyệt lại: tin mới');
  }));
  check('N279 ④b · Từ chối rồi Huỷ khi GVCN chưa đọc → cũng gỡ im lặng', thu(() => {
    const x = deXuat(), moc = mocTin();
    yc.tuChoiYeuCau(QL, x.the, 'Chưa đủ bằng chứng để lên WL 3');
    assert(tinMoi(gvcn.userId, moc).length === 1, `từ chối: một tin ${chu(tinMoi(gvcn.userId, moc))}`);
    yc.huyQuyetDinh(QL, x.the);
    assert(!tinMoi(gvcn.userId, moc).length, chu(tinMoi(gvcn.userId, moc)));
  }));
  check('N279 ④d · TVV báo gộp hai lần xử lý của một HV trong một lần bấm → GVCN MỘT tin, mỗi người theo dõi MỘT tin', thu(() => {
    const e = emMoi();
    const m1 = xu.xacNhanXuLy(gvcn, e.sid, { violationIds: [e.vp], performedOn: TODAY, performerName: null, note: 'Nhắc nhở HV lần một' });
    const vp2 = viol.recordViolation(P.subjectTeacher, { studentId: e.sid, category: 'homework', ten: 'Không làm bài N279 b', occurredOn: TODAY }).violation.id;
    xoaNho();
    const m2 = xu.xacNhanXuLy(gvcn, e.sid, { violationIds: [vp2], performedOn: TODAY, performerName: null, note: 'Nhắc nhở HV lần hai' });
    xoaNho();
    const viec = all(`SELECT id, nhan FROM viec_bao_ph WHERE measure_id IN (?, ?) AND trang_thai = 'mo' ORDER BY id`, m1.id, m2.id);
    assert(viec.length === 2, `hai việc báo PH: ${JSON.stringify(viec)}`);
    for (const v of viec) conn.prepare(`INSERT OR IGNORE INTO viec_theo_doi (loai, ref_id, user_id, nguon, luc, them_boi) VALUES ('bao_ph', ?, ?, 'tay', ?, ?)`).run(v.id, P.admin.userId, TODAY, P.admin.userId);
    const moc = mocTin();
    bp.ghiKetQuaBaoPh(loadPrincipal(e.tvv), { viecIds: viec.map((v) => v.id), ketQua: 'da_bao', ghiChu: 'Đã gọi PH, PH đồng ý nhắc HV' }, { traVe: false });
    const cua = all('SELECT user_id u, COUNT(*) n, GROUP_CONCAT(title) t FROM notifications WHERE id > ? GROUP BY user_id', moc);
    assert(cua.every((r) => r.n === 1), JSON.stringify(cua));
    const gv = tinMoi(gvcn.userId, moc), nhan = viec.map((v) => v.nhan as string);
    assert(gv.length === 1 && nhan.every((n: string) => gv[0].title.includes(n)), chu(gv));
    assert(tinMoi(P.admin.userId, moc).length === 1, 'người theo dõi tay: một tin');
  }));
}
