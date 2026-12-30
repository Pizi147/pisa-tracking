import { Fragment, useContext, useEffect, useState, type ReactNode } from 'react';
import { NgaySinh } from '../classes/TenEm.tsx';
import { OHaiTang, OTrongPanel } from '../../ui/LuoiTrongPanel.tsx';
import { LOP_DA_LUU } from '../../ui/KhuonViec.tsx';
import { Link } from 'react-router-dom';
import { Empty, Level, Status } from '../../ui/ui.tsx';
import { Bang, DongTach, OBang } from '../../ui/Bang.tsx';
import { ODiem, OKhongHoc } from '../../ui/ODiem.tsx';
import { NutLuat } from '../../ui/NutLuat.tsx';
import { NhanKq } from '../../ui/Nhan.tsx';
import { ChipDuoiKck } from '../../ui/KetQuaDot.tsx';
import { ChipSos } from '../../ui/ChipSos.tsx';
import { DeadlinePill, apDiemVuaLuu, suaDuoc, useSaveScore, type Cell } from '../fasttrack/ScoreEntry.tsx';
import { ODiemMt, chuVangO, type HopProps, type KetThucHop } from '../fasttrack/HopNhapDiem.tsx';
import { useThaoTacO } from './thaoTacO.tsx';
import { usePhienCham, type OnHet } from './phienCham.ts';
import { fmtBand, skillLabel, skillShort, sosLabel } from '../../lib/format.ts';
import { ENTRY_SKILLS, chipSosMt0, nhanKetQuaLuoi, duongHoSoHocVien, conThieuFt, oTrongTuanFt, gopVangHang, type NguCanhDs, type DinhNghiaCot, soKyVong, soLieuSos, chuOChuaLuu, dotGvCham, duongDotTest, ngay, nhanLuot, overallTam, tuanLich, type AssessedSkill, type NguoiChon, type TrangThaiLuuO } from '@shared/domain/index.ts';
import { ChiOTrongContext, DongThi, LuotChinhContext, useGiuHang, useTenGvCot, type GvCot } from './DongThi.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { GOI_Y_COT_MT, NutGvCham, useGvChamCot } from './GvCham.tsx';
import { HopSEx } from '../test/keHoach/HopSEx.tsx';
import type { DongSEx } from '../test/keHoach/kieu.ts';
import { dich, t } from '@shared/i18n/index.ts';

/** N539 ㉔: Overall tạm của dòng còn thiếu kỹ năng (học không đủ bộ môn thì không có). */
const tamCua = (r: any) => (r.overall == null && !r.khongDuBoMon ? overallTam(r.bands) : null);

/** Dữ liệu lưới FT — chính là `cham.ft` (`classScoreSheet` ở máy chủ). */
export type FtSheet = {
  classId: number; classCode: string; branchName: string;
  period: { id: number; code: string; weekStart: string; weekEnd: string } | null;
  editableSkills: string[];
  /** Chủ SP 26/11: cờ quyền máy chủ cho ⋯ đầu hộp chấm (Dời lịch · Huỷ điểm). Nguồn không gửi (panel Chấm Speaking…) → mục ẩn, trừ phần theo quyền ô. */
  quyen?: { canPlan: boolean; laGvcn: boolean; diem: boolean; boKyNang?: boolean };
  /** LG-5c: "GV chấm S" đầu cột đã chọn ở máy chủ (người xem × lớp × đợt); chưa chọn = mặc định theo vai (GV Speaking "Tôi"). */
  gvChamCot?: NguoiChon | null;
  /** 40a-1: GV của từng cột L R W1 W2 (`null` = chưa có GV; thiếu khoá = các hàng khác người, hoặc Speaking chấm chéo). */
  gvCot?: GvCot;
  rows: {
    attemptId: number; studentId: number; studentName: string; dob?: string | null; studentCode: string;
    /** OV-15b: phân biệt em trùng tên (lưới dán điểm đã bỏ — R1-BO-DAN-EXCEL). */
    studentEmail?: string | null;
    attemptNo: number; status: string;
    /** R11: đợt đã đủ điểm và qua Chủ nhật của tuần bắt buộc muộn nhất — chỉ Quản lý sửa được điểm nữa. */
    hoanTat?: boolean; chuNhatCuoi?: string | null;
    /** PR-DL: chỉ `bangTheoLuot` gửi — MT lịch sử của em này (chip "lịch sử" cạnh tên). */
    lichSu?: boolean;
    /** MT-CU-CHUYEN-LOP (chủ SP 02/12): MT em thi ở lớp FT cũ — mã lớp đó (chỉ xem; việc / quyền theo lớp lúc thi). */
    lopCu?: string;
    /** 40a-1 (N475): lớp HV đang học khi đã rời lớp của bài. */
    lopNay?: string;
    cells: Cell[]; result: any;
    /** PR-MT0: hàng MT0 — chip `W 4.0 SOS` thay cho mức SOS (không kỳ vọng). */
    mt0Sos?: { skill: AssessedSkill; band: number }[];
    /** OV-1d: em đã Kết thúc học / Lưu trữ ("Đã kết thúc học" / "Lưu trữ") — hàng mờ, ô không là việc; Lưu trữ ô chỉ đọc (máy chủ khoá). Em Tạm dừng: không cờ. */
    ngungHoc?: string | null;
    /** GD-2 (V6 K3): dòng phụ dưới tên — "GV chấm: Phạm Quốc Huy", "nay ở BC FT 63" (N475) ở panel Chấm Speaking. */
    phu?: string | null;
  }[];
};

const RAW_SKILLS = ENTRY_SKILLS.filter((s) => s === 'listening' || s === 'reading');
const W_SKILLS = ['writing1', 'writing2'] as const;

/** `?kn=writing` (kỹ năng đánh giá) khớp cả hai cột W1, W2 — Lịch Test / Việc cần làm gom Writing thành một môn. */
export const khopKn = (skill: string, kn: string | null | undefined) =>
  !!kn && (skill === kn || (kn === 'writing' && skill.startsWith('writing')));

/**
 * UI-LICH-TUAN: lượt S Expert của tuần (Lịch tuần) — chủ SP 22/10 (10 mục 6): MT thường là chính, S Ex là DÒNG PHỤ của em trong tuần
 * (khác S MT, không vào Overall / SOS — XM-1). Em chỉ có S Ex trong tuần (không MT) → hàng riêng cuối lưới.
 */
export type SExTuan = readonly (DongSEx & { studentId: number; ten: string })[];

/** HÀNG MỜ cuối bảng (PR-DL): em chưa có lịch lượt đang xem — không có ô nhập, chỉ một câu `chu` trải hết các cột điểm. */
export type HangMo = { studentId: number; ten: string; dob?: string | null; chu: ReactNode };

/** Ô CÒN PHẢI NHẬP của người đang xem — dùng để cuộn tới em đầu tiên chưa có điểm (Q12). */
export const oTrongFt = (c: Cell) => c.required && c.canEdit && c.band === null && !c.noShow
  && c.progress !== 'cancelled' && c.progress !== 'absent';

/**
 * Ô THI TUẦN KHÁC tuần đang xem mà chưa có điểm (Lịch Test, PR-UX1 Q10): chưa phải việc của tuần này — hiện chữ mờ
 * `W4 SEP`, không có ô nhập, không `data-trong` (con trỏ không nhảy vào). Ô đã huỷ phần thi không tính (OV-11a CA3-3: luôn "Đã huỷ").
 */
export const khacTuanFt = (c: Cell, tuanDangXem: string | null | undefined) =>
  !!tuanDangXem && !!c.weekStart && c.weekStart !== tuanDangXem && c.band === null && !c.noShow && c.progress !== 'cancelled';
/** SUA-UI #19 (chủ SP 25/11): ô ĐÃ CÓ ĐIỂM của kỹ năng thi tuần KHÁC tuần đang xem → dòng nhỏ nghiêng ghi tuần đã thi (căn giữa ô). */
const daChamKhacTuan = (c: Cell, tuanDangXem: string | null | undefined) =>
  !!tuanDangXem && !!c.weekStart && c.weekStart !== tuanDangXem && c.band !== null && !c.noShow;
const DongTuanDaCham = ({ c }: { c: Cell }) => (
  <div className="mt-px whitespace-nowrap text-center text-xs italic leading-4 tabular-nums text-faint" data-phu-odiem=""
    title={t('Làm bài {tuan}', { tuan: tuanLich(c.weekStart!) })}>{tuanLich(c.weekStart!)}</div>
);

/** OV-1d: ô thi tuần khác mà vẫn là nút — bài đã dời vì vắng, người xem gỡ được (lưới tuần gốc: "Vắng → W3 OCT"). */
export const nutTuanGoc = (c: Cell) => !!c.daChot?.doiSang && suaDuoc(c);

/**
 * OV-11a (TE-12): hàng chỉ còn ô "Đã huỷ" ở tuần đang xem, không ô nào khác để nhập / Bỏ vắng — không có việc gì, ẩn khỏi lưới theo tuần.
 */
export const chiConHuy = (r: FtSheet['rows'][number], tuanDangXem: string | null) => !!tuanDangXem
  && r.cells.some((c) => c.required && c.progress === 'cancelled' && !c.huyQuaHan && c.weekStart === tuanDangXem)
  && !r.cells.some((c) => c.required && (c.progress !== 'cancelled' || c.huyQuaHan) && (!khacTuanFt(c, tuanDangXem) || nutTuanGoc(c)));

/** Tên đợt trên tiêu đề trang: MT{n}; một tuần có em ở MT khác nhau thì liệt kê. */
export const tenDotFt = (data: FtSheet | null | undefined) =>
  [...new Set((data?.rows ?? []).map((r) => r.attemptNo))].sort((a, b) => a - b).map((n) => `MT${n}`).join(', ');

