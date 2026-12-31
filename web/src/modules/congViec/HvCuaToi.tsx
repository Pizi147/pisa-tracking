import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChipSos } from '../../ui/ChipSos.tsx';
import { NhanLich, lopBadgeHan } from '../../ui/Nhan.tsx';
import { NhanSauThi } from '../students/HopGiaHan.tsx';
import { Skeleton } from '../../ui/ui.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { IconNhom } from './DanhSachViec.tsx';
import { lamTaiCho } from './lamTaiCho.ts';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { O_TRONG, NHOM_CV_TVV, NHOM_CV_TVV_LABEL, duongHoSoHocVien, nhomViecTvvCua, type NhomViecTvv, daysBetween, ngay, soTenViet } from '@shared/domain/index.ts';
import { boDau } from '@shared/huongDan/kieu.ts';
import { t } from '@shared/i18n/index.ts';
import { MuiChev } from '../../ui/HangNhom.tsx';

/** Em của TVV (`GET /tong-quan/tvv/em`, máy chủ `hvCuaToi.ts` `EmTvv`). */
export type EmTvv = {
  id: number; ten: string; dob?: string | null; status: 'active' | 'inactive' | 'finished'; lop: { id: number; ma: string }[];
  thi?: { ngay: string } | { tuan: string } | { thang: string }; sos?: number; choKq?: true; choBuocTiep?: true;
};

type Chip = { nhom: NhomViecTvv; so: number; quaHan: boolean; dau: WorkItem | null };
type Dong = { em: EmTvv; chip: Chip[]; tinhTrang: boolean };

const nang = (u: WorkItem['urgency']) => (u === 'overdue' ? 0 : u === 'today' ? 1 : 2);
const xepHan = (a: WorkItem, b: WorkItem) => nang(a.urgency) - nang(b.urgency) || (a.due ?? '9999').localeCompare(b.due ?? '9999');

/**
 * Dựng dòng "HV của tôi" — dữ liệu ĐÃ NẠP (`/tong-quan/tvv/em` + `/my-work`), không request thêm ([XM-13]). Chip theo NHÓM việc TVV, cùng thứ tự tab
 * (Trao đổi với PH · Sau thi · Chốt ngày thi · Bổ sung hồ sơ — [XM-5]); số = số việc của em trong nhóm; quá hạn đỏ (V22: chỉ màu). "Bổ sung hồ sơ" là một dòng
 * tổng nhiều em (`emIds`) — chip không số, đổi trang sang hồ sơ em ([XM-4]). Xếp: em có việc (hạn sớm nhất trước) → em chỉ có tình trạng → còn lại.
 */
export function dungHvCuaToi(em: readonly EmTvv[], viec: readonly WorkItem[], homNay: string): Dong[] {
  const la = viec.flatMap((x) => (x.con?.length ? x.con : [x]));
  const ds = em.map((e): Dong => {
    const chip: Chip[] = [];
    for (const nhom of NHOM_CV_TVV) {
      if (nhom === 'bo-sung') {
        if (la.some((x) => x.group === 'bo_sung_ho_so' && (x.emIds ?? []).includes(e.id))) chip.push({ nhom, so: 0, quaHan: false, dau: null });
        continue;
      }
      const cua = la.filter((x) => x.studentId === e.id && x.group !== 'bo_sung_ho_so' && nhomViecTvvCua(x.group) === nhom).sort(xepHan);
      if (cua.length) chip.push({ nhom, so: cua.length, quaHan: cua.some((x) => x.urgency === 'overdue'), dau: cua[0] });
    }
    return { em: e, chip, tinhTrang: !!tinhTrangCua(e, homNay) };
  });
  const hanSom = (d: Dong) => d.chip.map((c) => c.dau).filter((x): x is WorkItem => !!x).sort(xepHan)[0];
  const hang = (d: Dong) => (d.chip.length ? 0 : d.tinhTrang ? 1 : 2);
  return ds.sort((a, b) => hang(a) - hang(b) || (hang(a) === 0 ? xepHanNull(hanSom(a), hanSom(b)) : 0) || soTenViet(a.em.ten, b.em.ten));
}
const xepHanNull = (a: WorkItem | undefined, b: WorkItem | undefined) => (a && b ? xepHan(a, b) : a ? -1 : b ? 1 : 0);

