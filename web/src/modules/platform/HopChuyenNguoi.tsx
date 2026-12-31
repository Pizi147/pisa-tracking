import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  CHUA_CHON, chiaCua, coChia, conThieu, dangXem, dayDuoc, demNguoi, khoaLopHv, khoaPhan, ngay, nguoiHv, nguoiNhan, nguoiPhan, nguoiViec, nhanDuocHv, tenMonNgan, tinhSeGiao, tinhViec, viecTheoTen, xepViecSeGiao,
  type Chia, type ChonChuyen, type DaLuu, type DongViecChuyen, type LopHvChuyen, type XemChuyen,
} from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { api, invalidate, invalidateGop } from '../../lib/api.ts';
import { KhungPanel } from '../../ui/KhungPanel.tsx';
import { useKhoaGiay } from '../../ui/khoaGiay.ts';
import { ChonNguoi, type NguoiTrongDs } from '../../ui/PeoplePicker.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { chuVaiNguoi } from '../../ui/HopGiaoViec.tsx';
import { NutXemThem } from '../../ui/PhanTrang.tsx';

export type CuaChuyen = 'xoa' | 'vai' | 'tvv' | 'gv';
/** Lưu thật. Ném lỗi thì hộp ở lại, giữ lựa chọn. */
export type LuuChuyen = (chia: Chia, bao: boolean) => Promise<void>;
const LOP_DAU = 8;
const CHUA_CO = 'Chưa có người', CHUNG = 'Head hoặc Lead TVV nhận';
/** Nhãn của bảng "sang ai" không phải tên người. */
const KHONG_TEN = new Set([CHUA_CO, 'Head làm thay', 'Chờ người mới', 'Người cùng vai', 'GV của lớp', CHUNG, 'Dừng', 'Như cũ']);

const IcMo = () => <svg viewBox="0 0 16 16" aria-hidden width="16" height="16" className="fill-none stroke-current" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"><path d="M4 6l4 4 4-4" /></svg>;

/** Một ô người nhận. `rieng`: chọn riêng cho ô này (tô nền); không thì đang theo người chung hoặc theo lớp (chữ nhạt), ✕ mở lại ô chọn. */
function ONhan({ u, ten, ds, trong, nhan, rieng, canh, xoa, tom, onChon }: {
  u: number | null; ten?: string; ds: NguoiTrongDs[]; trong: string; nhan: string; rieng: boolean; canh?: boolean; /** ✕ bỏ người ở ô này. */ xoa: boolean;
  /** Lớp có HV sang nhiều người: tóm tắt thay tên. */ tom?: ReactNode; onChon: (id: number | null) => void;
}) {
  const [mo, setMo] = useState(false);
  if (!ds.length) return <span className={`nn-chu ${canh ? 'text-soon' : 'mo'}`}>{trong}</span>;
  if (tom && !mo) return (
    <span className="nn-o rieng"><button type="button" className="oc gon bam nn-tom" aria-haspopup="listbox" aria-label={nhan} onClick={() => setMo(true)}>
      <span className="nn-tom-chu">{tom}</span><span className="mui-xuong" aria-hidden><IcMo /></span>
    </button></span>
  );
  return (
    <span className={`nn-o ${u === null ? (canh ? 'canh' : '') : rieng ? 'rieng' : 'theo'}`}>
      <ChonNguoi key={tom ? 'tom' : 'o'} nhom="nhan_vien" choToi={false} choNgoai={false} gon ds={ds} xBo={xoa} tuMo={!!tom} ariaLabel={nhan} macDinhTrong={trong} placeholder={t('Gõ tên')}
        value={u === null || tom ? null : { kieu: 'tai_khoan', id: u, ten: ten ?? '' }} onBlur={() => setMo(false)}
        onChange={(v) => { onChon(v?.kieu === 'tai_khoan' ? v.id : null); setMo(false); }} />
    </span>
  );
}

/** Nút lưu khoá 5 giây; `key` ở nơi gọi đổi thì đếm lại. */
function NutLuu({ khoa, tat, chu, dang, nguy, onBam }: { khoa: boolean; tat: boolean; chu: string; dang: boolean; nguy: boolean; onBam: () => void }) {
  const con = useKhoaGiay(khoa);
  return <button type="button" className={`btn ${nguy ? 'btn-danger' : 'btn-primary'} nut-khoa-giay min-h-[44px] sm:min-h-0`} disabled={tat || dang || con > 0} onClick={onBam}>
    {dang ? t('Đang lưu…') : chu}{con > 0 && !dang && !tat ? ` · ${con}s` : ''}</button>;
}

