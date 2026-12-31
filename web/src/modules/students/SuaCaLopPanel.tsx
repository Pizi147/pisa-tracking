import { useEffect, useMemo, useRef, useState, type ClipboardEvent } from 'react';
import { api } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { taoLuot } from '../../lib/luuChac.ts';
import { useToast } from '../../ui/Toast.tsx';
import { KhungPanel, Truong } from '../../ui/KhungPanel.tsx';
import { ConfirmDialog } from '../../ui/Drawer.tsx';
import { useHoiDoiMt, type MtSeDoi } from '../../ui/HopDoiMt.tsx';
import { ErrorState, NutChon, Skeleton, Th } from '../../ui/ui.tsx';
import { NutMon } from '../../ui/NutMon.tsx';
import { ONgay } from '../../ui/ONgay.tsx';
import { HIEN_PH, KCK, chuMon, LIEN_HE_TOI_DA, NHAN_LIEN_HE, QUAN_HE_GOI_Y, TRUONG_LIEN_HE, chiaLoSuaCaLop, ROI_LOP_SUA_CA_LOP, chuTargetKck, chuanOTarget, tachKck, fmtBand, bandWriting, hienONgay, type KyThi, type VanDeNhap } from '@shared/domain/index.ts';
import { ChonNguoi, type NguoiTrongDs } from '../../ui/PeoplePicker.tsx';
import { dich, t } from '@shared/i18n/index.ts';
import { noiTen } from './hangLoatEm.ts';
import { cotDanSua, khoaODan, type BoiCanhDan, type HvDan, type KhopDan } from '@shared/domain/danBang.ts';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { BangDan, chotODangGo, chuDan, moVungDan, nhieuO, type VungDan } from './BangDan.tsx';

type Cot = 'fullName' | 'dob' | 'email' | 'consultantUserId' | 'phone' | 'parentName' | 'parentRelation' | 'parentPhone' | 'startWeek' | 'examDate' | 'target' | 'baseline' | 'monDangKy' | 'dvL' | 'dvR' | 'dvW1' | 'dvW2' | 'dvW' | 'dvS' | 'dvGrammar';
type DongGoc = {
  studentId: number; fullName: string; dob: string | null; email: string | null; coLoTrinh: boolean;
  /** PR-OV2b: TVV = người; `consultantName` = chữ cũ, chỉ để đọc. */
  consultantUserId: number | null; consultantName: string | null;
  startWeek: string | null; examDate: string | null; target: number | string | null; baseline: number | null;
  /** N195: đầu vào từng ô, mọi lớp (`baseline` = Overall, chỉ FT): L · R · W1 · W2 · W gộp · S band, Grammar chữ. */
  dvL?: number | null; dvR?: number | null; dvW1?: number | null; dvW2?: number | null; dvW?: number | null; dvS?: number | null; dvGrammar?: string | null;
  phone: string | null; parentName: string | null; parentRelation: string | null; parentPhone: string | null;
  /** P8 (N13; N155: cả lớp thường — `monLop`): môn đăng ký; null = đủ môn. */
  laFt?: boolean; monDangKy?: string[] | null;
  /** QUYEN-CN: sửa được ô Liên hệ của em này (vai ở chi nhánh EM — máy chủ chặn cùng luật lúc lưu). */
  nhapLienHe: boolean;
};
/** `nhapLienHe` (OV-10b): cột Liên hệ — QL / Quản trị; GVCN không thấy (chủ SP 13/10). QUYEN-CN: hiện khi có em sửa được; em không sửa được → ô chỉ đọc. */
/** `coTheDoiTuan` ([XM-C1]): cột Tuần bắt đầu — QL, Quản trị, GVCN, TVV, Admin chi nhánh lớp; CX khoá. */
type DuLieu = { lop: { id: number; code: string }; lopThuong: boolean; kyThi?: KyThi | null; coTheSuaTarget: boolean; coTheDoiTuan: boolean; nhapLienHe: boolean; rows: DongGoc[]; tvv: NguoiTrongDs[]; coMonHoc?: boolean; coTheDoiMon?: boolean; monLop?: { k: string; nhan: string }[] | null };
type XemTruoc = { rows: { studentId: number; issues: VanDeNhap[] }[]; mtSeDoi: MtSeDoi[]; monHoc?: { studentId: number; dong: string[] }[] };

