import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useSession } from '../../lib/session.tsx';
import { api, invalidate } from '../../lib/api.ts';
import { MO_CHUONG } from '../../lib/hdNgCanh.ts';
import { DauViecCongViec } from '../../ui/KhungPanel.tsx';
import { NUT_DONG } from '../../ui/khungPanelChung.ts';
import { MuiChev } from '../../ui/HangNhom.tsx';
import { HangTab } from '../../ui/HangTab.tsx';
import { useBamNgoai } from '../../ui/useBamNgoai.ts';
import { useToast } from '../../ui/Toast.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { PanelViec } from '../congViec/PanelViec.tsx';
import { duongDoiTrang, lamTaiCho } from '../congViec/lamTaiCho.ts';
import { IC_DONG, ThanTin, chuCau } from './HopChuong.tsx';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { CHU_VIEC, MUC_NHAC_VIEC, cauDong, chiaNhacViec, demNhacViec, dongNhac, gomNhacViec, gopTin, duongThongBao, laBiTraLai, laGanHan, laKhan, moDuocThongBao, mucTienDo, ngayNgan,
  type DemYeuCau, type DongTin, type MucNhacViec, type TinHien } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import { BadgeMo, BadgeTabSo } from '../../ui/Nhan.tsx';
import { lopMuc } from '../../ui/TyLe.tsx';

/*
 * NHẮC VIỆC (PR-TB3 B1 — N209 4.1 / 4.2; bố cục N327, mockup `thiet-ke/v51/nhac-viec-han.html`): nút tròn góc dưới phải (N268 ④) → hộp 3 tab: Quan trọng (ba mục Hôm nay ·
 * Muộn · Sắp tới 7 ngày) · Hôm nay · Muộn; trong mục gom theo loại việc, mỗi lớp một dòng. Bấm dòng = panel việc tại chỗ (hộp vẫn mở); pop-up tin chuông mới trên nút. Dữ liệu: bản `/my-work` App đã tải cho badge (kèm `tinMoi`) + `/yeu-cau/dem` — 0 request thêm.
 */
export type TinMoi = { n: number; /** N235: dòng chưa đọc, đến sau lần mở chuông */ moi: number; /** N397: tin của bạn chưa đọc, mới nhất */ ds: TinHien[]; /** tin của bạn chưa đọc ngoài `ds` */ them?: number };
type Dong = WorkItem & { mine: boolean; urgency: string };
type Tab = 'qt' | 'nay' | 'muon';
const TEN_TAB: Record<Tab, string> = { qt: t('Quan trọng'), nay: t('Hôm nay'), muon: CHU_VIEC.quaHan };
const TEN_MUC: Record<MucNhacViec, string> = { nay: t('Hôm nay'), muon: CHU_VIEC.quaHan, toi: t('Sắp tới') };
const DUONG_DUYET = '/cong-viec?nhom=duyet';
const GIU_PU_MS = 6000;
/** Tin góc màn: tối đa bấy nhiêu dòng, còn lại "+n tin nữa". */
const SO_DONG_PU = 3;

const Ic = ({ d, vb = 16, className = 'ic' }: { d: string; vb?: number; className?: string }) => (
  <svg aria-hidden className={className} viewBox={`0 0 ${vb} ${vb}`} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);
const IC_NV = 'M7.5 3.5V2.5h5v1M7 9.5l1.8 1.8L13 7.2M7 14h6M6 3.5h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-10a2 2 0 0 1 2-2z';
const IC_KHAN = 'M9.2 1 3 9.2h4L6.3 15 13 6.4H8.8z';
const IC_TRA = 'M6.5 4 2.5 8l4 4M2.5 8h7a4 4 0 0 1 4 4v1';
const IC_CHECK = 'M3.5 8.5 6.5 11.5 12.5 4.5';

const kyNangCua = (it: WorkItem) => [...new Set((it.con?.length ? it.con : [it]).flatMap((x) => x.kyNang ?? []))];

