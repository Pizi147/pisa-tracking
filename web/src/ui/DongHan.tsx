import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ApiError } from '../lib/api.ts';
import { ONgay } from './ONgay.tsx';
import { useNgayNghiepVu } from './ngayNghiepVu.ts';
import { useNgayHan } from './hanNgan.ts';
import { deadlineView, hienONgay, mucHan } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import { DauQuaHan, LOP_MUC_HAN, NhanChoGv } from './Nhan.tsx';
import { HanBam } from './HanBam.tsx';
import { useBamNgoai } from './useBamNgoai.ts';

/**
 * DÒNG HẠN + SỬA HẠN TẠI CHỖ (HAN-BAO-PH, chủ SP 03/11 N34; mockup `thiet-ke/audit-0311/u10-y-thuc.html` K5 · K8) — dùng chung việc Trao đổi với PH và Meeting CX.
 * Xem: ngày hạn (bấm được khi có quyền — chủ SP 26/11, không nút "Sửa hạn"). Sửa: ô ngày (gõ + lịch) · Về mặc định — lưu RIÊNG, không lý do,
 * không trần; ngày đã qua vẫn nhận (hiện quá hạn). 409 (người khác vừa sửa): ngày đang gõ giữ trong ô + Tải lại. Quyền kiểm ở máy chủ (`suaHanBaoPh`, `suaHanPhoiHop`).
 * N147 (chủ SP 06/12): chọn ngày ở lịch = LƯU LUÔN; gõ ngày lưu khi hợp lệ + Enter / rời ô (`ONgay` chỉ báo lúc chốt, không theo từng ký tự) — bỏ nút "Lưu hạn".
 * Đổi liên tiếp: một lệnh một lúc, ngày chọn SAU CÙNG gửi kế tiếp với `hanCu` = ngày vừa lưu (phản hồi cũ không đè lựa chọn mới, không 409 tự gây).
 * Lưu xong: "✓ Đã lưu · Hoàn tác" cạnh ngày (Hoàn tác = lưu lại hạn trước lần sửa); lỗi: giữ ô mở, ngày đang chọn + Thử lại.
 * Chủ SP 07/12: KHÔNG nút "Huỷ sửa" — rời ô / Esc mà không đổi ngày = thôi sửa (không lưu); đường lui = chọn lại ngày (lưu ngay) + Hoàn tác.
 * GV-2 (N58, mockup v22 G1 / G2b): cụm Hạn của khối Phụ trách · Hạn · Theo dõi (`khoi` — nơi gọi dựng cụm từ giá trị); việc không hạn → "Chưa có hạn" · "Đặt hạn".
 * NHẸ HƠN PR-2b (v23 `.pht1`, luật hạn): trong khối chỉ ngày dd/mm/yyyy tô theo `mucHan` (quá hạn: chữ đỏ + nền đỏ nhạt, không ⚠ — HAN-BO-DAU) — không "quá hạn / còn n ngày" (chỉ ở đầu panel), không thẻ "mặc định" trần.
 */
