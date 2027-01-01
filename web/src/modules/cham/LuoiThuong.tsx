/**
 * LƯỚI CHẤM LỚP THƯỜNG (spec §3.5, mockup 10b §2).
 *
 * Mỗi ô HAI SỐ: số câu đúng / tổng số câu, cả hai đều điền. Ô "tổng" trên đầu cột chỉ để ĐIỀN NHANH cả cột (nút ↓);
 * sửa riêng từng em vẫn được, và ô có tổng khác tổng của cột thì viền vàng. Không có tổng cố định theo chương trình.
 * Gõ "-" = em không làm bài: môn đó tự dời sang tuần sau (C08) — không phải điểm 0, không đụng môn khác.
 */
import { NgaySinh } from '../classes/TenEm.tsx';
import { useContext, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { api, invalidate, invalidateGop } from '../../lib/api.ts';
import { useToast } from '../../ui/Toast.tsx';
import { nutHoanTacDiem, thongBaoSuaDiem, thongBaoTuDong, thongBaoVang } from './thongBaoVang.ts';
import { guiHuyDiem } from './huyDiem.ts';
import { Empty, Level } from '../../ui/ui.tsx';
import { Bang, DongTach, OBang } from '../../ui/Bang.tsx';
import { OTrongPanel } from '../../ui/LuoiTrongPanel.tsx';
import { lopMuc } from '../../ui/TyLe.tsx';
import { O_TRONG, TONG_CAU_MAX, tongHayGap, chuPhanTram, mucDiemThuong, chuBoVang, chuNutVang, docBaiTest, lyDoHuy, nhanKetQuaLuoi, type DinhNghiaCot } from '@shared/domain/index.ts';
import { CHIP_TRON, ChipDaHuy, OChuaCham } from '../../ui/Nhan.tsx';
import { LOP_DA_LUU } from '../../ui/KhuonViec.tsx';
import { useTrangThaiLuuO } from '../../ui/SaveState.tsx';
import { DauDaLuu, HangLuoiCtx, ODiemThuong, chuDaCoO, duongLopLuu, laGiuDiem, laTuChoi, thamSoHang, type SaveOpts } from '../fasttrack/ScoreEntry.tsx';
import { caseStatusLabel } from '../../lib/format.ts';
import {
  CHU_THAO_TAC, HOAN_TAC_VANG_MS, chuDoiVang, duongDotTest, duongHoSoHocVien, mondayOfDate, nhanGoiY, ketQuaThuong, khongChiaMon as laKhongChiaMon, nhanKetQuaThuong, ngay, oTrongTuanThuong, oVang, tenMon, tenMonNgan, thaoTacKyNang, trangThaiTT, tuanDaQua, tuanLich,
  type AttemptKind, type ThaoTac, type VangRa,
} from '@shared/domain/index.ts';
import { MenuDong, type MucMenu } from '../../ui/MenuDong.tsx';
import { HopThaoTacMt, THAO_TAC_CO_HOP } from '../fasttrack/HopThaoTacMt.tsx';
import { NganLichSuBai } from './NganLichSuBai.tsx';
import { useTrongKhung } from '../../ui/KhungPanel.tsx';
import { ChuConCho, DauLuu, DauO, VIEN_LOI } from './LuoiFT.tsx';
import { ChiOTrongContext, DongThi, LuotChinhContext, useGiuHang, useTenGvCot, type GvCot } from './DongThi.tsx';
import { HopNhanXetThuong, NutNhanXet } from '../fasttrack/HopNhapDiem.tsx';   /* HopNhanXetThuong: bản nạp lười (TD-WEB-2) — lưới không tải mảnh hộp trước khi mở */
import { dich, t } from '@shared/i18n/index.ts';
import { HangHoiO, useHoiTaiCho } from '../../ui/HangHoiO.tsx';

type SkillResult = {
  skill: string; label: string;
  score: number | null; total: number | null;
  ratio: number | null; outcome: 'pass' | 'fail' | 'missing' | 'chi-diem';
};
/** Lịch, hạn, dấu "-" và quyền sửa của MỘT môn trong bài — bốn môn có thể ở ba tuần khác nhau. */
type SkillSchedule = {
  skill: string; label: string;
  periodCode: string | null; weekRange: string | null; weekStart: string | null;
  deadline: string | null; progress: string; sitStatus: string; overdue: boolean;
  noShow: boolean; movedFrom: string | null; movedFromStart: string | null; canEdit: boolean;
  /** OV-4b: nhận xét của môn (nút "Nhận xét" cạnh ô). */
  nhanXet?: string | null;
  /** PR-BV: người xem gỡ được dấu "-" lúc này. */
  goDau?: boolean;
  /** OV-11a (Q1): "-" ở tuần thi đã qua ≥ 2 tuần — Không dự thi (không dời, không nợ). */
  khongDuThi?: boolean;
  /** Đợt 26 (N410): ghi vắng bây giờ thì ra sao — chỉ có khi người xem ghi được. */
  vangRa?: VangRa;
  /** LG-9: môn đã Huỷ tay — menu ⋯ có "Khôi phục". */
  huyTay?: boolean;
  /** Đợt 81a: huỷ vì vắng (không phải Huỷ tay) — chữ lý do. */
  huyVang?: boolean;
  /** N484: quá 30 ngày chưa chấm — ô ghi "chưa chấm". */
  huyQuaHan?: boolean;
  /** LUAT-34 (T20b): ô trống có điểm đã huỷ còn cất → ⋯ "Khôi phục điểm". */
  diemHuy?: boolean;
  /** OV-13h (rà #410): nút Nhận xét — GV đúng môn ghi được cả khi ô đã khoá điểm. */
  nhanXetDuoc?: boolean;
  /** CV-LOI (V4B H15): máy chủ cho đổi lịch môn này — nút "Dời lịch". */
  doiLich?: boolean;
  /** HSL-MAY-CHU: người nhập điểm môn này (null = chưa có điểm). */
  nguoiNhap?: string | null;
  /** Đợt 81a: lúc nhập điểm — xếp số nào có trước (`tongHayGap`). */
  nhapLuc?: string | null;
};
type Row = {
  /** Khoá bài (`khoaBai`): `progress` / `final`; OV-6b2 Checkpoint kèm số (`checkpoint:2`). */
  attemptId: number; kind: string; kindLabel: string; /** N564: tên bài theo số của HV, chỉ khi khác lượt của lớp. */ nhanHv?: string;
  /** OV-6b2: Checkpoint đủ điểm — chip "Đạt" / "SOS · L+S" (chỉ để nhìn, không Case). */
  chip?: { chu: string; dat: boolean } | null;
  studentId: number; studentName: string; dob?: string | null; studentCode: string; studentStatus: string; /** N475: lớp HV đang học khi đã rời lớp của bài. */ lopNay?: string; studentEmail?: string | null;
  periodCode: string | null; status: string;
  deadline: string | null; overdue: boolean;
  /** R11: đợt đã đủ điểm và qua Chủ nhật của tuần bắt buộc muộn nhất — chỉ Quản lý sửa được điểm nữa. */
  hoanTat?: boolean; chuNhatCuoi?: string | null;
  skillSchedule: SkillSchedule[];
  /** PR-LT2b: hướng gợi ý Cuối khoá (chỉ dòng Cuối khoá đủ điểm). */
  goiY?: { dai: string; nhan: string; nhanNgan: string } | null;
  result: {
    skills: SkillResult[]; scored: number; required: number; complete: boolean;
    failedCount: number | null; sosLevel: number | null; passThreshold: number; /** Chọn bản "Học lại dưới" (màu điểm, N590). */ mocNguong?: string | null;
    /** Σ điểm / Σ tổng — chỉ khi đủ mọi môn (K5-44). */
    tyLeTong?: number | null;
    /** LG-9b: môn đã huỷ — kết quả tính trên môn còn lại. */
    daHuy?: string[];
  };
  cases: { id: number; status: string; level: number | null; skill: string; category: string }[];
  caseId: number | null; caseStatus: string | null; caseLevel: number | null;
};
/** Dữ liệu lưới lớp thường — chính là `cham.thuong` (`regularSheet` ở máy chủ). */
export type ThuongSheet = {
  class: { id: number; code: string; branchName: string; startDate: string | null };
  programme: { code: string; name: string; weeks: number | null; skills: string[]; checkpoints: { kind: AttemptKind; studyWeek: number }[]; baiTest?: string; lapMoiTuan?: number | null };
  /** Tên môn theo chương trình (máy chủ dựng bằng `tenMon`/`tenMonNgan` — MH2). */
  skillLabels: Record<string, string>;
  monNgan?: Record<string, string>;
  editableSkills: string[];
  canPlan: boolean;
  /** RA-2511 (N57): false = BPXL ở lớp này — không Vắng / Huỷ điểm / Khôi phục điểm. */
  diem: boolean;
  /** Cờ máy chủ theo lớp: Dời hạn chấm. */
  han: boolean;
  /** PR-XLMT: người xem là GVCN của lớp (menu ⋯ ô: Vắng, Dời lịch). */
  laGvcn?: boolean;
  passThreshold: number;
  /** N598: tổng số câu GV đã gõ cho lớp, theo bài (`khoaBai`) rồi môn. */
  tongCau?: Record<string, Record<string, number>>;
  /** 40a-1: GV của từng cột (`null` = chưa có GV; thiếu khoá = các hàng khác người). */
  gvCot?: GvCot;
  rows: Row[];
  /** AUDIT-1611 P1-10 (web): mọi hàng của lượt trước khi lọc theo việc — tổng số câu mặc định tính trên cả lớp (mở việc một em không trống ô tổng). */
  rowsTong?: Row[];
  today: string;
};

export const lichCua = (r: Row, k: string) => r.skillSchedule.find((x) => x.skill === k);
/** N590: màu của % cả bài hay từng môn trong một dòng, theo ngưỡng của lớp. */
export const mucCua = (r: Row, tyLe: number | null | undefined) => mucDiemThuong(tyLe, r.result.passThreshold, r.result.mocNguong);
/** Lý do môn bị huỷ, đúng loại huỷ (Đợt 81a: từng vắng rồi mới Huỷ tay thì không ghi "vắng"). */
export const lyHuyCua = (s: SkillSchedule) => lyDoHuy({ huyTay: s.huyTay, huyQuaHan: s.huyQuaHan, huyVang: s.huyVang, sit: 'cancelled' });
export const ketQuaCua = (r: Row, k: string) => r.result.skills.find((x) => x.skill === k);
/** Đợt 71e: [điểm, tổng] ô đang hiện — máy chủ so khi ghi vắng (`kiemChamTrung`). */
export const diemThuongLucMo = (x: { score: number | null; total: number | null } | undefined): (number | null)[] => [x?.score ?? null, x?.total ?? null];

/**
 * MỘT Ô CỦA DÒNG — dữ liệu cho `ODiemThuong`, dùng chung cho lưới và màn điện thoại (MotKyNang) để hai nơi không lệch.
 * `trong` = ô còn phải nhập của người đang xem (cuộn tới em đầu tiên chưa có điểm, Q12). `dung` = môn vắng / đã huỷ phần
 * thi mà chưa có điểm: không là việc; `chuDung` ghi trạng thái (NHAP-DIEM-b: người nhập được ô vẫn có ô nhập).
 * Đợt 26 (N410): môn vắng vẽ theo `oVang` — tuần có dấu là "-", tuần mới là ô trống. Màn không theo tuần nào (`tuanXem` trống): ô chưa điểm xem ở
 * tuần này, ô có điểm xem ở chính tuần thi của nó.
 */
export function oThuong(r: Row, k: string, homNay: string, tuanXem: string | null = null) {
  const s = lichCua(r, k);
  const kq = ketQuaCua(r, k);
  const canEdit = s?.canEdit ?? false;
  const diem = kq?.score ?? null;
  const v = oVang({ noShow: !!s?.noShow, khongDuThi: !!s?.khongDuThi, movedFromStart: s?.movedFromStart ?? null, weekStart: s?.weekStart ?? null,
    tuanXem: tuanXem ?? (diem !== null && s?.weekStart ? s.weekStart : mondayOfDate(homNay)) });
  /* Điểm của chính tuần có dấu (dời tay về đó) thắng dấu "-". */
  const dau = v.hienDau && !(diem !== null && s?.weekStart === s?.movedFromStart);
  const trong = canEdit && diem === null && !dau && s?.progress !== 'upcoming'
    && s?.progress !== 'cancelled' && s?.progress !== 'absent' && !s?.khongDuThi;
  const dung = diem === null && (s?.progress === 'absent' || s?.progress === 'cancelled');
  const chuDung = !dung ? null : s!.progress === 'absent' ? t('Đã vắng') : s!.huyQuaHan ? t('chưa chấm') : t('Đã huỷ');
  /* Quá hạn chấm của CHÍNH môn này (hạn riêng từng môn, mục 10.5), ngày dạng dd/mm. */
  const quaHan = diem === null && s?.overdue && s.deadline ? t('Quá hạn {ngay}', { ngay: ngay(s.deadline, homNay) }) : null;
  const cell = {
    diem, tong: kq?.total ?? null,
    dau,
    vang: !v.duoi || (diem !== null && !dau) ? null : v.duoi.chieu === 'tu' ? chuDoiVang(v.duoi.tuan, homNay) : `→ ${tuanLich(v.duoi.tuan, homNay)}`,
    vangRa: s?.vangRa,
    oTuanCu: dau && diem !== null,
    khongDuThi: !!s?.khongDuThi,
    goDau: !!s?.goDau,
    tuanDoiTu: s?.noShow ? (s.movedFromStart ? tuanLich(s.movedFromStart, homNay) : t('tuần cũ')) : null,
    tuanHienTai: s?.weekStart ? tuanLich(s.weekStart, homNay) : null,
    chuaToiTuan: s?.progress === 'upcoming',
    luotHuy: r.status === 'cancelled',
    tiLe: kq?.ratio ?? null, ketQua: kq?.outcome, muc: mucCua(r, kq?.ratio),
  };
  return { s, kq, canEdit, trong, dung, chuDung, quaHan, cell };
}

/**
 * TỔNG SỐ CÂU CỦA LỚP (N598) — một nguồn cho lưới và màn một kỹ năng: số GV đã gõ (máy chủ nhớ theo bài, môn), chưa ai gõ thì số hay gặp nhất của cột.
 * `ghi` đổi số ngay trên lưới rồi mới gửi (gõ tổng xong gõ điểm liền vẫn đúng tổng); gửi hỏng thì trả số cũ và ném lỗi. Trả lời = lệnh Hoàn tác, hoặc null khi số
 * không đổi. Lưới gồm nhiều bài (mọi Checkpoint của một việc): ghi cho từng bài.
 */
export function useTongLop(data: ThuongSheet) {
  const hangLuoi = useContext(HangLuoiCtx);
  const rows = data.rowsTong ?? data.rows;
  const [go, setGo] = useState<Record<string, number | null>>({});
  const daNho = JSON.stringify(data.tongCau ?? {});
  useEffect(() => setGo((x) => (Object.keys(x).length ? {} : x)), [daNho]);   // bản mới của máy chủ thắng số vừa gõ
  const bai = [...new Set(rows.map((r) => r.kind))];
  const nho = (b: string, k: string) => { const o = `${b}|${k}`; return o in go ? go[o] : data.tongCau?.[b]?.[k] ?? null; };
  const nhoMoi = useRef(nho);   // lệnh Hoàn tác chạy sau vài lượt vẽ: phải đọc số đang nhớ lúc đó
  nhoMoi.current = nho;
  const hayGap = useMemo(() => Object.fromEntries(data.programme.skills.map((k) => [k, tongHayGap(rows.map((r) => ({ tong: ketQuaCua(r, k)?.total ?? null, luc: lichCua(r, k)?.nhapLuc ?? null })))])) as Record<string, number | null>,
    [rows, data.programme.skills]);
  const tong = (k: string, b?: string) => (b ? nho(b, k) : null) ?? bai.map((x) => nho(x, k)).find((x) => x !== null) ?? hayGap[k] ?? null;
  const ghi = async (k: string, moi: (number | null)[]): Promise<(() => Promise<unknown>) | null> => {
    const cu = bai.map((b) => nhoMoi.current(b, k));
    if (cu.every((x, i) => x === moi[i])) return null;
    const dat = (ds: (number | null)[]) => setGo((x) => ({ ...x, ...Object.fromEntries(bai.map((b, i) => [`${b}|${k}`, ds[i]])) }));
    dat(moi);
    try { await Promise.all(bai.map((b, i) => api.put(`/regular/classes/${data.class.id}/tong-cau`, { bai: b, skill: k, tong: moi[i] }))); } catch (e) { dat(cu); throw e; }
    invalidateGop('/regular', ...duongLopLuu(hangLuoi));
    return () => ghi(k, cu);
  };
  return { tong, ghi: (k: string, so: number | null) => ghi(k, bai.map(() => so)) };
}

/** Một ô "Tổng số câu": bấm vào chọn cả số; Enter hoặc rời ô mới nhận, Esc bỏ chữ đang gõ. Xoá trống = bỏ số đã nhớ. */
function OTong({ k, so, nhan, lon, loi, idLoi, onLoi, onGhi }: {
  k: string; so: number | null; nhan: string; lon: boolean; loi: boolean; idLoi: string; onLoi: (cau: string | null) => void; /** false = chưa lưu được. */ onGhi: (so: number | null) => Promise<boolean>;
}) {
  const [chu, setChu] = useState<string | null>(null);
  const vuaVao = useRef(false);
  const nhanSo = async () => {
    if (chu === null) return;
    const v = chu.trim();
    if (v !== '' && !(SO_TONG.test(v) && Number(v) > 0)) { onLoi(t('Từ 1 đến {n}', { n: TONG_CAU_MAX })); return; }
    setChu(null); onLoi(null);
    if (!(await onGhi(v === '' ? null : Number(v)))) setChu((x) => x ?? chu);   // lưu hỏng: giữ số đang gõ, Enter là gửi lại
  };
  return (
    <input data-tong={k} className={`${lon ? 'field w-[60px] h-11 px-1 text-center tabular-nums text-base' : 'field w-12 px-1 py-0.5 text-center tabular-nums [&:not([data-pn]_*)]:h-7'}${loi ? ' border-rose-400/70 text-bad' : ''}`} inputMode="numeric"
      value={chu ?? (so === null ? '' : String(so))} placeholder={O_TRONG} title={t('Tổng số câu của đề cả lớp làm — ô còn trống tổng lấy sẵn số này.')} aria-label={nhan}
      aria-invalid={loi || undefined} aria-describedby={loi ? idLoi : undefined}
      onFocus={(e) => { e.currentTarget.select(); vuaVao.current = true; }}
      onMouseUp={(e) => { if (vuaVao.current) { vuaVao.current = false; e.preventDefault(); } }}
      onChange={(e) => { setChu(e.target.value); if (loi) onLoi(null); }} onBlur={() => void nhanSo()}
      onKeyDown={(e) => {
        if (e.key === 'Enter') { e.preventDefault(); void nhanSo(); }
        if (e.key === 'Escape' && chu !== null) { e.preventDefault(); setChu(null); onLoi(null); }
      }} />
  );
}
const SO_TONG = /^\d{1,3}$/;

/** "Tổng số câu" + ô của từng môn người xem nhập được. Câu lỗi hoặc "✓ Đã lưu · Hoàn tác" đứng phía không đẩy ô: trước nhãn khi khối canh phải, sau ô cuối ở panel (index.css). */
export function TongSoCau({ mon, ct, lop, lon = false }: { mon: readonly string[]; ct: string; lop: ReturnType<typeof useTongLop>; lon?: boolean }) {
  const [vua, setVua] = useState<{ k: string; lui: () => Promise<unknown> } | null>(null);
  const [loi, setLoi] = useState<{ k: string; cau: string } | null>(null);
  const khoi = useRef<HTMLSpanElement>(null), idLoi = useId();
  useEffect(() => {
    if (!vua) return undefined;
    const hen = setTimeout(() => setVua(null), HOAN_TAC_VANG_MS);
    return () => clearTimeout(hen);
  }, [vua]);
  const boLoi = (k: string) => setLoi((x) => (x?.k === k ? null : x));
  const lam = async (k: string, viec: () => Promise<unknown>) => {
    setVua(null); boLoi(k);
    try { const lui = await viec() as (() => Promise<unknown>) | null; if (lui) setVua({ k, lui }); return true; } catch (e: any) { setLoi({ k, cau: e.message }); return false; }
  };
  return (
    <span ref={khoi} className="tong-so-cau ml-auto inline-flex items-center gap-2 whitespace-nowrap">
      {(loi || vua) && <span className="tong-bao inline-flex gap-3 text-[13px] font-semibold">
        {loi && <span id={idLoi} role="alert" className="text-bad">{loi.cau}</span>}
        {vua && <span role="status" className="inline-flex items-center gap-2"><span className={LOP_DA_LUU}>✓ {t('Đã lưu')}</span>
          <button type="button" className="link-nho" onMouseDown={(e) => e.preventDefault()} onClick={() => {
            khoi.current?.querySelector<HTMLInputElement>(`[data-tong="${vua.k}"]`)?.focus();
            void lam(vua.k, async () => { await vua.lui(); return null; });
          }}>{t('Hoàn tác')}</button></span>}
      </span>}
      <span className="text-[13px] font-semibold text-slate-400">{t('Tổng số câu')}</span>
      {mon.map((k) => (
        <label key={k} className="inline-flex items-center gap-2 text-[13px] text-slate-300">
          {mon.length > 1 && tenMonNgan(ct, k)}
          <OTong k={k} so={lop.tong(k)} nhan={t('Tổng số câu chung của cột {tenMon}', { tenMon: tenMon(ct, k) })} lon={lon} loi={loi?.k === k} idLoi={idLoi}
            onLoi={(cau) => (cau ? setLoi({ k, cau }) : boLoi(k))} onGhi={(so) => lam(k, () => lop.ghi(k, so))} />
        </label>
      ))}
    </span>
  );
}

/** Ô chưa có điểm của môn thi tuần khác tuần đang xem: chữ mờ "W4 SEP", không ô nhập. */
const thiTuanKhac = ({ s, cell }: Pick<ReturnType<typeof oThuong>, 's' | 'cell'>, tuanDangXem: string | null) =>
  !!tuanDangXem && !!s?.weekStart && s.weekStart !== tuanDangXem && cell.diem === null && !cell.dau;

/* BANG-1: rộng cột theo kiểu của `Bang`. Chủ SP 20/11: ô môn sửa được = đúng / tổng + ⋯ (Nhận xét vào ⋯) → 164 px (trước 236 có nút chữ "Nhận xét")
   — Head (4 môn nhập được) vừa khung 1280: 250 + 4 × 164 + 150 = 1056 (Đợt 78e: cột Kết quả hết nhãn Case và dòng phụ, 260 → 150). */
const COT_MON = 164;
const COT_KQ = 150;
/* G1-11: lưới gọn trong panel việc. */
const COT_TEN_GON = 200;
const COT_MON_GON = 118;

/**
 * Ô MÔN ĐÃ HUỶ / VẮNG, NGƯỜI XEM NHẬP ĐƯỢC (PTA [XM] 22/11): chữ thay ô nhập; bấm / Tab vào chữ → ô nhập (con trỏ vào ô đúng), gõ điểm = tự khôi phục
 * (`luuHuy`) hay đã làm bài. Rời ô mà chưa gõ → về chữ. Màn 375 một môn: chip "Đã huỷ". Lưới (Đợt 78e): `chu` chữ trơn "Vắng" / "Đã huỷ".
 */
export function OHuyGo({ ly, chuaCham = false, chu, goi, sau, children }: { ly: string | null; /** N484: ô quá 30 ngày chưa chấm. */ chuaCham?: boolean;
  chu?: string; /** Chữ rê chuột của `chu`, cả câu. */ goi?: string; /** Đứng sau chữ: "✓ Hoàn tác" của lần ghi vắng vừa rồi. */ sau?: ReactNode; children: ReactNode }) {
  const [mo, setMo] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => { if (mo) ref.current?.querySelector('input')?.focus(); }, [mo]);
  if (!mo && chu && !chuaCham) {
    /* Con trỏ do lưới trả về (`data-tra`, Đợt 81a) thì đứng ở chữ, chưa mở ô: "✓ Vắng · Hoàn tác" còn hiện. Gõ số là mở. */
    return <><button type="button" className="o-chu" title={goi} aria-label={goi} onClick={() => setMo(true)} onFocus={(e) => { if (!e.currentTarget.hasAttribute('data-tra')) setMo(true); }}
      onKeyDown={(e) => { if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) setMo(true); }}>{chu}</button>{sau}</>;
  }
  if (!mo) return chuaCham ? <OChuaCham onMo={() => setMo(true)} /> : <ChipDaHuy ly={ly} onMo={() => setMo(true)} />;
  return (
    <span ref={ref} className="contents" onBlur={(e) => {
      const o = e.currentTarget;
      if (o.contains(e.relatedTarget as Node | null)) return;
      if (![...o.querySelectorAll('input')].some((x) => x.value.trim() && x.value.trim() !== '-' && !x.classList.contains('o-tong'))) setMo(false);
    }}>{children}</span>
  );
}

