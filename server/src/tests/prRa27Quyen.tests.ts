/**
 * PR-27 (rà toàn web 16/12 — đề xuất A1, A8) — quyền máy chủ.
 *  A1 · liên hệ phụ huynh lọc ở MÁY CHỦ (`locLienHe` / `xemPhCua`, shared/domain/lienHe.ts): vai không nhập liên hệ (GV, BPXL) gọi mọi đường GET
 *       (không tham số + lớp / em trong phạm vi) → không có tên / quan hệ / SĐT PH nào trong JSON; TVV / QL / Admin vẫn có ở hồ sơ, danh sách lớp.
 *  A8 · ma trận quyền: GV · TVV · BPXL · Admin (chi nhánh MB) × MỌI đường có tham số trong bảng routes (`api.stack`, lấy tự động) × đối tượng chi nhánh HD
 *       trong seed → 403 / 404. Đường mới chưa xếp loại → phép kiểm đỏ (phải thêm vào `DOI_TUONG_CUA` hoặc `MIEN` kèm lý do).
 * Quy ước "kiểm phạm vi trước, đầu vào sau" (CODE_MAP.md): đường GHI gửi thân rỗng `{}` — 400 (đầu vào) trước 403 nghĩa là lộ đối tượng có tồn tại → đỏ.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

type Vai = 'GV' | 'TVV' | 'BPXL' | 'Admin';

export async function runPrRa27QuyenTests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, P } = t;
  const { api } = await import('../routes/index.ts');
  const { createApp } = await import('../app.ts');
  const { can, loadPrincipal, vaiPhVoiEm, vaiVoiEm } = await import('../permissions.ts');
  const { PERMISSIONS, coONhapLienHe } = await import('../../../shared/domain/index.ts');
  console.log('\nPR-27 · Quyền máy chủ: lọc liên hệ PH (A1) · ma trận quyền tự động (A8)');

  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a)[0] as any;
  const HD = one(`SELECT id FROM branches WHERE code = 'HD'`).id as number;
  const MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  /* Em CHỈ có ghi danh ở lớp chi nhánh HD (không lớp cũ ở MB). */
  const EM = (cot: string) => `${cot} IN (SELECT e.student_id FROM enrollments e JOIN classes c ON c.id = e.class_id GROUP BY e.student_id HAVING MIN(c.branch_id = ${HD}) = 1)`;
  /** Tài khoản chỉ có vai `key` ở MB (không kiêm chi nhánh khác). */
  const chiMb = (key: string) => (conn.prepare(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = ? AND ur.branch_id = ? AND ur.status = 'active'
      AND NOT EXISTS (SELECT 1 FROM user_roles u2 WHERE u2.user_id = ur.user_id AND u2.status = 'active' AND (u2.branch_id IS NULL OR u2.branch_id != ?)) ORDER BY ur.user_id`).all(key, MB, MB) as any[]).map((r) => r.id as number);

  /* ------------------------------------------------------------------ đối tượng chi nhánh HD (ngoài phạm vi mọi vai MB) */
  const SQL_DT: Record<string, string> = {
    lop: `SELECT id FROM classes WHERE branch_id = ${HD} ORDER BY id`,
    em: `SELECT id FROM students s WHERE ${EM('s.id')} ORDER BY id`,
    chuKy: `SELECT id FROM learning_cycles WHERE ${EM('student_id')} ORDER BY id`,
    luot: `SELECT id FROM assessment_attempts WHERE ${EM('student_id')} ORDER BY id`,
    caseSos: `SELECT sc.id FROM sos_cases sc JOIN assessment_attempts a ON a.id = sc.attempt_id WHERE ${EM('a.student_id')} ORDER BY sc.id`,
    bienPhap: `SELECT ci.id FROM case_interventions ci JOIN sos_cases sc ON sc.id = ci.case_id JOIN assessment_attempts a ON a.id = sc.attempt_id WHERE ${EM('a.student_id')} ORDER BY ci.id`,
    theoDoiPa: `SELECT f.id FROM case_followups f JOIN sos_cases sc ON sc.id = f.case_id JOIN assessment_attempts a ON a.id = sc.attempt_id WHERE ${EM('a.student_id')} ORDER BY f.id`,
    lenhChuyen: `SELECT id FROM lenh_chuyen_lop WHERE ${EM('student_id')} ORDER BY id`,
    yeuCau: `SELECT id FROM yeu_cau_duyet WHERE chi_nhanh_id = ${HD} OR ${EM('hoc_vien_id')} ORDER BY id`,
    xuLy: `SELECT id FROM discipline_measures WHERE ${EM('student_id')} ORDER BY id`,
    viPham: `SELECT id FROM violations WHERE ${EM('student_id')} ORDER BY id`,
    phoiHop: `SELECT id FROM sos_coordination_actions WHERE ${EM('student_id')} ORDER BY id`,
    baoPh: `SELECT id FROM viec_bao_ph WHERE ${EM('student_id')} ORDER BY id`,
    tinhHinh: `SELECT id FROM tinh_hinh_hoc_tap WHERE ${EM('student_id')} ORDER BY id`,
    traLai: `SELECT id FROM vi_pham_tra_lai WHERE ${EM('student_id')} ORDER BY id`,
    banGiaoGv: `SELECT id FROM ban_giao_gv WHERE class_id IN (SELECT id FROM classes WHERE branch_id = ${HD}) ORDER BY id`,
    sExpert: `SELECT id FROM s_expert WHERE ${EM('student_id')} ORDER BY id`,
    baiTrenLop: `SELECT id FROM bai_tren_lop WHERE ${EM('student_id')} ORDER BY id`,
    tep: `SELECT id FROM attachments WHERE owner_type = 'discipline_measure' AND owner_id IN (SELECT id FROM discipline_measures WHERE ${EM('student_id')}) ORDER BY id`,
    miniTest: `SELECT id FROM mini_test WHERE ${EM('student_id')} ORDER BY id`,
    vanHanh: `SELECT id FROM tasks WHERE branch_id = ${HD} ORDER BY id`,
    khungLap: `SELECT id FROM khung_lap WHERE branch_id = ${HD} ORDER BY id`,
    nhomVanHanh: `SELECT id FROM task_groups WHERE branch_id = ${HD} ORDER BY id`,
    meetingPhan: `SELECT id FROM meeting_phan WHERE branch_id = ${HD} ORDER BY id`,
    nhanTin: `SELECT id FROM viec_nhan_tin WHERE branch_id = ${HD} ORDER BY id`,
    baoCaoDv: `SELECT ur.id FROM unit_reports ur JOIN reporting_units ru ON ru.id = ur.reporting_unit_id WHERE ru.branch_id = ${HD} ORDER BY ur.id`,
    donVi: `SELECT id FROM reporting_units WHERE branch_id = ${HD} ORDER BY id`,
    gv: `SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id AND r.key = 'teacher' WHERE ur.branch_id = ${HD} AND ur.status = 'active'
           AND NOT EXISTS (SELECT 1 FROM user_roles u2 WHERE u2.user_id = ur.user_id AND u2.branch_id = ${MB}) ORDER BY ur.user_id`,
    taiKhoan: `SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id AND r.key = 'manager' WHERE ur.branch_id = ${HD} ORDER BY ur.user_id`,
    chiNhanh: `SELECT ${HD} AS id`,
    tin: `SELECT n.id FROM notifications n WHERE n.user_id IN (SELECT user_id FROM user_roles WHERE branch_id = ${HD}) ORDER BY n.id`,
    tutor: `SELECT id FROM tutors ORDER BY id`,
    tutorNx: `SELECT id FROM tutor_nhan_xet ORDER BY id`,
    binhLuan: `SELECT id FROM viec_binh_luan ORDER BY id`,
    thungRac: `SELECT id FROM thung_rac WHERE branch_id = ${HD} ORDER BY id`,
  };
  /* Đợt 98: seed chưa có việc lặp — dựng một việc lặp của Head HD. */
  const headHd = one(SQL_DT.taiKhoan).id as number;
  const khungHd = Number(conn.prepare(`INSERT INTO khung_lap (kieu, ngay, bat_dau, gio, lan_toi, branch_id, tao_boi, tao_luc) VALUES ('tuan', '1', '2026-01-01', '07:00', '2099-01-05 07:00', ?, ?, '2026-01-01')`).run(HD, headHd).lastInsertRowid);
  conn.prepare(`INSERT INTO khung_lap_viec (khung_id, chinh, title, assignee_user_id) VALUES (?, 1, 'Việc lặp của HD', ?)`).run(khungHd, headHd);
  const KHONG_CO = 999_999_999;   // bảng trống trong seed → id không tồn tại (vẫn phải 404, không 500 / 200)
  const dt = new Map<string, number>();
  const trong: string[] = [];
  for (const [k, sql] of Object.entries(SQL_DT)) {
    const id = one(sql)?.id as number | undefined;
    dt.set(k, id ?? KHONG_CO);
    if (id == null) trong.push(k);
  }

  /*
   * Xếp loại đường theo tiền tố (khớp ĐẦU TIÊN thắng). `dt` = loại đối tượng của tham số đầu; `loai` = giá trị `:loai` (một đường → nhiều biến thể).
   * Tham số phụ: `:skill` → listening · `:userId` → chính người gọi · `:luot` → 1 · `:taskId` → việc Vận hành HD · `:categoryKey` → 'x'.
   */
  type Xep = { re: RegExp; dt: string; loai?: Record<string, string> };
  const LOAI_GIAO_VIEC = { bao_ph: 'baoPh', phoi_hop: 'phoiHop', da_thuc_hien: 'xuLy', meeting: 'meetingPhan' };
  const DOI_TUONG_CUA: Xep[] = [
    { re: /^\/(regular\/)?classes\/:(id|classId)/, dt: 'lop' },
    { re: /^\/ke-hoach-test\/(ft|thuong)\/:classId/, dt: 'lop' },
    { re: /^\/(students|hoc-vien-lop\/em)\/:id|^\/ke-hoach-test\/them-mt\/:studentId/, dt: 'em' },
    { re: /^\/(cycles\/:id|hoc-vien-lop\/lich-thi\/:cycleId|lo-trinh\/:cycleId)/, dt: 'chuKy' },
    { re: /^\/(regular\/)?attempts\/:id/, dt: 'luot' },
    { re: /^\/phoi-hop-sos\/luot\/:id/, dt: 'luot' },
    { re: /^\/cases\/:id/, dt: 'caseSos' },
    { re: /^\/interventions\/:id/, dt: 'bienPhap' },
    { re: /^\/followups\/:id/, dt: 'theoDoiPa' },
    { re: /^\/lenh-chuyen\/:id/, dt: 'lenhChuyen' },
    { re: /^\/yeu-cau\/:id/, dt: 'yeuCau' },
    { re: /^\/(discipline-measures|y-thuc\/xu-ly)\/:id/, dt: 'xuLy' },
    { re: /^\/violations\/:id/, dt: 'viPham' },
    { re: /^\/phoi-hop-sos\/:id/, dt: 'phoiHop' },
    { re: /^\/y-thuc\/bao-ph\/:id/, dt: 'baoPh' },
    { re: /^\/tinh-hinh\/:id/, dt: 'tinhHinh' },
    { re: /^\/y-thuc\/tra-lai\/:id/, dt: 'traLai' },
    { re: /^\/ban-giao-gv\/:id/, dt: 'banGiaoGv' },
    { re: /^\/s-expert\/:id/, dt: 'sExpert' },
    { re: /^\/bai-tren-lop\/:id/, dt: 'baiTrenLop' },
    { re: /^\/attachments\/:id/, dt: 'tep' },
    { re: /^\/mini-test\/:id/, dt: 'miniTest' },
    { re: /^\/mgmt-tasks\/nhom\/:id/, dt: 'nhomVanHanh' },
    { re: /^\/mgmt-tasks\/:id/, dt: 'vanHanh' },
    { re: /^\/viec-lap\/:id/, dt: 'khungLap' },   // Đợt 98
    { re: /^\/giao-viec\/meeting\/:id/, dt: 'meetingPhan' },
    { re: /^\/giao-viec\/nhan_tin\/:id/, dt: 'nhanTin' },
    { re: /^\/giao-viec\/:loai\/:id/, dt: '', loai: LOAI_GIAO_VIEC },
    { re: /^\/binh-luan\/:loai\/:id/, dt: '', loai: LOAI_GIAO_VIEC },
    { re: /^\/binh-luan\/:id/, dt: 'binhLuan' },
    { re: /^\/tuyen\/:loai\/:khoa/, dt: '', loai: { vi_pham: 'viPham' } },
    { re: /^\/meeting\/reports\/:reportId/, dt: 'baoCaoDv' },
    { re: /^\/meeting\/units\/:unitId/, dt: 'donVi' },
    { re: /^\/giao-vien\/:id/, dt: 'gv' },
    { re: /^\/notifications\/:id/, dt: 'tin' },
    { re: /^\/tutors\/nhan-xet\/:id/, dt: 'tutorNx' },
    { re: /^\/tutors\/:id/, dt: 'tutor' },
    { re: /^\/admin\/accounts\/:id/, dt: 'taiKhoan' },
    { re: /^\/chuyen-nguoi\/:id/, dt: 'gv' },   // Đợt 77e: thân rỗng → 400 như id không có; quyền từng cửa với thân đủ ở prDot77e
    { re: /^\/admin\/chi-nhanh\/:id/, dt: 'chiNhanh' },
    { re: /^\/thung-rac\/:id/, dt: 'thungRac' },
    { re: /^\/bao-cao-ph\/theo-doi\/:key\/lop\/:classId/, dt: 'lop' },
  ];
  /** Đường có tham số nhưng không có "đối tượng ngoài phạm vi" để thử — lý do ngay đây. */
  const MIEN: { re: RegExp; lyDo: string }[] = [
    { re: /^\/theo-doi-viec\/:loai/, lyDo: ':loai là loại việc, :userId — danh sách theo dõi của CHÍNH người gọi, không đọc đối tượng của người khác' },
    { re: /^\/giao-viec-khoa\/:loai/, lyDo: 'Đợt 3 · Việc 8: :loai là loại dòng nhắc, :userId — người trong danh sách theo dõi; đối tượng nằm ở ?khoa= — theoDoiViec.viecNhac + kiemXem theo khoá (prDot3 Dot3-8 người ngoài 403)' },
    { re: /^\/ghi-de\/:loai$/, lyDo: ':loai là loại ghi đè; đối tượng nằm ở ?khoa= / thân — dịch vụ ghiDe kiểm quyền theo khoá (prGhiDe)' },
    { re: /^\/metrics\/:id$/, lyDo: ':id là tên chỉ số (không phải đối tượng); phạm vi theo ?branchId= — prRa17PhanTich kiểm khung + phạm vi' },
    { re: /^\/admin\/cau-hinh/, lyDo: ':loai là tên cấu hình toàn hệ thống — cổng quyền Quản trị, không có đối tượng chi nhánh' },
    { re: /^\/anh-nguoi\/:userId\/:tep$/, lyDo: 'N369: ảnh đại diện của người dùng — mọi người đã đăng nhập xem được như tên người (không theo chi nhánh); tên tệp phải khớp ảnh đang dùng (D14-6)' },
    { re: /^\/bao-cao-ph\/theo-doi\/:key$/, lyDo: ':key là mã đợt báo cáo (thang:2026-11…), không phải đối tượng; danh sách lọc theo phạm vi người gọi' },
  ];
  /** Vai được phép ngoài chi nhánh gán theo LUẬT (khớp "PHƯƠNG_THỨC đường-mẫu") — lý do ngay đây. */
  const MIEN_VAI: { vai: Vai; re: RegExp; lyDo: string }[] = [
    { vai: 'BPXL', re: /^(GET \/classes\/:id\/xep-lich|GET \/ke-hoach-test\/((ft|thuong)\/:classId|them-mt\/:studentId)|PATCH \/classes\/:id\/progress|GET \/classes\/:id\/progress\/mt-se-doi|POST \/regular\/classes\/:classId\/plan)$/,
      lyDo: 'VAI-0 (N77, chủ SP 26/11 "cứ cho xếp hết toàn bộ"): quyền LỊCH của BPXL phủ mọi chi nhánh (`QUYEN_LICH_BPXL`, `duocSuaLichLop`)' },
    { vai: 'BPXL', re: /^(POST \/attempts\/:id\/(bo-tuan|xoa|dua-lai-ca-luot)|POST \/cycles\/:id\/apply-suggested-mocks|POST \/classes\/:id\/xep-lich)$/,
      lyDo: 'N77 như trên: huỷ lịch / xoá / khôi phục MT, áp lịch MT đề xuất (`requireSuaLichTest`) và tự nhận lớp xếp lịch (`ganXepLich`, `coVaiBpxl`) — mọi chi nhánh' },
    { vai: 'GV', re: /^POST \/notifications\/:id\/read$/, lyDo: 'UPDATE … WHERE id = ? AND user_id = người gọi — tin của người khác không đổi, trả { ok } như id không có' },
    { vai: 'TVV', re: /^POST \/notifications\/:id\/read$/, lyDo: 'như trên' },
    { vai: 'BPXL', re: /^POST \/notifications\/:id\/read$/, lyDo: 'như trên' },
    { vai: 'Admin', re: /^POST \/notifications\/:id\/read$/, lyDo: 'như trên' },
  ];
  type Duong = { m: string; p: string };
  const tatCa: Duong[] = (api as any).stack.filter((l: any) => l.route && typeof l.route.path === 'string')
    .flatMap((l: any) => Object.keys(l.route.methods).filter((m) => m !== '_all').map((m) => ({ m: m.toUpperCase(), p: l.route.path as string })));
  const coThamSo = tatCa.filter((d) => d.p.includes('/:'));

  /* ------------------------------------------------------------------ HTTP thật */
  const may = createApp().listen(0);
  const goc = `http://127.0.0.1:${(may.address() as any).port}/api`;
  const cookie = new Map<number, string>();
  const vao = async (userId: number) => {
    if (!cookie.has(userId)) {
      const r = await fetch(`${goc}/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId }) });
      assert(r.ok, `không vào được tài khoản ${userId}: ${r.status}`);
      cookie.set(userId, (r.headers.get('set-cookie') ?? '').split(';')[0]);
    }
    return cookie.get(userId)!;
  };
  const goi = async (userId: number, m: string, url: string): Promise<{ status: number; text: string }> => {
    const r = await fetch(`${goc}${url}`, { method: m, headers: { 'content-type': 'application/json', cookie: await vao(userId) }, body: m === 'GET' ? undefined : '{}' });
    return { status: r.status, text: await r.text() };
  };
  const dien = (p: string, idDau: number | string, loai: string | undefined, userId: number) => {
    let dau = true;
    return p.replace(/:([A-Za-z]+)(\([^)]*\))?/g, (_x, ten: string) => {
      if (ten === 'loai') return loai ?? 'x';
      if (ten === 'skill') return 'listening';
      if (ten === 'userId') return String(userId === dt.get('taiKhoan') ? dt.get('gv') : dt.get('taiKhoan'));   // người KHÁC (tự bỏ theo dõi chính mình là đường riêng, không đọc việc)
      if (ten === 'luot') return '1';
      if (ten === 'taskId') return String(dt.get('vanHanh'));
      if (ten === 'categoryKey') return 'x';
      if (ten === 'key') return 'thang:2026-11';
      if (dau) { dau = false; return String(idDau); }
      return ten === 'vid' ? String(dt.get('baoPh')) : ten === 'vloai' ? 'bao_ph' : String(idDau);
    });
  };

  try {
    /* Vai MB thử (A8) — chọn tài khoản chỉ có vai đó ở MB và KHÔNG xem được em / lớp HD (tiền đề). */
    const emHd = dt.get('em')!, lopHd = dt.get('lop')!;
    const ngoai = (u: number) => { const p = loadPrincipal(u); return !can(p, PERMISSIONS.STUDENT_VIEW, { studentId: emHd }) && !can(p, PERMISSIONS.STUDENT_VIEW, { classId: lopHd }); };
    const VAI: Record<Vai, number | undefined> = {
      GV: chiMb('teacher').find(ngoai), TVV: chiMb('consultant').find(ngoai), BPXL: chiMb('scheduler').find(ngoai), Admin: chiMb('office_admin').find(ngoai),
    };

    check('PR-27 A8 0 · tiền đề: seed có GV / TVV / BPXL / Admin chỉ ở MB, không xem được em + lớp HD; đối tượng HD có cho các loại chính', () => {
      for (const [v, u] of Object.entries(VAI)) assert(u != null, `seed thiếu ${v} chỉ ở MB ngoài phạm vi HD`);
      for (const k of ['lop', 'em', 'chuKy', 'luot', 'caseSos', 'xuLy', 'viPham', 'phoiHop', 'baoPh', 'khungLap']) assert(!trong.includes(k), `seed thiếu đối tượng HD loại ${k}`);
    });

    check('PR-27 A8 1 · mọi đường có tham số trong bảng routes đã xếp loại (đối tượng) hoặc miễn trừ có lý do', () => {
      const chuaXep = coThamSo.filter((d) => !DOI_TUONG_CUA.some((x) => x.re.test(d.p)) && !MIEN.some((x) => x.re.test(d.p)));
      assert(coThamSo.length > 250, `bảng routes đọc thiếu: ${coThamSo.length} đường có tham số`);
      assert(chuaXep.length === 0, `đường mới chưa xếp loại (thêm vào DOI_TUONG_CUA / MIEN trong prRa27Quyen.tests.ts): ${chuaXep.map((d) => `${d.m} ${d.p}`).join(' · ')}`);
    });

    await checkAsync('PR-27 A8 2 · GV / TVV / BPXL / Admin MB × mọi đường có tham số × đối tượng HD → 403 / 404 (đường ghi: thân rỗng, phạm vi trước đầu vào)', async () => {
      const t0 = Date.now();
      const lot: string[] = [];
      const ketQua: string[] = [];
      const truocPhamVi = new Set<string>();
      let soGoi = 0;
      for (const d of coThamSo) {
        const x = DOI_TUONG_CUA.find((y) => y.re.test(d.p));
        if (!x) continue;
        const bienThe = x.loai ? Object.entries(x.loai).map(([l, k]) => ({ loai: l, id: dt.get(k)! })) : [{ loai: undefined, id: dt.get(x.dt)! }];
        for (const b of bienThe) {
          for (const [v, u] of Object.entries(VAI) as [Vai, number][]) {
            const url = dien(d.p, b.id, b.loai, u);
            const r = await goi(u, d.m, url);
            soGoi++;
            if (process.env.PISA_BAO_CAO_27) ketQua.push(`${r.status} ${v} ${d.m} ${url}`);
            if (r.status === 403 || r.status === 404) continue;
            if (MIEN_VAI.some((x) => x.vai === v && x.re.test(`${d.m} ${d.p}`))) continue;
            /* Khác 403 / 404: chỉ chấp nhận khi đường ĐỌC trả y hệt với id KHÔNG tồn tại (không phụ thuộc đối tượng — vd 400 thiếu tham số query,
               409 "không có gì để hoàn tác") — không lộ gì. Đường GHI trả 2xx luôn đỏ (đã có thể ghi vào đối tượng ngoài phạm vi). */
            const ghi2xx = d.m !== 'GET' && r.status < 300;
            const r0 = ghi2xx ? null : await goi(u, d.m, dien(d.p, KHONG_CO, b.loai, u));
            if (r0 && r0.status === r.status && r0.text === r.text) { truocPhamVi.add(`${d.m} ${d.p}`); continue; }
            lot.push(`${v} ${d.m} ${url} → ${r.status} ${r.text.slice(0, 120)}${r0 ? ` (id không có: ${r0.status})` : ''}`);
          }
        }
      }
      if (process.env.PISA_BAO_CAO_27) console.log(ketQua.join('\n') + `\nĐẦU VÀO TRƯỚC PHẠM VI (không lộ — cùng câu với id không có):\n${[...truocPhamVi].join('\n')}`);
      console.log(`    (A8: ${coThamSo.length} đường có tham số · ${soGoi} lời gọi · ${Math.round((Date.now() - t0) / 1000)} s · ${truocPhamVi.size} đường kiểm đầu vào trước phạm vi nhưng không lộ`
        + ` · bảng trống trong seed → id không tồn tại: ${trong.join(', ') || '—'})`);
      assert(lot.length === 0, `${lot.length} lời gọi lọt phạm vi:\n      ${lot.join('\n      ')}`);
    });

    /* ------------------------------------------------------------------ A1 */
    const soPh = new Set((conn.prepare(`SELECT parent_phone FROM students WHERE parent_phone IS NOT NULL`).all() as any[]).map((r) => String(r.parent_phone)));
    const tenPh = new Set((conn.prepare(`SELECT parent_name FROM students WHERE parent_name IS NOT NULL AND length(parent_name) > 3`).all() as any[]).map((r) => String(r.parent_name)));
    const lopMb = one(`SELECT id FROM classes WHERE code = 'MB FT 101'`).id as number;
    const emMb = one(`SELECT s.id FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' WHERE e.class_id = ? AND s.parent_phone IS NOT NULL ORDER BY s.id`, lopMb).id as number;
    const lo = (text: string) => [...soPh].find((x) => text.includes(x)) ?? [...tenPh].find((x) => text.includes(x)) ?? (/"parent_?(phone|Phone|name|Name)":"[^"]/.test(text) ? 'khoá parent_*' : null);
    const getKhongThamSo = tatCa.filter((d) => d.m === 'GET' && !d.p.includes('/:') && !/^\/(demo|auth|health)/.test(d.p));
    const getLopEm = coThamSo.filter((d) => d.m === 'GET' && /^\/(regular\/)?(classes\/:(id|classId)|students\/:id|hoc-vien-lop\/em\/:id)/.test(d.p));

    check('PR-27 A1 vaiPhVoiEm · đường tắt 0 câu luôn cùng kết quả coONhapLienHe(vaiVoiEm) — mọi tổ hợp vai × chi nhánh (MB / HD / toàn hệ thống), kể cả CX / Admin kiêm GV', () => {
      const emHdPh = one(`SELECT id FROM students s WHERE ${EM('s.id')} ORDER BY id`).id as number;
      const VAI = ['system_admin', 'manager', 'consultant', 'cx', 'office_admin', 'teacher', 'scheduler', 'branch_director', 'lead_consultant'];
      const CN: (number | null)[] = [MB, HD, null];
      const g1 = VAI.flatMap((r) => CN.map((b) => ({ roleKey: r, branchId: b, permissions: new Set<string>() })));
      let n = 0;
      for (const a of g1) for (const b of g1) for (const em of [emMb, emHdPh]) {
        const p = { grants: [a, b] } as any;
        assert(coONhapLienHe(vaiPhVoiEm(p, em)) === coONhapLienHe(vaiVoiEm(p, em)), `lệch: ${a.roleKey}@${a.branchId} + ${b.roleKey}@${b.branchId} · em ${em}`); n++;
      }
      assert(n > 1000, `ít tổ hợp: ${n}`);
    });

    await checkAsync('PR-27 A1 locPhMoiDuong · GV (GVCN MB FT 101) + BPXL MB gọi mọi GET không tham số + lớp / em trong phạm vi → không tên / SĐT phụ huynh nào', async () => {
      assert(soPh.size > 50, `seed thiếu SĐT phụ huynh: ${soPh.size}`);
      const lot: string[] = [];
      for (const [v, u] of [['GV', P.coreTeacher.userId], ['BPXL', VAI.BPXL!]] as const) {
        for (const d of [...getKhongThamSo, ...getLopEm]) {
          const url = d.p.includes('/:') ? dien(d.p, /students|\/em\//.test(d.p) ? emMb : lopMb, undefined, u) : d.p;
          const r = await goi(u, 'GET', url);
          const thay = r.status === 200 ? lo(r.text) : null;
          if (thay) lot.push(`${v} GET ${url} lộ ${thay === 'khoá parent_*' ? thay : 'PH'}`);
        }
      }
      assert(lot.length === 0, `${lot.length} đường lộ liên hệ PH:\n      ${lot.join('\n      ')}`);
    });

    await checkAsync('PR-27 A1 tvvQlVanCo · TVV / QL / Admin vẫn thấy SĐT phụ huynh ở hồ sơ HV + danh sách lớp (dữ liệu giữ cho Sửa, bật lại HIEN_PH)', async () => {
      const ph = one(`SELECT parent_phone FROM students WHERE id = ?`, emMb).parent_phone as string;
      const tvvMb = chiMb('consultant')[0];
      for (const [v, u] of [['QL', P.mbManager.userId], ['TVV', tvvMb], ['Admin', chiMb('office_admin')[0]]] as const) {
        const hs = await goi(u, 'GET', `/students/${emMb}`);
        assert(hs.status === 200 && hs.text.includes(ph), `${v} hồ sơ HV: ${hs.status} ${hs.text.includes(ph) ? '' : 'mất SĐT PH'}`);
      }
    });
  } finally {
    may.close();
  }
}
