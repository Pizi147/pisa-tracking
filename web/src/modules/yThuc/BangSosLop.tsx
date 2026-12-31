import { Fragment, useState, type ReactNode } from 'react';
import { NHAN_SO_SOS, chuChipSos, dotSosCua, ngayNgan, soDotSos, soKyVong, tuanLich, type DinhNghiaCot, type DotSos, type NguCanhDs, type SoSos } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { fmtBand } from '../../lib/format.ts';
import { Bang, OBang } from '../../ui/Bang.tsx';
import { lopKq } from '../../ui/BieuTuong.tsx';
import { ChipSos } from '../../ui/ChipSos.tsx';
import { lazyHop } from '../../ui/lazyHop.tsx';
import { NUT_MT, ketQua, type Hang } from '../classes/BangHoSoLop.tsx';
import { TenEm, bamHang } from '../classes/TenEm.tsx';
import { HanO } from './NhomYThucLop.tsx';
import { TangVp } from './TangViPham.tsx';
import type { TomTuyen } from './kieu.ts';

const PanelPhieuMt = lazyHop(() => import('../fasttrack/PhieuMt.tsx').then((x) => x.PanelPhieuMt));

const GACH = <span className="text-faint">–</span>;
const MAU_SO: Record<SoSos['loai'], string> = { dau: 'text-dim', khong: 'text-kq-vuot', 'tien-bo': 'text-kq-vuot', 'khong-tien-bo': 'text-soon', 'nang-hon': 'text-kq-duoi', 'tai-dien': 'text-kq-duoi', thieu: 'text-dim' };

/** `rong` = bề ngang ít nhất, vừa khung 918 cạnh cột Công việc ở 1280; phần dư chia theo tỉ lệ (`deu`). */
const COT_SOS: DinhNghiaCot[] = [
  { key: 'ten', nhan: t('Học viên'), kieu: 'ten', rong: 204 }, { key: 'mt', nhan: 'MT', kieu: 'chu', rong: 84 }, { key: 'muc', nhan: t('Mức'), kieu: 'chu', rong: 88 },
  { key: 'kn', nhan: t('Kỹ năng'), kieu: 'chu', rong: 128 }, { key: 'ovr', nhan: 'Overall', kieu: 'diem', rong: 76 }, { key: 'kv', nhan: t('Kỳ vọng'), kieu: 'so', rong: 76 },
  { key: 'so', nhan: t('So với đợt trước'), kieu: 'chu', rong: 138 }, { key: 'han', nhan: t('Hạn gần nhất'), kieu: 'so', rong: 112 },
];
const COT_KHONG: DinhNghiaCot[] = [
  { key: 'ten', nhan: t('Học viên'), kieu: 'ten', rong: 204 }, { key: 'tung', nhan: t('Từng SOS'), kieu: 'chu', rong: 170 }, { key: 'kn', nhan: t('Kỹ năng'), kieu: 'chu', rong: 200 },
  { key: 'ovr', nhan: t('Overall lúc SOS → nay'), kieu: 'so', rong: 180 }, { key: 'tu', nhan: t('Không SOS từ'), kieu: 'so', rong: 150 },
];

export type MoTuyen = (tuyen: { loai: string; khoa: string; tieuDe: string; hocVien: string }) => void;
type DongSosHv = { r: Hang; nay: DotSos; cu: DotSos[] };