type PropNhom = { ds: readonly Dong[]; loai: string; muc: MucNhacViec; chon: string | null; xong: ReadonlySet<string>; xo: ReadonlySet<string>; onXo: (khoa: string) => void; onMo: (it: Dong) => void; onDi: () => void };
/** Các dòng dưới một tên loại. N578: Báo cáo PH cùng kỳ của nhiều lớp = một dòng "n lớp" (`gomNhacViec`), bấm xổ ra từng lớp tại chỗ. */
export function NhomNhac({ ds, con = false, ...p }: PropNhom & { con?: boolean }) {
  const { loai, muc, chon, xong, xo, onXo, onMo, onDi } = p;
  const dong = ds.map((x) => {
    const lop = x.gopHien ? x.con as readonly Dong[] : null, khoa = `${muc}:${x.key}`, mo = xo.has(khoa);
    return (
      <DongViec key={x.key} it={x} loai={loai} muc={muc} chon={chon === x.key} xong={xong.has(x.key)} onMo={() => onMo(x)} onDi={onDi}
        nhom={lop ? { mo, id: `nv-xo-${khoa}`, onXo: () => onXo(khoa), ds: <NhomNhac {...p} ds={lop} con /> } : undefined} />
    );
  });
  return con ? <>{dong}</> : <ul>{dong}</ul>;
}

/** Một việc: lớp · HV · kỹ năng · hạn. `loai` = tên nhóm (trình đọc màn hình nghe đủ dòng). Mục Hôm nay chỉ hiện giờ (ngày ở đầu mục). */
function DongViec({ it, loai, muc, chon, xong, nhom, onMo, onDi }: { it: Dong; loai: string; muc: MucNhacViec; chon: boolean; xong: boolean; /** Dòng "n lớp": bấm là xổ. */ nhom?: { mo: boolean; id: string; onXo: () => void; ds: ReactNode }; onMo: () => void; onDi: () => void }) {
  const { homNay, gioNay } = useNgayNghiepVu();
  const { lop: ma, chu, ten, viec } = dongNhac(it, xong);
  const bc = it.hvBc, a = bc && (xong ? bc.tong : bc.du);
  const mauTi = bc && chu === t('{a}/{b} HV', { a: a!, b: bc.tong }) ? lopMuc(mucTienDo(a!, bc.tong, muc === 'muon')) : '';   // Đợt 83b: như dòng Công việc
  const kn = kyNangCua(it);
  const khan = laKhan(it), tra = !khan && laBiTraLai(it);
  const mau = muc === 'muon' ? 'text-late' : laGanHan(it, homNay) ? 'text-soon' : 'text-dim';
  const than = (
    <>
      <span className="sr-only">{loai}</span>
      {ma && <span className="l">{ma}</span>}
      <span className="h">
        <span title={ten.length > 1 ? ten.join(', ') : chu} className={mauTi || undefined}>{chu}</span>
        {khan && <span className="nv-nhan khan"><Ic d={IC_KHAN} />{t('Khẩn')}</span>}
        {tra && <span className="nv-nhan tra"><Ic d={IC_TRA} />{t('Bị trả lại')}</span>}
      </span>
      {viec && <span className="nv-viec" title={viec}>{viec}</span>}
      {kn.length > 0 && <span className="cv-kn-nhom">{kn.map((k) => <span key={k} className="cv-kn">{k}</span>)}</span>}
      {nhom && <span className={muc === 'nay' && !it.gio ? 'han' : 'cv-kn-nhom'}><MuiChev noi nho mo={nhom.mo} /></span>}
      {xong ? <span className="han ok">✓ {t('Xong')}</span> : it.due && !(nhom && muc === 'nay' && !it.gio) && (
        <span className={`han ${mau}`}>{muc === 'nay' ? it.gio : <>{ngayNgan(it.due)}{it.gio && <small>{it.gio}</small>}</>}</span>
      )}
    </>
  );
  const lop = `nv-dong${ma ? '' : ' tay'}${chon ? ' chon' : ''}${xong ? ' xong' : ''}`;
  if (nhom) return <li><button type="button" className={lop} aria-expanded={nhom.mo} aria-controls={nhom.mo ? nhom.id : undefined} onClick={nhom.onXo}>{than}</button>{nhom.mo && <ul id={nhom.id} className="nv-con">{nhom.ds}</ul>}</li>;
  /* Làm tại chỗ → panel ngay trên trang; còn lại → trang của việc (cùng luật Công việc — `duongDoiTrang`). */
  if (lamTaiCho(it)) return <li><button type="button" className={lop} aria-current={chon || undefined} onClick={onMo}>{than}</button></li>;
  return <li><Link to={duongDoiTrang(it)} className={lop} onClick={onDi}>{than}</Link></li>;
}

