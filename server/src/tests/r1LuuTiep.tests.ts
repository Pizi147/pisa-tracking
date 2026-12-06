/** PHÉP KIỂM R1-LUU-TIEP — chọn bài còn thiếu kế tiếp (`baiKeTiep`, `conThieuFt`), ngữ cảnh danh sách 'luot'. Harness do `run.ts` truyền vào. */
import fs from 'node:fs';

type Kit = { check: (n: string, fn: () => void) => void; assert: (c: unknown, m: string) => void };

export async function runR1LuuTiepTests({ check, assert }: Kit) {
  const d = await import('../../../shared/domain/index.ts');
  console.log('\nR1-LUU-TIEP · Lưu · bài tiếp');

  /* Ô giả: khoá × kỹ năng → ô; thiếu = conThieuFt. */
  const o = (x: Partial<Parameters<typeof d.conThieuFt>[0]> = {}) =>
    ({ required: true, canEdit: true, band: null, noShow: null, progress: 'due', ...x });
  const luoi = (m: Record<string, ReturnType<typeof o>>) => (v: { khoa: number; kyNang: string }) => {
    const c = m[`${v.khoa}:${v.kyNang}`];
    return !!c && d.conThieuFt(c);
  };
  const thuTu = [1, 2, 3, 4];
  const L = 'listening', R = 'reading';
  const ke = (m: Record<string, ReturnType<typeof o>>, khoa: number, kyNang: string, toi: string[] = [L, R], tt: number[] = thuTu) =>
    d.baiKeTiep(tt, luoi(m), { khoa, kyNang }, toi);
  const day = (khoa: number[], kn: string, x: Partial<ReturnType<typeof o>> = {}) => Object.fromEntries(khoa.map((k) => [`${k}:${kn}`, o(x)]));

  /* N145 (chủ SP 06/12): kỹ năng kế của CÙNG HV (khoá) trước → HV kế từ kỹ năng đầu; không quay vòng. */
  check('BT-1 · T01: lưu L của A → R của A trước L của B', () => {
    const r = ke({ ...day([1, 2], L), ...day([1, 2], R) }, 1, L);
    assert(r?.khoa === 1 && r.kyNang === R, JSON.stringify(r));
  });
  check('BT-2 · T32: kỹ năng cuối của HV → HV kế, từ kỹ năng đầu', () => {
    const r = ke({ ...day([2, 3], L), ...day([2, 3], R) }, 2, R);
    assert(r?.khoa === 3 && r.kyNang === L, JSON.stringify(r));
  });
  check('BT-3 · F01: hàng 1 còn R, hàng 2 còn L; lưu L hàng 1 → R hàng 1 (không sang L hàng 2)', () => {
    const r = ke({ ...day([1], R), ...day([2], L) }, 1, L);
    assert(r?.khoa === 1 && r.kyNang === R, JSON.stringify(r));
  });
  check('BT-4 · cùng HV còn kỹ năng đứng trước (chưa chấm) → về kỹ năng đó trước khi sang HV kế', () => {
    const r = ke({ ...day([2], L), ...day([3], L) }, 2, R);
    assert(r?.khoa === 2 && r.kyNang === L, JSON.stringify(r));
  });
  check('BT-5 · bỏ môn không học / không quyền / "-" / vắng / huỷ / chưa tới tuần / đã có band', () => {
    const m = {
      ...day([2], L, { required: false }), ...day([3], L, { canEdit: false }), ...day([4], L, { noShow: { state: 'khong-co-bai' } }),
      '5:listening': o({ progress: 'absent' }), '6:listening': o({ progress: 'cancelled' }), '7:listening': o({ progress: 'upcoming' }),
      '8:listening': o({ band: 6 }), '9:listening': o({ progress: 'sat' }),
    };
    const r = ke(m, 1, L, [L], [1, 2, 3, 4, 5, 6, 7, 8, 9]);
    assert(r?.khoa === 9, JSON.stringify(r));
  });
  check('BT-6 · khoá rời dữ liệu (lọc) → bỏ qua, thứ tự ảnh chụp giữ', () => {
    /* ảnh chụp 1..4; dữ liệu mới không còn hàng 3 → bỏ, sang 4 */
    const r = ke(day([1, 2, 4], L), 2, L);
    assert(r?.khoa === 4, JSON.stringify(r));
  });
  check('BT-7 · T02: được chấm W1, không W2 → không mở W2, sang W1 của HV kế', () => {
    const W1 = 'writing1', W2 = 'writing2';
    const m = { ...day([1, 2], W1), ...day([1, 2], W2, { canEdit: false }) };
    const r = ke(m, 1, W1, [W1]);
    assert(r?.khoa === 2 && r.kyNang === W1, JSON.stringify(r));
    const r2 = ke({ ...day([1, 2], W1), ...day([1, 2], W2) }, 1, W1, [L, R, W1, W2]);
    assert(r2?.khoa === 1 && r2.kyNang === W2, 'được chấm cả hai → W2 cùng HV: ' + JSON.stringify(r2));
  });
  check('BT-8 · không quay vòng: hàng phía trước còn thiếu nhưng đã ở hàng cuối → null', () => {
    assert(ke(day([1, 4], L), 4, L) === null, 'không vòng lên hàng 1');
    assert(ke({ ...day([1], L), ...day([3], R) }, 2, L, []) === null, 'kyNangToi rỗng → chỉ cùng kỹ năng, không vòng');
    assert(ke(day([3], L), 2, L, [])?.khoa === 3, 'kyNangToi rỗng → cùng kỹ năng hàng sau');
  });
  check('BT-9 · hết mọi ô → null; không trả lại chính ô đang mở', () => {
    assert(ke({}, 2, L) === null, 'rỗng');
    assert(ke(day([2], L), 2, L) === null, 'chỉ còn chính nó');
  });
  check('BT-13 · lượt khác của cùng HV là khoá khác — không nhảy lượt trước khi hết hàng đang chấm', () => {
    /* khoá 1 = HV A · MT1, khoá 2 = HV B · MT2, khoá 3 = HV A · MT2 (thứ tự hàng lưới) */
    const r = ke({ ...day([1], R), ...day([2, 3], L) }, 1, L);
    assert(r?.khoa === 1 && r.kyNang === R, 'còn R cùng lượt: ' + JSON.stringify(r));
    const r2 = ke(day([2, 3], L), 1, L);
    assert(r2?.khoa === 2, 'hết lượt → hàng kế theo thứ tự, không nhảy sang lượt khác của A: ' + JSON.stringify(r2));
  });
  check('BT-10 · conThieuFt khớp oTrongFt + điều kiện tuần / chờ duyệt dời', () => {
    assert(d.conThieuFt(o()) && d.conThieuFt(o({ progress: 'sat' })), 'due / sat là thiếu');
    for (const p of ['upcoming', 'not_scheduled', 'reschedule_pending', 'absent', 'cancelled', 'scored']) {
      assert(!d.conThieuFt(o({ progress: p })), p);
    }
  });
  check('BT-12 · MT lịch sử (nhập bù, chưa band, sửa được) là còn thiếu — "Lưu · bài tiếp" sang HV kế, không báo hết sớm', () => {
    assert(d.conThieuFt(o({ progress: 'lich_su' })), 'lich_su chưa band phải là thiếu');
    assert(!d.conThieuFt(o({ progress: 'lich_su', band: 6 })), 'lich_su có band thì xong');
    const r = ke(day([1, 2, 3], L, { progress: 'lich_su' }), 1, L);
    assert(r?.khoa === 2, JSON.stringify(r));
  });
  check('BT-11 · docNguCanhDs nhận loại "luot"', () => {
    const ds = d.docNguCanhDs({ loai: 'luot', ids: [5, 6], nhan: 'MB FT 101' }, 'luot', 6);
    assert(ds?.loai === 'luot' && ds.ids.join() === '5,6', JSON.stringify(ds));
    assert(d.docNguCanhDs({ loai: 'luot', ids: [5, 6], nhan: 'x' }, 'hoc-vien', 6) === null, 'khác loại → null');
  });
  check('HOP · nút tiếp mặc định "Lưu · bài tiếp ›"; "Lưu · HV tiếp ›" chỉ ở trang một HV (tiepEm)', () => {
    const src = fs.readFileSync('web/src/modules/fasttrack/HopNhapDiemHop.tsx', 'utf8');
    const em = src.split("t('Lưu · HV tiếp ›')").length - 1;
    assert(em === src.split("tiepEm ? t('Lưu · HV tiếp ›')").length - 1, 'còn "Lưu · HV tiếp ›" ngoài nhánh tiepEm');
    assert(src.includes("t('Lưu · bài tiếp ›')"), 'thiếu "Lưu · bài tiếp ›"');
  });
}
