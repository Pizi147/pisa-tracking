/**
 * PHÉP KIỂM N159 (chủ SP 09/12 — Luồng D `thiet-ke/v35/vi-pham-ghi-chu.md`, máy chủ): Sửa CẢ LẦN xử lý một lần lưu (vi phạm vào / ra · ghi chú · tệp bỏ) + 409 khi lần
 * vừa bị sửa (x9) + Hoàn tác 60 giây · việc "Sửa lần xử lý" (TVV trả lại cả lần): lưu = gửi lại, không sửa gì → 400, sai lần → 400, người ngoài → 403 ·
 * Báo PH bổ sung (x8): sinh khi TVV đã báo, gộp, rời, đóng, chuông khi bỏ vi phạm đã báo · mốc mở panel (`mo_luc`): vi phạm ghi lúc panel mở không bị tính là bỏ ra.
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrN159Tests(t: YThucTestKit) {
  const { checkAsync, check, assert, conn, TODAY, P, classId, addDays } = t as any;
  console.log('\nN159 · sửa cả lần xử lý · trả lại cả lần · Trao đổi với PH bổ sung · mốc mở panel');

  const intake: any = await import('../classes/intake.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const tl: any = await import('../yThuc/traLai.ts');
  const bp: any = await import('../yThuc/baoPhTvv.ts');
  const tt: any = await import('../yThuc/trangThai.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { createApp } = await import('../app.ts');
  const nc: any = await import('../platform/nguCanhRequest.ts');
  const { TRAN_SUA_LAN } = await import('./tocDoDuong.ts');
  const hang = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const ma = (fn: () => unknown): number => { try { fn(); return 200; } catch (e: any) { return e.status ?? 500; } finally { xoaNho(); } };
  const gvbm = P.w1Teacher; const gvcn = P.coreTeacher;
  const lop = classId('MB FT 101');
  let soTk = 0;
  const taiKhoan = (ten: string, role: string) => loadPrincipal(accounts.createAccount(P.admin, {
    email: `n159.${ten}.${++soTk}${accounts.EMAIL_SUFFIX}`, password: `matkhau-n159-${ten}`, fullName: `N159 ${ten.toUpperCase()}`, roles: [{ role, branches: ['MB'] }],
  }).userId as number);
  const tvv = taiKhoan('tvv', 'consultant'); const gvKhac = taiKhoan('gv', 'teacher');
  let dem = 0;
  const moiEm = (): number => {
    const ten = `N159 HV ${++dem}-${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `n159-${ten}` } as any);
    const st = mot('SELECT id FROM students WHERE full_name = ?', ten);
    boLichTuTao(conn, mot("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", st.id).id);
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv.userId, st.id);
    return st.id as number;
  };
  const viPham = (sid: number, ngay = -1) => viol.recordViolation(gvbm, { studentId: sid, category: 'conduct', ten: 'Nói chuyện riêng trong giờ', occurredOn: addDays(TODAY, ngay) }).violation.id as number;
  const xuLy = (sid: number, vids: number[], moLuc?: string) => {
    const m = xu.xacNhanXuLy(gvcn, sid, { violationIds: vids, performedOn: TODAY, performerName: null, note: 'Nhắc nhở HV sau giờ học, HV hứa sửa', moLuc });
    xoaNho();
    return { mid: m.id as number, bp: mot('SELECT id FROM viec_bao_ph WHERE measure_id = ?', m.id).id as number };
  };
  const lan = (mid: number) => mot('SELECT * FROM discipline_measures WHERE id = ?', mid);
  const vpLan = (mid: number) => hang('SELECT violation_id FROM measure_violations WHERE measure_id = ? ORDER BY violation_id', mid).map((r) => r.violation_id as number).join();
  const luc = (mid: number) => { const m = lan(mid); return m.updated_at ?? m.created_at; };
  const sua = (p: any, mid: number, b: Record<string, unknown>) => xu.suaLanXuLy(p, mid, { capNhatLuc: luc(mid), ...b });
  const bs = (mid: number) => hang(`SELECT * FROM viec_bao_ph WHERE bao_lai_cua = ? AND vi_pham_them IS NOT NULL ORDER BY id`, mid);
  const daBao = (id: number) => { bp.ghiKetQuaBaoPh(tvv, { viecIds: [id], ketQua: 'da_bao', ngay: TODAY, ghiChu: 'Đã báo mẹ HV về lần xử lý.' }); xoaNho(); };
  const LY_DO = 'Ghi rõ lần xử lý này gồm những vi phạm nào';
  const lui = (mid: number) => conn.prepare(`UPDATE ghi_dao SET luc = ? WHERE loai = 'xu_ly.sua_lan' AND doi_tuong_id = ?`).run(new Date(Date.now() - 61_000).toISOString(), mid);

  check('N159-1 · Sửa cả lần: thêm vi phạm mới + bỏ một + ghi chú trong MỘT lần lưu; capNhatLuc cũ / thiếu → 409 không đổi gì; Hoàn tác về như trước, người khác / quá 60 giây → 400', () => {
    const sid = moiEm();
    const [a, b] = [viPham(sid, -2), viPham(sid, -3)];
    const c = viPham(sid, -1);   // N384 luật 15: mục chờ từ trước lần xử lý không tự vào lần (mục ghi SAU mới tự vào)
    const { mid } = xuLy(sid, [a, b]);
    assert(vpLan(mid) === [a, b].sort((x, y) => x - y).join(), `vi phạm đang chờ không tự vào lần: ${vpLan(mid)}`);
    const cu = luc(mid);
    assert(ma(() => xu.suaLanXuLy(gvcn, mid, { violationIds: [a, c] })) === 409, 'thiếu capNhatLuc → 409');
    assert(ma(() => xu.suaLanXuLy(gvcn, mid, { violationIds: [a, c], capNhatLuc: '2020-01-01T00:00:00.000Z' })) === 409 && vpLan(mid) === [a, b].sort((x, y) => x - y).join(), 'lệch → 409, không đổi');
    const v = sua(gvcn, mid, { violationIds: [a, c], note: 'Gặp riêng HV, HV đã nhận lỗi và hứa sửa' }); xoaNho();
    assert(vpLan(mid) === [a, c].sort((x, y) => x - y).join() && lan(mid).note === 'Gặp riêng HV, HV đã nhận lỗi và hứa sửa' && v.capNhatLuc !== cu && v.capNhatLuc === luc(mid), `sau sửa: ${vpLan(mid)} · ${lan(mid).note}`);
    assert(!!mot(`SELECT 1 FROM violations WHERE id = ? AND khoi_phuc_luc IS NOT NULL`, b), 'vi phạm bỏ ra về cụm chờ từ lúc này (khoi_phuc_luc)');
    assert(hang(`SELECT 1 FROM violation_history WHERE violation_id = ? AND field = 'measure'`, c).length === 1, 'lịch sử vi phạm thêm');
    assert(!bs(mid).length, 'Trao đổi với PH chưa xong → không việc bổ sung');
    assert(ma(() => sua(gvcn, mid, { violationIds: [] })) === 400, 'bỏ hết → 400');
    assert(ma(() => xu.hoanTacSuaLan(P.mbManager, mid)) === 400, 'người khác không Hoàn tác');
    xu.hoanTacSuaLan(gvcn, mid); xoaNho();
    assert(vpLan(mid) === [a, b].sort((x, y) => x - y).join() && lan(mid).note === 'Nhắc nhở HV sau giờ học, HV hứa sửa' && luc(mid) === cu, `Hoàn tác: ${vpLan(mid)} · ${lan(mid).note}`);
    assert(!mot(`SELECT 1 FROM violations WHERE id = ? AND khoi_phuc_luc IS NOT NULL`, b) && !hang(`SELECT 1 FROM violation_history WHERE violation_id = ? AND field = 'measure'`, c).length, 'Hoàn tác gỡ mốc + lịch sử');
    assert(ma(() => xu.hoanTacSuaLan(gvcn, mid)) === 400, 'đã hoàn tác → không còn bản ghi');
    sua(gvcn, mid, { violationIds: [a, b, c] }); xoaNho(); lui(mid);
    assert(ma(() => xu.hoanTacSuaLan(gvcn, mid)) === 400 && vpLan(mid).split(',').length === 3, 'quá 60 giây → 400');
    assert(ma(() => sua(gvKhac, mid, { violationIds: [a] })) === 403, 'GV ngoài lớp → 403');
  });

  check('N159-2 · Trao đổi với PH bổ sung: TVV đã báo → thêm vi phạm sinh việc chỉ gồm vi phạm thêm; thêm nữa gộp; bỏ vi phạm thêm rời / hết thì đóng; bỏ vi phạm đã báo → TVV một tin để biết (N503, thay PR-TB2); Hoàn tác gỡ việc', () => {
    const sid = moiEm();
    const [a, b] = [viPham(sid, -3), viPham(sid, -4)];
    const x = xuLy(sid, [a, b]);
    daBao(x.bp);
    const c = viPham(sid, -2); const d2 = viPham(sid, -1);
    sua(gvcn, x.mid, { violationIds: [a, b, c] }); xoaNho();
    let ds = bs(x.mid);
    assert(ds.length === 1 && ds[0].trang_thai === 'mo' && ds[0].vi_pham_them === JSON.stringify([c]) && ds[0].measure_id === null && / bổ sung$/.test(ds[0].nhan), `sinh việc: ${JSON.stringify(ds)}`);
    assert(bp.viPhamThem(ds[0].vi_pham_them).join() === String(c), 'viPhamThem đọc JSON');
    xu.hoanTacSuaLan(gvcn, x.mid); xoaNho();
    assert(!bs(x.mid).length && vpLan(x.mid).split(',').length === 2, 'Hoàn tác gỡ việc bổ sung');
    sua(gvcn, x.mid, { violationIds: [a, b, c] }); xoaNho();
    sua(gvcn, x.mid, { violationIds: [a, b, c, d2] }); xoaNho();
    ds = bs(x.mid);
    assert(ds.length === 1 && JSON.parse(ds[0].vi_pham_them).sort().join() === [c, d2].sort().join(), `gộp: ${JSON.stringify(ds)}`);
    sua(gvcn, x.mid, { violationIds: [a, b, d2] }); xoaNho();
    assert(bs(x.mid)[0].vi_pham_them === JSON.stringify([d2]), 'bỏ vi phạm thêm → rời việc');
    sua(gvcn, x.mid, { violationIds: [a, b] }); xoaNho();
    ds = bs(x.mid);
    assert(ds.length === 1 && ds[0].trang_thai === 'bo' && ds[0].bo_ly_do === 'system_bo_sung_rut', `hết vi phạm thêm → đóng: ${JSON.stringify(ds)}`);
    sua(gvcn, x.mid, { violationIds: [a] }); xoaNho();
    const tin = hang(`SELECT user_id, title FROM notifications WHERE dedup_key >= ? AND dedup_key < ?`, `sua-lan:${x.mid}:`, `sua-lan:${x.mid};`);
    assert(tin.filter((r) => /^GVCN bỏ 1 vi phạm khỏi /.test(r.title)).length === 1 && tin.length === 1, `N503: bỏ vi phạm đã báo → một tin: ${JSON.stringify(tin)}`);
    xu.hoanTacSuaLan(gvcn, x.mid); xoaNho();
    assert(!hang(`SELECT 1 FROM notifications WHERE dedup_key >= ? AND dedup_key < ?`, `sua-lan:${x.mid}:`, `sua-lan:${x.mid};`).length, 'Hoàn tác gỡ chuông');
  });

  check('N159-3 · việc Sửa lần xử lý (TVV trả lại cả lần): lưu = gửi lại (yêu cầu xong "đã sửa", Trao đổi với PH hết dừng); không sửa gì → 400; yêu cầu lần khác → 400; GV ngoài → 403; Hoàn tác mở lại yêu cầu', () => {
    const sid = moiEm();
    const [a, b] = [viPham(sid, -3), viPham(sid, -2)];
    const x = xuLy(sid, [a, b]);
    const sid2 = moiEm(); const x2 = xuLy(sid2, [viPham(sid2, -1)]);
    const r = tl.traLai(tvv, { measureId: x.mid, lyDo: LY_DO }).id as number; xoaNho();
    const r2 = tl.traLai(tvv, { measureId: x2.mid, lyDo: LY_DO }).id as number; xoaNho();
    const dung = () => mot('SELECT tra_lai_id FROM viec_bao_ph WHERE id = ?', x.bp).tra_lai_id;
    const yc = () => mot('SELECT * FROM vi_pham_tra_lai WHERE id = ?', r);
    assert(dung() === r, `Trao đổi với PH dừng: ${dung()}`);
    /* PR-87 (N298): chưa sửa gì → hỏi "Chưa sửa gì, vẫn gửi?" (409, không ghi gì) thay cho 400. */
    assert(ma(() => sua(gvcn, x.mid, { violationIds: [a, b], traLaiId: r })) === 409 && dung() === r, 'không sửa gì → 409 hỏi, không gửi lại');
    assert(ma(() => sua(gvcn, x.mid, { violationIds: [a], traLaiId: r2 })) === 400, 'yêu cầu của lần khác → 400');
    assert(ma(() => sua(gvKhac, x.mid, { violationIds: [a], traLaiId: r })) === 403, 'GV ngoài → 403');
    sua(gvcn, x.mid, { violationIds: [a], traLaiId: r }); xoaNho();
    assert(yc().trang_thai === 'xong' && yc().ket_qua === 'da_sua' && dung() === null && vpLan(x.mid) === String(a), `gửi lại: ${JSON.stringify(yc())} · dừng ${dung()}`);
    assert(hang('SELECT 1 FROM notifications WHERE dedup_key = ? AND user_id = ?', `tra-lai-kq:${r}`, tvv.userId).length === 1, 'TVV nhận tin đã sửa');
    assert(ma(() => sua(gvcn, x.mid, { violationIds: [a, b], traLaiId: r })) === 409, 'yêu cầu đã xong → 409');
    xu.hoanTacSuaLan(gvcn, x.mid); xoaNho();
    assert(yc().trang_thai === 'mo' && dung() === r && vpLan(x.mid) === [a, b].sort((m, n) => m - n).join()
      && !hang('SELECT 1 FROM notifications WHERE dedup_key = ?', `tra-lai-kq:${r}`).length, `Hoàn tác mở lại yêu cầu: ${JSON.stringify(yc())}`);
  });

  check('N159-4 · mốc mở panel (`mo_luc`): vi phạm ghi lúc panel đang mở không bị lần xử lý tính là bỏ ra; không gửi mốc → như cũ (theo lúc lưu); mốc sai dạng / tương lai', () => {
    const iso = (ms: number) => new Date(Date.now() - ms).toISOString();
    const [truoc, mo, sau] = [iso(3_600_000), iso(1_800_000), iso(600_000)];
    const dat = (id: number, l: string) => conn.prepare('UPDATE violations SET created_at = ? WHERE id = ?').run(l, id);
    const hai = (s: number) => { const a = viPham(s, -3), b = viPham(s, -2); dat(a, truoc); dat(b, sau); return [a, b]; };
    const s1 = moiEm(), s2 = moiEm();
    const [a1, b1] = hai(s1), [a2, b2] = hai(s2);
    const m1 = xuLy(s1, [a1], mo).mid; xuLy(s2, [a2]);
    assert(lan(m1).mo_luc === mo, `lưu mốc: ${lan(m1).mo_luc}`);
    xoaNho();
    /* Lần xử lý ghi theo giờ máy (`created_at`) — xem trạng thái 20 ngày sau NGÀY GHI đó (TODAY của bộ kiểm có thể khác giờ máy). */
    const em = (s: number) => tt.trangThaiYThuc([s], addDays(String(lan(m1).created_at).slice(0, 10), 20)).get(s);
    assert(em(s1).viPham.get(b1).t !== 'da_ghi_nhan', `ghi lúc panel mở → không bỏ ra: ${JSON.stringify(em(s1).viPham.get(b1))}`);
    assert(em(s2).viPham.get(b2).t === 'da_ghi_nhan', `không mốc → bị bỏ ra (Lịch sử sau 14 ngày): ${JSON.stringify(em(s2).viPham.get(b2))}`);
    assert(xu.kiemMoLuc('abc') === null && xu.kiemMoLuc(42) === null && xu.kiemMoLuc('2999-01-01T00:00:00.000Z') <= new Date().toISOString(), 'sai dạng → null, tương lai → bây giờ');
  });

  check('N159-6 · x9 phía TVV: panel Trao đổi với PH mang mốc sửa lần xử lý (`xuLyLuc`); GVCN vừa sửa lần → TVV ghi 409 "Lần xử lý vừa được sửa — mở lại."; mốc mới → ghi được', () => {
    const sid = moiEm();
    const a = viPham(sid, -2); const c = viPham(sid, -1);
    const x = xuLy(sid, [a]);
    const xem = bp.xemViecBaoPh(tvv, x.bp); xoaNho();
    assert(xem.xuLyLuc === vpLan(x.mid), `xuLyLuc: ${xem.xuLyLuc}`);
    /* PTA rà #2783 P3: sửa ghi chú (không đổi vi phạm) không làm TVV 409 giả */
    xu.suaXuLy(gvcn, x.mid, { note: 'Nhắc nhở HV sau giờ học, HV hứa sửa — ghi thêm' }); xoaNho();
    assert(bp.xemViecBaoPh(tvv, x.bp).xuLyLuc === xem.xuLyLuc, 'sửa ghi chú → mốc giữ'); xoaNho();
    sua(gvcn, x.mid, { violationIds: [a, c] }); xoaNho();
    const ghi = (moc: string) => bp.ghiKetQuaBaoPh(tvv, { viecIds: [x.bp], ketQua: 'da_bao', ngay: TODAY, ghiChu: 'Đã báo mẹ HV về lần xử lý.', xuLyLuc: moc });
    let loi: any = null; try { ghi(xem.xuLyLuc); } catch (e) { loi = e; } finally { xoaNho(); }
    assert(loi?.status === 409 && loi.message === 'Lần xử lý vừa được sửa — mở lại.' && mot('SELECT trang_thai FROM viec_bao_ph WHERE id = ?', x.bp).trang_thai === 'mo', `lệch: ${loi?.status} ${loi?.message}`);
    const moi = bp.xemViecBaoPh(tvv, x.bp); xoaNho();
    assert(moi.boiCanh.viPham.length === 2, `mở lại thấy vi phạm thêm: ${moi.boiCanh.viPham.length}`);
    assert(ma(() => ghi(moi.xuLyLuc)) === 200 && mot('SELECT trang_thai FROM viec_bao_ph WHERE id = ?', x.bp).trang_thai === 'xong', 'mốc mới → ghi được');
  });

  await checkAsync('N159-5 · HTTP: PUT /discipline-measures/:id/lan lệch mốc → 409 "Lần xử lý vừa được sửa — mở lại."; đúng mốc → 200 + capNhatLuc mới; POST …/lan/hoan-tac → 200', async () => {
    const may = createApp().listen(0);
    try {
      const cong = (may.address() as any).port as number;
      const res0 = await fetch(`http://127.0.0.1:${cong}/api/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: gvcn.userId }) });
      const cookie = (res0.headers.get('set-cookie') ?? '').split(';')[0];
      const goi = async (method: string, url: string, body?: unknown) => {
        const res = await fetch(`http://127.0.0.1:${cong}/api${url}`, { method, headers: { 'content-type': 'application/json', cookie }, body: body === undefined ? undefined : JSON.stringify(body) });
        return { status: res.status, json: await res.json().catch(() => null) as any };
      };
      const sid = moiEm(); const a = viPham(sid, -2); const c = viPham(sid, -1);
      const { mid } = xuLy(sid, [a]);
      const xem = await goi('GET', `/y-thuc/xu-ly/${mid}`);
      assert(xem.status === 200 && xem.json.capNhatLuc === luc(mid), `GET có capNhatLuc: ${xem.json?.capNhatLuc}`);
      const sai = await goi('PUT', `/discipline-measures/${mid}/lan`, { violationIds: [a, c], capNhatLuc: '2020-01-01T00:00:00.000Z' });
      assert(sai.status === 409 && sai.json?.error === 'Lần xử lý vừa được sửa — mở lại.', `${sai.status} ${sai.json?.error}`);
      const dung = await goi('PUT', `/discipline-measures/${mid}/lan`, { violationIds: [a, c], capNhatLuc: xem.json.capNhatLuc });
      assert(dung.status === 200 && dung.json.capNhatLuc !== xem.json.capNhatLuc && dung.json.viPham.length === 2, `${dung.status} ${dung.json?.error}`);
      const ht = await goi('POST', `/discipline-measures/${mid}/lan/hoan-tac`);
      assert(ht.status === 200 && ht.json.viPham.length === 1, `${ht.status} ${ht.json?.error}`);
    } finally { may.close(); }
  });

  check('N159-8 · x4 đổi bậc: Sửa lần đã xử lý mà đổi bậc → đề xuất thay thế chờ Head (lần cũ giữ, vẫn tính bậc); gửi lại → đề xuất cũ tự rút; Head từ chối → không mất gì; duyệt → lần mới thay, lần cũ thay_the, TVV có việc báo PH bậc mới; Huỷ quyết định → về như trước; lưu giữ bậc / thu hồi → đề xuất rút', () => {
    const bacEm = (sid: number) => tt.trangThaiYThuc([sid], TODAY).get(sid).bac as number;
    const the = (id: number) => mot(`SELECT * FROM yeu_cau_duyet WHERE loai = 'y_thuc' AND doi_tuong_id = ? ORDER BY id DESC LIMIT 1`, id);
    const thay = (mid: number) => mot(`SELECT * FROM discipline_measures WHERE thay_cho = ? AND status = 'cho_duyet'`, mid);
    const sid = moiEm(); const a = viPham(sid, -3); const b = viPham(sid, -2); const c = viPham(sid, -1);
    const x = xuLy(sid, [a, b]);
    const m0 = lan(x.mid);
    assert(m0.kind === 'report_1' && bacEm(sid) === 1, `lần đầu: ${m0.kind} bậc ${bacEm(sid)}`);
    assert(ma(() => sua(gvcn, x.mid, { violationIds: [a, b], kind: 'khong_co' })) === 400, 'bậc lạ → 400');
    sua(gvcn, x.mid, { violationIds: [a, b, c], kind: 'report_2', note: 'Đổi sang RP 1.2 vì HV tái phạm nhiều lần' }); xoaNho();
    const t1 = thay(x.mid);
    assert(t1 && t1.kind === 'report_2' && lan(x.mid).status === 'done' && lan(x.mid).kind === 'report_1' && vpLan(x.mid) === [a, b].sort((p, q) => p - q).join(), 'lần cũ giữ nguyên');
    assert(vpLan(t1.id) === [a, b, c].sort((p, q) => p - q).join() && bacEm(sid) === 1, `đề xuất mang đủ vi phạm, bậc vẫn 1: ${bacEm(sid)}`);
    const y1 = the(t1.id);
    assert(y1.trang_thai === 'cho' && JSON.parse(y1.du_lieu).thayCho === x.mid && JSON.parse(y1.du_lieu).nhanCu, 'thẻ Head có thayCho + tên bậc cũ');
    const v1 = xu.xemXuLy(gvcn, x.mid); xoaNho();
    assert(v1.thayThe?.id === t1.id && xu.xemXuLy(gvcn, t1.id).thayCho === x.mid, 'xem lần: thayThe / thayCho'); xoaNho();
    /* gửi lại → đề xuất cũ tự rút (thẻ đóng tự động), còn một */
    sua(gvcn, x.mid, { violationIds: [a, b, c], kind: 'report_2', note: 'Đổi sang RP 1.2 vì HV tái phạm nhiều lần' }); xoaNho();
    const t2 = thay(x.mid);
    /* PTA rà #2783 P2-3: đề xuất rút giữ dòng (`rut`) — id không bị dòng mới lấy lại */
    assert(t2 && t2.id !== t1.id && lan(t1.id)?.status === 'rut' && lan(t1.id).thay_cho == null && !vpLan(t1.id) && the(t1.id)?.trang_thai === 'tu_dong' && hang('SELECT id FROM discipline_measures WHERE thay_cho = ?', x.mid).length === 1, `đề xuất mới thay đề xuất cũ: ${t2?.id}/${t1.id} cũ ${lan(t1.id)?.status} thẻ ${the(t1.id)?.trang_thai} số ${hang('SELECT id FROM discipline_measures WHERE thay_cho = ?', x.mid).length}`);
    /* Head từ chối → lần cũ nguyên, bậc giữ */
    yc.tuChoiYeuCau(P.mbManager, the(t2.id).id, 'Giữ RP 1.1, chưa cần nâng'); xoaNho();
    assert(lan(t2.id).status === 'tu_choi' && lan(x.mid).status === 'done' && bacEm(sid) === 1, 'từ chối không mất gì');
    /* PTA rà #2783 P2-2: vi phạm thêm của đề xuất bị từ chối không thành Cần xử lý */
    const tC = tt.trangThaiYThuc([sid], TODAY).get(sid).viPham.get(c)?.t;
    assert(!vpLan(t2.id) && tC !== 'can_xu_ly' && tC !== 'qua_han', `từ chối gỡ vi phạm của đề xuất: ${vpLan(t2.id)} · ${tC}`);
    /* gửi lần nữa → Head duyệt → thay */
    daBao(x.bp);
    sua(gvcn, x.mid, { violationIds: [a, b], kind: 'report_2', note: 'Đổi sang RP 1.2 vì HV tái phạm nhiều lần' }); xoaNho();
    const t3 = thay(x.mid);
    /* PTA rà #2783 P1: đề xuất chụp lần cũ → còn chờ thì không đổi riêng lần cũ (Head duyệt sẽ ghi đè) */
    for (const [ten, fn] of [['sửa ghi chú', () => xu.suaXuLy(gvcn, x.mid, { note: 'Ghi chú đổi lúc đề xuất đang chờ' })],
      ['sửa vi phạm', () => xu.suaViPhamXuLy(gvcn, x.mid, { violationIds: [a] })]] as const) {
      let loi: any = null; try { fn(); } catch (e) { loi = e; } finally { xoaNho(); }
      assert(loi?.status === 400 && /đổi bậc đang chờ/.test(loi.message), `${ten} khi chờ đổi bậc: ${loi?.status} ${loi?.message}`);
    }
    yc.duyetYeuCau(P.mbManager, the(t3.id).id); xoaNho();
    const m3 = lan(t3.id);
    assert(m3.status === 'done' && m3.performed_on === m0.performed_on && lan(x.mid).status === 'thay_the' && bacEm(sid) === 2, `duyệt: ${m3.status} · cũ ${lan(x.mid).status} · bậc ${bacEm(sid)}`);
    assert(mot(`SELECT trang_thai FROM viec_bao_ph WHERE measure_id = ?`, t3.id)?.trang_thai === 'mo', 'TVV có việc báo PH bậc mới');
    assert(ma(() => xu.suaViPhamXuLy(gvcn, x.mid, { violationIds: [a] })) === 400 && !xu.xemXuLy(gvcn, x.mid).coTheSua, 'lần đã thay chỉ xem'); xoaNho();
    /* Head huỷ quyết định → lần cũ về done, đề xuất về chờ, việc báo PH mới gỡ */
    yc.huyQuyetDinh(P.mbManager, the(t3.id).id); xoaNho();
    assert(lan(x.mid).status === 'done' && lan(t3.id).status === 'cho_duyet' && !mot('SELECT 1 FROM viec_bao_ph WHERE measure_id = ?', t3.id) && bacEm(sid) === 1, 'huỷ quyết định về như trước');
    /* GVCN lưu giữ bậc cũ → đề xuất rút */
    sua(gvcn, x.mid, { violationIds: [a, b], note: 'Giữ RP 1.1 — ghi chú thêm sau buổi nhắc' }); xoaNho();
    assert(!thay(x.mid) && lan(t3.id).status === 'rut' && the(t3.id).trang_thai === 'tu_dong', 'lưu giữ bậc → rút');
    /* thu hồi lần cũ → đề xuất rút */
    sua(gvcn, x.mid, { violationIds: [a, b], kind: 'report_2', note: 'Đổi sang RP 1.2 vì HV tái phạm nhiều lần' }); xoaNho();
    const t4 = thay(x.mid);
    xu.thuHoiXuLy(gvcn, x.mid, { lyDo: 'Ghi nhầm học viên' }); xoaNho();
    assert(lan(t4.id).status === 'rut' && lan(x.mid).status === 'thu_hoi', 'thu hồi lần cũ → đề xuất rút');
    assert(!tt.trangThaiYThuc([sid], TODAY).get(sid).xuLy.some((m: any) => m.status === 'rut'), 'đề xuất đã rút không vào danh sách lần xử lý');
  });

  check('N159-9 · x4 đổi lên WL (PTA rà #2783 P2-1): bằng chứng ở lần cũ → quá 5 ngày tự chốt được (không đếm tệp của đề xuất = 0)', () => {
    const sid = moiEm(); const a = viPham(sid, -2);
    const x = xuLy(sid, [a]);
    conn.prepare(`INSERT INTO attachments (owner_type, owner_id, kind, url, display_name, uploaded_by, created_at) VALUES ('discipline_measure', ?, 'link', 'https://example.com/thu-canh-cao', 'Thư cảnh cáo', ?, ?)`)
      .run(x.mid, gvcn.userId, new Date().toISOString());
    sua(gvcn, x.mid, { violationIds: [a], kind: 'wl_1', note: 'Đổi sang WL1 — đã gửi thư cảnh cáo cho gia đình' }); xoaNho();
    const t = mot(`SELECT id FROM discipline_measures WHERE thay_cho = ? AND status = 'cho_duyet'`, x.mid);
    conn.prepare(`UPDATE yeu_cau_duyet SET han_duyet = ? WHERE loai = 'y_thuc' AND doi_tuong_id = ? AND trang_thai = 'cho'`).run(addDays(TODAY, -1), t.id);
    xu.quetYThucHetHan(conn, TODAY); xoaNho();
    assert(lan(t.id).status === 'done' && lan(x.mid).status === 'thay_the', `tự chốt: ${lan(t.id).status} · cũ ${lan(x.mid).status}`);
    assert(mot(`SELECT COUNT(*) AS n FROM attachments WHERE owner_type = 'discipline_measure' AND owner_id = ?`, t.id).n === 1, 'tệp sang lần mới');
  });

  check('N159-7 · tốc độ: Sửa cả lần (có Trao đổi với PH bổ sung) · Hoàn tác sửa lần · TVV ghi Trao đổi với PH (kiểm mốc) trong trần (tocDoDuong TRAN_SUA_LAN)', () => {
    const { soCauSql, trongBoNho } = nc;
    const demCau = <T>(fn: () => T): number => { xoaNho(); const s0 = soCauSql(); trongBoNho(fn); return soCauSql() - s0; };
    const sid = moiEm(); const a = viPham(sid, -3); const b = viPham(sid, -2);
    const x = xuLy(sid, [a]);
    const bao = demCau(() => bp.ghiKetQuaBaoPh(tvv, { viecIds: [x.bp], ketQua: 'da_bao', ngay: TODAY, ghiChu: 'Đã báo mẹ HV về lần xử lý.', xuLyLuc: vpLan(x.mid) }));
    const moc = luc(x.mid);
    const suaLan = demCau(() => xu.suaLanXuLy(gvcn, x.mid, { violationIds: [a, b], capNhatLuc: moc, note: 'Nhắc nhở HV sau giờ học, HV hứa sửa — thêm vi phạm' }));
    const hoanTac = demCau(() => xu.hoanTacSuaLan(gvcn, x.mid));
    const doiBac = demCau(() => xu.suaLanXuLy(gvcn, x.mid, { violationIds: [a, b], capNhatLuc: luc(x.mid), kind: 'report_2', note: 'Đổi sang RP 1.2 vì HV tái phạm nhiều lần' }));
    const yId = mot(`SELECT y.id FROM yeu_cau_duyet y JOIN discipline_measures m ON m.id = y.doi_tuong_id WHERE y.loai = 'y_thuc' AND m.thay_cho = ? AND y.trang_thai = 'cho'`, x.mid).id;
    const duyet = demCau(() => yc.duyetYeuCau(P.mbManager, yId));
    console.log(`      (đo: sửa lần ${suaLan} câu · Hoàn tác ${hoanTac} · TVV ghi ${bao} · đổi bậc gửi Head ${doiBac} · Head duyệt đổi bậc ${duyet})`);
    const kq = { suaLan, hoanTac, bao, doiBac, duyet };
    assert(suaLan <= TRAN_SUA_LAN.sua && hoanTac <= TRAN_SUA_LAN.hoanTac && bao <= TRAN_SUA_LAN.ghiBaoPh && doiBac <= TRAN_SUA_LAN.doiBac && duyet <= TRAN_SUA_LAN.duyetDoiBac,
      `vượt trần: ${JSON.stringify(kq)} > ${JSON.stringify(TRAN_SUA_LAN)}`);
  });
}
