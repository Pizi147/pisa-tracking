import { useState, type ReactNode } from 'react';
import { LOAI_HAN_CUA_VIEC, bacDu, tuanLich } from '@shared/domain/index.ts';
import { dich, dichChu, t } from '@shared/i18n/index.ts';
import { IconGap } from '../../../ui/BieuTuong.tsx';
import { ChipHan } from '../../../ui/Nhan.tsx';
import { IconNhom } from '../../congViec/DanhSachViec.tsx';
import { soCuaKhoa } from '../../congViec/lamTaiCho.ts';
import { NHOM_PANEL, chuViec, nutViec, type Viec } from '../DauHoSo.tsx';
import { NutKhongThi } from '../NutKhongThi.tsx';

type CaseMo = { id: number; status: string; openedOn: string | null; nguoiLam?: { ten: string | null } | null; viecTiep?: { chu: string; han: string | null } | null };
type HangCase = { label: string; cases: CaseMo[] };

/** Việc Trao đổi với PH của người khác chỉ hiện với phía TVV (N354, `thiet-ke.md` mục 4). */
const VIEC_PH = new Set(['bao-ph-yt', 'phoi-hop-tvv', 'phoi-hop-sos']);
const HINH: Record<string, string> = { 'nhap-diem': 'cham-diem', 'mini-test': 'cham-diem', 'y-thuc': 'y-thuc', 'tinh-hinh': 'tinh-hinh', 'thi-that': 'sau-thi', 'buoc-tiep': 'sau-thi',
  'bao-ph-yt': 'bao-ph', 'phoi-hop-tvv': 'bao-ph', 'phoi-hop-sos': 'bao-ph', 'bo-sung': 'bo-sung', 'ban-giao': 'van-hanh', 'ban-giao-mon': 'van-hanh', 'van-hanh': 'van-hanh', 'cho-duyet': 'duyet' };
const HIEN = 4;
/** Ba biểu tượng của mockup v57: Case = phao, Ý thức = tam giác cảnh báo, Thi thật / bước tiếp = cờ. Loại khác dùng bộ của Công việc. */
const NET: Record<string, string> = {
  'case-hoc-thuat': 'M2.5 12a9.5 9.5 0 1 0 19 0 9.5 9.5 0 1 0-19 0M8.2 12a3.8 3.8 0 1 0 7.6 0 3.8 3.8 0 1 0-7.6 0m-2.9-6.7 4 4m5.4 5.4 4 4m-4-9.4 4-4m-9.4 9.4-4 4',
  'y-thuc': 'M12 3.2 2.6 19.5h18.8zM12 10v4.4m0 2.8v.1', 'sau-thi': 'M5 21V4m0 .5h12.5l-3 4 3 4H5' };