/** Đợt 40a-2: ô vừa lưu điểm của lưới — một ô mỗi lúc. `diem` = điểm vừa lưu: ô đổi khác đi (huỷ, vắng, hoàn tác) thì dấu hết đúng. */
type VuaLuu = { o: string; diem: number | null; lui?: () => void; /** Đợt 71e: vừa ghi vắng (`diem` null). */ vang?: true };

/**
 * Lưu một ô của lưới lớp thường cho MỘT dòng — cùng dáng `useSaveScore` của FT: trạng thái lưu riêng TỪNG Ô,
 * chặn gửi lặp cùng một ô, lỗi thì giữ bản nháp. `nem` = ném lỗi cho hộp lý do hiện câu lỗi tại ô.
 */
export function useLuuThuong(attemptId: number, onReload: (daThay?: boolean) => void, ct: string | null = null, tenHv?: string,
  /** ĐB-3 (mockup v30 d2): lưới gõ thẳng ô — chấm trùng hỏi tại hàng (`hoiO` → `HangHoiO`), không hộp giữa màn. Lưu từ hộp (`nem`) vẫn hỏi chung. */
  taiCho = false,
  /** Đợt 40a-2: có thì "✓ Đã lưu · Hoàn tác" hiện tại ô, thay toast của lần sửa thường. */
  datVuaLuu?: (x: VuaLuu | null) => void) {
  const hoiCho = useHoiTaiCho();
  const hangLuoi = useContext(HangLuoiCtx);   // TOC-PUT #7: lưới đang mở — máy chủ trả hàng vừa lưu, thay tại chỗ
  const tenO = (k: string) => tenMon(ct, k), ai = tenHv ? ` · ${tenHv}` : '';
  const toast = useToast();
  /* Trạng thái lưu THEO TỪNG Ô (PR-UX1): một ô hỏng không bị ô lưu sau che thành "Đã lưu". */
  const tt = useTrangThaiLuuO<Record<string, unknown>>(`thuong:${attemptId}`);
  const inflight = useRef(new Set<string>());

  const gui = async (skill: string, body: Record<string, unknown>, opts: SaveOpts = {}): Promise<any | null> => {
    if (inflight.current.has(skill)) return null;
    inflight.current.add(skill);
    /* Đợt 71e (K8-L03): lưu nhận xét không đụng ô điểm còn lệnh lưu lỗi — "Lưu lại" ở lại tới khi điểm lưu thật. */
    const giuLoi = 'nhanXet' in body && tt.hong.current.has(skill), bo = () => { if (!giuLoi) tt.bo(skill); };
    if (!giuLoi) tt.batDau(skill);
    try {
      const r = await api.put<any>(`/regular/attempts/${attemptId}/scores/${encodeURIComponent(skill)}${thamSoHang(hangLuoi)}`, body,
        /* PTA rà #2438: đang hỏi = CHƯA lưu — bỏ "Đang lưu…" của ô; trả lời Ghi đè thì gửi lại, Giữ thì `laGiuDiem` dọn. */
        taiCho && !opts.nem ? { hoi: (cau, nut, khong) => { tt.bo(skill); return hoiCho.hoi(cau, nut, khong); } } : undefined);
      /* Không `invalidate('/cham')`: Lịch Test tự tải lại dải số GỘP 1,5 s sau lần lưu cuối (PR-UX1 Q14) qua `onReload` —
         tải lại mỗi ô làm nặng Turso. Lưới (`/classes/:id/cham`) vẫn tải lại qua `/classes`. */
      /* W1: điểm thường → gộp vô hiệu 1,5 s; "-" (vắng, đổi lịch) → ngay. PR-S6F-a: badge /my-work vẫn tải lại sau khi nhập điểm. */
      /* Đợt 20b (N387, D20B-8): lần lưu không đổi việc nào (`dao` không kèm `doiViec`) → khỏi gọi lại /my-work. */
      const ds = ['/regular', ...duongLopLuu(hangLuoi), '/attempts', '/students', '/tong-quan', ...(r?.dao && !r.tuDong && !r.doiViec ? [] : ['/my-work']), ...(r?.tuDong?.chamBu ? ['/cham/qua-30-ngay'] : [])];
      if ('noShow' in body) ds.forEach((p) => invalidate(p)); else invalidateGop(...ds);
      if (!giuLoi) tt.thanhCong(skill);
      const mayLam = r?.tuDong && !r.tuDong.chamBu;
      if (mayLam) thongBaoTuDong(toast, `thuong:${attemptId}:${skill}`, tenMonNgan(ct, skill), tenHv, r.tuDong, !datVuaLuu && r.dao ? { dao: r.dao, sauKhi: () => onReload() } : null);   // rà chặn cứng ⑤
      /* Điểm đè điểm cũ, hoặc máy tự làm kèm → `dao`: Hoàn tác trả cả hệ quả (Đợt 83a). */
      if (datVuaLuu) datVuaLuu(typeof body.score === 'number' ? { o: `${attemptId}:${skill}`, diem: body.score, lui: luiCua(skill, body, r) } : null);
      else if (r?.dao && !mayLam) thongBaoSuaDiem(toast, `thuong:${attemptId}:${skill}`, tenMonNgan(ct, skill), tenHv, r.dao, () => onReload(), !!r.tuDong?.chamBu);
      onReload(!!(r?.hang && hangLuoi?.thay(r.hang)));   // TOC-PUT #7: SAU vô hiệu gộp — đã thay hàng thì nơi gọi khỏi tải lại lưới
      /* NHAP-DIEM-b: xoá một điểm đã có (ô trống + Lưu) — điểm được cất; Hoàn tác 10 s = Khôi phục (điểm, người nhập, ngày nhập đầu về đủ). */
      if (opts.xoaDiem) {
        toast.push('ok', t('Đã xoá {mon}{ai}', { mon: tenMonNgan(ct, skill), ai: tenHv ? ` · ${tenHv}` : '' }), {
          key: `xoa-diem:${attemptId}:${skill}`, ms: HOAN_TAC_VANG_MS, demLui: true,
          hanhDong: { nhan: t('Hoàn tác'), onBam: () => void guiHuyDiem(toast, { attemptId, skill, mon: tenMonNgan(ct, skill), tenHv, huy: false, onDone: onReload }) },
        });
      }
      return r ?? {};
    } catch (e: any) {
      /* Chấm trùng: "Giữ điểm" — không lỗi, bỏ bản nháp, tải lại để ô hiện điểm người kia vừa nhập. */
      if (laGiuDiem(e)) { bo(); onReload(); if (opts.nem) throw e; return { giuDiem: true }; }
      /* Hộp lý do đang mở: câu lỗi hiện trong hộp, ô không bật "Lưu lại". */
      if (opts.nem) { bo(); throw e; }
      /*
       * Máy chủ TỪ CHỐI lệnh "-" (ví dụ Q5: dời vượt qua đợt kế tiếp; chưa tới tuần thi): gửi lại y nguyên không bao giờ
       * thành — báo đúng câu của máy chủ, ô về giá trị đã lưu, không có "Lưu lỗi · Thử lại". Lỗi mạng / 5xx vẫn có.
       */
      if ('noShow' in body && laTuChoi(e)) {
        tt.bo(skill);
        toast.push('error', `${tenO(skill)}${ai}: ${e.message}`);
        return null;
      }
      tt.hongO(skill, body, e.message);
      if (!('noShow' in body && datVuaLuu)) toast.push('error', `${tenO(skill)}${ai}: ${e.message}`);
      return null;
    } finally {
      inflight.current.delete(skill);
    }
  };

  /**
   * Hoàn tác tại ô: đè điểm cũ, hoặc lần lưu kéo theo bỏ vắng, bỏ huỷ, dời tuần → `dao` của máy chủ (mọi thứ về như trước, cả Case, việc, tin); ô trước đó trống → xoá trống lại.
   */
  const luiCua = (skill: string, body: Record<string, unknown>, r: any): (() => void) | undefined => {
    const cu = body.diemLucMo as (number | null)[] | undefined;
    if (r?.dao) {
      const bam = nutHoanTacDiem(toast, `${r.tuDong && !r.tuDong.chamBu ? 'tu-dong' : 'sua-diem'}:thuong:${attemptId}:${skill}`, r.dao, () => onReload()).hanhDong.onBam;
      return () => { datVuaLuu!(null); bam(); };
    }
    if (!cu || cu[0] !== null || r?.tuDong) return undefined;
    return () => void gui(skill, { score: null, total: cu[1], diemLucMo: [body.score, body.total] }).then((x) => { if (x && !x.giuDiem) toast.push('ok', t('Đã hoàn tác'), { key: `sua-diem:thuong:${attemptId}:${skill}` }); });
  };

  const luu = async (skill: string, p: { score: number | null; total: number | null; lyDo?: string; diemLucMo?: (number | null)[] }, opts?: SaveOpts) =>
    (await gui(skill, p, opts)) !== null;   // trường trống (lyDo, diemLucMo) JSON tự bỏ

  /* Dấu "-" gửi RIÊNG (máy chủ không nhận kèm điểm/tổng): ghi dấu là dời môn sang tuần sau, gỡ dấu là trả về tuần cũ. */
  const dau = async (skill: string, bat: boolean, hoanTac?: () => void, /** Đợt 71e: [điểm, tổng] ô đang hiện. */ lucMo?: (number | null)[], traLai = false) => {
    const r = await gui(skill, traLai ? { noShow: true, hoanTac: true } : { noShow: bat, ...(bat ? { diemLucMo: lucMo } : {}) });
    if (r?.giuDiem) return false;   // giữ điểm người kia: chưa ghi vắng
    // `traLai`: Hoàn tác của "Bỏ vắng" — dấu và lịch về như trước khi bỏ
    if (r && bat) {
      /* Rà 11/11 G1-03: lớp thường cũng có Hoàn tác 10 s (= gỡ "-"), như FT. NHAP-DIEM-b: "-" đè lên điểm (máy chủ cất điểm, `daCat`) →
         Hoàn tác = Khôi phục (điểm về + bỏ vắng), không chỉ gỡ "-". */
      const traDiem = r.daCat ? () => void guiHuyDiem(toast, { attemptId, skill, mon: tenMonNgan(ct, skill), tenHv, huy: false, onDone: onReload }) : null;
      /* Đợt 71e (K8-L14): lưới báo ngay tại ô, không thông báo góc (che ô đang gõ). Máy huỷ luôn, hay gửi lặp thì vẫn nói bằng thông báo. */
      if (datVuaLuu && r.moved && !r.lapVang) { const lui = traDiem ?? hoanTac ?? (() => void dau(skill, false)); datVuaLuu({ o: `${attemptId}:${skill}`, diem: null, vang: true, lui: () => { datVuaLuu(null); lui(); } }); return true; }
      thongBaoVang(toast, `${attemptId}:${skill}`, tenMonNgan(ct, skill), tenHv,   // K4: gõ "-" và nút Vắng cùng một thông báo
        r.khongDuThi ? { kq: 'khong-du-thi' } : r.moved ? { kq: 'doi', tuanMoi: r.tuanMoi } : null, r.lapVang ? undefined : traDiem ?? hoanTac ?? (() => void dau(skill, false)));
    } else if (r && r.moved) {
      toast.push('ok', t('Đã bỏ vắng {tenMonNgan}{x} · về {x2}', { tenMonNgan: tenMonNgan(ct, skill), x: tenHv ? ` · ${tenHv}` : '', x2: r.tuanMoi ?? t('tuần cũ') }), {
        key: `vang:${attemptId}:${skill}`, ms: HOAN_TAC_VANG_MS, demLui: true,
        hanhDong: { nhan: t('Hoàn tác'), onBam: () => void dau(skill, true, undefined, undefined, true) },
      });
    } else if (r && r.giuLich) {
      toast.push('ok', t('Đã bỏ vắng {tenMonNgan}{x} · giữ {x2}', { tenMonNgan: tenMonNgan(ct, skill), x: tenHv ? ` · ${tenHv}` : '', x2: r.tuanMoi ?? t('tuần mới') }));   // PR-BV: tuần mới đã có điểm
    } else if (r) {
      toast.push('ok', t('Đã khôi phục {mon}{ai}', { mon: tenMonNgan(ct, skill), ai: tenHv ? ` · ${tenHv}` : '' }));   // N342: gỡ "Đã huỷ" (MT cũ), tuần không đổi
    }
    return r !== null;
  };

  /** Gửi lại đúng lệnh đã hỏng của một ô / của mọi ô lỗi trên dòng. */
  const luuLai = (skill: string) => { const b = tt.hong.current.get(skill); if (b) void gui(skill, b); };
  const retry = () => { for (const k of [...tt.hong.current.keys()]) luuLai(k); };
  /* OV-4b: nhận xét lưu riêng (hộp "Nhận xét"); lỗi ném ra để hộp giữ chữ đã gõ. */
  const nhanXet = async (skill: string, v: string | null, lucMo?: string | null) => (await gui(skill, { nhanXet: v, nhanXetLucMo: lucMo }, { nem: true })) !== null;

  /* PTA [XM] 22/11 (luật đơn giản hoá: thao tác tự nhiên, không thêm bước): gõ điểm vào môn ĐÃ HUỶ = máy chủ tự khôi phục + lưu (NHAP-DIEM-b) —
     toast "Đã khôi phục" có Hoàn tác 10 s (huỷ lại, điểm vừa gõ cất như Huỷ điểm). */
  const luuHuy = async (skill: string, p: { score: number | null; total: number | null; lyDo?: string }, opts?: SaveOpts) => {
    const ok = await luu(skill, p, opts);
    if (ok && p.score !== null) {
      const mon = tenMonNgan(ct, skill);
      toast.push('ok', t('Đã khôi phục {mon}{ai}', { mon, ai: tenHv ? ` · ${tenHv}` : '' }), {
        key: `huy-diem:${attemptId}:${skill}`, ms: HOAN_TAC_VANG_MS, demLui: true,
        hanhDong: { nhan: t('Hoàn tác'), onBam: () => void guiHuyDiem(toast, { attemptId, skill, mon, tenHv, huy: true, onDone: onReload }) },
      });
    }
    return ok;
  };

  return {
    luu, luuHuy, dau, nhanXet, status: tt.status, lastError: tt.lastError, retry, o: tt.o, loi: tt.loi, luuLai, soLoi: tt.soLoi,
    loiNhap: tt.loiNhap, coGuiLai: tt.coGuiLai, hoiO: hoiCho.dang,
  };
}

