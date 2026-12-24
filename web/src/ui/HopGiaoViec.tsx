import { useRef, useState, type ReactNode } from 'react';
import { ngay, nguoiNhan, xepViecSeGiao, type ViecSeGiao } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { Modal } from './Drawer.tsx';
import { useKhoaGiay } from './khoaGiay.ts';

/** Khối bảng nhỏ có tên cột (N390) của hai hộp giao việc. `cot`: tên cột, trống = cột không tên. `kieu` chọn bề rộng cột ở index.css. */
export function BangHop({ kieu = '', cot, nhan, children }: { kieu?: '' | 'pc-b-doi' | 'pc-b-giu' | 'pc-b-cu'; cot: readonly string[]; nhan?: string; children: ReactNode }) {
  return (
    <div className={`pc-b ${kieu}`} role="table" aria-label={nhan ?? cot[0]}>
      <div className="pc-h" role="row">{cot.map((c, i) => <span key={i} role="columnheader">{c}</span>)}</div>
      {children}
    </div>
  );
}

/** Dòng ba cột: việc · người (mỗi người một dòng, vai chữ nhạt) · hạn / thời gian / thay đổi. */
export function DongHop3({ dau, nguoi, cuoi }: { dau: ReactNode; nguoi: readonly { vai?: string; ten: string }[]; cuoi: ReactNode }) {
  return (
    <div className="pc-r" role="row">
      <b role="cell">{dau}</b>
      <span role="cell">{nguoi.map((n) => <span key={`${n.vai}|${n.ten}`} className="ng">{n.vai && <span className="mo">{dich(n.vai)} </span>}{dich(n.ten)}</span>)}</span>
      <span role="cell" className="cuoi">{cuoi}</span>
    </div>
  );
}

/** Bảng "Việc sẽ giao". */
export function BangViec({ viec, homNay }: { viec: readonly ViecSeGiao[]; homNay?: string }) {
  return (
    <BangHop cot={[t('Việc sẽ giao'), t('Người nhận'), t('Hạn')]}>
      {viec.map((v) => <DongHop3 key={`${v.viec}|${v.vai}|${v.han}`} dau={dich(v.viec)} nguoi={nguoiNhan(v)} cuoi={ngay(v.han, homNay)} />)}
    </BangHop>
  );
}

type MoHop = {
  tieuDe: string; viec: readonly ViecSeGiao[];
  /** Nút phụ "Chỉ …": lưu mà không giao việc. */ chi: string;
  /** Nút chính "… và giao việc". */ chinh: string;
  /** Lưu thật; ném lỗi → hộp ở lại, hiện `message`. */ luu: (giao: boolean) => Promise<void>;
  /** ✕ / Esc / nền: chưa lưu gì → nơi gọi trả ô về như cũ. */ huy?: () => void;
};

/**
 * N367 (khung `thiet-ke/v63/hop-ten-cot.html`): thao tác sắp giao việc cho người khác → nói trước việc gì, ai nhận, hạn nào.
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
    <Modal open onClose={() => { if (!ban.current) { huy?.(); onDong(); } }} title={tieuDe} width="max-w-[556px]" z="z-[70]"
      footer={<>
        <button type="button" className="btn" disabled={dang !== null} onClick={() => void chay(false)}>{nhan(false, chi)}</button>
        <button type="button" className="btn btn-primary nut-khoa-giay" disabled={con > 0 || dang !== null} onClick={() => void chay(true)}>{nhan(true, chinh)}{con > 0 && dang === null ? ` · ${con}s` : ''}</button>
      </>}>
      <div className="-m-5">
        <BangViec viec={xepViecSeGiao(viec)} />
        {hong && <p role="alert" className="pc-hop-p text-late">{hong.chu}</p>}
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
