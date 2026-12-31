import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { api } from '../../lib/api.ts';
import { fmtBand } from '../../lib/format.ts';
import { taoOLuu, type TrangThaiO } from '../../lib/luuChac.ts';
import { HopNeo } from '../../ui/HopNeo.tsx';
import { ChuDich } from '../../ui/ChuDich.tsx';
import { HaiBan } from '../../ui/HaiBan.tsx';
import { BoLocDoan } from '../../ui/ui.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { useChanRoiNhap } from '../../ui/chanRoiNhap.tsx';
import { ketQuaBai, so } from '../students/TienDoTrenLop.tsx';
import { O_TRONG,
  BAI_LOP_NHAN_XET_TOI_DA, BAI_LOP_TEN_TOI_DA, BAI_LOP_THANG_TOI_DA, chonDien, docDiemGo, gopNhanXet, kieuBai, mocO, type KieuBai, type NguonNhap,
} from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';

/** Các phần của `GET /classes/:id/tien-do` mà lưới dùng (`server/src/classes/tienDoLop.ts`). */
export type Cot = { skill: string; nhan: string; gv: string[]; ghiDuoc: boolean };
export type OLop = { id: number; skill: string; noiDung: string; ghiBoi: string | null; ghiLuc: string; suaBoi: string | null; suaLuc: string | null };
export type BaiLop = {
  id: number; studentId: number; skill: string; tenBai: string | null; diem: number | null; thang: number | null; band: number | null; baiChungId: number | null; khongLam: boolean;
  nhanXet: string | null; ghiBoi: string | null; ghiLuc: string; suaBoi: string | null; suaLuc: string | null; sua: boolean;
};
export type BaiChung = { id: number; skill: string; ten: string; kieu: KieuBai; thang: number | null; moc: string; sua: boolean };
export type Em = { id: number; fullName: string; archived: boolean; xemHoSo?: boolean };
/** Bản mới nhất của một kỹ năng × tuần: mọi lần ghi dựng thân gửi từ đây, ngay lúc gửi. */
export type Kho = { bai: BaiLop[]; baiChung: BaiChung[] };
export type KqGhi = Kho & { luot: number | null; ghi: number[]; bo: { hv: number }[]; baiMoi: number | null };
type Gt = number | '-' | true | null;

const gtCua = (d: BaiLop | undefined, kieu: KieuBai): Gt => (!d ? null : d.khongLam ? '-' : kieu === 'khong' ? true : d.diem ?? d.band);
const chuGt = (gt: Gt, kieu: KieuBai) => (gt === null || gt === true ? '' : gt === '-' ? '–' : kieu === 'band' ? fmtBand(gt) : so(gt));
const mocCua = (ds: BaiLop[]) => mocO(ds);
const dongDiem = (k: Kho, bai: number, hv: number) => k.bai.find((d) => d.baiChungId === bai && d.studentId === hv);
const dongNx = (k: Kho, hv: number) => k.bai.filter((d) => d.studentId === hv && d.nhanXet);
const coBai = (d: BaiLop) => d.tenBai != null || d.diem != null || d.band != null || d.thang != null || d.khongLam;
/** Kết quả rồi nhận xét của một HV trong một kỹ năng; `gon`: cả lớp chỉ có một bài chung thì bỏ tên bài. */
export function TomTat({ ds, gon, ngang }: { ds: BaiLop[]; gon?: boolean; ngang?: boolean }) {
  const bai = ds.filter((d) => coBai(d) && (ketQuaBai(d) || d.tenBai)), nx = ds.filter((d) => d.nhanXet);
  return (
    <>
      {bai.map((d, i) => <span key={d.id} title={d.tenBai ?? undefined}>{i > 0 && ', '}{ketQuaBai(d) && <b>{ketQuaBai(d)}</b>}{d.tenBai && !(gon && d.baiChungId !== null) && ` ${d.tenBai}`}</span>)}
      {nx.map((d, i) => (ngang ? <span key={`n${d.id}`}>{(i > 0 || bai.length > 0) && ' · '}{d.nhanXet}</span>
        : <span key={`n${d.id}`} className="block"><ChuDich chu={d.nhanXet!} nguon={{ bang: 'bai_tren_lop', id: d.id, cot: 'nhan_xet' }} /></span>))}
    </>
  );
}

/* Đang nhấn chuột mà dòng cao lên / thấp xuống thì cú bấm trượt sang ô khác: việc đổi cao dòng chờ nhả chuột. */
let dangNhan = false;
const cho: (() => void)[] = [];
document.addEventListener('pointerdown', () => { dangNhan = true; }, true);
for (const k of ['pointerup', 'pointercancel']) document.addEventListener(k, () => { dangNhan = false; setTimeout(() => cho.splice(0).forEach((f) => f()), 0); }, true);
const sauBam = (f: () => void) => { if (dangNhan) cho.push(f); else f(); };

type Bao = { hv: number; chu: string; nut: [string, () => void][]; /** Người khác vừa sửa ô đang gõ. */ trung?: Parameters<typeof HaiBan>[0] };
type DatBao = (khoa: string, x: Bao | null) => void;

/**
 * MỘT Ô LƯU KHI RỜI (điểm, nhận xét) trên `taoOLuu`: gõ thêm lúc đang gửi không mất chữ; lưu hỏng thì chữ ở lại ô. Máy chủ trả bản khác trong lúc ô còn chữ
 * chưa lưu → `xd`: hiện bản kia, người dùng chọn giữ cái nào. Ô đã gỡ (đổi tuần, đổi kỹ năng) mà lần gửi hỏng → báo kèm chữ.
 */
