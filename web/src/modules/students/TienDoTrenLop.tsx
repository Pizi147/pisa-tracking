import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { api, invalidate } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { fmtBand } from '../../lib/format.ts';
import { NutLuat } from '../../ui/NutLuat.tsx';
import { Truong } from '../../ui/KhungPanel.tsx';
import { ONgay } from '../../ui/ONgay.tsx';
import { useLoiForm } from '../../ui/loiForm.tsx';
import { ChuDich } from '../../ui/ChuDich.tsx';
import { KhoaNho } from '../cases/FormPa.tsx';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { BAI_LOP_NHAN_XET_TOI_DA, BAI_LOP_TEN_TOI_DA, BAI_LOP_THANG_TOI_DA, kiemBand, mondayOfDate, tenMonNgan } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import { OVERALL, type ChonKn } from './HanhTrinhKyNang.tsx';

/** `GET /students/:id/bai-tren-lop` (SV-BAI-LOP-2): kết quả tuỳ chọn — điểm / thang của bài HOẶC band; nhận xét tuỳ chọn (cần ít nhất một trong ba). */
export type Bai = {
  id: number; classId: number; lop: string; skill: string; tenBai: string | null; diem: number | null; thang: number | null; band: number | null;
  tuan: string; tuanMa: string; nhanXet: string | null; ghiBoi: string | null; suaBoi: string | null; sua: boolean;
};
/** Góp ý tuần cũ của em (chỉ đọc từ 27/10) — mọi lớp, mã lớp lúc ghi. */
type GopY = { id: number; classId: number; lop: string; skill: string; noiDung: string; tuan: string; tuanMa: string; ghiBoi: string | null };
/** S12: ô "Cả lớp" (`tien_do_lop`) của các lớp em học — chỉ đọc ở đây, sửa ở hồ sơ lớp (mockup v37 K7, [XM-2]). */
type LopGhi = { id: number; classId: number; lop: string; skill: string; tuan: string; tuanMa: string; noiDung: string; nguoi: string | null };
export type DsBai = { bai: Bai[]; gopY: GopY[]; lop: { classId: number; code: string; kyNang: string[] }[]; lopGhi?: LopGhi[] };
type Dong = ({ loai: 'bai' } & Bai) | ({ loai: 'gy' } & GopY) | ({ loai: 'lop' } & LopGhi);
const THU_TU = { bai: 0, lop: 1, gy: 2 } as const;
/** Hồ sơ lớp › Học viên › Tiến độ trên lớp, đúng tuần. */
const duongTienDoLop = (classId: number, tuan?: string) => `/hoc-vien/lop/${classId}?che-do=tien-do${tuan ? `&tuan=${tuan}` : ''}`;
/** Thân gửi máy chủ — cũng là bản chụp để Hoàn tác (sửa → PUT bản cũ; xoá → POST lại). */
type Than = { skill: string; tuan: string; tenBai: string | null; diem: number | null; thang: number | null; band: number | null; nhanXet: string | null };
export type VuaLuu = { id: number | null; chu: string; hoanTac: () => Promise<unknown> };

/** N263: FT ghi W1 / W2 riêng; dòng "writing" cũ (Góp ý tuần FT) hiện ở cả W1 lẫn W2. */
const khopKn = (skill: string, kn: ChonKn) => skill === kn || (skill === 'writing' && (kn === 'writing1' || kn === 'writing2'));
const so = (d: number) => (Number.isInteger(d) ? String(d) : String(Math.round(d * 100) / 100));
const thanCua = (b: Bai): Than => ({ skill: b.skill, tuan: b.tuan, tenBai: b.tenBai, diem: b.diem, thang: b.thang, band: b.band, nhanXet: b.nhanXet });
/** ≤ 6 dòng hiện hết; dài hơn → 5 dòng + "Xem thêm n dòng" (mockup M5: không "Xem thêm 1 dòng"). */
const TOI_DA = 5;
const HOAN_TAC_MS = 10_000;

