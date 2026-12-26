/** PHÉP KIỂM PR-CT — quyết định chuyển lớp do Quản lý quyết + bàn giao (đặc tả §3.1f Q30-1…Q30-4, kế hoạch 2026-09-30-pr-ct). */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrCtTests(t: YThucTestKit) {
  const { check, assert } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  console.log('\nPR-CT · Chuyển lớp do Quản lý quyết + Bàn giao');

  // ------------------------------------------------------------------ khối 1 · luật thuần chuyenLop.ts
  const HOM_NAY = '2026-09-30';   // Thứ Tư; Thứ Hai tuần này = 2026-09-28
  const dong = (o: Record<string, unknown> = {}) => ({
    huong: 'len_lop', lopDichId: 5, lopDichFt: false, nguonFt: false, tuan: '2026-10-05', homNay: HOM_NAY,
    lyDo: null, khacGoiY: false, mucTieu: null, ngayXemLai: null, ...o,
  });

  check('CT (1a) · tuanChonDuoc từ Thứ Tư / Thứ Hai / Chủ nhật: không bao giờ ra tuần hiện tại, đủ 6 Thứ Hai liên tiếp', () => {
    for (const hn of ['2026-09-30', '2026-09-28', '2026-10-04']) {
      const ds: string[] = d.tuanChonDuoc(hn);
      assert(ds.length === 6, `${hn}: ${ds.length} tuần`);
      assert(ds[0] === '2026-10-05', `${hn}: tuần đầu ${ds[0]}`);
      assert(ds.every((x, i) => d.tuanHopLe(x, hn) && (i === 0 || Date.parse(x) - Date.parse(ds[i - 1]) === 7 * 86_400_000)), `${hn}: ${ds}`);
    }
    assert(d.tuanChonDuoc('2026-10-05', 2).join() === '2026-10-12,2026-10-19', 'n = 2 từ Thứ Hai');
  });
  check('CT (1b) · tuanHopLe: Thứ Hai tuần này / ngày không phải Thứ Hai / rỗng / sai dạng → false; Thứ Hai tuần sau → true', () => {
    assert(!d.tuanHopLe('2026-09-28', HOM_NAY), 'tuần hiện tại');
    assert(!d.tuanHopLe('2026-10-06', HOM_NAY), 'Thứ Ba');
    assert(!d.tuanHopLe(null, HOM_NAY) && !d.tuanHopLe('', HOM_NAY) && !d.tuanHopLe('05/10/2026', HOM_NAY), 'rỗng / sai dạng');
    assert(!d.tuanHopLe('2026-09-21', HOM_NAY), 'tuần đã qua');
    assert(d.tuanHopLe('2026-10-05', HOM_NAY), 'Thứ Hai tuần sau');
  });
  check('CT (1c) · hanBanGiao theo L33 (S3 XM-1, GVBM = GVCN): T4 30/09 → CN 04/10 · T6 02/10 → T2 05/10', () => {
    const h = d.hanBanGiao('2026-09-30');
    assert(h.gvbm === '2026-10-04' && h.gvcn === '2026-10-04', JSON.stringify(h));
    assert(d.hanBanGiao('2026-10-02').gvcn === '2026-10-05', 'T6 → +3 ngày');
  });
  check('VH3 · Bàn giao "Cần lưu ý" (d17): gopCase gộp Case cùng đầu; viecDoNgoaiLe bỏ "Không có"', () => {
    const g = d.gopCase(['Final Test FOU · Listening không đạt', 'Final Test FOU · Reading không đạt', 'Mock · S chưa đạt', 'Case lẻ']);
    assert(JSON.stringify(g) === JSON.stringify(['Final Test FOU · Listening · Reading không đạt', 'Mock · S chưa đạt', 'Case lẻ']), JSON.stringify(g));
    assert(d.viecDoNgoaiLe('Không có') === null && d.viecDoNgoaiLe('1 bài chưa làm') === '1 bài chưa làm', 'viecDoNgoaiLe');
  });
  check('CT (1d) · coPhieu (N128 ①): trừ Dừng học hẳn + bảo lưu · canLopDich: trừ Tạm dừng học (bảo lưu) và Dừng học hẳn', () => {
    for (const h of d.HUONG_LENH) {
      assert(d.coPhieu(h) === (h !== 'dung_hoc' && h !== 'bao_luu'), `coPhieu ${h}`);
      assert(d.canLopDich(h) === (h !== 'dung_hoc' && h !== 'bao_luu'), `canLopDich ${h}`);
    }
  });
  check('CT (1e) · kiemDongLenh: dòng đủ → null; thiếu hướng → "Chọn hướng cho HV"; thiếu lớp chuyển đến → "Chọn lớp chuyển đến"', () => {
    assert(d.kiemDongLenh(dong()) === null, 'dòng đủ');
    assert(d.kiemDongLenh(dong({ huong: null })) === 'Chọn hướng cho HV', 'thiếu hướng');
    assert(d.kiemDongLenh(dong({ lopDichId: null })) === 'Chọn lớp chuyển đến', 'thiếu lớp chuyển đến');
    assert(d.kiemDongLenh(dong({ huong: 'bao_luu', lopDichId: null, lyDo: 'đi xa', ngayXemLai: '2026-11-02' })) === null, 'tạm dừng học (bảo lưu) không cần lớp chuyển đến');
  });
  check('CT (1f) · kiemDongLenh: tuần hiện tại / trống / không phải Thứ Hai → "Tuần bắt đầu phải là hôm nay hoặc từ tuần sau trở đi"', () => {
    for (const tuan of ['2026-09-28', '2026-10-06']) {
      assert(d.kiemDongLenh(dong({ tuan })) === d.LOI_TUAN_BAT_DAU, `tuần ${tuan}`);
    }
    assert(d.kiemDongLenh(dong({ tuan: null })) === 'Chọn tuần bắt đầu.', 'OV-11g HL-12: ô trống nói "Chọn tuần bắt đầu."');
  });
  check('CT (1g) · kiemDongLenh: chọn khác gợi ý hoặc Tạm dừng học (bảo lưu) / Dừng học hẳn mà thiếu lý do → "Ghi lý do ngắn"; Chuyển lớp không cần (N56 ②)', () => {
    assert(d.kiemDongLenh(dong({ khacGoiY: true, lyDo: '' })) === 'Ghi lý do ngắn', 'khác gợi ý');   // PR-MTa T7: bỏ tối thiểu 3 ký tự
    assert(d.kiemDongLenh(dong({ khacGoiY: true, lyDo: '   ' })) === 'Ghi lý do ngắn', 'lý do toàn dấu cách');
    assert(d.kiemDongLenh(dong({ khacGoiY: true, lyDo: 'a' })) === null, 'một ký tự là đủ (PR-MTa T7)');
    assert(d.kiemDongLenh(dong({ huong: 'chuyen_lop' })) === null, 'chuyển lớp: Lý do tuỳ chọn (N56 ②)');
    assert(d.kiemDongLenh(dong({ huong: 'dung_hoc', lopDichId: null })) === 'Ghi lý do ngắn', 'dừng học hẳn');
    assert(d.kiemDongLenh(dong()) === null, 'lên lớp theo gợi ý không cần lý do');
  });
  check('CT (1h) · kiemDongLenh: lên FT thiếu / sai Target → "Ghi Target (hoặc KCK)"; số hợp lệ và KCK qua; FT → FT không cần Target', () => {
    const ft = { huong: 'fast_track', lopDichFt: true };
    assert(d.kiemDongLenh(dong(ft)) === 'Ghi Target (hoặc KCK)', 'thiếu');
    assert(d.kiemDongLenh(dong({ ...ft, mucTieu: 9.5 })) === 'Ghi Target (hoặc KCK)', '9.5');
    assert(d.kiemDongLenh(dong({ ...ft, mucTieu: 6.3 })) === 'Ghi Target (hoặc KCK)', 'không bước .5');
    assert(d.kiemDongLenh(dong({ ...ft, mucTieu: 6 })) === null && d.kiemDongLenh(dong({ ...ft, mucTieu: 'KCK' })) === null, '6.0 và KCK');
    assert(d.kiemDongLenh(dong({ huong: 'chuyen_lop', lopDichFt: true, nguonFt: true, lyDo: 'gộp lớp' })) === null, 'FT → FT');
  });
  check('CT (1i) · kiemDongLenh: tạm dừng học (bảo lưu) thiếu tuần xem lại → "Chọn tuần xem lại"', () => {
    assert(d.kiemDongLenh(dong({ huong: 'bao_luu', lopDichId: null, lyDo: 'đi xa' })) === 'Chọn tuần xem lại', 'thiếu tuần xem lại');
  });
  check('CT (1j) · Q30-4: kiemDongLenh không có nhánh "thiếu điểm Final Test" — dòng cùng dữ liệu vẫn null (mọi tham số đều không nhắc điểm)', () => {
    assert(d.kiemDongLenh(dong()) === null, 'HV thiếu điểm P vẫn chuyển được');
    assert(!/điểm/i.test(String(d.kiemDongLenh(dong({ huong: null })))), 'câu lỗi không nói điểm');
  });
  check('CT (1k) · tomTatLenh: đúng 5 câu mockup C — 4 lên BE · 1 lên FT · 1 học lại · 1 tạm dừng học (bảo lưu) · "Chưa gửi"', () => {
    const cau: string[] = d.tomTatLenh([
      { ten: 'Vũ Gia An', huong: 'len_lop', lopDich: 'MB BE 04', tuan: '2026-10-05' },
      { ten: 'Ngô Minh Huy', huong: 'len_lop', lopDich: 'MB BE 04', tuan: '2026-10-05', ghiChu: 'có PA bổ trợ miễn phí P, 2 buổi, và Mini Test' },
      { ten: 'Lê Hải Mai', huong: 'len_lop', lopDich: 'MB BE 04', tuan: '2026-10-05' },
      { ten: 'Trịnh Đức Long', huong: 'len_lop', lopDich: 'MB BE 04', tuan: '2026-10-05' },
      { ten: 'Đỗ Bảo Linh', huong: 'fast_track', lopDich: 'MB FT 105 · LT1', tuan: '2026-10-05', mucTieu: 6 },
      { ten: 'Hoàng Khánh Vy', huong: 'hoc_lai', lopDich: 'MB FOU 14', tuan: '2026-10-12' },
      { ten: 'Phan Quang Nam', huong: 'bao_luu', tuan: '2026-10-05', ngayXemLai: '2026-10-26' },
      { ten: 'Bùi Thu Trang', huong: null },
    ], HOM_NAY);
    assert(cau.length === 5, `${cau.length} câu: ${cau.join(' | ')}`);
    assert(cau[0].startsWith('4 HV lên MB BE 04 từ W2 OCT (Vũ Gia An, Ngô Minh Huy, Lê Hải Mai, Trịnh Đức Long).'), cau[0]);
    assert(cau[0].includes('Ngô Minh Huy có PA bổ trợ miễn phí P'), cau[0]);
    assert(cau[1] === '1 HV lên FT MB FT 105 · LT1 từ W2 OCT (Đỗ Bảo Linh, Target 6).', cau[1]);
    assert(cau[2] === '1 HV học lại MB FOU 14 từ W3 OCT (Hoàng Khánh Vy).', cau[2]);
    assert(cau[3] === '1 HV tạm dừng học (bảo lưu), xem lại W5 OCT (Phan Quang Nam).', cau[3]);
    assert(cau[4] === 'Chưa gửi: Bùi Thu Trang (chưa quyết).', cau[4]);
  });
  check('CT (1l) · tomTatLenh: cùng lớp chuyển đến khác tuần tách hai câu; danh sách rỗng → không câu nào', () => {
    const cau: string[] = d.tomTatLenh([
      { ten: 'A', huong: 'len_lop', lopDich: 'MB BE 04', tuan: '2026-10-05' },
      { ten: 'B', huong: 'len_lop', lopDich: 'MB BE 04', tuan: '2026-10-12' },
    ], HOM_NAY);
    assert(cau.length === 2 && cau[0].includes('W2 OCT') && cau[1].includes('W3 OCT'), cau.join(' | '));
    assert(d.tomTatLenh([], HOM_NAY).length === 0, 'rỗng');
  });
  check('CT (1m) · trangThaiPhieu: Đã xác nhận · Môn a/m · Chưa làm', () => {
    assert(d.trangThaiPhieu({ soMonDaGhi: 4, soMon: 4, daXacNhan: true }).nhan === 'Đã xác nhận', 'đã xác nhận (kể cả đủ môn)');
    const mon = d.trangThaiPhieu({ soMonDaGhi: 3, soMon: 4, daXacNhan: false });
    assert(mon.khoa === 'mon' && mon.nhan === 'Môn 3/4', JSON.stringify(mon));
    const chua = d.trangThaiPhieu({ soMonDaGhi: 0, soMon: 4, daXacNhan: false });
    assert(chua.khoa === 'chua-lam' && chua.nhan === 'Chưa làm', JSON.stringify(chua));
  });

  // ------------------------------------------------------------------ khối 2 · migrate cấu trúc (Task 2)
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const { default: SqliteDb } = await import('libsql');
  const { migratePrCt } = await import('../migrate/prCt.ts');
  const { migratePrOv3b } = await import('../migrate/prOv3b.ts');
  const { migratePrBacYThuc } = await import('../migrate/prBacYThuc.ts');
  const { migratePrL05c7 } = await import('../migrate/prL05c7.ts');
  const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
  const SCHEMA = fs.readFileSync(path.join(REPO, 'server/src/schema.sql'), 'utf8').replace(/\r\n/g, '\n');
  const cot = (db: any, bang: string) => (db.prepare(`PRAGMA table_info(${bang})`).all() as any[]).map((c) => `${c.name}:${c.type}:${c.notnull}:${c.pk}`);
  /** DB thời trước PR-CT: chữ schema.sql cắt từ khối chú thích của PR-CT (luôn nằm CUỐI file) trở đi. */
  const truocCt = () => {
    const i = SCHEMA.indexOf('/*\n * LỆNH CHUYỂN LỚP + BÀN GIAO (PR-CT');
    if (i < 0) throw new Error('schema.sql đổi khuôn — sửa bộ cắt của phép kiểm CT (2)');
    const m = new SqliteDb(':memory:');
    m.exec(SCHEMA.slice(0, i));
    return m;
  };

  check('CT (2a) · migrate chạy lặp được: lần một tạo 2 bảng, lần hai không báo gì; DB dựng từ schema.sql không bị đổi', () => {
    const m = truocCt();
    const a: string[] = []; migratePrCt(m, a);
    const b: string[] = []; migratePrCt(m, b);
    assert(a.length === 2 && b.length === 0, `${a.join(' | ')} ‖ ${b.join(' | ')}`);
    const c: string[] = []; migratePrCt(t.conn, c);
    assert(c.length === 0, `DB dựng từ schema.sql vẫn bị đổi: ${c.join(' | ')}`);
  });
  check('CT (2b) · DB migrate có cột GIỐNG HỆT DB dựng từ schema.sql (tên, kiểu, NOT NULL, thứ tự) và cùng chỉ mục', () => {
    const m = truocCt();
    migratePrCt(m, []);
    migratePrOv3b(m, []);   // OV-3b: + ban_giao_mon.lam_lai
    migratePrBacYThuc(m, []);   // N36: + lenh_chuyen_lop.reset_bac
    migratePrL05c7(m, []);   // L05 c7: + lenh_chuyen_lop.mon_bo
    const moi = new SqliteDb(':memory:');
    moi.exec(SCHEMA);
    for (const b of ['lenh_chuyen_lop', 'ban_giao_mon']) {
      assert(JSON.stringify(cot(m, b)) === JSON.stringify(cot(moi, b)), `${b}:\n  ${cot(m, b).join(',')}\n  ${cot(moi, b).join(',')}`);
    }
    const chiMuc = (db: any) => (db.prepare(`SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'lenh_chuyen_lop' AND name LIKE '%lenh%' ORDER BY name`).all() as any[]).map((x) => x.name).join();
    assert(chiMuc(m) === chiMuc(moi) && chiMuc(m).includes('ux_lenh_cho_hv'), `${chiMuc(m)} ‖ ${chiMuc(moi)}`);
  });
  check('CT (2c) · chỉ mục chặn lệnh "cho" thứ hai của cùng HV (lệnh đã chuyển / huỷ thì không chặn) · UNIQUE (lệnh, môn) chặn dòng môn thứ hai', () => {
    const m = new SqliteDb(':memory:');
    m.exec(SCHEMA);
    m.exec('PRAGMA foreign_keys = OFF');
    const lenh = (tt: string) => m.prepare(
      `INSERT INTO lenh_chuyen_lop (student_id, lop_nguon_id, huong, boi_canh, tuan_bat_dau, nguoi_ra_lenh, ngay_ra_lenh, trang_thai, tao_luc)
       VALUES (1, 1, 'bao_luu', 'cuoi-khoa', '2026-10-05', 1, '2026-09-30', ?, '2026-09-30')`).run(tt);
    const loi = (fn: () => void) => { try { fn(); return ''; } catch (e: any) { return String(e?.message ?? e); } };
    lenh('huy'); lenh('da_chuyen'); lenh('cho');
    assert(/UNIQUE/i.test(loi(() => lenh('cho'))), 'lệnh cho thứ hai phải bị chặn');
    const mon = () => m.prepare(`INSERT INTO ban_giao_mon (lenh_id, mon, noi_dung, nguoi_ghi, ghi_luc) VALUES (3, 'reading', 'x', 1, '2026-09-30')`).run();
    mon();
    assert(/UNIQUE/i.test(loi(mon)), 'dòng môn thứ hai của cùng lệnh phải bị chặn');
  });
  check('CT (2d) · nhãn nhật ký tiếng Việt cho 6 mã mới', () => {
    for (const ma of ['lenh_chuyen.tao', 'lenh_chuyen.sua', 'lenh_chuyen.huy', 'lenh_chuyen.thi_hanh', 'ban_giao.ghi_mon', 'ban_giao.xac_nhan']) {
      assert(d.nhanHanhDongNhatKy(ma) !== 'Thao tác hệ thống', `thiếu nhãn ${ma}`);
    }
  });

  // ------------------------------------------------------------------ dựng dữ liệu dùng chung cho các khối máy chủ
  const { TODAY, P, conn, checkAsync } = t;
  const luatLoTrinh: any = await import('../classes/luatLoTrinh.ts');
  const intake: any = await import('../classes/intake.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const transitionSvc: any = await import('../classes/transition.ts');
  const studentsSvc: any = await import('../students/students.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { createApp } = await import('../app.ts');
  const { getConfig, setConfig } = await import('../demoConfig.ts');
  const MB = (conn.prepare(`SELECT id FROM branches WHERE code = 'MB'`).get() as any).id as number;
  const CP = (conn.prepare(`SELECT id FROM branches WHERE code = 'CP'`).get() as any).id as number;
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const TUAN = d.tuanChonDuoc(TODAY) as string[];   // các Thứ Hai hợp lệ: TUAN[0] = tuần sau
  const mondayNow = d.mondayOfDate(TODAY) as string;
  /* OV-13l: TODAY (14/09) là Thứ Hai → "Thứ Hai tuần này" = "Ngay hôm nay" (hợp lệ, chuyển ngay). Tuần đã qua dùng Thứ Hai tuần trước. */
  const tuanQua = t.addDays(mondayNow, -7) as string;
  let seq = 0;
  const week: any = await import('../platform/week.ts');
  const schedule: any = await import('../classes/schedule.ts');
  /** OV-3b: hạn bàn giao lệnh Cuối khoá lớp thường = hết tuần Final, ≥ 2 ngày sau chốt (GVBM = GVCN). */
  const hanCk = (lop: number) => d.hanBanGiaoLenh({ nguonFt: false, boiCanh: 'cuoi-khoa', tuanFinal: schedule.classProgress(lop).finalWeekStart, ngay: TODAY });
  const lopMoi = (o: { branchId?: number; kind: string; ft?: boolean; route?: string | null; tuanHienTai?: number }) => {
    seq += 1;
    const cn = (get('SELECT code FROM branches WHERE id = ?', o.branchId ?? MB)).code as string;
    const bat = o.tuanHienTai !== undefined ? d.mondayOfDate(t.addDays(TODAY, -7 * (o.tuanHienTai - 1))) : TODAY;
    return (intake.createClass(P.admin, {
      code: `${cn}-CT${seq}`, branchId: o.branchId ?? MB, kind: o.kind, isFastTrack: !!o.ft, route: o.route ?? null,
      startDate: bat, startPeriodId: o.tuanHienTai !== undefined ? week.ensurePeriod(bat).id : undefined,
    }) as any).id as number;
  };
  const ganGv = (lop: number, userId: number, skill: string | null, core: boolean) => conn.prepare(
    `INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?, '2026-01-01', 'active', ?)`,
  ).run(userId, lop, skill, core ? 1 : 0, new Date().toISOString());
  const hocVien = (lop: number, ma: string | null, ft: boolean, target: number | null = null) => {
    seq += 1;
    const now = new Date().toISOString();
    const cn = get('SELECT branch_id FROM classes WHERE id = ?', lop).branch_id;
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`)
      .run(`PISA-CT${seq}`, `Hoc vien CT${seq}`, `hoc vien ct${seq}`, cn, now).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, lop, TODAY, now);
    const cyc = Number(conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, started_at, status, created_at) VALUES (?, 1, ?, ?, ?, ?, 'active', ?)`)
      .run(sid, ft ? 'LT1' : null, ma, target, TODAY, now).lastInsertRowid);
    return { sid, cyc };
  };
  const dongCua = (sid: number, huong: string, toClassId: number | null, o: Record<string, unknown> = {}) => ({ studentId: sid, huong, toClassId, tuan: TUAN[0], ...o });
  const lenhCua = (sid: number) => get(`SELECT * FROM lenh_chuyen_lop WHERE student_id = ? ORDER BY id DESC LIMIT 1`, sid);
  const maLoi = (fn: () => unknown): number | string => { try { fn(); return 'không ném'; } catch (e: any) { return e?.status ?? String(e?.message ?? e); } };

  /** Máy chủ thật + phiên demo theo người dùng — phép kiểm quyền đi qua đúng route như trình duyệt. */
  async function voiMayChu(fn: (goi: (userId: number, url: string, init?: RequestInit) => Promise<Response>) => Promise<void>) {
    const may = createApp().listen(0);
    const cong = (may.address() as any).port as number;
    const phien = new Map<number, string>();
    const goi = async (userId: number, url: string, init: RequestInit = {}) => {
      if (!phien.has(userId)) {
        const s = await fetch(`http://127.0.0.1:${cong}/api/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId }) });
        phien.set(userId, (s.headers.get('set-cookie') ?? '').split(';')[0]);
      }
      return fetch(`http://127.0.0.1:${cong}/api${url}`, { ...init, headers: { 'content-type': 'application/json', cookie: phien.get(userId)!, ...(init.headers ?? {}) } });
    };
    try { await fn(goi); } finally { may.close(); }
  }

  // ------------------------------------------------------------------ khối 3 · ra / sửa / huỷ quyết định + đổi quyền (Task 3)
  console.log('\nPR-CT · Ra / sửa / huỷ quyết định chuyển lớp (chỉ Quản lý lớp nguồn)');
  const nguon = lopMoi({ kind: 'FOU', tuanHienTai: 8 });
  const beDich = lopMoi({ kind: 'BE', tuanHienTai: 1 });
  const fouLai = lopMoi({ kind: 'FOU', tuanHienTai: 1 });
  const ftDich = lopMoi({ kind: 'FT', ft: true, route: 'LT1', tuanHienTai: 3 });
  const gvcnNguon = ganGv(nguon, P.normalCoreTeacher.userId, null, true) && loadPrincipal(P.normalCoreTeacher.userId);
  ganGv(beDich, P.normalSubjectTeacher.userId, null, true);
  const em = Array.from({ length: 8 }, () => hocVien(nguon, 'FOU', false).sid);
  const dongsMau = [
    ...em.slice(0, 4).map((s) => dongCua(s, 'len_lop', beDich)),
    dongCua(em[4], 'fast_track', ftDich, { mucTieu: 'KCK', ngayThi: '2027-06' }),
    dongCua(em[5], 'hoc_lai', fouLai, { tuan: TUAN[1] }),
    dongCua(em[6], 'bao_luu', null, { lyDo: 'đi xa', ngayXemLai: TUAN[3] }),
  ];   // em[7] "Chưa chọn": không gửi

  check('CT (3a) · QL ra quyết định cho 8 HV → 7 dòng, đủ hướng; HV chưa chọn không có lệnh; hạn bàn giao đúng; KCK ghi khong_cam_ket', () => {
    const r = lenh.raLenh(P.mbManager, { lopNguonId: nguon, boiCanh: 'cuoi-khoa', tuanChung: null, dongs: dongsMau });
    assert(r.ok.length === 7 && r.failed.length === 0, JSON.stringify(r));
    assert(!lenhCua(em[7]), 'HV chưa chọn không có lệnh');
    const l = lenhCua(em[0]);
    const h = hanCk(nguon);
    assert(l.trang_thai === 'cho' && l.tuan_bat_dau === TUAN[0] && l.han_gvbm === h.gvbm && l.han_gvcn === h.gvcn && l.nguoi_ra_lenh === P.mbManager.userId, JSON.stringify(l));
    const kck = lenhCua(em[4]);
    assert(kck.khong_cam_ket === 1 && kck.muc_tieu === null && kck.ngay_thi === '2027-06', JSON.stringify(kck));
    const bl = lenhCua(em[6]);
    assert(bl.lop_dich_id === null && bl.ngay_xem_lai === TUAN[3] && bl.han_gvcn === null, `N128 ①: bảo lưu không có phiếu bàn giao ${JSON.stringify(bl)}`);
    assert(get(`SELECT COUNT(*) n FROM audit_logs WHERE action = 'lenh_chuyen.tao' AND entity_id = ?`, nguon).n === 1, 'một dòng nhật ký cho cả lô');
  });
  check('CT (3b) · Q30-4: HV thiếu điểm Final Test vẫn có lệnh (không dòng nào bị khoá vì điểm) — cả 7 HV đều chưa có điểm nào', () => {
    assert(get(`SELECT COUNT(*) n FROM assessment_scores s JOIN assessment_attempts a ON a.id = s.attempt_id WHERE a.student_id IN (${em.join(',')})`).n === 0, 'dữ liệu: chưa HV nào có điểm');
    assert(get(`SELECT COUNT(*) n FROM lenh_chuyen_lop WHERE lop_nguon_id = ?`, nguon).n === 7, 'đủ 7 lệnh');
  });
  check('CT (3c) · ra lại cho HV có lệnh → SỬA lệnh cũ (không dòng thứ hai; N333: đổi tuần → hạn bàn giao theo tuần mới), nhật ký "sửa"', () => {
    const truoc = lenhCua(em[0]);
    const r = lenh.raLenh(P.mbManager, { lopNguonId: nguon, boiCanh: 'cuoi-khoa', tuanChung: null, dongs: [dongCua(em[0], 'hoc_lai', fouLai, { tuan: TUAN[2] })] });
    assert(r.ok.length === 1, JSON.stringify(r));
    assert(get(`SELECT COUNT(*) n FROM lenh_chuyen_lop WHERE student_id = ?`, em[0]).n === 1, 'vẫn một lệnh');
    const sau = lenhCua(em[0]);
    assert(sau.id === truoc.id && sau.huong === 'hoc_lai' && sau.lop_dich_id === fouLai && sau.tuan_bat_dau === TUAN[2] && sau.han_gvcn === t.addDays(TUAN[2], -1) && sau.sua_luc, JSON.stringify(sau));
    assert(get(`SELECT COUNT(*) n FROM audit_logs WHERE action = 'lenh_chuyen.sua' AND entity_id = ?`, nguon).n === 1, 'nhật ký sửa');
  });
  check('CT (3d) · dòng sai vào failed, dòng đúng vẫn ghi: tuần hiện tại · thiếu lớp chuyển đến · lớp chuyển đến sai chương trình · lên FT thiếu Target · HV không thuộc lớp', () => {
    const lo = hocVien(nguon, 'FOU', false).sid;
    const ngoai = hocVien(fouLai, 'FOU', false).sid;
    const r = lenh.raLenh(P.mbManager, { lopNguonId: nguon, boiCanh: 'cuoi-khoa', tuanChung: null, dongs: [
      dongCua(em[1], 'len_lop', beDich, { tuan: tuanQua }),
      dongCua(em[2], 'len_lop', null),
      dongCua(em[3], 'len_lop', fouLai),
      dongCua(em[5], 'fast_track', ftDich),
      dongCua(ngoai, 'len_lop', beDich),
      dongCua(lo, 'len_lop', beDich),
    ] });
    const msg = (s: number) => r.failed.find((x: any) => x.studentId === s)?.message ?? '';
    assert(r.ok.length === 1 && r.ok[0] === lo, JSON.stringify(r));
    assert(/từ tuần sau trở đi/.test(msg(em[1])) && msg(em[2]) === 'Chọn lớp chuyển đến' && /chương trình kế tiếp/.test(msg(em[3]))
      && /Target/.test(msg(em[5])) && /không thuộc lớp/.test(msg(ngoai)), JSON.stringify(r.failed));
    assert(lenhCua(em[1]).tuan_bat_dau === TUAN[0], 'lệnh cũ của dòng sai giữ nguyên');
  });
  check('CT (3e) · 403: GVCN lớp nguồn · GVBM · QL chi nhánh khác · QL chi nhánh ĐÍCH đều không ra / sửa / huỷ được lệnh', () => {
    const gvbm = loadPrincipal(P.subjectTeacher.userId);
    ganGv(nguon, gvbm.userId, 'listening', false);
    const gvbm2 = loadPrincipal(P.subjectTeacher.userId);
    const cpDich = lopMoi({ branchId: CP, kind: 'BE', tuanHienTai: 1 });
    const l = lenhCua(em[1]);
    for (const [ten, who] of [['GVCN', gvcnNguon], ['GVBM', gvbm2], ['Head chi nhánh khác/đích', P.cpManager]] as const) {
      assert(maLoi(() => lenh.raLenh(who, { lopNguonId: nguon, boiCanh: 'cuoi-khoa', tuanChung: null, dongs: [dongCua(em[1], 'len_lop', beDich)] })) === 403, `${ten} ra quyết định phải 403`);
      assert(maLoi(() => lenh.suaLenh(who, l.id, { tuan: TUAN[2] })) === 403, `${ten} sửa quyết định phải 403`);
      assert(maLoi(() => lenh.huyLenh(who, l.id, 'thử huỷ')) === 403, `${ten} huỷ quyết định phải 403`);
    }
    /* QL chi nhánh đích (CP) ra quyết định từ lớp nguồn MB cho lớp chuyển đến CP: vẫn 403 — quyền theo lớp NGUỒN. */
    assert(maLoi(() => lenh.raLenh(P.cpManager, { lopNguonId: nguon, boiCanh: 'cuoi-khoa', tuanChung: null, dongs: [dongCua(em[1], 'len_lop', cpDich)] })) === 403, 'QL chi nhánh đích phải 403');
    assert(maLoi(() => studentsSvc.transferStudent(gvcnNguon, em[1], beDich, TODAY, 'Đổi lịch học', { noNote: true })) === 403, 'transferStudent bởi GVCN phải 403');
    assert(maLoi(() => transitionSvc.applyTransition(gvcnNguon, { fromClassId: nguon, effectiveDate: TODAY, dongs: [] })) === 403, 'applyTransition bởi GVCN phải 403');
    assert(maLoi(() => luatLoTrinh.xemChuyenLop(gvcnNguon, em[1])) === 403, 'GVCN mở panel RA LỆNH (xemChuyenLop) phải 403');
    assert(maLoi(() => luatLoTrinh.lopDichChoChuyen(gvcnNguon, em[1])) === 'không ném' && maLoi(() => luatLoTrinh.lopDichChoChuyen(gvbm2, em[1])) === 403, 'GVCN xem được danh sách lớp để Đề xuất chuyển lớp; GVBM thì không');
    assert(!luatLoTrinh.coTheChuyenLop(gvcnNguon, em[1]) && !!luatLoTrinh.coTheChuyenLop(P.mbManager, em[1]), 'coTheChuyenLop: QL có, GVCN không');
  });
  check('CT (3f) · sửa / huỷ đúng luật: lý do huỷ ghi lại khi có; huỷ xong → HV có thể có lệnh mới; huỷ hai lần → 409; sau tuần bắt đầu giữ tuần cũ → 400', () => {
    const l = lenhCua(em[2]);
    /* #8 (bản rà 11/11): lý do huỷ không bắt buộc — ca trống ở prChuyenLopSuaSai. */
    lenh.huyLenh(P.mbManager, l.id, 'Phụ huynh xin ở lại');
    const sau = lenhCua(em[2]);
    assert(sau.trang_thai === 'huy' && sau.huy_boi === P.mbManager.userId && sau.ly_do_huy === 'Phụ huynh xin ở lại', JSON.stringify(sau));
    assert(maLoi(() => lenh.huyLenh(P.mbManager, l.id, 'huỷ lần hai')) === 409, 'huỷ hai lần phải 409');
    assert(maLoi(() => lenh.suaLenh(P.mbManager, l.id, { tuan: TUAN[2] })) === 409, 'sửa quyết định đã huỷ phải 409');
    const r = lenh.raLenh(P.mbManager, { lopNguonId: nguon, boiCanh: 'cuoi-khoa', tuanChung: null, dongs: [dongCua(em[2], 'len_lop', beDich)] });
    assert(r.ok.length === 1 && lenhCua(em[2]).trang_thai === 'cho', 'sau huỷ ra quyết định mới được (chỉ mục chỉ chặn lệnh "cho")');
    /* tuần bắt đầu đã tới (đặt lại bằng SQL) → sửa mà giữ tuần cũ bị chặn (tuần phải từ tuần sau). PR-S5F-a: huỷ / sửa sang tuần mới được — xem prS5fA. */
    const den = lenhCua(em[3]);
    conn.prepare('UPDATE lenh_chuyen_lop SET tuan_bat_dau = ? WHERE id = ?').run(tuanQua, den.id);
    assert(maLoi(() => lenh.suaLenh(P.mbManager, den.id, { lyDo: 'đổi ý' })) === 400, 'sửa sau tuần bắt đầu mà giữ tuần cũ phải 400');
    conn.prepare('UPDATE lenh_chuyen_lop SET tuan_bat_dau = ? WHERE id = ?').run(TUAN[0], den.id);
  });
  check('CT (3g) · suaLenh đổi được tuần / lớp chuyển đến / lý do và giữ phần còn lại; sai thì báo lỗi rõ', () => {
    const l = lenhCua(em[3]);
    lenh.suaLenh(P.mbManager, l.id, { tuan: TUAN[2], huong: 'len_lop', toClassId: beDich });
    const sau = lenhCua(em[3]);
    assert(sau.tuan_bat_dau === TUAN[2] && sau.lop_dich_id === beDich && sau.huong === 'len_lop', JSON.stringify(sau));
    assert(maLoi(() => lenh.suaLenh(P.mbManager, l.id, { tuan: tuanQua })) === 400, 'sửa sang tuần đã qua phải 400');
    assert(lenhCua(em[3]).tuan_bat_dau === TUAN[2], 'lỗi thì không đổi gì');
  });
  check('CT (3h) · thông báo "Sắp nhận": MỘT thông báo mỗi lớp chuyển đến cho GVCN (+ GVBM, S5 XM-b) lớp chuyển đến; ra quyết định thêm cùng ngày chỉ cập nhật số, không nhân đôi', () => {
    const gvcnDich = P.normalSubjectTeacher.userId;
    const dem = () => get(`SELECT COUNT(*) n FROM notifications WHERE user_id = ? AND kind = 'sap_nhan' AND entity_id = ?`, gvcnDich, beDich).n;
    assert(dem() === 1, `GVCN lớp chuyển đến phải có đúng 1 thông báo: ${dem()}`);
    /* S5 XM-b (PTA 08/12): GV bộ môn lớp chuyển đến cũng nhận "Sắp nhận" (một chuông / người). */
    const gvbm = (conn.prepare(`SELECT DISTINCT user_id u FROM teacher_assignments WHERE class_id = ? AND is_core = 0 AND status = 'active' AND user_id != ?`).all(beDich, P.mbManager.userId) as any[]).map((r) => r.u);
    for (const u of gvbm) assert(get(`SELECT COUNT(*) n FROM notifications WHERE user_id = ? AND kind = 'sap_nhan' AND entity_id = ?`, u, beDich).n === 1, `GVBM ${u} lớp chuyển đến thiếu "Sắp nhận"`);
    const them = hocVien(nguon, 'FOU', false).sid;
    lenh.raLenh(P.mbManager, { lopNguonId: nguon, boiCanh: 'cuoi-khoa', tuanChung: null, dongs: [dongCua(them, 'len_lop', beDich)] });
    assert(dem() === 1, `vẫn 1 thông báo sau khi thêm HV: ${dem()}`);
    const tb = get(`SELECT title, duong FROM notifications WHERE user_id = ? AND kind = 'sap_nhan' AND entity_id = ?`, gvcnDich, beDich);
    assert(/Sắp nhận \d+ HV/.test(tb.title) && tb.duong === `/hoc-vien/lop/${beDich}`, JSON.stringify(tb));
  });
  check('CT (3i) · transitionPlan trả thêm lenh, cheDo, tuanChon, tuanCuoiKhoa, tuanKetThuc; canEdit theo lớp nguồn; lớp FT: cheDo "ft" + lớp chuyển đến FT mọi lộ trình', () => {
    const plan = transitionSvc.transitionPlan(P.mbManager, nguon);
    const s0 = plan.students.find((x: any) => x.id === em[0]);
    assert(plan.cheDo === 'thuong' && plan.canEdit === true && plan.tuanChon[0] === TUAN[0] && plan.tuanChon.length === 6, JSON.stringify({ c: plan.cheDo, e: plan.canEdit, t: plan.tuanChon }));
    assert(s0.lenh?.huong === 'hoc_lai' && s0.lenh.tuan === TUAN[2] && s0.lenh.lopDichId === fouLai, JSON.stringify(s0.lenh));
    assert(plan.students.find((x: any) => x.id === em[7]).lenh === null, 'HV chưa quyết: lenh null');
    assert(plan.tuanKetThuc && plan.tuanCuoiKhoa && plan.tuanKetThuc >= plan.tuanCuoiKhoa, `${plan.tuanKetThuc} / ${plan.tuanCuoiKhoa}`);
    const kck = plan.students.find((x: any) => x.id === em[4]).lenh;
    assert(kck.mucTieu === 'KCK', JSON.stringify(kck));
    const ft2 = lopMoi({ kind: 'FT', ft: true, route: 'LT2', tuanHienTai: 5 });
    const planFt = transitionSvc.transitionPlan(P.mbManager, ftDich);
    assert(planFt.cheDo === 'ft' && planFt.candidates.some((c: any) => c.id === ft2 && c.route === 'LT2'), 'lớp FT: lớp chuyển đến gồm cả lộ trình khác');
    assert(transitionSvc.transitionPlan(gvcnNguon, nguon).canEdit === false, 'GVCN: canEdit false');
  });
  await checkAsync('CT (3j) · qua HTTP: GVCN / GVBM gọi POST /classes/:id/transition · POST /students/:id/transfer · PATCH /lenh-chuyen/:id · huỷ → 403; QL ra quyết định 200 và POST transfer một HV thành lệnh (chưa chuyển)', async () => {
    const l = lenhCua(em[3]);
    const gvbm = P.subjectTeacher.userId;
    await voiMayChu(async (goi) => {
      for (const uid of [P.normalCoreTeacher.userId, gvbm]) {
        const a = await goi(uid, `/classes/${nguon}/transition`, { method: 'POST', body: JSON.stringify({ dongs: [dongCua(em[3], 'len_lop', beDich)] }) });
        const b = await goi(uid, `/students/${em[3]}/transfer`, { method: 'POST', body: JSON.stringify({ toClassId: beDich, reasonCode: 'khac', reasonNote: 'thử nghiệm' }) });
        const c = await goi(uid, `/lenh-chuyen/${l.id}`, { method: 'PATCH', body: JSON.stringify({ tuan: TUAN[2] }) });
        const h = await goi(uid, `/lenh-chuyen/${l.id}/huy`, { method: 'POST', body: JSON.stringify({ lyDo: 'thử huỷ' }) });
        assert([a, b, c, h].every((r) => r.status === 403), `user ${uid}: ${[a, b, c, h].map((r) => r.status).join('/')}`);
      }
      const tuoi = hocVien(nguon, 'FOU', false).sid;
      const ok = await goi(P.mbManager.userId, `/classes/${nguon}/transition`, { method: 'POST', body: JSON.stringify({ tuanChung: TUAN[1], dongs: [{ studentId: tuoi, huong: 'len_lop', toClassId: beDich }] }) });
      const j: any = await ok.json();
      assert(ok.status === 200 && j.ok?.[0] === tuoi && lenhCua(tuoi).tuan_bat_dau === TUAN[1], `${ok.status} ${JSON.stringify(j)}`);
      const mot = hocVien(nguon, 'FOU', false).sid;
      const tf = await goi(P.mbManager.userId, `/students/${mot}/transfer`, { method: 'POST', body: JSON.stringify({ toClassId: fouLai, tuan: TUAN[0], reasonCode: 'khac', reasonNote: 'đổi lịch học' }) });
      assert(tf.status === 200 && lenhCua(mot).trang_thai === 'cho', `transfer QL: ${tf.status}`);
      assert(get('SELECT class_id FROM enrollments WHERE student_id = ? AND status = ?', mot, 'active').class_id === nguon, 'transfer chỉ RA LỆNH, HV vẫn ở lớp nguồn');
    });
  });
  // ------------------------------------------------------------------ khối 4 · thi hành đúng Thứ Hai tuần bắt đầu (Task 4)
  console.log('\nPR-CT · Thi hành lệnh đúng Thứ Hai tuần bắt đầu (cron + quét khi đọc, chạy lặp an toàn)');
  /* Dọn lệnh còn chờ của khối 3 để số đếm của khối này chỉ tính lệnh do chính nó dựng. */
  conn.prepare(`UPDATE lenh_chuyen_lop SET trang_thai = 'huy' WHERE trang_thai = 'cho'`).run();
  const THU_HAI = TUAN[0];
  const THU_TU = t.addDays(THU_HAI, 2);
  const demTruyVan = (fn: () => void): number => {
    let n = 0;
    const goc = conn.prepare.bind(conn);
    (conn as any).prepare = (sql: string) => { n += 1; return goc(sql); };
    try { fn(); } finally { (conn as any).prepare = goc; }
    return n;
  };
  /** Giả lập "hôm nay = ngày chạy": luật cũ (vd. Kết thúc học) cấm ngày hiệu lực sau hôm nay của bộ demo. */
  const chay = (ngay: string) => {
    const cu = getConfig('demo_date');
    setConfig('demo_date', ngay);
    try { return lenh.thiHanhLenhDenHan(ngay); } finally { setConfig('demo_date', cu); }
  };
  const enrHienTai = (sid: number) => get(`SELECT * FROM enrollments WHERE student_id = ? AND status = 'active'`, sid);
  const chuKyHienTai = (sid: number) => get(`SELECT * FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid);
  const ra = (who: any, lop: number, boiCanh: 'cuoi-khoa' | 'giua-khoa', dongs: any[]) => {
    const r = lenh.raLenh(who, { lopNguonId: lop, boiCanh, tuanChung: null, dongs });
    assert(!r.failed.length, `ra quyết định: ${JSON.stringify(r.failed)}`);
  };

  const nA = lopMoi({ kind: 'FOU', tuanHienTai: 9 });
  const dA = lopMoi({ kind: 'BE', tuanHienTai: 1 });
  const [a1, a2] = [hocVien(nA, 'FOU', false).sid, hocVien(nA, 'FOU', false).sid];
  ra(P.mbManager, nA, 'cuoi-khoa', [dongCua(a1, 'len_lop', dA), dongCua(a2, 'len_lop', dA)]);

  check('CT (4a) · chưa tới tuần bắt đầu → không làm gì và KHÔNG mở giao dịch (chỉ một câu đọc)', () => {
    let kq: any;
    const n = demTruyVan(() => { kq = lenh.thiHanhLenhDenHan(TODAY); });
    assert(kq.daChuyen === 0 && kq.huy === 0 && kq.loi === 0, JSON.stringify(kq));
    assert(n === 1, `phải đúng 1 câu đọc, được ${n}`);
    assert(lenhCua(a1).trang_thai === 'cho' && enrHienTai(a1).class_id === nA, 'HV vẫn ở lớp nguồn');
  });
  check('CT (4b) · tới Thứ Hai → chuyển, lệnh da_chuyen, ngày ghi danh lớp mới = Thứ Hai (M-08: hạn Ý thức đặt lại từ ngày này)', () => {
    const kq = chay(THU_HAI);
    assert(kq.daChuyen === 2 && kq.huy === 0 && kq.loi === 0, JSON.stringify(kq));
    const l = lenhCua(a1);
    assert(l.trang_thai === 'da_chuyen' && l.thi_hanh_luc && l.loi === null, JSON.stringify(l));
    assert(enrHienTai(a1).class_id === dA && enrHienTai(a1).started_at === THU_HAI, JSON.stringify(enrHienTai(a1)));
    assert(get(`SELECT ended_at, end_kind FROM enrollments WHERE student_id = ? AND class_id = ?`, a1, nA).ended_at === THU_HAI, 'ghi danh cũ đóng vào Thứ Hai');
    /* N229: lớp thường KHÔNG đóng ngay lúc chuyển (bỏ `dongLopNeuHet`) — chỉ lượt quét ngày (`dongLopTrong`, không gọi ở đây) đóng. */
    assert(get(`SELECT status FROM classes WHERE id = ?`, nA).status === 'active', 'lớp đóng ngay lúc chuyển');
    assert(get(`SELECT COUNT(*) n FROM audit_logs WHERE action = 'lenh_chuyen.thi_hanh' AND entity_id = ?`, nA).n === 1, 'một dòng nhật ký thi hành');
  });
  check('CT (4c) · gọi HAI lần liền → lần hai không làm gì (0 kết quả, một câu đọc, không chuyển đôi)', () => {
    let kq: any;
    const n = demTruyVan(() => { kq = lenh.thiHanhLenhDenHan(THU_HAI); });   // không có việc → không đụng ngày demo, không mở giao dịch
    assert(kq.daChuyen === 0 && kq.huy === 0 && kq.loi === 0 && n === 1, `${JSON.stringify(kq)} · ${n} câu`);
    assert(get(`SELECT COUNT(*) n FROM enrollments WHERE student_id = ? AND class_id = ?`, a1, dA).n === 1, 'không nhân đôi ghi danh');
  });
  check('CT (4d) · quét muộn (Thứ Tư) → ngày hiệu lực VẪN là Thứ Hai của lệnh', () => {
    const nB = lopMoi({ kind: 'FOU', tuanHienTai: 9 });
    const b1 = hocVien(nB, 'FOU', false).sid;
    ra(P.mbManager, nB, 'cuoi-khoa', [dongCua(b1, 'hoc_lai', lopMoi({ kind: 'FOU', tuanHienTai: 1 }))]);
    const kq = chay(THU_TU);
    assert(kq.daChuyen === 1, JSON.stringify(kq));
    assert(enrHienTai(b1).started_at === THU_HAI, `started_at ${enrHienTai(b1).started_at}`);
  });
  check('CT (4e) · HV đã Kết thúc học trước khi thi hành → lệnh "huy" (lý do hệ thống), báo người ra quyết định; HV khác cùng nhóm vẫn chuyển', () => {
    const nC = lopMoi({ kind: 'FOU', tuanHienTai: 9 });
    const dC = lopMoi({ kind: 'BE', tuanHienTai: 1 });
    const [c1, c2] = [hocVien(nC, 'FOU', false).sid, hocVien(nC, 'FOU', false).sid];
    ra(P.mbManager, nC, 'cuoi-khoa', [dongCua(c1, 'len_lop', dC), dongCua(c2, 'len_lop', dC)]);
    conn.prepare(`UPDATE enrollments SET status = 'completed', ended_at = ? WHERE student_id = ? AND status = 'active'`).run(TODAY, c1);
    const kq = chay(THU_HAI);
    assert(kq.huy === 1 && kq.daChuyen === 1, JSON.stringify(kq));
    const l = lenhCua(c1);
    assert(l.trang_thai === 'huy' && /không còn học lớp nguồn/.test(l.ly_do_huy) && enrHienTai(c2).class_id === dC, JSON.stringify(l));
    assert(get(`SELECT COUNT(*) n FROM notifications WHERE user_id = ? AND dedup_key = ?`, P.mbManager.userId, `lenh_huy:${l.id}`).n === 1, 'Đợt 49a (N503): máy huỷ quyết định → người ra quyết định biết');
    assert(get(`SELECT kind, cua_ban FROM notifications WHERE dedup_key = ?`, `lenh_huy:${l.id}`).kind === 'lenh_huy', 'loại mới, không dùng loại đã bỏ chuông');
  });
  check('CT (4f) · lớp chuyển đến bị kết thúc trước Thứ Hai → lệnh giữ "cho" + ghi lỗi, HV khác cùng nhóm vẫn chuyển; quét lại không sập', () => {
    const nD = lopMoi({ kind: 'FOU', tuanHienTai: 9 });
    const dOk = lopMoi({ kind: 'BE', tuanHienTai: 1 });
    const dHong = lopMoi({ kind: 'BE', tuanHienTai: 1 });
    const [e1, e2] = [hocVien(nD, 'FOU', false).sid, hocVien(nD, 'FOU', false).sid];
    ra(P.mbManager, nD, 'cuoi-khoa', [dongCua(e1, 'len_lop', dHong), dongCua(e2, 'len_lop', dOk)]);
    conn.prepare(`UPDATE classes SET status = 'finished' WHERE id = ?`).run(dHong);
    const kq = chay(THU_HAI);
    assert(kq.daChuyen === 1 && kq.loi === 0, JSON.stringify(kq));
    const l = lenhCua(e1);
    assert(l.trang_thai === 'cho' && /Lớp chuyển đến không hợp lệ/.test(l.loi) && enrHienTai(e1).class_id === nD, JSON.stringify(l));
    assert(enrHienTai(e2).class_id === dOk, 'HV cùng nhóm vẫn chuyển');
    assert(chay(THU_HAI).daChuyen === 0 && lenhCua(e1).trang_thai === 'cho', 'quét lại: vẫn lỗi, không mất lệnh');
    assert(get(`SELECT COUNT(*) n FROM notifications WHERE user_id = ? AND dedup_key = ?`, P.mbManager.userId, `lenh_loi:${l.id}`).n === 1, 'người ra quyết định được báo, một lần');
    conn.prepare(`UPDATE lenh_chuyen_lop SET trang_thai = 'huy' WHERE id = ?`).run(l.id);
  });

  const nE = lopMoi({ kind: 'FOU', tuanHienTai: 9 });
  const dBe = lopMoi({ kind: 'BE', tuanHienTai: 1 });
  const dLai = lopMoi({ kind: 'FOU', tuanHienTai: 1 });
  const dFt = lopMoi({ kind: 'FT', ft: true, route: 'LT1', tuanHienTai: 2 });
  const s8 = Array.from({ length: 8 }, () => hocVien(nE, 'FOU', false).sid);
  check('CT (4g) · lớp thường 8 HV Final Test (lên BE · lên FT có MT1–MT3 · KCK · học lại · tạm dừng học (bảo lưu) · dừng) → đúng luật cũ; HV thiếu điểm Final Test vẫn chuyển (Q30-4)', () => {
    ra(P.mbManager, nE, 'cuoi-khoa', [
      dongCua(s8[0], 'len_lop', dBe), dongCua(s8[1], 'len_lop', dBe), dongCua(s8[2], 'len_lop', dBe),
      dongCua(s8[3], 'fast_track', dFt, { mucTieu: 6.5, ngayThi: '2027-03' }), dongCua(s8[4], 'fast_track', dFt, { mucTieu: 'KCK' }),
      dongCua(s8[5], 'hoc_lai', dLai, { tuan: TUAN[1] }),
      dongCua(s8[6], 'bao_luu', null, { lyDo: 'đi du lịch', ngayXemLai: TUAN[4] }),
      dongCua(s8[7], 'dung_hoc', null, { lyDo: 'chuyển nhà' }),
    ]);
    const kq = chay(THU_HAI);
    assert(kq.daChuyen === 7 && kq.loi === 0, `Thứ Hai đầu chuyển 7 HV (HV học lại từ tuần sau): ${JSON.stringify(kq)}`);
    for (const i of [0, 1, 2]) assert(enrHienTai(s8[i]).class_id === dBe && chuKyHienTai(s8[i]).programme_code === 'BE', `HV ${i} lên BE`);
    const ft = chuKyHienTai(s8[3]);
    assert(enrHienTai(s8[3]).class_id === dFt && ft.route === 'LT1' && ft.target_score === 6.5 && ft.exam_month === '2027-03', JSON.stringify(ft));
    assert(get(`SELECT COUNT(*) n FROM assessment_attempts WHERE cycle_id = ?`, ft.id).n >= 3, 'MT1–MT3 mặc định');
    const kck = chuKyHienTai(s8[4]);
    assert(kck.khong_cam_ket === 1 && kck.target_score === null, JSON.stringify(kck));
    assert(get(`SELECT COUNT(*) n FROM assessment_attempts WHERE cycle_id = ? AND target_at_attempt IS NOT NULL`, kck.id).n === 0, 'KCK: MT không có kỳ vọng');
    assert(enrHienTai(s8[5]).class_id === nE && lenhCua(s8[5]).trang_thai === 'cho', 'HV học lại: tuần sau mới chuyển');
    assert(!enrHienTai(s8[6]) && get(`SELECT huong, ngay_xem_lai FROM lo_trinh_tiep_theo WHERE student_id = ?`, s8[6]).huong === 'bao_luu', 'tạm dừng học (bảo lưu)');
    assert(get(`SELECT status FROM students WHERE id = ?`, s8[7]).status === 'finished', 'dừng học hẳn = Kết thúc học');
    assert(get(`SELECT status FROM classes WHERE id = ?`, nE).status === 'active', 'còn HV học lại → lớp chưa kết thúc');
    const kq2 = chay(TUAN[1]);
    assert(kq2.daChuyen === 1 && enrHienTai(s8[5]).class_id === dLai && enrHienTai(s8[5]).started_at === TUAN[1], JSON.stringify(kq2));
    /* N229: HV cuối đi KHÔNG đóng lớp ngay — chỉ lượt quét ngày (`dongLopTrong`, không gọi ở đây). */
    assert(get(`SELECT status FROM classes WHERE id = ?`, nE).status === 'active', 'HV cuối cùng đi → lớp đóng ngay');
  });

  check('CT (4h) · FT tách 2 HV cùng lộ trình (Progress Test): lộ trình GIỮ NGUYÊN, Case đi theo HV, người nhận = GV cùng môn lớp mới (M-04)', () => {
    const ftA = lopMoi({ kind: 'FT', ft: true, route: 'LT1', tuanHienTai: 5 });
    const ftB = lopMoi({ kind: 'FT', ft: true, route: 'LT1', tuanHienTai: 5 });
    const gvW = P.w1Teacher ?? P.normalCoreTeacher;
    ganGv(ftB, gvW.userId, 'writing1', false);
    const [f1, f2] = [hocVien(ftA, 'FT', true, 6.5), hocVien(ftA, 'FT', true, 7)];
    const caseId = Number(conn.prepare(
      `INSERT INTO sos_cases (student_id, cycle_id, category, topic, origin_kind, status, sos_level, owner_user_id, detected_at, created_at)
       VALUES (?,?, 'writing1', 'writing1', 'teacher_report', 'open', 1, NULL, ?, ?)`,
    ).run(f1.sid, f1.cyc, TODAY, new Date().toISOString()).lastInsertRowid);
    ra(P.mbManager, ftA, 'giua-khoa', [dongCua(f1.sid, 'chuyen_lop', ftB, { lyDo: 'tách lớp đông' }), dongCua(f2.sid, 'chuyen_lop', ftB, { lyDo: 'tách lớp đông' })]);
    const kq = chay(THU_HAI);
    assert(kq.daChuyen === 2, JSON.stringify(kq));
    assert(chuKyHienTai(f1.sid).id === f1.cyc && enrHienTai(f1.sid).class_id === ftB && enrHienTai(f1.sid).started_at === THU_HAI, 'lộ trình giữ nguyên id');
    const c = get('SELECT status, owner_user_id FROM sos_cases WHERE id = ?', caseId);
    assert(c.status === 'open' && c.owner_user_id === gvW.userId, `Case: ${JSON.stringify(c)}`);
    assert(get(`SELECT status FROM classes WHERE id = ?`, ftA).status === 'active', 'lớp FT rút hết HV vẫn không tự kết thúc (Q21)');
  });
  check('CT (4i) · FT LT → lớp RF: GIỮ lộ trình của HV — cùng id, vẫn LT1 (LO-TRINH-THEO-HV 11/11 thay OV-13l đổi mã), sang lớp mới', () => {
    const ftLt = lopMoi({ kind: 'FT', ft: true, route: 'LT1', tuanHienTai: 5 });
    const ftRf = lopMoi({ kind: 'FT', ft: true, route: 'RF', tuanHienTai: 1 });
    const g = hocVien(ftLt, 'FT', true, 6.5);
    ra(P.mbManager, ftLt, 'giua-khoa', [dongCua(g.sid, 'chuyen_lop', ftRf, { lyDo: 'đổi lộ trình' })]);
    assert(chay(THU_HAI).daChuyen === 1, 'chuyển');
    const moi = chuKyHienTai(g.sid);
    assert(moi.id === g.cyc && moi.route === 'LT1' && moi.target_score === 6.5, JSON.stringify(moi));
  });
  await checkAsync('CT (4j) · chotVangDinhKy trả daChuyen; lỗi chuyển lớp không làm hỏng lượt quét (OV-1b: không còn chốt "-")', async () => {
    const chot: any = await import('../ops/chotVangDinhKy.ts');
    const nF = lopMoi({ kind: 'FOU', tuanHienTai: 9 });
    const dF = lopMoi({ kind: 'BE', tuanHienTai: 1 });
    const f = hocVien(nF, 'FOU', false).sid;
    ra(P.mbManager, nF, 'cuoi-khoa', [dongCua(f, 'len_lop', dF)]);
    setConfig('demo_date', THU_HAI);
    const a = chot.chotVangDinhKy({ ngay: THU_HAI, daKhoiTao: () => true });
    assert(a.daChuyen === 1 && enrHienTai(f).class_id === dF, JSON.stringify(a));
    const b = chot.chotVangDinhKy({ ngay: THU_HAI, daKhoiTao: () => true, chuyen: () => { throw new Error('hỏng giả'); } });
    assert(b.boQua === null && b.daChuyen === 0, JSON.stringify(b));
    assert(chot.chotVangDinhKy({ ngay: THU_HAI, daKhoiTao: () => false }).daChuyen === 0, 'chưa khởi tạo: bỏ qua');
    setConfig('demo_date', t.TODAY);
  });
  check('CT (4k) · nhóm thứ 41 để lượt sau: 41 nhóm (41 tuần khác nhau) → lượt một chuyển 40, lượt hai chuyển nốt 1', () => {
    const nG = lopMoi({ kind: 'FOU', tuanHienTai: 9 });
    const ems = Array.from({ length: 41 }, () => hocVien(nG, 'FOU', false).sid);
    const now = new Date().toISOString();
    ems.forEach((sid, i) => conn.prepare(
      `INSERT INTO lenh_chuyen_lop (student_id, lop_nguon_id, huong, boi_canh, tuan_bat_dau, ly_do, nguoi_ra_lenh, ngay_ra_lenh, trang_thai, tao_luc)
       VALUES (?,?, 'dung_hoc', 'cuoi-khoa', ?, 'chuyển nhà', ?, ?, 'cho', ?)`,
    ).run(sid, nG, t.addDays(t.addDays(THU_HAI, -7 * 45), 7 * i), P.mbManager.userId, TODAY, now));
    const kq1 = chay(THU_HAI);
    const kq2 = chay(THU_HAI);
    assert(kq1.daChuyen === 40 && kq2.daChuyen === 1, `${kq1.daChuyen} + ${kq2.daChuyen}`);
    assert(get(`SELECT COUNT(*) n FROM lenh_chuyen_lop WHERE lop_nguon_id = ? AND trang_thai = 'da_chuyen'`, nG).n === 41, 'đủ 41');
  });

  // ------------------------------------------------------------------ khối 5 · bàn giao: phiếu, dòng môn GVBM, GVCN xác nhận (Task 5)
  console.log('\nPR-CT · Bàn giao — phiếu tự điền, dòng môn GVBM, GVCN xác nhận');
  const bg: any = await import('../classes/banGiao.ts');
  /* Năm giáo viên KHÁC NHAU (vai Giáo viên) — bộ demo dùng chung một người cho nhiều vai P.* nên không dùng P.* ở khối này. */
  const GV = (all(`SELECT DISTINCT ur.user_id FROM user_roles ur JOIN roles r ON r.id = ur.role_id
     WHERE r.key = 'teacher' AND ur.status = 'active' AND ur.branch_id = ? ORDER BY ur.user_id LIMIT 5`, MB) as any[]).map((r) => ({ userId: r.user_id as number }));
  assert(GV.length === 5, `Cần 5 giáo viên chi nhánh MB, có ${GV.length}`);
  const n5 = lopMoi({ kind: 'FOU', tuanHienTai: 8 });
  const d5 = lopMoi({ kind: 'BE', tuanHienTai: 1 });
  ganGv(n5, GV[0].userId, null, true);
  ganGv(n5, GV[1].userId, 'listening', false);
  ganGv(n5, GV[2].userId, 'speaking', false);
  ganGv(d5, GV[3].userId, null, true);
  const gvcn5 = loadPrincipal(GV[0].userId);
  const gvbmL = loadPrincipal(GV[1].userId);
  const gvbmS = loadPrincipal(GV[2].userId);
  const gvDich = loadPrincipal(GV[3].userId);
  const em5 = Array.from({ length: 4 }, () => hocVien(n5, 'FOU', false).sid);
  ra(P.mbManager, n5, 'cuoi-khoa', [
    dongCua(em5[0], 'len_lop', d5), dongCua(em5[1], 'len_lop', d5), dongCua(em5[2], 'len_lop', d5),
    dongCua(em5[3], 'dung_hoc', null, { lyDo: 'chuyển nhà' }),
  ]);
  const monL = 'listening', monR = 'reading';
  check('CT (5a) · GVBM ghi đúng môn mình (UPSERT, sửa được); môn khác → 403; GVCN điền thay → dien_thay 1; rỗng / > 10 000 ký tự → 400', () => {
    const l = lenhCua(em5[0]);
    bg.ghiMon(gvbmL, l.id, monL, 'Nghe ý chính tốt, còn yếu dạng điền bản đồ.');
    bg.ghiMon(gvbmL, l.id, monL, 'Nghe tốt, cần luyện dạng điền bản đồ.');
    const m = get(`SELECT * FROM ban_giao_mon WHERE lenh_id = ? AND mon = ?`, l.id, monL);
    assert(m.noi_dung.startsWith('Nghe tốt') && m.dien_thay === 0 && m.nguoi_ghi === gvbmL.userId && all('SELECT id FROM ban_giao_mon WHERE lenh_id = ?', l.id).length === 1, JSON.stringify(m));
    assert(maLoi(() => bg.ghiMon(gvbmL, l.id, monR, 'Đọc chậm.')) === 403, 'GVBM môn khác phải 403');
    bg.ghiMon(gvcn5, l.id, monR, 'Đọc chậm với bài dài.');
    assert(get(`SELECT dien_thay FROM ban_giao_mon WHERE lenh_id = ? AND mon = ?`, l.id, monR).dien_thay === 1, 'GVCN điền thay');
    assert(maLoi(() => bg.ghiMon(gvbmL, l.id, monL, '   ')) === 400 && maLoi(() => bg.ghiMon(gvbmL, l.id, monL, 'x'.repeat(10_001))) === 400, 'rỗng / quá dài');   // N138
    assert(maLoi(() => bg.ghiMon(gvcn5, l.id, 'khong_co_mon', 'x')) === 400, 'môn không có ở lớp nguồn');
    assert(maLoi(() => bg.ghiMon(gvDich, l.id, monL, 'GV lớp chuyển đến ghi')) === 403, 'GV lớp chuyển đến 403');
    /* N64 (PTA 22/11): Head (GVCN còn hạn) ghi luôn, không hỏi — điền thay, người ghi = Head. */
    bg.ghiMon(P.mbManager, l.id, monL, 'Head ghi thay');
    const hm = get(`SELECT dien_thay, nguoi_ghi FROM ban_giao_mon WHERE lenh_id = ? AND mon = ?`, l.id, monL);
    assert(hm.dien_thay === 1 && hm.nguoi_ghi === P.mbManager.userId, `Head ghi thay: ${JSON.stringify(hm)}`);
    assert(maLoi(() => bg.ghiMon(gvcn5, lenhCua(em5[3]).id, monL, 'dừng học hẳn')) === 400, 'lệnh Dừng học hẳn không có phiếu');
  });
  check('GD-20b · gỡ câu môn vừa chèn (Hoàn tác "Chèn cho n HV"): khớp → xoá + nhật ký; đã sửa → giữ (false); GV lớp chuyển đến → 403', () => {
    const l = lenhCua(em5[1]);
    bg.ghiMon(gvbmL, l.id, monL, 'Câu vừa chèn từ nhận xét MT.');
    assert(maLoi(() => bg.goMonVuaChen(gvDich, l.id, monL, 'Câu vừa chèn từ nhận xét MT.')) === 403, 'GV lớp chuyển đến 403');
    assert(bg.goMonVuaChen(gvbmL, l.id, monL, 'Câu khác') === false, 'đã sửa → giữ');
    assert(bg.goMonVuaChen(gvbmL, l.id, monL, ' Câu vừa chèn từ nhận xét MT. ') === true, 'khớp → gỡ');
    assert(!get(`SELECT 1 x FROM ban_giao_mon WHERE lenh_id = ? AND mon = ?`, l.id, monL), 'dòng đã xoá');
    assert(get(`SELECT COUNT(*) n FROM audit_logs WHERE action = 'ban_giao.go_chen'`).n >= 1, 'có nhật ký');
  });
  check('CT (5b) · đọc phiếu: GV lớp chuyển đến trước xác nhận → 403; QL đọc 200; QL chi nhánh khác / GV không dạy → 403; phiếu cả lớp trả 3 HV (Dừng học hẳn không có phiếu)', () => {
    const lop = bg.phieuBanGiao(gvcn5, { lopNguonId: n5 });
    assert(lop.tong === 3 && lop.ds.length === 3 && lop.daXacNhan === 0 && lop.lop.mon.length === 4, JSON.stringify({ t: lop.tong, m: lop.lop.mon.length }));
    const e0 = lop.ds.find((x: any) => x.studentId === em5[0]);
    assert(e0.soMonDaGhi === 2 && e0.phieu.nhan === 'Môn 2/4' && e0.tuDien && !e0.tuDienDaChup && e0.mon.find((m: any) => m.ma === monR).dienThay, JSON.stringify(e0.phieu));
    assert(lop.nguoiXem.gvcn && lop.nguoiXem.xacNhan && lop.nguoiXem.monGhi.length === 4, JSON.stringify(lop.nguoiXem));
    assert(bg.phieuBanGiao(gvbmL, { lopNguonId: n5 }).nguoiXem.monGhi.join() === monL, 'GVBM L chỉ ghi được môn L');
    /* BAN-GIAO-HAN (lỗi chủ SP 30/10): mỗi em có hạn riêng; đầu panel = hạn sớm nhất + đúng tên em đó (không phải em đứng đầu danh sách). */
    assert(lop.ds.every((e: any) => e.hanGvcn), 'mỗi HV có hạn GVCN riêng');
    const [a, b] = lop.ds;
    conn.prepare('UPDATE lenh_chuyen_lop SET han_gvcn = ? WHERE id = ?').run('2026-01-01', b.lenhId);
    const som = bg.phieuBanGiao(gvcn5, { lopNguonId: n5 });
    conn.prepare('UPDATE lenh_chuyen_lop SET han_gvcn = ? WHERE id = ?').run(b.hanGvcn, b.lenhId);
    assert(som.hanGvcn === '2026-01-01' && som.hanGvcnEm === b.ten && som.ds.find((e: any) => e.lenhId === a.lenhId).hanGvcn === a.hanGvcn,
      JSON.stringify({ han: som.hanGvcn, em: som.hanGvcnEm, b: b.ten }));
    assert(bg.phieuBanGiao(P.mbManager, { lopNguonId: n5 }).nguoiXem.xacNhan === true, 'RKC-4b: QL chưa quá hạn vẫn có nút xác nhận (máy chủ hỏi)');
    assert(maLoi(() => bg.phieuBanGiao(gvDich, { lopNguonId: n5 })) === 403, 'GV lớp chuyển đến trước xác nhận → 403');
    assert(maLoi(() => bg.phieuBanGiao(gvDich, { lenhId: lenhCua(em5[0]).id })) === 403, 'GV lớp chuyển đến (một phiếu) → 403');
    assert(maLoi(() => bg.phieuBanGiao(P.cpManager, { lopNguonId: n5 })) === 403, 'QL chi nhánh khác → 403');
    assert(maLoi(() => bg.phieuBanGiao(loadPrincipal(GV[4].userId), { lopNguonId: n5 })) === 403, 'GV không dạy lớp → 403');
  });
  check('CT (5c) · xác nhận: nhận xét 7 ký tự → 400 (N50-6: 15 → 8); đủ → chụp phần tự điền, "GVBM chưa bàn giao", Hành trình; xác nhận hai lần → 409; GVBM / GV lớp chuyển đến → 403', () => {
    const l = lenhCua(em5[0]);
    assert(maLoi(() => bg.xacNhanBanGiao(gvcn5, l.id, 'a'.repeat(7))) === 400, '7 ký tự');
    assert(maLoi(() => bg.xacNhanBanGiao(gvbmL, l.id, 'HV chăm, ngại nói trước lớp.')) === 403 && maLoi(() => bg.xacNhanBanGiao(gvDich, l.id, 'HV chăm, ngại nói trước lớp.')) === 403, 'GVBM / GV đích 403');
    bg.xacNhanBanGiao(gvcn5, l.id, 'HV chăm, ngại nói trước lớp. Mẹ theo sát.');
    const sau = lenhCua(em5[0]);
    const chup = JSON.parse(sau.tu_dien);
    assert(sau.xac_nhan_boi === gvcn5.userId && sau.xac_nhan_thay === 0 && sau.nhan_xet_chung.startsWith('HV chăm'), JSON.stringify(sau));
    assert(chup.tuDien.ketQua && chup.gvbmChuaBanGiao.length === 2, `chưa bàn giao: ${chup.gvbmChuaBanGiao}`);
    assert(get(`SELECT COUNT(*) n FROM journey_events WHERE student_id = ? AND ref_table = 'lenh_chuyen_lop' AND ref_id = ?`, em5[0], l.id).n === 1, 'một sự kiện Hành trình');
    assert(maLoi(() => bg.xacNhanBanGiao(gvcn5, l.id, 'Xác nhận lần hai của GVCN.')) === 409, 'xác nhận hai lần → 409');
    /* OV-7a (chủ SP 13/10) thay "phiếu đã xác nhận không ghi thêm": GVBM sửa câu môn mình tới ngày thi hành lệnh (prOv7a.tests.ts). */
    bg.ghiMon(gvbmL, l.id, monL, 'Nghe tốt, cần luyện dạng điền bản đồ.');
    assert(get(`SELECT COUNT(*) n FROM notifications WHERE dedup_key = ?`, `ban_giao_xong:${l.id}`).n <= 1, 'N268 ③: ghi môn sau xác nhận không thêm chuông');
    /* Sau xác nhận GV lớp chuyển đến đọc được (chỉ đọc) */
    const doc = bg.phieuBanGiao(gvDich, { lenhId: l.id });
    assert(doc.ds.length === 1 && doc.ds[0].tuDienDaChup && doc.ds[0].xacNhan && doc.nguoiXem.xemTuNguon === false && doc.nguoiXem.monGhi.length === 0, 'đọc phiếu đã xác nhận, không ghi được');
    assert(maLoi(() => bg.ghiMon(gvDich, l.id, monL, 'x')) === 403, 'GV lớp chuyển đến ghi → 403');
    const ca = bg.phieuBanGiao(gvDich, { lopNguonId: n5 });
    assert(ca.ds.length === 1, `GV lớp chuyển đến chỉ thấy phiếu đã xác nhận: ${ca.ds.length}`);
  });
  check('CT (5d) · xác nhận SAU khi lệnh đã chuyển vẫn được (lệnh chạy đúng tuần, bàn giao theo sau)', () => {
    const l = lenhCua(em5[1]);
    assert(chay(THU_HAI).daChuyen >= 3, 'thi hành cả nhóm');
    assert(lenhCua(em5[1]).trang_thai === 'da_chuyen', 'đã chuyển');
    bg.xacNhanBanGiao(gvcn5, l.id, 'HV học đều, cần nhắc nộp bài đúng hạn.');
    assert(lenhCua(em5[1]).xac_nhan_luc, 'xác nhận sau chuyển');
    assert(bg.phieuBanGiao(gvDich, { lenhId: l.id }).ds[0].trangThaiLenh === 'da_chuyen', 'GV lớp chuyển đến đọc phiếu của HV đã chuyển');
    const daChuyenChuaXacNhan = lenhCua(em5[2]);
    assert(bg.phieuBanGiao(gvDich, { lenhId: daChuyenChuaXacNhan.id }).ds.length === 1, 'HV đã chuyển mà chưa xác nhận: GV lớp chuyển đến đọc được');
  });
  /* BAN-GIAO-NHAN (chủ SP 05/11 "GV lớp mới không nhận được bàn giao"): nút Đọc bàn giao từng đưa sang trang LỚP CŨ (403 với GV lớp mới), chuông chỉ GVCN. */
  await checkAsync('CT (5d2) · GV lớp mới (vai GV, không dạy lớp cũ) đọc bàn giao ngay trên hồ sơ HV; xác nhận → MỘT chuông GV lớp đích, sửa không báo lại (N268 ③)', async () => {
    const nguonB = lopMoi({ kind: 'FOU', tuanHienTai: 8 });
    const dichB = lopMoi({ kind: 'BE', tuanHienTai: 1 });
    ganGv(nguonB, GV[0].userId, null, true);
    ganGv(dichB, GV[3].userId, null, true);
    ganGv(dichB, GV[4].userId, 'listening', false);   // GVBM lớp mới, không dạy lớp cũ
    /* RA-LOI-0611: phân công CHƯA hiệu lực (lịch đổi GV tương lai) và ĐÃ HẾT (effective_to qua) — không nhận chuông. */
    const pcNgay = (u: number, tu: string, den: string | null) => conn.prepare(
      `INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, effective_to, status, created_at) VALUES (?,?, 'listening', 0, ?, ?, 'active', ?)`,
    ).run(u, dichB, tu, den, new Date().toISOString());
    pcNgay(GV[1].userId, d.addDaysIso(TODAY, 7), null);
    pcNgay(GV[2].userId, '2026-01-01', d.addDaysIso(TODAY, -1));
    const [e1, e2] = [hocVien(nguonB, 'FOU', false).sid, hocVien(nguonB, 'FOU', false).sid];
    ra(P.mbManager, nguonB, 'cuoi-khoa', [dongCua(e1, 'len_lop', dichB), dongCua(e2, 'len_lop', dichB)]);
    const [l1, l2] = [lenhCua(e1), lenhCua(e2)];
    const gCu = loadPrincipal(GV[0].userId);
    const chuong = (u: number, l: number) => all(`SELECT duong, created_at, read_at FROM notifications WHERE user_id = ? AND dedup_key = ?`, u, `ban_giao_xong:${l}`);
    bg.xacNhanBanGiao(gCu, l1.id, 'HV chăm, ngại nói trước lớp. Mẹ theo sát.');
    /* N268 ③ (chủ SP 17/12, thay N206 Q5): GVCN + GVBM lớp đích (phân công hiệu lực hôm nay) nhận chuông mở lớp đích + phiếu; người xác nhận, GV chưa / hết hiệu lực không. */
    const duongDich = `/hoc-vien/lop/${dichB}?ban-giao=${l1.id}`;
    for (const u of [GV[3].userId, GV[4].userId]) assert(chuong(u, l1.id).length === 1 && chuong(u, l1.id)[0].duong === duongDich, `GV ${u} lớp đích: ${JSON.stringify(chuong(u, l1.id))}`);
    for (const u of [GV[0].userId, GV[1].userId, GV[2].userId]) assert(!chuong(u, l1.id).length, `GV ${u} không nhận`);
    conn.prepare(`UPDATE notifications SET read_at = ? WHERE dedup_key = ?`).run(TODAY, `ban_giao_xong:${l1.id}`);
    assert(d.duongHoSoHocVien(e1, { banGiao: l1.id }) === `/hoc-vien/${e1}?ban-giao=${l1.id}` && d.docThamSoHoSo((k: string) => (k === 'ban-giao' ? String(l1.id) : null)).banGiao === l1.id, 'tham số ?ban-giao=');
    bg.suaBanGiao(gCu, l1.id, 'HV chăm, ngại nói trước lớp. Mẹ theo sát qua Zalo.');
    assert(chuong(GV[3].userId, l1.id).length === 1 && chuong(GV[3].userId, l1.id)[0].read_at === TODAY, 'sửa: không báo lại');
    /* Mở lại thu hồi tin; xác nhận lại → một tin mới. */
    bg.moLaiBanGiao(gCu, l1.id);
    assert(!chuong(GV[3].userId, l1.id).length, 'mở lại: thu hồi tin');
    bg.xacNhanBanGiao(gCu, l1.id, 'HV chăm, ngại nói trước lớp. Mẹ theo sát qua Zalo.');
    assert(chuong(GV[3].userId, l1.id).length === 1 && !chuong(GV[3].userId, l1.id)[0].read_at, 'xác nhận lại: một tin');
    /* Agent bấm thử: Head CN cũng là GV lớp đích → chỉ tin "Đã có bàn giao", không thêm tin Head (một việc một tin). */
    const head = (await import('../worklist/nguoiNhan.ts')).headCua((get('SELECT branch_id FROM classes WHERE id = ?', nguonB) as any).branch_id);
    assert(head && head !== GV[0].userId, 'tiền đề: lớp có Head khác GVCN');
    ganGv(dichB, head!, 'listening', false);
    /* Lệnh thi hành khi phiếu chưa xác nhận rồi GVCN cũ xác nhận sau — vẫn chuông GV lớp đích. */
    chay(THU_HAI);
    assert(lenhCua(e2).trang_thai === 'da_chuyen', 'đã chuyển');
    bg.xacNhanBanGiao(gCu, l2.id, 'HV học đều, cần nhắc nộp bài đúng hạn.');
    assert(chuong(GV[4].userId, l2.id).length === 1 && chuong(GV[3].userId, l2.id).length === 1, 'xác nhận sau khi chuyển: có chuông');
    assert(chuong(head!, l2.id).length === 1 && !all(`SELECT 1 FROM notifications WHERE user_id = ? AND dedup_key = ?`, head, `ban_giao_xn:${l2.id}`).length, 'Head kiêm GV lớp đích: một tin');
    await voiMayChu(async (goi) => {
      const doc = await goi(GV[4].userId, `/lenh-chuyen/${l1.id}/ban-giao`);
      const cu = await goi(GV[4].userId, `/classes/${nguonB}/overview`);
      assert(doc.status === 200 && cu.status === 403, `đọc theo lệnh ${doc.status}, trang lớp cũ ${cu.status}`);
    });
    /* Web: hai nút "Đọc bàn giao" (dải hồ sơ HV, thẻ chương Hành trình) mở panel tại chỗ theo lệnh — không sang trang lớp cũ. */
    const fs = await import('node:fs'), path = await import('node:path'), { fileURLToPath } = await import('node:url');
    const goc = path.resolve(fileURLToPath(new URL('../../../../', import.meta.url)));
    const doc = (f: string) => fs.readFileSync(path.join(goc, f), 'utf8');
    assert(!/viec=ban-giao/.test(doc('web/src/modules/students/ChuongLop.tsx')), 'ChuongLop: còn sang trang lớp cũ');
    assert(/k === 'doc-ban-giao'/.test(doc('web/src/modules/students/StudentDetailPage.tsx')), 'StudentDetailPage: doc-ban-giao chưa mở tại chỗ');
    assert(doc('web/src/modules/classes/BanGiaoPanel.tsx').includes('`/lenh-chuyen/${docLenh}/ban-giao`'), 'BanGiaoPanel: chưa đọc theo lệnh');
  });
  /* BAN-GIAO-2 (chủ SP 05/11 "GV nhập rồi không xem được vì là lớp khác, GV lớp mới không xem được vì là của lớp cũ"): phía VIẾT + chỗ xem lâu dài. */
  await checkAsync('CT (5d3) · HV đã chuyển: GV lớp cũ (GVCN, GVBM) vẫn mở / sửa phiếu từ trang lớp cũ (dải "Đã chuyển", cả sau khi lớp kết thúc); lớp mới dải "Đã nhận" 14 ngày (không đếm HV không phiếu — N268 ②); chuông GV lớp mới (N268 ③)', async () => {
    const daiM: any = await import('../classes/daiChuyenLop.ts');
    const prM: any = await import('../classes/schedule.ts');
    const nguonB = lopMoi({ kind: 'FOU', tuanHienTai: 8 });
    const dichB = lopMoi({ kind: 'BE', tuanHienTai: 1 });
    ganGv(nguonB, GV[0].userId, null, true); ganGv(nguonB, GV[1].userId, 'listening', false);
    ganGv(dichB, GV[3].userId, null, true);
    const [e1, e2] = [hocVien(nguonB, 'FOU', false).sid, hocVien(nguonB, 'FOU', false).sid];
    ra(P.mbManager, nguonB, 'cuoi-khoa', [dongCua(e1, 'len_lop', dichB), dongCua(e2, 'len_lop', dichB)]);
    const [l1, l2] = [lenhCua(e1), lenhCua(e2)];
    const gCn = loadPrincipal(GV[0].userId), gBm = loadPrincipal(GV[1].userId), gMoi = loadPrincipal(GV[3].userId);
    const dl = (who: any, lop: number) => daiM.daiLop(who, lop, { pr: prM.classProgress(lop), ft: false, ct: lop === nguonB ? 'FOU' : 'BE' });
    /* Lệnh còn chờ: GVCN lớp mới có chuông (N268 ③), lớp mới thấy "Sắp nhận". */
    bg.ghiMon(gBm, l1.id, 'listening', 'Nghe ổn, cần luyện dạng bản đồ.');
    bg.xacNhanBanGiao(gCn, l1.id, 'HV chăm, ngại nói trước lớp. Mẹ theo sát.');
    assert(get(`SELECT user_id FROM notifications WHERE dedup_key = ?`, `ban_giao_xong:${l1.id}`)?.user_id === GV[3].userId, 'lệnh chờ: chuông GVCN lớp mới');
    assert(dl(gMoi, dichB).sapNhan?.n === 2 && dl(gMoi, dichB).daNhan === null, 'lệnh chờ: lớp mới "Sắp nhận"');
    chay(THU_HAI);
    bg.xacNhanBanGiao(gCn, l2.id, 'HV học đều, cần nhắc nộp bài đúng hạn.');
    assert(get(`SELECT user_id FROM notifications WHERE dedup_key = ?`, `ban_giao_xong:${l2.id}`)?.user_id === GV[3].userId, 'đã chuyển: chuông GVCN lớp mới');
    /* Đã chuyển + đủ xác nhận: lớp cũ vẫn có dải "Đã chuyển" (GVCN, GVBM), lớp mới "Đã nhận". */
    for (const [ai, who] of [['GVCN', gCn], ['GVBM', gBm]] as const) {
      const x = dl(who, nguonB);
      assert(x.banGiao === null && x.daChuyen?.tong === 2 && x.daChuyen.daXacNhan === 2, `${ai} lớp cũ: ${JSON.stringify(x.daChuyen)}`);
    }
    /* N268 ② (chủ SP 17/12): HV thứ ba vào lớp mới KHÔNG có phiếu (hạn rỗng) — không đếm ở "Đã nhận" (không "a/3"). */
    const e3 = hocVien(nguonB, 'FOU', false).sid;
    conn.prepare(`INSERT INTO lenh_chuyen_lop (student_id, lop_nguon_id, lop_dich_id, huong, boi_canh, tuan_bat_dau, nguoi_ra_lenh, ngay_ra_lenh, trang_thai, tao_luc)
      SELECT ?, lop_nguon_id, lop_dich_id, huong, boi_canh, tuan_bat_dau, nguoi_ra_lenh, ngay_ra_lenh, trang_thai, tao_luc FROM lenh_chuyen_lop WHERE id = ?`).run(e3, l2.id);
    const moi = dl(gMoi, dichB);
    assert(moi.sapNhan === null && moi.daNhan?.n === 2 && moi.daNhan.tuLop[0].id === nguonB && moi.daNhan.daXacNhan === 2, `lớp mới: ${JSON.stringify(moi.daNhan)}`);
    /* Lớp cũ kết thúc: người viết vẫn mở phiếu cả lớp và sửa câu của mình (OV-13h: sửa mọi lúc); GV lớp mới đọc được, không ghi được. */
    conn.prepare(`UPDATE classes SET status = 'finished', finished_at = ? WHERE id = ?`).run(TODAY, nguonB);
    await voiMayChu(async (goi) => {
      const bm = await goi(GV[1].userId, `/lenh-chuyen/ban-giao?lop=${nguonB}`);
      const sua = await goi(GV[1].userId, `/lenh-chuyen/${l2.id}/ban-giao-mon`, { method: 'PUT', body: JSON.stringify({ mon: 'listening', noiDung: 'Nghe được, cần nhanh hơn.' }) });
      const ov = await goi(GV[1].userId, `/classes/${nguonB}/overview`);
      const moiDoc = await goi(GV[3].userId, `/lenh-chuyen/ban-giao?lop=${nguonB}`);
      const moiGhi = await goi(GV[3].userId, `/lenh-chuyen/${l2.id}/ban-giao-mon`, { method: 'PUT', body: JSON.stringify({ mon: 'listening', noiDung: 'x' }) });
      assert(bm.status === 200 && sua.status === 200 && ov.status === 200 && moiDoc.status === 200 && moiGhi.status === 403,
        `GVBM cũ đọc ${bm.status} sửa ${sua.status} trang lớp ${ov.status} · GV mới đọc ${moiDoc.status} ghi ${moiGhi.status}`);
    });
    assert(dl(gBm, nguonB).daChuyen?.tong === 2, 'lớp kết thúc vẫn có dải Đã chuyển');
    /* Hết 14 ngày sau tuần chuyển: hết dải hai phía (như dải hồ sơ HV). */
    setConfig('demo_date', t.addDays(THU_HAI, 15));
    try { assert(dl(gBm, nguonB).daChuyen === null && dl(gMoi, dichB).daNhan === null, 'sau 14 ngày hết dải'); } finally { setConfig('demo_date', TODAY); }
    /* Web: dải hai phía + trang lớp mở panel đọc theo lệnh (`?ban-giao=`). */
    const fs = await import('node:fs'), path = await import('node:path'), { fileURLToPath } = await import('node:url');
    const goc = path.resolve(fileURLToPath(new URL('../../../../', import.meta.url)));
    const doc = (f: string) => fs.readFileSync(path.join(goc, f), 'utf8');
    const daiWeb = doc('web/src/modules/classes/DaiChuyenLop.tsx');
    assert(/dai\.daChuyen/.test(daiWeb) && /dai\.daNhan/.test(daiWeb), 'DaiChuyenLop: thiếu dải Đã chuyển / Đã nhận');
    assert(/docLenh=\{/.test(doc('web/src/modules/classes/ClassOverviewPage.tsx')), 'ClassOverviewPage: chưa mở panel theo lệnh (?ban-giao=)');
  });
  check('CT (5e) · Pre FOU: chỉ một ô "Tổng hợp" — GVBM (kỹ năng) không ghi được, GVCN ghi được', () => {
    const pre = lopMoi({ kind: 'PREFOU', tuanHienTai: 5 });
    const fou = lopMoi({ kind: 'FOU', tuanHienTai: 1 });
    ganGv(pre, GV[0].userId, null, true);
    ganGv(pre, GV[1].userId, 'listening', false);
    const gCn = loadPrincipal(GV[0].userId), gBm = loadPrincipal(GV[1].userId);
    const e = hocVien(pre, 'PREFOU', false).sid;
    ra(P.mbManager, pre, 'cuoi-khoa', [dongCua(e, 'len_lop', fou)]);
    const l = lenhCua(e);
    const dto = bg.phieuBanGiao(gCn, { lopNguonId: pre });
    assert(dto.lop.mon.length === 1 && dto.lop.mon[0].ma === 'tong_hop' && dto.lop.mon[0].ten === 'Tổng hợp', JSON.stringify(dto.lop.mon));
    assert(maLoi(() => bg.ghiMon(gBm, l.id, 'tong_hop', 'GVBM ghi Tổng hợp')) === 403, 'GVBM không ghi được ô Tổng hợp');
    bg.ghiMon(gCn, l.id, 'tong_hop', 'Học ổn, cần theo sát bài tập về nhà.');
    assert(bg.phieuBanGiao(gCn, { lopNguonId: pre }).ds[0].phieu.nhan === 'Môn 1/1', 'GVCN ghi ô Tổng hợp');
  });
  check('CT (5f) · Câu 1 = A: lớp KHÔNG có GVCN, hoặc quá hạn 3 ngày → Quản lý điền thay và xác nhận thay ("Quản lý xác nhận thay"); chưa quá hạn mà có GVCN → 403', () => {
    const kg = lopMoi({ kind: 'FOU', tuanHienTai: 8 });
    const kgDich = lopMoi({ kind: 'BE', tuanHienTai: 1 });
    const e = hocVien(kg, 'FOU', false).sid;
    ra(P.mbManager, kg, 'cuoi-khoa', [dongCua(e, 'len_lop', kgDich)]);
    const l = lenhCua(e);
    bg.ghiMon(P.mbManager, l.id, monL, 'Head điền thay khi lớp chưa có GVCN.');
    assert(get(`SELECT dien_thay FROM ban_giao_mon WHERE lenh_id = ?`, l.id).dien_thay === 1, 'QL điền thay');
    bg.xacNhanBanGiao(P.mbManager, l.id, 'Head xác nhận thay: lớp chưa có GVCN.');
    assert(lenhCua(e).xac_nhan_thay === 1 && bg.phieuBanGiao(P.mbManager, { lenhId: l.id }).ds[0].xacNhan.thay, 'ghi "xác nhận thay"');
    /* Lớp có GVCN: QL chỉ thay được khi quá hạn 3 ngày */
    const e2 = hocVien(n5, 'FOU', false).sid;
    ra(P.mbManager, n5, 'cuoi-khoa', [dongCua(e2, 'len_lop', d5)]);
    const l2 = lenhCua(e2);
    /* N64 (PTA 22/11): GVCN còn hạn — Head làm thay luôn, không hỏi; phiếu báo lamThay (tên GVCN) cho dải "Đang giao cho …". */
    assert(bg.phieuBanGiao(P.mbManager, { lenhId: l2.id }).nguoiXem.lamThay?.ten, 'phiếu: lamThay có tên GVCN');
    bg.xacNhanBanGiao(P.mbManager, l2.id, 'GVCN còn hạn, Head xác nhận thay luôn.');
    assert(lenhCua(e2).xac_nhan_thay === 1, 'còn hạn → QL thay được, ghi "xác nhận thay"');
    assert(maLoi(() => bg.xacNhanBanGiao(P.cpManager, lenhCua(e).id, 'Head chi nhánh khác không được xác nhận.')) === 403, 'QL chi nhánh khác 403');
  });
  check('CT (5h) · số câu SQL của phiếu cả lớp KHÔNG tăng theo số HV (3 HV vs 30 HV)', () => {
    const lop = lopMoi({ kind: 'FOU', tuanHienTai: 8 });
    const dich = lopMoi({ kind: 'BE', tuanHienTai: 1 });
    ganGv(lop, GV[0].userId, null, true);
    const g = loadPrincipal(GV[0].userId);
    const them = (k: number) => {
      const ss = Array.from({ length: k }, () => hocVien(lop, 'FOU', false).sid);
      ra(P.mbManager, lop, 'cuoi-khoa', ss.map((s) => dongCua(s, 'len_lop', dich)));
    };
    them(3);
    const it = demTruyVan(() => { bg.phieuBanGiao(g, { lopNguonId: lop }); });
    them(27);
    const nhieu = demTruyVan(() => { bg.phieuBanGiao(g, { lopNguonId: lop }); });
    assert(bg.phieuBanGiao(g, { lopNguonId: lop }).ds.length === 30, 'đủ 30 HV');
    assert(it === nhieu, `số câu đổi theo số HV: ${it} → ${nhieu}`);
    console.log(`      (phiếu cả lớp: ${it} câu cho 3 HV, ${nhieu} câu cho 30 HV)`);
  });
  await checkAsync('CT (5i) · qua HTTP: GET ban-giao (GVCN 200, GVBM 200, GV không dạy 403) · PUT ban-giao-mon · POST xac-nhan · POST nhac → 404 (OV-12h bỏ Nhắc)', async () => {
    const lop = lopMoi({ kind: 'FOU', tuanHienTai: 8 });
    const dich = lopMoi({ kind: 'BE', tuanHienTai: 1 });
    ganGv(lop, GV[0].userId, null, true);
    ganGv(lop, GV[1].userId, 'listening', false);
    const e = hocVien(lop, 'FOU', false).sid;
    ra(P.mbManager, lop, 'cuoi-khoa', [dongCua(e, 'len_lop', dich)]);
    const l = lenhCua(e);
    await voiMayChu(async (goi) => {
      const cn = GV[0].userId, bm = GV[1].userId, la = GV[4].userId;
      assert((await goi(cn, `/lenh-chuyen/ban-giao?lop=${lop}`)).status === 200 && (await goi(bm, `/lenh-chuyen/ban-giao?lop=${lop}&mon=listening`)).status === 200, 'GVCN / GVBM đọc');
      assert((await goi(la, `/lenh-chuyen/ban-giao?lop=${lop}`)).status === 403 && (await goi(la, `/lenh-chuyen/${l.id}/ban-giao`)).status === 403, 'GV không dạy → 403');
      const put = await goi(bm, `/lenh-chuyen/${l.id}/ban-giao-mon`, { method: 'PUT', body: JSON.stringify({ mon: 'listening', noiDung: 'Nghe tốt.' }) });
      const sai = await goi(bm, `/lenh-chuyen/${l.id}/ban-giao-mon`, { method: 'PUT', body: JSON.stringify({ mon: 'reading', noiDung: 'Đọc tốt.' }) });
      assert(put.status === 200 && sai.status === 403, `PUT ${put.status}/${sai.status}`);
      const ngan = await goi(cn, `/lenh-chuyen/${l.id}/xac-nhan`, { method: 'POST', body: JSON.stringify({ nhanXetChung: 'ngắn' }) });
      const gvbmXn = await goi(bm, `/lenh-chuyen/${l.id}/xac-nhan`, { method: 'POST', body: JSON.stringify({ nhanXetChung: 'HV chăm chỉ và cẩn thận.' }) });
      const nhac = await goi(cn, `/lenh-chuyen/${l.id}/nhac`, { method: 'POST', body: JSON.stringify({ mon: 'reading' }) });
      const ok = await goi(cn, `/lenh-chuyen/${l.id}/xac-nhan`, { method: 'POST', body: JSON.stringify({ nhanXetChung: 'HV chăm chỉ và cẩn thận.' }) });
      assert(ngan.status === 400 && gvbmXn.status === 403 && nhac.status === 404 && ok.status === 200, `${ngan.status}/${gvbmXn.status}/${nhac.status}/${ok.status}`);
    });
  });

  // ------------------------------------------------------------------ khối 6 · việc, Báo QL, Đề xuất chuyển lớp (Task 6)
  console.log('\nPR-CT · Việc bàn giao gộp theo lớp, Báo QL, Đề xuất chuyển lớp');
  const yc: any = await import('../duyet/yeuCau.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const viecBg = (who: any, lop: number) => ((myWork(who) as any).items ?? []).filter((i: any) => i.group === 'ban_giao' && i.classId === lop);
  const theBl = (loai: string, lop: number) => get(`SELECT * FROM yeu_cau_duyet WHERE loai = ? AND doi_tuong_id = ? ORDER BY id DESC LIMIT 1`, loai, lop);
  const n6 = lopMoi({ kind: 'FOU', tuanHienTai: 8 });
  const d6 = lopMoi({ kind: 'BE', tuanHienTai: 1 });
  ganGv(n6, GV[0].userId, null, true);
  ganGv(n6, GV[1].userId, 'listening', false);
  ganGv(n6, GV[2].userId, 'speaking', false);
  const g6 = loadPrincipal(GV[0].userId), l6 = loadPrincipal(GV[1].userId), s6 = loadPrincipal(GV[2].userId);
  const em6 = Array.from({ length: 7 }, () => hocVien(n6, 'FOU', false).sid);
  ra(P.mbManager, n6, 'cuoi-khoa', em6.map((s) => dongCua(s, 'len_lop', d6)));

  check('CT (6a) · GVCN: MỘT việc "Bàn giao 7 HV · lớp" cho cả lớp; GVBM: MỘT việc mỗi môn; hạn theo <Han> (OV-3b: hết tuần Final, ≥ 2 ngày sau chốt)', () => {
    const cn = viecBg(g6, n6);
    assert(cn.length === 1 && cn[0].tieuDe === `Bàn giao 7 HV · ${get('SELECT code FROM classes WHERE id = ?', n6).code}`, JSON.stringify(cn.map((i: any) => i.tieuDe)));
    assert(cn[0].key === `ban_giao:${n6}` && cn[0].due === hanCk(n6).gvcn && cn[0].contextLabel.startsWith('→ ') && cn[0].count === 7 && cn[0].href === `/hoc-vien/lop/${n6}?viec=ban-giao`, JSON.stringify(cn[0]));
    const bm = viecBg(l6, n6);
    assert(bm.length === 1 && bm[0].key === `ban_giao_mon:${n6}:listening` && bm[0].due === hanCk(n6).gvbm && bm[0].contextLabel.startsWith('→ ') && bm[0].count === 7 && bm[0].href.endsWith('&mon=listening'), JSON.stringify(bm));
    assert(bm[0].tieuDe.startsWith('Bàn giao môn '), bm[0].tieuDe);
    assert(viecBg(P.mbManager, n6).length === 0 && viecBg(loadPrincipal(GV[4].userId), n6).length === 0, 'QL và GV không dạy lớp: không có việc bàn giao');
  });
  check('CT (6b) · việc GVBM biến mất khi ghi đủ 7 HV; việc GVCN biến mất khi xác nhận hết; lệnh "huy" → việc tự bớt', () => {
    const lenhs = em6.map((s) => lenhCua(s));
    for (const l of lenhs.slice(0, 6)) bg.ghiMon(l6, l.id, 'listening', 'Nghe ổn.');
    assert(viecBg(l6, n6)[0].count === 1, JSON.stringify(viecBg(l6, n6)[0]));
    bg.ghiMon(l6, lenhs[6].id, 'listening', 'Nghe ổn.');
    assert(viecBg(l6, n6).length === 0, 'ghi đủ → hết việc');
    assert(viecBg(g6, n6)[0].contextLabel.startsWith('→ '), viecBg(g6, n6)[0].contextLabel);   // N126 ⑩: dòng chỉ "→ lớp đích"
    lenh.huyLenh(P.mbManager, lenhs[6].id, 'HV ở lại lớp');
    assert(viecBg(g6, n6)[0].tieuDe.includes('6 HV'), `huỷ 1 lệnh → còn 6: ${viecBg(g6, n6)[0].tieuDe}`);
    for (const l of lenhs.slice(0, 6)) bg.xacNhanBanGiao(g6, l.id, 'HV học đều, cần nhắc nộp bài đúng hạn.');
    assert(viecBg(g6, n6).length === 0, 'xác nhận hết → hết việc');
  });
  check('CT (6c) · một HV: việc ghi rõ "Bàn giao {tên} → {lớp chuyển đến}"', () => {
    const n = lopMoi({ kind: 'FOU', tuanHienTai: 8 });
    ganGv(n, GV[3].userId, null, true);
    const e = hocVien(n, 'FOU', false).sid;
    ra(P.mbManager, n, 'cuoi-khoa', [dongCua(e, 'len_lop', d6)]);
    const v = viecBg(loadPrincipal(GV[3].userId), n);
    assert(v.length === 1 && /^Bàn giao Hoc vien CT\d+ → /.test(v[0].tieuDe), v[0]?.tieuDe);
  });
  const tuyen: any = await import('../yThuc/tuyen.ts');
  check('VH3 (rà #2545 ② ⑦) · N128 ①: lệnh bảo lưu CŨ còn han_gvcn → không việc, không thẻ "Bàn giao quá hạn" (PHIEU_BAN_GIAO_MO_SQL), không bước Tuyến; HV đã chuyển rồi tạm dừng → hết việc, quay lại học → hiện lại', () => {
    const n = lopMoi({ kind: 'FOU', tuanHienTai: 8 });
    ganGv(n, GV[2].userId, null, true);
    const gv = loadPrincipal(GV[2].userId);
    const [a, b] = [hocVien(n, 'FOU', false).sid, hocVien(n, 'FOU', false).sid];
    ra(P.mbManager, n, 'cuoi-khoa', [dongCua(a, 'len_lop', d6), dongCua(b, 'bao_luu', null, { lyDo: 'đi xa', ngayXemLai: TUAN[3] })]);
    /* Dữ liệu cũ: lệnh bảo lưu ra trước N128 có hạn bàn giao. */
    conn.prepare(`UPDATE lenh_chuyen_lop SET han_gvcn = ?, han_gvbm = ? WHERE id = ?`).run(t.addDays(TODAY, -3), t.addDays(TODAY, -3), lenhCua(b).id);
    const v = viecBg(gv, n);
    assert(v.length === 1 && v[0].count === 1 && v[0].emIds.includes(a) && !v[0].emIds.includes(b), `chỉ HV lên lớp: ${JSON.stringify(v)}`);
    assert(get(`SELECT COUNT(*) n FROM lenh_chuyen_lop l WHERE l.lop_nguon_id = ? AND ${d.PHIEU_BAN_GIAO_MO_SQL('l')}`, n).n === 1, 'thẻ quá hạn / quyền xem GV cũ: không tính lệnh bảo lưu');
    const tu = tuyen.dungTuyen(P.mbManager, { loai: 'chuyen_lop', khoa: String(lenhCua(b).id) });
    assert(!tu.buoc.some((x: any) => x.khoa === 'ban_giao'), `Tuyến bảo lưu không bước Bàn giao: ${JSON.stringify(tu.buoc.map((x: any) => x.khoa))}`);
    /* (2) HV lên lớp tạm dừng → hết việc Bàn giao; quay lại học → hiện lại (dữ liệu giữ). */
    conn.prepare(`UPDATE students SET status = 'inactive' WHERE id = ?`).run(a);
    assert(viecBg(gv, n).length === 0, 'HV tạm dừng: hết việc Bàn giao');
    assert(get(`SELECT COUNT(*) n FROM lenh_chuyen_lop l WHERE l.lop_nguon_id = ? AND ${d.PHIEU_BAN_GIAO_MO_SQL('l')}`, n).n === 0, 'HV tạm dừng: không thẻ quá hạn');
    conn.prepare(`UPDATE students SET status = 'active' WHERE id = ?`).run(a);
    assert(viecBg(gv, n).length === 1, 'quay lại học: việc hiện lại');
  });
  check('CT (6d) · Bàn giao quá hạn GVCN: KHÔNG thẻ Báo Head (N206 Q1 — Head xem quá hạn ở Tổng quan)', () => {
    const n = lopMoi({ kind: 'FOU', tuanHienTai: 8 });
    ganGv(n, GV[4].userId, null, true);
    const a = hocVien(n, 'FOU', false).sid;
    ra(P.mbManager, n, 'cuoi-khoa', [dongCua(a, 'len_lop', d6)]);
    /* N334: quét ở ngày tương lai thì Đề xuất chuyển lớp có sẵn của bộ mẫu (MB FOU 22) tự duyệt, hỏng CT (8b) — tắt mốc trong lượt quét này. */
    const tuDuyet = getConfig('tu_duyet_tu'); setConfig('tu_duyet_tu', '2099-01-01');
    try { yc.quetYeuCau(t.addDays(hanCk(n).gvcn, 1)); } finally { setConfig('tu_duyet_tu', tuDuyet); }
    assert(!theBl('bao_len_ban_giao', n), 'không thẻ Báo Head');
  });
  /* OV-11c (CV-9, Q7): lớp thường không còn thẻ "Lớp hết khoá · chưa có quyết định chuyển lớp" — việc "Chốt lộ trình" của QL đã phủ (một việc một chỗ). */
  check('CT (6e) · lớp thường hết khoá còn HV chưa có lệnh: KHÔNG sinh thẻ Báo QL (việc Chốt lộ trình phủ, OV-11c Q7); ra đủ lệnh vẫn không thẻ', () => {
    const het = lopMoi({ kind: 'FOU', tuanHienTai: 9 });
    const chua = lopMoi({ kind: 'FOU', tuanHienTai: 8 });
    const [h1, h2] = [hocVien(het, 'FOU', false).sid, hocVien(het, 'FOU', false).sid];
    hocVien(chua, 'FOU', false);
    yc.quetYeuCau(TODAY);
    assert(!theBl('bao_len_chua_lenh', het) && !theBl('bao_len_chua_lenh', chua), 'lớp thường không còn thẻ Lớp hết khoá');
    ra(P.mbManager, het, 'cuoi-khoa', [dongCua(h1, 'len_lop', d6)]);
    ra(P.mbManager, het, 'cuoi-khoa', [dongCua(h2, 'len_lop', d6)]);
    yc.quetYeuCau(TODAY);
    assert(!theBl('bao_len_chua_lenh', het), 'vẫn không thẻ');
  });
  /* PR-LCb: việc QL là "Chốt lộ trình · {lớp}" (thay "Chuyển tiếp lớp") — vẫn đếm em CHƯA CÓ LỆNH, hết khi đủ lệnh. */
  check('CT (6f) · việc của Quản lý: từ tuần Final Test đếm HV CHƯA CÓ LỆNH ("Chốt lộ trình"); GVCN hết đếm HV đã có lệnh vào "chưa có lộ trình tiếp theo"', () => {
    const cuoi = lopMoi({ kind: 'FOU', tuanHienTai: 8 });
    ganGv(cuoi, GV[3].userId, null, true);
    const ds = [hocVien(cuoi, 'FOU', false).sid, hocVien(cuoi, 'FOU', false).sid, hocVien(cuoi, 'FOU', false).sid];
    const pl = () => (myWork(P.mbManager) as any).items.find((i: any) => i.group === 'chot_len_ft' && i.classId === cuoi);
    assert(pl().reason === '3 HV chưa chọn' && /^Chốt lộ trình · \S/.test(pl().tieuDe) && pl().count === 3 && pl().href === `/hoc-vien/lop/${cuoi}?xem=cuoi-khoa`, JSON.stringify(pl()));
    ra(P.mbManager, cuoi, 'cuoi-khoa', [dongCua(ds[0], 'len_lop', d6)]);
    assert(pl().reason === '2 HV chưa chọn', pl().reason);   // R-B4: đã có em xác nhận → bỏ tiền tố tổng
    /* PR-VAI-a (Q27): GVCN không còn việc "Ghi lộ trình tiếp theo" — việc của Quản lý ("Chốt lộ trình", PR-LCb) đã phủ. */
    assert(!(myWork(loadPrincipal(GV[3].userId)) as any).items.some((i: any) => i.group === 'next_step'), 'GVCN không còn việc next_step');
    assert(pl() && pl().count === 2, 'việc của Quản lý còn, đúng 2 HV');
    ra(P.mbManager, cuoi, 'cuoi-khoa', [dongCua(ds[1], 'len_lop', d6), dongCua(ds[2], 'len_lop', d6)]);
    assert(!pl(), 'đủ lệnh → hết việc');
    const giua = lopMoi({ kind: 'FOU', tuanHienTai: 3 });
    hocVien(giua, 'FOU', false);
    assert(!(myWork(P.mbManager) as any).items.some((i: any) => i.group === 'chot_len_ft' && i.classId === giua), 'chưa tới cửa sổ Chốt lộ trình: chưa có việc');
  });
  check('CT (6g) · Đề xuất chuyển lớp: GVCN lớp HV gửi được; GVBM / GVCN lớp khác → lỗi, Lý do tuỳ chọn (N56 ②); gửi trùng → 400; "lớp" bị bỏ khỏi Đề xuất sửa', () => {
    const lop = lopMoi({ kind: 'FOU', tuanHienTai: 4 });
    ganGv(lop, GV[0].userId, null, true);
    ganGv(lop, GV[1].userId, 'listening', false);
    const gCn = loadPrincipal(GV[0].userId), gBm = loadPrincipal(GV[1].userId), gKhac = loadPrincipal(GV[2].userId);
    const e = hocVien(lop, 'FOU', false).sid;
    const dichKhac = lopMoi({ kind: 'FOU', tuanHienTai: 4 });
    const v = { toClassId: dichKhac, tuan: TUAN[0], lyDo: 'Phụ huynh xin chuyển sang lớp khác giờ học.' };
    assert(maLoi(() => lenh.guiDeXuatChuyenLop(gBm, e, v)) === 403 && maLoi(() => lenh.guiDeXuatChuyenLop(gKhac, e, v)) === 403, 'GVBM / GVCN lớp khác → 403');
    assert(lenh.kiemDeXuatChuyenLop(gCn, e, { ...v, lyDo: ' ' }).lyDo === '', 'lý do trống vẫn gửi được (N56 ②)');
    assert(maLoi(() => lenh.guiDeXuatChuyenLop(gCn, e, { ...v, tuan: tuanQua })) === 400, 'tuần đã qua');
    const r = lenh.guiDeXuatChuyenLop(gCn, e, v);
    const the = get('SELECT * FROM yeu_cau_duyet WHERE id = ?', r.id);
    assert(the.loai === 'de_xuat_chuyen_lop' && the.phan_loai === 'thong-tin-hv' && the.han_duyet === d.hanTheoNgay(TODAY, 5) && the.nguoi_xin === gCn.userId, JSON.stringify(the));
    assert(maLoi(() => lenh.guiDeXuatChuyenLop(gCn, e, v)) === 400, 'gửi trùng');
    assert(maLoi(() => yc.duyetYeuCau(gCn, r.id)) === 403, 'GVCN không duyệt');
    const hop = yc.hopChoDuyet(P.mbManager, {});
    const t1 = hop.the.find((x: any) => x.id === r.id);
    assert(t1.tieuDe.startsWith(`Đề xuất chuyển lớp · ${get('SELECT code FROM classes WHERE id = ?', dichKhac).code} · từ `) && t1.duLieu.moPanelChuyenLop === true && t1.duLieu.lopDichId === dichKhac, JSON.stringify(t1));
    assert(t1.neuDuyet === 'Mở panel quyết định chuyển lớp — sửa được lớp, tuần.', t1.neuDuyet);
  });
  check('CT (6h) · Duyệt đề xuất với duLieu QL sửa lớp / tuần → lệnh đúng giá trị QL sửa, có tu_yeu_cau_id, thẻ Đã duyệt; QL tự gửi rồi tự duyệt → "tự duyệt"', () => {
    const lop = lopMoi({ kind: 'FOU', tuanHienTai: 4 });
    ganGv(lop, GV[0].userId, null, true);
    const gCn = loadPrincipal(GV[0].userId);
    const dichA = lopMoi({ kind: 'FOU', tuanHienTai: 4 }), dichB = lopMoi({ kind: 'FOU', tuanHienTai: 4 });
    const e = hocVien(lop, 'FOU', false).sid;
    const r = lenh.guiDeXuatChuyenLop(gCn, e, { toClassId: dichA, tuan: TUAN[0], lyDo: 'Phụ huynh xin chuyển sang lớp khác giờ học.' });
    assert(maLoi(() => yc.duyetYeuCau(P.mbManager, r.id, {})) === 400, 'duyệt mà chưa có lớp chuyển đến trong duLieu → 400');
    yc.duyetYeuCau(P.mbManager, r.id, { duLieu: { lopDichId: dichB, tuan: TUAN[2] } });
    const l = lenhCua(e);
    assert(l.lop_dich_id === dichB && l.tuan_bat_dau === TUAN[2] && l.tu_yeu_cau_id === r.id && l.trang_thai === 'cho' && l.boi_canh === 'giua-khoa' && l.huong === 'chuyen_lop', JSON.stringify(l));
    assert(get('SELECT trang_thai FROM yeu_cau_duyet WHERE id = ?', r.id).trang_thai === 'duyet', 'thẻ Đã duyệt');
    assert(l.ly_do.startsWith('Phụ huynh xin'), 'lý do lấy từ thẻ');
    /* QL tự gửi rồi tự duyệt */
    const e2 = hocVien(lop, 'FOU', false).sid;
    const r2 = lenh.guiDeXuatChuyenLop(P.mbManager, e2, { toClassId: dichA, tuan: TUAN[1], lyDo: 'Head tự đề xuất chuyển lớp cho HV.' });
    yc.duyetYeuCau(P.mbManager, r2.id, { duLieu: { lopDichId: dichA, tuan: TUAN[1] } });
    assert(get('SELECT tu_duyet FROM yeu_cau_duyet WHERE id = ?', r2.id).tu_duyet === 1, 'tự duyệt');
    /* đã có lệnh cho từ đường khác → thẻ mới không gửi được; thẻ cũ tự đóng */
    const e3 = hocVien(lop, 'FOU', false).sid;
    const r3 = lenh.guiDeXuatChuyenLop(gCn, e3, { toClassId: dichA, tuan: TUAN[0], lyDo: 'Phụ huynh xin chuyển sang lớp khác giờ học.' });
    ra(P.mbManager, lop, 'cuoi-khoa', [dongCua(e3, 'hoc_lai', lopMoi({ kind: 'FOU', tuanHienTai: 1 }))]);
    yc.quetYeuCau(TODAY);
    assert(get('SELECT trang_thai FROM yeu_cau_duyet WHERE id = ?', r3.id).trang_thai === 'tu_dong', 'HV có lệnh từ đường khác → thẻ đề xuất tự đóng');
  });
  check('CT (6i) · quetYeuCau không có gì để tạo / đóng → KHÔNG mở giao dịch', () => {
    yc.quetYeuCau(TODAY);
    let begin = 0;
    const goc = conn.exec.bind(conn);
    (conn as any).exec = (sql: string) => { if (/^(BEGIN|SAVEPOINT)/i.test(String(sql))) begin += 1; return goc(sql); };
    try { yc.quetYeuCau(TODAY); } finally { (conn as any).exec = goc; }
    assert(begin === 0, `quét lần hai mở ${begin} giao dịch`);
  });

  // ------------------------------------------------------------------ khối 7 · dữ liệu dải cho hồ sơ lớp và hồ sơ HV (Task 7)
  console.log('\nPR-CT · Dải Chuyển lớp / Bàn giao / Sắp nhận (hồ sơ lớp, hồ sơ HV)');
  const classesSvc: any = await import('../classes/classes.ts');
  const profileSvc: any = await import('../students/profile.ts');
  const dai: any = await import('../classes/daiChuyenLop.ts');
  const n7 = lopMoi({ kind: 'FOU', tuanHienTai: 8 });
  const d7 = lopMoi({ kind: 'BE', tuanHienTai: 1 });
  ganGv(n7, GV[0].userId, null, true);
  ganGv(n7, GV[1].userId, 'listening', false);
  ganGv(d7, GV[3].userId, null, true);
  const g7 = loadPrincipal(GV[0].userId), l7 = loadPrincipal(GV[1].userId), gd7 = loadPrincipal(GV[3].userId);
  const em7 = Array.from({ length: 7 }, () => hocVien(n7, 'FOU', false).sid);
  const daiCua = (who: any, lop: number) => classesSvc.classOverview(who, lop).dai;

  check('CT (7a) · OV-3b: thanh nhắc "Lộ trình tiếp theo" (chỉ QL, từ thứ Hai tuần Final − 2): 0/7 HV đã chốt, quá hạn chốt; GVCN / GVBM không có thanh', () => {
    const q = daiCua(P.mbManager, n7);
    assert(q.loTrinh && q.loTrinh.tong === 7 && q.loTrinh.daChot === 0 && q.loTrinh.do === true && q.loTrinh.hanChot === d.mocLoTrinh(schedule.classProgress(n7).finalWeekStart).hanChot, JSON.stringify(q.loTrinh));
    assert(q.viewer.coTheRaLenh === true && !('coTheChuyenNhieuEm' in q.viewer), JSON.stringify(q.viewer));   // R5.3: bỏ cờ Chuyển tiếp lớp FT
    assert(q.banGiao === null && q.sapNhan === null && q.banGiaoMon.length === 0, 'chưa lệnh → chưa có dải bàn giao');
    const g = daiCua(g7, n7);
    /* GD-6 (mockup ② K6): GVCN thấy dải "Chốt lộ trình n/m em" (chỉ xem tiến độ, Cuối khoá ›), không ra lệnh. */
    assert(g.loTrinh?.tong === 7 && g.loTrinh.daChot === 0 && g.viewer.coTheRaLenh === false && g.viewer.laGvcn === true, 'GVCN thấy dải chốt lộ trình, không ra lệnh');
    assert(daiCua(l7, n7).viewer.coTheRaLenh === false, 'GVBM không có nút');
  });
  ra(P.mbManager, n7, 'cuoi-khoa', em7.map((s) => dongCua(s, 'len_lop', d7)));
  const lenh7 = em7.map((s) => lenhCua(s));
  for (const l of lenh7.slice(0, 2)) { bg.ghiMon(l7, l.id, 'listening', 'Nghe ổn.'); bg.xacNhanBanGiao(g7, l.id, 'HV học đều, cần nhắc nộp bài đúng hạn.'); }
  check('CT (7b) · dải lớp nguồn dạng 2 "Bàn giao 2/7 HV" (GVCN) và dạng 3 "Bàn giao môn L · 2/7 HV" (GVBM); hết dải "chưa lệnh"', () => {
    const g = daiCua(g7, n7);
    assert(g.banGiao.daXacNhan === 2 && g.banGiao.tong === 7 && g.banGiao.hanGvcn === hanCk(n7).gvcn && g.loTrinh?.daChot === g.loTrinh?.tong && g.loTrinh?.hanChot === null, JSON.stringify([g.banGiao, g.loTrinh]));   // GD-6: chốt đủ → dải "7/7 em đã chốt", hết hạn chốt
    assert(g.viewer.xacNhanDuoc === true && g.banGiaoMon.length === 0, 'GVCN không có dòng môn');
    const b = daiCua(l7, n7);
    assert(b.banGiaoMon.length === 1 && b.banGiaoMon[0].mon === 'listening' && b.banGiaoMon[0].daGhi === 2 && b.banGiaoMon[0].tong === 7 && b.banGiaoMon[0].han === hanCk(n7).gvbm, JSON.stringify(b.banGiaoMon));
    assert(b.viewer.xacNhanDuoc === false, 'GVBM không xác nhận');
    const q = daiCua(P.mbManager, n7);
    assert(q.banGiao.tong === 7 && q.viewer.xacNhanDuoc === false, 'QL: thấy tiến độ, chưa được xác nhận thay (còn hạn, có GVCN)');
  });
  check('CT (7c) · dải lớp chuyển đến "Sắp nhận 4 HV từ lớp X vào lớp từ W2" — GVCN lớp chuyển đến + QL thấy; lớp không liên quan không có', () => {
    const dd = daiCua(gd7, d7);
    assert(dd.sapNhan && dd.sapNhan.n === 7 && dd.sapNhan.tuLop.length === 1 && dd.sapNhan.tuLop[0].id === n7 && dd.sapNhan.tuan === TUAN[0] && dd.sapNhan.daXacNhan === 2, JSON.stringify(dd.sapNhan));
    assert(daiCua(P.mbManager, d7).sapNhan?.n === 7, 'QL cũng thấy');
    assert(daiCua(g7, n7).sapNhan === null, 'lớp nguồn không có "sắp nhận"');
  });
  check('CT (7d) · lớp FT (R5.3): không dải chưa lệnh / "Chưa chuyển được"; lớp đã kết thúc không có dải', () => {
    const ft = lopMoi({ kind: 'FT', ft: true, route: 'LT1', tuanHienTai: 3 });
    assert(daiCua(P.mbManager, ft).loTrinh === null && daiCua(P.mbManager, ft).chuaChuyenDuoc === null, 'QL FT: không dải chưa lệnh');
    conn.prepare(`UPDATE classes SET status = 'finished' WHERE id = ?`).run(ft);
    assert(classesSvc.classOverview(P.admin, ft).dai === null, 'lớp đã kết thúc: dai null');
  });
  check('CT (7e) · hồ sơ HV dải "Sắp chuyển": lệnh, người ra quyết định, bàn giao a/4 môn, nút theo vai (GVCN Bàn giao · GVBM Bàn giao môn · QL Huỷ quyết định · không ai có nút sai)', () => {
    const e = em7[4];
    const l = lenh7[4];
    bg.ghiMon(l7, l.id, 'listening', 'Nghe khá.');
    const hv = (who: any) => profileSvc.studentProfile(who, e).dai;
    const cn = hv(g7), bm = hv(l7), ql = hv(P.mbManager);
    assert(cn.loai === 'sap' && cn.lopNguon.id === n7 && cn.lopDich.id === d7 && cn.tuan === TUAN[0] && cn.nguoiRaLenh && cn.banGiao.soMon === 4 && cn.banGiao.daGhi === 1 && cn.banGiao.daXacNhan === false, JSON.stringify(cn));
    assert(cn.nut.join() === 'ban-giao', `GVCN: ${cn.nut}`);
    assert(bm.nut.join() === '' && bm.mon === null, `GVBM đã ghi môn L → không nút: ${bm.nut} ${JSON.stringify(bm.mon)}`);
    /* VH3 (N64): QL lớp nguồn làm thay Bàn giao mọi lúc — nút Bàn giao không chờ quá hạn GVCN. Trước: chỉ 'huy-lenh'. */
    assert(ql.nut.join() === 'ban-giao,huy-lenh', `QL: ${ql.nut}`);
    const e2 = em7[5];
    const bm2 = profileSvc.studentProfile(l7, e2).dai;
    assert(bm2.nut.includes('ban-giao-mon') && bm2.mon.ma === 'listening', `GVBM chưa ghi môn L: ${bm2.nut}`);
    assert(!profileSvc.studentProfile(g7, e2).dai.nut.includes('huy-lenh'), 'GVCN không có nút Huỷ quyết định');
    /* VH3 (N64): QL làm thay mọi lúc như máy chủ `quyenBanGiao`. Trước: QL còn hạn GVCN không có nút. */
    assert(profileSvc.studentProfile(P.mbManager, e2).dai.nut.includes('ban-giao'), 'QL (còn hạn, có GVCN) có nút Bàn giao — làm thay (N64)');
    conn.prepare('UPDATE lenh_chuyen_lop SET loi = ? WHERE id = ?').run('Lớp chuyển đến đã kết thúc', lenh7[6].id);
    assert(profileSvc.studentProfile(P.mbManager, em7[6]).dai.loi === 'Lớp chuyển đến đã kết thúc' && profileSvc.studentProfile(g7, em7[6]).dai.loi === null, 'lỗi chỉ Quản lý thấy');
    conn.prepare('UPDATE lenh_chuyen_lop SET loi = NULL WHERE id = ?').run(lenh7[6].id);
  });
  check('S3 nốt · Đề xuất chuyển lớp đang chờ: dải hồ sơ HV "cho-duyet", HV không còn bị đếm "chưa có quyết định", hết khi QL duyệt', () => {
    const lop = lopMoi({ kind: 'FOU', tuanHienTai: 4 });
    ganGv(lop, GV[0].userId, null, true);
    const gCn = loadPrincipal(GV[0].userId);
    const dich = lopMoi({ kind: 'FOU', tuanHienTai: 4 });
    const e = hocVien(lop, 'FOU', false).sid;
    assert(dai.daiHocVien(gCn, e) === null && lenh.emChuaCoLenh([lop]).get(lop)?.includes(e), 'chưa đề xuất: chưa có dải, HV còn bị đếm');
    const r = lenh.guiDeXuatChuyenLop(gCn, e, { toClassId: dich, tuan: TUAN[0], lyDo: 'Phụ huynh xin chuyển sang lớp khác giờ học.' });
    const dx = dai.daiHocVien(gCn, e);
    assert(dx?.loai === 'cho-duyet' && dx.lopDich?.id === dich && dx.tuan === TUAN[0] && dx.nguoiRaLenh, JSON.stringify(dx));
    assert(!lenh.emChuaCoLenh([lop]).get(lop)?.includes(e) && lenh.emChoDuyetChuyenLop([e]).has(e), 'đề xuất chờ: không đếm "chưa có quyết định"');
    yc.duyetYeuCau(P.mbManager, r.id, { duLieu: { lopDichId: dich, tuan: TUAN[0] } });
    assert(dai.daiHocVien(gCn, e)?.loai === 'sap' && !lenh.emChoDuyetChuyenLop([e]).has(e), 'duyệt xong: thành dải "Sắp chuyển"');
  });
  check('CT (7f) · dải "Sắp chuyển" → "Đã chuyển" (≤ 14 ngày) → hết; xác nhận rồi có nút Đọc bàn giao; hồ sơ HV chưa có lệnh: dai null', () => {
    const e = em7[0];
    assert(profileSvc.studentProfile(P.mbManager, e).dai.nut.includes('doc-ban-giao'), 'đã xác nhận → Đọc bàn giao');
    chay(THU_HAI);
    const sau = profileSvc.studentProfile(P.mbManager, e).dai;
    assert(sau.loai === 'da' && sau.lopNguon.id === n7 && sau.banGiao.daXacNhan && sau.banGiao.nguoiXacNhan && !sau.nut.includes('huy-lenh') && sau.nut.includes('doc-ban-giao'), JSON.stringify(sau));
    const setDemo = (ngay: string) => { setConfig('demo_date', ngay); };
    setDemo(t.addDays(THU_HAI, 13));
    try { assert(profileSvc.studentProfile(P.admin, e).dai?.loai === 'da', 'còn hiện ở ngày thứ 13 sau chuyển'); } finally { setDemo(TODAY); }
    setDemo(t.addDays(THU_HAI, 15));
    try { assert(profileSvc.studentProfile(P.admin, e).dai === null, 'hết sau 14 ngày'); } finally { setDemo(TODAY); }
    const chuaCo = hocVien(lopMoi({ kind: 'FOU', tuanHienTai: 2 }), 'FOU', false).sid;
    assert(profileSvc.studentProfile(P.admin, chuaCo).dai === null, 'HV chưa có lệnh');
  });
  /* MON-CT-1311 PR 2: daiHocVien ≤ 5 khi gọi THẲNG (ngoài request) — +1 câu bảng chương trình (bộ môn bàn giao theo `programme_skills`, nhớ cả lượt gọi);
     trong request GET câu đó nhớ theo tiến trình (khoá phiên bản, `nhoThamChieu`) → vẫn 4 như trước. */
  check('CT (7g) · số câu SQL của dải: daiHocVien ≤ 5 (ngoài request), daiLop ≤ 4 (gồm 1–2 câu tra chi nhánh của `can()`; chưa tới mốc nhắc Final − 2)', () => {
    const e = hocVien(n7, 'FOU', false).sid;
    ra(P.mbManager, n7, 'cuoi-khoa', [dongCua(e, 'len_lop', d7)]);
    const a = demTruyVan(() => { dai.daiHocVien(P.mbManager, e); });
    const giua = lopMoi({ kind: 'FOU', tuanHienTai: 3 });
    const b = demTruyVan(() => { dai.daiLop(P.mbManager, giua, { pr: { phase: 'running', finalWeekStart: t.addDays(TODAY, 21), startWeekStart: TODAY, totalWeeks: 8 }, ft: false, ct: 'FOU' }); });
    assert(a <= 5 && b <= 4, `daiHocVien ${a} câu, daiLop ${b} câu`);
  });

  // ------------------------------------------------------------------ khối 8 · bộ demo `ctSeed.ts` (Task 12) — soi CHÍNH dữ liệu seed (các khối trên dựng lớp riêng nên không lẫn)
  console.log('\nPR-CT · Bộ demo chuyển lớp và bàn giao (6 kịch bản + 1 lệnh đã chuyển)');
  const lopMa = (ma: string) => get('SELECT id FROM classes WHERE code = ?', ma)?.id as number | undefined;
  const emCua = (ten: string) => get('SELECT id FROM students WHERE full_name = ?', ten)?.id as number;
  check('CT (8a) · kịch bản 1 — MB FOU 21: 6 HV, chưa lệnh nào, đủ dải điểm + 1 HV thiếu điểm P; dải đỏ (đã hết tuần kết thúc), không thẻ Báo QL "Lớp hết khoá" (OV-11c Q7)', () => {
    const id = lopMa('MB FOU 21');
    assert(id, 'thiếu lớp MB FOU 21');
    assert(all(`SELECT 1 FROM enrollments WHERE class_id = ? AND status = 'active'`, id).length === 6, '6 HV');
    assert(get(`SELECT COUNT(*) n FROM lenh_chuyen_lop WHERE lop_nguon_id = ?`, id).n === 0, 'chưa có lệnh');
    const nam = emCua('Phan Quang Nam CT');
    assert(get(`SELECT COUNT(*) n FROM assessment_scores s JOIN assessment_attempts a ON a.id = s.attempt_id WHERE a.student_id = ? AND a.kind = 'final' AND s.raw_score IS NOT NULL`, nam).n === 3, 'Nam thiếu điểm P (3/4 môn)');
    /* OV-11c (Q7): lớp thường không còn thẻ "Lớp hết khoá" — việc Chốt lộ trình của QL phủ. */
    assert(get(`SELECT COUNT(*) n FROM yeu_cau_duyet WHERE loai = 'bao_len_chua_lenh' AND doi_tuong_id = ? AND trang_thai = 'cho'`, id).n === 0, 'không thẻ Báo QL chưa lệnh');
  });
  check('CT (8b) · kịch bản 2–3 — MB FOU 22: 4 HV lên MB BE 09 (một HV thiếu điểm P vẫn có lệnh) + 1 tạm dừng học (bảo lưu); GVBM đã ghi 3 môn cho cả 4 HV, còn thiếu P; GVCN chưa xác nhận', () => {
    const id = lopMa('MB FOU 22'), be09 = lopMa('MB BE 09');
    const ls = all(`SELECT l.*, s.full_name FROM lenh_chuyen_lop l JOIN students s ON s.id = l.student_id WHERE l.lop_nguon_id = ? ORDER BY l.id`, id);
    assert(ls.length === 5 && ls.filter((l) => l.huong === 'len_lop' && l.lop_dich_id === be09).length === 4 && ls.filter((l) => l.huong === 'bao_luu').length === 1, JSON.stringify(ls.map((l) => l.huong)));
    assert(ls.every((l) => l.ngay_ra_lenh === t.addDays(TODAY, -1) && l.xac_nhan_luc === null), 'lệnh ra hôm qua, GVCN chưa xác nhận');
    const gn = get(`SELECT id FROM lenh_chuyen_lop WHERE student_id = ?`, emCua('Mai Thùy Dương CT'));
    assert(gn, 'HV thiếu điểm P có lệnh');
    const len = ls.filter((l) => l.huong === 'len_lop').map((l) => l.id);
    assert(get(`SELECT COUNT(*) n FROM ban_giao_mon WHERE lenh_id IN (${len.join(',')})`).n === 12, '3 môn × 4 HV');
    assert(get(`SELECT COUNT(*) n FROM ban_giao_mon WHERE lenh_id IN (${len.join(',')}) AND mon = 'speaking'`).n === 0, 'thiếu P');
  });
  check('CT (8c) · kịch bản 4 — MB FT 103 tách 2 HV sang MB FT 104 (cùng LT1) từ tuần sau; một HV có Case Reading đang mở', () => {
    const a = lopMa('MB FT 103'), b = lopMa('MB FT 104');
    const ls = all(`SELECT * FROM lenh_chuyen_lop WHERE lop_nguon_id = ?`, a);
    assert(ls.length === 2 && ls.every((l) => l.lop_dich_id === b && l.boi_canh === 'giua-khoa' && l.huong === 'chuyen_lop'), JSON.stringify(ls));
    assert(get(`SELECT COUNT(*) n FROM sos_cases WHERE student_id = ? AND category = 'reading'`, emCua('Trần Minh Khoa CT')).n >= 1, 'HV có Case Reading');
  });
  check('CT (8d) · kịch bản 5 — GVCN MB FOU 22 đã đề xuất chuyển một HV: thẻ "Đề xuất chuyển lớp" (Thông tin HV) trong Chờ duyệt', () => {
    const x = get(`SELECT * FROM yeu_cau_duyet WHERE loai = 'de_xuat_chuyen_lop' AND hoc_vien_id = ?`, emCua('Đinh Quốc Bảo CT'));
    assert(x && x.phan_loai === 'thong-tin-hv' && x.nguoi_xin > 0 && x.han_duyet, JSON.stringify(x));
  });
  check('CT (8e) · kịch bản 6 — MB FOU 23: lệnh ra 9 ngày trước (T7 → hạn T2 theo L33, S3 XM-1), GVCN chưa xác nhận, hạn GVCN đã qua → không thẻ Báo Head (N206 Q1)', () => {
    const id = lopMa('MB FOU 23');
    const ls = all(`SELECT * FROM lenh_chuyen_lop WHERE lop_nguon_id = ?`, id);
    assert(ls.length === 2 && ls.every((l) => l.ngay_ra_lenh === t.addDays(TODAY, -9) && l.han_gvcn === t.addDays(TODAY, -6) && !l.xac_nhan_luc), JSON.stringify(ls.map((l) => [l.ngay_ra_lenh, l.han_gvcn])));
    assert(get(`SELECT COUNT(*) n FROM yeu_cau_duyet WHERE loai = 'bao_len_ban_giao' AND doi_tuong_id = ? AND trang_thai = 'cho'`, id).n === 0, 'không thẻ Báo Head');
  });
  check('CT (8f) · lệnh đã chuyển Thứ Hai tuần demo: Nguyễn Phương Thảo ở MB BE 09 từ ngày demo, bàn giao đã xác nhận (4 môn + nhận xét), Hành trình có "Bàn giao"', () => {
    const e = emCua('Nguyễn Phương Thảo CT'), be09 = lopMa('MB BE 09');
    const l = get(`SELECT * FROM lenh_chuyen_lop WHERE student_id = ?`, e);
    assert(l.trang_thai === 'da_chuyen' && l.tuan_bat_dau === TODAY && l.xac_nhan_luc && l.nhan_xet_chung.startsWith('HV chăm'), JSON.stringify(l));
    assert(get(`SELECT class_id, started_at FROM enrollments WHERE student_id = ? AND status = 'active'`, e).class_id === be09, 'ở MB BE 09');
    assert(get(`SELECT COUNT(*) n FROM ban_giao_mon WHERE lenh_id = ?`, l.id).n === 4, '4 môn');
    assert(get(`SELECT COUNT(*) n FROM journey_events WHERE student_id = ? AND ref_table = 'lenh_chuyen_lop'`, e).n === 1, 'Hành trình');
    const dto = profileSvc.studentProfile(P.admin, e).dai;
    assert(dto && dto.loai === 'da' && dto.nut.includes('doc-ban-giao'), JSON.stringify(dto));
  });

}
