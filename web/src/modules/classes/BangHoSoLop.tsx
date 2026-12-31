import { Fragment, useRef, useState, type ReactNode, type SyntheticEvent } from 'react';
import { NoiTren } from '../../ui/NoiTren.tsx';
import { Link } from 'react-router-dom';
import { useApi } from '../../lib/useApi.ts';
import { useThamSoUrl } from '../../lib/quayLai.ts';
import { invalidate } from '../../lib/api.ts';
import { fmtBand } from '../../lib/format.ts';
import { Bang, NutXep, OBang } from '../../ui/Bang.tsx';
import { useXepCot } from '../../ui/xepCot.ts';
import { ODiem, OKhongHoc } from '../../ui/ODiem.tsx';
import { ChipSos } from '../../ui/ChipSos.tsx';
import { OTrong, Nhan, NhanKetPa, NhanKq, OKhongDiem, dangVangKn, maHuyKn } from '../../ui/Nhan.tsx';
import { ChipDuoiKck } from '../../ui/KetQuaDot.tsx';
import { ErrorState, Skeleton, TargetText } from '../../ui/ui.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { useSession } from '../../lib/session.tsx';
import { NganCase } from '../students/NganCaseLuoi.tsx';
import { KetLuan, type RosterRow } from '../students/ClassRoster.tsx';
import { OChon, type ChonNhieu } from '../students/chonNhieuHocVien.tsx';
import { MissingBadge } from '../students/MissingBadge.tsx';
import { OPhuHuynh } from '../students/HocVienTheoVai.tsx';
import { CanhBaoYThuc } from './CanhBaoYThuc.tsx';
import { nhapDiemCua, useThaoTacDongHocVien, type QuyenDong } from './thaoTacDongHocVien.tsx';
import { MenuDong, NUT_BA_CHAM } from '../../ui/MenuDong.tsx';
import { useDienThoai } from '../../ui/TheDong.tsx';
import { useViecLop } from './ThanhViecLop.tsx';
import type { CaseDetail } from '../cases/CasePanel.tsx';
import {
  CASE_CATEGORY_LABEL, GIAI_THICH_KCK, locThieu, tenGon, xemYThucTheoVai, INTERVENTION_KIND_LABEL, KCK, tenKhac, OUTCOME_TONE, chipSosTuKetQua, dangChay, dongTieuChi, duongDotTest, duongHoSoHocVien, ketQuaGanNhat, ttPa,
  lyDoChuaDu, tenRoute, nhanThang, outcomeLabelFor, soKyVong, tuanLich, dongTabHocVien, type DaiLop, type DinhNghiaCot, type EntrySkill, type KetQuaVao, type LichThi, type NguCanhDs, ngay,
  HIEN_PH, khoaLichThi, dauVaoXem, oWDauVao, overallTam, tenMt0DauVao,
} from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { lazyHop } from '../../ui/lazyHop.tsx';

const PanelPhieuMt = lazyHop(() => import('../fasttrack/PhieuMt.tsx').then((x) => x.PanelPhieuMt));
import { NutDiemMt, OChuaChamMt } from '../fasttrack/NutDiemMt.tsx';
import { TenEm, NgaySinh, bamHang } from './TenEm.tsx';
import { NhomHvCu, type HvCu } from './HvCu.tsx';
import { laLopMoi, type NhanChuyen } from './DaiChuyenLop.tsx';

/** Một dòng `GET /cases?classId=` (MappedCase) — phần bảng lớp đọc. */
type CaseLop = {
  id: number; studentId: number | null; status: string; sosLevel: number | null; title: string; category: string | null; categoryLabel: string | null;
  ownerName: string | null; detectedAt: string; interventionCount: number; tam?: boolean;
};
export type Hang = RosterRow & { lichThi?: LichThi; standing?: KetQuaVao | null; next?: (RosterRow['next'] & { weekStart?: string | null }) | null };
export type Moc = RosterRow['history'][number] & { writing?: number | null; expectation?: number | null; khongHoc?: string[]; khongDuBoMon?: boolean; status?: string;
  /** N314: kỹ năng phải học bị huỷ (mã lý do) · đang vắng. */ huyKn?: Record<string, number>; vangKn?: string[] };
/** N314: ô không điểm của kỹ năng bị huỷ / đang vắng → chip "Đã huỷ" / "Vắng" như hồ sơ HV; null = để ô "–" như cũ. */
const oHuyVang = (h: Moc, s: string) => (h.status !== 'cancelled' && maHuyKn(h.huyKn, s) === 3 && (h.kind === 'mock' || h.kind === 'mt0')
  /* N484: "chưa chấm" bấm chấm ngay; cột Writing gộp mở task còn thiếu. */
  ? <OChuaChamMt attemptId={h.id} skill={s !== 'writing' ? s : h.bands?.writing1 == null ? 'writing1' : 'writing2'} nhan={`${h.kind === 'mt0' ? tenMt0DauVao() : dich(h.label)} · ${s === 'writing' ? 'Writing' : NHAN_KN[KN.find((k) => BAND[k] === s)!]}`} />
  : h.status !== 'cancelled' && (maHuyKn(h.huyKn, s) !== undefined || dangVangKn(h.vangKn, s))
  ? <OKhongDiem huyKn={h.huyKn} vangKn={h.vangKn} k={s} /> : null);
/** U03: năm ô kỹ năng của vùng mở rộng (W tách W1 · W2). */
export type Kn = 'l' | 'r' | 'w1' | 'w2' | 's';
export const KN: Kn[] = ['l', 'r', 'w1', 'w2', 's'];
export const BAND = { l: 'listening', r: 'reading', s: 'speaking', w1: 'writing1', w2: 'writing2' } as const;
export const NHAN_KN: Record<Kn, string> = { l: 'L', r: 'R', w1: 'W1', w2: 'W2', s: 'S' };
/* Chip lọc — cùng dáng chip của `CongTacKhung` (kieu chip). */
const CHIP_CHON = 'font-semibold border-[color:var(--accent)] bg-[color:var(--accent-soft)] text-[color:var(--accent)]';
const CHIP_THUONG = 'font-medium border-[color:var(--line-strong)] bg-transparent text-slate-400 hover:text-slate-100';
/* Mockup U03 `.khoi` / `.muc-h`: khối nền thẻ trong vùng mở rộng, tiêu đề 15/700 có vạch nhấn trái. */
export const KHOI = 'grid min-w-0 content-start [&>*]:min-w-0 gap-2.5 rounded-khung border bg-[color:var(--surface)] px-3.5 py-3 max-sm:px-2.5';
export const MUC_H = "m-0 flex items-center gap-2 text-[14px] font-bold text-slate-100 before:h-[18px] before:w-[3px] before:shrink-0 before:rounded-sm before:bg-[color:var(--accent)] before:content-['']";
export const TAG = 'inline-flex h-[22px] items-center gap-1 whitespace-nowrap rounded-md border px-2 text-xs font-semibold text-dim [&_b]:font-bold [&_b]:text-slate-100';

/** Lượt hiện của em (P8 — lượt của TỪNG HV): lượt máy chủ kết luận (`standing`, cùng `standingFor` của Học viên & Lớp); chưa có → lượt mới nhất có điểm. */
const mocCua = (r: Hang): Moc | null => (r.history.find((h) => h.id === r.standing?.attemptId) ?? r.history[0] ?? null) as Moc | null;
/** Kết quả = kết luận máy chủ (`ketQuaGanNhat(standing)` — cùng hàm ô Kết quả gần nhất ở Học viên & Lớp), web không tự so điểm. */
export const ketQua = (r: Hang): 'sos' | 'dat' | 'thieu' | 'khac' => {
  if (r.status !== 'active' || r.kckDuoi || (!r.standing && r.cycle?.khongCamKet)) return 'khac';
  const k = ketQuaGanNhat(r.standing ?? null);
  return k.sos ? 'sos' : k.dat ? 'dat' : 'thieu';
};
/** Case đang mở của một kỹ năng (Case Writing cũ chung hai bài → cả W1, W2). */
export const caseKn = <C extends { category: string | null }>(ca: readonly C[], k: Kn): C[] => ca.filter((c) => c.category === BAND[k] || (c.category === 'writing' && (k === 'w1' || k === 'w2')));
/** Bề ngang ít nhất từng cột, mỗi hàng vừa khung 918: [thường, có KCK ở Target] cho lớp có ⋯ và lớp có dòng chỉ còn một việc (nút chữ). */
const RONG_COT = {
  mucKhac: [{ ten: 196, vao: 72, target: 64, kq: 166, case: 156, thi: 100, tvv: 118, nut: 46 }, { ten: 188, vao: 72, target: 88, kq: 158, case: 148, thi: 100, tvv: 118, nut: 46 }],
  motNut: [{ ten: 156, vao: 72, target: 64, kq: 158, case: 124, thi: 100, tvv: 118, nut: 126 }, { ten: 150, vao: 72, target: 88, kq: 158, case: 112, thi: 100, tvv: 112, nut: 126 }],
};
/**
 * Cột Tổng hợp (Đợt 42b, khung v75 màn 8): điểm từng kỹ năng nằm ở cách xem Mock Test. `rong` = bề ngang ít nhất, vừa khung 918 cạnh cột Công việc ở 1280; phần dư
 * chia đều theo tỉ lệ (`deu`). BPXL không xem Case. GIỮ cột Phụ huynh của TVV / CX (OV-10b) và ⋯ từng dòng (V4). `motNut`: có dòng chỉ còn một việc (`MenuDong` vẽ thành nút chữ), cột khác nhường chỗ cho vừa khung 918. `coKck`: cột Target chứa "6.5 · KCK" (Đợt 63d).
 */
