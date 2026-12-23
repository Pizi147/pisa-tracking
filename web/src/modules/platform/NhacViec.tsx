import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSession } from '../../lib/session.tsx';
import { api, invalidate } from '../../lib/api.ts';
import { MO_CHUONG } from '../../lib/hdNgCanh.ts';
import { DauViecCongViec } from '../../ui/KhungPanel.tsx';
import { NUT_DONG } from '../../ui/khungPanelChung.ts';
import { HangTab } from '../../ui/HangTab.tsx';
import { useBamNgoai } from '../../ui/useBamNgoai.ts';
import { useToast } from '../../ui/Toast.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { PanelViec } from '../congViec/PanelViec.tsx';
import { duongDoiTrang, lamTaiCho } from '../congViec/lamTaiCho.ts';
import { HangPhu, NhanLoaiTin } from './HopChuong.tsx';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { MUC_NHAC_VIEC, chiaNhacViec, dongNhac, gomNhacViec, duongThongBao, laBiTraLai, laGanHan, laKhan, moDuocThongBao, ngayNgan, thoiGianThongBao, truongTin,
  type DemYeuCau, type MucNhacViec } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';

/*
 * NHẮC VIỆC (PR-TB3 B1 — N209 4.1 / 4.2; bố cục N327, mockup `thiet-ke/v51/nhac-viec-han.html`): nút tròn góc dưới phải (N268 ④) → hộp 3 tab: Quan trọng (ba mục Hôm nay ·
 * Muộn · Sắp tới 7 ngày) · Hôm nay · Muộn; trong mục gom theo loại việc, mỗi lớp một dòng. Bấm dòng = panel việc tại chỗ (hộp vẫn mở); pop-up tin chuông mới trên nút. Dữ liệu: bản `/my-work` App đã tải cho badge (kèm `tinMoi`) + `/yeu-cau/dem` — 0 request thêm.
 */
export type TinMoi = { n: number; /** N235: chưa đọc, đến sau lần mở chuông */ moi: number; ds: any[] };
type Dong = WorkItem & { mine: boolean; urgency: string };
type Tab = 'qt' | 'nay' | 'muon';
const TEN_TAB: Record<Tab, string> = { qt: t('Quan trọng'), nay: t('Hôm nay'), muon: t('Muộn') };
const TEN_MUC: Record<MucNhacViec, string> = { nay: t('Hôm nay'), muon: t('Muộn'), toi: t('Sắp tới') };
const DUONG_DUYET = '/cong-viec?nhom=duyet';
const GIU_PU_MS = 6000;

const Ic = ({ d, vb = 16, className = 'ic' }: { d: string; vb?: number; className?: string }) => (
  <svg aria-hidden className={className} viewBox={`0 0 ${vb} ${vb}`} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);
const IC_NV = 'M7.5 3.5V2.5h5v1M7 9.5l1.8 1.8L13 7.2M7 14h6M6 3.5h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-10a2 2 0 0 1 2-2z';
const IC_KHAN = 'M9.2 1 3 9.2h4L6.3 15 13 6.4H8.8z';
const IC_TRA = 'M6.5 4 2.5 8l4 4M2.5 8h7a4 4 0 0 1 4 4v1';
const IC_CHECK = 'M3.5 8.5 6.5 11.5 12.5 4.5';
const IC_CHUONG = 'M4 11.5V7a4 4 0 0 1 8 0v4.5l1 1H3zM6.8 14h2.4';

const kyNangCua = (it: WorkItem) => [...new Set((it.con?.length ? it.con : [it]).flatMap((x) => x.kyNang ?? []))];

