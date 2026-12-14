import { useEffect, useId, useRef, useState } from 'react';
import { api, invalidate } from '../../lib/api.ts';
import { useBaoDangSua } from '../../ui/KhungPanel.tsx';
import { OKhac } from '../../ui/OKhac.tsx';
import { ConfirmDialog } from '../../ui/Drawer.tsx';
import { ONgay } from '../../ui/ONgay.tsx';
import { NutChon } from '../../ui/ui.tsx';
import { ChuNhe } from '../../ui/ChuDinhDang.tsx';
import { NutDichGop, useDichGop } from '../../ui/ChuDich.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { useToast } from '../../ui/Toast.tsx';
import { COORDINATION_REMOVE_REASON_LABEL, COORDINATION_USER_REMOVE_REASONS, TRAN_CHU_DAI, kiemGhiRoKhac, reasonNeedsText, shortDate } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import type { TrangThaiBuoc } from '../yThuc/kieu.ts';
import { lamMoiGiaoViec } from './KhoiGiaoViec.tsx';

/** Máy chủ `moTaBaoPhLo` / Chuyển lớp (`GET /y-thuc/bao-ph-lo`): câu đầu + mục nhãn đậm (ký hiệu nhẹ `ChuNhe`). */
type NhanXet = { attemptId: number; kyNang: string; ten: string; cot: 'comment' | 'nhan_xet_phu_trach'; chu: string };
type DongMoTa = { nhan: string; chu?: string; con?: string[]; nhanXet?: NhanXet[] };
export type MoTaBaoPh = { cauDau: string; luot: string; chuaDat: boolean; dong: DongMoTa[]; datMon: { dat: number; tong: number; truot: string[] } | null };
/** Một em của lô (`GET /y-thuc/bao-ph-lo?ids=`) — trạng thái · Kết quả đã lưu (khối Kết quả; `ketQuaCu` = lần ghi cũ khi chưa có khối) · quyền ghi. */
export type EmLo = {
  chuoi: TrangThaiBuoc[] | null; moTa: MoTaBaoPh | null; trangThai: 'mo' | 'xong' | 'bo'; ketQua: string | null; ketQuaCu: string | null; ngayBao: string | null; coThe: boolean;
  ptCu: number | null; hanChon: string | null; lopCu?: string | null; lopMoi?: string | null; tuan?: string | null; ngayVao?: string | null; tvv?: string | null;
};

export const KHOA_BAO_PH = ['/my-work', '/tong-quan', '/students', '/y-thuc', '/classes'];
/** Q-RL2c: Hoàn tác (toast) / Khôi phục (chân panel) việc đã bỏ — cùng một lời gọi. */
export const khoiPhucBaoPh = async (id: number) => {
  await api.post(`/y-thuc/bao-ph/${id}/khoi-phuc`);
  for (const k of KHOA_BAO_PH) invalidate(k);
};

/**
 * N171 (mockup v35 `thanLo`): trạng thái MỘT em — ô Kết quả (rời ô = lưu, không Huỷ; lỗi giữ chữ + Thử lại) · Ngày gọi · Xong / Mở lại (Hoàn tác ngắn).
 * Lưu: `PUT /giao-viec/bao_ph/:id/chu` khối Kết quả (so-và-đổi, 409) · Xong: `POST …/hoan-thanh {xong, ngay}` — cùng đường khối giao việc.
 */
