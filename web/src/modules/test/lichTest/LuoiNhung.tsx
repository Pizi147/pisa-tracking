import { createContext, useContext, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { attemptCoBaiTuan, attemptCuaEm } from '@shared/domain/index.ts';
import { useApi } from '../../../lib/useApi.ts';
import { ErrorState, Skeleton } from '../../../ui/ui.tsx';
import { LuoiChamLop, duongCham, type Cham } from '../../cham/LuoiChamLop.tsx';
import type { SExTuan } from '../../cham/LuoiFT.tsx';
import type { OnHet } from '../../cham/phienCham.ts';
import { DongThiContext, LuotChinhContext } from '../../cham/DongThi.tsx';
import { t } from '@shared/i18n/index.ts';

/** LOC-TVV (chủ SP 28/11): TVV đang lọc ở Lịch Test — lưới chỉ nhận em của TVV đó (máy chủ lọc). Nơi khác (panel việc) không đặt → cả lớp. */
export const TvvLocContext = createContext<number | null>(null);

/**
 * LƯỚI CHẤM MỞ TẠI CHỖ (PR-UX1) — dưới một hàng lớp hoặc một dòng Nợ. Cùng lưới với trang lưới đầy đủ (`LuoiChamLop`),
 * nên luật chấm không đổi: ô môn mình dạy sửa được, môn khác là chữ; sửa ô có điểm hỏi lý do; đợt hoàn tất khoá.
 *
 * Lưu một ô → tải lại lưới NÀY và báo `onDaLuu` (Lịch Test gộp 1,5 s rồi mới tải lại dải số — Q14).
 * "Mở lưới đầy đủ ›" (G6: "›" = đổi trang; → Lịch tuần lọc lớp): chỉ khi lưới nằm ngoài Lịch tuần (panel việc); trong Lịch (`coLinkRieng`) không lặp.
 */
export function LuoiNhung({ classId, periodId, kind, tuanDangXem, chiAttempt: chiAttemptVao = null, chiHv = null, kn = null, hrefDayDu, datConTro, onDaLuu, coLinkRieng, onSoOChuaLuu, chiCot = null, sEx, onHet, emCoBaiTuan = false, luotDuoiTen = false, luoiGon = false, luotChinh = null, conCho = '', themTuan = null, lanCuon }: {
  classId: number; periodId: number | null; kind: string | null; tuanDangXem: string | null;
  chiAttempt?: ReadonlySet<number> | null; kn?: string | null; hrefDayDu: string; datConTro: boolean;
  onDaLuu: () => void; coLinkRieng?: boolean; onSoOChuaLuu?: (n: number) => void;
  /** OV-15b: panel việc — chỉ cột của việc (+ nút "Cả lớp"). */
  chiCot?: readonly string[] | null;
  /** G1-11: panel việc ~720 px — lưới lớp thường gọn (Kết quả dưới tên, ô hai tầng). */
  luoiGon?: boolean;
  /** Lịch Test: ai còn chờ ("GV (môn) · …") — chuyển cho lưới chấm vẽ. */
  conCho?: string;
  /** SL1 (CV-01): panel việc — chỉ hàng em của việc (`emCuaViec`); "Cả lớp" trong lưới vẫn mở hết. */
  chiHv?: readonly number[] | null;
  /** UI-LICH-TUAN: lượt S Ex của tuần (Lịch tuần) — cột S Ex của lưới FT. */
  sEx?: SExTuan;
  /** R1-LUU-TIEP: hết bài của người xem → "Lớp tiếp" / "Việc tiếp" (nơi gọi chọn). */
  onHet?: OnHet;
  /** N39 (panel việc chấm Mock): thêm mọi em có bài tuần `tuanDangXem` ở cột của việc — cả bài đã chấm, để sửa; không hiện cả lớp. */
  emCoBaiTuan?: boolean;
  /** LT-GON (khối Quá hạn chấm một hàng một lớp): lưới gộp nhiều MT / tuần — "MT3 · W1 SEP" là chữ phụ dưới tên em (`DongThi`). */
  luotDuoiTen?: boolean;
  /** LICH-TEST-GON: đợt chính của lớp ("MT3") — ghi ở hàng lớp; lưới không lặp ở mọi em. `null` (panel việc…) = như cũ. */
  luotChinh?: string | null;
  /** N602 ②: thêm vào `chiAttempt` mọi HV có bài ở tuần này, kể cả đã chấm (lưới lớp thường: cả bài, như lưới của hàng tuần). */
  themTuan?: string | null;
  /** Tăng lên = đặt lại con trỏ vào ô đầu cần nhập. */
  lanCuon?: number;
}) {
  const tvv = useContext(TvvLocContext);
  const { data, error, reload, setData } = useApi<Cham>(duongCham(classId, { periodId, kind, tvv }));
  const chiAttempt = useMemo(() => {
    if (chiAttemptVao && themTuan && data) return data.ft ? new Set([...chiAttemptVao, ...attemptCoBaiTuan(data.ft.rows, themTuan, null)]) : null;
    if (chiAttemptVao) return chiAttemptVao;
    const theoEm = chiHv && data ? attemptCuaEm(data.ft?.rows ?? data.thuong?.rows ?? [], chiHv) : null;
    if (!emCoBaiTuan || !data?.ft || !tuanDangXem) return theoEm;
    return new Set([...(theoEm ?? []), ...attemptCoBaiTuan(data.ft.rows, tuanDangXem, chiCot)]);
  }, [chiAttemptVao, themTuan, chiHv, data, emCoBaiTuan, tuanDangXem, chiCot]);
  /* N130 (㉗): dữ liệu cũ còn hai lượt MT của cùng HV trong lưới → mỗi hàng ghi tên lượt dưới tên ("MT3 · W2 NOV"), khỏi nhìn như một MT bị tách. */
  const trungHv = useMemo(() => {
    const rows = (data?.ft?.rows ?? []).filter((r) => !chiAttempt || chiAttempt.has(r.attemptId));
    return new Set(rows.map((r) => r.studentId)).size < rows.length;
  }, [data, chiAttempt]);
  /* UI-LICH-TUAN: Lịch tuần chính là lưới đầy đủ (`/nhap-diem/*` chuyển về đây) — không lặp link; panel việc vẫn có. */
  const link = coLinkRieng ? null : (
    <Link to={hrefDayDu} className="inline-flex min-h-[32px] max-sm:min-h-11 items-center px-2 text-xs text-slate-400 di-trang"
      title={t('Mở lưới đầy đủ của lớp này ở trang riêng')}>
      {t('Mở lưới đầy đủ ›')}
    </Link>
  );
  return (
    <div className="py-1">
      {error ? <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} />
        : !data ? <Skeleton rows={4} />
        : (
          <DongThiContext.Provider value={luotDuoiTen || trungHv}>
            <LuotChinhContext.Provider value={luotChinh}>
            <LuoiChamLop data={data} kind={kind} kn={kn} onReload={(daThay?: boolean) => { if (!daThay) reload(); onDaLuu(); }}   /* TOC-PUT #7: đã thay hàng → khỏi tải lại lưới */
              thayDuLieu={(f) => setData((d) => f(d!), true)}
              gon tuanDangXem={tuanDangXem} chiAttempt={chiAttempt} datConTro={datConTro} thanhTren={link}
              onSoOChuaLuu={onSoOChuaLuu} chiCot={chiCot} sEx={sEx} onHet={onHet} luoiGon={luoiGon} conCho={conCho} lanCuon={lanCuon} />
            </LuotChinhContext.Provider>
          </DongThiContext.Provider>
        )}
    </div>
  );
}
