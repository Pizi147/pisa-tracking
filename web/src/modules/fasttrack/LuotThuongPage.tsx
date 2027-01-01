/**
 * HỒ SƠ MỘT LƯỢT TEST LỚP THƯỜNG (HSL-LT, M4 PR 3 — khung `thiet-ke/v7/ho-so-luot-test.html` "A · lớp thường", 375): `/luot-test/:id`.
 *
 * Cùng khung với hồ sơ lượt FT (`MockDetailPage`): đầu hồ sơ · tóm tắt (% tổng · kết quả · Còn lại) · bảng môn (bấm dòng mở Nhận xét |
 * Case & phương án + Lịch sử môn) · Lịch sử lượt. Khác FT: môn theo chương trình lớp (FOU L · R · G+V · P), điểm = số câu đúng / tổng + %,
 * "Đạt từ" ngưỡng lớp (không Target / kỳ vọng / Overall / S Ex), vắng = dấu "-" tự dời môn sang tuần sau (C08).
 * KHÔNG CÓ LUẬT THỨ HAI: dữ liệu là đúng MỘT dòng của bảng điểm lớp (`GET /regular/attempts/:id`), ô điểm / "-" / nhận xét / ⋯ là chính các thành
 * phần của lưới lớp thường (`ODiemThuong`, `useLuuThuong`, `thaoTacKyNang`, `HopThaoTacMt`), Case / PA là khối của hồ sơ HV (`CaseLuotKn`).
 * N603 (Đợt 83d): cùng thân vẽ trong phiếu tại chỗ (`panel`, `PhieuTaiCho`): các cột của bảng môn xếp dọc như phiếu Mock Test, hộp con thay ruột phiếu.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useApi } from '../../lib/useApi.ts';
import { api, invalidate } from '../../lib/api.ts';
import { useSession } from '../../lib/session.tsx';
import { cuonOnDinh } from '../../lib/cuonOnDinh.ts';
import { useToast } from '../../ui/Toast.tsx';
import { ErrorState, Info as Tag, LoiTaiNho, Skeleton, Status } from '../../ui/ui.tsx';
import { NutLuat } from '../../ui/NutLuat.tsx';
import { MenuDong } from '../../ui/MenuDong.tsx';
import { guiHuyDiem } from '../cham/huyDiem.ts';
import { DuongVe } from '../../ui/ThanhTruocSau.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { useManHinh } from '../../ui/TheDong.tsx';
import { ChuDich } from '../../ui/ChuDich.tsx';
import { OTrong, BadgeHan, O_CHIP_XUONG_DONG } from '../../ui/Nhan.tsx';
import { NhanGt } from '../../ui/NhanGt.tsx';
import { lopMuc } from '../../ui/TyLe.tsx';
import { NganCase } from '../students/NganCaseLuoi.tsx';
import { TenCase, type CaseCard, type SkillBoardRow } from '../cases/SkillBoard.tsx';
import { KetQua, diemThuongLucMo, mucCua, mucThaoTacO, neoCuaO, oThuong, useLuuThuong, type ThuongSheet } from '../cham/LuoiThuong.tsx';
import { DauO, VIEN_LOI } from '../cham/LuoiFT.tsx';
import { NganLichSuBai } from '../cham/NganLichSuBai.tsx';
import { HopThaoTacMt, THAO_TAC_CO_HOP } from './HopThaoTacMt.tsx';
import { ODiemThuong, datPhanTram, laTrungChu, lyDoChiDoc } from './ScoreEntry.tsx';
import { ONhanXet } from './NhanXet.tsx';
import { QuayLaiPanel, boChuRoi } from '../../ui/KhungPanel.tsx';
import { MoTrenHoSo } from '../../lib/phieuTest.tsx';
import { KhungPhieu, type PanelPhieu } from './KhungPhieu.tsx';
import { CaseLuotKn } from './CaseLuotKn.tsx';
import { dongLuot, type LichSuCase } from './DongThoiGianLuot.tsx';
import { ChonDot, ConLaiLuot, Info, LichSuGon, LopLucTest, MuiMoDong, NUT_BA_CHAM_DONG, VungMoKn, dongKhoiPhucVang, tenNguoiLam, viecCaseLuot, type ViecConLai } from './PhieuMt.tsx';
import { attemptHref, fmtDate } from '../../lib/format.ts';
import { O_TRONG, chuPhanTram,
  CHU_THAO_TAC, CHU_THEM_PA, NAV_RONG, duongDotTest, duongNhapDiemCu, moDiemLopCu, ngay, tenMon, tenMonNgan, thaoTacKyNang, trangCha, trangThaiTT, tuanDaQua, tuanLich,
  vaiXemHocVien, type ThaoTac,
} from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';

type Dong = ThuongSheet['rows'][number];
type NguonLs = Parameters<typeof dongLuot>[0];
/** `GET /regular/attempts/:id` (`regularAttemptDetail`): đầu bảng điểm lớp + đúng một dòng + lịch sử. */
type ChiTiet = Omit<ThuongSheet, 'rows'> & {
  dong: Dong; cycleId: number | null; lichSuCase: LichSuCase[];
  lopHienTai: { id: number; code: string } | null; xemLop: number[];
  /** LUOT-TEN-GV: GV môn được phân công của lớp lúc Test (null = chưa phân công). */
  nguoiLam?: Record<string, string | null>;
  huy: { lyDo: string | null; ai: string | null; khi: string } | null;
  canCancel: boolean;
  /** LUOT-KHOI-PHUC: lượt đã huỷ — `chan` = câu lý do + bước tiếp khi không khôi phục được (cùng câu máy chủ chặn); null = chưa huỷ. */
  khoiPhuc?: { chan: string | null } | null;
  history: NguonLs['history']; scoreHistory: NguonLs['scoreHistory'];
};
type DotCuaHv = Parameters<typeof ChonDot>[0]['ds'][number];
/* Như `ROW_GRID` của FT, cột Môn rộng hơn (tên môn chương trình dài: "Grammar + Vocabulary" không xuống dòng). Chuỗi viết nguyên để Tailwind sinh lớp. */
const LUOI_MON = 'grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1.5 md:grid-cols-[12rem_9.5rem_7.5rem_150px_minmax(8rem,1fr)_minmax(8rem,1fr)_12rem] md:items-center';
type MoNgan = { caseId: number; paId?: number; viec?: 'ghi-ket-qua' | 'xac-nhan' | 'xac-nhan-pa' };

