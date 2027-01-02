import { useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../../lib/useApi.ts';
import { ChipSos } from '../../ui/ChipSos.tsx';
import { ApiError, api, invalidate } from '../../lib/api.ts';
import { ErrorState, NutChon, Skeleton } from '../../ui/ui.tsx';
import { DauViecCongViec, GiuNhapViec, KhungPanel, KhungTrongCot, QuayLaiPanel, useBaoDangSua } from '../../ui/KhungPanel.tsx';
import { phimHangTab } from '../../ui/HangTab.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { O_TRONG, FT_CASE_CATEGORIES, HIEN_PH, URGENCY_LABEL, URGENCY_LEVELS, caseTopicsFor, chuPhuHuynh, duongHoSoHocVien, tenMon, tenMonNgan, tuanLich, viewTuMa, type DeadlineKind } from '@shared/domain/index.ts';
import { XemCha, useXem } from '../../lib/quayLai.ts';
import { useSession } from '../../lib/session.tsx';
import { TheoDoiDauViec } from '../../ui/KhoiPtHan.tsx';
import { KhanDongCtx, useKhanViec } from '../../ui/NutKhanDong.tsx';
import { useTheoDoiViec } from '../congViec/theoDoiViec.tsx';
import { ChoHead, FormXinXoaCase, ThanCase, tenCaseHien, type BaoThanCase, type CaseDetail, type DichCase, type ViewCase } from '../cases/CasePanel.tsx';
import { BaoLuuCase, DaiDaXoa, GiaTriSua, gioLuu, type TtLuuCase } from '../cases/TaiCho.tsx';
import { ChipHan, HanViecXong } from '../../ui/Nhan.tsx';
import { MenuDong, type MucMenu } from '../../ui/MenuDong.tsx';
import { NUT_DONG } from '../../ui/KhungPanel.tsx';
import { NhanTamDung } from '../cases/SkillBoard.tsx';
import { ViecVuaLuu, type DaLuuPanel } from '../../ui/KhuonViec.tsx';
import { MenuPaDau } from '../yThuc/CaseSosControls.tsx';
import { MoCaseTaiCho, chuTtCase, cungLoaiPa } from '../congViec/KhoiCasePa.tsx';
import { PanelViec } from '../congViec/PanelViecLuoi.tsx';
import { CaseKhacViec, TrongViecKhac } from '../congViec/CaseKhacViec.tsx';
import { KhoiTuyen } from '../yThuc/KhoiTuyen.tsx';
import { chiXacNhanPa } from '../yThuc/KhoiChonPa.tsx';
import type { Tuyen } from '../yThuc/kieu.ts';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { dich as dichChu, t } from '@shared/i18n/index.ts';

export type { ViewCase };

/**
 * PANEL CASE MỘT TUYẾN (CASE-PA-UI, mockup `thiet-ke/v16/case-pa.html` a–k, chủ SP duyệt 06/11 #1040) — MỌI lối vào (Công việc, HV & Lớp, hồ sơ HV, hồ sơ lớp,
 * Test, Phân tích, Chờ duyệt, chuông, bảng Case) mở CÙNG panel này; `viec` / `paId` chỉ quyết phần nào mở sẵn + cuộn tới (form việc nằm ngay trong thẻ PA /
 * mục — không view riêng, không panel lồng panel). Tải `/cases/{id}` MỘT lần; lưu tại chỗ thay dữ liệu bằng Case máy chủ trả (không tải lại).
 * Trong cột hồ sơ HV (`KhungTrongCot`, N33 ①): cùng thân, không vỏ, không chân.
 */
export type DaXoaCase = { thungRacId: number | null; ten: string; soPa: number };

type MoSos = { attemptId: number; studentId: number; ten: string; nhan: string };
/** Form giữ chữ trên máy (`useNhap`); form khác chỉ nói "chưa lưu". */
const cuonToi = (el: HTMLElement | null) => el?.scrollIntoView({ block: 'center' });
const GIU_NHAP: ReadonlySet<string> = new Set([t('Chọn PA'), t('Xác nhận PA'), t('Kết thúc PA')]);
export function NganCase(p: Omit<Parameters<typeof ThanNganCase>[0], 'onDoiCase' | 'onMoSos'>) {
  /* XM #2660 (mockup v33 e2): chip kỹ năng đổi Case NGAY trong panel; dòng "SOS · Phối hợp ›" (Case không mở từ việc chính) mở việc chính TẠI CHỖ thay nội dung panel,
     "‹ {Case}" về Case — mọi nơi mở Case (hồ sơ HV, hồ sơ lớp, Theo dõi, chuông…) không chuyển trang. Nơi mở đổi `caseId` → bỏ lựa chọn cũ. */
  const [goc, setGoc] = useState(p.caseId);
  const [doi, setDoi] = useState<number | null>(null);
  const [sos, setSos] = useState<MoSos | null>(null);
  const kv = useContext(CaseKhacViec);   // N552: chỉ trang Công việc cấp
  if (goc !== p.caseId) { setGoc(p.caseId); setDoi(null); setSos(null); }
  if (sos) {
    const khoaSos = `sos_cha:${sos.attemptId}`;
    const it = { key: khoaSos, group: 'phoi_hop_sos', attemptId: sos.attemptId, tieuDe: `SOS · ${sos.ten}`, studentId: sos.studentId, studentName: sos.ten,
      classId: null, classCode: p.lop ?? null, due: null, mine: false, ownerId: null, owner: null, urgency: 'normal' } as unknown as WorkItem;
    return (
      <XemCha.Provider value={null}><QuayLaiPanel.Provider value={{ nhan: sos.nhan, onClick: () => setSos(null) }}>
        {/* "Mở Case ›" trong khối Case & phương án: view Case của chính panel việc (‹ về SOS), như ở Công việc. */}
        <TrongViecKhac cua={khoaSos}><PanelViec it={it} onDong={p.onClose} onDaLam={() => (kv ? kv.lam(khoaSos) : p.onChanged?.())} onTiep={null} /></TrongViecKhac>
      </QuayLaiPanel.Provider></XemCha.Provider>
    );
  }
  /* Đổi Case khi panel còn mở (thông báo, đổi `?case=`, chip kỹ năng) → dựng lại — form, chữ của Case trước không mang sang Case sau. Case đổi bằng chip mở ở chặng Case (không mang việc / PA của Case gốc). */
  const khac = doi !== null && doi !== p.caseId;
  /* N552: Case khác có dòng ở Công việc → mở đúng dòng đó; không có thì đổi tại chỗ, lưu xong máy chủ quyết dòng nào ✓ (không ghi ✓ cho việc gốc). */
  return <TrongViecKhac cua={khac ? doi : null}><GiuNhapViec khoa={`case:${doi ?? p.caseId}`}><ThanNganCase key={doi ?? p.caseId} {...p} {...(khac ? { caseId: doi, viec: undefined, paId: null, paViec: null, viecBanDau: { loai: 'case' } as ViewCase, kyNangTiep: null } : {})} {...(khac && kv ? { onChanged: () => kv.lam(doi) } : {})}
    onDoiCase={(id) => { if (id === p.caseId) setDoi(null); else if (!kv?.mo(id, p.tuSos)) setDoi(id); }} onMoSos={setSos} /></GiuNhapViec></TrongViecKhac>;
}

function ThanNganCase({ caseId, paId, viec, viecBanDau, paViec = null, hocVien, lop, onClose, onChanged, onDoiChu, onDaXoa, veNguon, onTiep, kyNangTiep = null, anPhuTrach = false, tuSos = false, onDoiCase, onMoSos }: {
  /** U03 A2: Case kỹ năng kế của em — Ghi kết quả có "Lưu · kỹ năng tiếp ›". */
  kyNangTiep?: { ten: string; di: () => void; /** GD-20c: chữ nút gộp riêng ("Lưu · về lưới"), mặc định "Lưu · kỹ năng tiếp ›". */ chu?: string } | null;
  /** Giữ chữ ký cũ (nơi gọi chưa đổi) — nút việc ở dòng tóm tắt cột hồ sơ HV; panel v16 không còn nút việc riêng ở chân. */
  anViecChinh?: boolean;
  /** PA của việc đang mở (panel việc) — thẻ đó viền nhấn, mở sẵn. */
  paViec?: number | null;
  caseId: number; paId?: number | null;
  viec?: 'ghi-ket-qua' | 'da-ghi-ket-qua' | 'sua-ket-qua' | 'them-pa' | 'hoan-thanh' | 'tra-loi' | 'xac-nhan' | 'xac-nhan-pa' | 'ghi-nhan-xet';
  viecBanDau?: ViewCase;
  hocVien?: string | null; lop?: string | null;
  onClose: () => void; onChanged?: (paId?: number) => void; /** S5: lưu tại chỗ chỉ đổi chữ (xem `ThanCase`). */ onDoiChu?: () => void;
  /** P1 G2-01: nơi gọi giữ dải "Đã xoá … Hoàn tác" (cột Case hồ sơ HV — danh sách tải lại gỡ Ngăn Case của Case vừa xoá). Không truyền = dải trong Ngăn. */
  onDaXoa?: (x: DaXoaCase) => void;
  /** Nơi mở giữ view bằng state (Panel một em, panel việc) — "‹ {tên em}" về đúng nơi đó. */
  veNguon?: { nhan: string; onClick: () => void };
  /** Việc kế của danh sách nơi mở (Công việc) — nút chính "Việc tiếp ›" ở chân. */
  onTiep?: (() => void) | null;
  /** CV-3b: nhúng trong khung lô (khối Phụ trách · Hạn chung ở đầu khung) — không lặp dòng Phụ trách trong chặng Case. */
  anPhuTrach?: boolean;
  /** E2: mở từ chính việc chính SOS (‹ về SOS) — bấm dòng "SOS · Phối hợp" = về việc chính (không mở lại). */
  tuSos?: boolean;
  /** XM #2660 (e2): chip kỹ năng → đổi Case trong panel (`NganCase` giữ). */
  onDoiCase: (caseId: number) => void;
  /** XM #2660 (e2): dòng "SOS · Phối hợp ›" khi không mở từ việc chính → việc chính tại chỗ (`NganCase` giữ, ‹ về Case). */
  onMoSos: (x: MoSos) => void;
}) {
  const { homNay } = useNgayNghiepVu();
  const vai = useSession().session?.roles ?? [];
  const { data, error, reload, setData } = useApi<CaseDetail>(`/cases/${caseId}`);
  const trongCot = useContext(KhungTrongCot);
  const viecXong = useContext(HanViecXong);   // PR-62: mở từ việc đã xong → ô Hạn = hạn của việc đó
  /* L53 (chủ SP 07/12): mở NGOÀI Công việc (hồ sơ HV, lớp, chuông…) — cùng ô Theo dõi + Nhật ký + Khẩn như Công việc; nơi mở đã cấp (Công việc, khung lô) thì dùng của nơi mở.
     Trong cột hồ sơ HV (nhiều Case cùng lúc) không đọc riêng từng Case. */
  const tdNgoai = useContext(TheoDoiDauViec);
  const khanNgoai = useContext(KhanDongCtx);
  const tdRieng = useTheoDoiViec('case', tdNgoai || trongCot ? null : String(caseId));
  const khanRieng = useKhanViec(khanNgoai || trongCot ? null : data?.khanViec ?? null);
  /* PR-38c (N251 mục 10): Case từ Test (SOS) → Tuyến Phối hợp của lượt, một GET khi mở. Đợt 42a: mở từ đâu cũng có (từ việc chính SOS thì cùng địa chỉ đã nạp; trong cột chỉ Case đang mở mới gọi). Không tuyến / không quyền (404) → không vẽ. */
  const luotTuyen = data?.coTuyenPhoiHop && data.attemptId ? data.attemptId : null;   // PR-49 ③: lượt không có Phối hợp → không GET (404 ngầm)
  const moCase = useContext(MoCaseTaiCho);   // không có (hồ sơ HV, lớp): đổi Case ngay trong panel như hàng tab kỹ năng
  const tuyenCase = useApi<Tuyen>(luotTuyen ? `/tuyen/phoi_hop/${luotTuyen}` : null, [luotTuyen]);
  const dauCv = useContext(DauViecCongViec);
  const chuoi = useContext(XemCha);
  const cv = useContext(ViecVuaLuu);
  const xem = useXem({ dau: ['case'] });
  const [luu, setLuu] = useState<TtLuuCase | null>(null);
  const [formMo, setFormMo] = useState<string | null>(null);
  const [daLuu, setDaLuu] = useState<DaLuuPanel | null>(null);
  const [daXoa, setDaXoa] = useState<DaXoaCase | null>(null);
  const [suaTen, setSuaTen] = useState(false);
  const tenDo = useRef(false);   // ô Sửa tên đang có thay đổi: bấm lại tên không đóng ô
  const [hd, setHd] = useState<'ktd' | 'xoa' | null>(null);
  const vuaXin = useRef(false), [moXin, setMoXin] = useState(false);
  const [coKtd, setCoKtd] = useState(false);
  /* v33 c1e: mục ⋯ của form Xác nhận PA đang mở (theo id PA). */
  const [menuPa, setMenuPa] = useState<Record<number, MucMenu[]>>({});
  const baoMenuPa = useCallback((id: number, m: MucMenu[] | null) => setMenuPa((x) => {
    if (!m && !(id in x)) return x;
    const y = { ...x }; if (m) y[id] = m; else delete y[id]; return y;
  }), []);
  /* Lối vào → phần mở sẵn (v16 i2). Đường cũ trên URL (`?panel=ghi-ket-qua:12`) vẫn mở đúng phần. */
  const [dich] = useState<DichCase | null>(() => {
    const v = (viecBanDau ?? viewTuMa(xem.ds[xem.ds.length - 1] ?? '') ?? null) as ViewCase | null;
    if (v?.loai === 'ghi-ket-qua') return { loai: 'ghi-ket-qua', paId: v.paId };
    if (v?.loai === 'xac-nhan-pa') return { loai: 'xac-nhan-pa', paId: v.paId };
    if (v?.loai === 'them-pa' || v?.loai === 'hoan-thanh') return { loai: v.loai };
    if (v?.loai === 'ghi-nhan-xet' || v?.loai === 'xac-nhan-s') return { loai: 'mo-ta' };
    if (viec === 'ghi-ket-qua' && paId) return { loai: 'ghi-ket-qua', paId };
    if (viec === 'da-ghi-ket-qua' && paId) return { loai: 'ghi-ket-qua', paId, daGhi: true };   // N259 ②: khung lô — PA vừa ghi trong lần mở → khối gọn ✓
    if (viec === 'sua-ket-qua' && paId) return { loai: 'ghi-ket-qua', paId, sua: true };   // XM-2 (PTA 09/12): việc đã xong → form Sửa lần ghi cuối, điền sẵn
    if (viec === 'xac-nhan-pa' && paId) return { loai: 'xac-nhan-pa', paId };
    if (viec === 'them-pa' || viec === 'hoan-thanh') return { loai: viec };
    if (viec === 'ghi-nhan-xet') return { loai: 'mo-ta' };
    if (paId ?? paViec) return { loai: 'pa', paId: (paId ?? paViec)! };
    return null;
  });
  /* N520: vào Case đang chờ xác nhận PA cùng loại từ mọi lối (Tuyến, Hồ sơ HV) → tiêu đề là tên việc; nhớ lúc mở để xác nhận xong không đổi tên. */
  const [moXn, setMoXn] = useState<boolean | null>(null);
  if (moXn === null && data) setMoXn(!!data.viewer.canEdit && data.status !== 'done' && !!data.interventions?.some(chiXacNhanPa));
  const quayLai = veNguon ?? (xem.ten !== null ? { nhan: xem.ten, onClick: xem.lui } : undefined);
  const lamMoi = () => { reload(); onChanged?.(); };

  if (error) {
    return (
      <KhungPanel hd="ngan-case" tieuDe="Case" hocVien={hocVien} lop={lop} onDong={onClose} quayLai={quayLai}>
        <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} />
      </KhungPanel>
    );
  }
  if (!data) {
    return (
      <KhungPanel hd="ngan-case" tieuDe="Case" hocVien={hocVien} lop={lop} onDong={onClose} quayLai={quayLai}>
        <div className="pt-3"><Skeleton rows={6} /></div>
      </KhungPanel>
    );
  }

  const vw = data.viewer;
  const canDong = data.status !== 'done';
  const em = data.student ? { id: data.student.id, ten: data.student.name } : null;
  const tenCase = tenCaseHien(data);
  /* A1-04: Case còn chờ xác nhận → nút chính là "Xác nhận Case" trong thân; "Việc tiếp ›" ở chân thành nút viền. */
  const choXn = !!data.sos?.awaitingCause && !!vw.coTheXacNhanCase && canDong;
  const v = data.viecTiep ?? null;
  const sua = !!vw.coTheSua;   // RKC-2a: sửa tên / kỹ năng cả khi Case đã hoàn thành
  const bao: BaoThanCase = { formMo: setFormMo, daLuu: (x) => {
    setDaLuu(x); setLuu(x ? { tt: 'da', luc: gioLuu() } : null);
    /* N272 a6: null = thẻ PA vừa Hoàn tác — bỏ "✓ Đã lưu", "Việc tiếp ›" không mang băng cũ; Công việc: dòng về chưa xong (KHÔNG `onChanged` = báo "đã làm"). */
    if (!x) { if (cv) cv.bao(null); else onChanged?.(); }
  } };

  /* ─── đầu panel (v16 `.pn-h1` · `.pn-tieu` · `.pn-ngu`): loại việc · tên Case (bấm để sửa tên · kỹ năng · mức) + SOS + hạn · em (link hồ sơ) · lớp · mở W… */
  const tieu = (
    <span className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
      <GiaTriSua kieu="go" tieu nhan={t('Sửa tên Case, kỹ năng')} sua={sua} mo={suaTen} onClick={() => setSuaTen(!suaTen || tenDo.current)}>{tenCase}</GiaTriSua>
      {data.sosLevel ? <ChipSos muc={data.sosLevel} tinh /> : null}
    </span>
  );
  /* CV-3b (PTA rà #2439, mockup v30 d4 · d5): mở từ Công việc → tiêu đề là tên VIỆC "{việc} · {HV}", tên Case (bấm sửa) + SOS xuống dòng phụ. */
  const tenViec = !viec ? (moXn ? t('Xác nhận PA') : null) : viec === 'xac-nhan' && (!data.sos?.laMt || data.choXacNhanS) ? t('Xác nhận Case') : viec === 'xac-nhan' || viec === 'ghi-nhan-xet' ? t('Mô tả Case') : viec === 'xac-nhan-pa' && data.interventions?.some((x: any) => x.chonPa) ? (data.interventions.some(chiXacNhanPa) ? t('Xác nhận PA') : t('Chọn PA')) : viec === 'xac-nhan-pa' || viec === 'them-pa' ? t('Phương án')
    : viec === 'ghi-ket-qua' || viec === 'da-ghi-ket-qua' || viec === 'sua-ket-qua' ? t('Kết quả PA') : null;   // N131: Mini Test = lần ghi cuối Kết quả PA, cùng tên việc
  const tenHv = data.student?.name ?? hocVien ?? null;
  /* N126 ㉔ (N97, mockup v30): thao tác ít dùng vào ⋯ đầu panel — cùng điều kiện nút cũ trong thân (`ThanCase` ẩn nút khi có `hanhDong`). */
  const mucMenu: MucMenu[] = [
    /* L05 (mockup v35 c4): ⋯ cùng mục ở mọi việc — "Sửa nội dung" = mở ô sửa tên Case, kỹ năng (cùng nút ✎ ở tiêu đề). */
    ...(sua && !suaTen ? [{ key: 'sua-nd', nhan: t('Sửa nội dung'), onChon: () => setSuaTen(true) }] : []),
    ...Object.values(menuPa).flat(),   // v33 c1e: lối ít dùng của form Xác nhận PA đang mở
    ...(coKtd
      ? [{ key: 'ktd', nhan: t('Không cần theo dõi…'), onChon: () => setHd('ktd') }] : []),
    ...(vw.xoa && !vw.theXoa ? [{ key: 'xoa', nhan: vw.xoa === 'xin' ? t('Đề nghị Head xoá Case') : t('Xoá Case'), nguyHiem: true, keTruoc: 'do' as const,
      ...(vw.xoa === 'xin' && vw.tuChoiXoa ? { goi: vw.tuChoiXoa.lyDo ? t('Head từ chối xoá · {lyDo}', { lyDo: vw.tuChoiXoa.lyDo }) : t('Head từ chối xoá') } : {}),
      onChon: () => (vw.xoa === 'xin' ? setMoXin(true) : setHd('xoa')) }] : []),
  ];
  const dau = {
    ghim: !trongCot && mucMenu.length ? <MenuDong giuMenu nhan={t('Thao tác phụ')} lopNut={NUT_DONG} muc={mucMenu} /> : undefined,
    loai: dauCv ? undefined : canDong ? t('Case học thuật') : t('Case học thuật · đã xong'),
    tieu: tenViec ? [tenViec, tenHv].filter(Boolean).join(' · ') : tieu,
    /* CV-3 (mockup v30 d4): hạn nằm ở khối đầu thân (Phụ trách · Hạn — `dauKhoi`), không lặp ở đầu panel. */
    han: null,
    dong2: [
      tenViec ? tieu : null,
      /* N126 ㉔ (d5): tên HV đã ở tiêu đề việc → dòng phụ không lặp. */
      tenViec ? null : em ? <Link className="font-semibold text-slate-100 di-trang" to={duongHoSoHocVien(em.id)}>{em.ten}</Link> : hocVien ?? null,
      lop ?? null,
      data.detectedAt ? t('mở {tuan}', { tuan: tuanLich(data.detectedAt, homNay) }) : null,   // chưa biết tuần mở → bỏ hẳn, không "mở —"
      data.reportedBy ? t('{ten} báo', { ten: data.reportedBy }) : null,
    ].filter(Boolean) as ReactNode[],
  };

  /* ─── chân (v16 `.pn-chan`): trạng thái lưu · "Tiếp: …" · Đóng · Việc tiếp › (form trong thẻ đang mở → Việc tiếp thành nút phụ, chân nói "● … chưa lưu"). */
  const tiepCase = chuoi?.caseTiep?.xong ? chuoi.caseTiep : null;
  /* NHAP-KQ-PA: Kết quả PA có nháp máy chủ → "chưa chốt"; form khác nháp trình duyệt → giữ chữ cũ. */
  /* PR-20b K2-05: form vừa mở chưa gõ gì → không báo "nháp" (khung báo `daSua`); Kết quả PA giữ "chưa chốt" (nháp máy chủ, NHAP-KQ-PA). */
  const trai = (daSua: boolean) => formMo === t('Kết quả PA') ? <span className="tt-luu nhap">● {t('{form} chưa chốt', { form: formMo })}</span>
    : formMo && daSua ? <span className="tt-luu nhap">● {t(GIU_NHAP.has(formMo) ? '{form} chưa lưu · nháp giữ trên máy' : '{form} chưa lưu', { form: formMo })}</span>
    : luu?.tt === 'dang' ? <span className="tt-luu dang">{t('Đang lưu…')}</span>
    : luu?.tt === 'loi' ? <span className="tt-luu loi">⚠ {t('Không lưu được')}</span>
    : luu?.tt === 'da' ? <span className="tt-luu da">✓ {t('Đã lưu')} {luu.luc}</span>
    : null;
  const nutTiep = onTiep
    ? <button type="button" className={`btn ${formMo || choXn ? '' : 'btn-primary'} min-h-[44px] sm:min-h-0`} onClick={() => { if (daLuu) cv?.bao(daLuu); onTiep(); }}>{t('Việc tiếp ›')}</button>
    : tiepCase?.di ? <button type="button" className={`btn ${formMo ? '' : 'btn-primary'} min-h-[44px] sm:min-h-0`} onClick={tiepCase.di}>{t('Case tiếp ›')}</button>
    : tiepCase ? <span className="text-[13px] text-slate-400">{t('Hết Case chờ trong danh sách')}</span> : null;
  const chan = trongCot ? undefined : {
    trai, chinh: nutTiep ?? undefined,
  };

  const ph = data.student?.phuHuynh ?? null;
  const laTvvCx = vai.includes('consultant') || vai.includes('cx');
  const tdCap = !tdNgoai && tdRieng.o ? { theoDoi: tdRieng.o, nhatKy: tdRieng.nhatKy } : tdNgoai;
  return (
    <TheoDoiDauViec.Provider value={tdCap}><KhanDongCtx.Provider value={khanNgoai ?? khanRieng}>
    <BaoLuuCase.Provider value={setLuu}>
      <KhungPanel hd="ngan-case" tieuDe={tenViec && tenHv ? `${tenViec} · ${tenHv}` : tenCase} hocVien={hocVien ?? data.student?.name ?? null} lop={lop} onDong={onClose} quayLai={quayLai} anDau={trongCot}
        rong="rong" dau={trongCot ? undefined : dau} chan={chan}>
        {trongCot && sua && <div className="pt-2.5">{tieu}</div>}
        {suaTen && sua && <SuaTenCase data={data} dangDo={tenDo} onDoi={(d) => { setData(d); invalidate('/my-work'); invalidate('/students'); onChanged?.(); }} onDong={() => setSuaTen(false)} />}
        {/* Đợt 61 ý 65, N636: "Đề nghị Head xoá Case" ở ⋯ đầu panel → ô Lý do ngay dưới đó, gửi xong thành dòng chờ + Rút lại; vừa mở / vừa gửi thì cuộn tới. */}
        {!trongCot && !daXoa && !vw.theXoa && vw.xoa === 'xin' && moXin && (
          <div className="pt-3" ref={cuonToi}><FormXinXoaCase key={data.id} caseId={data.id} onDong={() => setMoXin(false)} onXong={() => { setMoXin(false); vuaXin.current = true; lamMoi(); }} /></div>
        )}
        {!trongCot && !daXoa && vw.theXoa && !vw.canApprove && (
          <div className="pt-3" ref={(el) => { if (vuaXin.current) { cuonToi(el); if (el) vuaXin.current = false; } }}>
            <ChoHead chu={t('Chờ Head duyệt xoá Case')} yc={vw.theXoa} onXong={lamMoi} />
          </div>
        )}
        {daXoa ? (
          <div className="cs-than pt-4">
            <DaiDaXoa chu={<>{t('Đã xoá Case')} <b>{daXoa.ten}</b>{daXoa.soPa ? ` ${t('cùng {n} PA', { n: daXoa.soPa })}` : ''}</>} thungRacId={daXoa.thungRacId}
              onKhoiPhuc={() => { setDaXoa(null); lamMoi(); }} onHet={() => {}}
              phu={t('Việc của Case này cũng rời danh sách.')} />
          </div>
        ) : (
          <MenuPaDau.Provider value={trongCot ? null : baoMenuPa}>
          <ThanCase data={data} setData={setData} reload={reload} onChanged={onChanged} onDoiChu={onDoiChu} dich={dich} bao={bao} kyNangTiep={kyNangTiep}
            /* Em Tạm dừng: hạn quá thành nhãn Tạm dừng (S6F-b) — không báo quá hạn khi em không học. */
            dauKhoi={trongCot ? (anPhuTrach ? { han: null, an: true } : null) : { han: viecXong ? (viecXong.han ? <ChipHan loai={(v?.loaiHan ?? 'viec-van-hanh') as DeadlineKind} han={viecXong.han} /> : null) : !canDong || !v?.han || !v.loaiHan ? null
              : data.tamDungTu && data.trangThaiV4?.t === 'qua-han' ? <NhanTamDung tu={data.tamDungTu} /> : <ChipHan loai={v.loaiHan as DeadlineKind} han={v.han} ky={v.ky} />,
              /* E2 (mockup v33 e2): HV đang SOS → dòng "SOS n · MTn · W… · Phối hợp a/b ›" (hết bước: "Phối hợp xong ›") ngay dưới khối đầu. Case mở TỪ việc chính (‹ về SOS) → bấm = về việc chính; nơi khác → Công việc mở việc chính (Back về Case). */
              sau: data.sosCha && !trongCot && (() => {
            const s = data.sosCha;
            const than = <>
              {/* N627: mức SOS, MTn đầu panel đã ghi thì dòng này không ghi lại. */}
              {s.sos && s.sos !== data.sosLevel ? <ChipSos muc={s.sos} tinh /> : null}
              {!tenCase.split(' · ').includes(`MT${s.attemptNo}`) && <span>{[`MT${s.attemptNo}`, s.tuan ? tuanLich(s.tuan, homNay) : null].filter(Boolean).join(' · ')}</span>}
              <span>{t('Phối hợp SOS')}</span>
              <span className="sd-ph">{!s.tong ? null : s.xong >= s.tong ? t('Xong') : <b className="so">{s.xong}/{s.tong}</b>}</span>
              <svg className="h-3 w-3" viewBox="0 0 12 12" aria-hidden><path d="M4.5 2.5L8 6l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
            </>;
            const veSos = tuSos && veNguon ? veNguon.onClick
              : em ? () => onMoSos({ attemptId: s.attemptId, studentId: em.id, ten: em.ten, nhan: tenViec && tenHv ? `${tenViec} · ${tenHv}` : tenCase }) : null;
            /* XM #2660 (e2, v30 `.kn-tabs`): Case của lượt SOS theo kỹ năng — đổi Case ngay trong panel; chữ trạng thái một bộ với khối Case & phương án (N131 ④). */
            const cs = s.cases ?? [];
            const cotKn: ((typeof cs)[number] | string)[] = cs.every((c) => (FT_CASE_CATEGORIES as readonly string[]).includes(c.kyNang)) ? FT_CASE_CATEGORIES.flatMap((k): ((typeof cs)[number] | string)[] => { const x = cs.filter((c) => c.kyNang === k); return x.length ? x : [k]; }) : cs;
            /* Đợt 61: kỹ năng GVCN bỏ ở tuyến — như dòng kỹ năng trong Tuyến ngay dưới, chữ ngắn để thẻ không xuống ba dòng. */
            const chuBo = (k: string) => { const b = tuyenCase.data?.kyNangBo?.find((x) => x.ten === tenMon(null, k)); return b ? (b.trangThai === 'cho' ? t('Chờ duyệt bỏ') : t('Đã bỏ')) : tuyenCase.data?.cha?.caseXoa?.some((x) => x.kyNang === k) ? t('Đã xoá') : undefined; };
            return <>
              {veSos ? <button type="button" className="sos-dong mt-3" onClick={veSos}>{than}</button> : <div className="sos-dong mt-3">{than}</div>}
              {cs.length > 1 && cs.some((c) => c.id === data.id) && (
                <div className="kn-tabs" role="tablist" aria-label={t('Case của {ten}', { ten: tenHv ?? '' })} onKeyDown={phimHangTab}>
                  {cotKn.map((c) => typeof c === 'string' ? (
                    <div key={c} className="kn-khong"><b>{tenMon(null, c)}</b><span>{chuBo(c) ?? t('Không có Case')}</span></div>
                  ) : (
                    <button key={c.id} type="button" role="tab" aria-selected={c.id === data.id} tabIndex={c.id === data.id ? 0 : -1} onClick={() => { if (c.id !== data.id) onDoiCase(c.id); }}>
                      <b>{tenMon(data.chuongTrinh ?? null, c.kyNang)}</b><span>{chuTtCase(c.trangThai, c.id === data.id ? !!data.interventions?.some(chiXacNhanPa) : cungLoaiPa(tuyenCase.data?.cha?.cases?.find((x) => x.id === c.id)?.cacPa), c.choKq)}</span>
                    </button>
                  ))}
                </div>
              )}
            </>;
          })() }}
            tuyen={tuyenCase.data && <MoCaseTaiCho.Provider value={moCase ?? onDoiCase}><KhoiTuyen tuyen={tuyenCase.data} anCha caseDang={caseId} /></MoCaseTaiCho.Provider>}
            hanhDong={trongCot ? null : { hd, xong: () => setHd(null), baoKtd: setCoKtd }}
            onDaXoaCase={(x) => { if (onDaXoa) onDaXoa(x); else setDaXoa(x); onChanged?.(); }} />
          </MenuPaDau.Provider>
        )}
        {HIEN_PH && laTvvCx && ph && (chuPhuHuynh(ph) || ph.parentPhone) && !daXoa && (
          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-khung border px-3 py-2.5 text-sm text-slate-200" style={{ borderColor: 'var(--line)' }}>
            <span className="w-full text-[13px] text-slate-500">{t('Phụ huynh')}</span>
            <span className="min-w-0 flex-1">{[chuPhuHuynh(ph), ph.parentPhone].filter(Boolean).join(' · ')}</span>
            {ph.parentPhone && <a className="btn min-h-[44px] sm:min-h-[36px]" href={`tel:${ph.parentPhone.replace(/\s+/g, '')}`}>{t('Gọi')}</a>}
          </div>
        )}
      </KhungPanel>
    </BaoLuuCase.Provider>
    </KhanDongCtx.Provider></TheoDoiDauViec.Provider>
  );
}

