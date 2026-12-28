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
        const chup = () => JSON.stringify(hang(`SELECT user_id, kind, title, body, dedup_key, read_at FROM notifications WHERE dedup_key NOT LIKE 'sap_nhan%' ORDER BY user_id, dedup_key`)
          .map((x: any) => (x.kind === 'cl_luot' ? { ...x, body: { ...JSON.parse(x.body), ds: dsCua(x).map(({ luc: _, ...d }: any) => d).sort((a: any, b: any) => a.sid - b.sid) } } : x)));   // Đợt 25b (Q8): dòng gỡ rồi Hoàn tác trả lại mang giờ mới, đứng cuối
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

    /* ---------- N305 ① ②: việc của lượt chuyển → mỗi người MỘT tin. */
    const gvNguon = phuTrachChinh([FT]).get(FT)!.id as number;
    const lopCoBpxl = (u = taiKhoan('scheduler', ['MB'])) => { const c = lopMoi(); conn.prepare('INSERT INTO lop_xep_lich (class_id, user_id, gan_boi, gan_luc) VALUES (?, ?, ?, ?)').run(c, u, P.admin.userId, luc()); xoaNho(); return { c, u }; };
    const emCua = (u: number) => { const s = moiEm(); conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(u, s); xoaNho(); return s; };
    const moc = () => (mot('SELECT COALESCE(MAX(id), 0) AS n FROM notifications').n as number);
    const moiCua = (u: number, tu: number) => hang(`SELECT * FROM notifications WHERE user_id = ? AND id > ? AND dedup_key NOT LIKE 'sap_nhan%' AND dedup_key NOT LIKE 'lenh_doi:%' ORDER BY id`, u, tu);
    /* Đợt 25b (Q8): chuyển một HV gộp vào tin CHƯA ĐỌC về cùng việc — phép thử tin lẻ thì đọc hết tin của phép trước. */
    const docHet = () => { conn.prepare('UPDATE notifications SET read_at = ? WHERE read_at IS NULL').run(luc()); };
    const tieu = (u: number, tu: number) => moiCua(u, tu).map((x) => x.title).join(' | ');
    const bangTin = () => JSON.stringify(hang(`SELECT user_id, kind, title, body, dedup_key, duong FROM notifications WHERE dedup_key NOT LIKE 'sap_nhan%' ORDER BY user_id, dedup_key`));

    await checkAsync('N305-a · 3 HV, hai TVV: mỗi TVV một tin, GVCN lớp cũ một tin "Bàn giao · Chuyển lớp", BPXL một tin "Nhận thông tin · Chuyển lớp" (N401 ⑧, N493); Hoàn tác từng HV → đếm lại, hết → bảng tin như trước', async () => {
      const t1 = taiKhoan('consultant', ['MB']), t2 = taiKhoan('consultant', ['MB']), { c, u: bp } = lopCoBpxl();
      const ds = [emCua(t1), emCua(t1), emCua(t2)], truoc = bangTin(), n = moc(), dao: number[] = [];
      for (const s of ds) dao.push(duoc(await ra(head, s, { toClassId: c, banGiao: true, luot: 'n305-luot-a' }), 'lượt').dao);
      assert(tieu(t1, n) === 'Trao đổi với PH · 2 HV' && moiCua(t1, n)[0].duong === '/cong-viec', `TVV 1: ${JSON.stringify(moiCua(t1, n))}`);
      const v3 = mot(`SELECT id FROM viec_bao_ph WHERE student_id = ? AND trang_thai = 'mo'`, ds[2]).id;
      assert(tieu(t2, n) === `Trao đổi với PH · ${tenHv(ds[2])}` && moiCua(t2, n)[0].duong === `/cong-viec?viec=bao-ph:${v3}`, `TVV 2: ${JSON.stringify(moiCua(t2, n))}`);
      assert(tieu(gvNguon, n) === 'Bàn giao · Chuyển lớp · 3 HV' && moiCua(gvNguon, n)[0].duong === `/cong-viec?viec=ban_giao:${FT}`, `GVCN: ${JSON.stringify(moiCua(gvNguon, n))}`);
      assert(tieu(bp, n) === 'Nhận thông tin · Chuyển lớp · 3 HV' && moiCua(bp, n)[0].duong.startsWith('/cong-viec'), `BPXL: ${JSON.stringify(moiCua(bp, n))}`);
      assert(!moiCua(head, n).length, 'người bấm không nhận');
      assert(nhanTin(moiCua(gvNguon, n)[0]).loai === 'Bàn giao' && dsCua(moiCua(gvNguon, n)[0]).every((d) => !chuCua(d).includes('Bàn giao') && !chuCua(d).includes(d.hv)), 'nhãn một lần, dòng không lặp');
      conn.prepare('UPDATE notifications SET read_at = ? WHERE user_id = ? AND id > ?').run(luc(), t1, n);
      duoc(await hoan(head, ds[2], dao[2]), 'Hoàn tác');
      assert(!moiCua(t2, n).length && tieu(gvNguon, n) === 'Bàn giao · Chuyển lớp · 2 HV' && tieu(bp, n) === 'Nhận thông tin · Chuyển lớp · 2 HV' && tieu(t1, n) === 'Trao đổi với PH · 2 HV', 'đếm lại');
      duoc(await hoan(head, ds[1], dao[1]), 'Hoàn tác');
      assert(tieu(t1, n) === `Trao đổi với PH · ${tenHv(ds[0])}` && moiCua(t1, n)[0].read_at && moiCua(t1, n)[0].duong.startsWith('/cong-viec?viec=bao-ph:'), `còn một: ${JSON.stringify(moiCua(t1, n))}`);
      duoc(await hoan(head, ds[0], dao[0]), 'Hoàn tác');
      assert(bangTin() === truoc, 'bảng tin khác trước lượt');
    });

    await checkAsync('N305-b · một HV: GVCN lớp cũ, BPXL mỗi người một tin "Việc mới", TVV như cũ; sửa tuần không báo lại; đổi lớp đến → BPXL cũ hết tin, BPXL mới có; huỷ → gỡ; Hoàn tác huỷ → có lại', async () => {
      const t1 = taiKhoan('consultant', ['MB']), A = lopCoBpxl(), B = lopCoBpxl(), s = emCua(t1), n = moc(); docHet();
      duoc(await ra(head, s, { toClassId: A.c, banGiao: true }), 'ra');
      assert(tieu(gvNguon, n) === `Việc mới · Bàn giao · Chuyển lớp · ${tenHv(s)}` && tieu(A.u, n) === `Việc mới · Nhận thông tin · Chuyển lớp · ${tenHv(s)}`, `${tieu(gvNguon, n)} // ${tieu(A.u, n)}`);
      assert(moiCua(t1, n).length === 1 && tieu(t1, n).startsWith('Việc mới · Trao đổi với PH'), `TVV: ${tieu(t1, n)}`);
      duoc(await ra(head, s, { toClassId: A.c, tuan: tuanSau2, banGiao: true }), 'sửa tuần');
      assert(moiCua(gvNguon, n).length === 1 && moiCua(A.u, n).length === 1, 'sửa tuần: không thêm tin');
      duoc(await ra(head, s, { toClassId: B.c, tuan: tuanSau2, banGiao: true }), 'đổi lớp đến');
      assert(moiCua(gvNguon, n).length === 1 && !moiCua(A.u, n).length && moiCua(B.u, n).length === 1, `đổi lớp đến: ${moiCua(gvNguon, n).length} ${tieu(A.u, n)} // ${tieu(B.u, n)}`);
      const id = lenhCho(s).id;
      duoc(await huy(head, s), 'huỷ');
      assert(!moiCua(gvNguon, n).filter((x) => x.title.startsWith('Việc mới')).length && !moiCua(B.u, n).filter((x) => x.title.startsWith('Việc mới')).length, `huỷ: ${tieu(gvNguon, n)} // ${tieu(B.u, n)}`);
      assert(!(await goi(t1, 'GET', '/notifications')).json?.items?.some?.((x: any) => x.id > n && x.title.startsWith('Việc mới')), 'TVV hết tin');
      const kp = (await import('../classes/lenhChuyen.ts') as any).khoiPhucLenh(P.mbManager, [id]);
      assert(kp.ok.length === 1, JSON.stringify(kp));
      assert(moiCua(gvNguon, n).filter((x) => x.title.startsWith('Việc mới')).length === 1 && moiCua(B.u, n).filter((x) => x.title.startsWith('Việc mới')).length === 1, 'có lại');
      duoc(await ra(head, s, { toClassId: B.c, tuan: tuanSau2, banGiao: false }), 'tắt bàn giao');
      const g = moiCua(gvNguon, n);
      assert(g.length === 1 && /không cần bàn giao/.test(g[0].body), `tắt bàn giao: ${JSON.stringify(g)}`);
    });

    await checkAsync('N305-c · một người vừa bàn giao vừa nhận thông tin → MỘT tin hai việc; người bấm là GVCN lớp cũ → không tin cho mình; huỷ một HV của lượt → đếm lại ở mọi người', async () => {
      const t1 = taiKhoan('consultant', ['MB']), { c } = lopCoBpxl(gvNguon), ds = [emCua(t1), emCua(t1)];
      conn.prepare('DELETE FROM lop_xep_lich WHERE class_id = ?').run(c);
      const D = lopCoBpxl(), n = moc();
      for (const s of ds) duoc(await ra(tvv, s, { toClassId: D.c, banGiao: true, luot: 'n305-luot-c' }), 'lượt');
      duoc(await huy(tvv, ds[0]), 'huỷ một');
      for (const [u, ten] of [[t1, 'Trao đổi với PH'], [gvNguon, 'Bàn giao · Chuyển lớp'], [D.u, 'Nhận thông tin · Chuyển lớp']] as const) assert(tieu(u, n) === `${ten} · ${tenHv(ds[1])}`, `${ten}: ${tieu(u, n)}`);
      const gom: any = await import('../classes/tinLuotChuyen.ts'), s2 = emCua(t1), n2 = moc(), l0 = luc(); docHet();
      duoc(await ra(tvv, s2, { toClassId: D.c, tuan: tuanSau2, banGiao: true }), 'một HV');
      conn.prepare(`UPDATE notifications SET user_id = ? WHERE user_id = ? AND id > ?`).run(gvNguon, D.u, n2);   // dựng: cùng một người giữ hai việc
      gom.gomTinLuot(tvv, 'n305-hai-viec', s2, l0, { nguon: FT, dich: D.c });
      const g = moiCua(gvNguon, n2);
      assert(g.length === 1 && g[0].title === `Chuyển lớp · ${tenHv(s2)}` && chuCua(dsCua(g[0])[0]).includes('Bàn giao') && chuCua(dsCua(g[0])[0]).includes('Nhận thông tin · Chuyển lớp · '), `hai việc: ${JSON.stringify(g)}`);
    });

    await checkAsync('N305-d · quyết định cả lớp (một lần lưu 3 HV, không mã lượt) → GVCN lớp cũ, BPXL vẫn mỗi người MỘT tin "3 HV"', async () => {
      const { raLenh, dongTuBody }: any = await import('../classes/lenhChuyen.ts');
      const D = lopCoBpxl(), t1 = taiKhoan('consultant', ['MB']), ds = [emCua(t1), emCua(t1), emCua(t1)], n = moc();
      const r = raLenh(P.mbManager, { lopNguonId: FT, boiCanh: 'giua-khoa', tuanChung: tuanSau, dongs: ds.map((studentId) => dongTuBody({ studentId, huong: 'chuyen_lop', toClassId: D.c, lyDo: 'Cả lớp', banGiao: true })) });
      assert(r.ok.length === 3, JSON.stringify(r.failed));
      assert(tieu(gvNguon, n) === 'Bàn giao · Chuyển lớp · 3 HV' && tieu(D.u, n) === 'Nhận thông tin · Chuyển lớp · 3 HV' && moiCua(t1, n).length === 1, `${tieu(gvNguon, n)} // ${tieu(D.u, n)} // ${tieu(t1, n)}`);
    });

    await checkAsync('N305-e · huỷ NHIỀU quyết định một lần: tin lượt của TVV, GVCN lớp cũ, BPXL bớt đúng HV đã huỷ (quyết định lỗi trong lô giữ nguyên); huỷ nốt → hết tin', async () => {
      const { huyNhieuLenh }: any = await import('../classes/lenhChuyen.ts');
      const D = lopCoBpxl(), t1 = taiKhoan('consultant', ['MB']), ds = [emCua(t1), emCua(t1), emCua(t1)], n = moc();
      for (const s of ds) duoc(await ra(head, s, { toClassId: D.c, banGiao: true, luot: 'n305-luot-e' }), 'lượt');
      const ids = ds.map((s) => lenhCho(s).id as number), nguoi = [[t1, 'Trao đổi với PH'], [gvNguon, 'Bàn giao · Chuyển lớp'], [D.u, 'Nhận thông tin · Chuyển lớp']] as const;
      const cua = (u: number) => moiCua(u, n).filter((x) => x.kind === 'cl_luot');
      const kq = huyNhieuLenh(P.mbManager, [ids[0], 999999, ids[1]], null);
      assert(kq.ok.length === 2 && kq.failed.length === 1, JSON.stringify(kq));
      for (const [u, ten] of nguoi) assert(cua(u).length === 1 && cua(u)[0].title === `${ten} · ${tenHv(ds[2])}`, `${ten}: ${JSON.stringify(cua(u).map((x) => x.title))}`);
      huyNhieuLenh(P.mbManager, [ids[2]], null);
      for (const [u, ten] of nguoi) assert(!cua(u).length, `${ten} còn tin: ${JSON.stringify(cua(u).map((x) => x.title))}`);
    });

    /* ---------- N298 ⑫: việc chờ sửa ở GVCN cũ tới khi HV sang hẳn lớp mới. */
    await checkAsync('N298 ⑫ · chuyển lớp: từ tuần sau / huỷ → việc chờ sửa vẫn ở GVCN cũ, không tin; chuyển ngay → người mới và người cũ mỗi người một tin; Hoàn tác → như trước; tới tuần chuyển → sang GVCN mới', async () => {
      const { loadPrincipal } = await import('../permissions.ts'), viol: any = await import('../yThuc/violations.ts'), xu: any = await import('../yThuc/xuLy.ts'), tl: any = await import('../yThuc/traLai.ts'), lc: any = await import('../classes/lenhChuyen.ts');
      const moi = taiKhoan('teacher', ['MB']), dich = lopMoi(), t1 = taiKhoan('consultant', ['MB']); phanCong(moi, dich);
      const dung = () => {
        const s = emCua(t1), vp = viol.recordViolation(P.subjectTeacher, { studentId: s, category: 'homework', ten: 'Không làm bài N298', occurredOn: addDays(TODAY, -1) }).violation.id; xoaNho();
        const m = xu.xacNhanXuLy(loadPrincipal(gvNguon), s, { violationIds: [vp], performedOn: TODAY, performerName: null, note: 'Nhắc nhở HV N298' }).id; xoaNho();
        const id = tl.traLai(loadPrincipal(t1), { measureId: m, lyDo: 'Ghi rõ HV làm gì, bao lâu' }).id; xoaNho();
        return { s, id };
      };
      const giu = (id: number) => mot('SELECT nguoi_nhan AS n FROM vi_pham_tra_lai WHERE id = ?', id).n as number;
      const tin = (id: number, n: number) => hang(`SELECT user_id AS u, title FROM notifications WHERE id > ? AND dedup_key LIKE ? ORDER BY user_id`, n, `tra-lai:${id}:%`);
      const a = dung(), n = moc();
      assert(giu(a.id) === gvNguon, `tiền đề: GVCN lớp cũ giữ việc, đang là ${giu(a.id)}`);
      duoc(await ra(head, a.s, { toClassId: dich }), 'từ tuần sau');
      assert(giu(a.id) === gvNguon && !tin(a.id, n).length, 'từ tuần sau: vẫn GVCN cũ');
      duoc(await huy(head, a.s), 'huỷ');
      assert(giu(a.id) === gvNguon && !tin(a.id, n).length, 'huỷ: không đổi');
      const { dao } = duoc(await ra(head, a.s, { toClassId: dich, tuan: TODAY }), 'chuyển ngay');
      assert(giu(a.id) === moi && tin(a.id, n).map((x) => x.u).sort().join() === [gvNguon, moi].sort().join(), `chuyển ngay: ${giu(a.id)} ${JSON.stringify(tin(a.id, n))}`);
      duoc(await hoan(head, a.s, dao), 'Hoàn tác');
      assert(giu(a.id) === gvNguon && !tin(a.id, n).length, `Hoàn tác: ${giu(a.id)} ${JSON.stringify(tin(a.id, n))}`);
      const b = dung(), n2 = moc();
      duoc(await ra(head, b.s, { toClassId: dich }), 'từ tuần sau');
      conn.prepare('BEGIN').run();
      try {
        lc.thiHanhLenhDenHan(tuanSau); xoaNho();
        assert(mot(`SELECT class_id AS c FROM enrollments WHERE student_id = ? AND status = 'active'`, b.s).c === dich, 'tới tuần: đã sang lớp');
        assert(giu(b.id) === moi && tin(b.id, n2).length === 2, `tới tuần: ${giu(b.id)} ${JSON.stringify(tin(b.id, n2))}`);
      } finally { conn.prepare('ROLLBACK').run(); xoaNho(); }
    });

    await checkAsync('N295-26a · GVCN lớp đến đọc hồ sơ từ lúc CHỐT; đề xuất chưa duyệt, GVBM lớp đến, GVCN lớp khác, đã huỷ, đổi lớp đến → không (chỉ còn "Chỉ xem" cùng chi nhánh, N368 ④)', async () => {
      const a = moiEm(), dich = lopMoi(), khac = lopMoi();
      const gvcn = taiKhoan('teacher', ['MB']), gvbm = taiKhoan('teacher', ['MB']), gvKhac = taiKhoan('teacher', ['MB']), sau = taiKhoan('teacher', ['MB']), het = taiKhoan('teacher', ['MB']), nguon = taiKhoan('teacher', ['MB']);
      phanCong(gvcn, dich); phanCong(gvbm, dich, 'reading'); phanCong(gvKhac, khac); phanCong(sau, dich, null, addDays(TODAY, 10)); phanCong(het, dich, null, '2026-01-01', addDays(TODAY, -1)); phanCong(nguon, FT);
      const cy = mot(`SELECT id FROM learning_cycles WHERE student_id = ? ORDER BY id DESC LIMIT 1`, a).id;
      const doc = ['', '/cycles', '/lo-trinh', '/skill-board', '/s-expert', '/bai-tren-lop', '/hanh-trinh', '/su-kien', '/violations', '/y-thuc', '/handover'].map((x) => `/students/${a}${x}`).concat(`/cycles/${cy}`, `/cycles/${cy}/suggested-mocks`);
      const ma = async (u: number) => { const r: string[] = []; for (const d of doc) r.push(`${(await goi(u, 'GET', d)).status}`); return r; };
      const tat = (m: string[], k: string, ten: string) => assert(m.every((x) => x === k), `${ten}: ${doc.map((d, i) => `${d}=${m[i]}`).filter((x) => !x.endsWith(`=${k}`))}`);
      /* N368 ④: GV cùng chi nhánh vẫn đọc được trang hồ sơ bằng "Chỉ xem", KHÔNG phải nhờ lớp sắp vào; đường ngoài trang hồ sơ vẫn 403. */
      const NGOAI = /\/(cycles|handover|suggested-mocks)$/;
      const dong = async (u: number, ten: string) => {
        const m = await ma(u); assert(doc.every((d, i) => m[i] === (NGOAI.test(d) ? '403' : '200')), `${ten}: ${doc.map((d, i) => `${d}=${m[i]}`)}`);
        const v = (await goi(u, 'GET', `/students/${a}`)).json.viewer; assert(v.chiXemCaCn === true && !v.lopDen && !v.lopCu, `${ten}: ${JSON.stringify(v)}`);
      };
      duoc(await goi(nguon, 'POST', `/students/${a}/de-xuat-chuyen-lop`, { toClassId: dich, tuan: tuanSau, lyDo: 'Hợp lịch học' }), 'đề xuất');
      await dong(gvcn, 'đề xuất chưa duyệt');
      duoc(await ra(head, a, { toClassId: dich }), 'chốt');
      tat(await ma(gvcn), '200', 'GVCN lớp đến'); tat(await ma(sau), '200', 'phân công từ ngày sau');
      for (const [u, ten] of [[gvbm, 'GVBM'], [gvKhac, 'GVCN lớp khác'], [het, 'phân công đã kết thúc']] as const) await dong(u, ten);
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
      await dong(gvcn, 'đã đổi lớp đến'); tat(await ma(gvKhac), '200', 'GVCN lớp đến mới');
      duoc(await huy(head, a), 'huỷ'); await dong(gvKhac, 'đã huỷ');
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

  /* Đợt 23: hộp chuông vẽ mọi dòng qua `gopTin` + `hangTrai` → một lượt chuyển 2 HV = MỘT dòng, trải ra đủ từng HV kèm nội dung. */
  const { gopTin, hangTrai } = await import('../../../shared/domain/cauTin.ts') as any;
  check('N295-web · panel gửi mốc, mã lượt, Lưu đè; nhiều HV có Lớp chung; chuông vẽ tin một lượt', () => {
    const ui = readFileSync('web/src/modules/students/ChuyenLopPanel.tsx', 'utf8'), nhieu = ui.split('export function ChuyenLopNhieuEm')[1];
    assert(nhieu.includes('luot') && nhieu.includes('Lớp chung') && nhieu.includes('Lưu đè') && ui.includes('moc'), 'panel');
    const hop = readFileSync('web/src/modules/platform/HopChuong.tsx', 'utf8');
    assert(hop.includes('gopTin(') && hop.includes('hangTrai('), 'chuông: hộp phải vẽ qua gopTin + hangTrai');
    const body = JSON.stringify({ ds: [{ sid: 1, hv: 'HV Một', tin: { 'cl-bg:1:2': 'Bàn giao · hạn 28/12' } }, { sid: 2, hv: 'HV Hai', tin: { 'cl-bg:1:3': 'Bàn giao · hạn 28/12' } }] });
    const dong = gopTin([{ id: 1, kind: 'cl_luot', loai: 'chuyen_luot', cua_ban: 1, title: 'Chuyển lớp · 2 HV', body, created_at: '2026-12-24T02:00:00Z', read_at: null }], true);
    assert(dong.length === 1 && dong[0].traiDuoc, 'chuông: một lượt = một dòng trải được');
    const hang = hangTrai(dong[0], '2026-12-24');
    assert(hang.map((h: any) => h.ten).join() === 'HV Một,HV Hai' && hang.every((h: any) => h.chu.includes('Bàn giao')), `chuông: ${JSON.stringify(hang.map((h: any) => [h.ten, h.chu]))}`);
  });
}
