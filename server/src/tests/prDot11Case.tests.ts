/**
 * PHÉP KIỂM Đợt 11 (N331, N332, N334, N339, N341, N343 — kế hoạch `2026-12-22-case-mt-moi-sos/ke-hoach.md`): MT mới còn SOS thì GV được hỏi một lần
 * (Chạy thêm / Thay / Giữ), trường nào nhập ở bước đó, việc Case chỉ gộp khi giống hết. Mỗi ca dựng trong một giao dịch rồi cuộn lại (`thu`).
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot11CaseTests(t: YThucTestKit) {
  const { check, assert } = t;
  const dm: any = await import('../../../shared/domain/index.ts');
  console.log('\nĐợt 11 · Tuyến Case khi MT mới còn SOS (N331, N332, N339)');

  const NAY = '2026-12-23';
  const pa = (id: number, loai: string, moc: string | null = null, mocNgay: string | null = null) => ({ id, loai, quyChe: moc !== null, mocQuyChe: moc, mocNgay });
  const tutorThi = { loai: 'tutor', mocQuyChe: 'until_exam' }, tutorMt = { loai: 'tutor', mocQuyChe: 'until_next_mt' }, tuHoc = { loai: 'self_study', mocQuyChe: 'one_month' };

  check('D11-1 · chọn sẵn theo PA cũ so với PA quy chế mới (bảng "Chọn sẵn gì")', () => {
    const bang: [string, any[], any, string | null, number[]][] = [
      ['Tự học 1 tháng → Tutor', [pa(1, 'self_study', 'one_month')], tutorMt, 'thay', [1]],
      ['Tutor đến MT → Tutor đến lúc thi', [pa(1, 'tutor', 'until_next_mt')], tutorThi, 'thay', [1]],
      ['Tutor đến lúc thi → Tutor đến lúc thi', [pa(1, 'tutor', 'until_exam')], tutorThi, 'giu', [1]],
      ['Tự học → Tự học', [pa(1, 'self_study', 'one_month')], tuHoc, 'thay', [1]],
      ['Tutor đến MT → Tự học', [pa(1, 'tutor', 'until_next_mt')], tuHoc, 'thay', [1]],
      ['PA GV Bài tập thêm, quy chế Tutor', [pa(1, 'extra_support')], tutorMt, 'them', [1]],
      ['PA GV Tutor, quy chế Tutor', [pa(1, 'tutor')], tutorMt, 'giu', [1]],
      ['ba PA GV khác loại, chưa tới mốc', [pa(1, 'extra_support'), pa(2, 'teaching_adjust'), pa(3, 'self_study')], tutorMt, null, [1, 2, 3]],
      ['ba PA GV khác loại, một đã tới mốc', [pa(1, 'extra_support'), pa(2, 'teaching_adjust', null, NAY), pa(3, 'self_study')], tutorMt, 'thay', [2]],
      ['quy chế hết mốc + PA GV', [pa(1, 'self_study', 'one_month'), pa(2, 'extra_support')], tutorMt, 'thay', [1]],
    ];
    for (const [ten, ds, q, chon, ids] of bang) {
      const r = dm.chonSanPa(ds, q, NAY);
      assert(r.chon === chon && JSON.stringify(r.thayIds) === JSON.stringify(ids), `${ten}: cần ${chon} ${ids}, ra ${JSON.stringify(r)}`);
    }
  });

  check('D11-2 · đã tới mốc · cần Head khi Giữ · quy chế nặng hơn', () => {
    assert(dm.daToiMoc(pa(1, 'tutor', 'until_next_mt', '2027-02-07'), NAY) && dm.daToiMoc(pa(1, 'self_study', 'one_month'), NAY), 'quy chế đến MT / 1 tháng: hết ở MT mới (K3-16)');
    assert(!dm.daToiMoc(pa(1, 'tutor', 'until_exam', '2026-12-01'), NAY), 'đến lúc thi: không hết ở MT');
    assert(dm.daToiMoc(pa(1, 'tutor', null, NAY), NAY) && !dm.daToiMoc(pa(1, 'tutor', null, '2026-12-24'), NAY) && !dm.daToiMoc(pa(1, 'tutor'), NAY), 'PA GV: theo ngày mốc');
    assert(!dm.canHeadDuyetGiu([pa(1, 'extra_support'), pa(2, 'tutor')], tutorMt) && dm.canHeadDuyetGiu([pa(1, 'extra_support')], tutorMt), 'Head chỉ khi không PA nào cùng loại');
    assert(dm.quyCheNangHon('tutor', 'self_study') && !dm.quyCheNangHon('self_study', 'tutor') && !dm.quyCheNangHon('tutor', 'tutor') && !dm.quyCheNangHon('tutor', null), 'nặng hơn = Tutor sau Tự học');
  });
}
