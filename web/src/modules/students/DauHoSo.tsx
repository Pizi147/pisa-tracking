import { MuiChev } from '../../ui/HangNhom.tsx';
import { useSuaTarget, type SuaTargetProps } from './hoSo/SuaTarget.tsx';
import { useState, type ReactNode } from 'react';
import { invalidate } from '../../lib/api.ts';
import { Link } from 'react-router-dom';
import { CASE_CATEGORY_SHORT, chuKetQuaKyThi, chuTamDung, ngay, type CaseCategory, type GvKyNang, type LopTruoc, type PhieuChuyen, type TheYeuCauDto } from '@shared/domain/index.ts';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { LoiTaiNho, TargetText } from '../../ui/ui.tsx';
import { NhanLich } from '../../ui/Nhan.tsx';
import { useApi } from '../../lib/useApi.ts';
import { TheYeuCau } from '../duyet/TheYeuCau.tsx';
import { IconSang, IconTamDung } from '../../ui/BieuTuong.tsx';
import { dich, dichChu, t, type Bien } from '@shared/i18n/index.ts';

/**
 * ĐẦU HỒ SƠ HỌC VIÊN "hiểu trong 30 giây" (PR-VAI-b, mockup 24) — máy chủ dựng mọi chữ (`dauHoSo`), web chỉ vẽ.
 *   1 · dòng thông tin (em là ai) · 2 · câu tóm tắt (em đang thế nào) · 3 · bốn ô · 4 · thanh việc của NGƯỜI XEM.
 */

/** Việc của em theo người — cùng kiểu `ViecHocVien` ở `server/src/students/viecHocVien.ts`. */
export type Viec = {
  key: string; loai: string; chu: string; khoa?: string; bien?: Bien; kyNang: string | null; caseId: number | null; paId: number | null;
  /** P1-04: id việc Trao đổi với PH — panel Ghi báo PH. */
  viecId?: number;
  /** PR-D: việc họp — panel Meeting theo lần xử lý / lượt SOS. */ xuLyId?: number; phoiHopId?: number;
  han: string | null; /** N394: giờ của hạn. */ gio?: string | null; quaHanNgay: number | null; tone: 'danger' | 'warn' | 'info' | 'wait';
  /** GD-7a (V22): độ gấp của hạn — màu viên hạn. */
  gap: 'qua-han' | 'gan' | 'chua' | null;
  nguoi: { id: number | null; ten: string; vai: string | null }; cuaBan: boolean; nut: string;
  /** 41c: tầng ở khối Công việc của GVCN · phần của dòng Công việc để đặt tên (`tenViecDu`). */
  tang: 'ban' | 'gv' | 'tvv' | 'head' | 'xep-lich' | 'gdcn'; goc?: Partial<WorkItem>;
  /** Đợt 79b: vai thật của người giữ, khi khác tên tầng. */ vaiTang?: string;
  /** U02: thẻ phụ dưới tên việc (kỳ, PA) — `viecHocVien.ts`. */
  the?: { chu: string; khoa?: string; bien?: Bien }[];
  mo: { loai: 'case'; caseId: number; paId?: number; viec?: 'ghi-ket-qua' | 'xac-nhan' | 'xac-nhan-pa' | 'them-pa' }
    | { loai: 'tab'; tab: 'y-thuc'; sub?: 'phoi-hop' }
    | { loai: 'nhap-diem'; classId: number; luot: string; kns: string[]; tuanThi: string | null; periodId: number | null; kind: string | null; soBai: number | null }
    | { loai: 'tinh-hinh'; viecId: number; cauHoi: string }
    | { loai: 'duong'; href: string } | null;
};

/** PR-EN-c: chữ máy chủ dựng — có khoá thì dịch theo khoá, không thì theo chính chữ. */
/* EN-SOT: biến chữ máy chủ ghép sẵn ("đến MT2 · Listening", "OVR 7.0 · Đạt Target") dịch theo mẫu như `dich`; tên / mã giữ nguyên. */
export const chuViec = (x: Viec) => dichChu(x.bien ? { ...x, bien: Object.fromEntries(Object.entries(x.bien).map(([k, v]) => [k, typeof v === 'string' ? dich(v) : v])) } : x);
export const nutViec = (x: Viec) => dich(x.nut);