/** Việc đang giữ, Case, PA: loại · số · quá hạn · ai nhận. */
function DongViec({ v, chon }: { v: DongViecChuyen; chon?: ReactNode }) {
  const ten = (ai: string) => <span className={ai === CHUA_CO || ai === 'Chờ người mới' ? 'text-soon' : KHONG_TEN.has(ai) ? 'mo' : undefined}>{dich(ai)}</span>;
  return (
    <div className="nn-r" role="row">
      <b role="cell">{dich(v.nhan)}</b><span role="cell" className="so">{v.so}</span><span role="cell" className={`so ${v.tre ? 'text-late' : 'mo'}`}>{v.tre || ''}</span>
      <span role="cell">{chon ?? <span className="nn-chu">{v.den.length === 1 ? ten(v.den[0].ai) : v.den.map((g) => <span key={g.ai} className="nn-chia"><b>{g.so}</b> {ten(g.ai)}</span>)}</span>}</span>
    </div>
  );
}

/**
 * Hộp chuyển HV, lớp, việc của một người (Đợt 77e, N585 ý 10, khung `thiet-ke/v80/nguoi-nghi.html`): xoá tài khoản, gỡ vai, đổi TVV, thay GV cùng dùng.
 * Máy chủ đọc một lần lúc mở (`viecGiu.ts`, chỉ đọc); đổi lựa chọn thì bảng việc tính ngay ở đây (`tinhViec`). Lưu bị từ chối vì danh sách vừa đổi thì đọc lại, giữ lựa chọn.
 */
