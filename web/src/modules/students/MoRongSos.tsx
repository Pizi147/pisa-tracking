import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../../lib/useApi.ts';
import { fmtBand } from '../../lib/format.ts';
import { Bang, type CotBang } from '../../ui/Bang.tsx';
import { ODiem } from '../../ui/ODiem.tsx';
import { mucDiemThuong } from '@shared/domain/index.ts';
import { OHuyTheoMa, DauQuaHan, LOP_MUC_HAN } from '../../ui/Nhan.tsx';
import { ChuPa, tenViecTiep } from '../../ui/ChuDich.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { BAND, KN, NHAN_KN, caseKn, type Kn } from '../classes/BangHoSoLop.tsx';
import { chuChuaNguyenNhan, type CaseTomTat, type DongSos } from './BangSos.tsx';
import {
  CASE_CATEGORY_LABEL, OUTCOME_TONE, duongHoSoHocVien, hangCanHoTro, mucHan, ngayNgan, soKyVong, tenMon, tenMonNgan, tuanLich, type NguCanhDs,
} from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';

/** `GET /hoc-vien-lop/em/:id` → `diemGan` (máy chủ `hocVienSos.ts` `diemGan`): 2 lượt gần nhất (mới trước) + Đầu vào khi < 3 lượt. */
type ODiemGan = { v: number | null; tong: number | null; kq: 'pass' | 'fail' | null; huy?: number };
type LuotGan = { id: number; nhan: string; kyVong: number | null; nguong?: number; mocNguong?: string | null; o: Record<string, ODiemGan> };
type DauVao = { listening: number | null; reading: number | null; writing: number | null; writing1?: number | null; writing2?: number | null; speaking: number | null };
type DiemGan = { ratio: boolean; luot: LuotGan[]; dauVao: DauVao | null };

/** Một thẻ: FT = kỹ năng L R W1 W2 S · lớp thường = môn của chương trình · "chung" = Case không gắn kỹ năng (XM-4). */
type The = { k: string; ten: string; ngan: string; cases: CaseTomTat[]; sos: boolean };
const PHU = 'text-dim';
const SK = 'inline-block h-3 rounded bg-[color:var(--line-strong)] align-middle animate-pulse motion-reduce:animate-none';
const MAU_KQ: Record<string, string> = { ok: 'text-ok', warn: 'text-soon', danger: 'text-bad', muted: 'text-dim' };
/** Case đang chạy trước, đã xong sau (mockup b). */
const xepCase = (ca: readonly CaseTomTat[]) => [...ca].sort((a, b) => Number(a.done) - Number(b.done) || a.id - b.id);
const diemDv = (dv: DauVao | null, k: Kn) => (!dv ? null : k === 'w1' ? dv.writing1 ?? dv.writing : k === 'w2' ? dv.writing2 ?? dv.writing : dv[BAND[k] as 'listening' | 'reading' | 'speaking']);

type DongCase = { c: CaseTomTat; the: The[] };
const COT_CASE: CotBang[] = [
  { key: 'kn', nhan: t('Kỹ năng'), kieu: 'ten', rong: 128 },
  { key: 'diem', nhan: t('Điểm'), kieu: 'chu', rong: 110 },
  { key: 'pa', nhan: t('Phương án'), kieu: 'chu', rong: 316 },
  { key: 'gv', nhan: t('GV'), kieu: 'chu', rong: 140 },
  { key: 'buoc', nhan: t('Bước'), kieu: 'chu', rong: 140 },
  { key: 'han', nhan: t('Hạn'), kieu: 'chu', rong: 90 },
  { key: 'mo', nhan: '', kieu: 'nut', rong: 36 },
];

