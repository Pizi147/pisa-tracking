// PR-C (N293, N280, N296; chủ SP 20/12: "một khuôn panel cho mọi loại việc") — dựng thật thân panel (`ThanViec`) bằng react-dom/server với dữ liệu mẫu từng loại
// rồi soi: thứ tự khối · một nút Hoàn thành · Mô tả có chữ · BPXL không thấy việc chính / Case / ô ngày · mọi bước Tuyến đóng khi mở. Và mọi nhóm việc ở
// `PanelMotViec` + mọi loại ở `LOAI_GIAO` phải khai ở bảng dưới: loại mới tự vẽ khung riêng thì đỏ.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { build } from 'esbuild';

const loi = [];
const doc = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');

/* ---------- 1 · Bảng loại việc ---------- */
/** Panel mang thân chung: tệp phải dùng ThanViec + chanViec. */
const KHUON = {
  yt_xu_ly: ['yThuc/XacNhanXuLyPanel.tsx', 'yThuc/XuLyDaXong.tsx'], yt_thuc_hien: ['yThuc/XuLyDaXong.tsx'], yt_hoi_tinh_hinh: ['yThuc/TinhHinh.tsx'], yt_tra_lai: ['congViec/PanelTraLai.tsx'],
  mgmt: ['worklist/MgmtTasksPage.tsx'], bao_ph_yt: ['congViec/PanelBaoPhTvv.tsx', 'congViec/PanelBaoPhNhieu.tsx'], phoi_hop_tvv: ['congViec/PanelBaoPhTvv.tsx', 'congViec/PanelViec.tsx'],
  phoi_hop_sos: ['congViec/PanelViec.tsx'], meeting_xep_lich: ['congViec/PanelMeeting.tsx'], meeting_ket_qua: ['congViec/PanelMeeting.tsx'], nhan_tin: ['congViec/PanelNhanTin.tsx'],
  xem_viec: ['congViec/PanelXemViec.tsx'],
  /* Đợt 3 · Việc 8 (N294 ③): dòng nhắc — khuôn đủ theo khoá (`KhungKhoa`: ThanViec), thân luồng riêng ở ô `rieng`. */
  ky_vong_dau_ra: ['congViec/KhungViecChung.tsx'], khai_bac: ['congViec/KhungViecChung.tsx'], bc_ph_dot: ['congViec/KhungViecChung.tsx'], no_owner: ['congViec/KhungViecChung.tsx'],
};
/** Việc có luồng riêng: khối đầu + Bình luận + Nhật ký do khung bọc ngoài (`BocThan` / `khungViec` / khung chỉ xem) đưa vào cùng khuôn; chân riêng của luồng. */
const LUONG = new Set(['cause', 'ghi_nhan_xet', 'xem_nx_s', 'xac_nhan_pa', 'ghi_ket_qua_pa', 'mini_test', 'nhan_case', 'no_plan', 'score', 'bao_cao_ph', 'ban_giao',
  'buoc_tiep', 'thi_that', 'missing_data', 'bo_sung_ho_so', 'chot_len_ft']);
