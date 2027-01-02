/**
 * THÔNG BÁO (N630, mockup `thiet-ke/v82/chuong.html` ①; khung N397, N235): hộp dưới nút chuông = CHỈ tin liên quan tới mình, một danh sách theo giờ.
 *  · Mỗi tin một dòng (N629): hàng trên là câu "ai làm gì, của HV nào" (`cauDong`), hàng dưới lớp · nội dung · hạn thẳng cột cả hộp, rồi lời nhắn.
 *  · Bấm tin = mở đúng chỗ, đã xem, đóng hộp. Bấm tin nhiều HV = trải từng HV tại chỗ, đã xem. ✓ và đánh dấu hiện khi rê hoặc đi tới bằng phím.
 *  · N638: mở ra 8 tin mới nhất; "Xem thêm" → hộp cao hết màn, đủ 7 ngày gần nhất, mỗi lần bấm nữa thêm 7 ngày tới tin đầu tiên. Ba tab như nhau.
 *  · `/notifications/trang` tải khi hộp MỞ; đã xem / đánh dấu đổi tại chỗ (`docDoi`, `ddDoi`), không tải lại danh sách.
 *  · N235: 3 tab Tất cả · Đang theo dõi (số đếm từ bản Tất cả, không request thêm) · Đã đánh dấu (tải khi chọn). Số và "Đã xem hết" tính cả tin chưa tải (`chuaDoc`).
 */
import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSession } from '../../lib/session.tsx';
import { useApi } from '../../lib/useApi.ts';
import { api, invalidate } from '../../lib/api.ts';
import { AnhNguoi } from '../../ui/AnhNguoi.tsx';
import { HangTab } from '../../ui/HangTab.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { useToast } from '../../ui/Toast.tsx';
import { anGoiY, batDay, daAnGoiY, useDayTin } from '../../lib/dayTin.ts';
import {
  NHAN_NHOM_NGAY, SO_TIN_GON, cauDong, dongTinChuong, duongThongBao, ghepTrangTin, gioDong, hangTrai, moDuocThongBao, mocTin, nhomNgayTin, thoiGianThongBao,
  type BieuTuongTin, type CauTin, type DongTin, type DongViecChuong, type NhomNgayTin, type TinHien } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';

/** Phần `/my-work` Header đọc (bản của badge ở App — panel hướng dẫn đếm việc). */
export type ViecChuong = { dong?: DongViecChuong[]; chiNhanh?: { id: number; code: string }[] };
/** Máy chủ nhận tối đa bấy nhiêu tin mỗi lần đánh dấu đã xem / bỏ đọc. */
const LO_TIN = 2000;
const THU_TU_NGAY: NhomNgayTin[] = ['hom-nay', 'hom-qua', 'tuan-nay', 'truoc'];

/* Nét 16 × 16. */
const Ic = ({ d, className = 'ic' }: { d: string; className?: string }) => (
  <svg aria-hidden className={className} width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);
