import { useEffect, useRef, useState } from 'react';
import { bacDu, ngayNgan, VI_PHAM_TOI_DA_LAN } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { Modal } from '../../ui/Drawer.tsx';
import { useKhoaGiay } from '../../ui/khoaGiay.ts';
import { NhanQuaCu } from './DongViPham.tsx';
import { choCon, tichSan, tranChon } from './chonLan.ts';
import type { LanDo } from './kieu.ts';

export type MucCho = { id: number; ten: string; occurredOn: string; chiNhac?: boolean; quaCu?: true };

/**
 * N386 (khung `thiet-ke/v62/hop-lan-dang-do.html`): bấm xử lý khi HV có lần xử lý còn dở → hỏi đưa vào lần đó hay tạo lần mới.
 * Còn chỗ: "Đưa vào lần đang có" là nút chính, nhận focus. Đủ 8: chỉ tạo lần mới, focus ở khung để Enter liền tay không tạo nhầm. "Tạo lần mới" luôn khoá 5 giây.
 */
export function HopLanDangDo({ lan, trangThai, muc, tick, onVao, onTaoMoi, onMoLan, onDong }: {
  lan: LanDo; /** Lần đang chờ gì ("chờ Head duyệt"…). */ trangThai: string; /** Mới → cũ. */ muc: readonly MucCho[]; /** Mục vừa bấm — tích trước. */ tick: readonly number[];
  onVao: (ids: number[]) => Promise<void>; onTaoMoi: (ids: number[]) => void; onMoLan: () => void; onDong: () => void;
}) {
  const con = useKhoaGiay();
  const du = choCon(lan.soMuc) === 0;
  const tran = tranChon(lan.soMuc);
  const [chon, setChon] = useState<readonly number[]>(() => tichSan(muc, tick, tran));
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const than = useRef<HTMLDivElement>(null);
  const nutVao = useRef<HTMLButtonElement>(null);
  useEffect(() => { (du ? than.current : nutVao.current)?.focus(); }, [du]);   // sau effect giữ focus của Modal
  /* Tải lại giữa chừng (lần vừa thêm mục, mục vừa bị xoá) → tích lại theo chỗ còn; câu lỗi ở lại. */
  const khoa = `${lan.id}:${lan.soMuc}:${muc.map((v) => v.id).join()}`;
  const khoaCu = useRef(khoa);
  useEffect(() => { if (khoaCu.current !== khoa) { khoaCu.current = khoa; setChon(tichSan(muc, tick, tran)); } }, [khoa]);   // eslint-disable-line react-hooks/exhaustive-deps

  const n = chon.length, nhan = bacDu(dich(lan.nhan)), mot = muc.length < 2;
  const doi = (id: number) => setChon((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const vao = async () => {
    setBusy(true); setLoi(null);
    try { await onVao([...chon]); } catch (e: any) { setLoi(e?.status ? e.message : t('Mất mạng, chưa đưa vào được.')); setBusy(false); }
  };
  const nutMoi = (
    <button type="button" className={`btn nut-khoa-giay${du ? ' btn-primary' : ''}`} disabled={con > 0 || !n || busy} onClick={() => onTaoMoi([...chon])}>{t('Tạo lần mới')}{con > 0 ? ` · ${con}s` : ''}</button>
  );
  return (
    <Modal open onClose={() => { if (!busy) onDong(); }} title={du ? t('Cần tạo lần xử lý mới') : t('Đưa vào lần xử lý đang có?')} width="max-w-[520px]" z="z-[70]"
      footer={du ? <><button type="button" className="btn" onClick={onDong}>{t('Đóng')}</button>{nutMoi}</> : <>
        {nutMoi}
        <button ref={nutVao} type="button" className="btn btn-primary" disabled={!n || busy} onClick={() => void vao()}>{busy ? t('Đang lưu…') : loi ? t('Thử lại') : t('Đưa vào lần đang có')}</button>
      </>}>
      <div ref={than} tabIndex={-1} className="-m-5 text-[16px] leading-[22px] outline-none">
        <button type="button" disabled={busy} onClick={onMoLan} aria-label={t('Mở lần {ten}', { ten: nhan })}
          className="flex min-h-[56px] w-full appearance-none items-center gap-3 border-0 border-b bg-[color:var(--surface-2)] px-5 py-2 text-left -outline-offset-2 hover:bg-[color:var(--accent-soft)]" style={{ borderColor: 'var(--line)' }}>
          {/* Tên lần "Khác" gõ tới 120 chữ: tên tự xuống dòng, trạng thái không vừa thì xuống cả cụm. */}
          <span className="min-w-0 [overflow-wrap:anywhere]"><b className="mr-3 font-bold">{nhan}</b><span className="inline-block text-dim">{lan.tuan}, {trangThai}</span></span>
          <span className="ml-auto whitespace-nowrap font-semibold tabular-nums">{du ? t('Đã đủ {n}', { n: VI_PHAM_TOI_DA_LAN }) : t('Đang có {n}', { n: lan.soMuc })}</span>
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" className="shrink-0 text-dim" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M6 3.5 10.5 8 6 12.5" /></svg>
        </button>
        <div className="flex min-h-[44px] items-center justify-between gap-3 px-5 pt-2 font-semibold">{t('Vi phạm đang chờ')}
          <span aria-live="polite" className="font-normal tabular-nums text-dim">{du ? t('Chọn {n}/{m}', { n, m: VI_PHAM_TOI_DA_LAN }) : n ? t('Thêm {n}, thành {tong}/{m}', { n, tong: lan.soMuc + n, m: VI_PHAM_TOI_DA_LAN }) : t('Chưa chọn')}</span>
        </div>
        <ul className="m-0 max-h-[284px] list-none overflow-y-auto px-2 pb-2 -outline-offset-2" {...(muc.length > 6 ? { tabIndex: 0, 'aria-label': t('Vi phạm đang chờ') } : {})}>
          {muc.map((v) => {
            const trong = chon.includes(v.id), het = !trong && n >= tran;
            return (
              <li key={v.id}>
                <label className={`grid min-h-[44px] items-center gap-3 rounded-lg px-3 py-2 ${mot ? '' : het ? 'cursor-not-allowed text-[color:var(--text-faint)]' : 'cursor-pointer hover:bg-[color:var(--accent-soft)]'}`}
                  style={{ gridTemplateColumns: `${mot ? '' : '18px '}auto minmax(0, 1fr) auto` }}>
                  {!mot && <input type="checkbox" className="block h-[18px] w-[18px] accent-[color:var(--accent)]" checked={trong} disabled={het || busy} onChange={() => doi(v.id)} />}
                  <time className={`whitespace-nowrap tabular-nums ${het ? '' : 'text-dim'}`}>{ngayNgan(v.occurredOn)}</time>
                  <span className="min-w-0 [overflow-wrap:anywhere]">{v.ten}</span>
                  {v.quaCu ? <NhanQuaCu /> : v.chiNhac && <span className="text-dim">{t('Nhắc nhở')}</span>}
                </label>
              </li>
            );
          })}
        </ul>
        {loi && <p role="alert" className="m-0 px-5 pb-3 pt-1 text-late">{loi}</p>}
      </div>
    </Modal>
  );
}
