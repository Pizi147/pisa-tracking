import { Fragment, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../../lib/useApi.ts';
import { useSession } from '../../lib/session.tsx';
import { fmtBand } from '../../lib/format.ts';
import { Bang, OBang } from '../../ui/Bang.tsx';
import { useXepCot } from '../../ui/xepCot.ts';
import { OKhongHoc } from '../../ui/ODiem.tsx';
import { NhanS, dangVangKn, maHuyKn } from '../../ui/Nhan.tsx';
import { ChipDuoiKck } from '../../ui/KetQuaDot.tsx';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { lopKq } from '../../ui/BieuTuong.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { lazyHop } from '../../ui/lazyHop.tsx';
import { KhungGiuHop, NutDiemMt, OChuaChamMt } from '../fasttrack/NutDiemMt.tsx';
import { HangLocLop, NUT_MT, OKetQua, TheTieuChi, nutTatCa, soDauVao, soKetQua, useLocLop, type Hang } from './BangHoSoLop.tsx';
import { TenEm, bamHang } from './TenEm.tsx';
import { NhomHvCu, type HvCu } from './HvCu.tsx';
import type { HoSoLop } from './DauTrangLop.tsx';
import { chuCho, dongTieuChi, duongLichTest, lyDoHuyTuMa, mondayOfDate, mtCuaBang, overallTam, soKyVong, tuanLich, type DinhNghiaCot, type EntrySkill, type NguCanhDs } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';

const PanelPhieuMt = lazyHop(() => import('../fasttrack/PhieuMt.tsx').then((x) => x.PanelPhieuMt));

type Mt = Hang['timeline'][number];
type Cot = 'l' | 'r' | 'w' | 's';
type O1 = 'listening' | 'reading' | 'writing1' | 'writing2' | 'speaking';
const O_CUA: Record<Cot, readonly O1[]> = { l: ['listening'], r: ['reading'], w: ['writing1', 'writing2'], s: ['speaking'] };
const TEN: Record<O1, string> = { listening: 'L', reading: 'R', writing1: 'W1', writing2: 'W2', speaking: 'S' };
const GACH = <span className="text-faint">–</span>;

/** Cột (khung v75): môn người xem dạy đứng trước. `rong` = bề ngang ít nhất, vừa khung 918 cạnh cột Công việc ở 1280; phần dư chia theo tỉ lệ. */
const cotCua = (cuaToi: ReadonlySet<Cot>): DinhNghiaCot[] => [
  { key: 'ten', nhan: t('Học viên'), kieu: 'ten', rong: 186 },
  { key: 'mt', nhan: t('MT gần nhất'), kieu: 'chu', rong: 98 },
  ...(['l', 'r', 'w', 's'] as const).map((k) => ({ key: k, nhan: k.toUpperCase(), kieu: 'diem' as const, rong: k === 'w' ? 162 : k === 's' ? 76 : 72, ...(k === 'w' ? { goiY: 'W = (W1 + 2 × W2) / 3' } : {}) }))
    .sort((a, b) => Number(cuaToi.has(b.key)) - Number(cuaToi.has(a.key))),
  { key: 'ovr', nhan: 'Overall', kieu: 'diem', rong: 72 }, { key: 'kv', nhan: t('Kỳ vọng'), kieu: 'so', rong: 68 }, { key: 'kq', nhan: t('Kết quả'), kieu: 'chu', rong: 112 },
];

/**
 * MOCK TEST THEO TỪNG HV · LỚP FAST TRACK (Đợt 42b, N487 ④, khung v75 màn 8): một HV một dòng là MT gần nhất, mũi đầu dòng mở các MT cũ thẳng cột. Bấm số nào sửa đúng ô đó
 * (`NutDiemMt`: có quyền thì sửa, không thì xem + Dịch nhận xét); số W tự tính nên không bấm. Nhập cả đợt ở trang Test ("Chấm ›"). Dữ liệu là `/roster` của trang, 0 request thêm;
 * lưu xong hồ sơ lớp tự tải lại một lượt (`useSaveScore` → `/classes`), dòng đang mở vẫn mở.
 */
export function BangMockTest({ lop, cachXem, daKetThuc }: { lop: HoSoLop; cachXem?: ReactNode; daKetThuc: boolean }) {
  const { homNay } = useNgayNghiepVu();
  const { session } = useSession();
  const roster = useApi<Hang[]>(`/classes/${lop.id}/roster`, [lop.id]);
  const cu = useApi<(Hang & HvCu)[]>(daKetThuc ? null : `/classes/${lop.id}/hv-cu`, [lop.id]);
  const loc = useLocLop(roster.data, daKetThuc, !!lop.viewer.coThieuDiem);
  /* HV người xem đã bấm mũi (đổi so với mặc định). Mặc định gập; lọc "MT1 · n HV" mà MT1 là MT cũ thì mở sẵn để thấy ô thiếu. */
  const [doi, setDoi] = useState<ReadonlySet<number>>(new Set());
  /** Phiếu MT đang mở tại chỗ (bấm mã MT). */
  const [phieu, setPhieu] = useState<{ hv: number; id: number; ten: string } | null>(null);
  const { xep, xepDs } = useXepCot(['ten', 'l', 'r', 'w', 's', 'ovr', 'kq']);
  if (roster.error) return <ErrorState message={roster.error.message} hint={roster.error.hint} status={roster.error.status} onRetry={roster.reload} />;
  if (!roster.data) return <div className="card p-4"><Skeleton rows={6} /></div>;

  const toi = session?.user?.id, cot = cotCua(new Set((Object.keys(O_CUA) as Cot[]).filter((k) => lop.skillTeachers.some((g) => g.id === toi && O_CUA[k].some((o) => o === g.skill)))));
  const gvCua = (x: Mt, o: O1) => (o === 'speaking' ? x.gvS : lop.skillTeachers.find((g) => g.skill === o)?.name) ?? null;
  const tuanNay = mondayOfDate(homNay);
  const mts = new Map([...loc.tatCa, ...(cu.data ?? [])].map((r) => [r.id, mtCuaBang(r.timeline as (Mt & { weekStart: string | null; cho: string[] })[], tuanNay)]));
  const dot = /^thieu-(\d+)$/.exec(loc.khoa)?.[1];
  const moCua = (r: Hang) => doi.has(r.id) !== (!!dot && mts.get(r.id)!.cu.some((x) => x.attemptNo === Number(dot) && x.thieu?.length));
  const bat = (r: Hang) => setDoi((d) => { const n = new Set(d); if (!n.delete(r.id)) n.add(r.id); return n; });

  const diem = (v: number, x: Mt) => <b className={`font-bold tabular-nums ${lopKq(soKyVong(v, x.expectation))}`}>{fmtBand(v)}</b>;
  const cham = (x: Mt, o: O1, chu: string) => <Link className="link whitespace-nowrap text-[13px]" to={duongLichTest({ classId: lop.id, periodId: x.choTuan?.[o] ?? x.periodId })}>{chu}</Link>;
  /** Một ô nhập: điểm (bấm sửa / xem) · không học · quá 30 ngày "chưa chấm" · huỷ, vắng · chờ ai · MT nhập bù còn trống. Null = không có gì để nói ("–"). `ten` = W1 / W2 đứng trước. */
  const o = (r: Hang, x: Mt, k: O1, ten?: string): ReactNode => {
    const nhan = `${dich(x.kindLabel)} · ${TEN[k]}`, v = x.bands?.[k] ?? null, truoc = ten && <span className="mr-1">{ten}</span>;
    const d = v !== null && dongTieuChi(k as EntrySkill, x.tieuChi?.[k]);
    /* Mọi ô nhập đi chung một khung: lưu xong ô đổi kiểu (trống · chỉ Band · 4 tiêu chí) mà hộp nhập vẫn ở lại. */
    const nut = (doc: string, chu: ReactNode) => <TheTieuChi dong={d ? [{ nhan: TEN[k], d, band: v }] : []}><NutDiemMt attemptId={x.id} skill={k} nhan={`${r.fullName}, ${nhan}: ${doc}`}>{chu}</NutDiemMt></TheTieuChi>;
    if (v !== null) return nut(fmtBand(v), <>{truoc}{diem(v, x)}</>);
    if (x.khongHoc?.includes(k)) return <OKhongHoc nhan={TEN[k]} />;
    if (maHuyKn(x.huyKn, k) === 3) return <>{truoc}<OChuaChamMt attemptId={x.id} skill={k} nhan={`${r.fullName}, ${nhan}`} /></>;
    if (maHuyKn(x.huyKn, k) !== undefined) return <span className="whitespace-nowrap text-[13px] text-dim" title={lyDoHuyTuMa(maHuyKn(x.huyKn, k)!)}>{truoc}{t('Đã huỷ')}</span>;
    if (dangVangKn(x.vangKn, k)) return <span className="text-[13px] text-dim">{truoc}{t('Vắng')}</span>;
    if (x.cho?.includes(k)) {
      const c = chuCho({ kn: k, cuaToi: x.myPending.includes(k), gv: gvCua(x, k) });
      /* Lớp đã kết thúc không còn ở trang Test: chấm nốt ngay tại ô. */
      if (daKetThuc) return nut(c.chu, <span className="text-[13px] text-dim">{truoc}{c.chu}</span>);
      return c.loai === 'cham' ? cham(x, k, ten ? t('Chấm {kn} ›', { kn: ten }) : c.chu) : <span className="text-[13px] text-dim" title={gvCua(x, k) ?? undefined}>{truoc}{c.chu}</span>;
    }
    if (x.nhap?.includes(k)) return nut(t('Nhập điểm'), <>{truoc}{GACH}</>);
    return null;
  };
  /** W: số W tự tính, dưới là từng bài — mỗi bài một nút riêng, bấm W2 không bao giờ mở W1. Hai bài cùng "Không học" / huỷ / vắng thì ghi một lần. */
  const oW = (r: Hang, x: Mt): ReactNode => {
    const chung = x.bands?.writing1 == null && x.bands?.writing2 == null && ((x.khongHoc?.includes('writing1') && x.khongHoc.includes('writing2'))
      || [maHuyKn(x.huyKn, 'writing1'), maHuyKn(x.huyKn, 'writing2')].every((m) => m !== undefined && m !== 3) || (dangVangKn(x.vangKn, 'writing1') && dangVangKn(x.vangKn, 'writing2')));
    if (chung) return o(r, x, 'writing1');
    const w1 = o(r, x, 'writing1', 'W1'), w2 = o(r, x, 'writing2', 'W2');
    if (!w1 && !w2) return null;
    return <span className="o-w">{x.writing != null && diem(x.writing, x)}<span className="o-w-bai">{w1 && <span>{w1}</span>}{w2 && <span>{w2}</span>}</span></span>;
  };
  const lech = (x: Mt) => { const d = x.overall != null && x.expectation != null ? Math.round((x.overall - x.expectation) * 10) / 10 : 0; return d !== 0 && <small className={d < 0 ? 'text-kq-duoi' : 'text-kq-vuot'}>{d < 0 ? '−' : '+'}{fmtBand(Math.abs(d))}</small>; };
  /** Kết quả của một MT: MT đang quyết định kết luận của HV thì ghi kết luận máy chủ (`standing`), MT khác và HV cũ ghi theo điểm của chính nó. */
  const ketQua = (r: Hang, x: Mt): ReactNode => {
    if (x.id === r.standing?.attemptId && loc.kq.has(r.id)) return <OKetQua r={r} h={{ kind: x.kind } as Parameters<typeof OKetQua>[0]['h']} kq={loc.kq.get(r.id)!} />;
    if (!x.evaluable || x.sosLevel == null) return <span className="whitespace-nowrap text-dim">{x.scoredRequired > 0 || x.cho?.length ? t('Chưa đủ điểm') : t('Chưa thi')}</span>;
    if (x.sosLevel === 0) return <span className="whitespace-nowrap font-semibold text-kq-bang"><span aria-hidden>{'✓ '}</span>{t('Đạt')}</span>;
    return r.cycle?.khongCamKet ? <ChipDuoiKck /> : <NhanS muc={x.sosLevel} />;
  };
  const phieuCua = (r: Hang, x: Mt) => ({ hv: r.id, id: x.id, ten: `${r.fullName} · ${dich(x.kindLabel)}` });
  const tenMt = (r: Hang, x: Mt) => <button type="button" aria-haspopup="dialog" aria-label={`${dich(x.kindLabel)} · ${r.fullName}`} className={NUT_MT} onClick={() => setPhieu(phieuCua(r, x))}>{dich(x.kindLabel)}</button>;
  const oCua = (r: Hang, x: Mt | null, c: DinhNghiaCot, con = false): ReactNode => {
    if (!x) {   // chưa thi MT nào: điểm Đầu vào ở cột Overall, Kết quả là MT kế
      const kv = r.next as (typeof r.next & { expectation?: number | null; weekStart?: string | null }) | null, dv = soDauVao(r);
      switch (c.key) {
        case 'mt': return <span className="whitespace-nowrap text-dim">{t('Chưa có MT')}</span>;
        case 'ovr': return dv.v !== null ? <><span className="tabular-nums">{fmtBand(dv.v)}</span><small title={dv.du && t('{du} kỹ năng', { du: dv.du })}>{t('Đầu vào')}{dv.du && ` · ${dv.du}`}</small></> : GACH;
        case 'kv': return kv?.expectation != null ? fmtBand(kv.expectation) : GACH;
        case 'kq': return kv ? <><span className="text-dim">{dich(kv.kindLabel)}</span>{kv.weekStart && <small>{kv.weekStart === tuanNay ? t('tuần này') : tuanLich(kv.weekStart, homNay)}</small>}</> : GACH;
        default: return GACH;
      }
    }
    switch (c.key) {
      case 'mt': return <>{tenMt(r, x)}{x.weekStart && <small>{tuanLich(x.weekStart, homNay)}</small>}</>;
      case 'w': return oW(r, x) ?? GACH;
      case 'l': case 'r': case 's': return o(r, x, O_CUA[c.key][0]) ?? GACH;
      case 'ovr': {
        const tam = x.overall == null && !x.khongDuBoMon ? overallTam({ ...x.bands, writing: x.writing }) : null;   // N539 ㉔
        return x.overall != null ? diem(x.overall, x) : tam ? <><span className="tabular-nums">{fmtBand(tam.v)}</span><small>{t('{du} kỹ năng', { du: tam.du })}</small></>
          : x.khongDuBoMon && x.scoredRequired === x.requiredCount ? <small>{t('Không đủ bộ môn')}</small> : GACH;
      }
      case 'kv': return <><span className="tabular-nums">{x.expectation != null ? fmtBand(x.expectation) : '–'}</span>{lech(x)}</>;
      case 'kq': {
        const nay = !con && r.timeline.find((y) => y.kind !== 'mt0' && y.weekStart === tuanNay && y.id !== x.id && y.status !== 'cancelled');
        return <>{ketQua(r, x)}{nay && <small>{dich(nay.kindLabel)} {t('tuần này')}</small>}</>;
      }
      default: return null;
    }
  };

  const giaTri = (r: Hang, k: string): number | null => {
    const x = mts.get(r.id)!.nay;
    return k === 'kq' ? soKetQua(r, loc.kq.get(r.id)) : (x && (k === 'ovr' ? x.overall : k === 'w' ? x.writing : x.bands?.[O_CUA[k as Cot][0]])) ?? null;
  };
  const ds = xepDs(loc.loc, (r) => r.fullName, giaTri).sort((a, b) => Number(a.archived) - Number(b.archived));
  const ngCanh: NguCanhDs = { loai: 'hoc-vien', ids: ds.map((s) => s.id), nhan: t('Lớp {lop}', { lop: lop.code }) };
  const hangCua = (r: Hang) => {
    const { nay, cu: truoc } = mts.get(r.id)!, mo = truoc.length > 0 && moCua(r);
    return (
      <Fragment key={r.id}>
        <tr className={`${truoc.length ? 'cursor-pointer' : ''} ${r.status !== 'active' ? 'row-muted' : ''}`} onClick={truoc.length ? bamHang(() => bat(r)) : undefined}>
          {cot.map((c) => <OBang key={c.key} c={c}>{c.key === 'ten' ? <TenEm s={r} mo={mo} onMo={truoc.length ? () => bat(r) : undefined} ds={ngCanh} /> : oCua(r, nay, c)}</OBang>)}
        </tr>
        {mo && truoc.map((x, i) => <tr key={x.id} id={i ? undefined : `mo-${r.id}`} className="mt-cu">{cot.map((c) => <OBang key={c.key} c={c}>{c.key === 'ten' ? null : oCua(r, x, c, true)}</OBang>)}</tr>)}
      </Fragment>
    );
  };
  const hvCu = loc.tat ? cu.data ?? [] : [];
  return (
    <KhungGiuHop><section className="card bang-mt overflow-clip">
      <HangLocLop loc={loc} cachXem={cachXem} onDoi={() => setDoi(new Set())} />
      <Bang deu ten={t('Mock Test lớp {lop}', { lop: lop.code })} cot={cot} hang={ds} khoa={(r) => r.id} xep={xep} hangRieng={hangCua} khung={false} dinh the375={false}
        cuoi={hvCu.length > 0 && <NhomHvCu ds={hvCu} soCot={cot.length} nguCanh={ngCanh} o={(r) => cot.slice(1).map((c) => <OBang key={c.key} c={c}>{oCua(r, mts.get(r.id)!.nay, c)}</OBang>)} />}
        rong={{ tieuDe: loc.tat ? t('Lớp chưa có học viên') : t('Không có học viên nào'), nut: loc.tat ? undefined : nutTatCa(loc) }} />
      {phieu && <PanelPhieuMt hv={phieu} ds={ds.flatMap((r) => { const x = mts.get(r.id)!.nay; return x ? [phieuCua(r, x)] : []; })} onDong={() => setPhieu(null)} />}
    </section></KhungGiuHop>
  );
}
