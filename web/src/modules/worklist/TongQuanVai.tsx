import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../../lib/useApi.ts';
import { useKhungUrl } from '../../lib/quayLai.ts';
import { invalidate } from '../../lib/api.ts';
import { useSession } from '../../lib/session.tsx';
import { useDemYeuCau, useSoViecCuaToi } from '../../lib/viecCuaToi.ts';
import { Card, ErrorState, Skeleton } from '../../ui/ui.tsx';
import { Bang, type CotBang } from '../../ui/Bang.tsx';
import { VUNG_BAM_SO } from '../../ui/SoLieu.tsx';
import { OSo } from '../../ui/OSo.tsx';
import { CHIP_SOS, CHIP_VUONG, DauQuaHan, GioHan, LOP_MUC_HAN, lopSos } from '../../ui/Nhan.tsx';
import { DauViecCongViec, KhungPanel, QuayLaiPanel } from '../../ui/KhungPanel.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { PanelViec } from '../congViec/PanelViec.tsx';
import { HopChoDuyet } from '../duyet/HopChoDuyet.tsx';
import type { WorkItem } from './WorkList.tsx';
import { PhanTram, ChuaCoDl, denViecToi, kyChu, thamSoTq, type TongQuanV5Data } from './TongQuanV5.tsx';
import { useDienThoai } from '../../ui/TheDong.tsx';
import { useCnLamHead } from '../../ui/chiNhanhMacDinh.ts';
import {
  chuaCoPhuongAn, laViec, mucHan, ngay, phamViChoDuyet, tenMonNgan, tuanLich, loaiTq, maTranLop, nhanLoaiTq, duongNguoiQuaHan, nhanVaiNguoi, nhomTheoGv, quaHanCuaGv, locCongViecCua, CHUONG_TRINH_LABEL, type BuocThieu, type CotLop, type HangLop, type KhoaChip, type TheYeuCauDto,
} from '@shared/domain/index.ts';
import { dich, donViHv, t } from '@shared/i18n/index.ts';
import { lamTaiCho } from '../congViec/lamTaiCho.ts';

/**
 * NHẸ HƠN PR-3 — TỔNG QUAN "Hôm nay có gì bất thường?" (mockup `thiet-ke/v23/tong-quan.html` T1–T4 + đặc tả 2026-11-22 mục 3, 6.1–6.3).
 * Hàng "Cần xử lý" theo vai · khối chính (Giáo viên ‖ Chờ duyệt · Lớp cần chú ý ‖ Tình hình). Ô số = panel TẠI CHỖ đúng danh sách tạo ra số; "›" = đổi trang.
 * Nguồn (đo trên bản chép thật, mô tả PR — PTA rà #2002 Turso): MỘT GET `/tong-quan/v5?gon=1&kemViec=1` — SOS / Tình hình (cùng hàm Phân tích, bỏ tập trang
 * không hiện) + `viec` = CHÍNH `dong` Công việc "Tất cả" (`myWork` nguoi=tat-ca) trong cùng request (lượt / điểm đọc một lần); CX: badge `/my-work`.
 */
type Dong = WorkItem & { lamThay?: boolean };
type ViecTatCa = { dong: Dong[] };

const congViec = (q: string) => `/cong-viec?nguoi=tat-ca${q ? `&${q}` : ''}`;

/** Hạn ở Tổng quan (chủ SP 24/11): CHỈ ngày dd/mm/yyyy tô theo `mucHan` — không "quá hạn n ngày", không nền. */
function NgayHan({ han, gio }: { han: string; /** N326 */ gio?: string | null }) {
  const { homNay, gioNay } = useNgayNghiepVu();
  const muc = homNay ? mucHan(han, homNay, gio, gioNay) : 'xa';
  return <span className={`whitespace-nowrap text-[13px] tabular-nums ${LOP_MUC_HAN[muc]}`}>{muc === 'qua' && <DauQuaHan />}{ngay(han)}<GioHan gio={gio} /></span>;
}

/* ───────────── Ô "Cần xử lý" ───────────── */

/**
 * Ô: tên · số to · MỘT dòng phụ. Số > 0: cả ô là nút (panel tại chỗ) hoặc link ("›" ở tên = đổi trang). 0 → viền đứt "✓ không có", không bấm.
 * `do`: số là quá hạn / SOS — chữ đỏ + dấu ⚠ (không chỉ màu).
 */
function OCan({ ten, so, phu, onBam, to, o, nguy }: { ten: string; so: number | null; phu?: ReactNode; onBam?: () => void; to?: string;
  /** Ô dùng `OSo` (panel máy chủ): truyền nút số làm con. */ o?: ReactNode; nguy?: boolean }) {
  const lop = 'card flex min-h-[96px] flex-col gap-1 px-4 py-3.5 text-left';
  if (so === 0) {
    return (
      <div className={`${lop} border-dashed`} style={{ borderColor: 'var(--line-strong)' }}>
        <span className="text-sm font-semibold text-dim">{ten}</span>
        <span className="text-[26px] font-bold leading-none text-ok" aria-hidden>✓</span>
        <span className="text-[13px] text-dim">{t('không có')}</span>
      </div>
    );
  }
  const soChu = <span className={`text-[26px] font-bold leading-none tabular-nums ${nguy ? 'text-late' : 'text-slate-100'}`}>{so ?? '…'}</span>;
  /* K1-20: ô có `o` (số mở panel tại chỗ) + `to` → chỉ TÊN là link "›" đổi trang; số vẫn mở tại chỗ (luật: ô số = tại chỗ, "›" = đổi trang). */
  const tenO = o && to ? <Link to={to} className="self-start text-sm font-semibold text-slate-100 di-trang">{ten} ›</Link>
    : <span className="text-sm font-semibold text-slate-100">{ten}{to && so ? ' ›' : ''}</span>;
  const than = <>{tenO}{o ?? soChu}{phu && <span className="text-[13px] text-dim">{phu}</span>}</>;
  if (to && so && !o) return <Link to={to} className={`${lop} ca-o no-underline hover:border-[color:var(--accent)]`}>{than}</Link>;
  if (onBam && so) return <button type="button" onClick={onBam} className={`${lop} ca-o w-full cursor-pointer hover:border-[color:var(--accent)]`} aria-label={`${ten}: ${so}`}>{than}</button>;
  return <div className={`${lop} ${o ? 'ca-o' : ''}`}>{than}</div>;
}
const HangO = ({ children, n }: { children: ReactNode; n: number }) => (
  <div data-hd="tq-can-xu-ly" className={`grid grid-cols-2 gap-4 ${n >= 4 ? 'lg:grid-cols-4' : n === 3 ? 'lg:grid-cols-3' : ''} max-lg:[&>*:last-child:nth-child(odd)]:col-span-2`}>{children}</div>
);
/** Đợt 77e (mẫu v80/tong-quan): ô "Việc của tôi" — số của menu Công việc (khung App đã tải), cả ô mở đúng danh sách đó. */
function OViecToi() {
  const viec = useSoViecCuaToi(), nav = useSession().session?.nav;
  if (!nav?.workSupport) return null;
  return <OCan ten={t('Việc của tôi')} so={viec?.viec ?? null} to={nav.work ? denViecToi(nav) : undefined}
    phu={!viec ? undefined : viec.viecQuaHan ? <b className="font-semibold tabular-nums text-late">{t('{n} quá hạn', { n: viec.viecQuaHan })}</b> : t('không việc quá hạn')} />;
}
/** Số cạnh tên bảng, bấm mở cả danh sách tại chỗ. */
const NutSoDau = ({ onBam, children }: { onBam: () => void; children: ReactNode }) => (
  <button type="button" onClick={onBam} className={`${VUNG_BAM_SO} cursor-pointer rounded border-0 bg-transparent p-0 text-[13px] font-medium tabular-nums text-dim hover:text-slate-100 tai-cho`}>{children}</button>
);
const KHONG_VIEC: Dong[] = [], KHONG_LOP: HangLop<Dong>[] = [];

/* ───────────── Panel danh sách việc (ô số → đúng việc tạo ra số) ───────────── */