function useO({ khoa, hv, ten, goc, gui, datBao }: { khoa: string; hv: number; ten: string; goc: string; gui: (v: string, thay: string[]) => Promise<void>; datBao: DatBao }) {
  const toast = useToast();
  const [chu, setChu] = useState(goc);
  const [tt, setTt] = useState<{ tt: TrangThaiO; ly: string }>({ tt: 'idle', ly: '' });
  const [xd, setXd] = useState(false);
  const moi = useRef({ gui, goc });
  moi.current = { gui, goc };
  const cuoi = useRef(goc);   // chữ mình gửi gần nhất: máy chủ trả đúng chữ này thì không phải người khác sửa
  const song = useRef(true);
  const [o] = useState(() => taoOLuu(goc, async (v) => {
    const thay = [moi.current.goc, cuoi.current];
    cuoi.current = v ?? '';
    try { await moi.current.gui(v ?? '', thay); return null; } catch (e: any) {
      if (!song.current || e?.details?.matBai) toast.push('error', `${ten}, "${v ?? ''}": ${e?.message ?? t('Không lưu được')}`, { ms: 15_000 });
      return e?.message ?? t('Không lưu được');
    }
  }, (x, ly) => setTt({ tt: x, ly })));
  useEffect(() => { song.current = true; return () => { song.current = false; datBao(khoa, null); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const c = o.nhanGoc(goc);
    if (c !== null) { setChu(c); setXd(false); } else setXd(goc !== cuoi.current && o.nhap().trim() !== goc);
  }, [goc]); // eslint-disable-line react-hooks/exhaustive-deps
  const go = (v: string) => { setChu(v); o.go(v); };
  const chua = chu.trim() !== goc && tt.tt !== 'dang' && tt.tt !== 'xong';
  useEffect(() => {
    datBao(khoa, !chua ? null : {
      hv, chu: tt.tt === 'loi' ? tt.ly : '', nut: tt.tt === 'loi' ? [[t('Thử lại'), () => void o.luu()]] : [],
      trung: xd ? { bao: tt.ly || t('Ô này vừa có người sửa'), kia: goc, onGiu: () => { setXd(false); void o.luu(); }, onDung: () => { setXd(false); go(goc); } } : undefined,
    });
  }, [chua, xd, tt, goc]); // eslint-disable-line react-hooks/exhaustive-deps
  return { chu, go, tra: () => { setXd(false); go(goc); }, luu: (v: string) => { if (v !== chu) go(v); if (!xd) void o.luu(); } };
}

/* Bấm vào ô điểm là chọn cả số ngay lúc nhấn: gõ liền tay cũng thay số cũ, không mất chữ số đầu. */
const nhanChon = (e: MouseEvent<HTMLInputElement>) => { e.preventDefault(); e.currentTarget.focus(); e.currentTarget.select(); };
const oSo = {
  inputMode: 'decimal' as const, autoComplete: 'off', onMouseDown: nhanChon, onFocus: (e: FocusEvent<HTMLInputElement>) => e.currentTarget.select(),
  onBeforeInput: (e: any) => { if (e.data && /[^\d.,/–-]/.test(e.data)) e.preventDefault(); },
};
const dangGhepChu = (e: KeyboardEvent) => e.nativeEvent.isComposing;

function ODiem({ em, b, gt, gui, datBao }: { em: Em; b: BaiChung; gt: Gt; gui: (v: string, thay: string[]) => Promise<void>; datBao: DatBao }) {
  const x = useO({ khoa: `d${b.id}:${em.id}`, hv: em.id, ten: `${em.fullName} · ${b.ten}`, goc: chuGt(gt, b.kieu), gui, datBao });
  const [sai, setSai] = useState<string | null>(null);
  const doc = () => docDiemGo(x.chu, b.kieu as 'diem' | 'band', b.thang);
  const roi = () => { const r = doc(); setSai(r.loi && dich(r.loi)); if (!r.loi) x.luu(chuGt(r.gt, b.kieu)); };
  const phim = (e: KeyboardEvent<HTMLInputElement>) => {
    const o = e.currentTarget;
    if (e.key === 'Escape') { e.preventDefault(); setSai(null); x.tra(); requestAnimationFrame(() => o.select()); return; }
    /* Số sai thì đứng lại ô đó. */
    if (/^(Enter|Arrow(Up|Down))$/.test(e.key)) { const r = doc(); if (r.loi) { e.preventDefault(); setSai(dich(r.loi)); o.select(); } }
  };
  return (
    <td className={`so ${sai ? 'loi' : ''}`}>
      <input {...oSo} data-d="" value={x.chu} aria-label={`${b.ten}, ${em.fullName}`} aria-invalid={!!sai || undefined}
        onChange={(e) => { setSai(null); x.go(e.target.value); }} onBlur={roi} onKeyDown={phim} />
      <button type="button" className="btd-x" tabIndex={-1} title={t('Không làm bài')} aria-label={t('{ten} không làm {bai}', { ten: em.fullName, bai: b.ten })}
        onMouseDown={(e) => e.preventDefault()} onClick={() => { setSai(null); x.luu('–'); }}>–</button>
      {sai && <span className="btd-sai" role="alert">{sai}</span>}
    </td>
  );
}

function ONhanXet({ em, goc, gui, datBao }: { em: Em; goc: string; gui: (v: string, thay: string[]) => Promise<void>; datBao: DatBao }) {
  const x = useO({ khoa: `n${em.id}`, hv: em.id, ten: em.fullName, goc, gui, datBao });
  return <textarea rows={1} data-nx="" maxLength={BAI_LOP_NHAN_XET_TOI_DA} value={x.chu} aria-label={t('Nhận xét {ten}', { ten: em.fullName })}
    onChange={(e) => x.go(e.target.value)} onBlur={() => x.luu(x.chu.trim())} />;
}

/** Bài không điểm: chỉ đánh dấu đã làm. */
function OLam({ em, b, da, ghi }: { em: Em; b: BaiChung; da: boolean; ghi: (v: boolean) => Promise<void> }) {
  const [tam, setTam] = useState<boolean | null>(null);
  return (
    <td className="so">
      <input type="checkbox" checked={tam ?? da} aria-label={t('{ten} đã làm {bai}', { ten: em.fullName, bai: b.ten })}
        onChange={(e) => { const v = e.target.checked; setTam(v); void ghi(v).finally(() => setTam(null)); }} />
    </td>
  );
}

type VuaGhi = { o: string; luot: number[]; n: number; con: number; de?: () => void; loi?: string; lai?: () => void; /** Chữ sẽ mất, để báo khi ô ghi chung bị gỡ. */ mat?: string };
/** Ngay dưới ô ghi chung: "✓ 21 HV · Hoàn tác" và "Ghi đè 10 HV". */
function BaoChung({ v, hoanTac }: { v: VuaGhi | null; hoanTac: () => void }) {
  return (
    <span className="btd-bao" aria-live="polite">
      {v && (v.loi ? <><span className="font-semibold text-bad">{v.loi}</span><button type="button" className="link-nho" onClick={v.lai}>{t('Thử lại')}</button></>
        : v.n ? <span><span className="text-ok">✓</span> {t('{n} HV', { n: v.n })}</span> : v.con ? <span>{t('{n} HV đã có', { n: v.con })}</span> : <span><span className="text-ok">✓</span> {t('Đã đủ')}</span>)}
      {v && v.luot.length > 0 && <button type="button" className="link-nho" onClick={hoanTac}>{t('Hoàn tác')}</button>}
      {v && !v.loi && v.con > 0 && <button type="button" className="btn btn-sm" onClick={v.de}>{t('Ghi đè {n} HV', { n: v.con })}</button>}
    </span>
  );
}

/** Ô điểm của hàng Cả lớp / n HV: Enter ghi xong vẫn đứng đó, số ở lại trong ô. */
function OChung({ b, ghi, goLai, children }: { b: BaiChung; ghi: (gt: Gt) => void; goLai: () => void; children: ReactNode }) {
  const [chu, setChu] = useState(''), [sai, setSai] = useState<string | null>(null);
  const da = useRef('');
  const nop = () => {
    const r = docDiemGo(chu, b.kieu as 'diem' | 'band', b.thang), c = chuGt(r.gt, b.kieu);
    setSai(r.loi && dich(r.loi));
    if (r.loi) return;
    setChu(c);
    if (c && c !== da.current) { da.current = c; ghi(r.gt); }
  };
  return (
    <td className={`so ${sai ? 'loi' : ''}`} data-bai={b.id}>
      {b.kieu === 'khong' ? <input type="checkbox" checked={false} aria-label={t('Ghi chung {bai}', { bai: b.ten })} onChange={() => ghi(true)} /> : (
        <label className="btd-chung">
          <input {...oSo} data-d="" value={chu} placeholder={b.kieu === 'band' ? 'Band' : undefined} aria-label={t('Ghi chung {bai}', { bai: b.ten })} aria-invalid={!!sai || undefined}
            onChange={(e) => { da.current = ''; goLai(); setSai(null); setChu(e.target.value); }} onBlur={nop}
            onKeyDown={(e) => {
              if (e.key === 'Escape') { e.preventDefault(); da.current = ''; goLai(); setSai(null); setChu(''); }
              if (e.key === 'Enter' && !dangGhepChu(e)) { e.preventDefault(); nop(); e.currentTarget.select(); }
            }} />
          {b.kieu === 'diem' && <i aria-hidden>/{so(b.thang!)}</i>}
        </label>
      )}
      {sai && <span className="btd-sai" role="alert">{sai}</span>}
      {children}
    </td>
  );
}

function ONxChung({ ghi, goLai, children }: { ghi: (chu: string) => void; goLai: () => void; children: ReactNode }) {
  const [chu, setChu] = useState('');
  const da = useRef('');
  const nop = () => { const v = chu.trim(); if (v && v !== da.current) { da.current = v; ghi(v); } };
  return (
    <div>
      <textarea rows={1} data-nx="" maxLength={BAI_LOP_NHAN_XET_TOI_DA} value={chu} placeholder={t('Nhận xét chung')} aria-label={t('Nhận xét chung')}
        onChange={(e) => { da.current = ''; goLai(); setChu(e.target.value); }} onBlur={nop}
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !dangGhepChu(e)) { e.preventDefault(); nop(); } }} />
      {children}
    </div>
  );
}