const pv = doc('web/src/modules/congViec/PanelViec.tsx');
const thanSwitch = pv.slice(pv.indexOf('function PanelMotViec('), pv.indexOf('default:', pv.indexOf('function PanelMotViec(')));
const nhom = [...new Set([...thanSwitch.matchAll(/case '([a-z_]+)':/g)].map((m) => m[1]))];
if (nhom.length < 25) loi.push(`PanelViec.tsx: chỉ đọc được ${nhom.length} nhóm việc ở PanelMotViec — phép kiểm hết bắt đúng chỗ`);
for (const n of nhom) if (!KHUON[n] && !LUONG.has(n)) loi.push(`PanelViec.tsx: nhóm việc "${n}" chưa khai — dùng ThanViec (khuôn chung) rồi thêm vào KHUON`);
for (const n of [...Object.keys(KHUON), ...LUONG]) if (!nhom.includes(n)) loi.push(`kiem-khuon-panel: "${n}" không còn ở PanelMotViec — gỡ khỏi bảng`);
for (const f of new Set(Object.values(KHUON).flat())) {
  const s = doc(`web/src/modules/${f}`);
  if (!/<(ThanViec|KhoiGiaoViec)\b/.test(s)) loi.push(`${f}: không dùng ThanViec / KhoiGiaoViec — thân tự vẽ lệch khuôn chung (N293)`);
  if (!/chanViec\(/.test(s)) loi.push(`${f}: không dùng chanViec — chân tự vẽ lệch khuôn chung (N293)`);
}

/* ---------- 2 · Dữ liệu mẫu từng loại giao ---------- */
const loaiGiao = [...(doc('server/src/worklist/khungViec.ts') + doc('server/src/worklist/giaoViec.ts')).matchAll(/export const (LOAI_KHUNG|LOAI_GIAO) = \[([^\]]*)\]/g)].flatMap((m) => [...m[2].matchAll(/'([a-z_]+)'/g)].map((x) => x[1]));
if (loaiGiao.length < 12) loi.push(`giaoViec.ts: chỉ đọc được ${loaiGiao.length} loại giao — phép kiểm hết bắt đúng chỗ`);
const ng = (id, ten) => ({ id, ten });
const goc = (loai, them = {}) => ({
  loai, id: 1, tieuDe: 'Việc mẫu · HV Mẫu', studentId: 1, mo: true, branchId: 1, phuTrach: [ng(2, 'Người Làm')], macDinh: [], duocGiao: false, giaoBoi: null, giaoLuc: null,
  han: '2026-12-22', hanMacDinh: '2026-12-22', hanChon: null, coTheSuaHan: true, theoDoi: [], toiTheoDoi: false, coTheDoiNguoi: true, coTheSuaTheoDoi: true, hoanTacDuoc: false,
  moTa: null, coTheSuaMoTa: true, moTaTuDong: 'Câu việc mẫu.', lichSu: [], viecCon: [], quanViecCon: true, tep: [], ketQua: null, coTheSuaKetQua: true, hoanThanh: { xong: false, coThe: true }, conMo: 0, ...them,
});
const sos = { loai: 'sos', id: 9, sos: 3, moTa: 'Chữ việc chính mẫu.', tuDong: false, coTheSua: false };
const xuLy = { loai: 'xu_ly', id: 9, bac: 'Review Period 2', moTa: 'Chữ việc chính mẫu.', tuDong: false, coTheSua: false };
const viPham = [{ id: 5, ngay: '2026-12-18', ten: 'Vi phạm mẫu', moTa: 'Chi tiết vi phạm mẫu', tep: [], traLai: null, coTheTraLai: false }];
const buoc = (id, them) => ({ khoa: `viec:${id}`, ten: 'Bước khác', trangThai: 'dang', chiTiet: null, nguoi: 'Người Khác', laToi: false, ngay: null, han: null, cha: null, cungLuc: false, coNoiDung: true,
  khongQuyen: false, noiDung: 'NỘI DUNG BƯỚC KHÁC', nhanNd: 'ket_qua', viec: { loai: 'bao_ph', id }, ...them });
const tuyen = { loai: 'vi_pham', khoa: '9', tieuDe: 'Vi phạm', em: { id: 1, ten: 'HV Mẫu', lop: 'LOP' }, buoc: [buoc(71, { trangThai: 'xong', ngay: '2026-12-18' }), buoc(72)], xong: 1, tong: 2, soDang: 1, ketThuc: false, nguoiIds: [] };
/** Loại không có nút trạng thái riêng của khối (luồng riêng tự xong). */
const KHONG_HT = { hoanThanh: null, ketQua: null, coTheSuaKetQua: false };
const meeting = (phan) => ({ phan, ten: 'Họp', phoiHopId: 3, trangThai: 'mo', ngayGio: null, ketQua: null, xongBoi: null, xongLuc: null, nhapHoBoi: null, coTheLam: true });
const VAN_HANH = 'van_hanh';
const MAU = [
  ['TVV · SOS', 'phoi_hop', { viecChinh: sos }, { chinh: true, ht: 1 }],
  ['TVV · vi phạm', 'bao_ph', { viecChinh: xuLy, viPham }, { chinh: true, ht: 1, viPham: true }],
  ['TVV · đã xong', 'bao_ph', { viecChinh: xuLy, viPham, mo: false, hoanThanh: { xong: true, coThe: true }, ketQua: { noiDung: 'Đã báo', suaBoi: null, suaLuc: null } }, { chinh: true, viPham: true }],
  ['TVV · đã rút', 'bao_ph', { viecChinh: xuLy, viPham, mo: false, hoanThanh: { xong: false, coThe: false, daRut: true } }, { chinh: true, viPham: true, ht: 0 }],
  ['CX · họp SOS', 'meeting', { viecChinh: sos, meeting: meeting('ket_qua') }, { chinh: true, ht: 1 }],
  ['CX · họp vi phạm', 'meeting', { viecChinh: xuLy, viPham, meeting: meeting('ket_qua') }, { chinh: true, ht: 1, viPham: true }],
  ['BPXL · xếp lịch', 'meeting', { viecChinh: null, meeting: meeting('xep_lich') }, { chinh: false, ht: 1, bpxl: true }],
  ['Tình hình', 'tinh_hinh', {}, { ht: 1 }],
  ['Nhận thông tin', 'nhan_tin', {}, { ht: 1 }],
  ['Trả lại', 'tra_lai', KHONG_HT, { ht: 0 }],
  ['Xử lý', 'xu_ly', { ...KHONG_HT, viPham }, { ht: 0 }],
  ['Đã thực hiện', 'da_thuc_hien', { ...KHONG_HT, viPham }, { ht: 0 }],
  ['Việc giao tay', VAN_HANH, {}, { ht: 1, tay: true }],
  ...['buoc_tiep', 'thi_that', 'bo_sung_ho_so', 'ban_giao', 'ban_giao_mon', 'ban_giao_gv', 'chot_lo_trinh', 'xep_lich_mt'].map((l) => [`Khung · ${l}`, l, KHONG_HT, { ht: 0 }]),
];
for (const l of loaiGiao) if (!MAU.some((m) => m[1] === l)) loi.push(`LOAI_GIAO có "${l}" mà bảng mẫu chưa có — thêm một dòng vào MAU`);

