import { useEffect, useRef, useState, type ReactNode } from 'react';
import { api } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { KhungPanel, Truong } from '../../ui/KhungPanel.tsx';
import { ONgay } from '../../ui/ONgay.tsx';
import { ChonLop } from '../../ui/ChonLop.tsx';
import { TrangThaiLuu, type DaLuuPanel } from '../../ui/KhuonViec.tsx';
import { LoiTaiNho, NutChon } from '../../ui/ui.tsx';
import { NutMon } from '../../ui/NutMon.tsx';
import { useLoiForm } from '../../ui/loiForm.tsx';
import { kemGiao, useHopGiaoViec } from '../../ui/HopGiaoViec.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { ENTRY_SKILLS, ROUTE_KHAC, ROUTE_LO_TRINH_MOI, TEN_LO_TRINH_TOI_DA, ROUTE_NAME, kiemLopLoTrinhMoi, lopChonLoTrinhMoi, routeGoiYLoTrinhMoi, thuNgay, tuanChonDuoc, tuanLich, quyCheLoTrinhMoi, type ViecSeGiao, type ViecSinh } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { KhoiKhiLuu } from './HopTamDungKetThuc.tsx';
import type { TrangThaiBuocTiep } from './PanelBuocTiep.tsx';
import { OTrong } from '../../ui/Nhan.tsx';

type LopDich = { id: number; code: string; ft: boolean; route: string | null; tenChuongTrinh: string | null; branchCode: string; siSo?: number };
type XemTruoc = { routeGoiY: string; route: string; loi: string | null; dong: string[]; lopGiu: { id: number; code: string } | null; monDangKy?: string[] | null; viec?: ViecSeGiao[]; tinNgay?: string | null };

/** Giá trị sau `ms` mili giây không đổi — ô Tên lộ trình gõ từng chữ không gọi xem trước mỗi chữ. */
function useChamLai<T>(v: T, ms = 400): T {
  const [g, setG] = useState(v);
  useEffect(() => { const h = setTimeout(() => setG(v), ms); return () => clearTimeout(h); }, [v, ms]);
  return g;
}

/** Một bước đánh số của form Lộ trình mới — N254: khối Học tiếp dùng cùng kiểu. */
const buoc = (so: number, nhan: ReactNode, con: ReactNode) => (
  <section className="flex flex-col gap-2 border-b pb-3.5 last:border-b-0" style={{ borderColor: 'var(--line)' }} aria-label={typeof nhan === 'string' ? nhan : undefined}>
    <span className="flex items-baseline gap-2 text-[13px] font-semibold text-slate-300"><span className="tabular-nums text-slate-500">{so}</span>{nhan}</span>
    {con}
  </section>
);
/** Ô "Bắt đầu" (OV-13m): Ngay bây giờ / Thứ Hai tuần … — Lộ trình mới và Học tiếp (N254). `daBatDau` = tuần đã bắt đầu (nút đầu ghi tuần thay "Ngay bây giờ"). */
function OBatDau({ value, onChange, disabled, daBatDau }: { value: string; onChange: (v: string) => void; disabled?: boolean; daBatDau?: string | null }) {
  const { homNay } = useNgayNghiepVu();
  const hn = homNay ?? '';
  const tuan = tuanChonDuoc(hn, 4);
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <NutChon dau={null} chon={value === 'ngay'} disabled={disabled} onClick={() => onChange('ngay')}>{value === 'ngay' && daBatDau ? tuanLich(daBatDau, hn) : t('Ngay bây giờ')}</NutChon>
      {/* N254 (PTA 16/12): đã bắt đầu → không còn chọn tuần khác (ẩn nút hẹn); K7: nút hẹn ghi mã tuần. */}
      {!daBatDau && <NutChon dau={null} chon={value !== 'ngay'} disabled={disabled} onClick={() => { if (value === 'ngay') onChange(tuan[0] ?? 'ngay'); }}>{tuanLich(tuan[0] ?? hn, hn)}</NutChon>}
      {value !== 'ngay' && (
        <select className="field w-auto" aria-label={t('Tuần bắt đầu LT')} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
          {tuan.map((m) => <option key={m} value={m}>{tuanLich(m, hn)} · {thuNgay(m, hn)}</option>)}
        </select>
      )}
    </div>
  );
}
/** Hộp "Tạm dừng / Kết thúc học" ngay trong panel Bước tiếp / Sau thi (k4 b): ô "Có thể quay lại học" TẮT sẵn vì vừa có KQ thi thật. */
export type GiaTriDung = { ngay: string; lyDo: string; quayLai: boolean };
export function KhoiDung({ v, onChange, loTrinh, disabled, daLuu }: { v: GiaTriDung; onChange: (v: GiaTriDung) => void; loTrinh: string | null; disabled?: boolean;
  /** N251: lựa chọn đã lưu, sửa tại chỗ — bỏ khối "Khi lưu, web sẽ". */ daLuu?: boolean }) {
  const { homNay } = useNgayNghiepVu();
  const dong = v.quayLai
    ? [t('Đưa HV vào Lưu trữ · Tạm dừng'), t('Đóng lộ trình {lt} · KQ thi giữ ở hồ sơ', { lt: loTrinh ?? '' }), t('Quay lại học ở Lưu trữ mở Lộ trình mới')]
    : [t('Đưa HV vào Lưu trữ · Kết thúc học'), t('Kết thúc lộ trình {lt} · KQ thi giữ ở hồ sơ', { lt: loTrinh ?? '' }), t('Việc Bước tiếp xong')];
  return (
    <div className="flex flex-col gap-3">
      <Truong nhan={t('Từ ngày')}><div className="max-w-[220px]"><ONgay kieu="ngay" value={v.ngay || homNay || null} onChange={(ngay) => onChange({ ...v, ngay })} toiDa={homNay ?? undefined} disabled={disabled} /></div></Truong>
      <Truong nhan={t('Lý do')} tuyChon>
        <input className="field w-full" maxLength={2000} autoComplete="off" value={v.lyDo} disabled={disabled} onChange={(e) => onChange({ ...v, lyDo: e.target.value })} />
      </Truong>
      <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-sm sm:min-h-0">
        <input type="checkbox" className="h-4 w-4" checked={v.quayLai} disabled={disabled} onChange={(e) => onChange({ ...v, quayLai: e.target.checked })} />
        <b className="font-semibold text-slate-100">{t('Có thể quay lại học')}</b>
      </label>
      {!daLuu && <KhoiKhiLuu dong={dong} vang={!v.quayLai} />}
    </div>
  );
}