export function useEmBaoPh(viecId: number, studentId: number | null | undefined, ten: string, em: EmLo | undefined, onDoi: (doiTrangThai: boolean, xong?: boolean, ngay?: string | null) => void,
  /** N219 A5 · N206 Q4: việc Trao đổi với PH khác của cùng em xong / mở lại cùng lần bấm (panel "Cùng báo"). */ cung: readonly number[] = []) {
  const { homNay } = useNgayNghiepVu();
  const toast = useToast();
  const [chu, setChu] = useState(em?.ketQua ?? em?.ketQuaCu ?? '');
  const [luu, setLuu] = useState<string | null>(em?.ketQua ?? null);
  const [tt, setTt] = useState<{ k: 'dang' } | { k: 'da' } | { k: 'loi'; chu: string } | null>(null);
  const [ngay, setNgay] = useState(homNay ?? '');
  const [xong, setXong] = useState(em?.trangThai === 'xong');
  const [ngayBao, setNgayBao] = useState<string | null>(em?.ngayBao ?? null);
  const [dangXong, setDangXong] = useState(false);
  const [loiXong, setLoiXong] = useState<string | null>(null);
  const dangLuu = useRef<Promise<boolean> | null>(null);
  const daGui = useRef<readonly number[]>([]);
  const doi = chu.trim() !== (luu ?? '').trim();
  useBaoDangSua(doi);
  /* Máy chủ vừa trả bản mới (tải lại lô): theo máy chủ — trừ chữ đang gõ chưa lưu (không mất chữ). */
  useEffect(() => {
    if (!em) return;
    setLuu(em.ketQua ?? null); setXong(em.trangThai === 'xong'); setNgayBao(em.ngayBao ?? null);
    setChu((c) => (c.trim() !== (luu ?? '').trim() ? c : em.ketQua ?? em.ketQuaCu ?? ''));
  }, [em]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (homNay && !ngay) setNgay(homNay); }, [homNay]);   // eslint-disable-line react-hooks/exhaustive-deps

  const ghi = (): Promise<boolean> => {
    if (!doi) return Promise.resolve(true);
    if (dangLuu.current) return dangLuu.current;
    const noiDung = chu.trim();
    if (noiDung.length > TRAN_CHU_DAI) { setTt({ k: 'loi', chu: t('Quá {n} ký tự — bớt chữ để lưu', { n: noiDung.length - TRAN_CHU_DAI }) }); return Promise.resolve(false); }
    setTt({ k: 'dang' });
    const p = api.put(`/giao-viec/bao_ph/${viecId}/chu`, { khoi: 'ket_qua', noiDung, noiDungCu: luu ?? '' })
      .then(() => { setLuu(noiDung); setTt({ k: 'da' }); return true; })
      .catch((e: any) => {
        setTt({ k: 'loi', chu: e?.status === 409 ? t('Người khác vừa sửa — đã tải lại. Chữ bạn gõ vẫn ở ô.') : e?.message ?? t('Không lưu được') });
        if (e?.status === 409) onDoi(false);
        return false;
      })
      .finally(() => { dangLuu.current = null; });
    dangLuu.current = p;
    return p;
  };
  const datXong = async (bat: boolean, choHoanTac = true, ds: readonly number[] = bat ? cung : daGui.current) => {
    if (dangXong) return;
    setLoiXong(null);
    if (bat && !(await (dangLuu.current ?? ghi()))) return;   // chữ chưa lưu được → không xong (lý do ở nút)
    setDangXong(true);
    try {
      await api.post(`/giao-viec/bao_ph/${viecId}/hoan-thanh`, { ...(bat ? { xong: true, ngay: ngay || homNay } : { xong: false }), ...(ds.length && { cung: ds }) });
      if (ds.length) for (const k of KHOA_BAO_PH) invalidate(k);
      const nb = bat ? ngay || homNay || null : null;
      daGui.current = bat ? ds : [];   // Mở lại sau đó: cả lô vừa cùng báo (đã rời `cungEm`)
      setXong(bat); setNgayBao(nb); setTt(null);
      lamMoiGiaoViec(studentId); onDoi(true, bat, nb);
      const so = ds.length ? ` · ${t('{n} việc', { n: ds.length + 1 })}` : '';
      if (choHoanTac) toast.hoanTac((bat ? t('Đã báo PH · {ten}', { ten }) : t('Đã mở lại · {ten}', { ten })) + so, () => void datXong(!bat, false, ds), { key: `bao-ph-xong:${viecId}` });
    } catch (e: any) { setLoiXong(e?.message ?? t('Không lưu được')); } finally { setDangXong(false); }
  };
  const coChu = !!chu.trim();
  const loiLuu = tt?.k === 'loi';
  /** Lý do không Xong được (đặt tại nút / dấu) — null = Xong được. */
  const chan = !coChu ? t('Ghi kết quả rồi bấm Xong') : loiLuu ? t('Lưu được rồi mới Xong') : null;
  return { chu, setChu: (v: string) => { setChu(v); if (tt?.k !== 'dang') setTt(null); }, doi, tt, ghi, ngay, setNgay, xong, ngayBao, dangXong, loiXong, chan, datXong, homNay: homNay ?? '' };
}
export type EmBaoPh = ReturnType<typeof useEmBaoPh>;

