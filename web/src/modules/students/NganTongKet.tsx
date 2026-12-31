import { useEffect, useState, type ReactNode } from 'react';
import { lazyHop } from '../../ui/lazyHop.tsx';
import { Link } from 'react-router-dom';
import { useApi } from '../../lib/useApi.ts';
import { KhungPanel } from '../../ui/KhungPanel.tsx';
import { KnSos, NhanS, OTrong, Nhan, O_CHIP_XUONG_DONG, type ToneNhan } from '../../ui/Nhan.tsx';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { MAU_MUC, NhanMuc, lopMuc } from '../../ui/TyLe.tsx';
import { O_TRONG, chuPhanTram, mucDiemThuong, mucTuDai, type DaiCuoiKhoa, type MucSo, NHAN_SAU_THI, chuGradeKyThi, chuWDauVao, oWDauVao, diemW12, duongHoSoHocVien, dauVaoXem, hienTargetKck, ngay, overallTam, tenKyNang, tenMt0DauVao, tuanLich, type KetQuaKyThi } from '@shared/domain/index.ts';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { toneHuong } from './CacLoTrinh.tsx';
import { OTuanDay } from '../../ui/TuanDayGv.tsx';
import { PanelBuocTiep, type TrangThaiBuocTiep } from './PanelBuocTiep.tsx';
import { dich, t } from '@shared/i18n/index.ts';
import { fmtBand } from '../../lib/format.ts';
/* TD-NGUOI-2: hộp mở bằng thao tác — mảnh riêng, tải khi mở (`ui/lazyHop.tsx`). */
const PanelSauThi = lazyHop(() => import('../congViec/PanelSauThi.tsx').then((x) => x.PanelSauThi));

type KyNang = { k: string; nhan: string; diem: number | null; tong: number | null; dat: boolean | null };
type Luot = {
  attemptNo: number; kind: string; nhan: string; lop: string | null; tuan: string | null; trangThai: string; huyLyDo: string | null; huyPhan: boolean;
  kyNang: KyNang[]; overall: number | null; kyVong: number | null; sos: number | null; tyLe: number | null; ketQua: string | null;
  /** N590, lớp thường: "Đạt từ" của lớp của lượt · dải bài Cuối khoá. */ nguong?: number | null; dai?: DaiCuoiKhoa | null;
};
type TongKet = {
  hocVien: { id: number; ten: string }; ten: string; loai: 'ft' | 'thuong'; lop: string | null; gvcn: string | null; dauVao: number | null; target: number | null;
  /** Chủ SP 12/11: đầu vào từng kỹ năng (bản chụp). */
  dauVaoKn?: { l: number | null; r: number | null; w: number | null; s: number | null; w1?: number | null; w2?: number | null; grammar?: string | null };
  /** N264: 'mt0' = đầu vào là MT0. */
  dauVaoNguon?: string | null;
  khongCamKet: boolean; thoiGian: string; dich: { target: number | null; thiDuKien: string | null };
  /** P13: khoá KET / PET — thang + kết quả thi thật Cambridge (null = không kỳ thi / chưa đủ điểm). */
  kyThi?: { ten: string; min: number; max: number } | null; thiThatKyThi?: KetQuaKyThi | null; ngayThiKyThi?: string | null;
  ketQua:
    | { loai: 'ft'; ovr: number | null; l: number | null; r: number | null; w: number | null; s: number | null; ngay: string | null; khongThi: boolean; khongCoThi: boolean; nhan: string; ketLuan: string | null; choNhap: boolean; coTheNhap: boolean }
    | { loai: 'thuong'; tenBai?: string; tyLe: number | null; dai: DaiCuoiKhoa | null; nguong?: number | null; kyVongDat: boolean | null;
        /** OV-3c: Kết quả đầu ra QL đã chốt (em lên FT) — tra lại sau khi bảng ở lớp FT hết 4 tuần. */
        kqdr: { dat: boolean; nguyenNhan: string | null; mon: string[] } | null };
  huongTiep: { khoa: string; nhan: string | null };
  /** OV-8a: Bước tiếp sau thi (FT có kết quả thi thật); null = không có mục. */
  buocTiep: TrangThaiBuocTiep | null;
  luot: Luot[];
  /** Chủ SP 29/11: Case đã hoàn thành + ghi nhận có ngày của lộ trình, gom theo tuần. */
  caseXong: { id: number; ten: string; mucSos: number | null; dongLuc: string | null; ketQua: string | null }[];
  ghiNhan: { tuan: string; tuNgay: string; ds: { ngay: string; loai: 'y-thuc' | 'pa' | 'mt' | 'tinh-hinh' | 'phoi-hop' | 'gia-dinh'; noiDung: string; nguoi: string | null }[] }[];
};
const nhanGhiNhan = (k: TongKet['ghiNhan'][number]['ds'][number]['loai']) => (k === 'y-thuc' ? t('Ý thức') : k === 'pa' ? 'PA' : k === 'mt' ? t('Nhận xét MT')
  : k === 'tinh-hinh' ? t('Tình hình học tập') : k === 'phoi-hop' ? t('Phối hợp') : t('Trao đổi với PH'));   // N126 ⑰: một tên