/**
 * HỌC TIẾP (N51, chủ SP 18/11) — ngay trong panel Bước tiếp / Sau thi như hộp "Tạm dừng / Kết thúc học": cùng lộ trình chạy tiếp, lớp cũ, Target cũ.
 * N254 (chủ SP 16/12): cùng bộ ô, cùng kiểu đánh số với form Lộ trình mới (trừ ô Lộ trình); MT của lộ trình giữ nguyên ở chỗ sẵn có (chủ SP 16/12 bỏ khối MT). `thanHocTiep` = thân POST; `loiHocTiep` = ô còn thiếu.
 */
/** N126 ⑫: `thi` = "Thi tiếp" (ngày `YYYY-MM-DD` HOẶC tháng `YYYY-MM`, '' = không đổi) · `mon` = kỹ năng học (undefined = giữ môn đang học).
 *  N254: `batDau` = 'ngay' / Thứ Hai hẹn · `soMt` = Số lượng MT (undefined = giữ, '' = mặc định lộ trình). */
export type GiaTriHocTiep = { tg: string | null; lopKhac: boolean; lopMoiId: number | null; thi: string; mon?: string[] | null; batDau: string; soMt?: string;
  /** N367: việc sẽ giao nếu chuyển ngay sang lớp khác (về cùng danh sách lớp), cho hộp báo; không gửi lên. */ viec?: ViecSeGiao[]; /** N563: lớp → BPXL có tin nếu chuyển ngay. */ lopTin?: readonly LopTin[] };
/** Đợt 87: bước tiếp mới chọn hướng, lớp, tuần, môn, chưa gõ chữ nào → đóng thì hỏi "Bỏ thay đổi?" (`chan.chiChon`). Lộ trình mới có nhiều ô gõ, giữ câu cũ. */
export const chiChonSauThi = (chon: string | null, h: GiaTriHocTiep, d: GiaTriDung): boolean => (chon === 'hoc_tiep' ? !h.tg?.trim() && !h.thi && !h.soMt?.trim() : chon !== 'lo_trinh_moi' && !d.lyDo.trim());
/** Sửa ô: việc sẽ giao, BPXL chỉ có tin. */
export type SeGiaoO = { viec: ViecSeGiao[]; tin: string[] };
export type LopTin = { id: number; tinNgay?: string | null };
/** BPXL chỉ có tin khi lưu Học tiếp sang lớp khác ngay hôm nay (N563). */
export const tinHocTiep = (v: GiaTriHocTiep, ds = v.lopTin): string[] => { const x = v.lopKhac && v.batDau === 'ngay' ? ds?.find((l) => l.id === v.lopMoiId)?.tinNgay : null; return x ? [x] : []; };
/** Việc sẽ giao khi lưu Học tiếp sang lớp khác ngay hôm nay. */
export const viecHocTiep = (v: GiaTriHocTiep): ViecSeGiao[] => (v.lopKhac && v.lopMoiId && v.batDau === 'ngay' ? v.viec ?? [] : []);
/** N543: hẹn tuần cũng giao việc ngay lúc lưu → hỏi máy chủ theo tuần, lớp. null = không phải hỏi (chưa chọn lớp, hoặc sang lớp khác ngay: `viecHocTiep`). */
export const duongViecHocTiep = (cycleId: number, v: GiaTriHocTiep): string | null => (v.lopKhac && (!v.lopMoiId || v.batDau === 'ngay') ? null
  : `/cycles/${cycleId}/buoc-tiep/viec?chon=hoc_tiep${v.batDau !== 'ngay' ? `&tuan=${v.batDau}` : ''}${v.lopKhac ? `&lop=${v.lopMoiId}` : ''}`);
export const HOC_TIEP_TRONG: GiaTriHocTiep = { tg: null, lopKhac: false, lopMoiId: null, thi: '', batDau: 'ngay' };
export const thanHocTiep = (v: GiaTriHocTiep) => ({
  chon: 'hoc_tiep' as const, ...(v.tg?.trim() ? { mucTieu: v.tg.trim().replace(',', '.') } : {}), ...(v.lopKhac && v.lopMoiId ? { lopMoiId: v.lopMoiId } : {}),
  ...(v.thi ? { thiTiep: v.thi } : {}), ...(v.mon !== undefined ? { monDangKy: v.mon } : {}),
  ...(v.batDau !== 'ngay' ? { batDau: v.batDau } : {}), ...(v.soMt !== undefined ? { soMt: v.soMt.trim() ? Number(v.soMt.trim()) : null } : {}),
});
export const loiSoMtCua = (soMt: string | undefined) => (soMt?.trim() && !/^(?:[1-9]|1\d|20)$/.test(soMt.trim()) ? t('Số lượng MT: số nguyên 1–20') : null);
/** N254 (PTA 16/12): Target sai báo ngay tại ô — cùng luật máy chủ `docTarget` (0–9 bước 0.5, có thể kèm KCK). Trống = giữ / chưa có. */
export const loiTargetCua = (tg: string | null | undefined) => {
  const m = /^(\d+(?:[.,]\d+)?)?\s*(kck)?$/i.exec(tg?.trim() ?? '');
  const so = m?.[1] ? Number(m[1].replace(',', '.')) : null;
  return tg?.trim() && (!m || (so !== null && !(so >= 0 && so <= 9 && Number.isInteger(so * 2)))) ? t('Target phải từ 0 đến 9, bước 0,5.') : null;
};
/** N126 ⑫ (N121): ô "Thi tiếp" — MỘT ô gõ ngày dd/mm/yyyy HOẶC tháng mm/yyyy + nút lịch; trống = chưa có lịch. */
export function OThiTiep({ value, onChange, disabled, ngan }: { value: string; onChange: (v: string) => void; disabled?: boolean;
  /** N224 ⑨ (hộp Quay lại học, chủ SP "nhiều chữ quá"): gợi ý "mm/yyyy", không dòng phụ đọc lại ngày dưới ô (vẫn gõ được ngày). */ ngan?: boolean }) {
  const { homNay } = useNgayNghiepVu();
  /* N254 (K6): không dòng phụ đọc lại ngày dưới ô (chữ lặp "09/2027" + "SEP 2027"). */
  return <div className="max-w-[300px]"><ONgay kieu="ngay-hoac-thang" ariaLabel={t('Thi tiếp')} value={value} goiY={ngan ? 'mm/yyyy' : t('dd/mm/yyyy hoặc mm/yyyy')} khongPhu toiThieu={homNay ?? undefined} onChange={onChange} disabled={disabled} /></div>;
}
/** id ô Lớp của Học tiếp = `lf.oId('lop-hoc-tiep')` ở form gọi (`loiHocTiep`) — "n ô cần sửa ↑" nhảy tới ô / nút Thử lại. */
const O_LOP_HOC_TIEP = 'o-lop-hoc-tiep';
const CHU_KHONG_HOC_TIEP = () => t('Chỉ khi HV đang học lộ trình này — chọn Lộ trình mới.');
export const loiHocTiep = (v: GiaTriHocTiep, bt: TrangThaiBuocTiep) => (bt.hocTiepDuoc === false ? [{ khoa: 'chon', nhan: t('Học tiếp'), lyDo: CHU_KHONG_HOC_TIEP() }]
  : v.lopKhac && !v.lopMoiId ? [{ khoa: 'lop-hoc-tiep', nhan: t('Lớp'), lyDo: t('Chọn lớp') }]
  : v.mon?.length === 0 ? [{ khoa: 'mon-hoc-tiep', nhan: t('Môn học'), lyDo: t('Chọn ít nhất một môn.') }]
  : loiTargetCua(v.tg) ? [{ khoa: 'target-hoc-tiep', nhan: 'Target', lyDo: loiTargetCua(v.tg)! }]
  : bt.route !== ROUTE_KHAC && loiSoMtCua(v.soMt) ? [{ khoa: 'so-mt-hoc-tiep', nhan: t('Số lượng MT'), lyDo: loiSoMtCua(v.soMt)! }] : []);
