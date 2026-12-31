import { MuiChev } from '../../ui/HangNhom.tsx';
import { useContext, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { api, invalidate } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { fmtBand } from '../../lib/format.ts';
import { IconLoi, IconSang } from '../../ui/BieuTuong.tsx';
import { HopNeo } from '../../ui/HopNeo.tsx';
import { Truong } from '../../ui/KhungPanel.tsx';
import { ONgay } from '../../ui/ONgay.tsx';
import { useLoiForm } from '../../ui/loiForm.tsx';
import { ChuDich } from '../../ui/ChuDich.tsx';
import { KhoaNho } from '../cases/FormPa.tsx';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { O_TRONG, BAI_LOP_NHAN_XET_TOI_DA, BAI_LOP_TEN_TOI_DA, BAI_LOP_THANG_TOI_DA, kiemBand, kieuBai, type KieuBai, mondayOfDate, tenMon, tenMonNgan } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import { OVERALL, type ChonKn } from './hoSo/duLieuKn.ts';
import { GhiVaoLtCu, LoTrinhCu } from './hoSo/loTrinhCu.tsx';

/** `GET /students/:id/bai-tren-lop` (SV-BAI-LOP-2): kết quả tuỳ chọn — điểm / thang của bài HOẶC band; nhận xét tuỳ chọn (cần ít nhất một trong ba). */
export type Bai = {
  id: number; classId: number; lop: string; skill: string; tenBai: string | null; diem: number | null; thang: number | null; band: number | null;
  tuan: string; tuanMa: string; nhanXet: string | null; ghiBoi: string | null; suaBoi: string | null; sua: boolean;
  /** Đợt 42d-1: bài chung của lớp (null = bài riêng) · HV không làm bài này. */ baiChungId: number | null; khongLam: boolean;
};
/** Góp ý tuần cũ của em (chỉ đọc từ 27/10) — mọi lớp, mã lớp lúc ghi. */
type GopY = { id: number; classId: number; lop: string; skill: string; noiDung: string; tuan: string; tuanMa: string; ghiBoi: string | null };
/** S12: ô "Cả lớp" (`tien_do_lop`) của các lớp em học — chỉ đọc ở đây, sửa ở hồ sơ lớp (mockup v37 K7, [XM-2]). */
type LopGhi = { id: number; classId: number; lop: string; skill: string; tuan: string; tuanMa: string; noiDung: string; nguoi: string | null };
export type DsBai = { bai: Bai[]; gopY: GopY[]; lop: { classId: number; code: string; kyNang: string[]; /** Lớp đã rời: tuần cuối còn ghi được. */ denTuan?: string }[]; lopGhi?: LopGhi[] };
type Dong = ({ loai: 'bai' } & Bai) | ({ loai: 'gy' } & GopY) | ({ loai: 'lop' } & LopGhi);
const THU_TU = { bai: 0, lop: 1, gy: 2 } as const;
/** Hồ sơ lớp › Học viên › Tiến độ trên lớp, đúng tuần. */
const duongTienDoLop = (classId: number, tuan?: string) => `/hoc-vien/lop/${classId}?che-do=tien-do${tuan ? `&tuan=${tuan}` : ''}`;
/** Thân gửi máy chủ — cũng là bản chụp để Hoàn tác (sửa → PUT bản cũ; xoá → POST lại). */
type Than = { skill: string; tuan: string; tenBai: string | null; diem: number | null; thang: number | null; band: number | null; nhanXet: string | null; khongLam?: boolean; baiChungId?: number | null };
export type VuaLuu = { id: number | null; chu: string; hoanTac: () => Promise<unknown> };

/** N263: FT ghi W1 / W2 riêng; dòng "writing" cũ (Góp ý tuần FT) hiện ở cả W1 lẫn W2. */
export const khopKn = (skill: string, kn: ChonKn) => skill === kn || (skill === 'writing' && (kn === 'writing1' || kn === 'writing2'));
export const so = (d: number) => (Number.isInteger(d) ? String(d) : String(Math.round(d * 100) / 100));
const thanCua = (b: Bai): Than => ({ skill: b.skill, tuan: b.tuan, tenBai: b.tenBai, diem: b.diem, thang: b.thang, band: b.band, nhanXet: b.nhanXet, khongLam: b.khongLam, baiChungId: b.baiChungId });
/** "7/10" · "6.0" · "–" HV không làm · "✓" bài không điểm; nhận xét không kèm bài, hoặc bài chưa chấm → ''. */
export const ketQuaBai = (b: Pick<Bai, 'tenBai' | 'diem' | 'thang' | 'band' | 'khongLam'>): string =>
  (b.khongLam ? '–' : b.diem != null && b.thang != null ? `${so(b.diem)}/${so(b.thang)}` : b.band != null ? fmtBand(b.band) : b.tenBai && kieuBai(b) === 'khong' ? '✓' : '');
/** Hiện 8 dòng (hai cột bốn hàng, mockup v57); dài hơn thì "Xem thêm". */
const TOI_DA = 8;
const HOAN_TAC_MS = 10_000;
export const duongBai = (studentId: number) => `/students/${studentId}/bai-tren-lop`;

/** Vừa ghi / sửa / xoá: tải lại đúng đường API đó, báo "✓ Đã lưu · Hoàn tác" 10 giây. Dùng ở thẻ, ở nút đầu hồ sơ, ở nhận xét của biểu đồ và ở Nhận xét cuối. */
export function useVuaLuu(duong: string, lamMoi: () => void = () => invalidate(duong)) {
  const [vua, setVua] = useState<VuaLuu | null>(null);
  const [loi, setLoi] = useState<string | null>(null);
  useEffect(() => { if (!vua) return undefined; const h = setTimeout(() => setVua(null), HOAN_TAC_MS); return () => clearTimeout(h); }, [vua]);
  const xong = (x: VuaLuu) => { setLoi(null); setVua(x); lamMoi(); };
  const hoanTac = async () => {
    try { await vua!.hoanTac(); setVua(null); setLoi(null); lamMoi(); } catch (e: any) { setLoi(e?.message ?? t('Chưa hoàn tác được')); }
  };
  const bao = vua && (
    <p className="hs-da-luu" role="status">✓ {vua.chu}<button type="button" className="hs-nut-chu" onClick={() => void hoanTac()}>{t('Hoàn tác')}</button>{loi && <span className="text-bad" role="alert">{loi}</span>}</p>
  );
  return { vua, xong, bao };
}

/** Nút "Ghi tiến độ" (đầu hồ sơ, đầu thẻ): hộp nhỏ ngay dưới nút, bấm ngoài chỉ đóng khi chưa gõ gì. Người xem không ghi được ở lớp nào thì không có nút (`lop[].kyNang` của máy chủ). */
export function NutGhiTienDo({ studentId, lopNay, kn, chiKn = false, ct, homNay, onXong }: {
  studentId: number; lopNay: number | null; kn: string | null; ct: string | null; homNay: string;
  /** Nút trong thẻ: chỉ hiện khi ghi được đúng kỹ năng đang xem; là nút chính của thẻ (N544). */
  chiKn?: boolean;
  /** Nơi gọi tự báo "Đã lưu" ở dòng vừa ghi; bỏ trống thì báo ngay cạnh nút. */
  onXong?: (x: VuaLuu) => void;
}) {
  const { data } = useApi<DsBai>(duongBai(studentId), [studentId]);
  const { xong, bao } = useVuaLuu(duongBai(studentId));
  const [mo, setMo] = useState(false);
  const daSua = useRef(false), nut = useRef<HTMLButtonElement>(null);
  if (!data?.lop.some((l) => l.kyNang.length && (!chiKn || !kn || l.kyNang.includes(kn)))) return null;
  return (
    <>
      {bao}
      <button ref={nut} type="button" className={chiKn ? 'btn btn-primary hs-nut-ghi' : 'btn hs-nut-ghi'} aria-haspopup="dialog" aria-expanded={mo} onClick={() => setMo(!mo)}>{t('+ Ghi tiến độ')}</button>
      {mo && (
        <HopNeo neo={nut} nhan={t('Ghi tiến độ')} rong={440} onNgoai={() => { if (!daSua.current) setMo(false); }}>
          <FormTienDo trongHop duong={duongBai(studentId)} bai={null} lop={data.lop} lopNay={lopNay} knDau={kn} ct={ct} homNay={homNay}
            onDaSua={(v) => { daSua.current = v; }} onHuy={() => setMo(false)} onXong={(x) => { setMo(false); (onXong ?? xong)(x); }} />
        </HopNeo>
      )}
    </>
  );
}

/**
 * TIẾN ĐỘ TRÊN LỚP (N373 phần 4, mockup `thiet-ke/v57/ho-so-hv.html` `dsBai`): hai cột, mới trước, mỗi bài một dòng: tuần · ô điểm · tên bài · có lời nhận xét. Nhận xét không
 * bày sẵn: bấm dòng thì mở ngay dưới, "Sửa" ở đó (theo cờ `sua` từng dòng, N263) đổi dòng thành form tại chỗ; lưu xong dòng viền nhấn + "✓ Đã lưu · Hoàn tác" (xoá
 * cũng Hoàn tác được). Dòng "Cả lớp" (S12) chỉ khi chọn một kỹ năng. Góp ý tuần cũ: nhãn khoá, chỉ đọc. Thang riêng: không vào MT / Overall / KPI.
 */
export function TienDoTrenLop({ studentId, lopNay, chon, ct, homNay, tenKn, anKhiRong = false, cuaLt }: {
  studentId: number; lopNay: number | null; chon: ChonKn; ct: string | null; homNay: string;
  /** Tuần này có thuộc lộ trình đang xem không (HV nhiều lộ trình: mỗi lộ trình chỉ thấy bài của mình). */
  cuaLt?: (tuan: string) => boolean;
  /** Tên kỹ năng đang chọn, cạnh tên khối. */
  tenKn?: string;
  /** A3-21 (③ K9b): hồ sơ lưu trữ — rỗng thì không vẽ (Case chiếm cả hàng). */
  anKhiRong?: boolean;
}) {
  const duong = duongBai(studentId);
  const { data, error, reload } = useApi<DsBai>(duong, [studentId]);
  const { vua, xong: luuXong, bao } = useVuaLuu(duong);
  const [du, setDu] = useState(false);
  const [suaBai, setSuaBai] = useState<number | null>(null);
  const [moNx, setMoNx] = useState<ReadonlySet<string>>(new Set());
  const kn = chon === OVERALL ? null : chon;
  const ds: Dong[] = [
    ...(data?.bai ?? []).map((b) => ({ loai: 'bai' as const, ...b })),
    ...(data?.gopY ?? []).map((g) => ({ loai: 'gy' as const, ...g })),
    /* S12 (K7): dòng "Cả lớp" chỉ khi chọn MỘT kỹ năng — Overall không thêm (đỡ dài). */
    ...(kn ? (data?.lopGhi ?? []).map((l) => ({ loai: 'lop' as const, ...l })) : []),
  ].filter((d) => (!kn || khopKn(d.skill, kn)) && (cuaLt?.(d.tuan) ?? true)).sort((a, b) => b.tuan.localeCompare(a.tuan) || THU_TU[a.loai] - THU_TU[b.loai] || b.id - a.id);
  const hien = du || ds.length <= TOI_DA + 1 ? ds : ds.slice(0, TOI_DA);
  /* N544: mặc định thu gọn, một nút mở / thu mọi dòng mở được (cả dòng sau "Xem thêm"). */
  const moDuoc = ds.filter((d) => d.loai === 'gy' || (d.loai === 'bai' && (!!d.nhanXet || d.sua))).map((d) => `${d.loai}${d.id}`);
  const moHet = moDuoc.length > 0 && moDuoc.every((k) => moNx.has(k));
  const doiMo = (k: string) => setMoNx((cu) => { const m = new Set(cu); if (!m.delete(k)) m.add(k); return m; });
  const soBai = ds.filter((d) => d.loai === 'bai').length;
  const xong = (x: VuaLuu) => { setSuaBai(null); luuXong(x); };
  const rong = !!data && !error && !vua && !ds.length;
  if (rong && anKhiRong) return null;
  return (
    <section className={`card hs-the ${rong ? 'gon' : ''}`} aria-label={t('Tiến độ trên lớp')}>
      <div className="hs-the-dau">
        <h2><span className="hs-tu" title={t('GV ghi tuỳ ý: nhận xét, có thể kèm điểm bài hoặc band · không vào MT, Overall, KPI · góp ý tuần cũ chỉ đọc.')}>{t('Tiến độ trên lớp')}</span></h2>
        <span>{tenKn === '' ? data && (soBai ? t('{n} bài', { n: soBai }) : t('Chưa có')) : <>{kn && tenKn ? tenKn : t('Tất cả kỹ năng')}{data && <>, {soBai ? t('{n} bài', { n: soBai }) : t('chưa có')}</>}</>}</span>
        <span className="hs-the-nut">
          {lopNay != null && <Link className="hs-nut-chu" to={duongTienDoLop(lopNay)}>{t('Cả lớp')}<IconSang /></Link>}
          {moDuoc.length > 1 && <button type="button" className="btn hs-nut-ghi" aria-expanded={moHet} onClick={() => setMoNx(new Set(moHet ? [] : moDuoc))}>{moHet ? t('Thu gọn tất cả') : t('Mở tất cả')}</button>}
          <NutGhiTienDo studentId={studentId} lopNay={lopNay} kn={kn} chiKn ct={ct} homNay={homNay} onXong={xong} />
        </span>
      </div>
      {vua && !hien.some((d) => d.loai === 'bai' && d.id === vua.id) && bao}
      {error ? <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /> : !data ? <Skeleton rows={3} /> : ds.length > 0 && (
        <ul className="hs-ds-bai">
          {hien.map((d) => {
            if (d.loai === 'bai' && suaBai === d.id) {
              return <li key={`b${d.id}`} className="py-2"><FormTienDo duong={duong} bai={d} lop={data.lop} lopNay={lopNay} knDau={kn} ct={ct} homNay={homNay} onHuy={() => setSuaBai(null)} onXong={xong} /></li>;
            }
            const khoa = `${d.loai}${d.id}`, mo = moNx.has(khoa), tuan = <span className="hs-bl-tuan">{d.tuanMa}</span>;
            if (d.loai === 'lop') {
              return (
                <li key={khoa}><div className="hs-bl lop">{tuan}<Link to={duongTienDoLop(d.classId, d.tuan)} title={t('Hồ sơ lớp · Tiến độ trên lớp')}>{t('Cả lớp')}</Link>
                  <div className="min-w-0"><ChuDich chu={d.noiDung} nguon={{ bang: 'tien_do_lop', id: d.id, cot: 'noi_dung', hv: studentId }} /></div></div></li>
              );
            }
            const bai = d.loai === 'bai' ? d : null;
            const diem = bai && ketQuaBai(bai);
            const phu = [!kn && tenMon(ct, d.skill), d.classId !== lopNay && d.lop].filter(Boolean).join(', ');
            const coLoi = !bai || !!bai.nhanXet;
            const trong = (
              <>
                {tuan}
                {diem ? <span className={`hs-od ${bai!.band != null ? 'lop' : 'cau'}`}>{diem}</span> : <span />}
                <span className="hs-bl-ten"><b>{bai ? bai.tenBai ?? (diem ? t('Bài trên lớp') : t('Nhận xét')) : <span className="inline-flex items-center gap-1.5" title={t('Góp ý tuần (chỉ đọc)')}><KhoaNho />{t('Góp ý tuần')}</span>}</b>{phu && <em>{phu}</em>}</span>
                {coLoi ? <IconLoi size={15} /> : <span />}
              </>
            );
            return (
              <li key={khoa} className={bai && vua?.id === d.id ? 'vua' : undefined}>
                {coLoi || bai?.sua
                  ? <button type="button" className="hs-bl" aria-expanded={mo} aria-label={coLoi ? undefined : `${d.tuanMa} · ${bai!.tenBai ?? t('Bài trên lớp')}`} onClick={() => doiMo(khoa)}>{trong}<MuiChev noi nho mo={mo} /></button>
                  : <div className="hs-bl">{trong}</div>}
                {mo && (
                  <div className="hs-nx-mo">
                    {bai ? (bai.nhanXet ? <div className="hs-loi"><ChuDich chu={bai.nhanXet} nguon={{ bang: 'bai_tren_lop', id: bai.id, cot: 'nhan_xet' }} /></div> : <p className="mo-nhat">{t('Chưa có nhận xét')}</p>)
                      : <div className="hs-loi"><ChuDich chu={(d as GopY).noiDung} nguon={{ bang: 'gop_y_tuan', id: d.id, cot: 'noi_dung' }} /></div>}
                    <p className="hs-doc-chan"><span>{(bai ? bai.suaBoi ?? bai.ghiBoi : d.ghiBoi) ?? O_TRONG}</span>
                      {bai?.sua && <button type="button" className="hs-nut-chu" onClick={() => setSuaBai(bai.id)}>{t('Sửa')}</button>}</p>
                  </div>
                )}
                {bai && vua?.id === d.id && bao}
              </li>
            );
          })}
        </ul>
      )}
      {ds.length > TOI_DA + 1 && (
        <button type="button" className="hs-xem-them" aria-expanded={du} onClick={() => setDu(!du)}>{du ? t('Thu gọn') : t('Xem thêm {n}', { n: ds.length - TOI_DA })}</button>
      )}
    </section>
  );
}

const nutChon = (chon: boolean) => `btn btn-sm min-w-[44px] max-sm:min-h-[44px] ${chon ? 'border-[color:var(--accent)] bg-[color:var(--accent-soft)] text-[color:var(--accent)]' : ''}`;

/**
 * FORM GHI / SỬA TIẾN ĐỘ TẠI CHỖ (mockup M5 ① ② ③): Kỹ năng * · Tuần * (`ONgay`) · Kết quả tuỳ chọn Không có | Điểm (x / y) | Band · Tên bài tuỳ chọn · Nhận xét.
 * Nhận xét KHÔNG bắt buộc (chủ SP 27/10) — cần ít nhất một trong nhận xét / x/y / band: chọn "Không có" thì Nhận xét thành bắt buộc. Lỗi lưu: ở lại, giữ
 * chữ, nút thành "Thử lại". Enter (ô một dòng) / Ctrl + Enter (nhận xét) = Lưu, Esc = Huỷ.
 * Đợt 42d-1: HV không làm / bài chưa chấm mở ra với ô điểm trống; để trống thì giữ nguyên trạng thái đó.
 */
export function FormTienDo({ duong, bai, lop, lopNay, knDau, ct, homNay, onHuy, onXong, trongHop, onDaSua }: {
  duong: string; bai: Bai | null; lop: DsBai['lop']; lopNay: number | null; knDau: string | null; ct: string | null; homNay: string;
  onHuy: () => void; onXong: (x: VuaLuu) => void;
  /** Nằm trong hộp nhỏ cạnh nút (đã có viền riêng): form không tự vẽ viền. */
  trongHop?: boolean;
  /** Báo nơi gọi đã gõ khác chưa (hộp neo: bấm ngoài chỉ đóng khi chưa sửa). */
  onDaSua?: (daSua: boolean) => void;
}) {
  const lf = useLoiForm();
  /** Đang xem lộ trình đã xong: tuần chọn sẵn và tuần chọn được nằm trong lộ trình đó. */
  const ltCu = useContext(LoTrinhCu);
  const lopGhi = lop.filter((l) => l.kyNang.length);
  const lopDau = bai ? lop.find((l) => l.classId === bai.classId) : lopGhi.find((l) => l.classId === lopNay && (!knDau || l.kyNang.includes(knDau))) ?? lopGhi.find((l) => !knDau || l.kyNang.includes(knDau)) ?? lopGhi[0];
  const classId = lopDau?.classId ?? null;
  const kyNang = lopDau?.kyNang ?? [];
  const denTuan = [ltCu?.den, lopDau?.denTuan].filter((x): x is string => !!x).sort()[0];
  const [skill, setSkill] = useState(bai?.skill ?? (knDau && kyNang.includes(knDau) ? knDau : kyNang[0] ?? ''));
  const [kieu, setKieu] = useState<KieuBai>(bai ? kieuBai(bai) : 'khong');
  const [tenBai, setTenBai] = useState(bai?.tenBai ?? '');
  const [diem, setDiem] = useState(bai?.diem != null ? so(bai.diem) : '');
  const [thang, setThang] = useState(bai?.thang ? so(bai.thang) : '10');
  const [band, setBand] = useState(bai?.band != null ? fmtBand(bai.band) : '');
  const [tuan, setTuan] = useState(bai?.tuan ?? denTuan ?? mondayOfDate(homNay));
  const [nhanXet, setNhanXet] = useState(bai?.nhanXet ?? '');
  const [busy, setBusy] = useState(false);
  const dang = useRef(false);   // V12 ⑨: chống bấm đôi
  const [loi, setLoi] = useState<string | null>(null);
  const soDiem = Number(diem.replace(',', '.')), soThang = Number(thang.replace(',', '.')), soBand = Number(band.replace(',', '.').replace(/^b/i, ''));
  /** Dòng chưa có điểm (không làm, chưa chấm) mà ô điểm vẫn trống: sửa tên, nhận xét được, không bắt nhập điểm. */
  const giuTrong = !!bai && bai.thang != null && ketQuaBai({ ...bai, khongLam: false }) === '' && kieu === kieuBai(bai) && !(kieu === 'diem' ? diem : band).trim();
  const loiBand = kieu === 'band' && !giuTrong ? (!band.trim() ? t('Chưa nhập') : kiemBand(soBand)) : null;
  const loiO = [
    ...(!skill ? [{ khoa: 'kn', nhan: t('Kỹ năng'), lyDo: t('Chưa chọn') }] : []),
    ...(!tuan ? [{ khoa: 'tuan', nhan: t('Tuần'), lyDo: t('Chưa chọn') }] : []),
    ...(kieu === 'diem' && (!thang.trim() || !Number.isFinite(soThang) || soThang <= 0 || soThang > BAI_LOP_THANG_TOI_DA)
      ? [{ khoa: 'thang', nhan: t('Thang'), lyDo: t('Lớn hơn 0, không quá {n}', { n: BAI_LOP_THANG_TOI_DA }) }] : []),
    ...(kieu === 'diem' && !giuTrong && (!diem.trim() || !Number.isFinite(soDiem) || soDiem < 0 || (Number.isFinite(soThang) && soDiem > soThang))
      ? [{ khoa: 'diem', nhan: t('Điểm'), lyDo: t('Từ 0 tới thang') }] : []),
    ...(loiBand ? [{ khoa: 'band', nhan: 'Band', lyDo: loiBand }] : []),
    ...(kieu === 'khong' && !nhanXet.trim() && !tenBai.trim() ? [{ khoa: 'nx', nhan: t('Nhận xét'), lyDo: t('Nhập nhận xét, tên bài hoặc kết quả') }] : []),
  ];
  const than: Than = {
    skill, tuan, tenBai: tenBai.trim() || null, nhanXet: nhanXet.trim() || null,
    diem: kieu === 'diem' && !giuTrong ? soDiem : null, thang: kieu === 'diem' ? soThang : giuTrong ? bai!.thang : null, band: kieu === 'band' && !giuTrong ? soBand : null,
    ...(giuTrong && bai!.khongLam ? { khongLam: true } : {}),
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
      className={trongHop ? 'grid gap-3' : 'grid gap-3 rounded-khung border p-3'} style={trongHop ? undefined : { borderColor: 'var(--accent)', background: 'var(--surface)' }}>
      <h3 className="m-0 text-[14px] font-bold text-slate-100">
        {bai ? t('Sửa tiến độ') : t('Ghi tiến độ')}{lopCode && lopDau?.classId !== lopNay && <span className="font-semibold text-soon"> · {lopCode}</span>}
      </h3>
      <GhiVaoLtCu />
      {!classId ? <p className="m-0 text-[13px] text-slate-400">{t('Bạn không ghi được tiến độ trên lớp của học viên này.')}</p> : <>
        <div className="flex flex-wrap items-start gap-3">
          <Truong nhan={t('Kỹ năng')} batBuoc as="div" loi={lf.loiCua(loiO, 'kn')}>
            <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={t('Kỹ năng')} id={lf.oId('kn')}>
              {kyNang.map((k) => <button key={k} type="button" role="radio" aria-checked={skill === k} disabled={busy} onClick={() => setSkill(k)} className={nutChon(skill === k)}>{tenMonNgan(ct, k)}</button>)}
            </div>
          </Truong>
          <div className="min-w-[180px] flex-1">
            <Truong nhan={t('Tuần')} batBuoc loi={lf.loiCua(loiO, 'tuan')}>
              <ONgay kieu="tuan" value={tuan} onChange={setTuan} toiThieu={ltCu?.tu} toiDa={denTuan ?? homNay} id={lf.oId('tuan')} onBlur={lf.roi('tuan')} invalid={!!lf.loiCua(loiO, 'tuan')} />
            </Truong>
          </div>
        </div>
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
