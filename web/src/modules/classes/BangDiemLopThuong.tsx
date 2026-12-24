import type { NguCanhDs, NhanYThucEm } from '@shared/domain/index.ts';
import { Fragment, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useThamSoUrl } from '../../lib/quayLai.ts';
import { ODiem } from '../../ui/ODiem.tsx';
import { NganCase } from '../students/NganCaseLuoi.tsx';
import { ChipLoc, KHOI, MUC_H, NutHoSoEm, TenEm, bamHang } from './BangHoSoLop.tsx';
import { NhomHvCu, type HvCu } from './HvCu.tsx';
import { tachViec, viecCase, type CanHoTro, type CaseCua } from './BangCanHoTro.tsx';
import { useApi } from '../../lib/useApi.ts';
import { fmtBand } from '../../lib/format.ts';
import { Empty, Skeleton, TargetText } from '../../ui/ui.tsx';
import { MenuDong, NUT_BA_CHAM } from '../../ui/MenuDong.tsx';
import { ChipHan, Nhan, NhanKetPa } from '../../ui/Nhan.tsx';
import { TheDong, useDienThoai } from '../../ui/TheDong.tsx';
import { NutXep } from '../../ui/Bang.tsx';
import { useXepCot } from '../../ui/xepCot.ts';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { MissingBadge } from '../students/MissingBadge.tsx';
import { CanhBaoYThuc } from './CanhBaoYThuc.tsx';
import { nhapDiemCua, useThaoTacDongHocVien, type QuyenDong } from './thaoTacDongHocVien.tsx';
import { OChon, OChonTatCa, type ChonNhieu } from '../students/chonNhieuHocVien.tsx';
import { HIEN_PH, ATTEMPT_KIND_SHORT, CHUONG_TRINH_KHONG_CHIA_MON, kyThiCuaChuongTrinh, idTrungTen, OUTCOME_TONE, outcomeLabelFor, GIAI_THICH_KCK, KCK, duongHoSoHocVien, dongTabHocVien, khoaBai, locCanHoTro, nhanBai, oChuanMon, oWDauVao, chuWDauVao, tenMon, tenMonNgan, tuanLich, type AttemptKind, type LienHe } from '@shared/domain/index.ts';
import { OPhuHuynh } from '../students/HocVienTheoVai.tsx';
import { dich, t } from '@shared/i18n/index.ts';

type ODiem = { score: number | null; total: number | null; outcome: string };
type LuotThuong = {
  id: number; kind: string; kindLabel: string; myPending: string[]; overdueSkills: number; attemptNo: number;
  ratios: Record<string, ODiem> | null; tuanMon: Record<string, string | null> | null;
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
};
type LoTrinhChot = NonNullable<DongThuong['loTrinhChot']>;
const TIEU_DE_LO_TRINH = t('Hướng Head đã chốt (+ bổ trợ nếu có). Chưa chốt thì để trống — xem gợi ý ở panel Lộ trình tiếp theo.');

/** Hồ sơ lớp cũ chưa gửi mốc: Giữa khoá + Cuối khoá như trước. */
const MOC_MAC_DINH = ['progress', 'final'];
type Loc = 'tat-ca' | 'chua-dat' | 'case';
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
 */