/*
 * BANG-1: cột theo KIỂU của `Bang` (04 mục 6) — căn + rộng px do kiểu quyết, tiêu đề và ô cùng `data-kieu` nên không lệch.
 * Ô điểm 96 px (ô "Vắng → W3 SEP" hai dòng vừa); W tổng = cột máy tính (`tinh`, nền xám); Kỳ vọng · Overall = dải nổi bật.
 */
const W_HINT = t('Band Writing = (Task 1 + Task 2 × 2) / 3, khi đủ hai task.');

/**
 * LƯỚI CHẤM LỚP FAST TRACK — phần bảng của màn nhập điểm cả lớp trong một tuần (dời nguyên từ `ScoreSheetPage`).
 * Nơi gọi (`LuoiChamLop` — Lịch Test tuần, panel việc, Điểm theo lớp) tải dữ liệu; ở đây chỉ còn bảng.
 *
 * OV-4b: mọi ô điểm là nút → hộp nhập điểm (`HopNhapDiem`) neo ngay ô; một hộp một lúc. R1-LUU-TIEP: "Lưu · bài tiếp ›" (Enter) mở bài
 * CÒN THIẾU kế (`baiKeTiep` trên ảnh chụp thứ tự hàng — `usePhienCham`, N145): kỹ năng kế của cùng em → em kế (không vòng); hết →
 * "Đã xong phần của bạn" + nút `onHet` của nơi gọi. `kn` tô cột kỹ năng đang được mở từ Lịch Test; `hv` tô dòng của một học viên.
 *
 * Lịch Test (PR-UX1 Q10): `gon` bỏ cột Trạng thái và Hạn (hàng lớp đã nói), bỏ cột MT khi cả lưới cùng một lượt;
 * `tuanDangXem` làm mờ ô thi tuần khác (`khacTuanFt`).
 */
/** "Còn chờ: A (L R) · B (W S)": mỗi người một khối không ngắt — xuống dòng chỉ giữa hai người (dấu "·" đi theo người sau), không giữa "(W S)". */
export const ChuConCho = ({ ds }: { ds: string }) => (
  <>{t('Còn chờ: {ds}', { ds }).split(' · ').map((x, i, a) => <Fragment key={i}><span className="whitespace-nowrap">{i > 0 && '· '}{x}</span>{i < a.length - 1 && ' '}</Fragment>)}</>
);

/** Dòng công cụ lưới FT: trái "Còn chờ", phải (nguyên khối, hết chỗ thì cả khối xuống dưới) chú giải + ô "GV chấm S". */
const ThanhGv = ({ conCho, phai, className }: { conCho: string; phai: ReactNode; className: string }) => (
  <div className={`thanh-gv flex flex-wrap items-center gap-x-4 gap-y-1 px-3 ${className}`}>
    {conCho && <span className="min-w-0 text-[13px] leading-snug text-dim"><ChuConCho ds={conCho} /></span>}
    {phai && <span className="ml-auto inline-flex flex-wrap items-center justify-end gap-x-4 gap-y-1">{phai}</span>}
  </div>
);

