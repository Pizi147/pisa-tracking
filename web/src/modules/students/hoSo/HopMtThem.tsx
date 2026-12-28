import { useState, type RefObject } from 'react';
import { Link } from 'react-router-dom';
import { ENTRY_SKILLS, ENTRY_SKILL_LABEL, duongDotTest, tuanLich } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import { fmtBand } from '../../../lib/format.ts';
import { HopNeo } from '../../../ui/HopNeo.tsx';
import { useToast } from '../../../ui/Toast.tsx';
import { xoaMt } from '../../test/keHoach/xoaMt.ts';

/** MT thêm của lộ trình (`GET /students/:id` → `mtThem`): `diem` theo ô nhập + `writing`, chỉ ô đã chấm. */
export type MtThem = { id: number; nhan: string; tuan: string | null; diem: Partial<Record<string, number>>; overall: number | null;
  /** Đợt 61: đã có điểm, người xem không bỏ được MT này. */ khoaBo?: boolean };

/** Đợt 44 (khung v75 màn 6): bấm chấm mờ → điểm của MT thêm; người xếp được MT thì bỏ được, có Hoàn tác. */
export function HopMtThem({ neo, x, ten, xepMt, homNay, onDong, onDoi }: { neo: RefObject<HTMLElement | null>; x: MtThem; ten: string; xepMt: boolean; homNay: string; onDong: () => void; onDoi: () => void }) {
  const toast = useToast(), [busy, setBusy] = useState(false);
  const bo = async () => {
    setBusy(true);
    if (await xoaMt(toast, { attemptId: x.id, nhan: x.nhan, tenHv: ten, onXong: onDoi })) onDong(); else setBusy(false);
  };
  return (
    <HopNeo neo={neo} nhan={x.nhan} rong={280} lop="hs-hop-mtp" onNgoai={onDong}>
      <h3>{x.nhan}<span>{x.tuan ? tuanLich(x.tuan, homNay) : t('Chưa xếp tuần')}</span>{x.overall !== null && <b>{fmtBand(x.overall)}</b>}</h3>
      {ENTRY_SKILLS.some((k) => x.diem[k] != null) ? <dl>{ENTRY_SKILLS.map((k) => <div key={k}><dt>{ENTRY_SKILL_LABEL[k]}</dt><dd>{x.diem[k] != null ? fmtBand(x.diem[k]!) : '–'}</dd></div>)}</dl> : <p>{t('Chưa có điểm')}</p>}
      <div className="flex items-center justify-between gap-2">
        {xepMt && !x.khoaBo ? <button type="button" className="btn" disabled={busy} onClick={() => void bo()}>{t('Bỏ {dot}', { dot: x.nhan })}</button> : <span />}
        <Link className="hs-nut-chu" to={duongDotTest({ id: x.id, kind: 'mtp' })}>{t('Mở phiếu Test')}</Link>
      </div>
    </HopNeo>
  );
}
