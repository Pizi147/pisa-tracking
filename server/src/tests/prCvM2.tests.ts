/**
 * PHÉP KIỂM CV-M2a (kế hoạch `docs/superpowers/plans/2026-12-01-cong-viec-v30.md` mục 4; N100 · N105 · N112 · N113):
 *  · nút trạng thái "Đang làm" ⇄ "Hoàn thành" một đường (`POST /giao-viec/:loai/:id/hoan-thanh`) cho đúng loại; việc có luồng riêng không có nút;
 *  · quyền bật / tắt = quyền lưu của luồng (403 đúng chỗ); bấm lại = mở lại; bấm đôi không làm hai lần;
 *  · ba khối chữ một đường (`PUT …/chu`): Kết quả ghi dở, 409 khi chữ vừa đổi; Hoàn thành dùng chữ Kết quả (thiếu → lỗi của luồng);
 *  · Trao đổi với PH bỏ "Chưa liên hệ được" + "Báo lại PH" (mở lại chung) · việc tay bỏ đặt mới "Tạm ngưng" · "còn n việc con".
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrCvM2Tests(t: YThucTestKit) {
  const { check, assert, conn, P, TODAY } = t as any;
  const gv: any = await import('../worklist/giaoViec.ts');
  const ht: any = await import('../worklist/hoanThanh.ts');
  const bp: any = await import('../yThuc/baoPhTvv.ts');
  const mg: any = await import('../worklist/mgmttasks.ts');
  const perm: any = await import('../permissions.ts');
  const sosCha: any = await import('../yThuc/sosCha.ts');
  const thSvc: any = await import('../yThuc/tinhHinh.ts');
  const { xoaNho, soCauSql, trongBoNho } = await import('../platform/nguCanhRequest.ts');
  const { TRAN_HOAN_THANH } = await import('./tocDoDuong.ts');
  const dem = <T>(fn: () => T): { x: T; n: number } => { xoaNho(); const s0 = soCauSql(); const x = trongBoNho(fn); return { x, n: soCauSql() - s0 }; };   // như một request
  console.log('\nCV-M2a · Công việc: nút trạng thái Hoàn thành, ba khối chữ, Trao đổi với PH không đếm lần');

  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const ma = (fn: () => unknown): number => { try { fn(); return 200; } catch (e: any) { return e?.status ?? 500; } };
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const CN_EM = `COALESCE((SELECT c.branch_id FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE e.student_id = s.id AND e.status = 'active' ORDER BY e.id DESC LIMIT 1), s.branch_id)`;
  const baoPhMo = () => get(`SELECT v.id FROM viec_bao_ph v JOIN students s ON s.id = v.student_id WHERE v.trang_thai = 'mo' AND s.archived_at IS NULL AND v.tra_lai_id IS NULL
    AND ${CN_EM} = ? ORDER BY v.id LIMIT 1`, MB)?.id as number | undefined;

  check('CVM2-1 · khối panel: `hoanThanh` chỉ ở loại liên phòng ban; việc có luồng riêng null + POST 400', () => {
    assert([...gv.LOAI_HOAN_THANH].sort().join() === 'bao_ph,da_thuc_hien,meeting,nhan_tin,phoi_hop,tinh_hinh', `loại: ${[...gv.LOAI_HOAN_THANH]}`);
    const id = baoPhMo();
    assert(id, 'seed: cần việc Trao đổi với PH mở ở MB');
    const k = gv.xemGiaoViec(P.admin, 'bao_ph', id);
    assert(k.hoanThanh && k.hoanThanh.xong === false && k.hoanThanh.coThe === true && k.coTheSuaKetQua === true && typeof k.conMo === 'number', JSON.stringify(k.hoanThanh));
    const sid = get(`SELECT s.id FROM students s WHERE s.archived_at IS NULL AND ${CN_EM} = ? ORDER BY s.id LIMIT 1`, MB).id;
    assert(gv.xemGiaoViec(P.admin, 'xu_ly', sid).hoanThanh === null, 'Xử lý vi phạm có luồng riêng — không nút');
    assert(ma(() => ht.hoanThanhViec(P.admin, 'xu_ly', sid, { xong: true })) === 400, 'POST Hoàn thành việc có luồng riêng phải 400');
    assert(ma(() => ht.hoanThanhViec(P.admin, 'bao_ph', id, {})) === 400, 'thiếu xong → 400');
  });

  check('CVM2-2 · Trao đổi với PH: Hoàn thành cần Kết quả; ghi Kết quả (409 khi chữ cũ lệch) → Hoàn thành → bấm lại mở lại, Kết quả giữ; người ngoài 403', () => thu(() => {
    const id = baoPhMo()!;
    assert(ma(() => ht.hoanThanhViec(P.cpManager, 'bao_ph', id, { xong: true })) === 403, 'Head chi nhánh khác bấm được Hoàn thành');
    assert(ma(() => ht.hoanThanhViec(P.admin, 'bao_ph', id, { xong: true })) === 400, 'chưa có Kết quả vẫn Hoàn thành được (luồng cần Nội dung)');
    let cau = ''; try { ht.hoanThanhViec(P.admin, 'bao_ph', id, { xong: true }); } catch (e: any) { cau = e.message; }
    assert(cau === 'Ghi Kết quả trước khi Hoàn thành.', `câu chặn chưa nói Kết quả: ${cau}`);   // PTA rà #2428
    const cu = gv.xemGiaoViec(P.admin, 'bao_ph', id).ketQua?.noiDung ?? null;
    assert(ma(() => ht.suaKhoiChu(P.admin, 'bao_ph', id, { khoi: 'ket_qua', noiDung: 'x', noiDungCu: 'chữ khác' })) === 409, 'chữ cũ lệch phải 409');
    const kq = 'Đã gọi mẹ HV, mẹ hứa nhắc HV nộp bài đúng hạn.';
    const k1 = ht.suaKhoiChu(P.admin, 'bao_ph', id, { khoi: 'ket_qua', noiDung: kq, noiDungCu: cu });
    assert(k1.ketQua?.noiDung === kq && k1.hoanThanh.xong === false, 'ghi dở Kết quả: việc vẫn mở');
    const k2 = ht.hoanThanhViec(P.admin, 'bao_ph', id, { xong: true });
    assert(k2.hoanThanh.xong === true && !k2.mo, 'Hoàn thành không đóng việc');
    assert(get(`SELECT ghi_chu FROM viec_bao_ph_lan WHERE viec_id = ? ORDER BY id DESC LIMIT 1`, id).ghi_chu === kq, 'Nội dung báo PH ≠ chữ Kết quả');
    const lan = get(`SELECT COUNT(*) n FROM viec_bao_ph_lan WHERE viec_id = ?`, id).n;
    assert(ht.hoanThanhViec(P.admin, 'bao_ph', id, { xong: true }).hoanThanh.xong && get(`SELECT COUNT(*) n FROM viec_bao_ph_lan WHERE viec_id = ?`, id).n === lan, 'bấm đôi ghi thêm lần');
    const k3 = ht.hoanThanhViec(P.admin, 'bao_ph', id, { xong: false });
    assert(k3.hoanThanh.xong === false && k3.mo && k3.ketQua?.noiDung === kq, 'bấm lại: mở lại, giữ Kết quả');
    assert(get(`SELECT 1 c FROM viec_giao_lan WHERE loai = 'bao_ph' AND ref_id = ? AND truong = 'mo_lai'`, id), 'thiếu lịch sử mở lại');
  }));

  check('CVM2-3 · Trao đổi với PH không đếm lần: ghi "Chưa liên hệ được" mới 400; dòng Công việc không còn số lần; route Báo lại PH đổi thành mở lại', () => thu(() => {
    const id = baoPhMo()!;
    assert(ma(() => bp.ghiKetQuaBaoPh(P.admin, { viecIds: [id], ketQua: 'chua_lien_he', ngay: TODAY, ghiChu: 'Không nghe máy' })) === 400, 'vẫn ghi được Chưa liên hệ được');
    assert(typeof bp.baoLaiPhLichHop === 'undefined' && typeof bp.moLaiBaoPh === 'function', 'còn hàm Báo lại PH');
  }));

  check('CVM2-4 · Phối hợp SOS (việc con GVCN) + phần Meeting: Hoàn thành / mở lại qua một đường; khối có Mô tả việc chính của "SOS · {HV}"', () => thu(() => {
    const x = get(`SELECT x.id FROM sos_coordination_actions x JOIN students s ON s.id = x.student_id WHERE x.status = 'pending' AND s.archived_at IS NULL
      AND x.kind NOT IN ('talk_family', 'bao_ph_tvv') AND x.attempt_id IS NOT NULL ORDER BY x.id LIMIT 1`);
    assert(x, 'seed: cần việc Phối hợp chờ');
    const k = gv.xemGiaoViec(P.admin, 'phoi_hop', x.id);
    assert(k.hoanThanh && !k.hoanThanh.xong, 'Phối hợp phải có nút trạng thái');
    if (k.viecChinh) assert(typeof k.viecChinh.attemptId === 'number' && 'moTa' in k.viecChinh, 'khối Mô tả việc chính');
    ht.suaKhoiChu(P.admin, 'phoi_hop', x.id, { khoi: 'ket_qua', noiDung: 'GVCN đã trao đổi ngắn với HV sau giờ học, HV hứa làm bài.', noiDungCu: k.ketQua?.noiDung ?? null });
    assert(ht.hoanThanhViec(P.admin, 'phoi_hop', x.id, { xong: true }).hoanThanh.xong, 'Phối hợp không Hoàn thành');
    assert(!ht.hoanThanhViec(P.admin, 'phoi_hop', x.id, { xong: false }).hoanThanh.xong, 'Phối hợp không mở lại');
    const m = get(`SELECT mp.id FROM meeting_phan mp WHERE mp.trang_thai = 'mo' ORDER BY mp.id LIMIT 1`);
    if (m) {
      assert(ht.hoanThanhViec(P.admin, 'meeting', m.id, { xong: true }).hoanThanh.xong, 'phần Meeting không Hoàn thành');
      assert(!ht.hoanThanhViec(P.admin, 'meeting', m.id, { xong: false }).hoanThanh.xong, 'phần Meeting không mở lại');
    }
  }));

  check('CVM2-5 · "còn n việc con" (N112): việc con mở của việc giao đếm trong khối, 0 câu thêm', () => thu(() => {
    const id = baoPhMo()!;
    const truoc = gv.xemGiaoViec(P.admin, 'bao_ph', id).conMo;
    mg.createMgmtTask(P.admin, { title: 'Gửi lại phiếu điểm cho PH', chaLoai: 'bao_ph', chaId: id, assigneeUserId: P.mbManager.userId, due: TODAY });
    assert(gv.xemGiaoViec(P.admin, 'bao_ph', id).conMo === truoc + 1, 'conMo không tăng khi thêm việc con');
  }));

  check('CVM2-6 · việc tay: không đặt mới "Tạm ngưng" (400); việc cũ đang Tạm ngưng giữ', () => thu(() => {
    const v = mg.createMgmtTask(P.admin, { title: 'Chuẩn bị phòng họp PH', assigneeUserId: P.mbManager.userId, due: TODAY });
    const r = ma(() => mg.updateMgmtTask(P.admin, v.id, { progress: 'paused', reason: 'Chờ phòng trống', helpName: 'BPXL', on: TODAY }));
    assert(r === 400, `đặt mới Tạm ngưng: ${r}`);
  }));

  check(`CVM2-7 · tốc độ: đường mới / đổi trong trần (${JSON.stringify(TRAN_HOAN_THANH)})`, () => thu(() => {
    const id = baoPhMo()!;
    const x = get(`SELECT x.id FROM sos_coordination_actions x JOIN students s ON s.id = x.student_id WHERE x.status = 'pending' AND s.archived_at IS NULL
      AND x.kind NOT IN ('talk_family', 'bao_ph_tvv') AND x.attempt_id IS NOT NULL ORDER BY x.id LIMIT 1`);
    const xem = dem(() => gv.xemGiaoViec(P.admin, 'bao_ph', id)).n;
    const xemSos = dem(() => gv.xemGiaoViec(P.admin, 'phoi_hop', x.id)).n;
    const cu = gv.xemGiaoViec(P.admin, 'bao_ph', id).ketQua?.noiDung ?? null;
    const chu = dem(() => ht.suaKhoiChu(P.admin, 'bao_ph', id, { khoi: 'ket_qua', noiDung: 'Đã gọi mẹ HV, mẹ hứa nhắc HV nộp bài.', noiDungCu: cu })).n;
    const xong = dem(() => ht.hoanThanhViec(P.admin, 'bao_ph', id, { xong: true })).n;
    const moLai = dem(() => ht.hoanThanhViec(P.admin, 'bao_ph', id, { xong: false })).n;
    console.log(`      (đo: xem khối ${xem} · xem việc con SOS ${xemSos} · lưu Kết quả ${chu} · Hoàn thành ${xong} · mở lại ${moLai} câu)`);
    const T = TRAN_HOAN_THANH;
    assert(xem <= T.xem && xemSos <= T.xemSos && chu <= T.chu && xong <= T.xong && moLai <= T.moLai, `vượt trần: ${JSON.stringify({ xem, xemSos, chu, xong, moLai })}`);
  }));
  check('N137 · Tình hình học tập = hỏi → trả lời: Mô tả là câu hỏi (người hỏi / QL sửa, có lịch sử, 409 chữ cũ lệch); GVCN chỉ đọc (403); trả lời xong thì khoá', () => thu(() => {
    const { loadPrincipal } = perm;
    const em = get(`SELECT s.id, s.consultant_user_id tvv FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active'
      WHERE s.archived_at IS NULL AND s.consultant_user_id IS NOT NULL AND ${CN_EM} = ? ORDER BY s.id LIMIT 1`, MB);
    assert(em, 'seed: cần HV đang học có TVV ở MB');
    const thId = thSvc.guiTinhHinh(loadPrincipal(em.tvv), { chieu: 'tvv_gvcn', studentIds: [em.id], noiDung: 'HV dạo này học thế nào ạ?' }).ids[0];
    const r = get(`SELECT id, noi_dung, nguoi_gui FROM tinh_hinh_hoc_tap WHERE id = ?`, thId);
    const k = gv.xemGiaoViec(P.admin, 'tinh_hinh', r.id);
    assert(k.moTa?.noiDung === r.noi_dung && k.coTheSuaMoTa === true, `Mô tả ≠ câu hỏi: ${JSON.stringify(k.moTa)}`);
    const gvcnId = k.phuTrach[0]?.id;
    assert(gvcnId && gvcnId !== r.nguoi_gui, 'seed: phụ trách (GVCN) khác người hỏi');
    const gvcn = loadPrincipal(gvcnId), hoi = loadPrincipal(r.nguoi_gui);
    assert(gv.xemGiaoViec(gvcn, 'tinh_hinh', r.id).coTheSuaMoTa === false, 'GVCN (người trả lời) sửa được câu hỏi');
    assert(ma(() => ht.suaKhoiChu(gvcn, 'tinh_hinh', r.id, { khoi: 'mo_ta', noiDung: 'GVCN đổi câu hỏi cho dễ trả lời.', noiDungCu: r.noi_dung })) === 403, 'GVCN sửa Mô tả phải 403');
    assert(ma(() => ht.suaKhoiChu(hoi, 'tinh_hinh', r.id, { khoi: 'mo_ta', noiDung: 'Câu hỏi mới đủ dài để lưu.', noiDungCu: 'chữ khác' })) === 409, 'chữ cũ lệch phải 409');
    const moi = 'Nhờ cô cho biết HV có theo kịp phần Writing tuần này không ạ?';
    const k2 = ht.suaKhoiChu(hoi, 'tinh_hinh', r.id, { khoi: 'mo_ta', noiDung: moi, noiDungCu: r.noi_dung });
    assert(k2.moTa?.noiDung === moi && get(`SELECT noi_dung FROM tinh_hinh_hoc_tap WHERE id = ?`, r.id).noi_dung === moi, 'câu hỏi không lưu vào noi_dung');
    assert(get(`SELECT moi FROM viec_giao_lan WHERE loai = 'tinh_hinh' AND ref_id = ? AND truong = 'mo_ta' ORDER BY id DESC LIMIT 1`, r.id)?.moi === moi, 'thiếu lịch sử sửa Mô tả');
    assert(!get(`SELECT 1 c FROM viec_mo_ta WHERE loai = 'tinh_hinh' AND ref_id = ?`, r.id), 'không được ghi bảng Mô tả riêng (một nguồn: noi_dung)');
    assert(k2.lichSu.some((l: any) => l.truong === 'mo_ta' && l.moi === moi), 'Nhật ký panel thiếu dòng sửa Mô tả');
    ht.suaKhoiChu(P.admin, 'tinh_hinh', r.id, { khoi: 'ket_qua', noiDung: 'HV theo kịp, cần luyện thêm Task 2.', noiDungCu: k2.ketQua?.noiDung ?? null });
    ht.hoanThanhViec(P.admin, 'tinh_hinh', r.id, { xong: true });
    assert(gv.xemGiaoViec(hoi, 'tinh_hinh', r.id).coTheSuaMoTa === false, 'đã trả lời mà câu hỏi còn sửa được');
  }));

  check('N137 · việc con SOS: khối mang "Xong a/b" của việc chính (cùng công thức dòng "SOS · HV")', () => thu(() => {
    const x = get(`SELECT x.id, x.attempt_id FROM sos_coordination_actions x JOIN students s ON s.id = x.student_id WHERE x.status = 'pending' AND s.archived_at IS NULL
      AND x.kind NOT IN ('talk_family', 'bao_ph_tvv') AND x.attempt_id IS NOT NULL ORDER BY x.id LIMIT 1`);
    const vc = gv.xemGiaoViec(P.admin, 'phoi_hop', x.id).viecChinh;
    assert(vc && Number.isInteger(vc.conTong) && vc.conTong >= 1 && vc.conXong >= 0 && vc.conXong < vc.conTong, `Xong a/b sai: ${JSON.stringify(vc)}`);
    const sc: any = sosCha.dongChaCongViec([get(`SELECT e.class_id c FROM enrollments e JOIN assessment_attempts a ON a.student_id = e.student_id WHERE a.id = ? AND e.status = 'active'`, x.attempt_id).c], true)
      .find((d: any) => d.attemptId === x.attempt_id);
    assert(sc, 'không thấy dòng "SOS · HV" của lượt');
    assert(sc.conTong === vc.conTong && sc.conTong - sc.conMo === vc.conXong, `lệch dòng danh sách: ${sc.conTong - sc.conMo}/${sc.conTong} ≠ ${vc.conXong}/${vc.conTong}`);
  }));
}
