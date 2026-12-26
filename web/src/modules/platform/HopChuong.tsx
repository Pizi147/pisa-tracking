/**
 * THÔNG BÁO (N397, mockup `thiet-ke/v64/chuong.html`; PR-TB3 B2 · N235): hộp dưới nút chuông = CHỈ tin liên quan tới mình, một danh sách theo giờ.
 *  · Một dòng = `gopTin` + `cauDong`: tin của bạn có ảnh người làm và việc đậm; tin để biết là một câu có số, cùng loại cùng ngày gộp một dòng.
 *  · Bấm tin = mở đúng chỗ, đã xem, đóng hộp. Bấm dòng gộp = trải từng HV tại chỗ, đã xem cả dòng. ✓ và đánh dấu hiện khi rê hoặc đi tới bằng phím.
 *  · Gọn: 6 dòng mới nhất + "+n tin cũ" · "Xem tất cả" cùng hộp, cao hết màn. Mọi số đếm dòng sau khi gộp.
 *  · `/notifications` tải khi hộp MỞ; đã xem / đánh dấu đổi tại chỗ (`docDoi`, `ddDoi`), không tải lại danh sách.
 *  · N235: 3 tab Tất cả · Đang theo dõi (số đếm từ bản Tất cả, không request thêm) · Đã đánh dấu (tải khi chọn, từng tin, không gộp).
 */
import { Fragment, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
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
  NHAN_NHOM_NGAY, cauDong, duongThongBao, gioDong, gopTin, hangTrai, lopGon, moDuocThongBao, nhomNgayTin, thoiGianThongBao,
  type BieuTuongTin, type CauTin, type DongTin, type DongViecChuong, type NhomNgayTin, type TinHien } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';

/** Phần `/my-work` Header đọc (bản của badge ở App — panel hướng dẫn đếm việc). */
export type ViecChuong = { dong?: DongViecChuong[]; chiNhanh?: { id: number; code: string }[] };
/** Hộp gọn: bấy nhiêu dòng. */
const SO_DONG_GON = 6;
/** Máy chủ nhận tối đa bấy nhiêu tin mỗi lần đánh dấu đã xem / bỏ đọc. */
const LO_TIN = 200;
const THU_TU_NGAY: NhomNgayTin[] = ['hom-nay', 'hom-qua', 'tuan-nay', 'truoc'];

/* Nét 16 × 16. */
const Ic = ({ d, className = 'ic' }: { d: string; className?: string }) => (
  <svg aria-hidden className={className} width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);
const IC_CHECK = 'M3.5 8.5 6.5 11.5 12.5 4.5';
const IC_XUONG = 'M4 6.2 8 10l4-3.8';
const IC_LUI = 'M9.5 3.5 5 8l4.5 4.5';
const IC_PHAI = 'm6 3.5 4.5 4.5L6 12.5';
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

/** Chữ của một dòng cho trình đọc màn hình. */
export const chuCau = (c: CauTin) => [c.dau.map((x) => x.chu).join(''), c.viec, ...c.duoi.map((x) => x.chu), c.loiNhan && dich(c.loiNhan)].filter(Boolean).join(' · ');

/** Dấu "·" và "—" đi theo mẩu trước; tên việc chỉ xuống dòng ở dấu này (`.tbc-viec > span`). */
const TungMau = ({ chu }: { chu: string }) => <>{chu.split(/(?<= [·—]) /).map((x, i) => <Fragment key={i}>{i > 0 && ' '}<span>{x.replace(/ ([·—])$/, '\u00a0$1')}</span></Fragment>)}</>;

/** Ruột một dòng, tối đa hai hàng (N496 ⑮): việc · HV đậm, dưới là câu · lớp · hạn · lời nhắn; không có việc thì câu đứng trên. Dài thì cắt, đủ chữ ở `title` của dòng.
 *  Ảnh người làm + dấu (máy gửi: ô tròn có dấu; để biết: biểu tượng nhỏ). Tin góc màn dùng chung; `gon` = câu + mã lớp, và việc. */