/**
 * `tuanDangXem` (Lịch Test, PR-UX1 Q10): ô chưa có điểm của môn thi tuần khác → chữ mờ `W4 SEP`, không ô nhập — chưa
 * phải việc của tuần đang xem. Ô "-" ở đúng tuần vắng giữ nguyên (có `→ tuần mới`).
 */
export function LuoiThuong({ data, onReload, kn = null, hv = null, tuanDangXem = null, anNutTao = false, gon = false, conCho = '' }: {
  data: ThuongSheet; onReload: () => void; kn?: string | null; hv?: number | null; tuanDangXem?: string | null;
  /** G1-11 (mockup `thiet-ke/2026-11-13-test-g1/g1-11-nhap-diem.html`, #1434): lưới trong panel việc ~720 px — Kết quả (và % tổng Checkpoint) xuống DƯỚI tên ở cột
   *  "Học viên · Kết quả", ô môn HAI TẦNG (đúng / tổng trên · Nhận xét + ⋯ dưới). 4 môn FOU / BE / ELE vừa panel, không cuộn ngang. Lưới đầy đủ (trang Test) không đổi. */
  gon?: boolean;
  /** PR-DL: Điểm theo lớp không tạo bài ("không tự tạo lịch") — ẩn nút "Tạo bài kiểm tra theo chương trình" và câu nhắc nút. */
  anNutTao?: boolean;
  /** Lịch Test: "GV (môn) · …" còn chờ — cùng MỘT dòng công cụ với Tổng số câu (trái / phải). */
  conCho?: string;
}) {
  const toast = useToast();
  const skills = data.programme.skills;
  const grid = useRef<(HTMLInputElement | null)[][]>([]);
  const tongLop = useTongLop(data);
  const [busy, setBusy] = useState(false);

  const cotSuaDuoc = (k: string) => data.rows.some((r) => lichCua(r, k)?.canEdit);
  /* PANEL-GON (v24 P1): trong panel việc 720 — cột Kết quả riêng ở mép phải (luật cột: tên 2 phần, cột môn / Kết quả bằng nhau, index.css) thay
     "Kết quả dưới tên" (G1-11 `gon`); em còn ô trống lên trên, "Đã có điểm · n em" là dòng gập trong CÙNG lưới. Nhóm chốt lúc mở lưới. */
  const trongPanel = useContext(OTrongPanel) && !gon;
  const chiTrong = useContext(ChiOTrongContext);
  const giuHang = useGiuHang(chiTrong ? tuanDangXem ?? '' : null);
  const tenGvCot = useTenGvCot(data.gvCot);
  const conOTrong = (r: Row) => skills.some((k) => { const o = oThuong(r, k, data.today, tuanDangXem); return o.canEdit && o.trong; });
  const [xongLucMo] = useState(() => new Set(data.rows.filter((r) => !conOTrong(r)).map((r) => r.attemptId)));
  const [moXong, setMoXong] = useState(true);
  /* Đợt 40a-2: ô vừa lưu, hết sau 10 giây. */
  const [vuaLuu, setVuaLuu] = useState<VuaLuu | null>(null);
  useEffect(() => {
    if (!vuaLuu) return undefined;
    const hen = setTimeout(() => setVuaLuu(null), HOAN_TAC_VANG_MS);
    return () => clearTimeout(hen);
  }, [vuaLuu]);
  const plan = async () => {
    setBusy(true);
    try {
      const r = await api.post<{ created: number; students: number }>(`/regular/classes/${data.class.id}/plan`, {});
      toast.push(r.created > 0 ? 'ok' : 'info',
        r.created > 0 ? t('Đã tạo {created} bài kiểm tra cho {students} học viên.', { created: r.created, students: r.students })
                      : t('Mọi học viên đều đã có đủ bài kiểm tra.'));
      /* `invalidate('/classes')` tự tải lại lưới (đường `/classes/:id/cham`) — không gọi `onReload`, vì đó là tín hiệu "vừa lưu điểm". */
      invalidate('/regular'); invalidate('/classes');
    } catch (e: any) { toast.push('error', e.message); } finally { setBusy(false); }
  };
  /* OV-6b2: lớp liên tục (chương trình không có mốc cố định) — xếp Checkpoint ở Kế hoạch Test, không nút tạo bài. */
  /* AU-GON A2-13: nút chỉ hiện khi còn em thiếu bài (đếm từ `rows` đã nạp: em có ít dòng hơn số mốc của chương trình); lớp đủ bài thì không — thao tác thừa.
     ponytail: em chưa có dòng nào không đếm được ở đây (em mới vào đã tự có bài mặc định — `taoBaiThuongMacDinh`). */
  const soMoc = docBaiTest(data.programme.baiTest).bai.filter((b) => !b.bo).length || data.programme.checkpoints.length;
  const dem = new Map<number, number>();
  for (const r of data.rows) dem.set(r.studentId, (dem.get(r.studentId) ?? 0) + 1);
  const conThieuBai = [...dem.values()].some((n) => n < soMoc);
  const nutTao = data.canPlan && !anNutTao && soMoc > 0 && (data.rows.length === 0 || conThieuBai) && (
    <button className="btn btn-sm" onClick={plan} disabled={busy}>
      {busy ? t('Đang tạo…') : data.rows.length === 0 ? t('Tạo bài kiểm tra theo chương trình') : t('Tạo bài còn thiếu')}
    </button>
  );

  if (data.rows.length === 0) {
    return (
      <Empty
        title={t('Lớp này chưa có bài kiểm tra nào')}
        hint={anNutTao ? undefined : data.programme.lapMoiTuan ? (data.canPlan ? t('Xếp Checkpoint ở Kế hoạch Test.') : t('Head chưa xếp Checkpoint.')) : data.canPlan
          ? t('Tạo bài Progress / Final theo mốc tuần học.')
          : t('Head cần tạo kế hoạch kiểm tra cho lớp này.')}
        action={nutTao || undefined}
      />
    );
  }

  /* R1-LUU-TIEP: Enter (`boChiDoc`) bỏ qua ô chỉ đọc (đã có điểm — gõ số ở đó mở hộp sửa có lý do), sang ô còn nhập được; ↑ / ↓ đi qua mọi ô. */
  const move = (row: number, col: number, dr: number, boChiDoc = false) => {
    for (let r = row + dr; r >= 0 && r < grid.current.length; r += dr) {
      const el = grid.current[r]?.[col];
      if (el && !(boChiDoc && el.readOnly)) { el.focus(); el.select(); return; }
    }
  };
  /* OV-6b2 (mockup §6): lưới Checkpoint có thêm cột "% tổng" trước Kết quả. */
  /* Đợt 50a: chương trình không xét đạt — cột Kết quả đã ghi tổng điểm và %, không cột "% tổng", không trợ giúp về mức đạt. */
  const khongXet = data.passThreshold === 0;
  const laCp = !khongXet && data.rows.some((r) => r.kind.startsWith('checkpoint'));
  /* Đợt 40a-2: bảng nửa màn (677 px) — mọi cột môn cùng bề rộng (K9), tên nhận phần còn lại. Từ ba môn: ô gọn (`.o-gon`). */
  const oGon = skills.length > 2;
  const rongMon = [0, 240, laCp ? 160 : 170, laCp ? 112 : 129][skills.length] ?? 102;
  const goiYKq = khongXet ? t('Tổng điểm các môn / tổng số câu — khi đủ mọi môn.') : t('Đạt từ 70 % trở lên. Thiếu điểm khác chưa đạt: môn chưa chấm không bị tính là chưa đạt.');
  const cotDs: DinhNghiaCot[] = gon ? [
    /* G1-11: tên + Kết quả một cột; môn 118 (sửa được) / 104 (chỉ đọc) → 200 + 4 × 118 = 672 ≤ thân panel 720. */
    { key: 'hv', nhan: t('Học viên · Kết quả'), kieu: 'ten', rong: COT_TEN_GON, goiY: laCp ? `${goiYKq} ${t('% tổng: tổng điểm các môn / tổng số câu — khi đủ mọi môn.')}` : goiYKq },
    ...skills.map((k): DinhNghiaCot => ({
      key: k, nhan: tenMonNgan(data.programme.code, k), kieu: 'diem-ti-le', rong: cotSuaDuoc(k) ? COT_MON_GON : 104, sang: kn === k, goiY: tenMon(data.programme.code, k),
    })),
    /* AUDIT-1611 A1-14: cột đệm cuối nhận phần thừa — tên giữ 200 px, ô điểm ngay sau tên (như lưới FT), không dồn mép phải. */
    { key: 'du', nhan: '', kieu: 'chu', linhHoat: true },
  ] : [
    { key: 'hv', nhan: t('Học viên'), kieu: 'ten', ...(trongPanel ? { linhHoat: true } : { rong: 250 }), goiY: t('Cột này đứng yên khi cuộn ngang.') },   // B8 + N55: tên gốc 250 (tên 5 chữ một dòng ở 1440), cột điểm chia đều
    ...skills.map((k): DinhNghiaCot => ({
      key: k, nhan: tenMonNgan(data.programme.code, k), kieu: 'diem-ti-le', rong: trongPanel ? rongMon : cotSuaDuoc(k) ? COT_MON : 128,   /* chỉ đọc: "✗ 17/25" + ⋯ */ sang: kn === k, goiY: tenMon(data.programme.code, k),
    })),
    ...(laCp ? [{ key: 'pt', nhan: t('% tổng'), kieu: 'phan-tram', ...(trongPanel ? { rong: 56 } : {}), goiY: t('Tổng điểm các môn / tổng số câu — khi đủ mọi môn.') } as const] : []),
    { key: 'kq', nhan: t('Kết quả'), kieu: 'chip', rong: trongPanel ? (laCp ? 104 : oGon ? 134 : 140) : COT_KQ, goiY: goiYKq },
  ];
  const cc = Object.fromEntries(cotDs.map((c) => [c.key, c])) as Record<string, DinhNghiaCot>;
  /* BANG-1 (cấm điều khiển trong tiêu đề): tổng số câu từng môn là CÔNG CỤ trên bảng, không ở đầu cột. ô tổng còn trống tự lấy số này.
     Chủ SP 25/11: MỘT dòng — trái "Còn chờ: …" (đủ mọi người chấm, cả S / P), phải "Tổng số câu" + các ô (khối phải không bị cắt giữa chừng: hết chỗ thì cả khối xuống dưới). Bỏ "Điền ô trống". */
  const monSua = skills.filter(cotSuaDuoc);
  const congCu = (conCho || monSua.length > 0) && (
    <div className="cong-cu-tong flex w-full flex-wrap items-center gap-x-4 gap-y-1 px-3 pt-2">
      {conCho && <span className="min-w-0 text-[13px] leading-snug text-dim"><ChuConCho ds={conCho} /></span>}
      {monSua.length > 0 && (
        <TongSoCau mon={monSua} ct={data.programme.code} lop={tongLop} />
      )}
    </div>
  );

  /* SUA-UI #19 (chủ SP 25/11): Lịch Test tuần chỉ hiện em có ÍT NHẤT MỘT môn thi đúng tuần đang xem (hoặc dấu "-" dời từ tuần này); em thi cả bộ ở tuần khác không hiện. */
  const hienTuan = (r: Row) => !tuanDangXem || data.programme.skills.some((k) => { const w = lichCua(r, k); return w?.weekStart === tuanDangXem || w?.movedFromStart === tuanDangXem; });
  /* Lịch Test › "Còn trống" (chủ SP 26/11): chỉ em có môn thi ĐÚNG tuần đang xem mà chưa có điểm (không xét quyền sửa; không dự thi / vắng / huỷ không tính; môn vắng đã dời tới tuần này thì tính, N410). */
  const trongTuan = (r: Row) => skills.some((k) => {
    const s = lichCua(r, k);
    return !!s && oTrongTuanThuong(s, ketQuaCua(r, k)?.score ?? null, tuanDangXem);
  });
  const dsHien = data.rows.filter(hienTuan).filter((r) => !chiTrong || giuHang(r.attemptId, trongTuan(r)));
  const dsThieu = dsHien.filter((r) => !xongLucMo.has(r.attemptId));
  const dsXong = dsHien.filter((r) => xongLucMo.has(r.attemptId));
  const TACH = { attemptId: -1 } as Row;
  /* Đợt 81a: lưới có ô người xem nhập được thì Tab chỉ đi các ô đó; lưới chỉ xem giữ Tab qua từng ô. */
  const coO = dsHien.some((r) => skills.some((k) => { const o = oThuong(r, k, data.today, tuanDangXem); return o.canEdit && !thiTuanKhac(o, tuanDangXem); }));
  const hangLuoi = trongPanel && dsThieu.length > 0 && dsXong.length > 0 ? [...dsThieu, TACH, ...(moXong ? dsXong : [])] : dsHien;
  return (
    <div className={`luoi-thuong${gon ? ' luoi-thuong-gon' : trongPanel ? ` luoi-thuong-pn${oGon ? ' o-gon' : ''}${skills.length < 5 ? ' vua-khung' : ''}` : ''}`}>
      <Bang ten={t('Bảng điểm {x}', { x: data.class.code })} cot={cotDs} hang={hangLuoi} khoa={(r) => r.attemptId} deu the375={false} khung={false} dinh congCu={congCu} phuDau={tenGvCot}
        hangRieng={(r) => {
          if (r === TACH) return <DongTach soCot={cotDs.length} nhan={t('Đã có điểm · {n} HV', { n: dsXong.length })} mo={moXong} onDoi={() => setMoXong((x) => !x)} />;
          const ri = data.rows.indexOf(r);
          return (
            <DongThuong
              row={r} rowIndex={ri} sheet={data} laCp={laCp} cc={cc} gon={gon} panel={trongPanel}
              active={hv !== null && r.studentId === hv}
              tongCot={(k) => tongLop.tong(k, r.kind)} coO={coO} onReload={onReload} tuanDangXem={tuanDangXem} vuaLuu={vuaLuu} datVuaLuu={setVuaLuu}
              register={(ci, el) => { grid.current[ri] = grid.current[ri] ?? []; grid.current[ri][ci] = el; }}
              onMove={move}
            />
          );
        }} />
      {nutTao && <div className="flex justify-end px-3 py-2 border-t" style={{ borderColor: 'var(--line)' }}>{nutTao}</div>}
    </div>
  );
}

