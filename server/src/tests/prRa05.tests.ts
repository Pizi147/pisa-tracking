/**
 * PHÉP KIỂM PR-05 (rà toàn web 16/12 — `02-ke-hoach-sua.md` PR-05 "Chờ duyệt: một nguồn đếm").
 *  RA05-1 demChoDuyetMotNguon: chuông (`demYeuCau cuaToi`) = danh sách (`hopChoDuyet cuaToi`) = chip — Head hai chi nhánh, QT kiêm Head một chi nhánh (B1-01)
 *  RA05-2 qtThuanChoDuyet: QT thuần — chuông 0 (N210), tab = số thẻ liệt kê (B1-02); web dùng MỘT phạm vi cho số và danh sách
 *  RA05-4 lyDoTuChoiToiThieu: lý do từ chối (một thẻ / nhiều thẻ) ≥ `CHU_TOI_THIEU` (B1-09, N50 (6)); web cùng hàm `loiLyDoTuChoi`
 *  RA05-5 chữ + danh sách: Đã xử lý ghi kết quả · ai · ngày (B1-05) · Yêu cầu của tôi có số, mở sẵn khi bị từ chối (B1-06) · câu trỏ "Đã xử lý · 30 ngày" (B1-08)
 *         · nhóm = tên chip, "Xem thêm" không giấu trọn nhóm (B1-11)
 *  RA05-6 duyetLaiCoChuong: Huỷ quyết định đổi khoá chuông KẾT QUẢ của bảng nguồn (`khoaTinKetQua`) → duyệt lại có chuông mới, chưa đọc (B1-07)
 *  RA05-7 chuông + tuyến đúng người: chủ ngữ theo vai thật người duyệt (Head / QT / tên) · áp sửa bậc ghi sua_boi = người gửi (B1-17) · bước "Head duyệt" = mọi Head (B1-14)
 *  RA05-8 nguoiChamChan: hai Head — người bấm sau nhận "đã được <tên> duyệt / từ chối lúc …", web hiện câu đó (B1-16)
 *  RA05-9 demOCanSua: "n ô cần sửa" đếm theo ô — một ô hai luật hỏng là một ô (B1-04)
 *  RA05-3 cxKhongDuyetSuaKhaiBac: CX không duyệt / từ chối thẻ sửa cấp bậc (B1-03, chủ SP 17/12) — 403, thẻ vẫn chờ (Head duyệt: prN70 N70-12)
 * Mọi thẻ thử là loại GIẢ đăng ký tạm, chạy trong giao dịch cuộn lại.
 */