export function LuoiFT({ data, onReload, kn = null, hv = null, gon = false, tuanDangXem = null, hangMo = [], chiCot = null, anKetQua = false, sEx, the = false, onHet, gvCham, hienTuan = false, conCho = '', conNgoai = 0 }: {
  data: FtSheet; onReload: () => void; kn?: string | null; hv?: number | null;
  /** S-CHEO-CN: lưới nhiều tuần (panel Chấm Speaking) — tuần thi dưới tên em cả khi không vắng (`DongVang`). */
  hienTuan?: boolean;
  /** Lịch Test: "GV (môn) · … · chấm chéo S" — cùng dòng với "GV chấm S". */
  conCho?: string;
  gon?: boolean; tuanDangXem?: string | null;
  /** PR-DL: em chưa có lịch lượt này — hàng mờ cuối bảng. */
  hangMo?: HangMo[];
  /** OV-15b (mục 1): mở từ việc — chỉ cột kỹ năng của việc + Kết quả (`writing` = W1 + W2); null = đủ cột. */
  chiCot?: readonly string[] | null;
  /** 6c (#641 XM-2): Nhập hộ trong panel GV chấm quá hạn — chỉ Học viên + cột kỹ năng của dòng (mockup khu ③), không cột Kết quả. */
  anKetQua?: boolean;
  /** UI-LICH-TUAN (10 mục 6): lượt S Ex của tuần ở lớp này (Lịch tuần) → dòng phụ dưới hàng của em. */
  sEx?: SExTuan;
  /** UI-LICH-TUAN (mockup 375 khu a): điện thoại ở Lịch tuần — mỗi em một thẻ, 5 ô L R W1 W2 S (cùng ô / hộp / lưu với bảng). */
  the?: boolean;
  /** R1-LUU-TIEP: hết bài của người xem ở lớp này → "Lớp tiếp: {mã} ›" / "Việc tiếp ›" (nơi gọi chọn); không có → "Đóng". */
  onHet?: OnHet;
  /** GD-2 (V6 K3): GV chấm do nơi gọi giữ (ô "GV chấm" ở đầu ngăn lớp của panel Chấm Speaking) — lưới không vẽ nút "GV chấm S" của mình. */
  gvCham?: NguoiChon | null;
  /** K5-06: lưới đang lọc vài em (khối Quá hạn chấm) — số bài còn thiếu của người xem ở các em bị lọc ra: > 0 thì hộp không báo "Đã xong phần của bạn". */
  conNgoai?: number;
}) {
  /* Hộp đang mở: lượt × kỹ năng. */
  const [mo, setMo] = useState<{ aid: number; s: string } | null>(null);
  const phien = usePhienCham();
  const [hetHv, setHetHv] = useState(false);
  const thaoO = useThaoTacO(data, onReload);
  const hien = (s: string) => !chiCot || chiCot.some((k) => khopKn(s, k));
  /* AUDIT-UI B8 (T4, HSL6): không cột MT — chip "MTn ›" cạnh tên em đã ghi lượt (và là link). */
  const cot = {
    trangThai: !gon,
    han: !gon,
    /* PR-MT0: lưới chỉ MT0 (`kind=mt0`) — không kỳ vọng. */
    kyVong: !chiCot && !(data.rows.length > 0 && data.rows.every((r) => r.mt0Sos)),
    /* NHẸ HƠN (PTA rà #1998): cột W (máy tính) ẩn khi cả lưới chưa em nào có W — không còn cột nền tô trống. */
    w: !chiCot && data.rows.some((r) => r.result.verdicts?.some((x: { skill: string; band?: number | null }) => x.skill === 'writing' && x.band != null)),
    ovr: !chiCot,
    kq: !anKetQua,
    chiKq: !!chiCot,
    tuan: hienTuan,
  };
  const rawCot = RAW_SKILLS.filter(hien), wCot = W_SKILLS.filter(hien);
  /* P8 (mockup k6): chú giải ở hàng công cụ + cột Overall đủ chỗ cho "Không đủ bộ môn" chỉ khi lưới có ô "Không học". */
  const coKhongHoc = data.rows.some((r) => r.cells.some((c) => c.khongHoc));
  /* UI-LICH-TUAN (mockup khu a) · chủ SP 25/11 (panel việc: "màu phân biệt 2 khu vực kì quặc"): ở Lịch tuần (có `sEx`) và trong panel việc Kỳ vọng / Overall là cột thường (không dải nổi bật), tên em chữ đậm (link, không ký hiệu mũi tên). */
  const lich = sEx !== undefined;
  /* Cột theo đúng những cột đang hiện (BANG-1: định nghĩa cột của `Bang`). */
  const goiYO = (s: string) => (s === 'listening' || s === 'reading'
    ? t('{skillLabel} — bấm ô để nhập số câu đúng (0–40), hệ thống tự quy ra band.', { skillLabel: skillLabel(s) })
    : t('{skillLabel} — bấm ô để chấm bốn tiêu chí, ra band.', { skillLabel: skillLabel(s) }));
  /* V6 K2 / K3 (mockup ①): lưới chỉ vài cột → tên kỹ năng đầy đủ ("Speaking"); W1 / W2 giữ tên ngắn. GD-3 → NHẸ HƠN (v23 C1, panel 75 %): trong panel việc cột ô 88, Kết quả 168,
     cột tên lấy phần còn lại (index.css `.luoi-trong-panel`). */
  const trongPanel = useContext(OTrongPanel);
  const chiTrong = useContext(ChiOTrongContext);
  const giuHang = useGiuHang(chiTrong ? tuanDangXem ?? '' : null);
  const tenGvCot = useTenGvCot(data.gvCot);
  /* Đợt 12 mục 7: lưới ĐỦ cột trong panel — HV 144 · ô gõ điểm 54 · W 42 · Kỳ vọng / Overall 64 · Kết quả 92 = 676, vừa khung 720 (index.css `.luoi-du`). */
  const du = trongPanel && !chiCot;
  /* CV-4 (mockup v30 d1, chủ SP 01/12 "ô kỹ năng viết tắt đồng bộ"): trong panel việc đầu cột viết tắt L · R · W1 · S (tên đủ ở `goiY`). */
  /* Ảnh chủ SP 06/12 ①: ô L / R ngoài panel là MỘT dòng "✓ 5.0 · 17/40" (≈ 112 px cả viền) — cột 96 làm ✓ đè viền trái, "/40" tràn phải → cột L / R 132. */
  const rongKn = (s: string) => (du ? 54 : trongPanel ? 80 : (RAW_SKILLS as readonly string[]).includes(s) ? 132 : chiCot ? 80 : 96);
  const oKn = (s: string): DinhNghiaCot => ({ key: s, nhan: chiCot && !trongPanel && !s.startsWith('writing') ? skillLabel(s) : skillShort(s), kieu: 'diem', rong: rongKn(s), sang: khopKn(s, kn), goiY: goiYO(s) });
  const cotDs: DinhNghiaCot[] = [
    /* B8 (chủ SP 08/11 "trải ra hẳn như mockup"): cột tên gốc 230 px (≈ 280 px sau khi chia phần dư theo tỉ lệ ở 1440), phần dư chia đều cho các cột điểm (`deu` của Bang) tới mép phải. */
    { key: 'hv', nhan: trongPanel ? t('HV') : t('Học viên'), kieu: 'ten', rong: chiCot ? 140 : du ? 144 : 230,   /* V6 K8c: lưới vài cột vừa 375 (phần dư 1440 vẫn chia theo `deu`) */ goiY: t('Cột cố định khi cuộn ngang.') },
    ...(cot.trangThai ? [{ key: 'tt', nhan: t('Trạng thái'), kieu: 'chip', rong: 146, goiY: t('Lượt đã chấm xong, đang chờ, hay đã huỷ.') } as const] : []),
    ...(cot.han ? [{ key: 'han', nhan: t('Hạn chấm'), kieu: 'tuan', rong: 128, goiY: t('Hạn riêng từng môn: hết T4 tuần sau tuần Test. Head đặt được hạn riêng.') } as const] : []),
    ...rawCot.map(oKn), ...wCot.map(oKn),
    ...(cot.w ? [{ key: 'w', nhan: 'W', kieu: 'diem', rong: du ? 42 : 64, tinh: true, sang: khopKn('writing', kn), goiY: W_HINT } as const] : []),
    ...(hien('speaking') ? [oKn('speaking')] : []),
    ...(cot.kyVong ? [{ key: 'kv', nhan: t('Kỳ vọng'), kieu: lich || trongPanel ? 'diem' : 'noi-bat', rong: du ? 64 : lich ? 88 /* "Expected" (EN) 62 px + đệm 24 — DON-NHO-3 */ : trongPanel ? 80 : undefined, goiY: t('Mức mong đợi của chính lượt này, tính theo Target tại thời điểm đó.') } as const] : []),
    ...(cot.ovr ? [{ key: 'ovr', nhan: 'Overall', kieu: lich || trongPanel ? 'diem' : 'noi-bat', rong: du ? 64 : coKhongHoc ? 156 : trongPanel ? 80 : 84, goiY: t('Band tổng, chỉ có khi đã đủ điểm mọi kỹ năng bắt buộc.') } as const] : []),
    ...(cot.kq ? [{ key: 'kq', nhan: t('Kết quả'), kieu: 'chip', rong: du ? 92 : trongPanel ? 120 : chiCot ? 84 : 140, goiY: t('Số kỹ năng dưới kỳ vọng của lượt này — đó chính là mức SOS.') } as const] : []),
  ];
  const cc = Object.fromEntries(cotDs.map((c) => [c.key, c])) as Record<string, DinhNghiaCot>;
  /* K4-24: GV chấm chọn MỘT lần ở đầu cột S (nhớ theo lớp × tuần); chỉ người sửa được S, chỉ khi có tuần. */
  const suaS = data.editableSkills.includes('speaking');
  /* VIEC-NHO-2: Điểm theo lớp xem theo MT (không tuần) nhớ theo lớp × MT; MT cũ cũng có nút, không bắt buộc chọn. */
  const dot = dotGvCham(data.period?.id, data.rows.map((r) => r.attemptNo));
  const [gvCotRieng, setGvCot] = useGvChamCot(data.classId, gvCham === undefined ? dot : null, data.gvChamCot);
  const gvCot = gvCham === undefined ? gvCotRieng : gvCham;
  const nutGv = suaS && !!dot && gvCham === undefined;
  /* PANEL-GON (v24 P2): trong panel việc — em còn ô trống của người xem lên trên, "Đã có điểm · n em" là dòng gập trong CÙNG lưới (mở sẵn).
     Nhóm chốt lúc mở lưới: nhập xong một em không làm em đó nhảy chỗ. */
  const conOTrong = (r: (typeof data.rows)[number]) => !r.ngungHoc
    && r.cells.some((c) => data.editableSkills.includes(c.skill) && hien(c.skill) && conThieuFt(c) && !khacTuanFt(c, tuanDangXem));
  const [xongLucMo] = useState(() => new Set(data.rows.filter((r) => !conOTrong(r)).map((r) => r.attemptId)));
  const [moXong, setMoXong] = useState(true);

  if (data.rows.length === 0 && hangMo.length === 0 && !sEx?.length) {
    return (
      <Empty title={t('Không có lượt Mock nào của lớp này trong tuần đã chọn')}
        hint={t('Đổi tuần ở trên, hoặc quay lại Test để chọn lớp khác.')} />
    );
  }
  /* SUA-UI #19 (chủ SP 25/11): Lịch Test tuần chỉ hiện em có ÍT NHẤT MỘT kỹ năng thi đúng tuần đang xem — em thi cả bộ ở tuần khác không hiện. */
  const rows = data.rows.filter((r) => !chiConHuy(r, tuanDangXem))
    .filter((r) => !lich || !tuanDangXem || r.cells.some((c) => c.required && (c.weekStart === tuanDangXem || nutTuanGoc(c))))
    /* Lịch Test › "Còn trống" (chủ SP 26/11): chỉ em có ô chưa điểm của đúng tuần đang xem. */
    .filter((r) => !chiTrong || giuHang(r.attemptId, !r.ngungHoc && r.cells.some((c) => oTrongTuanFt(c, tuanDangXem))));
  /* UI-LICH-TUAN (#31, như Kế hoạch Test #534): lớp dài ở Lịch tuần hiện 10 em đầu + "Hiện tất cả n"; mở từ việc / em (kn, hv) thì hiện hết. */
  const gonHv = lich && !hetHv && hv === null && !kn && rows.length > 12;
  const rowsHien = gonHv ? rows.slice(0, 10) : rows;
  const dongHetHv = gonHv && (
    <span className="text-[13px] text-slate-400">
      {t('+ {n} HV', { n: rows.length - rowsHien.length })} ·{' '}
      <button type="button" className="link appearance-none border-0 bg-transparent p-0 max-sm:min-h-[44px]" onClick={() => setHetHv(true)}>
        {t('Hiện tất cả {n}', { n: rows.length })}
      </button>
    </span>
  );
  /* Em chỉ có S Ex trong tuần (không lượt MT trong lưới) — dòng S Ex riêng cuối lưới. */
  const chiSEx = (sEx ?? []).filter((x) => !rows.some((r) => r.studentId === x.studentId));
  /* Hộp ở lưới tuần: tuần đang xem (Lịch Test) hoặc tuần của lưới (Nhập điểm) — ô dời vì vắng chỉ là ô Vắng ở tuần gốc (OV-11a). */
  const tuanXem = tuanDangXem ?? data.period?.weekStart ?? null;

  /* R1-LUU-TIEP: ô còn thiếu của người xem trên dữ liệu MỚI NHẤT (hàng rời lưới / em Kết thúc học / thi tuần khác → không). */
  const dsAid = () => rows.map((r) => r.attemptId);
  const kyNangToi = ENTRY_SKILLS.filter((k) => data.editableSkills.includes(k) && hien(k));
  const conThieu = (v: { khoa: number; kyNang: string }) => {
    const r = rows.find((x) => x.attemptId === v.khoa);
    const c = r && !r.ngungHoc ? r.cells.find((x) => x.skill === v.kyNang) : undefined;
    return !!c && conThieuFt(c) && !khacTuanFt(c, tuanDangXem);
  };
  const moO = (aid: number, s: string | null) => {
    if (s) { phien.mo(dsAid); setMo({ aid, s }); } else { phien.dong(); setMo(null); }
  };
  const tiep = (aid: number, s: string, daLuu: boolean, vang = false) => {
    /* G1-06: "-" ở một task Writing = vắng cả buổi — task kia cùng em coi như đã xong trong phiên (dữ liệu lưới chưa kịp tải lại). */
    const cungBuoi = vang && (s === 'writing1' || s === 'writing2') ? [{ khoa: aid, kyNang: s === 'writing1' ? 'writing2' : 'writing1' }] : [];
    const k = phien.tiep({ khoa: aid, kyNang: s }, daLuu, conThieu, kyNangToi, dsAid, cungBuoi);
    if (!k) return;
    if (rows.findIndex((r) => r.attemptId === k.khoa) >= 10) setHetHv(true);
    setMo({ aid: k.khoa, s: k.kyNang });
  };
  /* Tên em → hồ sơ MT mang danh sách lượt của lưới (R1-LUU-TIEP: "Lưu · em tiếp ›" ở trang một em; em Kết thúc học không là việc → bỏ). */
  const dsLuot: NguCanhDs = { loai: 'luot', ids: rows.filter((r) => !r.ngungHoc).map((r) => r.attemptId), nhan: data.classCode };
  /* Chân hộp đang mở: "Tiếp: Reading · Minh Anh" hoặc trạng thái hết. */
  const keMo = mo && !phien.het ? phien.ke({ khoa: mo.aid, kyNang: mo.s }, conThieu, kyNangToi, dsAid) : null;
  const tenKe = keMo && rows.find((r) => r.attemptId === keMo.khoa)?.studentName;
  const rowMo = mo ? rows.find((r) => r.attemptId === mo.aid) : undefined;
  const cellMo = mo ? rowMo?.cells.find((c) => c.skill === mo.s) : undefined;
  const hop: PhienO = {
    nhanTiep: keMo && tenKe ? (keMo.kyNang !== mo?.s ? `${skillLabel(keMo.kyNang)} · ${tenKe}` : tenKe) : null,
    ketThuc: phien.het ? { phamVi: `${data.classCode} · ${tuanXem ? tuanLich(tuanXem) : tenDotFt(data)}`, daLuu: phien.soDaLuu(), conNgoai, nut: onHet?.() ?? null } : null,
    thaoTac: rowMo && cellMo ? thaoO.cua(rowMo, cellMo) : undefined,
  };


  if (the) {
    return (
      <div>
        {(conCho || coKhongHoc || nutGv) && (
          <ThanhGv conCho={conCho} className="py-1 max-sm:pt-4" phai={(coKhongHoc || nutGv) && (<>
            {coKhongHoc && <ChuGiaiKhongHoc />}
            {nutGv && <NutGvCham nhan={t('GV chấm S')} value={gvCot} onChange={setGvCot} goiY={data.period ? undefined : GOI_Y_COT_MT} />}
          </>)} />
        )}
        {rowsHien.map((r) => (
          <TheHv key={r.attemptId} row={r} lop={data.classCode} active={hv !== null && r.studentId === hv} tuanDangXem={tuanDangXem} tuanXem={tuanXem}
            onReload={onReload} gvMacDinh={gvCot} moS={mo?.aid === r.attemptId ? mo.s : null} hop={mo?.aid === r.attemptId ? hop : null} dsLuot={dsLuot}
            onMo={(s2) => moO(r.attemptId, s2)} onTiep={(s2, d, v) => tiep(r.attemptId, s2, d, v)}
            sEx={sEx?.filter((x) => x.studentId === r.studentId)} />
        ))}
        {chiSEx.map((d) => (
          <article key={`sex-${d.id}`} className="flex flex-wrap items-center gap-2 border-b border-[color:var(--line)] px-3.5 py-3">
            <Link className="ten-ho-so" to={`/hoc-vien/${d.studentId}`}>{d.ten}</Link><ChipSEx d={d} ten={d.ten} studentId={d.studentId} />
          </article>
        ))}
        {dongHetHv && <div className="px-3.5 py-2">{dongHetHv}</div>}
        {thaoO.hopTt}
      </div>
    );
  }

  const dsThieu = rowsHien.filter((r) => !xongLucMo.has(r.attemptId));
  const dsXong = rowsHien.filter((r) => xongLucMo.has(r.attemptId));
  const TACH = { attemptId: -1 } as (typeof rowsHien)[number];
  const hangLuoi = trongPanel && dsThieu.length > 0 && dsXong.length > 0 ? [...dsThieu, TACH, ...(moXong ? dsXong : [])] : rowsHien;
  return (
    <>
    {/* FIX-DTL (chủ sản phẩm 07/10): GV chấm S ở hàng trên bảng (công cụ ngoài khung — BANG-1). */}
    {/* CV-LOI (CV-09): mở từ việc không có S (`chiCot`) → không hiện nút GV chấm S. */}
    {(conCho || coKhongHoc || (nutGv && hien('speaking'))) && (
      <ThanhGv conCho={conCho} className="py-2" phai={(coKhongHoc || (nutGv && hien('speaking'))) && (<>
        {coKhongHoc && <ChuGiaiKhongHoc />}
        {nutGv && hien('speaking') && <NutGvCham oChon nhan={t('GV chấm S')} value={gvCot} onChange={setGvCot} goiY={data.period ? undefined : GOI_Y_COT_MT} />}
      </>)} />
    )}
    {/* gon (Điểm theo lớp / Lịch Test) vừa khung → đầu cột dính; đủ cột (Nhập điểm) rộng hơn khung → cuộn ngang trong khung. */}
    <div className={du ? 'luoi-du' : undefined}>
    <Bang ten={t('Lưới điểm {dot}', { dot: tenDotFt(data) || 'MT' })} cot={cotDs} hang={hangLuoi} khoa={(r) => r.attemptId} day deu the375={false} khung={false} dinh={gon ? '1440' : false} phuDau={tenGvCot}
      hangRieng={(r) => (r === TACH ? <DongTach soCot={cotDs.length} nhan={t('Đã có điểm · {n} HV', { n: dsXong.length })} mo={moXong} onDoi={() => setMoXong((x) => !x)} /> : (
        <SheetRow
          row={r}
          lop={data.classCode}
          active={hv !== null && r.studentId === hv}
          cot={cot} cc={cc} hien={hien} tuanDangXem={tuanDangXem} tuanXem={tuanXem}
          onReload={onReload}
          gvMacDinh={gvCot}
          sEx={sEx?.filter((x) => x.studentId === r.studentId)} cotDs={cotDs} lich={lich}
          moS={mo?.aid === r.attemptId ? mo.s : null} hop={mo?.aid === r.attemptId ? hop : null} dsLuot={dsLuot}
          onMo={(s) => moO(r.attemptId, s)}
          onTiep={(s, d, v) => tiep(r.attemptId, s, d, v)}
        />
      ))}
      cuoi={<>{dongHetHv && <tr><td className="td py-2" colSpan={cotDs.length}>{dongHetHv}</td></tr>}{chiSEx.map((d) => <DongSExHv key={`sex-${d.id}`} d={d} ten={d.ten} studentId={d.studentId} cotDs={cotDs} cc={cc} rieng />)}{hangMo.map((h) => (
        <tr key={`mo-${h.studentId}`} data-hv={h.studentId}>
          <OBang c={cc.hv} className="text-slate-500"><Link className="text-slate-500 di-trang" title={h.ten} to={`/hoc-vien/${h.studentId}`}>{h.ten}</Link><NgaySinh dob={h.dob} /></OBang>
          <td className="td text-xs text-slate-400" colSpan={cotDs.length - 1}>{h.chu}</td>
        </tr>
      ))}</>} />
    </div>
    {thaoO.hopTt}
    </>
  );
}

