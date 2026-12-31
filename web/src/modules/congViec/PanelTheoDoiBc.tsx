import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { boPhanBc, tenOTrong, cotMinhViet, daysBetween, mucTienDo, ngayNgan } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { invalidate } from '../../lib/api.ts';
import { useSession } from '../../lib/session.tsx';
import { nhoBanXem, quenBanXem, useApi } from '../../lib/useApi.ts';
import { DongHan } from '../../ui/DongHan.tsx';
import { ChipHan, DauHan } from '../../ui/Nhan.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { KhungPanel } from '../../ui/KhungPanel.tsx';
import { OHanKhoi, chanViec } from './KhungViecChung.tsx';
import { Bang, type CotBang } from '../../ui/Bang.tsx';
import { useNgayHan } from '../../ui/hanNgan.ts';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { PanelVietBc, nguoiVietPanel, oNay, tenCotBc, type TrangBc } from '../classes/TabBaoCaoPh.tsx';
import { ConTrongBc, useThamKhao } from '../classes/VietBc.tsx';
import { NgaySinh } from '../classes/TenEm.tsx';
import { guiDotBc, lamMoiBaoCaoPh } from '../classes/HopDotBaoCaoPh.tsx';
import { MuiChev } from '../../ui/HangNhom.tsx';
import { lopMuc } from '../../ui/TyLe.tsx';

/** Máy chủ `panelDotBc` (N234 PR-C). */
type PhanThieu = { khoa: string; ngan: string; hv: number; ai: string[] };
type LopDot = { id: number; ma: string; du: boolean; dot: string | null; han: string; gvcn: string | null; duPhan: number; tongPhan: number; thieu: PhanThieu[] };
type PanelDot = { key: string; ten: string; chiNhanh: string | null; han: string; hanRieng: boolean; xong: string | null; thieu: number; homNay: string; lop: LopDot[];
  /** PR-89: dòng sửa hạn được cả lượt (mọi lớp FT) — ngày sớm nhất, hạn tính (khi đang ở hạn đã sửa); null = chỉ xem. */ suaHan: { toiThieu: string; hanGoc: string | null } | null };
/** PR-89: `POST /bao-cao-ph/dot { viec: 'han-dong' }`. */
type HanLop = { classId: number; ma: string; han: string };
type KqHanDong = { truoc: HanLop[]; han: string; boQua: string[]; panel: PanelDot | null };
/** PR-89: hạn là một phần khoá dòng → sửa hạn xong khoá đổi; nơi mở panel (Công việc) đổi theo mà không dựng lại panel. */
export const BaoDoiKhoa = createContext<((tu: string, den: string, han: string) => void) | null>(null);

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
export function PanelTheoDoiBc({ it, onDong, onTiep }: { it: WorkItem; onDong: () => void; onTiep?: (() => void) | null }) {
  const baoKhoa = useContext(BaoDoiKhoa);
  const [khoa, setKhoa] = useState(it.key);
  const { data: d, error, reload } = useApi<PanelDot>(duongDot(khoa), [khoa], { giuCu: true });
  const doiKhoa = (tu: string, key: string, han: string) => { setKhoa(key); baoKhoa?.(tu, key, han); };
  const oHan = useSuaHanDong(d, (tu, p) => { nhoBanXem(duongDot(p.key), p); doiKhoa(tu, p.key, p.han); }, onDong, (o) => (o && o.key !== khoa ? doiKhoa(khoa, o.key, o.han) : reload()));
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
  if (lop && d) return <ChiTietLop d={d} lop={d.lop.find((l) => l.id === lop.id) ?? lop} onLui={() => setLop(null)} onDong={onDong} />;
  const thieu = d?.lop.filter((l) => !l.du) ?? [], du = d?.lop.filter((l) => l.du) ?? [];
  return (
    <KhungPanel tieuDe={ten} rong="viec" onDong={onDong}
      dau={{ loai: t('Việc'), dong2: d ? [t('{n} lớp', { n: d.lop.length }), d.chiNhanh, d.hanRieng ? <span className="text-dim">{t('hạn sửa riêng')}</span> : null] : [],
        han: d?.xong ? <span className="text-[13px] font-semibold text-ok">✓ {t('xong {ngay}', { ngay: ngayNgan(d.xong) })}</span> : undefined }}   // PR-38c: hạn ở khối Phụ trách · Hạn chỉ xem
      chan={chanViec({ onDong, onTiep, trai: d && !d.xong ? <span className="text-dim">{t('Xong khi đủ {n} lớp', { n: d.lop.length })}</span> : undefined })}>
      <div ref={goc} className="pd flex flex-col gap-3 pt-4">
        {oHan && <OHanKhoi>{oHan}</OHanKhoi>}
        {error ? <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /> : !d ? <Skeleton rows={5} /> : <>
          {d.xong ? (
            <div className="bao-xong" role="status"><span aria-hidden>✓</span><span><b>{t('Đủ {n}/{n} lớp', { n: d.lop.length })}</b> · {t('việc tự xong {ngay}', { ngay: ngayNgan(d.xong) })}</span></div>
          ) : null /* PR-85 khung ③ (unslop 20/12): bỏ "n / N lớp đủ" + vạch — nhóm "Thiếu n / N lớp" nói một lần. */}
          {thieu.length > 0 && (
            <div className="ds-lop">
              <div className="ds-lop-dau">{t('Thiếu')} <span className={`so-dem ${!d.xong && d.homNay > d.han ? '!bg-late-bg !text-late' : ''}`}>{thieu.length}/{d.lop.length}</span></div>
              {thieu.map((l) => <DongLop key={l.id} l={l} hanDau={d.han} homNay={d.homNay} onMo={() => moLop(l)} />)}
            </div>
          )}
          {du.length > 0 && (
            <details className="ds-lop gap" open={!thieu.length}>
              <summary className="ds-lop-dau">{t('Đủ')} <span className="so-dem">{du.length}</span><MuiChev noi nho mo={false} cl="ml-auto" /></summary>
              {du.map((l) => <DongLop key={l.id} l={l} hanDau={d.han} homNay={d.homNay} onMo={() => moLop(l)} />)}
            </details>
          )}
        </>}
      </div>
    </KhungPanel>
  );
}