export function DongHan({ han, hanMacDinh, hanChon, xong, suaDuoc: suaDuocGoc, onLuu, onTaiLai, gon, noi, toiThieu, khoi, tamDung, moSan, onDong, doiNgoai }: {
  /** PR-36b (c, K5): hạn vừa đổi bởi thao tác khác (Mở lại việc quá hạn → hôm nay + 3) — `n` đổi = hiện "✓ Đã đổi hạn · Hoàn tác" (trả `truoc`). */
  doiNgoai?: { truoc: string | null; n: number } | null;
  /** Mở ô sửa ngay lúc vẽ (người bấm ngày ở dòng khác) · `onDong` báo khi ô sửa đóng. */
  moSan?: boolean; onDong?: () => void;
  /** TL-1 / GV-2: hạn đang tạm dừng (Trao đổi với PH "Chờ GV sửa", cờ máy chủ) — không đếm ngày / không tô quá hạn. */
  tamDung?: boolean;
  /** Hạn hiệu lực (`YYYY-MM-DD`); null = việc không hạn (GV-2: đặt hạn được). */
  han: string | null;
  /** null = việc không có hạn theo luật (Meeting, việc không hạn) — không "mặc định", không "Về mặc định". */
  hanMacDinh: string | null;
  hanChon: string | null;
  /** Việc đã xong / đã bỏ — không đếm ngày, không tô quá hạn. Sửa hạn theo `suaDuoc` (chủ SP 09/12 chiều: việc đã xong sửa được; máy chủ tắt cờ khi đã bỏ). */
  xong?: boolean;
  suaDuoc: boolean;
  /** `han` null = về mặc định; `hanCu` = hạn chọn đang thấy (máy chủ so để báo 409). */
  /** `hoanTac`: bấm Hoàn tác ở "✓ Đã lưu" (PR-84 — hạn Báo cáo PH: không gửi tin). */
  onLuu: (han: string | null, hanCu: string | null, hoanTac?: boolean) => Promise<void>;
  onTaiLai: () => void;
  /** Trong dòng việc (Phối hợp SOS): không nhãn "Hạn", chữ nhỏ. */
  gon?: boolean;
  /** N281: ngày nằm trong thanh công cụ — ô sửa + "✓ Đã lưu · Hoàn tác" nổi ngay dưới ngày (K4): thanh không nhảy dòng, cú bấm nút kế bên không trượt. */
  noi?: boolean;
  /** N281: hạn sớm nhất (ngày mở đợt) — lịch mờ ngày trước đó; máy chủ vẫn kiểm. */
  toiThieu?: string | null;
  /** GV-2 / PR-2b: trong khối `KhoiGiaoViec` — nơi gọi dựng cụm từ (giá trị, nút); `sua` = đang sửa (cụm trải hết hàng). */
  khoi?: (giaTri: ReactNode, nut: ReactNode, sua: boolean) => ReactNode;
}) {
  const { homNay } = useNgayNghiepVu();
  const hn = homNay ?? '';
  const ngay = useNgayHan();
  /* TL-2 (mockup v22 T3a): hạn đang tạm dừng (chờ GV sửa) — không Sửa hạn; GV gửi lại / TVV rút thì sửa lại được. */
  const suaDuoc = suaDuocGoc && !tamDung;
  const [sua, setSuaTrong] = useState(!!moSan);
  /* `moSan`: nơi gọi mở ô sửa ngay khi bấm ngày (dòng việc Phối hợp) — thôi sửa (Esc / rời ô không đổi) thì báo lại để nơi gọi bỏ khối. */
  const setSua = (v: boolean) => { setSuaTrong(v); if (!v) onDong?.(); };
  const [nhap, setNhap] = useState(han ?? '');
  const [dang, setDang] = useState(false);
  const [loi, setLoi] = useState<{ chu: string; xungDot: boolean; /** gửi lại vô ích (máy chủ chê ngày / ô trống) */ sai?: boolean; /** 409 đã Tải lại: hạn thấy TRƯỚC khi tải (khác đi = hạn mới đã về) */ daTai?: string | null } | null>(null);
  /* N147: `cu` = hạn chọn máy chủ đang giữ theo lần lưu gần nhất (theo props khi không lưu); `cho` = ngày chọn sau cùng chờ gửi khi đang có lệnh;
     `vua` = vừa lưu xong, `truoc` = hạn chọn trước lần sửa (Hoàn tác). */
  const cu = useRef(hanChon);
  const hanChonVe = useRef(hanChon);
  if (hanChonVe.current !== hanChon) { hanChonVe.current = hanChon; if (!dang) cu.current = hanChon; }
  const cho = useRef<{ v: string | null } | null>(null);
  const [vua, setVua] = useState<{ truoc: string | null; doi?: boolean } | null>(null);
  /* N273: Hoàn tác Mở lại (doiNgoai → null) tắt dòng "Đã đổi hạn" do lần dời đó bật. */
  useEffect(() => { setVua((v) => (doiNgoai ? { truoc: doiNgoai.truoc, doi: true } : v?.doi ? null : v)); }, [doiNgoai?.n]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* Bàn phím: mở sửa → focus ô ngày; đóng (lưu / Esc) → focus lại ngày — chỉ khi focus đang mất theo ô (không giật focus người vừa bấm chỗ khác). Lỗi → focus ô ngày. */
  const idO = useId();
  const nutSua = useRef<HTMLButtonElement>(null);
  const daMo = useRef(false);
  useEffect(() => {
    if (sua) document.getElementById(idO)?.focus();
    else if (daMo.current && (!document.activeElement || document.activeElement === document.body)) nutSua.current?.focus();
    daMo.current = sua;
  }, [sua, idO]);
  /* Rời cụm sửa (focus ra ngoài — lịch là portal nhưng onFocus của React vẫn nổi qua nên không tính là rời): không đang lưu, không lỗi, ô không gõ sai → thôi sửa.
     Ngày đã đổi thì `ONgay` đã chốt + `luu` chạy trước (đang lưu → `luu` tự đóng khi xong). */
  const dangR = useRef(false);
  const loiR = useRef(false);
  const henDong = useRef<number>();
  useEffect(() => () => window.clearTimeout(henDong.current), []);
  const roiCum = () => {
    window.clearTimeout(henDong.current);
    henDong.current = window.setTimeout(() => {
      if (!dangR.current && !loiR.current && document.getElementById(idO)?.getAttribute('aria-invalid') !== 'true') setSua(false);
    }, 0);
  };

  const luu = async (moi: string | null, hoanTac = false) => {
    if (dang) { cho.current = { v: moi }; return; }
    const truoc = cu.current;
    dangR.current = true; loiR.current = false;
    setDang(true); setLoi(null); setVua(null);
    let v = moi;
    for (;;) {
      try { await onLuu(v, cu.current, hoanTac && v === moi); cu.current = v; }
      catch (e: any) {
        if (cho.current) { v = cho.current.v; cho.current = null; continue; }
        dangR.current = false; loiR.current = true;
        setLoi({ chu: e?.message ?? t('Không lưu được'), xungDot: e instanceof ApiError && e.status === 409, sai: e instanceof ApiError && e.status === 400 }); setDang(false); setNhap(v ?? ''); setSua(true); document.getElementById(idO)?.focus(); return;
      }
      if (!cho.current) break;
      v = cho.current.v; cho.current = null;
    }
    /* Lưu xong: ô đóng về ngày mới + "✓ Đã lưu · Hoàn tác" TẠI CHỖ (chủ SP 07/12 — mọi nơi, kể cả dòng Phối hợp SOS: không báo `onDong` để nơi gọi giữ cụm);
       Hoàn tác xong không còn gì để báo → `onDong`. */
    dangR.current = false;
    setDang(false); setSuaTrong(false); setVua(hoanTac ? null : { truoc });
    if (hoanTac) onDong?.();
  };
  /* Ô ngày chốt (lịch / Enter / rời ô): ngày hợp lệ khác hạn đang thấy → lưu; ô trống / gõ sai → không gửi (lỗi đã hiện dưới ô). */
  const chon = (v: string) => { setNhap(v); if (v) void luu(v); };
  const moSua = () => { setNhap(han ?? hn); setLoi(null); loiR.current = false; setVua(null); setSua(true); };
  /* `noi`: ngày vẫn đứng đó khi đang sửa — bấm lại ngày = thôi sửa (nhấn chuột đã làm ô rời focus: ngày đổi thì đang lưu, để `luu` tự đóng). */
  const nhanKhiMo = useRef(false);
  const bamNgay = () => {
    if (!nhanKhiMo.current) { moSua(); return; }
    nhanKhiMo.current = false;
    if (!dangR.current) setSua(false);
  };
  /* Nút cạnh ô ngày (Về mặc định, Thử lại): nhấn chuột KHÔNG làm ô rời focus (rời ô = lưu ngày đang gõ dở). */
  const giuO = (e: React.MouseEvent) => e.preventDefault();
  /* Chủ SP 24/11: hạn = NGÀY tô màu (không badge "quá hạn n ngày" / "còn n ngày"); chỉ "tạm dừng" giữ chữ. */
  /* Enter mà không có gì để lưu: ô trống → nói chọn ngày; ngày vẫn như cũ → thôi sửa. */
  const enter = (e: React.KeyboardEvent) => {
    const o = e.target as HTMLInputElement;
    if (o.id !== idO || dangR.current) return;
    if (!o.value.trim()) setLoi({ chu: t('Chọn ngày hạn'), xungDot: false, sai: true });
    else if (han && o.value.trim() === hienONgay(han, 'ngay', homNay)) setSua(false);
  };
  /* N281 `noi`: "✓ Đã lưu · Hoàn tác" nổi — bấm ra ngoài thì cất. */
  const cum = useRef<HTMLSpanElement>(null);
  useBamNgoai(!!noi && !!vua && !sua, () => setVua(null), cum);
  const tinh = tamDung && !xong && !khoi ? <NhanChoGv>{t('tạm dừng')}</NhanChoGv> : null;
  const oSua = sua && (
    /* Esc chỉ đóng ô sửa (giữ panel) — KhungPanel bỏ qua Esc đã `preventDefault`. */
    <span className="flex flex-col gap-2" onKeyDown={(e) => { if (e.key === 'Escape' && !dang) { e.preventDefault(); setSua(false); } else if (e.key === 'Enter') enter(e); }}
      onBlur={roiCum} onFocus={() => window.clearTimeout(henDong.current)}>
      <span className="flex flex-wrap items-center gap-2">
        <span className="w-[200px] max-sm:w-full"><ONgay kieu="ngay" id={idO} value={nhap} onChange={chon} toiThieu={toiThieu} ariaLabel={t('Hạn mới')} /></span>
        {hanChon && <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 text-sm font-semibold sm:min-h-0" disabled={dang} onMouseDown={giuO}
          onClick={() => void luu(null)}>{hanMacDinh ? t('Về mặc định {ngay}', { ngay: ngay(hanMacDinh) }) : t('Bỏ hạn')}</button>}
        <span role="status" className="text-sm text-slate-400">{dang ? t('Đang lưu…') : ''}</span>
      </span>
      {loi && (
        <span role="alert" className="flex flex-wrap items-center gap-2 rounded-lg border border-late-line bg-late-bg px-3 py-2 text-sm">
          <b className="text-late">{t('Chưa lưu.')}</b><span className="min-w-0 flex-1 text-slate-200">{loi.daTai !== undefined && han && han !== loi.daTai ? t('Hạn đang là {ngay}', { ngay: ngay(han) }) : loi.chu}{loi.xungDot && ` ${t('Ngày bạn gõ vẫn giữ trong ô.')}`}</span>
          {loi.xungDot
            ? <button key="tai" type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 font-semibold sm:min-h-0" onClick={() => { loiR.current = false; setLoi({ chu: loi.chu, xungDot: false, daTai: han }); document.getElementById(idO)?.focus(); onTaiLai(); }}>{t('Tải lại')}</button>
            : !loi.sai && nhap && <button key="gui" type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 font-semibold sm:min-h-0" onMouseDown={giuO} onClick={() => void luu(nhap)}>{loi.daTai !== undefined ? t('Lưu {ngay}', { ngay: ngay(nhap) }) : t('Thử lại')}</button>}
        </span>
      )}
    </span>
  );
  const daLuu = vua && (
    <span role="status" className="inline-flex items-center gap-2 whitespace-nowrap text-[13px] text-slate-400">
      <span><span aria-hidden="true" className="text-ok">✓ </span>{vua.doi ? t('Đã đổi hạn') : t('Đã lưu')}</span>
      <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 font-semibold sm:min-h-0" disabled={dang}
        onClick={() => void luu(vua.truoc, true)}>{t('Hoàn tác')}</button>
    </span>
  );
  const xem = (
    <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
      {/* Chủ SP 26/11: không nút "Sửa hạn" — có quyền (`suaDuoc`, cờ máy chủ) thì chính ngày là nút mở ô sửa tại chỗ; việc không hạn: "Chưa có hạn" bấm để đặt. */}
      {han ? (() => {
        /* TUYEN-1 (mockup v27 `.o-bam.khoa.tam`): hạn tạm dừng trong khối = "dừng · ngày" chữ vàng, không bấm. */
        if (khoi && tamDung && !xong) return <span className="whitespace-nowrap text-sm font-semibold text-soon">{t('dừng · {ngay}', { ngay: ngay(han) })}</span>;
        /* Màu theo `mucHan` — việc đã xong / tạm dừng không tô. */
        const muc = xong || tamDung || !hn ? 'xa' : mucHan(han, hn);
        const ngayVe = <span title={noi && !suaDuoc && !xong ? deadlineView({ kind: 'viec-van-hanh', due: han, today: hn }).text : undefined} className={`whitespace-nowrap tabular-nums ${LOP_MUC_HAN[muc]} ${khoi || gon ? 'text-sm' : 'text-base'}`}>{muc === 'qua' && <DauQuaHan />}{ngay(han)}</span>;
        /* TUYEN-1 (C7): trong khối, ngày nằm trong ô bấm cùng kiểu ô Phụ trách. */
        return suaDuoc ? <HanBam ref={nutSua} ten={ngay(han)} onClick={bamNgay} {...(noi ? { mo: sua, onMouseDown: () => { nhanKhiMo.current = sua; } } : {})}>{ngayVe}</HanBam> : ngayVe;
      })()
        : suaDuoc
          ? khoi ? <button ref={nutSua} type="button" aria-label={t('Đặt hạn')} title={t('Đặt hạn')} onClick={moSua} className="o-bam" style={{ color: 'var(--text-faint)' }}>{t('Chưa có hạn')}</button>
          : <button ref={nutSua} type="button" aria-label={t('Đặt hạn')} title={t('Đặt hạn')} onClick={moSua}
            className="inline-flex min-h-[44px] cursor-pointer items-center appearance-none border-0 bg-transparent p-0 text-sm text-faint underline decoration-dotted decoration-1 underline-offset-4 hover:decoration-solid sm:min-h-0">{t('Chưa có hạn')}</button>
          : <span className="text-sm text-faint">{t('Chưa có hạn')}</span>}
      {tinh && <span className="text-[13px] tabular-nums">{tinh}</span>}
      {!noi && daLuu}
    </span>
  );
  const giaTri = !noi ? oSua || xem : (
    <span ref={cum} className="relative inline-flex">{xem}
      {(oSua || daLuu) && <span className="card absolute left-0 top-full z-30 mt-1.5 w-max max-w-[min(440px,calc(100vw-48px))] p-2.5 shadow-2xl" style={{ borderColor: 'var(--line-strong)' }}>{oSua || daLuu}</span>}
    </span>
  );
  if (gon) return giaTri;
  if (khoi) return khoi(giaTri, null, sua);
  return (
    <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] items-center gap-x-3 border-b pb-3 max-sm:grid-cols-1 max-sm:gap-y-1.5" style={{ borderColor: 'var(--line)' }}>
      <span className="text-[13px] font-medium text-slate-400">{t('Hạn')}</span>
      {giaTri}
    </div>
  );
}