/** Một trường của dòng thông tin: nhãn mờ cạnh giá trị (mockup v57 `.nv`). */
const Nv = ({ n, g, sau }: { n: ReactNode; g: ReactNode; sau?: ReactNode }) => <span className="nv"><u>{n}</u><b>{g}</b>{sau}</span>;
const CHUA_CO = () => <span className="text-soon">{t('Chưa có')}</span>;
const NUT_CHU = 'inline-flex min-h-[28px] appearance-none items-center gap-1 rounded border-0 bg-transparent p-0 font-[inherit] text-[color:var(--accent)] tai-cho';

/**
 * DÒNG THÔNG TIN CHUNG (N354, mockup v57 `.tt`): Lớp › · TVV | GVCN, GV từng môn · thời gian — tên và kết quả lộ trình đã ở tab ngay trên, tuần học cũng ở tab.
 * `cu` = đang xem lộ trình cũ: lớp, thời gian lấy từ bản chụp lộ trình (dữ liệu `tt` luôn theo lớp đang học).
 */
/** P8 (mockup k7): `mon` = "L · R · W2 · S" — chỉ khi em không học đủ 5 môn (null = đủ, không hiện). */
export function DongThongTin({ tt, tvv, mon, coDuong, thoiGian, ten, cu, phai, suaTarget, onDeXuatTarget, khongTest = false, lopTruoc, moiVao, onBanGiao, onPhieu }: { tt: any; tvv?: string | null; mon?: string | null;
  /** "W1 MAR – nay". */ thoiGian?: string | null;
  /** Tên lộ trình bấm được để sửa nhãn ghi nhầm (N317 ⑥) — null khi không có quyền. */ ten?: ReactNode;
  cu?: { lop: string | null; lopId: number | null; /** GVCN lúc lộ trình đóng. */ gvcn: string | null; onVe?: () => void } | null;
  /** 43a: lớp trước cùng lộ trình, nhãn Mới vào (`dauHoSo`); bấm mở phiếu bàn giao tại chỗ. */
  lopTruoc: readonly LopTruoc[]; moiVao: { lenhId: number; phieu: boolean } | null; onBanGiao: (lenhId: number) => void; /** Lần chuyển không bàn giao: mở phiếu chuyển lớp. */ onPhieu: (x: PhieuChuyen) => void;
  /** Cuối dòng, sát phải (Liên hệ). */ phai?: ReactNode;
  /** N586: bấm vào Target là sửa; người chỉ được đề xuất thì mở panel. */ suaTarget?: SuaTargetProps; onDeXuatTarget?: () => void;
  /** Đợt 50a: chương trình không có Test — không Target, luôn ghi môn. */ khongTest?: boolean;
  /** Khối Đường tới Target / mức đạt vẽ ngay dưới: Target (FT) và lịch thi đọc ở đó, dòng này không lặp. */ coDuong?: boolean }) {
  const st = useSuaTarget(suaTarget);
  const suaSo = st.duocSua ? st.mo : onDeXuatTarget;
  const soTg = tt && <TargetText band={tt.target} kck={tt.kck} kyThi={tt.kyThi} />;
  const target = !tt || cu ? null : ((tt.target !== null && tt.target !== undefined) || (tt.kck && !tt.kyThi))   // OV-9: "6.5 · KCK" · "— · KCK"; P13: KET / PET số nguyên
    ? <span key="tg" className="nv"><u>Target</u>{st.o ?? <b className="tabular-nums">{suaSo ? <button type="button" ref={st.nutRef} className="hs-dich" title={t('Sửa')} onClick={suaSo}>{soTg}</button> : soTg}</b>}{st.daLuu}</span>
    : null;
  /* P13 KET-PET: kết quả thi thật "159 · Grade B · B1" (máy tính khi hiện) — chưa đủ 4 điểm thì không hiện. */
  const thiThat = !cu && tt?.kyThi && tt.thiThat
    && <Nv key="tt" n={t('Thi thật {ten}', { ten: tt.kyThi.ten })} g={<span className="tabular-nums">{chuKetQuaKyThi(tt.thiThat)}{tt.thiThat.dat != null && ` · ${tt.thiThat.dat ? t('Đạt Target') : t('Chưa đạt Target')}`}</span>} />;
  const thi = !tt?.lop || cu || coDuong ? null : tt.thiDuKien
    ? <Nv key="thi" n={dich(tt.thiDuKien.nhan)} g={<span className="tabular-nums">{tt.thiDuKien.gt}</span>} />
    : !tt.lopThuong && <Nv key="thi" n={t('Thi thật')} g={<NhanLich loai="chua">{t('Chưa có lịch')}</NhanLich>} />;
  const lop = cu ? cu.lop : tt?.lop;
  /* Chỉ link khi người xem mở được trang lớp (N369); HV không còn lớp đang học thì máy chủ không trả quyền, giữ link lớp cũ. */
  const gv: readonly GvKyNang[] = cu ? (cu.gvcn ? [{ nhan: '', ten: cu.gvcn, gvcn: true }] : []) : tt?.lop ? tt.gv ?? [] : [];
  const lopId = tt?.moLop || (cu && !tt?.lopId) ? (cu ? cu.lopId : tt.lopId) : null;
  return <>
    <div className="hs-tt hs-nguoi">
      {ten && <Nv n={t('Lộ trình')} g={ten} />}
      <Nv n={t('Lớp')} g={!lop ? <span className="text-soon">{t('Chưa xếp lớp')}</span>
        : lopId ? <Link to={`/hoc-vien/lop/${lopId}`} className="link inline-flex items-center gap-1">{lop}<IconSang className="h-3 w-3" /></Link> : lop} sau={cu ? null : <>
          {moiVao && <span className="nhan-moi-vao">{t('Mới vào')}</span>}
          {moiVao?.phieu && <button type="button" className="nut-doc-bg" onClick={() => onBanGiao(moiVao.lenhId)}>{t('Đọc bàn giao')}</button>}
          {lopTruoc.length > 0 && <span className="text-dim">{t('từ {lop}', { lop: '' })}{lopTruoc.map((x, i) => <span key={x.lenhId}>{i > 0 && ', '}{x.coPhieu && x.doc
            ? <button type="button" className={NUT_CHU} aria-label={`${t('Đọc bàn giao')} · ${x.code}`} onClick={() => onBanGiao(x.lenhId)}>{x.code}</button>
            : x.chuyen ? <button type="button" className={NUT_CHU} aria-label={`${t('Phiếu chuyển lớp')} · ${x.code}`} onClick={() => onPhieu(x.chuyen!)}>{x.code}</button> : x.code}</span>)}</span>}
        </>} />
      {(tvv || !cu) && <Nv n={t('TVV')} g={tvv || CHUA_CO()} />}
      {gv.length > 0 && <span className="lop-vach" aria-hidden />}
      {gv.map((x) => <Nv key={`${x.nhan}${x.ten ?? ''}`} n={x.gvcn ? [t('GVCN'), x.nhan].filter(Boolean).join(' · ') : x.nhan} g={x.ten ?? CHUA_CO()} />)}
      {thoiGian && <span className="nv"><b className="tabular-nums">{thoiGian}</b></span>}
      {cu?.onVe && <button type="button" className={NUT_CHU} onClick={cu.onVe}>{t('Về lộ trình hiện tại')}<IconSang className="h-3 w-3" /></button>}
      {!cu && !tt?.lopThuong && !coDuong && target}
      {!cu && mon && <Nv n={khongTest ? t('Môn') : t('Môn học')} g={mon} />}
      {thi}
      {tt?.lopThuong && !khongTest && target}
      {thiThat}
      {!cu && tt?.thiIelts && <Nv n={t('Dự kiến thi')} g={<span className="tabular-nums">{tt.thiIelts}</span>} />}
      {phai && <span className="ml-auto">{phai}</span>}
    </div>
  </>;
}

