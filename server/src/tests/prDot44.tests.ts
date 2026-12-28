/**
 * PHÉP KIỂM ĐỢT 44 (A6, N478 câu 19; `docs/superpowers/specs/2026-12-26-sau-v75/44-mt-4-1.md`): MT thêm (MT4.1) của HV Fast Track. Phần máy chủ dựng trong giao dịch
 * rồi cuộn lại (`thu`).
 */
export async function runPrDot44Tests(t: any) {
  const { assert } = t;
  console.log('\nĐợt 44 · MT thêm (MT4.1)');
  const d: any = await import('../../../shared/domain/index.ts');
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const check = t.check as (ten: string, fn: () => void) => void;

  // ---------------------------------------------------------------- Việc 1
  check('44-1 · số MT thêm: 4.1, 4.2, dùng lại số đã huỷ, chưa thi thì 0.1; MT kế vẫn là số nguyên; mã lượt mt:4.1', () => {
    const L = (attempt_no: number, o: object = {}) => ({ attempt_no, status: 'done', coDiem: true, ...o });
    const bon = [1, 2, 3, 4].map((n) => L(n));
    bang([d.soMtThem(bon), d.soMtThem([...bon, L(4.1)]), d.soMtThem([...bon, L(4.1, { status: 'cancelled', coDiem: false })])], [4.1, 4.2, 4.1], 'đã thi MT4');
    bang(d.soMtThem([...bon, L(4.1, { status: 'cancelled', coDiem: true })]), 4.2, 'số huỷ còn điểm không dùng lại');
    bang([d.soMtThem([]), d.soMtThem([L(1, { status: 'planned', coDiem: false })])], [0.1, 0.1], 'chưa thi MT nào');
    bang(d.soMtThem([L(1), L(2, { status: 'planned', coDiem: false, daThi: true }), L(3, { status: 'planned', coDiem: false })]), 2.1, 'MT2 đã làm bài, chưa chấm');
    bang(d.soMtThem([L(2, { status: 'cancelled' }), L(1)]), 1.1, 'MT đã huỷ không là gốc');
    bang(d.soMtThem([L(1), ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => L(Number(`1.${k}`)))]), null, 'hết 9 số');
    bang([d.soMtKeTiep([1, 2, 3, 4, 4.1].map((n) => L(n))), d.soMtKeTiep([L(0.1)])], [5, 1], 'MT kế');
    for (const m of ['mt:4.1', 'mt:0.1', 'mt:12.9']) bang(d.vietMaLuot(d.docMaLuot(m)), m, m);
    bang([d.docMaLuot('mt:4.1'), d.nhanMaLuot(d.docMaLuot('mt:4.1'))], [{ loai: 'mt', so: 4.1 }, 'MT4.1'], 'mã MT4.1');
    bang(['mt:4.0', 'mt:4.10', 'cp:2.1', 'mt:04.1', 'mt:4.'].map((m) => d.docMaLuot(m)), [null, null, null, null, null], 'mã sai');
    bang([d.laMtThem({ kind: 'mtp' }), d.laMtThem({ kind: 'mock' }), d.khongKyVong({ kind: 'mtp' }), d.khongKyVong({ kind: 'mt0' }), d.khongKyVong({ kind: 'mock' }), d.laMt0({ kind: 'mtp' })], [true, false, true, true, false, false], 'loại');
  });
}