/** Dòng panel: "em / lớp · việc" — tiêu đề máy chủ đã có tên em thì không ghi lại. */
const tenDong = (x: Dong) => { const td = dich(x.tieuDe); const ai = x.studentName || x.classCode; return ai && !td.includes(ai) ? `${ai} · ${td}` : td; };
export type NhomPanel = { khoa: string; ten: ReactNode; viec: Dong[] };
/* `onDaLam` là "vừa lưu", chưa chắc việc đã xong: dòng vừa lưu ẩn tới khi có bản dữ liệu mới (vật khác), bản đó còn việc thì dòng hiện lại. */
export function useAnViecXong(ds: NhomPanel[]): [NhomPanel[], (x: Dong) => void] {
  const [an, setAn] = useState<ReadonlySet<Dong>>(new Set());
  return [an.size ? ds.map((g) => ({ ...g, viec: g.viec.filter((x) => !an.has(x)) })).filter((g) => g.viec.length) : ds, (x) => setAn((s) => new Set(s).add(x))];
}
/**
 * Panel tại chỗ: nhóm (GV / lớp) → dòng "lớp / em · việc · hạn (quá hạn n ngày)". Bấm dòng → `PanelViec` THAY nội dung panel (‹ quay lại danh sách,
 * không panel chồng panel). Việc của người khác: mở thẳng khi máy chủ cho làm (`lamThay`, N64; bcph 30/11 không dải), lưới điểm (quyền từng ô),
 * hoặc việc chưa ai giữ; còn lại → Công việc mở đúng việc (tóm tắt chỉ đọc ở đó).
 * Đợt 71c (K1-L02, L09): `nhom` là bản sống của trang; việc vừa xong rời danh sách ngay, số ở đầu tính lại. Quay lại thì cuộn đúng dòng vừa mở (dòng đã xong: dòng kế).
 */
