import { Fragment, createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { duongHoSoHocVien, mucDiem } from '@shared/domain/index.ts';
import { lopKq } from './BieuTuong.tsx';
import { t } from '@shared/i18n/index.ts';
import { DongKhungPanel, KhungTrongThe, NhanTruongDam, useChoHoanTac } from './KhungPanel.tsx';
import { LOP_GIA_TRI, LOP_NHAN } from './ui.tsx';
import { fmtBand } from '../lib/format.ts';
import { cauHetPhien } from '../lib/api.ts';
import type { DlChonPa, ODaChon } from '../modules/yThuc/KhoiChonPa.tsx';

/** "✓ Đã lưu" — MỘT lớp màu cho mọi nơi báo đã lưu: LUÔN XANH (chủ SP 14/11, DESIGN.md V12 — thay K-HTT-3 xám). */
export const LOP_DA_LUU = 'text-ok';
/** GD-4a (chủ SP lời 28 ý 1; mockup ③ `.nut-mo`): nút phụ MỜ — vẫn là NÚT (viền, nền trong), chữ mờ; cho lối hiếm như "Không cần theo dõi…". */
export const NUT_MO = 'btn btn-sm min-h-[44px] bg-transparent font-medium text-dim sm:min-h-[32px]';

/**
 * KHUÔN PANEL LÀM VIỆC v3 (OV-12c, mockup `thiet-ke/mockup-ov12-panel-v3-2026-10-14.html` §1) — phần dùng chung đặt trong `KhungPanel`:
 *   (ChipHan — chip hạn ở đầu panel — nằm ở `ui/Nhan.tsx` cùng các chip khác.)
 *   CanLam    Khối "Cần làm" — khối DUY NHẤT có màu (nền accent-soft + vạch trái 3 px); chứa đúng ô cần điền + một nút chính.
 *   BoiCanh   ≤ 3 dòng nhãn – giá trị (Nguyên nhân · Phương án · Kết quả gần nhất); "Xem thêm" mở ngay dưới, không chuyển trang.
 *             NEN-PANEL (P2, `09-anh1`, `v5-nen.css .khoi-ngu-canh`): khối nền nhạt, nhãn nhỏ xám / giá trị đậm; điểm trong giá trị tô màu kết quả (`DiemKq`).
 * Đầu panel 2 dòng = `KhungPanel dau`. Chân = `KhungPanel chan` (dòng trạng thái + nút chính dính đáy ở 375).
 */
export function CanLam({ children, trongDong }: { children: ReactNode; /** OV-12e: trong dòng mở rộng (nền dòng đã accent-soft) → nền surface. */ trongDong?: boolean }) {
  /* CASE-PA-UI (v16 d1 · e1 · k5): form đặt trong thẻ PA — thẻ đã là khung, không hộp lồng hộp. */
  if (useContext(KhungTrongThe)) return <div className="flex flex-col gap-3.5">{children}</div>;
  return (
    <div className="flex flex-col gap-3.5 rounded-[4px_10px_10px_4px] py-4 pl-[19px] pr-4 max-sm:py-3.5 max-sm:pl-[15px] max-sm:pr-3"
      style={{ background: trongDong ? 'var(--surface)' : 'var(--accent-soft)', boxShadow: 'inset 3px 0 0 var(--accent)' }}>
      {children}
    </div>
  );
}

/**
 * UI-CONG-VIEC (audit 03/11, mockup `audit-0311/ro.css`): trường TÁCH RÕ, không nền — `.fld` hàng nhãn mờ 13 / giá trị 15, kẻ mảnh giữa hàng
 * (375: nhãn trên giá trị) · `.muc-h` tiêu đề mục 15 / 700 + vạch nhấn · `.trich` đoạn trích vạch trái, tối đa 3 dòng.
 */
export function TruongDoc({ dong }: { dong: [string, ReactNode][] }) {
  const co = dong.filter(([, v]) => v !== null && v !== undefined && v !== '' && v !== false);
  if (!co.length) return null;
  return (
    <dl className="m-0 grid grid-cols-[8.5rem_minmax(0,1fr)] max-sm:grid-cols-1">
      {co.map(([n, v], i) => (
        <Fragment key={n}>
          <dt className={`py-2.5 text-[13px] font-medium leading-snug text-faint max-sm:pb-0.5 ${i ? 'border-t max-sm:border-0' : ''}`} style={{ borderColor: 'var(--line)' }}>{n}</dt>
          <dd className={`m-0 min-w-0 py-[9px] text-[14px] leading-normal text-[color:var(--text)] max-sm:pt-0 ${i ? 'border-t max-sm:border-0' : ''}`} style={{ borderColor: 'var(--line)' }}>{v}</dd>
        </Fragment>
      ))}
    </dl>
  );
}
/** Bảng hai cột có đường kẻ (khung v75 `.a-bb`): nhãn trên nền nhạt, chữ bên phải. */
export function BangMau({ hang }: { hang: readonly (readonly [string | null, ReactNode])[] }) {
  return hang.length === 0 ? null : <dl className="bang-mau">{hang.map(([n, x], i) => <Fragment key={i}>{n && <dt>{n}</dt>}<dd className={n ? undefined : 'ca-hang'}>{x}</dd></Fragment>)}</dl>;
}
export function MucH({ children }: { children: ReactNode }) {
  return (
    <h3 className="m-0 mb-1.5 flex flex-wrap items-center gap-2 text-[14px] font-bold leading-snug text-[color:var(--text)]">
      <span aria-hidden className="h-[18px] w-[3px] shrink-0 rounded-sm bg-[color:var(--accent)]" />{children}
    </h3>
  );
}
export const TheMuc = ({ children }: { children: ReactNode }) => (
  <span className="inline-flex h-[22px] items-center whitespace-nowrap rounded-md border px-2 text-xs font-semibold text-dim" style={{ borderColor: 'var(--line-strong)' }}>{children}</span>
);
export function Trich({ children }: { children: ReactNode }) {
  return <p className="m-0 line-clamp-3 max-w-[80ch] border-l-[3px] py-0.5 pl-3 text-[14px] leading-relaxed text-[color:var(--text)]" style={{ borderColor: 'var(--line-strong)' }}>{children}</p>;
}

export function BoiCanh({ dong, them }: { dong: [string, ReactNode][]; them?: ReactNode }) {
  const [mo, setMo] = useState(false);
  const co = dong.filter(([, v]) => v !== null && v !== undefined && v !== '');
  if (!co.length && !them) return null;
  return (
    <div className="flex flex-col gap-1.5">
      {co.length > 0 && (
        <dl className="m-0 grid grid-cols-[7.5rem_minmax(0,1fr)] items-baseline gap-x-3 gap-y-1.5 rounded-lg px-3.5 py-3 text-sm max-sm:grid-cols-[6rem_minmax(0,1fr)]"
          style={{ background: 'var(--surface-2)' }}>
          {co.map(([nhan, gt]) => (
            <div key={nhan} className="contents">
              <dt className={LOP_NHAN}>{nhan}</dt>
              <dd className={`m-0 min-w-0 ${LOP_GIA_TRI}`}>{gt}</dd>
            </div>
          ))}
        </dl>
      )}
      {them && (
        <>
          <button type="button" aria-expanded={mo} onClick={() => setMo(!mo)}
            className="inline-flex min-h-[32px] w-fit appearance-none items-center gap-1.5 border-0 bg-transparent p-0 text-[13px] font-semibold text-[color:var(--accent)] max-sm:min-h-[44px]">
            {mo ? t('Thu gọn') : t('Xem thêm')}
          </button>
          {mo && <div className="text-[13px] text-slate-400">{them}</div>}
        </>
      )}
    </div>
  );
}

/**
 * ĐẦU PANEL v3 (OV-12e) — cho `KhungPanel dau`: chip hạn (chỉ người làm) · dòng 2 = tên em (link xem hồ sơ, tách khỏi nút làm) · lớp · ngữ cảnh.
 * Không mã HV, không chi nhánh, không lặp ngày (mockup v3 §1).
 */
export function dauViec({ han, em, lop, ngCanh }: {
  han?: ReactNode; em?: { id: number; ten: string } | null; lop?: string | null; ngCanh?: ReactNode;
}): { han?: ReactNode; dong2: ReactNode[]; loai: string } {
  return {
    han, loai: t('Việc'),   // M6 6b-1: panel việc khai nhãn loại — khung không đoán theo `dau`
    dong2: [
      em ? <Link className="font-bold text-slate-100 max-sm:-my-3 max-sm:inline-flex max-sm:min-h-[44px] max-sm:items-center di-trang" to={duongHoSoHocVien(em.id)}>{em.ten}</Link> : null,
      lop ?? null, ngCanh ?? null,
    ],
  };
}

/**
 * CHÂN LƯU THỐNG NHẤT (NEN-PANEL, `v5-nen.css .tt-luu`, bảng mẫu mục 7) — MỘT dòng, chữ + ký hiệu (không chỉ màu), cùng chữ ở mọi panel:
 * ● Chưa lưu (Huỷ sửa) · ⟳ Đang lưu… · ✓ Đã lưu HH:MM · ⚠ Không lưu được — {lý do}. Chữ đang gõ vẫn giữ. (Thử lại). "Còn thiếu n ô" do
 * `KhungPanel chan.conThieu` vẽ. `SaveIndicator` (ô điểm, lưới) dùng cùng hàm vẽ.
 */
export type TtLuu = 'nhap' | 'dang' | 'da' | 'loi';
export function TrangThaiLuu({ tt, loi, luc, onHuy, onThuLai, chuDang }: {
  tt: TtLuu | null; loi?: string | null; onHuy?: () => void; onThuLai?: () => void;
  /** Chữ thay "Đang lưu…" (vd "Đang lưu nháp…" — form có hai kiểu lưu). */
  chuDang?: string;
  /** Giờ đã lưu `HH:MM` (tt = 'da'). */
  luc?: string | null;
}) {
  if (!tt) return null;
  const nut = (chu: string, f: () => void) => (
    <button type="button" className="link min-h-[44px] shrink-0 appearance-none whitespace-nowrap border-0 bg-transparent p-0 font-semibold sm:min-h-0" onClick={f}>{chu}</button>
  );
  return (
    <>
      <ChuLuu tt={tt} loi={loi} luc={luc} chuDang={chuDang} />
      <span className="flex-1" />
      {tt === 'nhap' && onHuy && nut(t('Huỷ sửa'), onHuy)}
      {tt === 'loi' && onThuLai && nut(t('Thử lại'), onThuLai)}
    </>
  );
}

/** Chữ trạng thái lưu (không nút) — dùng chung cho chân panel và `SaveIndicator`. */
export function ChuLuu({ tt, loi, luc, gon, chuDang }: { tt: TtLuu; loi?: string | null; luc?: string | null; /** Hàng lưới chật: lý do vào tooltip, không câu "vẫn giữ". */ gon?: boolean; chuDang?: string }) {
  if (tt === 'loi' && gon) return <span role="alert" title={loi ?? undefined} className="font-semibold text-bad">⚠ {t('Không lưu được')}</span>;
  /* LUU-HET-PHIEN: 401 → câu hết phiên đứng một mình ("Bạn cần đăng nhập lại để lưu. Chữ đang gõ vẫn giữ."), không kèm "Không lưu được —". */
  if (tt === 'loi' && loi === cauHetPhien()) return <span role="alert" className="font-semibold text-bad">⚠ {loi}. {t('Chữ đang gõ vẫn giữ.')}</span>;
  /* N254: câu máy chủ đã mở đầu "Không lưu được" → không lặp ("Không lưu được — Không lưu được …"). */
  const dau = t('Không lưu được'), ly0 = loi?.replace(/\.\s*$/, '');
  const ly = ly0?.startsWith(dau) ? ly0.slice(dau.length).replace(/^\s*[—:-]?\s*/, '') : ly0;
  if (tt === 'loi') return <span role="alert" className="font-semibold text-bad">⚠ {t('Không lưu được')}{ly ? ` — ${ly}` : ''}. {t('Chữ đang gõ vẫn giữ.')}</span>;   // câu lỗi có dấu chấm cuối: không ra ".."
  if (tt === 'dang') {
    return (
      <span role="status" className="inline-flex items-center gap-1.5 font-semibold text-doing">
        <span aria-hidden className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none" />{chuDang ?? t('Đang lưu…')}
      </span>
    );
  }
  if (tt === 'da') return <span role="status" className={`font-semibold ${LOP_DA_LUU}`}>✓ {t('Đã lưu')}{luc ? <span className="tabular-nums"> {luc}</span> : null}</span>;
  return <span className="inline-flex items-center gap-1.5 font-semibold text-soon"><span aria-hidden>●</span>{t('Chưa lưu')}</span>;
}

/** Nút chữ (nút phụ v3) — đứng sau nút chính trong khối Cần làm; một nút chính duy nhất nổi. */
export function NutChu({ children, onClick, mo, disabled, title }: { children: ReactNode; onClick: () => void; mo?: boolean; disabled?: boolean; title?: string }) {
  /* UI-CONG-VIEC (mockup `.link-nho`): panel việc ở Công việc — chữ nhấn 13 / 600, không đệm, thẳng mép ô trên. */
  if (useContext(NhanTruongDam)) {
    return <button type="button" disabled={disabled} onClick={onClick} title={title}
      className={`link min-h-[44px] appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold sm:min-h-0 ${mo ? 'text-slate-400' : ''}`}>{children}</button>;
  }
  return (
    <button type="button" disabled={disabled} onClick={onClick} title={title}
      className={`btn btn-ghost min-h-[44px] font-semibold sm:min-h-[40px] ${mo ? 'text-slate-400' : 'text-[color:var(--accent)]'}`}>{children}</button>
  );
}



/** OV-13b: kết quả một lần lưu ở panel làm việc — câu chính, dòng phụ, Hoàn tác (nếu có đường đảo). */
/** M6 6b-2: `paId` = PA vừa thêm / vừa ghi (Ngăn Case về Case, viền thẻ PA đó). */
/** N331: `chonPa` = khối Chọn PA vừa lưu — còn Hoàn tác thì ba ô vẫn đổi được. */
export type DaLuuPanel = { chu: string; phu?: string | null; hoanTac?: () => Promise<void>; paId?: number; chonPa?: { cp: DlChonPa; loai: string; o: ODaChon } };

/**
 * M6 6b-3 (mockup panel-pilot ②): trang Công việc nghe việc vừa lưu bằng "· việc tiếp ›" — `bao` trước khi sang việc kế, dải "✓ … · Hoàn tác" của nó
 * hiện ở đầu việc kế (`oLai`: việc kế cùng Case — PA kế, panel không đổi). `ten` = "Tiếp: {việc} · {em}" (V12 ⑥). Ngoài Công việc: không có.
 */
/** `bao(null)` = việc vừa Hoàn tác trong panel (N272 a6): danh sách bỏ dòng giữ chỗ ✓ / băng "Đã lưu". */
export const ViecVuaLuu = createContext<{ ten: string | null; bao: (x: DaLuuPanel | null, oLai?: boolean) => void } | null>(null);

/**
 * M6 6b-3 (mockup panel-pilot ②b): form của panel việc có việc kế — thêm nút "{việc} · việc tiếp ›" (V12 ②: chỉ chuyển khi máy chủ đã nhận); `lam` nhận
 * kết quả để dải "✓ … · Hoàn tác" hiện ở đầu việc kế. `ten` = "Tiếp: {việc} · {em}" (V12 ⑥).
 */
export type TiepViec = { ten: string | null; lam: (x: DaLuuPanel) => void };
/** Nút thường + "{việc} · việc tiếp ›" (nút chính khi có việc kế); "Đang lưu…" chỉ ở nút đã bấm (V12 ⑨). */
/** Nút "Đóng" ở chân panel việc (lời 36) — chỉ khi đứng trong `KhungPanel` có ✕ (đọc `DongKhungPanel`). */
export function NutDongPanel({ busy }: { busy?: boolean }) {
  const dongPanel = useContext(DongKhungPanel);
  /* 375 (⓪ dòng 26, ⑤ D4): chân dính đáy chỉ giữ nút việc — đóng bằng ✕ / ‹ ở đầu panel. */
  return dongPanel ? <button type="button" className="btn min-h-[40px] px-4 max-sm:hidden" disabled={busy} onClick={dongPanel}>{t('Đóng')}</button> : null;
}

export function NutVaTiep({ chu, chuTiep, busy, tat, tiep, bam, luu, coDong = true }: {
  chu: string; chuTiep: string; busy: boolean; tiep?: TiepViec; bam: 'luu' | 'tiep' | null; luu: (diTiep: boolean) => void;
  /** false: nơi gọi tự đặt `NutDongPanel` (có nút phụ đứng giữa, vd "Lưu nháp"). */ coDong?: boolean;
  /** Tắt cả hai nút mà không đổi chữ (form đang lưu việc khác, vd Lưu nháp). */
  tat?: boolean;
}) {
  /* GD-4b (lời 36, dòng 40c ⓪): chân panel việc = "Đóng" · nút việc · "{việc} · việc tiếp ›" (chính, khi còn việc kế); mở lẻ = "Đóng" · nút việc (chính). */
  return <>
    {coDong && <NutDongPanel busy={busy} />}
    <button type="button" data-nut-luu className={`btn ${tiep ? '' : 'btn-primary'} min-h-[40px] px-4 font-bold`} disabled={busy || tat} onClick={() => luu(false)}>{busy && bam !== 'tiep' ? t('Đang lưu…') : chu}</button>
    {tiep && <button type="button" className="btn btn-primary min-h-[40px] px-4 font-bold" disabled={busy || tat} onClick={() => luu(true)}>{busy && bam === 'tiep' ? t('Đang lưu…') : chuTiep}</button>}
  </>;
}
/** "Tiếp: {việc} · {em}" — dưới hàng nút trong khối Cần làm (≥ 640); `chan`: bản ở chân dính 375, trên nút (không bị chân che). */
export function DongTiep({ tiep, chan = false }: { tiep?: TiepViec; chan?: boolean }) {
  if (!tiep?.ten) return null;
  return <p className={`ten-hv m-0 text-[13px] text-slate-400 ${chan ? '' : '-mt-1.5 max-sm:hidden'}`}>{t('Tiếp: {x}', { x: tiep.ten })}</p>;
}

/**
 * SAU KHI LƯU Ở PANEL (OV-13b, mockup OV-13 §1 "Sau khi lưu", §7, §9) — ở lại panel, không nhảy sang Case đầy đủ: khối "✓ Đã lưu · …" + nút chính
 * "Việc tiếp ›" (việc kế của danh sách) / về nơi mở / Đóng. Chân: "✓ Đã lưu HH:MM · Hoàn tác" (10 giây, chỉ khi có đường đảo). Toast không dùng — chân đã nói.
 */
export function KhoiDaLuu({ x, luc, nutChinh, phu, onHoanTac }: {
  x: DaLuuPanel; luc: string; nutChinh: ReactNode; phu?: ReactNode;
  /** Hoàn tác xong — nơi gọi đưa panel về form (chữ cũ giữ). */
  onHoanTac?: () => void;
}) {
  return (
    <div className="flex flex-col gap-4 pt-4">
      <div className="flex flex-col gap-1 rounded-[4px_10px_10px_4px] bg-ok-bg py-3.5 pl-[19px] pr-4" style={{ boxShadow: 'inset 3px 0 0 var(--ok)' }} role="status">
        <b className="text-[14px] font-bold text-ok">✓ {x.chu}</b>
        {x.phu && <span className="text-[13px] text-slate-300">{x.phu}</span>}
      </div>
      <div className="flex flex-wrap items-center gap-2 [&>button:first-child]:max-sm:w-full [&>button:first-child]:max-sm:justify-center">{nutChinh}{phu}</div>
      <ChanDaLuu luc={luc} hoanTac={x.hoanTac} onHoanTac={onHoanTac} />
    </div>
  );
}

/**
 * VIEC-XONG-AN (chủ SP 21/11): trang Công việc nghe đường đảo của panel đang mở — dải "✓ Đã lưu · Hoàn tác" ở chỗ dòng vừa xong dùng đúng đường đó.
 * `null` = hết đường đảo (đã hoàn tác ở panel). Ngoài Công việc: không có.
 */
export const BaoHoanTac = createContext<((f: (() => Promise<void>) | null) => void) | null>(null);
/** N259 ② (PTA 17/12): khung nhóm Kết quả PA nghe PA vừa Hoàn tác (thẻ PA) → bỏ ✓ của PA đó (lần lưu báo qua `onChanged(paId)`). */
export const BaoHoanTacPa = createContext<((paId: number) => void) | null>(null);
/** N272 a5: Hoàn tác Xác nhận Case trong panel nhóm → mọi việc của Case đó về chờ (bỏ ✓, HV vào lại "còn n"). */
export const BaoHoanTacCase = createContext<((caseId: number) => void) | null>(null);

/** Hoàn tác 10 giây (mockup OV-13 §1) — chân "✓ Đã lưu" và dải việc vừa lưu (6b-3) dùng chung. */
function useHoanTac(hoanTac: (() => Promise<void>) | undefined, onHoanTac?: () => void) {
  const [con, setCon] = useState(!!hoanTac);
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  useChoHoanTac(con);
  const bao = useContext(BaoHoanTac);
  useEffect(() => { if (con && hoanTac) bao?.(hoanTac); }, [con]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!con) return undefined;
    const h = setTimeout(() => setCon(false), 10_000);
    return () => clearTimeout(h);
  }, [con]);
  const bam = async () => {
    setBusy(true); setLoi(null);
    try { await hoanTac!(); bao?.(null); onHoanTac?.(); } catch (e: any) { setLoi(e?.message ?? t('Không lưu được')); } finally { setBusy(false); }
  };
  return { con, busy, loi, bam };
}