const cotCua = (o: { theoVai: boolean; motNut: boolean; coCase: boolean; coKck: boolean }): DinhNghiaCot[] => {
  const r = RONG_COT[o.motNut ? 'motNut' : 'mucKhac'][o.coKck ? 1 : 0];
  return [
    { key: 'ten', nhan: t('Học viên'), kieu: 'ten', rong: r.ten },
    { key: 'vao', nhan: t('Đầu vào'), kieu: 'so', rong: r.vao }, { key: 'target', nhan: 'Target', kieu: 'so', rong: r.target },
    { key: 'kq', nhan: t('Kết quả'), kieu: 'chu', rong: r.kq },
    ...(o.coCase ? [{ key: 'case', nhan: t('Case đang mở'), kieu: 'chu' as const, rong: r.case }] : []),
    { key: 'thi', nhan: t('Ngày thi'), kieu: 'so', rong: r.thi }, { key: 'tvv', nhan: t('TVV'), kieu: 'chu', rong: r.tvv },
    ...(o.theoVai && HIEN_PH ? [{ key: 'ph', nhan: t('Phụ huynh'), kieu: 'chip' as const, rong: 170 }] : []),
    { key: 'nut', nhan: '', kieu: 'nut', rong: r.nut },
  ];
};

/**
 * LỌC CHUNG của Tổng hợp và Mock Test (`?loc=`): Tất cả · SOS · Thiếu điểm. "Thiếu điểm" cùng luật với dòng ở đầu lớp (thiếu từ tuần trước); `thieu-3` = chỉ MT3, mở từ dòng đó.
 */
export function useLocLop(rows: readonly Hang[] | null, daKetThuc: boolean, coThieu: boolean) {
  /* Chip lọc nằm trên URL — sang hồ sơ em rồi Quay lại / F5 vẫn đúng lọc (luật Quay lại về đúng nguồn). */
  const [loc, setLoc] = useThamSoUrl('loc', 'tat-ca');
  const tatCa = rows ? dongTabHocVien(rows as Hang[], daKetThuc) : [];
  const kq = new Map(tatCa.map((r) => [r.id, ketQua(r)]));
  const thieu = locThieu(loc), sos = (r: Hang) => kq.get(r.id) === 'sos';
  const chips = [
    { key: 'tat-ca', nhan: t('Tất cả'), so: tatCa.length, chon: loc !== 'sos' && !thieu },
    { key: 'sos', nhan: 'SOS', so: tatCa.filter(sos).length, chon: loc === 'sos' },
    { key: 'thieu', nhan: t('Thiếu điểm'), so: tatCa.filter((r) => locThieu('thieu')!(r.timeline)).length, chon: !!thieu },
  ].filter((c) => c.key !== 'thieu' || c.chon || (coThieu && c.so > 0));
  return { khoa: loc, tatCa, kq, chips, setLoc, tat: chips[0].chon, loc: tatCa.filter((r) => (loc === 'sos' ? sos(r) : thieu ? thieu(r.timeline) : true)) };
}
export type LocLop = ReturnType<typeof useLocLop>;

/** Hàng công cụ của thẻ bảng: cách xem · chip lọc · Chọn nhiều. */
export function HangLocLop({ loc, cachXem, nutChon, onDoi }: { loc: LocLop; cachXem?: ReactNode; nutChon?: ReactNode; onDoi?: () => void }) {
  return (
    <div data-khong-che="" className="flex flex-wrap items-center gap-x-4 gap-y-2.5 border-b px-4 py-2.5" style={{ borderColor: 'var(--line)' }}>
      {cachXem}
      {/* Hẹp thì chip và Chọn nhiều cùng xuống một hàng, không rơi lẻ nút. */}
      <span className="flex flex-auto flex-wrap items-center gap-1.5">
        {loc.chips.map((c) => <ChipLoc key={c.key} chon={c.chon} so={c.so} onBam={() => { loc.setLoc(c.key); onDoi?.(); }}>{c.nhan}</ChipLoc>)}
        {nutChon && <span className="ml-auto max-sm:ml-0">{nutChon}</span>}
      </span>
    </div>
  );
}

/** Lọc rỗng → một bấm về Tất cả. */
export const nutTatCa = (loc: LocLop) => <button type="button" className="btn btn-sm" onClick={() => loc.setLoc('tat-ca')}>{t('Tất cả')} <b className="tabular-nums">{loc.tatCa.length}</b></button>;

/** Kết quả để xếp cột: SOS (mức cao trước) → đạt → chưa đủ dữ liệu; HV không xét (KCK dưới, đã nghỉ) như ô trống, đứng cuối. */
export const soKetQua = (r: Hang, v: ReturnType<typeof ketQua> | undefined): number | null => (v === 'sos' ? 10 + (r.standing?.sosLevel ?? 0) : v === 'dat' ? 1 : v === 'thieu' ? 0 : null);

/** Điểm đầu vào của HV: máy chủ đã chọn MT0 hay số nhập tay (`dauVaoCua`, một luật cho mọi màn). */
export const soDauVao = (r: Hang) => dauVaoXem(r.dauVao);   // N593: thiếu kỹ năng thì số tạm kèm "2/4"

/**
 * TỔNG HỢP · LỚP FAST TRACK (Đợt 42b, khung v75 màn 8): Học viên · Đầu vào · Target · Kết quả (+ MT) · Case đang mở · Ngày thi · TVV · ⋯. Bấm mũi đầu dòng hoặc chỗ trống
 * trên hàng → MỞ RỘNG ngay dưới (`MoRongEm`): Điểm theo lượt + 5 ô kỹ năng; "Xem chi tiết" và ô Case → panel Case phải (`NganCase`). < 640 px: mỗi em một thẻ.
 */
