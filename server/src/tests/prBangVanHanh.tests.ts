/**
 * PHÉP KIỂM BẢNG VẬN HÀNH (spec `2026-12-02-tuyen-qua-han-design.md` mục 6 + 10 phần C, mockup v32, N122 · N123):
 *   VH-1  số Bảng vận hành = sổ nghĩa vụ tính bằng CÙNG hàm `trangThai` (mọi vai, mọi chi nhánh của seed) — câu gộp SQL không lệch luật sổ.
 *   VH-2  ca tay: đúng hạn / muộn / chưa xong trong khung / quá hạn ngoài khung / chưa tới hạn / mốc W4 OCT / không người giữ.
 *   VH-3  vai = vai người giữ: bài → GV, Xử lý vi phạm → GVCN (Head khi lùi), Xếp lịch họp → BPXL (TVV khi lùi), Kết quả meeting → CX.
 *   VH-4  panel việc của người = số ở bảng (tab Đang quá hạn · Trễ · Đã xong).
 *   VH-5  N123: xếp A–Z kiểu Việt (tên → tên đệm → họ); bảng ra theo thứ tự đó.
 *   VH-6  quyền như tab Giáo viên: GV → 403; chi nhánh ngoài phạm vi → 403.
 *   VH-8  N180 (chủ SP 09/12): hồ sơ lớp — mặc định tên kiểu Việt (`dongTabHocVien`), bấm chữ tiêu đề để xếp (FT + lớp thường, 375 bấm nhãn ô điểm).
 *   VH-11 PR-72: hồ sơ lớp — xếp cột Ngày thi (`khoaLichThi`), lần đầu đã thi → đã chốt → dự kiến; chưa có lịch cuối.
 *   VH-7  PTA 02/12 A·B·C: MỘT hàm vai (`vaiNghiaVu.ts`) — vai tại chi nhánh, bài luôn GV, việc không lớp một khung, tab GV (FT + thường) = Bảng vai GV + GVCN.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrBangVanHanhTests(t: YThucTestKit) {
  const { check, assert, conn, P } = t as any;
  const vh: any = await import('../phanTich/vanHanh.ts');
  const dem: any = await import('../phanTich/demNghiaVu.ts');
  const nv: any = await import('../phanTich/soNghiaVu.ts');
  const gvTab: any = await import('../phanTich/giaoVien.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const { demoToday } = await import('../demoConfig.ts');
  console.log('\nBẢNG VẬN HÀNH — sổ nghĩa vụ theo người, mọi vai (N122 · N123)');
  const homNay = demoToday();
  const mocCu = nv.MOC_TINH_TRE.ngay;
  nv.MOC_TINH_TRE.ngay = '';
  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { return fn(); } finally { conn.exec('ROLLBACK'); } };
  const loi = (fn: () => unknown) => { try { fn(); return null; } catch (e: any) { return e?.status ?? e?.statusCode ?? 500; } };
  const MB = (conn.prepare(`SELECT id FROM branches WHERE code = 'MB'`).get() as any).id as number;

  /** Tính lại bằng `trangThai` từ chính các dòng sổ (một dòng một lần) — tổng theo người (cộng mọi vai). */
  const tinhTay = (cns: number[], tu: string, den: string) => {
    const rows = conn.prepare(`SELECT * FROM nghia_vu WHERE khong_tinh IS NULL AND chi_nhanh IN (SELECT value FROM json_each(?))
        AND (han BETWEEN ? AND ? OR (xong_luc IS NULL AND han < MIN(?, ?)))`).all(JSON.stringify(cns), tu, den, homNay, tu) as any[];   // K7-02: nợ cũ = hạn trước khung
    const out = new Map<number | null, { dung: number; muon: number; chua: number; quaHan: number }>();
    for (const r of rows) {
      const tt = dem.trangThai({ han: r.han, hanGoc: r.han_goc, tuan: r.tuan, xongLuc: r.xong_luc }, homNay);
      const x = out.get(r.nguoi) ?? out.set(r.nguoi, { dung: 0, muon: 0, chua: 0, quaHan: 0 }).get(r.nguoi)!;   // N234 PR-B: người chỉ có việc chưa tới hạn vẫn có dòng
      if (tt === 'chua-toi') continue;
      const trong = r.han >= tu && r.han <= den;
      if (tt === 'chua') x.quaHan += 1;
      if (!trong) continue;
      x[tt as 'dung' | 'muon' | 'chua'] += 1;
    }
    return out;
  };
  const tongNguoi = (h: any) => d.gopVh(h);

  check('VH-1 · bảng = sổ nghĩa vụ tính bằng `trangThai` (mọi người, mọi vai, khoảng dài + Toàn bộ); Chưa có người giữ = dòng không người', () => {
    for (const k of [{ tu: '2026-03-02', den: '2026-12-27' }, { tu: '2020-01-06', den: d.addDaysIso(d.mondayOfDate(homNay), 6) }]) {
      const kq = vh.bangVanHanh(P.admin, { cn: MB, ...k });
      const tay = tinhTay([MB], k.tu, k.den);
      assert(kq.hang.length > 0, 'seed MB phải có người trong sổ');
      for (const h of kq.hang) {
        const a = tongNguoi(h), b = tay.get(h.id)!;
        assert(b && a.dung === b.dung && a.muon === b.muon && a.chua === b.chua && a.quaHan === b.quaHan,
          `${h.ten}: bảng ${JSON.stringify(a)} ≠ sổ ${JSON.stringify(b)}`);
      }
      const coSo = [...tay].filter(([id]) => id != null).length;   // N234 PR-B: mọi người có dòng sổ trong khung (cả việc chưa tới hạn)
      assert(coSo === kq.hang.length, `số người: bảng ${kq.hang.length} ≠ sổ ${coSo}`);
      assert(kq.chuaGiu.quaHan === (tay.get(null)?.quaHan ?? 0), `Chưa có người giữ: ${kq.chuaGiu.quaHan} ≠ ${tay.get(null)?.quaHan ?? 0}`);
    }
  });

  check('VH-2 · ca tay: đúng / muộn (ngày trễ) / chưa xong trong khung / quá hạn ngoài khung / chưa tới hạn / mốc W4 OCT / không người giữ', () => thu(() => {
    const CN = 990_001;   // chi nhánh giả: chỉ dòng của ca này
    const gv = P.lrTeacher.userId as number;
    const tu = d.addDaysIso(homNay, -20), den = d.addDaysIso(homNay, 6);
    const chen = (khoa: string, han: string, xong: string | null, nguoi: number | null = gv, tuan: string | null = null) => conn.prepare(`INSERT INTO nghia_vu
        (loai, kieu, khoa, chi_nhanh, nguoi, han_goc, han, tuan, xong_luc, cap_nhat) VALUES ('bai', 'listening', ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(khoa, CN, nguoi, han, han, tuan, xong, homNay);
    chen('bai:0:vh-dung', d.addDaysIso(homNay, -10), d.addDaysIso(homNay, -10));            // đúng hạn (xong đúng ngày hạn)
    chen('bai:0:vh-muon', d.addDaysIso(homNay, -10), d.addDaysIso(homNay, -7));             // muộn 3 ngày
    chen('bai:0:vh-chua', d.addDaysIso(homNay, -5), null);                                   // trễ 5 ngày, đang quá hạn
    chen('bai:0:vh-cu', d.addDaysIso(homNay, -60), null);                                    // ngoài khung: chỉ Đang quá hạn
    chen('bai:0:vh-toi', d.addDaysIso(homNay, 3), null);                                     // chưa tới hạn: không tính
    chen('bai:0:vh-xong-cu', d.addDaysIso(homNay, -60), d.addDaysIso(homNay, -50));         // ngoài khung, đã xong: không tính
    chen('bai:0:vh-khong-nguoi', d.addDaysIso(homNay, -4), null, null);                      // Chưa có người giữ
    const kq = vh.bangVanHanh(P.admin, { cn: CN, tu, den });
    const h = kq.hang.find((x: any) => x.id === gv);
    const s = d.gopVh(h);
    assert(s.dung === 1 && s.muon === 1 && s.chua === 1 && s.tre === 2 && s.xong === 2 && s.denHan === 3, `số: ${JSON.stringify(s)}`);
    assert(s.quaHan === 2, `Đang quá hạn = chưa xong trong khung + ngoài khung: ${s.quaHan}`);
    assert(Object.keys(h.vai).join() === 'GV', `bài → GV: ${Object.keys(h.vai)}`);
    assert(kq.chuaGiu.quaHan === 1, `Chưa có người giữ: ${kq.chuaGiu.quaHan}`);
    /* Mốc W4 OCT (spec sổ 1.6): bật mốc sau hạn gốc → bài xong muộn tính Đúng hạn (cùng `trangThai`). */
    nv.MOC_TINH_TRE.ngay = d.addDaysIso(homNay, -9);
    const s2 = d.gopVh(vh.bangVanHanh(P.admin, { cn: CN, tu, den }).hang.find((x: any) => x.id === gv));
    nv.MOC_TINH_TRE.ngay = '';
    assert(s2.dung === 2 && s2.muon === 0, `mốc: ${JSON.stringify(s2)}`);
    /* VH-4 · panel người: tab = số bảng. */
    const rows = vh.viecVanHanh(P.admin, { cn: CN, tu, den, nguoi: gv }).rows as any[];
    const qh = rows.filter((r) => r.trangThai === 'chua').length;
    const tre = rows.filter((r) => r.trongKhung && (r.trangThai === 'muon' || r.trangThai === 'chua')).length;
    const xong = rows.filter((r) => r.trongKhung && (r.trangThai === 'dung' || r.trangThai === 'muon')).length;
    assert(qh === s.quaHan && tre === s.tre && xong === s.xong, `panel ${qh}/${tre}/${xong} ≠ bảng ${s.quaHan}/${s.tre}/${s.xong}`);
    assert(rows.every((r) => r.vai === 'GV' && r.ten.startsWith('Chấm ')), `dòng bài: ${JSON.stringify(rows[0])}`);
    const tre5 = rows.find((r) => r.khoa === 'bai:0:vh-chua');
    assert(tre5?.treNgay === 5 && !tre5.xongLuc, `trễ chưa xong tính tới hôm nay: ${JSON.stringify(tre5)}`);
    /* N234 PR-B: panel cả phạm vi = việc CHƯA LÀM (quá hạn + chưa tới hạn trong khung) — tab Chưa làm / Quá hạn ở web lọc. */
    const ca = vh.viecVanHanh(P.admin, { cn: CN, tu, den, nguoi: null }).rows as any[];
    assert(ca.filter((r) => r.trangThai === 'chua').length === s.quaHan + 1 && ca.filter((r) => r.trangThai === 'toi').length === 1 && ca.every((r) => !r.xongLuc),
      `Chưa làm cả phạm vi: ${ca.map((r) => r.trangThai)}`);
    assert(vh.viecVanHanh(P.admin, { cn: CN, tu, den, nguoi: 0 }).rows.filter((r: any) => r.trangThai === 'chua').length === 1, 'panel Chưa có người giữ');
  }));

  /* Dòng việc chèn tay ở chi nhánh giả: ngoài request `lamMoiViec` ghi lại sổ việc (đánh `da-xoa` dòng không tính ra) → đọc như GET có mốc sổ vừa ghi (0 câu làm mới). */
  const ngu: any = await import('../platform/nguCanhRequest.ts');
  const mocHt: any = await import('../platform/mocHeThong.ts');
  const docSoDangCo = <T>(cn: number, fn: () => T): T => {
    const ghi = (conn.prepare(`SELECT so FROM moc_he_thong WHERE khoa = 'so-viec'`).get() as any)?.so ?? -1;
    conn.prepare(`INSERT OR REPLACE INTO moc_he_thong (khoa, so, luc, ngay) VALUES (?, ?, ?, ?)`).run(`so-viec:${cn}`, ghi, new Date().toISOString(), homNay);
    const moc = mocHt.docMoc((conn.prepare(`SELECT json_group_object(khoa, json_array(so, luc, ngay)) AS j FROM moc_he_thong`).get() as any).j);
    return ngu.chayTrongRequest('GET', () => { ngu.datMoc(moc); return fn(); });
  };

  check('VH-9 · N234 PR-B vanHanhTheoNhom: 4 nhóm theo khung — chưa làm (tới hạn + quá hạn) · quá hạn; việc hạn sau khung không đếm; panel cùng số', () => thu(() => {
    const CN = 990_002;
    const gv = P.lrTeacher.userId as number;
    const tu = d.addDaysIso(homNay, -14), den = d.addDaysIso(homNay, 7);
    const chen = (loai: string, kieu: string, khoa: string, han: string, nguoi: number | null = gv) => conn.prepare(`INSERT INTO nghia_vu
        (loai, kieu, khoa, chi_nhanh, nguoi, han_goc, han, xong_luc, cap_nhat) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?)`).run(loai, kieu, khoa, CN, nguoi, han, han, homNay);
    chen('bai', 'listening', 'bai:0:n-1', d.addDaysIso(homNay, -3));            // chấm bài quá hạn
    chen('bai', 'reading', 'bai:0:n-2', d.addDaysIso(homNay, 2));               // chấm bài chưa tới hạn
    chen('bcph', 'bao_cao_ph', 'viec:bc-ph:n-3', d.addDaysIso(homNay, 4));      // Báo cáo PH chưa tới hạn → Vận hành
    chen('viec', 'yt_xu_ly', 'viec:n-4', d.addDaysIso(homNay, -40));            // ý thức quá hạn từ trước khung
    chen('viec', 'cause', 'viec:n-5', d.addDaysIso(homNay, 20));                // hạn sau khung: không đếm
    chen('bai', 'writing', 'bai:0:n-6', d.addDaysIso(homNay, -2), null);         // chưa có người giữ, quá hạn
    const kq = docSoDangCo(CN, () => vh.bangVanHanh(P.admin, { cn: CN, tu, den }));
    const s = d.gopVh(kq.hang.find((x: any) => x.id === gv));
    const n = s.nhom;
    assert(n['case-hoc-thuat'].chua === 2 && n['case-hoc-thuat'].quaHan === 1, `bài chấm vào Học thuật, việc hạn sau khung không đếm: ${JSON.stringify(n['case-hoc-thuat'])}`);
    assert(n['van-hanh'].chua === 1 && n['van-hanh'].quaHan === 0, `vận hành: ${JSON.stringify(n['van-hanh'])}`);
    assert(n['y-thuc'].chua === 1 && n['y-thuc'].quaHan === 1, `ý thức: ${JSON.stringify(n['y-thuc'])}`);
    assert(n['ho-so'].chua === 0, `hạn sau khung không đếm: ${JSON.stringify(n)}`);
    assert(s.chuaLam === 4 && s.quaHan === 2, `tổng: chưa làm ${s.chuaLam} · quá hạn ${s.quaHan}`);
    assert(kq.chuaGiu.chuaLam === 1 && kq.chuaGiu.quaHan === 1 && kq.chuaGiu.nhom['case-hoc-thuat'].quaHan === 1, `chưa có người giữ: ${JSON.stringify(kq.chuaGiu)}`);
    /* % quá hạn = (muộn + quá hạn trong khung) ÷ tới hạn trong khung: 1 bài quá hạn trong khung / 1 tới hạn (việc ý thức hạn trước khung không vào mẫu). */
    assert(d.ptQuaHan(s) === 1, `% quá hạn: ${d.ptQuaHan(s)}`);
    const rows = docSoDangCo(CN, () => vh.viecVanHanh(P.admin, { cn: CN, tu, den, nguoi: gv })).rows as any[];
    const chuaPanel = (k: string) => rows.filter((r) => r.nhom === k && r.trangThai !== 'dung' && r.trangThai !== 'muon').length;
    assert(['case-hoc-thuat', 'van-hanh', 'y-thuc'].every((k) => chuaPanel(k) === n[k].chua), `panel ≠ bảng: ${JSON.stringify(rows.map((r) => [r.nhom, r.trangThai]))}`);
    const toi = rows.find((r) => r.khoa === 'bai:0:n-2');
    assert(toi?.trangThai === 'toi' && toi.treNgay === -2, `việc chưa tới hạn: ${JSON.stringify(toi)}`);
  }));

  check('VH-10 · N234 PR-B phanTramQuaHanKhongCoViec: người chỉ có việc chưa tới hạn vẫn có dòng, % quá hạn = null', () => thu(() => {
    const CN = 990_003;
    const gv = P.lrTeacher.userId as number;
    const k = { cn: CN, tu: d.addDaysIso(homNay, -7), den: d.addDaysIso(homNay, 7) };
    conn.prepare(`INSERT INTO nghia_vu (loai, kieu, khoa, chi_nhanh, nguoi, han_goc, han, xong_luc, cap_nhat) VALUES ('viec', 'cause', 'viec:p-1', ?, ?, ?, ?, NULL, ?)`)
      .run(CN, gv, d.addDaysIso(homNay, 3), d.addDaysIso(homNay, 3), homNay);
    const h = docSoDangCo(CN, () => vh.bangVanHanh(P.admin, k)).hang.find((x: any) => x.id === gv);
    assert(h, 'người có việc chưa tới hạn phải có dòng');
    const s = d.gopVh(h);
    assert(s.chuaLam === 1 && s.nhom['case-hoc-thuat'].chua === 1 && d.ptQuaHan(s) === null, `${JSON.stringify(s)} · % ${d.ptQuaHan(s)}`);
  }));

  check('VH-3 · vai = vai người giữ: bài GV · Xử lý vi phạm GVCN (Head khi lùi) · Xếp lịch họp BPXL (TVV khi lùi) · Kết quả meeting CX · Xác nhận PA Head', () => {
    const co = (...v: string[]) => new Set(v);
    const eq = (a: string, b: string, m: string) => assert(a === b, `${m}: ${a} ≠ ${b}`);
    eq(vh.vaiDong('bai', 'listening', co('GV')), 'GV', 'bài');
    eq(vh.vaiDong('viec', 'yt_xu_ly', co('GV')), 'GVCN', 'Xử lý vi phạm — GV');
    eq(vh.vaiDong('viec', 'yt_xu_ly', co('Head')), 'Head', 'Xử lý vi phạm — lớp không GVCN → Head');
    eq(vh.vaiDong('viec', 'meeting_xep_lich', co('BPXL')), 'BPXL', 'Xếp lịch họp');
    eq(vh.vaiDong('viec', 'meeting_xep_lich', co('TVV')), 'TVV', 'Xếp lịch họp — lùi TVV');
    eq(vh.vaiDong('viec', 'meeting_ket_qua', co('CX', 'TVV')), 'CX', 'Kết quả meeting');
    eq(vh.vaiDong('viec', 'xac_nhan_pa', co('Head', 'GV')), 'Head', 'Xác nhận PA');
    eq(vh.vaiDong('viec', 'cause', co('GV', 'Head')), 'GV', 'Case');
    eq(vh.vaiDong('viec', 'bao_ph_yt', co()), 'TVV', 'người đã rời vai → vai thường của việc');
  });

  check('VH-5 · N123 xếp A–Z kiểu Việt (tên → tên đệm → họ); bảng theo thứ tự đó', () => {
    const ds = ['Trần Ngọc Hà', 'Lê Minh Khoa', 'Phan Mai Anh', 'Tạ Minh Đức', 'Võ Mỹ Duyên', 'Đinh Thị Hạnh', 'Lê Minh Anh'].sort(d.soTenViet);
    assert(ds.join(', ') === 'Phan Mai Anh, Lê Minh Anh, Võ Mỹ Duyên, Tạ Minh Đức, Trần Ngọc Hà, Đinh Thị Hạnh, Lê Minh Khoa', ds.join(', '));
    const kq = vh.bangVanHanh(P.admin, { cn: MB, tu: '2026-03-02', den: '2026-12-27' });
    const ten = kq.hang.map((h: any) => h.ten);
    assert(ten.join('|') === [...ten].sort(d.soTenViet).join('|'), `bảng chưa xếp kiểu Việt: ${ten.slice(0, 5).join(', ')}`);
  });

  check('VH-6 · quyền như tab Giáo viên: GV → 403 · Head chi nhánh khác → 403 · Head đúng chi nhánh được', () => {
    const k = { tu: '2026-03-02', den: '2026-12-27' };
    assert(loi(() => vh.bangVanHanh(P.coreTeacher, { cn: MB, ...k })) === 403, 'GVCN không xem');
    assert(loi(() => vh.viecVanHanh(P.coreTeacher, { cn: MB, ...k, nguoi: null })) === 403, 'GVCN không mở panel');
    assert(loi(() => vh.bangVanHanh(P.cpManager, { cn: MB, ...k })) === 403, 'Head CP không xem MB');
    assert(loi(() => vh.bangVanHanh(P.mbManager, { cn: MB, ...k })) === null, 'Head MB xem được');
  });

  check('VH-7 · PTA 02/12 A·B·C: MỘT hàm vai cho tab Giáo viên + Bảng vận hành — vai tại chi nhánh, bài luôn GV, việc không lớp một khung, tab GV = Bảng vai GV + GVCN', () => {
    const co = (...v: string[]) => new Set(v);
    const eq = (a: string, b: string, m: string) => assert(a === b, `${m}: ${a} ≠ ${b}`);
    eq(vh.vaiDong('viec', 'xac_nhan_pa', co('GV'), co('Head')), 'GV', 'A: dạy ở chi nhánh + grant toàn hệ thống → Xác nhận PA là GV');
    eq(vh.vaiDong('viec', 'xac_nhan_pa', co('Head', 'GV')), 'Head', 'A: Head ở chính chi nhánh → Head');
    eq(vh.vaiDong('viec', 'buoc_tiep', co('GV'), co('Head')), 'Head', 'A · N6: việc của TVV, người giữ không có vai TVV → lùi về Head toàn hệ thống');
    eq(vh.vaiDong('bai', 'speaking', co(), co('Head')), 'GV', 'bài chấm của Quản trị → GV');
    eq(vh.vaiDong('bai', 'writing1', co('Head')), 'GV', 'bài chấm của Head dạy lớp → GV');
    /* B: việc không lớp của HV lớp FT → chỉ khung FT. */
    const hv = conn.prepare(`SELECT e.student_id AS s, c.branch_id AS cn FROM enrollments e JOIN classes c ON c.id = e.class_id
      WHERE c.is_fast_track = 1 AND e.id = (SELECT MAX(e2.id) FROM enrollments e2 WHERE e2.student_id = e.student_id) LIMIT 1`).get() as any;
    const gv = P.lrTeacher.userId as number;
    const han = d.addDaysIso(homNay, -3);
    const q = { chiNhanh: hv.cn, tu: d.addDaysIso(homNay, -7), den: homNay, homNay, nguoi: gv };
    const n = (khung: string) => dem.demTheoNguoiHaiLoai({ ...q, khung }).viec.get(gv)?.chua ?? 0;
    thu(() => {
      const truoc = { ft: n('ft'), th: n('thuong') };
      conn.prepare(`INSERT INTO nghia_vu (loai, kieu, khoa, chi_nhanh, hoc_vien, nguoi, han_goc, han, cap_nhat) VALUES ('viec', 'cause', 'viec:vh7-khong-lop', ?, ?, ?, ?, ?, ?)`)
        .run(hv.cn, hv.s, gv, han, han, homNay);
      assert(n('ft') === truoc.ft + 1 && n('thuong') === truoc.th, `B: việc không lớp FT ${truoc.ft}→${n('ft')} · thường ${truoc.th}→${n('thuong')}`);
    });
    /* A + C: mọi chi nhánh seed, 4 tuần — tab GV (FT + thường) từng người = Bảng vận hành vai GV + GVCN. */
    const t2 = d.mondayOfDate(homNay), tu = d.addDaysIso(t2, -21);
    const cns = (conn.prepare('SELECT id FROM branches').all() as any[]).map((r) => r.id as number);
    let soNguoi = 0;
    for (const cn of cns) {
      const b = vh.bangVanHanh(P.admin, { cn, tu, den: d.addDaysIso(t2, 6) });
      const cong = new Map<number, number[]>();
      for (const ct of ['ft', 'thuong']) for (const h of gvTab.phanTichGiaoVien(P.admin, { cn, ct, tu, den: t2, thang: null, v2: true }).hang) {
        const x = cong.get(h.id) ?? [0, 0, 0];
        for (const o of [h.chamDiem, h.viecDungHan]) if (o?.k === 'so') { x[0] += o.dung; x[1] += o.muon ?? 0; x[2] += o.chua ?? 0; }
        cong.set(h.id, x);
      }
      for (const h of b.hang) {
        const v = (k: string) => h.vai[k] ?? { dung: 0, muon: 0, chua: 0 };
        const vb = [v('GV').dung + v('GVCN').dung, v('GV').muon + v('GVCN').muon, v('GV').chua + v('GVCN').chua];
        if (vb.every((x) => !x)) continue;
        soNguoi++;
        assert(String(cong.get(h.id)) === String(vb), `cn ${cn} người ${h.id}: tab GV ${cong.get(h.id)} ≠ Bảng vận hành GV+GVCN ${vb}`);
      }
      for (const [id, x] of cong) if (x.some(Boolean)) assert(b.hang.some((h: any) => h.id === id && (h.vai.GV || h.vai.GVCN)), `cn ${cn} người ${id}: tab GV ${x}, Bảng vận hành không có phần GV`);
    }
    assert(soNguoi > 0, 'seed có người phần GV');
  });

  const fs = await import('node:fs'), path = await import('node:path'), { fileURLToPath } = await import('node:url');
  const doc = (f: string) => fs.readFileSync(path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..'), f), 'utf8').replace(/\r\n/g, '\n');
  const ft = doc('web/src/modules/classes/BangHoSoLop.tsx'), th = doc('web/src/modules/classes/BangDiemLopThuong.tsx');
  check('VH-8 · N180 hồ sơ lớp: mặc định tên → tên đệm → họ, lưu trữ cuối; bấm tiêu đề Học viên · L R W S Overall · Kết quả (FT), môn + % từng mốc (lớp thường)', () => {
    const ra = d.dongTabHocVien([{ fullName: 'Bùi Thảo Vy', archived: false }, { fullName: 'Nguyễn Minh An', archived: false }, { fullName: 'Lê Ánh', archived: true }, { fullName: 'Trịnh Gia Bảo', archived: false }], true);
    assert(ra.map((r: any) => r.fullName).join(',') === 'Nguyễn Minh An,Trịnh Gia Bảo,Bùi Thảo Vy,Lê Ánh', ra.map((r: any) => r.fullName).join(','));
    assert(ft.includes("useXepCot(['ten', 'vao', 'target', 'kq', 'thi'], 'ten', null, ['thi'])") && ft.includes("khoaLichThi(r.lichThi)") && ft.includes('xep={xep}'), 'FT: cột xếp ở Tổng hợp');
    assert(ft.includes("v === 'sos' ? 10 + (r.standing?.sosLevel ?? 0)"), 'FT: Kết quả SOS (mức) → đạt → chưa đủ dữ liệu');
    assert(doc('web/src/modules/classes/BangMockTest.tsx').includes("useXepCot(['ten', 'l', 'r', 'w', 's', 'ovr', 'kq'])"), 'FT: cột điểm xếp ở Mock Test (Đợt 42b)');
    assert(th.includes('aria-sort={sapXep(`${b.kind}-${k}`)}') && th.includes("nutXep('ten', t('Học viên')") && th.includes('nutXep(`moi-${k}`'), 'lớp thường: tiêu đề môn / % / Học viên + thẻ 375');
    assert(!/hang-?xep|hangXep/i.test(ft + th), 'không hàng nút xếp riêng (chủ SP: chỉ bấm tiêu đề)');
  });

  check('VH-11 · PR-72 hồ sơ lớp: xếp Ngày thi — đã thi ĐẦU → ngày chốt → dự kiến (tuần / đầu tháng); chưa có · không có → cuối cả hai chiều', () => {
    const L = (trangThai: string, ngay: string | null, thang: string | null, tuan: string | null = null) => ({ trangThai, ngay, thang, tuan });
    const hv: [string, any][] = [['chua-co', L('chua-co', null, null)], ['du-kien-thang-2', L('du-kien', null, '2027-02')], ['chot-15-01', L('da-chot-ngay', '2027-01-15', '2027-01')],
      ['da-thi', L('da-thi', '2026-11-20', '2026-11')], ['khong-co', undefined], ['du-kien-tuan', L('du-kien', null, '2027-01', '2027-01-25')], ['chot-03-01', L('da-chot-ngay', '2027-01-03', '2027-01')]];
    const k = (x: any) => d.khoaLichThi(x);
    assert(k(L('chua-co', null, null)) === null && k(undefined) === null && k(L('da-thi', '2026-11-20', '2026-11')) !== null, 'chưa có · không có = null; đã thi có khoá');
    const tang = [...hv].sort((a, b) => (k(a[1]) ?? 1e12) - (k(b[1]) ?? 1e12)).map((x) => x[0]).slice(0, 5).join(',');
    assert(tang === 'da-thi,chot-03-01,chot-15-01,du-kien-tuan,du-kien-thang-2', tang);   // chủ SP 18/12: đã thi ĐẦU → đã chốt → dự kiến; chưa có lịch cuối
    const giam = [...hv].sort((a, b) => (k(a[1]) == null || k(b[1]) == null ? Number(k(a[1]) == null) - Number(k(b[1]) == null) : k(b[1]) - k(a[1]))).map((x) => x[0]).slice(0, 5).join(',');
    assert(giam === 'du-kien-thang-2,du-kien-tuan,chot-15-01,chot-03-01,da-thi', giam);   // bấm lại: đảo đúng thứ tự, chưa có lịch vẫn cuối
    /* Bấm Ngày thi lần đầu = tăng (gần trước, ▲), cột điểm lần đầu vẫn giảm (▼). */
    assert(/chieu: k === cotTen \|\| cotTang\.includes\(k\) \? 'tang' : 'giam'/.test(doc('web/src/ui/xepCot.ts')), 'xepCot: cột ngày lần đầu tăng');
  });

  nv.MOC_TINH_TRE.ngay = mocCu;
}
