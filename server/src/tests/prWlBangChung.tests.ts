/**
 * PHÉP KIỂM WL-BC (N146, đề bài 06/12 mục D, F02, T04 / T05): bước NÂNG bậc có WL (WL 1 / 2 / 3; "Không nâng" giữ N117 — PTA 06/12) chỉ CHỐT khi có ≥ 1 tệp / liên kết hợp lệ — kiểm ở máy chủ,
 * bằng chứng = tệp / liên kết RIÊNG của lần đó (chủ SP 07/12: tệp gộp từ vi phạm không tính). Mọi đường: lẻ · nháp tệp của lẻ · lô (nháp tệp từng HV) · đề xuất (gửi) · áp thẳng · Head duyệt. Lỗi → không ghi gì, nháp còn. Ngoài WL giữ N117; khai bậc quá khứ không bắt.
 */
import { emailThu } from '../seed/emailThu.ts';

export async function runPrWlBangChungTests(t: any) {
  const { checkAsync, assert, conn, TODAY, P, addDays, classId } = t;
  console.log('\nWL-BC · WL cần bằng chứng khi chốt (N146)');

  const thu = async (fn: () => void | Promise<void>) => { conn.exec('BEGIN IMMEDIATE'); try { await fn(); } finally { conn.exec('ROLLBACK'); } };
  const intake = await import('../classes/intake.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const lo: any = await import('../yThuc/lo.ts');
  const att: any = await import('../platform/attachments.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const hang = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const loi = (fn: () => unknown): string => { try { fn(); return 'không ném'; } catch (e: any) { return `${e?.status ?? ''} ${e?.message ?? e}`; } };
  const gvbm = P.w1Teacher; const gvcn = P.coreTeacher; const ql = P.mbManager;
  const cid = classId('MB FT 101');
  let dem = 0;
  const moiEm = (bac = 2): number => {
    const ten = `WLBC HV ${++dem}-${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: cid, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `wlbc-${ten}` } as any);
    const st = conn.prepare('SELECT id FROM students WHERE full_name = ?').get(ten) as any;
    boLichTuTao(conn, (conn.prepare("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'").get(st.id) as any).id);
    if (bac) xu.khaiBac(gvcn, st.id, { bac, ghiChu: 'Khai bậc trước khi dùng web' });   // khai bậc quá khứ: không bắt bằng chứng
    return st.id as number;
  };
  const vps = (sid: number, n = 3): number[] => Array.from({ length: n }, (_, i) =>
    viol.recordViolation(gvbm, { studentId: sid, category: 'homework', ten: `Không nộp BTVN ${i + 1}`, occurredOn: addDays(TODAY, -(i + 1)) }).violation.id as number);
  const lk = (who: any, ownerType: string, ownerId: number, ten = 'bien-ban') => att.addLink(who, { ownerType, ownerId, url: `https://example.com/${ten}`, displayName: ten });
  /** Dòng "link trắng" của dữ liệu cũ — addLink không cho tạo, chép thẳng vào bảng. */
  const linkTrang = (ownerType: string, ownerId: number) => conn.prepare(`INSERT INTO attachments (owner_type, owner_id, kind, url, display_name, uploaded_by, created_at)
    VALUES (?, ?, 'link', '   ', 'trắng', ?, ?)`).run(ownerType, ownerId, gvcn.userId, TODAY);
  const xacNhan = (sid: number, ids: number[], them: Record<string, unknown> = {}) =>
    xu.xacNhanXuLy(gvcn, sid, { violationIds: ids, performedOn: TODAY, performerName: 'Cô Thu', note: 'Đã gửi WL qua Zalo cho phụ huynh', ...them });
  const soDone = (sid: number) => hang(`SELECT kind FROM discipline_measures WHERE student_id = ? AND status = 'done'`, sid).length;

  await checkAsync('WLBC-1 · lẻ: WL 1 không tệp riêng → 400 + không ghi gì; tệp gộp từ vi phạm KHÔNG tính (chủ SP 07/12); thư riêng → chốt, tệp vi phạm vẫn gộp', () => thu(() => {
    const sid = moiEm(); const ids = vps(sid);
    assert(xu.yThucHocVien(gvcn, sid).keTiep.kind === 'wl_1', 'bậc kế WL 1');
    assert(/^400 .*WL/.test(loi(() => xacNhan(sid, ids))), loi(() => xacNhan(sid, ids)));
    assert(soDone(sid) === 0 && xu.yThucHocVien(gvcn, sid).soBatBuoc > 0, 'lỗi thì không ghi, vi phạm giữ nguyên');
    lk(gvbm, 'violation', ids[0], 'anh-vp');
    assert(/^400 .*tệp từ vi phạm không tính/.test(loi(() => xacNhan(sid, ids))), 'tệp vi phạm không phải thư cảnh cáo riêng');
    const nh = xu.nhapXuLy(gvcn, sid); lk(gvcn, 'discipline_measure', nh.id, 'thu-wl1');
    const m = xacNhan(sid, ids, { nhapId: nh.id });
    assert(m.kind === 'wl_1' && soDone(sid) === 1, 'thư riêng → chốt');
    const tep = xu.tepCuaXuLy(m.id, []);
    assert(tep.tep.length === 1 && tep.tepGop.length === 1, `tệp riêng + tệp gộp vẫn gộp (N116): ${JSON.stringify({ r: tep.tep?.length, g: tep.tepGop?.length })}`);
  }));

  await checkAsync('WLBC-2 · lẻ có tệp riêng: nháp tệp → tải lên nháp → lưu kèm nhapId: tệp sang lần xử lý, nháp xoá; nháp chỉ link trắng → 400, nháp + tệp còn', () => thu(() => {
    const sid = moiEm(); const ids = vps(sid);
    const n = xu.nhapXuLy(gvcn, sid);
    linkTrang('discipline_measure', n.id);
    assert(/^400 /.test(loi(() => xacNhan(sid, ids, { nhapId: n.id }))), 'link trắng');
    assert(hang(`SELECT 1 FROM discipline_measures WHERE id = ? AND status = 'nhap'`, n.id).length === 1
      && hang(`SELECT 1 FROM attachments WHERE owner_type = 'discipline_measure' AND owner_id = ?`, n.id).length === 1, 'nháp + tệp còn nguyên');
    lk(gvcn, 'discipline_measure', n.id);
    const m = xacNhan(sid, ids, { nhapId: n.id });
    assert(m.kind === 'wl_1', JSON.stringify(m));
    assert(hang(`SELECT 1 FROM discipline_measures WHERE id = ?`, n.id).length === 0, 'nháp xoá');
    assert(hang(`SELECT 1 FROM attachments WHERE owner_type = 'discipline_measure' AND owner_id = ?`, m.id).length === 2, 'tệp sang lần xử lý');
    /* nháp của người khác / em khác → 400 */
    const sid2 = moiEm(); const ids2 = vps(sid2);
    const n2 = xu.nhapXuLy(ql, sid2); lk(ql, 'discipline_measure', n2.id);
    assert(/^400 /.test(loi(() => xacNhan(sid2, ids2, { nhapId: n2.id }))), 'nháp của người khác');
  }));

  await checkAsync('WLBC-3 · ngoài WL giữ N117: Report 1 / Report 2 chốt không cần tệp', () => thu(() => {
    const sid = moiEm(0); const ids = vps(sid);
    assert(xacNhan(sid, ids).kind === 'report_1', 'Report 1');
  }));

  await checkAsync('WLBC-4 · lô: HV WL có thư riêng (nhapId) chốt WL 1; HV WL chỉ có tệp vi phạm → lỗi tại hàng chỉ "Sửa riêng" (không ghi); HV Report thường vẫn chốt', () => thu(() => {
    const co = moiEm(); const khong = moiEm(); const thuong = moiEm(0);
    vps(co); const vKhong = vps(khong); vps(thuong);
    lk(gvbm, 'violation', vKhong[0], 'anh-vp');
    const nh = xu.nhapXuLy(gvcn, co); lk(gvcn, 'discipline_measure', nh.id, 'thu-wl1');
    const r = lo.loXuLy(gvcn, cid, { em: [{ studentId: co, nhapId: nh.id }, { studentId: khong }, { studentId: thuong }], performedOn: TODAY, performerName: 'Cô Thu', note: 'Đã gửi thư cho phụ huynh' });
    const kq = (s: number) => r.em.find((x: any) => x.studentId === s);
    assert(kq(co).ok && kq(co).nhan === 'WL 1' && kq(thuong).ok, JSON.stringify(r));
    assert(hang(`SELECT 1 FROM discipline_measures WHERE id = ?`, nh.id).length === 0, 'nháp của HV đã dùng');
    assert(!kq(khong).ok && kq(khong).loi.khoa === 'Cần thư WL riêng — Sửa riêng để thêm tệp.' && soDone(khong) === 0, JSON.stringify(kq(khong)));
  }));

  await checkAsync('WLBC-9 · lô: bảng đánh dấu HV bước kế WL (canBc, vẫn làm được trong lô); gửi lại cùng khoá → trả lần đã lưu, nháp tệp lần này dọn', () => thu(() => {
    const wl = moiEm(); const thuong = moiEm(0);
    vps(wl); vps(thuong);
    const bang = lo.loYThucLop(gvcn, cid);
    const dong = (s: number) => bang.em.find((x: any) => x.studentId === s).xuLy;
    assert(dong(wl).duoc && dong(wl).canBc === true && dong(thuong).duoc && !dong(thuong).canBc, JSON.stringify([dong(wl), dong(thuong)]));
    const gui = (nhapId: number) => lo.loXuLy(gvcn, cid, { em: [{ studentId: wl, nhapId }], performedOn: TODAY, performerName: 'Cô Thu', note: 'Đã gửi thư cho phụ huynh', idempotencyKey: 'wlbc-9' });
    const n1 = xu.nhapXuLy(gvcn, wl); lk(gvcn, 'discipline_measure', n1.id, 'lan-1');
    assert(gui(n1.id).em[0].ok, 'lần đầu');
    const n2 = xu.nhapXuLy(gvcn, wl); lk(gvcn, 'discipline_measure', n2.id, 'lan-2');
    assert(gui(n2.id).em[0].ok && soDone(wl) === 1, 'gửi lại: trả lần đã lưu');
    assert(!hang('SELECT 1 FROM discipline_measures WHERE id = ?', n2.id).length
      && !hang(`SELECT 1 FROM attachments WHERE owner_type = 'discipline_measure' AND owner_id = ?`, n2.id).length, 'nháp lần hai + tệp đã dọn');
  }));

  await checkAsync('WLBC-10 · Lưu lại sau mất phản hồi (cùng khoá): trả lần đã lưu, nháp tệp của lần gửi lại bị dọn (không mồ côi)', () => thu(() => {
    const sid = moiEm(); const ids = vps(sid);
    const n1 = xu.nhapXuLy(gvcn, sid); lk(gvcn, 'discipline_measure', n1.id, 'lan-1');
    const m = xacNhan(sid, ids, { nhapId: n1.id, idempotencyKey: 'wlbc-10' });
    const n2 = xu.nhapXuLy(gvcn, sid); lk(gvcn, 'discipline_measure', n2.id, 'lan-2');
    const lai = xacNhan(sid, ids, { nhapId: n2.id, idempotencyKey: 'wlbc-10' });
    assert(lai.id === m.id && soDone(sid) === 1, 'trả lần đã lưu');
    assert(!hang('SELECT 1 FROM discipline_measures WHERE id = ?', n2.id).length
      && !hang(`SELECT 1 FROM attachments WHERE owner_type = 'discipline_measure' AND owner_id = ?`, n2.id).length, 'nháp lần hai + tệp đã dọn');
    assert(hang(`SELECT 1 FROM attachments WHERE owner_type = 'discipline_measure' AND owner_id = ?`, m.id).length === 1, 'tệp lần đầu còn ở lần xử lý');
  }));

  await checkAsync('WLBC-5 · đề xuất vượt bậc / WL 3: gửi không tệp → 400, nháp còn; có tệp → chờ duyệt; Head gỡ tệp rồi Duyệt → 400, thẻ còn chờ', () => thu(async () => {
    const sid = moiEm(0); const ids = vps(sid);
    const nhap = xu.deXuat(gvcn, sid, { kind: 'wl_1', violationIds: ids, note: 'Vi phạm lặp lại nhiều, đề xuất WL 1 luôn' });
    assert(/^400 .*WL/.test(loi(() => xu.guiDeXuat(gvcn, nhap.id))), 'không tệp');
    assert(hang(`SELECT status FROM discipline_measures WHERE id = ?`, nhap.id)[0].status === 'nhap', 'nháp còn');
    const f = lk(gvcn, 'discipline_measure', nhap.id);
    xu.guiDeXuat(gvcn, nhap.id);
    assert(hang(`SELECT status FROM discipline_measures WHERE id = ?`, nhap.id)[0].status === 'cho_duyet', 'chờ duyệt');
    await att.removeAttachment(gvcn, f.id);
    const yid = (conn.prepare("SELECT id FROM yeu_cau_duyet WHERE loai = 'y_thuc' AND doi_tuong_id = ?").get(nhap.id) as any).id;
    assert(/^400 .*Từ chối để người gửi/.test(loi(() => yc.duyetYeuCau(ql, yid))), loi(() => yc.duyetYeuCau(ql, yid)));   // câu cho Head, không phải câu người gửi
    assert(hang(`SELECT status FROM discipline_measures WHERE id = ?`, nhap.id)[0].status === 'cho_duyet'
      && hang(`SELECT trang_thai FROM yeu_cau_duyet WHERE id = ?`, yid)[0].trang_thai === 'cho', 'thẻ còn chờ');
    /* Meeting (ngoài WL) không cần tệp — N117 */
    const sid2 = moiEm(0); const ids2 = vps(sid2);
    const n2 = xu.deXuat(gvcn, sid2, { kind: 'meeting_cx', violationIds: ids2, note: 'Cần họp với gia đình và CX' });
    xu.guiDeXuat(gvcn, n2.id);
    assert(hang(`SELECT status FROM discipline_measures WHERE id = ?`, n2.id)[0].status === 'cho_duyet', 'Meeting không cần tệp');
  }));

  await checkAsync('WLBC-6 · Head áp thẳng WL 3: không tệp → 400 (không chốt); có link → đã duyệt', () => thu(() => {
    const sid = moiEm(0); const ids = vps(sid);
    const nhap = xu.deXuat(ql, sid, { kind: 'wl_3', violationIds: ids, note: 'Head quyết WL 3 cho HV này' });
    assert(/^400 .*WL/.test(loi(() => xu.guiDeXuat(ql, nhap.id))), 'áp thẳng không tệp');
    assert(hang(`SELECT status FROM discipline_measures WHERE id = ?`, nhap.id)[0].status === 'nhap', 'chưa chốt');
    lk(ql, 'discipline_measure', nhap.id);
    xu.guiDeXuat(ql, nhap.id);
    assert(hang(`SELECT status FROM discipline_measures WHERE id = ?`, nhap.id)[0].status === 'da_duyet', 'đã duyệt');
  }));

  await checkAsync('WLBC-8 · "Không nâng" WL (bậc ≤ bậc hiện tại) giữ N117: GVCN gửi + Head duyệt không tệp được; Head áp thẳng WL 2 lặp lại không tệp được', () => thu(() => {
    const sid = moiEm(6); const ids = vps(sid);   // đã ở WL 2 (bậc 6)
    const nhap = xu.deXuat(gvcn, sid, { kind: 'wl_1', violationIds: ids, note: 'Lặp lại WL 1, không nâng bậc' });
    xu.guiDeXuat(gvcn, nhap.id);
    assert(hang(`SELECT status FROM discipline_measures WHERE id = ?`, nhap.id)[0].status === 'cho_duyet', 'gửi không tệp được');
    const yid = (conn.prepare("SELECT id FROM yeu_cau_duyet WHERE loai = 'y_thuc' AND doi_tuong_id = ?").get(nhap.id) as any).id;
    yc.duyetYeuCau(ql, yid);
    assert(hang(`SELECT status FROM discipline_measures WHERE id = ?`, nhap.id)[0].status === 'da_duyet', 'Head duyệt không tệp được');
    const sid2 = moiEm(6); const ids2 = vps(sid2);
    const n2 = xu.deXuat(ql, sid2, { kind: 'wl_2', violationIds: ids2, note: 'Head giữ WL 2, không nâng bậc' });
    xu.guiDeXuat(ql, n2.id);
    assert(hang(`SELECT status FROM discipline_measures WHERE id = ?`, n2.id)[0].status === 'da_duyet', 'áp thẳng không nâng không tệp được');
  }));

  await checkAsync('WLBC-7 · bản ghi đã chốt trước không bị bắt lại: WL cũ không tệp vẫn sửa mô tả được', () => thu(() => {
    const sid = moiEm(); const ids = vps(sid);
    const nh = xu.nhapXuLy(gvcn, sid); lk(gvcn, 'discipline_measure', nh.id, 'thu-wl1');
    const m = xacNhan(sid, ids, { nhapId: nh.id });
    conn.prepare(`DELETE FROM attachments WHERE owner_type = 'discipline_measure' AND owner_id = ?`).run(m.id);   // dữ liệu cũ: chốt khi chưa có luật
    assert(xu.suaXuLy(gvcn, m.id, { note: 'Sửa mô tả lần WL cũ — đã gửi thư' }).id === m.id, 'sửa được');
  }));
}
