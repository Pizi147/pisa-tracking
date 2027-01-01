/**
 * PHÉP KIỂM ĐỢT 72 (N571): việc con tự đủ thông tin của việc chính. Tệp GVCN đính ở lần xử lý và tệp của từng vi phạm đi cùng khối đọc (việc một nội dung, thẻ nội dung,
 * họp vi phạm, SOS, tình hình); tệp GVCN đã bỏ không hiện; người được giao tay ngoài phạm vi HV đọc được chữ và mở được đúng tệp đó, không tệp nào khác.
 * Mọi ca ghi chạy trong giao dịch cuộn lại; tệp dùng liên kết (không chạm kho).
 */
import fs from 'node:fs';
import { emailThu } from '../seed/emailThu.ts';
import { viecNhacCu } from './nhacCu.ts';

export async function runPrDot72Tests(t: any) {
  const { checkAsync, assert, conn, P, TODAY, addDays, classId } = t;
  console.log('\nĐợt 72 · Việc con tự đủ mô tả và tệp của việc chính (N571)');
  const intake: any = await import('../classes/intake.ts'), viol: any = await import('../yThuc/violations.ts'), xu: any = await import('../yThuc/xuLy.ts');
  const gv: any = await import('../worklist/giaoViec.ts'), ht: any = await import('../worklist/hoanThanh.ts'), bp: any = await import('../yThuc/baoPhTvv.ts');
  const th: any = await import('../yThuc/tinhHinh.ts'), sc: any = await import('../yThuc/sosCha.ts'), att: any = await import('../platform/attachments.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const { xoaNho, soCauSql, chayTrongRequest } = await import('../platform/nguCanhRequest.ts') as any;
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const thu = (fn: () => void | Promise<void>) => async () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); await fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const doc = <T = any>(fn: () => T): T => { xoaNho(); try { return fn(); } finally { xoaNho(); } };
  const bang = (co: unknown, can: unknown, ten: string) => assert(JSON.stringify(co) === JSON.stringify(can), `${ten}: có ${JSON.stringify(co)}, cần ${JSON.stringify(can)}`);
  const gvcn = P.coreTeacher;
  const TVV = one(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN branches b ON b.id = ur.branch_id
      WHERE r.key = 'consultant' AND ur.status = 'active' AND b.code = 'MB' ORDER BY ur.user_id`).id as number;
  const CN_KHAC = one(`SELECT code FROM branches WHERE code != 'MB' ORDER BY id`).code as string;
  let seq = 0;
  /** TVV chi nhánh khác: không xem được HV. */
  const ngoai = () => {
    seq += 1;
    const id = accounts.createAccount(P.admin, { email: `d72.${seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-dot72', fullName: `Thử D72 ${seq}`, roles: [{ role: 'consultant', branches: [CN_KHAC] }] }).userId as number;
    xoaNho();
    return loadPrincipal(id);
  };
  const em = () => {
    seq += 1;
    const ten = `D72 ${seq} ${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: classId('MB FT 101'), rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `d72-${ten}` });
    const sid = one('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    boLichTuTao(conn, one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", sid).id);
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(TVV, sid);
    xoaNho();
    return sid;
  };
  const vp = (sid: number, ten: string) => doc(() => viol.recordViolation(P.subjectTeacher, { studentId: sid, category: 'homework', ten, occurredOn: addDays(TODAY, -1) }).violation.id as number);
  const lk = (ai: any, loai: string, id: number, ten: string) => doc(() => att.addLink(ai, { ownerType: loai, ownerId: id, url: `https://example.com/${ten}`, displayName: ten }).id as number);
  const CHU = 'Nhắc nhở HV sau giờ học, nhờ TVV báo PH';
  /** Một lần xử lý hai vi phạm: mỗi vi phạm một tệp (tệp thứ hai GVCN bỏ), lần xử lý một tệp riêng. */
  /** Vi phạm ghi sau tự vào lần đang xử lý (N384) → ghi hết vi phạm của mọi lần trước, rồi mới xử lý từng lần. */
  const vpCua = (sid: number, dau: string): [number, number] => [vp(sid, `Thiếu bài ${dau}1`), vp(sid, `Thiếu bài ${dau}2`)];
  const lan = (sid = em(), dau = 'a', [v1, v2] = vpCua(sid, dau)) => {
    const t1 = lk(P.subjectTeacher, 'violation', v1, `${dau}-vp1`), t2 = lk(P.subjectTeacher, 'violation', v2, `${dau}-vp2`);
    const mid = doc(() => xu.xacNhanXuLy(gvcn, sid, { violationIds: [v1, v2], performedOn: TODAY, performerName: null, note: CHU, tepBo: [t2] }).id as number);
    const tr = lk(gvcn, 'discipline_measure', mid, `${dau}-rieng`);
    return { sid, v1, v2, t1, t2, tr, mid, bp: one('SELECT id FROM viec_bao_ph WHERE measure_id = ?', mid).id as number };
  };
  /** Nhiều lần xử lý của một HV, lần i mang đầu chữ thứ i. */
  const nhieuLan = (...dau: string[]) => { const sid = em(); return dau.map((d) => [d, vpCua(sid, d)] as const).map(([d, v]) => lan(sid, d, v)); };
  const khoi = (p: any, loai: string, id: number) => doc(() => gv.xemGiaoViec(p, loai, id));
  const ten = (ds: any[] | undefined) => (ds ?? []).map((x) => x.displayName);
  const tom = (g: { tep?: any[]; viPham?: any[] | null }) => ({ rieng: ten(g.tep), vp: (g.viPham ?? []).map((x: any) => ten(x.tep)) });
  const khoiTom = (g: any) => tom({ tep: g.viecChinh?.tep, viPham: g.viPham });
  const mo = async (p: any, id: number): Promise<number> => { xoaNho(); try { await att.openAttachment(p, id); return 200; } catch (e: any) { return e?.status ?? 500; } finally { xoaNho(); } };
  const giao = (loai: string, id: number, uid: number | null, cu: number | null = null) => doc(() => gv.doiPhuTrach(P.admin, loai, id, { userId: uid, phuTrachCu: cu }));
  const tvv = loadPrincipal(TVV);

  await checkAsync('D72-1 · Việc một nội dung: tệp lần xử lý ở Mô tả việc chính, tệp vi phạm ở đúng dòng; tệp GVCN bỏ không hiện; GVCN thêm / lấy lại thì mở lại thấy', thu(() => {
    const x = lan();
    const g = khoi(tvv, 'bao_ph', x.bp);
    bang(khoiTom(g), { rieng: ['a-rieng'], vp: [['a-vp1'], []] }, 'TVV mở việc');
    bang(g.viPham.map((v: any) => v.soTep), [1, 0], 'số tệp của dòng');
    assert(g.viecChinh.moTa === CHU, 'chữ GVCN còn nguyên');
    lk(gvcn, 'discipline_measure', x.mid, 'a-them');
    doc(() => xu.suaTepBo(gvcn, x.mid, { tepBo: [] }));
    bang(khoiTom(khoi(tvv, 'bao_ph', x.bp)), { rieng: ['a-rieng', 'a-them'], vp: [['a-vp1'], ['a-vp2']] }, 'sau khi GVCN thêm và lấy lại');
  }));

  await checkAsync('D72-2 · Hai việc của một HV (N572): mỗi khung tệp của lần mình, đã báo xong vẫn đủ', thu(() => {
    const [a, b] = nhieuLan('a', 'b');
    const du = (ten: string) => bang([a, b].map((x) => khoiTom(khoi(tvv, 'bao_ph', x.bp))), [{ rieng: ['a-rieng'], vp: [['a-vp1'], []] }, { rieng: ['b-rieng'], vp: [['b-vp1'], []] }], ten);
    du('đang mở');
    for (const x of [a, b]) doc(() => bp.ghiKetQuaBaoPh(tvv, { viecIds: [x.bp], ketQua: 'da_bao', ghiChu: 'Đã báo PH, PH nắm được' }));
    du('đã báo');
  }));

  await checkAsync('D72-3 · Người được giao tay ngoài phạm vi HV: đọc chữ GVCN + vi phạm, mở đúng tệp đang hiện; tệp đã bỏ, lần khác, HV khác, người ngoài, người chỉ theo dõi → 403', thu(async () => {
    const [x, khac] = nhieuLan('a', 'b'), hvKhac = lan(), n = ngoai(), la = ngoai(), td = ngoai();
    assert(await mo(n, x.tr) === 403, 'chưa giao thì không mở được');
    giao('bao_ph', x.bp, n.userId);
    const g = khoi(n, 'bao_ph', x.bp);
    assert(g.viecChinh?.moTa === CHU && g.viecChinh.coTheSua === false, `chữ GVCN: ${JSON.stringify(g.viecChinh)}`);
    bang(khoiTom(g), { rieng: ['a-rieng'], vp: [['a-vp1'], []] }, 'tệp trong khối');
    bang([await mo(n, x.tr), await mo(n, x.t1)], [200, 200], 'mở tệp đang hiện');
    bang([await mo(n, x.t2), await mo(n, khac.tr), await mo(n, khac.t1), await mo(n, hvKhac.tr), await mo(n, hvKhac.t1)], [403, 403, 403, 403, 403], 'tệp bỏ · lần khác · HV khác');
    bang([await mo(la, x.tr), await mo(la, x.t1)], [403, 403], 'người ngoài');
    doc(() => gv.themTheoDoi(P.admin, 'bao_ph', x.bp, { userIds: [td.userId] }));
    bang([khoi(td, 'bao_ph', x.bp).viecChinh, await mo(td, x.tr)], [null, 403], 'người ngoài chỉ theo dõi: như trước, không đọc thêm');
    /* Đổi người giữa chừng: người cũ thôi đọc, người mới đọc được. */
    giao('bao_ph', x.bp, la.userId, n.userId);
    bang([await mo(n, x.tr), await mo(la, x.tr)], [403, 200], 'đổi người phụ trách');
  }));

  await checkAsync('D72-4 · Việc đã xong, lần xử lý thu hồi: tệp còn như chữ; việc bổ sung: chỉ vi phạm thêm; nhắc nhở cũ: dòng vi phạm kèm tệp', thu(() => {
    const x = lan();
    doc(() => ht.suaKhoiChu(tvv, 'bao_ph', x.bp, { khoi: 'ket_qua', noiDung: 'Đã báo PH, PH nắm được', noiDungCu: null }));
    doc(() => ht.hoanThanhViec(tvv, 'bao_ph', x.bp, { xong: true }));
    const g = khoi(tvv, 'bao_ph', x.bp);
    bang([g.mo, khoiTom(g)], [false, { rieng: ['a-rieng'], vp: [['a-vp1'], []] }], 'đã xong');
    doc(() => xu.thuHoiXuLy(P.mbManager, x.mid, { lyDo: 'Ghi nhầm' }));
    const h = khoi(tvv, 'bao_ph', x.bp);
    bang([h.viecChinh?.moTa, ten(h.viecChinh?.tep)], [CHU, ['a-rieng']], 'đã thu hồi');
    const y = lan();
    conn.prepare('UPDATE viec_bao_ph SET measure_id = NULL, bao_lai_cua = ?, vi_pham_them = ? WHERE id = ?').run(y.mid, JSON.stringify([y.v1]), y.bp);
    bang(khoiTom(khoi(tvv, 'bao_ph', y.bp)), { rieng: ['a-rieng'], vp: [['a-vp1']] }, 'việc bổ sung');
    const sid = em(), v = vp(sid, 'Nhắc nhở cũ'); lk(P.subjectTeacher, 'violation', v, 'nhac');
    const [nn] = viecNhacCu(sid, [v], TODAY);
    bang(khoiTom(khoi(tvv, 'bao_ph', nn)), { rieng: [], vp: [['nhac']] }, 'nhắc nhở cũ');
  }));

  await checkAsync('D72-5 · Kết quả họp vi phạm có tệp như việc TVV; N606: Xếp lịch họp chỉ thấy chữ GVCN ghi, chỉ đọc, không vi phạm, không tệp, không bậc; GVCN chưa ghi thì không có mục; việc con SOS có ảnh Mô tả việc chính; tình hình GVCN gửi có chữ', thu(async () => {
    const sid = em(), v = vp(sid, 'Thiếu bài h'), n = ngoai();
    doc(() => xu.khaiBac(gvcn, sid, { bac: 3, ghiChu: 'WL1 theo hồ sơ cũ' }));
    const tv = lk(P.subjectTeacher, 'violation', v, 'h-vp');
    const mid = doc(() => xu.xacNhanXuLy(gvcn, sid, { violationIds: [v], performedOn: TODAY, performerName: null, note: CHU }).id as number);
    const tr = lk(gvcn, 'discipline_measure', mid, 'h-rieng');
    const phan = (p: string) => one('SELECT id FROM meeting_phan WHERE xu_ly_id = ? AND phan = ?', mid, p).id as number;
    bang(khoiTom(khoi(P.mbManager, 'meeting', phan('ket_qua'))), { rieng: ['h-rieng'], vp: [['h-vp']] }, 'kết quả họp');
    const xl = khoi(P.admin, 'meeting', phan('xep_lich'));
    const CHI_CHU = { loai: 'xu_ly', id: mid, moTa: CHU, tuDong: false, coTheSua: false, tep: [] };
    bang([xl.viecChinh, xl.viPham], [CHI_CHU, null], 'xếp lịch họp: chỉ chữ GVCN');
    giao('meeting', phan('xep_lich'), n.userId);
    const xn = khoi(n, 'meeting', phan('xep_lich')); bang([xn.viecChinh, xn.viPham], [CHI_CHU, null], 'người giữ phần Xếp lịch');
    let ma = 0; try { doc(() => ht.suaKhoiChu(n, 'meeting', phan('xep_lich'), { khoi: 'mo_ta_chinh', noiDung: 'sửa', noiDungCu: CHU })); } catch (e: any) { ma = e.status; } bang(ma, 403, 'người giữ phần Xếp lịch không sửa được chữ GVCN');
    const note = one('SELECT note FROM discipline_measures WHERE id = ?', mid).note; conn.prepare('UPDATE discipline_measures SET note = NULL WHERE id = ?').run(mid); xoaNho();
    bang(khoi(n, 'meeting', phan('xep_lich')).viecChinh, null, 'GVCN chưa ghi gì'); conn.prepare('UPDATE discipline_measures SET note = ? WHERE id = ?').run(note, mid); xoaNho();
    bang([await mo(n, tr), await mo(n, tv)], [403, 403], 'người giữ phần Xếp lịch không mở được');
    giao('meeting', phan('ket_qua'), n.userId);
    bang([khoi(n, 'meeting', phan('ket_qua')).viecChinh?.moTa, await mo(n, tr), await mo(n, tv)], [CHU, 200, 200], 'người được giao tay phần Kết quả');

    const w = one(`SELECT id, attempt_id AS a FROM sos_coordination_actions WHERE attempt_id IS NOT NULL AND status = 'pending' AND kind LIKE 'gvcn%' ORDER BY id LIMIT 1`);
    assert(w && doc(() => sc.chaCuaLuot([w.a], P.admin).get(w.a)), 'seed có việc con SOS');
    const ts = Number(conn.prepare(`INSERT INTO attachments (owner_type, owner_id, kind, url, display_name, uploaded_by, created_at, khoi) VALUES ('gv_sos', ?, 'link', 'https://example.com/sos', 'sos-anh', ?, ?, 'mo_ta')`)
      .run(w.a, P.admin.userId, new Date().toISOString()).lastInsertRowid);
    bang(ten(khoi(P.admin, 'phoi_hop', w.id).viecChinh.tep), ['sos-anh'], 'việc con SOS');
    const n2 = ngoai();
    bang(await mo(n2, ts), 404, 'người ngoài SOS');
    conn.prepare('UPDATE sos_coordination_actions SET phu_trach_id = ?, giao_boi = ?, giao_luc = ? WHERE id = ?').run(n2.userId, P.admin.userId, new Date().toISOString(), w.id);
    assert(await mo(n2, ts) === 200, 'người được giao tay việc con SOS');

    const s2 = em(), [th1] = doc(() => th.guiTinhHinh(gvcn, { chieu: 'gv_tvv', studentIds: [s2], noiDung: 'HV vắng nhiều, nhờ TVV hỏi PH' })).ids;
    const b2 = one('SELECT id FROM viec_bao_ph WHERE tinh_hinh_id = ?', th1).id;
    bang([khoi(tvv, 'bao_ph', b2).viecChinh.moTa, khoiTom(khoi(tvv, 'bao_ph', b2))], ['HV vắng nhiều, nhờ TVV hỏi PH', { rieng: [], vp: [] }], 'tình hình GVCN gửi: chữ có, bản ghi này không nhận tệp');
  }));

  await checkAsync('D72-6 · Chỉ đọc qua tuyến mà không được đọc nội dung: không tệp; việc chính Xử lý vi phạm không đổi', thu(() => {
    const x = lan();
    const g = doc(() => gv.xemGiaoViecChiDoc(P.mbManager, 'bao_ph', x.bp, { ten: 'x', docNd: false }));
    bang([g.viecChinh.moTa, g.viecChinh.tep, g.viPham], [null, [], null], 'không đọc nội dung');
    assert(khoi(gvcn, 'xu_ly', x.sid).viecChinh === null, 'việc chính không có Mô tả việc chính');
  }));

  const dan = async (p: any, id: number, khoi: string, ten: string) => { xoaNho(); try { return (await att.addFile(p, { ownerType: 'gv_tinh_hinh', ownerId: id, fileName: `${ten}.png`, data: Buffer.from('anh'), khoi })).id as number; } finally { xoaNho(); } };
  const theoDoi = (loai: string, id: number, p: any) => { conn.prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, luc, them_boi) VALUES (?, ?, ?, 'tay', ?, ?)`).run(loai, id, p.userId, new Date().toISOString(), P.admin.userId); xoaNho(); };

  await checkAsync('D72-8 · TVV hỏi tình hình, GVCN trả lời: việc báo PH đọc câu trả lời thì tệp cũng của câu trả lời, không phải ảnh của câu hỏi', thu(async () => {
    const s = em(), n = ngoai(), [hoi] = doc(() => th.guiTinhHinh(tvv, { chieu: 'tvv_gvcn', studentIds: [s], noiDung: 'HV học ở lớp thế nào' })).ids;
    const aHoi = await dan(tvv, hoi, 'mo_ta', 'anh-hoi'), aTl = await dan(gvcn, hoi, 'ket_qua', 'anh-tra-loi');
    doc(() => th.traLoiTinhHinh(gvcn, hoi, { traLoi: 'HV làm bài đủ, nói còn ít' }));
    const b = one('SELECT id FROM viec_bao_ph WHERE tinh_hinh_id = ?', hoi).id;
    bang([khoi(tvv, 'bao_ph', b).viecChinh.moTa, khoiTom(khoi(tvv, 'bao_ph', b)).rieng], ['HV làm bài đủ, nói còn ít', ['anh-tra-loi.png']], 'chiều TVV hỏi');
    giao('bao_ph', b, n.userId);
    bang([await mo(n, aTl), await mo(n, aHoi)], [200, 403], 'người được giao tay mở đúng tệp đang hiện');

  }));

  await checkAsync('D72-9 · Người ngoài phạm vi chỉ theo dõi: tệp nào hiện ở khung thì mở được, không mở được thì không hiện tên; tệp Tình hình học tập mở được (Đợt 76b, N581 câu 11), không gỡ, không thêm', thu(async () => {
    const s = em(), n = ngoai(), [hoi] = doc(() => th.guiTinhHinh(tvv, { chieu: 'tvv_gvcn', studentIds: [s], noiDung: 'HV học ở lớp thế nào' })).ids;
    const a = await dan(gvcn, hoi, 'ket_qua', 'anh-tra-loi');
    doc(() => th.traLoiTinhHinh(gvcn, hoi, { traLoi: 'HV làm bài đủ' }));
    const b = one('SELECT id FROM viec_bao_ph WHERE tinh_hinh_id = ?', hoi).id;
    const x = lan(), sos = one(`SELECT id, attempt_id AS a FROM sos_coordination_actions WHERE attempt_id IS NOT NULL AND status = 'pending' AND kind LIKE 'gvcn%' ORDER BY id LIMIT 1`);
    doc(() => att.addLink(P.admin, { ownerType: 'gv_sos', ownerId: sos.a, url: 'https://example.com/sos9', displayName: 'sos9' }));
    for (const [loai, id] of [['bao_ph', b], ['bao_ph', x.bp], ['phoi_hop', sos.id]] as const) {
      theoDoi(loai, id, n);
      const g = khoi(n, loai, id), tep = [...(g.viecChinh?.tep ?? []), ...(g.viPham ?? []).flatMap((v: any) => v.tep ?? [])];
      const kq: number[] = []; for (const y of tep) kq.push(await mo(n, y.id));
      bang(kq.filter((k) => k !== 200), [], `${loai} ${id}: tên tệp hiện mà không mở được`);
    }
    for (const p of [n, tvv]) bang([await mo(p, a), khoi(p, 'bao_ph', b).viecChinh?.moTa, ten(khoi(p, 'bao_ph', b).viecChinh.tep)], [200, 'HV làm bài đủ', ['anh-tra-loi.png']], 'chữ và tệp');
    const cam = async (fn: () => unknown) => { try { await doc(fn); return 200; } catch (e: any) { return e.status; } };
    bang([await cam(() => att.removeAttachment(n, a)), await cam(() => att.addLink(n, { ownerType: 'gv_tinh_hinh', ownerId: hoi, url: 'https://example.com/them', displayName: 'them' })), await mo(ngoai(), a)], [403, 403, 403], 'người theo dõi không gỡ, không thêm; người lạ không mở');
    conn.prepare(`DELETE FROM viec_theo_doi WHERE loai = 'bao_ph' AND ref_id = ? AND user_id = ?`).run(b, n.userId); xoaNho(); bang(await mo(n, a), 403, 'thôi theo dõi thì thôi mở'); theoDoi('tinh_hinh', hoi, n); bang([await mo(n, a), await cam(() => att.removeAttachment(n, a))], [200, 403], 'theo dõi chính việc Tình hình học tập');
  }));

  await checkAsync('D72-7 · Web: tệp đi cùng khối, vẽ ở Mô tả việc chính và dòng vi phạm; dòng có tệp mở sẵn; không nút gỡ', async () => {
    const f = (p: string) => fs.readFileSync(p, 'utf8');
    const khoiW = f('web/src/modules/congViec/KhoiGiaoViec.tsx'), dong = f('web/src/modules/yThuc/TraLai.tsx');
    assert(/<TepXem tep=\{[^}]*vc\.tep/.test(khoiW) && !/tep: sos \? undefined : \[\]/.test(khoiW), 'Mô tả việc chính');
    assert(/<TepXem tep=\{x\.tep\}/.test(dong) && /moSan && \(!!x\.moTa\.trim\(\) \|\| !!x\.tep\?\.length\)/.test(dong), 'dòng vi phạm');
  });
}
