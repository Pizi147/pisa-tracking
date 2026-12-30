/**
 * PHÉP KIỂM V5 · UI-HV-LOP (08 mục 6 dòng 6; dieu-chinh-cuoi khu d; 10 mục 5, 8):
 *  · hàng HV của `/hoc-vien-lop` có TVV + lịch thi thật (`trangThaiLichThi`, cùng hàm góc Lịch thi) — cột Học viên / Lịch thi, chip "Thi tháng này";
 *  · góc Lịch thi: chi tiết dưới hàng (5 ô MT gần nhất, Test sắp tới, Case đang mở, lịch sử lịch thi mới trước ≤ 3);
 *  · khoảng tháng [từ → đến] của góc Lịch thi (`thangTrongKhoang`).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

type Kit = { check: (n: string, f: () => void) => void; assert: (c: unknown, m: string) => void; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string };

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');

export async function runPrUiHvLopTests(t: Kit) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const hvl: any = await import('../classes/hocVienLop.ts');
  const lt: any = await import('../classes/lichThi.ts');
  const sos: any = await import('../classes/hocVienSos.ts');
  const standing: any = await import('../students/standing.ts');
  const dhv: any = await import('../classes/dongHocVien.ts');
  const vt: any = await import('../worklist/viecTvv.ts');
  console.log('\nV5 · UI-HV-LOP — danh sách gọn: TVV + lịch thi trên hàng, chi tiết dưới hàng Lịch thi');

  check('UHL-1 · thangTrongKhoang: gồm hai đầu, qua năm, ngược → rỗng, trần 12', () => {
    assert(d.thangTrongKhoang('2026-11', '2027-02').join() === '2026-11,2026-12,2027-01,2027-02', 'qua năm');
    assert(d.thangTrongKhoang('2026-09', '2026-09').join() === '2026-09', 'một tháng');
    assert(d.thangTrongKhoang('2026-10', '2026-09').length === 0, 'ngược');
    assert(d.thangTrongKhoang('2026-01', '2028-01').length === 12, 'trần 12');
  });

  check('UHL-2 · hàng HV: tvv = tên TVV của HV (null khi chưa có), lich = trangThaiLichThi của lộ trình đang chạy', () => {
    const r = hvl.danhSachHocVienLop(P.mbManager, { phamVi: 'tat-ca' });
    const hang = r.hocVien.filter((h: any) => !h.ketThuc);
    assert(hang.length > 0 && hang.every((h: any) => h.lich && typeof h.lich.trangThai === 'string' && 'tvv' in h), 'thiếu trường');
    const mau = hang.slice(0, 40);
    for (const h of mau) {
      const s = conn.prepare(`SELECT u.full_name AS tvv FROM students s LEFT JOIN users u ON u.id = s.consultant_user_id WHERE s.id = ?`).get(h.id) as any;
      assert((s?.tvv ?? null) === h.tvv, `${h.ten}: tvv ${h.tvv} ≠ ${s?.tvv}`);
    }
    const coTvv = hang.filter((h: any) => h.tvv).length;
    assert(coTvv > 0 && coTvv < hang.length, 'seed: phải có cả HV có TVV và HV chưa có TVV');
  });

  check('N27 · UHL-3 · Lịch thi: chốt ngày rồi ghi chú → hàng HV ra "da-chot-ngay" (cùng ngày); chi tiết dưới hàng có lịch sử mới trước', () => {
    const r0 = lt.danhSachLichThi(P.mbManager, { thang: '2026-09', phamVi: 'tat-ca' });
    const em = r0.rows.find((x: any) => x.cycleId && x.coTheSua && x.lichThi.trangThai === 'chua-co');
    assert(em, 'seed: cần một HV chưa có tháng thi');
    conn.exec('SAVEPOINT uhl3');
    try {
      lt.luuLichThi(P.mbManager, em.cycleId, { ketLuan: 'chot-ngay', ngay: addDays(TODAY, 10) });
      lt.luuLichThi(P.mbManager, em.cycleId, { ghiChu: 'Đã đăng ký IDP' });
      const h = hvl.danhSachHocVienLop(P.mbManager, { phamVi: 'tat-ca' }).hocVien.find((x: any) => x.id === em.studentId);
      assert(h.lich.trangThai === 'da-chot-ngay', `lich ${JSON.stringify(h.lich)}`);
      const r1 = lt.danhSachLichThi(P.mbManager, { thang: h.lich.ngay.slice(0, 7), phamVi: 'tat-ca' });
      const x = r1.rows.find((y: any) => y.studentId === em.studentId);
      assert(x && x.lichThi.ngay === h.lich.ngay, 'góc Lịch thi cùng ngày với hàng HV');
      const ls = x.chiTiet.lichSu;
      assert(ls.length >= 2 && ls.length <= 3 && ls[0].ghiChu === 'Đã đăng ký IDP', `lịch sử mới trước: ${JSON.stringify(ls)}`);
      assert(Array.isArray(x.chiTiet.caseMo) && (x.chiTiet.kn === null || 'W1' in x.chiTiet.kn), 'caseMo / kn');
    } finally {
      conn.exec('ROLLBACK TO uhl3'); conn.exec('RELEASE uhl3');
    }
  });

  check('UHL-4 · hàng HV: nhapDiem chỉ khi người xem còn ô chờ nhập (lượt sớm nhất của nhapDiemTheoEm); ke = lượt kế + kỳ vọng của standingFor', () => {
    const dh: any = dhv;
    const r = hvl.danhSachHocVienLop(P.coreTeacher, {});
    const co = r.hocVien.filter((h: any) => h.nhapDiem);
    assert(co.length > 0, 'seed: GVCN MB FT 101 phải có HV còn ô chờ nhập');
    /* Cùng đầu vào máy chủ: mọi lớp của trang, lớp của em = dòng ghi danh SAU (Map — em còn hai lớp đang học). */
    const lopCua = new Map(r.hocVien.filter((h: any) => !h.ketThuc).map((h: any) => [h.id, h.classId]));
    const nd = dh.nhapDiemTheoEm(P.coreTeacher, r.rows.map((c: any) => c.id), TODAY, (sid: number) => lopCua.get(sid));
    for (const h of r.hocVien.filter((x: any) => !x.ketThuc)) {
      const x = nd.get(h.id);
      assert(!!h.nhapDiem === !!x?.thuTu, `${h.ten}: nhapDiem ${JSON.stringify(h.nhapDiem)} ≠ ${JSON.stringify(x)}`);
      if (h.nhapDiem) assert(h.nhapDiem.kind === x.thuTu.kind && h.nhapDiem.attemptNo === x.thuTu.attempt_no, `${h.ten}: lượt`);
    }
    const st: any = standing.standingFor(r.hocVien.filter((h: any) => h.hang).map((h: any) => h.id));
    let coKe = 0;
    for (const h of r.hocVien.filter((x: any) => x.hang)) {
      const s0 = st.get(h.id);
      assert((h.hang.ke?.luot ?? null) === (s0?.nextAttemptLabel ?? null) && (h.hang.ke?.kyVong ?? null) === (s0?.nextAttemptLabel ? s0.nextKyVong ?? null : null), `${h.ten}: ke`);
      if (h.hang.ke) coKe += 1;
    }
    assert(coKe > 0, 'seed: phải có HV có lượt kế');
  });

  check('UHL-5 · Đang SOS: việc tiếp mang người làm (PA của việc đó, không thì người giữ Case)', () => {
    const r = sos.dangSos(P.mbManager, { phamVi: 'tat-ca' });
    const vt = r.rows.flatMap((x: any) => x.cases).filter((c: any) => c.viecTiep);
    assert(vt.length > 0 && vt.every((c: any) => 'nguoi' in c.viecTiep), 'thiếu trường nguoi');
    assert(vt.some((c: any) => c.viecTiep.nguoi), 'seed: phải có việc tiếp có người làm');
  });

  check('N27 · LICH-THI-UI (chủ SP 06/11) · Lịch thi: nhóm theo THÁNG, trong tháng: có ngày → chưa chốt ngày; chưa có lịch ở mục cuối; lọc Lớp / khung của trang áp vào góc Lịch thi', () => {
    const L = (o: any) => ({ trangThai: 'du-kien', ngay: null, thang: null, tuan: null, ...o });
    const em = (ten: string, classCode: string, buoc: string, lichThi: any) => ({ ten, classCode, buoc, lichThi });
    const ds = [
      em('Xong', 'MB FT 101', 'xong', L({ trangThai: 'da-thi', ngay: '2026-09-05', thang: '2026-09' })),
      em('Chưa có', 'MB FT 101', 'chua-co', L({ trangThai: 'chua-co' })),
      em('Dự kiến 11', 'MB FT 101', 'du-kien', L({ thang: '2026-11' })),
      em('Chốt 20/10', 'MB FT 101', 'da-chot-ngay', L({ trangThai: 'da-chot-ngay', ngay: '2026-10-20', thang: '2026-10' })),
      em('Lớp 105', 'MB FT 105', 'da-chot-ngay', L({ trangThai: 'da-chot-ngay', ngay: '2026-09-20', thang: '2026-09' })),
      em('Tuần 12/10', 'MB FT 101', 'chua-chot-ngay', L({ trangThai: 'chua-chot-ngay', thang: '2026-10', tuan: '2026-10-12' })),
      em('Đã thi chờ KQ', 'MB FT 101', 'cho-kq', L({ trangThai: 'da-thi', ngay: '2026-09-08', thang: '2026-09' })),
      em('Lớp 99', 'MB FT 99', 'chua-co', L({ trangThai: 'chua-co' })),
      em('An dự kiến 11', 'MB FT 101', 'du-kien', L({ thang: '2026-11' })),
    ];
    /* Đợt 40c-2 (N493, khung v75): nhóm theo THÁNG thay dải lớp; trong tháng ngày sớm trước, chưa chốt ngày sau; chưa có lịch ở mục cuối. */
    const ra = d.nhomTheoThang(ds).map((g: any) => `${g.thang}: ${g.ds.map((x: any) => x.ten).join(', ')}`);
    assert(JSON.stringify(ra) === JSON.stringify(['2026-09: Xong, Đã thi chờ KQ, Lớp 105', '2026-10: Chốt 20/10, Tuần 12/10', '2026-11: An dự kiến 11, Dự kiến 11', 'null: Chưa có, Lớp 99']), `thứ tự: ${ra.join(' | ')}`);
    const goc = fs.readFileSync(path.join(REPO, 'web/src/modules/students/GocLichThi.tsx'), 'utf8');
    const trang = fs.readFileSync(path.join(REPO, 'web/src/modules/students/StudentsPage.tsx'), 'utf8');
    assert(/<GocLichThi[\s\S]{0,600}?loc=\{trongLoc\}/.test(trang), 'StudentsPage không truyền bộ lọc Lớp / khung (trongLoc) cho góc Lịch thi');
    assert(/!loc \|\| loc\(r\.classId, !r\.thuong\)/.test(goc) && goc.includes('nhomTheoThang(trongPham'), 'góc Lịch thi không lọc theo loc / không nhóm theo tháng');
    assert(!/loai: 'nhom'/.test(goc), 'góc Lịch thi còn dòng nhóm');
  });

  check('LICH-THI-UI · luật nút: tối đa MỘT nút chính; chỉ việc ĐÃ TỚI LÚC (Chốt ngày khi tới tháng · Ghi KQ · Bước tiếp) và chỉ HV Fast Track; "Đặt tháng" là chữ phụ, không đếm "Cần làm"', () => {
    const buoc = ['chua-co', 'du-kien', 'chua-chot-ngay', 'da-chot-ngay', 'cho-kq', 'cho-buoc-tiep', 'xong'];
    const chinh = Object.fromEntries(buoc.map((b) => [b, d.thaoTacLichThi(b, true).chinh]));
    assert(JSON.stringify(chinh) === JSON.stringify({ 'chua-co': null, 'du-kien': null, 'chua-chot-ngay': 'chot-ngay', 'da-chot-ngay': null, 'cho-kq': 'ghi-kq', 'cho-buoc-tiep': 'buoc-tiep', xong: null }), JSON.stringify(chinh));
    assert(d.thaoTacLichThi('chua-co', true).phu.join() === 'dat-thang,chot-ngay', '"Đặt tháng" chữ phụ');
    assert(buoc.every((b) => d.thaoTacLichThi(b, false).chinh === null), 'lớp thường không có việc thi thật');
    const L = (o: any) => ({ trangThai: 'chua-co', ngay: null, thang: null, tuan: null, ...o });
    assert(d.buocLichThi(L({ trangThai: 'da-thi', ngay: '2026-09-08' }), 'da_thi_cho_kq') === 'cho-kq' && d.buocLichThi(L({ trangThai: 'da-chot-ngay' }), 'xong') === 'xong'
      && d.buocLichThi(L({ trangThai: 'du-kien' }), 'chua_thi') === 'du-kien', 'buocLichThi');
  });

  check('LICH-THI-UI · "Cần làm" = việc Chốt ngày thi của Công việc (cùng hàm, cùng tập HV Fast Track); mỗi hàng có buoc / sauThi / kq và dải mở hàng có truoc + caseMo {id, soPa}', () => {
    const r = lt.danhSachLichThi(P.mbManager, { thang: [-1, 0, 1].map((n) => addDays(TODAY, 30 * n).slice(0, 7)).join(','), phamVi: 'tat-ca' });
    assert(r.rows.length > 0 && r.rows.every((x: any) => x.buoc && x.sauThi && 'kq' in x && 'buocTiep' in x), 'thiếu trường mới');
    assert(r.rows.every((x: any) => d.buocLichThi(x.lichThi, x.sauThi.giaiDoan) === x.buoc), 'buoc ≠ buocLichThi(lichThi, sauThi)');
    assert(r.rows.every((x: any) => 'truoc' in x.chiTiet && 'mtTuan' in x.chiTiet && x.chiTiet.caseMo.every((c: any) => typeof c.id === 'number' && typeof c.soPa === 'number')), 'chiTiet');
    const viec = new Set((vt.viecHoSoTvv(P.mbManager, { today: TODAY, tatCa: true, branchId: null, chot: true, boSung: false }) as any[]).map((i) => i.key as string));
    const tab = r.rows.filter((x: any) => x.buoc === 'chua-chot-ngay' && !x.thuong && x.coTheSua).map((x: any) => `chot-ngay-thi:${x.cycleId}`);
    const lech = tab.filter((k: string) => !viec.has(k));
    assert(lech.length === 0, `việc lịch thi ở tab mà Công việc không có: ${lech.join()}`);
  });

  check('LICH-THI-UI · Hoàn tác (XM-2): Đặt tháng rồi PUT boLich → chưa có lịch, có nhật ký; Đặt tháng + ghi chú rồi hoàn tác cả ghi chú', () => {
    const r0 = lt.danhSachLichThi(P.mbManager, { thang: TODAY.slice(0, 7), phamVi: 'tat-ca' });
    const em = r0.rows.find((x: any) => x.cycleId && x.coTheSua && x.buoc === 'chua-co');
    assert(em, 'seed: cần một HV chưa có tháng thi');
    conn.exec('SAVEPOINT lthoantac');
    try {
      const thang = d.thangKeTiep(TODAY);
      const a = lt.luuLichThi(P.mbManager, em.cycleId, { ketLuan: 'chuyen-thang', thang, ghiChu: 'PH xin tháng sau' });
      assert(a.buoc === 'du-kien' && a.lichThi.thang === thang, `sau đặt: ${a.buoc}`);
      const b = lt.luuLichThi(P.mbManager, em.cycleId, { boLich: true, ghiChu: '' });
      assert(b.buoc === 'chua-co' && b.lichThi.trangThai === 'chua-co', `sau hoàn tác: ${b.buoc}`);
      assert(!b.luu?.ghiChu, 'ghi chú cũ phải về trống');
      const ls = lt.lichSuLichThiMotEm(P.mbManager, em.cycleId).dong;
      assert(ls.some((x: any) => x.ketLuan === 'bo-lich'), `lịch sử thiếu "bỏ tháng thi": ${JSON.stringify(ls)}`);
      assert(!ls.some((x: any) => x.ketLuan === null && x.ngay === null && x.ghiChu === null), 'dòng lịch sử trống');
    } finally {
      conn.exec('ROLLBACK TO lthoantac'); conn.exec('RELEASE lthoantac');
    }
  });

  check('A-2 (N46) · Lịch thi: HV đã có KQ thi thật không còn "Test sắp tới" (MT chưa làm không còn là kế hoạch); hoàn KQ thì về lại', () => {
    const q = { thang: [-1, 0, 1, 2].map((n) => addDays(TODAY, 30 * n).slice(0, 7)).join(','), phamVi: 'tat-ca' };
    const em = lt.danhSachLichThi(P.mbManager, q).rows.find((x: any) => x.cycleId && x.chiTiet.sapToi);
    assert(em, 'seed: một HV có Test sắp tới');
    const sapToi = () => lt.danhSachLichThi(P.mbManager, q).rows.find((x: any) => x.studentId === em.studentId)?.chiTiet.sapToi ?? null;
    conn.exec('SAVEPOINT a2');
    try {
      conn.prepare('UPDATE learning_cycles SET thi_that_khong_thi = 1 WHERE id = ?').run(em.cycleId);
      assert(sapToi() === null, 'sau KQ thi thật vẫn hiện Test sắp tới');
    } finally { conn.exec('ROLLBACK TO a2'); conn.exec('RELEASE a2'); }
    assert(sapToi(), 'hoàn KQ: Test sắp tới về lại');
  });

  check('A-4 (N53) · aria-label ô điểm thi thật ở hồ sơ HV đi qua fmtBand ("S 7.0")', () => {
    const src = fs.readFileSync(path.join(REPO, 'web/src/modules/students/hoSo/oDiem.tsx'), 'utf8');   // 23/12: ô điểm thi thật của hồ sơ nằm ở `ODiem`
    assert(src.includes('(v: number) => fmtBand(v)!') && src.includes('· ${m.nhan}: ${x.chu}`') && /<OTuanDay [^>]*nhan=\{nhan\}/.test(src), 'nhãn đọc màn còn ghép số thô');
  });

  check('A-5 (N11) · mô tả quyền student.edit_more dùng MỘT tên "Tạm dừng / Kết thúc học" (không còn "Thôi học")', () => {
    const moTa = d.MO_TA_QUYEN['student.edit_more'].moTa as string;
    assert(moTa.includes('Tạm dừng / Kết thúc học') && !/Thôi học/.test(moTa), moTa);
  });

  check('E-10 (N52) · hồ sơ lớp: badge việc theo cờ máy chủ (workOps / workCx), CX không rơi nhánh GV', () => {
    const src = fs.readFileSync(path.join(REPO, 'web/src/modules/classes/DauTrangLop.tsx'), 'utf8');
    assert(src.includes('const laQl = laVaiQuanLy(session?.roles) || !!session?.nav?.workOps || !!session?.nav?.workCx;') && src.includes('soViecQuaHan: laQl ? soViecQuaHan : 0'), 'DauTrangLop chưa dùng cờ máy chủ cho vai quản lý');
  });
}