/**
 * HẠN NHẬP ĐIỂM GỌN TRONG MỘT Ô, cho một dòng của bảng điểm cả lớp.
 *
 * Chọn môn đang nợ có hạn SỚM NHẤT — đó là việc phải làm trước. Khi đợt tách tuần thì các
 * môn có hạn khác nhau, nên phải gọi tên môn ra; nếu không, người đọc sẽ tưởng một ngày duy
 * nhất đó áp cho cả năm ô điểm bên cạnh.
 *
 * Tối đa MỘT dòng phụ (G-3): dấu "-" (mốc chốt Chủ nhật, §17.1) được ưu tiên vì đó là mốc người chấm có thể lỡ; các
 * môn khác cùng mang dấu gom vào một dòng, câu đầy đủ của từng môn nằm ở tooltip.
 */
/** OV-15a: mức SOS của lượt = chip SOS chung; hộp "Vì sao" có kỳ vọng + điểm từng kỹ năng, mở hồ sơ MT. Mức 0 giữ nhãn Đạt. */
function SosLuot({ row, tam }: { row: FtSheet['rows'][number]; tam?: boolean }) {
  const muc = row.result.sosLevel as number;
  /* BANG-1 (mockup 6 khung 3): đạt = chữ "✓ Đạt" màu vượt, không chip nền (04 mục 5.2). */
  if (muc <= 0) return <span className="font-semibold text-kq-bang" title={sosLabel(muc)}>✓ {t('Đạt')}</span>;
  const dot = `MT${row.attemptNo}`;
  const { kyNang, soLieu } = soLieuSos(row.result, dot);
  return <ChipSos muc={muc} tam={tam} kyNang={kyNang} dot={dot} ten={row.studentName} soLieu={soLieu}
    viec={<Link className="link" to={duongDotTest({ id: row.attemptId })}>{t('Mở hồ sơ {dot} ›', { dot })}</Link>} />;
}

function DeadlineSummary({ cells }: { cells: Cell[] }) {
  const { homNay } = useNgayNghiepVu();
  /* Bài đã báo "-" không nợ điểm: nó có mốc chốt Chủ nhật riêng, hiện CẠNH hạn nhập điểm nhưng khác tên (§17.1). */
  const owing = cells.filter((c) => c.required && c.band === null && c.deadline && !c.noShow
    && c.progress !== 'cancelled' && c.progress !== 'absent');
  const noShows = cells.filter((c) => c.required && c.noShow);
  const dongDau = noShows.length ? (
    <span className="text-xs text-slate-400 truncate max-w-full"
      title={noShows.map((c) => `${skillShort(c.skill)}: ${dich(c.noShow!.text)}`).join('\n')}>
      {noShows.map((c) => skillShort(c.skill)).join(', ')}: {noShows[0].noShow!.text}
    </span>
  ) : null;
  if (!owing.length) {
    /* PR-MT: MT lịch sử không có hạn nên không vào `owing` — còn ô nhập bù thì nói "Nhập bù", đừng lấy ô đã có điểm nói "Đã nhập". */
    const first = cells.find((c) => c.progress === 'lich_su') ?? cells.find((c) => c.required && !c.noShow);
    return (
      <div className="flex flex-col items-start gap-0.5 min-w-0">
        {first ? <DeadlinePill cell={first} /> : null}
        {dongDau}
      </div>
    );
  }

  const soonest = owing.reduce((a, b) => (a.deadline! <= b.deadline! ? a : b));
  const weeks = new Set(cells.filter((c) => c.required && c.periodCode).map((c) => c.periodCode));
  const phu = dongDau ?? (weeks.size > 1 && (
    <span className="max-w-full truncate text-xs text-slate-400" title={skillLabel(soonest.skill)}>
      {skillShort(soonest.skill)}{' '}{t('· đợt này làm bài trong {size} tuần', { size: weeks.size })}
    </span>
  ));
  /* BANG-1: hàng tối đa 64 px — hạn đã quá thì pill đã hai dòng ("hạn …" + "quá hạn …"): dòng phụ vào tooltip của ô. */
  const quaHan = !!homNay && soonest.deadline!.slice(0, 10) < homNay;
  const goiY = quaHan && phu ? (dongDau ? noShows.map((c) => `${skillShort(c.skill)}: ${dich(c.noShow!.text)}`).join('\n')
    : `${skillShort(soonest.skill)} ${t('· đợt này làm bài trong {size} tuần', { size: weeks.size })}`) : undefined;
  return (
    <div className="flex flex-col items-start gap-0.5 min-w-0" title={goiY} data-phu-odiem={quaHan || phu ? '' : undefined}>{/* hai dòng → hàng 64 */}
      <DeadlinePill cell={soonest} />
      {!quaHan && phu}
    </div>
  );
}