export function ThanTin({ d, c, gon = false }: { d: DongTin; c: CauTin; gon?: boolean }) {
  const n = d.ds[0], dau = <Ic d={IC_TIN[c.bieuTuong]} />, lop = gon ? lopGon(d, c) : null, mui = d.traiDuoc && !gon && <Ic d={IC_XUONG} className="ic tbc-xuong" />;
  const cau = c.dau.map((x, i) => (x.dam ? <b key={i} className={d.loai === 'sos' ? 'sos' : undefined}>{x.chu}</b> : x.chu));
  const phu: CauTin['duoi'] = gon ? (lop ? [{ chu: lop }] : []) : [...c.duoi.filter((x) => !x.han), ...(c.loiNhan ? [{ chu: dich(c.loiNhan) }] : [])];
  const han = gon ? undefined : c.duoi.find((x) => x.han);   // hạn đứng cuối hàng dưới, không bị cắt
  const noi = phu.map((x, i) => <Fragment key={i}>{(i > 0 || !!c.viec) && ' · '}<span className={x.mau}>{x.chu}</span></Fragment>);
  const cat = c.viec ? c.viec.lastIndexOf(' · ') : -1;   // mẩu cuối là HV hoặc lớp: tên việc dài thì cắt ở giữa, mẩu này còn đủ
  return (
    <>
      {!d.cuaBan ? <span aria-hidden className={`tbc-ico ${c.mau}`}>{dau}</span>
        : n.ten_boi ? <span aria-hidden className="tbc-anh"><AnhNguoi id={n.boi} ten={n.ten_boi} co={28} /><em className={c.mau}>{dau}</em></span>
        : <span aria-hidden className={`tbc-anh tbc-o ${c.mau}`}>{dau}</span>}
      <span className="tbc-than">
        {c.viec ? <span className="tbc-viec"><span>{cat < 0 ? c.viec : c.viec.slice(0, cat)}</span>{cat >= 0 && <span>{c.viec.slice(cat)}</span>}{mui}</span>
          : <span className={`tbc-viec tbc-cau${phu.length || han ? '' : ' hai'}`}><span>{cau}</span>{mui}</span>}
        {(c.viec || phu.length > 0 || han) && <span className="tbc-phu"><span>{c.viec && cau}{noi}</span>{han && <span>{' · '}<span className={han.mau}>{han.chu}</span></span>}</span>}
      </span>
    </>
  );
}

type TabChuong = 'tat-ca' | 'theo-doi' | 'danh-dau';

