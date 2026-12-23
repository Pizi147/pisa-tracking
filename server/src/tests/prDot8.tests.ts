/**
 * Đợt 8 (chủ SP 23/12): sửa sau bấm thử Đợt 7 — người từng giữ việc mở lại việc đã giao đi (dòng "Đã giao cho …"), lọc Người phụ trách, lỗi nhỏ.
 * Mỗi ca ghi trong một giao dịch rồi cuộn lại (`thu`).
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot8Tests(t: YThucTestKit) {
  const { check, assert, conn, P } = t as any;
  console.log('\nĐợt 8 · sửa sau bấm thử Đợt 7');
  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const ma = (fn: () => unknown): number => { try { fn(); return 200; } catch (e: any) { if (e?.status) return e.status; throw e; } };
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const mv: any = await import('../worklist/moViec.ts');
  const gd: any = await import('../worklist/ghiDe.ts');
  const td: any = await import('../worklist/theoDoiViec.ts');
  const cham: any = await import('../cham/canCham.ts');
  const att: any = await import('../fasttrack/attempts.ts');
  const bl: any = await import('../worklist/binhLuan.ts');
  const xemViecMod: any = await import('../worklist/xemViec.ts');
  const nn: any = await import('../worklist/nguoiNhan.ts');
  let so = 0;
  const taiKhoan = (ten: string, role: string, cn: string) => loadPrincipal(accounts.createAccount(P.admin, {
    email: `dot8.${ten}.${++so}${accounts.EMAIL_SUFFIX}`, password: `matkhau-dot8-${ten}`, fullName: `DOT8 ${ten.toUpperCase()} ${so}`, roles: [{ role, branches: [cn] }],
  }).userId as number);
  const { readFileSync } = await import('node:fs');
  const { join } = await import('node:path');
  const KHOA_CHAM = /^score:(\d+)\|([a-z0-9_]+)\|p(\d+)\|u(\d+)$/;

  check('Dot8-1 · Head lọc "Người phụ trách" = một GV → đúng việc người đó đang giữ, kể cả việc Nhập điểm vừa được giao; người giữ cũ không còn việc đó', () => thu(() => {
    const head = P.mbManager;
    const tatCa = (mw.myWork(head, { nguoi: 'tat-ca', chiNhom: new Set(['score']) }).items as any[]).flatMap((x) => [x, ...(x.con ?? [])]);
    const it = tatCa.find((x) => KHOA_CHAM.test(x.key) && Number(KHOA_CHAM.exec(x.key)![4]) > 0);
    assert(it, 'seed: cần một việc Nhập điểm có người giữ');
    const u = Number(KHOA_CHAM.exec(it.key)![4]);
    /* Bấm thử Đợt 8: người được giao ở CHI NHÁNH KHÁC (N287) vẫn có trong bộ chọn người của Head, lọc ra đúng việc ở chi nhánh Head. */
    const b = taiKhoan('loc', 'teacher', 'CP');
    gd.doiGhiDe(head, 'cham', { khoa: it.key, userId: b.userId, phuTrachCu: null });
    xoaNho();
    const xv: any = xemViecMod;
    assert(xv.nguoiChonDuoc(head).some((n: any) => n.id === b.userId), 'bộ chọn người của Head phải có người chi nhánh khác đang giữ việc đã giao');
    const cua = (id: number) => (mw.viecCuaNguoi(head, id).items as any[]).flatMap((x) => [x, ...(x.con ?? [])]);
    const dsB = cua(b.userId);
    assert(dsB.some((x) => x.key === it.key), `lọc người được giao phải ra việc vừa giao: ${dsB.map((x) => x.key).join(', ')}`);
    assert(!cua(u).some((x) => x.key === it.key), 'lọc người giữ cũ: không còn việc đã giao đi');
  }));

  check('Dot8-2 · người từng giữ việc Nhập điểm đã giao đi mở link / chuông cũ → dòng của việc + "Đã giao cho {tên}"; còn quyền theo vai thì sửa như thường, chỉ nhờ việc thì chỉ xem (lưu 403); người ngoài 403', () => thu(() => {
    const head = P.mbManager;
    xoaNho();
    const it = (mw.myWork(head, { nguoi: 'tat-ca', chiNhom: new Set(['score']) }).items as any[]).flatMap((x) => [x, ...(x.con ?? [])])
      .find((x) => KHOA_CHAM.test(x.key) && Number(KHOA_CHAM.exec(x.key)![4]) > 0);
    assert(it, 'seed: cần một việc Nhập điểm có người giữ (khoá theo đợt)');
    const [, cid, kind, per, u] = KHOA_CHAM.exec(it.key)!.map((x, i) => (i === 2 ? x : Number(x))) as any[];
    const luat = loadPrincipal(u);
    const a = taiKhoan('nhan1', 'teacher', 'CP'), b = taiKhoan('nhan2', 'teacher', 'CP'), ngoai = taiKhoan('ngoai', 'teacher', 'CP');
    /* (1) Head giao người giữ theo luật → A: người theo luật (còn quyền phân công) mở link → dòng + "Đã giao cho A", sửa được như thường. */
    gd.doiGhiDe(head, 'cham', { khoa: it.key, userId: a.userId, phuTrachCu: null });
    xoaNho();
    const d1 = mv.moViecTheoKhoa(luat, it.key);
    assert(d1.key === it.key && d1.mine === false && d1.ownerId === a.userId && d1.daGiaoCho === a.fullName && !d1.chiXem && !d1.doiNguoi && !d1.xong,
      `người theo luật mở việc đã giao: ${JSON.stringify({ key: d1.key, mine: d1.mine, ownerId: d1.ownerId, daGiaoCho: d1.daGiaoCho, chiXem: d1.chiXem, xong: d1.xong })}`);
    /* (2) Head giao A → B: A (chi nhánh khác, chỉ có quyền nhờ việc) mở chuông cũ → dòng chỉ xem + "Đã giao cho B"; lưới đọc được, không ô nào sửa, lưu 403. */
    gd.doiGhiDe(head, 'cham', { khoa: it.key, userId: b.userId, phuTrachCu: a.userId });
    xoaNho();
    const tin = conn.prepare(`SELECT duong FROM notifications WHERE user_id = ? AND title LIKE 'Việc chuyển sang%' ORDER BY id DESC LIMIT 1`).get(a.userId) as { duong: string } | undefined;
    assert(tin?.duong === `/cong-viec?viec=${encodeURIComponent(it.key)}`, `chuông người mất việc phải mở thẳng việc: ${tin?.duong}`);
    const d2 = mv.moViecTheoKhoa(a, it.key);
    assert(d2.key === it.key && d2.mine === false && d2.daGiaoCho === b.fullName && d2.chiXem === true, `người cũ (chỉ nhờ việc) mở việc: ${JSON.stringify({ daGiaoCho: d2.daGiaoCho, chiXem: d2.chiXem })}`);
    const luoi = cham.chamSheet(a, cid, { periodId: per, kind }) as any;
    const bang = luoi.ft ?? luoi.thuong;
    assert(bang?.rows?.length, 'người cũ phải đọc được lưới tuần của việc');
    assert(!JSON.stringify(bang).match(/"canEdit(?:[A-Za-z]*)?":true/), 'người cũ: lưới phải chỉ xem');
    const o = (bang.rows as any[]).flatMap((r) => (r.cells ?? r.skills ?? []).map((x: any) => ({ ...x, attemptId: x.attemptId ?? r.attemptId }))).find((x: any) => x.attemptId && x.skill);
    if (o) assert(ma(() => att.saveScore(a, o.attemptId, o.skill, luoi.ft ? { band: 6 } : { rawScore: 10 })) === 403, 'người cũ lưu điểm: 403');
    /* Khuôn Theo dõi · Nhật ký của việc đọc được (chỉ xem). */
    const k = td.docTheoDoiViec(a, 'cham', it.key);
    assert(k && k.coTheSua === false, `người cũ: khuôn của việc phải chỉ xem: ${JSON.stringify(k?.coTheSua)}`);
    /* (3) Người không liên quan: vẫn 403 / 404 như cũ. */
    assert(ma(() => mv.moViecTheoKhoa(ngoai, it.key)) !== 200, 'người ngoài mở được việc');
    assert(ma(() => cham.chamSheet(ngoai, cid, { periodId: per, kind })) === 403, 'người ngoài đọc được lưới');
    assert(ma(() => td.docTheoDoiViec(ngoai, 'cham', it.key)) === 403, 'người ngoài đọc được khuôn');
    /* Head (đổi được người) mở như cũ: không dòng "Đã giao cho". */
    xoaNho();
    const dh = mv.moViecTheoKhoa(head, it.key);
    assert(dh.key === it.key && !dh.daGiaoCho, `Head mở việc: ${JSON.stringify({ daGiaoCho: dh.daGiaoCho })}`);
    /* (4) Về mặc định: B mất việc, không còn ghi đè để mở theo khoá → chuông về trang Công việc (không link việc mở ra lỗi). */
    gd.doiGhiDe(head, 'cham', { khoa: it.key, userId: null, phuTrachCu: b.userId });
    const tinB = conn.prepare(`SELECT duong FROM notifications WHERE user_id = ? AND title LIKE 'Việc chuyển sang%' ORDER BY id DESC LIMIT 1`).get(b.userId) as { duong: string } | undefined;
    assert(tinB?.duong === '/cong-viec', `Về mặc định: chuông người mất việc phải về Công việc: ${tinB?.duong}`);
  }));

  check('Dot8-2c · Kỳ vọng đã giao A → B: A (chỉ từng giữ) đọc Bình luận được, viết 403; B viết được', () => thu(() => {
    const head = P.mbManager;
    const lop = (conn.prepare(`SELECT id FROM classes WHERE code = 'MB FT 101'`).get() as { id: number }).id;
    const khoa = `kyvong:${lop}`;
    const a = taiKhoan('kv1', 'teacher', 'CP'), b = taiKhoan('kv2', 'teacher', 'CP');
    gd.doiGhiDe(head, 'ky_vong', { khoa, userId: a.userId, phuTrachCu: null });
    gd.doiGhiDe(head, 'ky_vong', { khoa, userId: b.userId, phuTrachCu: a.userId });
    xoaNho();
    assert(ma(() => bl.dsBinhLuan(a, 'ky_vong', lop)) === 200, 'người từng giữ: đọc Bình luận');
    assert(bl.docBinhLuan(a, 'ky_vong', lop).chiDoc === true && bl.docBinhLuan(b, 'ky_vong', lop).chiDoc === false, 'web biết ai chỉ đọc, ai viết được');
    assert(ma(() => bl.vietBinhLuan(a, 'ky_vong', lop, { noiDung: 'dot8 thu' })) === 403, 'người từng giữ: viết Bình luận phải 403');
    assert(ma(() => bl.vietBinhLuan(b, 'ky_vong', lop, { noiDung: 'dot8 thu' })) === 200, 'người được giao: viết Bình luận');
  }));

  check('Dot8-2b · dòng nhắc MT (MT sau ngày thi) đã giao A → B: A mở link → dòng + "Đã giao cho B", chỉ xem; khuôn đọc được; người ngoài 403', () => thu(() => {
    const head = P.mbManager;
    const mot = (sql: string, ...x: unknown[]) => conn.prepare(sql).get(...x) as any;
    const lop = mot(`SELECT id FROM classes WHERE code = 'MB FT 101'`).id as number;
    const m = mot(`SELECT a.cycle_id AS cy, rp.week_start AS w FROM assessment_attempts a JOIN report_periods rp ON rp.id = a.planned_period_id JOIN learning_cycles lc ON lc.id = a.cycle_id
        JOIN students s ON s.id = a.student_id
      WHERE a.class_id = ? AND a.kind = 'mock' AND a.status = 'planned' AND a.lich_su = 0 AND lc.route IS NOT NULL AND lc.status = 'active' AND s.status = 'active' AND s.archived_at IS NULL
        AND EXISTS (SELECT 1 FROM attempt_skills k WHERE k.attempt_id = a.id AND k.required = 1 AND k.sit_status != 'cancelled')
      ORDER BY rp.week_start DESC, a.id LIMIT 1`, lop);
    assert(m, 'seed: cần một MT chưa thi có tuần');
    conn.prepare(`UPDATE learning_cycles SET exam_date = date(?, '-1 day'), thi_that_ngay = NULL, thi_that_khong_thi = 0, outcome_score = NULL WHERE id = ?`).run(m.w, m.cy);
    const key = `mt-thi:${m.cy}`;
    xoaNho();
    assert((mw.myWork(head, { nguoi: 'tat-ca', chiNhom: new Set(['missing_data']) }).items as any[]).some((x) => x.key === key), `seed: Head không có dòng ${key}`);
    const a = taiKhoan('mtnhan1', 'teacher', 'CP'), b = taiKhoan('mtnhan2', 'teacher', 'CP'), ngoai = taiKhoan('mtngoai', 'teacher', 'CP');
    gd.doiGhiDe(head, 'mt_thi', { khoa: key, userId: a.userId, phuTrachCu: null });
    gd.doiGhiDe(head, 'mt_thi', { khoa: key, userId: b.userId, phuTrachCu: a.userId });
    xoaNho();
    const d = mv.moViecTheoKhoa(a, key);
    assert(d.key === key && d.mine === false && d.daGiaoCho === b.fullName && d.chiXem === true, `người cũ mở MT sau ngày thi: ${JSON.stringify({ key: d.key, daGiaoCho: d.daGiaoCho, chiXem: d.chiXem })}`);
    const k = td.docKhoiKhoa(a, 'mt_thi', key);
    assert(!k.coTheSuaMoTa && !k.coTheSuaTheoDoi && k.ghiDe?.coThe === false, `người cũ: khuôn phải chỉ xem: ${JSON.stringify(k)}`);
    assert(ma(() => td.suaMoTaKhoa(a, 'mt_thi', key, { moTa: 'x', moTaCu: null })) === 403, 'người cũ sửa được Mô tả');
    assert(ma(() => mv.moViecTheoKhoa(ngoai, key)) !== 200, 'người ngoài mở được việc');
    assert(ma(() => td.docKhoiKhoa(ngoai, 'mt_thi', key)) === 403, 'người ngoài đọc được khuôn');
  }));

  const d: any = await import('../../../shared/domain/index.ts');
  /* Việc 4: Head nhiều chi nhánh vào Công việc thẳng ↔ bằng link `?viec=` từng ra hai số (18 ↔ 25): link bỏ chi nhánh mặc định. Nay chỉ link trỏ lớp / thẻ bỏ. */
  check('Dot8-4 · Công việc: `?viec=` giữ chi nhánh mặc định (mọi lối vào cùng số việc); `?lop=` / `?the=` vẫn bỏ; trang khác giữ như cũ; mục "MT sau ngày thi" một tên', () => {
    const q = (s: string) => new URLSearchParams(s);
    assert(!d.coDichLienKetCongViec(q('viec=score%3A1%7Cmock%7Cp7%7Cu13')) && !d.coDichLienKetCongViec(q('')), '?viec= vẫn bỏ chi nhánh mặc định ở Công việc');
    assert(d.coDichLienKetCongViec(q('viec=x&lop=3')) && d.coDichLienKetCongViec(q('the=7')), '?lop= / ?the= phải bỏ chi nhánh mặc định');
    assert(d.coDichLienKet(q('viec=x')), 'trang khác (badge App, Học viên & Lớp) đổi theo');
    assert(d.mucCuaViec({ group: 'missing_data', key: 'mt-thi:6' }) === 'mt-thi' && d.nhanMucCv('mt-thi') === 'MT sau ngày thi' && d.mucCuaViec({ group: 'missing_data', key: 'moc:6' }) === 'lich-mt',
      'mục MT sau ngày thi');
  });

  check('Dot8-5 · N321: Nội dung PA do GV tự ghi — ba form mở ra ô trống, bấm lưu khi trống báo tại ô; nhãn máy gán không là nội dung; nháp còn câu mẫu cũ mở ra trống', () => {
    const web = (f: string) => readFileSync(join(process.cwd(), 'web/src/modules', f), 'utf8');
    assert(d.mauNoiDungPa === undefined, 'bỏ câu mẫu (mauNoiDungPa)');
    assert(d.GOI_Y_MO_TA_PA === 'Tập trung phần nào, kiến thức nào', `gợi ý trong ô (đang "${d.GOI_Y_MO_TA_PA}")`);
    // ô trống → lỗi Nội dung tại ô, không gửi (cả Xác nhận PA lẫn Thêm PA dùng loiFormPa)
    for (const k of ['tutor', 'self_study', 'extra_homework']) assert(d.loiFormPa(d.paMoi(k), { toiThieu: d.CHU_TOI_THIEU_CASE }).some((l: any) => l.khoa === 'noi-dung'), `${k}: ô trống phải báo thiếu Nội dung`);
    // nháp cũ còn câu mẫu → coi như trống; chữ GV gõ giữ
    assert(d.laCauMauPaCu('Học Tutor Writing Task 1 1–1, 2 buổi / tuần, đến lúc thi.') && d.laCauMauPaCu('Tự học Reading theo lộ trình, nộp bài hằng tuần cho GV.')
      && d.laCauMauPaCu('Thêm 2 bài Listening / tuần, GV chữa trên lớp.'), 'nhận ra câu mẫu cũ');
    assert(!d.laCauMauPaCu('Tập trung Task 1 dạng bản đồ, từ vựng mô tả xu hướng') && !d.laCauMauPaCu(''), 'chữ GV gõ không phải câu mẫu');
    // Xác nhận cùng lúc: nhãn máy gán không tính là nội dung; nội dung GV đã ghi thì giữ
    assert(d.noiDungGvCuaPa('Tutor · đến lúc thi') === '' && d.noiDungGvCuaPa('Tự học · 1 tháng') === '' && d.noiDungGvCuaPa(null) === '' && d.noiDungGvCuaPa('ngắn') === '', 'nhãn máy gán / quá ngắn → không là nội dung');
    for (const [ct, mon] of [['BE', 'W'], ['FOU', 'G']]) { const s = d.moTaBoTro(ct, mon); assert(s && d.noiDungGvCuaPa(s) === '', `nhãn PA Bổ trợ máy gán (${ct}: ${s}) → không là nội dung`); }
    assert(d.noiDungGvCuaPa('  Tập trung Task 1 dạng bản đồ ') === 'Tập trung Task 1 dạng bản đồ', 'nội dung GV ghi → giữ');
    const xn = web('yThuc/CaseSosControls.tsx'), lo = web('congViec/XacNhanPaLo.tsx'), fp = web('cases/FormPa.tsx'), tc = web('cases/ThaoTacCase.tsx');
    assert(![xn, lo, fp, tc].some((s) => /mauNoiDungPa|mẫu · sửa được/.test(s)), 'ba form không còn câu mẫu / nhãn "mẫu · sửa được"');
    assert(/description: ''/.test(xn) && /laCauMauPaCu\(/.test(xn), 'Xác nhận PA: ô trống, nháp câu mẫu cũ mở ra trống');
    assert(/useState\(''\)/.test(lo) && /noiDungGvCuaPa\(/.test(lo) && !/giuCu = moTa\.trim\(\) === mau/.test(lo), 'Xác nhận cùng lúc: ô chung trống, giữ nội dung GV');
    assert(!/description: mau|description: kyNang/.test(tc) && !/doiLoai[^\n]*description/.test(fp), 'Thêm PA: ô trống, đổi Loại giữ chữ đang gõ');
  });

  check('Dot8-6 · dòng nhắc MT (MT sau ngày thi, Xếp lại MT trùng tuần, Xếp lại lịch): QT xem "Tất cả" thấy Phụ trách = Head chi nhánh (không "Chưa có người"); vẫn không là việc của QT', () => {
    const { headCua } = nn;
    const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
    const lop = mot(`SELECT id, branch_id AS b FROM classes WHERE code = 'MB FT 101'`);
    const mtCo = () => mot(`SELECT a.id AS aid, a.cycle_id AS cy, a.student_id AS sid, rp.week_start AS w, rp.id AS per,
          (SELECT k.skill FROM attempt_skills k WHERE k.attempt_id = a.id AND k.required = 1 AND k.sit_status != 'cancelled' ORDER BY k.skill LIMIT 1) AS kn
        FROM assessment_attempts a JOIN report_periods rp ON rp.id = a.planned_period_id JOIN learning_cycles lc ON lc.id = a.cycle_id JOIN students s ON s.id = a.student_id
       WHERE a.class_id = ? AND a.kind = 'mock' AND a.status = 'planned' AND a.lich_su = 0 AND lc.route IS NOT NULL AND lc.status = 'active' AND s.status = 'active' AND s.archived_at IS NULL
         AND EXISTS (SELECT 1 FROM attempt_skills k WHERE k.attempt_id = a.id AND k.required = 1 AND k.sit_status != 'cancelled')
         AND EXISTS (SELECT 1 FROM assessment_attempts b WHERE b.cycle_id = a.cycle_id AND b.id != a.id AND b.kind = 'mock' AND b.status = 'planned')
       ORDER BY rp.week_start DESC, a.id LIMIT 1`, lop.id);
    const DUNG: Record<string, () => string> = {
      mt_thi: () => { const a = mtCo(); conn.prepare(`UPDATE learning_cycles SET exam_date = date(?, '-1 day'), thi_that_ngay = NULL, thi_that_khong_thi = 0, outcome_score = NULL WHERE id = ?`).run(a.w, a.cy); return `mt-thi:${a.cy}`; },
      xep_lai_vang: () => { const a = mtCo(); conn.prepare(`UPDATE attempt_skills SET planned_period_id = NULL, absence_move_count = 1, sit_status = 'scheduled' WHERE attempt_id = ? AND skill = ?`).run(a.aid, a.kn); return `xep-lai-vang:${a.aid}:${a.kn}`; },
      mt_trung: () => { const a = mtCo(); const b = mot(`SELECT id FROM assessment_attempts WHERE cycle_id = ? AND id != ? AND kind = 'mock' AND status = 'planned' ORDER BY id LIMIT 1`, a.cy, a.aid).id;
        conn.prepare(`UPDATE attempt_skills SET planned_period_id = ? WHERE attempt_id = ? AND required = 1`).run(a.per, b); return `mt-trung:${a.sid}:${a.w}`; },
    };
    const h = headCua(lop.b);
    assert(h != null && h !== P.admin.userId, `nền: chi nhánh MB phải có Head (đang ${h})`);
    for (const [loai, dung] of Object.entries(DUNG)) thu(() => {
      const key = dung();
      xoaNho();
      const it = (mw.myWork(P.admin, { nguoi: 'tat-ca', chiNhom: new Set(['missing_data']) }).items as any[]).find((x) => x.key === key);
      assert(it, `${loai}: QT xem Tất cả không thấy dòng ${key}`);
      assert(it.ownerId === h && it.mine === false, `${loai}: QT phải thấy Phụ trách = Head ${h}, không là việc của mình (đang ownerId ${it.ownerId}, mine ${it.mine})`);
    });
  });
}
