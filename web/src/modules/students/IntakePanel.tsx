import { MuiChev } from '../../ui/HangNhom.tsx';
import { Fragment, useEffect, useMemo, useRef, useState, type ClipboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../../lib/api.ts';
import { taoXemTruoc } from '../../lib/luuChac.ts';
import { hoanTacXoaLo, lamMoiHocVien } from '../../lib/thungRac.ts';
import { useApi } from '../../lib/useApi.ts';
import { useToast } from '../../ui/Toast.tsx';
import { kemGiao, useHopGiaoViec } from '../../ui/HopGiaoViec.tsx';
import { KhungPanel } from '../../ui/KhungPanel.tsx';
import { LichSuThayDoi } from '../../ui/LichSuThayDoi.tsx';
import { dich, t } from '@shared/i18n/index.ts';
import { Field, LoiTaiNho, Outcome, Th } from '../../ui/ui.tsx';
import { useLoiForm } from '../../ui/loiForm.tsx';
import { NUT_DONG_NHO } from '../../ui/khungPanelChung.ts';
import { ChonLop, phuLop, tuanHoc } from '../../ui/ChonLop.tsx';
import { O_TRONG,
  chuanOTarget, cotLuoiNhap, docEmail, docNgayNhap, dsLoi, duongDotTest, hienONgay, nhanCotNhap, tuanBatDauMacDinh, type CotNhap as CotMay, type VanDeNhap,
  kyThiCuaChuongTrinh, maLoTrinhNgan, maLoTrinhNhap, ROUTE_KHAC, ROUTE_LO_TRINH_MOI, TEN_LO_TRINH_TOI_DA, NHAN_LIEN_HE, LIEN_HE_TOI_DA, type CotLuoi as CotLuoiMay, type ViecSeGiao,
} from '@shared/domain/index.ts';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { ONgay } from '../../ui/ONgay.tsx';
import { ChonNguoi, type NguoiTrongDs } from '../../ui/PeoplePicker.tsx';
import { NutMon } from '../../ui/NutMon.tsx';
import type { ViecSinh } from '@shared/domain/index.ts';
import { useViecVuaSinh } from '../congViec/khoVuaSinh.ts';
import { cotDanThem, ngayGon, type BoiCanhDan, type HvDan, type KhopDan } from '@shared/domain/danBang.ts';
import { BangDan, chotODangGo, chuDan, moVungDan, nhieuO, type VungDan } from './BangDan.tsx';
import { OTrong } from '../../ui/Nhan.tsx';

/** Một dòng của lưới: chữ thô như người nhập gõ/dán — máy chủ đọc và kiểm lại (ngày `dd/mm/yyyy`, email, band). */
/** TVV-THEM: `consultantUserId` không có = theo máy chủ (cột chữ dán / người thêm là TVV); '' = để trống; số = TVV đã chọn. */
/** N329: `routeTen` = tên lộ trình "Khác" (ô riêng dưới dòng). */
/** Đợt 80b (N596): + SĐT HV, chỉ hiện với người nhập được liên hệ (`Preview.nhapLienHe`). */
type CotNhap = CotMay | 'phone';
type CotLuoi = Omit<CotLuoiMay, 'key'> & { key: CotNhap };
type OLuoi = CotNhap | 'consultantUserId' | 'routeTen';
type Row = Partial<Record<OLuoi, string | number | null>> & { consultant?: string; [MA]?: number };
/** Đợt 77d: mã dòng để Hoàn tác lần dán tìm lại đúng dòng dù lưới đã thêm / bỏ dòng. Khoá ký hiệu: đi theo dòng khi sửa ô, không vào JSON gửi máy chủ. */
const MA = Symbol('ma-dong');
/** Một lần dán: `moi` = dòng vừa thêm đúng như lúc dán, `o` = ô đã đổi ở dòng có sẵn [mã dòng, ô, chữ mới, chữ cũ]. */
type LanDan = { chu: string; vung: VungDan; /** Dòng mới và chỉ số dòng dán của nó. */ moi: [Row, number][]; o: [number, OLuoi | 'consultant', string | undefined, Row[OLuoi]][] };
type PreviewRow = { row: number; issues: VanDeNhap[]; consultantUserId?: number | null };
type Preview = { rows: PreviewRow[]; issues: VanDeNhap[]; defaultStartWeek?: string | null; tvv?: NguoiTrongDs[]; tvvMacDinh?: number | null;
  monLop?: { k: string; nhan: string }[] | null; coTheDoiMon?: boolean; nhapLienHe?: boolean;
  /** Đợt 13 (N367): việc sẽ giao nếu thêm. */ viec?: ViecSeGiao[] };
type KetQua = {
  added: number; hangDaThem: number[];
  /** R2 C5: id lô — Hoàn tác `POST /intake/hoan-tac`. */
  nhap?: number; viecSinh?: ViecSinh[];
  mt?: { soEm: number; soLuotLichSu: number; soEmCoLichSu: number; luotLichSuDau: number | null };
};

const ISO_NGAY = /^\d{4}-\d{2}-\d{2}$/;
const moiKhoa = () => `intake-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
/** Nhãn cột đã là chữ Anh (Overall, L, Target…) giữ nguyên — từ điển nới "Overall" thành "Overall band", tràn cột 72 px. */
const nhanCot = (n: string) => (/[^\x00-\x7F]/.test(n) ? dich(n) : n);
/** N239: luôn gửi ô Số lượng MT — trống = thiếu thông tin ở lớp FT, lớp thường thì không (máy chủ: không gửi khoá = mặc định, cho seed / script). Bản sao chỉ để gửi: `gui` giữ đối tượng lưới (RA-LUONG-13). */
const coSoMt = (r: Row): Row => ({ ...r, soMt: r.soMt ?? '' });
/** Dòng gửi máy chủ. Chưa biết / không có quyền liên hệ ở lớp đang chọn (vd vừa đổi lớp) thì không gửi SĐT đã gõ: máy chủ từ chối cả lô. */
const dongGui = (ds: Row[], nhapLh: boolean): Row[] => ds.map((r) => { const { phone, ...x } = coSoMt(r); return nhapLh && phone !== undefined ? { ...x, phone } : x; });
const dongTrong = (r: Row) => Object.values(r).every((v) => !String(v ?? '').trim());
const NUT_CHU = 'link inline-flex min-h-[44px] items-center appearance-none border-0 bg-transparent p-0 text-sm font-semibold sm:min-h-0';
/* Bề rộng cột theo M2 (px). Cột Tình trạng do panel vẽ, không nằm trong `cotLuoiNhap`. */
const RONG: Partial<Record<CotNhap, number>> = {
  /* I3 (PR-SL): "Overall" và chữ mẫu "dd/mm/yyyy" không bị cắt. */
  /* #9: thêm cột Lộ trình 80 — Họ tên, Email, Dự kiến thi, Đã thi tới MT, Tuần bắt đầu, Trạng thái gọn lại để lưới FT vẫn vừa 1440 (không cuộn ngang). */
  /* TVV-THEM (PTA rà #2328): thêm cột TVV mà lưới FT vẫn vừa 1440 (vùng lưới 1399 px) — các cột gọn lại. */
  /* F09: + W1 · W2 · Grammar mà lưới FT vẫn vừa 1440 — tiêu đề đệm 6 px như ô nhập (`DEM_TH`), ô band 32 đệm 2 px (`BAND`), các cột chữ gọn lại. */
  /* Chủ SP 08/12 (cân đối, tổng giữ 1396 px): Lộ trình 84 (không cắt "LT2"); ô band 40 bằng nhau, đệm trong 4 px — "6.5" hiện trọn; bớt Email, Dự kiến thi, Đã thi tới MT, Họ tên. Ngày sinh giữ 172 (dưới đó cắt "dd/mm/yyyy"). */
  /* N239: + "Số lượng MT" 56 mà tổng giữ nguyên — bớt Tuần bắt đầu, Grammar, Email, Họ tên, Target, Lộ trình, Dự kiến thi, Đã thi tới MT. */
  /* Đợt 12: Grammar 68 (cụt chữ "Gramma"), Tuần bắt đầu 126 (cụt "W4 DE"), Target / Dự kiến thi 82 — bớt Email, Họ tên, Ngày sinh, Lộ trình; tổng giữ nguyên. */
  /* Đợt 17: Lộ trình 78 (cụt "Khác") — bớt Email 88 → 80, TVV 122 → 120 (dưới đó cụt "Chọn"); tổng giữ nguyên. */
  fullName: 86, dob: 158, email: 80, baselineScore: 54, entryListening: 40, entryReading: 40, entryWriting1: 40, entryWriting2: 40, entryWriting: 40,
  entrySpeaking: 40, entryGrammar: 68, target: 82, examDate: 82, daThiToiMt: 56, soMt: 56, startWeek: 126, route: 78, phone: 118,   // OV-9: Target 76 cho "6.5 KCK"
};
/** Sau khi dán (mẫu v80): ô band 41, cột ngày có nút lịch nằm trong ô. */
const RONG_PHANG: Partial<Record<CotNhap, number>> = { dob: 120, baselineScore: 58, entryGrammar: 76, target: 86, examDate: 94, daThiToiMt: 66, soMt: 56, startWeek: 104, route: 70, phone: 118 };
const BAND = new Set<CotNhap>(['entryListening', 'entryReading', 'entryWriting1', 'entryWriting2', 'entryWriting', 'entrySpeaking']);
const DEM_TH = '!px-1.5';
const GOI_Y_COT: Partial<Record<CotNhap, string>> = {
  fullName: t('HV đã có hồ sơ thì dùng Chuyển lớp, không tạo mới.'),
  baselineScore: t('Đủ L R W S thì Overall tự tính'),   // N195: đủ ô thì máy chủ tự tính (`docDauVao`)
  entryWriting: t('W gộp trên phiếu IELTS. Có đủ W1 + W2 thì W tính từ hai bài, ô này bỏ qua.'),
  entryGrammar: t('Chữ tự do, tối đa 20 ký tự — vd 35/50, 70 %. Không tính vào Overall.'),
  target: t('Band 0–9, bước 0,5. Không cam kết đầu ra: thêm KCK (vd 6.5 KCK) — có kỳ vọng MT, không SOS. Trống = chưa có Target. Lớp thường: chỉ theo dõi.'),
  examDate: t('Gõ dd/mm/yyyy nếu đã biết ngày, mm/yyyy nếu mới biết tháng.'),
  daThiToiMt: t('HV cũ đã thi tới MT mấy ngoài web — web tạo sẵn MT cũ để nhập bù. Trống = HV mới.'),
  soMt: t('Số MT HV mua (1–20) — hệ thống xếp đủ số này. Trống vẫn lưu, HV vào nhóm Thiếu thông tin tới khi ghi.'),
  startWeek: t('Theo tuần ở đầu panel; đổi từng dòng được.'),
  route: t('Lộ trình của HV — mặc định theo lớp; đổi riêng từng HV. Lịch MT tạo theo lộ trình HV.'),
};
/** Đợt 36a: lớp thường chỉ giữ số tới khi HV lên FT. */
const GOI_Y_SO_MT_THUONG = t('Số MT HV mua (1–20), không bắt buộc — lên FT hệ thống xếp đủ số này.');
/** TVV-THEM (chủ SP 28/11): cột TVV không bắt buộc, sau cùng (trước Trạng thái) — như ô TVV của Sửa cả lớp. */
const RONG_TVV = 120;
const RONG_TRANG_THAI = 78;
/** Bề ngang lưới ở 1440 (vùng lưới 1399 px) — lưới FT đủ cột vừa đúng khung này. */
const KHUNG_LUOI = 1396;
/** #9 (LO-TRINH-THEO-HV, chủ SP 11/11): lớp FT có cột Lộ trình từng em (LT1 · LT2 · RF · Khác — N329: "Khác" kèm tên, ô ngay dưới dòng). */
const COT_LO_TRINH: CotLuoi = { key: 'route', nhan: 'Lộ trình' };
const COT_SDT: CotLuoi = { key: 'phone', nhan: NHAN_LIEN_HE.phone };
const LO_TRINH_NHAP: readonly string[] = ROUTE_LO_TRINH_MOI;


/**
 * Thêm nhiều học viên trong một lần (M2, YC-5.1…5.4).
 *
 * Dán vùng bảng từ Excel / Google Sheets (đợt 77d, N587): bao nhiêu cột cũng được, chọn cột ở `BangDan` rồi mới vào lưới —
 * hoặc gõ thẳng vào lưới. Hàng cao đều: lỗi/lưu ý dồn về
 * cột Tình trạng, bấm mở một dòng chi tiết. Dòng lỗi không khoá cả lô — dòng sẵn sàng được thêm, dòng lỗi ở lại để sửa (K2-21).
 * Máy chủ soát lại từng dòng theo phạm vi quyền trước khi ghi.
 */
export function IntakePanel({ defaultClass, onClose, onDone }: {
  defaultClass: { id: number; code: string } | null;
  onClose: () => void;
  onDone: () => void;
}) {
  const toast = useToast(), moVuaSinh = useViecVuaSinh();
  const { homNay } = useNgayNghiepVu();
  const { pathname } = useLocation();
  const classes = useApi<any[]>('/ref/classes');
  /* LỚP CHỌN MỘT LẦN, Ở ĐẦU PANEL (mục 12.1). Mở từ hồ sơ lớp thì chọn sẵn đúng lớp đó. */
  const [classId, setClassId] = useState<number | null>(defaultClass?.id ?? null);
  /** Tuần cả lô người nhập tự chọn; '' = theo mặc định (K2-19). */
  const [startWeek, setStartWeek] = useState(''), [tuanSai, setTuanSai] = useState<string | null>(null);   // `tuanSai` = chữ gõ sai ở ô tuần chung
  /* K4-04 (chủ SP 17/12, N237): giữ bề rộng cột 08/12 — ô gõ bị cắt chữ thì rê / focus hiện đủ chữ ngay dưới ô. Bóng `fixed` qua portal: khung cuộn của
     bảng (overflow) không cắt mất; cuộn (kể cả focus tự cuộn ô vào khung) thì đặt lại theo ô. */
  const [bong, setBong] = useState<{ i: number; k: string; el: HTMLInputElement; x: number; y: number } | null>(null);
  const moBong = (i: number, k: string, el: HTMLInputElement) => {
    if (el.scrollWidth <= el.clientWidth) { setBong((b) => (b?.i === i && b.k === k ? null : b)); return; }
    const r = el.getBoundingClientRect();
    setBong({ i, k, el, x: r.left, y: r.bottom + 4 });
  };
  const dongBong = (i: number, k: string) => setBong((b) => (b?.i === i && b.k === k ? null : b));
  const coBong = !!bong;
  useEffect(() => {
    if (!coBong) return undefined;
    const theoO = () => setBong((b) => { if (!b?.el.isConnected) return null; const r = b.el.getBoundingClientRect(); return { ...b, x: r.left, y: r.bottom + 4 }; });
    window.addEventListener('scroll', theoO, true);
    return () => window.removeEventListener('scroll', theoO, true);
  }, [coBong]);
  /** N155: môn học của cả lô — null = đủ môn (mặc định). `monCfg` từ xem trước: môn chương trình (lớp thường) + quyền đổi môn. */
  const [mon, setMon] = useState<string[] | null>(null);
  const [monCfg, setMonCfg] = useState<{ ds: { k: string; nhan: string }[] | null; co: boolean } | null>(null);
  /** Đợt 80b: như `monCfg`, từ xem trước của lớp đang chọn. */
  const [nhapLh, setNhapLh] = useState(false);
  const [rows, setRows] = useState<Row[]>([{}]);
  const luoiNay = useRef(rows); luoiNay.current = rows;   // 43c: dòng gõ thêm trong lúc chờ lưu cũng là dòng còn lại
  const [preview, setPreview] = useState<Preview | null>(null);
  const [moDong, setMoDong] = useState<number | null>(null);
  const [ketQua, setKetQua] = useState<KetQua | null>(null);
  const [busy, setBusy] = useState(false);
  const [lichSu, setLichSu] = useState(false);   // OV-15g: lịch sử các lô nhập vào lớp — thay nội dung panel, ← Thêm học viên (lưới giữ nguyên)
  /* O5: ô của cả lô báo lỗi dưới ô; lỗi từng dòng vẫn ở cột Trạng thái (máy chủ xem trước + kiểm lại khi thêm). */
  const lf = useLoiForm();
  const loiLo = dsLoi([{ khoa: 'lop', nhan: t('Thêm vào lớp'), chon: true }], { lop: classId });
  const [pasteText, setPasteText] = useState('');
  /* Đợt 77d: vùng dán đang chọn cột (thay ruột panel) · lần dán vừa vào lưới (một Hoàn tác) · cột trống ẩn sau khi dán · ô dán còn mở. */
  const [vung, setVung] = useState<VungDan | null>(null);
  const [lanDan, setLanDan] = useState<LanDan | null>(null);
  const [cotTrong, setCotTrong] = useState<Set<CotNhap>>(new Set());
  const [moCot, setMoCot] = useState<Set<CotNhap>>(new Set());
  const [moODan, setMoODan] = useState(true);
  /** Cột người dùng đã chọn ở lần dán ngay trước, cùng lớp: gợi ý cho lần dán sau không có tiêu đề. */
  const cotTruoc = useRef<(string | null)[] | null>(null);
  const maDong = useRef(0);
  /** Dòng mới đang chờ ghép lại sau "Chọn lại cột". */ const choGhep = useRef(new Set<number>());
  const oDan = useRef<HTMLTextAreaElement>(null);
  // Khoá idempotency giữ nguyên trong một lần thêm (bấm hai lần / thử lại sau lỗi mạng không tạo trùng); thêm xong thì đổi khoá.
  const idempotencyKey = useRef(moiKhoa());
  /** N205 A05: các dòng ĐẦU TIÊN gửi theo khoá đang giữ — máy chủ báo lô đó đã lưu (409 `loTruoc`) thì bỏ đúng các dòng ấy khỏi lưới. */
  const loDaGui = useRef<Row[] | null>(null);

  const pv = preview;
  /* TVV-THEM: danh sách TVV chi nhánh lớp (từ xem trước) giữ qua lúc gõ — xem trước về null mỗi lần sửa, ô không được nháy trống. */
  const [tvv, setTvv] = useState<{ ds: NguoiTrongDs[]; dong: (number | null | undefined)[]; macDinh: number | null }>({ ds: [], dong: [], macDinh: null });
  const cls = (classes.data ?? []).find((c: any) => c.id === classId) ?? null;
  const lopThuong = cls?.scoring_mode === 'ratio';
  const ktLop = kyThiCuaChuongTrinh(cls?.programme_code);   // P13: lớp KET / PET — Target theo thang Cambridge
  const cols: CotLuoi[] = [...cotLuoiNhap(lopThuong).flatMap((c): CotLuoi[] => (c.key === 'email' && nhapLh ? [c, COT_SDT] : [c])), ...(lopThuong || !cls?.route ? [] : [COT_LO_TRINH])];
  /* GD-5 dòng phụ lớp (lời 40): mọi lớp cùng một chi nhánh thì bỏ chi nhánh. */
  const motCn = new Set((classes.data ?? []).map((c: any) => c.branch_id)).size <= 1;
  const macDinh = cls ? tuanBatDauMacDinh({ lopThuong, khaiGiang: cls.start_date ?? null }, homNay) : null;
  const tuanChung = startWeek || macDinh || '';

  const doiLuoi = (f: (rs: Row[]) => Row[]) => { setRows(f); setPreview(null); };
  /* K4-L20: dòng nào cũng bỏ được, bỏ nhầm thì Hoàn tác. */
  const boDong = (i: number) => {
    const cu = rows[i];
    doiLuoi((rs) => (rs.length > 1 ? rs.filter((_, j) => j !== i) : [{}])); setMoDong(null);
    if (!dongTrong(cu)) toast.hoanTac(t('Đã bỏ dòng {n}', { n: i + 1 }), () => doiLuoi((rs) => [...rs.slice(0, i), cu, ...rs.slice(i)]), { key: 'them-hv-bo-dong' });
  };
  const setCell = (i: number, key: OLuoi, v: string) => doiLuoi((rs) => rs.map((r, j) => (j === i ? { ...r, [key]: v } : r)));

  /* ---- Đợt 77d: dán bảng từ Excel */
  const bc = useMemo<BoiCanhDan>(() => ({ homNay, luoi: 'them', cot: cotDanThem(lopThuong, !lopThuong && !!cls?.route, nhapLh), tvv: tvv.ds.map((x) => ({ id: x.id, ten: x.ten })), mon: null, kyThi: ktLop }),
    [homNay, lopThuong, cls?.route, nhapLh, tvv.ds, ktLop]);
  const hvDan = useMemo<HvDan[]>(() => rows.flatMap((r, i) => (dongTrong(r) ? [] : [{ id: i, ten: String(r.fullName ?? ''), dob: docNgayNhap(r.dob, homNay).iso, email: docEmail(r.email).email }])), [rows, homNay]);
  /** `o` = ô đang đứng lúc dán: "dòng|cột". */
  const moDan = (text: string, o?: string | null) => {
    if (!classId) { toast.push('error', t('Chọn lớp trước khi dán.')); return; }
    const [i, k] = o ? o.split('|') : [];
    const v = moVungDan(text, bc, { tai: k === 'consultantUserId' ? 'consultant' : k, tu: i === undefined ? 0 : hvDan.filter((x) => x.id < Number(i)).length, soHv: hvDan.length, truoc: cotTruoc.current });
    if (typeof v === 'string') toast.push('error', v); else { setBong(null); setVung(v); }
  };
  const batDan = (e: ClipboardEvent) => {
    const text = chuDan(e);
    const o = (e.target as Element).closest('[data-o]')?.getAttribute('data-o');
    if (busy || !text.trim() || (o && !nhieuO(text))) return;   // một ô dán vào lưới: như gõ
    e.preventDefault(); chotODangGo(e); moDan(text, o);
  };
  const danVaoLuoi = async (khop: KhopDan[], soCot: number, soHv: number) => {
    if (!vung) return;
    const cot = vung.cot.map((c) => c.f);
    /* Máy chủ đọc lại theo đúng bản đồ cột này; dòng trả về cùng thứ tự với vùng dán. */
    const { rows: ds } = await api.post<{ rows: (Row & Record<string, string>)[] }>('/intake/parse', { text: vung.text, classId, coTieuDe: vung.tieuDe, cot });
    /* Ghi mã thẳng lên dòng: giữ nguyên đối tượng, `loDaGui` / `hangDaThem` so theo đối tượng. */
    for (const x of rows) x[MA] ??= ++maDong.current;
    const sau: Row[] = [...rows], moi: LanDan['moi'] = [], o: LanDan['o'] = [];
    khop.forEach((k, x) => {
      const d = ds[x];
      if (k.id === null || !d) return;
      if (k.id === 'moi') { const m = { ...d, [MA]: ++maDong.current }; moi.push([m, x]); return; }
      const cu = sau[k.id], ghi: Row = { ...cu };
      const dat = (key: OLuoi | 'consultant', v: string | undefined) => { if (cu[key] !== v) { o.push([cu[MA]!, key, v, cu[key]]); if (v === undefined) delete ghi[key]; else ghi[key] = v; } };
      for (const [key, v] of Object.entries(d)) dat(key as CotNhap, String(v));
      if (d.consultant) dat('consultantUserId', undefined);   // chữ vừa dán thắng TVV đã chọn trước đó
      sau[k.id] = ghi;
    });
    const luoi = [...sau.filter((r) => !dongTrong(r)), ...moi.map(([r]) => r)];
    cotTruoc.current = cot;
    setLanDan({ chu: t('Đã dán {n} cột cho {m} HV', { n: soCot, m: soHv }), vung, moi, o });
    setCotTrong(new Set(cols.filter((c) => !c.batBuoc && c.key !== 'route' && c.key !== 'startWeek' && luoi.every((r) => !String(r[c.key] ?? '').trim())).map((c) => c.key))); setMoCot(new Set());
    doiLuoi(() => luoi); setMoDong(null); setKetQua(null); setPasteText(''); setMoODan(false); setVung(null);
  };
  /** Hoàn tác cả lần dán: ô còn đúng như lúc dán thì gỡ (ô của HV đang có về chữ cũ); dòng mới của lần dán không còn Họ tên thì đi cả dòng.
   *  Chọn lại cột: dòng còn ô gõ thêm ở lại, ghép sẵn với đúng dòng dán của nó (không ra dòng đôi); thôi giữa chừng hoặc Hoàn tác thì cũng đi. */
  const hoanDan = (chonLai = false) => {
    if (!lanDan) return;
    const moi = new Map(lanDan.moi.map(([r]) => [r[MA], r]));
    const giu = (x: Row) => (chonLai ? !dongTrong(x) : !!String(x.fullName ?? '').trim());
    const con = rows.flatMap((r) => {
      const goc = moi.get(r[MA]);
      if (goc) { const x = Object.assign(Object.fromEntries(Object.entries(r).filter(([k, v]) => v !== (goc as Record<string, unknown>)[k])), { [MA]: r[MA] }) as Row; if (chonLai) choGhep.current.add(r[MA]!); return giu(x) ? [x] : []; }
      const ds = lanDan.o.filter(([ma, k, v]) => ma === r[MA] && r[k] === v);
      if (!ds.length) return [r];
      const x = { ...r };
      for (const [, k, , cu] of ds) if (cu === undefined) delete x[k]; else (x as Record<string, unknown>)[k] = cu;
      return choGhep.current.has(r[MA]!) && !giu(x) ? [] : [x];
    });
    doiLuoi(() => (con.length ? con : [{}]));
    setMoDong(null); setLanDan(null);
    if (chonLai) setVung({ ...lanDan.vung, gan: Object.fromEntries(lanDan.moi.flatMap(([r, x]) => { const i = con.findIndex((y) => y[MA] === r[MA]); return i < 0 ? [] : [[x, i]]; })) });
  };

  /* Xem trước chạy TỰ ĐỘNG: người nhập thấy dòng nào cần sửa ngay khi vừa dán hoặc gõ xong, không đợi bấm Thêm.
     N205 A06: phản hồi / lỗi của lưới, lớp, tuần cũ bị bỏ ngay khi đầu vào đổi (kể cả trong 400 ms chờ) hay panel đóng. */
  const xemTruoc = useMemo(() => taoXemTruoc<{ rows: Row[]; classId: number; tuan: string; nhapLh: boolean }, Preview>(
    (x) => api.post<Preview>('/intake/preview', { rows: dongGui(x.rows, x.nhapLh), classId: x.classId, defaultStartWeek: x.tuan || null }),
    (r, x) => {
      setPreview(r);
      setTvv({ ds: r.tvv ?? [], macDinh: r.tvvMacDinh ?? null, dong: x.rows.map((_, i) => r.rows.find((y) => y.row === i + 1)?.consultantUserId) });
      setMonCfg({ ds: r.monLop ?? null, co: !!r.coTheDoiMon }); setNhapLh(!!r.nhapLienHe);
    },
    (e: any) => toast.push('error', e?.message)), [toast]);
  const guiSdt = nhapLh && rows.some((r) => !!String(r.phone ?? '').trim());   // chưa dòng nào có SĐT thì biết quyền xong không phải xem trước lại
  useEffect(() => xemTruoc.huy, [xemTruoc]);
  useEffect(() => {
    if (!classId) { xemTruoc.huy(); setPreview(null); return; }
    xemTruoc.doi({ rows, classId, tuan: tuanChung, nhapLh: guiSdt });
  }, [rows, classId, tuanChung, guiSdt, xemTruoc]);

  const vanDe = (i: number) => (dongTrong(rows[i]) ? [] : pv?.rows.find((x) => x.row === i + 1)?.issues ?? []);
  const coLoi = (i: number) => vanDe(i).some((x) => x.muc === 'loi');
  const hangCoDuLieu = rows.map((_, i) => i).filter((i) => !dongTrong(rows[i]));
  const san = pv ? hangCoDuLieu.filter((i) => !coLoi(i)).length : 0;
  const canSua = pv ? hangCoDuLieu.filter((i) => coLoi(i)).length : 0;

  const hop = useHopGiaoViec();
  /** `giao` chỉ có khi lưu từ hộp báo giao việc: false = "Chỉ thêm HV". */
  const commit = async (giao?: boolean) => {
    lf.bam();
    if (busy || loiLo.length > 0) return;
    const viec = pv?.viec ?? [];
    if (viec.length && giao === undefined) {
      hop.mo({ tieuDe: t('Thêm {hv} HV và giao {n} việc', { hv: san, n: viec.length }), viec, chi: t('Chỉ thêm HV'), chinh: t('Thêm và giao việc'), luu: commit });
      return;
    }
    setBusy(true);
    /* RA-LUONG-13: chụp đúng các dòng đã gửi — trong lúc chờ người dùng có thể sửa / dán đè lưới; bỏ dòng theo ĐỐI TƯỢNG đã gửi, không theo chỉ số lưới hiện tại. */
    const gui = rows;
    loDaGui.current ??= gui;
    try {
      const r = await api.post<KetQua>('/intake/commit', {
        rows: dongGui(gui, nhapLh), classId, defaultStartWeek: tuanChung || null, idempotencyKey: idempotencyKey.current, monDangKy: monCfg?.co ? mon : null,
        ...(giao === false ? { taoViec: false } : {}),
      });
      /* K2-21: panel Ở LẠI — bỏ các dòng đã thêm, giữ dòng còn lỗi để sửa rồi thêm tiếp (khoá mới, không trả lại kết quả cũ). */
      idempotencyKey.current = moiKhoa(); loDaGui.current = null;
      const daThem = new Set(gui.filter((_, j) => r.hangDaThem.includes(j + 1)));
      const conDong = luoiNay.current.some((x) => !daThem.has(x) && !dongTrong(x));
      doiLuoi((rs) => { const con = rs.filter((x) => !daThem.has(x)); return con.length ? con : [{}]; });
      setMoDong(null);
      setKetQua(r);
      if (r.added > 0) { onDone(); setLanDan(null); if (!conDong) { setMoODan(true); setCotTrong(new Set()); } classes.reload(); }   // A2-22: chip lớp đếm lại số em sau khi thêm
      /* R2 C5: thêm nhầm lô → Hoàn tác = cả lô vào Thùng rác; toast sau đó có Hoàn tác (khôi phục) như Xoá học viên. */
      if (r.added > 0 && r.nhap) {
        const key = `nhap-hv-${r.nhap}`;
        const lamMoi = () => { lamMoiHocVien(); classes.reload(); onDone(); };
        const so = giao ? viec.length : 0, chu = kemGiao(t('Đã thêm {n} học viên', { n: r.added }), so);
        const hoan = async () => {
          try {
            const k = await api.post<{ ok: number[]; thungRac: number[]; failed: { message: string }[] }>('/intake/hoan-tac', { nhap: r.nhap });
            setKetQua(null); lamMoi();
            if (k.failed.length) toast.push('error', t('Bỏ {ok} học viên, lỗi {loi}: {ly}', { ok: k.ok.length, loi: k.failed.length, ly: k.failed[0].message }), { key });
            else hoanTacXoaLo(toast, k.thungRac, t('Đã bỏ {n} học viên vừa thêm', { n: k.ok.length }), key, lamMoi);
            return !k.failed.length;
          } catch (e: any) { toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.'), { key }); return false; }
        };
        /* 43c: còn dòng cần sửa thì ở lại lưới; thêm hết rồi mới sang khung việc. */
        if (conDong || !moVuaSinh(r.viecSinh, { chu, so, hoan, dong: onClose })) toast.hoanTac(chu, () => void hoan(), { key });
      }
      else toast.push('info', t('Chưa thêm được dòng nào — xem cột Trạng thái.'));
    } catch (e: any) {
      const truoc: KetQua | undefined = e?.status === 409 ? e.details?.loTruoc : undefined;
      if (truoc && loDaGui.current) {
        /* N205 A05: lô gửi trước (mất phản hồi) ĐÃ lưu, lưới đã khác lô đó — bỏ đúng các dòng lô đó đã thêm (dòng sửa sau vẫn ở lại), khoá mới cho lần Thêm sau. */
        const daThem = new Set(loDaGui.current.filter((_, j) => truoc.hangDaThem.includes(j + 1)));
        idempotencyKey.current = moiKhoa(); loDaGui.current = null;
        doiLuoi((rs) => { const con = rs.filter((x) => !daThem.has(x)); return con.length ? con : [{}]; });
        if (truoc.added > 0) { onDone(); setLanDan(null); classes.reload(); }
        toast.push('info', t('Nhóm gửi trước đã lưu {n} học viên — kiểm lại lưới rồi bấm Thêm lần nữa.', { n: truoc.added }));
      } else if (giao !== undefined) throw e;   // hộp báo giao việc ở lại, hiện lỗi + Thử lại
      else toast.push('error', e.message);        // giữ nguyên lưới + khoá (lô có thể đã lưu): thử lại không tạo trùng
    } finally { setBusy(false); }
  };

  const denDongCanSua = () =>
    document.querySelector('[data-needs-fix="true"]')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });

  /* CA2-10: bỏ câu giải thích dưới ô — chỉ giữ chỗ người nhập phải tự chọn. */
  const goiYTuan = cls && !macDinh ? t('Lớp chưa có ngày khai giảng.') : null;

  const hoSoLop = classId ? `/hoc-vien/lop/${classId}` : null;

  if (lichSu && classId) {
    return <LichSuThayDoi loai="nhap-hv" id={classId} dong2={[t('Thêm học viên'), cls?.code]} quayLai={{ nhan: t('Thêm học viên'), onClick: () => setLichSu(false) }} onClose={onClose} />;
  }
  if (vung) {
    return <BangDan ve={t('Thêm học viên')} lop={cls?.code} bc={bc} vung={vung} doi={setVung} truoc={cotTruoc.current} hv={hvDan} onDan={danVaoLuoi} onThoi={() => { setVung(null); if (choGhep.current.size) doiLuoi((rs) => { const con = rs.filter((r) => !choGhep.current.has(r[MA]!) || String(r.fullName ?? '').trim()); return con.length ? con : [{}]; }); }}
      so={(id, key, v) => {
        const r = rows[id] ?? {};
        const cu = key === 'consultant' ? tvv.ds.find((x) => String(x.id) === String(r.consultantUserId ?? tvv.dong[id] ?? ''))?.ten ?? r.consultant ?? '' : String(r[key as CotNhap] ?? '');
        return { cu: (key === 'dob' || key === 'startWeek') && ISO_NGAY.test(cu) ? hienONgay(cu, key === 'dob' ? 'ngay' : 'tuan', homNay) || cu : cu, khac: !!v && cu !== v };
      }} />;
  }
  /* Đợt 80b: lưới FT đã kín 1440 → SĐT HV nằm ở hàng "Cột trống" tới khi bấm hoặc dán có số; lớp thường còn chỗ nên hiện sẵn. */
  const trong = nhapLh && !lopThuong ? new Set<CotNhap>([...cotTrong, 'phone']) : cotTrong;
  const an = new Set(cols.filter((c) => trong.has(c.key) && !moCot.has(c.key) && rows.every((r) => !String(r[c.key] ?? '').trim())).map((c) => c.key));
  const cotHien = cols.filter((c) => !an.has(c.key));
  /* Sau khi dán (mẫu v80): Họ tên và Email rộng theo chữ dài nhất, ô không viền, TVV + Trạng thái đứng yên; lưới rộng hơn khung thì cuộn ngang.
     Chưa dán: bề rộng cũ (08/12), phần dư tới khung 1396 dồn cho Họ tên + Email. ponytail: 8,2 px một chữ, đủ cho phông 14; lệch thì đo bằng canvas. */
  const phang = !moODan || !!lanDan, theoChu = (k: CotNhap, it: number) => Math.max(it, Math.min(300, Math.ceil(Math.max(0, ...rows.map((r) => String(r[k] ?? '').length)) * 8.2) + (k === 'email' ? 32 : 24)));
  const rong0 = (k: CotNhap) => (phang ? (k === 'fullName' ? theoChu(k, 150) : k === 'email' ? theoChu(k, 130) : RONG_PHANG[k]) : undefined) ?? RONG[k] ?? 0;
  const rongTt = phang ? 100 : RONG_TRANG_THAI, tongTheo = (rongCot: (k: CotNhap) => number, tvvPx: number) => 32 + cotHien.reduce((n, c) => n + rongCot(c.key), 0) + tvvPx + rongTt;
  /* Quá khung mà co TVV, Email, Họ tên (tới `CO_TOI`) thì vừa: co lần lượt, để không cột nào nằm dưới TVV đứng yên. Co hết vẫn quá thì giữ nguyên, cuộn ngang. */
  const CO_TOI = { tvv: 126, email: 130, fullName: 150 };
  let thua = phang && tongTheo((k) => (k === 'email' || k === 'fullName' ? CO_TOI[k] : rong0(k)), CO_TOI.tvv) <= KHUNG_LUOI ? Math.max(0, tongTheo(rong0, 154) - KHUNG_LUOI) : 0;
  const co = (px: number, toi: number) => { const b = Math.min(thua, Math.max(0, px - toi)); thua -= b; return px - b; };
  const rongTvv = phang ? co(154, CO_TOI.tvv) : RONG_TVV, rongEmail = cotHien.some((c) => c.key === 'email') ? co(rong0('email'), CO_TOI.email) : 0, rongTen = co(rong0('fullName'), CO_TOI.fullName);
  const rong = (k: CotNhap) => (k === 'email' ? rongEmail : k === 'fullName' ? rongTen : rong0(k));
  const tongRong = tongTheo(rong, rongTvv);
  const du = Math.max(0, KHUNG_LUOI - tongRong), coEmail = cotHien.some((c) => c.key === 'email');
  const duCot = (k: CotNhap) => (k === 'fullName' ? (coEmail ? Math.floor(du * 0.45) : du) : k === 'email' ? du - Math.floor(du * 0.45) : 0);   // màn hẹp (`--d:0`) không cộng
  return (
    <KhungPanel hd="them-hv" tieuDe={t('Thêm học viên')} lop={cls?.code} rong="toan" onDong={onClose}
      chan={{
        /* Luật S3 (I1): có dòng đã gõ hoặc chữ trong ô dán → "Huỷ thay đổi". */
        daSua: !!pasteText.trim() || rows.some((r) => !dongTrong(r)), huy: { onClick: onClose, disabled: busy },
        conThieu: lf.conThieu(loiLo),
        phu: pv && hangCoDuLieu.length > 0 && (
          <span className="text-xs text-slate-400 tabular-nums">
            {t('{n} dòng sẵn sàng', { n: san })}
            {canSua > 0 && <> · <button type="button" className="link inline-flex min-h-[44px] items-center appearance-none border-0 bg-transparent p-0 text-xs sm:min-h-0"
              onClick={denDongCanSua}>{t('{n} dòng cần sửa', { n: canSua })}</button></>}
          </span>
        ),
        chinh: (
          <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={() => void commit()}
            disabled={busy || (!!classId && (!pv || san === 0))}>
            {busy ? t('Đang lưu…') : san > 0 ? t('Thêm {n} học viên', { n: san }) : t('Thêm học viên')}
          </button>
        ),
      }}>
      <div className="space-y-4 pt-3">
        {/* LỚP VÀ TUẦN BẮT ĐẦU — hai quyết định của CẢ LÔ, đặt ở trên cùng: lớp quyết định lưới có những cột nào. */}
        <div className="surface-2 rounded-lg p-3 grid gap-3 sm:grid-cols-2">
          <Field label={t('Thêm vào lớp')} required loi={lf.loiCua(loiLo, 'lop')}>
            {/* Rà ngoài 01 B4: lỗi tải ≠ "Đang tải…" — báo tại ô + Thử lại; dòng đã gõ / ô dán giữ nguyên. */}
            {classes.error && !classes.data ? <LoiTaiNho id={lf.oId('lop')} chu={t('Không tải được lớp.')} onRetry={classes.reload} className="" /> :
            <ChonLop ariaLabel={t('Thêm vào lớp')} {...lf.o(loiLo, 'lop')} value={classId} khongKhop={classes.data ? undefined : t('Đang tải…')}
              onChange={(id) => {
                setClassId(id); cotTruoc.current = null; setStartWeek(''); setTuanSai(null); setKetQua(null); setPreview(null); setLanDan(null); setCotTrong(new Set()); setMon(null); setMonCfg(null); setNhapLh(false);
                /* TVV-THEM: đổi lớp = có thể đổi chi nhánh → bỏ TVV đã chọn, theo mặc định của lớp mới. */
                setTvv({ ds: [], dong: [], macDinh: null }); doiLuoi((rs) => rs.map(({ consultantUserId: _bo, ...r }) => r as Row));
              }}
              ds={(classes.data ?? []).map((c: any) => ({ id: c.id, ma: c.code,
                phu: phuLop({ ct: c.programme_name, cn: motCn ? null : c.branch_code, siSo: c.student_count, tuan: tuanHoc(c.start_date, homNay) }) }))} />}
          </Field>
          <Field label={t('Tuần bắt đầu LT')} luat={t('Mặc định cho mọi dòng; cột tuần dán từ Excel vẫn thắng.')} hint={goiYTuan ?? undefined}>
            <ONgay kieu="tuan" value={tuanChung} chuSai={tuanSai} onSai={setTuanSai} onChange={(v) => { setTuanSai(null); setStartWeek(v); setPreview(null); }} />
          </Field>
          {/* N155: môn học của cả lô (FT: L · R · W1 · W2 · S; lớp thường: môn chương trình), mặc định đủ môn; đổi riêng từng em ở Sửa thông tin. */}
          {classId && monCfg?.co && (
            <Field label={t('Môn học')} luat={t('Áp cho mọi dòng; đổi riêng từng HV ở Sửa thông tin.')}>
              <NutMon ariaLabel={t('Môn học')} value={mon} onChange={setMon} ds={monCfg.ds} />
            </Field>
          )}
        </div>

        {/* Ô dán: dán là mở bảng chọn cột; chỉ chữ gõ tay mới cần nút đọc. */}
        {moODan && (
          <div className="space-y-2">
            <label className="block">
              <span className="label">{t('Dán vùng bảng từ Excel / Google Sheets')}</span>
              <textarea ref={oDan} className="field text-sm" rows={3} disabled={!classId}
                placeholder={classId ? t('Dán vào đây, hoặc vào ô bất kỳ trong lưới') : t('Chọn lớp trước')}
                value={pasteText} onChange={(e) => setPasteText(e.target.value)} onPaste={batDan} />
            </label>
            {!!pasteText.trim() && (
              <div className="flex justify-end">
                <button type="button" className="btn btn-sm min-h-[44px] w-full justify-center sm:w-auto sm:min-h-0" onClick={() => moDan(pasteText)} disabled={!classId}>{t('Đọc nội dung đã dán')}</button>
              </div>
            )}
          </div>
        )}
        {(lanDan || !moODan || trong.size > 0) && (
          <div className="flex min-h-[32px] flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            {lanDan && (
              <span className="inline-flex flex-wrap items-center gap-x-3.5 gap-y-1" role="status">
                <span className="text-slate-200"><span className="text-ok" aria-hidden>✓</span> {lanDan.chu}</span>
                <button type="button" className={NUT_CHU} disabled={busy} onClick={() => hoanDan()}>{t('Hoàn tác')}</button>
                <button type="button" className={NUT_CHU} disabled={busy} onClick={() => hoanDan(true)}>{t('Chọn lại cột')}</button>
              </span>
            )}
            {!moODan && <button type="button" className={NUT_CHU} onClick={() => { setMoODan(true); requestAnimationFrame(() => oDan.current?.focus()); }}>{t('Dán thêm')}</button>}
            {trong.size > 0 && (
              <span className="ml-auto flex flex-wrap items-center gap-1.5" role="group" aria-label={t('Cột trống')}>
                <span className="mr-1 text-dim">{t('Cột trống')}</span>
                {cols.filter((c) => trong.has(c.key)).map((c) => (
                  <button key={c.key} type="button" aria-pressed={!an.has(c.key)} className={`btn btn-sm min-h-[44px] sm:min-h-0${an.has(c.key) ? '' : ' !border-[color:var(--accent)] !bg-[color:var(--accent-soft)]'}`}
                    onClick={() => setMoCot((m) => { const n = new Set(m); if (n.has(c.key)) n.delete(c.key); else n.add(c.key); return n; })}>{an.has(c.key) ? '+' : '✓'} {nhanCot(c.nhan)}</button>
                ))}
              </span>
            )}
          </div>
        )}

        {ketQua && ketQua.added > 0 && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <Outcome tone="ok" mark="✓">
              {t('Đã thêm {n} học viên vào {lop}', { n: ketQua.added, lop: cls?.code ?? t('lớp') })}
              {ketQua.mt?.soEm ? ` · ${t('đã lên lịch MT cho {n} HV', { n: ketQua.mt.soEm })}` : ''}
            </Outcome>
            {!!ketQua.mt?.soLuotLichSu && (
              <span className="text-xs text-soon tabular-nums">
                {t('{n} MT cũ chưa có điểm ({em})', { n: ketQua.mt.soLuotLichSu, em: t('{n} HV', { n: ketQua.mt.soEmCoLichSu }) })}
              </span>
            )}
            {ketQua.mt?.luotLichSuDau && (
              <Link className="link text-xs" to={duongDotTest({ id: ketQua.mt.luotLichSuDau, kind: 'mock' })}>{t('Nhập điểm MT cũ')}</Link>
            )}
            {hoSoLop && pathname !== hoSoLop && <Link className="link text-xs" to={hoSoLop}>{t('Mở hồ sơ lớp')}</Link>}
            <button type="button" className="link appearance-none border-0 bg-transparent p-0 text-xs max-sm:py-2" onClick={() => setLichSu(true)}>{t('Lịch sử')}</button>
          </div>
        )}

        <div className="overflow-x-auto" onPaste={batDan}>
          {/* TVV-THEM: màn hẹp chữ ô nhập to hơn (16 px) — lưới cuộn ngang sẵn, nên mọi cột rộng thêm 20 % (`--k`), 1440 giữ vừa khung. */}
          <table className={`${phang ? 'lh-phang lh-them ' : ''}w-full table-fixed text-sm [--k:1] [--d:1] max-sm:[--k:1.2] max-sm:[--d:0] [&_td_input.field:not(.text-center)]:!pl-1.5`}
            style={{ minWidth: `calc((${tongRong}px + ${du}px * var(--d)) * var(--k))` }}>
            <colgroup>
              {[[32, 0], ...cotHien.map((c) => [rong(c.key), duCot(c.key)]), [rongTvv, 0], [rongTt, 0]].map(([w, d], i) => <col key={i} style={{ width: `calc((${w}px + ${d}px * var(--d)) * var(--k))` }} />)}
            </colgroup>
            <thead>
              <tr>
                <th className={`th ${DEM_TH}`}>#</th>
                {cotHien.map((c) => (
                  <Th key={c.key} hint={c.key === 'target' && ktLop ? t('{ten}: số nguyên {min}–{max}, không KCK. Bỏ trống = chưa có Target.', { ten: ktLop.ten, min: ktLop.min, max: ktLop.max }) : c.key === 'soMt' && lopThuong ? GOI_Y_SO_MT_THUONG : GOI_Y_COT[c.key]} align={c.so ? 'right' : 'left'} className={BAND.has(c.key) ? '!px-0.5' : c.key === 'fullName' ? `${DEM_TH} sticky-col` : c.key === 'daThiToiMt' || c.key === 'soMt' || (phang && c.key === 'startWeek') ? `${DEM_TH} !whitespace-normal` : DEM_TH}>
                    {nhanCot(c.nhan)}{c.batBuoc && <span className="text-bad"> *</span>}
                  </Th>
                ))}
                <Th className={`${DEM_TH} lh-tvv`} hint={t('Không bắt buộc. TVV thêm HV thì mặc định là chính TVV đó — đổi hoặc bỏ trống được.')}>{t('TVV')}</Th>
                <Th className={`${DEM_TH} lh-tt`}>{t('Trạng thái')}</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => {
                const ds = vanDe(i);
                const nLoi = ds.filter((x) => x.muc === 'loi').length;
                const nLuuY = ds.length - nLoi;
                const mo = moDong === i && ds.length > 0;
                const giaTriTuan = String(r.startWeek ?? '') || tuanChung;
                /* #9: ô trống = lộ trình lớp; chữ dán không phải mã (sai / chữ lạ) giữ ô gõ — xem trước báo lưu ý, lưu theo lớp. */
                const ltGo = maLoTrinhNhap(r.route);
                const ltO = ltGo || cls?.route || '';
                const ltKhac = cols.includes(COT_LO_TRINH) && ltGo === ROUTE_KHAC;
                const loiTenLt = ltKhac && ds.find((x) => x.field === 'routeTen');
                /* TVV-THEM: đã chọn ở ô thắng; chưa chọn → máy chủ quyết (cột chữ dán khớp tên / người thêm là TVV). */
                const tvvChon = r.consultantUserId !== undefined ? r.consultantUserId : tvv.dong[i] !== undefined ? tvv.dong[i] : tvv.macDinh;
                const loiTvv = ds.some((x) => x.field === 'consultantUserId' && x.muc === 'loi');   // chữ dán không khớp TVV nào: ô đỏ, hiện chữ đã dán
                const tvvId = tvvChon === '' || tvvChon == null ? null : Number(tvvChon);
                return (
                  <Fragment key={i}>
                    <tr data-needs-fix={nLoi > 0 ? 'true' : undefined} className="group/dong">
                      <td className="td relative px-2 py-1.5 text-xs tabular-nums text-slate-500">{i + 1}
                        {(rows.length > 1 || !dongTrong(r)) && <button type="button" className={`${NUT_DONG_NHO} absolute left-0.5 top-1/2 -translate-y-1/2 !bg-[color:var(--surface)] opacity-0 focus-visible:opacity-100 group-hover/dong:opacity-100 [@media(hover:none)]:opacity-100`}
                          disabled={busy} aria-label={t('Bỏ dòng {n}', { n: i + 1 })} onClick={() => boDong(i)}>✕</button>}
                      </td>
                      {cotHien.map((c) => {
                        const cua = ds.filter((x) => x.field === c.key);
                        const loiO = cua.some((x) => x.muc === 'loi');
                        const vien = loiO ? ' border-late' : cua.length ? ' border-soon' : '';
                        const title = cua.map((x) => dich(x.message)).join(' · ') || undefined;
                        const nhan = t('{cot} dòng {n}', { cot: nhanCot(c.nhan), n: i + 1 });
                        return (
                          <td key={c.key} data-o={`${i}|${c.key}`} className={`td ${BAND.has(c.key) ? 'px-0.5' : 'px-1.5'} py-1.5${c.key === 'fullName' ? ' sticky-col' : '' /* N534: 1280 còn cuộn ngang, cột tên đứng yên */}`}>
                            {c.key === 'route' && LO_TRINH_NHAP.includes(ltO) ? (
                              <select className={`field !pl-1 !pr-0${vien}`} aria-label={nhan} title={title} aria-invalid={loiO || undefined} value={ltO}
                                onChange={(e) => setCell(i, 'route', e.target.value === cls?.route ? '' : e.target.value)}>
                                {LO_TRINH_NHAP.map((k) => <option key={k} value={k}>{maLoTrinhNgan(k)}</option>)}
                              </select>
                            ) : c.key === 'soMt' && ltKhac ? (
                              <span className="block text-right text-slate-500">{O_TRONG}</span>
                            ) : c.key === 'startWeek' ? (   /* chữ gõ sai, dán sai nằm trong lưới (`chuSai`): mở bảng dán không mất, máy chủ vẫn chặn dòng đó */
                              <span className={phang ? 'lh-ngay' : undefined}><ONgay gon kieu="tuan" value={ISO_NGAY.test(giaTriTuan) ? giaTriTuan : ''} chuSai={ISO_NGAY.test(giaTriTuan) ? null : giaTriTuan} onSai={(v) => setCell(i, 'startWeek', v)} loc ariaLabel={nhan} invalid={loiO}
                                onChange={(v) => setCell(i, 'startWeek', v === tuanChung ? '' : v)} /></span>
                            ) : c.key === 'dob' ? (
                              /* Quyết định 06/10: ô ngày = gõ + nút lịch (như Sửa cả lớp). */
                              <span className={phang ? 'lh-ngay' : undefined}><ONgay gon kieu="ngay" value={ISO_NGAY.test(String(r.dob ?? '')) ? String(r.dob) : ''} chuSai={ISO_NGAY.test(String(r.dob ?? '')) ? null : String(r.dob ?? '')} onSai={(v) => setCell(i, 'dob', v)} loc ariaLabel={nhan} invalid={loiO}
                                toiDa={homNay} onChange={(v) => setCell(i, 'dob', v)} /></span>
                            ) : (
                              <input
                                onMouseEnter={(e) => moBong(i, c.key, e.currentTarget)} onFocus={(e) => moBong(i, c.key, e.currentTarget)}
                                onMouseLeave={(e) => { if (document.activeElement !== e.currentTarget) dongBong(i, c.key); }}
                                className={`field${BAND.has(c.key) ? ' !px-1 text-center tabular-nums' : c.so ? ' text-right tabular-nums' : ''}${c.key === 'email' ? ' placeholder:font-bold placeholder:text-late' : ''}${vien}`}
                                value={String(r[c.key] ?? '')}
                                type={c.key === 'email' ? 'email' : c.key === 'phone' ? 'tel' : 'text'}
                                inputMode={c.key === 'target' ? undefined : c.so ? 'decimal' : c.key === 'email' ? 'email' : undefined}
                                placeholder={c.key === 'email' && !dongTrong(r) ? t('Thiếu') : undefined}
                                autoComplete="off"
                                maxLength={c.key === 'entryGrammar' ? 20 : c.key === 'phone' ? LIEN_HE_TOI_DA.sdt : undefined}
                                title={title}
                                aria-invalid={loiO || undefined}
                                aria-label={nhan}
                                onChange={(e) => { setCell(i, c.key, e.target.value); moBong(i, c.key, e.target); }}
                                onBlur={(e) => { dongBong(i, c.key); if (c.key === 'target') { const v = chuanOTarget(e.target.value); if (v !== e.target.value) setCell(i, 'target', v); }
                                  if (c.key === 'examDate') { const d = docNgayNhap(e.target.value, homNay, { choThang: true }).iso, v = d && ngayGon(d); if (v && v !== e.target.value) setCell(i, 'examDate', v); } }}   // K7: dd/mm/yy, vừa cột
                              />
                            )}
                          </td>
                        );
                      })}
                      <td data-o={`${i}|consultantUserId`} className="td lh-tvv px-0.5 py-1.5">{/* PTA rà 08/12: đệm 2 px — ô TVV 120 đủ kính lúp + "Chọn" + mũi tên */}
                        <ChonNguoi nhom="nhan_vien" choToi={false} choNgoai={false} anh ds={tvv.ds} choTrong={t('— Chưa chọn —')} placeholder={loiTvv && r.consultant ? r.consultant : t('Chọn')} invalid={loiTvv}
                          ariaLabel={t('{cot} dòng {n}', { cot: t('TVV'), n: i + 1 })}
                          value={tvvId ? { kieu: 'tai_khoan', id: tvvId, ten: tvv.ds.find((x) => x.id === tvvId)?.ten ?? `#${tvvId}` } : null}
                          onChange={(x) => setCell(i, 'consultantUserId', x?.kieu === 'tai_khoan' ? String(x.id) : '')}
                          khongKhop={(go) => t('Không có tư vấn viên khớp “{go}”', { go })} />
                      </td>
                      <td className="td lh-tt px-2 py-1.5 whitespace-nowrap text-xs">
                        {dongTrong(r) || !pv ? <OTrong />
                          : ds.length === 0 ? <span className="text-ok">✓ {t('Sẵn sàng')}</span>
                          : (
                            <button type="button" aria-expanded={mo} onClick={() => setMoDong(mo ? null : i)}
                              className={`inline-flex min-h-[44px] items-center gap-1.5 appearance-none border-0 bg-transparent p-0 text-xs sm:min-h-0 ${nLoi ? 'text-late' : 'text-soon'}`}>
                              {[nLoi && t('{n} lỗi', { n: nLoi }), nLuuY && t('{n} lưu ý', { n: nLuuY })].filter(Boolean).join(' · ')}
                              <MuiChev noi nho mo={mo} />
                            </button>
                          )}
                      </td>
                    </tr>
                    {ltKhac && (
                      <tr>
                        <td colSpan={cotHien.length + 3} className="td px-1.5 py-1.5">
                          <label className="ml-auto mr-[160px] flex w-full max-w-[420px] items-center gap-2 text-xs text-slate-300">
                            <span className="shrink-0">{t('Tên lộ trình')}<span className="text-bad"> *</span></span>
                            <input className={`field${loiTenLt ? ' border-late' : ''}`} maxLength={TEN_LO_TRINH_TOI_DA} autoComplete="off" placeholder={t('Ví dụ: Speaking 1-1')}
                              aria-label={t('{cot} dòng {n}', { cot: t('Tên lộ trình'), n: i + 1 })} aria-invalid={!!loiTenLt || undefined} title={loiTenLt ? dich(loiTenLt.message) : undefined}
                              value={String(r.routeTen ?? '')} onChange={(e) => setCell(i, 'routeTen', e.target.value)} />
                          </label>
                        </td>
                      </tr>
                    )}
                    {mo && (
                      <tr>
                        <td colSpan={cotHien.length + 3} className="td surface-2 px-2 py-2 text-[13px] text-slate-200">
                          {/* Chi tiết trải ngang nhưng neo ở mép trái vùng cuộn — trên điện thoại vẫn đọc được, không phải cuộn ngang. */}
                          <div className="sticky left-0 max-w-[calc(100vw-4rem)] whitespace-normal">
                            {t('Dòng {n}', { n: i + 1 })}
                            {ds.map((x, k) => (
                              <span key={k}> · <b className={x.muc === 'loi' ? 'text-late' : 'text-soon'}>{dich(nhanCotNhap(x.field))}</b>: {dich(x.message)}</span>
                            ))}
                            <button type="button" className="link ml-3 inline-flex min-h-[44px] items-center appearance-none border-0 bg-transparent p-0 text-xs align-middle sm:min-h-0" disabled={busy}
                              onClick={() => boDong(i)}>
                              {t('Xoá dòng này')}
                            </button>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
        {bong && rows[bong.i]?.[bong.k as keyof Row] ? createPortal(
          <span className="bong-o" style={{ left: bong.x, top: bong.y }} aria-hidden="true">{String(rows[bong.i][bong.k as keyof Row])}</span>, document.body) : null}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={() => doiLuoi((rs) => [...rs, {}])}>
            {t('+ Thêm dòng')}
          </button>
        </div>
      </div>
      {hop.hop}
    </KhungPanel>
  );
}