export function NhacViec({ dong, tinMoi, dem }: { dong: readonly WorkItem[] | undefined; tinMoi: TinMoi | undefined; dem: DemYeuCau | null | undefined }) {
  const { session } = useSession();
  const nav = session?.nav;
  const uid = session?.user?.id;
  const [mo, setMo] = useState(false);
  const [tab, setTab] = useState<Tab>('qt');
  const [viec, setViec] = useState<Dong | null>(null);
  /** Việc vừa làm xong trong lần mở hộp: dòng giữ chỗ "✓ Xong" (danh sách mới đã bỏ nó) tới khi đóng hộp. */
  const [xong, setXong] = useState<Map<string, { it: Dong; muc: MucNhacViec }>>(new Map());
  /** Dòng "n lớp" đang xổ (`{mục}:{khoá dòng}`). */
  const [xo, setXo] = useState<ReadonlySet<string>>(new Set());
  const doiXo = (k: string) => setXo((s) => { const m = new Set(s); if (!m.delete(k)) m.add(k); return m; });
  const nut = useRef<HTMLButtonElement>(null);
  const hop = useRef<HTMLDivElement>(null);
  const idTab = useId();

  const { homNay, gioNay } = useNgayNghiepVu();
  const chia = useMemo(() => chiaNhacViec((dong ?? []) as Dong[], homNay, gioNay), [dong, homNay, gioNay]);
  const duyet = { nay: nav?.workApprove ? dem?.homNay ?? 0 : 0, muon: nav?.workApprove ? dem?.quaHan ?? 0 : 0, toi: nav?.workApprove ? dem?.toi ?? 0 : 0 };
  /* Đợt 80a câu 1: nút ghi số việc như menu Công việc; thẻ chờ duyệt đứng ở số riêng, như tab Chờ duyệt. */
  const tong = chia.n, choDuyet = nav?.workApprove ? dem?.cho ?? 0 : 0;
  const muc = useMemo(() => {
    const ra: Record<MucNhacViec, Dong[]> = { nay: [...chia.nay], muon: [...chia.muon], toi: [...chia.toi] };
    const con = new Set(MUC_NHAC_VIEC.flatMap((m) => ra[m]).map((x) => x.key));
    for (const [k, x] of xong) if (!con.has(k)) ra[x.muc].push(x.it);
    return ra;
  }, [chia, xong]);
  /* Đợt 81b: số ở tab, ở đầu mục chỉ đếm việc (Quá hạn trong hộp = số đỏ ở Công việc); thẻ chờ duyệt ghi số ở dòng của nó. */
  const so = (m: MucNhacViec) => demNhacViec(m, muc[m].filter((x) => !xong.has(x.key)));

  /* N560 ⑯ (mockup v79), N581 câu 25: trang đã cuộn khỏi đầu HOẶC còn dòng bên dưới → nút nép vào dải trống bên phải (`data-cuon`), không che dòng nào.
     Nội dung tải sau, khối mở / gập → đo lại (ResizeObserver: khung và các khối con). `coNut`: nút chỉ vẽ sau khi có danh sách việc. */
  const { pathname } = useLocation();
  const coNut = !!nav?.work && !!dong;
  useEffect(() => {
    const m = document.getElementById('noi-dung');
    const xet = () => {
      const n = nut.current;
      if (!m || !n) return;
      n.toggleAttribute('data-cuon', m.scrollTop > 8 || m.scrollHeight - m.clientHeight > 8);
      n.style.setProperty('--rong-cuon', `${m.offsetWidth - m.clientWidth}px`);
    };
    xet();
    const ro = m && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(xet) : null;
    const theoDoi = () => { ro?.disconnect(); if (m) for (const x of [m, ...m.children]) ro?.observe(x); xet(); };
    const mu = ro && new MutationObserver(theoDoi);
    mu?.observe(m!, { childList: true });
    theoDoi();
    document.addEventListener('scroll', xet, { capture: true, passive: true });
    window.addEventListener('resize', xet);
    return () => { ro?.disconnect(); mu?.disconnect(); document.removeEventListener('scroll', xet, true); window.removeEventListener('resize', xet); };
  }, [pathname, coNut]);

  const moHop = () => {
    setTab('qt'); setMo(true);
    /* Bàn phím: vào thẳng tab đang chọn của hộp (← → đổi tab, Tab xuống dòng việc). */
    requestAnimationFrame(() => hop.current?.querySelector<HTMLElement>('.nv-tabs [aria-selected="true"]')?.focus({ preventScroll: true }));
  };
  const dongHop = (traFocus = true) => {
    setMo(false); setViec(null); setXong(new Map());
    if (traFocus) nut.current?.focus({ preventScroll: true });
  };
  useBamNgoai(mo && !viec, () => dongHop(false), hop, nut);
  useEffect(() => {
    if (!mo || viec) return undefined;   // panel đang mở: Esc của panel lo (đóng panel, hộp ở lại)
    const phim = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); dongHop(); } };
    document.addEventListener('keydown', phim);
    return () => document.removeEventListener('keydown', phim);
  }, [mo, viec]);   // eslint-disable-line react-hooks/exhaustive-deps

  const daLam = (it: Dong) => {
    const o = MUC_NHAC_VIEC.find((m) => muc[m].some((x) => x.key === it.key));
    if (o) setXong((m) => new Map(m).set(it.key, { it, muc: o }));
    invalidate('/my-work');
  };

  /* ---------- Pop-up tin mới: so id lớn nhất đã thấy (theo người, localStorage); lần đầu chỉ ghi mốc, không bật. ---------- */
  const [pu, setPu] = useState<{ ds: DongTin[]; them: number; lan: number } | null>(null);
  const navigate = useNavigate();
  const toast = useToast();
  useEffect(() => {
    if (!tinMoi || !uid) return;
    const khoa = `pisa:tin-da-thay:${uid}`;
    let cu: number | null = null;
    try { const s = localStorage.getItem(khoa); cu = s == null ? null : Number(s) || 0; } catch { return; }
    const lon = Math.max(cu ?? 0, ...tinMoi.ds.map((n) => Number(n.id) || 0));
    try { localStorage.setItem(khoa, String(lon)); } catch { /* chế độ riêng tư: bỏ pop-up */ }
    if (cu == null) return;
    const moi = tinMoi.ds.filter((n) => n.id > cu! && moDuocThongBao(n, nav ?? {}));
    const dong = gopTin(moi, true);
    if (dong.length) setPu({ ds: dong.slice(0, SO_DONG_PU), them: Math.max(0, dong.length - SO_DONG_PU) + (moi.length === tinMoi.ds.length ? tinMoi.them ?? 0 : 0), lan: Date.now() });
  }, [tinMoi, uid]);   // eslint-disable-line react-hooks/exhaustive-deps -- nav chỉ lọc tin mở được
  /* 6 s rồi tắt; rê chuột / focus thì giữ (CSS dừng mờ dần, JS dừng hẹn) — rời ra thì đếm lại từ đầu. */
  const [giu, setGiu] = useState(false);
  useEffect(() => { if (!pu) setGiu(false); }, [pu]);   // ô gỡ khi chuột còn trên nó: không có mouseleave
  useEffect(() => {
    if (!pu || giu) return undefined;
    const h = setTimeout(() => setPu(null), GIU_PU_MS + 400);
    return () => clearTimeout(h);
  }, [pu, giu]);
  const moChuong = () => { setPu(null); window.dispatchEvent(new Event(MO_CHUONG)); };
  const moTin = async (d: DongTin) => {
    if (d.traiDuoc) { moChuong(); return; }   // dòng gộp nhiều HV: từng HV nằm ở hộp chuông
    setPu(null);
    try { await api.post('/notifications/doc-nhieu', { ids: d.ds.map((n) => n.id) }); } catch { /* chưa ghi đọc được: vẫn mở — tin còn chấm ở chuông */ }
    const den = duongThongBao(d.ds[0]);
    if (den) navigate(den);
  };

  if (!nav?.work || !dong) return null;
  const muon = so('muon'), daXong = new Set(xong.keys());
  const chuDuyet = choDuyet ? t('{n} chờ duyệt', { n: choDuyet }) : '';
  const sr = [tong ? t('Nhắc việc, {n} việc', { n: tong }) : t('Nhắc việc, không có việc gấp'), muon > 0 && t('{n} quá hạn', { n: muon }), chuDuyet].filter(Boolean).join(', ');
  const soTab: Record<Tab, number> = { qt: so('nay') + muon + so('toi'), nay: so('nay'), muon };
  /* Quan trọng = ba mục có đầu mục (mục rỗng ẩn); Hôm nay / Muộn = đúng mục đó, không đầu mục. */
  const hien = (tab === 'qt' ? MUC_NHAC_VIEC : [tab]).filter((m) => muc[m].length || duyet[m]);

  return (
    <div className={`nv print:hidden${mo ? ' nv-mo' : ''}${viec ? ' nv-co-panel' : ''}`}>
      {pu && !mo && (
        <div className={`pu${giu ? ' giu' : ''}${pu.ds.length > 1 ? ' tbc-nhieu' : ''}`} role="status" key={pu.lan}
          onMouseEnter={() => setGiu(true)} onMouseLeave={() => setGiu(false)} onFocus={() => setGiu(true)} onBlur={() => setGiu(false)}
          onKeyDown={(e) => { if (e.key === 'Escape') setPu(null); }}>
          {pu.ds.map((d) => {
            const c = cauDong(d, homNay, gioNay);
            if (!d.traiDuoc && !duongThongBao(d.ds[0])) return <div key={d.khoa} className="tbc-mo" title={chuCau(c)}><ThanTin d={d} c={c} gon={pu.ds.length > 1} /></div>;
            return <button key={d.khoa} type="button" className="tbc-mo" title={chuCau(c)} aria-label={chuCau(c)} onClick={() => { void moTin(d); }}><ThanTin d={d} c={c} gon={pu.ds.length > 1} /></button>;
          })}
          {pu.them > 0 && <button type="button" className="tbc-nut-chu" onClick={moChuong}>{t('Xem tất cả ›')}</button>}
          <button type="button" className="tbc-vuong" aria-label={t('Đóng')} title={t('Đóng')} onClick={() => setPu(null)}><Ic d={IC_DONG} /></button>
        </div>
      )}
      <button ref={nut} type="button" className="nv-nut" aria-expanded={mo} aria-haspopup="dialog" aria-label={sr} title={[t('Nhắc việc'), chuDuyet].filter(Boolean).join(' · ')}
        onClick={() => (mo ? dongHop() : moHop())}>
        <Ic d={IC_NV} vb={20} />
        {tong > 0 && <span className={`nv-so${muon > 0 ? ' do' : ''}`} aria-hidden>{tong}</span>}
        {choDuyet > 0 && <span className={`nv-so duyet${duyet.muon ? ' do' : ''}`} aria-hidden>{choDuyet}</span>}
      </button>
      {/* < 768: tấm đáy có lớp phủ tối (mockup ⑨); bấm lớp phủ = đóng. ≥ 768 lớp phủ ẩn (CSS) — hộp không che trang. */}
      {mo && !viec && <div className="nv-phu" aria-hidden onClick={() => dongHop(false)} />}
      {mo && (
        <div ref={hop} className="nv-hop" role="dialog" aria-label={t('Nhắc việc')}>
          <div className="nv-dau">
            <h2>{t('Nhắc việc')}</h2>
            <button type="button" className={`${NUT_DONG} ml-auto`} aria-label={t('Đóng')} onClick={() => dongHop()}>✕</button>
          </div>
          <HangTab ariaLabel={t('Nhắc việc')} panelId={idTab} value={tab} onChange={setTab} className="nv-tabs"
            tabs={(['qt', 'nay', 'muon'] as const).map((tb) => {
              const n = soTab[tb];
              return { key: tb, label: TEN_TAB[tb], ...(tb === 'qt' ? { so: n } : { badge: n ? { so: n, n, quaHan: tb === 'muon' ? n : 0, ganHan: tb === 'nay' ? n : 0 } : null }) };
            })} />
          <div id={idTab} role="tabpanel" className="nv-than">
            {!hien.length ? (
              <div className="nv-rong"><Ic d={IC_CHECK} /><span>{tab === 'qt' ? t('Không có việc trong 7 ngày tới') : t('Không có việc')}</span></div>
            ) : hien.map((m) => (
              <section key={m} aria-label={TEN_MUC[m]}>
                {tab === 'qt' && <h3 className="nv-muc">{TEN_MUC[m]}{m === 'muon' ? <BadgeTabSo b={{ so: so(m), n: so(m), quaHan: so(m), ganHan: 0 }} /> : so(m) > 0 && <BadgeMo so={so(m)} />}{m === 'nay' && <span className="text-soon">{ngayNgan(homNay)}</span>}</h3>}
                {duyet[m] > 0 && (
                  <div className="nv-nhom">
                    <h4>{t('Chờ bạn duyệt')}</h4>
                    <Link to={DUONG_DUYET} className="nv-dong tay" onClick={() => dongHop(false)}>
                      <span className="h">{t('{n} yêu cầu', { n: duyet[m] })}</span>
                      {m === 'muon' && <span className="han text-late">{t('quá hạn')}</span>}
                    </Link>
                  </div>
                )}
                {gomNhacViec(muc[m], homNay, daXong).map((g) => (
                  <div key={g.ten} className="nv-nhom">
                    <h4>{g.ten}</h4>
                    <NhomNhac ds={g.ds} loai={g.ten} muc={m} chon={viec?.key ?? null} xong={daXong} xo={xo} onXo={doiXo} onMo={setViec} onDi={() => dongHop(false)} />
                  </div>
                ))}
              </section>
            ))}
          </div>
          <div className="nv-chan">
            <Link to="/cong-viec" className="btn btn-ghost text-accent min-h-[44px] sm:min-h-[36px]" onClick={() => dongHop(false)}>{t('Mở Công việc')} ›</Link>
          </div>
        </div>
      )}
      {viec && (
        <DauViecCongViec.Provider value={{ loai: t('Việc') }}>
          <PanelViec key={viec.key} it={viec} onDong={() => setViec(null)} onDaLam={() => daLam(viec)} onTiep={null} />
        </DauViecCongViec.Provider>
      )}
    </div>
  );
}