const b1 = (v: number | null | undefined) => (v === null || v === undefined ? O_TRONG : fmtBand(v));
/** N195 (thay N183): chữ ô W của đầu vào — cùng luật `oWDauVao` mọi nơi (W1 · W2 › W gộp › Grammar ở chỗ W). */
const chuW = (d: { w?: number | null; w1?: number | null; w2?: number | null; grammar?: string | null } | null | undefined) =>
  chuWDauVao(oWDauVao(d && { writing: d.w, writing1: d.w1, writing2: d.w2, grammar: d.grammar }));
/** Đầu vào lớp thường một dòng: L · R · W · S — ô trống bỏ; không có gì → null (dòng không hiện). */
const dauVaoThuong = (d: TongKet['dauVaoKn']) => {
  const ds = d ? [d.l != null ? `L ${fmtBand(d.l)}` : '', d.r != null ? `R ${fmtBand(d.r)}` : '', chuW(d), d.s != null ? `S ${fmtBand(d.s)}` : ''].filter(Boolean) : [];
  return ds.length ? ds.join(' · ') : null;
};
const NGAN_KN: Record<string, string> = { listening: 'L', reading: 'R', writing: 'W', speaking: 'S' };
const chuKqdr = (k: { dat: boolean; nguyenNhan: string | null; mon: string[] }) => (k.dat ? t('Đạt')
  : [t('Không đạt'), k.nguyenNhan === 'hoc_sinh' ? t('Học viên') : k.nguyenNhan === 'trung_tam' ? t('Trung tâm') : null, k.mon.map((m) => NGAN_KN[m] ?? m).join(' ') || null].filter(Boolean).join(' · '));
/* QTV2-BAND (PTA 11/11): dải đã CHỤP theo bản lúc đó — nhãn theo TÊN dải, không kèm số % (bản mới có thể khác). */
const DAI: Record<string, { nhan: string; tone: ToneNhan }> = {
  dat: { nhan: 'Pass', tone: 'ok' }, '60_69': { nhan: t('Lên + bổ trợ'), tone: 'muted' }, '50_59': { nhan: t('Cân nhắc'), tone: 'muted' }, duoi_50: { nhan: t('Học lại'), tone: 'bad' },
};
const MUI = (
  <span className="flex items-center justify-center text-slate-600 max-sm:rotate-90" aria-hidden>
    <svg viewBox="0 0 8 8" width="10" height="10"><path d="M2.5 1 6 4 2.5 7" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
  </span>
);

/** Một ô của dải Đích → Kết quả → Hướng tiếp. */
function O({ nho, children, cho }: { nho: string; children: ReactNode; cho?: boolean }) {
  return (
    <div className={`min-w-0 rounded-khung border px-3 py-2.5 ${cho ? 'text-slate-400' : ''}`} style={{ background: 'var(--surface-2)', borderColor: 'var(--line)' }}>
      <small className="mb-0.5 block text-xs text-slate-500">{nho}</small>
      {children}
    </div>
  );
}
const Lon = ({ children, em }: { children: ReactNode; em?: string }) => (
  <div className="text-xl font-bold leading-tight tabular-nums text-slate-100">{children}{em && <em className="ml-1 text-[12px] font-medium not-italic text-slate-500">{em}</em>}</div>
);

/** Nhãn kết quả một lượt: FT Đạt / SOS n · kỹ năng dưới kỳ vọng; lớp thường % hoặc n/m môn. */
export function nhanLuot(l: Luot, ft: boolean): { tone: ToneNhan; chu: string; phu?: string } | { muc: number; kn: string[] } | { diem: MucSo | null; chu: string; phu?: string } | null {
  if (l.trangThai === 'cancelled') return null;
  if (ft) {
    if (l.ketQua === 'dat') return { tone: 'doing', chu: t('Đạt') };
    if (l.ketQua === 'chua_dat') return { muc: l.sos ?? 1, kn: l.kyNang.filter((k) => k.dat === false && k.k.length > 2 && !k.k.endsWith('1') && !k.k.endsWith('2')).map((k) => dich(k.nhan)) };
    return null;
  }
  const dat = l.kyNang.filter((k) => k.dat === true).length;
  if (l.kind === 'final' && l.tyLe !== null) return { diem: l.dai ? mucTuDai(l.dai, l.nguong) : null, chu: chuPhanTram(l.tyLe * 100) };
  if (!l.kyNang.some((k) => k.diem !== null)) return null;
  const hong = l.kyNang.filter((k) => k.dat === false).map((k) => dich(k.nhan));
  return { diem: hong.length ? 'soon' : 'ok', chu: t('{a}/{b} môn đạt', { a: dat, b: l.kyNang.length }), phu: hong.length ? t('Không đạt: {ds}', { ds: hong.join(', ') }) : undefined };
}

/** Kết quả một lượt: Đạt, tỉ lệ = nhãn; dưới kỳ vọng = S1 · S2 · S3 + ô kỹ năng (N589). */
export const NhanLuot = ({ x }: { x: NonNullable<ReturnType<typeof nhanLuot>> }) => ('muc' in x ? <span className="inline-flex items-center gap-1.5"><NhanS muc={x.muc} /><KnSos kn={x.kn} /></span> : 'diem' in x ? <NhanMuc muc={x.diem}><span className="whitespace-nowrap">{x.chu}</span></NhanMuc> : <Nhan tone={x.tone}>{x.chu}</Nhan>);