/**
 * TIẾN ĐỘ TRÊN LỚP — cột trái dưới Hành trình (UI-HO-SO-HV-2, mockup M5 `thiet-ke/v7/ho-so-hv.html` khu "Tiến độ trên lớp"): danh sách gọn mới trước —
 * dòng 1 tuần · (kỹ năng khi Overall) · người ghi (+ mã lớp lúc ghi khi khác lớp đang học); dòng 2 kết quả ("Part 2 · 6/10" / "Band 6.0") + nhận xét
 * (`ChuDich`). Góp ý tuần cũ: nhãn khoá, chỉ đọc. "+ Ghi tiến độ" và bấm dòng mình sửa được → form NGAY TRONG CỘT (không panel); lưu xong dòng viền nhấn +
 * "✓ Đã lưu · Hoàn tác" (10 giây; xoá cũng Hoàn tác được). Thang riêng: không vào MT / Overall / KPI. Quyền ghi do máy chủ (`lop[].kyNang`, `sua`).
 */
export function TienDoTrenLop({ studentId, lopNay, chon, ct, homNay, onRe, kns = [], tenKn, anKhiRong = false }: {
  studentId: number; lopNay: number | null; chon: ChonKn; ct: string | null; homNay: string;
  /** U02 dòng 5 (N33 ②): kỹ năng của lộ trình (thứ tự ô điểm) — Overall = mỗi kỹ năng MỘT dòng gần nhất, chỉ đọc; ghi / sửa khi chọn kỹ năng. */
  kns?: string[];
  /** Tên kỹ năng đang chọn ở tiêu đề ("Tiến độ trên lớp · Listening"). */
  tenKn?: string;
  /** Rê / focus một dòng → tuần của dòng (Hành trình tô cột tuần đó); rời → null. */
  onRe?: (tuan: string | null) => void;
  /** A3-21 (③ K9b): hồ sơ lưu trữ — rỗng thì không vẽ (Case chiếm cả hàng). */
  anKhiRong?: boolean;
}) {
  const duong = `/students/${studentId}/bai-tren-lop`;
  const { data, error, reload } = useApi<DsBai>(duong, [studentId]);
  const [du, setDu] = useState(false);
  const [mo, setMo] = useState<Bai | 'moi' | null>(null);
  const [vua, setVua] = useState<VuaLuu | null>(null);
  const [loiHoanTac, setLoiHoanTac] = useState<string | null>(null);
  useEffect(() => { if (!vua) return undefined; const h = setTimeout(() => setVua(null), HOAN_TAC_MS); return () => clearTimeout(h); }, [vua]);
  const kn = chon === OVERALL ? null : chon;
  const ds: Dong[] = [
    ...(data?.bai ?? []).map((b) => ({ loai: 'bai' as const, ...b })),
    ...(data?.gopY ?? []).map((g) => ({ loai: 'gy' as const, ...g })),
    /* S12 (K7): dòng "Cả lớp" chỉ khi chọn MỘT kỹ năng — Overall không thêm (đỡ dài). */
    ...(kn ? (data?.lopGhi ?? []).map((l) => ({ loai: 'lop' as const, ...l })) : []),
  ].filter((d) => !kn || khopKn(d.skill, kn)).sort((a, b) => b.tuan.localeCompare(a.tuan) || THU_TU[a.loai] - THU_TU[b.loai] || b.id - a.id);
  const hien = du || ds.length <= TOI_DA + 1 ? ds : ds.slice(0, TOI_DA);
  const tomTat = !kn && kns.length > 0;
  const knTomTat = [...new Set(kns)];
  const ghiDuoc = !tomTat && (data?.lop ?? []).some((l) => l.kyNang.length && (!kn || l.kyNang.includes(kn)));
  const taiLai = () => { invalidate(duong); reload(); };
  const xong = (x: VuaLuu) => { setMo(null); setLoiHoanTac(null); setVua(x); taiLai(); };
  const hoanTac = async () => {
    if (!vua) return;
    try { await vua.hoanTac(); setVua(null); setLoiHoanTac(null); taiLai(); } catch (e: any) { setLoiHoanTac(e?.message ?? t('Chưa hoàn tác được')); }
  };
  const baoXong = (
    <p className="m-0 flex flex-wrap items-center gap-x-2.5 text-[13px] font-semibold text-ok" role="status">
      ✓ {vua?.chu}
      <button type="button" className="link appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold max-sm:min-h-[44px]" onClick={() => void hoanTac()}>{t('Hoàn tác')}</button>
      {loiHoanTac && <span className="font-normal text-bad" role="alert">{loiHoanTac}</span>}
    </p>
  );
  const tieuDe = kn && tenKn ? t('Tiến độ trên lớp · {kn}', { kn: tenKn }) : t('Tiến độ trên lớp');
  const nutLuat = <NutLuat label={t('Tiến độ trên lớp là gì')}>{t('GV ghi tuỳ ý: nhận xét, có thể kèm điểm bài hoặc band · không vào MT, Overall, KPI · góp ý tuần cũ chỉ đọc.')}</NutLuat>;
  /* HS2 (mockup v18, chủ SP 10/11 — Tiến độ luôn cột trái, Case cột phải): rỗng → thẻ gọn hai hàng, không ngăn đầu thẻ: tên · ⓘ / "Chưa có ghi nhận" · + Ghi tiến độ.
     Đang có form, báo "Đã lưu / Đã xoá · Hoàn tác" thì vẽ thẻ đủ như cũ. */
  const rong = !!data && !error && !vua && mo !== 'moi' && (tomTat ? !knTomTat.some((k) => ds.some((x) => khopKn(x.skill, k))) : !ds.length);
  if (rong && anKhiRong) return null;
  if (rong) {
    return (
      /* v26 (A3): thẻ rỗng MỘT hàng khi đủ rộng — tên ⓘ │ "Chưa có ghi nhận" │ nút phải; hẹp (375) xuống hai hàng. */
      <section className="card flex min-h-[52px] min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-2" aria-label={t('Tiến độ trên lớp')}>
        <span className="flex min-w-0 items-center gap-x-2.5"><h2 className="m-0 text-[16px] font-bold text-slate-100">{tieuDe}</h2>{nutLuat}</span>
        <span className="order-3 min-w-0 flex-[1_1_calc(100%-140px)] text-[14px] text-slate-400 sm:order-none sm:flex-[1_1_0]">{t('Chưa có ghi nhận')}</span>
        {ghiDuoc && <button type="button" className="btn btn-sm order-4 ml-auto max-sm:min-h-[44px] sm:order-none" onClick={() => setMo('moi')}>{t('+ Ghi tiến độ')}</button>}
      </section>
    );
  }
  return (
    <section className="card flex min-w-0 flex-col [container-type:inline-size]" aria-label={t('Tiến độ trên lớp')}>
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 border-b px-4 py-3" style={{ borderColor: 'var(--line)' }}>
        <h2 className="m-0 text-[16px] font-bold text-slate-100">{tieuDe}</h2>
        {nutLuat}
        <span className="ml-auto flex items-center gap-x-3">
          {!tomTat && lopNay != null && <Link className="link text-[13px] font-semibold max-sm:min-h-[44px]" to={duongTienDoLop(lopNay)}>{t('Cả lớp ›')}</Link>}
          {ghiDuoc && mo !== 'moi' && <button type="button" className="btn btn-sm max-sm:min-h-[44px]" onClick={() => setMo('moi')}>{t('+ Ghi tiến độ')}</button>}
        </span>
      </div>
      {tomTat ? (
        error ? <div className="px-4 py-3"><ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /></div>
          : !data ? <div className="px-4 py-3"><Skeleton rows={3} /></div>
          /* Chưa kỹ năng nào có ghi nhận → thẻ gọn (`rong`, HS2) ở trên. */
          : (
            /* v26 (A1 / A2): khung ≥ 740 = MỘT hàng ô chia đều, mỗi kỹ năng một ô (ô chưa có ghi nhận vẫn giữ chỗ); hẹp (375) = mỗi kỹ năng một dòng. Không cắt "…". */
            <ul className="m-0 grid list-none p-0 [@container(min-width:740px)]:[grid-template-columns:repeat(var(--n),minmax(0,1fr))]" style={{ '--n': knTomTat.length } as CSSProperties}>
              {knTomTat.map((k) => {
                const d = ds.find((x) => khopKn(x.skill, k));
                return (
                  <li key={k} className="grid grid-cols-[40px_minmax(0,1fr)] items-start gap-x-3 border-t px-4 py-3 first:border-t-0 [@container(min-width:740px)]:grid-cols-[auto_minmax(0,1fr)] [@container(min-width:740px)]:content-start [@container(min-width:740px)]:gap-y-1.5 [@container(min-width:740px)]:border-l [@container(min-width:740px)]:border-t-0 [@container(min-width:740px)]:pb-3.5 [@container(min-width:740px)]:first:border-l-0"
                    style={{ borderColor: 'var(--line)' }}
                    onMouseEnter={d ? () => onRe?.(d.tuan) : undefined} onMouseLeave={d ? () => onRe?.(null) : undefined}>
                    <span className="the-kn dac">{tenMonNgan(ct, k)}</span>
                    {d ? (
                      <span className="flex min-w-0 flex-col gap-1 [@container(min-width:740px)]:contents">
                        <span className="flex flex-wrap gap-1.5 [@container(min-width:740px)]:self-center"><span className="the-phu nhat tabular-nums">{d.tuanMa}</span></span>
                        <span className="break-words text-[14px] leading-normal text-slate-200 [@container(min-width:740px)]:col-span-2">
                          {d.loai !== 'bai' ? <ChuDich chu={d.noiDung} nguon={{ bang: d.loai === 'gy' ? 'gop_y_tuan' : 'tien_do_lop', id: d.id, cot: 'noi_dung', hv: studentId }} />
                            : <><KetQuaBai b={d} />{d.nhanXet && <ChuDich chu={d.nhanXet} nguon={{ bang: 'bai_tren_lop', id: d.id, cot: 'nhan_xet' }} />}</>}
                        </span>
                      </span>
                    ) : <span className="pt-0.5 text-[14px] text-slate-400 [@container(min-width:740px)]:col-span-2 [@container(min-width:740px)]:pt-0">{t('Chưa có ghi nhận')}</span>}
                  </li>
                );
              })}
            </ul>
          )
      ) : <div className="flex flex-col gap-2 px-4 py-3">
        {mo === 'moi' && data && <FormTienDo duong={duong} bai={null} lop={data.lop} lopNay={lopNay} knDau={kn} ct={ct} homNay={homNay} onHuy={() => setMo(null)} onXong={xong} />}
        {vua && vua.id === null && baoXong}
        {error ? <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} />
          : !data ? <Skeleton rows={3} />
          : !ds.length ? (mo !== 'moi' && <p className="m-0 py-2 text-[14px] text-slate-400">{t('Chưa có ghi nhận nào.')}</p>)
          : (
            <ul className="m-0 flex list-none flex-col p-0">
              {hien.map((d) => {
                if (d.loai === 'bai' && mo !== 'moi' && mo?.id === d.id) {
                  return <li key={`b${d.id}`} className="py-2"><FormTienDo duong={duong} bai={d} lop={data.lop} lopNay={lopNay} knDau={kn} ct={ct} homNay={homNay} onHuy={() => setMo(null)} onXong={xong} /></li>;
                }
                const laVua = d.loai === 'bai' && vua?.id === d.id;
                const sua = d.loai === 'bai' && d.sua && !mo;
                const ai = d.loai === 'bai' ? d.suaBoi ?? d.ghiBoi : d.loai === 'lop' ? d.nguoi : d.ghiBoi;
                return (
                  <li key={`${d.loai}${d.id}`} onMouseEnter={() => onRe?.(d.tuan)} onMouseLeave={() => onRe?.(null)}
                    className={`grid gap-1 border-b py-2.5 text-[14px] last:border-b-0 [@container(min-width:740px)]:grid-cols-[96px_minmax(0,1fr)_220px] [@container(min-width:740px)]:items-center [@container(min-width:740px)]:gap-x-4 ${laVua ? 'my-0.5 rounded-[10px] border px-2.5' : ''} ${d.loai === 'lop' ? '-mx-4 px-4' : ''}`}
                    style={laVua ? { borderColor: 'var(--accent)', boxShadow: '0 0 0 1px var(--accent)' } : d.loai === 'lop' ? { borderColor: 'var(--line)', background: 'var(--surface-2)' } : { borderColor: 'var(--line)' }}>
                    {/* Dòng sửa được: cả dòng là MỘT nút (Tab + Enter), chữ nhận xét vẫn chọn / dịch được ở dòng 2.
                        v26 (A4): khung ≥ 740 = MỘT hàng ba cột tuần │ kết quả + nhận xét │ người ghi — nút phủ cả hàng (lưới con), chữ nhận xét đặt đè lên cột giữa. */}
                    <div className="flex items-baseline gap-2 text-[13px] [@container(min-width:740px)]:col-span-3 [@container(min-width:740px)]:col-start-1 [@container(min-width:740px)]:row-start-1 [@container(min-width:740px)]:grid [@container(min-width:740px)]:grid-cols-subgrid [@container(min-width:740px)]:items-center">
                      {sua ? (
                        <button type="button" className="flex min-w-0 flex-1 appearance-none items-baseline gap-2 border-0 bg-transparent p-0 text-left text-[13px] text-slate-100 hover:underline max-sm:-my-3.5 max-sm:py-3.5 [@container(min-width:740px)]:col-span-3 [@container(min-width:740px)]:grid [@container(min-width:740px)]:grid-cols-subgrid [@container(min-width:740px)]:items-center [@container(min-width:740px)]:self-stretch"
                          title={t('Sửa / xoá')} onClick={() => setMo(d as Bai)} onFocus={() => onRe?.(d.tuan)} onBlur={() => onRe?.(null)}>
                          <DauDong d={d} kn={kn} ct={ct} lopNay={lopNay} ai={ai} />
                        </button>
                      ) : <span className="flex min-w-0 flex-1 items-baseline gap-2 [@container(min-width:740px)]:col-span-3 [@container(min-width:740px)]:grid [@container(min-width:740px)]:grid-cols-subgrid [@container(min-width:740px)]:items-center"><DauDong d={d} kn={kn} ct={ct} lopNay={lopNay} ai={ai} /></span>}
                    </div>
                    <div className={`min-w-0 break-words text-slate-200 [@container(min-width:740px)]:col-start-2 [@container(min-width:740px)]:row-start-1 ${sua ? 'cursor-pointer' : ''}`}
                      /* v26: chữ nằm đè lên nút của hàng (3 cột) → bấm vào chữ cũng mở sửa, trừ khi đang bôi chọn chữ hoặc bấm nút / link trong chữ (Dịch…). */
                      onClick={sua ? (e) => { if (window.getSelection()?.toString() || (e.target as HTMLElement).closest('button,a')) return; setMo(d as Bai); } : undefined}>
                      {d.loai === 'lop' ? (
                        <>
                          <Link className="mr-2 inline-block whitespace-nowrap rounded-md border px-[7px] text-[13px] font-semibold no-underline" style={{ borderColor: 'var(--line-strong)', color: 'var(--accent)' }}
                            to={duongTienDoLop(d.classId, d.tuan)} title={t('Hồ sơ lớp · Tiến độ trên lớp')}>{t('Cả lớp ›')}</Link>
                          <ChuDich chu={d.noiDung} nguon={{ bang: 'tien_do_lop', id: d.id, cot: 'noi_dung', hv: studentId }} />
                        </>
                      ) : d.loai === 'gy' ? (
                        <>
                          <span className="mr-1.5 inline-flex h-5 items-center gap-1 whitespace-nowrap rounded border px-1.5 align-[1px] text-[12px] font-semibold text-slate-400" style={{ borderColor: 'var(--line-strong)' }}
                            aria-label={t('Góp ý tuần (chỉ đọc)')}><KhoaNho />{t('Góp ý tuần')}</span>
                          <ChuDich chu={d.noiDung} nguon={{ bang: 'gop_y_tuan', id: d.id, cot: 'noi_dung' }} />
                        </>
                      ) : (
                        <>
                          <KetQuaBai b={d} />
                          {d.nhanXet && <ChuDich chu={d.nhanXet} nguon={{ bang: 'bai_tren_lop', id: d.id, cot: 'nhan_xet' }} />}
                        </>
                      )}
                    </div>
                    {laVua && baoXong}
                  </li>
                );
              })}
            </ul>
          )}
        {ds.length > TOI_DA + 1 && (
          <button type="button" className="link self-start appearance-none border-0 bg-transparent p-0 text-[13px] max-sm:min-h-[44px]" aria-expanded={du} onClick={() => setDu(!du)}>
            {du ? t('Thu gọn ▴') : t('Xem thêm {n} dòng ▾', { n: ds.length - TOI_DA })}
          </button>
        )}
      </div>}
    </section>
  );
}

