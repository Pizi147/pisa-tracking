/**
 * ĐỢT 37c (N489, `docs/superpowers/specs/2026-12-26-dot-37/ke-hoach.md`) — lưu xong Hoàn tác được: Gia hạn / Bỏ gia hạn sau thi (bản ghi đảo), S Ex,
 * thông tin tài khoản, hồ sơ cá nhân (gửi lại đúng ô vừa đổi — thân y như web gửi), bấm toast không phải "bấm ra ngoài". Gọi qua HTTP theo vai.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO = [path.resolve(DIR, '../../..'), path.resolve(DIR, '../../../..')].find((p) => fs.existsSync(path.join(p, 'package.json')))!;
/** Số câu SQL của PUT Gia hạn — max(đo + 10, ⌈đo × 1,3⌉) như `tocDoDuong.ts`. */
const TRAN_GIA_HAN = 36;   // đo 26 (trước Đợt 37c: 12) — thêm câu đọc so trước | sau và một câu ghi bản đảo

export async function runPrDot37cTests(t: any) {
  const { checkAsync, check, assert, conn, TODAY, P, addDays, classId } = t;
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { createApp } = await import('../app.ts');
  const { datGioHan }: any = await import('../worklist/hanGio.ts');
  const { soCauSql, xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  console.log('\nĐợt 37c (N489) — lưu xong Hoàn tác được: Gia hạn sau thi, S Ex, tài khoản, hồ sơ cá nhân, chuông');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const NOW = new Date().toISOString();
  const T2 = week.mondayOf(TODAY) as string;
  const QL = P.mbManager.userId as number;
  let seq = 0;
  const nguoi = (role: string, branches: string[], them: object = {}) => {
    seq += 1;
    return accounts.createAccount(P.admin, { email: `d37c.${seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-37c', fullName: `Thử 37C ${seq}`, roles: [{ role, branches }], ...them }).userId as number;
  };
  const TVV = nguoi('consultant', ['MB']);
  const GV = nguoi('teacher', ['MB']);

  type Goi = (uid: number, method: string, url: string, body?: unknown) => Promise<{ ma: number; x: any }>;
  async function voiMayChu(fn: (goi: Goi) => Promise<void>) {
    const may = createApp().listen(0);
    const cong = (may.address() as any).port as number;
    const phien = new Map<number, string>();
    try {
      await fn(async (uid, method, url, body) => {
        if (!phien.has(uid)) {
          const s = await fetch(`http://127.0.0.1:${cong}/api/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: uid }) });
          phien.set(uid, (s.headers.get('set-cookie') ?? '').split(';')[0]);
        }
        const r = await fetch(`http://127.0.0.1:${cong}/api${url}`, { method, headers: { 'content-type': 'application/json', cookie: phien.get(uid)! }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
        return { ma: r.status, x: await r.json().catch(() => null) };
      });
    } finally { may.close(); xoaNho(); }
  }
  const duoc = (r: { ma: number; x: any }) => { assert(r.ma === 200, `phải 200: ${r.ma} ${JSON.stringify(r.x)}`); return r.x; };

  /** HV lớp FT đã có kết quả thi thật hôm nay → việc Chọn bước tiếp, hạn gốc = hôm nay + 7. */
  const hv = () => {
    seq += 1;
    const bd = addDays(T2, -70);
    const lop = intake.createClass(P.admin, { code: `MB 37C-${seq}`, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: bd, startPeriodId: week.ensurePeriod(bd).id }).id as number;
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, consultant_user_id, created_at) VALUES (?,?,?,?, 'active', ?, ?)`)
      .run(`PISA-37C-${seq}`, `Học viên 37C ${seq}`, `hoc vien 37c ${seq}`, MB, TVV, NOW).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, lop, bd, NOW);
    const thi = addDays(TODAY, -10);
    return Number(conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at, exam_date, exam_month)
      VALUES (?,1,'LT1','FT',6.5,?,?, 'active', ?, ?, ?)`).run(sid, week.ensurePeriod(bd).id, bd, NOW, thi, thi.slice(0, 7)).lastInsertRowid);
  };
  const coKq = async (goi: Goi) => {
    const cy = hv();
    duoc(await goi(TVV, 'PUT', `/cycles/${cy}/outcome`, { l: 7, r: 6.5, w: 6, s: 6.5, ngayThi: addDays(TODAY, -10) }));
    return cy;
  };
  /** Năm nhóm dòng mà Gia hạn chạm tới (không kèm rowid: dòng giờ chèn lại có thể nhận rowid khác). */
  const chup = (cy: number) => JSON.stringify([
    all('SELECT * FROM learning_cycles WHERE id = ?', cy), all('SELECT * FROM viec_buoc_tiep WHERE id = ?', cy),
    all(`SELECT * FROM viec_han_gio WHERE loai = 'buoc_tiep' AND ref_id = ?`, cy), all(`SELECT * FROM viec_han_lan WHERE loai = 'buoc_tiep' AND viec_id = ? ORDER BY id`, cy),
    all('SELECT * FROM journey_events WHERE cycle_id = ? ORDER BY id', cy)]);
  const url = (cy: number) => `/cycles/${cy}/han-sau-thi`;
  const soNk = (cy: number) => one(`SELECT COUNT(*) n FROM audit_logs WHERE action = 'cycle.han_sau_thi' AND entity_id = ?`, cy).n as number;

  await checkAsync('D37c-1 · Gia hạn (giờ, lý do), gia hạn lần hai, Bỏ gia hạn: Hoàn tác trả đúng mọi dòng như trước; nhật ký ghi cả hai lượt', () => voiMayChu(async (goi) => {
    const cy = await coKq(goi);
    const t0 = chup(cy), nk0 = soNk(cy);
    const a = duoc(await goi(TVV, 'PUT', url(cy), { han: addDays(TODAY, 10), gio: '14:00', lyDo: 'Chờ phiếu điểm' }));
    assert(a.dao > 0 && a.han === addDays(TODAY, 10), `thiếu dao: ${JSON.stringify(a)}`);
    const ha = duoc(await goi(QL, 'PUT', url(cy), { hoanTac: a.dao }));
    assert(chup(cy) === t0, `Hoàn tác lần đầu: ${chup(cy)}\n≠ ${t0}`);
    assert(ha.han === addDays(TODAY, 7) && !ha.daGiaHan && !ha.gio, JSON.stringify(ha));
    assert(soNk(cy) === nk0 + 2 && JSON.parse(one(`SELECT after_json a FROM audit_logs WHERE action = 'cycle.han_sau_thi' AND entity_id = ? ORDER BY id DESC LIMIT 1`, cy).a)._hoan === true, 'nhật ký hai lượt');
    assert((await goi(QL, 'PUT', url(cy), { hoanTac: a.dao })).ma === 409, 'Hoàn tác lần hai 409');

    duoc(await goi(TVV, 'PUT', url(cy), { han: addDays(TODAY, 10), gio: '14:00', lyDo: 'Lần một' }));
    const t1 = chup(cy);
    const b = duoc(await goi(QL, 'PUT', url(cy), { han: addDays(TODAY, 12), gio: '09:00', lyDo: 'Lần hai' }));
    const hb = duoc(await goi(QL, 'PUT', url(cy), { hoanTac: b.dao }));
    assert(chup(cy) === t1 && hb.han === addDays(TODAY, 10) && hb.gio === '14:00' && hb.soLanGiaHan === 1, `về hạn lần một: ${JSON.stringify(hb)}`);

    const c = duoc(await goi(QL, 'PUT', url(cy), { han: null }));
    assert(c.dao > 0 && !c.daGiaHan, JSON.stringify(c));
    /* SQLite cấp lại rowid vừa xoá cho dòng giờ của việc khác — không phải xung đột. */
    datGioHan('thi_that', cy, TODAY, '08:00', QL);
    duoc(await goi(QL, 'PUT', url(cy), { hoanTac: c.dao }));
    assert(chup(cy) === t1, `Hoàn tác Bỏ gia hạn: ${chup(cy)}\n≠ ${t1}`);
    assert(one(`SELECT gio FROM viec_han_gio WHERE loai = 'thi_that' AND ref_id = ?`, cy).gio === '08:00', 'giờ việc khác còn nguyên');
    datGioHan('thi_that', cy, null, null, QL);
  }));

  await checkAsync('D37c-2 · Bỏ gia hạn khi hạn cũ đã qua → Hoàn tác trả lại hạn đã qua; hạn đặt tay (han_chon) trả lại cùng dòng lịch sử hạn', () => voiMayChu(async (goi) => {
    const cy = await coKq(goi);
    conn.prepare(`UPDATE learning_cycles SET han_sau_thi = ?, han_sau_thi_boi = ?, han_sau_thi_luc = ?, han_sau_thi_ly_do = 'Cũ', han_sau_thi_so_lan = 1 WHERE id = ?`).run(addDays(TODAY, -2), TVV, NOW, cy);
    const t0 = chup(cy);
    duoc(await goi(QL, 'PUT', url(cy), { hoanTac: duoc(await goi(QL, 'PUT', url(cy), { han: null })).dao }));
    assert(chup(cy) === t0, 'hạn đã qua trở lại');

    conn.prepare(`INSERT INTO viec_buoc_tiep (id, trang_thai, tao_luc, han_chon) VALUES (?, 'mo', ?, ?) ON CONFLICT(id) DO UPDATE SET trang_thai = 'mo', han_chon = excluded.han_chon`).run(cy, NOW, addDays(TODAY, 9));
    datGioHan('buoc_tiep', cy, addDays(TODAY, 9), '10:00', QL);
    const t1 = chup(cy);
    const r = duoc(await goi(QL, 'PUT', url(cy), { han: addDays(TODAY, 15) }));
    assert(one('SELECT han_chon h FROM viec_buoc_tiep WHERE id = ?', cy).h === null, 'gia hạn bỏ hạn đặt tay');
    const h = duoc(await goi(QL, 'PUT', url(cy), { hoanTac: r.dao }));
    assert(chup(cy) === t1 && h.han === addDays(TODAY, 9) && h.gio === '10:00', `hạn đặt tay: ${JSON.stringify(h)}`);
  }));

  await checkAsync('D37c-3 · đã có thay đổi sau → 409, dữ liệu đứng yên; GV 403; bản ghi của lộ trình khác 404; lưu không đổi gì → không có dao', () => voiMayChu(async (goi) => {
    const cy = await coKq(goi), khac = await coKq(goi);
    const a = duoc(await goi(TVV, 'PUT', url(cy), { han: addDays(TODAY, 10), gio: '14:00' }));
    assert((await goi(QL, 'PUT', url(khac), { hoanTac: a.dao })).ma === 404, 'lộ trình khác 404');
    for (const sai of ['x', 0, null, {}]) assert((await goi(QL, 'PUT', url(cy), { hoanTac: sai })).ma === 404, `hoanTac ${JSON.stringify(sai)} phải 404, không thành Bỏ gia hạn`);
    assert([403, 404].includes((await goi(GV, 'PUT', url(cy), { hoanTac: a.dao })).ma), 'GV ngoài lớp');
    const gvcn = nguoi('teacher', ['MB']);
    conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at)
      SELECT ?, e.class_id, NULL, 1, '2026-01-01', 'active', ? FROM enrollments e JOIN learning_cycles c ON c.student_id = e.student_id WHERE c.id = ?`).run(gvcn, NOW, cy);
    assert((await goi(gvcn, 'PUT', url(cy), { hoanTac: a.dao })).ma === 403, 'GVCN 403');
    const lai = duoc(await goi(TVV, 'PUT', url(cy), { han: addDays(TODAY, 10), gio: '14:00', gioCu: '14:00' }));
    assert(lai.dao === undefined, 'lưu y nguyên không có dao');
    const b = duoc(await goi(QL, 'PUT', url(cy), { han: addDays(TODAY, 12) }));
    let t1 = chup(cy);
    assert((await goi(TVV, 'PUT', url(cy), { hoanTac: a.dao })).ma === 409 && chup(cy) === t1, 'gia hạn tiếp rồi: 409, đứng yên');
    /* Bỏ gia hạn rồi có người Sửa hạn (kèm giờ) ở Công việc: không đè hạn mới của họ. */
    duoc(await goi(QL, 'PUT', url(cy), { hoanTac: b.dao }));
    const bo = duoc(await goi(QL, 'PUT', url(cy), { han: null }));
    await new Promise((r) => { setTimeout(r, 5); });
    const v = await goi(QL, 'POST', `/giao-viec/buoc_tiep/${cy}/han`, { han: addDays(TODAY, 9), hanCu: null, gio: '11:00' });
    assert(v.ma === 200, `Sửa hạn ở Công việc: ${v.ma} ${JSON.stringify(v.x)}`);
    t1 = chup(cy);
    const h = await goi(QL, 'PUT', url(cy), { hoanTac: bo.dao });
    assert(h.ma === 409 && chup(cy) === t1, `Sửa hạn sau đó: ${h.ma} ${JSON.stringify(h.x)}`);
  }));

  await checkAsync('D37c-4 · tốc độ: số câu SQL của PUT Gia hạn trong trần', () => voiMayChu(async (goi) => {
    const cy = await coKq(goi);
    await goi(QL, 'GET', url(cy));
    const n0 = soCauSql();
    duoc(await goi(QL, 'PUT', url(cy), { han: addDays(TODAY, 40), gio: '14:00' }));
    const n = soCauSql() - n0;
    console.log(`    PUT han-sau-thi: ${n} câu`);
    assert(n > 0 && n <= TRAN_GIA_HAN, `${n} câu > trần ${TRAN_GIA_HAN}`);
  }));

  // ------------------------------------------------------------------ Việc 4 · S Ex — thân đúng như HopSEx.tsx gửi
  await checkAsync('D37c-5 · S Ex: Thêm rồi Hoàn tác còn 0 lượt; sửa ngày + điểm + nhận xét rồi Hoàn tác về đúng ngày / tuần / điểm / nhận xét; điểm trước tuần (máy dời) về lại tuần cũ', () => voiMayChu(async (goi) => {
    const sid = one(`SELECT e.student_id s FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = ? AND e.status = 'active' AND s.status = 'active' ORDER BY s.id LIMIT 1`, classId('MB FT 102')).s as number;
    const con = () => one('SELECT COUNT(*) n FROM s_expert WHERE student_id = ? AND xoa_luc IS NULL', sid).n as number;
    const dong = (id: number) => { const r = one('SELECT tuan, ngay, diem, nhan_xet FROM s_expert WHERE id = ?', id); return JSON.stringify([r.tuan, r.ngay, r.diem, r.nhan_xet]); };
    const n0 = con();
    const cu = addDays(T2, -13), moi = addDays(T2, -7);   // Thứ Ba hai tuần trước, Thứ Hai tuần trước
    const a = duoc(await goi(QL, 'POST', '/s-expert', { studentId: sid, ngay: cu }));
    assert(con() === n0 + 1, 'chưa thêm');
    duoc(await goi(QL, 'DELETE', `/s-expert/${a.id}`));
    assert(con() === n0, 'Hoàn tác Thêm');

    const { id } = duoc(await goi(QL, 'POST', '/s-expert', { studentId: sid, ngay: cu }));
    duoc(await goi(QL, 'PUT', `/s-expert/${id}`, { diem: 5.5, nhanXet: 'Cũ' }));
    const t0 = dong(id);
    duoc(await goi(QL, 'PUT', `/s-expert/${id}`, { ngay: moi, diem: 7, nhanXet: null }));
    assert(dong(id) !== t0, 'chưa đổi');
    duoc(await goi(QL, 'PUT', `/s-expert/${id}`, { ngay: cu, diem: 5.5, nhanXet: 'Cũ' }));
    assert(dong(id) === t0, `${dong(id)} ≠ ${t0}`);

    /* Lượt cũ chỉ có tuần (không ngày), ở tuần sau: điểm nhập sớm → máy dời về tuần này; Hoàn tác gửi lại tuần cũ. */
    const b = duoc(await goi(QL, 'POST', '/s-expert', { studentId: sid, tuan: addDays(T2, 7) }));
    const t1 = dong(b.id);
    assert(duoc(await goi(QL, 'PUT', `/s-expert/${b.id}`, { diem: 6, nhanXet: null })).tuan === T2, 'máy dời về tuần này');
    duoc(await goi(QL, 'PUT', `/s-expert/${b.id}`, { tuan: addDays(T2, 7), diem: null }));
    assert(dong(b.id) === t1, `${dong(b.id)} ≠ ${t1}`);
    for (const x of [id, b.id]) duoc(await goi(QL, 'DELETE', `/s-expert/${x}`));
  }));

  // ------------------------------------------------------------------ Việc 5 · tài khoản, hồ sơ cá nhân
  await checkAsync('D37c-6 · Sửa thông tin tài khoản: Hoàn tác chỉ gửi ô đã đổi — email, số về cũ, chức danh người khác vừa đổi còn nguyên; số cũ sai định dạng 400 có lý do', () => voiMayChu(async (goi) => {
    const QT = P.admin.userId as number;
    const uid = nguoi('teacher', ['MB'], { phone: '0901234567' });
    const doc = () => one('SELECT full_name, email, phone, title FROM users WHERE id = ?', uid);
    const phu = () => all('SELECT email FROM user_emails WHERE user_id = ? ORDER BY id', uid).map((r) => r.email).join();
    const u = `/admin/accounts/${uid}`, moi = `d37c.moi${accounts.EMAIL_SUFFIX}`;
    duoc(await goi(QT, 'PATCH', u, { extraEmails: [moi, 'phu@gmail.com'] }));   // email mới vốn là email phụ: máy bỏ khỏi email phụ khi đổi
    const cu = doc(), phuCu = phu();
    duoc(await goi(QT, 'PATCH', u, { fullName: cu.full_name, title: cu.title, email: moi, phone: '0907654321', extraEmails: phuCu.split(',') }));
    assert(doc().email === moi && phu() === 'phu@gmail.com', 'chưa đổi');
    duoc(await goi(QT, 'PATCH', u, { title: 'Trưởng nhóm' }));
    duoc(await goi(QT, 'PATCH', u, { email: cu.email, phone: cu.phone, extraEmails: phuCu.split(',') }));
    const h = doc();
    assert(h.email === cu.email && h.phone === cu.phone && h.title === 'Trưởng nhóm' && phu() === phuCu, JSON.stringify([h, phu()]));
    conn.prepare(`UPDATE users SET phone = '12-ab' WHERE id = ?`).run(uid);
    duoc(await goi(QT, 'PATCH', u, { phone: '0907654321' }));
    const s = await goi(QT, 'PATCH', u, { phone: '12-ab' });
    assert(s.ma === 400 && JSON.stringify(s.x).length > 20 && doc().phone !== '12-ab', `số cũ sai: ${s.ma} ${JSON.stringify(s.x)}`);

    /* Hồ sơ cá nhân: gửi lại mỗi tên → số vừa đổi ở nơi khác còn nguyên. */
    const ten = doc().full_name;
    duoc(await goi(uid, 'PATCH', '/me/profile', { fullName: 'Gõ Nhầm' }));
    duoc(await goi(QT, 'PATCH', u, { phone: '0912345678' }));
    const so = doc().phone;
    duoc(await goi(uid, 'PATCH', '/me/profile', { fullName: ten }));
    assert(doc().full_name === ten && doc().phone === so, 'hồ sơ cá nhân');
  }));

  // ------------------------------------------------------------------ web: nơi lưu có mời Hoàn tác; Việc 6
  check('D37c-7 · web: các chỗ lưu mời Hoàn tác; bấm toast không phải "bấm ra ngoài"', () => {
    const web = (f: string) => fs.readFileSync(path.join(REPO, 'web/src', f), 'utf8');
    assert(/closest\?\.\('\[data-noi-tren\], \.vung-toast'\)/.test(web('ui/useBamNgoai.ts')) && web('ui/Toast.tsx').includes('className="vung-toast '), 'useBamNgoai chưa bỏ qua toast');
    assert(web('modules/students/HopGiaHan.tsx').includes('hoanTac: r.dao'), 'HopGiaHan');
    const sEx = web('modules/test/keHoach/HopSEx.tsx');
    assert(sEx.includes('() => api.del(`/s-expert/${id}`)') && sEx.includes('() => api.put(`/s-expert/${dong.id}`, cu)'), 'HopSEx: Thêm, Lưu');
    for (const f of ['AccountsAdmin', 'ProfilePage']) assert(web(`modules/platform/${f}.tsx`).includes('toast.hoanTac('), f);
  });
}
