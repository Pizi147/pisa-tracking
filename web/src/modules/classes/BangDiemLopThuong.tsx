import { MuiChev } from '../../ui/HangNhom.tsx';
import type { DaiLop, NguCanhDs, NhanYThucEm } from '@shared/domain/index.ts';
import { Fragment, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useThamSoUrl } from '../../lib/quayLai.ts';
import { ODiem } from '../../ui/ODiem.tsx';
import { NganCase } from '../students/NganCaseLuoi.tsx';
import { ChipLoc, KHOI, MUC_H, NgaySinh, NutHoSoEm, TenEm, bamHang } from './BangHoSoLop.tsx';
import { NhomHvCu, type HvCu } from './HvCu.tsx';
import { laLopMoi, type NhanChuyen } from './DaiChuyenLop.tsx';
import { tachViec, viecCase, type CanHoTro, type CaseCua } from './BangCanHoTro.tsx';
import { useApi } from '../../lib/useApi.ts';
import { fmtBand } from '../../lib/format.ts';
import { Empty, Skeleton, TargetText } from '../../ui/ui.tsx';
import { MenuDong, NUT_BA_CHAM } from '../../ui/MenuDong.tsx';
import { OTrong, BadgeMo, ChipHan, Nhan, NhanKetPa } from '../../ui/Nhan.tsx';
import { TheDong, useDienThoai } from '../../ui/TheDong.tsx';
import { NutXep } from '../../ui/Bang.tsx';
import { SoTiLe, lopMuc } from '../../ui/TyLe.tsx';
import { useXepCot } from '../../ui/xepCot.ts';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { MissingBadge } from '../students/MissingBadge.tsx';
import { CanhBaoYThuc } from './CanhBaoYThuc.tsx';
import { nhapDiemCua, useThaoTacDongHocVien, type QuyenDong } from './thaoTacDongHocVien.tsx';
import { OChon, OChonTatCa, type ChonNhieu } from '../students/chonNhieuHocVien.tsx';
import { O_TRONG, RATIO_PASS_THRESHOLD, chuPhanTram, mucDiemThuong, HIEN_PH, ATTEMPT_KIND_SHORT, khongChiaMon, kyThiCuaChuongTrinh, OUTCOME_TONE, outcomeLabelFor, GIAI_THICH_KCK, KCK, duongHoSoHocVien, dongTabHocVien, duongDotTest, khoaBai, locCanHoTro, nhanBai, oChuanMon, oWDauVao, chuWDauVao, tenMon, tenMonNgan, tuanLich, type AttemptKind, type LienHe } from '@shared/domain/index.ts';
import { OPhuHuynh } from '../students/HocVienTheoVai.tsx';
import { dich, t } from '@shared/i18n/index.ts';

type ODiem = { score: number | null; total: number | null; outcome: string };
type LuotThuong = {
  id: number; kind: string; kindLabel: string; myPending: string[]; overdueSkills: number; attemptNo: number; tenBai?: string;
  /** N564: lượt của lớp = cột của bảng; null = Checkpoint lớp cũ, không vào cột nào. */ luotLop?: number | null;
  ratios: Record<string, ODiem> | null; tuanMon: Record<string, string | null> | null; weekStart?: string | null; status?: string;
  /** N590: "Đạt từ" của lớp · bản "Học lại dưới" của lượt — màu điểm. */ nguong?: number; mocNguong?: string | null;
};
type DongThuong = {
  id: number; studentCode: string; fullName: string; dob?: string | null; status: string; archived: boolean; moiVao?: boolean; skills: string[] | null;
  /** Số Case đang mở (roster) — chip lọc "Có Case", không đọc thêm. */
  openCases: number;
  missing: { key: string; label: string; who: string }[];
  canhBaoYThuc: NhanYThucEm | null;
  /** PR-DH (04/10): Target của lớp thường (PR-NT) — chỉ để theo dõi, không so với điểm. PR-OV3a: bỏ cột Dự kiến thi. */
  cycle: { target: number | null; khongCamKet?: boolean } | null;
  /** F09 / N195: điểm đầu vào (máy chủ `DauVaoFt`) — dòng "Đầu vào" cuối bảng Điểm theo lượt. */
  dauVao?: { listening: number | null; reading: number | null; writing?: number | null; writing1?: number | null; writing2?: number | null; speaking: number | null; grammar: string | null } | null;
  timeline: LuotThuong[];
  /** "Kết thúc vì" (Q18/Q22) — chỉ có ở bảng lớp ĐÃ KẾT THÚC. */
  ketThucVi?: string | null;
  /** GV-CU-BO-TRO: em đã chuyển, người xem đang dạy PA Bổ trợ miễn phí của em (máy chủ) — chip "Đã chuyển · đang bổ trợ ›" về hồ sơ HV. */
  dangBoTro?: { lopMoi: string | null } | null;
  /** GV-CU-BO-TRO [XM-2]: `false` = người xem (người dạy bổ trợ, chỉ xem lớp) không mở được hồ sơ em này — tên không link. */
  xemHoSo?: boolean;
  /** PR-UXF-a K2-12: % tổng Cuối khoá — cùng hàm với panel Chuyển lớp (`cuoiKhoaTheoHocVien`). */
  cuoiKhoa?: { tyLe: number | null } | null;
  /** PR-OV3a: hướng Quản lý ĐÃ CHỐT (máy chủ `loTrinhDaChot`) — nháp / đề xuất GVCN / gợi ý tự tính không có ở đây. */
  loTrinhChot?: { nhan: string; boTro: string | null; lopDich: string | null; tuan: string | null } | null;
  /** OV-10b: cột Phụ huynh (TVV / CX / Admin). */
  lienHe?: LienHe;
  /** TVV của em (cùng `/roster` với FT) — dòng dưới tên chỉ khi khác TVV chính của lớp (`tvvChinhCuaLop`, như FT). */
  tvv?: string | null;
  /** Đợt 50a, chỉ lớp không có Test: môn HV đang học, ngày vào lớp, số vi phạm ở lớp này (người xem không xem được Ý thức thì không có). */
  monHoc?: string[]; vaoLop?: string | null; viPham?: number;
};
type LoTrinhChot = NonNullable<DongThuong['loTrinhChot']>;
const TIEU_DE_LO_TRINH = t('Hướng Head đã chốt (+ bổ trợ nếu có). Chưa chốt thì để trống — xem gợi ý ở panel Lộ trình tiếp theo.');

const cotCua = (x: LuotThuong): number | null => (x.luotLop === undefined ? x.attemptNo : x.luotLop);
/** Hồ sơ lớp cũ chưa gửi mốc: Giữa khoá + Cuối khoá như trước. */
const MOC_MAC_DINH = ['progress', 'final'];
type Loc = 'tat-ca' | 'chua-dat' | 'vi-pham' | 'case';
const NHAN_LOC: Record<Loc, string> = { 'tat-ca': t('Tất cả'), 'chua-dat': t('Chưa đạt'), 'vi-pham': t('Có vi phạm'), case: t('Có Case') };
type MoNgan = { caseId: number; paId?: number; viec?: 'ghi-ket-qua' | 'xac-nhan' | 'xac-nhan-pa'; em: string };

/**
 * TAB HỌC VIÊN · CHẾ ĐỘ ĐIỂM · LỚP THƯỜNG (đặc tả §3.7, mockup 10b phương án A).
 * Nhóm cột theo MỐC của chương trình (FOU/BE/ELE Giữa khoá | Cuối khoá; Pre FOU chỉ Cuối khoá — K2-12), mỗi nhóm là bộ môn của
 * lớp, tên theo chương trình (FOU L R G+V P; Pre FOU một cột Tổng hợp + cột % — MH7). Ô `đúng/tổng`, đỏ nếu chưa đạt (dưới 70%). Chưa có điểm mà đã có lịch thì ghi
 * tuần thi (`W3 SEP`, G-6); chưa có lịch thì gạch. Thiếu điểm KHÁC chưa đạt: không tô đỏ.
 * PR-OV3a (M2 §3, cách xem "Tổng hợp"): bỏ cột Dự kiến thi; cột cuối "Lộ trình tiếp theo" = hướng Quản lý đã chốt, chưa chốt → "Chưa chốt".
 * Chủ SP 04/11 (theo U03 FT): bỏ cách xem "Cần hỗ trợ" — chip lọc Tất cả · Chưa đạt · Có Case trên thẻ bảng; ô điểm "✓ / ✗ 14/20" (`ODiem` ti-le);
 * bấm tên → mở ngay dưới hàng: Case đang mở của em (dòng Case cũ của Cần hỗ trợ: trạng thái · PA · việc tiếp → panel Case) + "Hồ sơ HV ›" · "+ Case".
 * Chi tiết Case chỉ đọc khi mở em đầu tiên (một `/classes/:id/can-ho-tro`, dùng lại cho các em khác).
 * Đợt 50a (bản vẽ v76, `khongTest`): lớp không có Test — cột Môn · TVV · Vào lớp · [một cột mỗi bài, 4 bài gần nhất] · Vi phạm · Case; chip Có vi phạm thay Chưa đạt.
 */
