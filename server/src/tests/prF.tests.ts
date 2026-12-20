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
  const { moViecTheoKhoa } = await import('../worklist/moViec.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const { createApp } = await import('../app.ts') as any;
  const { xoaNho } = await import('../platform/nguCanhRequest.ts') as any;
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
    assert(f.includes('const coXuLy = !!onXuLy && !editing && !chiNhac && hocVien.length === 1 && !!similar.data?.laGvcn;'), 'nút chỉ khi 1 HV · loại Vi phạm · ghi mới · GVCN');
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
    assert(dong(sid, gn)?.dangCho && dong(sid, gn).trangThai === 'da_ghi_nhan' && dong(sid, nhac)?.dangCho && dong(sid, nhac).chiNhac && dong(sid, moi)?.dangCho, 'cả ba còn ở Vi phạm đang chờ → form tích sẵn');
    assert(truoc.soBatBuoc === 0 && !truoc.viPham.some((v: any) => v.id === nhac), 'nhắc nhở ngoài luật 3 / 2 tuần');
    const r = xuLy(sid, [moi, gn, nhac]);
    assert(r.kind === one('SELECT kind AS k FROM discipline_measures WHERE student_id = ?', doi).k && xem(sid).bac === xem(doi).bac, `bậc không đổi theo số tích: ${r.kind}`);
    assert(one('SELECT chi_nhac AS x FROM violations WHERE id = ?', nhac).x === 1 && one('SELECT COUNT(*) n FROM measure_violations WHERE measure_id = ?', r.id).n === 3, 'vẫn là nhắc nhở, nằm trong lần');
    for (const id of [gn, nhac, moi]) assert(!dong(sid, id).dangCho && dong(sid, id).trangThai === 'da_xu_ly', `#${id}: chỉ ở dòng của lần, không ở Chờ / Lịch sử`);
    assert(ma(() => xuLy(sid, [nhac, ghi(sid)])) === 400, 'nhắc nhở đã vào lần còn hiệu lực: không vào lần nữa');
    const s3 = em(), n3 = ghi(s3, { chiNhac: true }), v3 = ghi(s3);
    const r3 = xuLy(s3, [v3, n3]);
    xoaNho(); xu.hoanTacXuLy(gvcn, r3.id); xoaNho();
    assert(dong(s3, n3)?.dangCho && dong(s3, n3).trangThai === 'da_ghi_nhan' && dong(s3, v3)?.dangCho && dong(s3, v3).trangThai !== 'da_xu_ly' && xem(s3).bac === 0, 'Hoàn tác: nhắc nhở + vi phạm về Vi phạm đang chờ, bậc về cũ');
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

  check('PRF-8 · web: form Xử lý tích sẵn (chờ quyết + ghi nhận + nhắc nhở), không ô Ngày / Người, "Mô tả cho TVV", Tuyến ghi bậc đang chọn; nút Xử lý ở dòng Đã ghi nhận', () => {
    const x = doc('web/src/modules/yThuc/XacNhanXuLyPanel.tsx');
    assert(x.includes('setChon(new Set([...con.filter(laCho).map((v) => v.id), ...gn, ...them]));') && x.includes("t('Đã ghi nhận, nhắc nhở')"), 'tích sẵn cả cụm');
    assert(!/ngayTh\b|ChonNguoi|ONgay|performedOn|Ghi chú xử lý/.test(x) && x.includes("t('Mô tả cho TVV')"), 'bỏ Ngày / Người, nhãn Mô tả cho TVV');
    assert(/const tuyenVe = [^\n]*quaHeadDuyet\(tuyenPanel, d\.qlApThang \? null : soNgayQl, /.test(x), 'Tuyến theo bậc đang chọn, cả khi áp thẳng');
    assert(x.includes('!chiGhi && (') && /const tuyenXl: Tuyen \| null = xl && !d\.tuyen && vpTich\.length/.test(x), 'chỉ còn vi phạm đã ghi nhận: không báo trống, vẫn có Tuyến');
    assert(/nut: d\.canManage && !x\.chiNhac/.test(doc('web/src/modules/yThuc/StudentYThucSection.tsx')) && /cuoi: d\.canManage && g\.ghi\.length/.test(doc('web/src/modules/yThuc/ClassYThucCard.tsx')), 'nút Xử lý theo quyền, không ở nhắc nhở');
  });
}