/** Tuần thi của các ô (một tuần chung) — null khi lệch tuần / không tuần. */
const tuanThiCua = (cells: readonly { weekStart?: string | null }[], homNay: string | null) => {
  const w = [...new Set(cells.map((c) => c.weekStart?.slice(0, 10)).filter(Boolean))] as string[];
  return w.length === 1 ? tuanLich(w[0], homNay) : null;
};
/**
 * #1774 (chủ SP 16/11): MỘT dòng vắng / tuần dưới tên em ở mọi `LuoiFT` (Nhập điểm, Chấm Speaking, thẻ 375) — "vắng W2 SEP → W3 SEP":
 * phần vắng chữ phụ mờ, tuần thi thật chữ chính đậm; không vắng → chỉ tuần (khi lưới `hienTuan`). Xuống dòng được, không cắt.
 */
function DongVang({ vang, tuan }: { vang: string | null; tuan: string | null }) {
  if (!vang && !tuan) return null;
  return (
    <span className="min-w-0 whitespace-normal tabular-nums">
      {vang && <span className="whitespace-nowrap text-slate-500">{vang}</span>}{vang && tuan && <span className="text-slate-500"> → </span>}
      {tuan && <span className="whitespace-nowrap font-semibold" style={{ color: 'var(--text)' }}>{tuan}</span>}
    </span>
  );
}

/** Chân hộp của ô đang mở trong phiên chấm (chỉ hàng đang mở nhận). */
export type PhienO = { nhanTiep: string | null; ketThuc: KetThucHop | null; /** ⋯ đầu hộp (chủ SP 26/11): Dời lịch · Huỷ điểm của ô đang mở. */ thaoTac?: HopProps['thaoTac'] };