export default function LuotThuongPage() {
  const id = Number(useParams().id), navigate = useNavigate(), [thamSo] = useSearchParams();
  return <LuotThuong id={id} kn={thamSo.get('kn')} onDoiLuot={(x, studentId) => navigate(attemptHref({ ...x, studentId }), { replace: true })} />;
}

export function LuotThuong({ id, kn: knUrl, onDoiLuot, panel }: { id: number; /** `?kn=`: môn mở sẵn. */ kn: string | null; onDoiLuot: (r: DotCuaHv, studentId: number) => void; panel?: PanelPhieu }) {
  const { session } = useSession();
  const { data, loading, error, reload: taiLai } = useApi<ChiTiet>(id ? `/regular/attempts/${id}` : null);
  /* Khối Case / PA = thẻ của bảng kỹ năng hồ sơ HV, đúng lộ trình của lượt — chỉ gọi khi lượt có Case. */
  const bang = useApi<{ rows: SkillBoardRow[] }>(data?.dong.cases.length
    ? `/students/${data.dong.studentId}/skill-board${data.cycleId ? `?cycleId=${data.cycleId}` : ''}` : null);
  /* Sau mọi thao tác: trang lượt + bảng Case cùng tải lại — Còn lại, cột Case, hai lịch sử đổi cùng lúc. */
  /* Rà ngoài 01 B7: như hồ sơ Mock — danh sách đợt lỗi thì tải lại chung gọi lại nó. */
  const taiPhieu = () => { taiLai(); if (bang.data) bang.reload(); if (dsDot.error) dsDot.reload(); };
  const reload = () => { taiPhieu(); panel?.onDoi(); };
  const ct = data?.programme.code ?? null;
  const luu = useLuuThuong(id, taiPhieu, ct, data?.dong.studentName);   // lưu điểm tự làm mới lớp (`duongLopLuu`)
  const dsDot = useApi<{ rows: DotCuaHv[] }>(data ? `/attempts?studentId=${data.dong.studentId}` : null);
  const { homNay } = useNgayNghiepVu();
  const chiDoc = !!vaiXemHocVien(session?.roles);
  const hep = useManHinh('(max-width: 767px)');
  const toast = useToast();
  const [moKn, setMoKn] = useState<string | null>(null);
  const [formPa, setFormPa] = useState<number | null>(null);
  const [ngan, setNgan] = useState<MoNgan | null>(null);
  const [hop, setHop] = useState<{ t: ThaoTac; k: string } | null>(null);
  const [lichSuMon, setLichSuMon] = useState<string | null>(null);
  /* LUOT-KHOI-PHUC: đang gửi khôi phục lượt (khoá nút) · vừa khôi phục (dải "Đã khôi phục · Điểm trước khi huỷ xem ở Lịch sử"). */
  const [khoiPhucLuot, setKhoiPhucLuot] = useState<'dang' | 'xong' | null>(null);
  /* `?kn=` (hồ sơ HV › bảng Test, Công việc): mở sẵn dòng môn + cuộn tới, một lần khi dữ liệu có. Lượt không có môn đó → không cuộn, không lỗi. */
  useEffect(() => {
    if (!data || !knUrl || !data.dong.skillSchedule.some((s) => s.skill === knUrl)) return undefined;
    setMoKn(knUrl);
    return cuonOnDinh(() => document.getElementById(`kn-${knUrl}`), null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!data, knUrl]);

  /* Lượt FT / MT0 mở nhầm đường này (máy chủ 404) → hồ sơ Mock; nó tự chuyển tiếp lượt không phải FT, nên không vòng. */
  if ((error as { status?: number } | null)?.status === 404) return <Navigate to={duongDotTest({ id })} replace />;
  if (error) { const l = <ErrorState trang={!panel} message={error.message} hint={error.hint} status={error.status} onRetry={taiPhieu} />; return panel ? <KhungPhieu panel={panel}><div className="pt-3">{l}</div></KhungPhieu> : l; }
  if (data && !panel) return <MoTrenHoSo hv={data.dong.studentId} />;
  if (loading || !data) return panel ? <KhungPhieu panel={panel}><div className="pt-3"><Skeleton rows={10} /></div></KhungPhieu> : <Skeleton rows={10} />;

  const d = data;
  const r = d.dong;
  const huy = r.status === 'cancelled';
  const theCase = new Map((bang.data?.rows ?? []).flatMap((x) => x.cases).filter((c) => r.cases.some((x) => x.id === c.id)).map((c) => [c.id, c]));
  /** Mở dòng môn + cuộn tới + focus đúng chỗ của việc (Còn lại). */
  const denDong = (k: string, chon?: string) => {
    setMoKn(k);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const el = document.getElementById(`kn-${k}`);
      el?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      if (chon) document.querySelector<HTMLElement>(`#kn-${k} ${chon}, #vung-${k} ${chon}`)?.focus({ preventScroll: true });
    }));
  };
  /* Mở, gập dòng khác gỡ Case đang mở trong dòng cũ: còn chữ thì hỏi. */
  const moDong = (k: string, chon?: string) => (moKn === k ? denDong(k, chon) : boChuRoi(() => denDong(k, chon)));
  const thaoTac = (k: string) => thaoTacMon(d, k, homNay);
  const conLai = huy ? [] : conLaiThuong(d, homNay, theCase, chiDoc, thaoTac, {
    moDong, themPa: (k, caseId) => boChuRoi(() => { setFormPa(caseId); denDong(k); }), moCase: (caseId, viec, paId) => setNgan({ caseId, viec, paId }),
  });
  const tuanThi = tuanLuot(r, ct, homNay);
  const nhapDiemLop = r.skillSchedule.some((s) => s.canEdit) && !huy
    ? duongNhapDiemCu(String(d.class.id), new URLSearchParams({ kind: r.kind }), moDiemLopCu(session?.nav ?? NAV_RONG)) : null;
  /* NHAP-DIEM-b: Huỷ điểm / Khôi phục một bấm (Hoàn tác 10 s) — như ⋯ ô của bảng điểm lớp. */
  const huyDiem = (k: string, huy: boolean) => void guiHuyDiem(toast, { attemptId: r.attemptId, skill: k, mon: tenMonNgan(ct, k), tenHv: r.studentName, huy, onDone: reload });
  /* LUOT-KHOI-PHUC: khôi phục cả lượt đã huỷ — cùng đường `reopenAttempt` với FT (quyền ATTEMPT_CANCEL); bị chặn → câu máy chủ (lý do + bước tiếp). */
  const khoiPhucCaLuot = async () => {
    if (khoiPhucLuot === 'dang') return;
    setKhoiPhucLuot('dang');
    try {
      await api.post(`/attempts/${r.attemptId}/reopen`, {});
      invalidate('/regular'); invalidate('/classes'); invalidate('/attempts'); invalidate('/students'); invalidate('/my-work');
      setKhoiPhucLuot('xong');
      reload();
    } catch (e: any) { setKhoiPhucLuot(null); toast.push('error', e.message); }
  };

  const lich = !tuanThi.length ? t('Chưa chốt tuần') : tuanThi.length === 1 ? <span className="tabular-nums">{tuanThi[0].tuan}</span> : (
    /* Nhiều tuần: nhóm theo tuần, tuần sớm trước — "W3 AUG R, G+V, P · W3 SEP L"; mỗi nhóm không xuống dòng giữa chừng. */
    <span className="inline-flex flex-wrap gap-x-2 gap-y-0.5">
      {tuanThi.map((n, i) => (
        <span key={n.tuan} className="whitespace-nowrap tabular-nums">
          {i > 0 && <span aria-hidden className="mr-2 font-normal text-slate-600">·</span>}
          {n.tuan} <span className="text-xs font-medium text-slate-500">{n.mon.join(', ')}</span>
        </span>
      ))}
    </span>
  );
  const chonDot = (
    <>
      {(dsDot.data?.rows.length ?? 0) > 1 ? (
        <ChonDot doan={!!panel} hienTai={r.attemptId} ds={dsDot.data?.rows ?? []} homNay={homNay} onChon={(x) => (panel ? boChuRoi(() => onDoiLuot(x, r.studentId)) : onDoiLuot(x, r.studentId))} />
      ) : !panel && <span className="text-[14px] font-semibold text-slate-200">{r.kindLabel}</span>}
      {dsDot.error && !dsDot.data && <LoiTaiNho chu={t('Không tải được các đợt khác.')} onRetry={dsDot.reload} className="" />}
    </>
  );
  const nutNhapLop = nhapDiemLop && <Link className="btn min-h-[44px] no-underline sm:min-h-0" to={nhapDiemLop}>{t('Nhập điểm lớp ›')}</Link>;
  /* Chỉ khi đủ môn (`tyLeTong`); chưa đủ → "chờ G+V, P" (khung) thay dấu "—" to. */
  const soTong = r.result.tyLeTong != null
    /* AUDIT-1611 A2-09 (G12): màu kết quả tô chính con số, "✗" trước số khi dưới ngưỡng và có môn chưa đạt (N613: đủ ngưỡng mà trượt môn thì chip "3/4 môn đạt" nói) — không lặp chip "52%" bên cạnh. */
    ? <span className={`${panel ? 'text-[26px]' : 'text-xl'} font-bold leading-none tabular-nums ${lopMuc(mucCua(r, r.result.tyLeTong)) || 'text-slate-100'}`}>
      {(r.result.failedCount ?? 0) > 0 && r.result.tyLeTong < r.result.passThreshold && <span className="text-kq-duoi" aria-label={t('Chưa đạt')}>✗ </span>}{chuPhanTram(r.result.tyLeTong * 100)}</span>
    : <span className="text-sm text-slate-400">{huy ? O_TRONG : r.result.required === 0 && r.result.daHuy?.length ? t('đã huỷ')
      : t('chờ {x}', { x: r.result.skills.filter((x) => x.outcome === 'missing').map((x) => tenMonNgan(ct, x.skill)).join(', ') })}</span>;
  /* LG-9b (chủ SP 15/11 "Tính trên môn còn lại"): có môn đã huỷ → % tính trên các môn còn lại, ghi rõ. */
  const trenMon = !huy && !!r.result.daHuy?.length && r.result.required > 0
    ? t('trên {n} môn · {x} đã huỷ', { n: r.result.required, x: r.result.daHuy.map((k) => tenMonNgan(ct, k)).join(', ') }) : null;
  const ketQua = huy ? <Status kind="idle">{t('Đã huỷ')}</Status> : <KetQua row={r} sheet={{ ...d, rows: [r] }} anTyLe />;

  const than = (
    /* `key`: sang HV / bài khác thì ô nhập dựng lại, chữ chưa lưu không nằm lại ở ô của bài kia (như phiếu MT). */
    <div key={r.attemptId} className={panel ? 'space-y-4 pt-4' : 'page space-y-4'}>
      {/* Lượt đã huỷ (em chuyển lớp, bảo lưu…): dải mảnh nói lý do · ai · ngày; mọi ô khoá (máy chủ `canEdit`). */}
      {huy && (
        <div role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-3 py-2 text-sm" style={{ borderColor: 'var(--line-strong)' }}>
          <span className="font-semibold text-slate-100">{t('Đã huỷ')}</span>
          <span className="min-w-0 break-words text-slate-400">{[d.huy?.lyDo, d.huy?.ai, d.huy ? fmtDate(d.huy.khi) : null].filter(Boolean).join(' · ')}</span>
          {/* LUOT-KHOI-PHUC (luật "không khoá cứng"): người có quyền → nút; bị chặn → câu lý do + bước tiếp; còn lại → ai khôi phục được (như FT). */}
          {!d.canCancel ? <span className="text-xs text-slate-500 sm:ml-auto">{t('Chỉ Head khôi phục được lượt đã huỷ.')}</span>
            : d.khoiPhuc?.chan ? <span className="min-w-0 break-words text-xs text-slate-400 sm:ml-auto">{dich(d.khoiPhuc.chan)}</span>
            : (
              <button type="button" className="btn btn-sm min-h-[44px] sm:ml-auto sm:min-h-0" disabled={khoiPhucLuot === 'dang'} onClick={() => void khoiPhucCaLuot()}>
                {khoiPhucLuot === 'dang' ? t('Đang khôi phục…') : t('Khôi phục {x}', { x: r.kindLabel })}
              </button>
            )}
        </div>
      )}
      {!huy && khoiPhucLuot === 'xong' && (
        <div role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-3 py-2 text-sm" style={{ borderColor: 'var(--line-strong)' }}>
          <span className="font-semibold text-slate-100">✓ {t('Đã khôi phục {mt}', { mt: r.kindLabel })}</span>
          <button type="button" className="link border-0 bg-transparent p-0 text-sm max-sm:min-h-[44px] sm:ml-auto"
            onClick={() => {
              const ls = document.getElementById('lich-su');
              ls?.querySelector('details')?.setAttribute('open', '');   // mở sẵn Lịch sử lượt, không chỉ cuộn tới dòng thu gọn
              ls?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
            }}>
            {t('Xem Lịch sử')}
          </button>
        </div>
      )}

      {panel ? (
        /* Khung v75 như phiếu MT: bài + thao tác một hàng; % tổng · Đạt từ · kết quả một hàng, không thẻ. */
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 empty:hidden">{chonDot}{nutNhapLop && <span className="ml-auto">{nutNhapLop}</span>}</div>
          <div role="group" aria-label={t('Tóm tắt lượt')} className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <span className="text-dim">{t('% tổng')}</span>{soTong}
            {trenMon && <span className="text-dim">{trenMon}</span>}
            {d.passThreshold > 0 && <span className="text-dim">{t('Đạt từ')} <b className="font-semibold tabular-nums text-slate-100">{chuPhanTram(d.passThreshold * 100)}</b></span>}
            {(huy || r.result.scored > 0 || r.overdue || r.chip || !!r.result.daHuy?.length) && ketQua}
          </div>
        </>
      ) : <>
      {/* ① ĐẦU HỒ SƠ — ai (link hồ sơ HV) · lượt nào · lớp lúc Test · lịch · Đạt từ; "Nhập điểm lớp ›" bên phải. */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <DuongVe cha={trangCha('luot', { studentId: r.studentId, tenHv: r.studentName })} ten={`${r.kindLabel} · ${r.studentName}`} chiTiet={d.class.code} />
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <h1 className="m-0 min-w-0 break-words text-xl font-bold text-slate-100">
              <span className="sr-only">{t('Hồ sơ lượt Test ·')} </span>
              <Link to={`/hoc-vien/${r.studentId}`} className="text-inherit max-sm:inline-flex max-sm:min-h-[44px] max-sm:items-center di-trang" title={t('Hồ sơ học viên')}>
                {r.studentName}
              </Link>
            </h1>
            <span className="inline-flex items-center gap-2">
              {chonDot}
              <NutLuat label={t('Thông tin lượt Test')}>
                <dl className="m-0 grid gap-2">
                  <Info label={t('Chương trình')}>{d.programme.name}</Info>
                  {d.class.branchName && <Info label={t('Chi nhánh')}>{d.class.branchName}</Info>}
                </dl>
              </NutLuat>
            </span>
          </div>
          <div className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1.5">
            <NhanGt n={t('Lớp lúc Test')} g={<LopLucTest lop={d.class} nay={d.lopHienTai} xem={d.xemLop} />} />
            <NhanGt n={t('Lịch')} g={lich} />
            {d.passThreshold > 0 && <NhanGt n={t('Đạt từ')} g={<span className="tabular-nums">{chuPhanTram(d.passThreshold * 100)}</span>} />}
          </div>
        </div>
        {nutNhapLop}
      </div>

      {/* ② TÓM TẮT — % tổng (đủ môn) · kết quả (cùng ô Kết quả của bảng điểm lớp) · Còn lại. */}
      <section aria-label={t('Tóm tắt lượt')} className="card flex flex-wrap items-start gap-x-8 gap-y-3 px-4 py-3">
        <div className="min-w-0">
          <span className="block text-xs font-medium text-slate-400">{t('% tổng')}</span>
          <span className="mt-1 block">{soTong}</span>
          {trenMon && <span className="mt-1 block text-xs text-slate-400">{trenMon}</span>}
        </div>
        <div className="min-w-0 sm:pt-4">{ketQua}</div>
        <ConLaiLuot ds={conLai} />
      </section>
      </>}

      {/* ③ BẢNG MÔN — một dòng một môn; bấm dòng mở vùng Nhận xét | Case & phương án + Lịch sử môn ngay dưới. */}
      <section aria-label={t('Kết quả theo môn')} className={panel ? '' : 'card overflow-hidden p-0'}>
        <div role="table" className={panel ? 'mt-luoi-pn' : undefined} aria-label={t('Kết quả theo môn')}>
          <div role="row" className={panel ? 'sr-only' : `${LUOI_MON} hidden px-3 py-2 text-[12px] font-semibold text-slate-500 md:grid`}>
            {/* aria-colindex: ô Điểm đứng trước ô Lịch trong DOM (thẻ 375) — trình đọc màn vẫn ghép đúng tên cột. */}
            <div role="columnheader" aria-colindex={1}>{t('Môn')}</div>
            <div role="columnheader" aria-colindex={2}>{t('Lịch')}</div>
            <div role="columnheader" aria-colindex={3}>{t('Điểm')}</div>
            <div role="columnheader" aria-colindex={4}>{t('Trạng thái')}</div>
            <div role="columnheader" aria-colindex={5}>{t('Nhận xét')}</div>
            <div role="columnheader" aria-colindex={6}>Case</div>
            <div role="columnheader" aria-colindex={7}><span className="sr-only">{t('Thao tác')}</span></div>
          </div>
          {d.programme.skills.filter((k) => r.skillSchedule.some((s) => s.skill === k)).map((k) => (
            <DongMon key={k} trongPanel={!!panel} d={d} k={k} homNay={homNay} chiDoc={chiDoc} hep={hep} luu={luu} mo={moKn === k} thaoTac={thaoTac(k)}
              caseChu={(() => { const c = r.cases.find((x) => x.skill === k); const the = c && theCase.get(c.id); return the ? dich(the.trangThaiV4.chu) : null; })()}
              onMo={() => boChuRoi(() => setMoKn((x) => (x === k ? null : k)))}
              onThaoTac={(x) => (x === 'huy-diem' || x === 'khoi-phuc-diem' ? huyDiem(k, x === 'huy-diem') : setHop({ t: x, k }))}
              onLichSu={() => setLichSuMon(k)}
              vungCase={(
                <>
                  <CaseLuotKn cards={r.cases.filter((c) => c.skill === k).map((c) => theCase.get(c.id)).filter((x): x is CaseCard => !!x)}
                    studentId={r.studentId} chiDoc={chiDoc || huy} form={formPa} onForm={setFormPa}
                    onMoCase={(caseId, o) => setNgan({ caseId, paId: o?.paId, viec: o?.viec === 'them-pa' ? undefined : o?.viec })} onDoi={reload} />
                  {/* Case chưa có thẻ ở bảng kỹ năng (đang tải / lộ trình khác): vẫn mở được Ngăn Case. */}
                  {r.cases.filter((c) => c.skill === k && !theCase.has(c.id)).map((c) => (
                    <button key={c.id} type="button" className="link mt-1 block border-0 bg-transparent p-0 text-left text-xs font-semibold max-sm:min-h-[44px]" onClick={() => setNgan({ caseId: c.id })}>
                      <TenCase c={{ title: `Case ${tenMon(ct, k)}`, tenSos: null }} />
                    </button>
                  ))}
                </>
              )} />
          ))}
        </div>
      </section>

      {/* ④ LỊCH SỬ — GD-11c (mockup ⑦ C2): MỘT khối "Lịch sử · n" cuối trang, mỗi dòng ghi tên môn; "Lịch sử chi tiết" mở nhật ký các ô.
          ⋯ "Lịch sử" của từng môn (ngăn lịch sử một bài, như ⋯ ô của lưới) giữ. */}
      <div id="lich-su">
        <LichSuGon tieuDe={t('Lịch sử')} dong={dongLuot({ history: d.history, scoreHistory: d.scoreHistory, lichSuCase: d.lichSuCase, ct, homNay })} the
          chiTiet={{ dong2: [r.studentName, r.kindLabel, d.class.code], id: r.attemptId }} />
      </div>
    </div>
  );
  const dongCon = () => { setNgan(null); setHop(null); setLichSuMon(null); };
  const hopCon = (
    <>
      {ngan && (
        <NganCase caseId={ngan.caseId} paId={ngan.paId} viec={ngan.viec} hocVien={r.studentName} lop={d.class.code}
          onClose={() => { setNgan(null); reload(); }} onChanged={reload} />
      )}
      {hop && (
        <HopThaoTacMt key={`${hop.t}:${hop.k}`} thaoTac={hop.t} attemptId={r.attemptId} skill={hop.k} ct={ct} laThuong quanLy={d.canPlan} gvcn={!!d.laGvcn}
          neo={neoCuaO(document.getElementById(`kn-${hop.k}`)?.querySelector('[data-kn]'))}
          row={{ periodId: null, weekStart: r.skillSchedule.find((s) => s.skill === hop.k)?.weekStart ?? null, deadline: r.skillSchedule.find((s) => s.skill === hop.k)?.deadline ?? null, vangRa: r.skillSchedule.find((s) => s.skill === hop.k)?.vangRa,
            diemLucMo: diemThuongLucMo(r.result.skills.find((s) => s.skill === hop.k)) }}
          onClose={() => setHop(null)} onDone={reload} />
      )}
      {lichSuMon && <NganLichSuBai attemptId={r.attemptId} skill={lichSuMon} ct={ct} tenHv={r.studentName} onClose={() => setLichSuMon(null)} />}
    </>
  );
  if (!panel) return <>{than}{hopCon}</>;
  return (
    <>
      <KhungPhieu panel={panel} con={!!ngan || !!hop || !!lichSuMon} hv={{ id: r.studentId, ten: r.studentName }} bai={r.kindLabel}
        dong2={[<LopLucTest key="lop" lop={d.class} nay={d.lopHienTai} xem={d.xemLop} />, d.programme.name, lich]}>{than}</KhungPhieu>
      <QuayLaiPanel.Provider value={{ nhan: `${r.studentName} · ${r.kindLabel}`, giu: true, onClick: dongCon }}>{hopCon}</QuayLaiPanel.Provider>
    </>
  );
}

