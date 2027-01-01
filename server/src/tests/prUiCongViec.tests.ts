/**
 * PHÉP KIỂM V5 · UI-CONG-VIEC (`08` mục 6 dòng UI-CONG-VIEC; T01, T14) — luật thuần của danh sách Công việc:
 *  · T01 + CONG-VIEC-2: mọi em (kể cả một việc) → một khối tên em + từng việc; dòng gộp lớp chỉ một em ("1 em · 2 việc") tách ra; dòng nhiều em / làm cả dòng giữ;
 *  · T14: vạch hạn Chấm điểm — quá hạn · đến hết Chủ nhật tuần này · sau đó.
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { THAM_SO_DICH } from '../../../shared/domain/chiNhanhMacDinh.ts';

export async function runPrUiCongViecTests(t: YThucTestKit) {
  const { check, assert } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const fs = await import('node:fs');
  console.log('\nV5 · UI-CONG-VIEC — dòng theo HV, vạch hạn');
  const v = (key: string, studentId: number | null, con?: any[]) => ({ key, studentId, studentName: studentId ? `HV ${studentId}` : 'Lớp A', classCode: 'A', con });

  check('UI-CONG-VIEC T01 · HV có Case R + Case W1 (gộp lớp một HV) → một khối HV hai việc, đứng ở chỗ việc đầu', () => {
    const ds = [v('x', 1), v('gop:1', null, [v('r', 2), v('w', 2)]), v('y', 3)];
    const ra = d.xepTheoEm(ds, () => false);
    assert(ra.map((m: any) => m.kieu).join(',') === 'em,em,em', `kiểu: ${ra.map((m: any) => m.kieu)}`);
    assert(ra[1].viec.map((x: any) => x.key).join(',') === 'r,w' && ra[1].ten === 'HV 2', 'khối HV = hai việc của HV 2');
    assert(ra[0].viec.length === 1 && ra[0].ten === 'HV 1', 'CONG-VIEC-2: HV một việc cũng là khối HV (một dáng)');
  });
  check('UI-CONG-VIEC T01 · hai việc lẻ cùng HV ở xa nhau → gom về chỗ việc đầu; dòng gộp nhiều HV và dòng làm cả dòng giữ nguyên', () => {
    const nhieu = v('gop:2', null, [v('a', 5), v('b', 6)]);
    const caDong = v('gop:3', null, [v('c', 7), v('e', 7)]);
    const ra = d.xepTheoEm([v('p', 4), nhieu, caDong, v('q', 4)], (x: any) => x.key === 'gop:3');
    assert(ra.length === 3 && ra[0].kieu === 'em' && ra[0].viec.map((x: any) => x.key).join(',') === 'p,q', 'khối HV 4 = p, q');
    assert(ra[1].it === nhieu && ra[2].it === caDong, 'gộp nhiều HV / làm cả dòng giữ');
  });
  check('CONG-VIEC-2 · việc tiếp đi hết nhóm: sau việc đang mở rồi vòng lên đầu nhóm; hết nhóm → null', () => {
    const ds = [{ key: 'a', nhom: 'cham', mine: true }, { key: 'b', nhom: 'case', mine: true }, { key: 'c', nhom: 'cham', mine: true }, { key: 'd', nhom: 'cham', mine: true }];
    const ke = (hien: string, xong: string[] = []) => d.viecKeTiepVong(ds, hien, (x: any) => !xong.includes(x.key))?.key ?? null;
    assert(ke('c') === 'd', 'sau việc đang mở trước');
    assert(ke('d') === 'a', 'việc cuối nhóm → vòng lên đầu nhóm (bỏ nhóm khác b)');
    assert(ke('d', ['a', 'c']) === null, 'cả nhóm xong → null (thẻ Hết việc)');
    assert(ke('zz') === null, 'việc đang mở không còn → null');
  });
  check('VIEC-XONG-AN (PTA rà #1905) · việc đang mở đã rời danh sách (dải hết giờ) chèn lại đúng vị trí đã nhớ → "Việc tiếp ›" còn', () => {
    const ds = [{ key: 'a', nhom: 'case', mine: true }, { key: 'c', nhom: 'case', mine: true }, { key: 'd', nhom: 'case', mine: true }];
    const vt = new Map([['a', 0], ['b', 1], ['c', 2], ['d', 3]]);
    const b = { key: 'b', nhom: 'case', mine: true };
    const ra = d.chenTheoViTri(ds, b, (x: any) => vt.get(x.key));
    assert(ra.map((x: any) => x.key).join(',') === 'a,b,c,d', `thứ tự: ${ra.map((x: any) => x.key)}`);
    assert(d.viecKeTiepVong(ds, 'b', () => true) === null, 'ca lỗi: không chèn → không có việc tiếp');
    assert(d.viecKeTiepVong(ra, 'b', (x: any) => x.key !== 'b')?.key === 'c', 'chèn → việc tiếp là c');
    assert(d.chenTheoViTri(ra, b, (x: any) => vt.get(x.key)).length === 4, 'đã có → không chèn lần hai');
    assert(d.chenTheoViTri(ds, { key: 'z', nhom: 'case', mine: true }, () => undefined).at(-1).key === 'z', 'không nhớ vị trí → cuối (vẫn vòng được)');
  });
  check('UI-CONG-VIEC T14 · vạch hạn: quá hạn · đến hết CN tuần này · sau (hôm nay T2 14/09 → CN 20/09)', () => {
    const ds = [{ urgency: 'overdue', due: '2026-09-09' }, { urgency: 'normal', due: '2026-09-20' }, { urgency: 'normal', due: '2026-09-23' }];
    const r = d.chiaVachHan(ds, '2026-09-14');
    assert(r.quaHan.length === 1 && r.denHetTuan.length === 1 && r.sau.length === 1 && r.cuoiTuan === '2026-09-20', JSON.stringify(r));
  });
  check('CV-HANG-DEU · khuôn A (24/11): chi tiết MỘT dòng (cắt "…", đủ chữ ở title), cột hạn không chứa người giữ việc', () => {
    const s = fs.readFileSync('web/src/modules/congViec/DanhSachViec.tsx', 'utf8');
    const css = fs.readFileSync('web/src/index.css', 'utf8');
    assert(/\.cvA-ct \{[^}]*white-space: nowrap[^}]*text-overflow: ellipsis/.test(css), '.cvA-ct phải một dòng, cắt "…"');
    assert(!/NguoiGiu/.test(s.slice(s.indexOf('function HanA'), s.indexOf('const chipMucA'))), 'HanA còn người giữ việc (cột hạn chỉ ngày)');
  });
  check('Đợt 12 mục 19 · đổi người xem: chỉ khoá bấm khi ĐANG tải — tải hỏng thì `cu` còn bật (useApi giữ dữ liệu cũ) mà dòng phải bấm lại được', () => {
    const s = fs.readFileSync('web/src/modules/congViec/HoTroHocVienTab.tsx', 'utf8');
    assert(s.includes("inert: cu && refreshing ? '' : undefined"), '#cv-tab-than phải inert theo cu && refreshing');
  });
  check('Đợt 12 PTA-26 · " · " trước chữ phụ theo ô chi tiết CÓ VẼ gì, không theo chuỗi `chu` (Thi thật chưa có ngày thi: chu rỗng, tên việc vẫn vẽ)', () => {
    const s = fs.readFileSync('web/src/modules/congViec/DanhSachViec.tsx', 'utf8');
    const css = fs.readFileSync('web/src/index.css', 'utf8');
    assert((s.match(/className="cv-kt-them /g) ?? []).length === 4 && !/dauGv|chu \? ' · '/.test(s), 'chữ phụ + người phụ trách ở hai dáng dòng dùng chung lớp cv-kt-them, không tự chèn dấu theo `chu`');
    assert(css.includes(".cv-kt:not(:empty) ~ .cv-kt-them::before, .cv-kt-them ~ .cv-kt-them::before { content: ' · '; }"), 'thiếu luật CSS chèn dấu khi phía trước có nội dung');
  });
  check('Đợt 12 mục 27 · việc Trao đổi với PH sau Meeting mở panel của đúng HV, không mở lưới Phối hợp cả lớp (N374: mỗi HV một dòng)', () => {
    const s = fs.readFileSync('web/src/modules/congViec/PanelViec.tsx', 'utf8');
    assert(/case 'bao_ph_yt': case 'phoi_hop_tvv':[\s\S]{0,400}if \(it\.viecId \|\| it\.group === 'bao_ph_yt'\) return <PanelBaoPhTvv/.test(s), 'phoi_hop_tvv có việc của HV → PanelBaoPhTvv');
  });
  check('Đợt 12 mục 15 · dòng chỉ theo dõi Báo cáo PH quá ngày: ô Hạn không đỏ, không vàng (cùng luật đếm quá hạn / gần hạn)', () => {
    const muc = (key: string, due: string) => d.mucHanDong({ key, due }, '2026-12-23', '09:00');
    assert(muc('bc-dot:1:2026-12-20:x', '2026-12-20') === 'xa' && muc('bc-dot:1:2026-12-24:x', '2026-12-24') === 'xa', 'dòng theo dõi phải để màu thường');
    assert(muc('mgmt:1', '2026-12-20') === 'qua' && muc('mgmt:1', '2026-12-24') === 'sap', 'việc của người xem giữ màu hạn');
    const s = fs.readFileSync('web/src/modules/congViec/DanhSachViec.tsx', 'utf8');
    assert(s.slice(s.indexOf('function HanA'), s.indexOf('const chipMucA')).includes('mucHanDong(it, homNay, gioNay)'), 'HanA phải lấy màu từ mucHanDong');
  });
  check('Đợt 12 mục 26 · giờ quốc tế 23:30 ngày 22 = ngày 23 ở Việt Nam: tính ngày không cắt 10 ký tự đầu', () => {
    const k = d.dotDaXong({ viPham: [{ id: 1, trangThai: 'khong_xu_ly', khongXuLy: { luc: '2026-12-22T23:30:00.000Z' } }], dongThoiGian: [{ loai: 'xu-ly', id: 9, ngay: '2026-12-22' }] });
    assert(k?.lan === null && k.vpIds[0] === 1, `"Không xử lý" 06:30 ngày 23 phải mới hơn lần ngày 22: ${JSON.stringify(k)}`);
    assert(d.ngayNgan('2026-12-22T23:30:00.000Z') === '23/12/26', 'ngayNgan phải ra 23/12/26');
    const cat = /([Ll]uc|At|_at|\.at)\b[^,;]{0,20}\.slice\(0, ?10\)/;
    const sot: string[] = [];
    for (const goc of ['web/src', 'shared/domain']) for (const f of fs.readdirSync(goc, { recursive: true }) as string[]) {
      if (/\.tsx?$/.test(f)) fs.readFileSync(`${goc}/${f}`, 'utf8').split('\n').forEach((dong, i) => { if (cat.test(dong) && !dong.includes('ngayTheoGioVN(')) sot.push(`${f}:${i + 1}`); });
    }
    assert(!sot.length, `còn cắt 10 ký tự đầu của giờ quốc tế: ${sot.join(' ')}`);
  });
  check('Đợt 12 mục 23 · Công việc → Lưu trữ: tham số lọc không trùng tên tham số "link trỏ tới đích" (trùng thì Lưu trữ bỏ chi nhánh mặc định)', () => {
    const s = fs.readFileSync('web/src/modules/congViec/HoTroHocVienTab.tsx', 'utf8');
    const khoi = s.slice(s.indexOf('const duongLuuTru'), s.indexOf('return `/hoc-vien/luu-tru?'));
    const khoa = [...khoi.matchAll(/s\.set\('(\w+)'|[{,] (\w+):/g)].map((m) => m[1] ?? m[2]);
    assert(khoa.includes('nhom') && khoa.length >= 5, `không đọc được tham số: ${khoa.join(',')}`);
    assert(!khoa.some((k) => (THAM_SO_DICH as readonly string[]).includes(k!)), `tham số trùng link đích: ${khoa.join(',')}`);
  });
  check('Đợt 12 N358 · Đang theo dõi: cột Việc chỉ tên việc chính + một mẩu của `tenTheoDoi`, N493 (không "Đang ở {bước}", không "còn n HV chưa báo PH"); người vẫn tách từ nhãn, giữ "đã bỏ"', () => {
    const s = fs.readFileSync('web/src/modules/congViec/TabTheoDoi.tsx', 'utf8');
    const ham = s.slice(s.indexOf('function chuDong('), s.indexOf('/** Cột HV'));
    assert(ham.includes('const ten = soHv(d) || d.classCode || d.dotBc ? tenTheoDoi(d) :') && ham.includes("viec: d.trangThai === 'bo' ? { ...ten, nhat: [ten.nhat, dich(d.nhanTrangThai)]"), 'cột Việc còn ghép thêm chữ ngoài tên việc và "đã bỏ"');
    assert(ham.includes('const [, ...nguoi]') && ham.includes("nguoi.join(' · ')"), 'cột Phụ trách mất người tách từ nhãn máy chủ');
  });
  check('Đợt 12 mục 2 (F3) · xem hồ sơ HV nhờ lớp cũ / lớp sắp vào: web không gọi danh sách lớp đang học (người xem không có quyền lớp đó → 403)', () => {
    const s = fs.readFileSync('web/src/modules/students/StudentDetailPage.tsx', 'utf8');
    const i = s.indexOf('dsDuPhong={');
    assert(i > 0 && s.slice(i, s.indexOf('/roster?', i)).startsWith('dsDuPhong={lopTruocSau && !lopCu && !data.viewer.lopDen && !data.viewer.chiXemCaCn ? async'), 'danh sách dự phòng vẫn gọi roster khi người xem chỉ có quyền lớp cũ / lớp sắp vào / cùng chi nhánh (N368 ④)');
  });
  check('Đợt 12 mục 22 (U5) · chỉ lọc lớp (không gõ tìm, đang xem Chưa hoàn thành): cột trái không thêm mục chỉ có việc đã xong', () => {
    const s = fs.readFileSync('web/src/modules/congViec/HoTroHocVienTab.tsx', 'utf8');
    const dong = s.split('\n').find((l) => l.includes('for (const k of thuTuTab)') && l.includes('demDx?.[k]')) ?? '';
    assert(dong.includes("((tim || tt !== 'chua') && (demDx?.[k] ?? 0) > 0)"), `mục chỉ có việc đã xong vẫn tự thêm khi lọc lớp: ${dong.trim()}`);
  });
}
