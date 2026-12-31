import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { ApiError } from '../lib/api.ts';
import { ONgay } from './ONgay.tsx';
import { LichNho } from './LichNho.tsx';
import { useNgayNghiepVu } from './ngayNghiepVu.ts';
import { useNgayHan } from './hanNgan.ts';
import { deadlineView, mucHan } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import { DauHan, GioHan, LOP_MUC_HAN, NhanChoGv } from './Nhan.tsx';
import { HanBam } from './HanBam.tsx';
import { useBamNgoai } from './useBamNgoai.ts';

type HanGio = { han: string | null; gio: string | null; /** khoá Hoàn tác máy chủ trả ở lần lưu ĐẦU của lần mở ô (`onLuu`); có khoá = đang Hoàn tác, kể cả bấm Thử lại */ dau?: number | null };

/**
 * DÒNG HẠN + SỬA HẠN TẠI CHỖ (HAN-BAO-PH, chủ SP 03/11 N34; mockup `thiet-ke/audit-0311/u10-y-thuc.html` K5 · K8) — dùng chung việc Trao đổi với PH và Meeting CX.
 * Xem: ngày hạn (bấm được khi có quyền — chủ SP 26/11, không nút "Sửa hạn"). Sửa: lịch nổi ngay ở ngày (N326: ngày · giờ · ô gõ · Về mặc định) — lưu RIÊNG, không lý do,
 * không trần; ngày đã qua vẫn nhận (hiện quá hạn). 409 (người khác vừa sửa): ngày đang gõ giữ trong ô + Tải lại. Quyền kiểm ở máy chủ (`suaHanBaoPh`, `suaHanPhoiHop`).
 * N147 (chủ SP 06/12): chọn ngày ở lịch = LƯU LUÔN; gõ ngày lưu khi hợp lệ + Enter / rời ô (`ONgay` chỉ báo lúc chốt, không theo từng ký tự) — bỏ nút "Lưu hạn".
 * Đổi liên tiếp: một lệnh một lúc, ngày chọn SAU CÙNG gửi kế tiếp với `hanCu` = ngày vừa lưu (phản hồi cũ không đè lựa chọn mới, không 409 tự gây).
 * Lưu xong: "✓ Đã lưu · Hoàn tác" cạnh ngày (Hoàn tác = lưu lại hạn trước lần sửa); lỗi: giữ ô mở, ngày đang chọn + Thử lại.
 * Chủ SP 07/12: KHÔNG nút "Huỷ sửa" — bấm ra ngoài mà không đổi / Esc = thôi sửa (không lưu); đường lui = chọn lại ngày (lưu ngay) + Hoàn tác.
 * GV-2 (N58, mockup v22 G1 / G2b): cụm Hạn của khối Phụ trách · Hạn · Theo dõi (`khoi` — nơi gọi dựng cụm từ giá trị); việc không hạn → "Chưa có hạn" · "Đặt hạn".
 * NHẸ HƠN PR-2b (v23 `.pht1`, luật hạn): trong khối chỉ ngày dd/mm/yyyy tô theo `mucHan` (quá hạn: chữ đỏ + nền đỏ nhạt, không ⚠ — HAN-BO-DAU) — không "quá hạn / còn n ngày" (chỉ ở đầu panel), không thẻ "mặc định" trần.
 */
