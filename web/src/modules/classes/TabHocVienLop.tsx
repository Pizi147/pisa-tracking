import { useEffect, useState } from 'react';
import { lazyHop } from '../../ui/lazyHop.tsx';
import { Link } from 'react-router-dom';
import { BoLocDoan } from '../../ui/ui.tsx';
import { Nhan } from '../../ui/Nhan.tsx';
import { useApi } from '../../lib/useApi.ts';
import { NoiDungThongTinLop } from './ThongTinLopPanel.tsx';
import { BangHoSoLop } from './BangHoSoLop.tsx';
import { BangMockTest } from './BangMockTest.tsx';
import { BangDiemLopThuong } from './BangDiemLopThuong.tsx';
import { BangKqdrLopFt } from './BangKqdrLopFt.tsx';
import { CuoiKhoaLop } from './CuoiKhoaLop.tsx';
import { TienDoLop } from './TienDoLop.tsx';
import { ThanhChonNhieu, useChonNhieu } from '../students/chonNhieuHocVien.tsx';
import { HopTamDungKetThuc } from '../students/HopTamDungKetThuc.tsx';
import type { HoSoLop } from './DauTrangLop.tsx';
import type { QuyenDong } from './thaoTacDongHocVien.tsx';
import { cacCheDoLop, vaiXemHocVien, type CheDoHocVien, type ViecHangLoat } from '@shared/domain/index.ts';
import { useSession } from '../../lib/session.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { DaiSapChuyen, nhanChuyenCua, type MoBanGiao } from './DaiChuyenLop.tsx';
import { t } from '@shared/i18n/index.ts';
/* TD-NGUOI-2: hộp mở bằng thao tác — mảnh riêng, tải khi mở (`ui/lazyHop.tsx`). */
const ChuyenLopNhieuEm = lazyHop(() => import('../students/ChuyenLopPanel.tsx').then((x) => x.ChuyenLopNhieuEm));
const XemTruocHangLoatPanel = lazyHop(() => import('../students/XemTruocHangLoatPanel.tsx').then((x) => x.XemTruocHangLoatPanel));

/**
 * TAB HỌC VIÊN CỦA HỒ SƠ LỚP: các cách xem ở `cacCheDoLop` (khung v75 màn 8).
 *   Tổng hợp   (khoá URL `diem`) FT: một HV một dòng, không điểm từng kỹ năng · lớp thường: Progress | Final × L R W S,
 *              ô đúng/tổng (10b phương án A) + cột Lộ trình tiếp theo (hướng Quản lý đã chốt)
 *   Mock Test  (Đợt 42b, chỉ lớp FT) điểm từng HV, mở dòng ra MT cũ
 *   Kết quả đầu ra · lớp thường (Đợt 42b, trước là trang con Cuối khoá): `CuoiKhoaLop` ngay trong tab, địa chỉ giữ `?xem=cuoi-khoa[&em=]`.
 *   (Góp ý hàng tuần OV-12g gỡ 24/10 — chủ SP; link cũ `?che-do=gop-y` mở Tổng hợp; dữ liệu cũ: ⋯ › Lịch sử góp ý tuần.)
 *   (Cần hỗ trợ bỏ: FT ở U03 03/11, lớp thường 04/11 — Case xem ở mở rộng dưới hàng em; link cũ của cách xem này mở Tổng hợp.)
 *   Kết quả đầu ra (OV-3c, lớp FT; `?che-do=ket-qua`) KQĐR lớp trước của em vào từ FOU/BE/ELE, chỉ khi còn đợt trong 4 tuần (`dai.kqdrDot`);
 *              hết đợt mà mở URL cũ → cách xem mặc định
 * PR-LUI-b (06/10): Quản lý / Quản trị có nút "Chọn nhiều học viên" ở cách xem Tổng hợp — ô chọn hiện ngay trên danh sách, thanh thao tác dính đáy
 * (Lưu trữ · Kết thúc học · Huỷ chuyển lớp · Bỏ chọn), bấm một việc ra panel xem trước rồi xác nhận.
 */
