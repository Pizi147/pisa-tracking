/**
 * PHÉP KIỂM ĐỢT 80b (N596): câu 5, 9, 10, 11, 12, 15 — Điểm, Báo cáo, Hồ sơ.
 */
import { readFileSync } from 'node:fs';
import { moDomGia } from './domGia.ts';

const TREO = new Promise<never>(() => {});

export async function runPrDot80bTests(t: any) {
  const { check, checkAsync, assert, conn, P, classId } = t;
  console.log('\nĐợt 80b · Điểm, Báo cáo, Hồ sơ (N596)');
  const d: any = await import('../../../shared/domain/index.ts');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const intake: any = await import('../classes/intake.ts');
  const { studentProfile }: any = await import('../students/profile.ts');
  const dxs: any = await import('../duyet/deXuatSua.ts'), ycs: any = await import('../duyet/yeuCau.ts');
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const nem = (fn: () => unknown): any => { try { fn(); } catch (e) { return e; } return null; };
  const FT = classId('MB FT 101') as number, FOU = classId('MB FOU 12') as number;
  const doc = (f: string) => readFileSync(f, 'utf8');
  const nhu = (a: unknown, b: unknown, ma: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ma}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);

  /* ================================================================ Câu 5 */
  check('D80b-5 · có nhận xét mà chưa chọn mức: dòng HV không ghi thiếu gì; khối "Đã viết, còn trống" và cách tính đủ giữ nguyên', () => {
    const p = d.boPhanBc('FT').find((x: any) => x.khoa === 'chung'), tc = d.tieuChiPhan(p);
    const ban = (chu: string, muc = {}) => ({ muc, chu, diemSua: null, boDiem: false, datSan: [] });
    nhu([d.thieuBc(p, ban('Có chữ')), d.thieuBc(p, ban('', { [tc[0].khoa]: 'tot' })), d.thieuBc(p, null)], [null, 'Thiếu nhận xét', null], 'chữ dòng HV');
    nhu([d.phanDu(p, ban('Có chữ')), d.phanDu(p, ban('', { [tc[0].khoa]: 'tot' }))], [true, false], 'tính đủ');
    nhu(d.oTrongBc(p, ban('Có chữ')).length, tc.length, 'khối còn trống');
  });

  /* ================================================================ Câu 10 */
  await checkAsync('D80b-10 · Bảng vận hành ghi đơn vị "việc, bài" (Đợt 81c) ở thẻ số và nhãn cột, không gọi trống là "việc"', async () => {
    const khoang = { kieu: 'tuy-chon', tu: '2026-12-21', den: '2027-01-03' };
    const data = { cn: 1, tenChiNhanh: 'Monbay', tu: khoang.tu, den: khoang.den, homNay: '2026-12-30',
      hang: [{ id: 1, ten: 'GV Một Giả', laGv: true, vai: { GV: { dung: 0, muon: 0, chua: 1, quaHan: 3, nhom: { ...d.nhomRong(), 'case-hoc-thuat': { chua: 3, quaHan: 3 } } } } }],
      chuaGiu: { quaHan: 0, chuaLam: 0, cu: 0, nhom: d.nhomRong() } };
    const g = await moDomGia(`export { BangVanHanh } from './modules/phanTich/BangVanHanh.tsx';`, { api: (_m: any, url: string) => (url.startsWith('/phan-tich/van-hanh') ? data : TREO) } as any);
    await g.ve('BangVanHanh', { branchId: 1, khoang });
    const chu = g.chu() as string;
    assert(/3\s*việc, bài/.test(chu), `thẻ số: ${chu.slice(0, 500)}`);
    assert((chu.match(/việc, bài/g) ?? []).length >= 4, `hai thẻ + nhãn cột: ${chu.slice(0, 900)}`);
    assert(!/3\s*việc(?!, bài)/.test(chu), 'còn ghi "3 việc"');
    await g.het();
  });
  check('D80b-10b · Hồ sơ GV: dải "Đúng hạn trong kỳ" ghi việc / bài (Đợt 81c) ở nhãn Quá hạn; tab Việc & Case ghi "việc"', () => {
    const s = doc('web/src/modules/giaoVien/HoSoGiaoVienPage.tsx');
    assert(/nhan=\{`\$\{t\('Quá hạn'\)\} · \$\{dv\}`\}/.test(s) && /'viec-dung-han', t\('việc'\)/.test(s) && /'cham-diem', t\('bài'\)/.test(s), 'dải Đúng hạn');
    assert(/key: 'qh', nhan: t\('Quá hạn'\), dv: t\('việc'\)/.test(s), 'bảng Việc đang tồn');
  });

  /* ================================================================ Câu 12 */
  const veTongHop = async (ct: string) => {
    const tong = ct === 'ft' ? { luot: 294, chuaDu: 170, dat: 31, sos1: 20, sos2: 19, sos3: 54 } : { luot: 50, chuaDu: 30, 'gk-dat': 5, 'gk-1': 5 };
    const kq = { ct, theo: 'tuan', hang: [{ khoa: 't1', nhan: 'W2 SEP', o: tong }], tong, soHv: 3, tongCoDot: undefined };
    const g = await moDomGia(`export { TongHopTestSos } from './modules/phanTich/TongHopTestSos.tsx';`,
      { api: (_m: any, url: string) => (url.startsWith('/phan-tich/tong-hop?') ? kq : url === '/ref/branches' ? [] : TREO) } as any);
    await g.ve('TongHopTestSos', { branchId: null, ct, khoang: { kieu: 'thang', tu: '2026-09-01', den: '2026-09-30' }, classId: null, tenLop: null });
    await g.yen(20);
    const chu = g.chu() as string;
    await g.het();
    return chu;
  };
  await checkAsync('D80b-12 · Fast Track: có ô và cột Đạt, cùng mẫu số với S1 S2 S3 (31 / 124 = 25 %)', async () => {
    const chu = await veTongHop('ft');
    assert(chu.includes('25\u00a0%'), `tỉ lệ Đạt: ${chu.slice(0, 500)}`);
    assert((chu.match(/trên 124 lượt đủ điểm/g) ?? []).length === 4, 'bốn ô cùng mẫu số');
    assert((chu.match(/Đạt/g) ?? []).length >= 2, 'ô + cột');
  });
  await checkAsync('D80b-12b · lớp thường giữ nguyên: không thêm cột Đạt hết', async () => {
    assert(!(await veTongHop('thuong')).includes('Đạt hết'), 'lớp thường đổi cột');
  });

  /* ================================================================ Câu 15 */
  const SO = '0912 345 678', dan = (o: object = {}) => ({ fullName: 'Thử Đợt 80', email: `d80b.${Math.random().toString(36).slice(2)}@thu.vn`, ...o });
  check('D80b-15 · người nhập được liên hệ: bảng dán có cột SĐT HV (đọc cả số Excel bỏ số 0), thêm xong số nằm ở hồ sơ, nhật ký như Sửa thông tin, không vào chuông hay việc', thu(() => {
    for (const lop of [FT, FOU]) {
      const r = intake.parsePaste('Họ và tên\tEmail\tSĐT\nThử Dán\td80b.dan@thu.vn\t912345678', { classId: lop }, P.admin);
      nhu([r.rows[0].phone, r.cotBoQua], ['0912345678', []], 'đọc vùng dán');
    }
    const pv = intake.previewIntake(P.admin, { classId: FT, rows: [dan({ phone: SO })] });
    nhu([pv.nhapLienHe, pv.rows[0].phone, pv.rows[0].issues.filter((x: any) => x.muc === 'loi')], [true, SO, []], 'xem trước');
    const truoc = conn.prepare('SELECT COALESCE(MAX(id), 0) AS n FROM notifications').get().n;
    const kq = intake.commitIntake(P.admin, { classId: FT, rows: [dan({ phone: SO })], idempotencyKey: 'd80b-15' }), sid = kq.studentIds[0];
    nhu([kq.added, conn.prepare('SELECT phone FROM students WHERE id = ?').get(sid).phone], [1, SO], 'lưu');
    const nk = conn.prepare("SELECT after_json AS a FROM audit_logs WHERE entity_type = 'student' AND entity_id = ? AND action = 'student.create'").get(sid).a;
    nhu(JSON.parse(nk).phone, SO, 'nhật ký');
    const lo = conn.prepare("SELECT after_json AS a FROM audit_logs WHERE id = ?").get(kq.nhap).a;
    const tin = JSON.stringify(conn.prepare('SELECT * FROM notifications WHERE id > ?').all(truoc));
    assert(!lo.includes('345 678') && !tin.includes('345 678') && !JSON.stringify(kq).includes('345 678'), 'số lọt vào nhật ký lô, chuông hoặc kết quả');
  }));
  check('D80b-15b · số sai định dạng: lỗi ngay ở ô đó, câu lỗi không lặp lại số; dòng khác vẫn thêm được', thu(() => {
    const rows = [dan({ phone: '12ab' }), dan({ fullName: 'Thử Hai', phone: '' })];
    const loi = intake.previewIntake(P.admin, { classId: FT, rows }).rows.map((r: any) => r.issues.filter((x: any) => x.muc === 'loi'));
    assert(loi[0].length === 1 && loi[0][0].field === 'phone' && !loi[0][0].message.includes('12ab') && !loi[1].length, JSON.stringify(loi));
    nhu(intake.commitIntake(P.admin, { classId: FT, rows, idempotencyKey: 'd80b-15b' }).added, 1, 'dòng còn lại');
  }));
  check('D80b-15c · GVCN thêm được HV nhưng không nhập được liên hệ: không có cột; gửi thẳng qua API bị từ chối 403, không HV nào được thêm', thu(() => {
    const gv = P.coreTeacher, text = 'Họ và tên\tEmail\tSĐT\nThử Dán\td80b.gv@thu.vn\t0912345678';
    const r = intake.parsePaste(text, { classId: FT }, gv);
    nhu([r.rows[0].phone, r.cotBoQua], [undefined, ['SĐT']], 'bảng dán');
    nhu(nem(() => intake.parsePaste(text, { classId: FT, coTieuDe: true, cot: ['fullName', 'email', 'phone'] }, gv))?.status, 400, 'tự khai bản đồ cột');
    nhu(nem(() => intake.parsePaste(text, { classId: FT, coTieuDe: true, cot: ['fullName', 'email', 'phone'] }))?.status, 400, 'không rõ người gọi');
    nhu([intake.previewIntake(gv, { classId: FT, rows: [dan()] }).nhapLienHe, intake.previewIntake(gv, { classId: FT, rows: [dan({ phone: '' })] }).rows.length], [false, 1], 'ô trống không chặn');
    const so = () => conn.prepare('SELECT COUNT(*) AS n FROM students').get().n, truoc = so();
    for (const phone of [SO, '12ab', 912345678]) {
      nhu(nem(() => intake.previewIntake(gv, { classId: FT, rows: [dan({ phone })] }))?.status, phone === 912345678 ? 400 : 403, `xem trước ${phone}`);
      const e = nem(() => intake.commitIntake(gv, { classId: FT, rows: [dan(), dan({ fullName: 'Thử Hai', phone })], idempotencyKey: `d80b-15c-${phone}` }));
      assert(e && !String(e.message).includes('345'), `thêm ${phone}: ${e?.status} ${e?.message}`);
    }
    nhu(so(), truoc, 'số HV');
  }));

  const moThem = async (ai: any, lopId: number) => {
    const l = conn.prepare('SELECT id, code, programme_code, branch_id, start_date, route FROM classes WHERE id = ?').get(lopId) as any, xem: any[] = [], them: any[] = [];
    const g = await moDomGia(`export { IntakePanel } from './modules/students/IntakePanel.tsx';`, { nhanh: 50, api: (_m: any, u: string, b: any) => {
      xoaNho();
      if (u === '/ref/classes') return [{ ...l, scoring_mode: lopId === FOU ? 'ratio' : 'ielts_band' }];
      if (u === '/intake/preview') { xem.push(b); return JSON.parse(JSON.stringify({ ...intake.xemTruocNhap(ai, b), viec: [] })); }
      if (u === '/intake/commit') { them.push(b); return { added: 1, hangDaThem: [1], failed: [], studentIds: [], skipped: 0 }; }
      return null;
    } } as any);
    await g.ve('IntakePanel', { defaultClass: { id: lopId, code: l.code }, onClose: () => {}, onDone: () => {} }); await g.yen(60);
    return { g, xem, them, o: (nhan: string) => g.doc.body.querySelectorAll('input').find((x: any) => x.getAttribute('aria-label') === nhan) as any };
  };
  await checkAsync('D80b-15d · lưới Thêm HV: người có quyền thấy cột SĐT HV (lớp thường sẵn, Fast Track ở "Cột trống"), số đi kèm lúc thêm; GVCN không thấy', async () => {
    const a = await moThem(P.admin, FOU);
    nhu([a.o('SĐT HV dòng 1')?.getAttribute('type'), a.xem.length], ['tel', 1], 'lớp thường, biết quyền không phải xem trước lại');
    await a.g.go(a.o('Họ và tên dòng 1'), 'Thử Lưới'); await a.g.go(a.o('SĐT HV dòng 1'), SO); await a.g.yen(80);
    nhu(a.xem.at(-1).rows[0].phone, SO, 'xem trước');
    await a.g.bam(/\|Thêm 1 học viên/); await a.g.yen(60);
    nhu(a.them[0]?.rows[0].phone, SO, 'thêm'); await a.g.het();
    const b = await moThem(P.admin, FT);
    assert(!b.o('SĐT HV dòng 1'), 'lưới Fast Track kín khung, cột phải nằm ở hàng Cột trống');
    await b.g.bam(/\+ SĐT HV/); await b.g.yen(20);
    assert(!!b.o('SĐT HV dòng 1'), 'bấm mà không ra cột'); await b.g.het();
    const c = await moThem(P.coreTeacher, FT);
    assert(!c.o('SĐT HV dòng 1') && !c.g.chu().includes('SĐT HV'), 'GVCN thấy cột'); await c.g.het();
  });

  /* ================================================================ Câu 11 */
  const ve11 = async (them: object, tra: (u: string) => any = () => ({ ok: true, id: 1 })) => {
    const gui: any[] = []; let taiLai = 0;
    const g = await moDomGia(`export { DongThongTin } from './modules/students/DauHoSo.tsx';`, { nhanh: 50, api: (m: any, u: string, b: any) => { if (m && m !== 'GET') gui.push([u, b]); return m && m !== 'GET' ? tra(u) : null; } } as any);
    const p = (x: object) => ({ tt: { target: 6.5, kck: false, kyThi: null }, coDuong: false, thoiGian: null, ten: 'Thử', cu: null, lopTruoc: [], moiVao: null, onBanGiao: () => {}, onPhieu: () => {},
      suaTarget: { cycleId: 5, studentId: 9, target: 6.5, kck: false, kyThi: null, onDaLuu: () => { taiLai += 1; }, ...x } });
    await g.ve('DongThongTin', p(them)); await g.yen(10);
    return { g, gui, ve: async (x: object) => { await g.ve('DongThongTin', p(x)); await g.yen(10); }, lai: () => taiLai,
      o: (nhan: string) => g.go1(`input[aria-label="${nhan}"]`) as any };
  };
  await checkAsync('D80b-11 · GVCN bấm số Target: ô ngay tại chỗ, thiếu lý do thì nói tại ô, rời ô không gửi; bấm Gửi đi đúng đường đề xuất, giữ dấu KCK', async () => {
    const x = await ve11({ kck: true, deXuat: { cho: null } });
    await x.g.bam(/6\.5/); await x.g.yen(10);
    await x.g.go(x.o('Target'), '7');
    await x.g.phat(x.o('Target'), 'blur'); await x.g.yen(20);
    assert(!!x.o('Target') && !x.gui.length, 'rời ô mà đã gửi hoặc mất chữ');
    await x.g.bam('Gửi'); await x.g.yen(20);
    assert(!x.gui.length && x.g.chu().includes('Ghi lý do'), `thiếu lý do: ${x.g.chu()}`);
    await x.g.go(x.o('Lý do đổi Target'), 'PH đổi kỳ thi'); await x.g.bam('Gửi'); await x.g.yen(20);
    nhu(x.gui, [['/students/9/de-xuat-sua', { truong: 'target', moi: '7.0 KCK', lyDo: 'PH đổi kỳ thi' }]], 'gửi');
    assert(!x.o('Target') && x.lai() === 1, 'gửi xong phải đóng ô và tải lại'); await x.g.het();
  });
  await checkAsync('D80b-11b · đang chờ: cạnh số ghi "chờ duyệt 7.0", Rút rồi Hoàn tác được; đề xuất của người khác chỉ đọc; người sửa thẳng không đổi', async () => {
    const cho = { id: 77, moi: '7', cuaToi: true }, x = await ve11({ deXuat: { cho } }, () => ({ ok: true, coTheHoanTac: true }));
    assert(x.g.chu().includes('chờ duyệt 7.0'), x.g.chu());
    await x.g.bam(/Rút/); await x.g.yen(20); await x.ve({ deXuat: { cho: null } });
    assert(x.g.chu().includes('Đã rút'), x.g.chu());
    await x.g.bam('Hoàn tác'); await x.g.yen(20);
    nhu(x.gui.map((y) => y[0]), ['/yeu-cau/77/rut', '/yeu-cau/77/rut/hoan-tac'], 'đường rút'); await x.g.het();
    const y = await ve11({ deXuat: { cho: { ...cho, cuaToi: false } } });
    assert(y.g.chu().includes('chờ duyệt 7.0') && !y.g.tim('button', /Rút/).length, 'đề xuất của người khác'); await y.g.het();
    const z = await ve11({});
    await z.g.bam(/6\.5/); await z.g.yen(10); assert(!z.g.tim('button', 'Gửi').length, 'người sửa thẳng thấy nút Gửi'); await z.g.het();
  });
  check('D80b-11c · máy chủ: đề xuất gửi tại chỗ chưa đổi Target, hồ sơ trả đề xuất đang chờ; rút thì hết; luật quyền giữ nguyên', thu(() => {
    const gv = P.coreTeacher, sid = conn.prepare(`SELECT e.student_id AS s FROM enrollments e JOIN learning_cycles lc ON lc.student_id = e.student_id AND lc.status = 'active' AND lc.target_score IS NOT NULL AND lc.target_score < 8 AND NOT COALESCE(lc.khong_cam_ket, 0)
      WHERE e.class_id = ? AND e.status = 'active' ORDER BY e.student_id LIMIT 1`).get(FT).s as number;
    const tg = () => conn.prepare(`SELECT target_score AS t FROM learning_cycles WHERE student_id = ? AND status = 'active'`).get(sid).t, cu = tg();
    nhu([studentProfile(gv, sid).viewer.doiTarget, studentProfile(gv, sid).viewer.coTheDeXuatSua], [false, true], 'quyền GVCN');
    nhu(nem(() => dxs.guiDeXuatSua(gv, sid, { truong: 'target', moi: cu + 0.5, lyDo: ' ' }))?.status, 400, 'thiếu lý do');
    const { id } = dxs.guiDeXuatSua(gv, sid, { truong: 'target', moi: cu + 0.5, lyDo: 'PH đổi kỳ thi' }); xoaNho();
    nhu([tg(), studentProfile(gv, sid).deXuatTarget], [cu, { id, moi: String(cu + 0.5), lyDo: 'PH đổi kỳ thi', cuaToi: true }], 'đang chờ');
    assert(ycs.rutYeuCau(gv, id).coTheHoanTac === true, 'rút phải hoàn tác được'); xoaNho();
    nhu(studentProfile(gv, sid).deXuatTarget, null, 'đã rút');
  }));

  /* ================================================================ Câu 9 */
  const sys: any = await import('../platform/sysconfig.ts'), dg: any = await import('../worklist/danhGia.ts');
  const { demoToday }: any = await import('../demoConfig.ts'), { classOverview }: any = await import('../classes/classes.ts');
  const sos = (): number[] => { xoaNho(); return dg.hvSosHienTai(P.admin, null, demoToday()).ids; };
  const luuMuc = (pt: number, apCho: string) => {
    const r = sys.listProgrammes(P.admin).find((x: any) => x.code === 'FOU'), tuan = (k: string) => r.checkpoints.find((c: any) => c.kind === k)?.studyWeek;
    sys.saveProgramme(P.admin, { code: 'FOU', name: r.name, status: r.status, skills: r.skills, weeks: r.weeks, progressWeek: tuan('progress'), finalWeek: tuan('final'), nguongDat: pt, apCho, o: 'nguong' });
  };
  check('D80b-9 · đổi Đạt từ: số "sẽ thêm / sẽ bớt HV SOS" đúng bằng số Đang SOS trước và sau khi lưu; xem trước không ghi gì', () => {
    const thay: string[] = [];
    for (const apCho of ['chay', 'sau']) for (const pt of [95, 72.5, 40, 1]) thu(() => {
      const truoc = sos(), ghi = conn.prepare('SELECT total_changes() AS n').get().n;
      const x = sys.xemTruocNguong(P.admin, { code: 'FOU', nguongDat: String(pt), apCho });
      nhu(conn.prepare('SELECT total_changes() AS n').get().n, ghi, 'xem trước mà có ghi');
      luuMuc(pt, apCho);
      const sau = sos();
      nhu(x, { them: sau.filter((i) => !truoc.includes(i)).length, bot: truoc.filter((i) => !sau.includes(i)).length }, `${apCho} ${pt} %`);
      thay.push(`${apCho} ${pt}: +${x.them} -${x.bot}`);
    })();
    console.log(`    ${thay.join(' · ')}`);
    assert(thay.some((x) => /chay.*\+[1-9]/.test(x)) && thay.some((x) => /chay.*-[1-9]/.test(x)), 'dữ liệu thử không có HV nào đổi, phép kiểm rỗng');
    assert(thay.filter((x) => x.startsWith('sau')).every((x) => x.endsWith('+0 -0')), 'Lớp mở sau phải là 0');
  });
  check('D80b-9b · xem trước Đạt từ: chỉ Quản trị; mức ngoài 1 đến 100, chương trình Fast Track bị từ chối', thu(() => {
    const goi = (p: any, x: object) => nem(() => sys.xemTruocNguong(p, { code: 'FOU', nguongDat: 80, apCho: 'chay', ...x }))?.status;
    nhu([goi(P.coreTeacher, {}), goi(P.admin, { nguongDat: 0 }), goi(P.admin, { nguongDat: 'x' }), goi(P.admin, { code: 'FT' }), goi(P.admin, {})], [403, 400, 400, 400, undefined], 'mã trả');
  }));
  check('D80b-9c · Thông tin lớp: máy chủ trả mức của LỚP (không phải của chương trình), FT không có', thu(() => {
    luuMuc(85, 'sau');
    nhu([classOverview(P.coreTeacher, FT).programme.nguongDat, classOverview(P.admin, FOU).programme.nguongDat], [undefined, 0.7], 'lớp mở trước');
    luuMuc(72.5, 'chay'); xoaNho();
    nhu(classOverview(P.admin, FOU).programme.nguongDat, 0.725, 'lớp đang chạy');
  }));
  await checkAsync('D80b-9d · Quản trị › Chương trình: gõ mức mới, chọn lớp đang chạy thì hộp ghi "Sẽ thêm / Sẽ bớt n HV SOS" trước khi lưu; Lớp mở sau không ghi gì', async () => {
    const ct = sys.listProgrammes(P.admin).filter((x: any) => x.code === 'FOU'), hoi: string[] = [];
    const g = await moDomGia(`import { CatalogAdmin } from './modules/platform/CatalogAdmin.tsx';
      export const Qt = () => <SessionCtx.Provider value={{ session: { nav: { admin: true }, user: { id: 7 } }, reload: async () => {} }}><CatalogAdmin /></SessionCtx.Provider>;`,
    { nhanh: 50, api: (_m: any, u: string) => {
      if (u === '/admin/programmes') return ct; if (u === '/admin/routes') return [];
      if (!u.startsWith('/admin/programmes/xem-truoc-nguong')) return null;
      hoi.push(u); return u.includes('apCho=chay') ? { them: 4, bot: 0 } : { them: 0, bot: 0 };
    } } as any);
    await g.ve('Qt'); await g.yen(20);
    await g.bam(/70\u00a0%/); await g.yen(20);
    await g.go(g.go1('input[inputmode="decimal"]') ?? g.doc.body.querySelectorAll('input').find((x: any) => x.value === '70'), '80'); await g.yen(40);
    assert(!/HV SOS/.test(g.chu()), 'Lớp mở sau mà có dòng SOS');
    await g.bam(/lớp đang chạy/); await g.yen(40);
    assert(g.chu().includes('Sẽ thêm 4 HV SOS'), g.chu().slice(-400));
    nhu(hoi.at(-1), '/admin/programmes/xem-truoc-nguong?code=FOU&nguongDat=80&apCho=chay', 'đường hỏi');
    await g.het();
  });
  check('D80b-9e · Thông tin lớp: dòng "Đạt từ" chỉ đọc, chỉ khi lớp có mức', () => {
    assert(/lop\.nguongDat \? \[\[t\('Đạt từ'\)/.test(doc('web/src/modules/classes/ThongTinLopPanel.tsx')), 'thiếu dòng Đạt từ');
  });
}
