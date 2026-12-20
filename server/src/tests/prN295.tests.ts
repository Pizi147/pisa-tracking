/**
 * PR-88 (N295 ㉔–㉗, N298 ⑥): chuyển lớp báo trước khi lưu đè · một lượt = một tin mỗi người · GVCN lớp đến chỉ đọc hồ sơ từ lúc chốt · bàn giao thiếu môn nói rõ.
 * Đường gọi HTTP thật; mỗi phép HV mới, lớp nguồn FT101 (MB).
 */
import { readFileSync } from 'node:fs';

export async function runPrN295Tests(t: any) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays } = t;
  const accounts: any = await import('../platform/accounts.ts');
  const intake: any = await import('../classes/intake.ts');
  const { phuTrachChinh }: any = await import('../classes/lienPhongBan.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts') as any;
  const { loaiTin, nhanTin } = await import('../../../shared/domain/chuong.ts') as any;
  const { createApp } = await import('../app.ts');
  console.log('\nN295 · chuyển lớp: báo trước khi lưu đè, một tin một lượt, GVCN lớp đến xem hồ sơ');

  const hang = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const lop = (code: string) => mot('SELECT id FROM classes WHERE code = ?', code).id as number;
  const FT = lop('MB FT 101'), FT2 = lop('MB FT 102'), CP = lop('CP FT 110');
  const luc = () => new Date().toISOString();
  let soTk = 0;
  const taiKhoan = (role: string, cn: string[]) => accounts.createAccount(P.admin, { email: `n295.${role}.${++soTk}${accounts.EMAIL_SUFFIX}`, password: `matkhau-n295-${soTk}`,
    fullName: `N295 ${role} ${soTk}`, roles: [{ role, branches: cn }] }).userId as number;
  const tenNguoi = (id: number) => mot('SELECT full_name AS t FROM users WHERE id = ?', id).t as string;
  /** Phân công GV (GVCN khi không có môn). */
  const phanCong = (u: number, classId: number, mon: string | null = null, tu = '2026-01-01', den: string | null = null) => {
    conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, effective_to, status, created_at) VALUES (?,?,?,?,?,?,?,?)`)
      .run(u, classId, mon, mon ? 0 : 1, tu, den, den && den < TODAY ? 'ended' : 'active', luc());
    xoaNho();
  };
  const lopMoi = (): number => {
    const ma = `N295-${++soTk}`, c = mot('SELECT * FROM classes WHERE id = ?', FT2), o = Object.keys(c).filter((k) => k !== 'id' && k !== 'code');
    return Number(conn.prepare(`INSERT INTO classes (code, ${o.join(', ')}) SELECT ?, ${o.join(', ')} FROM classes WHERE id = ?`).run(ma, FT2).lastInsertRowid);
  };
  const head = P.mbManager.userId as number, tvv = taiKhoan('consultant', ['MB']), tvv2 = taiKhoan('consultant', ['MB']);
  let dem = 0;
  const moiEm = (): number => {
    const ten = `N295 HV ${++dem}`;
    intake.commitIntake(P.admin, { classId: FT, rows: [{ fullName: ten, target: 7, email: `n295.hv${dem}@example.com`, dob: '2010-01-01' }], idempotencyKey: `n295-${dem}` });
    xoaNho();
    return mot('SELECT id FROM students WHERE full_name = ?', ten).id as number;
  };
  const tenHv = (id: number) => mot('SELECT full_name AS t FROM students WHERE id = ?', id).t as string;
  const lenhCho = (sid: number) => mot(`SELECT * FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`, sid);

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
  const ra = (u: number, sid: number, o: Record<string, unknown> = {}) => goi(u, 'POST', `/students/${sid}/transfer`, { toClassId: FT2, tuan: tuanSau, lyDo: 'Thử N295', ...o });
  const hoan = (u: number, sid: number, dao: number) => goi(u, 'POST', `/students/${sid}/hoan-tac-chuyen-ngay`, { dao });
  const huy = (u: number, sid: number) => goi(u, 'POST', `/lenh-chuyen/${lenhCho(sid).id}/huy`, {});
  const mocCua = async (u: number, sid: number) => duoc(await goi(u, 'GET', `/students/${sid}/chuyen-lop`), 'xem trước').moc as string;
  const tinLuot = (u: number) => hang(`SELECT * FROM notifications WHERE user_id = ? AND kind = 'cl_luot' ORDER BY id`, u);
  const dsCua = (n: any): any[] => JSON.parse(n.body).ds;
  const chuCua = (d: any) => Object.values(d.tin).join(' · ');
  const tinLe = (sid: number) => hang(`SELECT dedup_key FROM notifications WHERE entity_type = 'student' AND entity_id = ? AND kind IN ('lenh_doi', 'transfer_in')`, sid);

  try {
    await checkAsync('N295-24a · Head lưu trước → người sau 409 nêu tên + quyết định, dữ liệu còn nguyên; Lưu đè được, nhật ký ghi; Hoàn tác trả đúng quyết định của Head (cả Bàn giao)', async () => {
      const a = moiEm(), moc = await mocCua(tvv, a);
      duoc(await ra(head, a, { tuan: tuanSau2, lyDo: 'Bản của Head', banGiao: true, moc: await mocCua(head, a) }), 'Head lưu');
      const cu = lenhCho(a);
      const r = await ra(tvv, a, { banGiao: false, moc });
      assert(r.status === 409 && r.json.details?.trung && r.json.error.includes(tenNguoi(head)) && r.json.error.includes('MB FT 102'), `409: ${r.status} ${JSON.stringify(r.json)}`);
      assert(JSON.stringify(lenhCho(a)) === JSON.stringify(cu), 'quyết định của Head còn nguyên');
      /* Người thứ ba xen giữa lúc đọc câu báo và lúc Lưu đè → lại báo. */
      duoc(await ra(tvv2, a, { tuan: tuanSau, lyDo: 'Xen giữa', banGiao: true }), 'người thứ ba');
      const r2 = await ra(tvv, a, { banGiao: false, moc: r.json.details.moc, luuDe: true });
      assert(r2.status === 409 && r2.json.error.includes(tenNguoi(tvv2)), `xen giữa: ${r2.status} ${r2.json?.error}`);
      const truoc = lenhCho(a);
      const d = duoc(await ra(tvv, a, { tuan: tuanSau2, banGiao: false, moc: r2.json.details.moc, luuDe: true }), 'Lưu đè');
      assert(lenhCho(a).nguoi_ra_lenh === tvv && !lenhCho(a).han_gvcn, 'đã lưu đè');
      const nk = mot(`SELECT * FROM audit_logs WHERE action = 'lenh_chuyen.sua' AND entity_type = 'student' AND entity_id = ? ORDER BY id DESC LIMIT 1`, a);
      assert(nk?.actor_user_id === tvv && nk.before_json.includes(tenNguoi(tvv2)) && nk.after_json.includes('Lưu đè'), `nhật ký: ${JSON.stringify(nk)}`);
      duoc(await hoan(tvv, a, d.dao), 'Hoàn tác');
      const nay = lenhCho(a), lech = ['id', 'lop_dich_id', 'tuan_bat_dau', 'ly_do', 'nguoi_ra_lenh', 'han_gvcn', 'han_gvbm', 'huong', 'boi_canh', 'muc_tieu'].filter((c) => nay?.[c] !== truoc[c]);
      assert(!lech.length && nay.han_gvcn, `lệch: ${lech.map((c) => `${c} ${truoc[c]}→${nay?.[c]}`)}`);
    });

    await checkAsync('N295-24b · người kia huỷ / HV đã sang lớp → 409; không gửi mốc, không ai đổi, lưu y như cũ → không báo; người không có quyền không nhận câu có tên', async () => {
      const a = moiEm(), b = moiEm(), c = moiEm();
      duoc(await ra(head, a), 'Head ra');
      const moc = await mocCua(tvv, a);
      duoc(await huy(head, a), 'Head huỷ');
      const r = await ra(tvv, a, { moc });
      assert(r.status === 409 && r.json.error.includes('huỷ') && r.json.error.includes(tenNguoi(head)) && !lenhCho(a), `huỷ: ${r.status} ${r.json?.error}`);
      duoc(await ra(tvv, a, { moc: r.json.details.moc, luuDe: true }), 'lưu lại sau khi đọc câu báo');
      const mb = await mocCua(tvv, b);
      duoc(await ra(head, b, { tuan: TODAY }), 'Head chuyển ngay');
      const r2 = await ra(tvv, b, { toClassId: CP, moc: mb });
      assert(r2.status === 409 && r2.json.error.includes('MB FT 102') && !r2.json.details?.moc, `đã sang lớp: ${r2.status} ${JSON.stringify(r2.json)}`);
      const la = taiKhoan('teacher', ['CP']), r3 = await ra(la, b, { moc: mb });
      assert(r3.status === 403 || !String(r3.json?.error).includes(tenHv(b)), `người ngoài: ${r3.status} ${r3.json?.error}`);
      duoc(await ra(tvv, c, { moc: await mocCua(tvv, c) }), 'không ai đổi');
      duoc(await ra(tvv, c, { moc: await mocCua(tvv, c) }), 'lưu tiếp');
      duoc(await ra(head, c, { tuan: tuanSau2 }), 'không gửi mốc');
    });

    await checkAsync('N295-24c · GVCN chỉ xác nhận bàn giao (sua_luc đổi) → không báo; roster trả cùng mốc với panel một HV', async () => {
      const a = moiEm(); duoc(await ra(head, a, { banGiao: true }), 'Head ra');
      const moc = await mocCua(tvv, a);
      const dong = (await goi(tvv, 'GET', `/classes/${FT}/roster`)).json.find((r: any) => r.id === a);
      assert(dong.mocChuyen === moc, `roster ${dong.mocChuyen} | panel ${moc}`);
      conn.prepare(`UPDATE lenh_chuyen_lop SET sua_luc = ?, nhan_xet_chung = 'Nháp' WHERE student_id = ?`).run(luc(), a);
      duoc(await ra(tvv, a, { tuan: tuanSau2, moc }), 'bàn giao đổi: không báo');
    });

    await checkAsync('N295-24d · Duyệt đề xuất: Head khác vừa lưu quyết định → 409 nêu tên, không duyệt', async () => {
      const a = moiEm(), gv = taiKhoan('teacher', ['MB']); phanCong(gv, FT);
      duoc(await goi(gv, 'POST', `/students/${a}/de-xuat-chuyen-lop`, { toClassId: CP, tuan: tuanSau2, lyDo: 'Hợp lịch học' }), 'đề xuất');
      const yc = mot(`SELECT id FROM yeu_cau_duyet WHERE loai = 'de_xuat_chuyen_lop' AND hoc_vien_id = ? ORDER BY id DESC LIMIT 1`, a).id;
      const moc = await mocCua(head, a);
      duoc(await ra(tvv, a), 'TVV lưu');
      const r = await goi(head, 'POST', `/yeu-cau/${yc}/duyet`, { duLieu: { lopDichId: CP, tuan: tuanSau2, lyDo: 'x', moc } });
      assert(r.status === 409 && r.json.error.includes(tenNguoi(tvv)) && lenhCho(a).lop_dich_id === FT2, `duyệt: ${r.status} ${r.json?.error}`);
    });

    await checkAsync('N295-25a · 3 HV tuần sau + 3 HV ngay hôm nay: mỗi người MỘT tin đúng số, đúng tên, không còn tin lẻ; không gửi mã lượt → tin lẻ như cũ', async () => {
      const ds = [moiEm(), moiEm(), moiEm()], luot = 'n295-luot-a';
      for (const s of ds) duoc(await ra(head, s, { banGiao: true }), 'Head ra');
      const n0 = tinLuot(head).length;
      for (const s of ds) duoc(await ra(tvv, s, { tuan: tuanSau2, banGiao: true, luot }), 'TVV đổi cả lượt');
      const cua = tinLuot(head).slice(n0);
      assert(cua.length === 1 && cua[0].title === 'Chuyển lớp · 3 HV' && dsCua(cua[0]).map((d) => d.hv).join() === ds.map(tenHv).join(), `Head: ${JSON.stringify(cua.map((x) => [x.title, x.body]))}`);
      assert(dsCua(cua[0]).every((d) => chuCua(d).includes(tenNguoi(tvv)) && !chuCua(d).includes(d.hv)), 'dòng nêu ai đổi, không lặp tên HV');
      assert(ds.every((s) => !tinLe(s).length) && !tinLuot(tvv).length, 'không còn tin lẻ; người tự làm không nhận');
      assert(loaiTin('cl_luot') === 'Chuyển lớp' && nhanTin(cua[0]).chu === '3 HV', `chuông: ${JSON.stringify(nhanTin(cua[0]))}`);
      const gv = taiKhoan('teacher', ['MB']), dich = lopMoi(); phanCong(gv, dich);
      const ngay = [moiEm(), moiEm(), moiEm()];
      for (const s of ngay) duoc(await ra(tvv, s, { toClassId: dich, tuan: TODAY, luot: 'n295-luot-b' }), 'chuyển ngay');
      const g = tinLuot(gv);
      assert(g.length === 1 && dsCua(g[0]).length === 3 && g[0].duong === `/hoc-vien/lop/${dich}` && dsCua(g[0]).every((d) => chuCua(d).startsWith('Chuyển vào lớp')), `GVCN lớp đến: ${JSON.stringify(g)}`);
      const le = moiEm(); duoc(await ra(tvv, le, { toClassId: dich, tuan: TODAY }), 'một HV');
      assert(tinLuot(gv).length === 1 && tinLe(le).length > 0, 'không mã lượt: tin lẻ');
      duoc(await ra(tvv, moiEm(), { toClassId: dich, tuan: TODAY, luot: "x' OR 1" }), 'mã lượt sai dạng: như không gửi');
      assert(tinLuot(gv).length === 1, 'mã sai dạng không thành tin lượt');
    });

    await checkAsync('N295-25b · Hoàn tác một HV → còn 2, đã đọc thì vẫn đã đọc; Hoàn tác hết → bảng tin về đúng trước lượt; Huỷ một quyết định → đếm lại', async () => {
      const gv = taiKhoan('teacher', ['MB']), dich = lopMoi(); phanCong(gv, dich);
      for (const tuan of [TODAY, tuanSau2]) {
        const ds = [moiEm(), moiEm(), moiEm()], ai = tuan === TODAY ? gv : head;
        if (tuan !== TODAY) for (const s of ds) duoc(await ra(head, s, { banGiao: true }), 'Head ra');
        const chup = () => JSON.stringify(hang(`SELECT user_id, kind, title, body, dedup_key, read_at FROM notifications WHERE dedup_key NOT LIKE 'sap_nhan%' ORDER BY user_id, dedup_key`));
        const viec = () => JSON.stringify(hang(`SELECT id, title, note, progress, assignee_user_id FROM tasks WHERE tuyen_loai = 'chuyen_lop' ORDER BY id`));
        if (tuan === TODAY) duoc(await ra(tvv, moiEm()), 'HV khác của lớp đang chờ: có sẵn việc chính');
        const viec0 = viec(), truoc = chup(), n0 = tinLuot(ai).length, dao: number[] = [];
        for (const s of ds) dao.push(duoc(await ra(tvv, s, { toClassId: dich, tuan, banGiao: true, luot: `n295-ht-${tuan}` }), 'lượt').dao);
        const t0 = tinLuot(ai)[n0];
        conn.prepare('UPDATE notifications SET read_at = ? WHERE id = ?').run(luc(), t0.id);
        const bo = tuan === TODAY ? 2 : 1, con = ds.filter((_, i) => i !== bo);   // ngay hôm nay: đảo từ HV sau cùng (như panel), vì các HV chung một việc chính
        duoc(await hoan(tvv, ds[bo], dao[bo]), 'Hoàn tác một HV');
        const t1 = mot('SELECT * FROM notifications WHERE id = ?', t0.id);
        assert(t1.title === 'Chuyển lớp · 2 HV' && t1.read_at && dsCua(t1).map((d) => d.sid).join() === con.join(), `${tuan}: ${JSON.stringify(t1)}`);
        for (const s of [...con].reverse()) duoc(await hoan(tvv, s, dao[ds.indexOf(s)]), 'Hoàn tác');
        assert(tinLuot(ai).length === n0, 'hết dòng: gỡ tin');
        assert(viec() === viec0, `${tuan}: việc chính của HV khác phải còn nguyên`);
        assert(chup() === truoc, `${tuan}: bảng tin khác trước lượt`);
      }
      /* Không tạo Bàn giao → GVCN / GVBM lớp nguồn nhận "không cần bàn giao"; huỷ một quyết định thì tin còn 1 HV. */
      const gvTam = taiKhoan('teacher', ['MB']); phanCong(gvTam, FT);
      const hai = [moiEm(), moiEm()];
      for (const s of hai) duoc(await ra(tvv, s, { banGiao: false, luot: 'n295-huy' }), 'không bàn giao');
      const gvCu = phuTrachChinh([FT]).get(FT)!.id, g = tinLuot(gvCu).filter((x: any) => x.dedup_key === `cl-luot:${tvv}:n295-huy`);
      assert(g.length === 1 && dsCua(g[0]).length === 2, `GVCN lớp nguồn: ${JSON.stringify(g)}`);
      duoc(await huy(tvv, hai[0]), 'huỷ một');
      const con = tinLuot(gvCu).filter((x: any) => x.id === g[0].id);
      assert(con.length === 1 && con[0].title === `Chuyển lớp · ${tenHv(hai[1])}`, `sau huỷ: ${JSON.stringify(con)}`);
    });

    await checkAsync('N295-26a · GVCN lớp đến đọc hồ sơ từ lúc CHỐT; đề xuất chưa duyệt, GVBM lớp đến, GVCN lớp khác, đã huỷ, đổi lớp đến → 403', async () => {
      const a = moiEm(), dich = lopMoi(), khac = lopMoi();
      const gvcn = taiKhoan('teacher', ['MB']), gvbm = taiKhoan('teacher', ['MB']), gvKhac = taiKhoan('teacher', ['MB']), sau = taiKhoan('teacher', ['MB']), het = taiKhoan('teacher', ['MB']), nguon = taiKhoan('teacher', ['MB']);
      phanCong(gvcn, dich); phanCong(gvbm, dich, 'reading'); phanCong(gvKhac, khac); phanCong(sau, dich, null, addDays(TODAY, 10)); phanCong(het, dich, null, '2026-01-01', addDays(TODAY, -1)); phanCong(nguon, FT);
      const cy = mot(`SELECT id FROM learning_cycles WHERE student_id = ? ORDER BY id DESC LIMIT 1`, a).id;
      const doc = ['', '/cycles', '/lo-trinh', '/skill-board', '/s-expert', '/bai-tren-lop', '/hanh-trinh', '/violations', '/y-thuc', '/handover'].map((x) => `/students/${a}${x}`).concat(`/cycles/${cy}`, `/cycles/${cy}/suggested-mocks`);
      const ma = async (u: number) => { const r: string[] = []; for (const d of doc) r.push(`${(await goi(u, 'GET', d)).status}`); return r; };
      const tat = (m: string[], k: string, ten: string) => assert(m.every((x) => x === k), `${ten}: ${doc.map((d, i) => `${d}=${m[i]}`).filter((x) => !x.endsWith(`=${k}`))}`);
      duoc(await goi(nguon, 'POST', `/students/${a}/de-xuat-chuyen-lop`, { toClassId: dich, tuan: tuanSau, lyDo: 'Hợp lịch học' }), 'đề xuất');
      tat(await ma(gvcn), '403', 'đề xuất chưa duyệt');
      duoc(await ra(head, a, { toClassId: dich }), 'chốt');
      tat(await ma(gvcn), '200', 'GVCN lớp đến'); tat(await ma(sau), '200', 'phân công từ ngày sau');
      for (const [u, ten] of [[gvbm, 'GVBM'], [gvKhac, 'GVCN lớp khác'], [het, 'phân công đã kết thúc']] as const) tat(await ma(u), '403', ten);
      const hs = (await goi(gvcn, 'GET', `/students/${a}`)).json;
      assert(JSON.stringify(hs.viewer ?? hs).includes('"lopDen"') && (hs.viewer?.lopDen ?? null) === mot('SELECT code FROM classes WHERE id = ?', dich).code, `nhãn: ${JSON.stringify(hs.viewer)}`);
      /* Chỉ đọc; không lọt vào danh sách. */
      const ghi: [string, string, unknown][] = [['PATCH', `/students/${a}`, { fullName: 'Đổi tên' }], ['POST', `/students/${a}/transfer`, { toClassId: FT2, tuan: tuanSau, lyDo: 'x' }], ['POST', `/students/${a}/status`, { status: 'inactive', reason: 'x', date: TODAY }],
        ['PATCH', `/cycles/${cy}`, { target: 8 }], ['POST', `/cycles/${cy}/target-revision`, { target: 8, lyDo: 'x' }], ['POST', `/students/${a}/y-thuc/ghi-nhan`, { ngay: TODAY, loai: 'di_tre' }],
        ['POST', `/students/${a}/xoa`, {}], ['POST', `/lenh-chuyen/${lenhCho(a).id}/huy`, {}]];
      const truoc = JSON.stringify([mot('SELECT * FROM students WHERE id = ?', a), lenhCho(a), mot('SELECT * FROM learning_cycles WHERE id = ?', cy)]);
      for (const [m, u, b] of ghi) { const r = await goi(gvcn, m, u, b); assert(r.status === 403 || r.status === 404, `${m} ${u}: ${r.status} ${JSON.stringify(r.json?.error)}`); }
      assert(truoc === JSON.stringify([mot('SELECT * FROM students WHERE id = ?', a), lenhCho(a), mot('SELECT * FROM learning_cycles WHERE id = ?', cy)]), 'dữ liệu không đổi');
      assert((await goi(gvcn, 'GET', `/classes/${FT}/roster`)).status === 403, 'không xem được lớp nguồn');
      duoc(await ra(head, a, { toClassId: khac }), 'đổi lớp đến');
      tat(await ma(gvcn), '403', 'đã đổi lớp đến'); tat(await ma(gvKhac), '200', 'GVCN lớp đến mới');
      duoc(await huy(head, a), 'huỷ'); tat(await ma(gvKhac), '403', 'đã huỷ');
      duoc(await ra(head, a, { toClassId: dich, tuan: TODAY }), 'chuyển ngay');
      tat(await ma(gvcn), '200', 'HV đã vào lớp');
      assert(!(await goi(gvcn, 'GET', `/students/${a}`)).json.viewer?.lopDen, 'đã vào lớp: hết nhãn');
    });

    await checkAsync('N295-26c · GVCN lớp đến xem Case được nhưng không gắn Case đó vào việc giao', async () => {
      const dich = lopMoi(), gvcn = taiKhoan('teacher', ['MB']); phanCong(gvcn, dich);
      const c = mot(`SELECT k.id, k.student_id AS sid FROM sos_cases k JOIN enrollments e ON e.student_id = k.student_id AND e.status = 'active' JOIN classes l ON l.id = e.class_id AND l.branch_id = 1 AND l.status = 'active'
        WHERE k.status NOT IN ('closed', 'cancelled') AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop x WHERE x.student_id = k.student_id AND x.trang_thai = 'cho') ORDER BY k.id LIMIT 1`);
      duoc(await ra(head, c.sid, { toClassId: dich }), 'chốt');
      const { loadPrincipal }: any = await import('../permissions.ts'), { caseAccess }: any = await import('../cases/cases.ts'), mgmt: any = await import('../worklist/mgmttasks.ts');
      const p = loadPrincipal(gvcn); caseAccess(c.id).requireView(p, 'x');
      let loi = ''; try { mgmt.createMgmtTask(p, { title: 'N295 gắn Case', group: 'teacher', branchId: 1, assigneeUserId: gvcn, due: addDays(TODAY, 3), caseIds: [c.id] }); } catch (e: any) { loi = e.message; }
      assert(loi === 'Có Case nằm ngoài phạm vi bạn được xem.', `gắn Case: ${loi || 'được'}`);
      duoc(await huy(head, c.sid), 'huỷ');
    });

    await checkAsync('N295-25c · Duyệt đề xuất "Ngay hôm nay" rồi việc chính của HV KHÁC cùng lớp nguồn đổi → vẫn Huỷ quyết định được, việc đó giữ nguyên chỗ vừa đổi', async () => {
      const nguon = taiKhoan('teacher', ['MB']), dich = lopMoi(), a = moiEm(); phanCong(nguon, FT);
      duoc(await ra(tvv, moiEm()), 'HV khác: có việc chính');
      duoc(await goi(nguon, 'POST', `/students/${a}/de-xuat-chuyen-lop`, { toClassId: dich, tuan: TODAY, lyDo: 'Hợp lịch học' }), 'đề xuất');
      const yc = mot(`SELECT id FROM yeu_cau_duyet WHERE loai = 'de_xuat_chuyen_lop' AND hoc_vien_id = ? ORDER BY id DESC`, a).id;
      duoc(await goi(head, 'POST', `/yeu-cau/${yc}/duyet`, { duLieu: { lopDichId: dich, tuan: TODAY, lyDo: 'x' } }), 'duyệt');
      const ds = hang(`SELECT t.id FROM tasks t JOIN lenh_chuyen_lop l ON l.id = t.tuyen_khoa WHERE t.tuyen_loai = 'chuyen_lop' AND l.lop_nguon_id = ? AND l.ngay_ra_lenh = ? AND l.student_id <> ?`, FT, TODAY, a).map((x) => x.id);
      assert(ds.length, 'có việc chính của HV khác');
      for (const id of ds) conn.prepare('UPDATE tasks SET note = ? WHERE id = ?').run('N295 vừa sửa', id);
      const r = await goi(head, 'POST', `/yeu-cau/${yc}/huy-quyet-dinh`, {}); assert(r.status === 200, `huỷ: ${r.status} ${JSON.stringify(r.json?.error)}`);
      assert(mot(`SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'active'`, a).class_id === FT, 'HV về lớp cũ');
      assert(ds.every((id) => mot('SELECT note AS d FROM tasks WHERE id = ?', id)?.d === 'N295 vừa sửa'), 'việc của HV khác còn nguyên');
    });

    await checkAsync('N295-27 · xác nhận bàn giao thiếu môn: không chặn, tin GVCN lớp đến nêu đúng môn, GVBM như cũ; đủ môn → không nêu; Hoàn tác Mở lại gửi lại cũng nêu', async () => {
      const dich = lopMoi(), nguon = taiKhoan('teacher', ['MB']), gvcn = taiKhoan('teacher', ['MB']), gvbm = taiKhoan('teacher', ['MB']);
      phanCong(nguon, FT); phanCong(gvcn, dich); phanCong(gvbm, dich, 'reading');
      const a = moiEm(), b = moiEm();
      const tin = (u: number, sid: number) => hang(`SELECT title, body FROM notifications WHERE user_id = ? AND kind = 'ban_giao_xong' AND entity_id = ?`, u, sid);
      for (const s of [a, b]) duoc(await ra(head, s, { toClassId: dich, banGiao: true }), 'ra');
      const dsMon: string[] = (await goi(nguon, 'GET', `/lenh-chuyen/${lenhCho(a).id}/ban-giao`)).json.theoMon.map((m: any) => m.ma);
      assert(dsMon.length > 2 && dsMon.every(Boolean), `môn của phiếu: ${dsMon}`);
      const ghiMon = async (s: number, ds: string[]) => { for (const m of ds) duoc(await goi(nguon, 'PUT', `/lenh-chuyen/${lenhCho(s).id}/ban-giao-mon`, { mon: m, noiDung: `Câu bàn giao ${m}` }), m); };
      const nx = { nhanXetChung: 'Nhận xét chung đủ dài để xác nhận' };
      await ghiMon(a, dsMon.slice(2)); duoc(await goi(nguon, 'POST', `/lenh-chuyen/${lenhCho(a).id}/xac-nhan`, nx), 'xác nhận thiếu');
      const t1 = tin(gvcn, a);
      assert(t1.length === 1 && /^Chưa bàn giao: [^,]+, [^,]+$/.test(t1[0].body ?? ''), `thiếu 2 môn: ${JSON.stringify(t1)}`);
      assert(tin(gvbm, a).length === 1 && !tin(gvbm, a)[0].body, 'GVBM: chữ cũ');
      duoc(await goi(nguon, 'POST', `/lenh-chuyen/${lenhCho(a).id}/mo-lai`, {}), 'mở lại'); assert(!tin(gvcn, a).length, 'mở lại: thu tin');
      duoc(await goi(nguon, 'POST', `/lenh-chuyen/${lenhCho(a).id}/mo-lai/hoan-tac`, {}), 'hoàn tác mở lại');
      assert(tin(gvcn, a)[0]?.body === t1[0].body, 'gửi lại cũng nêu môn thiếu');
      await ghiMon(b, dsMon); duoc(await goi(nguon, 'POST', `/lenh-chuyen/${lenhCho(b).id}/xac-nhan`, nx), 'xác nhận đủ');
      assert(tin(gvcn, b).length === 1 && !tin(gvcn, b)[0].body, 'đủ môn: chữ cũ');
      /* Bấm thử đợt 1 (ca 14): huỷ quyết định → GV lớp đến hết quyền mở, tin "Đã có bàn giao" gỡ theo; khôi phục → có lại. */
      const lb = lenhCho(b).id; duoc(await huy(head, b), 'huỷ'); assert(!tin(gvcn, b).length && !tin(gvbm, b).length && tin(gvcn, a).length === 1, 'huỷ: gỡ tin của đúng HV');
      const pq: any = await import('../permissions.ts'), lc: any = await import('../classes/lenhChuyen.ts'); const kp = lc.khoiPhucLenh(pq.loadPrincipal(head), [lb]); assert(kp.ok.length === 1, JSON.stringify(kp.failed)); assert(tin(gvcn, b).length === 1 && tin(gvbm, b).length === 1, 'khôi phục: có lại tin');
    });
  } finally { may.close(); }

  check('N295-web · panel gửi mốc, mã lượt, Lưu đè; nhiều HV có Lớp chung; chuông vẽ tin một lượt', () => {
    const ui = readFileSync('web/src/modules/students/ChuyenLopPanel.tsx', 'utf8'), nhieu = ui.split('export function ChuyenLopNhieuEm')[1];
    assert(nhieu.includes('luot') && nhieu.includes('Lớp chung') && nhieu.includes('Lưu đè') && ui.includes('moc'), 'panel');
    assert(readFileSync('web/src/modules/platform/HopChuong.tsx', 'utf8').includes("m.tin.kind === 'cl_luot'"), 'chuông');
  });
}
