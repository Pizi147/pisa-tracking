import { createContext, useContext, useMemo } from 'react';
import { LOAI_HAN_CUA_VIEC, bacDu, tenViecDu, viecKhacCua } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import { MuiChev } from '../../ui/HangNhom.tsx';
import { boChuRoi } from '../../ui/KhungPanel.tsx';
import { ChipHan, BadgeMo } from '../../ui/Nhan.tsx';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { dongDiem, kyNangO } from './DanhSachViec.tsx';
import { TenGon } from './TenGon.tsx';
import { lamTaiCho } from './lamTaiCho.ts';

/** Đợt 41c: việc trang đã nạp (cột Công việc của lớp, khối Công việc của HV, danh sách Công việc) để khung việc kể việc khác của cùng HV. Không gọi thêm. */
export const ViecCungHv = createContext<{ ds: readonly WorkItem[]; mo: (it: WorkItem) => void } | null>(null);

/** "Việc khác với HV này · n" cuối mọi khung việc (N502, khung v75 `viecKhac`): gập sẵn, bấm một dòng thì khung đổi sang việc đó, có "Quay lại". Không có việc nào thì không vẽ. */
export function ViecKhacHv({ it }: { it: WorkItem }) {
  const c = useContext(ViecCungHv);
  const ds = useMemo(() => (c ? viecKhacCua(c.ds, it).filter(lamTaiCho) : []), [c, it]);
  if (!c || !ds.length) return null;
  return (
    <details className="vk-hv">
      <summary>{t('Việc khác với HV này')} <BadgeMo so={ds.length} /><MuiChev mo={false} /></summary>
      <ul>{ds.map((x) => {
        const v = tenViecDu(x);
        return <li key={x.key}><button type="button" data-khoa={x.key} onClick={() => boChuRoi(() => c.mo(x))}>
          <span className="vk-ten">{v.viec && bacDu(v.viec)}{v.dau && <b> {bacDu(v.dau)}</b>}{kyNangO(x, dongDiem(x)).map((k) => <span key={k} className="cv-kn">{k}</span>)}</span>
          <span className="vk-ai">{x.mine ? t('Bạn') : x.owner && <TenGon ten={x.owner} />}</span>
          <ChipHan loai={LOAI_HAN_CUA_VIEC[x.group] ?? 'viec-van-hanh'} han={x.due} gio={x.gio} />
        </button></li>;
      })}</ul>
    </details>
  );
}
