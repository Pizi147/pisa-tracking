/**
 * N291 (chủ SP 20/12, PR-84): chuyển nhiều HV có ô Bàn giao · Hoàn tác về đúng trước lượt lưu, người khác đã sửa thì không đụng · tin đúng người.
 * Mã phép = mã ý của đề bài (A, B1–B4, C1–C5). Đường ghi gọi HTTP thật; mỗi phép HV mới, lớp nguồn FT101 (MB) hoặc lớp mới dựng khi cần đếm theo lô.
 */
import { readFileSync } from 'node:fs';

export async function runPrN291Tests(t: any) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays } = t;
  const accounts: any = await import('../platform/accounts.ts');
  const intake: any = await import('../classes/intake.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const cfg: any = await import('../demoConfig.ts');
  const bc: any = await import('../classes/baoCaoPh.ts');
  const dq: any = await import('../classes/dotBaoCaoPh.ts');
  const { KHOA_MOC_BC_PH_VIEC_GV } = await import('../migrate/prBcPhViecGv.ts');
  const { loadPrincipal } = await import('../permissions.ts') as any;
  const { xoaNho } = await import('../platform/nguCanhRequest.ts') as any;
  const { createApp } = await import('../app.ts');
  console.log('\nN291 · chuyển nhiều HV có Bàn giao, Hoàn tác an toàn, tin đúng người');

  const hang = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const lop = (code: string) => mot('SELECT id FROM classes WHERE code = ?', code).id as number;
  const FT = lop('MB FT 101'), FT2 = lop('MB FT 102'), CP = lop('CP FT 110');
  let soTk = 0;
  const taiKhoan = (role: string, cn: string[]) => accounts.createAccount(P.admin, { email: `n291.${role}.${++soTk}${accounts.EMAIL_SUFFIX}`, password: `matkhau-n291-${soTk}`,
    fullName: `N291 ${role} ${soTk}`, roles: [{ role, branches: cn }] }).userId as number;
  const tvv = taiKhoan('consultant', ['MB']), tvv2 = taiKhoan('consultant', ['MB']), tvvHai = taiKhoan('consultant', ['MB', 'CP']), tvvCp = taiKhoan('consultant', ['CP']);
  const leadCp = mot(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN branches b ON b.id = ur.branch_id WHERE r.key = 'lead_consultant' AND b.code = 'CP' AND ur.status = 'active' ORDER BY ur.id LIMIT 1`)?.id
    ?? taiKhoan('lead_consultant', ['CP']);
  const head = P.mbManager.userId as number, headCp = P.cpManager.userId as number;
  let dem = 0;
  const moiEm = (cuaTvv: number | null = null): number => {
    const ten = `N291 HV ${++dem}`;
    intake.commitIntake(P.admin, { classId: FT, rows: [{ fullName: ten, target: 7, email: `n291.hv${dem}@example.com`, dob: '2010-01-01' }], idempotencyKey: `n291-${dem}` });
    const id = mot('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    if (cuaTvv) conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(cuaTvv, id);
    xoaNho();
    return id;
  };
  const lenhCho = (sid: number) => mot(`SELECT * FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`, sid);
  const lopCua = (sid: number) => mot(`SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'active'`, sid)?.class_id as number | undefined;
  const tenLop = (id: number) => mot('SELECT code FROM classes WHERE id = ?', id).code as string;
  const tin = (u: number, kind: string, sid?: number) => hang(`SELECT * FROM notifications WHERE user_id = ? AND kind = ?${sid ? ` AND entity_type = 'student' AND entity_id = ${sid}` : ''} ORDER BY id`, u, kind);
  /** Việc báo PH từ nguồn khác (không từ quyết định) đang mở của HV. */
  const viecPh = (sid: number) => {
    const luc = new Date().toISOString();
    const th = conn.prepare(`INSERT INTO tinh_hinh_hoc_tap (student_id, class_id, chieu, noi_dung, nguoi_gui, tao_luc) VALUES (?, ?, 'len_tvv', 'Thử N291', ?, ?)`).run(sid, FT, head, luc).lastInsertRowid;
    return Number(conn.prepare(`INSERT INTO viec_bao_ph (student_id, nhan, han, trang_thai, tao_luc, tinh_hinh_id) VALUES (?, 'Thử N291', ?, 'mo', ?, ?)`).run(sid, TODAY, luc, th).lastInsertRowid);
  };

  const may = createApp().listen(0);
  const goc = `http://127.0.0.1:${(may.address() as any).port}/api`;
  const ck = new Map<number, string>();
  const goi = async (u: number, method: string, url: string, body?: unknown): Promise<{ status: number; json: any }> => {
    if (!ck.has(u)) {
      const s = await fetch(`${goc}/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: u }) });
      ck.set(u, (s.headers.get('set-cookie') ?? '').split(';')[0]);
    }
    const r = await fetch(`${goc}${url}`, { method, headers: { 'content-type': 'application/json', cookie: ck.get(u)! }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: r.status, json: await r.json().catch(() => null) };
  };
  const duoc = (r: { status: number; json: any }, viec: string) => { assert(r.status === 200 && !r.json?.failed?.length, `${viec}: ${r.status} ${JSON.stringify(r.json?.error ?? r.json?.failed)}`); return r.json; };
  const tuanSau = addDays(TODAY, 14 - ((new Date(`${TODAY}T00:00:00Z`).getUTCDay() + 6) % 7)), tuanSau2 = addDays(tuanSau, 7);
  const ra = (u: number, sid: number, o: Record<string, unknown> = {}) => goi(u, 'POST', `/students/${sid}/transfer`, { toClassId: FT2, tuan: tuanSau, lyDo: 'Thử N291', ...o });
  const hoan = (u: number, sid: number, dao: number) => goi(u, 'POST', `/students/${sid}/hoan-tac-chuyen-ngay`, { dao });
  const khung = (sid: number) => mot(`SELECT t.* FROM tasks t JOIN task_students s ON s.task_id = t.id WHERE t.tuyen_loai = 'chuyen_lop' AND s.student_id = ? ORDER BY t.id DESC LIMIT 1`, sid);
  /** Lô = lớp nguồn × ngày ra lệnh: cho quyết định của HV về một ngày riêng để lô không lẫn phép khác. */
  let loNgay = 0;
  const loRieng = (): string => { const n = addDays('2020-01-01', ++loNgay); conn.prepare(`UPDATE lenh_chuyen_lop SET ngay_ra_lenh = ? WHERE lop_nguon_id = ? AND ngay_ra_lenh = ?`).run(n, FT, TODAY); return n; };

  try {
    await checkAsync('N291-A · nhiều HV: tick / bỏ tick Bàn giao áp cho MỌI HV của lượt (việc bàn giao + hạn); panel gửi lựa chọn ở mọi lời gọi', async () => {
      const co = [moiEm(), moiEm()], khong = [moiEm(), moiEm()];
      for (const s of co) duoc(await ra(tvv, s, { banGiao: true }), 'có bàn giao');
      for (const s of khong) duoc(await ra(tvv, s, { banGiao: false }), 'không bàn giao');
      assert(co.every((s) => lenhCho(s).han_gvcn), 'có tick: mọi HV có hạn bàn giao');
      assert(khong.every((s) => !lenhCho(s).han_gvcn && !lenhCho(s).han_gvbm), 'không tick: không HV nào có hạn bàn giao');
      const ui = readFileSync('web/src/modules/students/ChuyenLopPanel.tsx', 'utf8').split('export function ChuyenLopNhieuEm')[1];
      assert(/const noiDung = \{[^}]*banGiao: [^,}]*\btao\b/.test(ui) && ui.includes('/transfer`, { ...noiDung,') && /const tao = [^;]*taoBanGiao;/.test(ui) && ui.includes('<SeGiao '), 'panel nhiều HV có khối "việc tự giao" và gửi banGiao');
    });

    await checkAsync('N291-B1 · "Ngay hôm nay" sang chi nhánh khác khi báo PH chưa xong: TVV cũ giữ + ghi được, Lead TVV mới MỘT tin; Hoàn tác trả lại; đổi TVV thì việc rời TVV cũ', async () => {
      const a = moiEm(tvv), v1 = viecPh(a), v2 = viecPh(a);
      const r = duoc(await ra(tvv, a, { toClassId: CP, tuan: TODAY }), 'chuyển ngay');
      const giu = (id: number) => mot('SELECT phu_trach_id AS u, trang_thai AS tt FROM viec_bao_ph WHERE id = ?', id);
      assert(lopCua(a) === CP && giu(v1).u === tvv && giu(v2).u === tvv && giu(v1).tt === 'mo', `TVV cũ đứng tên: ${JSON.stringify([giu(v1), giu(v2)])}`);
      assert(tin(leadCp, 'tvv_lam_not', a).length === 1, `Lead CP một tin: ${tin(leadCp, 'tvv_lam_not', a).length}`);
      assert(hang(`SELECT DISTINCT user_id FROM notifications WHERE kind = 'tvv_lam_not' AND entity_id = ?`, a).length === 1, 'chỉ Lead chi nhánh mới nhận');
      const cv = (await goi(tvv, 'GET', '/my-work')).json;
      assert(JSON.stringify(cv).includes(`N291 HV ${dem}`), 'việc còn ở Công việc của TVV cũ');
      assert((await goi(tvv, 'GET', `/y-thuc/bao-ph/${v1}`)).status === 200, 'TVV cũ mở được panel việc');
      assert((await goi(tvv2, 'POST', '/y-thuc/bao-ph/ghi', { viecIds: [v1], ketQua: 'da_bao', ngay: TODAY, ghiChu: 'Không phải TVV của HV' })).status === 403, 'TVV khác ở chi nhánh cũ 403');
      duoc(await hoan(tvv, a, r.dao), 'Hoàn tác');
      assert(lopCua(a) === FT && giu(v1).u === null && !tin(leadCp, 'tvv_lam_not', a).length, 'Hoàn tác: việc về như cũ, gỡ tin');
      duoc(await ra(tvv, a, { toClassId: CP, tuan: TODAY }), 'chuyển lại');
      const pn = await goi(tvv, 'GET', `/giao-viec/bao_ph/${v1}`);
      assert(pn.status === 200 && pn.json.phuTrach?.[0]?.id === tvv, `panel việc: TVV cũ vẫn là người phụ trách: ${pn.status} ${JSON.stringify(pn.json?.phuTrach)}`);
      assert((await goi(tvv2, 'GET', `/giao-viec/bao_ph/${v1}`)).status === 403, 'TVV khác ở chi nhánh cũ: 403');
      const v3 = viecPh(a);   // N223: việc đang mở của một HV chung một người phụ trách (trigger) — việc thêm khi còn việc dở cũng về TVV cũ
      assert(giu(v3).u === tvv, `việc thêm cùng người: ${JSON.stringify(giu(v3))}`);
      duoc(await goi(tvv, 'POST', '/y-thuc/bao-ph/ghi', { viecIds: [v1], ketQua: 'da_bao', ngay: TODAY, ghiChu: 'Đã gọi phụ huynh xong' }), 'TVV cũ ghi kết quả');
      assert(giu(v1).tt === 'xong' && giu(v2).tt === 'mo', 'chỉ việc vừa ghi xong');
      duoc(await goi(P.admin.userId, 'PATCH', `/students/${a}`, { consultantUserId: tvvCp }), 'đổi TVV');
      assert(giu(v2).u !== tvv, 'HV đổi TVV: việc còn mở rời TVV cũ');
      assert((await goi(tvv, 'POST', '/y-thuc/bao-ph/ghi', { viecIds: [v2], ketQua: 'da_bao', ngay: TODAY, ghiChu: 'Không còn là TVV' })).status === 403, 'hết là TVV của HV: 403');
    });

    await checkAsync('N291-B1b · TVV có cả hai chi nhánh, hoặc chuyển trong chi nhánh: không đổi người, không tin; quyết định tới tuần (chạy theo lô) cũng giữ TVV cũ', async () => {
      const hai = moiEm(tvvHai), trong = moiEm(tvv), v = [viecPh(hai), viecPh(trong)];
      duoc(await ra(head, hai, { toClassId: CP, tuan: TODAY }), 'hai chi nhánh'); duoc(await ra(head, trong, { tuan: TODAY }), 'trong chi nhánh');
      for (const id of v) assert(mot('SELECT phu_trach_id AS u FROM viec_bao_ph WHERE id = ?', id).u === null, 'không đứng tên');
      assert(!tin(leadCp, 'tvv_lam_not', hai).length && !hang(`SELECT 1 FROM notifications WHERE kind = 'tvv_lam_not' AND entity_id = ?`, trong).length, 'không tin');
      const lo = [moiEm(tvv), moiEm(tvv)], vl = lo.map(viecPh);
      for (const s of lo) duoc(await ra(head, s, { toClassId: CP }), 'ra tuần sau');
      const cu = cfg.demoToday();
      try { cfg.setConfig('demo_date', tuanSau); xoaNho(); lenh.thiHanhLenhDenHan(tuanSau); } finally { cfg.setConfig('demo_date', cu); xoaNho(); }
      lo.forEach((s, i) => {
        assert(lopCua(s) === CP && mot('SELECT phu_trach_id AS u FROM viec_bao_ph WHERE id = ?', vl[i]).u === tvv, 'chạy lô: TVV cũ giữ việc');
        assert(tin(leadCp, 'tvv_lam_not', s).length === 1, 'mỗi HV một tin cho Lead mới');
      });
    });

    await checkAsync('N291-B2 · TVV sửa / huỷ quyết định giữa khoá của Head: Head MỘT tin mỗi lần; tự sửa thì không; lưu lại không đổi gì thì không; Cuối khoá Head chốt vẫn 403', async () => {
      const a = moiEm(), b = moiEm();
      duoc(await ra(head, a), 'Head ra'); duoc(await ra(tvv, a, { toClassId: CP }), 'TVV sửa');
      assert(tin(head, 'lenh_doi', a).length === 1 && tin(head, 'lenh_doi', a)[0].title.includes('đổi'), `Head một tin: ${JSON.stringify(tin(head, 'lenh_doi', a).map((x) => x.title))}`);
      duoc(await ra(tvv, a, { tuan: tuanSau2, toClassId: CP }), 'TVV tự sửa');
      assert(tin(head, 'lenh_doi', a).length === 1 && !tin(tvv, 'lenh_doi', a).length, 'tự sửa: không tin');
      duoc(await ra(head, b), 'Head ra'); duoc(await goi(tvv, 'POST', `/lenh-chuyen/${lenhCho(b).id}/huy`, {}), 'TVV huỷ');
      assert(tin(head, 'lenh_doi', b).length === 1 && tin(head, 'lenh_doi', b)[0].title.includes('huỷ'), 'huỷ: Head một tin');
      const c = moiEm(); duoc(await ra(head, c), 'Head ra');
      conn.prepare(`UPDATE lenh_chuyen_lop SET boi_canh = 'cuoi-khoa' WHERE student_id = ?`).run(c);
      assert((await ra(tvv, c, { toClassId: CP })).status === 403 && lenhCho(c).lop_dich_id === FT2 && !tin(head, 'lenh_doi', c).length, 'Cuối khoá Head chốt: vẫn khoá');
    });

    await checkAsync('N291-B3 · GVCN đã đề xuất: panel Chuyển lớp nhận sẵn lớp, tuần, lý do, tên người đề xuất; có quyết định rồi / không đề xuất thì không', async () => {
      const a = moiEm(), b = moiEm();
      const gvcn = mot(`SELECT user_id AS id FROM teacher_assignments WHERE class_id = ? AND is_core = 1 AND status = 'active' ORDER BY id LIMIT 1`, FT).id;
      duoc(await goi(gvcn, 'POST', `/students/${a}/de-xuat-chuyen-lop`, { toClassId: CP, tuan: tuanSau2, lyDo: 'Hợp lịch học' }), 'GVCN đề xuất');
      const x = duoc(await goi(tvv, 'GET', `/students/${a}/chuyen-lop`), 'xem');
      assert(x.deXuat?.lopDichId === CP && x.deXuat.tuan === tuanSau2 && x.deXuat.lyDo === 'Hợp lịch học' && x.deXuat.nguoi, `điền sẵn: ${JSON.stringify(x.deXuat)}`);
      assert((await goi(tvv, 'GET', `/students/${b}/chuyen-lop`)).json.deXuat === null, 'HV không có đề xuất: null');
      assert((await goi(tvvCp, 'GET', `/students/${a}/chuyen-lop`)).status === 403, 'TVV chi nhánh khác không đọc được');
    });

    await checkAsync('N291-C1 · ghi đè nhiều quyết định rồi Hoàn tác: HV có quyết định cũ về đúng bản cũ (lớp, tuần, lý do, người ra, Bàn giao), HV mới hết quyết định; bảng HV nêu quyết định đang có', async () => {
      const a = moiEm(), b = moiEm();
      duoc(await ra(head, a, { toClassId: CP, tuan: tuanSau2, lyDo: 'Bản của Head', banGiao: false }), 'Head ra');
      const cu = lenhCho(a);
      const dong = (await goi(tvv, 'GET', `/classes/${FT}/roster`)).json.find((r: any) => r.id === a);
      assert(dong.lenhChuyen?.lop === tenLop(CP) && dong.lenhChuyen.tuan === tuanSau2, `hàng HV: ${JSON.stringify(dong.lenhChuyen)}`);
      const dao: [number, number][] = [];
      for (const s of [a, b]) dao.push([s, duoc(await ra(tvv, s, { lyDo: 'Cả lượt', banGiao: true }), 'ghi đè').dao]);
      assert(lenhCho(a).lop_dich_id === FT2 && dao.every(([, d]) => d), 'đã ghi đè, có số Hoàn tác');
      for (const [s, d] of dao.reverse()) duoc(await hoan(tvv, s, d), 'Hoàn tác');
      const nay = lenhCho(a);
      const lech = ['id', 'lop_dich_id', 'tuan_bat_dau', 'ly_do', 'nguoi_ra_lenh', 'han_gvcn', 'han_gvbm', 'huong', 'boi_canh', 'muc_tieu'].filter((c) => nay?.[c] !== cu[c]);
      assert(!lech.length && !lenhCho(b), `lệch: ${lech.map((c) => `${c} ${cu[c]}→${nay?.[c]}`)}`);
      assert(!tin(head, 'lenh_doi', a).length, 'tin "đã đổi quyết định" được gỡ');
      assert((await hoan(tvv, a, dao[1][1])).status === 409, 'bấm Hoàn tác lần hai: 409');
    });

    await checkAsync('N291-C2 · người khác sửa / huỷ sau đó, hoặc HV đã sang lớp: Hoàn tác báo 409 nêu tên, dữ liệu không đổi', async () => {
      const a = moiEm(), b = moiEm(), c = moiEm();
      const tenHead = mot('SELECT full_name AS t FROM users WHERE id = ?', head).t as string;
      const da = duoc(await ra(tvv, a), 'TVV ra').dao, db_ = duoc(await ra(tvv, b), 'TVV ra').dao, dc = duoc(await ra(tvv, c), 'TVV ra').dao;
      duoc(await ra(head, a, { toClassId: CP }), 'Head sửa'); duoc(await goi(head, 'POST', `/lenh-chuyen/${lenhCho(b).id}/huy`, {}), 'Head huỷ');
      duoc(await ra(head, c, { tuan: TODAY }), 'Head chuyển ngay');
      const truoc = JSON.stringify(hang('SELECT * FROM lenh_chuyen_lop WHERE student_id IN (?, ?, ?) ORDER BY id', a, b, c));
      const r1 = await hoan(tvv, a, da), r2 = await hoan(tvv, b, db_), r3 = await hoan(tvv, c, dc);
      assert([r1, r2, r3].every((r) => r.status === 409), `409: ${[r1, r2, r3].map((r) => r.status)}`);
      assert(r1.json.error.includes(tenHead) && r2.json.error.includes(tenHead), `nêu tên: ${r1.json.error} | ${r2.json.error}`);
      assert(truoc === JSON.stringify(hang('SELECT * FROM lenh_chuyen_lop WHERE student_id IN (?, ?, ?) ORDER BY id', a, b, c)) && lopCua(c) === FT2, 'dữ liệu không đổi');
      assert((await hoan(tvvCp, a, da)).status === 403, 'TVV chi nhánh khác: 403');
    });

    await checkAsync('N291-C3 · "Ngay hôm nay" sang chi nhánh khác: Head chi nhánh mới nhận tin nhận HV (N329: "chuyển vào lớp", không thêm "Đã nhận")', async () => {
      const a = moiEm();
      const docTin = () => hang(`SELECT title, body FROM notifications WHERE kind = 'sap_nhan' AND user_id = ? AND entity_id = ? AND dedup_key LIKE ?`, headCp, CP, `%:${TODAY}`);
      /* Lớp nguồn còn HV khác chờ sang cùng lớp: tin vẫn "Sắp nhận" nhưng nêu số đã nhận hôm nay. */
      const cho = moiEm(); duoc(await ra(tvv, cho, { toClassId: CP }), 'HV chờ');
      duoc(await ra(tvv, a, { toClassId: CP, tuan: TODAY }), 'chuyển ngay');
      assert(docTin().length === 1 && /^Sắp nhận/.test(docTin()[0].title) && /đã nhận \d+ hôm nay/.test(docTin()[0].body), `còn HV chờ: ${JSON.stringify(docTin())}`);
      const b = moiEm(), hetCho = hang(`SELECT id FROM lenh_chuyen_lop WHERE lop_nguon_id = ? AND lop_dich_id = ? AND trang_thai = 'cho'`, FT, CP).map((x) => x.id);
      conn.prepare(`UPDATE lenh_chuyen_lop SET trang_thai = 'huy' WHERE id IN (SELECT value FROM json_each(?))`).run(JSON.stringify(hetCho));
      duoc(await ra(tvv, b, { toClassId: CP, tuan: TODAY }), 'chuyển ngay');
      assert(tin(headCp, 'transfer_in', b).length === 1, `Head CP một tin "chuyển vào lớp": ${JSON.stringify(tin(headCp, 'transfer_in', b))}`);
    });

    await checkAsync('N291-C4a · TVV báo PH xong việc Chuyển lớp: GVCN không nhận tin "đã báo PH vi phạm"', async () => {
      const a = moiEm(tvv);
      duoc(await ra(head, a), 'Head ra');
      const v = mot('SELECT id FROM viec_bao_ph WHERE lenh_chuyen_id = ?', lenhCho(a).id)?.id;
      assert(v, 'quyết định sinh việc Trao đổi với PH');
      duoc(await goi(tvv, 'POST', '/y-thuc/bao-ph/ghi', { viecIds: [v], ketQua: 'da_bao', ngay: TODAY, ghiChu: 'Đã báo phụ huynh lớp mới' }), 'ghi');
      assert(!hang(`SELECT 1 FROM notifications WHERE kind = 'discipline_de_biet' AND dedup_key LIKE ?`, `bao-ph-vp:${v}%`).length, 'không tin vi phạm');
    });

    await checkAsync('N291-C4b · đổi lớp đến: tin "Sắp nhận" của lớp đến cũ không còn kể HV này', async () => {
      const a = moiEm();
      const sapNhan = (id: number) => hang(`SELECT title FROM notifications WHERE title LIKE ?`, `Sắp nhận % vào lớp ${tenLop(id)}`).map((x) => Number(/Sắp nhận (\d+)/.exec(x.title)?.[1] ?? 0));
      const dem0 = hang(`SELECT COUNT(*) AS n FROM lenh_chuyen_lop WHERE lop_nguon_id = ? AND lop_dich_id = ? AND trang_thai = 'cho'`, FT, CP)[0].n as number;
      duoc(await ra(head, a, { toClassId: CP }), 'Head ra');
      assert(sapNhan(CP).includes(dem0 + 1), `trước: lớp đến cũ báo ${dem0 + 1}: ${sapNhan(CP)}`);
      duoc(await ra(head, a, { toClassId: FT2 }), 'đổi lớp đến');
      assert(!sapNhan(CP).includes(dem0 + 1), `sau: lớp đến cũ không còn báo ${dem0 + 1}: ${sapNhan(CP)}`);
    });

    await checkAsync('N291-C4c · lô còn HV đã sang lớp theo tuyến: huỷ HV cuối cùng còn chờ không làm việc chính "Dừng hẳn", không tin dừng; lô không còn ai thì vẫn dừng', async () => {
      const a = moiEm(), b = moiEm(), c = moiEm();
      loRieng();
      for (const s of [a, b]) duoc(await ra(head, s, { banGiao: true }), 'ra');
      const t0 = khung(a);
      assert(t0 && khung(b).id === t0.id, 'một việc chính cho cả lô');
      conn.prepare(`UPDATE lenh_chuyen_lop SET trang_thai = 'da_chuyen' WHERE student_id = ?`).run(a);
      duoc(await goi(head, 'POST', `/lenh-chuyen/${lenhCho(b).id}/huy`, {}), 'huỷ HV cuối');
      const sau = mot('SELECT progress, title FROM tasks WHERE id = ?', t0.id);
      assert(sau.progress !== 'stopped', `việc chính không dừng: ${JSON.stringify(sau)}`);
      loRieng();
      duoc(await ra(head, c, { banGiao: true }), 'ra lô khác');
      const t1 = khung(c).id;
      duoc(await goi(head, 'POST', `/lenh-chuyen/${lenhCho(c).id}/huy`, {}), 'huỷ');
      assert(mot('SELECT progress FROM tasks WHERE id = ?', t1).progress === 'stopped', 'lô hết HV: dừng như cũ');
    });

    /** Tin "Dừng hẳn" / "Xong" của việc chính. */
    const tinChinh = (id: number, u?: number) => hang(`SELECT user_id AS u, dedup_key AS k FROM notifications WHERE (dedup_key LIKE ? OR dedup_key LIKE ?)`, `gv:van_hanh:${id}:dung:%`, `gv:van_hanh:${id}:xong:%`).filter((x) => !u || x.u === u);
    await checkAsync('N291-D1 · huỷ: người ra cũ chỉ nhận tin "đã huỷ", không thêm "Dừng hẳn"; Hoàn tác: việc chính mở lại, gỡ tin dừng, không tin mới', async () => {
      const a = moiEm(), b = moiEm();
      loRieng();
      duoc(await ra(head, a, { banGiao: true }), 'Head ra');
      const id = khung(a).id, l = lenhCho(a).id;
      conn.prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) VALUES ('van_hanh', ?, ?, 'tay', ?, ?)`).run(id, P.admin.userId, head, new Date().toISOString());
      duoc(await goi(tvv, 'POST', `/lenh-chuyen/${l}/huy`, {}), 'TVV huỷ');
      assert(mot('SELECT progress FROM tasks WHERE id = ?', id).progress === 'stopped' && tin(head, 'lenh_doi', a).length === 1, 'việc chính dừng, Head có tin huỷ');
      assert(!tinChinh(id, head).length && tinChinh(id, P.admin.userId).length === 1, `chỉ người theo dõi khác nhận "Dừng hẳn": ${JSON.stringify(tinChinh(id))}`);
      const truoc = mot('SELECT MAX(id) AS m FROM notifications').m;
      const kp = lenh.khoiPhucLenh(loadPrincipal(tvv), [l]); xoaNho();
      assert(kp.ok.length === 1, `khôi phục: ${JSON.stringify(kp.failed)}`);
      assert(mot('SELECT progress FROM tasks WHERE id = ?', id).progress !== 'stopped' && !tinChinh(id).length, 'mở lại, gỡ tin dừng');
      assert(!hang(`SELECT dedup_key FROM notifications WHERE id > ? AND dedup_key LIKE ?`, truoc, `gv:van_hanh:${id}:%`).length, 'Hoàn tác không báo việc chính');
      loRieng();
      const dao = duoc(await ra(tvv, b, { banGiao: true }), 'TVV ra').dao, ib = khung(b).id;
      duoc(await hoan(tvv, b, dao), 'Hoàn tác lượt ra mới');
      assert(mot('SELECT progress FROM tasks WHERE id = ?', ib).progress === 'stopped' && !tinChinh(ib).length, 'Hoàn tác: việc chính dừng mà không tin');
    });

    await checkAsync('N291-D2 · tắt Bàn giao rồi Hoàn tác / bật lại / huỷ: gỡ tin "không bàn giao"; tắt khi đã có việc: mỗi người một tin', async () => {
      const tat = (l: number) => hang(`SELECT 1 FROM notifications WHERE dedup_key = ?`, `cl-khong-bg:${l}`).length;
      const a = moiEm(tvv), b = moiEm(tvv), c = moiEm(tvv);
      const da = duoc(await ra(head, a, { banGiao: false }), 'ra').dao, la = lenhCho(a).id;
      duoc(await ra(head, b, { banGiao: false }), 'ra'); duoc(await ra(head, c, { banGiao: false }), 'ra');
      const lb = lenhCho(b).id, lc = lenhCho(c).id;
      assert([la, lb, lc].every(tat), 'tắt: có tin');
      duoc(await hoan(head, a, da), 'Hoàn tác'); duoc(await ra(head, b, { banGiao: true }), 'bật lại'); duoc(await goi(head, 'POST', `/lenh-chuyen/${lc}/huy`, {}), 'huỷ');
      assert(![la, lb, lc].some(tat), `gỡ: ${[la, lb, lc].map(tat)}`);
      loRieng();
      const d = moiEm(tvv);
      duoc(await ra(head, d, { banGiao: true }), 'ra'); const id = khung(d).id;
      duoc(await ra(head, d, { banGiao: false }), 'tắt');
      const nhan = hang(`SELECT user_id AS u FROM notifications WHERE dedup_key = ?`, `cl-khong-bg:${lenhCho(d).id}`).map((x: any) => x.u);
      assert(nhan.length > 0 && mot('SELECT progress FROM tasks WHERE id = ?', id).progress === 'stopped' && nhan.every((u: number) => !tinChinh(id, u).length),
        `tắt khi đã có việc: người nhận "không cần bàn giao" không thêm "Dừng hẳn": ${JSON.stringify({ nhan, dung: tinChinh(id) })}`);
    });

    await checkAsync('N291-D3 · tin nhận HV kể đủ tuần; hết HV chờ mà đã có HV vào hôm nay thì thành "Đã nhận"; Chỉ đổi lý do: tin người ra cũ nói "lý do", không "A → A"', async () => {
      conn.prepare(`UPDATE lenh_chuyen_lop SET trang_thai = 'huy' WHERE lop_nguon_id = ? AND lop_dich_id = ?`).run(FT, CP);
      conn.prepare(`DELETE FROM notifications WHERE kind = 'sap_nhan'`).run();
      const a = moiEm(), b = moiEm(), c = moiEm();
      const docTin = () => mot(`SELECT title, body FROM notifications WHERE kind = 'sap_nhan' AND user_id = ? AND entity_id = ?`, headCp, CP);
      duoc(await ra(tvv, a, { toClassId: CP }), 'tuần 1'); duoc(await ra(tvv, b, { toClassId: CP, tuan: tuanSau2 }), 'tuần 2');
      assert(/^Sắp nhận 2 HV/.test(docTin().title) && /vào lớp từ W\d [A-Z]{3}, W\d [A-Z]{3}$/.test(docTin().body), `đủ tuần: ${JSON.stringify(docTin())}`);
      duoc(await ra(tvv, c, { toClassId: CP, tuan: TODAY }), 'hôm nay');
      for (const s of [a, b]) duoc(await goi(tvv, 'POST', `/lenh-chuyen/${lenhCho(s).id}/huy`, {}), 'huỷ');
      assert(!docTin() || /^Đã nhận 1 HV/.test(docTin().title), `hết HV chờ: ${JSON.stringify(docTin())}`);
      const d = moiEm(); duoc(await ra(head, d), 'Head ra'); duoc(await ra(tvv, d, { lyDo: 'Chữ khác' }), 'TVV đổi lý do');
      const t = tin(head, 'lenh_doi', d)[0];
      assert(t.body.startsWith('Chỉ đổi lý do · ') && !t.body.includes('→'), `thân tin: ${t.body}`);
    });

    await checkAsync('N291-D4 · một HV đã sang lớp: tên, mô tả và Liên quan của việc chính cùng số HV', async () => {
      const a = moiEm(), b = moiEm();
      loRieng();
      for (const s of [a, b]) duoc(await ra(head, s, { banGiao: true }), 'ra');
      const id = khung(a).id;
      conn.prepare(`UPDATE lenh_chuyen_lop SET trang_thai = 'da_chuyen' WHERE student_id = ?`).run(a);
      duoc(await ra(head, b, { banGiao: true, lyDo: 'Lý do khác' }), 'sửa HV còn lại');
      const v = mot('SELECT title, note, (SELECT COUNT(*) FROM task_students s WHERE s.task_id = t.id) AS n FROM tasks t WHERE id = ?', id);
      assert(v.title.includes('2 HV') && v.n === 2 && v.note.includes('2 HV'), JSON.stringify(v));
    });

    await checkAsync('N291-D5 · "Ngay hôm nay" sang chi nhánh khác rồi Hoàn tác: phần việc Meeting về chi nhánh cũ', async () => {
      const a = moiEm(), cn = (id: number) => mot('SELECT branch_id AS b FROM classes WHERE id = ?', id).b;
      const luc = new Date().toISOString();
      const ph = Number(conn.prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, status, created_at, updated_at) VALUES (?, ?, 'cx_meeting_student', 'pending', ?, ?)`).run(mot('SELECT id FROM assessment_attempts LIMIT 1').id, a, luc, luc).lastInsertRowid);
      const m = Number(conn.prepare(`INSERT INTO meeting_phan (phoi_hop_id, phan, branch_id, trang_thai, tao_luc) VALUES (?, 'xep_lich', ?, 'mo', ?)`).run(ph, cn(FT), luc).lastInsertRowid);
      const o = () => mot('SELECT branch_id AS b FROM meeting_phan WHERE id = ?', m).b;
      const dao = duoc(await ra(head, a, { toClassId: CP, tuan: TODAY }), 'chuyển').dao;
      assert(o() === cn(CP), 'chuyển: theo chi nhánh mới');
      duoc(await hoan(head, a, dao), 'Hoàn tác');
      assert(o() === cn(FT), 'Hoàn tác: về chi nhánh cũ');
    });

    await checkAsync('N291-E1 · GVCN đã đề xuất, Head lưu quyết định ở panel (không qua thẻ duyệt): thẻ đóng NGAY trong lượt lưu; Hoàn tác thì thẻ chờ lại, gỡ tin — "Ngay hôm nay" và "Từ tuần …"', async () => {
      const gvcn = mot(`SELECT user_id AS id FROM teacher_assignments WHERE class_id = ? AND is_core = 1 AND status = 'active' ORDER BY id LIMIT 1`, FT).id as number;
      const the = (sid: number) => hang(`SELECT * FROM yeu_cau_duyet WHERE loai = 'de_xuat_chuyen_lop' AND doi_tuong_id = ? ORDER BY id`, sid);
      const tinThe = (id: number) => hang(`SELECT 1 FROM notifications WHERE user_id = ? AND dedup_key = ?`, gvcn, `duyet_ket_qua:${id}`).length;
      const deXuat = async (sid: number) => duoc(await goi(gvcn, 'POST', `/students/${sid}/de-xuat-chuyen-lop`, { toClassId: FT2, tuan: tuanSau, lyDo: 'Hợp lịch học' }), 'GVCN đề xuất');
      for (const tuan of [TODAY, tuanSau]) {
        const a = moiEm(); await deXuat(a);
        const truoc = the(a)[0];
        const r = duoc(await ra(head, a, { tuan }), `Head lưu ${tuan}`);
        assert(the(a).length === 1 && the(a)[0].trang_thai === 'tu_dong' && tinThe(truoc.id) === 1, `${tuan}: thẻ đóng ngay, GVCN một tin: ${the(a)[0].trang_thai} · ${tinThe(truoc.id)}`);
        duoc(await hoan(head, a, r.dao), `Hoàn tác ${tuan}`);
        assert(JSON.stringify(the(a)) === JSON.stringify([truoc]) && !tinThe(truoc.id), `${tuan}: thẻ về y như trước, gỡ tin: ${JSON.stringify(the(a))}`);
        /* Thẻ chờ lại vẫn duyệt được như thường, GVCN nhận tin "Đã duyệt". */
        const d = await goi(head, 'POST', `/yeu-cau/${truoc.id}/duyet`, { duLieu: { lopDichId: FT2, tuan: tuanSau } });
        assert(d.status === 200 && lenhCho(a)?.tu_yeu_cau_id === truoc.id && the(a)[0].trang_thai === 'duyet' && tinThe(truoc.id) === 1, `${tuan}: duyệt lại: ${d.status} ${JSON.stringify(d.json?.error)}`);
      }
      /* Sau "Ngay hôm nay", GVCN lớp mới đề xuất tiếp rồi Head mới Hoàn tác: đề xuất cũ chờ lại, đề xuất của lớp mới tự đóng (không lỗi trùng thẻ). */
      const b = moiEm(); await deXuat(b);
      const r = duoc(await ra(head, b, { tuan: TODAY }), 'chuyển ngay');
      const id2 = duoc(await goi(P.admin.userId, 'POST', `/students/${b}/de-xuat-chuyen-lop`, { tuan: tuanSau, lyDo: 'Lớp mới đề xuất' }), 'đề xuất ở lớp mới').id as number;
      duoc(await hoan(head, b, r.dao), 'Hoàn tác');
      assert(the(b).map((x) => x.trang_thai).join() === 'cho,tu_dong' && the(b)[1].id === id2, `hai thẻ: ${the(b).map((x) => x.trang_thai)}`);
    });

    await checkAsync('N291-E2 · thẻ đề xuất treo từ trước (HV đã rời lớp của thẻ): lượt quét tự đóng; HV còn ở lớp của thẻ thì giữ', async () => {
      const gvcn = mot(`SELECT user_id AS id FROM teacher_assignments WHERE class_id = ? AND is_core = 1 AND status = 'active' ORDER BY id LIMIT 1`, FT).id as number;
      const a = moiEm(), b = moiEm();
      for (const s of [a, b]) duoc(await goi(gvcn, 'POST', `/students/${s}/de-xuat-chuyen-lop`, { tuan: tuanSau }), 'đề xuất');
      conn.prepare(`UPDATE enrollments SET class_id = ? WHERE student_id = ? AND status = 'active'`).run(FT2, a);
      const { DINH_NGHIA_LOAI } = await import('../duyet/loaiYeuCau.ts') as any;
      const chet = DINH_NGHIA_LOAI.find((d: any) => d.loai === 'de_xuat_chuyen_lop').chet.sql;
      const ds = hang(`SELECT y.hoc_vien_id AS s FROM yeu_cau_duyet y WHERE y.trang_thai = 'cho' AND y.loai = 'de_xuat_chuyen_lop' AND y.hoc_vien_id IN (?, ?) AND (${chet})`, a, b).map((x) => x.s);
      assert(ds.length === 1 && ds[0] === a, `chỉ thẻ của HV đã rời lớp: ${JSON.stringify(ds)}`);
    });

    await checkAsync('N291-E3 · người ra quyết định cũ bị khoá / hết vai / sang chi nhánh khác: không nhận tin có tên HV (sửa, huỷ, huỷ nhiều); người còn quyền vẫn nhận', async () => {
      const viec: [string, (u: number) => void][] = [
        ['khoá', (u) => conn.prepare(`UPDATE users SET status = 'deleted' WHERE id = ?`).run(u)],
        ['hết vai', (u) => conn.prepare(`UPDATE user_roles SET status = 'ended' WHERE user_id = ?`).run(u)],
        ['sang CP', (u) => conn.prepare(`UPDATE user_roles SET branch_id = (SELECT id FROM branches WHERE code = 'CP') WHERE user_id = ?`).run(u)],
        ['còn quyền', () => {}],
      ];
      for (const [ten, doi] of viec) {
        const u = taiKhoan('consultant', ['MB']), a = moiEm(), b = moiEm(), c = moiEm(), d = moiEm();
        for (const s of [a, b, c, d]) duoc(await ra(u, s), 'ra');
        doi(u); xoaNho();
        conn.prepare('DELETE FROM notifications WHERE user_id = ?').run(u);
        duoc(await ra(head, a, { tuan: tuanSau2 }), 'sửa');
        duoc(await goi(head, 'POST', `/lenh-chuyen/${lenhCho(b).id}/huy`, {}), 'huỷ');
        assert(lenh.huyNhieuLenh(P.mbManager, [lenhCho(c).id, lenhCho(d).id], null).ok.length === 2, 'huỷ nhiều');
        const n = hang(`SELECT kind, title FROM notifications WHERE user_id = ? AND kind = 'lenh_doi'`, u);
        assert(n.length === (ten === 'còn quyền' ? 3 : 0), `${ten}: ${JSON.stringify(n.map((x) => x.title))}`);
      }
    });

    await checkAsync('N291-E4 · HV có họp vi phạm đang mở (PR-78) sang chi nhánh khác "Ngay hôm nay" rồi Hoàn tác (lưu thẳng · duyệt đề xuất rồi Huỷ quyết định): phần họp, người phụ trách, người theo dõi, lịch sử giao về đúng như trước', async () => {
      const viol: any = await import('../yThuc/violations.ts'), xu: any = await import('../yThuc/xuLy.ts');
      const [cxMb, cxMb2, cxCp] = [taiKhoan('cx', ['MB']), taiKhoan('cx', ['MB']), taiKhoan('cx', ['CP'])];
      const gvcn = mot(`SELECT user_id AS id FROM teacher_assignments WHERE class_id = ? AND is_core = 1 AND status = 'active' ORDER BY id LIMIT 1`, FT).id as number;
      for (const duong of ['lưu thẳng', 'duyệt đề xuất']) {
        const a = moiEm(tvv);
        const vp = viol.recordViolation(P.subjectTeacher, { studentId: a, category: 'homework', ten: 'Không làm bài N291', occurredOn: addDays(TODAY, -1) }).violation.id as number;
        xoaNho(); xu.khaiBac(P.coreTeacher, a, { bac: 3, ghiChu: 'WL1 theo hồ sơ cũ' });
        xoaNho(); const mid = xu.xacNhanXuLy(P.coreTeacher, a, { violationIds: [vp], performedOn: TODAY, performerName: null, note: 'Nhắc nhở và hẹn họp phụ huynh' }).id as number;
        conn.prepare(`UPDATE meeting_phan SET phu_trach_id = ?, giao_boi = ?, giao_luc = ? WHERE xu_ly_id = ? AND phan = 'ket_qua'`).run(cxMb2, head, new Date().toISOString(), mid);
        xoaNho();
        const CUA = 'ref_id IN (SELECT id FROM meeting_phan WHERE xu_ly_id = ?)';
        const anh = () => JSON.stringify([hang('SELECT * FROM meeting_phan WHERE xu_ly_id = ? ORDER BY id', mid),
          hang(`SELECT ref_id, user_id, nguon, them_boi FROM viec_theo_doi WHERE loai = 'meeting' AND ${CUA} ORDER BY ref_id, user_id`, mid), hang(`SELECT * FROM viec_giao_lan WHERE loai = 'meeting' AND ${CUA} ORDER BY id`, mid),
          hang(`SELECT v.id, v.phu_trach_id, v.nguoi_luat, (SELECT group_concat(t.user_id || t.nguon) FROM (SELECT * FROM viec_theo_doi ORDER BY user_id) t WHERE t.loai = 'bao_ph' AND t.ref_id = v.id) AS td,
            (SELECT count(*) FROM viec_giao_lan l WHERE l.loai = 'bao_ph' AND l.ref_id = v.id) AS lan FROM viec_bao_ph v WHERE v.student_id = ? ORDER BY v.id`, a)]);
        const cx = () => hang(`SELECT DISTINCT user_id AS u FROM viec_theo_doi WHERE loai = 'meeting' AND nguon = 'cx' AND ${CUA}`, mid).map((r) => r.u);
        let dao = 0, the = 0;
        if (duong !== 'lưu thẳng') the = duoc(await goi(gvcn, 'POST', `/students/${a}/de-xuat-chuyen-lop`, { toClassId: CP, tuan: TODAY, lyDo: 'Chuyển nhà' }), 'đề xuất').id;
        const truoc = anh();
        assert(cx().includes(cxMb) && !cx().includes(cxCp), `${duong}: CX chi nhánh cũ đang theo dõi: ${cx()}`);
        if (the) duoc(await goi(P.admin.userId, 'POST', `/yeu-cau/${the}/duyet`, { duLieu: { lopDichId: CP, tuan: TODAY } }), 'duyệt');
        else dao = duoc(await ra(head, a, { toClassId: CP, tuan: TODAY }), 'chuyển ngay').dao;
        assert(lopCua(a) === CP && hang('SELECT branch_id AS b, phu_trach_id AS pt FROM meeting_phan WHERE xu_ly_id = ?', mid).every((r) => r.b === mot('SELECT branch_id AS b FROM classes WHERE id = ?', CP).b && r.pt === null) && cx().includes(cxCp) && !cx().includes(cxMb), `${duong}: sau chuyển theo chi nhánh mới`);
        /* Việc khác thêm người theo dõi sau lần chuyển (SQLite dùng lại id vừa xoá) — không chặn Hoàn tác. */
        for (let i = 0; i < 4; i++) conn.prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, luc) VALUES ('task', ?, ?, 'tay', ?)`).run(990000 + a * 10 + i, head, new Date().toISOString());
        if (the) duoc(await goi(P.admin.userId, 'POST', `/yeu-cau/${the}/huy-quyet-dinh`, {}), 'Huỷ quyết định');
        else duoc(await hoan(head, a, dao), 'Hoàn tác');
        assert(lopCua(a) === FT && anh() === truoc, `${duong}: về đúng như trước\n${truoc}\n${anh()}`);
        conn.prepare(`DELETE FROM viec_theo_doi WHERE loai = 'task' AND ref_id BETWEEN ? AND ?`).run(990000 + a * 10, 990000 + a * 10 + 3);
      }
    });

    await checkAsync('N291-C5 · sửa quyết định: việc chính theo lớp / tuần / lý do + người ra mới; người đã sửa mô tả hoặc đổi phụ trách thì giữ', async () => {
      const a = moiEm(), b = moiEm();
      loRieng();
      duoc(await ra(head, a, { lyDo: 'Lý do cũ' }), 'Head ra');
      const id = khung(a).id, doc = () => mot('SELECT note, assignee_user_id AS pt, title FROM tasks WHERE id = ?', id);
      assert(doc().pt === head && doc().note.includes('Lý do cũ'), 'lúc tạo');
      duoc(await ra(tvv, a, { toClassId: CP, lyDo: 'Lý do mới' }), 'TVV sửa');
      assert(doc().note.includes(tenLop(CP)) && doc().note.includes('Lý do mới') && !doc().note.includes('Lý do cũ') && doc().pt === tvv && doc().title.includes(tenLop(CP)), `theo quyết định mới: ${JSON.stringify(doc())}`);
      loRieng();
      duoc(await ra(head, b, { lyDo: 'Lý do cũ' }), 'Head ra');
      const ib = khung(b).id;
      duoc(await goi(head, 'PATCH', `/mgmt-tasks/${ib}`, { note: 'Ghi chú của Head', assigneeUserId: P.admin.userId }), 'Head sửa tay');
      duoc(await ra(tvv, b, { toClassId: CP, lyDo: 'Lý do mới' }), 'TVV sửa');
      const s = mot('SELECT note, assignee_user_id AS pt FROM tasks WHERE id = ?', ib);
      assert(s.note === 'Ghi chú của Head' && s.pt === P.admin.userId, `giữ chữ người: ${JSON.stringify(s)}`);
    });
  } finally { may.close(); }

  check('N291-B4 · Báo cáo PH kéo hạn sớm: mỗi GV còn việc MỘT tin (trừ người sửa); kéo dài không; Hoàn tác gỡ tin, không gửi thêm', () => {
    const DOT = 'thang:2026-12', NGAY = '2026-12-25';
    conn.exec('BEGIN IMMEDIATE');
    try {
      cfg.setConfig('demo_date', NGAY); cfg.setConfig(KHOA_MOC_BC_PH_VIEC_GV, '2026-11-01'); xoaNho();
      const p = loadPrincipal(head);
      const goiHan = (han: string | null, hanCu: string | null, them = {}) => { const r = dq.doiDotBaoCaoPh(p, { viec: 'han', classId: FT, ma: DOT, han, hanCu, ...them }); xoaNho(); return r; };
      const nhan = () => hang(`SELECT user_id AS u, COUNT(*) AS n FROM notifications WHERE kind = 'bc_ph_han' AND entity_id = ? GROUP BY user_id`, FT);
      const dot = bc.trangBaoCaoPh(p, FT, DOT).dsDot.find((x: any) => x.ma === DOT);
      const som = addDays(dot.han, -2), dai = addDays(dot.han, 3);
      goiHan(som, null);
      assert(nhan().length > 0 && nhan().every((x) => x.n === 1 && x.u !== head), `kéo sớm: mỗi GV một tin: ${JSON.stringify(nhan())}`);
      goiHan(dot.han, som, { hoanTac: true });
      assert(!nhan().length, 'Hoàn tác: gỡ tin');
      goiHan(dai, null);
      assert(!nhan().length, 'kéo dài: không tin');
      goiHan(dot.han, dai, { hoanTac: true });
      assert(!nhan().length, 'Hoàn tác lần kéo dài (hạn sớm lại): không tin');
    } finally { conn.exec('ROLLBACK'); cfg.setConfig('demo_date', TODAY); xoaNho(); }
  });
}