export function DongHan({ han, gio, hanMacDinh, hanChon, xong, suaDuoc: suaDuocGoc, onLuu, onTaiLai, gon, noi, toiThieu, khoi, tamDung, moSan, onDong, doiNgoai }: {
  /** PR-36b (c, K5): hạn vừa đổi bởi thao tác khác (Mở lại việc quá hạn → hôm nay + 3) — `n` đổi = hiện "✓ Đã đổi hạn · Hoàn tác" (trả `truoc`). */
  doiNgoai?: { truoc: string | null; gio?: string | null; n: number } | null;
  /** Mở ô sửa ngay lúc vẽ (người bấm ngày ở dòng khác) · `onDong` báo khi ô sửa đóng. */
  moSan?: boolean; onDong?: () => void;
  /** TL-1 / GV-2: hạn đang tạm dừng (Trao đổi với PH "Chờ GV sửa", cờ máy chủ) — không đếm ngày / không tô quá hạn. */
  tamDung?: boolean;
  /** Hạn hiệu lực (`YYYY-MM-DD`); null = việc không hạn (GV-2: đặt hạn được). */
  han: string | null;
  /** N326: giờ của hạn (`HH:MM`), null = hết ngày; KHÔNG truyền = hạn này không có giờ (Báo cáo PH…) → lịch không cột giờ. */
  gio?: string | null;
  /** null = việc không có hạn theo luật (Meeting, việc không hạn) — không "mặc định", không "Về mặc định". */
  hanMacDinh: string | null;
  hanChon: string | null;
  /** Việc đã xong / đã bỏ — không đếm ngày, không tô quá hạn. Sửa hạn theo `suaDuoc` (chủ SP 09/12 chiều: việc đã xong sửa được; máy chủ tắt cờ khi đã bỏ). */
  xong?: boolean;
  suaDuoc: boolean;
  /** `han` null = về mặc định; `hanCu` = hạn chọn đang thấy (máy chủ so để báo 409). */
  /** `hoanTac`: bấm Hoàn tác ở "✓ Đã lưu" (PR-84 — hạn Báo cáo PH: không gửi tin). Trả một số = khoá Hoàn tác của lần lưu; Hoàn tác nhận lại khoá của lần lưu đầu ở `dau`. */
  onLuu: (han: string | null, hanCu: string | null, hoanTac: boolean, gio: string | null, gioCu: string | null, dau?: number | null) => Promise<number | null | void>;
  onTaiLai: () => void;
  /** Trong dòng việc (Phối hợp SOS): không nhãn "Hạn", chữ nhỏ. */
  gon?: boolean;
  /** N281: ngày nằm trong thanh công cụ — "✓ Đã lưu · Hoàn tác" nổi ngay dưới ngày (K4): thanh không nhảy dòng, cú bấm nút kế bên không trượt. */
  noi?: boolean;
  /** N281: hạn sớm nhất (ngày mở đợt) — lịch mờ ngày trước đó; máy chủ vẫn kiểm. */
  toiThieu?: string | null;
  /** GV-2 / PR-2b: trong khối `KhoiGiaoViec` — nơi gọi dựng cụm từ (giá trị). */
  khoi?: (giaTri: ReactNode, /** "✓ Đã lưu · Hoàn tác": nơi gọi đặt dưới ngày, không nới cột (K3-L16). */ daLuu: ReactNode) => ReactNode;
}) {
  const { homNay, gioNay } = useNgayNghiepVu();
  const hn = homNay ?? '';
  const ngay = useNgayHan();
  const coGio = gio !== undefined;
  /* TL-2 (mockup v22 T3a): hạn đang tạm dừng (chờ GV sửa) — không Sửa hạn; GV gửi lại / TVV rút thì sửa lại được. */
  const suaDuoc = suaDuocGoc && !tamDung;
  const [sua, setSua] = useState(!!moSan);
  /* `cu` = hạn chọn + giờ máy chủ đang giữ theo lần lưu gần nhất (theo props khi không lưu) · `goc` = lúc mở ô (Hoàn tác về đây) · `cho` = lựa chọn sau cùng chờ gửi
     khi đang có lệnh · `nhap` = ngày đang thấy + giờ trong ô (`o` là bản đọc ngay, không chờ vẽ lại). */
  const may: HanGio = { han: hanChon, gio: gio ?? null };
  const cu = useRef(may), goc = useRef(may), propVe = useRef(may);
  const dangR = useRef(false), loiR = useRef(false), boGo = useRef(false);
  if (propVe.current.han !== may.han || propVe.current.gio !== may.gio) { propVe.current = may; if (!dangR.current) cu.current = may; }
  const cho = useRef<HanGio | null>(null);
  const [nhap, setNhap] = useState<HanGio>({ han, gio: gio ?? null });
  const o = useRef(nhap);
  const datNhap = (x: HanGio) => { o.current = x; setNhap(x); };
  const [dang, setDang] = useState(false);
  const [loi, setLoi] = useState<{ chu: string; xungDot: boolean; /** gửi lại vô ích (máy chủ chê ngày / ô trống) */ sai?: boolean; /** 409 đã Tải lại: hạn thấy TRƯỚC khi tải (khác đi = hạn mới đã về) */ daTai?: string | null } | null>(null);
  const [vua, setVua] = useState<{ truoc: HanGio; doi?: boolean } | null>(null);
  /* N273: Hoàn tác Mở lại (doiNgoai → null) tắt dòng "Đã đổi hạn" do lần dời đó bật. */
  useEffect(() => { setVua((v) => (doiNgoai ? { truoc: { han: doiNgoai.truoc, gio: doiNgoai.gio ?? null }, doi: true } : v?.doi ? null : v)); }, [doiNgoai?.n]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* Mở lịch → con trỏ vào ô gõ ngày (đóng lịch: `LichNho` trả focus về ngày). */
  const idO = useId();
  const nutSua = useRef<HTMLButtonElement>(null);
  const chan = useRef<HTMLDivElement>(null);
  useEffect(() => { if (sua) document.getElementById(idO)?.focus(); }, [sua, idO]);

  const luu = async (moi: HanGio, hoanTac = moi.dau != null) => {
    if (dangR.current) { cho.current = moi; return; }
    dangR.current = true; loiR.current = false;
    setDang(true); setLoi(null); setVua(null);
    let v = moi;
    for (;;) {
      try { const k = await onLuu(v.han, cu.current.han, hoanTac && v === moi, v.gio, cu.current.gio, v.dau); goc.current.dau ??= k || null; cu.current = v; }
      catch (e: any) {
        if (cho.current) { v = cho.current; cho.current = null; continue; }
        dangR.current = false; loiR.current = true;
        setLoi({ chu: e?.message ?? t('Không lưu được'), xungDot: e instanceof ApiError && e.status === 409, sai: e instanceof ApiError && e.status === 400 });
        setDang(false); datNhap(v); boGo.current = false; setSua(true); document.getElementById(idO)?.focus(); return;
      }
      if (!cho.current) break;
      v = cho.current; cho.current = null;
    }
    /* Lưu xong: "✓ Đã lưu · Hoàn tác" TẠI CHỖ (chủ SP 07/12 — mọi nơi, kể cả dòng Phối hợp SOS: không báo `onDong` để nơi gọi giữ cụm); Hoàn tác xong không còn gì để báo → `onDong`. */
    dangR.current = false;
    setDang(false); setVua(hoanTac ? null : { truoc: goc.current });
    if (hoanTac) onDong?.();
  };
  /* Đóng lịch. Đang lưu / vừa lưu thì cụm còn "✓ Đã lưu · Hoàn tác" nên chưa báo `onDong`. */
  const dong = () => { setSua(false); if (!dangR.current && !vua) onDong?.(); };
  /* Ngày / giờ vừa chọn hoặc gõ xong: có ngày hợp lệ và khác cái đang có → lưu; ô trống / gõ sai → không gửi (lỗi đã hiện dưới ô). */
  const doi = (x: Partial<HanGio>) => {
    const moi = { ...o.current, ...x, dau: null };
    if (boGo.current || (moi.han === o.current.han && moi.gio === o.current.gio)) return;
    datNhap(moi);
    if (moi.han) void luu(moi);
  };
  /* Bấm ra ngoài / bấm lại ngày / Enter: chốt chữ đang gõ rồi đóng; gõ sai thì ở lại. */
  const thoi = () => {
    flushSync(() => { if (chan.current?.contains(document.activeElement)) (document.activeElement as HTMLElement).blur(); });
    const sai = chan.current?.querySelector<HTMLElement>('[aria-invalid=true]');
    if (sai) sai.focus(); else if (!loiR.current) dong();
  };
  const moSua = () => { datNhap({ han, gio: gio ?? null }); goc.current = { ...cu.current, dau: null }; setLoi(null); loiR.current = false; boGo.current = false; setVua(null); setSua(true); };
  const bamNgay = () => (sua ? thoi() : moSua());
  const chuaNgay = () => { setLoi({ chu: t('Chọn ngày hạn'), xungDot: false, sai: true }); document.getElementById(idO)?.focus(); };
  const enter = () => { if (!o.current.han && !document.querySelector<HTMLInputElement>(`[id="${idO}"]`)?.value.trim()) chuaNgay(); else thoi(); };
  /* Nút cạnh ô ngày (Về mặc định, Thử lại): nhấn chuột KHÔNG làm ô rời focus (rời ô = lưu ngày đang gõ dở). */
  const giuO = (e: React.MouseEvent) => e.preventDefault();
  /* Chủ SP 24/11: hạn = NGÀY tô màu (không badge "quá hạn n ngày" / "còn n ngày"); chỉ "tạm dừng" giữ chữ. */
  /* N281 `noi`: "✓ Đã lưu · Hoàn tác" nổi — bấm ra ngoài thì cất. */
  const cum = useRef<HTMLSpanElement>(null);
  useBamNgoai(!!noi && !!vua && !sua, () => setVua(null), cum);
  const tinh = tamDung && !xong && !khoi ? <NhanChoGv>{t('tạm dừng')}</NhanChoGv> : null;
  const NUT_CHU = 'link min-h-[44px] appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold sm:min-h-0';
  /* N326 (mockup v51 k=4): bấm ngày = lịch nổi ngay ở ngày, cột giờ bên phải, chân lịch là ô gõ ngày · giờ. */
  const oSua = sua && hn && (
    <LichNho laHan kieu="ngay" value={nhap.han || null} homNay={hn} luat={{ toiThieu }} neo={nutSua} gio={nhap.gio}
      onChon={(iso) => { doi({ han: iso }); if (!coGio) dong(); }}
      onGio={coGio ? (g) => { if (!o.current.han) { chuaNgay(); return; } doi({ gio: g }); dong(); } : undefined}
      onDong={(esc) => { if (esc) { boGo.current = true; dong(); } else thoi(); }}
      chan={<div ref={chan} className="flex flex-wrap items-center gap-x-3 gap-y-2" onKeyDown={(e) => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') enter(); }}>
        <span className={coGio ? 'w-[188px]' : 'w-[120px]'}><ONgay kieu="ngay" khongNut khongPhu id={idO} value={nhap.han} onChange={(v) => doi({ han: v })} toiThieu={toiThieu} ariaLabel={t('Hạn mới')}
          {...(coGio && { gio: nhap.gio, onGio: (g: string | null) => doi({ gio: g }) })} /></span>
        <span role="status" className="text-[13px] text-slate-400">{dang ? t('Đang lưu…') : vua ? <><span aria-hidden="true" className="text-ok">✓ </span>{t('Đã lưu')}</> : ''}</span>
        {(hanChon || gio) && <button type="button" className={`${NUT_CHU} ml-auto`} disabled={dang} onMouseDown={giuO}
          onClick={() => { void luu({ han: null, gio: null }); dong(); }}>{hanMacDinh ? t('Về mặc định {ngay}', { ngay: ngay(hanMacDinh) }) : t('Bỏ hạn')}</button>}
        {loi && (
          <span role="alert" className="flex w-full flex-wrap items-center gap-2 rounded-lg border border-late-line bg-late-bg px-3 py-2 text-sm">
            <b className="text-late">{t('Chưa lưu.')}</b><span className="min-w-0 flex-1 text-slate-200">{loi.daTai !== undefined && han && han !== loi.daTai ? t('Hạn đang là {ngay}', { ngay: ngay(han) }) : loi.chu}{loi.xungDot && ` ${t('Ngày bạn gõ vẫn giữ trong ô.')}`}</span>
            {loi.xungDot
              ? <button key="tai" type="button" className={NUT_CHU} onClick={() => { loiR.current = false; setLoi({ chu: loi.chu, xungDot: false, daTai: han }); document.getElementById(idO)?.focus(); onTaiLai(); }}>{t('Tải lại')}</button>
              : !loi.sai && nhap.han && <button key="gui" type="button" className={NUT_CHU} onMouseDown={giuO} onClick={() => void luu(o.current)}>{loi.daTai !== undefined ? t('Lưu {ngay}', { ngay: ngay(nhap.han) }) : t('Thử lại')}</button>}
          </span>
        )}
      </div>} />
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
        const muc = xong || tamDung || !hn ? 'xa' : mucHan(han, hn, gio, gioNay);
        const ngayVe = <span title={noi && !suaDuoc && !xong ? deadlineView({ kind: 'viec-van-hanh', due: han, today: hn }).text : undefined} className={`whitespace-nowrap tabular-nums ${LOP_MUC_HAN[muc]} ${khoi || gon ? 'text-sm' : 'text-base'}`}><DauHan muc={muc} />{ngay(han)}<GioHan gio={gio} /></span>;
        /* TUYEN-1 (C7): trong khối, ngày nằm trong ô bấm cùng kiểu ô Phụ trách. */
        return suaDuoc ? <HanBam ref={nutSua} ten={gio ? `${ngay(han)} ${gio}` : ngay(han)} onClick={bamNgay} mo={sua}>{ngayVe}</HanBam> : ngayVe;
      })()
        : suaDuoc
          ? khoi ? <button ref={nutSua} type="button" aria-label={t('Đặt hạn')} title={t('Đặt hạn')} onClick={bamNgay} className="o-bam" style={{ color: 'var(--text-faint)' }}>{t('Chưa có hạn')}</button>
          : <button ref={nutSua} type="button" aria-label={t('Đặt hạn')} title={t('Đặt hạn')} onClick={bamNgay}
            className="inline-flex min-h-[44px] cursor-pointer items-center appearance-none border-0 bg-transparent p-0 text-sm text-faint sm:min-h-0 tai-cho">{t('Chưa có hạn')}</button>
          : <span className="text-sm text-faint">{t('Chưa có hạn')}</span>}
      {tinh && <span className="text-[13px] tabular-nums">{tinh}</span>}
      {!noi && !khoi && !sua && daLuu}
      {oSua}
    </span>
  );
  const giaTri = !noi ? xem : (
    <span ref={cum} className="relative inline-flex">{xem}
      {!sua && daLuu && <span className="card absolute left-0 top-full z-30 mt-1.5 w-max p-2.5 shadow-2xl" style={{ borderColor: 'var(--line-strong)' }}>{daLuu}</span>}
    </span>
  );
  if (gon) return giaTri;
  if (khoi) return khoi(giaTri, !sua && daLuu);
  return (
    <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] items-center gap-x-3 border-b pb-3 max-sm:grid-cols-1 max-sm:gap-y-1.5" style={{ borderColor: 'var(--line)' }}>
      <span className="text-[13px] font-medium text-slate-400">{t('Hạn')}</span>
      {giaTri}
    </div>
  );
}
