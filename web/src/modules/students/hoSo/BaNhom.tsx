import { useRef, useState } from 'react';
import { bacDu, ketQuaTestGanNhat, ngayNgan, tomPa, type LuotTomTat } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { BadgeDuKien } from '../../../ui/BadgeDuKien.tsx';
import { IconGap } from '../../../ui/BieuTuong.tsx';
import { ChipSos } from '../../../ui/ChipSos.tsx';
import { HopNeo } from '../../../ui/HopNeo.tsx';

/** HAI NHÓM SAU DÃY ĐIỂM ở thẻ đầu hồ sơ (Đợt 43a, khung v75 màn 6): SOS và PA · Ý thức. Chỉ đọc dữ liệu hồ sơ đã nạp. Nhóm rỗng thì không vẽ, kể cả vạch ngăn. */

/** Chip SOS cỡ của thẻ đầu (khung: 28 px), to hơn chip trong bảng. */
const CHIP_TO = 'hs-o-bam [&>span:first-child]:!h-7 [&>span:first-child]:!px-2.5 [&>span:first-child]:!text-sm [&>span:first-child]:!font-bold';

/** Chữ trạng thái đứng sau số: thường chữ đầu ("5 chờ xác nhận"). */
const chuThuong = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** `onSos` null = chỉ đọc (BPXL). Lớp thường không có ô SOS. */
export function NhomSosPa({ attempts, homNay, ratio, bang, onSos, onCase }: {
  attempts: readonly LuotTomTat[]; homNay: string; ratio: boolean; bang: Parameters<typeof tomPa>[0];
  onSos: ((luot: number) => void) | null; onCase: (caseId: number, paId: number) => void;
}) {
  const nut = useRef<HTMLButtonElement>(null), [mo, setMo] = useState(false);
  const pa = tomPa(bang), g = ratio ? null : ketQuaTestGanNhat(attempts, homNay);
  const muc = g?.sos ?? 0, khong = !!g && (g.sos === 0 || g.kckDuoi);
  if (!muc && !khong && !pa.so) return null;
  const chip = <><ChipSos muc={muc} tinh tam={!g?.chot} hienKyNang={false} /><span className="text-dim">{g?.nhan.split(' · ')[0]}</span></>;
  return (
    <dl className="hs-so">
      {muc > 0 ? <div><dt>SOS</dt><dd>{onSos
        ? <button type="button" aria-haspopup="dialog" className={CHIP_TO} onClick={() => onSos(g!.attemptId)}>{chip}</button> : <span className={CHIP_TO}>{chip}</span>}</dd></div>
        : khong && <div><dt>SOS</dt><dd className="text-dim">{t('Không SOS')}</dd></div>}
      {pa.so > 0 && <div><dt>PA</dt><dd>
        <button ref={nut} type="button" aria-haspopup="dialog" aria-expanded={mo} className="hs-o-bam" onClick={() => setMo(!mo)}><b>{pa.so}</b> {chuThuong(dich(pa.chu!))}<IconGap mo={mo} className="h-3 w-3 text-dim" /></button>
        {mo && <HopNeo neo={nut} nhan={t('Phương án')} rong={640} lop="p-1.5" ngayDuoi onNgoai={() => setMo(false)}>
          <ul className="hs-pa">{pa.dong.map((x) => (
            <li key={x.paId}><button type="button" onClick={() => { setMo(false); onCase(x.caseId, x.paId); }}>
              <b>{x.kn}</b><span title={dich(x.ten)}>{dich(x.ten)}</span><span className="text-dim" title={x.nguoi ?? undefined}>{x.nguoi ?? t('Chưa có')}</span>
              <span className="text-dim">{dich(x.tt)}</span>
              <span className={`tabular-nums ${x.quaHan ? 'font-semibold text-bad' : ''}`}>{x.han ? ngayNgan(x.han) : ''}</span>
            </button></li>
          ))}</ul>
        </HopNeo>}
      </dd></div>}
    </dl>
  );
}

/** Bậc đang có, bậc chờ Head duyệt, số vi phạm chờ xử lý (tầng Cần xử lý của tab). */
export function NhomYThuc({ bac, wl, duKien, cho, onMo }: { bac: string | null; wl: boolean; duKien: string | null; cho: number; onMo: () => void }) {
  return (
    <dl className="hs-so"><div><dt>{t('Ý thức')}</dt><dd>
      <button type="button" className="hs-o-bam" onClick={onMo}
        aria-label={[t('Ý thức'), bac ?? t('Chưa có bậc'), duKien && t('Dự kiến {nhan}', { nhan: bacDu(dich(duKien)) }), cho > 0 && t('{n} chờ xử lý', { n: cho }), t('mở tab Ý thức - Vi phạm')].filter(Boolean).join(', ')}>
        {bac ? <span className={`cv-nhan ${wl ? 'border-bad-line text-bad' : ''}`}>{bac}</span> : !duKien && !cho && <span className="text-dim">{t('Chưa có bậc')}</span>}
        {duKien && <BadgeDuKien nhan={duKien} />}
        {cho > 0 && <span className="font-semibold text-soon">{t('{n} chờ xử lý', { n: cho })}</span>}
      </button>
    </dd></div></dl>
  );
}
