import { useCallback, useEffect, useId, useState, type MutableRefObject } from 'react';
import { t } from '@shared/i18n/index.ts';
import { useChanRoiNhap } from '../../ui/chanRoiNhap.tsx';
import { HopBoChu } from '../../ui/Drawer.tsx';
import { panelDangSua } from '../../ui/khungPanelChung.ts';

/** Đi tiếp ngay nếu ô chưa đổi, đã đổi thì hỏi trước. */
export type Gac = (tiep: () => void) => void;

/**
 * K10-L04 / L05: ô sửa ở Quản trị đang khác bản gốc thì đổi ô, đổi tab, rời màn, đóng đều qua MỘT câu "Chưa lưu thay đổi".
 * `gac` = gọi trước khi đóng / đổi ô; `ngoai` = để nơi mở ô (cha) gọi cùng câu hỏi; `hop` = hộp hỏi, vẽ trong ô sửa.
 */
export function useGacSua(daDoi: boolean, ngoai?: MutableRefObject<Gac | null>) {
  const id = useId();
  const [hoi, setHoi] = useState<{ di: () => void; o?: () => void } | null>(null);
  const xin = useCallback((di: () => void, o?: () => void) => setHoi({ di, o }), []);
  /* Đổi `?tab=`, menu, Back, tải lại trang. */
  useChanRoiNhap(daDoi, t('Chưa lưu thay đổi'), (sau, tu) => sau.pathname === tu.pathname && sau.search === tu.search, xin);
  /* Đổi mục tại chỗ (`boChuRoi`), đổi ngôn ngữ. */
  useEffect(() => {
    if (!daDoi) return undefined;
    panelDangSua.set(id, xin);
    return () => { panelDangSua.delete(id); };
  }, [id, daDoi, xin]);
  const gac: Gac = (tiep) => { if (daDoi) xin(tiep); else tiep(); };
  useEffect(() => {
    if (!ngoai) return undefined;
    ngoai.current = gac;
    return () => { ngoai.current = null; };
  });
  const hop = daDoi && hoi ? (
    <HopBoChu tieuDe={t('Chưa lưu thay đổi')} than={t('Bỏ thì mất phần vừa sửa.')} nut={t('Bỏ thay đổi')}
      onO={() => { hoi.o?.(); setHoi(null); }} onBo={() => { setHoi(null); hoi.di(); }} />
  ) : null;
  return { gac, hop };
}
