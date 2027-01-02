/**
 * PHÉP KIỂM ĐỢT 42b-1 (N487 ④, N506; `docs/superpowers/specs/2026-12-26-sau-v75/42b-ho-so-lop.md` Việc 1 đến 5): Hồ sơ Lớp Fast Track.
 * Phần máy chủ gọi HTTP trên bản DB riêng của tệp; phần web đọc mã.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export async function runPrDot42b1Tests(t: any) {
  const { assert, conn, P, classId, addDays } = t;
  console.log('\nĐợt 42b-1 · Hồ sơ Lớp, Mock Test theo từng HV');
  const d: any = await import('../../../shared/domain/index.ts');
  const { createApp }: any = await import('../app.ts');
  const { createSession, SESSION_COOKIE }: any = await import('../auth.ts');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const { demoToday }: any = await import('../demoConfig.ts');
  const week: any = await import('../platform/week.ts');
  const { classOverview, classRoster }: any = await import('../classes/classes.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const ss: any = await import('../fasttrack/skillSchedule.ts');
  const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
  const doc = (f: string) => fs.readFileSync(path.join(REPO, f), 'utf8').replace(/\r\n/g, '\n');
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const check = t.check as (ten: string, fn: () => void) => void, checkAsync = t.checkAsync as (ten: string, fn: () => Promise<void>) => Promise<void>;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const chay = (sql: string, ...a: unknown[]) => { conn.prepare(sql).run(...a); xoaNho(); };
  const FT = classId('MB FT 101') as number, HN = demoToday() as string;

  // ---------------------------------------------------------------- Việc 1
  check('42b1-1 · chọn MT gần nhất và MT cũ từ timeline; chữ ở ô chờ', () => {
    const mt = (ten: string, weekStart: string, scoredRequired: number, cho: string[] = [], status = 'planned') => ({ ten, weekStart, scoredRequired, cho, status });
    const NAY = '2026-09-14', m1 = mt('MT1', '2026-08-17', 4), m2 = mt('MT2', '2026-08-31', 4), m3 = mt('MT3', '2026-09-07', 0, ['writing2']), m4 = mt('MT4', '2026-10-05', 0);
    const ten = (r: any) => [r.nay?.ten ?? null, r.cu.map((x: any) => x.ten)];
    bang(ten(d.mtCuaBang([m1, m2, m3, m4], NAY)), ['MT3', ['MT2', 'MT1']], 'MT3 còn ô chờ');
    bang(ten(d.mtCuaBang([m1, m2, { ...m3, status: 'cancelled' }, m4], NAY)), ['MT2', ['MT1']], 'MT3 đã huỷ');
    bang(ten(d.mtCuaBang([m4], NAY)), [null, []], 'chưa có MT');
    bang(ten(d.mtCuaBang([m1, mt('MT2', NAY, 0, ['listening'])], NAY)), ['MT1', []], 'MT tuần này chưa có điểm nào');
    bang(ten(d.mtCuaBang([m1, mt('MT2', NAY, 1, ['listening'])], NAY)), ['MT2', ['MT1']], 'MT tuần này đã có điểm');
    bang(ten(d.mtCuaBang([{ ...m1, weekStart: '2026-09-07' }, m2], NAY)), ['MT2', ['MT1']], 'MT1 dời sang sau MT2 vẫn là MT cũ');
    bang(d.mtCuaBang([0, 1, 2, 3, 4].map((i) => mt(`MT${i}`, addDays('2026-07-06', i * 14), 4)), NAY).cu.length, 4, 'năm MT đủ điểm');
    bang([d.chuCho({ kn: 'writing2', cuaToi: false, gv: 'Nguyễn Văn A' }).chu, d.chuCho({ kn: 'listening', cuaToi: true, gv: 'Nguyễn Văn A' }), d.chuCho({ kn: 'speaking', cuaToi: false, gv: null }).chu],
      ['chờ A', { loai: 'cham', chu: 'Chấm ›' }, 'chờ GV Speaking'], 'chữ ô chờ');
  });

  const token = new Map<number, string>(), may = createApp().listen(0);
  const goi = async (uid: number, url: string, method = 'GET', than?: object) => {
    if (!token.has(uid)) token.set(uid, createSession(uid));
    const r = await fetch(`http://127.0.0.1:${(may.address() as any).port}/api${url}`, { method, headers: { cookie: `${SESSION_COOKIE}=${token.get(uid)}`, 'content-type': 'application/json' }, ...(than ? { body: JSON.stringify(than) } : {}) });
    return { ma: r.status, d: await r.json().catch(() => null) as any };
  };
  const luot = async (uid: number, aid: number) => { xoaNho(); const r = await goi(uid, `/classes/${FT}/roster`); for (const h of r.d) for (const x of h.timeline) if (x.id === aid) return { h, x }; throw new Error(`không thấy lượt ${aid}: ${r.ma}, ${r.d?.length} HV, ${JSON.stringify(r.d.flatMap((h: any) => h.timeline.map((x: any) => x.id)).slice(0, 30))}, ${JSON.stringify(all('SELECT id, student_id, class_id, cycle_id, status FROM assessment_attempts WHERE id = ?', aid))}`); };
  /** Lượt MT sạch của lớp, mọi kỹ năng thi tuần `tuan`, chưa có điểm. */
  const sach = (tuan: string): number => {
    const aid = all(`SELECT a.id FROM assessment_attempts a JOIN students s ON s.id = a.student_id AND s.status = 'active' AND s.archived_at IS NULL
        JOIN enrollments e ON e.student_id = s.id AND e.class_id = a.class_id AND e.status = 'active' JOIN learning_cycles cy ON cy.id = a.cycle_id AND cy.status = 'active'
      WHERE a.class_id = ? AND a.kind = 'mock' AND a.status != 'cancelled' ORDER BY a.id LIMIT 1`, FT)[0].id as number, pid = week.ensurePeriod(tuan).id;
    ss.ensureSkillRows(aid);
    for (const b of ['assessment_scores', 'skill_move_requests', 'attempt_skill_skips', 'ket_qua_huy']) chay(`DELETE FROM ${b} WHERE attempt_id = ?`, aid);
    chay(`UPDATE attempt_skills SET planned_period_id = ?, sit_status = 'scheduled', required = 1, absence_move_count = 0, huy_vang = 0, absent_from_no_show = 0, deadline_override = NULL, bo_task = NULL WHERE attempt_id = ?`, pid, aid);
    chay(`UPDATE assessment_attempts SET status = 'planned', lich_su = 0, planned_period_id = ?, deadline_override = NULL WHERE id = ?`, pid, aid);
    return aid;
  };
  const diem = (aid: number, ds: Record<string, number>) => { for (const [k, v] of Object.entries(ds)) chay('INSERT INTO assessment_scores (attempt_id, skill, band, entered_by, entered_at) VALUES (?, ?, ?, ?, ?)', aid, k, v, P.admin.userId, new Date().toISOString()); };

  try {
    await checkAsync('42b1-2 · /roster: ô chờ nằm trong `cho`; vắng, huỷ, không học thì không; quá 30 ngày là "chưa chấm"; `truot` khớp `failedCount`', async () => {
      const TRUOC = week.mondayOf(addDays(HN, -7)) as string, aid = sach(TRUOC), ql = P.mbManager.userId;
      diem(aid, { listening: 6, reading: 6, writing1: 6 });
      chay(`UPDATE attempt_skills SET sit_status = 'absent' WHERE attempt_id = ? AND skill = 'speaking'`, aid);
      let { x } = await luot(ql, aid);
      bang([x.cho, x.thieu, x.vangKn, x.weekStart], [['writing2'], ['writing2'], ['speaking'], TRUOC], 'W2 trống, S vắng');
      assert(x.choTuan.writing2 === week.ensurePeriod(TRUOC).id, 'tuần thi của ô chờ');
      chay(`UPDATE attempt_skills SET sit_status = 'cancelled', huy_vang = 1 WHERE attempt_id = ? AND skill = 'speaking'`, aid);
      chay(`UPDATE attempt_skills SET required = 0, scope_reason = 'Không học (môn đăng ký)' WHERE attempt_id = ? AND skill = 'writing'`, aid);
      ({ x } = await luot(ql, aid));
      bang(x.cho, [], 'S huỷ, W không học');
      const cu = sach(week.mondayOf(addDays(HN, -44)));
      ({ x } = await luot(ql, cu));
      bang([x.cho.length, x.thieu ?? [], x.huyKn.writing1, x.huyKn.speaking], [5, [], 3, 3], 'quá 30 ngày, trước lượt quét đêm');
      xoaNho();
      const moi = (classRoster(P.mbManager, FT) as any[]).flatMap((h) => h.timeline).filter((y) => y.failedCount !== null);
      assert(moi.length > 5 && moi.some((y) => y.failedCount > 0) && moi.every((y) => y.truot.length === y.failedCount), 'truot khác failedCount');
    });
    await checkAsync('42b1-7 · sửa W1 5.5 → 6.5: đọc lại /roster thì W1 đổi, W2 giữ, W tính lại; lớp Fast Track không đọc lưới điểm theo lượt', async () => {
      const aid = sach(week.mondayOf(addDays(HN, -7))), ql = P.mbManager.userId;
      diem(aid, { listening: 6, reading: 6, writing1: 5.5, writing2: 6, speaking: 6 });
      const w = (x: any) => [x.bands.writing1, x.bands.writing2, x.writing];
      bang(w((await luot(ql, aid)).x), [5.5, 6, d.bandWriting(5.5, 6)], 'trước');
      const r = await goi(ql, `/attempts/${aid}/scores/writing1`, 'PUT', { band: 6.5, lyDo: 'Chấm lại' });
      assert(r.ma === 200, `lưu W1: ${r.ma} ${JSON.stringify(r.d)}`);
      const sau = w((await luot(ql, aid)).x);
      bang(sau, [6.5, 6, d.bandWriting(6.5, 6)], 'sau');
      const bo = async (id: number) => { xoaNho(); return (await goi(ql, `/classes/${id}/ho-so?phan=overview,diemTheoLuot&tuy=1`)).d; };
      const thuong = all(`SELECT c.id FROM classes c WHERE c.is_fast_track = 0 AND c.status = 'active' AND c.branch_id = (SELECT branch_id FROM classes WHERE id = ?) LIMIT 1`, FT)[0].id;
      const [a, b] = [await bo(FT), await bo(thuong)];
      bang([a.overview.status, a.diemTheoLuot.status, b.overview.status, b.diemTheoLuot.status], [200, 204, 200, 200], 'bó hồ sơ lớp');
    });
  } finally { may.close(); }

  // ---------------------------------------------------------------- Việc 2
  check('42b1-3 · đầu lớp: người, bốn số trong một thẻ, không danh sách TVV (N585 ⑥); "HV" qua t(); Fast Track có Chấm Test, không gọi diem-theo-luot; Thiếu điểm lọc bảng Mock Test', () => {
    const s = doc('web/src/modules/classes/DauTrangLop.tsx'), ma = s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
    assert(!/ HV`/.test(ma) && !/<\/span> HV/.test(ma) && !/\/> HV\b/.test(ma), 'còn "HV" viết cứng');
    const nguoi = s.slice(s.indexOf('function DongNguoi('));
    assert(!/<u>\{t\('TVV'\)\}<\/u>/.test(ma) && nguoi.indexOf('gon.map(') > 0 && /<KhungBpxl/.test(s), 'đầu lớp: còn danh sách TVV hoặc thiếu BPXL');
    assert(/<section className="card hs-dau"[\s\S]*<DongNguoi[\s\S]*className="lop-so"[\s\S]*\{thieuDiem\}[\s\S]*<\/section>/.test(s), 'người, bốn số, Thiếu điểm cùng một thẻ');
    assert(/coTheXemDiem && !data\.isFastTrack \? duongDiemTheoLuot/.test(s), 'Fast Track còn gọi diem-theo-luot');
    assert(/data\.isFastTrack[\s\S]{0,420}duongLichTest\(\{ classId: data\.id, periodId: tomTat\?\.tuanCham \}\)[\s\S]{0,40}t\('Chấm Test'\)/.test(s), 'Chấm Test chưa mở đúng lớp, đúng tuần');
    assert(/\?che-do=mock-test&loc=\$\{k\}/.test(s) && /onDoiGv/.test(s) && /<XepLichDau/.test(s) && /<DongChoDoi/.test(s) && /<DaiLopChuyen/.test(s), 'mất thao tác cũ ở đầu lớp');
    /* Tuần của nút Chấm Test và lọc Thiếu điểm. */
    const hv = [{ timeline: [{ attemptNo: 2, weekStart: '2026-08-31', periodId: 20, myPending: ['writing2'], choTuan: { writing2: 21 }, thieu: ['writing2'] }, { attemptNo: 3, weekStart: '2026-09-07', periodId: 30, myPending: [], choTuan: {} }] }];
    bang([d.tuanChamLop(hv), d.tuanChamLop(hv, 'mt:3'), d.tuanChamLop([]), d.tuanChamLop([{ timeline: [hv[0].timeline[1]] }])], [21, 30, null, null], 'tuần mở trang Test');
    bang([d.locThieu('thieu')!(hv[0].timeline), d.locThieu('thieu-2')!(hv[0].timeline), d.locThieu('thieu-3')!(hv[0].timeline), d.locThieu('sos')], [true, true, false, null], 'lọc Thiếu điểm');
  });
  check('42b1-3b · số HV có bậc Ý thức ở đầu lớp: BPXL 0, vai xem Ý thức thì có', () => {
    xoaNho(); const ql = classOverview(P.mbManager, FT); xoaNho();
    assert(ql.soHvCoBac > 0, `Head: ${ql.soHvCoBac} / ${ql.canhBaoYThuc}`);
    const b = conn.prepare(`SELECT u.id FROM users u JOIN user_roles ur ON ur.user_id = u.id JOIN roles r ON r.id = ur.role_id WHERE r.key = 'scheduler' LIMIT 1`).get() as any;
    if (b) assert(classOverview(loadPrincipal(b.id), FT).soHvCoBac === 0, 'BPXL thấy số Ý thức');
  });

  // ---------------------------------------------------------------- Việc 3
  check('42b1-4 · cách xem theo vai: Head có đợt, không đợt; Admin; TVV; lớp thường không có Mock Test', () => {
    const c = (vai: string | null, thuong: boolean, coDot: boolean) => d.cacCheDoLop({ vai, thuong, coDot }).join(',');
    bang([c(null, false, true), c(null, false, false), c('admin', false, true), c('tvv', false, true), c('cx', false, false), c(null, true, true), c('tvv', true, false)],
      ['diem,tien-do,mock-test,ket-qua', 'diem,tien-do,mock-test', 'diem,mock-test,thong-tin', 'diem,tien-do,mock-test,ket-qua,thong-tin', 'diem,tien-do,mock-test,thong-tin', 'diem,tien-do,ket-qua', 'diem,tien-do,thong-tin'], 'cách xem');
  });
  check('42b1-5 · mũi mở đứng đầu dòng, trước tên, chỗ trống khi không có gì mở; Tổng hợp đủ cột khung v75, BPXL không có cột Case; lọc "Thiếu điểm" dùng chung', () => {
    const ten = doc('web/src/modules/classes/TenEm.tsx'), than = ten.slice(ten.indexOf('export function TenEm('), ten.indexOf('export function NgaySinh'));
    assert(than.indexOf('<MuiTenMo') > 0 && than.indexOf('<MuiTenMo') < than.indexOf('<Link') && (than.match(/<MuiTenMo/g) ?? []).length === 1 && /: <span \/>\}/.test(than), 'MuiTenMo phải đứng trước Link');
    const b = doc('web/src/modules/classes/BangHoSoLop.tsx'), cot = b.slice(b.indexOf('const cotCua ='), b.indexOf('export function useLocLop'));
    bang([...cot.matchAll(/key: '(\w+)'/g)].map((x) => x[1]), ['ten', 'vao', 'target', 'kq', 'case', 'thi', 'tvv', 'ph', 'nut'], 'cột Tổng hợp');
    assert(/coCase: xemYThucTheoVai\(session\?\.roles\)/.test(b) && /o\.coCase \? \[\{ key: 'case'/.test(b), 'BPXL còn cột Case');
    assert(/<NganCase caseId=/.test(b) && /<MoRongEm r=/.test(b) && /tt\.mucCua\(/.test(b) && /<NhomHvCu /.test(b) && /<OChon /.test(b) && /<MissingBadge /.test(b) && /<CanhBaoYThuc /.test(b) && /chuLt\(r\)/.test(b), 'mất thao tác cũ ở Tổng hợp');
    assert(!b.includes("t('Chưa đủ dữ liệu')") && /locThieu\('thieu'\)/.test(b), 'chip Thiếu điểm');
  });

  // ---------------------------------------------------------------- Việc 4
  check('42b1-6 · bảng Mock Test: W1, W2 mỗi bài một nút đúng kỹ năng, W tự tính không bấm; Fast Track bỏ khối điểm cuối trang, mọi lối Nhập điểm đi trang Test', () => {
    const b = doc('web/src/modules/classes/BangMockTest.tsx'), ov = doc('web/src/modules/classes/ClassOverviewPage.tsx');
    assert(/o\(r, x, 'writing1', 'W1'\)/.test(b) && /o\(r, x, 'writing2', 'W2'\)/.test(b) && /<NutDiemMt attemptId=\{x\.id\} skill=\{k\}/.test(b), 'W1, W2 chưa mở đúng bài');
    assert(/x\.writing != null && diem\(x\.writing, x\)/.test(b) && !/skill="writing"/.test(b), 'số W không phải nút');
    assert(!/\.history\b/.test(b) && /`\/classes\/\$\{lop\.id\}\/roster`/.test(b), 'bảng đọc timeline của /roster');
    assert(/mtCuaBang\(/.test(b) && /chuCho\(/.test(b) && /duongLichTest\(\{ classId: lop\.id, periodId: x\.choTuan/.test(b) && /<OChuaChamMt /.test(b) && /<OKhongHoc /.test(b) && /<TheTieuChi /.test(b), 'ô chờ, chưa chấm, không học, thẻ tiêu chí');
    assert(/thuong && data\.viewer\.coTheXemDiem && !chuaCoBai\(data\) && <KhoiDiemLop/.test(ov) && /tuanChamLop\(/.test(ov) && /duongLichTest\(/.test(ov), 'Fast Track còn khối điểm hoặc lối Nhập điểm chưa đi trang Test');
  });

  check('90a-1 · bảng Mock Test, chip kỹ năng ở lưới nhập điểm: luôn L, R, W, S với mọi người xem, không xếp theo môn người xem dạy (N622)', () => {
    const b = doc('web/src/modules/classes/BangMockTest.tsx'), cot = b.slice(b.indexOf('DinhNghiaCot[] = ['), b.indexOf('export function BangMockTest'));
    bang([...cot.matchAll(/\['l', 'r', 'w', 's'\]/g)].length, 1, 'bốn cột kỹ năng khai một lần');
    assert(!/\.sort\(/.test(cot) && !/skillTeachers\.(some|filter)/.test(b) && !/useSession/.test(b), 'cột còn xếp theo người xem');
    assert(!/\.filter\([^)]*minh[^)]*\)+, \.\.\./.test(doc('web/src/modules/cham/MotKyNang.tsx')), 'chip kỹ năng còn xếp theo người xem');
  });

  // ---------------------------------------------------------------- Việc 5
  check('42b1-8 · phiếu MT một thân cho trang và panel: đủ mọi mục Chỉnh lịch, không đọc đường dẫn; mở từ Mock Test và Tổng hợp; hộp con thay ruột, không chồng', () => {
    const p = doc('web/src/modules/fasttrack/PhieuMt.tsx'), tr = doc('web/src/modules/fasttrack/MockDetailPage.tsx');
    assert(!/useParams|useSearchParams|useLocation/.test(p) && /<PhieuMt /.test(tr) && /docKnMock\(thamSo\.get\('kn'\)\)/.test(tr) && tr.length < 3000, 'trang phải gọn, thân ở PhieuMt');
    for (const k of ['doi-lich', 'doi-han', 'dua-lai', 'khoi-phuc-kq', 'khoi-phuc-luot', 'xoa']) assert(p.includes(`key: '${k}'`), `mất mục ${k}`);
    /* N603 (83d): link Test nào trong app cũng mở phiếu trên trang đang đứng (`lib/phieuTest.tsx`), không còn panel riêng ở từng bảng. */
    for (const f of ['BangMockTest', 'BangHoSoLop']) assert(/<Link to=\{duongDotTest\(\{ id: \w+\.id[^>]*state=\{\{ ds/.test(doc(`web/src/modules/classes/${f}.tsx`)), `${f} chưa mở phiếu tại chỗ`);
    const k = doc('web/src/modules/fasttrack/KhungPhieu.tsx');
    assert(/<KhungPhieu panel=\{panel!\} con=\{con\}/.test(p) && /longTrong an=\{con\}/.test(k) && /<QuayLaiPanel\.Provider/.test(p), 'hộp con phải thay ruột phiếu');
    assert(/<div key=\{d\.id\}/.test(p) && /boChuRoi\(panel\.sau!\)/.test(k) && /useBaoDangSua\(tt === 'loi' \|\| tt === 'dai' \|\| !!cm\.trung\)/.test(doc('web/src/modules/fasttrack/NhanXet.tsx')), 'sang HV khác: chữ chưa lưu phải hỏi, không nằm lại ở ô của HV kia');
  });
}