const Hinh = ({ k }: { k: string }) => (NET[k]
  ? <svg viewBox="0 0 24 24" aria-hidden className="h-4 w-4 shrink-0 fill-none stroke-current" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round"><path d={NET[k]} /></svg> : <IconNhom k={k} />);

type Dong = { khoa: string; hinh: string; ten: string; phu: (string | null | undefined)[]; han: ReactNode; nut: string | null; bam?: () => void; mo?: boolean; them?: ReactNode };

/**
 * CẦN CHÚ Ý (N354, N373, mockup v57 `chuY`; thay thanh "Việc cần làm"): việc của người xem → việc của người khác (ghi tên, "Xem", mờ) → Case còn mở chưa có trong hai nhóm
 * → "Chờ <tên> chọn" bước tiếp. Bấm = cùng panel việc / Case như trước (nơi gọi). Không có gì → không vẽ.
 */
export function CanChuY({ viec, rows, buocTiep, phiaTvv, homNay, dangMo, onLam, onMoCase, onBuocTiep }: {
  viec: { cuaBan: Viec[]; nguoiKhac: Viec[] } | null | undefined; rows: readonly HangCase[] | null | undefined;
  buocTiep: { chon: string | null; coTheChon: boolean; nguoiChon?: string | null; han?: string | null } | null | undefined;
  phiaTvv: boolean; homNay: string | null; dangMo?: string | null; onBuocTiep?: () => void; onLam: (x: Viec, ds: Viec[]) => void; onMoCase: (caseId: number) => void;
}) {
  const [het, setHet] = useState(false);
  const cuaBan = viec?.cuaBan ?? [];
  const daCo = new Set(cuaBan.flatMap((x) => (x.caseId ? [x.caseId] : [])));
  /* Một Case một dòng: việc của người khác trên Case đã có dòng thì thôi; việc của mình giữ đủ (mỗi dòng một việc phải làm). */
  const lanDau = (id: number | null) => { if (!id) return true; if (daCo.has(id)) return false; daCo.add(id); return true; };
  const nguoiKhac = (viec?.nguoiKhac ?? []).filter((x) => (phiaTvv || !VIEC_PH.has(x.loai)) && lanDau(x.caseId));

  const dongViec = (x: Viec): Dong => {
    const [dau, ...con] = chuViec(x).split(' · ');
    const ten = x.kyNang && con.length ? `${dau} ${con.shift()}` : dau;
    const cu = soCuaKhoa(x.key);
    return { khoa: x.key, hinh: HINH[x.loai] ?? 'case-hoc-thuat', ten: bacDu(ten), nut: x.mo ? (x.cuaBan ? nutViec(x).replace(/ ›$/, '') : t('Xem')) : null, mo: dangMo === x.key,
      phu: x.cuaBan ? [...con.map(bacDu), x.the?.[0] ? bacDu(dichChu(x.the[0])) : null] : [x.nguoi.ten],
      han: x.han && <ChipHan loai={LOAI_HAN_CUA_VIEC[NHOM_PANEL[x.loai] ?? ''] ?? 'viec-van-hanh'} han={x.han} />,
      bam: x.mo ? () => onLam(x, x.cuaBan ? cuaBan : nguoiKhac) : undefined,
      them: x.loai === 'thi-that' && x.cuaBan && x.mo && cu ? <NutKhongThi cycleId={cu} className="btn btn-sm whitespace-nowrap" /> : null };
  };
  const cases = (rows ?? []).flatMap((r) => r.cases.map((c) => ({ c, label: r.label }))).filter(({ c }) => c.status !== 'done' && lanDau(c.id));
  /* Người xem chọn được bước tiếp mà máy chủ không sinh dòng việc cho họ → vẫn có dòng để bấm. */
  const tuChon = !!onBuocTiep && !!buocTiep && !buocTiep.chon && buocTiep.coTheChon && !cuaBan.some((x) => x.loai === 'buoc-tiep');
  const cua: Dong[] = [...(tuChon ? [{ khoa: 'chon-buoc-tiep', hinh: 'sau-thi', ten: t('Chọn bước tiếp'), phu: [t('Đã thi')], han: buocTiep.han && <ChipHan loai="viec-van-hanh" han={buocTiep.han} />, nut: t('Chọn'), bam: onBuocTiep }] : []), ...cuaBan.map(dongViec)];
  const khac: Dong[] = [
    ...nguoiKhac.map(dongViec),
    ...cases.map(({ c, label }): Dong => ({ khoa: `case:${c.id}`, hinh: 'case-hoc-thuat', ten: `Case ${dich(label)}`,
      phu: [c.nguoiLam?.ten, c.openedOn && homNay && !c.viecTiep?.han ? t('mở từ {tuan}', { tuan: tuanLich(c.openedOn, homNay) }) : null],
      han: c.viecTiep?.han && <ChipHan loai="cap-nhat-pa" han={c.viecTiep.han} />, nut: t('Mở Case'), bam: () => onMoCase(c.id) })),
    ...(buocTiep && !buocTiep.chon && !buocTiep.coTheChon && buocTiep.nguoiChon
      ? [{ khoa: 'cho-buoc-tiep', hinh: 'sau-thi', ten: t('Bước tiếp'), phu: [t('Chờ {ten} chọn', { ten: buocTiep.nguoiChon })], han: null, nut: null }] : []),
  ];
  const ds = [...cua, ...khac], con = ds.length - HIEN;
  if (!ds.length) return null;
  return (
    <section className="hs-chu-y" aria-label={t('Cần chú ý')}>
      <h2>{t('Cần chú ý')}<span className="so">{ds.length}</span></h2>
      <ul>
        {(het ? ds : ds.slice(0, HIEN)).map((d, i) => (
          <li key={d.khoa} data-hd="hs-viec" data-khoa={d.khoa} className={[i >= cua.length && 'mo-nhat', d.bam && 'bam', d.mo && 'dang-mo'].filter(Boolean).join(' ')} onClick={d.bam}>
            <Hinh k={d.hinh} />
            <span className="min-w-0">
              <b title={d.ten}>{d.ten}</b>
              <span className="phu">{d.phu.some(Boolean) && <span className="truncate">{d.phu.filter(Boolean).join(', ')}</span>}{d.han}</span>
            </span>
            {d.bam && <span className="flex gap-1.5" onClick={(e) => e.stopPropagation()}>{d.them}
              <button type="button" className="btn btn-sm whitespace-nowrap" aria-label={`${d.nut}: ${d.ten}`} aria-expanded={d.mo} onClick={d.bam}>{d.nut}</button></span>}
          </li>
        ))}
      </ul>
      {con > 0 && <button type="button" className="hs-them" aria-expanded={het} onClick={() => setHet(!het)}>{het ? t('Thu gọn') : t('{n} việc nữa', { n: con })}<IconGap mo={het} className="h-3 w-3" /></button>}
    </section>
  );
}
