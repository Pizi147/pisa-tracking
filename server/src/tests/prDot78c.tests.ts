/** PHÉP KIỂM ĐỢT 78c: N593 (điểm đầu vào Fast Track chỉ có vài kỹ năng thì hiện Overall tạm; chỉ để xem, mỗi ca cuộn lại) · N594 (điểm lớp thường mức giữa chữ thường). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { moDomGia } from './domGia.ts';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');

export async function runPrDot78cTests(t: any) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays, classId } = t;
  console.log('\nĐợt 78c · N593: Overall đầu vào tạm');
  const d: any = await import('../../../shared/domain/index.ts');
  const intake: any = await import('../classes/intake.ts'), att: any = await import('../fasttrack/attempts.ts'), week: any = await import('../platform/week.ts');
  const cls: any = await import('../classes/classes.ts'), hvl: any = await import('../classes/hocVienLop.ts'), profile: any = await import('../students/profile.ts');
  const tk: any = await import('../loTrinh/tongKet.ts'), banChup: any = await import('../loTrinh/banChup.ts');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts'), { tx }: any = await import('../db.ts');
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)}, cần ${JSON.stringify(b)}`);
  const HEAD = P.mbManager, FT = classId('MB FT 101'), T2 = week.mondayOf(TODAY) as string;
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any, chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const lam = <T>(fn: () => T): T => { xoaNho(); try { return fn(); } finally { xoaNho(); } };
  const TRA_LAI = new Error('trả lại');
  const thu = (fn: () => void) => () => { try { tx(() => { fn(); throw TRA_LAI; }); } catch (e) { if (e !== TRA_LAI) throw e; } finally { xoaNho(); } };
  const COT = ['listening', 'reading', 'writing', 'writing1', 'writing2', 'speaking', 'score'] as const;
  type Dv = Partial<Record<(typeof COT)[number], number>>;
  const dat = (cy: number, x: Dv) => { chay(`UPDATE learning_cycles SET ${COT.map((c) => `baseline_${c} = ?`).join(', ')}, baseline_source = 'external' WHERE id = ?`, ...COT.map((c) => x[c] ?? null), cy); };
  let so = 0;
  const hvFt = () => {
    so += 1;
    const sid = lam(() => intake.commitIntake(P.admin, { classId: FT, rows: [{ fullName: `Thu D78c ${so}`, target: 6.5, dob: '2010-01-01', email: `dot78c.${so}@thu.vn` }], idempotencyKey: `dot78c-${so}` })).studentIds[0] as number;
    return { sid, cy: one(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid).id as number };
  };
  /** [Danh sách, Hồ sơ lớp, Hồ sơ HV]: mỗi nơi "số · đủ". Hồ sơ lớp, Hồ sơ HV: đúng dữ liệu máy chủ gửi, qua hàm web dùng. */
  const baNoi = (sid: number) => {
    const ds = lam(() => hvl.danhSachHocVienLop(HEAD, {})).hocVien.find((x: any) => x.id === sid);
    const lop = d.dauVaoXem(lam(() => cls.classRoster(HEAD, FT)).find((x: any) => x.id === sid).dauVao), hs = d.dauVaoXem(lam(() => profile.studentProfile(HEAD, sid)).cycle.baseline?.dauVao);
    return [[ds.dauVao, ds.dauVaoDu ?? null], ...[lop, hs].map((x) => [x.v, x.du ?? null])];
  };
  const ba = (v: number | null, du: string | null) => [[v, du], [v, du], [v, du]];

  check('78c-1 · N593: chỉ L, R · một kỹ năng · đủ bốn · thiếu nhưng có Overall nhập tay · chưa có gì: Danh sách, Hồ sơ lớp, Hồ sơ HV cùng số; không ghi vào Overall đã lưu', thu(() => {
    const h = hvFt();
    for (const [x, v, du, ten] of [
      [{ listening: 5, reading: 5.5 }, 5.5, '2/4', 'chỉ L, R'], [{ listening: 5 }, 5, '1/4', 'một kỹ năng'], [{ listening: 5, writing1: 6 }, 5, '1/4', 'W1 một mình chưa thành W'],
      [{ listening: 5, reading: 5, writing: 5, speaking: 6, score: 5.5 }, 5.5, null, 'đủ bốn'], [{ listening: 5, reading: 5, score: 6 }, 6, null, 'có Overall nhập tay'], [{}, null, null, 'chưa có gì'],
    ] as [Dv, number | null, string | null, string][]) {
      dat(h.cy, x);
      bang(baNoi(h.sid), ba(v, du), ten);
      bang(one('SELECT baseline_score AS s FROM learning_cycles WHERE id = ?', h.cy).s, x.score ?? null, `${ten}: Overall đã lưu`);
    }
  }));

  check('78c-2 · N593: MT0 có điểm thì MT0 thắng, kèm nhãn MT0', thu(() => {
    const h = hvFt();
    dat(h.cy, { listening: 5, reading: 5.5 });
    const mt0 = lam(() => att.createAttempt(HEAD, { studentId: h.sid, cycleId: h.cy, attemptNo: 0, periodId: week.ensurePeriod(T2).id })).id as number;
    for (const k of ['listening', 'reading', 'writing1', 'writing2']) lam(() => att.saveScore(HEAD, mt0, k, { band: 4 }, TODAY));
    bang(baNoi(h.sid), ba(4, '3/4'), 'MT0 thiếu Speaking');
    assert(lam(() => hvl.danhSachHocVienLop(HEAD, {})).hocVien.find((x: any) => x.id === h.sid).dauVaoMt0, 'nhãn MT0');
  }));

  check('78c-6 · N593: bảng Tổng kết lớp hiện Overall đầu vào tạm cùng số với Tổng kết HV; số đã lưu, thứ tự và dải số không đổi; Overall nhập tay, lớp thường không có số tạm', thu(() => {
    const b = one(`SELECT b.id, b.cycle_id AS cy, b.student_id AS sid, l.class_id AS lop FROM ban_chup_lo_trinh b JOIN ban_chup_luot l ON l.ban_chup_id = b.id JOIN classes c ON c.id = l.class_id
      WHERE b.route IS NOT NULL AND c.is_fast_track = 1 AND b.lan = (SELECT MAX(x.lan) FROM ban_chup_lo_trinh x WHERE x.cycle_id = b.cycle_id) ORDER BY b.id LIMIT 1`) ?? (() => {
      const a = one(`SELECT a.cycle_id AS cy, a.student_id AS sid, a.class_id AS lop FROM assessment_attempts a JOIN learning_cycles y ON y.id = a.cycle_id JOIN classes c ON c.id = a.class_id
        WHERE y.status = 'active' AND y.route IS NOT NULL AND c.is_fast_track = 1 AND a.status = 'done' ORDER BY a.id LIMIT 1`);
      lam(() => banChup.ghiBanChup(conn, [a.cy], { lyDo: 'chuyen_lop', ngay: TODAY }));
      return { ...a, id: one('SELECT id FROM ban_chup_lo_trinh WHERE cycle_id = ? ORDER BY lan DESC LIMIT 1', a.cy).id };
    })();
    chay(`UPDATE classes SET status = 'finished' WHERE id = ?`, b.lop);
    const luu = (x: Record<string, number>) => { const c = ['dau_vao', 'dau_vao_l', 'dau_vao_r', 'dau_vao_w', 'dau_vao_s', 'dau_vao_w1', 'dau_vao_w2']; chay(`UPDATE ban_chup_lo_trinh SET ${c.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`, ...c.map((k) => x[k] ?? null), b.id); };
    const doc = () => { const r = lam(() => tk.tongKetLop(P.admin, b.lop)), d_ = r.dong.find((x: any) => x.studentId === b.sid); return { r, d: d_ }; };
    const hv = () => { const r = lam(() => tk.tongKetLoTrinh(P.admin, b.cy)), k = r.dauVaoKn; return d.dauVaoXem({ overall: r.dauVao, listening: k.l, reading: k.r, writing: k.w, speaking: k.s, writing1: k.w1, writing2: k.w2 }); };
    const khung = (r: any) => JSON.stringify([r.dai, r.dong.map((x: any) => { const { dauVaoTam: _, ...con } = x; return con; })]);
    luu({}); const rong = doc();
    bang([rong.d.dauVao, rong.d.dauVaoTam ?? null], [null, null], 'chưa có gì');
    luu({ dau_vao_l: 5, dau_vao_r: 5.5 }); const tam = doc();
    bang([tam.d.dauVao, tam.d.dauVaoTam, hv()], [null, { v: 5.5, du: '2/4' }, { v: 5.5, du: '2/4' }], 'chỉ L, R: số đã lưu vẫn trống');
    bang(khung(tam.r), khung(rong.r), 'dải số, thứ tự, các cột khác');
    luu({ dau_vao: 6, dau_vao_l: 5, dau_vao_r: 5.5 }); const tay = doc();
    bang([tay.d.dauVao, tay.d.dauVaoTam ?? null], [6, null], 'có Overall nhập tay');
    luu({ dau_vao_l: 5 }); chay('UPDATE ban_chup_lo_trinh SET route = NULL WHERE id = ?', b.id);
    bang([doc().d.dauVao, doc().d.dauVaoTam ?? null], [null, null], 'lớp thường');
  }));

  check('78c-3 · N593: lớp thường không có số tạm; kỳ vọng và SOS của HV Fast Track không đổi khi có đầu vào thiếu kỹ năng', thu(() => {
    const r = one(`SELECT cy.id, cy.student_id AS sid FROM learning_cycles cy JOIN enrollments e ON e.student_id = cy.student_id AND e.status = 'active' JOIN classes c ON c.id = e.class_id
      WHERE cy.status = 'active' AND cy.route IS NULL AND c.is_fast_track = 0 AND c.status = 'active' ORDER BY cy.id LIMIT 1`);
    dat(r.id, { listening: 5 });
    const y = lam(() => hvl.danhSachHocVienLop(P.admin, {})).hocVien.find((x: any) => x.id === r.sid);
    assert(!!y, 'mẫu: HV lớp thường có trong Danh sách');
    bang([y.dauVao, y.dauVaoDu ?? null], [null, null], 'lớp thường');
    const a = one(`SELECT cy.id, cy.student_id AS sid FROM learning_cycles cy JOIN assessment_attempts a ON a.cycle_id = cy.id JOIN sos_cases s ON s.attempt_id = a.id
      WHERE cy.status = 'active' AND cy.route IS NOT NULL AND a.kind != 'mt0' ORDER BY cy.id LIMIT 1`);
    const chup = () => { const p = lam(() => profile.studentProfile(P.admin, a.sid)); return JSON.stringify([p.standing ?? null, p.attempts.map((x: any) => [x.id, x.expectation, x.overall, x.sosLevel ?? null]), p.trajectory?.map((x: any) => x.gapToTarget)]); };
    dat(a.id, {}); const truoc = chup();
    dat(a.id, { listening: 1, reading: 1 });
    assert(truoc === chup(), `kỳ vọng, SOS đổi: ${truoc} → ${chup()}`);
  }));

  await checkAsync('78c-4 · N593: mốc Đầu vào ở Hồ sơ HV, cột Đầu vào ở Danh sách, Mock Test ghi số tạm kèm "2/4"; Overall thi thật không so với số tạm; lớp thường không có mốc', async () => {
    const g = await moDomGia(`
      import { mocDuong } from './modules/students/hoSo/DuongToiTarget.tsx';
      import { diemLoTrinh } from './modules/students/hoSo/oDiem.tsx';
      const dv = { overall: null, listening: 5, reading: 5.5, writing: null, speaking: null, writing1: null, writing2: null, grammar: null };
      const cy = (con) => ({ id: 1, ratio: false, target: 6.5, targetRevisions: [], monDangKy: null, baseline: { source: 'external', score: null, attemptId: null, note: null, dauVao: dv }, ...con });
      const vao = (c) => { const m = mocDuong(c, [], '${TODAY}').find((x) => x.khoa === 'vao'); return m ? [m.v, m.du ?? null] : null; };
      const rows = ['listening', 'reading', 'writing1', 'writing2', 'speaking'].map((k) => ({ category: k, label: k, band: null, cases: [] }));
      const p = diemLoTrinh({ cy: cy({ startedAt: '${addDays(T2, -28)}' }), attempts: [], rows, lopQua: [], loTrinhs: [], homNay: '${TODAY}', ketThuc: null });
      const m = p.moc[0];
      const ra = [vao(cy({})), vao(cy({ baseline: { ...cy({}).baseline, score: 6, dauVao: { ...dv, overall: 6 } } })), vao(cy({ ratio: true })), ['overall', 'listening', 'reading', 'speaking'].map((k) => { const x = p.o(k, m); return [x.v, x.kv, x.phu ?? null]; })];
      export const Trang = () => <p id="ra">{JSON.stringify(ra)}</p>;`, { api: async () => ({}) });
    await g.ve('Trang');
    bang(JSON.parse(g.go1('[id="ra"]')!.textContent!), [[5.5, '2/4'], [6, null], null, [[5.5, null, '2/4 kỹ năng'], [5, null, null], [5.5, null, null], [null, null, null]]], 'mốc, ô điểm');
  });

  await checkAsync('78c-5 · N594: điểm lớp thường mức giữa chữ thường, không vàng, ở Tổng kết lớp, Tổng kết HV, Kết quả Test, biểu đồ; đạt xanh, dưới "Học lại dưới" đỏ', async () => {
    const dong = (studentId: number, tyLe: number, dai: string) => ({ studentId, ten: `HV ${studentId}`, loTrinhId: null, roiSom: false, dauVao: null, target: null, soLuot: 1, luotCuoi: null, thiThat: null, ketLuan: null, huongTiep: null, giuaKhoa: null, cuoiKhoa: { dat: 1, tong: 4, tyLe, huy: false, dai, nguong: 0.7 } });
    const lop = { lop: { id: 1, code: 'L', loai: 'thuong' }, dai: { hocVien: 3 }, dong: [dong(1, 0.8, 'dat'), dong(2, 0.65, '60_69'), dong(3, 0.4, 'duoi_50')] };
    const g = await moDomGia(`
      import { TabTongKetLop } from './modules/classes/TabTongKetLop.tsx';
      import { lopTheMon, NhanLuot, nhanLuot } from './modules/students/NganTongKet.tsx';
      const luot = (tyLe, dai) => ({ kind: 'final', trangThai: 'done', tyLe, dai, nguong: 0.7, kyNang: [] });
      const mon = (dat) => ({ kind: 'progress', trangThai: 'done', tyLe: null, kyNang: [true, dat, dat, dat].map((x, i) => ({ k: 'k' + i, nhan: 'M' + i, diem: 10, dat: x })) });
      export const Trang = () => <div>
        <div id="lop"><TabTongKetLop classId={1} /></div>
        <div id="hv">{[[0.8, 'dat'], [0.65, '60_69'], [0.4, 'duoi_50']].map(([a, b]) => <NhanLuot key={a} x={nhanLuot(luot(a, b), false)} />)}</div>
        <div id="mon">{[true, false].map((x) => <NhanLuot key={String(x)} x={nhanLuot(mon(x), false)} />)}</div>
        <div id="the">{[16, 13, 8].map((diem) => <span key={diem} className={lopTheMon({ nguong: 0.7 }, { k: 'reading', nhan: 'Reading', diem, tong: 20, dat: diem === 16 })}>{diem}/20</span>)}</div>
      </div>;`, { api: async () => lop });
    await g.ve('Trang');
    const cay = (id: string) => { const ra: any[] = [], di = (n: any) => n.childNodes.forEach((x: any) => { if (x.nodeType === 1) { ra.push(x); di(x); } }); di(g.go1(`[id="${id}"]`)); return ra; };
    /** Màu của chữ: lớp màu gần nhất từ trong ra. */
    const mau = (id: string, chu: string) => {
      let x: any = cay(id).filter((y: any) => y.textContent.includes(chu)).at(-1);
      assert(!!x, `${id}: không thấy ${chu}: ${g.go1(`[id="${id}"]`)!.textContent.slice(0, 200)}`);
      for (; x; x = x.parentNode) { const m = /text-(ok|soon|late|bad|kq-duoi|slate-100)(?![\w-])/.exec(x.getAttribute?.('class') ?? ''); if (m) return m[1]; }
      return null;
    };
    const vang = (id: string) => cay(id).some((y: any) => /(text|bg|border)-soon/.test(y.getAttribute('class') ?? ''));
    bang([mau('lop', '80'), mau('lop', '65'), mau('lop', '40')], ['ok', 'slate-100', 'late'], 'Tổng kết lớp');
    bang([mau('hv', '80'), mau('hv', '65'), mau('hv', '40')], ['ok', 'slate-100', 'late'], 'Tổng kết HV: nhãn lượt');
    bang([mau('the', '16'), mau('the', '13'), mau('the', '8/')], ['ok', 'slate-100', 'late'], 'Tổng kết HV: thẻ môn');
    bang([mau('mon', '4/4'), mau('mon', '1/4')], ['ok', 'slate-100'], 'Tổng kết HV: số môn đạt');
    bang(['lop', 'hv', 'mon', 'the'].map(vang), [false, false, false, false], 'không còn nền, viền vàng');
    const doc = (f: string) => fs.readFileSync(path.join(REPO, 'web/src/modules/students', f), 'utf8');
    assert(/muc === 'soon' \? 'muted'/.test(doc('StudentDetailPage.tsx')) && !/muc === 'soon' \? 'warn'/.test(doc('StudentDetailPage.tsx')), 'Kết quả Test: chip mức giữa trung tính');
    assert(/\(m\.muc \? m\.muc === 'late' : m\.duoi\) \? ' kem'/.test(doc('hoSo/BieuDoHaiDuong.tsx')), 'biểu đồ: số chỉ đỏ khi dưới "Học lại dưới"');
  });

  await checkAsync('78c-7 · N593: bảng Tổng kết lớp vẽ số tạm kèm "2/4"; HV có Overall chỉ có số', async () => {
    const dong = (studentId: number, con: object) => ({ studentId, ten: `HV ${studentId}`, loTrinhId: null, roiSom: false, dauVao: null, target: 6.5, soLuot: 1, luotCuoi: null, thiThat: null, ketLuan: null, huongTiep: null, giuaKhoa: null, cuoiKhoa: null, ...con });
    const g = await moDomGia(`import { TabTongKetLop } from './modules/classes/TabTongKetLop.tsx'; export const Trang = () => <TabTongKetLop classId={1} />;`,
      { api: async () => ({ lop: { id: 1, code: 'L', loai: 'ft' }, dai: { hocVien: 3 }, dong: [dong(1, { dauVaoTam: { v: 5.5, du: '2/4' } }), dong(2, { dauVao: 6 }), dong(3, {})] }) });
    await g.ve('Trang');
    const o = g.go1('table')!.querySelectorAll('tbody')[0].querySelectorAll('tr').map((r: any) => r.querySelectorAll('td')[1]);
    bang(o.map((x: any) => x.textContent), ['5.52/4', '6.0', '–'], 'cột Đầu vào');
    bang(o[0].querySelectorAll('span').map((x: any) => x.getAttribute('title')).filter(Boolean), ['2/4 kỹ năng'], 'rê chuột');
  });
}
