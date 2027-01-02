/** PHÉP KIỂM PR-NEN — thành phần chung: ô ngày, "Khác", chọn người, trạng thái, đang chọn, panel, bàn phím (kế hoạch 2026-09-28). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { YThucTestKit } from './yThuc.tests.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const REPO = path.join(ROOT, '..');
const doc = (f: string) => fs.readFileSync(path.join(REPO, f), 'utf8');
/** Mọi .ts/.tsx dưới `dir` (đường dẫn tương đối, dấu /). Khối 5–9 dùng lại cho phép kiểm quét. */
function tepNguon(dir: string): string[] {
  const out: string[] = [];
  const di = (d: string) => { for (const e of fs.readdirSync(path.join(REPO, d), { withFileTypes: true })) {
    const p = `${d}/${e.name}`; if (e.isDirectory()) di(p); else if (/\.tsx?$/.test(e.name)) out.push(p); } };
  di(dir); return out;
}

export async function runThanhPhanChungTests(t: YThucTestKit) {
  const { check, assert } = t;
  const d = await import('../../../shared/domain/index.ts');
  console.log('\nPR-NEN · Thành phần chung');
  const H = '2026-09-28'; // Thứ Hai

  check('OCHON-GAN-DAY · nhóm "Gần đây": dời (không nhân đôi) mục vừa chọn lên đầu, gần nhất trước, tối đa 3; danh sách ngắn / đang gõ / hỏng localStorage → như cũ', () => {
    const N = { ganDay: 'Gần đây', khac: 'Khác' };
    const rows = Array.from({ length: 10 }, (_, i) => ({ id: i + 1, ten: `Người ${i + 1}`, ...(i < 3 ? { nhom: 'GV của lớp' } : {}) }));
    const x = d.xepGanDay(rows, [{ id: 7, ten: 'Người 7' }, { id: 2, ten: 'Người 2' }, { id: 99, ten: 'Vắng' }], N);
    assert(x.length === 10 && x.map((r: any) => r.id).join() === '7,2,1,3,4,5,6,8,9,10', x.map((r: any) => r.id).join());
    assert(x[0].nhom === 'Gần đây' && x[1].nhom === 'Gần đây' && x[2].nhom === 'GV của lớp' && x[5].nhom === 'Khác', 'nhóm: Gần đây → nhóm cũ → Khác (≥ 2 nhóm để có nhãn)');
    assert(d.xepGanDay(rows.slice(0, 7), [{ id: 2, ten: 'Người 2' }], N).map((r: any) => r.id).join() === '1,2,3,4,5,6,7', '≤ 7 mục (⑤ A6): giữ nguyên');
    assert(d.xepGanDay(rows, [{ id: 2, ten: 'Tên khác' }], N)[0].id === 1, 'khớp id + tên (ô ds đánh id theo vị trí)');
    assert(d.xepGanDay(rows.map((r: any) => (r.id === 2 ? { ...r, tat: 'đã đủ' } : r)), [{ id: 2, ten: 'Người 2' }], N)[0].id === 1, 'mục tắt không đưa lên');
    const boToi = d.xepGanDay(rows, [{ id: 5, ten: 'Người 5' }, { id: 2, ten: 'Người 2' }], N, 5);
    assert(boToi[0].id === 2 && boToi.filter((r: any) => r.nhom === 'Gần đây').length === 1 && boToi.filter((r: any) => r.id === 5).length === 1, 'có dòng "Tôi": người dùng hiện tại không lên Gần đây, vẫn còn một lần trong danh sách');
    let g: any[] = [];
    for (const id of [1, 2, 3, 2, 4]) g = d.themGanDay(g, { id, ten: `Người ${id}` });
    assert(g.map((m) => m.id).join() === '4,2,3', `gần nhất trước, không trùng, tối đa ${d.GAN_DAY_TOI_DA}: ${JSON.stringify(g)}`);
    for (const bad of [null, '', '{', '"x"', '[{"id":"1","ten":2}]']) assert(JSON.stringify(d.docChuoiGanDay(bad)) === '[]', `hỏng → rỗng: ${bad}`);
    const pp = doc('web/src/ui/PeoplePicker.tsx');
    assert(/for \(const r of rowsHien\) out\.push/.test(pp) && /if \(term\.trim\(\)\) return ds2;/.test(pp) && /xepGanDay\(/.test(pp), 'phím ↑ ↓ Enter đi theo `options` dựng từ danh sách đã xếp; đang gõ → không nhóm Gần đây');
    assert((pp.match(/localStorage\.(get|set)Item/g) ?? []).length === 2 && /try \{ return khoaGanDay \?/.test(pp) && /try \{ localStorage\.setItem/.test(pp), 'localStorage bọc try/catch');
    assert(/pisa-gan-day:\$\{session\.user\.id\}/.test(pp) && !/api\.(get|post)\([^)]*gan/.test(pp), 'theo người dùng, không gọi máy chủ');
    assert(/coToi \? session\?\.user\?\.id : undefined/.test(pp) && /if \(coToi\) out\.push\(\{ kind: 'toi' \}\)/.test(pp), 'bỏ chính mình khỏi Gần đây đúng khi ô có dòng "Tôi"');
  });

  check('QC-Q82 · Nhập điểm việc của người khác: câu quy chế như của mình (bcph 30/11 bỏ "Bạn nhập hộ · "); trước tuần Test = máy tự dời về tuần này (NHAP-DIEM-a, không hỏi, không nhờ QL)', () => {
    const q = (o: any) => d.quyCheNhapDiem({ thuong: false, homNay: H, ...o }).chu as string;
    const truoc = q({ tuanThi: '2026-10-12' });
    assert(truoc === `Chưa tới tuần Test ${d.tuanLich('2026-10-12', H)} · lưu điểm thì hệ thống dời về tuần này`, truoc);
    assert(!/nhờ Head|hỏi dời/.test(truoc), 'không còn câu "nhờ QL dời lịch" / "hỏi dời"');
    assert(/TỰ DỜI kỹ năng đó[\s\S]*VỀ TUẦN NÀY, không hỏi, không cần Quản lý/.test(doc('server/src/fasttrack/skillSchedule.ts')), 'câu neo vào luật doiVeTuanNayNeuChua');
    assert(!/nhapHo/.test(doc('web/src/modules/congViec/PanelViec.tsx')) && !/nhapHo=\{/.test(doc('web/src/modules/worklist/PanelGvTre.tsx')), 'không còn cờ nhập hộ ở panel Nhập điểm');
    assert(!/DaiLamThay|Bạn đang làm thay/.test(doc('web/src/modules/worklist/PanelGvTre.tsx')), 'panel GV trễ chấm không có dải làm thay');
  });

  check('QC-GAN · Q74 / Q75 / Q77 Cuối khoá: câu khớp mã (hạn chốt từ mocLoTrinh, Tutor từ mocThuong) và gắn đúng chỗ; Q83 gỡ (N108 bỏ việc Admin Xuất báo cáo PH)', () => {
    const q = (o: any) => d.quyCheChotLoTrinh({ trungTam: false, khacGoiY: false, tutor: 10, hanChot: null, homNay: H, ...o }).chu as string;
    const moc = d.mocLoTrinh('2026-10-05');
    assert(q({ hanChot: moc.hanChot }) === `Hạn ${d.shortDate(moc.hanChot, H)} · tới Thứ Hai tuần bắt đầu hệ thống tự chuyển lớp`, q({ hanChot: moc.hanChot }));
    assert(!/thứ Năm/i.test(q({ hanChot: moc.hanChot })), 'không cứng "thứ Năm" — hạn chốt cấu hình được');
    assert(q({ khacGoiY: true }) === 'Khác gợi ý: cần lý do', 'Q75');
    const n = d.mocThuong().khongDatKyVong.tutor;
    assert(q({ khacGoiY: true, trungTam: true, tutor: n }) === `Do Trung tâm: Case + Học Tutor ${n} buổi mỗi kỹ năng cho GV lớp FT`, 'Q77 thắng Q75');
    assert(!('quyCheXuatBaoCaoPh' in d), 'N108: còn câu Q83 (việc Admin Xuất báo cáo PH)');
    assert(/Tới Thứ Hai tuần bắt đầu mới thi\s*\*?\s*hành/.test(doc('server/src/classes/lenhChuyen.ts')), 'câu Q74 theo luật thi hành lệnh (Thứ Hai tuần bắt đầu)');
    const ck = doc('web/src/modules/classes/CuoiKhoaLop.tsx');
    assert(/quyCheChotLoTrinh\(/.test(ck) && !/<NutLuat/.test(ck) && /quyChe=\{quyChe\}/.test(ck) && !/<DongQuyChe/.test(ck), 'Cuối khoá: không ⓘ (L15, PR-24) — câu quy chế vào "?" (panel) / Hướng dẫn');
    assert(/⚠ \{t\('Ghi lý do ngắn'\)\}/.test(ck), 'GIỮ cảnh báo chặn từng dòng "Ghi lý do ngắn" (không phải chú thích)');
    assert(!/quyCheXuatBaoCaoPh/.test(doc('web/src/modules/classes/TabBaoCaoPh.tsx')), 'N108: còn ⓘ Q83 cạnh nút Xuất');
    const bcph = doc('web/src/modules/classes/TabBaoCaoPh.tsx') + doc('web/src/modules/classes/VietBc.tsx');
    assert(!/quyChe=\{/.test(bcph) && /ghiQuyCheMo\(qc\)/.test(bcph), 'L15 (#2781): panel Báo cáo PH không ⓘ quy chế — câu vào "?" Hướng dẫn');
  });

  check('NEN (1) · docONgay kiểu ngày: dd/mm/yyyy, dd/mm (năm của hôm nay), d/m/yyyy, dấu . và -', () => {
    const ok = (s: string, k: any, iso: string, l?: any) => { const r = d.docONgay(s, k, H, l); assert(r.iso === iso, `${s} → ${JSON.stringify(r)}`); };
    ok('28/09/2026', 'ngay', '2026-09-28'); ok('28/9', 'ngay', '2026-09-28'); ok('1/10/2026', 'ngay', '2026-10-01');
    ok(' 05.10.2026 ', 'ngay', '2026-10-05'); ok('5-10-2026', 'ngay', '2026-10-05');
    const r0 = d.docONgay('   ', 'ngay', H); assert(r0.iso === null && r0.loi === null, 'ô trống không phải lỗi');
  });
  check('PR nhỏ ngày (K7) · ô ngày hiện dd/mm/yy; gõ lại 2 số năm hoặc 4 số năm đều nhận; 2 số theo cửa sổ năm nay −49 … +50', () => {
    assert(d.hienONgay('2026-12-16', 'ngay') === '16/12/26', d.hienONgay('2026-12-16', 'ngay'));
    for (const [s, iso] of [['16/12/26', '2026-12-16'], ['16/12/2026', '2026-12-16'], ['5/3/95', '1995-03-05'], ['05/03/10', '2010-03-05'], ['1/1/76', '2076-01-01'], ['1/1/77', '1977-01-01']]) {
      const r = d.docONgay(s, 'ngay', H); assert(r.iso === iso, `${s} → ${JSON.stringify(r)}`);
    }
    const c = d.chotONgay('16/12/26', '2026-12-16', 'ngay', H); assert(c.phat === null && c.loi === null, 'Tab qua chữ ô tự hiện: không báo đổi');
    assert(!d.canDongBoONgay('16/12/26', '2026-12-16', 'ngay', H), 'chữ dd/mm/yy ứng đúng giá trị');
  });
  check('NEN (1) · docONgay báo lỗi bằng chữ, không nhận ngày không có thật', () => {
    const loi = (s: string, k: any, cau: string, l?: any) => { const r = d.docONgay(s, k, H, l); assert(r.iso === null && r.loi === cau, `${s} → ${JSON.stringify(r)}`); };
    loi('31/02/2026', 'ngay', 'Ngày không có thật'); loi('abc', 'ngay', 'Gõ dạng dd/mm/yy');
    loi('28/09/226', 'ngay', 'Năm gõ 2 hoặc 4 số, ví dụ 28/09/26');
    loi('29/09/2026', 'ngay', 'Không được sau hôm nay', { toiDa: H });
    loi('27/09/2026', 'ngay', 'Không được trước hôm nay', { toiThieu: H });
    loi('05/10/2026', 'ngay', 'Không được sau 04/10/26', { toiDa: '2026-10-04' });
    loi('13/2026', 'thang', 'Gõ dạng mm/yyyy');
  });
  check('NEN (1) · tuần nhảy về Thứ Hai; mốc cuối = Chủ nhật, cắt về hôm nay khi là tuần hiện tại', () => {
    assert(d.docONgay('30/09/2026', 'tuan', H).iso === '2026-09-28', 'T4 → T2');
    assert(d.docONgay('23/09/2026', 'tuan', H, { moc: 'cuoi' }).iso === '2026-09-27', 'cuối tuần trước');
    assert(d.docONgay('28/09/2026', 'tuan', '2026-09-30', { moc: 'cuoi' }).iso === '2026-09-30', 'cắt về hôm nay');
    assert(d.docONgay('28/09/2026', 'tuan', '2026-09-30', { moc: 'cuoi', catHomNay: false }).iso === '2026-10-04', 'hạn tương lai không cắt');
  });
  check('NEN (1) · tuần tương lai không bị cắt về hôm nay; Gần đây có tuần tới khi chỉ nhận từ tuần này', () => {
    const r = d.docONgay('12/10/2026', 'tuan', H, { moc: 'cuoi', toiDa: H }); assert(r.loi === 'Không được sau ' + d.tuanLich(H, H), JSON.stringify(r));   // ô tuần nói mã tuần (UXF-b), không nói "hôm nay"
    assert(d.docONgay('12/10/2026', 'tuan', H, { moc: 'cuoi' }).iso === '2026-10-18', 'tuần tương lai giữ Chủ nhật thật');
    const w = d.goiYGanDay('tuan', H, { toiThieu: H });
    assert(w.length === 3 && w[0].nhan === 'Tuần này' && w[0].giaTri === H && w.every((x: any) => x.giaTri >= H)
      && w.map((x: any) => x.nhan).join(' · ') === 'Tuần này · Tuần sau · 2 tuần sau', JSON.stringify(w));
    const c = d.goiYGanDay('tuan', '2026-09-30', { toiThieu: H, moc: 'cuoi' });
    assert(c.map((x: any) => x.giaTri).join(',') === '2026-09-30,2026-10-11,2026-10-18', JSON.stringify(c));
  });
  check('NEN (1) · tháng và ngày-hoặc-tháng: m/yyyy là tháng, dd/mm[/yyyy] là ngày', () => {
    assert(d.docONgay('9/2026', 'thang', H).iso === '2026-09', 'tháng');
    assert(d.docONgay('28/09/2026', 'thang', H).iso === '2026-09', 'gõ cả ngày vẫn lấy tháng');
    assert(d.docONgay('10/2026', 'ngay-hoac-thang', H).iso === '2026-10', 'chỉ tháng');
    assert(d.docONgay('15/10/2026', 'ngay-hoac-thang', H).iso === '2026-10-15', 'ngày');
    assert(d.docONgay('15/10', 'ngay-hoac-thang', H).iso === '2026-10-15', 'ngày thiếu năm');
    const r = d.docONgay('08/2026', 'thang', H, { toiThieu: H }); assert(r.loi === 'Không được trước tháng 09/2026', JSON.stringify(r));
  });
  check('NEN (1) · hiện: ngày dd/mm/yy · tháng mm/yyyy · ô tuần hiện mã tuần, phụ "21/09/26 – 27/09/26"; không bao giờ ISO', () => {
    assert(d.hienONgay('2026-09-28', 'ngay') === '28/09/26' && d.hienONgay('2026-10', 'thang') === '10/2026', 'hien');
    assert(d.hienONgay('2026-10', 'ngay-hoac-thang') === '10/2026' && d.hienONgay('', 'ngay') === '', 'hien 2');
    assert(d.phuONgay('2026-09-21', 'tuan', H) === '21/09/26 – 27/09/26', d.phuONgay('2026-09-21', 'tuan', H));
    assert(d.phuONgay('2026-09-28', 'ngay', H) === '', 'ngày không có dòng phụ');
  });
  check('NEN (1) · Gần đây theo luật từng chỗ; lưới tháng tròn tuần', () => {
    const g = d.goiYGanDay('ngay', H, { toiDa: H });
    assert(g.length === 5 && g[0].nhan === 'Hôm nay, 28/09/26' && g[1].giaTri === '2026-09-27', JSON.stringify(g));
    const w = d.goiYGanDay('tuan', H, {});
    assert(w[0].nhan === 'Tuần này' && w[0].giaTri === H && w.length === 3, JSON.stringify(w));
    const tl = d.goiYGanDay('ngay', H, { toiThieu: H });
    assert(tl.length === 5 && tl.every((x: any) => x.giaTri >= H) && tl[0].nhan === 'Hôm nay, 28/09/26', JSON.stringify(tl));
    const m = d.goiYGanDay('thang', H, {}); assert(m[0].giaTri === '2026-09' && m[0].nhan === 'Tháng này', JSON.stringify(m));
    const l = d.luoiThang(2026, 9);
    assert(l.length === 5 && l[0][0] === '2026-08-31' && l[4][6] === '2026-10-04' && l.every((h: string[]) => h.length === 7), JSON.stringify(l));
  });
  check('L14 · L18 (chủ SP 07/12, mockup v35 c1) · khối Tuyến không lặp tên tuyến, bước ○ không ghi câu điều kiện; bấm ˅ = trường ngắn nhãn | giá trị', () => {
    const kt = doc('web/src/modules/yThuc/KhoiTuyen.tsx');
    assert(!/ten-tn/.test(kt) && /aria-label=\{t\('Tuyến · \{ten\}'/.test(kt), 'đầu khối không lặp tên tuyến (tên vẫn ở aria-label)');
    assert(/: b\.ngay \? ngay\(b\.ngay\) : null;/.test(kt) && /\[t\('Tới lượt'\), b\.trangThai === 'cho' && b\.chiTiet \? dich\(b\.chiTiet\) : null\]/.test(kt) && !/t\('Người'\)/.test(kt), 'câu điều kiện của bước ○ chỉ ở phần mở; phần mở không lặp người / ngày / hạn');
    assert(/const coNd = !b\.khongQuyen && \(truong\.length > 0 \|\| !!rieng\)/.test(kt), 'bước không còn gì mới → không ˅');
    assert(/className="k">\{k\}<\/span>/.test(kt) && /\.nd-than \{[^}]*display: grid; grid-template-columns: 96px minmax\(0,1fr\)/.test(doc('web/src/index.css')), 'phần mở = lưới nhãn | giá trị');
  });
  check('NEN (1) · "Khác": ≥ 3 ký tự, nhận ra mọi mã Khác, ghép vào mô tả khi không có cột riêng', () => {
    assert(d.KHAC_TOI_THIEU === 3, 'hằng số');
    for (const m of ['other', 'khac', 'other_proposal', 'student.reading.other']) assert(d.laKhac(m), m);
    for (const m of ['tutor', 'homework', '', null]) assert(!d.laKhac(m as any), String(m));
    assert(d.kiemGhiRoKhac('') === 'Ghi rõ "Khác" là gì' && d.kiemGhiRoKhac(' ab ') === 'Cần ít nhất 3 ký tự (đang có 2)', 'kiem');
    assert(d.kiemGhiRoKhac('Đi muộn giờ ăn') === null, 'đủ');
    assert(d.ghepKhac('Mượn máy bạn', 'Dùng điện thoại trong giờ') === 'Mượn máy bạn — Dùng điện thoại trong giờ', 'ghép');
    assert(d.ghepKhac('Mượn máy', '') === 'Mượn máy' && d.ghepKhac('', 'x y z') === 'x y z', 'một bên trống');
    assert(d.ghepKhac('Mượn máy', 'Mượn máy — lần 2') === 'Mượn máy — lần 2', 'không ghép hai lần khi sửa');
  });
  check('NEN (1) · 6 nhãn trạng thái (brainstorm C.2); Quá hạn luôn kèm số ngày khi biết', () => {
    assert(d.TRANG_THAI.map((x: any) => d.NHAN_TRANG_THAI[x]).join(' · ') === 'Chưa xong · Đang làm · Chờ duyệt · Quá hạn · Xong · Đã huỷ', 'nhãn');
    assert(d.chuTrangThai('qua-han', 2) === 'Quá hạn · 2 ngày' && d.chuTrangThai('qua-han') === 'Quá hạn' && d.chuTrangThai('xong', 3) === 'Xong', 'chữ');
    assert(d.trangThaiPhoiHop('pending') === 'can-lam' && d.trangThaiPhoiHop('done') === 'xong' && d.trangThaiPhoiHop('removed') === 'da-huy', 'phối hợp');
    assert(d.trangThaiCaseDong('done') === 'xong' && d.trangThaiCaseDong('no_plan') === 'can-lam' && d.trangThaiCaseDong('open') === 'can-lam' && d.trangThaiCaseDong('chua_xu_ly') === 'can-lam'
      && d.trangThaiCaseDong('working') === 'dang-lam' && d.trangThaiCaseDong('dismissed') === 'da-huy', 'case');
  });
  check('NEN (1) · phím: danh sách vòng, Tab vòng trong panel, lịch đi theo ngày/tuần/tháng', () => {
    assert(d.buocDanhSach(3, -1, 'ArrowDown') === 0 && d.buocDanhSach(3, 2, 'ArrowDown') === 0 && d.buocDanhSach(3, 0, 'ArrowUp') === 2, 'vòng');
    assert(d.buocDanhSach(3, 1, 'Home') === 0 && d.buocDanhSach(3, 1, 'End') === 2 && d.buocDanhSach(3, 1, 'a') === null
      && d.buocDanhSach(0, -1, 'ArrowDown') === null, 'khác');
    assert(d.buocVongFocus(4, 3, false) === 0 && d.buocVongFocus(4, 0, true) === 3 && d.buocVongFocus(4, -1, false) === 0, 'tab');
    assert(d.buocLich(H, 'ArrowRight') === '2026-09-29' && d.buocLich(H, 'ArrowUp') === '2026-09-21' && d.buocLich(H, 'End') === '2026-10-04', 'lịch');
    assert(d.buocLich('2026-01-31', 'PageDown') === '2026-02-28' && d.buocLich(H, 'Enter') === null, 'tháng sau kẹp cuối tháng');
  });

  check('NEN (2) · máy chủ: Khác cần ≥ 3 ký tự ghi rõ, bỏ luật 30 ký tự; tìm người không cần gõ 3 ký tự', () => {
    const src = doc('server/src/yThuc/violations.ts') + doc('server/src/cases/cases.ts') + doc('shared/domain/yThuc.ts');
    assert(!/VIOLATION_OTHER_DESCRIPTION_MIN|summary\.length < 30/.test(src), 'còn luật 30 ký tự');
    for (const f of ['server/src/cases/cases.ts', 'server/src/yThuc/xuLy.ts',
      'server/src/yThuc/phoiHop.ts', 'server/src/cases/sosAuto.ts', 'server/src/routes/index.ts'])
      assert(/kiemGhiRoKhac\(/.test(doc(f)), `${f} chưa kiểm bằng kiemGhiRoKhac`);
    assert(!/term\.length < 3/.test(doc('server/src/platform/timNguoi.ts')), 'còn ngưỡng 3 ký tự');
  });

  check('NEN (3) · ONgay/LichNho: không ô lịch trình duyệt, không đồng hồ trình duyệt; ChonNgay là lớp bọc; WeekPicker dùng LichNho', () => {
    const ui = ['web/src/ui/ONgay.tsx', 'web/src/ui/LichNho.tsx', 'web/src/ui/ChonNgay.tsx', 'web/src/ui/Filters.tsx'].map(doc).join('\n');
    assert(!/type="date"|type="month"/.test(ui), 'còn ô lịch trình duyệt trong ui/');
    assert(!/new Date\(\)|Date\.now\(/.test(ui), 'đọc đồng hồ trình duyệt');
    const cn = doc('web/src/ui/ChonNgay.tsx');
    assert(!/<select/.test(cn) && /<ONgay/.test(cn) && !/· Đổi|>Đổi</.test(cn), 'ChonNgay chưa là lớp bọc ONgay / còn dòng "hôm nay · Đổi"');
    const f = doc('web/src/ui/Filters.tsx');
    assert(/<LichNho/.test(f) && !/function monthGrid/.test(f), 'WeekPicker chưa dùng LichNho');
    assert(/createPortal/.test(doc('web/src/ui/LichNho.tsx')) && /Gần đây/.test(doc('web/src/ui/LichNho.tsx')), 'lịch không qua portal / thiếu Gần đây');
  });

  check('NEN (4) · thành phần chung: OKhac ≥ 3, đang chọn ≠ nút chính, 6 nhãn, focus panel, menu mũi tên, ChonNguoi không bắt gõ', () => {
    const ok = doc('web/src/ui/OKhac.tsx');
    assert(/kiemGhiRoKhac\(/.test(ok) && /\.focus\(\)/.test(ok), 'OKhac chưa dùng kiemGhiRoKhac / không tự focus');
    const ui = doc('web/src/ui/ui.tsx');
    for (const x of ['export function NutChon', 'export function BoLocDoan', 'export function NhanTrangThai', 'aria-pressed', '!bg-[color:var(--accent-soft)]', '!border-[color:var(--accent)]'])   // OV-15a: đang chọn = nền nhấn nhạt + viền nhấn (bỏ teal)
      assert(ui.includes(x), `ui.tsx thiếu ${x}`);
    assert(!/doing: 'bg-doing-bg text-doing/.test(ui), 'Status doing còn mượn màu xanh của điểm (A8)');
    assert(/useGiuFocus\(/.test(doc('web/src/ui/KhungPanel.tsx')) && /useGiuFocus\(/.test(doc('web/src/ui/Drawer.tsx')), 'panel/modal chưa giữ focus');
    assert(/buocDanhSach\(/.test(doc('web/src/ui/MenuDong.tsx')), 'menu ⋯ chưa đi bằng mũi tên');
    const pp = doc('web/src/ui/PeoplePicker.tsx');
    assert(!/ít nhất 3 ký tự/.test(pp) && /Dùng tên ngoài hệ thống/.test(pp), 'ChonNguoi còn bắt gõ 3 ký tự / thiếu dòng tên ngoài');
  });

  check('NEN (4) · trả focus: đổi panel tại chỗ về nút mở ban đầu; lịch trong panel về nút lịch; khung chứa còn mở thì về khung', () => {
    /* Cây giả: P (nút trên trang) mở panel A; nút X trong A đổi sang panel B (A bị gỡ); nút Y trong B đổi lại sang A2 (B bị gỡ). */
    const tren = new Set(['P', 'A2', 'nutLich']);
    const khung: Record<string, string> = { X: 'A', Y: 'B', nutLich: 'A2', Z: 'A2' };
    const dich: Record<string, string | null> = { A: 'P', B: 'X', A2: 'Y' };
    const ve = (t: string | null) => d.traFocusVe(t, (x) => tren.has(x), (x) => khung[x] ?? null, (k) => dich[k] ?? null);
    assert(ve('X') === 'P', `B đóng → ${ve('X')}`);
    assert(ve('Y') === 'P', `A2 đóng (qua B rồi A) → ${ve('Y')}`);
    assert(ve('nutLich') === 'nutLich', 'lịch trong panel phải về nút lịch, không mượn chỗ trả của panel');
    assert(ve('Z') === 'A2', 'nút đã gỡ trong khung còn mở → về khung đó');
    assert(ve(null) === null && ve('Q') === null, 'không dấu → null');
    const vong = d.traFocusVe('m', () => false, () => 'k', () => 'm');
    assert(vong === null, 'vòng lặp phải dừng');
  });

  check('NEN (5) · YC-9: không còn ô ngày/tháng của trình duyệt (trừ thanh ngày bản demo — T12 e); không còn NgayDoiDuoc', () => {
    const sai = tepNguon('web/src').filter((f) => !/modules\/platform\/DemoBar\.tsx$/.test(f)
      && /type="date"|type="month"/.test(doc(f)));
    assert(sai.length === 0, sai.join(', '));
    const con = tepNguon('web/src').filter((f) => /NgayDoiDuoc/.test(doc(f)));
    assert(con.length === 0, `còn NgayDoiDuoc: ${con.join(', ')}`);
  });

  check('NEN (5) · chotONgay: chưa sửa không kiểm; xoá chữ báo "" rồi hiện lại value; gõ sai báo "" như ô cũ, giữ chữ + lỗi', () => {
    const toiDa = { toiDa: H };
    const j = (x: unknown) => JSON.stringify(x);
    // Chưa sửa: hạn cũ ngoài luật chỉ Tab qua → không báo, không lỗi.
    const a = d.chotONgay('01/09/26', '2026-09-01', 'ngay', H, { toiThieu: H });
    assert(a.phat === null && a.loi === null, j(a));
    // Xoá chữ (Ngày thực hiện / Bắt đầu theo dõi = hôm nay) → báo '' rồi hiện lại hôm nay.
    const b = d.chotONgay('  ', H, 'ngay', H, toiDa);
    assert(b.phat === '' && b.text === '28/09/26' && b.loi === null, j(b));
    // Gõ ngày không có thật / sau hôm nay → báo '' để form chặn Lưu, giữ chữ đã gõ và lỗi.
    const c = d.chotONgay('31/09/2026', H, 'ngay', H, toiDa);
    assert(c.phat === '' && c.text === '31/09/2026' && c.loi === 'Ngày không có thật', j(c));
    const e = d.chotONgay('29/09/2026', H, 'ngay', H, toiDa);
    assert(e.phat === '' && /Không được sau/.test(e.loi ?? ''), j(e));
    // Gõ sai khi giá trị đã rỗng → không báo lại; gõ đúng → báo ISO, chữ về dạng chuẩn.
    assert(d.chotONgay('31/09/2026', '', 'ngay', H, toiDa).phat === null, 'đã rỗng thì không báo lại');
    const g = d.chotONgay('1/9', H, 'ngay', H, toiDa);
    assert(g.phat === '2026-09-01' && g.text === '01/09/26' && g.loi === null, j(g));
    // Đồng bộ: '' do chính ô báo khi gõ sai giữ nguyên chữ; value đổi thật thì viết lại.
    assert(!d.canDongBoONgay('31/09/2026', '', 'ngay', H, toiDa), 'gõ sai + value "" phải giữ chữ');
    assert(d.canDongBoONgay('28/09/26', '', 'ngay', H, toiDa), 'nơi gọi xoá thật phải viết lại chữ');
    assert(d.canDongBoONgay('31/09/2026', '2026-09-20', 'ngay', H, toiDa), 'nơi gọi đặt ngày khác phải viết lại chữ');
    assert(!d.canDongBoONgay('28/09/26', H, 'ngay', H, toiDa), 'chữ khớp value thì không viết lại');
  });

  check('NEN (6) · YC-8: mọi form có mục "Khác" đi qua OKhac; không còn luật "Khác ≥ 30 ký tự" trên web', () => {
    const ds = ['web/src/modules/cases/QuickReport.tsx', 'web/src/modules/yThuc/CaseSosControls.tsx', 'web/src/modules/cases/CasePanel.tsx' /* CASE-PA-UI: Nguyên nhân sửa tại chỗ */,
      'web/src/modules/cases/FormPa.tsx' /* PR-PA: Thêm / Thay PA dùng FormPa */, /* PR-LUI-a1: Ghi vi phạm bỏ ô Ghi rõ */
      /* PR-YT4: "Khác" của Đề xuất QL duyệt */ 'web/src/modules/yThuc/XacNhanXuLyPanel.tsx'];   // PR-CT: ChuyenLopPanel không còn mục "Khác" — lý do là một ô chữ tự do
    for (const f of ds) assert(/<OKhac\b/.test(doc(f)), `${f} chưa dùng OKhac`);
    const web = tepNguon('web/src').map(doc).join('\n');
    assert(!/VIOLATION_OTHER_DESCRIPTION_MIN|endsWith\('\.other'\) \? 30|Mô tả rõ hơn \(chọn "Khác"\)/.test(web), 'còn luật 30 ký tự');
  });

  check('NEN (6) · tachKhac ngược ghepKhac: tách ở " — " đầu tiên, không có dấu thì Ghi rõ rỗng', () => {
    const j = (x: unknown) => JSON.stringify(x);
    const t = d.tachKhac(d.ghepKhac('Mượn máy bạn', 'Dùng điện thoại trong giờ'));
    assert(t.ghiRo === 'Mượn máy bạn' && t.moTa === 'Dùng điện thoại trong giờ', j(t));
    assert(d.ghepKhac(t.ghiRo, t.moTa) === 'Mượn máy bạn — Dùng điện thoại trong giờ', 'ghép lại ra chuỗi cũ');
    const abc = d.tachKhac('A — B — C');
    assert(abc.ghiRo === 'A' && abc.moTa === 'B — C', j(abc));
    const khong = d.tachKhac('Không nộp bài ba buổi liền');
    assert(khong.ghiRo === '' && khong.moTa === 'Không nộp bài ba buổi liền', j(khong));
  });

  check('NEN (7) · K1-56: loại hạn mới có việc + tiền tố (PR-CT2 bỏ ke-hoach-bo-tro); Xác nhận (Case / PA — OV-12c) thay "Xác minh"', () => {
    for (const k of ['duyet', 'xu-ly-vi-pham', 'mini-test']) assert(d.DEADLINE_KINDS.includes(k as any), `thiếu loại ${k}`);
    assert(!d.DEADLINE_KINDS.includes('ke-hoach-bo-tro' as any), 'PR-CT2: không còn hạn Nộp kế hoạch bổ trợ');
    const v = d.deadlineView({ kind: 'duyet', due: '2026-10-02', today: '2026-09-28' });
    assert(/^Duyệt · hạn 02\/10/.test(v.text), v.text);
    assert(d.deadlineView({ kind: 'xac-minh-sos', due: '2026-09-30', today: '2026-09-28' }).text.startsWith('Xác nhận · '), 'xac-minh-sos');
  });

  check('NEN (7) · T14: ô chọn người mở danh sách ngay; trạng thái quy trình dùng NhanTrangThai', () => {
    assert(/<ChonNguoi/.test(doc('web/src/modules/yThuc/BangPhoiHop.tsx')), 'Phối hợp SOS chưa có ô người thực hiện');
    /* PR-Dọn (Q14): StudentsPage dùng NhanTrangThai chỉ trong WorkQueue (đã xoá — web không gọi) → bỏ khỏi danh sách. */
    for (const f of ['web/src/modules/students/CotCaseHv.tsx' /* CASE-PA-UI: trạng thái Case ở dòng tóm tắt; PA = viên `.tt-pa` (v16) */])   // PR-Pb2-a: CaseBoardPage không còn danh sách
      assert(/<NhanTrangThai\b/.test(doc(f)) && !/<Status kind/.test(doc(f)), `${f} chưa dùng NhanTrangThai`);
  });

  check('NEN (8) · B3: không nút lựa chọn nào dùng btn-primary; E6: tab trang là HangTab, bộ lọc là BoLocDoan', () => {
    const sai = tepNguon('web/src').filter((f) => /\?\s*'btn-primary'\s*:\s*''/.test(doc(f)));
    assert(sai.length === 0, sai.join(', '));
    assert(/<HangTab\b/.test(doc('web/src/modules/platform/AdminPage.tsx')), 'Quản trị còn kiểu tab viên bo');
    /* PR-YT4 (M6): tab Ý thức của LỚP lọc trạng thái bằng khung trái, chỉ còn ô chọn "Nhóm vi phạm" — không còn thanh BoLocDoan. */
    for (const f of ['web/src/modules/yThuc/StudentYThucSection.tsx'])   // 23/12: tab Hành trình không còn bộ lọc
      assert(/<BoLocDoan\b/.test(doc(f)), `${f} chưa dùng BoLocDoan`);
  });

  /* GD-4d (PTA Plan rà #1641): một chân panel việc chỉ MỘT nút "Đóng" — chân thường đã có "Đóng" mặc định (`huy`) thì `NutDongPanel` / `NutVaTiep`
     không vẽ thêm; panel đặt "Đóng" sát nút (⑤ D1a) dùng `huy: null`. */
  check('GD-4d · chân panel việc một nút "Đóng": KhungPanel chặn NutDongPanel khi chân đã có huy; Xác nhận xử lý: Đóng trái, không "Thôi"', () => {
    const khung = doc('web/src/ui/KhungPanel.tsx');
    assert(/DongKhungPanel\.Provider value=\{trongCot \|\| \(chan && !chan\.v3 && huy\) \? null : dong\}/.test(khung), 'KhungPanel phải tắt DongKhungPanel khi chân đã có nút Đóng mặc định');
    assert(/useContext\(DongKhungPanel\)/.test(doc('web/src/ui/KhuonViec.tsx')), 'NutDongPanel phải đọc DongKhungPanel');
    /* PR-C (N293): "Đóng" luôn ở trái như mọi panel việc; N305 ④: không còn nút "Thôi". */
    const xn = doc('web/src/modules/yThuc/XacNhanXuLyPanel.tsx');
    assert(/chan=\{xl \? \{\s*huy: \{ nhan: t\('Đóng'\), onClick: onDong/.test(xn) && !xn.includes("t('Thôi')"), 'Xác nhận xử lý: chân chế độ Xử lý có Đóng trái, không Thôi');
  });

  check('NEN (9) · E1: không còn Drawer; E3: Esc/mũi tên ở đầu trang, "Không tìm thấy học viên", "Bỏ qua tới nội dung"', () => {
    const sai = tepNguon('web/src').filter((f) => /<Drawer\b/.test(doc(f)));
    assert(sai.length === 0, sai.join(', '));
    const h = doc('web/src/modules/platform/Header.tsx');
    assert(/Không thấy “\{q\}” trong phạm vi/.test(h) && /buocDanhSach\(/.test(h) && /'Escape'/.test(h) && /role="combobox"/.test(h), 'Header');
    const a = doc('web/src/App.tsx');
    assert(/Bỏ qua tới nội dung/.test(a) && /id="noi-dung"/.test(a) && /tabIndex=\{-1\}/.test(a), 'App');
  });

  check('NEN (11) · audit: chotTuan (dùng chung ô ngày + lịch); nhãn không bọc ô ngày; lịch/khung thấy focus, vừa màn; focus không rơi về body', () => {
    assert(d.chotTuan('2026-09-30', H, {}) === '2026-09-28', 'tuần mốc đầu → Thứ Hai');
    assert(d.chotTuan('2026-09-30', H, { moc: 'cuoi' }) === H, 'tuần chứa hôm nay, mốc cuối → cắt về hôm nay');
    assert(d.chotTuan('2026-09-30', H, { moc: 'cuoi', catHomNay: false }) === '2026-10-04', 'catHomNay false → Chủ nhật thật');
    assert(d.chotTuan('2026-10-07', H, { moc: 'cuoi' }) === '2026-10-11', 'tuần tương lai giữ Chủ nhật');
    const lich = doc('web/src/ui/LichNho.tsx');
    assert(!/focus:outline-none/.test(lich) && /maxHeight/.test(lich) && /chotTuan\(/.test(lich) && !/function giaTriTuan/.test(lich), 'LichNho');
    assert(/BaoOTrongNhan/.test(doc('web/src/ui/ONgay.tsx')) && /BaoOTrongNhan\.Provider/.test(doc('web/src/ui/KhungPanel.tsx'))
      && /BaoOTrongNhan\.Provider/.test(doc('web/src/ui/ui.tsx')) && /BaoOTrongNhan/.test(doc('web/src/ui/PeoplePicker.tsx')), 'nhãn còn bọc ô ngày/ô chọn người');
    assert(/document\.activeElement/.test(doc('web/src/ui/giuFocus.ts').split('useEffect(')[1] ?? ''), 'giuFocus thiếu dự phòng khi focus đã rơi về body');
    assert(/useState\(!!tuMo\)/.test(doc('web/src/ui/PeoplePicker.tsx')), 'ChonNguoi tự mở danh sách khi vừa vẽ (Q18)');
  });

  check('NEN (R2) · form có useLoiForm: Ghi rõ là một dòng luật, ô ngày bắt buộc nhận id/onBlur; khung Truong/Field không đổi thẻ; nhãn ChonNguoi có đích', () => {
    const m = 'web/src/modules/';
    for (const f of ['cases/QuickReport.tsx' /* CASE-PA-UI: Sửa Case (Ghi rõ) gỡ khỏi ThaoTacCase — Nguyên nhân dùng OKhac */, 'cases/FormPa.tsx',
      'yThuc/XacNhanXuLyPanel.tsx']) {
      /* PR-PA: luật của form PA (gồm Ghi rõ) ở shared/domain/paDongBo.ts (`loiFormPa`). */
      const s = doc(m + f) + (f === 'cases/FormPa.tsx' ? doc('shared/domain/paDongBo.ts') : '');
      /* PR-PA: FormPa đặt tiền tố khoá (`k('ghi-ro')`, `${tien}ghi-ro`) cho Thay PA trong Kết quả. */
      assert(/khoa: (?:'|`\$\{(?:t|tien)\})ghi-ro/.test(s) && /id=\{lf\.oId\((?:k\()?'ghi-ro'\)\)?\}/.test(s) && !/loiGhiRo/.test(s), `${f}: Ghi rõ chưa vào luật useLoiForm / còn cơ chế dự phòng`);
    }
    assert(/id=\{lf\.oId\('tu-tuan'\)\}/.test(doc(m + 'cases/QuickReport.tsx')) && /id=\{lf\.oId\('ngay-lam'\)\}/.test(doc(m + 'cases/ThaoTacCase.tsx'))
      && !/ChonTuan/.test(doc(m + 'cases/CapNhatTuan.tsx')), 'ô ngày bắt buộc chưa nhận id của useLoiForm (PR-SOS Q28-4: Điều chỉnh không còn ô hạn)');
    const khung = doc('web/src/ui/KhungPanel.tsx') + doc('web/src/ui/ui.tsx');
    assert(!/idO \? 'div'/.test(khung) && (khung.match(/coOTuNhan\(children\)/g) ?? []).length === 2, 'khung Truong/Field còn đổi thẻ theo id ô báo lên');
    assert(!/loi \? <div/.test(doc('web/src/ui/KhungPanel.tsx')), 'Truong còn bọc/bỏ bọc ô theo loi (ô dựng lại, mất focus)');
    assert(/<button id=\{oId\}/.test(doc('web/src/ui/PeoplePicker.tsx')) && /const oId = id \?\? `\$\{uid\}-o`/.test(doc('web/src/ui/PeoplePicker.tsx')), 'ChonNguoi đang hiện tên: nhãn không trỏ vào nút Đổi');
  });

  /* V22 (chủ SP 14/11, DESIGN.md): hạn / số quá hạn chỉ bằng MÀU (đỏ quá · vàng gần · thường chưa tới), KHÔNG ⚠ / biểu tượng. ⚠ chỉ còn cho lỗi, chặn,
     xác nhận. Chống tái phát: ⚠ (hay `<IconCanhBao`) đứng trong vài chục ký tự quanh chữ / khoá hạn trên CÙNG một dòng mã (bỏ chú thích) → lỗi;
     CSS: `content: '⚠'` ở bộ chọn hạn / số xấu → lỗi. */
  /* N308 (chủ SP 21/12, thay B27 16/12): hạn CHỈ bằng màu ngày — không ⚠, không vòng tròn; `DauQuaHan` / `DauHan` chỉ còn chữ ẩn cho trình đọc màn hình. */
  check('N308 (21/12) + V22: không ⚠ / IconCanhBao cạnh chữ hạn (web .tsx, shared/domain, không ngoại lệ), không ::before ⚠ / vòng sắp hạn (index.css); DauQuaHan = chỉ sr-only "quá hạn"', () => {
    const boChuThich = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
    const HAN = /quá hạn|hạn hôm nay|hạn \{|hạn \$\{|còn \{n\} ngày|\{n\} ngày|quaHan|qua-han|'qua'|late:|overdue|treNgay|daysOverdue|ganHan|\bhan\b/i;
    /* Ngoại lệ có lý do: [tệp, mẩu chữ của dòng]. */
    const NGOAI_LE: [string, string][] = [];   // N308: không còn chỗ nào vẽ ⚠ của hạn
    const tep = [...tepNguon('web/src').filter((f) => f.endsWith('.tsx')), ...tepNguon('shared/domain')];
    const loi: string[] = [];
    for (const f of tep) {
      boChuThich(doc(f)).split('\n').forEach((dong, i) => {
        for (const m of dong.matchAll(/⚠|<IconCanhBao\b/g)) {
          const quanh = dong.slice(Math.max(0, m.index! - 60), m.index! + 40);
          if (HAN.test(quanh) && !NGOAI_LE.some(([nf, chu]) => nf === f && dong.includes(chu))) loi.push(`${f}:${i + 1}: ${quanh.trim()}`);
        }
      });
    }
    for (const m of boChuThich(doc('web/src/index.css')).matchAll(/([^{}]*)\{[^{}]*content:\s*["'][^"']*⚠/g)) {
      if (/qua|han|late|tre|so-bam|dai-cs/i.test(m[1])) loi.push(`index.css: ${m[1].trim()}`);
    }
    assert(loi.length === 0, `${loi.length} chỗ hạn tự dựng ⚠ (V22: hạn không biểu tượng): ` + loi.slice(0, 6).join(' · '));
    const nhan = doc('web/src/ui/Nhan.tsx');
    assert(/export const DauHan = [^\n]*<span className="sr-only">\{muc === 'qua' \? t\('quá hạn'\) : t\('sắp tới hạn'\)\} <\/span>/.test(nhan) && /export const DauQuaHan = \(\) => <DauHan muc="qua" \/>;/.test(nhan)
      && !/aria-hidden[^\n]*⚠/.test(nhan), 'N308: DauHan / DauQuaHan chỉ chữ sr-only, không ⚠');
    const css = doc('web/src/index.css');
    assert(!/\.dau-han\b/.test(css) && !/\.cvA-hn\.sap::before/.test(css), 'N308: CSS ô 14 px của ⚠ / vòng sắp hạn phải không còn');
    /* B27 "mọi màn" (N308 giữ lời gọi: chữ ẩn cho trình đọc): các chỗ hạn tự tô màu (không qua Han / ChipHan) cũng gọi DauQuaHan — tóm tuyến (Chờ bạn / Đang xử lý / hồ sơ HV), bước Tuyến, Duyệt, phần mở SOS, Trả lại, Chưa làm, bảng lượt. */
    for (const f of ['web/src/modules/yThuc/KhoiTuyen.tsx', 'web/src/modules/duyet/DsDuyet.tsx', 'web/src/modules/students/MoRongSos.tsx',
      'web/src/modules/yThuc/TraLai.tsx', 'web/src/modules/phanTich/PanelChuaLam.tsx', 'web/src/ui/BangLuotPanel.tsx', 'web/src/ui/Han.tsx', 'web/src/ui/DongHan.tsx']) {
      assert(/<DauQuaHan \/>|<DauHan muc=\{muc\} \/>/.test(doc(f)), `${f}: ngày quá hạn thiếu chữ ẩn <DauQuaHan /> / <DauHan> (B27, N308)`);
    }
    assert(!/className="chu">\{t\('hạn'\)\}/.test(doc('web/src/modules/yThuc/KhoiTuyen.tsx')), 'KhoiTuyen: bước Tuyến không hiện chữ "hạn" trước ngày (chủ SP 16/12)');
    assert(!/sr-only">\{t\('quá hạn'\)\}/.test(boChuThich(nhan.replace(/export const DauQuaHan[^\n]*/, ''))), 'Nhan.tsx: chữ sr-only "quá hạn" tự dựng — dùng DauQuaHan');
    assert(/LOP_MUC_HAN = \{[^\n]*qua: '[^']*text-late' \}/.test(nhan) && !/LOP_MUC_HAN[^\n]*bg-late-bg/.test(nhan), 'LOP_MUC_HAN.qua: chỉ chữ đỏ, KHÔNG nền (chủ SP 24/11: hạn chỉ là ngày tô màu)');
    assert(!/khongDau/.test(doc('web/src/ui/Han.tsx')), 'Han: không còn cờ khongDau (không ⚠ là mặc định)');
  });
  /* PTA Plan rà #1649: V22 "không ⚠ hay biểu tượng nào kèm" — cả chấm "●" ở chip / badge báo hạn, quá hạn, việc chờ. Chấm "có việc mới" trên tab giữ. */
  check('V22 · không chấm "●" ở chip hạn / quá hạn / việc chờ: Nhan late + soon, DongHan, BadgeViec qua + cho, .vh-qua, badge lớp; "●" chữ không đứng cạnh chữ hạn', () => {
    const nhan = doc('web/src/ui/Nhan.tsx');
    assert(/late: 'bg-late-bg text-late', soon: 'bg-soon-bg text-soon'/.test(nhan), 'Nhan: tông late / soon không được kèm CHAM');
    assert(!/cham\(/.test(doc('web/src/ui/DongHan.tsx')), 'DongHan: chip hạn không chấm');
    assert(/tong === 'qua' \|\| tong === 'cho' \? null/.test(doc('web/src/modules/yThuc/khoiYThuc.tsx')), "BadgeViec: 'qua' / 'cho' không chấm");
    assert(/\.vh-qua::before \{ content: none; \}/.test(doc('web/src/index.css')), '.vh-qua không chấm');
    /* GD-6: badge lớp qua MỘT thành phần `ChipBadgeLop` (Nhan cham={false}) ở hồ sơ lớp + Học viên & Lớp. */
    assert(/export function ChipBadgeLop[\s\S]{0,400}<Nhan tone=\{toneBadgeLop\(x\)\} cham=\{false\}/.test(doc('web/src/ui/Nhan.tsx')), 'ChipBadgeLop: badge lớp (đếm việc chờ / quá hạn) cham={false}');
    const HAN = /quá hạn|hạn hôm nay|hạn \{|chờ chấm|còn \{n\} ngày/i;   // "● … chưa chốt / chưa lưu" là trạng thái lưu nháp — không phải hạn
    const loi: string[] = [];
    for (const f of tepNguon('web/src').filter((x) => x.endsWith('.tsx'))) {
      doc(f).split('\n').forEach((dong, i) => {
        if (/^\s*(\/\/|\*|\/\*)/.test(dong)) return;
        for (const m of dong.matchAll(/●/g)) {
          const quanh = dong.slice(Math.max(0, m.index! - 60), m.index! + 60);
          if (HAN.test(quanh)) loi.push(`${f}:${i + 1}`);
        }
      });
    }
    assert(loi.length === 0, `${loi.length} chỗ "●" cạnh chữ hạn / việc chờ: ` + loi.slice(0, 6).join(' · '));
  });

  console.log('\nGD-6 · Hồ sơ lớp (mockup ②)');
  check('GD-6 · đầu trang: "+ Task" (lopId + HV của lớp đã nạp, mục theo quyền) thay "+ Case"; bản nổi 375; N458: lớp đã kết thúc chỉ còn "Việc tuỳ chỉnh"', () => {
    const s = doc('web/src/modules/classes/DauTrangLop.tsx');
    assert(!/>\+ Case<\/button>/.test(s), 'còn nút "+ Case" ở đầu hồ sơ lớp');
    assert(/<NutTask noi="dau" lopId=\{data\.id\} maLop=\{data\.code\} muc=\{loaiTask\} dsEm=\{tomTat\?\.emTask\} onXong=\{lamMoiBang\} \/>/.test(s), 'thiếu "+ Task" đầu trang');
    assert(/<NutTask noi="noi" lopId=\{data\.id\}/.test(s), 'thiếu "+ Task" nút nổi 375');
    assert(/loaiTask: LoaiTask\[\] = data\.status === 'finished' \? \[\] :/.test(s), 'lớp đã kết thúc vẫn có Case / Vi phạm / Tình hình');
    assert(/canReportCase \? \['case'/.test(s) && /canRecordViolation \? \['vi-pham'/.test(s), 'mục "+ Task" không theo quyền');
    const n = doc('web/src/modules/congViec/NutTask.tsx');
    assert(/const timTaiCho: TimXa \| null = dsEm \?/.test(n) && /t\('Lớp này'\)/.test(n), '[XM-7] chọn HV ở hồ sơ lớp phải lọc tại chỗ, nhóm "Lớp này"');
    assert(!/api\.get[^\n]*dsEm/.test(n), 'chọn HV từ HV đã nạp không được gọi máy chủ');
  });
  check('D-04 · GD-6 → 41c · cột Công việc của lớp: đếm bằng `demKhoi`, mở thẳng panel "i / n" + "Việc tiếp ›"; bỏ "+n việc ở Công việc"', () => {
    const s = doc('web/src/modules/classes/CotViecLop.tsx');
    assert(/demKhoi\(dong\)/.test(s) && /d\.chip = chipViecLop\(/.test(doc('web/src/modules/congViec/LopCuaToi.tsx')), 'chip không dùng chung hàm đếm');
    assert(doc('web/src/modules/congViec/LopCuaToi.tsx').includes("doc: t('{n} việc', { n: so })"), 'Đợt 39a-1: mọi chip đếm việc, title cùng số');
    assert(/<DemViecPanel\.Provider value=\{i >= 0 \? \{ i: i \+ 1, n: mo\.ds\.length/.test(s), 'thiếu "i / n" ở đầu panel');
    assert(!/việc ở Công việc/.test(s) && !/TOI_DA/.test(s), 'còn lối tắt "+n việc ở Công việc ›"');
    const k = doc('web/src/ui/KhungPanel.tsx');
    assert(/export const DemViecPanel = createContext/.test(k) && /\{oDem\}(?:\{dau\?\.ghim(?: \?\? cvNgoai\?\.ghim)?\}|[\s\S]{0,400}?dau\?\.ghim \?\? cvNgoai\?\.ghim[\s\S]{0,200}?\})?\{nutDong\}/.test(k), 'KhungPanel thiếu ô "i / n" trước ✕');
  });
  check('GD-6 · phần mở rộng HV: TVV chỉ ở "Điểm theo lượt"; thẻ kỹ năng / môn quá hạn chỉ màu (V22); lịch sử Case + Nhật ký PA = LichSuGap', () => {
    const b = doc('web/src/modules/classes/BangHoSoLop.tsx');
    assert(!/tvvChinhCuaLop|tvvRieng/.test(b), 'còn TVV dưới tên HV');
    assert(/\{r\.tvv && <span className="ml-auto text-xs font-medium text-faint">TVV \{r\.tvv\}<\/span>\}/.test(b), 'thiếu TVV nhỏ ở đầu khối Điểm theo lượt');
    assert(/quaHan\.has\(k\) \? 'text-late' : 'text-slate-100'/.test(b), 'thẻ kỹ năng quá hạn phải tô màu');
    const lt = doc('web/src/modules/classes/BangDiemLopThuong.tsx');
    assert(/qua \? 'text-late' : 'text-slate-100'/.test(lt), 'thẻ môn quá hạn phải tô màu');
    assert(!/quaHan\.has\(k\)[^\n]*⚠/.test(b) && !/\{qua &&[^\n]*⚠/.test(lt), '⚠ cạnh quá hạn ở thẻ kỹ năng / môn (V22 chỉ màu)');
    const c = doc('web/src/modules/cases/CasePanel.tsx');
    /* Sau merge GD-7 (#1653): CasePanel đã gập lịch sử + nhật ký PA bằng `LichSuGap` — giữ bản GD-7. */
    assert(/<LichSuGap so=\{lichSu\.length\}/.test(c) && /<LichSuGap so=\{soNhatKy\}/.test(c) && !/<details className="group">/.test(c), 'lịch sử Case / nhật ký PA chưa dùng LichSuGap');
  });
  check('GD-6 → Đợt 42b (khung v75) · đầu trang: bốn số trong thẻ, badge lớp cạnh tên, không danh sách TVV (N585 ⑥); GV không badge "việc quá hạn của lớp"; tab Ý thức có thang vạch', () => {
    const s = doc('web/src/modules/classes/DauTrangLop.tsx');
    assert(/<dl className="lop-so" aria-label=\{t\('Số của lớp'\)\}>/.test(s) && /\{bConLai\.hien\.map\(nutBadge\)\}/.test(s) && s.indexOf('{chipBadge}') > 0 && s.indexOf('{chipBadge}') < s.indexOf('<section className="card hs-dau"'), 'badge lớp phải ở hàng tên');
    assert(/<DongNguoi /.test(s) && !/<DongNguoi tvv=/.test(s), 'thẻ đầu lớp còn danh sách TVV (N585 ⑥)');
    /* E-10: vai quản lý theo cờ máy chủ (Head / Quản trị / CX), GV vẫn không có badge. */
    assert(s.includes('const laQl = laVaiQuanLy(session?.roles)') && s.includes('soViecQuaHan: laQl ? soViecQuaHan : 0'), '[XM-2] GV còn badge "việc quá hạn của lớp"');
    /* NHẸ HƠN PR-6 (v23 ⑧ Y2): hộp thang tab lớp = thanh bước (`ThangYThuc`) + các lần xử lý — thay dòng thang vạch (lời 28, 36). */
    assert(/<ThangYThuc d=\{hv\} homNay=\{homNay\} phu=\{ten\} lanXuLy=\{!!onLichSu\} khung=\{false\} \/>/.test(doc('web/src/modules/yThuc/ClassYThucCard.tsx')), 'hộp thang tab Ý thức lớp thiếu thanh bước');
  });
  check('GD-6 rà PTA · chip lớp "loại · số" MỘT thành phần (hồ sơ lớp + Danh sách học sinh); badge tab là số; tab Báo cáo PH chỉ nhãn; ⋯ thẻ HV chung; TVV không dưới tên HV tab Ý thức', () => {
    const b = d.badgeLop({ vai: 'gv', needsPlacement: false, canXepLop: 0, soChuaLoTrinhTiep: 7, missingSkills: [], phase: 'running', thieuLop: ['class_start_week'], soChoDuyet: 8, soViecQuaHan: 2 });
    const nhan = Object.fromEntries([...b.hien, ...b.an].map((x: any) => [x.key, x.nhan]));
    assert(nhan.cham === undefined && nhan['cho-duyet'] === 'Chờ duyệt · 8' && nhan['qua-han'] === 'Quá hạn · 2 việc' && nhan['xep-lop'] === 'Chưa chốt lộ trình · 7' && nhan['thieu-tt'] === 'Thiếu tuần đầu', JSON.stringify(nhan));
    const dau = doc('web/src/modules/classes/DauTrangLop.tsx'), sp = doc('web/src/modules/students/StudentsPage.tsx');
    assert(/<ChipBadgeLop key=\{x\.key\} x=\{x\}/.test(dau) && /<ChipBadgeLop key=\{x\.key\} x=\{x\}/.test(sp) && !/toneBadgeLop\(x\)/.test(dau + sp), 'chip lớp chưa dùng một thành phần');
    const pg = doc('web/src/modules/classes/ClassOverviewPage.tsx');
    assert(/\.\.\.badgeTabLop\(k\)/.test(pg) && !/chip: k === 'bao-cao-ph'/.test(pg) && !/canhBao: k === 'y-thuc'/.test(pg), 'tab hồ sơ lớp: badge số, không chip / chấm trong nhãn');
    assert(/lopNut=\{NUT_BA_CHAM\}/.test(doc('web/src/modules/classes/BangHoSoLop.tsx')) && /menu\(s, NUT_BA_CHAM\)/.test(doc('web/src/modules/classes/BangDiemLopThuong.tsx')), '⋯ thẻ HV chưa dùng NUT_BA_CHAM');
    const yt = doc('web/src/modules/yThuc/ClassYThucCard.tsx');
    assert(!/tvvChinh|t\('TVV \{ten\}', \{ ten: tvv \}\)/.test(yt) && /<NutLichSuGap /.test(yt), 'tab Ý thức: TVV dưới tên HV / lịch sử chưa cùng dáng');
    assert(/demChotTheoLop\(\[classId\]\)/.test(doc('server/src/classes/daiChuyenLop.ts')), 'dải Chốt lộ trình cho mọi người xem lớp');
  });

  console.log('\nGD-16 · Lưu trữ (mockup ⑩)');
  check('GD-16 · Lưu trữ: 3 tab có số (Đã xoá đếm một câu khi mở trang, danh sách chỉ khi bấm tab); chia chi nhánh; học viên theo lớp cuối; câu 30 ngày vào ⓘ; thứ tự máy chủ giữ', () => {
    const s = doc('web/src/modules/students/LuuTruPage.tsx');
    assert(/key: 'xoa', label: t\('Đã xoá'\), so: demXoa\.data\?\.n/.test(s) && /useApi<\{ n: number \}>\(`\/thung-rac\/dem\?loai=hoc_vien,viec\$\{branchId/.test(s), 'tab Đã xoá có số từ /thung-rac/dem');
    assert(/\{tab === 'xoa' && <DaXoaAdmin loai="hoc_vien"/.test(s), 'danh sách Đã xoá chỉ gắn ở tab Đã xoá (nạp khi bấm)');
    assert(/theoChiNhanh\(data\?\.lop/.test(s) && /theoChiNhanh\(data\?\.hocVien/.test(s), 'chưa chia theo chi nhánh');
    assert(/s\.lopCuoiId != null \? String\(s\.lopCuoiId\) : 'chua'/.test(s) && /'hang-nhom-lop'/.test(s), 'học viên chưa nhóm theo lớp cuối (dải trong bảng)');
    assert(!/key: 'cn', nhan: t\('Chi nhánh'\)/.test(s), 'còn cột Chi nhánh ở hàng (đã ở dải)');
    assert(!/\.sort\(/.test(s), 'trang không tự xếp lại — giữ thứ tự máy chủ (`soSanhLopLuuTru`)');
    const dx = doc('web/src/modules/platform/DaXoaAdmin.tsx');
    assert(/<NutLuat label=\{t\('Đã xoá'\)\}>\{t\('Giữ 30 ngày, sau đó xoá hẳn\.'\)\}<\/NutLuat>/.test(dx), 'câu 30 ngày phải vào ⓘ ở Lưu trữ');
    assert(/useApi<MucRac\[\]>\(loai \? `\/thung-rac\?loai=\$\{taiCung \?\? loai\}` : '\/thung-rac'\)/.test(dx), 'một loại → máy chủ lọc loại');
    const kp = doc('server/src/platform/khoiPhucRac.ts');
    assert(/\$\{loai \? ` AND t\.loai IN \(\$\{loai\.map\(\(\) => '\?'\)\.join\(','\)\}\)` : ''\}/.test(kp) && /if \(!can\(p, PERMISSIONS\.ADMIN_CONFIG, \{ anyScope: true \}\)\) return \{ n: danhSachRac\(p, loai\)\.filter\(\(m\) => !branchId \|\| m\.chiNhanh\?\.id === branchId\)\.length \};/.test(kp)
      && /SELECT branch_id, loai, xoa_boi, CASE WHEN loai IN \('viec', 'khung_lap'\) THEN du_lieu END AS du_lieu FROM thung_rac WHERE xoa_luc >= \? AND loai IN \(/.test(kp), 'đếm cùng tập danh sách (một câu, lọc loại trong SQL)');
    const lt = doc('server/src/classes/luuTru.ts');
    assert(/lopCuoiId: lopCuoiCua\.get\(s\.id\)\?\.id \?\? null/.test(lt) && /branchId: r\.branch_id/.test(lt), 'máy chủ trả branchId / lopCuoiId');
  });

  console.log('\nGD-17a · Quản trị — nhật ký một dáng, panel QL, dải chỉ xem');
  check('GD-17a · nhật ký một dáng (DsLichSu) ở cột phải + Nhật ký chung; QL "Xem tất cả" mở panel tại chỗ (không tab mới); lọc Mục ô chọn thường, Người ô có tìm; một dải chỉ-xem', () => {
    const nk = doc('web/src/modules/platform/NhatKyChung.tsx');
    assert(/<DsLichSu dong=\{dong\.map\(\(d\) => dongLs\(d, true\)\)\}/.test(nk) && /<DsLichSu dong=\{dong\.map\(\(d\) => dongLs\(d, false\)\)\}/.test(nk), 'Nhật ký chung và cột phải chưa cùng DsLichSu');
    assert(/<KhungPanel tieuDe=\{t\('Nhật ký cấu hình'\)\}/.test(nk) && /onClick=\{\(\) => \{ setMucPanel\(''\); setMoPanel\(true\); \}\}>\{t\('Xem tất cả'\)\}<\/button>/.test(nk), 'QL thiếu nút Xem tất cả mở panel');
    assert(/<OChonThuong aria-label=\{t\('Mục'\)\}/.test(nk) && /<ChonLoc [^\n]*ariaLabel=\{t\('Người'\)\}/.test(nk) && !/ChonDangNut/.test(nk), 'lọc Mục / Người chưa đúng mẫu ô chọn');
    const ad = doc('web/src/modules/platform/AdminPage.tsx');
    assert(/!quanTri && tab !== 'da-xoa' && \(\s*<DaiChiXem lon>/.test(ad) && !/Quản trị hệ thống sửa; Head xem/.test(ad + doc('web/src/modules/platform/HanMacDinhAdmin.tsx')), 'câu chỉ-xem phải một chỗ (dải dưới hàng tab)');
    assert(!/🔒/.test(doc('web/src/modules/platform/CauHinhCaseSos.tsx')), 'Case & SOS còn nhãn chỉ-xem riêng');
    assert(/\.ls-hep \.ls-ds time \{ grid-column: 1 \/ -1; \}/.test(doc('web/src/index.css')), 'cột hẹp: giờ trên dòng');
  });

  console.log('\nGD-17b · Quản trị › Chương trình sửa tại ô');
  check('GD-17b · Chương trình: sửa tại ô (SuaTaiDong, một trường, cùng luật + thân PUT với panel), cột Môn · Đạt từ · Còn dùng (công tắc + Hoàn tác); + Chương trình giữ panel; bỏ nút Sửa', () => {
    const s = doc('web/src/modules/platform/CatalogAdmin.tsx');
    for (const o of ['ten', 'mon', 'nguong', 'so-tuan', 'moc']) assert(new RegExp(`<OCt d=\{d\} o="${o}"`).test(s), `thiếu ô sửa tại chỗ "${o}"`);
    assert(/function yeuCauLuu\(d: Dong, f: FormCt\)/.test(s) && (s.match(/yeuCauLuu\(/g) ?? []).length >= 4, 'panel, ô, công tắc, Hoàn tác phải cùng yeuCauLuu');
    assert(/role="switch" aria-checked=\{bat\}/.test(s) && /toast\.hoanTac\(gt \?/.test(s), 'Còn dùng: công tắc + Hoàn tác');
    assert(/<KhungPanel tieuDe=\{t\('Chương trình mới'\)\}/.test(s) && !/>\{t\('Sửa'\)\}<\/button>/.test(s) && !/function SuaChuongTrinh/.test(s), '+ Chương trình giữ panel; sửa dòng không còn panel / nút Sửa');
    assert(/export function SuaTaiDong\(/.test(doc('web/src/modules/platform/SuaTaiDong.tsx')) && /vien = false/.test(doc('web/src/modules/platform/SuaTaiDong.tsx')), 'SuaTaiDong dùng chung (ô có viền)');
    assert(/closest\('\.card'\)/.test(doc('web/src/ui/HopNeo.tsx')) && /phai - rong/.test(doc('web/src/ui/HopNeo.tsx')), 'HopNeo phải nằm trong thẻ chứa ô (không đè cột Nhật ký)');
  });

  console.log('\nGD-17c · Quản trị — Tài khoản, Case & SOS, Mở sửa lịch Test, Đã xoá');
  check('GD-17c · Tài khoản ô chọn thường một dáng + badge mờ; Case & SOS "Ẩn" / "+ Thêm nhóm" là nút, tên nhóm ô có viền; Mở sửa lịch Test là công tắc + Hoàn tác; Đã xoá câu 30 ngày vào ⓘ', () => {
    const ac = doc('web/src/modules/platform/AccountsAdmin.tsx');
    assert(!/ChonDangNut|<select className="field w-36"/.test(ac) && (ac.match(/<OChonThuong /g) ?? []).length >= 3 && /<OMenuChon nhan=\{t\('Chi nhánh'\)\}/.test(ac) && /<BadgeMo so=\{pending\.length\} \/>/.test(ac), 'Tài khoản: ô chọn / badge');
    assert(!/<select className="field w-44/.test(doc('web/src/modules/platform/SuaVaiChiNhanh.tsx')), 'hộp sửa vai còn select.field');
    const bd = doc('web/src/modules/platform/cauHinh/BangDanhSach.tsx');
    assert(!/btn-ghost[^"]*"[^>]*>\{t\('Ẩn'\)\}/.test(bd) && !/btn-ghost[^\n]*\+ \{n\.themChu\}/.test(bd) && !/aria-hidden className="text-slate-500">✎/.test(bd), 'Case & SOS: "Ẩn" / "+ Thêm nhóm" là nút, tên không ✎');
    const ms = doc('web/src/modules/platform/MoSuaLichTest.tsx');
    assert(/role="switch" aria-checked=\{data\.bat\}/.test(ms) && /toast\.hoanTac\(chu, \(\) => doi\(!bat, true\)/.test(ms) && !/t\('Bật'\)/.test(ms), 'Mở sửa lịch Test: công tắc + Hoàn tác');
    const dx = doc('web/src/modules/platform/DaXoaAdmin.tsx');
    assert(!/<p className="m-0 text-xs text-slate-500">\{t\('Giữ 30 ngày/.test(dx), 'Đã xoá: câu 30 ngày vào ⓘ');
    assert(/\{pending\.length > 0 && \(/.test(doc('web/src/modules/platform/AccountsAdmin.tsx')) && !/Đăng ký chờ duyệt'\)\} <span className="tabular-nums">0/.test(doc('web/src/modules/platform/AccountsAdmin.tsx')), 'lời 40: 0 đăng ký thì không hiện dòng');
    assert(/<OBang c=\{COT\[0\]\} className="!overflow-visible !px-0/.test(doc('web/src/modules/platform/cauHinh/BangDanhSach.tsx')), 'nút kéo ⠿ không bị cắt thành "⠿…"');
  });

  console.log('\nGD-11c · Trang lượt Test (FT + lớp thường)');
  check('GD-11c · Chỉnh lịch menu chuẩn (không dòng mô tả, mục tắt có lý do); Lớp lúc Test là link; MỘT khối "Lịch sử · n"; ⓘ Writing; ⋯ cao bằng nút chính', () => {
    const md = doc('web/src/modules/fasttrack/PhieuMt.tsx'), lt = doc('web/src/modules/fasttrack/LuotThuongPage.tsx');
    const menu = md.slice(md.indexOf('const headerItems: MucMenu[] = ['), md.indexOf('const laRf ='));
    assert(!/\bgoi:/.test(menu), 'Chỉnh lịch: còn dòng mô tả dưới mục');
    assert(/tat: true, title: t\('Chưa có kết quả nào bị huỷ'\)/.test(menu) && /lyDoXoa \? \{ tat: true, title: lyDoXoa \}/.test(menu), 'Chỉnh lịch: mục tắt phải có lý do');
    assert(/<LopLucTest lop=/.test(md) && /<LopLucTest lop=\{d\.class\} nay=\{d\.lopHienTai\} xem=\{d\.xemLop\} \/>/.test(lt) && /to=\{`\/hoc-vien\/lop\/\$\{lop\.id\}`\}/.test(md), 'Lớp lúc Test phải là link hồ sơ lớp');
    for (const x of [md, lt]) {
      assert(!/tieuDe=\{t\('Lịch sử lượt'\)\}/.test(x) && (x.match(/<LichSuGon /g) ?? []).length === 1, 'một khối Lịch sử · n mỗi trang');
      assert(!/<VungMoKn [^>]*lichSu=/.test(x) && /lopNut=\{NUT_BA_CHAM_DONG\}/.test(x) && /<MuiMoDong mo=/.test(x), 'vùng mở không còn dải Lịch sử riêng; ⋯ + mũi mở dùng chung');
      assert(!/title=\{t\('Bạn không được phân công kỹ năng này'\)\}/.test(x), 'Chỉ xem: lý do qua lyDoChiDoc');
    }
    assert(/k === 'writing' && <NutLuat label=\{t\('Cách tính Writing'\)\}>/.test(md), 'ⓘ công thức Writing cạnh tên');
    const od = doc('web/src/modules/fasttrack/ODiemLon.tsx');
    assert(/const oTask = \(c: Cell, gon: boolean\)/.test(od) && /bai\.map\(\(c\) => oTask\(c, gon\)\)/.test(od) && !/t\('Nhập'\)\}/.test(od), 'Writing = hai ô W1 / W2 (chủ SP 15/11), không còn chữ "W1 Nhập · W2 Nhập"');
    const nk = doc('shared/domain/nhatKy.ts');
    assert(/'attempt\.huy_tay': 'Huỷ điểm'/.test(nk) && /'score\.khoi_phuc': 'Khôi phục'/.test(nk) && !/Huỷ môn|Khôi phục điểm/.test(nk), 'nhật ký: một tên Huỷ điểm / Khôi phục');
  });

  console.log('\nGD-11b · Kế hoạch Test');
  check('GD-11b · ô bị chặn chỉ ở cột kế tiếp (nút mờ + lý do); nút thay chữ link; hộp kỹ năng một chân Đóng · Lưu + MỘT khối Lịch sử; ⋯ môn không còn Nhật ký; Xoá một chữ; ngăn "Xếp nhiều MT" tab chuẩn; 375 cùng lưới', () => {
    const lk = doc('web/src/modules/test/keHoach/LuoiKeHoach.tsx'), hk = doc('web/src/modules/test/keHoach/HopKyNang.tsx');
    assert(/soKeTiep \+ 1 && !chiXem/.test(lk) && /chan=\{t\('Xếp MT\{n\} trước'/.test(lk), 'ô bị chặn: nút mờ + lý do ở cột kế tiếp');
    assert(!/dienThoai && loai === 'ft'/.test(lk), '375: cùng lưới cuộn ngang, cột Học viên dính');
    assert(/className="btn btn-sm max-sm:min-h-\[44px\]" onClick=\{\(\) => setHetHang\(true\)\}/.test(lk), 'Hiện tất cả là nút');
    assert(!/setNhatKy|NganLichSuBai|'Mở hồ sơ MT'/.test(hk) && (hk.match(/<LichSuGap /g) ?? []).length === 1, 'hộp: một chân, một khối Lịch sử');
    assert(/m\.muc !== 'nhat-ky'/.test(hk) && /role="tooltip" className="bong-nut-chu"/.test(hk), '⋯ môn bỏ Nhật ký; lý do nút mờ tại nút');
    assert(!/t\('[^']*(Xóa|xóa)/.test(hk), 'một chữ "Xoá"');
    const ng = doc('web/src/modules/test/keHoach/NganXepLichMt.tsx');
    assert(/tieuDe=\{t\('Xếp nhiều MT'\)\}/.test(ng) && /<HangTab<'ft' \| 'thuong'>/.test(ng), 'ngăn: tên = nút, khung = thanh tab');
    assert(/className="btn btn-sm max-sm:min-h-\[44px\]" aria-pressed=\{moHet\}/.test(doc('web/src/modules/test/KeHoachTestTab.tsx')), 'Mở tất cả lớp là nút');
  });

  console.log('\nNT-SUA · nghiệm thu V6');
  check('NT-SUA · Hoàn tác lần ghi vi phạm im lặng (chỉ "Đã hoàn tác", không toast xoá thứ hai); quy chế 375 xuống dòng đủ chữ, ⓘ chỉ khi có chi tiết', () => {
    const xoa = doc('web/src/modules/yThuc/DeleteViolationConfirm.tsx'); const ghi = doc('web/src/modules/yThuc/RecordViolationPanel.tsx'); const kp = doc('web/src/ui/KhungPanel.tsx');
    assert(/imLang = false/.test(xoa) && /if \(!imLang\) hoanTacXoa\(/.test(xoa), 'xoaViPham có cờ imLang bỏ toast xoá');
    assert(/xoaViPham\(toast, id, true\)/.test(ghi) && /t\('Đã hoàn tác'\)/.test(ghi), 'Hoàn tác ghi vi phạm gọi im lặng + báo "Đã hoàn tác"');
    /* GD-20c (PTA rà #1738): 375 quy chế xuống dòng đủ chữ, không "…"; ⓘ chỉ khi có chi tiết (bỏ ⓘ nhắc lại câu). L15: trong panel không ⓘ (`trongPanel`). */
    assert(/className="min-w-0 flex-1">\{qc\.chu\}/.test(kp) && /\{qc\.chiTiet && (!trongPanel && )?<(NutLuat|NutHdQuyChe)/.test(kp) && !/\{qc\.chu\}<\/NutLuat>/.test(kp), 'quy chế không cắt "…" ở mọi bề rộng (PANEL-GON 720); ⓘ chỉ khi có chiTiet');
  });
  check('NT-SUA P1-2 · đếm bài của việc Nhập điểm: dòng việc "n bài" = đầu panel "còn n / m" (HV ngoài dòng việc / ngừng học không vào)', () => {
    const o = (band: number | null) => ({ required: true, canEdit: true, band, noShow: null, progress: band === null ? 'due' : 'scored' });
    const cells = (b: number | null) => [{ skill: 'listening', weekStart: '2026-07-06', ...o(b) }, { skill: 'reading', weekStart: '2026-07-06', ...o(b) }];
    const rows = [
      { studentId: 1, attemptNo: 1, cells: cells(null) }, { studentId: 2, attemptNo: 1, cells: cells(null) },   // 2 em của dòng việc × L, R = 4 ô
      { studentId: 3, attemptNo: 1, cells: cells(null) },                                                       // em khác trong lớp (ngoài dòng việc)
      { studentId: 4, attemptNo: 1, ngungHoc: 'tam_dung', cells: cells(null) },                                  // em ngừng học
    ];
    const cot = (s: string) => s === 'listening' || s === 'reading';
    const viec = d.demBaiViec(rows as any, { em: [1, 2], tuan: '2026-07-06', cot });
    assert(viec.con === 4 && viec.tong === 4, `dòng việc 2 HV × L, R: ${JSON.stringify(viec)}`);
    const caLop = d.demBaiViec(rows as any, { em: null, tuan: '2026-07-06', cot });
    assert(caLop.con === 6 && caLop.tong === 6, `việc cả lớp bỏ HV ngừng học: ${JSON.stringify(caLop)}`);
    const sau = d.demBaiViec([{ ...rows[0], cells: cells(6.5) }, rows[1]] as any, { em: [1, 2], tuan: '2026-07-06', cot });
    assert(sau.con === 2 && sau.tong === 4, `nhập xong một HV: còn 2 / 4: ${JSON.stringify(sau)}`);
    assert(/demBaiViec\(dsLop\.ft\.rows, \{ em: emCuaViec\(x\)/.test(doc('web/src/modules/congViec/PanelNhapDiemTuan.tsx')), 'đầu panel dùng demBaiViec với HV của việc');
  });

  console.log('\nGD-18 · Chữ đồng bộ toàn web');
  check('GD-18 · một chính tả: "Xoá" · "Tạm dừng / Kết thúc học" · "+ Vi phạm"; mũi mở là chevron, không tam giác ▸ ▾ tự gõ', () => {
    const tep = [...tepNguon('web/src'), ...tepNguon('shared/domain'), ...tepNguon('shared/huongDan')];
    const loi: string[] = [];
    for (const f of tep) {
      const s = doc(f);
      if (/[Xx]óa/.test(s)) loi.push(`${f}: "Xóa" — dùng "Xoá"`);
      if (/Tạm dừng\/ Kết thúc học/.test(s)) loi.push(`${f}: "Tạm dừng/ Kết thúc học" — dùng "Tạm dừng / Kết thúc học"`);
      if (/\+ Ghi vi phạm/.test(s)) loi.push(`${f}: "+ Ghi vi phạm" — dùng "+ Vi phạm"`);
    }
    assert(!loi.length, loi.slice(0, 5).join(' | '));
    const hn = doc('web/src/ui/HangNhom.tsx');
    assert(/export function MuiChev/.test(hn) && /<MuiChev mo=\{mo\} \/>/.test(hn) && !/M2 1 6\.5 4 2 7z/.test(hn), 'MuiTenMo vẽ chevron nét (›/⌄), không tam giác đặc');
    for (const f of ['web/src/modules/classes/BanGiaoGvPanel.tsx', 'web/src/modules/classes/TeacherAssignPanel.tsx', 'web/src/modules/test/keHoach/NganXepLichMt.tsx', 'web/src/modules/phanTich/PhanTichGiaoVien.tsx']) {
      assert(/<Mui(Chev|TenMo) /.test(doc(f)) && !/['"`{][▸▾]/.test(doc(f)) && !/[▸▾]\}/.test(doc(f)) && !/\?\s*['"][▸▾]/.test(doc(f)), `${f}: mũi mở dùng MuiChev, MuiTenMo`);
    }
    const st = doc('web/src/modules/congViec/PanelSauThi.tsx'), th = doc('web/src/modules/yThuc/TinhHinh.tsx');
    assert(/luu\(onTiep\)/.test(st) && /luuRoiTiep\(\(\) => gui\(\), tiep\)/.test(st) && /luuRoiTiep\(luu, onTiep\)/.test(st) && /chanViec\(\{ onDong, onTiep/.test(th), 'chân panel việc (lời 36): "{việc} · việc tiếp ›" ở Sau thi · Chốt ngày thi; Tình hình dùng chân chung (PR-C)');
  });

  check('BADGE-QUA-HAN · hạn đã qua = MỘT badge đỏ chung (`BadgeHan`); không chữ đỏ / chip tự dựng cạnh "quá hạn n ngày" (chủ SP 15/11)', () => {
    const nh = doc('web/src/ui/Nhan.tsx');
    assert(/export function BadgeHan/.test(nh) && /addDaysIso\(homNay, -ngay\)/.test(nh) && /<DauHan muc=\{muc\} \/><span>\{ngayNgan\(han\)\}<GioHan gio=\{gio\} \/><\/span>/.test(nh), 'QuaHan + ChipHan (24/11) chỉ ngày tô màu (QuaHan: hạn = hôm nay − n), không badge');
    assert(/if \(t === 'qua-han'\) return <BadgeHan muc="qua"/.test(doc('web/src/ui/ui.tsx')), 'NhanTrangThai quá hạn = BadgeHan');
    assert(/if \(tt === 'qua-han'\) return <BadgeHan/.test(nh) && /if \(tt === 'qua_han'\) return <BadgeHan/.test(doc('web/src/modules/yThuc/NhanViPham.tsx'))
      && /tong === 'qua'\s*\? `\$\{lopBadgeHan\('qua'\)\}/.test(doc('web/src/modules/yThuc/khoiYThuc.tsx')), 'XM-1: quá hạn của Case / vi phạm / việc Ý thức = BadgeHan');
    const loi: string[] = [];
    for (const f of tepNguon('web/src')) {
      if (f.endsWith('/ui/Nhan.tsx') || f.includes('/modules/dev/')) continue;
      doc(f).split('\n').forEach((dong, i) => {
        if (/quá hạn \{n\} ngày|Quá hạn · \{n\} ngày|nhanQuaHan\(/.test(dong) && /text-late|bg-late-bg|text-bad|CHIP_TRON/.test(dong) && !/BadgeHan/.test(dong)) loi.push(`${f}:${i + 1}`);
      });
    }
    assert(!loi.length, `dáng quá hạn tự dựng — dùng BadgeHan / QuaHan / ChipHan: ${loi.slice(0, 5).join(' | ')}`);
  });

  check('KHONG-TRAN-CHU · chip chữ dài (mốc vi phạm "RP 2.1 + M", mức Cần hỗ trợ) xuống dòng TRONG khung: không cao cố định, ▾ giữ cuối; có công cụ quét DOM (chủ SP 15/11)', () => {
    /* N589: bậc cạnh tên em là `BacVp` (nhãn gọn, không còn chip mốc dài tự dựng). */
    const bl = doc('web/src/modules/yThuc/BangLan.tsx');
    const dauChip = bl.indexOf('export function NutThangBac'); const chip = bl.slice(dauChip, bl.indexOf('{mo && (', dauChip));
    assert(dauChip > 0 && /<BacVp /.test(chip) && !/<button/.test(chip), 'NutThangBac: dùng BacVp');
    assert(/inline-flex min-h-5 max-w-full items-center rounded border px-1\.5 py-px/.test(doc('web/src/modules/classes/BangCanHoTro.tsx')), 'chip mức Cần hỗ trợ: min-h, xuống dòng');
    assert(/KEO_DAI/.test(doc('scripts/kiem-tran-chu.mjs')) && /getClientRects/.test(doc('scripts/kiem-tran-chu.mjs')), 'scripts/kiem-tran-chu.mjs: đo khung chữ thật + chế độ ép chữ dài');
  });

  check('L15 (chủ SP 07/12) · không ⓘ trong panel: NutLuat tự ẩn trong KhungPanel (nút "?" vẫn vẽ); đầu panel không ⓘ quy chế (375 tại chỗ: "?"); trang Công việc gom ⓘ vào "?"', () => {
    const nl = doc('web/src/ui/NutLuat.tsx');
    assert(/useContext\(TrongKhung\)/.test(nl) && /if \(trongPanel && !hoi\) return null;\s+return \(/.test(nl), 'NutLuat: trong panel trả null sau mọi hook, trừ "?"');
    const kp = doc('web/src/ui/KhungPanel.tsx');
    assert(!/NutQuyChe/.test(kp) && /ghiQuyCheMo\(\{ chu: quyChe\.chu/.test(kp), 'đầu panel không ⓘ quy chế; câu vẫn ghi cho thẻ "?"');
    assert(/const hoi375 = quyChe && taiCho && !trongCot \? <button[^>]*sm:hidden[^>]*>\?<\/button>/.test(kp), '375 tại chỗ (panel che thanh trên): "?" ở đầu panel');
    assert(/<TrongKhung\.Provider value>/.test(kp) && /export const TrongKhung = createContext\(false\)/.test(doc('web/src/ui/khungPanelChung.ts')), 'ngữ cảnh TrongKhung một nơi');
    const cv = doc('web/src/modules/congViec/HoTroHocVienTab.tsx') + doc('web/src/modules/congViec/ChamSpeakingMuc.tsx');
    assert(!/luatNhomTvv|luat=\{<NutLuat|luat: <NutLuat/.test(cv), 'trang Công việc: không ⓘ ở đầu nhóm / mục');
    /* Chủ SP 09/12: hộp "?" chỉ 3 nhãn — bỏ mọi dòng luật bên dưới ở mọi tab. */
    const hop = cv.slice(cv.indexOf("<NutLuat hoi label={t('Đọc danh sách')}>"), cv.indexOf('</NutLuat>', cv.indexOf("<NutLuat hoi label={t('Đọc danh sách')}>")));
    assert((hop.match(/<li>/g) ?? []).length === 3 && /t\('việc khẩn cấp'\)/.test(hop) && /t\('nền xanh: đã xong'\)/.test(hop) && /t\('vòng vàng nét đứt: có nháp'\)/.test(hop), 'hộp "?" đầu trang chỉ 3 nhãn');
    assert(/hoi \? 'w-max max-w-\[22rem\]' : 'w-\[22rem\]'/.test(nl), 'hộp "?" co theo nội dung (PTA 09/12), hộp ⓘ giữ 22rem');
  });

  check('L17 → khung v75 màn 5 · panel việc chính SOS: tiêu đề "Chọn bước SOS · Tên HV" ("SOS · Tên HV" khi đã mở tuyến), dòng phụ chip "SOS n" · lớp · MTn · tuần, số MT / SOS / tuần lấy từ việc chính khi dòng không mang', () => {
    const pv = doc('web/src/modules/congViec/PanelViec.tsx');
    assert(/<KhungPanel hd="phoi-hop-sos" tieuDe=\{dich\(it\.tieuDe\)\} dau=\{dauSos\}/.test(pv), 'panel việc chính dùng đầu riêng');
    assert(/dong2\.unshift\(<ChipSos muc=\{mucSos\}/.test(pv) && /cha\?\.viecChon \? t\('Chọn bước SOS'\) : 'SOS'/.test(pv) && /em: null/.test(pv), 'tên việc + tên HV trên tiêu đề, chip SOS ở dòng phụ, không lặp tên');
    assert(/it\.attemptNo \?\? cha\?\.attemptNo/.test(pv) && /it\.sos \?\? cha\?\.sos/.test(pv), 'mở ngoài Công việc: lấy từ cha');
    assert(/const hetCha = !!data && !data\.cha\b/.test(pv) && /if \(hetCha \|\| veTam\) invalidate\('\/my-work'\)/.test(pv) && /xem: hetCha \? t\('Đã dừng · SOS đã đổi'\) : veTam \? t\('SOS về tạm, chờ đủ điểm'\)/.test(pv), 'lượt không còn việc chính: nói lý do tại chỗ + làm mới Công việc (PTA 09/12)');
    const sc =doc('server/src/yThuc/sosCha.ts');
    assert(/a\.attempt_no AS mt_so/.test(sc) && /AS sos_muc/.test(sc) && /AS tuan_thi/.test(sc) && /attemptNo: r\.mt_so/.test(sc), 'chaCuaLuot trả số MT · cấp SOS · tuần (cùng câu)');
  });
  check('L05 (chủ SP 07/12, mockup v35 c4) · ⋯ cùng mục ở mọi việc: "Sửa nội dung" (mở ô Mô tả) · N637: bấm thẳng vào tên là sửa · "Lịch sử" mở Nhật ký · Xoá luôn cuối', () => {
    const kg = doc('web/src/modules/congViec/KhoiGiaoViec.tsx');
    assert(/baoMucDau\('sua-nd', \{ key: 'sua-nd', nhan: t\('Sửa nội dung'\)/.test(kg) && !/t\('Thêm mô tả'\)/.test(kg) && !/baoMucDau\('mo-ta'/.test(kg), 'khối giao việc: "Thêm mô tả" gộp vào "Sửa nội dung"');
    /* N637 (02/01/2027) thay lời 09/12 "không ô Tên việc trong panel": tên ở đầu khung bấm-là-sửa, không thêm ô hay nhãn riêng; một bộ tự lưu cho ô tên và ô Mô tả. */
    assert(/t\('Sửa nội dung'\), onChon: \(\) => setThemMoTa\(true\) \}/.test(kg), '"Sửa nội dung" của việc máy chỉ mở ô Mô tả');
    assert((kg.match(/= useLuuO\(\{/g) ?? []).length === 2 && /createPortal\(/.test(kg) && !/<Truong nhan=\{t\('Tên việc'\)/.test(kg), 'ô tên và ô Mô tả chung `useLuuO`, tên nằm ở đầu khung');
    assert(/pn-ten-khe/.test(doc('web/src/ui/KhungPanel.tsx')) && /chaLoai !== 'sos' && \(g\.coTheSuaTen \|\| g\.tenRieng\)/.test(doc('web/src/modules/congViec/KhungViecChung.tsx')), 'mọi khung việc dùng chung một chỗ tên; "SOS · HV" và khung nhiều HV để chữ thường');
    const ls = doc('web/src/ui/LichSuThayDoi.tsx');
    assert(/baoMucDau!\('lich-su', \{ key: 'lich-su', nhan: t\('Lịch sử'\)/.test(ls) && /el\.open = true; el\.scrollIntoView/.test(ls), 'LichSuGap menu: ⋯ "Lịch sử" mở + cuộn tới');
    assert(/\[\.\.\.mucGoc, \.\.\.mucThem\]\.sort\(\(a, b\) => Number\(!!a\.nguyHiem\) - Number\(!!b\.nguyHiem\)\)/.test(doc('web/src/ui/MenuDong.tsx')), 'mục thân panel chen trước mục nguy hiểm (Xoá cuối)');
    const thieu = ['congViec/KhungViecChung' /* PR-C: mọi panel việc qua ThanViec — `kiem-khuon-panel.mjs` soi */, 'congViec/theoDoiViec', 'worklist/MgmtTasksPage']
      .filter((f) => !/<LichSuGap menu /.test(doc(`web/src/modules/${f}.tsx`)));
    assert(!thieu.length, `Nhật ký panel việc chưa vào ⋯: ${thieu.join(', ')}`);
    assert(/nhan: t\('Sửa nội dung'\), onChon: \(\) => setEditing\(true\)/.test(doc('web/src/modules/worklist/MgmtTasksPage.tsx')), 'việc giao tay: cùng chữ "Sửa nội dung"');
  });
}