/** Loại việc hồ sơ → nhóm việc của Công việc (`PanelViec` mở đúng panel theo `group`). Không có ở đây → mở như cũ (tab / trang). */
export const NHOM_PANEL: Partial<Record<string, string>> = {
  'de-ra-pa': 'no_plan', 'nhan-case': 'nhan_case', 'xac-nhan-pa': 'xac_nhan_pa', 'ghi-ket-qua': 'ghi_ket_qua_pa', 'mini-test': 'mini_test',
  'y-thuc': 'yt_xu_ly', 'nhap-diem': 'score', 'tinh-hinh': 'yt_hoi_tinh_hinh',
  'buoc-tiep': 'buoc_tiep', 'thi-that': 'thi_that',
  /* P1-04: Phối hợp SOS · Trao đổi với PH (vi phạm / sau Meeting CX) · Bổ sung hồ sơ — cùng panel Công việc, chỉ em này. */
  'phoi-hop-sos': 'phoi_hop_sos', 'phoi-hop-tvv': 'phoi_hop_tvv', 'bao-ph-yt': 'bao_ph_yt', 'bo-sung': 'bo_sung_ho_so',
  /* B2-06 (AUDIT-2111): việc Vận hành có em này là HV liên quan — panel Vận hành tại chỗ. */
  'van-hanh': 'mgmt',
};

