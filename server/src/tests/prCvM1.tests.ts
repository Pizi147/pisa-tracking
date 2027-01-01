/**
 * PHÉP KIỂM CV-M1 (kế hoạch `docs/superpowers/plans/2026-12-01-cong-viec-v30.md` mục 2; luật N93 · N104 · N106 · N107 · N108 · N109 · N110 · N112; mockup v30 mục 3 + 13 + 14):
 *  · năm nhóm + mục — bảng loại việc → nhóm › mục của ghi chú mockup mục 3 là DỮ LIỆU kiểm (`mucCuaViec` / `tabCuaViec`, mọi vai cùng một bộ);
 *  · thứ tự dòng Khẩn → lớp → quá hạn → hạn (`soSanhDongViec`, `chiaMucTab`, `dong` của máy chủ);
 *  · gộp: việc một-HV cùng mục + lớp + người + loại panel một dòng (Case một thân, Thi thật một panel); không gộp việc tay, việc chính / việc con SOS, lô;
 *  · tên việc + trường riêng (`ten`, `kyNang`, `bac`); Speaking CN khác bỏ bài quá hạn > 30 ngày.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrCvM1Tests(t: YThucTestKit) {
  const { check, assert, conn, P, TODAY, addDays } = t as any;
  const d: any = await import('../../../shared/domain/index.ts');
  const mywork: any = await import('../worklist/mywork.ts');
  const svc: any = await import('../fasttrack/attempts.ts');
  const perm: any = await import('../permissions.ts');
  console.log('\nCV-M1 · Công việc: bốn nhóm + mục, thứ tự, gộp dòng, tên việc');

  /* Ghi chú mockup v30 mục 3 (mã dòng → loại việc máy chủ → nhóm › mục). */
  const BANG: [string, Record<string, unknown>, string, string][] = [
    ['C1', { group: 'score', key: 'score:1', kind: 'mock' }, 'case-hoc-thuat', 'cham-test'],
    ['C2', { group: 'score', key: 'score:2', kind: 'final' }, 'case-hoc-thuat', 'cham-test'],
    ['C3', { group: 'score', key: 'score:3', kind: 'checkpoint' }, 'case-hoc-thuat', 'cham-test'],
    ['C4', { group: 'score', key: d.KHOA_CHAM_SPEAKING }, 'case-hoc-thuat', 'cham-cheo'],
    ['T1', { group: 'missing_data', key: 'moc:5' }, 'ho-so', 'lich-mt'],
    ['T3', { group: 'missing_data', key: 'mt-thi:6' }, 'ho-so', 'mt-thi'],   // Đợt 8 (chủ SP 23/12): mục riêng "MT sau ngày thi"
    ['K1', { group: 'cause', key: 'cause:1' }, 'case-hoc-thuat', 'mo-ta'],
    ['K2', { group: 'ghi_nhan_xet', key: 'ghi_nhan_xet:1' }, 'case-hoc-thuat', 'mo-ta'],
    ['K3', { group: 'xem_nx_s', key: 'xem_nx_s:1' }, 'case-hoc-thuat', 'mo-ta'],
    ['K4', { group: 'xac_nhan_pa', key: 'xnpa:1' }, 'case-hoc-thuat', 'pa'],
    ['K6', { group: 'no_plan', key: 'support:1' }, 'case-hoc-thuat', 'pa'],
    ['K7', { group: 'ghi_ket_qua_pa', key: 'action:1' }, 'case-hoc-thuat', 'kq-pa'],
    ['K9', { group: 'mini_test', key: 'minitest:1' }, 'case-hoc-thuat', 'kq-pa'],
    ['K10', { group: 'no_owner', key: 'owner:1' }, 'ho-so', 'phan-cong'],
    ['Y1', { group: 'yt_xu_ly', key: 'yt_xu_ly:1' }, 'y-thuc', 'vi-pham'],
    ['Y2', { group: 'yt_thuc_hien', key: 'yt_thuc_hien:1' }, 'y-thuc', 'vi-pham'],
    ['Y3', { group: 'khai_bac', key: 'khai_bac:1' }, 'y-thuc', 'vi-pham'],
    ['Y5', { group: 'yt_hoi_tinh_hinh', key: 'tinh_hinh:1' }, 'case-hoc-thuat', 'tinh-hinh'],
    ['Y6a', { group: 'yt_tra_lai', key: 'tra_lai:1' }, 'y-thuc', 'vi-pham'],
    ['N91', { group: 'phoi_hop_sos', key: 'sos_cha:1' }, 'case-hoc-thuat', 'phoi-hop'],
    ['Y8', { group: 'bao_ph_yt', key: 'baoph:1' }, 'y-thuc', 'bao-ph'],
    ['B6', { group: 'bao_ph_yt', key: 'baoph:2', nhomChuyenLop: { lopId: 1, ma: 'MB FOU 23' } }, 'ho-so', 'chuyen-lop'],
    ['Y9', { group: 'phoi_hop_tvv', key: 'phoi_hop_tvv:1' }, 'y-thuc', 'bao-ph'],
    ['Y10a', { group: 'nhan_tin', key: 'nhan_tin:1' }, 'ho-so', 'chuyen-lop'],
    ['M2', { group: 'meeting_xep_lich', key: 'meeting_xep_lich:1' }, 'case-hoc-thuat', 'phoi-hop'],
    ['M3', { group: 'meeting_ket_qua', key: 'meeting_ket_qua:1' }, 'case-hoc-thuat', 'phoi-hop'],
    ['R1', { group: 'bao_cao_ph', key: 'bc-ph:1:2:3' }, 'van-hanh', 'bc-ph'],
    ['H1', { group: 'ky_vong_dau_ra', key: 'kyvong:1' }, 'case-hoc-thuat', 'ky-vong'],
    ['H2', { group: 'chot_len_ft', key: 'chotft:1' }, 'ho-so', 'lo-trinh'],
    ['H5', { group: 'thi_that', key: 'thi_that:1' }, 'ho-so', 'thi-that'],
    ['H6', { group: 'buoc_tiep', key: 'buoc_tiep:1' }, 'ho-so', 'thi-that'],
    ['H7', { group: 'ban_giao', key: 'ban_giao:1' }, 'ho-so', 'chuyen-lop'],
    ['H8', { group: 'ban_giao', key: 'ban_giao_mon:1:reading' }, 'ho-so', 'chuyen-lop'],
    ['S1', { group: 'bo_sung_ho_so', key: 'bo_sung:1' }, 'ho-so', 'bo-sung'],
    ['V1', { group: 'mgmt', key: 'mgmt:1' }, 'van-hanh', 'khac'],   // N427 (chủ SP 24/12): bỏ mục "Việc được giao" — việc tay không hạng mục nằm ở Khác của Vận hành
    ['V2', { group: 'mgmt', key: 'mgmt:2', hangMuc: 'vi-pham' }, 'y-thuc', 'vi-pham'],
  ];

  check('CVM1-1 · bảng mockup mục 3: mỗi loại việc đúng nhóm › mục (cây Đợt 39a-1); bốn nhóm cho mọi vai; nhãn nhóm / mục mới', () => {
    const sai = BANG.filter(([, it, n, m]) => d.mucCuaViec(it) !== m || d.tabCuaViec(it) !== n || d.nhomCuaViec(it) !== n)
      .map(([ma, it, n, m]) => `${ma}: ${d.tabCuaViec(it)} › ${d.mucCuaViec(it)} (cần ${n} › ${m})`);
    assert(!sai.length, sai.join(' · '));
    assert(d.TAB_CV.join() === 'case-hoc-thuat,y-thuc,ho-so,van-hanh', `nhóm: ${d.TAB_CV.join()}`);
    assert(d.TAB_CV.map((k: string) => d.nhanTabCv(k)).join(' · ') === 'Học thuật · Ý thức & PH · Hồ sơ & lộ trình · Vận hành', 'tên nhóm');
    assert(d.nhanMucCv('cham-cheo') === 'Speaking chung' && d.nhanMucCv('ky-vong') === 'Xét kỳ vọng sau lên FT' && d.nhanMucCv('khac') === 'Khác', 'tên mục');
    /* Link cũ (chuông, hướng dẫn) → nhóm mới chứa mục đó. */
    assert(d.tabTuThamSo('cham-cheo') === 'case-hoc-thuat' && d.tabTuThamSo('xep-lich') === 'case-hoc-thuat' && d.tabTuThamSo('sau-thi') === 'ho-so' && d.tabTuThamSo('y-thuc') === 'y-thuc', 'tab cũ');
    /* Hạng mục việc tay: khoá cũ đổi sang mục mới, mục chỉ máy sinh không giao tay được. */
    assert(d.chuanHangMuc('tra-lai') === 'vi-pham' && d.chuanHangMuc('bao-ph-test') === 'bao-ph' && d.laHangMucCv('xep-lich') && !d.laHangMucCv('cham-cheo') && !d.laHangMucCv('lich-mt'), 'hạng mục');
  });

  const v = (o: Record<string, unknown>) => ({
    key: 'k', group: 'cause', urgency: 'normal', due: '2026-09-20', studentId: 1, studentName: 'An', classId: 10, classCode: 'MB FT 101', cn: 1,
    khung: 'ft', ownerId: 7, owner: null, mine: true, tieuDe: 't', contextLabel: 'MT2', count: null, href: '/x', actionLabel: 'a', statusLabel: 's', reason: 'r',
    level: null, attemptId: null, attemptNo: null, caseId: 1, ...o,
  });
  const nhan = (g: string) => g;

  check('CVM1-2 · thứ tự dòng (N135, sửa N109 ⑤): Khẩn → quá hạn → hạn sớm → cùng hạn theo lớp; Chấm Speaking chung đầu', () => {
    const ds = [
      v({ key: 'a', classCode: 'MB FT 102', urgency: 'overdue', due: '2026-09-01' }),
      v({ key: 'b', classCode: 'MB FT 101', due: '2026-09-30' }),
      v({ key: 'c', classCode: 'MB FT 101', urgency: 'overdue', due: '2026-09-10' }),
      v({ key: 'd', classCode: null, classId: null, urgency: 'overdue', due: '2026-08-01' }),
      v({ key: 'e', classCode: 'MB FT 109', khan: true }),
      v({ key: 'f', classCode: 'MB FT 101', urgency: 'today', due: '2026-09-14' }),
      v({ key: d.KHOA_CHAM_SPEAKING, classCode: null, classId: null }),
    ];
    const thu = [...ds].sort(d.soSanhDongViec).map((x) => x.key).join();
    assert(thu === `${d.KHOA_CHAM_SPEAKING},e,d,a,c,f,b`, thu);
    const muc = d.chiaMucTab(ds.filter((x) => x.key !== d.KHOA_CHAM_SPEAKING));
    assert(muc.length === 1 && muc[0].key === 'mo-ta' && muc[0].items.map((x: any) => x.key).join() === 'e,d,a,c,f,b' && muc[0].quaHan === 3, JSON.stringify(muc.map((m: any) => [m.key, m.items.map((x: any) => x.key)])));
  });

  check('CVM1-3 · gộp (N109 ⑥, N332): Case chỉ gộp khi giống hết — loại việc, kỹ năng, lớp, MT, loại PA, người (Kết quả PA thêm cùng hạn — N273 c17); không gộp Thi thật (Đợt 16), việc tay, SOS chính / con, lô, khác người', () => {
    const ds = [
      v({ key: 'cause:1', group: 'cause', studentId: 1, studentName: 'An', due: '2026-09-20', kyNang: ['L'], sos: 1 }),
      v({ key: 'xem_nx_s:2', group: 'xem_nx_s', studentId: 2, studentName: 'Bình', due: '2026-09-16', kyNang: ['S'], sos: 3, khan: true }),
      v({ key: 'cause:10', group: 'cause', studentId: 10, studentName: 'Chi', due: '2026-09-17', kyNang: ['L'], sos: 3, khan: true }),
      v({ key: 'cause:11', group: 'cause', studentId: 11, studentName: 'Dung', due: '2026-09-21', kyNang: ['R'] }),
      v({ key: 'support:3', group: 'no_plan', studentId: 3, due: '2026-09-18' }),
      v({ key: 'xnpa:4', group: 'xac_nhan_pa', studentId: 4, chonPa: true, due: '2026-09-19' }),
      v({ key: 'action:5', group: 'ghi_ket_qua_pa', studentId: 5, due: '2026-09-15' }),
      v({ key: 'action:6', group: 'ghi_ket_qua_pa', studentId: 6, due: '2026-09-29' }),
      v({ key: 'thi_that:7', group: 'thi_that', studentId: 7, due: null }),
      v({ key: 'buoc_tiep:8', group: 'buoc_tiep', studentId: 8, due: '2026-09-25' }),
      v({ key: 'mgmt:1', group: 'mgmt', studentId: 1 }), v({ key: 'mgmt:2', group: 'mgmt', studentId: 2 }),
      v({ key: 'meeting_xep_lich:1', group: 'meeting_xep_lich', studentId: 1 }), v({ key: 'meeting_xep_lich:2', group: 'meeting_xep_lich', studentId: 2 }),
      v({ key: 'sos_cha:1', group: 'phoi_hop_sos', studentId: 1 }), v({ key: 'sos_cha:2', group: 'phoi_hop_sos', studentId: 2 }),
      v({ key: 'bc-ph:1', group: 'bao_cao_ph', studentId: null }), v({ key: 'bc-ph:2', group: 'bao_cao_ph', studentId: null }),
      v({ key: 'cause:9', group: 'cause', studentId: 9, ownerId: 8 }),
    ];
    const r = d.gopViecTheoLop(ds, nhan);
    const gop = r.filter((x: any) => x.con);
    const con = (k: string) => gop.find((x: any) => x.con.some((c: any) => c.key === k))?.con.map((c: any) => c.key).sort().join() ?? null;
    assert(con('cause:1') === 'cause:1,cause:10', `Mô tả Case cùng kỹ năng: ${con('cause:1')}`);
    assert(con('xem_nx_s:2') === null && con('cause:11') === null, `N332: khác loại việc / khác kỹ năng không gộp: ${con('xem_nx_s:2')} · ${con('cause:11')}`);
    assert(con('support:3') === null && con('xnpa:4') === null, `N332: Thêm PA và Chọn PA không gộp: ${con('support:3')}`);
    assert(con('action:5') === null && con('action:6') === null, `N273 c17: Kết quả PA hai hạn khác → hai dòng riêng: ${con('action:5')}`);
    for (const k of ['thi_that:7', 'buoc_tiep:8', 'mgmt:1', 'meeting_xep_lich:1', 'sos_cha:1', 'bc-ph:1', 'cause:9']) assert(con(k) === null, `${k} không được gộp`);
    assert(gop.length === 1 && r.length === 1 + 17 /* Đợt 16: thi_that:7, buoc_tiep:8 đứng riêng; N273 c17: hai Kết quả PA khác hạn thành hai dòng lẻ; N332: xem_nx_s:2, cause:11, support:3, xnpa:4 đứng riêng */, `số dòng ${r.length}, gộp ${gop.length}`);
    const g = gop.find((x: any) => x.con.some((c: any) => c.key === 'cause:1'));
    assert(g.due === '2026-09-17' && d.laKhan(g) && g.sos === undefined && JSON.stringify(g.demSos) === '{"1":1,"3":1}' /* N585: khác mức → số HV từng mức */ && g.kyNang.join() === 'L' && g.count === 2, `dòng gộp: hạn ${g.due} · khẩn ${g.khan} · SOS ${JSON.stringify(g.demSos ?? g.sos)} · ${g.kyNang}`);
    assert(g.tieuDe.startsWith('cause · MB FT 101 · 2 HV'), `tên dòng gộp = tên loại việc: ${g.tieuDe}`);
    assert(r[0].key === 'xem_nx_s:2' && r[1] === g, 'dòng khẩn đứng đầu, hạn sớm trước');
  });

  check('CVM1-4 · tên việc + trường riêng (N109 ① ③, N112): tên ngắn không vai, kỹ năng L · R · W · S · G', () => {
    const ten = (o: Record<string, unknown>) => d.tenNganViec({ key: 'k', ...o });
    assert(ten({ group: 'yt_thuc_hien' }) === 'Thực hiện xử lý' && ten({ group: 'yt_tra_lai' }) === 'Sửa vi phạm' && ten({ group: 'meeting_ket_qua' }) === 'Kết quả meeting với HV' && ten({ group: 'meeting_ket_qua', xuLyId: 1 }) === 'Kết quả meeting với PH'
      && ten({ group: 'bao_ph_yt', nhomChuyenLop: { lopId: 1 } }) === 'Trao đổi với PH' && ten({ group: 'bao_ph_yt' }) === null && ten({ group: 'cause' }) === null, 'tên ngắn');
    assert(d.kyHieuKyNang('FT', 'listening', 'writing1', 'writing2', 'speaking').join(' ') === 'L W S', 'FT: W1 / W2 → W');
    assert(d.kyHieuKyNang('FOU', 'writing', 'speaking').join(' ') === 'G+V P' /* Đợt 81c: tên môn như bảng điểm */ && d.kyHieuKyNang('PET', 'listening_speaking').join(' ') === 'L S' && !d.kyHieuKyNang('PRE', 'tong_hop').length, 'FOU G+V, P · môn gộp · Tổng hợp');
    assert(mywork.GROUP_META.ky_vong_dau_ra.label === 'Xét kỳ vọng sau lên FT' && mywork.GROUP_META.yt_thuc_hien.label === 'Thực hiện xử lý' && mywork.GROUP_META.yt_tra_lai.label === 'Sửa vi phạm', 'tên loại việc');
  });

  check('CVM1-5 · /my-work thật (QL "Tất cả", GVCN): mọi dòng có nhóm trong năm nhóm; `dong` theo thứ tự Khẩn → lớp → hạn; Case / Nhập điểm có kỹ năng; Ý thức có bậc', () => {
    for (const [ten, w] of [['QL tat-ca', mywork.myWork(P.mbManager, { nguoi: 'tat-ca' })], ['GVCN', mywork.myWork(P.coreTeacher)]] as const) {
      const dong = w.dong as any[];
      assert(dong.length > 0, `${ten}: không có việc`);
      assert(dong.every((x) => d.TAB_CV.includes(d.tabCuaViec(x))), `${ten}: dòng ngoài năm nhóm`);
      const lech = dong.findIndex((x, i) => i > 0 && d.soSanhDongViec(dong[i - 1], x) > 0);
      assert(lech < 0, `${ten}: dòng ${lech} sai thứ tự (${dong[lech - 1]?.key} › ${dong[lech]?.key})`);
      const items = w.items as any[];
      const caseKhongKn = items.filter((x) => ['cause', 'ghi_nhan_xet', 'xac_nhan_pa', 'no_plan', 'ghi_ket_qua_pa'].includes(x.group) && !x.kyNang?.length);
      assert(!caseKhongKn.length, `${ten}: việc Case thiếu kỹ năng: ${caseKhongKn.map((x) => x.key).slice(0, 3)}`);
      assert(items.filter((x) => x.group === 'score' && x.kns?.length).every((x) => x.kyNang?.length || x.kns.every((k: string) => k === 'tong_hop')), `${ten}: Nhập điểm thiếu kỹ năng`);
      assert(items.filter((x) => x.group === 'yt_xu_ly' || x.group === 'yt_thuc_hien').every((x) => typeof x.bac === 'string' && x.bac), `${ten}: Ý thức thiếu bậc`);
    }
  });

  /* PTA 02/12 "gộp hiển thị không đổi số": badge (summary.viec · canLamNgay = chuông) MỌI tài khoản trên seed bằng số đo bằng mã main trước CV-M1. */
  /* YT-3 (N91 một mô hình, PTA 02/12): GVCN (7) 32 → 37 (trên main sau N131) — đổi CÓ CHỦ Ý: dòng lô "n HV · việc" (1 đơn vị) thành mỗi HV một việc con (1 đơn vị mỗi việc); việc chính không cộng đôi. */
  /* N140 PR-A2 (chủ SP 06/12): GV S (9) 17 → 18 — đổi CÓ CHỦ Ý: 4 Case demo bàn giao sau kỳ cuối CHỜ GV S nhận — việc Case của 4 Case đó thay bằng 4 dòng "Nhận Case". */
  /* N219 A3 (chủ SP 13/12 "ở lại GV cũ hết"): GV 7 36/14 → 37/15, GV 10 13/9 → 12/8 — đổi CÓ CHỦ Ý: HV 93 chuyển MB FT 101 → 102 ngày 12/09, trước hạn Xử lý vi phạm 16/09
     → việc `yt_xu_ly:93` ở GVCN lớp cũ (GV 7), không về GVCN mới (GV 10). */
  /* N219 A5 · N206 Q2 (chủ SP 11/12): Head 2 17 → 15, CX 33 7 → 5 — đổi CÓ CHỦ Ý: Kết quả meeting chỉ sinh khi Xếp lịch họp xong; seed xếp lịch một nửa Meeting.
     N206 Q3: GV 7 37 → 34 — "SOS · HV" của GVCN đã hết việc con rời Công việc (chỉ ở Đang theo dõi). */
  /* N206 Q7 (chủ SP 11/12): TVV 27 / 28 10 → 7, 30 5 → 4 — Kết quả Progress chờ Báo cáo PH của HV (seed chưa viết). */
  /* N273 c4 PR-57 (chủ SP 18/12): Head 2 16 → 18 — Kết quả meeting sinh cùng Xếp lịch (bỏ N206 Q2); TVV 27 12 → 16, 28 11 → 17 — Kết quả Progress không chờ Báo cáo PH (bỏ N206 Q7). Đổi CÓ CHỦ Ý. */
  const BADGE_TRUOC = '2:28/7 3:6/0 4:3/0 5:3/0 6:4/1 7:37/15 8:19/10 9:17/7 10:10/6 11:4/3 12:3/1 13:1/1 14:2/1 15:2/0 16:2/1 17:1/1 18:2/1 19:3/0 20:3/1 21:2/2 23:3/0 24:1/0 25:3/0 26:16/0 27:18/0 28:1/0 29:5/3 30:1/0 31:4/2 32:6/0';   // PR-34 (PTA rà #3066, N246 mỗi em một việc): Vi phạm / Đã thực hiện / Hỏi tình hình đếm từng việc (`DEM_TUNG_VIEC`) — GVCN 7 dòng gộp yt_xu_ly nhiều HV không còn đếm 1: 34/15 → 39/20 — đổi có chủ ý (trước 7:34/15)   // N246 (chủ SP 17/12): vi phạm chưa xử lý vào Công việc — GVCN 11 thêm một việc "Vi phạm chờ GVCN quyết" (quá hạn 5 ngày → cần làm ngay) — đổi có chủ ý (trước: 11:4/2)   // N234 PR-C (chủ SP 16/12): Admin 26 có 3 dòng theo dõi Báo cáo PH (`bc_ph_dot`), 0 cần làm ngay — không tính quá hạn / gần hạn — đổi có chủ ý (trước: không có 26)   // N223 C3 (chủ SP 15/12, PTA chốt): Trao đổi với PH mỗi em đếm 1 — lô Progress / Trao đổi gia đình (bỏ `gopNguon`) không còn đếm 1 cho cả lớp: TVV 27 7 → 12, 28 7 → 11, Head 2 15 → 16 — đổi có chủ ý (trước 2:15/7 27:7/0 28:7/0)   // N204 C (H1, chủ SP 11/12): Head 2 30 → 17 — 13 việc chính Chuyển lớp lẻ thành MỘT khung chỉ ở Đang theo dõi (không vào danh sách đang làm / badge)   // N193 (chủ SP 10/12): Báo PH chuyển lớp gộp theo LỚP MỚI × tuần vào — TVV 27 / 28: FOU 22 + FOU 23 → BE 09 cùng W4 SEP thành một dòng (11 → 10); Head 2: lô FOU 25 → BE 05 có hai tuần vào (W3 / W4) thành hai dòng (29 → 30) — đổi có chủ ý (trước 2:29/7 27:11/0 28:11/0)   // S3 L30 / L31 + XM-1 L33 (09/12): QL (2) +13 việc chính Chuyển lớp / Đổi GV của lệnh seed (người phụ trách = người ra lệnh); GV 7 +1 làm ngay (hạn bàn giao Chủ nhật tuần ra lệnh) — tắt việc chính + hạn cũ trong bản dựng → trùng số cũ. L46 (07/12): Case MT3 seed thành Case tạm → GV 7 bớt 1 việc (37 → 36). N148 (06/12): canLamNgay = quá hạn + gần hạn (mucHan 'sap', ≤ 2 ngày) — số việc không đổi, số cần làm ngay tăng có chủ ý (trước 7:37/8 8:24/5 9:17/3 10:13/5 13:1/0 20:2/0 21:2/0 30:5/1 32:3/1)   // lỗi cẩm nang 03/12: seed chốt lại 3 Nhận thông tin Monbay từ Head (2) sang BPXL Monbay (33) — đổi có chủ ý   // YT-3 (N91 một mô hình): GVCN 7 đếm việc con Phối hợp theo từng HV (trước 7:32/8 — một dòng lô lớp × việc)   // N131 (02/12): việc Mini Test (= Kết quả PA lần cuối) chỉ hiện từ ngày buổi cuối — đổi có chủ ý   // đo bằng mã main 02/12 (id:viec/canLamNgay) · PR-B: GVCN (7) bớt 1 dòng "Xác nhận" Meeting CX trùng với hai phần Meeting · VH3 ⑬ (N128 L11): TVV 27 / 28 bớt 1 việc Bổ sung hồ sơ — HV KCK không còn thiếu Target (trước 27:12/0 28:12/0) · VH3 (N128 ①): GVBM 8 / 9 bớt 1 việc Bàn giao môn của HV bảo lưu (trước 8:25/5 9:18/3) · N269 ⑤ (chủ SP 18/12): dòng gộp Phương án / Kết quả PA = MỘT (7: 39→37, 9: 18→17)
  /* PR-75 (N280 ②, chủ SP 19/12): việc Trao đổi với PH chỉ gộp cùng loại — HV có hai loại (SOS + Vi phạm, Progress + Vi phạm) thành hai việc: TVV 28 18 → 19, 30 4 → 5 (đổi có chủ ý). */
  /* PR-78 (N282): Meeting CX seed (lần xử lý 10) Head duyệt → sinh Xếp lịch họp (BPXL 33: 5 → 6) + Kết quả meeting (người 2: 18 → 19) — đổi có chủ ý. */
  /* PR-70 (N278 ②): Head duyệt = xong, không còn "Đã thực hiện · PH dự" tự xong việc Trao đổi với PH của Meeting CX seed → người 28 17 → 18 (đổi có chủ ý). */
  /* PR-54 (N273 c14, chủ SP 18/12): việc vi phạm của HV seed đã chuyển lớp về GVCN lớp đang học — GV 7 37/20 → 36/19, GV 10 12/8 → 13/9 (đổi có chủ ý). */
  /* Đợt 11 (N331, N332) — đổi CÓ CHỦ Ý, đã so từng dòng với nhánh 10a: việc Case khác kỹ năng / loại việc / MT không gộp nữa, mỗi dòng đếm MỘT (N269 ⑤ số = số dòng)
     → GV 7 +3 −1, 9 +2, 20 +1, 32 +1. MT2 của HV seed đủ điểm, không SOS → việc MT1 tự đóng "Thay bởi MT2": GV 7 −1 (việc chính SOS), TVV 28 −1 (Trao đổi với PH). */
  /* Đợt 33a (N472): seed không còn tài khoản Head tutor (id 25) → id 26–33 lùi thành 25–32; số từng người giữ nguyên. Các dòng ghi chú trên dùng id cũ. */
  /* Đợt 36a — đổi CÓ CHỦ Ý: 19 HV FT của seed thiếu MT (đúng số "Chưa đủ MT" từng lớp ở Kế hoạch Test) thành việc "Xếp lịch MT" của Head: người 2 19 → 29, 3 1 → 6, 5 0 → 3, 6 3 → 4. */
  /* Đợt 47a (N500) — đổi CÓ CHỦ Ý: bỏ việc "Nhập điểm MT cũ" (không hạn) → GVCN 7 38/20 → 37/20; người khác giữ. */
  /* Đợt 39a-2 — đổi CÓ CHỦ Ý (phiếu 39a ý 3): bài L R W thi TUẦN NÀY chưa là việc Chấm Test → GV 7 37 → 33, 8 24 → 20, 10 13 → 12, 11 5 → 4, 15 4 → 3; số cần làm ngay giữ nguyên. */
  /* Đợt 41a — đổi CÓ CHỦ Ý (N480 ⑥): bài quá 30 ngày đếm từ tuần thi, không từ hạn chấm → MT1 thi W1 JUL, W4 JUL và Final W4 JUL rời Công việc: GV 7, 8, 10 mỗi người −2, 15 −1 (đều là việc quá hạn). */
  /* Đợt 55c — đổi CÓ CHỦ Ý (N524): kết quả họp vi phạm về CX toàn hệ thống trước → Head 2 29 → 28, CX 24 có 1. */
  /* Đợt 43b (43b thay N140) — đổi CÓ CHỦ Ý: 4 Case của 2 HV sang MB BE 05 thuộc GV 9 ngay, hết 2 dòng "Nhận Case" → GV 9 19 → 17; số cần làm ngay giữ. */
  /* Đợt 62b (N539 ③) — đổi CÓ CHỦ Ý: hai Case của seed đã xong mọi PA có việc Thêm PA → GV 17 0 → 1, GV 18 1 → 2 (đều quá hạn). */
  /* Đợt 71m (N480 ①) — đổi CÓ CHỦ Ý, đã so JSON từng dòng với main 17b9ea181: hạn Mô tả Case, Xác nhận PA 16/09 → Chủ nhật 20/09 nên chưa gần hạn (≤ 2 ngày) → số cần làm ngay GV 7 18 → 15, 8 11 → 10, 9 8 → 7, 10 7 → 6; số việc giữ. */
  /* Đợt 76c (N583) — đổi CÓ CHỦ Ý: việc chính SOS và việc con của cùng người là hai việc → GVCN 7 31 → 37, 8 18 → 19, 19 2 → 3 (đúng số việc con của họ); số cần làm ngay giữ. */
  check('CVM1-7 · đếm (PTA 02/12): badge mọi tài khoản seed trước CV-M1 = sau — dòng gộp mới không đổi số; chuông cùng số', () => {
    const ids = (conn.prepare(`SELECT u.id FROM users u WHERE u.status = 'active' AND u.deleted_at IS NULL AND EXISTS (SELECT 1 FROM user_roles ur WHERE ur.user_id = u.id AND ur.status = 'active') ORDER BY u.id`).all() as any[]).map((r) => r.id as number);
    const so = ids.map((id) => { const w = mywork.myWork(perm.loadPrincipal(id)); return w.summary.viec ? `${id}:${w.summary.viec}/${w.summary.canLamNgay}` : null; }).filter(Boolean).join(' ');
    assert(so === BADGE_TRUOC, `badge lệch:
${so}`);
    for (const id of ids.slice(0, 40)) {
      const w = mywork.myWork(perm.loadPrincipal(id));
      const ch = d.gomViecChuong(w.dong ?? []);
      assert(ch.reduce((n: number, g: any) => n + g.n, 0) === (w.summary.viec ?? 0), `user ${id}: chuông ≠ badge`);
    }
  });

  check('CVM1-6 · Speaking CN khác (N104): bài chờ chấm quá 30 ngày từ tuần thi (N480 ⑥) không vào hàng đợi; ≤ 30 ngày vẫn vào', () => {
    const gvS = (conn.prepare(`SELECT ta.user_id AS id FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id WHERE ta.skill = 'speaking' AND ta.status = 'active'
      AND c.branch_id = (SELECT id FROM branches WHERE code = 'MB') ORDER BY ta.id LIMIT 1`).get() as any)?.id;
    assert(gvS, 'dữ liệu demo: cần GV Speaking MB');
    const p = perm.loadPrincipal(gvS);
    const r = (svc.baiChamSpeaking(p, TODAY, null, true).rows as any[]).find((x) => x.cho && x.cell.deadline && x.cell.weekStart);
    assert(r, 'dữ liệu demo: cần bài S chờ chấm ở chi nhánh khác');
    const co = (ngay: string) => (svc.baiChamSpeaking(p, ngay, null, true).rows as any[]).some((x) => x.attemptId === r.attemptId && x.cho);
    const cn = addDays(String(r.cell.weekStart).slice(0, 10), 6);   // Chủ nhật tuần thi
    assert(co(addDays(cn, 30)), 'đúng 30 ngày vẫn phải vào');
    assert(!co(addDays(cn, 31)), '31 ngày vẫn còn trong hàng đợi CN khác');
  });
}