function DauDong({ d, kn, ct, lopNay, ai }: { d: Dong; kn: string | null; ct: string | null; lopNay: number | null; ai: string | null }) {
  return (
    <>
      <span className="flex items-baseline gap-2 whitespace-nowrap [@container(min-width:740px)]:col-start-1">
        <span className="font-semibold tabular-nums">{d.tuanMa}</span>
        {!kn && <span className="font-bold text-slate-400">{tenMonNgan(ct, d.skill)}</span>}
      </span>
      <span className="ml-auto min-w-0 text-right text-slate-400 [@container(min-width:740px)]:col-start-3 [@container(min-width:740px)]:ml-0">
        {ai ?? '—'}{d.classId !== lopNay && <> · <span className="font-semibold text-soon">{d.lop}</span></>}
      </span>
    </>
  );
}

/** "Part 2 · 6/10" · "Band 6.0" · chỉ tên bài — chip nhấn nhạt; không có gì thì không vẽ. */
export function KetQuaBai({ b }: { b: Pick<Bai, 'tenBai' | 'diem' | 'thang' | 'band'> }) {
  const kq = b.diem != null && b.thang != null ? <span className="tabular-nums">{so(b.diem)}/{so(b.thang)}</span>
    : b.band != null ? <>Band <span className="tabular-nums">{fmtBand(b.band)}</span></> : null;
  if (!kq && !b.tenBai) return null;
  return (
    <span className="mr-1.5 inline-block rounded-md bg-[color:var(--accent-soft)] px-[7px] font-bold text-slate-100">
      {b.tenBai}{b.tenBai && kq ? ' · ' : ''}{kq}
    </span>
  );
}

