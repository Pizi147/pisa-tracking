import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
/**
 * PHÉP KIỂM BAO-CAO-PH (đặc tả `docs/superpowers/specs/2026-11-05-bao-cao-ph/de-xuat.md` mục 4, 10–12): đợt tính từ lịch, em trong đợt,
 * quyền đọc / viết theo vai + phân công, "em đủ", điểm sửa tay không bị ghi đè, sửa sau hạn được.
 */
export async function runPrBaoCaoPhTests(t: { check: any; assert: any; assertThrows: any; conn: any; P: any; TODAY: string; classId: (c: string) => number }) {
  const { check, assert, assertThrows, conn, P, TODAY, classId } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const bc: any = await import('../classes/baoCaoPh.ts');
  const xbc: any = await import('../classes/xuatBaoCaoPh.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const sch: any = await import('../classes/schedule.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const nc: any = await import('../platform/nguCanhRequest.ts');
  const require_mg: any = await import('../migrate/prBcPhViecGv.ts');
  const cfg: any = await import('../demoConfig.ts');
  const mg: any = await import('../migrate/prBaoCaoPhKyNang.ts');
  console.log('\nBAO-CAO-PH — báo cáo gửi phụ huynh: đợt, quyền, HV đủ, điểm sửa tay');
  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const nguoi = (vai: string, cn: string) => {
    const r = conn.prepare(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN branches b ON b.id = ur.branch_id
      WHERE r.key = ? AND b.code = ? ORDER BY ur.user_id LIMIT 1`).get(vai, cn) as any;
    return r ? loadPrincipal(r.id) : null;
  };

  check('BC-1 · đợt FT: mở ngày 20, hạn 30, tháng 2 hạn 28; trước ngày 20 đợt mới nhất là tháng trước', () => {
    const f = d.dotThang(2026, 2);
    assert(f.mo === '2026-02-20' && f.han === '2026-02-28', JSON.stringify(f));
    const a = d.dsDotLop({ ft: true, batDau: '2026-09-01', progress: null, final: null }, '2026-11-24');
    assert(a.ds.map((x: any) => x.ma).join() === 'thang:2026-11,thang:2026-10,thang:2026-09', JSON.stringify(a.ds));
    const b = d.dsDotLop({ ft: true, batDau: '2026-09-01', progress: null, final: null }, '2026-11-19');
    assert(b.ds[0].ma === 'thang:2026-10', 'trước ngày 20 → tháng 10');
    const c = d.dsDotLop({ ft: true, batDau: '2026-12-05', progress: null, final: null }, '2026-11-26');
    assert(!c.ds.length && c.dau.ma === 'thang:2026-12', 'lớp chưa khai giảng → Đợt đầu tháng 12: ' + JSON.stringify(c));
  });

  check('BC-2 · đợt lớp thường: mở thứ Hai tuần thi, hạn thứ Ba tuần sau (LG-1); chưa tới tuần thi → "Đợt đầu"', () => {
    const a = d.dsDotLop({ ft: false, batDau: null, progress: '2026-11-16', final: '2026-12-07' }, '2026-11-24');
    assert(a.ds.length === 1 && a.ds[0].ma === 'progress:2026-11-16' && a.ds[0].han === '2026-11-24', JSON.stringify(a));
    const b = d.dsDotLop({ ft: false, batDau: null, progress: '2026-11-16', final: '2026-12-07' }, '2026-11-10');
    assert(!b.ds.length && b.dau.ma === 'progress:2026-11-16', JSON.stringify(b));
    assert(d.soNgayQuaHan(a.ds[0], '2026-11-24') === 0 && d.soNgayQuaHan(a.ds[0], '2026-11-26') === 2, 'hạn thứ Ba 24/11, quá hạn 2 ngày ngày 26');
  });

  check('BC-3 · bộ phần theo chương trình: FT 6 phần (W1 W2), FOU L R W P (P không tiêu chí), BE/ELE L R W S; KET / PET = bộ BE (KET-PET-BC)', () => {
    assert(d.boPhanBc('FT').map((x: any) => x.ngan).join() === 'Chung,L,R,W1,W2,S', 'FT');
    const fou = d.boPhanBc('FOU');
    assert(fou.map((x: any) => x.ngan).join() === 'Chung,L,R,W,P' && d.tieuChiPhan(fou[4]).length === 0 && fou[4].coDiem, 'FOU');
    assert(d.tieuChiPhan(fou[3]).length === 5, 'FOU W = PREP 5 tiêu chí');
    assert(d.boPhanBc('ELE').map((x: any) => x.ngan).join() === 'Chung,L,R,W,S' && d.boPhanBc('PET') === d.boPhanBc('BE') && d.boPhanBc('KET') === d.boPhanBc('BE'), 'ELE / PET / KET');
  });

  check('BC-4 · HV đủ = mọi tiêu chí có mức + ô chữ; P (không tiêu chí) đủ khi có chữ; điểm không bắt buộc', () => {
    const L = d.boPhanBc('FT')[1];
    const du = { muc: { c1: 'tot', c2: 'kha', c3: 'kha', c4: 'yeu' }, chu: 'Nghe tốt' };
    /* BC-PH-KY-NANG (chủ SP 28/11): mức tiêu chí không bắt buộc — đủ khi có chữ. */
    assert(d.phanDu(L, du) && !d.phanDu(L, { ...du, chu: '  ' }) && d.phanDu(L, { ...du, muc: { c1: 'tot' } }) && d.phanDu(L, { muc: {}, chu: 'x' }), 'L');
    assert(d.phanDu(d.boPhanBc('FOU')[4], { muc: {}, chu: 'x' }), 'P');
    assert(d.loiDiemSua(6.5, null) === null && d.loiDiemSua(6.3, null) && d.loiDiemSua(9.5, null), 'band');
    assert(d.loiDiemSua(17, 25) === null && d.loiDiemSua(26, 25) && d.loiDiemSua(17.5, 25), 'điểm / tổng');
  });

  const lop = classId('MB FT 101');
  check('BC-5 · quyền: GV phần L viết L, không viết R; GVCN viết Chung; QL viết hộ; Admin / TVV đọc, không viết', () => thu(() => {
    const trang = bc.trangBaoCaoPh(P.lrTeacher, lop, null);
    assert(trang.dot && trang.em.length > 0, 'có đợt + HV');
    const sid = trang.em[0].id;
    const muc = { c1: 'tot', c2: 'tot', c3: 'kha', c4: 'kha' };
    const r = bc.luuBaoCaoPh(P.lrTeacher, lop, { dot: trang.dot, phan: 'listening', studentId: sid, muc, chu: 'Nghe ổn' });
    assert(r.du === true, 'đủ');
    if (!P.lrTeacher.assignments.some((a: any) => a.classId === lop && a.skill === 'reading')) {
      assertThrows(() => bc.luuBaoCaoPh(P.lrTeacher, lop, { dot: trang.dot, phan: 'reading', studentId: sid, muc: {}, chu: 'x' }), /./, 'GV L không viết R');
    }
    bc.luuBaoCaoPh(P.coreTeacher, lop, { dot: trang.dot, phan: 'chung', studentId: sid, muc: { i1: 'tot' }, chu: '' });
    bc.luuBaoCaoPh(P.mbManager, lop, { dot: trang.dot, phan: 'speaking', studentId: sid, muc: {}, chu: 'viết hộ' });
    for (const vai of ['office_admin', 'consultant']) {
      const x = nguoi(vai, 'MB');
      if (!x) continue;
      assert(bc.trangBaoCaoPh(x, lop, trang.dot).em.length === trang.em.length, `${vai} đọc được`);
      assertThrows(() => bc.luuBaoCaoPh(x, lop, { dot: trang.dot, phan: 'listening', studentId: sid, muc, chu: 'x' }), /./, `${vai} không viết`);
    }
    assertThrows(() => bc.trangBaoCaoPh(P.cpManager, lop, null), /./, 'Head chi nhánh khác không xem');
    const o = bc.trangBaoCaoPh(P.mbManager, lop, trang.dot).em.find((e: any) => e.id === sid).o;
    assert(o.listening === 'du' && o.chung === 'nhap' && o.speaking === 'du' && o.reading === null, JSON.stringify(o));   // BC-PH-KY-NANG: không chọn mức vẫn đủ
    assertThrows(() => bc.luuBaoCaoPh(P.lrTeacher, lop, { dot: 'thang:2099-01', phan: 'listening', studentId: sid, muc, chu: 'x' }), /./, 'đợt chưa mở');
    assertThrows(() => bc.luuBaoCaoPh(P.lrTeacher, lop, { dot: trang.dot, phan: 'listening', studentId: sid, muc: { c1: 'tuyet' }, chu: 'x' }), /./, 'mức lạ');
  }));

  check('BC-6 · HV nghỉ học / lưu trữ không có trong đợt; viết cho HV đó bị chặn', () => thu(() => {
    const trang = bc.trangBaoCaoPh(P.mbManager, lop, null);
    const sid = trang.em[0].id;
    conn.prepare(`UPDATE students SET status = 'finished', archived_at = ? WHERE id = ?`).run(TODAY, sid);
    xoaNho();
    assert(!bc.trangBaoCaoPh(P.mbManager, lop, trang.dot).em.some((e: any) => e.id === sid), 'HV lưu trữ ẩn');
    assertThrows(() => bc.luuBaoCaoPh(P.mbManager, lop, { dot: trang.dot, phan: 'chung', studentId: sid, muc: {}, chu: 'x' }), /./, 'không viết');
  }));

  check('BC-7 · điểm sửa tay lưu + giữ; panel trả mức đợt trước để đặt sẵn; sửa sau hạn vẫn lưu', () => thu(() => {
    const trang = bc.trangBaoCaoPh(P.mbManager, lop, null);
    const [moi, cu] = trang.dsDot;
    assert(cu, 'lớp có ≥ 2 đợt');
    const sid = trang.em[0].id;
    bc.luuBaoCaoPh(P.mbManager, lop, { dot: cu.ma, phan: 'listening', studentId: sid, muc: { c1: 'tot', c2: 'kha' }, chu: 'tháng trước' });
    bc.luuBaoCaoPh(P.mbManager, lop, { dot: moi.ma, phan: 'listening', studentId: sid, muc: {}, chu: '', diemSua: 6.5 });
    assertThrows(() => bc.luuBaoCaoPh(P.mbManager, lop, { dot: moi.ma, phan: 'listening', studentId: sid, muc: {}, chu: '', diemSua: 6.3 }), /./, 'band lẻ');
    const pn = bc.phanBaoCaoPh(P.mbManager, lop, moi.ma, 'listening').em.find((e: any) => e.id === sid);
    assert(pn.banGhi.diemSua === 6.5 && pn.mucTruoc?.c1 === 'tot' && pn.sua?.luc, JSON.stringify(pn));
  }));

  /* ------------------------------------------------------------ PR b: Excel 3 mức + việc Admin */
  const admin = nguoi('office_admin', 'MB');
  const viet = (lopId: number, dot: string, em: { id: number }[], phan: { khoa: string }[]) => {
    const TC: Record<string, number> = { chung: 7, writing: 5 };
    const ks = (k: string) => (k === 'chung' ? ['i1', 'i2', 'i3', 'ii1', 'ii2', 'ii3', 'ii4'] : Array.from({ length: TC[k] ?? 4 }, (_, i) => `c${i + 1}`));
    for (const e of em) for (const p of phan) {
      bc.luuBaoCaoPh(P.mbManager, lopId, { dot, phan: p.khoa, studentId: e.id, muc: Object.fromEntries(ks(p.khoa).map((k) => [k, 'kha'])), chu: 'Ổn' });
    }
  };

  check('BC-8 · Excel một lớp đúng mẫu CP FT 131 (hàng 1 tên HV; GVCN → Nhận xét chung → 7 tiêu chí; mỗi kỹ năng GV → Điểm → Đề xuất → tiêu chí; "Khá (Sound)"); một HV = một cột; GV không xuất', () => thu(() => {
    const tr = bc.trangBaoCaoPh(P.mbManager, lop, null);
    viet(lop, tr.dot, tr.em.slice(0, 1), tr.phan);
    const r = xbc.xuatLopBaoCaoPh(P.mbManager, lop, tr.dot, null);
    const a = r.sheets[0].aoa;
    assert(r.sheets.length === 1 && r.sheets[0].ten === 'MB FT 101' && a[0].length === tr.em.length + 1, `${r.sheets[0].ten} ${a[0].length}`);
    assert(a.length === 1 + 9 + 5 * 7, `số hàng ${a.length}`);
    assert(a[1][0] === 'Giáo viên chủ nhiệm (Core teacher):' && a[2][0] === 'Nhận xét chung (General comment):' && a[3][1] === 'Khá (Sound)', JSON.stringify(a.slice(1, 4)));
    assert(a[10][0] === 'Giáo viên nghe (Listening Teacher) :' && a[11][0] === 'Điểm:\nScore:' && a[12][0] === 'Đề xuất cải thiện (Suggestion):', JSON.stringify(a.slice(10, 13).map((x: any) => x[0])));
    const motEm = xbc.xuatLopBaoCaoPh(P.mbManager, lop, tr.dot, tr.em[0].id).sheets[0].aoa;
    assert(motEm[0].length === 2 && motEm[0][1] === tr.em[0].ten, 'một HV một cột');
    assertThrows(() => xbc.xuatLopBaoCaoPh(P.lrTeacher, lop, tr.dot, null), /./, 'GV không xuất');
    if (admin) assert(xbc.xuatLopBaoCaoPh(admin, lop, tr.dot, null).sheets.length === 1, 'Admin xuất được');
  }));

  check('BC-9 · Xuất chi nhánh theo tháng: lớp FT đợt tháng đó, lớp không có đợt vào "khongDot"; xem trước chỉ đếm; tên sheet không trùng', () => thu(() => {
    const tr = bc.trangBaoCaoPh(P.mbManager, lop, null);
    const thang = tr.dot.slice(6);
    const ids = (conn.prepare(`SELECT DISTINCT e.student_id id FROM enrollments e JOIN classes c ON c.id = e.class_id JOIN branches b ON b.id = c.branch_id WHERE b.code = 'MB' AND e.status = 'active'`).all() as any[]).map((r) => r.id);
    const xem = xbc.xuatBaoCaoPhNhieu(P.mbManager, { ids, thang, xemTruoc: true });
    assert(xem.ft.lop >= 1 && xem.tong === xem.ft.hocVien + xem.thuong.hocVien && Array.isArray(xem.khongDot), JSON.stringify(xem));
    const r = xbc.xuatBaoCaoPhNhieu(P.mbManager, { ids, thang });
    const ten = r.sheets.map((x: any) => x.ten);
    assert(ten.includes('MB FT 101') && new Set(ten.map((x: string) => x.toLowerCase())).size === ten.length && ten.every((x: string) => x.length <= 31), ten.join('|'));
    assert(r.dem.lop === r.sheets.length && r.dem.hocVien === xem.tong, JSON.stringify(r.dem));
    assertThrows(() => xbc.xuatBaoCaoPhNhieu(P.mbManager, { ids, thang: '2026-13' }), /./, 'tháng sai');
  }));

  check('BC-10 · N108 (chủ SP 01/12): bỏ việc Admin "Xuất báo cáo PH" — lớp đủ mọi HV mọi phần: Công việc Admin không có dòng; Admin vẫn xuất lớp được', () => thu(() => {
    if (!admin) return;
    const tr = bc.trangBaoCaoPh(P.mbManager, lop, null);
    viet(lop, tr.dot, tr.em, tr.phan);
    xoaNho();
    const items = (mw.myWork(admin, {}).groups ?? []).flatMap((g: any) => g.items) as any[];
    assert(!items.some((x: any) => x.group === 'xuat_bc_ph' || String(x.key).startsWith('xuat-bc-ph:')), 'còn dòng Xuất báo cáo PH ở Công việc Admin');
    assert(!('xuat_bc_ph' in mw.GROUP_META) && typeof (xbc as any).viecXuatBaoCaoPh === 'undefined', 'còn nhóm / hàm việc Xuất báo cáo PH');
    const x = xbc.xuatLopBaoCaoPh(admin, lop, tr.dot, null);
    assert(x.dem.hocVien === tr.em.length && x.sheets.length === 1, `Admin xuất lớp: ${JSON.stringify(x.dem)}`);
  }));

  check('BC-12 · RA-LOI-0611 (PTA 06/11): file tháng lấy HV của lớp LÚC HẠN như tab — HV chuyển lớp sau hạn vẫn ở sheet lớp cũ', () => thu(() => {
    const tr = bc.trangBaoCaoPh(P.mbManager, lop, null);
    const dot = d.docMaDot(tr.dot);
    assert(dot && dot.han < TODAY && tr.em.length, 'cần đợt đã qua hạn có HV: ' + tr.dot);
    const em = tr.em[0];
    const sau = d.addDaysIso(dot.han, 3);
    const moi = classId('MB FT 102');
    conn.prepare(`UPDATE enrollments SET status = 'transferred', ended_at = ? WHERE student_id = ? AND class_id = ? AND status = 'active'`).run(sau, em.id, lop);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(em.id, moi, sau, sau);
    xoaNho();
    assert(bc.trangBaoCaoPh(P.mbManager, lop, tr.dot).em.some((e: any) => e.id === em.id), 'tab lớp cũ vẫn có HV ở đợt đã qua hạn');
    const r = xbc.xuatBaoCaoPhNhieu(P.mbManager, { ids: [em.id], thang: dot.mo.slice(0, 7) });
    const sh = r.sheets.find((x: any) => x.ten === tr.lop.ma);
    assert(sh && sh.aoa[0].includes(em.ten), 'file tháng: HV nằm ở sheet lớp cũ — ' + r.sheets.map((x: any) => `${x.ten}:${x.aoa[0].slice(1).join('/')}`).join(' | '));
  }));

  const dq: any = await import('../classes/dotBaoCaoPh.ts');
  const { TRAN_GHI_LO }: any = await import('./tocDoDuong.ts');
  check('BC-13 · BC-DOT-QL: QL / Admin bỏ đợt → mất chip, việc Admin, Excel tháng; bài giữ nguyên; khôi phục hiện lại; GV / TVV 403; nhiều lớp', () => thu(() => {
    const tr = bc.trangBaoCaoPh(P.mbManager, lop, null);
    const dot0 = tr.dot;
    assert(tr.quyetDot === true && tr.dsBo.length === 0 && tr.lop.ft === true, JSON.stringify([tr.quyetDot, tr.dsBo]));
    viet(lop, dot0, tr.em, tr.phan);
    const soBai = () => (conn.prepare('SELECT COUNT(*) n FROM bao_cao_ph WHERE dot = ? AND class_id = ?').get(dot0, lop) as any).n;
    const truoc = soBai();
    assert(truoc > 0, 'đã có bài');
    const admin_ = nguoi('office_admin', 'MB');
    const ids = tr.em.map((e: any) => e.id);
    const thang = dot0.slice(6);
    const sheetCoLop = () => xbc.xuatBaoCaoPhNhieu(P.mbManager, { ids, thang, xemTruoc: true }).khongDot.includes(tr.lop.ma);
    assert(!sheetCoLop(), 'trước khi bỏ: lớp có đợt trong Excel tháng');

    /* quyền: GV, TVV không bỏ / thêm; QL chi nhánh khác không */
    const tvv = nguoi('consultant', 'MB');
    for (const x of [P.lrTeacher, P.coreTeacher, tvv, P.cpManager]) {
      if (!x) continue;
      assertThrows(() => dq.doiDotBaoCaoPh(x, { viec: 'bo', classIds: [lop], ma: dot0 }), /./, 'không quyền bỏ đợt');
      assertThrows(() => dq.doiDotBaoCaoPh(x, { viec: 'them', classIds: [lop], mo: TODAY, han: TODAY }), /./, 'không quyền thêm đợt');
    }
    assert(bc.trangBaoCaoPh(P.lrTeacher, lop, null).quyetDot === false, 'GV không thấy nút');

    const r = dq.doiDotBaoCaoPh(P.mbManager, { viec: 'bo', classIds: [lop], ma: dot0 });
    assert(r.lopDoi.join() === String(lop), JSON.stringify(r));
    xoaNho();
    const sau = bc.trangBaoCaoPh(P.mbManager, lop, null);
    assert(!sau.dsDot.some((x: any) => x.ma === dot0) && sau.dsBo.some((x: any) => x.ma === dot0), 'đợt chuyển sang dsBo');
    const xemBo = bc.trangBaoCaoPh(P.mbManager, lop, dot0);
    assert(xemBo.dot === null && xemBo.daBo?.ma === dot0 && !xemBo.em.length, 'chọn đợt bỏ → thẻ Không báo cáo');
    assert(bc.trangBaoCaoPh(P.lrTeacher, lop, null).dsBo.length === 0, 'GV không thấy đợt bỏ');
    assertThrows(() => bc.trangBaoCaoPh(P.lrTeacher, lop, dot0), /./, 'GV chọn đợt bỏ → không có đợt');
    assertThrows(() => bc.luuBaoCaoPh(P.lrTeacher, lop, { dot: dot0, phan: 'listening', studentId: ids[0], muc: {}, chu: 'x' }), /./, 'không viết vào đợt đã bỏ');
    const chip = bc.chipBaoCaoPh(P.mbManager, lop);
    assert(!chip || chip.dot !== dot0, 'chip không còn đợt đã bỏ');
    assert(sheetCoLop(), 'sau khi bỏ: lớp vào khongDot, không vào Excel tháng');
    assert(soBai() === truoc, 'bài đã viết giữ nguyên');
    assertThrows(() => dq.doiDotBaoCaoPh(P.mbManager, { viec: 'bo', classIds: [lop], ma: 'them:1' }), /./, 'đợt thêm dùng Xoá, không dùng Bỏ');

    dq.doiDotBaoCaoPh(P.mbManager, { viec: 'khoi-phuc', classIds: [lop], ma: dot0 });
    xoaNho();
    assert(bc.trangBaoCaoPh(P.mbManager, lop, null).dsDot.some((x: any) => x.ma === dot0) && soBai() === truoc, 'khôi phục: đợt hiện lại, bài còn');
    if (admin_) assert(dq.doiDotBaoCaoPh(admin_, { viec: 'bo', classIds: [lop], ma: dot0 }).lopDoi.length === 1, 'Admin bỏ được');
    dq.doiDotBaoCaoPh(P.mbManager, { viec: 'khoi-phuc', classIds: [lop], ma: dot0 });

    /* nhiều lớp: lớp FT thứ hai cùng chi nhánh; lớp khác chi nhánh bị chặn */
    const lop2 = classId('MB FT 102');
    const nhieu = dq.doiDotBaoCaoPh(P.mbManager, { viec: 'bo', classIds: [lop, lop2], ma: dot0 });
    assert(nhieu.lopDoi.includes(lop) && nhieu.lopDoi.length + nhieu.boQua === 2, JSON.stringify(nhieu));
    assertThrows(() => dq.doiDotBaoCaoPh(P.mbManager, { viec: 'bo', classIds: [lop, classId('CP FT 130')], ma: dot0 }), /./, 'khác chi nhánh');
  }));

  check('BC-14 · BC-DOT-QL: thêm đợt bất chợt — GV viết được, điểm gốc theo lượt gần nhất trước hạn, chip / Excel như đợt thường; xoá mềm + khôi phục; lớp thường cũng thêm / bỏ được', () => thu(() => {
    const r = dq.doiDotBaoCaoPh(P.mbManager, { viec: 'them', classIds: [lop], ten: 'Đợt thử', mo: TODAY, han: d.addDaysIso(TODAY, 6) });
    const ma = r.ma[0].ma;
    assert(/^them:\d+$/.test(ma) && r.dotIds.length === 1, JSON.stringify(r));
    xoaNho();
    const tr = bc.trangBaoCaoPh(P.mbManager, lop, ma);
    assert(tr.dot === ma && tr.dsDot.find((x: any) => x.ma === ma)?.nhan === 'Đợt thử' && tr.dsDot.find((x: any) => x.ma === ma)?.them === true && tr.em.length > 0, JSON.stringify(tr.dsDot));
    const sid = tr.em[0].id;
    const w = bc.luuBaoCaoPh(P.lrTeacher, lop, { dot: ma, phan: 'listening', studentId: sid, muc: { c1: 'tot', c2: 'tot', c3: 'kha', c4: 'kha' }, chu: 'Đợt bất chợt' });
    assert(w.du === true, 'GV viết được đợt thêm');
    const ph = bc.phanBaoCaoPh(P.lrTeacher, lop, ma, 'listening');
    assert(ph.ft === true && ph.dot.ma === ma, 'điểm gốc đợt thêm FT theo band');
    /* Điểm gốc: câu hợp lệ cho đợt thêm, FT (Mock) và lớp thường (Progress / Final của lớp), lượt có tuần ≤ hạn */
    const dotThem = { ma, loai: 'them', mo: TODAY, han: d.addDaysIso(TODAY, 6) };
    const c0 = conn.prepare('SELECT * FROM classes WHERE id = ?').get(lop);
    for (const [, g] of bc.diemGoc(c0, dotThem, 'listening', tr.em.map((e: any) => e.id))) assert(/^MT\d+$/.test(g.luot) && g.tong === null, 'FT: lượt Mock');
    const lt = conn.prepare("SELECT c.id FROM classes c JOIN branches b ON b.id = c.branch_id WHERE b.code = 'MB' AND c.status = 'active' AND c.programme_code IN ('BE','ELE') ORDER BY c.id").get() as any;
    if (lt) {
      const ct = conn.prepare('SELECT * FROM classes WHERE id = ?').get(lt.id);
      const ids = (conn.prepare("SELECT student_id id FROM enrollments WHERE class_id = ? AND status = 'active'").all(lt.id) as any[]).map((x) => x.id);
      for (const [, g] of bc.diemGoc(ct, { ...dotThem, ma: 'them:0' }, 'listening', ids)) assert(['Progress', 'Final'].includes(g.luot) && g.tong != null, 'lớp thường: Progress / Final có tổng');
      /* lớp thường: bỏ + thêm */
      const tt = bc.trangBaoCaoPh(P.mbManager, lt.id, null);
      if (tt.dot) {
        dq.doiDotBaoCaoPh(P.mbManager, { viec: 'bo', classIds: [lt.id], ma: tt.dot });
        xoaNho();
        assert(!bc.trangBaoCaoPh(P.mbManager, lt.id, null).dsDot.some((x: any) => x.ma === tt.dot), 'lớp thường: đợt Progress / Final bỏ được');
      }
      const them2 = dq.doiDotBaoCaoPh(P.mbManager, { viec: 'them', classIds: [lt.id], mo: TODAY, han: TODAY });
      xoaNho();
      assert(bc.trangBaoCaoPh(P.mbManager, lt.id, them2.ma[0].ma).dot === them2.ma[0].ma, 'lớp thường: đợt thêm có tab');
    }
    /* việc Admin + Excel nhận đợt thêm như đợt thường */
    const admin_ = nguoi('office_admin', 'MB');
    viet(lop, ma, tr.em, tr.phan);
    const x = xbc.xuatLopBaoCaoPh(P.mbManager, lop, ma, null);
    assert(x.sheets.length === 1 && x.sheets[0].aoa[0].length === tr.em.length + 1, 'Excel một lớp theo đợt thêm');
    /* kiểm dữ liệu vào */
    assertThrows(() => dq.doiDotBaoCaoPh(P.mbManager, { viec: 'them', classIds: [lop], mo: TODAY, han: d.addDaysIso(TODAY, -1) }), /./, 'hạn trước ngày mở');
    assertThrows(() => dq.doiDotBaoCaoPh(P.mbManager, { viec: 'them', classIds: [], mo: TODAY, han: TODAY }), /./, 'chưa chọn lớp');

    /* xoá mềm: đợt mất, bài còn; hoàn xoá: hiện lại */
    const soBai = () => (conn.prepare('SELECT COUNT(*) n FROM bao_cao_ph WHERE dot = ?').get(ma) as any).n;
    const truoc = soBai();
    dq.doiDotBaoCaoPh(P.mbManager, { viec: 'xoa', dotIds: r.dotIds });
    xoaNho();
    assert(!bc.trangBaoCaoPh(P.mbManager, lop, null).dsDot.some((e: any) => e.ma === ma) && soBai() === truoc && truoc > 0, 'xoá mềm: đợt mất, bài còn');
    assertThrows(() => dq.doiDotBaoCaoPh(P.lrTeacher, { viec: 'hoan-xoa', dotIds: r.dotIds }), /./, 'GV không khôi phục');
    dq.doiDotBaoCaoPh(P.mbManager, { viec: 'hoan-xoa', dotIds: r.dotIds });
    xoaNho();
    assert(bc.trangBaoCaoPh(P.mbManager, lop, null).dsDot.some((e: any) => e.ma === ma), 'hoàn xoá: đợt hiện lại');
    /* nhật ký */
    const acts = (conn.prepare("SELECT DISTINCT action FROM audit_logs WHERE action LIKE 'bao_cao_ph.dot_%'").all() as any[]).map((a) => a.action);
    assert(['bao_cao_ph.dot_them', 'bao_cao_ph.dot_xoa', 'bao_cao_ph.dot_hoan_xoa'].every((a) => acts.includes(a)), acts.join());
  }));

  check('BC-15 · BC-DOT-QL: dsDotLop gộp đợt tính + đợt thêm − đợt bỏ; đợt chưa tới ngày mở không hiện', () => {
    const l = { ft: true, batDau: '2026-09-01', progress: null, final: null };
    const them = { ma: 'them:9', loai: 'them', mo: '2026-11-05', han: '2026-11-12', ten: null };
    const a = d.dsDotLop(l, '2026-11-24', { bo: new Set(['thang:2026-10']), them: [them, { ...them, ma: 'them:10', mo: '2026-12-01', han: '2026-12-05' }] });
    assert(a.ds.map((x: any) => x.ma).join() === 'thang:2026-11,them:9,thang:2026-09', a.ds.map((x: any) => x.ma).join());
    assert(a.daBo.map((x: any) => x.ma).join() === 'thang:2026-10' && a.dau === null, 'daBo / dau');
    assert(d.nhanDotBc(them, '2026-11-24').startsWith('Đợt ') && d.nhanDotBc({ ...them, ten: 'Kiểm tra giữa kỳ' }, '2026-11-24') === 'Kiểm tra giữa kỳ', d.nhanDotBc(them, '2026-11-24'));
    assert(a.sapMo.map((x: any) => x.ma).join() === 'them:10', 'LG-2: đợt thêm chưa tới ngày mở vào sapMo');
    const toi = d.dsDotLop(l, '2026-12-01', { bo: new Set(), them: [{ ...them, ma: 'them:10', mo: '2026-12-01', han: '2026-12-05' }] });
    assert(toi.ds.some((x: any) => x.ma === 'them:10') && !toi.sapMo.length, 'LG-2: tới ngày mở tự mở');
    const b = d.dsDotLop(l, '2026-11-24');
    assert(b.ds.length === 3 && b.daBo.length === 0 && b.sapMo.length === 0, 'không tuỳ chỉnh = như cũ');
  });

  check('BC-19 · LG-2: đợt thêm mở ở tương lai — "sắp mở", chưa viết / chip / việc Admin; sửa ngày (hạn ≥ ngày mở), xoá; tới ngày mở như đợt thường', () => thu(() => {
    const admin_ = nguoi('office_admin', 'MB');
    const r = dq.doiDotBaoCaoPh(P.mbManager, { viec: 'them', classIds: [lop], ten: 'Hẹn trước', mo: d.addDaysIso(TODAY, 3), han: d.addDaysIso(TODAY, 9) });
    const ma = r.ma[0].ma, id = r.dotIds[0];
    xoaNho();
    const tr = bc.trangBaoCaoPh(P.mbManager, lop, null);
    assert(!tr.dsDot.some((x: any) => x.ma === ma) && tr.dsSapMo.some((x: any) => x.ma === ma && x.mo === d.addDaysIso(TODAY, 3) && x.ten === 'Hẹn trước'), JSON.stringify(tr.dsSapMo));
    assert(bc.trangBaoCaoPh(P.lrTeacher, lop, null).dsSapMo.some((x: any) => x.ma === ma), 'GV của lớp cũng thấy "sắp mở"');
    const xem = bc.trangBaoCaoPh(P.mbManager, lop, ma);
    assert(xem.dot === null && xem.sapMo?.ma === ma && xem.em.length === 0, 'chọn đợt sắp mở → thẻ, không bảng: ' + JSON.stringify(xem.sapMo));
    const sid = tr.em[0]?.id ?? (conn.prepare("SELECT student_id id FROM enrollments WHERE class_id = ? AND status = 'active'").get(lop) as any).id;
    assertThrows(() => bc.luuBaoCaoPh(P.lrTeacher, lop, { dot: ma, phan: 'listening', studentId: sid, muc: {}, chu: 'x' }), /./, 'chưa mở: không viết');
    assert(bc.chipBaoCaoPh(P.mbManager, lop)?.dot !== ma, 'chưa mở: không chip');
    /* sửa ngày + tên; hạn trước ngày mở bị chặn; GV không sửa */
    assertThrows(() => dq.doiDotBaoCaoPh(P.mbManager, { viec: 'sua', dotId: id, mo: d.addDaysIso(TODAY, 5), han: d.addDaysIso(TODAY, 4) }), /./, 'hạn trước ngày mở');
    assertThrows(() => dq.doiDotBaoCaoPh(P.lrTeacher, { viec: 'sua', dotId: id, mo: TODAY, han: TODAY }), /./, 'GV không sửa');
    dq.doiDotBaoCaoPh(P.mbManager, { viec: 'sua', dotId: id, ten: 'Hẹn lại', mo: d.addDaysIso(TODAY, 7), han: d.addDaysIso(TODAY, 14) });
    xoaNho();
    const sau = bc.trangBaoCaoPh(P.mbManager, lop, null).dsSapMo.find((x: any) => x.ma === ma);
    assert(sau?.mo === d.addDaysIso(TODAY, 7) && sau.han === d.addDaysIso(TODAY, 14) && sau.nhan === 'Hẹn lại', JSON.stringify(sau));
    /* sửa ngày mở về hôm nay → mở như đợt thường, GV viết được */
    dq.doiDotBaoCaoPh(P.mbManager, { viec: 'sua', dotId: id, mo: TODAY, han: d.addDaysIso(TODAY, 6) });
    xoaNho();
    const mo = bc.trangBaoCaoPh(P.mbManager, lop, ma);
    assert(mo.dot === ma && mo.em.length > 0 && !mo.dsSapMo.some((x: any) => x.ma === ma), 'tới ngày mở: đợt thường');
    assert(bc.luuBaoCaoPh(P.lrTeacher, lop, { dot: ma, phan: 'listening', studentId: mo.em[0].id, muc: { c1: 'tot', c2: 'tot', c3: 'kha', c4: 'kha' }, chu: 'ok' }).du === true, 'mở rồi viết được');
    /* xoá đợt sắp mở */
    const r2 = dq.doiDotBaoCaoPh(P.mbManager, { viec: 'them', classIds: [lop], mo: d.addDaysIso(TODAY, 2), han: d.addDaysIso(TODAY, 3) });
    dq.doiDotBaoCaoPh(P.mbManager, { viec: 'xoa', dotIds: r2.dotIds });
    xoaNho();
    assert(!bc.trangBaoCaoPh(P.mbManager, lop, null).dsSapMo.some((x: any) => x.ma === r2.ma[0].ma), 'xoá đợt sắp mở');
    const acts = (conn.prepare("SELECT DISTINCT action FROM audit_logs WHERE action = 'bao_cao_ph.dot_sua'").all() as any[]);
    assert(acts.length === 1, 'nhật ký sửa đợt');
  }));

  check('BC-17 · RA-LOI-0711j: chip tab — đợt mới nhất đã đủ không che đợt trước còn thiếu (≤ 7 ngày sau hạn); đợt đang mở vẫn thắng', () => thu(() => {
    /* N124: đợt hạn trước mốc bật việc GV đã bỏ (chip cùng điều kiện) — phép kiểm dựng đợt SAU mốc như bản chính sau deploy (mốc lùi 30 ngày, trả lại cuối). */
    const mocCu = cfg.getConfig(require_mg.KHOA_MOC_BC_PH_VIEC_GV);
    cfg.setConfig(require_mg.KHOA_MOC_BC_PH_VIEC_GV, d.addDaysIso(TODAY, -30));
    try {
    const them = (mo: number, han: number) => dq.doiDotBaoCaoPh(P.mbManager, { viec: 'them', classIds: [lop], mo: d.addDaysIso(TODAY, mo), han: d.addDaysIso(TODAY, han) }).ma[0].ma as string;
    const a = them(-5, -3), b = them(-1, -1);
    xoaNho();
    const trB = bc.trangBaoCaoPh(P.mbManager, lop, b);
    viet(lop, b, trB.em, trB.phan);   // đợt mới nhất (B) đủ — đợt A còn thiếu, quá hạn 3 ngày
    xoaNho();
    let chip = bc.chipBaoCaoPh(P.mbManager, lop);
    assert(chip?.dot === a && chip.quaHan === 3, `chip phải nhắc đợt ${a} quá hạn 3 ngày: ${JSON.stringify(chip)}`);
    const moi = them(-1, 2);   // một đợt đang mở → chip đợt đang mở như cũ
    xoaNho();
    chip = bc.chipBaoCaoPh(P.mbManager, lop);
    assert(chip?.dot === moi && chip.quaHan === 0, `đợt đang mở thắng: ${JSON.stringify(chip)}`);
    } finally { if (mocCu) cfg.setConfig(require_mg.KHOA_MOC_BC_PH_VIEC_GV, mocCu); xoaNho(); }
  }));

  check('BC-18 · BC-PH-MOC: đợt FT theo tuần khai giảng (như đầu trang), không theo start_date lệch; sửa khai giảng → start_date theo', () => thu(() => {
    const ky = (ws: string) => (conn.prepare('SELECT id FROM report_periods WHERE week_start = ?').get(ws) as any)?.id as number;
    const qua = ky(d.addDaysIso(TODAY, -42 - ((new Date(TODAY).getUTCDay() + 6) % 7)));
    assert(qua, 'seed thiếu kỳ 6 tuần trước');
    /* Như CP FT 130 bản chính: start_date nhập nhầm năm sau, tuần khai giảng đã qua. */
    conn.prepare('UPDATE classes SET start_date = ?, start_period_id = ? WHERE id = ?').run('2027-03-08', qua, lop);
    xoaNho();
    const c = conn.prepare('SELECT * FROM classes WHERE id = ?').get(lop);
    const r = bc.dotCuaLop(c, TODAY);
    assert(r.ds.length > 0 && !r.dau, `khai giảng 6 tuần trước → có đợt tháng, không "Đợt đầu": ${JSON.stringify({ ds: r.ds.map((x: any) => x.ma), dau: r.dau })}`);
    conn.prepare('UPDATE classes SET start_date = ? WHERE id = ?').run('2027-03-08', lop);
    sch.setClassProgress(P.mbManager, lop, { startPeriodId: qua });
    const ws = (conn.prepare('SELECT week_start FROM report_periods WHERE id = ?').get(qua) as any).week_start;
    const sd = (conn.prepare('SELECT start_date FROM classes WHERE id = ?').get(lop) as any).start_date;
    assert(sd === ws, `sửa tuần khai giảng → start_date = ${ws}, đang ${sd}`);
  }));

  const fs = await import('node:fs');
  const path = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
  const doc = (f: string) => fs.readFileSync(path.join(repo, f), 'utf8').replace(/\r\n/g, '\n');
  check('BC-11 · RA-LOI-0611: lưu xong quên bản vừa xem; "Sửa" điểm theo loại đợt; hết HV thiếu → thẻ Xong; chip quá hạn tại chỗ; ✕ không nuốt cú bấm; ?dot= cũ về mặc định; mẫu Xuất theo vai', () => {
    const tab = doc('web/src/modules/classes/TabBaoCaoPh.tsx');
    assert(/moi\.daLuu = f;[\s\S]{0,300}quenBanXem\(`\/classes\/\$\{lopId\}\/bao-cao-ph`\)/.test(tab), 'lưu xong phải quên bản vừa xem (mở lại panel dựng form từ bản cũ → ghi đè chữ)');
    assert(tab.includes('const coTheSua = thang || tong != null;') && tab.includes('thang={data.ft}'), 'lớp thường chưa có điểm gốc: không có nút Sửa');
    assert(tab.includes('if (keTiep) setChon(keTiep.id); else setXong(true);'), 'hết HV thiếu khác → thẻ Xong (PTA 06/11: không đứng im)');
    const lop_ = doc('web/src/modules/classes/ClassOverviewPage.tsx');
    assert(tab.includes('onDuHet(data.dot,') && lop_.includes('bcDu && bcDu === bc?.dot ? []'), 'badge tab Báo cáo PH tắt tại chỗ khi tab thấy đủ (không thêm request; GD-6: số thay chip đợt)');
    assert(tab.includes('const dongPanel0 = dongSauKhiLuu(hang, onDong, baoChuaLuu);') && tab.includes('const dongPanel = () => { xaHet(); return dongPanel0(); };'), '✕ / Esc (đã qua hộp Bỏ chữ) không dùng cờ nút; đẩy ngay phần chờ gửi (BC-GOP-HANG)');
    assert(/error\?\.status === 404 && dot\) onDot\(null\)/.test(tab), '?dot= không còn → đợt mặc định');
    const ngan = doc('web/src/modules/students/NganXuatDs.tsx');
    assert(ngan.includes('VAI_XUAT_BC.includes(r)') && ngan.includes('coBc && (') && /setDem\(null\); setLoi\(null\);/.test(ngan), 'mẫu Báo cáo PH theo vai + đếm lại xoá lỗi cũ');
    /* Cùng một nguồn vai với máy chủ: Admin / TVV xuất được, GV không. */
    assert(d.VAI_XUAT_BC.join() === 'manager,system_admin,office_admin,consultant,cx' && !d.VAI_XUAT_BC.includes('teacher'), d.VAI_XUAT_BC.join());
    /* Máy chủ (đối chiếu web): lớp thường, em chưa có điểm bài → sửa tay bị chặn (web không còn nút). */
    let daKiem = false;
    thu(() => {
      const lt = conn.prepare(`SELECT c.id FROM classes c JOIN branches b ON b.id = c.branch_id WHERE b.code = 'MB' AND c.status = 'active' AND c.programme_code IN ('BE','ELE') ORDER BY c.id`).all() as any[];
      for (const { id } of lt) {
        const tr = bc.trangBaoCaoPh(P.mbManager, id, null);
        if (!tr.dot || !tr.em.length) continue;
        const ph = bc.phanBaoCaoPh(P.mbManager, id, tr.dot, 'listening');
        const e = ph.em.find((x: any) => !x.goc);
        if (!e) continue;
        assertThrows(() => bc.luuBaoCaoPh(P.mbManager, id, { dot: tr.dot, phan: 'listening', studentId: e.id, diemSua: 6 }), /Chưa có điểm bài/, 'lớp thường thiếu điểm gốc');
        daKiem = true;
        return;
      }
    });
    assert(daKiem, 'seed không còn lớp thường MB có đợt + HV thiếu điểm L — đổi lớp mẫu của phép kiểm');
  });

  /* ------------------------------------------------------------ LG-3: việc GV "Báo cáo PH" */
  check('BC-20 · LG-3: việc GV "Báo cáo PH" — mỗi lớp × đợt một dòng (GVCN kiêm kỹ năng một dòng); xong khi đủ phần của mình; N40 / N71: quá hạn GIỮ tới khi xong (cả sau 7 ngày, khi QL đã có dòng nhắc N49); không đợt trước ngày bật; vai khác không có', () => thu(() => {
    const han = d.addDaysIso(TODAY, 6);
    const r = dq.doiDotBaoCaoPh(P.mbManager, { viec: 'them', classIds: [lop], ten: 'Đợt việc GV', mo: TODAY, han });
    const ma = r.ma[0].ma;
    xoaNho();
    const tr = bc.trangBaoCaoPh(P.mbManager, lop, ma);
    const em = tr.em.map((e: any) => e.id);
    assert(em.length > 1, 'tiền đề: lớp có HV');
    const cua = (pp: any, homNay = TODAY, batTu = '') => xbc.viecBaoCaoPhGv([pp], homNay, batTu).filter((v: any) => v.classId === lop && v.dot === ma);
    /* mỗi GV có phần: một dòng, đúng phần của mình; GVCN kiêm kỹ năng: một dòng gồm Chung + phần kỹ năng */
    for (const [ten, gv] of [['L', P.lrTeacher], ['W1', P.w1Teacher], ['S', P.sTeacher], ['GVCN', P.coreTeacher]] as const) {
      const v = cua(gv);
      const phanGv = new Set(gv.assignments.filter((a: any) => a.classId === lop).map((a: any) => (a.isCore ? 'chung' : a.skill)));
      assert(v.length === 1 && v[0].soEm === em.length && v[0].thieu === em.length && v[0].phan.every((k: string) => phanGv.has(k)), `${ten}: ${JSON.stringify(v)}`);
    }
    assert(cua(P.coreTeacher)[0].phan.includes('chung'), 'GVCN có phần Chung');
    /* xong: GV W1 (chỉ W1) — người khác viết W1 ("hai GV cùng phần" theo bản ghi em × phần): còn n − 1 em, rồi đủ mọi em → việc rời; GV khác còn */
    const W1 = tr.phan.filter((x: any) => x.khoa === 'writing1');
    assert(P.w1Teacher.assignments.filter((a: any) => a.classId === lop).every((a: any) => a.skill === 'writing1' && !a.isCore), 'tiền đề: GV W1 thuần');
    viet(lop, ma, tr.em.slice(0, 1), W1);
    xoaNho();
    assert(cua(P.w1Teacher)[0]?.thieu === em.length - 1 && cua(P.sTeacher)[0]?.thieu === em.length, 'W1: còn n − 1 HV; S không đổi');
    viet(lop, ma, tr.em, W1);
    xoaNho();
    assert(cua(P.w1Teacher).length === 0 && cua(P.sTeacher).length === 1, 'W1 đủ mọi HV → việc rời; S còn');
    /* PTA 30/11: nháp (bản ghi chưa đủ) ≠ chưa viết — vẫn tính thiếu, nhưng dòng nói rõ "n đang nháp"; ba trạng thái: nháp / đủ phần GV / đủ cả lớp. */
    const phanS = cua(P.sTeacher)[0].phan[0];
    assert(cua(P.sTeacher)[0].nhap === 0, 'chưa ai nháp → nhap = 0');
    conn.prepare("INSERT INTO bao_cao_ph (class_id, dot, student_id, phan, du, sua_luc) VALUES (?, ?, ?, ?, 0, ?)").run(lop, ma, em[0], phanS, '2026-01-01T00:00:00.000Z');
    xoaNho();
    const vS = cua(P.sTeacher)[0], dongS = mw.myWork(P.sTeacher).items.find((x: any) => x.key === `bc-ph:${P.sTeacher.userId}:${lop}:${ma}`);
    assert(vS.nhap === 1 && vS.thieu === em.length, 'nháp tính thiếu: ' + JSON.stringify(vS));
    assert(dongS.nhap === 1 && dongS.count === em.length && /(1 đang nháp)/.test(dongS.reason) && /1 nháp/.test(dongS.statusLabel), 'dòng ghi nháp: ' + JSON.stringify([dongS.nhap, dongS.reason, dongS.statusLabel]));
    conn.prepare('DELETE FROM bao_cao_ph WHERE dot = ? AND student_id = ? AND phan = ? AND du = 0').run(ma, em[0], phanS);
    /* N40 sửa theo N71 (chủ SP 25/11 "Giữ tới khi xong"): quá hạn KHÔNG rời sau 7 ngày — còn tới khi viết xong; không sinh cho đợt có hạn trước ngày bật */
    assert(cua(P.sTeacher, d.addDaysIso(han, 7)).length === 1 && cua(P.sTeacher, d.addDaysIso(han, 8)).length === 1 && cua(P.sTeacher, d.addDaysIso(han, 60)).length === 1,
      'N71 · quá hạn > 7 ngày GV vẫn giữ việc');
    /* N49 giữ: quá hạn > 7 ngày → QL có MỘT dòng nhắc lớp × đợt, cùng lúc GV vẫn giữ việc; ≤ 7 ngày chưa nhắc QL. */
    const qlNhac = (ngay: string) => { cfg.setConfig('demo_date', ngay); xoaNho(); return xbc.viecBcPhQuaHanQl(P.mbManager, null).filter((v: any) => v.classId === lop && v.dot === ma); };
    try {
      assert(qlNhac(d.addDaysIso(han, 7)).length === 0, 'N49 · quá hạn 7 ngày chưa nhắc QL');
      const nhac = qlNhac(d.addDaysIso(han, 8));
      assert(nhac.length === 1 && nhac[0].thieu > 0, `N49 · quá hạn 8 ngày: QL một dòng nhắc ${JSON.stringify(nhac)}`);
      assert(cua(P.sTeacher, d.addDaysIso(han, 8)).length === 1, 'N71 · cùng lúc GV vẫn có việc');
    } finally { cfg.setConfig('demo_date', TODAY); xoaNho(); }
    assert(cua(P.sTeacher, TODAY, d.addDaysIso(han, 1)).length === 0 && cua(P.sTeacher, TODAY, han).length === 1, 'ngày bật');
    /* em Tạm dừng không tính */
    conn.prepare("UPDATE students SET status = 'paused' WHERE id = ?").run(em[em.length - 1]);
    xoaNho();
    assert(cua(P.sTeacher)[0].soEm === em.length - 1, 'HV Tạm dừng không tính');
    /* /my-work: GV có dòng nhóm bao_cao_ph (hạn = hạn đợt, chưa tới hạn → normal); QL / Admin / TVV không có */
    const it = mw.myWork(P.sTeacher).items.find((x: any) => x.key === `bc-ph:${P.sTeacher.userId}:${lop}:${ma}`);
    assert(it && it.group === 'bao_cao_ph' && it.due === han && it.urgency === 'normal' && it.mine && it.classId === lop && it.count === em.length - 1, JSON.stringify(it));
    for (const x of [P.mbManager, admin, nguoi('consultant', 'MB')].filter(Boolean)) {
      assert(!mw.myWork(x).items.some((y: any) => y.group === 'bao_cao_ph'), `${x.fullName}: không có việc Báo cáo PH`);
    }
    const ql = mw.myWork(P.mbManager, { nguoi: 'tat-ca' }).items.find((x: any) => x.key === `bc-ph:${P.sTeacher.userId}:${lop}:${ma}`);
    assert(ql && !ql.mine && ql.ownerId === P.sTeacher.userId, 'QL "Tất cả" thấy việc của GV (như "Của một GV"): ' + JSON.stringify(ql));
    /* đổi GV giữa đợt: GV S hết phân công → hết việc */
    conn.prepare("UPDATE teacher_assignments SET effective_to = ? WHERE class_id = ? AND skill = 'speaking' AND status = 'active'").run(d.addDaysIso(TODAY, -1), lop);
    xoaNho();
    assert(cua(loadPrincipal(P.sTeacher.userId)).length === 0, 'GV hết phân công → không còn việc');
  }));

  check('BC-21 · LG-3: Admin nhận MỘT tin khi lớp × đợt đủ hết báo cáo (kèm việc "Xuất báo cáo PH"); chưa đủ không có tin', () => thu(() => {
    const r = dq.doiDotBaoCaoPh(P.mbManager, { viec: 'them', classIds: [lop], mo: TODAY, han: d.addDaysIso(TODAY, 6) });
    const ma = r.ma[0].ma;
    xoaNho();
    const tr = bc.trangBaoCaoPh(P.mbManager, lop, ma);
    const tin = () => conn.prepare("SELECT user_id, title, duong FROM notifications WHERE kind = 'bc_ph_du' AND dedup_key = ?").all(`bc_ph_du:${lop}:${ma}`) as any[];
    viet(lop, ma, tr.em.slice(1), tr.phan);
    viet(lop, ma, tr.em.slice(0, 1), tr.phan.slice(1));
    assert(tin().length === 0, 'chưa đủ: không tin');
    viet(lop, ma, tr.em.slice(0, 1), tr.phan.slice(0, 1));
    const t1 = tin();
    assert(admin && t1.some((x) => x.user_id === admin.userId) && t1.every((x) => x.duong.includes(encodeURIComponent(ma))), JSON.stringify(t1));
    assert(!t1.some((x) => x.user_id === P.mbManager.userId), 'QL không nhận');
    viet(lop, ma, tr.em.slice(0, 1), tr.phan.slice(0, 1));   // lưu lại khi đã đủ
    assert(tin().length === t1.length, 'đúng một lần mỗi người');
  }));

  check('BC-22 · LG-3: mốc bật việc GV (demo_config, migrate ghi một lần): đợt hạn trước mốc không sinh việc, sau mốc có; migrate chạy lặp không đổi; thiếu mốc = hôm nay', () => thu(() => {
    const mg: any = require_mg;
    const { setConfig } = cfg;
    const r = dq.doiDotBaoCaoPh(P.mbManager, { viec: 'them', classIds: [lop], mo: d.addDaysIso(TODAY, -3), han: d.addDaysIso(TODAY, -1) });
    const khoa = `bc-ph:${P.sTeacher.userId}:${lop}:${r.ma[0].ma}`;
    const co = () => { xoaNho(); return mw.myWork(P.sTeacher).items.some((x: any) => x.key === khoa); };
    setConfig(mg.KHOA_MOC_BC_PH_VIEC_GV, d.addDaysIso(TODAY, -5));
    assert(co(), 'đợt mở trước mốc nhưng hạn sau mốc → có việc (đợt chưa qua lúc bật)');
    setConfig(mg.KHOA_MOC_BC_PH_VIEC_GV, TODAY);
    assert(!co(), 'đợt có hạn trước mốc (đã qua lúc bật) → không việc');
    conn.prepare('DELETE FROM demo_config WHERE key = ?').run(mg.KHOA_MOC_BC_PH_VIEC_GV);
    assert(!co(), 'thiếu mốc = hôm nay: đợt đã qua không sinh việc');
    const ap: string[] = [];
    mg.migratePrBcPhViecGv(conn, ap);
    xoaNho();
    const v1 = (conn.prepare('SELECT value FROM demo_config WHERE key = ?').get(mg.KHOA_MOC_BC_PH_VIEC_GV) as any)?.value;
    assert(v1 === TODAY && ap.length === 1, `migrate ghi mốc = ngày nghiệp vụ: ${v1}`);
    setConfig('demo_date', d.addDaysIso(TODAY, 3));
    mg.migratePrBcPhViecGv(conn, ap);
    const v2 = (conn.prepare('SELECT value FROM demo_config WHERE key = ?').get(mg.KHOA_MOC_BC_PH_VIEC_GV) as any)?.value;
    assert(v2 === v1 && ap.length === 1, 'chạy lặp không đổi mốc');
  }));

  check('BC-22b · N124: migrate MỘT lần đẩy mốc lên ngày chạy — việc đợt quá hạn biến mất, đợt còn hạn còn, bản ghi đã viết giữ; chạy lại không đổi', () => thu(() => {
    const mg: any = require_mg;
    const { setConfig } = cfg;
    setConfig('demo_date', TODAY);
    const qua = dq.doiDotBaoCaoPh(P.mbManager, { viec: 'them', classIds: [lop], ten: 'Đợt cũ N124', mo: d.addDaysIso(TODAY, -6), han: d.addDaysIso(TODAY, -2) });
    const con = dq.doiDotBaoCaoPh(P.mbManager, { viec: 'them', classIds: [lop], ten: 'Đợt còn hạn N124', mo: TODAY, han: d.addDaysIso(TODAY, 3) });
    const kq = (ma: string) => `bc-ph:${P.sTeacher.userId}:${lop}:${ma}`;
    const co = (ma: string) => { xoaNho(); return mw.myWork(P.sTeacher).items.some((x: any) => x.key === kq(ma)); };
    setConfig(mg.KHOA_MOC_BC_PH_VIEC_GV, d.addDaysIso(TODAY, -30));   // bản chính trước deploy: mốc cũ, đợt quá hạn còn việc
    conn.prepare('DELETE FROM demo_config WHERE key = ?').run(mg.KHOA_BO_BC_PH_CU);
    const baoTruoc = (conn.prepare('SELECT COUNT(*) AS n FROM bao_cao_ph').get() as any).n;
    assert(co(qua.ma[0].ma) && co(con.ma[0].ma), 'trước migrate: cả hai đợt có việc');
    const ap: string[] = [];
    mg.migratePrBcPhViecGv(conn, ap);
    assert(ap.length === 1 && ap[0].startsWith('N124'), `migrate báo đúng một dòng: ${ap}`);
    assert(!co(qua.ma[0].ma), 'sau migrate: đợt quá hạn không còn việc');
    assert(co(con.ma[0].ma), 'sau migrate: đợt còn hạn vẫn có việc (N40)');
    assert((conn.prepare('SELECT COUNT(*) AS n FROM bao_cao_ph').get() as any).n === baoTruoc, 'bản ghi báo cáo đã viết giữ nguyên');
    setConfig('demo_date', d.addDaysIso(TODAY, 3));
    mg.migratePrBcPhViecGv(conn, ap);
    assert(ap.length === 1 && (conn.prepare('SELECT value FROM demo_config WHERE key = ?').get(mg.KHOA_MOC_BC_PH_VIEC_GV) as any).value === TODAY, 'chạy lần hai không đổi mốc');
    setConfig('demo_date', TODAY);
  }));

  /* ------------------------------------------------------------ BAO-PH-DAT-NHANH (chủ SP 15/11) */
  check('BC-23 · Đặt nhanh: chỉ ô trống (ô có mức / đặt sẵn giữ, chữ giữ) · quyền như lưu một ô · lỗi một phần · Hoàn tác đúng ô (ô sửa sau giữ, dòng mới rỗng xoá) · trần câu', () => thu(() => {
    const { soCauSql, soDongSql } = nc;
    const r0 = dq.doiDotBaoCaoPh(P.mbManager, { viec: 'them', classIds: [lop], ten: 'Đợt đặt nhanh', mo: TODAY, han: d.addDaysIso(TODAY, 6) });
    const ma = r0.ma[0].ma;
    xoaNho();
    const tr = bc.trangBaoCaoPh(P.lrTeacher, lop, ma);
    const [e0, e1] = tr.em;
    assert(e0 && e1, 'tiền đề: lớp có ≥ 2 HV');
    bc.luuBaoCaoPh(P.lrTeacher, lop, { dot: ma, phan: 'listening', studentId: e0.id, muc: { c1: 'kha' }, chu: 'Nghe ổn' });
    xoaNho();
    const L = d.boPhanBc('FT')[1];
    const ph = bc.phanBaoCaoPh(P.lrTeacher, lop, ma, 'listening');
    const o = Object.fromEntries(ph.em.map((e: any) => [e.id, d.tieuChiTrong(L, e.banGhi, e.mucTruoc)]).filter(([, k]: any) => k.length));
    assert(o[e0.id]?.join() === 'c2,c3,c4', 'HV 0: c1 đã có → chỉ c2..c4 trống: ' + JSON.stringify(o[e0.id]));
    /* quyền: Admin không viết; GV L không đặt phần không phải của mình */
    if (admin) assertThrows(() => bc.datNhanhBaoCaoPh(admin, lop, { dot: ma, phan: 'listening', muc: 'tot', o }), /phân công/, 'Admin');
    if (!P.lrTeacher.assignments.some((a: any) => a.classId === lop && a.skill === 'speaking')) {
      assertThrows(() => bc.datNhanhBaoCaoPh(P.lrTeacher, lop, { dot: ma, phan: 'speaking', muc: 'tot', o: { [e0.id]: ['c1'] } }), /phân công/, 'GV L đặt S');
    }
    assertThrows(() => bc.datNhanhBaoCaoPh(P.lrTeacher, lop, { dot: ma, phan: 'listening', muc: 'gioi', o }), /Mức/, 'mức lạ');
    assertThrows(() => bc.datNhanhBaoCaoPh(P.lrTeacher, lop, { dot: ma, phan: 'listening', muc: 'tot', o: { [e0.id]: ['i1'] } }), /ô/, 'tiêu chí phần khác');
    /* đặt: c1 của em 0 gửi kèm (đã có) → bỏ qua, không đè; em lạ → lỗi riêng, em khác vẫn lưu */
    xoaNho();
    const c0 = soCauSql(), r0d = soDongSql();
    const r = bc.datNhanhBaoCaoPh(P.lrTeacher, lop, { dot: ma, phan: 'listening', muc: 'tot', o: { ...o, [e0.id]: ['c1', ...o[e0.id]], 99999999: ['c1'] } });
    const cau = soCauSql() - c0, dong = soDongSql() - r0d;
    console.log(`    đo đặt nhanh ${Object.keys(o).length} HV: ${cau} câu, ${dong} dòng`);
    assert(cau <= TRAN_GHI_LO.datNhanhBaoCaoPh, `${cau} câu > ${TRAN_GHI_LO.datNhanhBaoCaoPh}`);
    assert(r.boQua === 1 && r.loi.length === 1 && r.loi[0].studentId === 99999999, JSON.stringify(r));
    assert(r.soO === Object.values(o).reduce((n: number, k: any) => n + k.length, 0), 'đặt đúng số ô hộp đếm');
    xoaNho();
    const sau = bc.phanBaoCaoPh(P.lrTeacher, lop, ma, 'listening');
    const b0 = sau.em.find((e: any) => e.id === e0.id).banGhi;
    assert(b0.muc.c1 === 'kha' && b0.muc.c2 === 'tot' && b0.chu === 'Nghe ổn' && sau.em.find((e: any) => e.id === e0.id).du, 'HV 0: c1 giữ, chữ giữ → đủ');
    assert(r.o.find((x: any) => x.studentId === e0.id).o === 'du' && r.thieuChu === r.o.filter((x: any) => x.o !== 'du').length, 'HV thiếu nhận xét đếm đúng');
    const b1 = sau.em.find((e: any) => e.id === e1.id).banGhi;
    assert(b1 && d.tieuChiPhan(L).every((x: any) => b1.muc[x.khoa]) && !sau.em.find((e: any) => e.id === e1.id).du, 'HV 1: đủ mức, chưa nhận xét → nháp');
    /* đặt lại: không còn ô trống → không ghi gì */
    assert(bc.datNhanhBaoCaoPh(P.lrTeacher, lop, { dot: ma, phan: 'listening', muc: 'yeu', o }).soO === 0, 'lần hai không đè');
    /* người khác sửa c2 em 1 sau khi đặt → Hoàn tác giữ ô đó */
    bc.luuBaoCaoPh(P.mbManager, lop, { dot: ma, phan: 'listening', studentId: e1.id, ...b1, muc: { ...b1.muc, c2: 'yeu' } });
    const kq = Object.fromEntries(r.o.map((x: any) => [x.studentId, x.khoa]));
    const h = bc.datNhanhBaoCaoPh(P.lrTeacher, lop, { dot: ma, phan: 'listening', muc: 'tot', hoanTac: true, o: kq, moi: r.o.filter((x: any) => x.moi).map((x: any) => x.studentId) });
    assert(h.boQua === 1, 'Hoàn tác bỏ qua ô đã sửa: ' + JSON.stringify(h));
    xoaNho();
    const ht = bc.phanBaoCaoPh(P.lrTeacher, lop, ma, 'listening');
    const h0 = ht.em.find((e: any) => e.id === e0.id).banGhi, h1 = ht.em.find((e: any) => e.id === e1.id).banGhi;
    assert(h0.muc.c1 === 'kha' && !h0.muc.c2 && h0.chu === 'Nghe ổn', 'HV 0 về như trước: ' + JSON.stringify(h0));
    assert(h1 && h1.muc.c2 === 'yeu' && !h1.muc.c1, 'HV 1: còn ô người khác sửa: ' + JSON.stringify(h1));
    const conDong = ht.em.filter((e: any) => !o[e.id] || e.id === e0.id || e.id === e1.id ? false : e.banGhi);
    assert(!conDong.length, 'HV mới khác: dòng rỗng đã xoá: ' + JSON.stringify(conDong.map((e: any) => e.banGhi)));
    assert(bc.trangBaoCaoPh(P.lrTeacher, lop, ma).em.filter((e: any) => e.o.listening).length === 2, 'tab: chỉ HV 0, HV 1 còn bản ghi');
    const nk = conn.prepare("SELECT COUNT(*) n FROM audit_logs WHERE action IN ('bao_cao_ph.dat_nhanh', 'bao_cao_ph.hoan_dat_nhanh')").get() as any;
    assert(nk.n >= r.o.length + h.o.length, 'nhật ký từng HV');
  }));
  /* ------------------------------------------------------------ BC-GOP-HANG (PTA 30/11: giảm compute — tự lưu gộp theo HÀNG) */
  check('BC-25 · Lưu MỘT hàng (HV × phần) một PUT: đủ mức + chữ + điểm một lần · số câu ≤ trần · nhật ký đúng một dòng · hai người sửa cùng hàng: lần sau thắng (không chặn) · Hoàn tác = lưu lại bản trước', () => thu(() => {
    const ma = dq.doiDotBaoCaoPh(P.mbManager, { viec: 'them', classIds: [lop], ten: 'Đợt gộp hàng', mo: TODAY, han: d.addDaysIso(TODAY, 6) }).ma[0].ma;
    xoaNho();
    const [e0] = bc.trangBaoCaoPh(P.lrTeacher, lop, ma).em;
    const hang = { dot: ma, phan: 'listening', studentId: e0.id, muc: { c1: 'tot', c2: 'kha', c3: 'tot', c4: 'kha' }, chu: 'Nghe tốt, cần luyện thêm', diemSua: 6.5 };
    const nk0 = (conn.prepare("SELECT COUNT(*) n FROM audit_logs WHERE action = 'bao_cao_ph.luu'").get() as any).n;
    xoaNho();
    const c0 = nc.soCauSql();
    const r = bc.luuBaoCaoPh(P.lrTeacher, lop, hang);
    const cau = nc.soCauSql() - c0;
    console.log(`    đo PUT một hàng (4 tiêu chí + chữ + điểm), request nguội: ${cau} câu`);
    assert(r.du === true && r.suaLuc, JSON.stringify(r));
    assert(cau <= TRAN_GHI_LO.luuBaoCaoPhHang, `${cau} câu > ${TRAN_GHI_LO.luuBaoCaoPhHang}`);
    const nk1 = (conn.prepare("SELECT COUNT(*) n FROM audit_logs WHERE action = 'bao_cao_ph.luu'").get() as any).n;
    assert(nk1 - nk0 === 1, 'MỘT lần lưu một hàng = MỘT dòng nhật ký, không theo số ô');
    const doc = (): any => { xoaNho(); return bc.phanBaoCaoPh(P.lrTeacher, lop, ma, 'listening').em.find((e: any) => e.id === e0.id).banGhi; };
    assert(JSON.stringify(doc().muc) === JSON.stringify(hang.muc) && doc().chu === hang.chu && doc().diemSua === 6.5, 'cả hàng vào một lần');
    /* hai người sửa cùng hàng (GV + QL viết hộ): không có phiên bản để 409 — lần sau cùng thắng, cả hàng thay một lần (không trộn ô hai người). */
    bc.luuBaoCaoPh(P.mbManager, lop, { ...hang, muc: { c1: 'yeu' }, chu: 'QL sửa' });
    bc.luuBaoCaoPh(P.lrTeacher, lop, { ...hang, muc: { c2: 'tot' }, chu: 'GV sửa sau' });
    assert(JSON.stringify(doc().muc) === JSON.stringify({ c2: 'tot' }) && doc().chu === 'GV sửa sau', 'lần sau thắng nguyên hàng');
    /* Hoàn tác (web gửi lại bản trước của đúng hàng) */
    bc.luuBaoCaoPh(P.lrTeacher, lop, hang);
    assert(JSON.stringify(doc().muc) === JSON.stringify(hang.muc), 'Hoàn tác trả đúng hàng');
  }));
  check('BC-24 · BO-BAO-CAO-PH: Head bỏ báo cáo MỘT HV một đợt → rời việc GV / chip / việc Admin / nhắc QL / "n/N" / tệp xuất; bài đã viết giữ; Hoàn tác trả lại; GV, TVV 403; đợt sau vẫn có; trần câu', () => thu(() => {
    const { soCauSql } = nc;
    const han = d.addDaysIso(TODAY, 6);
    const ma = dq.doiDotBaoCaoPh(P.mbManager, { viec: 'them', classIds: [lop], ten: 'Đợt bỏ HV', mo: TODAY, han }).ma[0].ma;
    xoaNho();
    const tr = bc.trangBaoCaoPh(P.mbManager, lop, ma);
    const [e0] = tr.em;
    const n = tr.em.length;
    assert(n > 1 && tr.em.every((e: any) => e.bo === null), 'tiền đề: lớp có ≥ 2 HV, chưa HV nào bỏ');
    const cuaS = (homNay = TODAY) => xbc.viecBaoCaoPhGv([P.sTeacher], homNay).filter((v: any) => v.classId === lop && v.dot === ma);
    assert(cuaS()[0]?.soEm === n && cuaS()[0]?.thieu === n, 'trước: GV S thiếu n HV');
    /* GV viết dở em 0 trước khi bị bỏ — bài phải giữ */
    bc.luuBaoCaoPh(P.lrTeacher, lop, { dot: ma, phan: 'listening', studentId: e0.id, muc: { c1: 'tot' }, chu: 'Đang viết dở' });
    const soBai = () => (conn.prepare('SELECT COUNT(*) n FROM bao_cao_ph WHERE dot = ? AND student_id = ?').get(ma, e0.id) as any).n;
    const bai0 = soBai();
    /* quyền: GV (kể cả GVCN), TVV, Head chi nhánh khác → 403 */
    const tvv = nguoi('consultant', 'MB');
    for (const x of [P.lrTeacher, P.coreTeacher, tvv, P.cpManager].filter(Boolean)) {
      let ma403 = 0;
      try { bc.boEmBaoCaoPh(x, lop, { dot: ma, studentIds: [e0.id] }); } catch (err: any) { ma403 = err?.status ?? -1; }
      assert(ma403 === 403, `${x.fullName}: phải 403, được ${ma403}`);
    }
    assert(bc.trangBaoCaoPh(P.lrTeacher, lop, ma).quyetDot === false, 'GV không thấy ⋯ Không báo cáo');
    assertThrows(() => bc.boEmBaoCaoPh(P.mbManager, lop, { dot: 'thang:2099-01', studentIds: [e0.id] }), /./, 'đợt chưa mở');
    assertThrows(() => bc.boEmBaoCaoPh(P.mbManager, lop, { dot: ma, studentIds: [99999999] }), /./, 'HV lạ');
    assertThrows(() => bc.boEmBaoCaoPh(P.mbManager, lop, { dot: ma, studentIds: [e0.id], khoiPhuc: 'true' }), /./, 'khoiPhuc không phải boolean → 400');
    /* em CÓ THẬT của lớp khác (cùng chi nhánh) qua id lớp mình → 404, không ghi */
    const lopKhac = classId('MB FT 102');
    const emKhac = (conn.prepare("SELECT student_id id FROM enrollments WHERE class_id = ? AND status = 'active' AND student_id NOT IN (SELECT student_id FROM enrollments WHERE class_id = ?) LIMIT 1").get(lopKhac, lop) as any)?.id;
    if (emKhac) {
      let ma404 = 0;
      try { bc.boEmBaoCaoPh(P.mbManager, lop, { dot: ma, studentIds: [emKhac] }); } catch (err: any) { ma404 = err?.status ?? -1; }
      assert(ma404 === 404 && !(conn.prepare('SELECT 1 FROM bao_cao_ph_bo_em WHERE student_id = ?').get(emKhac)), `HV lớp khác: phải 404, được ${ma404}`);
    }
    /* bỏ theo LỚP: dòng bỏ ghi ở lớp khác (cùng mã đợt) không làm em rời lớp này */
    conn.prepare('INSERT INTO bao_cao_ph_bo_em (student_id, dot, class_id, nguoi, luc) VALUES (?,?,?,?,?)').run(e0.id, ma, lopKhac, P.mbManager.userId, new Date().toISOString());
    xoaNho();
    assert(bc.trangBaoCaoPh(P.mbManager, lop, ma).em.find((e: any) => e.id === e0.id)?.bo === null && cuaS()[0]?.soEm === n, 'dòng bỏ của lớp khác không ảnh hưởng lớp này');
    conn.prepare('DELETE FROM bao_cao_ph_bo_em WHERE class_id = ?').run(lopKhac);

    /* Head bỏ — đo câu */
    xoaNho();
    const c0 = soCauSql();
    const r = bc.boEmBaoCaoPh(P.mbManager, lop, { dot: ma, studentIds: [e0.id] });
    const cau = soCauSql() - c0;
    console.log(`    đo bỏ báo cáo một HV: ${cau} câu`);
    assert(r.doi.join() === String(e0.id) && cau <= 14, `trần câu bỏ một HV: ${cau}`);   // lớp + đợt (tiến độ, tuỳ chỉnh) + em + ghi + nhật ký + đếm lớp đủ / tin Admin
    assert(bc.boEmBaoCaoPh(P.mbManager, lop, { dot: ma, studentIds: [e0.id] }).doi.length === 0, 'bỏ lặp: không lỗi, không ghi thêm');
    xoaNho();
    const sau = bc.trangBaoCaoPh(P.mbManager, lop, ma);
    const s0 = sau.em.find((e: any) => e.id === e0.id);
    assert(sau.em.length === n && s0?.bo?.luc && s0.bo.ten, 'tab: HV bỏ vẫn hiện (mờ) kèm ai / lúc nào: ' + JSON.stringify(s0?.bo));
    assert(cuaS()[0]?.soEm === n - 1 && cuaS()[0]?.thieu === n - 1, 'việc GV: n − 1 HV');
    assert(cuaS(d.addDaysIso(han, 30))[0]?.soEm === n - 1, 'quá hạn: HV bỏ không tính quá hạn');
    assert(!bc.phanBaoCaoPh(P.lrTeacher, lop, ma, 'listening').em.some((e: any) => e.id === e0.id), 'panel viết không có HV bỏ');
    assert(soBai() === bai0, 'bài đã viết của HV bỏ giữ nguyên');
    assert(bc.luuBaoCaoPh(P.lrTeacher, lop, { dot: ma, phan: 'listening', studentId: e0.id, muc: { c1: 'tot' }, chu: 'Gõ nốt' }).suaLuc, 'panel đang mở: lưu vẫn nhận (chữ không mất)');
    const xl = xbc.xuatLopBaoCaoPh(P.mbManager, lop, ma, null);
    assert(xl.dem.hocVien === n - 1 && !xl.sheets[0].aoa[0].includes(e0.ten), 'Excel lớp: không có HV bỏ');
    assertThrows(() => xbc.xuatLopBaoCaoPh(P.mbManager, lop, ma, e0.id), /./, 'xuất riêng HV bỏ: không có trong đợt');
    /* viết đủ mọi em CÒN LẠI → lớp đủ: chip không còn, QL không nhắc — em bỏ không chặn */
    viet(lop, ma, sau.em.filter((e: any) => e.id !== e0.id), sau.phan);
    xoaNho();
    assert(!cuaS().length, 'GV đủ phần mình (trừ HV bỏ) → việc rời');
    const chip = bc.chipBaoCaoPh(P.mbManager, lop);
    assert(!chip || chip.dot !== ma || chip.quaHan === 0, 'chip không báo quá hạn vì HV bỏ');
    try {
      cfg.setConfig('demo_date', d.addDaysIso(han, 9)); xoaNho();
      assert(!xbc.viecBcPhQuaHanQl(P.mbManager, null).some((v: any) => v.classId === lop && v.dot === ma), 'QL: không nhắc quá hạn vì HV bỏ');
    } finally { cfg.setConfig('demo_date', TODAY); xoaNho(); }
    const nk = conn.prepare("SELECT COUNT(*) n FROM audit_logs WHERE action = 'bao_cao_ph.bo_em' AND entity_id = ?").get(e0.id) as any;
    assert(nk.n === 1, 'nhật ký một dòng theo HV');

    /* Hoàn tác (= Khôi phục) → em trở lại mọi nơi */
    assert(bc.boEmBaoCaoPh(P.mbManager, lop, { dot: ma, studentIds: [e0.id], khoiPhuc: true }).doi.length === 1, 'khôi phục');
    xoaNho();
    assert(bc.trangBaoCaoPh(P.mbManager, lop, ma).em.find((e: any) => e.id === e0.id)?.bo === null, 'tab: HV trở lại bình thường');
    assert(cuaS()[0]?.soEm === n && cuaS()[0]?.thieu === 1, 'việc GV S trở lại, thiếu đúng HV vừa khôi phục');
    assert(bc.phanBaoCaoPh(P.lrTeacher, lop, ma, 'listening').em.find((e: any) => e.id === e0.id)?.banGhi?.chu === 'Gõ nốt', 'chữ đã gõ còn');
    if (admin) assert(dq && bc.boEmBaoCaoPh(admin, lop, { dot: ma, studentIds: [e0.id] }).doi.length === 1, 'Admin bỏ được');
    if (admin) bc.boEmBaoCaoPh(admin, lop, { dot: ma, studentIds: [e0.id], khoiPhuc: true });

    /* LÔ (chủ SP "cho chọn tick nhiều đi"): bỏ 3 em một lần — số câu không theo số em; một em lạ → 404 cả lô, không ghi; Hoàn tác lô trả đủ */
    const ba = tr.em.slice(1, 4).map((e: any) => e.id);
    let maLo = 0;
    try { bc.boEmBaoCaoPh(P.mbManager, lop, { dot: ma, studentIds: [...ba, 99999999] }); } catch (err: any) { maLo = err?.status ?? -1; }
    assert(maLo === 404 && !(conn.prepare(`SELECT 1 FROM bao_cao_ph_bo_em WHERE dot = ? AND class_id = ? AND student_id IN (${ba.join(',')})`).get(ma, lop)), 'lô có HV lạ: 404, không ghi HV nào');
    assertThrows(() => bc.boEmBaoCaoPh(P.mbManager, lop, { dot: ma, studentIds: [] }), /./, 'lô rỗng');
    assertThrows(() => bc.boEmBaoCaoPh(P.mbManager, lop, { dot: ma, studentIds: Array.from({ length: 201 }, (_, i) => i + 1) }), /./, 'quá 200 HV');
    let ma403lo = 0;
    try { bc.boEmBaoCaoPh(P.lrTeacher, lop, { dot: ma, studentIds: ba }); } catch (err: any) { ma403lo = err?.status ?? -1; }
    assert(ma403lo === 403, 'GV bỏ lô → 403');
    xoaNho();
    const cl = soCauSql();
    const lo = bc.boEmBaoCaoPh(P.mbManager, lop, { dot: ma, studentIds: [...ba, e0.id] });
    const cauLo = soCauSql() - cl;
    console.log(`    đo bỏ lô ${ba.length + 1} HV: ${cauLo} câu`);
    assert(lo.doi.length === 4 && cauLo <= 16,   // + tin Admin "đủ" (lớp vừa đủ) — không theo số em
      `lô 4 HV: ${JSON.stringify(lo)} · ${cauLo} câu`);
    xoaNho();
    assert(bc.trangBaoCaoPh(P.mbManager, lop, ma).em.filter((e: any) => e.bo).length === 4 && !cuaS().length, 'tab: 4 HV bỏ; GV S hết việc (HV còn thiếu duy nhất đã bỏ)');
    const nkLo = conn.prepare(`SELECT COUNT(*) n FROM audit_logs WHERE action = 'bao_cao_ph.bo_em' AND entity_id IN (${ba.join(',')})`).get() as any;
    assert(nkLo.n === 3, 'nhật ký mỗi HV của lô');
    assert(bc.boEmBaoCaoPh(P.mbManager, lop, { dot: ma, studentIds: lo.doi, khoiPhuc: true }).doi.length === 4, 'Hoàn tác lô');
    xoaNho();
    assert(cuaS()[0]?.soEm === n && bc.trangBaoCaoPh(P.mbManager, lop, ma).em.every((e: any) => e.bo === null), 'Hoàn tác lô: mọi HV trở lại');

    /* chỉ đúng đợt đó: đợt sau em vẫn báo cáo */
    const ma2 = dq.doiDotBaoCaoPh(P.mbManager, { viec: 'them', classIds: [lop], ten: 'Đợt sau', mo: TODAY, han }).ma[0].ma;
    xoaNho();
    assert(bc.trangBaoCaoPh(P.mbManager, lop, ma2).em.find((e: any) => e.id === e0.id)?.bo === null, 'đợt sau: HV vẫn báo cáo');
    assert(xbc.viecBaoCaoPhGv([P.sTeacher], TODAY).find((v: any) => v.classId === lop && v.dot === ma2)?.soEm === n, 'đợt sau: việc GV đủ n HV');
  }));

  check('BC-25 · BC-PH-KY-NANG: HV không học W (môn đăng ký) → không cần W1 / W2 ở mọi nơi; Head bỏ từng kỹ năng + Hoàn tác; GV 403; không chọn mức vẫn đủ', () => thu(() => {
    const { soCauSql } = nc;
    /* luật thuần */
    const boFt = d.boPhanBc('FT');
    const k0 = d.phanKhongCan(boFt, true, '["listening","reading","speaking"]', null);
    assert(JSON.stringify(k0) === '{"writing1":"khong_hoc","writing2":"khong_hoc"}', 'không học W: ' + JSON.stringify(k0));
    assert(!Object.keys(d.phanKhongCan(boFt, false, '["listening"]', null)).length, 'lớp thường không chia môn: đủ phần');
    assert(JSON.stringify(d.phanKhongCan(boFt, true, null, { bo: ['speaking', 'chung'] })) === '{"speaking":"bo"}', 'Chung không bỏ theo kỹ năng; không dữ liệu môn = đủ');
    assert(JSON.stringify(d.phanKhongCan(boFt, true, '["listening","reading","speaking"]', { bo: [], can: ['writing1'] })) === '{"writing2":"khong_hoc"}', 'ghi đè Cần W1');
    assert(d.boCuaDot('a|b={"bo":["speaking"],"can":[]}', 'b')?.bo[0] === 'speaking' && d.boCuaDot('a|b=["x"]', 'a') === 'em' && d.boCuaDot('a', 'c') === null, 'boCuaDot');
    const han = d.addDaysIso(TODAY, 6);
    const ma = dq.doiDotBaoCaoPh(P.mbManager, { viec: 'them', classIds: [lop], ten: 'Đợt kỹ năng', mo: TODAY, han }).ma[0].ma;
    xoaNho();
    const tr = bc.trangBaoCaoPh(P.mbManager, lop, ma);
    const n = tr.em.length;
    const coFt = (id: number) => conn.prepare('SELECT id FROM learning_cycles WHERE student_id = ? AND route IS NOT NULL ORDER BY seq DESC LIMIT 1').get(id) as any;
    const e0 = tr.em.find((e: any) => coFt(e.id));
    const e1 = tr.em.find((e: any) => e.id !== e0?.id);
    assert(e0 && e1 && tr.em.every((e: any) => !Object.keys(e.khong).length), 'tiền đề: ≥ 2 HV, một HV có lộ trình FT, chưa HV nào bớt phần');
    conn.prepare('UPDATE learning_cycles SET mon_dang_ky = ? WHERE id = ?').run('["listening","reading","speaking"]', coFt(e0.id).id);
    xoaNho();
    const gvW1 = tr.phan.find((p: any) => p.khoa === 'writing1')?.gv?.[0]?.id;
    const pW1 = gvW1 ? loadPrincipal(gvW1) : null;
    const cuaW1 = () => (pW1 ? xbc.viecBaoCaoPhGv([pW1], TODAY).find((v: any) => v.classId === lop && v.dot === ma) : null);
    const s1 = bc.trangBaoCaoPh(P.mbManager, lop, ma).em.find((e: any) => e.id === e0.id);
    assert(s1.khong.writing1 === 'khong_hoc' && s1.khong.writing2 === 'khong_hoc' && !s1.khong.speaking && s1.bo === null, 'tab: W1 / W2 "Không học": ' + JSON.stringify(s1.khong));
    assert(!bc.phanBaoCaoPh(P.mbManager, lop, ma, 'writing1').em.some((e: any) => e.id === e0.id), 'panel W1 không có HV không học W');
    assert(bc.phanBaoCaoPh(P.mbManager, lop, ma, 'listening').em.some((e: any) => e.id === e0.id), 'panel L vẫn có HV');
    if (pW1) assert(cuaW1()?.soEm === n - 1, 'việc GV W1: n − 1 HV');

    /* Head bỏ TỪNG kỹ năng: e1 không cần S */
    const cuaS = () => xbc.viecBaoCaoPhGv([P.sTeacher], TODAY).find((v: any) => v.classId === lop && v.dot === ma);
    assert(cuaS()?.soEm === n, 'trước: S n HV');
    for (const x of [P.lrTeacher, P.coreTeacher, nguoi('consultant', 'MB')].filter(Boolean)) {
      let ma403 = 0;
      try { bc.boEmBaoCaoPh(x, lop, { dot: ma, studentIds: [e1.id], phan: ['speaking'] }); } catch (err: any) { ma403 = err?.status ?? -1; }
      assert(ma403 === 403, `${x.fullName}: bỏ kỹ năng phải 403, được ${ma403}`);
    }
    for (const sai of [{ phan: [] }, { phan: ['chung'] }, { phan: ['abc'] }, { phan: 'speaking' }, { phan: ['speaking'], can: ['speaking'] }, { can: [] }]) {
      assertThrows(() => bc.boEmBaoCaoPh(P.mbManager, lop, { dot: ma, studentIds: [e1.id], ...sai }), /./, 'kỹ năng sai → 400: ' + JSON.stringify(sai));
    }
    xoaNho();
    const c0 = soCauSql();
    const r = bc.boEmBaoCaoPh(P.mbManager, lop, { dot: ma, studentIds: [e1.id], phan: ['speaking'] });
    const cau = soCauSql() - c0;
    console.log(`    đo bỏ một kỹ năng một HV: ${cau} câu`);
    assert(r.doi.join() === String(e1.id) && r.truoc[e1.id] === null && cau <= 15, `bỏ kỹ năng: ${JSON.stringify(r)} · ${cau} câu`);
    assert(bc.boEmBaoCaoPh(P.mbManager, lop, { dot: ma, studentIds: [e1.id], phan: ['speaking'] }).doi.length === 0, 'bỏ lặp: không ghi');
    xoaNho();
    const s2 = bc.trangBaoCaoPh(P.mbManager, lop, ma).em.find((e: any) => e.id === e1.id);
    assert(s2.khong.speaking === 'bo' && s2.bo === null, 'tab: S "bo", HV vẫn báo cáo phần khác');
    assert(cuaS()?.soEm === n - 1 && !bc.phanBaoCaoPh(P.sTeacher, lop, ma, 'speaking').em.some((e: any) => e.id === e1.id), 'việc + panel S: bớt e1');
    assert((conn.prepare("SELECT COUNT(*) n FROM audit_logs WHERE action = 'bao_cao_ph.bo_phan' AND entity_id = ?").get(e1.id) as any).n === 1, 'nhật ký bỏ kỹ năng');
    /* đổi sang bỏ cả em rồi Hoàn tác về đúng "bỏ S" */
    const ca = bc.boEmBaoCaoPh(P.mbManager, lop, { dot: ma, studentIds: [e1.id] });
    assert(JSON.stringify(ca.truoc[e1.id]) === '{"bo":["speaking"],"can":[]}', 'truoc = quyết định kỹ năng cũ: ' + JSON.stringify(ca.truoc[e1.id]));
    bc.boEmBaoCaoPh(P.mbManager, lop, { dot: ma, studentIds: [e1.id], phan: ca.truoc[e1.id].bo, can: ca.truoc[e1.id].can });
    xoaNho();
    assert(bc.trangBaoCaoPh(P.mbManager, lop, ma).em.find((e: any) => e.id === e1.id).khong.speaking === 'bo', 'Hoàn tác cả HV → về bỏ S');
    /* Khôi phục → S trở lại */
    assert(bc.boEmBaoCaoPh(P.mbManager, lop, { dot: ma, studentIds: [e1.id], khoiPhuc: true }).doi.length === 1, 'khôi phục');
    xoaNho();
    assert(cuaS()?.soEm === n, 'S trở lại n HV');
    bc.boEmBaoCaoPh(P.mbManager, lop, { dot: ma, studentIds: [e1.id], phan: ['speaking'] });

    /* GHI ĐÈ "Cần báo cáo" (PTA chốt 28/11): e0 không học W nhưng Head chọn Cần W1 → W1 thành việc thường; GV 403; Hoàn tác (khôi phục) → "Không học" lại */
    let ma403c = 0;
    try { bc.boEmBaoCaoPh(P.lrTeacher, lop, { dot: ma, studentIds: [e0.id], can: ['writing1'] }); } catch (err: any) { ma403c = err?.status ?? -1; }
    assert(ma403c === 403, 'GV ghi đè → 403');
    /* chọn cả e0 (không học W) lẫn e1 (học đủ) bấm "Cần W1" → chỉ e0 được ghi, e1 không đổi / không nhật ký (PTA rà #2335 P2-3) */
    const nk1 = () => (conn.prepare("SELECT COUNT(*) n FROM audit_logs WHERE action LIKE 'bao_cao_ph.bo_%' AND entity_id = ?").get(e1.id) as any).n;
    const nkTruoc = nk1();
    const e1Truoc = JSON.stringify(bc.trangBaoCaoPh(P.mbManager, lop, ma).em.find((e: any) => e.id === e1.id).khong);
    const gd = bc.boEmBaoCaoPh(P.mbManager, lop, { dot: ma, studentIds: [e0.id, e1.id], can: ['writing1'] });
    assert(gd.truoc[e0.id] === null && !gd.doi.includes(e1.id) && nk1() === nkTruoc, 'chỉ HV không học W1 đổi: ' + JSON.stringify(gd));
    xoaNho();
    assert(JSON.stringify(bc.trangBaoCaoPh(P.mbManager, lop, ma).em.find((e: any) => e.id === e1.id).khong) === e1Truoc, 'e1 giữ quyết định cũ');
    xoaNho();
    const g0 = bc.trangBaoCaoPh(P.mbManager, lop, ma).em.find((e: any) => e.id === e0.id);
    assert(!g0.khong.writing1 && g0.khong.writing2 === 'khong_hoc' && g0.ghiDe.join() === 'writing1' && g0.khongHoc.includes('writing1'), 'tab: W1 cần, W2 vẫn Không học: ' + JSON.stringify(g0));
    assert(bc.phanBaoCaoPh(P.mbManager, lop, ma, 'writing1').em.some((e: any) => e.id === e0.id), 'panel W1 có lại e0');
    if (pW1) assert(cuaW1()?.soEm === n, 'việc GV W1: n HV');
    bc.boEmBaoCaoPh(P.mbManager, lop, { dot: ma, studentIds: [e0.id], khoiPhuc: true });
    xoaNho();
    assert(bc.trangBaoCaoPh(P.mbManager, lop, ma).em.find((e: any) => e.id === e0.id).khong.writing1 === 'khong_hoc', 'Hoàn tác ghi đè → Không học');

    /* Không chọn mức vẫn đủ; e0 đủ khi xong Chung + L R S (không W); e1 đủ không cần S */
    const k = bc.luuBaoCaoPh(P.mbManager, lop, { dot: ma, phan: 'listening', studentId: e0.id, muc: {}, chu: 'Không chọn mức' });
    assert(k.du === true, 'không chọn mức tiêu chí vẫn đủ');
    xoaNho();
    const tr2 = bc.trangBaoCaoPh(P.mbManager, lop, ma);
    for (const e of tr2.em) for (const p of tr2.phan) {
      if (e.khong[p.khoa]) continue;
      bc.luuBaoCaoPh(P.mbManager, lop, { dot: ma, phan: p.khoa, studentId: e.id, muc: {}, chu: 'Ổn' });
    }
    xoaNho();
    assert(!cuaS() && !cuaW1(), 'việc GV S / W1 rời khi xong phần CẦN LÀM');
    try {
      cfg.setConfig('demo_date', d.addDaysIso(han, 3)); xoaNho();
      const chip = bc.chipBaoCaoPh(P.mbManager, lop);
      assert(!chip || chip.dot !== ma, 'chip quá hạn: đợt không còn thiếu: ' + JSON.stringify(chip));
    } finally { cfg.setConfig('demo_date', TODAY); xoaNho(); }
    if (admin) assert((conn.prepare("SELECT COUNT(*) n FROM notifications WHERE dedup_key = ?").get(`bc_ph_du:${lop}:${ma}`) as any).n >= 1, 'tin Admin "đủ"');
    /* tệp xuất: cột e0 ô W1 trống; PDF e0 không có khối W1 / W2 */
    const aoa = xbc.xuatLopBaoCaoPh(P.mbManager, lop, ma, null).sheets[0].aoa;
    const cot = aoa[0].indexOf(e0.ten);
    const i = aoa.findIndex((h: any[]) => String(h[0]).startsWith('Giáo viên viết 1'));
    assert(cot > 0 && i > 0 && aoa[i + 2][cot] === null && aoa.find((h: any[]) => String(h[0]).startsWith('Nhận xét chung'))[cot] === 'Ổn', 'Excel: W1 của e0 trống, Chung có');
    const pdf = xbc.xuatLopBaoCaoPh(P.mbManager, lop, ma, e0.id, 'pdf').ds[0].phan.map((x: any) => x.khoa);
    assert(!pdf.includes('writing1') && !pdf.includes('writing2') && pdf.includes('listening'), 'PDF e0: không khối W: ' + pdf.join());
    /* "Không ghi điểm" (chủ SP 28/11): ô điểm L của e0 trống ở Excel + PDF; bật lại → điểm về như cũ; sai kiểu → 400; phần Chung (không điểm) → 400 */
    const diemL = () => {
      const a = xbc.xuatLopBaoCaoPh(P.mbManager, lop, ma, null).sheets[0].aoa;
      const j = a.findIndex((h: any[]) => String(h[0]).startsWith('Giáo viên nghe'));
      return { xl: a[j + 1][cot], pdf: xbc.xuatLopBaoCaoPh(P.mbManager, lop, ma, e0.id, 'pdf').ds[0].phan.find((x: any) => x.khoa === 'listening').diem };
    };
    bc.luuBaoCaoPh(P.mbManager, lop, { dot: ma, phan: 'listening', studentId: e0.id, muc: {}, chu: 'Ổn', diemSua: 6.5 });
    assert(diemL().xl === 6.5 && diemL().pdf === '6.5', 'tiền đề: điểm sửa tay in ra: ' + JSON.stringify(diemL()));
    const bd = bc.luuBaoCaoPh(P.mbManager, lop, { dot: ma, phan: 'listening', studentId: e0.id, muc: {}, chu: 'Ổn', diemSua: 6.5, boDiem: true });
    assert(bd.du && diemL().xl === null && diemL().pdf === null, 'Không ghi điểm: ô trống, vẫn đủ: ' + JSON.stringify(diemL()));
    assert(bc.phanBaoCaoPh(P.mbManager, lop, ma, 'listening').em.find((e: any) => e.id === e0.id).banGhi.boDiem === true, 'panel đọc lại boDiem');
    bc.luuBaoCaoPh(P.mbManager, lop, { dot: ma, phan: 'listening', studentId: e0.id, muc: {}, chu: 'Ổn', diemSua: 6.5, boDiem: false });
    assert(diemL().xl === 6.5, 'Ghi lại điểm: điểm sửa tay còn');
    /* lúc XUẤT chọn không ghi điểm cả tệp (`diem=0`) */
    const a0 = xbc.xuatLopBaoCaoPh(P.mbManager, lop, ma, null, 'xlsx', false).sheets[0].aoa;
    assert(a0.filter((h: any[]) => String(h[0]).startsWith('Điểm')).every((h: any[]) => h.slice(1).every((x: any) => x === null)), 'xuất không điểm: mọi ô điểm trống');
    assert(xbc.xuatLopBaoCaoPh(P.mbManager, lop, ma, e0.id, 'pdf', false).ds[0].phan.every((x: any) => x.diem === null), 'PDF không điểm');
    /* xuất nhiều lớp (Học viên & Lớp) — một kiểu "Ghi điểm" */
    const nhieu = (gd?: boolean) => xbc.xuatBaoCaoPhNhieu(P.mbManager, { ids: [e0.id], thang: TODAY.slice(0, 7), ...(gd === undefined ? {} : { ghiDiem: gd }) });
    try {
      const sh = nhieu(false).sheets;
      assert(sh.every((s: any) => s.aoa.filter((h: any[]) => String(h[0]).startsWith('Điểm')).every((h: any[]) => h.slice(1).every((x: any) => x === null))), 'xuất nhiều lớp không điểm');
    } catch (err: any) { if (!/Không có lớp/.test(err?.message ?? '')) throw err; }
    assertThrows(() => bc.luuBaoCaoPh(P.mbManager, lop, { dot: ma, phan: 'listening', studentId: e0.id, chu: 'Ổn', boDiem: 'co' }), /./, 'boDiem sai kiểu');
    assertThrows(() => bc.luuBaoCaoPh(P.mbManager, lop, { dot: ma, phan: 'chung', studentId: e0.id, chu: 'Ổn', boDiem: true }), /./, 'Chung không có điểm');
    /* PTA rà #2335 P1: em có lộ trình MỚI (bắt đầu sau hạn đợt, học đủ — thêm W) → đợt cũ vẫn theo lộ trình lúc mốc: W1 / W2 "Không học", lớp vẫn đủ */
    assert(bc.monCuaDot('1#2026-01-05#["listening"]|2#2026-12-01#', { han: '2026-11-30' }, '2026-12-05') === '["listening"]', 'monCuaDot chọn lộ trình theo mốc');
    assert(bc.monCuaDot('1#2026-01-05#["listening"]|2#2026-11-01#', { han: '2026-11-30' }, '2026-12-05') === null, 'lộ trình mới trước mốc → môn mới (đủ)');
    const cotLc = (conn.prepare("SELECT name FROM pragma_table_info('learning_cycles')").all() as any[]).map((r) => r.name).filter((x: string) => x !== 'id');
    const chon = cotLc.map((x: string) => (x === 'seq' ? 'seq + 1' : x === 'started_at' ? '?' : x === 'mon_dang_ky' ? 'NULL' : x === 'status' ? "'planned'" : x)).join(', ');
    conn.prepare(`INSERT INTO learning_cycles (${cotLc.join(', ')}) SELECT ${chon} FROM learning_cycles WHERE id = ?`).run(`${d.addDaysIso(han, 1)}T00:00:00.000Z`, coFt(e0.id).id);
    try {
      cfg.setConfig('demo_date', d.addDaysIso(han, 3)); xoaNho();
      const e0Sau = bc.trangBaoCaoPh(P.mbManager, lop, ma).em.find((e: any) => e.id === e0.id);
      assert(e0Sau.khong.writing1 === 'khong_hoc' && e0Sau.khong.writing2 === 'khong_hoc', 'đợt cũ giữ môn lúc mốc: ' + JSON.stringify(e0Sau.khong));
      if (pW1) assert(!xbc.viecBaoCaoPhGv([pW1], d.addDaysIso(han, 3)).some((v: any) => v.classId === lop && v.dot === ma), 'GV W1: việc đợt cũ không hiện lại');
    } finally { cfg.setConfig('demo_date', TODAY); xoaNho(); }
    /* Hoàn tác Đặt nhanh giữ dòng có "Không ghi điểm" (PTA P2-5) */
    const e2 = tr2.em.find((e: any) => !Object.keys(e.khong).length && e.id !== e0.id && e.id !== e1.id);
    conn.prepare('DELETE FROM bao_cao_ph WHERE dot = ? AND student_id = ? AND phan = ?').run(ma, e2.id, 'listening');
    bc.luuBaoCaoPh(P.mbManager, lop, { dot: ma, phan: 'listening', studentId: e2.id, muc: {}, chu: '', boDiem: true });
    const dn = bc.datNhanhBaoCaoPh(P.mbManager, lop, { dot: ma, phan: 'listening', muc: 'tot', o: { [e2.id]: ['c1'] } });
    bc.datNhanhBaoCaoPh(P.mbManager, lop, { dot: ma, phan: 'listening', muc: 'tot', o: { [e2.id]: dn.o[0].khoa }, moi: [e2.id], hoanTac: true });
    assert((conn.prepare('SELECT bo_diem FROM bao_cao_ph WHERE dot = ? AND student_id = ? AND phan = ?').get(ma, e2.id, 'listening') as any)?.bo_diem === 1, 'Hoàn tác Đặt nhanh giữ bo_diem');
    /* migrate chạy lặp không làm gì */
    const ap: string[] = [];
    mg.migratePrBaoCaoPhKyNang(conn, ap);
    assert(!ap.length, 'migrate lặp: không đổi');
  }));
  check('BC-26 · bcph 30/11: việc "Viết Báo cáo PH" của GV khác (Head / QT "Tất cả") mở phần CỦA NGƯỜI ĐÓ, không phần của người xem; việc của mình → phần mình', () => {
    const cot = (khoa: string, gv: number[], cuaToi: boolean) => ({ khoa, gv: gv.map((id) => ({ id, ten: `#${id}` })), cuaToi });
    /* Head (id 1) dạy Chung · L · W2; GV 11 dạy R; GV 33 dạy W1 + S */
    const phan = [cot('chung', [1], true), cot('listening', [1], true), cot('reading', [11], false), cot('writing1', [33], false), cot('writing2', [1], true), cot('speaking', [33], false)];
    const k = (ds: any[]) => ds.map((x) => x.khoa).join();
    assert(k(d.phanCuaViecBc(phan, 11, 1)) === 'reading', 'việc của GV R → R: ' + k(d.phanCuaViecBc(phan, 11, 1)));
    assert(k(d.phanCuaViecBc(phan, 33, 1)) === 'writing1,speaking', 'việc của GV W1 + S → đúng hai phần');
    assert(k(d.phanCuaViecBc(phan, 1, 1)) === 'chung,listening,writing2', 'việc của chính mình → phần mình');
    assert(k(d.phanCuaViecBc(phan, null, 1)) === 'chung,listening,writing2', 'không biết chủ việc → phần mình');
    /* N83: GV cũ còn nghĩa vụ — máy chủ đã tính `cuaToi` theo đợt, không theo danh sách GV */
    assert(k(d.phanCuaViecBc([cot('reading', [], true)], 7, 7)) === 'reading', 'GV cũ: phần mình theo cuaToi');
    /* chủ việc không còn đứng tên phần nào ở đợt (đổi phân công sau khi việc sinh) → rỗng, nơi gọi tự quyết */
    assert(d.phanCuaViecBc(phan, 99, 1).length === 0, 'người lạ → rỗng');
    /* Công việc "Tất cả": Head viết hộ được (cùng quyền lưu `quyenBc().vietHo`) → dòng việc của GV khác là "làm được", không panel chỉ xem; GV khác / Head chi nhánh khác thì không */
    const viec = { key: `bc-ph:999:${lop}:thang:2026-08`, group: 'bao_cao_ph', ownerId: 999, classId: lop, caseId: null };
    assert(mw.lamThayCua(P.mbManager, [viec])(viec) === true, 'Head chi nhánh lớp viết hộ được');
    assert(mw.lamThayCua(P.cpManager, [viec])(viec) === false, 'Head chi nhánh khác không');
    assert(mw.lamThayCua(P.lrTeacher, [viec])(viec) === false, 'GV không viết hộ');
    /* web: panel việc ở Công việc chọn phần qua hàm này, nhận chủ việc từ dòng việc */
    const goc = (f: string) => fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..', f), 'utf8');
    assert(/phanCuaViecBc\(data\.phan, nguoi, toiId\)/.test(goc('web/src/modules/classes/TabBaoCaoPh.tsx')), 'PanelVietBcViec dùng phanCuaViecBc');
    assert(/<PanelVietBcViec [^>]*nguoi=\{it\.ownerId/.test(goc('web/src/modules/congViec/PanelViec.tsx')), 'PanelViec truyền chủ việc');
    /* PTA 30/11: lưu một em đổi đủ ↔ chưa đủ → việc "Viết Báo cáo PH" đổi số → badge / Công việc biết bản cũ (gộp, không tải lại ngay); Đặt nhanh chỉ đặt mức, không đổi "đủ". */
    assert(/const duTruoc = phanDu\(phan, moi\.daLuu\);[\s\S]{0,700}if \(r\.du !== duTruoc\) invalidateGop\('\/my-work'\)/.test(goc('web/src/modules/classes/TabBaoCaoPh.tsx')), 'lưu đổi đủ → vô hiệu gộp /my-work');
  });

  check('BC-27 · chủ SP 30/11: thang 5 nấc Xuất sắc · Tốt · Khá · Trung bình · Yếu — lưu / đọc / Đặt nhanh / Excel với "Trung bình"; bản ghi 4 nấc cũ đọc như cũ', () => thu(() => {
    assert(d.MUC_BC.join() === 'xuat_sac,tot,kha,trung_binh,yeu', d.MUC_BC.join());
    assert(d.MUC_BC.map((m: string) => d.MUC_BC_VI[m]).join() === 'Xuất sắc,Tốt,Khá,Trung bình,Yếu', 'nhãn VI');
    assert(d.MUC_BC.map((m: string) => d.MUC_BC_EN[m]).join() === 'Outstanding,Good,Sound,Fair,Basic', 'nhãn EN');
    assert(d.chuMucExcel('trung_binh') === 'Trung bình (Fair)', d.chuMucExcel('trung_binh'));
    const r0 = dq.doiDotBaoCaoPh(P.mbManager, { viec: 'them', classIds: [lop], ten: 'Đợt 5 nấc', mo: TODAY, han: d.addDaysIso(TODAY, 6) });
    const ma = r0.ma[0].ma;
    xoaNho();
    const [e0, e1] = bc.trangBaoCaoPh(P.lrTeacher, lop, ma).em;
    /* bản ghi cũ (4 nấc) ghi thẳng vào DB như trước PR → đọc ra y nguyên */
    const cu = { c1: 'yeu', c2: 'kha', c3: 'tot', c4: 'xuat_sac' };
    bc.luuBaoCaoPh(P.lrTeacher, lop, { dot: ma, phan: 'listening', studentId: e0.id, muc: cu, chu: 'Cũ' });
    bc.luuBaoCaoPh(P.lrTeacher, lop, { dot: ma, phan: 'listening', studentId: e1.id, muc: { c1: 'trung_binh' }, chu: 'Mới' });
    xoaNho();
    const r = bc.datNhanhBaoCaoPh(P.lrTeacher, lop, { dot: ma, phan: 'listening', muc: 'trung_binh', o: { [e1.id]: ['c2'] } });
    assert(r.soO === 1, JSON.stringify(r));
    xoaNho();
    const ph = bc.phanBaoCaoPh(P.lrTeacher, lop, ma, 'listening');
    assert(JSON.stringify(ph.em.find((e: any) => e.id === e0.id).banGhi.muc) === JSON.stringify(cu), 'bản ghi 4 nấc giữ nguyên');
    const m1 = ph.em.find((e: any) => e.id === e1.id).banGhi.muc;
    assert(m1.c1 === 'trung_binh' && m1.c2 === 'trung_binh', JSON.stringify(m1));
    const xl = xbc.xuatLopBaoCaoPh(P.mbManager, lop, ma, e1.id).sheets[0].aoa;
    assert(xl.some((h: any[]) => h.includes('Trung bình (Fair)')), 'Excel in "Trung bình (Fair)"');
    const pdf = xbc.xuatLopBaoCaoPh(P.mbManager, lop, ma, e1.id, 'pdf');
    assert(pdf.ds[0].phan.find((p: any) => p.khoa === 'listening').nhom[0].ds[0].muc === 'trung_binh', 'PDF nhận nấc mới');
    /* web không giả định 4 nấc (phím số, mũi tên) */
    const goc = (f: string) => fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..', f), 'utf8');
    assert(!/so <= 4|Math\.min\(3,/.test(goc('web/src/modules/classes/TabBaoCaoPh.tsx')), 'HangThang còn số 4 nấc cứng');
  }));

  check('BC-28 · N172 (chủ SP 08/12): lịch sử một ô — lưu ghi trước → sau; lưu liên tiếp cùng người gộp một dòng; người khác / Đặt nhanh / Hoàn tác thành dòng riêng; lưu y hệt không thêm dòng; GET: GV · TVV · Head đọc, Head chi nhánh khác 403, HV không thuộc lớp rỗng; trần câu', () => thu(() => {
    const ma = dq.doiDotBaoCaoPh(P.mbManager, { viec: 'them', classIds: [lop], ten: 'Đợt lịch sử', mo: TODAY, han: d.addDaysIso(TODAY, 6) }).ma[0].ma;
    xoaNho();
    const [e0, e1] = bc.trangBaoCaoPh(P.lrTeacher, lop, ma).em;
    const hang = { dot: ma, phan: 'listening', studentId: e0.id, muc: { c1: 'tot' }, chu: '' };
    const ls = () => conn.prepare('SELECT * FROM bao_cao_ph_ls WHERE dot = ? AND student_id = ? AND phan = ? ORDER BY id').all(ma, e0.id, 'listening') as any[];
    bc.luuBaoCaoPh(P.lrTeacher, lop, hang);
    bc.luuBaoCaoPh(P.lrTeacher, lop, { ...hang, chu: 'Nghe' });
    bc.luuBaoCaoPh(P.lrTeacher, lop, { ...hang, chu: 'Nghe tốt' });
    let r = ls();
    assert(r.length === 1 && r[0].truoc === null && r[0].kieu === 'luu' && JSON.parse(r[0].sau).chu === 'Nghe tốt' && JSON.parse(r[0].sau).du === true, 'gộp ba lần lưu: ' + JSON.stringify(r));
    bc.luuBaoCaoPh(P.lrTeacher, lop, { ...hang, chu: 'Nghe tốt' });
    assert(ls().length === 1, 'lưu y hệt không thêm dòng');
    bc.luuBaoCaoPh(P.mbManager, lop, { ...hang, muc: { c1: 'kha' }, chu: 'Head sửa' });
    r = ls();
    assert(r.length === 2 && JSON.parse(r[1].truoc).chu === 'Nghe tốt' && JSON.parse(r[1].sau).muc.c1 === 'kha', 'người khác = dòng mới, trước = bản GV: ' + JSON.stringify(r));
    /* Đặt nhanh + Hoàn tác: một dòng mỗi em, kiểu riêng; em mới bị xoá dòng khi Hoàn tác → sau = null */
    xoaNho();
    const dn = bc.datNhanhBaoCaoPh(P.lrTeacher, lop, { dot: ma, phan: 'listening', muc: 'tot', o: { [e0.id]: ['c2'], [e1.id]: ['c1'] } });
    bc.datNhanhBaoCaoPh(P.lrTeacher, lop, { dot: ma, phan: 'listening', muc: 'tot', hoanTac: true, o: Object.fromEntries(dn.o.map((x: any) => [x.studentId, x.khoa])),
      moi: dn.o.filter((x: any) => x.moi).map((x: any) => x.studentId) });
    r = ls();
    assert(r.length === 4 && r[2].kieu === 'dat_nhanh' && r[3].kieu === 'hoan_dat_nhanh' && JSON.parse(r[2].sau).muc.c2 === 'tot' && !JSON.parse(r[3].sau).muc.c2, 'đặt nhanh / hoàn tác: ' + JSON.stringify(r));
    const r1 = conn.prepare('SELECT kieu, truoc, sau FROM bao_cao_ph_ls WHERE dot = ? AND student_id = ? ORDER BY id').all(ma, e1.id) as any[];
    assert(r1.length === 2 && r1[0].truoc === null && r1[1].sau === null, 'em mới: tạo rồi xoá dòng: ' + JSON.stringify(r1));
    /* GET: mới nhất trước, có tên người; quyền như mở panel phần */
    xoaNho();
    const c0 = nc.soCauSql();
    const g = bc.lichSuBaoCaoPh(P.lrTeacher, lop, ma, 'listening', e0.id);
    const cau = nc.soCauSql() - c0;
    console.log(`    đo GET lịch sử một ô (request nguội): ${cau} câu`);
    assert(cau <= TRAN_GHI_LO.lichSuBaoCaoPh, `${cau} câu > ${TRAN_GHI_LO.lichSuBaoCaoPh}`);
    assert(g.dong.length === 4 && g.dong[0].kieu === 'hoan_dat_nhanh' && g.dong[3].truoc === null && g.dong.every((x: any) => x.nguoi), JSON.stringify(g.dong));
    const tvv = nguoi('consultant', 'MB');
    assert(bc.lichSuBaoCaoPh(tvv, lop, ma, 'listening', e0.id).dong.length === 4, 'TVV đọc được');
    assert(bc.lichSuBaoCaoPh(P.mbManager, lop, ma, 'listening', e0.id).dong.length === 4, 'Head đọc được');
    assertThrows(() => bc.lichSuBaoCaoPh(P.cpManager, lop, ma, 'listening', e0.id), /phạm vi/, 'Head chi nhánh khác');
    assertThrows(() => bc.lichSuBaoCaoPh(P.lrTeacher, lop, ma, 'listening', null), /học viên/, 'thiếu em');
    const khac = conn.prepare('SELECT id FROM students WHERE id NOT IN (SELECT student_id FROM enrollments WHERE class_id = ?) LIMIT 1').get(lop) as any;
    conn.prepare('INSERT INTO bao_cao_ph_ls (class_id, dot, student_id, phan, nguoi, luc, kieu, truoc, sau) VALUES (?,?,?,?,?,?,?,?,?)')
      .run(lop, ma, khac.id, 'listening', P.lrTeacher.userId, new Date().toISOString(), 'luu', null, '{}');
    assert(bc.lichSuBaoCaoPh(P.mbManager, lop, ma, 'listening', khac.id).dong.length === 0, 'HV không thuộc lớp: không đọc lịch sử qua lớp này');
    /* web: một form cho mọi người (không panel đọc riêng); form khoá bằng fieldset gốc */
    const goc = (f: string) => fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..', f), 'utf8');
    const w = goc('web/src/modules/classes/TabBaoCaoPh.tsx');
    assert(!/function PanelDocBc/.test(w) && /<fieldset disabled=\{chiDoc\}/.test(w) && /bao-cao-ph\/lich-su/.test(w), 'web: PanelDocBc đã bỏ, form khoá, lịch sử đọc khi mở');
  }));

  check('BC-KP · KET / PET (KET-PET-BC): đợt THÁNG (lớp liên tục) từ khai giảng, chấm đúng/tổng; điểm tự điền = Checkpoint có tuần thi trong tháng; Excel nhóm theo lớp', () => thu(() => {
    const c = conn.prepare(`SELECT * FROM classes WHERE code = 'MB PET 01'`).get() as any;
    /* Mốc bật 01/12/2026 (PTA rà #2350): lớp khai giảng trước đó không có đợt tháng cũ — demo (14/09) chỉ thấy "Đợt đầu" tháng 12. */
    const r0 = bc.dotCuaLop(c, TODAY);
    assert(r0 && r0.bo === d.boPhanBc('BE') && !r0.ds.length && r0.dau?.ma === 'thang:2026-12', `trước mốc: ${JSON.stringify({ ds: r0?.ds, dau: r0?.dau })}`);
    const r = bc.dotCuaLop(c, '2027-01-25');   // lớp khai giảng tháng 8 → chỉ tháng 12 và tháng 1
    assert(r.ds.map((x: any) => x.ma).join() === 'thang:2027-01,thang:2026-12' && r.ds.every((x: any) => x.loai === 'thang'), `đợt PET: ${JSON.stringify(r.ds)}`);
    assert(!bc.laDotFt(c, r.ds[0]), 'đợt tháng lớp PET bị chấm band');
    const lopT6 = { ...c, start_date: '2026-06-01', created_at: '2026-06-01', start_period_id: null };
    const t6 = bc.dotCuaLop(lopT6, '2026-12-22', new Map([[c.id, { progressWeekStart: null, finalWeekStart: null, startWeekStart: '2026-06-01' }]]), new Map());
    assert(t6.ds.map((x: any) => x.ma).join() === 'thang:2026-12', `khai giảng tháng 6 → chỉ đợt từ tháng 12: ${JSON.stringify(t6.ds)}`);
    const cp = conn.prepare(`SELECT pr.week_start AS ws FROM assessment_attempts a JOIN report_periods pr ON pr.id = a.planned_period_id
      WHERE a.class_id = ? AND a.kind = 'checkpoint' AND a.attempt_no = 1 LIMIT 1`).get(c.id) as any;
    const dot = d.dotThang(Number(cp.ws.slice(0, 4)), Number(cp.ws.slice(5, 7)));
    const em = (conn.prepare(`SELECT DISTINCT a.student_id AS id FROM assessment_attempts a JOIN assessment_scores s ON s.attempt_id = a.id
      WHERE a.class_id = ? AND a.kind = 'checkpoint' AND s.skill = 'listening' AND s.raw_score IS NOT NULL`).all(c.id) as any[]).map((x) => x.id);
    assert(em.length === 2, `demo PET: 2 HV có điểm L, có ${em.length}`);
    const g = bc.diemGoc(c, dot, 'listening', em);
    assert(g.size === 2 && [...g.values()].every((x: any) => x.luot === 'Checkpoint 1' && x.tong === 30 && x.nguong > 0 && x.kyVong === null), JSON.stringify([...g.values()]));
    const thangTruoc = d.dotThang(Number(cp.ws.slice(0, 4)), Number(cp.ws.slice(5, 7)) - 1);
    assert(bc.diemGoc(c, thangTruoc, 'listening', em).size === 0, 'tháng không có Checkpoint mà có điểm');
  }));
}
