/** Đợt 65c (N557): Checkpoint do Head xếp, công tắc "Tự xếp Checkpoint" theo lớp. */
import type { Dich } from '../en.ts';

const hv = (n: unknown) => `${n} ${n === 1 ? 'student' : 'students'}`;
export const EN_DOT65C = {
  'Tự xếp Checkpoint': 'Auto-schedule Checkpoints',
  'Tự xếp Checkpoint của lớp': 'Auto-schedule class Checkpoints',
  'Đã bật Tự xếp Checkpoint': 'Auto-schedule Checkpoints on',
  'Đã bật Tự xếp Checkpoint, xếp {n} HV': (b) => `Auto-schedule Checkpoints on, ${hv(b.n)} scheduled`,
  'Đã tắt Tự xếp Checkpoint': 'Auto-schedule Checkpoints off',
  '{n} HV chưa có Checkpoint': (b) => `${hv(b.n)} without a Checkpoint`,
  'Chưa xếp Checkpoint': 'No Checkpoint scheduled',
  'Xếp Checkpoint ở Kế hoạch Test.': 'Schedule Checkpoints in Test plan.',
  'Head chưa xếp Checkpoint.': 'The Head has not scheduled a Checkpoint yet.',
  'Lớp này không có Checkpoint.': 'This class has no Checkpoints.',
  '{ten} cách {n} tuần': '{ten}, {n} weeks apart',
  'Liên tục · {ten} cách {n} tuần': 'Ongoing · {ten}, {n} weeks apart',
} satisfies Record<string, Dich>;