/** Đợt SOS đang có: MT mà máy chủ lấy làm kết luận (`standing`). MT của lớp khác không nằm trong `timeline` thì đọc thẳng từ kết luận, coi là lượt mới nhất. */
const dotNay = (r: Hang, ds: readonly DotSos[]): DotSos => {
  const s = r.standing!, id = s.attemptId ?? 0;
  const co = ds.find((x) => x.attemptId === id);
  return { ...(co ?? dotSosCua([...r.timeline.filter((x) => x.id !== id), { id, sosLevel: s.sosLevel, truot: s.belowSkills.map((x) => x.skill), overall: s.overall, expectation: s.expectation }]).at(-1)!), muc: s.sosLevel!, thieu: !!s.provisional || !!co?.thieu };
};
/** Chia HV của lớp: đang SOS (cùng số ở đầu lớp, mức cao trước) · từng SOS mà nay không SOS. HV chưa đủ điểm để kết luận thì không vào khối nào. */
export function chiaSos(rows: readonly Hang[]): { sos: DongSosHv[]; khong: { r: Hang; dot: DotSos[] }[] } {
  const sos: DongSosHv[] = [], khong: { r: Hang; dot: DotSos[] }[] = [];
  for (const r of rows) {
    const dot = dotSosCua(r.timeline);
    if (ketQua(r) === 'sos') { const nay = dotNay(r, dot); sos.push({ r, nay, cu: dot.filter((x) => x.attemptId !== nay.attemptId) }); }
    else if (dot.length && r.status === 'active' && r.standing?.sosLevel === 0 && !r.standing.provisional) khong.push({ r, dot });
  }
  return { sos: sos.sort((a, b) => b.nay.muc - a.nay.muc), khong };
}

/** HV của một đợt SOS: dòng danh sách lớp, hoặc HV của hồ sơ. */
type HvSos = Pick<Hang, 'id' | 'fullName'> & { timeline: readonly { id: number; kindLabel?: string; weekStart?: string | null }[]; standing?: Hang['standing'] | null };
/** Các ô của một đợt SOS, chỗ mở đợt đó (tuyến, chưa có tuyến thì phiếu MT): hồ sơ lớp và hồ sơ HV dùng chung. */
export function useDotSos(tuyen: Readonly<Record<number, TomTuyen>>, homNay: string, onTuyen: MoTuyen) {
  const [phieu, setPhieu] = useState<{ hv: number; id: number; ten: string } | null>(null);
  const mtCua = (r: HvSos, x: DotSos) => {
    const l = r.timeline.find((y) => y.id === x.attemptId), s = r.standing;
    return { ten: dich(l?.kindLabel ?? s?.attemptLabel ?? 'MT'), tuan: l?.weekStart ?? (s as { attemptWeekStart?: string | null } | null | undefined)?.attemptWeekStart ?? null };
  };
  const moDot = (r: HvSos, x: DotSos) => (tuyen[x.attemptId]
    ? onTuyen({ loai: tuyen[x.attemptId].loai, khoa: tuyen[x.attemptId].khoa, tieuDe: `SOS ${x.muc} · ${mtCua(r, x).ten}`, hocVien: r.fullName })
    : setPhieu({ hv: r.id, id: x.attemptId, ten: `${r.fullName} · ${mtCua(r, x).ten}` }));
  const oKn = (kn: readonly string[]) => (kn.length ? <span className="inline-flex gap-1">{kn.map((k) => <span key={k} className="cv-kn">{k}</span>)}</span> : GACH);
  const oOvr = (v: number | null, kv: number | null) => (v !== null ? <b className={`font-bold tabular-nums ${lopKq(soKyVong(v, kv))}`}>{fmtBand(v)}</b> : GACH);
  const oHan = (x: DotSos): ReactNode => {
    const tom = tuyen[x.attemptId], o = tom?.dangO;
    if (tom?.ketThuc) return <span className="whitespace-nowrap text-[13px] text-dim">{tom.ketThucLuc ? t('xong {ngay}', { ngay: ngayNgan(tom.ketThucLuc).slice(0, 5) }) : t('xong')}</span>;
    return o?.han ? <span title={[dich(o.ten), o.laToi ? t('Bạn') : o.nguoi].filter(Boolean).join(' · ')}><HanO han={o.han} gio={o.gio} homNay={homNay} /></span> : GACH;
  };
  const oDot = (r: HvSos, x: DotSos, truoc: DotSos | null, k: string): ReactNode => {
    const mt = mtCua(r, x);
    switch (k) {
      case 'mt': return <><b className="font-semibold">{mt.ten}</b>{mt.tuan && <small>{tuanLich(mt.tuan, homNay)}</small>}</>;
      case 'muc': return <button type="button" aria-haspopup="dialog" className="sos-mo" aria-label={`${chuChipSos({ muc: x.muc, tam: x.thieu })} · ${mt.ten} · ${r.fullName}`} onClick={() => moDot(r, x)}><ChipSos muc={x.muc} tam={x.thieu} tinh /></button>;
      case 'kn': return oKn(x.kn);
      case 'ovr': return oOvr(x.overall, x.kyVong);
      case 'kv': return x.kyVong !== null ? <span className="tabular-nums text-dim">{fmtBand(x.kyVong)}</span> : GACH;
      case 'so': { const so = soDotSos(truoc, x); return so.loai === 'dau' || so.loai === 'thieu' ? <span className="text-dim">{dich(NHAN_SO_SOS[so.loai])}</span> : <><b className={`font-bold ${MAU_SO[so.loai]}`}>{dich(NHAN_SO_SOS[so.loai])}</b>{so.phu && <small>{so.phu}</small>}</>; }
      case 'han': return oHan(x);
      default: return null;
    }
  };
  return { mtCua, moDot, oDot, oKn, oOvr, phieu: phieu && <PanelPhieuMt hv={phieu} ds={[phieu]} onDong={() => setPhieu(null)} /> };
}

