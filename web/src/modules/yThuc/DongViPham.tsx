import { useId, useState, type ReactNode } from 'react';
import { NutDichGop, useDichGop } from '../../ui/ChuDich.tsx';
import { ChuNhe } from '../../ui/ChuDinhDang.tsx';
import { t } from '@shared/i18n/index.ts';
import { ChipMon, nhanMon } from './BangLan.tsx';

const NHAN = 'text-xs text-slate-500';
/** Khung hẹp (< 560 px): người ghi và nhãn xuống dưới tên, tên không bị bóp. */
const XUONG = '[@container(max-width:560px)]:col-[3/-1] [@container(max-width:560px)]:justify-start [@container(max-width:560px)]:pl-0 [@container(max-width:560px)]:text-left';

/**
 * N302 ① — KHUNG MỘT DANH SÁCH VI PHẠM, một kiểu cho mọi nơi: ô tích · ngày · "nhóm — tên" co giãn · người ghi · nhãn hoặc nút sát phải.
 * Mọi dòng (`DongViPham`) và hàng tiêu đề nhóm (`NhomViPham`) dùng chung một bộ cột (subgrid) nên nhãn dài, nút hay ô trống ở một dòng không đẩy lệch dòng khác.
 */
export function DsViPham({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <ul id={id} tabIndex={id ? -1 : undefined} aria-label={t('Vi phạm')} style={{ background: 'var(--surface)', borderColor: 'var(--line)' }}
      className="m-0 grid list-none grid-cols-[auto_auto_minmax(0,1fr)_fit-content(10rem)_auto] divide-y divide-[color:var(--line)] overflow-hidden rounded-lg border p-0 text-sm text-slate-200 [container-type:inline-size]">{children}</ul>
  );
}

/** Hàng tiêu đề nhóm trong khung (vd "Chờ quyết 3"). */
export function NhomViPham({ ten, so }: { ten: string; so: ReactNode }) {
  return <li className="col-span-full flex items-center gap-1.5 px-3 py-2 text-[13px] font-semibold text-dim" style={{ background: 'color-mix(in srgb, var(--surface-2) 60%, var(--surface))' }}>{ten}{so}</li>;
}

/**
 * Dòng vi phạm MỞ TẠI CHỖ — MỘT kiểu mở cho mọi danh sách vi phạm: bấm dòng mở mô tả ngay dưới, bấm lại thu. Đứng trong `DsViPham`.
 * Không request thêm — mô tả đã nạp cùng danh sách. MỘT nút Dịch trong phần mở dịch cả tên (thay chữ tên ở dòng) lẫn mô tả (`useDichGop`).
 * `ngay` đã định dạng · `truoc`: ô tích (chỉ chọn) · `nguoi`: người ghi · `nhan`: nhãn ngắn / nút sát phải · `duoi`: câu dài dưới tên ·
 * `chiTiet`: phần mở riêng của nơi gọi (thay Mô tả) · `dangMo` + `onMo`: nơi gọi giữ dòng nào mở · `children`: khối dưới dòng (ô trả lại, ô sửa).
 */