/* ---------- 3 · Dựng ---------- */
const goi = await build({
  stdin: { resolveDir: path.resolve('web/src'), loader: 'tsx', contents: `
    import { renderToStaticMarkup } from 'react-dom/server';
    import { MemoryRouter } from 'react-router-dom';
    import { SessionCtx } from './lib/session.tsx';
    import { ThanViec } from './modules/congViec/KhungViecChung.tsx';
    export const ve = (g, tuyen, tay, chaLoai, nhanXet) => renderToStaticMarkup(<MemoryRouter><SessionCtx.Provider value={{ session: { user: { id: 2, role: 'qt', name: 'Người Làm' } } }}><ThanViec gv={{ g, reload() {}, dat() {} }} tuyen={tuyen} chaLoai={chaLoai} nhanXet={nhanXet && <i>nhận xét mẫu</i>} rieng={<i>phần làm riêng</i>} thaoTac={tay ? { suaChu: async () => g } : undefined} /></SessionCtx.Provider></MemoryRouter>);
  ` },
  bundle: true, write: false, platform: 'node', external: ['react', 'react-dom'], format: 'cjs', jsx: 'automatic', logLevel: 'silent', define: { 'import.meta.env': '{}', 'process.env.NODE_ENV': '"production"' }, loader: { '.css': 'empty', '.svg': 'dataurl', '.png': 'dataurl', '.woff2': 'empty' },
  alias: { '@shared': path.resolve('shared') },
  /* Ngữ cảnh phiên không xuất ra ngoài — nối thêm một dòng xuất khi gói. */
  plugins: [{ name: 'phien', setup: (b) => b.onLoad({ filter: /lib[\\/]session\.tsx$/ }, () => ({ loader: 'tsx', contents: `${doc('web/src/lib/session.tsx')}\nexport { SessionCtx };`, resolveDir: path.resolve('web/src/lib') })) }],
});
const kho = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.localStorage ??= kho; globalThis.sessionStorage ??= kho;
const can = createRequire(path.resolve('package.json'));
process.env.NODE_ENV = 'production';
/* Kho phía trình duyệt không khai ảnh chụp phía máy chủ → dùng luôn giá trị hiện tại. */
const R = can('react'), kho2 = R.useSyncExternalStore;
R.useSyncExternalStore = (a, b, c) => kho2(a, b, c ?? b);
const m = { exports: {} };
new Function('module', 'exports', 'require', goi.outputFiles[0].text)(m, m.exports, can);
const { ve } = m.exports;
/* Thứ tự chủ SP duyệt 20/12 (mockup panel-chung-20-12), N323 (22/12): Nhận xét GV dưới Mô tả việc chính, trên Case — chép tay ở đây để đổi `KhuonThan` là đỏ. */
const thuTu = ['dau', 'moTaChinh', 'nhanXet', 'casePa', 'moTa', 'rieng', 'ketQua', 'tuyen', 'viecCon', 'binhLuan', 'nhatKy', 'cuoi'];
const chuTran = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

