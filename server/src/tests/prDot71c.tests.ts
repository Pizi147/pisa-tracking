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
  const { soHocVien }: any = await import('../worklist/hvCuaToi.ts');
  const { myWork }: any = await import('../worklist/mywork.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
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

  // ---------------------------------------------------------------- nhóm 16
  check('71c-9 · Tổng quan: Nhận Case, Lịch MT, MT sau ngày thi ghi tên, không ghi mã; loại khác giữ tên cũ', () => {
    bang(['nhan-case', 'lich-mt', 'mt-thi', 'mo-ta', 'cham', 'bao-ph-test'].map(d.nhanLoaiTq), ['Nhận Case', 'Lịch MT', 'MT sau ngày thi', 'Mô tả Case', 'chấm', 'Trao đổi với PH'], 'tên');
  });
  check('71c-10 · chuông: sửa kết quả thi thật thấy tên HV, không lặp câu; việc khác bỏ đoạn "A đã sửa hạn"; huỷ meeting một chữ "huỷ"; Case đóng vì Tạm dừng có dấu dừng và tiếng Anh', () => {
    const cau = (n: any) => { const c = d.cauDong(d.gopTin([{ id: 1, kind: 'giao_viec', body: null, dedup_key: null, created_at: `${TODAY}T03:00:00Z`, read_at: null, danh_dau: 0, ten_hv: 'An', student_id: 5, lop: 'L1', ...n }], true)[0], TODAY, '10:00');
      return [c.dau.map((x: any) => x.chu).join(''), c.viec, c.duoi.map((x: any) => x.chu).join(' · '), c.bieuTuong]; };
    bang(cau({ loai: 'sua_xong', ten_boi: 'Lan', title: 'Lan đã sửa kết quả thi thật · Kết quả thi thật · An' }), ['An · Sửa kết quả thi thật', null, 'L1 · Lan', 'quay'], 'thi thật');
    const han = cau({ loai: 'sua_xong', ten_boi: 'Lan', title: 'Lan đã sửa hạn, sửa mô tả · Báo cáo PH · An' }); bang([han[0], /Lan/.test(han[2]), /An/.test(han[2])], ['Lan đã sửa hạn, sửa mô tả', false, true], 'sửa hạn');
    bang(cau({ loai: 'hop_huy', title: 'Huỷ meeting · An' })[0], 'Meeting với An đã huỷ', 'huỷ meeting');
    for (const chu of ['đã đóng', 'vào Thùng rác']) bang(cau({ loai: 'khac', kind: 'case_giao', dedup_key: 'case-tam-dung:9:1', title: `Case Reading ${chu} · An · HV Tạm dừng` }), [`Case Reading ${chu}, HV tạm dừng`, 'An', 'L1', 'dung'], chu);
  });
  check('71c-11 · chữ dưới tên theo vai đang có; chức danh riêng giữ nguyên; chưa có vai thì giữ chữ cũ', () => {
    const g = (...r: string[]) => r.map((role) => ({ role }));
    bang([d.chucDanhHien('Giáo viên', g('consultant', 'consultant')), d.chucDanhHien('Trưởng bộ môn', g('teacher')), d.chucDanhHien('Giáo viên', g('teacher', 'manager')), d.chucDanhHien('Giáo viên', g('granted')), d.chucDanhHien(null, g('cx'))],
      ['Tư vấn viên', 'Trưởng bộ môn', 'Giáo viên · Head', 'Giáo viên', 'CX'], 'chức danh');
  });
  const MB = one('SELECT branch_id AS b FROM classes WHERE id = ?', classId('MB FT 101')).b;
  check('71c-12 · Tổng quan CX: ô Meeting chờ kết quả = đúng các việc Kết quả meeting ở Công việc › Tất cả, theo chi nhánh đang chọn; không xin thì không trả', thu(() => {
    const hv: any = one(`SELECT s.id, COALESCE(c.branch_id, s.branch_id) AS b FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' JOIN classes c ON c.id = e.class_id WHERE s.status = 'active' AND s.archived_at IS NULL AND c.branch_id = ? LIMIT 1`, MB);
    const xl = Number(conn.prepare(`INSERT INTO discipline_measures (student_id, kind, status, created_by, created_at) VALUES (?, 'meeting_cx', 'approved', 1, ?)`).run(hv.id, new Date().toISOString()).lastInsertRowid);
    conn.prepare(`INSERT INTO meeting_phan (xu_ly_id, student_id, branch_id, phan, trang_thai, tao_luc) VALUES (?, ?, ?, 'ket_qua', 'mo', ?)`).run(xl, hv.id, hv.b, new Date().toISOString()); xoaNho();
    const cx = loadPrincipal(one(`SELECT ur.user_id AS u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'cx' AND ur.branch_id IS NULL LIMIT 1`).u);
    const khac = one('SELECT id FROM branches WHERE id != ? LIMIT 1', MB).id, gon = (x: any) => [x.key, x.ownerId, x.owner ?? null, x.mine, x.gio ?? null, x.khan ?? null, x.urgency].join('|');
    for (const b of [null, MB, khac]) {
      const cv = myWork(cx, { branchId: b, nguoi: 'tat-ca' }).dong.flatMap((x: any) => [x, ...(x.con ?? [])]).filter((x: any) => x.group === 'meeting_ket_qua').map(gon).sort(); xoaNho();
      const o = soHocVien(cx, { branchId: b, hop: true }).hop.map(gon).sort(); xoaNho();
      bang(o, cv, `chi nhánh ${b}`); assert(b === khac || o.length > 0, 'có việc meeting');
    }
    assert(!('hop' in soHocVien(cx, {})), 'không xin');
    const tvv = loadPrincipal(one(`SELECT ur.user_id AS u FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN students s ON s.consultant_user_id = ur.user_id WHERE r.key = 'consultant' AND NOT EXISTS (SELECT 1 FROM user_roles x WHERE x.user_id = ur.user_id AND x.role_id != ur.role_id) LIMIT 1`).u); xoaNho();
    assert(!('hop' in soHocVien(tvv, { hop: true })), 'TVV không nhận việc meeting của cả chi nhánh');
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
    web = await napWebThiThat((m, u, b) => goi(ngoi.la, m, u, b), TODAY, ['duyet/TheYeuCau.tsx:TheYeuCau', 'duyet/HopChoDuyet.tsx:HopChoDuyet', 'duyet/PhanYeuCau.tsx:PhanYeuCau', 'classes/banGiaoChung.tsx:denHvBg', 'worklist/TongQuanVai.tsx:useAnViecXong', 'duyet/BangDaXuLy.tsx:BangDaXuLy', 'duyet/YeuCauCuaToi.tsx:DanhSach', 'test/lichTest/KhoiThieuDiem.tsx:KhoiThieuDiem', 'worklist/TongQuanVai.tsx:useKhungTq', 'platform/ProfilePage.tsx:default as ProfilePage'].map((x) => { const [f, ten] = x.split(':'); return `export { ${ten} } from './web/src/modules/${f}';`; }).join('\n'));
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

    /* Đường /da-doc chỉ nhận thẻ do chính người gọi gửi (người khác 404): khung giả cần dòng thật cho mã yêu cầu của nó. */
    const theThat = (id: number) => { conn.prepare(`INSERT INTO yeu_cau_duyet (id, loai, doi_tuong_loai, doi_tuong_id, nguoi_xin, tao_luc, trang_thai, ly_do, phan_loai) VALUES (?, 'xin_y_kien', 'case_interventions', 1, ?, ?, 'da_tra_loi', 'Hỏi', 'hoc-thuat')`).run(id, ngoi.la, new Date().toISOString()); return () => conn.prepare('DELETE FROM yeu_cau_duyet WHERE id = ?').run(id); };
    await checkAsync('71c-6 · Yêu cầu của tôi: Đổi PA đang chờ rút được ngay tại dòng; mở dòng đã trả lời thì báo đã đọc một lần, dòng đang chờ thì không', async () => {
      const cuaToi = { ...THE, loai: 'de_xuat_pa', nguoiXinId: 1, mo: '/hoc-vien/1?case=3' };
      assert(nut(await web!.mo((m) => m.TheYeuCau({ yc: cuaToi, dong: true, laNguoiXin: true, onXong: () => {} }))(), 'Rút'), 'có nút Rút');
      const boThe = theThat(900002);
      const ds = [{ ...cuaToi, id: 900002, loai: 'xin_y_kien', trangThai: 'da_tra_loi', traLoi: 'x', nguoiDuyet: 'Head' }, cuaToi];
      const ve = web!.mo((m) => m.DanhSach({ ds, nhanId: null, reload: () => {} })), dong = async (id: number) => timPt(await ve(), (y) => y.props.y?.id === id)[0];
      (await dong(cuaToi.id)).props.onBam(); await ve(); bang(S.gui.length, 0, 'đang chờ');
      (await dong(900002)).props.onBam(); await ve(); await nghi(); (await dong(900002)).props.onBam(); await ve(); (await dong(900002)).props.onBam(); await ve(); await nghi();
      bang(S.gui.map((x: any) => x.u), ['/yeu-cau/900002/da-doc'], 'một lần'); boThe();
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

    await checkAsync('71c-13 · Tổng quan: khung danh sách đọc bản sống của trang: làm xong một việc thì dòng và số trên đầu bớt theo; hết việc vẫn giữ tên khung', async () => {
      const v = (key: string, ownerId: number, group: string) => ({ key, ownerId, owner: `N${ownerId}`, group, mine: false, urgency: 'overdue', classId: 1, classCode: 'L', due: TODAY, tieuDe: key });
      let ds = [v('a', 5, 'mo_ta'), v('b', 5, 'cause'), v('c', 6, 'cause')], khoa = 'qh';
      const ve = web!.mo((m) => m.useKhungTq(khoa, ds, [])), so = async () => { const p: any = await ve(); return [p.phu(p.nhom), p.nhom.flatMap((g: any) => g.viec.map((x: any) => x.key)).sort()]; };
      bang(await so(), ['2 người · 3 việc', ['a', 'b', 'c']], 'mọi người'); ds = ds.slice(1); bang(await so(), ['2 người · 2 việc', ['b', 'c']], 'xong một');
      khoa = 'qh.5'; bang(await so(), ['1 việc quá hạn', ['b']], 'một người'); const ten = ((await ve()) as any).tieuDe;
      ds = ds.slice(1); bang([await so(), ((await ve()) as any).tieuDe], [['0 việc quá hạn', []], ten], 'hết việc'); khoa = 'qh.99'; bang(await ve(), null, 'khoá lạ');
    });

    await checkAsync('71c-15 · Tổng quan: lưu một phần của việc thì dòng chỉ ẩn tới khi có bản dữ liệu mới; việc còn mở thì hiện lại, việc xong thì mất', async () => {
      const v = (key: string) => ({ key }), nhom = (ds: any[]) => [{ khoa: 'x', ten: 'x', viec: ds }], a = v('a'), b = v('b'); let ds = [a, b];
      const ve = web!.mo((m) => m.useAnViecXong(nhom(ds))), so = async () => ((await ve()) as any)[0].flatMap((g: any) => g.viec.map((x: any) => x.key));
      ((await ve()) as any)[1](a); bang(await so(), ['b'], 'ẩn ngay'); bang(await so(), ['b'], 'vẽ lại vẫn ẩn');
      ds = [v('a'), v('b')]; bang(await so(), ['a', 'b'], 'bản mới: việc còn mở'); ds = [v('b')]; bang(await so(), ['b'], 'việc đã xong');
    });

    await checkAsync('71c-16 · Duyệt hai cột: còn chữ vừa Esc thì tìm không khớp hay kéo hẹp cửa sổ vẫn giữ đúng thẻ đó', async () => {
      const g = globalThis as any, cu = g.matchMedia; let rong = true; g.matchMedia = () => ({ matches: rong, addEventListener() {}, removeEventListener() {} }); ngoi.la = HEAD.userId;
      try {
        const ve = web!.mo((m) => { const k = m.HopChoDuyet({ phamVi: '' }); return k; }), the = (v: any) => timPt(v, (y) => y.props.cot && y.props.yc)[0];
        const dau = the(await ve()); assert(dau, 'không có thẻ bên phải'); const id = dau.props.yc.id; dau.props.onO(false, true);
        const oTim = timPt(await ve(), (y) => typeof y.props.onChange === 'function' && (y.type === 'input') && y.props.type !== 'checkbox')[0]; assert(oTim, 'không thấy ô tìm');
        oTim.props.onChange({ target: { value: 'zzz không ai khớp' } }); bang(the(await ve())?.props.yc.id, id, 'tìm không khớp');
        /* Đổi bộ lọc, chọn bỏ chữ: thẻ bên phải dựng lại (mất chữ cũ), lần đổi sau không hỏi nữa. */
        oTim.props.onChange({ target: { value: '' } }); const cuThe = the(await ve()), loc = async () => timPt(await ve(), (y) => typeof y.props.onChange === 'function' && Array.isArray(y.props.muc) && y.props.muc.some((m: any) => m.key === 'da-xu-ly'))[0].props.onChange('cho');
        /* Khung giả không có điều hướng: lời gọi đổi địa chỉ sau khi bỏ chữ ném lỗi, bỏ qua đúng lỗi đó. */
        const boQua = (e: any) => { if (!/is not a function/.test(e.message)) throw e; }, thuBo = (f: () => void) => { try { f(); } catch (e) { boQua(e); } };
        const hoi = async () => timPt(await ve(), (y) => typeof y.props.onBo === 'function' && typeof y.props.onO === 'function' && !!y.props.nut)[0];
        await loc(); const h = await hoi(); assert(h, 'không hỏi'); thuBo(() => h.props.onBo()); const moi = the(await ve()); assert(moi && moi.key !== cuThe.key, `thẻ không dựng lại: ${moi?.key}`);
        await loc().catch(boQua); bang(!!(await hoi()), false, 'lần sau không hỏi');
      } finally { g.matchMedia = cu; ngoi.la = GV.userId; }
    });

    await checkAsync('71c-17 · Duyệt từng phần: Esc đóng ô lý do mà giữ chữ, bấm Từ chối lại vẫn thấy; Huỷ thì bỏ', async () => {
      const PHAN = [{ ma: 'a', ten: 'Bước A', lyDo: '', kq: null, vi: null }, { ma: 'b', ten: 'Bước B', lyDo: '', kq: null, vi: null }], o = [] as any[];
      const ve = web!.mo((m) => m.TheYeuCau({ yc: { ...THE, loai: 'bo_buoc_sos', duLieu: { phan: PHAN } }, cot: true, onXong: () => {}, onO: (...a: any[]) => { o.push(a); } }));
      /* Khung giả chỉ vẽ một lớp: vẽ riêng khối các phần bằng đúng `lam` thẻ đưa xuống, ngăn hook của hai lớp lẫn nhau. */
      const PY = async () => { const x = timPt(await ve(), (y) => y.props.lam?.datO)[0], S1 = web!.S, giu = [S1.h, S1.i, S1.eff]; S1.h = []; S1.i = 0; S1.eff = []; const ra = x.type(x.props); [S1.h, S1.i, S1.eff] = giu as any; return ra; };
      const tc = async () => timPt(await PY(), (y) => y.type === 'button' && /^Từ chối: Bước A/.test(y.props['aria-label'] ?? ''))[0].props.onClick();
      await tc(); go(oChu(await PY()), 'Lý do của phần A'); phim(await PY(), 'Escape');
      bang([!!oChu(await PY()), o.at(-1)], [false, [false, true]], 'đóng ô, còn chữ');
      await tc(); bang(oChu(await PY()).props.value, 'Lý do của phần A', 'mở lại');
      nut(await PY(), 'Huỷ').props.onClick(); await ve(); bang(o.at(-1), [false, false], 'Huỷ'); await tc(); bang(oChu(await PY()).props.value, '', 'sau Huỷ');
    });

    await checkAsync('71c-18 · Yêu cầu của tôi: Head sửa câu trả lời thì mở lại dòng báo đã đọc thêm một lần', async () => {
      const boThe = theThat(900003);
      let ds: any[] = [{ ...THE, id: 900003, loai: 'xin_y_kien', trangThai: 'da_tra_loi', traLoi: 'x', nguoiDuyet: 'Head', xuLyLuc: '2026-09-14T03:00:00.000Z' }];
      const ve = web!.mo((m) => m.DanhSach({ ds, nhanId: null, reload: () => {} }));
      timPt(await ve(), (y) => y.props.y?.id === 900003)[0].props.onBam(); await ve(); await nghi(); await ve(); bang(S.gui.length, 1, 'lần đầu');
      ds = [{ ...ds[0] }]; await ve(); await nghi(); bang(S.gui.length, 1, 'tải lại, chữ cũ');
      ds = [{ ...ds[0], traLoi: 'x sửa' }]; await ve(); await nghi(); bang(S.gui.length, 2, 'câu trả lời mới'); boThe();
    });

    await checkAsync('71c-19 · Bàn giao: đang gõ ở HV kế thì con trỏ không nhảy sang ô khác', async () => {
      const g = globalThis as any, D = g.document, raf = g.requestAnimationFrame; let nhay = 0; const oThu = (value: string) => ({ value, readOnly: false, disabled: false, tagName: 'TEXTAREA', dataset: {}, scrollIntoView() {}, focus() { nhay++; } });
      const o1 = oThu('đang gõ'), o2 = oThu(''), hang: any = { querySelectorAll: () => [o1, o2], contains: (x: any) => x === o1 || x === o2, scrollIntoView() { nhay++; } };
      let den: any; await web!.mo((m) => { den = m.denHvBg; return null; })();
      try {
        g.requestAnimationFrame = (f: () => void) => f(); Object.assign(D, { getElementById: () => ({ closest: () => hang, focus() { nhay++; } }), activeElement: o1 });
        den(5); bang(nhay, 0, 'đang gõ'); D.activeElement = null; den(5); bang(nhay, 2, 'bấm nút thì vẫn sang');
      } finally { g.requestAnimationFrame = raf; delete D.getElementById; delete D.activeElement; }
    });

    await checkAsync('71c-14 · Hồ sơ cá nhân: họ tên trống, email sai báo tại ô và tắt Lưu', async () => {
      let v: any;
      const hs = web!.mo((m) => m.ProfilePage()), o = (cay: any, ten: string) => timPt(cay, (y) => y.props.label === ten)[0], luu = (cay: any) => timPt(cay, (y) => y.type === 'button' && chu(y.props.children) === 'Lưu').at(-1);
      v = await hs(); bang([o(v, 'Họ và tên').props.loi, o(v, 'Email khác').props.loi], [null, null], 'lúc mở');
      timPt(o(v, 'Họ và tên'), (y) => y.type === 'input')[0].props.onChange({ target: { value: ' ' } }); v = await hs();
      timPt(o(v, 'Email khác'), (y) => y.type === 'input')[0].props.onChange({ target: { value: 'abc' } }); v = await hs();
      bang([!!o(v, 'Họ và tên').props.loi, /abc/.test(o(v, 'Email khác').props.loi ?? ''), timPt(v, (y) => y.type === 'button' && y.props.disabled === true && chu(y.props.children) === 'Lưu').length >= 1], [true, true, true], 'báo tại ô');
    });
  } finally { web?.don(); may.close(); }
}