export function BangDiemLopThuong({ classId, maLop, quyen, onDoi, chuongTrinh = null, moc = null, chon, lienTuc = false, cachXem, nutChon, daKetThuc = false }: {
  classId: number; maLop?: string; quyen: QuyenDong; onDoi: () => void;
  /** Nút đoạn Cách xem (đầu) + "Chọn nhiều" (cuối) trên hàng chip lọc của thẻ bảng — như FT. */
  cachXem?: ReactNode; nutChon?: ReactNode;
  /** PR-LUI-b: "Chọn nhiều học viên" — bật thì mỗi dòng / thẻ có ô chọn (Quản lý / Quản trị). */
  chon?: ChonNhieu;
  /** Mã chương trình lớp (MH2) và mốc kiểm tra của chương trình (`progress`/`final`). */
  chuongTrinh?: string | null; moc?: string[] | null;
  /** OV-6b2: lớp liên tục (PET, KET…) — cột theo Checkpoint, không Target, không Lộ trình tiếp theo. */
  lienTuc?: boolean;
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
  const loc: Loc = locUrl === 'chua-dat' || locUrl === 'case' ? locUrl : 'tat-ca';
  const [mo, setMo] = useState<number | null>(null);
  const [ngan, setNgan] = useState<MoNgan | null>(null);
  const moTen = (id: number) => { setDaMo(true); setMo(mo === id ? null : id); };

  if (error) return <p className="m-0 text-xs text-rose-200">{error.message}</p>;
  if (loading || !data) return <Skeleton rows={4} />;
  const tatCa = dongTabHocVien(data, daKetThuc);
  const trungTen = idTrungTen(tatCa);   // K4-18
  /* Cả lớp cùng mới vào tuần này: ẩn nhãn "mới vào" (như `BangHoSoLop`). */
  const dangHoc = tatCa.filter((s) => s.status === 'active');
  const caLopMoi = dangHoc.length > 1 && dangHoc.every((s) => s.moiVao);
  if (!tatCa.length && !cu.length) return <Empty title={t('Lớp chưa có học viên')} />;
  const mon = (tatCa[0] ?? cu[0]).skills ?? [];
  /* OV-6b2: lớp liên tục — mỗi Checkpoint đã có một nhóm cột (khoá `checkpoint:n`), 4 Checkpoint gần nhất.
     shortcut: chỉ 4 Checkpoint gần nhất ở Tổng hợp (đủ ở Test › Điểm theo lớp), thêm cuộn / chọn khi chủ SP cần xem cả năm. */
  const cp = lienTuc ? [...new Set(tatCa.flatMap((s) => s.timeline.filter((t) => t.kind === 'checkpoint').map((t) => t.attemptNo)))].sort((a, b) => a - b).slice(-4) : [];
  const BAI = lienTuc ? cp.map((n) => ({ kind: khoaBai('checkpoint', n), nhan: nhanBai(khoaBai('checkpoint', n)) }))
    : (moc?.length ? moc : MOC_MAC_DINH).map((kind) => ({ kind, nhan: ATTEMPT_KIND_SHORT[kind as AttemptKind] ?? kind }));
  const luotCua = (s: DongThuong, kind: string) => s.timeline.find((x) => khoaBai(x.kind, x.attemptNo) === kind) ?? null;
  /** P13 KET-PET: cột môn của một mốc = các môn thực có của các lượt mốc đó (lượt đã ghi môn gộp cũ giữ L+S / R+W) — thứ tự: môn lớp trước. */
  const monCua = (kind: string): string[] => {
    const co = new Set(tatCa.flatMap((s) => Object.keys(luotCua(s, kind)?.ratios ?? {})));
    return co.size ? [...mon.filter((k) => co.has(k)), ...[...co].filter((k) => !mon.includes(k))] : mon;
  };
  /* MH7: Pre FOU không chia môn — thêm cột % tổng sau cột Tổng hợp của mỗi mốc. K2-12: nhóm Cuối khoá mọi lớp thường có "% tổng"; Checkpoint cũng có. */
  const coPhanTram = CHUONG_TRINH_KHONG_CHIA_MON.includes(chuongTrinh ?? '');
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
  const dem: Record<Loc, number> = { 'tat-ca': trongBang.length, 'chua-dat': trongBang.filter(chuaDat).length, case: trongBang.filter((s) => s.openCases > 0).length };
  /* GD-6 (mockup v21 ② K6, R2.6): em đã chuyển còn bổ trợ không nằm lẫn trong bảng — khối gập "Đã chuyển · đang bổ trợ · n em" dưới bảng. */
  const boTro = tatCa.filter((s) => s.dangBoTro);
  const tyLe = (o: ODiem | null | undefined) => (o && o.score !== null && o.total ? o.score / o.total : null);
  const soCua = (s: DongThuong, kind: string, k: string) => (k === '%' ? phanTram(s, kind, luotCua(s, kind)?.ratios?.[mon[0]] ?? null) : tyLe(luotCua(s, kind)?.ratios?.[k]));
  const giaTri = (s: DongThuong, cot: string): number | null => {
    const i = cot.lastIndexOf('-'), kind = cot.slice(0, i), k = cot.slice(i + 1);
    if (kind !== 'moi') return soCua(s, kind, k);
    for (const b of [...BAI].reverse()) { const v = soCua(s, b.kind, k); if (v !== null) return v; }
    return null;
  };
  const rows = xepDs(tatCa.filter((s) => !s.dangBoTro && (loc === 'tat-ca' || (loc === 'case' ? s.openCases > 0 : chuaDat(s)))), (s) => s.fullName, giaTri)
    .sort((a, b) => Number(a.archived) - Number(b.archived));   // lưu trữ vẫn cuối
  const nutXep = (cot: string, nhan: string, lop = 'justify-items-center') => <NutXep nhan={nhan} dang={xep.cot === cot} chieu={xep.chieu} onClick={() => xep.onXep(cot)} className={lop} />;
  const sapXep = (cot: string) => (xep.cot === cot ? (xep.chieu === 'tang' ? 'ascending' as const : 'descending' as const) : undefined);
  const khoiBoTro = boTro.length > 0 && (
    <details className="group/bt border-t" style={{ borderColor: 'var(--line)' }} open>
      <summary className="flex min-h-[44px] cursor-pointer list-none items-center gap-2 px-4 text-[14px] font-bold text-slate-100">
        <svg aria-hidden viewBox="0 0 16 16" width="14" height="14" className="shrink-0 -rotate-90 fill-none stroke-current text-dim transition-transform group-open/bt:rotate-0 motion-reduce:transition-none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3.5 6L8 10.5 12.5 6" /></svg>
        {t('Đã chuyển · đang bổ trợ')}
        <span className="inline-flex h-[22px] items-center rounded border px-1.5 text-xs font-bold tabular-nums" style={{ borderColor: 'var(--line-strong)' }}>{t('{n} HV', { n: boTro.length })}</span>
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
      {(['tat-ca', 'chua-dat', 'case'] as const).map((k) => (
        <ChipLoc key={k} chon={loc === k} so={dem[k]} onBam={() => { setLoc(k); setMo(null); }}>{k === 'tat-ca' ? t('Tất cả') : k === 'chua-dat' ? t('Chưa đạt') : t('Có Case')}</ChipLoc>
      ))}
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
    <MoRongThuong s={s} mon={mon} chot={chot} ct={chot.data?.ct ?? chuongTrinh} ds={ds} homNay={homNay}
      moc={BAI.map((b) => { const lu = luotCua(s, b.kind); return { kind: b.kind, nhan: b.nhan, tuan: Object.values(lu?.tuanMon ?? {}).find(Boolean) ?? null,
        o: lu?.ratios ?? {}, pt: phanTram(s, b.kind, lu?.ratios?.[mon[0]] ?? null), coPt: cotPhu(b.kind).includes('%') }; })}
      coTheBaoCase={quyen.coTheBaoCase} onThemCase={() => tt.moCase(s.id, s.fullName)} onMo={(n) => setNgan({ ...n, em: s.fullName })} />
  );
  const nganCase = ngan && (
    <NganCase caseId={ngan.caseId} paId={ngan.paId} viec={ngan.viec} hocVien={ngan.em} lop={maLop} onClose={() => { setNgan(null); tai(); }} onChanged={tai} />
  );
  const tenEm = (s: DongThuong) => <TenEm s={s} mo={mo === s.id} onMo={() => moTen(s.id)} ds={ds} trung={trungTen.has(s.id) ? s : null} />;
  /* HSL-THUONG (như FT `nhanPhu`): dòng dưới tên — TVV khác TVV chính của lớp · "mới vào W3 SEP" chữ mờ · thiếu thông tin · Ý thức · Kết thúc vì. */
  /* GD-6 (lời 25 ý 3): không TVV dưới tên — TVV ở phần mở rộng em. */
  const dongPhu = (s: DongThuong) => {
    if (!s.archived && (!s.moiVao || caLopMoi) && !s.missing.length && !s.canhBaoYThuc && !s.ketThucVi && !s.dangBoTro) return null;
    return (
      <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
        {s.archived && <Nhan tone="muted">{t('Lưu trữ')}</Nhan>}
        {s.moiVao && !caLopMoi && <span className="whitespace-nowrap text-[12px] text-faint">{t('mới vào')} {tuanLich(homNay, homNay)}</span>}
        <MissingBadge items={s.missing} gon /><CanhBaoYThuc cb={s.canhBaoYThuc} />
        {s.ketThucVi && !s.dangBoTro && <span className="text-xs text-faint">{dich(s.ketThucVi)}</span>}
      </span>
    );
  };
  const oTen = (s: DongThuong) => (
    <span className="inline-flex min-w-0 max-w-full items-center gap-1.5">
      {chon?.bat && <OChon chon={chon} id={s.id} ten={s.fullName} />}
      <span className="flex min-w-0 flex-col items-start">{tenEm(s)}{dongPhu(s)}</span>
    </span>
  );
  const menu = (s: DongThuong, lopNut?: string) => (
    /* GV-CU-BO-TRO: em đã chuyển (dòng "Đã chuyển · đang bổ trợ ›") không còn thao tác ở lớp cũ — chỉ lối vào hồ sơ HV. */
    <MenuDong lopNut={lopNut} muc={s.archived || s.dangBoTro ? [] : tt.mucCua({ id: s.id, ten: s.fullName, dangHoc: s.status === 'active', nhapDiem: nhapDiemCua(classId, true, s.timeline), status: s.status, xuLyYThuc: !!s.canhBaoYThuc, tvv: s.tvv ?? null })} />
  );
  const lopHang = (s: DongThuong) => `${s.status !== 'active' || s.dangBoTro ? 'row-muted' : ''} ${chon?.chon.has(s.id) ? 'bg-[color:var(--accent-soft)]' : ''}`;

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
        {thanh}{rongLoc}
        <div>
        {rows.map((s) => {
          /* Chân thẻ một dòng (mockup C): mỗi trường "nhãn giá trị", cùng thứ tự cột bảng. */
          const chan = [
            ...(lienTuc ? [] : [{ nhan: 'Target', noiDung: <b className="font-semibold text-slate-100"><OTarget c={s.cycle} /></b> },
              { nhan: t('Lộ trình'), noiDung: <OLoTrinh lt={s.loTrinhChot ?? null} homNay={homNay} gon /> }]),
            ...(cotPh ? [{ nhan: t('Phụ huynh'), noiDung: s.lienHe ? <OPhuHuynh l={s.lienHe} /> : <>—</> }] : []),
          ];
          return (
            <TheDong key={s.id} onClick={bamHang(() => moTen(s.id))} className={`grid cursor-pointer gap-2 !px-3.5 !py-3 ${mo === s.id ? 'dang-mo' : ''} ${lopHang(s)}`}
              dau={<span className="text-[14px]">{oTen(s)}</span>} hanhDong={menu(s, NUT_BA_CHAM)} dong={[]}>
              <div className={`grid items-center gap-y-1 rounded-lg px-2 py-1.5 text-center ${mo === s.id ? 'bg-[color:var(--surface)]' : 'bg-[color:var(--surface-2)]'}`} style={luoi}>
                <span />{cotMon.map((k) => <span key={k} className="text-xs font-semibold text-faint" title={tenMon(chuongTrinh, k)}>{nutXep(`moi-${k}`, tenMonNgan(chuongTrinh, k), NUT_XEP_THE)}</span>)}{coPt && <span className="text-xs font-semibold text-faint">{nutXep('moi-%', '%', NUT_XEP_THE)}</span>}
                {BAI.map((b) => {
                  const lu = luotCua(s, b.kind);
                  return (
                    <Fragment key={b.kind}>
                      <span className="whitespace-nowrap pr-1 text-left text-xs font-semibold text-dim">{b.nhan.replace(/ Test$/, '')}</span>
                      {cotMon.map((k) => <span key={k} className="text-sm"><ODiemThuong o={lu?.ratios?.[k] ?? null} gon /></span>)}
                      {coPt && <span>{cotPhu(b.kind).includes('%') ? <OPhanTram v={phanTram(s, b.kind, lu?.ratios?.[mon[0]] ?? null)} /> : null}</span>}
                    </Fragment>
                  );
                })}
              </div>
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
  const soCot = 1 + (lienTuc ? 0 : 1) + BAI.reduce((n, b) => n + monCua(b.kind).length + cotPhu(b.kind).length, 0) + (lienTuc ? 0 : 1) + (cotPh ? 1 : 0) + 1;
  /* Các ô sau cột tên — hàng HV đang học và hàng HV cũ (N359 ③) cùng một chỗ dựng. */
  const oSauTen = (s: DongThuong, nut: ReactNode) => <>
    {!lienTuc && <td className="td text-center tabular-nums whitespace-nowrap"><OTarget c={s.cycle} /></td>}
    {BAI.flatMap((b) => {
      const lu = luotCua(s, b.kind);
      const o = lu?.ratios?.[mon[0]] ?? null;
      return [
        ...monCua(b.kind).map((k, i) => (
          <td key={`${b.kind}-${k}`} className="td text-center tabular-nums" style={i === 0 ? VACH : undefined}>
            <ODiemThuong o={lu?.ratios?.[k] ?? null} />
          </td>
        )),
        ...(cotPhu(b.kind).includes('%') ? [(
          <td key={`${b.kind}-%`} className="td text-center"><OPhanTram v={phanTram(s, b.kind, o)} /></td>
        )] : []),
      ];
    })}
    {!lienTuc && <td className="td" style={VACH}><OLoTrinh lt={s.loTrinhChot ?? null} homNay={homNay} /></td>}
    {cotPh && <td className="td">{s.lienHe ? <OPhuHuynh l={s.lienHe} /> : '—'}</td>}
    <td className="td text-center">{nut}</td>
  </>;
  return (
    <section className="card overflow-clip">
    {thanh}
    {rongLoc || <div className="table-scroll bang-dinh xl:overflow-clip">
      <table className="w-full min-w-[1040px] table-fixed text-sm">
        <colgroup>
          <col className="w-[19%]" />{!lienTuc && <col className="w-[6%]" />}
          {BAI.flatMap((b) => [...monCua(b.kind), ...cotPhu(b.kind)].map((k) => <col key={`${b.kind}-${k}`} className={k === '%' ? 'w-16' : ''} />))}
          {!lienTuc && <col className="w-[13rem]" />}{cotPh && <col className="w-[10rem]" />}<col className="w-14" />
        </colgroup>
        <thead>
          <tr>
            <th className="th sticky-col align-bottom" rowSpan={2} aria-sort={sapXep('ten')}>{chon?.bat && <span className="mr-2 inline-flex align-middle"><OChonTatCa chon={chon} ids={rows.map((s) => s.id)} /></span>}{nutXep('ten', t('Học viên'), '-ml-1 justify-items-start text-left')}</th>
            {!lienTuc && <th className="th text-center align-bottom" rowSpan={2} title={t('Điểm Target của lộ trình HV đang học. KCK = không cam kết đầu ra. Lớp thường chỉ để theo dõi.')}>Target</th>}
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
                <th key={`${b.kind}-${k}`} className="th !pt-1 text-center" style={i === 0 ? VACH : undefined} aria-sort={sapXep(`${b.kind}-${k}`)} title={tenMon(chuongTrinh, k)}>{nutXep(`${b.kind}-${k}`, tenMonNgan(chuongTrinh, k))}</th>
              )),
              ...(cotPhu(b.kind).includes('%') ? [<th key={`${b.kind}-%`} className="th !pt-1 text-center" title={t('Điểm đạt / tổng điểm cả bài')} aria-sort={sapXep(`${b.kind}-%`)}>{nutXep(`${b.kind}-%`, '%')}</th>] : []),
            ])}
          </tr>
        </thead>
        <tbody>
          {rows.map((s) => (
            <Fragment key={s.id}>
            <tr onClick={bamHang(() => moTen(s.id))} className={`row-hover cursor-pointer ${mo === s.id ? 'dang-mo' : ''} ${lopHang(s)}`}>
              {/* 640–1023 px: bảng cuộn ngang TRONG vùng bảng, cột tên dính (mỗi lớp một bảng nên không bám cả trang). */}
              <td className="td sticky-col h-12 !overflow-visible">{oTen(s)}</td>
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

/** N180 375: chữ môn / % trong thẻ bấm để xếp — vùng chạm rộng hơn chữ (thẻ vẫn bấm được ở phần còn lại). */
const NUT_XEP_THE = "relative justify-items-center !px-0.5 !py-0 after:absolute after:-inset-x-1 after:-inset-y-3.5 after:content-['']";   // S8: vùng bấm 16 + 2×14 = 44 px (375)

/** Một mốc của em trong phần mở rộng (cũ → mới do nơi gọi xếp): nhãn · tuần · ô theo môn · % (nếu mốc có). */
type MocEm = { kind: string; nhan: string; tuan: string | null; o: Record<string, ODiem | null>; pt: number | null; coPt: boolean };
const KY_VONG_THUONG = 0.7;   // đạt từ 70 % (`outcome` máy chủ, rule book lớp thường) — chỉ để ghi "đạt từ 70 %"

/**
 * MỞ RỘNG MỘT EM · LỚP THƯỜNG (GD-6, mockup v21 ② K6, lời 25 ý 2 — CÙNG KHUNG FT `MoRongEm`, đơn vị là MÔN): trái "Điểm theo lượt" (mốc mới nhất đậm,
 * cột môn của chương trình · % · Kỳ vọng 70 %, TVV nhỏ) · phải thẻ Môn (mốc trước → mới nhất · Không Case / Có Case / Có Case · có PA; Case quá hạn tô màu — V22)
 * rồi tóm tắt môn đang chọn: Hồ sơ HV › · Xem chi tiết (panel Case) / + Case · Điểm (chuỗi mốc) · Case · PA (Bổ trợ miễn phí, buổi) · Việc tiếp
 * (cùng nút, cùng panel với dòng Case cũ — không mất thao tác). Thay khối "Case đang mở" 08/11. Case chỉ đọc khi mở em đầu tiên (`can-ho-tro`, như trước).
 */
function MoRongThuong({ s, moc, mon, chot, ct, ds, homNay, coTheBaoCase, onThemCase, onMo }: {
  s: DongThuong; moc: MocEm[]; mon: string[];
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
  const NUT = 'btn h-8 px-2.5 text-[13px] max-sm:h-11 max-sm:flex-1';
  const NH = 'text-xs font-medium text-faint';
  const caKn = kn ? caseMon(kn) : [];
  const c0 = caKn[0] ?? null;
  const nguoiPa = c0?.pas.find((p) => p.nguoi)?.nguoi ?? null;
  const coPa = caKn.slice(0, 2).some((c) => c.pas.length > 0);
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <section className={KHOI} style={{ borderColor: 'var(--line)' }} aria-label={t('Điểm theo lượt')}>
        <div className="flex items-center gap-3">
          <h4 className={MUC_H}>{t('Điểm theo lượt')}</h4>
          {/* GD-6 (lời 25 ý 3): TVV của em — chữ nhỏ mờ, chỉ ở đây. */}
          {s.tvv && <span className="ml-auto text-xs font-medium text-faint">TVV {s.tvv}</span>}
        </div>
        {coDiem.length || s.dauVao ? (
          <table className="w-full table-fixed text-sm">
            <thead><tr className="text-xs font-medium text-faint">
              <th className="w-[30%] pb-1.5 text-left font-medium">{t('Lượt')}</th>
              {mon.map((k) => <th key={k} className="pb-1.5 text-center font-medium"><abbr className="no-underline" title={tenMon(ct, k)}>{tenMonNgan(ct, k)}</abbr></th>)}
              {coPt && <th className="pb-1.5 text-center font-medium">%</th>}
              <th className="pb-1.5 text-center font-medium max-sm:hidden">{t('Kỳ vọng')}</th>
            </tr></thead>
            <tbody>
              {[...coDiem].reverse().map((m, i) => (
                <tr key={m.kind} className="border-t" style={{ borderColor: 'var(--line)' }}>
                  <td className="py-2 pr-2">
                    {/* QC-GAN: 375 cột Lượt hẹp — tên lượt xuống dòng, không dính ô điểm. */}
                    <span className={`block text-slate-100 sm:whitespace-nowrap ${i === 0 ? 'font-bold' : 'font-normal'}`}>{m.nhan}</span>
                    {m.tuan && <small className="block whitespace-nowrap text-xs font-medium text-faint">{tuanLich(m.tuan, homNay)}</small>}
                  </td>
                  {mon.map((k) => <td key={k} className="py-2 text-center"><ODiemThuong o={m.o[k] ?? null} gon={dienThoai} /></td>)}
                  {coPt && <td className="py-2 text-center">{m.coPt ? <OPhanTram v={m.pt} /> : <span className="text-faint">–</span>}</td>}
                  <td className="py-2 text-center text-[13px] tabular-nums text-dim max-sm:hidden">{Math.round(KY_VONG_THUONG * 100)} %</td>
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
                  <td className="py-2 text-center text-faint max-sm:hidden">–</td>
                </tr>
              )}
            </tbody>
          </table>
        ) : <p className="m-0 text-sm text-dim">{t('Chưa có điểm.')}</p>}
      </section>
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
                className={`grid gap-1 rounded-lg border px-2.5 py-2 text-left max-sm:justify-items-center max-sm:px-1 max-sm:py-1.5 ${kn === k ? 'bg-[color:var(--accent-soft)] shadow-[inset_0_0_0_1px_var(--accent)] [border-color:var(--accent)]' : 'bg-[color:var(--surface)] [border-color:var(--line)] hover:[border-color:var(--accent)]'}`}>
                <span className={`text-[13px] font-bold ${qua ? 'text-late' : 'text-slate-100'}`} title={k === 'chung' ? hangChung?.tenDu : tenMon(ct, k)}>{k === 'chung' ? hangChung?.nhan : tenMonNgan(ct, k)}{qua && <span className="sr-only"> · {t('quá hạn')}</span>}</span>
                {k !== 'chung' && <span className="text-[14px] font-bold tabular-nums">{truoc?.score != null && sau?.score != null && <span className="max-sm:hidden">{truoc.score} → </span>}<ODiemThuong o={sau} /></span>}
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
              style={{ '--cot': [kn !== 'chung' && 'minmax(0,1.2fr)', coPa ? 'minmax(0,1.3fr)' : 'minmax(0,2.3fr)', coPa && 'minmax(0,1fr)'].filter(Boolean).join(' ') } as CSSProperties}>
              {kn !== 'chung' && <div className="grid content-start gap-1">
                <span className={NH}>{t('Điểm')}</span>
                <div className="flex flex-wrap items-center gap-1">
                  {coDiem.filter((m) => m.o[kn]).map((m, i, a) => (
                    <Fragment key={m.kind}>
                      {i > 0 && <span aria-hidden className="text-[13px] text-faint">→</span>}
                      <span className={`grid min-w-[52px] justify-items-center gap-px rounded-lg border px-2 py-1 ${i === a.length - 1 ? 'bg-[color:var(--surface-2)] [border-color:var(--line-strong)]' : '[border-color:var(--line)]'}`}>
                        <span className="whitespace-nowrap text-xs font-medium text-faint">{m.nhan.replace(/ Test$/, '')}</span>
                        <b className="text-sm font-bold"><ODiemThuong o={m.o[kn]} /></b>
                      </span>
                    </Fragment>
                  ))}
                </div>
                <span className="text-[13px] text-dim">{t('đạt từ {x} %', { x: Math.round(KY_VONG_THUONG * 100) })}</span>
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
                        {(p.buoi || p.mocChu) && <span className="text-[13px] tabular-nums text-dim">
                          {[p.buoi && t('buổi {a} / {b}', { a: p.buoi.da, b: p.buoi.tong }), p.mocChu && dich(p.mocChu)].filter(Boolean).join(' · ')}</span>}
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
        className={choQl ? 'cursor-pointer border-0 bg-transparent p-0 text-left text-[13px] font-medium text-dim hover:text-slate-100 max-sm:min-h-[44px]' : 'btn h-8 whitespace-nowrap px-2.5 text-[13px] max-sm:h-11'}>
        {choQl ? t('Chờ Head duyệt') : tach.nut}<span className="sr-only"> – {tenMon(ct, c.topic ?? kn)}</span>
      </button>
      {!choQl && c.viecTiep?.han && c.viecTiep.loaiHan && <ChipHan loai={c.viecTiep.loaiHan} han={c.viecTiep.han} vien />}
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
      {mt.tyLe == null ? <span className="text-faint">–</span> : <ODiem kieu="gon" so={`${Math.round(mt.tyLe * 100)} %`} kq={mt.dat ? 'dat' : 'duoi'} />}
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

function OPhanTram({ v }: { v: number | null }) {
  return v === null ? <span className="text-faint">–</span> : <span className="text-sm font-medium tabular-nums text-slate-100">{Math.round(v * 100)}%</span>;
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

function ODiemThuong({ o, gon = false }: { o: ODiem | null; gon?: boolean }) {
  if (o && o.score !== null && o.total !== null) {
    const kq = o.outcome === 'pass' ? 'dat' : o.outcome === 'fail' ? 'duoi' : null;
    /* Chủ SP 04/11 (theo U03): "✓ / ✗ 14/20" — một mẫu ô điểm `ODiem` (dấu + màu, không chỉ màu). 375 (HSL-THUONG): bỏ "/tổng" — cột hẹp. */
    return gon ? <ODiem kieu="gon" so={String(o.score)} kq={kq} /> : <ODiem kieu="ti-le" so={String(o.score)} tong={o.total} kq={kq} />;
  }
  /* HSL-GON (chủ SP 05/11): chưa có điểm → "–" (không ghi tuần Test / "Chưa có điểm" trong ô) — lịch Test và bài chưa nhập chỉ ở màn Test / Công việc. */
  return <span className="text-faint">–</span>;   // audit P3-1: "–" = không có, ≥ 4.5:1
}
