/**
 * PR-F (N280 ④.3, N289, N295): GVCN Lưu và xử lý · ghi nhận + nhắc nhở vào lần xử lý · bỏ ô Ngày / Người · Tuyến đúng bậc · link cũ `yt-xong:{HV}:{ngày}`.
 * Kế hoạch `docs/superpowers/specs/2026-12-19-tuyen-vi-pham/ke-hoach-pr-f.md`. Mọi ca ghi chạy trong giao dịch cuộn lại.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { emailThu } from '../seed/emailThu.ts';

const REPO = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), '..');

export async function runPrFTests(t: { check: any; checkAsync: any; assert: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string; classId: (c: string) => number }) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays, classId } = t;
  const intake: any = await import('../classes/intake.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const board: any = await import('../yThuc/board.ts');
  const bp: any = await import('../yThuc/baoPhTvv.ts');
  const { moViecTheoKhoa } = await import('../worklist/moViec.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const { createApp } = await import('../app.ts') as any;
  const { xoaNho } = await import('../platform/nguCanhRequest.ts') as any;
  const gv: any = await import('../worklist/giaoViec.ts');
  const { hopChoDuyet } = await import('../duyet/yeuCau.ts') as any;
  console.log('\nPR-F · Lưu và xử lý · ghi nhận, nhắc nhở vào lần xử lý');
  const doc = (f: string) => fs.readFileSync(path.join(REPO, f), 'utf8').replace(/\r/g, '');
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const ma = (fn: () => unknown): number => { try { xoaNho(); fn(); return 200; } catch (e: any) { if (e?.status) return e.status; throw e; } finally { xoaNho(); } };
  const gvcn = P.coreTeacher, gvbm = P.subjectTeacher, lop = classId('MB FT 101');
  let seq = 0;
  const em = (): number => {
    const ten = `PRF HV ${++seq}`;
    intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `prf-${seq}` } as any);
    const sid = one('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    boLichTuTao(conn, one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", sid).id);
    xoaNho();
    return sid;
  };
  const ghi = (sid: number, x: { chiNhac?: boolean; lui?: number; key?: string; p?: any } = {}): number => {
    xoaNho();
    const id = viol.recordViolation(x.p ?? gvbm, { studentId: sid, category: 'homework', ten: `PRF ${x.chiNhac ? 'nhắc' : 'lỗi'}`, occurredOn: addDays(TODAY, -(x.lui ?? 1)), chiNhac: x.chiNhac, idempotencyKey: x.key }).violation.id as number;
    xoaNho();
    return id;
  };
  const xem = (sid: number) => { xoaNho(); const d = xu.yThucHocVien(gvcn, sid); xoaNho(); return d; };
  const dong = (sid: number, vid: number) => xem(sid).dongThoiGian.find((x: any) => x.loai === 'vi-pham' && x.id === vid);
  const xuLy = (sid: number, ids: number[], v: object = {}, p = gvcn) => { xoaNho(); const r = xu.xacNhanXuLy(p, sid, { violationIds: ids, note: 'HV đã cam kết làm bài', ...v }); xoaNho(); return r; };

  await checkAsync('PRF-1 · quyền: `GET /violations/similar` trả `laGvcn` đúng GVCN của em; GV bộ môn, Head, QT không → không có nút Lưu và xử lý', async () => {
    const sid = one("SELECT e.student_id AS s FROM enrollments e JOIN students x ON x.id = e.student_id WHERE e.class_id = ? AND e.status = 'active' AND x.status = 'active' ORDER BY e.student_id LIMIT 1", lop).s as number;
    const may = createApp().listen(0);
    try {
      const goc = `http://127.0.0.1:${(may.address() as any).port}/api`;
      for (const [ten, p, dung] of [['GVCN', gvcn, true], ['GVBM', gvbm, false], ['Head', P.mbManager, false], ['QT', P.admin, false]] as const) {
        const s = await fetch(`${goc}/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: p.userId }) });
        const r = await fetch(`${goc}/violations/similar?studentId=${sid}&category=homework`, { headers: { cookie: (s.headers.get('set-cookie') ?? '').split(';')[0] } });
        const j = await r.json() as any;
        assert(r.status === 200 && j.laGvcn === dung, `${ten}: ${r.status} ${j.laGvcn}`);
      }
    } finally { may.close(); }
    const f = doc('web/src/modules/yThuc/RecordViolationPanel.tsx');
    assert(f.includes('const coXuLy = !!onXuLy && !cycleId && !editing && hocVien.length === 1 && !!similar.data?.laGvcn;'), 'nút chỉ khi 1 HV · ghi mới · GVCN · không ở lộ trình cũ (N363)');
  });

  check('PRF-2 · không gửi ngày / người → ngày lưu, người lưu; gửi ngày như form cũ vẫn nhận, ngày sai vẫn chặn; gửi lại cùng khoá không tạo lần hai', thu(() => {
    const sid = em(), a = ghi(sid);
    const r = xuLy(sid, [a], { idempotencyKey: 'prf-2' });
    const m = one('SELECT performed_on, performed_by, created_by, note FROM discipline_measures WHERE id = ?', r.id);
    assert(m.performed_on === TODAY && m.performed_by === gvcn.userId && m.created_by === gvcn.userId && m.note === 'HV đã cam kết làm bài', JSON.stringify(m));
    assert(xuLy(sid, [a], { idempotencyKey: 'prf-2' }).id === r.id && one("SELECT COUNT(*) n FROM discipline_measures WHERE student_id = ? AND status <> 'nhap'", sid).n === 1, 'bấm hai lần → một lần xử lý');
    const s2 = em(), b = ghi(s2, { lui: 3 });
    assert(ma(() => xuLy(s2, [b], { performedOn: addDays(TODAY, 3) })) === 400, 'ngày tương lai vẫn chặn');
    assert(one('SELECT performed_on AS x FROM discipline_measures WHERE id = ?', xuLy(s2, [b], { performedOn: addDays(TODAY, -1) }).id).x === addDays(TODAY, -1), 'form cũ gửi ngày vẫn nhận');
    assert(ma(() => xuLy(em(), [a], {}, P.cpManager)) === 403, 'Head chi nhánh khác: chặn');
  }));

  check('PRF-3 · ghi vi phạm gửi lại cùng khoá → một vi phạm (bấm Lưu và xử lý hai lần)', thu(() => {
    const sid = em();
    assert(ghi(sid, { key: 'prf-3', p: gvcn }) === ghi(sid, { key: 'prf-3', p: gvcn }), 'cùng khoá → cùng vi phạm');
    assert(one('SELECT COUNT(*) n FROM violations WHERE student_id = ?', sid).n === 1, 'một dòng');
  }));

  check('PRF-4 · nhắc nhở + đã ghi nhận vào lần xử lý: vẫn `chi_nhac`, bậc như chỉ vi phạm mới, không thành bắt buộc; chỉ hiện ở lần; Hoàn tác trả về chỗ cũ', thu(() => {
    const doi = em(), goc = ghi(doi);
    xuLy(doi, [goc]);
    const sid = em(), gn = ghi(sid, { lui: 4 });
    xoaNho(); xu.chiGhiNhan(gvcn, sid); xoaNho();
    const nhac = ghi(sid, { chiNhac: true, lui: 2 }), moi = ghi(sid);
    const truoc = xem(sid);
    assert(dong(sid, gn)?.dangCho && dong(sid, gn).trangThai === 'da_ghi_nhan' && !dong(sid, nhac)?.dangCho && dong(sid, nhac).chiNhac && dong(sid, moi)?.dangCho, 'hai vi phạm ở Vi phạm đang chờ → form tích sẵn; nhắc nhở cũ không có việc → Lịch sử (N479), vẫn thêm tay được');
    assert(truoc.soBatBuoc === 0 && !truoc.viPham.some((v: any) => v.id === nhac), 'nhắc nhở ngoài luật 3 / 2 tuần');
    const r = xuLy(sid, [moi, gn, nhac]);
    assert(r.kind === one('SELECT kind AS k FROM discipline_measures WHERE student_id = ?', doi).k && xem(sid).bac === xem(doi).bac, `bậc không đổi theo số tích: ${r.kind}`);
    assert(one('SELECT chi_nhac AS x FROM violations WHERE id = ?', nhac).x === 1 && one('SELECT COUNT(*) n FROM measure_violations WHERE measure_id = ?', r.id).n === 3, 'vẫn là nhắc nhở, nằm trong lần');
    for (const id of [gn, nhac, moi]) assert(!dong(sid, id).dangCho && dong(sid, id).trangThai === 'da_xu_ly', `#${id}: chỉ ở dòng của lần, không ở Chờ / Lịch sử`);
    assert(ma(() => xuLy(sid, [nhac, ghi(sid)])) === 400, 'nhắc nhở đã vào lần còn hiệu lực: không vào lần nữa');
    const s3 = em(), n3 = ghi(s3, { chiNhac: true }), v3 = ghi(s3);
    const r3 = xuLy(s3, [v3, n3]);
    xoaNho(); xu.hoanTacXuLy(gvcn, r3.id); xoaNho();
    assert(!dong(s3, n3)?.dangCho && dong(s3, n3).trangThai === 'da_ghi_nhan' && dong(s3, v3)?.dangCho && dong(s3, v3).trangThai !== 'da_xu_ly' && xem(s3).bac === 0, 'Hoàn tác: vi phạm về Vi phạm đang chờ, nhắc nhở về Lịch sử, bậc về cũ');
  }));

  check('PRF-5 · chặn: chỉ nhắc nhở · nhắc nhở của HV khác · nhắc nhở đã rút; sửa lần không được chỉ còn nhắc nhở', thu(() => {
    const sid = em(), n = ghi(sid, { chiNhac: true }), v = ghi(sid), khac = ghi(em(), { chiNhac: true });
    assert(ma(() => xuLy(sid, [n])) === 400, 'chỉ nhắc nhở');
    assert(ma(() => xuLy(sid, [v, khac])) === 400, 'nhắc nhở HV khác');
    const rut = ghi(sid, { chiNhac: true });
    conn.prepare('UPDATE violations SET rut_luc = ? WHERE id = ?').run(new Date().toISOString(), rut);
    assert(ma(() => xuLy(sid, [v, rut])) === 400, 'nhắc nhở đã rút');
    const r = xuLy(sid, [v, n]);
    assert(ma(() => xu.suaViPhamXuLy(gvcn, r.id, { violationIds: [n] })) === 400, 'lần chỉ còn nhắc nhở');
  }));

  check('PRF-6 · Hoàn tác "Lưu và xử lý" (xoá vi phạm vừa ghi): vi phạm rời form; hồ sơ lớp cùng cờ `dangCho`', thu(() => {
    const sid = em(), gn = ghi(sid, { lui: 3 });
    xoaNho(); xu.chiGhiNhan(gvcn, sid); xoaNho();
    const v = ghi(sid, { p: gvcn });
    assert(xem(sid).viPham.some((x: any) => x.id === v), 'có trong form');
    const b = board.bangYThucLop(gvcn, lop).dongThoiGian.find((x: any) => x.loai === 'vi-pham' && x.id === gn); xoaNho();
    assert(b?.dangCho && b.trangThai === 'da_ghi_nhan', 'hồ sơ lớp: dòng Đã ghi nhận còn chờ → nút Xử lý');
    viol.deleteViolation(gvcn, v); xoaNho();
    const sau = xem(sid);
    assert(!sau.viPham.some((x: any) => x.id === v) && !sau.dongThoiGian.some((x: any) => x.id === v && x.loai === 'vi-pham') && dong(sid, gn)?.dangCho, 'vi phạm vừa ghi rời form, ghi nhận cũ còn');
  }));

  check('PRF-7 · link cũ `yt-xong:{HV}:{ngày}`: người xem được HV mở được (không chỉ người làm), chi nhánh khác 403, ngày không có việc 404', thu(() => {
    const sid = em(), a = ghi(sid), r = xuLy(sid, [a]);
    const ngay = one('SELECT phan_hoi_ngay AS x FROM violations WHERE id = ?', a).x as string;
    assert(/^\d{4}-\d\d-\d\d$/.test(ngay ?? ''), `ngày phản hồi: ${ngay}`);
    for (const [ten, p] of [['GVCN', gvcn], ['Head', P.mbManager], ['QT', P.admin]] as const) {
      xoaNho(); const d: any = moViecTheoKhoa(p, `yt-xong:${sid}:${ngay}`); xoaNho();
      assert(d.lanXuLy === r.id && d.studentId === sid && d.xong === ngay, `${ten}: ${JSON.stringify(d).slice(0, 160)}`);
    }
    conn.prepare('INSERT OR REPLACE INTO viec_xong_nguoi (khoa, nguoi, xong) VALUES (?, ?, ?)').run(`yt-xong:${sid}:${ngay}`, gvcn.userId, ngay);
    xoaNho(); const toi: any = moViecTheoKhoa(gvcn, `yt-xong:${sid}:${ngay}`), qt: any = moViecTheoKhoa(P.admin, `yt-xong:${sid}:${ngay}`); xoaNho();
    assert(toi.mine !== false && qt.mine === false && qt.nguoiXong === gvcn.fullName && qt.owner === gvcn.fullName, 'dòng "Hoàn thành": đúng ngày, đúng người làm');
    assert([403, 404].includes(ma(() => moViecTheoKhoa(P.cpManager, `yt-xong:${sid}:${ngay}`))), 'Head chi nhánh khác: chặn');
    assert(ma(() => moViecTheoKhoa(gvcn, `yt-xong:${sid}:2020-01-01`)) === 404, 'ngày không có việc');
  }));

  check('PRF-9 · N451: GVCN tự lưu → ở "Vi phạm đang chờ" 15 ngày từ ngày GHI dù buổi đã 40 ngày; vào lần xử lý → theo lần, báo PH xong → Lịch sử', thu(() => {
    const sid = em(), v = ghi(sid, { p: gvcn }), n = ghi(sid, { chiNhac: true });
    const dat = (ngayGhi: string) => { conn.prepare('UPDATE violations SET reported_on = ?, occurred_on = ? WHERE id IN (?, ?)').run(ngayGhi, addDays(TODAY, -40), v, n); xoaNho(); };
    dat(addDays(TODAY, -16));
    for (const id of [v, n]) assert(dong(sid, id).trangThai === 'da_ghi_nhan' && !dong(sid, id).dangCho, 'ghi quá 15 ngày → Lịch sử');
    dat(addDays(TODAY, -15));
    for (const id of [v, n]) assert(dong(sid, id).trangThai === 'da_ghi_nhan' && !!dong(sid, id).dangCho === (id === v), 'ghi 15 ngày: vi phạm vẫn đang chờ, nhắc nhở cũ không có việc → Lịch sử (N479)');
    const lopThay = board.bangYThucLop(gvcn, lop).dongThoiGian.find((x: any) => x.loai === 'vi-pham' && x.id === v); xoaNho();
    assert(lopThay?.dangCho, 'hồ sơ lớp cùng cờ');
    const r = xuLy(sid, [v, n]), lan = () => xem(sid).dongThoiGian.find((x: any) => x.loai === 'xu-ly' && x.id === r.id);
    assert(!dong(sid, v)?.dangCho && !dong(sid, n)?.dangCho && lan().dangCho, 'đưa vào lần xử lý → chỉ ở dòng của lần');
    conn.prepare("UPDATE viec_bao_ph SET trang_thai = 'xong' WHERE measure_id = ?").run(r.id); xoaNho();
    assert(!lan().dangCho && !dong(sid, v)?.dangCho, 'TVV đã báo PH → Lịch sử');
  }));

  check('PRF-N450 · N451: vi phạm quá cũ ở Lịch sử → có nhãn, không vào hàng chờ, vẫn xử lý được; lần xử lý và việc của TVV giữ nhãn, không tự hiện thêm theo thời gian', thu(() => {
    const sid = em(), cu = ghi(sid, { p: gvcn }), moi = ghi(sid, { p: gvcn });
    const dat = (id: number, n: number) => { conn.prepare('UPDATE violations SET reported_on = ?, occurred_on = ? WHERE id = ?').run(addDays(TODAY, -n), addDays(TODAY, -n), id); xoaNho(); };
    dat(cu, 20); dat(moi, 10);
    const vp = (id: number) => xem(sid).viPham.find((x: any) => x.id === id);
    assert(dong(sid, cu).trangThai === 'da_ghi_nhan' && !dong(sid, cu).dangCho && vp(cu).quaCu, 'cũ: Lịch sử, có nhãn');
    assert(dong(sid, moi).dangCho && !vp(moi).quaCu, 'mới: hàng chờ, không nhãn');
    const r = xuLy(sid, [cu, moi]); xoaNho();
    const lan: any = xem(sid).dongThoiGian.find((x: any) => x.loai === 'xu-ly' && x.id === r.id);
    assert(lan?.viPhamIds.includes(cu) && dong(sid, cu)?.trangThai !== 'da_ghi_nhan', 'vào lần xử lý mới');
    dat(moi, 15);   // cận dưới: 15 ngày lúc xử lý → không nhãn
    const vaoLan = (n: number) => { conn.prepare('UPDATE measure_violations SET added_at = ? WHERE measure_id = ?').run(`${addDays(TODAY, -n)}T03:00:00.000Z`, r.id); xoaNho(); };   // giờ máy ≠ ngày thử
    vaoLan(0);
    const nhan = (ds: any[]) => ds.filter((x) => x.quaCu).map((x) => x.id).join();
    assert(nhan(xu.xemXuLy(gvcn, r.id).viPham) === String(cu) && nhan(bp.viPhamXuLy(r.id)) === String(cu) && nhan(bp.viPhamXuLy(null, [cu, moi])) === String(cu), 'panel lần và việc TVV: chỉ vi phạm cũ có nhãn');
    vaoLan(15);
    assert(!nhan(bp.viPhamXuLy(r.id)), 'nhãn đếm tới lúc đưa vào lần, không đếm tới hôm nay');
  }));

  check('PRF-10 · bấm thử đợt 1: GVCN tự ghi sau khi xử lý → việc đã xong vẫn giữ chữ của lần; "Chỉ ghi nhận" ở form → sang đợt mới; thẻ Chờ duyệt đếm vi phạm đang ở trong lần', thu(() => {
    const sid = em(), r = xuLy(sid, [ghi(sid)]);
    conn.prepare("UPDATE discipline_measures SET created_at = '2026-01-01T00:00:00.000Z' WHERE id = ?").run(r.id);
    const sau = ghi(sid, { p: gvcn });
    assert(one('SELECT ghi_nhan_luc = created_at AS b FROM violations WHERE id = ?', sau).b === 1 && xu.lanCuaViecXong(sid)?.id === r.id, 'tự ghi không khép đợt mới');
    xoaNho(); assert(gv.xemGiaoViec(gvcn, 'xu_ly', sid).moTa?.noiDung === 'HV đã cam kết làm bài', 'việc xong: chữ GVCN của lần');
    const tr = em(); xuLy(tr, [ghi(tr)], { note: '' });
    assert(/^\*\*RP 1\.1\*\* · 1 vi phạm · \d\d\/\d\d\/\d\d$/m.test(gv.xemGiaoViec(gvcn, 'xu_ly', tr).moTaTuDong ?? ''), 'để trống Mô tả cho TVV → việc xong vẫn có câu lập sẵn (N251, một dòng N313)');
    conn.prepare("UPDATE violations SET ghi_nhan_luc = '2099-01-01T00:00:00.000Z' WHERE id = ?").run(sau);
    assert(xu.lanCuaViecXong(sid) === null, 'ghi nhận ở form = đợt sau');
    const e2 = em(), a = ghi(e2), dx = xu.deXuat(gvcn, e2, { kind: 'wl_3', violationIds: [a], note: 'Vi phạm nặng, đề nghị Head duyệt' }); xoaNho();
    conn.prepare("INSERT INTO attachments (owner_type, owner_id, kind, display_name, url, uploaded_by, created_at) VALUES ('discipline_measure', ?, 'link', 'bc', 'https://example.com/bc', ?, '2026-01-01')").run(dx.id, gvcn.userId);
    xu.guiDeXuat(gvcn, dx.id); xoaNho();
    const the = () => { xoaNho(); return hopChoDuyet(P.mbManager).the.find((x: any) => x.hocVienId === e2 && x.loai === 'y_thuc'); };
    assert(/^1 vi phạm/.test(the().phu), `lúc gửi: ${JSON.stringify(the())}`);
    conn.prepare('INSERT INTO measure_violations (measure_id, violation_id, added_by, added_at) VALUES (?,?,?,?)').run(dx.id, ghi(e2), gvcn.userId, '2026-01-01');
    assert(/^2 vi phạm/.test(the().phu), 'gộp thêm một vi phạm → thẻ ghi 2');
  }));

  check('PRF-8 · web: form Xử lý tích sẵn (chờ quyết + ghi nhận + nhắc nhở), không ô Ngày / Người, "Mô tả cho TVV", Tuyến ghi bậc đang chọn; nút Xử lý ở dòng Đã ghi nhận', () => {
    const x = doc('web/src/modules/yThuc/XacNhanXuLyPanel.tsx');
    assert(x.includes('setChon(new Set(tichSan([...con.filter(laCho), ...ghiNhac(d),') && x.includes("ten={ghiCho.some((v) => v.chiNhac) ? t('Đã ghi nhận, nhắc nhở') : t('Đã ghi nhận')}"), 'tích sẵn cả cụm, tối đa 8 (N384)');
    assert(!/ngayTh\b|ChonNguoi|ONgay|performedOn|Ghi chú xử lý/.test(x) && x.includes("t('Mô tả cho TVV')"), 'bỏ Ngày / Người, nhãn Mô tả cho TVV');
    assert(/const tuyenVe = [^\n]*khongNangBac\(tuyenPanel, TEN_KHONG_NANG\)[^\n]*quaHeadDuyet\([^\n]*d\.qlApThang \? null : soNgayQl, /.test(x), 'Tuyến theo bậc đang chọn, cả khi áp thẳng');
    assert(x.includes('!chiGhi && (') && /const tuyenXl: Tuyen \| null = xl && !d\.tuyen && vpTich\.length/.test(x), 'chỉ còn vi phạm đã ghi nhận: không báo trống, vẫn có Tuyến');
    /* Đợt 40b: luật nút ở `nutLichSu` (shared, phép 40b-6): không quyền hoặc nhắc nhở thì không có nút Xử lý. */
    assert(doc('web/src/modules/yThuc/TangViPham.tsx').includes('nutLichSu(x, conXuLyDuoc([x], x.id), canManage)') && ['StudentYThucSection', 'ClassYThucCard'].every((f) => doc(`web/src/modules/yThuc/${f}.tsx`).includes('canManage={d.canManage}')), 'nút Xử lý theo quyền, không ở nhắc nhở');
    assert(x.includes('daSua={!!moTa.trim() || anh.coAnh}'), 'bấm Thôi rồi Đóng còn chữ → vẫn hỏi (K5)');
    assert(/some\(\(id\) => !con\.has\(id\)\)\) \{ setChon\([^\n]*gv\.reload\(\); \}/.test(x), 'vi phạm bị xoá khi form mở → Mô tả lập sẵn đọc lại');
  });
}