export function KhoiHocTiep({ bt, v, onChange, loTrinh, bamLuu, disabled, nen = 'var(--surface)', daBatDau }: {
  bt: TrangThaiBuocTiep; v: GiaTriHocTiep; onChange: (v: GiaTriHocTiep) => void; loTrinh: string | null; bamLuu?: boolean; disabled?: boolean;
  /** Chủ SP 18/11 "khung rõ": nền khối khác nền chỗ đặt (panel hồ sơ: trên nền nhấn `CanLam` → surface; panel Sau thi: trên surface → surface-2). */
  nen?: string;
  /** N254 (Học tiếp đã lưu): tuần đã bắt đầu — nút đầu ô Bắt đầu ghi tuần đó. */
  daBatDau?: string | null;
}) {
  const dsLop = useApi<{ lop: LopDich[]; viec?: ViecSeGiao[] }>(v.lopKhac ? `/students/${bt.studentId}/hoc-lai/lop-dich?hocTiep=1` : null, [v.lopKhac, bt.studentId]);
  const ds = lopChonLoTrinhMoi(loTrinh ?? 'LT1', dsLop.data?.lop ?? []).filter((l) => l.id !== bt.lopNay?.id);
  /* Lộ trình đã đóng / em tạm dừng, đã nghỉ: không có gì để "học tiếp" — nói lý do + bước kế, không bày ô. */
  if (bt.hocTiepDuoc === false) return <p role="alert" className="m-0 text-[13px] text-soon">{CHU_KHONG_HOC_TIEP()}</p>;
  const loiSoMt = loiSoMtCua(v.soMt);
  const loiTg = loiTargetCua(v.tg);
  let so = 0;
  return (
    <div className="flex flex-col gap-3.5 rounded-khung border p-3.5" style={{ borderColor: 'var(--line-strong)', background: nen }}>
      {/* Chủ SP 21/11: Target là MỘT ô điểm điền sẵn Target cũ — sửa thẳng, không nút "giữ / Sửa / Giữ Target"; để nguyên = giữ. */}
      {buoc(++so, 'Target', (
        <div className="flex flex-wrap items-center gap-2.5 text-[14px]">
          <input className="field w-24 tabular-nums" inputMode="decimal" autoComplete="off" aria-label="Target" aria-invalid={!!loiTg || undefined} placeholder={t('Ví dụ: 6.5')} value={v.tg ?? bt.target ?? ''} disabled={disabled}
            onChange={(e) => onChange({ ...v, tg: e.target.value === bt.target ? null : e.target.value })} />
          {loiTg && <span role="alert" className="text-sm text-bad">{loiTg}</span>}
        </div>
      ))}
      {/* N254 + N239: Số lượng MT của lộ trình đang học — điền sẵn, trống = mặc định lộ trình; tăng thì máy xếp thêm MT. */}
      {bt.route !== ROUTE_KHAC && buoc(++so, t('Số lượng MT'), (
        <div className="flex flex-wrap items-center gap-2.5 text-[14px]">
          <input className="field w-24 tabular-nums" type="number" inputMode="numeric" step={1} min={1} max={20} autoComplete="off" aria-label={t('Số lượng MT')}
            aria-invalid={!!loiSoMt || undefined} placeholder={loTrinh === 'RF' ? '2' : '3'} value={v.soMt ?? (bt.soMt != null ? String(bt.soMt) : '')} disabled={disabled}
            onChange={(e) => onChange({ ...v, soMt: e.target.value === (bt.soMt != null ? String(bt.soMt) : '') ? undefined : e.target.value })} />
          {loiSoMt && <span role="alert" className="text-sm text-bad">{loiSoMt}</span>}
        </div>
      ))}
      {buoc(++so, t('Bắt đầu'), <OBatDau value={v.batDau} onChange={(batDau) => onChange({ ...v, batDau })} disabled={disabled} daBatDau={daBatDau} />)}
      {/* N126 ⑫: thời gian thi tiếp + kỹ năng học (lưu vào lịch thi HV + môn đăng ký). */}
      {buoc(++so, t('Thi tiếp'), <OThiTiep value={v.thi} onChange={(thi) => onChange({ ...v, thi })} disabled={disabled} />)}
      {buoc(++so, t('Lớp'), (
        <div className="flex flex-col gap-2">
          <div role="radiogroup" aria-label={t('Lớp')} className="flex flex-wrap gap-1.5">
            <NutChon dau={null} chon={!v.lopKhac} disabled={disabled} onClick={() => onChange({ ...v, lopKhac: false })}>{t('Giữ {lop}', { lop: bt.lopNay?.code ?? '' })}</NutChon>
            <NutChon dau={null} chon={v.lopKhac} disabled={disabled} onClick={() => onChange({ ...v, lopKhac: true })}>{t('Lớp khác')}</NutChon>
          </div>
          {/* Rà ngoài 01 B4: lỗi tải ≠ "Đang tải…" / rỗng — báo tại ô + Thử lại, lựa chọn khác giữ nguyên. */}
          {v.lopKhac && dsLop.error && !dsLop.data ? <LoiTaiNho id={O_LOP_HOC_TIEP} chu={t('Không tải được lớp.')} onRetry={dsLop.reload} className="" />
            : v.lopKhac && (
            <ChonLop id={O_LOP_HOC_TIEP} ariaLabel={t('Lớp khác')} value={v.lopMoiId} onChange={(id) => onChange({ ...v, lopMoiId: id, viec: dsLop.data?.viec, lopTin: dsLop.data?.lop })} invalid={bamLuu && !v.lopMoiId} tat={disabled}
              khongKhop={dsLop.data ? t('Không có lớp Fast Track khác đang chạy') : t('Đang tải…')} ds={ds} />
          )}
          {bamLuu && v.lopKhac && !v.lopMoiId && <p role="alert" className="m-0 text-[13px] text-bad">{t('Chọn lớp')}</p>}
        </div>
      ))}
      {loTrinh !== null && buoc(++so, t('Môn học'), (
        <>
          <NutMon ariaLabel={t('Môn học')} value={v.mon !== undefined ? v.mon : bt.monDangKy ?? null} disabled={disabled} onChange={(mon) => onChange({ ...v, mon })} />
          {v.mon?.length === 0 && <p role="alert" className="m-0 text-[13px] text-bad">{t('Chọn ít nhất một môn.')}</p>}
        </>
      ))}
    </div>
  );
}

