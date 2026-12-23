import { Fragment, useRef, useState, type ReactNode } from 'react';
import { ngay, xepViecSeGiao, type ViecSeGiao } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { Modal } from './Drawer.tsx';
import { useKhoaGiay } from './khoaGiay.ts';

type MoHop = {
  tieuDe: string; viec: readonly ViecSeGiao[];
  /** Nút phụ "Chỉ …": lưu mà không giao việc. */ chi: string;
  /** Nút chính "… và giao việc". */ chinh: string;
  /** Lưu thật; ném lỗi → hộp ở lại, hiện `message`. */ luu: (giao: boolean) => Promise<void>;
  /** ✕ / Esc / nền: chưa lưu gì → nơi gọi trả ô về như cũ. */ huy?: () => void;
};

/**
 * N367 (khung `thiet-ke/v58/bao-giao-viec.html`): thao tác sắp giao việc cho người khác → nói trước việc gì, ai nhận, hạn nào.
 * Nút chính khoá 5 giây; "Chỉ …" bấm được ngay; ✕ / Esc / nền = quay lại, chưa lưu gì. Focus vào khung, không vào nút lưu (`useGiuFocus`): Enter liền tay không lưu nhầm.
 */
function HopGiaoViec({ tieuDe, viec, chi, chinh, luu, huy, onDong }: MoHop & { onDong: () => void }) {
  const con = useKhoaGiay();
  const [dang, setDang] = useState<boolean | null>(null);
  const [hong, setHong] = useState<{ giao: boolean; chu: string } | null>(null);
  const ban = useRef(false);   // bấm hai lần liền tay: state chưa kịp vẽ lại
  const chay = async (giao: boolean) => {
    if (ban.current) return;
    ban.current = true; setDang(giao); setHong(null);
    try { await luu(giao); onDong(); }
    catch (e: any) { setHong({ giao, chu: e?.message ?? t('Không lưu được — thử lại.') }); setDang(null); ban.current = false; }
  };
  const nhan = (giao: boolean, chu: string) => (dang === giao ? t('Đang lưu…') : hong?.giao === giao ? t('Thử lại') : chu);
  return (
    <Modal open onClose={() => { if (!ban.current) { huy?.(); onDong(); } }} title={tieuDe} width="max-w-[520px]" z="z-[70]"
      footer={<>
        <button type="button" className="btn" disabled={dang !== null} onClick={() => void chay(false)}>{nhan(false, chi)}</button>
        <button type="button" className="btn btn-primary nut-khoa-giay" disabled={con > 0 || dang !== null} onClick={() => void chay(true)}>{nhan(true, chinh)}{con > 0 && dang === null ? ` (${con})` : ''}</button>
      </>}>
      <div className="-m-5 px-5 py-2">
        <table className="w-full table-fixed border-collapse text-sm">
          <colgroup><col className="w-32" /><col /><col className="w-[88px]" /></colgroup>
          <thead className="sr-only"><tr><th scope="col">{t('Việc')}</th><th scope="col">{t('Người nhận')}</th><th scope="col">{t('Hạn')}</th></tr></thead>
          <tbody>
            {xepViecSeGiao(viec).map((v) => (
              <tr key={`${v.viec}|${v.vai}|${v.han}`} className="h-11 border-b last:border-b-0" style={{ borderColor: 'var(--line)' }}>
                <td className="whitespace-nowrap py-2 pr-3 align-middle font-semibold text-[color:var(--text)]">{dich(v.viec)}</td>
                {/* Mỗi người một khối: vai liền tên, chỉ xuống dòng giữa hai người; tên quá dài vẫn ngắt trong khối. */}
                <td className="py-2 pr-3 align-middle [overflow-wrap:anywhere]">{v.nguoi.map((x, i) => (
                  <Fragment key={x}>{i > 0 && ' '}<span className="inline-block max-w-full">{`${i ? '' : dich(v.vai)} ${x.startsWith('GV ') ? t('GV {ten}', { ten: x.slice(3) }) : dich(x)}`.trim()}{i < v.nguoi.length - 1 && ','}</span></Fragment>
                ))}</td>
                <td className="whitespace-nowrap py-2 text-right align-middle tabular-nums text-dim">{ngay(v.han)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {hong && <p role="alert" className="mb-1 mt-2 text-sm text-late">{hong.chu}</p>}
      </div>
    </Modal>
  );
}

/** `mo({…})` mở hộp; đặt `hop` trong panel của thao tác. */
export function useHopGiaoViec(): { mo: (x: MoHop) => void; hop: ReactNode } {
  const [dang, setDang] = useState<MoHop | null>(null);
  return { mo: setDang, hop: dang && <HopGiaoViec {...dang} onDong={() => setDang(null)} /> };
}

/** "Đã chuyển lớp" → "Đã chuyển lớp, giao 3 việc"; 0 việc thì giữ câu cũ. */
export const kemGiao = (chu: string, n: number): string => (n ? t('{chu}, giao {n} việc', { chu, n }) : chu);