/**
 * SOS THEO TỪNG HV · LỚP FAST TRACK (Đợt 42b, N506, khung v75 màn 8): HV đang SOS so với đợt trước, mũi đầu dòng mở các đợt cũ thẳng cột; ngay dưới là HV từng SOS mà nay không SOS.
 * Bấm dòng mở tuyến của đợt đó (`onTuyen`); đợt chưa có tuyến thì mở phiếu MT. Điểm và mức từ `/roster` của trang, hạn từ `tuyen` (`/phoi-hop-sos`): 0 request thêm.
 */
export function BangSosLop({ sos, khong, tuyen, homNay, lop, onTuyen }: ReturnType<typeof chiaSos> & { tuyen: Readonly<Record<number, TomTuyen>>; homNay: string; lop: string; onTuyen: MoTuyen }) {
  const [moCu, setMoCu] = useState<ReadonlySet<number>>(new Set());
  const bat = (id: number) => setMoCu((c) => { const n = new Set(c); if (!n.delete(id)) n.add(id); return n; });
  const ngCanh = (ds: readonly { r: Hang }[]): NguCanhDs => ({ loai: 'hoc-vien', ids: ds.map((x) => x.r.id), nhan: t('Lớp {lop}', { lop }) });

  const { mtCua, moDot, oDot, oKn, oOvr, phieu } = useDotSos(tuyen, homNay, onTuyen);
  const hangSos = ({ r, nay, cu }: DongSosHv) => {
    const mo = cu.length > 0 && moCu.has(r.id);
    return (
      <Fragment key={r.id}>
        <tr data-neo={`sos-${r.id}`} className="scroll-mt-24 cursor-pointer" onClick={bamHang(() => moDot(r, nay))}>
          {COT_SOS.map((c) => <OBang key={c.key} c={c}>{c.key === 'ten' ? <TenEm s={r} mo={mo} onMo={cu.length ? () => bat(r.id) : undefined} ds={ngCanh(sos)} /> : oDot(r, nay, cu.at(-1) ?? null, c.key)}</OBang>)}
        </tr>
        {mo && cu.map((x, i) => ({ x, truoc: cu[i - 1] ?? null })).reverse().map(({ x, truoc }, i) => (
          <tr key={x.attemptId} id={i ? undefined : `mo-${r.id}`} className="mt-cu cursor-pointer" onClick={bamHang(() => moDot(r, x))}>
            {COT_SOS.map((c) => <OBang key={c.key} c={c}>{c.key === 'ten' ? <i aria-hidden className={`sos-vach ${soDotSos(truoc, x).loai}`} /> : oDot(r, x, truoc, c.key)}</OBang>)}
          </tr>
        ))}
      </Fragment>
    );
  };
  /** Tuần của MT đầu tiên không còn SOS ngay sau đợt `x`; đợt sau vẫn SOS thì để trống. */
  const khongTu = (r: Hang, x: DotSos): string | null => {
    const i = r.timeline.findIndex((y) => y.id === x.attemptId), ke = r.timeline.slice(i + 1).find((y) => y.kind !== 'mt0' && y.status !== 'cancelled' && y.sosLevel != null);
    return ke?.sosLevel === 0 && ke.weekStart ? tuanLich(ke.weekStart, homNay) : null;
  };
  const hangKhong = ({ r, dot }: { r: Hang; dot: DotSos[] }) => (
    <Fragment key={r.id}>
      {[...dot].reverse().map((x, i) => (
        <tr key={x.attemptId} data-neo={`sos-${r.id}`} className="scroll-mt-24 cursor-pointer" onClick={bamHang(() => moDot(r, x))}>
          {COT_KHONG.map((c) => <OBang key={c.key} c={c}>{c.key === 'ten' ? (i ? null : <TenEm s={r} mo={false} ds={ngCanh(khong)} />)
            : c.key === 'tung' ? <button type="button" aria-haspopup="dialog" className={`${NUT_MT} sos-tung`} aria-label={`SOS ${x.muc} · ${mtCua(r, x).ten} · ${r.fullName}`} onClick={() => moDot(r, x)}><span className="sos-cu">SOS {x.muc}</span>{mtCua(r, x).ten}</button>
            : c.key === 'kn' ? oKn(x.kn)
            : c.key === 'ovr' ? <span className="whitespace-nowrap tabular-nums"><span className="text-dim">{x.overall !== null ? fmtBand(x.overall) : '–'}</span> → {oOvr(r.standing?.overall ?? null, r.standing?.expectation ?? null)}</span>
            : <span className="whitespace-nowrap tabular-nums">{khongTu(r, x) ?? GACH}</span>}</OBang>)}
        </tr>
      ))}
    </Fragment>
  );
  return (
    <>
      <TangVp chinh ten="SOS" so={sos.length}>
        {sos.length ? <div className="bang-mt bang-sos"><Bang deu ten={t('SOS lớp {lop}', { lop })} cot={COT_SOS} hang={sos} khoa={(x) => x.r.id} hangRieng={hangSos} khung={false} the375={false} /></div>
          : <p className="m-0 border-t px-4 py-3.5 text-sm text-dim" style={{ borderColor: 'var(--line)' }}>{t('Không có HV nào SOS')}</p>}
      </TangVp>
      {khong.length > 0 && (
        <TangVp ten={t('Không SOS')} so={khong.length}>
          <div className="bang-mt bang-sos khong"><Bang deu ten={t('Không SOS')} cot={COT_KHONG} hang={khong} khoa={(x) => x.r.id} hangRieng={hangKhong} khung={false} the375={false} /></div>
        </TangVp>
      )}
      {phieu}
    </>
  );
}