export function BangDiemLopThuong({ classId, maLop, quyen, onDoi, chuongTrinh = null, moc = null, tenBai, chon, lienTuc = false, khongTest = false, cachXem, nutChon, daKetThuc = false, dai, nhanChuyen, sapChuyen, onThemHocVien }: {
  /** Đợt 42b: dải Sắp chuyển đứng trên bảng, nhãn Mới vào / Chuyển đi dưới tên. */ dai: DaiLop | null | undefined; nhanChuyen: NhanChuyen; sapChuyen: ReactNode;
  classId: number; maLop?: string; quyen: QuyenDong; onDoi: () => void; /** Người có quyền thêm HV: nút ở bảng trống. */ onThemHocVien?: () => void;
  /** Nút đoạn Cách xem (đầu) + "Chọn nhiều" (cuối) trên hàng chip lọc của thẻ bảng — như FT. */
  cachXem?: ReactNode; nutChon?: ReactNode;
  /** PR-LUI-b: "Chọn nhiều học viên" — bật thì mỗi dòng / thẻ có ô chọn (Quản lý / Quản trị). */
  chon?: ChonNhieu;
  /** Mã chương trình lớp (MH2) và mốc kiểm tra của chương trình (`progress`/`final`). */
  chuongTrinh?: string | null; moc?: string[] | null;
  /** Đợt 50b: tên riêng theo khoá bài (`programme.tenBai`) — có tên cả khi chưa HV nào có bài. */
  tenBai?: Record<string, string>;
  /** OV-6b2: lớp liên tục (PET, KET…) — cột theo Checkpoint, không Target, không Lộ trình tiếp theo. */
  lienTuc?: boolean;
  /** Đợt 50a: chương trình không có Test (`lienTuc` cũng bật). */
  khongTest?: boolean;
  /** HSL-LUU-TRU: lớp đã kết thúc — giữ cả em đã lưu trữ (nhãn "Lưu trữ", không ⋯), khớp "n HV" đầu trang + Tổng kết. */
  daKetThuc?: boolean;
}) {
  const cotPh = !!quyen.theoVai && HIEN_PH;   // L42 (chủ SP 07/12): tạm ẩn cột Phụ huynh
  const { homNay } = useNgayNghiepVu();
  const { data, loading, error, reload } = useApi<DongThuong[]>(`/classes/${classId}/roster`, [classId]);
  const cu = useApi<(DongThuong & HvCu)[]>(daKetThuc ? null : `/classes/${classId}/hv-cu`, [classId]).data ?? [];   // N359 ③: HV vừa rời lớp
  const [daMo, setDaMo] = useState(false);
  const chot = useApi<CanHoTro>(daMo ? `/classes/${classId}/can-ho-tro` : null, [classId, daMo]);
  const tai = () => { reload(); if (daMo) chot.reload(); onDoi(); };
  const tt = useThaoTacDongHocVien({ laLopThuong: true, quyen, maLop, classId, onDone: tai, kyThiLop: !!kyThiCuaChuongTrinh(chuongTrinh) });
  const dienThoai = useDienThoai();
  /* N180 (chủ SP 09/12): bấm CHỮ tiêu đề (Học viên · môn của từng mốc · %) để xếp; 375 bấm chữ môn / % trong thẻ = mốc mới nhất có điểm. Khoá cột `<mốc>-<môn>`. */
  const { xep, xepDs } = useXepCot([]);
  /* Chip lọc trên URL (`?loc=`) — Quay lại / F5 giữ lọc (như FT). */
  const [locUrl, setLoc] = useThamSoUrl('loc', 'tat-ca');
  const [mo, setMo] = useState<number | null>(null);
  const [ngan, setNgan] = useState<MoNgan | null>(null);
  const moTen = (id: number) => { setDaMo(true); setMo(mo === id ? null : id); };

  if (error) return <p className="m-0 text-xs text-rose-200">{error.message}</p>;
  if (loading || !data) return <Skeleton rows={4} />;
  const tatCa = dongTabHocVien(data, daKetThuc);
  /* Cả lớp cùng mới vào tuần này: ẩn nhãn "mới vào" (như `BangHoSoLop`). */
  const caLopMoi = laLopMoi(tatCa, dai);
  if (!tatCa.length && !cu.length) return <>{sapChuyen}<Empty title={t('Lớp chưa có học viên')} action={onThemHocVien && <button type="button" className="btn btn-sm" onClick={onThemHocVien}>{t('+ Học viên')}</button>} /></>;
  const mon = (tatCa[0] ?? cu[0]).skills ?? [];
  const coViPham = tatCa.some((s) => s.viPham !== undefined);
  const cacLoc: Loc[] = khongTest ? ['tat-ca', ...(coViPham ? ['vi-pham' as const] : []), 'case'] : ['tat-ca', 'chua-dat', 'case'];
  const loc: Loc = cacLoc.find((k) => k === locUrl) ?? 'tat-ca';
  /* OV-6b2: lớp liên tục — mỗi Checkpoint đã có một nhóm cột (khoá `checkpoint:n`), 4 Checkpoint gần nhất.
     shortcut: chỉ 4 Checkpoint gần nhất ở Tổng hợp (đủ ở Test › Điểm theo lớp), thêm cuộn / chọn khi chủ SP cần xem cả năm. */
  const cp = lienTuc ? [...new Set(tatCa.flatMap((s) => s.timeline.filter((t) => t.kind === 'checkpoint').map((t) => cotCua(t)).filter((n): n is number => n !== null)))].sort((a, b) => a - b).slice(-4) : [];
  /** Đợt 50b: tên riêng của bài ở lớp này. */
  const tenRieng = (khoa: string) => tenBai?.[khoa] ?? tatCa.flatMap((s) => s.timeline).find((x) => x.tenBai && khoaBai(x.kind, x.attemptNo) === khoa)?.tenBai;
  const BAI: { kind: string; nhan: string; tuan?: string | null }[] = khongTest ? baiTestCua(tatCa).slice(-4)
    : lienTuc ? cp.map((n) => ({ kind: khoaBai('checkpoint', n), nhan: tenRieng(khoaBai('checkpoint', n)) ?? nhanBai(khoaBai('checkpoint', n)) }))
    : (moc?.length ? moc : MOC_MAC_DINH).map((kind) => ({ kind, nhan: tenRieng(kind) ?? ATTEMPT_KIND_SHORT[kind as AttemptKind] ?? kind }));
  const luotCua = (s: DongThuong, kind: string) => s.timeline.find((x) => cotCua(x) !== null && khoaBai(x.kind, cotCua(x)) === kind) ?? null;
  /** P13 KET-PET: cột môn của một mốc = các môn thực có của các lượt mốc đó (lượt đã ghi môn gộp cũ giữ L+S / R+W) — thứ tự: môn lớp trước. */
  const monCua = (kind: string): string[] => {
    const co = new Set(tatCa.flatMap((s) => Object.keys(luotCua(s, kind)?.ratios ?? {})));
    return co.size ? [...mon.filter((k) => co.has(k)), ...[...co].filter((k) => !mon.includes(k))] : mon;
  };
  /* MH7: Pre FOU không chia môn — thêm cột % tổng sau cột Tổng hợp của mỗi mốc. K2-12: nhóm Cuối khoá mọi lớp thường có "% tổng"; Checkpoint cũng có. */
  const coPhanTram = khongChiaMon(chuongTrinh, mon);
  const cotPhu = (kind: string) => (coPhanTram || kind === 'final' || kind.startsWith('checkpoint') ? ['%'] : []);
  /** % của một mốc: Cuối khoá đọc % tổng máy chủ (cùng số với panel Chuyển lớp); Checkpoint = Σ điểm / Σ tổng khi đủ mọi môn; Pre FOU từ ô Tổng hợp. */
  const phanTram = (s: DongThuong, kind: string, o: ODiem | null): number | null => {
    if (kind === 'final') return s.cuoiKhoa?.tyLe ?? null;
    if (kind.startsWith('checkpoint')) {
      const ds = Object.values(luotCua(s, kind)?.ratios ?? {});   // P13: môn của chính lượt
      return ds.length > 0 && ds.every((x) => x && x.score !== null && x.total) ? ds.reduce((a, x) => a + x!.score!, 0) / ds.reduce((a, x) => a + x!.total!, 0) : null;
    }
    return o && o.score !== null && o.total ? o.score / o.total : null;
  };

  /** Chưa đạt = mốc mới nhất đã có điểm có môn dưới ngưỡng (outcome máy chủ, cùng ô đỏ ✗). */
  const chuaDat = (s: DongThuong) => {
    for (const b of [...BAI].reverse()) {
      const o = Object.values(luotCua(s, b.kind)?.ratios ?? {});
      if (o.some((x) => x?.score != null)) return o.some((x) => x?.outcome === 'fail');
    }
    return false;
  };
  /* Chip đếm đúng tập của bảng (em đã chuyển còn bổ trợ ở khối riêng dưới bảng). */
  const trongBang = tatCa.filter((s) => !s.dangBoTro);
  const dem: Record<Loc, number> = { 'tat-ca': trongBang.length, 'chua-dat': trongBang.filter(chuaDat).length, 'vi-pham': trongBang.filter((s) => !!s.viPham).length, case: trongBang.filter((s) => s.openCases > 0).length };
  /* GD-6 (mockup v21 ② K6, R2.6): em đã chuyển còn bổ trợ không nằm lẫn trong bảng — khối gập "Đã chuyển · đang bổ trợ · n em" dưới bảng. */
  const boTro = tatCa.filter((s) => s.dangBoTro);
  const tyLe = (o: ODiem | null | undefined) => (o && o.score !== null && o.total ? o.score / o.total : null);
  const soCua = (s: DongThuong, kind: string, k: string) => (k === '%' ? phanTram(s, kind, luotCua(s, kind)?.ratios?.[mon[0]] ?? null) : tyLe(luotCua(s, kind)?.ratios?.[k]));
  const giaTri = (s: DongThuong, cot: string): number | null => {
    if (cot === 'vi-pham') return s.viPham ?? 0;
    if (cot === 'case') return s.openCases;
    if (cot === 'vao-lop') return s.vaoLop ? Date.parse(s.vaoLop) : null;
    if (khongTest && cot.startsWith('checkpoint')) return tongBai(s, luotCua(s, cot.slice(0, cot.lastIndexOf('-'))))?.tyLe ?? null;
    const i = cot.lastIndexOf('-'), kind = cot.slice(0, i), k = cot.slice(i + 1);
    if (kind !== 'moi') return soCua(s, kind, k);
    for (const b of [...BAI].reverse()) { const v = soCua(s, b.kind, k); if (v !== null) return v; }
    return null;
  };
  const rows = xepDs(tatCa.filter((s) => !s.dangBoTro && (loc === 'tat-ca' || (loc === 'case' ? s.openCases > 0 : loc === 'vi-pham' ? !!s.viPham : chuaDat(s)))), (s) => s.fullName, giaTri)
    .sort((a, b) => Number(a.archived) - Number(b.archived));   // lưu trữ vẫn cuối
  const nutXep = (cot: string, nhan: string, lop = 'justify-items-center') => <NutXep nhan={nhan} dang={xep.cot === cot} chieu={xep.chieu} onClick={() => xep.onXep(cot)} className={lop} />;
  const sapXep = (cot: string) => (xep.cot === cot ? (xep.chieu === 'tang' ? 'ascending' as const : 'descending' as const) : undefined);
  const khoiBoTro = boTro.length > 0 && (
    <details className="group/bt border-t" style={{ borderColor: 'var(--line)' }} open>
      <summary className="flex min-h-[44px] cursor-pointer list-none items-center gap-2 px-4 text-[14px] font-bold text-slate-100">
        <MuiChev noi mo={false} />
        {t('Đã chuyển · đang bổ trợ')}
        <BadgeMo so={boTro.length} chu={t('{n} HV', { n: boTro.length })} />
      </summary>
      <ul className="m-0 list-none p-0">
        {boTro.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center gap-x-6 gap-y-1 border-t px-4 py-2.5 text-sm max-sm:gap-x-3" style={{ borderColor: 'var(--line)' }}>
            <span className="min-w-[10rem] font-semibold text-slate-100">{s.fullName}</span>
            {s.dangBoTro?.lopMoi && <span className="text-dim">→ {s.dangBoTro.lopMoi}</span>}
            {s.loTrinhChot?.boTro && <span className="text-slate-100">{dich(s.loTrinhChot.boTro)}</span>}
            {s.xemHoSo !== false && (
              <Link to={duongHoSoHocVien(s.id)} state={{ ds }} className="link ml-auto whitespace-nowrap font-semibold max-sm:inline-flex max-sm:min-h-[44px] max-sm:items-center"
                title={s.dangBoTro?.lopMoi ? t('Đang học {lop} — bạn vẫn ghi kết quả bổ trợ và Mini Test', { lop: s.dangBoTro.lopMoi }) : undefined}>{t('Hồ sơ HV ›')}</Link>
            )}
          </li>
        ))}
      </ul>
    </details>
  );
  const ds: NguCanhDs = { loai: 'hoc-vien', ids: rows.map((s) => s.id), nhan: maLop ? t('Lớp {lop}', { lop: maLop }) : t('Lớp') };   // PR-DH: Trước/Sau theo thứ tự bảng
  const thanh = (
    <div data-khong-che="" className="flex flex-wrap items-center gap-x-3 gap-y-2.5 border-b px-4 py-2.5" style={{ borderColor: 'var(--line)' }}>
      {cachXem}
      {cachXem && <span aria-hidden className="h-6 w-px bg-[color:var(--line-strong)] max-sm:hidden" />}
      {cacLoc.map((k) => <ChipLoc key={k} chon={loc === k} so={dem[k]} onBam={() => { setLoc(k); setMo(null); }}>{NHAN_LOC[k]}</ChipLoc>)}
      {nutChon && <span className="ml-auto max-sm:ml-0">{nutChon}</span>}
    </div>
  );
  /* Lớp hết HV đang học mà còn HV cũ (N359 ③): giữ bảng để nhóm "HV cũ" có chỗ, như bảng FT. */
  const rongLoc = !rows.length && !(loc === 'tat-ca' && cu.length) && (
    <div className="flex flex-col items-center gap-2 px-4 py-8 text-sm text-dim">
      {t('Không có học viên nào')}
      <button type="button" className="btn btn-sm" onClick={() => setLoc('tat-ca')}>{t('Tất cả')} <b className="tabular-nums">{dem['tat-ca']}</b></button>
    </div>
  );
  const moRong = (s: DongThuong) => (
    <MoRongThuong s={s} mon={mon} khongTest={khongTest} chot={chot} ct={chot.data?.ct ?? chuongTrinh} ds={ds} homNay={homNay}
      moc={BAI.map((b) => { const lu = luotCua(s, b.kind); return { kind: b.kind, nhan: b.nhan, tuan: Object.values(lu?.tuanMon ?? {}).find(Boolean) ?? null,
        lu, o: lu?.ratios ?? {}, pt: phanTram(s, b.kind, lu?.ratios?.[mon[0]] ?? null), coPt: cotPhu(b.kind).includes('%'),
        ds: { loai: 'luot', ids: rows.flatMap((x) => luotCua(x, b.kind)?.id ?? []), nhan: maLop ?? '' } }; })} classId={classId}
      coTheBaoCase={quyen.coTheBaoCase} onThemCase={() => tt.moCase(s.id, s.fullName)} onMo={(n) => setNgan({ ...n, em: s.fullName })} />
  );
  const nganCase = ngan && (
    <NganCase caseId={ngan.caseId} paId={ngan.paId} viec={ngan.viec} hocVien={ngan.em} lop={maLop} onClose={() => { setNgan(null); tai(); }} onChanged={tai} />
  );
  const tenEm = (s: DongThuong) => <TenEm s={s} mo={mo === s.id} onMo={() => moTen(s.id)} ds={ds} duoi={dongPhu(s)} />;
  /* HSL-THUONG (như FT `nhanPhu`): dòng dưới tên — TVV khác TVV chính của lớp · "mới vào W3 SEP" chữ mờ · thiếu thông tin · Ý thức · Kết thúc vì. */
  /* GD-6 (lời 25 ý 3): không TVV dưới tên — TVV ở phần mở rộng em. */
  const dongPhu = (s: DongThuong) => {
    const chuyen = nhanChuyen(s, caLopMoi);
    if (!s.dob && !s.archived && !chuyen && !s.missing.length && !s.canhBaoYThuc && !s.ketThucVi && !s.dangBoTro) return null;
    return (
      <>
        <NgaySinh dob={s.dob} />
        {s.archived && <Nhan tone="muted">{t('Lưu trữ')}</Nhan>}
        {chuyen}
        <MissingBadge items={s.missing} gon /><CanhBaoYThuc cb={s.canhBaoYThuc} />
        {s.ketThucVi && !s.dangBoTro && <span className="text-xs text-faint">{dich(s.ketThucVi)}</span>}
      </>
    );
  };
  const oTen = (s: DongThuong) => (
    <span className="inline-flex min-w-0 max-w-full items-center gap-1.5">
      {chon?.bat && <OChon chon={chon} id={s.id} ten={s.fullName} />}
      {tenEm(s)}
    </span>
  );
  const menu = (s: DongThuong, lopNut?: string) => (
    /* GV-CU-BO-TRO: em đã chuyển (dòng "Đã chuyển · đang bổ trợ ›") không còn thao tác ở lớp cũ — chỉ lối vào hồ sơ HV. */
    <MenuDong lopNut={lopNut} muc={s.archived || s.dangBoTro ? [] : tt.mucCua({ id: s.id, ten: s.fullName, dangHoc: s.status === 'active', nhapDiem: nhapDiemCua(classId, true, s.timeline), status: s.status, xuLyYThuc: !!s.canhBaoYThuc, tvv: s.tvv ?? null })} />
  );
  const lopHang = (s: DongThuong) => `${s.status !== 'active' || s.dangBoTro ? 'row-muted' : ''} ${chon?.chon.has(s.id) ? 'bg-[color:var(--accent-soft)]' : ''}`;

  /* Đợt 50a (bản vẽ v76): cột của lớp không có Test, bề rộng theo phần (bản vẽ 24 · 20 · 16 · 13 · 11 · 10 · 6); có bài thì Môn, TVV nhường chỗ cho cột bài. */
  const so0 = (n: number) => (n ? <b className="font-semibold tabular-nums text-slate-100">{n}</b> : <span className="text-faint">–</span>);
  const coBai = BAI.length > 0;
  const cotRieng: { key: string; nhan: string; rong: number; giua?: boolean; xep?: boolean; bai?: boolean; o: (s: DongThuong) => ReactNode }[] = !khongTest ? [] : [
    { key: 'mon', nhan: t('Môn'), rong: coBai ? 16 : 20, o: (s) => (s.monHoc ?? mon).filter((k) => k !== 'tong_hop').map((k) => tenMonNgan(chuongTrinh, k)).join(' · ') || <span className="text-faint">–</span> },
    { key: 'tvv', nhan: t('TVV'), rong: coBai ? 14 : 16, o: (s) => s.tvv ?? <span className="text-faint">–</span> },
    { key: 'vao-lop', nhan: t('Vào lớp'), rong: coBai ? 10 : 13, xep: true, o: (s) => (s.vaoLop ? tuanLich(s.vaoLop, homNay) : <span className="text-faint">–</span>) },
    ...BAI.map((b) => ({ key: `${b.kind}-%`, nhan: [b.nhan, b.tuan && tuanLich(b.tuan, homNay)].filter(Boolean).join(' · '), rong: 13, giua: true, xep: true, bai: true, o: (s: DongThuong) => <OBaiTest b={tongBai(s, luotCua(s, b.kind))} /> })),
    ...(coViPham ? [{ key: 'vi-pham', nhan: t('Vi phạm'), rong: coBai ? 9 : 11, giua: true, xep: true, o: (s: DongThuong) => so0(s.viPham ?? 0) }] : []),
    { key: 'case', nhan: 'Case', rong: coBai ? 8 : 10, giua: true, xep: true, o: (s) => so0(s.openCases) },
    ...(cotPh ? [{ key: 'ph', nhan: t('Phụ huynh'), rong: 16, o: (s: DongThuong) => (s.lienHe ? <OPhuHuynh l={s.lienHe} /> : O_TRONG) }] : []),
  ];
  const tongRong = 24 + 6 + cotRieng.reduce((n, c) => n + c.rong, 0);

  /*
   * 375 (mockup C, như lưới 5 ô của FT): mỗi em một thẻ — tên (+ dòng phụ) · ⋯ 44 px · LƯỚI cột môn × hàng mốc trên nền phụ (điểm không "/tổng";
   * tổng ở hồ sơ HV) · chân Target · Lộ trình (· Phụ huynh). Chạm thẻ / ▾ → khối Case cuối thẻ.
   */
  if (dienThoai) {
    const cotMon = [...new Set(BAI.flatMap((b) => monCua(b.kind)))];
    const coPt = BAI.some((b) => cotPhu(b.kind).includes('%'));
    const luoi = { gridTemplateColumns: `minmax(62px, max-content) repeat(${cotMon.length}, minmax(0,1fr))${coPt ? ' 40px' : ''}` };
    return (
      <div className="card overflow-hidden">
        {thanh}{sapChuyen}{rongLoc}
        <div>
        {rows.map((s) => {
          /* Chân thẻ một dòng (mockup C): mỗi trường "nhãn giá trị", cùng thứ tự cột bảng. */
          const chan = [
            ...(khongTest ? cotRieng.filter((c) => !c.bai).map((c) => ({ nhan: c.nhan, noiDung: <b className="font-semibold text-slate-100">{c.o(s)}</b> })) : []),
            ...(lienTuc ? [] : [{ nhan: 'Target', noiDung: <b className="font-semibold text-slate-100"><OTarget c={s.cycle} /></b> },
              { nhan: t('Lộ trình'), noiDung: <OLoTrinh lt={s.loTrinhChot ?? null} homNay={homNay} gon /> }]),
            ...(cotPh ? [{ nhan: t('Phụ huynh'), noiDung: s.lienHe ? <OPhuHuynh l={s.lienHe} /> : <OTrong /> }] : []),
          ];
          return (
            <TheDong key={s.id} onClick={bamHang(() => moTen(s.id))} className={`grid cursor-pointer gap-2 !px-3.5 !py-3 ${mo === s.id ? 'dang-mo' : ''} ${lopHang(s)}`}
              dau={<span className="text-[14px]">{oTen(s)}</span>} hanhDong={menu(s, NUT_BA_CHAM)} dong={[]}>
              {BAI.length > 0 && <div className={`grid items-center gap-y-1 rounded-lg px-2 py-1.5 text-center ${mo === s.id ? 'bg-[color:var(--surface)]' : 'bg-[color:var(--surface-2)]'}`} style={luoi}>
                <span />{cotMon.map((k) => <span key={k} className="text-xs font-semibold text-faint" title={tenMon(chuongTrinh, k)}>{nutXep(`moi-${k}`, tenMonNgan(chuongTrinh, k), NUT_XEP_THE)}</span>)}{coPt && <span className="text-xs font-semibold text-faint">{nutXep('moi-%', '%', NUT_XEP_THE)}</span>}
                {BAI.map((b) => {
                  const lu = luotCua(s, b.kind);
                  return (
                    <Fragment key={b.kind}>
                      <span className="whitespace-nowrap pr-1 text-left text-xs font-semibold text-dim">{b.nhan.replace(/ Test$/, '')}</span>
                      {cotMon.map((k) => <span key={k} className="text-sm"><ODiemThuong o={lu?.ratios?.[k] ?? null} lu={lu} gon /></span>)}
                      {coPt && <span>{cotPhu(b.kind).includes('%') ? <OPhanTram v={phanTram(s, b.kind, lu?.ratios?.[mon[0]] ?? null)} lu={lu} /> : null}</span>}
                    </Fragment>
                  );
                })}
              </div>}
              {chan.length > 0 && (
                <div className="flex flex-wrap items-baseline gap-x-3.5 gap-y-1 text-[13px] font-medium text-faint">
                  {chan.map((d) => <span key={d.nhan} className="inline-flex flex-wrap items-baseline gap-x-1.5">{d.nhan} {d.noiDung}</span>)}
                </div>
              )}
              {mo === s.id && <div id={`mo-${s.id}`}>{moRong(s)}</div>}
            </TheDong>
          );
        })}
        </div>
        {khoiBoTro}
        {tt.panels}{nganCase}
      </div>
    );
  }

  /* Vạch dọc tách nhóm mốc (mockup B `.g`) — đầu mỗi nhóm và cột Lộ trình. */
  const VACH = { boxShadow: 'inset 1px 0 0 var(--line)' };
  const soCot = khongTest ? cotRieng.length + 2 : 1 + (lienTuc ? 0 : 1) + BAI.reduce((n, b) => n + monCua(b.kind).length + cotPhu(b.kind).length, 0) + (lienTuc ? 0 : 1) + (cotPh ? 1 : 0) + 1;
  /* Đợt 50b, 63d: cột môn rộng theo chữ ("21/25", "Hình học"), bài cả lớp chưa có điểm thì cột hẹp; `rongBai` = bề ngang ít nhất, phần dư chia đều theo tỉ lệ. Vừa khung 918
     (cạnh cột Công việc ở 1280) khi mới một bài có điểm; rộng hơn khung thì cuộn ngang trong khung, cột tên đứng yên — không để ⋯ ra ngoài khung. */
  /* Đợt 61 ý 73: cột điểm vừa "✓ 30/40" (tổng 100 thì rộng thêm), không đè vạch; lớp vừa đổi chương trình còn lượt mang môn tự đặt cũ cũng tính theo chữ. */
  const caCu = [...tatCa, ...cu];
  const rongSo = 30 + 8 * Math.max(5, ...caCu.flatMap((s) => BAI.flatMap((b) => Object.values(luotCua(s, b.kind)?.ratios ?? {}).map((x) => (x?.score != null ? `${x.score}/${x.total}`.length : 0)))));
  const cotBai = BAI.flatMap((b) => {
    const coDiem = caCu.some((s) => Object.values(luotCua(s, b.kind)?.ratios ?? {}).some((x) => x?.score != null));
    return [...monCua(b.kind), ...cotPhu(b.kind)].map((k) => ({ key: `${b.kind}-${k}`, w: Math.max(!coDiem ? 38 : k === '%' ? 52 : rongSo, k === '%' ? 0 : 8 * tenMonNgan(chuongTrinh, k).length + 28) }));
  });
  const cotRong = [188, ...(lienTuc ? [] : [caCu.some((s) => s.cycle?.khongCamKet && s.cycle.target != null) ? 76 : 56]), ...cotBai.map((c) => c.w), ...(lienTuc ? [] : [150]), ...(cotPh ? [160] : []), 50];
  const rongBai = khongTest ? 0 : cotRong.reduce((n, w) => n + w, 0);
  /* Các ô sau cột tên — hàng HV đang học và hàng HV cũ (N359 ③) cùng một chỗ dựng. */
  const oSauTen = (s: DongThuong, nut: ReactNode) => (khongTest ? <>
    {cotRieng.map((c) => <td key={c.key} className={`td ${c.giua ? 'text-center' : ''}`}>{c.o(s)}</td>)}
    <td className="td text-right">{nut}</td>
  </> : <>
    {!lienTuc && <td className="td !px-1 text-center tabular-nums whitespace-nowrap"><OTarget c={s.cycle} /></td>}
    {BAI.flatMap((b) => {
      const lu = luotCua(s, b.kind);
      const o = lu?.ratios?.[mon[0]] ?? null;
      return [
        ...monCua(b.kind).map((k, i) => (
          <td key={`${b.kind}-${k}`} className="td !px-1 text-center tabular-nums" style={i === 0 ? VACH : undefined}>
            <ODiemThuong o={lu?.ratios?.[k] ?? null} lu={lu} />
            {i === 0 && lu && cotCua(lu) !== lu.attemptNo && <span className="block whitespace-nowrap text-xs font-normal text-faint">{lu.kindLabel}</span>}
          </td>
        )),
        ...(cotPhu(b.kind).includes('%') ? [(
          <td key={`${b.kind}-%`} className="td !px-1 text-center"><OPhanTram v={phanTram(s, b.kind, o)} lu={lu} /></td>
        )] : []),
      ];
    })}
    {!lienTuc && <td className="td" style={VACH}><OLoTrinh lt={s.loTrinhChot ?? null} homNay={homNay} /></td>}
    {cotPh && <td className="td">{s.lienHe ? <OPhuHuynh l={s.lienHe} /> : O_TRONG}</td>}
    <td className="td text-center">{nut}</td>
  </>);
  return (
    <section className="card overflow-clip">
    {thanh}
    {sapChuyen}
    {rongLoc || <div className={`table-scroll ${rongBai > 1078 ? '' : 'bang-dinh xl:overflow-clip'}`}>
      <table className="w-full table-fixed text-sm" style={{ minWidth: rongBai || 1040 }}>
        {khongTest ? <>
          <colgroup>{[24, ...cotRieng.map((c) => c.rong), 6].map((w, i) => <col key={i} style={{ width: `${(w / tongRong) * 100}%` }} />)}</colgroup>
          <thead><tr>
            <th className="th sticky-col" aria-sort={sapXep('ten')}>{chon?.bat && <span className="mr-2 inline-flex align-middle"><OChonTatCa chon={chon} ids={rows.map((s) => s.id)} /></span>}{nutXep('ten', t('Học viên'), '-ml-1 justify-items-start text-left')}</th>
            {cotRieng.map((c) => <th key={c.key} className={`th ${c.giua ? 'text-center' : ''}`} aria-sort={c.xep ? sapXep(c.key) : undefined}>{c.xep ? nutXep(c.key, c.nhan, c.giua ? undefined : '-ml-1 justify-items-start text-left') : c.nhan}</th>)}
            <th className="th"><span className="sr-only">{t('Thao tác')}</span></th>
          </tr></thead>
        </> : <>
        <colgroup>{cotRong.map((w, i) => <col key={i} style={{ width: `${(w / rongBai) * 100}%` }} />)}</colgroup>
        <thead>
          <tr>
            <th className="th sticky-col align-bottom" rowSpan={2} aria-sort={sapXep('ten')}>{chon?.bat && <span className="mr-2 inline-flex align-middle"><OChonTatCa chon={chon} ids={rows.map((s) => s.id)} /></span>}{nutXep('ten', t('Học viên'), '-ml-1 justify-items-start text-left')}</th>
            {!lienTuc && <th className="th !px-1 text-center align-bottom" rowSpan={2} title={t('Điểm Target của lộ trình HV đang học. KCK = không cam kết đầu ra. Lớp thường chỉ để theo dõi.')}>Target</th>}
            {BAI.map((b) => (
              <th key={b.kind} className="th border-b !pb-1 text-center" colSpan={monCua(b.kind).length + cotPhu(b.kind).length} style={{ borderColor: 'var(--line)', ...VACH }}>{b.nhan}</th>
            ))}
            {!lienTuc && <th className="th align-bottom" rowSpan={2} title={TIEU_DE_LO_TRINH} style={VACH}>{t('Lộ trình tiếp theo')}</th>}
            {cotPh && <th className="th align-bottom" rowSpan={2}>{t('Phụ huynh')}</th>}
            <th className="th" rowSpan={2}><span className="sr-only">{t('Thao tác')}</span></th>
          </tr>
          <tr>
            {BAI.flatMap((b) => [
              ...monCua(b.kind).map((k, i) => (
                <th key={`${b.kind}-${k}`} className="th !px-1 !pt-1 text-center" style={i === 0 ? VACH : undefined} aria-sort={sapXep(`${b.kind}-${k}`)} title={tenMon(chuongTrinh, k)}>{nutXep(`${b.kind}-${k}`, tenMonNgan(chuongTrinh, k))}</th>
              )),
              ...(cotPhu(b.kind).includes('%') ? [<th key={`${b.kind}-%`} className="th !px-1 !pt-1 text-center" title={t('Điểm đạt / tổng điểm cả bài')} aria-sort={sapXep(`${b.kind}-%`)}>{nutXep(`${b.kind}-%`, '%')}</th>] : []),
            ])}
          </tr>
        </thead>
        </>}
        <tbody>
          {rows.map((s) => (
            <Fragment key={s.id}>
            <tr onClick={bamHang(() => moTen(s.id))} className={`row-hover cursor-pointer ${mo === s.id ? 'dang-mo' : ''} ${lopHang(s)}`}>
              {/* 640–1023 px: bảng cuộn ngang TRONG vùng bảng, cột tên dính (mỗi lớp một bảng nên không bám cả trang). */}
              <td className="td sticky-col h-12 !py-1.5 !overflow-visible">{oTen(s)}</td>
              {oSauTen(s, menu(s))}
            </tr>
            {mo === s.id && (
              /* Như FT: dải mở nền phụ dưới hàng đang mở. */
              <tr className="mo-em"><td id={`mo-${s.id}`} className="td !h-auto !px-4 !pb-3.5 !pt-0 [background:var(--surface-2)]" colSpan={soCot}>{moRong(s)}</td></tr>
            )}
            </Fragment>
          ))}
          {loc === 'tat-ca' && <NhomHvCu ds={cu} soCot={soCot} nguCanh={ds} o={(s) => oSauTen(s, null)} />}
        </tbody>
      </table>
    </div>}
    {khoiBoTro}
    {tt.panels}{nganCase}
    </section>
  );
}

