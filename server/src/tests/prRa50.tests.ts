/**
 * PHÉP KIỂM PR-50 (N269 ①–⑬, chủ SP 18/12) — mọi ca ghi chạy trong giao dịch cuộn lại:
 *  ① việc chính SOS Hoàn thành tay → việc con của người bấm khép trong dữ liệu, Hoàn tác mở lại · ② việc tay đã xong có ngày + người
 *  ③ TVV / GV bộ môn mở việc Ý thức qua Tuyến = chỉ đọc · ④ 409 daChot → "Tải lại" · ⑤ số đầu nhóm Phương án · ⑥ việc con dưới SOS không bắt người + hạn
 *  ⑦ chuông thu hồi cho người lập · ⑧ Khôi phục lần đã thu hồi · ⑨ chuyển lớp không báo Head việc Ý thức · ⑩ chuyển lớp cuối khoá giữ hạn cũ
 *  ⑪ Bàn giao đếm theo lớp đích (N261) · ⑫ HV vào rồi rời lớp · ⑬ câu chặn trang
 */
import { emailThu } from '../seed/emailThu.ts';

export async function runPrRa50Tests(t: any) {
  const { check, assert, conn, TODAY, P, addDays, classId } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const intake: any = await import('../classes/intake.ts');
  const bg: any = await import('../classes/banGiao.ts');
  const mt: any = await import('../worklist/mgmttasks.ts');
  const sc: any = await import('../yThuc/sosCha.ts');
  const ty: any = await import('../yThuc/tuyen.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  console.log('\nPR-50 · N269 ①–⑬');

  const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
  const doc = (f: string) => fs.readFileSync(path.join(REPO, f), 'utf8').replace(/\r/g, '');
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const run = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const thu = (fn: () => void) => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const ma = (fn: () => unknown): number => { try { xoaNho(); fn(); return 200; } catch (e: any) { return e?.status ?? 500; } finally { xoaNho(); } };

  check('R50-1 · việc chính SOS Hoàn thành tay: việc con của người bấm khép trong dữ liệu (Tuyến ✓ "theo việc chính", hết nhắc ở /my-work); việc con người khác giữ; Hoàn tác mở lại', () => thu(() => {
    const KV = JSON.stringify(d.KHONG_VIEC_GVCN_SOS);
    const DK = `x.status = 'pending' AND x.phu_trach_id IS NULL AND x.kind NOT IN (SELECT value FROM json_each(?))`;
    const luot = one(`SELECT x.attempt_id AS id FROM sos_coordination_actions x LEFT JOIN viec_sos_cha vc ON vc.attempt_id = x.attempt_id
        WHERE ${DK} AND vc.xong_luc IS NULL AND NOT EXISTS (SELECT 1 FROM yeu_cau_duyet y WHERE y.doi_tuong_id = x.id AND y.trang_thai = 'cho')
        ORDER BY x.attempt_id LIMIT 1`, KV)?.id as number;
    assert(luot, 'seed: cần lượt SOS có việc con GVCN đang mở, việc chính chưa Hoàn thành');
    const pt = sc.chaCuaLuot([luot], P.admin).get(luot)?.phuTrach?.id as number;
    assert(pt && pt !== P.admin.userId, `phụ trách việc chính: ${pt}`);
    const cua = one(`SELECT x.id FROM sos_coordination_actions x WHERE x.attempt_id = ? AND ${DK} ORDER BY x.id LIMIT 1`, luot, KV).id as number;
    const khac = Number(run(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, custom_name, status, created_at, phu_trach_id)
        SELECT attempt_id, student_id, 'other', 'Việc R50 giao riêng', 'pending', created_at, ? FROM sos_coordination_actions WHERE id = ?`, P.admin.userId, cua).lastInsertRowid);   // việc con giao riêng cho người khác
    const p = loadPrincipal(pt);
    const nhac = () => { xoaNho(); return mw.myWork(p, {}).items.some((i: any) => i.key === `phoi_hop_viec:${cua}` || (i.con ?? []).some((c: any) => c.key === `phoi_hop_viec:${cua}`)); };
    assert(nhac(), 'trước Hoàn thành: việc con của người giữ có trong /my-work');
    sc.hoanThanhCha(p, luot, {});
    const st = (id: number) => one('SELECT status, remove_reason_code r FROM sos_coordination_actions WHERE id = ?', id);
    assert(st(cua).r === 'system_theo_cha' && st(khac).status === 'pending', `khép: ${JSON.stringify([st(cua), st(khac)])}`);
    assert(!nhac(), 'việc con đã khép vẫn nhắc ở /my-work');
    xoaNho();
    const b = ty.dungTuyen(p, { loai: 'phoi_hop', khoa: String(luot) }).buoc.find((x: any) => x.viec?.loai === 'phoi_hop' && x.viec.id === cua);
    assert(b?.trangThai === 'xong' && b.chiTiet === 'theo việc chính', `Tuyến: ${JSON.stringify(b)}`);
    xoaNho();
    sc.hoanThanhCha(p, luot, { hoanTac: true, nhanh: true });   // N273 c8: Hoàn tác trên toast mở lại việc con khép theo; "Mở lại" về sau giữ việc con (prN273d)
    assert(st(cua).status === 'pending' && st(khac).status === 'pending' && nhac(), 'Hoàn tác không mở lại đúng việc con');
  }));

  check('R50-2 · việc tay đã xong: chi tiết trả xong { ngày, người }; panel có HangHoanThanh (không trùng hàng của khung); Tuyến bước Thực hiện có ngày + người; chuông "A đã xong"', () => {
    thu(() => {
      const id = mt.createMgmtTask(P.admin, { title: 'Việc R50 thử Hoàn thành', group: 'teacher', assigneeUserId: P.mbManager.userId, due: addDays(TODAY, 3) }).id as number;
      xoaNho(); mt.updateMgmtTask(P.mbManager, id, { progress: 'done', on: TODAY });
      xoaNho();
      const v: any = mt.mgmtTaskDetail(P.admin, id);
      assert(!!v.xong?.ngay && v.xong.nguoi === P.mbManager.fullName, `việc tay đã xong: ${JSON.stringify(v.xong)}`);
      const c = one(`SELECT title FROM notifications WHERE entity_id = ? AND title LIKE ? ORDER BY id DESC LIMIT 1`, id, '%đã xong%');
      if (c) assert(d.truongTin({ kind: 'task', title: c.title }).loai === 'Xong', `chuông: ${c.title}`);
    });
    const web = doc('web/src/modules/worklist/MgmtTasksPage.tsx');
    assert(/\{data\.xong && !coHangXong && <HangHoanThanh/.test(web), 'panel việc tay có HangHoanThanh, không trùng khi khung đã vẽ');
    assert(/xongLuc/.test(doc('web/src/modules/congViec/MucViecCon.tsx')) && /cha_xb/.test(doc('server/src/worklist/tuyenChinh.ts')), 'bước Thực hiện có ngày + người');
    assert(/suKien === 'xong' \? `\$\{p\.fullName \?\? 'Ai đó'\} đã xong`/.test(doc('server/src/worklist/mgmttasks.ts')) && /\^\(\.\+\) đã xong\$/.test(doc('shared/domain/chuong.ts')), 'chuông Xong ghi người');
  });

  check('R50-3 · việc Ý thức (Xử lý · Đã thực hiện · Trả lại) qua Tuyến: người chỉ xem HV → panel chỉ đọc; GVCN / Head / người giữ bước → panel thường', () => {
    const tu = doc('server/src/yThuc/tuyen.ts');
    assert(/const VIEC_Y_THUC: ReadonlySet<string> = new Set\(\['xu_ly', 'da_thuc_hien', 'tra_lai'\]\);/.test(tu), 'tập loại việc Ý thức');
    assert(/!vaiQuanLyLam\(p, t\.cn\) && !quanYThucNho\(p, t\.em\.id\)/.test(tu) && /\(docHet && !\(VIEC_Y_THUC\.has\(b\.viec\.loai\) && chiXem\(\)\)\) \|\| b\.ids\.includes\(p\.userId\) \|\| b\.lam\.includes\(p\.userId\)/.test(tu),
      'chỉ xem → không khoá mở thường; người giữ / đã làm bước vẫn mở thường');
    assert(/\.\.\.\(!m\.coTheSua \? \{/.test(doc('web/src/modules/yThuc/DaThucHienPanel.tsx')) && /&& m\.coTheSua && <Truong nhan=\{t\('Kết quả'\)\}/.test(doc('web/src/modules/yThuc/DaThucHienPanel.tsx')),
      'mở thẳng panel Đã thực hiện không quyền sửa → chỉ Đóng, không ô Kết quả');
  });

  check('R50-4 · lưu kỳ PA trùng (409 daChot): câu "Kỳ này đã có người lưu" + "Tải lại" (tải lại Case / theo dõi / my-work), không nút Lưu thử lại', () => {
    const w = doc('web/src/modules/cases/CapNhatTuan.tsx');
    assert(/Kỳ này đã có người lưu/.test(w) && /Tải lại/.test(w), 'câu + nút Tải lại');
    assert((w.match(/\{baoChot\}\{nutNhap\}\{nut\}|\{baoChot\}/g) ?? []).length >= 3, 'đủ 3 chỗ đặt nút');
    assert(/'\/my-work'/.test(w) && /lamMoiHoSoEm/.test(w), 'tải lại đúng phần');
    assert(/'Kỳ này đã có người lưu/.test(doc('shared/i18n/en/uiConLai.ts')), 'chuỗi tiếng Anh');
    /* PTA chốt 18/12: "Tải lại" → form mở lại theo kỳ của Case vừa tải; chữ đang gõ ở nháp trình duyệt khoá theo KỲ CŨ (không mất, không sang kỳ mới). */
    assert(/onTaiLai\?\.\(\); \};/.test(w) && /if \(!sua && progress\.trim\(\)\) traLaiO\(`ket-qua-nx:\$\{pa\.id\}:k\$\{ky\}`, progress\)/.test(w), 'Tải lại: giữ chữ kỳ cũ (cả ngoài panel Công việc) rồi gọi nơi mở form');
    assert(/const \[ky\] = useState\(pa\.cycleNo \?\? 1\);/.test(w) && /sua \? undefined : `ket-qua-nx:\$\{pa\.id\}`\);/.test(w), 'nháp Ghi khoá theo kỳ; Sửa không đọc nháp kỳ vào ô');
    /* PTA chốt [XM] 18/12: Sửa kỳ đã có người lưu → TRỌN bản đã lưu; nháp của mình không trộn, mời "Chữ bạn gõ dở · Dùng"; bấm Dùng đưa vào ô Nhận xét. */
    assert(/useNhapCho<string>\(`ket-qua-nx:\$\{pa\.id\}:k\$\{pa\.cycleNo \?\? 1\}`\)/.test(w), 'Sửa đọc nháp kỳ đó riêng (không nạp)');
    assert(/const moiDung = !!sua && !!choDung\?\.trim\(\) && choDung\.trim\(\) !== progress\.trim\(\);/.test(w), 'chỉ mời ở form Sửa, khi nháp khác bản đã lưu');
    assert(/\{moiDung && [^\n]*t\('Chữ bạn gõ dở'\)[^\n]*\n[^\n]*onClick=\{\(\) => \{ setProgress\(choDung!\); boCho\(\); \}\}>\{t\('Dùng'\)\}/.test(w), 'dòng "Chữ bạn gõ dở · Dùng" dưới ô Nhận xét, Dùng đưa chữ vào ô');
    const kp = doc('web/src/ui/KhungPanel.tsx');
    assert(/export function useNhapCho<T>\(o: string\)/.test(kp) && /docNhap(TuViec)?<T>\(khoNhap\(\), n\.viec, o(, n\.cu)?\) : undefined\) \?\? \(traLaiNgoai\.get\(o\)/.test(kp), 'useNhapCho đọc kho nháp, rồi chữ trả lại ngoài panel');
    assert(!/oCu \? traLaiNgoai/.test(kp), 'useNhap không nạp chữ trả lại theo khoá cũ');
    /* Hành vi kho nháp: nháp kỳ k1 còn sau khi form Ghi kỳ mới / Sửa mở; Sửa (khoá sua-…) không thấy nó; Dùng (bỏ) xoá đúng khoá đó. */
    const kho = new Map<string, string>(); const k = { getItem: (x: string) => kho.get(x) ?? null, setItem: (x: string, v: string) => { kho.set(x, v); }, removeItem: (x: string) => { kho.delete(x); } };
    const V = 'gop:kq-pa:case:27:u46';
    d.ghiNhap(k, V, 'ket-qua-nx:9:k1', 'chữ B gõ dở', false);
    assert(d.docNhap(k, V, 'ket-qua-nx:sua-77') === undefined, 'form Sửa không tự nạp nháp kỳ');
    assert(d.docNhapChuyen(k, V, 'ket-qua-nx:9:k2', 'ket-qua-nx:9') === undefined, 'form Ghi kỳ mới không thấy chữ kỳ cũ');
    assert(d.docNhap(k, V, 'ket-qua-nx:9:k1') === 'chữ B gõ dở', 'nháp kỳ cũ còn (để mời Dùng)');
    d.ghiNhap(k, V, 'ket-qua-nx:9:k1', null, true);
    assert(d.docNhap(k, V, 'ket-qua-nx:9:k1') === undefined, 'Dùng xong bỏ nháp kỳ cũ');
    d.ghiNhap(k, V, 'ket-qua-nx:9:k2', 'kỳ chưa ai lưu', false);
    assert(d.docNhapChuyen(k, V, 'ket-qua-nx:9:k2', 'ket-qua-nx:9') === 'kỳ chưa ai lưu', 'kỳ chưa ai lưu: form Ghi nạp nháp thẳng');
    const cp = doc('web/src/modules/cases/CasePanel.tsx');
    assert(/key=\{ketThucMt \? 'ket-thuc-mt' : taiLaiKy != null && \(iv\.cycleNo \?\? 1\) !== taiLaiKy \? `ghi:k\$\{iv\.cycleNo \?\? 1\}` : 'ghi'\}[^\n]*onTaiLai=\{\(\) => setTaiLaiKy\(iv\.cycleNo \?\? 1\)\}/.test(cp), 'form mở lại một lần theo kỳ mới sau Tải lại');
    assert(/setForm\(null\); setTaiLaiKy\(null\);/.test(cp), 'đóng form → về giữ kỳ lúc mở (N03)');
    /* PR-50b (N270, bấm thử TC-5): PA Tutor ghi nhận xét ở dòng Tutor (không có ô Nhận xét) — "Tải lại" giữ các dòng theo kỳ cũ, Sửa mời "Dùng". */
    assert(/if \(!sua && coBuoi && buoi\.some\(\(x\) => x\.nhanXet\.trim\(\)\)\) traLaiO\(`\$\{khoaBuoi\}\$\{ky\}`, buoi\); onTaiLai\?\.\(\); \};/.test(w), 'Tải lại: giữ dòng Tutor đang gõ (kỳ cũ)');
    assert(/useNhapCho<BuoiTutor\[\]>\(`\$\{khoaBuoi\}\$\{pa\.cycleNo \?\? 1\}`\)/.test(w) && /const moiDungBuoi = !!sua && /.test(w), 'Sửa đọc dòng Tutor gõ dở của kỳ đó, chỉ mời ở form Sửa');
    assert(/\{moiDungBuoi && [^\n]*t\('Chữ bạn gõ dở'\)[^\n]*\n[^\n]*onClick=\{\(\) => \{ setBuoi\(choBuoi!\); boChoBuoi\(\); \}\}>\{t\('Dùng'\)\}/.test(w), 'Dùng đưa dòng Tutor gõ dở vào form');
  });

  check('R50-5 · dòng gộp chỉ gồm việc Phương án / Kết quả PA = MỘT đơn vị đếm; dòng gộp khác như cũ', () => {
    const c = (key: string, sid: number, group: string, urgency = 'soon') => ({ key, studentId: sid, urgency, group, due: null });
    const pa = { key: 'gop:pa', studentId: null, urgency: 'soon', con: [c('a', 1, 'no_plan'), c('b', 2, 'xac_nhan_pa', 'overdue'), c('c', 3, 'ghi_ket_qua_pa')] };
    const r = d.donViDem([pa]);
    assert(r.length === 1 && r[0].key === 'b', `PA gộp = 1 (gấp nhất): ${r.map((x: any) => x.key)}`);
    const motEm = { key: 'gop:pa1', studentId: null, urgency: 'soon', con: [c('a', 1, 'ghi_ket_qua_pa'), c('b', 1, 'ghi_ket_qua_pa')] };
    assert(d.donViDem([motEm]).length === 1, 'một HV nhiều PA = 1');
  });

  check('R50-6 · việc con dưới SOS / Ý thức (chaLoai) không bắt Người nhận + Hạn (giữ hành vi)', () => {
    const m = doc('server/src/worklist/mgmttasks.ts');
    /* N273 c16: chỉ việc chính (`goc` = không parentTaskId, không chaLoai) bắt người + hạn — việc con lấy theo việc chính. */
    assert(/const goc = !input\.parentTaskId && \(input\.chaLoai == null/.test(m) && /if \(goc && \(input\.cuaApi \|\| input\.viecCon !== undefined \|\| !canSeeBoard\(p\)\)\) \{/.test(m), 'việc con có chaLoai không vào nhánh bắt người + hạn');
  });

  /* ⑦ ⑧: dựng HV + vi phạm + lần xử lý như LUAT-5. */
  let dem = 0;
  const moiEm = (): number => {
    const ten = `R50 HV ${++dem}-${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: classId('MB FT 101'), rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `r50-${ten}` });
    const st = one('SELECT id FROM students WHERE full_name = ?', ten);
    boLichTuTao(conn, one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", st.id).id);
    return st.id as number;
  };
  const xuLyMoi = (sid: number) => {
    const v = viol.recordViolation(P.w1Teacher, { studentId: sid, category: 'homework', ten: 'Không làm bài', occurredOn: addDays(TODAY, -1) }).violation.id;
    return xu.xacNhanXuLy(P.coreTeacher, sid, { violationIds: [v], performedOn: TODAY, performerName: 'Cô Thu', note: 'Đã gọi điện và gửi report cho gia đình' }).id as number;
  };
  const chuong = (uid: number, id: number) => one('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND dedup_key = ?', uid, `yt-thu-hoi:${id}`).n as number;

  check('R50-7 · Head thu hồi lần xử lý GVCN lập → chuông "biết" cho người lập; tự thu hồi thì không; Hoàn tác xoá chuông', () => thu(() => {
    const sid = moiEm(); const id = xuLyMoi(sid);
    xoaNho(); xu.thuHoiXuLy(P.mbManager, id, { lyDo: 'Ghi nhầm học viên' });
    assert(chuong(P.coreTeacher.userId, id) === 1, 'người lập nhận chuông');
    const sid2 = moiEm(); const id2 = xuLyMoi(sid2);
    xoaNho(); xu.thuHoiXuLy(P.coreTeacher, id2, { lyDo: 'Ghi nhầm học viên' });
    assert(chuong(P.coreTeacher.userId, id2) === 0, 'tự thu hồi: không chuông');
  }));

  check('R50-8 · "Khôi phục" lần đã thu hồi: GVCN về như cũ (done, chuông rút, thẻ giữ lịch sử); lần chưa thu hồi 409; GVBM 403', () => thu(() => {
    const sid = moiEm(); const id = xuLyMoi(sid);
    xoaNho(); xu.thuHoiXuLy(P.mbManager, id, { lyDo: 'Ghi nhầm học viên' });
    xoaNho();
    assert(xu.xemXuLy(P.coreTeacher, id).coTheKhoiPhuc === true, 'GVCN thấy Khôi phục');
    assert(ma(() => xu.khoiPhucThuHoi(P.w1Teacher, id)) === 403, 'GVBM 403');
    xoaNho(); const v = xu.khoiPhucThuHoi(P.coreTeacher, id);
    assert(one('SELECT status FROM discipline_measures WHERE id = ?', id).status === 'done' && v.coTheKhoiPhuc !== true, 'về done');
    assert(chuong(P.coreTeacher.userId, id) === 0, 'chuông thu hồi rút');
    assert(one(`SELECT COUNT(*) AS n FROM yeu_cau_duyet WHERE loai = 'thu_hoi_y_thuc' AND doi_tuong_id = ? AND trang_thai = 'tu_dong'`, id).n === 1, 'thẻ thu hồi giữ làm lịch sử');
    assert(ma(() => xu.khoiPhucThuHoi(P.coreTeacher, id)) === 409, 'khôi phục lần nữa 409');
    assert(/khoi-phuc/.test(doc('server/src/routes/index.ts')) && /Khôi phục/.test(doc('web/src/modules/yThuc/XemXuLyPanel.tsx')), 'route + nút');
  }));

  check('R50-9 · chuyển lớp: Head chỉ nhận "chuyển vào" khi đổi chi nhánh (nhóm bo) — không tin việc Ý thức ở lại (giữ hành vi)', () => {
    const l = doc('server/src/classes/luatLoTrinh.ts');
    const khoi = l.slice(l.indexOf('export function thongBaoChuyenVao'), l.indexOf('\n}\n', l.indexOf('export function thongBaoChuyenVao')));
    assert(/if \(doiChiNhanh\) \{\n\s*for \(const q of ql\)/.test(khoi) && (khoi.match(/notify\(/g) ?? []).length === 2 && !/ở lại/.test(khoi), 'không tin Ý thức ở lại cho Head');
  });

  /* N273 c14 (chủ SP 18/12) thay N269 ⑩: chuyển lớp mọi kiểu (cả cuối khoá) → hạn tính lại từ ngày vào lớp; không còn nhánh giữ hạn cũ. */
  check('R50-10 · (N273 c14) vào lớp bằng chuyển lớp, kể cả cuối khoá: hạn tính lại từ ngày vào lớp', () => {
    const R = '2026-11-02';
    const v = { id: 1, occurredOn: R, reportedOn: R, xuLy: [] };
    const han = (n: any) => d.trangThaiViPham(v, R, { homNay: R, tamDung: false, ...n }).han as string;
    const cu = han({ mocLop: null });
    const vao1 = addDays(R, 1);
    assert(han({ mocLop: vao1 }) !== cu && han({ mocLop: vao1 }) > vao1, 'hạn đặt lại từ ngày vào lớp (M-08)');
    assert(!/cuoi-khoa|cuoiKhoa/.test(doc('server/src/yThuc/trangThai.ts')) && !/giuHanCu/.test(doc('shared/domain/yThuc.ts')), 'bỏ nhánh giữ hạn cũ cuối khoá');
  });

  /* ⑪ ⑫: lớp nguồn S, hai lớp đích A, B cùng chi nhánh; HV chưa có lệnh. */
  const lop = conn.prepare(`SELECT s.id AS s, a.id AS a, b.id AS b FROM classes s JOIN classes a ON a.branch_id = s.branch_id AND a.id != s.id AND a.programme_code IS NOT NULL
      JOIN classes b ON b.branch_id = s.branch_id AND b.id NOT IN (s.id, a.id) AND b.programme_code IS NOT NULL WHERE s.programme_code IS NOT NULL LIMIT 1`).get() as any;
  const hv = conn.prepare(`SELECT id FROM students s WHERE s.status = 'active' AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop l WHERE l.student_id = s.id) ORDER BY id LIMIT 2`).all() as any[];
  const luc = new Date().toISOString(), ngay = luc.slice(0, 10);
  const lenh = (sid: number, nguon: number, dich: number, xn: boolean) => Number(run(`INSERT INTO lenh_chuyen_lop (student_id, lop_nguon_id, lop_dich_id, huong, boi_canh, tuan_bat_dau, nguoi_ra_lenh, ngay_ra_lenh, trang_thai, han_gvbm, han_gvcn, xac_nhan_luc, tao_luc)
      VALUES (?, ?, ?, 'chuyen_lop', (SELECT boi_canh FROM lenh_chuyen_lop LIMIT 1), ?, 1, ?, 'da_chuyen', ?, ?, ?, ?)`, sid, nguon, dich, ngay, ngay, ngay, ngay, xn ? luc : null, luc).lastInsertRowid);

  check('R50-11 · N261: lớp nguồn có 2 HV đi 2 lớp khác nhau — mở việc đã xong của lệnh vào A: đầu panel 1/1 (không 1/2); mở cả lớp: 2 HV; bước môn tuyến lọc theo lệnh', () => {
    if (!lop || hv.length < 2) { console.log('    (bỏ qua: DB không đủ lớp / HV dựng tình huống)'); return; }
    thu(() => {
      const lA = lenh(hv[0].id, lop.s, lop.a, true);
      lenh(hv[1].id, lop.s, lop.b, false);
      xoaNho();
      const mo = bg.phieuBanGiao(loadPrincipal(1), { lopNguonId: lop.s, chon: lA });
      assert(mo.tong === 1 && mo.daXacNhan === 1, `mở theo lệnh vào A: ${mo.daXacNhan}/${mo.tong}`);
      xoaNho();
      const ca = bg.phieuBanGiao(loadPrincipal(1), { lopNguonId: lop.s });
      assert(ca.tong === 2 && ca.daXacNhan === 1, `cả lớp nguồn: ${ca.daXacNhan}/${ca.tong}`);
    });
    const tu = doc('server/src/yThuc/tuyen.ts');
    assert(/v\.lenhEm\.some\(\(\[l\]\) => lenh\.has\(l\)\)/.test(tu) && /buocMon\(m, t\.lop\.id, new Set\(\[Number\(t\.khoa\)\]\), true\)/.test(tu), 'bước môn theo lệnh');
  });

  check('R50-12 · HV vào A→B rồi rời B→C: lệnh A→B bị thay (không còn việc / phiếu), B bỏ HV khỏi Đã nhận; huỷ lệnh sau → về như cũ; chữ đã ghi giữ', () => {
    assert(/CO_PHIEU_SQL\('l'\)\}   -- N268 ②/.test(doc('server/src/classes/daiChuyenLop.ts')), 'dải Đã nhận dùng CO_PHIEU_SQL');
    if (!lop || hv.length < 1) { console.log('    (bỏ qua phần DB: không đủ lớp / HV)'); return; }
    thu(() => {
      const l1 = lenh(hv[0].id, lop.s, lop.a, true);
      const biThay = () => one(`SELECT (${d.LENH_BI_THAY_SQL('l')}) AS x, (${d.CO_PHIEU_SQL('l')}) AS p FROM lenh_chuyen_lop l WHERE l.id = ?`, l1);
      assert(biThay().x === 0 && biThay().p === 1, 'chưa rời: còn phiếu');
      const l2 = lenh(hv[0].id, lop.a, lop.b, false);
      assert(biThay().x === 1 && biThay().p === 0, 'rời lớp đích: lệnh vào bị thay');
      run(`UPDATE lenh_chuyen_lop SET trang_thai = 'huy' WHERE id = ?`, l2);
      assert(biThay().x === 0, 'huỷ lệnh rời: về như cũ');
    });
  });

  check('R50-13 · câu chặn trang: ≤ 3 vai kể tên; nhiều hơn → "quản lý và bộ phận vận hành"', () => {
    const it = d.cauChanTrang(['manager', 'cx']);
    const nhieu = d.cauChanTrang(['manager', 'cx', 'scheduler', 'system_admin']);
    assert(it.startsWith('Trang này dành cho:') && nhieu === 'Trang này dành cho quản lý và bộ phận vận hành.', `${it} · ${nhieu}`);
    assert(/<KhongCoTrang cau=/.test(doc('web/src/App.tsx')) || /KhongCoTrang[^\n]*cau/.test(doc('web/src/App.tsx')), 'App dùng câu chung');
  });
}