/**
 * GD-7 (③ R3.2, [XM-3]): việc của thanh "Việc cần làm" → `WorkItem` cho CÙNG panel việc của Công việc (`PanelViec`) — khoá việc trùng khoá `myWork` (Q2),
 * nên panel đọc / ghi đúng đường cũ, không đường mới. `null` = việc mở chỗ khác (Trao đổi với PH → tab Phối hợp, Bàn giao → trang lớp).
 */
export type EmHoSo = { id: number; ten: string; lopId: number | null; lop: string | null };
export const nhomPanel = (x: Viec): string | undefined => (/^(meeting_(xep_lich|ket_qua)|yt_tra_lai):/.test(x.key) ? x.key.split(':')[0] : x.loai === 'nguyen-nhan' ? (x.key.startsWith('cause:') ? 'cause' : 'ghi_nhan_xet') : NHOM_PANEL[x.loai]);
/** 41c: việc như dòng của trang Công việc, đủ để đặt tên (`tenViecDu`) và kể ở "Việc khác với HV này"; mở panel vẫn bằng `viecSangPanel`. */
export function viecCoTen(x: Viec, em: EmHoSo): WorkItem | null {
  const w = x.goc && viecSangPanel(x, em);
  return w ? { ...w, tieuDe: '', actionLabel: '', ...(x.kyNang ? { kyNang: [CASE_CATEGORY_SHORT[x.kyNang as CaseCategory] ?? x.kyNang] } : {}), ...x.goc } : null;
}
export function viecSangPanel(x: Viec, em: EmHoSo): WorkItem | null {
  const m = x.mo;
  const group = nhomPanel(x);
  if (!m || !group) return null;
  const nd = m.loai === 'nhap-diem' ? m : null;
  return {
    key: x.key, group, urgency: x.gap === 'qua-han' ? 'overdue' : x.han && x.gap === 'gan' ? 'today' : 'normal',
    studentId: em.id, studentName: em.ten, classId: nd?.classId ?? em.lopId, classCode: em.lop,
    attemptId: null, attemptNo: null, caseId: x.caseId, paId: x.paId, level: null,
    reason: m.loai === 'tinh-hinh' ? m.cauHoi : chuViec(x), actionLabel: x.nut, href: m.loai === 'duong' ? m.href : '',
    tieuDe: chuViec(x), ownerId: x.nguoi.id, owner: x.nguoi.ten, mine: x.cuaBan, due: x.han, statusLabel: '',
    contextLabel: null, count: null,
    ...(nd ? { luot: nd.luot, kn: nd.kns[0], kns: nd.kns, tuanThi: nd.tuanThi, periodId: nd.periodId, kind: nd.kind, soBai: nd.soBai ?? undefined, emIds: [em.id] } : {}),
    ...(m.loai === 'tinh-hinh' ? { viecId: m.viecId } : x.viecId ? { viecId: x.viecId } : {}),
    ...(x.xuLyId ? { xuLyId: x.xuLyId } : {}), ...(x.phoiHopId ? { phoiHopId: x.phoiHopId } : {}),
    /* P1-04: Phối hợp SOS — khoá việc nằm trong khoá dòng (`phoi_hop_sos:{lớp}:{việc}`); Bổ sung hồ sơ — panel lần lượt chỉ em này. */
    ...(group === 'phoi_hop_sos' ? { phoiHop: { kind: '', khoa: x.key.split(':').slice(2).join(':') } } : {}),
    ...(group === 'bo_sung_ho_so' ? { emIds: [em.id] } : {}),
  };
}

/**
 * DẢI TẠM DỪNG (T65, K3-41, mockup 24 D1) — ngay dưới khung thông tin, trên bốn ô: mọi hạn của em đang dừng. Nền vàng nhạt, biểu tượng
 * tạm dừng SVG; dòng phụ: Quay lại học không mở lại việc cũ nào (N539 ①). < 640 px chữ xuống dòng trọn, không dồn.
 */