type Nhap = { ten: string; kieu: KieuBai; thang: string; diem: string };
type ThanBai = { ten: string; kieu: KieuBai; thang: number | null; gt?: Gt };
type Hop = { neo: HTMLElement; tieuDe: string; sua: boolean; mot: boolean; dau: Nhap; loi?: string; gui: (x: ThanBai, ngoai: boolean) => Promise<void>; xoa?: () => void };
const NHAP_MOI: Nhap = { ten: '', kieu: 'diem', thang: '10', diem: '' };

/** HỘP BÀI: thêm hoặc sửa. Bấm ra ngoài là lưu, Esc là bỏ; còn sai thì hộp ở lại. `mot`: bài riêng của một HV, có ô điểm. */
function HopBai({ hop, onDong }: { hop: Hop; onDong: (lai?: Hop) => void }) {
  const toast = useToast();
  const [x, setX] = useState(hop.dau);
  const [loi, setLoi] = useState<string | null>(hop.loi ?? null);
  const than = useRef<HTMLDivElement>(null);
  const dat = (y: Partial<Nhap>) => { setLoi(null); setX({ ...x, ...y }); };
  useEffect(() => {
    const phim = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape' && !e.isComposing) { e.preventDefault(); e.stopImmediatePropagation(); onDong(); } };
    window.addEventListener('keydown', phim, true);
    return () => window.removeEventListener('keydown', phim, true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const nop = (ngoai: boolean) => {
    if (JSON.stringify(x) === JSON.stringify(hop.dau) && !hop.loi && (ngoai || hop.sua)) { onDong(); return; }
    const thang = Number(x.thang.replace(',', '.')), coDiem = hop.mot && x.kieu !== 'khong';
    const r = coDiem ? docDiemGo(x.diem, x.kieu as 'diem' | 'band', thang) : null;
    const sai = !x.ten.trim() ? t('Ghi tên bài') : x.kieu === 'diem' && !(thang > 0 && thang <= BAI_LOP_THANG_TOI_DA) ? t('Thang lớn hơn 0, không quá {n}', { n: BAI_LOP_THANG_TOI_DA })
      : r?.loi ? `${x.kieu === 'diem' ? t('Điểm') : 'Band'}: ${dich(r.loi)}` : null;
    if (sai) { setLoi(sai); return; }
    onDong();
    /* Bấm ra ngoài vào một ô điểm: ô đó đã nhận con trỏ, hộp đóng không được lấy lại. */
    const el = document.activeElement as HTMLElement | null;
    if (ngoai && el && el !== document.body && el !== hop.neo && !than.current?.contains(el)) setTimeout(() => el.focus(), 0);
    hop.gui({ ten: x.ten.trim(), kieu: x.kieu, thang: x.kieu === 'diem' ? thang : null, ...(r ? { gt: r.gt } : {}) }, ngoai)
      .catch((e: any) => { const ly = e?.message ?? t('Không lưu được'); if (hop.neo.isConnected) onDong({ ...hop, dau: x, loi: ly }); else toast.push('error', `${x.ten}: ${ly}`, { ms: 15_000 }); });
  };
  return (
    <HopNeo neo={{ current: hop.neo }} nhan={hop.tieuDe} rong={340} lop="" onNgoai={() => nop(true)}>
      <div ref={than} className="btd-hop" onKeyDown={(e) => { if (e.key === 'Enter' && !dangGhepChu(e) && (e.target as HTMLElement).tagName === 'INPUT') { e.preventDefault(); nop(false); } }}>
        <b className="btd-hop-ten">{hop.tieuDe}</b>
        <input className="field w-full" autoFocus value={x.ten} maxLength={BAI_LOP_TEN_TOI_DA} placeholder={t('Tên bài')} aria-label={t('Tên bài')} onChange={(e) => dat({ ten: e.target.value })} />
        <div className="btd-hang">
          <BoLocDoan v8 ariaLabel={t('Cách chấm')} value={x.kieu} onChange={(kieu: KieuBai) => dat({ kieu })}
            muc={[{ key: 'diem', nhan: t('Điểm') }, { key: 'band', nhan: 'Band' }, { key: 'khong', nhan: t('Không điểm') }]} />
          {x.kieu === 'diem' && <label className="btd-thang">/ <input className="field" inputMode="decimal" value={x.thang} aria-label={t('Thang điểm')} onChange={(e) => dat({ thang: e.target.value })} /></label>}
        </div>
        {hop.mot && x.kieu !== 'khong' && (
          <label className="btd-thang">{x.kieu === 'band' ? 'Band' : t('Điểm')} <input className="field" inputMode="decimal" value={x.diem} onChange={(e) => dat({ diem: e.target.value })} /></label>
        )}
        {loi && <p className="btd-loi" role="alert">{loi}</p>}
        <div className="btd-chan">
          {hop.xoa && <button type="button" className="btn btd-xoa" onClick={() => { onDong(); hop.xoa!(); }}>{t('Xoá bài')}</button>}
          <button type="button" className={`btn ${hop.sua ? '' : 'btn-primary'}`} onClick={() => nop(false)}>{hop.sua ? t('Xong') : t('Thêm')}</button>
        </div>
      </div>
    </HopNeo>
  );
}

const q = (u: { search: string }, k: string) => new URLSearchParams(u.search).get(k);
/** Lưới chỉ mất chữ khi đổi trang, tuần, kỹ năng hoặc cách xem. */
const conTrong: NguonNhap['conTrong'] = (tu, den) => tu.pathname === den.pathname && ['tuan', 'kn', 'che-do', 'tab', 'xem'].every((k) => q(tu, k) === q(den, k));

/**
 * LƯỚI TIẾN ĐỘ CỦA MỘT KỸ NĂNG × TUẦN (Đợt 42d-1, khung `thiet-ke/v75` màn 8, N496 ⑤, N501 ③): bài chung = một cột điểm; bài riêng = viên nhỏ ở dòng HV; hàng Cả lớp
 * điền HV còn trống, tích vài HV thì ghi đúng các HV đó. Rời ô là lưu; Enter, ↑ ↓ sang HV kế, ← → sang bài bên. Hoàn tác tại dòng hoặc ngay dưới ô Cả lớp.
 * `ghi` (của `TienDoLop`) xếp mọi lần gửi vào một hàng và dựng thân từ bản mới nhất, nên `moc` luôn đúng lúc gửi. Sau lưu vẽ từ phần trả về, không tải lại.
 */
export function LuoiTienDo({ cot, ems, tenHv, bai, baiChung, truocBai, truocCode, ghi, hoanTac, hoc }: {
  cot: Cot; ems: Em[]; tenHv: (em: Em) => ReactNode; bai: BaiLop[]; baiChung: BaiChung[]; truocBai: BaiLop[]; truocCode: string;
  ghi: (tao: (k: Kho) => Record<string, unknown> | null) => Promise<KqGhi | null>; hoanTac: (luot: number[]) => Promise<void>;
  /** Hàng "Học đến đâu". */ hoc: (datBao: DatBao) => ReactNode;
}) {
  const toast = useToast();
  const s = cot.ghiDuoc;
  const [tich, setTich] = useState<ReadonlySet<number>>(new Set());
  const [vua, setVua] = useState<VuaGhi | null>(null);
  const [hong, setHong] = useState<Record<string, VuaGhi>>({});   // ghi chung lưu hỏng, theo ô: còn đó tới khi lưu được hoặc gõ lại
  const [lamMoi, setLamMoi] = useState(0);   // Hoàn tác chung: xoá số trong ô ghi chung
  const [bao, setBao] = useState<ReadonlyMap<string, Bao>>(new Map());
  const [hop, setHop] = useState<Hop | null>(null);
  const [vuaKhung, setVuaKhung] = useState(false);   // đủ chỗ thì đầu cột tự dính, không thì kéo ngang trong khung + đầu cột nổi
  const cuon = useRef<HTMLDivElement>(null), dauNoi = useRef<HTMLDivElement>(null);
  const khung = useRef<HTMLDivElement>(null);
  const baiVuaThem = useRef<number | null>(null);
  const datBao: DatBao = (k, x) => setBao((m) => { if (!x && !m.has(k)) return m; const n = new Map(m); if (x) n.set(k, x); else n.delete(k); return n; });
  const nHong = Object.keys(hong).filter((o) => o === 'nx' || baiChung.some((b) => o === `d${b.id}`)).length, chuaLuu = bao.size + nHong;
  useChanRoiNhap(chuaLuu > 0, t('Còn {n} ô chưa lưu, rời đi sẽ mất.', { n: chuaLuu }), conTrong);
  const song = useRef(true);
  useEffect(() => { song.current = true; return () => { song.current = false; }; }, []);
  const baoMat = (chu: string) => toast.push('error', chu, { ms: 15_000 });
  const boHong = (o: string) => setHong((h) => { if (!h[o]) return h; const { [o]: _, ...con } = h; return con; });
  /** Hàng ghi chung sắp vẽ lại (đổi HV đã tích, Hoàn tác): chữ lưu hỏng trong ô mất theo nên nói ra. */
  const donHong = () => { if (nHong) { Object.values(hong).forEach((x) => baoMat(x.mat!)); setHong({}); } };
  useEffect(() => {
    if (baiVuaThem.current === null) return;
    const o = khung.current?.querySelector<HTMLElement>(`tr.lop [data-bai="${baiVuaThem.current}"] input`);
    if (o) { baiVuaThem.current = null; o.focus(); }
  }, [baiChung]);

  const tich0 = [...tich].filter((id) => ems.some((e) => e.id === id));
  const kho: Kho = { bai, baiChung };
  const rieng = (hv: number) => bai.filter((d) => d.studentId === hv && d.baiChungId === null && coBai(d));
  const loiChung = (e: any) => toast.push('error', e?.message ?? t('Không lưu được'));
  const lui = (luot: number[]) => { const bo = () => setVua((v) => (v?.luot === luot ? null : v)); hoanTac(luot).then(bo, (e) => { loiChung(e); if (e?.status === 409) bo(); }); };

  /**
   * Ghi MỘT ô của một HV. `thay`: các bản người gõ đã thấy ở ô; ô nay mang chữ khác → người khác vừa sửa, không ghi đè. Máy chủ báo lệch mốc mà chính ô này
   * không đổi (người khác sửa ô bên cạnh cùng dòng) → gửi lại một lần với mốc mới.
   */
  const ghiO = async (hv: number, thay: string[], doc: (k: Kho) => { nay: string; than: Record<string, unknown> }) => {
    let truoc: any = null;
    for (;;) {
      try {
        const r = await ghi((k) => { const { nay, than } = doc(k); if (!thay.includes(nay)) throw truoc ?? new Error(t('Ô này vừa có người sửa')); return than; });
        if (r?.luot) { const luot = r.luot; sauBam(() => setVua({ o: `hv${hv}`, luot: [luot], n: 1, con: 0 })); }
        return;
      } catch (e: any) { if (truoc || e?.status !== 409 || !e.details?.xungDot) throw e; truoc = e; }
    }
  };
  const thanDiem = (k: Kho, b: BaiChung, hv: number, gt: Gt) => { const d = dongDiem(k, b.id, hv); return { hv, gt, moc: d ? mocCua([d]) : null }; };
  const guiDiem = (em: Em, b: BaiChung) => (v: string, thay: string[]) => ghiO(em.id, thay, (k) => ({
    nay: chuGt(gtCua(dongDiem(k, b.id, em.id), b.kieu), b.kieu),
    than: { viec: 'diem', bai: b.id, kieu: b.kieu, thang: b.thang, o: [thanDiem(k, b, em.id, docDiemGo(v, b.kieu as 'diem' | 'band', b.thang).gt)] },
  }));
  const guiLam = (em: Em, b: BaiChung) => (v: boolean) => ghiO(em.id, [''], (k) => ({ nay: '', than: { viec: 'diem', bai: b.id, kieu: b.kieu, o: [thanDiem(k, b, em.id, v ? true : null)] } })).catch(loiChung);
  const guiNx = (em: Em) => (v: string, thay: string[]) => ghiO(em.id, thay, (k) => ({
    nay: gopNhanXet(dongNx(k, em.id)), than: { viec: 'nhan-xet', o: [{ hv: em.id, chu: v || null, moc: mocCua(dongNx(k, em.id)) }] },
  }));

  /* Ghi chung: điền ô còn trống. Đã tích HV mà gõ điểm thì ghi đúng các HV đó, kể cả HV đã có điểm; Cả lớp, và nhận xét, thì hỏi bằng nút Ghi đè. Ghi đè là một lượt nữa: Hoàn tác lui cả hai. */
  const ghiChung = async (x: { b: BaiChung; gt: Gt } | { chu: string }, de = false, truoc: { luot: number[]; hv: number[] } = { luot: [], hv: [] }): Promise<void> => {
    const o = 'b' in x ? `d${x.b.id}` : 'nx', moi = 'b' in x ? x.gt : x.chu, chon = new Set('b' in x ? tich0 : []);
    const ds = (k: Kho) => ems.filter((e) => 'b' in x || !tich0.length || tich0.includes(e.id))
      .map((e) => ({ hv: e.id, gt: 'b' in x ? gtCua(dongDiem(k, x.b.id, e.id), x.b.kieu) : gopNhanXet(dongNx(k, e.id)) }));
    let nay = kho;
    try {
      const r = await ghi((k) => {
        nay = k;
        const hv = chonDien(ds(k), moi, chon, de).ghi;
        return !hv.length ? null : 'b' in x ? { viec: 'diem', bai: x.b.id, kieu: x.b.kieu, thang: x.b.thang, o: hv.map((i) => thanDiem(k, x.b, i, x.gt)) }
          : { viec: 'nhan-xet', o: hv.map((i) => ({ hv: i, chu: x.chu, moc: mocCua(dongNx(k, i)) })) };
      });
      const luot = r?.luot ? [...truoc.luot, r.luot] : truoc.luot, hv = [...new Set([...truoc.hv, ...(r?.ghi ?? [])])], con = chonDien(ds(r ?? nay), moi, chon, false);
      boHong(o);
      sauBam(() => setVua({ o, luot, n: hv.length, con: con.ghi.length + con.conLai.length, de: () => void ghiChung(x, true, { luot, hv }) }));
    } catch (e: any) {
      const loi = e?.message ?? t('Không lưu được'), mat = `${tich0.length ? t('{n} HV', { n: tich0.length }) : t('Cả lớp')} · ${'b' in x ? `${x.b.ten}, "${x.gt === true ? '✓' : chuGt(x.gt, x.b.kieu)}"` : `"${x.chu}"`}: ${loi}`;
      if (!song.current) { baoMat(mat); return; }
      sauBam(() => setHong((h) => ({ ...h, [o]: { o, luot: truoc.luot, n: truoc.hv.length, con: 0, loi, mat, lai: () => void ghiChung(x, de, truoc) } })));
    }
  };
  const vuaO = (o: string) => { const v = hong[o] ?? (vua?.o === o ? vua : null); return <BaoChung v={v} hoanTac={() => { if (v) lui(v.luot); donHong(); setLamMoi((n) => n + 1); }} />; };

  const xoaBai = (than: Record<string, unknown>, ten: string) => ghi(() => than).then((r) => { if (r?.luot) baoBai(t('Đã xoá {ten}', { ten }), r.luot); }).catch(loiChung);
  const baoBai = (chu: string, luot: number) => toast.hoanTac(chu, () => { hoanTac([luot]).catch(loiChung); }, { key: 'tien-do-bai' });
  const themBai = (neo: HTMLElement) => {
    const nhom = tich0, mot = nhom.length === 1;
    setHop({
      neo, sua: false, mot, dau: NHAP_MOI,
      tieuDe: `${t('Thêm bài')} · ${!nhom.length ? t('Cả lớp') : mot ? ems.find((e) => e.id === nhom[0])!.fullName : t('{n} HV', { n: nhom.length })}`,
      gui: async (x, ngoai) => {
        const r = await ghi(() => ({ viec: 'bai', ...x, ...(nhom.length ? { hv: nhom } : {}) }));
        if (!r?.luot) return;
        if (!nhom.length && !ngoai) baiVuaThem.current = r.baiMoi;
        baoBai(nhom.length ? t('Đã thêm {ten} · {n} HV', { ten: x.ten, n: nhom.length }) : t('Đã thêm {ten}', { ten: x.ten }), r.luot);
      },
    });
  };
  const suaBai = (neo: HTMLElement, b: BaiChung) => setHop({
    neo, sua: true, mot: false, tieuDe: `${t('Sửa bài')} · ${t('Cả lớp')}`, dau: { ten: b.ten, kieu: b.kieu, thang: b.thang == null ? '10' : so(b.thang), diem: '' },
    gui: async (x) => {
      let bo = 0;
      const r = await ghi((k) => { if (x.kieu !== b.kieu) bo = k.bai.filter((d) => d.baiChungId === b.id && !d.khongLam).length; return { viec: 'bai', id: b.id, moc: b.moc, ...x }; });
      if (r?.luot) baoBai(bo ? t('Đã lưu bài, bỏ {n} điểm cũ', { n: bo }) : t('Đã lưu bài'), r.luot);
    },
    xoa: () => void xoaBai({ viec: 'xoa-bai', id: b.id }, b.ten),
  });
  const baiRieng = (neo: HTMLElement, em: Em, d: BaiLop | null) => {
    /* Nhận xét vừa lưu có thể nằm cùng dòng với bài: bài chưa ai đổi thì dùng mốc mới của dòng. */
    const mocMoi = (k: Kho) => { const y = k.bai.find((z) => z.id === d!.id); return mocCua([y && y.tenBai === d!.tenBai && ketQuaBai(y) === ketQuaBai(d!) && kieuBai(y) === kieuBai(d!) ? y : d!]); };
    const gui = async (tao: (k: Kho) => Record<string, unknown>) => { const r = await ghi(tao); if (r?.luot) setVua({ o: `hv${em.id}`, luot: [r.luot], n: 1, con: 0 }); };
    setHop({
      neo, sua: !!d, mot: true, tieuDe: `${d ? t('Sửa bài') : t('Thêm bài')} · ${em.fullName}`,
      dau: d ? { ten: d.tenBai ?? '', kieu: kieuBai(d), thang: d.thang ? so(d.thang) : '10', diem: chuGt(gtCua(d, kieuBai(d)), kieuBai(d)) } : NHAP_MOI,
      gui: (x) => gui((k) => ({ viec: 'bai', ...x, ...(d ? { dong: d.id, moc: mocMoi(k) } : { hv: [em.id] }) })),
      ...(d ? { xoa: () => void gui((k) => ({ viec: 'xoa-rieng', dong: d.id, moc: mocMoi(k) })).catch(loiChung) } : {}),
    });
  };
  /* Hộp đang mở mà còn sai thì ở lại, không nhường chỗ cho hộp khác. */
  const moHop = (f: (neo: HTMLElement) => void) => (e: MouseEvent<HTMLElement>) => { if (!hop) f(e.currentTarget); };

  const phim = (e: KeyboardEvent<HTMLElement>) => {
    const x = e.target as HTMLInputElement, diem = x.dataset.d !== undefined;
    if (e.defaultPrevented || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || dangGhepChu(e) || !(diem || x.dataset.nx !== undefined)) return;
    const o = x.closest('td')!;
    /* Đợt 61 (ý 52): Tab ở ô nhận xét xuống thẳng ô nhận xét kế; Shift + Tab vẫn đi qua mọi nút. Hàng cuối: Tab như thường. */
    const tab = !diem && e.key === 'Tab', doc = tab || e.key === 'Enter' || (diem && e.key === 'ArrowDown') ? 1 : diem && e.key === 'ArrowUp' ? -1 : 0;
    if (doc) {
      let k = x.closest('tr');
      const ke = () => k?.cells[o.cellIndex]?.querySelector<HTMLElement>('input, textarea');
      do k = (doc > 0 ? k!.nextElementSibling : k!.previousElementSibling) as HTMLTableRowElement | null; while (k && !ke());
      const y = ke();
      if (tab && !y) return;
      e.preventDefault();
      if (y) y.focus(); else x.blur();
      return;
    }
    const ngang = diem && (e.key === 'ArrowLeft' ? 'previousElementSibling' : e.key === 'ArrowRight' ? 'nextElementSibling' : null);
    if (!ngang || x.selectionStart !== 0 || x.selectionEnd !== x.value.length) return;
    const y = o[ngang]?.querySelector<HTMLElement>('input[data-d]');
    if (y) { e.preventDefault(); y.focus(); }
  };
  /* Tuần trước chỉ hiện ở dòng đang đứng. */
  const vao = (e: FocusEvent<HTMLElement>) => {
    const d = e.target.closest('[data-dong]');
    if (d) sauBam(() => { if (!d.contains(document.activeElement)) return; khung.current?.querySelectorAll('[data-dang]').forEach((x) => { if (x !== d) x.removeAttribute('data-dang'); }); d.setAttribute('data-dang', ''); });
  };

  const n = baiChung.length, phan = [20, ...baiChung.map(() => 14), ems.some((e) => rieng(e.id).length) ? 24 : 18, 36], tong = phan.reduce((a, b) => a + b, 0);
  const rongToiThieu = (s ? 44 : 0) + 170 + n * 104 + 170 + 240;   // bốn bài vừa khung ở 1440
  useEffect(() => {
    const o = new ResizeObserver(([x]) => setVuaKhung(x.contentRect.width >= rongToiThieu));
    o.observe(khung.current!);
    return () => o.disconnect();
  }, [rongToiThieu]);
  const donVi = (b: BaiChung) => (b.kieu === 'diem' ? `/${so(b.thang!)}` : b.kieu === 'band' ? 'Band' : '');
  const cotRong = <colgroup>{s && <col style={{ width: 44 }} />}{phan.map((c, i) => <col key={i} style={i === phan.length - 1 ? undefined : { width: `${((c / tong) * (s ? 96 : 100)).toFixed(2)}%` }} />)}</colgroup>;   // cột cuối nhận phần dư: đặt % cho mọi cột thì trình duyệt nới cả cột ô tích (44 → 58), cột tên xê khi kéo ngang
  /* `noi` = bản nổi của bảng phải kéo ngang: khung kéo ngang giữ đầu cột thật lại, bản nổi dính theo trang và đi theo thanh kéo. */
  const dauCot = (noi = false) => (
    <thead>
      <tr>
        {s && <td className="o" />}
        <th scope="col" className="ten">{t('Học viên')}</th>
        {baiChung.map((b) => {
          const trong = <><span>{b.ten}</span><i>{donVi(b)}</i></>;
          return <th key={b.id} scope="col" className="so">{s ? <button type="button" tabIndex={noi ? -1 : undefined} title={b.ten} aria-haspopup="dialog" onClick={moHop((neo) => suaBai(neo, b))}>{trong}</button> : <div title={b.ten}>{trong}</div>}</th>;
        })}
        <th scope="col" className="rg">{t('Bài riêng')}</th>
        <th scope="col" className="nx">{t('Nhận xét')}</th>
      </tr>
    </thead>
  );
  const theoNgang = () => { if (dauNoi.current) dauNoi.current.scrollLeft = cuon.current!.scrollLeft; };
  const chonLai = () => { donHong(); setVua(null); setTich(new Set()); };
  return (
    <div ref={khung} onFocus={vao}>
      <div className="btd-tren">
        {hoc(datBao)}
        {s && <button type="button" className="btn btd-them" aria-haspopup="dialog" onClick={moHop(themBai)}>{t('+ Bài')}</button>}
      </div>
      <div className="btd-luoi">
        {!vuaKhung && <div ref={dauNoi} className="btd-noi" aria-hidden onScroll={theoNgang}><table className={`btd-g ${s ? 'co-tich' : ''}`} style={{ minWidth: rongToiThieu }}>{cotRong}{dauCot(true)}</table></div>}
        <div ref={cuon} className={`btd-cuon ${vuaKhung ? 'vua' : ''}`} onScroll={theoNgang}>
          <table className={`btd-g ${s ? 'co-tich' : ''}`} style={{ minWidth: rongToiThieu }} onKeyDown={phim}>
            {cotRong}
            {dauCot()}
            <tbody>
              {s && (
                <tr key={`${tich0.join()}:${lamMoi}`} className={`lop ${tich0.length ? 'nhom' : ''}`} data-dong="">
                  <td className="o" />
                  <th scope="row" className="ten">{tich0.length ? <>{t('{n} HV', { n: tich0.length })}<button type="button" className="link-nho" onClick={chonLai}>{t('Bỏ chọn')}</button></> : t('Cả lớp')}</th>
                  {baiChung.map((b) => <OChung key={`${b.id}:${b.kieu}:${b.thang}`} b={b} ghi={(gt) => void ghiChung({ b, gt })} goLai={() => boHong(`d${b.id}`)}>{vuaO(`d${b.id}`)}</OChung>)}
                  <td className="rg"><div>{tich0.length > 0 && <button type="button" className="btd-cong" aria-haspopup="dialog" aria-label={t('Thêm bài cho HV đã chọn')} onClick={moHop(themBai)}>+</button>}</div></td>
                  <td className="nx"><ONxChung ghi={(chu) => void ghiChung({ chu })} goLai={() => boHong('nx')}>{vuaO('nx')}</ONxChung></td>
                </tr>
              )}
              {ems.map((em) => {
                const cuaEm = bai.filter((d) => d.studentId === em.id), cu = truocBai.filter((d) => d.studentId === em.id), chon = tich.has(em.id), can = [...bao].filter(([, x]) => x.hv === em.id && (x.chu || x.trung));
                return (
                  <tr key={em.id} data-dong="" className={chon ? 'tich' : undefined}>
                    {s && <td className="o"><input type="checkbox" checked={chon} aria-label={t('Chọn {ten}', { ten: em.fullName })}
                      onChange={() => { const m = new Set(tich); if (!m.delete(em.id)) m.add(em.id); donHong(); setVua(null); setTich(m); }} /></td>}
                    <th scope="row" className="ten">{tenHv(em)}</th>
                    {baiChung.map((b) => {
                      const gt = gtCua(dongDiem(kho, b.id, em.id), b.kieu);
                      if (!s) return <td key={b.id} className="so doc">{gt === true ? '✓' : gt !== null && <b>{chuGt(gt, b.kieu)}</b>}</td>;
                      return b.kieu === 'khong' ? <OLam key={`${b.id}:khong`} em={em} b={b} da={gt === true} ghi={guiLam(em, b)} />
                        : <ODiem key={`${b.id}:${b.kieu}`} em={em} b={b} gt={gt} gui={guiDiem(em, b)} datBao={datBao} />;
                    })}
                    <td className="rg">
                      <div>
                        {rieng(em.id).map((d) => {
                          const trong = <><span>{d.tenBai ?? t('Không tên')}</span>{ketQuaBai(d) && <b>{ketQuaBai(d)}</b>}</>;
                          return s ? <button key={d.id} type="button" className="btd-vien" aria-haspopup="dialog" title={d.tenBai ?? undefined} onClick={moHop((neo) => baiRieng(neo, em, d))}>{trong}</button>
                            : <span key={d.id} className="btd-vien" title={d.tenBai ?? undefined}>{trong}</span>;
                        })}
                        {s && <button type="button" className="btd-cong" aria-haspopup="dialog" aria-label={t('Thêm bài riêng cho {ten}', { ten: em.fullName })} onClick={moHop((neo) => baiRieng(neo, em, null))}>+</button>}
                      </div>
                    </td>
                    {!s ? <td className="nx doc">{cuaEm.filter((d) => d.nhanXet).map((d) => <ChuDich key={d.id} chu={d.nhanXet!} nguon={{ bang: 'bai_tren_lop', id: d.id, cot: 'nhan_xet' }} />)}</td> : (
                      <td className="nx">
                        <div>
                          <ONhanXet em={em} goc={gopNhanXet(cuaEm)} gui={guiNx(em)} datBao={datBao} />
                          <span className="hs" aria-live="polite">{vua?.o === `hv${em.id}` && <><span className="text-ok" role="img" aria-label={t('Đã lưu')}>✓</span><button type="button" className="link-nho" onClick={() => lui(vua.luot)}>{t('Hoàn tác')}</button></>}</span>
                        </div>
                        {can.map(([khoa, x]) => (x.trung ? <HaiBan key={khoa} {...x.trung} /> : <p key={khoa} className="btd-can" role="alert"><span>{x.chu}</span>{x.nut.map(([nhan, lam]) => <button key={nhan} type="button" className="link-nho" onMouseDown={(e) => e.preventDefault()} onClick={lam}>{nhan}</button>)}</p>))}
                        {cu.length > 0 && <p className="btd-cu"><b>{truocCode}</b> <TomTat ds={cu} ngang /></p>}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      {hop && <HopBai key={`${hop.tieuDe}:${hop.loi ?? ''}`} hop={hop} onDong={(lai) => setHop(lai ?? null)} />}
    </div>
  );
}

type KqLop = { doi: boolean; id?: number | null; noiDung?: string | null; nguoi?: string; luc?: string; moi?: boolean };
/**
 * HỌC ĐẾN ĐÂU (ô của lớp, `PUT /classes/:id/tien-do`): ô luôn mở, rời ô / Enter = lưu, chữ rỗng = xoá, "✓ Đã lưu · Hoàn tác" cạnh ô; lỗi giữ chữ + "Thử lại".
 * N265: gửi kèm mốc bản đang sửa; người khác đã đổi ô → 409, giữ chữ đang gõ, hiện chữ của họ + "Giữ của tôi" · "Dùng bản mới" (Hoàn tác đưa chữ mình lại).
 * Hoàn tác gửi mốc của lần lưu vừa rồi: người khác đã sửa tiếp → chữ cần trả lại nằm trong ô + cùng hộp báo, không đè im lặng.
 */
export function OHoc({ classId, tuan, cot, o, truoc, truocCode, datBao, onDoi }: {
  classId: number; tuan: string; cot: Cot; o: OLop | null; truoc: string | null; truocCode: string; datBao: DatBao; onDoi: (o: OLop | null) => void;
}) {
  const toast = useToast();
  const goc = o?.noiDung ?? '';
  const [chu, setChu] = useState(goc);
  const [dang, setDang] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const [xong, setXong] = useState<{ moc: string | null; cu: OLop | null } | null>(null);
  const [bo, setBo] = useState<string | null>(null);   // chữ mình vừa bỏ khi "Dùng bản mới"
  const [xd, setXd] = useState<{ o: OLop | null; moc: string | null; bao: string } | null>(null);
  const gocCu = useRef(goc), chuNay = useRef(chu), song = useRef(true), hop = useRef<HTMLTextAreaElement>(null);
  chuNay.current = chu;
  /* Bản mới từ máy chủ: chưa gõ gì thì nhận, đang gõ dở thì giữ chữ. */
  useEffect(() => { if (chuNay.current.trim() === gocCu.current) setChu(goc); gocCu.current = goc; }, [goc]);
  const chua = chu.trim() !== goc && !dang;
  useEffect(() => { datBao('hoc', chua ? { hv: 0, chu: '', nut: [] } : null); }, [chua]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { song.current = true; return () => { song.current = false; datBao('hoc', null); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  /** `nen` = bản trên máy chủ mà lần ghi này đè lên (sau xung đột là bản của người kia). Hoàn tác: máy chủ tự trả bản cũ (chữ, người, giờ, từ nhật ký). */
  const ghi = async (noiDung: string, moc: string | null, nen: OLop | null, laHoanTac = false) => {
    setDang(true); setLoi(null);
    try {
      const r = await api.put<KqLop>(`/classes/${classId}/tien-do`, laHoanTac ? { skill: cot.skill, tuan, hoanTac: true, moc } : { skill: cot.skill, tuan, noiDung, moc });
      setXd(null); setBo(null);
      if (laHoanTac) { onDoi(r.id && xong?.cu ? { ...xong.cu, id: r.id } : null); setXong(null); setChu(noiDung); } else if (r.doi) {
        onDoi(r.id ? { id: r.id, skill: cot.skill, noiDung: r.noiDung!, ghiBoi: r.moi ? r.nguoi ?? null : nen?.ghiBoi ?? null, ghiLuc: r.moi ? r.luc! : nen?.ghiLuc ?? r.luc!, suaBoi: r.moi ? null : r.nguoi ?? null, suaLuc: r.moi ? null : r.luc ?? null } : null);
        setXong({ moc: r.noiDung ? r.luc ?? null : null, cu: nen });
        if (chuNay.current.trim() === noiDung.trim()) setChu(r.noiDung ?? '');
      }
    } catch (e: any) {
      const ly = e?.message ?? t('Không lưu được');
      if (!song.current) toast.push('error', `${t('Học đến đâu')}, "${noiDung}": ${ly}`, { ms: 15_000 });
      if (e?.status === 409 && e.details?.xungDot) { setXd({ o: e.details.o ?? null, moc: e.details.moc ?? null, bao: ly }); if (laHoanTac) { setXong(null); setChu(noiDung); } } else setLoi(ly);
    } finally { setDang(false); }
  };
  const luu = () => { if (dang || xd) return; if (chu.trim() === goc) { setLoi(null); return; } void ghi(chu.trim(), o ? o.suaLuc ?? o.ghiLuc : null, o); };
  /* Gõ thêm rồi rời ô lúc đang gửi: gửi tiếp chữ mới. */
  useEffect(() => { if (!dang && !loi && !xd && document.activeElement !== hop.current) luu(); }, [dang]); // eslint-disable-line react-hooks/exhaustive-deps
  const nut = (nhan: string, lam: () => void) => <button type="button" className="link-nho" onMouseDown={(e) => e.preventDefault()} onClick={lam}>{nhan}</button>;
  const dongTruoc = truoc && <p className="btd-cu"><b>{truocCode}</b> {truoc}</p>;
  if (!cot.ghiDuoc) {
    return <div className="btd-hoc" data-dong=""><div><b>{t('Học đến đâu')}</b><span className="min-w-0">{o ? <ChuDich chu={o.noiDung} nguon={{ bang: 'tien_do_lop', id: o.id, cot: 'noi_dung' }} /> : <span className="text-[color:var(--text-faint)]">–</span>}</span></div></div>;
  }
  return (
    <div className="btd-hoc" data-dong="">
      <div>
        <b>{t('Học đến đâu')}</b>
        <textarea ref={hop} rows={1} maxLength={BAI_LOP_NHAN_XET_TOI_DA} value={chu} placeholder={t('Ghi cho cả lớp')} aria-label={t('Học đến đâu · {kn}', { kn: cot.nhan })} aria-invalid={!!loi || undefined}
          title={o ? `${o.suaBoi ?? o.ghiBoi ?? O_TRONG}` : undefined} onChange={(e) => { setChu(e.target.value); setXong(null); }} onBlur={luu}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !dangGhepChu(e)) { e.preventDefault(); e.currentTarget.blur(); } }} />
        <span className="btd-bao" aria-live="polite">
          {xong && !dang && <><span className="text-ok">✓ {t('Đã lưu')}</span>{nut(t('Hoàn tác'), () => void ghi(xong.cu?.noiDung ?? '', xong.moc, null, true))}</>}
          {bo !== null && <><span>{t('Đã bỏ chữ của bạn')}</span>{nut(t('Hoàn tác'), () => { setChu(bo); setBo(null); hop.current?.focus(); })}</>}
        </span>
      </div>
      {xd ? (
        <HaiBan bao={xd.bao} kia={xd.o?.noiDung ?? null} onGiu={() => void ghi(chu.trim(), xd.moc, xd.o)}
          onDung={() => { setBo(chu); setChu(xd.o?.noiDung ?? ''); gocCu.current = xd.o?.noiDung ?? ''; onDoi(xd.o); setXd(null); }} />
      ) : loi && <p className="btd-can" role="alert"><span>{loi}</span>{nut(t('Thử lại'), luu)}</p>}
      {dongTruoc}
    </div>
  );
}
