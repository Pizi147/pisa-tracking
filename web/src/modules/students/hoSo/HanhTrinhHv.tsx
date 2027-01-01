import { useState, type ReactNode } from 'react';
import { lopMuc } from '../../../ui/TyLe.tsx';
import { BadgeMo, CaseMo } from '../../../ui/Nhan.tsx';
import { chuPhanTram, chiaGiaiDoan, fmtBand, ngayNgan, tuanLich, type BuocMoc, type DongBai, type MocHv, type PhieuChuyen, type SuKienHv } from '@shared/domain/index.ts';
import { dich, dichDu, t } from '@shared/i18n/index.ts';
import { useApi } from '../../../lib/useApi.ts';
import { MuiChev, MuiTenMo } from '../../../ui/HangNhom.tsx';
import { Empty, ErrorState, Skeleton } from '../../../ui/ui.tsx';
import { Dau, LOP } from '../../yThuc/KhoiTuyen.tsx';
import { moDuocBuoc } from '../../yThuc/viecCuaBuoc.ts';
import type { MtThem } from './HopMtThem.tsx';
import { mocDuong, type LoTrinhMoc, type LuotMoc, type Moc } from './DuongToiTarget.tsx';

/**
 * TAB HÀNH TRÌNH (Đợt 43a, khung v75 màn 6 `veHanh`): một lộ trình, mới ở trên, mỗi giai đoạn mở đầu bằng một MT / Test. Mốc bấm chữ thì mở khung sẵn có, bấm mũi thì xổ bước
 * ngay dưới (0 request). Điểm đọc từ hồ sơ đã nạp, sự kiện từ `/students/:id/su-kien` (máy chủ lọc quyền: BPXL chỉ có tên và ngày SOS).
 */
type Mo = {
  /** Mở việc của một bước, tuyến SOS, lần xử lý, tình hình, việc tay; null = người xem không mở được. */ buoc: (v: { loai: string; id: number }) => (() => void) | null;
  kase: (id: number) => void; yThuc: () => void; luot: (m: Pick<Moc, 'id' | 'ten'>) => void; banGiao: (loai: 'hv' | 'gv', id: number) => void; phieu: (x: PhieuChuyen) => void;
};

const BaiDaLam = ({ ds }: { ds: readonly DongBai[] }) => <ul className="hs-ht-bai" aria-label={t('Bài đã làm')}>{ds.map((x, i) => <li key={i}><span>{x.bai}</span><b>{x.kq}</b></li>)}</ul>;

function DongBuoc({ b, mo }: { b: BuocMoc; mo: Mo }) {
  const v = b.viec, bam = !v ? null : v.loai === 'case' ? () => mo.kase(v.id) : moDuocBuoc(b) ? mo.buoc({ ...v, han: b.han, gio: b.gio, ten: b.ten, nguoi: b.nguoi } as { loai: string; id: number }) : null;
  const ten = dich(b.ten), nguoi = b.laToi ? t('Bạn') : b.nguoi, ngay = b.ngay ?? b.han;
  return <>
    <li className={`tb ${LOP[b.trangThai]}`}><Dau tt={b.trangThai} />
      <span className="tb-ten">{bam ? <button type="button" className="tb-lk" onClick={bam}>{ten}</button> : ten}</span>
      <span className="tb-ng">{b.laToi ? <span className="ban">{nguoi}</span> : nguoi}</span><span className="tb-ct">{b.chiTiet && dich(b.chiTiet)}</span><span className="tb-ngay">{ngay && ngayNgan(ngay)}</span><span /></li>
    {b.bai && <li className="hs-ht-lb"><BaiDaLam ds={b.bai} /></li>}
  </>;
}

