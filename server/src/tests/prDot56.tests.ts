/**
 * PHÉP KIỂM ĐỢT 56 (N529, N531, chủ SP 28/12): Báo cáo PH đợt THÁNG — GV dạy CHÍNH HV đó nhiều tuần hơn trong tháng thì viết, cộng qua mọi lớp HV học.
 * HV thử: đang ở MB FT 105 (B), quãng trước ở MB FT 101 (A); hai lớp không chung GV nào. Ngày thử 25/12/2026: đợt tháng 12 đang mở. Mỗi ca cuộn lại (`thu`).
 */
import fs from 'node:fs';
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot56Tests(t: YThucTestKit) {
  const { check, assert, conn, P, classId } = t as any;
  console.log('\nĐợt 56 · người viết Báo cáo PH tháng theo từng HV');
  const dm: any = await import('../../../shared/domain/index.ts');
  const { xoaNho, soCauSql, chayTrongRequest }: any = await import('../platform/nguCanhRequest.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const bc: any = await import('../classes/baoCaoPh.ts');
  const nv: any = await import('../classes/nguoiVietBc.ts');
  const xb: any = await import('../classes/xuatBaoCaoPh.ts');
  const tdBc: any = await import('../classes/theoDoiBcPh.ts');
  const cdg: any = await import('../classes/chuDaGhi.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const ghiDe: any = await import('../worklist/ghiDe.ts');
  const td: any = await import('../worklist/theoDoiViec.ts');
  const { moViecTheoKhoa }: any = await import('../worklist/moViec.ts');
  const { setConfig, getConfig }: any = await import('../demoConfig.ts');
  const { KHOA_MOC_BC_PH_VIEC_GV }: any = await import('../migrate/prBcPhViecGv.ts');

  const NAY = '2026-12-25', DOT = 'thang:2026-12', W = ['2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21', '2026-12-28'];
  const A = classId('MB FT 101') as number, B = classId('MB FT 105') as number, QL = P.mbManager.userId as number;
  const tat = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[], mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const ngayCu = getConfig('demo_date'), mocCu = getConfig(KHOA_MOC_BC_PH_VIEC_GV);
  const thu = (fn: () => void) => () => {
    conn.exec('BEGIN IMMEDIATE');
    try { setConfig('demo_date', NAY); setConfig(KHOA_MOC_BC_PH_VIEC_GV, '2026-10-01'); xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); setConfig('demo_date', ngayCu ?? ''); if (mocCu) setConfig(KHOA_MOC_BC_PH_VIEC_GV, mocCu); xoaNho(); }
  };
  const ma = (fn: () => unknown): number => { try { xoaNho(); fn(); return 200; } catch (e: any) { if (e?.status) return e.status; throw e; } };
  const HV = mot("SELECT student_id AS id FROM enrollments WHERE class_id = ? AND status = 'active' AND ended_at IS NULL ORDER BY student_id", B).id as number;
  /** Quãng học của HV thử: [lớp, từ, đến]; quãng cuối đang học. */
  const hoc = (...q: [number, string, string | null][]) => {
    conn.prepare('DELETE FROM enrollments WHERE student_id = ?').run(HV);
    for (const [lop, tu, den] of q) conn.prepare('INSERT INTO enrollments (student_id, class_id, status, started_at, ended_at, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(HV, lop, den ? 'transferred' : 'active', tu, den, `${tu}T00:00:00.000Z`);
    xoaNho();
  };
  /** Mốc Tạm dừng / Kết thúc học / Quay lại của HV thử (như `setStudentStatus`, `rejoinStudent` ghi). */
  const nghi = (...ds: ['pause' | 'finish' | 'resume', string, string?][]) => {
    conn.prepare("DELETE FROM journey_events WHERE student_id = ? AND event_type IN ('pause', 'finish', 'resume')").run(HV);
    for (const [loai, ngay, ten] of ds) conn.prepare("INSERT INTO journey_events (student_id, event_type, event_date, title, created_at) VALUES (?, ?, ?, ?, ?)")
      .run(HV, loai, ngay, ten ?? { pause: 'Tạm dừng học', finish: 'Kết thúc học', resume: 'Quay lại học' }[loai], `${ngay}T03:00:00.000Z`);
    xoaNho();
  };
  const gv = (lop: number, phan: string): number => mot(`SELECT user_id AS u FROM teacher_assignments WHERE class_id = ? AND status = 'active' AND ${phan === 'chung' ? 'is_core = 1' : `is_core = 0 AND skill = '${phan}'`}`, lop).u;
  const PHAN = ['chung', 'listening', 'reading', 'writing1', 'writing2', 'speaking'];
  const trang = (u = QL, lop = B, dot = DOT) => { xoaNho(); return bc.trangBaoCaoPh(loadPrincipal(u), lop, dot); };
  /** Người viết từng ô theo trang: phần → id. */
  const ai = (lop = B, hv = HV, dot = DOT): Record<string, string> => {
    const x = trang(QL, lop, dot), e = x.em.find((y: any) => y.id === hv);
    return Object.fromEntries(x.phan.map((p: any) => [p.khoa, e.nguoi[p.khoa] ? String(e.nguoi[p.khoa].id) : p.nguoi.map((g: any) => g.id).join()]));
  };
  const emO = (lop = B, dot = DOT) => trang(QL, lop, dot).em.find((e: any) => e.id === HV);
  const laCua = (o: Record<string, string>, lop: number, cau: string) => { for (const k of PHAN) assert(o[k] === String(gv(lop, k)), `${cau} · ${k}: ${o[k]} ≠ ${gv(lop, k)}`); };
  const viet = (u: number, phan: string, hv = HV) => ma(() => bc.luuBaoCaoPh(loadPrincipal(u), B, { dot: DOT, phan, studentId: hv, muc: {}, chu: 'Ghi thử' }));
  const dongCua = (u: number, f: object = {}) => { xoaNho(); return (mw.myWork(loadPrincipal(u), f).items as any[]).filter((x) => x.group === 'bao_cao_ph' && x.key.endsWith(DOT)); };
  const no = (u: number, lop: number) => { xoaNho(); return xb.nghiaVuBcPh([mot('SELECT branch_id AS b FROM classes WHERE id = ?', lop).b], NAY, '2026-12-01').filter((x: any) => x.classId === lop && x.dot === DOT && x.userId === u); };
  const doi = (lop: number, phan: string, hv: number | null, moi: number | null, nguoiCu: number | null = null) => { xoaNho(); return nv.doiNguoiViet(loadPrincipal(QL), lop, { dot: DOT, phan, studentId: hv, userId: moi, nguoiCu }) as { luot: number }; };
  let so = 0;
  const taiKhoan = (ten: string) => accounts.createAccount(P.admin, { email: `dot56.${ten}.${++so}${accounts.EMAIL_SUFFIX}`, password: `matkhau-dot56-${ten}`, fullName: `DOT56 ${ten.toUpperCase()} ${so}`, roles: [{ role: 'teacher', branches: ['MB'] }] }).userId as number;

  // ---------------------------------------------------------------- 1 · luật
  check('D56-1 · Lớp A ba tuần, lớp B hai tuần → mọi phần (cả Chung) về GV lớp A; HV khác và đầu cột của lớp B không đổi', thu(() => {
    const khac = mot("SELECT student_id AS id FROM enrollments WHERE class_id = ? AND status = 'active' AND student_id != ? ORDER BY student_id", B, HV).id as number;
    hoc([A, '2026-09-07', W[3]], [B, W[3], null]);
    laCua(ai(), A, 'HV đổi lớp'); laCua(ai(B, khac), B, 'HV khác');
    for (const p of trang().phan) assert(p.nguoi.map((g: any) => g.id).join() === String(gv(B, p.khoa)) && !p.doi, `đầu cột ${p.khoa}`);
  }));
  check('D56-2 · Bằng nhau hoặc lớp B nhiều hơn → GV lớp B; chuyển giữa tuần: tuần của lớp giữ thứ Hai', thu(() => {
    conn.prepare("UPDATE teacher_assignments SET effective_from = ? WHERE class_id = ? AND status = 'active'").run(W[1], A);   // tuần đầu lớp A chưa có GV: A hai tuần, B hai tuần
    hoc([A, '2026-09-07', W[3]], [B, W[3], null]);
    laCua(ai(), B, 'bằng nhau');
    hoc([A, '2026-09-07', W[2]], [B, W[2], null]); laCua(ai(), B, 'B ba tuần');
    conn.prepare("UPDATE teacher_assignments SET effective_from = '2026-06-01' WHERE class_id = ? AND status = 'active'").run(A);
    hoc([A, '2026-09-07', '2026-12-16'], [B, '2026-12-16', null]); laCua(ai(), A, 'thứ Tư tuần 3: tuần đó của lớp A');
  }));
  check('D56-2b · Kết thúc học rồi Học lại (ghi danh cũ không ghi ngày hết): lớp cũ chỉ tính tới ngày kết thúc; không có mốc kết thúc thì hết khi vào lớp sau', thu(() => {
    const cu = (sang: string) => { hoc([A, '2026-09-07', null], [B, sang, null]); conn.prepare("UPDATE enrollments SET status = 'completed' WHERE student_id = ? AND class_id = ?").run(HV, A); xoaNho(); };
    nghi(); cu(W[3]); laCua(ai(), A, 'không mốc: ba tuần ở A'); cu(W[2]); laCua(ai(), B, 'không mốc: ba tuần ở B');
    cu(W[3]); nghi(['finish', '2026-12-05'], ['resume', W[3], 'Học lại']); laCua(ai(), B, 'kết thúc sau một tuần');
    nghi(['finish', '2026-12-05'], ['resume', '2026-12-10', 'Học lại']); laCua(ai(), B, 'quay lại trước khi vào lớp sau: không tính cho lớp cũ');
    nghi(['finish', '2026-12-19'], ['resume', W[3], 'Học lại']); laCua(ai(), A, 'kết thúc sau ba tuần');
  }));
  check('D56-2c · Tuần Tạm dừng không tính là GV đã dạy: dừng rồi đổi lớp; dừng một phần thì bằng nhau, về GV mới; quay lại cùng lớp thì không đổi người; hoàn tác Kết thúc học thì như chưa dừng', thu(() => {
    hoc([A, '2026-09-07', '2026-12-17'], [B, '2026-12-17', null]); nghi(); laCua(ai(), A, 'không dừng: A ba tuần');
    nghi(['pause', '2026-11-14'], ['resume', W[2]]); laCua(ai(), B, 'dừng 14/11 tới 14/12: A một tuần');
    hoc([A, '2026-09-07', W[3]], [B, W[3], null]); nghi(['pause', '2026-12-13'], ['resume', W[3]]); laCua(ai(), B, 'A hai tuần, B hai tuần');
    nghi(['pause', '2026-12-08'], ['resume', '2026-12-10']); laCua(ai(), A, 'dừng trong tuần, không chạm thứ Hai');
    nghi(['pause', '2026-12-01'], ['finish', '2026-12-06'], ['resume', W[2], 'Học lại']); laCua(ai(), B, 'dừng rồi kết thúc');
    nghi(['finish', '2026-12-05'], ['resume', W[2], 'Hoàn tác Kết thúc học']); laCua(ai(), A, 'hoàn tác kết thúc');
    hoc([B, '2026-09-07', null]); nghi(['pause', '2026-12-01'], ['resume', W[2]]); laCua(ai(), B, 'quay lại cùng lớp');
  }));
  check('D56-3 · Hai lớp chung GV: tuần cộng theo người, không đổi người; chuyển lần hai trong tháng cộng đủ ba lớp; quay lại lớp cũ thì theo lớp đang học', thu(() => {
    const C = classId('MB FT 102') as number, D = classId('MB FT 103') as number;
    hoc([C, '2026-09-07', W[3]], [D, W[3], null]);
    assert(gv(C, 'reading') === gv(D, 'reading') && ai(D).reading === String(gv(D, 'reading')) && !trang(QL, D).em.find((e: any) => e.id === HV).nguoi.reading, 'cùng GV: không ghi tên riêng');
    assert(gv(C, 'writing2') !== gv(D, 'writing2') && ai(D).writing2 === String(gv(C, 'writing2')), 'phần khác GV thì vẫn theo tuần');
    setConfig('demo_date', '2026-12-29'); hoc([C, '2026-09-07', W[2]], [A, W[2], W[4]], [B, W[4], null]);
    const o = ai(); assert(o.writing1 === String(gv(A, 'writing1')) && gv(C, 'writing1') === gv(A, 'writing1'), 'GV dạy cả lớp 1 và 2: bốn tuần'); assert(o.chung === String(gv(A, 'chung')), 'Chung: 2, 2, 1 tuần → GVCN mới hơn trong hai người bằng nhau');
    hoc([B, '2026-09-07', W[1]], [A, W[1], W[2]], [B, W[2], null]); laCua(ai(), B, 'về lại lớp B');
  }));
  check('D56-4 · Lớp thường không có báo cáo tháng không tính: lên FT hai tuần → GV lớp FT; hoàn tác chuyển lớp → GV lớp cũ như trước', thu(() => {
    hoc([classId('MB FOU 12'), '2026-09-07', W[3]], [B, W[3], null]); laCua(ai(), B, 'từ lớp thường lên, hai tuần'); assert(!emO().bo, 'hai tuần thì phải viết');
    hoc([A, '2026-09-07', null]); laCua(ai(A), A, 'chưa chuyển');
    hoc([A, '2026-09-07', W[1]], [B, W[1], null]); laCua(ai(), B, 'đã chuyển');
    hoc([A, '2026-09-07', null]); laCua(ai(A), A, 'hoàn tác');
  }));
  check('D56-5 · GV lớp A đã nghỉ hoặc hết vai → GV lớp B; GV lớp A thôi dạy lớp nhưng còn làm việc → vẫn viết', thu(() => {
    const u = gv(A, 'listening'), v = gv(A, 'speaking');
    hoc([A, '2026-09-07', W[3]], [B, W[3], null]);
    conn.prepare("UPDATE teacher_assignments SET status = 'ended', effective_to = ? WHERE class_id = ? AND user_id IN (?, ?)").run(W[3], A, u, v);
    conn.prepare("UPDATE users SET status = 'inactive' WHERE id = ?").run(u);
    const o = ai(); assert(o.listening === String(gv(B, 'listening')) && o.speaking === String(v), JSON.stringify(o));
  }));
  check('D56-6 · Đợt tháng 11 đã qua hạn giữ người cũ; đợt tháng 12 qua hạn rồi vẫn theo luật mới', thu(() => {
    hoc([A, '2026-09-07', '2026-11-23'], [B, '2026-11-23', null]);
    laCua(ai(B, HV, 'thang:2026-11'), B, 'tháng 11');
    hoc([A, '2026-09-07', W[3]], [B, W[3], null]);
    setConfig('demo_date', '2027-01-06'); laCua(ai(), A, 'tháng 12 qua hạn');
    hoc([A, '2026-09-07', W[3]], [B, W[3], '2027-01-04'], [classId('MB FT 102'), '2027-01-04', null]);
    laCua(ai(), A, 'sang lớp thứ ba sau hạn: đợt 12 ở lớp B không đổi');
  }));

  check('D56-MOC · Mốc thật (N615): báo cáo tháng 12 đã quá hạn giữ người viết cũ ở trang, Công việc, sổ nghĩa vụ; từ tháng 1 theo GV dạy HV nhiều tuần; miễn báo cáo cho HV mới lên FT một tuần vẫn có ở tháng 12', thu(() => {
    assert(/MOC_BC_THEO_HV = \{ thang: '2027-01' \}/.test(fs.readFileSync('server/src/classes/baoCaoPh.ts', 'utf8')), 'mốc trong mã');
    const cu = bc.MOC_BC_THEO_HV.thang, T1 = 'thang:2027-01', w = ['2027-01-04', '2027-01-11', '2027-01-18', '2027-01-25'], a = gv(A, 'reading'), b = gv(B, 'reading');
    hoc([A, '2026-09-07', W[3]], [B, W[3], null]); const choA = dongCua(a).length, emB = dongCua(b).find((x) => x.classId === B)?.count ?? 0;
    try {
      bc.MOC_BC_THEO_HV.thang = '2027-01'; xoaNho();
      laCua(ai(), B, 'tháng 12'); assert((dongCua(b).find((x) => x.classId === B)?.count ?? 0) === emB + 1 && dongCua(a).length <= choA && !no(a, B).length, 'việc và sổ nghĩa vụ về GV lớp B');
      setConfig('demo_date', '2027-01-06'); laCua(ai(), B, 'tháng 12 qua hạn');
      setConfig('demo_date', w[3]); hoc([A, '2026-09-07', w[3]], [B, w[3], null]); laCua(ai(B, HV, T1), A, 'tháng 1');
      setConfig('demo_date', '2026-12-29'); hoc([classId('MB FOU 12'), '2026-09-07', W[4]], [B, W[4], null]); assert(emO().bo, 'mới lên FT một tuần, tháng 12');
    } finally { bc.MOC_BC_THEO_HV.thang = cu; xoaNho(); }
  }));

  // ---------------------------------------------------------------- 2 · đổi tay
  check('D56-7 · Head đổi riêng HV, đổi cả cột lớp B đều thắng luật; về mặc định thì trở lại GV lớp A; Hoàn tác đúng', thu(() => {
    const X = taiKhoan('rieng'), Y = taiKhoan('cot');
    hoc([A, '2026-09-07', W[3]], [B, W[3], null]);
    doi(B, 'reading', HV, X); assert(ai().reading === String(X), 'riêng HV');
    doi(B, 'listening', null, Y); assert(ai().listening === String(Y), 'cả cột lớp B');
    xoaNho(); assert(nv.chonNguoiViet(loadPrincipal(QL), B, DOT, 'reading', HV).macDinh.map((g: any) => g.id).join() === String(gv(A, 'reading')), 'mặc định = GV lớp A');
    doi(B, 'reading', HV, null, X); assert(ai().reading === String(gv(A, 'reading')), 'về mặc định');
    const r = doi(B, 'reading', HV, gv(B, 'reading')); assert(ai().reading === String(gv(B, 'reading')), 'giao lại cho GV lớp B');
    nv.doiNguoiViet(loadPrincipal(QL), B, { dot: DOT, hoanTac: r.luot }); xoaNho(); laCua({ ...ai(), listening: String(gv(A, 'listening')) }, A, 'Hoàn tác');
    doi(B, 'reading', HV, gv(A, 'reading')); assert(!mot("SELECT 1 AS c FROM bao_cao_ph_nguoi WHERE class_id = ? AND phan = 'reading'", B), 'chọn đúng người theo luật: không để dòng thừa');
  }));
  check('D56-8 · Đã đổi tay ở lớp A rồi sang lớp B: người được chọn riêng HV theo HV (kể cả cột lớp B đã đổi); đổi cả cột lớp A thì tuần ở A tính cho người đó; đổi ở lớp B thắng', thu(() => {
    const X = taiKhoan('theo'), Y = taiKhoan('cotb'), Z = taiKhoan('cota');
    hoc([A, '2026-09-07', null]);
    doi(A, 'reading', HV, X); doi(A, 'speaking', null, Z);
    hoc([A, '2026-09-07', W[1]], [B, W[1], null]);
    assert(ai().reading === String(X) && ai().speaking === String(gv(B, 'speaking')), `riêng HV đi theo dù A chỉ một tuần: ${JSON.stringify(ai())}`);
    doi(B, 'reading', null, Y); assert(ai().reading === String(X), 'cột lớp B đổi: HV giữ người riêng');
    assert(viet(X, 'reading') === 200 && viet(gv(B, 'reading'), 'reading') === 403, 'quyền viết theo người riêng');
    doi(B, 'reading', HV, Y); assert(ai().reading === String(Y), 'đổi riêng ở lớp B thắng');
    hoc([A, '2026-09-07', W[3]], [B, W[3], null]); assert(ai().speaking === String(Z), 'cột S lớp A đã giao người khác');
  }));

  // ---------------------------------------------------------------- 3 · việc, quyền, các màn khác
  check('D56-9 · GV lớp A: có việc ở Công việc, viết đúng HV và phần của mình, không thấy HV khác của lớp B; GV lớp B thôi viết ô đó; người lạ 403', thu(() => {
    hoc([A, '2026-09-07', W[3]], [B, W[3], null]);
    const a = gv(A, 'reading'), b = gv(B, 'reading'), khac = mot("SELECT student_id AS id FROM enrollments WHERE class_id = ? AND status = 'active' AND student_id != ? ORDER BY student_id", B, HV).id as number;
    const d = dongCua(a).filter((x) => x.classId === B);
    assert(d.length === 1 && d[0].key === `bc-ph:${a}:${B}:${DOT}` && d[0].count === 1 && d[0].mine, JSON.stringify(d));
    const x = trang(a); assert(x.em.map((e: any) => e.id).join() === String(HV), `trang lộ HV khác: ${x.em.map((e: any) => e.id)}`);
    assert(x.dsDot.map((y: any) => y.ma).join() === DOT, 'chỉ đợt của mình');
    const cua = PHAN.filter((k) => gv(A, k) === a);
    assert(x.phan.filter((y: any) => y.cuaToi).map((y: any) => y.khoa).sort().join() === [...cua].sort().join(), 'phần của mình');
    const la = PHAN.find((k) => !cua.includes(k))!;
    xoaNho(); assert(bc.phanBaoCaoPh(loadPrincipal(a), B, DOT, 'reading').em.map((e: any) => `${e.id}:${e.viet}`).join() === `${HV}:true`, 'panel một HV');
    assert(ma(() => bc.phanBaoCaoPh(loadPrincipal(a), B, DOT, la)) === 403 && viet(a, la) === 403 && viet(a, 'reading', khac) === 403, 'phần / HV không phải của mình');
    assert(ma(() => bc.lichSuBaoCaoPh(loadPrincipal(a), B, DOT, 'reading', khac)) === 403 && ma(() => bc.lichSuBaoCaoPh(loadPrincipal(a), B, DOT, 'reading', HV)) === 200, 'lịch sử');
    xoaNho(); assert(cdg.chuDaGhiLop(loadPrincipal(a), B, { dot: DOT }).em.every((e: any) => e.id === HV), 'Bạn đã ghi lộ HV khác');
    assert(ma(() => bc.trangBaoCaoPh(loadPrincipal(a), B, 'thang:2026-11')) === 403 && ma(() => bc.trangBaoCaoPh(loadPrincipal(taiKhoan('la')), B, DOT)) === 403, 'đợt khác, người lạ');
    assert(viet(b, 'reading') === 403 && viet(b, 'reading', khac) === 200 && viet(QL, 'reading') === 200 && viet(a, 'reading') === 200, 'GV lớp B, Head, GV lớp A');
    xoaNho(); assert(moViecTheoKhoa(loadPrincipal(a), d[0].key).mine, 'mở việc');
  }));
  /** HV người `u` đọc được ở lớp B qua trang và panel một phần (403 = không ai). */
  const docDuoc = (u: number, phan: string): number[] => {
    const lay = (fn: () => any) => { xoaNho(); try { return fn().em.map((e: any) => e.id); } catch (e: any) { if (e?.status === 403) return []; throw e; } };
    return [...new Set<number>([...lay(() => bc.trangBaoCaoPh(loadPrincipal(u), B, DOT)), ...lay(() => bc.phanBaoCaoPh(loadPrincipal(u), B, DOT, phan))])];
  };
  const emKhac = () => mot("SELECT student_id AS id FROM enrollments WHERE class_id = ? AND status = 'active' AND student_id != ? ORDER BY student_id", B, HV).id as number;
  const lichSu = (u: number, hv: number) => ma(() => bc.lichSuBaoCaoPh(loadPrincipal(u), B, DOT, 'reading', hv));
  check('D56-9b · Head giao ô của HV (hoặc cả cột) cho người khác: GV lớp A chỉ còn đọc đúng HV đó, không đọc cả lớp B; hoàn tác chuyển lớp thì hết', thu(() => {
    const a = gv(A, 'reading'), b = gv(B, 'reading');
    for (const hv of [HV, null]) {
      hoc([A, '2026-09-07', W[3]], [B, W[3], null]);
      doi(B, 'reading', hv, hv ? b : taiKhoan('cotmoi'));
      assert(docDuoc(a, 'reading').join() === String(HV) && lichSu(a, HV) === 200 && lichSu(a, emKhac()) === 403 && viet(a, 'reading') === 403, `đổi ${hv ? 'riêng HV' : 'cả cột'}: ${docDuoc(a, 'reading')}`);
      if (hv) { doi(B, 'reading', HV, null, b); doi(B, 'reading', HV, b); assert(docDuoc(a, 'reading').join() === String(HV), 'đổi đi đổi lại'); }
      hoc([A, '2026-09-07', null]); assert(!docDuoc(a, 'reading').length && lichSu(a, emKhac()) === 403, `hoàn tác chuyển lớp: ${docDuoc(a, 'reading')}`);
    }
  }));
  check('D56-9c · Người theo dõi việc của GV lớp A chỉ đọc đúng HV của việc đó; theo dõi việc của GV cả cột vẫn đọc cả phần', thu(() => {
    hoc([A, '2026-09-07', W[3]], [B, W[3], null]);
    const a = gv(A, 'reading'), b = gv(B, 'reading'), f = taiKhoan('theodoi'), f2 = taiKhoan('theodoib');
    xoaNho(); td.themTheoDoiViec(loadPrincipal(a), 'bc_ph', `bc-ph:${a}:${B}:${DOT}`, { userIds: [f] });
    assert(docDuoc(f, 'reading').join() === String(HV) && lichSu(f, HV) === 200 && lichSu(f, emKhac()) === 403, `người theo dõi: ${docDuoc(f, 'reading')}`);
    const { luot } = doi(B, 'reading', HV, b); for (const k of PHAN.filter((x) => gv(A, x) === a && x !== 'reading')) doi(B, k, HV, b);
    assert(!docDuoc(f, 'reading').length && lichSu(f, emKhac()) === 403, `đã giao ô cho GV lớp B: ${docDuoc(f, 'reading')}`);
    nv.doiNguoiViet(loadPrincipal(QL), B, { dot: DOT, hoanTac: luot }); assert(docDuoc(f, 'reading').join() === String(HV), 'Hoàn tác: theo dõi lại đúng HV'); doi(B, 'reading', HV, taiKhoan('ngoai')); assert([String(HV), ''].includes(docDuoc(f, 'reading').join()) && lichSu(f, emKhac()) === 403, `giao người ngoài lớp: ${docDuoc(f, 'reading')}`); doi(B, 'reading', HV, null, mot("SELECT user_id AS u FROM bao_cao_ph_nguoi WHERE class_id = ? AND phan = 'reading' AND student_id = ?", B, HV).u);
    xoaNho(); td.themTheoDoiViec(loadPrincipal(b), 'bc_ph', `bc-ph:${b}:${B}:${DOT}`, { userIds: [f2] });
    assert(docDuoc(f2, 'reading').length > 1 && lichSu(f2, emKhac()) === 200, 'theo dõi GV lớp B');
  }));
  check('D56-9d · GV lớp A được giao thêm phần khác ở lớp B: phần của HV đổi lớp vẫn chỉ đọc đúng HV đó (panel, lịch sử, Bạn đã ghi)', thu(() => {
    hoc([A, '2026-09-07', W[3]], [B, W[3], null]);
    const a = gv(A, 'reading'), khac = emKhac(), phu = PHAN.find((k) => k !== 'chung' && gv(A, k) !== a)!;
    doi(B, phu, khac, a);
    const sc = mot("SELECT s.id AS id FROM assessment_scores s JOIN assessment_attempts t ON t.id = s.attempt_id WHERE t.student_id = ? AND s.skill = 'reading' AND t.status != 'cancelled' LIMIT 1", khac);
    assert(sc, 'dữ liệu mẫu: HV khác có điểm Reading'); conn.prepare("UPDATE assessment_scores SET comment = 'Lời riêng', nhap_dau_ngay = '2026-12-10' WHERE id = ?").run(sc.id);
    xoaNho(); assert(bc.phanBaoCaoPh(loadPrincipal(a), B, DOT, 'reading').em.map((e: any) => e.id).join() === String(HV) && lichSu(a, khac) === 403, 'panel, lịch sử');
    const ghi = (u: number) => { xoaNho(); return cdg.chuDaGhiLop(loadPrincipal(u), B, { dot: DOT }).em.find((e: any) => e.id === khac); };
    assert(ghi(QL)?.kyNang.reading?.length, 'Head đọc được'); assert(!ghi(a)?.kyNang.reading && !ghi(a)?.diem?.reading, `Bạn đã ghi: ${JSON.stringify(ghi(a))}`);
  }));
  check('D56-10 · Mọi nơi cùng người: Công việc, sổ nghĩa vụ, Theo dõi, "Tất cả" của Head, tên GV in trên báo cáo; GV lớp B không còn đếm HV đó', thu(() => {
    hoc([A, '2026-09-07', W[3]], [B, W[3], null]);
    const a = gv(A, 'speaking'), b = gv(B, 'speaking'), n = trang().em.filter((e: any) => !e.bo).length;
    assert(no(a, B).length === 1 && !no(a, B)[0].xong && dongCua(b).find((x) => x.classId === B)!.count === n - 1, `GV lớp B: ${dongCua(b).find((x) => x.classId === B)?.count} / ${n}`);
    assert(dongCua(QL, { nguoi: 'tat-ca' }).some((x) => x.key === `bc-ph:${a}:${B}:${DOT}`), 'Head: Tất cả');
    const d = tdBc.dongTheoDoiBcPh([1], NAY).find((x: any) => x.lop.some((l: any) => l.id === B && l.dot?.ma === DOT)), ten = mot('SELECT full_name AS t FROM users WHERE id = ?', a).t;
    xoaNho(); assert(tdBc.panelDotBc(loadPrincipal(QL), d.key).lop.find((l: any) => l.id === B).thieu.find((x: any) => x.khoa === 'speaking').ai.includes(ten), 'Theo dõi');
    xoaNho(); const f = JSON.stringify(xb.xuatLopBaoCaoPh(loadPrincipal(QL), B, DOT, HV));
    assert(f.includes(ten) && !f.includes(mot('SELECT full_name AS t FROM users WHERE id = ?', b).t), 'tên GV in trên báo cáo');
    doi(B, 'speaking', HV, taiKhoan('thay')); xoaNho(); assert(JSON.stringify(xb.xuatLopBaoCaoPh(loadPrincipal(QL), B, DOT, HV)) === f, 'người đổi tay không in, như Đợt 32b');
  }));
  check('D56-11 · GV lớp B đã viết dở rồi luật chuyển người: chữ giữ nguyên, GV lớp A sửa tiếp; đã viết đủ thì không mở lại việc cho ai', thu(() => {
    hoc([A, '2026-09-07', null]);
    const a = gv(A, 'reading'), dem = () => dongCua(a).filter((x) => x.classId === B).length;
    for (const k of PHAN) conn.prepare("INSERT INTO bao_cao_ph (class_id, dot, student_id, phan, chu, du, sua_boi, sua_luc) VALUES (?, ?, ?, ?, 'Chữ cũ', 1, ?, '2026-12-21T03:00:00.000Z')").run(A, DOT, HV, k, gv(A, k));
    hoc([A, '2026-09-07', W[3]], [B, W[3], null]);
    assert(dem() === 0 && no(a, B)[0].xong, 'đã đủ: không việc');
    conn.prepare("UPDATE bao_cao_ph SET du = 0 WHERE student_id = ? AND phan = 'reading'").run(HV);
    assert(dem() === 1, 'còn dở: GV lớp A'); xoaNho();
    assert(bc.phanBaoCaoPh(loadPrincipal(a), B, DOT, 'reading').em[0].banGhi.chu === 'Chữ cũ', 'chữ giữ nguyên');
    hoc([A, '2026-09-07', W[1]], [B, W[1], null]);
    assert(dem() === 0 && dongCua(gv(B, 'reading')).some((x) => x.classId === B), 'chuyển sớm hơn: GV lớp B viết tiếp');
  }));
  check('D56-12 · Tốc độ: tab Báo cáo và Công việc của GV thêm tối đa một câu, không theo số HV đổi lớp', thu(() => {
    const dem = (fn: () => unknown) => { xoaNho(); return chayTrongRequest('GET', () => { const c0 = soCauSql(); fn(); return soCauSql() - c0; }) as number; };
    const p = loadPrincipal(gv(A, 'reading')), ql = loadPrincipal(QL), do1 = () => [dem(() => bc.trangBaoCaoPh(ql, B, DOT)), dem(() => mw.myWork(p, {}))];
    hoc([B, '2026-09-07', null]); do1(); const truoc = do1();   // lượt đầu gồm quét nền
    hoc([A, '2026-09-07', W[3]], [B, W[3], null]);
    const mot1 = do1();
    for (const r of tat("SELECT id, student_id AS hv FROM enrollments WHERE class_id = ? AND status = 'active' AND student_id != ?", B, HV)) {
      conn.prepare('UPDATE enrollments SET started_at = ? WHERE id = ?').run(W[3], r.id);
      conn.prepare("INSERT INTO enrollments (student_id, class_id, status, started_at, ended_at, created_at) VALUES (?, ?, 'transferred', '2026-09-07', ?, '2026-09-07T00:00:00.000Z')").run(r.hv, A, W[3]);
    }
    const nhieu = do1();
    console.log(`    đo tab Báo cáo · Công việc GV (câu): không ai đổi lớp ${truoc} · một HV ${mot1} · cả lớp ${nhieu}`);
    assert(nhieu.every((x, i) => x <= mot1[i]) && mot1[0] <= truoc[0], JSON.stringify([truoc, mot1, nhieu]));
  }));

  check('D56-18 · Đổi người ở DÒNG VIỆC của GV lớp B: chỉ các ô GV đó giữ đổi, HV của GV lớp A giữ nguyên; Hoàn tác, Về mặc định trả đúng; đổi ở đầu cột thì cả cột', thu(() => {
    hoc([A, '2026-09-07', W[3]], [B, W[3], null]);
    const b = gv(B, 'reading'), X = taiKhoan('dong'), khac = emKhac(), cua = PHAN.filter((k) => gv(B, k) === b), bang = () => tat('SELECT 1 AS c FROM bao_cao_ph_nguoi WHERE class_id = ?', B).length;
    const giao = (u: number, moi: number | null, cu: number | null, o: object = {}) => { xoaNho(); return ghiDe.doiGhiDe(loadPrincipal(QL), 'bc_ph', { khoa: `bc-ph:${u}:${B}:${DOT}`, userId: moi, phuTrachCu: cu, ...o }); };
    const dung = (cau: string) => { const hv = ai(), k2 = ai(B, khac); for (const k of cua) assert(hv[k] === String(gv(A, k)) && k2[k] === String(X), `${cau} · ${k}: ${hv[k]} / ${k2[k]}`); };
    const r = giao(b, X, null); dung('giao dòng'); assert(trang().phan.filter((p: any) => cua.includes(p.khoa)).every((p: any) => p.nguoi[0].id === X), 'đầu cột');
    giao(X, null, null, { hoanTac: true, luot: r.luot }); laCua(ai(), A, 'Hoàn tác'); laCua(ai(B, khac), B, 'Hoàn tác, HV khác'); assert(!bang(), 'Hoàn tác không để dòng thừa');
    giao(b, X, null); giao(X, null, X); laCua(ai(), A, 'Về mặc định'); laCua(ai(B, khac), B, 'Về mặc định, HV khác'); assert(!bang(), 'Về mặc định không để dòng thừa');
    doi(B, 'reading', null, X); assert(ai().reading === String(X), 'đầu cột: cả cột');
    giao(gv(A, 'speaking'), X, null); assert(ai().speaking === String(X) && ai(B, khac).speaking === String(gv(B, 'speaking')), 'dòng việc của GV lớp A: chỉ HV đó');
  }));
  check('D56-19 · Tên in trên báo cáo không theo người đổi tay ở cột lớp cũ', thu(() => {
    hoc([A, '2026-09-07', null]); const Z = taiKhoan('cotcu'), ten = (u: number) => mot('SELECT full_name AS t FROM users WHERE id = ?', u).t;
    doi(A, 'speaking', null, Z); hoc([A, '2026-09-07', W[3]], [B, W[3], null]); assert(ai().speaking === String(Z), 'người viết: người được đổi');
    xoaNho(); const f = JSON.stringify(xb.xuatLopBaoCaoPh(loadPrincipal(QL), B, DOT, HV)); assert(!f.includes(ten(Z)) && f.includes(ten(gv(A, 'speaking'))), 'in tên theo luật');
  }));
  check('D56-20 · HV từ PET sang FT: không sinh phần FT không có, GV chỉ dạy phần đó không mở được lớp FT', thu(() => {
    const P1 = classId('MB PET 01'), w = taiKhoan('viet'); conn.prepare("UPDATE teacher_assignments SET user_id = ? WHERE class_id = ? AND skill = 'writing'").run(w, P1);
    hoc([P1, '2026-09-07', W[3]], [B, W[3], null]);
    const lop = bc.docLop(B), d = bc.dotCuaLop(lop, NAY).ds.find((x: any) => x.ma === DOT), n = bc.nguoiVietDot(B, d, NAY);
    assert(n.rieng.length && n.rieng.every((x: any) => PHAN.includes(x.phan)), n.rieng.map((x: any) => x.phan).join());
    assert(!docDuoc(w, 'reading').length && !dongCua(w).some((x) => x.classId === B), 'GV Writing của PET'); assert(ai().reading === String(gv(P1, 'reading')), 'Reading về GV PET');
  }));
  check('D56-21 · Chuyển hai lần trong một ngày: tab và Công việc ra cùng một người', thu(() => {
    const C = classId('MB FT 102') as number;
    hoc([C, W[3], W[3]], [A, '2026-09-07', W[3]], [B, W[3], null]); laCua(ai(), A, 'tab');
    for (const k of PHAN) assert(dongCua(gv(A, k)).some((x) => x.classId === B && x.count === 1), `Công việc ${k}`);
    hoc([B, W[3], null], [C, W[3], null]); const c = ai(C), dong = dongCua(gv(C, 'reading')).find((x) => x.classId === C); assert(c.reading === String(gv(C, 'reading')) && dong, 'cùng ngày: lớp ghi sau');
  }));
  check('D56-22 · Dòng Công việc của GV lớp A: một HV thì tên HV, nhiều thì đủ tên; GV cả cột không có', thu(() => {
    hoc([A, '2026-09-07', W[3]], [B, W[3], null]); const a = gv(A, 'reading'), dong = () => dongCua(a).find((x) => x.classId === B), ten = mot('SELECT full_name AS t FROM students WHERE id = ?', HV).t;
    assert(dong().tenHv?.join() === ten && dong().count === 1, JSON.stringify(dong().tenHv)); assert(!dongCua(gv(B, 'reading')).find((x) => x.classId === B).tenHv, 'GV lớp B: cả lớp');
    const k = emKhac(); conn.prepare('UPDATE enrollments SET started_at = ? WHERE student_id = ? AND class_id = ?').run(W[3], k, B);
    conn.prepare("INSERT INTO enrollments (student_id, class_id, status, started_at, ended_at, created_at) VALUES (?, ?, 'transferred', '2026-09-07', ?, '2026-09-07T00:00:00.000Z')").run(k, A, W[3]);
    assert(dong().tenHv.length === 2 && dong().count === 2, 'hai HV');
  }));

  // ---------------------------------------------------------------- 4 · N531: mới lên FT một tuần thì không cần báo cáo tháng
  const FOU = classId('MB FOU 12') as number, boEm = (o: object = {}, u = QL) => { xoaNho(); return bc.boEmBaoCaoPh(loadPrincipal(u), B, { dot: DOT, studentIds: [HV], ...o }); };
  const vaoFt = (tu: string) => { setConfig('demo_date', '2026-12-29'); hoc([FOU, '2026-09-07', tu], [B, tu, null]); };
  const dem = (u: number) => dongCua(u).find((x) => x.classId === B)?.count ?? 0;
  check('D56-13 · Lớp thường ba, bốn tuần rồi lên FT tuần cuối: "Không báo cáo" — không ở panel, không việc, không thiếu, không trong bản xuất; báo cáo lớp thường vẫn GV cũ viết', thu(() => {
    vaoFt(W[4]);
    const b = gv(B, 'reading'), x = trang(), con = x.em.filter((e: any) => !e.bo).length, ten = mot('SELECT full_name AS t FROM students WHERE id = ?', HV).t;
    assert(emO().bo && x.em.filter((e: any) => e.bo).length === 1, 'chỉ HV mới lên FT'); xoaNho();
    assert(!bc.phanBaoCaoPh(loadPrincipal(b), B, DOT, 'reading').em.some((e: any) => e.id === HV) && dem(b) === con, `việc GV: ${dem(b)} / ${con}`);
    xoaNho(); assert(!JSON.stringify(xb.xuatLopBaoCaoPh(loadPrincipal(QL), B, DOT)).includes(ten), 'bản xuất');
    for (const e of x.em) if (e.id !== HV) for (const k of PHAN) conn.prepare("INSERT OR REPLACE INTO bao_cao_ph (class_id, dot, student_id, phan, chu, du, sua_boi, sua_luc) VALUES (?, ?, ?, ?, 'Xong', 1, ?, '2026-12-21T03:00:00.000Z')").run(B, DOT, e.id, k, b);
    setConfig(KHOA_MOC_BC_PH_VIEC_GV, '2026-12-28'); xoaNho(); assert(bc.lopDuBaoCaoPh([B], '2026-12-29').has(B) && dem(b) === 0, 'lớp đủ, không việc');
    setConfig('demo_date', '2027-01-06'); xoaNho(); assert(bc.lopDuBaoCaoPh([B], '2027-01-06').has(B) && no(b, B).every((y: any) => y.xong), 'qua hạn: không trễ');
    const ft = `${W[4]}>`; assert(bc.emTrongDot({ tu: '2026-09-07', den: W[4], bai: 'final', ft }, { loai: 'final', ma: 'final:2026-12-21', mo: W[3], han: '2026-12-31' }, '2026-12-29'), 'Final lớp thường giữ');
  }));
  check('D56-14 · Từ hai tuần FT thì viết; vào giữa tuần đếm theo thứ Hai; chuyển giữa hai lớp FT thì cộng tuần; HV FT cũ quay lại không được miễn', thu(() => {
    vaoFt(W[3]); assert(!emO().bo, 'hai tuần'); vaoFt('2026-12-23'); assert(emO().bo, 'thứ Tư tuần 4: chỉ còn tuần cuối');
    hoc([A, '2026-09-07', W[4]], [B, W[4], null]); assert(!emO().bo, 'FT A rồi FT B'); laCua(ai(), A, 'GV lớp A viết');
    hoc([FOU, '2026-09-07', W[3]], [A, W[3], W[4]], [B, W[4], null]); assert(!emO().bo, 'một tuần ở A, một tuần ở B');
    hoc([A, '2026-09-07', '2026-11-23'], [FOU, '2026-11-23', W[4]], [B, W[4], null]); assert(!emO().bo, 'từng học FT');
    const P1 = classId('MB PET 01'); hoc([P1, '2026-09-07', W[4]], [B, W[4], null]); assert(!emO().bo && ai().reading === String(gv(P1, 'reading')), 'PET liên tục bốn tuần rồi FT: vẫn viết, GV PET');
    hoc([P1, W[3], W[4]], [B, W[4], null]); assert(!emO().bo, 'PET một tuần, FT một tuần: hai tuần');
    hoc([B, W[3], null]); nghi(['pause', '2026-12-24'], ['resume', '2026-12-29']); assert(emO().bo, 'FT hai tuần nhưng dừng một: còn một tuần'); nghi();
  }));
  check('D56-15 · Khôi phục thắng luật tự động; Hoàn tác trả đúng; Head bỏ tay rồi Hoàn tác cũng đúng; GV không Khôi phục được', thu(() => {
    vaoFt(W[4]); const b = gv(B, 'reading'), n = dem(b), dong = () => tat('SELECT 1 AS c FROM bao_cao_ph_bo_em WHERE student_id = ?', HV).length;
    assert(ma(() => boEm({ khoiPhuc: true }, b)) === 403, 'GV'); assert(boEm({ khoiPhuc: true }).truoc[HV] === 'tu_dong' && !emO().bo && dem(b) === n + 1, 'Khôi phục: phải viết');
    assert(!boEm({ khoiPhuc: true }).doi.length && !emO().bo, 'bấm lại không đổi');
    boEm({ veLuat: true }); assert(emO().bo && !emO().bo.luc && !dong() && dem(b) === n, 'Hoàn tác: về luật tự động'); assert(ma(() => boEm({ veLuat: true }, b)) === 403, 'GV');
    boEm({ khoiPhuc: true }); const r = boEm(); assert(r.truoc[HV] === null && emO().bo.luc && viet(b, 'reading') === 200 && emO().bo, 'Head bỏ lại: thắng cả khi panel đang mở lưu chữ'); boEm({ khoiPhuc: true }); assert(!emO().bo, 'Hoàn tác lần bỏ');
    boEm({ phan: ['writing2'] }); assert(!emO().bo && emO().khong.writing2 === 'bo', 'bỏ riêng một kỹ năng'); boEm({ khoiPhuc: true }); assert(!emO().bo && !emO().khong.writing2, 'Khôi phục lại');
  }));
  check('D56-16 · Ô đã có chữ thì HV vẫn hiện như thường, chữ giữ nguyên; dòng rỗng không tính; Head bỏ tay vẫn thắng', thu(() => {
    vaoFt(W[4]); const b = gv(B, 'reading');
    conn.prepare("INSERT INTO bao_cao_ph (class_id, dot, student_id, phan, muc, chu, du, sua_boi, sua_luc) VALUES (?, ?, ?, 'reading', '{}', '', 0, ?, '2026-12-28T03:00:00.000Z')").run(B, DOT, HV, b);
    assert(emO().bo, 'dòng rỗng'); assert(viet(b, 'reading') === 409 || viet(b, 'reading') === 200, 'GV đang gõ vẫn lưu được');
    assert(!emO().bo, 'đã có chữ'); xoaNho(); assert(bc.phanBaoCaoPh(loadPrincipal(b), B, DOT, 'reading').em.find((e: any) => e.id === HV).banGhi.chu === 'Ghi thử', 'chữ còn');
    boEm(); assert(emO().bo?.ten, 'Head bỏ tay'); boEm({ khoiPhuc: true }); assert(!emO().bo, 'Khôi phục');
    conn.prepare('DELETE FROM bao_cao_ph WHERE student_id = ?').run(HV); assert(!emO().bo, 'xoá chữ sau khi Khôi phục: vẫn phải viết');
  }));
  check('D56-17 · Đợt tháng 11 đã qua hạn giữ nguyên dù chỉ một tuần FT', thu(() => {
    hoc([FOU, '2026-09-07', '2026-11-23'], [B, '2026-11-23', null]); assert(!emO(B, 'thang:2026-11').bo && !emO().bo, 'tháng 11, tháng 12');
  }));
}
