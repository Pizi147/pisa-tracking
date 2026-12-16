/**
 * PHÉP KIỂM TUYEN-0 (N72 ①–④, chủ SP 26/11 — đặc tả `docs/superpowers/specs/2026-11-26-tuyen-cong-viec-yt-phoi-hop/thiet-ke.md` mục 4.5, 7):
 *  · mỗi loại tuyến một ca: vi phạm mặc định / khác mặc định / thu hồi / trả lại · Phối hợp có / không bước TVV · Meeting hai phần, Kết quả meeting cuối,
 *    em SOS 3 chỉ một Trao đổi với PH · Tình hình hai chiều · sửa cấp bậc.
 *  · C1 theo dõi theo tuyến (người làm bước giữa theo dõi, người làm bước cuối không, người giữ bước đang ở không) · Bỏ theo dõi / theo dõi lại.
 *  · C2 bước chưa tới lượt không thành việc / số / chuông · C3 BPXL thấy khung, không nhận `noiDung` · em Lưu trữ chỉ xem · trần câu (`TRAN_TUYEN`).
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrTuyen0Tests(t: YThucTestKit) {
  const { checkAsync, assert, conn, TODAY, P, classId, addDays } = t as any;
  console.log('\nTUYEN-0 · tuyến việc Ý thức & Phối hợp: dựng tuyến · bước tương lai · quyền nội dung · theo dõi theo tuyến');

  const intake: any = await import('../classes/intake.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const bp: any = await import('../yThuc/baoPhTvv.ts');
  const ph: any = await import('../yThuc/phoiHop.ts');
  const th: any = await import('../yThuc/tinhHinh.ts');
  const tl: any = await import('../yThuc/traLai.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const tu: any = await import('../yThuc/tuyen.ts');
  const att: any = await import('../platform/attachments.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const { xoaNho, soCauSql, soDongSql, chayTrongRequest } = await import('../platform/nguCanhRequest.ts') as any;
  const { LUOT_SAU_THI_SQL } = await import('../students/tamDung.ts');
  const { TRAN_TUYEN, TRAN_L61 } = await import('./tocDoDuong.ts');
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  /* Tệp ĐỘC LẬP: bản chép DB gốc riêng — mỗi phép một em mới, không cần ROLLBACK. */
  const thu = async (fn: () => void | Promise<void>) => { try { await fn(); } finally { xoaNho(); } };
  const ma = (fn: () => unknown) => { try { fn(); return 200; } catch (e: any) { return e.status ?? 500; } };
  const gvbm = P.w1Teacher; const gvcn = P.coreTeacher; const ql = P.mbManager;
  const lop = classId('MB FT 101');
  let soTk = 0;
  const taiKhoan = (ten: string, role: string, cn = 'MB') => loadPrincipal(accounts.createAccount(P.admin, {
    email: `tuyen0.${ten}.${++soTk}${accounts.EMAIL_SUFFIX}`, password: `matkhau-tuyen0-${ten}`, fullName: `TUYEN0 ${ten.toUpperCase()}`, roles: [{ role, branches: [cn] }],
  }).userId as number);
  const tvv = taiKhoan('tvv', 'consultant'); const bpxl = taiKhoan('bpxl', 'scheduler');
  let dem = 0;
  const moiEm = (): number => {
    const ten = `TUYEN0 HV ${++dem}-${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `tuyen0-${ten}` } as any);
    const st = mot('SELECT id FROM students WHERE full_name = ?', ten);
    boLichTuTao(conn, mot("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", st.id).id);
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv.userId, st.id);
    return st.id as number;
  };
  const viPham = (sid: number, i = 1) => viol.recordViolation(gvbm, { studentId: sid, category: 'conduct', ten: `Nói chuyện riêng lần ${i}`, occurredOn: addDays(TODAY, -i) }).violation.id as number;
  const xuLy = (sid: number) => {
    const vid = viPham(sid);
    const m = xu.xacNhanXuLy(gvcn, sid, { violationIds: [vid], performedOn: TODAY, performerName: null, note: 'Nhắc nhở HV sau giờ học, HV hứa sửa' });
    return { vid, mid: m.id as number, bpId: mot('SELECT id FROM viec_bao_ph WHERE measure_id = ?', m.id).id as number };
  };
  const tuyen = (p: any, loai: string, khoa: string | number) => { xoaNho(); return tu.dungTuyen(p, { loai, khoa: String(khoa) }); };
  const ten = (x: any) => x.buoc.map((b: any) => `${b.ten}:${b.trangThai}`).join(' → ');
  const theoDoi = (p: any) => { xoaNho(); return tu.theoDoiTuyen(p).tuyen as any[]; };
  const luot = (sid: number, kinds: string[]) => {
    const att = mot(`SELECT a.id FROM assessment_attempts a WHERE a.status != 'cancelled' AND COALESCE(a.kind, 'mock') = 'mock' AND NOT EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = a.id)
        AND NOT ${LUOT_SAU_THI_SQL('a')} LIMIT 1`).id as number;
    /* Lượt mượn của bộ demo — gắn cho em mới (một em × một lượt). */
    conn.prepare('UPDATE assessment_attempts SET student_id = ? WHERE id = ?').run(sid, att);
    const ids = kinds.map((k) => Number(conn.prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, preset, status, created_at) VALUES (?, ?, ?, 1, 'pending', ?)`)
      .run(att, sid, k, new Date().toISOString()).lastInsertRowid));
    return { att, ids };
  };
  const soViec = (p: any) => { xoaNho(); return ((myWork(loadPrincipal(p.userId), {}) as any).items ?? []).length as number; };
  const soTin = () => mot('SELECT COUNT(*) AS n FROM notifications').n as number;

  await checkAsync('TUYEN0-1 · vi phạm MẶC ĐỊNH: GV ghi → Xử lý (xong) → Trao đổi với PH (TVV, đang); GVCN theo dõi cả tuyến, TVV (đang giữ) không', () => thu(() => {
    const sid = moiEm();
    const vid = viPham(sid);
    /* Trước khi xử lý: tuyến "đang chờ xử lý" của em — Trao đổi với PH chưa tới lượt (○), TVV KHÔNG có việc (C2). */
    viPham(sid, 2); viPham(sid, 3);   // luật 3 vi phạm / 2 tuần → bắt buộc xử lý
    const cho = tuyen(gvcn, 'vi_pham', `em${sid}`);
    assert(ten(cho) === 'GV ghi 3 vi phạm:xong → GVCN xử lý:dang → TVV trao đổi với PH:cho', `chờ xử lý: ${ten(cho)}`);
    assert(cho.buoc[2].nguoi === tvv.fullName && cho.buoc[2].chiTiet === 'sau khi xử lý' && cho.buoc[1].laToi, `bước sau: ${JSON.stringify(cho.buoc[2])}`);
    /* L18 (chủ SP 07/12): danh sách vi phạm trong phần mở của bước "GV ghi" ghi ngày dd/mm/yyyy, không ISO. */
    assert(/^\d{2}\/\d{2}\/\d{2} · /.test(cho.buoc[0].noiDung ?? '') && !/\d{4}-\d{2}-\d{2}/.test(cho.buoc[0].noiDung ?? ''), `ngày vi phạm: ${cho.buoc[0].noiDung}`);
    /* L14 (mockup c1): nhãn phần mở theo loại bước — GV ghi = Vi phạm. */
    assert(cho.buoc[0].nhanNd === 'vi_pham', `nhãn GV ghi: ${cho.buoc[0].nhanNd}`);
    /* TUYEN-1 (N74): tuyến chờ xử lý trả tên MỘT Head chi nhánh em (`headCua`) — web xem trước ○ Head duyệt khi chọn khác mặc định; tuyến lần xử lý không có trường này. */
    assert(cho.head === ql.fullName, `head: ${cho.head} ≠ ${ql.fullName}`);
    const viecTvv = soViec(tvv); const tinTruoc = soTin();
    const m = xu.xacNhanXuLy(gvcn, sid, { violationIds: [vid], performedOn: TODAY, performerName: null, note: 'Nhắc nhở HV sau giờ học, HV hứa sửa' });
    const x = tuyen(gvcn, 'vi_pham', m.id);
    assert(ten(x) === 'GV ghi 1 vi phạm:xong → GVCN xử lý:xong → TVV trao đổi với PH:dang', `mặc định: ${ten(x)}`);
    assert(x.dangO?.ten === 'TVV trao đổi với PH' && x.dangO.nguoi === tvv.fullName && x.xong === 2 && x.tong === 3 && !x.ketThuc, `đang ở: ${JSON.stringify(x.dangO)}`);
    /* C1: GVCN làm xong phần mình → Đang theo dõi một dòng "Đang ở TVV trao đổi với PH · TVV"; TVV giữ bước đang ở → không. */
    const d = theoDoi(gvcn).find((r) => r.loai === 'vi_pham' && r.khoa === String(m.id));
    assert(d && d.nhan === `Đang ở TVV trao đổi với PH · ${tvv.fullName}` && d.chuoi.join(',') === 'xong,xong,dang', `GVCN Đang theo dõi: ${JSON.stringify(d)}`);
    assert(!theoDoi(tvv).some((r) => r.khoa === String(m.id)), 'TVV đang giữ bước → không ở Đang theo dõi');
    /* GVBM (theo dõi mặc định N58 của Trao đổi với PH) → một dòng tuyến gom việc Trao đổi với PH. */
    const g = theoDoi(gvbm).find((r) => r.khoa === String(m.id));
    assert(g && g.viec.includes(`bao_ph:${x.buoc[2].viec.id}`), `GVBM gom việc N58: ${JSON.stringify(g)}`);
    /* Số việc / chuông: đọc tuyến không ghi gì; việc TVV tăng đúng một (việc Trao đổi với PH thật, không thêm bước ○ nào). */
    const tin = soTin(); tuyen(tvv, 'vi_pham', m.id); theoDoi(gvcn); theoDoi(tvv);
    assert(soTin() === tin, 'đọc tuyến / Đang theo dõi không sinh tin');
    assert(soViec(tvv) === viecTvv + 1 && soTin() >= tinTruoc, `TVV: ${viecTvv} → ${soViec(tvv)} việc`);
    /* TVV báo PH xong → tuyến xong; GVCN thấy ở "vừa xong", nội dung Trao đổi với PH đọc được (GVCN xem Ý thức em). */
    bp.ghiKetQuaBaoPh(tvv, { viecIds: [x.buoc[2].viec.id], ketQua: 'da_bao', ghiChu: 'Đã gọi mẹ HV, mẹ hứa nhắc HV' });
    const xong = tuyen(gvcn, 'vi_pham', m.id);
    assert(xong.ketThuc && xong.buoc[2].trangThai === 'xong' && xong.buoc[2].noiDung === 'Đã gọi mẹ HV, mẹ hứa nhắc HV', `xong: ${JSON.stringify(xong.buoc[2])}`);
    assert(xong.buoc[1].nhanNd === 'ghi_chu' && xong.buoc[2].nhanNd === 'ket_qua', `nhãn xử lý / PH: ${xong.buoc[1].nhanNd} · ${xong.buoc[2].nhanNd}`);   // L14
    assert(theoDoi(gvcn).find((r) => r.khoa === String(m.id))?.ketThuc === true, 'GVCN: tuyến xong vẫn ở Vừa xong (7 ngày)');
    assert(!theoDoi(tvv).some((r) => r.khoa === String(m.id)), 'TVV làm bước CUỐI → không theo dõi');
  }));

  await checkAsync('TUYEN0-2 · vi phạm KHÁC MẶC ĐỊNH: đề xuất → Head duyệt (đang) → Đã thực hiện / Trao đổi với PH chưa tới lượt; Head duyệt → Đã thực hiện đang', () => thu(() => {
    const sid = moiEm();
    const vid = viPham(sid);
    const nhap = xu.deXuat(gvcn, sid, { kind: 'wl_3', violationIds: [vid], note: 'HV vi phạm nhiều lần, cần Head quyết' });
    /* Ngoài thang cần bằng chứng — một liên kết (như GV1-11). */
    att.addLink(gvcn, { ownerType: 'discipline_measure', ownerId: nhap.id, url: 'https://example.com/bang-chung', displayName: 'Biên bản' });
    xu.guiDeXuat(gvcn, nhap.id);
    const a = tuyen(gvcn, 'vi_pham', nhap.id);
    assert(ten(a) === 'GV ghi 1 vi phạm:xong → GVCN xử lý:xong → Head duyệt:dang → GVCN thực hiện xử lý:cho → TVV trao đổi với PH:cho', `chờ Head: ${ten(a)}`);
    assert(a.buoc[2].nguoi && a.buoc[2].han && a.buoc[4].chiTiet === 'sau khi Head duyệt', `Head duyệt: ${JSON.stringify(a.buoc[2])} · ${JSON.stringify(a.buoc[4])}`);
    /* TUYEN-1 (mockup v27 T2): Đã thực hiện ‖ Trao đổi với PH cùng lúc; các bước trước không. */
    assert(a.buoc[3].cungLuc && a.buoc[4].cungLuc && !a.buoc[2].cungLuc && !a.buoc[1].cungLuc, `cùng lúc: ${a.buoc.map((x: any) => x.cungLuc).join(',')}`);
    assert(theoDoi(gvcn).find((r) => r.khoa === String(nhap.id))?.nhan.startsWith('Đang ở Head duyệt'), 'GVCN theo dõi: Đang ở Head duyệt');
    yc.duyetYeuCau(ql, mot(`SELECT id FROM yeu_cau_duyet WHERE loai = 'y_thuc' AND doi_tuong_id = ? AND trang_thai = 'cho'`, nhap.id).id);
    const b = tuyen(ql, 'vi_pham', nhap.id);
    assert(ten(b) === 'GV ghi 1 vi phạm:xong → GVCN xử lý:xong → Head duyệt:xong → GVCN thực hiện xử lý:dang → TVV trao đổi với PH:dang', `sau duyệt: ${ten(b)}`);
    assert(b.buoc[2].laToi && b.buoc[3].han, `Head = Bạn; hạn Đã thực hiện: ${JSON.stringify(b.buoc[3])}`);
    assert(b.buoc[3].cungLuc && b.buoc[4].cungLuc, 'sau duyệt: Đã thực hiện ‖ Trao đổi với PH cùng lúc');
    /* Head làm bước giữa → theo dõi; GVCN đang giữ "Đã thực hiện" → rời Đang theo dõi (ở Của tôi). */
    assert(theoDoi(ql).some((r) => r.khoa === String(nhap.id)) && !theoDoi(gvcn).some((r) => r.khoa === String(nhap.id)), 'Head theo dõi · GVCN giữ bước');
  }));

  await checkAsync('TUYEN0-3 · THU HỒI sau khi đã báo PH: … Trao đổi với PH xong → Đã thu hồi ✕ → Báo lại PH (đang, TVV)', () => thu(() => {
    const sid = moiEm();
    const { mid, bpId } = xuLy(sid);
    conn.prepare(`INSERT INTO viec_bao_ph_lan (viec_id, ket_qua, ngay, ghi_chu, ghi_boi, ghi_luc) VALUES (?, 'chua_lien_he', ?, ?, ?, ?)`).run(bpId, TODAY, 'Gọi mẹ HV không nghe máy', tvv.userId, new Date().toISOString());   // CV-M2: dữ liệu cũ (không ghi mới được)
    bp.ghiKetQuaBaoPh(tvv, { viecIds: [bpId], ketQua: 'da_bao', ghiChu: 'Đã gọi mẹ HV lần hai' });
    xu.thuHoiXuLy(ql, mid, { lyDo: 'Ghi nhầm HV, thu hồi lần xử lý', baoLai: true });
    const x = tuyen(gvcn, 'vi_pham', mid);
    assert(ten(x) === 'GV ghi 1 vi phạm:xong → GVCN xử lý:xong → TVV trao đổi với PH:xong → TVV trao đổi với PH:xong → Đã thu hồi:bo → TVV báo lại PH:dang', `thu hồi: ${ten(x)}`);
    assert(x.buoc[2].chiTiet === 'Chưa liên hệ được · lần 1' && x.buoc[3].chiTiet === 'Đã báo PH', 'vòng lặp "Chưa liên hệ được" thêm dòng, không ghi đè');
    assert(x.buoc[2].nhanNd === 'ghi_chu' && x.buoc[4].nhanNd === 'ly_do' && x.buoc[4].noiDung === 'Ghi nhầm HV, thu hồi lần xử lý', `nhãn lần gọi / thu hồi: ${JSON.stringify([x.buoc[2], x.buoc[4]])}`);   // L14
    assert(x.dangO?.ten === 'TVV báo lại PH' && x.dangO.nguoi === tvv.fullName, `đang ở: ${JSON.stringify(x.dangO)}`);
  }));

  /* Tuyến quá hạn (spec 02/12 4.2): trả lại là VIỆC CON của Trao đổi với PH — đứng sau bước đó, `cha` = 'bao_ph'. */
  await checkAsync('TUYEN0-4 · TRẢ LẠI: TVV trả lần xử lý → Trao đổi với PH ⏸ Chờ GV sửa + việc con "Lần xử lý bị trả lại" (GVCN, đang); gửi lại → Trao đổi với PH chạy tiếp', () => thu(() => {
    const sid = moiEm();
    const { mid, bpId } = xuLy(sid);
    const r = tl.traLai(tvv, { measureId: mid, lyDo: 'Ghi rõ HV nói chuyện vào lúc nào trong giờ' });
    const a = tuyen(tvv, 'vi_pham', mid);
    assert(ten(a) === 'GV ghi 1 vi phạm:xong → GVCN xử lý:xong → TVV trao đổi với PH:tam_dung → GVCN sửa lần xử lý:dang', `trả lại: ${ten(a)}`);
    assert(a.buoc[3].nguoi === gvcn.fullName && a.buoc[3].cha === 'bao_ph' && a.buoc[2].chiTiet === 'Chờ GV sửa' && a.buoc[2].han === null, `bước trả lại / tạm dừng: ${JSON.stringify(a.buoc.slice(2))}`);
    assert(tu.tuyenCuaViec(tvv, 'tra_lai', r.id)?.khoa === String(mid) && tu.tuyenCuaViec(tvv, 'bao_ph', bpId)?.khoa === String(mid), 'việc trả lại / Trao đổi với PH → cùng tuyến lần xử lý');
    tl.guiLaiTraLai(gvcn, r.id, {});
    const b = tuyen(gvcn, 'vi_pham', mid);
    assert(ten(b) === 'GV ghi 1 vi phạm:xong → GVCN xử lý:xong → TVV trao đổi với PH:dang → GVCN sửa lần xử lý:xong', `gửi lại: ${ten(b)}`);
    assert(theoDoi(gvcn).find((d) => d.khoa === String(mid))?.nhan === `Đang ở TVV trao đổi với PH · ${tvv.fullName}`, 'GVCN gửi lại → theo dõi tuyến');
  }));

  /* L60 (chủ SP 07/12 ý 16.9): thử đủ luồng — sau MỖI thao tác việc đến đúng người (có ở `/my-work` người nhận, rời người vừa làm) và mở được (hàm xem của
     panel không lỗi với người nhận). Head duyệt xong → TVV có Trao đổi với PH NGAY. Thu hồi (N125) áp ngay, không thẻ chờ duyệt. */
  await checkAsync('TUYEN0-L60 · ghi vi phạm → TVV trả lại → GV sửa → GVCN đề xuất → Head duyệt → TVV ngay → trả lại lần xử lý → GVCN gửi lại → thu hồi · L61 vi phạm trong khối việc', () => thu(() => {
    const sid = moiEm();
    const viec = (p: any, nhom: string) => { xoaNho(); return ((myWork(loadPrincipal(p.userId), {}) as any).items as any[])
      .flatMap((i) => (i.group === nhom ? [i, ...(i.con ?? [])] : [])).filter((i) => i.studentId === sid); };
    const the = () => { xoaNho(); return (yc.hopChoDuyet(ql, {}).the as any[]).filter((x) => x.loai === 'y_thuc' && x.hocVienId === sid); };
    /* ① GVBM ghi 3 vi phạm / 2 tuần → GVCN có Xử lý vi phạm. */
    const vids = [viPham(sid, 1), viPham(sid, 2), viPham(sid, 3)];
    assert(viec(gvcn, 'yt_xu_ly').length === 1, 'GVCN: Xử lý vi phạm');
    /* L61: khối việc (`GET /giao-viec/:loai/:id`) mang vi phạm + nội dung cạnh mô tả việc chính; Trả lại tại chỗ theo đúng luật `traLai` (GVCN không, Head / TVV được). */
    const vp = (p: any, loai: string, id: number) => { xoaNho(); return gv.xemGiaoViec(loadPrincipal(p.userId), loai, id).viPham as any[] | null; };
    const cung = (ds: any[] | null | undefined, ids: number[]) => !!ds && ds.map((x) => x.id).sort().join() === [...ids].sort().join();
    const k1 = vp(gvcn, 'xu_ly', sid);
    assert(cung(k1, vids) && k1!.every((x) => /^Nói chuyện riêng lần \d$/.test(x.ten) && x.nguoiGhi === gvbm.fullName && !x.coTheTraLai && !x.traLai), `L61 cụm GVCN: ${JSON.stringify(k1)}`);
    assert(vp(ql, 'xu_ly', sid)!.every((x) => x.coTheTraLai), 'L61: Head trả lại tại chỗ được');
    /* ② TVV trả lại một vi phạm → người ghi (GVBM) có việc, mở được; sửa + gửi lại → hết việc. */
    const r1 = tl.traLai(tvv, { violationId: vids[0], lyDo: 'Ghi rõ HV nói chuyện lúc nào trong giờ' });
    assert(viec(gvbm, 'yt_tra_lai').length === 1 && ma(() => tl.xemTraLai(gvbm, r1.id)) === 200, 'GVBM: Vi phạm bị trả lại — có việc, mở được');
    const k2 = vp(gvbm, 'tra_lai', r1.id);
    assert(cung(k2, [vids[0]]) && k2![0].traLai?.id === r1.id, `L61 vi phạm bị trả lại: ${JSON.stringify(k2)}`);
    assert(vp(ql, 'xu_ly', sid)!.find((x) => x.id === vids[0])?.traLai?.id === r1.id && !vp(ql, 'xu_ly', sid)!.find((x) => x.id === vids[0])?.coTheTraLai, 'L61: đang chờ GV sửa → không trả lại lần nữa');
    tl.guiLaiTraLai(gvbm, r1.id, { sua: { description: 'HV nói chuyện riêng 10 phút đầu giờ' } });
    assert(viec(gvbm, 'yt_tra_lai').length === 0, 'GVBM gửi lại → hết việc');
    /* ③ GVCN đề xuất khác mặc định → Head có thẻ, GVCN hết Xử lý vi phạm. */
    const nhap = xu.deXuat(gvcn, sid, { kind: 'wl_3', violationIds: vids, note: 'HV vi phạm nhiều lần, cần Head quyết' });
    att.addLink(gvcn, { ownerType: 'discipline_measure', ownerId: nhap.id, url: 'https://example.com/bang-chung', displayName: 'Biên bản' });
    xu.guiDeXuat(gvcn, nhap.id);
    assert(the().length === 1 && viec(gvcn, 'yt_xu_ly').length === 0, `Head: thẻ duyệt ${the().length} · GVCN Xử lý ${viec(gvcn, 'yt_xu_ly').length}`);
    assert(viec(tvv, 'bao_ph_yt').length === 0, 'TVV: chưa có việc trước khi Head duyệt (C2)');
    /* ④ Head duyệt → TVV có Trao đổi với PH NGAY + GVCN Đã thực hiện — cả hai mở được. */
    yc.duyetYeuCau(ql, mot(`SELECT id FROM yeu_cau_duyet WHERE loai = 'y_thuc' AND doi_tuong_id = ? AND trang_thai = 'cho'`, nhap.id).id);
    const bp1 = viec(tvv, 'bao_ph_yt');
    assert(the().length === 0 && bp1.length === 1 && ma(() => bp.xemViecBaoPh(tvv, bp1[0].viecId)) === 200, `TVV sau duyệt: ${JSON.stringify(bp1.map((i) => i.key))}`);
    assert(viec(gvcn, 'yt_thuc_hien').length === 1 && ma(() => xu.xemXuLy(gvcn, nhap.id)) === 200, 'GVCN: Đã thực hiện — có việc, mở được');
    assert(cung(vp(gvcn, 'da_thuc_hien', nhap.id), vids) && cung(vp(tvv, 'bao_ph', bp1[0].viecId), vids) && vp(tvv, 'bao_ph', bp1[0].viecId)!.every((x) => x.coTheTraLai),
      'L61: Đã thực hiện / Trao đổi với PH mang vi phạm của lần xử lý; TVV trả lại tại chỗ được');
    /* N152: khối chỉ đọc qua tuyến — không quyền nội dung → không vi phạm; có quyền nội dung → vi phạm nhưng không Trả lại. */
    xoaNho();
    const cd = (nd: boolean) => gv.xemGiaoViecChiDoc(loadPrincipal(ql.userId), 'bao_ph', bp1[0].viecId, { ten: 'x', docNd: nd }).viPham as any[] | null;
    assert(cd(false) === null && cung(cd(true), vids) && cd(true)!.every((x) => !x.coTheTraLai), 'L61 chỉ đọc');
    /* L61 tốc độ: khối việc vi phạm (3 vi phạm) — GET /giao-viec/:loai/:id; `TRAN_L61` (tocDoDuong). */
    const dem = (p: any, loai: string, id: number) => { xoaNho(); let c = 0; chayTrongRequest('GET', () => { const c0 = soCauSql(); gv.xemGiaoViec(loadPrincipal(p.userId), loai, id); c = soCauSql() - c0; }); return c; };
    const so = { baoPh: dem(tvv, 'bao_ph', bp1[0].viecId), xuLy: dem(ql, 'da_thuc_hien', nhap.id) };
    console.log(`  [đo L61] ${JSON.stringify(so)}`);
    assert(so.baoPh <= TRAN_L61.baoPh && so.xuLy <= TRAN_L61.daThucHien, `L61 số câu ${JSON.stringify(so)} > ${JSON.stringify(TRAN_L61)}`);
    /* ⑤ TVV trả lại cả lần xử lý → GVCN có việc (mở được), Trao đổi với PH chờ GV sửa; gửi lại → TVV chạy tiếp. */
    const r2 = tl.traLai(tvv, { measureId: nhap.id, lyDo: 'Ghi rõ biên bản đã ký chưa' });
    assert(viec(gvcn, 'yt_tra_lai').length === 1 && ma(() => tl.xemTraLai(gvcn, r2.id)) === 200, 'GVCN: Lần xử lý bị trả lại — có việc, mở được');
    assert(cung(vp(gvcn, 'tra_lai', r2.id), vids), 'L61: lần xử lý bị trả lại mang vi phạm của lần đó');
    tl.guiLaiTraLai(gvcn, r2.id, {});
    assert(viec(gvcn, 'yt_tra_lai').length === 0 && viec(tvv, 'bao_ph_yt').length === 1, 'GVCN gửi lại → TVV còn Trao đổi với PH');
    /* ⑥ GVCN thu hồi (N125) → áp ngay: không thẻ chờ Head, TVV hết Trao đổi với PH (chưa báo PH), GVCN hết Đã thực hiện. */
    xu.thuHoiXuLy(gvcn, nhap.id, { lyDo: 'Ghi nhầm HV, thu hồi lần xử lý' });
    const choThuHoi = mot(`SELECT COUNT(*) AS n FROM yeu_cau_duyet WHERE loai = 'thu_hoi_y_thuc' AND doi_tuong_id = ? AND trang_thai = 'cho'`, nhap.id).n;
    assert(mot('SELECT status FROM discipline_measures WHERE id = ?', nhap.id).status === 'thu_hoi' && choThuHoi === 0, 'thu hồi áp ngay, không thẻ chờ');
    assert(viec(tvv, 'bao_ph_yt').length === 0 && viec(gvcn, 'yt_thuc_hien').length === 0, `sau thu hồi: TVV ${viec(tvv, 'bao_ph_yt').length} · GVCN ${viec(gvcn, 'yt_thuc_hien').length}`);
  }));

  await checkAsync('TUYEN0-5 · Phối hợp KHÔNG bước TVV (Trao đổi ngắn): một bước GVCN; xác nhận → tuyến xong', () => thu(() => {
    const sid = moiEm();
    const { att, ids } = luot(sid, ['talk_student']);
    const a = tuyen(gvcn, 'phoi_hop', att);
    assert(a.buoc.length === 1 && a.buoc[0].trangThai === 'dang' && a.buoc[0].nguoi === gvcn.fullName && !a.buoc[0].cungLuc, `một bước: ${ten(a)}`);
    ph.confirmCoordination(gvcn, ids[0], { performedOn: TODAY, note: 'Đã nói chuyện với HV sau giờ' });
    const b = tuyen(gvcn, 'phoi_hop', att);
    assert(b.ketThuc && b.buoc[0].trangThai === 'xong' && b.buoc[0].noiDung === 'Đã nói chuyện với HV sau giờ', `xong: ${JSON.stringify(b.buoc[0])}`);
    assert(b.buoc[0].nhanNd === 'ghi_chu', `nhãn phối hợp: ${b.buoc[0].nhanNd}`);   // L14
    assert(!theoDoi(gvcn).some((d) => d.loai === 'phoi_hop' && d.khoa === String(att)), 'GVCN làm bước cuối → không theo dõi');
  }));

  await checkAsync('TUYEN0-6 · Phối hợp CÓ bước TVV · Meeting hai phần, Kết quả meeting cuối · BPXL thấy khung, không nhận noiDung (C3)', () => thu(() => {
    /* VAI-0 (N74 / N77): Xếp lịch họp về MỘT người — CVXL đã nhận lớp; chi nhánh MB của bộ demo đã có BPXL khác nên cho BPXL thử nhận lớp. */
    conn.prepare('INSERT OR REPLACE INTO lop_xep_lich (class_id, user_id, gan_luc) VALUES (?, ?, ?)').run(lop, bpxl.userId, '2026-01-01');
    const sid = moiEm();
    const { att, ids } = luot(sid, ['cx_meeting_student']);
    const a = tuyen(tvv, 'phoi_hop', att);
    /* PTA rà #2231 P2-6: bước ○ Xếp lịch giữ theo VAI (mọi BPXL chi nhánh) không làm BPXL "có mặt" — 404 như không có tuyến (P2-10). */
    assert(ma(() => tuyen(bpxl, 'phoi_hop', att)) === 404, 'BPXL trước xác nhận (chỉ ○ theo vai) → 404');
    /* Chưa xác nhận: TVV thấy trước Trao đổi với PH / Xếp lịch / Kết quả (○ chờ GVCN xác nhận) — không có việc nào (C2). */
    /* N164 ① (chủ SP 08/12): KHÔNG dòng khung Meeting — các bước không thụt (`cha`), cùng lúc với việc con khác. */
    assert(ten(a) === 'BPXL xếp lịch họp:cho → TVV trao đổi với PH:cho → GĐCN/CX ghi kết quả họp:cho' && a.buoc.every((b: any) => !b.cha)
      && a.buoc[0].chiTiet === 'chờ GVCN xác nhận' && a.buoc[1].chiTiet === 'sau kết quả họp', `trước xác nhận: ${ten(a)} · ${JSON.stringify(a.buoc.map((b: any) => b.chiTiet))}`);
    const viecTvv = soViec(tvv); const viecBpxl = soViec(bpxl);
    ph.confirmCoordination(gvcn, ids[0], { performedOn: TODAY, note: 'Cần họp CX với HV, PH đồng ý dự' });
    assert(soViec(bpxl) === viecBpxl + 1, 'BPXL: đúng một việc thật (Xếp lịch họp) sau xác nhận');
    const b = tuyen(gvcn, 'phoi_hop', att);
    /* N206 Q2: Kết quả meeting chưa sinh tới khi Xếp lịch họp xong — bước ○ "chờ xếp lịch họp". */
    assert(ten(b) === 'BPXL xếp lịch họp:dang → TVV trao đổi với PH:dang → GĐCN/CX ghi kết quả họp:cho' && b.buoc[2].chiTiet === 'chờ xếp lịch họp', `sau xác nhận: ${ten(b)} · ${b.buoc[2].chiTiet}`);
    assert(/^GĐCN\/CX ghi kết quả họp$/.test(b.buoc.at(-1).ten) && b.soDang === 2 && b.dangO?.ten === '2 bước cùng lúc', `Kết quả cuối · đang ở: ${JSON.stringify(b.dangO)}`);
    assert(soViec(tvv) >= viecTvv, 'TVV: việc Trao đổi với PH thật');
    /* BPXL (giữ Xếp lịch họp): thấy khung; đọc được phần mình; KHÔNG đọc nội dung Trao đổi với PH. Chủ SP 27/11 (#2273 P1): đang giữ Xếp lịch họp còn mở → đọc PH của bước GVCN;
       LOI-4 (chủ SP 28/11): ghi chú GVCN gửi Meeting CHỈ người xem được Ý thức em — BPXL không (lượt này không có PH → bước không nội dung). */
    const baoPhId = b.buoc[1].viec.id;
    bp.ghiKetQuaBaoPh(tvv, { viecIds: [baoPhId], ketQua: 'da_bao', ghiChu: 'Đã báo mẹ HV lịch họp' });
    const c = tuyen(bpxl, 'phoi_hop', att);
    assert(c.buoc[1].trangThai === 'xong' && c.buoc[1].khongQuyen && !('noiDung' in c.buoc[1]) && !c.buoc[1].coNoiDung, `BPXL: Trao đổi với PH không noiDung: ${JSON.stringify(c.buoc[1])}`);
    assert(!('nhanNd' in c.buoc[1]), 'BPXL: không nhận nhãn nội dung khi không đọc được nội dung');   // L14
    assert(c.buoc[0].laToi && c.dangO?.ten === 'BPXL xếp lịch họp', `BPXL: Xếp lịch là của mình: ${JSON.stringify(c.dangO)}`);
    /* BPXL ngoài tuyến (lượt khác) → 403. */
    const khac = luot(moiEm(), ['talk_student']);
    assert(ma(() => tuyen(bpxl, 'phoi_hop', khac.att)) === 404, 'BPXL ngoài tuyến → 404 (cùng mã "không có")');
    /* N206 Q2: Xếp lịch họp xong → Kết quả meeting sinh ("đang"); Kết quả xong → tuyến xong. */
    gv.xongPhanMeeting(ql, b.buoc[0].viec.id, { ngayGio: `${TODAY} 15:00` });
    const e = tuyen(gvcn, 'phoi_hop', att);
    assert(e.buoc[0].trangThai === 'xong' && e.buoc[2].trangThai === 'dang' && e.buoc[2].viec?.id, `sau Xếp lịch: ${ten(e)}`);
    gv.xongPhanMeeting(ql, e.buoc[2].viec.id, { ketQua: 'HV hứa đi học đều' });
    const d = tuyen(gvcn, 'phoi_hop', att);
    assert(d.ketThuc && d.buoc[2].noiDung === 'HV hứa đi học đều', `sau Kết quả: ${ten(d)} · ${JSON.stringify(d.buoc[0])}`);
    assert(d.buoc[2].nhanNd === 'ket_qua', `nhãn Kết quả họp: ${d.buoc[2].nhanNd}`);   // L14
  }));

  await checkAsync('TUYEN0-7 · HV SOS 3 (Trao đổi gia đình + Meeting GĐCN): ĐÚNG MỘT bước Trao đổi với PH (TVV, BAOPH-0 C8) · Meeting không Trao đổi với PH riêng · Kết quả meeting dưới cùng', () => thu(() => {
    const sid = moiEm();
    const { att, ids } = luot(sid, ['cx_meeting_family', 'talk_student', 'talk_family']);
    bp.dongBoViecTvvLuot([att]);   // như syncSosCoordination
    /* N91 (chủ SP 30/11, sửa N78 cho SOS): việc TVV Trao đổi gia đình hiện NGAY — bước Trao đổi với PH đang (TVV), cùng lúc với các việc GVCN. */
    assert(mot(`SELECT 1 AS c FROM viec_bao_ph WHERE phoi_hop_id = ? AND trang_thai = 'mo'`, ids[2]), 'N91: lên SOS mà chưa có việc TVV');
    const a = tuyen(tvv, 'phoi_hop', att);
    const baoPh0 = a.buoc.filter((b: any) => b.ten.startsWith('TVV trao đổi với PH'));
    assert(baoPh0.length === 1 && /^TVV trao đổi với PH · Phối hợp SOS · MT\d+$/.test(baoPh0[0].ten) && baoPh0[0].trangThai === 'dang' && !baoPh0[0].cha,
      `N91 Trao đổi với PH đang ngay: ${ten(a)} · ${baoPh0[0].chiTiet}`);
    assert(!a.buoc.some((b: any) => b.ten.startsWith('Trao đổi với gia đình')), `GVCN không giữ Trao đổi gia đình: ${ten(a)}`);
    assert(/^GĐCN\/CX ghi kết quả họp$/.test(a.buoc.at(-1).ten) && a.buoc.filter((b: any) => !b.cha && !b.ten.startsWith('TVV trao đổi với PH')).every((b: any) => b.cungLuc), `Kết quả cuối, các việc cùng lúc: ${ten(a)}`);
    /* GVCN xác nhận Meeting → hai phần Xếp lịch → Kết quả; vẫn không có Trao đổi với PH sau Meeting. */
    ph.confirmCoordination(gvcn, ids[0], { performedOn: TODAY, note: 'Cần họp GĐCN với HV và phụ huynh' });
    ph.confirmCoordination(gvcn, ids[1], { performedOn: TODAY, note: 'Đã nói chuyện ngắn với HV' });
    const b = tuyen(gvcn, 'phoi_hop', att);
    const baoPh = b.buoc.filter((x: any) => x.ten.startsWith('TVV trao đổi với PH'));
    assert(baoPh.length === 1 && baoPh[0].trangThai === 'dang' && baoPh[0].nguoi === tvv.fullName, `GVCN xác nhận hết → việc TVV sinh: ${ten(b)}`);
    assert(b.buoc.filter((x: any) => x.ten.startsWith('TVV trao đổi với PH')).length === 1 && /^GĐCN\/CX ghi kết quả họp$/.test(b.buoc.at(-1).ten) && b.buoc.some((x: any) => x.ten === 'BPXL xếp lịch họp' && x.trangThai === 'dang'),
      `sau xác nhận: ${ten(b)}`);
    /* TVV báo xong → bước Trao đổi với PH xong (người, nội dung). */
    bp.ghiKetQuaBaoPh(tvv, { viecIds: [baoPh[0].viec.id], ketQua: 'da_bao', ghiChu: 'Đã báo mẹ HV kết quả và lịch họp GĐCN' });
    const c = tuyen(gvcn, 'phoi_hop', att);
    const x = c.buoc.find((y: any) => /^TVV trao đổi với PH · Phối hợp SOS · MT\d+$/.test(y.ten));
    assert(x.trangThai === 'xong' && x.noiDung === 'Đã báo mẹ HV kết quả và lịch họp GĐCN', `TVV xong: ${JSON.stringify(x)}`);
  }));

  await checkAsync('N91-a (thay N78-1) · Phối hợp SOS: việc TVV Trao đổi gia đình có NGAY (TVV có dòng) · GVCN xác nhận / Hoàn tác việc của mình KHÔNG đóng / mở việc TVV · thêm việc GVCN mới giữ việc TVV', () => thu(() => {
    const sid = moiEm();
    const { att, ids } = luot(sid, ['talk_student', 'talk_family']);
    bp.dongBoViecTvvLuot([att]);   // như syncSosCoordination lúc lên SOS
    const viec = () => mot(`SELECT id, trang_thai AS t, bo_ly_do AS l, han FROM viec_bao_ph WHERE phoi_hop_id = ?`, ids[1]);
    const v1 = viec();
    assert(v1?.t === 'mo' && v1.han >= TODAY, `lên SOS → việc TVV ngay: ${JSON.stringify(v1)}`);
    const coDongTvv = () => { xoaNho(); return (myWork(tvv, {} as any).items as any[]).some((i: any) => i.viecId === v1.id); };
    assert(coDongTvv(), 'TVV không có dòng');
    ph.confirmCoordination(gvcn, ids[0], { performedOn: TODAY, note: 'Đã nói chuyện ngắn với HV' });
    ph.moLaiCoordination(gvcn, ids[0]);   // Hoàn tác việc GVCN
    assert(viec().t === 'mo' && viec().id === v1.id && coDongTvv(), `Hoàn tác GVCN đổi việc TVV: ${JSON.stringify(viec())}`);
    conn.prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, custom_name, status, created_at, updated_at) VALUES (?, ?, 'other', 'Hỏi thêm bạn cùng bàn', 'pending', ?, ?)`)
      .run(att, sid, new Date().toISOString(), new Date().toISOString());
    bp.dongBoViecTvvLuot([att]);
    assert(viec().t === 'mo', 'GVCN thêm việc mới → việc TVV đổi');
  }));

  await checkAsync('N91-b (thay N78-3) · lượt có Trao đổi với PH sau Meeting TVV đang mở (dữ liệu trước BAOPH-0) + Trao đổi gia đình: migrate ② rồi đồng bộ → việc Trao đổi gia đình mở, Trao đổi với PH sau Meeting gộp vào (C8)', async () => {
    const mig: any = await import('../migrate/prBaoPh0.ts');
    thu(() => {
      const sid = moiEm();
      const { att, ids } = luot(sid, ['cx_meeting_student', 'talk_student', 'talk_family']);
      ph.confirmCoordination(gvcn, ids[0], { performedOn: TODAY, note: 'Cần họp CX với HV và phụ huynh' });
      const bm = Number(conn.prepare(`INSERT INTO viec_bao_ph (measure_id, phoi_hop_id, student_id, nhan, han, trang_thai, tao_luc) VALUES (NULL, ?, ?, 'Meeting CX/GĐCN', ?, 'mo', ?)`)
        .run(ids[0], sid, TODAY, new Date().toISOString()).lastInsertRowid);   // Trao đổi với PH sau Meeting của TVV (luật trước BAOPH-0)
      mig.doiBaoPh0(conn);
      bp.dongBoViecTvvLuot([att]);
      assert(mot('SELECT trang_thai AS t FROM viec_bao_ph WHERE phoi_hop_id = ?', ids[2])?.t === 'mo', 'việc Trao đổi gia đình chưa mở');
      const m = mot('SELECT trang_thai AS t, bo_ly_do AS l FROM viec_bao_ph WHERE id = ?', bm);
      assert(m.t === 'bo' && m.l === 'system_gop_trao_doi', `C8: Trao đổi với PH sau Meeting chưa gộp: ${JSON.stringify(m)}`);
    });
  });

  /* N78-4 (lý do "chờ bước đầu") GỠ — N91: việc TVV của Phối hợp SOS không còn chờ GVCN. */

  await checkAsync('N78-5 → N91 · HTTP: GVCN POST /phoi-hop-sos/:id/confirm (lượt có / không Trao đổi gia đình — đo câu) · việc TVV (có từ lúc lên SOS) vẫn mở, TVV thấy ở /my-work', async () => {
    const sid = moiEm();
    const { att: attTd, ids } = luot(sid, ['talk_student', 'talk_family']);
    bp.dongBoViecTvvLuot([attTd]);   // lên SOS
    const sid2 = moiEm();
    const l2 = luot(sid2, ['talk_student']);
    const { createApp } = await import('../app.ts');
    const may = createApp().listen(0);
    const cong = (may.address() as any).port as number;
    try {
      const vao = async (userId: number) => (await fetch(`http://127.0.0.1:${cong}/api/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId }) }))
        .headers.get('set-cookie')?.split(';')[0] ?? '';
      const ck = await vao(gvcn.userId);
      const xn = async (id: number) => { const c0 = soCauSql(); const r = await fetch(`http://127.0.0.1:${cong}/api/phoi-hop-sos/${id}/confirm`, { method: 'POST', headers: { 'content-type': 'application/json', cookie: ck }, body: JSON.stringify({ performedOn: TODAY, note: 'Đã nói chuyện ngắn với HV' }) }); return { s: r.status, c: soCauSql() - c0 }; };
      const khong = await xn(l2.ids[0]);
      const co = await xn(ids[0]);
      console.log(`    đo câu xác nhận Phối hợp: lượt không Trao đổi gia đình ${khong.c} · có ${co.c}`);
      assert(khong.s === 200 && co.s === 200, `${khong.s} ${co.s}`);
      const v = mot('SELECT id FROM viec_bao_ph WHERE phoi_hop_id = ? AND trang_thai = ?', ids[1], 'mo');
      assert(v, 'HTTP xác nhận: việc TVV không còn mở');
      const ckT = await vao(tvv.userId);
      const w = await (await fetch(`http://127.0.0.1:${cong}/api/my-work`, { headers: { cookie: ckT } })).json() as any;
      assert((w.dong ?? []).some((i: any) => i.viecId === v.id || (i.con ?? []).some((c: any) => c.viecId === v.id)), 'TVV /my-work không có việc vừa sinh');
    } finally { may.close(); }
  });

  /* N78-2 (migrate prN78) GỠ — N91 (chủ SP 30/11): việc con Phối hợp SOS hiện ngay; chuyển đổi lượt đang chạy ở prN91 (phép kiểm prN91 N91-6). */

  await checkAsync('TUYEN3-1 · tuyến Vi phạm: dòng "Lần trước: {bậc} · {ngày}" (lần xử lý trước của HV) — người xem được Ý thức HV; BPXL không', () => thu(() => {
    const sid = moiEm();
    const a = xuLy(sid);
    const b = xuLy(sid);
    const t1 = tuyen(ql, 'vi_pham', a.mid);
    assert(!t1.lanTruoc, `lần đầu: không "Lần trước": ${t1.lanTruoc}`);
    const t2 = tuyen(ql, 'vi_pham', b.mid);
    assert(typeof t2.lanTruoc === 'string' && t2.lanTruoc.startsWith('Lần trước: ') && /\d{2}\/\d{2}\/\d{2}/.test(t2.lanTruoc), `lần hai: ${t2.lanTruoc}`);
    assert(tuyen(gvcn, 'vi_pham', b.mid).lanTruoc === t2.lanTruoc, 'GVCN cùng dòng');
  }));

  await checkAsync('TUYEN2-1 · Meeting: BPXL mở panel chỉ nhận phần Xếp lịch (không lộ phần Kết quả, không 403); PH chỉ ở panel Xếp lịch họp (N164 ①: tuyến không dòng PH); việc TVV từ nguồn `nguonTvv`', () => thu(() => {
    const sid = moiEm();
    conn.prepare(`UPDATE students SET parent_name = 'Nguyễn Thu Hà', parent_relation = 'mẹ', parent_phone = '0912345678' WHERE id = ?`).run(sid);
    const { att, ids } = luot(sid, ['cx_meeting_family', 'talk_family']);
    bp.dongBoViecTvvLuot([att]);
    ph.confirmCoordination(gvcn, ids[0], { performedOn: TODAY, note: 'Cần họp GĐCN với HV và phụ huynh' });
    gv.sinhKetQuaMeeting(ids[0], sid);   // N206 Q2: dựng Kết quả đã sinh (= Xếp lịch xong rồi Hoàn tác)
    xoaNho();
    /* (a) xemMeeting — BPXL giữ Xếp lịch họp: một phần, không phần Kết quả meeting (trước: 403 cả panel). GVCN: đủ hai phần. */
    const mB = gv.xemMeeting(bpxl, ids[0]);
    assert(mB.phan.length === 1 && mB.phan[0].meeting.phan === 'xep_lich', `BPXL: ${mB.phan.map((g: any) => g.meeting.phan).join(',')}`);
    xoaNho();
    assert(gv.xemMeeting(gvcn, ids[0]).phan.length === 2, 'GVCN đọc đủ hai phần');
    /* (b) N164 ① (chủ SP 08/12): tuyến KHÔNG còn bước GVCN xác nhận Meeting (dòng khung) → không dòng "Nội dung gửi" / Phụ huynh trong tuyến với ai;
       PH chỉ ở panel Xếp lịch họp (`boiCanh`) — luật chủ SP 27/11 (P1): BPXL ĐANG GIỮ phần Xếp lịch họp còn mở thấy PH; BPXL khác / đã giao đi → không. Ghi chú GVCN không. */
    const coPh = (p: any) => { try { return tuyen(p, 'phoi_hop', att).buoc.some((x: any) => /Phụ huynh|Nội dung gửi/.test(x.noiDung ?? '') || x.ten.startsWith('GVCN meeting CX/GĐCN')); }
      catch (e: any) { if (e?.status === 404) return false; throw e; } };
    assert(!coPh(gvcn), 'GVCN: tuyến không dòng PH / khung Meeting');
    const xl = mot(`SELECT id FROM meeting_phan WHERE phoi_hop_id = ? AND phan = 'xep_lich'`, ids[0]).id as number;
    const bpxl2 = taiKhoan('bpxl2', 'scheduler');
    xoaNho(); gv.doiPhuTrach(ql, 'meeting', xl, { userId: bpxl.userId, phuTrachCu: null });
    assert(!coPh(bpxl), 'BPXL giữ việc: tuyến không dòng PH');
    xoaNho(); const bc = gv.xemMeeting(bpxl, ids[0]).boiCanh;
    assert(bc.phuHuynh?.sdt === '0912345678' && bc.ghiChu === null, `BPXL giữ việc: boiCanh PH, không ghi chú: ${JSON.stringify(bc)}`);
    xoaNho(); assert(ma(() => { const b2 = gv.xemMeeting(bpxl2, ids[0]).boiCanh; if (b2.phuHuynh || b2.ghiChu) throw Object.assign(new Error('lộ'), { status: 999 }); }) !== 999, 'BPXL khác: boiCanh không PH');
    xoaNho(); gv.doiPhuTrach(ql, 'meeting', xl, { userId: bpxl2.userId, phuTrachCu: mot('SELECT phu_trach_id AS pt FROM meeting_phan WHERE id = ?', xl).pt });
    xoaNho(); assert(ma(() => { const b3 = gv.xemMeeting(bpxl, ids[0]).boiCanh; if (b3.phuHuynh || b3.ghiChu) throw Object.assign(new Error('lộ'), { status: 999 }); }) !== 999, 'BPXL đã giao đi: boiCanh không PH');
    xoaNho(); assert(gv.xemMeeting(bpxl2, ids[0]).boiCanh.phuHuynh?.sdt === '0912345678', 'BPXL mới giữ việc: boiCanh có PH');
    assert(!coPh(gvbm), 'GVBM: tuyến không dòng PH');
    /* (c) việc TVV Trao đổi gia đình: panel biết là việc từ nguồn (không vẽ hai phần Meeting) — Progress / Final cùng cờ (`laViecTvvBaoPh`). */
    const v = mot('SELECT id FROM viec_bao_ph WHERE phoi_hop_id = ?', ids[1]);
    xoaNho();
    const vb = bp.xemViecBaoPh(tvv, v.id);
    assert(vb.nguonTvv === true && vb.phoiHopId === ids[1], `nguonTvv: ${vb.nguonTvv}`);
    const nguon = mot(`SELECT v.id FROM viec_bao_ph v JOIN sos_coordination_actions x ON x.id = v.phoi_hop_id WHERE x.kind = 'bao_ph_tvv' ORDER BY v.id LIMIT 1`);
    if (nguon) { xoaNho(); assert(bp.xemViecBaoPh(P.admin, nguon.id).nguonTvv === true, 'Kết quả Progress / Final: nguonTvv'); }
  }));

  await checkAsync('TUYEN0-15 · BAOPH-0 hai việc giao được (xu_ly · da_thuc_hien): người theo dõi N58 thấy MỘT dòng tuyến ở Đang theo dõi; người được giao thành người giữ', () => thu(() => {
    const admin = taiKhoan('admin', 'office_admin');
    /* Xử lý vi phạm (việc theo em): Head thêm người theo dõi → dòng tuyến "đang chờ xử lý" của em. */
    const sid = moiEm();
    for (const i of [1, 2, 3]) viPham(sid, i);
    gv.themTheoDoi(ql, 'xu_ly', sid, { userIds: [admin.userId] });
    const d = theoDoi(admin).find((r) => r.loai === 'vi_pham' && r.khoa === `em${sid}`);
    assert(d && d.viec.includes(`xu_ly:${sid}`) && d.nhan === `Đang ở GVCN xử lý · ${gvcn.fullName}`, `xu_ly: ${JSON.stringify(d)}`);
    assert(tu.tuyenCuaViec(admin, 'xu_ly', sid)?.khoa === `em${sid}`, 'khối giao việc xu_ly → tuyến chờ xử lý');
    /* Đã thực hiện: Head duyệt đề xuất → giao cho Admin → Admin là người giữ bước; Head (người giao) theo dõi. */
    const s2 = moiEm();
    const vid = viPham(s2);
    const nhap = xu.deXuat(gvcn, s2, { kind: 'wl_3', violationIds: [vid], note: 'HV vi phạm nhiều lần, cần Head quyết' });
    att.addLink(gvcn, { ownerType: 'discipline_measure', ownerId: nhap.id, url: 'https://example.com/bang-chung', displayName: 'Biên bản' });
    xu.guiDeXuat(gvcn, nhap.id);
    yc.duyetYeuCau(ql, mot(`SELECT id FROM yeu_cau_duyet WHERE loai = 'y_thuc' AND doi_tuong_id = ? AND trang_thai = 'cho'`, nhap.id).id);
    gv.doiPhuTrach(ql, 'da_thuc_hien', nhap.id, { userId: admin.userId, phuTrachCu: null });
    const x = tuyen(ql, 'vi_pham', nhap.id);
    const th = x.buoc.find((b: any) => b.khoa === 'thuc_hien');
    assert(th.trangThai === 'dang' && th.nguoi === admin.fullName && th.viec?.loai === 'da_thuc_hien', `Đã thực hiện giao: ${JSON.stringify(th)}`);
    const g = theoDoi(gvcn).find((r) => r.khoa === String(nhap.id));
    /* Sau Head duyệt: Đã thực hiện (Admin) và Trao đổi với PH (TVV) cùng đang — GVCN (người giữ trước, giờ theo dõi) thấy MỘT dòng, gom cả hai việc N58. */
    assert(g && g.nhan === "Đang ở 2 bước cùng lúc" && g.viec.includes(`da_thuc_hien:${nhap.id}`), `GVCN theo dõi (giao đi): ${JSON.stringify(g)}`);
    assert(!theoDoi(admin).some((r) => r.khoa === String(nhap.id)), 'người được giao giữ bước → không ở Đang theo dõi');
  }));

  await checkAsync('TUYEN0-8 · Tình hình HAI CHIỀU: GV → TVV (Trao đổi với PH) · TVV → GVCN (trả lời); người gửi theo dõi tuyến', () => thu(() => {
    const sid = moiEm();
    const a = th.guiTinhHinh(gvbm, { chieu: 'gv_tvv', studentIds: [sid], noiDung: 'HV dạo này hay quên làm bài tập về nhà' }).ids[0];
    const x = tuyen(gvbm, 'tinh_hinh', a);
    assert(ten(x) === 'GV gửi tình hình:xong → TVV trao đổi với PH:dang' && x.buoc[1].nguoi === tvv.fullName, `GV → TVV: ${ten(x)}`);
    assert(theoDoi(gvbm).find((d) => d.loai === 'tinh_hinh' && d.khoa === String(a))?.nhan === `Đang ở TVV trao đổi với PH · ${tvv.fullName}`, 'GV gửi → theo dõi');
    const b = th.guiTinhHinh(tvv, { chieu: 'tvv_gvcn', studentIds: [sid], noiDung: 'HV dạo này học thế nào ạ?' }).ids[0];
    const y = tuyen(tvv, 'tinh_hinh', b);
    assert(ten(y) === 'TVV hỏi tình hình:xong → GVCN trả lời tình hình:dang' && y.buoc[1].nguoi === gvcn.fullName && y.buoc[1].han, `TVV → GVCN: ${ten(y)}`);
    xoaNho();
    const g = gv.xemGiaoViec(gvcn, 'tinh_hinh', b);
    assert(tu.tuyenCuaViec(gvcn, 'tinh_hinh', g.id)?.khoa === String(b), 'khối giao việc Tình hình → tuyến');
    th.traLoiTinhHinh(gvcn, b, { traLoi: 'HV học tốt, chăm làm bài tập' });
    const z = tuyen(tvv, 'tinh_hinh', b);
    assert(z.ketThuc && z.buoc[1].noiDung === 'HV học tốt, chăm làm bài tập', `trả lời: ${JSON.stringify(z.buoc[1])}`);
    assert(z.buoc[1].nhanNd === 'tra_loi', `nhãn trả lời: ${z.buoc[1].nhanNd}`);   // L14
  }));

  await checkAsync('TUYEN0-9 · SỬA CẤP BẬC (N70): GVCN gửi → Head duyệt (đang); Head duyệt → xong', () => thu(() => {
    const sid = moiEm();
    xu.khaiBac(gvcn, sid, { bac: 2, thang: TODAY.slice(0, 7), ghiChu: 'Report 2 tháng trước, cô Hà gửi' });
    xu.suaKhaiBac(gvcn, sid, { bac: 1, thang: TODAY.slice(0, 7), ghiChu: 'Thực ra mới Report 1', bacCu: 2 });
    const id = mot(`SELECT id FROM yeu_cau_duyet WHERE loai = 'sua_khai_bac' AND doi_tuong_id = ? AND trang_thai = 'cho'`, sid).id;
    const a = tuyen(gvcn, 'cap_bac', id);
    assert(ten(a) === 'Sửa cấp bậc:xong → Head duyệt:dang' && a.buoc[0].chiTiet === 'bậc 2 → 1', `sửa bậc: ${ten(a)} · ${a.buoc[0].chiTiet}`);
    assert(theoDoi(gvcn).some((d) => d.loai === 'cap_bac' && d.khoa === String(id)), 'GVCN gửi → theo dõi');
    yc.duyetYeuCau(ql, id);
    const b = tuyen(gvcn, 'cap_bac', id);
    assert(b.ketThuc && b.buoc[1].trangThai === 'xong' && b.buoc[1].nguoi === ql.fullName, `duyệt: ${ten(b)}`);
  }));

  await checkAsync('TUYEN0-10 · Bỏ theo dõi cả tuyến → rời Đang theo dõi; theo dõi lại (Hoàn tác) → về; HV Lưu trữ → chỉ xem', () => thu(() => {
    const sid = moiEm();
    const { mid } = xuLy(sid);
    assert(theoDoi(gvcn).some((d) => d.khoa === String(mid)), 'trước: có');
    tu.boTheoDoiTuyen(gvcn, { loai: 'vi_pham', khoa: String(mid) });
    assert(!theoDoi(gvcn).some((d) => d.khoa === String(mid)), 'bỏ theo dõi → rời');
    tu.theoDoiLaiTuyen(gvcn, { loai: 'vi_pham', khoa: String(mid) });
    assert(theoDoi(gvcn).some((d) => d.khoa === String(mid)), 'theo dõi lại → về');
    assert(ma(() => tu.docKhoaTuyen('vi_pham', '1; DROP')) === 400 && ma(() => tu.docKhoaTuyen('xx', '1')) === 400 && ma(() => tuyen(gvcn, 'vi_pham', 99_999_999)) === 404, 'khoá sai 400 · không có 404');
    conn.prepare('UPDATE students SET archived_at = ? WHERE id = ?').run(TODAY, sid);
    assert(tuyen(gvcn, 'vi_pham', mid).chiXem === true, 'HV Lưu trữ → tuyến chỉ xem');
  }));

  await checkAsync('TUYEN0-11 · trần câu: GET /tuyen (vi phạm · Phối hợp Meeting) · Đang theo dõi tuyến — không N+1', () => thu(() => {
    const sid = moiEm();
    const { mid } = xuLy(sid);
    const { att, ids } = luot(sid, ['cx_meeting_student', 'talk_student']);
    ph.confirmCoordination(gvcn, ids[0], { performedOn: TODAY, note: 'Cần họp CX với HV, PH đồng ý dự' });
    const doTrong = (fn: () => unknown) => { let c = 0; let d = 0; chayTrongRequest('GET', () => { const c0 = soCauSql(); const d0 = soDongSql(); fn(); c = soCauSql() - c0; d = soDongSql() - d0; }); return { c, d }; };
    const vp = doTrong(() => tu.dungTuyen(gvcn, { loai: 'vi_pham', khoa: String(mid) }));
    const pho = doTrong(() => tu.dungTuyen(gvcn, { loai: 'phoi_hop', khoa: String(att) }));
    const td = doTrong(() => tu.theoDoiTuyen(gvcn));
    /* P2-9: số câu THÊM của trường `tuyen` trên đường panel thật (sau `xemViecBaoPh` cùng request — bộ nhớ phạm vi dùng lại). */
    const bpId = mot('SELECT id FROM viec_bao_ph WHERE measure_id = ?', mid).id;
    let panel = { c: 0, d: 0 };
    chayTrongRequest('GET', () => { const v = bp.xemViecBaoPh(tvv, bpId); const c0 = soCauSql(); const d0 = soDongSql(); tu.tuyenTheoKhoa(tvv, tu.khoaBaoPh(v)); panel = { c: soCauSql() - c0, d: soDongSql() - d0 }; });
    console.log(`    đo: /tuyen vi_pham ${vp.c} câu · ${vp.d} dòng | phoi_hop ${pho.c} · ${pho.d} | theo dõi ${td.c} · ${td.d} | panel Trao đổi với PH +${panel.c} · ${panel.d}`);
    assert(vp.c <= TRAN_TUYEN.mot.cau && pho.c <= TRAN_TUYEN.phoiHop.cau && panel.c <= TRAN_TUYEN.panel.cau, `câu: ${vp.c} / ${pho.c} / panel ${panel.c}`);
    assert(td.c <= TRAN_TUYEN.theoDoi.cau && td.d <= TRAN_TUYEN.theoDoi.dong, `theo dõi: ${td.c} câu / ${td.d} dòng`);
    /* Không N+1: Đang theo dõi với nhiều tuyến hơn giữ nguyên số câu. */
    for (let i = 0; i < 3; i++) xuLy(moiEm());
    const td2 = doTrong(() => tu.theoDoiTuyen(gvcn));
    assert(td2.c === td.c, `theo dõi nhiều tuyến hơn: ${td.c} → ${td2.c} câu`);
    /* P2-8: câu tìm tuyến theo dõi đi chỉ mục — không quét bảng nguồn nào (yeu_cau_duyet, discipline_measures, …). */
    const plan = (conn.prepare(`EXPLAIN QUERY PLAN ${tu.SQL_TUYEN_THEO_DOI}`).all(gvcn.userId, '2026-01-01', '2026-01-01') as any[]).map((r) => String(r.detail));
    assert(!plan.some((d) => /^SCAN /.test(d)), `có SCAN: ${plan.filter((d) => /^SCAN /.test(d)).join(' | ')}`);
  }));

  await checkAsync('TUYEN0-12 · P1-1 quyền theo tuyến chỉ khi CÒN vai ở chi nhánh HV: người theo dõi mất vai · chi nhánh khác · GV ngoài lớp → 404; GVCN rời lớp thấy khung, không nội dung người khác', () => thu(() => {
    const sid = moiEm();
    const { mid, bpId } = xuLy(sid);
    conn.prepare(`INSERT INTO viec_bao_ph_lan (viec_id, ket_qua, ngay, ghi_chu, ghi_boi, ghi_luc) VALUES (?, 'chua_lien_he', ?, ?, ?, ?)`).run(bpId, TODAY, 'Gọi mẹ HV không nghe máy', tvv.userId, new Date().toISOString());   // CV-M2: dữ liệu cũ (không ghi mới được)
    const theoDoiViec = (u: any) => conn.prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) VALUES ('bao_ph', ?, ?, 'tay', ?, ?)`).run(bpId, u.userId, ql.userId, new Date().toISOString());
    /* BPXL (không xem Ý thức em) theo dõi tay việc Trao đổi với PH: còn vai → thấy khung + nội dung Trao đổi với PH (quyền người theo dõi sẵn có); mất vai → 404, rời Đang theo dõi. */
    const bp2 = taiKhoan('bpxl2', 'scheduler'); theoDoiViec(bp2);
    const a = tuyen(bp2, 'vi_pham', mid);
    assert(a.buoc.find((b: any) => b.ten === 'TVV trao đổi với PH')?.noiDung === 'Gọi mẹ HV không nghe máy' && a.buoc[0].khongQuyen, `còn vai: ${JSON.stringify(a.buoc.map((b: any) => [b.ten, b.coNoiDung]))}`);
    assert(theoDoi(bp2).some((d) => d.khoa === String(mid)), 'còn vai → Đang theo dõi');
    conn.prepare("UPDATE user_roles SET status = 'inactive' WHERE user_id = ?").run(bp2.userId);
    const mat = loadPrincipal(bp2.userId);
    assert(ma(() => tuyen(mat, 'vi_pham', mid)) === 404 && !theoDoi(mat).length && tu.tuyenCuaViec(mat, 'bao_ph', bpId) === null, 'mất vai → 404 · không dòng · panel null');
    /* Chi nhánh khác: theo dõi tay việc của em MB nhưng chỉ có vai ở CP. */
    const cp = taiKhoan('bpxlcp', 'scheduler', 'CP'); theoDoiViec(cp);
    assert(ma(() => tuyen(cp, 'vi_pham', mid)) === 404 && !theoDoi(cp).length, 'chi nhánh khác → 404');
    /* GV ngoài lớp (vai GV ở MB, không dạy lớp em, không có mặt) → 404. */
    const gvKhac = taiKhoan('gvkhac', 'teacher');
    assert(ma(() => tuyen(gvKhac, 'vi_pham', mid)) === 404 && ma(() => tuyen(gvKhac, 'vi_pham', `em${sid}`)) === 404, 'GV ngoài lớp → 404');
    /* GVCN rời lớp (hết phân công, còn vai ở chi nhánh): đã làm bước → còn thấy khung; nội dung bước của mình đọc được, Trao đổi với PH của TVV thì không. */
    const pcIds = (conn.prepare(`SELECT id FROM teacher_assignments WHERE user_id = ? AND class_id = ? AND status = 'active'`).all(gvcn.userId, lop) as any[]).map((r) => r.id);
    conn.prepare(`UPDATE teacher_assignments SET status = 'ended' WHERE id IN (SELECT value FROM json_each(?))`).run(JSON.stringify(pcIds));
    /* Đổi GVCN thật: dòng theo dõi nguồn `gvcn` chuyển sang GVCN mới (`theoGvcnHienTai`) — ở đây lớp chưa có GVCN mới nên bỏ dòng cũ như chuyển. */
    conn.prepare(`DELETE FROM viec_theo_doi WHERE user_id = ? AND nguon = 'gvcn' AND loai = 'bao_ph' AND ref_id = ?`).run(gvcn.userId, bpId);
    try {
      const roi = loadPrincipal(gvcn.userId);
      const b = tuyen(roi, 'vi_pham', mid);
      const xl = b.buoc.find((x: any) => x.khoa === 'xu_ly'); const ph = b.buoc.find((x: any) => x.ten === 'TVV trao đổi với PH');
      assert(xl.coNoiDung && ph.khongQuyen && !('noiDung' in ph), `GVCN rời lớp: ${JSON.stringify([xl, ph])}`);
    } finally { conn.prepare(`UPDATE teacher_assignments SET status = 'active' WHERE id IN (SELECT value FROM json_each(?))`).run(JSON.stringify(pcIds)); }
  }));

  await checkAsync('TUYEN0-13 · P1-2 / P1-3: Bỏ theo dõi → người KHÁC làm bước sau → vẫn ẩn; việc N58 của tuyến đã bỏ không hiện lẻ ở nhom', () => thu(() => {
    const sid = moiEm();
    const { mid, bpId } = xuLy(sid);
    tu.boTheoDoiTuyen(gvcn, { loai: 'vi_pham', khoa: String(mid) });
    conn.prepare(`INSERT INTO viec_bao_ph_lan (viec_id, ket_qua, ngay, ghi_chu, ghi_boi, ghi_luc) VALUES (?, 'chua_lien_he', ?, 'Head gọi thử, chưa được', ?, ?)`).run(bpId, TODAY, ql.userId, new Date().toISOString());   // CV-M2: dữ liệu cũ
    conn.prepare('UPDATE discipline_measures SET updated_at = ? WHERE id = ?').run(new Date(Date.now() + 60_000).toISOString(), mid);   // người khác sửa lần xử lý
    assert(!theoDoi(gvcn).some((d) => d.khoa === String(mid)), 'người khác làm bước sau → vẫn ẩn');
    /* GVBM (theo dõi mặc định N58 của Trao đổi với PH) bỏ theo dõi tuyến → dòng Trao đổi với PH không hiện lẻ ở nhom. */
    tu.boTheoDoiTuyen(gvbm, { loai: 'vi_pham', khoa: String(mid) });
    xoaNho();
    const r = tu.voiTuyen(gvbm, gv.viecTheoDoi(gvbm));
    assert(!r.tuyen.some((d: any) => d.khoa === String(mid)) && !r.nhom.some((g: any) => [...g.mo, ...g.vuaXong].some((d: any) => d.loai === 'bao_ph' && d.refId === bpId)),
      `nhom còn việc của tuyến đã bỏ: ${JSON.stringify(r.nhom.map((g: any) => g.mo.map((d: any) => d.refId)))}`);
    tu.theoDoiLaiTuyen(gvbm, { loai: 'vi_pham', khoa: String(mid) });
    xoaNho();
    assert(tu.voiTuyen(gvbm, gv.viecTheoDoi(gvbm)).nhom.some((g: any) => g.mo.some((d: any) => d.refId === bpId)), 'theo dõi lại → nhom về');
  }));

  await checkAsync('TUYEN0-14 · P2-5 HV vào Lưu trữ: thẻ Head tự đóng "Đóng — HV vào Lưu trữ" · Tình hình "Hệ thống rút (Lưu trữ)" · không bước đang', () => thu(async () => {
    const { dongViecLuuTru } = await import('../students/dongLuuTru.ts') as any;
    const sid = moiEm();
    const vid = viPham(sid);
    const nhap = xu.deXuat(gvcn, sid, { kind: 'wl_3', violationIds: [vid], note: 'HV vi phạm nhiều lần, cần Head quyết' });
    att.addLink(gvcn, { ownerType: 'discipline_measure', ownerId: nhap.id, url: 'https://example.com/bang-chung', displayName: 'Biên bản' });
    xu.guiDeXuat(gvcn, nhap.id);
    const thId = th.guiTinhHinh(tvv, { chieu: 'tvv_gvcn', studentIds: [sid], noiDung: 'HV dạo này học thế nào ạ?' }).ids[0];
    dongViecLuuTru(null, sid, TODAY, 'luu_tru');
    conn.prepare('UPDATE students SET archived_at = ? WHERE id = ?').run(TODAY, sid);
    const a = tuyen(gvcn, 'vi_pham', nhap.id);
    assert(a.chiXem && a.ketThuc && a.buoc.some((b: any) => b.chiTiet === 'Đóng — HV vào Lưu trữ') && !a.buoc.some((b: any) => b.trangThai === 'dang' || b.trangThai === 'cho'), `lần xử lý: ${ten(a)}`);
    const b = tuyen(tvv, 'tinh_hinh', thId);
    assert(b.buoc[0].chiTiet === 'Hệ thống rút (Lưu trữ)' && b.ketThuc, `tình hình: ${JSON.stringify(b.buoc[0])}`);
  }));
}