export type { CheDoHocVien } from '@shared/domain/index.ts';
/** Tên cách xem — cũng là chi tiết của nút "‹ Hồ sơ lớp …" khi đi từ hồ sơ lớp sang hồ sơ khác (PR-OV5b). */
export const CHE_DO_NHAN: Record<CheDoHocVien, string> = {
  diem: t('Tổng hợp'), 'tien-do': t('Tiến độ trên lớp'), 'mock-test': 'Mock Test', 'ket-qua': t('Kết quả đầu ra LT Normal'), 'thong-tin': t('Thông tin lớp'),
};
export function TabHocVienLop({ lop, cheDo: cheDoUrl, daMoKq = false, emMo = null, onDaMoEm = () => {}, moChon, onCheDo, onDoi, onThemHocVien, onBanGiao, onDocBanGiao, tuan = null, onTuan = () => {} }: {
  lop: HoSoLop; cheDo: CheDoHocVien; /** Đợt 61: đã mở Kết quả đầu ra của lớp này (⋯ › Cuối khoá…) → tab đó ở lại tới khi rời trang lớp. */ daMoKq?: boolean; /** `?em=` của Cuối khoá: mở sẵn dòng HV này. */ emMo?: number | null; onDaMoEm?: () => void; moChon?: boolean; onCheDo: (m: CheDoHocVien) => void;
  /** S12: tuần đang xem của cách xem Tiến độ trên lớp (`?tuan=`; null = tuần này). */ tuan?: string | null; onTuan?: (tuan: string | null) => void;
  onDoi: () => void; onThemHocVien: () => void;
  /** Đợt 42b: dải Sắp chuyển và nhãn Mới vào — mở panel Bàn giao (viết) / đọc một phiếu. */ onBanGiao: (o: MoBanGiao) => void; onDocBanGiao: (lenhId: number) => void;
}) {
  /* OV-6b2: lớp liên tục (PET, KET…) — không cách xem Lộ trình tiếp theo. */
  const thuong = lop.programme?.scoringMode === 'ratio';
  const soDot = lop.dai?.kqdrDot ?? 0;
  const { session } = useSession();
  /*
   * OV-10b (mockup vai mục 2, 6): TVV / CX — Tổng hợp (cột Phụ huynh thay Theo dõi) · Lộ trình tiếp theo / KQĐR đã chốt · Thông tin
   * lớp (đọc); Admin — Tổng hợp · Thông tin lớp. QL / GV không đổi.
   */
  const vai = vaiXemHocVien(session?.roles);
  /* KET-QUA-DAU-RA-b: việc QL "Kỳ vọng" mở `?che-do=ket-qua` — có em chưa chốt quá 4 tuần thì 0 đợt vẫn mở được (máy chủ trả em chưa chốt). */
  const cacCheDo = cacCheDoLop({ vai, thuong, coDot: daMoKq || cheDoUrl === 'ket-qua' || (thuong ? !!lop.dai?.loTrinh && !lop.lienTuc : soDot > 0) });
  const cheDo: CheDoHocVien = cacCheDo.includes(cheDoUrl) ? cheDoUrl : 'diem';
  const quyen: QuyenDong = {
    coTheSuaHocVien: !!lop.viewer.coTheSuaHocVien, coTheBaoCase: lop.viewer.canReportCase,
    khongTask: lop.viewer.khongTask, coTheGhiViPham: lop.viewer.canRecordViolation, coTheXuLyYThuc: !!lop.viewer.canManageDiscipline, coTheNhapDiem: lop.viewer.canEnterScores, coTheChuyenTiep: lop.viewer.coTheChuyenTiep,
    theoVai: !!vai, coTheSuaThongTin: !!lop.viewer.coTheSuaThongTin, coTheSuaThem: !!lop.viewer.coTheSuaThem,
    /* F14: Quay lại học (em đã kết thúc) · Xoá — như ⋯ hồ sơ HV (`cycle.edit`); trong phạm vi lớp người xem ra lệnh được. */
    coTheSuaLoTrinh: !!lop.viewer.coTheSuaLoTrinh, coTheNhapThiThat: !!lop.viewer.coTheNhapThiThat, laGvLop: !!lop.viewer.laGvLop,
    /* N143 · N286: Admin, TVV chi nhánh — Chuyển lớp (Huỷ quyết định ở panel), Tạm dừng / Kết thúc (máy chủ `duocChuyenLop`, `coTheTamDung`). */
    coTheChuyenLop: lop.viewer.coTheChuyenLop, coTheTamDung: !!lop.viewer.coTheTamDung,
  };
  const chon = useChonNhieu();
  const { homNay } = useNgayNghiepVu();
  const chuyen = { dai: lop.dai, nhanChuyen: nhanChuyenCua(lop.dai, homNay, onDocBanGiao), sapChuyen: lop.dai && <DaiSapChuyen dai={lop.dai} maLop={lop.code} homNay={homNay} onBanGiao={onBanGiao} onDoc={onDocBanGiao} /> };
  const [viecChon, setViecChon] = useState<{ viec: ViecHangLoat; ids: number[] } | null>(null);
  const [hopTd, setHopTd] = useState<number[] | null>(null);   // P7: hộp Tạm dừng / Kết thúc học · n em
  /* R5.3: lớp FT bỏ "Chuyển tiếp lớp" — chọn nhiều em → "Chuyển lớp…" (cùng panel Chuyển lớp nhiều em, ô lớp có "+ Mở lớp mới…"). */
  const [chuyenNhieu, setChuyenNhieu] = useState<number[] | null>(null);
  /*
   * N143 (chủ SP 06/12 · 07/12): Chọn nhiều hiện khi người xem có ÍT NHẤT một việc hàng loạt; mỗi việc theo cờ riêng, cùng luật máy chủ (`hangLoat.ts` `coQuyenViec`):
   * Chuyển lớp (lớp FT) · Huỷ chuyển lớp = `coTheChuyenLop` (`class.edit` hoặc Admin / TVV chi nhánh) · Tạm dừng / Kết thúc = `coTheTamDung` (`cycle.edit` hoặc
   * Admin chi nhánh) · Xoá = `cycle.edit` (Admin KHÔNG). Chỉ cách xem Tổng hợp; lớp đã kết thúc thì mọi cờ viewer tắt nên không có nút.
   */
  const coQuanLy = lop.viewer.canPlanWeek && !!lop.viewer.canSuaLoTrinh;
  const coChuyen = !thuong && !!lop.viewer.coTheChuyenLop;
  const coHangLoat = coQuanLy || !!lop.viewer.coTheTamDung;
  const coTheChon = (coHangLoat || coChuyen) && cheDo === 'diem';
  /* G4-17: cùng URL với bảng (BangHoSoLop / BangDiemLopThuong) — useApi gộp lần gọi đang bay + bản vừa xem, không thêm request. */
  const roster = useApi<{ id: number; coLenhChuyen?: boolean }[]>(coTheChon ? `/classes/${lop.id}/roster` : null, [lop.id, coTheChon]);
  const coLenh = new Set((roster.data ?? []).filter((r) => r.coLenhChuyen).map((r) => r.id));
  /* `?viec=chuyen-tiep` (lớp FT): bật sẵn chọn nhiều — một lần. */
  useEffect(() => { if (moChon && coTheChon && !chon.bat) chon.batTat(); }, [moChon]); // eslint-disable-line react-hooks/exhaustive-deps
  const doiCheDo = (m: CheDoHocVien) => { if (m !== 'diem') chon.bo(); onCheDo(m); };
  /*
   * V8-HSL (mockup v8, chủ SP duyệt 29/10): Cách xem là nút đoạn liền ĐẦU hàng công cụ của thẻ bảng (Tổng hợp FT: cùng hàng lọc · lượt · Chọn nhiều).
   * "Sửa thông tin" dời sang ⋯ đầu trang › Lớp › Sửa thông tin học viên (cùng panel `SuaCaLopPanel`). Cách xem khác (mockup không vẽ): hàng riêng như cũ.
   */
  /* Chỉ một cách xem (không còn Cần hỗ trợ / chưa có đợt KQĐR) → không vẽ nút đoạn một mục (mockup U03). */
  const cachXem = cacCheDo.length < 2 ? null : (
    <BoLocDoan v8 ariaLabel={t('Cách xem')} value={cheDo} onChange={doiCheDo}
      muc={cacCheDo.map((k) => ({ key: k, nhan: k === 'ket-qua' && thuong ? t('Kết quả đầu ra') : CHE_DO_NHAN[k] }))} />
  );
  const nutChon = coTheChon ? (
    <button type="button" aria-pressed={chon.bat} onClick={chon.batTat}
      className={`btn h-8 px-2.5 text-[13px] max-sm:h-11 ${chon.bat ? 'bg-[color:var(--accent-soft)] text-[color:var(--accent)]' : ''}`}>{chon.bat ? '✓ ' : ''}{t('Chọn nhiều')}</button>
  ) : null;
  const trongThe = cheDo !== 'thong-tin';
  /* HSL-LUU-TRU (chủ SP 10/11): lớp đã kết thúc hiện cả em đã lưu trữ (nhãn "Lưu trữ") — số dòng = "n HV" đầu trang = tab Tổng kết. */
  const daKetThuc = lop.status === 'finished';
  return (
    <div className="space-y-2">
      {!trongThe && (cachXem || nutChon) && (
        <div className="flex flex-wrap items-center justify-between gap-2">{cachXem}{nutChon}</div>
      )}
      {cheDo === 'thong-tin'
        ? (
          <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <section className="card px-4 py-1" aria-label={t('Thông tin lớp')}><NoiDungThongTinLop lop={lop} chiDoc onDone={onDoi} /></section>
            {vai === 'tvv' && <EmCuaToiOLop lop={lop} />}
          </div>
        )
        : cheDo === 'ket-qua'
        ? thuong
          ? <CuoiKhoaLop classId={lop.id} theoVai={!!vai && vai !== 'cx'} emMo={emMo} onDaMoEm={onDaMoEm} cachXem={cachXem} />
          : <BangKqdrLopFt classId={lop.id} cachXem={cachXem} />
        : cheDo === 'mock-test'
        ? <BangMockTest lop={lop} cachXem={cachXem} daKetThuc={daKetThuc} />
        : cheDo === 'tien-do'
        ? <TienDoLop classId={lop.id} ct={lop.programme?.code ?? lop.kind} tuan={tuan} onTuan={onTuan} cachXem={cachXem} daKetThuc={daKetThuc} />
        : thuong
          ? <BangDiemLopThuong {...chuyen} classId={lop.id} maLop={lop.code} quyen={quyen} onDoi={onDoi} onThemHocVien={lop.viewer.canAddStudents ? onThemHocVien : undefined} chon={coTheChon ? chon : undefined}
              chuongTrinh={lop.programme?.code ?? null} moc={lop.programme?.checkpoints ?? null} tenBai={lop.programme?.tenBai} lienTuc={!!lop.lienTuc} khongTest={!!lop.khongCoTest} cachXem={cachXem} nutChon={nutChon} daKetThuc={daKetThuc} />
          : <BangHoSoLop {...chuyen} classId={lop.id} maLop={lop.code} loTrinhLop={lop.route} quyen={quyen} onDoi={onDoi} chon={coTheChon ? chon : undefined}
              onThemHocVien={lop.viewer.canAddStudents ? onThemHocVien : undefined} coThieu={!!lop.viewer.coThieuDiem} cachXem={cachXem} nutChon={nutChon} daKetThuc={daKetThuc} />}
      {coTheChon && (
        <ThanhChonNhieu chon={chon}
          viec={[...(coChuyen ? [{ key: 'chuyen-lop', nhan: t('Chuyển lớp…') }] : []),
            ...(coHangLoat ? [{ key: 'tam-dung-ket-thuc', nhan: t('Tạm dừng / Kết thúc học') }] : []),
            /* G4-17: chỉ khi trong các em đã chọn có em đang có quyết định chuyển lớp chờ (cờ của /roster — cùng URL bảng đã tải, không gọi thêm). */
            ...(lop.viewer.coTheChuyenLop && [...chon.chon].some((id) => coLenh.has(id)) ? [{ key: 'huy-lenh', nhan: t('Huỷ chuyển lớp') }] : []), ...(coQuanLy ? [{ key: 'xoa', nhan: t('Xoá') }] : [])]}
          onViec={(k) => (k === 'chuyen-lop' ? setChuyenNhieu([...chon.chon]) : k === 'tam-dung-ket-thuc' ? setHopTd([...chon.chon]) : setViecChon({ viec: k as ViecHangLoat, ids: [...chon.chon] }))} />
      )}
      {/* P7 (N11, k3): một mục "Tạm dừng / Kết thúc học" thay Lưu trữ + Kết thúc học — cùng hộp một em, thêm số em; lỗi một phần giữ em lỗi trong hộp. */}
      {hopTd && (
        <HopTamDungKetThuc em={hopTd.map((id) => ({ id }))} lop={lop.code} tamDungDuoc onClose={() => setHopTd(null)} onDone={() => { chon.bo(); onDoi(); }} />
      )}
      {chuyenNhieu && <ChuyenLopNhieuEm classId={lop.id} emIds={chuyenNhieu} lop={{ code: lop.code, branchId: lop.branchId }} onClose={() => setChuyenNhieu(null)} onDone={() => { chon.bo(); setChuyenNhieu(null); onDoi(); }} />}
      {viecChon && (
        <XemTruocHangLoatPanel viec={viecChon.viec} ids={viecChon.ids} maLop={lop.code}
          onClose={() => setViecChon(null)} onDone={() => { chon.bo(); setViecChon(null); onDoi(); }} />
      )}
    </div>
  );
}