function SheetRow({ row, lop, active, cot, cc, hien, tuanDangXem, tuanXem, onReload, gvMacDinh, moS, hop, dsLuot, onMo, onTiep, sEx, cotDs, lich = false }: {
  row: FtSheet['rows'][number]; lop: string; active: boolean;
  cot: { trangThai: boolean; han: boolean; kyVong: boolean; w: boolean; ovr: boolean; kq: boolean; chiKq: boolean; tuan: boolean }; cc: Record<string, DinhNghiaCot>; hien: (s: string) => boolean;
  tuanDangXem: string | null; tuanXem: string | null;
  onReload: () => void;
  gvMacDinh: NguoiChon | null;
  moS: string | null; hop: PhienO | null; dsLuot: NguCanhDs; onMo: (s: string | null) => void; onTiep: (s: string, daLuu: boolean, vang?: boolean) => void;
  sEx?: SExTuan; cotDs: DinhNghiaCot[]; lich?: boolean;
}) {
  const { save, status, lastError, retry, o, loi, luuLai, soLoi, coGuiLai, vuaLuu, xoaVuaLuu } = useSaveScore(row.attemptId, onReload, row.studentName);
  const trongPanel = useContext(OTrongPanel);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- bảng tải lại (dòng mới) thì bỏ điểm tạm
  useEffect(() => { xoaVuaLuu(); }, [row]);
  const cellOf = (skill: string) => { const c = row.cells.find((x) => x.skill === skill); return c && apDiemVuaLuu(c, vuaLuu[skill]); };
  /* OV-11e (TE-10): hàng chưa tới tuần thi (mọi ô bắt buộc còn "Chưa đến lịch") ghi mã tuần sớm nhất thay "Chờ n kỹ năng". */
  const can = row.cells.filter((c) => c.required && c.progress !== 'cancelled');
  const tuanChuaToi = can.length > 0 && can.every((c) => c.progress === 'upcoming' && c.weekStart)
    ? can.map((c) => c.weekStart!).sort()[0] : null;
  /* Một ô điểm MT (mọi cột L/R/W1/W2/S): nút → hộp nhập điểm. */
  /* OV-15b (6b): ✓ / ✗ so kỳ vọng ở ô L · R · S khi lưới có cột Kỳ vọng; W1 / W2 là ô nhập thường (✓ / ✗ ở cột W). */
  const kyVong = cot.kyVong ? row.result.expectation ?? null : null;
  const { homNay } = useNgayNghiepVu();
  /* LICH-TEST-GON: trong Lịch Test em cùng đợt chính không ghi "MTn ›" (đã ở hàng lớp); em khác: link ở dòng phụ. */
  const luotChinh = useContext(LuotChinhContext);
  /* PANEL-GON (chủ SP 24/11, mockup P1 · P2): trong panel việc (`trongPanel`) — dòng em MỘT dòng tên (đầu panel đã ghi lượt / tuần): bỏ "MTn ›", dòng thi,
     ghi chú; giữ dòng vắng (thông tin việc) + dấu lưu. Lượt mở qua tên em → hồ sơ (MT trong hồ sơ). Kết quả một dòng. */
  /* CV-4: lưới nhiều tuần / lượt (Chấm Speaking, `hienTuan`) giữ "MTn ›" — đầu panel không ghi được một lượt. */
  const tenLuot = row.mt0Sos ? 'MT0' : `MT${row.attemptNo}`;   // 40a-1: hàng MT0 ghi "MT0", không "MT1"
  const hienLuot = (!trongPanel || cot.tuan) && (luotChinh === null || tenLuot !== luotChinh);
  const oHien = row.cells.filter((c) => hien(c.skill) && c.required && !khacTuanFt(c, tuanDangXem));
  const chuVang = oHien.map((c) => chuVangO(c, tuanXem, homNay));
  /* V6 K3: lưới một cột (Chấm Speaking) — "vắng W2 SEP" dưới tên như mockup, ô không lặp. */
  const vangHang = gopVangHang(chuVang) ?? (cot.chiKq && chuVang.length === 1 ? chuVang[0] : null);
  /* #1774: tuần thi thật sau "→" (ô đang vắng); lưới hiện tuần (`hienTuan`) mà em không vắng → chỉ tuần thi. */
  const tuanThi = vangHang || cot.tuan ? tuanThiCua(vangHang ? oHien.filter((c, i) => chuVang[i]) : oHien, homNay) : null;
  const oDiem = (s: string, cell: Cell) => (
    <ODiemMt cell={cell} anVang={!!vangHang} mo={moS === s} onMo={(m) => onMo(m ? s : null)} onTiep={(d, v) => onTiep(s, d, v)} tuanXem={tuanXem}
      {...(moS === s ? hop : null)} dauKq={soKyVong(cell.band, kyVong)}
      onSave={(p, x) => save(s, p, x)} gvMacDinh={s === 'speaking' ? gvMacDinh : null}
      ctx={{ tenHv: row.studentName, lop, luot: tenLuot, attemptId: row.attemptId, kyVong: row.result.expectation ?? null, mt0: !!row.mt0Sos, mtCu: !!row.lichSu,
        bandTaskKia: s === 'writing1' ? cellOf('writing2')?.band ?? null : s === 'writing2' ? cellOf('writing1')?.band ?? null : undefined }} />
  );
  /* OV-1b: mọi phần thi đã huỷ / bỏ khỏi đợt — lượt không còn "Đã lên lịch". */
  const huyHet = row.cells.every((c) => !c.required || (c.progress === 'cancelled' && !c.huyQuaHan));
  /* OV-1d: ô đã dời vì vắng mà người xem gỡ được → ở lưới tuần gốc vẫn là nút "Vắng → W3 OCT" (hộp có Bỏ vắng); không gỡ được thì chữ. */
  const khacTuan = (cell: Cell) => khacTuanFt(cell, tuanDangXem) && !nutTuanGoc(cell);
  const oKhacTuan = (s: string, cell: Cell) => (
    <OBang key={s} c={cc[s]} className="text-slate-500" data-kn={s}
      title={cell.daChot?.doiSang ? t('{skillLabel}: vắng, đã dời sang {doiSang}', { skillLabel: skillLabel(s), doiSang: cell.daChot.doiSang }) : t('{skillLabel}: làm bài tuần {tuanLich}', { skillLabel: skillLabel(s), tuanLich: tuanLich(cell.weekStart) })}>
      {cell.daChot?.doiSang ? t('Đã dời sang {doiSang}', { doiSang: cell.daChot.doiSang }) : tuanLich(cell.weekStart)}
    </OBang>
  );

  return (
    <>
    <tr className={`do-hang ${row.ngungHoc ? 'row-muted' : ''} ${active ? 'dang-mo' : ''}`} data-hv={row.studentId}>
      {/* Tên (N33 ④: bỏ nhãn "Đủ điểm"); MỘT dòng phụ: "MTn ›" · dòng thi (Điểm theo lớp) · "lịch sử" · dấu lưu của dòng (BANG-1). */}
      <OBang c={cc.hv}>
        {/* TEN-HV-LINK (chủ SP 07/11): tên = hồ sơ HV; lượt mở qua "MTn ›".
            N55 (chủ SP 19/11): tên KHÔNG cắt "…" (1440 lẫn 375), dòng tên chỉ có tên — "MTn ›" LUÔN ở dòng phụ dưới tên (đồng bộ lưới lớp thường). */}
        {/* GV-CU-BO-TRO [XM-2]: người dạy bổ trợ chỉ xem lớp — em khác (`xemHoSo: false`): tên + MTn chữ thường (hồ sơ / lượt của em đó 403). */}
        {(row as { xemHoSo?: boolean }).xemHoSo === false
          ? <span className="ten-hv font-semibold" style={{ color: 'var(--text)' }}>{row.studentName}</span>
          : <Link className="ten-hv ten-ho-so font-semibold" to={duongHoSoHocVien(row.studentId)}>{row.studentName}</Link>}
        <div className={`bang-phu !flex flex-wrap items-center gap-x-1.5 ${lich ? '[&>a.link]:text-slate-100' : ''}`} data-phu-odiem="">
          <NgaySinh dob={row.dob} />
          {hienLuot && ((row as { xemHoSo?: boolean }).xemHoSo === false
            ? <span className="shrink-0 whitespace-nowrap text-[13px] text-slate-400">{tenLuot}</span>
            : <Link className="link shrink-0 whitespace-nowrap text-[13px] font-normal max-sm:inline-flex max-sm:min-h-[40px] max-sm:items-start max-sm:pt-0.5" to={duongDotTest({ id: row.attemptId })} state={{ ds: dsLuot }}>{tenLuot} ›</Link>)}
          {row.lopCu && <LopCu ma={row.lopCu} />}
          {row.lopNay && <span className="whitespace-nowrap">{t('nay ở {lop}', { lop: row.lopNay })}</span>}
          <DongVang vang={vangHang} tuan={tuanThi} />
          {row.phu && <span className="min-w-0 truncate" title={row.phu}>{row.phu}</span>}
          {!trongPanel && <DongThi muc={row.cells.filter((c) => c.required && c.progress !== 'cancelled')
            .map((c) => ({ nhan: c.skill.startsWith('writing') ? 'W' : skillShort(c.skill), weekStart: c.weekStart ?? null }))} />}
          <DauLuu status={status} error={lastError} onRetry={coGuiLai ? retry : undefined} soLoi={soLoi} />
        </div>
      </OBang>
      {cot.trangThai && (
        <OBang c={cc.tt}>
          <Status kind={row.status === 'done' ? 'done' : row.status === 'cancelled' || huyHet ? 'idle' : 'doing'}>
            {nhanLuot(row.status, row.result.scoredRequired, row.result.required.length, huyHet)}
          </Status>
        </OBang>
      )}
      {/* HẠN SỚM NHẤT CÒN NỢ, kèm tên môn khi đợt tách tuần — một hạn, gọi đúng tên môn. */}
      {cot.han && (
        <OBang c={cc.han}>
          {row.ngungHoc ? <span className="text-slate-500">—</span> : <DeadlineSummary cells={row.cells} />}
        </OBang>
      )}
      {RAW_SKILLS.filter(hien).map((s) => {
        const cell = cellOf(s);
        if (!cell) return <OBang key={s} c={cc[s]} className="text-slate-500">—</OBang>;   // OV-11i (P3-1): "—" = không có
        if (khacTuan(cell)) return oKhacTuan(s, cell);
        return (
          <OBang key={s} c={cc[s]} className={`relative ${o[s] === 'loi' ? VIEN_LOI : ''}`} data-kn={s}
            data-trong={!row.ngungHoc && oTrongFt(cell) && !khacTuanFt(cell, tuanDangXem) ? '1' : undefined}
            data-luu={o[s]}>
            <DauO tt={o[s]} loi={loi[s]} onLuuLai={() => luuLai(s)} />
            {oDiem(s, cell)}
            {daChamKhacTuan(cell, tuanDangXem) && <DongTuanDaCham c={cell} />}
          </OBang>
        );
      })}
      {[...W_SKILLS.filter(hien), ...(cot.w ? ['w'] : []), ...(hien('speaking') ? ['speaking'] : [])].map((s) => {
        if (s === 'w') {
          /* K4-26: band Writing tổng — chỉ đọc, chỉ khi đủ hai task; cột máy tính (nền xám), ✓ / ✗ so kỳ vọng. */
          const v = row.result.verdicts?.find((x: any) => x.skill === 'writing');
          return (
            <OBang key="w" c={cc.w} title={W_HINT}>
              {v?.band != null
                ? <ODiem so={fmtBand(v.band)} kq={soKyVong(v.band, kyVong)} nhan="W" kyVong={kyVong != null ? fmtBand(kyVong) : undefined} />
                : <span className="sr-only">{t('Chưa có')}</span>}
            </OBang>
          );
        }
        const cell = cellOf(s);
        if (!cell) return <OBang key={s} c={cc[s]} className="text-slate-500">—</OBang>;
        if (khacTuan(cell)) return oKhacTuan(s, cell);
        return (
          <OBang key={s} c={cc[s]} className={`relative ${o[s] === 'loi' ? VIEN_LOI : ''}`} data-kn={s}
            data-trong={!row.ngungHoc && oTrongFt(cell) && !khacTuanFt(cell, tuanDangXem) ? '1' : undefined}
            data-luu={o[s]}>
            <DauO tt={o[s]} loi={loi[s]} onLuuLai={() => luuLai(s)} />
            {oDiem(s, cell)}
            {daChamKhacTuan(cell, tuanDangXem) && <DongTuanDaCham c={cell} />}
          </OBang>
        );
      })}
      {/* U06 (mockup V11): Kỳ vọng đậm cả ở Lịch Test tuần. Chú thích nằm dòng riêng: khoảng trắng giữa hai {} trong <tr> là nút chữ (validateDOMNesting). */}
      {cot.kyVong && <OBang c={cc.kv} className="font-bold">{fmtBand(row.result.expectation)}</OBang>}
      {cot.ovr && (
        <OBang c={cc.ovr}>
          {/* NEN (04 mục 5.2): Overall so kỳ vọng của lượt, cùng luật tô với kỹ năng. */}
          {/* P8 (mockup k6): thiếu bộ môn vì môn đăng ký → nhãn kết quả viền đứt "Không đủ bộ môn" (khác "—" chưa điểm). */}
          {row.result.overall == null && row.result.khongDuBoMon && row.result.complete ? <NhanKq kq="thieu">{t('Không đủ bộ môn')}</NhanKq>
            : tamCua(row.result) ? <ODiem so={fmtBand(tamCua(row.result)!.v)} phu={t('{du} kỹ năng', { du: tamCua(row.result)!.du })} nhan="Overall" />
            : <ODiem so={row.result.overall != null ? fmtBand(row.result.overall) : null} kq={soKyVong(row.result.overall, row.result.expectation)}
              nhan="Overall" kyVong={row.result.expectation != null ? fmtBand(row.result.expectation) : undefined} />}
        </OBang>
      )}
      {/* Badge ôm sát nội dung: items-start để ô bảng rộng cũng không kéo giãn nó ra. */}
      {cot.kq && <OBang c={cc.kq}>
        {trongPanel && !row.ngungHoc && !row.mt0Sos && !row.result.kckDuoi ? (() => {
          /* PANEL-GON: MỘT dòng — ✓ Đạt · ✗ SOS n · Chưa có điểm / Chưa đủ điểm (mờ); môn còn chờ, SOS tạm, tuần thi ở `title`. < 640 chỉ dấu. */
          const muc = row.result.sosLevel;
          const chot = row.result.chot && muc !== null;
          const nhan = nhanKetQuaLuoi({ daCham: row.result.scoredRequired, du: chot, dat: chot && muc! <= 0 });
          const dau = nhan === 'dat' ? '✓' : nhan === 'truot' ? '✗' : null;
          const chu = dau === '✓' ? `✓ ${t('Đạt')}` : dau === '✗' ? `✗ ${sosLabel(muc!)}` : nhan === 'chua-co' ? t('Chưa có điểm') : t('Chưa đủ điểm');
          const mau = dau === '✓' ? 'text-kq-bang' : dau === '✗' ? 'text-kq-duoi' : 'text-faint';
          const tieuDe = [chot ? sosLabel(muc!) : row.result.provisional && (muc ?? 0) > 0 ? `${sosLabel(muc!)} · ${t('tạm')}` : null,
            tuanChuaToi ? tuanLich(tuanChuaToi) : null, choMon(row)].filter(Boolean).join(' · ');
          return (
            <span className="kq-mot-dong inline-flex items-center whitespace-nowrap" title={tieuDe}>
              <span aria-hidden className={`kq-ngan font-semibold ${mau}`}>{dau ?? ''}</span>
              {/* CV-4 (N98): chưa có / chưa đủ điểm → ô trống (ô điểm trống đã nói), tên đọc màn giữ chữ. */}
              <span className={`kq-day text-[14px] ${dau ? `font-semibold ${mau}` : 'sr-only'}`}>{chu}</span>
            </span>
          );
        })() : (
        <div className="flex flex-col items-start gap-0.5 min-w-0">
          {/* N-1b: chưa đủ điểm là TẠM — xám, không mang màu mức SOS. OV-1d: em không còn đang học → không "Chờ n" / SOS tạm. */}
          {row.ngungHoc ? (
            <>
              {row.result.kckDuoi ? <ChipDuoiKck />
                : row.result.chot && row.result.sosLevel !== null && <SosLuot row={row} />}
              <Level tone="muted">{dich(row.ngungHoc)}</Level>
            </>
          ) : row.mt0Sos && row.result.scoredRequired > 0 ? (
            /* PR-MT0: chỉ chip SOS hiển thị; đủ điểm mà không SOS → `MT0 ✓` (chủ sản phẩm Q3). */
            row.mt0Sos.length ? row.mt0Sos.map((x) => <Level key={x.skill} tone="danger">{chipSosMt0(x)}</Level>)
              : row.result.complete ? <Level tone="ok">MT0 ✓</Level>
              : <Level tone="muted">{choMon(row)}</Level>
          ) : (
            /* OV-1c: lượt CHỐT (đủ điểm, hoặc kỹ năng thiếu đã dời / huỷ / Không dự thi) mới có mức SOS — cờ của máy chủ, không suy từ số ô.
               Chưa chốt mà đã có SOS → chip "SOS tạm · a/4" vàng viền đứt (mockup 11/10). */
            row.result.kckDuoi ? <ChipDuoiKck />   /* OV-9: em KCK dưới kỳ vọng — chip trung tính, không SOS */
              : row.result.chot && row.result.sosLevel !== null ? <SosLuot row={row} />
              : row.result.provisional && (row.result.sosLevel ?? 0) > 0 ? <SosLuot row={row} tam />
                : tuanChuaToi ? <Level tone="muted" title={t('Chưa tới tuần Test')}>{tuanLich(tuanChuaToi)}</Level>
                /* N33 ④: lượt đã tạo chưa xếp kỹ năng nào → "Chưa xếp lịch" (không "Chờ 0 kỹ năng"). */
                : row.result.required.length === 0 ? <Level tone="muted">{t('Chưa xếp lịch')}</Level>
                /* LT-GON (M3): "Chờ L, R, W, S" lặp đúng các ô trống bên trái → Kết quả chưa có ghi "–", tên môn còn thiếu ở `title`. */
                /* RA-GD-0711c: chữ thường trong cột chip lùi 8 px (`px-2`) như chữ trong chip — thẳng tiêu đề "Kết quả" (index.css `th[data-kieu=chip]`). */
                /* V6 K2 / K3 (mockup ①): lưới chỉ vài cột (mở từ việc, Chấm Speaking) hoặc trong panel việc — ghi thẳng "Chờ S", chỉ kỹ năng đang có cột. */
                : cot.chiKq || trongPanel ? <span className="whitespace-normal text-[13px] font-medium text-dim">{choMon(row, hien)}</span>
                : <span className="px-2 text-faint" title={choMon(row)}>–</span>
          )}
          {/* B19 (U06 #5): bỏ dòng phụ `scopeNote` ("1 kỹ năng") — "Chờ W2, S" đã nói đủ; chi tiết ở `title`. */}
        </div>
        )}
      </OBang>}
    </tr>
    {sEx?.map((d) => <DongSExHv key={`sex-${d.id}`} d={d} ten={row.studentName} studentId={row.studentId} cotDs={cotDs} cc={cc} />)}
    </>
  );
}