export function DongViPham({ v, ngay, truoc, nguoi, nhan, duoi, tienTo, bo = false, nhat = false, chiTiet, moSan = false, dangMo, onMo, children }: {
  v: { id: number; ten: string; moTa: string; skill: string | null; /** N82 */ skills?: readonly string[] }; ngay: string;
  truoc?: ReactNode; nguoi?: string | null; nhan?: ReactNode; duoi?: ReactNode; chiTiet?: ReactNode; /** Khối chỉ có một dòng: mở sẵn. */ moSan?: boolean; dangMo?: boolean; onMo?: () => void; children?: ReactNode;
  /** TUYEN-1 (mockup v27 T1): nhóm vi phạm đứng trước tên trên cùng dòng — "Chuyên cần — vắng không phép". */ tienTo?: string;
  /** N158 (mockup v35 v3): dòng bị bỏ tích khi xử lý — ngày + tên mờ, tên gạch (nhãn của dòng nói đi đâu, không chỉ bằng màu). */ bo?: boolean;
  /** N302 ③: đã ghi nhận / nhắc nhở — cả dòng chữ mờ, vẫn bấm được. */ nhat?: boolean;
}) {
  const [moRieng, setMo] = useState(moSan);
  const mo = dangMo ?? moRieng;
  const idChiTiet = useId();
  const d = useDichGop([
    { chu: v.ten, nguon: { bang: 'violations', id: v.id, cot: 'ten' } },
    { chu: v.moTa, nguon: { bang: 'violations', id: v.id, cot: 'mo_ta' } },
  ]);
  const mau = bo || nhat ? 'text-faint' : '';
  return (
    <li className="col-span-full grid grid-cols-subgrid">
      <div className="relative col-span-full grid min-h-[44px] grid-cols-subgrid items-center px-3 py-2 hover:bg-[color:var(--accent-soft)]">
        {truoc && <span className="relative z-[1] col-start-1 pr-3">{truoc}</span>}
        <span className={`col-start-2 min-w-[84px] whitespace-nowrap pr-3 tabular-nums ${mau || 'text-dim'}`}>{ngay}</span>
        <div className="col-start-3 min-w-0 [@container(max-width:560px)]:col-end-[-1]">
          {/* Vùng bấm phủ cả dòng (`before`); ô tích và nút nằm trên nó. */}
          <button type="button" aria-expanded={mo} aria-controls={mo ? idChiTiet : undefined} onClick={onMo ?? (() => setMo((x) => !x))}
            className={`max-w-full appearance-none border-0 bg-transparent p-0 text-left font-[inherit] before:absolute before:inset-0 before:content-[''] focus-visible:outline-none focus-visible:before:outline focus-visible:before:outline-2 focus-visible:before:-outline-offset-2 focus-visible:before:outline-[color:var(--accent)] ${mau || 'text-inherit'}`}>
            <span className={`break-words ${bo ? 'line-through decoration-[color:var(--line-strong)]' : ''}`}>{tienTo && tienTo !== v.ten ? `${tienTo} — ` : ''}{d.chu(0).trim() || t('Vi phạm')}</span>{/* GV-2 (PTA rà #1930): "▾" ở chữ 12 px vẽ thành "-" (đọc như dấu gạch thừa) → SVG nét mảnh, dính chữ cuối. */}
            <svg aria-hidden width="8" height="5" viewBox="0 0 8 5" fill="none" stroke="currentColor" strokeWidth="1.5"
              className={`ml-1.5 inline-block align-middle text-slate-500 ${mo ? 'rotate-180' : ''}`}><path d="M1 1l3 3 3-3" /></svg>
            {nhanMon(v.skill, v.skills) && <span className="ml-2 inline-flex align-middle [&>*]:mr-0"><ChipMon skill={v.skill} skills={v.skills} /></span>}
          </button>
          {duoi && <div className="mt-0.5 text-xs text-dim">{duoi}</div>}
        </div>
        {nguoi && <span className={`col-start-4 min-w-[124px] break-words pl-3 text-[13px] ${XUONG} ${mau || 'text-dim'}`}>{nguoi}</span>}
        {nhan && <span className={`relative z-[1] col-start-5 flex flex-wrap items-center gap-2 min-w-[100px] justify-end whitespace-nowrap pl-3 text-[13px] ${XUONG} ${nhat ? 'text-faint' : 'text-dim'}`}>{nhan}</span>}
      </div>
      {mo && (
        <div id={idChiTiet} className="col-span-full grid grid-cols-subgrid px-3 pb-3 pt-2">
          <div className="col-start-3 col-end-[-1] grid min-w-0 gap-1 [@container(max-width:560px)]:col-start-1">
            {chiTiet ?? <>
              <span className={NHAN}>{t('Mô tả')}</span>
              <div className="break-words text-slate-200">
                {v.moTa.trim() ? <ChuNhe chu={d.chu(1)} /> : <span className="text-slate-500">{t('Không có mô tả thêm')}</span>}{' '}<NutDichGop d={d} />
              </div>
            </>}
          </div>
        </div>
      )}
      {children && <div className="col-span-full px-3 pb-3 pt-2 empty:hidden">{children}</div>}
    </li>
  );
}
