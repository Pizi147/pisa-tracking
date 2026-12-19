/**
 * N280 ① ② + N279 ① (chủ SP 19/12): Trao đổi với PH chỉ gộp việc CÙNG LOẠI · việc mới tới người giữ một tin chuông.
 * Câu logic [M] (docs/pta/cau-hoi-logic.md): A4 · C3 · D1 · E4 · E5 · F1 · F2 · H1.
 */
import { donViec, duongTinViec } from '../worklist/giaoViec.ts';

export async function runPrN280Tests(t: { check: any; assert: any; conn: any; P: any }) {
  const { check, assert, conn } = t;
  console.log('\nN280 — Trao đổi với PH: chỉ gộp cùng loại · chuông việc mới');
  if (!conn) return;
  const { xemViecBaoPh, nguoiGiuBaoPh, boViecBaoPh, boHoacKhoiPhucLo, chotLeadBaoPh } = await import('../yThuc/baoPhTvv.ts');
  const { guiTinhHinh } = await import('../yThuc/tinhHinh.ts');
  const { hoanThanhViec, suaKhoiChu } = await import('../worklist/hoanThanh.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const { thongBaoCua, tinChuaDoc } = await import('../platform/thongBao.ts');
  const { LOAI_BP_SQL, loaiBaoPh, khoaGopCua } = await import('../../../shared/domain/index.ts') as any;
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

  /** Em có đúng một việc vi phạm đang mở (a) + một nội dung vi phạm nữa, hạn sớm hơn (b) + một việc Tình hình học tập (c). */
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

  check('C3 · D1 · H1: khác loại → HAI dòng; cùng loại → một dòng, hạn sớm nhất · mở việc loại này không kéo nội dung loại kia · dòng nhóm nhiều HV chỉ một loại', thu(() => {
    const { a, b, c, tvv } = dung();
    const ds = cuaEm(tvv, a.student_id);
    assert(ds.length === 2, `hai dòng: ${JSON.stringify(ds.map((x) => [x.key, x.noiDung?.ids]))}`);
    const vp = ds.find((x) => x.loaiBaoPh === 'vi_pham'), th = ds.find((x) => x.loaiBaoPh === 'tinh_hinh');
    assert(vp?.noiDung?.ids.join() === [a.id, b].join() && vp.due === a.som, `cùng loại một dòng, hạn sớm nhất: ${JSON.stringify([vp?.noiDung, vp?.due])}`);
    assert(th?.viecId === c && !th.noiDung, `tình hình riêng: ${JSON.stringify([th?.viecId, th?.noiDung])}`);
    assert(khoaGopCua(vp) !== khoaGopCua(th) && khoaGopCua(vp).endsWith('|lvi_pham'), `khoá nhóm: ${khoaGopCua(vp)} · ${khoaGopCua(th)}`);
    const nd = (id: number) => xemViecBaoPh(tvv, id).noiDung.map((x: any) => x.id).join();
    assert(nd(a.id) === [a.id, b].join() && nd(b) === nd(a.id) && nd(c) === '', `panel: ${nd(a.id)} · ${nd(b)} · "${nd(c)}"`);
  }));

  check('E4 · E5 · F1: Hoàn thành / Bỏ nhiều nội dung chỉ trong cùng loại (khác loại → chặn, không ghi gì) · ô Kết quả cũ đã bỏ mà Hoàn thành vẫn ghi `viec_bao_ph_lan` "da_bao" + Hoàn tác được', thu(() => {
    const { a, b, c, tvv } = dung();
    suaKhoiChu(tvv, 'bao_ph', a.id, { khoi: 'ket_qua', noiDung: 'PH đã nắm, sẽ nhắc HV', noiDungCu: '' });
    assert(/cùng một loại/.test(bi(() => hoanThanhViec(tvv, 'bao_ph', a.id, { xong: true, cung: [b, c] }))) && tt(a.id) === 'mo' && tt(c) === 'mo', 'lẫn loại → chặn');
    assert(/cùng một loại/.test(bi(() => boHoacKhoiPhucLo(tvv, a.id, [c], (x: number) => boViecBaoPh(tvv, x, { lyDo: 'khac' } as any)))) && tt(a.id) === 'mo', 'bỏ lẫn loại → chặn');
    hoanThanhViec(tvv, 'bao_ph', a.id, { xong: true, cung: [b] });
    assert(tt(a.id) === 'xong' && tt(b) === 'xong' && tt(c) === 'mo', `xong trong loại: ${tt(a.id)} ${tt(b)} ${tt(c)}`);
    const lan = all(`SELECT ket_qua, ghi_chu, ghi_boi FROM viec_bao_ph_lan WHERE viec_id IN (?, ?) AND ghi_boi = ?`, a.id, b, tvv.userId);
    assert(lan.length === 2 && lan.every((l) => l.ket_qua === 'da_bao' && l.ghi_chu === 'PH đã nắm, sẽ nhắc HV'), `lần ghi: ${JSON.stringify(lan)}`);
    hoanThanhViec(tvv, 'bao_ph', a.id, { xong: false, cung: [b], nhanh: true });
    assert(tt(a.id) === 'mo' && tt(b) === 'mo' && tt(c) === 'mo', 'Hoàn tác đúng lô');
  }));

  const tin = (u?: number) => all(`SELECT user_id u, title, duong, han, entity_id e FROM notifications WHERE dedup_key LIKE 'bao-ph-moi:%' ${u ? 'AND user_id = ' + u : ''} ORDER BY id`);
  const emMot = () => get(`SELECT s.id, s.full_name ten, s.consultant_user_id tvv FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' JOIN users u ON u.id = s.consultant_user_id AND u.status = 'active'
    WHERE NOT EXISTS (SELECT 1 FROM viec_bao_ph v WHERE v.student_id = s.id AND v.trang_thai = 'mo') ORDER BY s.id LIMIT 1`);

  check('F1 · F2: việc mới → người giữ đúng MỘT tin (tên việc, HV, hạn, link mở việc) · nội dung cùng loại thêm vào việc đang mở → không tin · loại khác → tin riêng · gọi lại → không tin thứ hai', thu(() => {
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
    assert(tin().length === n0 + 1, 'gọi lại / nội dung cộng thêm: không tin');
    chotLeadBaoPh([chen(e.id, 'Tình hình học tập', { th: tinhHinh(e.id, giu) })]);
    assert(tin().length === n0 + 2, 'loại khác: tin riêng');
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

  check('F5: việc đã BỎ (GV rút, thu hồi, Hoàn tác chuyển lớp…) → tin "Việc mới" ẩn khỏi chuông + số chưa đọc; HV còn việc mở cùng loại → vẫn hiện; việc mở lại → tin hiện lại; tin khác không mất', thu(() => {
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
    assert(thay().includes(ta), 'còn việc mở cùng loại → tin vẫn hiện');
    datTt(a2, 'xong');
    assert(!thay().includes(ta), 'việc cùng loại xong → lại ẩn');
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
    assert(m.length === 1 && m[0].u === nguoiGiuBaoPh(e.id, null)[0] && m[0].title.includes('Tình hình học tập'), `tin: ${JSON.stringify(m)}`);
  }));
}