export function HopChuyenNguoi({ userId, cua, roles, san = null, an, onDong, luu }: {
  userId: number; cua: CuaChuyen; /** `vai`: vai sau khi lưu. */ roles?: { role: string; branches: string[] }[]; /** Bản nơi gọi vừa đọc. */ san?: XemChuyen | null;
  an?: boolean; onDong: () => void; luu: LuuChuyen;
}) {
  const [x, setX] = useState<XemChuyen | null>(san);
  const [c, setC] = useState<ChonChuyen>(CHUA_CHON);
  const [loi, setLoi] = useState<any>(null);
  /** Lần lưu bị từ chối: ở lại tới khi chọn lại hoặc lưu lại. */
  const [loiLuu, setLoiLuu] = useState<any>(null);
  const [tick, setTick] = useState<ReadonlySet<number>>(new Set());
  const [moLop, setMoLop] = useState<ReadonlySet<string>>(new Set());
  const [het, setHet] = useState(false);
  const [bao, setBao] = useState(true);
  const [dang, setDang] = useState(false);
  const [tinh, setTinh] = useState(false);
  const chia = useMemo<Chia>(() => (x ? chiaCua(x, c) : { hv: [], phan: [], viec: null }), [x, c]);
  const viec = useMemo(() => (x ? tinhViec(x, chia) : null), [x, chia]), seGiao = useMemo(() => (x ? tinhSeGiao(x, chia, cua === 'xoa' || cua === 'vai') : []), [x, chia, cua]);
  const lan = useRef(0);
  const doc = () => {
    const l = ++lan.current;
    setTinh(true); setLoi(null);
    api.post<XemChuyen>(`/chuyen-nguoi/${userId}/xem`, { cua, ...(roles ? { roles } : {}) })
      .then((d) => { if (l === lan.current) setX(d); }, (e) => { if (l === lan.current) setLoi(e); })
      .finally(() => { if (l === lan.current) setTinh(false); });
  };
  useEffect(() => { if (!san) doc(); return () => { lan.current++; }; }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  const doi = cua === 'tvv' || cua === 'gv', xoa = cua === 'xoa';
  const tieuDe = xoa ? t('Xoá tài khoản') : cua === 'vai' ? (roles?.length ? t('Đổi vai') : t('Gỡ vai')) : cua === 'tvv' ? t('Đổi TVV') : t('Thay GV');
  if (!x || !viec) return (
    <KhungPanel tieuDe={tieuDe} longTrong an={an} onDong={onDong}>
      <div className="pt-3">{loi ? <ErrorState message={loi.message} hint={loi.hint} status={loi.status} onRetry={doc} /> : <Skeleton rows={6} />}</div>
    </KhungPanel>
  );

  const phuTvv = (n: XemChuyen['tvv'][number]) => t('{n} HV', { n: n.hv });
  const phuGv = (n: XemChuyen['gv'][number]) => [n.kn.map((k) => tenMonNgan('FT', k)).join(' '), t('{n} lớp', { n: n.lop })].filter(Boolean).join(' · ');
  const nhanVien = new Map<number, string>([...x.nguoi, ...x.gv, ...x.tvv].map((n) => [n.id, n.ten])), ten = (u: number | null) => (u === null ? undefined : nhanVien.get(u));
  const dsChung: NguoiTrongDs[] = [...new Map([...x.gv.map((n) => ({ id: n.id, ten: n.ten, phu: phuGv(n) })), ...x.tvv.map((n) => ({ id: n.id, ten: n.ten, phu: phuTvv(n) }))].map((n) => [n.id, n])).values()];
  const dsHv = (em: LopHvChuyen['em'], giu: boolean): NguoiTrongDs[] => [...x.tvv.filter((n) => em.every((e) => nhanDuocHv(n, e))).map((n) => ({ id: n.id, ten: n.ten, phu: phuTvv(n) })),
    ...(giu && doi ? [{ id: x.id, ten: x.ten, phu: t('giữ như cũ') }] : [])];
  const giao = coChia(chia), thieu = conThieu(x, chia), chonGi = !!(c.tat || c.viec || Object.keys(c.lop).length + Object.keys(c.phan).length + Object.keys(c.em).length);
  const rong = !x.lopHv.length && !x.lopGv.length && !x.viec.ds.length && !x.viec.casePa.length;
  const soHv = x.lopHv.reduce((n, l) => n + l.em.length, 0), soPhan = x.lopGv.reduce((n, l) => n + l.o.length, 0), viecHv = new Map(x.viec.theoHv);
  const trongHv = doi ? t('Như cũ') : t('Không còn TVV'), dangSua = (moi: Partial<ChonChuyen>) => { setLoiLuu(null); setC((s) => ({ ...s, ...moi })); };
  /** ✕ ở ô đang chọn riêng thì về theo người chung; ở ô đang theo người chung thì để trống. */
  const sua = (r: Record<string, number | null>, k: string, u: number | null) => { const n = { ...r }; if (u === null && r[k] != null && c.tat) delete n[k]; else if (u === c.tat) delete n[k]; else n[k] = u; return n; };
  const boEm = (ids: number[]) => { const em = { ...c.em }; for (const id of ids) delete em[id]; return em; };
  const lat = <T,>(s: ReadonlySet<T>, v: T) => { const n = new Set(s); if (!n.delete(v)) n.add(v); return n; };

  const lopHien = het ? x.lopHv : x.lopHv.slice(0, LOP_DAU);
  const hangLop = (l: LopHvChuyen) => {
    const k = khoaLopHv(l), co = k in c.lop && c.lop[k] !== null, chung = k in c.lop ? c.lop[k] : c.tat, coRieng = l.em.some((e) => c.em[e.id] !== undefined), mo = moLop.has(k), ma = l.code ?? t('Chưa xếp lớp');
    const nhan = l.em.map((e) => nguoiHv(x, c, l, e)), dem = demNguoi(nhan), tom = coRieng || dem.length > 1;
    const tick1 = l.em.filter((e) => tick.has(e.id)), cot = `nn-hv-${k}`;
    return (
      <div key={k} role="rowgroup">
        <div className="nn-r" role="row">
          <span role="cell"><b>{ma}</b></span>
          <span role="cell" className="so">{l.em.length > 1 && x.tvv.length > 0
            ? <button type="button" className="nn-mo-hv" aria-expanded={mo} aria-controls={cot} onClick={() => setMoLop(lat(moLop, k))}>{t('{n} HV', { n: l.em.length })}<IcMo /></button> : t('{n} HV', { n: l.em.length })}</span>
          <span role="cell"><ONhan u={dem.length === 1 ? dem[0][0] : null} ten={ten(chung)} ds={dsHv(l.em, false)} trong={trongHv} nhan={t('{lop}: TVV mới', { lop: ma })} rieng={co} canh={!doi} xoa
            tom={tom ? dem.map(([u, n]) => <span key={u ?? 0}>{t('{n} HV', { n })} → {u === null ? <i className={doi ? '' : 'text-soon'}>{doi ? t('như cũ') : t('chưa có người')}</i> : <b>{ten(u)}</b>}</span>) : undefined}
            onChon={(u) => dangSua({ lop: sua(c.lop, k, u) })} /></span>
        </div>
        {mo && (
          <div id={cot} className="nn-hv" role="group" aria-label={t('HV lớp {lop}', { lop: ma })}>
            <div className="nn-hv-dau">
              <label><input type="checkbox" checked={tick1.length === l.em.length} onChange={() => { const n = new Set(tick); for (const e of l.em) if (tick1.length === l.em.length) n.delete(e.id); else n.add(e.id); setTick(n); }} />
                <span>{tick1.length ? t('{n} HV đã chọn', { n: tick1.length }) : t('Chọn tất cả')}</span></label>
              <span className="nn-hv-ai">{tick1.length > 0
                ? <ONhan u={null} ds={dsHv(tick1, true)} trong={t('Chọn người nhận')} nhan={t('Người nhận của {n} HV đã chọn', { n: tick1.length })} rieng xoa={false}
                    onChon={(u) => { if (u === null) return; dangSua({ em: { ...c.em, ...Object.fromEntries(tick1.map((e) => [e.id, u])) } }); setTick(new Set([...tick].filter((id) => !tick1.some((e) => e.id === id)))); }} />
                : coRieng && <button type="button" className="link lh-link" onClick={() => dangSua({ em: boEm(l.em.map((e) => e.id)) })}>{t('Về theo lớp')}</button>}</span>
            </div>
            {l.em.map((e, i) => {
              const r = c.em[e.id], n = viecHv.get(e.id);
              return (
                <div key={e.id} className="nn-hv-r">
                  <label><input type="checkbox" checked={tick.has(e.id)} onChange={() => setTick(lat(tick, e.id))} /><span className="ten-hv">{e.ten}</span></label>
                  <span className="mo">{n ? t('{n} việc', { n }) : ''}</span>
                  <ONhan u={r === x.id ? x.id : nhan[i]} ten={r === x.id ? x.ten : ten(nhan[i])} ds={dsHv([e], true)} trong={trongHv} nhan={t('{ten}: TVV mới', { ten: e.ten })} rieng={r !== undefined} canh={!doi} xoa={r !== undefined}
                    onChon={(u) => dangSua({ em: u === null ? boEm([e.id]) : { ...c.em, [e.id]: u } })} />
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };
  const con = (n: number, chu: string) => chonGi && n > 0 && <em className={doi ? 'nhat' : ''}>{chu}</em>;
  const coViec = viec.loai.length + viec.casePa.length > 0;

  /* Chân hộp: ai nhận bao nhiêu, còn thiếu gì. */
  const theoTen = viecTheoTen(viec), nhanHv = new Map(demNguoi(chia.hv.map(([, u]) => u))), nhanPhan = new Map(demNguoi(chia.phan.map(([, , u]) => u)));
  const nhan = [...new Set([...nhanHv.keys(), ...nhanPhan.keys(), chia.viec])].filter((u): u is number => u !== null);
  const tenNhan = new Set(nhan.map((u) => ten(u)!));
  /* Người khác nhận theo luật (GV đang dạy lớp, Head): chỉ là cảnh báo khi còn HV, phần chưa chọn ai. */
  const khac = doi ? [] : [...theoTen].filter(([ai]) => !tenNhan.has(ai) && (ai === CHUA_CO || ai === CHUNG || !KHONG_TEN.has(ai))), canh = !nhan.length || !!(thieu.hv || thieu.phan);
  const sot = [
    !doi && thieu.hv && t('{n} HV, {m} lớp chưa có TVV', { n: thieu.hv, m: thieu.lopHv }), !doi && thieu.phan && t('{n} phần ở {m} lớp chưa có GV', { n: thieu.phan, m: thieu.lopGv }),
    ...khac.filter(([ai]) => canh || ai === CHUA_CO || ai === CHUNG).map(([ai, n]) => (ai === CHUA_CO ? t('{n} việc chưa có người', { n }) : ai === CHUNG ? t('{n} việc Head hoặc Lead TVV nhận', { n }) : t('{n} việc về {ten}', { n, ten: ai }))),
  ].filter(Boolean).join(' · ');
  const giaoViec = giao || (bao && seGiao.length > 0);
  const chuLuu = xoa ? (giaoViec ? t('Xoá và giao việc') : t('Xoá tài khoản')) : giao || (bao && !doi && seGiao.length > 0) ? t('Lưu và giao việc') : t('Lưu');
  const bam = async () => {
    if (dang) return;
    setDang(true); setLoiLuu(null);
    /* 409: danh sách vừa đổi; 400: người nhận vừa nghỉ, hoặc sai luật. Đọc lại danh sách, lựa chọn ở `c` vẫn giữ. */
    try { await luu(doi ? chia : { ...chia, xem: dangXem(x) }, bao); } catch (e: any) { if (!e?.huy) setLoiLuu(e); setDang(false); if (e?.status === 409 || e?.status === 400) doc(); }
  };

  return (
    <KhungPanel tieuDe={tieuDe} phu={[x.ten, ...(doi ? [] : [x.vai.map((v) => dich(v)).join(', ')]), x.chiNhanh.join(', ')].filter(Boolean).join(' · ')} longTrong an={an} onDong={onDong}
      chan={{
        daSua: chonGi, chiChon: true,
        dongTren: (nhan.length > 0 || sot || loi || loiLuu) ? (
          <div className="nn-chan">
            {nhan.length > 0 && <p className="nn-tong" role="status">{nhan.map((u) => <span key={u}><b>{ten(u)}</b> {[nhanHv.get(u) && t('{n} HV', { n: nhanHv.get(u)! }), nhanPhan.get(u) && t('{n} phần', { n: nhanPhan.get(u)! }),
              theoTen.get(ten(u)!) && t('{n} việc', { n: theoTen.get(ten(u)!)! })].filter(Boolean).join(', ')}</span>)}
              {!canh && khac.filter(([ai]) => ai !== CHUA_CO && ai !== CHUNG).map(([ai, n]) => <span key={ai}><b>{ai}</b> {t('{n} việc', { n })}</span>)}</p>}
            {sot && <p className="nn-thieu" role="status">{sot}</p>}
            {(loiLuu ?? loi) && <p className="nn-loi" role="alert">{(loiLuu ?? loi).message}</p>}
          </div>
        ) : undefined,
        chinh: <NutLuu key={giao ? 'chon' : 'trong'} khoa={!x.chan && !rong && (cua === 'gv' ? giao && bao : !doi || giao)} tat={!!x.chan || (doi && !giao)} dang={dang} nguy={xoa} chu={chuLuu} onBam={() => void bam()} />,
      }}>
      {x.chan ? <p className="m-0 pt-4 text-sm text-late">{dich(x.chan)}</p> : (
        <div className="nn" aria-busy={tinh || undefined}>
          {rong ? <p className="nn-rong">{t('Không giữ HV, lớp, việc nào.')}</p> : dsChung.length > 0 ? (
            <div className="nn-tat">
              <span className="nn-nhan">{t('Người thay cho tất cả')}</span>
              <ChonNguoi nhom="nhan_vien" choToi={false} choNgoai={false} xBo ds={dsChung} ariaLabel={t('Người thay cho tất cả')} macDinhTrong={t('Gõ tên')} placeholder={t('Gõ tên')}
                value={c.tat === null ? null : { kieu: 'tai_khoan', id: c.tat, ten: ten(c.tat) ?? '' }} onChange={(v) => dangSua({ tat: v?.kieu === 'tai_khoan' ? v.id : null })} />
            </div>
          ) : soHv + soPhan > 0 && <p className="nn-rong">{soHv ? t('Không có TVV, Lead TVV khác ở chi nhánh này') : t('Không có GV khác ở chi nhánh này')}</p>}
          {soHv > 0 && (
            <section className="nn-khoi">
              <h3><b>{t('HV')}</b><span>{soHv} · {t('{n} lớp', { n: x.lopHv.length })}</span>{con(thieu.hv, doi ? t('còn {n} HV như cũ', { n: thieu.hv }) : t('còn {n} HV chưa có người', { n: thieu.hv }))}</h3>
              <div className="nn-b theo-hv" role="table" aria-label={t('HV theo lớp')}>
                <div className="nn-h" role="row"><span role="columnheader">{t('Lớp')}</span><span role="columnheader">{t('HV')}</span><span role="columnheader">{t('TVV mới')}</span></div>
                {lopHien.map(hangLop)}
              </div>
              {x.lopHv.length > LOP_DAU && <NutXemThem n={x.lopHv.length - LOP_DAU} mo={het} donVi={t('lớp')} onBam={() => setHet((v) => !v)} />}
            </section>
          )}
          {soPhan > 0 && (
            <section className="nn-khoi">
              <h3><b>{t('Lớp')}</b><span>{t('{n} lớp', { n: x.lopGv.length })} · {t('{n} phần', { n: soPhan })}</span>{con(thieu.phan, doi ? t('còn {n} phần như cũ', { n: thieu.phan }) : t('còn {n} phần chưa có người', { n: thieu.phan }))}</h3>
              <div className="nn-b theo-lop" role="table" aria-label={t('Lớp đang giữ')}>
                <div className="nn-h" role="row"><span role="columnheader">{t('Lớp')}</span><span role="columnheader">{t('Phần')}</span><span role="columnheader">{t('GV mới')}</span></div>
                {x.lopGv.flatMap((l) => l.o.map((o, i) => {
                  const k = khoaPhan(l, o), u = nguoiPhan(x, c, l, o);
                  const ds = x.gv.filter((n) => n.cn === l.cn).map((n) => ({ id: n.id, ten: n.ten, phu: phuGv(n), ...(dayDuoc(n, o) ? {} : { tat: t('không dạy {mon}', { mon: o.nhan }) }) })).sort((a, b) => Number(!!a.tat) - Number(!!b.tat));
                  return (
                    <div key={k} className={`nn-r ${i ? 'noi' : ''}`} role="row">
                      <span role="cell">{i ? <span className="sr-only">{l.code}</span> : <b>{l.code}</b>}</span><span role="cell" className="so">{o.nhan}</span>
                      <span role="cell"><ONhan u={u} ten={ten(u)} ds={ds} trong={doi ? t('Như cũ') : o.khoa === 'gvcn' ? t('Chưa có GVCN') : t('Chưa có GV {mon}', { mon: o.nhan })} nhan={t('{lop} {mon}: GV mới', { lop: l.code, mon: o.nhan })}
                        rieng={k in c.phan} canh={!doi} xoa onChon={(v) => dangSua({ phan: sua(c.phan, k, v) })} /></span>
                    </div>
                  );
                }))}
              </div>
            </section>
          )}
          {coViec && (
            <section className={`nn-khoi ${tinh ? 'dang-tai-lai' : ''}`}>
              <h3><b>{t('Việc đang giữ')}</b><span>{viec.tong || ''}</span></h3>
              <div className="nn-b viec" role="table" aria-label={t('Việc đang giữ')}>
                <div className="nn-h" role="row"><span role="columnheader">{t('Loại việc')}</span><span role="columnheader">{t('Việc')}</span><span role="columnheader">{t('Quá hạn')}</span><span role="columnheader">{t('Người nhận')}</span></div>
                {[...viec.loai, ...viec.casePa].map((v) => {
                  const u = nguoiViec(x, c);
                  return <DongViec key={v.nhan} v={v} chon={v.rieng && x.nguoi.length > 0 ? <ONhan u={u} ten={ten(u)} ds={x.nguoi.map((n) => ({ id: n.id, ten: n.ten }))} trong={v.den.map((g) => dich(g.ai)).join(', ')}
                    nhan={t('{viec}: người nhận', { viec: dich(v.nhan) })} rieng={c.viec !== undefined} xoa canh={v.den.some((g) => g.ai === CHUA_CO)} onChon={(id) => { setLoiLuu(null); setC(({ viec: cu, ...s }) => (id === s.tat || (id === null && cu != null && s.tat) ? s : { ...s, viec: id })); }} /> : undefined} />;
                })}
              </div>
            </section>
          )}
          {seGiao.length > 0 && (
            <section className={`nn-khoi ${tinh ? 'dang-tai-lai' : ''}`}>
              <h3><b>{t('Việc sẽ giao')}</b><label className="nn-tich"><input type="checkbox" checked={bao} onChange={(e) => setBao(e.target.checked)} />{t('Giao việc')}</label></h3>
              {bao && (
                <div className="nn-b giao" role="table" aria-label={t('Việc sẽ giao')}>
                  <div className="nn-h" role="row"><span role="columnheader">{t('Việc')}</span><span role="columnheader">{t('Người nhận')}</span><span role="columnheader">{t('Hạn')}</span></div>
                  {xepViecSeGiao(seGiao).map((v) => (
                    <div key={`${v.viec}|${v.vai}|${v.han}`} className="nn-r" role="row"><b role="cell">{dich(v.viec)}</b>
                      <span role="cell">{nguoiNhan(v).map((n) => <span key={`${n.vai}|${n.ten}`} className="ng">{n.vai && <span className="mo">{dich(chuVaiNguoi(n.vai))} </span>}{dich(n.ten)}</span>)}</span><span role="cell" className="so">{ngay(v.han)}</span></div>
                  ))}
                </div>
              )}
            </section>
          )}
          {xoa && <section className="nn-khoi cuoi"><h3><b>{t('Khi xoá')}</b></h3><p>{t('Khoá đăng nhập, ẩn khỏi danh sách; lịch sử vẫn giữ tên. Khôi phục được ở Tài khoản › Đã xoá.')}</p></section>}
        </div>
      )}
    </KhungPanel>
  );
}

/** Câu báo xong, theo số máy chủ đã ghi. */
export const cauLuu = (d: DaLuu | undefined): string => {
  if (!d) return '';
  const gi = [d.hv && t('{n} HV', { n: d.hv }), d.phan && t('{n} phần', { n: d.phan })].filter(Boolean).join(', ');
  return [gi && t('{gi} sang {ai}', { gi, ai: d.ten ?? t('{n} người', { n: d.nguoi }) }), d.hvTrong && t('{n} HV chưa có TVV', { n: d.hvTrong }), d.phanTrong && t('{n} phần chưa có GV', { n: d.phanTrong })].filter(Boolean).join(' · ');
};
/** Phần ở lại người nhận sau khi Hoàn tác: đã có người đổi tiếp, hoặc người cũ hết vai ở chi nhánh đó. */
export const chuGiuLai = (r: { giuHv?: number; giuLop?: string[]; cau?: string[] }): string[] => [
  r.giuHv ? t('{n} HV đã đổi tiếp, giữ nguyên', { n: r.giuHv }) : '', r.giuLop?.length ? t('{lop} đã đổi tiếp, giữ nguyên', { lop: r.giuLop.join(', ') }) : '', ...(r.cau ?? []).map((x) => dich(x))].filter(Boolean);
/** Đổi TVV của nhiều HV, thay một GV ở nhiều lớp: người cũ vẫn làm. */
export function HopDoiNguoi({ userId, cua, onDong, onXong }: { userId: number; cua: 'tvv' | 'gv'; onDong: () => void; onXong: () => void }) {
  const toast = useToast();
  const lamMoi = () => { invalidate('/hoc-vien-lop'); invalidateGop('/my-work', '/classes', '/students'); onXong(); };
  return <HopChuyenNguoi userId={userId} cua={cua} onDong={onDong} luu={async (chia, bao) => {
    const goc = `/chuyen-nguoi/${userId}`;
    const kq = await (cua === 'tvv' ? api.post<{ nhatKyId: number; dem?: DaLuu }>(`${goc}/doi-tvv`, { hv: chia.hv }) : api.post<{ nhatKyId: number; dem?: DaLuu }>(`${goc}/thay-gv`, { phan: chia.phan, baoDoi: bao }));
    lamMoi(); onDong();
    toast.hoanTac(`${cua === 'tvv' ? t('Đã đổi TVV') : t('Đã thay GV')} · ${cauLuu(kq.dem)}`, () => {
      api.post<{ giu: number; lop: string[]; cau: string[] }>(`${goc}/hoan-tac`, { nhatKyId: kq.nhatKyId }).then((r) => {
        lamMoi();
        toast.push('ok', [t('Đã hoàn tác'), ...chuGiuLai({ giuHv: r.giu, giuLop: r.lop, cau: r.cau })].join(' · '));
      }, (e: any) => toast.push('error', e?.message ?? t('Không hoàn tác được')));
    }, { key: `thay-nguoi:${userId}` });
  }} />;
}
