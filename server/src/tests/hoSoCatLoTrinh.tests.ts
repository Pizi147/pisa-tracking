/**
 * PHÉP KIỂM N373 — Case, tuần thuộc lộ trình nào ở Hồ sơ HV (`shared/domain/catLoTrinh.ts`). Không mở database.
 */
import fs from 'node:fs';
import path from 'node:path';
import type { YThucTestKit } from './yThuc.tests.ts';
import { boCaseLoTrinhKhac, luotMoCase, tuanLoTrinh } from '../../../shared/domain/index.ts';

export async function runHoSoCatLoTrinhTests(t: YThucTestKit) {
  const bang = (ten: string, co: unknown, phai: unknown) => t.check(`N373 Lộ trình · ${ten}`, () => t.assert(JSON.stringify(co) === JSON.stringify(phai), `${JSON.stringify(co)} ≠ ${JSON.stringify(phai)}`));

  const luot = (n: number, week: string) => ({ attemptNo: n, week, attemptKind: 'mock' });
  const mo = (openedOn: string | null, ...attempts: ReturnType<typeof luot>[]) => luotMoCase({ openedOn, attempts })?.attemptNo ?? null;
  bang('Case có nhiều lượt: lượt làm mở Case, không phải lượt mới nhất', mo('2026-08-20', luot(3, '2026-10-12'), luot(1, '2026-08-10'), luot(2, '2026-09-14')), 1);
  bang('Case ghi ngày mở sớm hơn mọi lượt: lượt đầu tiên', mo('2026-09-01', luot(3, '2026-10-12'), luot(2, '2026-09-14')), 2);
  bang('Case tạo tay không có lượt', mo('2026-10-01'), null);

  /* Lộ trình Beginner đã xong, HV đang học Fast Track: Case Fast Track còn mở không vào bảng kỹ năng của Beginner. */
  const hang = (category: string, ...c: [number, boolean][]) => ({ category, cases: c.map(([id, carriedOver]) => ({ id, carriedOver })) });
  bang('Xem lộ trình cũ: chỉ Case của nó; hàng chỉ có vì Case lộ trình khác thì bỏ, hàng chuẩn thì giữ',
    boCaseLoTrinhKhac([hang('listening', [1, true], [2, false]), hang('reading', [3, true]), hang('writing2', [4, true]), hang('speaking')], ['listening', 'reading', 'writing', 'speaking']).map((r) => [r.category, r.cases.map((c) => c.id)]),
    [['listening', [2]], ['reading', []], ['speaking', []]]);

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
