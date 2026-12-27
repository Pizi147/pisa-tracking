/**
 * PHÉP KIỂM PR-38a (N251, chủ SP 16/12 — `docs/superpowers/specs/2026-12-16-n251-panel-mot-khung/01-ra-va-ke-hoach.md`): khung panel chung tại gốc.
 *  N251a-1 ② dòng ĐÃ XONG Bước tiếp / Thi thật / Bàn giao (khung khớp đợt) mang `khungViec` như dòng đang mở
 *  N251a-2 ① `/my-work/mo`: việc đã xong mở theo khoá (cùng dòng Đã hoàn thành, kể cả cũ hơn 30 ngày)
 *  N251a-3 ① ⑤ việc giao người khác: QL chi nhánh mở được (dòng tối thiểu, panel đọc theo quyền); người ngoài 403 có lý do; khoá lạ 404
 *  N251a-4 web: không còn màn chữ "đã xong hoặc không còn"; Thi thật / Bước tiếp có Tuyến; màn con của chính việc giữ khung
 * Mọi ca đọc / chạy trong giao dịch cuộn lại.
 */
export async function runPrN251aTests(t: any) {
  const { check, assert, conn, TODAY, P, addDays } = t;
  const vx: any = await import('../phanTich/viecDaXong.ts');
  const { moViecTheoKhoa } = await import('../worklist/moViec.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  console.log('\nPR-38a · N251 khung panel chung: mở việc theo khoá, việc xong mang khung');

  const thu = (fn: () => void) => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const loi = (fn: () => unknown): { ma: number; chu: string } => { try { xoaNho(); fn(); return { ma: 200, chu: '' }; } catch (e: any) { return { ma: e?.status ?? 500, chu: String(e?.message) }; } finally { xoaNho(); } };
  const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
  const doc = (f: string) => fs.readFileSync(path.join(REPO, f), 'utf8');
  const cns = (conn.prepare('SELECT id FROM branches').all() as any[]).map((r) => r.id as number);
  const tatCa = () => [...vx.viecXongCn({ cns, khung: 'ft', tu: '2000-01-01', cuoi: '2999-12-31', homNay: TODAY }).values()].flat() as any[];

  check('N251a-1 · ② dòng đã xong Bước tiếp / Thi thật mang khungViec { loai, id = lộ trình }; Bàn giao chỉ khi khung khớp đợt', () => {
    xoaNho();
    const ds = tatCa();
    const sauThi = ds.filter((v) => v.group === 'buoc_tiep' || v.group === 'thi_that');
    assert(sauThi.length > 0, 'dữ liệu demo không có việc Sau thi đã xong — phép kiểm vô nghĩa');
    for (const v of sauThi) assert(v.khungViec?.loai === v.group && `${v.group}:${v.khungViec.id}` === v.key, `${v.key}: thiếu / sai khungViec`);
    for (const v of ds.filter((x) => x.group === 'ban_giao' && x.khungViec)) {
      assert(({ gvcn: 'ban_giao', gvbm: 'ban_giao_mon', gv: 'ban_giao_gv' } as any)[v.key.split(':')[1]] === v.khungViec.loai && v.khungViec.id > 0, `${v.key}: khung Bàn giao sai loại`);
    }
  });

  check('N251a-2 · ① việc đã xong mở theo khoá — cùng dòng Đã hoàn thành của người giữ (cả việc ngoài 30 ngày)', () => {
    xoaNho();
    const ds = tatCa().filter((v) => (v.group === 'buoc_tiep' || v.group === 'thi_that') && v.ownerId > 0 && v.xong);
    const v = ds.find((x) => x.xong < addDays(TODAY, -vx.DA_XONG_NGAY)) ?? ds[0];
    assert(!!v, 'không có việc Sau thi đã xong có người giữ');
    const r: any = moViecTheoKhoa(loadPrincipal(v.ownerId), v.key);
    assert(r.key === v.key && r.xong === v.xong && r.khungViec?.id === v.khungViec.id, `${v.key}: không mở được việc đã xong của chính mình`);
    /* PR-36b (d): `mine` theo người xem — thiếu thì Công việc coi việc của chính mình là "theo dõi" (mất "Việc tiếp ›" sau tải lại). */
    assert(r.mine === true, `${v.key}: việc đã xong của chính mình phải mine = true`);
  });

  check('N251a-3 · ① ⑤ việc người khác: QL chi nhánh mở được; người ngoài 403 có lý do (không màn chữ); khoá lạ / việc tay 404', () => thu(() => {
    const bp: any = conn.prepare(`SELECT v.id FROM viec_bao_ph v JOIN students s ON s.id = v.student_id JOIN branches b ON b.id = s.branch_id WHERE b.code = 'MB' ORDER BY v.id LIMIT 1`).get();
    assert(!!bp, 'không có việc Trao đổi với PH ở MB');
    const r: any = moViecTheoKhoa(P.mbManager, `bao-ph:${bp.id}`);
    assert(r.key === `bao-ph:${bp.id}` && r.group === 'bao_ph_yt' && r.viecId === bp.id && r.studentId > 0, 'Head MB mở Trao đổi với PH theo khoá');
    const ngoai = loadPrincipal(accounts.createAccount(P.admin, { email: `n251a.tvv${accounts.EMAIL_SUFFIX}`, password: 'matkhau-n251a-tvv', fullName: 'N251A TVV',
      roles: [{ role: 'consultant', branches: ['BC'] }] }).userId as number);
    const l = loi(() => moViecTheoKhoa(ngoai, `bao-ph:${bp.id}`));
    assert(l.ma === 403 && l.chu.length > 0, `người ngoài: cần 403 + lý do, được ${l.ma} ${l.chu}`);
    assert(loi(() => moViecTheoKhoa(P.mbManager, 'khong-co:1')).ma === 404, 'khoá lạ: 404');
    assert(loi(() => moViecTheoKhoa(P.mbManager, 'mgmt:1')).ma === 404, 'việc tay: web đọc /mgmt-tasks (404 ở đây)');
    const bt: any = conn.prepare(`SELECT lc.id FROM learning_cycles lc JOIN students s ON s.id = lc.student_id JOIN branches b ON b.id = s.branch_id WHERE b.code = 'MB' ORDER BY lc.id LIMIT 1`).get();
    if (bt) {
      const k: any = moViecTheoKhoa(P.mbManager, `buoc_tiep:${bt.id}`);
      assert(k.khungViec?.loai === 'buoc_tiep' && k.khungViec.id === bt.id && k.cycleId === bt.id && k.studentId > 0, 'Head MB mở Bước tiếp theo khoá: dòng khung');
    }
  }));

  check('N251a-4 · web: không màn chữ "đã xong hoặc không còn"; Thi thật / Bước tiếp có Tuyến; ‹ của chính việc giữ khung; khoá thi_that mở đúng loại', () => {
    const tab = doc('web/src/modules/congViec/HoTroHocVienTab.tsx');
    assert(!tab.includes("t('Việc này đã xong hoặc không còn.')") && /\/my-work\/mo\?khoa=/.test(tab), 'HoTroHocVienTab: còn màn chữ / chưa gọi /my-work/mo');
    assert(!/'thi_that'|'buoc_tiep'/.test(/const khongTuyen = [^\n]*/.exec(doc('web/src/modules/congViec/MucViecCon.tsx'))?.[0] ?? ''), 'MucViecCon: Thi thật / Bước tiếp còn ẩn Tuyến');
    assert(/boc && \(!quayLaiRieng \|\| quayLaiRieng\.cung\)/.test(doc('web/src/ui/KhungPanel.tsx')), 'KhungPanel: quayLai cung chưa giữ khung');
    /* PTA rà #3065: khoá thi_that mở đúng loại — việc Thi thật đã chọn bước tiếp vẫn là panel Thi thật, không chuyển panel Bước tiếp. */
    assert(/viecThiThat=\{it\.group === 'thi_that'\}/.test(doc('web/src/modules/congViec/PanelViec.tsx')) && /chonLucMo && !suaKq && !kt && !viecThiThat/.test(doc('web/src/modules/congViec/PanelSauThi.tsx')), 'khoá thi_that: panel Thi thật bị thay bằng panel Bước tiếp');
    assert(!/PanelLoTrinhMoi\b/.test(doc('web/src/modules/congViec/PanelSauThi.tsx').replace(/PanelLoTrinhMoi\.tsx/g, '')) && /cung: true/.test(doc('web/src/modules/students/PanelBuocTiep.tsx')), 'Sau thi / Bước tiếp: màn con chưa giữ khung');
  });
}