export function BangHoSoLop({ classId, maLop, loTrinhLop, quyen, onDoi, chon, onThemHocVien, cachXem, nutChon, daKetThuc = false, coThieu = false, dai, nhanChuyen, sapChuyen }: {
  /** Đợt 42b: dải Sắp chuyển đứng trên bảng, nhãn Mới vào / Chuyển đi dưới tên. */ dai: DaiLop | null | undefined; nhanChuyen: NhanChuyen; sapChuyen: ReactNode;
  classId: number; maLop: string;
  /** Người xem có dòng "Thiếu điểm" ở đầu lớp (`coThieuDiem`) thì có chip Thiếu điểm. */ coThieu?: boolean;
  /** #9: lộ trình (lịch MT mặc định) của lớp — em khác lộ trình lớp ghi mã lộ trình dưới tên. */
  loTrinhLop?: string | null; quyen: QuyenDong; onDoi: () => void; onThemHocVien?: () => void;
  /** HSL-LUU-TRU: lớp đã kết thúc — giữ cả em đã lưu trữ (nhãn "Lưu trữ", không ⋯), khớp "n HV" đầu trang + Tổng kết. */
  daKetThuc?: boolean;
  /** V8-HSL: nút đoạn Cách xem (tab Học viên) đứng ĐẦU hàng công cụ của thẻ bảng; `nutChon` = "Chọn nhiều" (QL) cuối hàng. */
  cachXem?: ReactNode; nutChon?: ReactNode;
  /** PR-LUI-b: "Chọn nhiều học viên" (Quản lý) — bật thì ô chọn cạnh tên. */
  chon?: ChonNhieu;
}) {
  const { homNay } = useNgayNghiepVu();
  const { session } = useSession();
  const roster = useApi<Hang[]>(`/classes/${classId}/roster`, [classId]);
  const cu = useApi<(Hang & HvCu)[]>(daKetThuc ? null : `/classes/${classId}/hv-cu`, [classId]);   // N359 ③: HV vừa rời lớp
  const cases = useApi<{ rows: CaseLop[] }>(`/cases?classId=${classId}&kemTam=1`, [classId]);   // N271 a: kèm Case tạm
  /* GD-6 (mockup ② mục 0 ý 3): thẻ kỹ năng có việc QUÁ HẠN của người xem tô màu quá hạn (V22) — dùng chung lời gọi `viec-theo-em` của đầu trang (không thêm request). */
  const viec = useViecLop(classId);
  const tt = useThaoTacDongHocVien({ laLopThuong: false, quyen, maLop, lopYThuc: classId, onDone: () => { roster.reload(); onDoi(); } });
  const mucHang = (r: Hang) => (r.archived ? [] : tt.mucCua({ id: r.id, ten: r.fullName, dangHoc: r.status === 'active', nhapDiem: nhapDiemCua(classId, false, r.timeline as any), status: r.status, xuLyYThuc: !!r.canhBaoYThuc, tvv: r.tvv ?? null }));
  const COT = cotCua({ theoVai: !!quyen.theoVai, coCase: xemYThucTheoVai(session?.roles), coKck: !!roster.data?.some((r) => r.cycle?.khongCamKet && r.cycle.target != null), motNut: !!roster.data?.some((r) => mucHang(r).filter((m) => !m.tieuDe).length === 1) });
  const loc = useLocLop(roster.data, daKetThuc, coThieu);
  /* Em đang mở + kỹ năng đang chọn (null = chưa chọn kỹ năng nào). */
  const [mo, setMo] = useState<{ sid: number; kn: Kn | null } | null>(null);
  /** Phiếu MT đang mở tại chỗ (bấm mã MT ở ô Kết quả). */
  const [phieu, setPhieu] = useState<PhieuCua | null>(null);
  const [ngan2, setNgan2] = useState<{ caseId: number; hv: string; sid: number; kn: Kn | null } | null>(null);
  const dienThoai = useDienThoai();
  /* N180 (chủ SP 09/12): bấm CHỮ tiêu đề cột để xếp (không nút riêng); mặc định tên kiểu Việt. Xếp theo điểm từng kỹ năng ở cách xem Mock Test. */
  const { xep, xepDs } = useXepCot(['ten', 'vao', 'target', 'kq', 'thi'], 'ten', null, ['thi']);
  if (roster.error) return <ErrorState message={roster.error.message} hint={roster.error.hint} status={roster.error.status} onRetry={roster.reload} />;
  if (!roster.data) return <div className="card p-4"><Skeleton rows={6} /></div>;

  const caseCua = new Map<number, CaseLop[]>();
  for (const c of cases.data?.rows ?? []) if (c.studentId !== null && c.status !== 'done') caseCua.set(c.studentId, [...(caseCua.get(c.studentId) ?? []), c]);
  const { tatCa, kq } = loc;
  const giaTri = (r: Hang, k: string): number | null => (k === 'thi' ? khoaLichThi(r.lichThi)   // PR-72: gần trước; đã thi / chưa có lịch cuối
    : k === 'kq' ? soKetQua(r, kq.get(r.id)) : k === 'vao' ? soDauVao(r).v : r.cycle?.target ?? null);
  const ds = xepDs(loc.loc, (r) => r.fullName, giaTri).sort((a, b) => Number(a.archived) - Number(b.archived));   // lưu trữ vẫn cuối (sort ổn định)
  const ngCanh: NguCanhDs = { loai: 'hoc-vien', ids: ds.map((s) => s.id), nhan: t('Lớp {lop}', { lop: maLop }) };
  /* GD-6 (lời 25 ý 3): TVV không ở đầu trang, không dưới tên em — chỉ ghi nhỏ ở đầu khối "Điểm theo lượt" khi mở rộng em. */
  /* Kỹ năng có việc quá hạn của người xem ở em: Nhập điểm theo `kn` / `kns`, việc Case theo kỹ năng của Case. */
  const quaHanKn = (sid: number): Set<Kn> => {
    const ra = new Set<Kn>();
    for (const v of viec.data?.cuaToi ?? []) {
      if (v.studentId !== sid || v.urgency !== 'overdue') continue;
      for (const s of [v.kn, ...(v.kns ?? [])]) for (const k of KN) if (s && (BAND[k] === s || (s === 'writing' && (k === 'w1' || k === 'w2')))) ra.add(k);
      if (v.caseId !== null) for (const k of KN) if (caseKn(caseCua.get(sid) ?? [], k).some((c) => c.id === v.caseId)) ra.add(k);
    }
    return ra;
  };
  /* #9 (chủ SP 11/11 lộ trình theo em): em RF trong lớp LT1… — chữ mờ như TVV, không màu (không phải việc cần làm). */
  const ltKhac = (r: Hang) => (loTrinhLop && r.cycle?.route && r.cycle.route !== loTrinhLop ? r.cycle.route : null);
  const chuLt = (r: Hang) => ltKhac(r) && <span className="tvv">{t('Lộ trình')} {tenRoute(r.cycle!)}</span>;
  const xong = () => { invalidate(`/cases?classId=${classId}&kemTam=1`); cases.reload(); roster.reload(); onDoi(); };
  const caLopMoi = laLopMoi(tatCa, dai), chuyenCua = (r: Hang) => nhanChuyen(r, caLopMoi);
  const nhanPhu = (r: Hang) => <>{r.archived && <Nhan tone="muted">{t('Lưu trữ')}</Nhan>}{chuyenCua(r)}<MissingBadge items={r.missing} gon /><CanhBaoYThuc cb={r.canhBaoYThuc} /></>;
  /* Bấm tên: mở / đóng; mở thì chọn sẵn kỹ năng đầu tiên có Case (đỡ một bấm), không có Case → chưa chọn. */
  /* GD-6 (mockup ② mục 0): không Case thì kỹ năng trượt thấp nhất so kỳ vọng ở lượt mới nhất (đỡ một bấm); không trượt → chưa chọn. */
  const knTruot = (r: Hang): Kn | null => {
    const h = (r.history as Moc[])[0];
    const kv = h?.expectation ?? null;
    if (!h || kv === null) return null;
    const ds = KN.map((k) => [k, h.bands?.[BAND[k]] ?? null] as const).filter(([, v]) => v !== null && v < kv);
    return ds.length ? ds.reduce((a, b) => (b[1]! < a[1]! ? b : a))[0] : null;
  };
  const moTen = (r: Hang) => setMo(mo?.sid === r.id ? null : { sid: r.id, kn: KN.find((k) => caseKn(caseCua.get(r.id) ?? [], k).length > 0) ?? knTruot(r) });

  const oCase = (r: Hang): ReactNode => {
    const ca = caseCua.get(r.id) ?? [];
    if (!ca.length) return <span className="text-faint">–</span>;
    const kn = KN.filter((k) => caseKn(ca, k).length), mot = kn.length ? caseKn(ca, kn[0])[0] : ca[0];
    return (
      <button type="button" className="o-case" aria-label={t('Mở Case của {ten}', { ten: r.fullName })} onClick={() => setNgan2({ caseId: mot.id, hv: r.fullName, sid: r.id, kn: kn[0] ?? null })}>
        {kn.length ? kn.map((k) => <span key={k} className="cv-kn">{NHAN_KN[k]}</span>) : <span className="cv-kn">Case</span>}
      </button>
    );
  };
  const oCua = (r: Hang, c: DinhNghiaCot): ReactNode => {
    switch (c.key) {
      case 'ten': return (
        <span className="inline-flex min-w-0 items-center gap-1.5">
          {chon?.bat && <OChon chon={chon} id={r.id} ten={r.fullName} />}
          {/* Dòng dưới tên: ngày sinh · lộ trình khác lớp · mới vào · thiếu thông tin · Ý thức — chỉ việc cần làm có màu. */}
          <TenEm s={r} mo={mo?.sid === r.id} onMo={() => moTen(r)} ds={ngCanh} duoi={(r.dob || ltKhac(r) || r.archived || !!chuyenCua(r) || r.missing.length > 0 || r.canhBaoYThuc) && <><NgaySinh dob={r.dob} />{chuLt(r)}{nhanPhu(r)}</>} />
        </span>
      );
      /* AUDIT-UI HSL2 (G6): KCK không gạch chấm; chưa có Target thì chỉ "KCK" (không "— · KCK"); nghĩa ở title. */
      case 'target': return r.cycle?.khongCamKet
        ? <span className="whitespace-nowrap" title={GIAI_THICH_KCK}>{r.cycle.target != null && <>{fmtBand(r.cycle.target)} · </>}{KCK}</span>
        : <TargetText band={r.cycle?.target} kck={false} />;
      case 'ph': return r.lienHe ? <OPhuHuynh l={r.lienHe} /> : <OTrong />;
      case 'nut': return <MenuDong muc={mucHang(r)} lopNut={NUT_BA_TRAN} />;
      case 'vao': {
        const { v, du } = soDauVao(r);
        return v !== null ? <>{fmtBand(v)}{(r.dauVao?.mt0 || du) && <span className="dong2 dong2-mt0" title={du && t('{du} kỹ năng', { du })}>{[r.dauVao?.mt0 && 'MT0', du].filter(Boolean).join(' · ')}</span>}</> : <span className="text-faint">–</span>;
      }
      case 'kq': return <OKetQuaTong r={r} kq={kq.get(r.id)!} onMo={setPhieu} />;
      case 'case': return oCase(r);
      case 'tvv': return r.tvv ? <span title={r.tvv}>{tenGon(r.tvv)}</span> : <span className="text-faint">{t('Chưa có TVV')}</span>;
      case 'thi': return <OLichThi l={r.lichThi} homNay={homNay} the={dienThoai} />;
      default: return null;
    }
  };
  /* THẺ EM 375: đầu thẻ tên (+ ô chọn) · Kết quả · ⋯ (44 px) · chân Đầu vào · Target · Case · lịch thi (· Phụ huynh). Chạm tên → vùng mở rộng cuối thẻ. */
  const cotTheo = new Map(COT.map((c) => [c.key, c]));
  const o = (r: Hang, k: string) => oCua(r, cotTheo.get(k)!);
  const theEm = (r: Hang): ReactNode => {
    const coNhan = r.archived || !!chuyenCua(r) || r.missing.length > 0 || !!r.canhBaoYThuc;
    return (
      <div className="flex cursor-pointer flex-col gap-2" onClick={bamHang(() => moTen(r))}>
        <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2">
          <span className="inline-flex min-w-0 items-center gap-2.5 text-[14px]">{chon?.bat && <OChon chon={chon} id={r.id} ten={r.fullName} />}
            <TenEm s={r} mo={mo?.sid === r.id} onMo={() => moTen(r)} ds={ngCanh} duoi={(r.dob || ltKhac(r)) && <><NgaySinh dob={r.dob} />{chuLt(r)}</>} /></span>
          {o(r, 'kq')}
          <MenuDong muc={mucHang(r)}
            lopNut={NUT_BA_CHAM} />
        </div>
        
        {coNhan && <span className="flex flex-wrap items-center gap-1.5">{nhanPhu(r)}</span>}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-slate-400">
          <span>{t('Đầu vào')} <b className="font-semibold tabular-nums text-slate-100">{o(r, 'vao')}</b></span><span aria-hidden>·</span>
          <span>Target <b className="font-semibold tabular-nums text-slate-100">{o(r, 'target')}</b></span><span aria-hidden>·</span>
          {cotTheo.has('case') && o(r, 'case')}
          {o(r, 'thi')}{quyen.theoVai && HIEN_PH && o(r, 'ph')}
        </div>
      </div>
    );
  };
  const lopHang = (r: Hang) => `${r.status !== 'active' ? 'row-muted' : ''} ${chon?.chon.has(r.id) ? 'bg-[color:var(--accent-soft)]' : ''}`;
  const moRong = (r: Hang) => (
    <MoRongEm r={r} kn={mo?.kn ?? null} ca={caseCua.get(r.id) ?? []} ds={ngCanh} classId={classId} coTheBaoCase={quyen.coTheBaoCase} quaHan={quaHanKn(r.id)}
      onKn={(kn) => setMo({ sid: r.id, kn })} onChiTiet={(caseId, kn) => setNgan2({ caseId, hv: r.fullName, sid: r.id, kn })} onThemCase={() => tt.moCase(r.id, r.fullName)} />
  );
  const hangCua = (r: Hang) => (
    <Fragment key={r.id}>
      <tr className={`cursor-pointer ${mo?.sid === r.id ? 'dang-mo' : ''} ${lopHang(r)}`} onClick={bamHang(() => moTen(r))}>
        {COT.map((c) => {
          /* V8-HSL: hàng 48 px — đệm dọc 8 (dòng phụ dưới ô điểm đã bỏ — HSL-GON). */
          return <OBang key={c.key} c={c} className={`!align-middle !py-2 !h-12 ${c.key === 'ten' ? '!overflow-visible ![text-overflow:clip]' : ''}`}>{oCua(r, c)}</OBang>;
        })}
      </tr>
      {mo?.sid === r.id && (
        <tr id={`mo-${r.id}`} className="mo-em">
          <td colSpan={COT.length} className="!h-auto !px-4 !pb-3.5 !pt-0 [background:var(--surface-2)]">{moRong(r)}</td>
        </tr>
      )}
    </Fragment>
  );

  /* N359 ③: ô của HV cũ — cùng cột, chỉ đọc (không mở Case, không ⋯). */
  const oCu = (r: Hang, c: DinhNghiaCot): ReactNode => (c.key === 'nut' ? null : c.key === 'case' ? <span>–</span> : c.key === 'kq' ? <OKetQuaTong r={r} kq="khac" onMo={setPhieu} /> : oCua(r, c));
  const hvCu = loc.tat ? cu.data ?? [] : [];

  return (
    <section className="card overflow-clip">
      <HangLocLop loc={loc} cachXem={cachXem} nutChon={nutChon} onDoi={() => setMo(null)} />
      {sapChuyen}
      {/* V8-HSL: cột chia đều như mockup (`deu`) — cột tên không nuốt hết phần dư; ô căn giữa dọc (tên ngang hàng điểm). */}
      <Bang deu ten={t('Học viên lớp {lop}', { lop: maLop })} cot={COT} hang={ds} khoa={(r) => r.id} xep={xep}
        oCua={oCua} hangRieng={hangCua} theRieng={theEm} lopHang={lopHang} dangMo={(r) => mo?.sid === r.id}
        sauThe={(r) => mo?.sid === r.id && <div id={`mo-${r.id}`} className="mt-2">{moRong(r)}</div>}
        cuoi={hvCu.length > 0 && <NhomHvCu ds={hvCu} soCot={COT.length} nguCanh={ngCanh} o={(r) => COT.slice(1).map((c) => <OBang key={c.key} c={c} className="!align-middle !py-2 !h-12">{oCu(r, c)}</OBang>)} />}
        khung={false} dinh rong={{ tieuDe: loc.tat ? t('Lớp chưa có học viên') : t('Không có học viên nào'), nut: loc.tat
          ? (onThemHocVien ? <button type="button" className="btn btn-sm" onClick={onThemHocVien}>{t('Thêm học viên')}</button> : undefined) : nutTatCa(loc) }} />
      {tt.panels}
      {phieu && <PanelPhieuMt hv={phieu} ds={ds.flatMap((r) => phieuCua(r) ?? [])} onDong={() => setPhieu(null)} />}
      {ngan2 && (
        <NganCase caseId={ngan2.caseId} hocVien={ngan2.hv} lop={maLop} onClose={() => setNgan2(null)} onChanged={xong} onDoiChu={cases.reload}
          kyNangTiep={(() => {
            /* U03 A2 "Lưu · kỹ năng tiếp ›": Case đang mở của kỹ năng kế (L R W1 W2 S) cùng em — tóm tắt dưới hàng đi theo. */
            const ca = caseCua.get(ngan2.sid) ?? [];
            const k = KN.slice(ngan2.kn ? KN.indexOf(ngan2.kn) + 1 : KN.length).find((x) => caseKn(ca, x).some((c) => c.id !== ngan2.caseId));
            const c = k ? caseKn(ca, k).find((x) => x.id !== ngan2.caseId) : null;
            return k && c ? { ten: NHAN_KN[k], di: () => { setNgan2({ ...ngan2, caseId: c.id, kn: k }); setMo({ sid: ngan2.sid, kn: k }); } } : null;
          })()} />
      )}
    </section>
  );
}