/**
 * PR-89 (N298 ⑧, chủ SP 20/12): ô Hạn của khối đầu sửa hạn MỌI lớp trong dòng — lưu ngay, "✓ Đã lưu · Hoàn tác" tại ô (`DongHan`). Trả null khi dòng chỉ xem.
 * Máy chủ trả luôn panel mới (khoá mới) → không GET thứ hai. `panel` null (dòng rời danh sách theo dõi): đóng panel, Hoàn tác ở thông báo.
 */
function useSuaHanDong(d: PanelDot | null, onPanel: (tu: string, p: PanelDot) => void, onDong: () => void, onTaiLai: (o: { key: string; han: string } | null) => void) {
  const toast = useToast();
  /* Bản đang hiện: đổi hạn liên tiếp chạy trong cùng một lượt `DongHan` (closure cũ) → đọc bản mới nhất ở đây. */
  const nay = useRef(d);
  nay.current = d;
  const con = useRef(true);
  useEffect(() => { con.current = true; return () => { con.current = false; }; }, []);
  /** Các lần sửa trong panel: `cu` = hạn chọn trước lần đó (giá trị `DongHan` đưa lại khi Hoàn tác), `truoc` = hạn trước của từng lớp. */
  const lan = useRef<{ cu: string | null; truoc: HanLop[] }[]>([]);
  /** 409: dòng nay chứa các lớp (khoá cũ có thể không còn) — Tải lại mở dòng đó. */
  const nayO = useRef<{ key: string; han: string } | null>(null);
  if (!d?.suaHan) return null;
  const { hanGoc, toiThieu } = d.suaHan;
  const lamMoi = () => { lamMoiBaoCaoPh(); invalidate('/tong-quan'); };
  const gui = async (than: object) => {
    const r = await guiDotBc<KqHanDong>({ viec: 'han-dong', ...than });
    if (r.boQua.length) toast.push('ok', t('{lop}: hạn đã đổi, giữ nguyên', { lop: r.boQua.slice(0, 3).join(', ') + (r.boQua.length > 3 ? ` +${r.boQua.length - 3}` : '') }));
    return r;
  };
  const luu = async (v: string | null, cu: string | null, hoanTac?: boolean) => {
    const p = nay.current!;
    let than: object = { key: p.key, han: v ?? p.suaHan?.hanGoc ?? p.han, lop: p.lop.map((l) => ({ classId: l.id, ma: l.dot })) };
    const tu = Math.max(lan.current.map((x) => x.cu).lastIndexOf(v), 0);
    if (hoanTac) {
      /* Từ lần sửa đó tới nay: mỗi lớp về hạn ĐẦU TIÊN đã nhớ (đổi liên tiếp chỉ có một Hoàn tác). */
      const ve = new Map<string, HanLop>();
      for (const x of lan.current.slice(tu).flatMap((y) => y.truoc)) if (!ve.has(`${x.classId}|${x.ma}`)) ve.set(`${x.classId}|${x.ma}`, x);
      than = { hoanTac: true, han: p.han, lop: [...ve.values()] };
    }
    const r = await gui(than).catch((e) => { nayO.current = e?.status === 409 ? e.details ?? null : null; if (!con.current) toast.push('error', e?.message ?? t('Không lưu được')); throw e; });
    if (hoanTac) lan.current.length = tu; else lan.current.push({ cu, truoc: r.truoc });
    if (r.panel) { nay.current = r.panel; if (con.current) onPanel(p.key, r.panel); lamMoi(); return; }
    if (con.current) onDong();
    lamMoi();
    if (hoanTac) { toast.push('ok', t('Đã hoàn tác')); return; }
    toast.hoanTac(t('Đã lưu'), () => {
      void gui({ hoanTac: true, han: r.han, lop: r.truoc }).then(() => { lamMoi(); toast.push('ok', t('Đã hoàn tác')); }, (e) => toast.push('error', e?.message ?? t('Không lưu được')));
    }, { key: `bc-han-dong:${p.key}` });
  };
  return <DongHan gon noi toiThieu={toiThieu} han={d.han} hanMacDinh={hanGoc} hanChon={hanGoc ? d.han : null} xong={!!d.xong} suaDuoc onLuu={luu} onTaiLai={() => onTaiLai(nayO.current)} />;
}

