import { useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { daysBetween } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { useApi } from '../../lib/useApi.ts';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { KhungPanel } from '../../ui/KhungPanel.tsx';
import { Bang, type CotBang } from '../../ui/Bang.tsx';
import { ChipHan } from '../../ui/Nhan.tsx';
import { useNgayHan } from '../../ui/hanNgan.ts';
import type { WorkItem } from '../worklist/WorkList.tsx';
import type { TrangBc } from '../classes/TabBaoCaoPh.tsx';

/** Máy chủ `panelDotBc` (N234 PR-C). */
type PhanThieu = { khoa: string; ngan: string; hv: number; ai: string[] };
type LopDot = { id: number; ma: string; du: boolean; dot: string | null; han: string; gvcn: string | null; duPhan: number; tongPhan: number; thieu: PhanThieu[] };
type PanelDot = { key: string; ten: string; chiNhanh: string | null; han: string; hanRieng: boolean; xong: string | null; thieu: number; homNay: string; lop: LopDot[] };

const duongDot = (key: string) => `/bao-cao-ph/theo-doi/${encodeURIComponent(key)}`;
/** Khung cuộn gần nhất (thân `KhungPanel`) — giữ vị trí danh sách khi sang chi tiết lớp rồi quay lại. */
const khungCuon = (el: HTMLElement | null): HTMLElement | null => {
  for (let x = el?.parentElement; x; x = x.parentElement) if (/(auto|scroll)/.test(getComputedStyle(x).overflowY)) return x;
  return null;
};

/** Thanh tiến độ 6 px (mockup v40-b `.vach-tien`): đủ hết → xanh. Chữ cạnh đã nói số → ẩn với trình đọc màn. */
const Vach = ({ a, b }: { a: number; b: number }) => (
  <span aria-hidden className={`vach-tien${b > 0 && a >= b ? ' du' : ''}`}><i style={{ width: `${b ? Math.round((100 * a) / b) : 0}%` }} /></span>
);

/**
 * N234 PR-C (mockup v40-b b2 · b3 · b4 · b5 · b375-2 · b375-3): Admin theo dõi Báo cáo PH — panel một đợt (dòng `bc_ph_dot`). Lớp thiếu trước (phần thiếu ·
 * người giữ · thiếu k HV · quá n ngày), nhóm Đủ gập sẵn. Bấm lớp → CÙNG panel đổi sang bảng phần × HV của lớp (nạp khi bấm); "‹ {tên đợt}" về đúng vị trí cuộn.
 * Việc theo dõi: không nút Hoàn thành — tự xong khi mọi lớp đủ.
 */
export function PanelTheoDoiBc({ it, onDong }: { it: WorkItem; onDong: () => void }) {
  const { data: d, error, reload } = useApi<PanelDot>(duongDot(it.key), [it.key]);
  const [lop, setLop] = useState<LopDot | null>(null);
  const goc = useRef<HTMLDivElement>(null);
  const cuon = useRef<{ top: number; id: number } | null>(null);
  /* Quay về danh sách: trả vị trí cuộn + focus đúng lớp vừa xem. */
  useLayoutEffect(() => {
    if (lop || !cuon.current || !goc.current) return;
    const k = khungCuon(goc.current);
    if (k) k.scrollTop = cuon.current.top;
    goc.current.querySelector<HTMLElement>(`[data-lop="${cuon.current.id}"]`)?.focus({ preventScroll: true });
    cuon.current = null;
  }, [lop]);
  const moLop = (l: LopDot) => {
    const k = khungCuon(goc.current);
    cuon.current = { top: k?.scrollTop ?? 0, id: l.id };
    setLop(l);
    if (k) k.scrollTop = 0;
  };
  const ten = dich(d?.ten ?? it.tieuDe ?? '');
  if (lop && d) return <ChiTietLop d={d} lop={lop} onLui={() => setLop(null)} onDong={onDong} />;
  const thieu = d?.lop.filter((l) => !l.du) ?? [], du = d?.lop.filter((l) => l.du) ?? [];
  return (
    <KhungPanel tieuDe={ten} rong="viec" onDong={onDong}
      dau={{ loai: t('Việc'), dong2: d ? [t('{n} lớp', { n: d.lop.length }), d.chiNhanh, d.hanRieng ? <span className="text-dim">{t('hạn sửa riêng')}</span> : null] : [],
        han: d?.xong ? <span className="text-[13px] font-semibold text-ok">✓ {t('xong {ngay}', { ngay: d.xong.split('-').reverse().join('/') })}</span> : <ChipHan loai="viec-van-hanh" han={d?.han ?? it.due} /> }}
      chan={{ huy: { nhan: t('Đóng'), onClick: onDong }, trai: d && !d.xong ? <span className="pd-tu"><span aria-hidden>✓</span>{t('Tự xong khi đủ {n} lớp', { n: d.lop.length })}</span> : undefined }}>
      <div ref={goc} className="pd flex flex-col gap-3 pt-4">
        {error ? <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /> : !d ? <Skeleton rows={5} /> : <>
          {d.xong ? (
            <div className="bao-xong" role="status"><span aria-hidden>✓</span><span><b>{t('Đủ {n} / {n} lớp', { n: d.lop.length })}</b> · {t('việc tự xong {ngay}', { ngay: d.xong.split('-').reverse().join('/') })}</span></div>
          ) : <>
            <div className="tien"><span className="lon">{du.length} / {d.lop.length}<small>{t('lớp đủ')}</small></span><span className="thieu-dem">· {t('{n} lớp thiếu', { n: thieu.length })}</span></div>
            <Vach a={du.length} b={d.lop.length} />
          </>}
          {thieu.length > 0 && (
            <div className="ds-lop">
              <div className="ds-lop-dau">{t('Thiếu')} <span className="so">{thieu.length}</span></div>
              {thieu.map((l) => <DongLop key={l.id} l={l} homNay={d.homNay} onMo={() => moLop(l)} />)}
            </div>
          )}
          {du.length > 0 && (
            <details className="ds-lop gap" open={!thieu.length}>
              <summary className="ds-lop-dau">{t('Đủ')} <span className="so">{du.length}</span><span aria-hidden className="mui">▾</span></summary>
              {du.map((l) => <DongLop key={l.id} l={l} homNay={d.homNay} onMo={() => moLop(l)} />)}
            </details>
          )}
        </>}
      </div>
    </KhungPanel>
  );
}

function DongLop({ l, homNay, onMo }: { l: LopDot; homNay: string; onMo: () => void }) {
  const ngayHien = useNgayHan();
  const n = daysBetween(homNay, l.han);
  const qh = n < 0 ? <span className="xau">{t('quá {n} ngày', { n: -n })}</span> : n <= 2 ? <span className="gan">{n ? t('còn {n} ngày', { n }) : t('hôm nay')}</span>
    : <span>{t('hạn {ngay}', { ngay: ngayHien(l.han) })}</span>;
  return (
    <button type="button" data-lop={l.id} className={`lop-d${l.du ? ' du' : ''}`} onClick={onMo}>
      <span className="l1"><b>{l.ma}</b>{l.gvcn && <span className="gvcn">{t('GVCN {ten}', { ten: l.gvcn })}</span>}</span>
      <span className="du-ph"><Vach a={l.duPhan} b={l.tongPhan} /><span>{t('đủ {a} / {b} phần', { a: l.duPhan, b: l.tongPhan })}</span></span>
      {l.thieu.length > 0 && (
        <span className="thieu-ds">
          {l.thieu.map((p) => (
            <span key={p.khoa}><span className="phan">{p.khoa === 'chung' ? t('Nhận xét chung') : p.ngan}</span><span className="ai">{p.ai.join(', ') || t('Chưa phân công')}</span>
              <span className="em">{t('thiếu {n} HV', { n: p.hv })}</span><span className="qh">{qh}</span></span>
          ))}
        </span>
      )}
    </button>
  );
}

/** Ô trạng thái: chữ + dấu, không chỉ màu (mockup `.tt-o`, lớp web `.bc-tt`). */
const O_TT = { du: ['xong', '✓', 'Xong'], nhap: ['nhap', '✎', 'Nháp'], chua: ['chua', '✕', 'Chưa viết'] } as const;
const OTt = ({ o }: { o: 'du' | 'nhap' | null }) => { const [cls, dau, chu] = O_TT[o ?? 'chua']; return <span className={`bc-tt ${cls}`}><span aria-hidden>{dau}</span>{t(chu)}</span>; };

/** b3 / b375-3: chi tiết một lớp — CÙNG `trangBaoCaoPh` của tab Báo cáo (đợt của lớp trong dòng). ≥ 640 bảng HV × phần; 375 mỗi phần một khối, chỉ HV chưa xong. */
function ChiTietLop({ d, lop, onLui, onDong }: { d: PanelDot; lop: LopDot; onLui: () => void; onDong: () => void }) {
  const { data: b, error, reload } = useApi<TrangBc>(`${duongDot(d.key)}/lop/${lop.id}`, [d.key, lop.id]);
  const ngayHien = useNgayHan();
  const em = b?.em.filter((e) => !e.bo) ?? [];
  const can = (e: TrangBc['em'][number], k: string) => !e.khong[k];
  const tenPhan = (p: TrangBc['phan'][number]) => (p.khoa === 'chung' ? t('Nhận xét chung') : p.ngan);
  const ai = (p: TrangBc['phan'][number]) => p.gv.map((g) => g.ten).join(', ') || t('Chưa phân công');
  const dem = (k: string) => [em.filter((e) => can(e, k) && e.o[k] === 'du').length, em.filter((e) => can(e, k)).length] as const;
  const soKhong = em.filter((e) => b?.phan.every((p) => !can(e, p.khoa))).length;
  return (
    <KhungPanel tieuDe={lop.ma} rong="viec" onDong={onDong} quayLai={{ nhan: dich(d.ten), onClick: onLui }}
      dau={{ loai: t('Việc'), dong2: [lop.gvcn ? t('GVCN {ten}', { ten: lop.gvcn }) : null, t('đủ {a} / {b} phần', { a: lop.duPhan, b: lop.tongPhan })] }}
      chan={{ huy: null, chinh: <Link className="btn min-h-[44px] sm:min-h-0" to={`/hoc-vien/lop/${lop.id}?tab=bao-cao-ph${lop.dot ? `&dot=${encodeURIComponent(lop.dot)}` : ''}`}>{t('Mở tab Báo cáo')} ›</Link> }}>
      <div className="pd flex flex-col gap-3 pt-4">
        {error ? <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /> : !b ? <Skeleton rows={6} /> : <>
          <div className="max-sm:hidden">
            <Bang ten={`${lop.ma} · ${dich(d.ten)}`} khung={false} the375={false} deu khoa={(e) => e.id} hang={em}
              cot={[
                { key: 'ten', nhan: t('Học viên'), phu: `${t('{n} HV', { n: em.length })}${soKhong ? ` · ${t('{n} không cần', { n: soKhong })}` : ''}`, kieu: 'ten', rong: 190 },
                ...b.phan.map((p): CotBang => ({ key: p.khoa, nhan: p.ngan, kieu: 'so', rong: 120, goiY: `${tenPhan(p)} · ${ai(p)} · ${t('hạn {ngay}', { ngay: ngayHien(lop.han) })}` })),
              ]}
              oCua={(e, c) => (c.key === 'ten' ? e.ten : can(e, c.key) ? <OTt o={e.o[c.key]} /> : <span className="bc-tt ko">{t('Không cần')}</span>)}
              cuoi={(
                <tr className="hang-du">
                  <td className="td" data-kieu="ten">{t('Xong')}</td>
                  {b.phan.map((p) => { const [x, c] = dem(p.khoa); return <td key={p.khoa} className="td" data-kieu="so">{x} / {c}</td>; })}
                </tr>
              )} />
          </div>
          {b.phan.map((p) => {
            const [x, c] = dem(p.khoa);
            const con = em.filter((e) => can(e, p.khoa) && e.o[p.khoa] !== 'du');
            return (
              <div key={p.khoa} className="phan-k sm:hidden">
                <div className="pk-dau"><b>{tenPhan(p)}</b><span className={`dem${x === c ? ' tot' : ''}`}>{x} / {c}</span><span className="p2">{ai(p)} · {t('hạn {ngay}', { ngay: ngayHien(lop.han) })}</span></div>
                {con.map((e) => <div key={e.id} className="pk-em"><span>{e.ten}</span><OTt o={e.o[p.khoa]} /></div>)}
                {x === c && <div className="pk-em"><span className="bc-tt xong"><span aria-hidden>✓</span>{t('Đủ {n} HV', { n: c })}</span></div>}
              </div>
            );
          })}
        </>}
      </div>
    </KhungPanel>
  );
}
