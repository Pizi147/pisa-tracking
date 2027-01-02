/**
 * PHÉP KIỂM ĐỢT 71g (docs/superpowers/specs/2026-12-30-dot-71-sua-loi-ra/ke-hoach.md mục 3, 13): hai người cùng sửa thì hiện cả hai bản; việc đã xong giữ nguyên khung.
 */
import * as D from '../../../shared/domain/index.ts';
import { cauDong, dongTinChuong } from '../../../shared/domain/cauTin.ts';
import * as TUYEN from '../yThuc/tuyen.ts';

export async function runPrDot71gTests(t: any) {
  const { check, checkAsync, assert } = t;
  console.log('\nĐỢT 71g — hai người cùng sửa hiện cả hai bản · việc đã xong giữ nguyên khung');
  const nhu = (a: unknown, b: unknown, cho: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${cho}:\n      được ${JSON.stringify(a)}\n      mong ${JSON.stringify(b)}`);
  const hb: any = await import('../../../web/src/lib/haiBan.ts').catch(() => ({}));
  const nb: any = await import('../../../web/src/lib/nhapBc.ts');
  const { taoHangLuu }: any = await import('../../../web/src/lib/luuChac.ts');

  check('D71g-1 · K3-L04, L2-L03: ô chữ đang gõ mà máy chủ có bản khác → phải chọn, không tự nhận bản mới làm mốc; chưa gõ gì, gõ trùng, hoặc bản vừa lưu của chính mình → nhận luôn', () => {
    const so = (goc: string | null, nay: string | null, nhap: string, them: any = {}) => hb.soBan?.({ goc, nay, nhap, ...them });
    nhu(so('A', 'A', 'A gõ thêm'), 'y', 'máy chủ chưa đổi');
    nhu(so('A', 'B', 'A gõ thêm'), 'hai', 'người khác vừa sửa');
    nhu(so('A', null, 'A gõ thêm'), 'hai', 'người khác vừa xoá');
    nhu(so(null, 'B', 'chữ mới'), 'hai', 'hai người cùng viết ô trống');
    nhu([so('A', 'B', 'A '), so('A', 'B', ' B')], ['nhan', 'nhan'], 'chưa gõ gì · gõ trùng bản mới');
    nhu(so(null, 'B', 'Câu máy', { macDinh: 'Câu máy' }), 'nhan', 'ô đang là câu máy điền');
    nhu(so('A', 'Chữ tôi', 'Chữ tôi, gõ tiếp', { vuaLuu: 'Chữ tôi' }), 'nhan', 'bản mới là chữ mình vừa lưu');
  });

  check('D71g-10 · ô có câu máy điền sẵn: ô đóng luôn theo bản mới, dù nháp trống; đang mở mà chưa gõ thì theo bản mới, kể cả khi câu máy mất đi cùng lúc; đã gõ hay xoá hết chữ thì vẫn hỏi', () => {
    const so = (nhap: string, them: any = {}, goc: string | null = null) => { const o = { goc, nay: 'X', nhap, macDinh: 'Câu máy', ...them }; return [hb.soBan(o), hb.chuTheoBan(o)]; };
    nhu(so('', { mo: false }), ['nhan', 'X'], 'ô chưa mở, nháp trống');
    nhu(so('cũ', { mo: false }, 'A'), ['nhan', 'X'], 'ô đã đóng, nháp lệch');
    nhu(so('Câu máy', { mo: true }), ['nhan', 'X'], 'mở, chưa gõ');
    nhu(so('Câu máy', { mo: true, macDinh: null, macDinhCu: 'Câu máy' }), ['nhan', 'X'], 'câu máy mất khi đã có chữ');
    nhu(so('', { mo: true }), ['hai', ''], 'đang mở, đã xoá hết chữ');
    nhu(so('Câu máy, thêm', { mo: true }), ['hai', 'Câu máy, thêm'], 'đang mở, đã gõ');
    nhu(hb.chuTheoBan({ goc: 'A', nay: null, nhap: 'A', macDinh: 'Câu máy', mo: false }), 'Câu máy', 'người khác xoá: về câu máy');
    const may = (nhap: string, mo: boolean) => { const o = { goc: null, nay: null, nhap, macDinh: 'Máy hai', macDinhCu: 'Máy một', mo }; return [hb.soBan(o), hb.chuTheoBan(o)]; };
    nhu([may('Máy một', true), may('Máy một', false), may('Máy một, thêm', true)], [['nhan', 'Máy hai'], ['nhan', 'Máy hai'], ['y', 'Máy một, thêm']], 'câu máy đổi, chưa có Mô tả: chưa gõ thì theo câu mới, đã gõ thì giữ và không hỏi');
  });

  /** Một ô Báo cáo PH như `useVietBc` dựng: hàng lưu thật, `may` = máy chủ giả so mốc. */
  const oBc = (may: { ban: any; luc: string | null }) => {
    const hang = taoHangLuu(), gui: any[] = [];
    const b: any = { form: may.ban, daLuu: may.ban, tt: 'idle', loi: '', moc: may.luc, xd: false, kia: null, goc: null, vuaLui: false };
    b.o = hang.o('1', nb.jsonBc(b.form), async (v: string | null) => {
      const f = JSON.parse(v!); gui.push(b.moc);
      if (b.moc !== may.luc) { b.xd = true; return 'Hà vừa sửa, tải lại?'; }
      may.ban = f; may.luc = `${may.luc}+`; b.daLuu = f; b.moc = may.luc; b.xd = false; return null;
    }, (tt: string, loi: string) => { b.tt = tt; b.loi = loi; });
    return { b, gui, hang };
  };
  const ban = (chu: string, muc = {}) => ({ ...nb.rongBc(), chu, muc });
  const kiaCua = (may: any) => ({ banGhi: may.ban, sua: { ten: 'Hà', luc: may.luc } });

  await checkAsync('D71g-2 · K5-L02: Báo cáo PH, lưu bị người khác chen → chữ mình còn nguyên trong form, có cả bản kia; "Giữ của tôi" ghi đè bằng mốc mới', async () => {
    const may = { ban: ban('Gốc'), luc: 'm1' }, { b } = oBc(may);
    nb.suaNhapBc(b, (f: any) => ({ ...f, chu: 'Chữ của tôi' }));
    may.ban = ban('Chữ của Hà', { x: 'tot' }); may.luc = 'm2';
    await b.o.luu();
    nhu([b.xd, b.form.chu, b.kia], [true, 'Chữ của tôi', null], 'sau 409');
    nb.nhanKiaBc(b, kiaCua(may));
    nhu([b.form.chu, b.kia.ban.chu, b.kia.sua.ten], ['Chữ của tôi', 'Chữ của Hà', 'Hà'], 'cả hai bản');
    nb.giuCuaToiBc(b); await b.o.luu();
    nhu([may.ban.chu, b.xd, b.kia, b.tt, b.o.chuaLuu()], ['Chữ của tôi', false, null, 'xong', false], 'giữ của tôi');
  });
  await checkAsync('D71g-11 · Báo cáo PH: "Giữ của tôi" rồi Hoàn tác về bản người kia, không về bản gốc; đổi HV rồi quay lại vẫn còn Hoàn tác', async () => {
    for (const doiHv of [false, true]) {
      const may = { ban: ban('Gốc'), luc: 'm1' }, { b } = oBc(may);
      nb.suaNhapBc(b, (f: any) => ({ ...f, chu: 'Tôi' })); may.ban = ban('Hà'); may.luc = 'm2'; await b.o.luu();
      if (doiHv) nb.roiHvBc(b);
      nb.nhanKiaBc(b, kiaCua(may)); nb.giuCuaToiBc(b); await b.o.luu();
      if (doiHv) nb.roiHvBc(b);
      nhu([may.ban.chu, b.goc?.chu], ['Tôi', 'Hà'], 'giữ của tôi');
      nb.luiNhapBc(b); await b.o.luu();
      nhu([b.form.chu, may.ban.chu], ['Hà', 'Hà'], 'Hoàn tác');
    }
    const { b: thuong } = oBc({ ban: ban('Gốc'), luc: 'm1' });
    nb.suaNhapBc(thuong, (f: any) => ({ ...f, chu: 'Tôi' })); nb.roiHvBc(thuong);
    nhu(thuong.goc, null, 'không có xung đột: đổi HV thì hết Hoàn tác như cũ');
  });
  await checkAsync('D71g-3 · gõ lại đúng bản cũ rồi "Giữ của tôi" vẫn gửi; hai bên viết trùng nhau thì thôi hỏi', async () => {
    const may = { ban: ban('Gốc'), luc: 'm1' }, { b, gui } = oBc(may);
    nb.suaNhapBc(b, (f: any) => ({ ...f, chu: 'Tôi' })); may.ban = ban('Hà'); may.luc = 'm2'; await b.o.luu();
    nb.suaNhapBc(b, (f: any) => ({ ...f, chu: 'Gốc' })); nb.nhanKiaBc(b, kiaCua(may));
    nb.giuCuaToiBc(b); await b.o.luu();
    nhu([may.ban.chu, gui.at(-1)], ['Gốc', 'm2'], 'bản cũ');
    const m2 = { ban: ban('Gốc'), luc: 'm1' }, y = oBc(m2).b;
    nb.suaNhapBc(y, (f: any) => ({ ...f, chu: 'Y hệt' })); m2.ban = ban('Y hệt'); m2.luc = 'm2'; await y.o.luu();
    nb.nhanKiaBc(y, kiaCua(m2)); await y.o.luu();
    nhu([y.xd, y.kia, y.moc, y.o.chuaLuu(), y.tt], [false, null, 'm2', false, 'idle'], 'trùng nhau');
  });
  check('D71g-4 · dòng HV ở danh sách ghi "Thiếu nhận xét" thay "Nháp"; có nhận xét (mức không bắt buộc, Đợt 80b) hoặc chưa viết thì không ghi', () => {
    const p = D.boPhanBc('FT')!.find((x) => x.khoa === 'chung')!, tc = D.tieuChiPhan(p), du = Object.fromEntries(tc.map((x) => [x.khoa, 'tot']));
    const g = (b: any) => (D as any).thieuBc(p, b);
    nhu([g(ban('', { [tc[0].khoa]: 'tot' })), g(ban('Có chữ')), g(ban('Có chữ', du)), g(ban('')), g(null)], ['Thiếu nhận xét', null, null, null, null], 'chữ');
  });

  /* ================================================================ Mục 13: việc đã xong giữ nguyên khung */
  const { conn, P, TODAY, addDays } = t;
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts') as any;
  const cha: any = await import('../yThuc/sosCha.ts'), vx: any = await import('../phanTich/viecDaXong.ts'), bg: any = await import('../classes/banGiao.ts'), gd: any = await import('../worklist/ghiDe.ts');
  const mw: any = await import('../worklist/mywork.ts'), td: any = await import('../worklist/theoDoiViec.ts'), lt: any = await import('../students/dongLuuTru.ts'), mo: any = await import('../platform/moSuaLichTest.ts');
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any, all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const MOI_NGUOI = all("SELECT id FROM users WHERE status = 'active'").map((r) => r.id as number);
  const xongHet = (den = TODAY) => { xoaNho(); return vx.viecXongCua(P.admin, { tu: '2025-01-01', den }, MOI_NGUOI) as any[]; };
  /** Lượt SOS đang mở, HV đang học lớp có GVCN giữ việc chính, còn việc con chờ. */
  const luotMo = (it = 1) => {
    for (const r of all("SELECT DISTINCT attempt_id AS id FROM sos_coordination_actions WHERE status = 'pending' AND attempt_id IS NOT NULL ORDER BY attempt_id")) {
      xoaNho();
      const c = cha.chaCuaLuot([r.id]).get(r.id);
      if (c?.trangThai === 'mo' && c.conMo >= it && c.phuTrach && one("SELECT 1 AS x FROM enrollments e JOIN teacher_assignments ta ON ta.class_id = e.class_id AND ta.is_core = 1 AND ta.status = 'active' AND ta.user_id = ? WHERE e.student_id = ? AND e.status = 'active'", c.phuTrach.id, c.studentId)) return c;
    }
    throw new Error('seed: không có lượt SOS đang mở');
  };
  const nghi = (sid: number) => { conn.prepare("UPDATE enrollments SET status = 'paused' WHERE student_id = ? AND status = 'active'").run(sid); conn.prepare("UPDATE students SET status = 'inactive' WHERE id = ?").run(sid); xoaNho(); };

  check('D71g-5 · K3-L07: việc chính SOS đã Hoàn thành, HV tạm dừng → Phụ trách vẫn là GVCN lúc xong, không nhảy sang Head; việc còn mở thì theo lớp hôm nay như cũ', thu(() => {
    const c = luotMo();
    conn.prepare('INSERT INTO viec_sos_cha (attempt_id, xong_luc, xong_boi) VALUES (?, ?, ?) ON CONFLICT(attempt_id) DO UPDATE SET xong_luc = excluded.xong_luc, xong_boi = excluded.xong_boi, ly_do = NULL').run(c.attemptId, `${TODAY}T02:00:00Z`, c.phuTrach.id);
    xoaNho();
    nhu(cha.chaCuaLuot([c.attemptId]).get(c.attemptId).phuTrach.id, c.phuTrach.id, 'trước khi tạm dừng');
    nghi(c.studentId);
    nhu(cha.chaCuaLuot([c.attemptId]).get(c.attemptId).phuTrach.id, c.phuTrach.id, 'sau khi tạm dừng');
    conn.prepare('UPDATE viec_sos_cha SET xong_luc = NULL, xong_boi = NULL WHERE attempt_id = ?').run(c.attemptId); xoaNho();
    assert(cha.chaCuaLuot([c.attemptId]).get(c.attemptId).phuTrach?.id !== c.phuTrach.id, 'việc còn mở: HV không còn lớp thì Head giữ như cũ');
  }));

  check('D71g-12 · SOS xong ở lớp A rồi HV chuyển sang lớp B: Phụ trách vẫn là GVCN lớp A; chuyển trước hạn, GVCN lớp A làm nốt thì vẫn A, Phân tích cùng người; rời lớp quá 30 ngày mới xong thì GVCN lớp B; nghỉ đúng ngày xong thì vẫn GVCN lớp gốc', thu(() => {
    const HAN = addDays(TODAY, 3), c = luotMo(), gd = one("SELECT e.* FROM enrollments e JOIN teacher_assignments ta ON ta.class_id = e.class_id AND ta.is_core = 1 AND ta.status = 'active' AND ta.user_id = ? WHERE e.student_id = ? AND e.status = 'active'", c.phuTrach.id, c.studentId);
    const b = one("SELECT ta.class_id AS id, ta.user_id AS cn FROM teacher_assignments ta JOIN classes k ON k.id = ta.class_id WHERE ta.is_core = 1 AND ta.status = 'active' AND ta.effective_to IS NULL AND ta.effective_from <= ? AND ta.user_id != ? AND ta.class_id != ? ORDER BY ta.id LIMIT 1", addDays(TODAY, -3), c.phuTrach.id, gd.class_id);
    assert(b, 'seed: cần lớp khác có GVCN khác');
    const xong = (ngay: string) => { conn.prepare('INSERT INTO viec_sos_cha (attempt_id, xong_luc, han_chon) VALUES (?, ?, ?) ON CONFLICT(attempt_id) DO UPDATE SET xong_luc = excluded.xong_luc, han_chon = excluded.han_chon').run(c.attemptId, `${ngay}T02:00:00Z`, HAN); xoaNho(); return cha.chaCuaLuot([c.attemptId]).get(c.attemptId).phuTrach?.id; };
    const chuyen = addDays(TODAY, -1);
    conn.prepare("UPDATE enrollments SET started_at = MIN(started_at, ?) WHERE id = ?").run(addDays(TODAY, -5), gd.id);
    conn.prepare("UPDATE teacher_assignments SET effective_from = MIN(effective_from, ?) WHERE class_id = ? AND is_core = 1 AND user_id = ?").run(addDays(TODAY, -5), gd.class_id, c.phuTrach.id);
    conn.prepare("UPDATE enrollments SET status = 'transferred', ended_at = ? WHERE id = ?").run(chuyen, gd.id);
    nhu(xong(chuyen), c.phuTrach.id, 'nghỉ đúng ngày xong, không có lớp khác');
    const cot = Object.keys(gd).filter((k) => k !== 'id'), moi: any = { ...gd, class_id: b.id, started_at: chuyen, ended_at: null, status: 'active' };
    conn.prepare(`INSERT INTO enrollments (${cot.join(', ')}) VALUES (${cot.map(() => '?').join(', ')})`).run(...cot.map((k) => moi[k]));
    nhu([xong(addDays(TODAY, -2)), xong(TODAY)], [c.phuTrach.id, c.phuTrach.id], 'xong trước, sau ngày chuyển');
    const dongCua = (ai: number) => { xoaNho(); return (vx.viecXongCua(P.admin, { tu: addDays(TODAY, -7), den: TODAY }, [ai]) as any[]).filter((x) => x.key === `sos_cha:${c.attemptId}`).map((x) => x.ownerId); };
    nhu([dongCua(c.phuTrach.id), dongCua(b.cn)], [[c.phuTrach.id], []], 'Phân tích, Đã hoàn thành: dòng của GVCN lớp A');
    conn.prepare('UPDATE enrollments SET started_at = ?, ended_at = ? WHERE id = ?').run(addDays(TODAY, -90), addDays(TODAY, -40), gd.id);
    conn.prepare("UPDATE enrollments SET started_at = ? WHERE student_id = ? AND status = 'active'").run(addDays(TODAY, -40), c.studentId);
    nhu([xong(TODAY), dongCua(b.cn), dongCua(c.phuTrach.id)], [b.cn, [b.cn], []], 'rời lớp đã quá 30 ngày');
  }));
  check('D71g-13 · ghi danh cũ đã hoàn thành mà thiếu ngày kết thúc: Phụ trách của SOS đã xong vẫn theo lớp HV đang học', thu(() => {
    const c = luotMo(), gd = one("SELECT e.* FROM enrollments e WHERE e.student_id = ? AND e.status = 'active' ORDER BY e.id DESC LIMIT 1", c.studentId);
    const b = one("SELECT ta.class_id AS id FROM teacher_assignments ta WHERE ta.is_core = 1 AND ta.status = 'active' AND ta.effective_to IS NULL AND ta.effective_from <= ? AND ta.user_id != ? AND ta.class_id != ? ORDER BY ta.id LIMIT 1", TODAY, c.phuTrach.id, gd.class_id);
    const cot = Object.keys(gd).filter((k) => k !== 'id'), cu: any = { ...gd, class_id: b.id, started_at: addDays(gd.started_at.slice(0, 10), -60), ended_at: null, status: 'completed' };
    conn.prepare(`INSERT INTO enrollments (${cot.join(', ')}) VALUES (${cot.map(() => '?').join(', ')})`).run(...cot.map((k) => cu[k]));
    conn.prepare('INSERT INTO viec_sos_cha (attempt_id, xong_luc) VALUES (?, ?) ON CONFLICT(attempt_id) DO UPDATE SET xong_luc = excluded.xong_luc').run(c.attemptId, `${TODAY}T02:00:00Z`); xoaNho();
    nhu(cha.chaCuaLuot([c.attemptId]).get(c.attemptId).phuTrach?.id, c.phuTrach.id, 'phụ trách');
  }));

  check('D71g-6 · L1-L02: máy đóng việc con vì HV tạm dừng → tin "Dừng · SOS", dòng dưới "HV tạm dừng", câu chuông "đã dừng"; người làm xong việc con cuối thì vẫn "Xong"', thu(() => {
    const c = luotMo(2), moc = one('SELECT COALESCE(MAX(id), 0) AS n FROM notifications').n;
    conn.prepare("UPDATE sos_coordination_actions SET status = 'done', performed_on = ? WHERE id = (SELECT MIN(id) FROM sos_coordination_actions WHERE attempt_id = ? AND status = 'pending')").run(TODAY, c.attemptId);   // lượt đã có người làm một việc: máy khép việc chính
    nghi(c.studentId);
    const xet = cha.xetTuXongSos(P.admin.userId);
    lt.dongViecLuuTru(P.admin.userId, c.studentId, TODAY, 'luu_tru');
    xet();
    const tin = all(`SELECT title, body, loai, entity_type, entity_id, kind, dedup_key FROM notifications WHERE id > ? AND dedup_key LIKE ?`, moc, `gv:sos:${c.attemptId}:xong:%`);
    assert(tin.length > 0, 'phải có tin');
    assert(tin.every((x) => x.title === `Dừng · ${c.ten}` && x.body === 'HV tạm dừng' && x.loai === 'dung'), JSON.stringify(tin[0]));
    const cau = JSON.stringify(cauDong(dongTinChuong([{ ...tin[0], dedupKey: tin[0].dedup_key, studentName: c.ten.replace('SOS · ', '') }] as any)[0], TODAY, '10:00'));
    assert(cau.includes('đã dừng') && !cau.includes('đã xong') && !cau.includes('Dừng ·'), cau);
  }));

  check('D71g-7 · K3-L05: Bàn giao đã xong mà lớp có lần chuyển SAU → không gắn khung (đang chạy cho lần sau), vẫn có mốc của đúng lần chuyển; phiếu mở từ việc đã xong chỉ có HV của lần đó', thu(() => {
    const it = xongHet().find((x) => x.key.startsWith('ban-giao-xong:gvcn:'));
    assert(it, 'seed: không có Bàn giao GVCN đã xong');
    const k = one('SELECT * FROM lenh_chuyen_lop WHERE id = ?', it.lenhId);
    conn.prepare("INSERT INTO viec_ban_giao (id, trang_thai, tao_luc) VALUES (?, 'mo', '2025-01-01T00:00:00Z') ON CONFLICT(id) DO UPDATE SET trang_thai = 'mo', tao_luc = excluded.tao_luc, xong_luc = NULL").run(k.lop_nguon_id);
    const doc = () => xongHet().find((x) => x.key === it.key)!;
    assert(doc().khungViec, 'chưa có lần sau: khung của đợt như cũ');
    const hv = one("SELECT student_id AS s FROM enrollments WHERE status = 'active' AND student_id != ? AND student_id NOT IN (SELECT student_id FROM lenh_chuyen_lop) ORDER BY id LIMIT 1", k.student_id).s;
    const cot = Object.keys(k).filter((c) => c !== 'id');
    const sau: any = { ...k, student_id: hv, ngay_ra_lenh: addDays(k.ngay_ra_lenh, 1), trang_thai: 'cho', xac_nhan_luc: null, xac_nhan_boi: null, nhan_xet_chung: null, tu_dien: null };
    const id2 = Number(conn.prepare(`INSERT INTO lenh_chuyen_lop (${cot.join(', ')}) VALUES (${cot.map(() => '?').join(', ')})`).run(...cot.map((c) => sau[c])).lastInsertRowid);
    const x = doc();
    assert(!x.khungViec && x.neoLo, `lần sau đang chạy: ${JSON.stringify({ khung: x.khungViec, neo: x.neoLo })}`);
    nhu(x.lenhId, it.lenhId, 'đúng quyết định');
    xoaNho();
    const ids = (o: object) => bg.phieuBanGiao(P.admin, { lopNguonId: k.lop_nguon_id, chon: it.lenhId, ...o }).ds.map((e: any) => e.lenhId) as number[];
    assert(ids({}).includes(id2), 'mở từ lớp: vẫn cả hai lần');
    assert(!ids({ chiDot: true }).includes(id2) && ids({ chiDot: true }).includes(it.lenhId), 'mở từ việc đã xong: chỉ lần của nó');
  }));

  check('D71g-8 · K3-L09: việc con SOS đã xong mang HV ở trường riêng cho đầu panel; mã HV của dòng vẫn trống (sổ nghĩa vụ giữ đơn vị)', thu(() => {
    conn.prepare("UPDATE sos_coordination_actions SET status = 'done', performed_on = ?, phu_trach_id = ?, han_chon = ? WHERE status = 'pending'").run(TODAY, MOI_NGUOI[0], TODAY);
    const ds = xongHet().filter((x) => x.key.startsWith('phoi-hop-giao-xong:'));
    assert(ds.length, 'dựng: không có việc con đã xong');
    assert(ds.every((x) => x.studentId === null && x.hvXem === one('SELECT student_id AS s FROM sos_coordination_actions WHERE id = ?', x.viecId).s), JSON.stringify(ds[0]));
  }));

  check('D71g-9 · K3-L10: Xếp lịch MT của HV thiếu MT cùng khuôn với MT sau ngày thi: khối Theo dõi + Mô tả theo khoá, Head đổi người, người mới thấy việc và sửa được lịch Test của đúng HV đó', thu(() => {
    const viec = (uid: number, o: object = {}) => { xoaNho(); return mw.myWork(loadPrincipal(uid), o).items as any[]; };
    const it = viec(P.mbManager.userId, { nguoi: 'tat-ca' }).find((x) => x.key.startsWith('thieu-mt:'));
    assert(it, 'seed: không có HV thiếu MT');
    nhu(it.doiNguoi, { loai: 'thieu_mt', khoa: it.key }, 'Head đổi được người');
    nhu(td.docKhoiKhoa(P.mbManager, 'thieu_mt', it.key).ghiDe, { pt: null, coThe: true }, 'khối theo khoá');
    const gv = all(`SELECT DISTINCT u.id FROM users u JOIN user_roles ur ON ur.user_id = u.id JOIN roles r ON r.id = ur.role_id WHERE u.status = 'active' AND r.key = 'teacher' ORDER BY u.id DESC`).map((r) => r.id as number)
      .find((u) => !mo.choSuaLichTest(loadPrincipal(u), { studentId: it.studentId }))!;
    gd.doiGhiDe(P.mbManager, 'thieu_mt', { khoa: it.key, userId: gv, phuTrachCu: null });
    assert(viec(gv).some((x) => x.key === it.key && x.mine), 'người mới thấy việc');
    assert(!viec(P.mbManager.userId).some((x) => x.key === it.key), 'Head hết việc ở Của tôi');
    xoaNho();
    const q = loadPrincipal(gv), khac = one('SELECT id FROM students WHERE id != ? AND id NOT IN (SELECT student_id FROM enrollments e JOIN teacher_assignments ta ON ta.class_id = e.class_id WHERE ta.user_id = ?) ORDER BY id LIMIT 1', it.studentId, gv).id;
    nhu([mo.choSuaLichTest(q, { studentId: it.studentId }), mo.choSuaLichTest(q, { studentId: khac })], [true, false], 'sửa lịch đúng một HV');
  }));

  check('D71g-10 · L2-L08: việc đang chờ sửa vi phạm ở Đang theo dõi ghi "Chờ GV sửa" / "Chờ GVCN sửa"; tuyến và việc thường thì không', () => {
    nhu(['Đang ở GV sửa · Cô A', 'Đang ở GVCN sửa · Cô B', 'Chờ GV sửa', 'Đang ở Bàn giao · Cô C', 'Chưa hoàn thành'].map((x) => (D as any).choSuaCua?.(x) ?? null), ['Chờ GV sửa', 'Chờ GVCN sửa', 'Chờ GV sửa', null, null], 'chữ');
  });

  check('D71g-11 · K3-L18: vi phạm trả lại cho GVCN → bước Tuyến ghi "GVCN sửa vi phạm" như dòng của TVV, không "GV sửa vi phạm"', thu(() => {
    const v = one(`SELECT v.id AS vp, m.id AS mid, v.student_id AS sid, ta.user_id AS gvcn FROM violations v JOIN measure_violations mv ON mv.violation_id = v.id JOIN discipline_measures m ON m.id = mv.measure_id AND m.status = 'done'
      JOIN enrollments e ON e.student_id = v.student_id AND e.status = 'active' JOIN teacher_assignments ta ON ta.class_id = e.class_id AND ta.is_core = 1 AND ta.status = 'active' ORDER BY v.id LIMIT 1`);
    assert(v, 'seed: không có lần xử lý đã xong');
    const tl = { gvcn: v.gvcn, id: Number(conn.prepare("INSERT INTO vi_pham_tra_lai (student_id, violation_id, ly_do, nguoi_tra, tra_luc, han, nguoi_nhan) VALUES (?, ?, 'Thiếu mô tả', ?, ?, ?, ?)").run(v.sid, v.vp, P.admin.userId, `${TODAY}T03:00:00Z`, addDays(TODAY, 2), v.gvcn).lastInsertRowid) };
    const ten = (u: number) => {
      conn.prepare('UPDATE vi_pham_tra_lai SET phu_trach_id = ? WHERE id = ?').run(u, tl.id); xoaNho();
      const tuyen = (TUYEN as any); return tuyen.dungTuyen(P.admin, tuyen.khoaCuaViec('tra_lai', tl.id)).buoc.find((b: any) => b.khoa === `tl${tl.id}`)?.ten;
    };
    const khac = one('SELECT id FROM users WHERE status = \'active\' AND id NOT IN (SELECT user_id FROM teacher_assignments WHERE is_core = 1) ORDER BY id LIMIT 1').id;
    nhu([ten(tl.gvcn), ten(khac)], ['GVCN sửa vi phạm', 'GV sửa vi phạm'], 'tên bước');
  }));
}
