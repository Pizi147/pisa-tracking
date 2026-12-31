/**
 * PR-GOP (đặc tả 2026-10-08 §5, §7 Q1; mockup `thiet-ke/mockup-cuoi-khoa-2-2026-10-08.html` phần 4; kế hoạch tổng X10):
 * Công việc / Việc của tôi / badge — MỘT DÒNG = MỘT LỚP × MỘT LOẠI VIỆC (cùng người giữ việc). Bên trong là danh sách em; hạn = sớm nhất;
 * có em quá hạn → dòng quá hạn. Giữ từng dòng: Case SOS Fast Track (Ghi nhận xét · Xác nhận PA · Thêm PA ở lớp FT), việc không gắn lớp. OV-12c: bỏ gom
 * Xác nhận nguyên nhân theo kỹ năng + lượt (OV-5a) — Case MT không còn bước đó.
 * Badge / summary đếm DÒNG; số việc thật (`items`) không đổi. Nhắc một dòng gộp = một chuông.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrGopTests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, P, TODAY } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const mywork: any = await import('../worklist/mywork.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  console.log('\nPR-GOP · Gộp việc theo lớp × loại việc');

  const v = (o: Record<string, unknown>) => ({
    key: 'k', group: 'phoi_hop', urgency: 'normal', due: null, studentId: 1, studentName: 'An', classId: 10, classCode: 'MB FOU 15',
    khung: 'thuong', ownerId: 7, owner: null, mine: true, tieuDe: 'Trao đổi với PH về kết quả Test · An · Progress Test', contextLabel: 'Progress Test',
    count: null, href: '/hoc-vien/1', actionLabel: 'Mở Phối hợp SOS', statusLabel: 'Chưa làm', reason: 'r', level: null,
    attemptId: 5, attemptNo: null, caseId: null, ...o,
  });
  const nhan = (g: string) => ({ phoi_hop: 'Trao đổi với PH về kết quả Test', ghi_ket_qua_pa: 'Kết quả PA', score: 'Nhập điểm', cause: 'Xác nhận Case' } as any)[g] ?? g;

  check('GOP-1a · hai HV cùng lớp × loại × người → MỘT dòng "Loại · lớp · n HV", con giữ nguyên khoá; một HV → dòng như cũ (việc Case; Đợt 16: Trao đổi với PH mỗi HV một dòng)', () => {
    const ds = [
      v({ key: 'baoph:1', group: 'cause', studentId: 1, studentName: 'An', tieuDe: 'Xác nhận Case · An · Progress Test' }),
      v({ key: 'baoph:2', group: 'cause', studentId: 2, studentName: 'Bình', tieuDe: 'Xác nhận Case · Bình · Progress Test' }),
      v({ key: 'baoph:3', group: 'cause', studentId: 3, studentName: 'Chi', classId: 11, classCode: 'MB BE 03', tieuDe: 'Xác nhận Case · Chi · Progress Test' }),
    ];
    const r = d.gopViecTheoLop(ds, nhan);
    assert(r.length === 2, `số dòng: ${r.length}`);
    const g = r.find((x: any) => x.con);
    assert(g && g.key === 'gop:mo-ta:case:10:u7|vcause|k|m|p', `khoá dòng gộp: ${g?.key}`);   // CV-M1: mục + loại panel
    assert(g.tieuDe === 'Xác nhận Case · MB FOU 15 · 2 HV', `tiêu đề: ${g.tieuDe}`);
    assert(g.con.map((x: any) => x.key).join() === 'baoph:1,baoph:2', 'con giữ khoá từng HV');
    assert(g.studentId === null && g.classId === 10 && g.ownerId === 7 && g.count === 2 && g.actionLabel === '2 HV', 'đầu dòng = lớp, đếm HV');
    assert(g.contextLabel === 'Progress Test', `dòng phụ chung: ${g.contextLabel}`);
    assert(g.con[0].conTen === 'An' && g.con[0].conPhu === 'Progress Test', `tên/phụ của HV: ${g.con[0].conTen} / ${g.con[0].conPhu}`);
    const mot = r.find((x: any) => !x.con);
    assert(mot.key === 'baoph:3' && mot === ds[2], 'lớp một HV: chính dòng cũ');
  });

  check('GOP-1b · hạn = sớm nhất; có HV quá hạn → dòng quá hạn, dòng phụ "n HV quá hạn"; HV quá hạn đứng đầu danh sách', () => {
    const ds = [
      /* GD-20c: Ghi kết quả PA nay gộp theo CÙNG KỲ (hạn kỳ) — hai hạn khác nhau là hai dòng (prLuoiKq); luật hạn sớm nhất kiểm bằng Xác nhận Case. */
      v({ key: 'action:2', group: 'cause', studentId: 2, studentName: 'Minh', due: TODAY, urgency: 'today', tieuDe: 'Xác nhận Case Reading', phu: 'Reading', contextLabel: 'Case' }),
      v({ key: 'action:1', group: 'cause', studentId: 1, studentName: 'Châu', due: '2026-09-07', urgency: 'overdue', tieuDe: 'Xác nhận Case Reading', phu: 'Reading', contextLabel: 'MT2' }),
    ];
    const [g] = d.gopViecTheoLop(ds, nhan);
    assert(g.urgency === 'overdue' && g.due === '2026-09-07', `${g.urgency} ${g.due}`);
    assert(g.contextLabel === '1 HV quá hạn', `dòng phụ: ${g.contextLabel}`);
    assert(g.con[0].key === 'action:1', 'HV quá hạn trước');
    assert(g.con[0].conPhu === 'Reading · MT2', `phụ của HV: ${g.con[0].conPhu}`);
  });

  check('GOP-1c · khác người giữ việc / không gắn lớp → KHÔNG gộp; Case (SOS FT, GV tạo tay, lớp thường) cùng mục + lớp + người → gộp (CV-M1)', () => {
    const khacNguoi = d.gopViecTheoLop([v({ key: 'a', group: 'cause', ownerId: 7 }), v({ key: 'b', group: 'cause', ownerId: 9, studentId: 2 })], nhan);
    assert(khacNguoi.length === 2, 'khác người: hai dòng');
    const khongLop = d.gopViecTheoLop([v({ key: 'a', classId: null, group: 'mgmt' }), v({ key: 'b', classId: null, group: 'mgmt', studentId: 2 })], nhan);
    assert(khongLop.length === 2, 'không lớp: hai dòng');
    /* CV-M1 (N109 ⑤, thay OV-13c / §7 Q1): Case cùng mục + lớp + người MỘT dòng — kể cả Case SOS FT khác mức SOS, Thêm PA, Case GV tạo tay. */
    for (const group of ['ghi_nhan_xet', 'xac_nhan_pa', 'no_plan']) {
      const ft = d.gopViecTheoLop([v({ key: 'a', group, khung: 'ft', caseSos: true, sos: 1 }), v({ key: 'b', group, khung: 'ft', caseSos: true, studentId: 2, sos: 2 })], nhan);
      assert(ft.length === 1 && ft[0].con.length === 2 && ft[0].sos === undefined && JSON.stringify(ft[0].demSos) === '{"1":1,"2":1}', `${group} FT Case SOS khác mức SOS: một dòng, số HV từng mức (N585)`);
    }
    const tay = d.gopViecTheoLop([v({ key: 'a', group: 'no_plan', khung: 'ft', caseSos: false }), v({ key: 'b', group: 'no_plan', khung: 'ft', caseSos: false, studentId: 2 })], nhan);
    assert(tay.length === 1 && tay[0].con.length === 2, 'Thêm PA lớp FT, Case GV tạo tay: gộp');
    assert(d.khoaGopCua(v({ group: 'no_plan', khung: 'ft', caseSos: true })) === 'gop:pa:case:10:u7|vno_plan|k|m|p' && d.khoaGopCua(v({})) === null, 'khoaGopCua');
    const thuong = d.gopViecTheoLop([v({ key: 'a', group: 'cause' }), v({ key: 'b', group: 'cause', studentId: 2 })], nhan);
    assert(thuong.length === 1 && thuong[0].con.length === 2 && thuong[0].key === 'gop:mo-ta:case:10:u7|vcause|k|m|p', 'Xác nhận Case lớp thường: gộp theo lớp');
  });

  /* OV-11c (TE-4): dòng gộp Nhập điểm một đơn vị "bài" (Σ bài của các việc con). */
  check('GOP-1d · dòng đã gom sẵn (Nhập điểm theo bài) cùng lớp → một dòng "n bài", con tên theo việc', () => {
    const ds = [
      v({ key: 'score:1', group: 'score', studentId: null, studentName: 'Lớp MB FT 101', count: 6, tieuDe: 'Nhập điểm L, R', phu: 'L, R', contextLabel: 'MT2' }),
      v({ key: 'score:2', group: 'score', studentId: null, studentName: 'Lớp MB FT 101', count: 3, tieuDe: 'Nhập điểm W', phu: 'W', contextLabel: 'MT3' }),
    ];
    const [g] = d.gopViecTheoLop(ds, nhan);
    assert(g.tieuDe === 'Nhập điểm · MB FOU 15 · 9 bài', `tiêu đề: ${g.tieuDe}`);
    assert(g.actionLabel === '9 bài', g.actionLabel);
    assert(g.con[0].conTen === 'L, R · MT2' && g.con[0].conPhu === '6 HV', `${g.con[0].conTen} / ${g.con[0].conPhu}`);
  });

  /* OV-11c (CV-17): dòng gom một đơn vị "em" — đếm em KHÁC NHAU (một em hai PA = 1 em; hai việc vẫn ở danh sách con). */
  check('GOP-1e · hai việc của CÙNG một HV (hai PA) → "1 HV · 2 việc" (OV-13c, plan mục 4), danh sách con vẫn hai việc', () => {
    const ds = [
      v({ key: 'action:1', group: 'ghi_ket_qua_pa', studentId: 5, studentName: 'Ngọc', tieuDe: 'Kết quả PA Writing', phu: 'Writing' }),
      v({ key: 'action:2', group: 'ghi_ket_qua_pa', studentId: 5, studentName: 'Ngọc', tieuDe: 'Kết quả PA Speaking', phu: 'Speaking' }),
    ];
    const [g] = d.gopViecTheoLop(ds, nhan);
    assert(g.tieuDe === 'Kết quả PA · MB FOU 15 · 1 HV · 2 việc' && g.actionLabel === '1 HV · 2 việc' && g.con.length === 2, `${g.tieuDe} / ${g.actionLabel}`);
    assert(g.con[0].conTen === 'Ngọc', 'con vẫn mang tên HV');
  });

  /* ---------------------------------------------------------------- máy chủ: myWork trả `dong`, summary đếm dòng */
  const kiemDong = (w: any, ten: string) => {
    const phang = (w.dong as any[]).flatMap((x) => d.laCuaDong(x)).map((x: any) => x.key).sort();   // YT-3: việc chính SOS giữ dòng + việc con
    const goc = (w.items as any[]).map((x) => x.key).sort();
    assert(JSON.stringify(phang) === JSON.stringify(goc), `${ten}: mọi việc có mặt đúng một lần trong dòng (${phang.length}/${goc.length})`);
    assert(w.summary.total === w.dong.length, `${ten}: summary.total = số dòng (${w.summary.total}/${w.dong.length})`);
    assert(w.summary.overdue === w.dong.filter((x: any) => x.urgency === 'overdue').length, `${ten}: summary.overdue = số dòng quá hạn`);
    assert(w.summary.today === w.dong.filter((x: any) => x.urgency === 'today').length, `${ten}: summary.today = số dòng hôm nay`);
  };

  check('GOP-2 · myWork: `dong` phủ đúng mọi việc; summary (badge) đếm dòng — GVCN, GVBM, QL (Của tôi + Của GV), xem một GV', () => {
    const gvcn = loadPrincipal(7), gvbm = loadPrincipal(9), ql = loadPrincipal(2);
    kiemDong(mywork.myWork(gvcn), 'GVCN 7');
    kiemDong(mywork.myWork(gvbm), 'GVBM 9');
    kiemDong(mywork.myWork(ql), 'Head 2');
    kiemDong(mywork.myWork(ql, { nguoi: 'tat-ca' }), 'Head 2 tất cả');
    kiemDong(mywork.viecCuaNguoi(ql, 7), 'Head xem GV 7');
  });

  check('GOP-3 · số dòng giảm trên DB test (GVCN 7, QL 2) — in trước/sau; số đo seed 14/09 sạch ghi ở mô tả PR', () => {
    for (const id of [7, 2, 9]) {
      const w = mywork.myWork(loadPrincipal(id));
      console.log(`    userId ${id}: ${w.items.length} việc → ${w.dong.length} dòng`);
      if (id !== 9) assert(w.dong.length < w.items.length, `userId ${id}: phải giảm`);
    }
  });
}
