/**
 * ĐỢT 94 (N633, N634, chủ SP 02/01/2027): "Học Tutor" (`tutor`, PA quy chế và PA cũ) và "Kèm 1-1 với GV" (`kem_gv`, GV tự chọn) là hai phương án riêng.
 * Kế hoạch: `docs/superpowers/specs/2027-01-02-dot-94/ke-hoach.md`. Hai dòng ở Phân tích: `pr39cPhanTich` KP-4b.
 */
import { emailThu } from '../seed/emailThu.ts';

export async function runPrDot94Tests(t: any) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays, classId } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const i18n: any = await import('../../../shared/i18n/index.ts');
  const cases: any = await import('../cases/cases.ts');
  const doiPa: any = await import('../cases/doiPa.ts');
  const buocSos: any = await import('../cases/sos.ts');
  const duyet: any = await import('../duyet/yeuCau.ts');
  const svc: any = await import('../platform/cauHinhCaseSos.ts');
  const intake: any = await import('../classes/intake.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { moDomGia } = await import('./domGia.ts');
  console.log('\nĐợt 94 · Học Tutor và Kèm 1-1 với GV là hai phương án');

  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} (mong ${JSON.stringify(b)})`);
  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); svc.quenNhoCauHinh(); } };
  const ma400 = (fn: () => unknown): string => { try { fn(); return 'không chặn'; } catch (e: any) { return `${e.status} ${e.message}`; } };
  const TUTOR = 'Học Tutor', KEM = 'Kèm 1-1 với GV';

  let seq = 0;
  const caseMoi = (): number => {
    const ten = `D94 HV ${++seq}`;
    intake.commitIntake(P.admin, { classId: classId('MB FT 101'), rows: [{ fullName: ten, target: 6.5, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `d94-${seq}` });
    const sid = (conn.prepare('SELECT id FROM students WHERE full_name = ?').get(ten) as any).id;
    return cases.reportIssue(P.lrTeacher, { studentId: sid, topic: 'listening', primaryCode: d.issuesForTopic('listening')[0].code, title: 'Listening · thử', summary: 'HV bỏ sót số ở Section 2.', idempotencyKey: `d94-c-${seq}` }).id;
  };
  const paCua = (caseId: number) => conn.prepare('SELECT * FROM case_interventions WHERE case_id = ? ORDER BY id').all(caseId) as any[];
  const them = (caseId: number, kind: string, o: any = {}): number => {
    cases.recordIntervention(P.lrTeacher, caseId, { kind, description: 'Hai buổi mỗi tuần, chữa Section 2', status: 'started', startedDate: TODAY, ...o });
    return paCua(caseId).at(-1).id;
  };
  const ghi = (ivId: number, o: any = {}): number => {
    cases.updateResult(P.lrTeacher, ivId, { decision: 'keep', outcome: 'partial', note: 'HV nghe số đúng nhiều hơn', ...o }, { boQuaKy: true });
    return (conn.prepare('SELECT MAX(id) id FROM case_followups WHERE intervention_id = ?').get(ivId) as any).id;
  };
  const anh = (caseId: number) => JSON.stringify(paCua(caseId).map((r) => ({ ...r, updated_at: null, nhap_ket_qua: null })));

  // ---------------------------------------------------------------- tên
  check('94-1 · `tutor` tên "Học Tutor" (chỗ hẹp "Tutor"), `kem_gv` tên "Kèm 1-1 với GV"; PA quy chế tạo lúc còn tên cũ cũng hiện "Tutor"; bản Anh', () => {
    bang([d.tenLoaiPa('tutor'), d.tenLoaiPa('tutor', null), d.tenLoaiPa('kem_gv'), d.INTERVENTION_KIND_LABEL.kem_gv], [TUTOR, TUTOR, KEM, KEM], 'tên loại');
    bang([d.academicSupportFor(2, 3).description, d.academicSupportFor(3, 3).description], ['Tutor · đến MT3', 'Tutor · đến lúc thi'], 'PA quy chế');
    bang([d.tenPaGon('Kèm 1-1 · đến MT3'), d.tenPaGon('Kèm 1-1 · đến lúc thi'), d.tenPaGon('Tutor · đến MT3'), d.tenPaGon('Kèm 1-1 với GV · đến MT3'), d.tenPaGon('Kèm 1-1 · Reading')],
      ['Tutor', 'Tutor', 'Tutor', KEM, 'Kèm 1-1 · Reading'], 'tên gọn');
    const buoc = [1, 2, 3].map((n) => buocSos.stepsFor(n, 3).find((x: any) => x.key === 'academic').detail);
    assert(buoc.every((x: string) => x.startsWith(TUTOR)), buoc.join(' | '));
    for (const [vi, en] of [[TUTOR, 'Tutoring'], [KEM, '1-on-1 with teacher'], ['Giữ Học Tutor', 'Keep Tutoring'], ['Giữ Kèm 1-1 với GV', 'Keep 1-on-1 with teacher'], ['Kèm 1-1 · đến MT3', '1-on-1 · to MT3'], ['đang chạy', 'running']])
      bang(i18n.dichMau('en', vi), en, vi);
  });

  check('94-2 · `kem_gv` đứng ngay sau `tutor`, GV tự làm, có người dạy, đếm số buổi, không có dòng Tutor; không mốc SOS nào sinh nó', () => {
    bang(d.interventionKindsFor().selfServe, ['self_study', 'tutor', 'kem_gv', 'teaching_adjust', 'extra_homework'], 'thứ tự');
    bang([d.isProposalKind('kem_gv'), d.coSoBuoi('kem_gv'), d.coNguoiDay('kem_gv'), d.coSoBuoiKy({ kind: 'kem_gv' }), d.canBuoiTutor({ kind: 'kem_gv' }), d.canBuoiTutor({ kind: 'tutor' })], [false, true, true, true, false, true], 'cách chạy');
    const sinh = new Set<string>();
    for (let n = 1; n <= 6; n++) for (const s of [1, 2, 3]) for (const r of [null, 'RF']) sinh.add(d.academicSupportFor(n, s, r).kind);
    bang([...sinh].sort(), ['self_study', 'tutor'], 'PA quy chế');
    const pa = (id: number, loai: string) => ({ id, loai, quyChe: false, mocQuyChe: null, mocNgay: null }), q = { loai: 'tutor', mocQuyChe: 'until_next_mt' };
    bang([d.chonSanPa([pa(1, 'kem_gv')], q, TODAY).chon, d.canHeadDuyetGiu([pa(1, 'kem_gv')], q), d.canHeadDuyetGiu([pa(1, 'tutor')], q)], ['them', true, false], 'Chọn PA theo quy chế: hai loại khác nhau');
  });

  // ---------------------------------------------------------------- máy chủ
  check('94-3 · thêm PA `kem_gv` rồi ghi kết quả: số buổi, người dạy trống được; người dạy ghi được, không đòi dòng Tutor', () => thu(() => {
    const c = caseMoi(), iv = them(c, 'kem_gv', { soBuoi: 8 });
    bang(paCua(c).map((x) => [x.kind, x.status, x.so_buoi]), [['kem_gv', 'started', 8]], 'PA');
    const kq = (f: number) => { const x = conn.prepare('SELECT so_buoi, phu_trach_user_id AS n FROM case_followups WHERE id = ?').get(f) as any; return [x.so_buoi, x.n]; };
    bang(kq(ghi(iv)), [null, null], 'trống');
    bang(kq(ghi(iv, { soBuoi: 2, nguoiDay: { performerUserId: P.lrTeacher.userId } })), [2, P.lrTeacher.userId], 'có số buổi, người dạy');
    const x = cases.caseDetail(P.lrTeacher, c).interventions[0];
    bang([x.kind, x.daDay], ['kem_gv', 2], 'đã dạy');
  }));

  check('94-4 · Thay PA: Tutor → Kèm 1-1, và Tutor → Tutor cùng nội dung: PA cũ khép, PA mới chạy, không gộp; Hoàn tác về đúng như cũ', () => thu(() => {
    for (const kind of ['kem_gv', 'tutor']) {
      const c = caseMoi(), iv = them(c, 'tutor'), truoc = anh(c);
      const f = ghi(iv, { soBuoi: 0, decision: 'replace', decisionNote: 'HV đổi lịch', newPlan: { kind, description: 'Hai buổi mỗi tuần, chữa Section 2' } });
      const ds = paCua(c);
      bang([ds.length, ds[0].status, ds[0].closed_reason, ds[0].superseded_by === ds[1]?.id, ds[1]?.kind, ds[1]?.status], [2, 'completed', 'superseded', true, kind, 'started'], `thay bằng ${kind}`);
      cases.hoanTacKetQua(P.lrTeacher, f);
      bang(anh(c), truoc, `hoàn tác ${kind}`);
    }
  }));

  check('94-5 · Đề xuất PA khác của PA quy chế Tutor: chính nó thì 400, Kèm 1-1 thì gửi Head; Chờ duyệt ghi đúng từng loại', () => thu(() => {
    const c = caseMoi(), iv = them(c, 'tutor');
    conn.prepare(`UPDATE case_interventions SET preset = 1, confirmed_at = ?, moc_quy_che = 'until_next_mt', followup_due = ? WHERE id = ?`).run(new Date().toISOString(), addDays(TODAY, 60), iv);
    const gui = (kind: string) => doiPa.deXuatDoiPa(P.lrTeacher, iv, { kind, description: 'GV dạy riêng hai buổi mỗi tuần', lyDo: 'HV cần GV của lớp kèm thêm' });
    assert(/^400 .*khác loại/.test(ma400(() => gui('tutor'))), ma400(() => gui('tutor')));
    gui('kem_gv');
    const moi = paCua(c).at(-1); xoaNho();
    const the = duyet.hopChoDuyet(P.mbManager).the.find((x: any) => x.loai === 'de_xuat_pa' && x.tieuDe.includes('Listening') && JSON.stringify(x).includes('GV dạy riêng hai buổi'));
    assert(moi.kind === 'kem_gv' && the, `thẻ: ${moi.kind}`);
    const chu = JSON.stringify(the);
    assert(chu.includes(KEM) && chu.includes(TUTOR) && the.phu?.split(' · ')[0] === 'Kèm 1-1', chu);
    bang(d.tenTheYc({ loai: 'de_xuat_pa', nhanLoai: '', tieuDe: 'Đề xuất PA · Listening', phu: 'Tutor · MT2' }), ['Đề xuất PA', 'Listening', 'MT2'], 'tên thẻ không lặp loại PA');
  }));

  // ---------------------------------------------------------------- cấu hình đã lưu từ trước
  check('94-6 · bản Phương án lưu từ trước thiếu `kem_gv`: đọc ra có ngay sau Học Tutor, tên cũ "Kèm 1-1 với GV" của `tutor` đọc là "Học Tutor"; Lưu, Hoàn tác, Khôi phục, trang cũ gửi lên đều chạy; dòng đã lưu không đổi', () => thu(() => {
    const cu = JSON.parse(JSON.stringify(d.cauHinhGoc().phuong_an));
    cu.muc = cu.muc.filter((m: any) => m.ma !== 'kem_gv');
    cu.muc.find((m: any) => m.ma === 'tutor').ten = KEM;
    const chuCu = JSON.stringify(cu), id0 = 900001;
    conn.prepare(`INSERT INTO cau_hinh_phien_ban (id, loai, du_lieu, tao_luc) VALUES (?, 'phuong_an', ?, ?)`).run(id0, chuCu, TODAY);
    xoaNho(); svc.quenNhoCauHinh();
    const nay = () => d.cauHinh('phuong_an').du_lieu.muc.slice(0, 3).map((m: any) => [m.ma, m.ten, m.nguoiDay, m.soBuoi]);
    const MONG = [['self_study', 'Xếp tự học', false, true], ['tutor', TUTOR, true, true], ['kem_gv', KEM, true, true]];
    bang(nay(), MONG, 'đọc bản cũ');
    bang([d.tenLoaiPa('tutor', id0), d.tenLoaiPa('kem_gv', id0)], [TUTOR, KEM], 'PA ghi theo bản cũ');
    const sua = JSON.parse(JSON.stringify(d.cauHinh('phuong_an').du_lieu)); sua.muc.find((m: any) => m.ma === 'extra_homework').ten = 'Bài tập thêm';
    const a = svc.luuCauHinh(P.admin, 'phuong_an', { duLieu: sua, tuPhienBan: id0 });
    bang(a.nhatKy[0].thayDoi.length, 1, 'chỉ một thay đổi');
    const b = svc.luuCauHinh(P.admin, 'phuong_an', { khoiPhucTu: id0, tuPhienBan: a.phuong_an.id });
    bang([nay(), d.tenLoaiPa('extra_homework')], [MONG, 'Tăng cường bài tập'], 'khôi phục bản cũ');
    const trang = JSON.parse(chuCu); trang.muc.find((m: any) => m.ma === 'extra_homework').ten = 'Thêm bài';
    svc.luuCauHinh(P.admin, 'phuong_an', { duLieu: trang, tuPhienBan: b.phuong_an.id });
    bang([nay(), d.tenLoaiPa('extra_homework')], [MONG, 'Thêm bài'], 'trang mở từ trước gửi bản thiếu');
    bang((conn.prepare('SELECT du_lieu FROM cau_hinh_phien_ban WHERE id = ?').get(id0) as any).du_lieu, chuCu, 'dòng đã lưu');
    /* Quản trị tự đổi tên sau khi đã có hai loại thì giữ đúng chữ của Quản trị. */
    const doi = JSON.parse(JSON.stringify(d.cauHinh('phuong_an').du_lieu)); doi.muc.find((m: any) => m.ma === 'kem_gv').ten = 'GV kèm riêng'; doi.muc.find((m: any) => m.ma === 'tutor').ten = KEM;
    bang(d.gopPhuongAn(doi), doi, 'bản đã đủ mục thì giữ nguyên');
  }));

  // ---------------------------------------------------------------- màn
  const PA = (o: any = {}) => ({ id: 5, kind: 'tutor', label: TUTOR, description: 'Hai buổi mỗi tuần', performer: null, actionDue: null, cycleNo: 1, batBuoc: false, lanCuoi: false, ...o });
  const o = (g: any) => g.doc.body.querySelectorAll('[aria-label="Phương án mới"] button').map((x: any) => [x.textContent, x.hasAttribute('disabled')]);
  await checkAsync('94-7 · Kết quả PA: Thay PA có đủ loại kể cả loại đang chạy, bấm được; Đề xuất PA khác thì loại đang chạy mờ, ghi "đang chạy"; chọn nó ở Thay PA rồi sang Đề xuất thì bỏ chọn', async () => {
    const g = await moDomGia(`export { GhiKetQuaPanel } from './modules/cases/CapNhatTuan.tsx';`, { nhanh: 50 });
    await g.ve('GhiKetQuaPanel', { pa: PA(), caseId: 9, onClose: () => {}, onSaved: () => {} });
    await g.bam('Điều chỉnh'); await g.bam('Thay PA');
    bang(o(g), ['Xếp tự học', TUTOR, KEM, 'Điều chỉnh cách dạy', 'Tăng cường bài tập', 'Hỗ trợ học thuật', 'Khác'].map((x) => [x, false]), 'Thay PA');
    await g.bam(TUTOR); assert(g.tim('button', TUTOR)[0].getAttribute('aria-pressed') === 'true', 'bấm loại đang chạy mà không chọn');
    const h = await moDomGia(`export { GhiKetQuaPanel } from './modules/cases/CapNhatTuan.tsx';`, { nhanh: 50 });
    await h.ve('GhiKetQuaPanel', { pa: PA({ batBuoc: true, laMacDinh: true }), vuotLuat: true, caseId: 9, onClose: () => {}, onSaved: () => {} });
    await h.bam('Điều chỉnh'); await h.bam('Thay PA'); await h.bam(TUTOR); await h.bam('Đề xuất PA khác…');
    bang(o(h), [['Xếp tự học', false], [`${TUTOR} · đang chạy`, true], [KEM, false], ['Điều chỉnh cách dạy', false], ['Tăng cường bài tập', false]], 'Đề xuất');
    assert(!h.doc.body.querySelectorAll('[aria-label="Phương án mới"] button').some((x: any) => x.getAttribute('aria-pressed') === 'true') && !h.go1('textarea[aria-label="Nội dung"]'), 'loại mờ mà vẫn đang chọn');
  });
  await checkAsync('94-8 · form Đề xuất PA khác (Xác nhận PA, Đề xuất lại): loại của PA gốc hiện mờ, ghi "đang chạy" khi PA gốc đang chạy; chọn sẵn loại khác', async () => {
    const g = await moDomGia(`import { FormDoiPa, useDoiPa } from './modules/cases/DoiPa.tsx'; import { useLoiForm } from './ui/loiForm.tsx';
      export const Thu = ({ kind, chay }) => { const d = useDoiPa(kind); return <FormDoiPa d={d} lf={useLoiForm()} dangChay={chay} />; };`);
    const nut = () => g.doc.body.querySelectorAll('[aria-labelledby="doi-loai-tutor"] button').map((x: any) => [x.textContent, x.hasAttribute('disabled'), x.getAttribute('aria-pressed')]);
    await g.ve('Thu', { kind: 'tutor', chay: true });
    bang(nut(), [['Xếp tự học', false, 'true'], [`${TUTOR} · đang chạy`, true, 'false'], [KEM, false, 'false'], ['Điều chỉnh cách dạy', false, 'false'], ['Tăng cường bài tập', false, 'false']], 'đang chạy');
    await g.ve('Thu', { kind: 'tutor', chay: false });
    bang(nut()[1], [TUTOR, true, 'false'], 'PA gốc chưa chạy');
  });
}
