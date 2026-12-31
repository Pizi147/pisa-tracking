import { useState, type ReactNode } from 'react';
import { lazyHop } from '../../ui/lazyHop.tsx';
import { Link, useNavigate } from 'react-router-dom';
import { useApi } from '../../lib/useApi.ts';
import { OTrong, Nhan, type ToneNhan } from '../../ui/Nhan.tsx';
import { Empty, ErrorState, Skeleton } from '../../ui/ui.tsx';
import { OTuanDay } from '../../ui/TuanDayGv.tsx';
import { toneHuong } from '../students/CacLoTrinh.tsx';
import { dich, t } from '@shared/i18n/index.ts';
import { fmtBand } from '../../lib/format.ts';
import { O_TRONG, chuPhanTram, mucTuDai, type DaiCuoiKhoa } from '@shared/domain/index.ts';
import { NhanMuc } from '../../ui/TyLe.tsx';
/* TD-NGUOI-2: hộp mở bằng thao tác — mảnh riêng, tải khi mở (`ui/lazyHop.tsx`). */
const NganTongKet = lazyHop(() => import('../students/NganTongKet.tsx').then((x) => x.NganTongKet));

type Dong = {
  studentId: number; ten: string; loTrinhId: number | null; roiSom: boolean; dauVao: number | null; /** N593: Overall tạm khi đầu vào thiếu kỹ năng. */ dauVaoTam?: { v: number; du: string }; target: number | null; soLuot: number;
  luotCuoi: { nhan: string; overall: number | null; l: number | null; r: number | null; w: number | null; w1?: number | null; w2?: number | null; s: number | null } | null; luotCuoiHuy?: string | null;
  thiThat: { ovr: number | null; l?: number | null; r?: number | null; w?: number | null; s?: number | null; ngay: string | null; khongThi: boolean } | null; ketLuan: string | null; huongTiep: string | null; huongKhoa?: string;
  giuaKhoa: { dat: number; tong: number; tyLe: number | null; huy: boolean } | null;
  cuoiKhoa: { dat: number; tong: number; tyLe: number | null; huy: boolean; dai?: DaiCuoiKhoa | null; /** "Đạt từ" của lớp. */ nguong?: number | null } | null;
};
type TongKetLop = {
  lop: { id: number; code: string; loai: 'ft' | 'thuong'; /** Đợt 50b: tên riêng của bài giữa khoá / cuối khoá (`progress` null = lớp không có). */ tenMoc?: { progress: string | null; final: string | null } };
  dai: { hocVien: number; datTarget?: number; chuaDat?: number; choKetQua?: number; lenFt?: number; lenLop?: number; hocLai?: number };
  dong: Dong[];
};

const b1 = (v: number | null | undefined) => (v === null || v === undefined ? O_TRONG : fmtBand(v));

/** Kết quả thi thật của một em FT: máy so OVR với Target lúc đóng (đã tính ở bản chụp). */
function ketQuaThi(d: Dong): { tone: ToneNhan; chu: string } | null {
  if (d.roiSom || d.huongKhoa === 'chuyen_lop' || (d.huongKhoa === 've_lo_trinh_cu' && !d.thiThat)) return null;   // N558: về lộ trình cũ mà chưa thi · em chuyển lớp (đóng-mở): không đi thi
  if (d.ketLuan === 'reached') return { tone: 'doing', chu: t('Đạt Target') };
  if (d.ketLuan === 'not_reached') return { tone: 'bad', chu: t('Chưa đạt Target') };   // OV-15a: `late` chỉ cho quá hạn
  if (d.thiThat?.ovr != null) return null;   // có Overall (kết quả cũ) mà kết luận chưa rõ: không nhãn "Chờ"
  return { tone: 'muted', chu: d.thiThat?.khongThi ? t('Không thi') : t('Chờ kết quả thi thật') };
}
const Huong = ({ d }: { d: Dong }) => (d.huongTiep ? <Nhan tone={toneHuong(d.huongTiep)}>{dich(d.huongTiep)}</Nhan> : <OTrong />);
const Gach = <OTrong />;