/** Thẻ điểm một môn: lớp thường tô theo ngưỡng của lớp, mức giữa trung tính (N590, N594); FT theo đạt / dưới kỳ vọng. */
const THE_MUC: Record<MucSo, string> = { ok: 'bg-ok-bg text-ok', soon: `bg-muted-bg ${MAU_MUC.soon}`, late: 'bg-late-bg text-late' };
export const lopTheMon = (l: Luot, k: KyNang) => {
  const muc = l.nguong != null && k.diem != null && k.tong ? mucDiemThuong(k.diem / k.tong, l.nguong) : null;
  return muc ? THE_MUC[muc] : k.dat === false ? 'bg-bad-bg text-kq-duoi' : k.dat ? 'bg-doing-bg text-kq-bang' : 'bg-muted-bg text-slate-500';
};

/** F09: W1 / W2 khi có (W gộp cũ: null), Grammar chữ tự do. */
type DauVao = { ovr: number | null; l: number | null; r: number | null; w: number | null; s: number | null; w1?: number | null; w2?: number | null; grammar?: string | null };
/** Năm ô điểm FT của một lượt: L · R · W1 · W2 · S (lượt cũ chỉ có W gộp → W ở cả hai ô, `diemW12`); `w` = W gộp. */
const diem5 = (l: Luot) => {
  const d = (k: string) => l.kyNang.find((x) => x.k === k)?.diem ?? null;
  return { l: d('listening'), r: d('reading'), ...diemW12(d), s: d('speaking'), w: d('writing') };
};
/** N539 ㉔: Overall một lượt FT; lượt thiếu kỹ năng ghi số tạm kèm "3/4 kỹ năng". */
const OvrXem = ({ v, du }: { v: number | null; du?: string }) => <>{b1(v)}{du && <span className="font-normal text-slate-400"> · {t('{du} kỹ năng', { du })}</span>}</>;
const ovrLuot = (l: Luot) => {
  const d = diem5(l), tam = l.overall === null && l.trangThai !== 'cancelled' ? overallTam({ listening: d.l, reading: d.r, writing: d.w, writing1: d.w1, writing2: d.w2, speaking: d.s }) : null;
  return <OvrXem v={tam?.v ?? l.overall} du={tam?.du} />;
};
/** N593: Overall đầu vào, thiếu kỹ năng thì số tạm. */
const ovrDauVao = (d: DauVao) => <OvrXem {...dauVaoXem({ overall: d.ovr, listening: d.l, reading: d.r, writing: d.w, writing1: d.w1, writing2: d.w2, speaking: d.s })} />;
/** "+0.5" · "−0.5" · "±0.0" — dấu đi cùng màu (không chỉ màu). */
function Chenh({ moi, cu, duoi }: { moi: number | null; cu: number | null; /** dòng riêng dưới số (bảng 1440 — cột không nở) */ duoi?: boolean }) {
  if (moi === null || cu === null) return null;
  const d = Math.round((moi - cu) * 10) / 10;
  return <span className={`${duoi ? 'block leading-tight' : 'ml-1'} text-[12px] font-semibold tabular-nums ${d > 0 ? 'text-kq-bang' : d < 0 ? 'text-kq-duoi' : 'text-slate-500'}`}>{d > 0 ? '+' : d < 0 ? '−' : '±'}{fmtBand(Math.abs(d))}</span>;
}

/** Điểm thi thật IELTS (FT) — W một số (W gộp). */
type ThiThat = { l: number | null; r: number | null; w: number | null; s: number | null; ovr: number | null; khongThi: boolean };

