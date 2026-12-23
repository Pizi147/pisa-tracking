/**
 * PHÉP KIỂM N373 phần 5 — bảng Hành trình của Hồ sơ HV xếp Case, Ý thức vào từng Mock Test (`shared/domain/catLoTrinh.ts`). Không mở database.
 */
import fs from 'node:fs';
import path from 'node:path';
import type { YThucTestKit } from './yThuc.tests.ts';
import { boCaseLoTrinhKhac, catLoTrinh, tuanLoTrinh } from '../../../shared/domain/index.ts';

export async function runHoSoCatLoTrinhTests(t: YThucTestKit) {
  const bang = (ten: string, co: unknown, phai: unknown) => t.check(`N373 Hành trình · ${ten}`, () => t.assert(JSON.stringify(co) === JSON.stringify(phai), `${JSON.stringify(co)} ≠ ${JSON.stringify(phai)}`));

  const moc = [{ khoa: 'mt3', iso: '2026-10-12', attemptNo: 3, kind: 'mock' }, { khoa: 'vao', iso: '' }, { khoa: 'mt1', iso: '2026-08-10', attemptNo: 1, kind: 'mock' }, { khoa: 'mt2', iso: '2026-09-14', attemptNo: 2, kind: 'mock' }];
  const luot = (n: number, week: string) => ({ attemptNo: n, week, attemptKind: 'mock' });
  const ca = (id: number, openedOn: string | null, attempts: ReturnType<typeof luot>[] = [], them: object = {}) => ({ id, openedOn, status: 'active', attempts, ...them });
  const vp = (id: number, occurredOn: string, cycleId = 7) => ({ id, occurredOn, cycleId });
  const xl = (id: number, ngay: string, viPhamIds: number[], status = 'done') => ({ id, ngay, viPhamIds, status });
  const xep = (cases: ReturnType<typeof ca>[], viPham: ReturnType<typeof vp>[] = [], xuLy: ReturnType<typeof xl>[] = [], m = moc) => {
    const o = catLoTrinh({ cycleId: 7, moc: m, cases, viPham, xuLy });
    return { cua: (id: number) => [...o].find(([, x]) => x.cases.some((c) => c.id === id))?.[0] ?? null, yt: (k: string) => (o.get(k)?.yThuc ?? []).map((d) => `${d.xuLy ? `xl${d.xuLy.id}` : 'vp'}:${d.viPham.map((v) => v.id).join(',')}`).join(' ') };
  };

  /* Case mở từ MT1 rồi đi tiếp qua MT2, MT3: đứng ở MT1. */
  bang('Case có lượt đứng ở Mock Test làm mở Case, không theo lượt mới nhất', xep([ca(1, '2026-08-20', [luot(3, '2026-10-12'), luot(1, '2026-08-10'), luot(2, '2026-09-14')])]).cua(1), 'mt1');
  bang('Case ghi ngày mở sớm hơn lượt của nó vẫn vào lượt đầu tiên', xep([ca(1, '2026-09-01', [luot(2, '2026-09-14')])]).cua(1), 'mt2');
  bang('Case tạo tay vào Mock Test gần nhất trước ngày mở', xep([ca(1, '2026-10-01')]).cua(1), 'mt2');
  bang('Case tạo tay đúng ngày Mock Test thì vào Mock Test đó', xep([ca(1, '2026-10-12')]).cua(1), 'mt3');
  bang('Case tạo tay trước mọi Mock Test: Đầu vào', xep([ca(1, '2026-07-01')]).cua(1), 'vao');
  bang('Lộ trình chưa có Mock Test: Case vào Đầu vào', xep([ca(1, '2026-10-01')], [], [], [{ khoa: 'vao', iso: '' }] as typeof moc).cua(1), 'vao');
  bang('Case có lượt không còn trong bảng (đã huỷ): theo ngày mở', xep([ca(1, '2026-10-01', [luot(9, '2026-09-28')])]).cua(1), 'mt2');
  bang('Case của lộ trình khác, Case đã huỷ không vào bảng', [xep([ca(1, '2026-10-01', [], { carriedOver: true })]).cua(1), xep([ca(1, '2026-10-01', [], { status: 'cancelled' })]).cua(1)], [null, null]);

  /* Lộ trình Beginner đã xong, HV đang học Fast Track: Case Fast Track còn mở không vào bảng kỹ năng của Beginner. */
  const hang = (category: string, ...c: [number, boolean][]) => ({ category, cases: c.map(([id, carriedOver]) => ({ id, carriedOver })) });
  bang('Xem lộ trình cũ: chỉ Case của nó; hàng chỉ có vì Case lộ trình khác thì bỏ, hàng chuẩn thì giữ',
    boCaseLoTrinhKhac([hang('listening', [1, true], [2, false]), hang('reading', [3, true]), hang('writing2', [4, true]), hang('speaking')], ['listening', 'reading', 'writing', 'speaking']).map((r) => [r.category, r.cases.map((c) => c.id)]),
    [['listening', [2]], ['reading', []], ['speaking', []]]);

  const y = xep([], [vp(1, '2026-08-15'), vp(2, '2026-08-20'), vp(3, '2026-09-20'), vp(4, '2026-09-20', 6), vp(5, '2026-07-01')], [xl(11, '2026-09-02', [1, 2]), xl(12, '2026-09-25', [4]), xl(13, '2026-09-26', [3], 'thu_hoi')]);
  bang('Lần xử lý gom các vi phạm của nó, xếp vào khoảng Mock Test đang tính', y.yt('mt1'), 'xl11:1,2');
  bang('Vi phạm, lần xử lý của lộ trình khác không lọt; lần đã thu hồi thì vi phạm đứng riêng', y.yt('mt2'), 'vp:3');
  bang('Vi phạm trước Mock Test đầu: Đầu vào', y.yt('vao'), 'vp:5');

  /* Hai lộ trình nối nhau: LT1 xong thứ Bảy 05/12, LT2 bắt đầu cùng ngày → tuần 30/11 chỉ của LT1. */
  const lt = [{ id: 1, startedAt: '2026-08-05', endedAt: '2026-12-05' }, { id: 2, startedAt: '2026-12-05', endedAt: null }], nay = '2026-12-23';
  bang('Hai lộ trình nối sát ngày không đếm trùng tuần', [tuanLoTrinh(lt[0], lt, nay), tuanLoTrinh(lt[1], lt, nay)], [{ tu: '2026-08-03', den: '2026-11-30' }, { tu: '2026-12-07', den: '2026-12-21' }]);
  const lt2 = [{ id: 1, startedAt: '2026-08-03', endedAt: '2026-11-30' }, { id: 2, startedAt: '2026-11-30', endedAt: null }];
  bang('Lộ trình sau bắt đầu đúng thứ Hai: tuần đó của lộ trình sau', [tuanLoTrinh(lt2[0], lt2, nay).den, tuanLoTrinh(lt2[1], lt2, nay).tu], ['2026-11-23', '2026-11-30']);
  const lt3 = [{ id: 1, startedAt: '2026-08-05', endedAt: '2026-10-02' }, { id: 2, startedAt: '2026-11-04', endedAt: null }];
  bang('Hai lộ trình cách nhau: giữ nguyên tuần đầu của lộ trình sau', tuanLoTrinh(lt3[1], lt3, nay).tu, '2026-11-02');
  bang('Lộ trình chưa kết thúc lấy tới tuần này', tuanLoTrinh(lt3[1], lt3, nay).den, '2026-12-21');

  /* N383 (chủ SP 23/12): hồ sơ HV chỉ ghi tuần thi thật; tuần gốc còn ở hai nơi xếp lịch. */
  const REPO = path.resolve(process.cwd());
  const web = (f: string) => fs.readFileSync(path.join(REPO, 'web/src/modules', f), 'utf8');
  t.check('N383 · hồ sơ HV không ghi tuần gốc của Mock Test; Kế hoạch Test, bảng Lịch MT vẫn có', () => {
    const hoSo = ['students/StudentDetailPage.tsx', ...fs.readdirSync(path.join(REPO, 'web/src/modules/students/hoSo')).map((x) => `students/hoSo/${x}`)];
    const con = hoSo.filter((x) => /TuanGoc|tuanGocLich|tuanGocBu|\.goc\b/.test(web(x)));
    t.assert(!con.length, `còn tuần gốc: ${con.join(', ')}`);
    for (const x of ['students/HangLichMt.tsx', 'test/keHoach/NganXepLichMt.tsx']) t.assert(/goc: \w+\?\.goc \?\? null/.test(web(x)), `${x} mất tuần gốc`);
  });
}
