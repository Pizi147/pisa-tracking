/** N426: nhóm cột "So với MT trước", panel của nó và ô "Xem theo" ở Phân tích › SOS. */
import type { Dich } from '../en.ts';

export const EN_SO_TRUOC = {
  'So với MT trước': 'vs previous MT',
  'Kém đi': 'Worse',
  'So mức SOS với MT đã chấm liền trước của chính HV trong cùng lộ trình, kể cả khi MT đó ở ngoài khoảng đang xem hoặc ở lớp khác. Mức nhẹ đi là Tiến bộ, bằng là Giữ nguyên (gồm Đạt → Đạt), nặng hơn là Kém đi. Một trong hai MT thiếu điểm thì không so, nên ba cột cộng lại ít hơn Lượt MT.':
    'Compares the SOS level with the same student’s previous marked MT in the same course, even if that MT is outside the period shown or in another class. A lighter level is Progress, an equal one is Keep (Pass → Pass included), a heavier one is Worse. If either MT is missing scores there is no comparison, so the three columns add up to less than the MT column.',
  'MT1, chưa có MT trước': 'MT1, no previous MT',
  'Xem theo': 'View by',
  'Hết SOS': 'No longer SOS',
  'Nhẹ hơn': 'Lighter',
  'Vẫn SOS, tăng điểm': 'Still SOS, score up',
  'Vẫn SOS, chưa tăng': 'Still SOS, score not up',
  'Vẫn đạt': 'Still pass',
  'Nặng hơn': 'Heavier',
  'Mới SOS': 'New SOS',
} satisfies Record<string, Dich>;