/** Đợt 71j (K2-L06): ngày thi đã chốt, còn 0 đến 21 ngày — so theo số ngày, không theo cùng tháng (30/12 vẫn thấy HV thi 02/01). */
export const thiSapToi = (thi: EmTvv['thi'], homNay: string): string | null => {
  const con = thi && 'ngay' in thi ? daysBetween(homNay, thi.ngay) : -1;
  return con >= 0 && con <= 21 ? (thi as { ngay: string }).ngay : null;
};
/** Đợt 71j (K2-L07): tìm như ô tìm chính của trang: tên HV, mã lớp, không cần dấu. */
export const khopHv = (e: EmTvv, chu: string): boolean => {
  const q = boDau(chu).toLowerCase().trim();
  return [e.ten, ...e.lop.map((l) => l.ma)].some((x) => boDau(x).toLowerCase().includes(q));
};

/** [XM-9] Tình trạng — NHẸ HƠN PR-2a (v23 ③ vòng 3): MỘT chip / em, ưu tiên SOS → Đã thi · chờ KQ → Thi dd/mm/yy (`thiSapToi`). */
function tinhTrangCua(e: EmTvv, homNay: string) {
  const thi = thiSapToi(e.thi, homNay);
  if (e.sos) return <ChipSos muc={e.sos} hienKyNang={false} tinh />;
  if (e.choKq) return <NhanSauThi s={{ giaiDoan: 'da_thi_cho_kq', quaHan: false }} />;   // N153: cùng badge mọi nơi
  if (thi) return <NhanLich loai="co">{t('Thi {ngay}', { ngay: ngay(thi) })}</NhanLich>;
  return null;
}

/* THẲNG CỘT (chủ SP 08/12): MỘT lưới cho cả bảng (tiêu đề, mọi nhóm lớp, "n HV khác") — dòng em là subgrid, cột Trạng thái rộng theo chip dài nhất của
 * CẢ bảng, nên chip trạng thái thẳng mép trái mọi dòng (trước: `auto` mỗi dòng tự co → lệch tới 60 px). */
// Rãnh cuối = cột Việc 32 / 44 px (N153) + 16 px đệm phải của dòng (dòng subgrid có px-4 — đệm nằm TRONG rãnh mép).
const LUOI = 'grid grid-cols-[minmax(0,1fr)_max-content_48px] gap-x-2 sm:grid-cols-[minmax(0,1fr)_max-content_60px] sm:gap-x-3 lg:grid-cols-[minmax(0,1fr)_max-content_44px] lg:gap-x-2';
const LUOI_CON = 'col-span-full grid grid-cols-subgrid';
const COT = `${LUOI_CON} items-center px-1`;

/**
 * HV CỦA TÔI — khung phải trang Công việc của TVV khi chưa chọn việc (GD-8; NHẸ HƠN PR-2a mockup v23 ③ vòng 3: NHÓM THEO LỚP).
 * Hàng nhóm "MB FOU 12 · 12 em" (nền nhạt) · em: tên (link hồ sơ) · MỘT chip trạng thái · số việc (đỏ + ⚠ khi quá hạn; bấm = mở việc gấp nhất của em tại chỗ).
 * Em học nhiều lớp đứng ở lớp đầu. Em không việc, không tình trạng gập "n em khác" ([XM-3]). "Tìm em" lọc tại máy. 375 cùng kiểu, số cao 44.
 */
