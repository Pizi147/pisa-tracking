/**
 * Đợt 22b — Việc 7: chốt Cuối khoá "Từ tuần …" có Hoàn tác cả lượt (một nút, tất cả hoặc không) · Việc 8: ô Tuần đủ mã tuần có năm ·
 * Đợt 24 mục 9: lớp chi nhánh khác mà người chốt không có quyền → báo ngay khi chọn lớp.
 */
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../db.ts';

export async function runPrDot22bTests({ check, assert, conn, P }: { check: (t: string, fn: () => void) => void; assert: (ok: unknown, msg: string) => void; conn: any; P: any }) {
  const intake: any = await import('../classes/intake.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const week: any = await import('../platform/week.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const kv: any = await import('../normal/kyVong.ts');
  const tr: any = await import('../classes/transition.ts');
  const { chotCaLop, hoanTacChuyenNgay }: any = await import('../classes/hoanTacChuyenNgay.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho, soCauSql } = await import('../platform/nguCanhRequest.ts');
  const { TRAN_GHI_LO }: any = await import('./tocDoDuong.ts');
  const { getConfig, setConfig } = await import('../demoConfig.ts');
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const loi = (fn: () => unknown): { status: number; msg: string } | null => { try { fn(); return null; } catch (e: any) { return { status: e?.status, msg: String(e?.message) }; } };
  const NGAY_GOC = getConfig('demo_date');
  const datNgay = (n: string) => { setConfig('demo_date', n); xoaNho(); };
  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); datNgay(NGAY_GOC); }
  };
  const QL = P.mbManager, luc = () => new Date().toISOString();
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  let seq = 0;
  const lop = (kind: string, bat: string, o: { ft?: boolean; cn?: number } = {}) => (intake.createClass(P.admin, {
    code: `${o.cn ? 'CP' : 'MB'} D22 ${++seq}`, branchId: o.cn ?? MB, kind, isFastTrack: !!o.ft, route: o.ft ? 'LT1' : null, startDate: bat, startPeriodId: week.ensurePeriod(bat).id,
  }) as any).id as number;
  const hv = (lopId: number, ma: string | null) => {
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`)
      .run(`PISA-D22-${++seq}`, `Hoc vien D22 ${seq}`, `hoc vien d22 ${seq}`, MB, luc()).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', '2026-07-20', ?)`).run(sid, lopId, luc());
    conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, started_at, status, created_at) VALUES (?, 1, ?, ?, 5, '2026-07-20', 'active', ?)`)
      .run(sid, ma ? null : 'LT1', ma ?? 'FT', luc());
    return sid;
  };
  const ten = (sid: number) => get('SELECT full_name AS t FROM students WHERE id = ?', sid).t as string;
  const taiKhoan = (role: string) => accounts.createAccount(P.admin, { email: `d22b.${role}.${++seq}${accounts.EMAIL_SUFFIX}`, password: `matkhau-d22b-${seq}`, fullName: `D22b ${role} ${seq}`, roles: [{ role, branches: ['MB'] }] }).userId as number;
  const ganGv = (lopId: number, u: number) => conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?, NULL, 1, '2026-01-01', 'active', ?)`).run(u, lopId, luc());
  /** BE Final 21/09 → lớp kế ELE, FT khai giảng sau; hôm nay T5 24/09. */
  const dung = () => {
    const be = lop('BE', '2026-07-20'), ele = lop('ELE', '2026-09-28'), ele2 = lop('ELE', '2026-10-05'), ft = lop('FT', '2026-09-28', { ft: true });
    const gv = taiKhoan('teacher'), gvEle = taiKhoan('teacher'), head2 = taiKhoan('manager');
    ganGv(be, gv); ganGv(ele, gvEle);
    datNgay('2026-09-24');
    return { be, ele, ele2, ft, gv: loadPrincipal(gv), gvEle, head2: loadPrincipal(head2) };
  };
  const TUAN = '2026-09-28', TUAN2 = '2026-10-05', NAY = '2026-09-24';
  const len = (sid: number, to: number, tuan = TUAN, them: object = {}) => ({ studentId: sid, huong: 'len_lop', toClassId: to, tuan, lyDo: 'D22', ...them });
  const lenFt = (sid: number, to: number, tuan = TUAN) => ({ studentId: sid, huong: 'fast_track', toClassId: to, tuan, mucTieu: 6, lyDo: 'D22' });
  const chot = (p: any, lopId: number, dongs: object[], them: object = {}) => { xoaNho(); return chotCaLop(p, lopId, { tuanChung: null, dongs, ...them }); };
  const lui = (p: any, lopId: number, dao: unknown) => { xoaNho(); return hoanTacChuyenNgay(p, lopId, dao, 'classes'); };
  const cho = (sid: number) => get(`SELECT * FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`, sid);
  /** Phần nghiệp vụ của các HV: quyết định đang chờ, Lộ trình tiếp theo, nháp, đề xuất, MT0 còn hiệu lực, việc của tuyến chuyển lớp còn mở. */
  const anh = (sids: number[]) => {
    const j = JSON.stringify(sids), IN = 'IN (SELECT value FROM json_each(?))';
    return JSON.stringify([
      all(`SELECT * FROM lenh_chuyen_lop WHERE trang_thai = 'cho' AND student_id ${IN} ORDER BY id`, j).map(({ sua_luc, ...r }) => r),
      all(`SELECT * FROM lo_trinh_tiep_theo WHERE student_id ${IN} ORDER BY student_id`, j).map(({ id, cap_nhat_luc, updated_at, sua_luc, ...r }) => r),
      all(`SELECT * FROM lo_trinh_nhap WHERE student_id ${IN} ORDER BY student_id`, j).map(({ id, ...r }) => r),
      all(`SELECT id, trang_thai, nguoi_duyet, ly_do_dong FROM yeu_cau_duyet WHERE doi_tuong_loai = 'student:chuyen-lop' AND doi_tuong_id ${IN} ORDER BY id`, j),
      all(`SELECT student_id, planned_period_id, target_at_attempt FROM assessment_attempts WHERE kind = 'mt0' AND status != 'cancelled' AND student_id ${IN} ORDER BY id`, j),
      all(`SELECT b.* FROM ban_giao_mon b JOIN lenh_chuyen_lop l ON l.id = b.lenh_id AND l.trang_thai = 'cho' WHERE l.student_id ${IN} ORDER BY b.id`, j),
    ]);
  };
  const BO = new Set(['moc_he_thong']);
  const bang = all(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`).map((r) => r.name as string).filter((b) => !BO.has(b));
  const chup = () => new Map(bang.map((b) => [b, JSON.stringify(all(`SELECT * FROM "${b}" ORDER BY rowid`))]));
  const khac = (a: Map<string, string>) => { const b = chup(); return bang.filter((x) => a.get(x) !== b.get(x)); };
  const sapNhan = (u: number, lopDen: number) => (get(`SELECT group_concat(title, ' | ') AS t FROM notifications WHERE user_id = ? AND kind = 'sap_nhan' AND entity_id = ?`, u, lopDen)?.t ?? null) as string | null;

  check('D22b-1 · chốt "Từ tuần" cả lô: chốt mới (có nháp, đề xuất của GVCN) + sửa quyết định cũ + Lên FT có MT0 → MỘT bản ghi `dao`; Hoàn tác trả mọi HV y như trước; lần hai 409; GVCN, Head chi nhánh khác 403', () => thu(() => {
    const s = dung(), [a, b, c] = [hv(s.be, 'BE'), hv(s.be, 'BE'), hv(s.be, 'BE')];
    chot(QL, s.be, [len(b, s.ele)]);   // b: đã có quyết định, sẽ bị sửa sang lớp khác + tuần khác
    conn.prepare(`INSERT INTO lo_trinh_nhap (student_id, class_id, huong, ghi_chu, sua_boi, sua_luc) VALUES (?, ?, 'hoc_lai', 'Nháp của GVCN', ?, ?)`).run(a, s.be, s.gv.userId, luc());
    lenh.guiDeXuatChuyenLop(s.gv, a, { toClassId: s.ele, tuan: TUAN, lyDo: 'Hợp trình độ của HV' });
    const truoc = anh([a, b, c]);
    const r = chot(QL, s.be, [len(a, s.ele), len(b, s.ele2, TUAN2), lenFt(c, s.ft)]);
    assert(r.ok.length === 3 && Number.isInteger(r.dao), `chốt: ${JSON.stringify(r)}`);
    assert(get(`SELECT COUNT(*) n FROM assessment_attempts WHERE student_id = ? AND kind = 'mt0' AND status != 'cancelled'`, c).n === 1, 'tiền đề: Lên FT có MT0');
    assert(anh([a, b, c]) !== truoc && cho(b).lop_dich_id === s.ele2, 'tiền đề: chốt đổi dữ liệu');
    for (const [p, chu] of [[s.gv, 'GVCN'], [P.cpManager, 'Head chi nhánh khác']] as const) {
      const t = chup();
      assert(loi(() => lui(p, s.be, [r.dao]))?.status === 403, `${chu} phải 403`);
      assert(!khac(t).length, `${chu} bị từ chối mà dữ liệu đổi`);
    }
    lui(QL, s.be, [r.dao]);
    assert(anh([a, b, c]) === truoc, `Hoàn tác chưa về như trước:\n${truoc}\n${anh([a, b, c])}`);
    assert(loi(() => lui(QL, s.be, [r.dao]))?.status === 409, 'Hoàn tác lần hai 409');
    assert(chot(QL, s.be, [len(a, s.ele), lenFt(c, s.ft)]).ok.length === 2, 'chốt lại được sau Hoàn tác');
  }));

  check('D22b-1b · sửa Lên lớp thành Bảo lưu có ngày xem lại rồi Hoàn tác: Lộ trình tiếp theo không còn sót ngày xem lại', () => thu(() => {
    const s = dung(), a = hv(s.be, 'BE');
    chot(QL, s.be, [len(a, s.ele)]);
    const truoc = anh([a]);
    const r = chot(QL, s.be, [{ studentId: a, huong: 'bao_luu', tuan: TUAN, ngayXemLai: TUAN2, lyDo: 'D22' }]);
    assert(r.ok.length === 1 && get('SELECT ngay_xem_lai n FROM lo_trinh_tiep_theo WHERE student_id = ?', a)?.n === TUAN2, `tiền đề: ${JSON.stringify(r)}`);
    lui(QL, s.be, [r.dao]);
    assert(anh([a]) === truoc, `Hoàn tác chưa về như trước:\n${truoc}\n${anh([a])}`);
  }));

  check('D22b-2 · lớp FT (giữa khoá) và nhiều lô: hai lô của một lượt hoàn tác MỘT lời gọi; bản ghi của lớp khác / một HV không lẫn vào', () => thu(() => {
    const s = dung(), nguon = lop('FT', '2026-08-03', { ft: true }), dich = lop('FT', '2026-08-31', { ft: true });
    const [a, b] = [hv(nguon, null), hv(nguon, null)], truoc = anh([a, b]);
    const dong = (sid: number) => ({ studentId: sid, huong: 'chuyen_lop', toClassId: dich, tuan: TUAN, lyDo: 'D22' });
    const r1 = chot(QL, nguon, [dong(a)]), r2 = chot(QL, nguon, [dong(b)]);
    assert(r1.dao && r2.dao, `lớp FT: ${JSON.stringify([r1, r2])}`);
    assert(loi(() => lui(QL, s.be, [r1.dao, r2.dao]))?.status === 404, 'bản ghi lớp khác 404');
    lui(QL, nguon, [r1.dao, r2.dao]);
    assert(anh([a, b]) === truoc, 'hai lô chưa về như trước');
  }));

  check('D22b-3 · người khác sửa / huỷ xen giữa, HV đã sang lớp → 409 nói tên HV + ai, KHÔNG HV nào bị đổi', () => {
    const ca = (ten0: string, xen: (s: ReturnType<typeof dung>, b: number) => void, chu: (s: ReturnType<typeof dung>, b: number) => string[]) => thu(() => {
      const s = dung(), [a, b] = [hv(s.be, 'BE'), hv(s.be, 'BE')];
      const r = chot(QL, s.be, [len(a, s.ele), len(b, s.ele)]);
      xoaNho(); xen(s, b); xoaNho();
      const t = chup(), e = loi(() => lui(QL, s.be, [r.dao]));
      assert(e?.status === 409 && chu(s, b).every((x) => e.msg.includes(x)), `${ten0}: ${JSON.stringify(e)} cần ${chu(s, b).join(' + ')}`);
      assert(!khac(t).length, `${ten0}: bị từ chối mà đổi ${khac(t).join(', ')}`);
    });
    const tenNguoi = (p: any) => get('SELECT full_name AS t FROM users WHERE id = ?', p.userId).t as string;
    ca('sửa', (s, b) => { chotCaLop(s.head2, s.be, { tuanChung: null, dongs: [len(b, s.ele2, TUAN2)] }); }, (s, b) => [ten(b), tenNguoi(s.head2), 'đã sửa']);
    ca('huỷ', (s, b) => { lenh.huyLenh(s.head2, cho(b).id); }, (s, b) => [ten(b), tenNguoi(s.head2), 'đã huỷ']);
    ca('sang lớp', () => { datNgay(TUAN); lenh.thiHanhLenhDenHan(TUAN); }, () => ['đã sang lớp mới']);
  });

  /** Lượt trộn: a, b "Từ tuần" · c "Ngay hôm nay" · d (đã có quyết định Lên FT, MT0 đủ band) lưu Kỳ vọng — đúng thứ tự web gửi. */
  const luotTron = () => {
    const s = dung(), [a, b, c, e] = [hv(s.be, 'BE'), hv(s.be, 'BE'), hv(s.be, 'BE'), hv(s.be, 'BE')];
    chot(QL, s.be, [lenFt(e, s.ft)]);
    const mt0 = get(`SELECT id FROM assessment_attempts WHERE student_id = ? AND kind = 'mt0' AND status != 'cancelled'`, e).id as number;
    for (const k of ['listening', 'reading', 'speaking']) conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill, band, entered_at) VALUES (?, ?, 3, '2026-09-20T08:00:00Z')`).run(mt0, k);
    xoaNho();
    const ids = [a, b, c, e], truoc = anh(ids);
    const r1 = chot(QL, s.be, [len(a, s.ele), len(b, s.ele)]), r2 = chot(QL, s.be, [len(c, s.ele, NAY)]);
    xoaNho();
    const r3 = kv.voiHoanTacKyVong(QL, { bang: 'classes', id: s.be }, [e], [s.be], () => kv.luuKyVong(QL, s.be, { dong: [{ sid: e, dat: false, nguyenNhan: 'trung_tam', mon: ['reading'], lyDo: null }] }));
    assert(r1.dao && r2.dao && r3.dao && r3.luu === 1 && r3.caseIds.length === r3.taoCase, `lượt trộn: ${JSON.stringify([r1, r2, r3])}`);
    return { s, ids, c, truoc, dao: [r1.dao, r2.dao, r3.dao] as number[] };
  };
  check('D22b-4 · lượt trộn "Từ tuần" + "Ngay hôm nay" + Kỳ vọng: một lời gọi đảo hết, ngược thứ tự ghi', () => thu(() => {
    const x = luotTron();
    lui(QL, x.s.be, x.dao);
    assert(anh(x.ids) === x.truoc, 'lượt trộn chưa về như trước');
    assert(get(`SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'active'`, x.c).class_id === x.s.be, 'HV chuyển ngay phải về lớp cũ');
  }));
  check('D22b-5 · lượt trộn, một phần không đảo được (Kỳ vọng của người khác lưu · quá 15 phút · quyết định bị sửa) → cả lượt không đổi gì', () => {
    const ca = (ten0: string, ma: number, p: (x: ReturnType<typeof luotTron>) => any, xen: (x: ReturnType<typeof luotTron>) => void) => thu(() => {
      const x = luotTron(); xen(x); xoaNho();
      const t = chup(), e = loi(() => lui(p(x), x.s.be, x.dao));
      assert(e?.status === ma, `${ten0}: ${JSON.stringify(e)}`);
      assert(!khac(t).length, `${ten0}: đổi ${khac(t).join(', ')}`);
    });
    ca('Kỳ vọng của người khác', 403, (x) => x.s.head2, () => {});
    ca('quá 15 phút', 409, () => QL, (x) => { conn.prepare('UPDATE ghi_dao SET luc = ? WHERE id = ?').run(new Date(Date.now() - 16 * 60_000).toISOString(), x.dao[2]); });
    ca('quyết định bị sửa', 409, () => QL, (x) => { chotCaLop(x.s.head2, x.s.be, { tuanChung: null, dongs: [len(x.ids[1], x.s.ele2, TUAN2)] }); });
  });

  check('D22b-6 · tin "Sắp nhận" của lượt đó gỡ, tin lượt trước còn nguyên; việc Bàn giao giao kèm rời Công việc; chữ GVCN đã ghi còn nguyên', () => thu(() => {
    const s = dung(), [a, b, c] = [hv(s.be, 'BE'), hv(s.be, 'BE'), hv(s.be, 'BE')];
    chot(QL, s.be, [len(a, s.ele)]);
    const chuTruoc = sapNhan(s.gvEle, s.ele);
    assert(chuTruoc, 'tiền đề: GVCN lớp đến có tin Sắp nhận');
    const r = chot(QL, s.be, [len(b, s.ele), len(c, s.ele)]);
    assert(sapNhan(s.gvEle, s.ele) !== chuTruoc, 'tiền đề: lượt sau có tin riêng');
    const lb = cho(b).id as number;
    conn.prepare(`UPDATE lenh_chuyen_lop SET nhan_xet_chung = 'Chữ GVCN đã ghi' WHERE id = ?`).run(lb);
    lui(QL, s.be, [r.dao]);
    assert(sapNhan(s.gvEle, s.ele) === chuTruoc, `Sắp nhận: "${sapNhan(s.gvEle, s.ele)}" phải về "${chuTruoc}"`);
    const l = get('SELECT * FROM lenh_chuyen_lop WHERE id = ?', lb);
    assert(l.trang_thai === 'huy' && l.nhan_xet_chung === 'Chữ GVCN đã ghi', `chữ bàn giao: ${JSON.stringify(l)}`);
    assert(!get(`SELECT 1 FROM tasks t WHERE t.tuyen_loai = 'chuyen_lop' AND t.tuyen_khoa IN (SELECT id FROM lenh_chuyen_lop WHERE student_id IN (?, ?)) AND t.progress NOT IN ('done', 'stopped')`, b, c), 'việc chính Chuyển lớp của lượt còn mở');
    assert(!get(`SELECT 1 FROM viec_nhan_tin_dong d JOIN lenh_chuyen_lop l ON l.id = d.lenh_id WHERE l.student_id IN (?, ?) AND l.trang_thai = 'cho'`, b, c), 'việc Nhận thông tin còn dòng HV');
    assert(cho(a), 'quyết định của HV ngoài lượt giữ nguyên');
  }));

  check('D22b-7 · số câu SQL: chốt / Hoàn tác trong trần, 40 HV không tốn hơn 20 HV', () => {
    const do_ = (n: number, sua: boolean) => thu(() => {
      const s = dung(), ds = Array.from({ length: n }, () => hv(s.be, 'BE'));
      if (sua) chot(QL, s.be, ds.map((x) => len(x, s.ele2, TUAN2)));
      xoaNho(); let c0 = soCauSql();
      const r = chotCaLop(QL, s.be, { tuanChung: null, dongs: ds.map((x, i) => (i % 2 ? lenFt(x, s.ft) : len(x, s.ele))) }), c = soCauSql() - c0;
      if (!r.dao) return [c, -1];
      xoaNho(); c0 = soCauSql();
      hoanTacChuyenNgay(QL, s.be, [r.dao], 'classes');
      return [c, soCauSql() - c0];
    });
    const [m20, m40, s20, s40] = [do_(20, false), do_(40, false), do_(20, true), do_(40, true)];
    console.log(`    (đo: chốt mới 20 HV ${m20[0]} câu, 40 HV ${m40[0]}; Hoàn tác 20 HV ${m20[1]}, 40 HV ${m40[1]}; sửa 20 HV ${s20[0]}, 40 HV ${s40[0]}, Hoàn tác 20 HV ${s20[1]}, 40 HV ${s40[1]})`);
    assert(m20[1] > 0, 'chốt cả lô phải có Hoàn tác');
    /* K18: số câu không tăng theo số HV — 20 HV thêm chỉ được thêm vài câu (câu ghi chia lô theo số tham số). */
    assert(Math.max(m40[1] - m20[1], s40[1] - s20[1]) <= 5, `Hoàn tác tăng theo số HV: chốt mới ${m20[1]} → ${m40[1]}, sửa ${s20[1]} → ${s40[1]}`);
    assert(Math.max(m20[0], m40[0], s20[0], s40[0]) <= TRAN_GHI_LO.chotTuanSauLo && Math.max(m20[1], m40[1], s20[1], s40[1]) <= TRAN_GHI_LO.hoanTacTuanSauLo, 'vượt trần');
  });

  check('D22b-8 · Đợt 24 mục 9: danh sách lớp chi nhánh khác nói lớp nào người này chốt được, khớp chỗ chặn khi chốt; máy chủ vẫn chặn', () => thu(() => {
    const s = dung(), cn = get(`SELECT id FROM branches WHERE code = 'CP'`).id as number, khacCn = lop('ELE', '2026-09-28', { cn }), a = hv(s.be, 'BE');
    datNgay('2026-09-24');
    const co = (p: any) => (tr.lopKhacChiNhanh(p, s.be) as any[]).find((x) => x.id === khacCn);
    assert(co(QL)?.chotDuoc === false && co(P.admin)?.chotDuoc === true, `cờ: ${JSON.stringify([co(QL), co(P.admin)])}`);
    const r = chot(QL, s.be, [len(a, khacCn, TUAN, { khacChiNhanh: true })]);
    assert(!r.ok.length && /chi nhánh khác/.test(r.failed[0]?.message ?? '') && !r.dao, `máy chủ phải chặn: ${JSON.stringify(r)}`);
    assert(chot(P.admin, s.be, [len(a, khacCn, TUAN, { khacChiNhanh: true })]).ok.length === 1, 'Quản trị chốt được');
  }));

  check('D22b-9 · web: hộp "Đã chốt n HV" có MỘT nút Hoàn tác cho mọi bản ghi của lượt; lớp không chốt được báo ở dòng, không vào hộp giao việc', () => {
    const src = fs.readFileSync(path.join(ROOT, 'web/src/modules/classes/CuoiKhoaLop.tsx'), 'utf8');
    /* Toast Hoàn tác của "Huỷ quyết định" một HV là việc khác, giữ nguyên. */
    assert(!src.includes('Đã chuyển {n} HV sang lớp mới') && !src.includes('Đã lưu Kỳ vọng {n} HV'), 'còn toast Hoàn tác riêng cho từng loại');
    assert(src.includes('...kq.dao, ...daoKv]') && !src.includes("'/ky-vong/hoan-tac'"), 'mọi bản ghi của lượt phải vào một lời gọi');
    assert(src.includes('chotDuoc === false') && src.includes('e.lenh?.lopDichId !== x.lop'), 'kiểm lớp chi nhánh khác ngay ở dòng (trừ quyết định giữ nguyên lớp)');
  });
}