export async function runPrRa05Tests(t: any) {
  const { check, assert, conn, P } = t;
  const yc: any = await import('../duyet/yeuCau.ts');
  const { DINH_NGHIA_LOAI } = await import('../duyet/loaiYeuCau.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const dom: any = await import('../../../shared/domain/index.ts');
  const aud: any = await import('../platform/audit.ts');
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  console.log('\nPR-05 · Chờ duyệt: một nguồn đếm');

  const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
  const doc = (f: string) => fs.readFileSync(path.join(REPO, f), 'utf8');
  const eq = (a: unknown, b: unknown, m: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const cn = (code: string) => (conn.prepare('SELECT id FROM branches WHERE code = ?').get(code) as any).id as number;
  const MB = cn('MB'); const BC = cn('BC'); const CP = cn('CP');
  const vaiCua = (p: any) => p.grants.map((g: any) => ({ role: g.roleKey, branchId: g.branchId, duyet: g.permissions.has('request.approve') }));
  const them = (p: any, ...k: any[]) => ({ ...p, grants: [...p.grants, ...k.flatMap((q) => q.grants.filter((g: any) => g.roleKey === 'manager'))] });
  const head2 = them(P.mbManager, P.bcManager);
  const qtHeadCp = them(P.admin, P.cpManager);
  const ids = (h: any) => h.the.map((x: any) => x.id).sort((a: number, b: number) => a - b);

  const GIA = 'thu_ra05' as any;
  (dom.LOAI_YC_META as any)[GIA] = { phanLoai: 'hoc-thuat', nhan: 'Thử PR-05', kieuNut: 'duyet-tu-choi', hanNgay: 5 };
  DINH_NGHIA_LOAI.push({ loai: GIA, khiDuyet: () => {}, chet: { sql: 'y.doi_tuong_id < 0', lyDo: 'Đối tượng thử đã mất' },
    moTa: () => ({ tieuDe: 'Thử PR-05', dong: [] }) } as any);
  let seq = 950000;
  const tao = (chiNhanhId: number) => yc.taoYeuCau(conn, { loai: GIA, doiTuongLoai: 'thu', doiTuongId: ++seq, chiNhanhId, nguoiXin: P.coreTeacher.userId, lyDo: 'Thử' });
  const thu = (fn: () => void) => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); tao(MB); tao(MB); tao(BC); tao(CP); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };

  try {
    check('RA05-1 · demChoDuyetMotNguon: chuông = danh sách = chip (Head hai chi nhánh; QT kiêm Head CP) — cùng phạm vi "chi nhánh mình làm Head"', () => thu(() => {
      for (const [ten, p, cnHead] of [['Head MB + BC', head2, [MB, BC]], ['QT + Head CP', qtHeadCp, [CP]]] as const) {
        const dem = yc.demYeuCau(p, { cuaToi: true });
        const hop = yc.hopChoDuyet(p, { cuaToi: true });
        eq(dem.cho, hop.dem['tat-ca'], `${ten}: chuông = chip Tất cả`);
        eq(dem.cho, hop.the.length, `${ten}: chuông = số thẻ liệt kê`);
        eq(dem.chip, hop.dem, `${ten}: chip từng phân loại`);
        const hop1 = cnHead.map((b) => ids(yc.hopChoDuyet(p, { branchId: b })));
        eq(ids(hop), [...new Set(hop1.flat())].sort((a, b) => a - b), `${ten}: danh sách = hợp các chi nhánh mình làm Head`);
        eq(dom.phamViChoDuyet(dom.cnLamHead(vaiCua(p))), 'cuaToi=1', `${ten}: web gửi cuaToi=1 cho cả số và danh sách`);
      }
      assert(yc.demYeuCau(head2, { cuaToi: true }).cho >= 3, 'Head MB + BC thấy ≥ 3 thẻ thử');
      const qt = yc.hopChoDuyet(qtHeadCp, { cuaToi: true });
      assert(qt.khacChiNhanh >= 3, `QT + Head CP: thẻ MB / BC đếm "ở chi nhánh khác", không lẫn vào danh sách (${qt.khacChiNhanh})`);
      assert(yc.hopChoDuyet(qtHeadCp, { cuaToi: true, branchId: MB }).the.length === yc.hopChoDuyet(qtHeadCp, { branchId: MB }).the.length, 'có branchId thì theo chi nhánh trang');
    }));

    check('RA05-2 · qtThuanChoDuyet: QT thuần — chuông 0 (N210); tab Chờ duyệt = số thẻ liệt kê (mọi chi nhánh trong quyền); web một phạm vi cho số + danh sách', () => thu(() => {
      eq(dom.cnLamHead(vaiCua(P.admin)), [], 'QT thuần không làm Head ở đâu');
      eq(dom.phamViChoDuyet(dom.cnLamHead(vaiCua(P.admin))), '', 'QT thuần: tab không gửi cuaToi');
      eq(dom.phamViChoDuyet(null), '', 'Head toàn hệ thống: mọi chi nhánh');
      eq(yc.demYeuCau(P.admin, { cuaToi: true }).cho, 0, 'chuông QT thuần = 0');
      const dem = yc.demYeuCau(P.admin, {});
      const hop = yc.hopChoDuyet(P.admin, {});
      eq([dem.cho, dem.cho], [hop.dem['tat-ca'], hop.the.length], 'tab = chip = số thẻ liệt kê');
      assert(dem.cho >= 4, 'QT thuần thấy cả bốn thẻ thử');

      const tab = doc('web/src/modules/congViec/HoTroHocVienTab.tsx');
      assert(/const pvDuyet = usePhamViDuyet\(\)/.test(tab) && /`\/yeu-cau\/dem\$\{pvDuyet\.qs/.test(tab) && /<HopChoDuyet phamVi=\{pvDuyet\.qs\}/.test(tab),
        'Công việc: số tab và danh sách cùng `pvDuyet.qs`');
      assert(!/<HopChoDuyet branchId=/.test(tab), 'không còn danh sách theo chi nhánh mặc định của tab khác');
      const tq = doc('web/src/modules/worklist/TongQuanVai.tsx');
      assert(/const pvDuyet = phamViChoDuyet\(useCnLamHead\(\)\)/.test(tq) && /useHop\(pvDuyet/.test(tq) && /<PanelDuyet[^>]*phamVi=\{pvDuyet\}/.test(tq),
        'Tổng quan: ô + panel Chờ duyệt cùng phạm vi chuông');
      const chi = doc('web/src/ui/chiNhanhMacDinh.ts');
      assert(/cnLamHead\(/.test(chi) && /phamViChoDuyet\(head\)/.test(chi), 'web dùng CHUNG luật `cnLamHead` / `phamViChoDuyet` với máy chủ');
    }));

    check('RA05-3 · cxKhongDuyetSuaKhaiBac: CX (cả chi nhánh của HV) duyệt / từ chối thẻ sửa cấp bậc → 403, thẻ vẫn chờ; không có hộp, không số (Head duyệt / từ chối: N70-12)', () => thu(() => {
      const cx = loadPrincipal(accounts.createAccount(P.admin, { email: `ra05.cx${accounts.EMAIL_SUFFIX}`, password: 'matkhau-ra05-cx', fullName: 'RA05 CX MB',
        roles: [{ role: 'cx', branches: ['MB'] }] }).userId as number);
      const hv = (conn.prepare(`SELECT e.student_id AS id FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE c.branch_id = ? AND e.status = 'active'
          AND (SELECT COUNT(*) FROM enrollments x WHERE x.student_id = e.student_id AND x.status = 'active') = 1 ORDER BY e.id LIMIT 1`).get(MB) as any).id as number;
      const id = yc.taoYeuCau(conn, { loai: 'sua_khai_bac', doiTuongLoai: 'hoc_vien_khai_bac', doiTuongId: hv, hocVienId: hv, nguoiXin: P.coreTeacher.userId,
        lyDo: 'Thử PR-05', duLieu: { bac: 1 } });
      const ma = (fn: () => unknown) => { try { xoaNho(); fn(); return 200; } catch (e: any) { return e?.status ?? 500; } finally { xoaNho(); } };
      eq([ma(() => yc.duyetYeuCau(cx, id)), ma(() => yc.tuChoiYeuCau(cx, id, 'Hồ sơ giấy chỉ có RP 1.2'))], [403, 403], 'CX MB duyệt / từ chối');
      eq((conn.prepare('SELECT trang_thai FROM yeu_cau_duyet WHERE id = ?').get(id) as any).trang_thai, 'cho', 'thẻ vẫn chờ');
      eq([ma(() => yc.hopChoDuyet(cx)), yc.demYeuCau(cx).cho], [403, 0], 'CX: không hộp Chờ duyệt, không số');
    }));

    check('RA05-4 · lyDoTuChoiToiThieu: lý do < 8 ký tự → 400 nêu ngưỡng, thẻ vẫn chờ; 8 ký tự nhận; Từ chối nhiều cùng luật; web dùng chung `loiLyDoTuChoi`', () => thu(() => {
      const [a, b] = [tao(MB), tao(MB)];
      const loi = (fn: () => unknown) => { try { xoaNho(); fn(); return ''; } catch (e: any) { return `${e?.status} ${e?.message}`; } finally { xoaNho(); } };
      eq(loi(() => yc.tuChoiYeuCau(P.mbManager, a, 'a')), '400 Lý do từ chối cần ít nhất 8 ký tự.', 'một ký tự');
      eq(loi(() => yc.tuChoiYeuCau(P.mbManager, a, '  1234567  ')), '400 Lý do từ chối cần ít nhất 8 ký tự.', '7 ký tự sau khi bỏ khoảng trắng');
      eq(loi(() => yc.tuChoiYeuCau(P.mbManager, a, '   ')), '400 Ghi lý do từ chối.', 'trống giữ câu cũ');
      eq(loi(() => yc.tuChoiNhieu(P.mbManager, [a, b], 'ngắn')), '400 Lý do từ chối cần ít nhất 8 ký tự.', 'Từ chối nhiều');
      eq((conn.prepare('SELECT trang_thai FROM yeu_cau_duyet WHERE id = ?').get(a) as any).trang_thai, 'cho', 'lý do ngắn: thẻ vẫn chờ');
      yc.tuChoiYeuCau(P.mbManager, a, '12345678');
      eq((conn.prepare('SELECT trang_thai FROM yeu_cau_duyet WHERE id = ?').get(a) as any).trang_thai, 'tu_choi', '8 ký tự: nhận');
      eq([dom.loiLyDoTuChoi(''), dom.loiLyDoTuChoi('1234567'), dom.loiLyDoTuChoi('12345678')], ['Chưa điền', 'Cần ít nhất 8 ký tự', null], 'web: cùng ngưỡng');
      for (const f of ['web/src/modules/duyet/TheYeuCau.tsx', 'web/src/modules/duyet/HopChoDuyet.tsx', 'web/src/modules/congViec/KhoiGiaoViec.tsx']) {
        assert(/loiLyDoTuChoi\(/.test(doc(f)), `${f}: ô lý do từ chối dùng loiLyDoTuChoi`);
      }
    }));

    check('RA05-5 · chữ + danh sách: Đã xử lý = kết quả · ai · ngày; Yêu cầu của tôi có số, đỏ khi bị từ chối; câu trỏ đúng tab; nhóm = tên chip; Xem thêm không giấu trọn nhóm', () => {
      const ds = doc('web/src/modules/duyet/DsDuyet.tsx');
      const bangXl = doc('web/src/modules/duyet/BangDaXuLy.tsx');   // 42c: Đã xử lý là một bảng
      assert(/y\.trangThai === 'tu_choi' \? t\('Từ chối'\) : dich\(nhanThe\(y\)\.chu\)/.test(bangXl) && /y\.nguoiDuyet \?\? 'Web'/.test(bangXl) && /ngayHan\(y\.xuLyLuc\)/.test(bangXl), 'B1-05: nhãn kết quả + người quyết + ngày');
      assert(/const nhomCua = \(y: TheYeuCauDto\) => dich\(PHAN_LOAI_LABEL\[y\.phanLoai\]\)/.test(ds), 'B1-11: nhóm theo phân loại = tên chip');
      assert(/return i < n \|\| dau;/.test(ds) && /n: du\.length/.test(ds), 'B1-11: mỗi nhóm hiện ít nhất thẻ đầu, số đầu nhóm đếm đủ');
      const hop = doc('web/src/modules/duyet/HopChoDuyet.tsx');
      assert(/catHien\(ds, soHien\)/.test(hop) && !/ds\.slice\(0, soHien\)/.test(hop) && /tatCa=\{ds\}/.test(hop), 'B1-11: HopChoDuyet cắt bằng catHien');
      const tab = doc('web/src/modules/congViec/HoTroHocVienTab.tsx');
      assert(/k === 'yeu-cau'\) return \{ so: \(demToi\?\.cuaToiCho \?\? 0\) \+ \(demToi\?\.cuaToiTuChoi \?\? 0\), mau: demToi\?\.cuaToiTuChoi \? 'do' : null \}/.test(tab), 'B1-06 → N337: mục ở cột trái có số, đỏ khi bị từ chối');
      for (const f of ['server/src/yThuc/xuLy.ts', 'server/src/duyet/yeuCau.ts', 'server/src/cases/cases.ts']) assert(!/Đã quyết\)|Đã quyết\./.test(doc(f)), `B1-08: ${f} còn "Đã quyết"`);
      assert(/Chờ duyệt › Đã xử lý · 30 ngày/.test(doc('server/src/cases/cases.ts')), 'B1-08: câu mới');
    });

    check('RA05-6 · duyetLaiCoChuong: Duyệt → Huỷ quyết định → Duyệt lại: người nhận có chuông kết quả MỚI (chưa đọc), chuông cũ giữ làm lịch sử; Ý thức khai báo đủ khoá', () => thu(() => {
      const GIA2 = 'thu_ra05_kq' as any;
      (dom.LOAI_YC_META as any)[GIA2] = { phanLoai: 'y-thuc', nhan: 'Thử PR-05 kết quả', kieuNut: 'duyet-tu-choi', hanNgay: 5 };
      DINH_NGHIA_LOAI.push({ loai: GIA2, moTa: () => ({ tieuDe: 'Thử', dong: [] }), khiHuy: () => {},
        khiDuyet: (_p: any, y: any) => { aud.notify({ nhom: 'viec', userId: P.coreTeacher.userId, kind: 'yt_da_duyet', title: 'Head đã duyệt · thử', dedupKey: `thu-kq:${y.doi_tuong_id}` }); },
        khoaTinKetQua: (y: any) => [`thu-kq:${y.doi_tuong_id}`] } as any);
      try {
        const id = yc.taoYeuCau(conn, { loai: GIA2, doiTuongLoai: 'thu', doiTuongId: ++seq, chiNhanhId: MB, nguoiXin: P.coreTeacher.userId, lyDo: 'Thử' });
        const khoa = `thu-kq:${seq}`;
        const tin = () => conn.prepare(`SELECT dedup_key AS k, read_at AS r FROM notifications WHERE user_id = ? AND (dedup_key = ? OR dedup_key LIKE ? || ':huy:%') ORDER BY id`)
          .all(P.coreTeacher.userId, khoa, khoa) as { k: string; r: string | null }[];
        yc.duyetYeuCau(P.mbManager, id);
        conn.prepare('UPDATE notifications SET read_at = ? WHERE user_id = ? AND dedup_key = ?').run('2026-12-15T01:00:00Z', P.coreTeacher.userId, khoa);
        yc.huyQuyetDinh(P.mbManager, id);
        yc.duyetYeuCau(P.mbManager, id);
        const ds = tin();
        eq(ds.length, 2, 'hai chuông: lần duyệt đầu (đổi khoá, giữ lịch sử) + lần duyệt lại');
        assert(ds.some((x) => x.k === khoa && x.r === null), `chuông lần duyệt lại chưa đọc: ${JSON.stringify(ds)}`);
      } finally { DINH_NGHIA_LOAI.splice(DINH_NGHIA_LOAI.findIndex((d: any) => d.loai === GIA2), 1); delete (dom.LOAI_YC_META as any)[GIA2]; }
      const yt = DINH_NGHIA_LOAI.find((d: any) => d.loai === 'y_thuc') as any;
      const k = yt.khoaTinKetQua({ doi_tuong_id: 7 });
      for (const tien of ['yt-da-duyet:', 'yt-meeting-cx:', 'yt-thay-the:']) {
        assert(k.includes(`${tien}7`), `y_thuc thiếu khoá ${tien}`);
        /* N282 (PR-78): tin CX 'yt-meeting-cx' thôi gửi (CX theo dõi việc Meeting) — khoá giữ để Huỷ quyết định còn gỡ tin cũ đã gửi. */
        if (tien !== 'yt-meeting-cx:') assert(new RegExp(`[\`']${tien.slice(0, -1)}`).test(doc('server/src/yThuc/xuLy.ts')), `xuLy.ts không còn gửi khoá ${tien} — khoaTinKetQua lệch`);   // PR-70: một lời gọi notify chọn khoá ('yt-thay-the' | 'yt-da-duyet')
      }
    }));

    check('RA05-7 · chuông + tuyến đúng người: "QT đã duyệt" / "Head đã duyệt" theo vai thật; áp sửa bậc → sua_boi = người gửi; bước Head duyệt = mọi Head chi nhánh', () => {
      const xl = doc('server/src/yThuc/xuLy.ts');
      assert(!/'Head đã duyệt'\}/.test(xl) && (xl.match(/aiDaDuyet\(boi, /g) ?? []).length === 1, 'chuông Ý thức (duyệt / thay thế — PR-70 một hàm) dùng aiDaDuyet');
      assert(/suaBoi: yc\.nguoi_xin \?\? null/.test(xl) && /o\.suaBoi \?\? p\.userId/.test(xl), 'áp thẻ sửa bậc: sua_boi = người gửi');
      const tu = doc('server/src/yThuc/tuyen.ts');
      assert((tu.match(/ten: '(Thu hồi · )?Head duyệt', trangThai: 'dang'[^\n]*headDuyet\(t\.cn\)/g) ?? []).length === 3, 'ba bước "Head duyệt" đang chờ dùng headDuyet');
      assert(/vaiO\('manager', cn\)/.test(tu), 'headDuyet = mọi Head / GĐCN của chi nhánh');
      conn.exec('BEGIN IMMEDIATE');
      try {
        xoaNho();
        const qt = P.admin.userId, head = P.mbManager.userId;
        const vai = (u: number) => (conn.prepare(`SELECT MAX(r.key = 'manager' AND (ur.branch_id IS NULL OR ur.branch_id = ?2)) AS head, MAX(r.key = 'system_admin') AS qt
            FROM users u LEFT JOIN user_roles ur ON ur.user_id = u.id AND ur.status = 'active' LEFT JOIN roles r ON r.id = ur.role_id WHERE u.id = ?1`).get(u, MB) as any);
        eq([!!vai(head).head, !!vai(qt).head, !!vai(qt).qt], [true, false, true], 'Head MB là Head ở MB; QT thuần không làm Head, có QT');
      } finally { conn.exec('ROLLBACK'); xoaNho(); }
    });

    check('RA05-8 · nguoiChamChan: Head A duyệt, Head B (trang cũ) bấm Từ chối → 400 "đã được A duyệt lúc …" + details.daXuLy; web hiện đúng câu đó', () => thu(() => {
      const head2b = them(P.admin, P.mbManager);
      const id = tao(MB);
      yc.duyetYeuCau(P.mbManager, id);
      let e: any = null;
      try { yc.tuChoiYeuCau(head2b, id, 'Không đồng ý với đề xuất này'); } catch (x) { e = x; }
      const ten = (conn.prepare('SELECT full_name FROM users WHERE id = ?').get(P.mbManager.userId) as any).full_name;
      assert(e?.status === 400 && e.message.includes(`đã được ${ten} duyệt lúc `) && e.details?.daXuLy === true, `câu: ${e?.message}`);
      assert(dom.laDaXuLy({ status: 400, message: e.message }) && dom.laDaXuLy({ status: 400, message: 'x', details: { daXuLy: true } }), 'laDaXuLy nhận câu mới');
      for (const f of ['web/src/modules/duyet/HopChoDuyet.tsx', 'web/src/modules/duyet/TheYeuCau.tsx']) {
        assert(/if \(laDaXuLy\(e\)\) \{ toast\.push\('info', e\.message\)/.test(doc(f)), `${f}: toast hiện câu máy chủ`);
      }
    }));

    check('RA05-9 · demOCanSua: chân form đếm theo ô — "Target mới" thiếu + sai band là MỘT ô', () => {
      assert(/new Map\(loi\.map\(\(l\) => \[l\.khoa,/.test(doc('web/src/ui/loiForm.tsx')), 'conThieu gộp theo khoá ô');
    });
  } finally {
    DINH_NGHIA_LOAI.splice(DINH_NGHIA_LOAI.findIndex((x: any) => x.loai === GIA), 1);
    delete (dom.LOAI_YC_META as any)[GIA];
  }
}
