/**
 * PHÉP KIỂM LPB-0 (N73 + N74 / N76b / N77, chủ SP 26/11 — đặc tả `docs/superpowers/specs/2026-11-26-viec-lien-phong-ban/thiet-ke.md`, sửa bởi
 * `…/2026-11-26-vai-gdcn-lead-tvv-bpxl/thiet-ke.md`): việc liên phòng ban khi chuyển lớp / đổi GV. Mọi ca chạy trong giao dịch cuộn lại, qua đường nghiệp vụ thật
 * (`raLenh`, `huyLenh`, `khoiPhucLenh`, `luuPhanCong`, `huyCho`, `hoanTacLuu`, khối giao việc) — không ghi tay dòng việc.
 */
export async function runPrLpb0Tests(t: any) {
  const { check, assert, conn, TODAY, P, addDays } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho, soCauSql, chayTrongRequest } = await import('../platform/nguCanhRequest.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const lpb: any = await import('../classes/lienPhongBan.ts');
  const pc: any = await import('../classes/phanCongGv.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const nn: any = await import('../worklist/nguoiNhan.ts');
  const bp: any = await import('../yThuc/baoPhTvv.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const xoaHv: any = await import('../students/xoaHocVien.ts');
  const { migratePrLpb0 } = await import('../migrate/prLpb0.ts');
  const { migratePrN240 } = await import('../migrate/prN240.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const { TRAN_GHI_LO, TRAN_TUYEN } = await import('./tocDoDuong.ts');
  const xl: any = await import('../classes/xepLichLop.ts');
  const fs: any = await import('node:fs');
  const path: any = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
  console.log('\nLPB-0 · Việc liên phòng ban TVV / BPXL (N73, N74, N77)');

  const thu = (fn: () => void) => { conn.exec('BEGIN IMMEDIATE'); try { fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const ma = (fn: () => unknown): number | null => { try { fn(); return null; } catch (e: any) { return e?.status ?? -1; } };

  check('LPB-1 · hanChuNhat: T2–T5 → Chủ nhật tuần đó; T6 → T2, T7 → T3, CN → T4 tuần sau', () => {
    /* 2026-11-23 là Thứ Hai. */
    const kq = ['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29'].map((x) => d.hanChuNhat(x)).join();
    assert(kq === '2026-11-29,2026-11-29,2026-11-29,2026-11-29,2026-11-30,2026-12-01,2026-12-02', kq);
    assert(d.hanChuNhat('2026-11-27T20:00:00Z') === '2026-12-01', 'giờ VN: 20:00Z Thứ Sáu = 03:00 Thứ Bảy VN → hạn Thứ Ba');
  });

  check('LPB-2 · migrate prLpb0 chạy lặp không đổi; cột + bảng có', () => thu(() => {
    const lan: string[] = [];
    migratePrLpb0(conn, lan);
    assert(!lan.length, lan.join(' | '));
    const cot = all('PRAGMA table_info(viec_bao_ph)').map((c) => c.name);
    assert(cot.includes('lenh_chuyen_id') && cot.includes('lenh_mau'), cot.join());
    assert(get(`SELECT COUNT(*) n FROM sqlite_master WHERE name IN ('viec_nhan_tin', 'viec_nhan_tin_dong')`).n === 2, 'bảng / chỉ mục');
    migratePrN240(conn, lan);
    assert(!lan.length && all('PRAGMA table_info(viec_nhan_tin_dong)').some((c) => c.name === 'lop_dich_id'), `N240 chạy lặp: ${lan.join(' | ')}`);
  }));

  // ------------------------------------------------------------------ dựng: lớp nguồn FOU (tuần 8) + lớp đích BE, GVCN hai lớp, n em
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const TUAN = d.tuanChonDuoc(TODAY) as string[];
  const GV = all(`SELECT DISTINCT ur.user_id FROM user_roles ur JOIN roles r ON r.id = ur.role_id
     WHERE r.key = 'teacher' AND ur.status = 'active' AND ur.branch_id = ? ORDER BY ur.user_id LIMIT 3`, MB).map((r) => r.user_id as number);
  const TVV = get(`SELECT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'consultant' AND ur.status = 'active' AND ur.branch_id = ? ORDER BY ur.user_id LIMIT 1`, MB).u as number;
  let seq = 0;
  const lop = (kind: string, tuanHienTai: number) => {
    seq += 1;
    const bat = d.mondayOfDate(addDays(TODAY, -7 * (tuanHienTai - 1)));
    return intake.createClass(P.admin, { code: `MB-LPB${seq}`, branchId: MB, kind, isFastTrack: false, route: null, startDate: bat, startPeriodId: week.ensurePeriod(bat).id }).id as number;
  };
  const gan = (l: number, u: number, skill: string | null, core: boolean) => conn.prepare(
    `INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?, '2026-01-01', 'active', ?)`,
  ).run(u, l, skill, core ? 1 : 0, new Date().toISOString());
  const em = (lopId: number, tvv: number | null = TVV) => {
    seq += 1;
    const now = new Date().toISOString();
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at, consultant_user_id) VALUES (?,?,?,?, 'active', ?, ?)`)
      .run(`PISA-LPB${seq}`, `Hoc vien LPB${seq}`, `hoc vien lpb${seq}`, MB, now, tvv).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, lopId, TODAY, now);
    conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, started_at, status, created_at) VALUES (?, 1, NULL, 'FOU', ?, 'active', ?)`).run(sid, TODAY, now);
    return sid;
  };
  const dung = () => {
    const nguon = lop('FOU', 8); const dich = lop('BE', 1); const dich2 = lop('BE', 1);
    gan(nguon, GV[0], null, true); gan(dich, GV[1], null, true); gan(dich2, GV[2], null, true);
    xoaNho();
    return { nguon, dich, dich2 };
  };
  const ra = (nguon: number, dich: number | null, sids: number[], o: { tuan?: string; huong?: string } = {}) => {
    const r = lenh.raLenh(P.mbManager, { lopNguonId: nguon, boiCanh: 'cuoi-khoa', tuanChung: null,
      dongs: sids.map((studentId) => ({ studentId, huong: o.huong ?? 'len_lop', toClassId: dich, tuan: o.tuan ?? TUAN[0], ...(o.huong === 'bao_luu' ? { ngayXemLai: addDays(TODAY, 30), lyDo: 'Gia đình xin bảo lưu' } : {}) })) });
    assert(r.ok.length === sids.length, JSON.stringify(r.failed));
    xoaNho();
    return sids.map((s) => get('SELECT id FROM lenh_chuyen_lop WHERE student_id = ? ORDER BY id DESC LIMIT 1', s).id as number);
  };
  const tvvCua = (lenhId: number) => all('SELECT * FROM viec_bao_ph WHERE lenh_chuyen_id = ? ORDER BY id', lenhId);
  const ntCua = (lopId: number) => all(`SELECT v.*, (SELECT COUNT(*) FROM viec_nhan_tin_dong d WHERE d.viec_id = v.id AND COALESCE(d.mau, '') != 'x') AS so FROM viec_nhan_tin v WHERE v.class_id = ? ORDER BY v.id`, lopId);

  check('LPB-3 · ra lệnh "Từ tuần" 3 HV → 3 việc TVV "Chuyển lớp" (hạn Chủ nhật, TVV của HV, người ra lệnh theo dõi) + MỘT việc BPXL lớp đích (một người — N74); lệnh sau dồn vào; đã xác nhận → việc mới', () => thu(() => {
    const { nguon, dich } = dung();
    const ss = [em(nguon), em(nguon), em(nguon)];
    const nguoi = nn.nguoiNhanTuDong('scheduler', MB, { lopId: dich }) ?? nn.headCua(MB);
    const ls = ra(nguon, dich, ss);
    for (const l of ls) {
      const v = tvvCua(l);
      assert(v.length === 1 && v[0].nhan === 'Chuyển lớp' && v[0].trang_thai === 'mo' && v[0].han === d.hanChuNhat(TODAY), JSON.stringify(v));
      assert(bp.nguoiGiuBaoPh(v[0].student_id, v[0].nguoi_luat)[0] === TVV, 'TVV của HV giữ');
      assert(get(`SELECT 1 FROM viec_theo_doi WHERE loai = 'bao_ph' AND ref_id = ? AND user_id = ?`, v[0].id, P.mbManager.userId), 'người ra lệnh theo dõi');
    }
    let nt = ntCua(dich);
    assert(nt.length === 1 && nt[0].loai === 'chuyen_lop' && nt[0].so === 3 && nt[0].nguoi_luat === nguoi && nt[0].han === d.hanChuNhat(TODAY), JSON.stringify(nt));
    assert(get(`SELECT 1 FROM viec_theo_doi WHERE loai = 'nhan_tin' AND ref_id = ? AND user_id = ?`, nt[0].id, P.mbManager.userId), 'người ra lệnh theo dõi việc BPXL');
    /* Sửa lại cùng lệnh (gửi lại) không thêm việc. */
    ra(nguon, dich, [ss[0]]);
    assert(tvvCua(ls[0]).length === 1 && ntCua(dich)[0].so === 3, 'gửi lại không nhân việc');
    /* Lệnh sau, khác ngày cũng được → dồn vào việc còn mở. */
    const s4 = em(nguon); ra(nguon, dich, [s4]);
    nt = ntCua(dich);
    assert(nt.length === 1 && nt[0].so === 4, `dồn vào: ${JSON.stringify(nt)}`);
    /* Xác nhận → em sau sang việc MỚI. */
    const bpxl = loadPrincipal(nt[0].nguoi_luat);
    const x = lpb.xacNhanNhanTin(bpxl, nt[0].id);
    assert(x.nhanTin.trangThai === 'xong' && x.nhanTin.em.length === 4, JSON.stringify(x.nhanTin).slice(0, 300));
    ra(nguon, dich, [em(nguon)]);
    nt = ntCua(dich);
    assert(nt.length === 2 && nt[1].so === 1 && nt[0].trang_thai === 'xong', JSON.stringify(nt));
    /* Mở lại (Hoàn tác) → về đang mở. */
    const m = lpb.moLaiNhanTin(bpxl, nt[0].id);
    assert(m.nhanTin.trangThai === 'mo', 'mở lại');
  }));

  check('LPB-4 · KHÔNG sinh việc: "Ngay hôm nay" · Bảo lưu (không lớp đích); sửa "Từ tuần" → "Ngay hôm nay": việc mở tự đóng', () => thu(() => {
    const { nguon, dich } = dung();
    const [a, b, c] = [em(nguon), em(nguon), em(nguon)];
    const [la] = ra(nguon, null, [a], { huong: 'bao_luu' });
    assert(!tvvCua(la).length && !ntCua(dich).length, 'bảo lưu không việc');
    const ngay = ra(nguon, dich, [b], { tuan: TODAY });
    assert(get('SELECT trang_thai FROM lenh_chuyen_lop WHERE id = ?', ngay[0]).trang_thai === 'da_chuyen', 'đã chuyển ngay');
    assert(!tvvCua(ngay[0]).length && !ntCua(dich).length, `ngay hôm nay không việc: ${JSON.stringify(ntCua(dich))}`);
    const [lc] = ra(nguon, dich, [c]);
    assert(tvvCua(lc)[0].trang_thai === 'mo', 'Từ tuần có việc');
    /* Mô phỏng sửa sang "Ngay hôm nay" (lệnh đã thi hành hôm nay) qua đúng hàm đồng bộ. */
    conn.prepare(`UPDATE lenh_chuyen_lop SET trang_thai = 'da_chuyen', tuan_bat_dau = ? WHERE id = ?`).run(TODAY, lc);
    lpb.dongBoLienPhongLenh([lc], P.mbManager.userId);
    const v = tvvCua(lc)[0];
    assert(v.trang_thai === 'bo' && v.bo_ly_do === 'system_chuyen_ngay', JSON.stringify(v));
    assert(ntCua(dich).every((x: any) => x.trang_thai === 'bo' && x.so === 0), `BPXL: HV rời bảng, việc hết HV tự đóng ${JSON.stringify(ntCua(dich))}`);
  }));

  check('LPB-5 · huỷ lệnh: việc mở tự đóng + rời bảng BPXL; khôi phục → mở lại; đã báo PH → "Báo lại · Huỷ chuyển lớp"; BPXL đã xác nhận → tin "Cập nhật", không việc mới', () => thu(() => {
    const { nguon, dich } = dung();
    const [a, b] = [em(nguon), em(nguon)];
    const [la, lb] = ra(nguon, dich, [a, b]);
    lenh.huyLenh(P.mbManager, la, 'thử');
    xoaNho();
    assert(tvvCua(la)[0].trang_thai === 'bo' && tvvCua(la)[0].bo_ly_do === 'system_lenh_huy', 'tự đóng');
    assert(ntCua(dich)[0].so === 1 && ntCua(dich)[0].trang_thai === 'mo', 'rời bảng, việc còn HV kia');
    lenh.khoiPhucLenh(P.mbManager, [la]);
    xoaNho();
    assert(tvvCua(la).length === 1 && tvvCua(la)[0].trang_thai === 'mo', 'khôi phục mở lại');
    assert(ntCua(dich)[0].so === 2, 'về bảng');
    /* TVV báo PH em b xong, BPXL xác nhận → huỷ lệnh b. */
    const vb = tvvCua(lb)[0];
    bp.ghiKetQuaBaoPh(loadPrincipal(TVV), { viecIds: [vb.id], ketQua: 'da_bao', ghiChu: 'Đã báo PH lớp mới' });
    const nt = ntCua(dich)[0];
    lpb.xacNhanNhanTin(loadPrincipal(nt.nguoi_luat), nt.id);
    const tin0 = get(`SELECT COUNT(*) n FROM notifications WHERE user_id = ? AND dedup_key LIKE ?`, nt.nguoi_luat, `nt:${nt.id}:%`).n;
    lenh.huyLenh(P.mbManager, lb, null);
    xoaNho();
    const vs = tvvCua(lb);
    assert(vs.length === 2 && vs[1].nhan === 'Báo lại · Huỷ chuyển lớp' && vs[1].trang_thai === 'mo' && vs[1].han === d.hanChuNhat(TODAY), JSON.stringify(vs));
    const tin = get(`SELECT COUNT(*) n FROM notifications WHERE user_id = ? AND dedup_key LIKE ?`, nt.nguoi_luat, `nt:${nt.id}:%`).n;
    assert(nt.nguoi_luat === P.mbManager.userId || tin === tin0 + 1, `tin Cập nhật ${tin0} → ${tin}`);
    assert(ntCua(dich).length === 1 && ntCua(dich)[0].trang_thai === 'xong', 'không mở lại, không việc mới');
  }));

  check('LPB-6 · sửa lệnh: việc mở đổi nội dung theo lệnh (hạn giữ); đã báo PH mà đổi lớp đích → "Báo lại · Chuyển lớp"; HV sang lớp đích khác → việc BPXL của lớp đó', () => thu(() => {
    const { nguon, dich, dich2 } = dung();
    const [a] = [em(nguon)];
    const [la] = ra(nguon, dich, [a]);
    const v0 = tvvCua(la)[0];
    bp.ghiKetQuaBaoPh(loadPrincipal(TVV), { viecIds: [v0.id], ketQua: 'da_bao', ghiChu: 'Đã báo' });
    lenh.suaLenh(P.mbManager, la, { toClassId: dich2 });
    xoaNho();
    const vs = tvvCua(la);
    assert(vs.length === 2 && vs[1].nhan === 'Báo lại · Chuyển lớp' && vs[1].trang_thai === 'mo', JSON.stringify(vs));
    const xem = bp.xemViecBaoPh(loadPrincipal(TVV), vs[1].id);
    assert(xem.chuyenLop?.lopMoi?.id === dich2 && xem.chuyenLop.loai === 'bao_lai' && xem.coTheGhi, JSON.stringify(xem.chuyenLop));
    assert(ntCua(dich).every((x: any) => x.so === 0) && ntCua(dich2).length === 1 && ntCua(dich2)[0].so === 1, 'lớp đích mới nhận việc');
  }));

  check('LPB-7 · gộp "Kết quả Final": HV có việc Final đang mở → lệnh nhập vào việc đó (một việc, hạn muộn hơn); huỷ lệnh → bỏ phần chuyển lớp, việc Final còn', () => thu(() => {
    const { nguon, dich } = dung();
    const a = em(nguon);
    const cy = get('SELECT id FROM learning_cycles WHERE student_id = ?', a).id;
    const at = Number(conn.prepare(`INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, status, created_at) VALUES (?, ?, 1, 'final', ?, 'done', ?)`)
      .run(cy, a, nguon, new Date().toISOString()).lastInsertRowid);
    const x = Number(conn.prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, status, created_at) VALUES (?, ?, 'bao_ph_tvv', 'pending', ?)`)
      .run(at, a, new Date().toISOString()).lastInsertRowid);
    bp.dongBoViecTvvLuot([at]);
    const f = get('SELECT * FROM viec_bao_ph WHERE phoi_hop_id = ?', x);
    assert(f && f.trang_thai === 'mo', 'việc Final');
    const [la] = ra(nguon, dich, [a]);
    const g = get('SELECT * FROM viec_bao_ph WHERE id = ?', f.id);
    assert(g.lenh_chuyen_id === la && g.nhan === `${f.nhan} · Chuyển lớp` && g.han === [f.han, d.hanChuNhat(TODAY)].sort().at(-1), JSON.stringify(g));
    assert(get(`SELECT COUNT(*) n FROM viec_bao_ph WHERE student_id = ? AND trang_thai = 'mo'`, a).n === 1, 'một việc mở');
    lenh.huyLenh(P.mbManager, la, null);
    const h = get('SELECT * FROM viec_bao_ph WHERE id = ?', f.id);
    assert(h.trang_thai === 'mo' && h.lenh_chuyen_id == null && h.nhan === f.nhan, JSON.stringify(h));
  }));

  check('LPB-8 · HV chưa có TVV → Lead TVV chi nhánh (chốt lúc sinh) → Head', () => thu(() => {
    const { nguon, dich } = dung();
    const a = em(nguon, null);
    const lead = accounts.createAccount(P.admin, { email: `lpb0.lead${accounts.EMAIL_SUFFIX}`, password: 'matkhau-lpb0', fullName: 'Thử LPB0 Lead', roles: [{ role: 'lead_consultant', branches: ['MB'] }] }).userId;
    xoaNho();
    const [la] = ra(nguon, dich, [a]);
    const v = tvvCua(la)[0];
    assert(v.nguoi_luat === lead && bp.nguoiGiuBaoPh(a, v.nguoi_luat)[0] === lead, JSON.stringify(v));
  }));

  check('LPB-9 · quyền: GV ngoài lớp 403 xem / xác nhận; người theo dõi chỉ xem; N73 ④ người đã giao đổi được người / hạn; lead BPXL làm hộ', () => thu(() => {
    const { nguon, dich } = dung();
    ra(nguon, dich, [em(nguon)]);
    const nt = ntCua(dich)[0];
    const gvNgoai = loadPrincipal(get(`SELECT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'teacher' AND ur.status = 'active' AND ur.branch_id != ? LIMIT 1`, MB).u);
    assert(ma(() => gv.xemGiaoViec(gvNgoai, 'nhan_tin', nt.id)) === 403, 'GV ngoài: 403 xem');
    assert(ma(() => lpb.xacNhanNhanTin(gvNgoai, nt.id)) === 403, 'GV ngoài: 403 xác nhận');
    assert(ma(() => gv.xemGiaoViec(P.mbManager, 'nhan_tin', 999999)) === 404, 'không có: 404');
    /* Head giao cho BPXL khác → người cũ theo dõi; người giao (Head) đổi tiếp được; người giữ cũ (theo dõi) chỉ xem. */
    const bpMoi = accounts.createAccount(P.admin, { email: `lpb0.bp${accounts.EMAIL_SUFFIX}`, password: 'matkhau-lpb0', fullName: 'Thử LPB0 BPXL', roles: [{ role: 'scheduler', branches: ['MB'] }] }).userId;
    const tp = accounts.createAccount(P.admin, { email: `lpb0.tp${accounts.EMAIL_SUFFIX}`, password: 'matkhau-lpb0', fullName: 'Thử LPB0 TVV', roles: [{ role: 'consultant', branches: ['MB'] }] }).userId;
    xoaNho();
    const cu = loadPrincipal(nt.nguoi_luat);
    gv.doiPhuTrach(cu, 'nhan_tin', nt.id, { userId: bpMoi, phuTrachCu: null });
    xoaNho();
    const sau = gv.xemGiaoViec(loadPrincipal(bpMoi), 'nhan_tin', nt.id);
    assert(sau.phuTrach[0].id === bpMoi && sau.coTheDoiNguoi, 'người mới giữ');
    const khoiCu = gv.xemGiaoViec(cu, 'nhan_tin', nt.id);
    assert(khoiCu.coTheDoiNguoi && khoiCu.toiTheoDoi, `người đã giao đổi tiếp được + theo dõi: ${JSON.stringify({ d: khoiCu.coTheDoiNguoi, t: khoiCu.toiTheoDoi })}`);
    gv.doiPhuTrach(loadPrincipal(bpMoi), 'nhan_tin', nt.id, { userId: tp, phuTrachCu: bpMoi });
    xoaNho();
    assert(!gv.xemGiaoViec(cu, 'nhan_tin', nt.id).coTheDoiNguoi, 'A → B → C: A chỉ còn theo dõi');
    assert(ma(() => lpb.xacNhanNhanTin(cu, nt.id)) === 403, 'người theo dõi không xác nhận');
    const lead = accounts.createAccount(P.admin, { email: `lpb0.lbp${accounts.EMAIL_SUFFIX}`, password: 'matkhau-lpb0', fullName: 'Thử LPB0 Lead BPXL', roles: [{ role: 'scheduler', branches: [] }] }).userId;
    xoaNho();
    assert(lpb.xacNhanNhanTin(loadPrincipal(lead), nt.id).nhanTin.trangThai === 'xong', 'lead BPXL làm hộ');
  }));

  check('LPB-10 · đổi GV có tích "Tạo việc bàn giao" → MỘT việc BPXL Đổi GV của lớp; bỏ tích → không; Huỷ lịch đổi → tự đóng; Hoàn tác lưu → tự đóng', () => thu(() => {
    const { dich } = dung();
    gan(dich, GV[1], 'reading', false); gan(dich, GV[0], 'listening', false);
    xoaNho();
    const slots = () => all(`SELECT user_id, skill, is_core FROM teacher_assignments WHERE class_id = ? AND status = 'active'`, dich).map((r) => ({ userId: r.user_id, skill: r.skill, isCore: r.is_core === 1 }));
    const doiL = (u: number) => slots().filter((x) => x.skill !== 'listening').concat([{ userId: u, skill: 'listening', isCore: false }]);
    const r1 = pc.luuPhanCong(P.mbManager, { lop: [{ classId: dich, slots: doiL(GV[2]), banGiao: { listening: false } }], hieuLuc: { loai: 'tuan', tuanId: week.ensurePeriod(TUAN[0]).id } });
    xoaNho();
    assert(!ntCua(dich).length, `bỏ tích: ${JSON.stringify(ntCua(dich))} ${JSON.stringify(r1).slice(0, 100)}`);
    pc.hoanTacLuu(P.mbManager, { lo: r1.lo });
    xoaNho();
    const r2 = pc.luuPhanCong(P.mbManager, { lop: [{ classId: dich, slots: doiL(GV[2]) }], hieuLuc: { loai: 'tuan', tuanId: week.ensurePeriod(TUAN[0]).id } });
    xoaNho();
    let nt = ntCua(dich);
    assert(nt.length === 1 && nt[0].loai === 'doi_gv' && nt[0].so === 1 && nt[0].trang_thai === 'mo', JSON.stringify(nt));
    /* S3 L31: việc chính "Đổi GV" theo việc Nhận thông tin (khoá = id việc), người giao = người lưu. */
    const vc = () => get(`SELECT * FROM tasks WHERE tuyen_loai = 'doi_gv' AND tuyen_khoa = ?`, nt[0].id);
    assert(vc() && vc().created_by === P.mbManager.userId && !['done', 'stopped'].includes(vc().progress), `L31 việc chính: ${JSON.stringify(vc())}`);
    const view = lpb.xemNhanTin(P.mbManager, nt[0].id);
    assert(view.doi.length === 1 && view.doi[0].khoa === 'listening', JSON.stringify(view.doi));
    const tu = tuyen.dungTuyen(P.mbManager, { loai: 'doi_gv', khoa: String(nt[0].id) });
    assert(tu.buoc[0].khoa === 'luu' && tu.buoc.some((b: any) => b.khoa.startsWith('nhan_tin:')) && tu.phuTrachChinh, JSON.stringify(tu.buoc.map((b: any) => b.khoa)));
    /* T4 (bấm thử 07/12): bước Nhận thông tin CHỈ của việc này — không kéo việc Nhận thông tin của lớp / chi nhánh khác (bí danh `v` câu con che câu ngoài). */
    const ntBuoc = tu.buoc.filter((b: any) => b.khoa.startsWith('nhan_tin:')).map((b: any) => b.khoa);
    assert(ntBuoc.join() === `nhan_tin:${nt[0].id}` && get(`SELECT COUNT(*) n FROM viec_nhan_tin WHERE id != ?`, nt[0].id).n > 0, `Nhận thông tin lạ trong tuyến Đổi GV: ${ntBuoc.join()}`);
    /* L06 (T4): bước Bàn giao (GV cũ) bấm mở được — việc = phiếu bàn giao đổi GV. */
    const bgGv = tu.buoc.filter((b: any) => b.khoa.startsWith('ban_giao:'));
    assert(bgGv.length && bgGv.every((b: any) => b.viec?.loai === 'ban_giao_gv' && b.viec.id === Number(b.khoa.split(':')[1])), `L06 Bàn giao đổi GV: ${JSON.stringify(bgGv.map((b: any) => [b.khoa, b.viec]))}`);
    const cho = all(`SELECT id FROM doi_phan_cong WHERE class_id = ? AND trang_thai = 'cho'`, dich).map((x) => x.id);
    const h = pc.huyCho(P.mbManager, cho);
    xoaNho();
    nt = ntCua(dich);
    assert(nt[0].trang_thai === 'bo' && nt[0].bo_ly_do === 'het_doi', `huỷ lịch đổi: ${JSON.stringify(nt)}`);
    assert(vc().progress === 'stopped', `L31: Nhận thông tin bỏ → việc chính Dừng hẳn: ${vc().progress}`);
    pc.hoanTacLuu(P.mbManager, { dao: h.dao });
    xoaNho();
    assert(ntCua(dich)[0].trang_thai === 'mo', 'Hoàn tác huỷ → mở lại');
    pc.hoanTacLuu(P.mbManager, { lo: r2.lo });
    xoaNho();
    assert(ntCua(dich)[0].trang_thai === 'bo', 'Hoàn tác lưu → tự đóng');
  }));

  check('LPB-11 · /my-work: BPXL có nhóm "Nhận thông tin"; TVV có dòng Trao đổi với PH · Chuyển lớp (N193: nhomChuyenLop = lớp mới); tuyến Chuyển lớp đủ bước, phụ trách chính = GVCN lớp cũ', () => thu(() => {
    const { nguon, dich } = dung();
    const [la] = ra(nguon, dich, [em(nguon), em(nguon)]);
    const nt = ntCua(dich)[0];
    const w = myWork(loadPrincipal(nt.nguoi_luat), {}) as any;
    const ds = (w.items ?? w.groups?.flatMap((g: any) => g.items) ?? []) as any[];
    assert(ds.some((i) => i.key === `nhan_tin:${nt.id}` && i.group === 'nhan_tin' && i.count === 2), `BPXL: ${JSON.stringify(ds.filter((i) => i.group === 'nhan_tin'))}`);
    xoaNho();
    const wt = myWork(loadPrincipal(TVV), {}) as any;
    const dt = (wt.items ?? wt.groups?.flatMap((g: any) => g.items) ?? []) as any[];
    const v = tvvCua(la)[0];
    assert(dt.some((i) => i.key === `bao-ph:${v.id}` && i.nhomChuyenLop?.lopId === dich), 'TVV dòng chuyển lớp');
    /* N193 (chủ SP 10/12): em cùng sang một lớp → MỘT dòng gộp theo LỚP MỚI (lớp của dòng = lớp đích); dòng em ghi lớp cũ. N223: bỏ khoá nguồn × tuần — gộp lớp × người. */
    const cl = dt.filter((i) => i.nhomChuyenLop?.lopId === dich);
    assert(cl.length === 2 && cl.every((i) => i.classId === dich && !('gopNguon' in i) && / từ /i.test(` ${i.nhomChuyenLop.chiTiet ?? ''}`)) && new Set(cl.map((i) => d.khoaGopCua(i))).size === 1,
      `N193 gộp: ${JSON.stringify(cl.map((i) => [i.classId, i.nhomChuyenLop.chiTiet]))}`);
    assert(d.nguonBaoPh({ nhan: 'Chuyển lớp', lenh: true, tuan: '2026-09-21', lopMoi: { id: 9, code: 'MB BE 09' } }).lop.id === 9, 'N193 lớp của dòng = lớp mới');

    const tu = tuyen.dungTuyen(P.mbManager, { loai: 'chuyen_lop', khoa: String(la) });
    const k = tu.buoc.map((b: any) => b.khoa);
    assert(k[0] === 'lenh' && k.includes('ban_giao') && k.some((x: string) => x.startsWith('bao_ph:')) && k.some((x: string) => x.startsWith('nhan_tin:')) && k.at(-1) === 'vao_lop', k.join());
    /* L06 (T4): bước Bàn giao bấm mở được — việc = khung Bàn giao lớp nguồn + lệnh của tuyến (panel mở đúng em). */
    const bg = tu.buoc.find((b: any) => b.khoa === 'ban_giao');
    assert(bg?.viec?.loai === 'ban_giao' && bg.viec.id === nguon && bg.viec.lenh === la, `L06 Bàn giao: ${JSON.stringify(bg?.viec)}`);
    assert(tu.phuTrachChinh === get('SELECT full_name FROM users WHERE id = ?', GV[0]).full_name, `phụ trách chính ${tu.phuTrachChinh}`);
    /* Rà chặn 03/12: BPXL KHÔNG đứng trong bước (Lead BPXL / BPXL khác) mở tuyến Chuyển lớp từ việc Nhận thông tin → khung tuyến, không 404. */
    /* Một BPXL toàn hệ thống (như Lead BPXL, N118) không đứng trong bước — tạo trong giao dịch cuộn lại của ca này. */
    const bpKhac = Number(conn.prepare(`INSERT INTO users (code, full_name, email, approval_state, status, created_at) VALUES ('T-BPXL-K', 'BPXL thử', 'bpxl-thu@pisa.test', 'approved', 'active', ?)`).run(TODAY).lastInsertRowid);
    conn.prepare(`INSERT INTO user_roles (user_id, role_id, branch_id, status, created_at) VALUES (?, (SELECT id FROM roles WHERE key = 'scheduler'), NULL, 'active', ?)`).run(bpKhac, TODAY);
    assert(tuyen.dungTuyen(loadPrincipal(bpKhac), { loai: 'chuyen_lop', khoa: String(la) }).buoc.length > 0, 'BPXL khác: tuyến Chuyển lớp 404');
  }));

  check('LPB-12 · xoá học viên dọn dòng của HV trong việc BPXL; việc hết HV không hiện ở Công việc', () => thu(() => {
    const { nguon, dich } = dung();
    const a = em(nguon);
    ra(nguon, dich, [a]);
    const nt = ntCua(dich)[0];
    xoaHv.xoaHocVien(P.admin, a);
    xoaNho();
    assert(ntCua(dich)[0].so === 0 && ntCua(dich)[0].trang_thai === 'bo' && !get('SELECT 1 FROM viec_bao_ph WHERE student_id = ?', a), 'dọn dòng + việc TVV + việc BPXL hết HV tự đóng');
    const w = myWork(loadPrincipal(nt.nguoi_luat), {}) as any;
    const ds = (w.items ?? w.groups?.flatMap((g: any) => g.items) ?? []) as any[];
    assert(!ds.some((i) => i.key === `nhan_tin:${nt.id}`), 'không hiện');
  }));

  check('LPB-13 · tốc độ (rà PTA #2266): ra lệnh 1 HV vs 8 HV CÙNG điều kiện (đều sinh việc mới ở lớp đích mới) · sửa cả lô sau khi BPXL đã xác nhận (MỘT tin mỗi việc) · panel', () => thu(() => {
    const { nguon, dich, dich2 } = dung();
    const ss = Array.from({ length: 9 }, () => em(nguon));
    xoaNho();
    const doRa = (lopDich: number, sids: number[], tuan?: string) => { xoaNho(); const s0 = soCauSql(); chayTrongRequest('POST', () => ra(nguon, lopDich, sids, tuan ? { tuan } : {})); return soCauSql() - s0; };
    const n1 = doRa(dich, [ss[0]]);
    const n8 = doRa(dich2, ss.slice(1));
    /* Phần LPB-0 đo RIÊNG (cùng điều kiện: mỗi bên sinh việc mới ở lớp đích mới) — `raLenh` sẵn có tự tăng theo số em (ngoài phạm vi PR này). */
    const { dich: d3 } = dung(); const l1 = ra(nguon, d3, [em(nguon)], { tuan: TUAN[1] });
    const { dich: d4 } = dung(); const l8 = ra(nguon, d4, Array.from({ length: 8 }, () => em(nguon)), { tuan: TUAN[1] });
    const doDongBo = (ids: number[], lopDich: number) => {
      /* Đưa về "chưa sinh việc" rồi đồng bộ lại — đúng phần `raLenh` gọi sau khi lưu lệnh. */
      conn.prepare(`DELETE FROM viec_nhan_tin_dong WHERE lenh_id IN (SELECT value FROM json_each(?))`).run(JSON.stringify(ids));
      conn.prepare(`DELETE FROM viec_bao_ph WHERE lenh_chuyen_id IN (SELECT value FROM json_each(?))`).run(JSON.stringify(ids));
      conn.prepare(`UPDATE viec_nhan_tin SET trang_thai = 'bo' WHERE class_id = ?`).run(lopDich);
      xoaNho(); const c0 = soCauSql(); chayTrongRequest('POST', () => lpb.dongBoLienPhongLenh(ids, P.mbManager.userId)); return soCauSql() - c0;
    };
    const dong1 = doDongBo(l1, d3), dong8 = doDongBo(l8, d4);
    console.log(`    (đo đồng bộ việc liên phòng ban: 1 HV ${dong1} câu · 8 HV ${dong8} câu)`);
    assert(dong8 <= dong1 + 1, `đồng bộ tăng theo số HV: ${dong1} → ${dong8}`);
    console.log(`    (đo raLenh có việc liên phòng ban, đều sinh việc mới: 1 HV ${n1} câu · 8 HV ${n8} câu)`);
    assert(ntCua(dich).length === 1 && ntCua(dich2).length === 1 && ntCua(dich2)[0].so === 8, 'mỗi lớp đích một việc mới');
    /* Panel 1 em vs 8 em — trong request (nhớ trong request như thật). */
    const doXem = (nt: any) => { const bp0 = loadPrincipal(nt.nguoi_luat); xoaNho(); const c0 = soCauSql();
      const m0 = performance.now(); chayTrongRequest('GET', () => { gv.xemGiaoViec(bp0, 'nhan_tin', nt.id); lpb.xemNhanTin(bp0, nt.id); }); msXem = performance.now() - m0; return soCauSql() - c0; };
    let msXem = 0;
    const nt1 = ntCua(dich)[0], nt8 = ntCua(dich2)[0];
    const xem1 = doXem(nt1), xem = doXem(nt8);
    const bpxl = loadPrincipal(nt8.nguoi_luat);
    xoaNho(); let c0 = soCauSql();
    chayTrongRequest('POST', () => lpb.xacNhanNhanTin(bpxl, nt8.id));
    const xn = soCauSql() - c0;
    /* Đã xác nhận rồi sửa tuần cả lô 8 em → không việc mới, MỘT tin "Cập nhật" cho người giữ. */
    const tin = () => get(`SELECT COUNT(*) n FROM notifications WHERE user_id = ? AND dedup_key LIKE ?`, nt8.nguoi_luat, `nt:${nt8.id}:%`).n;
    const t0 = tin();
    const nSua = doRa(dich2, ss.slice(1), TUAN[1]);
    assert(ntCua(dich2).length === 1 && (nt8.nguoi_luat === P.mbManager.userId || tin() === t0 + 1), `một tin mỗi việc: ${t0} → ${tin()}`);
    console.log(`    (đo GET /giao-viec/nhan_tin/:id 1 HV ${xem1} câu · 8 HV ${xem} câu ${msXem.toFixed(1)} ms · Xác nhận ${xn} câu · sửa 8 lệnh đã xác nhận ${nSua} câu)`);
    assert(xem <= xem1 + 3, `panel tăng theo số HV: ${xem1} → ${xem}`);
    assert(nSua <= n8 + 3, `sửa cả lô: ${nSua} câu`);   // sửa 8 lệnh đã xác nhận không đắt hơn lần ra lệnh
    assert(xem <= TRAN_GHI_LO.xemNhanTin && xn <= TRAN_GHI_LO.xacNhanNhanTin, `${xem} / ${xn}`);
  }));

  check('LPB-14 · (rà P1-1) lệnh trở về đúng điều PH đã được báo (sửa X → Y → X): "Báo lại" tự đóng, BPXL lớp X có HV, lớp Y không; khôi phục Xét lại gọi cùng hàm đồng bộ', () => thu(() => {
    const { nguon, dich, dich2 } = dung();
    const a = em(nguon);
    const [la] = ra(nguon, dich, [a]);
    bp.ghiKetQuaBaoPh(loadPrincipal(TVV), { viecIds: [tvvCua(la)[0].id], ketQua: 'da_bao', ghiChu: 'Đã báo lớp X' });
    lenh.suaLenh(P.mbManager, la, { toClassId: dich2 }); xoaNho();
    assert(tvvCua(la).length === 2 && tvvCua(la)[1].trang_thai === 'mo', 'Báo lại khi sang Y');
    lenh.suaLenh(P.mbManager, la, { toClassId: dich }); xoaNho();
    const vs = tvvCua(la);
    assert(vs.length === 2 && vs[1].trang_thai === 'bo' && vs[1].bo_ly_do === 'system_lenh_khoi_phuc', JSON.stringify(vs.map((v: any) => [v.nhan, v.trang_thai, v.bo_ly_do])));
    assert(ntCua(dich).some((x: any) => x.so === 1 && x.trang_thai === 'mo') && ntCua(dich2).every((x: any) => x.so === 0), `BPXL: X ${JSON.stringify(ntCua(dich))} · Y ${JSON.stringify(ntCua(dich2))}`);
  }));

  check('LPB-15 · (rà P1-2) CVXL nhận lớp đích → việc Nhận thông tin đang mở (chưa giao tay) về người nhận; Hoàn tác trả lại', () => thu(() => {
    const { nguon, dich } = dung();
    ra(nguon, dich, [em(nguon)]);
    const nt = ntCua(dich)[0];
    const moi = accounts.createAccount(P.admin, { email: `lpb0.cv${accounts.EMAIL_SUFFIX}`, password: 'matkhau-lpb0', fullName: 'Thử LPB0 CVXL', roles: [{ role: 'scheduler', branches: ['MB'] }] }).userId;
    xoaNho();
    const cu = xl.xemXepLich(dich)?.userId ?? null;
    xl.ganXepLich(loadPrincipal(moi), dich, { userId: moi, cu }); xoaNho();
    assert(ntCua(dich)[0].nguoi_luat === moi, `nhận lớp: ${ntCua(dich)[0].nguoi_luat}`);
    xl.hoanTacXepLich(loadPrincipal(moi), dich); xoaNho();
    assert(ntCua(dich)[0].nguoi_luat === nt.nguoi_luat, 'Hoàn tác trả người cũ');
  }));

  check('LPB-16 · (rà P1-3) người chốt việc hết vai BPXL → chốt lại theo N74 (một nguồn): panel, Công việc "Của tôi", Tuyến cùng một người', () => thu(() => {
    const { nguon, dich } = dung();
    const bpTam = accounts.createAccount(P.admin, { email: `lpb0.tam${accounts.EMAIL_SUFFIX}`, password: 'matkhau-lpb0', fullName: 'Thử LPB0 BPXL tạm', roles: [{ role: 'scheduler', branches: ['MB'] }] }).userId;
    xoaNho();
    const [la] = ra(nguon, dich, [em(nguon)]);
    const nt = ntCua(dich)[0];
    conn.prepare('UPDATE viec_nhan_tin SET nguoi_luat = ? WHERE id = ?').run(bpTam, nt.id);
    accounts.setRoles(P.admin, bpTam, [{ role: 'teacher', branches: ['MB'] }]); xoaNho();
    const sau = ntCua(dich)[0].nguoi_luat;
    assert(sau && sau !== bpTam, `chốt lại: ${sau}`);
    const khoi = gv.xemGiaoViec(P.mbManager, 'nhan_tin', nt.id);
    assert(khoi.phuTrach[0].id === sau, 'panel cùng người');
    const ds = ((myWork(loadPrincipal(sau), {}) as any).items as any[]).filter((i) => i.key === `nhan_tin:${nt.id}` && i.mine);
    assert(ds.length === 1, 'Của tôi của người mới');
    const tu = tuyen.dungTuyen(P.mbManager, { loai: 'chuyen_lop', khoa: String(la) });
    const b = tu.buoc.find((x: any) => x.khoa === `nhan_tin:${nt.id}`);
    assert(b?.nguoi === get('SELECT full_name FROM users WHERE id = ?', sau).full_name, `tuyến: ${b?.nguoi}`);
  }));

  check('LPB-17 · (rà P1-4) dòng gộp Final + Chuyển lớp: nguồn Final bị gỡ (huỷ lượt) → tách phần Final, việc Chuyển lớp còn mở; chiều gộp ngược (lệnh trước, Final sau)', () => thu(() => {
    const { nguon, dich } = dung();
    const a = em(nguon);
    const [la] = ra(nguon, dich, [a]);
    const cy = get('SELECT id FROM learning_cycles WHERE student_id = ?', a).id;
    const at = Number(conn.prepare(`INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, status, created_at) VALUES (?, ?, 1, 'final', ?, 'done', ?)`)
      .run(cy, a, nguon, new Date().toISOString()).lastInsertRowid);
    const x = Number(conn.prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, status, created_at) VALUES (?, ?, 'bao_ph_tvv', 'pending', ?)`)
      .run(at, a, new Date().toISOString()).lastInsertRowid);
    bp.dongBoViecTvvLuot([at]);
    const v = tvvCua(la);
    assert(v.length === 1 && v[0].phoi_hop_id === x && /^Kết quả Final · Chuyển lớp$/.test(v[0].nhan), `gộp ngược: ${JSON.stringify(v)}`);
    assert(!get('SELECT 1 FROM viec_bao_ph WHERE phoi_hop_id = ? AND id != ?', x, v[0].id), 'không việc thứ hai');
    conn.prepare(`UPDATE assessment_attempts SET status = 'cancelled' WHERE id = ?`).run(at);
    bp.dongBoViecTvvLuot([at]);
    const s = tvvCua(la)[0];
    assert(s.trang_thai === 'mo' && s.phoi_hop_id == null && s.nhan === 'Chuyển lớp' && s.lenh_chuyen_id === la, JSON.stringify(s));
  }));

  check('LPB-18 · (rà P2) chia lần lượt N74: đếm việc mở MỘT lần rồi cộng dần — hai BPXL mới (0 việc) → A, B, A, B', () => thu(() => {
    const a = accounts.createAccount(P.admin, { email: `lpb0.la${accounts.EMAIL_SUFFIX}`, password: 'matkhau-lpb0', fullName: 'Thử LPB0 A', roles: [{ role: 'scheduler', branches: ['MB'] }] }).userId;
    const b = accounts.createAccount(P.admin, { email: `lpb0.lb${accounts.EMAIL_SUFFIX}`, password: 'matkhau-lpb0', fullName: 'Thử LPB0 B', roles: [{ role: 'scheduler', branches: ['MB'] }] }).userId;
    xoaNho();
    const s0 = soCauSql();
    const chon = nn.chonLanLuot([a, b]);
    const ds = [chon(), chon(), chon(), chon()];
    assert(ds.join() === [a, b, a, b].join(), ds.join());
    assert(soCauSql() - s0 === 1, `một câu đếm: ${soCauSql() - s0}`);
  }));

  check('LPB-19 · (rà P2-1, P2-4) hai lớp nguồn A, B cùng chuyển vào X: GVCN lớp A (phụ trách chính, theo dõi việc X) chỉ thấy HV lớp A ở panel, không mở được tuyến HV lớp B, Đang theo dõi không có HV B · đo theo dõi cả Chuyển lớp + Đổi GV', () => thu(() => {
    const { nguon: A, dich: X } = dung();
    const B = lop('FOU', 8); gan(B, GV[2], null, true); xoaNho();
    const [la] = ra(A, X, [em(A)]);
    const [lb] = ra(B, X, [em(B)]);
    const nt = ntCua(X)[0];
    assert(nt.so === 2, `một việc lớp đích, 2 HV: ${JSON.stringify(nt)}`);
    const gA = loadPrincipal(GV[0]);
    assert(get(`SELECT 1 FROM viec_theo_doi WHERE loai = 'nhan_tin' AND ref_id = ? AND user_id = ?`, nt.id, GV[0]), 'GVCN lớp A theo dõi');
    const xem = lpb.xemNhanTin(gA, nt.id);
    assert(xem.em.length === 1 && xem.em[0].lenhId === la, `panel GVCN A: ${JSON.stringify(xem.em.map((x: any) => x.lenhId))}`);
    assert(ma(() => tuyen.dungTuyen(gA, { loai: 'chuyen_lop', khoa: String(lb) })) === 404, 'tuyến HV lớp B: 404');
    assert(tuyen.dungTuyen(gA, { loai: 'chuyen_lop', khoa: String(la) }).phuTrachChinh, 'tuyến HV lớp A: thấy');
    /* Đổi GV ở lớp A có tích bàn giao → GVCN lớp A (phụ trách chính) theo dõi cả tuyến Đổi GV. */
    gan(A, GV[0], 'reading', false); gan(A, GV[1], 'listening', false); xoaNho();
    const slots = all(`SELECT user_id, skill, is_core FROM teacher_assignments WHERE class_id = ? AND status = 'active'`, A).map((r) => ({ userId: r.user_id, skill: r.skill, isCore: r.is_core === 1 }));
    pc.luuPhanCong(P.mbManager, { lop: [{ classId: A, slots: slots.filter((x) => x.skill !== 'listening').concat([{ userId: GV[2], skill: 'listening', isCore: false }]) }],
      hieuLuc: { loai: 'tuan', tuanId: week.ensurePeriod(TUAN[0]).id } });
    xoaNho();
    const td = tuyen.theoDoiTuyen(gA).tuyen as any[];
    assert(!td.some((x) => x.loai === 'chuyen_lop' && (x.khoa === String(lb) || (x.khoaLo ?? []).includes(String(lb)))), 'Đang theo dõi không có HV lớp B');
    /* Tuyến Chuyển lớp của em lớp A không ở Đang theo dõi vì GVCN A đang giữ bước Bàn giao (việc ở "Của tôi") — có tuyến Đổi GV lớp A; đo cả hai loại tuyến được dựng. */
    assert(td.some((x) => x.loai === 'doi_gv'), `theo dõi tuyến Đổi GV: ${td.map((x) => x.loai).join()}`);
    xoaNho(); const c0 = soCauSql();
    chayTrongRequest('GET', () => tuyen.theoDoiTuyen(gA));
    const n = soCauSql() - c0;
    console.log(`    (đo Đang theo dõi tuyến — người theo dõi cả Chuyển lớp + Đổi GV: ${n} câu)`);
    assert(n <= TRAN_TUYEN.theoDoi.cau, `${n} > ${TRAN_TUYEN.theoDoi.cau}`);
  }));

  check('LPB-20 · PR-28 N240: MỘT lô sang hai lớp đích cùng BPXL → MỘT việc Nhận thông tin (dòng ghi lớp đích); panel không "đã đổi lớp"; tuyến panel = tuyến LÔ, bước BPXL "→ A, B"; lệnh sau sang lớp 2 dồn vào', () => thu(() => {
    const { nguon, dich, dich2 } = dung();
    const cv = accounts.createAccount(P.admin, { email: `lpb0.n240${accounts.EMAIL_SUFFIX}`, password: 'matkhau-lpb0', fullName: 'Thử N240 BPXL', roles: [{ role: 'scheduler', branches: ['MB'] }] }).userId;
    xoaNho();
    for (const c of [dich, dich2]) { xl.ganXepLich(loadPrincipal(cv), c, { userId: cv, cu: xl.xemXepLich(c)?.userId ?? null }); xoaNho(); }
    const [a, b] = [em(nguon), em(nguon)];
    const r = lenh.raLenh(P.mbManager, { lopNguonId: nguon, boiCanh: 'cuoi-khoa', tuanChung: null, dongs: [
      { studentId: a, huong: 'len_lop', toClassId: dich, tuan: TUAN[0] }, { studentId: b, huong: 'len_lop', toClassId: dich2, tuan: TUAN[0] }] });
    assert(r.ok.length === 2, JSON.stringify(r.failed));
    xoaNho();
    const nt = ntCua(dich);
    assert(nt.length === 1 && nt[0].so === 2 && nt[0].nguoi_luat === cv && !ntCua(dich2).length, `một việc: ${JSON.stringify([nt, ntCua(dich2)])}`);
    const dong = all('SELECT lop_dich_id FROM viec_nhan_tin_dong WHERE viec_id = ? ORDER BY id', nt[0].id).map((x) => x.lop_dich_id);
    assert(dong.join() === `${dich},${dich2}`, `dòng ghi lớp đích: ${dong}`);
    const bp0 = loadPrincipal(cv);
    const x = lpb.xemNhanTin(bp0, nt[0].id);
    assert(x.em.length === 2 && x.em.every((e: any) => e.trangThai === 'cho'), `panel: ${JSON.stringify(x.em.map((e: any) => e.trangThai))}`);
    const ma = (id: number) => get('SELECT code FROM classes WHERE id = ?', id).code as string;
    const tu = tuyen.tuyenCuaViec(bp0, 'nhan_tin', nt[0].id);
    const bNt = (tu?.buoc ?? []).filter((s: any) => s.khoa.startsWith('nhan_tin:'));
    assert(tu?.loai === 'chuyen_lop_lo' && bNt.length === 1 && [ma(dich), ma(dich2)].every((c) => bNt[0].chiTiet?.includes(c)), `tuyến lô: ${JSON.stringify([tu?.loai, bNt.map((s: any) => s.chiTiet)])}`);
    const w = myWork(bp0, {}) as any;
    const dongCv = ((w.items ?? w.groups?.flatMap((g: any) => g.items) ?? []) as any[]).find((i) => i.key === `nhan_tin:${nt[0].id}`);
    assert(dongCv && [ma(dich), ma(dich2)].every((c) => String(dongCv.classCode).includes(c)), `Công việc ghi hai lớp: ${dongCv?.classCode}`);
    /* Lệnh sau (lượt khác) sang lớp 2 → dồn vào việc đang mở nhận lớp đó. */
    ra(nguon, dich2, [em(nguon)]);
    assert(ntCua(dich)[0].so === 3 && !ntCua(dich2).length, `dồn vào: ${JSON.stringify([ntCua(dich), ntCua(dich2)])}`);
  }));

  check('LPB-21 · PR-28 A3: việc TVV mở lại (khôi phục lệnh) khi hạn gốc đã qua → hạn = max(hạn gốc, Chủ nhật từ hôm nay), không đỏ ngay', () => thu(() => {
    const { nguon, dich } = dung();
    const [la] = ra(nguon, dich, [em(nguon)]);
    lenh.huyLenh(P.mbManager, la, 'thử');
    xoaNho();
    conn.prepare('UPDATE viec_bao_ph SET han = ? WHERE lenh_chuyen_id = ?').run(addDays(TODAY, -10), la);
    lenh.khoiPhucLenh(P.mbManager, [la]);
    xoaNho();
    const v = tvvCua(la)[0];
    assert(v.trang_thai === 'mo' && v.han === d.hanChuNhat(TODAY), JSON.stringify(v));
  }));

  check('LPB-22 · PR-28 A17: tuyến MỘT em có "GVCN bàn giao" (x/y) + con "GVCN bàn giao chung" + "Bàn giao môn" của em (như tuyến lô); danh sách nhiều tuyến không thêm câu', () => thu(() => {
    const { nguon, dich } = dung();
    gan(nguon, GV[1], 'listening', false);
    xoaNho();
    const [la] = ra(nguon, dich, [em(nguon)]);
    assert(get('SELECT han_gvbm FROM lenh_chuyen_lop WHERE id = ?', la).han_gvbm, 'lệnh cuối khoá có hạn bàn giao môn');
    const b: any[] = tuyen.dungTuyen(P.mbManager, { loai: 'chuyen_lop', khoa: String(la) }).buoc;
    xoaNho();
    const cha = b.find((s) => s.khoa === 'ban_giao_nhom');
    const mon = b.filter((s) => s.khoa.startsWith('ban_giao_mon'));
    assert(cha?.ten === 'GVCN bàn giao' && cha.chiTiet === '0/2 việc con xong' && mon.length === 1 && mon[0].cha === 'ban_giao_nhom' && mon[0].chiTiet === 'Chưa ghi'
      && b.some((s) => s.khoa === 'ban_giao' && s.cha === 'ban_giao_nhom' && s.ten === 'GVCN bàn giao chung'), JSON.stringify(b.map((s) => [s.khoa, s.ten, s.cha, s.chiTiet])));
    const lo: any[] = tuyen.dungTuyen(P.mbManager, { loai: 'chuyen_lop_lo', khoa: String(la) }).buoc;
    xoaNho();
    assert(lo.filter((s) => s.khoa.startsWith('ban_giao_mon')).map((s) => s.khoa).join() === mon.map((s) => s.khoa).join(), 'cùng bước môn với tuyến lô');
  }));

  check('LPB-23 · PR-28 [XM-A7]: tuyến LÔ — bước Trao đổi với PH gộp MỌI việc của lô (`cung`); GVCN lớp nguồn chỉ xem đọc được từng việc (panel cả lô, một GET bao-ph-lo); bao-ph-lo trả tên + mã HV', () => thu(() => {
    const { nguon, dich } = dung();
    const ls = ra(nguon, dich, [em(nguon), em(nguon), em(nguon)]);
    const ids = ls.flatMap((l) => tvvCua(l).map((v) => v.id as number)).sort((x, y) => x - y);
    assert(ids.length === 3, `3 việc TVV: ${ids}`);
    const lo: any[] = tuyen.dungTuyen(P.mbManager, { loai: 'chuyen_lop_lo', khoa: String(ls[0]) }).buoc;
    xoaNho();
    const bPh = lo.filter((s) => /^bao_ph:/.test(s.khoa));
    assert(bPh.length === 1 && [...(bPh[0].viec?.cung ?? [])].sort((x: number, y: number) => x - y).join() === ids.join(), `một bước, cung = mọi việc: ${JSON.stringify(bPh.map((s) => s.viec))}`);
    const gvcn = loadPrincipal(GV[0]);
    assert(ids.every((id) => !bp.coTheGhi(gvcn, { ...get('SELECT * FROM viec_bao_ph v JOIN students s ON s.id = v.student_id WHERE v.id = ?', id) })
      && bp.chiXemBaoPh(gvcn, get('SELECT student_id FROM viec_bao_ph WHERE id = ?', id), id)), 'GVCN lớp nguồn: chỉ xem, không ghi');
    const route = fs.readFileSync(path.join(REPO, 'server/src/routes/index.ts'), 'utf8');
    assert(/s\.student_code AS ma/.test(route) && /ten: r\.ten, ma: r\.ma, emId: r\.student_id/.test(route), 'bao-ph-lo trả tên + mã + id HV (lô mở từ bước tuyến)');
    const x = lpb.xemNhanTin(P.mbManager, ntCua(dich)[0].id);
    assert(x.em.length === 3 && x.em.every((e: any) => /^PISA-LPB\d+$/.test(e.ma)), `Nhận thông tin có mã HV (A5): ${JSON.stringify(x.em.map((e: any) => e.ma))}`);
  }));

  check('LPB-24 · N249 (chủ SP 16/12): panel Nhận thông tin — GV lớp mới GVCN trước rồi từng môn (một người một dòng "môn · tên"); hai lớp đích → hai nhóm; HV đã huỷ không kéo lớp vào', () => thu(() => {
    const { nguon, dich, dich2 } = dung();
    gan(dich, GV[2], 'listening', false); gan(dich, GV[0], 'reading', false); xoaNho();
    const [a1] = [em(nguon)];
    ra(nguon, dich, [a1, em(nguon)]);
    const ten = (u: number) => get('SELECT full_name FROM users WHERE id = ?', u).full_name as string;
    const x = lpb.xemNhanTin(P.mbManager, ntCua(dich)[0].id);
    const g = x.gvLopMoi;
    assert(g.length === 1 && g[0].gv.map((r: any) => r.ten).join('|') === [ten(GV[1]), ten(GV[2]), ten(GV[0])].join('|') && g[0].gv[0].mon === 'GVCN'
      && g[0].gv[1].mon === d.tenMon(null, 'listening') && g[0].gv[2].mon === d.tenMon(null, 'reading'), `thứ tự GVCN · L · R: ${JSON.stringify(g)}`);
    assert(x.em.every((e: any) => !('lichMock' in e)), 'không còn cột lịch');
    const vd = lpb.xemNhanTin(P.mbManager, ntCua(dich2)[0]?.id ?? ntCua(dich)[0].id);
    assert(vd.gvLopMoi.every((l: any) => l.gv.length > 0), 'lớp có GV');
  }));

  check('LPB-25 · N251 (chủ SP 16/12): Nhận thông tin tự đóng (mọi HV huỷ) vẫn đủ HV + GV lớp mới, không bảng rỗng; đã xác nhận vẫn đủ nội dung, bấm lại → chưa xong', () => thu(() => {
    const { nguon, dich } = dung();
    const ls = ra(nguon, dich, [em(nguon), em(nguon)]);
    for (const l of ls) lenh.huyLenh(P.mbManager, l, 'thử');
    xoaNho();
    const bo = ntCua(dich)[0];
    assert(bo.trang_thai === 'bo' && bo.so === 0, `việc tự đóng: ${JSON.stringify(bo)}`);
    const x = lpb.xemNhanTin(P.mbManager, bo.id);
    assert(x.trangThai === 'bo' && x.em.length === 2 && x.em.every((e: any) => e.trangThai === 'huy' && e.ma), `đóng vẫn đủ HV (mờ, "đã huỷ chuyển"): ${JSON.stringify(x.em)}`);
    assert(x.gvLopMoi.length === 1 && x.gvLopMoi[0].lop.id === dich && x.gvLopMoi[0].gv[0]?.mon === 'GVCN', `đóng vẫn có GV lớp mới: ${JSON.stringify(x.gvLopMoi)}`);
    /* Việc còn mở: HV đã huỷ vẫn rời bảng như cũ (LPB-5). */
    const { nguon: n2, dich: d2 } = dung();
    const [la] = ra(n2, d2, [em(n2), em(n2)]);
    lenh.huyLenh(P.mbManager, la, 'thử');
    xoaNho();
    const mo = ntCua(d2)[0];
    assert(mo.trang_thai === 'mo' && lpb.xemNhanTin(P.mbManager, mo.id).em.length === 1, 'việc mở: HV huỷ rời bảng');
    const giu = loadPrincipal(mo.phu_trach_id ?? mo.nguoi_luat);
    lpb.xacNhanNhanTin(giu, mo.id);
    xoaNho();
    const xg = lpb.xemNhanTin(giu, mo.id);
    const k = gv.xemGiaoViec(giu, 'nhan_tin', mo.id);
    assert(xg.trangThai === 'xong' && xg.em.length === 1 && xg.gvLopMoi.length === 1 && xg.coTheMoLai && k.hoanThanh?.xong && k.hoanThanh.coThe,
      `đã xong vẫn đủ + bấm lại được: ${JSON.stringify({ tt: xg.trangThai, em: xg.em.length, gv: xg.gvLopMoi.length, ht: k.hoanThanh })}`);
    lpb.moLaiNhanTin(giu, mo.id);
    xoaNho();
    assert(lpb.xemNhanTin(giu, mo.id).trangThai === 'mo', 'bấm lại → chưa xong');
  }));

  check('LPB-26 · PTA 16/12 (PR-20b "tuyến đếm theo bước"): "Xong x/y" của tuyến lô Chuyển lớp đếm bước người dùng thấy — bước con gập trong dải (Bàn giao chung, từng môn) không tính', () => thu(() => {
    const { nguon, dich } = dung();
    gan(nguon, GV[1], 'listening', false);
    xoaNho();
    const [la] = ra(nguon, dich, [em(nguon), em(nguon)]);
    const ty: any = tuyen.dungTuyen(P.mbManager, { loai: 'chuyen_lop_lo', khoa: String(la) });
    xoaNho();
    const thay = ty.buoc.filter((b: any) => !(b.cha && b.cungLuc));
    assert(ty.buoc.some((b: any) => b.cha && b.cungLuc), 'có bước con gập (để phép kiểm có nghĩa)');
    assert(ty.tong === thay.length && ty.xong === thay.filter((b: any) => b.trangThai === 'xong').length, `tong ${ty.tong} / thấy ${thay.length} / mọi bước ${ty.buoc.length}`);
  }));

  /* ---------------------------------------------------------------- LOI-2 (RA-2711, PTA rà #2290) */
  check('L2-9 · việc Nhận thông tin lớp MB: giao cho BPXL chi nhánh khác (CP) được — N77 BPXL mọi chi nhánh (trước 400); N287: GV chi nhánh khác theo dõi được, người hết vai 400', () => thu(() => {
    const { nguon, dich } = dung();
    ra(nguon, dich, [em(nguon)]);
    const nt = ntCua(dich)[0];
    const bpCp = accounts.createAccount(P.admin, { email: `lpb0.l29${accounts.EMAIL_SUFFIX}`, password: 'matkhau-lpb0', fullName: 'Thử L2-9 BPXL CP', roles: [{ role: 'scheduler', branches: ['CP'] }] }).userId;
    xoaNho();
    const k = gv.xemGiaoViec(P.mbManager, 'nhan_tin', nt.id);
    const doi = gv.doiPhuTrach(P.mbManager, 'nhan_tin', nt.id, { userId: bpCp, phuTrachCu: k.duocGiao ? k.phuTrach[0]?.id ?? null : null });
    assert(doi.phuTrach[0]?.id === bpCp, `giao BPXL CP: ${JSON.stringify(doi.phuTrach)}`);
    const gvCp = get(`SELECT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'teacher' AND ur.status = 'active' AND ur.branch_id = (SELECT id FROM branches WHERE code = 'CP')
        AND ur.user_id NOT IN (SELECT user_id FROM user_roles x WHERE x.status = 'active' AND (x.branch_id IS NULL OR x.branch_id = ?)) LIMIT 1`, MB).u;
    let ma = 0; try { gv.themTheoDoi(P.mbManager, 'nhan_tin', nt.id, { userIds: [gvCp] }); } catch (e: any) { ma = e.status; }
    assert(ma === 0, `N287: GV CP theo dõi việc MB: ${ma}`);
    conn.prepare(`UPDATE user_roles SET status = 'inactive' WHERE user_id = ?`).run(bpCp);
    xoaNho();
    try { gv.themTheoDoi(P.mbManager, 'nhan_tin', nt.id, { userIds: [bpCp] }); } catch (e: any) { ma = e.status; }
    assert(ma === 400, `người hết vai: ${ma}`);
  }));

  check('L2-10 · Nhận thông tin "n HV" ở Công việc bỏ HV Lưu trữ — một nguồn với panel (trước: dòng đếm cả HV Lưu trữ)', () => thu(() => {
    const { nguon, dich } = dung();
    const a = em(nguon), b = em(nguon);
    ra(nguon, dich, [a, b]);
    const nt = ntCua(dich)[0];
    conn.prepare(`UPDATE students SET archived_at = ? WHERE id = ?`).run(new Date().toISOString(), b);
    xoaNho();
    const giu = nt.phu_trach_id ?? nt.nguoi_luat;
    const it = ((myWork(loadPrincipal(giu), {}) as any).items as any[]).find((i) => i.key === `nhan_tin:${nt.id}`);
    const panel = lpb.xemNhanTin(P.mbManager, nt.id).em.length;
    assert(it && it.count === panel && panel === 1, `dòng ${it?.count} · panel ${panel}`);
  }));

  /* ---------------------------------------------------------------- LPB-2a (panel Nhận thông tin) */
  await t.checkAsync('LPB2a-1 · HTTP đầu-cuối: MỌI dòng tab Nhận thông tin của Head và của CVXL lớp đích → GET panel 200 (bảng HV, chuỗi chấm) → Xác nhận 200 (rời danh sách) → Hoàn tác 200 (về lại)', async () => {
    const { nguon, dich } = dung();
    const e1 = em(nguon);
    /* N249 (chủ SP 16/12, thay PTA rà #2292): bảng chỉ còn Học viên · Vào tuần — lượt Progress đã xếp KHÔNG còn trong dữ liệu panel; GV lớp mới thay cột lịch. */
    const cyc = get('SELECT id FROM learning_cycles WHERE student_id = ?', e1).id;
    conn.prepare(`INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, planned_period_id, status, created_at) VALUES (?, ?, 2, 'progress', ?, ?, 'planned', ?)`)
      .run(cyc, e1, nguon, week.ensurePeriod(d.mondayOfDate(addDays(TODAY, 14))).id, new Date().toISOString());
    ra(nguon, dich, [e1, em(nguon)]);
    const cvxl = accounts.createAccount(P.admin, { email: `lpb0.2a${accounts.EMAIL_SUFFIX}`, password: 'matkhau-lpb0', fullName: 'Thử LPB2a CVXL', roles: [{ role: 'scheduler', branches: ['MB'] }] }).userId;
    xoaNho();
    xl.ganXepLich(loadPrincipal(cvxl), dich, { userId: cvxl, cu: xl.xemXepLich(dich)?.userId ?? null }); xoaNho();
    assert(ntCua(dich)[0].nguoi_luat === cvxl, `CVXL nhận lớp đích: ${ntCua(dich)[0].nguoi_luat}`);
    const { createApp } = await import('../app.ts');
    const may = createApp().listen(0);
    const cong = (may.address() as any).port as number;
    try {
      const vao = async (userId: number) => (await fetch(`http://127.0.0.1:${cong}/api/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId }) }))
        .headers.get('set-cookie')?.split(';')[0] ?? '';
      const goi = async (cookie: string, url: string, m = 'GET') => { const r = await fetch(`http://127.0.0.1:${cong}/api${url}`, { method: m, headers: { cookie } }); let j: any = null; try { j = await r.json(); } catch { /* */ } return { s: r.status, j }; };
      for (const [ten, uid, nguoi] of [['CVXL lớp đích', cvxl, ''], ['Head', P.mbManager.userId, '?nguoi=tat-ca']] as const) {
        const ck = await vao(uid);
        const dong = ((await goi(ck, `/my-work${nguoi}`)).j?.dong ?? []).filter((i: any) => i.group === 'nhan_tin');   // HTTP trả `dong` (nheMyWork)
        assert(dong.length > 0, `${ten}: tab Nhận thông tin rỗng`);
        for (const d of dong) {
          const id = Number(String(d.key).split(':')[1]);
          const pn = await goi(ck, `/giao-viec/nhan_tin/${id}`);
          assert(pn.s === 200 && pn.j?.nhanTin?.id === id && Array.isArray(pn.j.nhanTin.em), `${ten}: panel ${d.key} → ${pn.s}`);
          /* PTA rà #2292 (mockup L3a): dòng ghi "Chuyển lớp · vào {tuần}", không lặp "Nhận thông tin". */
          assert(/^Chuyển lớp( · vào W\d [A-Z]{3}(, W\d [A-Z]{3})*)?$/.test(   // lỗi cẩm nang 03/12: em vào nhiều tuần ghi đủ tuần
d.contextLabel ?? ''), `${ten}: chữ dòng "${d.contextLabel}"`);
        }
      }
      /* CVXL giữ việc lớp đích: Xác nhận → việc rời danh sách của CVXL; Hoàn tác → về lại. */
      const ck = await vao(cvxl);
      const nt = ntCua(dich)[0];
      const bang = (await goi(ck, `/giao-viec/nhan_tin/${nt.id}`)).j?.nhanTin?.em ?? [];
      const pn0 = (await goi(ck, `/giao-viec/nhan_tin/${nt.id}`)).j?.nhanTin;
      assert(bang.every((x: any) => !('lichMock' in x)) && bang.find((x: any) => x.studentId === e1)?.ma, `N249: không cột lịch, có mã HV: ${JSON.stringify(bang[0])}`);
      const gvDich = get('SELECT full_name FROM users WHERE id = ?', GV[1]).full_name;
      assert(pn0.gvLopMoi.length === 1 && pn0.gvLopMoi[0].lop.id === dich && pn0.gvLopMoi[0].gv[0].mon === 'GVCN' && pn0.gvLopMoi[0].gv[0].ten === gvDich, `N249 GV lớp mới: ${JSON.stringify(pn0.gvLopMoi)}`);
      assert(/^Chuyển lớp · vào W\d [A-Z]{3}$/.test(((await goi(ck, '/my-work')).j?.dong ?? []).find((i: any) => i.key === `nhan_tin:${nt.id}`)?.contextLabel ?? ''), 'chữ dòng CVXL');
      const coDong = async () => ((await goi(ck, '/my-work')).j?.dong ?? []).some((i: any) => i.key === `nhan_tin:${nt.id}`);
      assert(await coDong(), 'CVXL lớp đích không có dòng việc lớp đích');
      const xn = await goi(ck, `/giao-viec/nhan_tin/${nt.id}/xac-nhan`, 'POST');
      assert(xn.s === 200 && xn.j?.nhanTin?.trangThai === 'xong' && xn.j.nhanTin.coTheMoLai, `Xác nhận: ${xn.s} ${JSON.stringify(xn.j?.nhanTin?.trangThai)}`);
      assert(!(await coDong()), 'đã xác nhận mà dòng còn ở danh sách');
      const ml = await goi(ck, `/giao-viec/nhan_tin/${nt.id}/mo-lai`, 'POST');
      assert(ml.s === 200 && ml.j?.nhanTin?.trangThai === 'mo' && (await coDong()), `Hoàn tác: ${ml.s}`);
    } finally { may.close(); }
  });
}

