/**
 * Đợt 16b (N374): Công việc mỗi HV một việc — không còn bảng ghi một lần cho nhiều HV (Phương án), không còn đường ghi cả nhóm ở máy chủ.
 */
import { existsSync, readFileSync } from 'node:fs';
import * as d from '../../../shared/domain/index.ts';
import type { YThucTestKit } from './yThuc.tests.ts';

const doc = (f: string) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');

export async function runPrDot16bTests(t: YThucTestKit) {
  const { check, assert } = t;
  console.log('\nĐợt 16b · Công việc không làm chung nhiều HV');

  check('D16b-3 · Phương án nhiều HV: mở thẳng thân Case từng HV, không bảng ghi chung, không nút "Xác nhận cả" / "Chọn cả"', () => {
    const lo = doc('web/src/modules/congViec/CaseLo.tsx');
    assert(!existsSync('web/src/modules/congViec/XacNhanPaLo.tsx') && !lo.includes('XacNhanPaLo'), 'bảng ghi chung còn');
    assert(!/Xác nhận cả|Chọn cả|cheDo/.test(lo), 'nút hoặc chế độ cả nhóm còn');
    for (const giu of ['<NganCase ', "t('HV tiếp ›')", "t('còn {n}/{m} HV'", 'nhoNhom.set(', 'boXongPa', 'boXongCase', '<DaiDaXoa ', "t('Chọn PA · {kn}'"]) assert(lo.includes(giu), `mất thao tác cũ: ${giu}`);
  });

  check('D16b-3 · Máy chủ không còn đường ghi hay hoàn tác PA cho cả nhóm; đường từng PA còn đủ', () => {
    const r = doc('server/src/routes/index.ts');
    for (const d of ['xac-nhan-pa-lo', 'hoan-tac-xac-nhan-pa-lo', 'chon-pa']) assert(!r.includes(`'/interventions/${d}'`), `còn đường ${d}`);
    for (const d of ["api.post('/interventions/:id/hoan-tac-xac-nhan'", 'sosAutoSvc.xacNhanPaQuyChe(', 'sosAutoSvc.giuPaGv(']) assert(r.includes(d), `mất ${d}`);
  });

  check('D16b-3 · Xử lý vi phạm: dòng nhiều HV không mở panel ghi chung ở Công việc', () => {
    const l = doc('web/src/modules/congViec/lamTaiCho.ts'), p = doc('web/src/modules/congViec/PanelViec.tsx');
    assert(!/laLo\b|VIEC_LO_Y_THUC/.test(l + p + doc('web/src/modules/worklist/WorkList.tsx')), 'luật dòng nhiều HV còn');
    assert(!p.includes('LoYThucPanel') && p.includes('<XacNhanXuLyPanel '), 'panel từng HV');
    assert(l.includes("case 'yt_xu_ly': return it.studentId !== null;"), 'một việc một HV');
  });

  check('D16b-3 · Dòng gộp của TVV sau Meeting: panel nhiều HV chỉ còn ở Trao đổi với PH', () => {
    const p = doc('web/src/modules/congViec/PanelViec.tsx');
    assert(/if \(it\.group === 'bao_ph_yt' && it\.con\?\.length\) return <PanelBaoPhNhieu /.test(p), 'chỉ Trao đổi với PH');
  });

  check('D16b-3 · Trang lớp và máy chủ: không còn xử lý vi phạm hay xác nhận Phối hợp SOS cho nhiều HV một lần; cấp bậc nhiều HV giữ nguyên', () => {
    const r = doc('server/src/routes/index.ts'), lo = doc('server/src/yThuc/lo.ts'), lop = doc('web/src/modules/yThuc/ClassYThucCard.tsx'), bac = doc('web/src/modules/yThuc/KhaiBacLoPanel.tsx');
    assert(!r.includes("y-thuc/lo/xu-ly'") && !/loXuLy|lyDoXuLy/.test(lo), 'đường xử lý chung còn');
    assert(!existsSync('web/src/modules/yThuc/LoYThucPanel.tsx') && !/LoYThucPanel|Xác nhận xử lý · \{n\}/.test(lop), 'bảng xử lý chung còn');
    assert(!/LoXacNhan|Xác nhận \{n\} HV/.test(doc('web/src/modules/yThuc/BangPhoiHop.tsx')), 'Phối hợp SOS: nút xác nhận cả nhóm còn');
    for (const giu of ["'/classes/:id/y-thuc/lo'", "'/classes/:id/y-thuc/lo/cap-bac'", "'/classes/:id/y-thuc/lo/cap-bac/hoan-tac'", '/violations/nhieu', '/yeu-cau/duyet-nhieu', '/yeu-cau/tu-choi-nhieu', '/y-thuc/bao-ph-lo']) assert(r.includes(giu), `mất ${giu}`);
    assert(/<KhaiBacLoPanel /.test(lop) && lop.includes("t('Xác nhận cấp bậc · {n}'") && lop.includes("t('Khai cấp bậc') : t('Sửa cấp bậc')"), 'cấp bậc nhiều HV');
    assert(/export const CO_LO = |const CO_LO = /.test(bac) && /soGuiDuyet \? CO_LO\.guiDuyet : CO_LO\.apNgay/.test(bac), 'cỡ lượt gửi 4 và 12');
  });

  check('D16b-3 · Trao đổi với PH nhiều HV chỉ còn Chuyển lớp: không nhánh trộn nguồn; giữ Kết quả chung, tick, sửa riêng, ✓, Tuyến', () => {
    const p = doc('web/src/modules/congViec/PanelBaoPhNhieu.tsx'), ds = doc('web/src/modules/congViec/DanhSachViec.tsx'), l = doc('web/src/modules/congViec/lamTaiCho.ts');
    assert(!/laChuyenLop|cacNguon|nguonCua|lyDoEm|\btron\b/.test(p) && !/nguonLoChung|nguonEm/.test(p + ds + l), 'nhánh nguồn khác còn');
    assert(p.includes('dich(tenBuocTuyen(BUOC_CL.tvv))'), 'tên panel = tên bước trong Tuyến');
    for (const giu of ["t('Kết quả chung')", "t('Hoàn thành {n} HV'", "t('Về nhóm')", 'toast.hoanTac(', "t('HV xong')", '<ThanEmBaoPh ']) assert(p.includes(giu), `mất thao tác cũ: ${giu}`);
  });
  /* Đợt 16b làm thêm, N628: việc đã xong tải về sau có mã lớp dài hơn ("CP ONTHI 02", cả ô 84,0 px) → cột Lớp giãn, cả danh sách xê dịch. Sàn 88 px ở dòng đầu cột;
     trần của ô bằng sàn nên việc nhiều lớp xuống dòng chứ không đẩy cột. Danh sách hẹp (hai tầng): cột Lớp một bề rộng cố định. */
  check('D16b-5 · Công việc: cột Lớp đủ rộng sẵn cho mã lớp 11 ký tự, việc đã xong tải về không đẩy các cột', () => {
    const css = doc('web/src/index.css');
    const san = Number(/\.cv-cot-dau > :first-child \{ min-width: (\d+)px; \}/.exec(css)?.[1] ?? 0);
    assert(san >= 88, `sàn cột Lớp: ${san}`);
    const tran = [...css.matchAll(/\.cvA-lop \{[^}]*?max-width: (\d+)px/g)].map((m) => +m[1]);
    assert(tran.length === 1 && tran[0] <= san, `trần ô Lớp ${tran.join(', ')} phải không quá sàn ${san}`);
    const hep = [...css.matchAll(/\.cv-trang \.cvA-v(?::has\(\.cvA-pt\))? \{ grid-template-columns: (\S+) /g)].map((m) => m[1]);
    assert(hep.length === 2 && hep.every((x) => /^\d+px$/.test(x) && parseInt(x, 10) >= 88), `hai tầng: ${hep.join(', ')}`);
  });

  /* Việc 2 (nháp): `PanelViec` đọc nháp cũ dưới `khoaGopCua(it)` — nhóm đã tách trả null nên chữ viết cho cả nhóm không rơi vào HV mở đầu tiên. */
  const viec = (o: object): any => ({ key: 'x', group: 'bao_ph_yt', urgency: 'normal', due: '2026-12-22', studentId: 1, studentName: 'An', classId: 10, classCode: 'MB FOU 15', ownerId: 7,
    khung: 'thuong', contextLabel: null, count: null, href: '/', actionLabel: 'Mở', tieuDe: 'Việc', mine: true, ...o });
  const khoNhap = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); } }; };
  check('D16b-2 · Nháp của nhóm cũ Trao đổi với PH, Vi phạm: mở HV đầu thấy ô trống; nháp Case nhóm còn một HV theo sang', () => {
    const mo = (it: any) => {
      const kho: any = khoNhap(), cu = d.khoaGopTruocDot16(it)!;
      d.ghiNhap(kho, cu, 'ket-qua', 'chữ cả nhóm', false);
      return d.docNhapTuViec(kho, it.key, 'ket-qua', d.khoaGopCua(it));
    };
    assert(mo(viec({ key: 'bao-ph:1', loaiBaoPh: 'vi_pham' })) === undefined, 'Trao đổi với PH: chữ cả nhóm rơi vào một HV');
    assert(mo(viec({ key: 'xu-ly:1', group: 'yt_xu_ly' })) === undefined, 'Vi phạm: chữ cả nhóm rơi vào một HV');
    assert(mo(viec({ key: 'action:1', group: 'ghi_nhan_xet', kn: 'Reading', mt: 'mock2' })) === 'chữ cả nhóm', 'Case: mất chữ gõ dở');
    assert(doc('web/src/modules/congViec/PanelViec.tsx').includes('<NhapViec khoa={p.it.key} cu={khoaGopCua(p.it)}>'), 'panel việc đọc nháp cũ bằng khoá gộp mới');
  });

  /* Việc 5: "Việc tiếp ›" đi theo thứ tự danh sách. Mọi việc xếp theo hạn → lớp → loại việc → tên HV, nên hết HV cùng lớp cùng loại mới sang loại khác. */
  check('D16b-5 · Mọi việc: cùng hạn, cùng lớp thì HV cùng loại việc đứng liền nhau; "Việc tiếp ›" hết loại này mới sang loại khác', () => {
    const vp = (key: string, studentName: string, o = {}) => viec({ key, studentName, group: 'yt_xu_ly', ...o });
    const ds = [vp('v1', 'An'), viec({ key: 'c1', studentName: 'An', group: 'cause' }), vp('v2', 'Bình'), viec({ key: 'c2', studentName: 'Bình', group: 'cause' }), vp('v3', 'Chi'),
      vp('k1', 'An', { classCode: 'MB FOU 2' }), vp('som', 'Yến', { classCode: 'MB FOU 30', due: '2026-12-21', urgency: 'overdue' })];
    const phang = d.chiaMoiViec(ds, '2026-12-22').flatMap((m: any) => m.items).map((x: any) => ({ ...x, nhom: 'moi' }));
    const chuoi = phang.map((x: any) => x.key).join(' ');
    assert(chuoi === 'som k1 c1 c2 v1 v2 v3', chuoi);
    const xong = new Set(['v1']);
    assert(d.viecKeTiepVong(phang, 'v1', (x: any) => !xong.has(x.key))?.key === 'v2', 'xong HV 1 → HV kế cùng lớp, cùng loại');
    assert(d.chiaMucTab(ds).find((m: any) => m.key === 'vi-pham')!.items.map((x: any) => x.key).join(' ') === 'som k1 v1 v2 v3', 'trong một mục');
  });
}