/**
 * B19 (U06 #5, mockup V11): "Chờ L, R" — tên môn CÒN THIẾU (bắt buộc, chưa điểm, chưa huỷ), thứ tự chuẩn; W1 và W2 cùng thiếu gộp "W". Thay "Chờ n kỹ năng".
 */
/** `hien`: chỉ các kỹ năng đang có cột (GD-3: panel việc chỉ có cột của việc — "Chờ R", không kể W, S của người khác). */
function choMon(row: FtSheet['rows'][number], hien: (s: string) => boolean = () => true): string {
  const thieu = row.cells.filter((c) => c.required && c.progress !== 'cancelled' && c.band === null && c.rawScore === null && hien(c.skill)).map((c) => c.skill);
  const w = thieu.includes('writing1') && thieu.includes('writing2');
  const ten = thieu.filter((k) => !(w && k === 'writing2')).map((k) => (w && k === 'writing1' ? 'W' : skillShort(k)));
  return ten.length ? t('Chờ {mon}', { mon: ten.join(', ') }) : t('Chờ chấm');
}

/** MT-CU-CHUYEN-LOP: mã lớp FT cũ nơi em thi lượt này — chữ mờ, ⓘ ở `title`. */
function LopCu({ ma }: { ma: string }) {
  return <span className="shrink-0 whitespace-nowrap text-[13px] text-slate-400" title={t('Thi ở lớp {lop} — chỉ xem', { lop: ma })}>{ma}</span>;
}

/** Chip "S Ex · dd/mm" (thẻ điện thoại) — bấm mở hộp S Ex khi có quyền; có điểm thì ghi điểm. */
function ChipSEx({ d, ten, studentId }: { d: SExTuan[number]; ten: string; studentId: number }) {
  const [mo, setMo] = useState(false);
  const { homNay } = useNgayNghiepVu();
  const chu = `S Ex${d.ngay ? ` · ${ngay(d.ngay, homNay)}` : ''}${d.diem != null ? ` · ${fmtBand(d.diem)}` : ''}`;
  const lop = 'inline-flex h-[22px] items-center whitespace-nowrap rounded border border-[color:var(--hong)] bg-[color:var(--hong-nen)] px-1.5 text-xs font-bold text-[color:var(--hong-chu)]';
  if (!(d.sua || d.cham)) return <span className={lop}>{chu}</span>;
  return (
    <>
      <button type="button" className={`${lop} max-sm:min-h-[32px]`} onClick={() => setMo(true)}>{chu}</button>
      {mo && <HopSEx studentId={studentId} ten={ten} dong={d} onDong={() => setMo(false)} onXong={() => undefined} />}
    </>
  );
}

/**
 * THẺ MỘT EM (điện thoại, Lịch tuần — mockup 375 khu a): tên (link) · "MT3 · kỳ vọng 6.0" · kết quả bên phải; 5 ô L R W1 W2 S (ô `ODiemMt` cỡ lớn,
 * cùng hộp nhập / "Lưu · em tiếp ›" / lưu của bảng — không luật thứ hai); dòng dưới: dấu lưu + chip S Ex.
 */
function TheHv({ row, lop, active, tuanDangXem, tuanXem, onReload, gvMacDinh, moS, hop, dsLuot, onMo, onTiep, sEx }: {
  row: FtSheet['rows'][number]; lop: string; active: boolean; tuanDangXem: string | null; tuanXem: string | null;
  onReload: () => void; gvMacDinh: NguoiChon | null; moS: string | null; hop: PhienO | null; dsLuot: NguCanhDs; onMo: (s: string | null) => void; onTiep: (s: string, daLuu: boolean, vang?: boolean) => void;
  sEx?: SExTuan;
}) {
  const { save, status, lastError, retry, o, loi, luuLai, soLoi, coGuiLai, vuaLuu, xoaVuaLuu } = useSaveScore(row.attemptId, onReload, row.studentName);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- bảng tải lại (dòng mới) thì bỏ điểm tạm
  useEffect(() => { xoaVuaLuu(); }, [row]);
  const cellOf = (skill: string) => { const c = row.cells.find((x) => x.skill === skill); return c && apDiemVuaLuu(c, vuaLuu[skill]); };
  const kyVong = row.result.expectation ?? null;
  const { homNay } = useNgayNghiepVu();
  const oThe = row.cells.filter((c) => c.required && !khacTuanFt(c, tuanDangXem));
  const chuVangThe = oThe.map((c) => chuVangO(c, tuanXem, homNay));
  const vangHang = gopVangHang(chuVangThe);
  /* LICH-TEST-GON: thẻ 375 — em cùng đợt chính không ghi "MTn ›" (đã ở thẻ lớp), chỉ còn kỳ vọng. */
  const luotChinh = useContext(LuotChinhContext);
  const tenLuot = row.mt0Sos ? 'MT0' : `MT${row.attemptNo}`;
  const cungDot = luotChinh !== null && tenLuot === luotChinh;
  const ketQua = row.ngungHoc ? <Level tone="muted">{dich(row.ngungHoc)}</Level>
    : row.result.kckDuoi ? <ChipDuoiKck />
    : row.result.chot && row.result.sosLevel !== null ? <SosLuot row={row} />
    : row.result.provisional && (row.result.sosLevel ?? 0) > 0 ? <SosLuot row={row} tam />
    /* LT-GON (M3): thẻ 375 — "Chờ L, R…" lặp ô trống ngay dưới → không vẽ (trình đọc màn vẫn đọc tên môn còn thiếu); "Chưa xếp lịch" giữ. */
    : row.result.required.length === 0 ? <span className="text-xs text-slate-400">{t('Chưa xếp lịch')}</span> : <span className="sr-only">{choMon(row)}</span>;
  return (
    <article className={`flex flex-col gap-2 border-b border-[color:var(--line)] px-3.5 py-3 ${active ? 'dang-mo' : ''} ${row.ngungHoc ? 'row-muted' : ''}`} data-hv={row.studentId}>
      <div className="flex min-w-0 flex-wrap items-center gap-x-2">{/* DO-KHUNG-DO: thiếu chỗ thì chip xuống dòng, không cắt tên */}
        {(row as { xemHoSo?: boolean }).xemHoSo === false   /* GV-CU-BO-TRO [XM-2] */
          ? <span className="ten-hv inline-flex min-h-[40px] items-end font-semibold" style={{ color: 'var(--text)' }}>{row.studentName}</span>
          : <Link className="ten-hv ten-ho-so inline-flex min-h-[40px] items-end font-semibold" to={duongHoSoHocVien(row.studentId)}>{row.studentName}</Link>}
        <span className="ml-auto shrink-0">{ketQua}</span>
      </div>
      {/* N55 (chủ SP 19/11): "MTn ›" dòng dưới tên, như lưới 1440. */}
      {(!cungDot || kyVong != null || row.lopNay) && <span className="-mt-2 text-xs text-slate-400">{cungDot ? null : (row as { xemHoSo?: boolean }).xemHoSo === false ? <span className="inline-flex min-h-[40px] items-start pt-0.5">{tenLuot}</span>
        : <Link className="link inline-flex min-h-[40px] items-start pt-0.5" to={duongDotTest({ id: row.attemptId })} state={{ ds: dsLuot }}>{tenLuot} ›</Link>}{row.lopCu && <> · <LopCu ma={row.lopCu} /></>}{kyVong != null ? `${cungDot ? '' : ' · '}${t('kỳ vọng {kv}', { kv: fmtBand(kyVong) })}` : ''}{row.lopNay && `${cungDot && kyVong == null ? '' : ' · '}${t('nay ở {lop}', { lop: row.lopNay })}`}</span>}
      {vangHang && <span className="-mt-2 text-xs"><DongVang vang={vangHang} tuan={tuanThiCua(oThe.filter((c, i) => chuVangThe[i]), homNay)} /></span>}
      {/* TACH-LOP (PTA rà #2312): 375 năm ô một hàng — ô HAI TẦNG (band trên, "n câu" dưới, như #2196) thay "6.0 · 26/40" một dòng bị cắt / tràn mép thẻ. */}
      <OHaiTang.Provider value>
      <div className="grid grid-cols-5 gap-1.5 text-center">
        {(['listening', 'reading', 'writing1', 'writing2', 'speaking'] as const).map((s) => {
          const cell = cellOf(s);
          return (
            <div key={s} className={`relative flex min-w-0 flex-col items-center [&_[data-phu-odiem]]:max-w-full [&_[data-phu-odiem]]:whitespace-normal [&_[data-phu-odiem]]:text-center [&_[data-phu-odiem]]:leading-tight ${o[s] === 'loi' ? VIEN_LOI : ''}`} data-kn={s}
              data-trong={cell && !row.ngungHoc && oTrongFt(cell) && !khacTuanFt(cell, tuanDangXem) ? '1' : undefined}>
              <span className="block text-xs text-slate-500">{skillShort(s)}</span>
              {!cell ? <span className="text-slate-500">·</span>
                : khacTuanFt(cell, tuanDangXem) && !nutTuanGoc(cell) ? <span className="text-xs text-slate-500">{cell.daChot?.doiSang ?? tuanLich(cell.weekStart)}</span>
                : (
                  <>
                    <ODiemMt cell={cell} lon anVang={!!vangHang} mo={moS === s} onMo={(m) => onMo(m ? s : null)} onTiep={(d, v) => onTiep(s, d, v)} tuanXem={tuanXem} {...(moS === s ? hop : null)}
                      dauKq={soKyVong(cell.band, kyVong)} onSave={(p, x) => save(s, p, x)} gvMacDinh={s === 'speaking' ? gvMacDinh : null}
                      ctx={{ tenHv: row.studentName, lop, luot: tenLuot, attemptId: row.attemptId, kyVong, mt0: !!row.mt0Sos, mtCu: !!row.lichSu,
                        bandTaskKia: s === 'writing1' ? cellOf('writing2')?.band ?? null : s === 'writing2' ? cellOf('writing1')?.band ?? null : undefined }} />
                    <DauO tt={o[s]} loi={loi[s]} onLuuLai={() => luuLai(s)} lon />
                    {daChamKhacTuan(cell, tuanDangXem) && <DongTuanDaCham c={cell} />}
                  </>
                )}
            </div>
          );
        })}
      </div>
      </OHaiTang.Provider>
      {(status !== 'idle' || soLoi > 0 || !!sEx?.length) && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <DauLuu status={status} error={lastError} onRetry={coGuiLai ? retry : undefined} soLoi={soLoi} />
          {sEx?.map((d) => <ChipSEx key={d.id} d={d} ten={row.studentName} studentId={row.studentId} />)}
        </div>
      )}
    </article>
  );
}

