/**
 * PHÉP KIỂM ĐỢT 71c (`docs/superpowers/specs/2026-12-30-dot-71-sua-loi-ra/ke-hoach.md`, nhóm 15 và 16) và hai ý PTA quyết từ 71e:
 * Duyệt, Yêu cầu của tôi · Tổng quan, đầu trang, chuông, Hồ sơ cá nhân. Ca máy chủ cuộn lại sau khi chạy; web chạy thật bằng khung React giả của Đợt 40c-2.
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { napWebThiThat, timPt } from './prDot40c2.tests.ts';

export async function runPrDot71cTests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, P, TODAY, classId, addDays } = t as any;
  const attempts: any = await import('../fasttrack/attempts.ts');
  const ss: any = await import('../fasttrack/skillSchedule.ts');
  const week: any = await import('../platform/week.ts');
  const casesSvc: any = await import('../cases/cases.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const { demoToday } = await import('../demoConfig.ts');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  console.log('\nĐỢT 71c: Duyệt, Yêu cầu của tôi, Tổng quan, chuông');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const bang = (co: unknown, can: unknown, ten: string) => assert(JSON.stringify(co) === JSON.stringify(can), `${ten}: có ${JSON.stringify(co)}, cần ${JSON.stringify(can)}`);
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const loi = (fn: () => unknown): any => { try { fn(); return null; } catch (e) { return e; } finally { xoaNho(); } };
  const HN = demoToday() as string, WS = week.mondayOf(HN) as string, pid = (w: string) => week.ensurePeriod(w).id as number;
  const HEAD = P.mbManager, GV = P.lrTeacher;
  const tenCua = (p: any) => one('SELECT full_name t FROM users WHERE id = ?', p.userId).t as string;
  const diemO = (aid: number, k: string) => one('SELECT * FROM assessment_scores WHERE attempt_id = ? AND skill = ?', aid, k);
  const HV_CON_HOC = `JOIN students s ON s.id = a.student_id AND s.status = 'active' AND s.archived_at IS NULL JOIN enrollments e ON e.student_id = s.id AND e.class_id = a.class_id AND e.status = 'active'`;

  /** Lượt MT sạch của lớp FT, mọi kỹ năng ở tuần này, chưa điểm. */
  const luotFt = (): number => {
    const aid = one(`SELECT a.id FROM assessment_attempts a ${HV_CON_HOC} JOIN learning_cycles cy ON cy.id = a.cycle_id AND cy.status = 'active'
      WHERE a.class_id = ? AND a.kind = 'mock' AND a.status != 'cancelled' AND a.lich_su = 0 ORDER BY a.attempt_no DESC, a.id LIMIT 1`, classId('MB FT 101')).id as number;
    ss.ensureSkillRows(aid);
    for (const b of ['assessment_scores', 'skill_move_requests', 'attempt_skill_skips', 'ket_qua_huy']) conn.prepare(`DELETE FROM ${b} WHERE attempt_id = ?`).run(aid);
    conn.prepare(`UPDATE attempt_skills SET planned_period_id = ?, sit_status = 'scheduled', required = 1, absence_move_count = 0, huy_vang = 0, absent_from_no_show = 0, deadline_override = NULL, bo_task = NULL WHERE attempt_id = ?`).run(pid(WS), aid);
    conn.prepare(`UPDATE assessment_attempts SET status = 'planned', planned_period_id = ?, deadline_override = NULL WHERE id = ?`).run(pid(WS), aid);
    xoaNho();
    return aid;
  };
  /** 409 có đủ thứ web cần vẽ hai bản, không phải câu hỏi của hộp chung. */
  const laHaiBan = (e: any, ai: any, hien: string | null, ten: string) => {
    assert(e?.status === 409, `${ten}: cần 409, có ${e?.status ?? 'lưu được'} ${e?.message ?? ''}`);
    bang([e.details?.canXacNhan ?? null, e.details?.ai, e.details?.hien], [null, tenCua(ai), hien], ten);
  };

  // ---------------------------------------------------------------- hai ý từ 71e
  check('71c-1 · nhận xét GV phụ trách (S chấm chéo): người khác vừa sửa thì không đè; đã thấy bản mới, chỉ đổi nhóm, trang cũ không gửi chữ lúc mở thì lưu như thường', thu(() => {
    const aid = luotFt(), chu = () => diemO(aid, 'speaking')?.nhan_xet_phu_trach ?? null;
    attempts.saveScore(HEAD, aid, 'speaking', { band: 4, nhanXet: 'Người chấm' }, HN); xoaNho();
    const luu = (p: any, v: string | null, cu?: unknown) => attempts.luuNhanXetPhuTrach(p, aid, { nhanXetPhuTrach: v, ...(cu === undefined ? {} : { nhanXetLucMo: cu }) });
    luu(HEAD, 'Chữ của Head', null);
    attempts.luuNhanXetPhuTrach(P.admin, aid, { nhomNguyenNhan: [d.issuesForTopic('speaking')[0].code] });
    laHaiBan(loi(() => luu(P.admin, 'Chữ của Admin', null)), HEAD, 'Chữ của Head', 'đè, dù chính mình vừa đổi nhóm');
    bang(chu(), 'Chữ của Head', 'chữ Head còn');
    luu(P.admin, 'Chữ của Admin', 'Chữ của Head'); bang(chu(), 'Chữ của Admin', 'đã thấy bản mới');
    luu(HEAD, 'Trang cũ'); bang(chu(), 'Trang cũ', 'trang cũ');
  }));

  // ---------------------------------------------------------------- nhóm 15
  check('71c-2 · Xin ý kiến: GV mở dòng ở Yêu cầu của tôi là đã đọc câu trả lời, chuông bớt đúng tin đó, Head thôi Hoàn tác được', thu(() => {
    const iv = one(`SELECT iv.id, iv.case_id, sc.owner_user_id AS gv FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id WHERE iv.status != 'cancelled' AND sc.status != 'done' AND sc.owner_user_id IS NOT NULL AND sc.owner_user_id != ? LIMIT 1`, HEAD.userId);
    const id = Number(conn.prepare(`INSERT INTO yeu_cau_duyet (loai, doi_tuong_loai, doi_tuong_id, hoc_vien_id, nguoi_xin, tao_luc, trang_thai, nguoi_duyet, tra_loi, xu_ly_luc, ly_do, phan_loai)
      SELECT 'xin_y_kien', 'case_interventions', ?1, sc.student_id, ?2, ?4, 'da_tra_loi', ?3, 'Trả lời', ?4, 'Hỏi', 'hoc-thuat' FROM sos_cases sc WHERE sc.id = ?5`).run(iv.id, iv.gv, HEAD.userId, new Date().toISOString(), iv.case_id).lastInsertRowid);
    const tin = (u: number, khoa: string) => Number(conn.prepare(`INSERT INTO notifications (user_id, kind, title, entity_type, entity_id, dedup_key, created_at) VALUES (?, 'duyet_ket_qua', 'x', 'yeu_cau_duyet', ?, ?, ?)`).run(u, id, khoa, new Date().toISOString()).lastInsertRowid);
    const cua = [tin(iv.gv, `duyet_ket_qua:${id}`), tin(iv.gv, `sua_tra_loi:${id}:2026`)], khac = [tin(iv.gv, `sua_tra_loi:${id}1:2026`), tin(HEAD.userId, `duyet_ket_qua:${id}`)];
    const doc = (ds: number[]) => ds.map((x) => !!one('SELECT read_at r FROM notifications WHERE id = ?', x).r);
    const huy = () => yc.hopChoDuyet(P.admin, { xem: 'da-xu-ly' }).the.find((x: any) => x.id === id)?.coTheHuy ?? false;
    xoaNho(); const truoc = huy(); xoaNho();
    bang([yc.docTinKetQua({ userId: iv.gv }, id), doc(cua), doc(khac)], [2, [true, true], [false, false]], 'đúng tin'); xoaNho();
    bang([truoc, huy()], [true, false], 'Hoàn tác');
    bang(yc.docTinKetQua({ userId: iv.gv }, id), 0, 'lần hai');
  }));

  const { createApp } = await import('../app.ts');
  const may = createApp().listen(0);
  let web: Awaited<ReturnType<typeof napWebThiThat>> | null = null;
  /** Tài khoản đang ngồi ở màn; `cho` = chờ xong mọi lời gọi. */
  const ngoi = { la: GV.userId as number };
  try {
    const cong = (may.address() as any).port as number, phien = new Map<number, string>();
    const goi = async (u: number, method: string, url: string, body?: unknown, xn?: string): Promise<{ ma: number; than: any }> => {
      if (!phien.has(u)) phien.set(u, ((await fetch(`http://127.0.0.1:${cong}/api/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: u }) })).headers.get('set-cookie') ?? '').split(';')[0]);
      const r = await fetch(`http://127.0.0.1:${cong}/api${url}`, { method, headers: { 'content-type': 'application/json', cookie: phien.get(u)!, ...(xn ? { 'x-xac-nhan': xn } : {}) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
      xoaNho();
      return { ma: r.status, than: await r.json().catch(() => null) };
    };
    const ok = async (...a: Parameters<typeof goi>) => { const r = await goi(...a); if (r.ma !== 200) throw new Error(`${a[1]} ${a[2]}: ${r.ma} ${JSON.stringify(r.than).slice(0, 300)}`); return r.than; };
    web = await napWebThiThat((m, u, b) => goi(ngoi.la, m, u, b), TODAY, ['duyet/TheYeuCau.tsx:TheYeuCau', 'duyet/BangDaXuLy.tsx:BangDaXuLy', 'duyet/YeuCauCuaToi.tsx:DanhSach', 'test/lichTest/KhoiThieuDiem.tsx:KhoiThieuDiem'].map((x) => { const [f, ten] = x.split(':'); return `export { ${ten} } from './web/src/modules/${f}';`; }).join('\n'));
    const S = web.S, nghi = async () => { do await new Promise((r) => setTimeout(r, 0)); while (S.dang); };
    const chu = (x: any): string => (x == null || typeof x === 'boolean' ? '' : Array.isArray(x) ? x.map(chu).join('') : typeof x === 'object' ? chu(x.props?.children) : String(x));
    const haiBan = (cay: any) => timPt(cay, (y) => typeof y.props.onGiu === 'function')[0];
    const nutChinh = (cay: any) => timPt(cay, (y) => y.type === 'button' && /btn-primary/.test(y.props.className ?? ''))[0];
    const oChu = (cay: any) => timPt(cay, (y) => y.type === 'textarea')[0];
    const go = (el: any, v: string) => el.props.onChange({ target: { value: v } });

    const nut = (cay: any, chuNut: string) => timPt(cay, (y) => y.type === 'button' && chu(y.props.children) === chuNut)[0];
    const phim = (cay: any, key: string) => { const e: any = { key, preventDefault() {}, stopPropagation() {}, target: { tagName: 'TEXTAREA' } }; timPt(cay, (y) => typeof y.props.onKeyDown === 'function')[0].props.onKeyDown(e); };
    const THE = { id: 900001, loai: 'xin_xoa', phanLoai: 'hoc-thuat', nhanLoai: 'Xoá Case', nhanPhanLoai: 'Học thuật', tieuDe: 'Xoá Case', dong: [], trangThai: 'cho', kieuNut: 'duyet-tu-choi', nguoiXin: 'GV', nguoiXinId: 2, hocVien: 'HV', hocVienId: 1, lop: 'L', lyDo: null, duLieu: {}, taoLuc: TODAY, hanDuyet: null, truong: { ht: [], dn: [], lyDo: null, canCu: [], duyetThi: null, tuChoiThi: null, khongTraLoi: null } };

    await checkAsync('71c-3 · Duyệt: lý do từ chối 5 ký tự thì báo tại ô, không gửi máy chủ; mở ô chưa gõ thì chưa tính là có chữ', async () => {
      const o = [] as any[], ve = web!.mo((m) => m.TheYeuCau({ yc: THE, cot: true, onXong: () => {}, onO: (...a: any[]) => { o.push(a); } }));
      nut(await ve(), 'Từ chối').props.onClick({ currentTarget: null }); let v = await ve();
      bang(o.at(-1), [true, false], 'ô trống');
      go(oChu(v), 'ngắn'); v = await ve(); bang(o.at(-1), [true, true], 'có chữ');
      nut(v, 'Gửi từ chối').props.onClick(); await nghi(); v = await ve();
      bang([S.gui.length, (chu(v).match(/ít nhất 8 ký tự/g) ?? []).length], [0, 1], 'một câu, không gửi');
    });

    await checkAsync('71c-4 · Duyệt: Esc đóng ô mà giữ chữ, bấm Từ chối lại vẫn thấy; Huỷ thì bỏ chữ', async () => {
      const o = [] as any[], ve = web!.mo((m) => m.TheYeuCau({ yc: THE, cot: true, onXong: () => {}, onO: (...a: any[]) => { o.push(a); } }));
      const mo = async () => { nut(await ve(), 'Từ chối').props.onClick({ currentTarget: null }); return ve(); };
      go(oChu(await mo()), 'Lý do đang gõ dở'); phim(await ve(), 'Escape'); let v = await ve();
      bang([!!oChu(v), o.at(-1)], [false, [false, true]], 'đóng ô, còn chữ');
      v = await mo(); bang(oChu(v).props.value, 'Lý do đang gõ dở', 'mở lại');
      nut(v, 'Huỷ').props.onClick(); await ve(); bang(o.at(-1), [false, false], 'Huỷ'); bang(oChu(await mo()).props.value, '', 'sau Huỷ');
    });

    await checkAsync('71c-5 · Duyệt: người khác quyết trước thì ô lý do đóng, sang thẻ kế, báo ai đã quyết', async () => {
      const doi = [] as any[], ve = web!.mo((m) => m.TheYeuCau({ yc: THE, cot: true, onXong: () => {}, onDoiCho: (...a: any[]) => { doi.push(a); } }));
      nut(await ve(), 'Từ chối').props.onClick({ currentTarget: null }); go(oChu(await ve()), 'Lý do đủ dài để gửi');
      S.loi = (m: string) => { if (m === 'POST') throw Object.assign(new Error('Yêu cầu này đã được Lan duyệt lúc 10:00'), { status: 400 }); return false; };
      nut(await ve(), 'Gửi từ chối').props.onClick(); await nghi(); const v = await ve();
      bang([!!oChu(v), doi, S.bao.at(-1)?.kind, nut(v, 'Từ chối').props.disabled], [false, [[THE.id, false]], 'info', false], 'đóng ô');
    });

    await checkAsync('71c-6 · Yêu cầu của tôi: Đổi PA đang chờ rút được ngay tại dòng; mở dòng đã trả lời thì báo đã đọc một lần, dòng đang chờ thì không', async () => {
      const cuaToi = { ...THE, loai: 'de_xuat_pa', nguoiXinId: 1, mo: '/hoc-vien/1?case=3' };
      assert(nut(await web!.mo((m) => m.TheYeuCau({ yc: cuaToi, dong: true, laNguoiXin: true, onXong: () => {} }))(), 'Rút'), 'có nút Rút');
      const ds = [{ ...cuaToi, id: 900002, loai: 'xin_y_kien', trangThai: 'da_tra_loi', traLoi: 'x', nguoiDuyet: 'Head' }, cuaToi];
      const ve = web!.mo((m) => m.DanhSach({ ds, nhanId: null, reload: () => {} })), dong = async (id: number) => timPt(await ve(), (y) => y.props.y?.id === id)[0];
      (await dong(cuaToi.id)).props.onBam(); await ve(); bang(S.gui.length, 0, 'đang chờ');
      (await dong(900002)).props.onBam(); await ve(); await nghi(); (await dong(900002)).props.onBam(); await ve(); (await dong(900002)).props.onBam(); await ve(); await nghi();
      bang(S.gui.map((x: any) => x.u), ['/yeu-cau/900002/da-doc'], 'một lần');
    });

    await checkAsync('71c-7 · Đã xử lý: yêu cầu người gửi tự rút không ghi tên họ ở Người duyệt; đường mở Case một tên', async () => {
      const rut = { ...THE, trangThai: 'tu_dong', nguoiDuyet: 'GV Tự Rút', lyDoDong: d.LY_DO_RUT, xuLyLuc: TODAY, mo: '/hoc-vien/1?case=3' };
      const v = await web!.mo((m) => m.BangDaXuLy({ ds: [rut], mo: new Set(), dangHuy: new Set(), nhanId: null, onBam() {}, onHuy() {}, onXong() {}, onO() {} }))();
      bang([/GV Tự Rút/.test(chu(v)), (chu(v).match(/Người gửi đã rút/g) ?? []).length], [false, 1], 'bảng');
      const the = chu(timPt(await web!.mo((m) => m.TheYeuCau({ yc: rut, dong: true, onXong: () => {} }))(), (y) => y.props.to)); assert(!/Mở ›/.test(the), the);
      assert(/Hồ sơ Case ›/.test(JSON.stringify(timPt(await web!.mo((m) => m.TheYeuCau({ yc: rut, dong: true, onXong: () => {} }))(), (y) => !!y.props.to).map((y) => chu(y.props.children)))), 'tên đường');
    });

    await checkAsync('71c-8 · Test: TVV đang xem HV của mình mà hết bài thiếu thì ghi rõ là HV của bạn', async () => {
      const cau = async (tvv: number | null) => chu(await web!.mo((m) => m.KhoiThieuDiem({ api: { data: { ds: [], tuanNay: WS }, error: null, reload() {} }, khung: null, qs: '', tvv, onToi() {} }))());
      bang([/HV của bạn đã đủ/.test(await cau(1)), /Đã chấm đủ/.test(await cau(null)), /Đã chấm đủ/.test(await cau(99))], [true, true, true], 'câu');
    });
  } finally { web?.don(); may.close(); }
}