/** Thao tác của menu một ô (trước "Lịch sử"). Rỗng → `MenuDong` vẽ nút chữ "Lịch sử" bấm thẳng (S4-GD), rộng ~66 px thay ⋯ 28. */
function thaoTacO(row: Row, k: string, sheet: ThuongSheet): ThaoTac[] {
  const homNay = sheet.today;
  const s = lichCua(row, k);
  const coDiem = (ketQuaCua(row, k)?.score ?? null) !== null;
  const tt = trangThaiTT({ batBuoc: true, tuanBatDau: s?.weekStart ?? null, coDiem, sit: s?.sitStatus ?? null, choDuyet: false, lichSu: false, homNay, huyQuaHan: s?.huyQuaHan });
  const tat = thaoTacKyNang(tt, { nhapDiem: s?.canEdit ?? false, quanLy: sheet.canPlan, gvcn: !!sheet.laGvcn, laFt: false, dotHoanTat: !!row.hoanTat, doiLich: s?.doiLich, quaTuan: tuanDaQua(s?.weekStart, homNay),
    han: sheet.han, diemHuy: !!s?.diemHuy, diem: sheet.diem, chuaCham: s?.huyQuaHan });
  return [...(tat.chinh && THAO_TAC_CO_HOP.includes(tat.chinh) ? [tat.chinh] : []), ...tat.menu];
}

