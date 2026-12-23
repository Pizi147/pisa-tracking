import { useState } from 'react';
import { Link } from 'react-router-dom';
import { KhungPanel } from '../../ui/KhungPanel.tsx';
import { dauViec } from '../../ui/KhuonViec.tsx';
import { DiemTheoLop } from './DiemTheoLop.tsx';
import { LuoiTrongPanel } from '../../ui/LuoiTrongPanel.tsx';
import { KhoiPtHan } from '../../ui/KhoiPtHan.tsx';
import { DongTheoDoi, OChu } from '../congViec/KhoiGiaoViec.tsx';
import { OPtGhiDe } from '../congViec/OPtGhiDe.tsx';
import { useKhoiKhoa } from '../congViec/theoDoiViec.tsx';
import { TRAN_CHU_DAI, quyCheNhapDiem } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';

/**
 * Đợt 7 · Việc 1 (PTA 22/12): Nhập MT cũ — bấm dòng ở Công việc vào THẲNG trang này (không thêm lượt bấm, K3); Phụ trách (giao bất kì ai) · Theo dõi · Hạn
 * ở đầu trang, cùng khối với Theo dõi Nhập điểm (`KhoiPtHan`). Một request (`GET /giao-viec-khoa/mt_cu`). Không quyền / việc đã xong → không vẽ.
 */
function KhoiMtCu({ classId }: { classId: number }) {
  const khoa = `lich-su:${classId}`;
  const { gv, thaoTac, loi, xong } = useKhoiKhoa({ loai: 'mt_cu', khoa, tieuDe: '', pt: null, han: null, tt: true });
  const g = gv.g;
  if (loi || xong || !g) return null;
  const ten = g.phuTrach[0]?.ten ?? '';
  const moTa = g.moTa?.noiDung ?? null;
  return (
    <div className="grid gap-3 pt-4">
      <KhoiPtHan han={g.han} loaiHan="viec-van-hanh" ptId={g.phuTrach[0]?.anhId ?? g.phuTrach[0]?.id}
        pt={g.coTheDoiNguoi ? <OPtGhiDe it={{ doiNguoi: { loai: 'mt_cu', khoa }, ownerId: g.phuTrach[0]?.anhId ?? g.phuTrach[0]?.id ?? null }} ten={ten} onDoi={() => gv.reload()} /> : ten}
        theoDoi={<DongTheoDoi gon ds={[g]} dat={() => {}} reload={gv.reload} thaoTac={thaoTac} />} />
      {/* Đợt 8 · Việc 3: Mô tả người giao ghi — người được giao đọc ngay trên trang Nhập điểm; người sửa được thấy ô trống để gõ (như khuôn panel). */}
      {(moTa || g.coTheSuaMoTa) && <OChu nhan={t('Mô tả')} chu={moTa} suaDuoc={g.coTheSuaMoTa} tran={TRAN_CHU_DAI} placeholder={t('Cần làm gì, lưu ý gì')}
        onLuu={(nd) => thaoTac.suaChu!(g, 'mo_ta', nd, moTa ?? '').then(() => {})} onTaiLai={gv.reload} />}
    </div>
  );
}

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
      {loc === 'cu' && <KhoiMtCu classId={classId} />}
      {/* Đợt 8 · 2b (K9): lưới trong panel như Nhập điểm tuần — cột ô 80, cột tên lấy phần còn lại, không tràn phải ở 1440 / 1280. */}
      <LuoiTrongPanel className="luoi-trong-panel pt-3">
        <DiemTheoLop classId={classId} gon chonMon luotBanDau={luot ?? undefined} locBanDau={loc} onMaLop={setMaTai} />
      </LuoiTrongPanel>
    </KhungPanel>
  );
}