function Giua({ g }: { g: Dong['giuaKhoa'] }) {
  if (!g) return Gach;
  return g.huy ? <Nhan tone="done">{t('đã huỷ')}</Nhan> : <Nhan tone={g.dat === g.tong ? 'doing' : 'muted'}>{t('{a}/{b} môn', { a: g.dat, b: g.tong })}</Nhan>;
}
function Cuoi({ c }: { c: Dong['cuoiKhoa'] }) {
  if (!c) return Gach;
  if (c.huy) return <Nhan tone="done">{t('đã huỷ')}</Nhan>;
  return c.tyLe === null ? Gach : <NhanMuc muc={c.dai ? mucTuDai(c.dai, c.nguong) : null}>{chuPhanTram(c.tyLe * 100)}</NhanMuc>;
}

const So = ({ nhan, v, tone, ten }: { nhan: string; v: number | undefined; tone?: 'dat' | 'chua' | 'warn'; ten?: string }) => (
  <div title={ten} className="min-w-[120px] rounded-khung border px-3 py-1.5 max-sm:min-w-0 max-sm:flex-1 max-sm:px-2.5" style={{ background: 'var(--surface)', borderColor: 'var(--line)' }}>
    <small className="block text-xs text-slate-500">{nhan}</small>
    <strong className={`text-xl font-bold tabular-nums max-sm:text-base ${v && tone === 'dat' ? 'text-kq-bang' : v && tone === 'chua' ? 'text-kq-duoi' : v && tone === 'warn' ? 'text-soon' : 'text-slate-100'}`}>{v ?? 0}</strong>
  </div>
);

/**
 * TAB "TỔNG KẾT" CỦA LỚP ĐÃ KẾT THÚC (PR-TK, TK-9; mockup bản 2) — đứng đầu và mặc định khi lớp đã kết thúc. FT: dải số theo THI THẬT; bảng Thi thật L · R · W · S · OVR (chủ SP 08/12 bỏ MT cuối) +
 * Thi thật + Hướng tiếp. Lớp thường: Giữa khoá · Cuối khoá · Kết luận khoá. Em rời lớp sớm: chữ nhạt, cuối bảng, kết quả "—". Bấm một em → ngăn Tổng kết của em đó.
 */
