/**
 * PHÉP KIỂM TUYẾN QUÁ HẠN · PR-B (spec `docs/superpowers/specs/2026-12-02-tuyen-qua-han-design.md` mục 10 phần B), gọi thẳng hàm máy chủ:
 *  QHC-1 Hỏi tình hình 7 ngày chưa trả lời → "Không có trả lời", sổ tính xong muộn · QHC-2 Nhận thông tin: HV đã vào lớp / đổi GV thi hành + 7 → máy chốt
 *  QHC-3 quá hạn ≥ 7 ngày → người theo dõi theo vai có dòng `qua_han` + MỘT chuông; chạy lại không thêm; không hiện ở ô Theo dõi, không tin sự kiện; xong → gỡ
 *  QHC-4 người viết Bàn giao đổi GV hết vai → về người theo luật · QHC-5 SOS: hạn con +4 (tính cả ngày lên SOS); Meeting CX không còn dòng "Xác nhận" GVCN, Kết quả
 *  meeting xong → dòng phối hợp xong (Hoàn tác → về chờ) · QHC-6 KQ thi thật có hạn 14 ngày + migrate một lần · QHC-7 N81 không ẩn tuyến trong bảng luật
 */
import { hopDaHuy } from './hopDaHuy.ts';
import type { YThucTestKit } from './yThuc.tests.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrQuaHanChungTests(t: YThucTestKit) {
  const { checkAsync, assert, conn, TODAY, P, classId, addDays } = t as any;
  console.log('\nQHC · tuyến quá hạn PR-B: tự chốt · báo quá hạn ≥ 7 ngày · hết vai · SOS · KQ thi thật · N81');

  const intake: any = await import('../classes/intake.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const th: any = await import('../yThuc/tinhHinh.ts');
  const tl: any = await import('../yThuc/traLai.ts');
  const qh: any = await import('../worklist/quaHan.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const tt: any = await import('../loTrinh/thiThat.ts');
  const { ghiSoViecChiNhanh } = await import('../phanTich/soNghiaVu.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const { migratePrQuaHanChung } = await import('../migrate/prQuaHanChung.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { headCua } = await import('../worklist/nguoiNhan.ts');
  const phoiHop: any = await import('../yThuc/phoiHop.ts');
  const lpb: any = await import('../classes/lienPhongBan.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const hang = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const thu = async (fn: () => Promise<void> | void) => { try { xoaNho(); await fn(); } finally { xoaNho(); } };
  const gvbm = P.w1Teacher; const gvcn = P.coreTeacher;
  const lop = classId('MB FT 101');
  const cn = mot('SELECT branch_id FROM classes WHERE id = ?', lop).branch_id as number;
  const tvv = loadPrincipal(accounts.createAccount(P.admin, {
    email: `qhc.tvv${accounts.EMAIL_SUFFIX}`, password: 'matkhau-qhc-tvv', fullName: 'QHC TVV', roles: [{ role: 'consultant', branches: ['MB'] }],
  }).userId as number);
  let dem = 0;
  const moiEm = (): number => {
    const ten = `QHC HV ${++dem}-${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `qhc-${ten}` } as any);
    const st = mot('SELECT id FROM students WHERE full_name = ?', ten);
    boLichTuTao(conn, mot("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", st.id).id);
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv.userId, st.id);
    return st.id as number;
  };
  const xuLy = (sid: number) => {
    const v = viol.recordViolation(gvbm, { studentId: sid, category: 'conduct', ten: 'Nói chuyện riêng trong giờ', occurredOn: addDays(TODAY, -1) }).violation.id as number;
    const m = xu.xacNhanXuLy(gvcn, sid, { violationIds: [v], performedOn: TODAY, performerName: null, note: 'Nhắc nhở HV sau giờ học, HV hứa sửa' });
    return { mid: m.id as number, bp: mot('SELECT id FROM viec_bao_ph WHERE measure_id = ?', m.id).id as number };
  };

  await checkAsync('QHC-1 · Hỏi tình hình (TVV → GVCN) 7 ngày chưa trả lời → máy chốt "Không có trả lời", TVV nhận tin; sổ tính xong muộn; 6 ngày thì chưa', () => thu(() => {
    const sid = moiEm();
    const id = th.guiTinhHinh(tvv, { chieu: 'tvv_gvcn', studentIds: [sid], noiDung: 'Dạo này HV học thế nào, có theo kịp lớp không?' }).ids[0] as number;
    conn.prepare('UPDATE tinh_hinh_hoc_tap SET tao_luc = ?, han = ? WHERE id = ?').run(`${addDays(TODAY, -6)}T03:00:00.000Z`, addDays(TODAY, -4), id);
    qh.quaHanChiNhanh(cn, TODAY);
    assert(mot('SELECT trang_thai FROM tinh_hinh_hoc_tap WHERE id = ?', id).trang_thai === 'mo', 'ngày thứ 7 (hôm nay) → chưa chốt');
    conn.prepare('UPDATE tinh_hinh_hoc_tap SET tao_luc = ?, han = ? WHERE id = ?').run(`${addDays(TODAY, -7)}T03:00:00.000Z`, addDays(TODAY, -5), id);
    ghiSoViecChiNhanh(cn);   // như hàm đêm: sổ ghi trễ TRƯỚC khi máy chốt
    const kq = qh.quaHanChiNhanh(cn, TODAY);
    const r = mot('SELECT trang_thai, tra_loi, tra_loi_boi, tra_loi_luc FROM tinh_hinh_hoc_tap WHERE id = ?', id);
    assert(kq.tinhHinh >= 1 && r.trang_thai === 'xong' && r.tra_loi === 'Không có trả lời' && r.tra_loi_boi === null, `máy chốt: ${JSON.stringify(r)}`);
    assert(hang('SELECT 1 FROM notifications WHERE dedup_key = ? AND user_id = ?', `tinh-hinh-tu-chot:${id}`, tvv.userId).length === 1, 'TVV nhận tin');
    ghiSoViecChiNhanh(cn);
    const so = mot(`SELECT han, xong_luc, khong_tinh FROM nghia_vu WHERE khoa = ?`, `viec:yt_hoi_tinh_hinh:${id}`);
    assert(so && so.xong_luc && so.xong_luc.slice(0, 10) > so.han && so.khong_tinh === null, `sổ: xong muộn ${JSON.stringify(so)}`);
  }));

  await checkAsync('QHC-2 · Nhận thông tin: đổi GV thi hành muộn nhất + 7 đã qua → máy chốt (Kết quả "Máy chốt · HV đã vào lớp"); chưa đủ 7 ngày thì chưa', () => thu(() => {
    const doi = (hl: string) => Number(conn.prepare(`INSERT INTO doi_phan_cong (class_id, khoa, nguoi_cu, nguoi_moi, hieu_luc, trang_thai, tao_boi, tao_luc) VALUES (?, 'gvcn', NULL, ?, ?, 'da_ap', ?, ?)`)
      .run(lop, gvcn.userId, hl, P.admin.userId, new Date().toISOString()).lastInsertRowid);
    const viec = Number(conn.prepare(`INSERT INTO viec_nhan_tin (loai, class_id, branch_id, trang_thai, han, tao_luc) VALUES ('doi_gv', ?, ?, 'mo', ?, ?)`)
      .run(lop, cn, addDays(TODAY, -10), new Date().toISOString()).lastInsertRowid);
    conn.prepare('INSERT INTO viec_nhan_tin_dong (viec_id, doi_id) VALUES (?, ?), (?, ?)').run(viec, doi(addDays(TODAY, -20)), viec, doi(addDays(TODAY, -6)));
    qh.quaHanChiNhanh(cn, TODAY);
    assert(mot('SELECT trang_thai FROM viec_nhan_tin WHERE id = ?', viec).trang_thai === 'mo', 'thi hành muộn nhất + 6 = hôm nay (ngày thứ 7) → chưa');
    qh.quaHanChiNhanh(cn, addDays(TODAY, 1));
    const r = mot('SELECT trang_thai, xong_boi FROM viec_nhan_tin WHERE id = ?', viec);
    assert(r.trang_thai === 'xong' && r.xong_boi === null && mot(`SELECT noi_dung FROM viec_ket_qua WHERE loai = 'nhan_tin' AND ref_id = ?`, viec)?.noi_dung === 'Hệ thống chốt · HV đã vào lớp',
      `máy chốt: ${JSON.stringify(r)}`);
    /* Rà #2505 (9): người mở lại → máy không chốt lại; người xác nhận → bỏ chữ "Máy chốt…". */
    lpb.moLaiNhanTin(P.admin, viec, { traVe: false });
    qh.quaHanChiNhanh(cn, addDays(TODAY, 2));
    assert(mot('SELECT trang_thai FROM viec_nhan_tin WHERE id = ?', viec).trang_thai === 'mo', 'mở lại → máy không chốt lại');
    lpb.xacNhanNhanTin(P.admin, viec, { traVe: false });
    assert(!mot(`SELECT 1 FROM viec_ket_qua WHERE loai = 'nhan_tin' AND ref_id = ?`, viec), 'xác nhận tay → bỏ chữ máy chốt');
  }));

  await checkAsync('QHC-3 · quá hạn ≥ 7 ngày → người nhận báo theo vai: trả lại (Head theo dõi mặc định — PR ①) → dòng "qua_han" + một chuông, ô Theo dõi chỉ một Head nguồn mặc định; Trao đổi với PH (Lead TVV / Head đã theo dõi theo vai) → chỉ một chuông; chạy lại không thêm; xong → gỡ', () => thu(() => {
    const sid = moiEm(); const { bp, mid } = xuLy(sid);
    const v = mot('SELECT violation_id AS v FROM measure_violations WHERE measure_id = ?', mid).v;
    const tl0 = tl.traLai(tvv, { violationId: v, lyDo: 'Ghi rõ HV nói chuyện vào lúc nào trong giờ' }).id as number;
    conn.prepare('UPDATE vi_pham_tra_lai SET han = ? WHERE id = ?').run(addDays(TODAY, -6), tl0);
    ghiSoViecChiNhanh(cn); qh.quaHanChiNhanh(cn, TODAY);
    const head = headCua(cn);
    assert(!hang(`SELECT 1 FROM viec_theo_doi WHERE loai = 'tra_lai' AND ref_id = ? AND nguon = 'qua_han'`, tl0).length, 'quá hạn 6 ngày → chưa báo');
    conn.prepare('UPDATE vi_pham_tra_lai SET han = ? WHERE id = ?').run(addDays(TODAY, -7), tl0);
    conn.prepare('UPDATE viec_bao_ph SET han = ?, tra_lai_id = NULL WHERE id = ?').run(addDays(TODAY, -7), bp);
    ghiSoViecChiNhanh(cn); qh.quaHanChiNhanh(cn, TODAY);
    const td = hang(`SELECT user_id FROM viec_theo_doi WHERE loai = 'tra_lai' AND ref_id = ? AND nguon = 'qua_han'`, tl0);
    const chuong = (loai: string, id: number, u: number) => hang('SELECT 1 FROM notifications WHERE dedup_key = ?', `qua-han:${loai}:${id}:${u}`).length;
    assert(td.length === 1 && td[0].user_id === head && chuong('tra_lai', tl0, head!) === 1, `trả lại → Head: ${JSON.stringify(td)}`);
    const khoi = gv.xemGiaoViec(P.admin, 'tra_lai', tl0);
    /* PR ① (N167, luật L04 bảng L01a): trả lại = nhóm vi phạm → Head là người theo dõi MẶC ĐỊNH — ô Theo dõi có Head ĐÚNG một lần, nguồn mac_dinh
       (dòng qua_han không hiện thành nguồn riêng). */
    const headTd = (khoi.theoDoi ?? []).filter((x: any) => x.id === head);
    assert(headTd.length === 1 && headTd[0].nguon === 'mac_dinh', `ô Theo dõi: Head một lần, nguồn mặc định: ${JSON.stringify(khoi.theoDoi)}`);
    const lead = mot(`SELECT MIN(ur.user_id) AS u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'lead_consultant' AND ur.status = 'active' AND ur.branch_id = ?`, cn)?.u ?? head;
    assert(chuong('bao_ph', bp, lead) === 1, `Trao đổi với PH → Lead TVV / Head một chuông (lead ${lead})`);
    /* N631: tin nói ai giữ việc, việc gì, về gì, của HV nào, hạn nào. */
    const chuTin = (loai: string, id: number, u: number) => mot('SELECT title, body, han FROM notifications WHERE dedup_key = ?', `qua-han:${loai}:${id}:${u}`), hv = mot('SELECT full_name AS t FROM students WHERE id = ?', sid).t;
    const a = chuTin('tra_lai', tl0, head!), b = chuTin('bao_ph', bp, lead);
    assert(a.title === `Quá hạn · Sửa vi phạm · ${hv}` && /^Phụ trách: \S/.test(a.body) && a.han?.slice(0, 10) === addDays(TODAY, -7), `trả lại: ${JSON.stringify(a)}`);
    assert(new RegExp(`^Quá hạn · Trao đổi với PH · Vi phạm · .+ · ${hv}$`).test(b.title) && /^Phụ trách: \S/.test(b.body) && b.han?.slice(0, 10) === addDays(TODAY, -7), `Trao đổi với PH: ${JSON.stringify(b)}`);
    qh.quaHanChiNhanh(cn, TODAY);
    assert(chuong('tra_lai', tl0, head!) === 1 && chuong('bao_ph', bp, lead) === 1 && hang(`SELECT 1 FROM viec_theo_doi WHERE loai = 'tra_lai' AND ref_id = ? AND nguon = 'qua_han'`, tl0).length === 1, 'chạy lại không thêm');
    conn.prepare(`UPDATE vi_pham_tra_lai SET trang_thai = 'xong' WHERE id = ?`).run(tl0);
    qh.goQuaHanDaXong();
    assert(!hang(`SELECT 1 FROM viec_theo_doi WHERE loai = 'tra_lai' AND ref_id = ? AND nguon = 'qua_han'`, tl0).length, 'việc xong → gỡ');
  }));

  await checkAsync('QHC-4 · người viết Bàn giao đổi GV hết vai ở chi nhánh lớp → về GVCN lớp (người viết theo luật); GVCN cũng là GV cũ → không ai (QL)', () => thu(() => {
    const x = loadPrincipal(accounts.createAccount(P.admin, {
      email: `qhc.gv${accounts.EMAIL_SUFFIX}`, password: 'matkhau-qhc-gv', fullName: 'QHC GV NGHI', roles: [{ role: 'teacher', branches: ['CP'] }],
    }).userId as number);
    const bg = Number(conn.prepare(`INSERT INTO ban_giao_gv (class_id, nguoi_cu, nguoi_lam, hieu_luc, han, trang_thai, tao_luc, tao_boi) VALUES (?, ?, ?, ?, ?, 'mo', ?, ?)`)
      .run(lop, x.userId, x.userId, TODAY, addDays(TODAY, 3), new Date().toISOString(), P.admin.userId).lastInsertRowid);
    gv.donGiaoHetHieuLuc({ userId: x.userId }, P.admin.userId);
    assert(mot('SELECT nguoi_lam FROM ban_giao_gv WHERE id = ?', bg).nguoi_lam === gvcn.userId, `về GVCN: ${JSON.stringify(mot('SELECT nguoi_lam FROM ban_giao_gv WHERE id = ?', bg))}`);
    assert(mot(`SELECT 1 FROM viec_giao_lan WHERE loai = 'ban_giao_gv' AND ref_id = ? AND truong = 'phu_trach' AND cu = ? AND moi = ?`, bg, String(x.userId), String(gvcn.userId)), 'ghi lịch sử đổi người');
  }));

  await checkAsync('QHC-5 · SOS: hạn việc con = Chủ nhật tối thiểu 4 ngày, họp Chủ nhật tuần sau (N479; trước N91 giữ +5); Meeting CX không là việc "Xác nhận" GVCN; Kết quả meeting xong → dòng xong, Hoàn tác → chờ', () => thu(() => {
    assert(d.hanPhoiHop('cx_meeting_student', '2026-09-10T03:00:00.000Z') === '2026-09-20' && d.hanPhoiHop('talk_student', '2026-09-10T03:00:00.000Z') === '2026-09-14'
      && d.hanPhoiHop('cx_meeting_student', '2026-09-10T03:00:00.000Z', null, null, true) === '2026-09-15', 'hạn SOS');
    const x = mot(`SELECT x.id, x.student_id, mp.id AS kq FROM sos_coordination_actions x JOIN meeting_phan mp ON mp.phoi_hop_id = x.id AND mp.phan = 'ket_qua' AND mp.trang_thai = 'mo'
        WHERE x.status = 'pending' AND x.kind IN ('cx_meeting_student', 'cx_meeting_family') ORDER BY x.id LIMIT 1`);
    if (!x) { console.log('      (bỏ qua phần Meeting: bộ demo không có Meeting CX đang chờ)'); return; }
    const lopEm = mot(`SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'active' ORDER BY id DESC LIMIT 1`, x.student_id)?.class_id;
    assert(!lopEm || !phoiHop.dongPhoiHopTheoViec([lopEm]).some((l: any) => d.laMeetingCx(l.kind)), 'Meeting CX không còn là dòng "Xác nhận" của GVCN');
    gv.xongPhanMeeting(P.admin, x.kq, { ketQua: 'Đã họp với gia đình, thống nhất kế hoạch học bù' });
    assert(mot('SELECT status FROM sos_coordination_actions WHERE id = ?', x.id).status === 'done', 'Kết quả meeting xong → dòng phối hợp xong');
    gv.moLaiPhanMeeting(P.admin, x.kq);
    assert(mot('SELECT status FROM sos_coordination_actions WHERE id = ?', x.id).status === 'pending', 'Hoàn tác → dòng về chờ');
    /* Rà #2505 (4), N312 ①: họp đã huỷ từ trước (dòng "Đã bỏ · Huỷ họp") — khôi phục họp → về chờ. */
    hopDaHuy(conn, x.kq, P.admin.userId, 'Gia đình bận, không họp được');
    xoaNho();
    const lot = mot('SELECT attempt_id AS a FROM sos_coordination_actions WHERE id = ?', x.id).a, cau = phoiHop.moTaSosTuDong([lot]).get(lot) as string;
    assert(cau.includes('**TVV:** báo PH điểm của HV và những gì đang hỗ trợ.') && !/\*\*(GĐCN\/CX|CVXL):/.test(cau), `huỷ họp: Mô tả còn dòng TVV, hết dòng họp:\n${cau}`);
    gv.khoiPhucHop(P.admin, x.kq);
    assert(mot('SELECT status FROM sos_coordination_actions WHERE id = ?', x.id).status === 'pending', 'khôi phục họp → dòng về chờ');
  }));

  await checkAsync('QHC-6 · KQ thi thật: hạn = ngày thi + 13 (14 ngày tính cả ngày thi); migrate một lần: việc đã quá hạn mới → hạn từ hôm nay; chạy lại không đổi', () => thu(() => {
    const ds = tt.loTrinhChoKetQuaThi(TODAY) as any[];
    const c = ds.find((x) => x.s.ngayThi);
    if (!c) { console.log('      (bỏ qua: bộ demo không có lộ trình chờ KQ thi thật)'); return; }
    const it = (tt.viecThiThat(P.admin, { today: TODAY, tatCa: true, branchId: null }) as any[]).find((x) => x.cycleId === c.c.id);
    const coTay = mot('SELECT han_chon FROM viec_thi_that WHERE id = ?', c.c.id)?.han_chon;
    assert(it && it.due === (coTay ?? d.hanTheoNgay(c.s.ngayThi, 14)), `hạn: ${it?.due} · ngày thi ${c.s.ngayThi}`);
    conn.prepare('DELETE FROM demo_config WHERE key = ?').run(d.KHOA_QUA_HAN_CHUNG);
    const ghi: string[] = []; migratePrQuaHanChung(conn, ghi);
    const quaHan = d.hanTheoNgay(c.s.ngayThi, 14) < TODAY && !coTay;
    assert(!quaHan || mot('SELECT han_chon FROM viec_thi_that WHERE id = ?', c.c.id).han_chon === d.hanTheoNgay(TODAY, 14), `migrate: ${ghi.join(' | ')}`);
    const ghi2: string[] = []; migratePrQuaHanChung(conn, ghi2);
    assert(!ghi2.length, 'chạy lại không đổi');
  }));

  await checkAsync('QHC-7 · N295 ③ (thay N203): Trao đổi với PH quá hạn bao lâu vẫn hiện ở Công việc, không tự đóng', () => thu(() => {
    const sid = moiEm(); const { bp } = xuLy(sid);
    conn.prepare('UPDATE viec_bao_ph SET han = ? WHERE id = ?').run(addDays(TODAY, -40), bp);
    xoaNho();
    const it = ((myWork(tvv, {}) as any).items as any[]).find((x) => x.key === `bao-ph:${bp}`);
    assert(it?.urgency === 'overdue', `40 ngày: ${JSON.stringify(it)}`);
    conn.prepare('UPDATE viec_bao_ph SET han = ? WHERE id = ?').run(addDays(TODAY, -30), bp);
    xoaNho();
    const it30 = ((myWork(tvv, {}) as any).items as any[]).find((x) => x.key === `bao-ph:${bp}`);
    assert(it30 && it30.urgency === 'overdue', `30 ngày: ${JSON.stringify(it30)}`);
  }));
  await checkAsync('QHC-8 · Khai bậc HV cũ có hạn 7 ngày tính cả ngày tạo hồ sơ (DB mới: không mốc lên bản); việc của GVCN lớp em', () => thu(() => {
    xoaNho();
    const it = ((myWork(gvcn, {}) as any).items as any[]).find((x) => x.group === 'khai_bac');
    if (!it) { console.log('      (bỏ qua: bộ demo không có việc Khai bậc của GVCN)'); return; }
    const tao = (hang(`SELECT substr(created_at, 1, 10) AS t FROM students WHERE id IN (SELECT value FROM json_each(?))`, JSON.stringify(it.emIds)) as any[]).map((r) => d.hanTheoNgay(r.t, 7)).sort()[0];
    assert(it.due === tao && it.ownerId === gvcn.userId && (it.due < TODAY ? it.urgency === 'overdue' : true), `khai bậc: ${JSON.stringify({ due: it.due, tao, owner: it.ownerId })}`);
    /* Rà #2505 (5): sổ ghi Khai bậc THEO EM (hạn từng em), không theo lớp. */
    ghiSoViecChiNhanh(cn);
    const so = hang(`SELECT hoc_vien, han FROM nghia_vu WHERE loai = 'viec' AND kieu = 'khai_bac' AND khoa LIKE 'viec:khai_bac_em:%' AND hoc_vien IN (SELECT value FROM json_each(?))`, JSON.stringify(it.emIds));
    assert(so.length === it.emIds.length && !hang(`SELECT 1 FROM nghia_vu WHERE khoa LIKE 'viec:khai_bac:%' AND xong_luc IS NULL AND khong_tinh IS NULL`).length, `sổ theo em: ${JSON.stringify(so)}`);
  }));
}
