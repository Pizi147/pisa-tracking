/**
 * NÚT GHI VẮNG NGAY DƯỚI Ô ĐIỂM (Đợt 26, N410, mockup `thiet-ke/v65/ghi-vang.html`): "Vắng → W4 SEP" · "Vắng → huỷ bài" — nói trước kết quả.
 * Bấm = đúng lệnh gõ "-". Giữ con trỏ ở ô (`onMouseDown` chặn mặc định) nên không kích lưu-khi-rời-ô. Bản nổi ở lưới ngoài thứ tự Tab (Tab sang ô
 * kế, bàn phím đã có "-"); trong hộp Mock thì Tab tới được.
 */
import { chuNutVang, type VangRa } from '@shared/domain/index.ts';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';

export function NutVangNoi({ vangRa, onBam, trongHop = false, tat = false }: {
  vangRa: VangRa; onBam: () => void; tat?: boolean;
  /** Hộp nhập điểm Mock đã neo tại ô: nút đứng trong hộp, không nổi. */
  trongHop?: boolean;
}) {
  const { homNay } = useNgayNghiepVu();
  return (
    <button type="button" tabIndex={trongHop ? undefined : -1} disabled={tat} className={`nut-vang ${trongHop ? '' : 'nut-vang-noi'} ${vangRa.kq === 'doi' ? '' : 'nut-vang-huy'}`}
      onMouseDown={(e) => e.preventDefault()} onClick={onBam}>{chuNutVang(vangRa, homNay)}</button>
  );
}