function BangLuot({ luot, ft, dauVao, thiThat, dvMt0 = false }: { luot: Luot[]; ft: boolean; dauVao: DauVao | null; thiThat: ThiThat | null; dvMt0?: boolean }) {
  const tag = (l: Luot) => (l.trangThai === 'cancelled' ? t('đã huỷ') : l.huyPhan ? t('huỷ phần') : null);
  /* Chủ SP 08/12 (thay 12/11): hàng cuối = THI THẬT (kết quả quan trọng nhất), không lấy MT cuối; tăng / giảm so đầu vào từng kỹ năng.
     Chưa có điểm thi → "—" + "chưa có điểm". Đầu vào W = W gộp (từ W1 + W2) → so với W thi thật. */
  const coDauVao = !!dauVao && Object.values(dauVao).some((v) => v !== null);
  /* N264: MT0 làm đầu vào → dòng MT0 thành "Đầu vào · MT0" (Kỳ vọng / Kết quả trống), không vẽ dòng Đầu vào riêng; Thi thật vẫn so đầu vào. */
  const laDv = (l: Luot) => ft && dvMt0 && l.kind === 'mt0' && l.trangThai !== 'cancelled';
  const hienDauVao = ft && coDauVao && !luot.some(laDv);
  const nhanCua = (l: Luot) => (laDv(l) ? tenMt0DauVao() : dich(l.nhan));
  const tt = ft ? thiThat : null;
  const coDiemThi = !!tt && [tt.l, tt.r, tt.w, tt.s, tt.ovr].some((v) => v !== null);
  const hangThi = !!tt && (coDiemThi || coDauVao);
  const chuThi = !tt || coDiemThi ? null : tt.khongThi ? t('Không thi') : t('chưa có điểm');
  const tdSo = 'whitespace-nowrap px-2 text-center tabular-nums';
  return (
    <>
      {/* ≥ sm: bảng, cuộn ngang trong khung (không cuộn trang) */}
      <div className="hidden overflow-x-auto rounded-khung border sm:block" style={{ borderColor: 'var(--line)' }}>
        <table className={`w-full min-w-[560px] text-[13px] [&_td]:whitespace-nowrap [&_th]:whitespace-nowrap ${ft ? '[&_td]:!px-2 [&_th]:!px-2' : '[&_td]:!px-1.5 [&_th]:!px-1.5'} [&_td:first-child]:!pl-3 [&_th:first-child]:!pl-3 [&_td:last-child]:!pr-3 [&_th:last-child]:!pr-3`}>
          <thead>
            <tr className="text-left text-[12px] text-slate-400" style={{ background: 'var(--surface-2)' }}>
              <th className="px-3 py-2 font-semibold">{ft ? 'MT' : t('Bài')}</th><th className="px-3 py-2 font-semibold">{t('Lớp')}</th><th className="px-3 py-2 font-semibold">{t('Tuần')}</th>
              {/* Chủ SP 08/12 (cân đối): ô điểm FT cùng một bề rộng, cột chữ ôm nội dung, Kết quả nhận phần thừa. */}
              {ft ? ['L', 'R', 'W1', 'W2', 'S', 'OVR', t('Kỳ vọng')].map((h) => <th key={h} className={`px-2 py-2 text-center font-semibold ${h === 'OVR' ? 'w-[52px]' : h.length > 3 ? 'w-[68px]' : 'w-[44px]'}`}>{h}</th>) : <th className="px-3 py-2 font-semibold">{t('Điểm từng phần')}</th>}
              <th className={`${ft ? 'w-full ' : ''}px-3 py-2 font-semibold`}>{t('Kết quả')}</th>
            </tr>
          </thead>
          <tbody>
            {hienDauVao && (
              <tr className="h-11 border-t" style={{ borderColor: 'var(--line)' }}>
                <td className="whitespace-nowrap px-3 font-bold text-slate-100" colSpan={3}>{t('Đầu vào')}</td>
                <td className={tdSo}>{b1(dauVao!.l)}</td><td className={tdSo}>{b1(dauVao!.r)}</td>
                {dauVao!.w1 != null || dauVao!.w2 != null
                  ? <><td className={tdSo}>{b1(dauVao!.w1)}</td><td className={tdSo}>{b1(dauVao!.w2)}</td></>
                  : <td className={`${tdSo} !text-center`} colSpan={2}>{chuW(dauVao) || O_TRONG}</td>}
                <td className={tdSo}>{b1(dauVao!.s)}</td>
                <td className={`${tdSo} font-semibold text-slate-100`}>{ovrDauVao(dauVao!)}</td><td />
                <td className="px-3 text-slate-400" />
              </tr>
            )}
            {luot.map((l) => {
              const huy = l.trangThai === 'cancelled'; const nl = laDv(l) ? null : nhanLuot(l, ft);
              return (
                <tr key={`${l.attemptNo}-${l.kind}`} className={`h-11 border-t ${huy ? 'opacity-70' : ''}`} style={{ borderColor: 'var(--line)' }}>
                  <td className={`px-3 font-bold text-slate-100 ${ft ? '!whitespace-normal' : ''}`}><span className="whitespace-nowrap">{nhanCua(l)}</span>{tag(l) && <> <span className="whitespace-nowrap text-xs font-normal text-late">{tag(l)}</span></>}</td>
                  <td className="px-3 text-slate-300">{l.lop ?? O_TRONG}</td>
                  <td className="whitespace-nowrap px-3 tabular-nums text-slate-300">{l.tuan ?? O_TRONG}</td>
                  {ft ? (
                    <>
                      {(['l', 'r', 'w1', 'w2', 's'] as const).map((k) => <td key={k} className={tdSo}>{b1(diem5(l)[k])}</td>)}
                      <td className="px-3 text-center font-semibold tabular-nums text-slate-100">{ovrLuot(l)}</td>
                      <td className="px-3 text-center tabular-nums">{laDv(l) ? null : b1(l.kyVong)}</td>
                    </>
                  ) : (
                    <td className="px-3 py-1.5">{huy ? <OTrong /> : l.kyNang.map((k) => (
                      <span key={k.k} className={`mr-0.5 inline-flex last:mr-0 rounded px-1 text-[12px] font-semibold tabular-nums ${lopTheMon(l, k)}`}>
                        {dich(k.nhan)} {k.diem ?? O_TRONG}{k.tong ? `/${k.tong}` : ''}
                      </span>
                    ))}</td>
                  )}
                  <td className="px-3 py-1.5 !whitespace-normal">{nl ? <span className={`inline-flex flex-wrap items-center gap-x-2 ${O_CHIP_XUONG_DONG}`}><NhanLuot x={nl} />{'phu' in nl && nl.phu && <span className="text-[12px] text-slate-500">{nl.phu}</span>}</span> : laDv(l) ? null : <OTrong />}</td>
                </tr>
              );
            })}
            {hangThi && tt && (
              <tr className="border-t-2" style={{ borderColor: 'var(--line)', background: 'var(--surface-2)' }}>
                <td className="whitespace-nowrap px-3 font-bold text-slate-100" colSpan={3}>{t('Thi thật')}<span className="ml-1 font-normal text-slate-400">{chuThi ?? (coDauVao ? t('so đầu vào') : null)}</span></td>
                <td className={`${tdSo} py-1.5`}>{b1(tt.l)}<Chenh moi={tt.l} cu={dauVao?.l ?? null} duoi /></td>
                <td className={`${tdSo} py-1.5`}>{b1(tt.r)}<Chenh moi={tt.r} cu={dauVao?.r ?? null} duoi /></td>
                <td className={`${tdSo} py-1.5 !text-center`} colSpan={2}>W {b1(tt.w)}<Chenh moi={tt.w} cu={dauVao?.w ?? null} duoi /></td>
                <td className={`${tdSo} py-1.5`}>{b1(tt.s)}<Chenh moi={tt.s} cu={dauVao?.s ?? null} duoi /></td>
                <td className={`${tdSo} py-1.5 font-semibold text-slate-100`}>{b1(tt.ovr)}<Chenh moi={tt.ovr} cu={dauVao?.ovr ?? null} duoi /></td><td /><td />
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {/* < sm: mỗi lượt một thẻ */}
      <ul className="m-0 list-none rounded-khung border p-0 sm:hidden" style={{ borderColor: 'var(--line)' }}>
        {hienDauVao && (
          <li className="px-3 py-2.5">
            <b className="text-slate-100">{t('Đầu vào')}</b>
            <div className="mt-1 text-[13px] tabular-nums">L {b1(dauVao!.l)} · R {b1(dauVao!.r)} · {chuW(dauVao) || 'W —'} · S {b1(dauVao!.s)} · OVR {ovrDauVao(dauVao!)}</div>
          </li>
        )}
        {luot.map((l) => {
          const huy = l.trangThai === 'cancelled'; const nl = laDv(l) ? null : nhanLuot(l, ft);
          return (
            <li key={`${l.attemptNo}-${l.kind}`} className={`border-t px-3 py-2.5 first:border-t-0 ${huy ? 'opacity-70' : ''}`} style={{ borderColor: 'var(--line)' }}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <b className="text-slate-100">{nhanCua(l)}</b>{tag(l) && <span className="ml-1.5 text-xs text-late">{tag(l)}</span>}
                  <div className="text-xs text-slate-500">{l.tuan ?? O_TRONG} · {l.lop ?? O_TRONG}</div>
                </div>
                {nl && <NhanLuot x={nl} />}
              </div>
              {!huy && (ft
                ? <dl className="m-0 mt-1.5 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-[13px]">
                    <dt className="text-slate-500">{t('Điểm')}</dt><dd className="m-0 tabular-nums">{(() => { const d = diem5(l); return `L ${b1(d.l)} · R ${b1(d.r)} · W1 ${b1(d.w1)} · W2 ${b1(d.w2)} · S ${b1(d.s)}`; })()}</dd>
                    <dt className="text-slate-500">Overall</dt><dd className="m-0 tabular-nums">{ovrLuot(l)}</dd>
                    {!laDv(l) && <><dt className="text-slate-500">{t('Kỳ vọng')}</dt><dd className="m-0 tabular-nums">{b1(l.kyVong)}</dd></>}
                  </dl>
                : <div className="mt-1.5">{l.kyNang.map((k) => (
                    <span key={k.k} className={`mr-1 inline-flex rounded px-1.5 text-[12px] font-semibold tabular-nums ${lopTheMon(l, k)}`}>
                      {dich(k.nhan)} {k.diem ?? O_TRONG}{k.tong ? `/${k.tong}` : ''}
                    </span>))}</div>)}
            </li>
          );
        })}
        {hangThi && tt && (
          <li className="border-t-2 px-3 py-2.5" style={{ borderColor: 'var(--line)', background: 'var(--surface-2)' }}>
            <b className="text-slate-100">{t('Thi thật')}</b><span className="ml-1 text-xs text-slate-400">{chuThi ?? (coDauVao ? t('so đầu vào') : null)}</span>
            {coDiemThi && <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[13px] tabular-nums">
              <span>L {b1(tt.l)}<Chenh moi={tt.l} cu={dauVao?.l ?? null} /></span><span>R {b1(tt.r)}<Chenh moi={tt.r} cu={dauVao?.r ?? null} /></span>
              <span>W {b1(tt.w)}<Chenh moi={tt.w} cu={dauVao?.w ?? null} /></span><span>S {b1(tt.s)}<Chenh moi={tt.s} cu={dauVao?.s ?? null} /></span>
              <span>OVR {b1(tt.ovr)}<Chenh moi={tt.ovr} cu={dauVao?.ovr ?? null} /></span>
            </div>}
          </li>
        )}
      </ul>
    </>
  );
}

/**
 * MỤC "BƯỚC TIẾP" (OV-8a → OV-13m) — ngay dưới kết quả thi thật: một dòng trạng thái + nút mở panel Bước tiếp TRONG ngăn này (thay nội dung, "← Tổng kết").
 */
function MucBuocTiep({ bt, onMo }: { bt: NonNullable<TongKet['buocTiep']>; onMo: () => void }) {
  const { homNay } = useNgayNghiepVu();
  const chu = !bt.chon ? (bt.coTheChon ? null : t('Chờ chọn bước tiếp'))
    : bt.hen ? t('Hẹn bắt đầu {tuan} · {lop}', { tuan: tuanLich(bt.hen, homNay), lop: bt.henLop ?? O_TRONG }) : t('Đã chọn: {chon}', { chon: NHAN_SAU_THI[bt.chon] });
  return (
    <section aria-label={t('Bước tiếp')} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-khung border px-3 py-2.5" style={{ background: 'var(--surface-2)', borderColor: 'var(--line)' }}>
      <span className="text-xs text-slate-500">{t('Bước tiếp')}</span>
      {chu && <span className="text-sm text-slate-200">{chu}{bt.chon && bt.luc ? <span className="text-slate-400"> · {ngay(bt.luc, homNay)}{bt.boi ? ` · ${bt.boi}` : ''}</span> : null}</span>}
      {/* SUA-LUU-TRU (việc 5): kết quả đổi sau khi chọn — nhắc nhẹ, "Xem" mở panel Bước tiếp. */}
      {bt.kqDaDoi && <span className="text-sm text-soon">{t('Kết quả đã đổi — xem lại bước tiếp?')}</span>}
      <span className="flex-1" />
      {bt.coTheChon && <button type="button" className={`btn btn-sm min-h-[44px] sm:min-h-0 ${bt.chon ? '' : 'btn-primary'}`} onClick={onMo}>{bt.chon ? t('Xem') : t('Chọn bước tiếp ›')}</button>}
    </section>
  );
}

/**
 * NGĂN "TỔNG KẾT LỘ TRÌNH" (PR-TK, TK-8) — chỉ lộ trình ĐÃ ĐÓNG, số lấy từ bản chụp (đóng băng). FT: Đích → Thi thật → Hướng tiếp (kết quả thi thật do GVCN nhập,
 * máy so với Target lúc đóng); lớp thường: Cuối khoá % → Hướng tiếp. Dưới: lượt Test từng lượt. Chân: Mở hồ sơ · Đóng. Chữ đúng mockup.
 */
export function NganTongKet({ cycleId, onClose, onDoi }: { cycleId: number; onClose: () => void; onDoi?: () => void }) {
  const { homNay } = useNgayNghiepVu();
  const { data, loading, error, reload } = useApi<TongKet>(`/lo-trinh/${cycleId}/tong-ket`, [cycleId]);
  /* Rà 11/11 G4-11: Hoàn tác Bước tiếp / Lộ trình mới mở lại lộ trình → không còn Tổng kết (404 "Lộ trình chưa kết thúc") — đóng ngăn (bỏ `tong-ket=` ở nơi gọi), như HL-17. */
  useEffect(() => { if (error?.status === 404) onClose(); }, [error?.status]);   // eslint-disable-line react-hooks/exhaustive-deps -- chỉ theo mã lỗi
  /* OV-11d (HV-9): Nhập kết quả / Học tiếp / Học lại THAY nội dung ngăn (dòng "← Tổng kết", như `NganCase`) — không panel chồng. */
  const [view, setView] = useState<{ loai: 'nhap' } | { loai: 'buoc-tiep' } | null>(null);
  const chuongTrinh = data ? (data.loai === 'ft' ? 'Fast Track' : dich(data.ten)) : null;
  const ft = data?.loai === 'ft';
  const kq = data?.ketQua;
  const soMt = (data?.luot ?? []).filter((l) => !(ft && data?.dauVaoNguon === 'mt0' && l.kind === 'mt0' && l.trangThai !== 'cancelled')).length;
  const veTongKet = () => setView(null);
  const daDoi = () => { setView(null); reload(); onDoi?.(); };
  const quayLai = { nhan: t('Tổng kết'), onClick: veTongKet };
  if (data && view?.loai === 'nhap') {
    return <PanelSauThi cycleId={cycleId} em={data.hocVien} lop={data.lop} quayLai={quayLai} onDong={veTongKet} onDaLam={() => { reload(); onDoi?.(); }} onTiep={null} />;
  }
  if (data && view?.loai === 'buoc-tiep') {
    return <PanelBuocTiep cycleId={cycleId} hocVien={data.hocVien} lop={data.lop} quayLai={quayLai} onClose={veTongKet} onDone={() => { reload(); onDoi?.(); }} />;
  }
  /* OV-11d (HV-7): lộ trình đóng bằng Kết luận CŨ (không điểm thi thật) — ô Thi thật nói đúng nguồn, không "Chờ kết quả thi thật". */
  const ketLuanCu = kq?.loai === 'ft' && kq.ovr === null && !kq.khongThi && !kq.khongCoThi && (kq.ketLuan === 'reached' || kq.ketLuan === 'not_reached') ? kq.nhan : null;
  return (
    <>
      <KhungPanel tieuDe={t('Tổng kết lộ trình')} hocVien={data ? `${data.hocVien.ten} · ${chuongTrinh}` : null} rong="rong" onDong={onClose}
        chan={{ huy: null, phu: data ? <Link className="btn btn-ghost min-h-[44px] sm:min-h-0" to={duongHoSoHocVien(data.hocVien.id, { loTrinh: cycleId })}>{t('Mở hồ sơ')}</Link> : undefined,
          chinh: <button type="button" className="btn min-h-[44px] sm:min-h-0" onClick={onClose}>{t('Đóng')}</button> }}>
        {error && <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} />}
        {loading && !data && <Skeleton rows={6} />}
        {data && kq && (
          <div className="space-y-3">
            {/* Chủ SP 08/12 (PTA rà): thẻ Thi thật nhận phần rộng để L · R · W · S · Sửa một hàng; Đích / Hướng tiếp ôm nội dung. */}
            <div className={`grid gap-1.5 ${ft ? 'sm:grid-cols-[auto_18px_1fr_18px_minmax(120px,auto)]' : 'sm:grid-cols-[1.5fr_18px_1fr]'}`}>
              {kq.loai === 'ft' ? (
                <>
                  <O nho={t('Đích')}>
                    <Lon em="Target">{data.khongCamKet ? hienTargetKck(data.dich.target !== null ? b1(data.dich.target) : null, true) : b1(data.dich.target)}</Lon>
                    {data.dich.thiDuKien && <div className="mt-0.5 text-xs tabular-nums text-slate-400">{t('Thi {ngay}', { ngay: dich(data.dich.thiDuKien) })}</div>}
                  </O>
                  {MUI}
                  {kq.ovr !== null ? (
                    <O nho={`${t('Thi thật')}${kq.ngay ? ` · ${ngay(kq.ngay, homNay)}` : ''}`}>
                      <Lon em="OVR">{b1(kq.ovr)}</Lon>
                      {/* TL-GV (v20): điểm kỹ năng = ô hộp → hộp Tuần dạy (GV · số tuần · %). */}
                      <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs tabular-nums text-slate-400 sm:flex-nowrap">{(['l', 'r', 'w', 's'] as const).map((k) => (
                        <span key={k} className="inline-flex items-center gap-1">{k.toUpperCase()}{kq[k] != null
                          ? <OTuanDay kn={k} cycleId={cycleId} ten={data.hocVien.ten} diem={kq} target={data.dich.target} nhan={`${k.toUpperCase()} ${b1(kq[k])}`}><span className="text-[14px] font-semibold text-slate-100">{b1(kq[k])}</span></OTuanDay>
                          : b1(kq[k])}</span>))}
                        {/* SUA-LUU-TRU (việc 1): sửa kết quả đã nhập — cả em đã lưu trữ (cùng quyền nhập). */}
                        {kq.coTheNhap && <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 font-semibold sm:min-h-0" onClick={() => setView({ loai: 'nhap' })}>{t('Sửa')}</button>}</div>
                      {kq.nhan && <div className="mt-1.5"><Nhan tone={kq.ketLuan === 'reached' ? 'doing' : kq.ketLuan === 'not_reached' ? 'bad' : 'muted'}>{dich(kq.nhan)}</Nhan></div>}
                    </O>
                  ) : kq.khongCoThi ? (
                    <O nho={t('Thi thật')} cho><div className="text-sm font-semibold text-slate-500">{O_TRONG}</div></O>
                  ) : ketLuanCu ? (
                    <O nho={t('Thi thật')}><div className="text-sm font-semibold leading-snug text-slate-200">{t('Kết luận cũ: {kl}', { kl: dich(ketLuanCu) })}</div></O>
                  ) : (
                    <O nho={t('Thi thật')} cho>
                      <div className="text-sm font-semibold leading-snug text-slate-400">{kq.khongThi ? t('Không thi') : t('Chờ kết quả thi thật')}</div>
                      {kq.coTheNhap && <div className="mt-2"><button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={() => setView({ loai: 'nhap' })}>{kq.khongThi ? t('Sửa') : t('Nhập kết quả')}</button></div>}
                    </O>
                  )}
                  {MUI}
                </>
              ) : (
                <>
                  {data.kyThi ? (
                    /* P13 KET-PET: kết quả thi thật theo điểm Cambridge (Overall · Grade · CEFR) thay ô Final Test. */
                    <O nho={`${t('Thi thật {ten}', { ten: data.kyThi.ten })}${data.ngayThiKyThi ? ` · ${ngay(data.ngayThiKyThi, homNay)}` : ''}`} cho={!data.thiThatKyThi}>
                      {data.thiThatKyThi
                        ? <><Lon>{data.thiThatKyThi.khongThi ? t('Không thi') : data.thiThatKyThi.tong}</Lon>
                          {!data.thiThatKyThi.khongThi && <div className="mt-0.5 text-xs tabular-nums text-slate-400">{chuGradeKyThi(data.thiThatKyThi)}</div>}
                          {!data.thiThatKyThi.khongThi && data.thiThatKyThi.dat !== null && <div className="mt-1.5"><Nhan tone={data.thiThatKyThi.dat ? 'doing' : 'bad'}>{data.thiThatKyThi.dat ? t('Đạt Target') : t('Chưa đạt Target')}</Nhan></div>}</>
                        : <div className="text-sm font-semibold text-slate-400">{t('Chờ kết quả thi thật')}</div>}
                    </O>
                  ) : kq.tyLe === null
                    ? <O nho={kq.tenBai ?? 'Final Test'} cho><div className="text-sm font-semibold text-slate-400">{t('Chưa có điểm')}</div></O>
                    : <O nho={kq.tenBai ?? 'Final Test'}><Lon><span className={kq.dai ? lopMuc(mucTuDai(kq.dai, kq.nguong)) : ''}>{chuPhanTram(kq.tyLe * 100)}</span></Lon>{kq.dai && DAI[kq.dai] && <div className="mt-1.5"><Nhan tone={DAI[kq.dai].tone}><span className={DAI[kq.dai].tone === 'muted' ? MAU_MUC.soon : undefined}>{DAI[kq.dai].nhan}</span></Nhan></div>}</O>}
                  {MUI}
                </>
              )}
              <O nho={t('Hướng tiếp')}>
                <div className="mt-1">{data.buocTiep && !data.buocTiep.chon ? <span className="text-sm text-slate-400">{t('Chờ chọn bước tiếp')}</span>
                  : data.huongTiep.nhan ? <Nhan tone={toneHuong(data.huongTiep.nhan)}>{dich(data.huongTiep.nhan)}</Nhan> : <OTrong />}</div>
              </O>
            </div>

            {data.buocTiep && <MucBuocTiep bt={data.buocTiep} onMo={() => setView({ loai: 'buoc-tiep' })} />}

            <div className="flex flex-wrap gap-x-3.5 gap-y-1 text-[13px] text-slate-400">
              {/* Chủ SP 12/11: FT có hàng "Đầu vào" đủ kỹ năng trong bảng MT — dòng này giữ Đầu vào cho lớp thường. */}
              {[[t('Lớp'), data.lop], [t('GVCN'), data.gvcn], [t('Đầu vào'), !ft ? dauVaoThuong(data.dauVaoKn) : null], ...(ft ? [] : [['Target', data.kyThi ? (data.target !== null ? fmtBand(data.target) : null) : data.khongCamKet ? hienTargetKck(data.target !== null ? b1(data.target) : null, true) : data.target !== null ? b1(data.target) : null]]), [t('Thời gian'), dich(data.thoiGian)],
                ...(kq.loai === 'thuong' && kq.kqdr ? [[t('Kết quả đầu ra'), chuKqdr(kq.kqdr)]] : [])]
                .filter(([, v]) => v).map(([k, v]) => <span key={k as string}>{k} <b className="font-semibold text-slate-200">{v}</b></span>)}
            </div>

            {/* N264: số lượt không đếm dòng "Đầu vào · MT0" (như ca không MT0 không đếm dòng Đầu vào). */}
            <p className="m-0 text-xs font-bold text-slate-400">{ft ? 'Mock Test' : t('Kết quả Test')}{soMt > 0 && <span className="ml-1 font-normal tabular-nums text-slate-500">{soMt}</span>}</p>
            {data.luot.length === 0
              ? <div className="rounded-khung border py-8 text-center font-semibold text-slate-300" style={{ borderColor: 'var(--line)' }}>{t('Chưa có lượt Test nào')}</div>
              : <BangLuot luot={data.luot} ft={!!ft} dauVao={ft ? { ...data.dauVaoKn, ovr: data.dauVao, l: data.dauVaoKn?.l ?? null, r: data.dauVaoKn?.r ?? null, w: data.dauVaoKn?.w ?? null, s: data.dauVaoKn?.s ?? null } : null}
                  thiThat={kq?.loai === 'ft' && !kq.khongCoThi ? { l: kq.l, r: kq.r, w: kq.w, s: kq.s, ovr: kq.ovr, khongThi: kq.khongThi } : null} dvMt0={data.dauVaoNguon === 'mt0'} />}
            {data.caseXong.length > 0 && (
              <>
                <p className="m-0 text-xs font-bold text-slate-400">{t('Case đã hoàn thành')}<span className="ml-1 font-normal tabular-nums text-slate-500">{data.caseXong.length}</span></p>
                <ul className="m-0 list-none rounded-khung border p-0 text-[13px]" style={{ borderColor: 'var(--line)' }}>
                  {data.caseXong.map((c) => (
                    <li key={c.id} className="flex flex-wrap items-baseline gap-x-2 border-t px-3 py-2 first:border-t-0" style={{ borderColor: 'var(--line)' }}>
                      <b className="text-slate-100">{tenKyNang(c.ten)}</b>
                      {c.mucSos ? <NhanS muc={c.mucSos} /> : null}
                      {c.dongLuc && <span className="tabular-nums text-slate-500">{ngay(c.dongLuc, homNay)}</span>}
                      {c.ketQua && <span className="min-w-0 text-slate-300">{c.ketQua}</span>}
                    </li>
                  ))}
                </ul>
              </>
            )}

            {data.ghiNhan.length > 0 && (
              <>
                <p className="m-0 text-xs font-bold text-slate-400">{t('Ghi nhận theo tuần')}</p>
                <div className="rounded-khung border" style={{ borderColor: 'var(--line)' }}>
                  {data.ghiNhan.map((g) => (
                    <section key={g.tuNgay} className="border-t px-3 py-2 first:border-t-0" style={{ borderColor: 'var(--line)' }} aria-label={g.tuan}>
                      <h3 className="m-0 text-[13px] font-bold tabular-nums text-slate-100">{g.tuan}</h3>
                      <ul className="m-0 mt-1 list-none space-y-1 p-0 text-[13px]">
                        {g.ds.map((x, i) => (
                          <li key={i} className="grid grid-cols-[6.5rem_1fr] items-baseline gap-x-2">
                            <span className="text-slate-500">{nhanGhiNhan(x.loai)}</span>
                            <span className="min-w-0 text-slate-200">{x.noiDung}{x.nguoi && <span className="ml-1.5 whitespace-nowrap text-slate-500">· {x.nguoi}</span>}</span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </KhungPanel>
    </>
  );
}