/** Ô nhập, xem trước và lưu của Lộ trình mới. Hai chỗ vẽ: `PanelLoTrinhMoi` (panel Công việc) và khung Thi thật ở Hồ sơ HV (N373), một bộ luật. */
export function useLoTrinhMoi({ bt, hocVien, onSaved, mo = true, napLop = false }: { bt: TrangThaiBuocTiep; hocVien: { id: number; ten: string } | null; onSaved: (x: DaLuuPanel & { /** Lưu y cũ: không có gì để Hoàn tác. */ khongDoi?: boolean }, /** Số việc vừa giao từ hộp. */ soViec: number, /** 43c: việc chính vừa giao. */ viecSinh?: ViecSinh[]) => void;
  /** false = chưa chọn "Lộ trình mới": chưa gọi xem trước. */ mo?: boolean; /** Ô Lớp là một danh sách (panel Thi thật): nạp lớp cùng lúc mở form. */ napLop?: boolean }) {
  const { homNay } = useNgayNghiepVu();
  const hn = homNay ?? '';
  const [route, setRoute] = useState<string | null>(null);   // null = lộ trình gợi ý của máy chủ
  const [ten, setTen] = useState('');
  /* N50 (12): em đã đạt Target → ô Target mở sẵn, điền gợi ý +1.0 (sửa được, không chặn); chưa đạt → giữ Target như luật. */
  /* Chủ SP 21/11: Target là MỘT ô điểm điền sẵn (gợi ý +1.0 khi đã đạt, không thì Target cũ) — sửa thẳng; chỉ gửi khi khác Target cũ. */
  const [tg, setTg] = useState(bt.targetGoiY ?? bt.target ?? '');
  const [boTarget, setBoTarget] = useState(false);
  /* P8: undefined = môn của lộ trình cũ (máy chủ trả ở xem trước); chỉ gửi khi người dùng đổi. */
  const [mon, setMon] = useState<string[] | null | undefined>(undefined);
  const [batDau, setBatDau] = useState('ngay');
  const [thi, setThi] = useState('');   // N126 ⑫: "Thi tiếp" (ngày HOẶC tháng)
  const [soMt, setSoMt] = useState('');   // N239: Số lượng MT — trống = mặc định lộ trình (LT 3, RF 2)
  const [lopKhac, setLopKhac] = useState(false);
  const [lopMoiId, setLopMoiId] = useState<number | null>(null);
  const [taoViec, setTaoViec] = useState(false);   // N200 ② (L32): Giữ lớp — ô "Tạo việc" mặc định tắt (tắt → chỉ chuông GVCN)
  const [tt, setTt] = useState<'dang' | 'loi' | null>(null);
  const [loi, setLoi] = useState<string | null>(null);
  const [bamLuu, setBamLuu] = useState(false);
  const lf = useLoiForm();
  const tenCham = useChamLai(ten.trim());
  const tgMoi = !boTarget && tg.trim() && tg.trim().replace(',', '.') !== bt.target ? tg.trim().replace(',', '.') : null;
  const khac = (route ?? routeGoiYLoTrinhMoi(bt.route)) === ROUTE_KHAC;   // lộ trình cũ là "Khác" → máy chủ gợi ý lại "Khác": đủ ô Tên ngay từ đầu
  const q = new URLSearchParams({
    ...(khac ? { route: ROUTE_KHAC } : route ? { route } : {}), ...(khac && tenCham ? { routeTen: tenCham } : {}), ...(khac && boTarget ? { boTarget: '1' } : {}),
    ...(lopKhac && lopMoiId ? { lopMoiId: String(lopMoiId) } : {}), ...(batDau !== 'ngay' ? { batDau } : {}), ...(tgMoi ? { mucTieu: tgMoi } : {}),
    ...(mon !== undefined ? { mon: (mon ?? ENTRY_SKILLS).join(',') } : {}),
  }).toString();
  const xem = useApi<XemTruoc>(mo ? `/cycles/${bt.cycleId}/lo-trinh-moi/xem-truoc${q ? `?${q}` : ''}` : null, [q, mo]);
  const r = route ?? xem.data?.routeGoiY ?? null;
  const dsLop = useApi<{ lop: LopDich[] }>(lopKhac || (napLop && mo) ? `/students/${bt.studentId}/hoc-lai/lop-dich` : null, [lopKhac || (napLop && mo), bt.studentId]);
  /* Lớp đích hợp lệ (luật chung `kiemLopLoTrinhMoi`: mọi lớp FT — lộ trình theo em) — tìm mã lớp đã chọn. */
  const lopDung = (dsLop.data?.lop ?? []).filter((l) => r && !kiemLopLoTrinhMoi(r, { code: l.code, ft: l.ft, route: l.route }));
  const loiTen = khac && !ten.trim() ? t('Ghi tên lộ trình "Khác".') : null;
  const loiMon = mon?.length === 0 ? t('Chọn ít nhất một môn.') : null;
  const loiSoMt = khac ? null : loiSoMtCua(soMt);   // N329: lộ trình "Khác" không có lịch MT — không hỏi Số lượng MT
  const loiTg = boTarget ? null : loiTargetCua(tg);
  const loiLop = lopKhac && !lopMoiId ? t('Chọn lớp') : xem.data?.loi && !loiTen && !loiMon ? dich(xem.data.loi) : null;
  const lyDoTat = loiTen ?? loiMon ?? loiTg ?? loiSoMt ?? (loiLop ? (lopKhac ? t('Chọn lớp để lưu') : r === 'RF' ? t('Chọn lớp RF để lưu') : t('Chọn lớp đúng loại để lưu')) : null);
  const hen = batDau !== 'ngay' ? batDau : null;
  const tenLt = khac ? ten.trim() || t('Khác') : r ?? '';
  const nutChinh = hen ? t('Hẹn bắt đầu {tuan}', { tuan: tuanLich(hen, hn) }) : khac ? t('Mở lộ trình') : t('Mở lộ trình {lt}', { lt: r ?? '' });

  const loiO = [...(loiTen ? [{ khoa: 'ten', nhan: t('Tên lộ trình'), lyDo: loiTen }] : []), ...(lopKhac && !lopMoiId ? [{ khoa: 'lop', nhan: t('Lớp'), lyDo: t('Chọn lớp') }] : [])];
  /* N367: việc sẽ giao nếu lưu lúc này (Giữ lớp: chỉ khi tích "Tạo việc"; lớp khác: luôn) → hộp báo trước. */
  const seGiao = lopKhac ? !!lopMoiId : taoViec;
  const viecGiao = seGiao ? xem.data?.viec ?? [] : [];
  const tin = seGiao && xem.data?.tinNgay ? [xem.data.tinNgay] : [];
  const choXem = seGiao && !xem.data;   // chưa biết sẽ giao việc gì → chưa cho lưu (như Chuyển lớp)
  const hop = useHopGiaoViec();
  /** `sua`: sửa ô của Lộ trình mới ĐÃ LƯU (khung thi thật, nút Đổi) — cùng thân, máy chủ chỉ đổi ô; Hoàn tác trả ô cũ.
   *  `giao`: trả lời từ hộp giao việc (lỗi ném lại cho hộp hiện). Sửa ô không đụng Lớp / Bắt đầu / Tạo việc, hay chỉ dời tuần của một hẹn (việc đã giao, đổi theo) thì giữ câu trả lời cũ, không hỏi lại. */
  const luu = async (sua = false, giao?: boolean, /** Nơi gọi tự báo lỗi (hộp giao việc, lưu một lần): ném ra thay vì ghi vào `loi`. */ nem = giao !== undefined): Promise<boolean> => {
    const cu = bt.chiTiet?.vao, khongHoi = sua && !!cu && (lopKhac ? lopMoiId : null) === (cu.lopMoiId ?? null)
      && (batDau === (cu.batDau ?? 'ngay') || cu.taoViec === false || !!bt.hen) && (lopKhac || !taoViec || !!cu.taoViec);
    setBamLuu(true); lf.bam();
    if (lyDoTat || !r || choXem) return false;
    if (viecGiao.length && giao === undefined && !khongHoi) {
      hop.mo({ tieuDe: t('Lộ trình mới và giao {n} việc', { n: viecGiao.length }), viec: viecGiao, tin, chi: t('Chỉ lưu'), chinh: t('Lưu và giao việc'), luu: async (g) => { await luu(sua, g); } });
      return false;
    }
    setTt('dang'); setLoi(null);
    try {
      const kq = await api.post<{ dao?: number; viecSinh?: ViecSinh[]; khongDoi?: boolean }>(`/cycles/${bt.cycleId}/buoc-tiep`, {
        chon: 'lo_trinh_moi', route: r, batDau, ...(khac ? { routeTen: ten.trim(), boTarget } : {}), ...(lopKhac && lopMoiId ? { lopMoiId } : {}), ...(tgMoi ? { mucTieu: tgMoi } : {}),
        ...(mon !== undefined ? { monDangKy: mon } : {}), ...(thi ? { thiTiep: thi } : {}),
        ...(!lopKhac ? { taoViec: taoViec && giao !== false } : giao === false || (giao === undefined && khongHoi && cu?.taoViec === false) ? { taoViec: false } : {}),
        ...(!khac && soMt.trim() ? { soMt: Number(soMt.trim()) } : {}), ...(sua ? { sua: true, ghiChu: cu?.ghiChu } : {}),
      });
      setTt(null);
      const lopDich = lopKhac ? lopDung.find((l) => l.id === lopMoiId)?.code ?? null : xem.data?.lopGiu?.code ?? null;
      onSaved({
        chu: kemGiao(hen ? t('Đã hẹn {lt}', { lt: `FT ${tenLt}` }) : t('Đã mở {lt}', { lt: `FT ${tenLt}` }), giao ? viecGiao.length : 0),
        phu: [hocVien?.ten, lopDich, hen ? t('bắt đầu {tuan}', { tuan: tuanLich(hen, hn) }) : null].filter(Boolean).join(' · ') || null,
        khongDoi: kq?.khongDoi,
        /* VH3 (#2): lớp khác + ngay = đã chuyển lớp — Hoàn tác qua bản chụp `dao` (như Học tiếp đổi lớp, giới hạn phút ở máy chủ); còn lại gỡ lựa chọn. */
        hoanTac: sua ? () => (kq?.dao ? api.post(`/cycles/${bt.cycleId}/buoc-tiep/hoan-tac-doi-lop`, { dao: kq.dao }) : api.del(`/cycles/${bt.cycleId}/buoc-tiep?sua=1`)).then(() => undefined)
          : lopKhac && !hen
          ? (kq?.dao ? () => api.post(`/cycles/${bt.cycleId}/buoc-tiep/hoan-tac-doi-lop`, { dao: kq.dao }).then(() => undefined) : undefined)
          : () => api.del(`/cycles/${bt.cycleId}/buoc-tiep`).then(() => undefined),
      }, giao ? viecGiao.length : 0, kq?.viecSinh);
      return true;
    } catch (e: any) { if (nem) { setTt(null); throw e; } setTt('loi'); setLoi(e?.message ?? null); return false; }
  };
  /* Lớp đang giữ sai loại (máy chủ báo) → nút tắt NGAY kèm lý do (k2); thiếu tên / chưa chọn lớp → báo sau khi bấm. */
  const tat = !!(xem.data?.loi && !loiTen && !lopKhac) || !!loiMon || (bamLuu && !!lyDoTat);
  /* Khung thi thật: giữ lựa chọn đang làm dở khi đóng khung, và điền sẵn lựa chọn đã lưu khi Đổi. */
  const nhap = { route, ten, tg, boTarget, mon, batDau, thi, soMt, lopKhac, lopMoiId, taoViec };
  const datNhap = (x: Partial<typeof nhap>) => {
    if ('route' in x) setRoute(x.route ?? null);
    if (x.ten !== undefined) setTen(x.ten); if (x.tg !== undefined) setTg(x.tg); if (x.boTarget !== undefined) setBoTarget(x.boTarget);
    if ('mon' in x) setMon(x.mon); if (x.batDau !== undefined) setBatDau(x.batDau); if (x.thi !== undefined) setThi(x.thi); if (x.soMt !== undefined) setSoMt(x.soMt);
    if (x.lopKhac !== undefined) setLopKhac(x.lopKhac); if ('lopMoiId' in x) setLopMoiId(x.lopMoiId ?? null); if (x.taoViec !== undefined) setTaoViec(x.taoViec);
  };
  return { nhap, datNhap, route, setRoute, ten, setTen, tg, setTg, boTarget, setBoTarget, mon, setMon, batDau, setBatDau, thi, setThi, soMt, setSoMt, lopKhac, setLopKhac, lopMoiId, setLopMoiId,
    taoViec, setTaoViec, tt, loi, bamLuu, lf, khac, xem, r, dsLop, loiMon, loiSoMt, loiTg, loiLop, lyDoTat, hen, tenLt, nutChinh, loiO, luu, tat, hop: hop.hop, choXem, viecGiao, tin,
    /** Bấm Lưu ở nơi gọi tự lưu: hiện lỗi mọi ô. */ bam: () => { setBamLuu(true); lf.bam(); } };
}

