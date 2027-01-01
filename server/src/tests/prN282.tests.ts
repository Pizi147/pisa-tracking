/**
 * PR-78 (N282, chủ SP 19/12): lần xử lý có Meeting (Report 4 + Meeting · Ngoài thang Meeting CX) — chốt / Head duyệt sinh Xếp lịch họp (BPXL) + Kết quả meeting
 * (GĐCN / CX) như Meeting SOS; tuyến Vi phạm có hai bước; Thu hồi / Huỷ quyết định / Hoàn tác đóng / mở lại; migrate chỉ thêm, chạy lại không làm gì.
 * Mọi ca ghi chạy trong giao dịch cuộn lại.
 */
import { hopDaHuy } from './hopDaHuy.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrN282Tests(t: { check: any; assert: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string; classId: (c: string) => number }) {
  const { check, assert, conn, P, TODAY, addDays, classId } = t;
  const intake: any = await import('../classes/intake.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const mv: any = await import('../worklist/moViec.ts');
  const { viecCuaHocVien } = await import('../students/viecHocVien.ts') as any;
  const attachments: any = await import('../platform/attachments.ts');
  const bl: any = await import('../worklist/binhLuan.ts');
  const tqh: any = await import('../yThuc/tuyenQuaHan.ts');
  const luu: any = await import('../students/dongLuuTru.ts');
  const ht: any = await import('../worklist/hoanThanh.ts');
  const qh: any = await import('../worklist/dongQuaHan30.ts');
  const { khoiPhucRac } = await import('../platform/khoiPhucRac.ts');
  const { migratePrN282 } = await import('../migrate/prN282.ts');
  const { TRIGGER_SOS_CHA, VIEW_SOS_CHA_DEM } = await import('../yThuc/sosCha.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const { xoaNho, soCauSql, chayTrongRequest } = await import('../platform/nguCanhRequest.ts') as any;
  const { TRAN_MEETING_XU_LY } = await import('./tocDoDuong.ts');
  const { mucCuaViec } = await import('../../../shared/domain/tongQuan.ts');
  const board: any = await import('../yThuc/board.ts');
  const { laDongLs } = await import('../../../shared/domain/yThuc.ts');
  console.log('\nPR-78 · N282: vi phạm có Meeting sinh Xếp lịch meeting + Kết quả meeting');
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const ma = (fn: () => unknown): number => { try { xoaNho(); fn(); return 200; } catch (e: any) { return e?.status ?? 500; } finally { xoaNho(); } };
  const gvcn = P.coreTeacher;
  let seq = 0;
  /** Em mới ở MB FT 101 (TVV chi nhánh MB) + một vi phạm Mới. */
  const emMoi = () => {
    seq += 1;
    const ten = `N282 ${seq} ${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: classId('MB FT 101'), rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `n282-${ten}` } as any);
    const sid = one('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    boLichTuTao(conn, one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", sid).id);
    const tvv = one(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN branches b ON b.id = ur.branch_id
      WHERE r.key = 'consultant' AND ur.status = 'active' AND b.code = 'MB' ORDER BY ur.user_id`).id as number;
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv, sid);
    const vp = viol.recordViolation(P.subjectTeacher, { studentId: sid, category: 'homework', ten: 'Không làm bài N282', occurredOn: addDays(TODAY, -1) }).violation.id as number;
    xoaNho();
    return { sid, vp };
  };
  /** Report 4 + Meeting: khai bậc 3 (WL 1) → GVCN xác nhận xử lý (chốt, không cần duyệt). */
  const lanRp4 = () => {
    const e = emMoi();
    xu.khaiBac(gvcn, e.sid, { bac: 3, ghiChu: 'WL1 theo hồ sơ cũ' });
    xoaNho();
    const m = xu.xacNhanXuLy(gvcn, e.sid, { violationIds: [e.vp], performedOn: TODAY, performerName: null, note: 'Nhắc nhở và hẹn meeting phụ huynh' });
    xoaNho();
    return { ...e, mid: m.id as number };
  };
  /** Ngoài thang: GVCN gửi Head (kind tuỳ chọn) — chưa duyệt. */
  const deXuat = (kind: string) => {
    const e = emMoi();
    const nhap = xu.deXuat(gvcn, e.sid, { kind, violationIds: [e.vp], note: 'HV vi phạm nhiều lần, cần Head quyết' });
    attachments.addLink(gvcn, { ownerType: 'discipline_measure', ownerId: nhap.id, url: 'https://example.com/bang-chung', displayName: 'Biên bản' });
    xu.guiDeXuat(gvcn, nhap.id);
    xoaNho();
    return { ...e, mid: nhap.id as number, the: () => one(`SELECT id FROM yeu_cau_duyet WHERE loai = 'y_thuc' AND doi_tuong_id = ? ORDER BY id DESC`, nhap.id).id as number };
  };
  const phan = (mid: number) => all('SELECT * FROM meeting_phan WHERE xu_ly_id = ? ORDER BY phan DESC', mid);   // xep_lich trước
  const buoc = (p: any, mid: number) => { xoaNho(); const x = tuyen.dungTuyen(p, { loai: 'vi_pham', khoa: String(mid) }).buoc; xoaNho(); return x as any[]; };
  const cxMb = () => all(`SELECT DISTINCT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'cx' AND ur.status = 'active'
      AND (ur.branch_id IS NULL OR ur.branch_id = (SELECT id FROM branches WHERE code = 'MB'))`).map((r) => r.u as number);

  check('N282-1 · RP 2.1 + M chốt → sinh Xếp lịch meeting + Kết quả meeting (mở, đúng HV / chi nhánh / người theo luật); CX chi nhánh theo dõi; không còn tin "Để biết" CX cũ', thu(() => {
    const x = lanRp4();
    assert(one('SELECT kind, status FROM discipline_measures WHERE id = ?', x.mid).kind === 'report_4_meeting', 'bậc kế = RP 2.1 + M');
    const ds = phan(x.mid);
    assert(ds.length === 2 && ds[0].phan === 'xep_lich' && ds[1].phan === 'ket_qua' && ds.every((r) => r.trang_thai === 'mo' && r.student_id === x.sid && r.phoi_hop_id === null),
      JSON.stringify(ds));
    xoaNho();
    const luat = gv.luatMeeting('xep_lich', ds[0].branch_id, ds[0].nguoi_luat, true), luatKq = gv.luatMeeting('ket_qua', ds[1].branch_id, ds[1].nguoi_luat, true);
    assert(!luat || luat.vai === 'scheduler', `Xếp lịch = BPXL: ${JSON.stringify(luat)}`);
    assert(!luatKq || ['branch_director', 'cx'].includes(luatKq.vai), `Kết quả = GĐCN / CX: ${JSON.stringify(luatKq)}`);
    const cx = cxMb();
    for (const r of ds) for (const u of cx) assert(one(`SELECT 1 FROM viec_theo_doi WHERE loai = 'meeting' AND ref_id = ? AND user_id = ?`, r.id, u), `CX ${u} theo dõi phần ${r.phan}`);
    assert(!one(`SELECT 1 FROM notifications WHERE dedup_key LIKE 'yt-meeting-cx%' AND entity_id = ?`, x.mid), 'không tin CX cũ');
    /* Panel Meeting theo lần xử lý: QT đọc đủ hai phần; tuyến kèm là tuyến Vi phạm của lần. */
    xoaNho();
    const pm = gv.xemMeeting(P.admin, x.mid, 'xu_ly_id');
    assert(pm.phan.length === 2 && pm.xuLyId === x.mid && pm.phoiHopId === null && pm.baoPhId === null, JSON.stringify({ n: pm.phan.length, x: pm.xuLyId }));
    assert(pm.phan.every((g: any) => g.meeting?.xuLyId === x.mid && g.meeting?.coPh), 'khối meeting mang xuLyId, có PH');
    xoaNho();
    assert(JSON.stringify(tuyen.khoaCuaViec('meeting', ds[0].id)) === JSON.stringify({ loai: 'vi_pham', khoa: String(x.mid) }), 'việc Meeting → tuyến Vi phạm');
    assert(ma(() => gv.xemMeeting(P.cpManager, x.mid, 'xu_ly_id')) === 403, 'Head chi nhánh khác: 403');
  }));

  check('PR-D · sosMo: HV còn việc phối hợp SOS chờ làm (lượt huỷ không tính) + tuyến của lượt (hạn) — số, màu trên tab "Tình hình học tập" của lớp', thu(() => {
    const v = one(`SELECT x.student_id AS sid, e.class_id AS cid FROM sos_coordination_actions x JOIN enrollments e ON e.student_id = x.student_id AND e.status = 'active'
      JOIN assessment_attempts a ON a.id = x.attempt_id AND a.status != 'cancelled' WHERE x.status = 'pending' LIMIT 1`);
    assert(v, 'dữ liệu thử có HV còn việc SOS');
    const bang = () => { xoaNho(); return board.bangYThucLop(loadPrincipal(1), v.cid); };
    const mo = () => (bang().sosMo as any[]).some((x) => x.hv === v.sid);
    assert(mo(), 'còn việc: có trong danh sách');
    assert(tuyen.chuoiYThucLop(loadPrincipal(1), bang()).some((c: any) => c.loai === 'phoi_hop' && c.em === v.sid && c.dangO), 'có tuyến của lượt');
    conn.prepare("UPDATE assessment_attempts SET status = 'cancelled' WHERE id IN (SELECT attempt_id FROM sos_coordination_actions WHERE student_id = ?)").run(v.sid);
    assert(!mo(), 'lượt huỷ: không đếm');
  }));
  check('PR-D · lần có Meeting: đang chờ tới khi TVV báo PH xong VÀ meeting xong (thứ tự nào cũng vậy); mỗi vi phạm đúng một nơi; hồ sơ lớp có tuyến của lần còn meeting', thu(() => {
    const { bangYThucLop } = board;
    for (const tvvTruoc of [true, false]) {
      const x = lanRp4();
      const [xep, kq] = phan(x.mid);
      const dong = () => { xoaNho(); return xu.yThucHocVien(gvcn, x.sid, { phamVi: 'tat-ca' }).dongThoiGian as any[]; };
      const lan = () => dong().find((r) => r.loai === 'xu-ly' && r.id === x.mid);
      const baoXong = () => { conn.prepare("UPDATE viec_bao_ph SET trang_thai = 'xong' WHERE measure_id = ?").run(x.mid); };
      /* Chốt lúc 0h–7h sáng (giờ VN): ngày của lần theo giờ VN, không lùi một hôm. */
      conn.prepare('UPDATE discipline_measures SET performed_on = NULL, created_at = ? WHERE id = ?').run(`${addDays(TODAY, -1)}T18:30:00.000Z`, x.mid);
      assert(lan().ngay === TODAY, `ngày của lần theo giờ VN: ${lan().ngay}`);
      const hopXong = () => { for (const r of [xep, kq]) conn.prepare("UPDATE meeting_phan SET trang_thai = 'xong' WHERE id = ?").run(r.id); };
      assert(lan().dangCho && lan().hopMo, 'vừa chốt: đang chờ, còn meeting');
      assert(!dong().find((r) => r.loai === 'vi-pham' && r.id === x.vp).dangCho, 'vi phạm của lần chỉ hiện trong dòng của lần');
      (tvvTruoc ? baoXong : hopXong)();
      assert(lan().dangCho && !laDongLs(lan()), tvvTruoc ? 'TVV xong, meeting chưa xong: còn chờ' : 'meeting xong, TVV chưa báo: còn chờ');
      if (tvvTruoc) {
        xoaNho();
        const b = bangYThucLop(gvcn, classId('MB FT 101')); xoaNho();
        assert(tuyen.chuoiYThucLop(gvcn, b).some((c: any) => c.loai === 'vi_pham' && c.khoa === String(x.mid)), 'hồ sơ lớp: vẫn có chuỗi bước của lần còn meeting');
      }
      (tvvTruoc ? hopXong : baoXong)();
      assert(!lan().dangCho && laDongLs(lan()), 'cả hai xong: vào Lịch sử');
      conn.prepare(`INSERT INTO yeu_cau_duyet (loai, phan_loai, doi_tuong_loai, doi_tuong_id, han_duyet, trang_thai, tao_luc) VALUES ('thu_hoi_y_thuc', 'can_quyet', 'discipline_measure', ?, ?, 'cho', ?)`).run(x.mid, TODAY, `${TODAY}T02:00:00.000Z`);
      assert(lan().dangCho && !laDongLs(lan()), 'đang xin thu hồi: về đang chờ (chờ Head)');
    }
  }));

  check('N282-2 · Ngoài thang Meeting CX: gửi Head → chưa sinh; Head duyệt → sinh hai phần; Huỷ quyết định duyệt → gỡ; bậc không Meeting (WL3) → không sinh', thu(() => {
    const x = deXuat('meeting_cx');
    assert(phan(x.mid).length === 0, 'chờ Head: chưa sinh');
    yc.duyetYeuCau(P.mbManager, x.the());
    xoaNho();
    assert(phan(x.mid).length === 2, 'Head duyệt: sinh hai phần');
    yc.huyQuyetDinh(P.mbManager, x.the());
    xoaNho();
    assert(phan(x.mid).length === 0 && one('SELECT status FROM discipline_measures WHERE id = ?', x.mid).status === 'cho_duyet', 'Huỷ quyết định: gỡ, lần về chờ duyệt');
    yc.duyetYeuCau(P.mbManager, x.the());
    xoaNho();
    assert(phan(x.mid).length === 2, 'duyệt lại: việc trở lại');
    const w = deXuat('wl_3');
    yc.duyetYeuCau(P.mbManager, w.the());
    xoaNho();
    assert(phan(w.mid).length === 0 && one('SELECT status FROM discipline_measures WHERE id = ?', w.mid).status === 'done', 'WL3: không Meeting');
  }));

  check('N282-3 · Thu hồi → phần chưa xong "Đã bỏ" + lịch sử lý do; Hoàn tác thu hồi → mở lại; phần đã xong giữ', thu(() => {
    const x = lanRp4();
    const [xep, kq] = phan(x.mid);
    xoaNho();
    gv.xongPhanMeeting(P.admin, xep.id, { ngayGio: `${TODAY} 09:00`, ketQua: null });
    const nd = buoc(P.admin, x.mid).find((b) => b.khoa === 'meeting:xep_lich')?.noiDung;
    assert(/^\*\*Meeting \d\d\/\d\d\/\d\d · 09:00\*\*$/.test(nd), `mốc meeting dd/mm/yy (K7): ${nd}`);
    xu.thuHoiXuLy(gvcn, x.mid, { lyDo: 'GVCN ghi nhầm bậc xử lý cho HV', baoLai: false });
    xoaNho();
    const sau = phan(x.mid);
    assert(sau[0].trang_thai === 'xong' && sau[1].trang_thai === 'bo', `xong giữ · mở bỏ: ${sau.map((r) => r.trang_thai)}`);
    const lan = one(`SELECT cu, moi FROM viec_giao_lan WHERE loai = 'meeting' AND ref_id = ? AND truong = 'he_thong_bo'`, kq.id);
    assert(lan?.cu === 'system_thu_hoi' && /thu hồi/i.test(lan.moi ?? ''), JSON.stringify(lan));
    assert(buoc(gvcn, x.mid).find((b) => b.khoa === 'meeting:ket_qua')?.trangThai === 'bo', 'tuyến: bước Kết quả ✕');
    xu.hoanTacThuHoi(gvcn, x.mid);
    xoaNho();
    assert(phan(x.mid)[1].trang_thai === 'mo' && one(`SELECT 1 FROM viec_giao_lan WHERE loai = 'meeting' AND ref_id = ? AND truong = 'he_thong_mo'`, kq.id), 'Hoàn tác: mở lại');
  }));

  check('N282-4 · Hoàn tác lần xử lý (≤ 60 giây): phần chưa ai ghi → gỡ cùng; Kết quả đã có → chặn (dùng Thu hồi)', thu(() => {
    const x = lanRp4();
    const ids = phan(x.mid).map((r) => r.id);
    xu.hoanTacXuLy(gvcn, x.mid);
    xoaNho();
    assert(phan(x.mid).length === 0 && !one(`SELECT 1 FROM viec_theo_doi WHERE loai = 'meeting' AND ref_id IN (${ids.join(',')})`), 'gỡ phần + người theo dõi');
    const y = lanRp4();
    xoaNho();
    gv.xongPhanMeeting(P.admin, phan(y.mid)[1].id, { ketQua: 'Đã meeting với PH, HV cam kết' });
    assert(ma(() => xu.hoanTacXuLy(gvcn, y.mid)) === 400 && phan(y.mid).length === 2, 'chặn khi Meeting có kết quả');
  }));

  check('N282-18 · Hoàn tác lần xử lý (≤ 60 giây) khi phần Meeting đã có người ghi (bình luận / mô tả / đổi hạn / meeting đã huỷ từ trước / ảnh / việc con) → 400, mọi thứ còn nguyên; lần bên cạnh chưa ai ghi → hoàn tác như cũ', thu(() => {
    const anh = (mid: number) => JSON.stringify([one('SELECT status FROM discipline_measures WHERE id = ?', mid), phan(mid), ...['viec_giao_lan:ref_id', 'viec_han_lan:viec_id', 'viec_mo_ta:ref_id', 'viec_binh_luan:ref_id'].map((x) => {
      const [b, c] = x.split(':');
      return all(`SELECT * FROM ${b} WHERE loai = 'meeting' AND ${c} IN (SELECT id FROM meeting_phan WHERE xu_ly_id = ?)`, mid);
    }), all(`SELECT * FROM attachments WHERE owner_type = 'gv_meeting' AND owner_id IN (SELECT id FROM meeting_phan WHERE xu_ly_id = ?)`, mid),
    all(`SELECT id, cha_id FROM tasks WHERE cha_loai = 'meeting' AND cha_id IN (SELECT id FROM meeting_phan WHERE xu_ly_id = ?)`, mid)]);
    const ghi: [string, (id: number) => unknown][] = [
      ['bình luận', (id) => bl.vietBinhLuan(P.admin, 'meeting', id, { noiDung: 'PH rảnh sau 18:00' })],
      ['mô tả', (id) => gv.suaMoTa(P.admin, 'meeting', id, { moTa: 'Meeting về việc đi trễ', moTaCu: null })],
      ['đổi hạn', (id) => gv.suaHan(P.admin, 'meeting', id, { han: addDays(TODAY, 9), hanCu: null })],
      ['meeting đã huỷ từ trước', (id) => hopDaHuy(conn, id, P.admin.userId, 'PH xin dời')],
      ['ảnh', (id) => attachments.addLink(P.admin, { ownerType: 'gv_meeting', ownerId: id, url: 'https://example.com/anh', displayName: 'Ảnh' })],
      ['việc con', (id) => conn.prepare(`INSERT INTO tasks (code, title, created_by, created_at, updated_at, cha_loai, cha_id) VALUES ('N282-VC', 'Gọi PH', ?, ?, ?, 'meeting', ?)`).run(P.admin.userId, TODAY, TODAY, id)],
    ];
    for (const [ten, lam] of ghi) {
      const x = lanRp4();
      lam(phan(x.mid)[0].id);
      xoaNho();
      const truoc = anh(x.mid);
      let loi: any = null;
      try { xu.hoanTacXuLy(gvcn, x.mid); } catch (e) { loi = e; }
      xoaNho();
      assert(loi?.status === 400 && /Thu hồi/.test(loi.message) && anh(x.mid) === truoc, `${ten}: ${loi?.status} ${loi?.message}`);
    }
    const y = lanRp4();
    xu.hoanTacXuLy(gvcn, y.mid);
    xoaNho();
    assert(!phan(y.mid).length && !one('SELECT 1 FROM discipline_measures WHERE id = ?', y.mid), 'chưa ai ghi: gỡ hẳn');
  }));

  check('N282-19 · Xếp lịch đã xong rồi lần xử lý bị thu hồi: bỏ Hoàn thành (nút panel) → 409, không nút, phần vẫn xong; Hoàn tác thu hồi → mở lại như thường; phần bỏ vì quá hạn 30 ngày khi lần còn hiệu lực không mang cờ hết hiệu lực', thu(() => {
    const x = lanRp4();
    const [xep, kq] = phan(x.mid);
    xoaNho();
    ht.hoanThanhViec(P.admin, 'meeting', xep.id, { xong: true });
    xoaNho();
    xu.thuHoiXuLy(gvcn, x.mid, { lyDo: 'GVCN ghi nhầm bậc xử lý cho HV', baoLai: false });
    const khoi = (id: number) => { xoaNho(); const g = gv.xemGiaoViec(P.admin, 'meeting', id); xoaNho(); return g; };
    assert(ma(() => ht.hoanThanhViec(P.admin, 'meeting', xep.id, { xong: false })) === 409 && ma(() => gv.moLaiPhanMeeting(P.admin, xep.id)) === 409, 'lần đã thu hồi: 409');
    assert(phan(x.mid)[0].trang_thai === 'xong' && khoi(xep.id).hoanThanh.xong && khoi(xep.id).hoanThanh.coThe === false, 'vẫn xong, không nút mở lại');
    assert(khoi(kq.id).meeting.hetHieuLuc === true, 'phần bỏ vì thu hồi: cờ hết hiệu lực');
    xu.hoanTacThuHoi(gvcn, x.mid);
    assert(khoi(xep.id).hoanThanh.coThe === true, 'Hoàn tác thu hồi: có nút');
    ht.hoanThanhViec(P.admin, 'meeting', xep.id, { xong: false });
    xoaNho();
    assert(phan(x.mid).every((r) => r.trang_thai === 'mo'), 'mở lại như thường');
    qh.dongQuaHan30([xep, kq].map((r) => ({ kieu: `meeting_${r.phan}`, khoa: `meeting_${r.phan}:${r.id}`, han: addDays(TODAY, -40), nguoi: null })), { homNay: TODAY, lyDo: 'qua_han_30', ghi: true, chuong: false });
    const m = khoi(kq.id).meeting;
    assert(m.trangThai === 'bo' && m.hetHieuLuc === false, `quá hạn 30 ngày: ${m.trangThai} ${m.hetHieuLuc}`);
  }));

  check('N282-5 · Kết quả meeting xong → Xếp lịch meeting tự xong (N67); tuyến Vi phạm có hai bước Meeting sau Trao đổi với PH, "Xong n/N" chỉ đủ khi mọi bước xong', thu(() => {
    const x = lanRp4();
    const b0 = buoc(P.admin, x.mid);
    const k = b0.map((b) => b.khoa);
    assert(k.includes('bao_ph') && k.indexOf('meeting:xep_lich') > k.indexOf('bao_ph') && k.indexOf('meeting:ket_qua') > k.indexOf('meeting:xep_lich'), k.join(','));
    assert(b0.find((b) => b.khoa === 'meeting:xep_lich').viec?.loai === 'meeting' && b0.find((b) => b.khoa === 'meeting:ket_qua').trangThai === 'dang', 'bước mở panel, đang');
    const [xep, kq] = phan(x.mid);
    xoaNho();
    gv.xongPhanMeeting(P.admin, kq.id, { ketQua: 'Đã meeting với PH, HV cam kết' });
    xoaNho();
    const sau = phan(x.mid);
    assert(sau[0].trang_thai === 'xong' && sau[0].xong_boi === null && sau[1].trang_thai === 'xong', 'Xếp lịch tự xong');
    assert(one(`SELECT 1 FROM viec_giao_lan WHERE loai = 'meeting' AND ref_id = ? AND truong = 'tu_xong'`, xep.id), 'lịch sử tự xong');
    const b1 = buoc(P.admin, x.mid);
    assert(b1.find((b) => b.khoa === 'meeting:ket_qua').trangThai === 'xong' && b1.find((b) => b.khoa === 'bao_ph').trangThai !== 'xong', 'báo PH chưa xong → tuyến chưa xong');
    /* Hoàn tác Kết quả → Xếp lịch tự xong về mở. */
    gv.moLaiPhanMeeting(P.admin, kq.id);
    xoaNho();
    assert(phan(x.mid).every((r) => r.trang_thai === 'mo'), 'Hoàn tác: cả hai mở lại');
  }));

  check('N282-6 · Công việc: dòng Meeting vi phạm của người giữ — panel theo lần xử lý (`xuLyId`); BPXL không nhận bậc (PR-C); nhóm Meeting như SOS', thu(() => {
    const x = lanRp4();
    const [xep] = phan(x.mid);
    xoaNho();
    const nguoi = loadPrincipal(gv.nguoiMeeting('xep_lich', xep.branch_id, xep.nguoi_luat, one('SELECT consultant_user_id u FROM students WHERE id = ?', x.sid).u, true).u);
    xoaNho();
    const k = gv.xemGiaoViec(nguoi, 'meeting', xep.id);
    assert(k.meeting?.xuLyId === x.mid && k.meeting?.phoiHopId === null && !/RP 2\.1/.test(JSON.stringify(k)) && k.viPham === null && (k.viecChinh === null || (!k.viecChinh.bac && !k.viecChinh.tep.length && !k.viecChinh.coTheSua)), JSON.stringify({ m: k.meeting, t: k.tieuDe }));
    /* H1: dòng Công việc của người giữ mang `xuLyId` (web mở panel Meeting theo lần) — Kết quả xong (Xếp lịch tự xong) → rời Công việc. */
    const dong = () => (mw.myWork(nguoi).groups as any[]).flatMap((g) => g.items).filter((i: any) => i.xuLyId === x.mid);
    xoaNho();
    assert(dong().length >= 1 && dong().every((i: any) => mucCuaViec(i) === 'vi-pham' && mucCuaViec({ ...i, xuLyId: undefined }) !== 'vi-pham'), 'dòng ở Công việc người giữ, mục Vi phạm (SOS ở mục cũ)');
    /* PR-D: cùng việc đó mở từ "Việc cần làm" của hồ sơ HV phải đủ khoá để vào panel Meeting (trước mở nhầm panel Phối hợp SOS cả lớp). */
    const hs = viecCuaHocVien(nguoi, x.sid, { rows: [] }, { trangThaiEm: 'active', lopId: null, chuongTrinh: null, yThuc: null, miniTest: null, dai: null } as any);
    const hop = [...hs.cuaBan, ...hs.nguoiKhac].filter((v: any) => v.key.startsWith('meeting_') && v.xuLyId === x.mid);
    assert(hop.length >= 1 && hop.every((v: any) => v.viecId && dong().some((i: any) => i.key === v.key)), 'hồ sơ HV: việc meeting mang `xuLyId`, cùng khoá Công việc');
    gv.xongPhanMeeting(P.admin, phan(x.mid)[1].id, { ketQua: 'Đã meeting với PH, HV cam kết' });
    xoaNho();
    assert(dong().length === 0, 'xong → rời Công việc');
  }));

  check('N282-9 · Bình luận ở Meeting vi phạm (như mọi việc): QT viết, người giữ đọc + viết; Head chi nhánh khác 403', thu(() => {
    const x = lanRp4();
    const [xep] = phan(x.mid);
    xoaNho();
    const giu = loadPrincipal(gv.nguoiMeeting('xep_lich', xep.branch_id, xep.nguoi_luat, one('SELECT consultant_user_id u FROM students WHERE id = ?', x.sid).u, true).u);
    xoaNho();
    bl.vietBinhLuan(P.admin, 'meeting', xep.id, { noiDung: 'PH rảnh sau 18:00' });
    xoaNho();
    bl.vietBinhLuan(giu, 'meeting', xep.id, { noiDung: 'Đã hẹn 19:00 thứ Năm' });
    xoaNho();
    assert(bl.dsBinhLuan(giu, 'meeting', xep.id).length === 2, 'người giữ đọc đủ hai dòng');
    assert(ma(() => bl.dsBinhLuan(P.cpManager, 'meeting', xep.id)) === 403 && ma(() => bl.vietBinhLuan(P.cpManager, 'meeting', xep.id, { noiDung: 'x' })) === 403, 'Head chi nhánh khác 403');
  }));

  check('N282-10 · Thu hồi rồi có lịch sử khác chen vào (sửa Mô tả) → Hoàn tác vẫn mở lại; meeting đã huỷ trước khi thu hồi → Hoàn tác giữ "Huỷ meeting", Khôi phục meeting được', thu(() => {
    const x = lanRp4();
    const [xep] = phan(x.mid);
    xoaNho();
    xu.thuHoiXuLy(gvcn, x.mid, { lyDo: 'GVCN ghi nhầm bậc xử lý cho HV', baoLai: false });
    xoaNho();
    gv.suaMoTa(P.admin, 'meeting', xep.id, { moTa: 'Ghi thêm sau khi thu hồi', moTaCu: null });
    xoaNho();
    xu.hoanTacThuHoi(gvcn, x.mid);
    xoaNho();
    assert(phan(x.mid).every((r) => r.trang_thai === 'mo'), `cả hai mở lại: ${phan(x.mid).map((r) => r.trang_thai)}`);
    const y = lanRp4();
    const [xepY] = phan(y.mid);
    xoaNho();
    hopDaHuy(conn, xepY.id, P.admin.userId, 'PH xin dời');
    xoaNho();
    xu.thuHoiXuLy(gvcn, y.mid, { lyDo: 'GVCN ghi nhầm bậc xử lý cho HV', baoLai: false });
    xoaNho();
    assert(ma(() => gv.khoiPhucHop(P.admin, xepY.id)) === 409 && phan(y.mid).every((r) => r.trang_thai === 'bo'), 'lần đã thu hồi: không khôi phục meeting');
    assert(gv.xemGiaoViec(P.admin, 'meeting', xepY.id).meeting.coTheKhoiPhuc === false, 'không nút Khôi phục meeting');
    xoaNho();
    xu.hoanTacThuHoi(gvcn, y.mid);
    xoaNho();
    assert(phan(y.mid).every((r) => r.trang_thai === 'bo') && gv.xemGiaoViec(P.admin, 'meeting', xepY.id).meeting.coTheKhoiPhuc === true, 'vẫn Huỷ meeting, có nút');
    xoaNho();
    gv.khoiPhucHop(P.admin, xepY.id);
    xoaNho();
    assert(phan(y.mid).every((r) => r.trang_thai === 'mo'), 'Khôi phục meeting: mở lại');
  }));

  check('N282-11 · Khôi phục lần đã thu hồi → Meeting mở lại; Hoàn tác Khôi phục → Meeting về "Đã bỏ" như trước', thu(() => {
    const x = lanRp4();
    xu.thuHoiXuLy(gvcn, x.mid, { lyDo: 'GVCN ghi nhầm bậc xử lý cho HV', baoLai: false });
    xoaNho();
    const anh = () => JSON.stringify([phan(x.mid), all(`SELECT * FROM viec_giao_lan WHERE loai = 'meeting' AND ref_id IN (SELECT id FROM meeting_phan WHERE xu_ly_id = ?) ORDER BY id`, x.mid)]);
    const truoc = anh();
    xu.khoiPhucThuHoi(gvcn, x.mid);
    xoaNho();
    assert(phan(x.mid).every((r) => r.trang_thai === 'mo'), 'Khôi phục: mở lại');
    xu.hoanTacKhoiPhucThuHoi(gvcn, x.mid);
    xoaNho();
    assert(one('SELECT status FROM discipline_measures WHERE id = ?', x.mid).status === 'thu_hoi' && anh() === truoc, `y như trước Khôi phục: ${phan(x.mid).map((r) => r.trang_thai)}`);
  }));

  check('N282-12 · Huỷ quyết định duyệt: Meeting đã có bình luận / Mô tả / lịch meeting → vẫn huỷ, phần chưa xong "Đã bỏ", chữ giữ; duyệt lại → mở lại; đã có kết quả → chặn, chỉ đường Thu hồi', thu(() => {
    for (const ghi of [
      (id: number) => bl.vietBinhLuan(P.admin, 'meeting', id, { noiDung: 'PH rảnh sau 18:00' }),
      (id: number) => gv.suaMoTa(P.admin, 'meeting', id, { moTa: 'Meeting về việc đi trễ', moTaCu: null }),
      (id: number) => gv.xongPhanMeeting(P.admin, id, { ngayGio: `${TODAY} 18:00` }),
    ]) {
      const x = deXuat('meeting_cx');
      yc.duyetYeuCau(P.mbManager, x.the());
      xoaNho();
      const [xep, kq] = phan(x.mid);
      ghi(xep.id);
      const daXep = phan(x.mid)[0].trang_thai === 'xong';
      xoaNho();
      yc.huyQuyetDinh(P.mbManager, x.the());
      xoaNho();
      const sau = phan(x.mid);
      assert(sau.length === 2 && sau[0].id === xep.id && sau[0].trang_thai === (daXep ? 'xong' : 'bo') && sau[1].trang_thai === 'bo', `sau huỷ: ${sau.map((r) => r.trang_thai)}`);
      assert(one('SELECT status FROM discipline_measures WHERE id = ?', x.mid).status === 'cho_duyet', 'lần xử lý về chờ duyệt');
      assert(one(`SELECT 1 FROM viec_giao_lan WHERE loai = 'meeting' AND ref_id = ? AND truong = 'he_thong_bo' AND cu = 'system_huy_duyet'`, kq.id), 'lịch sử ghi lý do');
      yc.duyetYeuCau(P.mbManager, x.the());
      xoaNho();
      const lai = phan(x.mid);
      assert(lai.length === 2 && lai[0].id === xep.id && lai[0].trang_thai === (daXep ? 'xong' : 'mo') && lai[1].trang_thai === 'mo', `duyệt lại: ${lai.map((r) => r.trang_thai)}`);
      assert(daXep ? lai[0].ngay_gio === `${TODAY} 18:00` : !!one(`SELECT 1 FROM viec_binh_luan WHERE loai = 'meeting' AND ref_id = ?1 UNION ALL SELECT 1 FROM viec_mo_ta WHERE loai = 'meeting' AND ref_id = ?1`, xep.id), 'chữ / lịch meeting còn');
    }
    const y = deXuat('meeting_cx');
    yc.duyetYeuCau(P.mbManager, y.the());
    xoaNho();
    gv.xongPhanMeeting(P.admin, phan(y.mid)[1].id, { ketQua: 'Đã meeting, PH đồng ý' });
    xoaNho();
    let loi = '';
    try { yc.huyQuyetDinh(P.mbManager, y.the()); } catch (e: any) { loi = e.message; }
    xoaNho();
    assert(/Thu hồi/.test(loi) && phan(y.mid).every((r) => r.trang_thai === 'xong'), `có kết quả: ${loi}`);
  }));

  check('N282-16 · Head huỷ quyết định (Meeting đã có bình luận) rồi người gửi rút đề xuất → phần Meeting gỡ cùng lần xử lý, không sót cho id dùng lại', thu(() => {
    const x = deXuat('meeting_cx');
    yc.duyetYeuCau(P.mbManager, x.the());
    xoaNho();
    const id = phan(x.mid)[0].id;
    bl.vietBinhLuan(P.admin, 'meeting', id, { noiDung: 'PH rảnh sau 18:00' });
    xoaNho();
    yc.huyQuyetDinh(P.mbManager, x.the());
    xoaNho();
    yc.rutYeuCau(gvcn, x.the());
    xoaNho();
    assert(!one('SELECT 1 FROM discipline_measures WHERE id = ?', x.mid) && !phan(x.mid).length && !one(`SELECT 1 FROM viec_binh_luan WHERE loai = 'meeting' AND ref_id = ?`, id), 'gỡ hết');
  }));

  check('N282-13 · Lần đã huỷ vào Thùng rác rồi khôi phục khi id cũ đã có lần khác → phần Meeting + lịch sử theo id mới', thu(() => {
    const x = lanRp4();
    const cn = phan(x.mid)[0].branch_id;
    conn.prepare("UPDATE discipline_measures SET status = 'huy', updated_at = ? WHERE id = ?").run(`${addDays(TODAY, -10)}T03:00:00.000Z`, x.mid);
    conn.prepare("UPDATE meeting_phan SET trang_thai = 'bo' WHERE xu_ly_id = ?").run(x.mid);
    xoaNho();
    tqh.tuyenQuaHanChiNhanh(cn, TODAY);
    xoaNho();
    const rac = one("SELECT id FROM thung_rac WHERE loai = 'xu_ly' AND doi_tuong_id = ? ORDER BY id DESC", x.mid);
    assert(rac && phan(x.mid).length === 0 && !one('SELECT 1 FROM discipline_measures WHERE id = ?', x.mid), 'vào Thùng rác cùng phần Meeting');
    /* Lần khác nhận lại id cũ. */
    const cot = all('PRAGMA table_info(discipline_measures)').map((c) => c.name as string).filter((c) => c !== 'id').join(', ');
    conn.exec(`INSERT INTO discipline_measures (id, ${cot}) SELECT ${x.mid}, ${cot} FROM discipline_measures ORDER BY id LIMIT 1`);
    const k = khoiPhucRac(P.admin, rac.id);
    xoaNho();
    assert(k.doiTuongId !== x.mid && phan(x.mid).length === 0 && phan(k.doiTuongId).length === 2, `theo id mới: cũ ${phan(x.mid).length} · mới ${phan(k.doiTuongId).length}`);
  }));

  check('N282-14 · HV Lưu trữ đóng Meeting, thu hồi lần xử lý trong lúc đó → Hoàn tác Tạm dừng không mở lại; Hoàn tác thu hồi mới mở lại; lần còn hiệu lực → mở lại như thường', thu(() => {
    const x = lanRp4(), con = lanRp4();
    const d = luu.dongViecLuuTru(null, x.sid, TODAY, null), dCon = luu.dongViecLuuTru(null, con.sid, TODAY, null);
    assert(phan(x.mid).every((r) => r.trang_thai === 'bo'), 'Lưu trữ đóng hai phần');
    xoaNho();
    xu.thuHoiXuLy(P.admin, x.mid, { lyDo: 'Ghi nhầm lần xử lý của HV', baoLai: false });
    luu.moLaiViecLuuTru(null, x.sid, d); luu.moLaiViecLuuTru(null, con.sid, dCon);
    xoaNho();
    assert(phan(x.mid).every((r) => r.trang_thai === 'bo'), `lần đã thu hồi: ${phan(x.mid).map((r) => r.trang_thai)}`);
    assert(phan(con.mid).every((r) => r.trang_thai === 'mo'), `lần còn hiệu lực: ${phan(con.mid).map((r) => r.trang_thai)}`);
    xu.hoanTacThuHoi(P.admin, x.mid);
    xoaNho();
    assert(phan(x.mid).every((r) => r.trang_thai === 'mo'), `Hoàn tác thu hồi: ${phan(x.mid).map((r) => r.trang_thai)}`);
  }));

  check('N282-17 · Agent bấm thử: kết quả meeting báo GVCN (mở hồ sơ, tab Ý thức); ghi chú máy tự điền không hiện là "Ghi chú GVCN"; tuyến chờ xử lý / chờ Head có sẵn hai bước meeting; mở việc theo khoá đúng phần meeting', thu(() => {
    const x = lanRp4();
    const kq = phan(x.mid)[1];
    const boiCanh = () => { xoaNho(); return gv.xemMeeting(P.admin, x.mid, 'xu_ly_id').boiCanh; };
    assert(boiCanh().ghiChu === 'Nhắc nhở và hẹn meeting phụ huynh', `GVCN gõ → hiện: ${boiCanh().ghiChu}`);
    conn.prepare('UPDATE discipline_measures SET note = ? WHERE id = ?').run('**RP 2.1 + M** · Không làm bài N282', x.mid);
    assert(boiCanh().ghiChu === null, `máy tự điền → không hiện: ${boiCanh().ghiChu}`);
    xoaNho();
    /* Khoá ghi nhầm phần (chuông chỉ có id) → dòng đúng phần Kết quả, đủ HV + lớp. */
    const d = mv.moViecTheoKhoa(P.admin, `meeting_xep_lich:${kq.id}`);
    assert(d.group === 'meeting_ket_qua' && d.xuLyId === x.mid && d.studentId === x.sid && d.studentName && d.classCode === 'MB FT 101', JSON.stringify(d));
    const moc = one('SELECT COALESCE(MAX(id), 0) n FROM notifications').n;
    gv.xongPhanMeeting(P.admin, kq.id, { ketQua: 'Đã meeting với PH, HV cam kết' });
    const tin = all('SELECT duong FROM notifications WHERE id > ? AND user_id = ?', moc, gvcn.userId);
    assert(tin.length === 1 && tin[0].duong === `/cong-viec?theo-doi=meeting:${kq.id}`, `tin GVCN mở panel việc (N295): ${JSON.stringify(tin)}`);
    /* Tuyến trước khi sinh việc. */
    const hop = (bs: any[]) => bs.filter((b) => b.khoa.startsWith('meeting:')).map((b) => [b.khoa, b.trangThai, b.chiTiet, b.viec ?? null]);
    const mau = (chu: string) => JSON.stringify([['meeting:xep_lich', 'cho', chu, null], ['meeting:ket_qua', 'cho', chu, null]]);
    const e = emMoi();
    const choXuLy = () => { xoaNho(); const b = tuyen.dungTuyen(P.admin, { loai: 'vi_pham', khoa: `em${e.sid}` })?.buoc ?? []; xoaNho(); return b; };
    assert(!hop(choXuLy()).length, 'bậc kế không có Meeting → không bước meeting');
    xu.khaiBac(gvcn, e.sid, { bac: 3, ghiChu: 'WL1 theo hồ sơ cũ' });
    for (let i = 0; i < 2; i++) viol.recordViolation(P.subjectTeacher, { studentId: e.sid, category: 'homework', ten: `Không làm bài N282 ${i}`, occurredOn: addDays(TODAY, -1) });
    assert(JSON.stringify(hop(choXuLy())) === mau('sau khi xử lý'), `chờ xử lý: ${JSON.stringify(choXuLy().map((b: any) => [b.khoa, b.chiTiet]))}`);
    assert(JSON.stringify(hop(buoc(P.admin, deXuat('meeting_cx').mid))) === mau('sau khi Head duyệt'), 'chờ Head duyệt');
    assert(!hop(buoc(P.admin, deXuat('wl_3').mid)).length, 'WL3 chờ duyệt: không bước meeting');
  }));

  /** CX mới một vai ở chi nhánh `cn` (dòng thẳng, trong giao dịch của phép kiểm). */
  const vaiCx = (uid: number, cn: string) => conn.prepare(`INSERT INTO user_roles (user_id, role_id, branch_id, status, created_at) SELECT ?, r.id, b.id, 'active', ? FROM roles r, branches b WHERE r.key = 'cx' AND b.code = ?`)
    .run(uid, new Date().toISOString(), cn);
  const nguoiMoi = (ten: string, cn: string) => {
    const id = Number(conn.prepare(`INSERT INTO users (code, full_name, status, created_at) VALUES (?, ?, 'active', ?)`).run(`n282-${ten}`, `N282 ${ten}`, new Date().toISOString()).lastInsertRowid);
    vaiCx(id, cn);
    xoaNho();
    return id;
  };
  const cnId = (ma2: string) => one('SELECT id FROM branches WHERE code = ?', ma2).id as number;
  /** HV sang chi nhánh khác như chuyển lớp: ghi danh cũ đóng, hồ sơ sang CN mới, rồi đường chung `sauDoiChiNhanhEm`. */
  const doiCn = (sid: number, cn: string) => {
    conn.prepare("UPDATE enrollments SET status = 'ended' WHERE student_id = ? AND status = 'active'").run(sid);
    conn.prepare('UPDATE students SET branch_id = ? WHERE id = ?').run(cnId(cn), sid);
    xoaNho();
    gv.sauDoiChiNhanhEm([sid], P.admin.userId);
    xoaNho();
  };
  const cxTheo = (id: number) => all(`SELECT user_id u FROM viec_theo_doi WHERE loai = 'meeting' AND ref_id = ? AND nguon = 'cx' AND them_boi IS NULL ORDER BY user_id`, id).map((r) => r.u as number);

  check('N282-20 · Huỷ quyết định (đã có bình luận) → HV đổi chi nhánh, nhiều ngày sau duyệt lại: hạn tính từ lúc duyệt, đúng chi nhánh, đúng người, CX mới theo dõi; Hoàn tác thu hồi giữ hạn + người', thu(() => {
    const cxCp = nguoiMoi('cx-cp', 'CP');
    const x = deXuat('meeting_cx');
    yc.duyetYeuCau(P.mbManager, x.the());
    xoaNho();
    const [xep, kq] = phan(x.mid);
    bl.vietBinhLuan(P.admin, 'meeting', xep.id, { noiDung: 'PH rảnh sau 18:00' });
    const cu = addDays(TODAY, -20);
    conn.prepare('UPDATE meeting_phan SET tao_luc = ?, han_chon = CASE phan WHEN ? THEN ? END, phu_trach_id = CASE phan WHEN ? THEN ? END WHERE xu_ly_id = ?')
      .run(`${cu}T03:00:00.000Z`, 'ket_qua', addDays(TODAY, -10), 'ket_qua', P.mbManager.userId, x.mid);
    xoaNho();
    yc.huyQuyetDinh(P.mbManager, x.the());
    doiCn(x.sid, 'CP');
    yc.duyetYeuCau(P.admin, x.the());
    xoaNho();
    const lai = phan(x.mid);
    assert(lai.length === 2 && lai[0].id === xep.id && lai[1].id === kq.id && lai.every((r) => r.trang_thai === 'mo'), `mở lại: ${JSON.stringify(lai)}`);
    assert(lai.every((r) => r.tao_luc.slice(0, 10) >= addDays(TODAY, -1) && r.han_chon === null), `hạn mới: ${lai.map((r) => [r.tao_luc, r.han_chon])}`);
    assert(lai.every((r) => r.branch_id === cnId('CP')), `chi nhánh mới: ${lai.map((r) => r.branch_id)}`);
    assert(lai[1].phu_trach_id === null, 'người được giao không có vai ở chi nhánh mới → về người theo luật');
    for (const r of lai) assert(r.nguoi_luat === gv.chonNguoiLuat(r.phan, cnId('CP'), x.sid, true), `${r.phan}: người theo luật ở CP (${r.nguoi_luat})`);
    assert(lai.every((r) => cxTheo(r.id).includes(cxCp)), 'CX chi nhánh mới theo dõi');
    /* Thu hồi → Hoàn tác thu hồi, HV không đổi chi nhánh: hạn + người như trước. */
    const y = lanRp4();
    conn.prepare('UPDATE meeting_phan SET tao_luc = ? WHERE xu_ly_id = ?').run(`${addDays(TODAY, -3)}T03:00:00.000Z`, y.mid);
    const truoc = JSON.stringify(phan(y.mid));
    xu.thuHoiXuLy(gvcn, y.mid, { lyDo: 'GVCN ghi nhầm bậc xử lý cho HV', baoLai: false });
    xoaNho();
    xu.hoanTacThuHoi(gvcn, y.mid);
    xoaNho();
    assert(JSON.stringify(phan(y.mid)) === truoc, 'Hoàn tác thu hồi: y như trước (hạn, người, chi nhánh)');
    /* Thu hồi → HV đổi chi nhánh → Khôi phục: chi nhánh + CX mới, hạn giữ; Hoàn tác Khôi phục trả lại đúng. */
    xu.thuHoiXuLy(gvcn, y.mid, { lyDo: 'GVCN ghi nhầm bậc xử lý cho HV', baoLai: false });
    doiCn(y.sid, 'CP');
    const anh = () => JSON.stringify([phan(y.mid), all(`SELECT * FROM viec_theo_doi WHERE loai = 'meeting' AND ref_id IN (SELECT id FROM meeting_phan WHERE xu_ly_id = ?) ORDER BY ref_id, user_id`, y.mid)]);
    const thuHoi = anh();
    xu.khoiPhucThuHoi(P.admin, y.mid);
    xoaNho();
    assert(phan(y.mid).every((r) => r.trang_thai === 'mo' && r.branch_id === cnId('CP') && r.tao_luc.startsWith(addDays(TODAY, -3)) && cxTheo(r.id).includes(cxCp)), `Khôi phục: ${anh()}`);
    xu.hoanTacKhoiPhucThuHoi(P.admin, y.mid);
    xoaNho();
    assert(anh() === thuHoi, 'Hoàn tác Khôi phục: phần meeting + người theo dõi y như trước');
  }));

  check('N282-21 · CX theo dõi meeting vi phạm theo chi nhánh / vai HIỆN TẠI: HV đổi CN (A rời, B vào), gán / bỏ vai CX, người thêm tay giữ, người tự bỏ không thêm lại; meeting SOS và phần đã xong không đụng; hai câu cho cả lô', thu(() => {
    const cxA = nguoiMoi('cx-a', 'MB'), cxB = nguoiMoi('cx-b', 'CP'), tay = nguoiMoi('cx-tay', 'MB');
    const x = lanRp4();
    const [xep, kq] = phan(x.mid);
    assert(cxTheo(xep.id).includes(cxA) && !cxTheo(xep.id).includes(cxB), 'lúc sinh: CX MB');
    conn.prepare(`UPDATE viec_theo_doi SET them_boi = ? WHERE loai = 'meeting' AND ref_id = ? AND user_id = ?`).run(P.admin.userId, xep.id, tay);
    const sos = () => JSON.stringify(all(`SELECT t.* FROM viec_theo_doi t JOIN meeting_phan mp ON mp.id = t.ref_id WHERE t.loai = 'meeting' AND mp.xu_ly_id IS NULL ORDER BY t.ref_id, t.user_id`));
    const sosTruoc = sos();
    doiCn(x.sid, 'CP');
    for (const r of [xep, kq]) assert(!cxTheo(r.id).includes(cxA) && cxTheo(r.id).includes(cxB), `đổi CN: A rời, B vào (${r.phan}): ${cxTheo(r.id)}`);
    assert(one(`SELECT 1 FROM viec_theo_doi WHERE loai = 'meeting' AND ref_id = ? AND user_id = ?`, xep.id, tay), 'người thêm tay giữ');
    /* Gán vai CX mới ở CP → theo dõi; bỏ vai → rời. */
    const cxC = nguoiMoi('cx-c', 'CP');
    gv.theoDoiVaiBaoPh({ userId: cxC });
    assert(cxTheo(xep.id).includes(cxC) && cxTheo(kq.id).includes(cxC), 'gán vai CX: vào');
    conn.prepare("UPDATE user_roles SET status = 'ended' WHERE user_id = ?").run(cxC);
    xoaNho();
    gv.theoDoiVaiBaoPh({ userId: cxC });
    assert(!cxTheo(xep.id).includes(cxC) && cxTheo(xep.id).includes(cxB), 'bỏ vai: chỉ người đó rời');
    /* Tự bỏ theo dõi → đồng bộ không thêm lại. */
    gv.boTheoDoi(loadPrincipal(cxB), 'meeting', xep.id, cxB);
    xoaNho();
    gv.theoDoiVaiBaoPh({ studentIds: [x.sid] });
    gv.theoDoiVaiBaoPh({ userId: cxB });
    assert(!cxTheo(xep.id).includes(cxB) && cxTheo(kq.id).includes(cxB), 'đã tự bỏ → không thêm lại (phần kia giữ)');
    /* Phần đã xong giữ nguyên người theo dõi. */
    gv.xongPhanMeeting(P.admin, kq.id, { ketQua: 'Đã meeting, PH đồng ý' });
    const xong = JSON.stringify(cxTheo(kq.id));
    doiCn(x.sid, 'MB');
    assert(JSON.stringify(cxTheo(kq.id)) === xong, 'phần đã xong: không đổi');
    doiCn(x.sid, 'CP');
    const cxD = nguoiMoi('cx-d', 'MB');
    doiCn(x.sid, 'MB');
    gv.moLaiPhanMeeting(P.admin, kq.id);
    xoaNho();
    assert(phan(x.mid).every((r) => r.trang_thai === 'mo' && r.branch_id === cnId('MB') && cxTheo(r.id).includes(cxD) && !cxTheo(r.id).includes(cxB)), `Hoàn tác Hoàn thành sau đổi chi nhánh: ${cxTheo(kq.id)}`);
    assert(sos() === sosTruoc, 'meeting SOS: không đụng');
    /* Họp đã huỷ từ trước → HV đổi chi nhánh → Khôi phục họp: chi nhánh + CX hiện tại. */
    const h = lanRp4();
    hopDaHuy(conn, phan(h.mid)[0].id, P.admin.userId, 'PH bận, hẹn lại sau');
    doiCn(h.sid, 'CP');
    gv.khoiPhucHop(P.admin, phan(h.mid)[0].id);
    xoaNho();
    assert(phan(h.mid).every((r) => r.trang_thai === 'mo' && r.branch_id === cnId('CP') && !cxTheo(r.id).includes(cxA)) && cxTheo(phan(h.mid)[1].id).includes(cxB), 'khôi phục meeting sau đổi chi nhánh');
    /* Số câu không theo số HV. */
    const em = [lanRp4().sid, lanRp4().sid, lanRp4().sid];
    const dem = (ids: number[]) => { xoaNho(); const c0 = soCauSql(); gv.theoDoiVaiBaoPh({ studentIds: ids }); return soCauSql() - c0; };
    assert(dem(em) === dem(em.slice(0, 1)), 'không N+1');
  }));

  check('N282-15 · Đang theo dõi: dòng Meeting vi phạm của CX có HV (đầu panel)', thu(() => {
    const x = lanRp4();
    const cx = loadPrincipal(cxMb().find((u) => !phan(x.mid).some((r) => r.nguoi_luat === u)) ?? cxMb()[0]);
    const ds = gv.viecTheoDoi(cx).nhom.flatMap((g: any) => [...g.mo, ...g.vuaXong]).filter((y: any) => y.loai === 'meeting' && phan(x.mid).some((r) => r.id === y.refId));
    assert(ds.length && ds.every((y: any) => y.studentId === x.sid), JSON.stringify(ds.map((y: any) => [y.refId, y.studentId])));
  }));

  check('N282-8 · Tốc độ: GET /y-thuc/xu-ly/:id/meeting (panel hai phần + tuyến Vi phạm) ≤ trần `TRAN_MEETING_XU_LY`', thu(() => {
    const x = lanRp4();
    let n = 0;
    xoaNho();
    chayTrongRequest('GET', () => { const c0 = soCauSql(); const m = gv.xemMeeting(P.admin, x.mid, 'xu_ly_id'); tuyen.tuyenCuaViec(P.admin, 'meeting', m.phan[0].id); n = soCauSql() - c0; });
    assert(n <= TRAN_MEETING_XU_LY.cau, `${n} câu > trần ${TRAN_MEETING_XU_LY.cau}`);
  }));

  check('N282-7 · migrate: bảng cũ (phoi_hop_id NOT NULL, không xu_ly_id) → dựng lại giữ mọi dòng + id, view / trigger SOS còn; chạy lần hai không làm gì', thu(() => {
    const truoc = all('SELECT id, phoi_hop_id, phan FROM meeting_phan WHERE phoi_hop_id IS NOT NULL ORDER BY id');
    const trg = Object.keys(TRIGGER_SOS_CHA);
    /* Đưa bảng về dạng trước N282 (chỉ dòng SOS). */
    conn.exec('DROP VIEW IF EXISTS v_sos_cha_dem');
    for (const x of trg) conn.exec(`DROP TRIGGER IF EXISTS ${x}`);
    conn.exec(`CREATE TABLE mp_cu AS SELECT id, phoi_hop_id, phan, branch_id, trang_thai, ngay_gio, ket_qua, xong_boi, xong_luc, nhap_ho_boi, han_chon, phu_trach_id, giao_boi, giao_luc, tao_luc, nguoi_luat
      FROM meeting_phan WHERE phoi_hop_id IS NOT NULL`);
    conn.exec('DROP TABLE meeting_phan');
    conn.exec(`CREATE TABLE meeting_phan (id INTEGER PRIMARY KEY, phoi_hop_id INTEGER NOT NULL REFERENCES sos_coordination_actions(id), phan TEXT NOT NULL, branch_id INTEGER,
      trang_thai TEXT NOT NULL DEFAULT 'mo', ngay_gio TEXT, ket_qua TEXT, xong_boi INTEGER, xong_luc TEXT, nhap_ho_boi INTEGER, han_chon TEXT, phu_trach_id INTEGER, giao_boi INTEGER,
      giao_luc TEXT, tao_luc TEXT NOT NULL, nguoi_luat INTEGER)`);
    conn.exec('INSERT INTO meeting_phan SELECT * FROM mp_cu');
    conn.exec('DROP TABLE mp_cu');
    conn.exec(VIEW_SOS_CHA_DEM);
    for (const x of trg) conn.exec(TRIGGER_SOS_CHA[x]);
    const applied: string[] = [];
    migratePrN282(conn, applied);
    assert(applied.length === 1, `lần 1 chạy: ${applied}`);
    migratePrN282(conn, applied);
    assert(applied.length === 1, 'lần 2 không làm gì');
    const cot = all('PRAGMA table_info(meeting_phan)');
    assert(cot.some((c) => c.name === 'xu_ly_id') && cot.some((c) => c.name === 'student_id') && cot.find((c) => c.name === 'phoi_hop_id').notnull === 0, 'cột mới · phoi_hop_id trống được');
    const sau = all('SELECT id, phoi_hop_id, phan FROM meeting_phan ORDER BY id');
    assert(JSON.stringify(sau) === JSON.stringify(truoc), 'giữ mọi dòng + id');
    assert(!one('SELECT 1 FROM meeting_phan WHERE student_id IS NULL'), 'student_id điền từ dòng phối hợp');
    assert(trg.every((x) => one("SELECT 1 FROM sqlite_master WHERE type = 'trigger' AND name = ?", x)), 'trigger SOS còn');
    assert(one("SELECT 1 FROM sqlite_master WHERE type = 'index' AND name = 'uq_meeting_xu_ly'"), 'chỉ mục theo lần xử lý');
  }));
}

