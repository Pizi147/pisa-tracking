/**
 * PHÉP KIỂM ĐỢT 42c (N334, N479, N495 ⑪; `docs/superpowers/specs/2026-12-26-sau-v75/42c-trang-duyet.md`): trang Duyệt.
 * Mỗi ca dựng trong giao dịch rồi cuộn lại (`thu`). Tên trong ca là tên giả.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export async function runPrDot42cTests(t: any) {
  const { assert, conn, P, classId } = t;
  const check = t.check as (ten: string, fn: () => void) => void;
  console.log('\nĐợt 42c · Trang Duyệt');
  const d: any = await import('../../../shared/domain/index.ts');
  const { xoaNho, voiXacNhan }: any = await import('../platform/nguCanhRequest.ts');
  const { chayHenNgay, tx }: any = await import('../db.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { setConfig, demoToday }: any = await import('../demoConfig.ts');
  const ch: any = await import('../platform/cauHinh.ts');
  const mg: any = await import('../migrate/prDot10Han.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const cases: any = await import('../cases/cases.ts');
  const doiPa: any = await import('../cases/doiPa.ts');
  const sosAuto: any = await import('../cases/sosAuto.ts');
  const suaTt: any = await import('../duyet/deXuatSua.ts');
  const dnh: any = await import('../worklist/deNghiHan.ts');
  const dnb: any = await import('../yThuc/deNghiBo.ts');
  const vt: any = await import('../worklist/mgmttasks.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const ph: any = await import('../yThuc/phoiHop.ts');
  const cb: any = await import('../yThuc/chonBuocSos.ts');
  const { resultOf }: any = await import('../fasttrack/attempts.ts');

  const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
  const ma = (f: string) => fs.readFileSync(path.join(REPO, f), 'utf8').replace(/\r\n/g, '\n');
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const chay = (sql: string, ...a: unknown[]) => Number(conn.prepare(sql).run(...a).lastInsertRowid);
  const nhu = (a: unknown, b: unknown, cho: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${cho}:\n      được ${JSON.stringify(a)}\n      mong ${JSON.stringify(b)}`);
  /* `tx` thật (không BEGIN tay): việc hẹn trước COMMIT chạy như máy thật. */
  const TRA_LAI = new Error('trả lại');
  const ngay = (n: string) => { setConfig('demo_date', n); xoaNho(); ch.xoaNhoHan(); };
  const G = '2026-09-14', HEAD = P.mbManager, GV = P.lrTeacher, GVCN = P.coreTeacher, LY = 'HV cần người kèm sát hơn';
  const thu = (fn: () => void) => () => {
    xoaNho();
    try { tx(() => { ngay(G); conn.prepare('DELETE FROM demo_config WHERE key = ?').run(mg.KHOA_TU_DUYET); setConfig(mg.KHOA_TU_DUYET, G); xoaNho(); fn(); throw TRA_LAI; }); }
    catch (e) { if (e !== TRA_LAI) throw e; } finally { xoaNho(); ch.xoaNhoHan(); }
  };
  const goi = <T,>(fn: () => T): T => { xoaNho(); try { const x = fn(); chayHenNgay(); return x; } finally { xoaNho(); } };

  const MB = mot(`SELECT id FROM branches WHERE code = 'MB'`).id as number, lop = classId('MB FT 101') as number, NOW = `${G}T03:00:00.000Z`;
  let stt = 0;
  const em = (l = lop) => {
    stt += 1;
    const sid = chay(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?,'active',?)`, `PISA-D42C${stt}`, `Hoc vien D42C${stt}`, `hoc vien d42c${stt}`, MB, NOW);
    chay(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?,'active','2026-07-27',?)`, sid, l, NOW);
    chay(`INSERT INTO learning_cycles (student_id, seq, route, target_score, started_at, status, created_at) VALUES (?,1,'LT1',6.5,'2026-07-27','active',?)`, sid, NOW);
    xoaNho(); return sid;
  };
  const the = (id: number) => mot('SELECT * FROM yeu_cau_duyet WHERE id = ?', id);
  const cuoi = (loai: string) => mot('SELECT MAX(id) i FROM yeu_cau_duyet WHERE loai = ?', loai).i as number;
  const dto = (id: number) => { xoaNho(); const y = the(id); return yc.theCuaDoiTuong(y.doi_tuong_loai, [y.doi_tuong_id]).find((x: any) => x.id === id); };
  const MO_TA = 'Section 1–2 sai 6/20 câu điền số.';
  const caseMoi = () => cases.reportIssue(GV, { studentId: em(), topic: 'listening', title: `Nghe sót ${stt}`, summary: MO_TA, primaryCode: d.issuesForTopic('listening')[0].code, idempotencyKey: `d42c-${stt}` }).id as number;
  const themPa = (caseId: number, o: Record<string, unknown> = {}) => Math.max(...cases.recordIntervention(GV, caseId, { kind: 'self_study', description: 'Nghe chép 15 phút mỗi ngày', performerSelf: true, status: 'started', startedDate: G, ...o })
    .interventions.map((i: any) => i.id)) as number;
  /** PA theo quy chế, chưa xác nhận hoặc đang chạy (mốc còn xa). */
  const paQuyChe = (caseId: number, chayRoi: boolean, kind = 'self_study') => {
    const id = themPa(caseId, { kind });
    if (chayRoi) chay(`UPDATE case_interventions SET preset = 1, confirmed_at = ?, moc_quy_che = 'one_month' WHERE id = ?`, NOW, id);
    else chay(`UPDATE case_interventions SET preset = 1, confirmed_at = NULL, confirmed_by = NULL, status = 'planned', started_date = NULL, moc_quy_che = 'one_month' WHERE id = ?`, id);
    xoaNho(); return id;
  };
  const ghiKq = (iv: number, o: object) => goi(() => cases.updateResult(GV, iv, { outcome: 'unchanged', note: 'Vẫn nghe sót số nhà', observedOn: G, ...o }, { boQuaKy: true }));
  const viPham = (sid: number) => { const id = viol.recordViolation(GVCN, { studentId: sid, category: 'conduct', ten: 'Nói chuyện riêng trong giờ', occurredOn: '2026-09-11' }).violation.id as number; xoaNho(); return id; };
  const yThuc = (kind: string, bac = 1, o: object = {}) => {
    const sid = em(); xu.khaiBac(GVCN, sid, { bac }); xoaNho();
    const m = xu.deXuat(GVCN, sid, { kind, violationIds: [viPham(sid), viPham(sid)], note: 'HV đã xin lỗi và nộp bù bài', ...o }).id; xoaNho();
    xu.guiDeXuat(GVCN, m); xoaNho(); return cuoi('y_thuc');
  };
  const lopDich = () => mot(`SELECT id, code FROM classes WHERE code = 'MB FT 102'`) as { id: number; code: string };
  const chuyenLop = (o: object = {}) => goi(() => lenh.guiDeXuatChuyenLop(GVCN, em(), { toClassId: lopDich().id, tuan: '2026-09-28', lyDo: LY, ...o }).id as number);
  const boPhoiHop = () => {
    for (const x of all(`SELECT x.id, ta.user_id u FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id JOIN enrollments e ON e.student_id = a.student_id AND e.status = 'active'
        JOIN teacher_assignments ta ON ta.class_id = e.class_id AND ta.is_core = 1 AND ta.status = 'active' WHERE x.status = 'pending' ORDER BY x.id`)) {
      try { dnb.deNghiBo(loadPrincipal(x.u), x.id, { reasonCode: Object.keys(d.COORDINATION_REMOVE_REASON_LABEL)[0], reasonText: 'PH đã gặp Head rồi' }); xoaNho(); return cuoi('bo_phoi_hop'); } catch { xoaNho(); }
    }
    throw new Error('bộ mẫu: cần một bước Phối hợp SOS đề nghị bỏ được');
  };
  const khongTheoDoi = () => {
    for (const x of all(`SELECT sc.id, ta.user_id u FROM sos_cases sc JOIN enrollments e ON e.student_id = sc.student_id AND e.status = 'active' JOIN classes c ON c.id = e.class_id AND c.branch_id = ?
        JOIN teacher_assignments ta ON ta.class_id = e.class_id AND ta.status = 'active' WHERE sc.status != 'done' AND sc.origin_kind != 'teacher_report' ORDER BY sc.id, ta.is_core DESC`, MB)) {
      try { sosAuto.guiKhongTheoDoi(loadPrincipal(x.u), x.id, { reasonCode: 'single_incident' }); xoaNho(); return cuoi('khong_theo_doi'); } catch { xoaNho(); }
    }
    throw new Error('bộ mẫu: cần một Case máy tạo gửi "Không cần theo dõi" được');
  };
  const boBuocSos = () => {
    for (const a of all(`SELECT a.*, ta.user_id u FROM assessment_attempts a JOIN enrollments e ON e.student_id = a.student_id AND e.status = 'active' JOIN classes c ON c.id = e.class_id AND c.is_fast_track = 1 AND c.branch_id = ?
        JOIN teacher_assignments ta ON ta.class_id = e.class_id AND ta.is_core = 1 AND ta.status = 'active' WHERE COALESCE(a.kind, 'mock') = 'mock' AND a.status = 'done' ORDER BY a.id`, MB)) {
      const muc = resultOf(a).sosLevel;
      if (!muc || all('SELECT 1 FROM sos_coordination_actions WHERE attempt_id = ?', a.id).length < 2) continue;
      const cu = ph.TU_CHON.bat; ph.TU_CHON.bat = false;
      try {
        conn.exec('SAVEPOINT bb');
        const viec = `SELECT id FROM sos_coordination_actions WHERE attempt_id = ${Number(a.id)}`;
        for (const b of [`meeting_phan WHERE phoi_hop_id IN (${viec})`, `viec_bao_ph WHERE phoi_hop_id IN (${viec})`, `sos_coordination_actions WHERE attempt_id = ${Number(a.id)}`,
          `viec_giao_lan WHERE loai = 'sos' AND ref_id = ${Number(a.id)}`, `viec_sos_cha WHERE attempt_id = ${Number(a.id)}`]) conn.exec(`DELETE FROM ${b}`);
        goi(() => ph.syncSosCoordination(a, muc));
        const p = loadPrincipal(a.u), dc = () => mot(`SELECT * FROM sos_coordination_actions WHERE attempt_id = ? AND kind = 'chon_buoc_sos'`, a.id), x = cb.xemChon(p, dc().id);
        const bo = x.buoc.slice(0, 2).map((b: any) => ({ kind: b.kind, lyDo: 'HV đã gặp riêng tuần trước' }));
        goi(() => cb.moTuyen(p, dc().id, { updatedAt: dc().updated_at, bo }));
        const id = mot(`SELECT id FROM yeu_cau_duyet WHERE loai = 'bo_buoc_sos' AND doi_tuong_id = ? AND trang_thai = 'cho'`, dc().id)?.id;
        if (id) { conn.exec('RELEASE bb'); return id as number; }
      } catch { /* lượt này không chọn bước được: thử lượt sau */ } finally { ph.TU_CHON.bat = cu; xoaNho(); }
      conn.exec('ROLLBACK TO bb'); conn.exec('RELEASE bb'); xoaNho();
    }
    throw new Error('bộ mẫu: cần một lượt SOS mở tuyến bỏ bước được');
  };
  const viecTay = (han: string) => {
    const id = vt.createMgmtTask(HEAD, { title: 'Gọi PH lớp FT 101', assigneeUserId: GV.userId, due: '2026-09-17', branchId: MB }).id as number;
    xoaNho(); dnh.deNghiHan(GV, 'van_hanh', id, { han, lyDo: 'Chờ PH trả lời' }); xoaNho(); return cuoi('doi_han');
  };
  /** Mọi loại còn sinh mới, gửi qua đường thật ở ngày `G`; trả id thẻ. */
  const LOAI: [string, () => number][] = [
    ['de_xuat_pa', () => { const c = caseMoi(); ghiKq(themPa(c), {}); themPa(c, { kind: 'tutor', description: 'Kèm Section 2', status: 'planned', needsApproval: true, startedDate: undefined }); return cuoi('de_xuat_pa'); }],
    ['de_xuat_pa · Đổi PA', () => { const q = paQuyChe(caseMoi(), true); goi(() => doiPa.deXuatDoiPa(GV, q, { kind: 'teaching_adjust', description: '3 bài Listening mỗi tuần trên lớp', performerSelf: true, lyDo: LY })); return cuoi('de_xuat_pa'); }],
    ['de_xuat_pa · PA khác', () => { const q = paQuyChe(caseMoi(), false); goi(() => doiPa.deXuatDoiPa(GV, q, { kind: 'teaching_adjust', description: '3 bài Listening mỗi tuần trên lớp', performerSelf: true, lyDo: LY })); return cuoi('de_xuat_pa'); }],
    ['giu_pa_gv', () => { const c = caseMoi(); themPa(c); const q = paQuyChe(c, false, 'tutor'); goi(() => sosAuto.giuPaGv(GV, q, { lyDo: LY })); return cuoi('giu_pa_gv'); }],
    ['ket_thuc_pa', () => { const q = paQuyChe(caseMoi(), true); goi(() => cases.ketThucPaQuyChe(GV, q, { lyDo: LY })); return cuoi('ket_thuc_pa'); }],
    ['ket_thuc_case', () => { const c = caseMoi(); themPa(c); goi(() => voiXacNhan(() => cases.closeCaseOutcome(GV, c, { outcome: 'improved', note: LY, closedOn: G }))); return cuoi('ket_thuc_case'); }],
    ['xin_y_kien', () => { ghiKq(themPa(caseMoi()), { decision: 'ask_manager', decisionNote: 'Có nên đổi giờ chữa bài?' }); return cuoi('xin_y_kien'); }],
    ['khong_theo_doi', khongTheoDoi],
    ['xin_xoa', () => { const c = caseMoi(); paQuyChe(c, true); cases.xoaCase(GV, c, 'Case trùng'); return cuoi('xin_xoa'); }],
    ['y_thuc · không nâng', () => yThuc('report_1', 2)],
    ['y_thuc · vượt', () => yThuc('meeting_cx', 1)],
    ['sua_khai_bac', () => { const s = em(); xu.khaiBac(GVCN, s, { bac: 3, ghiChu: 'Theo hồ sơ cũ của HV' }); xoaNho(); xu.suaKhaiBac(GVCN, s, { bac: 2, thang: '2026-08', ghiChu: 'Sổ giấy ghi khác' }); return cuoi('sua_khai_bac'); }],
    ['sua_thong_tin · Target', () => { suaTt.guiDeXuatSua(GV, em(), { truong: 'target', moi: 7, lyDo: 'PH đăng ký lại mục tiêu.' }); return cuoi('sua_thong_tin'); }],
    ['sua_thong_tin · lộ trình', () => { suaTt.guiDeXuatSua(GV, em(), { truong: 'lo-trinh', moi: 'LT2', lyDo: 'PH đổi lịch thi.' }); return cuoi('sua_thong_tin'); }],
    ['sua_thong_tin · khác', () => { suaTt.guiDeXuatSua(GV, em(), { truong: 'khac', moi: 'Cập nhật số điện thoại PH', lyDo: 'PH đổi số hôm qua.' }); return cuoi('sua_thong_tin'); }],
    ['de_xuat_chuyen_lop', () => chuyenLop()],
    ['de_xuat_chuyen_lop · chưa chọn lớp', () => chuyenLop({ toClassId: null, tuan: null })],
    ['doi_han', () => viecTay('2026-09-30')],
    ['doi_han · hạn mới tới trước hạn duyệt', () => viecTay('2026-09-16')],
    ['bo_phoi_hop', boPhoiHop],
    ['bo_buoc_sos', boBuocSos],
  ];
  const cua = (ten: string) => LOAI.find((x) => x[0] === ten)![1]();
  const co = (s: unknown) => typeof s === 'string' && s.trim() !== '';

  /* ------------------------------------------------------------------ Việc 1 */
  for (const [ten, tao] of LOAI) check(`42c-1a · ${ten}: có Hiện tại, Đề nghị, Duyệt thì, Từ chối thì`, thu(() => {
    const y = dto(tao()), r = y?.truong;
    assert(r, `thẻ không có truong: ${JSON.stringify(y)}`);
    const chu = JSON.stringify(r);
    assert(co(r.dn[0]) && (ten === 'sua_thong_tin · khác' || co(r.ht[0])), `Hiện tại / Đề nghị: ${chu}`);
    if (ten === 'xin_y_kien') nhu([r.nhanHt, r.nhanDn, r.dn[0], r.lyDo, r.duyetThi, r.tuChoiThi], ['PA đang chạy', 'Câu hỏi', 'Có nên đổi giờ chữa bài?', null, null, null], 'Xin ý kiến');
    else assert(co(r.duyetThi) && co(r.tuChoiThi), `Duyệt thì / Từ chối thì: ${chu}`);
    assert(![...r.ht, ...r.dn].some((x: string) => !co(x) || /undefined|null|NaN/.test(x)) && !/undefined|NaN/.test(chu), `chữ hỏng: ${chu}`);
    assert(![...r.ht, ...r.dn].some((x: string) => x.includes(y.hocVien ?? '\0') || x.includes(y.nguoiXin)) || ten.startsWith('de_xuat_pa') || ten === 'giu_pa_gv' || ten === 'xin_y_kien' || ten === 'ket_thuc_pa', `lặp tên HV, người gửi: ${chu}`);
  }));
  check('42c-1a · từng loại nói đúng: Target, lộ trình, hạn, chuyển lớp, PA, Ý thức, bỏ bước', thu(() => {
    const r = (ten: string) => dto(cua(ten)).truong;
    const tg = r('sua_thong_tin · Target'); nhu([tg.ht, tg.dn, tg.lyDo], [['Target 6.5'], ['Target 7.0'], 'PH đăng ký lại mục tiêu.'], 'Target');
    const lt = r('sua_thong_tin · lộ trình'); nhu([lt.ht[0], lt.dn[0]], ['Lộ trình LT1', 'Lộ trình LT2'], 'lộ trình');
    const kh = r('sua_thong_tin · khác'); nhu([kh.ht, kh.dn], [[], ['Cập nhật số điện thoại PH']], 'Khác');
    const h = r('doi_han'); nhu([h.ht, h.dn, h.canCu], [['17/09/26'], ['30/09/26'], [['Việc', 'Gọi PH lớp FT 101']]], 'hạn');
    const l = r('de_xuat_chuyen_lop'); nhu([l.ht, l.dn, l.tuChoiThi], [['MB FT 101'], ['MB FT 102', `Từ ${d.tuanLich('2026-09-28', G)}`], 'HV ở lại lớp.'], 'chuyển lớp');
    const p = r('de_xuat_pa');
    nhu([p.ht[0], p.ht[1], p.dn[0], p.dn[1], p.lyDo], [d.INTERVENTION_KIND_LABEL.self_study, 'Nghe chép 15 phút mỗi ngày', d.INTERVENTION_KIND_LABEL.tutor, 'Kèm Section 2', null], 'Đề xuất PA');
    const cc = Object.fromEntries(p.canCu); assert(cc['Mô tả Case']?.includes(MO_TA) && cc['Kết quả gần nhất']?.includes('Vẫn nghe sót số nhà'), `căn cứ: ${JSON.stringify(p.canCu)}`);
    const doi = r('de_xuat_pa · Đổi PA'); nhu([doi.ht[0], doi.dn[0], doi.lyDo], [d.INTERVENTION_KIND_LABEL.self_study, d.INTERVENTION_KIND_LABEL.teaching_adjust, LY], 'Đổi PA');
    const kn = r('y_thuc · không nâng'); assert(kn.ht[0] === d.nhanLoaiXuLy(d.kindCuaBac(2)) && kn.dn[0] === `Giữ ${kn.ht[0]}` && /^2 vi phạm, bậc kế tiếp /.test(kn.ht[1]), `không nâng: ${JSON.stringify(kn)}`);
    const bs = r('bo_buoc_sos'); assert(Array.isArray(bs.lyDo) && bs.lyDo.length === 2 && bs.lyDo.every((x: string[]) => co(x[0]) && x[1] === 'HV đã gặp riêng tuần trước') && bs.dn[0] === 'Bỏ 2 phần', `bỏ bước: ${JSON.stringify(bs)}`);
  }));
  check('42c-1a · Case chưa có PA nào thì nói "Chưa có PA"; thẻ trỏ PA đã xoá vẫn mở, ghi "PA đã xoá"', thu(() => {
    const c = caseMoi(); themPa(c, { kind: 'tutor', description: 'Kèm Section 2', status: 'planned', needsApproval: true, startedDate: undefined });
    const id = cuoi('de_xuat_pa'); nhu(dto(id).truong.ht, ['Chưa có PA'], 'chưa có PA');
    chay('UPDATE yeu_cau_duyet SET doi_tuong_id = 99999999 WHERE id = ?', id); nhu(dto(id).truong.dn, ['PA đã xoá'], 'PA đã xoá');
  }));
  check('42c-1b · thẻ loại cũ (Báo Head, Kế hoạch bổ trợ) đọc ở Đã xử lý không lỗi, Đề nghị = tiêu đề; thẻ Ý thức cũ không có bậc thì bỏ dòng, không đoán', thu(() => {
    const sid = em(), them = (loai: string, dl: object) => chay(`INSERT INTO yeu_cau_duyet (loai, phan_loai, doi_tuong_loai, doi_tuong_id, hoc_vien_id, lop_id, chi_nhanh_id, nguoi_xin, ly_do, du_lieu, han_duyet, trang_thai, tao_luc, xu_ly_luc, ly_do_dong)
      VALUES (?,?,?,?,?,?,?,?,?,?,NULL,'tu_dong',?,?,'Việc gốc đã xong')`, loai, d.LOAI_YC_META[loai].phanLoai, `cu-${loai}`, 99999999, sid, lop, MB, GV.userId, 'Lý do cũ', JSON.stringify(dl), NOW, NOW);
    const ids = [them('bao_len_mini_test', {}), them('ke_hoach_bo_tro', { noiDungYeu: 'Câu bị động', keHoach: 'Hai buổi' })], yt = them('y_thuc', { kind: 'meeting_cx', bacKe: 'RP 1.2', soViPham: 3, cach: 'vuot' });
    xoaNho();
    const ds = yc.hopChoDuyet(HEAD, { xem: 'da-xu-ly' }).the;
    for (const id of ids) { const y = ds.find((x: any) => x.id === id); assert(y && y.truong.dn[0] === y.tieuDe && y.truong.khongTraLoi === null && y.truong.lyDo === null, `${id}: ${JSON.stringify(y?.truong)}`); }
    nhu(ds.find((x: any) => x.id === yt).truong.ht, ['3 vi phạm, bậc kế tiếp RP 1.2'], 'Ý thức cũ');
  }));

  /* ------------------------------------------------------------------ Việc 2 */
  const chiCon = (id: number) => { conn.prepare(`UPDATE yeu_cau_duyet SET han_duyet = NULL WHERE trang_thai = 'cho' AND id != ?`).run(id); xoaNho(); };
  const quet = () => { conn.prepare(`UPDATE moc_he_thong SET luc = NULL WHERE khoa = 'quet:yeu-cau'`).run(); xoaNho(); yc.quetYeuCau(); chayHenNgay(); xoaNho(); };
  for (const [ten, tao] of LOAI) check(`42c-2 · ${ten}: chữ "Không trả lời" khớp việc máy làm khi quá hạn`, thu(() => {
    const id = tao(), y = dto(id), cau = y.truong.khongTraLoi as string, han = y.hanDuyet as string;
    assert(co(cau) && !/undefined|null/.test(cau), `câu: ${cau}`);
    chiCon(id); ngay(d.addDaysIso(han, 1)); quet();
    const s = the(id);
    assert(cau.startsWith(`Hết ${d.shortDate(han)} web `) === (s.trang_thai !== 'cho'), `câu "${cau}" mà thẻ sau quét: ${s.trang_thai} · ${s.loi_tu_duyet}`);
    assert(cau.includes('tự duyệt') === (s.trang_thai === 'duyet'), `câu "${cau}" mà thẻ sau quét: ${s.trang_thai}`);
    if (s.trang_thai === 'cho') assert(cau === 'Vẫn chờ Head trả lời' || cau === 'Vẫn chờ người giao trả lời', cau);
    else nhu(dto(id).truong.khongTraLoi, null, 'thẻ đã xử lý');
  }));
  check('42c-2 · câu từng loại, thẻ Head đã huỷ, thẻ chưa làm theo được, thẻ gửi trước N334', thu(() => {
    const cau = (id: number) => dto(id).truong.khongTraLoi as string, datHan = (id: number) => { chay(`UPDATE yeu_cau_duyet SET han_duyet = '2026-09-16' WHERE id = ?`, id); return id; };
    nhu(cau(datHan(viecTay('2026-09-24'))), 'Hết 16/09/26 web tự duyệt: hạn thành 24/09/26', 'đổi hạn');
    const kn = cau(datHan(cua('y_thuc · không nâng'))); assert(kn.startsWith('Hết 16/09/26 web chốt theo GVCN: giữ '), kn);
    nhu([cau(cua('xin_y_kien')), cau(cua('sua_thong_tin · khác'))], ['Vẫn chờ Head trả lời', 'Vẫn chờ Head trả lời'], 'vẫn chờ');
    nhu(cau(datHan(cua('giu_pa_gv'))), 'Hết 16/09/26 web giữ PA của GV', 'giữ PA');
    const pa = cua('de_xuat_pa');
    chay('UPDATE yeu_cau_duyet SET loi_tu_duyet = ? WHERE id = ?', d.HEAD_DA_HUY, pa); nhu(cau(pa), 'Head đã huỷ, chờ Head trả lời lại', 'Head đã huỷ');
    chay('UPDATE yeu_cau_duyet SET loi_tu_duyet = ? WHERE id = ?', 'Case đã đủ 3 PA', pa); nhu(cau(pa), 'Chưa làm theo được: Case đã đủ 3 PA', 'lỗi');
    const bo = datHan(boPhoiHop()); setConfig(mg.KHOA_TU_DUYET, d.addDaysIso(G, 1)); xoaNho();
    nhu(cau(bo), 'Hết 16/09/26 đề nghị tự đóng, bước chạy lại', 'bỏ bước gửi trước N334');
    assert(!dto(bo).dong.some((x: string) => /chưa duyệt/.test(x)), 'dòng cũ nói lại điều này');
  }));
  check('42c-2 · Case đã đủ PA đang chạy, đề xuất WL chưa có thư: nói vẫn chờ, không hứa tự duyệt', thu(() => {
    const c = caseMoi(); themPa(c); themPa(c); themPa(c, { kind: 'tutor', description: 'Kèm Section 2', status: 'planned', needsApproval: true, startedDate: undefined });
    const id = cuoi('de_xuat_pa');
    chay(`INSERT INTO case_interventions (case_id, kind, description, status, needs_approval, approval_state, started_date, performer_user_id, created_at, updated_at, recorded_by)
      SELECT case_id, 'self_study', 'PA thứ ba', 'started', 0, NULL, ?, performer_user_id, created_at, updated_at, recorded_by FROM case_interventions WHERE id = ?`, G, the(id).doi_tuong_id);
    nhu(dto(id).truong.khongTraLoi, 'Vẫn chờ Head trả lời', 'đủ 3 PA');
    const s = em(), m = chay(`INSERT INTO discipline_measures (student_id, class_id, kind, status, owner_user_id, created_at, created_by) VALUES (?,?, 'wl_3', 'cho_duyet', ?,?,?)`, s, lop, GV.userId, NOW, GV.userId);
    const wl = yc.taoYeuCau(conn, { loai: 'y_thuc', doiTuongLoai: 'discipline_measure', doiTuongId: m, hocVienId: s, lopId: lop, nguoiXin: GV.userId, lyDo: 'Vượt bậc', duLieu: { kind: 'wl_3' } }) as number;
    nhu(dto(wl).truong.khongTraLoi, 'Vẫn chờ Head trả lời', 'WL chưa có thư');
  }));
  /* ------------------------------------------------------------------ Việc 3 */
  const the3: any = await (await import('./prDot25d.tests.ts')).napVe('TheYeuCau', 'duyet');
  const { chuCua }: any = await import('./prDot25d.tests.ts');
  const ve3 = (yc: any, o: object = {}): string => the3.ve({ yc, onXong: () => {}, ...o });
  const nhanCua = (html: string) => [...html.matchAll(/<dt[^>]*>(.*?)<\/dt>/g)].map((x) => chuCua(x[1]));
  check('42c-3a · một khung: Đổi PA đủ bảy nhãn đúng thứ tự; Xin ý kiến có Câu hỏi, không có Từ chối thì; người gửi xem thì không có Căn cứ', thu(() => {
    const doi = dto(cua('de_xuat_pa · Đổi PA')); doi.truong.canCu = [['Kết quả gần nhất', 'Không tiến bộ']];
    const BAY = ['Hiện tại', 'Đề nghị', 'Lý do', 'Căn cứ', 'Kết quả gần nhất', 'Duyệt thì', 'Từ chối thì', 'Không trả lời'];
    for (const dang of [{ cot: true }, { panel: true }, { dong: true }]) nhu(nhanCua(ve3(doi, dang)), BAY, JSON.stringify(dang));
    const cot = chuCua(ve3(doi, { cot: true }));
    assert(cot.includes(`Đổi PA · ${doi.hocVien}`) && /Duyệt Từ chối Người gửi .* GV(CN)? Hạn/.test(cot) && cot.includes('Người dạy'), cot);
    assert(!/Sau khi duyệt|Nếu duyệt|chưa trả lời đến hết/.test(cot), `còn chữ cũ: ${cot}`);
    const hoi = ve3(dto(cua('xin_y_kien')), { cot: true }), n = nhanCua(hoi);
    assert(n.includes('PA đang chạy') && n.includes('Câu hỏi') && !n.includes('Từ chối thì') && !n.includes('Duyệt thì') && /Trả lời Người gửi/.test(chuCua(hoi)), n.join());
    nhu(nhanCua(ve3(doi, { dong: true, laNguoiXin: true })), ['Hiện tại', 'Đề nghị', 'Lý do', 'Không trả lời'], 'Yêu cầu của tôi');
    assert(/Xem phiếu Từ chối/.test(chuCua(ve3(dto(cua('de_xuat_chuyen_lop')), { cot: true }))), 'chuyển lớp mở phiếu');
    const kt = ve3({ ...doi, trangThai: 'tu_choi', nguoiDuyet: 'Head Mẫu', lyDoTuChoi: 'Đợi MT2', truong: { ...doi.truong, khongTraLoi: null } }, { cot: true });
    assert(/Head Mẫu Đợi MT2/.test(chuCua(kt)) && !/>Duyệt</.test(kt), `đã xử lý: ${chuCua(kt)}`);
  }));
  check('42c-3a · một trong hai ô cạnh nhau rỗng thì ô kia hết bề ngang; ô rỗng không vẽ', thu(() => {
    const k = ve3(dto(cua('sua_thong_tin · khác')), { cot: true });
    assert(!nhanCua(k).includes('Hiện tại') && /class="hai"[^>]*><dt[^>]*>Đề nghị/.test(k), k.slice(0, 3000));
  }));
  check('42c-3b · thẻ gọn chưa mở là một dòng, không có khung; Tuyến chưa bấm thì không gọi máy chủ', thu(() => {
    const y = dto(cua('de_xuat_pa')); nhu(nhanCua(ve3(y, { gon: true })), [], 'thẻ gọn');
    assert(/Xem thêm/.test(ve3(y, { gon: true })), 'thiếu Xem thêm');
    nhu(nhanCua(ve3(dto(cua('ket_thuc_pa')), { gon: true })).slice(0, 2), ['Hiện tại', 'Đề nghị'], 'Kết thúc PA mở sẵn');
    const w = ma('web/src/modules/duyet/TheYeuCau.tsx');
    assert(/mo && <TuyenDuyet/.test(w), 'Tuyến phải nằm sau lần bấm mở');
    for (const ten of ['y_thuc · vượt', 'sua_khai_bac', 'bo_phoi_hop', 'bo_buoc_sos']) assert(/aria-expanded="false"[^>]*>.*?Tuyến/.test(ve3(dto(cua(ten)), { cot: true })), `${ten}: thiếu mục Tuyến gập`);
    assert(!/Tuyến/.test(chuCua(ve3(y, { cot: true }))), 'Đề xuất PA không có Tuyến');
  }));
  /* ------------------------------------------------------------------ Việc 4 */
  check('42c-4a · thẻ kế sau khi quyết: thẻ đứng sau, hết thì thẻ trước; quyết nhiều thì bỏ qua cả nhóm', () => {
    nhu([d.theKeTiep([1, 2, 3], [2]), d.theKeTiep([1, 2, 3], [3]), d.theKeTiep([1], [1]), d.theKeTiep([1, 2, 3, 4], [2, 3]), d.theKeTiep([1, 2, 3], [1, 2, 3])], [3, 2, null, 4, null], 'theKeTiep');
  });
  check('42c-4b · dòng tóm tắt "cũ → mới"; tên thẻ không lặp điều Hiện tại / Đề nghị đã nói', thu(() => {
    const y = dto(viecTay('2026-09-24')); nhu([d.tomTatYeuCau(y), d.tenTheYc(y)], [{ cu: '17/09/26', moi: '24/09/26' }, ['Đổi hạn', 'Gọi PH lớp FT 101']], 'đổi hạn');
    const h = dto(cua('xin_y_kien')); nhu([d.tomTatYeuCau(h).cu, d.tomTatYeuCau(h).moi, d.tenTheYc(h)], [null, 'Có nên đổi giờ chữa bài?', ['Xin ý kiến']], 'xin ý kiến');
    nhu([d.tenTheYc(dto(cua('de_xuat_chuyen_lop'))), d.tenTheYc(dto(cua('sua_thong_tin · Target'))), d.tenTheYc(dto(cua('de_xuat_pa')))], [['Đề xuất chuyển lớp'], ['Đề xuất sửa'], ['Đề xuất PA', 'Listening']], 'tên thẻ');
  }));
  /* ------------------------------------------------------------------ Việc 5 */
  check('42c-5a · ô tìm: không dấu, trong tên HV, lớp, tên yêu cầu, người gửi; chuỗi rỗng ra cả danh sách', () => {
    const ds = [{ id: 1, hocVien: 'Trần Thu Hà', lop: 'MB FT 101', tieuDe: 'Đề xuất PA · Speaking', nguoiXin: 'Lê Văn Tú' }, { id: 2, hocVien: 'Đỗ Minh Khôi', lop: 'MB FOU 12', tieuDe: 'Đổi hạn', nguoiXin: 'Ngô Bảo' }, { id: 3, hocVien: null, lop: 'MB FT 101', tieuDe: 'Bỏ bước', nguoiXin: null }];
    const ra = (q: string) => d.locTimYeuCau(ds, q).map((x: any) => x.id);
    nhu([ra('ha'), ra('ft 101'), ra('  '), ra('do minh'), ra('ĐỔI HẠN'), ra('le van tu'), ra('zzz')], [[1, 2], [1, 3], [1, 2, 3], [2], [2], [1], []], 'locTimYeuCau');
  });
  check('42c-5b · chỉ Đề xuất PA và Dời lịch Test chọn được nhiều; gửi lẫn hai loại vẫn bị máy chủ từ chối', thu(() => {
    nhu(Object.entries(d.LOAI_YC_META).filter(([, m]: any) => m.hangLoat).map(([k]) => k).sort(), ['de_xuat_pa', 'lich_thi'], 'hangLoat');
    const a = cua('de_xuat_pa'), b = cua('doi_han');
    let loi = ''; try { const r = goi(() => yc.duyetNhieu(HEAD, [a, b])); loi = JSON.stringify(r.loi); } catch (e: any) { loi = `ném ${e.message}`; }
    assert(loi.startsWith('ném ') && the(a).trang_thai === 'cho' && the(b).trang_thai === 'cho', `lẫn loại: ${loi} · ${the(a).trang_thai} ${the(b).trang_thai}`);
  }));
  /* ------------------------------------------------------------------ Việc 6 */
  const bang6: any = await (await import('./prDot25d.tests.ts')).napVe('BangDaXuLy', 'duyet');
  const veBang = (ds: any[], mo: number[] = []): string => bang6.ve({ ds, mo: new Set(mo), dangHuy: new Set(), nhanId: null, onBam() {}, onHuy() {}, onXong() {}, onO() {} });
  check('42c-6 · Đã xử lý là bảng: Head huỷ quyết định thì thẻ về chờ, một dòng; quá hạn web tự duyệt ghi "Web tự duyệt"; GV gửi thấy khung, không thấy điểm', thu(() => {
    const id = cua('de_xuat_pa'); goi(() => yc.duyetYeuCau(HEAD, id, {}));
    const xuLy = () => goi(() => yc.hopChoDuyet(HEAD, { xem: 'da-xu-ly' })).the.filter((x: any) => x.id === id);
    const y = xuLy(); assert(y.length === 1 && y[0].coTheHuy === true, `đã duyệt: ${y.length}`);
    assert(/Đã duyệt .*Huỷ quyết định/.test(chuCua(veBang(y))), chuCua(veBang(y)));
    assert(!nhanCua(veBang(y)).length && nhanCua(veBang(y, [id])).includes('Đề nghị'), 'bấm dòng mở khung');
    goi(() => yc.huyQuyetDinh(HEAD, id));
    nhu([the(id).trang_thai, xuLy().length, goi(() => yc.hopChoDuyet(HEAD, {})).the.filter((x: any) => x.id === id).length], ['cho', 0, 1], 'huỷ quyết định');
    chay(`UPDATE yeu_cau_duyet SET han_duyet = '2026-09-16', loi_tu_duyet = NULL WHERE id = ?`, id); chiCon(id); ngay('2026-09-17'); quet();
    const w = xuLy(); const chu = chuCua(veBang(w));
    assert(/Web tự duyệt/.test(chu) && chu.includes(d.LY_DO_TU_DUYET) && /Web 1[67]\/09/.test(chu), chu);
    const cua1 = goi(() => yc.yeuCauCuaToi(GV)), ds = (Array.isArray(cua1) ? cua1 : Object.values(cua1).filter(Array.isArray).flat()) as any[], z = ds.find((x) => x.id === id);
    assert(z?.truong?.dn && !('diemHv' in z && z.diemHv), `GV gửi: ${JSON.stringify(Object.keys(z ?? {}))}`);
  }));
  /* ------------------------------------------------------------------ Việc 7 */
  const vai = (key: string, cn: string | null) => loadPrincipal(mot(`SELECT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id LEFT JOIN branches b ON b.id = ur.branch_id WHERE r.key = ? AND b.code IS ? ORDER BY ur.user_id LIMIT 1`, key, cn)?.u ?? assert(false, `thiếu vai ${key} ${cn}`));
  const maLoi = (fn: () => unknown): number => { try { goi(fn); return 200; } catch (e: any) { return e.status ?? 0; } };
  check('42c-7a · quyền giữ nguyên: Head, GĐCN, QT mở trang; CX, Admin, TVV, GV không; CX chỉ duyệt thẻ Ý thức; Head chi nhánh khác không thấy', thu(() => {
    const mo = (p: any) => maLoi(() => yc.hopChoDuyet(p, {})), CX = vai('cx', null);
    /* Dữ liệu kiểm không có GĐCN MB: gán TVV của MB trong giao dịch thử. */
    const gd = mot(`SELECT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'consultant' AND ur.branch_id = ? ORDER BY ur.user_id DESC LIMIT 1`, MB).u;
    const TVV = vai('consultant', 'MB'); assert(gd !== TVV.userId, 'cần hai TVV ở MB');
    chay(`INSERT INTO user_roles (user_id, role_id, branch_id, status, created_at) SELECT ?, id, ?, 'active', ? FROM roles WHERE key = 'branch_director'`, gd, MB, NOW); xoaNho();
    nhu([HEAD, loadPrincipal(gd), P.admin].map(mo), [200, 200, 200], 'mở được');
    nhu([CX, vai('office_admin', 'MB'), TVV, GV].map(mo), [403, 403, 403, 403], 'không mở');
    const yt = cua('y_thuc · vượt'), kb = cua('sua_khai_bac');
    nhu([maLoi(() => yc.duyetYeuCau(CX, kb, {})), maLoi(() => yc.duyetYeuCau(CX, yt, {}))], [403, 200], 'CX');
    nhu([P.cpManager, HEAD].map((p) => goi(() => yc.hopChoDuyet(p, {})).the.some((x: any) => x.id === kb)), [false, true], 'chi nhánh khác');
  }));
  await (await import('../../../shared/i18n/tuDien.ts')).napTuDienEn();
  const i18n: any = await import('../../../shared/i18n/index.ts');
  check('42c-7b · bản Anh: mọi chữ web tự viết trong khung (Duyệt thì, Từ chối thì, Không trả lời, nhãn, tên thẻ, Hiện tại / Đề nghị) có bản dịch', thu(() => {
    /* Chữ người gõ trong các ca mẫu: giữ nguyên tiếng Việt là đúng. */
    const GO = /Nghe chép|Kèm Section|Người dạy|Section 1|bài Listening mỗi tuần|Nghe sót|Có nên đổi|số điện thoại PH/, thieu: string[] = [];
    const soi = (ten: string, ds: (string | null | undefined)[]) => ds.forEach((s) => { if (s && !GO.test(s) && /[à-ỹđ]/i.test(i18n.dichMau('en', s))) thieu.push(`${ten}: ${s} → ${i18n.dichMau('en', s)}`); });
    for (const [ten, tao] of LOAI) {
      const y = dto(tao()), r = y.truong, q = d.tomTatYeuCau(y);
      soi(ten, [r.duyetThi, r.tuChoiThi, r.khongTraLoi, r.nhanHt, r.nhanDn, d.tenTheYc(y)[0], q.cu, q.moi, ...r.ht, ...r.dn, ...r.canCu.map((x: string[]) => x[0])]);
    }
    assert(!thieu.length, `thiếu bản Anh:\n      ${thieu.join('\n      ')}`);
  }));
  /* ------------------------------------------------------------------ N528 */
  const tuyenN: any = await (await import('./prDot25d.tests.ts')).napVe('KhoiTuyen', 'yThuc');
  /* ------------------------------------------------------------------ PTA rà 243c37161 */
  check('42c-8a · thẻ bên phải không tự đổi khi danh sách tải lại: thẻ mới đứng đầu, thẻ bị đẩy sau "Xem thêm", đang mở panel con', () => {
    const the = (...ids: number[]) => ids.map((id) => ({ id })), goc = { giu: false, chon: null, link: null, daXuLy: null };
    const xem = (o: any) => d.theDangXem({ ...goc, dau: o.ds[0] ?? null, cu: null, ...o })?.id ?? null;
    nhu([xem({ ds: the(1, 2) }), xem({ ds: the(9, 1, 2), cu: { id: 1 } }), xem({ ds: the(9, 1, 2), cu: { id: 1 }, chon: 2 }), xem({ ds: the(9, 2), cu: { id: 1 }, chon: 1 })], [1, 1, 2, 9], 'giữ thẻ đang hiện');
    nhu([xem({ ds: the(9, 2), cu: { id: 1 }, giu: true }), xem({ ds: [], cu: { id: 1 }, giu: true }), xem({ ds: [] })], [1, 1, null], 'đang gõ hoặc mở panel con');
    nhu([xem({ ds: the(1, 7), cu: { id: 1 }, link: 7 }), xem({ ds: the(1, 7), cu: { id: 7 }, link: 7, chon: 1 }), xem({ ds: the(1), cu: { id: 1 }, link: 7, daXuLy: { id: 7 } })], [7, 1, 7], 'link từ chuông');
    const h = ma('web/src/modules/duyet/HopChoDuyet.tsx'), y = ma('web/src/modules/duyet/TheYeuCau.tsx');
    assert(/theDangXem\(\{[^}]*\bds,/.test(h), 'phải tìm trong cả danh sách, không chỉ phần đang hiện');
    assert(/useLayoutEffect\(\(\) => \{[^}]*khoaMotNhip\(\)/.test(h), 'thẻ tự đổi thì phải khoá nút trước khi vẽ');
    assert(/onO\?\.\(!!o \|\| !!oPhan \|\| moChuyenLop \|\| moPanelSua[,)]/.test(y), 'panel con đang mở phải giữ thẻ');
  });
  check('42c-8b · mở thẻ khác từ chuông thì xoá chữ tìm', () => {
    assert(/useEffect\(\(\) => \{ if \(theTuLink\) setTim\(''\); \}, \[theTuLink\]\)/.test(ma('web/src/modules/duyet/HopChoDuyet.tsx')), 'chữ tìm còn che thẻ từ chuông');
  });
  check('42c-8c · Hoàn tác: tìm thẻ trong danh sách đã tải (không qua ô tìm), chỉ dùng cho lần tải đầu', () => {
    const e = /const id = choVe\.current;([\s\S]*?)\}, \[data\]\)/.exec(ma('web/src/modules/duyet/HopChoDuyet.tsx'))?.[1] ?? '';
    assert(/choVe\.current = null;[\s\S]*dsTai\.some/.test(e), 'choVe phải xoá trước, rồi mới tìm trong dsTai');
  });
  check('42c-8d · thẻ chỉ đọc ở cột phải có nút "Xem ở Đã xử lý"; hướng dẫn dùng đúng chữ trên thẻ', () => {
    const h = ma('web/src/modules/duyet/HopChoDuyet.tsx'), ql = ma('shared/huongDan/ql.ts');
    assert(/theXem\.trangThai !== 'cho' && <[^\n]*onClick=\{xemDaXuLy\}/.test(h), 'thiếu nút ở thẻ chỉ đọc');
    for (const id of ['duyet', 'duyet-y-thuc', 'ql-cd-loc', 'pd-duyet']) {
      const khoi = ql.slice(ql.indexOf(`id: '${id}'`)).slice(0, 1400).split(/\n {4}\}|\n {8}\{ id: 'ql-cd-nhieu'/)[0];
      assert(!/<b>(Duyệt|Từ chối|Trả lời)…<\/b>|Yêu cầu tiếp ›|Nếu duyệt/.test(khoi), `${id}: chữ hướng dẫn cũ`);
    }
  });
  check('42c-8f · đề xuất PA còn chờ duyệt không phải PA đang chạy: hai đề xuất → cả hai thẻ "Chưa có PA"; vẫn tính vào trần 3 PA', thu(() => {
    const xin = { kind: 'tutor', status: 'planned', needsApproval: true, startedDate: undefined }, c = caseMoi();
    const the2 = ['Kèm Section 1', 'Kèm Section 2'].map((description) => { themPa(c, { ...xin, description }); return cuoi('de_xuat_pa'); });
    nhu(the2.map((id) => dto(id).truong.ht), [['Chưa có PA'], ['Chưa có PA']], 'hai đề xuất chờ');
    themPa(c); nhu(the2.map((id) => dto(id).truong.ht[0]), [d.INTERVENTION_KIND_LABEL.self_study, d.INTERVENTION_KIND_LABEL.self_study], 'một PA đang chạy, một đề xuất chờ');
    nhu(dto(the2[0]).truong.khongTraLoi === 'Vẫn chờ Head trả lời', false, '2 / 3 chỗ: còn tự duyệt');
    chay(`INSERT INTO case_interventions (case_id, kind, description, status, needs_approval, approval_state, started_date, performer_user_id, created_at, updated_at, recorded_by)
      SELECT case_id, 'self_study', 'PA nữa', 'started', 0, NULL, ?, performer_user_id, created_at, updated_at, recorded_by FROM case_interventions WHERE id = ?`, G, the(the2[0]).doi_tuong_id);
    nhu([dto(the2[0]).truong.ht[0], dto(the2[0]).truong.khongTraLoi], ['2 PA đang chạy', 'Vẫn chờ Head trả lời'], 'hai PA chạy và một đề xuất chờ = hết chỗ');
    /* PA đang chạy có đề xuất Đổi PA chờ duyệt: PA đó vẫn đang chạy ở thẻ Đề xuất PA khác cùng Case. */
    const c2 = caseMoi(), goc = paQuyChe(c2, true); goi(() => doiPa.deXuatDoiPa(GV, goc, { kind: 'teaching_adjust', description: '3 bài Listening mỗi tuần trên lớp', performerSelf: true, lyDo: LY }));
    themPa(c2, xin); const z = dto(cuoi('de_xuat_pa')).truong;
    nhu(z.ht[0], d.INTERVENTION_KIND_LABEL.self_study, 'PA gốc đang chờ Head đổi vẫn đang chạy');
  }));
  check('N528 · Tuyến dài vẫn hiện đủ bước đã xong, đúng thứ tự, không dòng "Xem n bước đã xong"; kể cả khi đang ở một bước', () => {
    const tt = ['xong', 'xong', 'bo', 'xong', 'xong', 'xong', 'dang', 'cho'];
    const buoc = tt.map((trangThai, i) => ({ khoa: `k${i}`, ten: `Bước số ${i + 1}`, trangThai, chiTiet: null, nguoi: null, ngay: null, han: null, noiDung: null, coNoiDung: false, laToi: false }));
    const tuyen = { loai: 'vi_pham', khoa: 'x', tieuDe: 'Vi phạm', xong: 5, tong: 8, buoc };
    for (const o of [{}, { dang: (b: any) => b.khoa === 'k6' }]) {
      const h: string = tuyenN.ve({ tuyen, ...o });
      nhu([...h.matchAll(/Bước số (\d)/g)].map((m) => +m[1]).filter((x, i, a) => a.indexOf(x) === i), [1, 2, 3, 4, 5, 6, 7, 8], 'các bước hiện ra');
      assert(!/bước đã xong/.test(h), 'còn dòng gom bước đã xong');
    }
  });
  check('42c-8e · Tuyến: cột chi tiết co theo chữ từ 640 px, tuyến SOS, Case tối đa 22%', () => {
    const c = ma('web/src/index.css');
    assert(/@container \(min-width: 640px\) \{ \.tn-ds \{ grid-template-columns: [^;]*fit-content\(18%\) max-content 32px; \} \}/.test(c) && /\.tn-sos \{ grid-template-columns: [^;]*fit-content\(22%\)/.test(c), 'lưới cột Tuyến');
  });
  void demoToday;
}