const IC_CHECK = 'M3.5 8.5 6.5 11.5 12.5 4.5';
const IC_XUONG = 'M4 6.2 8 10l4-3.8';
const IC_LUI = 'M9.5 3.5 5 8l4.5 4.5';
const IC_DD = 'M4.5 2.5h7v11L8 10.9l-3.5 2.6z';
export const IC_DONG = 'M4 4l8 8M12 4l-8 8';
const IC_CHUONG = 'M4 7a4 4 0 0 1 8 0c0 4 1.5 4.8 1.5 4.8h-11S4 11 4 7zM6.8 13.8a1.3 1.3 0 0 0 2.4 0';
const IC_TIN: Record<BieuTuongTin, string> = {
  cong: 'M8 3.5v9M3.5 8h9', xong: IC_CHECK, a_cong: 'M10.6 8a2.6 2.6 0 1 1-5.2 0 2.6 2.6 0 0 1 5.2 0zm0 0v.9a1.7 1.7 0 0 0 3.4 0V8a6 6 0 1 0-2.3 4.7',
  tam_giac: 'M8 2.5 14.2 13.2H1.8zM8 6.6v2.9M8 11.4v.1', quay: 'M6.5 4 2.5 8l4 4M2.5 8h7a4 4 0 0 1 4 4v1', dong_ho: 'M8 4.5V8l2.4 1.5M14 8A6 6 0 1 1 2 8a6 6 0 0 1 12 0z',
  nguoi: 'M7 8a2.7 2.7 0 1 0 0-5.4A2.7 2.7 0 0 0 7 8zM2 13.5c.5-2.4 2.4-3.7 5-3.7s4.5 1.3 5 3.7M13 5.5v4M11 7.5h4',
  nguoi_bo: 'M7 8a2.7 2.7 0 1 0 0-5.4A2.7 2.7 0 0 0 7 8zM2 13.5c.5-2.4 2.4-3.7 5-3.7M10.5 10.5l3 3M13.5 10.5l-3 3', dung: 'M5.5 3.5v9M10.5 3.5v9',
  lich: 'M2.5 4h11v9.5h-11zM2.5 7h11M5.5 2.5V5M10.5 2.5V5', bong_bong: 'M2.5 3.5h11v7.5H8L5 13.5V11H2.5z', thu_muc: 'M2.5 4h4l1.5 1.8h5.5v7.2h-11z',
  doi: 'M2.5 5.5h10M9.8 2.8l2.7 2.7-2.7 2.7M13.5 10.5h-10M6.2 7.8l-2.7 2.7 2.7 2.7', tim: 'M8 13.2S2.5 10 2.5 6.2A2.9 2.9 0 0 1 8 5a2.9 2.9 0 0 1 5.5 1.2C13.5 10 8 13.2 8 13.2z',
  tia: 'M9.2 1 3 9.2h4L6.3 15 13 6.4H8.8z', hoi: 'M5.7 6.1a2.3 2.3 0 1 1 3.5 2c-.8.5-1.2 1-1.2 1.8M8 12.4v.1',
};

/** Chữ của một tin khi rê chuột và cho trình đọc màn hình: họ tên đủ, đủ HV. */
export const chuCau = (d: DongTin, homNay: string, gioNay: string) => {
  const c = cauDong(d, homNay, gioNay, true);
  return [c.dau.map((x) => x.chu).join(''), ...c.duoi.map((x) => x.chu), c.loiNhan && dich(c.loiNhan)].filter(Boolean).join(' · ');
};

/** Ruột một dòng, thẳng cột theo lưới của danh sách (`.tbc-luoi`): ảnh người làm + dấu (không rõ ai thì biểu tượng) | câu đủ chữ, dưới là lớp | nội dung | hạn, rồi lời nhắn tối đa hai hàng. Tin góc màn dùng chung. */
export function ThanTin({ d, c }: { d: DongTin; c: CauTin }) {
  const { n } = d, ai = n.ten_boi ?? c.nguoi, dau = <Ic d={IC_TIN[c.bieuTuong]} />, o = (k: string) => c.duoi.find((x) => x.o === k), lop = o('lop'), nd = o('nd'), han = o('han');
  const cho = d.traiDuoc ? c.dau.findIndex((x) => x.mui) : -1, mui = <Ic d={IC_XUONG} className="ic tbc-xuong" />;
  return (
    <>
      {ai ? <span aria-hidden className="tbc-anh"><AnhNguoi id={n.boi} ten={ai} co={28} /><em className={c.mau}>{dau}</em></span>
        : <span aria-hidden className={`tbc-anh tbc-o ${c.mau}`}>{dau}</span>}
      <span className="tbc-cau">{c.dau.map((x, i) => (x.dam ? <b key={i} className={x.chu.length > 32 ? 'tbc-dai' : undefined}>{x.chu}{i === cho && <> {mui}</>}</b> : <span key={i}>{x.chu}{i === cho && <> {mui}</>}</span>))}{d.traiDuoc && cho < 0 && <> {mui}</>}</span>
      {lop && <span className="tbc-lop">{lop.chu}</span>}
      {nd && <span className={`tbc-nd${lop ? '' : ' dau'}`}>{nd.chu}</span>}
      {han && <span className={`tbc-han ${han.mau ?? ''}`}>{han.chu}</span>}
      {c.loiNhan && <span className="tbc-loi">{c.trich ? `“${dich(c.loiNhan)}”` : dich(c.loiNhan)}</span>}
    </>
  );
}