/** Đợt 50a: các bài Test của lớp, xếp theo tuần; tuần của cột = tuần nhiều HV nhất (cùng luật cột ở Kế hoạch Test). */
function baiTestCua(ds: readonly DongThuong[]): { kind: string; nhan: string; tuan: string | null }[] {
  const bai = new Map<number, Map<string, number>>();
  for (const x of ds.flatMap((s) => s.timeline)) {
    if (x.kind !== 'checkpoint' || x.status === 'cancelled') continue;
    const dem = bai.get(x.attemptNo) ?? new Map<string, number>();
    if (x.weekStart) dem.set(x.weekStart, (dem.get(x.weekStart) ?? 0) + 1);
    bai.set(x.attemptNo, dem);
  }
  return [...bai].map(([no, dem]) => ({ no, kind: khoaBai('checkpoint', no), nhan: nhanBai(khoaBai('checkpoint', no)), tuan: [...dem].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]?.[0] ?? null }))
    .sort((a, b) => (a.tuan ?? '9').localeCompare(b.tuan ?? '9') || a.no - b.no);
}
type TongBai = { co: number; can: number; diem: number; tong: number; tyLe: number | null };
/** Tổng điểm một bài của HV trên các môn HV học; `tyLe` chỉ khi đủ môn có điểm. */
function tongBai(s: DongThuong, lu: LuotThuong | null): TongBai | null {
  const o = Object.entries(lu?.ratios ?? {}).filter(([k, x]) => x.score !== null || !s.monHoc || s.monHoc.includes(k)).map(([, x]) => x);
  if (!o.length) return null;
  const co = o.filter((x) => x.score !== null && x.total), diem = co.reduce((n, x) => n + x.score!, 0), tong = co.reduce((n, x) => n + x.total!, 0);
  return { co: co.length, can: o.length, diem, tong, tyLe: co.length === o.length && tong ? diem / tong : null };
}
/** Ô một bài: "80 % · 40/50"; mới chấm một phần "1/2 môn"; chưa có điểm "–". Không màu đạt: chương trình không xét đạt. */
function OBaiTest({ b }: { b: TongBai | null }) {
  if (!b || !b.co) return <span className="text-faint">–</span>;
  if (b.tyLe === null) return <span className="whitespace-nowrap text-[13px] tabular-nums text-dim">{t('{a}/{b} môn', { a: b.co, b: b.can })}</span>;
  return <SoTiLe pt={b.tyLe * 100} ti={`${b.diem}/${b.tong}`} />;
}