/**
 * ĐANG SOS MỞ RỘNG MỘT HV TẠI CHỖ (PR-30; Đợt 40c-1 theo khung v75 `dongMo`): mỗi Case một dòng (Kỹ năng · Điểm trước → mới · Phương án · GV · Bước · Hạn), bấm dòng = mở Case đó
 * trong panel một HV; kỹ năng không có Case ghi điểm ở một dòng dưới. Case / PA lấy từ dòng SOS đã tải (0 request); điểm hai lượt tải khi mở
 * (`/hoc-vien-lop/em/:id`, cùng đường panel một HV — mở panel sau dùng lại).
 */
export function MoRongSos({ r, ds, coTheBaoCase, onChiTiet, onTuyen, onThemCase }: {
  r: DongSos; ds: NguCanhDs; coTheBaoCase: boolean;
  onChiTiet: (caseId: number) => void; onTuyen: () => void; onThemCase: () => void;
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

  /* Ô điểm của một thẻ ở một lượt / Đầu vào. */
  const oCua = (l: LuotGan | undefined, k: string) => l?.o[thuong ? k : BAND[k as Kn]] ?? null;
  const so = (v: number | null, tong: number | null) => (v == null ? '–' : tong != null ? `${v}/${tong}` : fmtBand(v));
  const oDiem = (o: ODiemGan | null, l: LuotGan | undefined) => {
    if (o?.v == null && o?.huy !== undefined) return <OHuyTheoMa ma={o.huy} />;   // N314
    if (!o || o.v == null) return <span className="text-faint">–</span>;
    if (thuong) {
      const kq = o.kq === 'pass' ? 'dat' : o.kq === 'fail' ? 'duoi' : null, muc = mucDiemThuong(o.tong ? o.v / o.tong : null, l?.nguong, l?.mocNguong);
      return o.tong == null ? <ODiem kieu="gon" so={String(o.v)} kq={kq} /> : <ODiem kieu="ti-le" so={String(o.v)} tong={o.tong} kq={kq} muc={muc} />;
    }
    return <ODiem kieu="gon" so={fmtBand(o.v)} kq={soKyVong(o.v, l?.kyVong ?? null)} />;
  };
  /* Trước → mới: lượt trước, không có thì Đầu vào (FT, < 3 lượt — XM-5, khớp hồ sơ lớp). */
  const truocCua = (k: string): { nhan: string; o: ODiemGan } | null => {
    if (!diem) return null;
    const l1 = diem.luot[1];
    if (l1) { const o = oCua(l1, k); return o && o.v != null ? { nhan: l1.nhan, o } : null; }
    const v = !thuong && k !== 'chung' ? diemDv(diem.dauVao, k as Kn) : null;
    return v != null ? { nhan: t('Đầu vào'), o: { v, tong: null, kq: null } } : null;
  };

  /** Trước → mới của một kỹ năng / môn. */
  const diemO = (x: The): ReactNode => {
    if (x.k === 'chung' || dg.error) return null;
    if (!diem) return <span className={`${SK} w-16`} aria-hidden />;
    const moi = oCua(diem.luot[0], x.k), truoc = truocCua(x.k);
    return <span className="whitespace-nowrap">{truoc && moi?.v != null && <span className="text-dim" title={truoc.nhan}>{so(truoc.o.v, truoc.o.tong)} → </span>}{oDiem(moi, diem.luot[0])}</span>;
  };

  /* Mỗi Case một dòng, theo thứ tự kỹ năng. Case Writing cũ thuộc cả W1, W2 → một dòng, điểm của hai bài. */
  const dong: DongCase[] = [];
  for (const x of the) for (const ca of x.cases) { const cu = dong.find((d) => d.c.id === ca.id); if (cu) cu.the.push(x); else dong.push({ c: ca, the: [x] }); }
  const khac = the.filter((x) => x.k !== 'chung' && !x.cases.length && (!diem || oCua(diem.luot[0], x.k)));
  const oCase = ({ c, the: cua }: DongCase, cot: CotBang): ReactNode => {
    switch (cot.key) {
      case 'kn': return <b>{cua.length > 1 ? dich(CASE_CATEGORY_LABEL[c.category as keyof typeof CASE_CATEGORY_LABEL] ?? cua[0].ten) : cua[0].ten}</b>;
      case 'diem': return <span className="grid">{cua.map((x) => <span key={x.k}>{diemO(x)}</span>)}</span>;
      case 'pa': return (
        <span className="hvl-mo-pa">
          {c.pa.length ? c.pa.map((p) => (
            <span key={p.id}><span className="hvl-mo-chu"><ChuPa p={p} /></span> <span className={PHU}>{p.nguoi && p.nguoi !== c.ownerName && `· ${p.nguoi} `}· {p.xong ? t('xong') : p.choXacNhan ? t('chờ xác nhận') : p.choDuyet ? t('chờ Head duyệt') : p.duocThay ? t('được thay') : t('đang chạy')}</span></span>
          )) : <b className="text-late">{t('Chưa có PA')}</b>}
          <small>{c.nguyenNhan ? dich(c.nguyenNhan) : chuChuaNguyenNhan(c, true)}{c.moNgay && ` · ${t('mở {tuan}', { tuan: tuanLich(c.moNgay, homNay) })}`}</small>
          {c.ketQua && <small>{t('Kết quả PA')}: <span className={MAU_KQ[OUTCOME_TONE[c.ketQuaMa ?? ''] ?? 'muted']}>{dich(c.ketQua)}</span>{c.ketQuaNgay && ` · ${tuanLich(c.ketQuaNgay, homNay)}`}</small>}
        </span>);
      case 'gv': return <span className={PHU}>{c.ownerName}</span>;
      case 'buoc': return c.done ? <span className={PHU}>{t('đã xong')}</span> : c.viecTiep ? <span className="hvl-2d"><span>{tenViecTiep(c.viecTiep)}</span>{c.viecTiep.nguoi && c.viecTiep.nguoi !== c.ownerName && <small>{c.viecTiep.nguoi}</small>}</span> : dich(c.trangThai);
      case 'han': return !c.done && c.viecTiep?.han ? hanChu(c.viecTiep.han) : null;
      default: return <span aria-hidden className="text-dim">›</span>;
    }
  };
  function hanChu(han: string) {
    const muc = mucHan(han, homNay);
    return <span className={`whitespace-nowrap tabular-nums ${muc === 'xa' ? PHU : LOP_MUC_HAN[muc]}`}>{muc === 'qua' && <DauQuaHan />}{ngayNgan(han)}</span>;
  }
  return (
    <section className="hvl-mo" aria-label={t('Case của {ten}', { ten: r.ten })} aria-busy={!diem && !dg.error ? true : undefined}>
      {dg.error && <p role="alert" className="font-semibold text-bad">{t('Chưa tải được điểm')} <button type="button" className="btn btn-sm" onClick={dg.reload}>{t('Thử lại')}</button></p>}
      {dong.length ? <Bang ten={t('Case của {ten}', { ten: r.ten })} cot={COT_CASE} hang={dong} khoa={(d) => d.c.id} oCua={oCase} khung={false} deu onHang={(d) => onChiTiet(d.c.id)} /> : <p>{r.caseAn ? `${r.caseAn} Case` : t('Chưa mở Case')}</p>}
      {khac.length > 0 && <p className="hvl-mo-khac"><span className={PHU}>{thuong ? t('Môn khác') : t('Kỹ năng khác')}</span>{khac.map((x) => <span key={x.k}>{x.ten} {diemO(x)}</span>)}</p>}
      <footer>
        <Link className="btn btn-primary h-9 no-underline" to={duongHoSoHocVien(r.studentId)} state={{ ds }}>{t('Hồ sơ HV')}</Link>
        <button type="button" className="btn h-9" onClick={onTuyen}>{t('Tuyến SOS')}</button>
        {coTheBaoCase && <button type="button" className="btn h-9" onClick={onThemCase}>+ Case</button>}
        {r.tvv && <span className={`${PHU} ml-auto text-[14px]`}>TVV {r.tvv}</span>}
      </footer>
    </section>
  );
}