/**
 * THẺ TIÊU CHÍ khi rê / focus ô W · S (mockup U03 `.the-tc`): mỗi bài một dòng "S FC 7 · LR 6.5 · GRA 6 · P 6.5 → 6.5". Vẽ qua portal, vị trí
 * cố định dưới ô — khung cuộn của bảng không cắt. Không dòng nào (ô chỉ có band) → không thẻ, khung vẫn bọc:
 * lưu làm ô đổi giữa 4 tiêu chí và chỉ Band mà khung đổi theo thì React dựng lại ô, hộp nhập đang mở tự đóng (K5).
 */
export function TheTieuChi({ dong, children }: { dong: { nhan: string; d: [string, string][]; band: number | null }[]; children: ReactNode }) {
  const [re, setRe] = useState(false);
  const neo = useRef<HTMLSpanElement>(null);
  /* Hộp nhập mở từ ô là con React của khung (portal): chuột, con trỏ gõ ở trong hộp không tính là ở ô, thẻ không đè lên hộp. */
  const vao = (e: SyntheticEvent) => setRe(!!neo.current?.contains(e.target as Node));
  /* SUA-2211-A: `NoiTren` — sát đáy màn thì lật lên, không bị cắt. */
  return (
    <span ref={neo} className="inline-block" onMouseEnter={vao} onMouseLeave={() => setRe(false)} onFocus={vao} onBlur={() => setRe(false)}>
      {children}
      {re && dong.length > 0 && (
        <NoiTren neo={neo} role="tooltip"
          className="pointer-events-none grid gap-1 whitespace-nowrap rounded-lg border bg-[color:var(--surface)] px-3 py-2 text-left text-[13px] font-medium tabular-nums text-dim shadow-xl [border-color:var(--line-strong)]">
          {dong.map((x) => <span key={x.nhan}><DongTieuChi nhan={x.nhan} d={x.d} band={x.band} /></span>)}
        </NoiTren>
      )}
    </span>
  );
}
function DongTieuChi({ nhan, d, band }: { nhan: string; d: [string, string][]; band: number | null }) {
  return (
    <>
      <b className="mr-1 font-bold text-slate-100">{nhan}</b>
      {d.map(([k, v], i) => <Fragment key={k}>{i > 0 && ' · '}{k} <b className="font-bold text-slate-100">{v}</b></Fragment>)}
      {band !== null && <> → <b className="font-bold text-slate-100">{fmtBand(band)}</b></>}
    </>
  );
}