/**
 * Đợt 26: mục thao tác ở ⋯ của một môn lớp thường — "Vắng → …" nói trước kết quả, "Bỏ vắng, về …" ngay sau nó (người gỡ được dấu, xem tuần nào cũng có).
 * Lưới, màn một kỹ năng và hồ sơ lượt dùng chung. Tuần mới đã có điểm: bỏ vắng giữ lịch và điểm → không ghi tuần về.
 */
export function mucThaoTacO(ds: readonly ThaoTac[], s: SkillSchedule | undefined, coDiem: boolean, homNay: string, onChon: (x: ThaoTac) => void, boVang: () => void): MucMenu[] {
  const muc: MucMenu[] = ds.map((x) => ({
    key: x, nhan: x === 'bao-vang' && s?.vangRa ? chuNutVang(s.vangRa, homNay) : CHU_THAO_TAC[x], onChon: () => onChon(x), nguyHiem: x === 'huy-diem',
  }));
  if (s?.noShow && s.goDau && !s.khongDuThi && s.progress !== 'cancelled') {
    const i = ds.indexOf('bao-vang'), h = ds.indexOf('huy-diem');
    muc.splice(i >= 0 ? i + 1 : h >= 0 ? h : muc.length, 0, { key: 'bo-vang', nhan: chuBoVang(!coDiem && s.movedFromStart ? tuanLich(s.movedFromStart, homNay) : null), onChon: boVang });
  }
  return muc;
}

/** Chỗ neo hộp nhỏ của một ô điểm: ô nhập nếu có (đóng hộp là con trỏ về ô), không thì cả ô. */
export const neoCuaO = (o: Element | null | undefined): HTMLElement | null => o?.querySelector<HTMLElement>('input') ?? (o as HTMLElement | null | undefined) ?? null;

/**
 * MENU ⋯ CỦA MỘT Ô LỚP THƯỜNG + hộp thao tác + Lịch sử — dùng chung cho lưới (`DongThuong`) và màn điện thoại (`MotKyNang`, NHAP-DIEM-b: 375 có ⋯).
 */
