/**
 * PHÉP KIỂM N184 (chủ SP 10/12, PTA chốt): MỘT em MỘT lần xử lý ĐANG ĐI (chờ Head duyệt / đã duyệt chưa thực hiện). Có lần đang đi → Xác nhận xử lý · Đề xuất ·
 * Gửi nháp · lô đều không tạo lần mới (409 kèm `lanDangDi` / lô báo lý do); vi phạm mới GỘP vào lần đó (`suaViPhamXuLy`). Lần `done` còn Trao đổi với PH mở KHÔNG
 * tính — vi phạm sau đó tạo lần mới (bậc kế) như cũ.
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrN184Tests(t: YThucTestKit) {
  const { check, assert, conn, TODAY, P, classId, addDays } = t as any;
  console.log('\nN184 · một em một lần xử lý đang đi · gộp vi phạm mới vào lần đó');

  const intake: any = await import('../classes/intake.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const lo: any = await import('../yThuc/lo.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const loi = (fn: () => unknown): { status: number; details: any } => {
    try { fn(); return { status: 200, details: null }; } catch (e: any) { return { status: e.status ?? 500, details: e.details }; } finally { xoaNho(); }
  };
  const gvbm = P.w1Teacher; const gvcn = P.coreTeacher;
  const lop = classId('MB FT 101');
  let dem = 0;
  const moiEm = (): number => {
    const ten = `N184 HV ${++dem}-${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `n184-${ten}` } as any);
    const st = mot('SELECT id FROM students WHERE full_name = ?', ten);
    boLichTuTao(conn, mot("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", st.id).id);
    return st.id as number;
  };
  const viPham = (sid: number, ngay = -1) => { const id = viol.recordViolation(gvbm, { studentId: sid, category: 'conduct', ten: 'Nói chuyện riêng trong giờ', occurredOn: addDays(TODAY, ngay) }).violation.id as number; xoaNho(); return id; };
  const xacNhan = (sid: number, vids: number[]) => xu.xacNhanXuLy(gvcn, sid, { violationIds: vids, performedOn: TODAY, performerName: null, note: 'Nhắc nhở HV sau giờ học, HV hứa sửa' });
  const nhap = (sid: number, vids: number[], who = gvcn) => { const m = xu.deXuat(who, sid, { kind: 'meeting_cx', violationIds: vids, note: 'HV vi phạm nhiều lần, cần Head quyết' }); xoaNho(); return m.id as number; };
  const gui = (mid: number) => { xu.guiDeXuat(gvcn, mid); xoaNho(); return mid; };
  const duyet = (mid: number) => { yc.duyetYeuCau(P.mbManager, mot(`SELECT id FROM yeu_cau_duyet WHERE loai = 'y_thuc' AND doi_tuong_id = ? ORDER BY id DESC`, mid).id); xoaNho(); };
  const vpLan = (mid: number) => (conn.prepare('SELECT violation_id FROM measure_violations WHERE measure_id = ? ORDER BY violation_id').all(mid) as any[]).map((r) => r.violation_id as number);
  const soLan = (sid: number) => mot(`SELECT COUNT(*) n FROM discipline_measures WHERE student_id = ? AND status NOT IN ('nhap', 'rut')`, sid).n as number;
  const dongLo = (sid: number) => { const b = lo.loYThucLop(gvcn, lop); xoaNho(); return b.em.find((e: any) => e.studentId === sid); };

  check('N184-1 · Lần chờ Head duyệt: Xác nhận · Đề xuất mới · Gửi nháp lập trước → 409 kèm lanDangDi, không tạo lần; hồ sơ + lô báo lần đang đi; vi phạm mới gộp vào lần đó', () => {
    const sid = moiEm();
    const a = viPham(sid, -3);
    const truoc = nhap(sid, [a], P.mbManager);   // nháp của Head lập TRƯỚC khi GVCN gửi lần khác (cùng người thì máy chủ dọn nháp cũ)
    const b = viPham(sid, -2);
    const mid = gui(nhap(sid, [b]));
    const c = viPham(sid, -1);
    const n = soLan(sid);
    for (const [ten, fn] of [['xác nhận', () => xacNhan(sid, [c])], ['đề xuất', () => xu.deXuat(gvcn, sid, { kind: 'suspension', violationIds: [c], note: 'Đề xuất đình chỉ vì vi phạm' })],
      ['Head áp nháp cũ', () => xu.guiDeXuat(P.mbManager, truoc)]] as const) {
      const r = loi(fn);
      assert(r.status === 409 && r.details?.lanDangDi === mid, `${ten}: ${r.status} · ${JSON.stringify(r.details)}`);
    }
    assert(soLan(sid) === n, 'không tạo lần mới');
    const hs = xu.yThucHocVien(gvcn, sid); xoaNho();
    assert(hs.lanDangDi?.id === mid && hs.lanDangDi.status === 'cho_duyet', `hồ sơ: ${JSON.stringify(hs.lanDangDi)}`);
    assert(dongLo(sid)?.xuLy.duoc === false, 'lô không xử lý em có lần đang đi');
    const v = xu.xemXuLy(gvcn, mid); xoaNho();
    assert(v.coTheSua && v.chuaXuLy.some((x: any) => x.id === c), 'panel lần đang đi thấy vi phạm mới chờ gộp');
    xu.suaViPhamXuLy(gvcn, mid, { violationIds: [b, c] }); xoaNho();
    assert(vpLan(mid).join() === [b, c].sort((x, y) => x - y).join(), `gộp: ${vpLan(mid)}`);
  });

  check('N184-2 · Lần đã duyệt chưa thực hiện vẫn là lần đang đi (409); Đã thực hiện xong + Trao đổi với PH còn mở → vi phạm mới tạo lần mới được', () => {
    const sid = moiEm();
    const mid = gui(nhap(sid, [viPham(sid, -3)]));
    duyet(mid);
    assert(mot('SELECT status FROM discipline_measures WHERE id = ?', mid).status === 'da_duyet', 'đã duyệt');
    const c = viPham(sid, -2);
    const r = loi(() => xacNhan(sid, [c]));
    assert(r.status === 409 && r.details?.lanDangDi === mid, `da_duyet: ${r.status}`);
    xu.daThucHien(gvcn, mid, { performedOn: TODAY, performerName: null, note: 'Đã họp HV tại trung tâm, PH không dự', phDu: false }); xoaNho();
    const bp = mot('SELECT trang_thai FROM viec_bao_ph WHERE measure_id = ?', mid);
    assert(bp?.trang_thai === 'mo', `Trao đổi với PH còn mở: ${JSON.stringify(bp)}`);
    const hs = xu.yThucHocVien(gvcn, sid); xoaNho();
    assert(hs.lanDangDi === null, 'lần done không còn đang đi');
    const m2 = xacNhan(sid, [c]); xoaNho();
    assert(m2.id !== mid && vpLan(m2.id).join() === String(c), 'tạo lần mới được');
  });
}