/** Một việc: lớp · HV · kỹ năng · hạn. `loai` = tên nhóm (trình đọc màn hình nghe đủ dòng). Mục Hôm nay chỉ hiện giờ (ngày ở đầu mục). */
function DongViec({ it, loai, muc, chon, xong, onMo, onDi }: { it: Dong; loai: string; muc: MucNhacViec; chon: boolean; xong: boolean; onMo: () => void; onDi: () => void }) {
  const { homNay } = useNgayNghiepVu();
  const { lop: ma, chu, ten } = dongNhac(it);
  const kn = kyNangCua(it);
  const khan = laKhan(it), tra = !khan && laBiTraLai(it);
  const mau = muc === 'muon' ? 'text-late' : laGanHan(it, homNay) ? 'text-soon' : 'text-dim';
  const than = (
    <>
      <span className="sr-only">{loai}</span>
      {ma && <span className="l">{ma}</span>}
      <span className="h">
        <span title={ten.length > 1 ? ten.join(', ') : chu}>{chu}</span>
        {khan && <span className="nv-nhan khan"><Ic d={IC_KHAN} />{t('Khẩn')}</span>}
        {tra && <span className="nv-nhan tra"><Ic d={IC_TRA} />{t('Bị trả lại')}</span>}
      </span>
      {kn.length > 0 && <span className="cv-kn-nhom">{kn.map((k) => <span key={k} className="cv-kn">{k}</span>)}</span>}
      {xong ? <span className="han ok">✓ {t('Xong')}</span> : it.due && (
        <span className={`han ${mau}`}>{muc === 'nay' ? it.gio : <>{ngayNgan(it.due)}{it.gio && <small>{it.gio}</small>}</>}</span>
      )}
    </>
  );
  const lop = `nv-dong${ma ? '' : ' tay'}${chon ? ' chon' : ''}${xong ? ' xong' : ''}`;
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
  const nut = useRef<HTMLButtonElement>(null);
  const hop = useRef<HTMLDivElement>(null);
  const idTab = useId();

  const { homNay, gioNay } = useNgayNghiepVu();
  const chia = useMemo(() => chiaNhacViec((dong ?? []) as Dong[], homNay, gioNay), [dong, homNay, gioNay]);
  const duyet = { nay: nav?.workApprove ? dem?.homNay ?? 0 : 0, muon: nav?.workApprove ? dem?.quaHan ?? 0 : 0, toi: nav?.workApprove ? dem?.toi ?? 0 : 0 };
  const tong = chia.n + duyet.nay + duyet.muon;
  const muc = useMemo(() => {
    const ra: Record<MucNhacViec, Dong[]> = { nay: [...chia.nay], muon: [...chia.muon], toi: [...chia.toi] };
    const con = new Set(MUC_NHAC_VIEC.flatMap((m) => ra[m]).map((x) => x.key));
    for (const [k, x] of xong) if (!con.has(k)) ra[x.muc].push(x.it);
    return ra;
  }, [chia, xong]);
  const so = (m: MucNhacViec) => muc[m].filter((x) => !xong.has(x.key)).length + duyet[m];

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
  const [pu, setPu] = useState<{ ds: any[]; them: boolean; lan: number } | null>(null);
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
    if (moi.length) setPu({ ds: moi, them: moi.length === tinMoi.ds.length && tinMoi.n > tinMoi.ds.length, lan: Date.now() });
  }, [tinMoi, uid]);   // eslint-disable-line react-hooks/exhaustive-deps -- nav chỉ lọc tin mở được
  /* 6 s rồi tắt; rê chuột / focus thì giữ (CSS dừng vạch đếm, JS dừng hẹn) — rời ra thì đếm lại từ đầu. */
  const [giu, setGiu] = useState(false);
  useEffect(() => { if (!pu) setGiu(false); }, [pu]);   // ô gỡ khi chuột còn trên nó: không có mouseleave
  useEffect(() => {
    if (!pu || giu) return undefined;
    const h = setTimeout(() => setPu(null), GIU_PU_MS + 400);
    return () => clearTimeout(h);
  }, [pu, giu]);
  const moTin = async (n: any) => {
    setPu(null);
    try { await api.post(`/notifications/${n.id}/read`); } catch { /* chưa ghi đọc được: vẫn mở — tin còn chấm ở chuông */ }
    const den = duongThongBao(n);
    if (den) navigate(den); else toast.push('info', t('Tin này không có trang để mở.'));
  };

  if (!nav?.work || !dong) return null;
  const muon = so('muon');
  const sr = tong ? t('Nhắc việc, {n} việc', { n: tong }) + (muon ? t(', {n} muộn', { n: muon }) : '') : t('Nhắc việc, không có việc gấp');
  const soTab: Record<Tab, number> = { qt: so('nay') + muon + so('toi'), nay: so('nay'), muon };
  /* Quan trọng = ba mục có đầu mục (mục rỗng ẩn); Hôm nay / Muộn = đúng mục đó, không đầu mục. */
  const hien = (tab === 'qt' ? MUC_NHAC_VIEC : [tab]).filter((m) => muc[m].length || duyet[m]);
  const mauSo = (m: MucNhacViec) => (m === 'muon' ? 'text-late' : m === 'nay' || muc[m].some((x) => !xong.has(x.key) && laGanHan(x, homNay)) ? 'text-soon' : 'text-dim');

  return (
    <div className={`nv print:hidden${mo ? ' nv-mo' : ''}${viec ? ' nv-co-panel' : ''}`}>
      {pu && !mo && (
        <div className={`pu${giu ? ' giu' : ''}`} role="status" tabIndex={0} key={pu.lan}
          onMouseEnter={() => setGiu(true)} onMouseLeave={() => setGiu(false)} onFocus={() => setGiu(true)} onBlur={() => setGiu(false)}
          onClick={() => { if (pu.ds.length === 1) void moTin(pu.ds[0]); else { setPu(null); window.dispatchEvent(new Event(MO_CHUONG)); } }}
          onKeyDown={(e) => { if (e.key === 'Enter' && e.target === e.currentTarget) e.currentTarget.click(); if (e.key === 'Escape') setPu(null); }}>
          {pu.ds.length === 1 ? <TinPu n={pu.ds[0]} homNay={homNay} /> : <NhieuTinPu ds={pu.ds} them={pu.them} />}
          <button type="button" className={NUT_DONG} aria-label={t('Đóng')} onClick={(e) => { e.stopPropagation(); setPu(null); }}>✕</button>
          <span className="dem-gio" aria-hidden />
        </div>
      )}
      <button ref={nut} type="button" className="nv-nut" aria-expanded={mo} aria-haspopup="dialog" aria-label={sr} title={t('Nhắc việc')}
        onClick={() => (mo ? dongHop() : moHop())}>
        <Ic d={IC_NV} vb={20} />
        {tong > 0 && <span className={`nv-so${muon ? ' do' : ''}`} aria-hidden>{tong}</span>}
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
                {tab === 'qt' && <h3 className="nv-muc">{TEN_MUC[m]}<b className={mauSo(m)}>{so(m)}</b>{m === 'nay' && <span className="text-soon">{ngayNgan(homNay)}</span>}</h3>}
                {duyet[m] > 0 && (
                  <div className="nv-nhom">
                    <h4>{t('Chờ bạn duyệt')}</h4>
                    <Link to={DUONG_DUYET} className="nv-dong tay" onClick={() => dongHop(false)}>
                      <span className="h">{t('{n} yêu cầu', { n: duyet[m] })}</span>
                      {m === 'muon' && <span className="han text-late">{t('quá hạn')}</span>}
                    </Link>
                  </div>
                )}
                {gomNhacViec(muc[m]).map((g) => (
                  <div key={g.ten} className="nv-nhom">
                    <h4>{g.ten}</h4>
                    <ul>
                      {g.ds.map((x) => (
                        <DongViec key={x.key} it={x} loai={g.ten} muc={m} chon={viec?.key === x.key} xong={xong.has(x.key)} onMo={() => setViec(x)} onDi={() => dongHop(false)} />
                      ))}
                    </ul>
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

/* Một tin mới: cùng các trường như dòng tin ở hộp chuông (`truongTin` — nhãn loại · ai · giờ / việc / HV · lớp · hạn). */
function TinPu({ n, homNay }: { n: any; homNay: string }) {
  const x = truongTin(n);
  return (
    <div className="min-w-0">
      <div className="loai"><NhanLoaiTin loai={x.loai} muc={x.muc} />{x.ai && <span className="tbc-ai">{x.ai}</span>}<time>{thoiGianThongBao(n.created_at, homNay)}</time></div>
      <div className="nd">
        <b className="ten-hv">{x.viec}</b>
        <HangPhu ts={[x.hv, x.lop, x.han ? t('hạn {d}', { d: x.han }) : null]} />
      </div>
    </div>
  );
}

function NhieuTinPu({ ds, them }: { ds: any[]; them: boolean }) {
  const dem = new Map<string, number>();
  for (const n of ds) { const l = truongTin(n).loai; dem.set(l, (dem.get(l) ?? 0) + 1); }
  return (
    <div className="min-w-0">
      <div className="pu-so"><Ic d={IC_CHUONG} /><span>{t('{n} tin mới', { n: `${ds.length}${them ? '+' : ''}` })}</span></div>
      <div className="tom-pu">{[...dem].map(([l, k]) => <span key={l}>{k} {l}</span>)}</div>
    </div>
  );
}
