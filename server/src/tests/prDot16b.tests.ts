/**
 * Đợt 16b (N374): Công việc mỗi HV một việc — không còn bảng ghi một lần cho nhiều HV (Phương án), không còn đường ghi cả nhóm ở máy chủ.
 */
import { existsSync, readFileSync } from 'node:fs';
import type { YThucTestKit } from './yThuc.tests.ts';

const doc = (f: string) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');

export async function runPrDot16bTests(t: YThucTestKit) {
  const { check, assert } = t;
  console.log('\nĐợt 16b · Công việc không làm chung nhiều HV');

  check('D16b-3 · Phương án nhiều HV: mở thẳng thân Case từng HV, không bảng ghi chung, không nút "Xác nhận cả" / "Chọn cả"', () => {
    const lo = doc('web/src/modules/congViec/CaseLo.tsx');
    assert(!existsSync('web/src/modules/congViec/XacNhanPaLo.tsx') && !lo.includes('XacNhanPaLo'), 'bảng ghi chung còn');
    assert(!/Xác nhận cả|Chọn cả|cheDo/.test(lo), 'nút hoặc chế độ cả nhóm còn');
    for (const giu of ['<NganCase ', "t('HV tiếp ›')", "t('còn {n} / {m} HV'", 'nhoNhom.set(', 'boXongPa', 'boXongCase', '<DaiDaXoa ', "t('Chọn PA · {kn}'"]) assert(lo.includes(giu), `mất thao tác cũ: ${giu}`);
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
  /* Đợt 16b làm thêm: việc đã xong tải về sau có mã lớp dài hơn ("MB FT RF 12", 82 px chữ + 16 px lề) → cột Lớp giãn, cả danh sách xê dịch 9 px. */
  check('D16b-5 · Công việc: cột Lớp đủ rộng sẵn cho mã lớp 11 ký tự, việc đã xong tải về không đẩy các cột', () => {
    const san = [...doc('web/src/index.css').matchAll(/\.cv-trang \.cvA(?:\.co-pt)? \{ grid-template-columns: minmax\((\d+)px, max-content\)/g)].map((m) => +m[1]);
    assert(san.length === 2 && san.every((x) => x >= 99), `bề rộng tối thiểu: ${san.join(', ')}`);
  });
}
