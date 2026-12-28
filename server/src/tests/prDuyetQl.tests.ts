/**
 * PHÉP KIỂM DUYET-QL (PANEL-V10 khu C, mockup `thiet-ke/v10/panel-thong-tin.html` #cv): panel duyệt Công việc QL — chân Từ chối… / Duyệt dính,
 * "Lịch sử · n" tải khi mở, chip SOS ở "Chờ bạn duyệt", dòng điểm ở bối cảnh, dòng vừa duyệt giữ chỗ. Thành phần web → quét nguồn.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { YThucTestKit } from './yThuc.tests.ts';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const doc = (f: string) => fs.readFileSync(path.join(REPO, f), 'utf8').replace(/\r\n/g, '\n');   // Windows checkout CRLF
/** Thân một hàm (`function …` tới `}` đầu dòng). */
const than = (src: string, mo: string) => {
  const i = src.indexOf(mo);
  if (i < 0) return '';
  const het = src.indexOf('\n}\n', i);
  return src.slice(i, het < 0 ? undefined : het);
};

export async function runPrDuyetQlTests(t: YThucTestKit) {
  const { check, assert } = t;
  console.log('\nDUYET-QL · panel duyệt Công việc QL');
  const hop = doc('web/src/modules/duyet/HopChoDuyet.tsx');
  const the = doc('web/src/modules/duyet/TheYeuCau.tsx');

  /* 42c (N495 ⑪, khung v75 màn 5): nút quyết ở khối đầu thẻ, cạnh Người gửi · Hạn, thay chân dính "Tiếp: …". */
  check('D1 · PanelDuyet không còn chân; TheYeuCau vẽ nút quyết ở khối đầu thẻ (.kgv), ô lý do ngay dưới', () => {
    const pd = than(hop, 'function PanelDuyet');
    assert(/<KhungPanel /.test(pd) && !/chan=/.test(pd) && /<TheYeuCau yc=\{yc\} panel /.test(pd), 'PanelDuyet còn chân');
    assert(!/KhungTaiCho/.test(pd), 'N241: panel duyệt ở tab lớp phải làm mờ trang phía sau');
    const dau = the.slice(the.indexOf('if (coDau) {'));
    assert(/kgv co-ht mot-hang[\s\S]*\{nutQuyet \?\?[\s\S]*className="dyc2-o" onKeyDown=\{phim\}[\s\S]*\{khung\}/.test(dau), 'thứ tự: nút · ô lý do · khung');
  });

  check('D1 · Lịch sử · n: chỉ tải /lich-su?loai=yeu-cau khi mở; ẩn khi 0', () => {
    const ls = than(doc('web/src/modules/duyet/LichSuYeuCau.tsx'), 'export function LichSuYeuCau');
    assert(/useApi<[^>]*>\(mo \? `\/lich-su\?loai=yeu-cau&id=\$\{id\}` : null/.test(ls), `Lịch sử phải tải khi mở: ${ls.slice(0, 300)}`);
    assert(/if \(!n\) return null/.test(ls) && ls.includes('<LichSuGap so={n}'), 'Lịch sử thiếu ẩn khi 0 / kiểu gập chung');   // GD-4c: details của LichSuGap thay aria-expanded tự viết
    assert(/<LichSuYeuCau id=\{yc\.id\} n=\{yc\.soLichSu/.test(hop), 'PanelDuyet chưa vẽ Lịch sử');
    /* Sửa nhỏ 05/11: quyết xong → n theo số máy chủ trả kèm; danh sách đang mở tải lại khi n đổi. */
    assert(the.includes('onXong(yc.id, xongChu, huyDuoc, kq?.soLichSu)') && the.includes('onXong(yc.id)'), 'quyết xong chưa cộng Lịch sử');
    assert(ls.includes(': null, [mo, id, n]);'), 'danh sách đang mở chưa tải lại khi n đổi');
  });

  check('D1 · chip SOS ở Chờ bạn duyệt (y.sos) + đầu panel; dòng Điểm ở bối cảnh dùng DongDiem', () => {
    assert(/y\.sos && <span className="dyc-sos"><ChipSos tinh muc=\{y\.sos\.muc\}/.test(doc('web/src/modules/duyet/DsDuyet.tsx')), 'dòng duyệt chưa vẽ ChipSos theo sos');
    assert(/yc\.sos && <ChipSos/.test(the) && /dong2: dongPhuYc\(yc\)/.test(than(hop, 'function PanelDuyet')), 'đầu panel chưa có ChipSos');
    assert(/yc\.diemHv && [\s\S]{0,200}<DongDiem d=\{yc\.diemHv\}/.test(doc('web/src/modules/duyet/KhungYeuCau.tsx')), 'bối cảnh chưa có dòng Điểm');
  });

  check('D2 · duyệt xong có toast "✓ Đã duyệt · … · Hoàn tác"', () => {
    /* v24 H1: dòng vừa duyệt biến mất, toast (10 s) thay dải giữ chỗ. */
    assert(/toast\.hoanTac\(chu, \(\) => \{ void huyQd\(y\.id\)/.test(than(hop, 'export function HopChoDuyet')), 'duyệt tại dòng chưa có toast Hoàn tác');
  });

  check('D1 · dòng Lịch sử không lộ mã máy (case.dismiss.request) — mã ngoài bảng riêng dùng nhãn nhật ký chung', () => {
    const f = than(doc('server/src/duyet/yeuCau.ts'), 'export function lichSuYeuCau');
    assert(f.includes('nhanHanhDongNhatKy(r.action)') && !/\[r\.action, r\.entity_label\]/.test(f), 'lichSuYeuCau còn trả mã thô');
  });

  check('C-6 · Duyệt / Từ chối nhiều: sau khi danh sách tải lại, thanh chọn chỉ giữ thẻ còn chờ (không id ma sau lô lỗi mạng)', () => {
    const f = than(hop, 'export function HopChoDuyet');
    assert(f.includes('C-6: sau khi danh sách tải lại') && f.includes("x.trangThai === 'cho'") && f.includes('}, [data]);'), 'thiếu bước lọc chon theo thẻ còn chờ sau khi tải lại');
  });
  check('C-7 · lỗi 7 (SUA-GOP-2511): lô Duyệt / Từ chối lỗi một phần GIỮ thẻ lỗi (bỏ thẻ đã xử lý + 404), giữ chữ lý do, lý do từng dòng, đối soát trước lần gửi sau', () => {
    const f = than(hop, 'export function HopChoDuyet');
    assert(f.includes('l.ma !== 404 && !laDaXuLy({ status: l.ma, message: l.loi })') && f.includes('setChon(new Set(giu.map((l) => l.id)))'), 'thẻ lỗi bị bỏ khỏi lựa chọn');
    assert(!/baoKetQua\('(duyet|tu-choi)', r\.ok\.length, r\.loi\);\s*setChon\(new Set\(\)\)/.test(f), 'sau lô còn xoá hết lựa chọn (mất chữ lý do qua effect chon.size)');
    assert(f.includes('loi={loiThe}') && !f.includes("t('…và {n} thẻ khác'"), 'lý do còn ở toast (3 thẻ đầu), chưa ở từng dòng');
    /* PTA rà #2144 ①: không khoá nút chờ tải lại (tải lỗi → khoá mãi); lần gửi sau lô lỗi đọc lại trạng thái máy chủ trước (`idsGui`). */
    assert(!f.includes('doiSoat') && f.includes('const ids = await idsGui();') && f.includes("m.the.filter((x) => x.trangThai === 'cho')")
      && f.includes('chiaLo(ids, LO_TU_CHOI)') && f.includes("'/yeu-cau/duyet-nhieu', { ids }"), 'gửi lại trước khi đối soát danh sách máy chủ / nút khoá mãi');
    assert(f.includes("t('Từ chối {n} yêu cầu'") && !f.includes("t('Từ chối {n}…'"), 'nút "Từ chối n…" (đọc như bị cắt chữ)');
    const ds = doc('web/src/modules/duyet/DsDuyet.tsx');
    assert(ds.includes('loi?: ReadonlyMap<number, string>;') && (ds.match(/\{loi\?\.get\(y\.id\) && <LoiDong /g) ?? []).length === 2 && /const LoiDong = [^\n]*\n\s*<div role="alert"/.test(ds), 'DsDuyet chưa vẽ lý do dưới dòng');
  });
}