function DongLop({ l, hanDau, homNay, onMo }: { l: LopDot; /** Hạn ở đầu panel — lớp cùng hạn không ghi lại ở từng phần. */ hanDau: string | null; homNay: string; onMo: () => void }) {
  const ngayHien = useNgayHan();
  const n = daysBetween(homNay, l.han);
  /* N292 ② + N308 + Q1 (21/12): hạn = NGÀY tô màu — không "còn / quá n ngày", không biểu tượng. */
  const muc = n < 0 ? 'qua' : n <= 2 ? 'sap' : 'xa';
  const qh = <span className={muc === 'qua' ? 'xau' : muc === 'sap' ? 'gan' : undefined}><DauHan muc={muc} />{t('hạn {ngay}', { ngay: ngayHien(l.han) })}</span>;
  return (
    <button type="button" data-lop={l.id} className={`lop-d${l.du ? ' du' : ''}`} onClick={onMo}>
      <span className="l1"><b>{l.ma}</b>{l.gvcn && <span className="gvcn">{t('GVCN {ten}', { ten: l.gvcn })}</span>}</span>
      <span className="du-ph"><Vach a={l.duPhan} b={l.tongPhan} /><span className={lopMuc(mucTienDo(l.duPhan, l.tongPhan, homNay > l.han))}>{t('đủ {a}/{b} phần', { a: l.duPhan, b: l.tongPhan })}</span></span>
      {l.thieu.length > 0 && (
        <span className="thieu-ds">
          {l.thieu.map((p) => (
            <span key={p.khoa}><span className="phan">{p.khoa === 'chung' ? t('Nhận xét chung') : p.ngan}</span><span className="ai">{p.ai.join(', ') || t('Chưa phân công')}</span>
              <span className="em">{t('thiếu {n} HV', { n: p.hv })}</span>{l.han !== hanDau && <span className="qh">{qh}</span>}</span>
          ))}
        </span>
      )}
    </button>
  );
}

/** Ô trạng thái: chữ + dấu, không chỉ màu (mockup `.tt-o`, lớp web `.bc-tt`). */
const O_TT = { du: ['xong', '✓', 'Xong'], nhap: ['nhap', '✎', 'Nháp'], chua: ['chua', '✕', 'Chưa viết'] } as const;
const OTt = ({ o }: { o: 'du' | 'nhap' | null }) => { const [cls, dau, chu] = O_TT[o ?? 'chua']; return <span className={`bc-tt ${cls}`}><span aria-hidden>{dau}</span>{t(chu)}</span>; };

