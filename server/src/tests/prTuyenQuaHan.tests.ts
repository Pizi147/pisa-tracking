/**
 * PHÉP KIỂM TUYẾN QUÁ HẠN · PR-A (N125, chủ SP 02/12 — spec `docs/superpowers/specs/2026-12-02-tuyen-qua-han-design.md` mục 10 phần A), gọi thẳng hàm máy chủ:
 *  TQH-1 trả lại lẻ: giữ nguyên / gửi lại / xoá / rút → hạn Trao đổi với PH = muộn hơn (cũ, chốt + 3) · người đặt hạn thắng
 *  TQH-2 im lặng tới mốc (hạn + 2) → máy rút `tu_rut`: vi phạm không tính (`chi_nhac`, `rut_luc`), rời lần xử lý, bậc lần giữ, Tuyến ghi "Máy rút"
 *  TQH-3 rút hết → lần `huy` (không tính bậc), Trao đổi với PH đóng băng → ngày 3 → Thùng rác `xu_ly` → khôi phục (vi phạm không tự về)
 *  TQH-4 trả lại cả lần: im lặng → máy thu hồi (vi phạm "Chưa xử lý", không thẻ Head); có lần sau → chuông bậc cũ → mới
 *  TQH-5 GVCN Thu hồi = áp ngay + Hoàn tác 60 giây · thẻ chờ cũ áp theo GVCN
 *  TQH-6 migrate một lần: trả lại đã quá mốc lúc lên bản → hạn mới từ hôm nay; chạy lại không đổi
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrTuyenQuaHanTests(t: YThucTestKit) {
  const { checkAsync, assert, conn, TODAY, P, classId, addDays } = t as any;
  console.log('\nTQH · tuyến quá hạn PR-A: trả lại = việc con · máy rút / thu hồi · huỷ · Thùng rác xu_ly · thu hồi không duyệt · migrate');

  const intake: any = await import('../classes/intake.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const tl: any = await import('../yThuc/traLai.ts');
  const tqh: any = await import('../yThuc/tuyenQuaHan.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const rac: any = await import('../platform/khoiPhucRac.ts');
  const { trangThaiYThuc } = await import('../yThuc/trangThai.ts');
  const { taoYeuCau } = await import('../duyet/yeuCau.ts');
  const { migratePrTuyenQuaHan } = await import('../migrate/prTuyenQuaHan.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { hanTheoNgay, KHOA_TRA_LAI_MOC } = await import('../../../shared/domain/index.ts');
  const hang = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const thu = async (fn: () => Promise<void> | void) => { try { xoaNho(); await fn(); } finally { xoaNho(); } };
  const gvbm = P.w1Teacher; const gvcn = P.coreTeacher; const ql = P.mbManager;
  const lop = classId('MB FT 101');
  const cn = mot('SELECT branch_id FROM classes WHERE id = ?', lop).branch_id as number;
  const tvv = loadPrincipal(accounts.createAccount(P.admin, {
    email: `tqh.tvv${accounts.EMAIL_SUFFIX}`, password: 'matkhau-tqh-tvv', fullName: 'TQH TVV', roles: [{ role: 'consultant', branches: ['MB'] }],
  }).userId as number);
  let dem = 0;
  const moiEm = (): number => {
    const ten = `TQH HV ${++dem}-${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `tqh-${ten}` } as any);
    const st = mot('SELECT id FROM students WHERE full_name = ?', ten);
    boLichTuTao(conn, mot("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", st.id).id);
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv.userId, st.id);
    return st.id as number;
  };
  const viPham = (sid: number, ngay = -1) => viol.recordViolation(gvbm, { studentId: sid, category: 'conduct', ten: 'Nói chuyện riêng trong giờ', occurredOn: addDays(TODAY, ngay) }).violation.id as number;
  const xuLy = (sid: number, n = 1) => {
    const vids = Array.from({ length: n }, (_, i) => viPham(sid, -1 - i));
    const m = xu.xacNhanXuLy(gvcn, sid, { violationIds: vids, performedOn: TODAY, performerName: null, note: 'Nhắc nhở HV sau giờ học, HV hứa sửa' });
    return { vids, mid: m.id as number, bp: mot('SELECT id FROM viec_bao_ph WHERE measure_id = ?', m.id).id as number };
  };
  const LY_DO = 'Ghi rõ HV nói chuyện vào lúc nào trong giờ';
  const tra = (body: Record<string, unknown>) => tl.traLai(tvv, { lyDo: LY_DO, ...body }).id as number;
  /** Lùi hạn trả lại về quá mốc tự rút (hạn + 2 < hôm nay). */
  const quaMoc = (id: number) => conn.prepare('UPDATE vi_pham_tra_lai SET han = ? WHERE id = ?').run(addDays(TODAY, -3), id);
  const bac = (sid: number) => { xoaNho(); return trangThaiYThuc([sid], TODAY).get(sid)!.bac; };
  const bp = (id: number) => mot('SELECT * FROM viec_bao_ph WHERE id = ?', id);
  const ba = hanTheoNgay(TODAY, 3);

  await checkAsync('TQH-1 · việc con chốt (giữ nguyên · rút) → hạn Trao đổi với PH = muộn hơn (cũ, hôm nay + 2); hạn cũ muộn hơn giữ; người đã tự đặt hạn giữ', () => thu(() => {
    const sid = moiEm(); const { vids, bp: b } = xuLy(sid, 3);
    conn.prepare('UPDATE viec_bao_ph SET han = ? WHERE id = ?').run(addDays(TODAY, -6), b);
    const a = tra({ violationId: vids[0] });
    assert(bp(b).tra_lai_id === a, 'Chờ GV sửa');
    tl.giuNguyenTraLai(gvbm, a, { traLoi: 'HV nói chuyện lúc thầy giảng bài 2' });
    assert(bp(b).tra_lai_id === null && bp(b).han_chon === ba, `giữ nguyên → hôm nay + 2: ${JSON.stringify(bp(b))}`);
    /* Hạn cũ muộn hơn → không rút ngắn. */
    conn.prepare('UPDATE viec_bao_ph SET han_chon = ? WHERE id = ?').run(addDays(TODAY, 9), b);
    const r = tra({ violationId: vids[1] });
    tl.rutTraLai(tvv, r);
    assert(bp(b).han_chon === addDays(TODAY, 9), `rút: hạn cũ muộn hơn giữ: ${bp(b).han_chon}`);
    /* Rút cũng hoãn hạn (spec 4.2, thay "rút giữ hạn cũ"). */
    conn.prepare('UPDATE viec_bao_ph SET han_chon = NULL WHERE id = ?').run(b);
    conn.prepare(`DELETE FROM viec_han_lan WHERE loai = 'bao_ph' AND viec_id = ?`).run(b);
    const r2 = tra({ violationId: vids[1] });
    tl.rutTraLai(tvv, r2);
    assert(bp(b).han_chon === ba, `rút → hôm nay + 2: ${bp(b).han_chon}`);
    /* Người tự đặt hạn (mac_dinh = 0) thắng. */
    conn.prepare('UPDATE viec_bao_ph SET han_chon = ? WHERE id = ?').run(addDays(TODAY, -1), b);
    conn.prepare(`INSERT INTO viec_han_lan (loai, viec_id, han_cu, han_moi, mac_dinh, boi, luc) VALUES ('bao_ph', ?, NULL, ?, 0, ?, ?)`).run(b, addDays(TODAY, -1), ql.userId, new Date().toISOString());
    const r3 = tra({ violationId: vids[2] });
    tl.giuNguyenTraLai(gvbm, r3, { traLoi: 'HV nói chuyện lúc thầy giảng bài 3' });
    assert(bp(b).han_chon === addDays(TODAY, -1), `hạn người đặt giữ: ${bp(b).han_chon}`);
  }));

  await checkAsync('TQH-2 · im lặng tới mốc → máy rút (tu_rut, người làm NULL): vi phạm không tính + rời lần, bậc giữ, Trao đổi với PH hoãn hạn, Tuyến "Máy rút"; chưa tới mốc thì không', () => thu(() => {
    const sid = moiEm(); const { vids, mid, bp: b } = xuLy(sid, 2);
    conn.prepare('UPDATE viec_bao_ph SET han = ? WHERE id = ?').run(addDays(TODAY, -6), b);
    const bac0 = bac(sid);
    const a = tra({ violationId: vids[0] });
    conn.prepare('UPDATE vi_pham_tra_lai SET han = ? WHERE id = ?').run(addDays(TODAY, -2), a);   // mốc = hôm nay: chưa qua
    tqh.tuyenQuaHanChiNhanh(cn, TODAY);
    assert(mot('SELECT trang_thai FROM vi_pham_tra_lai WHERE id = ?', a).trang_thai === 'mo', 'chưa qua mốc → còn mở');
    quaMoc(a);
    const kq = tqh.tuyenQuaHanChiNhanh(cn, TODAY);
    const r = mot('SELECT * FROM vi_pham_tra_lai WHERE id = ?', a);
    assert(kq.rut >= 1 && r.trang_thai === 'xong' && r.ket_qua === 'tu_rut' && r.xong_boi === null && r.rut_khoi_id === mid, `yêu cầu: ${JSON.stringify(r)}`);
    const v = mot('SELECT chi_nhac, rut_luc FROM violations WHERE id = ?', vids[0]);
    assert(v.chi_nhac === 1 && !!v.rut_luc, `vi phạm không tính: ${JSON.stringify(v)}`);
    assert(!mot('SELECT 1 FROM measure_violations WHERE violation_id = ?', vids[0]) && mot('SELECT status FROM discipline_measures WHERE id = ?', mid).status === 'done', 'rời lần, lần còn');
    assert(bac(sid) === bac0 && bac0 > 0, `bậc giữ: ${bac0} → ${bac(sid)}`);
    assert(bp(b).tra_lai_id === null && bp(b).han_chon === ba, `Trao đổi với PH: ${JSON.stringify(bp(b))}`);
    assert(viol.loadViolation(vids[0]).nhanTrangThai === 'Đã rút · GV không phản hồi', 'nhãn lịch sử');
    const tu = tuyen.tuyenTheoKhoa(ql, { loai: 'vi_pham', khoa: String(mid) });
    const st = tu.buoc.find((x: any) => x.khoa === `tl${a}`);
    assert(st && st.cha === 'bao_ph' && st.chiTiet === 'Máy rút · GV không phản hồi' && st.ten === 'GV sửa vi phạm', `Tuyến: ${JSON.stringify(st)}`);
    assert(hang('SELECT 1 FROM notifications WHERE dedup_key = ? AND user_id = ?', `tra-lai-kq:${a}`, tvv.userId).length === 1, 'TVV nhận tin');
    /* Chạy lại hàm đêm: không đổi gì. */
    const lai = tqh.tuyenQuaHanChiNhanh(cn, TODAY);
    assert(!hang('SELECT 1 FROM vi_pham_tra_lai WHERE id = ? AND trang_thai = ?', a, 'mo').length && lai.loi === 0, 'chạy lại');
  }));

  await checkAsync('TQH-3 · máy rút hết → lần huy (không tính bậc), Trao đổi với PH đóng băng → ngày 3 vào Thùng rác xu_ly → GVCN khôi phục: lần về, việc mở hạn + 2, vi phạm không tự về', () => thu(() => {
    const sid = moiEm(); const { vids, mid, bp: b } = xuLy(sid, 1);
    const a = tra({ violationId: vids[0] });
    quaMoc(a);
    tqh.tuyenQuaHanChiNhanh(cn, TODAY);
    const m = mot('SELECT status, updated_at FROM discipline_measures WHERE id = ?', mid);
    assert(m.status === 'huy' && bac(sid) === 0, `huỷ + bậc: ${JSON.stringify(m)} bậc ${bac(sid)}`);
    assert(bp(b).trang_thai === 'bo' && bp(b).bo_ly_do === 'system_huy', `đóng băng: ${JSON.stringify(bp(b))}`);
    assert(/huỷ/.test(xu.xemXuLy(gvcn, mid).statusLabel) && !xu.xemXuLy(gvcn, mid).coTheThuHoi, 'chỉ xem');
    tqh.tuyenQuaHanChiNhanh(cn, TODAY);
    assert(mot('SELECT status FROM discipline_measures WHERE id = ?', mid)?.status === 'huy', 'chưa đủ 3 ngày → còn');
    conn.prepare('UPDATE discipline_measures SET updated_at = ? WHERE id = ?').run(`${addDays(TODAY, -3)}T03:00:00.000Z`, mid);
    const kq = tqh.tuyenQuaHanChiNhanh(cn, TODAY);
    const muc = mot(`SELECT * FROM thung_rac WHERE loai = 'xu_ly' AND doi_tuong_id = ? ORDER BY id DESC LIMIT 1`, mid);
    assert(kq.rac >= 1 && muc && !mot('SELECT 1 FROM discipline_measures WHERE id = ?', mid) && !bp(b) && !!mot('SELECT 1 FROM vi_pham_tra_lai WHERE id = ?', a),
      `vào Thùng rác (trả lại của vi phạm ở lại): ${JSON.stringify(kq)}`);
    const k = rac.khoiPhucRac(gvcn, muc.id);
    assert(k.ghiChu && /không tự về/.test(k.ghiChu), 'ghi chú khôi phục');
    const m2 = mot('SELECT * FROM discipline_measures WHERE id = ?', k.doiTuongId);
    const b2 = mot('SELECT * FROM viec_bao_ph WHERE measure_id = ?', k.doiTuongId);
    assert(m2.status === 'done' && b2.trang_thai === 'mo' && b2.han_chon === ba, `khôi phục: ${JSON.stringify({ s: m2.status, b2 })}`);
    assert(!mot('SELECT 1 FROM measure_violations WHERE measure_id = ?', k.doiTuongId) && mot('SELECT chi_nhac FROM violations WHERE id = ?', vids[0]).chi_nhac === 1, 'vi phạm không tự về');
    assert(tqh.tuyenQuaHanChiNhanh(cn, TODAY).rac === 0 && mot('SELECT status FROM discipline_measures WHERE id = ?', k.doiTuongId).status === 'done', 'không huỷ lại lần đã khôi phục');
  }));

  await checkAsync('TQH-4 · trả lại cả lần im lặng → máy thu hồi (vi phạm Chưa xử lý, không thẻ Head); HV đã có lần sau → Head + GVCN một chuông bậc cũ → mới', () => thu(() => {
    const sid = moiEm(); const { vids, mid } = xuLy(sid, 1);
    const a = tra({ measureId: mid });
    const sau = xuLy(sid, 1);
    quaMoc(a);
    tqh.tuyenQuaHanChiNhanh(cn, TODAY);
    const r = mot('SELECT * FROM vi_pham_tra_lai WHERE id = ?', a);
    assert(mot('SELECT status FROM discipline_measures WHERE id = ?', mid).status === 'thu_hoi' && r.ket_qua === 'thu_hoi' && r.xong_boi === null, `máy thu hồi: ${JSON.stringify(r)}`);
    assert(!hang(`SELECT 1 FROM yeu_cau_duyet WHERE loai = 'thu_hoi_y_thuc' AND doi_tuong_id = ? AND trang_thai = 'cho'`, mid).length, 'không thẻ Head');
    xoaNho();
    assert(trangThaiYThuc([sid], TODAY).get(sid)!.viPham.get(vids[0])?.t !== 'da_xu_ly', 'vi phạm về Chưa xử lý');
    const chuong = hang('SELECT user_id, title FROM notifications WHERE dedup_key = ?', `bac-tinh-lai:${mid}`);
    assert(chuong.some((x) => x.user_id === gvcn.userId) && chuong.some((x) => x.user_id === ql.userId) && chuong.every((x) => / → /.test(x.title)), `chuông bậc: ${JSON.stringify(chuong)}`);
    assert(mot('SELECT status FROM discipline_measures WHERE id = ?', sau.mid).status === 'done', 'lần sau giữ nguyên');
  }));

  await checkAsync('TQH-5 · GVCN Thu hồi = áp ngay (thẻ đóng duyệt, không chờ Head) → Hoàn tác 60 giây về như cũ; thẻ "xin thu hồi" chờ từ trước → lượt quét áp theo GVCN', () => thu(() => {
    const sid = moiEm(); const { mid, bp: b } = xuLy(sid, 1);
    const v = xu.thuHoiXuLy(gvcn, mid, { lyDo: 'Ghi nhầm học viên' });
    assert(v.status === 'thu_hoi' && bp(b).trang_thai === 'bo', `áp ngay: ${v.status}`);
    const the = mot(`SELECT * FROM yeu_cau_duyet WHERE loai = 'thu_hoi_y_thuc' AND doi_tuong_id = ? ORDER BY id DESC LIMIT 1`, mid);
    assert(the.trang_thai === 'duyet' && the.nguoi_duyet === gvcn.userId, `thẻ lịch sử: ${JSON.stringify(the)}`);
    let loi = ''; try { xu.hoanTacThuHoi(ql, mid); } catch (e: any) { loi = e.message; }
    assert(/Hoàn tác/.test(loi), 'người khác không Hoàn tác');
    const h = xu.hoanTacThuHoi(gvcn, mid);
    assert(h.status === 'done' && bp(b).trang_thai === 'mo' && !mot('SELECT 1 FROM yeu_cau_duyet WHERE id = ?', the.id), 'Hoàn tác');
    conn.prepare('UPDATE discipline_measures SET updated_at = ? WHERE id = ?').run('2000-01-01T00:00:00.000Z', mid);
    xu.thuHoiXuLy(gvcn, mid, { lyDo: 'Ghi nhầm học viên lần 2' });
    conn.prepare('UPDATE discipline_measures SET updated_at = ? WHERE id = ?').run('2000-01-01T00:00:00.000Z', mid);
    loi = ''; try { xu.hoanTacThuHoi(gvcn, mid); } catch (e: any) { loi = e.message; }
    assert(/Quá thời gian/.test(loi), 'quá 60 giây');
    /* Thẻ chờ cũ (trước N125). */
    const sid2 = moiEm(); const x2 = xuLy(sid2, 1);
    taoYeuCau(conn, { loai: 'thu_hoi_y_thuc', doiTuongLoai: 'discipline_measure', doiTuongId: x2.mid, hocVienId: sid2, lopId: lop, nguoiXin: gvcn.userId, lyDo: 'Xin thu hồi từ trước', khongBao: true,
      duLieu: {} } as any);
    /* Thẻ gửi TRƯỚC mốc lên bản (khoá KHOA_TRA_LAI_MOC = lúc lên bản; DB mới = '' không thẻ cũ). */
    const mocCu = mot('SELECT value FROM demo_config WHERE key = ?', KHOA_TRA_LAI_MOC)?.value;
    conn.prepare('UPDATE demo_config SET value = ? WHERE key = ?').run('2999-01-01', KHOA_TRA_LAI_MOC);
    try { xu.quetYThucHetHan(conn, TODAY); } finally { conn.prepare('UPDATE demo_config SET value = ? WHERE key = ?').run(mocCu ?? '', KHOA_TRA_LAI_MOC); }
    const t2 = mot(`SELECT trang_thai FROM yeu_cau_duyet WHERE loai = 'thu_hoi_y_thuc' AND doi_tuong_id = ? ORDER BY id DESC LIMIT 1`, x2.mid);
    assert(mot('SELECT status FROM discipline_measures WHERE id = ?', x2.mid).status === 'thu_hoi' && t2.trang_thai === 'tu_dong', `thẻ cũ áp: ${JSON.stringify(t2)}`);
  }));

  await checkAsync('TQH-6 · migrate một lần: trả lại đang mở đã quá mốc → hạn mới hôm nay + 2 (viec_han_lan); chưa quá mốc giữ; chạy lại không đổi', () => thu(() => {
    const sid = moiEm(); const { vids } = xuLy(sid, 2);
    const a = tra({ violationId: vids[0] }); const c = tra({ violationId: vids[1] });
    quaMoc(a);
    conn.prepare('DELETE FROM demo_config WHERE key = ?').run(KHOA_TRA_LAI_MOC);
    const ghi: string[] = [];
    migratePrTuyenQuaHan(conn, ghi);
    assert(mot('SELECT han_chon FROM vi_pham_tra_lai WHERE id = ?', a).han_chon === ba && mot('SELECT han_chon FROM vi_pham_tra_lai WHERE id = ?', c).han_chon === null, `migrate: ${ghi.join(' | ')}`);
    assert(mot(`SELECT han_moi FROM viec_han_lan WHERE loai = 'tra_lai' AND viec_id = ?`, a)?.han_moi === ba, 'lịch sử hạn');
    quaMoc(c);
    const ghi2: string[] = [];
    migratePrTuyenQuaHan(conn, ghi2);
    assert(!ghi2.length && mot('SELECT han_chon FROM vi_pham_tra_lai WHERE id = ?', c).han_chon === null, 'chạy lại không đổi (khoá)');
  }));
}