/**
 * VÙNG MỞ RỘNG MỘT EM (mockup U03 A1 / B1): trái "Điểm theo lượt" (lượt mới nhất đậm + 2 lượt trước; thiếu thì "Đầu vào") cột L R W1 W2 S OVR Kỳ vọng
 * + "Lượt tới …" · phải 5 ô kỹ năng (lượt trước → mới nhất · Case) rồi tóm tắt kỹ năng đang chọn. Dữ liệu điểm có sẵn trong `/roster`; Case chi tiết
 * chỉ đọc khi chọn kỹ năng có Case (`TomTatKn`, một `/cases/:id`).
 */
function MoRongEm({ r, kn, ca, ds, classId, coTheBaoCase, quaHan, onKn, onChiTiet, onThemCase }: {
  r: Hang; kn: Kn | null; ca: CaseLop[]; ds: NguCanhDs; classId: number; coTheBaoCase: boolean;
  /** GD-6: kỹ năng có việc quá hạn của người xem — thẻ tô chữ màu quá hạn (V22: chỉ màu, không ⚠; mockup ② vẽ ⚠ → KHÁC theo V22). */
  quaHan: ReadonlySet<Kn>;
  onKn: (k: Kn) => void; onChiTiet: (caseId: number, kn: Kn) => void; onThemCase: () => void;
}) {
  const { homNay } = useNgayNghiepVu();
  const ls = r.history as Moc[];
  const dv = ls.length < 3 && !ls.some((h) => h.kind === 'mt0') ? r.dauVao ?? null : null;   // N264: có dòng MT0 thì không thêm dòng Đầu vào
  /* F09: W1 / W2 riêng khi có; W gộp cũ (phiếu IELTS) thì cả hai thẻ W1 · W2 cùng hiện W gộp như trước. */
  const diemDv = (k: Kn) => dv ? (k === 'w1' ? dv.writing1 ?? dv.writing : k === 'w2' ? dv.writing2 ?? dv.writing : dv[BAND[k] as 'listening' | 'reading' | 'speaking']) : null;
  const o = (v: number | null | undefined, kv: number | null | undefined) => <ODiem kieu="gon" so={v == null ? null : fmtBand(v)} kq={soKyVong(v ?? null, kv ?? null)} />;
  const toi = r.next?.kindLabel ? `${dich(r.next.kindLabel)}${r.next.weekStart ? ` · ${tuanLich(r.next.weekStart, homNay)}` : ''}` : null;
  const dienThoai = useDienThoai();
  /* N254 (chủ SP 16/12): em Học tiếp — dòng "Thi thật" (KQ thi gần nhất) làm mốc giữa các lượt MT, đúng thứ tự thời gian (`sau` lượt mới hơn đứng trên). */
  const tt = r.thiThat ?? null;
  const cotLuot: DinhNghiaCot[] = [
    { key: 'luot', nhan: t('Lượt'), kieu: 'ten', rong: dienThoai ? 56 : 78 },
    ...(dienThoai ? (['l', 'r', 'w', 's'] as const).map((k) => ({ key: k, nhan: k.toUpperCase(), kieu: 'diem' as const, rong: 48 }))
      : KN.map((k) => ({ key: k, nhan: NHAN_KN[k], kieu: 'diem' as const, rong: 43 }))),   // K9: tổng cột 386 = lòng khối khi hẹp nhất (416), OVR và "Kỳ vọng" không bị cắt; ô không đệm ngang
    { key: 'ovr', nhan: 'OVR', kieu: 'diem', rong: dienThoai ? 48 : 43 },
    ...(dienThoai ? [] : [{ key: 'kv', nhan: t('Kỳ vọng'), kieu: 'so' as const, rong: 50 }]),
  ];
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(416px,5fr)_minmax(0,7fr)]">
      <section className={KHOI} aria-label={t('Điểm theo lượt')}>
        <div className="flex items-center gap-3">
          <h3 className={MUC_H}>{t('Điểm theo lượt')}</h3>
          {/* GD-6 (lời 25 ý 3): TVV của em — chữ nhỏ mờ, chỉ ở đây. */}
          {r.tvv && <span className="ml-auto text-xs font-medium text-faint">TVV {r.tvv}</span>}
        </div>
        {ls.length || dv || tt ? (
          /* `Bang chat` (BANG-3: một bảng cho cả hệ) — hàng tự vẽ để dòng Đầu vào gộp ô W1 · W2 khi chỉ có W gộp (F09: có W1 / W2 thì tách). 375 (mockup B1): W gộp một cột, không Kỳ vọng. */
          <div className="[&_tbody_tr:last-child>td]:!border-b-0 [&_tbody_tr:last-child>td]:!shadow-none [&_th]:!bg-transparent [&_th]:!text-xs [&_th]:!text-faint max-sm:[&_td]:!px-1 max-sm:[&_th]:!px-1 sm:[&_td]:!px-0 sm:[&_th]:!px-0"><Bang chat deu khung={false} the375={false} ten={t('Điểm theo lượt')} cot={cotLuot} hang={[...ls.slice(0, tt?.sau ?? ls.length).map((h) => ({ h, dv: null, tt: false })), ...(tt ? [{ h: null, dv: null, tt: true }] : []),
              ...ls.slice(tt?.sau ?? ls.length).map((h) => ({ h, dv: null, tt: false })), ...(dv ? [{ h: null, dv, tt: false }] : [])]}
            khoa={(x) => x.h?.id ?? (x.tt ? 'tt' : 'dv')} hangRieng={(x) => {
              const c = new Map(cotLuot.map((k) => [k.key, k]));
              if (x.tt && tt) return (
                <tr>
                  <OBang c={c.get('luot')!}>
                    <span className="whitespace-nowrap">{t('Thi thật')}</span>
                    {tt.ngay && !dienThoai && <small className="block whitespace-nowrap text-xs font-medium text-faint">{ngay(tt.ngay)}</small>}
                  </OBang>
                  {tt.khongThi ? <OBang c={c.get('l')!} colSpan={cotLuot.length - 1}><span className="text-dim">{t('Không thi')}</span></OBang> : <>
                    <OBang c={c.get('l')!}>{o(tt.l, tt.target)}</OBang><OBang c={c.get('r')!}>{o(tt.r, tt.target)}</OBang>
                    {dienThoai ? <OBang c={c.get('w')!}>{o(tt.w, tt.target)}</OBang> : <OBang c={c.get('w1')!} colSpan={2}>{o(tt.w, tt.target)}</OBang>}
                    <OBang c={c.get('s')!}>{o(tt.s, tt.target)}</OBang><OBang c={c.get('ovr')!}>{o(tt.ovr, tt.target)}</OBang>
                    {!dienThoai && <OBang c={c.get('kv')!}>{tt.target != null ? fmtBand(tt.target) : '–'}</OBang>}
                  </>}
                </tr>
              );
              /* N195: ô W theo `oWDauVao` — W1 · W2 › W gộp › Grammar ở chỗ W khi không có W. */
              const oW = oWDauVao(dv), dvTam = dv ? soDauVao(r).du : undefined;
              const chuW = oW.kieu === 'w12' ? fmtBand(dv!.writing) : oW.kieu === 'w' ? fmtBand(oW.w) : oW.kieu === 'grammar' ? `Grammar ${oW.chu}` : fmtBand(null);
              if (!x.h) return (
                <tr>
                  <OBang c={c.get('luot')!}><span className="whitespace-nowrap">{t('Đầu vào')}</span></OBang>
                  <OBang c={c.get('l')!}>{fmtBand(dv!.listening)}</OBang><OBang c={c.get('r')!}>{fmtBand(dv!.reading)}</OBang>
                  {dienThoai ? <OBang c={c.get('w')!}>{oW.kieu === 'grammar' ? <span title={chuW}>G {oW.chu}</span> : chuW}</OBang>
                    : oW.kieu === 'w12' ? <><OBang c={c.get('w1')!}>{fmtBand(oW.w1)}</OBang><OBang c={c.get('w2')!}>{fmtBand(oW.w2)}</OBang></>
                    : <OBang c={c.get('w1')!} colSpan={2}>{chuW}</OBang>}
                  <OBang c={c.get('s')!}>{fmtBand(dv!.speaking)}</OBang><OBang c={c.get('ovr')!}>{fmtBand(soDauVao(r).v)}{dvTam && <span className="dong2" title={t('{du} kỹ năng', { du: dvTam })}>{dvTam}</span>}</OBang>
                  {!dienThoai && <OBang c={c.get('kv')!}>–</OBang>}
                </tr>
              );
              const h = x.h;
              return (
                <tr className={h.id === ls[0]?.id ? 'font-bold' : ''}>
                  {cotLuot.map((k) => {
                    if (k.key === 'luot') return (
                      <OBang key={k.key} c={k}>
                        <Link className={`link whitespace-nowrap ${h.id === ls[0]?.id ? 'font-bold' : 'font-normal'}`} to={duongDotTest({ id: h.id, kind: h.kind, classId })}>{h.kind === 'mt0' ? t('Đầu vào') : dich(h.label)}{dienThoai ? '' : ' ›'}</Link>
                        {/* Mã tuần như mọi màn (`W2 SEP`) — bỏ năm của mã kỳ. N264 (PR-43b): MT0 = "Đầu vào ›" + "MT0 · W5 OCT" (hai dòng — cột Lượt hẹp, không đè cột L). */}
                        {h.periodCode && !dienThoai && <small className="block whitespace-nowrap text-xs font-medium text-faint">{h.kind === 'mt0' ? 'MT0 · ' : ''}{h.periodCode.replace(/ \d{4}$/, '')}</small>}
                      </OBang>
                    );
                    if (k.key === 'kv') return <OBang key={k.key} c={k}>{h.kind === 'mt0' ? null : h.expectation != null ? fmtBand(h.expectation) : '–'}</OBang>;   // N264: dòng Đầu vào · MT0 Kỳ vọng trống
                    /* N539 ㉔: MT thiếu kỹ năng — số tạm + "3/4" (cột hẹp, đủ chữ ở title), không so Kỳ vọng. */
                    const tam = k.key === 'ovr' && h.overall == null && !h.khongDuBoMon ? overallTam({ ...h.bands, writing: h.writing }) : null;
                    if (tam) return <OBang key={k.key} c={k}><span title={t('{du} kỹ năng', { du: tam.du })}><ODiem kieu="gon" so={fmtBand(tam.v)} phu={tam.du} /></span></OBang>;
                    if (k.key === 'ovr' || k.key === 'w') return <OBang key={k.key} c={k}>{(k.key === 'w' && h.writing == null && oHuyVang(h, 'writing')) || o(k.key === 'ovr' ? h.overall : h.writing, h.expectation)}</OBang>;
                    const s = BAND[k.key as Kn] as EntrySkill;
                    const d = dongTieuChi(s, h.tieuChi?.[s]);
                    const v = h.bands?.[s] ?? null;
                    const hv = v === null ? oHuyVang(h, s) : null;
                    if (hv) return <OBang key={k.key} c={k}>{hv}</OBang>;
                    /* N120 (chủ SP 02/12): ô điểm MT bấm mở CÙNG hộp chấm (sửa / chỉ xem + Dịch nhận xét); tiêu chí vẫn hiện khi rê. */
                    const so = v != null && (h.kind === 'mock' || h.kind === 'mt0')
                      ? <NutDiemMt attemptId={h.id} skill={s} nhan={`${h.kind === 'mt0' ? tenMt0DauVao() : dich(h.label)} · ${NHAN_KN[k.key as Kn]} ${fmtBand(v)}`}>{o(v, h.expectation)}</NutDiemMt> : null;
                    return <OBang key={k.key} c={k}><TheTieuChi dong={d ? [{ nhan: NHAN_KN[k.key as Kn], d, band: v }] : []}>{so ?? (d ? <span tabIndex={0} className="rounded px-0.5">{o(v, h.expectation)}</span> : o(v, h.expectation))}</TheTieuChi></OBang>;
                  })}
                </tr>
              );
            }} /></div>
        ) : <p className="m-0 text-sm text-dim">{t('Chưa có điểm.')}</p>}
        {toi && <span><span className={TAG} style={{ borderColor: 'var(--line-strong)' }}>{t('Lượt tới')} <b>{toi}</b></span></span>}
      </section>
      <section className={KHOI} aria-label={t('Kỹ năng')}>
        <h3 className={MUC_H}>{t('Kỹ năng')}</h3>
        <div className="grid grid-cols-5 gap-2 max-sm:gap-1">
          {KN.map((k) => {
            const s = BAND[k];
            const [moi, truoc] = [ls[0]?.bands?.[s] ?? null, ls[1] ? ls[1].bands?.[s] ?? null : diemDv(k)];
            const coCase = caseKn(ca, k);
            return (
              <button key={k} type="button" aria-pressed={kn === k} onClick={() => onKn(k)}
                className={`grid gap-1 rounded-lg border px-2.5 py-2 text-left max-sm:justify-items-center max-sm:px-1 max-sm:py-1.5 ${kn === k ? 'bg-[color:var(--accent-soft)] [border-color:var(--accent)]' : 'bg-[color:var(--surface)] [border-color:var(--line)] hover:[border-color:var(--accent)]'}`}>
                <span className={`text-[13px] font-bold ${quaHan.has(k) ? 'text-late' : 'text-slate-100'}`}>{NHAN_KN[k]}{quaHan.has(k) && <span className="sr-only"> · {t('quá hạn')}</span>}</span>
                <span className="text-[14px] font-bold tabular-nums">{truoc !== null && moi !== null && <span className="max-sm:hidden">{fmtBand(truoc)} → </span>}{o(moi, ls[0]?.expectation)}</span>
                <span className={`text-xs max-sm:hidden ${quaHan.has(k) ? 'font-semibold text-late' : 'text-dim'}`}>{coCase.length ? (coCase.some((c) => c.interventionCount > 0) ? t('Có Case · có PA') : t('Có Case')) : t('Không Case')}</span>
              </button>
            );
          })}
        </div>
        {kn && <TomTatKn r={r} kn={kn} ca={caseKn(ca, kn)[0] ?? null} ds={ds} diemDv={diemDv(kn)} coTheBaoCase={coTheBaoCase} onChiTiet={onChiTiet} onThemCase={onThemCase} />}
        {!kn && <NutHoSoEm id={r.id} xemHoSo={r.xemHoSo} ds={ds} coTheBaoCase={coTheBaoCase} onThemCase={onThemCase} />}
      </section>
    </div>
  );
}