type Kieu = 'khong' | 'diem' | 'band';
const nutChon = (chon: boolean) => `btn btn-sm min-w-[44px] max-sm:min-h-[44px] ${chon ? 'border-[color:var(--accent)] bg-[color:var(--accent-soft)] text-[color:var(--accent)]' : ''}`;

/**
 * FORM GHI / SỬA TIẾN ĐỘ TẠI CHỖ (mockup M5 ① ② ③): Kỹ năng * · Tuần * (`ONgay`) · Kết quả tuỳ chọn Không có | Điểm (x / y) | Band · Tên bài tuỳ chọn · Nhận xét.
 * Nhận xét KHÔNG bắt buộc (chủ SP 27/10) — cần ít nhất một trong nhận xét / x/y / band: chọn "Không có" thì Nhận xét thành bắt buộc. Lỗi lưu: ở lại, giữ
 * chữ, nút thành "Thử lại". Enter (ô một dòng) / Ctrl + Enter (nhận xét) = Lưu, Esc = Huỷ.
 * S12 `gon` (hộp nhỏ ô em ở hồ sơ lớp, mockup v37 K4): kỹ năng + tuần đã biết từ ô — ẩn hai ô đó, tiêu đề "Tên em · Kỹ năng · tuần".
 */
export function FormTienDo({ duong, bai, lop, lopNay, knDau, ct, homNay, onHuy, onXong, gon, onDaSua }: {
  duong: string; bai: Bai | null; lop: DsBai['lop']; lopNay: number | null; knDau: string | null; ct: string | null; homNay: string;
  onHuy: () => void; onXong: (x: VuaLuu) => void;
  gon?: { tieuDe: string; tuan: string };
  /** Báo nơi gọi đã gõ khác chưa (hộp neo: bấm ngoài chỉ đóng khi chưa sửa). */
  onDaSua?: (daSua: boolean) => void;
}) {
  const lf = useLoiForm();
  const lopGhi = lop.filter((l) => l.kyNang.length);
  const lopDau = bai ? lop.find((l) => l.classId === bai.classId) : lopGhi.find((l) => l.classId === lopNay && (!knDau || l.kyNang.includes(knDau))) ?? lopGhi.find((l) => !knDau || l.kyNang.includes(knDau)) ?? lopGhi[0];
  const classId = lopDau?.classId ?? null;
  const kyNang = lopDau?.kyNang ?? [];
  const [skill, setSkill] = useState(bai?.skill ?? (knDau && kyNang.includes(knDau) ? knDau : kyNang[0] ?? ''));
  const [kieu, setKieu] = useState<Kieu>(bai?.diem != null ? 'diem' : bai?.band != null ? 'band' : 'khong');
  const [tenBai, setTenBai] = useState(bai?.tenBai ?? '');
  const [diem, setDiem] = useState(bai?.diem != null ? so(bai.diem) : '');
  const [thang, setThang] = useState(bai?.thang != null ? so(bai.thang) : '10');
  const [band, setBand] = useState(bai?.band != null ? fmtBand(bai.band) : '');
  const [tuan, setTuan] = useState(bai?.tuan ?? gon?.tuan ?? mondayOfDate(homNay));
  const [nhanXet, setNhanXet] = useState(bai?.nhanXet ?? '');
  const [busy, setBusy] = useState(false);
  const dang = useRef(false);   // V12 ⑨: chống bấm đôi
  const [loi, setLoi] = useState<string | null>(null);
  const soDiem = Number(diem.replace(',', '.')), soThang = Number(thang.replace(',', '.')), soBand = Number(band.replace(',', '.').replace(/^b/i, ''));
  const loiBand = kieu === 'band' ? (!band.trim() ? t('Chưa nhập') : kiemBand(soBand)) : null;
  const loiO = [
    ...(!skill ? [{ khoa: 'kn', nhan: t('Kỹ năng'), lyDo: t('Chưa chọn') }] : []),
    ...(!tuan ? [{ khoa: 'tuan', nhan: t('Tuần'), lyDo: t('Chưa chọn') }] : []),
    ...(kieu === 'diem' && (!thang.trim() || !Number.isFinite(soThang) || soThang <= 0 || soThang > BAI_LOP_THANG_TOI_DA)
      ? [{ khoa: 'thang', nhan: t('Thang'), lyDo: t('Lớn hơn 0, không quá {n}', { n: BAI_LOP_THANG_TOI_DA }) }] : []),
    ...(kieu === 'diem' && (!diem.trim() || !Number.isFinite(soDiem) || soDiem < 0 || (Number.isFinite(soThang) && soDiem > soThang))
      ? [{ khoa: 'diem', nhan: t('Điểm'), lyDo: t('Từ 0 tới thang') }] : []),
    ...(loiBand ? [{ khoa: 'band', nhan: 'Band', lyDo: loiBand }] : []),
    ...(kieu === 'khong' && !nhanXet.trim() ? [{ khoa: 'nx', nhan: t('Nhận xét'), lyDo: t('Nhập nhận xét — hoặc chọn kết quả Điểm / Band') }] : []),
  ];
  const than: Than = {
    skill, tuan, tenBai: tenBai.trim() || null, nhanXet: nhanXet.trim() || null,
    diem: kieu === 'diem' ? soDiem : null, thang: kieu === 'diem' ? soThang : null, band: kieu === 'band' ? soBand : null,
  };
  /* Esc chỉ đóng khi chưa gõ gì — không mất chữ vì một phím. Nút trái theo luật S3: chưa sửa "Đóng", đã sửa "Huỷ thay đổi". */
  const goc = useRef(JSON.stringify(than));
  const daSua = JSON.stringify(than) !== goc.current;
  useEffect(() => { onDaSua?.(daSua); }, [daSua]); // eslint-disable-line react-hooks/exhaustive-deps
  const gui = async (xoa = false) => {
    if (dang.current) return;
    if (!xoa) {
      lf.bam();
      if (loiO.length) { document.getElementById(lf.oId(loiO[0].khoa))?.focus(); return; }
    }
    dang.current = true; setBusy(true); setLoi(null);
    try {
      if (xoa && bai) {
        await api.del(`/bai-tren-lop/${bai.id}`);
        const cu = thanCua(bai);
        onXong({ id: null, chu: t('Đã xoá {tuan}', { tuan: bai.tuanMa }), hoanTac: () => api.post(duong, { classId: bai.classId, ...cu }) });
      } else if (bai) {
        await api.put(`/bai-tren-lop/${bai.id}`, than);
        const cu = thanCua(bai);
        onXong({ id: bai.id, chu: t('Đã lưu'), hoanTac: () => api.put(`/bai-tren-lop/${bai.id}`, cu) });
      } else {
        const r = await api.post<{ id: number }>(duong, { classId, ...than });
        onXong({ id: r.id, chu: t('Đã lưu'), hoanTac: () => api.del(`/bai-tren-lop/${r.id}`) });
      }
    } catch (e: any) { setLoi(e?.message ?? t('Không lưu được')); } finally { dang.current = false; setBusy(false); }
  };
  const phim = (e: KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Escape' && !busy && !daSua) { e.preventDefault(); onHuy(); return; }
    if (e.key !== 'Enter') return;
    const el = e.target as HTMLElement;
    if (el.tagName === 'TEXTAREA' ? e.ctrlKey || e.metaKey : el.tagName === 'INPUT') { e.preventDefault(); void gui(); }
  };
  const lopCode = lopDau?.code ?? null;
  return (
    <div role="group" aria-label={bai ? t('Sửa tiến độ') : t('Ghi tiến độ')} onKeyDown={phim}
      className={gon ? 'grid gap-3' : 'grid gap-3 rounded-[10px] border p-3'} style={gon ? undefined : { borderColor: 'var(--accent)', background: 'var(--surface)' }}>
      <h3 className="m-0 text-[14px] font-bold text-slate-100">
        {gon ? gon.tieuDe : <>{bai ? t('Sửa tiến độ') : t('Ghi tiến độ')}{lopCode && lopDau?.classId !== lopNay && <span className="font-semibold text-soon"> · {lopCode}</span>}</>}
      </h3>
      {!classId ? <p className="m-0 text-[13px] text-slate-400">{t('Bạn không ghi được tiến độ trên lớp của học viên này.')}</p> : <>
        {!gon && <div className="flex flex-wrap items-start gap-3">
          <Truong nhan={t('Kỹ năng')} batBuoc as="div" loi={lf.loiCua(loiO, 'kn')}>
            <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={t('Kỹ năng')} id={lf.oId('kn')}>
              {kyNang.map((k) => <button key={k} type="button" role="radio" aria-checked={skill === k} disabled={busy} onClick={() => setSkill(k)} className={nutChon(skill === k)}>{tenMonNgan(ct, k)}</button>)}
            </div>
          </Truong>
          <div className="min-w-[180px] flex-1">
            <Truong nhan={t('Tuần')} batBuoc loi={lf.loiCua(loiO, 'tuan')}>
              <ONgay kieu="tuan" value={tuan} onChange={setTuan} toiDa={homNay} id={lf.oId('tuan')} onBlur={lf.roi('tuan')} invalid={!!lf.loiCua(loiO, 'tuan')} />
            </Truong>
          </div>
        </div>}
        <Truong nhan={t('Kết quả')} tuyChon as="div">
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={t('Kiểu kết quả')}>
            {([['khong', t('Không có')], ['diem', t('Điểm')], ['band', 'Band']] as const).map(([k, chu]) => (
              <button key={k} type="button" role="radio" aria-checked={kieu === k} disabled={busy} onClick={() => setKieu(k)} className={nutChon(kieu === k)}>{chu}</button>
            ))}
          </div>
        </Truong>
        {kieu === 'diem' && (
          <div className="flex items-start gap-2">
            <Truong nhan={t('Điểm')} loi={lf.loiCua(loiO, 'diem')}>
              <input className="field w-20 text-center tabular-nums" inputMode="decimal" value={diem} disabled={busy} onChange={(e) => setDiem(e.target.value)} {...lf.o(loiO, 'diem')} />
            </Truong>
            <span aria-hidden className="pt-8 text-slate-400">/</span>
            <Truong nhan={t('Thang')} loi={lf.loiCua(loiO, 'thang')}>
              <input className="field w-20 text-center tabular-nums" inputMode="decimal" value={thang} disabled={busy} onChange={(e) => setThang(e.target.value)} {...lf.o(loiO, 'thang')} />
            </Truong>
          </div>
        )}
        {kieu === 'band' && (
          <Truong nhan="Band" loi={lf.loiCua(loiO, 'band')}>
            <input className="field w-24 text-center tabular-nums" inputMode="decimal" placeholder="5.5" value={band} disabled={busy} onChange={(e) => setBand(e.target.value)} {...lf.o(loiO, 'band')} />
          </Truong>
        )}
        <Truong nhan={t('Tên bài')} tuyChon>
          <input className="field w-full" maxLength={BAI_LOP_TEN_TOI_DA} value={tenBai} disabled={busy} onChange={(e) => setTenBai(e.target.value)} placeholder={t('Ví dụ: Part 3 so sánh')} />
        </Truong>
        <Truong nhan={t('Nhận xét')} loi={lf.loiCua(loiO, 'nx')}>
          <textarea className="field w-full" rows={2} maxLength={BAI_LOP_NHAN_XET_TOI_DA} value={nhanXet} disabled={busy} onChange={(e) => setNhanXet(e.target.value)} {...lf.o(loiO, 'nx')} />
        </Truong>
        {loi && <p className="m-0 text-[13px] font-semibold text-bad" role="alert">⚠ {loi} {t('— chữ vẫn còn.')}</p>}
        <div className="flex flex-wrap items-center gap-2">
          {bai && <button type="button" className="btn btn-danger min-h-[44px] sm:min-h-0" disabled={busy} onClick={() => void gui(true)}>{t('Xoá')}</button>}
          <span className="flex-1" />
          <button type="button" className="btn min-h-[44px] sm:min-h-0" disabled={busy} onClick={onHuy}>{daSua ? t('Huỷ thay đổi') : t('Đóng')}</button>
          <button type="button" className="btn btn-primary min-h-[44px] max-sm:flex-1 sm:min-h-0" aria-busy={busy} onClick={() => void gui()}>
            {busy ? t('Đang lưu…') : loi ? t('Thử lại') : t('Lưu')}
          </button>
        </div>
      </>}
    </div>
  );
}
