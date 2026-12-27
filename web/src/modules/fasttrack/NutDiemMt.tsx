/**
 * N120 (chủ SP 02/12): Ô ĐIỂM MT ở nơi KHÔNG có lưới chấm (hồ sơ HV, hồ sơ lớp, Phân tích, Tổng quan, Công việc…) — bấm mở CÙNG hộp chấm
 * (`HopNhapDiem`): có quyền thì sửa như ở lưới, không thì chỉ xem + Dịch nhận xét. Giữ dáng chữ của nơi gọi (không viền nút).
 * Compute: chỉ khi bấm mới tải lượt (`GET /attempts/:id`, một lời gọi); không gọi API cho từng ô. Lưu xong tải lại lượt + báo nơi gọi (`onDaLuu`).
 */
import { useEffect, useState, type ReactNode } from 'react';
import { useApi } from '../../lib/useApi.ts';
import { useToast } from '../../ui/Toast.tsx';
import { OChuaCham } from '../../ui/Nhan.tsx';
import { t } from '@shared/i18n/index.ts';
import { HopNhapDiem, nguCanhChiTiet, XEM_O } from './HopNhapDiem.tsx';
import { useSaveScore, type Cell } from './ScoreEntry.tsx';

export function NutDiemMt({ attemptId, skill, nhan, onDaLuu, onDiem, children }: {
  attemptId: number;
  /** Ô của `assessment_scores` (listening · reading · writing1 · writing2 · speaking). */
  skill: string;
  /** Tên đọc màn hình (vd "Listening · MT2: 6.5"). */
  nhan?: string;
  onDaLuu?: () => void;
  /** 41a: ô đọc được sau mỗi lần tải lượt — danh sách "Bài quá 30 ngày" ghi điểm vừa chấm lên dòng. */
  onDiem?: (cell: Cell) => void;
  children: ReactNode;
}) {
  const [mo, setMo] = useState(false);
  const [neo, setNeo] = useState<HTMLButtonElement | null>(null);
  return (
    <>
      <button ref={setNeo} type="button" aria-haspopup="dialog" aria-expanded={mo} aria-label={nhan} className={XEM_O}
        onClick={(e) => { e.stopPropagation(); setMo(!mo); }}>{children}</button>
      {mo && neo && <HopTuLuot attemptId={attemptId} skill={skill} neo={neo} onDong={() => setMo(false)} onDaLuu={onDaLuu} onDiem={onDiem} />}
    </>
  );
}

/** N484: ô "chưa chấm" ở nơi không có lưới — bấm mở cùng hộp chấm, chấm bù ngay tại đó. */
export const OChuaChamMt = ({ attemptId, skill, nhan, onDaLuu }: { attemptId: number; skill: string; nhan: string; onDaLuu?: () => void }) => (
  <NutDiemMt attemptId={attemptId} skill={skill} nhan={`${nhan}: ${t('chưa chấm')}`} onDaLuu={onDaLuu}><OChuaCham /></NutDiemMt>
);

/** Tải lượt rồi mở hộp — chỉ gắn khi đang mở (hook lưu không chạy cho mọi ô của bảng). */
function HopTuLuot({ attemptId, skill, neo, onDong, onDaLuu, onDiem }: { attemptId: number; skill: string; neo: HTMLElement; onDong: () => void; onDaLuu?: () => void; onDiem?: (cell: Cell) => void }) {
  const toast = useToast();
  const { data, error, reload } = useApi<any>(`/attempts/${attemptId}`, [attemptId]);
  const { save } = useSaveScore(attemptId, () => { reload(); onDaLuu?.(); }, data?.student?.name);
  useEffect(() => { if (error && !data) {   /* N484: GV cũ chấm bù xong là hết quyền — tải lại lỗi thì giữ điểm vừa lưu, không báo lỗi */ toast.push('error', error.message); onDong(); } }, [error]);   // eslint-disable-line react-hooks/exhaustive-deps
  const cells: Cell[] = data?.cells ?? [];
  const cell = cells.find((c) => c.skill === skill);
  useEffect(() => { if (cell) onDiem?.(cell); }, [cell?.band, cell?.rawScore]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (!data || !cell) return null;
  const kia = skill === 'writing1' ? 'writing2' : skill === 'writing2' ? 'writing1' : null;
  /* PR-43: cú bấm trong hộp (kể cả qua portal) không nổi lên hàng bảng có lệnh mở lượt — hộp mở tại chỗ, lưu / Hoàn tác / lỗi lưu ở lại hồ sơ (K4, K5). */
  return (
    <span className="contents" onClick={(e) => e.stopPropagation()}>
      <HopNhapDiem cell={cell} anchor={neo} onDong={onDong} onSave={(p, x) => save(skill, p, x)}
        ctx={{ ...nguCanhChiTiet(data), bandTaskKia: kia ? cells.find((c) => c.skill === kia)?.band ?? null : undefined }} />
    </span>
  );
}