function DongMoc({ m, mo }: { m: MocHv; mo: Mo }) {
  const [xo, setXo] = useState(false), g = m.banGiao, x = m.mo;
  const docBg = g?.doc ? () => mo.banGiao(g.loai, g.id) : null;
  const bam = m.loai === 'vi_pham_cho' ? mo.yThuc : g ? docBg : m.chuyen ? () => mo.phieu(m.chuyen!) : !x ? null : x.loai === 'case' ? () => mo.kase(x.id) : mo.buoc(x);
  const ten = dich(m.ten), chu = <><b>{ten}</b>{m.phu && <span>{m.loai === 'doi_gv' ? dich(m.phu) : dichDu(m.phu)}</span>}</>;
  const ttBg = g && <>{t('Bàn giao')} <b className={g.du ? 'text-ok' : 'text-soon'}>{g.du ? t('✓ Đã đủ') : g.cho.length ? t('Còn chờ {ten}', { ten: g.cho.join(', ') }) : t('Chưa đủ')}</b></>;
  return (
    <li className={`hs-mh${m.dang ? ' dang' : ''}`}><em>{ngayNgan(m.ngay)}</em><i aria-hidden />
      <div className="hs-mh-h">
        {bam ? <button type="button" className="hs-mh-t" onClick={bam}>{chu}</button> : <span className="hs-mh-t">{chu}</span>}
        {m.dang && (m.loai === 'sos' || m.loai === 'case') && <CaseMo />}
        {(m.buoc?.length || m.bai) && <MuiTenMo nho mo={xo} onMo={() => setXo(!xo)} nhan={ten} doc={xo ? t('Thu gọn {ten}', { ten }) : t('Mở {ten}', { ten })} />}
      </div>
      {ttBg && (docBg ? <button type="button" className="hs-mh-bg" onClick={docBg}>{ttBg}</button> : <span className="hs-mh-bg">{ttBg}</span>)}
      {xo && <div className="hs-mh-than">{m.buoc?.length ? <ul className="tn-ds">{m.buoc.map((b) => <DongBuoc key={b.khoa} b={b} mo={mo} />)}</ul> : null}{m.bai && <BaiDaLam ds={m.bai} />}</div>}
    </li>
  );
}

/** Các mốc của một giai đoạn, rồi "Sự kiện khác · n" gập. */
function CacMoc({ moc, khac, mo, homNay }: SuKienHv & { mo: Mo; homNay: string }) {
  const [xo, setXo] = useState(false);
  if (!moc.length && !khac.length) return null;
  return (
    <ul>
      {moc.map((m) => <DongMoc key={m.khoa} m={m} mo={mo} />)}
      {khac.length > 0 && <li className="hs-mh khac"><em /><i aria-hidden />
        <button type="button" className="hs-mh-them" aria-expanded={xo} onClick={() => setXo(!xo)}>{t('Sự kiện khác')}<BadgeMo so={khac.length} /><MuiChev noi nho mo={xo} /></button>
        {xo && <ul className="hs-mh-khac">{khac.map((k) => {
          const mt = k.loai === 'mt_them', bam = mt ? () => mo.luot({ id: k.luotId, ten: k.ten }) : k.mo && mo.buoc(k.mo), chu = <><em>{mt ? tuanLich(k.ngay, homNay) : ngayNgan(k.ngay)}</em><span>{dichDu(k.ten)}</span><span className="text-dim">{k.loai === 'doi_gv' ? dich(k.phu ?? '') : dichDu(k.phu)}</span></>;
          return <li key={k.khoa}>{bam ? <button type="button" onClick={bam}>{chu}</button> : <div>{chu}</div>}</li>;
        })}</ul>}
      </li>}
    </ul>
  );
}