export function DaiTamDung({ tamDung, onQuayLai }: {
  tamDung: { tu: string; lyDo: string | null; boi: string | null } | null | undefined;
  /** OV-11d (CA2-12): người được Quay lại học (máy chủ `lopHoc.quyen.quayLai`) có nút ngay trên dải. */
  onQuayLai?: () => void;
}) {
  if (!tamDung) return null;
  const ngayDung = ngay(tamDung.tu);
  return (
    <section aria-label={t('Học viên đang tạm dừng')} className="flex items-start gap-2.5 rounded-khung bg-soon-bg px-3 py-2.5 shadow-[inset_3px_0_0_rgb(var(--soon-rgb))]">
      <span className="mt-[3px] text-soon"><IconTamDung /></span>
      <span className="min-w-0 text-[13px] text-slate-100">
        <b className="font-semibold text-soon">{chuTamDung(ngayDung)}</b> · {t('mọi hạn đang dừng')}
        {tamDung.lyDo && <> · {t('lý do:')} <span lang="vi">{tamDung.lyDo}</span></>}
        {tamDung.boi && <> · {t('người ghi:')} {tamDung.boi}</>}
        <span className="block text-[12px] text-slate-400">{t('Quay lại học không mở lại việc cũ')}</span>
      </span>
      {onQuayLai && <button type="button" className="btn btn-sm ml-auto shrink-0 min-h-[44px] sm:min-h-0" onClick={onQuayLai}>{t('Quay lại học')}</button>}
    </section>
  );
}

/**
 * DẢI "n YÊU CẦU CHỜ BẠN DUYỆT" (V1/K3-47, mockup 24 B) — Quản lý quyết ngay trong hồ sơ, đúng thẻ của hộp Chờ duyệt (`TheYeuCau`: Duyệt /
 * Từ chối… / Duyệt = ra lệnh). Nguồn `GET /yeu-cau?studentId=` (đã lọc quyền, quá hạn lên đầu). Nơi gọi chỉ vẽ khi `viewer.coTheDuyet`.
 * Không có thẻ → không vẽ. Xong một thẻ → tải lại dải + hồ sơ.
 */
export function DaiChoDuyet({ studentId, homNay, onDoi, onThemPa }: {
  studentId: number; homNay: string | null; onDoi: () => void;
  /** Thẻ Xin ý kiến có nút "+ Thêm PA" như hộp Chờ duyệt (Q9 — đúng thẻ của hộp). */
  onThemPa?: (caseId: number) => void;
}) {
  const { data, error, reload } = useApi<{ the: TheYeuCauDto[] }>(`/yeu-cau?studentId=${studentId}`, [studentId]);
  const [mo, setMo] = useState(true);
  const ds = data?.the ?? [];
  if (error) return <LoiTaiNho chu={t('Không tải được yêu cầu chờ duyệt.')} onRetry={reload} className="rounded-khung bg-muted-bg px-3 py-[9px]" />;
  if (!ds.length) return null;
  const quaHan = ds.filter((y) => !!y.hanDuyet && !!homNay && y.hanDuyet < homNay).length;
  return (
    <section aria-label={t('Yêu cầu chờ bạn duyệt')} className="rounded-khung bg-muted-bg">
      <button type="button" aria-expanded={mo} onClick={() => setMo(!mo)}
        className="flex w-full flex-wrap items-center gap-x-2.5 gap-y-1 border-0 bg-transparent px-3 py-[9px] text-left text-[13px] text-slate-100">
        {/* CD-GON (M3, M5): "Chờ duyệt" + "n yêu cầu chờ bạn duyệt" nói hai lần → một tên "Chờ bạn duyệt" (như Công việc) + số + số quá hạn đỏ. */}
        <span className="whitespace-nowrap text-[13px] font-semibold text-slate-100">{t('Chờ bạn duyệt')}</span>
        <span className="text-dim">{t('{n} yêu cầu', { n: ds.length })}
          {quaHan > 0 && <span className="font-semibold text-bad"> · {t('{n} quá hạn', { n: quaHan })}</span>}</span>
        <MuiChev noi nho mo={mo} />
      </button>
      {mo && (
        <div className="flex flex-col gap-2 px-2.5 pb-2.5">
          {ds.map((y) => <TheYeuCau key={y.id} yc={y} gon onXong={() => { reload(); onDoi(); invalidate(`/students/${studentId}/y-thuc`); }} onThemPa={onThemPa} />)}
        </div>
      )}
    </section>
  );
}