/** Tuần thi của lượt, nhóm theo tuần, tuần sớm trước (môn trong nhóm theo thứ tự bảng). Tuần đang xếp của từng môn (môn dời bằng "-": tuần gốc gạch ở cột Lịch). */
function tuanLuot(r: Dong, ct: string | null, homNay: string): { tuan: string; mon: string[] }[] {
  const nhom: { tuan: string; ws: string; mon: string[] }[] = [];
  for (const s of r.skillSchedule) {
    if (!s.weekStart) continue;
    const cu = nhom.find((n) => n.ws === s.weekStart);
    if (cu) cu.mon.push(tenMonNgan(ct, s.skill)); else nhom.push({ tuan: tuanLich(s.weekStart, homNay), ws: s.weekStart, mon: [tenMonNgan(ct, s.skill)] });
  }
  return nhom.sort((a, b) => a.ws.localeCompare(b.ws));
}

/** Nút chính + menu ⋯ của một môn — cùng `thaoTacKyNang` (laFt = false) với menu ⋯ ô của bảng điểm lớp; nhập / sửa điểm làm ngay trong ô nên không lặp. */
function thaoTacMon(d: ChiTiet, k: string, homNay: string): { chinh: ThaoTac | null; menu: ThaoTac[] } {
  const s = d.dong.skillSchedule.find((x) => x.skill === k);
  if (d.dong.status === 'cancelled' || !s) return { chinh: null, menu: [] };
  const coDiem = (d.dong.result.skills.find((x) => x.skill === k)?.score ?? null) !== null;
  const tt = trangThaiTT({ batBuoc: true, tuanBatDau: s.weekStart ?? null, coDiem, sit: s.sitStatus ?? null, choDuyet: false, lichSu: false, homNay, huyQuaHan: s.huyQuaHan });
  const tat = thaoTacKyNang(tt, { nhapDiem: s.canEdit, quanLy: d.canPlan, gvcn: !!d.laGvcn, laFt: false, dotHoanTat: !!d.dong.hoanTat, doiLich: s.doiLich, quaTuan: tuanDaQua(s.weekStart, homNay),
    han: d.han, diemHuy: !!s.diemHuy, diem: d.diem, chuaCham: s.huyQuaHan });   // RA-2511 (N57): cờ máy chủ theo lớp
  const chinh = tat.chinh && THAO_TAC_CO_HOP.includes(tat.chinh) ? tat.chinh : null;
  return { chinh, menu: tat.menu };
}