/**
 * HSL-MO-RONG (chủ SP 02/12): em chưa chọn kỹ năng / môn (không Case, không trượt kỳ vọng, chưa có điểm) — vẫn có lối "Hồ sơ HV ›" (+ "+ Case" theo quyền),
 * cùng nút, cùng chỗ (mép phải dưới thẻ kỹ năng) như tóm tắt kỹ năng. Dùng chung FT `MoRongEm` + lớp thường `MoRongThuong`.
 */
export function NutHoSoEm({ id, xemHoSo, ds, coTheBaoCase, onThemCase }: {
  id: number; /** GV-CU-BO-TRO [XM-2]: `false` = người xem không mở được hồ sơ em (403) — không link. */ xemHoSo?: boolean;
  ds: NguCanhDs; coTheBaoCase: boolean; onThemCase: () => void;
}) {
  const NUT = 'btn h-8 px-2.5 text-[13px] max-sm:h-11 max-sm:flex-1';
  if (xemHoSo === false && !coTheBaoCase) return null;
  return (
    <div className="flex justify-end gap-2 border-t pt-3 max-sm:w-full" style={{ borderColor: 'var(--line)' }}>
      {/* Chủ SP 02/12: một nút nổi — "Hồ sơ HV ›" là nút chính (như "Xem chi tiết" ở tóm tắt kỹ năng), "+ Case" nút thường. */}
      {xemHoSo !== false && <Link className={`${NUT} btn-primary no-underline`} to={duongHoSoHocVien(id)} state={{ ds }}>{t('Hồ sơ HV ›')}</Link>}
      {coTheBaoCase && <button type="button" className={NUT} onClick={onThemCase}>+ Case</button>}
    </div>
  );
}

