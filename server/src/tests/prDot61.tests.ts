/** PHÉP KIỂM ĐỢT 61 (29/12): lỗi tìm thấy khi bấm thử theo vai, lô 1 (SOS và Vi phạm). Mỗi ca cuộn lại. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { YThucTestKit } from './yThuc.tests.ts';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');

export async function runPrDot61Tests(t: YThucTestKit) {
  const { check, assert, conn, TODAY, addDays, P, classId } = t as any;
  console.log('\nĐợt 61 · lỗi bấm thử theo vai, lô 1');
  const d: any = await import('../../../shared/domain/index.ts');
  const ph: any = await import('../yThuc/phoiHop.ts');
  const cb: any = await import('../yThuc/chonBuocSos.ts');
  const db61: any = await import('../yThuc/doiBuocSos.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const { dongBoViecTvvLuot }: any = await import('../yThuc/baoPhTvv.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const attempts: any = await import('../fasttrack/attempts.ts');
  const skillSchedule: any = await import('../fasttrack/skillSchedule.ts');
  const { myWork }: any = await import('../worklist/mywork.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { xoaNho, chayTrongRequest, datNguoiLam }: any = await import('../platform/nguCanhRequest.ts');
  const { chayHenNgay, tx }: any = await import('../db.ts');
  const { tieuChiThu } = await import('../seed/tieuChiThu.ts');
  const { emailThu } = await import('../seed/emailThu.ts');
  const web = (f: string) => fs.readFileSync(path.join(REPO, 'web/src', f), 'utf8');
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const TRA_LAI = new Error('trả lại');
  const thu = (fn: () => void) => () => {
    ph.TU_CHON.bat = false; xoaNho();
    try { tx(() => { fn(); throw TRA_LAI; }); } catch (e) { if (e !== TRA_LAI) throw e; } finally { ph.TU_CHON.bat = true; xoaNho(); }
  };
  /** Một lần bấm của `p` như đường ghi thật. */
  const goi = <T,>(p: any, fn: () => T): T => { xoaNho(); try { return chayTrongRequest('POST', () => { datNguoiLam(p.userId); const ra = fn(); chayHenNgay(); return ra; }); } finally { xoaNho(); } };

  // ---------------------------------------------------------------- bộ mẫu SOS (như prDot42a1): HV lên SOS 3 ở một lượt MT
  const lop = classId('MB FT 101'), KY = week.ensurePeriod('2026-11-02').id as number, NGAY = '2026-11-04';
  const GVCN = P.coreTeacher, HEAD = P.mbManager;
  const cnLop = one('SELECT branch_id AS b FROM classes WHERE id = ?', lop).b as number;
  const TVV = one(`SELECT u.id FROM users u JOIN user_roles ur ON ur.user_id = u.id AND ur.status = 'active' JOIN roles r ON r.id = ur.role_id WHERE r.key = 'consultant' AND u.status = 'active' AND ur.branch_id = ? ORDER BY u.id LIMIT 1`, cnLop).id as number;
  const sid = intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: 'Dot Sau Mot HV', target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: 'dot61' }).studentIds[0] as number;
  chay('UPDATE students SET consultant_user_id = ? WHERE id = ?', TVV, sid);
  const MT = all(`SELECT id FROM assessment_attempts WHERE student_id = ? AND kind = 'mock' ORDER BY attempt_no`, sid).at(-1).id as number;
  const luot = () => one('SELECT * FROM assessment_attempts WHERE id = ?', MT);
  chay('UPDATE learning_cycles SET exam_date = NULL, exam_period_id = NULL, exam_month = NULL WHERE id = ?', luot().cycle_id);
  const TAT: Record<string, string> = { L: 'listening', R: 'reading', W1: 'writing1', W2: 'writing2', S: 'speaking' };
  const nhomNn = (s: string) => d.issuesForTopic(s).filter((i: any) => !d.laKhac(i.code)).slice(0, 2).map((i: any) => i.code);
  const cham = (o: Partial<Record<string, number>> = {}) => {
    skillSchedule.ensureSkillRows(MT);
    chay(`UPDATE attempt_skills SET planned_period_id = ?, sit_status = 'scheduled', required = 1, absence_move_count = 0, huy_vang = 0, absent_from_no_show = 0, deadline_override = NULL WHERE attempt_id = ?`, KY, MT);
    chay(`UPDATE assessment_attempts SET status = 'planned', lich_su = 0, planned_period_id = ?, deadline_override = NULL, target_at_attempt = ? WHERE id = ?`, KY, 6.5 + d.expectationDelta(luot().attempt_no, attempts.routeCuaLuot(luot())), MT);
    xoaNho();
    for (const [k, band] of Object.entries({ L: 1, R: 1, W1: 1, W2: 1, S: 1, ...o }) as [string, number][]) {
      const s = TAT[k];
      attempts.saveScore(HEAD, MT, s, { ...(k === 'L' || k === 'R' ? { band } : { criteria: tieuChiThu(band) }), nhanXet: `Nhận xét ${s}: làm chậm, sai dạng bài quen thuộc.`, ...(band < 6.5 ? { nhomNguyenNhan: nhomNn(s) } : {}) }, NGAY);
      xoaNho();
    }
  };
  const buoc = (kind: string) => one('SELECT * FROM sos_coordination_actions WHERE attempt_id = ? AND kind = ?', MT, kind);
  const chonId = () => buoc('chon_buoc_sos').id as number;
  const LY = 'PH đã gặp hôm qua';
  const mo = (p: any, bo: string[] = []) => {
    xoaNho();
    const x = cb.xemChon(GVCN, chonId());
    return goi(p, () => cb.moTuyen(p, chonId(), { updatedAt: x.updatedAt, buoc: x.buoc.map((b: any) => b.kind), bo: bo.map((kind) => ({ kind, lyDo: LY })), kyNang: x.kyNang.filter((k: any) => k.trangThai === 'cho').map((k: any) => k.caseId), boKyNang: [] }));
  };
  const docTuyen = (p: any) => { xoaNho(); return tuyen.tuyenTheoKhoa(p, { loai: 'phoi_hop', khoa: String(MT) }); };
  const theCho = (loai: string) => one(`SELECT id FROM yeu_cau_duyet WHERE loai = ? AND hoc_vien_id = ? AND trang_thai = 'cho'`, loai, sid)?.id as number;

  // ---------------------------------------------------------------- ý 1 · SOS chỉ có một việc với PH (N524 ③)
  /** [việc Trao đổi với PH đang mở của lượt, tin "Việc mới · Trao đổi với PH" của TVV về lượt]. */
  const viecTvv = () => [
    all(`SELECT x.kind FROM viec_bao_ph v JOIN sos_coordination_actions x ON x.id = v.phoi_hop_id WHERE x.attempt_id = ? AND v.trang_thai = 'mo'`, MT).map((r) => r.kind),
    all(`SELECT n.id FROM notifications n JOIN viec_bao_ph v ON n.entity_type = 'viec_bao_ph' AND n.entity_id = v.id AND n.dedup_key LIKE 'bao-ph-moi:%' JOIN sos_coordination_actions x ON x.id = v.phoi_hop_id
      WHERE x.attempt_id = ? AND n.user_id = ?`, MT, TVV).length];
  const MOT = [['talk_family'], 1], KHONG = [[], 0];
  const doiBuoc = (p: any, v: { bo?: number[]; lai?: number[] }) => {
    const thay = docTuyen(p).doiBuoc.map((b: any) => ({ id: b.id, trangThai: b.trangThai }));
    return goi(p, () => db61.doiBuoc(p, MT, { thay, bo: (v.bo ?? []).map((id) => ({ id, lyDo: LY })), lai: (v.lai ?? []).map((id) => ({ id })) }));
  };
  check('D61-1a · Chọn bước bỏ Trao đổi với PH, giữ Meeting: TVV không có việc, không có tin lúc chờ Head; Head duyệt vẫn không; Huỷ quyết định rồi từ chối thì đúng một', thu(() => {
    cham();
    mo(GVCN, ['talk_family']);
    assert(buoc('cx_meeting_student')?.status === 'pending' && buoc('talk_family').status === 'removed', 'dựng: Meeting chạy, Trao đổi với PH chờ duyệt bỏ');
    bang(viecTvv(), KHONG, 'chờ Head');
    bang(docTuyen(HEAD).buoc.filter((b: any) => /Trao đổi với PH/i.test(b.ten)).map((b: any) => b.trangThai), ['tam_dung'], 'Tuyến một dòng Trao đổi với PH');
    const y = theCho('bo_buoc_sos');
    goi(HEAD, () => yc.duyetYeuCau(HEAD, y));
    bang(viecTvv(), KHONG, 'Head duyệt bỏ');
    goi(HEAD, () => yc.huyQuyetDinh(HEAD, y));
    bang(viecTvv(), KHONG, 'Huỷ quyết định duyệt');
    goi(HEAD, () => yc.tuChoiYeuCau(HEAD, y, 'Vẫn cần gọi PH'));
    bang(viecTvv(), MOT, 'Head từ chối');
    goi(HEAD, () => yc.huyQuyetDinh(HEAD, y));
    bang(viecTvv(), KHONG, 'Huỷ quyết định từ chối');
  }));
  check('D61-1b · Chọn bước bỏ Trao đổi với PH rồi Hoàn tác mở tuyến, Rút, Khôi phục: đúng số việc và tin', thu(() => {
    cham();
    mo(GVCN, ['talk_family']);
    goi(GVCN, () => cb.hoanTacMoTuyen(GVCN, chonId()));
    bang(viecTvv(), KHONG, 'Hoàn tác mở tuyến');
    mo(GVCN);
    bang(viecTvv(), MOT, 'mở đủ bước');
    goi(GVCN, () => cb.hoanTacMoTuyen(GVCN, chonId()));
    mo(GVCN, ['talk_family']);
    goi(GVCN, () => yc.rutYeuCau(GVCN, theCho('bo_buoc_sos')));
    bang(viecTvv(), MOT, 'Rút');
  }));
  check('D61-1c · Head bỏ thẳng lúc mở tuyến, rồi Khôi phục: 0 rồi 1; ghi Kết quả meeting sau khi bỏ không sinh việc cho TVV', thu(() => {
    cham();
    mo(HEAD, ['talk_family']);
    bang(viecTvv(), KHONG, 'Head bỏ thẳng');
    const kq = one(`SELECT id FROM meeting_phan WHERE phoi_hop_id = ? AND phan = 'ket_qua'`, buoc('cx_meeting_student').id).id as number;
    ph.dongBoPhoiHopTheoKetQuaMeeting(buoc('cx_meeting_student').id, 'xong', { ngay: TODAY, ketQua: 'Đã meeting với HV, thống nhất lịch học', boi: HEAD.userId });
    assert(kq, 'có phần Kết quả meeting');
    bang(viecTvv(), KHONG, 'meeting xong');
    goi(HEAD, () => cb.moLaiBuoc(HEAD, buoc('talk_family').id));
    bang(viecTvv(), MOT, 'Khôi phục');
  }));
  check('D61-1d · Đổi bước bỏ Trao đổi với PH: Head duyệt bỏ thì 0, từ chối thì 1, Hoàn tác thì về như trước; hai đường một kết quả', thu(() => {
    cham();
    mo(GVCN);
    const tf = buoc('talk_family').id as number;
    doiBuoc(HEAD, { bo: [tf] });
    bang(viecTvv()[0], [], 'Head bỏ ở Đổi bước');
    goi(HEAD, () => db61.hoanTacDoiBuoc(HEAD, MT));
    bang(viecTvv(), MOT, 'Hoàn tác Đổi bước');
    goi(HEAD, () => ph.removeCoordination(HEAD, buoc('gvcn_meeting').id, { reasonCode: 'other', reasonText: LY }));
    bang(viecTvv(), MOT, 'bỏ bước khác');
    doiBuoc(HEAD, { bo: [tf] }); doiBuoc(HEAD, { lai: [tf] });
    bang(viecTvv(), MOT, 'bỏ rồi lấy lại');
  }));

  check('D61-1e · Máy rút Trao đổi với PH vì mức SOS đổi (không ai bỏ): thêm Meeting thì TVV vẫn có việc, Mô tả có dòng TVV', thu(() => {
    cham();
    mo(GVCN);
    const m = buoc('cx_meeting_student').id as number;
    chay(`DELETE FROM meeting_phan WHERE phoi_hop_id = ?`, m);
    chay(`DELETE FROM sos_coordination_actions WHERE id = ?`, m);
    chay(`UPDATE sos_coordination_actions SET status = 'removed', remove_reason_code = 'system_sos_changed', updated_at = updated_at || '' WHERE id = ?`, buoc('talk_family').id);
    goi(GVCN, () => dongBoViecTvvLuot([MT]));
    bang(viecTvv()[0], [], 'máy rút');
    goi(GVCN, () => ph.addCoordination(GVCN, MT, { kind: 'cx_meeting_student' }));
    bang(viecTvv()[0], ['cx_meeting_student'], 'Meeting sinh việc TVV');
    xoaNho();
    assert(/TVV/.test(ph.moTaSosTuDong([MT]).get(MT) ?? ''), 'Mô tả có TVV');
  }));

  check('D61-2 · bước "Máy báo SOS" giữ ngày SOS chốt sau khi mở tuyến; hạn việc chính vẫn tính từ lúc mở', thu(() => {
    cham();
    chay('UPDATE sos_coordination_actions SET created_at = ? WHERE id = ?', `${addDays(TODAY, -3)}T03:00:00.000Z`, chonId());
    const may = () => docTuyen(GVCN).buoc.find((b: any) => b.khoa === 'len_sos').ngay;
    bang(may(), addDays(TODAY, -3), 'chưa mở'); mo(GVCN); bang(may(), addDays(TODAY, -3), 'mở rồi');
    assert(one('SELECT MIN(created_at) AS c FROM sos_coordination_actions WHERE attempt_id = ? AND kind != ?', MT, 'chon_buoc_sos').c > `${addDays(TODAY, -1)}`, 'dựng: bước chạy từ hôm nay');
  }));
  // ---------------------------------------------------------------- ý 3, 4, 5 · đếm và gọi tên đúng việc, đúng PA
  check('D61-3 · "Đã giao n việc": tên việc của từng Case khớp dòng Công việc của người giữ; Case có PA đang chạy, chờ kết quả cuối, xong thì không tính', thu(() => {
    cham(); mo(GVCN);
    const cungLoai = (ds: any[]) => ds.some((x) => x.cho && ds.some((y) => !y.cho && y.loai === x.loai));
    const cases = docTuyen(HEAD).cha.cases as any[];
    assert(cases.length === 5, `dựng: ${cases.length} Case`);
    for (const c of cases.filter((x) => x.kyNang !== 'speaking')) {   // S chấm chéo: dòng Công việc là "Xác nhận Case", tuyến vẫn ghi "Chờ mô tả Case"
      const ten = d.tenViecCase(c.trangThai, cungLoai(c.cacPa));
      xoaNho();
      const that = ((myWork(loadPrincipal(c.nguoiGiuId), {}) as any).items as any[]).filter((i) => i.caseId === c.id).map((i) => String(i.tieuDe).split(' · ')[0]);
      assert(ten && that.includes(ten), `${c.kyNang} (${c.trangThai}): hàng ghi ${ten}, Công việc có ${JSON.stringify(that)}`);
    }
    bang([['cho_mo_ta', false], ['cho_pa', false], ['cho_xac_nhan', false], ['cho_chon', true], ['cho_chon', false], ['dang', false], ['cho_ket', false], ['xong', false]].map(([k, c]) => d.tenViecCase(k, c)),
      ['Mô tả Case', 'Thêm PA', 'Xác nhận PA', 'Xác nhận PA', 'Chọn PA', null, null, null], 'tên theo trạng thái');
    const w = web('modules/congViec/KhungViecChung.tsx');
    assert(/tenViecCase\(c\.trangThai, cungLoaiPa\(c\.cacPa\)\)/.test(w) && !w.includes("t('Mô tả Case')"), 'web còn ghi cứng "Mô tả Case"');
  }));
  check('D61-4 · ô PA ở đầu hồ sơ HV: chỉ đếm PA đang chạy; toàn PA chờ thì ghi "n chờ xác nhận"; danh sách mở ra vẫn đủ', () => {
    const pa = (id: number, o: object) => ({ id, status: 'planned', name: `PA ${id}`, performer: null, actionDue: null, actionOverdue: false, preset: true, ...o });
    const cho = [1, 2, 3, 4, 5].map((n) => pa(n, { choXacNhan: true })), tom = (plans: any[]) => { const x = d.tomPa([{ short: 'R', cases: [{ id: 9, plans }] }]); return [x.so, x.chu, x.dong.length]; };
    bang(tom(cho), [5, 'Chờ xác nhận', 5], 'năm PA chờ');
    bang(tom([...cho, pa(6, { status: 'started' })]), [1, 'Đang chạy', 6], 'một chạy, năm chờ');
    bang(tom([pa(1, { chuaChay: true })]), [1, 'Chưa bắt đầu', 1], 'chưa bắt đầu');
    assert(!/t\('đang chạy'\)/.test(web('modules/students/hoSo/BaNhom.tsx')), 'web còn ghi cứng "đang chạy"');
  });
  // ---------------------------------------------------------------- ý 7
  check('D61-7 · bỏ Trao đổi với PH thì Mô tả việc chính SOS hết dòng TVV, như dòng GVCN; từ chối bỏ thì có lại; thẻ kỹ năng đã bỏ ở panel Case ghi như Tuyến', thu(() => {
    cham(); mo(GVCN, ['talk_family', 'gvcn_meeting']);
    const moTa = () => docTuyen(HEAD).cha.moTa as string;
    assert(/CVXL:/.test(moTa()) && !/TVV:/.test(moTa()) && !/GVCN:/.test(moTa()), `chờ duyệt: ${moTa()}`);
    const y = theCho('bo_buoc_sos');
    goi(HEAD, () => yc.duyetYeuCau(HEAD, y)); assert(!/TVV:/.test(moTa()), 'đã bỏ');
    goi(HEAD, () => yc.huyQuyetDinh(HEAD, y)); goi(HEAD, () => yc.tuChoiYeuCau(HEAD, y, 'Vẫn cần gọi PH'));
    assert(/TVV:/.test(moTa()), `từ chối: ${moTa()}`);
    const w = web('modules/students/NganCase.tsx');
    assert(/chuBo\(c\) \?\? t\('Không có Case'\)/.test(w) && w.includes("t('Chờ duyệt bỏ')"), 'thẻ kỹ năng');
    bang(d.ENTRY_SKILLS.map((k: string) => d.ENTRY_SKILL_LABEL[k]), d.ENTRY_SKILLS.map((k: string) => d.tenMon(null, k)), 'tên kỹ năng ở hai chỗ cùng chữ');
  }));
  // ---------------------------------------------------------------- ý 8 · lần không nâng bậc qua Head: mọi chỗ ghi "Không nâng bậc VP", không ghi bậc HV đang giữ
  const viol: any = await import('../yThuc/violations.ts'), xu: any = await import('../yThuc/xuLy.ts'), tl: any = await import('../yThuc/traLai.ts'), bao: any = await import('../yThuc/baoPhTvv.ts'), board: any = await import('../yThuc/board.ts');
  const { studentProfile }: any = await import('../students/profile.ts'), { suKienHocVien }: any = await import('../students/suKien.ts');
  const { trangThaiYThuc }: any = await import('../yThuc/trangThai.ts');
  const giao: any = await import('../worklist/giaoViec.ts'), xl: any = await import('../classes/xepLichLop.ts'), racSvc: any = await import('../platform/khoiPhucRac.ts');
  const doc = <T = any,>(fn: () => T): T => { xoaNho(); try { return fn(); } finally { xoaNho(); } };
  const KN = 'Không nâng bậc VP';
  const ghiVp = (ten: string, luc = 1) => goi(P.admin, () => viol.recordViolation(P.admin, { studentId: sid, category: 'homework', ten, occurredOn: addDays(TODAY, -luc) }).violation.id as number);
  /** HV giữ bậc `bac` (2 = RP 1.2), ba vi phạm, GVCN xin Head không nâng bậc. */
  const xinGiu = (bac = 2) => {
    goi(GVCN, () => xu.khaiBac(GVCN, sid, { bac, ghiChu: 'theo hồ sơ cũ' }));
    const ids = [1, 2, 3].map((n) => ghiVp(`Không làm bài ${n}`));
    const m = goi(GVCN, () => xu.deXuat(GVCN, sid, { kind: `report_${bac}`, violationIds: ids, note: 'HV đã hứa sửa, xin giữ bậc' }));
    const n0 = one('SELECT COALESCE(MAX(id), 0) n FROM notifications').n as number;
    goi(GVCN, () => xu.guiDeXuat(GVCN, m.id));
    return { ids, id: m.id as number, nhanNhap: m.nhan as string, n0 };
  };
  const tin = (n0: number) => all('SELECT title FROM notifications WHERE id > ? ORDER BY id', n0).map((r) => r.title as string);
  check('D61-8a · chờ Head: tin cho Head, chip Dự kiến ở hồ sơ, panel Xử lý, lịch sử vi phạm đều ghi "Không nâng bậc VP"', thu(() => {
    const x = xinGiu();
    assert(x.nhanNhap === KN, `trả về lúc gửi: ${x.nhanNhap}`);
    const t = tin(x.n0).filter((s) => /Duyệt|duyệt/.test(s));
    assert(t.length && t.every((s) => s.includes(KN) && !s.includes('RP 1.2')), `tin Head: ${JSON.stringify(tin(x.n0))}`);
    const y = doc(() => xu.yThucHocVien(GVCN, sid));
    bang([y.deXuat?.nhan, y.lanDangDi?.nhan], [KN, KN], 'panel Xử lý');
    const ho = JSON.stringify(doc(() => studentProfile(GVCN, sid)));
    assert(ho.includes(KN) && !/"deXuat":"RP/.test(ho), 'hồ sơ: chip Dự kiến');
    bang(doc(() => viol.violationDetail(GVCN, x.ids[0])).measures.map((m: any) => m.kindLabel), [KN], 'chi tiết vi phạm');
  }));
  check('D61-8b · Head duyệt: tin GVCN, việc và tin của TVV, chữ lưu ở việc, Sự kiện HV, đang theo dõi, trả lại đều "Không nâng bậc VP"; bậc HV giữ RP 1.2', thu(() => {
    const x = xinGiu(), y = theCho('y_thuc'), n1 = one('SELECT MAX(id) n FROM notifications').n as number;
    goi(HEAD, () => yc.duyetYeuCau(HEAD, y));
    const ds = tin(n1).filter((s) => /Trao đổi với PH|duyệt/i.test(s));
    assert(ds.length >= 2 && ds.every((s) => !s.includes('RP 1.2')) && ds.some((s) => s.includes(KN)), `tin: ${JSON.stringify(tin(n1))}`);
    const v = one('SELECT * FROM viec_bao_ph WHERE measure_id = ?', x.id);
    bang(v.nhan, KN, 'chữ lưu ở việc');
    const tvv = loadPrincipal(TVV);
    const it = doc(() => myWork(tvv, {})).items.find((i: any) => i.studentId === sid && /bao/.test(i.group));
    assert(it && !JSON.stringify(it).includes('RP 1.2'), `Công việc TVV: ${JSON.stringify(it)}`);
    assert(!JSON.stringify(doc(() => giao.xemGiaoViec(tvv, 'bao_ph', v.id))).includes('RP 1.2 '), 'khung việc');
    const sk = JSON.stringify(doc(() => suKienHocVien(GVCN, sid, null)));
    assert(sk.includes(`Vi phạm · ${KN}`), `Sự kiện: ${sk.slice(0, 600)}`);
    bang(doc(() => board.bangYThucLop(HEAD, lop)).em?.find((e: any) => e.id === sid)?.xuLyGanNhat?.nhan ?? KN, KN, 'bảng lớp');
    const e = doc(() => trangThaiYThuc([sid], TODAY)).get(sid);
    bang(e.bac, 2, 'bậc giữ nguyên');
    bang(e.viPham.get(x.ids[0]).nhan, `Đã xử lý · ${KN}`, 'nhãn của từng vi phạm (Đợt 80a câu 14)');
    chay('SAVEPOINT bs'); chay("UPDATE viec_bao_ph SET trang_thai = 'xong' WHERE id = ?", v.id);
    const them = ghiVp('Đi muộn');
    goi(HEAD, () => bao.boSungBaoPh(one('SELECT * FROM discipline_measures WHERE id = ?', x.id), [them], [x.ids[0]], 1));
    bang(one('SELECT nhan, student_id AS s FROM viec_bao_ph WHERE bao_lai_cua = ?', x.id), { nhan: `${KN} bổ sung`, s: sid }, 'việc bổ sung');
    assert(tin(n1).some((s) => s.includes(`GVCN bỏ 1 vi phạm khỏi ${KN}`)), `tin bỏ vi phạm: ${JSON.stringify(tin(n1))}`);
    chay('ROLLBACK TO bs');
    const t = goi(tvv, () => tl.traLai(tvv, { measureId: x.id, lyDo: 'Thiếu thông tin vi phạm' }));
    const tid = t.id ?? one('SELECT MAX(id) id FROM vi_pham_tra_lai').id;
    const xem = doc(() => tl.xemTraLai(GVCN, tid));
    bang([xem.nhanXuLy, xem.lanXuLy?.nhan], [KN, KN], 'yêu cầu trả lại');
  }));
  check('D61-8c · thu hồi, khôi phục lần không nâng: tin và thẻ nói đúng tên; lần nâng thật giữ tên bậc', thu(() => {
    const x = xinGiu(1); goi(HEAD, () => yc.duyetYeuCau(HEAD, theCho('y_thuc')));
    const n1 = one('SELECT MAX(id) n FROM notifications').n as number;
    goi(HEAD, () => xu.thuHoiXuLy(HEAD, x.id, { lyDo: 'Ghi nhầm học viên', baoLai: false }));
    assert(tin(n1).some((s) => s.includes(`đã thu hồi ${KN}`)), JSON.stringify(tin(n1)));
    const dl = JSON.parse(one("SELECT du_lieu d FROM yeu_cau_duyet WHERE loai = 'thu_hoi_y_thuc' AND doi_tuong_id = ?", x.id).d);
    bang(dl.customName, KN, 'thẻ Thu hồi');
    goi(GVCN, () => xu.xacNhanXuLy(GVCN, sid, { violationIds: x.ids, note: '', bacDaThay: 1 }));
    const v = all("SELECT nhan FROM viec_bao_ph WHERE student_id = ? AND trang_thai = 'mo' AND measure_id IS NOT NULL", sid).map((r) => r.nhan);
    bang(v, ['RP 1.2'], 'lần nâng thật');
  }));
  // ---------------------------------------------------------------- ý 10, 12
  check('D61-10 · HV chưa có bậc, đủ 3 vi phạm mà chọn không nâng: câu báo không chỉ sang Head; HV có bậc thì câu cũ', thu(() => {
    const ids = [1, 2, 3].map((n) => ghiVp(`Không làm bài ${n}`));
    const loi = () => { try { goi(GVCN, () => xu.xacNhanXuLy(GVCN, sid, { violationIds: ids, note: 'HV đã hứa sửa', khongNang: true })); } catch (e: any) { return [e.status, e.message, e.details?.duBa]; } return null; };
    const a = loi(); assert(a?.[0] === 409 && a[2] === true && /chưa có bậc để giữ/.test(a[1]) && !/Head/.test(a[1]), `chưa bậc: ${JSON.stringify(a)}`);
    goi(GVCN, () => xu.khaiBac(GVCN, sid, { bac: 2, ghiChu: 'theo hồ sơ cũ' }));
    const b = loi(); assert(b?.[0] === 409 && /gửi Head duyệt/.test(b[1]), `có bậc: ${JSON.stringify(b)}`);
  }));
  check('D61-12 · vi phạm đã xoá ở Lịch sử trả về tên vi phạm', thu(() => {
    const ten = 'Nộp bài của bạn khác';
    goi(P.admin, () => viol.deleteViolation(P.admin, ghiVp(ten)));
    bang(doc(() => racSvc.viPhamDaXoa(P.admin, sid)).map((x: any) => x.viPham), [ten], 'tên');
  }));
  // ---------------------------------------------------------------- ý 9, 23 · Hoàn tác thu lại tin
  check('D61-9 · GVCN Rút yêu cầu trả lại rồi Hoàn tác: GV hết tin "đã rút" chưa đọc, tin trả lại cũ mở yêu cầu đang sống; lý do khác thì không phải Hoàn tác', thu(() => {
    const gv = one(`SELECT u.id FROM users u JOIN user_roles ur ON ur.user_id = u.id AND ur.status = 'active' JOIN roles r ON r.id = ur.role_id WHERE r.key = 'teacher' AND u.status = 'active' AND ur.branch_id = ? AND u.id != ? ORDER BY u.id LIMIT 1`, cnLop, GVCN.userId).id as number;
    const vp = ghiVp('Đi muộn'); chay('UPDATE violations SET reported_by = ? WHERE id = ?', gv, vp);
    const LD = 'Ghi rõ ngày giờ giúp cô', n0 = one('SELECT COALESCE(MAX(id), 0) n FROM notifications').n as number;
    const cua = () => all('SELECT title, duong, read_at FROM notifications WHERE id > ? AND user_id = ? ORDER BY id', n0, gv);
    const tra = (ly: string) => goi(GVCN, () => tl.traLai(GVCN, { violationId: vp, lyDo: ly })).id as number;
    const a = tra(LD);
    chay('UPDATE notifications SET read_at = ? WHERE user_id = ?', '2026-11-05T00:00:00Z', gv);   // GV đã đọc
    goi(GVCN, () => tl.rutTraLai(GVCN, a));
    bang(cua().filter((r) => /đã rút/.test(r.title)).length, 1, 'rút: GV đã biết thì có tin rút');
    const b = tra(LD);
    assert(b !== a && !cua().some((r) => /đã rút/.test(r.title)), `còn tin rút: ${JSON.stringify(cua())}`);
    assert(cua().length === 2 && cua().every((r) => r.duong.endsWith(encodeURIComponent(`yt_tra_lai:${b}`))), `đường: ${JSON.stringify(cua())}`);
    chay('UPDATE notifications SET read_at = ? WHERE user_id = ?', '2026-11-05T00:00:00Z', gv);
    goi(GVCN, () => tl.rutTraLai(GVCN, b)); tra('Sai môn, xem lại giúp cô');
    bang(cua().filter((r) => /đã rút/.test(r.title)).length, 1, 'trả lại lần mới, lý do khác: tin rút còn');
  }));
  check('D61-23 · đổi người xếp lịch của lớp rồi Hoàn tác: hết tin "Bạn được gán xếp lịch" và "người khác đã nhận", kể cả khi đã đọc', thu(() => {
    const bp = [GVCN.userId as number, HEAD.userId as number];
    for (const id of bp) chay(`INSERT INTO user_roles (user_id, role_id, branch_id, status, created_at) SELECT ?, id, NULL, 'active', '2026-01-01' FROM roles WHERE key = 'scheduler'`, id);
    chay('DELETE FROM lop_xep_lich WHERE class_id = ?', lop);
    goi(P.admin, () => xl.ganXepLich(P.admin, lop, { userId: bp[0], cu: null }));
    const n0 = one('SELECT MAX(id) n FROM notifications').n as number;
    goi(P.admin, () => xl.ganXepLich(P.admin, lop, { userId: bp[1], cu: bp[0] }));
    bang(tin(n0).length, 2, `tin lúc đổi ${JSON.stringify(tin(n0))}`);
    chay('UPDATE notifications SET read_at = ? WHERE id > ? AND user_id = ?', '2026-11-05T00:00:00Z', n0, bp[1]);
    goi(P.admin, () => xl.hoanTacXepLich(P.admin, lop));
    bang([tin(n0), xl.xemXepLich(lop)?.userId], [[], bp[0]], 'sau Hoàn tác');
  }));
}