/**
 * Sửa tên Case (v16 n2): hộp nhỏ ngay dưới tên — Tên Case · Kỹ năng (khoá khi đã có PA / Case từ Test, ⓘ lý do) · Mức độ (Case tạo tay; Case SOS = mức SOS, không sửa).
 * "Xong" lưu một lần (`PATCH /cases/:id`, chỉ trường đã đổi); lỗi giữ chữ.
 */
function SuaTenCase({ data, dangDo, onDoi, onDong }: { data: CaseDetail; dangDo: { current: boolean }; onDoi: (d: CaseDetail) => void; onDong: () => void }) {
  const ct = data.chuongTrinh ?? null;
  const [title, setTitle] = useState(data.viewer.tenSua ?? data.title ?? '');
  const [topic, setTopic] = useState(data.topic ?? '');
  const [urgency, setUrgency] = useState(data.urgency ?? '');
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const caseTay = !data.sos?.fromSos;
  const chuKhac = title.trim() !== (data.viewer.tenSua ?? data.title ?? '').trim();
  const khac = chuKhac || topic !== (data.topic ?? '') || urgency !== (data.urgency ?? '');
  useBaoDangSua(khac, !chuKhac);
  useEffect(() => { dangDo.current = khac; return () => { dangDo.current = false; }; }, [dangDo, khac]);
  const topics = caseTopicsFor(!!data.ratio, ct, data.categories?.map((c) => c.code));   // MON-CT-1311: bộ môn chương trình từ máy chủ
  const xong = async () => {
    const body: Record<string, unknown> = { luc: data.capNhatLuc };
    if (chuKhac) body.title = title.trim();
    if (topic !== (data.topic ?? '')) body.topic = topic;
    if (caseTay && urgency !== (data.urgency ?? '')) body.urgency = urgency;
    if (Object.keys(body).length === 1) { onDong(); return; }
    if (title.trim().length < 3) { setLoi(t('Tên Case cần ít nhất 3 ký tự')); return; }
    setBusy(true); setLoi(null);
    try { const d = await api.patch<CaseDetail>(`/cases/${data.id}`, body); onDoi(d); onDong(); }
    catch (e: any) { setLoi(e?.message ?? t('Không lưu được')); if (e instanceof ApiError && e.status === 409) invalidate(`/cases/${data.id}`); }
    finally { setBusy(false); }
  };
  return (
    <div className="mt-3 flex flex-col gap-2.5 rounded-khung border p-3 sm:max-w-[460px]" style={{ borderColor: 'var(--line-strong)', background: 'var(--surface)' }}>
      <label className="flex flex-col gap-1"><span className="text-[13px] font-semibold">{t('Tên Case')}</span>
        <input className="field w-full" maxLength={80} value={title} autoFocus onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); onDong(); } else if (e.key === 'Enter') { e.preventDefault(); void xong(); } }} /></label>
      <dl className="m-0 grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-2 text-sm">
        <dt className="font-semibold text-dim">{t('Kỹ năng')}</dt>
        <dd className="m-0 flex flex-wrap items-center gap-2">{data.viewer.khoaKyNang
          ? <><span>{topic ? tenMon(ct, topic) : O_TRONG}</span></>
          : topics.map((k) => <NutChon dau={null} key={k} nho chon={topic === k} title={tenMon(ct, k)} onClick={() => setTopic(k)}>{tenMonNgan(ct, k)}</NutChon>)}</dd>
        <dt className="font-semibold text-dim">{t('Mức độ')}</dt>
        <dd className="m-0 flex flex-wrap items-center gap-2">{caseTay
          ? URGENCY_LEVELS.map((u) => <NutChon dau={null} key={u} nho chon={urgency === u} onClick={() => setUrgency(u)}>{URGENCY_LABEL[u]}</NutChon>)
          : <>{data.sosLevel ? <ChipSos muc={data.sosLevel} tinh /> : O_TRONG}<span className="text-[13px] text-faint">{t('theo điểm Test')}</span></>}</dd>
      </dl>
      {loi && <p role="alert" className="m-0 text-[13px] text-bad">⚠ {loi}</p>}
      <span className="flex justify-end gap-2">
        <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" disabled={busy} onClick={onDong}>{t('Đóng')}</button>
        <button type="button" className="btn btn-sm btn-primary min-h-[44px] sm:min-h-0" disabled={busy} onClick={() => void xong()}>{busy ? t('Đang lưu…') : t('Xong')}</button>
      </span>
    </div>
  );
}
