/**
 * N280 ① ② + N279 ① (chủ SP 19/12): Trao đổi với PH có bảy loại · N572 (30/12): không gộp việc nào · việc mới tới người giữ một tin chuông.
 * Câu logic [M] (docs/pta/cau-hoi-logic.md): A4 · C3 · D1 · E4 · E5 · F1 · F2 · H1.
 */
import fs from 'node:fs';
import { donViec, duongTinViec } from '../worklist/giaoViec.ts';

export async function runPrN280Tests(t: { check: any; assert: any; conn: any; P: any }) {
  const { check, assert, conn } = t;
  console.log('\nN280 → N572 — Trao đổi với PH: mỗi việc một dòng · chuông việc mới');
  if (!conn) return;
  const { xemViecBaoPh, nguoiGiuBaoPh, chotLeadBaoPh } = await import('../yThuc/baoPhTvv.ts');
  const { guiTinhHinh } = await import('../yThuc/tinhHinh.ts');
  const { hoanThanhViec, suaKhoiChu } = await import('../worklist/hoanThanh.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const { thongBaoCua, tinChuaDoc } = await import('../platform/thongBao.ts');
  const { SCHEMA_PATH } = await import('../db.ts');
  const SCHEMA = fs.readFileSync(SCHEMA_PATH, 'utf8');
  const { LOAI_BP_SQL, loaiBaoPh } = await import('../../../shared/domain/index.ts') as any;
  const { xoaNho, chayTrongRequest, datNguoiLam, khiNangCap } = await import('../platform/nguCanhRequest.ts') as any;
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const bi = (fn: () => void): string => { try { fn(); return ''; } catch (e: any) { return String(e?.message ?? e); } };
  const tt = (id: number) => get('SELECT trang_thai t FROM viec_bao_ph WHERE id = ?', id).t;
  let lucThu = 0;
  const chen = (sid: number, nhan: string, o: { han?: string; tu?: number; th?: number | null } = {}) => Number(conn.prepare(
    `INSERT INTO viec_bao_ph (student_id, nhan, han, trang_thai, tao_luc, bao_lai_cua, tinh_hinh_id) VALUES (?, ?, ?, 'mo', ?, ?, ?)`,
  ).run(sid, nhan, o.han ?? '2099-12-31', `2099-01-01T00:00:${String(++lucThu % 60).padStart(2, '0')}Z`, o.tu ?? null, o.th ?? null).lastInsertRowid);
  const tinhHinh = (sid: number, boi: number) => Number(conn.prepare(
    `INSERT INTO tinh_hinh_hoc_tap (student_id, class_id, chieu, noi_dung, nguoi_gui, tao_luc, trang_thai) VALUES (?, (SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'active' LIMIT 1), 'gv_tvv', 'N280 tình hình', ?, '2099-01-01T00:00:00Z', 'mo')`,
  ).run(sid, sid, boi).lastInsertRowid);

  /** Em có đúng một việc vi phạm đang mở (a) + một việc vi phạm nữa, hạn sớm hơn (b) + một việc Tình hình học tập (c). */
  const dung = () => {
    const a = get(`SELECT v.id, v.student_id, v.nguoi_luat, v.measure_id, date(v.han, '-1 day') som FROM viec_bao_ph v JOIN students s ON s.id = v.student_id WHERE v.trang_thai = 'mo' AND v.measure_id IS NOT NULL AND v.phoi_hop_id IS NULL
      AND s.consultant_user_id IS NOT NULL AND v.phu_trach_id IS NULL
      AND NOT EXISTS (SELECT 1 FROM viec_bao_ph o WHERE o.student_id = v.student_id AND o.trang_thai = 'mo' AND o.id != v.id) ORDER BY v.id LIMIT 1`);
    assert(a, 'seed cần một HV có TVV, đúng một việc vi phạm đang mở');
    const giu = nguoiGiuBaoPh(a.student_id, a.nguoi_luat)[0];
    const b = chen(a.student_id, 'Vi phạm N280', { han: a.som, tu: a.measure_id });
    const c = chen(a.student_id, 'Tình hình học tập', { th: tinhHinh(a.student_id, giu) });
    return { a, b, c, tvv: loadPrincipal(giu) };
  };
  const cuaEm = (p: any, sid: number) => { xoaNho(); return ((myWork(p, {}) as any).items as any[]).filter((x) => x.studentId === sid && x.key.startsWith('bao-ph:')); };

  check('A4: loại việc tính ở TS (`loaiBaoPh`) = ở SQL (`LOAI_BP_SQL`) cho mọi hàng', () => {
    const ds = all(`SELECT v.id, v.phoi_hop_id ph, (SELECT kind FROM sos_coordination_actions k WHERE k.id = v.phoi_hop_id) k, v.lenh_chuyen_id l, v.tinh_hinh_id th, ${LOAI_BP_SQL('v')} AS sql FROM viec_bao_ph v`);
    const lech = ds.filter((r) => loaiBaoPh({ phoiHopId: r.ph, phKind: r.k, lenhChuyenId: r.l, tinhHinhId: r.th }) !== r.sql);
    assert(ds.length > 0 && !lech.length, `lệch ${lech.length}/${ds.length}: ${JSON.stringify(lech.slice(0, 3))}`);
  });

  check('C3 · D1 · H1: ba việc của một HV, hai loại → BA dòng, mỗi dòng loại + hạn của mình · mở việc nào ra đúng việc đó', thu(() => {
    const { a, b, c, tvv } = dung();
    const ds = cuaEm(tvv, a.student_id);
    assert(ds.length === 3 && ds.every((x) => !x.noiDung), `ba dòng: ${JSON.stringify(ds.map((x) => [x.key, x.noiDung]))}`);
    const cua = (id: number) => ds.find((x) => x.viecId === id);
    assert(cua(a.id)?.loaiBaoPh === 'vi_pham' && cua(b)?.loaiBaoPh === 'vi_pham' && cua(c)?.loaiBaoPh === 'tinh_hinh', `loại: ${JSON.stringify(ds.map((x) => [x.viecId, x.loaiBaoPh]))}`);
    assert(cua(b).due === a.som && cua(a.id).due > a.som, `hạn riêng: ${cua(a.id).due} ${cua(b).due}`);
    assert([a.id, b, c].every((id) => xemViecBaoPh(tvv, id).id === id), 'panel từng việc');
  }));

  check('E4 · E5 · F1: Hoàn thành một việc ghi `viec_bao_ph_lan` "da_bao" của đúng việc đó, việc cùng loại và khác loại còn mở · Hoàn tác được', thu(() => {
    const { a, b, c, tvv } = dung();
    suaKhoiChu(tvv, 'bao_ph', a.id, { khoi: 'ket_qua', noiDung: 'PH đã nắm, sẽ nhắc HV', noiDungCu: '' });
    hoanThanhViec(tvv, 'bao_ph', a.id, { xong: true });
    assert(tt(a.id) === 'xong' && tt(b) === 'mo' && tt(c) === 'mo', `xong một việc: ${tt(a.id)} ${tt(b)} ${tt(c)}`);
    const ghi = all(`SELECT viec_id v, ket_qua, ghi_chu FROM viec_bao_ph_lan WHERE viec_id IN (?, ?, ?) AND ghi_boi = ?`, a.id, b, c, tvv.userId);
    assert(ghi.length === 1 && ghi[0].v === a.id && ghi[0].ket_qua === 'da_bao' && ghi[0].ghi_chu === 'PH đã nắm, sẽ nhắc HV', `lần ghi: ${JSON.stringify(ghi)}`);
    hoanThanhViec(tvv, 'bao_ph', a.id, { xong: false, nhanh: true });
    assert(tt(a.id) === 'mo' && tt(b) === 'mo' && tt(c) === 'mo', 'Hoàn tác');
  }));

  const tin = (u?: number) => all(`SELECT user_id u, title, duong, han, entity_id e FROM notifications WHERE dedup_key LIKE 'bao-ph-moi:%' ${u ? 'AND user_id = ' + u : ''} ORDER BY id`);
  const emMot = () => get(`SELECT s.id, s.full_name ten, s.consultant_user_id tvv FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' JOIN users u ON u.id = s.consultant_user_id AND u.status = 'active'
    WHERE NOT EXISTS (SELECT 1 FROM viec_bao_ph v WHERE v.student_id = s.id AND v.trang_thai = 'mo') ORDER BY s.id LIMIT 1`);

  check('F1 · F2: việc mới → người giữ đúng MỘT tin (tên việc, HV, hạn, link mở việc) · việc cùng loại sinh thêm → một tin "Việc mới" nữa (N572) · loại khác → tin riêng · gọi lại → không tin thứ hai', thu(() => {
    const e = emMot();
    const n0 = tin().length;
    const a = chen(e.id, 'Viết kiểm điểm', { han: '2026-12-25', tu: get('SELECT id FROM discipline_measures ORDER BY id LIMIT 1').id });
    const giu = nguoiGiuBaoPh(e.id, null)[0];
    chotLeadBaoPh([a]);
    const m = tin().slice(n0);
    assert(m.length === 1 && m[0].u === giu && m[0].title.startsWith('Việc mới · Trao đổi với PH · ') && m[0].title.endsWith(e.ten) && m[0].han === '2026-12-25', `một tin: ${JSON.stringify(m)}`);
    assert(m[0].duong === duongTinViec('bao_ph', a, true) && m[0].e === a, `link: ${m[0].duong}`);
    chotLeadBaoPh([a]);
    chotLeadBaoPh([chen(e.id, 'Vi phạm thêm', { tu: get('SELECT id FROM discipline_measures ORDER BY id LIMIT 1').id })]);
    assert(tin().length === n0 + 2 && tin().at(-1)!.title.startsWith('Việc mới · Trao đổi với PH · '), 'gọi lại: không tin · việc cùng loại sinh thêm: một tin');
    chotLeadBaoPh([chen(e.id, 'Tình hình học tập', { th: tinhHinh(e.id, giu) })]);
    assert(tin().length === n0 + 3 && tin().at(-1)!.title.startsWith('Việc mới · '), 'loại khác: tin riêng');
  }));

  check('F5: việc bị gỡ hẳn (Hoàn tác / xoá lần xử lý → `donViec`) → tin "Việc mới" của đúng việc đó đi theo, tin việc khác còn', thu(() => {
    const e = emMot();
    const n0 = tin().length;
    const [a, b] = [chen(e.id, 'Viết kiểm điểm', { tu: get('SELECT id FROM discipline_measures ORDER BY id LIMIT 1').id }), chen(e.id, 'Tình hình học tập', { th: tinhHinh(e.id, e.tvv) })];
    chotLeadBaoPh([a, b]);
    assert(tin().length === n0 + 2, 'hai loại: hai tin');
    donViec('bao_ph', [a]);
    assert(tin().length === n0 + 1 && tin().some((x) => x.e === b) && !tin().some((x) => x.e === a), `còn: ${JSON.stringify(tin().slice(n0))}`);
  }));

  check('F5: việc đã BỎ (GV rút, thu hồi, Hoàn tác chuyển lớp…) → tin "Việc mới" ẩn khỏi chuông + số chưa đọc; kể cả khi HV còn việc mở cùng loại (N572); việc mở lại → tin hiện lại; tin khác không mất', thu(() => {
    const e = emMot();
    const giu = nguoiGiuBaoPh(e.id, null)[0];
    const thay = () => { xoaNho(); return (thongBaoCua(giu) as any[]).map((x) => x.id as number); };
    const so = () => { xoaNho(); return tinChuaDoc(giu).n; };
    const so0 = so();
    const [a, b] = [chen(e.id, 'Tình hình học tập', { th: tinhHinh(e.id, e.tvv) }), chen(e.id, 'Viết kiểm điểm', { tu: get('SELECT id FROM discipline_measures ORDER BY id LIMIT 1').id })];
    chotLeadBaoPh([a, b]);
    const maTin = (v: number) => get(`SELECT id FROM notifications WHERE dedup_key LIKE 'bao-ph-moi:%' AND entity_id = ? ORDER BY id DESC`, v).id as number;
    const [ta, tb] = [maTin(a), maTin(b)];
    const datTt = (id: number, x: string) => conn.prepare('UPDATE viec_bao_ph SET trang_thai = ? WHERE id = ?').run(x, id);
    assert(thay().includes(ta) && thay().includes(tb) && so() === so0 + 2, `hai việc, hai tin: ${so() - so0}`);
    datTt(a, 'bo');
    assert(!thay().includes(ta) && thay().includes(tb) && so() === so0 + 1, 'bỏ → tin của đúng việc đó ẩn, số chưa đọc giảm');
    const a2 = chen(e.id, 'Tình hình học tập', { th: tinhHinh(e.id, e.tvv) });
    assert(!thay().includes(ta), 'còn việc mở cùng loại → tin của việc đã bỏ vẫn ẩn');
    datTt(a2, 'xong');
    datTt(a, 'mo');
    assert(thay().includes(ta) && so() === so0 + 2, 'mở lại → tin hiện lại');
  }));

  check('F2: người tự gây ra việc không nhận tin của mình · máy làm (GET / việc đêm) vẫn báo · nâng cấp DB không báo · lô nhiều HV cùng người giữ → một tin "n HV"', thu(() => {
    const e = emMot();
    const n0 = tin().length;
    const moi = () => chen(e.id, 'Tình hình học tập', { th: tinhHinh(e.id, e.tvv) });
    const xoa = (id: number) => conn.prepare('DELETE FROM viec_bao_ph WHERE id = ?').run(id);
    const giu = nguoiGiuBaoPh(e.id, null)[0];
    let id = moi();
    chayTrongRequest('POST', () => { datNguoiLam(giu); chotLeadBaoPh([id]); });
    assert(tin().length === n0, 'tự gây: không tin');
    khiNangCap(() => chotLeadBaoPh([id]));
    assert(tin().length === n0, 'nâng cấp DB: không tin');
    chayTrongRequest('GET', () => { datNguoiLam(giu); chotLeadBaoPh([id]); });
    assert(tin().length === n0 + 1, 'quét khi đọc: có tin');
    xoa(id);
    const ds = all(`SELECT s.id FROM students s WHERE s.consultant_user_id = ? AND NOT EXISTS (SELECT 1 FROM viec_bao_ph v WHERE v.student_id = s.id AND v.trang_thai = 'mo') ORDER BY s.id LIMIT 3`, e.tvv);
    assert(ds.length === 3, 'seed: TVV có ≥ 3 HV không việc mở');
    const ids = ds.map((s) => chen(s.id, 'Tình hình học tập', { th: tinhHinh(s.id, e.tvv) }));
    const truoc = tin().length;
    chotLeadBaoPh(ids);
    const m = tin().slice(truoc);
    assert(m.length === 1 && / · 3 HV: /.test(m[0].title) && m[0].duong === '/cong-viec', `lô: ${JSON.stringify(m)}`);
  }));

  check('F1: đường thật — GV báo tình hình học tập → TVV của HV nhận đúng một tin', thu(() => {
    const e = emMot();
    const n0 = tin().length;
    const gv = loadPrincipal(get(`SELECT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'admin' OR r.key = 'super_admin' OR r.key = 'quan_tri' ORDER BY ur.user_id LIMIT 1`)?.u ?? t.P.admin.userId);
    guiTinhHinh(gv, { chieu: 'gv_tvv', studentIds: [e.id], noiDung: 'HV làm bài đều, cần PH nhắc thêm từ vựng' });
    const m = tin().slice(n0);
    assert(m.length === 1 && m[0].u === nguoiGiuBaoPh(e.id, null)[0] && m[0].title.includes('Trao đổi với PH · Tình hình học · '), `tin: ${JSON.stringify(m)}`);
  }));

  /* ---- Trigger người giữ theo loại (prN223.ts) ---- */
  const { migratePrN223, TRIGGER_BAO_PH_EM } = await import('../migrate/prN223.ts');
  const { doiPhuTrach, hoanTacGiao } = await import('../worklist/giaoViec.ts') as any;
  const pt = (id: number) => get('SELECT phu_trach_id p FROM viec_bao_ph WHERE id = ?', id).p as number | null;
  const gon = (x: string) => x.replace(/\s+/g, ' ').trim();
  const phoiHop = (kind: string) => {   // hàng Phối hợp mới (chép một hàng có sẵn sang lượt chưa có loại này)
    const cot = all('PRAGMA table_info(sos_coordination_actions)').map((x) => x.name).filter((x) => x !== 'id').join(', ');
    return Number(conn.prepare(`INSERT INTO sos_coordination_actions (${cot}) SELECT ${cot.replace(/\bkind\b/, '?1').replace(/\battempt_id\b/,
      '(SELECT MIN(a.id) FROM assessment_attempts a WHERE NOT EXISTS (SELECT 1 FROM sos_coordination_actions y WHERE y.attempt_id = a.id AND y.kind = ?1))')} FROM sos_coordination_actions ORDER BY id LIMIT 1`).run(kind).lastInsertRowid);
  };
  const datNguon = (id: number, cot: string, v: number | null) => conn.prepare(`UPDATE viec_bao_ph SET ${cot} = ? WHERE id = ?`).run(v, id);
  const chenNguon = (sid: number, o: { ph?: number; lenh?: number; th?: number }) => Number(conn.prepare(
    `INSERT INTO viec_bao_ph (student_id, nhan, han, trang_thai, tao_luc, phoi_hop_id, lenh_chuyen_id, tinh_hinh_id) VALUES (?, 'N280', '2099-12-31', 'mo', '2099-01-02T00:00:00Z', ?, ?, ?)`,
  ).run(sid, o.ph ?? null, o.lenh ?? null, o.th ?? null).lastInsertRowid);

  check('A4: loại TS = SQL trên ĐỦ sáu loại (kể cả dòng gộp Final + Chuyển lớp, Phối hợp đã mất) · schema.sql chép đúng hai trigger của prN223.ts', thu(() => {
    const e = emMot();
    const id = chen(e.id, 'N280');
    const ca: [string, number | null, string | null, number | null, number | null][] = [['vi_pham', null, null, null, null], ['tinh_hinh', null, null, null, 9e8], ['chuyen_lop', null, null, 9e8, null],
      ['sos', phoiHop('talk_family'), 'talk_family', null, null], ['test', phoiHop('bao_ph_tvv'), 'bao_ph_tvv', null, null], ['test', phoiHop('bao_ph_tvv'), 'bao_ph_tvv', 9e8, null],
      ['meeting', phoiHop('cx_meeting_family'), 'cx_meeting_family', null, null], ['meeting', 9e8, null, null, null]];
    for (const [loai, ph, k, l, th] of ca) {
      conn.prepare('UPDATE viec_bao_ph SET phoi_hop_id = ?, lenh_chuyen_id = ?, tinh_hinh_id = ? WHERE id = ?').run(ph, l, th, id);
      const sql = get(`SELECT ${LOAI_BP_SQL('v')} x FROM viec_bao_ph v WHERE v.id = ?`, id).x;
      assert(sql === loai && loaiBaoPh({ phoiHopId: ph, phKind: k, lenhChuyenId: l, tinhHinhId: th }) === loai, `${loai}: SQL ${sql}`);
    }
    for (const [ten, sql] of Object.entries(TRIGGER_BAO_PH_EM)) assert(gon(SCHEMA).includes(gon(sql)), `schema.sql lệch ${ten}`);
  }));

  check('E4 · F1: đổi người một việc SOS → việc SOS kia, Vi phạm và Tình hình không đổi (N572); Hoàn tác đúng việc đó', thu(() => {
    const { a, b, c } = dung();
    const s1 = chenNguon(a.student_id, { ph: phoiHop('talk_family') }), s2 = chenNguon(a.student_id, { ph: phoiHop('talk_family') });
    const p = t.P.admin;
    const giu = nguoiGiuBaoPh(a.student_id, a.nguoi_luat)[0];
    const cn = get('SELECT COALESCE((SELECT c.branch_id FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE e.student_id = s.id AND e.status = \'active\' LIMIT 1), 0) cn FROM students s WHERE s.id = ?', a.student_id).cn;
    const nguoi = all(`SELECT DISTINCT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users x ON x.id = ur.user_id WHERE r.key IN ('consultant', 'manager', 'lead_consultant')
      AND ur.status = 'active' AND x.status = 'active' AND x.deleted_at IS NULL AND ur.branch_id = ? AND ur.user_id != ? ORDER BY ur.user_id`, cn, giu).map((x) => x.u as number);
    assert(nguoi.length >= 1, 'seed: cần một người nhận khác ở chi nhánh');
    doiPhuTrach(p, 'bao_ph', s1, { userId: nguoi[0], phuTrachCu: null });
    assert(pt(s1) === nguoi[0] && pt(s2) === null, `việc cùng loại giữ nguyên: ${pt(s1)} ${pt(s2)}`);
    assert(pt(a.id) === null && pt(b) === null && pt(c) === null, `loại khác giữ nguyên: ${pt(a.id)} ${pt(b)} ${pt(c)}`);
    hoanTacGiao(p, 'bao_ph', s1);
    assert(pt(s1) === null && pt(s2) === null, `Hoàn tác: ${pt(s1)} ${pt(s2)}`);
  }));

  check('E5: việc mới / đổi loại chép người giữ của việc mở cũ nhất CÙNG loại, không lấy của loại khác; việc mở lại giữ người của chính nó (N572)', thu(() => {
    const { a, b, c, tvv } = dung();
    const [u, w] = all(`SELECT id FROM users WHERE status = 'active' AND id != ? ORDER BY id LIMIT 2`, tvv.userId).map((x) => x.id as number);
    const giao = (id: number, x: number) => conn.prepare('UPDATE viec_bao_ph SET phu_trach_id = ?, giao_boi = ?, giao_luc = ? WHERE id = ?').run(x, x, '2099-01-01T00:00:00Z', id);
    giao(a.id, u); giao(c, w);
    assert(pt(b) === null && pt(c) === w, `từng việc: ${pt(b)} ${pt(c)}`);
    const th = () => tinhHinh(a.student_id, tvv.userId);
    const c2 = chenNguon(a.student_id, { th: th() }), s = chenNguon(a.student_id, { ph: phoiHop('talk_family') });
    assert(pt(c2) === w && pt(s) === null, `mới: cùng loại chép, loại chưa có việc thì theo luật: ${pt(c2)} ${pt(s)}`);
    const datTt = (id: number, x: string) => conn.prepare('UPDATE viec_bao_ph SET trang_thai = ? WHERE id = ?').run(x, id);
    datTt(c2, 'bo'); giao(c, u); giao(a.id, w); datTt(c2, 'mo');
    assert(pt(c2) === w && pt(c) === u && pt(a.id) === w, `mở lại giữ người của chính nó: ${pt(c2)} ${pt(a.id)}`);
    /* Chuyển lớp nhập Kết quả Final → thành loại Test: theo người giữ việc Test đang mở, Chuyển lớp khác không bị kéo theo. */
    const test = chenNguon(a.student_id, { ph: phoiHop('bao_ph_tvv') }), cl = chenNguon(a.student_id, { lenh: 9e8 }), cl2 = chenNguon(a.student_id, { lenh: 9e8 + 1 });
    giao(test, u); giao(cl, w); giao(cl2, w);
    datNguon(cl, 'phoi_hop_id', phoiHop('bao_ph_tvv'));
    assert(pt(cl) === u && pt(test) === u && pt(cl2) === w, `đổi loại: ${pt(cl)} ${pt(test)} ${pt(cl2)}`);
    datNguon(cl, 'phoi_hop_id', null);
    assert(pt(cl) === w && pt(test) === u, `tách ra: ${pt(cl)} ${pt(test)}`);
  }));

  /* ---- PTA rà PR-75: panel Meeting (form Ngày · Nội dung, ô Hoàn thành riêng) ---- */
  const { ghiKetQuaBaoPh } = await import('../yThuc/baoPhTvv.ts');
  const haiMeeting = () => {
    const e = emMot();
    return { e, tvv: loadPrincipal(nguoiGiuBaoPh(e.id, null)[0]), m1: chenNguon(e.id, { ph: phoiHop('cx_meeting_family') }), m2: chenNguon(e.id, { ph: phoiHop('cx_meeting_student') }) };
  };
  const lan = (id: number) => all('SELECT ngay, ghi_chu c FROM viec_bao_ph_lan WHERE viec_id = ? ORDER BY id', id);
  const BAO = { ketQua: 'da_bao', ghiChu: 'PH và GĐCN đã họp, PH đồng ý học bù' };

  check('Meeting 2 việc của một HV: ghi, Hoàn thành, Hoàn tác từng việc · gửi hai việc một lần → 400, không việc nào đổi (N572)', thu(() => {
    const { tvv, m1, m2 } = haiMeeting();
    assert(/Chọn một việc/.test(bi(() => ghiKetQuaBaoPh(tvv, { viecIds: [m1, m2], ...BAO }))) && tt(m1) === 'mo' && tt(m2) === 'mo' && !lan(m1).length, 'hai việc một lần → chặn');
    ghiKetQuaBaoPh(tvv, { viecIds: [m2], ...BAO });
    assert(tt(m1) === 'mo' && tt(m2) === 'xong' && !lan(m1).length, 'chỉ việc được ghi');
    hoanThanhViec(tvv, 'bao_ph', m2, { xong: false, nhanh: true });
    assert(tt(m1) === 'mo' && tt(m2) === 'mo' && !lan(m1).length, 'Hoàn tác không đụng việc kia');
  }));

  check('K8: Meeting đã xong sửa Ngày / Nội dung → việc VẪN xong, đọc lại ra bản sửa', thu(() => {
    const { tvv, m1 } = haiMeeting();
    ghiKetQuaBaoPh(tvv, { viecIds: [m1], ...BAO });
    ghiKetQuaBaoPh(tvv, { viecIds: [m1], ...BAO, ghiChu: 'PH và GĐCN đã họp, PH xin đổi lịch học bù' });
    const v = xemViecBaoPh(tvv, m1);
    assert(v.trangThai === 'xong' && v.coTheGhi && /đổi lịch/.test(v.lan.at(-1)!.ghiChu ?? ''), `sau sửa: ${v.trangThai} ${v.lan.at(-1)?.ghiChu}`);
  }));

  /* PR-C (N293): form riêng của panel TVV đã bỏ — Kết quả, Hoàn thành, Mở lại, nháp do khuôn chung giữ (`kiem-khuon-panel.mjs`). */
  check('Panel Trao đổi với PH (web): khuôn chung · lỗi tải có Thử lại · không vẽ thân khi chưa có khối', () => {
    const s = fs.readFileSync('web/src/modules/congViec/PanelBaoPhTvv.tsx', 'utf8');
    for (const [ten, r] of Object.entries({
      'khuôn chung': /<ThanViec gv=/, 'lỗi tải khối giao việc': /gv\.error \? \{ e: gv\.error, lai: gv\.reload \}/, 'nút Thử lại': /<ErrorState [^>]*onRetry=\{loi\.lai\}/,
      'không thân khi chưa có khối': /if \(loi \|\| !v \|\| !gv\.g\) return/,
    })) assert(r.test(s), `PanelBaoPhTvv: ${ten}`);
  });

  check('A4 · I1: migrate từ DB đang có trigger bản cũ → thay đúng 2, không đổi người giữ việc đang mở · chạy lại không đổi gì, không ghi nhật ký', thu(() => {
    const { a, b, c, tvv } = dung();
    const u = get(`SELECT id FROM users WHERE status = 'active' AND id != ? ORDER BY id LIMIT 1`, tvv.userId).id;
    for (const ten of Object.keys(TRIGGER_BAO_PH_EM)) conn.exec(`DROP TRIGGER ${ten}; CREATE TRIGGER ${ten} AFTER UPDATE OF nhan ON viec_bao_ph WHEN 0 BEGIN SELECT 1; END`);
    conn.prepare('UPDATE viec_bao_ph SET phu_trach_id = ? WHERE id IN (?, ?)').run(u, a.id, b);   // Vi phạm của u, Tình hình theo luật
    const anh = () => JSON.stringify(all('SELECT id, trang_thai, phu_trach_id, giao_boi, giao_luc, nguoi_luat FROM viec_bao_ph ORDER BY id'));
    const truoc = anh(), n1: string[] = [], n2: string[] = [];
    migratePrN223(conn, n1);
    const cua = () => JSON.stringify(all(`SELECT name, sql FROM sqlite_master WHERE type = 'trigger' ORDER BY name`));
    const giua = cua();
    assert(n1.length === 1 && /tạo 2 trigger/.test(n1[0]) && anh() === truoc, `lần một: ${n1.join(' | ')}`);
    assert(Object.entries(TRIGGER_BAO_PH_EM).every(([ten, sql]) => gon(get(`SELECT sql FROM sqlite_master WHERE name = ?`, ten).sql) === gon(sql)), 'đúng bản mới');
    migratePrN223(conn, n2);
    assert(n2.length === 0 && cua() === giua && anh() === truoc && pt(c) === null, `lần hai: ${n2.join(' | ')}`);
  }));
}
