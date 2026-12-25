/**
 * ĐỢT 33d (N475, chủ SP 25/12 — `docs/superpowers/specs/2026-12-25-gop-y-buoi-hop/ke-hoach.md` mục 33d): GV Speaking tìm thấy bài MT0 của HV đã sang lớp mới.
 * Ca thật: lớp thường còn ô S của MT0, HV sang lớp FT (đường chuyển lớp thật), lớp thường tự kết thúc; GV Speaking không dạy lớp nào. Máy chủ gọi hàm thật,
 * phần lọc / chữ của dòng nạp đúng tệp web `chamSpeakingChung.ts`.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

/** Trần câu SQL cho GV Speaking trên bộ ca này (đo sau khi sửa) — max(đo + 10, ⌈đo × 1,3⌉) như `tocDoDuong.ts`. */
const TRAN = { viec: 32, cham: 16 };   // đo 25 / 11 câu

export async function runPrDot33dTests(t: { check: any; checkAsync: any; assert: any; conn: any; P: any; TODAY: string; classId: (c: string) => number }) {
  const { check, checkAsync, assert, conn, P, TODAY, classId } = t;
  if (!conn) return;
  console.log('\nĐợt 33d (N475) — bài MT0 của HV đã sang lớp mới: GV Speaking nhìn dòng là biết, gõ tên / lớp cũ / lớp mới / MT0 đều ra');
  const d: any = await import('../../../shared/domain/index.ts');
  const perm: any = await import('../permissions.ts');
  const svc: any = await import('../fasttrack/attempts.ts');
  const { hoanTacSuaDiem }: any = await import('../fasttrack/hoanTacDiem.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const util: any = await import('../util.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const llt: any = await import('../classes/luatLoTrinh.ts');
  const htcn: any = await import('../classes/hoanTacChuyenNgay.ts');
  const { ketThucLop }: any = await import('../classes/xoaKetThucLop.ts');
  const { boDau } = await import('../../../shared/huongDan/kieu.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const skillSch: any = await import('../fasttrack/skillSchedule.ts');
  const { myWork }: any = await import('../worklist/mywork.ts');
  const { createApp } = await import('../app.ts');
  const { createSession } = await import('../auth.ts');
  const { xoaNho, soCauSql } = await import('../platform/nguCanhRequest.ts');
  const { capNhatConOChoTatCa }: any = await import('../fasttrack/conOCho.ts');
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const NOW = new Date().toISOString();
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const TUAN = week.ensurePeriod(d.addDaysIso(d.mondayOfDate(TODAY), -7)).id as number;
  const FT1 = 'MB FT 102', FT2 = 'MB FT 103';

  const taoGv = (tag: string, cn: string, skills: string[]) => accounts.createAccount(P.admin, {
    email: `d33d.${tag}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-33d', fullName: `Thử 33D ${tag}`, roles: [{ role: 'teacher', branches: [cn] }], skills }).userId as number;
  const idS = taoGv('s', 'MB', ['speaking']), idW = taoGv('w', 'MB', ['writing']);
  const cnKhac = get('SELECT code FROM branches WHERE id != ? ORDER BY id LIMIT 1', MB).code as string;
  const idSKhac = taoGv('skhac', cnKhac, ['speaking']);
  const gvS = () => perm.loadPrincipal(idS);

  let so = 0;
  const lopThuong = () => {
    const bat = d.addDaysIso(d.mondayOfDate(TODAY), -70);
    const code = `MB 33D-${++so}`;
    const id = (intake.createClass(P.admin, { code, branchId: MB, kind: 'FOU', isFastTrack: false, route: null, startDate: bat, startPeriodId: week.ensurePeriod(bat).id }) as any).id as number;
    return { id, code };
  };
  const hv = (ten: string, lopId: number) => {
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`)
      .run(`PISA-33D-${++so}`, ten, util.normalizeName(ten), MB, NOW).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', '2026-07-01', ?)`).run(sid, lopId, NOW);
    const cy = Number(conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, started_at, status, created_at) VALUES (?, 1, NULL, 'FOU', '2026-07-01', 'active', ?)`)
      .run(sid, NOW).lastInsertRowid);
    const mt0 = Number(conn.prepare(`INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, planned_period_id, status, created_at) VALUES (?,?,0,'mt0',?,?, 'planned', ?)`)
      .run(cy, sid, lopId, TUAN, NOW).lastInsertRowid);
    skillSch.ensureSkillRows(mt0);
    capNhatConOChoTatCa();
    svc.saveScore(P.admin, mt0, 'listening', { band: 6 }, TODAY);
    return { sid, ten, mt0 };
  };
  const chuyen = (sid: number, den: string) => {
    const toi = classId(den);
    const enr = llt.lopHienTaiCua(sid);
    const { boiCanh, huong } = llt.huongChuyenMotEm(enr, llt.lopDichHopLe(toi, enr.class_id), TODAY, llt.tuCuoiKhoaCua(enr, TODAY, undefined));
    const r = htcn.chuyenNgayCoHoanTac(P.mbManager, sid, [enr.class_id, toi], () => lenh.raLenh(P.mbManager, { lopNguonId: enr.class_id, boiCanh, tuanChung: TODAY,
      dongs: [lenh.dongTuBody({ studentId: sid, huong, toClassId: toi, lyDo: 'Phép kiểm 33d', mucTieu: 6 })] }), (k: any) => k.daChuyen.includes(sid));
    assert(get(`SELECT class_id c FROM enrollments WHERE student_id = ? AND status = 'active'`, sid).c === toi, `tiền đề: sang ${den} — ${JSON.stringify(r).slice(0, 300)}`);
    xoaNho();
  };

  const A = lopThuong(), B = lopThuong(), C = lopThuong(), D = lopThuong(), E = lopThuong();
  const a = hv('Trần Ngọc Quỳnhgiả', A.id);
  const b1 = hv('Lê Hoài Bắcgiả', B.id), b2 = hv('Võ Thu Bìnhgiả', B.id);
  const c1 = hv('Phan Gia Cátgiả', C.id), c2 = hv('Đỗ Minh Côngiả', C.id);
  const e = hv('Hồ Yến Đanggiả', D.id);   // chưa đổi lớp
  const bon = ['Bùi An Nhấtgiả', 'Cao Bảo Nhịgiả', 'Đinh Chi Tamgiả', 'Hà Duy Tứgiả'].map((ten) => hv(ten, E.id));   // ca mẫu của chủ SP: cả bốn cùng sang một lớp
  chuyen(a.sid, FT1);
  chuyen(b1.sid, FT1); chuyen(b2.sid, FT2);
  chuyen(c1.sid, FT2); chuyen(c2.sid, FT2);
  for (const x of bon) chuyen(x.sid, FT1);
  for (const l of [A, B, C, E]) ketThucLop(null, l.id, { lyDo: 'Lớp không còn HV' });   // lượt quét ngày đóng lớp trống (N229)
  capNhatConOChoTatCa();
  xoaNho();

  /* Phần lọc + chữ của dòng: đúng tệp web, gói bằng esbuild (tệp nhập kiểu từ .tsx nên máy chủ không nạp thẳng được). */
  const { build } = await import('esbuild');
  const goc = fileURLToPath(new URL('../../../../', import.meta.url));
  const goi = await build({ entryPoints: [`${goc}web/src/modules/congViec/chamSpeakingChung.ts`], bundle: true, write: false, format: 'esm', platform: 'node', alias: { '@shared': `${goc}shared` }, logLevel: 'silent' });
  const cs: any = await import(`data:text/javascript;base64,${Buffer.from(goi.outputFiles[0].contents).toString('base64')}`);

  const hang = (p = gvS()) => svc.baiChamSpeaking(p, TODAY).rows as any[];
  const viecS = (p = gvS()) => ((myWork(p).dong ?? []) as any[]).find((x) => x.key === d.KHOA_CHAM_SPEAKING);
  const chuan = (s: string) => boDau(s).toLowerCase().trim();
  /** Các dòng lớp mà mục Speaking vẽ khi ô tìm đầu trang có `dau`, ô tìm của mục có `muc`, ô "Mọi lớp" chọn `maLop`. */
  const dongLop = (dau: string, muc = '', maLop: string | null = null) => cs.gom(cs.locHaiO(hang(), chuan(dau), muc, viecS()?.tieuDe, maLop)).filter((l: any) => cs.soCho(l.rows) > 0) as any[];
  const lopCua = (ds: any[]) => ds.map((l) => l.classCode).sort().join('|');

  check('33D-1 · tiền đề: lớp thường đã tự kết thúc, bài S của MT0 còn trong hàng đợi GV Speaking không dạy lớp nào', () => {
    assert(!gvS().assignments.length, 'GV Speaking không có lớp');
    assert(get('SELECT status s FROM classes WHERE id = ?', A.id).s === 'finished', 'lớp cũ phải tự kết thúc');
    for (const x of [a, b1, b2, c1, c2, e, ...bon]) assert(hang().some((r) => r.attemptId === x.mt0 && r.cho), `mất bài của ${x.ten}`);
  });

  check('33D-2 · baiChamSpeaking: `lopNay` = mã lớp đang học khi KHÁC lớp của bài; HV chưa đổi lớp không có', () => {
    const nay = (x: { mt0: number }) => hang().find((r) => r.attemptId === x.mt0)?.lopNay;
    assert(nay(a) === FT1 && nay(b1) === FT1 && nay(b2) === FT2 && nay(c1) === FT2 && nay(c2) === FT2, `lopNay: ${[a, b1, b2, c1, c2].map(nay).join(', ')}`);
    assert(!('lopNay' in hang().find((r) => r.attemptId === e.mt0)), 'HV chưa đổi lớp không mang lopNay');
    for (const r of hang()) if (r.lopNay) assert(r.lopNay !== r.classCode, `${r.classCode}: lopNay trùng lớp của bài`);
  });

  check('33D-3 · ô tìm đầu trang: tên HV, lớp cũ, lớp mới, "mt0" đều giữ mục Speaking; chữ không khớp thì mục ẩn như trước', () => {
    const v = viecS();
    assert(v && v.count === v.tenHv.length, 'việc Chấm Speaking giữ count = số HV');
    for (const chu of ['quynhgia', A.code, 'ft 102', 'FT 103', 'MT0']) assert(d.khopTimViec(v, chuan(chu)), `gõ "${chu}" thì mục Speaking biến mất`);
    assert(!d.khopTimViec(v, 'khong-co-chu-nay'), 'chữ không khớp phải ẩn mục');
  });

  check('33D-4 · danh sách trong mục: chỉ còn đúng dòng khớp; xoá chữ thì đủ dòng; hai ô cùng có chữ thì khớp cả hai', () => {
    const du = lopCua(dongLop(''));
    for (const l of [A, B, C, D]) assert(du.includes(l.code), `thiếu dòng ${l.code}`);
    assert(lopCua(dongLop('Quỳnhgiả')) === A.code, `gõ tên: ${lopCua(dongLop('Quỳnhgiả'))}`);
    assert(lopCua(dongLop(A.code)) === A.code, `gõ lớp cũ: ${lopCua(dongLop(A.code))}`);
    const moi = dongLop(FT1).filter((l) => l.classCode !== FT1);
    assert(lopCua(moi) === [A.code, B.code, E.code].sort().join('|'), `gõ lớp mới: ${lopCua(moi)}`);
    assert(moi.find((l) => l.classCode === B.code).rows.map((r: any) => r.studentName).join() === b1.ten, 'dòng nhiều HV chỉ còn HV khớp');
    assert(dongLop('mt0').every((l) => cs.laMt0(l.rows)) && lopCua(dongLop('mt0')).includes(D.code), 'gõ mt0: chỉ lớp có MT0');
    assert(lopCua(dongLop(FT1, 'Bắcgiả')) === B.code && !dongLop(A.code, 'Bắcgiả').length, 'hai ô: khớp cả hai');
    assert(lopCua(dongLop('', 'ft 102')).includes(A.code), 'ô tìm của mục cùng luật khớp');
    assert(lopCua(dongLop('speaking')) === du, 'gõ tên việc ("speaking"): đủ dòng như trước');
    assert(lopCua(dongLop('')) === du, 'xoá chữ: đủ dòng lại');
  });

  check('33D-5 · chữ trên dòng: một HV hiện tên, nhiều HV để "n HV"; "nay ở" chỉ khi mọi HV cùng một lớp mới; MT0 chỉ ở bài MT0', () => {
    const l = (code: string, tim = '') => dongLop(tim).find((x) => x.classCode === code);
    assert(cs.tenHvDong(l(A.code), false) === a.ten && cs.tenHvDong(l(D.code), false) === e.ten, 'dòng một HV phải ghi tên');
    assert(cs.tenHvDong(l(B.code), false) === null, 'dòng hai HV ghi "n HV"');
    assert(cs.tenHvDong(l(B.code, 'Bắcgiả'), true) === b1.ten, 'đang tìm: tên HV khớp');
    assert(cs.lopNayChung(l(A.code).rows) === FT1 && cs.lopNayChung(l(C.code).rows) === FT2, 'cùng lớp mới: ghi ở dòng');
    assert(cs.lopNayChung(l(B.code).rows) === null && cs.lopNayChung(l(D.code).rows) === null, 'khác lớp nhau / chưa đổi lớp: không ghi ở dòng');
    const ft = dongLop('').find((x) => !x.thuong);
    assert(cs.laMt0(l(A.code).rows) && ft && !cs.laMt0(ft.rows), 'MT1 trở đi không ghi MT0');
  });

  check('33D-6 · chấm xong S thì dòng rời danh sách, hoàn tác thì về lại; số việc, thứ tự hàng đợi không đổi', () => {
    const truoc = viecS().soBai as number;
    const r = svc.saveScore(gvS(), a.mt0, 'speaking', { band: 6 }, TODAY);
    xoaNho();
    assert(!lopCua(dongLop('')).includes(A.code) && viecS().soBai === truoc - 1, 'chấm xong phải rời danh sách');
    assert(!d.khopTimViec(viecS(), chuan('Quỳnhgiả')), 'HV đã chấm không còn khớp tìm');
    if (r.dao) hoanTacSuaDiem(gvS(), r.dao); else svc.saveScore(gvS(), a.mt0, 'speaking', { band: null }, TODAY);   // lần nhập đầu không cấp `dao`: xoá ô = về "chưa chấm"
    xoaNho();
    assert(lopCua(dongLop('Quỳnhgiả')) === A.code && viecS().soBai === truoc && cs.lopNayChung(dongLop('Quỳnhgiả')[0].rows) === FT1, 'hoàn tác: dòng về lại, vẫn "nay ở"');
  });

  check('33D-7 · quyền không đổi: GV không có Speaking không thấy gì thêm; chi nhánh khác chỉ thêm mã lớp, hồ sơ vẫn đóng', () => {
    const w = perm.loadPrincipal(idW);
    assert(!hang(w).length && !viecS(w), 'GV Writing không có hàng đợi, không có việc');
    const k = perm.loadPrincipal(idSKhac);
    assert(!hang(k).some((r) => r.attemptId === a.mt0) && !d.viecCuaLop(viecS(k) ?? {}, A.id), 'GV Speaking chi nhánh khác: không vào hàng đợi chính');
    const x = (svc.baiChamSpeaking(k, TODAY, null, true).rows as any[]).find((r) => r.attemptId === a.mt0);
    assert(x && x.lopNay === FT1 && x.xemHoSo === false, `mục Chi nhánh khác: ${JSON.stringify({ co: !!x, lopNay: x?.lopNay, xemHoSo: x?.xemHoSo })}`);
    const c = perm.editableSkills(gvS(), A.id, ['speaking', 'listening', 'reading'], { lich_su: 0, kind: 'mt0' });
    assert(c.join() === 'speaking', 'vẫn chỉ ô S');
  });

  check('33D-8 · bài L R W ở mục Mock Test và MT cũ của HV đã sang lớp khác: gõ mã lớp mới cũng ra', () => {
    conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?, 'reading', 0, '2026-07-01', 'active', ?)`).run(idW, C.id, NOW);
    const cu = get(`SELECT a.id FROM assessment_attempts a JOIN learning_cycles c ON c.id = a.cycle_id WHERE a.student_id = ? AND a.attempt_no = 1 AND c.status = 'active' AND c.route IS NOT NULL`, c1.sid).id as number;
    conn.prepare(`UPDATE assessment_attempts SET class_id = ?, lich_su = 1, status = 'planned', planned_period_id = ? WHERE id = ?`).run(classId(FT1), TUAN, cu);
    skillSch.ensureSkillRows(cu);
    xoaNho();
    const lrw = ((myWork(perm.loadPrincipal(idW)).dong ?? []) as any[]).find((x) => x.group === 'score' && x.classId === C.id);
    assert(lrw && d.khopTimViec(lrw, chuan(FT2)) && d.khopTimViec(lrw, chuan(C.code)) && !d.khopTimViec(lrw, chuan(FT1)), `bài Reading lớp cũ: ${JSON.stringify(lrw ?? null).slice(0, 300)}`);
    const mtCu = ((myWork(P.mbManager, { nguoi: 'tat-ca' }).dong ?? []) as any[]).find((x) => x.key === `lich-su:${classId(FT1)}`);
    assert(mtCu && d.khopTimViec(mtCu, chuan(FT2)), `MT cũ: ${JSON.stringify(mtCu ?? null).slice(0, 300)}`);
  });

  check('33D-9 · web: ô tìm đầu trang đi vào mục Speaking; panel ghi MT0 + "nay ở"; "Speaking CN khác" đang gập không tự tải', () => {
    const doc = (f: string) => fs.readFileSync(`${goc}web/src/modules/${f}`, 'utf8');
    const muc = doc('congViec/ChamSpeakingMuc.tsx'), panel = doc('congViec/PanelChamSpeaking.tsx');
    assert(/chamS=\{\{[^}]*\btim\b/.test(doc('congViec/HoTroHocVienTab.tsx')) && /<ChamSpeakingMuc[\s\S]{0,700}timTren=\{cs\.tim\}/.test(doc('congViec/DanhSachViec.tsx')), 'chữ tìm chưa truyền vào ChamSpeakingMuc');
    const tab = doc('congViec/HoTroHocVienTab.tsx');
    assert(/chamS=\{\{[^}]*\bmaLop: maLopLoc\b/.test(tab) && doc('congViec/DanhSachViec.tsx').includes('maLop={cs.maLop}') && tab.includes('viecCuaLop(it, lopLoc)') && tab.includes('lopCuaCacViec(dsGoc.filter(trongNguon))'), 'ô "Mọi lớp" chưa đi vào mục Speaking');
    assert(muc.includes('locHaiO(') && muc.includes('useApi<DuLieu>(moKhac ? duongChamSpeaking(nguoi, true) : null'), 'mục CN khác chỉ tải khi mở');
    assert(panel.includes("t('nay ở {lop}'") && panel.includes('laMt0('), 'panel phải ghi "nay ở" và MT0');
    const css = fs.readFileSync(`${goc}web/src/index.css`, 'utf8');
    assert(muc.includes('<span className="cv-tuan" data-giu="">') && css.includes('.cv-kt > .cv-tuan:not([data-giu])'), 'mở panel: dòng MT0 của mục Speaking mất mã tuần');
  });

  check('33D-11 · ca mẫu của chủ SP: bốn HV cùng sang một lớp FT → một dòng "4 HV · MT0 · nay ở"; gõ tên, gõ lớp FT, chọn lớp FT ở ô "Mọi lớp" đều ra dòng đó', () => {
    const l = dongLop('').find((x) => x.classCode === E.code);
    assert(l && cs.soEm(l) === 4 && cs.tenHvDong(l, false) === null && cs.laMt0(l.rows) && cs.lopNayChung(l.rows) === FT1, 'dòng bốn HV');
    assert(cs.dsTenHv(l) === bon.map((x) => x.ten).sort((x, y) => x.localeCompare(y, 'vi')).join(', '), `title ô HV: ${cs.dsTenHv(l)}`);
    assert(lopCua(dongLop('Tamgiả')) === E.code && lopCua(dongLop(FT1)).includes(E.code), 'gõ tên / gõ lớp FT');
    const chon = dongLop('', '', FT1).find((x) => x.classCode === E.code);
    assert(chon && cs.soEm(chon) === 4, 'chọn lớp FT ở ô "Mọi lớp": đủ bốn HV');
  });

  check('33D-12 · ô "Mọi lớp": có lớp của bài + lớp đang học; chọn lớp thì mục Speaking chỉ còn dòng của lớp đó, lớp không có bài thì mục ẩn, bỏ lọc thì đủ', () => {
    const v = viecS(), ds = d.lopCuaCacViec([v]) as { id: number; ma: string }[];
    for (const [id, ma] of [[A.id, A.code], [E.id, E.code], [classId(FT1), FT1], [classId(FT2), FT2]] as const) {
      assert(ds.some((x) => x.id === id && x.ma === ma), `ô "Mọi lớp" thiếu ${ma}`);
      assert(d.viecCuaLop(v, id), `chọn ${ma} thì mục Speaking biến mất`);
    }
    assert(new Set(ds.map((x) => x.id)).size === ds.length && ds.every((x) => x.ma), 'mỗi lớp một lần, có mã');
    const la = get(`SELECT id FROM classes WHERE id NOT IN (SELECT value FROM json_each(?)) ORDER BY id LIMIT 1`, JSON.stringify(ds.map((x) => x.id))).id as number;
    assert(!d.viecCuaLop(v, la) && d.viecCuaLop(v, null), 'lớp không có bài Speaking: mục ẩn; bỏ lọc: mục về lại');
    assert(lopCua(dongLop('', '', A.code)) === A.code, `chọn lớp cũ: ${lopCua(dongLop('', '', A.code))}`);
    const moi = dongLop('', '', FT2).filter((l) => l.classCode !== FT2);
    assert(lopCua(moi) === [B.code, C.code].sort().join('|') && cs.lopNayChung(moi.find((l) => l.classCode === B.code).rows) === FT2, `chọn lớp mới: ${lopCua(moi)}`);
    assert(lopCua(dongLop('Bìnhgiả', '', FT2)) === B.code && !dongLop('Bắcgiả', '', FT2).length, 'cùng ô tìm: khớp cả hai');
    assert(lopCua(dongLop('', '', null)) === lopCua(dongLop('')), 'bỏ lọc: đủ dòng lại');
    assert(!d.viecCuaLop({ classId: A.id }, E.id) && d.viecCuaLop({ classId: null, con: [{ classId: E.id }] }, E.id), 'việc khác: luật cũ (lớp của việc hoặc của việc con)');
  });

  check('33D-13 · nạp riêng từng tệp máy chủ đều được (tệp nhập vòng nhau: `attempts.ts` dựng câu đọc lượt ngay lúc nạp)', () => {
    for (const f of ['permissions', 'cham/canCham', 'app']) {
      const x = spawnSync(process.execPath, ['--input-type=module', '-e', `await import(${JSON.stringify(new URL(`../${f}.js`, import.meta.url).href)}); process.exit(0);`], { encoding: 'utf8', timeout: 30_000 });
      assert(x.status === 0, `${f}: ${x.stderr.split('\n').find((l) => /Error/.test(l)) ?? x.status}`);
    }
  });

  await checkAsync('33D-10 · HTTP: `/my-work` và `/my-work/cham-speaking` của GV Speaking mang đủ chữ tìm, trong trần số câu SQL', async () => {
    const may = createApp().listen(0);
    try {
      const cong = (may.address() as any).port as number;
      const hoi = async (url: string) => {
        const truoc = soCauSql();
        const res = await fetch(`http://127.0.0.1:${cong}/api${url}`, { headers: { cookie: `pisa_demo_session=${createSession(idS)}` } });
        return { status: res.status, json: await res.json() as any, cau: soCauSql() - truoc };
      };
      await hoi('/my-work');   // lượt đầu quét + nạp bảng tham chiếu, không đo
      const w = await hoi('/my-work'), s = await hoi('/my-work/cham-speaking');
      console.log(`      (đo: GV Speaking /my-work ${w.cau} câu · /my-work/cham-speaking ${s.cau} câu, ${s.json.rows.length} dòng)`);
      const v = (w.json.dong as any[]).find((x) => x.key === d.KHOA_CHAM_SPEAKING);
      assert(w.status === 200 && d.khopTimViec(v, chuan(FT1)) && d.khopTimViec(v, chuan(A.code)), 'việc qua HTTP mất chữ tìm');
      assert(s.status === 200 && s.json.rows.find((r: any) => r.attemptId === a.mt0)?.lopNay === FT1, 'hàng đợi qua HTTP mất lopNay');
      assert(w.cau <= TRAN.viec && s.cau <= TRAN.cham, `${w.cau} / ${s.cau} câu vượt trần ${TRAN.viec} / ${TRAN.cham}`);
    } finally { may.close(); }
  });
}
