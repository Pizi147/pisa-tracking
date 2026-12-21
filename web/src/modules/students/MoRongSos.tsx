import { Fragment, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../../lib/useApi.ts';
import { fmtBand } from '../../lib/format.ts';
import { ODiem } from '../../ui/ODiem.tsx';
import { ChipDaHuy, DauQuaHan, LOP_MUC_HAN } from '../../ui/Nhan.tsx';
import { ChuPa, tenViecTiep } from '../../ui/ChuDich.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { BAND, KHOI, KN, MUC_H, NHAN_KN, NutHoSoEm, TAG, caseKn, type Kn } from '../classes/BangHoSoLop.tsx';
import { chuChuaNguyenNhan, type CaseTomTat, type DongSos } from './BangSos.tsx';
import type { ViecEm } from './DanhSachHvLop.tsx';
import {
  CASE_CATEGORY_LABEL, OUTCOME_TONE, duongHoSoHocVien, hangCanHoTro, lyDoHuyTuMa, mucHan, ngayNgan, soKyVong, tenMon, tenMonNgan, tuanLich, type NguCanhDs,
} from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';

/** `GET /hoc-vien-lop/em/:id` → `diemGan` (máy chủ `hocVienSos.ts` `diemGan`): 2 lượt gần nhất (mới trước) + Đầu vào khi < 3 lượt. */
type ODiemGan = { v: number | null; tong: number | null; kq: 'pass' | 'fail' | null; huy?: number };
type LuotGan = { id: number; nhan: string; kyVong: number | null; o: Record<string, ODiemGan> };
type DauVao = { listening: number | null; reading: number | null; writing: number | null; writing1?: number | null; writing2?: number | null; speaking: number | null };
type DiemGan = { ratio: boolean; luot: LuotGan[]; dauVao: DauVao | null };

/** Một thẻ: FT = kỹ năng L R W1 W2 S · lớp thường = môn của chương trình · "chung" = Case không gắn kỹ năng (XM-4). */
type The = { k: string; ten: string; ngan: string; cases: CaseTomTat[]; sos: boolean };
const PHU = 'text-dim';
const NUT = 'btn h-[30px] px-2.5 text-[13px] max-sm:h-11 max-sm:flex-1';
const SK = 'inline-block h-3 rounded bg-[color:var(--line-strong)] align-middle animate-pulse motion-reduce:animate-none';
const MAU_KQ: Record<string, string> = { ok: 'text-ok', warn: 'text-soon', danger: 'text-bad', muted: 'text-dim' };
/** Case đang chạy trước, đã xong sau (mockup b). */
const xepCase = (ca: readonly CaseTomTat[]) => [...ca].sort((a, b) => Number(a.done) - Number(b.done) || a.id - b.id);
const diemDv = (dv: DauVao | null, k: Kn) => (!dv ? null : k === 'w1' ? dv.writing1 ?? dv.writing : k === 'w2' ? dv.writing2 ?? dv.writing : dv[BAND[k] as 'listening' | 'reading' | 'speaking']);

/**
 * PR-30 · ĐANG SOS MỞ RỘNG MỘT EM TẠI CHỖ (mockup `thiet-ke/mockup-sos-mo-rong-em-2026-12-17.html`, thiết kế `2026-12-17-sos-mo-rong-em-design.md`):
 * một khối "Kỹ năng" (lớp thường: "Môn") — thẻ (trước → mới · n Case · n PA) rồi chi tiết kỹ năng đang chọn: Điểm · Case · PA · Tiếp · Kết quả PA.
 * Case / PA lấy từ dòng SOS đã tải (0 request) nên hiện ngay; điểm 2 lượt tải khi mở (`/hoc-vien-lop/em/:id`, cùng đường panel một em — mở panel sau dùng lại).
 * Ghi vẫn qua panel ("Xem chi tiết" → panel một em, Case mở sẵn).
 */
export function MoRongSos({ r, viec, ds, coTheBaoCase, onChiTiet, onThemCase }: {
  r: DongSos; viec: readonly ViecEm[] | undefined; ds: NguCanhDs; coTheBaoCase: boolean;
  onChiTiet: (caseId: number) => void;
  /** + Case: kỹ năng của thẻ đang chọn (FT) chọn sẵn trong hộp (`QuickReport kyNangDau`). */ onThemCase: (kyNang: string | null) => void;
}) {
  const { homNay } = useNgayNghiepVu();
  const dg = useApi<{ diemGan: DiemGan | null }>(`/hoc-vien-lop/em/${r.studentId}`, [r.studentId], { dungBanLuu: true });   // mở lại cùng em / panel "Xem chi tiết" đã nạp: dùng bản lưu, không GET lại
  const diem = dg.data ? dg.data.diemGan ?? { ratio: !r.ft, luot: [], dauVao: null } : null;
  const thuong = !r.ft;
  const sosKn = new Set(r.kyNang);

  /* Thẻ: FT theo `caseKn` của hồ sơ lớp (XM-3, Case Writing cũ → cả W1, W2); lớp thường theo `hangCanHoTro` (cùng hàng bảng Case). Case lệch → "Chung". */
  let the: The[];
  if (!thuong) {
    the = KN.map((k) => ({ k, ten: dich(CASE_CATEGORY_LABEL[BAND[k] as keyof typeof CASE_CATEGORY_LABEL] ?? BAND[k]), ngan: NHAN_KN[k], cases: caseKn(r.cases, k),
      sos: sosKn.has(BAND[k]) || ((k === 'w1' || k === 'w2') && sosKn.has('writing')) }));
    const chung = r.cases.filter((c) => !KN.some((k) => caseKn([c], k).length));
    if (chung.length) the.push({ k: 'chung', ten: t('Case không gắn kỹ năng'), ngan: t('Chung'), cases: chung, sos: false });
  } else {
    const mon = r.mon?.length ? [...r.mon] : [];
    const hang = hangCanHoTro({ ct: r.ct, cases: r.cases.map((c) => ({ ...c, quaHan: !!c.viecTiep?.quaHan })), boCt: r.mon });
    const cuaMon = (k: string) => (mon.length === 1 ? r.cases
      : hang.flatMap((h) => (h.kind === 'hang' && (h.khoa === k || h.kyNang.includes(k)) ? h.cases : [])));
    the = mon.map((k) => ({ k, ten: tenMon(r.ct, k), ngan: tenMonNgan(r.ct, k), cases: cuaMon(k), sos: sosKn.has(k) }));
    const chung = mon.length > 1 ? hang.find((h) => h.kind === 'hang' && h.khoa === 'chung') : undefined;
    if (chung?.kind === 'hang') the.push({ k: 'chung', ten: chung.tenDu, ngan: chung.nhan, cases: chung.cases, sos: false });
  }
  for (const x of the) x.cases = xepCase(x.cases);

  /* Thẻ có việc QUÁ HẠN của người xem (cùng nguồn Việc cần làm): việc theo kỹ năng (`kn` / `kns`) hoặc theo Case của thẻ — tên thẻ đỏ (như hồ sơ lớp). */
  const quaHan = new Set<string>();
  for (const v of viec ?? []) {
    if (!v.quaHan) continue;
    for (const x of the) {
      const ky = [v.it.kn, ...(v.it.kns ?? [])].filter(Boolean) as string[];
      if (x.k !== 'chung' && ky.some((s) => (thuong ? s === x.k : s === BAND[x.k as Kn] || (s === 'writing' && (x.k === 'w1' || x.k === 'w2'))))) quaHan.add(x.k);
      if (v.it.caseId != null && x.cases.some((c) => c.id === v.it.caseId)) quaHan.add(x.k);
    }
  }
  /* Chọn sẵn (thiết kế mục 3): thẻ có việc tiếp quá hạn → thẻ SOS đầu tiên có Case → thẻ SOS đầu tiên → thẻ đầu tiên có Case. */
  const macDinh = (the.find((x) => x.cases.some((c) => !c.done && c.viecTiep?.quaHan)) ?? the.find((x) => x.sos && x.cases.length)
    ?? the.find((x) => x.sos) ?? the.find((x) => x.cases.length))?.k ?? null;
  const [chon, setChon] = useState<string | null>(null);
  const kn = chon ?? macDinh;
  const dang = the.find((x) => x.k === kn) ?? null;

  /* Ô điểm của một thẻ ở một lượt / Đầu vào. */
  const oCua = (l: LuotGan | undefined, k: string) => l?.o[thuong ? k : BAND[k as Kn]] ?? null;
  const so = (v: number | null, tong: number | null) => (v == null ? '–' : tong != null ? `${v}/${tong}` : fmtBand(v));
  const oDiem = (o: ODiemGan | null, kyVong: number | null, gon = false) => {
    if (o?.v == null && o?.huy !== undefined) return <ChipDaHuy ly={lyDoHuyTuMa(o.huy)} />;   // N314
    if (!o || o.v == null) return <span className="text-faint">–</span>;
    if (thuong) {
      const kq = o.kq === 'pass' ? 'dat' : o.kq === 'fail' ? 'duoi' : null;
      return gon || o.tong == null ? <ODiem kieu="gon" so={String(o.v)} kq={kq} /> : <ODiem kieu="ti-le" so={String(o.v)} tong={o.tong} kq={kq} />;
    }
    return <ODiem kieu="gon" so={fmtBand(o.v)} kq={soKyVong(o.v, kyVong)} />;
  };
  /* Trước → mới: lượt trước, không có thì Đầu vào (FT, < 3 lượt — XM-5, khớp hồ sơ lớp). */
  const truocCua = (k: string): { nhan: string; o: ODiemGan } | null => {
    if (!diem) return null;
    const l1 = diem.luot[1];
    if (l1) { const o = oCua(l1, k); return o && o.v != null ? { nhan: l1.nhan, o } : null; }
    const v = !thuong && k !== 'chung' ? diemDv(diem.dauVao, k as Kn) : null;
    return v != null ? { nhan: t('Đầu vào'), o: { v, tong: null, kq: null } } : null;
  };

  const soThe = (x: The) => {
    if (x.k === 'chung') return null;
    if (dg.error) return <span className="text-faint">–</span>;
    if (!diem) return <span className={`${SK} w-16`} aria-hidden />;
    const moi = oCua(diem.luot[0], x.k);
    const truoc = truocCua(x.k);
    return <>{truoc && moi?.v != null && <span className="font-medium text-dim max-sm:hidden">{so(truoc.o.v, truoc.o.tong)} →</span>}{oDiem(moi, diem.luot[0]?.kyVong ?? null)}</>;
  };
  const dongCase = (x: The) => {
    if (!x.cases.length) return t('Không Case');
    const pa = x.cases.reduce((n, c) => n + c.pa.length, 0);
    if (!pa) return <span className="font-semibold text-bad">{t('Chưa có PA')}</span>;
    return <>{t('{c} Case · {p} PA', { c: x.cases.length, p: pa }).split(/(\d+)/).map((p, i) => (i % 2 ? <b key={i} className="font-semibold tabular-nums text-slate-100">{p}</b> : p))}</>;
  };

  const dongDiem = (k: string): ReactNode => {
    if (dg.error) return (
      <dd className="m-0 min-w-0" role="alert">
        <span className="inline-flex flex-wrap items-center gap-2.5 font-semibold text-bad">{t('Chưa tải được điểm')}
          <button type="button" className={`${NUT} font-semibold text-slate-100`} onClick={dg.reload}>{t('Thử lại')}</button></span>
      </dd>
    );
    if (!diem) return <dd className="m-0 min-w-0"><span className={`${SK} w-56 max-w-full`} aria-hidden /><span className="sr-only">{t('Đang tải điểm')}</span></dd>;
    const l0 = diem.luot[0];
    const moi = oCua(l0, k);
    if (!l0 || !moi || moi.v == null) return <dd className="m-0 min-w-0 text-faint">{t('Chưa có điểm')}</dd>;
    const truoc = truocCua(k);
    return (
      <dd className="m-0 min-w-0 text-[14px] text-slate-100">
        {truoc && <>{truoc.nhan} <span className="font-semibold tabular-nums">{so(truoc.o.v, truoc.o.tong)}</span> → </>}
        {l0.nhan} {oDiem(moi, l0.kyVong)}{' '}
        <span className={PHU}>· {thuong ? t('đạt từ {n} %', { n: 70 }) : l0.kyVong != null ? t('kỳ vọng {x}', { x: fmtBand(l0.kyVong) }) : t('chưa có kỳ vọng')}</span>
      </dd>
    );
  };

  const hanChu = (han: string) => {
    const muc = mucHan(han, homNay);
    /* XM-1 (luật NH4 / V22): chỉ tô màu chữ "hạn dd/mm/yy" — trình đọc màn vẫn nghe "quá hạn". */
    return <span className={`whitespace-nowrap tabular-nums ${muc === 'xa' ? PHU : LOP_MUC_HAN[muc]}`}>{muc === 'qua' && <DauQuaHan />}{t('hạn {ngay}', { ngay: ngayNgan(han) })}</span>;
  };
  const DT = 'text-xs font-medium text-faint';
  const DL = 'm-0 grid grid-cols-[96px_minmax(0,1fr)] items-baseline content-start gap-x-3 gap-y-1.5 max-sm:grid-cols-[76px_minmax(0,1fr)]';
  const dlCase = (c: CaseTomTat, i: number, n: number) => (
    <dl key={c.id} className={DL}>
      <dt className={DT}>{t('Case')}{n > 1 && <span className="ml-1.5 font-semibold tabular-nums">{i + 1}/{n}</span>}</dt>
      <dd className="m-0 min-w-0 text-[14px] text-slate-100">
        {c.nguyenNhan ? dich(c.nguyenNhan) : chuChuaNguyenNhan(c, true)}
        <span className={PHU}>{c.moNgay && ` · ${t('mở {tuan}', { tuan: tuanLich(c.moNgay, homNay) })}`}{c.done && ` · ${t('đã xong')}`}</span>
      </dd>
      <dt className={DT}>PA</dt>
      <dd className="m-0 min-w-0 text-[14px] text-slate-100">
        {c.pa.length ? c.pa.map((p) => (
          <span key={p.id} className="block">
            <ChuPa p={p} /> <span className={PHU}>·{p.nguoi && ` ${p.nguoi} ·`}</span>{' '}
            {p.xong ? <span className="text-ok">{t('xong')}</span> : p.choXacNhan ? <span className="text-doing">{t('chờ xác nhận')}</span> : <span className={PHU}>{t('đang chạy')}</span>}
          </span>
        )) : <span className="font-semibold text-bad">{t('Chưa có PA')}</span>}
      </dd>
      {c.viecTiep && !c.done && <>
        <dt className={DT}>{t('Tiếp')}</dt>
        <dd className="m-0 min-w-0 text-[14px] text-slate-100">
          {tenViecTiep(c.viecTiep)}{(c.viecTiep.nguoi || c.viecTiep.han) && <span className={PHU}> ·{c.viecTiep.nguoi && ` ${c.viecTiep.nguoi}`}{c.viecTiep.han && ' ·'}</span>}
          {c.viecTiep.han && <> {hanChu(c.viecTiep.han)}</>}
        </dd>
      </>}
      {/* XM-6: có PA chưa kết quả → "Chưa có"; Case chưa có PA → không dòng này. */}
      {c.pa.length > 0 && <>
        <dt className={DT}>{t('Kết quả PA')}</dt>
        <dd className="m-0 min-w-0 text-[14px]">
          {c.ketQua ? <><span className={MAU_KQ[OUTCOME_TONE[c.ketQuaMa ?? ''] ?? 'muted']}>{dich(c.ketQua)}</span>{c.ketQuaNgay && <span className={PHU}> · {tuanLich(c.ketQuaNgay, homNay)}</span>}</>
            : <span className="text-faint">{t('Chưa có')}</span>}
        </dd>
      </>}
    </dl>
  );

  const coCase = !!dang?.cases.length;
  const caseMo = dang?.cases.find((c) => !c.done) ?? dang?.cases[0] ?? null;
  return (
    <section className={`${KHOI} mt-3 gap-3 max-sm:gap-2.5`} style={{ borderColor: 'var(--line)' }} aria-label={thuong ? t('Môn') : t('Kỹ năng')} aria-busy={!diem && !dg.error ? true : undefined}>
      <h3 className={MUC_H}>{thuong ? t('Môn') : t('Kỹ năng')}{r.tvv && <span className="ml-auto text-xs font-medium text-faint">TVV {r.tvv}</span>}</h3>
      <div className="grid gap-2 max-sm:gap-1" style={{ gridTemplateColumns: `repeat(${Math.max(1, the.length)}, minmax(0,1fr))` }}>
        {the.map((x) => {
          const qua = quaHan.has(x.k);
          return (
            <button key={x.k} type="button" aria-pressed={kn === x.k} onClick={() => setChon(x.k)}
              className={`grid min-w-0 content-start gap-1 rounded-lg border px-2.5 py-2 text-left max-sm:min-h-[52px] max-sm:justify-items-center max-sm:px-0.5 max-sm:py-1.5 max-sm:text-center ${kn === x.k ? 'bg-[color:var(--accent-soft)] shadow-[inset_0_0_0_1px_var(--accent)] [border-color:var(--accent)]' : 'bg-[color:var(--surface)] [border-color:var(--line)] hover:[border-color:var(--accent)]'}`}>
              <span className={`truncate text-[13px] font-bold ${qua ? 'text-late' : 'text-slate-100'}`} title={x.ten}>
                <span className="max-sm:hidden">{x.ten}</span><span className="sm:hidden">{x.ngan}</span>{qua && <span className="sr-only"> · {t('quá hạn')}</span>}
              </span>
              <span className="flex items-baseline gap-1 whitespace-nowrap text-[14px] font-bold tabular-nums">{soThe(x)}</span>
              <span className={`text-xs font-medium max-sm:hidden ${qua ? 'font-semibold text-late [&_b]:text-late' : 'text-dim'}`}>{dongCase(x)}</span>
            </button>
          );
        })}
      </div>
      {!dang ? <NutHoSoEm id={r.studentId} ds={ds} coTheBaoCase={coTheBaoCase} onThemCase={() => onThemCase(null)} /> : (
        <div className="grid gap-2.5 border-t pt-3" style={{ borderColor: 'var(--line)' }}>
          <div className="flex flex-wrap items-center gap-2.5">
            <h4 className="m-0 text-[14px] font-bold text-slate-100">{dang.ten}</h4>
            {caseMo?.ownerName && <span className={TAG} style={{ borderColor: 'var(--line-strong)' }}>{t('phụ trách')} <b>{caseMo.ownerName}</b></span>}
            <span className="ml-auto flex gap-2 max-sm:ml-0 max-sm:w-full">
              {/* Một nút nổi (như hồ sơ lớp): có Case → "Xem chi tiết" chính; không Case → "Hồ sơ HV ›" chính, "+ Case" theo quyền. */}
              <Link className={`${NUT} ${coCase ? '' : 'btn-primary '}no-underline`} to={duongHoSoHocVien(r.studentId)} state={{ ds }}>{t('Hồ sơ HV ›')}</Link>
              {caseMo ? <button type="button" className={`${NUT} btn-primary`} onClick={() => onChiTiet(caseMo.id)}>{t('Xem chi tiết')}</button>
                : coTheBaoCase && <button type="button" className={NUT} onClick={() => onThemCase(!thuong && dang.k !== 'chung' ? BAND[dang.k as Kn] : null)}>+ Case</button>}
            </span>
          </div>
          {dang.k !== 'chung' && <dl className={DL}><dt className={DT}>{t('Điểm')}</dt>{dongDiem(dang.k)}</dl>}
          {!coCase ? <dl className={DL}><dt className={DT}>{t('Case')}</dt><dd className={`m-0 text-[14px] ${PHU}`}>{t('Không có Case')}</dd></dl>
            : dang.cases.length === 1 ? dlCase(dang.cases[0], 0, 1) : (
              /* Nhiều Case cùng kỹ năng: mỗi Case một khối, đang chạy trước; ≥ 1440 hai khối cạnh nhau (mockup b). */
              <div className="grid gap-x-8 gap-y-3 [grid-template-columns:repeat(auto-fit,minmax(min(420px,100%),1fr))] [&>dl+dl]:border-l [&>dl+dl]:pl-8 max-sm:[&>dl+dl]:border-l-0 max-sm:[&>dl+dl]:border-t max-sm:[&>dl+dl]:pl-0 max-sm:[&>dl+dl]:pt-2.5 [&>dl]:[border-color:var(--line)]">
                {dang.cases.map((c, i) => <Fragment key={c.id}>{dlCase(c, i, dang.cases.length)}</Fragment>)}
              </div>
            )}
        </div>
      )}
    </section>
  );
}
