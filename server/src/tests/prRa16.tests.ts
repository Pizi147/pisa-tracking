/**
 * PR-16 (rà toàn web 16/12 · `docs/superpowers/specs/2026-12-16-ra-toan-web/02-ke-hoach-sua.md`): Ý thức / Case — tuyến, nhãn, Thùng rác + N238.
 *   D6 (N238, chủ SP 17/12): việc Xử lý vi phạm ĐÃ XONG mở lại thấy tuyến của ĐÚNG lần xử lý (`vi_pham:{lần}`), không tuyến đợt đang mở / tuyến giả.
 * Mỗi ca ghi dữ liệu cuộn lại (`thu`).
 */
import { emailThu } from '../seed/emailThu.ts';

export async function runPrRa16Tests(t: any) {
  const { check, assert, conn, P, classId, TODAY } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const intake: any = await import('../classes/intake.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xuLy: any = await import('../yThuc/xuLy.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const vx: any = await import('../phanTich/viecDaXong.ts');
  const baoPh: any = await import('../yThuc/baoPhTvv.ts');
  const giao: any = await import('../worklist/giaoViec.ts');
  const cases: any = await import('../cases/cases.ts');
  const ttMod: any = await import('../yThuc/trangThai.ts');
  const sosChaMod: any = await import('../yThuc/sosCha.ts');
  const myWorkMod: any = await import('../worklist/mywork.ts');
  const accountsMod: any = await import('../platform/accounts.ts');
  const permsMod: any = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nPR-16 · Ý thức / Case: tuyến, nhãn, Thùng rác + N238');

  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const LOP = classId('MB FT 101');
  let seq = 0;
  const emMoi = (): number => {
    const ten = `PR16 HV ${++seq}`;
    intake.commitIntake(P.admin, { classId: LOP, rows: [{ fullName: ten, target: 6.5, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `pr16-${seq}` });
    xoaNho();
    return one('SELECT id FROM students WHERE full_name = ?', ten).id as number;
  };
  const ghi = (sid: number, i: number) => viol.recordViolation(P.w1Teacher, { studentId: sid, category: 'homework', ten: `PR16 bài ${i}`, skill: 'writing1', occurredOn: d.addDaysIso(TODAY, -i) }).violation.id as number;
  const xong = (sid: number) => (vx.viecXongCua(P.coreTeacher, { tu: d.addDaysIso(TODAY, -7), den: TODAY }) as any[]).find((v) => v.key === `yt-xong:${sid}:${TODAY}`);

  check('D6 (N238) · việc Xử lý vi phạm đã xong mang `lanXuLy` = lần của đợt; tuyến `vi_pham:{lần}` có bước Xử lý ✓ và đúng vi phạm của lần', () => thu(() => {
    const sid = emMoi();
    const ids = [ghi(sid, 1), ghi(sid, 2), ghi(sid, 3)];   // 3 vi phạm / 2 tuần → bắt buộc xử lý (có hạn) → có dòng việc
    xoaNho();
    assert(one('SELECT COUNT(*) n FROM violations WHERE student_id = ? AND han_xu_ly IS NOT NULL', sid).n === 3, 'chưa có hạn xử lý — ca thử không sinh việc');
    const kq = xuLy.xacNhanXuLy(P.coreTeacher, sid, { violationIds: ids, performedOn: TODAY, performerName: 'Cô Thu', note: '' });
    xoaNho();
    const r = xong(sid);
    assert(r, 'không thấy dòng yt-xong của em');
    assert(r.lanXuLy === kq.id, `lanXuLy ${r.lanXuLy} ≠ lần ${kq.id}`);
    assert(r.vpIds === undefined, 'có lần thì không kèm vpIds');
    const tx = tuyen.tuyenTheoKhoa(P.coreTeacher, { loai: 'vi_pham', khoa: String(r.lanXuLy) });
    assert(tx && tx.khoa === String(kq.id), `tuyến: ${tx?.khoa}`);
    const b = tx.buoc.find((x: any) => x.khoa === 'xu_ly');
    assert(b?.trangThai === 'xong', `bước Xử lý: ${b?.trangThai}`);
    assert(/GV ghi 3 vi phạm/.test(tx.buoc[0]?.ten ?? ''), `bước ghi: ${tx.buoc[0]?.ten}`);
    const m = xuLy.xemXuLy(P.coreTeacher, kq.id);
    assert(m.viPham.map((v: any) => v.id).sort().join() === [...ids].sort().join(), `vi phạm của lần: ${m.viPham.map((v: any) => v.id)}`);
    /* Đợt mới (vi phạm mới, chờ xử lý) không làm dòng cũ trượt sang tuyến `em{sid}`. */
    ghi(sid, 0); xoaNho();
    assert(xong(sid)?.lanXuLy === kq.id, 'dòng cũ đổi lần khi có vi phạm mới');
  }));

  check('D6 (N238) · lần đã thu hồi rồi làm lại cùng ngày → dòng xong mở lần CÒN hiệu lực, không lần đã thu hồi', () => thu(() => {
    const sid = emMoi();
    const ids = [ghi(sid, 1), ghi(sid, 2), ghi(sid, 3)];
    xoaNho();
    const a = xuLy.xacNhanXuLy(P.coreTeacher, sid, { violationIds: ids, performedOn: TODAY, performerName: 'Cô Thu', note: '' });
    xuLy.thuHoiXuLy(P.coreTeacher, a.id, { lyDo: 'Bấm nhầm bậc, làm lại' });
    xoaNho();
    const b = xuLy.xacNhanXuLy(P.coreTeacher, sid, { violationIds: ids, performedOn: TODAY, performerName: 'Cô Thu', note: '' }).id as number;
    xoaNho();
    assert(one('SELECT status s FROM discipline_measures WHERE id = ?', a.id).s === 'thu_hoi', 'lần đầu chưa thu hồi');
    assert(xong(sid)?.lanXuLy === b, `lanXuLy ${xong(sid)?.lanXuLy} ≠ lần còn hiệu lực ${b}`);
  }));

  check('D6 (N238) · Trao đổi với PH báo nhiều nội dung một lần → việc đã xong mở lại vẫn thấy đúng các nội dung đã báo cùng lần (không nội dung báo lần khác)', () => thu(() => {
    const sid = emMoi();
    const NOW = new Date().toISOString();
    const moi = (nhan: string) => {   // nguồn Tình hình học tập (việc không nguồn = "đã rút")
      const th = Number(conn.prepare(`INSERT INTO tinh_hinh_hoc_tap (student_id, class_id, chieu, noi_dung, nguoi_gui, tao_luc, han, trang_thai) VALUES (?, ?, 'tvv_gvcn', ?, ?, ?, ?, 'mo')`)
        .run(sid, LOP, nhan, P.admin.userId, NOW, TODAY).lastInsertRowid);
      return Number(conn.prepare(`INSERT INTO viec_bao_ph (student_id, nhan, han, trang_thai, tao_luc, tinh_hinh_id) VALUES (?, ?, ?, 'mo', ?, ?)`).run(sid, nhan, TODAY, NOW, th).lastInsertRowid);
    };
    const a = moi('PR16 nội dung A'), b = moi('PR16 nội dung B'), c = moi('PR16 nội dung C');
    xoaNho();
    const v0 = baoPh.xemViecBaoPh(P.admin, a);
    assert(v0.noiDung.length === 3, `lúc mở: ${v0.noiDung.length} nội dung · xuLy ${v0.xuLy} · ${v0.trangThai}`);
    baoPh.ghiKetQuaBaoPh(P.admin, { viecIds: [a, b], ketQua: 'da_bao', ngay: TODAY, ghiChu: 'PH đã nắm hai nội dung' });
    xoaNho();
    baoPh.ghiKetQuaBaoPh(P.admin, { viecIds: [c], ketQua: 'da_bao', ngay: TODAY, ghiChu: 'Gọi riêng nội dung C' });
    xoaNho();
    const nd = baoPh.xemViecBaoPh(P.admin, a).noiDung.map((x: any) => x.id).join();
    assert(nd === `${a},${b}`, `nội dung đã báo cùng lần: ${nd}`);
    assert(baoPh.xemViecBaoPh(P.admin, c).noiDung.length === 0, 'báo riêng một nội dung → panel lẻ');
  }));

  check('D6 (N238, K6 ⑤) · yêu cầu trả lại MỘT vi phạm (không lần) giữ tuyến của lần lúc trả — thu hồi rồi xử lý lại không kéo tuyến sang lần mới', () => thu(() => {
    const sid = emMoi();
    const ids = [ghi(sid, 1), ghi(sid, 2), ghi(sid, 3)];
    xoaNho();
    const a = xuLy.xacNhanXuLy(P.coreTeacher, sid, { violationIds: ids, performedOn: TODAY, performerName: 'Cô Thu', note: '' }).id as number;
    const luc = one('SELECT created_at c FROM discipline_measures WHERE id = ?', a).c as string;
    const tl = Number(conn.prepare(`INSERT INTO vi_pham_tra_lai (student_id, violation_id, measure_id, ly_do, nguoi_tra, tra_luc, han, nguoi_nhan, trang_thai)
        VALUES (?, ?, NULL, 'Sai ngày ghi, GV sửa lại giúp', ?, ?, ?, ?, 'xong')`).run(sid, ids[0], P.admin.userId, luc, TODAY, P.coreTeacher.userId).lastInsertRowid);
    xuLy.thuHoiXuLy(P.coreTeacher, a, { lyDo: 'Bấm nhầm bậc, làm lại' });
    xoaNho();
    const b = xuLy.xacNhanXuLy(P.coreTeacher, sid, { violationIds: ids, performedOn: TODAY, performerName: 'Cô Thu', note: '' }).id as number;
    conn.prepare(`UPDATE discipline_measures SET created_at = '9999-12-31T00:00:00.000Z' WHERE id = ?`).run(b);   // lần mới chắc chắn sau lúc trả
    xoaNho();
    const k = tuyen.tuyenCuaViec(P.coreTeacher, 'tra_lai', tl)?.khoa;
    assert(k === String(a), `tuyến trả lại: ${k} (lần lúc trả ${a}, lần mới ${b})`);
  }));

  check('B1 (K6-01) · tuyến "đang chờ xử lý" đếm đúng cụm "Chờ xử lý" của khối việc (vi phạm "Không xử lý" không vào bước GV ghi)', () => thu(() => {
    const sid = emMoi();
    const ids = [ghi(sid, 1), ghi(sid, 2), ghi(sid, 3), ghi(sid, 4)];
    xoaNho();
    /* Dữ liệu cũ trước N230 (có yêu cầu → "Không xử lý"): ghi thẳng cột — đường bấm đã bỏ. */
    conn.prepare(`UPDATE violations SET yeu_cau_xu_ly = 1, khong_xu_ly_luc = ?, khong_xu_ly_boi = ?, khong_xu_ly_ly_do = 'Ghi trùng buổi, không tính', khong_xu_ly_vuot = 1 WHERE id = ?`)
      .run(`${TODAY}T03:00:00.000Z`, P.coreTeacher.userId, ids[3]);
    xoaNho();
    const tx = tuyen.tuyenTheoKhoa(P.coreTeacher, { loai: 'vi_pham', khoa: `em${sid}` });
    const g = (giao as any).xemGiaoViec(P.coreTeacher, 'xu_ly', sid);
    assert(tx, 'không có tuyến chờ xử lý');
    const n = Number(tx.buoc[0]?.ten?.match(/ghi (\d+) vi phạm/)?.[1]);
    assert(n === 3 && g.viPham?.length === 3, `bước ghi: ${tx.buoc[0]?.ten} · khối việc: ${g.viPham?.length}`);
  }));

  check('E2 (K6-07) · BPXL mở bảng kỹ năng của HV có Case → máy chủ báo `khongXemCase` (web nói "không có quyền xem"), không trả Case; GV xem được thì không cờ', () => thu(() => {
    const accounts: any = accountsMod; const { loadPrincipal } = permsMod;
    const bpxl = loadPrincipal(accounts.createAccount(P.admin, { email: `pr16.bpxl${accounts.EMAIL_SUFFIX}`, password: 'matkhau-pr16-bpxl', fullName: 'PR16 BPXL',
      roles: [{ role: 'scheduler', branches: ['MB'] }] }).userId as number);
    const sid = emMoi();
    cases.reportIssue(P.lrTeacher, { studentId: sid, topic: 'listening', title: 'Nghe sót số liệu PR16', summary: 'Section 1–2 sai 6/20 câu điền số, nhầm 15 và 50.',
      primaryCode: d.issuesForTopic('listening')[0].code, idempotencyKey: 'pr16-k607' });
    xoaNho();
    const b = cases.skillSupportBoard(bpxl, sid);
    assert(b.khongXemCase === true && b.rows.every((r: any) => !r.cases.length), `BPXL: cờ ${b.khongXemCase} · Case ${b.rows.flatMap((r: any) => r.cases).length}`);
    const g = cases.skillSupportBoard(P.lrTeacher, sid);
    assert(g.khongXemCase === undefined && g.rows.some((r: any) => r.cases.length), 'GV phải thấy Case, không cờ');
  }));

  check('B4 (K2-06) · HV có lần xử lý đã duyệt chưa thực hiện + vi phạm mới bắt buộc → MỘT việc (Thực hiện xử lý của lần đó), không thêm "Xử lý vi phạm" (N184)', () => thu(() => {
    const tt: any = ttMod;
    const sid = emMoi();
    const ids = [ghi(sid, 1), ghi(sid, 2), ghi(sid, 3)];
    xoaNho();
    const a = xuLy.xacNhanXuLy(P.coreTeacher, sid, { violationIds: ids, performedOn: TODAY, performerName: 'Cô Thu', note: '' }).id as number;
    conn.prepare(`UPDATE discipline_measures SET status = 'da_duyet', performed_on = NULL WHERE id = ?`).run(a);   // lần đã duyệt, GVCN chưa thực hiện
    ghi(sid, 0); ghi(sid, 1); ghi(sid, 2);
    xoaNho();
    const em = tt.trangThaiYThuc([sid], TODAY).get(sid);
    assert(em.soBatBuoc > 0 && em.lanDangDi?.id === a, `ca thử: bắt buộc ${em.soBatBuoc} · lần đang đi ${em.lanDangDi?.id}`);
    assert(em.conViecXuLy === false, 'còn việc Xử lý khi có lần đang đi');
    const items = (myWorkMod as any).myWork(P.coreTeacher, {}).items.filter((x: any) => x.studentId === sid);
    const nhom = items.map((x: any) => x.group).sort().join();
    assert(!items.some((x: any) => x.group === 'yt_xu_ly') && items.some((x: any) => x.group === 'yt_thuc_hien'), `việc của em: ${nhom}`);
  }));

  check('E2 (K6-12) · mô tả lập sẵn việc chính SOS: BPXL không thấy dòng Overall / Kỳ vọng (như bước Máy báo SOS), GVCN / Quản trị vẫn thấy', () => thu(() => {
    const sosCha: any = sosChaMod; const accounts: any = accountsMod; const { loadPrincipal } = permsMod;
    const ds = conn.prepare(`SELECT DISTINCT x.attempt_id AS id, (SELECT b.code FROM students s JOIN branches b ON b.id = s.branch_id WHERE s.id = x.student_id) AS cn
        FROM sos_coordination_actions x WHERE x.status != 'removed' ORDER BY x.attempt_id LIMIT 40`).all() as any[];
    const c = ds.map((r) => ({ ...r, m: sosCha.chaCuaLuot([r.id], P.admin).get(r.id) })).find((r) => r.m?.moTaTuDong && /\n- Overall/.test(r.m.moTa ?? ''));
    assert(c, 'DB thử không có lượt SOS có mô tả lập sẵn');
    const bpxl = loadPrincipal(accounts.createAccount(P.admin, { email: `pr16.bpxl2${accounts.EMAIL_SUFFIX}`, password: 'matkhau-pr16-bpxl2', fullName: 'PR16 BPXL 2',
      roles: [{ role: 'scheduler', branches: [c.cn] }] }).userId as number);
    xoaNho();
    const m = sosCha.chaCuaLuot([c.id], bpxl).get(c.id);
    assert(m.moTa && !/Overall|Kỳ vọng tiếp theo/.test(m.moTa) && m.moTa.split('\n')[0] === c.m.moTa.split('\n')[0], `BPXL: ${m.moTa}`);
  }));
}
