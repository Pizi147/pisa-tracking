/**
 * PHÉP KIỂM ĐỢT 98 (N640): việc giao tay lặp lại có khung riêng — lịch, giờ xuất hiện, hạn theo giờ / ngày, sửa khung, tạm dừng, sinh việc không trùng không sót, chuyển chuỗi cũ sang khung.
 */
import { cacLan, congPhut, hanCuaLan, hanTruocBatDau, lanGanNhat, lanKe, type HanLap, type LichLap } from '../../../shared/domain/index.ts';

export async function runPrDot98Tests(t: any) {
  const { check, assert } = t;
  console.log('\nĐợt 98 · Việc lặp có khung riêng (N640)');
  const bang = (co: unknown, can: unknown, ten: string) => assert(JSON.stringify(co) === JSON.stringify(can), `${ten}: có ${JSON.stringify(co)}, cần ${JSON.stringify(can)}`);
  const lich = (kieu: 'tuan' | 'thang', ngay: number[], batDau: string, gio = '08:00'): LichLap => ({ kieu, ngay, batDau, gio });

  // ---------------------------------------------------------------- lịch và hạn (hàm thuần; 2027-01-04 là thứ Hai)
  check('D98-1 · lần tới: lần đầu đã qua, đúng lúc, chưa tới; ngày bắt đầu sau này; ngày đã hiện thì không hiện lại; ngày 31 ở tháng ngắn; qua năm', () => {
    const l = lich('tuan', [1, 4], '2027-01-04');
    bang(cacLan(l, { tuNgay: '2027-01-04' }, 3), ['2027-01-04 08:00', '2027-01-07 08:00', '2027-01-11 08:00'], 'lúc tạo: kể cả hôm nay dù đã qua giờ');
    bang(cacLan(l, { tuNgay: '2027-01-04', sau: '2027-01-04 08:00' }), ['2027-01-07 08:00'], 'đúng lúc 08:00 thì lần đó đã tới');
    bang(cacLan(l, { tuNgay: '2027-01-04', sau: '2027-01-04 07:59' }), ['2027-01-04 08:00'], 'chưa tới giờ');
    bang(cacLan({ ...l, batDau: '2027-03-01' }, { tuNgay: '2027-01-04' }), ['2027-03-01 08:00'], 'bắt đầu sau này');
    bang(cacLan({ ...l, gio: '23:45' }, { tuNgay: '2027-01-04', sau: '2027-01-04 09:00', boNgay: '2027-01-04' }), ['2027-01-07 23:45'], 'đổi giờ trong ngày đã hiện: không hiện lại hôm đó');
    bang(cacLan(lich('thang', [31], '2027-01-01'), { tuNgay: '2027-01-01' }, 4), ['2027-01-31 08:00', '2027-02-28 08:00', '2027-03-31 08:00', '2027-04-30 08:00'], 'ngày 31');
    bang(cacLan(lich('thang', [30], '2026-12-31'), { tuNgay: '2026-12-31' }, 2), ['2027-01-30 08:00', '2027-02-28 08:00'], 'qua năm');
    bang(lanKe(lich('tuan', [1, 2, 3, 4, 5, 6, 7], '2026-12-01', '00:00'), '2026-12-31 00:00'), '2027-01-01 00:00', 'hằng ngày lúc 00:00');
  });
  check('D98-2 · lỡ nhiều lần chỉ lấy lần cuối; lỡ một lần lấy đúng lần đó', () => {
    const ngay = lich('tuan', [1, 2, 3, 4, 5, 6, 7], '2026-12-01', '23:45'), tuan = lich('tuan', [1], '2026-12-01');
    bang(lanGanNhat(ngay, '2027-01-04 23:45', '2027-01-05 00:00'), '2027-01-04 23:45', '23:45 chạy lúc 00:00 hôm sau');
    bang(lanGanNhat(ngay, '2027-01-01 23:45', '2027-01-05 00:00'), '2027-01-04 23:45', 'lỡ bốn đêm');
    bang(lanGanNhat(tuan, '2026-12-14 08:00', '2027-01-04 08:00'), '2027-01-04 08:00', 'lỡ ba tuần, đúng lúc lần mới');
    bang(lanGanNhat(tuan, '2026-12-14 08:00', '2027-01-04 07:59'), '2026-12-28 08:00', 'lỡ hai tuần');
    bang(lanGanNhat(lich('thang', [15], '2026-01-01'), '2026-06-15 08:00', '2027-01-04 08:00'), '2026-12-15 08:00', 'hằng tháng lỡ nửa năm');
  });
  check('D98-3 · hạn: 2 giờ, 30 giờ, 1,5 giờ, 0 ngày, 3 ngày, 3 ngày lúc 17:00; chuỗi dày cắt trước lần kế một phút; chuỗi thưa không cắt', () => {
    const thua = lich('tuan', [1], '2027-01-04'), day = lich('tuan', [1, 4], '2027-01-04'), L = '2027-01-04 08:00';
    const h = (so: number, dv: HanLap['dv'], gio: string | null = null): HanLap => ({ so, dv, gio });
    bang(hanCuaLan(thua, h(2, 'gio'), L), { ngay: '2027-01-04', gio: '10:00', cat: false }, '2 giờ');
    bang(hanCuaLan(thua, h(30, 'gio'), L), { ngay: '2027-01-05', gio: '14:00', cat: false }, '30 giờ');
    bang(hanCuaLan(thua, h(1.5, 'gio'), L), { ngay: '2027-01-04', gio: '09:30', cat: false }, '1,5 giờ');
    bang(hanCuaLan(thua, h(0, 'ngay'), L), { ngay: '2027-01-04', gio: null, cat: false }, '0 ngày, hết ngày');
    bang(hanCuaLan(thua, h(3, 'ngay', '17:00'), L), { ngay: '2027-01-07', gio: '17:00', cat: false }, '3 ngày lúc 17:00');
    bang(hanCuaLan(thua, h(20, 'ngay'), L), { ngay: '2027-01-24', gio: null, cat: false }, 'thưa: hạn dài hơn một tuần vẫn giữ');
    bang(hanCuaLan(day, h(2, 'ngay', '17:00'), L), { ngay: '2027-01-06', gio: '17:00', cat: false }, 'dày: trước lần kế thì giữ');
    bang(hanCuaLan(day, h(3, 'ngay'), L), { ngay: '2027-01-07', gio: '07:59', cat: true }, 'dày: T2 cắt trước T5 08:00');
    bang(hanCuaLan(day, h(3, 'ngay'), '2027-01-07 08:00'), { ngay: '2027-01-10', gio: null, cat: false }, 'dày: T5 còn bốn ngày tới T2');
    bang(hanCuaLan(lich('tuan', [1, 2, 3, 4, 5, 6, 7], '2027-01-04', '00:00'), h(0, 'ngay'), '2027-01-04 00:00'), { ngay: '2027-01-04', gio: null, cat: false }, 'hằng ngày lúc 00:00, hạn hết ngày');
    assert(hanTruocBatDau(h(0, 'gio'), '08:00') && hanTruocBatDau(h(0, 'ngay', '08:00'), '08:00') && !hanTruocBatDau(h(0, 'ngay', '08:15'), '08:00') && !hanTruocBatDau(h(0, 'ngay'), '23:45'), 'hạn phải sau giờ bắt đầu');
    bang(congPhut('2026-12-31 23:45', 30), '2027-01-01 00:15', 'cộng phút qua năm');
  });

  // ---------------------------------------------------------------- khung trong cơ sở dữ liệu
  const { conn, TODAY, P, addDays, checkAsync } = t;
  const thu = (fn: () => void) => { conn.exec('BEGIN IMMEDIATE'); try { fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const mg: any = await import('../worklist/mgmttasks.ts');
  const kl: any = await import('../worklist/khungLap.ts');
  const rac: any = await import('../platform/khoiPhucRac.ts');
  const { donViec } = await import('../worklist/giaoViec.ts');
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const het = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const loi = (fn: () => unknown): { ma: number; chu: string } => { try { xoaNho(); fn(); return { ma: 200, chu: '' }; } catch (e: any) { return { ma: e?.status ?? 500, chu: String(e?.message) }; } finally { xoaNho(); } };
  const can = (fn: () => unknown, ma: number, chu: string, ten: string) => { const r = loi(fn); assert(r.ma === ma && r.chu.includes(chu), `${ten}: ${r.ma} ${r.chu}`); };
  const ql = P.mbManager;
  const MB = mot(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  let so = 0;
  const tk = (ten: string, role = 'consultant', cn = 'MB') => loadPrincipal(accounts.createAccount(P.admin, {
    email: `dot98.${ten}.${++so}${accounts.EMAIL_SUFFIX}`, password: `matkhau-dot98-${ten}`, fullName: `D98 ${ten.toUpperCase()}`, roles: [{ role, branches: [cn] }],
  }).userId as number);
  const nghi = (u: any) => { conn.prepare(`UPDATE user_roles SET status = 'ended' WHERE user_id = ?`).run(u.userId); xoaNho(); };
  const thuCua = (ngay: string) => ((new Date(`${ngay}T00:00:00Z`).getUTCDay() + 6) % 7) + 1;
  /** Lịch một thứ mỗi tuần, lần đầu hôm nay lúc 00:00 (giờ của ngày demo): giao là việc hiện ngay. */
  const ngayDay = { kieu: 'tuan', ngay: [thuCua(TODAY)], batDau: TODAY, gio: '00:00' };
  const luc = (n: number, gio = '00:00') => `${addDays(TODAY, n)} ${gio}`;
  const giao = (u: any, o: any = {}) => { xoaNho(); return mg.createMgmtTask(u, { title: `Việc lặp ${++so}`, branchId: MB, han: { so: 2, dv: 'ngay' }, lap: ngayDay, ...o }); };
  const sinh = (l: string) => { xoaNho(); return kl.sinhViecLap(l); };
  const khung = (id: number) => mot('SELECT * FROM khung_lap WHERE id = ?', id);
  const viecCua = (k: number) => het('SELECT * FROM tasks WHERE khung_id = ? ORDER BY id', k);
  const conCua = (id: number) => het('SELECT * FROM tasks WHERE parent_task_id = ? ORDER BY id', id);
  const theoCua = (id: number) => het(`SELECT user_id AS u FROM viec_theo_doi WHERE loai = 'van_hanh' AND ref_id = ? ORDER BY user_id`, id).map((x) => x.u as number);
  const gioCua = (id: number) => mot(`SELECT gio FROM viec_han_gio WHERE loai = 'van_hanh' AND ref_id = ?`, id)?.gio ?? null;
  const xong = (k: number) => conn.prepare(`UPDATE tasks SET progress = 'done' WHERE khung_id = ?`).run(k);
  const sua = (u: any, k: number, b: any) => { xoaNho(); return kl.suaKhung(u, k, { ban: khung(k).ban, ...b }); };
  const chinhCua = (k: number) => mot('SELECT id FROM khung_lap_viec WHERE khung_id = ? AND chinh = 1', k).id as number;
  const lopHv = () => {
    const lop = mot(`SELECT c.id FROM classes c WHERE c.branch_id = ? AND c.status = 'active' AND (SELECT COUNT(*) FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = c.id AND e.status = 'active' AND s.status = 'active') >= 3 LIMIT 1`, MB).id as number;
    return { lop, hv: het(`SELECT s.id FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = ? AND e.status = 'active' AND s.status = 'active' ORDER BY s.id LIMIT 3`, lop).map((x) => x.id as number) };
  };

  check('D98-4 · giao việc lặp: tới giờ thì việc hiện ngay, đủ mọi ô của việc chính và việc con; chưa tới thì chỉ có khung; gửi lại cùng khoá không tạo thêm', () => thu(() => {
    const a = tk('a'), b = tk('b'), c = tk('c'), { lop, hv } = lopHv();
    const v = giao(ql, { title: 'Trực thư viện', note: '**Kê bàn**', assigneeUserId: a.userId, khan: true, theoDoiIds: [c.userId], hangMuc: 'bao-ph', classId: lop, studentIds: hv, han: { so: 3, dv: 'gio' }, lap: { ...ngayDay, gio: '00:00' },
      idempotencyKey: 'khoa-98-a', viecCon: [{ title: 'Mở cửa', note: 'Sớm', assigneeUserId: b.userId, theoDoiIds: [c.userId], han: { so: 30, dv: 'gio' }, khan: true, studentIds: [hv[0]] }, { title: 'Dọn bàn', han: { so: 1, dv: 'ngay', gio: '17:00' } }] });
    const k = v.khungMoi, r = viecCua(k)[0], con = conCua(v.id);
    bang([r.id, r.title, r.note, r.assignee_user_id, r.due_date, gioCua(r.id), r.hang_muc, r.class_id, r.source_type, r.lap_ky, r.created_by], [v.id, 'Trực thư viện', '**Kê bàn**', a.userId, TODAY, '03:00', 'bao-ph', lop, 'lap', TODAY, ql.userId], 'việc chính');
    bang(con.map((x) => [x.title, x.assignee_user_id, x.due_date, gioCua(x.id)]), [['Mở cửa', b.userId, addDays(TODAY, 1), '06:00'], ['Dọn bàn', a.userId, addDays(TODAY, 1), '17:00']], 'việc con: hạn riêng, không chọn người thì theo việc chính');
    assert([c.userId, ql.userId].every((u) => theoCua(v.id).includes(u) && theoCua(con[0].id).includes(u)), `theo dõi: ${theoCua(v.id)} | ${theoCua(con[0].id)}`);
    bang(het('SELECT student_id AS s FROM task_students WHERE task_id = ? ORDER BY 1', v.id).map((x) => x.s), hv, 'HV việc chính');
    bang(het('SELECT student_id AS s FROM task_students WHERE task_id = ?', con[0].id).map((x) => x.s), [hv[0]], 'HV việc con');
    bang(het(`SELECT ref_id AS i FROM viec_khan WHERE loai = 'van_hanh' AND ref_id IN (?, ?, ?) ORDER BY 1`, v.id, con[0].id, con[1].id).map((x) => x.i), [v.id, con[0].id], 'Khẩn');
    const tin = (u: any) => het('SELECT title, dedup_key FROM notifications WHERE user_id = ? ORDER BY id', u.userId).map((x) => `${x.dedup_key.split(':').slice(0, 2).join(':')} ${x.title}`);
    assert([a, b].every((u) => tin(u).length === 1 && tin(u)[0].startsWith('gv:van_hanh ')) && !tin(c).length, `lần giao đầu: tin như giao việc thường, mỗi người một tin: ${JSON.stringify([a, b, c].map(tin))}`);
    assert(!het('SELECT 1 FROM notifications WHERE user_id = ? AND entity_id = ?', ql.userId, v.id).length, 'người bấm không có tin của chính mình');
    bang([khung(k).lan_cuoi, khung(k).lan_toi], [luc(0), luc(7)], 'lần cuối, lần tới');
    assert(v.lap.khungId === k && v.lap.canSua && v.viewer.canDungLap, `chi tiết việc đọc lịch ở khung: ${JSON.stringify(v.lap)}`);
    bang(giao(ql, { idempotencyKey: 'khoa-98-a', assigneeUserId: a.userId }).khungMoi, k, 'gửi lại cùng khoá');
    sinh(luc(7));
    assert([a, b].every((u) => tin(u).filter((x) => x.startsWith('vh:lap Việc lặp lại · ')).length === 1) && !tin(c).length, `lần sau: mỗi người nhận một tin: ${JSON.stringify([a, b, c].map(tin))}`);
    const sau = giao(ql, { assigneeUserId: a.userId, lap: { ...ngayDay, gio: '08:15' } });
    assert(sau.id === null && viecCua(sau.khungMoi).length === 0 && sau.khung.lanToi === luc(0, '08:15'), `chưa tới giờ: ${JSON.stringify([sau.id, sau.khung?.lanToi])}`);
    const tep = giao(ql, { assigneeUserId: a.userId, choTep: true });
    assert(tep.id === null && kl.hienNgay(ql, tep.khungMoi).viecId === viecCua(tep.khungMoi)[0].id, 'chờ tệp: gọi hiện mới sinh');
    const ds = mg.listMgmtTasks(ql, {}).rows.find((x: any) => x.id === v.id);
    bang(ds.lap, { kieu: 'tuan', ngay: ngayDay.ngay, gio: '00:00', dung: false, khungId: k }, 'danh sách');
  }));

  check('D98-5 · kiểm dữ liệu: giờ lẻ, hạn trước giờ bắt đầu, số sai, thiếu hạn, lịch riêng của việc con, quá 20 việc con, kèm Case, người đã nghỉ, lớp ngoài tầm xem', () => thu(() => {
    const a = tk('a'), b = tk('b'), nghiRoi = tk('n'); nghi(nghiRoi);
    const o = { assigneeUserId: a.userId };
    can(() => giao(ql, { ...o, lap: { ...ngayDay, gio: '08:10' } }), 400, 'Giờ chẵn 15 phút', 'giờ lẻ');
    can(() => giao(ql, { ...o, lap: { ...ngayDay, batDau: '2027-02-30' } }), 400, 'Ngày bắt đầu không hợp lệ', 'ngày không có');
    can(() => giao(ql, { ...o, lap: { ...ngayDay, ngay: [] } }), 400, '', 'không chọn thứ');
    can(() => giao(ql, { ...o, lap: { ...ngayDay, gio: '08:00' }, han: { so: 0, dv: 'ngay', gio: '07:30' } }), 400, 'Hạn phải sau giờ bắt đầu', 'hạn trước giờ');
    can(() => giao(ql, { ...o, han: { so: 0, dv: 'gio' } }), 400, 'Hạn phải sau giờ bắt đầu', '0 giờ');
    for (const han of [{ so: -1, dv: 'ngay' }, { so: 'x', dv: 'ngay' }, { so: 1.5, dv: 'ngay' }, { so: 1000, dv: 'gio' }, { so: 2, dv: 'tuan' }, { so: NaN, dv: 'gio' }]) can(() => giao(ql, { ...o, han }), 400, 'Gõ số giờ hoặc số ngày', JSON.stringify(han));
    can(() => giao(a, { assigneeUserId: b.userId, han: undefined }), 400, 'Chọn hạn của việc', 'người thường thiếu hạn');
    can(() => giao(ql, { ...o, viecCon: [{ title: 'C', lap: { kieu: 'thang', ngay: [3] } }] }), 400, 'theo lịch của việc chính', 'lịch riêng của việc con');
    can(() => giao(ql, { ...o, viecCon: [{ title: 'C', han: { so: 0, dv: 'gio' } }] }), 400, 'Hạn phải sau giờ bắt đầu', 'hạn việc con');
    can(() => giao(ql, { ...o, viecCon: [{ title: '  ' }] }), 400, 'phải có tên', 'việc con không tên');
    can(() => giao(ql, { ...o, viecCon: Array.from({ length: 21 }, (_, i) => ({ title: `C${i}` })) }), 400, '20', '21 việc con');
    can(() => giao(ql, { ...o, viecCon: [{ title: 'C', assigneeUserId: nghiRoi.userId }] }), 400, '', 'việc con giao người đã nghỉ');
    const caCu = mot('SELECT COUNT(*) AS n FROM khung_lap').n;
    assert(caCu === 0, `lời gọi hỏng không để lại khung: ${caCu}`);
    const cu = giao(ql, { ...o, han: undefined, due: addDays(TODAY, 3), gio: '17:00', lap: { kieu: 'tuan', ngay: [thuCua(TODAY)] } });
    bang([khung(cu.khungMoi).gio, khung(cu.khungMoi).bat_dau, cu.khung.viec[0].han], ['07:00', TODAY, { so: 3, dv: 'ngay', gio: '17:00' }], 'lời gọi kiểu cũ: hôm nay, 07:00, số ngày từ hôm nay');
  }));

  check('D98-6 · sinh việc: đúng giờ, không trùng khi chạy lại, lỡ nhiều lần chỉ một việc, chuỗi dày còn việc mở thì chờ, một khung hỏng không chặn khung khác', () => thu(() => {
    const a = tk('a');
    const k1 = giao(ql, { assigneeUserId: a.userId, lap: { ...ngayDay, gio: '08:00' } }).khungMoi;
    bang([sinh(luc(0, '07:45')), sinh(luc(0, '08:00')), sinh(luc(0, '08:15'))], [{ toi: 0, tao: 0, loi: 0 }, { toi: 1, tao: 1, loi: 0 }, { toi: 0, tao: 0, loi: 0 }], 'trước giờ, đúng giờ, chạy lại');
    /* Hai lượt chồng nhau: lượt sau đọc khung trước khi lượt trước dời mốc → khoá (khung, ngày) chặn. */
    conn.prepare('UPDATE khung_lap SET lan_toi = lan_cuoi WHERE id = ?').run(k1);
    bang([sinh(luc(0, '08:15')).tao, viecCua(k1).length], [0, 1], 'chồng nhau: không có bản thứ hai');
    conn.prepare('UPDATE khung_lap SET lan_toi = ? WHERE id = ?').run(luc(7, '08:00'), k1);
    bang([sinh(luc(30, '09:00')).tao, viecCua(k1).map((x) => x.lap_ky), khung(k1).lan_toi], [1, [TODAY, addDays(TODAY, 28)], luc(35, '08:00')], 'lỡ bốn tuần: một việc của lần gần nhất');
    conn.prepare('DELETE FROM khung_lap').run();
    const day = giao(ql, { assigneeUserId: a.userId, lap: { ...ngayDay, ngay: [1, 2, 3, 4, 5, 6, 7] }, han: { so: 5, dv: 'ngay' } }).khungMoi;
    bang([viecCua(day)[0].due_date, gioCua(viecCua(day)[0].id)], [TODAY, '23:59'], 'chuỗi dày: hạn cắt ngay trước lần kế');
    bang([sinh(luc(1)).tao, viecCua(day).length, khung(day).lan_toi], [0, 1, luc(2)], 'còn việc mở: bỏ lần này, mốc vẫn đi');
    xong(day);
    bang([sinh(luc(2)).tao, viecCua(day).length], [1, 2], 'việc trước xong: sinh tiếp');
    /* Một khung hỏng (thiếu việc chính): khung khác vẫn sinh, mốc khung hỏng giữ để lượt sau làm lại. */
    const hong = giao(ql, { assigneeUserId: a.userId }).khungMoi, lanh = giao(ql, { assigneeUserId: a.userId }).khungMoi;
    conn.prepare('DELETE FROM khung_lap_viec WHERE khung_id = ?').run(hong); xong(day);
    const cu = console.error; console.error = () => undefined;
    try { const r = sinh(luc(7)); assert(r.loi === 1 && viecCua(lanh).length === 2 && khung(hong).lan_toi === luc(7), `khung hỏng: ${JSON.stringify([r, viecCua(lanh).length, khung(hong).lan_toi])}`); } finally { console.error = cu; }
  }));

  check('D98-7 · người đã nghỉ, lớp đã đóng, HV đã rời lớp; việc con tự lặp dưới một việc: việc chính xong hoặc quá hạn thì thôi sinh', () => thu(() => {
    const a = tk('a'), b = tk('b'), c = tk('c'), g = tk('g'), { lop, hv } = lopHv();
    const k = giao(g, { assigneeUserId: a.userId, theoDoiIds: [c.userId], viecCon: [{ title: 'C', assigneeUserId: b.userId }] }).khungMoi;
    conn.prepare(`INSERT INTO khung_lap_hv (viec_id, student_id) SELECT ?, value FROM json_each(?)`).run(chinhCua(k), JSON.stringify(hv));
    conn.prepare('UPDATE khung_lap_viec SET class_id = ? WHERE id = ?').run(lop, chinhCua(k));
    conn.prepare(`UPDATE enrollments SET status = 'transferred_out' WHERE class_id = ? AND student_id = ?`).run(lop, hv[2]);
    nghi(a); nghi(c);
    sinh(luc(7));
    const v2 = viecCua(k)[1];
    bang([v2.assignee_user_id, conCua(v2.id)[0].assignee_user_id, v2.class_id, theoCua(v2.id).includes(c.userId)], [g.userId, b.userId, lop, false], 'người nhận nghỉ → người giao; người theo dõi nghỉ → bỏ');
    bang(het('SELECT student_id AS s FROM task_students WHERE task_id = ? ORDER BY 1', v2.id).map((x) => x.s), hv.slice(0, 2), 'HV đã rời lớp không vào việc mới');
    conn.prepare(`UPDATE classes SET status = 'closed' WHERE id = ?`).run(lop);
    sinh(luc(14));
    bang(viecCua(k)[2].class_id, null, 'lớp đã đóng');
    nghi(g);
    bang([sinh(luc(21)).tao, viecCua(k).length, !!khung(k).dung_luc, khung(k).lan_toi], [0, 3, true, null], 'cả hai nghỉ → tự tạm dừng');
    const chuaGiao = giao(ql, {}).khungMoi; sinh(luc(28));
    bang(viecCua(chuaGiao).map((x) => x.assignee_user_id), [null, null], 'Chưa giao thì bản sau vẫn Chưa giao');

    const cha = mg.createMgmtTask(ql, { title: 'Dự án', assigneeUserId: b.userId, due: addDays(TODAY, 10), viecCon: [{ title: 'Báo cáo tuần', assigneeUserId: b.userId, han: { so: 1, dv: 'ngay' }, lap: ngayDay }, { title: 'Con thường', assigneeUserId: b.userId, due: addDays(TODAY, 2) }] });
    const kc = mot('SELECT * FROM khung_lap WHERE parent_task_id = ?', cha.id);
    bang([conCua(cha.id).map((x) => x.title), new Set(conCua(cha.id).map((x) => x.code)).size, kc.lan_toi], [['Báo cáo tuần', 'Con thường'], 2, luc(7)], 'việc con lặp hiện ngay dưới việc chính, mã không trùng');
    bang(cha.conMoi.map((x: any) => [x.viec, x.khungViec]), conCua(cha.id).map((x, i) => [x.id, i ? null : chinhCua(kc.id)]), 'trả việc của từng việc con để web gửi tệp đúng chỗ');
    const gui = { title: 'Gửi lại', assigneeUserId: b.userId, due: addDays(TODAY, 10), idempotencyKey: 'khoa-98-lai', viecCon: [{ title: 'Lặp từ mai', lap: { ...ngayDay, batDau: addDays(TODAY, 1) }, han: { so: 1, dv: 'ngay' } }, { title: 'Thường' }] };
    const [l1, l2] = [mg.createMgmtTask(ql, gui), mg.createMgmtTask(ql, gui)];
    assert(l1.id === l2.id && l1.conMoi[0].viec === null && l1.conMoi[0].khungViec && l1.conMoi[1].viec && JSON.stringify(l1.conMoi) === JSON.stringify(l2.conMoi), `gửi lại cùng khoá: cùng chỗ cho từng việc con: ${JSON.stringify([l1.conMoi, l2.conMoi])}`);
    /* Việc chính của máy bị gỡ hẳn: việc con tự lặp thôi bám id cũ (id dùng lại), việc con của việc khác không đổi. */
    const [m1, m2] = [giao(ql, { assigneeUserId: b.userId }).khungMoi, giao(ql, { assigneeUserId: b.userId }).khungMoi];
    conn.prepare("UPDATE khung_lap SET cha_loai = 'bao_ph', cha_id = id + 900000 WHERE id IN (?, ?)").run(m1, m2);
    donViec('bao_ph', [m1 + 900000]);
    bang([khung(m1).cha_id, khung(m2).cha_id], [0, m2 + 900000], 'gỡ việc chính thì chỉ khung của nó rời ra');
    sinh(luc(7));
    bang(conCua(cha.id).filter((x) => x.title === 'Báo cáo tuần').length, 2, 'tuần sau thêm một bản');
    sinh(luc(14));
    bang(conCua(cha.id).filter((x) => x.title === 'Báo cáo tuần').length, 2, 'quá hạn việc chính: thôi');
    conn.prepare(`UPDATE tasks SET due_date = NULL, progress = 'done' WHERE id = ?`).run(cha.id);
    bang([sinh(luc(21)).tao >= 0, conCua(cha.id).filter((x) => x.title === 'Báo cáo tuần').length], [true, 2], 'việc chính đã xong: thôi');
  }));

  check('D98-8 · sửa khung: việc đã sinh không đổi, lần tới theo nội dung mới; đổi lịch, ngày bắt đầu, giờ; thêm, bỏ, trả việc con; lịch sử; hai người cùng sửa', () => thu(() => {
    const a = tk('a'), b = tk('b'), v = giao(ql, { title: 'Cũ', assigneeUserId: a.userId, viecCon: [{ title: 'Con 1' }] }), k = v.khungMoi, cv = chinhCua(k);
    const truoc = JSON.stringify([viecCua(k), conCua(v.id)]);
    const ban0 = khung(k).ban;
    let d = sua(ql, k, { viec: [{ id: cv, title: 'Mới', note: 'Ghi chú', assigneeUserId: b.userId, theoDoiIds: [a.userId], han: { so: 4, dv: 'gio' }, khan: true }] });
    bang([d.ban, d.viec[0].title, d.viec[0].nguoi.id, d.viec[0].han, d.viec[0].khan, d.viec[0].theoDoi.map((x: any) => x.id)], [ban0 + 1, 'Mới', b.userId, { so: 4, dv: 'gio', gio: null }, true, [a.userId]], 'khung sau sửa');
    bang(JSON.stringify([viecCua(k), conCua(v.id)]), truoc, 'việc đã sinh không đổi');
    bang(d.lichSu[0].doi.map((x: any) => [x.truong, x.cu, x.moi]), [['ten', 'Cũ', 'Mới'], ['mo_ta', null, 'Ghi chú'], ['han', '2:ngay', '4:gio'], ['khan', null, '1'], ['phu_trach', a.fullName, b.fullName], ['theo_doi', mot('SELECT full_name AS n FROM users WHERE id = ?', ql.userId).n, a.fullName]], 'lịch sử');
    can(() => kl.suaKhung(ql, k, { ban: ban0, viec: [{ id: cv, title: 'Đè' }] }), 409, 'vừa được người khác sửa', 'bản cũ');
    bang(sua(ql, k, { viec: [{ id: cv, title: 'Mới' }] }).ban, ban0 + 1, 'không đổi gì thì không tăng số bản');
    d = sua(ql, k, { themCon: { title: 'Con 2', assigneeUserId: a.userId } });
    const c1 = d.viec[1].id, c2 = d.viec[2].id;
    d = sua(ql, k, { boCon: c1 });
    bang([d.viec.map((x: any) => x.title), d.lichSu[0].doi], [['Mới', 'Con 2'], [{ truong: 'bo_con', cu: 'Con 1', moi: null }]], 'bỏ việc con');
    bang(sua(ql, k, { traCon: c1 }).viec.map((x: any) => x.title), ['Mới', 'Con 1', 'Con 2'], 'Hoàn tác bỏ');
    sua(ql, k, { boCon: c2 });
    sinh(luc(7));
    const v2 = viecCua(k)[1];
    bang([v2.title, v2.assignee_user_id, v2.due_date, gioCua(v2.id), conCua(v2.id).map((x) => x.title)], ['Mới', b.userId, addDays(TODAY, 7), '04:00', ['Con 1']], 'lần tới theo khung mới');
    /* Lịch. */
    const mai = thuCua(addDays(TODAY, 1));
    conn.prepare('UPDATE khung_lap SET lan_cuoi = ? WHERE id = ?').run(luc(0), k);   // trên kia sinh trước tuần sau để thử; bây giờ vẫn là hôm nay
    bang(sua(ql, k, { lich: { kieu: 'tuan', ngay: [mai], gio: '09:30' } }).lanToi, luc(1, '09:30'), 'đổi lịch');
    bang(sua(ql, k, { lich: { batDau: addDays(TODAY, 20) } }).lanToi >= luc(20), true, 'bắt đầu sau này');
    can(() => sua(ql, k, { lich: { gio: '09:10' } }), 400, 'Giờ chẵn 15 phút', 'giờ lẻ');
    sua(ql, k, { viec: [{ id: cv, han: { so: 0, dv: 'ngay', gio: '10:00' } }] });
    can(() => sua(ql, k, { lich: { gio: '10:00' } }), 400, 'Hạn phải sau giờ bắt đầu', 'giờ mới sau hạn');
    bang(khung(k).gio, '09:30', 'lỗi thì không lưu nửa chừng');
    can(() => sua(ql, k, { viec: [{ id: cv, title: '' }] }), 400, 'phải có tên', 'xoá trắng tên');
    can(() => sua(ql, k, { boCon: cv }), 400, '', 'không bỏ việc chính');
    can(() => sua(ql, k, { viec: [{ id: chinhCua(giao(ql, { assigneeUserId: a.userId }).khungMoi), title: 'Sửa trộm' }] }), 404, '', 'việc của khung khác');
    /* Đổi lịch sang hôm nay khi hôm nay đã hiện một việc: không hiện lại. */
    const k3 = giao(ql, { assigneeUserId: a.userId }).khungMoi;
    bang(sua(ql, k3, { lich: { gio: '15:00' } }).lanToi, luc(7, '15:00'), 'đổi giờ trong ngày đã hiện');
    /* Tới giờ mà chưa kịp sinh, người dùng sửa: lần đó vẫn theo nội dung cũ. */
    const k4 = giao(ql, { title: 'Chưa kịp', assigneeUserId: a.userId, choTep: true }).khungMoi;
    sua(ql, k4, { viec: [{ id: chinhCua(k4), title: 'Đã sửa' }] });
    bang([viecCua(k4).map((x) => x.title), khung(k4).lan_toi], [['Chưa kịp'], luc(7)], 'sinh trước rồi mới áp sửa');
  }));

  check('D98-9 · sửa, xoá một việc không đụng khung; tạm dừng, tiếp tục, Hoàn tác; tạm dừng tất cả chỉ việc mình tạo, việc dừng riêng từ trước vẫn dừng', () => thu(() => {
    const a = tk('a'), g = tk('g');
    const v = giao(g, { title: 'Gốc', assigneeUserId: a.userId }), k = v.khungMoi, chup = () => JSON.stringify([khung(k), het('SELECT * FROM khung_lap_viec WHERE khung_id = ?', k)]), truoc = chup();
    mg.editMgmtTask(g, v.id, { title: 'Chỉ việc này', due: addDays(TODAY, 1) }); xoaNho();
    can(() => mg.editMgmtTask(g, v.id, { lap: { kieu: 'thang', ngay: [5] } }), 400, 'Lịch lặp sửa ở việc lặp', 'đổi lịch trong việc');
    can(() => mg.editMgmtTask(g, v.id, { lap: { kieu: 'tuan', ngay: ngayDay.ngay } }), 200, '', 'màn cũ gửi lại y như cũ');
    const racViec = mg.xoaViec(g, v.id); xoaNho();
    bang(chup(), truoc, 'khung giữ nguyên');
    sinh(luc(7));
    bang(viecCua(k).map((x) => x.title), ['Gốc'], 'xoá việc đầu, lần sau vẫn ra đúng nội dung khung');
    rac.khoiPhucRac(g, racViec.thungRacId); xoaNho();
    bang([viecCua(k).map((x) => x.lap_ky).sort(), sinh(luc(7)).tao], [[TODAY, addDays(TODAY, 7)].sort(), 0], 'khôi phục việc đã xoá: không sinh lại');
    /* Tạm dừng. */
    const lt = khung(k).lan_toi;
    bang([kl.datDungKhung(g, k, true).lanToi, sinh(luc(40)).tao, viecCua(k).length], [null, 0, 2], 'tạm dừng: không sinh, việc đang mở còn nguyên');
    bang(kl.datDungKhung(g, k, false, true).lanToi, lt, 'Hoàn tác: đúng lần tới cũ');
    kl.datDungKhung(g, k, true); conn.prepare('UPDATE khung_lap SET dung_lan = ? WHERE id = ?').run(luc(-7), k);
    assert(khung(k).dung_lan === luc(-7) && kl.datDungKhung(g, k, false).lanToi === luc(14), `tiếp tục: lần kế sau bây giờ, không sinh bù: ${khung(k).lan_toi}`);
    kl.datDungKhung(g, k, true); sua(g, k, { lich: { gio: '09:00' } });
    bang(kl.datDungKhung(g, k, false, true).lanToi.slice(11), '09:00', 'đổi giờ lúc đang dừng rồi Hoàn tác tạm dừng: theo giờ mới');
    /* Tất cả. */
    const k2 = giao(g, { assigneeUserId: a.userId }).khungMoi, k3 = giao(g, { assigneeUserId: a.userId }).khungMoi, nguoiKhac = giao(ql, { assigneeUserId: a.userId }).khungMoi;
    kl.datDungKhung(g, k3, true);
    let ds = kl.datDungTatCa(g, { dung: true }).rows;
    assert(ds.length === 3 && ds.every((x: any) => x.dung) && !khung(nguoiKhac).dung_luc, 'dừng hết việc mình tạo');
    const luot = khung(k2).dung_luot;
    assert(luot && khung(k).dung_luot === luot && khung(k3).dung_luot === null, 'dấu của lượt');
    ds = kl.datDungTatCa(g, { dung: false, luot }).rows;
    bang([khung(k).dung_luc, khung(k2).dung_luc, !!khung(k3).dung_luc], [null, null, true], 'tiếp tục theo lượt: việc dừng riêng vẫn dừng');
    kl.datDungTatCa(g, { dung: true, chi: [k2, nguoiKhac, 'x'] });
    bang([!!khung(k2).dung_luc, khung(k).dung_luc, khung(nguoiKhac).dung_luc], [true, null, null], 'Hoàn tác tiếp tục: chỉ dừng lại việc vừa tiếp tục, của mình'); kl.datDungKhung(g, k2, false);
    bang(kl.datDungTatCa(g, { dung: false }).rows.filter((x: any) => x.dung).length, 1, 'không nói lượt nào thì không mở gì');
  }));

  check('D98-10 · xoá việc lặp vào Đã xoá, khôi phục đủ nội dung, tệp; việc đã sinh vẫn còn; lần tới đã qua lúc nằm trong Đã xoá thì không sinh bù; xoá việc chính thì việc con tự lặp đi theo', () => thu(() => {
    const a = tk('a'), { lop, hv } = lopHv(), v = giao(ql, { assigneeUserId: a.userId, classId: lop, studentIds: hv, viecCon: [{ title: 'C' }] }), k = v.khungMoi;
    conn.prepare(`INSERT INTO attachments (owner_type, owner_id, kind, url, display_name, uploaded_by, created_at) VALUES ('khung_viec', ?, 'file', 'kho/d98.pdf', 'd98.pdf', ?, '2026-01-01')`).run(chinhCua(k), ql.userId);
    const chup = () => JSON.stringify([khung(k), het('SELECT * FROM khung_lap_viec WHERE khung_id = ? ORDER BY id', k), het('SELECT n.* FROM khung_lap_nguoi n JOIN khung_lap_viec v ON v.id = n.viec_id WHERE v.khung_id = ? ORDER BY 1, 2', k),
      het('SELECT h.* FROM khung_lap_hv h JOIN khung_lap_viec v ON v.id = h.viec_id WHERE v.khung_id = ? ORDER BY 1, 2', k), het(`SELECT owner_id, url FROM attachments WHERE owner_type = 'khung_viec'`)]);
    const truoc = chup();
    const r = kl.xoaKhung(ql, k); xoaNho();
    assert(!khung(k) && viecCua(k).length === 1 && !mot(`SELECT 1 AS x FROM attachments WHERE owner_type = 'khung_viec'`), 'khung đi, việc đã sinh còn');
    bang(mg.mgmtTaskDetail(ql, v.id).lap, null, 'việc của khung đã xoá: không còn lặp'); xoaNho();
    assert(rac.danhSachRac(ql).some((x: any) => x.id === r.thungRacId), 'thấy ở Đã xoá');
    assert(!rac.danhSachRac(a).some((x: any) => x.id === r.thungRacId), 'người không sửa được thì không thấy'); xoaNho();
    can(() => rac.khoiPhucRac(a, r.thungRacId), 403, '', 'người không sửa được không khôi phục'); xoaNho();
    rac.khoiPhucRac(ql, r.thungRacId); xoaNho();
    bang(chup(), truoc, 'khôi phục y như cũ');
    /* Xoá đã lâu. */
    conn.prepare('UPDATE khung_lap SET lan_toi = ? WHERE id = ?').run(luc(-7), k);
    const r2 = kl.xoaKhung(ql, k); conn.prepare('UPDATE thung_rac SET xoa_luc = ? WHERE id = ?').run(new Date(Date.now() - 20 * 86_400_000).toISOString(), r2.thungRacId); xoaNho();
    rac.khoiPhucRac(ql, r2.thungRacId); xoaNho();
    bang(khung(k).lan_toi, luc(7), 'lần tới tính lại');
    const cha = mg.createMgmtTask(ql, { title: 'Dự án', assigneeUserId: a.userId, due: addDays(TODAY, 60), viecCon: [{ title: 'Con lặp', assigneeUserId: a.userId, han: { so: 1, dv: 'ngay' }, lap: ngayDay }] }); xoaNho();
    const dem = () => mot('SELECT COUNT(*) AS n FROM khung_lap WHERE parent_task_id = ?', cha.id).n;
    const rc = mg.xoaViec(ql, cha.id); xoaNho();
    const mat = dem(); rac.khoiPhucRac(ql, rc.thungRacId);
    bang([mat, dem()], [0, 1], 'khung của việc con theo việc chính');
  }));

  check('D98-11 · ai xem, ai sửa: người giao, Head, CX, Quản trị sửa; người nhận, người theo dõi, người giữ việc con chỉ xem; người ngoài không mở được; mục Việc lặp chỉ việc mình tạo', () => thu(() => {
    const g = tk('g'), a = tk('a'), b = tk('b'), c = tk('c'), ngoai = tk('x'), cx = tk('cx', 'cx'), cp = tk('cp', 'cx', 'CP'), sauNay = tk('s');
    const v = giao(g, { title: 'Riêng', assigneeUserId: a.userId, theoDoiIds: [c.userId], viecCon: [{ title: 'C', assigneeUserId: b.userId }] }), k = v.khungMoi;
    mg.editMgmtTask(g, v.id, { assigneeUserId: sauNay.userId }); xoaNho();
    for (const [u, xem, sua1] of [[g, 200, true], [ql, 200, true], [cx, 200, true], [P.admin, 200, true], [a, 200, false], [c, 200, false], [b, 200, false], [sauNay, 200, false], [ngoai, 403, false], [cp, 403, false]] as [any, number, boolean][]) {
      const r = loi(() => kl.chiTietKhung(u, k));
      assert(r.ma === xem && !(xem === 403 && r.chu.includes('Riêng')), `${u.fullName} xem: ${r.ma} ${r.chu}`);
      if (xem === 200) bang(kl.chiTietKhung(u, k).canSua, sua1, `${u.fullName} canSua`);
      const can1 = sua1 ? 200 : 403;
      for (const [ten, fn] of [['sửa', () => sua(u, k, { viec: [{ id: chinhCua(k), khan: false }] })], ['dừng', () => kl.datDungKhung(u, k, true)], ['tiếp', () => kl.datDungKhung(u, k, false)], ['hiện', () => kl.hienNgay(u, k)]] as [string, () => unknown][]) { const q = loi(fn); assert(q.ma === can1, `${u.fullName} ${ten}: ${q.ma}`); }
      if (!sua1) assert(loi(() => kl.xoaKhung(u, k)).ma === 403, `${u.fullName} xoá`);
      xoaNho();
      bang(kl.dsKhung(u).rows.map((x: any) => x.id), u === g ? [k] : [], `${u.fullName}: mục Việc lặp`);
      const qa = kl.khungViecOwnerAccess(chinhCua(k));
      bang([loi(() => qa.requireView(u)).ma, loi(() => qa.requireEdit(u)).ma], [xem, can1], `${u.fullName}: tệp của khung`);
    }
    can(() => kl.chiTietKhung(g, 999999), 404, '', 'khung không có');
    /* Người chỉ giữ một việc cũ của khung: mở khung từ việc đó thì xem được. */
    sinh(luc(7));
    can(() => kl.chiTietKhung(sauNay, k), 403, '', 'việc gần nhất đã của người khác');
    bang([kl.chiTietKhung(sauNay, k, v.id).canSua, loi(() => kl.chiTietKhung(ngoai, k, v.id)).ma, loi(() => kl.chiTietKhung(ngoai, k, giao(ngoai, { assigneeUserId: ngoai.userId }).id)).ma], [false, 403, 403], 'mở từ việc của mình; việc của khung khác không mở được khung này');
    /* Việc tự giao (N226, N637): lãnh đạo chỉ vào được khi có tên ở Theo dõi; Quản trị luôn được. */
    const rieng = giao(g, { title: 'Tự giao', assigneeUserId: g.userId }).khungMoi, chung = giao(g, { title: 'Tự giao 2', assigneeUserId: g.userId, theoDoiIds: [cx.userId, c.userId] }).khungMoi;
    const quyen = (u: any, id: number) => { xoaNho(); const r = loi(() => kl.chiTietKhung(u, id)).ma; return r === 200 ? kl.chiTietKhung(u, id).canSua : r; };
    bang([ql, cx, P.admin, c].map((u) => [quyen(u, rieng), quyen(u, chung)]), [[403, 403], [403, true], [true, true], [403, false]], 'khung của việc tự giao');
    /* Người đang theo dõi xoá rồi Hoàn tác được; Quản trị không thấy việc tự giao của người khác ở Đã xoá (N226, N637). */
    const rt = kl.xoaKhung(cx, chung).thungRacId, thay = (u: any) => { xoaNho(); return rac.danhSachRac(u, 'khung_lap').some((m: any) => m.id === rt); };
    bang([cx, g, P.admin, ql].map(thay), [true, true, false, false], 'ai thấy việc lặp tự giao đã xoá');
    assert(loi(() => rac.khoiPhucRac(ql, rt)).ma === 403, 'lãnh đạo không theo dõi: không khôi phục'); xoaNho();
    rac.khoiPhucRac(cx, rt); bang([quyen(cx, chung), quyen(ql, chung)], [true, 403], 'người theo dõi Hoàn tác xong còn quyền');
    nghi(a);
    assert(kl.dsKhung(g).rows.find((x: any) => x.id === k).coNghi === true, 'người nhận đã nghỉ: dòng báo');
    nghi(g);
    assert(loi(() => sua(loadPrincipal(g.userId), k, {})).ma === 403, 'người giao hết mọi vai: không sửa được');
  }));

  check('D98-12 · số câu đọc ghi: không có gì tới giờ thì một câu; mười hai việc con không tốn hơn hai việc con; mục Việc lặp một câu', () => thu(() => {
    const a = tk('a'), con = (n: number) => Array.from({ length: n }, (_, i) => ({ title: `C${i}`, assigneeUserId: a.userId, han: { so: 1, dv: 'ngay', gio: '10:00' }, khan: true, theoDoiIds: [ql.userId] }));
    const dem = (fn: () => void) => { xoaNho(); let n = 0; const goc = conn.prepare.bind(conn); conn.prepare = (s: string) => { const c = goc(s); return new Proxy(c, { get: (x: any, p) => (['get', 'all', 'run'].includes(String(p)) ? (...z: unknown[]) => { n += 1; return x[p](...z); } : typeof x[p] === 'function' ? x[p].bind(x) : x[p]) }); }; try { fn(); } finally { delete conn.prepare; } return n; };
    bang(dem(() => kl.sinhViecLap(luc(-1))), 1, 'không có gì tới giờ');
    const it = giao(ql, { assigneeUserId: a.userId, viecCon: con(2) }).khungMoi, nhieu = giao(ql, { assigneeUserId: a.userId, viecCon: con(12) }).khungMoi;
    conn.prepare('UPDATE khung_lap SET lan_toi = NULL WHERE id = ?').run(nhieu);
    const n2 = dem(() => kl.sinhViecLap(luc(7)));
    conn.prepare('UPDATE khung_lap SET lan_toi = ? WHERE id = ?').run(luc(7), nhieu);
    const n12 = dem(() => kl.sinhViecLap(luc(7)));
    assert(n2 > 0 && n12 === n2 && conCua(viecCua(nhieu)[1].id).length === 12 && viecCua(it).length === 2, `hai việc con ${n2} câu, mười hai ${n12} câu`);
    assert(dem(() => kl.dsKhung(ql)) === 1, 'danh sách');
  }));

  const { default: SqliteDb } = await import('libsql');
  const { readFileSync } = await import('node:fs');
  const mig: any = await import('../migrate/prDot98.ts');
  const { catDot98 } = await import('./catBaoPh0.ts');
  check('D98-13 · chuyển chuỗi lặp cũ thành khung: đủ nội dung, lần tới đúng, chuỗi đã dừng vẫn dừng, việc con cùng lặp nhập vào khung việc chính; chạy lại không đổi; bảng khớp schema.sql', () => thu(() => {
    const a = tk('a'), c = tk('c'), { lop, hv } = lopHv(), ky = addDays(TODAY, -14), thu1 = thuCua(ky);
    const viec = (o: any) => { const d = { code: `CV-98${++so}`, title: `Cũ ${so}`, kind: 'branch_ops', branch_id: MB, assignee_user_id: a.userId, due_date: addDays(ky, 2), created_by: ql.userId, created_at: `${ky}T01:00:00.000Z`, ...o };
      return Number(conn.prepare(`INSERT INTO tasks (${Object.keys(d).join()}) VALUES (${Object.keys(d).map(() => '?').join()})`).run(...Object.values(d)).lastInsertRowid); };
    const lap = { lap_kieu: 'tuan', lap_ngay: String(thu1), lap_ky: ky };
    const g = viec({ title: 'Trực', note: 'Mô tả', class_id: lop, hang_muc: 'bao-ph', ...lap }), con = viec({ title: 'Con thường', parent_task_id: g, due_date: null }), conLap = viec({ title: 'Con lặp', parent_task_id: g, ...lap });
    const ban = viec({ title: 'Trực', lap_goc_id: g, lap_ky: addDays(ky, 7) }), banCon = viec({ title: 'Con lặp', parent_task_id: ban, lap_goc_id: conLap, lap_ky: addDays(ky, 7), lap_kieu: null });
    const dung = viec({ title: 'Đã dừng', ...lap, lap_dung_luc: '2026-01-01' }), hong = viec({ title: 'Dừng hẳn', ...lap, progress: 'stopped' }), thuong = viec({ title: 'Không lặp' });
    const cha = viec({ title: 'Dự án' }), conRieng = viec({ title: 'Con lặp riêng', parent_task_id: cha, ...lap }), thang = viec({ title: 'Tháng', lap_kieu: 'thang', lap_ngay: '31', lap_ky: ky }), day = viec({ title: 'Mỗi ngày', ...lap, lap_ngay: '1,2,3,4,5,6,7' });
    conn.prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) VALUES ('van_hanh', ?, ?, 'tay', ?, 'x'), ('van_hanh', ?, ?, 'qua_han', ?, 'x')`).run(g, c.userId, ql.userId, g, ql.userId, ql.userId);
    for (const s of hv) conn.prepare(`INSERT INTO task_students (task_id, student_id, created_at) VALUES (?, ?, 'x')`).run(g, s);
    conn.prepare(`INSERT INTO viec_han_gio (loai, ref_id, ngay, gio, boi, luc) VALUES ('van_hanh', ?, ?, '17:00', ?, 'x')`).run(g, addDays(ky, 2), ql.userId);
    const viecTruoc = JSON.stringify(het('SELECT * FROM tasks ORDER BY id').map(({ khung_id: _, ...x }) => x));
    const truoc = mot('SELECT COUNT(*) AS n FROM khung_lap').n;
    bang(mig.khungTuChuoi(conn, [g, con, conLap, ban, banCon, dung, hong, thuong, cha, conRieng, thang, day]), 5, 'năm chuỗi thành khung');
    const cua = (id: number) => khung(mot('SELECT khung_id AS k FROM tasks WHERE id = ?', id).k);
    const k = cua(g), d = kl.chiTietKhung(ql, k.id);
    bang([k.kieu, k.ngay, k.gio, k.bat_dau, k.lan_cuoi, k.lan_toi, k.tao_boi, k.hang_muc], ['tuan', String(thu1), '07:00', ky, `${addDays(ky, 7)} 07:00`, `${addDays(ky, 14)} 07:00`, ql.userId, 'bao-ph'], 'lịch, lần tới sau bản cuối');
    bang(d.viec.map((v: any) => [v.title, v.nguoi.id, v.han, v.lop?.id ?? null, v.hv.length, v.theoDoi.map((x: any) => x.id)]),
      [['Trực', a.userId, { so: 2, dv: 'ngay', gio: '17:00' }, lop, 3, [c.userId]], ['Con thường', a.userId, null, null, 0, []], ['Con lặp', a.userId, { so: 2, dv: 'ngay', gio: null }, null, 0, []]], 'nội dung');
    bang([ban, conLap, banCon, hong, thuong].map((id) => mot('SELECT khung_id AS k FROM tasks WHERE id = ?', id).k), [k.id, null, null, null, null], 'bản sau trỏ cùng khung');
    bang([!!cua(dung).dung_luc, cua(dung).lan_toi, cua(conRieng).parent_task_id, cua(thang).lan_toi > cua(thang).lan_cuoi], [true, null, cha, true], 'đã dừng, việc con lặp riêng, hằng tháng');
    bang(cua(day).lan_toi, luc(0, '07:00'), 'chuỗi dày: từ hôm nay, không bù ngày đã qua');
    bang(JSON.stringify(het('SELECT * FROM tasks ORDER BY id').map(({ khung_id: _, ...x }) => x)), viecTruoc, 'việc cũ không đổi gì ngoài khung_id');
    bang([mig.khungTuChuoi(conn), mot('SELECT COUNT(*) AS n FROM khung_lap').n - truoc], [0, 5], 'chạy lại không thêm');
    const l: string[] = []; mig.migratePrDot98(conn, l); bang(l, [], 'đã có bảng: bước migrate không làm gì');
    conn.prepare('UPDATE khung_lap SET lan_toi = NULL WHERE id != ?').run(k.id);
    sinh(`${addDays(ky, 14)} 07:00`);
    bang(conCua(het('SELECT id FROM tasks WHERE khung_id = ? ORDER BY id DESC LIMIT 1', k.id)[0].id).map((x) => x.title), ['Con thường', 'Con lặp'], 'lần tới: hai việc con, mỗi việc một lần');
    /* DB cũ thêm đúng như schema.sql. */
    const cu = new SqliteDb(':memory:'), moi = new SqliteDb(':memory:');
    try {
      const SCHEMA = readFileSync('server/src/schema.sql', 'utf8').replace(/\r\n/g, '\n');
      moi.exec(SCHEMA);
      cu.exec(catDot98(SCHEMA));
      const l1: string[] = [], l2: string[] = []; mig.migratePrDot98(cu, l1); mig.migratePrDot98(cu, l2);
      bang([l1.length, l2.length], [1, 0], 'một lần');
      const luoc = (x: any) => JSON.stringify((x.prepare(`SELECT name, sql FROM sqlite_master WHERE name LIKE '%khung_lap%' OR name = 'ux_tasks_khung' ORDER BY name`).all() as any[]).map((r) => [r.name, String(r.sql).replace(/--[^\n]*/g, '').replace(/\s+/g, ' ').trim()]));
      bang(luoc(cu), luoc(moi), 'lược đồ');
      const cot = (x: any) => JSON.stringify((x.prepare('PRAGMA table_info(tasks)').all() as any[]).map((r) => [r.name, r.type]));
      bang(cot(cu), cot(moi), 'cột tasks');
    } finally { cu.close(); moi.close(); }
  }));

  check('D98-14 · hàm định kỳ: 15 phút một lượt, netlify.toml khớp hằng số, hàm Netlify tự bật bản chính và chỉ gọi sinhViecLap', () => {
    const khoi = /\[functions\."viec-lap"\][^[]*schedule\s*=\s*"([^"]+)"/.exec(readFileSync('netlify.toml', 'utf8'));
    bang([khoi?.[1], kl.LICH_VIEC_LAP], ['*/15 * * * *', '*/15 * * * *'], 'lịch');
    const ham = readFileSync('netlify/functions/viec-lap.ts', 'utf8');
    assert(/process\.env\.BAN_CHINH\s*=\s*'1'/.test(ham) && /sinhViecLap\(\)/.test(ham), 'hàm Netlify');
  });

  await checkAsync('D98-15 · qua web: GV, TVV mở, sửa, dừng, xoá việc lặp của mình; người ngoài 403; chưa đăng nhập 401; khung sai 404; thân hỏng 400', async () => {
    const { createApp } = await import('../app.ts');
    const g = tk('g', 'teacher'), a = tk('a'), ngoai = tk('x');
    const may = createApp().listen(0), cong = (may.address() as any).port as number;
    try {
      const phien = async (u: any) => { const r = await fetch(`http://127.0.0.1:${cong}/api/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: u.userId }) }); return (r.headers.get('set-cookie') ?? '').split(';')[0]; };
      const goi = async (ck: string, m: string, url: string, than?: unknown) => { const r = await fetch(`http://127.0.0.1:${cong}/api${url}`, { method: m, headers: { 'content-type': 'application/json', cookie: ck }, body: than === undefined ? undefined : JSON.stringify(than) }); return { s: r.status, b: await r.json().catch(() => null) as any }; };
      const cg = await phien(g), cx = await phien(ngoai), ca = await phien(a);
      const v = await goi(cg, 'POST', '/mgmt-tasks', { title: 'Trực', assigneeUserId: a.userId, han: { so: 2, dv: 'gio' }, lap: ngayDay, viecCon: [{ title: 'Con', han: { so: 1, dv: 'gio' } }] }), k = v.b.khungMoi, u = `/viec-lap/${k}`;
      assert(v.s === 200 && v.b.id && k, `giao: ${v.s} ${JSON.stringify(v.b).slice(0, 200)}`);
      const ds = await goi(cg, 'GET', '/viec-lap'), ct = await goi(cg, 'GET', u);
      bang([ds.s, ds.b.rows.map((x: any) => x.id), ct.s, ct.b.canSua], [200, [k], 200, true], 'người giao');
      bang([(await goi(cg, 'PATCH', u, { ban: ct.b.ban, viec: [{ id: ct.b.viec[0].id, title: 'Trực mới' }] })).b.viec[0].title, (await goi(cg, 'PATCH', u, { ban: ct.b.ban, viec: [] })).s], ['Trực mới', 409], 'sửa, bản cũ');
      for (const than of [{}, { ban: 'x' }, { ban: ct.b.ban + 1, viec: 'x' }, { ban: ct.b.ban + 1, viec: [null] }, { ban: ct.b.ban + 1, lich: 5 }, { ban: ct.b.ban + 1, themCon: null }]) { const r = await goi(cg, 'PATCH', u, than); assert([400, 404, 409].includes(r.s), `thân hỏng ${JSON.stringify(than)}: ${r.s}`); }
      bang([(await goi(ca, 'GET', u)).s, (await goi(ca, 'POST', `${u}/dung`, { dung: true })).s, (await goi(ca, 'DELETE', u)).s], [200, 403, 403], 'người nhận');
      bang([(await goi(cx, 'GET', u)).s, (await goi(cx, 'PATCH', u, { ban: 1 })).s, (await goi(cx, 'POST', `${u}/hien`, {})).s, (await goi('', 'GET', '/viec-lap')).s, (await goi(cg, 'GET', '/viec-lap/987654')).s], [403, 403, 403, 401, 404], 'người ngoài');
      bang([(await goi(cg, 'POST', `${u}/dung`, { dung: true })).b.lanToi, (await goi(cg, 'POST', '/viec-lap/dung', { dung: true })).s], [null, 200], 'dừng');
      const link = await goi(cg, 'POST', '/attachments/link', { ownerType: 'khung_viec', ownerId: ct.b.viec[0].id, url: 'https://example.com/a', displayName: 'Lịch' });
      bang([link.s, (await goi(ca, 'POST', '/attachments/link', { ownerType: 'khung_viec', ownerId: ct.b.viec[0].id, url: 'https://example.com/b', displayName: 'B' })).s], [200, 403], 'tệp của khung');
      bang((await goi(cg, 'GET', u)).b.viec[0].tep.map((x: any) => x.displayName), ['Lịch'], 'đọc lại tệp');
      const x = await goi(cg, 'DELETE', u); assert(x.s === 200 && x.b.thungRacId, `xoá ${x.s}`);
      const loai = 'loai=hoc_vien,viec', rac = async (u: any) => [(await goi(u, 'GET', `/thung-rac?${loai}`)).b.some((m: any) => m.id === x.b.thungRacId && m.khoiPhucDuoc), (await goi(u, 'GET', `/thung-rac/dem?${loai}`)).b.n];
      bang([await rac(cg), (await rac(ca))[0]], [[true, 1], false], 'Lưu trữ › Đã xoá: người giao thấy việc lặp đã xoá, người nhận không');
    } finally { await new Promise((r) => may.close(r)); xoaNho(); }
  });
}
