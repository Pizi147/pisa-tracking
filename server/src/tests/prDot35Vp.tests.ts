/**
 * ĐỢT 35b (N479, chủ SP 25/12 — `docs/superpowers/specs/2026-12-25-dot-35/ke-hoach.md` Việc 3, 5): một loại vi phạm, bỏ việc TVV nhắc nhở; "Kèm 1-1 với GV".
 */
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { emailThu } from '../seed/emailThu.ts';
import { viecNhacCu } from './nhacCu.ts';

const CAU = 'Đã bỏ "Chỉ nhắc nhở". Tải lại trang rồi ghi lại.';

export async function runPrDot35VpTests(t: { check: any; checkAsync: any; assert: any; conn: any; P: any; TODAY: string; addDays: any; classId: (c: string) => number }) {
  const { check, checkAsync, assert, conn, P, addDays, classId } = t;
  if (!conn) return;
  console.log('\nĐợt 35b — một loại vi phạm, bỏ việc TVV nhắc nhở, "Kèm 1-1 với GV"');
  const d: any = await import('../../../shared/domain/index.ts');
  const intake: any = await import('../classes/intake.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const bp: any = await import('../yThuc/baoPhTvv.ts');
  const tl: any = await import('../yThuc/traLai.ts');
  const { trangThaiYThuc } = await import('../yThuc/trangThai.ts');
  const i18n: any = await import('../../../shared/i18n/index.ts');
  const sos: any = await import('../cases/sos.ts');
  const kiem: any = await import('../ops/kiemSauInit.ts');
  const { doiChieuSo } = await import('../ops/doiChieuSo.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { setConfig } = await import('../demoConfig.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { createApp } = await import('../app.ts');
  const { createSession } = await import('../auth.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const gvcn = P.coreTeacher, gvbm = P.subjectTeacher;
  /* Nhắc nhở cũ ghi sau mốc 20/12 → đồng hồ demo đứng sau mốc. Tệp chạy trên bản chép riêng nên không cần cuộn lại. */
  const D: string = t.TODAY > d.CHO_MAI_TU_NGAY_GHI ? t.TODAY : addDays(d.CHO_MAI_TU_NGAY_GHI, 1);
  setConfig('demo_date', D); xoaNho();
  let seq = 0;
  const emMoi = () => {
    const ten = `D35B HV ${++seq} ${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: classId('MB FT 101'), rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `d35b-${ten}` });
    const sid = one('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    boLichTuTao(conn, one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", sid).id);
    const tvv = one(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN branches b ON b.id = ur.branch_id
      WHERE r.key = 'consultant' AND ur.status = 'active' AND b.code = 'MB' ORDER BY ur.user_id`).id as number;
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv, sid); xoaNho();
    return { sid, tvv, cn: one('SELECT branch_id b FROM students WHERE id = ?', sid).b as number };
  };
  /** Gọi thẳng hàm ghi: `nhac` dựng dòng nhắc nhở ghi trước khi bỏ loại này (đường API nay chặn). */
  const ghi = (sid: number, nhac = false) => {
    const id = viol.recordViolation(gvbm, { studentId: sid, category: 'homework', ten: `${nhac ? 'Nhắc' : 'Lỗi'} D35B ${++seq}`, occurredOn: D, chiNhac: nhac }).violation.id as number;
    xoaNho(); return id;
  };
  const mo = (sid: number) => all("SELECT id, nhac_nho_id AS vp, han FROM viec_bao_ph WHERE student_id = ? AND nhac_nho_id IS NOT NULL AND trang_thai = 'mo' ORDER BY id", sid);
  const soVp = () => one('SELECT COUNT(*) n FROM violations').n as number;
  const bac = (sids: number[]) => { xoaNho(); const m = trangThaiYThuc(sids); xoaNho(); return JSON.stringify([...m].map(([sid, e]) => [sid, e.bac, e.soBatBuoc, e.soMoi, e.han])); };

  await checkAsync('35B-1 · API: ghi một / ghi nhiều kèm "Chỉ nhắc nhở" → 400, không dòng nào được ghi; đổi vi phạm thành nhắc nhở → 400; nhắc nhở cũ thành vi phạm, sửa chữ nhắc nhở cũ → được, bậc không đổi', async () => {
    const a = emMoi(), b = emMoi(), vp = ghi(a.sid), nhac = ghi(a.sid, true), nhac2 = ghi(a.sid, true);
    const may = createApp().listen(0);
    try {
      const cong = (may.address() as any).port as number;
      const goi = async (method: string, url: string, body: unknown) => {
        xoaNho();
        const res = await fetch(`http://127.0.0.1:${cong}/api${url}`, { method, headers: { 'content-type': 'application/json', cookie: `pisa_demo_session=${createSession(gvbm.userId)}` }, body: JSON.stringify(body) });
        const chu = await res.text(); xoaNho();
        return { st: res.status, chu, cau: (() => { try { const j = JSON.parse(chu); return j.message ?? j.error?.message ?? j.error; } catch { return chu; } })() };
      };
      const n0 = soVp(), mot = { studentId: a.sid, category: 'homework', ten: 'Trang cũ D35B', occurredOn: D };
      const nhieu = (k: string) => ({ studentIds: [a.sid, b.sid], lines: [{ category: 'homework', ten: 'Trang cũ D35B', occurredOn: D }], idempotencyKey: `d35b-nhieu-${k}` });
      const r1 = await goi('POST', '/violations', { ...mot, chiNhac: true }), r2 = await goi('POST', '/violations/nhieu', { ...nhieu('nhac'), chiNhac: true });
      assert(r1.st === 400 && r1.cau === CAU, `ghi một: ${r1.st} ${r1.chu}`);
      assert(r2.st === 400 && r2.cau === CAU, `ghi nhiều: ${r2.st} ${r2.chu}`);
      assert(soVp() === n0, `bị chặn mà vẫn ghi ${soVp() - n0} dòng`);
      /* Trang cũ để công tắc ở "Vi phạm" gửi `chiNhac: false` → vẫn ghi được. */
      assert((await goi('POST', '/violations', { ...mot, chiNhac: false })).st === 200 && (await goi('POST', '/violations/nhieu', nhieu('vp'))).st === 200 && soVp() === n0 + 3, 'vi phạm thường');
      const p1 = await goi('PATCH', `/violations/${vp}`, { ten: 'Đổi loại D35B', chiNhac: true });
      assert(p1.st === 400 && p1.cau === CAU, `vi phạm → nhắc nhở: ${p1.st} ${p1.chu}`);
      const dong = (id: number) => one('SELECT ten, chi_nhac AS n FROM violations WHERE id = ?', id);
      assert(dong(vp).n === 0 && dong(vp).ten !== 'Đổi loại D35B', 'bị chặn mà vẫn sửa');
      const truoc = bac([a.sid]);
      assert((await goi('PATCH', `/violations/${nhac}`, { ten: 'Sửa chữ D35B', chiNhac: true })).st === 200 && dong(nhac).ten === 'Sửa chữ D35B' && dong(nhac).n === 1 && bac([a.sid]) === truoc, 'sửa chữ nhắc nhở cũ');
      assert((await goi('PATCH', `/violations/${nhac2}`, { chiNhac: false })).st === 200 && dong(nhac2).n === 0, 'nhắc nhở cũ → vi phạm');
    } finally { may.close(); }
  });

  check('35B-2 · hàm đêm 5 ngày liền: nhắc nhở cũ không có việc → 0 việc mới; bậc và số "3 / 2" của mọi HV như trước', () => {
    const e = emMoi(); ghi(e.sid, true); ghi(e.sid, true); ghi(e.sid);
    const hv = all('SELECT id FROM students WHERE archived_at IS NULL').map((r) => r.id as number), truoc = bac(hv);
    const viec = () => one('SELECT COUNT(*) n FROM viec_bao_ph WHERE nhac_nho_id IS NOT NULL').n as number, v0 = viec();
    for (let i = 1; i <= 5; i++) doiChieuSo(addDays(D, i), [e.cn], false);
    assert(viec() === v0, `sinh ${viec() - v0} việc nhắc nhở`);
    assert(bac(hv) === truoc, 'bậc / số 3 / 2 đổi');
  });

  check('35B-3 · việc nhắc nhở cũ đang mở: không nhận thêm mục khi HV có vi phạm, nhắc nhở khác; trả lại, báo, Hoàn tác được; vào lần xử lý thì rời, Hoàn tác thì về hạn cũ, thu hồi thì không sinh lại', () => {
    const e = emMoi(), n1 = ghi(e.sid, true), n2 = ghi(e.sid, true), le = ghi(e.sid, true); viecNhacCu(e.sid, [n1, n2], D);
    const goc = JSON.stringify(mo(e.sid)), tvv = loadPrincipal(e.tvv);
    const v = ghi(e.sid);
    assert(JSON.stringify(mo(e.sid)) === goc, `việc cũ nhận thêm mục: ${JSON.stringify(mo(e.sid))} (nhắc nhở lẻ #${le})`);
    const r = tl.traLai(tvv, { violationId: n1, lyDo: 'Cần ghi rõ bài nào chưa làm' }); xoaNho();
    tl.giuNguyenTraLai(loadPrincipal(gvbm.userId), r.id, { traLoi: 'Bài Writing tuần 2 chưa nộp' }); xoaNho();
    assert(JSON.stringify(mo(e.sid)) === goc, 'trả lại rồi gửi lại: việc đổi');
    const lan = xu.xacNhanXuLy(gvcn, e.sid, { violationIds: [v, n1], performedOn: D, performerName: null, note: 'Nhắc HV D35B' }).id as number; xoaNho();
    assert(mo(e.sid).map((h) => h.vp).join() === String(n2), `vào lần xử lý mà chưa rời việc: ${JSON.stringify(mo(e.sid))}`);
    xu.hoanTacXuLy(gvcn, lan); xoaNho();
    assert(JSON.stringify(mo(e.sid)) === goc, `Hoàn tác: ${JSON.stringify(mo(e.sid))}`);
    const lan2 = xu.xacNhanXuLy(gvcn, e.sid, { violationIds: [v, n1], performedOn: D, performerName: null, note: 'Nhắc HV D35B' }).id as number; xoaNho();
    xu.thuHoiXuLy(gvcn, lan2, { lyDo: 'GVCN ghi nhầm cho HV', baoLai: false }); xoaNho();
    ghi(e.sid);
    assert(mo(e.sid).map((h) => h.vp).join() === String(n2), `thu hồi mà nhắc nhở cũ vào lại việc: ${JSON.stringify(mo(e.sid))}`);
    const id = mo(e.sid)[0].id;
    bp.ghiKetQuaBaoPh(tvv, { viecIds: [id], ketQua: 'da_bao', ghiChu: 'Đã gọi PH' }, { traVe: false }); xoaNho();
    assert(!mo(e.sid).length && one('SELECT trang_thai t FROM viec_bao_ph WHERE id = ?', id).t === 'xong', 'TVV không hoàn thành được');
  });

  check('35B-4 · nhắc nhở cũ không có việc đang mở → Lịch sử; còn việc mở → "Vi phạm đang chờ" ở hồ sơ HV và ở danh sách thêm vào lần xử lý', () => {
    const x = { loai: 'vi-pham', trangThai: 'da_ghi_nhan', chiNhac: true, ngay: '2026-12-24', ngayGhi: '2026-12-24' };
    assert(d.viPhamDangCho({ ...x, nhacPh: null }, '2026-12-26') === false && d.viPhamDangCho(x, '2026-12-26') === false, 'không có việc');
    assert(d.viPhamDangCho({ ...x, nhacPh: { trangThai: 'mo' } }, '2026-12-26') === true && d.viPhamDangCho({ ...x, nhacPh: { trangThai: 'xong' } }, '2026-12-26') === false, 'việc mở / việc xong');
    assert(d.viPhamDangCho({ ...x, chiNhac: false }, '2026-12-26') === true, 'vi phạm thường đã ghi nhận vẫn chờ 15 ngày');
    const e = emMoi(), co = ghi(e.sid, true), le = ghi(e.sid, true), v = ghi(e.sid), chua = ghi(e.sid); viecNhacCu(e.sid, [co], D);
    const lan = xu.xacNhanXuLy(gvcn, e.sid, { violationIds: [v], performedOn: D, performerName: null, note: 'Nhắc HV D35B' }).id as number; xoaNho();
    const ho = xu.yThucHocVien(gvcn, e.sid, { phamVi: 'tat-ca' }).dongThoiGian as any[]; xoaNho();
    const them = xu.xemXuLy(gvcn, lan).chuaXuLy as any[]; xoaNho();
    for (const [ten, ds] of [['hồ sơ', ho.filter((y) => y.loai === 'vi-pham')], ['thêm vào lần', them]] as const) {
      const cho = (id: number) => !!ds.find((y: any) => y.id === id)?.dangCho;
      assert(cho(co) && !cho(le) && cho(chua), `${ten}: ${JSON.stringify(ds.map((y: any) => [y.id, y.dangCho]))}`);
    }
  });

  check('35B-5 · màn: form ghi vi phạm không còn công tắc, không gửi `chiNhac`; menu, nút, hướng dẫn chỉ còn "Vi phạm"; dòng cũ và ô lọc ở Hồ sơ HV giữ "Nhắc nhở"', () => {
    const f = readFileSync('web/src/modules/yThuc/RecordViolationPanel.tsx', 'utf8');
    assert(!/BoLocDoan|setChiNhac|Thêm nhắc nhở/.test(f), 'còn công tắc / chữ nhắc nhở ở form ghi');
    assert(!/api\.(post|patch)[^\n]*chiNhac|idempotencyKey, chiNhac/.test(f), 'form còn gửi chiNhac');
    const tep = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? tep(path.join(dir, x.name)) : /\.tsx?$/.test(x.name) ? [path.join(dir, x.name)] : []));
    const con = [...tep('web/src'), ...tep('shared')].filter((p) => /Vi phạm \/ Nhắc nhở/.test(readFileSync(p, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')));
    assert(!con.length, `còn "Vi phạm / Nhắc nhở": ${con.join(', ')}`);
    const anh = tep('shared/i18n/en').filter((p) => /(Violation|Incident) \/ Reminder/.test(readFileSync(p, 'utf8')));
    assert(!anh.length, `bản Anh còn "/ Reminder": ${anh.join(', ')}`);
    assert(/'Nhắc nhở'/.test(readFileSync('web/src/modules/yThuc/DongViPham.tsx', 'utf8')) && /key: 'nhac-nho'/.test(readFileSync('web/src/modules/yThuc/StudentYThucSection.tsx', 'utf8')), 'mất nhãn dòng cũ / ô lọc');
  });

  check('35B-6 · nút, thẻ duyệt, câu lỗi, hướng dẫn: "Không nâng bậc VP"; bản Anh có khoá mới', () => {
    const lay = (f: string) => readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const f of ['web/src/modules/yThuc/XacNhanXuLyPanel.tsx', 'server/src/duyet/loaiYeuCau.ts', 'server/src/yThuc/xuLy.ts', 'server/src/yThuc/trangThai.ts', 'shared/huongDan/ql.ts']) {
      const s = lay(f);
      assert(s.includes('Không nâng bậc VP') && !/['\s]Không nâng(?! bậc VP)/.test(s), `${f}: ${s.match(/.{20}Không nâng(?! bậc VP).{20}/)?.[0] ?? 'thiếu chữ mới'}`);
    }
    assert(i18n.dichMau('en', 'Không nâng bậc VP') === 'Keep level' && i18n.dichMau('en', 'Không nâng bậc VP · RP 1.2').startsWith('Keep level · '), 'bản Anh');
  });

  check('35B-7 · loại PA tên "Kèm 1-1 với GV", PA quy chế "Kèm 1-1 · đến …"; PA cũ và lịch sử giữ câu đã ghi, vẫn dịch được; câu mẫu cũ vẫn nhận ra', () => {
    assert(d.INTERVENTION_KIND_LABEL.tutor === 'Kèm 1-1 với GV' && d.tenPaViecTiep('tutor', null) === 'Kèm 1-1 với GV', d.INTERVENTION_KIND_LABEL.tutor);
    assert(d.academicSupportFor(2, 3).description === 'Kèm 1-1 · đến MT3' && d.academicSupportFor(3, 3).description === 'Kèm 1-1 · đến lúc thi', d.academicSupportFor(2, 3).description);
    assert(d.tenPaGon('Kèm 1-1 · đến MT3') === 'Kèm 1-1' && d.tenPaGon('Tutor · đến MT3') === 'Tutor', 'tên gọn');
    const buoc = [1, 2, 3].map((n) => sos.stepsFor(n, 3).find((x: any) => x.key === 'academic').detail).join(' | ');
    assert(!/Tutor/.test(buoc) && buoc.startsWith('Kèm 1-1 với GV cho đến lần mock 2'), buoc);
    assert(d.tenPaViecTiep('tutor', 'Học Tutor Reading, luyện True / False') === 'Học Tutor Reading, luyện True / False', 'câu GV gõ bị đổi');
    assert(d.laCauMauPaCu('Học Tutor Reading 1–1, 2 buổi / tuần, đến MT kế tiếp.'), 'câu mẫu cũ');
    for (const [vi, en] of [['Kèm 1-1 với GV', '1-on-1 with teacher'], ['Kèm 1-1', '1-on-1'], ['Kèm 1-1 · đến MT3', '1-on-1 · to MT3'], ['Kèm 1-1 · đến lúc thi', '1-on-1 · until the exam'],
      ['Học Tutor', 'Tutoring'], ['Tutor · đến MT3', 'Tutor · to MT3'], ['Tutor · đến lúc thi', 'Tutor · until the exam']]) assert(i18n.dichMau('en', vi) === en, `${vi} → ${i18n.dichMau('en', vi)}`);
  });

  check('35B-8 · kiểm sau khởi tạo: bản cấu hình Phương án đang dùng còn tên "Học Tutor" → một dòng cảnh báo, không tính là lỗi; đã đổi tên hoặc chưa có bản nào → không cảnh báo', () => {
    const canh = () => { const r = kiem.kiemSauInit(conn); return { n: r.dong.filter((x: string) => x.includes('Học Tutor')).length, loi: r.loi.join() }; };
    const truoc = canh();
    assert(truoc.n === 0, 'chưa có bản cấu hình mà cảnh báo');
    const luu = (ten: string) => { const l = JSON.parse(JSON.stringify(d.cauHinhGoc().phuong_an)); l.muc.find((m: any) => m.ma === 'tutor').ten = ten;
      conn.prepare("INSERT INTO cau_hinh_phien_ban (id, loai, du_lieu, tao_luc) VALUES ((SELECT MAX(COALESCE(MAX(id), 1), 1) + 1 FROM cau_hinh_phien_ban), 'phuong_an', ?, ?)").run(JSON.stringify(l), D); };
    conn.exec('SAVEPOINT d35b8');
    try {
      luu('Học Tutor'); const sau = canh();
      assert(sau.n === 1 && sau.loi === truoc.loi, `cảnh báo ${sau.n} dòng · lỗi "${sau.loi}"`);
      luu('Kèm 1-1 với GV');
      assert(canh().n === 0, 'bản đang dùng đã đổi tên mà còn cảnh báo');
    } finally { conn.exec('ROLLBACK TO d35b8'); conn.exec('RELEASE d35b8'); xoaNho(); }
  });

  check('35B-9 · hướng dẫn Cuối khoá: tích HV cần chốt rồi bấm Chốt, HV không tích vẫn Chưa chốt; có bản Anh', () => {
    const s = readFileSync('shared/huongDan/ql.ts', 'utf8');
    const cau = [...s.matchAll(/'([^']*Tích HV cần chốt[^']*)'/g)].map((x) => x[1]);
    assert(cau.length === 2 && cau.every((x) => /không tích thì vẫn Chưa chốt/.test(x)), JSON.stringify(cau));
    for (const x of cau) assert(!/[àáảãạăâèéẻẽẹêìíỉĩịòóỏõọôơùúủũụưđ]/i.test(i18n.dichMau('en', x)), `thiếu bản Anh: ${x}`);
  });
}