export function TabTongKetLop({ classId }: { classId: number }) {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useApi<TongKetLop>(`/classes/${classId}/tong-ket`, [classId]);
  const [mo, setMo] = useState<number | null>(null);
  if (error) return <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} />;
  if (loading || !data) return <Skeleton rows={6} />;
  const ft = data.lop.loai === 'ft', tenMoc = data.lop.tenMoc, coGiua = !tenMoc || !!tenMoc.progress || data.dong.some((d) => d.giuaKhoa);
  const mot = (d: Dong) => (d.loTrinhId ? setMo(d.loTrinhId) : navigate(`/hoc-vien/${d.studentId}`));
  const ten = (d: Dong): ReactNode => (
    /* TEN-HV-LINK (chủ SP 07/11): tên = hồ sơ HV; bấm phần còn lại của hàng = panel Tổng kết như cũ. */
    <Link className="link inline-flex min-h-[44px] items-center text-left font-bold sm:min-h-0" to={`/hoc-vien/${d.studentId}`} onClick={(e) => e.stopPropagation()}>{d.ten}</Link>
  );
  const moRong = data.dong.length === 0;
  /* Đợt 71h: các ô cộng đủ số HV của lớp: HV học tới cuối mà không vào ô nào (không Target, không thi, chuyển đi…) và HV rời sớm. */
  const khac = data.dong.filter((d) => !d.roiSom && !(ft ? d.ketLuan === 'reached' || d.ketLuan === 'not_reached' || (!!d.thiThat && !d.thiThat.khongThi && d.thiThat.ovr === null) : ['len_ft', 'len_lop', 'hoc_lai'].includes(d.huongKhoa ?? '')));
  const roi = data.dong.filter((d) => d.roiSom), tenCac = (ds: Dong[]) => ds.map((d) => d.ten).join(', ');
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {ft ? (
          <>
            <So nhan={t('Học viên')} v={data.dong.length} /><So nhan={t('Đạt Target')} v={data.dai.datTarget} tone="dat" />
            <So nhan={t('Chưa đạt')} v={data.dai.chuaDat} tone="chua" /><So nhan={t('Chờ kết quả')} v={data.dai.choKetQua} />
          </>
        ) : (
          <>
            <So nhan={t('Học viên')} v={data.dong.length} /><So nhan={t('Lên FT')} v={data.dai.lenFt} /><So nhan={t('Lên lớp')} v={data.dai.lenLop} /><So nhan={t('Học lại')} v={data.dai.hocLai} tone="warn" />
          </>
        )}
        {khac.length > 0 && <So nhan={t('Khác')} v={khac.length} ten={tenCac(khac)} />}
        {roi.length > 0 && <So nhan={t('Rời sớm')} v={roi.length} ten={tenCac(roi)} />}
      </div>
      <section className="card overflow-clip">
        {moRong && <Empty title={t('Lớp chưa có học viên nào')} />}
        {!moRong && (
          <>
            {/* ≥ sm: bảng (cuộn ngang TRONG khung) */}
            <div className="hidden table-scroll bang-dinh sm:block">
              {ft ? (
                <table className="w-full min-w-[820px] text-[13px]">
                  <thead>
                    <tr className="text-[12px] text-slate-400" style={{ background: 'var(--surface-2)' }}>
                      {/* Chủ SP 08/12 (PTA quyết, thay mockup bản 2): tổng kết so ĐIỂM THI — bỏ nhóm "MT cuối", nhóm Thi thật đủ L · R · W · S · OVR. */}
                      <th colSpan={3} /><th colSpan={6} className="border-b px-3 py-1.5 text-center font-semibold" style={{ borderColor: 'var(--line)' }}>{t('Thi thật')}</th><th />
                    </tr>
                    <tr className="text-left text-[12px] text-slate-400" style={{ background: 'var(--surface-2)' }}>
                      <th className="px-3 py-2 font-semibold">{t('Học viên')}</th><th className="px-3 py-2 text-center font-semibold">{t('Đầu vào')}</th><th className="px-3 py-2 text-center font-semibold">Target</th>
                      {['L', 'R', 'W', 'S', 'OVR'].map((h, i) => <th key={i} className="w-[60px] px-3 py-2 text-center font-semibold">{h}</th>)}
                      <th className="px-3 py-2 font-semibold">{t('Kết quả')}</th><th className="px-3 py-2 font-semibold">{t('Hướng tiếp')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.dong.map((d) => {
                      const k = ketQuaThi(d);
                      return (
                        <tr key={d.studentId} onClick={() => mot(d)} className={`h-11 cursor-pointer border-t hover:bg-[color:var(--accent-soft)] ${d.roiSom ? 'hang-mo' : ''}`} style={{ borderColor: 'var(--line)' }}>
                          <td className="px-3">{ten(d)}</td>
                          <td className="px-3 text-center tabular-nums">{d.dauVaoTam ? <>{b1(d.dauVaoTam.v)}<span className="dong2 !mt-0 leading-4" title={t('{du} kỹ năng', { du: d.dauVaoTam.du })}>{d.dauVaoTam.du}</span></> : b1(d.dauVao)}</td><td className="px-3 text-center tabular-nums">{b1(d.target)}</td>
                          {[d.thiThat?.l, d.thiThat?.r, d.thiThat?.w, d.thiThat?.s].map((v, i) => <td key={i} className="px-3 text-center tabular-nums">{b1(v)}</td>)}
                          <td className="px-3 text-center font-semibold tabular-nums text-slate-100">{d.thiThat?.ovr != null && d.loTrinhId
                            /* TL-GV (v20, XM-3): bảng chỉ có OVR thi thật → OVR là ô hộp mở hộp tóm tắt 5 kỹ năng (GV nhiều tuần nhất · %). */
                            ? <OTuanDay kn="ovr" cycleId={d.loTrinhId} ten={d.ten} nhan={`OVR ${b1(d.thiThat.ovr)}`}>{b1(d.thiThat.ovr)}</OTuanDay> : b1(d.thiThat?.ovr)}</td>
                          <td className="px-3">{k ? <Nhan tone={k.tone}>{k.chu}</Nhan> : Gach}</td>
                          <td className="px-3">{d.roiSom ? Gach : <Huong d={d} />}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <table className="w-full min-w-[620px] text-[13px]">
                  <thead>
                    <tr className="text-left text-[12px] text-slate-400" style={{ background: 'var(--surface-2)' }}>
                      <th className="px-3 py-2 font-semibold">{t('Học viên')}</th>{coGiua && <th className="px-3 py-2 font-semibold">{tenMoc?.progress ?? 'Progress Test'}</th>}<th className="px-3 py-2 font-semibold">{tenMoc?.final ?? 'Final Test'}</th><th className="px-3 py-2 font-semibold">{t('Kết luận khoá')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.dong.map((d) => (
                      <tr key={d.studentId} onClick={() => mot(d)} className={`h-11 cursor-pointer border-t hover:bg-[color:var(--accent-soft)] ${d.roiSom ? 'hang-mo' : ''}`} style={{ borderColor: 'var(--line)' }}>
                        <td className="px-3">{ten(d)}</td>{coGiua && <td className="px-3"><Giua g={d.giuaKhoa} /></td>}<td className="px-3"><Cuoi c={d.cuoiKhoa} /></td>
                        <td className="px-3">{d.roiSom ? Gach : <Huong d={d} />}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            {/* < sm: mỗi em một thẻ */}
            <ul className="m-0 list-none p-0 sm:hidden">
              {data.dong.map((d) => {
                const k = ketQuaThi(d);
                return (
                  <li key={d.studentId} className={`border-t px-3 py-2.5 first:border-t-0 ${d.roiSom ? 'hang-mo' : ''}`} style={{ borderColor: 'var(--line)' }}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        {ten(d)}
                        {ft && <div className="text-xs text-slate-500">Target <span className="tabular-nums">{b1(d.target)}</span></div>}
                      </div>
                      {ft ? (k ? <Nhan tone={k.tone}>{k.chu}</Nhan> : null) : (d.roiSom ? null : <Huong d={d} />)}
                    </div>
                    <dl className="m-0 mt-1.5 grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1 text-[13px]">
                      {ft ? (
                        <>
                          <dt className="text-slate-500">{t('Thi thật')}</dt><dd className="m-0 tabular-nums">{d.thiThat?.ovr != null ? <>L {b1(d.thiThat.l)} · R {b1(d.thiThat.r)} · W {b1(d.thiThat.w)} · S {b1(d.thiThat.s)} · OVR {d.loTrinhId ? <OTuanDay kn="ovr" cycleId={d.loTrinhId} ten={d.ten} nhan={`OVR ${b1(d.thiThat.ovr)}`}>{b1(d.thiThat.ovr)}</OTuanDay> : b1(d.thiThat.ovr)}</> : O_TRONG}</dd>
                          <dt className="text-slate-500">{t('Hướng tiếp')}</dt><dd className="m-0">{d.roiSom ? O_TRONG : <Huong d={d} />}</dd>
                        </>
                      ) : (
                        <>
                          {coGiua && <><dt className="text-slate-500">{tenMoc?.progress ?? 'Progress Test'}</dt><dd className="m-0"><Giua g={d.giuaKhoa} /></dd></>}
                          <dt className="text-slate-500">{tenMoc?.final ?? 'Final Test'}</dt><dd className="m-0"><Cuoi c={d.cuoiKhoa} /></dd>
                        </>
                      )}
                    </dl>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>
      {mo !== null && <NganTongKet cycleId={mo} onClose={() => setMo(null)} onDoi={reload} />}
    </div>
  );
}