/** Nút "Hoàn tác" 10 giây + câu lỗi của lần đảo (403 / 409 nói lý do + bước tiếp) — chân "✓ Đã lưu", dải việc vừa lưu, dòng "✓ …" của Số liệu. */
export function NutHoanTac({ hoanTac, onHoanTac }: { hoanTac?: () => Promise<void>; onHoanTac?: () => void }) {
  const { con, busy, loi, bam } = useHoanTac(hoanTac, onHoanTac);
  return <>
    {loi && <span role="alert" className="text-bad">⚠ {loi}</span>}
    {con && <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 font-semibold sm:min-h-0" disabled={busy} onClick={() => void bam()}>{busy ? t('Đang lưu…') : t('Hoàn tác')}</button>}
  </>;
}

function ChanDaLuu({ luc, hoanTac, onHoanTac }: { luc: string; hoanTac?: () => Promise<void>; onHoanTac?: () => void }) {
  return (
    <p className="m-0 flex min-h-6 flex-wrap items-center gap-2 border-t pt-2.5 text-[13px] text-slate-400" style={{ borderColor: 'var(--line)' }}>
      <span className={`font-semibold ${LOP_DA_LUU}`}>✓ {t('Đã lưu')} <span className="tabular-nums">{luc}</span></span>
      <span className="flex-1" />
      <NutHoanTac hoanTac={hoanTac} onHoanTac={onHoanTac} />
    </p>
  );
}

/**
 * DẢI VIỆC VỪA LƯU (M6 6b-3, mockup panel-pilot ②b `.dai-xong`): đầu thân việc kế — "✓ {câu} · {em · chi tiết}" + Hoàn tác 10 giây (chỉ khi việc đó
 * có đường đảo máy chủ). Hoàn tác xong nơi gọi mở lại việc đó để làm lại.
 */
export function DaiVuaLuu({ x, ai, onHoanTac }: { x: DaLuuPanel; ai: string | null; onHoanTac: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-[4px_10px_10px_4px] bg-ok-bg py-2.5 pl-[15px] pr-3 text-[13px]" style={{ boxShadow: 'inset 3px 0 0 var(--ok)' }} role="status">
      <b className="font-bold text-ok">✓ {x.chu}</b>
      <span className="min-w-0 text-slate-300">{[ai, x.phu].filter(Boolean).join(' · ')}</span>
      <span className="flex-1" />
      {/* Đường đảo của việc TRƯỚC — không báo lên như của việc đang mở (nơi gọi báo theo đúng việc). */}
      <BaoHoanTac.Provider value={null}><NutHoanTac hoanTac={x.hoanTac} onHoanTac={onHoanTac} /></BaoHoanTac.Provider>
    </div>
  );
}

/** Điểm trong dòng bối cảnh (P2): dưới kỳ vọng = đỏ ✗, đạt = xanh ✓ (cùng token `kq-*` của ô điểm); không kỳ vọng → số thường. */
export function DiemKq({ diem, kyVong }: { diem: number; kyVong?: number | null }) {
  const so = fmtBand(diem);
  if (kyVong == null) return <span className="tabular-nums">{so}</span>;
  const dat = diem >= kyVong;
  return <span className={`font-bold tabular-nums ${lopKq(mucDiem(dat, diem, kyVong))}`}><span aria-hidden>{dat ? '✓ ' : '✗ '}</span>{so}</span>;
}