/** r1: chân panel chỉ xem — gọi đúng tên người phụ trách (mockup "Chỉ xem · Phan Mai hoặc Head làm"). */
export const chiXemAi = (g: { phuTrach: { ten: string | null }[] } | null | undefined) => {
  const ai = g?.phuTrach.map((x) => x.ten).filter(Boolean).join(', ');
  return ai ? t('Chỉ xem · {ten} hoặc Head làm', { ten: ai }) : t('Chỉ xem · người phụ trách hoặc Head làm');
};
const DauXong = () => <svg aria-hidden viewBox="0 0 16 16" className="lo-xong"><path d="M3.5 8.5 6.5 11.5 12.5 4.5" /></svg>;

/** ⑫ (chủ SP 08/12): dấu ○ / nháp / ✓ là NÚT — ○ = Xong · đã báo PH, ✓ = Mở lại (cùng điều kiện + Hoàn tác). Không quyền → dấu tĩnh. `onChan` = bị chặn (mở ô Kết quả). */
export function DauEmBaoPh({ e, ten, coThe, bo, nhan, onChan }: { e: EmBaoPh; ten: string; coThe: boolean; bo?: boolean; /** Việc lẻ (ô Trạng thái): chữ cạnh dấu. */ nhan?: boolean; onChan?: () => void }) {
  const dau = bo ? <span aria-hidden className="lo-bo-dau">–</span> : e.xong ? <DauXong /> : e.chu.trim() ? <i aria-hidden className="cv-dau-nhap" /> : <i aria-hidden className="lo-trong" />;
  const nhanTinh = bo ? t('Đã bỏ việc') : e.xong ? t('Đã báo PH') : e.chu.trim() ? t('Có nháp') : t('Chưa báo');
  if (!coThe || bo) return nhan ? <span className="lo-tien">{dau}<b>{nhanTinh}</b></span> : <span className="lo-dau" role="img" aria-label={nhanTinh}>{dau}</span>;
  return (
    <button type="button" className={nhan ? 'nut-ht lo-ht' : 'lo-dau nut'} aria-pressed={nhan ? e.xong : undefined} aria-disabled={e.dangXong || undefined}
      aria-label={e.xong ? t('Mở lại · {ten}', { ten }) : e.chan ? `${t('Xong · đã báo PH · {ten}', { ten })} — ${e.chan}` : t('Xong · đã báo PH · {ten}', { ten })}
      title={e.xong ? t('Bấm để mở lại') : e.chan ?? t('Bấm khi đã báo PH')}
      onClick={(ev) => { ev.stopPropagation(); if (e.xong) void e.datXong(false); else if (e.chan) onChan?.(); else void e.datXong(true); }}>{dau}{nhan && (e.xong ? t('Đã báo PH') : t('Chưa báo'))}</button>
  );
}

/** ⑧: một nhận xét GV — gập 2 dòng (lớp `lo-nx`), nút Dịch / Xem bản gốc cạnh (nguồn `assessment_scores` + kỹ năng). */
function DongNhanXet({ x }: { x: NhanXet }) {
  const d = useDichGop([{ chu: x.chu, nguon: { bang: 'assessment_scores', id: x.attemptId, cot: x.cot, kyNang: x.kyNang } }]);
  return <li>{d.co && <span className="lo-dich"><NutDichGop d={d} /></span>}<span className="lo-nx"><b>{x.ten}:</b> <span lang={d.hien ? 'vi' : undefined}>{d.chu(0)}</span></span></li>;
}