/**
 * DÒNG PHỤ S EX của một em trong tuần (UI-LICH-TUAN; 10 mục 6): chip "S Ex · dd/mm" dưới tên · GV chấm · ô điểm thẳng cột S · "không vào Overall".
 * Bấm ô (QL / Admin đổi ngày · GV S chấm) mở hộp S Ex sẵn có (`HopSEx`); máy chủ kiểm quyền, giữ lịch sử.
 */
/** Chip "S Ex" (V17: dòng phụ S Expert) — Lịch Test tuần và hồ sơ lượt (HSL-FT) cùng một dáng. */
export function NhanSEx({ title, children }: { title?: string; children?: React.ReactNode }) {
  return (
    <span className="inline-flex h-[22px] items-center whitespace-nowrap rounded border border-[color:var(--hong)] bg-[color:var(--hong-nen)] px-1.5 text-xs font-bold text-[color:var(--hong-chu)]"
      title={title}>
      S Ex{children}
    </span>
  );
}

function DongSExHv({ d, ten, studentId, cotDs, cc, rieng }: {
  d: SExTuan[number]; ten: string; studentId: number; cotDs: DinhNghiaCot[]; cc: Record<string, DinhNghiaCot>;
  /** Em không có MT tuần này — dòng S Ex đứng riêng, ghi tên em. */
  rieng?: boolean;
}) {
  const [mo, setMo] = useState(false);
  const { homNay } = useNgayNghiepVu();
  const iS = cotDs.findIndex((c) => c.key === 'speaking');
  const sua = d.sua || d.cham;
  const chip = <NhanSEx>{d.ngay ? ` · ${ngay(d.ngay, homNay)}` : ''}</NhanSEx>;
  return (
    <tr className="do-hang" data-hv={studentId} data-sex={d.id}>
      <OBang c={cc.hv}>
        {rieng ? <span className="inline-flex max-w-full flex-wrap items-center gap-x-1.5 gap-y-0"><Link className="ten-hv ten-ho-so" to={`/hoc-vien/${studentId}`}>{ten}</Link>{chip}</span> : <span className="pl-3">{chip}</span>}
      </OBang>
      <td className="td text-xs text-slate-400" colSpan={Math.max(iS - 1, 1)}>{d.nguoiCham ?? ''}{d.nhanXet ? <span className="block truncate" title={d.nhanXet}>{d.nhanXet}</span> : null}</td>
      {iS > 0 && (
        <OBang c={cc.speaking}>
          <ODiem kieu={sua ? 'sua' : 'doc'} so={d.diem != null ? fmtBand(d.diem) : null} nhan="S Ex" onBam={() => setMo(true)} />
          {mo && <HopSEx studentId={studentId} ten={ten} dong={d} onDong={() => setMo(false)} onXong={() => undefined} />}
        </OBang>
      )}
      <td className="td text-xs text-slate-500" colSpan={Math.max(cotDs.length - iS - 1, 1)}>{d.diem != null ? t('không vào Overall') : ''}</td>
    </tr>
  );
}

/**
 * DẤU LƯU CỦA MỘT DÒNG — nhỏ, nằm cạnh mã học viên để các hàng cao bằng nhau (G-2). Còn ô lỗi thì LUÔN là "n ô chưa lưu"
 * + Lưu lại (gửi lại mọi ô lỗi của dòng) — ô lưu sau không che được ô lỗi trước (PR-UX1, lỗi thật 24/09). Hết lỗi mới
 * về ✓ mảnh cùng màu chữ phụ (G-1).
 */
export function DauLuu({ status, error, onRetry, soLoi = 0, lon = false }: {
  status: 'idle' | 'saving' | 'saved' | 'error'; error?: string; onRetry?: () => void; soLoi?: number; lon?: boolean;
}) {
  if (soLoi > 0 || status === 'error') {
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap font-semibold text-bad" role="alert"
        title={error ? t('Không lưu được: {error}', { error }) : t('Không lưu được')}>
        {chuOChuaLuu(Math.max(soLoi, 1))}
        {/* Điện thoại: dòng chỉ một kỹ năng, nút "Lưu lại" 44px nằm ngay ở ô — không lặp hai nút sát nhau. */}
        {onRetry && !lon && (
          <button type="button" onClick={onRetry}
            className="appearance-none border-0 bg-transparent p-0 font-semibold text-bad tai-cho">
            {t('Lưu lại')}
          </button>
        )}
      </span>
    );
  }
  if (status === 'saving') return <span className="text-xs text-slate-400">{t('Đang lưu…')}</span>;
  if (status === 'saved') return <span className={`text-[12px] ${LOP_DA_LUU}`} title={t('Đã lưu')}>✓</span>;
  return null;
}

/** Viền đỏ của ô lưu hỏng — màu token `bad` (N-1). */
export const VIEN_LOI = 'ring-1 ring-inset ring-bad bg-bad-bg/40';

/**
 * DẤU LƯU CỦA MỘT Ô (PR-UX1): đang lưu "…" · đã lưu ✓ màu `ok`, giữ tới lần lưu sau (OV-11a CA3-7: không tự tắt — nhập 20 em liền vẫn
 * thấy em nào đã vào) · lỗi → nút "Lưu lại" (gửi lại đúng lệnh đã hỏng; giá trị đã gõ vẫn nằm trong ô). Góc dưới-phải của ô, không đẩy
 * hàng cao lên. `lon` (điện thoại) → nằm cạnh ô, nút cao 44px.
 */
export function DauO({ tt, loi, onLuuLai, lon = false }: {
  tt?: TrangThaiLuuO; loi?: string; onLuuLai: () => void; lon?: boolean;
}) {
  const cho = lon ? 'inline-flex items-center' : 'absolute right-1 top-0.5 leading-none';   // BANG-1: góc trên phải (04 mục 7)
  if (tt === 'loi') {
    return (
      <button type="button" onClick={onLuuLai} title={t('Không lưu được{x}. Bấm để lưu lại.', { x: loi ? `: ${loi}` : '' })}
        className={`${cho} appearance-none border-0 bg-transparent p-0 text-xs font-semibold text-bad ${lon ? 'min-h-[44px] px-1 text-xs' : ''} tai-cho`}>
        {t('Lưu lại')}
      </button>
    );
  }
  if (tt === 'dang-luu') return <span className={`${cho} text-[12px] text-slate-500`} title={t('Đang lưu')}>…</span>;
  if (tt === 'da-luu') return <span className={`${cho} text-[12px] ${LOP_DA_LUU}`} title={t('Đã lưu')}>✓</span>;
  return null;
}

/** P8 (mockup k6 `.chu-giai`): ba trạng thái ô đọc theo chữ, không chỉ màu — "-" vắng · "Không học" · "—" chưa có điểm. */
/* CHU-GIAI (chủ SP 07/11): chú giải vào ⓘ "Ký hiệu" ở hàng công cụ, không còn dòng chữ. */
function ChuGiaiKhongHoc() {
  return (
    <NutLuat label={t('Ký hiệu')} phai>
      <span className="grid gap-1.5" aria-label={t('Chú giải ô điểm')}>
        <span><b className="font-bold tabular-nums text-slate-200">-</b> {t('vắng')}</span>
        <span><OKhongHoc /> {t('HV không học môn này')}</span>
        <span><span className="text-faint">—</span> {t('chưa có điểm')}</span>
      </span>
    </NutLuat>
  );
}