/**
 * "Ở LỚP NÀY · HỌC VIÊN CỦA TÔI" (OV-10b, mockup vai mục 2) — TVV: số em mình phụ trách trong lớp, SOS · Case mới · Tạm dừng. Cùng nguồn với Học viên &
 * Lớp của TVV (`/hoc-vien-lop/theo-vai`, chip = `chipHocVien`); bấm mở danh sách đã lọc theo lớp.
 */
function EmCuaToiOLop({ lop }: { lop: HoSoLop }) {
  const { data } = useApi<{ rows: { id: number; status: string; lop: { id: number } | null; chuY: { sos?: number; caseMoi?: string[] } | null }[] }>('/hoc-vien-lop/theo-vai');
  if (!data) return null;
  const em = data.rows.filter((r) => r.lop?.id === lop.id);
  const so = (f: (r: (typeof em)[number]) => boolean) => em.filter(f).length;
  return (
    <section aria-label={t('Ở lớp này · học viên của tôi')} className="rounded-khung bg-[color:var(--surface-2)] px-3 py-2.5 text-[13px] text-slate-200">
      <h2 className="m-0 mb-1.5 text-[12px] font-bold  text-slate-400">{t('Ở lớp này · học viên của tôi')}</h2>
      {em.length ? (
        <>
          <p className="m-0 flex flex-wrap items-center gap-x-2 gap-y-1">
            <b className="font-semibold tabular-nums">{t('{n} HV', { n: em.length })}</b>
            <span aria-hidden className="text-slate-500">·</span><Nhan tone="muted">SOS</Nhan><span className="tabular-nums">{so((r) => !!r.chuY?.sos)}</span>
            <span aria-hidden className="text-slate-500">·</span><Nhan tone="muted">{t('Case mới')}</Nhan><span className="tabular-nums">{so((r) => !!r.chuY?.caseMoi?.length)}</span>
            <span aria-hidden className="text-slate-500">·</span><Nhan tone="soon">{t('Tạm dừng')}</Nhan><span className="tabular-nums">{so((r) => r.status === 'inactive')}</span>
          </p>
          <Link to={`/hoc-vien?q=${encodeURIComponent(lop.code)}`} className="link mt-1.5 inline-flex min-h-[44px] items-center sm:min-h-0">{t('Xem từng HV ở Danh sách học sinh')}</Link>
        </>
      ) : <p className="m-0 text-slate-400">{t('Lớp này chưa có học viên nào của bạn.')}</p>}
    </section>
  );
}