export function HvCuaToi({ em, viec, onMo, dangTai, loi }: {
  em: readonly EmTvv[] | undefined; viec: readonly WorkItem[]; onMo: (x: WorkItem) => void; dangTai: boolean; loi: React.ReactNode;
}) {
  const { homNay } = useNgayNghiepVu();
  const [tim, setTim] = useState('');
  const [moKhac, setMoKhac] = useState(false);
  const dong = useMemo(() => dungHvCuaToi(em ?? [], viec, homNay), [em, viec, homNay]);
  const khop = tim.trim() ? dong.filter((d) => khopHv(d.em, tim)) : null;
  const chinh = khop ?? dong.filter((d) => d.chip.length || d.tinhTrang);
  const khac = khop ? [] : dong.filter((d) => !d.chip.length && !d.tinhTrang);
  /* Sĩ số nhóm = mọi em của TVV ở lớp đó (cả em gập ở "n em khác"). */
  const siSo = useMemo(() => {
    const m = new Map<number, number>();
    for (const d of dong) { const id = d.em.lop[0]?.id ?? 0; m.set(id, (m.get(id) ?? 0) + 1); }
    return m;
  }, [dong]);
  return (
    <section className="overflow-clip" aria-labelledby="hv-cua-toi" data-hd="cv-hv-cua-toi">
      <div className="flex min-h-[48px] flex-wrap items-center gap-2 border-b pb-3 max-sm:py-2" style={{ borderColor: 'var(--line)' }}>
        <h2 id="hv-cua-toi" className="m-0 flex items-baseline gap-2 text-[16px] font-bold leading-snug">
          <span className="text-[color:var(--text)]">{t('HV của tôi')}</span>
          {!!em?.length && <span className="text-[13px] font-medium tabular-nums text-dim">{t('{n} HV', { n: em.length })}</span>}
        </h2>
        {!!em?.length && (
          <label className="ml-auto flex h-[34px] w-[120px] items-center gap-1.5 rounded-lg border px-2.5 text-faint focus-within:border-[color:var(--accent)] focus-within:shadow-[0_0_0_3px_var(--accent-soft)] max-sm:ml-0 max-sm:h-11 max-sm:w-full"
            style={{ borderColor: 'var(--o-nhap-vien)', background: 'var(--o-nhap-nen)' }}>
            <IconNhom k="tim" />
            <input type="search" value={tim} onChange={(e) => setTim(e.target.value)} placeholder={t('Tìm HV')} aria-label={t('Tìm HV')} autoComplete="off"
              className="min-w-0 flex-1 border-0 bg-transparent text-sm text-[color:var(--text)] outline-none placeholder:text-faint max-sm:text-base" />
          </label>
        )}
      </div>
      {loi ? <div className="p-4">{loi}</div>
        : dangTai ? <div className="p-4"><Skeleton rows={5} /></div>
          : !em?.length ? <p className="m-0 px-4 py-6 text-[14px] text-dim">{t('Chưa có học viên nào do bạn phụ trách.')}</p>
            : <div className={LUOI}>
              {khop && !khop.length ? <p className="col-span-full m-0 px-4 py-5 text-[14px] text-dim">{t('Không thấy HV nào khớp.')}</p>
                : <>
                  <div className={`${COT} min-h-[30px] border-b text-xs font-semibold text-faint`} style={{ borderColor: 'var(--line)' }} aria-hidden>
                    <span>{t('Học viên')}</span><span>{t('Trạng thái')}</span><span className="justify-self-end whitespace-nowrap pr-1">{t('Việc')}</span>
                  </div>
                  <NhomLop ds={chinh} siSo={siSo} homNay={homNay} onMo={onMo} />
                </>}
              {khac.length > 0 && (
                <>
                  <button type="button" aria-expanded={moKhac} onClick={() => setMoKhac((x) => !x)}
                    className="col-span-full flex min-h-[44px] w-full appearance-none items-center gap-2 border-0 border-t bg-transparent px-1 text-left text-sm font-semibold text-dim hover:text-[color:var(--text)]"
                    style={{ borderColor: 'var(--line-strong)' }}>
                    <MuiChev noi mo={moKhac} />{t('{n} HV khác', { n: khac.length })}
                  </button>
                  {moKhac && <div className={`${LUOI_CON} border-t`} style={{ borderColor: 'var(--line)' }}><NhomLop ds={khac} siSo={siSo} homNay={homNay} onMo={onMo} nhat /></div>}
                </>
              )}
            </div>}
    </section>
  );
}