/**
 * "CÒN LẠI" CỦA LƯỢT LỚP THƯỜNG — chỉ gom việc máy chủ đã có: môn tới tuần mà chưa có điểm (cùng `oThuong().trong` với ô cần nhập của lưới),
 * môn vắng chờ xếp lại, môn đã dời bằng "-" chưa làm bài, việc tiếp của Case (cùng `viecCaseLuot` với FT / Công việc). Việc của người xem =
 * nút (mở dòng + focus ô / nút); việc người khác chỉ đọc. Lớp thường không có nhận xét bắt buộc (N8) nên không có việc nhận xét.
 */
function conLaiThuong(d: ChiTiet, homNay: string, theCase: Map<number, CaseCard>, chiDoc: boolean, thaoTac: (k: string) => { chinh: ThaoTac | null }, mo: {
  moDong: (k: string, chon?: string) => void; themPa: (k: string, caseId: number) => void;
  moCase: (caseId: number, viec?: 'ghi-ket-qua' | 'xac-nhan' | 'xac-nhan-pa', paId?: number) => void;
}): ViecConLai[] {
  const ct = d.programme.code;
  const r = d.dong;
  const ds: ViecConLai[] = [];
  for (const k of d.programme.skills) {
    const s = r.skillSchedule.find((x) => x.skill === k);
    if (!s) continue;
    const { cell, trong, quaHan } = oThuong(r, k, homNay);
    const n = tenMonNgan(ct, k);
    const cua = (viec: string, chon: string | null, ai?: string | null) => ds.push({ khoa: `${k}:${viec}`, nhan: n, viec, ai, quaHan, mo: chon !== null && !chiDoc ? () => mo.moDong(k, chon) : undefined });
    if (cell.diem !== null || s.khongDuThi) continue;
    if (s.progress === 'absent') {
      const chinh = thaoTac(k).chinh;
      cua(CHU_THAO_TAC['doi-lich'], chinh === 'doi-lich' ? '[data-chinh]' : null);   // N38 L5: bài vắng (dữ liệu cũ) → Dời
    } else if (trong) cua(CHU_THAO_TAC['nhap-diem'], 'input');
    else if (s.progress === 'due' || s.progress === 'sat') cua(t('Chờ điểm'), null, tenNguoiLam(d.nguoiLam, [k]));
    else if (s.progress === 'upcoming' && s.noShow && s.weekStart) cua(t('Làm bài {tuan}', { tuan: tuanLich(s.weekStart, homNay) }), null, tenNguoiLam(d.nguoiLam, [k]));
  }
  for (const c of r.cases) {
    const the = theCase.get(c.id);
    const v = viecCaseLuot({ id: c.id, tam: the?.trangThaiV4.k === 'tam' }, the, `Case ${tenMonNgan(ct, c.skill)}`, homNay, chiDoc,
      { themPa: the?.viecTiep?.chu === CHU_THEM_PA ? () => mo.themPa(c.skill, c.id) : null, moCase: mo.moCase });
    if (v) ds.push(v);
  }
  return ds;
}

