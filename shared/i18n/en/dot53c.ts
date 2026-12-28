/** Đợt 53c. */
import type { Dich } from '../en.ts';

export const EN_DOT53C = {
  'Đã khôi phục kết quả · Case đã có thay đổi nên vẫn mở': 'Result restored · the Case has changed, so it stays open',
  /* Khối "Khi chuyển, web sẽ" (`dongKhiChuyen`), một HV và nhiều HV. */
  'Đóng lộ trình {ct}, mở lộ trình FT {lt}': 'Close the {ct} route, open an FT {lt} route',
  'Đóng lộ trình lớp thường, mở lộ trình FT {lt}': 'Close the regular-class route, open an FT {lt} route',
  'Đóng lộ trình FT {lt}': 'Close the FT {lt} route',
  'Đóng lộ trình cũ và mở lộ trình mới theo lớp chuyển đến': 'Close the old route and open a new one for the new class',
  'Giữ lộ trình FT {lt}': 'Keep the FT {lt} route',
  'Giữ khoá {ct}': 'Keep the {ct} course',
  'Giữ khoá lớp thường': 'Keep the regular-class course',
  'MT0 làm đầu vào': 'MT0 becomes the entry score',
  'MT0 làm đầu vào, tự xếp {tuan}': 'MT0 becomes the entry score, scheduled for {tuan}',
  'MT0 làm đầu vào, đang ở {tuan}': 'MT0 becomes the entry score, now in {tuan}',
  'MT0 → “MT0 · không dùng”': 'MT0 → “MT0 · not used”',
  'Target {so} (GVCN ghi)': 'Target {so} (set by the core teacher)',
  'Target {so} (đã quyết)': 'Target {so} (already decided)',
  'Target {so} (khoá)': 'Target {so} (from the course)',
  'KCK (đã quyết)': 'KCK (already decided)',
  'KCK (khoá)': 'KCK (from the course)',
  'Huỷ {n} bài Mock chưa có điểm ({ds})': (b) => `Cancel ${b.n} Mock ${Number(b.n) === 1 ? 'test' : 'tests'} without scores (${b.ds})`,
  'Giữ điểm đã có ({ds})': 'Keep existing scores ({ds})',
  'MT chưa làm bài chuyển sang lớp mới': 'Upcoming MTs move to the new class',
  'Bài chưa làm chuyển sang lớp mới': 'Upcoming tests move to the new class',
  'Bài chưa làm ở lại lớp cũ': 'Upcoming tests stay with the old class',
  '{n} Case đang mở: tự đóng “Lên FT”': (b) => `${b.n} open ${Number(b.n) === 1 ? 'Case closes' : 'Cases close'} automatically as “Moved to FT”`,
  '{n} Case FT: GV cũ làm nốt kỳ cuối rồi tự đóng': (b) => `${b.n} FT ${Number(b.n) === 1 ? 'Case' : 'Cases'}: the previous teacher finishes the last cycle, then it closes`,
  'Thường → FT: {viec}': 'Regular → FT: {viec}',
  'FT → Thường: {viec}': 'FT → Regular: {viec}',
  'Thường → Thường: {viec}': 'Regular → Regular: {viec}',
} satisfies Record<string, Dich>;
