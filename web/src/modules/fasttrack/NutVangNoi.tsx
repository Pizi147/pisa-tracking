/**
 * NÚT GHI VẮNG NGAY DƯỚI Ô ĐIỂM (Đợt 26, N410, mockup `thiet-ke/v65/ghi-vang.html`): "Vắng → W4 SEP" · "Vắng → huỷ bài" — nói trước kết quả.
 * Bấm = đúng lệnh gõ "-". Giữ con trỏ ở ô (`onMouseDown` chặn mặc định) nên không kích lưu-khi-rời-ô; ngoài thứ tự Tab (bàn phím đã có "-").
 */
import { chuNutVang, type VangRa } from '@shared/domain/index.ts';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';

export function NutVangNoi({ vangRa, onBam }: { vangRa: VangRa; onBam: () => void }) {
  const { homNay } = useNgayNghiepVu();
  return (
    <button type="button" tabIndex={-1} className={`nut-vang nut-vang-noi ${vangRa.kq === 'doi' ? '' : 'nut-vang-huy'}`}
      onMouseDown={(e) => e.preventDefault()} onClick={onBam}>{chuNutVang(vangRa, homNay)}</button>
  );
}