export function HanhTrinhHv({ studentId, cy, attempts, mtThem, homNay, lichHien, mo }: {
  studentId: number; cy: LoTrinhMoc & { id: number; tuanDau?: string | null }; attempts: LuotMoc[]; mtThem: MtThem[]; homNay: string; /** Thi thật sắp tới, chữ máy chủ; null ở lộ trình cũ. */ lichHien: { nhan: string; gt: string } | null | undefined; mo: Mo;
}) {
  const { data, loading, error, reload } = useApi<SuKienHv>(`/students/${studentId}/su-kien?lo-trinh=${cy.id}`, [studentId, cy.id]);
  if (error) return <section className="card p-4"><ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /></section>;
  if (loading || !data) return <section className="card p-4"><Skeleton rows={3} /></section>;
  const cacMoc = mocDuong(cy, attempts, homNay), vao = cacMoc.find((d) => d.khoa === 'vao'), luot = cacMoc.filter((d) => d !== vao), them = mtThem.flatMap((x) => (x.tuan ? [{ ...x, nhan: x.nhan.replace('MT', 'MT '), khoa: `mtp${x.id}`, iso: x.tuan }] : []));
  const cua = new Map<string, Pick<Moc, 'nhan' | 'tuan'>>([...luot, ...them.map((x) => ({ khoa: x.khoa, nhan: x.nhan, tuan: tuanLich(x.iso, homNay) }))].map((d) => [d.khoa, d])), cuaMt = new Map(luot.map((d) => [d.khoa, d]));
  if (!luot.length && !them.length && !data.moc.length && !data.khac.length) return <section className="card"><Empty title={t('Chưa có mốc nào')} /></section>;
  const { sapToi, giaiDoan, dau } = chiaGiaiDoan([...luot.map((d) => ({ khoa: d.khoa, id: d.id, iso: d.iso, coDiem: d.v != null || !!d.rieng })), ...them.map((x) => {
    const coDiem = Object.keys(x.diem).length > 0;
    return { khoa: x.khoa, id: x.id, iso: x.iso, coDiem, them: { khoa: x.khoa, loai: 'mt_them' as const, luotId: x.id, ngay: x.iso, ten: x.nhan, phu: x.overall !== null ? fmtBand(x.overall) ?? undefined : coDiem ? 'Chưa đủ điểm' : 'Chưa có điểm' } };
  })], homNay, data);
  const so = (x: number) => (cy.ratio ? chuPhanTram(x * 100) : fmtBand(x)), thi = lichHien && !luot.some((d) => d.khoa === 'thi' || d.nhan === dich(lichHien.nhan)) ? lichHien : null;
  const nSk = (s: SuKienHv) => { const n = s.moc.length + s.khac.length; return n ? <span className="hs-gd-n">{t('{n} sự kiện', { n })}</span> : null; };
  const diem = (d: Moc): ReactNode => {
    const chac = d.loai === 'mt' && d.v != null && !d.du && d.kyVong != null ? d.v >= d.kyVong : null;
    return <>
      {d.v != null && <b className={`hs-gd-d ${lopMuc(d.muc)}`}>{so(d.v)}</b>}{d.rieng && <span>{d.rieng.map(([k, v]) => `${k[0].toUpperCase()} ${fmtBand(v)}`).join(' · ')}</span>}{d.du && <span className="text-dim">{t('{du} kỹ năng', { du: d.du })}</span>}
      {chac != null && <span className={`font-semibold ${chac ? 'text-kq-bang' : 'text-kq-duoi'}`}>{chac ? t('✓ Đạt kỳ vọng') : t('Dưới kỳ vọng {x}', { x: fmtBand(d.kyVong) })}</span>}
      {d.cho && <span className="text-dim">{d.cho}</span>}
    </>;
  };
  return (
    <section className="card hs-ht" aria-label={t('Hành trình')}>
      {(sapToi.length > 0 || thi) && <div className="hs-gd sap"><header><span /><span /><h3>{t('Sắp tới')}</h3></header><ul>
        {thi && <li className="hs-mh toi"><em>{thi.gt.split(' · ')[0]}</em><i aria-hidden /><div className="hs-mh-h"><span className="hs-mh-t"><b>{dich(thi.nhan)}</b></span></div></li>}
        {[...sapToi].reverse().map((k) => <li key={k} className="hs-mh toi"><em>{cua.get(k)!.tuan}</em><i aria-hidden /><div className="hs-mh-h"><span className="hs-mh-t"><b>{cua.get(k)!.nhan}</b></span></div></li>)}
      </ul></div>}
      {giaiDoan.map((g) => {
        const d = cuaMt.get(g.khoa)!;
        return <div key={g.khoa} className="hs-gd"><header><em>{d.tuan}</em><i aria-hidden /><div>
          {d.id != null && (d.v != null || d.rieng) ? <button type="button" className="hs-gd-t" onClick={() => mo.luot(d)}>{d.nhan}</button> : <span className="hs-gd-t">{d.nhan}</span>}{diem(d)}
        </div>{nSk(g)}</header><CacMoc moc={g.moc} khac={g.khac} mo={mo} homNay={homNay} /></div>;
      })}
      <div className="hs-gd cuoi"><header><em>{cy.tuanDau && tuanLich(cy.tuanDau, homNay)}</em><i aria-hidden /><div><span className="hs-gd-t">{t('Bắt đầu lộ trình')}</span>{vao?.v != null && <span className="text-dim">{vao.nhan} {so(vao.v)}{vao.du && ` · ${t('{du} kỹ năng', { du: vao.du })}`}</span>}</div>{nSk(dau)}</header>
        <CacMoc moc={dau.moc} khac={dau.khac} mo={mo} homNay={homNay} /></div>
    </section>
  );
}