/**
 * MỘT DÒNG MÔN (khung "A · lớp thường"): Môn · Lịch (gốc gạch → tuần mới khi "-" dời) · Điểm (ô của bảng điểm lớp: số câu đúng / tổng, "-" = vắng,
 * sửa có lý do) + % · Trạng thái + hạn · Nhận xét có / chưa · Case · nút chính + ⋯ (+ "Lịch sử" như ⋯ ô của lưới). Bấm khoảng trống mở vùng.
 */
function DongMon({ trongPanel, d, k, homNay, chiDoc, hep, luu, mo, thaoTac, caseChu, onMo, onThaoTac, onLichSu, vungCase }: {
  /** Phiếu tại chỗ: cột xếp dọc cạnh ô điểm, hiện luôn chữ nhận xét (như `BangKetQuaLuot`). */ trongPanel: boolean;
  d: ChiTiet; k: string; homNay: string; chiDoc: boolean; hep: boolean; luu: ReturnType<typeof useLuuThuong>;
  mo: boolean; thaoTac: { chinh: ThaoTac | null; menu: ThaoTac[] };
  /** Dòng phụ cột Case: trạng thái Case đại diện của môn (thẻ hồ sơ HV — `trangThaiV4`), cùng chữ với khối Case. */
  caseChu: string | null;
  onMo: () => void; onThaoTac: (x: ThaoTac) => void; onLichSu: () => void; vungCase: ReactNode;
}) {
  const r = d.dong;
  const ct = d.programme.code;
  const { s, canEdit, dung, chuDung, quaHan, cell } = oThuong(r, k, homNay);
  if (!s) return null;
  const huy = r.status === 'cancelled';
  const ten = tenMon(ct, k);
  const vang = s.noShow && s.movedFromStart && s.weekStart && s.movedFromStart !== s.weekStart;
  const coDiem = cell.diem !== null;
  /* Một dòng trạng thái: như dòng phụ của bảng điểm lớp một kỹ năng (`DongThuongMot`), thêm hạn khi môn còn nợ. */
  const tt: { chu: string; kind: 'done' | 'idle' | 'doing' | 'waiting'; title?: string } = coDiem ? { chu: t('Đã có điểm'), kind: 'done' }
    : s.khongDuThi ? { chu: t('Đã huỷ'), kind: 'idle', title: t('Đã huỷ · không thi') }
    : dung ? { chu: chuDung!, kind: s.progress === 'absent' ? 'waiting' : 'idle' }
    : s.progress === 'upcoming' ? { chu: trongPanel ? t('Chưa thi') : t('Làm bài {tuan}', { tuan: s.weekStart ? tuanLich(s.weekStart, homNay) : O_TRONG }), kind: 'waiting' }
    : { chu: t('Chờ điểm'), kind: 'doing' };
  const han = !coDiem && !dung && !s.khongDuThi && s.deadline ? (quaHan ?? (trongPanel ? ngay(s.deadline, homNay) : t('hạn {ngay}', { ngay: ngay(s.deadline, homNay) }))) : null;
  const cs = r.cases.filter((c) => c.skill === k);
  const nguoiNhap = (s as { nguoiNhap?: string | null }).nguoiNhap ?? null;
  const bamDong = (e: React.MouseEvent) => { if (!(e.target as HTMLElement).closest('button, a, input, select, textarea, [role="dialog"], [role="menu"]')) onMo(); };
  const nhanXetDuoc = !huy && (s.nhanXetDuoc ?? canEdit);
  const mucO = chiDoc || huy ? [] : mucThaoTacO(thaoTac.menu, s, coDiem, homNay, onThaoTac, () => void luu.dau(k, false));
  /* Đợt 24b (14): `DauO` mặc định neo tuyệt đối vào ô bảng; hàng này là lưới, không neo được → đứng cạnh ô, sau ô để ô không xê dịch. */
  const cungTuan = trongPanel && !!s.weekStart && !vang && !dongKhoiPhucVang(d.history, k, homNay)
    && r.skillSchedule.every((x) => !x.weekStart || x.weekStart === s.weekStart);   // N608: cả bài một tuần thì tuần đã nằm ở đầu phiếu
  const gonLich = cungTuan && coDiem;
  const tuanO = s.weekStart ? (
    <span className="tabular-nums">
      {/* N383 (sửa N204 ①): chỉ in tuần thi thật; thi bù vì vắng thì dòng phụ ghi "vắng". */}
      <span className="whitespace-nowrap font-semibold text-slate-200">{tuanLich(s.weekStart, homNay)}</span>
      {vang ? <span className="block text-xs text-slate-500">{t('vắng')}</span>
        : dongKhoiPhucVang(d.history, k, homNay) && <span className="block text-xs text-slate-500">{dongKhoiPhucVang(d.history, k, homNay)}</span>}
    </span>
  ) : <Tag pending>{t('Chưa xếp tuần')}</Tag>;
  /* ⋯ cùng hàng Nhận xét · Case ở điện thoại; màn rộng là cột cuối (md:contents). Phiếu: cột riêng bên phải. */
  const act = (
    <div role="cell" aria-colindex={7} data-cot="act" className="ml-auto flex flex-wrap items-center gap-1.5 md:col-start-7 md:row-start-1 md:ml-0 md:justify-end">
      {thaoTac.chinh && !chiDoc && (
        <button type="button" data-chinh className="btn btn-sm btn-primary min-h-[44px] max-md:flex-1 max-md:justify-center sm:min-h-0" onClick={() => onThaoTac(thaoTac.chinh!)}>{CHU_THAO_TAC[thaoTac.chinh]}</button>
      )}
      {!trongPanel && !thaoTac.chinh && !chiDoc && !canEdit && !huy && (
        <span className="text-xs text-slate-500" title={lyDoChiDoc({ required: true, luotHuy: huy })}>{t('Chỉ xem')}</span>
      )}
      <MenuDong nhan={t('Thao tác khác · {skillLabel}', { skillLabel: ten })} lopNut={NUT_BA_CHAM_DONG} muc={[
        ...mucO,
        { key: 'lich-su', nhan: t('Lịch sử'), onChon: onLichSu, keTruoc: mucO.length > 0 },
      ]} />
    </div>
  );
  const dauO = <DauO lon tt={luu.o[k]} loi={luu.loi[k]} onLuuLai={() => luu.luuLai(k)} />;
  return (
    <div className={`border-t ${mo ? 'bg-white/[0.025]' : ''}`} style={{ borderColor: 'var(--line)' }}>
      <div id={`kn-${k}`} role="row" onClick={bamDong} className={`${trongPanel ? 'mt-dong' : `${LUOI_MON} px-3`} cursor-pointer scroll-mt-4 py-2.5`}>
        <div role="cell" aria-colindex={1} data-cot="ten" className="min-w-0">
          <button type="button" aria-expanded={mo} aria-controls={mo ? `vung-${k}` : undefined} onClick={onMo}
            className="inline-flex min-h-[44px] items-center gap-2 border-0 bg-transparent p-0 text-left text-[14px] font-bold text-slate-100 sm:min-h-0">
            <MuiMoDong mo={mo} />{trongPanel ? <span>{ten}<small className="block text-[13px] font-normal leading-[18px] text-dim">{tenNguoiLam(d.nguoiLam, [k])}</small></span> : ten}
          </button>
        </div>
        <div role="cell" aria-colindex={3} data-cot="diem" className={`justify-self-end md:col-start-3 md:row-start-1 md:justify-self-start ${luu.o[k] === 'loi' ? `rounded-md ${VIEN_LOI}` : ''}`} data-kn={k}>
          <span className="inline-flex flex-col items-end gap-0.5 md:items-start">
            <span className="inline-flex flex-wrap items-center gap-1">
              {hep && dauO}
              {(dung && !(s.huyQuaHan && canEdit)) || (trongPanel && cell.diem === null && !cell.dau && (!canEdit || chiDoc)) ? <OTrong /> : (
                <ODiemThuong lon={hep} tongLaySan cell={cell} tongCot={null} canEdit={canEdit && !chiDoc} tenMon={ten} tenHv={r.studentName}
                  onSave={(p, o) => luu.luu(k, p, o)} onDau={(bat, ht, mo) => luu.dau(k, bat, ht, mo)} onLoiNhap={(x) => luu.loiNhap(k, x)} />
              )}
              {!hep && dauO}
            </span>
            {/* Kết quả bằng chữ, không chỉ màu (G12): "✗ Chưa đạt · 25%" — ô cỡ lớn (375) tự có "Chưa đạt · 25%" dưới hai số. */}
            {coDiem && !hep && datPhanTram(cell.ketQua, cell.tiLe) && (
              <span className={`text-xs tabular-nums ${lopMuc(cell.muc) || 'text-slate-400'}`}>
                {cell.ketQua === 'fail' ? '✗ ' : '✓ '}{datPhanTram(cell.ketQua, cell.tiLe)}
              </span>
            )}
          </span>
        </div>
        <div data-nhom="lich" data-trong={gonLich || undefined} data-mot={(!s.nhanXet && !cs.length) || undefined} className="col-span-2 flex flex-wrap items-center gap-x-3 gap-y-1 md:contents">
          {!trongPanel && <div role="cell" aria-colindex={2} className="text-sm md:col-start-2 md:row-start-1">{tuanO}</div>}
          <div role="cell" aria-colindex={4} data-cot="tt" className={`min-w-0 max-md:flex max-md:flex-wrap max-md:items-center max-md:gap-x-2 max-md:gap-y-1 md:col-start-4 md:row-start-1 md:space-y-1 ${O_CHIP_XUONG_DONG}`}>
            <Status kind={tt.kind} title={tt.title}>{tt.chu}</Status>
            {trongPanel && !cungTuan && <div className="mt-tuan">{tuanO}</div>}
            {/* Quá hạn: đỏ khi là việc của người xem; việc người khác chữ mờ (cùng màu chip "Còn lại" của người khác). */}
            {han && (quaHan && canEdit && !chiDoc ? <div><BadgeHan muc="qua">{han}</BadgeHan></div> : <div className="text-xs text-slate-400">{han}</div>)}
            {/* LUOT-TEN-GV: môn còn nợ mà người xem không nhập được — tên GV môn (khung "Chờ điểm · hạn …" + tên). */}
            {!trongPanel && !coDiem && !dung && !s.khongDuThi && !huy && !(canEdit && !chiDoc) && <div className="text-xs text-slate-500">{tenNguoiLam(d.nguoiLam, [k])}</div>}
          </div>
        </div>
        <div data-nhom="nx" className="col-span-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm md:contents">
          <div role="cell" aria-colindex={5} data-cot="nx" data-trong={!s.nhanXet || undefined} className="min-w-0 md:col-start-5 md:row-start-1">
            {s.nhanXet ? <span className="text-slate-300">{trongPanel ? <span className="line-clamp-2 whitespace-pre-line">{s.nhanXet}</span> : [t('Có'), nguoiNhap].filter(Boolean).join(' · ')}</span>
              /* N8: lớp thường không bắt buộc nhận xét — chữ mờ, không màu nhắc như FT (V15). */
              : coDiem ? <span className="text-slate-500">{t('Chưa nhận xét')}</span> : <span className="text-slate-500 max-md:hidden">{O_TRONG}</span>}
          </div>
          <div role="cell" aria-colindex={6} data-cot="case" data-trong={!cs.length || undefined} className="min-w-0 md:col-start-6 md:row-start-1">
            {!cs.length ? <span className="text-slate-500 max-md:hidden">{O_TRONG}</span> : (
              <span className="flex min-w-0 flex-col">
                <b className="text-slate-100">Case {tenMonNgan(ct, k)}{cs.length > 1 && <span className="font-normal text-slate-400"> +{cs.length - 1}</span>}</b>
                {caseChu && <span className="text-xs text-slate-400 max-md:hidden">{caseChu}</span>}
              </span>
            )}
          </div>
          {!trongPanel && act}
        </div>
        {trongPanel && act}
      </div>
      {mo && (
        <VungMoKn doc={trongPanel} id={`vung-${k}`} caseNode={vungCase}
          nhanXet={(
            <section className="min-w-0 space-y-3">
              <h2 className="m-0 text-sm font-semibold text-slate-200">{t('Nhận xét')} {ten}</h2>
              {nhanXetDuoc ? (
                <ONhanXet nhan={t('Nhận xét')} phu={nguoiNhap ? t('Người nhập điểm: {enteredByName}', { enteredByName: nguoiNhap }) : null} kyNang={k} giaTri={s.nhanXet ?? null}
                  onLuu={(v, mo) => luu.nhanXet(k, v, mo).catch((e) => { if (laTrungChu(e)) throw e; return false; })} />
              ) : s.nhanXet ? (
                <p className="m-0 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-200">
                  <ChuDich chu={s.nhanXet} nguon={{ bang: 'assessment_scores', id: r.attemptId, cot: 'comment', kyNang: k }} />
                </p>
              ) : <p className="m-0 text-xs text-slate-500">{t('Chưa có')}</p>}
            </section>
          )} />
      )}
    </div>
  );
}