export function useMenuOThuong(row: Row, sheet: ThuongSheet, onReload: () => void, dau: (k: string, bat: boolean) => unknown) {
  const homNay = sheet.today;
  /* 6C-NHO (bảng kê lỗi 4): lưới nằm trong panel (Nhập điểm, Quá hạn chấm, panel việc) → hộp ⋯ / Lịch sử mở đè, không đóng panel cha. */
  const trongKhung = useTrongKhung();
  const ct = sheet.programme.code;
  const [hop, setHop] = useState<{ t: ThaoTac; k: string } | null>(null);
  const neo = useRef<HTMLElement | null>(null);
  const [lichSu, setLichSu] = useState<string | null>(null);
  const toast = useToast();
  /* NHAP-DIEM-b: Huỷ điểm / Khôi phục một bấm (Hoàn tác 10 s) — cùng hàm với hồ sơ Mock. */
  const huyDiem = (k: string, huy: boolean) => void guiHuyDiem(toast, { attemptId: row.attemptId, skill: k, mon: tenMonNgan(ct, k), tenHv: row.studentName, huy, onDone: onReload });
  /*
   * MENU ⋯ TỪNG Ô (K4-32): thao tác theo `thaoTacKyNang` (laFt = false → không bao giờ có "Bỏ kỹ năng khỏi đợt") + mục cuối
   * "Lịch sử" (không phải thao tác, ngoài ≤ 3 — Q5). Nhập/Sửa điểm làm ngay trong ô nên không lặp trong menu. Nút ⋯ đứng SAU ô nhập
   * trong DOM: Tab đi qua ô nhập trước, Enter/mũi tên của ô giữ nguyên.
   */
  /** `nx`: mục "Nhận xét" đầu menu (chủ SP 20/11 — ô lưới không còn nút chữ "Nhận xét"; đã có nhận xét → ⋯ luôn hiện, có dấu •). */
  /** `tabIndex` −1 (Đợt 78e): ô nhập được của lưới — Tab đi thẳng ô điểm kế, ⋯ mở bằng Alt + ↓ từ ô nhập. */
  const menuO = (k: string, luon = false, nx?: { chu: string | null; mo: () => void }, tabIndex?: number) => {
    const ds = thaoTacO(row, k, sheet);
    const mucO = mucThaoTacO(ds, lichCua(row, k), (ketQuaCua(row, k)?.score ?? null) !== null, homNay,
      (x) => (x === 'huy-diem' || x === 'khoi-phuc-diem' ? huyDiem(k, x === 'huy-diem') : setHop({ t: x, k })), () => void dau(k, false));
    /* OV-11i (P3-3): chỉ ẩn chờ rê chuột khi thiết bị rê được — máy tính bảng cảm ứng ≥ 640 px vẫn thấy ⋯.
       U0 (chủ SP 30/10): ⋯ nằm TRONG dòng đầu của ô (cùng hàng tuần / số / "Nhận xét", căn baseline) — không đè, không lệch dọc;
       ẩn bằng `invisible` nên vẫn giữ chỗ (rê vào ô không làm chữ nhảy). */
    return (
      <span onClickCapture={(e) => { neo.current = neoCuaO(e.currentTarget.closest('[data-kn]')); }}
        className={`o-ba inline-flex shrink-0 ${luon ? '' : 'sm:[@media(hover:hover)]:invisible sm:[@media(hover:hover)]:group-hover:visible sm:[@media(hover:hover)]:group-focus-within:visible'}`}>
        {/* Chủ SP 20/11: luôn là nút ⋯ nhỏ (28 px) — kể cả ô chỉ còn "Lịch sử" (không nút chữ) → mọi ô cùng chỗ, cột hẹp. */}
        <MenuDong tabIndex={tabIndex} nhan={`${t('Thao tác · {tenMon} · {studentName}', { tenMon: tenMon(ct, k), studentName: row.studentName })}${nx?.chu ? ` · ${t('Nhận xét')}: ${nx.chu}` : ''}`}
          mat={nx?.chu ? <span className="inline-flex items-center">⋯<span aria-hidden className="-mr-0.5 text-[color:var(--accent-strong)]">•</span></span> : '⋯'} muc={[
          ...(nx ? [{ key: 'nhan-xet', nhan: t('Nhận xét'), onChon: nx.mo }] : []),
          ...mucO,
          { key: 'lich-su', nhan: t('Lịch sử'), onChon: () => setLichSu(k), keTruoc: mucO.length > 0 || !!nx },
        ]} />
      </span>
    );
  };
  /** Đợt 81a: hộp mở từ ⋯ ghi tên HV, lớp, tuần như hộp Nhận xét. */
  const lopTuan = (k: string) => { const w = lichCua(row, k)?.weekStart; return [sheet.class.code, w ? tuanLich(w, homNay) : null].filter(Boolean).join(' · '); };
  const hopO = hop && (() => {
    const s = lichCua(row, hop.k);
    return (
      <HopThaoTacMt key={`${hop.t}:${hop.k}`} thaoTac={hop.t} attemptId={row.attemptId} skill={hop.k} ct={ct} laThuong
        quanLy={sheet.canPlan} gvcn={!!sheet.laGvcn} trongHop={trongKhung} neo={neo.current}
        row={{ periodId: null, weekStart: s?.weekStart ?? null, deadline: s?.deadline ?? null, vangRa: s?.vangRa, diemLucMo: diemThuongLucMo(ketQuaCua(row, hop.k)) }}
        hocVien={row.studentName} lop={lopTuan(hop.k)} onClose={() => setHop(null)} onDone={onReload} />
    );
  })();
  const lichSuO = lichSu ? <NganLichSuBai attemptId={row.attemptId} skill={lichSu} ct={ct} tenHv={row.studentName} lop={lopTuan(lichSu)} trongHop={trongKhung} onClose={() => setLichSu(null)} /> : null;
  return { menuO, hopO, lichSuO };
}