/**
 * LỘ TRÌNH MỚI (P7 SV-LO-TRINH, N12 — mockup V6 `lo-trinh-moi.html` k1–k3; P8: bước "2 Môn học" mặc định môn lộ trình cũ): một panel một luồng, thay nội dung panel Bước tiếp
 * (‹ Bước tiếp, không panel lồng panel). 1 Lộ trình LT1 · LT2 · RF · Khác (Tên bắt buộc) — LT kế tiếp chọn sẵn (LT1 → LT2) · 3 Target giữ + Sửa (Khác: không bắt buộc,
 * "Bỏ Target") · 4 Bắt đầu Ngay / Thứ Hai · 5 Lớp Giữ / Lớp khác (chỉ lớp đúng loại; lớp đang giữ sai loại → lỗi tại ô + nút tắt kèm lý do) · "Khi lưu, web sẽ" do
 * máy chủ tính (cùng hàm lúc lưu). Lỗi lưu giữ mọi lựa chọn + Thử lại.
 */
export function PanelLoTrinhMoi({ bt, hocVien, lop, quayLai, dau, onClose, onSaved }: {
  bt: TrangThaiBuocTiep; hocVien: { id: number; ten: string } | null; lop?: string | null;
  quayLai?: { nhan: string; onClick: () => void; cung?: boolean }; dau?: { han?: ReactNode; dong2: ReactNode[] };
  onClose: () => void; onSaved: (x: DaLuuPanel & { khongDoi?: boolean }, soViec: number, viecSinh?: ViecSinh[]) => void;
}) {
  const { setRoute, ten, setTen, tg, setTg, boTarget, setBoTarget, mon, setMon, batDau, setBatDau, thi, setThi, soMt, setSoMt, lopKhac, setLopKhac, lopMoiId, setLopMoiId,
    taoViec, setTaoViec, tt, loi, bamLuu, lf, khac, xem, r, dsLop, loiMon, loiSoMt, loiTg, loiLop, lyDoTat, nutChinh, loiO, luu, tat, hop, choXem } = useLoTrinhMoi({ bt, hocVien, onSaved });
  const nut = <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={() => void luu()} disabled={tt === 'dang' || tat || choXem}>{nutChinh}</button>;
  return (
    <KhungPanel hd="lo-trinh" tieuDe={t('Lộ trình mới')} dau={dau} quayLai={quayLai} onDong={onClose} quyChe={quyCheLoTrinhMoi()}
      chan={{
        daSua: true, chinh: nut, conThieu: lf.conThieu(loiO),
        trai: choXem && xem.error ? <LoiTaiNho chu={dich(xem.error.message)} onRetry={xem.reload} className="" />
          : tat && lyDoTat ? <span className="text-[13px] text-slate-400">{lyDoTat}</span> : <TrangThaiLuu tt={tt ?? 'nhap'} loi={loi} onThuLai={() => void luu()} />,
      }}>
      {hop}
      <div className="flex flex-col gap-3.5 pt-3">
        {buoc(1, t('Lộ trình'), (
          <>
            <div role="radiogroup" aria-label={t('Lộ trình')} className="flex flex-wrap gap-1.5">
              {ROUTE_LO_TRINH_MOI.map((k) => <NutChon dau={null} key={k} chon={r === k} className="max-sm:flex-1" onClick={() => { setRoute(k); setLopMoiId(null); }}>{k === ROUTE_KHAC ? ROUTE_NAME.KHAC : k}</NutChon>)}
            </div>
            {khac && (
              <Truong nhan={t('Tên lộ trình')} batBuoc loi={lf.loiCua(loiO, 'ten')}>
                <input className="field w-full" maxLength={TEN_LO_TRINH_TOI_DA} autoComplete="off" {...lf.o(loiO, 'ten')} value={ten} placeholder={t('Ví dụ: Speaking 1-1')} onChange={(e) => setTen(e.target.value)} />
              </Truong>
            )}
          </>
        ))}
        {buoc(2, t('Môn học'), (
          <>
            <NutMon ariaLabel={t('Môn học')} value={mon !== undefined ? mon : xem.data?.monDangKy ?? null} onChange={setMon} />
            {loiMon && <p role="alert" className="m-0 text-[13px] text-bad">{loiMon}</p>}
          </>
        ))}
        {buoc(3, 'Target', (
          <div className="flex flex-wrap items-center gap-2.5 text-[14px]">
            {boTarget
              ? <b className="tabular-nums text-slate-100"><OTrong /></b>
              : <input className="field w-24 tabular-nums" inputMode="decimal" autoComplete="off" aria-label="Target" aria-invalid={!!loiTg || undefined} placeholder={t('Ví dụ: 6.5')} value={tg} onChange={(e) => setTg(e.target.value)} />}
            {!boTarget && loiTg && <span role="alert" className="text-sm text-bad">{loiTg}</span>}
            {!boTarget && bt.targetGoiY && tg.trim() === bt.targetGoiY && <span className="text-sm text-slate-500">{t('đã đạt {tg} · gợi ý +1.0', { tg: bt.target })}</span>}
            {boTarget && <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 text-sm font-semibold sm:min-h-0" onClick={() => setBoTarget(false)}>{t('Sửa')}</button>}
            {khac && !boTarget && <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 text-sm font-semibold sm:min-h-0" onClick={() => setBoTarget(true)}>{t('Bỏ Target')}</button>}
          </div>
        ))}
        {!khac && buoc(4, t('Số lượng MT'), (
          <div className="flex flex-wrap items-center gap-2.5 text-[14px]">
            <input className="field w-24 tabular-nums" type="number" inputMode="numeric" step={1} min={1} max={20} autoComplete="off" aria-label={t('Số lượng MT')}
              aria-invalid={!!loiSoMt || undefined} placeholder={r === 'RF' ? '2' : '3'} value={soMt} onChange={(e) => setSoMt(e.target.value)} />
            {loiSoMt && <span role="alert" className="text-sm text-bad">{loiSoMt}</span>}
          </div>
        ))}
        {buoc(khac ? 4 : 5, t('Bắt đầu'), <OBatDau value={batDau} onChange={setBatDau} />)}
        {buoc(khac ? 5 : 6, t('Thi tiếp'), <OThiTiep value={thi} onChange={setThi} disabled={tt === 'dang'} />)}
        {buoc(khac ? 6 : 7, t('Lớp'), (
          <>
            <div role="radiogroup" aria-label={t('Lớp')} className="flex flex-wrap gap-1.5">
              <NutChon dau={null} chon={!lopKhac} onClick={() => setLopKhac(false)}>{t('Giữ {lop}', { lop: xem.data?.lopGiu?.code ?? bt.lopNay?.code ?? lop ?? '' })}</NutChon>
              <NutChon dau={null} chon={lopKhac} onClick={() => setLopKhac(true)}>{t('Lớp khác')}</NutChon>
            </div>
            {lopKhac && dsLop.error && !dsLop.data ? <LoiTaiNho id={lf.oId('lop')} chu={t('Không tải được lớp.')} onRetry={dsLop.reload} className="" />
              : lopKhac && (
              <ChonLop id={lf.oId('lop')} ariaLabel={t('Lớp khác')} value={lopMoiId} onChange={setLopMoiId} invalid={bamLuu && !lopMoiId}
                khongKhop={dsLop.data ? t('Không có lớp {lt} đang chạy', { lt: r === 'RF' ? 'RF' : khac ? 'FT' : 'LT' }) : t('Đang tải…')}
                ds={r ? lopChonLoTrinhMoi(r, dsLop.data?.lop ?? []) : []} />
            )}
            {loiLop && !(lopKhac && !lopMoiId && !bamLuu) && <p role="alert" className="m-0 text-[13px] text-bad">{loiLop}</p>}
            {!lopKhac && (
              <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-sm sm:min-h-0">
                <input type="checkbox" className="h-4 w-4" checked={taoViec} disabled={tt === 'dang'} onChange={(e) => setTaoViec(e.target.checked)} />
                <span className="font-semibold text-slate-100">{t('Giao việc')}</span>
              </label>
            )}

          </>
        ))}
      </div>
    </KhungPanel>
  );
}

/**
 * N251 (chủ SP 16/12, xem ảnh #3071): Lộ trình mới ĐÃ LƯU — dưới lựa chọn sáng của panel Bước tiếp, cùng ô của panel Lộ trình mới (Lộ trình · Môn học · Target · Số lượng MT ·
 * Bắt đầu · Lớp), sửa tại chỗ: bấm / rời ô là lưu (`onSua` gửi lại lựa chọn + ô mới), `dong(o)` = "✓ Đã lưu · Hoàn tác" ngay dưới ô đó. "Khác" đổi tên ở panel Lộ trình mới.
 */
export function KhoiLoTrinhDaLuu({ bt, onSua, dong, tat }: {
  bt: TrangThaiBuocTiep; onSua: (o: string, them: Record<string, unknown>, hoi?: () => Promise<SeGiaoO>, huy?: () => void) => void; dong: (o: string) => ReactNode; tat?: boolean;
}) {
  const { homNay } = useNgayNghiepVu();
  const hn = homNay ?? '';
  const ct = bt.chiTiet!;
  const vao = ct.vao ?? {};
  const route = (vao.route as string | undefined) ?? ct.loTrinh ?? null;
  const lopMoiId = (vao.lopMoiId as number | undefined) ?? null;
  const batDau = (vao.batDau as string | undefined) ?? 'ngay';
  const [lopKhac, setLopKhac] = useState(!!lopMoiId);
  /* Lớp vừa chọn, chưa lưu (`undefined` = theo bản đã lưu); đóng hộp giao việc → về bản đã lưu, `lan` vẽ lại ô để danh sách không tự mở. */
  const [lopO, setLopO] = useState<number | null | undefined>(undefined);
  const [lan, setLan] = useState(0);
  useEffect(() => setLopO(undefined), [lopMoiId]);
  const [tg, setTg] = useState(ct.target ?? '');
  const [soMt, setSoMt] = useState(ct.soMt != null ? String(ct.soMt) : '');
  /* Đợt 62h: ô khác vừa lưu mà Target / Số lượng MT đổi theo (vd đổi Lộ trình), hoặc máy chủ ghi "7" thành "7.0" → theo bản mới; đang gõ dở thì giữ chữ người gõ. */
  const dangGo = useRef({ tg: false, soMt: false });
  useEffect(() => { if (!dangGo.current.tg) setTg(ct.target ?? ''); }, [ct.target]);
  useEffect(() => { if (!dangGo.current.soMt) setSoMt(ct.soMt != null ? String(ct.soMt) : ''); }, [ct.soMt]);
  const dsLop = useApi<{ lop: LopDich[] }>(lopKhac ? `/students/${bt.studentId}/hoc-lai/lop-dich` : null, [lopKhac, bt.studentId]);
  const tuan = tuanChonDuoc(hn, 4);
  /* N367: đổi Lớp / Bắt đầu có thể giao việc → cùng câu xem trước của panel Lộ trình mới, với lựa chọn sau khi đổi. */
  const hoi = (them: Record<string, unknown>) => () => {
    const m: Record<string, unknown> = { ...vao, ...them };
    const q = new URLSearchParams(['route', 'routeTen', 'lopMoiId', 'batDau'].filter((k) => m[k] != null).map((k) => [k, String(m[k])]));
    if (m.boTarget) q.set('boTarget', '1');
    return api.get<XemTruoc>(`/cycles/${bt.cycleId}/lo-trinh-moi/xem-truoc?${q}`).then((x): SeGiaoO => (x.loi ? { viec: [], tin: [] } : { viec: x.viec ?? [], tin: x.tinNgay ? [x.tinNgay] : [] }));   // lỗi chọn: lúc lưu máy chủ báo tại ô
  };
  /* Bắt đầu: đã "Chỉ lưu" / Giữ lớp không Tạo việc, hoặc đang hẹn (việc đã giao, đổi theo) → không hỏi. */
  const doiTuan = (b?: string) => onSua('tuan', { batDau: b }, vao.taoViec === false || bt.hen ? undefined : hoi({ batDau: b }));
  const o = (k: string, nhan: string, con: ReactNode) => <div className="flex flex-col gap-1.5"><Truong nhan={nhan} as="div">{con}</Truong>{dong(k)}</div>;
  return (
    <div className="flex flex-col gap-3">
      {o('route', t('Lộ trình'), (
        <div role="radiogroup" aria-label={t('Lộ trình')} className="flex flex-wrap gap-1.5">
          {ROUTE_LO_TRINH_MOI.map((k) => (
            <NutChon dau={null} key={k} chon={route === k} className="max-sm:flex-1" disabled={tat || (k === ROUTE_KHAC && route !== ROUTE_KHAC)}
              onClick={() => { if (k !== route) onSua('route', { route: k, routeTen: undefined, boTarget: undefined }); }}>
              {k === ROUTE_KHAC ? (route === ROUTE_KHAC ? ct.loTrinh ?? ROUTE_NAME.KHAC : ROUTE_NAME.KHAC) : k}
            </NutChon>
          ))}
        </div>
      ))}
      {o('mon', t('Môn học'), <NutMon ariaLabel={t('Môn học')} value={ct.mon ?? null} disabled={tat} onChange={(m) => { if (m?.length !== 0) onSua('mon', { monDangKy: m }); }} />)}
      <div className="grid gap-3 sm:grid-cols-2">
        {o('target', 'Target', <>
          <input className="field w-24 tabular-nums" inputMode="decimal" autoComplete="off" aria-label="Target" aria-invalid={!!loiTargetCua(tg) || undefined} value={tg} disabled={tat} onChange={(e) => { dangGo.current.tg = true; setTg(e.target.value); }}
            onBlur={() => { const v = tg.trim().replace(',', '.'); if (!v || loiTargetCua(v)) return; dangGo.current.tg = false; if (v !== (ct.target ?? '')) onSua('target', { mucTieu: v }); }} />
          {loiTargetCua(tg) && <span role="alert" className="text-sm text-bad">{loiTargetCua(tg)}</span>}
        </>)}
        {route !== ROUTE_KHAC && o('soMt', t('Số lượng MT'), <>
          <input className="field w-24 tabular-nums" type="number" inputMode="numeric" step={1} min={1} max={20} autoComplete="off" aria-label={t('Số lượng MT')}
            aria-invalid={!!loiSoMtCua(soMt) || undefined} placeholder={route === 'RF' ? '2' : '3'} value={soMt} disabled={tat} onChange={(e) => { dangGo.current.soMt = true; setSoMt(e.target.value); }}
            onBlur={() => { if (loiSoMtCua(soMt)) return; dangGo.current.soMt = false; if (soMt.trim() !== (ct.soMt != null ? String(ct.soMt) : '')) onSua('soMt', { soMt: soMt.trim() ? Number(soMt.trim()) : undefined }); }} />
          {loiSoMtCua(soMt) && <span role="alert" className="text-sm text-bad">{loiSoMtCua(soMt)}</span>}
        </>)}
      </div>
      {o('tuan', t('Bắt đầu'), (
        <div className="flex flex-wrap items-center gap-1.5">
          <NutChon dau={null} chon={batDau === 'ngay'} disabled={tat} onClick={() => { if (batDau !== 'ngay') doiTuan(); }}>
            {batDau === 'ngay' && ct.tuan ? tuanLich(ct.tuan, hn) : t('Ngay bây giờ')}
          </NutChon>
          <select className="field w-auto" aria-label={t('Tuần bắt đầu LT')} value={batDau === 'ngay' ? '' : batDau} disabled={tat} onChange={(e) => { if (e.target.value) doiTuan(e.target.value); }}>
            <option value="">{t('Thứ Hai sau…')}</option>
            {tuan.map((m) => <option key={m} value={m}>{tuanLich(m, hn)} · {thuNgay(m, hn)}</option>)}
          </select>
        </div>
      ))}
      {o('lop', t('Lớp'), (
        <div className="flex flex-col gap-2">
          <div role="radiogroup" aria-label={t('Lớp')} className="flex flex-wrap gap-1.5">
            <NutChon dau={null} chon={!lopKhac} disabled={tat} onClick={() => { setLopKhac(false); if (lopMoiId) onSua('lop', { lopMoiId: undefined, taoViec: false }); }}>{t('Giữ {lop}', { lop: bt.lopNay?.code ?? '' })}</NutChon>
            <NutChon dau={null} chon={lopKhac} disabled={tat} onClick={() => setLopKhac(true)}>{lopMoiId && ct.lop ? ct.lop : t('Lớp khác')}</NutChon>
          </div>
          {lopKhac && dsLop.error && !dsLop.data ? <LoiTaiNho chu={t('Không tải được lớp.')} onRetry={dsLop.reload} className="" />
            : lopKhac && (
            <ChonLop key={lan} ariaLabel={t('Lớp khác')} value={lopO === undefined ? lopMoiId : lopO} tat={tat}
              onChange={(id) => { setLopO(id); if (id && id !== lopMoiId) onSua('lop', { lopMoiId: id }, hoi({ lopMoiId: id }), () => { setLopO(undefined); setLan((n) => n + 1); }); }}
              khongKhop={dsLop.data ? t('Không có lớp {lt} đang chạy', { lt: route === 'RF' ? 'RF' : route === ROUTE_KHAC ? 'FT' : 'LT' }) : t('Đang tải…')}
              ds={route ? lopChonLoTrinhMoi(route, dsLop.data?.lop ?? []).filter((l) => l.id !== bt.lopNay?.id) : []} />
          )}
        </div>
      ))}
    </div>
  );
}