function PanelDsViec({ tieuDe, phu, nhom: nhomSong, chan, onDong }: MoPanel & { onDong: () => void }) {
  const [mo, setMo] = useState<Dong | null>(null);
  const [nhom, anViec] = useAnViecXong(nhomSong);
  const daLam = () => { if (mo) anViec(mo); coDoi.current = true; invalidate('/my-work'); invalidate('/tong-quan'); };
  const coDoi = useRef(false), thuTu = useRef<string[]>([]), ve = useRef<string | null>(null);
  const moDong = (x: Dong) => { thuTu.current = nhom.flatMap((g) => g.viec).map((y) => y.key); ve.current = x.key; setMo(x); };
  const veDs = () => { if (coDoi.current) { coDoi.current = false; invalidate('/tong-quan'); } setMo(null); };   // đã làm rồi Hoàn tác trong panel: đọc lại một lần
  const khung = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (mo || !ve.current) return undefined;
    const i = thuTu.current.indexOf(ve.current), con = new Set(nhom.flatMap((g) => g.viec).map((x) => x.key));
    const dich1 = [...thuTu.current.slice(i), ...thuTu.current.slice(0, i).reverse()].find((k) => con.has(k));
    ve.current = null;
    if (!dich1) return undefined;
    const h = setTimeout(() => {   // sau khi khung vẽ xong đầu, chân và nhận con trỏ
      const o = khung.current?.querySelector<HTMLElement>(`[data-viec="${CSS.escape(dich1)}"]`);
      o?.scrollIntoView({ block: 'center' }); o?.focus({ preventScroll: true });
    }, 60);
    return () => clearTimeout(h);
  }, [mo]);   // eslint-disable-line react-hooks/exhaustive-deps -- chỉ lúc quay lại danh sách
  if (mo) {
    const cuaNguoiKhac = !mo.mine && mo.ownerId !== null;   // bcph 30/11: Phụ trách ở trường bình thường, không nhãn / dải "làm thay"
    return (
      <QuayLaiPanel.Provider value={{ nhan: tieuDe, onClick: veDs }}>
        <DauViecCongViec.Provider value={{ loai: t('Việc'), nguoiLam: cuaNguoiKhac ? mo.owner : null }}>
          <PanelViec key={mo.key} it={mo} onDong={onDong} onDaLam={daLam} onTiep={null} />
        </DauViecCongViec.Provider>
      </QuayLaiPanel.Provider>
    );
  }
  /* XM KC-2 (N88, N126 ⑬): như Công việc — MỌI việc làm tại chỗ được (`lamTaiCho`) mở CÙNG panel thật — không còn xét `lamThay`; không quyền thì panel chỉ đọc / máy chủ chặn khi lưu (không còn đưa sang trang Công việc). */
  const moDuoc = (x: Dong) => lamTaiCho(x) || x.group === 'score';
  return (
    <KhungPanel rong="viec" tieuDe={tieuDe} phu={phu(nhom)} onDong={onDong}
      chan={{ huy: null, chinh: <Link to={chan.to} className="btn min-h-[44px] sm:min-h-[36px]">{chan.nhan} ›</Link> }}>
      <div ref={khung} className="-mx-1 flex flex-col gap-3">
        {!nhom.length && <p className="m-0 px-3.5 py-6 text-sm text-dim">{t('✓ Không còn việc')}</p>}
        {nhom.map((g) => (
          <section key={g.khoa} className="overflow-hidden rounded-lg border" style={{ borderColor: 'var(--line)' }}>
            <h3 className="m-0 flex items-baseline gap-2 border-b px-3.5 py-2.5 text-base font-bold text-slate-100" style={{ borderColor: 'var(--line)', background: 'var(--surface-2)' }}>
              {g.ten}<span className={`text-[13px] font-semibold ${g.viec.every((x) => x.urgency === 'overdue') ? 'text-late' : 'text-dim'}`}>{t('{n} việc', { n: g.viec.length })}</span>
            </h3>
            <ul className="m-0 list-none p-0">
              {g.viec.map((x) => {
                /* Nhóm đã là tên lớp thì dòng KHÔNG nhắc lại "Lớp MB FT 101 ·" ở đầu (không chữ lặp đề mục). */
                const [dau, ...con] = tenDong(x).split(' · ');
                const tenDong1 = x.classCode && g.ten === x.classCode && con.length && dau.includes(x.classCode) ? con.join(' · ') : tenDong(x);
                const loai = nhanLoaiTq(loaiTq(x));   // K1-17: tên dòng đã có loại ("Trao đổi với PH") thì dòng phụ không nhắc lại
                const chu = (
                  <>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-slate-100">{tenDong1}</span>
                      <span className="block text-[13px] text-dim">{[tenDong1.toLowerCase().includes(loai.toLowerCase()) ? null : loai, x.studentName && g.ten !== x.classCode && !tenDong(x).includes(x.classCode ?? '') ? x.classCode : null, x.soBai ? t('thiếu {n} bài', { n: x.soBai }) : null].filter(Boolean).join(' · ')}</span>
                    </span>
                    {x.due && <span className="shrink-0 text-right"><NgayHan han={x.due} gio={x.gio} /></span>}
                  </>
                );
                const lop = 'flex min-h-[48px] w-full items-center justify-between gap-3 border-t px-3.5 py-2 text-left first:border-t-0 hover:bg-[color:var(--accent-soft)]';
                return (
                  <li key={x.key} className="border-t first:border-t-0" style={{ borderColor: 'var(--line)' }}>
                    {moDuoc(x) ? <button type="button" data-viec={x.key} className={`${lop} cursor-pointer border-0 bg-transparent`} onClick={() => moDong(x)}>{chu}</button>
                      : <Link to={congViec(`viec=${encodeURIComponent(x.key)}`)} className={`${lop} border-0 no-underline`}>{chu}</Link>}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </KhungPanel>
  );
}

/* ───────────── Khối Giáo viên (Head / Quản trị) ───────────── */

const TOI_DA_LOAI = 2;
const COT_GV: readonly CotBang[] = [
  /* K1-13: cột Loại co giãn (chip "+n" không rơi dòng riêng), cột Người 36 % bề ngang (`index.css`, `tq-gv`): tên và nhãn vai cùng dòng. */
  { key: 'gv', nhan: t('Người'), kieu: 'ten', rong: 240 }, { key: 'qh', nhan: t('Quá hạn'), kieu: 'so', rong: 88 }, { key: 'loai', nhan: t('Loại'), kieu: 'chu', linhHoat: true },
];
function LoaiGv({ loai, onLoai }: { loai: [string, number][]; onLoai: (k: string) => void }) {
  const [het, setHet] = useState(false);
  const hien = het ? loai : loai.slice(0, TOI_DA_LOAI);
  return (
    <span className={`flex flex-wrap items-center gap-x-1 gap-y-1 text-sm ${het ? '' : 'sm:flex-nowrap'}`}>
      {hien.map(([k, n], i) => (
        <span key={k} className={`inline-flex items-center whitespace-nowrap ${!het && i === hien.length - 1 ? 'sm:min-w-0' : 'shrink-0'}`}>
          {i > 0 && <span className="px-1 text-faint" aria-hidden>·</span>}
          <button type="button" onClick={() => onLoai(k)} className={`${VUNG_BAM_SO} cursor-pointer max-w-full rounded border-0 bg-transparent px-0.5 text-slate-200 tai-cho`} title={`${n} ${nhanLoaiTq(k)}`}>
            <span className="block truncate"><b className="tabular-nums text-slate-100">{n}</b> {nhanLoaiTq(k)}</span>
          </button>
        </span>
      ))}
      {!het && loai.length > TOI_DA_LOAI && (
        <button type="button" onClick={() => setHet(true)} className={`${CHIP_VUONG} ${VUNG_BAM_SO} ml-1 shrink-0 cursor-pointer bg-transparent text-dim hover:text-slate-100`}
          aria-label={t('Thêm {n} loại', { n: loai.length - TOI_DA_LOAI })}>+{loai.length - TOI_DA_LOAI}</button>
      )}
    </span>
  );
}

/** Tên người ở "Người quá hạn": máy chủ không ghi tên việc của chính người xem (J7) → lấy tên trong phiên. */
function useTenNguoi() {
  const { session } = useSession();
  return (g: { owner: string | null; ownerId: number | null }) =>
    g.owner ?? (g.ownerId === null ? t('Chưa có người phụ trách') : g.ownerId === session?.user?.id ? session.user.fullName : `#${g.ownerId}`);
}
/** K1-02 (chủ SP 17/12): nhãn vai cạnh tên — "GV" · "TVV" · "CX · Admin"… */
function ChipVai({ g }: { g: { viec: readonly Dong[] } }) {
  const vai = nhanVaiNguoi(g.viec[0]?.ownerVai);
  return vai ? <span className={`${CHIP_VUONG} text-dim`}>{vai.split(' · ').map((v) => dich(v)).join(' · ')}</span> : null;
}
type MoPanel = { tieuDe: string; phu: (nhom: NhomPanel[]) => ReactNode; nhom: NhomPanel[]; chan: { to: string; nhan: string } };
const soViec = (nhom: NhomPanel[]) => nhom.reduce((s, g) => s + g.viec.length, 0);
/**
 * Đợt 71c (K1-L02, L23): khung đang mở = khoá trên URL (`?khung-tq=`), nội dung dựng lại từ dữ liệu trang mỗi lần vẽ:
 * `qh` mọi người quá hạn · `qh.{id}` một người · `qh.{id}.{loại}` · `lop.{id}.{cột}` · `hop`, `hop.{id}` buổi họp chờ kết quả (CX). Hết việc thì giữ tên khung, danh sách rỗng.
 */
const khoaQh = (ownerId: number | null, loai?: string) => ['qh', ownerId ?? 0, loai].filter((x) => x !== undefined).join('.');
export function useKhungTq(khoa: string | null, quaHan: Dong[], hang: HangLop<Dong>[], hop: Dong[] = KHONG_VIEC): MoPanel | null {
  const ten = useTenNguoi(), cu = useRef<{ khoa: string; p: MoPanel } | null>(null);
  const [loai, id, ...con] = (khoa ?? '').split('.'), phan = con.join('.');
  let p: MoPanel | null = null;
  if (loai === 'qh' && !id) {
    p = { tieuDe: t('Người quá hạn'), phu: (n) => t('{n} người · {m} việc', { n: n.filter((g) => g.khoa !== 'null').length, m: soViec(n) }),
      nhom: nhomTheoGv(quaHan).map((g) => ({ khoa: String(g.ownerId), ten: <>{ten(g)}<ChipVai g={g} /></>, viec: g.viec })),
      chan: { to: congViec(''), nhan: t('Công việc "Tất cả"') } };   // K1-02 / K1-03: cùng nguồn "Tất cả" (việc của chính người xem cũng đếm)
  } else if (loai === 'qh') {
    const g = nhomTheoGv(quaHan).find((x) => (x.ownerId ?? 0) === Number(id)), viec = g?.viec.filter((x) => !phan || loaiTq(x) === phan) ?? [];
    if (g) p = { tieuDe: phan ? `${ten(g)} · ${nhanLoaiTq(phan)}` : ten(g), phu: (n) => t('{n} việc quá hạn', { n: soViec(n) }), nhom: viec.length ? [{ khoa: String(g.ownerId), ten: ten(g), viec }] : [],
      chan: { to: `/cong-viec?nguoi=${g.ownerId ?? 'gv'}`, nhan: t('Việc của {ten}', { ten: ten(g) }) } };   // K1-02: người có thể là TVV / CX — không ghi "Của GV"
  } else if (loai === 'hop') {
    const nhom = nhomTheoGv(hop).filter((g) => !id || (g.ownerId ?? 0) === Number(id));
    if (!id || nhom.length) p = { tieuDe: id ? `${ten(nhom[0])} · ${t('Meeting chờ kết quả')}` : t('Meeting chờ kết quả'), phu: (n) => t('{n} buổi', { n: soViec(n) }), nhom: nhom.map((g) => ({ khoa: String(g.ownerId), ten: <>{ten(g)}<ChipVai g={g} /></>, viec: g.viec })),
      chan: { to: congViec('loai=meeting_ket_qua'), nhan: t('Công việc · Kết quả meeting') } };
  } else if (loai === 'lop') {
    const h = hang.find((x) => x.classId === Number(id)), c = phan as CotLop, o = h?.o[c];
    if (h && o) p = { tieuDe: `${h.classCode} · ${NHAN_COT[c]}`, phu: (n) => DON_VI[c](soViec(n) === o.viec.length ? o.so || soViec(n) : soViec(n)), nhom: [{ khoa: `${h.classId}:${c}`, ten: h.classCode, viec: o.viec }],
      chan: { to: congViec(locCongViecCua(c, o.viec)), nhan: t('Công việc · {loai}', { loai: NHAN_COT[c] }) } };
  }
  if (!p && khoa && cu.current?.khoa === khoa) p = { ...cu.current.p, nhom: [] };
  if (p && khoa) cu.current = { khoa, p };
  return p;
}
function KhoiGiaoVien({ quaHan, tenCn, onMo }: { quaHan: Dong[]; tenCn: ((id: number | null | undefined) => string | null) | null; onMo: (khoa: string) => void }) {
  const [hetGv, setHetGv] = useState(false);
  const nhom = useMemo(() => nhomTheoGv(quaHan), [quaHan]);
  const tenGv = useTenNguoi();
  const hien = hetGv ? nhom : nhom.slice(0, 6);
  const an = nhom.slice(hien.length);
  const anGv = an.filter((g) => g.ownerId !== null).length;
  const lopCua = (ds: Dong[]) => [...new Set(ds.map((x) => x.classCode).filter(Boolean))].slice(0, 3).join(' · ');
  const nav = useSession().session?.nav, moViec = !!(nav?.workOps || nav?.workCx || nav?.workChamDiem);
  const tenO = (g: (typeof nhom)[number], den: string | null) => (den ? <Link to={den} className="ten-ho-so font-semibold">{tenGv(g)}</Link> : <span className="font-semibold">{tenGv(g)}</span>);
  const tenGvO = (g: (typeof nhom)[number]) => (g.ownerId ? <span className="mb-0.5 inline-flex flex-wrap items-center gap-x-1.5">{tenO(g, duongNguoiQuaHan(g.ownerId, g.viec[0]?.ownerVai, moViec))}<ChipVai g={g} /></span>
    : <button type="button" onClick={() => moGv(g)} className="cursor-pointer border-0 bg-transparent p-0 text-left font-semibold italic text-dim hover:text-slate-100">{tenGv(g)}</button>);
  const soGvO = (g: (typeof nhom)[number]) => (
    <button type="button" onClick={() => moGv(g)} className={`${VUNG_BAM_SO} cursor-pointer rounded border-0 bg-transparent px-2 text-sm font-semibold tabular-nums text-late tai-cho`}
      aria-label={t('{ten}: {n} việc quá hạn', { ten: tenGv(g), n: g.viec.length })}>{g.viec.length}</button>
  );
  const moGv = (g: (typeof nhom)[number], loai?: string) => onMo(khoaQh(g.ownerId, loai));
  return (
    <Card bodyClass="p-0" className="h-full"
      title={<span className="inline-flex flex-wrap items-baseline gap-x-2">{t('Người quá hạn')}
        {nhom.length > 0 && <NutSoDau onBam={() => onMo('qh')}>{t('{n} người · {m} việc', { n: nhom.filter((g) => g.ownerId !== null).length, m: quaHan.length })}</NutSoDau>}</span>}>
      {!nhom.length ? <p className="m-0 px-4 py-6 text-sm text-dim">{t('Không ai có việc quá hạn.')}</p> : (
        <div data-hd="tq-gv">
          {/* 375 (mockup T1b): `theRieng` — mỗi GV một dòng: tên · số quá hạn bên phải, loại dòng dưới. */}
          <Bang ten={t('Người quá hạn')} cot={COT_GV} hang={hien} khoa={(g) => String(g.ownerId)} khung={false}
            oCua={(g, c) => (c.key === 'gv' ? tenGvO(g) : c.key === 'qh' ? soGvO(g) : <LoaiGv loai={g.loai} onLoai={(k) => moGv(g, k)} />)}
            phuCua={(g, c) => (c.key === 'gv' ? [lopCua(g.viec), tenCn?.(g.viec[0].cn)].filter(Boolean).join(' · ') : null)}
            theRieng={(g) => (
              <>
                {/* 375 gọn (~48 px, mockup T1b): tên + số một hàng, loại ngay dưới; vùng chạm 44 px bằng lớp phủ `VUNG_BAM_SO` (không đội cao hàng). */}
                <div className="flex items-center justify-between gap-3 leading-tight">{tenGvO(g)}{soGvO(g)}</div>
                <div className="mt-0.5 leading-tight"><LoaiGv loai={g.loai} onLoai={(k) => moGv(g, k)} /></div>
              </>
            )} />
          {nhom.length > 6 && (
            <button type="button" aria-expanded={hetGv} onClick={() => setHetGv(!hetGv)} className="link w-full border-0 border-t bg-transparent px-4 py-2.5 text-left text-[13px] max-sm:min-h-[44px]" style={{ borderColor: 'var(--line)' }}>
              {/* Rà 25/11 PR 2: "+ n người" chỉ đếm người thật — nhóm "Chưa có người phụ trách" (ownerId null) ghi riêng. */}
              {hetGv ? t('Thu gọn') : [anGv ? t('+ {n} người', { n: anGv }) : null, an.some((g) => g.ownerId === null) ? `+ ${t('Chưa có người phụ trách')}` : null].filter(Boolean).join(' · ')}</button>
          )}
        </div>
      )}
    </Card>
  );
}

/* ───────────── Lớp cần chú ý — ma trận C ───────────── */

/** < 640 px: đầu cột một dòng (tên đủ ở `title` của đầu cột, `goiY`). */
const NHAN_NGAN: Record<CotLop | 'sos', string> = { case: 'Case', diem: t('Điểm'), meeting: t('Họp'), sos: 'SOS' };
const NHAN_COT: Record<CotLop | 'sos', string> = { case: t('Case chưa PA'), diem: t('Điểm thiếu'), meeting: t('Họp'), sos: t('SOS 2–3') };
/* Meeting: số ở ô = số VIỆC (mỗi việc là một phần meeting của lớp, có nhiều em) — ghi "em" làm ô "4 em" lệch 4 dòng việc (4 + 6 + 8 + 3 em). */
const DON_VI: Record<CotLop, (n: number) => string> = { case: (n) => t('{n} HV', { n }), diem: (n) => t('{n} bài', { n }), meeting: (n) => t('{n} việc', { n }) };
const TOI_DA_LOP = 5;
/**
 * Ô ma trận = CHỈ con số tô màu chữ (chủ SP 24/11: không đơn vị, không badge / nền / viền, không chú thích màu): đỏ quá hạn · vàng sắp đến (≤ 2 ngày) ·
 * thường còn xa. Trình đọc màn nghe đủ "3 em · quá hạn" qua `aria-label`; ô trống = không có việc.
 */
function OMaTran({ o, cot, lop, onBam }: { o: HangLop<Dong>['o'][CotLop]; cot: CotLop; lop: string; onBam: () => void }) {
  if (!o) return null;
  const so = o.so || o.viec.length;
  const nhan = `${lop} · ${NHAN_COT[cot]} · ${DON_VI[cot](so)}${o.muc === 'qua' ? ` · ${t('quá hạn')}` : o.muc === 'sap' ? ` · ${t('sắp đến hạn')}` : ''}`;
  const mau = o.muc === 'qua' ? 'text-late' : o.muc === 'sap' ? 'text-soon' : 'text-slate-100';
  return (
    <button type="button" onClick={onBam} aria-label={nhan} title={nhan}
      className={`${VUNG_BAM_SO} ${mau} cursor-pointer border-0 bg-transparent p-0 text-sm font-semibold tabular-nums max-sm:min-h-[36px] tai-cho`}>
      {so}
    </button>
  );
}
function LopCanChuYC({ hang, cot, sos, sosCt, onMo, xemHet }: { hang: HangLop<Dong>[]; cot: readonly CotLop[]; sos?: Map<number, { n: number; ids: number[] }>;
  /** K1-06: cột SOS theo công tắc chương trình của Tình hình — ghi tên chương trình ở gợi ý đầu cột. */ sosCt?: string;
  onMo: (khoa: string) => void; xemHet: string }) {
  /* A5: "+ n lớp" mở đủ N lớp TẠI CHỖ (trước: "Xem hết ›" sang Công việc, không phải danh sách lớp). */
  const [het, setHet] = useState(false);
  const ds = het ? hang : hang.slice(0, TOI_DA_LOP);
  const dt = useDienThoai();
  const moO = (h: HangLop<Dong>, c: CotLop) => onMo(`lop.${h.classId}.${c}`);
  return (
    <Card bodyClass="p-0" className="flex h-full flex-col"
      title={<span className="inline-flex items-baseline gap-2">{t('Lớp cần chú ý')}<span className="text-[13px] font-medium text-dim">{t('{n} lớp', { n: hang.length })}</span></span>}
      action={hang.length > 0 ? <Link to={xemHet} className="inline-flex min-h-[44px] items-center text-sm font-semibold text-[color:var(--accent)] sm:min-h-0 di-trang">{t('Công việc')} ›</Link> : undefined}>
      {!ds.length ? <p className="m-0 px-4 py-6 text-sm text-dim">{t('✓ Không lớp nào có việc tới hạn.')}</p> : (
        <div data-hd="tq-lop-chu-y" className="max-sm:[&_th]:whitespace-normal max-sm:[&_th]:text-xs [&_td]:py-1.5">
          {/* Mockup C: 375 GIỮ ma trận (không thành thẻ) — `the375={false}`; độ rộng cơ sở vừa 375 (96 + 4 × 62), ≥ 640 phần dư chia theo tỉ lệ (`deu`). */}
          <Bang ten={t('Lớp cần chú ý')} khung={false} the375={false} deu hang={ds} khoa={(h) => h.classId}
            cot={[{ key: 'lop', nhan: t('Lớp'), kieu: 'ten', rong: 96 }, ...cot.map((c) => ({ key: c, nhan: dt ? NHAN_NGAN[c] : NHAN_COT[c], goiY: NHAN_COT[c], kieu: 'so' as const, rong: 62 })),
              ...(sos ? [{ key: 'sos', nhan: dt ? NHAN_NGAN.sos : NHAN_COT.sos.replace('–', '⁠–⁠'), goiY: sosCt ? `${NHAN_COT.sos} · ${sosCt}` : NHAN_COT.sos, kieu: 'so' as const, rong: 62 }] : [])]}
            oCua={(h, c) => {
              if (c.key === 'lop') return <Link to={`/hoc-vien/lop/${h.classId}`} className="ten-ho-so whitespace-nowrap font-semibold">{h.classCode}</Link>;
              if (c.key === 'sos') { const x = sos?.get(h.classId); return x?.n ? <OSo giaTri={x.n} tieuDe={`${t('SOS 2–3')} · ${h.classCode}`} nguon={`/tong-quan/chi-nhanh/sos23?ids=${x.ids.join(',')}`} className="so-chinh !text-[14px] !font-semibold" /> : null; }
              const k = c.key as CotLop;
              return <OMaTran o={h.o[k]} cot={k} lop={h.classCode} onBam={() => moO(h, k)} />;
            }} />
          {hang.length > TOI_DA_LOP && (
            <button type="button" aria-expanded={het} onClick={() => setHet(!het)} className="link w-full border-0 border-t bg-transparent px-4 py-2.5 text-left text-[13px] max-sm:min-h-[44px]" style={{ borderColor: 'var(--line)' }}>
              {het ? t('Thu gọn') : t('+ {n} lớp', { n: hang.length - ds.length })}</button>
          )}
        </div>
      )}
    </Card>
  );
}

/* ───────────── Tình hình (V11: số → panel giải thích, giữ) ───────────── */

const qBc = (d: TongQuanV5Data, o: string) => `/phan-tich/bao-cao/o?${thamSoTq(d.branchId, d.ct)}&kieu=tuy-chon&tu=${d.ky.tu}&den=${d.ky.den}&o=${o}`;
const qCn = (d: TongQuanV5Data, cot: string) => `/tong-quan/chi-nhanh/o?cot=${cot}&khoa=tong&chuY=1&${thamSoTq(d.branchId, d.ct)}`;
/** Số Tình hình bấm được → panel giải thích (V11): màu nhấn như mọi ô số (`mauOSo`); SOS 2 / 3 giữ màu mức. */
const SO_TH = 'so-chinh';
/** Hàng Tình hình có MỘT số bấm được: cả hàng bấm (`ca-o` + `so-chinh`, như ô Cần xử lý) — rê = nền nhạt. Hàng SOS 1 · 2 · 3 có ba số → chỉ bấm từng số. */
const CA_HANG = 'has-[.so-chinh:hover]:bg-[color:var(--accent-soft)]';
const SOS3 = t('SOS 1 · 2 · 3');
function TinhHinh({ d, congTac }: { d: TongQuanV5Data; congTac: ReactNode }) {
  const ft = d.ct === 'ft';
  const muc: [string, ReactNode, ReactNode][] = [
    [t('Đạt MT'), ft ? (d.datMt?.mau ? `${d.datMt.dat} / ${t('{n} HV', { n: d.datMt.mau })}` : null) : t('chỉ Fast Track'),
      ft ? <PhanTram x={d.datMt} nguon={qBc(d, 'dat-mt')} tieuDe={t('Đạt MT')} className={SO_TH} /> : <span className="text-dim">—</span>],
    [t('SOS 1 · 2 · 3'), t('HV hiện tại'), <span className="inline-flex items-baseline gap-1.5 tabular-nums">{d.sos.map((n, i) => (
      <span key={i} className="inline-flex items-baseline gap-1.5">{i > 0 && <span className="text-faint" aria-hidden>·</span>}
        <OSo giaTri={n} tieuDe={`SOS ${i + 1}`} nguon={qCn(d, `sos${i + 1}`)} className={`so-chinh ${i === 1 ? 'text-soon' : i === 2 ? 'text-late' : ''}`} /></span>))}</span>],
    [t('Thi tháng này'), t('HV có ngày thi'), <OSo giaTri={d.thiThangNay} tieuDe={t('Thi tháng này')} nguon={qBc(d, 'thi-thang-nay')} className={SO_TH} />],
    [t('Đạt Target thi thật'), ft ? t('đã có kết quả') : t('chỉ Fast Track'),
      ft && d.thiThat?.mau ? <OSo giaTri={d.thiThat.mau} nhan={`${d.thiThat.dat} / ${d.thiThat.mau}`} tieuDe={t('Đạt Target thi thật')} nguon={qBc(d, 'dat-target-thi')} className={SO_TH} />
        : ft ? <ChuaCoDl /> : <span className="text-dim">—</span>],
  ];
  return (
    <Card bodyClass="p-0" className="flex h-full flex-col"
      title={<span className="inline-flex flex-wrap items-baseline gap-2">{t('Tình hình')}<span className="text-[13px] font-medium text-dim">{kyChu(d.ky)}</span></span>} action={congTac}>
      <dl data-hd="tq-tinh-hinh" className="m-0 grid flex-1 grid-cols-2 lg:grid-cols-1">
        {muc.map(([ten, phu, so]) => (
          <div key={ten} className={`${CA_HANG} flex min-h-[64px] flex-col gap-0.5 border-t px-4 py-2.5 max-lg:odd:border-r lg:grid lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-x-3 ${ten !== SOS3 ? 'ca-o' : ''}`} style={{ borderColor: 'var(--line)' }}>
            <dt className="text-sm font-semibold text-slate-100 lg:col-start-1 lg:row-start-1">{ten}</dt>
            <dd className="so-tinh-hinh m-0 text-[20px] font-bold tabular-nums text-slate-100 lg:col-start-2 lg:row-span-2 lg:row-start-1">{so}</dd>
            {phu && <dd className="m-0 text-xs text-dim lg:col-start-1 lg:row-start-2">{phu}</dd>}
          </div>
        ))}
      </dl>
    </Card>
  );
}

/* ───────────── Chờ duyệt (dòng gọn → panel duyệt) ───────────── */

type Hop = { the: TheYeuCauDto[]; dem: Record<KhoaChip, number>; homNay: string };
/**
 * Panel Chờ duyệt (chủ SP 25/11): CHÍNH danh sách của tab Chờ duyệt ở Công việc (`HopChoDuyet` — nhóm theo loại, cột cố định, hạn tô màu, mở tại dòng,
 * Duyệt / Từ chối / Trả lời, cùng quyền) trong khung 720; thân cuộn, chân "Công việc · Chờ duyệt ›" cố định dưới thân (không che dòng cuối).
 * `n` = số của thẻ Tổng quan (một nguồn: `dem['tat-ca']` của hộp, cùng chi nhánh với trang).
 */
function PanelDuyet({ n, phamVi, dau, onDong }: { n: number | null; phamVi: string; dau: number | null; onDong: () => void }) {
  return (
    <KhungPanel rong="viec" tieuDe={t('Chờ duyệt')} phu={n != null ? t('{n} yêu cầu', { n }) : undefined} onDong={onDong}
      chan={{ huy: null, chinh: <Link to="/cong-viec?nhom=duyet" className="btn min-h-[44px] sm:min-h-[36px]">{t('Công việc · Chờ duyệt')} ›</Link> }}>
      <HopChoDuyet phamVi={phamVi} gon dau={dau} />
    </KhungPanel>
  );
}
function DongDuyet({ ds, onMo }: { ds: TheYeuCauDto[]; onMo: (y: TheYeuCauDto) => void }) {
  return (
    <ul className="m-0 list-none p-0">
      {ds.map((y) => (
        <li key={y.id} className="border-t first:border-t-0" style={{ borderColor: 'var(--line)' }}>
          <button type="button" onClick={() => onMo(y)} className="bam flex min-h-[56px] w-full cursor-pointer items-center justify-between gap-x-3 gap-y-1 border-0 bg-transparent px-4 py-2 text-left max-sm:flex-col max-sm:items-start">
            <span className="min-w-0">
              <span className="block break-words text-sm font-semibold text-slate-100">{[y.hocVien, dich(y.nhanLoai)].filter(Boolean).join(' · ')}</span>
              <span className="block text-[13px] text-dim">{[y.lop, y.nguoiXin && t('{ten} gửi', { ten: y.nguoiXin })].filter(Boolean).join(' · ')}</span>
            </span>
            {y.hanDuyet && <span className="shrink-0"><NgayHan han={y.hanDuyet} /></span>}
          </button>
        </li>
      ))}
    </ul>
  );
}

/* ───────────── Trang theo vai ───────────── */

function useHop(phamVi: string, co: boolean) {
  return useApi<Hop>(co ? `/yeu-cau?hop=cho-duyet${phamVi ? `&${phamVi}` : ''}` : null, [phamVi, co]);
}

/** Ô SOS: "2 SOS 3 · 9 SOS 2 · Lớp thường" — K1-06: ghi chương trình của công tắc Tình hình (ô đổi theo công tắc). */
const phuSos = (d: TongQuanV5Data, s2: number, s3: number) =>
  s2 + s3 ? [s3 ? `${s3} SOS 3` : null, s2 ? `${s2} SOS 2` : null, CHUONG_TRINH_LABEL[d.ct]].filter(Boolean).join(' · ') : undefined;
const nguonSosTong = (d: TongQuanV5Data) => `/tong-quan/chi-nhanh/sos23?${thamSoTq(d.branchId, d.ct)}&tong=1`;

/**
 * HEAD / QL (một chi nhánh) và QUẢN TRỊ (Toàn hệ thống hoặc một chi nhánh): Cần xử lý (Việc của tôi · Chờ duyệt · Em SOS cần chú ý) ·
 * Giáo viên ‖ Chờ duyệt · Lớp cần chú ý (Case chưa PA · Điểm · Meeting · SOS 2–3) ‖ Tình hình.
 */
export function TongQuanHead({ d, congTac }: { d: TongQuanV5Data; congTac: ReactNode }) {
  const { session } = useSession();
  const { homNay } = useNgayNghiepVu();
  const duyet = !!session?.nav?.workApprove;
  /* MỘT SỐ "Chờ duyệt" (chủ SP 25/11: ô 12 ≠ panel 10) = `dem['tat-ca']` của CHÍNH hộp (cùng hàm `demHop` với tab Công việc).
     PR-05 (B1-01, N210): ô / khối / panel là "Chờ bạn duyệt" — phạm vi `phamViChoDuyet` (Head: chi nhánh mình làm Head = chuông = tab Công việc mặc định),
     KHÔNG theo ô Chi nhánh của trang (Head hai chi nhánh từng thấy chuông 5 · Tổng quan 3). `dem` của khung App chỉ làm công tắc tải hộp: 0 thì khỏi GET. */
  const dem = useDemYeuCau();
  const pvDuyet = phamViChoDuyet(useCnLamHead());
  const tongPhamVi = dem ? (pvDuyet ? dem.cho : dem.choPhamVi ?? dem.cho) : 0;
  const hop = useHop(pvDuyet, duyet && tongPhamVi > 0);
  const choN = hop.data ? hop.data.dem['tat-ca'] : dem && !tongPhamVi ? 0 : null;
  const coKhoiDuyet = duyet && (choN ?? tongPhamVi) > 0;   // chưa có hộp: theo công tắc → khối hiện Skeleton, không nhảy bố cục
  const cotTq = coKhoiDuyet ? 'contents min-[1100px]:flex min-[1100px]:flex-col min-[1100px]:gap-4' : 'contents';
  const viec = { data: d.viec ? { dong: d.viec as Dong[] } : null };
  const cn = useApi<{ id: number; name: string }[]>(d.branchId ? null : '/ref/branches').data;
  const [khoaKhung, moKhung, dongKhung] = useKhungUrl('khung-tq');
  const dong = viec.data?.dong ?? [];
  const quaHan = useMemo(() => quaHanCuaGv(dong), [dong]);
  const lopSosDs = d.lop ?? d.lopCn ?? [];
  const sos = new Map(lopSosDs.map((l) => [l.id, { n: l.sos[1] + l.sos[2], ids: l.sos23Ids }]));
  /* K1-01 (P1): ô SOS = CHÍNH SOS 2 + SOS 3 của Tình hình (`d.sos`, mọi em kể cả ngoài bảng lớp); panel lọc bằng `tong=1` (K1-21: không gửi ~227 id). */
  const [, s2, s3] = d.sos;
  const hang = useMemo(() => maTranLop(dong, ['case', 'diem', 'meeting'], homNay), [dong, homNay]);
  const tenCn = d.branchId ? null : (id: number | null | undefined) => cn?.find((b) => b.id === id)?.name ?? null;
  const ganNhat = hop.data?.the.map((y) => y.hanDuyet).filter((x): x is string => !!x).sort()[0];
  const panel = useKhungTq(viec.data ? khoaKhung : null, quaHan, hang);
  const duyetDau = khoaKhung === 'duyet' ? 0 : Number(/^duyet\.(\d+)$/.exec(khoaKhung ?? '')?.[1] ?? NaN);   // `duyet` cả hộp · `duyet.{id}` mở sẵn một thẻ
  return (
    <>
      <HangO n={3}>
        <OViecToi />
        {duyet && <OCan ten={t('Chờ duyệt')} so={choN} phu={ganNhat ? <>{t('gần nhất')} <NgayHan han={ganNhat} /></> : undefined}
          onBam={hop.data ? () => moKhung('duyet') : undefined} />}
        <OCan ten={t('HV SOS cần chú ý')} so={s2 + s3} phu={phuSos(d, s2, s3)}
          o={<span className="text-[26px] font-bold leading-none"><OSo giaTri={s2 + s3} tieuDe={t('HV SOS cần chú ý')} nguon={nguonSosTong(d)} className="so-chinh text-late" /></span>} />
      </HangO>
      {!viec.data ? null : (
        /* N431 A2: ≥ 1100 mỗi cột xếp chồng riêng (Tình hình ngay dưới Chờ duyệt); không có Chờ duyệt → Người quá hạn rộng cả hàng.
           Hẹp hơn: một cột, thứ tự bằng `order`; 375 (mockup T1b) Lớp cần chú ý → Giáo viên → Chờ duyệt → Tình hình. */
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 min-[1100px]:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
          <div className={cotTq}>
            <div className={`order-1 max-sm:order-2 ${coKhoiDuyet ? '' : 'min-[1100px]:col-span-2'}`}><KhoiGiaoVien quaHan={quaHan} tenCn={tenCn} onMo={moKhung} /></div>
            <div className="order-3 max-sm:order-1"><LopCanChuYC hang={hang} cot={['case', 'diem', 'meeting']} sos={sos} sosCt={CHUONG_TRINH_LABEL[d.ct]} onMo={moKhung} xemHet={congViec('')} /></div>
          </div>
          <div className={cotTq}>
            {coKhoiDuyet && <div className="order-2 max-sm:order-3">{hop.error ? <ErrorState message={hop.error.message} onRetry={hop.reload} /> : !hop.data ? <Skeleton rows={3} /> : (
              <Card bodyClass="p-0" className="h-full" title={t('Chờ duyệt')}
                action={<Link to="/cong-viec?nhom=duyet" className="inline-flex min-h-[44px] items-center text-sm font-semibold text-[color:var(--accent)] sm:min-h-0 di-trang">{t('Công việc')} ›</Link>}>
                <DongDuyet ds={hop.data.the.slice(0, 5)} onMo={(y) => moKhung(`duyet.${y.id}`)} />
                {hop.data.the.length > 5 && <button type="button" className="link w-full border-0 border-t bg-transparent px-4 py-2.5 text-left text-[13px] max-sm:min-h-[44px]" style={{ borderColor: 'var(--line)' }}
                  onClick={() => moKhung('duyet')}>{t('+ {n} yêu cầu', { n: hop.data.the.length - 5 })}</button>}
              </Card>
            )}</div>}
            <div className="order-4"><TinhHinh d={d} congTac={congTac} /></div>
          </div>
        </div>
      )}
      {panel && <PanelDsViec key={khoaKhung} {...panel} onDong={dongKhung} />}
      {!Number.isNaN(duyetDau) && hop.data && <PanelDuyet n={choN} phamVi={pvDuyet} dau={duyetDau || null} onDong={dongKhung} />}
    </>
  );
}

/** ADMIN (góc vận hành): Điểm chưa đủ (N108 bỏ ô việc Xuất báo cáo PH; Lịch thi / Hồ sơ: Admin không có việc đó trong Công việc — không vẽ ô, [XM-P3-2]) · Lớp cần chú ý ‖ Tình hình. */
export function TongQuanAdmin({ d, congTac }: { d: TongQuanV5Data; congTac: ReactNode }) {
  const { homNay } = useNgayNghiepVu();
  const viec = { data: d.viec ? { dong: d.viec as Dong[] } : null };
  const [khoaKhung, moKhung, dongKhung] = useKhungUrl('khung-tq');
  const dong = viec.data?.dong ?? [];
  const tat = laViec(dong);
  const diem = tat.filter((x) => x.group === 'score' && !x.key.endsWith('|cc'));
  const soBai = diem.reduce((s, x) => s + (x.soBai ?? 0), 0);
  const lop = (ds: Dong[]) => new Set(ds.map((x) => x.classId).filter((x) => x != null)).size;
  const hang = useMemo(() => maTranLop(dong, ['diem'], homNay), [dong, homNay]);
  const panel = useKhungTq(viec.data ? khoaKhung : null, [], hang);
  return (
    <>
      {/* N108 (chủ SP 01/12): bỏ việc Admin "Xuất báo cáo PH" — ô đếm việc đó gỡ cùng. */}
      <HangO n={1}>
        <OCan ten={t('Điểm chưa đủ')} so={viec.data ? soBai : null} nguy={diem.some((x) => x.urgency === 'overdue')}
          phu={soBai ? t('bài · {n} lớp', { n: lop(diem) }) : undefined}
          onBam={() => moKhung('diem')} />
      </HangO>
      {!viec.data ? null : (
        <div className="grid items-stretch gap-4 min-[1100px]:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
          <LopCanChuYC hang={hang} cot={['diem']} onMo={moKhung} xemHet={congViec('')} />
          <TinhHinh d={d} congTac={congTac} />
        </div>
      )}
      {panel && <PanelDsViec key={khoaKhung} {...panel} onDong={dongKhung} />}
      {khoaKhung === 'diem' && viec.data && <PanelDiemAdmin diem={diem} onDong={dongKhung} />}
    </>
  );
}

/**
 * ADMIN · panel "Điểm chưa đủ" (chủ SP, mockup T2c): BẢNG CỘT CỐ ĐỊNH — Lớp, bài Test ở dòng dưới (Đợt 71c, K1-L08: đủ chỗ cho Hạn) · Thiếu · Người phụ trách · số bài (mỗi người một dòng, chip kỹ năng) · Hạn;
 * hàng tổng "n lớp · Σ" = số ô. Một hàng = một lớp × một lượt (gộp các việc Nhập điểm của lượt đó). Bấm hàng → danh sách việc của hàng (thay nội dung panel).
 */
type HangDiem = { khoa: string; classId: number | null; lop: string; bai: string; thieu: number; han: string | null; nguoi: { ten: string; kns: string[]; n: number }[]; viec: Dong[] };
const COT_DIEM: readonly CotBang[] = [
  { key: 'lop', nhan: t('Lớp'), kieu: 'ten', linhHoat: true }, { key: 'thieu', nhan: t('Thiếu'), kieu: 'so', rong: 72 },
  { key: 'nguoi', nhan: t('Người phụ trách · số bài'), kieu: 'chu', rong: 260 }, { key: 'han', nhan: t('Hạn'), kieu: 'tuan', rong: 104 },
];
function PanelDiemAdmin({ diem, onDong }: { diem: Dong[]; onDong: () => void }) {
  const [khoaMo, setMo] = useState<HangDiem | null>(null);
  const hang = useMemo(() => {
    const m = new Map<string, HangDiem>();
    for (const x of diem) {
      const k = `${x.classId}:${x.luot ?? x.attemptId ?? x.key}`;
      const h = m.get(k) ?? m.set(k, { khoa: k, classId: x.classId, lop: x.classCode ?? '—', bai: x.contextLabel || (x.tuanThi ? tuanLich(x.tuanThi) : dich(x.tieuDe)), thieu: 0, han: null, nguoi: [], viec: [] }).get(k)!;
      h.viec.push(x); h.thieu += x.soBai ?? 0;
      if (x.due && (!h.han || x.due < h.han)) h.han = x.due;
      const ten = x.owner ?? t('Chưa phân công');
      const ng = h.nguoi.find((y) => y.ten === ten) ?? (h.nguoi.push({ ten, kns: [], n: 0 }), h.nguoi[h.nguoi.length - 1]);
      ng.n += x.soBai ?? 0;
      for (const kn of x.kns ?? (x.kn ? [x.kn] : [])) if (ng.kns.indexOf(kn) < 0) ng.kns.push(kn);
    }
    return [...m.values()].sort((a, b) => (a.han ?? '9').localeCompare(b.han ?? '9') || a.lop.localeCompare(b.lop));
  }, [diem]);
  const tong = hang.reduce((s, h) => s + h.thieu, 0);
  const soLop = new Set(hang.map((h) => h.classId)).size;
  const viecMo = khoaMo && (hang.find((h) => h.khoa === khoaMo.khoa)?.viec ?? []), mo = khoaMo;
  if (mo && viecMo) return <PanelDsViec tieuDe={`${mo.lop} · ${mo.bai}`} phu={(n) => t('{n} bài', { n: n.reduce((s, g) => s + g.viec.reduce((a, x) => a + (x.soBai ?? 0), 0), 0) })} nhom={viecMo.length ? [{ khoa: mo.khoa, ten: mo.lop, viec: viecMo }] : []} chan={{ to: congViec('nhom=diem'), nhan: t('Công việc · Điểm') }} onDong={onDong} />;
  return (
    <KhungPanel rong="bang" tieuDe={t('Điểm chưa đủ')} phu={t('{n} lớp · {m} bài', { n: soLop, m: tong })} onDong={onDong}
      chan={{ huy: null, chinh: <Link to={congViec('nhom=diem')} className="btn min-h-[44px] sm:min-h-[36px]">{t('Công việc · Điểm')} ›</Link> }}>
      <Bang ten={t('Điểm chưa đủ')} khung={false} cot={COT_DIEM} hang={hang} khoa={(h) => h.khoa} onHang={setMo}
        oCua={(h, c) => {
          if (c.key === 'lop') return <><b className="block whitespace-nowrap font-semibold text-slate-100">{h.lop}</b><span className="block text-[13px] text-dim">{h.bai}</span></>;
          if (c.key === 'thieu') return <b className="tabular-nums">{h.thieu}</b>;
          if (c.key === 'han') return h.han ? <NgayHan han={h.han} /> : null;
          return <span className="grid gap-1">{h.nguoi.map((n) => (
            <span key={n.ten} className="inline-flex items-center gap-1 whitespace-nowrap text-[13px]">{n.ten}
              {n.kns.map((kn) => <span key={kn} className={CHIP_VUONG}>{tenMonNgan(null, kn)}</span>)}<span className="tabular-nums text-dim">· {n.n}</span></span>
          ))}</span>;
        }}
        cuoi={<tr><td className="td font-semibold text-dim">{t('{n} lớp', { n: soLop })}</td><td className="td"><b className="block text-center tabular-nums">{tong}</b></td><td className="td" /><td className="td" /></tr>} />
    </KhungPanel>
  );
}

type SoHv = { phamVi: 'cua-toi' | 'chi-nhanh' | 'tat-ca'; /** Đợt 71c (L2-L05): việc Kết quả họp còn mở của chi nhánh đang chọn, mọi người giữ. */ hop?: Dong[]; tong: number; dem: Record<'da-thi' | 'cho-buoc-tiep', number> };
type HvChuY = { id: number; ten: string; lop: string | null; sos: { muc: number; tam: boolean }; tuan: string | null; thieu: BuocThieu[] };
const COT_EM: readonly CotBang[] = [
  { key: 'hv', nhan: t('Học viên'), kieu: 'ten', rong: 190 }, { key: 'lop', nhan: t('Lớp'), kieu: 'tuan', rong: 116 }, { key: 'sos', nhan: 'SOS', kieu: 'chip', rong: 104 },
  { key: 'thieu', nhan: t('Đang thiếu'), kieu: 'chu', linhHoat: true }, { key: 'lam', nhan: t('Người phải làm'), kieu: 'ten', rong: 204 },
];
const COT_HOP: readonly CotBang[] = [{ key: 'ai', nhan: t('Người giữ'), kieu: 'ten', linhHoat: true }, { key: 'so', nhan: t('Buổi'), kieu: 'so', rong: 96 }];
/** CX · HV cần chú ý (mẫu v80): HV SOS 2, 3 còn thiếu gì, ai phải làm; người phải làm là người của bước đầu trong "Đang thiếu". */
function KhoiHvChuY({ d, xemHet }: { d: TongQuanV5Data; xemHet: string }) {
  const { homNay } = useNgayNghiepVu();
  const url = `/tong-quan/hv-can-chu-y?${thamSoTq(d.branchId, d.ct)}`, n = d.sos[1] + d.sos[2];
  const em = useApi<{ chuaPa: number; rows: HvChuY[] }>(n ? url : null, [url, n]);
  const chip = (r: HvChuY) => <span className={`${CHIP_SOS} ${lopSos(r.sos.muc, r.sos.tam)}`}>SOS {r.sos.muc}</span>;
  const tu = (r: HvChuY) => (r.tuan ? t('từ {tuan}', { tuan: tuanLich(r.tuan, homNay) }) : null);
  const trong = <span className="text-faint">—</span>, lam = (x: BuocThieu) => x.ai ?? t('Chưa có người phụ trách');
  return (
    <Card bodyClass="p-0" title={<span className="inline-flex flex-wrap items-baseline gap-2">{t('HV cần chú ý')}{n > 0 && <span className="text-[13px] font-medium tabular-nums text-dim">
      {[t('{n} HV', { n }), em.data?.chuaPa ? t('{n} SOS 3 chưa có phương án', { n: em.data.chuaPa }) : null].filter(Boolean).join(' · ')}</span>}</span>}
      action={n > 0 ? <Link to={xemHet} className="inline-flex min-h-[44px] items-center text-sm font-semibold text-[color:var(--accent)] sm:min-h-0 di-trang">{t('Xem hết')} ›</Link> : undefined}>
      {!n ? <p className="m-0 px-4 py-6 text-sm text-dim">{t('Không HV nào ở SOS 2 hoặc SOS 3.')}</p>
        : em.error ? <ErrorState message={em.error.message} onRetry={em.reload} /> : !em.data ? <Skeleton rows={3} className="p-4" /> : (
          <Bang ten={t('HV cần chú ý')} khung={false} cot={COT_EM} hang={em.data.rows} khoa={(r) => r.id}
            oCua={(r, c) => {
              const dau = r.thieu[0];
              if (c.key === 'hv') return <Link to={`/hoc-vien/${r.id}`} className="ten-ho-so font-semibold">{r.ten}</Link>;
              if (c.key === 'lop') return r.lop;
              if (c.key === 'sos') return chip(r);
              if (c.key === 'thieu') return dau ? <span className={chuaCoPhuongAn(r) ? 'font-semibold text-slate-100' : ''}>{dich(dau.chu)}</span> : trong;
              return dau ? <span className={dau.ai ? '' : 'italic text-dim'}>{lam(dau)}</span> : trong;
            }}
            phuCua={(r, c) => (c.key === 'sos' ? tu(r) : c.key === 'thieu' ? r.thieu.slice(1).map((x) => dich(x.chu)).join(' · ') || null
              : c.key === 'lam' && r.thieu[0]?.vai ? r.thieu[0].vai.split(' · ').map((v) => dich(v)).join(' · ') : null)}
            theRieng={(r) => (
              <>
                <div className="flex items-center justify-between gap-3"><Link to={`/hoc-vien/${r.id}`} className="ten-ho-so font-semibold">{r.ten}</Link>{chip(r)}</div>
                <span className="text-[13px] text-dim">{[r.lop, ...r.thieu.map((x) => dich(x.chu)), r.thieu[0] ? lam(r.thieu[0]) : null].filter(Boolean).join(' · ')}</span>
              </>
            )} />
        )}
    </Card>
  );
}
/** CX · Meeting chờ kết quả: mỗi người giữ một dòng, nhiều buổi trước; bấm dòng mở đúng các buổi của người đó. */
function KhoiHop({ hop, tenCn, onMo }: { hop: Dong[]; tenCn: ((id: number | null | undefined) => string | null) | null; onMo: (khoa: string) => void }) {
  const ten = useTenNguoi(), nhom = useMemo(() => nhomTheoGv(hop), [hop]);
  const mo = (g: (typeof nhom)[number]) => onMo(`hop.${g.ownerId ?? 0}`);
  return (
    <Card bodyClass="p-0" title={<span className="inline-flex flex-wrap items-baseline gap-2">{t('Meeting chờ kết quả')}
      {hop.length > 0 && <NutSoDau onBam={() => onMo('hop')}>{t('{n} buổi', { n: hop.length })}</NutSoDau>}</span>}>
      {!nhom.length ? <p className="m-0 px-4 py-6 text-sm text-dim">{t('Không buổi nào chờ kết quả.')}</p> : (
        <Bang ten={t('Meeting chờ kết quả')} khung={false} cot={COT_HOP} hang={nhom} khoa={(g) => String(g.ownerId)} onHang={mo}
          oCua={(g, c) => (c.key === 'so' ? <b className="font-semibold tabular-nums text-slate-100">{g.viec.length}</b>
            : <span className="inline-flex flex-wrap items-center gap-x-1.5"><span className="font-semibold text-slate-100">{ten(g)}</span><ChipVai g={g} /></span>)}
          phuCua={(g, c) => (c.key === 'ai' ? tenCn?.(g.viec[0].cn) ?? null : null)} />
      )}
    </Card>
  );
}
/** CX (mẫu v80/tong-quan): Việc của tôi · HV SOS 2–3 · Chưa chốt bước tiếp; HV cần chú ý ‖ Meeting chờ kết quả, Tình hình. */
export function TongQuanCx({ d, congTac }: { d: TongQuanV5Data; congTac: ReactNode }) {
  const hv = useApi<SoHv>(`/tong-quan/hoc-vien?hop=1${d.branchId ? `&branchId=${d.branchId}` : ''}`, [d.branchId]);
  const cn = useApi<{ id: number; name: string }[]>(d.branchId ? null : '/ref/branches').data;
  const [khoaKhung, moKhung, dongKhung] = useKhungUrl('khung-tq');
  const [, s2, s3] = d.sos;   // K1-01: cùng số Tình hình
  const hop = hv.data?.hop ?? KHONG_VIEC, panel = useKhungTq(hv.data ? khoaKhung : null, KHONG_VIEC, KHONG_LOP, hop);
  const choBuoc = hv.data?.dem['cho-buoc-tiep'] ?? null;
  const cnQ = d.branchId ? `&cn=${d.branchId}` : '';
  return (
    <>
      <HangO n={3}>
        <OViecToi />
        <OCan ten={t('HV SOS 2–3')} so={s2 + s3} phu={phuSos(d, s2, s3)}
          o={<span className="text-[26px] font-bold leading-none"><OSo giaTri={s2 + s3} tieuDe={t('HV SOS 2–3')} nguon={nguonSosTong(d)} className="so-chinh text-late" /></span>} />
        <OCan ten={t('Chưa chốt bước tiếp')} so={choBuoc} phu={choBuoc ? donViHv(choBuoc) : undefined} to={`/hoc-vien?phamVi=${hv.data?.phamVi ?? 'tat-ca'}${cnQ}&view=cho-buoc-tiep`}
          o={choBuoc ? <span className="text-[26px] font-bold leading-none"><OSo giaTri={choBuoc} tieuDe={t('Chưa chốt bước tiếp')} nguon={`/tong-quan/hoc-vien?o=cho-buoc-tiep${d.branchId ? `&branchId=${d.branchId}` : ''}`} className="so-chinh" /></span> : undefined} />
      </HangO>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 min-[1100px]:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)] min-[1100px]:items-start">
        <KhoiHvChuY d={d} xemHet={`/hoc-vien?view=sos&muc=23&khung=${d.ct}${cnQ}`} />
        <div className="flex min-w-0 flex-col gap-4">
          {hv.error ? <ErrorState message={hv.error.message} onRetry={hv.reload} /> : !hv.data ? <Card title={t('Meeting chờ kết quả')}><Skeleton rows={3} /></Card>
            : <KhoiHop hop={hop} tenCn={d.branchId ? null : (id) => cn?.find((b) => b.id === id)?.name ?? null} onMo={moKhung} />}
          <TinhHinh d={d} congTac={congTac} />
        </div>
      </div>
      {panel && <PanelDsViec key={khoaKhung} {...panel} onDong={dongKhung} />}
    </>
  );
}
