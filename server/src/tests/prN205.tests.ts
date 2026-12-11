/**
 * PHÉP KIỂM N205 (báo cáo rà soát ngoài sau #2857, chủ SP 11/12 — `docs/superpowers/specs/2026-12-11-gon-tuyen-viec/bao-cao-ngoai-2857.md`):
 *  A01 · trả lại cả lần: chi tiết lần chưa tải → không gửi (không rơi sang nhánh một vi phạm với thân rỗng)
 *  A02 · gõ thêm trong lúc lưu → nháp mới không bị bỏ (chỉ bỏ nháp đúng bản máy chủ đã nhận)
 *  A03 · lưu một phần → dòng đã lưu hiện bản máy chủ trả về (không về bản cũ), dòng lỗi giữ nháp
 *  A04 · sửa vi phạm kiểm phiên bản `capNhatLuc`: bản cũ → 409 kèm bản mới, không lịch sử / nhật ký / tin; gửi lại có sửa cũng vậy
 *  A05 · nhập HV: cùng khoá + khác dữ liệu → 409 (không trả kết quả lô cũ như lô mới); cùng dữ liệu → kết quả cũ; bản ghi cũ không dấu vân tay vẫn chạy
 *  A06 · xem trước nhập HV: phản hồi / lỗi của lượt cũ (về sau lượt mới, đổi trong lúc chờ, đóng panel) không đè lượt mới
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrN205Tests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, TODAY, P, classId, addDays } = t as any;
  console.log('\nN205 · báo cáo rà soát ngoài: nháp Trả lại · phiên bản vi phạm · khoá nhập HV · xem trước');

  const intake: any = await import('../classes/intake.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const tl: any = await import('../yThuc/traLai.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const lc: any = await import('../../../web/src/lib/luuChac.ts');
  const tn: any = await import('../../../web/src/modules/congViec/traLaiNhap.ts');
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const loi = (fn: () => unknown): any => { try { fn(); return null; } catch (e: any) { return e; } finally { xoaNho(); } };
  const lop = classId('MB FT 101');
  const gvcn = P.coreTeacher;
  const tvv = loadPrincipal(accounts.createAccount(P.admin, {
    email: `n205.tvv${accounts.EMAIL_SUFFIX}`, password: 'matkhau-n205-tvv', fullName: 'N205 TVV', roles: [{ role: 'consultant', branches: ['MB'] }],
  }).userId as number);
  let dem = 0;
  const moiEm = (): number => {
    const ten = `N205 HV ${++dem}-${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `n205-${ten}` } as any);
    const st = mot('SELECT id FROM students WHERE full_name = ?', ten);
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv.userId, st.id);
    return st.id as number;
  };
  const viPham = (sid: number) =>
    viol.recordViolation(P.w1Teacher, { studentId: sid, category: 'conduct', ten: 'Nói chuyện riêng trong giờ', occurredOn: addDays(TODAY, -2) }).violation.id as number;
  const ban = (vid: number) => { const r = mot('SELECT updated_at, created_at FROM violations WHERE id = ?', vid); return (r.updated_at ?? r.created_at) as string; };
  const soLs = (vid: number) => mot('SELECT COUNT(*) n FROM violation_history WHERE violation_id = ?', vid).n as number;
  const soNk = (vid: number) => mot("SELECT COUNT(*) n FROM audit_logs WHERE entity_type = 'violation' AND entity_id = ? AND action = 'violation.edit'", vid).n as number;

  /* ---------- A01–A03: web, hàm thuần của panel Trả lại ---------- */
  check('N205 A01 · cả lần mà chi tiết lần chưa tải / tải lỗi → "cho" (không gửi, không xoá nháp); tải rồi → cả lần; một vi phạm → một', () => {
    assert(tn.duongGuiSua(true, false) === 'cho', `cả lần, chưa tải: ${tn.duongGuiSua(true, false)}`);
    assert(tn.duongGuiSua(true, true) === 'ca-lan' && tn.duongGuiSua(false, false) === 'mot', 'đường gửi khi đã đủ dữ liệu');
  });

  check('N205 A02 · lưu xong bản A mà ô đã là bản B (gõ trong lúc lưu) → nháp B còn; ô vẫn là A → bỏ nháp', () => {
    const a = { ngay: '2026-12-01', ten: 'Bản A', moTa: '' };
    const giu = tn.boNhapDaGui({ 1: { ...a, ten: 'Bản B' }, 2: { ngay: '2026-12-01', ten: 'Khác', moTa: '' } }, 1, a);
    assert(giu[1]?.ten === 'Bản B' && giu[2]?.ten === 'Khác', `mất nháp gõ trong lúc lưu: ${JSON.stringify(giu)}`);
    const bo = tn.boNhapDaGui({ 1: { ...a } }, 1, a);
    assert(!(1 in bo), `nháp đúng bản đã gửi chưa bỏ: ${JSON.stringify(bo)}`);
  });

  check('N205 A03 · dòng 1 lưu được (dòng 2 lỗi): dòng 1 hiện bản máy chủ trả về; tải lại lần (bản mới hơn) thì theo bản tải', () => {
    const goc = { id: 1, ten: 'Tên gốc 1', moTa: '', occurredOn: '2026-12-01', skills: [], createdAt: '2026-12-01T01:00:00.000Z', updatedAt: null };
    const daLuu = { ...goc, ten: 'Đã lưu số 1', updatedAt: '2026-12-11T02:00:00.000Z' };
    assert(tn.banNen(goc, { 1: daLuu }).ten === 'Đã lưu số 1', 'dòng đã lưu vẫn hiện bản cũ');
    const taiLai = { ...goc, ten: 'Người khác sửa sau', updatedAt: '2026-12-11T03:00:00.000Z' };
    assert(tn.banNen(taiLai, { 1: daLuu }).ten === 'Người khác sửa sau', 'bản tải lại mới hơn bị bản lưu cũ che');
    assert(tn.banNen(goc, {}).ten === 'Tên gốc 1', 'không có bản lưu');
  });

  /* ---------- A04: phiên bản khi sửa vi phạm ---------- */
  check('N205 A04-1 · A lưu rồi B lưu bản cũ → 409 kèm bản mới; mô tả A còn; không thêm lịch sử / nhật ký; B lưu lại theo bản mới → được', () => {
    const vid = viPham(moiEm()); xoaNho();
    const b0 = ban(vid);
    viol.editViolation(P.w1Teacher, vid, { description: 'Teacher A new description', capNhatLuc: b0 }); xoaNho();
    const b1 = ban(vid);
    const ls = soLs(vid), nk = soNk(vid);
    const e = loi(() => viol.editViolation(P.w1Teacher, vid, { ten: 'Tên của B', description: '', capNhatLuc: b0 }));
    assert(e?.status === 409, `bản cũ không bị chặn: ${e?.status} ${e?.message}`);
    assert(e.details?.capNhatLuc === b1 && e.details?.moTa === 'Teacher A new description', `409 thiếu bản mới: ${JSON.stringify(e.details)}`);
    const r = mot('SELECT ten, description FROM violations WHERE id = ?', vid);
    assert(r.description === 'Teacher A new description' && r.ten !== 'Tên của B', `ghi đè bản A: ${JSON.stringify(r)}`);
    assert(soLs(vid) === ls && soNk(vid) === nk, `409 vẫn ghi lịch sử / nhật ký: ${soLs(vid)}/${ls} ${soNk(vid)}/${nk}`);
    viol.editViolation(P.w1Teacher, vid, { ten: 'Tên của B', description: 'Teacher A new description', capNhatLuc: e.details.capNhatLuc }); xoaNho();
    assert(mot('SELECT ten FROM violations WHERE id = ?', vid).ten === 'Tên của B', 'lưu theo bản mới không được');
  });

  check('N205 A04-2 · hai lần sửa liền nhau (cùng mili giây được) → phiên bản tăng ngặt; không gửi phiên bản (máy cũ) vẫn sửa được', () => {
    const vid = viPham(moiEm()); xoaNho();
    viol.editViolation(P.w1Teacher, vid, { description: 'Lần một', capNhatLuc: ban(vid) }); xoaNho();
    const b1 = ban(vid);
    viol.editViolation(P.w1Teacher, vid, { description: 'Lần hai', capNhatLuc: b1 }); xoaNho();
    assert(ban(vid) > b1, `phiên bản không tăng: ${b1} → ${ban(vid)}`);
    viol.editViolation(P.w1Teacher, vid, { description: 'Không gửi phiên bản' }); xoaNho();
    assert(mot('SELECT description FROM violations WHERE id = ?', vid).description === 'Không gửi phiên bản', 'thân không có capNhatLuc bị chặn');
  });

  check('N205 A04-3 · gửi lại có sửa với bản cũ → 409, yêu cầu còn mở, không tin TVV; theo bản mới → đóng "đã sửa"', () => {
    const vid = viPham(moiEm()); xoaNho();
    const b0 = ban(vid);
    const r = tl.traLai(tvv, { violationId: vid, lyDo: 'Ghi rõ HV làm gì trong giờ học' }).id as number; xoaNho();
    viol.editViolation(P.w1Teacher, vid, { description: 'Người khác vừa sửa', capNhatLuc: b0 }); xoaNho();
    const tin = mot('SELECT COUNT(*) n FROM notifications').n;
    const e = loi(() => tl.guiLaiTraLai(gvcn, r, { sua: { ten: 'Nói chuyện riêng trong giờ', description: '', capNhatLuc: b0 } }));
    assert(e?.status === 409, `gửi lại bản cũ không bị chặn: ${e?.status} ${e?.message}`);
    assert(mot('SELECT trang_thai FROM vi_pham_tra_lai WHERE id = ?', r).trang_thai === 'mo', 'yêu cầu bị đóng dù 409');
    assert(mot('SELECT description FROM violations WHERE id = ?', vid).description === 'Người khác vừa sửa', 'ghi đè bản mới');
    assert(mot('SELECT COUNT(*) n FROM notifications').n === tin, 'có tin dù 409');
    tl.guiLaiTraLai(gvcn, r, { sua: { ten: 'Nói chuyện riêng trong giờ', description: 'Bản B sau khi xem', capNhatLuc: e.details.capNhatLuc } }); xoaNho();
    assert(mot('SELECT trang_thai FROM vi_pham_tra_lai WHERE id = ?', r).trang_thai === 'xong', 'gửi lại theo bản mới không đóng yêu cầu');
  });

  /* ---------- A05: khoá idempotency nhập HV ---------- */
  check('N205 A05-1 · cùng khoá: cùng dữ liệu → kết quả cũ, không thêm trùng; khác dữ liệu → 409 (kèm kết quả lô trước), không thêm', () => {
    const k = `n205-a05-${Math.random().toString(36).slice(2, 8)}`;
    const ten = (x: string) => `N205 Audit ${x} ${k}`;
    const lo = (x: string) => ({ classId: lop, rows: [{ fullName: ten(x), target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: k });
    const a = lo('Alpha');
    const r1 = intake.commitIntake(P.admin, a); xoaNho();
    const r2 = intake.commitIntake(P.admin, a); xoaNho();
    assert(r1.added === 1 && JSON.stringify(r2) === JSON.stringify(r1), `thử lại cùng dữ liệu: ${JSON.stringify(r2)}`);
    assert(mot('SELECT COUNT(*) n FROM students WHERE full_name = ?', ten('Alpha')).n === 1, 'thêm trùng Alpha');
    const e = loi(() => intake.commitIntake(P.admin, lo('Beta')));
    assert(e?.status === 409, `khác dữ liệu cùng khoá vẫn trả kết quả cũ: ${e?.status ?? 'không lỗi'}`);
    assert(e.details?.loTruoc?.added === 1 && JSON.stringify(e.details.loTruoc.hangDaThem) === '[1]', `409 thiếu kết quả lô trước: ${JSON.stringify(e.details)}`);
    assert(mot('SELECT COUNT(*) n FROM students WHERE full_name = ?', ten('Beta')).n === 0, 'Beta được thêm dưới khoá cũ');
    const dao = { ...a, rows: [...a.rows, { fullName: ten('Gamma'), target: 7, email: emailThu(), dob: '2010-01-01' }] };
    assert(loi(() => intake.commitIntake(P.admin, dao))?.status === 409, 'thêm dòng cùng khoá không bị chặn');
  });

  check('N205 A05-2 · bản ghi khoá cũ (trước N205, không dấu vân tay) → vẫn trả kết quả cũ như trước', () => {
    const k = `n205-cu-${Math.random().toString(36).slice(2, 8)}`;
    const cu = { added: 1, skipped: 0, failed: [], studentIds: [999999], hangDaThem: [1], mt: { soEm: 0, soLuotLichSu: 0, soEmCoLichSu: 0, luotLichSuDau: null } };
    conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(`intake:${P.admin.userId}:${lop}:${k}`, JSON.stringify(cu), new Date().toISOString());
    const r = intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: `N205 Cu ${k}`, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: k }); xoaNho();
    assert(JSON.stringify(r) === JSON.stringify(cu), `bản ghi cũ: ${JSON.stringify(r)}`);
  });

  /* ---------- A06: xem trước nhập HV theo lượt ---------- */
  const hua = <T,>() => { let tra!: (v: T) => void; let tu!: (e: unknown) => void; const p = new Promise<T>((r, j) => { tra = r; tu = j; }); return { p, tra, tu }; };
  const cho = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const dung = () => {
    const goi: { x: string; h: ReturnType<typeof hua<string>> }[] = [];
    const nhan: string[] = [];
    const baoLoi: string[] = [];
    const xt = lc.taoXemTruoc((x: string) => { const h = hua<string>(); goi.push({ x, h }); return h.p; }, (r: string) => nhan.push(r), (e: any) => baoLoi.push(String(e?.message ?? e)), 5);
    return { goi, nhan, baoLoi, xt };
  };

  await checkAsync('N205 A06-1 · lượt B về trước, lượt A về sau → chỉ nhận B; lỗi của A không báo', async () => {
    const { goi, nhan, baoLoi, xt } = dung();
    xt.doi('A'); await cho(20);
    xt.doi('B'); await cho(20);
    assert(goi.length === 2, `số lần gọi ${goi.length}`);
    goi[1].h.tra('kq B'); await cho(0);
    goi[0].h.tra('kq A'); await cho(0);
    assert(JSON.stringify(nhan) === '["kq B"]', `nhận: ${JSON.stringify(nhan)}`);
    const x2 = dung();
    x2.xt.doi('A'); await cho(20);
    x2.xt.doi('B'); await cho(20);
    x2.goi[0].h.tu(new Error('lỗi A')); await cho(0);
    assert(!x2.baoLoi.length, `toast lỗi của lượt cũ: ${x2.baoLoi}`);
  });

  await checkAsync('N205 A06-2 · đổi đầu vào trong lúc chờ 400 ms → phản hồi lượt trước về lúc đó bị bỏ; đóng panel → mọi phản hồi bị bỏ', async () => {
    const { goi, nhan, xt } = dung();
    xt.doi('A'); await cho(20);
    xt.doi('B');               // chưa tới lượt gọi B
    goi[0].h.tra('kq A'); await cho(0);
    assert(!nhan.length, `nhận phản hồi cũ trong lúc chờ: ${nhan}`);
    await cho(20);
    xt.huy();
    goi[1].h.tra('kq B'); await cho(0);
    assert(!nhan.length, `nhận phản hồi sau khi đóng: ${nhan}`);
    await cho(20);
    assert(goi.length === 2, `gọi thêm sau khi đóng: ${goi.length}`);
  });

  check('N205 A07 · phiên đang dùng (chưa hết) mà máy chủ trả người / góc nhìn khác (tab khác đăng nhập) → "doi-nguoi"; cùng người → phiên mới', () => {
    const x = { authenticated: true, user: { id: 7 }, gocNhin: { dangChon: null } };
    assert(lc.phienSauKhiTai(x, { authenticated: true, user: { id: 23 }, gocNhin: { dangChon: null } }) === 'doi-nguoi', 'đổi người ở tab khác không tải lại trang');
    assert(lc.phienSauKhiTai(x, { authenticated: true, user: { id: 7 }, gocNhin: { dangChon: 'gv' } }) === 'doi-nguoi', 'đổi góc nhìn ở tab khác không tải lại trang');
    const cung = lc.phienSauKhiTai(x, { authenticated: true, user: { id: 7 }, gocNhin: { dangChon: null }, demoDate: 'moi' });
    assert(cung !== 'doi-nguoi' && cung.demoDate === 'moi', `cùng người phải nhận phiên mới: ${JSON.stringify(cung)}`);
  });

  await checkAsync('N205 A08 · tắt đẩy: bỏ đăng ký tại máy LỖI (máy chủ cũng lỗi) → chưa tắt (false); bỏ được dù máy chủ lỗi → tắt; không có đăng ký → tắt', async () => {
    /* `tatDay` (dayTin.ts, có DOM — phép kiểm máy chủ không nạp được) gọi đúng hàm này rồi chỉ xoá dấu + báo "chưa bật" khi nó trả true. */
    const { boDangKyMay } = await import('../../../web/src/lib/boDangKy.ts');
    let boLoi = true, goiHuy = 0;
    const dk = { endpoint: 'https://day.test/1', unsubscribe: async () => { if (boLoi) throw new Error('máy chặn'); return true; } };
    const huy = async () => { goiHuy++; throw new TypeError('mất mạng'); };
    assert(await boDangKyMay(dk, huy) === false, 'bỏ đăng ký tại máy lỗi mà vẫn báo đã tắt');
    boLoi = false;
    assert(await boDangKyMay(dk, huy) === true && goiHuy === 2, 'bỏ được tại máy (máy chủ lỗi) phải coi là đã tắt');
    assert(await boDangKyMay(null, huy) === true && goiHuy === 2, 'không có đăng ký: tắt, không gọi máy chủ');
  });
}