/** Nhóm theo lớp đầu của em — thứ tự nhóm = thứ tự em gấp nhất (danh sách đã xếp hạn). */
function NhomLop({ ds, siSo, homNay, onMo, nhat = false }: {
  ds: readonly Dong[]; siSo: ReadonlyMap<number, number>; homNay: string; onMo: (x: WorkItem) => void; nhat?: boolean;
}) {
  const nhom = new Map<number, { id: number; ma: string; em: Dong[] }>();
  for (const d of ds) {
    const l = d.em.lop[0] ?? { id: 0, ma: O_TRONG };
    (nhom.get(l.id) ?? nhom.set(l.id, { id: l.id, ma: l.ma, em: [] }).get(l.id)!).em.push(d);
  }
  return (
    <ul className={`${LUOI_CON} m-0 list-none p-0`}>
      {[...nhom.values()].map((g, gi) => (
        <li key={g.id} className={`${LUOI_CON} ${gi ? 'border-t' : ''}`} style={{ borderColor: 'var(--line-strong)' }}>
          <div className="col-span-full flex min-h-[34px] items-center gap-1.5 bg-[color:color-mix(in_srgb,var(--accent-soft)_85%,var(--surface))] px-1 text-[13px]">
            {g.id ? <Link to={`/hoc-vien/lop/${g.id}`} className="font-normal !text-[color:var(--text-dim)] di-trang no-underline">{g.ma}</Link> : <span className="text-dim">{g.ma}</span>}
            <span className="text-dim">· {t('{n} HV', { n: siSo.get(g.id) ?? g.em.length })}</span>
          </div>
          <ul className={`${LUOI_CON} m-0 list-none p-0`}>{g.em.map((d) => <DongEm key={d.em.id} d={d} homNay={homNay} onMo={onMo} nhat={nhat} />)}</ul>
        </li>
      ))}
    </ul>
  );
}

function DongEm({ d, homNay, onMo, nhat = false }: { d: Dong; homNay: string; onMo: (x: WorkItem) => void; nhat?: boolean }) {
  const e = d.em;
  const so = d.chip.reduce((n, c) => n + (c.dau ? c.so : 0), 0);
  const quaHan = d.chip.some((c) => c.quaHan);
  const dau = d.chip.map((c) => c.dau).filter((x): x is WorkItem => !!x).sort(xepHan)[0] ?? null;
  const boSung = d.chip.some((c) => !c.dau);
  const chu = d.chip.map((c) => (c.dau ? `${NHOM_CV_TVV_LABEL[c.nhom]} · ${c.so}` : NHOM_CV_TVV_LABEL[c.nhom])).join(', ');
  /* v23 ③: số việc là CHỮ SỐ; quá hạn = số trong ô nền đặc đỏ nhạt (`lopBadgeHan('qua')`, cùng Lớp của tôi / PR-3); vẫn là nút (bấm mở việc), vùng bấm 44 ở 375. */
  const lopSo = `inline-flex h-7 min-w-[32px] items-center justify-end gap-0.5 rounded-md border-0 bg-transparent px-1 text-[13px] font-semibold tabular-nums no-underline hover:bg-[color:var(--accent-soft)] max-sm:h-11 max-sm:min-w-[44px] ${quaHan
    ? 'text-late' : '!text-[color:var(--text)]'}`;
  const vien = undefined;
  return (
    <li className={`${LUOI_CON} min-h-[44px] items-center border-t py-1 pl-3 pr-1`} style={{ borderColor: 'var(--line)' }}>
      <Link to={duongHoSoHocVien(e.id)} className={`ten-hv min-w-0 text-[14px] leading-normal di-trang no-underline hover:!text-[color:var(--accent)] ${nhat ? 'font-medium !text-[color:var(--text-dim)]' : 'font-bold !text-[color:var(--text)]'}`}>{e.ten}</Link>
      <span className="min-w-0 empty:hidden">{tinhTrangCua(e, homNay)}</span>
      <span className="col-start-3 flex justify-end">
        {dau ? (
          <button type="button" onClick={() => onMo(dau)} className={lopSo} style={vien} title={chu}
            aria-label={`${quaHan ? `${t('Quá hạn')}: ` : ''}${chu} · ${e.ten}`}>{quaHan ? <span className={lopBadgeHan('qua')}>{so}</span> : so}{!lamTaiCho(dau) && <span aria-hidden>›</span>}</button>
        ) : boSung ? (
          /* [XM-4] Bổ sung hồ sơ: một dòng tổng nhiều em — sang hồ sơ em (`?viec=bo-sung` mở sẵn panel). */
          <Link to={duongHoSoHocVien(e.id, { viec: 'bo-sung' })} className={lopSo} style={vien} title={chu} aria-label={`${chu} · ${e.ten}`}>›</Link>
        ) : <span className="pr-1 text-faint" aria-hidden>{O_TRONG}</span>}
      </span>
    </li>
  );
}