/** N180 375: chữ môn / % trong thẻ bấm để xếp — vùng chạm rộng hơn chữ (thẻ vẫn bấm được ở phần còn lại). */
const NUT_XEP_THE = "relative justify-items-center !px-0.5 !py-0 after:absolute after:-inset-x-1 after:-inset-y-3.5 after:content-['']";   // S8: vùng bấm 16 + 2×14 = 44 px (375)

/** Một mốc của em trong phần mở rộng (cũ → mới do nơi gọi xếp): nhãn · tuần · ô theo môn · % (nếu mốc có). */
type MocEm = { kind: string; nhan: string; tuan: string | null; lu: LuotThuong | null; o: Record<string, ODiem | null>; pt: number | null; coPt: boolean; /** HV cùng bài, thứ tự bảng. */ ds: NguCanhDs };
const datTu = (lu: LuotThuong | null | undefined) => chuPhanTram((lu?.nguong ?? RATIO_PASS_THRESHOLD) * 100);   // "Đạt từ" của lớp của lượt

/**
 * MỞ RỘNG MỘT EM · LỚP THƯỜNG (GD-6, mockup v21 ② K6, lời 25 ý 2 — CÙNG KHUNG FT `MoRongEm`, đơn vị là MÔN): trái "Điểm theo lượt" (mốc mới nhất đậm,
 * cột môn của chương trình · % · Kỳ vọng 70 %, TVV nhỏ) · phải thẻ Môn (mốc trước → mới nhất · Không Case / Có Case / Có Case · có PA; Case quá hạn tô màu — V22)
 * rồi tóm tắt môn đang chọn: Hồ sơ HV › · Xem chi tiết (panel Case) / + Case · Điểm (chuỗi mốc) · Case · PA (Bổ trợ miễn phí, buổi) · Việc tiếp
 * (cùng nút, cùng panel với dòng Case cũ — không mất thao tác). Thay khối "Case đang mở" 08/11. Case chỉ đọc khi mở em đầu tiên (`can-ho-tro`, như trước).
 */
