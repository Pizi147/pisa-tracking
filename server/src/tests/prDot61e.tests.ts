/** PHÉP KIỂM ĐỢT 61, lô 8 và lô 9 (`docs/superpowers/specs/2026-12-29-dot-61/ke-hoach.md`, ý 60 đến 75). Mỗi ca cuộn lại (`thu`). */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot61eTests(t: YThucTestKit) {
  const { check, assert, conn, P, TODAY, addDays } = t as any;
  console.log('\nĐợt 61 · lô 8, 9: chuông sau Hoàn tác, giao việc, lớp và HV');
  const mg: any = await import('../worklist/mgmttasks.ts');
  const intake: any = await import('../classes/intake.ts');
  const ttl: any = await import('../classes/thongTinLop.ts');
  const week: any = await import('../platform/week.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const mo: any = await import('../worklist/moViec.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const dinhNghia: any = await import('../duyet/loaiYeuCau.ts');
  const cases: any = await import('../cases/cases.ts');
  const dm: any = await import('../../../shared/domain/index.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { xoaNho, voiXacNhan }: any = await import('../platform/nguCanhRequest.ts');

  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const lam = <T>(fn: () => T): T => { xoaNho(); const r = fn(); xoaNho(); return r; };
  const HEAD = P.mbManager, NOW = new Date().toISOString(), T2 = week.mondayOf(TODAY) as string;
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  let so = 0;
  const nguoi = (role = 'teacher') => loadPrincipal(accounts.createAccount(P.admin, { email: `d61e.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d61e', fullName: `Thử D61E ${so}`, roles: [{ role, branches: ['MB'] }] }).userId);
  const mocTin = () => get('SELECT COALESCE(MAX(id), 0) m FROM notifications').m as number;
  const chuTin = (u: any, tu = 0) => all('SELECT title FROM notifications WHERE user_id = ? AND id > ? ORDER BY id', u.userId, tu).map((x) => x.title as string);
  const doc = (u: any) => conn.prepare('UPDATE notifications SET read_at = ? WHERE user_id = ?').run(NOW, u.userId);

  // ---------------------------------------------------------------- ý 68, 69 · Đổi số lớp, chương trình rồi Hoàn tác
  check('D61e-68 · đổi cả số lớp và chương trình, gửi lại số và chương trình cũ: mã lớp về như cũ; chỉ đổi số cũng vậy', thu(() => {
    const id = intake.createClass(P.admin, { code: 'MB ELE 9917', branchId: MB, kind: 'ELE', startDate: T2, startPeriodId: week.ensurePeriod(T2).id }).id as number;
    const ma = () => get('SELECT code c, programme_code p FROM classes WHERE id = ?', id), sua = (b: object) => lam(() => voiXacNhan(() => ttl.capNhatThongTinLop(HEAD, id, b)));
    const cu = ma();
    sua({ so: '9117', programmeCode: 'BE' }); bang(ma().c, 'MB BE 9117', 'đổi cả hai');
    sua({ so: '9917', programmeCode: 'ELE' }); bang(ma(), cu, 'Hoàn tác cả hai');
    sua({ so: '9118' }); sua({ so: '9917' }); bang(ma(), cu, 'Hoàn tác số lớp');
  }));

  // ---------------------------------------------------------------- ý 60 · Hoàn thành việc giao tay rồi Hoàn tác
  const viec = (o: object) => lam(() => mg.createMgmtTask(HEAD, { title: 'Thử 61e', due: addDays(TODAY, 3), ...o })).id as number;
  check('D61e-60 · việc giao tay Hoàn thành rồi Hoàn tác hoặc Mở lại: người theo dõi hết tin "đã xong" chưa đọc, đã đọc thì giữ; Hoàn tác Mở lại thì về đúng chữ cũ, đúng người; việc con cũng vậy', thu(() => {
    const [gv, a, b] = [nguoi(), nguoi(), nguoi()], theoDoiIds = [a.userId, b.userId];
    for (const cach of ['nhanh', 'mo-lai'] as const) for (const con of [false, true]) {
      const chinh = con ? viec({ assigneeUserId: b.userId }) : null;
      if (chinh) viec({ parentTaskId: chinh, assigneeUserId: a.userId });   // còn một việc con mở: việc chính không tự xong
      const id = viec({ assigneeUserId: gv.userId, theoDoiIds, ...(chinh && { parentTaskId: chinh }) });
      const dat = (p: any, progress: string, nhanh = false) => lam(() => mg.updateMgmtTask(p, id, { progress, ...(nhanh && { nhanh }) }));
      const tin = () => all(`SELECT user_id u, title FROM notifications WHERE dedup_key GLOB ? ORDER BY user_id`, `gv:van_hanh:${id}:xong:*`);
      dat(gv, 'done');
      const goc = tin();
      assert(goc.length >= 2 && goc.every((x) => x.title === `${gv.fullName} đã xong · Thử 61e`), `dựng ${cach} ${con}: ${JSON.stringify(goc)}`);
      dat(gv, 'doing', cach === 'nhanh');
      bang(tin(), [], `${cach}, việc con ${con}`);
      if (cach === 'mo-lai') { dat(gv, 'done', true); bang(tin(), goc, `Hoàn tác Mở lại, việc con ${con}`); dat(gv, 'doing', true); }
      dat(gv, 'done'); doc(a); dat(gv, 'doing', cach === 'nhanh');
      bang(tin().map((x) => x.u), [a.userId], 'đã đọc thì giữ');
    }
  }));

  // ---------------------------------------------------------------- ý 61 · + Task rồi Hoàn tác
  check('D61e-61 · + Task rồi Hoàn tác: người nhận chưa đọc thì hết tin, đã đọc thì nhận đúng một tin đã xoá; Xoá việc thường vẫn báo', thu(() => {
    for (const [cach, daDoc, kq] of [['hoan-tac', false, 0], ['hoan-tac', true, 1], ['xoa', false, 1]] as const) {
      const [gv, td] = [nguoi(), nguoi()], id = viec({ assigneeUserId: gv.userId, theoDoiIds: [td.userId] });
      bang([chuTin(gv).length, chuTin(td)], [1, []], 'dựng');
      if (daDoc) doc(gv);
      lam(() => mg.xoaViec(HEAD, id, cach === 'hoan-tac'));
      bang([chuTin(gv).length, chuTin(gv).every((x) => x.includes('đã xoá việc')), chuTin(td)], [kq, true, []], `${cach} ${daDoc}: ${JSON.stringify(chuTin(gv))}`);
    }
  }));

  // ---------------------------------------------------------------- ý 74 · Hoàn tác thêm HV
  const lop = (kind: string, bat: string, gvcn?: any, monGv?: any) => {
    const ft = kind === 'FT', id = intake.createClass(P.admin, { code: `MB ${kind} ${9500 + ++so}`, branchId: MB, kind, isFastTrack: ft, route: ft ? 'LT1' : null, startDate: bat, startPeriodId: week.ensurePeriod(bat).id }).id as number;
    const gan = conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`);
    if (gvcn) gan.run(gvcn.userId, id, null, 1, NOW);
    if (monGv) gan.run(monGv.userId, id, 'speaking', 0, NOW);
    return id;
  };
  check('D61e-74 · thêm hai HV rồi Hoàn tác: không ai còn tin; người giữ việc đã đọc thì đúng một tin Dừng hẳn', thu(() => {
    for (const daDoc of [false, true]) {
      const [gvcn, gv, tvv] = [nguoi(), nguoi(), nguoi('consultant')], id = lop('FT', addDays(T2, -14), gvcn, gv), tu = mocTin();
      const r = lam(() => intake.commitIntake(P.admin, { classId: id, defaultStartWeek: T2, rows: [1, 2].map((i) => ({ fullName: `Thu ${daDoc ? 'B' : 'A'}${i}`, target: 7, consultantUserId: tvv.userId, consultant: tvv.fullName, email: `d61e${daDoc}${i}@vidu.test`, dob: '2010-01-01' })) } as any));
      bang(r.failed, [], 'thêm');
      assert([gvcn, gv, tvv].every((u) => chuTin(u, tu).length === 1), `dựng: ${JSON.stringify([gvcn, gv, tvv].map((u) => chuTin(u, tu)))}`);
      if (daDoc) doc(gvcn);
      bang(lam(() => intake.hoanTacNhap(P.admin, r.nhap)).failed, [], 'Hoàn tác');
      const con = all('SELECT user_id u, title FROM notifications WHERE id > ?', tu);
      assert(daDoc ? con.every((x) => x.u === gvcn.userId) && con.filter((x) => x.title.startsWith('Dừng hẳn')).length === 1 : !con.length, `đã đọc ${daDoc}: ${JSON.stringify(con)}`);
    }
  }));

  // ---------------------------------------------------------------- ý 70 · Tên bài tự đặt ở việc Trao đổi với PH
  const rg: any = await import('../normal/regular.ts');
  const ph: any = await import('../yThuc/phoiHop.ts');
  const ty: any = await import('../yThuc/tuyen.ts');
  check('D61e-70 · lớp đặt tên bài, HV trượt bài đầu: tên việc, tuyến, câu Lưu ý, chuông TVV đều ghi tên đã đặt; lớp không đặt vẫn Progress, Final', thu(() => {
    for (const [dat, giua, cuoi] of [[true, 'Unit 1', 'Cuối kỳ'], [false, 'Progress', 'Final']] as const) {
      const tvv = nguoi('consultant'), id = lop('BE', addDays(T2, -21), nguoi()), tu = mocTin();
      if (dat) conn.prepare('UPDATE classes SET bai_test = ? WHERE id = ?').run(JSON.stringify({ bai: [{ k: 'progress', ten: giua }, { k: 'final', ten: cuoi }] }), id);
      const sid = lam(() => intake.commitIntake(P.admin, { classId: id, taoViec: false, rows: [{ fullName: `Thu bai ${dat}`, startWeek: T2, consultantUserId: tvv.userId, consultant: tvv.fullName, email: `d61e70${dat}@vidu.test`, dob: '2012-01-01' }] } as any)).studentIds[0];
      const bai = get(`SELECT id FROM assessment_attempts WHERE student_id = ? AND kind = 'progress'`, sid).id;
      for (const [k, score] of [['listening', 5], ['speaking', 5], ['reading', 5], ['writing', 20]] as const) lam(() => rg.saveRegularScore(P.admin, bai, k, { score, total: 25 }, TODAY));
      const v = get('SELECT nhan, phoi_hop_id p FROM viec_bao_ph WHERE student_id = ?', sid);
      bang(v?.nhan, `Kết quả ${giua}`, 'tên việc');
      const luuY = lam(() => ph.moTaBaoPhLo(P.admin, [v.p])).get(v.p).dong.find((x: any) => x.nhan === 'Lưu ý')?.chu ?? '';
      assert(luuY.includes(`nếu ${cuoi} `), `Lưu ý: ${luuY}`);
      const t = lam(() => ty.dungTuyen(P.admin, { loai: 'phoi_hop', khoa: String(bai) }));
      assert(JSON.stringify(t).includes(`Trao đổi với PH · Kết quả ${giua}`) && (!dat || !JSON.stringify(t).includes('Progress')), `tuyến: ${JSON.stringify(t)}`);
      const tin = JSON.stringify(all('SELECT title, body FROM notifications WHERE user_id = ? AND id > ?', tvv.userId, tu));
      assert(!dat || !/Progress|Final/.test(tin), `chuông: ${tin}`);
    }
  }));

  // ---------------------------------------------------------------- ý 71 · Dán Tuần bắt đầu bằng mã tuần
  check('D61e-71 · dán Excel cột Tuần bắt đầu "W1 JAN": ra đúng tuần như gõ tay; xem trước cũng nhận; mã sai vẫn báo', thu(() => {
    const id = lop('BE', T2), sau = addDays(T2, 14), ma = dm.tuanLich(sau, TODAY);
    const dan = lam(() => intake.parsePaste(`Họ và tên\tNgày sinh\tEmail\tTuần bắt đầu\nThu Dan\t01/01/2012\td61e71@vidu.test\t${ma}`)).rows[0];
    bang(dan.startWeek, sau, 'đọc lúc dán');
    const xem = (startWeek: string) => { const r = lam(() => intake.previewIntake(P.admin, { classId: id, rows: [{ ...dan, startWeek }] } as any)); return [r.rows[0].startWeek ?? null, r.rows[0].issues.filter((x: any) => x.field === 'startWeek' && x.muc === 'loi').length]; };
    bang([xem(ma), xem(ma.toLowerCase()), xem('W9 JAN')], [[sau, 0], [sau, 0], [null, 1]], 'xem trước');
  }));

  // ---------------------------------------------------------------- ý 63, 66 · Chữ ở chuông
  const { dichMau }: any = await import('../../../shared/i18n/index.ts');
  check('D61e-63 · chuông nhận lớp có Case bản Anh: từng đoạn cũng dịch hết', () => {
    for (const x of ['Bạn nhận MB FT 563', 'Tin · Bạn nhận MB FT 563 · S · 1 Case · 5 PA']) assert(!/Bạn nhận|1 Cases/.test(dichMau('en', x)), dichMau('en', x));
    bang(dichMau('en', 'Bạn nhận MB FT 563 · S · 6 Case · 1 PA'), 'You now teach MB FT 563 · S · 6 Cases · 1 action', 'cả câu');
  });
  check('D61e-66 · chuông chờ duyệt: tên yêu cầu viết hoa đầu câu, câu ngắn "… chờ duyệt"', () => {
    const c = dm.cauDong(dm.gopTin([{ id: 1, kind: 'x', loai: 'cho_duyet', cua_ban: 1, ten_boi: 'Phạm Mai Anh', title: 'Việc mới · Duyệt xin xoá · Vũ An', body: null, created_at: NOW, read_at: null }], true)[0], TODAY, '10:00');
    bang([c.viec, c.dau.map((x: any) => x.chu).join('')], ['Xin xoá · Vũ An', 'Phạm Mai Anh chờ duyệt'], 'chuông');
  });

  // ---------------------------------------------------------------- ý 62 · Tin cũ mở tới chỗ không còn
  check('D61e-62 · link Nhập điểm đã hết: nói lý do + lớp để mở; người ngoài lớp vẫn câu chung; Case đã xoá nói ngày xoá', () => {
    const { moViecTheoKhoa } = mo, loiCua = (fn: () => unknown) => { try { lam(fn); return null; } catch (e: any) { return { s: e.status, m: e.message, d: e.details ?? null }; } };
    const lop = get(`SELECT id, code FROM classes WHERE branch_id = ? AND status = 'active' ORDER BY id LIMIT 1`, MB), khoa = `score:${lop.id}|final|p999999|u${P.admin.userId}`;
    bang(loiCua(() => moViecTheoKhoa(HEAD, khoa)), { s: 404, m: `Việc chấm ở ${lop.code} không còn: bài đã chấm, đã huỷ, đổi lịch hoặc đổi người chấm.`, d: { lopId: lop.id } }, 'Head');
    const ngoai = loiCua(() => moViecTheoKhoa(nguoi(), khoa));
    assert(ngoai && !ngoai.m.includes(lop.code) && !ngoai.d, `người ngoài lớp: ${JSON.stringify(ngoai)}`);
    const hv = get(`SELECT e.student_id id FROM enrollments e WHERE e.class_id = ? AND e.status = 'active' LIMIT 1`, lop.id).id, ma = 98765432;
    conn.exec('BEGIN IMMEDIATE');
    try {
      conn.prepare(`INSERT INTO thung_rac (loai, doi_tuong_id, nhan, hoc_vien_id, du_lieu, xoa_luc) VALUES ('case', ?, 'x', ?, '{}', '2026-12-16T03:00:00Z')`).run(ma, hv);
      bang(loiCua(() => cases.caseDetail(HEAD, ma))?.m, 'Case đã xoá ngày 16/12/26.', 'Case đã xoá');
      bang(loiCua(() => cases.caseDetail(nguoi(), ma))?.m, 'Case này không còn', 'người ngoài');
    } finally { conn.exec('ROLLBACK'); xoaNho(); }
  });

  // ---------------------------------------------------------------- ý 67 · Duyệt, từ chối nhiều thẻ có Hoàn tác
  check('D61e-67 · duyệt và từ chối nhiều: trả thẻ nào huỷ được; huỷ từng thẻ thì về Chờ duyệt; loại không huỷ được thì không có Hoàn tác', thu(() => {
    const hv = get(`SELECT e.student_id id FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE c.branch_id = ? AND e.status = 'active' ORDER BY e.id LIMIT 1`, MB).id;
    let dt = 910000;
    for (const huy of [true, false]) {
      const GIA = 'thu_61e' as any, dn: any = { loai: GIA, khiDuyet() {}, khiTuChoi() {}, moTa: () => ({ tieuDe: 'Thử', dong: [] }), ...(huy && { khiHuy() {} }) };
      dm.LOAI_YC_META[GIA] = { phanLoai: 'hoc-thuat', nhan: 'Thử 61e', kieuNut: 'duyet-tu-choi', hanNgay: 5, hangLoat: true };
      dinhNghia.DINH_NGHIA_LOAI.push(dn);
      try {
        const tao = () => yc.taoYeuCau(conn, { loai: GIA, doiTuongLoai: 'thu', doiTuongId: ++dt, hocVienId: hv, nguoiXin: P.coreTeacher.userId, lyDo: 'Thử' }) as number;
        for (const lam2 of [(ids: number[]) => yc.duyetNhieu(HEAD, ids), (ids: number[]) => yc.tuChoiNhieu(HEAD, ids, 'Chưa đủ căn cứ')]) {
          const ids = [tao(), tao()], r = lam(() => lam2(ids));
          bang([r.ok, r.huyDuoc], [ids, huy ? ids : []], `huỷ được ${huy}`);
          if (!huy) continue;
          for (const id of [...r.huyDuoc].reverse()) lam(() => yc.huyQuyetDinh(HEAD, id));
          bang(ids.map((id) => get('SELECT trang_thai t FROM yeu_cau_duyet WHERE id = ?', id).t), ['cho', 'cho'], 'Hoàn tác');
        }
      } finally { dinhNghia.DINH_NGHIA_LOAI.splice(dinhNghia.DINH_NGHIA_LOAI.indexOf(dn), 1); delete dm.LOAI_YC_META[GIA]; }
    }
  }));
}
