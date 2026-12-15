import { useSearchParams } from 'react-router-dom';
import { BranchFilter, useChiNhanhPhanTich } from '../../ui/Filters.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { ngay } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import { PhanTich } from './PhanTich.tsx';
import { NenMoPanel720 } from '../../ui/KhungPanel.tsx';

/**
 * TRANG PHÂN TÍCH (OV-15e, plan §7) — mục riêng trên thanh trên (trước là tab của Tổng quan). Đầu trang: "Phân tích" · Dữ liệu đến · ô chi nhánh;
 * dưới là sáu tab + một hàng lọc chung (`PhanTich`). Chi nhánh nằm trên URL (`cn`) như Tổng quan.
 */
export default function PhanTichPage() {
  const [params, setParams] = useSearchParams();
  const { homNay } = useNgayNghiepVu();
  const { branchId, moiCn } = useChiNhanhPhanTich();
  const setBranchId = (id: number | null) => {
    const next = new URLSearchParams(params);
    if (id) next.set('cn', String(id)); else if (moiCn) next.set('cn', 'all'); else next.delete('cn');
    setParams(next);
  };
  return (
    <div className="page space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 print:hidden">
        <div className="flex flex-wrap items-baseline gap-x-3">
          {/* V8-PT (mockup `.dau-trang`): tiêu đề 22 / 700, ngày dữ liệu 13 mờ. */}
          <h1 className="m-0 text-[20px] font-bold text-slate-100">{t('Phân tích')}</h1>
        </div>
        <BranchFilter luon={moiCn} branchId={branchId} onBranch={setBranchId} />
      </div>
      {/* N241: panel số mở từ trang này có nền mờ, bấm ngoài thì đóng (báo cáo thuần — không có chữ đang gõ để mất). */}
      <NenMoPanel720.Provider value><PhanTich /></NenMoPanel720.Provider>
    </div>
  );
}
