/**
 * PHÉP KIỂM SV-YT-TVV (luật 1–2, Q-D1 ①, Q-D3 ①; v4b L1 K1–K12) — việc "Trao đổi với PH · {bậc} · {em}" của TVV sau mỗi lần lưu xử lý vi phạm.
 * Mỗi mục chạy trong giao dịch rồi cuộn lại (không để dữ liệu cho phép kiểm sau).
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrSvYtTvvTests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, TODAY, P, classId, addDays } = t as any;
  console.log('\nSV-YT-TVV · việc Trao đổi với PH của TVV sau lưu xử lý vi phạm');

  const thu = async (fn: () => void | Promise<void>) => { conn.exec('BEGIN IMMEDIATE'); try { await fn(); } finally { conn.exec('ROLLBACK'); } };
  const d: any = await import('../../../shared/domain/index.ts');
  const intake: any = await import('../classes/intake.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { boLichTuTao, xinThuHoiCho, napXinThuHoi } = await import('./luotThu.ts'); await napXinThuHoi();   // N125: thẻ chờ (đường cũ còn khi Head Huỷ quyết định)
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const lo: any = await import('../yThuc/lo.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const bp: any = await import('../yThuc/baoPhTvv.ts');
  const board: any = await import('../yThuc/board.ts');
  const loaiYc: any = await import('../duyet/loaiYeuCau.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const { gomViecChuong } = await import('../../../shared/domain/chuong.ts');
  /** CHUONG-V2: dòng "Trao đổi với PH về vi phạm" của chuông = việc `bao_ph_yt` của chính người đó trong `/my-work` (không còn thông báo tự động). */
  const chuong = (p: any) => { xoaNho(); return gomViecChuong(((myWork(p, {}) as any).dong ?? []) as any[]).filter((l) => l.loai === 'bao_ph_yt'); };
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const hang = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const gvbm = P.w1Teacher; const gvcn = P.coreTeacher; const ql = P.mbManager;
  const LOP = 'MB FT 101';
  let dem = 0;
  const tvvMoi = () => {
    dem += 1;
    const uid = accounts.createAccount(P.admin, { email: `svyt.tvv${dem}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-svyt', fullName: `TVV SVYT ${dem}`, roles: [{ role: 'consultant', branches: ['MB'] }] }).userId as number;
    return loadPrincipal(uid);
  };
  const moiEm = (tvv: any | null): number => {
    const ten = `SVYT HV ${++dem}-${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: classId(LOP), rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `svyt-${ten}` } as any);
    const st = conn.prepare('SELECT id FROM students WHERE full_name = ?').get(ten) as any;
    const cy = conn.prepare("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'").get(st.id) as any;
    boLichTuTao(conn, cy.id);
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv ? tvv.userId : null, st.id);
    return st.id as number;
  };
  const nVp = (sid: number, n: number): number[] => Array.from({ length: n }, (_, i) =>
    viol.recordViolation(gvbm, { studentId: sid, category: 'homework', ten: `Vi phạm ${i + 1}`, occurredOn: addDays(TODAY, -(i + 1)) }).violation.id as number);
  const xuLy = (who: any, sid: number, ids: number[]) => xu.xacNhanXuLy(who, sid, { violationIds: ids, performedOn: TODAY, performerName: 'Cô Thu', note: 'Đã gọi điện và gửi report cho gia đình' });
  const viecCua = (sid: number) => hang('SELECT * FROM viec_bao_ph WHERE student_id = ? ORDER BY id', sid);
  const viecToi = (p: any, sid: number, o: any = {}) => { xoaNho(); return ((myWork(p, o) as any).items as any[]).filter((x) => x.group === 'bao_ph_yt' && x.studentId === sid); };
  const ma = (fn: () => unknown): number | null => { try { fn(); return null; } catch (e: any) { return e?.status ?? -1; } };
  /* Y-THUC-V2 (chủ SP 11/11): Nội dung BẮT BUỘC — phép kiểm ghi một câu mặc định khi không nói gì. */
  const ghi = (p: any, ids: number[], ketQua: string, o: any = {}) => bp.ghiKetQuaBaoPh(p, { viecIds: ids, ketQua, ghiChu: 'Đã gọi PH', ...o });

  check('SVYT-K2 · hạn = 23:59 giờ VN ngày (lưu + 4): 23:30 VN không lệch UTC, 00:30 VN là ngày sau; T7 / CN tính như ngày thường', () => {
    assert(d.hanBaoPh('2026-09-14', 'vi_pham') === '2026-09-18', 'T2 14/09 → T6 18/09');
    assert(d.hanBaoPh('2026-09-14T16:30:00Z', 'vi_pham') === '2026-09-18', '23:30 VN 14/09 → 18/09');
    assert(d.hanBaoPh('2026-09-14T17:30:00Z', 'vi_pham') === '2026-09-19', '00:30 VN 15/09 → 19/09');
    assert(d.hanBaoPh('2026-09-15', 'vi_pham') === '2026-09-19' && d.hanBaoPh('2026-09-16', 'vi_pham') === '2026-09-20', 'hạn rơi T7 19/09 / CN 20/09');
    assert(d.hanBaoPh('2026-09-19', 'vi_pham') === '2026-09-23', 'lưu T7 → T4');
  });

  check('SVYT-K7a · Quay lại học → hạn mới = ngày quay lại + 4 (không sớm hơn hạn gốc); khoảng dừng trước khi tạo việc / sau hạn không đổi hạn', () => {
    const h = (han: string, k: unknown) => d.hanBaoPhHieuLuc(han, 'vi_pham', k);
    assert(h('2026-09-18', []) === '2026-09-18', 'không dừng');
    assert(h('2026-09-18', [{ tu: '2026-09-15', den: '2026-09-25' }]) === '2026-09-29', 'dừng 15→25/09');
    assert(h('2026-09-18', [{ tu: '2026-09-15', den: null }]) === '2026-09-18', 'đang dừng (ẩn ở danh sách)');
    assert(h('2026-09-18', [{ tu: '2026-09-01', den: '2026-09-05' }]) === '2026-09-18', 'dừng trước khi có việc');
    assert(h('2026-09-18', [{ tu: '2026-09-20', den: '2026-09-25' }]) === '2026-09-18', 'dừng sau hạn (đã quá hạn)');
    assert(h('2026-09-18', [{ tu: '2026-09-15', den: '2026-09-15' }]) === '2026-09-19', 'dừng 1 ngày → 15 + 4');
  });

  await checkAsync('SVYT-K1 · GVCN lưu xử lý → MỘT việc "Trao đổi với PH · Report 1 · HV", hạn hôm nay + 4, người giữ = TVV (việc của tôi + chuông)', () => thu(() => {
    const tvv = tvvMoi(); const sid = moiEm(tvv); const [v1] = nVp(sid, 1);
    const r = xuLy(gvcn, sid, [v1]);
    const ds = viecCua(sid);
    assert(ds.length === 1 && ds[0].measure_id === r.id && ds[0].trang_thai === 'mo' && ds[0].han === addDays(TODAY, 4) && ds[0].nhan === 'Report 1', JSON.stringify(ds));
    const it = viecToi(tvv, sid);
    assert(it.length === 1 && it[0].mine && it[0].ownerId === tvv.userId && it[0].due === addDays(TODAY, 4) && /^Trao đổi với PH · Vi phạm · Report 1 · SVYT HV/.test(it[0].tieuDe)
      && it[0].viecId === ds[0].id && it[0].urgency === 'normal' && it[0].statusLabel === 'Chưa hoàn thành', JSON.stringify(it));
    const tb = chuong(tvv);
    assert(tb.length === 1 && tb[0].n === 1 && tb[0].quaHan === 0, 'chuông TVV: ' + JSON.stringify(tb));
    assert(viecToi(gvcn, sid).length === 0 && viecToi(ql, sid).length === 0, 'GVCN / QL "Của tôi" không có việc TVV giữ');
    assert(viecToi(ql, sid, { nguoi: 'tat-ca' }).some((x: any) => x.ownerId === tvv.userId), 'QL "Của GV" thấy việc của TVV');
  }));

  await checkAsync('SVYT-QL · QL lưu xử lý (thay GVCN) cũng sinh việc; quá hạn / hạn hôm nay đúng mức', () => thu(() => {
    const tvv = tvvMoi(); const sid = moiEm(tvv); const [v1, v2] = nVp(sid, 2);
    xuLy(ql, sid, [v1]);
    assert(viecCua(sid).length === 1, 'QL lưu → 1 việc');
    conn.prepare('UPDATE viec_bao_ph SET han = ? WHERE student_id = ?').run(TODAY, sid);
    assert(viecToi(tvv, sid)[0].urgency === 'today', 'hạn hôm nay');
    conn.prepare('UPDATE viec_bao_ph SET han = ? WHERE student_id = ?').run(addDays(TODAY, -1), sid);
    assert(viecToi(tvv, sid)[0].urgency === 'overdue', 'quá hạn từ ngày (hạn + 1)');
    xuLy(gvcn, sid, [v2]);
    assert(viecCua(sid).length === 2 && viecCua(sid)[1].han === addDays(TODAY, 4), 'lần sau: việc mới, hạn riêng');
  }));

  await checkAsync('SVYT-K3 · HV không có TVV → QL chi nhánh giữ; gán TVV → việc theo TVV, hạn GIỮ; đổi TVV khác → TVV cũ mất quyền', () => thu(() => {
    const sid = moiEm(null); const [v1] = nVp(sid, 1);
    xuLy(gvcn, sid, [v1]);
    const it = viecToi(ql, sid);
    assert(it.length === 1 && it[0].mine && it[0].ownerId === ql.userId, 'QL giữ: ' + JSON.stringify(it));
    assert(chuong(ql).length === 1, 'QL nhận chuông (một dòng loại Trao đổi với PH về vi phạm)');
    const han = viecCua(sid)[0].han;
    const a = tvvMoi(); const b = tvvMoi();
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(a.userId, sid);
    assert(viecToi(a, sid).length === 1 && viecToi(ql, sid).length === 0 && viecToi(a, sid)[0].due === han, 'gán TVV A');
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(b.userId, sid);
    assert(viecToi(b, sid)[0]?.due === han && viecToi(a, sid).length === 0, 'đổi sang TVV B, hạn giữ');
    ghi(b, [viecCua(sid)[0].id], 'da_bao');
    assert(viecCua(sid)[0].trang_thai === 'xong', 'TVV mới ghi được');
    ghi(a, [viecCua(sid)[0].id], 'da_bao', { ghiChu: 'TVV cũ ghi thay' });   // CV-M2: không còn "Chưa liên hệ được"   // chủ SP 22/10: TVV cùng chi nhánh làm thay được, có lịch sử
    assert(hang('SELECT ghi_boi FROM viec_bao_ph_lan WHERE viec_id = ? ORDER BY id', viecCua(sid)[0].id).map((r) => r.ghi_boi).join() === `${b.userId},${a.userId}`, 'lịch sử ghi đúng người');
  }));

  await checkAsync('SVYT-K4 · Khai bậc → không có việc (N158: bỏ Ghi nhận)', () => thu(() => {
    const tvv = tvvMoi(); const sid = moiEm(tvv); nVp(sid, 1);
    try { xu.khaiBac(gvcn, sid, { bac: 1, thang: 'v4', ghiChu: 'Khai bậc cũ' }); } catch { /* em đã có vi phạm thì không khai được — chỉ cần không sinh việc */ }
    assert(viecCua(sid).length === 0, 'không sinh việc');
  }));

  await checkAsync('SVYT-K5 · Đề xuất: nháp chưa gửi → 0 việc; gửi (chờ QL duyệt) → 0 việc (N1 sửa 12/11); QL duyệt → việc', () => thu(() => {
    const tvv = tvvMoi(); const sid = moiEm(tvv); const [v1] = nVp(sid, 1);
    const n = xu.deXuat(gvcn, sid, { kind: 'meeting_cx', violationIds: [v1], note: 'Mời gia đình lên trao đổi về việc học' });
    assert(viecCua(sid).length === 0, 'nháp: 0 việc');
    conn.prepare("INSERT INTO attachments (owner_type, owner_id, kind, display_name, url, uploaded_by, created_at) VALUES ('discipline_measure', ?, 'link', 'bb', 'https://vd.vn/bb', ?, ?)").run(n.id, gvcn.userId, new Date().toISOString());
    xu.guiDeXuat(gvcn, n.id);
    assert(viecCua(sid).length === 0, 'chờ QL: 0 việc');
    const the = hang("SELECT id FROM yeu_cau_duyet WHERE loai = 'y_thuc' AND doi_tuong_id = ? AND trang_thai = 'cho'", n.id)[0];
    yc.duyetYeuCau(ql, the.id);
    const ds = viecCua(sid);
    assert(ds.length === 1 && ds[0].measure_id === n.id && ds[0].han === addDays(TODAY, 4) && /Meeting/.test(ds[0].nhan) && ds[0].trang_thai === 'mo', JSON.stringify(ds));
  }));

  await checkAsync('SVYT-K6 · QL từ chối / GVCN rút đề xuất chờ → không có việc TVV (N1 sửa 12/11: việc chỉ sinh khi chốt)', () => thu(() => {
    const tvv = tvvMoi();
    const de = (sid: number, v: number) => {
      const n = xu.deXuat(gvcn, sid, { kind: 'meeting_cx', violationIds: [v], note: 'Mời gia đình lên trao đổi về việc học' });
      conn.prepare("INSERT INTO attachments (owner_type, owner_id, kind, display_name, url, uploaded_by, created_at) VALUES ('discipline_measure', ?, 'link', 'bb', 'https://vd.vn/bb', ?, ?)").run(n.id, gvcn.userId, new Date().toISOString());
      xu.guiDeXuat(gvcn, n.id);
      return { id: n.id, the: hang("SELECT id FROM yeu_cau_duyet WHERE loai = 'y_thuc' AND doi_tuong_id = ? AND trang_thai = 'cho'", n.id)[0].id };
    };
    const s1 = moiEm(tvv); const a = de(s1, nVp(s1, 1)[0]);
    yc.tuChoiYeuCau(ql, a.the, 'Chưa đủ căn cứ');
    assert(viecCua(s1).length === 0 && viecToi(tvv, s1).length === 0, 'từ chối: không việc');
    const s2 = moiEm(tvv); const b = de(s2, nVp(s2, 1)[0]);
    yc.rutYeuCau(gvcn, b.the);
    assert(viecCua(s2).length === 0, 'rút: không việc');
  }));

  await checkAsync('SVYT-K6b · thu hồi được duyệt: chưa xong → "Đã bỏ · Xử lý đã thu hồi" + lý do; đã báo → giữ + nhãn (PR-TB2: không chuông); huỷ thu hồi → mở lại', () => thu(() => {
    const tvv = tvvMoi(); const sid = moiEm(tvv); const [v1, v2] = nVp(sid, 2);
    const r1 = xuLy(gvcn, sid, [v1]);
    const [vA] = viecCua(sid);
    ghi(tvv, [vA.id], 'da_bao', { ghiChu: 'Đã gọi mẹ HV' });
    const r2 = xuLy(gvcn, sid, [v2]);
    const vB = viecCua(sid).find((x: any) => x.measure_id === r2.id);
    xinThuHoiCho(conn, gvcn, r2.id, 'Bấm nhầm HV');
    assert(viecCua(sid).find((x: any) => x.id === vB.id).trang_thai === 'mo', 'GVCN mới gửi, QL chưa duyệt: việc giữ');
    yc.duyetYeuCau(ql, hang("SELECT id FROM yeu_cau_duyet WHERE loai = 'thu_hoi_y_thuc' AND doi_tuong_id = ? AND trang_thai = 'cho'", r2.id)[0].id);
    const b = viecCua(sid).find((x: any) => x.id === vB.id);
    assert(b.trang_thai === 'bo' && b.bo_ly_do === 'system_thu_hoi' && b.bo_ly_do_chu === 'Bấm nhầm HV', JSON.stringify(b));
    /* YT-BAO-PH ([XM 1] chủ SP 11/11): QL tắt "Nhờ TVV báo lại PH" → như cũ (giữ + nhãn + chuông để biết); bật (mặc định) — xem prYtBaoPh. */
    xu.thuHoiXuLy(ql, r1.id, { lyDo: 'Ghi nhầm', baoLai: false });
    const a = bp.xemViecBaoPh(tvv, vA.id);
    assert(a.trangThai === 'xong' && a.xuLy === 'thu_hoi' && a.nhanXuLy === 'Xử lý đã thu hồi' && a.lan.length === 1 && a.coTheGhi === false, JSON.stringify(a));
    assert(hang("SELECT 1 FROM notifications WHERE user_id = ? AND dedup_key = ?", tvv.userId, `bao-ph-dong:${vA.id}`).length === 0, 'PR-TB2: không chuông (nhật ký)');
    assert(ma(() => ghi(tvv, [vA.id], 'chua_lien_he')) === 400, 'xử lý đã thu hồi → chỉ xem');
    /* QL huỷ quyết định thu hồi r2 trong ngày → việc B mở lại, hạn giữ. */
    xu.huyThuHoiYThuc(ql, r2.id);
    const b2 = viecCua(sid).find((x: any) => x.id === vB.id);
    assert(b2.trang_thai === 'mo' && b2.bo_ly_do === null && b2.han === vB.han, JSON.stringify(b2));
  }));

  await checkAsync('SVYT-K7 · HV Tạm dừng → việc ẩn (không quá hạn); quay lại → hiện, hạn = ngày quay lại + 4', () => thu(() => {
    const tvv = tvvMoi(); const sid = moiEm(tvv); const [v1] = nVp(sid, 1);
    xuLy(gvcn, sid, [v1]);
    conn.prepare("UPDATE students SET status = 'inactive' WHERE id = ?").run(sid);
    assert(viecToi(tvv, sid).length === 0, 'ẩn khi Tạm dừng');
    const now = new Date().toISOString();
    conn.prepare("INSERT INTO journey_events (student_id, event_type, event_date, title, created_at) VALUES (?, 'pause', ?, 'Tạm dừng', ?)").run(sid, TODAY, now);
    conn.prepare("INSERT INTO journey_events (student_id, event_type, event_date, title, created_at) VALUES (?, 'resume', ?, 'Quay lại', ?)").run(sid, addDays(TODAY, 3), now);
    conn.prepare("UPDATE students SET status = 'active' WHERE id = ?").run(sid);
    assert(viecToi(tvv, sid)[0]?.due === addDays(TODAY, 7), 'hạn mới ' + viecToi(tvv, sid)[0]?.due);
  }));

  await checkAsync('SVYT-K8 · CV-M2: "Chưa liên hệ được" không ghi mới; "Đã báo PH" → xong; mở lại → mở, hạn giữ; mỗi lần một dòng + nhật ký', () => thu(() => {
    const tvv = tvvMoi(); const sid = moiEm(tvv); const [v1] = nVp(sid, 1);
    xuLy(gvcn, sid, [v1]);
    const [v] = viecCua(sid);
    /* CV-M2 (N100): không ghi mới "Chưa liên hệ được" (ghi vào Kết quả, việc vẫn mở); Hoàn thành → xong; bấm lại → mở lại, hạn giữ, không đếm lần. */
    assert(ma(() => ghi(tvv, [v.id], 'chua_lien_he', { ghiChu: 'Không nghe máy' })) === 400, 'vẫn ghi mới được "Chưa liên hệ được"');
    ghi(tvv, [v.id], 'da_bao', { ngay: addDays(TODAY, -1) });
    let x = viecCua(sid)[0];
    assert(x.trang_thai === 'xong' && viecToi(tvv, sid).length === 0, 'xong, hết khỏi việc của tôi');
    bp.moLaiBaoPh(tvv, v.id);
    x = viecCua(sid)[0];
    assert(x.trang_thai === 'mo' && x.han === v.han && viecToi(tvv, sid)[0].statusLabel === 'Chưa hoàn thành', 'mở lại: hạn giữ, không đếm lần');
    ghi(tvv, [v.id], 'da_bao');
    const lan = hang('SELECT * FROM viec_bao_ph_lan WHERE viec_id = ? ORDER BY id', v.id);
    assert(viecCua(sid)[0].trang_thai === 'xong' && lan.length === 2 && lan[1].ngay === TODAY && lan[0].ngay === addDays(TODAY, -1) && lan[0].ghi_boi === tvv.userId, JSON.stringify(lan));
    assert(hang("SELECT 1 FROM audit_logs WHERE action = 'discipline.bao_ph' AND actor_user_id = ?", tvv.userId).length === 2, 'nhật ký 2 lần');
    assert(ma(() => ghi(tvv, [v.id], 'da_bao', { ngay: addDays(TODAY, 1) })) === 400, 'ngày sau hôm nay');
    assert(ma(() => ghi(tvv, [v.id], 'khac')) === 400, 'kết quả lạ');
    assert(ma(() => ghi(tvv, [v.id], 'da_bao', { ghiChu: '  ' })) === 400 && ma(() => ghi(tvv, [v.id], 'chua_lien_he', { ghiChu: null })) === 400, 'Y-THUC-V2: thiếu Nội dung → 400');
    assert(ma(() => ghi(tvv, [v.id], 'da_bao', { ngay: '31/12' })) === 400, 'ngày sai dạng');
  }));

  await checkAsync('SVYT-K9 · GVCN / GVBM / TVV chi nhánh khác ghi → 403 (CX N52 làm thay được); TVV cùng chi nhánh làm thay được (không thành việc của mình); QL chi nhánh ghi được; bỏ việc: lý do sẵn có, "Khác" bắt chữ, đã bỏ thì không ghi', () => thu(() => {
    const tvv = tvvMoi(); const khac = tvvMoi(); const sid = moiEm(tvv); const [v1] = nVp(sid, 1);
    xuLy(gvcn, sid, [v1]);
    const [v] = viecCua(sid);
    assert(ma(() => ghi(gvcn, [v.id], 'da_bao')) === 403 && ma(() => ghi(gvbm, [v.id], 'da_bao')) === 403, 'GV / GVCN 403');
    const tvvCp = loadPrincipal(accounts.createAccount(P.admin, { email: `svyt.cp${dem}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-svyt', fullName: `TVV CP SVYT ${dem}`, roles: [{ role: 'consultant', branches: ['CP'] }] }).userId);
    const cx = loadPrincipal(accounts.createAccount(P.admin, { email: `svyt.cx${dem}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-svyt', fullName: `CX SVYT ${dem}`, roles: [{ role: 'cx', branches: [] }] }).userId);
    assert(ma(() => ghi(tvvCp, [v.id], 'da_bao')) === 403, 'TVV chi nhánh khác 403');
    /* N52 (chủ SP 18/11): CX làm thay được như QL (không ghi thật ở đây — việc còn dùng ở dưới), không thành việc của CX. */
    assert(bp.xemViecBaoPh(cx, v.id).coTheGhi === true && viecToi(cx, sid).length === 0, 'CX (N52): làm thay được, không phải việc của mình');
    assert(bp.xemViecBaoPh(khac, v.id).coTheGhi === true, 'TVV cùng chi nhánh: làm thay được');
    assert(viecToi(khac, sid).length === 0, 'TVV cùng chi nhánh: không phải việc của mình');
    assert(ma(() => bp.boViecBaoPh(gvcn, v.id, { lyDo: 'not_needed' })) === 403, 'GVCN không bỏ được');
    assert(ma(() => ghi(P.cpManager, [v.id], 'da_bao')) === 403, 'QL chi nhánh khác 403');
    assert(ma(() => bp.boViecBaoPh(tvv, v.id, { lyDo: 'xyz' })) === 400 && ma(() => bp.boViecBaoPh(tvv, v.id, { lyDo: 'other' })) === 400, 'lý do');
    const x = bp.boViecBaoPh(tvv, v.id, { lyDo: 'other', lyDoKhac: 'Gia đình đổi số, không liên hệ được' });
    assert(x.trangThai === 'bo' && x.bo?.chu === 'Gia đình đổi số, không liên hệ được' && x.coTheGhi === true, JSON.stringify(x));   // RKC-3a: việc đã bỏ vẫn ghi được
    assert(ma(() => bp.boViecBaoPh(tvv, v.id, { lyDo: 'not_needed' })) === 400, 'đã bỏ: không bỏ lần nữa');
    ghi(tvv, [v.id], 'da_bao');   // RKC-3a: việc đã bỏ ghi lần liên hệ được → xong
    const s2 = moiEm(tvv); xuLy(gvcn, s2, [nVp(s2, 1)[0]]);
    ghi(ql, [viecCua(s2)[0].id], 'da_bao');
    assert(viecCua(s2)[0].trang_thai === 'xong', 'QL chi nhánh ghi thay');
    assert(ma(() => bp.xemViecBaoPh(P.cpManager, v.id)) === 403, 'xem ngoài phạm vi');
  }));

  await checkAsync('SVYT-K10 · hai lần xử lý cùng HV → hai việc; một lần ghi cho cả hai → hai dòng lịch sử (một giao dịch, lỗi một việc → lui cả)', () => thu(() => {
    const tvv = tvvMoi(); const sid = moiEm(tvv); const [v1, v2] = nVp(sid, 2);
    xuLy(gvcn, sid, [v1]); xuLy(gvcn, sid, [v2]);
    const ds = viecCua(sid);
    assert(ds.length === 2 && ds[0].nhan === 'Report 1' && ds[1].nhan === 'Report 2', JSON.stringify(ds));
    const kq = ghi(tvv, ds.map((x: any) => x.id), 'da_bao', { ghiChu: 'Báo chung một cuộc gọi' });
    assert(kq.viec.length === 2 && hang('SELECT 1 FROM viec_bao_ph_lan WHERE viec_id IN (?,?)', ds[0].id, ds[1].id).length === 2, 'hai dòng');
    const s2 = moiEm(tvvMoi()); xuLy(gvcn, s2, [nVp(s2, 1)[0]]);
    bp.boViecBaoPh(P.mbManager, viecCua(s2)[0].id, { lyDo: 'not_needed' });
    const s3 = moiEm(tvv); xuLy(gvcn, s3, [nVp(s3, 1)[0]]);
    /* RKC-3a: việc đã bỏ ghi được — lỗi một việc thử bằng việc không tồn tại. */
    assert(ma(() => ghi(tvv, [viecCua(s3)[0].id, 999999], 'da_bao')) === 404, 'một việc không tồn tại → 404');
    assert(viecCua(s3)[0].trang_thai === 'mo' && hang('SELECT 1 FROM viec_bao_ph_lan WHERE viec_id = ?', viecCua(s3)[0].id).length === 0, 'lui cả lần ghi');
  }));

  await checkAsync('SVYT-K11 · chuông Trao đổi với PH (CHUONG-V2, từ `/my-work`): MỘT dòng loại mỗi người · quá hạn đếm · đổi TVV → sang người mới · HV Tạm dừng → không đếm · ghi xong → hết', () => thu(() => {
    const tvv = tvvMoi(); const moi = tvvMoi(); const sid = moiEm(tvv); const [v1] = nVp(sid, 1);
    xuLy(gvcn, sid, [v1]);
    const [v] = viecCua(sid);
    conn.prepare('UPDATE viec_bao_ph SET han = ? WHERE id = ?').run(addDays(TODAY, -2), v.id);
    const tb = chuong(tvv);
    assert(tb.length === 1 && tb[0].n === 1 && tb[0].quaHan === 1, 'quá hạn 1 dòng: ' + JSON.stringify(tb));
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(moi.userId, sid);
    assert(chuong(moi).length === 1 && chuong(moi)[0].quaHan === 1, 'TVV mới có chuông');
    assert(chuong(tvv).length === 0, 'TVV cũ hết dòng');
    conn.prepare("UPDATE students SET status = 'inactive' WHERE id = ?").run(sid);
    assert(chuong(moi).length === 0, 'HV Tạm dừng: không đếm');
    conn.prepare("UPDATE students SET status = 'active' WHERE id = ?").run(sid);
    assert(chuong(moi).length === 1, 'quay lại: chuông lại');
    const s2 = moiEm(moi); xuLy(gvcn, s2, [nVp(s2, 1)[0]]);
    const gop = chuong(moi);
    assert(gop.length === 1 && gop[0].n >= 1 && gop[0].quaHan === 1, 'hai việc → MỘT dòng loại: ' + JSON.stringify(gop));
    ghi(moi, [v.id], 'da_bao');
    assert(chuong(moi).length === 1 && chuong(moi)[0].quaHan === 0, 'còn một việc: hết quá hạn');
    ghi(moi, [viecCua(s2)[0].id], 'da_bao');
    assert(chuong(moi).length === 0, 'ghi xong hết → hết');
  }));

  await checkAsync('SVYT-K13 · QL từ chối chỉ đóng việc khi đề xuất thật sự vừa bị từ chối; tên bậc đọc từ lần xử lý (loại đổi → tên theo)', () => thu(() => {
    const tvv = tvvMoi(); const sid = moiEm(tvv); const [v1] = nVp(sid, 1);
    const n = xu.deXuat(gvcn, sid, { kind: 'meeting_cx', violationIds: [v1], note: 'Mời gia đình lên trao đổi về việc học' });
    conn.prepare("INSERT INTO attachments (owner_type, owner_id, kind, display_name, url, uploaded_by, created_at) VALUES ('discipline_measure', ?, 'link', 'bb', 'https://vd.vn/bb', ?, ?)").run(n.id, gvcn.userId, new Date().toISOString());
    xu.guiDeXuat(gvcn, n.id);
    const the = hang("SELECT id FROM yeu_cau_duyet WHERE loai = 'y_thuc' AND doi_tuong_id = ? AND trang_thai = 'cho'", n.id)[0].id;
    const ld = loaiYc.DINH_NGHIA_LOAI.find((x: any) => x.loai === 'y_thuc');
    xu.chotDeXuatYThuc(n.id, TODAY, ql.userId);   // đã được duyệt ở đường khác (sinh việc TVV — N1 sửa 12/11)
    ld.khiTuChoi(ql, { id: the, doi_tuong_id: n.id, hoc_vien_id: sid }, 'Muộn');
    assert(viecCua(sid)[0].trang_thai === 'mo', 'lần xử lý không còn chờ → việc giữ');
    conn.prepare("UPDATE discipline_measures SET kind = 'suspension' WHERE id = ?").run(n.id);
    assert(viecToi(tvv, sid)[0].tieuDe.startsWith(`Trao đổi với PH · Vi phạm · ${d.nhanLoaiXuLy('suspension')} ·`) && bp.xemViecBaoPh(tvv, viecCua(sid)[0].id).nhan === d.nhanLoaiXuLy('suspension'), 'tên theo loại mới');
  }));

  await checkAsync('SVYT-K12 · xử lý lô 3 HV → 3 việc (mỗi HV một việc, đúng người giữ)', () => thu(() => {
    const tvv = tvvMoi();
    const ems = [moiEm(tvv), moiEm(tvv), moiEm(null)];
    for (const sid of ems) nVp(sid, 3);
    const kq = lo.loXuLy(gvcn, classId(LOP), { em: ems.map((studentId) => ({ studentId })), performedOn: TODAY, performerName: 'Cô Thu', note: 'Đã gửi report cho gia đình qua Zalo' });
    assert(kq.em.every((x: any) => x.ok), JSON.stringify(kq.em));
    assert(ems.every((sid) => viecCua(sid).length === 1), 'mỗi HV một việc');
    assert(viecToi(tvv, ems[0]).length === 1 && viecToi(tvv, ems[1]).length === 1 && viecToi(ql, ems[2]).length === 1, 'người giữ');
  }));

  // ---------------------------------------------------------------- HAN-BAO-PH (chủ SP 03/11, 17.1–17.3) + X04 + X05
  check('HAN-1 · hạn chọn thắng mặc định và KHÔNG trượt theo Tạm dừng; meeting CX nhận hạn chọn, việc không hạn đặt hạn được (GV-1)', () => {
    assert(d.hanBaoPhHieuLuc('2026-09-18', 'vi_pham', [{ tu: '2026-09-15', den: '2026-09-25' }], '2026-09-20') === '2026-09-20', 'chọn thắng Quay lại');
    assert(d.hanBaoPhHieuLuc('2026-09-18', 'vi_pham', [], null) === '2026-09-18', 'null = mặc định');
    assert(d.hanPhoiHop('cx_meeting_family', '2026-09-14T03:00:00Z', '2026-09-30') === '2026-09-30' && d.hanPhoiHop('cx_meeting_family', '2026-09-14T03:00:00Z') === '2026-09-18', 'meeting (PR-B: 5 ngày tính cả ngày đầu)');
    /* N91 (chủ SP 30/11): việc SOS không hạn trong cấu hình → 5 ngày từ lúc lên SOS; nguồn Trao đổi với PH về kết quả Test lớp thường vẫn không hạn, đặt hạn được (GV-1). */
    assert(d.hanPhoiHop('talk_family', '2026-09-14T03:00:00Z') === '2026-09-18' && d.hanPhoiHop('bao_ph_tvv', '2026-09-14T03:00:00Z') === null
      && d.hanPhoiHop('bao_ph_tvv', '2026-09-14T03:00:00Z', '2026-09-30') === '2026-09-30', 'việc SOS 5 ngày (N91); Trao đổi với PH về kết quả Test không hạn, đặt hạn được (GV-1, sửa N34 ②)');
  });

  const suaHan = (p: any, id: number, han: string | null, hanCu: string | null) => bp.suaHanBaoPh(p, id, { han, hanCu });
  await checkAsync('HAN-2 · TVV / GVCN / QL sửa hạn (GVCN vẫn không ghi kết quả); GVBM, QL chi nhánh khác 403; dùng ĐÚNG ngày chọn ở mọi nơi; về mặc định; ngày đã qua = quá hạn; hanCu cũ → 409; lịch sử', () => thu(() => {
    const tvv = tvvMoi(); const sid = moiEm(tvv); const [v1] = nVp(sid, 1);
    xuLy(gvcn, sid, [v1]);
    const [v] = viecCua(sid);
    const chon = addDays(TODAY, 9);
    let x = suaHan(tvv, v.id, chon, null);
    assert(x.han === chon && x.hanChon === chon && x.hanMacDinh === addDays(TODAY, 4) && x.lichSuHan.length === 1 && x.lichSuHan[0].cu === addDays(TODAY, 4) && x.lichSuHan[0].moi === chon, JSON.stringify(x));
    assert(viecToi(tvv, sid)[0].due === chon, 'Công việc cùng hạn');
    const lop: any = board.bangYThucLop(gvcn, classId(LOP));
    const hangEm = [...Object.values(lop.nhom).flat(), ...lop.choBaoPh].find((h: any) => h.studentId === sid) as any;
    assert(hangEm?.baoPh?.han === chon, 'tab lớp cùng hạn ' + JSON.stringify(hangEm?.baoPh));
    assert(bp.xemViecBaoPh(gvcn, v.id).coTheSuaHan === true && bp.xemViecBaoPh(gvcn, v.id).coTheGhi === false && ma(() => ghi(gvcn, [v.id], 'da_bao')) === 403, 'GVCN sửa hạn, không ghi');
    assert(ma(() => suaHan(gvbm, v.id, TODAY, chon)) === 403 && ma(() => suaHan(P.cpManager, v.id, TODAY, chon)) === 403, 'GVBM / QL chi nhánh khác 403');
    assert(ma(() => suaHan(gvcn, v.id, TODAY, null)) === 409, 'hanCu cũ → 409');
    assert(ma(() => bp.suaHanBaoPh(tvv, v.id, { han: TODAY })) === 400 && ma(() => suaHan(tvv, v.id, '31/12', chon)) === 400, 'thiếu hanCu / ngày sai');
    x = suaHan(gvcn, v.id, addDays(TODAY, -1), chon);
    assert(x.quaHan && viecToi(tvv, sid)[0].urgency === 'overdue', 'ngày đã qua → quá hạn');
    x = suaHan(ql, v.id, null, addDays(TODAY, -1));
    assert(x.hanChon === null && x.han === addDays(TODAY, 4) && x.lichSuHan.length === 3 && x.lichSuHan[2].macDinh, 'về mặc định');
    assert(suaHan(ql, v.id, null, null).lichSuHan.length === 3, 'không đổi → không thêm lịch sử');
    assert(hang("SELECT 1 FROM audit_logs WHERE action = 'discipline.bao_ph_han' AND entity_id = ?", v.measure_id).length === 3, 'nhật ký');
  }));

  await checkAsync('HAN-3 · hạn đã chọn không trượt khi Tạm dừng → Quay lại; việc xong sửa hạn được, không mở lại (SVX)', () => thu(() => {
    const tvv = tvvMoi(); const sid = moiEm(tvv); const [v1] = nVp(sid, 1);
    xuLy(gvcn, sid, [v1]);
    const [v] = viecCua(sid);
    const chon = addDays(TODAY, 2);
    suaHan(tvv, v.id, chon, null);
    const now = new Date().toISOString();
    conn.prepare("INSERT INTO journey_events (student_id, event_type, event_date, title, created_at) VALUES (?, 'pause', ?, 'Tạm dừng', ?)").run(sid, TODAY, now);
    conn.prepare("INSERT INTO journey_events (student_id, event_type, event_date, title, created_at) VALUES (?, 'resume', ?, 'Quay lại', ?)").run(sid, addDays(TODAY, 3), now);
    assert(viecToi(tvv, sid)[0]?.due === chon && bp.xemViecBaoPh(tvv, v.id).han === chon, 'giữ đúng ngày chọn');
    ghi(tvv, [v.id], 'da_bao');
    /* SVX (chủ SP 09/12 chiều): việc đã xong sửa hạn như lúc đang làm — việc vẫn xong (không mở lại). */
    assert(bp.xemViecBaoPh(tvv, v.id).coTheSuaHan === true && ma(() => suaHan(tvv, v.id, TODAY, chon)) === null && viecCua(sid)[0].trang_thai === 'xong', 'xong: sửa được hạn, không mở lại');
  }));

  await checkAsync('HAN-4 (17.3) · Tổng quan TVV "đúng hạn" so với hạn hiệu lực — báo sau hạn mặc định nhưng trước hạn chọn = đúng hạn', () => thu(async () => {
    const tq: any = await import('../worklist/tongQuanV5.ts');
    const tvv = tvvMoi(); const sid = moiEm(tvv); const [v1] = nVp(sid, 1);
    xuLy(gvcn, sid, [v1]);
    const [v] = viecCua(sid);
    const ky = d.khoangMacDinh(TODAY);
    conn.prepare('UPDATE viec_bao_ph SET han = ?, tao_luc = ? WHERE id = ?').run(addDays(TODAY, -2), `${ky.tu}T03:00:00Z`, v.id);
    ghi(tvv, [v.id], 'da_bao');
    assert(tq.tongQuanTvv(tvv).baoPh.dung === 0 && tq.tongQuanTvv(tvv).baoPh.treXong === 1, 'theo mặc định: trễ');
    conn.prepare('UPDATE viec_bao_ph SET han_chon = ? WHERE id = ?').run(TODAY, v.id);   // đã chọn trước khi báo (việc nay đã xong)
    assert(tq.tongQuanTvv(tvv).baoPh.dung === 1 && tq.tongQuanTvv(tvv).baoPh.treXong === 0, 'theo hạn chọn: đúng hạn');
  }));

  await checkAsync('HAN-X04 · gửi lại CÙNG khoá (mất phản hồi) không ghi đôi; khoá khác = lần liên hệ mới', () => thu(() => {
    const tvv = tvvMoi(); const sid = moiEm(tvv); const [v1] = nVp(sid, 1);
    xuLy(gvcn, sid, [v1]);
    const [v] = viecCua(sid);
    ghi(tvv, [v.id], 'da_bao', { khoa: 'k-1' });   // CV-M2: không còn "Chưa liên hệ được"
    const lai = ghi(tvv, [v.id], 'da_bao', { khoa: 'k-1' });
    assert(hang('SELECT 1 FROM viec_bao_ph_lan WHERE viec_id = ?', v.id).length === 1 && lai.viec[0].lan.length === 1, 'một lần');
    ghi(tvv, [v.id], 'da_bao', { khoa: 'k-2' });
    assert(hang('SELECT 1 FROM viec_bao_ph_lan WHERE viec_id = ?', v.id).length === 2, 'hai lần thật');
    assert(ma(() => ghi(gvbm, [v.id], 'da_bao', { khoa: 'k-2' })) === 403, 'khoá trùng vẫn kiểm quyền');
  }));

  await checkAsync('HAN-X05 · QL chi nhánh chỉ thấy việc HV chi nhánh mình (lọc trong câu); QL chi nhánh khác không thấy', () => thu(() => {
    const sid = moiEm(null); const [v1] = nVp(sid, 1);
    xuLy(gvcn, sid, [v1]);
    assert(viecToi(ql, sid).length === 1 && viecToi(P.cpManager, sid).length === 0, 'theo chi nhánh');
  }));

  await checkAsync('HAN-5 (17.2) · Meeting CX/GĐCN: GVCN / QL sửa hạn (mặc định +4), không còn dòng GVCN ở Công việc (PR-B); GVBM 403; việc không hạn đặt hạn được (GV-1)', () => thu(async () => {
    const ph: any = await import('../yThuc/phoiHop.ts');
    const a = conn.prepare(`SELECT a.id, a.student_id FROM assessment_attempts a JOIN enrollments e ON e.student_id = a.student_id AND e.status = 'active'
      JOIN classes c ON c.id = e.class_id JOIN students s ON s.id = a.student_id AND s.status = 'active'
      WHERE c.code = ? AND COALESCE(a.kind, 'mock') = 'mock' AND a.status != 'cancelled'
        AND NOT EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = a.id AND x.kind IN ('cx_meeting_family', 'talk_family')) LIMIT 1`).get(LOP) as any;
    assert(a, 'có lượt Mock ở lớp thử');
    const them = (kind: string) => Number(conn.prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, preset, status, created_at) VALUES (?,?,?,1,'pending',?)`)
      .run(a.id, a.student_id, kind, `${TODAY}T03:00:00Z`).lastInsertRowid);
    const m = them('cx_meeting_family'); const tf = them('talk_family');
    const QUA = addDays(TODAY, -3);   // N81: quá hạn ≤ 30 ngày (> 30 thì thôi hiện)
    const x = ph.suaHanPhoiHop(gvcn, m, { han: QUA, hanCu: null });
    assert(x.han === QUA && x.hanChon === QUA && x.hanMacDinh === addDays(TODAY, 4) && x.quaHan, JSON.stringify(x));
    xoaNho();
    const dong = ((myWork(gvcn, {}) as any).items as any[]).find((i) => i.group === 'phoi_hop_sos' && i.key === `phoi_hop_sos:${classId(LOP)}:cx_meeting_family`);   // PHOI-HOP-V2: dòng lớp × việc
    /* Tuyến quá hạn PR-B: Meeting CX/GĐCN không còn dòng "Xác nhận" của GVCN — hạn chọn đi theo hai phần Meeting / hồ sơ. */
    assert(!dong, 'Meeting CX không là việc GVCN ' + dong?.due);
    assert(ma(() => ph.suaHanPhoiHop(gvbm, m, { han: TODAY, hanCu: QUA })) === 403, 'GVBM 403');
    assert(ph.suaHanPhoiHop(gvcn, tf, { han: TODAY, hanCu: null }).han === TODAY, 'việc không hạn đặt hạn được (GV-1, sửa N34 ②)');
    assert(ma(() => ph.suaHanPhoiHop(ql, m, { han: TODAY, hanCu: null })) === 409, '409');
    assert(bp.lichSuHan('phoi_hop', m).length === 1, 'lịch sử');
  }));

  await checkAsync('HAN-6 · trần câu SQL sửa hạn (Trao đổi với PH, Meeting CX); bối cảnh panel tách vi phạm + ghi chú GVCN', () => thu(async () => {
    const { TRAN_GHI_LO } = await import('./tocDoDuong.ts');
    const { soCauSql } = await import('../platform/nguCanhRequest.ts');
    const ph: any = await import('../yThuc/phoiHop.ts');
    const tvv = tvvMoi(); const sid = moiEm(tvv); const ids = nVp(sid, 2);
    xuLy(gvcn, sid, ids);
    const [v] = viecCua(sid);
    xoaNho(); let s0 = soCauSql(); const x = bp.suaHanBaoPh(tvv, v.id, { han: addDays(TODAY, 8), hanCu: null }); const n1 = soCauSql() - s0;
    console.log(`    suaHanBaoPh: ${n1} câu`);
    assert(n1 <= TRAN_GHI_LO.suaHanBaoPh, `${n1} > ${TRAN_GHI_LO.suaHanBaoPh}`);
    assert(x.boiCanh.viPham.length === 2 && x.boiCanh.viPham.every((r: any) => r.ngay && r.ten) && x.boiCanh.ghiChu === 'Đã gọi điện và gửi report cho gia đình', JSON.stringify(x.boiCanh));
    const a = conn.prepare(`SELECT a.id, a.student_id FROM assessment_attempts a JOIN enrollments e ON e.student_id = a.student_id AND e.status = 'active'
      JOIN classes c ON c.id = e.class_id WHERE c.code = ? AND COALESCE(a.kind, 'mock') = 'mock' AND a.status != 'cancelled'
        AND NOT EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = a.id AND x.kind = 'cx_meeting_student') LIMIT 1`).get(LOP) as any;
    const m = Number(conn.prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, preset, status, created_at) VALUES (?,?,'cx_meeting_student',1,'pending',?)`)
      .run(a.id, a.student_id, `${TODAY}T03:00:00Z`).lastInsertRowid);
    xoaNho(); s0 = soCauSql(); ph.suaHanPhoiHop(gvcn, m, { han: addDays(TODAY, 9), hanCu: null }); const n2 = soCauSql() - s0;
    console.log(`    suaHanPhoiHop: ${n2} câu`);
    assert(n2 <= TRAN_GHI_LO.suaHanPhoiHop, `${n2} > ${TRAN_GHI_LO.suaHanPhoiHop}`);
  }));

  await checkAsync('SVYT-CU · lần xử lý lưu TRƯỚC khi bật (không qua đường lưu) không có việc; xoá học viên xoá cả việc + lịch sử', () => thu(async () => {
    const tvv = tvvMoi(); const sid = moiEm(tvv); const [v1] = nVp(sid, 1);
    xuLy(gvcn, sid, [v1]);
    conn.prepare('DELETE FROM viec_bao_ph_lan').run();
    const n = hang('SELECT COUNT(*) AS n FROM discipline_measures WHERE student_id = ?', sid)[0].n;
    assert(n === 1 && viecCua(sid).length === 1, 'chỉ lần lưu qua đường mới');
    ghi(tvv, [viecCua(sid)[0].id], 'da_bao');
    const xoaHV: any = await import('../students/xoaHocVien.ts');
    for (const q of xoaHV.CAU_XOA_HOC_VIEN) if (!q.sql.startsWith('SELECT')) conn.prepare(q.sql).run(sid);
    assert(viecCua(sid).length === 0 && hang('SELECT 1 FROM viec_bao_ph_lan l JOIN viec_bao_ph v ON v.id = l.viec_id WHERE v.student_id = ?', sid).length === 0, 'đã xoá');
  }));
}