/** Đợt 77d (mẫu v80, câu 9 N581): ba nhóm cột, mở sẵn Học tập; `rong` là bề rộng tối thiểu, phần dư của khung chia theo tỉ lệ. */
type Nhom = 'ho-so' | 'hoc' | 'vao';
const NHOM: { k: Nhom; nhan: string }[] = [{ k: 'ho-so', nhan: t('Hồ sơ') }, { k: 'hoc', nhan: t('Học tập') }, { k: 'vao', nhan: t('Đầu vào') }];
const COT: { key: Cot; nhan: string; rong: number; so?: boolean; nhom?: Nhom }[] = [
  { key: 'fullName', nhan: t('Họ và tên'), rong: 220 },
  { key: 'dob', nhan: t('Ngày sinh'), rong: 150, nhom: 'ho-so' }, { key: 'email', nhan: 'Email', rong: 240, nhom: 'ho-so' },
  { key: 'phone', nhan: dich(NHAN_LIEN_HE.phone), rong: 150, nhom: 'ho-so' }, { key: 'parentName', nhan: dich(NHAN_LIEN_HE.parentName), rong: 190, nhom: 'ho-so' },
  { key: 'parentRelation', nhan: dich(NHAN_LIEN_HE.parentRelation), rong: 110, nhom: 'ho-so' }, { key: 'parentPhone', nhan: dich(NHAN_LIEN_HE.parentPhone), rong: 150, nhom: 'ho-so' },
  { key: 'consultantUserId', nhan: t('TVV'), rong: 200, nhom: 'ho-so' },
  { key: 'monDangKy', nhan: t('Môn học'), rong: 230, nhom: 'hoc' }, { key: 'startWeek', nhan: t('Tuần bắt đầu LT'), rong: 170, nhom: 'hoc' },
  { key: 'examDate', nhan: t('Dự kiến thi'), rong: 170, nhom: 'hoc' }, { key: 'target', nhan: 'Target', rong: 120, so: true, nhom: 'hoc' },
  /* N195 (chủ SP 10/12, thay #2699): FT và lớp thường cùng bộ ô như Thêm HV / Sửa thông tin một em — FT thêm Overall (đủ L R W S thì tự tính). */
  { key: 'baseline', nhan: 'Overall', rong: 92, so: true, nhom: 'vao' },
  { key: 'dvL', nhan: 'L', rong: 92, so: true, nhom: 'vao' }, { key: 'dvR', nhan: 'R', rong: 92, so: true, nhom: 'vao' },
  { key: 'dvW1', nhan: 'W1', rong: 92, so: true, nhom: 'vao' }, { key: 'dvW2', nhan: 'W2', rong: 92, so: true, nhom: 'vao' },
  { key: 'dvW', nhan: 'W', rong: 92, so: true, nhom: 'vao' }, { key: 'dvS', nhan: 'S', rong: 92, so: true, nhom: 'vao' },
  { key: 'dvGrammar', nhan: 'Grammar', rong: 120, nhom: 'vao' },
];
const RONG_LUU_Y = 160;
const NGAY_ISO = /^\d{4}-\d{2}(-\d{2})?$/;
const NUT_CHU = 'link inline-flex min-h-[44px] items-center appearance-none border-0 bg-transparent p-0 text-sm font-semibold sm:min-h-0';
/** Một lần dán: ô đã đổi [HV, ô, chữ mới, chữ đang gõ trước đó (undefined = chưa sửa)]. */
type LanDan = { chu: string; vung: VungDan; o: [number, Cot, string | undefined, string | undefined][] };
/* Ô lộ trình (tuần, dự kiến thi, Target, điểm đầu vào): em chưa có lộ trình thì không sửa được ở đây. */
const O_LO_TRINH = new Set<Cot>(['startWeek', 'examDate', 'target', 'baseline', 'monDangKy', 'dvL', 'dvR', 'dvW1', 'dvW2', 'dvW', 'dvS', 'dvGrammar']);
/* P8: ô Môn học giữ dạng chữ như mọi ô của lưới — '' = đủ môn, còn lại JSON mảng ('[]' = tắt hết → máy chủ báo lỗi tại ô). */
const chuMonO = (v: readonly string[] | null) => (v === null ? '' : JSON.stringify(v));
const monCuaO = (v: string): string[] | null => (v ? JSON.parse(v) : null);
const moiKhoa = () => `suacalop-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
/** Band luôn một số lẻ như chỗ khác trong web ("7.0", "6.0 KCK"); thang KET / PET ("140") giữ số nguyên. */
export const chuBandO = (v: string) => v.replace(/^\d(?![\d.,])/, '$&.0');
const chuGoc = (d: DongGoc, k: Cot) => (k === 'monDangKy' ? chuMonO(d.monDangKy ?? null) : d[k] === null || d[k] === undefined ? '' : COT.find((c) => c.key === k)?.so ? chuBandO(String(d[k])) : String(d[k]));
/** Ô số (Target, điểm đầu vào) nhận dấu phẩy; "6,50" = "6.5" (không tính là đã sửa). OV-9: Target "6,5 kck" = "6.5 KCK". */
const chuan = (k: Cot, v: string) => {
  const t = v.trim();
  if (!COT.find((c) => c.key === k)?.so || !t) return t;
  const { so, kck } = k === 'target' ? tachKck(t) : { so: t, kck: false };
  const s = String(so ?? '');
  const n = Number(s.replace(',', '.'));
  const goc = s && Number.isFinite(n) ? String(n) : s;
  return kck ? chuTargetKck(goc || null, true) : goc;
};

/**
 * PR-SL (Q-0310-3): SỬA THÔNG TIN CẢ LỚP trên một panel — lưới giống Thêm học viên, dán được từ Excel (đợt 77d, `BangDan`). Một hàng một em đang học (A→Z),
 * Họ tên · Ngày sinh · Email · TVV (chọn người, PR-OV2b) · Tuần bắt đầu LT · Dự kiến thi · Target · Điểm đầu vào (N195: L · R · W1 · W2 · W · S · Grammar mọi lớp, FT thêm Overall).
 * Ô đã đổi tô nhấn + chấm, mỗi ô có Hoàn tác về giá trị gốc. Xem trước tự động (400 ms) → lỗi đỏ dưới ô; có MT dời theo Tuần bắt đầu LT thì hỏi trước khi lưu (N351).
 * Một nút Lưu, gửi THEO LÔ `LO_LUU_SUA_CA_LOP` em (mỗi lô một request, một giao dịch, một khoá chống gửi trùng — 10 s của Netlify).
 * Lô lỗi thì dừng: chân panel "Đã lưu n em · m em chưa lưu"; em đã lưu thôi tô nhấn, em chưa lưu giữ nguyên để bấm Lưu lại.
 * Đổi Target → một ô lý do chung, không bắt buộc (N586). Đóng khi đang sửa → hỏi trước (chống mất dữ liệu). Mockup `thiet-ke/mockup-sua-thong-tin-hoc-vien-2026-10-05.html`.
 */
export function SuaCaLopPanel({ classId, onClose, onDone }: { classId: number; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const du = useApi<DuLieu>(`/classes/${classId}/sua-ca-lop`, [classId]);
  /** Chữ đã sửa theo em → ô. Ô không có trong đây = giữ giá trị gốc. */
  const [sua, setSua] = useState<Record<number, Partial<Record<Cot, string>>>>({});
  const [lyDo, setLyDo] = useState('');
  const [xem, setXem] = useState<XemTruoc | null>(null);
  const [busy, setBusy] = useState(false);
  /** Tiến độ khi đang lưu theo lô: đã lưu / tổng số em. */
  const [tienDo, setTienDo] = useState<{ xong: number; tong: number } | null>(null);
  /** Lưu dở: em đã lưu (giá trị đã ghi → làm gốc mới) và câu báo ở chân panel. */
  const [luuRoi, setLuuRoi] = useState<Record<number, Partial<Record<Cot, string>>>>({});
  const [luuDo, setLuuDo] = useState<{ cau: string; lyDo: string } | null>(null);
  const [hoiDong, setHoiDong] = useState(false);
  /* P8 (mockup k5): chọn em → "Áp cho n em" một bộ môn (chỉ em lộ trình FT); ô từng em vẫn bật / tắt riêng.
     AUDIT-1611 B3-16: cùng thanh có TVV (mọi em) và Target (em có lộ trình, khi được đổi Target) — mỗi ô một nút "Áp cho n em". */
  const [chon, setChon] = useState<Set<number>>(new Set());
  const [apMon, setApMon] = useState<string[] | null>(null);
  const [apTvv, setApTvv] = useState<number | null>(null);
  const [apTarget, setApTarget] = useState('');
  /* Đợt 77d: nhóm cột đang mở · vùng dán đang chọn cột (thay ruột panel) · lần dán vừa vào lưới (một Hoàn tác) · ô dán. */
  const { homNay } = useNgayNghiepVu();
  const [nhom, setNhom] = useState<Nhom>('hoc');
  const [vung, setVung] = useState<VungDan | null>(null);
  const [lanDan, setLanDan] = useState<LanDan | null>(null);
  const [moODan, setMoODan] = useState(false);
  const cotTruoc = useRef<(string | null)[] | null>(null);
  const { hoi, cauGiu, hop } = useHoiDoiMt();
  const khoa = useRef(moiKhoa());
  const batLuotXem = useRef(taoLuot()).current;

  const d = du.data;
  const coMon = !!d?.coMonHoc && !!d?.coTheDoiMon;
  /* N155: lớp thường chọn môn của chương trình (`monLop`) cho lộ trình lớp thường; lớp FT cho lộ trình FT. */
  const hopMon = (r: DongGoc) => (d?.monLop ? !r.laFt && !!r.coLoTrinh : !!r.laFt);
  const chuMonLop = (v: readonly string[] | null) => (!d?.monLop ? dich(chuMon(v)) : !v ? dich('Đủ môn') : d.monLop.filter((m) => v.includes(m.k)).map((m) => m.nhan).join(' · '));
  const chonFt = (d?.rows ?? []).filter((r) => chon.has(r.studentId) && hopMon(r));
  const chonLoTrinh = (d?.rows ?? []).filter((r) => chon.has(r.studentId) && r.coLoTrinh);
  const cot = COT.filter((c) => (!d?.lopThuong || c.key !== 'baseline') && (d?.coMonHoc || c.key !== 'monDangKy') && (d?.nhapLienHe || !(TRUONG_LIEN_HE as readonly string[]).includes(c.key))
    && (HIEN_PH || !c.key.startsWith('parent')))   // L42 (chủ SP 07/12): tạm ẩn ba cột PH
    .map((c) => (c.key === 'monDangKy' && d?.monLop ? { ...c, rong: Math.max(c.rong, 32 + 44 * d.monLop.length) } : c));
  const cotHien = cot.filter((c) => !c.nhom || c.nhom === nhom);
  const goc = useMemo(() => new Map((d?.rows ?? []).map((r) => [r.studentId, r])), [d]);
  /** Cả cột khoá theo vai — máy chủ kiểm lại (`duocDoiTarget`, `CHI_SUA_THONG_TIN`). */
  const khoaCot = (k: Cot) => (k === 'target' && !d?.coTheSuaTarget ? t('Chỉ Head, Admin, TVV hoặc CX đổi Target')
    : k === 'startWeek' && !d?.coTheDoiTuan ? t('Chỉ Head, Admin, GVCN hoặc TVV sửa Tuần bắt đầu LT')
    : k === 'monDangKy' && !d?.coTheDoiMon ? t('Chỉ Head, Admin, GVCN hoặc TVV đổi Môn học') : null);

  /** Giá trị gốc của ô: đã lưu ở lô trước (lưu dở) thì lấy giá trị đó. */
  const nen = (g: DongGoc, k: Cot) => luuRoi[g.studentId]?.[k] ?? chuGoc(g, k);
  /** Chỉ những ô KHÁC giá trị gốc (gõ lại đúng giá trị cũ = không đổi). */
  const daDoi = (sid: number): Partial<Record<Cot, string>> => {
    const g = goc.get(sid);
    if (!g) return {};
    return Object.fromEntries(Object.entries(sua[sid] ?? {}).filter(([k, v]) => chuan(k as Cot, v) !== chuan(k as Cot, nen(g, k as Cot)))) as Partial<Record<Cot, string>>;
  };
  const dongDoi = (d?.rows ?? []).map((r) => ({ sid: r.studentId, doi: daDoi(r.studentId) })).filter((x) => Object.keys(x.doi).length);
  const soEm = dongDoi.length;
  const soDoiTarget = dongDoi.filter((x) => x.doi.target !== undefined).length;
  const doiTarget = soDoiTarget > 0;

  /* Gửi lên máy chủ: chuỗi đã cắt; ô trống → null (xoá); Target theo chữ (KCK / số); điểm đầu vào nhận dấu phẩy.
     PR-11 (B4-05): `cu` = giá trị ô đang thấy (gốc / vừa lưu) của đúng các ô gửi — người khác đã đổi ô đó thì máy chủ báo tại ô, không đè. */
  const giaTri = (k: string, v0: string) => { const v = chuan(k as Cot, v0); return k === 'fullName' ? v : k === 'monDangKy' ? monCuaO(v) : v || null; };
  const payload = dongDoi.map(({ sid, doi }) => {
    const g = goc.get(sid)!;
    const r: Record<string, unknown> & { studentId: number } = { studentId: sid };
    const cu: Record<string, unknown> = {};
    for (const [k, v0] of Object.entries(doi)) { r[k] = giaTri(k, v0!); cu[k] = giaTri(k, nen(g, k as Cot)); }
    r.cu = cu;
    return r;
  });
  const payloadKey = JSON.stringify(payload);

  /* OV-14a (F04): dữ liệu đổi → bỏ xem trước cũ (Lưu mờ tới khi có bản khớp); phản hồi của lần xem trước cũ về sau thì bỏ. */
  useEffect(() => {
    const conMoi = batLuotXem();
    setXem(null);
    if (!payload.length) return undefined;
    const t = setTimeout(() => {
      api.post<XemTruoc>(`/classes/${classId}/sua-ca-lop/xem-truoc`, { rows: payload })
        .then((x) => { if (conMoi()) setXem(x); }).catch((e: any) => { if (conMoi()) toast.push('error', e.message); });
    }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payloadKey, classId]);

  const vanDe = (sid: number, k: Cot) => xem?.rows.find((x) => x.studentId === sid)?.issues.filter((i) => i.field === k) ?? [];
  /** Lưu ý (không chặn) của máy chủ cho em — N195: "Overall tự tính 6.0". */
  const luuY = (sid: number) => xem?.rows.find((x) => x.studentId === sid)?.issues.find((i) => i.muc === 'luu_y')?.message ?? null;
  const soLoi = xem ? xem.rows.reduce((n, x) => n + x.issues.filter((i) => i.muc === 'loi').length, 0) : 0;
  /* RA-LUONG-15 (lô lỗi một phần): em có ô lỗi ở lại lưới để sửa, các em khác vẫn lưu được — một ô lỗi không chặn cả bảng. */
  const emLoi = new Set((xem?.rows ?? []).filter((x) => x.issues.some((i) => i.muc === 'loi')).map((x) => x.studentId));
  /* PR-09 (B4-06): em không còn học lớp (người khác vừa Tạm dừng / chuyển lớp) — không sửa được ở lưới, sau khi lưu dòng biến mất → báo theo tên. */
  const roiLop = (xem?.rows ?? []).filter((x) => x.issues.some((i) => i.message === ROI_LOP_SUA_CA_LOP)).map((x) => x.studentId);
  const guiDuoc = payload.filter((r) => !emLoi.has(r.studentId));

  /* PR-11: lấy bản mới nhất của lớp — gốc mới thay "vừa lưu", ô đang gõ giữ (còn khác gốc mới thì vẫn là đã sửa, Lưu sẽ đè có chủ ý). */
  const taiLai = () => { setLuuRoi({}); du.reload(); };
  const datO = (sid: number, k: Cot, v: string) => setSua((s) => ({ ...s, [sid]: { ...s[sid], [k]: v } }));
  const hoanTac = (sid: number, k: Cot) => setSua((s) => {
    const { [k]: _bo, ...con } = s[sid] ?? {};
    return { ...s, [sid]: con };
  });

  /** Ô đang báo lỗi, theo thứ tự lưới: đếm ở nút nhóm, bấm để tới. */
  const oLoi = (d?.rows ?? []).flatMap((r) => (emLoi.has(r.studentId) ? cot.filter((c) => vanDe(r.studentId, c.key).some((i) => i.muc === 'loi')).map((c) => ({ sid: r.studentId, c })) : []));
  const toiLoi = (sid?: number) => {
    const x = oLoi.find((y) => sid === undefined || y.sid === sid);
    if (!x) return;
    if (x.c.nhom) setNhom(x.c.nhom);
    setTimeout(() => {
      const e = document.querySelector<HTMLElement>(`[data-o="${x.sid}|${x.c.key}"]`);
      e?.scrollIntoView({ block: 'center', inline: 'nearest' }); e?.querySelector<HTMLElement>('input, button')?.focus({ preventScroll: true });
    }, 0);
  };

  /* ---- Đợt 77d: dán bảng từ Excel */
  const bc = useMemo<BoiCanhDan | null>(() => (d ? { homNay, luoi: 'sua', cot: cotDanSua(d), tvv: d.tvv.map((x) => ({ id: x.id, ten: x.ten })), mon: d.monLop ?? null, kyThi: d.kyThi ?? null } : null), [d, homNay]);
  const hvDan = useMemo<HvDan[]>(() => (d?.rows ?? []).map((r) => ({ id: r.studentId, ten: r.fullName, dob: r.dob })), [d]);
  const chuHien = (r: DongGoc, k: Cot, v: string) => (k === 'consultantUserId' ? d?.tvv.find((x) => String(x.id) === v)?.ten ?? v : k === 'monDangKy' ? chuMonLop(monCuaO(v))
    : (k === 'dob' || k === 'startWeek' || k === 'examDate') && NGAY_ISO.test(v) ? hienONgay(v, k === 'dob' ? 'ngay' : k === 'startWeek' ? 'tuan' : 'ngay-hoac-thang', homNay) || v : v);
  const oNay = (r: DongGoc, k: Cot) => sua[r.studentId]?.[k] ?? nen(r, k);
  const soVoi = (id: number, key: string, v: string) => {
    const r = goc.get(id)!, k = key as Cot, cu = oNay(r, k);
    return { cu: chuHien(r, k, cu), khac: !!v && chuan(k, v) !== chuan(k, cu), khoa: khoaODan({ monLop: d?.monLop }, { ...r, laFt: !!r.laFt }, k) ?? (k === 'dvW' && oNay(r, 'dvW1') && oNay(r, 'dvW2') ? 'Có W1 W2 thì W tự tính' : null) };
  };
  const batDan = (e: ClipboardEvent) => {
    const text = chuDan(e), o = (e.target as Element).closest('[data-o]')?.getAttribute('data-o')?.split('|');
    if (busy || !bc || !text.trim() || (o && !nhieuO(text))) return;   // một ô dán vào lưới: như gõ
    e.preventDefault(); chotODangGo(e);
    const v = moVungDan(text, bc, { tai: o?.[1], tu: o ? Math.max(0, hvDan.findIndex((x) => x.id === Number(o[0]))) : 0, soHv: hvDan.length, truoc: cotTruoc.current });
    if (typeof v === 'string') toast.push('error', v); else setVung(v);
  };
  const danVaoLuoi = async (khop: KhopDan[], soCot: number, soHv: number) => {
    if (!vung) return;
    const fs = vung.cot.map((c) => c.f);
    const { rows: ds } = await api.post<{ rows: { studentId: number; o: Partial<Record<Cot, string>> }[] }>(`/classes/${classId}/sua-ca-lop/dan`,
      { text: vung.text, tieuDe: vung.tieuDe, cot: fs, tu: vung.tu, gan: vung.gan, khop: khop.map((k) => k.id) });
    const o: LanDan['o'] = [], moi = { ...sua };
    for (const x of ds) {
      const r = goc.get(x.studentId);
      if (!r) continue;
      for (const [k, v] of Object.entries(x.o) as [Cot, string][]) {
        if (k === 'dvW' ? (x.o.dvW1 || oNay(r, 'dvW1')) && (x.o.dvW2 || oNay(r, 'dvW2')) : false) continue;   // W tự tính
        if (soVoi(x.studentId, k, v).khoa) continue;
        const cu = sua[x.studentId]?.[k], sau = chuan(k, v) === chuan(k, nen(r, k)) ? undefined : v;   // bằng giá trị đang lưu: không tính là đã sửa
        if (cu === sau) continue;
        const { [k]: _bo, ...con } = moi[x.studentId] ?? {};
        moi[x.studentId] = sau === undefined ? con : { ...con, [k]: sau };
        o.push([x.studentId, k, sau, cu]);
      }
    }
    cotTruoc.current = fs;
    const dau = COT.find((c) => c.key === fs.find((f) => f && f !== 'fullName'))?.nhom;
    if (dau) setNhom(dau);
    setSua(moi); setLanDan({ chu: t('Đã dán {n} cột cho {m} HV', { n: soCot, m: soHv }), vung, o }); setMoODan(false); setVung(null);
  };
  /** Hoàn tác cả lần dán: chỉ trả lại ô lần dán đã đổi; ô người dùng gõ tiếp sau đó giữ nguyên. */
  const hoanDan = (chonLai = false) => {
    if (!lanDan) return;
    setSua((m) => {
      const x = { ...m };
      for (const [sid, k, moi, cu] of lanDan.o) {
        if (x[sid]?.[k] !== moi) continue;
        const { [k]: _bo, ...con } = x[sid] ?? {};
        x[sid] = cu === undefined ? con : { ...con, [k]: cu };
      }
      return x;
    });
    setLanDan(null);
    if (chonLai) setVung(lanDan.vung);
  };

  /* Đang lưu thì không đóng (Esc, nền, ✕): lưu lỗi còn giữ nguyên lưới để thử lại. */
  const dong = () => { if (busy) return; if (soEm) setHoiDong(true); else onClose(); };
  const luu = async () => {
    if (busy || !guiDuoc.length || !xem) return;
    /* N351: một lựa chọn cho mọi lô, chỉ MT của HV gửi được. */
    const gui = new Set(guiDuoc.map((r) => r.studentId));
    const doiMt = await hoi(() => xem.mtSeDoi.filter((x) => gui.has(x.studentId)));
    if (doiMt === null) return;
    setBusy(true); setLanDan(null);
    setLuuDo(null);
    /* F05: em đổi email cho nhau chung một lô (một giao dịch) — xem trước đã báo nhóm quá một lô. */
    const lo = chiaLoSuaCaLop(guiDuoc, (sid) => (luuRoi[sid]?.email ?? goc.get(sid)?.email) || null).lo;
    let xong = 0, daSua = 0;
    /* R2 C4: giá trị TRƯỚC lần lưu của đúng các ô gửi đi (= `cu`) — Hoàn tác gửi lại qua cùng đường, kèm `cu` = giá trị vừa lưu
       (PR-11: ô người khác sửa sau lần lưu này thì máy chủ giữ bản của họ). */
    const truoc = new Map(guiDuoc.map(({ studentId, cu, ...moi }) => [studentId, { studentId, ...(cu as Record<string, unknown>), cu: moi }]));
    /* Giữ đúng các lô lúc lưu (F05: HV đổi email cho nhau đã chung một lô) kèm bản ghi đảo MT của lô (N351). */
    const daGhi: { rows: (Record<string, unknown> & { studentId: number })[]; daoMt?: number }[] = [];
    /* PR-09 (B4-06): em rời lớp — xem trước đã thấy (không gửi) hoặc rời sau xem trước (máy chủ bỏ qua) — báo theo tên. */
    const boQua: { studentId: number; ten: string }[] = roiLop.map((sid) => ({ studentId: sid, ten: goc.get(sid)?.fullName ?? '' }));
    setTienDo({ xong, tong: guiDuoc.length });
    try {
      for (const [i, rows] of lo.entries()) {
        const r = await api.post<{ daSua: number; boQua?: { studentId: number; ten: string }[]; daoMt?: number }>(`/classes/${classId}/sua-ca-lop`, {
          rows, lyDoTarget: doiTarget ? lyDo.trim() : undefined, idempotencyKey: `${khoa.current}-${i}`, ...(doiMt ? { doiMt } : {}),
        });
        boQua.push(...(r.boQua ?? []));
        const ghiRows = rows.filter((x) => !r.boQua?.some((b) => b.studentId === x.studentId));
        if (ghiRows.length) daGhi.push({ rows: ghiRows.map((x) => truoc.get(x.studentId)!), daoMt: r.daoMt });
        daSua += r.daSua;
        xong += ghiRows.length;
        setTienDo({ xong, tong: guiDuoc.length });
        /* Lô này đã ghi: giá trị vừa gửi thành gốc mới → ô thôi tô nhấn (ô gõ thêm trong lúc lưu vẫn còn là "đã sửa"). */
        const ghi = new Map(ghiRows.map(({ studentId, cu: _cu, ...o }) => [studentId, Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v == null ? '' : String(v)]))]));
        setLuuRoi((m) => ({ ...m, ...Object.fromEntries([...ghi].map(([sid, o]) => [sid, { ...m[sid], ...o }])) }));
        setSua((m) => Object.fromEntries(Object.entries(m).map(([sid, o]) => [sid, ghi.has(Number(sid))
          ? Object.fromEntries(Object.entries(o).filter(([k, v]) => ghi.get(Number(sid))![k] === undefined || chuan(k as Cot, v!) !== ghi.get(Number(sid))![k]))
          : o])));
      }
      const key = `sua-ca-lop-${classId}-${khoa.current}`;
      const coTarget = daGhi.some((l) => l.rows.some((x) => 'target' in x));
      toast.hoanTac([t('Đã cập nhật {n} học viên', { n: daSua }), cauGiu()].filter(Boolean).join(' · '), async () => {
        let giu = 0;
        try {
          /* Lô sau lỗi thì báo, lô trước đã về. */
          for (const [i, { rows, daoMt }] of daGhi.entries()) {
            const h = await api.post<{ giu?: number }>(`/classes/${classId}/sua-ca-lop`, { rows, daoMt, lyDoTarget: coTarget ? t('Hoàn tác') : undefined, idempotencyKey: `${key}-hoan-${i}`, hoanTac: true });
            giu += h.giu ?? 0;
          }
          onDone(); toast.push('ok', giu ? t('Đã hoàn tác · giữ {n} ô người khác vừa sửa', { n: giu }) : t('Đã hoàn tác'), { key });
        } catch (e: any) { onDone(); toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.'), { key }); }
      }, { key });
      onDone();
      if (boQua.length) toast.push('error', `${noiTen(boQua.map((b) => b.ten))}: ${dich(ROI_LOP_SUA_CA_LOP)}`);
      /* Em rời lớp không còn ở lưới (tải lại) — chỉ em có ô cần sửa giữ panel mở. */
      const conSua = emLoi.size - roiLop.length;
      if (conSua) {
        khoa.current = moiKhoa();
        setLuuDo({ cau: t('Đã lưu {ok} HV · {loi} HV chưa lưu', { ok: xong, loi: conSua }), lyDo: t('{n} ô cần sửa', { n: soLoi - roiLop.length }) });
      } else onClose();
    } catch (e: any) {
      /* Dừng ở lô lỗi; em chưa lưu giữ nguyên để bấm Lưu lại (khoá mới = lần lưu mới). Chưa lưu em nào → báo như cũ. */
      khoa.current = moiKhoa();
      if (xong) {
        setLuuDo({ cau: t('Đã lưu {ok} HV · {loi} HV chưa lưu', { ok: xong, loi: payload.length - xong }), lyDo: e.message });
        onDone();
      } else if (e?.status === 409) toast.push('error', e.message, { hanhDong: { nhan: t('Tải lại'), onBam: taiLai } });
      else toast.push('error', e.message);
    } finally { setBusy(false); setTienDo(null); }
  };

  if (vung && bc) {
    return <BangDan ve={t('Sửa thông tin học viên')} lop={d ? t('Lớp {code}', { code: d.lop.code }) : null} bc={bc} vung={vung} doi={setVung} truoc={cotTruoc.current} hv={hvDan} so={soVoi}
      onDan={danVaoLuoi} onThoi={() => setVung(null)} />;
  }
  return (
    <KhungPanel hd="sua-ca-lop" tieuDe={t('Sửa thông tin học viên')} lop={d ? [t('Lớp {code}', { code: d.lop.code }), soEm ? t('Đã sửa {n} HV', { n: soEm }) : null].filter(Boolean).join(' · ') : null} rong="toan" onDong={dong}
      chan={{
        daSua: soEm > 0, tuHoi: true, huy: { onClick: dong, disabled: busy },
        phu: soLoi > 0 ? <button type="button" className={`${NUT_CHU} lh-do tabular-nums`} onClick={() => toiLoi()}>{t('{n} ô cần sửa', { n: soLoi })} ›</button>
          : luuDo && soEm ? <span className="text-xs text-late tabular-nums" title={luuDo.lyDo}>{luuDo.cau}</span>
          /* P8 (mockup k5 chân): tóm tắt đổi môn của em đầu tiên + số em còn lại (đủ từng em ở cột Lưu ý). */
          : xem?.monHoc?.length ? (() => {
            const m = xem.monHoc[0], ten = goc.get(m.studentId)?.fullName ?? '';
            return <span className="text-xs text-slate-300">{`${ten}: ${m.dong.map((x) => dich(x)).join(' · ')}`}{xem.monHoc.length > 1 ? ` · +${t('{n} HV', { n: xem.monHoc.length - 1 })}` : ''}</span>;
          })() : null,
        chinh: (
          <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={() => void luu()}
            disabled={busy || !guiDuoc.length || !xem}>
            {busy ? (tienDo ? t('Đang lưu {xong}/{tong}…', { xong: tienDo.xong, tong: tienDo.tong }) : t('Đang lưu…')) : guiDuoc.length ? t('Lưu {n} HV', { n: guiDuoc.length }) : t('Lưu')}
          </button>
        ),
      }}>
      {du.error ? <ErrorState message={du.error.message} hint={du.error.hint} status={du.error.status} onRetry={du.reload} />
        : !d ? <Skeleton rows={6} />
        : !d.rows.length ? <p className="pt-3 text-sm text-slate-400">{t('Lớp chưa có học viên đang học.')}</p>
        : (
          /* OV-14a (F02): đang lưu thì khoá mọi ô (chữ, ngày, TVV, ↺) — lưu xong panel đóng, chữ gõ thêm lúc lưu sẽ mất. */
          <fieldset disabled={busy} className="m-0 min-w-0 space-y-3 border-0 p-0 pt-3">
            {doiTarget && (
              <div className="max-w-xl">
                <Truong nhan={`${t('Lý do đổi Target')} · ${t('{n} HV', { n: soDoiTarget })}`}>
                  <input className="field w-full" value={lyDo} onChange={(e) => setLyDo(e.target.value)}
                    placeholder={t('Ví dụ: Phụ huynh đổi Target sau buổi tư vấn')} />
                </Truong>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <div role="group" aria-label={t('Nhóm cột')} className="lh-nhom">
                {NHOM.map((n) => {
                  const nLoi = oLoi.filter((x) => x.c.nhom === n.k).length, nSua = dongDoi.reduce((a, x) => a + cot.filter((c) => c.nhom === n.k && x.doi[c.key] !== undefined).length, 0);
                  return <button key={n.k} type="button" aria-pressed={nhom === n.k} onClick={() => setNhom(n.k)}>{n.nhan}
                    {nLoi ? <b className="loi">{t('{n} cần sửa', { n: nLoi })}</b> : nSua ? <b>{t('{n} đã sửa', { n: nSua })}</b> : null}</button>;
                })}
              </div>
              {lanDan && (
                <span className="inline-flex flex-wrap items-center gap-x-3.5 gap-y-1 text-sm" role="status">
                  <span className="text-slate-200"><span className="text-ok" aria-hidden>✓</span> {lanDan.chu}</span>
                  <button type="button" className={NUT_CHU} onClick={() => hoanDan()}>{t('Hoàn tác')}</button>
                  <button type="button" className={NUT_CHU} onClick={() => hoanDan(true)}>{t('Chọn lại cột')}</button>
                </span>
              )}
              <button type="button" className="btn ml-auto min-h-[44px] sm:min-h-0" aria-expanded={moODan} onClick={() => setMoODan((v) => !v)}>{t('Dán từ Excel')}</button>
            </div>
            {moODan && <textarea autoFocus className="field text-sm" rows={3} aria-label={t('Dán từ Excel')} placeholder={t('Dán vào đây, hoặc vào ô bất kỳ trong lưới')} value="" onChange={() => {}} onPaste={batDan} />}
            {nhom !== 'vao' && <div className="flex min-h-[40px] flex-wrap items-center gap-x-3 gap-y-2" role="group" aria-label={t('Áp chung cho HV đã chọn')}>
              <span className="text-sm font-semibold tabular-nums text-slate-200">{t('{n} HV đã chọn', { n: chon.size })}</span>
              <NutChon nho chon={chon.size > 0 && chon.size === d.rows.length}
                onClick={() => setChon(chon.size === d.rows.length ? new Set() : new Set(d.rows.map((r) => r.studentId)))}>
                {t('Chọn tất cả · {n}', { n: d.rows.length })}
              </NutChon>
              {coMon && nhom === 'hoc' && (
                <span className="flex flex-wrap items-center gap-2" role="group" aria-label={t('Môn học')}>
                  <span className="text-xs text-slate-400">{t('Môn học')}</span><NutMon nho ariaLabel={t('Môn học áp cho HV đã chọn')} value={apMon} onChange={setApMon} ds={d.monLop} />
                  <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" disabled={!chonFt.length || apMon?.length === 0} aria-label={t('Áp môn học cho {n} HV', { n: chonFt.length })}
                    onClick={() => { for (const r of chonFt) datO(r.studentId, 'monDangKy', chuMonO(apMon)); }}>{t('Áp cho {n} HV', { n: chonFt.length })}</button>
                </span>
              )}
              {nhom === 'ho-so' && <span className="flex flex-wrap items-center gap-2" role="group" aria-label="TVV">
                <span className="text-xs text-slate-400">{t('TVV')}</span>
                <span className="w-44"><ChonNguoi nhom="nhan_vien" choToi={false} choNgoai={false} anh ds={d.tvv} placeholder={t('Chọn')} ariaLabel={t('TVV áp cho HV đã chọn')}
                  value={apTvv ? { kieu: 'tai_khoan', id: apTvv, ten: d.tvv.find((x) => x.id === apTvv)?.ten ?? `#${apTvv}` } : null}
                  onChange={(x) => setApTvv(x?.kieu === 'tai_khoan' ? x.id : null)} /></span>
                <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" disabled={!chon.size || !apTvv} aria-label={t('Áp TVV cho {n} HV', { n: chon.size })}
                  onClick={() => { for (const sid of chon) datO(sid, 'consultantUserId', String(apTvv)); }}>{t('Áp cho {n} HV', { n: chon.size })}</button>
              </span>}
              {d.coTheSuaTarget && nhom === 'hoc' && (
                <span className="flex flex-wrap items-center gap-2" role="group" aria-label="Target">
                  <span className="text-xs text-slate-400">Target</span>
                  <input className="field w-24 tabular-nums" aria-label={t('Target áp cho HV đã chọn')} value={apTarget} autoComplete="off"
                    onChange={(e) => setApTarget(e.target.value)} onBlur={(e) => setApTarget(chuanOTarget(e.target.value))} />
                  <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" disabled={!chonLoTrinh.length || !apTarget.trim()} aria-label={t('Áp Target cho {n} HV', { n: chonLoTrinh.length })}
                    onClick={() => { const v = chuanOTarget(apTarget); for (const r of chonLoTrinh) datO(r.studentId, 'target', v); }}>{t('Áp cho {n} HV', { n: chonLoTrinh.length })}</button>
                </span>
              )}
              {chon.size > 0 && <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 text-sm font-semibold sm:min-h-0" onClick={() => setChon(new Set())}>{t('Bỏ chọn')}</button>}
            </div>}
            {d.nhapLienHe && <datalist id="quan-he-goi-y-lop">{QUAN_HE_GOI_Y.map((x) => <option key={x} value={x} />)}</datalist>}
            <div className="overflow-x-auto" onPaste={batDan}>
              <table className="lh-phang w-full table-fixed text-sm" style={{ minWidth: 44 + cotHien.reduce((n, c) => n + c.rong, 0) + RONG_LUU_Y }}>
                <colgroup>
                  <col style={{ width: 44 }} />
                  {cotHien.map((c) => <col key={c.key} style={{ width: c.rong }} />)}
                  <col style={{ width: RONG_LUU_Y }} />
                </colgroup>
                <thead>
                  <tr>
                    <Th><span className="sr-only">{t('Chọn')}</span></Th>
                    {cotHien.map((c) => (
                      <Th key={c.key} align={c.so ? 'right' : 'left'}
                        className={c.key === 'fullName' ? 'sticky-col' : ''}
                        hint={khoaCot(c.key) ?? (c.key === 'target' ? (du.data?.kyThi ? t('{ten}: số nguyên {min}–{max}, không KCK. Bỏ trống = chưa có Target.', { ten: du.data.kyThi.ten, min: du.data.kyThi.min, max: du.data.kyThi.max }) : t('Band 0–9, bước 0,5. HV không cam kết đầu ra: thêm {kck} (ví dụ 6.5 {kck}).', { kck: KCK })) : undefined)}>
                        {c.nhan}
                      </Th>
                    ))}
                    <Th>{t('Lưu ý')}</Th>
                  </tr>
                </thead>
                <tbody>
                  {d.rows.map((r) => {
                    const doi = daDoi(r.studentId), tenDoi = cot.filter((c) => doi[c.key] !== undefined).map((c) => c.nhan);
                    const monTom = xem?.monHoc?.find((x) => x.studentId === r.studentId)?.dong ?? [];
                    return (
                      <tr key={r.studentId} style={chon.has(r.studentId) ? { background: 'var(--accent-soft)', boxShadow: 'inset 3px 0 0 var(--accent)' } : undefined}>
                        <td className="td px-1.5 py-1.5 align-middle">
                          <input type="checkbox" className="mx-auto block h-[18px] w-[18px]" aria-label={t('Chọn {ten}', { ten: r.fullName })} checked={chon.has(r.studentId)}
                            onChange={(e) => setChon((s) => { const n = new Set(s); if (e.target.checked) n.add(r.studentId); else n.delete(r.studentId); return n; })} />
                        </td>
                        {cotHien.map((c) => {
                          const v = sua[r.studentId]?.[c.key] ?? nen(r, c.key);
                          const daSuaO = doi[c.key] !== undefined;
                          const vdLoi = daSuaO ? vanDe(r.studentId, c.key).find((i) => i.muc === 'loi') ?? null : null;
                          /* PR-11 (B4-05): ô người khác vừa sửa — câu dịch theo tên + "Tải lại" (chữ đang gõ giữ). */
                          const loi = vdLoi?.xungDot ? (vdLoi.ten ? t('{ten} vừa sửa, tải lại?', { ten: vdLoi.ten }) : t('Người khác vừa sửa, tải lại?')) : vdLoi?.message ?? null;
                          const khoaO = (O_LO_TRINH.has(c.key) && !r.coLoTrinh) || !!khoaCot(c.key) || (c.key === 'monDangKy' && !hopMon(r));
                          /* QUYEN-CN: ô Liên hệ của em ở chi nhánh mình không có vai sửa liên hệ — chỉ đọc (máy chủ 403 nếu gửi). */
                          const chiDoc = (TRUONG_LIEN_HE as readonly string[]).includes(c.key) && !r.nhapLienHe ? t('HV thuộc chi nhánh bạn không sửa được liên hệ — báo TVV / Head chi nhánh HV') : null;
                          /* N195: có W1 + W2 thì ô W là số tự tính (chỉ đọc, hiện mờ) — như Sửa một em. */
                          const w12 = c.key === 'dvW' ? [sua[r.studentId]?.dvW1 ?? nen(r, 'dvW1'), sua[r.studentId]?.dvW2 ?? nen(r, 'dvW2')].map((x) => (x === '' ? NaN : Number(x))) : null;
                          const wTu = w12 && w12.every((x) => Number.isFinite(x) && x >= 0 && x <= 9) ? fmtBand(bandWriting(w12[0], w12[1])) : null;
                          const nhan = `${c.nhan} · ${r.fullName}`;
                          /* Chữ dán không đọc được (ngày, tuần, TVV): hiện đúng chữ đó trong ô đỏ để sửa. */
                          const laNgay = c.key === 'dob' || c.key === 'startWeek' || c.key === 'examDate', laTvv = /^\d+$/.test(v);
                          const idLoi = `loi-${r.studentId}-${c.key}`;
                          return (
                            <td key={c.key} data-o={`${r.studentId}|${c.key}`} className={`td px-1.5 py-1.5 align-middle${c.key === 'fullName' ? ' sticky-col' : ''}`}
                              style={daSuaO ? { background: 'var(--surface-2)' } : undefined}>
                              <div className="flex items-center gap-1">
                                <span className="min-w-0 flex-1">
                                  {c.key === 'consultantUserId' ? (
                                    <>
                                      <ChonNguoi nhom="nhan_vien" choToi={false} choNgoai={false} anh ds={d.tvv} choTrong={t('— Chưa chọn —')} placeholder={v && !laTvv ? v : t('Chọn')}
                                        ariaLabel={nhan} invalid={!!loi}
                                        value={laTvv ? { kieu: 'tai_khoan', id: Number(v), ten: d.tvv.find((t) => t.id === Number(v))?.ten ?? `#${v}` } : null}
                                        onChange={(x) => datO(r.studentId, c.key, x?.kieu === 'tai_khoan' ? String(x.id) : '')} />
                                      {!v && r.consultantName && <span className="mt-0.5 block truncate text-xs text-slate-500" title={r.consultantName}>{t('cũ: “{ten}”', { ten: r.consultantName })}</span>}
                                    </>
                                  ) : c.key === 'monDangKy' ? (
                                    hopMon(r)
                                      ? <span className="lh-mon block"><NutMon nho ariaLabel={nhan} value={monCuaO(v)} disabled={khoaO} onChange={(x) => datO(r.studentId, c.key, chuMonO(x))} ds={d.monLop} /></span>
                                      : <span className="block text-xs text-slate-500">{d.monLop ? t('Chưa có lộ trình lớp thường') : t('Chỉ lộ trình FT')}</span>
                                  ) : laNgay ? (   /* chữ gõ sai, dán sai nằm trong trạng thái lưới (`chuSai`): đổi nhóm cột hay mở bảng dán không mất, máy chủ vẫn chặn ô đó */
                                    <span className="lh-ngay"><ONgay gon kieu={c.key === 'dob' ? 'ngay' : c.key === 'startWeek' ? 'tuan' : 'ngay-hoac-thang'}
                                      value={NGAY_ISO.test(v) ? v : ''} chuSai={NGAY_ISO.test(v) ? null : v} onSai={(x) => datO(r.studentId, c.key, x)} loc
                                      ariaLabel={nhan} invalid={!!loi} moTa={loi ? idLoi : undefined} disabled={khoaO}
                                      onChange={(x) => datO(r.studentId, c.key, x)} /></span>
                                  ) : (
                                    <input className={`field w-full${c.so ? ' text-right tabular-nums' : ''}${c.key === 'email' ? ' placeholder:font-bold placeholder:text-late' : ''}${loi ? ' border-late' : ''}`}
                                      placeholder={c.key === 'email' ? t('Thiếu') : wTu ?? undefined}
                                      value={v} aria-label={nhan} aria-invalid={!!loi || undefined} aria-describedby={loi ? idLoi : undefined}
                                      disabled={khoaO} readOnly={!!chiDoc || !!wTu} style={chiDoc || wTu ? { background: 'var(--o-nhap-tat)' } : undefined}
                                      title={khoaO ? khoaCot(c.key) ?? t('HV chưa có lộ trình') : chiDoc ?? (wTu ? t('Có W1 W2 thì W tự tính') : undefined)}
                                      type={c.key === 'email' ? 'email' : c.key === 'phone' || c.key === 'parentPhone' ? 'tel' : 'text'} autoComplete="off"
                                      inputMode={c.so && c.key !== 'target' ? 'decimal' : c.key === 'email' ? 'email' : c.key === 'phone' || c.key === 'parentPhone' ? 'tel' : undefined}
                                      list={c.key === 'parentRelation' ? 'quan-he-goi-y-lop' : undefined}
                                      maxLength={c.key === 'parentName' || c.key === 'parentRelation' ? LIEN_HE_TOI_DA[c.key] : c.key === 'phone' || c.key === 'parentPhone' ? LIEN_HE_TOI_DA.sdt : undefined}
                                      onChange={(e) => datO(r.studentId, c.key, e.target.value)}
                                      onBlur={c.key === 'target' ? (e) => { const v = chuanOTarget(e.target.value); if (v !== e.target.value) datO(r.studentId, 'target', v); } : undefined} />
                                  )}
                                </span>
                                {daSuaO && (
                                  <button type="button" className="btn btn-sm btn-ghost min-h-[44px] min-w-[32px] justify-center px-0 sm:min-h-[28px] sm:min-w-[28px] sm:px-1"
                                    title={t('Hoàn tác — về "{goc}"', { goc: c.key === 'monDangKy' ? chuMonLop(monCuaO(nen(r, c.key))) : nen(r, c.key) || t('trống') })} aria-label={t('Hoàn tác {nhan}', { nhan })}
                                    onClick={() => hoanTac(r.studentId, c.key)}>↺</button>
                                )}
                              </div>
                              {loi && <span id={idLoi} className="mt-1 block text-xs text-late">{dich(loi)}{vdLoi?.xungDot && <> <button type="button"
                                className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 font-semibold sm:min-h-0" onClick={taiLai}>{t('Tải lại')}</button></>}</span>}
                            </td>
                          );
                        })}
                        <td className="td px-2 py-1.5 align-middle text-xs">
                          {/* R1-NO-NHO: một dòng (cắt + title) — câu dài làm dòng đã chọn cao gấp đôi; đủ câu ở chân panel. */}
                          {emLoi.has(r.studentId) && oLoi.some((x) => x.sid === r.studentId) ? <button type="button" className={`${NUT_CHU} lh-do !text-[13px]`} onClick={() => toiLoi(r.studentId)}>{t('{cot} cần sửa', { cot: oLoi.find((x) => x.sid === r.studentId)!.c.nhan })}</button>
                            : monTom.length ? <span className="block truncate text-soon" title={monTom.map((x) => dich(x)).join(' · ')}>{monTom.map((x) => dich(x)).join(' · ')}</span>
                            : luuY(r.studentId) ? <span className="block truncate text-slate-300" title={luuY(r.studentId)!}>{luuY(r.studentId)}</span>
                            : Object.keys(doi).length ? <span className="block truncate text-[13px] text-slate-300" title={tenDoi.join(' · ')}><span aria-hidden className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full align-middle" style={{ background: 'rgb(var(--soon-rgb))' }} />{tenDoi.slice(0, 2).join(' · ')}{tenDoi.length > 2 ? ` +${tenDoi.length - 2}` : ''}</span>
                            : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </fieldset>
        )}
      <ConfirmDialog open={hoiDong} onClose={() => setHoiDong(false)} onConfirm={() => { setHoiDong(false); onClose(); }} danger
        title={t('Bỏ những gì vừa sửa?')} closeLabel={t('Tiếp tục sửa')} confirmLabel={t('Bỏ thay đổi')}
        body={t('Đã sửa {n} HV nhưng chưa lưu. Đóng panel thì các thay đổi này mất.', { n: soEm })} />
      {hop}
    </KhungPanel>
  );
}