const COT_CU = COT_SOS.filter((c) => c.key !== 'ten').map((c) => (c.key === 'mt' ? { ...c, kieu: 'ten' as const, rong: 150 } : c.key === 'han' ? { ...c, nhan: t('Kết thúc') } : c));
/** SOS CÁC ĐỢT TRƯỚC của một HV (Đợt 43a, hồ sơ HV): cùng ô, cùng chỗ mở với dòng đợt cũ ở hồ sơ lớp, mới nhất trên cùng. */
export function BangSosCu({ hv, cu, tuyen, homNay, onTuyen }: { hv: HvSos; cu: DotSos[]; tuyen: Readonly<Record<number, TomTuyen>>; homNay: string; onTuyen: MoTuyen }) {
  const { moDot, oDot, phieu } = useDotSos(tuyen, homNay, onTuyen);
  const hang = cu.map((x, i) => ({ x, truoc: cu[i - 1] ?? null })).reverse();
  return (
    <>
      <div className="bang-mt bang-sos"><Bang deu ten={t('SOS các đợt trước')} cot={COT_CU} hang={hang} khoa={({ x }) => x.attemptId} khung={false} the375={false}
        hangRieng={({ x, truoc }) => (
          <tr key={x.attemptId} className="cursor-pointer" onClick={bamHang(() => moDot(hv, x))}>{COT_CU.map((c) => <OBang key={c.key} c={c}>{oDot(hv, x, truoc, c.key)}</OBang>)}</tr>
        )} /></div>
      {phieu}
    </>
  );
}
