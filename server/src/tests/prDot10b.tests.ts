/**
 * Đợt 10, phần B (chủ SP 22/12): tên mới của mức vi phạm (N346), chữ "Đã huỷ" (N342), panel Chuyển lớp, Admin nhập hộ (N324),
 * "Dời MT theo" (N351), hai điểm màn Công việc (N353). Mỗi ca ghi trong một giao dịch rồi cuộn lại (`thu`).
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot10bTests(t: YThucTestKit) {
  const { check, assert } = t as any;
  console.log('\nĐợt 10 B · tên mức vi phạm, Đã huỷ, Chuyển lớp, nhập hộ, dời MT, Công việc');
  const { readFileSync, readdirSync } = await import('node:fs');
  const { join } = await import('node:path');
  const doc = (f: string) => readFileSync(join(process.cwd(), f), 'utf8').replace(/\r\n/g, '\n');
  const shared: any = await import('../../../shared/domain/index.ts');

  /* ---------------------------------------------------------------- Việc 9 (N346) */
  const { bacNgan, nhanLoaiXuLy, THANG } = shared;
  check('Dot10-9 · mỗi loại xử lý một tên mới; tên cũ đã lưu ra tên mới, gọi lại không đổi; Report 3, 6 và chữ khác để nguyên', () => {
    const ten: Record<string, string> = { report_1: 'RP 1.1', report_2: 'RP 1.2', wl_1: 'WL1', report_4_meeting: 'RP 2.1 + M', report_5: 'RP 2.2', wl_2: 'WL2', report_7: 'RP 3.1', report_8: 'RP 3.2', report_9: 'RP 3.3', report_12: 'RP 3.6', report_tiep: 'RP 3.1 trở lên', wl_3: 'WL3' };
    for (const [k, v] of Object.entries(ten)) assert(nhanLoaiXuLy(k) === v, `${k}: ${nhanLoaiXuLy(k)}`);
    assert(THANG.map((k: string) => nhanLoaiXuLy(k)).join(' · ') === 'RP 1.1 · RP 1.2 · WL1 · RP 2.1 + M · RP 2.2 · WL2', 'thang');
    const cu: Record<string, string> = {
      'Report 1': 'RP 1.1', RP1: 'RP 1.1', 'Report 2 bổ sung': 'RP 1.2 bổ sung', 'WL 1': 'WL1', WL1: 'WL1', 'Report 4 + Meeting CX/GĐCN': 'RP 2.1 + M', 'Report 4 + Meeting CX/GĐCN đã thu hồi': 'RP 2.1 + M đã thu hồi',
      'RP4+M': 'RP 2.1 + M', 'Report 5': 'RP 2.2', RP5: 'RP 2.2', 'WL 2': 'WL2', 'Report 7': 'RP 3.1', RP8: 'RP 3.2', 'Report 9': 'RP 3.3', 'WL 3': 'WL3', 'Report 3': 'Report 3', 'Report 6': 'Report 6',
      'Vi phạm · Report 1 · HV A (2)': 'Vi phạm · RP 1.1 · HV A (2)', 'Report 2 → Report 1': 'RP 1.2 → RP 1.1', 'Meeting CX/GĐCN': 'Meeting CX/GĐCN',
    };
    for (const [k, v] of Object.entries(cu)) { assert(bacNgan(k) === v, `${k} → ${bacNgan(k)}`); assert(bacNgan(bacNgan(k)) === v, `${k} gọi hai lần → ${bacNgan(bacNgan(k))}`); }
    assert(bacNgan(null) === '' && shared.bacDu('Report 4 + Meeting CX/GĐCN · 2') === 'RP\u00A02.1\u00A0+\u00A0M · 2' && shared.bacDu(shared.bacDu('RP1')) === 'RP\u00A01.1', 'rỗng không sập; chỗ hiện: dấu cách không ngắt');
  });
  const bp: any = await import('../yThuc/baoPhTvv.ts');
  check('Dot10-9b · mô tả máy ghi tên bậc cũ vẫn là máy ghi; chữ người gõ giữ nguyên, kể cả khi có tên cũ', () => {
    const g = (kind: string, note: string) => bp.ghiChuNguoiGo({ kind, note }, ['Không làm bài', 'Đi trễ']);
    for (const [k, n] of [['report_1', '**Report 1** · Không làm bài, Đi trễ'], ['report_4_meeting', '**Report 4 + Meeting CX/GĐCN** · Đi trễ'], ['wl_1', '**WL 1**'], ['report_1', '**RP 1.1** · Đi trễ']]) assert(g(k, n) === '', `${n} → ${g(k, n)}`);
    for (const n of ['**Report 1** · Đã gặp phụ huynh', '**Report 2** · Đi trễ', 'Đã đưa Report 1 cho HV']) assert(g('report_1', n) === n, `${n} → ${g('report_1', n)}`);
  });
  check('Dot10-9c · việc cũ "Report 1" và việc mới "RP 1.1" gộp một bậc', () => {
    const ds = ['Report 1', 'RP 1.1'].map((nhan) => shared.veGiBaoPh({ nhan, viPham: true }));
    assert(ds[0] === 'Vi phạm · RP 1.1' && new Set(ds).size === 1, ds.join(' | '));
  });
  check('Dot10-9d · mã nguồn không còn tên bậc cũ ngoài chú thích, `bacNgan`, migrate; không nơi nào cắt "+ M"', () => {
    const tep = (d: string): string[] => readdirSync(join(process.cwd(), d), { withFileTypes: true }).flatMap((x) => x.name === 'tests' || /^migrate/i.test(x.name) ? [] : x.isDirectory() ? tep(`${d}/${x.name}`) : /\.tsx?$/.test(x.name) ? [`${d}/${x.name}`] : []);
    const sot: string[] = [];
    for (const f of ['shared', 'web/src', 'server/src'].flatMap(tep)) {
      const s = doc(f).replace(/\/\*[\s\S]*?\*\//g, (x) => x.replace(/[^\n]/g, '')).split('\n').map((l) => l.replace(/(^|\s)\/\/.*$/, ''));
      s.forEach((l, i) => { if (/\bReport \d|\bRP\d|\bWL \d/.test(l) && !/\.replace\(\/\\b\(\?:Report 4/.test(l)) sot.push(`${f}:${i + 1} ${l.trim().slice(0, 90)}`); });
    }
    assert(!sot.length, sot.join('\n'));
    assert(!/split\(' \+ '\)/.test(doc('web/src/modules/students/DanhSachHvLop.tsx')), 'chip bậc ở hồ sơ lớp đủ "+ M"');
  });
}