type TabChuong = 'tat-ca' | 'theo-doi' | 'danh-dau';
/** `con` = còn tin cũ hơn; `chuaDoc`, `theoDoi` = id mọi tin chưa đọc của tab / của Đang theo dõi, kể cả chưa tải. */
type TrangTin = { ds: TinHien[]; con: boolean };
type TrangDau = TrangTin & { chuaDoc: number[]; theoDoi: number[] };

export function HopChuong({ onDong }: { onDong: () => void }) {
  const { session } = useSession();
  const nav = session?.nav;
  const navigate = useNavigate();
  const toast = useToast();
  const { homNay, gioNay } = useNgayNghiepVu();
  const tatCa = useApi<TrangDau>('/notifications/trang');
  const [tab, setTab] = useState<TabChuong>('tat-ca');
  const rieng = useApi<TrangDau>(tab === 'tat-ca' ? null : `/notifications/trang?tab=${tab}`);
  const tb = tab === 'tat-ca' ? tatCa : rieng;
  /* Vừa đổi trong hộp (id → có / không): đã xem và đánh dấu. Đóng hộp thì bỏ bản đã nhớ, mở lại là tải mới. */
  const [docDoi, setDocDoi] = useState<Record<number, boolean>>({});
  const [ddDoi, setDdDoi] = useState<Record<number, boolean>>({});
  const daDoi = useRef(false);
  useEffect(() => () => { if (daDoi.current) invalidate('/notifications'); }, []);
  const coDd = (n: TinHien) => ddDoi[n.id] ?? !!n.danh_dau;
  const [xemTatCa, setXemTatCa] = useState(false);
  /* Đổi màn trong hộp gỡ nút vừa bấm → đưa focus sang nút tương ứng của màn mới (Esc / Tab vẫn trong hộp). Lần gắn đầu không đụng focus. */
  const nutLai = useRef<HTMLButtonElement>(null), nutTatCa = useRef<HTMLButtonElement>(null), daDoiMan = useRef(false);
  useEffect(() => { if (daDoiMan.current) (xemTatCa ? nutLai : nutTatCa).current?.focus(); }, [xemTatCa]);
  const doiMan = (v: boolean) => { daDoiMan.current = true; setXemTatCa(v); };

  /* OV-11f (CA1-2, Q9): Góc nhìn khác vai gốc → máy chủ chỉ trả và đếm tin vai đang chọn mở được. */
  /* Tin đã xem thêm của từng tab, nối sau trang đầu; đóng hộp thì bỏ. */
  const [daNap, setDaNap] = useState<Partial<Record<TabChuong, TrangTin>>>({});
  const trang = useMemo(() => (tb.data ? ghepTrangTin<TinHien>(tb.data, daNap[tab]) : null), [tb.data, daNap, tab]);
  const conDanhDau = (id: number) => tab !== 'danh-dau' || (ddDoi[id] ?? true);
  const dong = useMemo(() => dongTinChuong((trang?.ds ?? []).filter((n) => conDanhDau(n.id))
    .map((n) => (n.id in docDoi ? { ...n, read_at: docDoi[n.id] ? n.read_at ?? n.created_at : null } : n))), [trang, docDoi, ddDoi]);   // eslint-disable-line react-hooks/exhaustive-deps -- conDanhDau chỉ đọc tab (đổi thì trang đổi) và ddDoi
  const chuaDoc = (tb.data?.chuaDoc ?? []).filter((id) => !docDoi[id] && conDanhDau(id));
  const soTheoDoi = (tatCa.data?.theoDoi ?? []).filter((id) => !docDoi[id]).length;
  const [taiThem, setTaiThem] = useState<'dang' | 'loi' | null>(null);
  const danhSach = useRef<HTMLDivElement>(null);
  /* Hết tin thì nút vừa bấm biến mất → focus sang tin mới hiện đầu tiên, sau khi danh sách đã vẽ. */
  const tinVuaHien = useRef<number | null>(null);
  useEffect(() => {
    if (tinVuaHien.current !== null) danhSach.current?.querySelector<HTMLElement>(`[data-tin="${tinVuaHien.current}"] .tbc-mo`)?.focus({ preventScroll: true });
    tinVuaHien.current = null;
  }, [trang]);
  const napThem = async () => {
    if (!trang?.con || taiThem === 'dang') return;
    setTaiThem('dang');
    try {
      const r = await api.get<TrangTin>(`/notifications/trang?${new URLSearchParams({ ...(tab === 'tat-ca' ? {} : { tab }), truoc: mocTin(trang.ds[trang.ds.length - 1]) })}`);
      if (!r.con) tinVuaHien.current = r.ds[0]?.id ?? null;
      setDaNap((x) => ({ ...x, [tab]: { ds: [...trang.ds, ...r.ds], con: r.con } }));
      setTaiThem(null);
    } catch { setTaiThem('loi'); }
  };

  const veTab = () => document.querySelector<HTMLElement>('.tbc-hop [role=tab][aria-selected=true]')?.focus();
  /** Ghi đã xem / bỏ đọc theo lô; lô nào lưu xong thì đổi trên màn ngay lô đó. */
  const ghiDoc = async (duong: '/notifications/doc-nhieu' | '/notifications/bo-doc', ids: number[]) => {
    for (let i = 0; i < ids.length; i += LO_TIN) {
      const lo = ids.slice(i, i + LO_TIN);
      await api.post(duong, { ids: lo });
      daDoi.current = true;
      setDocDoi((x) => ({ ...x, ...Object.fromEntries(lo.map((id) => [id, duong === '/notifications/doc-nhieu'])) }));
    }
  };
  const daXem = async (ids: number[]) => {
    try { await ghiDoc('/notifications/doc-nhieu', ids); } catch (e: any) { toast.push('error', e?.message || t('Chưa đánh dấu đã đọc được — thử lại.')); }
  };
  const moTin = async (n: TinHien) => {
    if (!moDuocThongBao(n, nav ?? {})) { toast.push('error', t('Mở ở vai gốc (đổi Góc nhìn trong menu tài khoản).')); return; }
    if (!n.read_at) try { await ghiDoc('/notifications/doc-nhieu', [n.id]); } catch { /* đọc chưa ghi được: vẫn mở đúng chỗ — lần sau tin còn chấm */ }
    const den = duongThongBao(n);
    if (den) navigate(den);
    onDong();
  };
  /* GD-19, N638: "Đã xem hết" = mọi tin chưa đọc của tab, kể cả tin chưa tải ra (tin đến sau lúc mở hộp thì không) → Hoàn tác 10 giây bỏ đọc đúng các tin đó. */
  const docHet = async () => {
    const ids = chuaDoc;
    try {
      await ghiDoc('/notifications/doc-nhieu', ids);
      veTab();   // nút vừa bấm biến mất → focus không rơi ra ngoài hộp
      toast.hoanTac(t('Đã xem hết {n} tin', { n: ids.length }), () => {
        ghiDoc('/notifications/bo-doc', ids).then(() => invalidate('/notifications'), (e: any) => toast.push('error', e?.message || t('Chưa hoàn tác được — thử lại.')));
      }, { key: 'chuong-xem-het' });
    } catch (e: any) { toast.push('error', e?.message || t('Chưa đánh dấu đã đọc được — thử lại.')); }
  };
  /* N235: đánh dấu / bỏ — lưu một câu, đổi tại chỗ (Tất cả + Đã đánh dấu đọc chung `ddDoi`). */
  const danhDau = async (n: TinHien) => {
    const co = !coDd(n);
    try {
      await api.post(`/notifications/${n.id}/danh-dau`, { co });
      daDoi.current = true;
      setDdDoi((d) => ({ ...d, [n.id]: co }));
      if (tab !== 'danh-dau') { setDaNap((x) => ({ ...x, 'danh-dau': undefined })); invalidate('/notifications/trang?tab=danh-dau'); }   // bản tab đã xem (≤ 10 s) không dùng lại — mở tab thì tải mới
      else if (!co) veTab();   // tin rời tab → focus không rơi ra ngoài hộp
    } catch (e: any) { toast.push('error', e?.message || t('Không lưu được đánh dấu — thử lại.')); }
  };
  /** Tin đang trải từng HV. */
  const [trai, setTrai] = useState<number | null>(null);

  /* Rê vào dòng: họ tên đủ, đủ HV + "24/12/26 09:32". Đặt ở cả dòng vì lúc rê, ô giờ nhường chỗ cho ✓ và đánh dấu. */
  const motDong = (d: DongTin) => {
    const { n } = d, c = cauDong(d, homNay, gioNay), nhanSr = chuCau(d, homNay, gioNay), gio = gioDong(n.created_at, homNay);
    const mo = trai === n.id, chuaDoc = !n.read_at, co = coDd(n), nhanDd = co ? t('Bỏ đánh dấu') : t('Đánh dấu');
    const bam = () => {
      if (!d.traiDuoc) { void moTin(n); return; }
      setTrai(mo ? null : n.id);
      if (!mo && chuaDoc) void daXem([n.id]);
    };
    /* ✓ biến mất sau khi bấm → focus về dòng, không rơi ra ngoài hộp. */
    const tick = (e: MouseEvent<HTMLButtonElement>) => { e.currentTarget.closest('li')?.querySelector<HTMLElement>('.tbc-mo')?.focus(); void daXem([n.id]); };
    return (
      <li key={n.id} title={`${nhanSr}\n${thoiGianThongBao(n.created_at, '', false)}`} className={`tbc-dong${n.cua_ban ? ' cua' : ''}${chuaDoc ? ' moi' : ''}${mo ? ' trai' : ''}`} data-tin={n.id}>
        {!d.traiDuoc && !duongThongBao(n) ? <div className="tbc-mo" tabIndex={-1}>{chuaDoc && <span className="sr-only">{t('Chưa đọc: ')}</span>}<ThanTin d={d} c={c} /></div>   /* N405 ⑩: tin không có trang thì không bấm được */
          : <button type="button" className="tbc-mo" aria-expanded={d.traiDuoc ? mo : undefined} aria-label={`${chuaDoc ? t('Chưa đọc: ') : ''}${nhanSr}, ${gio}`} onClick={bam}><ThanTin d={d} c={c} /></button>}
        <span aria-hidden className="tbc-p"><time>{gio}</time>{co ? <Ic d={IC_DD} className="ic tbc-co" /> : chuaDoc && <i className="cham" />}</span>
        <span className="tbc-nut">
          {chuaDoc && <button type="button" className="tbc-vuong" aria-label={t('Đã xem: {x}', { x: nhanSr })} title={t('Đã xem')} onClick={tick}><Ic d={IC_CHECK} /></button>}
          <button type="button" className="tbc-vuong tbc-dd" aria-pressed={co} title={nhanDd} aria-label={`${nhanDd}: ${nhanSr}`} onClick={() => { void danhDau(n); }}><Ic d={IC_DD} /></button>
        </span>
        {mo && (
          <ul className="tbc-ct">
            {hangTrai(d, homNay).map((h) => {
              const than = <><b>{h.ten}</b><span>{h.chu}</span></>;
              return <li key={h.khoa}>{duongThongBao(h.n) ? <button type="button" className="tbc-ct-mo" onClick={() => { void moTin(h.n); }}>{than}</button> : <div className="tbc-ct-mo">{than}</div>}</li>;
            })}
          </ul>
        )}
      </li>
    );
  };

  const hien = xemTatCa ? dong : dong.slice(0, SO_TIN_GON);
  const coThem = !!trang?.con || dong.length > hien.length;
  /* Lần bấm đầu mở hộp cao hết màn; tin đã tải sẵn (vừa thu hộp lại) thì hiện luôn, không gọi máy chủ. */
  const xemThem = () => { if (!xemTatCa) doiMan(true); if (dong.length === hien.length) void napThem(); };
  const nutThem = (
    <div className="tbc-chan">
      <span role={taiThem === 'loi' ? 'alert' : undefined}>{taiThem === 'loi' ? t('Chưa tải được thông báo') : ''}</span>
      <button type="button" className="tbc-nut-chu" aria-disabled={taiThem === 'dang'} onClick={xemThem} ref={xemTatCa ? undefined : nutTatCa}>{taiThem === 'loi' ? t('Thử lại') : <>{t('Xem thêm')} <Ic d={IC_XUONG} /></>}</button>
    </div>
  );
  const trong = (d: string, dam: string, chu: string, nut?: JSX.Element) => <div className="tbc-rong" role={nut ? 'alert' : undefined}><Ic d={d} /><b>{dam}</b><p>{chu}</p>{nut}</div>;

  return (
    <div role="dialog" aria-label={xemTatCa ? t('Tất cả thông báo') : t('Thông báo')} className={`tbc-hop${xemTatCa ? ' tat-ca' : ''}`}>
      <div className="tbc-dau">
        {xemTatCa && <button type="button" className="tbc-vuong" onClick={() => doiMan(false)} ref={nutLai} aria-label={t('Về thông báo mới')} title={t('Về thông báo mới')}><Ic d={IC_LUI} /></button>}
        <h2>{t('Thông báo')}</h2>
        {chuaDoc.length > 0 && <button type="button" className="tbc-nut-chu" onClick={() => { void docHet(); }}>{t('Đã xem hết')}</button>}
        <button type="button" className="tbc-vuong" aria-label={t('Đóng')} title={t('Đóng')} onClick={onDong}><Ic d={IC_DONG} /></button>
      </div>
      <HangTab<TabChuong> ariaLabel={t('Loại thông báo')} className="tbc-tabs" value={tab} onChange={(k) => { setTab(k); setTrai(null); setTaiThem(null); }}
        tabs={[{ key: 'tat-ca', label: t('Tất cả') }, { key: 'theo-doi', label: t('Đang theo dõi'), so: soTheoDoi }, { key: 'danh-dau', label: t('Đã đánh dấu') }]} />
      {tb.error ? trong(IC_TIN.tam_giac, t('Chưa tải được thông báo'), t('Kiểm tra mạng rồi thử lại.'), <button type="button" className="btn" onClick={tb.reload}>{t('Thử lại')}</button>)
        : !tb.data ? <div className="tbc-tai" role="status" aria-label={t('Đang tải')}>{[0, 1, 2, 3].map((i) => <div key={i}><i /><span><s /><s /></span></div>)}</div>
        : !dong.length && !coThem ? (tab === 'danh-dau' ? trong(IC_DD, t('Chưa đánh dấu tin nào'), t('Rê vào một tin rồi bấm Đánh dấu để giữ lại ở đây.'))
          : trong(IC_CHUONG, t('Chưa có thông báo'), t('Việc mới và người nhắc bạn sẽ hiện ở đây.')))
        : (
          <div className="tbc-ds tbc-luoi" ref={danhSach}>
            {THU_TU_NGAY.map((k) => {
              const ds = hien.filter((d) => nhomNgayTin(d.n.created_at, homNay) === k);
              return ds.length > 0 && <section key={k} aria-label={NHAN_NHOM_NGAY[k]}><h3 className="tbc-nhom">{NHAN_NHOM_NGAY[k]}</h3><ul>{ds.map(motDong)}</ul></section>;
            })}
            {xemTatCa && coThem && nutThem}
          </div>
        )}
      {!xemTatCa && coThem && nutThem}
      <GoiYDay />
    </div>
  );
}