function DongThuong({ row, rowIndex, sheet, laCp, cc, active, tongCot, coO, onReload, tuanDangXem, register, onMove, gon = false, panel = false, vuaLuu, datVuaLuu }: {
  row: Row; rowIndex: number; sheet: ThuongSheet; laCp?: boolean; cc: Record<string, DinhNghiaCot>; active: boolean; tuanDangXem: string | null; gon?: boolean;
  /** PANEL-GON: lưới trong panel việc — dưới tên không có dòng phụ. */
  panel?: boolean;
  tongCot: (k: string) => number | null;
  /** Lưới có ô người xem nhập được: ô chỉ đọc và ⋯ của nó ra khỏi đường Tab (Đợt 81a). */
  coO: boolean;
  onReload: () => void;
  vuaLuu: VuaLuu | null; datVuaLuu: (x: VuaLuu | null) => void;
  register: (col: number, el: HTMLInputElement | null) => void;
  onMove: (row: number, col: number, dr: number, boChiDoc?: boolean) => void;
}) {
  const lichTest = useContext(LuotChinhContext) !== null;   /* LICH-TEST-GON: một lưới = một bài của lớp, ghi ở hàng lớp — không lặp "{bài} ›" ở mọi em */
  const { luu, luuHuy, dau, nhanXet, status, lastError, retry, o, loi, luuLai, soLoi, loiNhap, coGuiLai, hoiO } = useLuuThuong(row.attemptId, onReload, sheet.programme.code, row.studentName, true, datVuaLuu);
  const homNay = sheet.today;
  const ct = sheet.programme.code;
  const { menuO, hopO, lichSuO } = useMenuOThuong(row, sheet, onReload, dau);
  /* Chủ SP 20/11: Nhận xét mở từ ⋯ — hộp neo vào ô của môn đó. */
  const hang = useRef<HTMLTableRowElement>(null);
  const [nxMo, setNxMo] = useState<string | null>(null);
  const tabDoc = coO ? -1 : 0, tabNut = coO ? -1 : undefined;
  /*
   * Đợt 81a: bấm Vắng hay Hoàn tác thì ô bị tắt rồi đổi thành chữ (hay ngược lại), con trỏ rơi mất. Nhớ môn đang làm, mỗi lần vẽ lại mà con trỏ còn rơi thì đặt về
   * ô đó. Người dùng bấm hay gõ tiếp, hoặc con trỏ đã ở chỗ khác: thôi nhớ.
   */
  const troVe = useRef<string | null>(null);
  const giuTro = (k: string) => {
    troVe.current = k;
    const thoi = () => { troVe.current = null; document.removeEventListener('keydown', thoi, true); document.removeEventListener('pointerdown', thoi, true); };
    document.addEventListener('keydown', thoi, true); document.addEventListener('pointerdown', thoi, true);
  };
  const traTro = () => {
    if (!troVe.current) return;
    const o = hang.current?.querySelector<HTMLElement>(`td[data-kn="${troVe.current}"]`), a = document.activeElement;
    if (a && a !== document.body && a.isConnected) { if (!o?.contains(a)) troVe.current = null; return; }
    const ve = o && [...o.querySelectorAll<HTMLElement>('input, button.o-chu')].find((x) => !x.hasAttribute('disabled'));
    if (!ve) return;
    ve.setAttribute('data-tra', ''); ve.focus(); ve.removeAttribute('data-tra');
  };
  useEffect(traTro);

  return (
    <>
    <tr ref={hang} className={`do-hang group/hang ${row.studentStatus !== 'active' ? 'row-muted' : ''} ${active ? 'dang-mo' : ''}`}
      data-hv={row.studentId}>
      {/* Tên (N33 ④: bỏ nhãn "Đủ điểm"); MỘT dòng phụ: "{bài} ›" · dòng thi · trạng thái lưu của dòng (BANG-1). */}
      <OBang c={cc.hv}>
        {/* TEN-HV-LINK (chủ SP 07/11, thay HSL-LT): tên em = hồ sơ HV; hồ sơ lượt lớp thường mở qua "{bài} ›".
            N55 (chủ SP 19/11): tên KHÔNG cắt "…", dòng tên chỉ có tên — "{bài} ›" LUÔN ở dòng phụ dưới tên (đồng bộ mọi hàng; lưới FT cùng kiểu). */}
        {/* GV-CU-BO-TRO [XM-2]: người dạy bổ trợ chỉ xem lớp — em khác (`xemHoSo: false`) chữ thường, không link tới 403. */}
        {(row as { xemHoSo?: boolean }).xemHoSo === false ? <span className="ten-hv font-semibold" style={{ color: 'var(--text)' }}>{row.studentName}</span>
          : <Link className="ten-hv ten-ho-so max-sm:inline-flex max-sm:min-h-[40px] max-sm:items-end" tabIndex={tabNut} to={duongHoSoHocVien(row.studentId)}>{row.studentName}</Link>}
        {panel ? <>{' '}<DauLuu status={status === 'saved' ? 'idle' : status /* "✓ Hoàn tác" ở ô là đủ; thêm ✓ cạnh tên hai dòng làm hàng cao lên */} error={lastError} onRetry={coGuiLai ? retry : undefined} soLoi={soLoi} />{row.nhanHv && <span className="block text-xs font-normal text-faint">{row.nhanHv}</span>}</> : (
        <div className="bang-phu !flex flex-wrap items-center gap-x-1.5" data-phu-odiem="">
          <NgaySinh dob={row.dob} />
          {(!lichTest || row.nhanHv) && <Link className="link shrink-0 whitespace-nowrap text-[13px] font-normal max-sm:inline-flex max-sm:min-h-[40px] max-sm:items-start max-sm:pt-0.5" tabIndex={tabNut} to={duongDotTest({ id: row.attemptId, kind: row.kind.split(':')[0], classId: sheet.class.id })}
            state={{ ds: { loai: 'luot', ids: sheet.rows.filter((x) => x.kind === row.kind).map((x) => x.attemptId), nhan: sheet.class.code } }}>{row.nhanHv ?? row.kindLabel} ›</Link>}
          {row.lopNay && <span className="whitespace-nowrap">{t('nay ở {lop}', { lop: row.lopNay })}</span>}   {/* N475 */}
          <DongThi muc={row.skillSchedule.filter((s) => s.progress !== 'cancelled' && s.progress !== 'skipped')
            .map((s) => ({ nhan: tenMonNgan(sheet.programme.code, s.skill), weekStart: s.weekStart }))} />
          {/* Đợt 81a: ô còn "✓ Hoàn tác" thì cạnh tên chưa hiện ✓ — một dấu cho một HV. */}
          <DauLuu status={status === 'saved' && vuaLuu?.o.startsWith(`${row.attemptId}:`) ? 'idle' : status} error={lastError} onRetry={coGuiLai ? retry : undefined} soLoi={soLoi} />
        </div>
        )}
        {/* G1-11: Kết quả ngay dưới tên — thấy khi đang chấm, không cuộn ngang. Checkpoint: % tổng cùng dòng. */}
        {gon && (
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <KetQua row={row} sheet={sheet} tuan={tuanDangXem ?? undefined} luoi />
            {laCp && row.result.tyLeTong != null && <span className={`text-xs tabular-nums ${lopMuc(mucCua(row, row.result.tyLeTong)) || 'text-slate-400'}`}>{t('{pt} tổng', { pt: chuPhanTram(row.result.tyLeTong * 100) })}</span>}
            {hopO}
            {lichSuO}
          </div>
        )}
      </OBang>
      {sheet.programme.skills.map((k, ci) => {
        const { s, canEdit, trong, dung, chuDung, quaHan, cell } = oThuong(row, k, homNay, tuanDangXem);
        /*
         * MÔN VẮNG / ĐÃ HUỶ PHẦN THI mà chưa có điểm: không phải một ô trống chờ nhập (không vào việc) — NHAP-DIEM-b: người nhập được ô vẫn có ô
         * nhập (gõ điểm = em đã làm bài), trạng thái ghi dưới ô; người chỉ xem thấy chữ trạng thái.
         */
        if (thiTuanKhac({ s, cell }, tuanDangXem)) {
          return (
            <OBang key={k} c={cc[k]} className="group relative text-slate-500" data-kn={k} tabIndex={tabDoc}
              title={t('{tenMon}: làm bài tuần {tuanLich}', { tenMon: tenMon(sheet.programme.code, k), tuanLich: tuanLich(s!.weekStart!, homNay) })}>
              <span className="o-khung whitespace-nowrap">{tuanLich(s!.weekStart!, homNay)}{menuO(k, false, undefined, tabNut)}</span>
            </OBang>
          );
        }
        /* SUA-2211-B (chủ SP 22/11 ý 11): môn ĐÃ HUỶ chưa có điểm — "Đã huỷ" giữa ô, cùng hàng (lý do ở title); Đợt 78e: chữ trơn như "Vắng". Người nhập được: bấm / Tab vào chữ = ô nhập (`OHuyGo`). */
        const huy = dung && s!.progress === 'cancelled';
        const lyHuy = huy ? lyHuyCua(s!) : null;
        const chuHuy = [t('Đã huỷ'), lyHuy].filter(Boolean).join(' · ');
        if (huy && !canEdit) {
          return (
            <OBang key={k} c={cc[k]} className="group relative" data-kn={k} tabIndex={0}>
              <span className="o-khung">
                {s!.huyQuaHan ? <OChuaCham /> : <span className="o-chu" title={chuHuy}>{t('Đã huỷ')}</span>}
                {menuO(k, false, undefined, tabNut)}
              </span>
            </OBang>
          );
        }
        if (dung && !canEdit) {
          return (
            <OBang key={k} c={cc[k]} className="group relative" data-kn={k} tabIndex={0}>
              <span className="o-khung">
                <span className="o-chu" title={`${tenMon(sheet.programme.code, k)}: ${chuDung}`}>{s!.progress === 'absent' ? t('Vắng') : chuDung}</span>
                {menuO(k, false, undefined, tabNut)}
              </span>
            </OBang>
          );
        }
        const nutNx = (s?.nhanXetDuoc ?? canEdit) && s ? (
          <NutNhanXet tenMon={tenMon(sheet.programme.code, k)} giaTri={s.nhanXet ?? null} dau={gon}
            phu={[row.studentName, sheet.class.code, s.weekStart ? tuanLich(s.weekStart, homNay) : null].filter(Boolean).join(' · ')}
            nguon={{ bang: 'assessment_scores', id: row.attemptId, cot: 'comment', kyNang: k }} onLuu={(v, mo) => nhanXet(k, v, mo)} />
        ) : null;
        const vua = vuaLuu?.o === `${row.attemptId}:${k}` && vuaLuu.diem === cell.diem ? vuaLuu : null;
        const daLuu = vua && { ...vua, lui: vua.lui && (() => { giuTro(k); vua.lui!(); }) };
        /* Đợt 78e: dưới ô không còn chữ — quá hạn chấm, tuần thi khác tuần đang xem, "Đã vắng" đều ở rê chuột (cả của ô nhập). */
        const mon = tenMon(ct, k);
        const ghiChu = [
          quaHan && t('{tenMon}: hạn chấm {ngay} đã qua', { tenMon: mon, ngay: ngay(s!.deadline, homNay) }),
          tuanDangXem && s?.weekStart && s.weekStart !== tuanDangXem && cell.diem !== null && !cell.dau && t('{tenMon}: làm bài tuần {tuanLich}', { tenMon: mon, tuanLich: tuanLich(s.weekStart, homNay) }),
          dung && !huy && chuDung,
          cell.oTuanCu && chuDaCoO(cell),
        ].filter(Boolean).join(' · ');
        /* Tuần đang mang dấu vắng (hay môn đóng vì vắng): chữ "Vắng" thay ô "-", bấm vào gõ được như cũ. */
        const vang = canEdit && !huy && (cell.dau || dung) && !(cell.oTuanCu && !cell.goDau);
        const chuVang = cell.khongDuThi ? t('Đã huỷ') : t('Vắng');
        const oDiem = (
          <ODiemThuong
            vuaLuu={daLuu} ghiChu={ghiChu} tro={{ giu: () => giuTro(k), tra: traTro }}
            /* PR-BV (L2): đang xem đúng tuần có dấu "-" mà tuần mới đã có điểm — ô hiện "-" để gỡ được. */
            cell={cell}
            tongCot={tongCot(k)}
            /* C9: ô tổng trống hiện sẵn tổng chung của cột (chưa là bản nháp) — gõ số câu đúng là lưu kèm tổng đó. */
            tongLaySan={tongCot(k) !== null}
            canEdit={canEdit}
            chiChuKetQua={laKhongChiaMon(sheet.programme.code, sheet.programme.skills)}
            tenMon={tenMon(sheet.programme.code, k)}
            tenHv={row.studentName}
            onSave={(p, o) => (huy && !s!.huyQuaHan ? luuHuy : luu)(k, p, o)}
            onDau={(bat, ht, mo) => dau(k, bat, ht, mo)}
            onLoiNhap={(c) => loiNhap(k, c)}
            inputRef={(el) => register(ci, el)}
            onKeyDown={(e) => {
              if (e.altKey && e.key === 'ArrowDown') { e.preventDefault(); e.currentTarget.closest('td')?.querySelector<HTMLElement>('.o-ba button')?.click(); return; }
              if (e.key === 'Enter' || e.key === 'ArrowDown') { e.preventDefault(); onMove(rowIndex, ci, 1, e.key === 'Enter'); }
              if (e.key === 'ArrowUp') { e.preventDefault(); onMove(rowIndex, ci, -1); }
            }}
          />
        );
        const oNhap = huy ? <OHuyGo ly={lyHuy} chuaCham={s!.huyQuaHan} chu={t('Đã huỷ')} goi={`${chuHuy} — ${t('bấm để nhập điểm')}`}>{oDiem}</OHuyGo>
          : vang ? <OHuyGo ly={null} chu={chuVang} goi={cell.oTuanCu ? [chuVang, ghiChu].join(' · ') : `${[chuVang, cell.vang, ghiChu].filter(Boolean).join(' · ')} — ${t('bấm để nhập điểm')}`} sau={daLuu && <DauDaLuu vuaLuu={daLuu} />}>{oDiem}</OHuyGo> : oDiem;
        return (
          <OBang key={k} c={cc[k]} className={`group relative ${o[k] === 'loi' ? VIEN_LOI : ''}`} data-kn={k} tabIndex={canEdit ? undefined : tabDoc}
            title={ghiChu || undefined}
            data-trong={trong ? '1' : undefined} data-luu={o[k]}>
            <DauO tt={o[k] === 'da-luu' ? undefined : o[k]} loi={loi[k]} onLuuLai={() => luuLai(k)} />
            {gon ? (
              /* G1-11 (mockup L1–L3): ô HAI TẦNG — đúng / tổng trên; "Nhận xét" + ⋯ dưới. Tầng dưới luôn hiện ở hàng đang làm, ô có nhận xét / lỗi;
                 hàng khác hiện khi rê / Tab vào HÀNG (như ⋯ cũ) — thiết bị không rê luôn hiện. */
              <div className="flex flex-col items-center gap-1">
                <div className="o-khung">{oNhap}</div>
                <div className={`flex min-h-6 items-center justify-center gap-0.5 ${!active && !s?.nhanXet && o[k] !== 'loi'
                  ? '[@media(hover:hover)]:hidden [@media(hover:hover)]:group-hover/hang:flex [@media(hover:hover)]:group-focus-within/hang:flex' : ''}`}>
                  {nutNx}{menuO(k, true, undefined, canEdit ? -1 : tabNut)}
                </div>
              </div>
            ) : (
              /* Chủ SP 20/11 (gọn chỗ): đúng / tổng + ⋯ nhỏ cạnh — Nhận xét, Vắng, Huỷ điểm (Hoàn tác), Lịch sử trong ⋯. ⋯ ẩn tới khi rê / focus vào ô
                 (điện thoại luôn hiện); ô đã có nhận xét: ⋯ luôn hiện, có dấu •. */
              <div className="o-khung">
                {oNhap}{menuO(k, !!s?.nhanXet, nutNx ? { chu: s?.nhanXet ?? null, mo: () => setNxMo(k) } : undefined, canEdit ? -1 : tabNut)}
              </div>
            )}
          </OBang>
        );
      })}
      {!gon && laCp && (
        <OBang c={cc.pt} className={`font-bold ${lopMuc(mucCua(row, row.result.tyLeTong)) || 'text-slate-500'}`}>
          {chuPhanTram(row.result.tyLeTong == null ? null : row.result.tyLeTong * 100)}
        </OBang>
      )}
      {gon && <td aria-hidden />}
      {!gon && (
        <OBang c={cc.kq}>
          <KetQua row={row} sheet={sheet} tuan={tuanDangXem ?? undefined} luoi />
          {hopO}
          {lichSuO}
          {nxMo && (() => {
            const s = lichCua(row, nxMo);
            const neo = hang.current?.querySelector<HTMLElement>(`td[data-kn="${nxMo}"]`);
            return s && neo ? (
              <HopNhanXetThuong anchor={neo} tenMon={tenMon(ct, nxMo)} giaTri={s.nhanXet ?? null}
                phu={[row.studentName, sheet.class.code, s.weekStart ? tuanLich(s.weekStart, homNay) : null].filter(Boolean).join(' · ')}
                nguon={{ bang: 'assessment_scores', id: row.attemptId, cot: 'comment', kyNang: nxMo }} onLuu={(v, mo) => nhanXet(nxMo, v, mo)} onDong={() => setNxMo(null)} />
            ) : null;
          })()}
        </OBang>
      )}
    </tr>
    {hoiO && <HangHoiO hoi={hoiO} soCot={Object.keys(cc).length} />}
    </>
  );
}

