/**
 * PHÉP KIỂM PR-OV7a — Sửa sau khi lưu (1/2): Bàn giao · Ý thức · Phối hợp / Trao đổi với PH · Mini Test · rút / sửa đề xuất đang chờ · sửa trả lời Xin ý kiến.
 * Mỗi nhóm: lưu → sửa → lưu lại đúng giá trị mới, nhật ký trước → sau, quyền (người lưu + QL được, người khác 403), giới hạn, hệ quả đếm lại, không chuông trùng.
 * Mọi nhóm chạy trong giao dịch cuộn lại (`thu`) — không để lại dữ liệu cho phép kiểm khác.
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrOv7aTests(t: YThucTestKit) {
  const { checkAsync, assert, assertThrows, conn, TODAY, P, addDays, classId } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { soCauSql } = await import('../platform/nguCanhRequest.ts');
  const { TRAN_GHI_LO } = await import('./tocDoDuong.ts');
  console.log('\nPR-OV7a · Sửa sau khi lưu (1/2)');

  const thu = async (fn: () => void | Promise<void>) => { conn.exec('BEGIN IMMEDIATE'); try { await fn(); } finally { conn.exec('ROLLBACK'); } };
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const maLoi = (fn: () => unknown): number | string => { try { fn(); return 'không ném'; } catch (e: any) { return e?.status ?? String(e?.message ?? e); } };
  const nhatKy = (action: string, entityId: number) => all('SELECT before_json, after_json FROM audit_logs WHERE action = ? AND entity_id = ? ORDER BY id', action, entityId);
  const demChuong = (userId: number, kieu?: string) => get(`SELECT COUNT(*) n FROM notifications WHERE user_id = ?${kieu ? ' AND kind = ?' : ''}`, ...(kieu ? [userId, kieu] : [userId])).n as number;

  const intake: any = await import('../classes/intake.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  let seq = 0;
  /** Em mới ở lớp `lop` (có lộ trình) — như `moiEm` của prLuiA1. */
  const moiEm = (lop = 'MB FT 101'): number => {
    seq += 1;
    const ten = `OV7a ${seq} ${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: classId(lop), rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `ov7a-${ten}` } as any);
    const st = get('SELECT id FROM students WHERE full_name = ?', ten);
    const cy = get("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", st.id);
    boLichTuTao(conn, cy.id);
    return st.id as number;
  };
  const gvcn = P.coreTeacher;
  const gvbm = P.subjectTeacher;

  // ==================================================================== 1 · BÀN GIAO
  const bg: any = await import('../classes/banGiao.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const week: any = await import('../platform/week.ts');
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const TUAN = d.tuanChonDuoc(TODAY) as string[];
  const GV = all(`SELECT DISTINCT ur.user_id FROM user_roles ur JOIN roles r ON r.id = ur.role_id
     WHERE r.key = 'teacher' AND ur.status = 'active' AND ur.branch_id = ? ORDER BY ur.user_id LIMIT 4`, MB).map((r) => loadPrincipal(r.user_id));
  const dungBanGiao = () => {
    const lop = (kind: string, tuanHienTai: number) => {
      seq += 1;
      const bat = d.mondayOfDate(addDays(TODAY, -7 * (tuanHienTai - 1)));
      return intake.createClass(P.admin, { code: `MB-OV7A${seq}`, branchId: MB, kind, isFastTrack: false, route: null, startDate: bat, startPeriodId: week.ensurePeriod(bat).id }).id as number;
    };
    const nguon = lop('FOU', 8); const dich = lop('BE', 1);
    const gan = (l: number, u: number, skill: string | null, core: boolean) => conn.prepare(
      `INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?, '2026-01-01', 'active', ?)`,
    ).run(u, l, skill, core ? 1 : 0, new Date().toISOString());
    gan(nguon, GV[0].userId, null, true); gan(nguon, GV[1].userId, 'listening', false); gan(nguon, GV[2].userId, 'reading', false); gan(dich, GV[3].userId, null, true);
    const now = new Date().toISOString();
    seq += 1;
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`)
      .run(`PISA-OV7A${seq}`, `Hoc vien OV7A${seq}`, `hoc vien ov7a${seq}`, MB, now).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, nguon, TODAY, now);
    conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, started_at, status, created_at) VALUES (?, 1, NULL, 'FOU', ?, 'active', ?)`).run(sid, TODAY, now);
    const r = lenh.raLenh(P.mbManager, { lopNguonId: nguon, boiCanh: 'cuoi-khoa', tuanChung: null, dongs: [{ studentId: sid, huong: 'len_lop', toClassId: dich, tuan: TUAN[0] }] });
    assert(r.ok.length === 1, JSON.stringify(r.failed));
    const l = get('SELECT * FROM lenh_chuyen_lop WHERE student_id = ? ORDER BY id DESC LIMIT 1', sid);
    return { nguon, dich, sid, l, gvcnBg: loadPrincipal(GV[0].userId), gvbmL: loadPrincipal(GV[1].userId), gvbmR: loadPrincipal(GV[2].userId), gvDich: loadPrincipal(GV[3].userId) };
  };

  await checkAsync('OV7a-1a · Bàn giao: sau "Xác nhận bàn giao" GVBM vẫn sửa câu môn mình, GVCN sửa nhận xét chung → chụp lại tự điền, Hành trình đổi khoá, không chuông trùng, việc không mở lại', () => thu(() => {
    const x = dungBanGiao();
    bg.ghiMon(x.gvbmL, x.l.id, 'listening', 'Nghe ý chính tốt.');
    bg.xacNhanBanGiao(x.gvcnBg, x.l.id, 'HV chăm, ngại nói trước lớp. Mẹ theo sát.');
    const truoc = get('SELECT * FROM lenh_chuyen_lop WHERE id = ?', x.l.id);
    assert(JSON.parse(truoc.tu_dien).gvbmChuaBanGiao.includes(d.tenMonNgan('FOU', 'reading')), 'lúc xác nhận: Reading chưa bàn giao');
    /* GVBM môn khác ghi SAU xác nhận (chưa tới ngày thi hành) — được, danh sách "GVBM chưa bàn giao" đếm lại. */
    bg.ghiMon(x.gvbmR, x.l.id, 'reading', 'Đọc chậm với bài dài.');
    bg.ghiMon(x.gvbmL, x.l.id, 'listening', 'Nghe ý chính tốt, cần luyện điền bản đồ.');
    assert(get(`SELECT noi_dung FROM ban_giao_mon WHERE lenh_id = ? AND mon = 'listening'`, x.l.id).noi_dung.endsWith('điền bản đồ.'), 'GVBM sửa câu môn mình');
    assert(!JSON.parse(get('SELECT tu_dien FROM lenh_chuyen_lop WHERE id = ?', x.l.id).tu_dien).gvbmChuaBanGiao.includes(d.tenMonNgan('FOU', 'reading')), 'Reading đã ghi → rời "chưa bàn giao"');
    assert(maLoi(() => bg.ghiMon(x.gvbmL, x.l.id, 'reading', 'Ghi môn người khác')) === 403, 'GVBM môn khác → 403');
    /* GVCN sửa nhận xét chung */
    bg.suaBanGiao(x.gvcnBg, x.l.id, 'HV chăm, đã mạnh dạn hơn khi nói. Mẹ theo sát qua Zalo.');
    const sau = get('SELECT * FROM lenh_chuyen_lop WHERE id = ?', x.l.id);
    assert(sau.nhan_xet_chung.startsWith('HV chăm, đã mạnh dạn') && sau.xac_nhan_boi === x.gvcnBg.userId && sau.xac_nhan_luc === truoc.xac_nhan_luc, 'giữ người / lúc xác nhận đầu');
    assert(JSON.parse(sau.tu_dien).tuDien.ketQua, 'tự điền chụp lại');
    const nk = nhatKy('ban_giao.sua', x.sid);
    assert(nk.length === 1 && JSON.parse(nk[0].before_json).nhanXetChung.startsWith('HV chăm, ngại') && JSON.parse(nk[0].after_json).nhanXetChung.startsWith('HV chăm, đã'), 'nhật ký trước → sau');
    const ht = all(`SELECT dedup_key, detail FROM journey_events WHERE ref_table = 'lenh_chuyen_lop' AND ref_id = ? ORDER BY id`, x.l.id);
    assert(ht.length === 2 && ht[0].dedup_key.startsWith(`ban_giao:${x.l.id}:sua:`) && ht[1].dedup_key === `ban_giao:${x.l.id}` && ht[1].detail.startsWith('HV chăm, đã'), JSON.stringify(ht));
    assert(get(`SELECT COUNT(*) n FROM notifications WHERE user_id = ? AND dedup_key = ?`, x.gvDich.userId, `ban_giao:${x.l.id}`).n === 0, 'GV lớp chuyển đến: không chuông (PR-TB2, N206 Q5 "Đã có bàn giao")');
    assert(maLoi(() => bg.suaBanGiao(x.gvbmL, x.l.id, 'GVBM sửa nhận xét chung của GVCN')) === 403 && maLoi(() => bg.suaBanGiao(x.gvDich, x.l.id, 'GV lớp chuyển đến sửa nhận xét')) === 403, 'GVBM / GV lớp đích → 403');
    assert(maLoi(() => bg.suaBanGiao(x.gvcnBg, x.l.id, 'ngắn')) === 400, 'nhận xét < 15 ký tự → 400');
    assert(!bg.viecBanGiao(x.gvcnBg.userId).some((v: any) => v.lopId === x.nguon), 'việc Bàn giao không mở lại');
    const em = bg.phieuBanGiao(x.gvcnBg, { lopNguonId: x.nguon }).ds[0];
    assert(em.suaDuoc === true && em.xacNhan, 'phiếu: GVCN sửa được trước ngày thi hành');
  }));

  /* OV-13h (chủ SP 15/10, đổi quyết định 13/10): sau ngày thi hành GVCN / GVBM lớp nguồn vẫn sửa. */
  await checkAsync('OV7a-1b · Bàn giao: sau ngày thi hành lệnh GVCN / GVBM vẫn sửa (OV-13h), Quản lý sửa được; phiếu nói đúng ai sửa được', () => thu(() => {
    const x = dungBanGiao();
    bg.xacNhanBanGiao(x.gvcnBg, x.l.id, 'HV chăm, ngại nói trước lớp. Mẹ theo sát.');
    conn.prepare('UPDATE lenh_chuyen_lop SET tuan_bat_dau = ? WHERE id = ?').run(addDays(TODAY, -7), x.l.id);   // đã qua ngày thi hành
    bg.suaBanGiao(x.gvcnBg, x.l.id, 'Sửa sau khi lệnh đã thi hành.');
    bg.ghiMon(x.gvbmL, x.l.id, 'listening', 'Ghi sau ngày thi hành');
    assert(bg.phieuBanGiao(x.gvcnBg, { lopNguonId: x.nguon }).ds[0].suaDuoc === true, 'phiếu GVCN: vẫn sửa được');
    const ql = bg.phieuBanGiao(P.mbManager, { lopNguonId: x.nguon });
    assert(ql.ds[0].suaDuoc === true && ql.nguoiXem.ql === true, 'phiếu QL: sửa được');
    bg.suaBanGiao(P.mbManager, x.l.id, 'Head sửa nhận xét sau ngày thi hành.');
    bg.ghiMon(P.mbManager, x.l.id, 'listening', 'Head ghi thay môn L.');
    assert(get('SELECT nhan_xet_chung FROM lenh_chuyen_lop WHERE id = ?', x.l.id).nhan_xet_chung.startsWith('Head sửa'), 'QL sửa được');
    assert(get(`SELECT dien_thay FROM ban_giao_mon WHERE lenh_id = ? AND mon = 'listening'`, x.l.id).dien_thay === 1, 'QL ghi môn = điền thay');
  }));

  // ==================================================================== 2 · Ý THỨC
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const attachments: any = await import('../platform/attachments.ts');
  const nVp = (sid: number, n: number): number[] => Array.from({ length: n }, (_, i) =>
    viol.recordViolation(gvbm, { studentId: sid, category: 'homework', ten: `Vi phạm OV7a ${i + 1}`, occurredOn: addDays(TODAY, -(i + 1)) }).violation.id as number);
  const trangThaiVp = (sid: number, vid: number) => xu.yThucHocVien(P.mbManager, sid).viPham.find((v: any) => v.id === vid)?.trangThai;
  /** Đề xuất WL 3 đã gửi QL (thẻ `y_thuc` đang chờ). */
  const guiWl3 = (sid: number, ids: number[]) => {
    const nhap = xu.deXuat(gvcn, sid, { kind: 'wl_3', violationIds: ids, note: 'HV vi phạm nhiều lần, cần Head quyết' });
    attachments.addLink(gvcn, { ownerType: 'discipline_measure', ownerId: nhap.id, url: 'https://example.com/bang-chung', displayName: 'Biên bản' });
    xu.guiDeXuat(gvcn, nhap.id);
    return { measureId: nhap.id as number, the: get(`SELECT * FROM yeu_cau_duyet WHERE loai = 'y_thuc' AND doi_tuong_id = ? AND trang_thai = 'cho'`, nhap.id) };
  };

  await checkAsync('OV7a-2a · Ý thức: lần xử lý ĐÃ THỰC HIỆN — GVCN sửa ghi chú / ngày / người + vi phạm (bỏ khoá status ≠ done), nhật ký trước → sau; GVBM / QL ngoài phạm vi 403; ngày tương lai 400', () => thu(() => {
    const sid = moiEm(); const [v1, v2] = nVp(sid, 2);
    const m = xu.xacNhanXuLy(gvcn, sid, { violationIds: [v1], performedOn: TODAY, performerName: 'Cô Thu', note: 'Đã gọi điện và gửi report cho gia đình' });
    assert(xu.xemXuLy(gvcn, m.id).coTheSua === true, 'GVCN: cờ coTheSua cho lần đã thực hiện');
    const kq = xu.suaXuLy(gvcn, m.id, { note: 'Đã gọi điện cho mẹ, gửi report qua Zalo', performedOn: addDays(TODAY, -1), performerName: 'Cô Hà' });
    assert(kq.note === 'Đã gọi điện cho mẹ, gửi report qua Zalo' && kq.performedOn === addDays(TODAY, -1) && kq.nguoi === 'Cô Hà', JSON.stringify(kq));
    const nk = nhatKy('discipline.edit_info', m.id);
    assert(nk.length === 1 && JSON.parse(nk[0].before_json).performerName === 'Cô Thu' && JSON.parse(nk[0].after_json).performerName === 'Cô Hà', JSON.stringify(nk));
    assert(xu.suaViPhamXuLy(gvcn, m.id, { violationIds: [v1, v2] }).viPham.length === 2, 'GVCN sửa vi phạm lần đã thực hiện');
    assert(xu.yThucHocVien(P.mbManager, sid).bac === 1, 'bậc tính lại như Sửa vi phạm');
    assertThrows(() => xu.suaXuLy(gvbm, m.id, { note: 'GVBM sửa ghi chú lần xử lý' }), /chủ nhiệm/, 'GVBM 403');
    assert(maLoi(() => xu.suaXuLy(P.cpManager, m.id, { note: 'Head chi nhánh khác sửa lần xử lý' })) === 403, 'QL chi nhánh khác 403');
    assert(maLoi(() => xu.suaXuLy(gvcn, m.id, { performedOn: addDays(TODAY, 2) })) === 400 && maLoi(() => xu.suaXuLy(gvcn, m.id, { note: 'ngắn' })) === 400, 'ngày tương lai / ghi chú ngắn 400');
    xu.suaXuLy(P.mbManager, m.id, { note: 'Head sửa ghi chú lần xử lý' });
    /* PTA 03/12 (⑤): Mô tả để trống khi SỬA = như lúc tạo — không lỗi, máy ghi câu "{bậc} · {vi phạm}". */
    const tr = xu.suaXuLy(gvcn, m.id, { note: '' }) as any;
    const ghi = (tr.note ?? tr.xuLy?.note ?? conn.prepare('SELECT note FROM discipline_measures WHERE id = ?').get(m.id)?.note ?? '') as string;
    assert(ghi.trim().length > 0 && ghi !== 'Head sửa ghi chú lần xử lý', `Mô tả trống khi sửa: "${ghi}"`);
  }));

  await checkAsync('OV7a-2b · Ý thức: "Đã thực hiện" bấm nhầm → "Chưa thực hiện" về QL đã duyệt (ghi chú giữ); lần xác nhận thẳng (không qua QL) → 400', () => thu(() => {
    const sid = moiEm(); const [v1, v2] = nVp(sid, 2);
    const g = guiWl3(sid, [v1]);
    yc.duyetYeuCau(P.mbManager, g.the.id);
    xu.daThucHien(gvcn, g.measureId, { performedOn: TODAY, performerName: 'Cô Thu', note: 'Đã họp PH' });
    assert(get('SELECT status FROM discipline_measures WHERE id = ?', g.measureId).status === 'done', 'đã thực hiện');
    const v = xu.chuaThucHien(gvcn, g.measureId);
    const m = get('SELECT * FROM discipline_measures WHERE id = ?', g.measureId);
    assert(v.status === 'da_duyet' && m.performed_on === null && m.performer_name === null && m.confirmed_by === null && m.quyet_luc && m.note.includes('Đã họp PH'), JSON.stringify(m));
    assert(nhatKy('discipline.not_performed', g.measureId).length === 1, 'nhật ký');
    assert(xu.yThucHocVien(P.mbManager, sid).deXuat?.status === 'da_duyet', 'thẻ Ý thức: đã duyệt, chờ thực hiện');
    assertThrows(() => xu.chuaThucHien(gvcn, g.measureId), /chưa ghi "Đã thực hiện"|không ở trạng thái/, 'bấm lần hai');
    assert(maLoi(() => xu.chuaThucHien(gvbm, g.measureId)) === 403, 'GVBM 403');
    /* N184: lần đã duyệt chưa thực hiện là lần đang đi — ghi lại "Đã thực hiện" rồi mới tạo lần xác nhận thẳng. */
    xu.daThucHien(gvcn, g.measureId, { performedOn: TODAY, performerName: 'Cô Thu', note: 'Đã họp PH' });
    const thang = xu.xacNhanXuLy(gvcn, sid, { violationIds: [v2], performedOn: TODAY, performerName: 'Cô Thu', note: 'Đã gọi điện và gửi report cho gia đình' });
    assertThrows(() => xu.chuaThucHien(gvcn, thang.id), /Head duyệt|Xoá/, 'lần xác nhận thẳng');
  }));

  await checkAsync('OV7a-2c · Ý thức: Khai bậc — GVCN sửa bậc đã khai; N50 (8): có lần xử lý GVCN vẫn sửa (nhật ký), QL sửa được và thang tính lại', () => thu(() => {
    const sid = moiEm(); const [v1] = nVp(sid, 1);
    xu.khaiBac(gvcn, sid, { bac: 2, ghiChu: 'Report 2 tháng 8, cô Hà gửi' });
    assert(xu.yThucHocVien(gvcn, sid).canSuaKhai === true, 'GVCN thấy Sửa');
    /* N70 (chủ SP 24/11): GVCN sửa bậc đã khai → gửi Head duyệt; Head duyệt mới đổi (chi tiết: prN70). */
    const g1 = xu.suaKhaiBac(gvcn, sid, { bac: 3, ghiChu: 'Report 3 tháng 8, cô Hà gửi' });
    assert(g1.guiDuyet === true && xu.yThucHocVien(P.mbManager, sid).bac === 2, 'N70: GVCN sửa → gửi duyệt, bậc giữ');
    yc.duyetYeuCau(P.mbManager, g1.yeuCauId);
    assert(xu.yThucHocVien(P.mbManager, sid).bac === 3, 'GVCN sửa bậc khai (Head duyệt)');
    assert(nhatKy('discipline.declare_level_edit', sid).length === 1, 'nhật ký sửa khai');
    xu.xacNhanXuLy(gvcn, sid, { violationIds: [v1], performedOn: TODAY, performerName: 'Cô Thu', note: 'Đã gọi điện và gửi report cho gia đình' });
    assert(xu.yThucHocVien(P.mbManager, sid).bac === 4, 'xử lý tiếp: bậc 4');
    assert(xu.yThucHocVien(gvcn, sid).canSuaKhai === true && xu.yThucHocVien(P.mbManager, sid).canSuaKhai === true, 'N50 (8): GVCN + QL đều thấy Sửa');
    yc.duyetYeuCau(P.mbManager, xu.suaKhaiBac(gvcn, sid, { bac: 4, ghiChu: 'GVCN sửa sau khi có lần xử lý' }).yeuCauId);
    assert(nhatKy('discipline.declare_level_edit', sid).length === 2, 'N50 (8): GVCN sửa sau lần xử lý có nhật ký');
    xu.suaKhaiBac(P.mbManager, sid, { bac: 5, ghiChu: 'Head sửa: HV đã qua Report 5 trước khi dùng web' });
    const hv = xu.yThucHocVien(P.mbManager, sid);
    assert(hv.bac === 5 && hv.keTiep.bac === 6, `thang tính lại từ bậc mới: ${hv.bac} → ${hv.keTiep.bac}`);
    assert(maLoi(() => xu.suaKhaiBac(gvbm, sid, { bac: 1, ghiChu: 'GVBM sửa khai bậc' })) === 403, 'GVBM 403');
  }));

  await checkAsync('OV7a-2d → N158 · Ý thức: dấu "Đã xem" cũ (ghi_nhan_luc) không đổi trạng thái — vi phạm vẫn Mới; không còn Bỏ ghi nhận', () => thu(() => {
    const sid = moiEm(); const [v1] = nVp(sid, 1);
    conn.prepare('UPDATE violations SET ghi_nhan_luc = ?, ghi_nhan_boi = ? WHERE id = ?').run(TODAY, gvcn.userId, v1);
    assert(trangThaiVp(sid, v1) === 'moi', 'dấu cũ không làm vi phạm rời cụm');
    assert(!('boGhiNhan' in xu) && !('ghiNhan' in xu), 'không còn đường Đã xem / Bỏ ghi nhận');
  }));

  await checkAsync('OV7a-2e · Ý thức: đề xuất "Gửi QL" còn chờ — GVCN sửa ghi chú (thẻ + lần xử lý cùng đổi, đếm bằng chứng lại), Rút (thẻ đóng, không chuông, vi phạm về chưa xử lý); QL đã duyệt → 400', () => thu(() => {
    const sid = moiEm(); const [v1, v2] = nVp(sid, 2);
    /* RA-2711: khối giao "Xử lý vi phạm" của đợt (BAOPH-0 4.6) — gửi Head đóng, rút phải mở lại (người được giao / hạn giữ nguyên). */
    get(`INSERT INTO viec_xu_ly (id, student_id, trang_thai, tao_luc) VALUES (?1, ?1, 'mo', ?2) ON CONFLICT(id) DO UPDATE SET trang_thai = 'mo' RETURNING id`, sid, TODAY);
    const g = guiWl3(sid, [v1]);
    assert(get('SELECT trang_thai AS t FROM viec_xu_ly WHERE id = ?', sid).t === 'xong', 'gửi Head: khối giao việc chưa đóng');
    const chuongQl = demChuong(P.mbManager.userId);
    attachments.addLink(gvcn, { ownerType: 'discipline_measure', ownerId: g.measureId, url: 'https://example.com/them', displayName: 'Ảnh thêm' });
    yc.suaYeuCau(gvcn, g.the.id, { note: 'HV vi phạm nhiều lần, đã nhắc ba buổi — cần Head quyết' });
    const the = get('SELECT * FROM yeu_cau_duyet WHERE id = ?', g.the.id);
    assert(the.trang_thai === 'cho' && the.ly_do.includes('ba buổi') && get('SELECT note FROM discipline_measures WHERE id = ?', g.measureId).note.includes('ba buổi'), 'thẻ + lần xử lý cùng đổi');
    assert(JSON.parse(the.du_lieu).soTep === 2 && JSON.parse(the.bang_chung).length === 2, `bằng chứng đếm lại: ${the.du_lieu}`);
    assert(nhatKy('request.edit', g.the.id).length === 1, 'nhật ký sửa thẻ');
    assert(demChuong(P.mbManager.userId) === chuongQl, 'sửa không chuông QL');
    assert(maLoi(() => yc.suaYeuCau(P.mbManager, g.the.id, { note: 'Head sửa thẻ người khác gửi' })) === 403 && maLoi(() => yc.rutYeuCau(gvbm, g.the.id)) === 403, 'không phải người gửi → 403');
    const chuongGv = demChuong(gvcn.userId);
    /* Rà Hoàn tác 25/11 [XM]: rút đề xuất Ý thức xoá hẳn lần xử lý + tệp bằng chứng (web hỏi trước) — chưa có Hoàn tác. */
    assert(yc.rutYeuCau(gvcn, g.the.id).coTheHoanTac === false, 'rút đề xuất Ý thức: không cờ Hoàn tác');
    const sau = get('SELECT * FROM yeu_cau_duyet WHERE id = ?', g.the.id);
    assert(sau.trang_thai === 'tu_dong' && sau.ly_do_dong === 'Người gửi đã rút', JSON.stringify(sau));
    assert(demChuong(gvcn.userId) === chuongGv && demChuong(P.mbManager.userId) === chuongQl, 'rút không chuông');
    assert(!get('SELECT 1 FROM discipline_measures WHERE id = ?', g.measureId) && trangThaiVp(sid, v1) !== 'cho_duyet', 'đề xuất rút: lần xử lý xoá, vi phạm về chưa xử lý');
    assert(get('SELECT trang_thai AS t FROM viec_xu_ly WHERE id = ?', sid).t === 'mo', 'rút đề xuất: khối giao Xử lý vi phạm chưa mở lại');
    assert(nhatKy('request.withdraw', g.the.id).length === 1, 'nhật ký rút');
    const g2 = guiWl3(sid, [v2]);
    /* N78 (chủ SP 28/11): đề xuất chờ Head duyệt → CHƯA có việc Trao đổi với PH của TVV; duyệt → sinh. */
    assert(!get('SELECT 1 AS c FROM viec_bao_ph WHERE measure_id = ?', g2.measureId), 'N78: chờ Head duyệt mà đã có việc Trao đổi với PH');
    yc.duyetYeuCau(P.mbManager, g2.the.id);
    assert(get('SELECT 1 AS c FROM viec_bao_ph WHERE measure_id = ?', g2.measureId), 'N78: Head duyệt mà chưa sinh việc Trao đổi với PH');
    assert(maLoi(() => yc.rutYeuCau(gvcn, g2.the.id)) === 400 && maLoi(() => yc.suaYeuCau(gvcn, g2.the.id, { note: 'Sửa sau khi Head đã duyệt' })) === 400, 'QL đã trả lời → như nay (400)');
  }));

  // ==================================================================== 3 · PHỐI HỢP / BÁO PH
  const phoiHop: any = await import('../yThuc/phoiHop.ts');
  const baoPhTvvK: any = await import('../yThuc/baoPhTvv.ts');   // BAOPH-0
  const { laViecTvvBaoPh: laViecTvvBaoPhK } = await import('../../../shared/domain/index.ts');
  /** Một việc Phối hợp của lượt Mock FT có SOS (bộ demo) + GVCN lớp em đang học. */
  const viecPhoiHop = (kind: string) => {
    const r = get(`SELECT x.*, e.class_id FROM sos_coordination_actions x JOIN enrollments e ON e.student_id = x.student_id AND e.status = 'active'
        JOIN assessment_attempts a ON a.id = x.attempt_id AND a.status != 'cancelled'
        WHERE x.kind = ? AND x.status = 'pending' AND EXISTS (SELECT 1 FROM teacher_assignments ta WHERE ta.class_id = e.class_id AND ta.is_core = 1 AND ta.status = 'active')
        ORDER BY x.id LIMIT 1`, kind);
    assert(r, `bộ demo thiếu việc ${kind} đang chờ`);
    const g = get(`SELECT user_id FROM teacher_assignments WHERE class_id = ? AND is_core = 1 AND status = 'active' LIMIT 1`, r.class_id).user_id;
    return { r, gv: loadPrincipal(g) };
  };
  await checkAsync('OV7a-3a · Phối hợp: việc "Đã xong" sửa được ngày / ghi chú / người (nhật ký trước → sau); "Đưa lại Cần xử lý"; việc đã Bỏ → Khôi phục; việc hệ thống bỏ → 400; GVBM 403', () => thu(() => {
    const { r, gv } = viecPhoiHop('talk_student');
    phoiHop.confirmCoordination(gv, r.id, { performedOn: TODAY, note: 'Đã nói chuyện với HV', performerName: '' });
    const sua = phoiHop.confirmCoordination(gv, r.id, { performedOn: addDays(TODAY, -1), note: 'Đã nói chuyện với HV sau giờ học', performerName: 'Cô CS' });
    assert(sua.status === 'done' && sua.performedOn === addDays(TODAY, -1) && sua.note.endsWith('sau giờ học') && sua.performerName === 'Cô CS', JSON.stringify(sua));
    const nk = nhatKy('sos_coordination.confirm', r.id);
    assert(nk.length === 2 && JSON.parse(nk[1].before_json).note === 'Đã nói chuyện với HV' && JSON.parse(nk[1].before_json).status === 'done', JSON.stringify(nk[1]));
    assert(maLoi(() => phoiHop.moLaiCoordination(gvbm, r.id)) === 403, 'GVBM 403');
    const lai = phoiHop.moLaiCoordination(gv, r.id);
    assert(lai.status === 'pending' && lai.performedOn === null && lai.note === 'Đã nói chuyện với HV sau giờ học', 'Đưa lại Cần xử lý (ghi chú giữ)');
    assert(nhatKy('sos_coordination.reopen', r.id).length === 1, 'nhật ký');
    phoiHop.removeCoordination(P.admin, r.id, { reasonCode: 'not_needed' });   // N170: việc hệ thống — Head / QT bỏ thẳng
    const kp = phoiHop.moLaiCoordination(gv, r.id);
    assert(kp.status === 'pending' && kp.removeReasonCode === null, 'Khôi phục việc đã bỏ');
    assertThrows(() => phoiHop.moLaiCoordination(gv, r.id), /Cần xử lý/, 'đang Cần xử lý → 400');
    conn.prepare(`UPDATE sos_coordination_actions SET status = 'removed', remove_reason_code = 'system_sos_changed' WHERE id = ?`).run(r.id);
    assertThrows(() => phoiHop.moLaiCoordination(gv, r.id), /hệ thống/, 'việc hệ thống bỏ');
  }));

  await checkAsync('OV7a-3b · Phối hợp: số liệu đếm lại từ trạng thái hiện tại (không cộng dồn) — xong hết → Hoàn thành; Đưa lại một việc → Đang xử lý', () => thu(() => {
    const { r, gv } = viecPhoiHop('talk_student');
    const viec = all(`SELECT id, status FROM sos_coordination_actions WHERE attempt_id = ?`, r.attempt_id);
    const viecK = all(`SELECT id, status, kind FROM sos_coordination_actions WHERE attempt_id = ?`, r.attempt_id);
    /* BAOPH-0: Trao đổi gia đình / Trao đổi với PH về kết quả Test xong qua việc TVV. */
    for (const v of viecK) if (v.status === 'pending') { if (laViecTvvBaoPhK(v.kind)) baoPhTvvK.baoXongNguonTvv(v.id, TODAY, 'Đã gọi phụ huynh'); else phoiHop.confirmCoordination(gv, v.id, { performedOn: TODAY, note: 'Đã làm' }); }
    void viec;
    const tap = (id: string) => phoiHop.phoiHopMetric(P.admin, id, {}).ids as number[];
    assert(tap('phoi-hop-hoan-thanh').includes(r.attempt_id) && !tap('phoi-hop-dang-xu-ly').includes(r.attempt_id), 'xong hết → Hoàn thành');
    phoiHop.moLaiCoordination(gv, r.id);
    assert(!tap('phoi-hop-hoan-thanh').includes(r.attempt_id) && tap('phoi-hop-dang-xu-ly').includes(r.attempt_id), 'Đưa lại → Đang xử lý');
    phoiHop.confirmCoordination(gv, r.id, { performedOn: TODAY, note: 'Đã làm' });
    assert(tap('phoi-hop-hoan-thanh').filter((x) => x === r.attempt_id).length === 1, 'không cộng dồn');
  }));

  await checkAsync('OV7a-3c · Trao đổi với PH về kết quả Test: lưu lại thì chụp lại nội dung đã báo (`noi_dung_luc_bao`)', () => thu(() => {
    /* BAOPH-0 (N72 ⑤): TVV báo (việc Trao đổi với PH) — mỗi lần báo xong nguồn chụp lại 4 nội dung; GVCN không đánh dấu nữa. */
    const { r } = viecPhoiHop('bao_ph_tvv');
    baoPhTvvK.baoXongNguonTvv(r.id, TODAY, 'Đã gọi phụ huynh');
    conn.prepare(`UPDATE sos_coordination_actions SET noi_dung_luc_bao = '["cũ","cũ","cũ","cũ"]' WHERE id = ?`).run(r.id);
    baoPhTvvK.baoXongNguonTvv(r.id, TODAY, 'Gọi lại phụ huynh, báo thêm');
    const chup = JSON.parse(get('SELECT noi_dung_luc_bao FROM sos_coordination_actions WHERE id = ?', r.id).noi_dung_luc_bao);
    assert(Array.isArray(chup) && chup.length === 4 && chup[0] !== 'cũ', `chụp lại: ${JSON.stringify(chup)}`);
  }));

  // ==================================================================== 4 · MINI TEST
  const ck: any = await import('../normal/cuoiKhoa.ts');
  const miniTestMo = () => {
    const mt = get(`SELECT m.*, (SELECT e.class_id FROM enrollments e WHERE e.student_id = m.student_id AND e.status = 'active' ORDER BY e.id DESC LIMIT 1) AS lop FROM mini_test m
        WHERE m.ty_le IS NULL AND EXISTS (SELECT 1 FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id WHERE iv.nhom_bo_tro = m.nhom_bo_tro AND iv.status IN ('planned', 'started') AND sc.status != 'done')
          AND ? >= date(m.ngay_du_kien, '-14 days') ORDER BY m.id LIMIT 1`, TODAY);
    assert(mt && mt.lop, 'bộ demo thiếu Mini Test chưa ghi');
    const g = get(`SELECT user_id FROM teacher_assignments WHERE class_id = ? AND is_core = 1 AND status = 'active' LIMIT 1`, mt.lop)?.user_id;
    assert(g, 'lớp HV đang học chưa có GVCN');
    return { mt, gv: loadPrincipal(g) };
  };
  const caseNhom = (nhom: string) => all(`SELECT DISTINCT sc.id, sc.status, sc.outcome_note FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id WHERE iv.nhom_bo_tro = ?`, nhom);
  const theMt = (id: number) => all(`SELECT * FROM yeu_cau_duyet WHERE loai = 'bao_len_mini_test' AND doi_tuong_id = ? ORDER BY id`, id);
  await checkAsync('OV7a-4 · Mini Test: người ghi (GVCN) sửa % và ngày như QL; < 70 → ≥ 70: Case Hoàn thành, thẻ Báo QL tự đóng; ≥ 70 → < 70: Case mở lại + thẻ Báo QL; PA giữ khép; người khác 403', () => thu(() => {
    const { mt, gv } = miniTestMo();
    ck.ghiMiniTest(gv, mt.id, { tyLe: 60, ngay: TODAY });
    assert(caseNhom(mt.nhom_bo_tro).every((c) => c.status !== 'done') && theMt(mt.id).filter((x) => x.trang_thai === 'cho').length === 1, '60%: Case mở + thẻ Báo QL');
    const chuongQl = demChuong(P.mbManager.userId);
    ck.ghiMiniTest(gv, mt.id, { tyLe: 55, ngay: TODAY });
    const the1 = theMt(mt.id).filter((x) => x.trang_thai === 'cho');
    assert(the1.length === 1 && the1[0].ly_do.includes('55%') && demChuong(P.mbManager.userId) === chuongQl, '60 → 55: thẻ cũ đổi chữ, không chuông trùng');
    ck.ghiMiniTest(gv, mt.id, { tyLe: 80, ngay: addDays(TODAY, -1) });
    const r = get('SELECT * FROM mini_test WHERE id = ?', mt.id);
    assert(r.ty_le === 0.8 && r.ngay_lam === addDays(TODAY, -1), 'GVCN sửa được % + ngày');
    assert(caseNhom(mt.nhom_bo_tro).every((c) => c.status === 'done' && c.outcome_note.startsWith('Mini Test 80%')), '≥ 70: Case Hoàn thành');
    assert(theMt(mt.id).every((x) => x.trang_thai !== 'cho'), 'thẻ Báo QL tự đóng');
    ck.ghiMiniTest(gv, mt.id, { tyLe: 62, ngay: TODAY });
    assert(caseNhom(mt.nhom_bo_tro).every((c) => c.status !== 'done'), '≥ 70 → < 70: Case mở lại');
    assert(theMt(mt.id).filter((x) => x.trang_thai === 'cho').length === 1, 'thẻ Báo QL mới');
    assert(!get(`SELECT 1 FROM case_interventions WHERE nhom_bo_tro = ? AND status IN ('planned', 'started')`, mt.nhom_bo_tro), 'PA bổ trợ giữ khép (không mở lại)');
    const nk = all(`SELECT before_json, after_json FROM audit_logs WHERE action = 'cuoi_khoa.mini_test' AND entity_label = 'Sửa Mini Test' AND entity_id = ? ORDER BY id`, mt.student_id);
    assert(nk.length === 3 && JSON.parse(nk[2].before_json).tyLe === 0.8 && JSON.parse(nk[2].after_json).tyLe === 0.62, 'nhật ký trước → sau');
    assert(maLoi(() => ck.ghiMiniTest(P.cpManager, mt.id, { tyLe: 90, ngay: TODAY })) === 403, 'QL chi nhánh khác 403');
    const gvKhac = get(`SELECT ta.user_id FROM teacher_assignments ta WHERE ta.status = 'active' AND ta.class_id != ? AND ta.user_id NOT IN (SELECT user_id FROM teacher_assignments WHERE class_id = ?)
        AND ta.user_id NOT IN (SELECT COALESCE(performer_user_id, 0) FROM case_interventions WHERE nhom_bo_tro = ?)
        AND ta.user_id NOT IN (SELECT COALESCE(sc.owner_user_id, 0) FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id WHERE iv.nhom_bo_tro = ?) LIMIT 1`,
      mt.lop, mt.lop, mt.nhom_bo_tro, mt.nhom_bo_tro).user_id;
    assert(maLoi(() => ck.ghiMiniTest(loadPrincipal(gvKhac), mt.id, { tyLe: 90, ngay: TODAY })) === 403, 'GV không liên quan 403');
    ck.ghiMiniTest(P.mbManager, mt.id, { tyLe: 90, ngay: TODAY });
    assert(caseNhom(mt.nhom_bo_tro).every((c) => c.status === 'done'), 'QL sửa vẫn được');
    ck.ghiMiniTest(P.mbManager, mt.id, { tyLe: 85, ngay: addDays(TODAY, -2) });
    assert(caseNhom(mt.nhom_bo_tro).every((c) => c.status === 'done' && c.outcome_note === 'Mini Test 85% ≥ 70%'), '≥ 70 → ≥ 70: Case giữ Hoàn thành, chữ theo % mới');
  }));

  await checkAsync('Rà chặn cứng ① · Mini Test có Hoàn tác: lần ghi đầu → về "chưa ghi" (PA nhóm mở lại, Case + thẻ Báo Head như trước); lần sửa → về số cũ; người khác 403', () => thu(() => {
    const { mt, gv } = miniTestMo();
    const paTruoc = all(`SELECT id, status, closed_reason FROM case_interventions WHERE nhom_bo_tro = ? ORDER BY id`, mt.nhom_bo_tro);
    const caseTruoc = caseNhom(mt.nhom_bo_tro);
    const r1 = ck.ghiMiniTest(gv, mt.id, { tyLe: 80, ngay: TODAY });
    assert(r1.dao && caseNhom(mt.nhom_bo_tro).every((c) => c.status === 'done'), 'ghi đầu ≥ 70: Case Hoàn thành + có `dao`');
    assert(maLoi(() => ck.hoanTacMiniTest(P.mbManager, r1.dao)) === 403, 'người khác người vừa lưu: 403');
    ck.hoanTacMiniTest(gv, r1.dao);
    assert(get('SELECT ty_le FROM mini_test WHERE id = ?', mt.id).ty_le === null, 'Hoàn tác: Mini Test về chưa ghi');
    assert(JSON.stringify(all(`SELECT id, status, closed_reason FROM case_interventions WHERE nhom_bo_tro = ? ORDER BY id`, mt.nhom_bo_tro)) === JSON.stringify(paTruoc), 'PA nhóm về như trước');
    assert(JSON.stringify(caseNhom(mt.nhom_bo_tro)) === JSON.stringify(caseTruoc), 'Case về như trước');
    assert(maLoi(() => ck.hoanTacMiniTest(gv, r1.dao)) === 409, 'đảo hai lần: 409');
    const r2 = ck.ghiMiniTest(gv, mt.id, { tyLe: 60, ngay: TODAY });
    assert(theMt(mt.id).filter((x) => x.trang_thai === 'cho').length === 1, '60%: thẻ Báo Head');
    const r3 = ck.ghiMiniTest(gv, mt.id, { tyLe: 90, ngay: TODAY });
    ck.hoanTacMiniTest(gv, r3.dao);
    assert(get('SELECT ty_le FROM mini_test WHERE id = ?', mt.id).ty_le === 0.6 && theMt(mt.id).filter((x) => x.trang_thai === 'cho').length === 1
      && caseNhom(mt.nhom_bo_tro).every((c) => c.status !== 'done'), 'Hoàn tác lần sửa: về 60% + thẻ Báo Head mở lại, Case mở');
    ck.hoanTacMiniTest(gv, r2.dao);
    assert(get('SELECT ty_le FROM mini_test WHERE id = ?', mt.id).ty_le === null && !theMt(mt.id).length, 'Hoàn tác lần ghi 60%: thẻ Báo Head bỏ');
  }));

  // ==================================================================== 5 · RÚT / SỬA ĐỀ XUẤT ĐANG CHỜ (phía người gửi)
  const dxs: any = await import('../duyet/deXuatSua.ts');
  const theCua = (id: number) => get('SELECT * FROM yeu_cau_duyet WHERE id = ?', id);
  await checkAsync('OV7a-5a · Đề xuất sửa: người gửi Sửa (giá trị + lý do, kiểm như lúc gửi) và Rút (thẻ đóng, không chuông); người khác 403; QL đã trả lời → 400', () => thu(() => {
    const sid = moiEm();
    const { id } = dxs.guiDeXuatSua(gvcn, sid, { truong: 'khac', moi: 'Sửa email phụ huynh', lyDo: 'PH đổi email' });
    const chuongQl = demChuong(P.mbManager.userId);
    yc.suaYeuCau(gvcn, id, { moi: 'Sửa email phụ huynh thành me@demo.test', lyDo: 'PH đổi email tuần này' });
    const the = theCua(id);
    assert(JSON.parse(the.du_lieu).moi === 'Sửa email phụ huynh thành me@demo.test' && the.ly_do === 'PH đổi email tuần này', the.du_lieu);
    assert(maLoi(() => yc.suaYeuCau(gvcn, id, { moi: 'x', lyDo: 'ngắn' })) === 400 && maLoi(() => yc.suaYeuCau(gvcn, id, { moi: 'Giá trị hợp lệ', lyDo: '' })) === 400, 'kiểm như lúc gửi');
    const nk = nhatKy('request.edit', id);
    assert(nk.length === 1 && JSON.parse(nk[0].before_json).lyDo === 'PH đổi email' && JSON.parse(nk[0].after_json).lyDo === 'PH đổi email tuần này', 'nhật ký trước → sau');
    assert(demChuong(P.mbManager.userId) === chuongQl, 'không chuông trùng');
    assert(maLoi(() => yc.suaYeuCau(gvbm, id, { moi: 'GVBM sửa', lyDo: 'x' })) === 403 && maLoi(() => yc.rutYeuCau(P.mbManager, id)) === 403, 'người khác 403');
    const truocRut = theCua(id);
    assert(yc.rutYeuCau(gvcn, id).coTheHoanTac === true, 'Rút trả cờ Hoàn tác');
    assert(theCua(id).trang_thai === 'tu_dong' && theCua(id).ly_do_dong === 'Người gửi đã rút', 'rút');
    assert(yc.yeuCauCuaToi(gvcn).the.find((x: any) => x.id === id)?.trangThai === 'tu_dong', 'Yêu cầu của tôi: đã đóng');
    assert(!yc.hopChoDuyet(P.mbManager, {}).the.some((x: any) => x.id === id), 'hộp Chờ duyệt: hết thẻ');
    /* Rà Hoàn tác 25/11: Hoàn tác Rút — chỉ người vừa rút; thẻ về Chờ duyệt Y NHƯ trước (hạn, người duyệt, lý do); lần hai / thẻ mới chen vào / thẻ đổi → 409. */
    assert(maLoi(() => yc.boRutYeuCau(P.mbManager, id)) === 403 && maLoi(() => yc.boRutYeuCau(gvbm, id)) === 403, 'người khác hoàn tác rút → 403');
    const c0 = soCauSql();
    yc.boRutYeuCau(gvcn, id);
    const cauBoRut = soCauSql() - c0;
    console.log(`      đo: hoàn tác rút ${cauBoRut} câu`);
    assert(cauBoRut <= TRAN_GHI_LO.boRutYeuCau, `hoàn tác rút ${cauBoRut} câu > ${TRAN_GHI_LO.boRutYeuCau}`);
    assert(JSON.stringify(theCua(id)) === JSON.stringify(truocRut), `thẻ y như trước khi rút: ${JSON.stringify([theCua(id), truocRut])}`);
    assert(yc.hopChoDuyet(P.mbManager, {}).the.some((x: any) => x.id === id) && nhatKy('request.withdraw_undo', id).length === 1, 'hộp Chờ duyệt có lại thẻ + nhật ký');
    assert(maLoi(() => yc.boRutYeuCau(gvcn, id)) === 409, 'hoàn tác lần hai → 409');
    yc.rutYeuCau(gvcn, id);
    const { id: chen } = dxs.guiDeXuatSua(gvcn, sid, { truong: 'khac', moi: 'Gửi lại sau khi rút', lyDo: 'Gửi lại bản mới' });
    assert(maLoi(() => yc.boRutYeuCau(gvcn, id)) === 409 && theCua(id).trang_thai === 'tu_dong', 'đã có thẻ mới đang chờ cùng việc → 409, thẻ cũ giữ đóng');
    yc.rutYeuCau(gvcn, chen);
    conn.prepare("UPDATE yeu_cau_duyet SET ly_do_dong = 'Đổi sau khi rút' WHERE id = ?").run(chen);
    assert(maLoi(() => yc.boRutYeuCau(gvcn, chen)) === 409 && theCua(chen).trang_thai === 'tu_dong', 'thẻ đổi sau khi rút → 409, không ghi gì');
    const { id: id2 } = dxs.guiDeXuatSua(gvcn, sid, { truong: 'khac', moi: 'Sửa ngày sinh', lyDo: 'Nhập sai' });
    yc.tuChoiYeuCau(P.mbManager, id2, 'Cần giấy tờ');
    assert(maLoi(() => yc.rutYeuCau(gvcn, id2)) === 400, 'QL đã trả lời → 400');
    /* PTA rà #2166: đối tượng hết ý nghĩa sau lúc rút (em Thôi học — luật `chet` của loại) → 409 có lý do, thẻ KHÔNG về chờ. */
    const { id: id3 } = dxs.guiDeXuatSua(gvcn, sid, { truong: 'khac', moi: 'Sửa địa chỉ', lyDo: 'PH chuyển nhà' });
    yc.rutYeuCau(gvcn, id3);
    conn.prepare("UPDATE students SET status = 'finished' WHERE id = ?").run(sid);
    let loi3: any = null; try { yc.boRutYeuCau(gvcn, id3); } catch (e) { loi3 = e; }
    assert(loi3?.status === 409 && /không hoàn tác rút/.test(loi3.message) && theCua(id3).trang_thai === 'tu_dong', `HV thôi học → 409: ${loi3?.message}`);
  }));

  await checkAsync('OV7a-5b · Đề xuất chuyển lớp: Sửa lớp / tuần / lý do (lớp sai → 400) và Rút', () => thu(() => {
    const sid = moiEm();
    const { id } = lenh.guiDeXuatChuyenLop(gvcn, sid, { lyDo: 'HV theo không kịp lớp' });
    yc.suaYeuCau(gvcn, id, { toClassId: null, tuan: TUAN[1], lyDo: 'HV theo không kịp, PH đồng ý' });
    const du = JSON.parse(theCua(id).du_lieu);
    assert(du.tuan === TUAN[1] && theCua(id).ly_do === 'HV theo không kịp, PH đồng ý', theCua(id).du_lieu);
    assert(maLoi(() => yc.suaYeuCau(gvcn, id, { toClassId: classId('MB FT 101'), tuan: null, lyDo: 'Chuyển vào chính lớp đang học' })) === 400, 'lớp chuyển đến không hợp lệ');
    assert(maLoi(() => yc.suaYeuCau(gvcn, id, { tuan: addDays(TODAY, -7), lyDo: 'Tuần đã qua' })) === 400, 'tuần không hợp lệ');   // OV-13l: hôm nay = "Ngay hôm nay" hợp lệ
    yc.rutYeuCau(gvcn, id);
    assert(theCua(id).trang_thai === 'tu_dong', 'rút');
    lenh.guiDeXuatChuyenLop(gvcn, sid, { lyDo: 'Gửi lại sau khi rút' });
  }));

  await checkAsync('OV7a-5c · "Không cần theo dõi": người gửi Sửa lý do (mốc Case đổi theo) và Rút → Case về chờ nguyên nhân, mốc xin gỡ, hạn giữ nguyên', async () => thu(async () => {
    const sosAuto: any = await import('../cases/sosAuto.ts');
    const sosState: any = await import('../cases/sosState.ts');
    let the = get(`SELECT * FROM yeu_cau_duyet WHERE loai = 'khong_theo_doi' AND trang_thai = 'cho' AND nguoi_xin IS NOT NULL ORDER BY id LIMIT 1`);
    if (!the) {
      for (const c of all(`SELECT id, owner_user_id FROM sos_cases WHERE status != 'done' AND owner_user_id IS NOT NULL ORDER BY id`)) {
        try { sosAuto.guiKhongTheoDoi(loadPrincipal(c.owner_user_id), c.id, { reasonCode: 'single_incident' }); } catch { continue; }
        the = get(`SELECT * FROM yeu_cau_duyet WHERE loai = 'khong_theo_doi' AND doi_tuong_id = ? AND trang_thai = 'cho'`, c.id);
        break;
      }
    }
    assert(the, 'không dựng được thẻ Không cần theo dõi');
    const nguoi = loadPrincipal(the.nguoi_xin);
    const han = get('SELECT han_xac_nhan FROM sos_cases WHERE id = ?', the.doi_tuong_id).han_xac_nhan;
    yc.suaYeuCau(nguoi, the.id, { reasonCode: 'other', reasonText: 'HV ốm cả tuần thi' });
    const sau = theCua(the.id);
    assert(sau.ly_do === 'Khác — HV ốm cả tuần thi' && JSON.parse(sau.du_lieu).reasonCode === 'other', sau.ly_do);
    assert(maLoi(() => yc.suaYeuCau(nguoi, the.id, { reasonCode: 'bay-ba' })) === 400, 'lý do lạ → 400');
    assert(get(`SELECT note FROM case_milestones WHERE case_id = ? AND kind = 'xin_khong_theo_doi' ORDER BY id DESC LIMIT 1`, the.doi_tuong_id).note === sau.ly_do, 'mốc Case đổi theo');
    const mocTruoc = get(`SELECT * FROM case_milestones WHERE case_id = ? AND kind = 'xin_khong_theo_doi' ORDER BY id DESC LIMIT 1`, the.doi_tuong_id);
    const theTruoc = theCua(the.id);
    yc.rutYeuCau(nguoi, the.id);
    assert(theCua(the.id).trang_thai === 'tu_dong' && !sosState.sosCaseState(the.doi_tuong_id).choDuyetKhongTheoDoi, 'Case thôi chờ QL');
    assert(!get(`SELECT 1 FROM case_milestones WHERE case_id = ? AND kind = 'xin_khong_theo_doi'`, the.doi_tuong_id), 'mốc xin gỡ');
    assert(get('SELECT han_xac_nhan FROM sos_cases WHERE id = ?', the.doi_tuong_id).han_xac_nhan === han, 'hạn xác nhận giữ nguyên');
    /* Rà Hoàn tác 25/11: Hoàn tác Rút → thẻ + mốc xin (đúng id, ghi chú) về như trước, Case lại chờ Head. */
    yc.boRutYeuCau(nguoi, the.id);
    assert(JSON.stringify(theCua(the.id)) === JSON.stringify(theTruoc) && sosState.sosCaseState(the.doi_tuong_id).choDuyetKhongTheoDoi, 'thẻ về chờ, Case lại chờ Head');
    assert(JSON.stringify(get('SELECT * FROM case_milestones WHERE id = ?', mocTruoc.id)) === JSON.stringify(mocTruoc), 'mốc xin chèn lại y như cũ');
    /* PTA rà #2166: sau lúc rút Case có mốc / PA mới → không hoàn tác (chặn đi vòng RKC-2b huỷ PA người khác). */
    yc.rutYeuCau(nguoi, the.id);
    conn.prepare(`INSERT INTO case_milestones (case_id, kind, occurred_on, note, created_by, created_at) VALUES (?, 'ghi_chu_thu', ?, 'Mốc mới sau rút', ?, ?)`)
      .run(the.doi_tuong_id, TODAY, nguoi.userId, new Date(Date.now() + 1000).toISOString());
    assert(maLoi(() => yc.boRutYeuCau(nguoi, the.id)) === 409 && theCua(the.id).trang_thai === 'tu_dong', 'Case có mốc mới sau rút → 409');
    /* PTA rà #2166: PA cũ đổi trạng thái sau lúc rút (`updated_at`) cũng chặn. */
    conn.prepare(`DELETE FROM case_milestones WHERE case_id = ? AND kind = 'ghi_chu_thu'`).run(the.doi_tuong_id);
    yc.boRutYeuCau(nguoi, the.id);   // mốc mới đã gỡ → hoàn tác được
    yc.rutYeuCau(nguoi, the.id);
    const doiPa = conn.prepare('UPDATE case_interventions SET updated_at = ? WHERE id = (SELECT MIN(id) FROM case_interventions WHERE case_id = ?)')
      .run(new Date(Date.now() + 1000).toISOString(), the.doi_tuong_id).changes;
    assert(doiPa === 1 && maLoi(() => yc.boRutYeuCau(nguoi, the.id)) === 409 && theCua(the.id).trang_thai === 'tu_dong', `PA đổi sau rút → 409 (đổi ${doiPa} PA)`);
  }));

  const { dinhNghiaCua } = await import('../duyet/loaiYeuCau.ts');
  t.check('OV7a-5d · loại sửa / rút được: một danh sách cho máy chủ và giao diện, mỗi loại có khiSua + khiRut', () => {
    const ds: string[] = d.LOAI_NGUOI_XIN_SUA;
    /* LUAT-5: + thẻ Thu hồi lần xử lý (GVCN sửa lý do / rút khi QL chưa quyết). */
    assert(ds.length === 5 && ['sua_thong_tin', 'de_xuat_chuyen_lop', 'khong_theo_doi', 'y_thuc', 'thu_hoi_y_thuc'].every((x) => ds.includes(x)), String(ds));
    assert(ds.every((x) => dinhNghiaCua(x as any)?.khiSua && dinhNghiaCua(x as any)?.khiRut), 'thiếu khiSua / khiRut');
  });

  // ==================================================================== 6 · SỬA TRẢ LỜI XIN Ý KIẾN
  await checkAsync('OV7a-6 · Xin ý kiến: QL sửa câu trả lời — người hỏi thấy bản mới + MỘT chuông "QL đã sửa câu trả lời"; trùng chữ không chuông; GV / QL ngoài phạm vi 403; thẻ chưa trả lời → 400', () => thu(() => {
    const iv = get(`SELECT iv.id, sc.student_id FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id JOIN students s ON s.id = sc.student_id
        WHERE iv.status IN ('planned', 'started') AND sc.status != 'done' AND s.branch_id = ?
          AND NOT EXISTS (SELECT 1 FROM yeu_cau_duyet y WHERE y.loai = 'xin_y_kien' AND y.doi_tuong_id = iv.id AND y.trang_thai = 'cho') ORDER BY iv.id LIMIT 1`, MB);
    assert(iv, 'thiếu PA đang chạy ở MB');
    const id = yc.taoYeuCau(conn, { loai: 'xin_y_kien', doiTuongLoai: 'intervention', doiTuongId: iv.id, hocVienId: iv.student_id, nguoiXin: gvbm.userId, lyDo: 'HV không tiến bộ, nên đổi PA?' });
    assert(maLoi(() => yc.suaTraLoi(P.mbManager, id, 'Chưa trả lời mà sửa')) === 400, 'chưa trả lời → 400');
    yc.traLoiYeuCau(P.mbManager, id, 'Giữ PA thêm 2 tuần');
    const truoc = demChuong(gvbm.userId);
    yc.suaTraLoi(P.mbManager, id, 'Giữ PA thêm 2 tuần, thêm 1 buổi Tutor');
    assert(theCua(id).tra_loi === 'Giữ PA thêm 2 tuần, thêm 1 buổi Tutor' && theCua(id).trang_thai === 'da_tra_loi', 'bản mới');
    assert(demChuong(gvbm.userId) === truoc + 1 && get(`SELECT title FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 1`, gvbm.userId).title.includes('Head đã sửa câu trả lời'), 'một chuông');
    yc.suaTraLoi(P.mbManager, id, 'Giữ PA thêm 2 tuần, thêm 1 buổi Tutor');
    assert(demChuong(gvbm.userId) === truoc + 1, 'trùng chữ: không chuông');
    const nk = nhatKy('request.answer_edit', id);
    assert(nk.length === 1 && JSON.parse(nk[0].before_json).traLoi === 'Giữ PA thêm 2 tuần', 'nhật ký trước → sau');
    assert(maLoi(() => yc.suaTraLoi(gvcn, id, 'GV sửa câu trả lời')) === 403 && maLoi(() => yc.suaTraLoi(P.cpManager, id, 'Head chi nhánh khác')) === 403, 'GV / QL ngoài phạm vi 403');
    assert(maLoi(() => yc.suaTraLoi(P.mbManager, id, '   ')) === 400, 'rỗng → 400');
  }));
}
