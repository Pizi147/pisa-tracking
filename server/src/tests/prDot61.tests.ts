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
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const attempts: any = await import('../fasttrack/attempts.ts');
  const skillSchedule: any = await import('../fasttrack/skillSchedule.ts');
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
  check('D61-1c · Head bỏ thẳng lúc mở tuyến, rồi Khôi phục: 0 rồi 1; ghi Kết quả họp sau khi bỏ không sinh việc cho TVV', thu(() => {
    cham();
    mo(HEAD, ['talk_family']);
    bang(viecTvv(), KHONG, 'Head bỏ thẳng');
    const kq = one(`SELECT id FROM meeting_phan WHERE phoi_hop_id = ? AND phan = 'ket_qua'`, buoc('cx_meeting_student').id).id as number;
    ph.dongBoPhoiHopTheoKetQuaMeeting(buoc('cx_meeting_student').id, 'xong', { ngay: TODAY, ketQua: 'Đã gặp HV, thống nhất lịch học', boi: HEAD.userId });
    assert(kq, 'có phần Kết quả họp');
    bang(viecTvv(), KHONG, 'họp xong');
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
}