/**
 * TÓM TẮT MỘT KỸ NĂNG (mockup U03 A1 / C1 / C4): tên kỹ năng · phụ trách · "Hồ sơ HV ›" · "Xem chi tiết" (panel Case) hoặc "+ Case" (kỹ năng không Case,
 * theo quyền) · dòng tiêu chí lượt mới nhất (W / S có tiêu chí) · 3 cột: Điểm (chuỗi lượt, kỳ vọng) · Case · PA · Kết quả PA (nhãn + tuần, chưa có "–").
 * Hạn ghi tiếp không ghi ở đây — đã ở Việc của tôi / Công việc (chủ SP 03/11 vòng 2). Lỗi tải chỉ trong vùng này + Thử lại.
 */
function TomTatKn({ r, kn, ca, ds, diemDv, coTheBaoCase, onChiTiet, onThemCase }: {
  r: Hang; kn: Kn; ca: CaseLop | null; ds: NguCanhDs; diemDv: number | null; coTheBaoCase: boolean; onChiTiet: (caseId: number, kn: Kn) => void; onThemCase: () => void;
}) {
  const { homNay } = useNgayNghiepVu();
  const ct = useApi<CaseDetail>(ca ? `/cases/${ca.id}` : null, [ca?.id]);
  const s = BAND[kn] as EntrySkill;
  const ls = [...(r.history as Moc[])].reverse();   // cũ → mới
  const moi = ls[ls.length - 1];
  const tc = moi ? dongTieuChi(s, moi.tieuChi?.[s]) : null;
  const pa = (ct.data?.interventions ?? []).filter((x: any) => dangChay(x) && !(x.laPaDoi && (x.approvalState === 'pending' || x.approvalState === 'declined')));
  const kqPa = [...(ct.data?.followups ?? [])].filter((f: any) => f.outcome).sort((a: any, b: any) => (b.observedOn ?? '').localeCompare(a.observedOn ?? ''))[0];
  const NH = 'text-xs font-medium text-faint';
  const NUT = 'btn h-8 px-2.5 text-[13px] max-sm:h-11 max-sm:flex-1';
  return (
    <div className="grid gap-3 border-t pt-3" style={{ borderColor: 'var(--line)' }}>
      <div className="flex flex-wrap items-center gap-2.5">
        <h4 className="m-0 text-[14px] font-bold text-slate-100">{dich(CASE_CATEGORY_LABEL[s as keyof typeof CASE_CATEGORY_LABEL] ?? s)}</h4>
        {ca?.ownerName && <span className={TAG} style={{ borderColor: 'var(--line-strong)' }}>{t('phụ trách')} <b>{ca.ownerName}</b></span>}
        <span className="ml-auto flex gap-2 max-sm:ml-0 max-sm:w-full">
          {/* Một nút nổi (chủ SP 02/12): có Case → "Xem chi tiết" chính; không Case → "Hồ sơ HV ›" chính, "+ Case" thường. */}
          {r.xemHoSo !== false && <Link className={`${NUT} ${ca ? '' : 'btn-primary '}no-underline`} to={duongHoSoHocVien(r.id)} state={{ ds }}>{t('Hồ sơ HV ›')}</Link>}
          {ca ? <button type="button" className={`${NUT} btn-primary`} onClick={() => onChiTiet(ca.id, kn)}>{t('Xem chi tiết')}</button>
            : coTheBaoCase && <button type="button" className={NUT} onClick={onThemCase}>+ Case</button>}
        </span>
      </div>
      {tc && moi && (
        /* Mockup `.tc`: nhãn mờ / số đậm trắng, các tiêu chí cách 14 px, không dấu "·". */
        <div className="flex flex-wrap items-baseline gap-x-3.5 gap-y-1 rounded-lg bg-[color:var(--surface-2)] px-3 py-2 text-sm font-medium tabular-nums text-dim [&_b]:font-bold [&_b]:text-slate-100">
          <span className="mr-0.5 text-[13px] font-bold text-slate-100">{dich(moi.label)}</span>
          {tc.map(([k, v]) => <span key={k}>{k} <b>{v}</b></span>)}
          {moi.bands?.[s] != null && <span>→ <b>{fmtBand(moi.bands[s])}</b></span>}
        </div>
      )}
      {/* PR-51 (K9): Case · PA rộng hơn Kết quả PA (chip + mã tuần) — tên Case "MTn · Speaking dưới kỳ vọng" một dòng ở 1280. */}
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1.2fr)_minmax(0,0.8fr)] max-sm:gap-2.5">
        <div className="grid content-start gap-1">
          <span className={NH}>{t('Điểm')}</span>
          <div className="flex flex-nowrap items-center gap-1">
            {[...(diemDv !== null && ls.length < 3 ? [{ k: 'dv', nhan: t('Đầu vào'), v: diemDv, kv: null as number | null }] : []),
              ...ls.map((h) => ({ k: String(h.id), nhan: dich(h.label), v: h.bands?.[s] ?? null, kv: h.expectation ?? null }))].map((m, i, a) => (
              <Fragment key={m.k}>
                {i > 0 && <span aria-hidden className="text-[13px] text-faint">→</span>}
                <span className={`grid min-w-[52px] justify-items-center gap-px rounded-lg border px-2 py-1 ${i === a.length - 1 ? 'bg-[color:var(--surface-2)] [border-color:var(--line-strong)]' : '[border-color:var(--line)]'}`}>
                  <span className="whitespace-nowrap text-xs font-medium text-faint">{m.nhan}</span>
                  <b className="text-base font-bold tabular-nums">{m.k === 'dv' ? fmtBand(m.v) : <ODiem kieu="gon" so={m.v == null ? null : fmtBand(m.v)} kq={soKyVong(m.v, m.kv)} />}</b>
                </span>
              </Fragment>
            ))}
          </div>
          {moi?.expectation != null && <span className="text-[13px] text-dim">{t('kỳ vọng {x}', { x: fmtBand(moi.expectation) })}</span>}
        </div>
        <div className="grid content-start gap-1">
          <span className={NH}>{t('Case · PA')}</span>
          {!ca ? <span className="text-[14px] font-semibold text-dim">{t('Không có Case')}</span> : (
            <>
              {/* Mockup `.ba-cot`: giá trị = nguyên nhân chính (600 15 trắng); chưa tải / không có → tên Case. */}
              <span className="text-[14px] font-semibold text-slate-100">{dich(ct.data?.issues.find((i: any) => i.role === 'primary')?.label ?? ca.title).replace(' - ', ' · ')}</span>
              {ca.tam ? <span className="text-[13px] text-dim">{dich(ct.data?.trangThaiV4?.chu ?? '')}</span>
                : ca.detectedAt && <span className="text-[13px] text-dim">{t('Case mở {tuan}', { tuan: tuanLich(ca.detectedAt, homNay) })}</span>}
              {ct.error ? null : !ct.data ? <Skeleton rows={1} /> : pa.length ? pa.slice(0, 2).map((iv: any) => (
                <Fragment key={iv.id}>
                  <span className="mt-1 text-[14px] font-semibold text-slate-100">{tenKhac(iv) ?? dich(INTERVENTION_KIND_LABEL[iv.kind as keyof typeof INTERVENTION_KIND_LABEL] ?? iv.kind)}</span>
                  <span className="text-[13px] text-dim">{ttPa({ ...iv, choXacNhan: iv.awaitingConfirmation, pendingApproval: iv.approvalState === 'pending' })}</span>
                </Fragment>
              )) : <span className="mt-1 text-[13px] text-dim">{t('Chưa có PA')}</span>}
            </>
          )}
        </div>
        <div className="grid content-start gap-1">
          <span className={NH}>{t('Kết quả PA')}</span>
          {kqPa ? (
            <span className="flex flex-wrap items-center gap-1.5">
              <NhanKetPa tone={OUTCOME_TONE[kqPa.outcome] ?? 'muted'}>{dich(outcomeLabelFor(kqPa.outcome))}</NhanKetPa>
              {kqPa.observedOn && <span className="text-[13px] text-dim">{tuanLich(kqPa.observedOn, homNay)}</span>}
            </span>
          ) : <span className="text-[13px] text-dim">–</span>}
        </div>
      </div>
      {ct.error && (
        <div role="alert" className="flex flex-wrap items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm bg-bad-bg border-bad-line">
          <span aria-hidden className="text-bad">⚠</span><span><b className="text-bad">{t('Chưa tải được chi tiết Case.')}</b> {t('Bảng vẫn dùng được.')}</span>
          <button type="button" className="btn btn-sm ml-auto" onClick={ct.reload}>{t('Thử lại')}</button>
        </div>
      )}
    </div>
  );
}

