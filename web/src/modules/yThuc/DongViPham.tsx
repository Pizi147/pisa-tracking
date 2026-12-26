import { MuiChev } from '../../ui/HangNhom.tsx';
import { useId, useState, type ReactNode } from 'react';
import { NutDichGop, useDichGop } from '../../ui/ChuDich.tsx';
import { ChuNhe } from '../../ui/ChuDinhDang.tsx';
import { t } from '@shared/i18n/index.ts';
import { cacMon } from './BangLan.tsx';

/**
 * N302 ① (mockup chủ SP duyệt 20/12) — KHUNG MỘT DANH SÁCH VI PHẠM, một kiểu cho mọi nơi: ô tích · ngày · vi phạm (hai hàng) · người ghi · nút.
 * Hàng tên cột, hàng nhóm và mọi dòng chung một bộ cột (`.vp-ds`, subgrid); cột ô tích / cột nút chỉ có khi danh sách dùng tới.
 */
export function DsViPham({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <div className="vp-khung">
      <ul id={id} tabIndex={id ? -1 : undefined} aria-label={t('Vi phạm')} className="vp-ds">
        <li aria-hidden className="vp-cot"><span className="vp-ngay">{t('Ngày')}</span><span className="vp-nd">{t('Vi phạm')}</span><span className="vp-nguoi">{t('Người ghi')}</span></li>
        {children}
      </ul>
    </div>
  );
}

/** N451: đã ghi nhận quá 15 ngày — GVCN thấy ở form Xử lý, TVV thấy ở việc Trao đổi với PH. */
export const NhanQuaCu = () => <span className="vp-cu">{t('Quá cũ')}</span>;
/** Đợt 40b (N479): người ghi đề xuất, GVCN quyết. */
export const NhanDeXuat = () => <span className="vp-kn inline-block whitespace-nowrap">{t('Đề xuất nâng bậc')}</span>;
/** Nhãn ngay sau tên: Nhắc nhở · Quá cũ · Đề xuất nâng bậc. */
export const nhanVp = (v: { chiNhac?: boolean; quaCu?: boolean; deXuatNangBac?: boolean }) => (v.chiNhac || v.quaCu || v.deXuatNangBac
  ? <>{v.chiNhac && t('Nhắc nhở')} {v.quaCu && <NhanQuaCu />} {v.deXuatNangBac && <NhanDeXuat />}</> : undefined);

/** Hàng tiêu đề nhóm trong khung (vd "Chờ quyết 3"); `cho`: nhóm còn phải làm. */
export function NhomViPham({ ten, so, cho }: { ten: string; so: number; cho?: boolean }) {
  return <li className={`vp-nhom${cho ? ' cho' : ''}`}>{ten}<b>{so}</b></li>;
}

/**
 * Dòng vi phạm MỞ TẠI CHỖ — MỘT kiểu mở cho mọi danh sách vi phạm: bấm dòng mở mô tả ngay dưới, bấm lại thu. Đứng trong `DsViPham`.
 * Không request thêm — mô tả đã nạp cùng danh sách. MỘT nút Dịch trong phần mở dịch cả tên (thay chữ tên ở dòng) lẫn mô tả (`useDichGop`).
 * `ngay` đã định dạng · `truoc`: ô tích (chỉ chọn) · `tienTo`: loại, hàng trên cạnh chip kỹ năng · `nhan`: nhãn ngắn ngay sau tên · `duoi`: câu dài dưới tên · `nut`: cột cuối ·
 * `chiTiet`: phần mở riêng của nơi gọi (thay Mô tả) · `dangMo` + `onMo`: nơi gọi giữ dòng nào mở · `children`: khối dưới dòng (ô trả lại, ô sửa).
 */
export function DongViPham({ v, ngay, gioGhi, truoc, nguoi, nhan, nut, duoi, tienTo, bo = false, nhat = false, chiTiet, moSan = false, dangMo, onMo, children }: {
  v: { id: number; ten: string; moTa: string; skill: string | null; /** N82 */ skills?: readonly string[] }; ngay: string; /** N412: giờ ghi, hiện khi rê vào ngày. */ gioGhi?: string;
  truoc?: ReactNode; nguoi?: string | null; nhan?: ReactNode; nut?: ReactNode; duoi?: ReactNode; chiTiet?: ReactNode; /** Khối chỉ có một dòng: mở sẵn. */ moSan?: boolean; dangMo?: boolean; onMo?: () => void; children?: ReactNode;
  tienTo?: string;
  /** N158 (mockup v35 v3): dòng bị bỏ tích khi xử lý — ngày + tên mờ, tên gạch (câu dưới tên nói đi đâu, không chỉ bằng màu). */ bo?: boolean;
  /** N302 ③: đã ghi nhận / nhắc nhở — cả dòng chữ mờ, vẫn bấm được. */ nhat?: boolean;
}) {
  const [moRieng, setMo] = useState(moSan);
  const mo = dangMo ?? moRieng;
  const bam = onMo ?? (() => setMo((x) => !x));
  const idChiTiet = useId();
  const d = useDichGop([
    { chu: v.ten, nguon: { bang: 'violations', id: v.id, cot: 'ten' } },
    { chu: v.moTa, nguon: { bang: 'violations', id: v.id, cot: 'mo_ta' } },
  ]);
  const mon = cacMon(v.skill, v.skills);
  const loai = tienTo && tienTo !== v.ten ? tienTo : null;
  return (
    <li className={`vp-dong${bo ? ' bo' : ''}${nhat ? ' nhat' : ''}`}>
      <div className="vp-hang">
        {truoc && <span className="vp-tich">{truoc}</span>}
        <span className="vp-ngay" title={gioGhi} onClick={gioGhi ? bam : undefined}>{ngay}</span>
        <div className="vp-nd">
          {(mon.length > 0 || loai) && <div className="vp-loai">{mon.length > 0 && <span className="sr-only">{t('Môn')} </span>}{mon.map((m) => <span key={m} className="vp-kn">{m}</span>)}{loai && <span>{loai}</span>}</div>}
          {/* Vùng bấm phủ cả dòng (`.vp-ten::before`); ô tích và nút nằm trên nó. */}
          <button type="button" className="vp-ten" aria-expanded={mo} aria-controls={mo ? idChiTiet : undefined} onClick={bam}>
            <span>{d.chu(0).trim() || t('Vi phạm')}</span>{/* GV-2 (PTA rà #1930): "▾" ở chữ 12 px vẽ thành "-" (đọc như dấu gạch thừa) → SVG nét mảnh, dính chữ cuối. */}
            <MuiChev noi nho mo={mo} />
          </button>
          {nhan && <span className="vp-nhan">{nhan}</span>}
          {duoi && <div className="vp-duoi">{duoi}</div>}
        </div>
        {nguoi && <span className="vp-nguoi" title={nguoi}>{nguoi}</span>}
        {nut && <span className="vp-nut">{nut}</span>}
      </div>
      {mo && (
        <div id={idChiTiet} className="vp-mo">
          {chiTiet ?? <div className="break-words">
            {v.moTa.trim() ? <ChuNhe chu={d.chu(1)} /> : <span className="text-dim">{t('Không có mô tả thêm')}</span>}{' '}<NutDichGop d={d} />
          </div>}
        </div>
      )}
      {children && <div className="vp-them">{children}</div>}
    </li>
  );
}
