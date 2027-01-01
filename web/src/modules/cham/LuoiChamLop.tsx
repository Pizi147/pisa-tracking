import { useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { OTrongPanel } from '../../ui/LuoiTrongPanel.tsx';
import { BaoLuuContext } from '../../ui/SaveState.tsx';
import { Card } from '../../ui/ui.tsx';
import { ChuConCho, LuoiFT, type FtSheet, type HangMo, type SExTuan } from './LuoiFT.tsx';
import { LuoiThuong, type ThuongSheet } from './LuoiThuong.tsx';
import { MotKyNang } from './MotKyNang.tsx';
import type { OnHet } from './phienCham.ts';
import { HangLuoiCtx } from '../fasttrack/ScoreEntry.tsx';
import { conThieuFt, dongCuaBai, type TomTatLuot } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';

/** Dòng nhỏ "Còn chờ: GV (môn) · …" ở đầu lưới FT / một kỹ năng (lớp thường: nằm trong dòng công cụ của `LuoiThuong`). Rỗng thì không vẽ. */
const DongConCho = ({ ds }: { ds: string }) => (ds ? <p className="thanh-gv m-0 px-4 pt-2.5 text-[13px] leading-snug text-dim"><ChuConCho ds={ds} /></p> : null);

/** Trả lời của `GET /classes/:classId/cham` (`chamSheet` ở server/src/cham/canCham.ts). */
export type Cham = {
  classId: number; classCode: string; branchName: string; canPlanWeek: boolean; today: string;
  mode: 'ielts_band' | 'ratio';
  ft: FtSheet | null;
  thuong: ThuongSheet | null;
};

/** Đường API của lưới một lớp: FT theo tuần (`periodId`), lớp thường cả lớp (lọc bài ở web). */
export function duongCham(classId: number, o: { periodId?: number | null; kind?: string | null; tvv?: number | null } = {}): string {
  const q = new URLSearchParams();
  if (o.periodId) q.set('periodId', String(o.periodId));
  if (o.kind) q.set('kind', o.kind);
  if (o.tvv) q.set('tvv', String(o.tvv));   // LOC-TVV: lưới Lịch Test chỉ em của TVV đang lọc (máy chủ lọc)
  const s = q.toString();
  return `/classes/${classId}/cham${s ? `?${s}` : ''}`;
}

/**
 * TOC-PUT #7: thay MỘT hàng (theo `attemptId`) bằng hàng máy chủ trả sau khi lưu ô (`hang` của PUT điểm — cùng hàm dựng lưới). Cờ `lichSu` chỉ bảng theo
 * lượt gắn (`bangTheoLuot`, không đổi khi lưu điểm) — giữ của hàng cũ. Không có hàng đó → trả nguyên `d`.
 */
export function thayHangCham<T extends Cham>(d: T, hang: { attemptId: number }): T {
  const thay = <R extends { attemptId: number }>(rows: R[]): R[] => rows.map((r) => (r.attemptId !== hang.attemptId ? r
    : { ...hang, ...('lichSu' in r ? { lichSu: (r as { lichSu?: boolean }).lichSu } : {}) } as unknown as R));
  return { ...d, ...(d.ft ? { ft: { ...d.ft, rows: thay(d.ft.rows) } } : {}), ...(d.thuong ? { thuong: { ...d.thuong, rows: thay(d.thuong.rows) } } : {}) };
}

/** PR-DL — điểm theo lượt cả lớp: danh sách lượt (`luot` vắng) hoặc bảng một lượt (`mt:2`, `thuong:final`). */
export const duongDiemTheoLuot = (classId: number, luot?: string | null) =>
  `/classes/${classId}/diem-theo-luot${luot ? `/${encodeURIComponent(luot)}` : ''}`;
/** Trả lời của `GET /classes/:classId/diem-theo-luot` (`danhSachLuot` ở server/src/cham/diemTheoLuot.ts). */
export type DanhSachLuot = { classId: number; mode: 'ielts_band' | 'ratio'; luot: TomTatLuot[]; macDinh: string | null };
/** Trả lời của `GET /classes/:classId/diem-theo-luot/:luot` (`bangTheoLuot`): chính `Cham` + lượt + em chưa có lịch lượt đó. */
export type BangTheoLuot = Cham & {
  luot: TomTatLuot; chuaCoLich: { studentId: number; fullName: string; dob?: string | null; studentCode: string }[];
  /** RC11: em còn ô trống của MT cũ ở lượt này (máy chủ, cùng hàm với dòng nhắc ở Lịch Test). */
  emMtCu?: number[];
};

/**
 * MÀN HẸP (Q16): < 768px — cùng ngưỡng `md` của Tailwind, cho cả lớp FT và lớp thường. Theo dõi `change` của
 * `matchMedia` nên xoay ngang điện thoại hay kéo hẹp cửa sổ là đổi chế độ ngay.
 */
const MAN_HEP = '(max-width: 767px)';
export function useManHinhHep() {
  const [hep, setHep] = useState(() => typeof window !== 'undefined' && window.matchMedia(MAN_HEP).matches);
  useEffect(() => {
    const m = window.matchMedia(MAN_HEP);
    const doi = () => setHep(m.matches);
    doi();
    m.addEventListener('change', doi);
    return () => m.removeEventListener('change', doi);
  }, []);
  return hep;
}

/** Lưới lớp thường của MỘT bài (mockup 10b §2) — cột tổng và tuần thi chỉ có nghĩa trong một bài. `checkpoint` trần (việc Nhập điểm) = mọi Checkpoint (`dongCuaBai`). */
export function thuongTheoBai(t: ThuongSheet | null | undefined, kind: string | null): ThuongSheet | null {
  return t ? { ...t, rows: t.rows.filter((r) => dongCuaBai(r.kind, kind)) } : null;
}

/** Cuộn tới một ô điểm (`data-trong`) và đặt con trỏ vào đó. Ô điểm trước nút "Nhận xét" cùng ô (OV-14b: bộ chọn gộp lấy phần tử đứng trước trong trang). */
export function conTroVaoO(o: HTMLElement): void {
  o.scrollIntoView({ block: 'center', inline: 'nearest' });
  const f = o.querySelector<HTMLElement>('input:not([readonly]):not([disabled])') ?? o.querySelector<HTMLElement>('button:not([disabled]), input');
  f?.focus();
  if (f instanceof HTMLInputElement) f.select();
}

/**
 * LƯỚI CHẤM CỦA MỘT LỚP — phần dùng chung của Lịch Test tuần (PR-UX1; UI-LICH-TUAN: là lưới đầy đủ, `/nhap-diem/*` chuyển về đây — lưới mở
 * tại chỗ dưới hàng lớp / dòng Nợ). Chọn lưới theo `mode` máy chủ trả; màn hẹp (< 768px) chuyển sang MỘT KỸ NĂNG MỘT
 * LÚC (`MotKyNang`), nút chữ nhỏ "Xem dạng bảng" mở lại lưới (cuộn ngang TRONG THẺ, G-11).
 *
 * Con trỏ (Q12): `kn` → ô trống đầu tiên của cột đó; `hv` → dòng của em đó; không có cả hai → ô trống đầu tiên mình
 * sửa được. Lịch Test tắt việc này (`datConTro = false`) cho lớp tự mở, để trang không nhảy tới lưới tải sau cùng.
 *
 * Lịch Test thêm: `gon` (bỏ cột Trạng thái/Hạn của FT — hàng lớp đã nói), `tuanDangXem` (ô chưa có điểm thi tuần khác
 * → chữ mờ `W4 SEP`), `chiAttempt` (khối Nợ: chỉ các em còn nợ). Luật chấm không đổi.
 */
export function LuoiChamLop({
  data, kind, kn = null, hv = null, onReload, gon = false, tuanDangXem = null, chiAttempt = null, datConTro = true, thanhTren,
  onSoOChuaLuu, hangMo, anNutTao, chiCot = null, nutCaLop = true, anKetQua = false, sEx, onHet, onMotKyNang, luoiGon = false, conCho = '', lanCuon = 0, thayDuLieu,
}: {
  /**
   * TOC-PUT #7 (chủ SP 30/11): nơi giữ dữ liệu lưới (`setData(…, true)` của `useApi`) — lưu ô xong thay đúng hàng bằng bản máy chủ trả, `onReload(true)`
   * (khỏi tải lại lưới; trước: 2 lần tải lại cả lưới mỗi ô). Không truyền = như cũ.
   */
  thayDuLieu?: (f: <T extends Cham>(d: T) => T) => void;
  data: Cham; kind: string | null; kn?: string | null; hv?: number | null; onReload: () => void;
  gon?: boolean; tuanDangXem?: string | null; chiAttempt?: ReadonlySet<number> | null; datConTro?: boolean;
  /** Chữ nhỏ ở hàng trên lưới, cùng hàng với nút "Xem dạng bảng" (Lịch Test: "Mở lưới đầy đủ ›"). */
  thanhTren?: ReactNode;
  /** Tổng số ô lưu hỏng của cả lưới (mọi dòng) — đầu trang / hàng lớp nói "n ô chưa lưu" cho tới khi hết. */
  onSoOChuaLuu?: (n: number) => void;
  /** PR-DL: hàng mờ cuối bảng FT — em chưa có lịch lượt đang xem. */
  hangMo?: HangMo[];
  /** PR-DL: ẩn nút "Tạo bài kiểm tra theo chương trình" của lưới lớp thường (Điểm theo lớp). */
  anNutTao?: boolean;
  /** OV-15b (mục 1, mockup 2 khung 1a): mở từ việc — chỉ cột kỹ năng của việc + Kết quả; nút "Cả lớp" mở đủ cột. */
  chiCot?: readonly string[] | null;
  /** 6c (#641 XM-2): lưới FT không cột Kết quả (Nhập hộ trong panel GV chấm quá hạn). */
  anKetQua?: boolean;
  /** G1-11: lưới lớp thường trong panel việc (~720 px) — Kết quả dưới tên, ô môn hai tầng (`LuoiThuong` `gon`). */
  luoiGon?: boolean;
  /** Lịch Test: "Còn chờ" — lưới lớp thường gộp vào dòng công cụ; lưới FT / một kỹ năng vẽ dòng riêng ở đầu. */
  conCho?: string;
  /** Nơi gọi có bộ chọn môn riêng (panel Nhập điểm lớp) — không vẽ nút "Cả lớp". */
  nutCaLop?: boolean;
  /** UI-LICH-TUAN: lượt S Ex của tuần (Lịch tuần) — cột S Ex của lưới FT. */
  sEx?: SExTuan;
  /** R1-LUU-TIEP: hết bài của người xem ở lưới FT → nút "Lớp tiếp" / "Việc tiếp" của nơi gọi. */
  onHet?: OnHet;
  /** DON-HINH A1: báo đang ở dạng một kỹ năng (đã có hàng chip riêng) — nơi gọi ẩn hàng chọn môn của mình. */
  onMotKyNang?: (co: boolean) => void;
  /** Hồ sơ lớp: mỗi lần bấm "Nhập điểm" tăng số này → đặt lại con trỏ vào ô trống đầu (khoá cuộn đổi). */
  lanCuon?: number;
}) {
  const hep = useManHinhHep();
  const dataRef = useRef(data);
  dataRef.current = data;
  const thayRef = useRef(thayDuLieu);
  thayRef.current = thayDuLieu;
  const coThay = !!thayDuLieu;
  const hangLuoi = useMemo(() => (coThay ? {
    lop: data.classId,
    thay: (hang: { attemptId: number }) => {
      const d = dataRef.current;
      if (!(d.ft?.rows ?? d.thuong?.rows ?? []).some((r) => r.attemptId === hang.attemptId)) return false;   // hàng không có trong lưới → tải lại như cũ
      thayRef.current?.((x) => thayHangCham(x, hang));
      return true;
    },
  } : null), [coThay, data.classId]);
  /* Mỗi dòng báo số ô lỗi của nó (`useBaoLuu`); cộng lại rồi báo lên trên. */
  const [loiTheoDong, setLoiTheoDong] = useState<Record<string, number>>({});
  const bao = useCallback((khoa: string, n: number) => setLoiTheoDong((x) => {
    if ((x[khoa] ?? 0) === n) return x;
    const moi = { ...x };
    if (n) moi[khoa] = n; else delete moi[khoa];
    return moi;
  }), []);
  const soOChuaLuu = Object.values(loiTheoDong).reduce((a, b) => a + b, 0);
  useEffect(() => { onSoOChuaLuu?.(soOChuaLuu); }, [soOChuaLuu, onSoOChuaLuu]);
  /* PANEL-GON (v24 P3 · P4, chủ SP duyệt 24/11): trong panel việc ở 375 mặc định là LƯỚI (cột tên dính trái, cột điểm cuộn ngang trong lưới);
     "Chấm từng kỹ năng" vẫn mở lại màn mỗi em một ô to. */
  const trongPanel = useContext(OTrongPanel);
  const [xemBang, setXemBang] = useState(trongPanel);
  const [caLop, setCaLop] = useState(false);
  const cotHien = chiCot?.length && !caLop ? chiCot : null;
  const laFt = data.mode === 'ielts_band';
  /* "Cả lớp" (chỉ có khi mở từ việc) mở cả mọi em của lượt, không chỉ em của việc. */
  const locLuot = caLop ? null : chiAttempt;
  const ft = useMemo<FtSheet | null>(
    () => (data.ft && locLuot ? { ...data.ft, rows: data.ft.rows.filter((r) => locLuot.has(r.attemptId)) } : data.ft),
    [data.ft, locLuot],
  );
  /* K5-06: bài còn thiếu của người xem ở các em bị lọc ra (cùng lớp · đợt) — hết bài trong lưới lọc chưa phải "xong phần của bạn".
     Không tính ô lịch sử (`lich_su`): cùng tập với số "của bạn" ở hàng lớp (`conBaiCuaToi`). */
  const conNgoai = useMemo(() => (data.ft && locLuot ? data.ft.rows.filter((r) => !locLuot.has(r.attemptId) && !r.ngungHoc)
    .reduce((n, r) => n + r.cells.filter((c) => data.ft!.editableSkills.includes(c.skill) && conThieuFt(c) && c.progress !== 'lich_su').length, 0) : 0), [data.ft, locLuot]);
  const thuong = useMemo<ThuongSheet | null>(() => {
    const t = thuongTheoBai(data.thuong, kind);
    const loc = t && locLuot ? { ...t, rows: t.rows.filter((r) => locLuot.has(r.attemptId)), rowsTong: t.rows } : t;
    /* Cột của việc: lưới lớp thường vẽ cột theo `programme.skills` — bớt môn ở đó (kết quả vẫn của máy chủ). */
    return loc && cotHien ? { ...loc, programme: { ...loc.programme, skills: loc.programme.skills.filter((k) => cotHien.includes(k)) } } : loc;
  }, [data.thuong, kind, locLuot, cotHien]);

  /* Cuộn tới ô cần chấm MỘT LẦN cho mỗi ngữ cảnh mở lưới. `data-trong` chỉ gắn cho ô còn trống VÀ mình được sửa. */
  const khung = useRef<HTMLDivElement>(null);
  const daCuon = useRef<string | null>(null);
  const khoaCuon = `${data.classId}|${data.ft?.period?.id ?? ''}|${kind}|${kn}|${hv}|${lanCuon}`;
  useEffect(() => {
    if (!datConTro || daCuon.current === khoaCuon) return;
    const id = requestAnimationFrame(() => {
      const root = khung.current;
      if (!root) return;
      /* Không gắn tên thẻ: cùng bộ chọn cho lưới (tr/td) và màn điện thoại (li/div). */
      const hang = hv !== null ? `[data-hv="${hv}"] ` : '';
      const tim = (chon: string) => root.querySelector<HTMLElement>(chon);
      const o = kn
        ? tim(`${hang}[data-kn="${kn}"][data-trong]`)
          ?? (kn === 'writing' ? tim(`${hang}[data-kn^="writing"][data-trong]`) : null)
          ?? (hang ? tim(`[data-kn="${kn}"][data-trong]`) : null)
        : hv !== null ? tim(`[data-hv="${hv}"]`) : tim('[data-trong]');
      if (!o) return;
      /* OV-14b: chỉ đánh dấu khi đã thấy ô — lưới trong panel vẽ ô sau lần chạy đầu, đánh dấu sớm thì không bao giờ đặt con trỏ. */
      daCuon.current = khoaCuon;
      conTroVaoO(o);
    });
    return () => cancelAnimationFrame(id);
  }, [data, thuong, kn, hv, khoaCuon, datConTro]);

  /* UI-LICH-TUAN (mockup 375 khu a): lưới FT ở Lịch tuần (có `sEx`) trên điện thoại = thẻ từng em, không "một kỹ năng một lúc". */
  const theHv = hep && laFt && sEx !== undefined && !xemBang;
  const tungKyNang = hep && !xemBang && !theHv;
  useEffect(() => { onMotKyNang?.(tungKyNang); }, [tungKyNang, onMotKyNang]);
  const conChoRieng = tungKyNang;   /* lưới đủ cột (FT / thường): "Còn chờ" nằm trong dòng công cụ của chính lưới */
  const luoi = (
    <>
      {conChoRieng && <DongConCho ds={conCho} />}
      {tungKyNang && laFt && ft && <MotKyNang mode="ielts_band" data={ft} onReload={onReload} kn={kn} hv={hv} hangMo={hangMo} tuanDangXem={tuanDangXem} onHet={onHet} conNgoai={conNgoai} />}
      {tungKyNang && !laFt && thuong && <MotKyNang mode="ratio" data={thuong} onReload={onReload} kn={kn} hv={hv} anNutTao={anNutTao} tuanDangXem={tuanDangXem} />}
      {!tungKyNang && laFt && ft && <LuoiFT data={ft} onReload={onReload} kn={kn} hv={hv} gon={gon} tuanDangXem={tuanDangXem} hangMo={hangMo} chiCot={cotHien} anKetQua={anKetQua} sEx={sEx} the={theHv} onHet={onHet} conCho={conCho} conNgoai={conNgoai} />}
      {!tungKyNang && !laFt && thuong && <LuoiThuong data={thuong} onReload={onReload} kn={kn} hv={hv} tuanDangXem={tuanDangXem} anNutTao={anNutTao} gon={luoiGon} conCho={conCho} />}
    </>
  );

  const luoiKhung = gon ? luoi : <Card bodyClass="p-0" className="xl:overflow-clip">{luoi}</Card>;

  return (
    <BaoLuuContext.Provider value={bao}><HangLuoiCtx.Provider value={hangLuoi}>
    <div ref={khung}>
      {(hep || thanhTren || (nutCaLop && !!chiCot?.length)) && (
        <div className="luoi-cong-cu flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
          {thanhTren}
          {nutCaLop && !!chiCot?.length && !tungKyNang && (
            <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" aria-pressed={caLop} onClick={() => setCaLop((v) => !v)}>
              {t('Cả lớp')}
            </button>
          )}
          {hep && (
            <button type="button" className="tai-cho min-h-[44px] px-1 text-xs text-slate-500 hover:text-slate-200"
              onClick={() => setXemBang((v) => !v)}
              title={xemBang ? t('Quay lại chấm từng kỹ năng, mỗi HV một ô to') : t('Mở lưới đủ các cột; lưới cuộn ngang trong thẻ')}>
              {xemBang ? t('Chấm từng kỹ năng') : t('Xem dạng bảng')}
            </button>
          )}
        </div>
      )}
      {luoiKhung}
    </div>
    </HangLuoiCtx.Provider></BaoLuuContext.Provider>
  );
}