/**
 * b3 / b375-3: chi tiết một lớp — CÙNG `trangBaoCaoPh` của tab Báo cáo (đợt của lớp trong dòng). ≥ 640 bảng HV × phần; 375 mỗi phần một khối, chỉ HV chưa xong.
 * N324: người viết hộ được (Admin, Head) bấm ô → CÙNG panel đổi sang form viết của tab Báo cáo; "‹ {lớp}" về đúng ô, đúng chỗ cuộn.
 */
function ChiTietLop({ d, lop, onLui, onDong }: { d: PanelDot; lop: LopDot; onLui: () => void; onDong: () => void }) {
  const toiId = useSession().session?.user?.id ?? null;
  const { data: b, error, reload } = useApi<TrangBc>(`${duongDot(d.key)}/lop/${lop.id}`, [d.key, lop.id]);
  const ngayHien = useNgayHan();
  const goc = useRef<HTMLDivElement>(null);
  const cuon = useRef<{ top: number; o: string } | null>(null);
  const [mo, setMo] = useState<{ phan: string; em: number } | null>(null);
  const tk = useThamKhao(lop.id, mo && lop.dot);
  /** Ô vừa lưu trong panel viết (`{em}:{phần}`) — bảng đổi ngay, không chờ tải lại. */
  const [doi, setDoi] = useState<Record<string, 'du' | 'nhap' | null>>({});
  useLayoutEffect(() => {
    if (mo || !cuon.current || !goc.current) return;
    const k = khungCuon(goc.current);
    if (k) k.scrollTop = cuon.current.top;
    goc.current.querySelector<HTMLElement>(`[data-o="${cuon.current.o}"]`)?.focus({ preventScroll: true });
    cuon.current = null;
  }, [mo]);
  const em = (b?.em.filter((e) => !e.bo) ?? []).map((e) => ({ ...e, o: Object.fromEntries((b?.phan ?? []).map((p) => [p.khoa, oNay(doi, e, p.khoa)])) }));
  const can = (e: TrangBc['em'][number], k: string) => !e.khong[k];
  const tenPhan = (p: { khoa: string; ngan: string }) => (p.khoa === 'chung' ? t('Nhận xét chung') : p.ngan);
  const dem = (k: string) => [em.filter((e) => can(e, k) && e.o[k] === 'du').length, em.filter((e) => can(e, k)).length] as const;
  const soKhong = em.filter((e) => b?.phan.every((p) => !can(e, p.khoa))).length;
  const moO = (phan: string, id: number) => {
    cuon.current = { top: khungCuon(goc.current)?.scrollTop ?? 0, o: `${id}:${phan}` };
    setMo({ phan, em: id });
  };
  const boPhan = b?.lop.bo ?? boPhanBc(b?.lop.ct ?? null) ?? [];
  const phanViet = mo && boPhan.find((x) => x.khoa === mo.phan);
  const conTrong = em.map((e) => ({ id: e.id, ten: e.ten, o: boPhan.filter((p) => e.trong?.[p.khoa]).map((p) => `${tenPhan(p)}: ${tenOTrong(p, e.trong![p.khoa]).join(', ')}`).join(' · ') })).filter((e) => e.o);
  if (b && mo && phanViet && lop.dot) {
    const cot = b.phan.find((p) => p.khoa === mo.phan)!;
    return <PanelVietBc key={mo.phan} lopId={lop.id} lopMa={lop.ma} dot={lop.dot} phan={phanViet} emDau={mo.em} {...nguoiVietPanel(b, cot, lop.id, toiId)} tk={tk}
      onDoi={(sid, o) => { quenBanXem('/bao-cao-ph/theo-doi'); setDoi((x) => ({ ...x, [`${sid}:${mo.phan}`]: o })); }}
      phanTiep={b.phan.filter((p) => p.khoa !== mo.phan && (b.vietHo || cotMinhViet(p))).map((p) => ({ khoa: p.khoa, ten: p.ten, thieu: em.filter((e) => can(e, p.khoa) && e.o[p.khoa] !== 'du').map((e) => e.id) })).filter((p) => p.thieu.length)}
      onPhanTiep={(k, id) => setMo({ phan: k, em: id })} onDong={onDong}
      onLui={() => { setMo(null); if (Object.keys(doi).length) invalidate('/bao-cao-ph/theo-doi'); }} />;
  }
  return (
    <KhungPanel tieuDe={lop.ma} rong="viec" onDong={onDong} quayLai={{ nhan: dich(d.ten), onClick: onLui }}
      dau={{ loai: t('Việc'), dong2: [lop.gvcn ? t('GVCN {ten}', { ten: lop.gvcn }) : null, <span className={lopMuc(mucTienDo(lop.duPhan, lop.tongPhan, d.homNay > lop.han))}>{t('đủ {a}/{b} phần', { a: lop.duPhan, b: lop.tongPhan })}</span>] }}
      chan={{ chinh: <Link className="btn min-h-[44px] sm:min-h-0" to={`/hoc-vien/lop/${lop.id}?tab=bao-cao-ph${lop.dot ? `&dot=${encodeURIComponent(lop.dot)}` : ''}`}>{t('Mở tab Báo cáo')} ›</Link> }}>
      <div ref={goc} className="pd flex flex-col gap-3 pt-4">
        <OHanKhoi><ChipHan loai="viec-van-hanh" han={d.han} /></OHanKhoi>
        {error ? <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /> : !b ? <Skeleton rows={6} /> : <>
          {/* Đủ sáu phần trong panel (727 px ở 1280): đệm ô phần 4 px, cột phần ≈ 91 vừa "✕ Chưa viết"; tên người dài xuống dòng. */}
          <div className="max-sm:hidden [&_:is(th,td)[data-kieu=so]:last-child]:!pr-2 [&_:is(th,td)[data-kieu=so]]:!px-1 [&_th]:!whitespace-normal">
            <Bang ten={`${lop.ma} · ${dich(d.ten)}`} khung={false} the375={false} deu khoa={(e) => e.id} hang={em}
              cot={[
                { key: 'ten', nhan: t('Học viên'), phu: `${t('{n} HV', { n: em.length })}${soKhong ? ` · ${t('{n} không cần', { n: soKhong })}` : ''}`, kieu: 'ten', rong: 160 },
                ...b.phan.map((p): CotBang => ({ key: p.khoa, nhan: tenPhan(p), kieu: 'so', rong: 90, phu: `${tenCotBc(p).replaceAll(', ', ',\n')}\n${p.khoa === 'chung' && p.nguoi.every((n) => p.gv.some((g) => g.id === n.id)) ? `${t('GVCN')}\n` : ''}${ngayHien(lop.han)}` })),
              ]}
              oCua={(e, c) => (c.key === 'ten' ? <>{e.ten}<NgaySinh dob={e.dob} /></> : !can(e, c.key) ? <span className="bc-tt ko">{t('Không cần')}</span>
                : b.vietHo || b.phan.some((p) => p.khoa === c.key && cotMinhViet(p)) ? (
                  <button type="button" data-o={`${e.id}:${c.key}`} aria-label={`${e.ten} · ${c.nhan} · ${t(O_TT[e.o[c.key] ?? 'chua'][2])}`} onClick={() => moO(c.key, e.id)}
                    className="-mx-1 inline-flex min-h-[32px] appearance-none items-center rounded-lg border-0 bg-transparent px-1 hover:bg-[color:var(--accent-soft)]"><OTt o={e.o[c.key]} /></button>
                ) : <OTt o={e.o[c.key]} />)}
              cuoi={(
                <tr className="hang-du">
                  <td className="td" data-kieu="ten">{t('Xong')}</td>
                  {b.phan.map((p) => { const [x, c] = dem(p.khoa); return <td key={p.khoa} className="td" data-kieu="so"><span className={lopMuc(mucTienDo(x, c, d.homNay > lop.han))}>{x}/{c}</span></td>; })}
                </tr>
              )} />
          </div>
          <ConTrongBc ds={conTrong} />
          {b.phan.map((p) => {
            const [x, c] = dem(p.khoa);
            const con = em.filter((e) => can(e, p.khoa) && e.o[p.khoa] !== 'du');
            return (
              <div key={p.khoa} className="phan-k sm:hidden">
                <div className="pk-dau"><b>{tenPhan(p)}</b><span className={`dem ${lopMuc(mucTienDo(x, c, d.homNay > lop.han))}`}>{x}/{c}</span><span className="p2">{tenCotBc(p)} · {t('hạn {ngay}', { ngay: ngayHien(lop.han) })}</span></div>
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
