import { useState } from 'react';
import { Link } from 'react-router-dom';
import { KhungPanel } from '../../ui/KhungPanel.tsx';
import { dauViec } from '../../ui/KhuonViec.tsx';
import { DiemTheoLop } from './DiemTheoLop.tsx';
import { LuoiTrongPanel } from '../../ui/LuoiTrongPanel.tsx';
import { quyCheNhapDiem } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';

/**
 * NHẬP ĐIỂM MỘT LỚP TẠI CHỖ (OV-15b mục 5, C16; mockup 2 khung 4) — thay tab Test › Điểm theo lớp. Mở từ ⋯ hàng lớp (Học viên & Lớp),
 * nút Nhập điểm của hồ sơ lớp, NHẸ HƠN: panel bảng ~75 % (v23 C1), và link cũ `/test/diem-lop?lop=`. Chọn lượt / môn trong panel (`DiemTheoLop chonMon`); cùng lưới, cùng luật lưu.
 */
export function PanelNhapDiemLop({ classId, classCode, luot, loc, onDong, quayLai }: {
  classId: number; classCode?: string | null; luot?: string | null; onDong: () => void;
  /** Link `?trong=` / `?trong=cu`: bật sẵn "Chỉ ô còn trống" (+ chỉ hàng MT cũ). */
  loc?: 'trong' | 'cu';
  /** Mở thay panel việc (Công việc) — "‹ Việc" về lại việc. */
  quayLai?: { nhan: string; onClick: () => void };
}) {
  /* B-2: link cũ không mang mã lớp → lấy từ bảng điểm đã tải (cùng dữ liệu, không thêm request). */
  const [maTai, setMaTai] = useState<string | null>(null);
  const ma = classCode || maTai;
  const dau = dauViec({
    ngCanh: (
      <Link className="link" to={`/hoc-vien/lop/${classId}`}>
        {t('Hồ sơ lớp')}
      </Link>
    ),
  });
  return (
    <KhungPanel hd="nhap-diem" tieuDe={ma ? (loc === 'cu' ? t('Nhập điểm MT cũ · {lop}', { lop: ma }) : t('Nhập điểm · {lop}', { lop: ma })) : t('Nhập điểm')} dau={dau} rong="bang" quayLai={quayLai} onDong={onDong}
      /* GD-4b Q58: link `?trong=cu` (nhập MT cũ). Lượt / vai nằm trong `DiemTheoLop` — câu theo lượt (Q1, Q82) không vẽ ở đây. */
      quyChe={loc === 'cu' ? quyCheNhapDiem({ thuong: false, mtCu: true }) : null}>
      {/* Đợt 8 · 2b (K9): lưới trong panel như Nhập điểm tuần — cột ô 80, cột tên lấy phần còn lại, không tràn phải ở 1440 / 1280. */}
      <LuoiTrongPanel className="luoi-trong-panel pt-3">
        <DiemTheoLop classId={classId} gon chonMon luotBanDau={luot ?? undefined} locBanDau={loc} onMaLop={setMaTai} />
      </LuoiTrongPanel>
    </KhungPanel>
  );
}