/** S5 PR 2 (mockup ①): dòng gợi ý bật thông báo đẩy ở đáy hộp chuông — chỉ khi máy này chưa bật, chưa chặn, chưa ẩn. iPhone chưa thêm vào Màn hình chính → "Bật" mở Hồ sơ (có hướng dẫn). */
function GoiYDay() {
  const { session } = useSession();
  const navigate = useNavigate();
  const toast = useToast();
  const uid = session?.authenticated ? session.user?.id : undefined;
  const tt = useDayTin(uid);
  const [an, setAn] = useState(daAnGoiY);
  if (an || !uid || (tt !== 'chua' && tt !== 'ios' && tt !== 'loi' && tt !== 'dang')) return null;
  const bat = () => {
    if (tt === 'ios') { navigate('/ho-so-ca-nhan'); return; }
    void batDay(uid).then((v) => {
      if (v === 'bat') toast.push('ok', t('Đã bật thông báo trên máy này'));
      else if (v === 'chan' || v === 'loi') toast.push('error', v === 'chan' ? t('Trình duyệt đang chặn thông báo của PISA.') : t('Chưa bật được. Thử lại.'));
    });
  };
  return (
    <div className="chv-day">
      <Ic d={IC_CHUONG} />
      <span>{t('Nhận thông báo cả khi không mở PISA')}</span>
      <button type="button" className="tbc-nut-chu" disabled={tt === 'dang'} onClick={bat}>{t('Bật')}</button>
      <button type="button" className="tbc-vuong" aria-label={t('Ẩn gợi ý')} title={t('Ẩn gợi ý')} onClick={() => { anGoiY(); setAn(true); }}><Ic d={IC_DONG} /></button>
    </div>
  );
}