export function HopChuong({ onDong }: { onDong: () => void }) {
  const { session } = useSession();
  const nav = session?.nav;
  const navigate = useNavigate();
  const toast = useToast();
  const { homNay, gioNay } = useNgayNghiepVu();
  /* ponytail: máy chủ trả tối đa 200 tin. Quá 200 tin chưa đọc thì số ở nút chuông (đếm đủ) lớn hơn số dòng ở đây; tải thêm trang nếu có người than. */
  const tatCa = useApi<any[]>('/notifications');
  const [tab, setTab] = useState<TabChuong>('tat-ca');
  const rieng = useApi<any[]>(tab === 'tat-ca' ? null : `/notifications?tab=${tab}`);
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

  /* OV-11f (CA1-2, Q9): Góc nhìn khác vai gốc → chỉ tin vai đang chọn mở được; không đánh dấu đọc tin không mở được. */
  const gn = session?.gocNhin;
  const gocKhac = !!gn?.dangChon && gn.dangChon !== gn.vaiGoc;
  const loc = (xs: any[] | null | undefined): TinHien[] => (xs ?? []).filter((n) => !gocKhac || moDuocThongBao(n, nav ?? {}))
    .map((n) => (n.id in docDoi ? { ...n, read_at: docDoi[n.id] ? n.read_at ?? n.created_at : null } : n));
  const dsTatCa = useMemo(() => loc(tatCa.data), [tatCa.data, gocKhac, nav, docDoi]);   // eslint-disable-line react-hooks/exhaustive-deps -- loc chỉ đọc gocKhac / nav / docDoi
  const dong = useMemo(() => gopTin(tab === 'tat-ca' ? dsTatCa : loc(rieng.data).filter((n) => tab !== 'danh-dau' || (ddDoi[n.id] ?? true)), tab !== 'danh-dau'),
    [tab, dsTatCa, rieng.data, ddDoi, gocKhac, nav]);   // eslint-disable-line react-hooks/exhaustive-deps -- như trên (docDoi đổi thì dsTatCa đổi)
  const coChuaDoc = dong.some((d) => d.chuaDoc);
  const soTheoDoi = useMemo(() => gopTin(dsTatCa.filter((n) => n.theo_doi), true).filter((d) => d.chuaDoc).length, [dsTatCa]);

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
  const chuaXem = (d: DongTin) => d.ds.filter((n) => !n.read_at).map((n) => n.id);
  const daXem = async (ids: number[]) => {
    try { await ghiDoc('/notifications/doc-nhieu', ids); } catch (e: any) { toast.push('error', e?.message || t('Chưa đánh dấu đã đọc được — thử lại.')); }
  };
  const moTin = async (n: TinHien, ids: number[] = [n.id]) => {
    if (!moDuocThongBao(n, nav ?? {})) { toast.push('error', t('Mở ở vai gốc (đổi Góc nhìn trong menu tài khoản).')); return; }
    try { await ghiDoc('/notifications/doc-nhieu', ids); } catch { /* đọc chưa ghi được: vẫn mở đúng chỗ — lần sau tin còn chấm */ }
    const den = duongThongBao(n);
    if (den) navigate(den);
    onDong();
  };
  /* GD-19: "Đã xem hết" = ĐÚNG các tin đang thấy → Hoàn tác 10 giây bỏ đọc đúng các tin đó. Số trong câu = số dòng. */
  const docHet = async () => {
    const chua = dong.filter((d) => d.chuaDoc), ids = chua.flatMap(chuaXem);
    try {
      await ghiDoc('/notifications/doc-nhieu', ids);
      veTab();   // nút vừa bấm biến mất → focus không rơi ra ngoài hộp
      toast.hoanTac(t('Đã xem hết {n} tin', { n: chua.length }), () => {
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
      if (tab !== 'danh-dau') invalidate('/notifications?tab=danh-dau');   // bản tab đã xem (≤ 10 s) không dùng lại — mở tab thì tải mới
      else if (!co) veTab();   // tin rời tab → focus không rơi ra ngoài hộp
    } catch (e: any) { toast.push('error', e?.message || t('Không lưu được đánh dấu — thử lại.')); }
  };
  /** Dòng đang trải; `moi` = các tin chưa xem lúc mở (HV vừa mới tới chữ đậm). */
  const [trai, setTrai] = useState<{ khoa: string; moi: Set<number> } | null>(null);

  const nutDd = (n: TinHien, nhanSr: string) => {
    const co = coDd(n);
    return (
      <button type="button" className="tbc-vuong tbc-dd" aria-pressed={co} title={co ? t('Bỏ đánh dấu') : t('Đánh dấu')}
        aria-label={`${co ? t('Bỏ đánh dấu') : t('Đánh dấu')}: ${nhanSr}`} onClick={() => { void danhDau(n); }}><Ic d={IC_DD} /></button>
    );
  };
  /* Rê vào dòng: đủ chữ của tin (dòng cắt ở hai hàng) + "24/12/26 09:32". Đặt ở cả dòng vì lúc rê, ô giờ nhường chỗ cho ✓ và đánh dấu. */
  const ngayGio = (iso: string) => thoiGianThongBao(iso, '', false);
  const motDong = (d: DongTin) => {
    const n = d.ds[0], c = cauDong(d, homNay, gioNay, tab === 'theo-doi'), nhanSr = chuCau(c), gio = gioDong(d.luc, homNay);
    const mo = trai?.khoa === d.khoa, mot = d.ds.length === 1;
    const bam = () => {
      if (!d.traiDuoc) { void moTin(n, chuaXem(d)); return; }
      const ids = chuaXem(d);
      setTrai(mo ? null : { khoa: d.khoa, moi: new Set(ids) });
      if (!mo && ids.length) void daXem(ids);
    };
    /* ✓ biến mất sau khi bấm → focus về dòng, không rơi ra ngoài hộp. */
    const tick = (e: MouseEvent<HTMLButtonElement>) => { e.currentTarget.closest('li')?.querySelector<HTMLElement>('.tbc-mo')?.focus(); void daXem(chuaXem(d)); };
    return (
      <li key={d.khoa} title={`${nhanSr}\n${ngayGio(d.luc)}`} className={`tbc-dong${d.cuaBan ? '' : ' biet'}${d.chuaDoc ? '' : ' doc'}${mo ? ' trai' : ''}`}>
        {!d.traiDuoc && !duongThongBao(n) ? <div className="tbc-mo" tabIndex={-1}>{d.chuaDoc && <span className="sr-only">{t('Chưa đọc: ')}</span>}<ThanTin d={d} c={c} /></div>   /* N405 ⑩: tin không có trang thì không bấm được */
          : <button type="button" className="tbc-mo" aria-expanded={d.traiDuoc ? mo : undefined} aria-label={`${d.chuaDoc ? t('Chưa đọc: ') : ''}${nhanSr}, ${gio}`} onClick={bam}><ThanTin d={d} c={c} /></button>}
        <span aria-hidden className="tbc-p"><time>{gio}</time>{mot && coDd(n) ? <Ic d={IC_DD} className="ic tbc-co" /> : d.chuaDoc && <i className="cham" />}</span>
        <span className="tbc-nut">
          {d.chuaDoc && <button type="button" className="tbc-vuong" aria-label={t('Đã xem: {x}', { x: nhanSr })} title={t('Đã xem')} onClick={tick}><Ic d={IC_CHECK} /></button>}
          {mot && nutDd(n, nhanSr)}
        </span>
        {mo && (
          <ul className="tbc-ct">
            {hangTrai(d, homNay).map((h) => {
              const than = <><b className="ten-hv">{h.ten}</b><span><TungMau chu={h.chu} /></span></>;
              const dd = !mot && h.dau, sr = [h.ten, h.chu].filter(Boolean).join(' · '), g = gioDong(h.luc, homNay);
              return (
                <li key={h.khoa} title={ngayGio(h.luc)} className={`${trai.moi.has(h.n.id) ? 'moi' : ''}${dd ? ' co-dd' : ''}`}>
                  {duongThongBao(h.n) ? <button type="button" className="tbc-ct-mo" aria-label={`${sr}, ${g}`} onClick={() => { void moTin(h.n, h.n.read_at ? [] : [h.n.id]); }}>{than}</button> : <div className="tbc-ct-mo">{than}</div>}
                  <span aria-hidden className="tbc-g">{dd && coDd(h.n) && <Ic d={IC_DD} className="ic tbc-co" />}<time>{g}</time></span>
                  {dd && nutDd(h.n, sr)}
                </li>
              );
            })}
          </ul>
        )}
      </li>
    );
  };

  /* Hộp gọn chỉ cắt 6 dòng ở Tất cả; tab Đang theo dõi / Đã đánh dấu hiện đủ. */
  const hien = xemTatCa || tab !== 'tat-ca' ? dong : dong.slice(0, SO_DONG_GON);
  const conLai = dong.length - hien.length;
  const trong = (d: string, dam: string, chu: string, nut?: JSX.Element) => <div className="tbc-rong" role={nut ? 'alert' : undefined}><Ic d={d} /><b>{dam}</b><p>{chu}</p>{nut}</div>;

  return (
    <div role="dialog" aria-label={xemTatCa ? t('Tất cả thông báo') : t('Thông báo')} className={`tbc-hop${xemTatCa ? ' tat-ca' : ''}`}>
      <div className="tbc-dau">
        {xemTatCa && <button type="button" className="tbc-vuong" onClick={() => doiMan(false)} ref={nutLai} aria-label={t('Về thông báo mới')} title={t('Về thông báo mới')}><Ic d={IC_LUI} /></button>}
        <h2>{t('Thông báo')}</h2>
        {coChuaDoc && <button type="button" className="tbc-nut-chu" onClick={() => { void docHet(); }}>{t('Đã xem hết')}</button>}
        <button type="button" className="tbc-vuong" aria-label={t('Đóng')} title={t('Đóng')} onClick={onDong}><Ic d={IC_DONG} /></button>
      </div>
      <HangTab<TabChuong> ariaLabel={t('Loại thông báo')} className="tbc-tabs" value={tab} onChange={(k) => { setTab(k); setTrai(null); }}
        tabs={[{ key: 'tat-ca', label: t('Tất cả') }, { key: 'theo-doi', label: t('Đang theo dõi'), so: soTheoDoi }, { key: 'danh-dau', label: t('Đã đánh dấu') }]} />
      {tb.error ? trong(IC_TIN.tam_giac, t('Chưa tải được thông báo'), t('Kiểm tra mạng rồi thử lại.'), <button type="button" className="btn" onClick={tb.reload}>{t('Thử lại')}</button>)
        : !tb.data ? <div className="tbc-tai" role="status" aria-label={t('Đang tải')}>{[0, 1, 2, 3].map((i) => <div key={i}><i /><span><s /><s /></span></div>)}</div>
        : !dong.length ? (tab === 'danh-dau' ? trong(IC_DD, t('Chưa đánh dấu tin nào'), t('Rê vào một tin rồi bấm Đánh dấu để giữ lại ở đây.'))
          : trong(IC_CHUONG, t('Chưa có thông báo'), t('Việc mới và người nhắc bạn sẽ hiện ở đây.')))
        : (
          <div className="tbc-ds">
            {THU_TU_NGAY.map((k) => {
              const ds = hien.filter((d) => nhomNgayTin(d.luc, homNay) === k);
              return ds.length > 0 && <section key={k} data-k={k} aria-label={NHAN_NHOM_NGAY[k]}><h3 className="tbc-nhom">{NHAN_NHOM_NGAY[k]}</h3><ul>{ds.map(motDong)}</ul></section>;
            })}
          </div>
        )}
      {!xemTatCa && tab === 'tat-ca' && tb.data && dong.length > 0 && (
        <div className="tbc-chan">
          <span>{conLai > 0 ? t('+{n} tin cũ', { n: conLai }) : ''}</span>
          <button type="button" className="tbc-nut-chu" onClick={() => doiMan(true)} ref={nutTatCa}>{t('Xem tất cả')} <Ic d={IC_PHAI} /></button>
        </div>
      )}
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