function MoRongThuong({ classId, s, moc, mon, khongTest, chot, ct, ds, homNay, coTheBaoCase, onThemCase, onMo }: {
  classId: number; s: DongThuong; moc: MocEm[]; mon: string[];
  /** Đợt 50a: không Kỳ vọng, không "đạt từ"; chưa có bài thì không khối điểm. */ khongTest: boolean;
  chot: { data: CanHoTro | null | undefined; error: unknown; reload: () => void }; ct: string | null; ds: NguCanhDs; homNay: string;
  coTheBaoCase: boolean; onThemCase: () => void; onMo: (n: Omit<MoNgan, 'em'>) => void;
}) {
  const e = chot.data?.em.find((x) => x.id === s.id);
  /* Case theo môn đi qua `locCanHoTro` (PR-S4F #5 — cùng hàng theo kỹ năng của chương trình như bảng Case); một môn (Pre FOU) = mọi Case. */
  const hang = e ? locCanHoTro({ ct, em: [e], boCt: chot.data?.boMon }).em[0]?.hang ?? [] : [];
  const caseMon = (k: string) => (mon.length === 1 ? e?.cases ?? []
    : hang.find((h): h is Extract<typeof h, { kind: 'hang' }> => h.kind === 'hang' && (h.khoa === k || h.kyNang.includes(k)))?.cases ?? []);
  const coDiem = moc.filter((m) => Object.values(m.o).some((x) => x?.score != null));
  const moi = coDiem[coDiem.length - 1] ?? null;
  /* Môn mặc định: môn có Case quá hạn → môn có Case → môn chưa đạt ở mốc mới nhất → chưa chọn. */
  /* XM-K6: Case không gắn môn (vd Bổ trợ miễn phí "tổng hợp" — Mini Test) thành thẻ "Chung" cuối hàng thẻ; trước đây khung GD-6 làm rơi Case này. */
  const hangChung = mon.length > 1 ? hang.find((h): h is Extract<typeof h, { kind: 'hang' }> => h.kind === 'hang' && h.khoa === 'chung') : undefined;
  const the = hangChung ? [...mon, 'chung'] : mon;
  const macDinh = the.find((k) => caseMon(k).some((c) => c.quaHan)) ?? the.find((k) => caseMon(k).length > 0) ?? mon.find((k) => moi?.o[k]?.outcome === 'fail') ?? null;
  const [chonTay, setChon] = useState<string | null>(null);
  const kn = chonTay ?? macDinh;
  const coPt = moc.some((m) => m.coPt);
  const dienThoai = useDienThoai();
  const anDiem = khongTest && !moc.length;
  const NUT = 'btn h-8 px-2.5 text-[13px] max-sm:h-11 max-sm:flex-1';
  const NH = 'text-xs font-medium text-faint';
  const caKn = kn ? caseMon(kn) : [];
  const c0 = caKn[0] ?? null;
  const nguoiPa = c0?.pas.find((p) => p.nguoi)?.nguoi ?? null;
  const coPa = caKn.slice(0, 2).some((c) => c.pas.length > 0);
  return (
    /* K9: khối trái đủ cho "Progress Test" 104 + mỗi môn 62 ("✗ 20/40" 58) + % 40 + Kỳ vọng 50 + đệm, viền khối 30. */
    <div className={`grid items-start gap-4 ${anDiem ? '' : 'lg:grid-cols-[minmax(var(--trai),5fr)_minmax(0,7fr)]'}`}
      style={{ '--trai': `${104 + 62 * mon.length + (coPt ? 40 : 0) + (khongTest ? 0 : 50) + 30}px` } as CSSProperties}>
      {!anDiem && <section className={KHOI} style={{ borderColor: 'var(--line)' }} aria-label={t('Điểm theo lượt')}>
        <div className="flex items-center gap-3">
          <h4 className={MUC_H}>{t('Điểm theo lượt')}</h4>
          {/* GD-6 (lời 25 ý 3): TVV của em — chữ nhỏ mờ, chỉ ở đây. */}
          {s.tvv && <span className="ml-auto text-xs font-medium text-faint">TVV {s.tvv}</span>}
        </div>
        {coDiem.length || s.dauVao ? (
          <table className="w-full table-fixed text-sm">
            <thead><tr className="text-xs font-medium text-faint">
              <th className="w-[30%] pb-1.5 text-left sm:w-[104px] font-medium">{t('Lượt')}</th>
              {mon.map((k) => <th key={k} className="pb-1.5 text-center font-medium"><abbr className="no-underline" title={tenMon(ct, k)}>{tenMonNgan(ct, k)}</abbr></th>)}
              {coPt && <th className="pb-1.5 text-center font-medium sm:w-10">%</th>}
              {!khongTest && <th className="w-[50px] whitespace-nowrap pb-1.5 text-center font-medium max-sm:hidden">{t('Kỳ vọng')}</th>}
            </tr></thead>
            <tbody>
              {[...coDiem].reverse().map((m, i) => (
                <tr key={m.kind} className="border-t" style={{ borderColor: 'var(--line)' }}>
                  <td className="py-2 pr-2 sm:pr-0">
                    {/* QC-GAN: cột Lượt hẹp — tên lượt dài xuống dòng, không dính ô điểm. */}
                    {/* N603: bấm tên bài = phiếu tại chỗ, "‹ n/N ›" theo thứ tự bảng. */}
                    {m.lu && s.xemHoSo !== false ? <Link to={duongDotTest({ id: m.lu.id, kind: m.lu.kind, classId })} state={{ ds: m.ds }} className={`link block ${i === 0 ? 'font-bold' : 'font-normal'}`}>{m.nhan}</Link>
                      : <span className={`block text-slate-100 ${i === 0 ? 'font-bold' : 'font-normal'}`}>{m.nhan}</span>}
                    {m.tuan && <small className="block whitespace-nowrap text-xs font-medium text-faint">{tuanLich(m.tuan, homNay)}</small>}
                  </td>
                  {mon.map((k) => <td key={k} className="py-2 text-center"><ODiemThuong o={m.o[k] ?? null} lu={m.lu} gon={dienThoai} /></td>)}
                  {coPt && <td className="py-2 text-center">{m.coPt ? <OPhanTram v={m.pt} lu={m.lu} /> : <span className="text-faint">–</span>}</td>}
                  {!khongTest && <td className="py-2 text-center text-[13px] tabular-nums text-dim max-sm:hidden">{datTu(m.lu)}</td>}
                </tr>
              ))}
              {s.dauVao && (
                /* F09: Grammar ở chỗ W (FOU: ô G+V); môn gộp L+S / R+W, Tổng hợp không có đầu vào → "–". */
                <tr className="border-t" style={{ borderColor: 'var(--line)' }}>
                  <td className="py-2 pr-2 text-slate-100">{t('Đầu vào')}</td>
                  {mon.map((k) => {
                    const o = oChuanMon(k);
                    const b = (x: number | null) => (x == null ? null : fmtBand(x));
                    /* N195: ô W theo `oWDauVao` — W1 · W2 › W gộp › Grammar ở chỗ W khi không có W (cột đã ghi tên môn nên bỏ chữ "W" / "Grammar"). */
                    const w = o === 'writing' ? oWDauVao(s.dauVao) : null;
                    const v = o === 'listening' ? b(s.dauVao!.listening) : o === 'reading' ? b(s.dauVao!.reading) : o === 'speaking' ? b(s.dauVao!.speaking)
                      : w?.kieu === 'w12' ? `${b(w.w1) ?? '–'} · ${b(w.w2) ?? '–'}` : w?.kieu === 'w' ? b(w.w) : w?.kieu === 'grammar' ? w.chu : null;
                    return <td key={k} className="py-2 text-center tabular-nums text-slate-100" title={w ? chuWDauVao(w) || undefined : undefined}>{v || <span className="text-faint">–</span>}</td>;
                  })}
                  {coPt && <td className="py-2 text-center text-faint">–</td>}
                  {!khongTest && <td className="py-2 text-center text-faint max-sm:hidden">–</td>}
                </tr>
              )}
            </tbody>
          </table>
        ) : <p className="m-0 text-sm text-dim">{t('Chưa có điểm.')}</p>}
      </section>}
      <section className={KHOI} style={{ borderColor: 'var(--line)' }} aria-label={t('Môn')}>
        <h4 className={MUC_H}>{t('Môn')}</h4>
        <div className="grid gap-2 max-sm:gap-1" style={{ gridTemplateColumns: `repeat(${Math.max(1, the.length)}, minmax(0,1fr))` }}>
          {the.map((k) => {
            const cs = caseMon(k);
            const truoc = coDiem[coDiem.length - 2]?.o[k] ?? null;
            const sau = moi?.o[k] ?? null;
            const qua = cs.some((c) => c.quaHan);
            return (
              <button key={k} type="button" aria-pressed={kn === k} onClick={() => setChon(k)}
                className={`grid gap-1 rounded-lg border px-2.5 py-2 text-left max-sm:justify-items-center max-sm:px-1 max-sm:py-1.5 ${kn === k ? 'bg-[color:var(--accent-soft)] [border-color:var(--accent)]' : 'bg-[color:var(--surface)] [border-color:var(--line)] hover:[border-color:var(--accent)]'}`}>
                <span className={`text-[13px] font-bold ${qua ? 'text-late' : 'text-slate-100'}`} title={k === 'chung' ? hangChung?.tenDu : tenMon(ct, k)}>{k === 'chung' ? hangChung?.nhan : tenMonNgan(ct, k)}{qua && <span className="sr-only"> · {t('quá hạn')}</span>}</span>
                {k !== 'chung' && !anDiem && <span className="text-[14px] font-bold tabular-nums">{truoc?.score != null && sau?.score != null && <span className="max-sm:hidden">{truoc.score} → </span>}<ODiemThuong o={sau} lu={moi?.lu} /></span>}
                <span className={`text-xs max-sm:hidden ${qua ? 'font-semibold text-late' : 'text-dim'}`}>{!e ? (chot.data ? t('Không Case') : '…') : cs.length ? (cs.some((c) => c.pas.length > 0) ? t('Có Case · có PA') : t('Có Case')) : t('Không Case')}</span>
              </button>
            );
          })}
        </div>
        {chot.error ? (
          <div role="alert" className="flex flex-wrap items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm bg-bad-bg border-bad-line">
            <span>{t('Chưa tải được chi tiết Case.')}</span>
            <button type="button" className="btn btn-sm ml-auto" onClick={chot.reload}>{t('Thử lại')}</button>
          </div>
        ) : !kn ? <NutHoSoEm id={s.id} xemHoSo={s.xemHoSo} ds={ds} coTheBaoCase={coTheBaoCase} onThemCase={onThemCase} /> : (
          <div className="grid gap-3 border-t pt-3" style={{ borderColor: 'var(--line)' }}>
            <div className="flex flex-wrap items-center gap-2.5">
              <h5 className="m-0 text-[14px] font-bold text-slate-100">{kn === 'chung' ? hangChung?.tenDu : tenMon(ct, kn)}</h5>
              {nguoiPa && <span className={TAG_PHU} style={{ borderColor: 'var(--line-strong)' }}>{t('phụ trách')} <b>{nguoiPa}</b></span>}
              <span className="ml-auto flex gap-2 max-sm:ml-0 max-sm:w-full">
                {/* Một nút nổi (chủ SP 02/12): có Case → "Xem chi tiết" chính; không Case → "Hồ sơ HV ›" chính, "+ Case" thường. */}
                {s.xemHoSo !== false && <Link className={`${NUT} ${c0 ? '' : 'btn-primary '}no-underline`} to={duongHoSoHocVien(s.id)} state={{ ds }}>{t('Hồ sơ HV ›')}</Link>}
                {c0 ? <button type="button" className={`${NUT} btn-primary`} onClick={() => onMo({ caseId: c0.id })}>{t('Xem chi tiết')}</button>
                  : coTheBaoCase && <button type="button" className={NUT} onClick={onThemCase}>+ Case</button>}
              </span>
            </div>
            {/* Lời 40: cột Kết quả PA chỉ khi môn có PA — không Case / chưa PA thì không có kết quả để xem. */}
            <div className="grid gap-4 max-sm:gap-2.5 sm:grid-cols-[var(--cot)]"
              style={{ '--cot': [kn !== 'chung' && !anDiem && 'minmax(0,1.2fr)', coPa ? 'minmax(0,1.3fr)' : 'minmax(0,2.3fr)', coPa && 'minmax(0,1fr)'].filter(Boolean).join(' ') } as CSSProperties}>
              {kn !== 'chung' && !anDiem && <div className="grid content-start gap-1">
                <span className={NH}>{t('Điểm')}</span>
                <div className="flex flex-wrap items-center gap-1">
                  {coDiem.filter((m) => m.o[kn]).map((m, i, a) => (
                    <Fragment key={m.kind}>
                      {i > 0 && <span aria-hidden className="text-[13px] text-faint">→</span>}
                      <span className={`grid min-w-[52px] justify-items-center gap-px rounded-lg border px-2 py-1 ${i === a.length - 1 ? 'bg-[color:var(--surface-2)] [border-color:var(--line-strong)]' : '[border-color:var(--line)]'}`}>
                        <span className="whitespace-nowrap text-xs font-medium text-faint">{m.nhan.replace(/ Test$/, '')}</span>
                        <b className="text-sm font-bold"><ODiemThuong o={m.o[kn]} lu={m.lu} /></b>
                      </span>
                    </Fragment>
                  ))}
                </div>
                {!khongTest && <span className="text-[13px] text-dim">{t('đạt từ {x}', { x: datTu(moi?.lu) })}</span>}
              </div>}
              <div className="grid content-start gap-1">
                <span className={NH}>{t('Case · PA')}</span>
                {!e && !chot.data ? <Skeleton rows={1} /> : !c0 ? <span className="text-[14px] font-semibold text-dim">{t('Không có Case')}</span> : caKn.slice(0, 2).map((c) => (
                  <Fragment key={c.id}>
                    <span className="text-[14px] font-semibold text-slate-100">{dich(c.tieuDe)}</span>
                    <span className="text-[13px] text-dim">{dich(c.trangThai.chu)}</span>
                    {/* XM-K6: việc của Case (Xác nhận Case / PA, Chờ QL duyệt…) ngay dưới Case; Ghi kết quả PA ở cột Kết quả PA. */}
                    {viecCase(c, ct, homNay).loai !== 'ghi-ket-qua' && <ViecTiepCase c={c} ct={ct} homNay={homNay} kn={kn} onMo={onMo} />}
                    {c.pas.filter((p) => !p.xong).map((p) => (
                      <span key={p.id} className="grid gap-px">
                        <span className="mt-1 text-[14px] font-semibold text-slate-100">{p.ten.split(' · ')[0]}</span>
                        {p.mocChu && <span className="text-[13px] tabular-nums text-dim">{dich(p.mocChu)}</span>}
                      </span>
                    ))}
                    {!c.pas.some((p) => !p.xong) && <span className="mt-1 text-[13px] text-dim">{t('Chưa có PA')}</span>}
                  </Fragment>
                ))}
              </div>
              {coPa && (
                <div className="grid content-start gap-1">
                  <span className={NH}>{t('Kết quả PA')}</span>
                  {caKn.filter((c) => c.pas.length > 0).slice(0, 2).map((c) => (
                    <span key={c.id} className="grid justify-items-start gap-1">
                      <KetQuaPaO c={c} homNay={homNay} />
                      {viecCase(c, ct, homNay).loai === 'ghi-ket-qua' && <ViecTiepCase c={c} ct={ct} homNay={homNay} kn={kn} onMo={onMo} />}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

const TAG_PHU = 'inline-flex h-[22px] items-center gap-1 whitespace-nowrap rounded-md border px-2 text-xs font-semibold text-dim [&_b]:font-bold [&_b]:text-slate-100';

/** Việc của một Case (cùng nút + cùng panel với `DongCase` — Xác nhận Case / Xác nhận PA / Ghi kết quả PA / Chờ QL duyệt) + hạn chỉ bằng màu (V22). */
function ViecTiepCase({ c, ct, homNay, kn, onMo }: { c: CaseCua; ct: string | null; homNay: string; kn: string; onMo: (n: Omit<MoNgan, 'em'>) => void }) {
  const { viec, d, loai, choQl } = viecCase(c, ct, homNay);
  if (!viec) return null;
  const tach = tachViec(viec.viec, tenMonNgan(ct, c.topic ?? kn));
  return (
    <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
      <button type="button" onClick={() => onMo({ caseId: c.id, viec: loai, paId: d?.paId ?? undefined })} title={viec.title}
        className={choQl ? 'tai-cho cursor-pointer border-0 bg-transparent p-0 text-left text-[13px] font-medium text-dim hover:text-slate-100 max-sm:min-h-[44px]' : 'btn h-8 whitespace-nowrap px-2.5 text-[13px] max-sm:h-11'}>
        {choQl ? t('Chờ Head duyệt') : tach.nut}<span className="sr-only"> – {tenMon(ct, c.topic ?? kn)}</span>
      </button>
      {!choQl && c.viecTiep?.han && c.viecTiep.loaiHan && <ChipHan loai={c.viecTiep.loaiHan} han={c.viecTiep.han} ky={c.viecTiep.ky} vien />}
    </span>
  );
}

/**
 * XM-K6 (mockup K6 "Kết quả PA"): PA Bổ trợ miễn phí → Mini Test ("✓ 75 %" khi đã ghi, "–" khi chưa) + tuần; PA khác → lần ghi có kết luận gần nhất
 * (nhãn + tuần, cùng `NhanKetPa` với FT); chưa có kết quả → "–". Ưu tiên PA đang chạy.
 */
function KetQuaPaO({ c, homNay }: { c: CaseCua; homNay: string }) {
  const ds = [...c.pas.filter((p) => !p.xong), ...c.pas.filter((p) => p.xong).reverse()];
  const mt = ds.find((p) => p.miniTest)?.miniTest;
  const kq = ds.find((p) => p.ketQua)?.ketQua;
  const PHU = 'whitespace-nowrap text-[13px] tabular-nums text-dim';
  if (mt) return (
    <span className="grid justify-items-start gap-0.5">
      {mt.tyLe == null ? <span className="text-faint">–</span> : <ODiem kieu="gon" so={`${Math.round(mt.tyLe * 100)}\u00a0%`} kq={mt.dat ? 'dat' : 'duoi'} />}
      <span className={PHU}>Mini Test {tuanLich(mt.ngay, homNay)}</span>
    </span>
  );
  if (kq) return (
    <span className="grid justify-items-start gap-0.5">
      <NhanKetPa tone={OUTCOME_TONE[kq.outcome] ?? 'muted'}>{dich(outcomeLabelFor(kq.outcome))}</NhanKetPa>
      <span className={PHU}>{tuanLich(kq.ngay, homNay)}</span>
    </span>
  );
  return <span className="text-faint">–</span>;
}

function OPhanTram({ v, lu }: { v: number | null; lu?: LuotThuong | null }) {
  return v === null ? <span className="text-faint">–</span> : <span className={`text-sm font-medium tabular-nums ${lopMuc(mucDiemThuong(v, lu?.nguong, lu?.mocNguong)) || 'text-slate-100'}`}>{chuPhanTram(v * 100)}</span>;
}

/** Target (như FT — AUDIT-UI HSL2): KCK không gạch chấm; chưa có Target thì chỉ "KCK"; nghĩa ở title. */
function OTarget({ c }: { c: DongThuong['cycle'] }) {
  if (c?.khongCamKet) return <span className="whitespace-nowrap text-dim" title={GIAI_THICH_KCK}>{c.target != null && <><TargetText band={c.target} kck={false} /> · </>}{KCK}</span>;
  return <TargetText band={c?.target} kck={false} />;
}

/**
 * Ô "Lộ trình tiếp theo" (M2 §3, HSL-THUONG tách trường): dòng 1 hướng đã chốt (đậm) + thẻ "+ bổ trợ" (chi tiết bổ trợ ở title);
 * dòng 2 lớp đích · tuần vào lớp (mờ, hai trường tách bằng khoảng). `gon` (thẻ 375): một dòng.
 */
function OLoTrinh({ lt, homNay, gon = false }: { lt: LoTrinhChot | null; homNay: string; gon?: boolean }) {
  if (!lt) return <span className="text-[13px] text-faint" title={TIEU_DE_LO_TRINH}>{t('Chưa chốt')}</span>;
  const m = dich(lt.nhan).match(/^(.*?) \+ (.+)$/);
  const tag = (m || lt.boTro) && (
    <span title={lt.boTro ? dich(lt.boTro) : undefined} className="inline-flex h-5 items-center whitespace-nowrap rounded-md bg-[color:var(--accent-soft)] px-1.5 text-xs font-semibold text-[color:var(--accent)]">+ {m?.[2] ?? t('bổ trợ')}</span>
  );
  const phu = [lt.lopDich, lt.tuan ? t('từ {tuan}', { tuan: tuanLich(lt.tuan, homNay) }) : null].filter(Boolean) as string[];
  if (gon) return <span className="inline-flex flex-wrap items-center gap-x-1.5"><b className="font-semibold text-slate-100">{m?.[1] ?? dich(lt.nhan)}</b>{tag}{phu.length > 0 && <span className="tabular-nums">{phu.join(' · ')}</span>}</span>;
  return (
    <span className="grid min-w-0 gap-px">
      <span className="flex min-w-0 items-center gap-1.5 text-sm font-semibold text-slate-100"><span className="truncate">{m?.[1] ?? dich(lt.nhan)}</span>{tag}</span>
      {phu.length > 0 && <span className="flex gap-2.5 whitespace-nowrap text-xs font-medium tabular-nums text-faint">{phu.map((x) => <span key={x}>{x}</span>)}</span>}
    </span>
  );
}

function ODiemThuong({ o, lu, gon = false }: { o: ODiem | null; lu?: LuotThuong | null; gon?: boolean }) {
  if (o && o.score !== null && o.total !== null) {
    const kq = o.outcome === 'pass' ? 'dat' : o.outcome === 'fail' ? 'duoi' : null, muc = mucDiemThuong(o.total ? o.score / o.total : null, lu?.nguong, lu?.mocNguong);
    /* Chủ SP 04/11 (theo U03): "✓ / ✗ 14/20" — một mẫu ô điểm `ODiem` (dấu + màu, không chỉ màu). 375 (HSL-THUONG): bỏ "/tổng" — cột hẹp. */
    return gon ? <ODiem kieu="gon" so={String(o.score)} kq={kq} muc={muc} /> : <ODiem kieu="ti-le" so={String(o.score)} tong={o.total} kq={kq} muc={muc} />;
  }
  /* HSL-GON (chủ SP 05/11): chưa có điểm → "–" (không ghi tuần Test / "Chưa có điểm" trong ô) — lịch Test và bài chưa nhập chỉ ở màn Test / Công việc. */
  return <span className="text-faint">–</span>;   // audit P3-1: "–" = không có, ≥ 4.5:1
}
