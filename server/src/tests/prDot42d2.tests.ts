/**
 * PHÉP KIỂM ĐỢT 42d-2 (N494 ⑥, N498 ④, N500 ④; `docs/superpowers/specs/2026-12-26-sau-v75/42d-tien-do-bao-cao.md` Việc 7 đến 10):
 * viết Báo cáo PH ngay tại tab, tham khảo ý thức theo kỳ. Phần máy chủ dựng trong giao dịch rồi cuộn lại (`thu`).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export async function runPrDot42d2Tests(t: any) {
  const { assert, conn, P, classId } = t;
  const check = t.check as (ten: string, fn: () => void) => void;
  console.log('\nĐợt 42d-2 · Viết Báo cáo PH tại tab');
  const d: any = await import('../../../shared/domain/index.ts');
  const { xoaNho, soCauSql, chayTrongRequest }: any = await import('../platform/nguCanhRequest.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const nv: any = await import('../classes/nguoiVietBc.ts');
  const bc: any = await import('../classes/baoCaoPh.ts');
  const { demoToday }: any = await import('../demoConfig.ts');
  const { chuDaGhiLop }: any = await import('../classes/chuDaGhi.ts');

  const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
  const goc = (f: string) => fs.readFileSync(path.join(REPO, f), 'utf8').replace(/\r\n/g, '\n');
  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const lop = classId('MB FT 101') as number, DOT = 'thang:2026-08';
  const QL = P.mbManager.userId as number;
  const gvcn = mot("SELECT user_id AS u FROM teacher_assignments WHERE class_id = ? AND is_core = 1 AND status = 'active' ORDER BY id LIMIT 1", lop).u as number;
  const hv = (conn.prepare(`SELECT e.student_id AS id FROM enrollments e WHERE e.class_id = ? AND e.status = 'active' ORDER BY e.student_id`).all(lop) as any[]).map((r) => r.id as number);
  let so = 0;
  const taiKhoan = (role: string) => accounts.createAccount(P.admin, {
    email: `dot42d2.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-dot42d2', fullName: `DOT42D2 ${so}`, roles: [{ role, branches: ['MB'] }],
  }).userId as number;
  const vp = (sid: number, ngay: string, ten: string, them: { nhac?: number } = {}) => Number(conn.prepare(
    `INSERT INTO violations (student_id, cycle_id, class_id, category, occurred_on, reported_on, reported_by, ten, description, created_at, chi_nhac)
     VALUES (?, (SELECT MAX(id) FROM learning_cycles WHERE student_id = ?), ?, 'homework', ?, ?, ?, ?, '', ?, ?)`,
  ).run(sid, sid, lop, ngay, ngay, gvcn, ten, `${ngay}T03:00:00.000Z`, them.nhac ?? 0).lastInsertRowid);
  const xl = (sid: number, ngay: string | null, status: string, vps: number[], kind = 'report_1') => {
    const id = Number(conn.prepare(`INSERT INTO discipline_measures (student_id, cycle_id, class_id, kind, status, performed_on, confirmed_by, note, created_at, created_by)
      VALUES (?, (SELECT MAX(id) FROM learning_cycles WHERE student_id = ?), ?, ?, ?, ?, ?, 'Gọi gia đình', ?, ?)`)
      .run(sid, sid, lop, kind, status, ngay, gvcn, `${ngay ?? '2026-08-05'}T03:00:00.000Z`, gvcn).lastInsertRowid);
    for (const v of vps) conn.prepare('INSERT INTO measure_violations (measure_id, violation_id, added_by, added_at) VALUES (?,?,?,?)').run(id, v, gvcn, '2026-08-03T03:00:00.000Z');
    return id;
  };
  /** Xoá Ý thức sẵn có của HV để số trong ca chỉ do ca dựng (trong giao dịch). */
  const sach = (sid: number) => {
    conn.prepare('DELETE FROM measure_violations WHERE violation_id IN (SELECT id FROM violations WHERE student_id = ?)').run(sid);
    conn.prepare("UPDATE discipline_measures SET status = 'huy' WHERE student_id = ?").run(sid);
    conn.prepare("UPDATE violations SET occurred_on = '2020-01-01' WHERE student_id = ?").run(sid);
  };
  const doc = (u: number) => { xoaNho(); return chuDaGhiLop(loadPrincipal(u), lop, { dot: DOT }); };
  const chung = (r: any, sid: number): any[] => r.em.find((e: any) => e.id === sid)?.chung ?? [];

  check('42d2-7a · Vi phạm vào kỳ khi XẢY RA hoặc ĐÃ XỬ LÝ trong kỳ, kèm cách xử lý; cả hai trước kỳ thì không', () => thu(() => {
    const [a, b, c] = hv;
    [a, b, c].forEach(sach);
    const v1 = vp(a, '2026-07-28', 'Thiếu bài tháng 7'), v2 = vp(b, '2026-07-05', 'Cũ hẳn');
    xl(a, '2026-08-03', 'done', [v1]); xl(b, '2026-07-08', 'done', [v2]);
    const v3 = vp(c, '2026-08-10', 'Chờ Head'), v4 = vp(c, '2026-08-11', 'Nhắc thôi', { nhac: 1 }), v5 = vp(c, '2026-08-12', 'Mới');
    xl(c, null, 'cho_duyet', [v3], 'wl_1');
    const r = doc(gvcn), x = chung(r, a).find((y) => y.loai === 'vi-pham');
    assert(r.yThuc === true, 'GVCN được xem Ý thức');
    assert(x && x.id === v1 && x.ngay === '2026-07-28' && x.cach === 'xong', `xử lý trong kỳ phải có: ${JSON.stringify(chung(r, a))}`);
    assert(d.nhanCachXuLy(x).nhan === d.nhanLoaiXuLy('report_1') && d.nhanCachXuLy(x).bac, JSON.stringify(d.nhanCachXuLy(x)));
    assert(r.em.find((e: any) => e.id === a).bac === d.nhanLoaiXuLy('report_1'), 'bậc của HV');
    assert(!chung(r, b).some((y) => y.loai === 'vi-pham' || y.loai === 'xu-ly'), `cả hai trong tháng 7: ${JSON.stringify(chung(r, b))}`);
    assert(r.em.find((e: any) => e.id === b)?.bac === d.nhanLoaiXuLy('report_1'), 'HV chỉ có bậc vẫn phải trả về');
    const cach = (id: number) => chung(r, c).find((y) => y.loai === 'vi-pham' && y.id === id)?.cach;
    assert(cach(v3) === 'cho' && cach(v4) === 'nhac' && cach(v5) === 'chua', `cách xử lý: ${[cach(v3), cach(v4), cach(v5)]}`);
    const v6 = vp(c, '2026-08-13', 'Head đã duyệt'); xl(c, null, 'da_duyet', [v6], 'wl_1');
    const y = chung(doc(gvcn), c).find((z) => z.loai === 'vi-pham' && z.id === v6), nh = d.nhanCachXuLy(y);
    assert(nh.nhan === 'Đã duyệt · chờ thực hiện' && nh.cho && !nh.bac, `Head duyệt mà chưa thực hiện thì chưa xong: ${JSON.stringify([y, nh])}`);
  }));

  check('42d2-7b · Quyền: người viết hộ ngoài lớp, BPXL viết hộ không nhận bậc, vi phạm, xử lý (kể cả gọi thẳng API); GVCN có; Case và nhận xét Test giữ luật cũ', () => thu(() => {
    const a = hv[0];
    sach(a);
    xl(a, '2026-08-12', 'done', [vp(a, '2026-08-10', 'Đi muộn')]);
    for (const role of ['teacher', 'scheduler']) {
      const ho = taiKhoan(role);
      if (role === 'scheduler') conn.prepare(`INSERT INTO bao_cao_ph_nguoi (class_id, dot, phan, student_id, user_id, giao_boi, luc) VALUES (?, ?, 'chung', NULL, ?, ?, '2026-08-10T03:00:00.000Z') ON CONFLICT DO UPDATE SET user_id = excluded.user_id`).run(lop, DOT, ho, QL);
      else { xoaNho(); nv.doiNguoiViet(loadPrincipal(QL), lop, { dot: DOT, phan: 'chung', studentId: null, userId: ho, nguoiCu: null }); }
      const r = doc(ho);
      assert(r.yThuc === false, `${role}: cờ yThuc`);
      assert(r.em.every((e: any) => !e.bac && !e.chung.some((x: any) => x.loai === 'vi-pham' || x.loai === 'xu-ly')), `${role} viết hộ nhận Ý thức: ${JSON.stringify(r.em).slice(0, 300)}`);
    }
    const r = doc(gvcn), e = r.em.find((x: any) => x.id === a);
    assert(e.bac && e.chung.some((x: any) => x.loai === 'vi-pham') && e.chung.some((x: any) => x.loai === 'xu-ly'), 'GVCN phải có đủ');
    assert(!('nhan' in r.em[0]) && r.em.every((x: any) => Object.values(x.kyNang).flat().every((y: any) => y.id)), 'câu nào cũng có id');
  }));

  check('42d2-7c · 1 HV và cả lớp cùng số câu', () => thu(() => {
    const dem = () => chayTrongRequest('GET', () => { const p = loadPrincipal(gvcn), t0 = soCauSql(); chuDaGhiLop(p, lop, { dot: DOT }); return soCauSql() - t0; });
    const ca = dem();
    conn.prepare("UPDATE enrollments SET status = 'transferred' WHERE class_id = ? AND status = 'active' AND student_id != ?").run(lop, hv[0]);
    xoaNho();
    const motHv = dem();
    assert(hv.length > 5 && ca === motHv && ca > 0, `cả lớp ${ca} câu, một HV ${motHv} câu`);
    console.log(`    (${ca} câu, ${hv.length} HV)`);
  }));

  check('42d2-9c · Tham khảo thêm trong cùng đường: điểm bài Test theo kỹ năng (= điểm gốc của từng phần) và PA đang chạy của Case; người viết hộ chỉ nhận điểm phần mình', () => thu(() => {
    const c = bc.docLop(lop), dotBc = bc.dotCuaLop(c, demoToday()).ds.find((x: any) => x.ma === DOT), r = doc(gvcn);
    let n = 0;
    for (const k of ['listening', 'reading', 'writing1', 'writing2', 'speaking']) {
      const g = bc.diemGoc(c, dotBc, k, hv);
      for (const id of hv) {
        const a = g.get(id) ?? null, b = r.em.find((e: any) => e.id === id)?.diem?.[k] ?? null;
        assert(JSON.stringify(a) === JSON.stringify(b), `${id} ${k}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
        if (a) n++;
      }
    }
    assert(n > 0, 'seed: tháng 8 phải có điểm');
    const a = hv[0], now = '2026-08-10T03:00:00.000Z';
    const caseId = Number(conn.prepare(`INSERT INTO sos_cases (student_id, topic, status, summary, created_at, reported_by) VALUES (?, 'reading', 'open', NULL, ?, ?)`).run(a, now, gvcn).lastInsertRowid);
    conn.prepare(`INSERT INTO case_interventions (case_id, kind, status, created_at) VALUES (?, 'self_study', 'started', ?)`).run(caseId, now);
    const x = doc(gvcn).em.find((e: any) => e.id === a).kyNang.reading.find((y: any) => y.loai === 'case' && y.id === caseId);
    assert(x && x.chu === '' && x.pa?.kind === 'self_study', `Case chưa mô tả vẫn có, kèm PA: ${JSON.stringify(x)}`);
    const ho = taiKhoan('teacher'); xoaNho();
    nv.doiNguoiViet(loadPrincipal(QL), lop, { dot: DOT, phan: 'listening', studentId: null, userId: ho, nguoiCu: null });
    assert(doc(ho).em.every((e: any) => Object.keys(e.diem ?? {}).every((k) => k === 'listening')), 'người viết hộ phần L nhận điểm kỹ năng khác');
  }));

  check('42d2-9d · Hai Case chưa mô tả cùng kỹ năng vẫn là hai dòng tham khảo; trùng chữ thì gộp một', () => {
    const x = (id: number, chu: string) => ({ id, loai: 'case', ngay: '2026-08-01', chu, nguoiId: null, nguoi: null });
    const so = (...ds: any[]) => d.chuCuaPhan({ id: 1, chung: [], kyNang: { reading: ds } }, 'reading').length;
    assert(so(x(1, ''), x(2, '')) === 2 && so(x(1, 'a'), x(2, 'a')) === 1, `${so(x(1, ''), x(2, ''))} dòng`);
  });

  check('42d2-9b · keTiepBc: HV còn thiếu kế tiếp (vòng lại đầu) → hết thì phần kế của mình → hết cả thì null; HV không thiếu (kể cả giao người khác viết riêng) bị bỏ qua', () => {
    const phan = ['chung', 'listening', 'reading'], em = [1, 2, 3, 4];
    const chay = (o: { phan: string; em: number }, thieu: Record<string, number[]>, ph = phan) => JSON.stringify(d.keTiepBc(o, ph, em, (k: string, e: number) => !!thieu[k]?.includes(e)));
    assert(chay({ phan: 'chung', em: 2 }, { chung: [1, 4] }) === '{"phan":"chung","em":4}', 'HV sau');
    assert(chay({ phan: 'chung', em: 4 }, { chung: [1, 4] }) === '{"phan":"chung","em":1}', 'vòng lại đầu, không về chính mình');
    assert(chay({ phan: 'chung', em: 2 }, { chung: [2], reading: [3, 4] }) === '{"phan":"reading","em":3}', 'sang phần kế còn thiếu');
    assert(chay({ phan: 'reading', em: 2 }, { chung: [4] }) === '{"phan":"chung","em":4}', 'phần đứng trước');
    assert(chay({ phan: 'chung', em: 2 }, {}) === 'null' && chay({ phan: 'writing1', em: 9 }, { writing1: [3] }, []) === '{"phan":"writing1","em":3}', 'hết cả; Head không có phần của mình vẫn đi tiếp trong phần đang mở');
  });

  // ---------------------------------------------------------------- web (đọc mã)
  const TAB = goc('web/src/modules/classes/TabBaoCaoPh.tsx'), VB = goc('web/src/modules/classes/VietBc.tsx'), TD = goc('web/src/modules/congViec/PanelTheoDoiBc.tsx');
  check('42d2-8 · Một ruột form: chỉ VietBc.tsx gửi bài (một `api.put`); panel ở Công việc, Theo dõi vẫn qua PanelVietBc, và PanelVietBc vẽ ruột chung', () => {
    const put = (s: string) => s.match(/api\.put[<(]/g)?.length ?? 0;
    assert(put(VB) === 1 && /api\.put<[^(]*\(`\/classes\/\$\{lopId\}\/bao-cao-ph`/.test(VB), `VietBc: ${put(VB)} chỗ gửi bài`);
    assert(put(TAB) === 0 && put(TD) === 0, 'còn chỗ khác gửi bài');
    const ham = (s: string, ten: string) => s.slice(s.indexOf(`export function ${ten}(`)).split('\n}\n')[0];
    assert(/<PanelVietBc /.test(ham(TAB, 'PanelVietBcViec')) && /<PanelVietBc /.test(TD), 'Công việc / Theo dõi không qua PanelVietBc');
    assert(/useVietBc\(/.test(ham(TAB, 'PanelVietBc')) && /<RuotVietBc /.test(ham(TAB, 'PanelVietBc')), 'PanelVietBc không dùng ruột chung');
  });
  check('42d2-9a · Tab vẽ ruột chung ngay tại chỗ, không mở khung; tên người viết không nằm trong nút đổi phần; tham khảo gọi một lần cho cả lớp', () => {
    const ham = (ten: string) => { const i = TAB.search(new RegExp(`(export )?function ${ten}\\(`)); assert(i >= 0, `thiếu ${ten}`); return TAB.slice(i).split('\n}\n')[0]; };
    const viet = ham('VietTaiTab'), the = ham('ThePhanBc');
    assert(/<RuotVietBc /.test(viet) && /useVietBc\(/.test(viet), 'tab không vẽ ruột chung');
    assert(!/<PanelVietBc |<KhungPanel/.test(viet), 'tab còn mở khung để viết');
    const nut = the.match(/<button[\s\S]*?<\/button>/)?.[0] ?? '';
    assert(/aria-pressed/.test(nut) && !/ONguoiViet/.test(nut) && /<ONguoiViet/.test(the), 'nút đổi phần chứa nút tên người viết');
    assert((VB.match(/chu-da-ghi\?dot=/g) ?? []).length === 1 && !/chu-da-ghi/.test(TAB) && !/chu-da-ghi/.test(TD), 'chu-da-ghi phải khai một chỗ');
    assert(/chu-da-ghi\?dot=/.test(VB) && !/chu-da-ghi[^`]*em=/.test(VB), 'tham khảo không theo từng HV');
    assert(!/Chèn/.test(VB.replace(/\/\*[\s\S]*?\*\//g, '')), 'tham khảo chỉ để đọc');
    assert(/useChanRoiNhap\(/.test(viet), 'rời tab khi còn chữ chưa lưu phải hỏi');
  });
  check('42d2-9e · Khung viết: mở Case / vi phạm phải đẩy lưu xong trước (còn chữ lưu hỏng thì ở lại); sửa Case thì tham khảo đọc lại', () => {
    const khung = TAB.slice(TAB.indexOf('export function PanelVietBc(')).split('\n}\n')[0];
    assert(!/onMo=\{setMoTk\}/.test(khung) && /onMo=\{\(m\) => void v\.roi\(\)\.then\(\(xong\) => \{ if \(xong\) setMoTk\(m\); \}\)\}/.test(khung), 'mở tham khảo khi còn chữ lưu hỏng: đóng khung đó là mất chữ');
    const tk = VB.slice(VB.indexOf('export function KhungThamKhao(')).split('\n}\n')[0];
    assert(/<NganCase [^>]*onChanged=\{\(\) => invalidate\(`\/classes\/\$\{lopId\}\/chu-da-ghi`\)\}/.test(tk), 'sửa Case xong dòng tham khảo còn chữ cũ');
  });
  check('42d2-10a · Hướng dẫn tab Báo cáo: không chỉ tới nút, cột đã bỏ', () => {
    for (const f of ['admin', 'gv', 'ql', 'tvv']) {
      const h = goc(`shared/huongDan/${f}.ts`);
      const cu = ['Xuất PDF lớp', 'Xuất Excel lớp', 'ở cột <b>Xuất</b>', 'cột <b>Xuất</b>', 'tên trong đầu cột'].filter((x) => h.includes(x));
      assert(!cu.length, `${f}.ts còn: ${cu.join(', ')}`);
    }
  });

  // ---------------------------------------------------------------- PTA rà #3637
  const nb: any = await import('../../../web/src/lib/nhapBc.ts'), lc: any = await import('../../../web/src/lib/luuChac.ts');
  const bg = (muc: any, chu = '', them: any = {}) => ({ muc, datSan: [], chu, diemSua: null, boDiem: false, ...them });
  /** Nháp một HV như `useVietBc` dựng: `gui` trả null = lưu được. */
  const nhap = (banGhi: any, luc: string | null, gui: (v: any) => Promise<string | null> = async () => null) => {
    const f = nb.formDauBc({ banGhi, mucTruoc: null }), hang = lc.taoHangLuu();
    const b: any = { form: f, daLuu: banGhi ?? nb.rongBc(), tt: 'idle', loi: '', moc: luc, xd: false, goc: null, vuaLui: false };
    b.o = hang.o('1', nb.jsonBc(f), (v: string) => gui(JSON.parse(v)), (tt: string, loi: string) => { b.tt = tt; b.loi = loi; });
    return Object.assign(b, { hang });
  };
  const emMoi = (banGhi: any, luc: string | null) => ({ banGhi, mucTruoc: null, sua: luc ? { luc } : null });
  await (t.checkAsync as (ten: string, fn: () => Promise<void>) => Promise<void>)('42d2-10b · người khác đổi cả phần rồi bản mới về: HV sạch dựng lại; đang gõ thì giữ chữ, nhận mốc và mức mới; đang gửi thì chờ; người khác đổi chữ thì để 409', async () => {
    const go = (b: any, chu: string) => nb.suaNhapBc(b, (f: any) => ({ ...f, chu }));
    const cu = bg({ a: 'kha' }), moi = bg({ a: 'kha', b: 'tot' });
    assert(nb.nhanBanMoiBc(nhap(cu, 'L1'), emMoi(moi, 'L2')) === 'bo', 'HV sạch phải dựng lại từ bản mới');
    assert(nb.nhanBanMoiBc(nhap(cu, 'L1'), emMoi(cu, 'L1')) === 'cu', 'máy chủ không đổi HV này: giữ nguyên, còn Hoàn tác');
    const g = nhap(cu, 'L1'); go(g, 'đang gõ');
    assert(nb.nhanBanMoiBc(g, emMoi(moi, 'L2')) === 'giu' && g.form.chu === 'đang gõ' && g.form.muc.b === 'tot' && g.moc === 'L2' && g.o.chuaLuu(), `đang gõ: ${JSON.stringify([g.form, g.moc])}`);
    nb.luiNhapBc(g); assert(g.form.chu === '' && g.form.muc.b === 'tot', 'Hoàn tác chữ không gỡ mức vừa đặt');
    /* Người khác gỡ mức: mức đó mất, chữ và mức tự chọn còn. */
    const h = nhap(moi, 'L2'); nb.suaNhapBc(h, (f: any) => ({ ...f, chu: 'chữ', muc: { ...f.muc, a: 'yeu' } }));
    assert(nb.nhanBanMoiBc(h, emMoi(cu, 'L3')) === 'giu' && h.form.chu === 'chữ' && h.form.muc.a === 'yeu' && !('b' in h.form.muc), `gỡ mức: ${JSON.stringify(h.form)}`);
    /* Đang gửi: chờ; gửi xong thì mốc trùng bản mới, không dựng lại. */
    let tra: (x: string | null) => void = () => {}; const s = nhap(cu, 'L1', () => new Promise((r) => { tra = r; })); go(s, 'gửi'); const p = s.o.luu();
    assert(nb.nhanBanMoiBc(s, emMoi(moi, 'L2')) === 'cho' && s.form.chu === 'gửi', 'đang gửi mà dựng lại là mất chữ');
    /* 409 nhưng hai bên đổi hai chỗ khác nhau: gỡ, giữ chữ, còn phải gửi lại. */
    s.xd = true; tra('Người khác vừa lưu'); await p;
    assert(s.tt === 'loi' && nb.nhanBanMoiBc(s, emMoi(moi, 'L2')) === 'giu' && !s.xd && s.moc === 'L2' && s.form.chu === 'gửi' && s.o.chuaLuu(), `409 khác chỗ: ${JSON.stringify([s.tt, s.xd, s.moc])}`);
    /* Người khác thật sự đổi chữ: không nhận mốc, lần lưu sau vẫn 409. */
    const k = nhap(bg({}, 'gốc'), 'L1'); go(k, 'của tôi');
    assert(nb.nhanBanMoiBc(k, emMoi(bg({}, 'của người khác'), 'L2')) === 'trung' && k.moc === 'L1' && k.form.chu === 'của tôi', 'hai người cùng đổi chữ');
  });
  check('42d2-10c · Hoàn tác: A → B → Hoàn tác → C → Hoàn tác về A; bấm hai lần liền thì đổi qua lại', () => {
    const b = nhap(bg({}, 'A'), 'L1'), go = (chu: string) => nb.suaNhapBc(b, (f: any) => ({ ...f, chu }));
    go('B'); nb.luiNhapBc(b); assert(b.form.chu === 'A', 'về A');
    nb.luiNhapBc(b); assert(b.form.chu === 'B', 'bấm lần nữa thì về lại B');
    nb.luiNhapBc(b); go('C'); go('C2'); nb.luiNhapBc(b); assert(b.form.chu === 'A', `sau C phải về A, ra ${b.form.chu}`);
  });
  check('42d2-10d · Tên kỳ lấy từ đợt, không theo hạn: tháng 9 dời hạn sang 03/10 vẫn T9; đợt thêm, Progress không có kỳ', () => {
    assert(d.thangCuaDot('thang:2026-09') === 'T9' && d.thangCuaDot('thang:2026-12') === 'T12', d.thangCuaDot('thang:2026-09'));
    assert(d.thangCuaDot('them:5') === '' && d.thangCuaDot('progress:2026-09-07') === '', 'đợt thêm / Progress');
    assert(/thangCuaDot\(data\.dot\.ma\)/.test(VB) && !/khoang\.den/.test(VB), 'web còn lấy tháng từ hạn');
  });
  check('42d2-10e · Web: bản tải lại bị bỏ vì một lần lưu xong giữa chừng thì tải lại; tab chỉ đọc nói lý do; đổi lớp dựng lại tab', () => {
    assert(/if \(song\.current && \(choMoi\.current \|\| taiLaiSau\.current\.size\)\) reload\(\);/.test(VB) && /nhanBanMoiBc\(/.test(VB), 'lưu xong mà còn chờ bản mới thì phải tải lại');
    assert(/laTab && chiDoc && <p className="[^"]*text-\[13px\] text-slate-400">\{chiDoc\}<\/p>/.test(VB), 'tab chỉ đọc thiếu dòng lý do (N172)');
    assert(/<TabBaoCaoPh key=\{data\.id\} /.test(goc('web/src/modules/classes/ClassOverviewPage.tsx')), 'đổi lớp còn giữ HV đang chọn của lớp trước');
  });
}