for (const [ten, loai, them, y] of MAU) {
  let h;
  try { h = ve(goc(loai, them), tuyen, y.tay); } catch (e) { loi.push(`${ten}: không dựng được — ${String(e?.message ?? e).split('\n')[0]}`); if (process.env.IN === ten) console.error(e); continue; }
  if (process.env.IN === ten) console.log(h);
  const sai = (s) => loi.push(`${ten}: ${s}`);
  const o = [...h.matchAll(/data-o="(\w+)"/g)].map((x) => x[1]);
  const dung = thuTu.filter((k) => o.includes(k));
  if (o.join() !== dung.join()) sai(`thứ tự khối ${o.join(' › ')} (đúng: ${dung.join(' › ')})`);
  for (const k of ['dau', 'moTa', 'rieng', 'binhLuan', 'nhatKy']) if (!o.includes(k)) sai(`thiếu khối "${k}"`);
  const c = chuTran(h);
  if (!/Câu việc mẫu\./.test(c)) sai('ô Mô tả không có chữ');
  const nutHt = [...h.matchAll(/<button[^>]*>((?:(?!<\/button>).)*)<\/button>/gs)].filter((x) => /^\s*(✓ )?(Chưa hoàn thành|Hoàn thành)( · \d+ nội dung)?\s*$/.test(chuTran(x[1]))).length;   // N292: một cặp nhãn (TrangThaiViec)
  if (y.ht !== undefined && nutHt !== y.ht) sai(`${nutHt} nút "Hoàn thành" (đúng: ${y.ht})`);
  if (y.chinh !== undefined && o.includes('moTaChinh') !== y.chinh) sai(y.chinh ? 'thiếu Mô tả việc chính' : 'không được có Mô tả việc chính');
  if (y.chinh && !/Mô tả việc con/.test(c)) sai('có việc chính mà ô của việc không tên "Mô tả việc con"');
  if (y.viPham && !/Vi phạm mẫu/.test(c)) sai('không thấy danh sách vi phạm ngay khi mở (N296 ③)');
  if (y.bpxl && (o.includes('casePa') || /type="(date|time|datetime-local)"/.test(h.slice(h.indexOf('data-o="rieng"'))) || /Vi phạm/.test(c))) sai('BPXL thấy Case / ô ngày giờ / vi phạm (N293)');
  if (y.ht && !o.includes('ketQua')) sai('việc có nút Hoàn thành mà thiếu ô Kết quả');
  if (/BƯỚC KHÁC/.test(c)) sai('có bước Tuyến mở sẵn — nội dung việc khác lộ ra thân (N296 ②)');
}
/* Việc chính SOS (Đợt 42a, N479): Mô tả › Kết quả › Tuyến, mỗi Case một dòng "Kỹ năng cần PA" trong Tuyến, không còn khối "Case & phương án". Việc con giữ khối (N293 ①) — Case của việc con thì đi cùng Mô tả việc chính, đứng trước Mô tả việc con. */
const coCase = { ...tuyen, loai: 'phoi_hop', buoc: [buoc(70, { khoa: 'len_sos', trangThai: 'xong' }), ...tuyen.buoc], cha: { cases: [{ id: 1, kyNang: 'L', skill: 'L', status: 'active', trangThai: 'dang', cacPa: [], plans: [], pas: [] }] } };
for (const [ten, them, chaLoai, dung] of [['Việc chính SOS', {}, 'sos', /^(?![\s\S]*Case &amp; phương án)[\s\S]*Câu việc mẫu[\s\S]*Kết quả[\s\S]*Kỹ năng cần PA/], ['TVV · SOS có Case', { viecChinh: sos }, undefined, /Chữ việc chính mẫu[\s\S]*Case &amp; phương án[\s\S]*Câu việc mẫu/]]) {
  let h = '';
  try { h = ve(goc('phoi_hop', them), coCase, undefined, chaLoai); } catch (e) { loi.push(`${ten}: không dựng được — ${String(e?.message ?? e).split('\n')[0]}`); continue; }
  if (!dung.test(h)) loi.push(`${ten}: Case & phương án sai chỗ`);
}
/* N323: Trao đổi với PH của SOS — Mô tả việc chính › Nhận xét GV › Case (gập sẵn) › Mô tả việc con › Kết quả; không có việc chính thì Nhận xét, Case đứng sau Mô tả. */
for (const [ten, them, dung] of [['TVV · SOS có nhận xét', { viecChinh: sos }, /^dau,moTaChinh,nhanXet,casePa,moTa,rieng,ketQua/], ['TVV · SOS không việc chính', {}, /^dau,moTa,rieng,ketQua/]]) {
  const h = ve(goc('phoi_hop', them), coCase, undefined, undefined, true);
  const o = [...h.matchAll(/data-o="(\w+)"/g)].map((x) => x[1]).join();
  if (!dung.test(o)) loi.push(`${ten}: thứ tự khối ${o}`);
  if (!/nhận xét mẫu[\s\S]*aria-expanded="false"[^>]*><h4>Case &amp; phương án/.test(h)) loi.push(`${ten}: Nhận xét GV phải đứng trước Case, Case gập sẵn`);
}
for (const l of loi) console.error(`✗ khuôn panel · ${l}`);
console.log(`khuôn panel: ${MAU.length} mẫu, ${nhom.length} nhóm việc${loi.length ? `, ${loi.length} LỖI` : ', đạt'}`);
process.exit(loi.length ? 1 : 0);
