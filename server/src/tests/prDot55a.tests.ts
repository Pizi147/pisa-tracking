/**
 * Đợt 55a (N522 ②, ⑤, ⑪, chủ SP 27/12): HV hết SOS rồi SOS lại ghi "Tái diễn SOS" · người kiêm Head và CX thấy việc học thuật ở Công việc › Tất cả ·
 * chấm bù Final khi HV đã học tiếp chỉ ghi điểm. Mọi ca ghi chạy trong giao dịch cuộn lại.
 */
import { readFileSync } from 'node:fs';

export async function runPrDot55aTests(t: { check: any; assert: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string; classId: (c: string) => number }) {
  const { check, assert } = t;
  console.log('\nĐợt 55a · N522: Tái diễn SOS, kiêm Head và CX, chấm bù Final');
  const d: any = await import('../../../shared/domain/index.ts');
  const i18n: any = await import('../../../shared/i18n/index.ts');
  const doc = (x: string) => readFileSync(x, 'utf8');
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);

  // ------------------------------------------------------------------ Việc 1: Tái diễn SOS
  const mt = (id: number, sosLevel: number | null, them = {}) => ({ id, kind: 'mock', status: 'done', sosLevel, truot: ['listening', 'reading'], ...them });
  /** Cột "So với đợt trước" của từng đợt, cũ trước. */
  const cot = (...tl: any[]) => { const ds = d.dotSosCua(tl); return ds.map((x: any, i: number) => d.soDotSos(ds[i - 1] ?? null, x).loai); };
  check('Đ55a-1a · SOS, rồi một MT đủ điểm không SOS, rồi SOS lại → Tái diễn SOS, không so với đợt cũ; đợt kế tiếp lại so như thường', () => {
    bang(cot(mt(1, 2), mt(2, 0), mt(3, 1)), ['dau', 'tai-dien'], 'SOS2, không, SOS1');
    bang(cot(mt(1, 1), mt(2, 0), mt(3, 3, { thieu: ['speaking'], tam: true })), ['dau', 'tai-dien'], 'SOS lại khi MT mới còn thiếu điểm');
    bang(cot(mt(1, 2), mt(2, 0), mt(3, 1), mt(4, 2)), ['dau', 'tai-dien', 'nang-hon'], 'đợt sau tái diễn');
    const ds = d.dotSosCua([mt(1, 2), mt(2, 0), mt(3, 1)]);
    bang(d.soDotSos(ds[0], ds[1]), { loai: 'tai-dien', phu: null }, 'không kèm số so sánh');
  });
  check('Đ55a-1b · MT còn thiếu điểm, MT huỷ, Đầu vào, MT chưa kết luận không tính là đã hết SOS → so như trước', () => {
    for (const [ten, giua] of [['còn thiếu điểm', mt(2, 0, { thieu: ['speaking'] })], ['kết quả tạm', mt(2, 0, { tam: true })], ['đã huỷ', mt(2, 0, { status: 'cancelled' })], ['Đầu vào', mt(2, 0, { kind: 'mt0' })], ['chưa kết luận', mt(2, null)]] as const)
      bang(cot(mt(1, 2), giua, mt(3, 1)), ['dau', 'tien-bo'], ten);
    bang(cot(mt(1, 2), mt(3, 1)), ['dau', 'tien-bo'], 'liền nhau');
    bang(cot(mt(1, 0), mt(2, 1)), ['dau'], 'chưa từng SOS');
  });
  check('Đ55a-1c · nhãn dùng chung có bản tiếng Anh; máy chủ gửi cờ kết quả tạm của từng MT; bảng SOS đọc qua hàm chung', () => {
    assert(d.NHAN_SO_SOS['tai-dien'] === 'Tái diễn SOS', d.NHAN_SO_SOS['tai-dien']);
    assert(i18n.EN?.['Tái diễn SOS'] ?? /'Tái diễn SOS':/.test(doc('shared/i18n/en/dot55a.ts')), 'thiếu bản Anh');
    assert(/result\.provisional \? \{ tam: true/.test(doc('server/src/classes/classes.ts')), 'roster chưa gửi `tam`');
    assert(/\.sos-vach\.tai-dien/.test(doc('web/src/index.css')), 'vạch đợt cũ chưa có màu');
  });
}