/**
 * KẾT QUẢ CỦA MỘT DÒNG, từ `ketQuaThuong` (Q9, N601 — "2/4 môn đạt" trên đủ số môn phải thi, thiếu điểm KHÁC chưa đạt).
 *
 * `luoi` (Đợt 78e, N597): ô cuối của lưới, trang Test và panel việc như nhau — MỘT viên: "2/3 môn đạt", Final và Pre FOU là % tổng, chưa chấm "–". Chưa đủ môn
 * thì vẫn đếm trên đủ số môn phải thi, trừ môn đã huỷ (N599), chữ mờ; đủ môn thì xanh khi đạt hết, đỏ khi không môn nào đạt và có môn dưới "Học lại dưới", còn lại màu thường. Mọi ý khác (Case, dời tuần, đã huỷ,
 * môn còn thiếu, gợi ý cuối khoá, điểm từng môn) ở rê chuột. Trong panel < 640 chỉ dấu ✓ / ✗ (`.kq-ngan`, index.css).
 *
 * Trang lượt: dòng chính và TỐI ĐA MỘT dòng phụ (G-3) — môn đang mang "-" mà chưa có điểm ("L dời sang W4 SEP", Ruling 5), nếu không thì môn còn thiếu.
 */
/** `anTyLe` (AUDIT-1611 A2-09, trang lượt): % tổng đã là số to ngay cạnh → không lặp chip "52%", giữ dòng gợi ý ("→ QL cân nhắc"). */
export function KetQua({ row, sheet, tuan = mondayOfDate(sheet.today), anTyLe = false, luoi = false }: { row: Row; sheet: ThuongSheet; anTyLe?: boolean;
  /** Đợt 26: tuần đang xem (mặc định tuần này) — môn vắng dời đến ĐÚNG tuần này thì đang chờ điểm, không còn là "dời sang". */ tuan?: string;
  luoi?: boolean }) {
  const r = row.result;
  const ngan = (k: string) => tenMonNgan(sheet.programme.code, k);
  const du = (k: string) => tenMon(sheet.programme.code, k);
  const dat = r.skills.filter((s) => s.outcome === 'pass').length;
  const thieu = r.skills.filter((s) => s.outcome === 'missing').map((s) => ngan(s.skill));
  /* MH7: Pre FOU không chia môn — kết quả là % tổng, tông đạt/chưa đạt (không SOS). */
  const khongChiaMon = laKhongChiaMon(sheet.programme.code, sheet.programme.skills);
  const kqDat = ketQuaThuong({ dat, daCham: r.scored, tong: r.required, thieu, tyLe: r.tyLeTong ?? null, khongChiaMon });
  /* Đợt 50a: không xét đạt → "40/50 · 80%", chưa đủ môn "1/2 môn có điểm"; chữ trung tính, không ✓ ✗. */
  const khongXet = r.passThreshold === 0;
  const cong = (o: 'score' | 'total') => (r.complete ? r.skills.reduce((n, s) => n + (s.score === null ? 0 : s[o] ?? 0), 0) : null);
  const kq = khongXet ? { ...kqDat, chinh: nhanKetQuaThuong({ kind: 'progress', ct: sheet.programme.code, scored: r.scored, required: r.required, failedSkills: [], tyLeTong: anTyLe ? null : r.tyLeTong ?? null, khongChiaMon, nguong: 0, diem: cong('score'), tong: cong('total') }).chinh } : kqDat;
  const truot = (r.failedCount ?? 0) > 0;

  /* Dòng phụ — một dòng, ≤ ~60 ký tự. */
  const doi = new Map<string, string[]>();
  /* OV-11a · N342: môn "-" ở MT cũ không "dời" — dòng phụ ghi "đã huỷ". */
  const kdt = row.skillSchedule.filter((s) => s.khongDuThi).map((s) => s.skill);
  /* LG-9: môn đã huỷ (Huỷ môn) không "dời" — dòng phụ ghi "đã huỷ". */
  const dsHuy = row.skillSchedule.filter((s) => s.sitStatus === 'cancelled' && !s.huyQuaHan), daHuy = dsHuy.map((s) => s.skill);
  for (const s of row.skillSchedule) {
    if (!s.noShow || s.khongDuThi || s.sitStatus === 'cancelled' || ketQuaCua(row, s.skill)?.outcome !== 'missing' || !s.weekStart || s.weekStart === tuan) continue;
    const t = tuanLich(s.weekStart, sheet.today);
    doi.set(t, [...(doi.get(t) ?? []), s.skill]);
  }
  const doiDau = [...doi.entries()][0];
  const phu: { chu: string; tone: string; title: string; xuong?: boolean } | null = doiDau
    ? {
      chu: t('{x} dời sang {x2}', { x: doiDau[1].map(ngan).join(', '), x2: doiDau[0] }), tone: 'text-slate-400',
      title: t('{x}: HV không làm bài, môn đã dời sang {x2}.', { x: doiDau[1].map(du).join(', '), x2: doiDau[0] }),
    }
    : kdt.length || daHuy.length ? {   // N342: hai loại huỷ cùng một chữ → một dòng đủ môn, lý do ở rê chuột
      chu: t('{x} đã huỷ', { x: [...kdt, ...daHuy].map(ngan).join(', ') }), tone: 'text-slate-400',
      title: [kdt.length ? t('{x}: đã huỷ, không thi.', { x: kdt.map(du).join(', ') }) : '', ...dsHuy.map((s) => `${du(s.skill)}: ${[t('đã huỷ'), lyHuyCua(s)].filter(Boolean).join(', ')}.`)].filter(Boolean).join(' '),
    }
    : row.goiY
      ? { chu: dich(row.goiY.nhanNgan), tone: 'text-slate-500', title: `${nhanGoiY(row.goiY)}${kq.phu ? ` — ${kq.phu}` : ''}` }
    : kq.phu && !row.chip
      ? {
        chu: `${kq.phu}${row.overdue ? t(' · quá hạn') : ''}`, tone: row.overdue ? 'text-rose-300' : 'text-slate-500', xuong: row.overdue,
        title: `${kq.phu}${row.overdue ? t(' — có môn đã quá hạn chấm') : ''}`,
      }
      : null;

  const chiTiet = r.skills.map((s) => `${ngan(s.skill)} ${s.score === null ? O_TRONG : `${s.score}/${s.total ?? '?'}`}`).join(' · ');
  const laTyLe = row.kind === 'final' && r.tyLeTong != null && !khongChiaMon;
  const mucTong = mucCua(row, r.tyLeTong);

  if (luoi) {
    const huyHet = r.required === 0 && !!r.daHuy?.length;
    const phanTram = (row.kind === 'final' || khongChiaMon) && !khongXet;
    const tieuDe = [row.chip ? dich(row.chip.chu) : kq.chinh, phu?.title, chiTiet, ...row.cases.map((c) => `Case ${du(c.skill)} · ${dich(caseStatusLabel(c.status))}`)].filter(Boolean).join(' · ');
    if (!row.chip && (r.scored === 0 || (phanTram && r.tyLeTong == null))) return <span className="kq-mot-dong o-chu" title={tieuDe}>{huyHet ? t('Đã huỷ') : O_TRONG}</span>;
    const keoLai = r.skills.some((s) => s.score !== null && mucCua(row, s.ratio) === 'late');
    const muc = row.chip ? (row.chip.dat ? 'ok' : 'danger') : khongXet ? 'muted' : !r.complete ? 'cho'
      : phanTram ? (mucTong === 'ok' ? 'ok' : mucTong === 'late' ? 'danger' : 'muted') : dat === r.required ? 'ok' : dat === 0 && keoLai ? 'danger' : 'muted';
    const nhan = khongXet ? null : nhanKetQuaLuoi({ daCham: r.scored, du: r.complete || !!row.chip, dat: row.chip ? row.chip.dat : !truot });
    return (
      <span className="kq-mot-dong inline-flex items-center" title={tieuDe}>
        <span aria-hidden className="kq-ngan font-semibold">{nhan === 'dat' ? '✓' : nhan === 'truot' ? '✗' : ''}</span>
        <span className={`kq-day kq-vien ${CHIP_TRON}`} data-muc={muc}>{row.chip ? dich(row.chip.chu) : phanTram ? chuPhanTram(r.tyLeTong! * 100) : kq.chinh}</span>
      </span>
    );
  }

  /* OV-15a: màu SOS chỉ ở chip SOS (viền) — kết quả lớp thường: Đạt xanh lá · có môn trượt đỏ (chưa đạt) · chưa đủ điểm xám. */
  const tone = khongXet ? 'muted' : khongChiaMon ? (truot ? 'warn' : r.complete ? 'ok' : 'muted')
    : truot ? 'danger' : r.complete ? 'ok' : 'muted';
  /* Pre FOU (không chia môn): kết quả chính cũng là % tổng. */
  const chinh = anTyLe && r.tyLeTong != null && (laTyLe || khongChiaMon) && !row.chip ? null : row.chip
    /* OV-6b2: Checkpoint đủ điểm — chip "Đạt" / "SOS · L+S" (chưa đạt chỉ chip, không Case). Chữ nói kết quả, màu chỉ đi kèm. */
    ? <Level tone={row.chip.dat ? 'ok' : 'danger'} title={chiTiet}>{dich(row.chip.chu)}</Level>
    : r.scored === 0
    ? <span className="px-2 text-xs text-slate-500">{r.required === 0 && r.daHuy?.length ? t('Đã huỷ') : kq.chinh}</span>   /* chữ thường trong cột chip lùi 8 px như chữ trong chip (index.css `th[data-kieu="chip"]`) */
    : (
      <Level tone={(laTyLe || khongChiaMon) && mucTong ? (mucTong === 'soon' ? 'muted' : mucTong) : tone} title={chiTiet}>
        {/* PR-LT2b: Cuối khoá đủ điểm → tầng 1 là % tổng (hướng gợi ý ở dòng phụ); Giữa khoá giữ `n/4 môn đạt`. */}
        {laTyLe ? chuPhanTram(r.tyLeTong! * 100) : kq.chinh}
      </Level>
    );

  return (
    <div className="flex flex-col items-start gap-0.5 min-w-0">
      {chinh}
      {/* OV-11e (CA3-11): dòng phụ xuống dòng, không cắt. */}
      {/* BADGE-QUA-HAN XM-5 (PTA 15/11): dòng phụ quá hạn giữ chữ đỏ (ô nhỏ, không badge) nhưng xuống dòng, không cắt "…". */}
      {/* LECH-BANG: dòng phụ lùi 8 px (`px-2`) như chữ trong chip — thẳng chữ tiêu đề "Kết quả" (`th[data-kieu="chip"]` đệm 20). */}
      {phu && <span className={`block max-w-full px-2 ${phu.xuong ? 'whitespace-normal break-words' : 'truncate'} text-xs leading-4 ${phu.tone}`} data-phu-odiem="" title={phu.title}>{dich(phu.chu)}</span>}
    </div>
  );
}