/** Mô tả theo khung SOS: câu đầu + mỗi mục một dòng nhãn đậm; nhận xét dài → "Xem thêm" mở hết. */
export function MoTaEmBaoPh({ moTa, ten }: { moTa: MoTaBaoPh; ten: string }) {
  const [het, setHet] = useState(false);
  const dai = moTa.dong.some((d) => d.nhanXet?.some((x) => x.chu.length > 110 || x.chu.includes('\n')));
  return (
    <div className="vb lo-mota">
      <div className="vb-dau"><span className="lo-mota-nhan">{t('Mô tả')}</span><span className="min-w-0 truncate text-[13px] font-semibold">{ten}</span></div>
      <div className="vb-nd">
        <p className="m-0"><ChuNhe chu={moTa.cauDau} /></p>
        <ul className="lo-mt-ds">
          {moTa.dong.map((d, i) => (
            <li key={i}><b>{d.nhan}:</b>{' '}
              {d.chu && <ChuNhe chu={d.chu} />}
              {d.con && <ul>{d.con.map((c, j) => <li key={j}><ChuNhe chu={c} /></li>)}</ul>}
              {d.nhanXet && <>
                <ul className={`lo-nx-ds ${het ? 'het' : ''}`}>{d.nhanXet.map((x) => <DongNhanXet key={`${x.attemptId}-${x.kyNang}-${x.cot}`} x={x} />)}</ul>
                {dai && <button type="button" className="link lo-xem" aria-expanded={het} onClick={() => setHet((v) => !v)}>{het ? t('Thu gọn') : t('Xem thêm')}</button>}
              </>}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/**
 * N171 (mockup v35 `thanLo`): THÂN một em — Mô tả · Kết quả trao đổi với PH (ô của RIÊNG em) · Ngày gọi · chân (Tuyến · Nhật ký › · Bỏ việc… · Xong / Mở lại).
 * Lô và việc lẻ dùng chung (`le`: không link Tuyến — panel lẻ tự có Tuyến + Nhật ký). Không quyền → ô là chữ, không nút.
 */
export function ThanEmBaoPh({ e, em, ten, nguon, viecId, le, goiY, oRef, onLe, onDaBo, truocChan }: {
  e: EmBaoPh; em: EmLo; ten: string; nguon: string; viecId: number; le?: boolean; goiY: string;
  /** N219 A5 · N206 Q4: khối "Cùng báo" ngay trên nút Xong. */ truocChan?: React.ReactNode;
  oRef?: React.Ref<HTMLTextAreaElement>; onLe?: () => void; onDaBo: () => void;
}) {
  const id = useId();
  const [bo, setBo] = useState(false);
  const toast = useToast();
  const sua = em.coThe && !e.xong && em.trangThai !== 'bo';
  const nhanTt = e.tt?.k === 'dang' ? <span role="status" className="vb-tt">{t('Đang lưu…')}</span>
    : e.tt?.k === 'da' ? <span role="status" className="vb-tt da">{t('✓ Đã lưu')}</span>
      : e.doi && sua ? <span className="vb-tt nhap">{t('Nháp')}</span>
        : e.xong && e.ngayBao ? <span className="vb-tt da">{t('✓ Đã báo {ngay}', { ngay: shortDate(e.ngayBao, e.homNay) })}</span> : null;
  return (
    <div className={`lo-than ${le ? 'le' : ''}`}>
      {em.moTa && <MoTaEmBaoPh moTa={em.moTa} ten={`${nguon} · ${ten}`} />}
      <div className="vb lo-kq">
        <div className="vb-dau"><label htmlFor={id} className="vb-nhan">{t('Kết quả trao đổi với PH · {ten}', { ten })}</label>{nhanTt}</div>
        {sua ? (
          <textarea ref={oRef} id={id} className="field lo-o" rows={3} value={e.chu} placeholder={goiY} aria-invalid={e.tt?.k === 'loi' || undefined}
            onChange={(ev) => e.setChu(ev.target.value)} onBlur={() => void e.ghi()} />
        ) : <div id={id} className={`vb-nd ${e.chu ? '' : 'trong'}`}>{e.chu ? <ChuNhe chu={e.chu} /> : em.coThe ? t('Chưa có') : t('TVV chưa ghi')}</div>}
        {e.tt?.k === 'loi' && (
          <span role="alert" className="flex flex-wrap items-center gap-2 rounded-lg border border-late-line bg-late-bg px-3 py-2 text-sm">
            <b className="text-late">{t('Chưa lưu.')}</b><span className="min-w-0 flex-1">{e.tt.chu} {t('Chữ còn nguyên.')}</span>
            <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 font-semibold sm:min-h-0" onClick={() => void e.ghi()}>{t('Thử lại')}</button>
          </span>
        )}
        {sua && <div className="lo-ngay"><span className="text-[13px] text-dim">{t('Ngày gọi')}</span>
          <div className="w-[170px]"><ONgay kieu="ngay" value={e.ngay} onChange={e.setNgay} toiDa={e.homNay} ariaLabel={t('Ngày gọi · {ten}', { ten })} /></div></div>}
      </div>
      {bo && <BoViec id={viecId} onDong={() => setBo(false)} onDaBo={() => {
        setBo(false); onDaBo();
        toast.hoanTac(t('Đã bỏ việc · {ten}', { ten }), () => { khoiPhucBaoPh(viecId).then(onDaBo, (err: any) => toast.push('error', err?.message ?? t('Không lưu được'))); }, { key: `bao-ph-bo:${viecId}` });
      }} />}
      {truocChan}
      {e.loiXong && <p role="alert" className="m-0 text-[13px] font-semibold text-late">⚠ {e.loiXong}</p>}
      {em.coThe && (em.trangThai !== 'bo' || !le) && (
        <div className="lo-chan">
          {!le && onLe && <button type="button" className="link" onClick={onLe}>{t('Tuyến · Nhật ký ›')}</button>}
          {em.trangThai === 'bo' ? null : e.xong
            ? <button type="button" className="btn btn-sm lo-chinh min-h-[44px] sm:min-h-[32px]" aria-disabled={e.dangXong || undefined} onClick={() => void e.datXong(false)}>{t('Mở lại')}</button>
            : <>
              <button type="button" className="link lo-bo" onClick={() => setBo(true)}>{t('Bỏ việc…')}</button>
              {e.chan && <span className="lo-chan-ly" id={`${id}-ly`}>{e.chan}</span>}
              <button type="button" className="btn btn-primary lo-chinh min-h-[44px] sm:min-h-[36px]" disabled={!!e.chan} aria-describedby={e.chan ? `${id}-ly` : undefined}
                aria-disabled={e.dangXong || undefined} onMouseDown={(ev) => ev.preventDefault()} onClick={() => void e.datXong(true)}>
                <DauXong />{t('Xong · đã báo PH')}</button>
            </>}
        </div>
      )}
    </div>
  );
}

/** ⋯ › Bỏ việc (kết thúc ngoại lệ, `06` điểm 6): lý do bỏ sẵn có, "Khác" bắt ghi rõ. */
export function BoViec({ id, onDong, onDaBo }: { id: number; onDong: () => void; onDaBo: () => void }) {
  const [lyDo, setLyDo] = useState('');
  const [chu, setChu] = useState('');
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const loiGhiRo = reasonNeedsText(lyDo) ? kiemGhiRoKhac(chu) : null;
  const gui = async () => {
    if (!lyDo || loiGhiRo || busy) return;
    setBusy(true); setLoi(null);
    try {
      await api.post(`/y-thuc/bao-ph/${id}/bo`, { lyDo, lyDoKhac: reasonNeedsText(lyDo) ? chu.trim() : undefined });
      for (const k of KHOA_BAO_PH) invalidate(k);
      onDaBo();
    } catch (e: any) { setLoi(e?.message ?? t('Không lưu được')); } finally { setBusy(false); }
  };
  /* N168 (chủ SP 08/12): hộp nổi giữa màn — Enter ở ô Ghi rõ = lưu, Esc đóng. */
  return (
    <ConfirmDialog open onClose={onDong} onConfirm={() => void gui()} title={t('Bỏ việc · chọn lý do')} confirmLabel={t('Bỏ việc này')} closeLabel={t('Ở lại')}
      busy={busy} busyLabel={t('Đang lưu…')} confirmDisabled={!lyDo || !!loiGhiRo} confirmTitle={!lyDo ? t('Chọn lý do') : loiGhiRo ?? undefined} daSua={!!chu.trim()}
      body={<div className="flex flex-col gap-2" role="group" aria-label={t('Bỏ việc')}
        onKeyDown={(e) => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') { e.preventDefault(); void gui(); } }}>
        <div className="flex flex-wrap gap-1.5">
          {COORDINATION_USER_REMOVE_REASONS.map((r) => <NutChon key={r} nho chon={lyDo === r} onClick={() => setLyDo(r)}>{COORDINATION_REMOVE_REASON_LABEL[r]}</NutChon>)}
        </div>
        <OKhac hien={reasonNeedsText(lyDo)} value={chu} onChange={setChu} loi={loiGhiRo && chu ? loiGhiRo : null} />
        {loi && <p role="alert" className="m-0 text-[13px] text-bad">⚠ {loi}</p>}
      </div>} />
  );
}