/** Chip lọc của thẻ bảng hồ sơ lớp (FT · lớp thường): "Tất cả 18" — số đậm. */
export function ChipLoc({ chon, so, onBam, children }: { chon: boolean; so: number; onBam: () => void; children: ReactNode }) {
  return (
    <button type="button" data-khong-che="" aria-pressed={chon} onClick={onBam}
      className={`relative h-8 whitespace-nowrap rounded-lg border px-3 text-[13px] max-sm:h-10 max-sm:after:absolute max-sm:after:inset-x-0 max-sm:after:-inset-y-0.5 max-sm:after:content-[''] ${chon ? CHIP_CHON : CHIP_THUONG}`}>
      {children} <span className="font-bold tabular-nums">{so}</span>
    </button>
  );
}

export { TenEm, NgaySinh, bamHang } from './TenEm.tsx';

/**
 * Kết quả lượt của em: SOS (thay "Chưa đạt" — không hai badge) · ✓ Đạt · Chưa đủ điểm · Chưa thi; em KCK / đã kết thúc giữ kết luận cũ (`KetLuan`).
 * Kỹ năng hụt không ghi trên chip: Tổng hợp có cột Case, Mock Test có cột điểm (hộp "Vì sao SOS" vẫn đếm kỹ năng).
 */
export function OKetQua({ r, h, kq }: { r: Hang; h: Moc | null; kq: ReturnType<typeof ketQua> }) {
  if (kq === 'sos') return <ChipSos {...chipSosTuKetQua(r.standing ?? null)!} ten={r.fullName} hienKyNang={false} />;
  /* MAU-THONG-NHAT (chủ SP 05/11, mới hơn U03 xám): Đạt (không biết vượt) xanh dương. */
  if (kq === 'dat') return <span className="whitespace-nowrap font-semibold text-kq-bang"><span aria-hidden>{'✓ '}</span>{t('Đạt')}</span>;
  if (kq === 'thieu') {
    const mt0 = !r.standing?.attemptLabel && (r.history as Moc[])[0]?.kind === 'mt0';
    /* N264 (PR-43b): chỉ có MT0 → "mới có điểm Đầu vào · MT0" thay "chưa có lượt Test có điểm". */
    const ly = mt0 ? t('mới có điểm {ten}', { ten: tenMt0DauVao() }) : lyDoChuaDu(r.standing ?? null);
    return <span className="whitespace-nowrap text-dim" title={ly ?? undefined}>{r.standing?.attemptLabel || (h && !mt0) ? t('Chưa đủ điểm') : t('Chưa thi')}</span>;
  }
  if (r.kckDuoi) return <ChipDuoiKck />;
  return <KetLuan row={r} cotMocTrong={!h} />;
}

/** Mã MT bấm được (mở phiếu tại chỗ) ở Tổng hợp và Mock Test. */
export const NUT_MT = 'link cursor-pointer appearance-none whitespace-nowrap border-0 bg-transparent p-0 text-left text-[length:inherit]';
type PhieuCua = { hv: number; id: number; ten: string };
/** Phiếu MT của dòng Tổng hợp: MT đang quyết định kết luận. */
const phieuCua = (r: Hang): PhieuCua | null => { const h = mocCua(r); return h && h.kind !== 'mt0' ? { hv: r.id, id: h.id, ten: `${r.fullName} · ${dich(h.label)}` } : null; };

/** Ô Kết quả của Tổng hợp: kết luận, dưới là MT của kết luận đó và các MT khác còn thiếu điểm. */
function OKetQuaTong({ r, kq, onMo }: { r: Hang; kq: ReturnType<typeof ketQua>; /** Mở phiếu MT tại chỗ. */ onMo: (p: PhieuCua) => void }) {
  const h = mocCua(r), thieu = r.timeline.filter((x) => x.thieu?.length && x.id !== h?.id).map((x) => dich(x.kindLabel));
  return (
    <span className="grid justify-items-start gap-0.5">
      <OKetQua r={r} h={h} kq={kq} />
      {((h && h.kind !== 'mt0') || thieu.length > 0) && (
        <span className="text-[13px] leading-[18px] text-dim">
          {h && h.kind !== 'mt0' && <button type="button" aria-haspopup="dialog" aria-label={`${dich(h.label)} · ${r.fullName}`} className={NUT_MT} onClick={() => onMo(phieuCua(r)!)}>{dich(h.label)}</button>}
          {thieu.length > 0 && <>{h && h.kind !== 'mt0' && ' · '}{t('thiếu điểm {ds}', { ds: thieu.join(', ') })}</>}
        </span>
      )}
    </span>
  );
}

/** PR-85 khung ① (unslop 20/12): ⋯ ở dòng bảng luôn thấy, không khung (vùng bấm 44 px ở điện thoại giữ). */
const NUT_BA_TRAN = "relative inline-grid place-items-center h-7 min-w-7 px-1 rounded-md border-0 bg-transparent text-[16px] font-semibold leading-none text-dim hover:bg-[var(--nut-hover)] hover:text-slate-100 bam cursor-pointer after:absolute after:-inset-[9px] after:content-[''] sm:after:hidden";

/** Ngày thi — chữ 13 px (BANG-EM-GON, không chip): "Thi **dd/mm**" (đã chốt) · Đã thi · "Dự kiến **MM/YYYY**" (P5); chưa có lịch → "—" nhạt (Đ6). */
function OLichThi({ l, homNay, the }: { l?: LichThi; homNay: string; the?: boolean }) {
  /* Thẻ 375: không vẽ "—" lẻ cạnh chip Kết quả — chỉ còn tên đọc màn. */
  if ((!l || l.trangThai === 'chua-co') && the) return <span className="sr-only">{t('Chưa có lịch')}</span>;
  if (!l || l.trangThai === 'chua-co') return <span className="text-faint" title={t('Chưa có lịch')}><span aria-hidden>–</span><span className="sr-only">{t('Chưa có lịch')}</span></span>;
  /* PR-85 khung ① (unslop 20/12): không chip — đã chốt "Thi dd/mm"; dự kiến chỉ tháng, chữ mờ ("Dự kiến" cho trình đọc màn). */
  if (l.trangThai === 'da-chot-ngay' && l.ngay) return <span className="whitespace-nowrap text-[13px]">{t('Thi')} <b className="font-semibold tabular-nums">{ngay(l.ngay)}</b></span>;
  if (l.trangThai === 'da-thi') return <span className="whitespace-nowrap text-[13px] text-dim">{t('Đã thi')}</span>;
  return <span className="whitespace-nowrap text-[13px] tabular-nums text-dim" title={l.tuan ? tuanLich(l.tuan, homNay) : undefined}><span className="sr-only">{t('Dự kiến')} </span>{nhanThang(l.thang!)}</span>;
}

