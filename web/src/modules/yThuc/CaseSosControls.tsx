import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { MenuDong, type MucMenu } from '../../ui/MenuDong.tsx';
import { Link } from 'react-router-dom';
import { api, invalidate } from '../../lib/api.ts';
import { useToast } from '../../ui/Toast.tsx';
import { DongQuyChe, KhungPanel, KhungTrongThe, Truong, traLaiO, useNhap, useXoaNhap } from '../../ui/KhungPanel.tsx';
import { useLoiForm } from '../../ui/loiForm.tsx';
import { OKhac } from '../../ui/OKhac.tsx';
import { FormPa, NgayKhoa } from '../cases/FormPa.tsx';
import type { CaseDetail } from '../cases/CasePanel.tsx';
import { NutChon } from '../../ui/ui.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { BaoHoanTacCase, CanLam, DiemKq, DongTiep, MucH, NutChu, NutVaTiep, TheMuc, TrangThaiLuu, Trich, TruongDoc, ViecVuaLuu, type DaLuuPanel, type TiepViec } from '../../ui/KhuonViec.tsx';
import { ONgay } from '../../ui/ONgay.tsx';
import { FormDoiPa, useDoiPa } from '../cases/DoiPa.tsx';
import { ChipHan } from '../../ui/Nhan.tsx';
import { ChipSos } from '../../ui/ChipSos.tsx';
import { ChonNhom } from '../fasttrack/NhanXet.tsx';
import { skillShort } from '../../lib/format.ts';
import { CHU_TOI_THIEU_CASE,
  CASE_DISMISS_REASONS, CASE_DISMISS_REASON_LABEL, HOAN_TAC_PA_MS, INTERVENTION_KIND_LABEL, TRAN_CHU,
  dsLoi, duongHoSoHocVien, kiemGhiRoKhac, tenMonNgan, tuanLich, reasonNeedsText,
  datLaiNguoi, khacNguoi, loiFormPa, nguoiCuaPa, nguoiMacDinh, paMoi, paPayload, type GiaTriPa,
  type CaseDismissReason,
} from '@shared/domain/index.ts';
import { laCauMauPaCu } from '@shared/domain/index.ts';
import { chenHan, hanDuyetNgay, quyCheChonPa, quyCheKhongTheoDoi, quyCheXacNhanCase, quyCheXacNhanPa } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { ChuDich, type NguonDich } from '../../ui/ChuDich.tsx';
import { fmtBand } from '../../lib/format.ts';

/**
 * HOAN-TAC-XN: chỗ xác nhận không có dải (lưu xong về Case / sang bước kế) — toast "✓ … · Hoàn tác (n)" 10 giây như dải panel. Lỗi đảo (403 / 409)
 * báo đúng câu máy chủ (lý do + bước tiếp).
 */
function toastHoanTac(toast: ReturnType<typeof useToast>, chu: string, hoanTac: () => Promise<void>) {
  toast.push('ok', chu, { ms: HOAN_TAC_PA_MS, demLui: true, hanhDong: { nhan: t('Hoàn tác'), onBam: () => {
    hoanTac().then(() => toast.push('ok', t('Đã hoàn tác')), (e: any) => toast.push('error', e?.message ?? t('Không lưu được')));
  } } });
}

/** P14 DICH: ô nhận xét của lượt theo kỹ năng Case — Writing có hai ô (Task 1 / 2) nên không có nút ở dòng gộp. */
const oDich = (attemptId: number, topic: string | null | undefined): NguonDich | null =>
  topic === 'listening' || topic === 'reading' || topic === 'speaking' ? { bang: 'assessment_scores', id: attemptId, cot: 'comment', kyNang: topic } : null;

/**
 * CASE TỰ TẠO TỪ SOS (SOS v4, PR-SOS — M7, YC-12.1, 12.3, 12.4, Q28-3; OV-12c khuôn panel v3):
 *   · Case MT: nguyên nhân = nhận xét + nhóm của bài → `XacNhanPaPanel` (bấm thẳng; Sửa PA / Không cần theo dõi trong khối Cần làm);
 *     Case MT chưa có mô tả (bài không nhận xét) → `MoTaCasePanel`.
 *   · Progress Test lớp thường: `XacNhanCasePanel` MỘT bước (nhóm + mô tả + PA Bổ trợ) → PA chạy.
 *   · `KhongTheoDoiForm` → gửi Quản lý duyệt (thẻ Chờ duyệt, 5 ngày) — Case chưa đóng.
 */

const invalidateCases = () => { invalidate('/cases'); invalidate('/students'); invalidate('/tong-quan'); invalidate('/my-work'); invalidate('/yeu-cau'); };

type ChungPanel = {
  hocVien?: string | null; lop?: string | null;
  quayLai?: { nhan: string; onClick: () => void; xem?: boolean };
  onClose: () => void;
};


/** PA theo quy chế như `caseDetail` trả — chỉ các trường panel cần. */
export type PaQuyChe = {
  id: number; kind: string; description: string | null; performer: string | null; performerUserId: number | null;
  /** PR-PA (§8): Số buổi máy gán (sửa được khi xác nhận). */
  soBuoi?: number | null;
  mocChu: string | null; awaitingConfirmation: boolean;
  /** OV-13b: đề xuất đổi PA mới nhất (chờ / bị từ chối kèm lý do). */
  doiPa?: { trangThai: 'cho' | 'tu_choi'; lyDoTuChoi: string | null; yeuCauId: number } | null;
  /** SOS-TAM-PA (chủ SP 11/11): PA của GV đang chạy khác loại PA quy chế — việc "Chọn PA" (Theo PA quy chế · Giữ PA của tôi). */
  chonPa?: { paChay: { id: number; loai: string; ten: string | null; nguoi: string | null }[] } | null;
};

/** Đầu panel v3 cho việc của một Case: chip hạn (chỉ người làm) · tên em (link xem hồ sơ, tách khỏi nút làm) · lớp · ngữ cảnh ("MT2 · Reading"). */
export function dauCase(data: CaseDetail, lop: string | null | undefined, ngCanh: string, lam: boolean) {
  const st = data.student;
  const han = lam ? <ChipHan loai="xac-minh-sos" han={data.sos?.dueOn ?? data.trangThaiV4?.han ?? null} chuThuong /> : null;
  const ten = st ? <Link className="font-bold text-slate-100 no-underline hover:underline" to={duongHoSoHocVien(st.id)}>{st.name}</Link> : null;
  /* U01 #6 (audit 03/11, mockup `.facts`): đầu panel việc của Case = dải sự kiện Học viên · Lớp · Case · Mức · Hạn (nhãn trên, giá trị dưới). */
  const muc = data.sosLevel ? <ChipSos muc={data.sosLevel as 1 | 2 | 3} tinh /> : null;
  return {
    loai: t('Việc'),
    dong2: [ten, lop ?? null, ngCanh],
    su: [[t('Học viên'), ten], [t('Lớp'), lop ?? null],
      data.luot ? [t('Lượt'), [dich(data.luot.dot), data.luot.tuan ? t('tuần {w}', { w: tuanLich(data.luot.tuan) }) : null].filter(Boolean).join(' · ')]
        : ['Case', ngCanh.split(' · ').filter((x) => !/^SOS \d/.test(x)).join(' · ')],
      [t('Mức'), muc], [t('Hạn'), han]] as [string, ReactNode][],
  };
}
/** UI-CONG-VIEC (mockup A1 "Điểm"): "✗ 5.0 / kỳ vọng 6.0 · Target 7.0" — mốc mở / trượt lại mới nhất có band (cùng mốc `ketQuaGanNhat`). */
export function diemCase(data: CaseDetail): ReactNode {
  const m = [...(data.milestones ?? [])].reverse().find((x: any) => (x.kind === 'opened' || x.kind === 'repeat') && x.band != null);
  if (!m) return null;
  const kv = m.expectation != null ? Number(m.expectation) : null;
  const tg = data.cycle?.target_score ?? null;
  return <><DiemKq diem={Number(m.band)} kyVong={kv} />{kv != null ? <span className="text-dim"> / {t('kỳ vọng {kv}', { kv: fmtBand(kv) })}</span> : null}{tg != null ? <span className="text-dim"> · Target {fmtBand(tg)}</span> : null}</>;
}
/** Kết quả gần nhất của Case MT: mốc mở / trượt lại mới nhất có band — "MT2 · R ✗ 5.0 · kỳ vọng 5.5" (điểm tô màu kết quả, P2). */
export function ketQuaGanNhat(data: CaseDetail): ReactNode {
  const m = [...(data.milestones ?? [])].reverse().find((x: any) => (x.kind === 'opened' || x.kind === 'repeat') && x.band != null);
  if (!m) return null;
  const kv = m.expectation != null ? Number(m.expectation) : null;
  return <>MT{m.attemptNo} · {skillShort(data.topic ?? '')} <DiemKq diem={Number(m.band)} kyVong={kv} />{kv != null ? t(' · kỳ vọng {toFixed}', { toFixed: fmtBand(kv) }) : ''}</>;
}

/** Chủ SP 08/12: panel Case cấp chỗ vẽ PA Bổ trợ của form Xác nhận Case ở bước ② (`than`) + nút Sửa ở hàng tiêu đề (`dau`). */
export const BuocPaXacNhan = createContext<{ than: HTMLElement | null; dau: HTMLElement | null } | null>(null);
/** PA thành hai câu đọc được (thay hàng mẩu rời): "Bổ trợ 2 buổi/tuần — chung các môn trượt, trừ buổi Free" · "Trần Ngọc Hà dạy · đến Cuối khoá (W2 OCT)". */
export function cauPa(pa: { description?: string | null; performer?: string | null; mocChu?: string | null }): [string, string] {
  const y = (pa.description ?? '').split(' · ').map((x) => x.trim()).filter((x) => x && !/^đến Cuối khoá$/.test(x));
  const m = pa.mocChu ? dich(pa.mocChu).split(' · ') : [];
  const moc = m.length ? (m.length > 1 ? `${m[0]} (${m.slice(1).join(', ')})` : m[0]) : null;
  return [y.length > 1 ? `${y[0]} — ${y.slice(1).join(', ')}` : y[0] ?? '', [pa.performer ? t('{ten} dạy', { ten: pa.performer }) : null, moc].filter(Boolean).join(' · ')];
}

/**
 * XÁC NHẬN CASE — Progress Test lớp thường (OV-12c, mockup panel v3 §4). MỘT bước, MỘT nút: Nhóm nguyên nhân * (chip, thứ tự chọn — 1 = chính) ·
 * Mô tả ngắn * (≥ CHU_TOI_THIEU_CASE) · Phương án = PA Bổ trợ điền sẵn (FOU chung 2 buổi/tuần GVCN dạy; BE / ELE 1 buổi/tuần/môn GVBM môn), "Sửa" mở ô ngay
 * trong khối (Nội dung · Số buổi · Người dạy — cùng `FormPa`). Lưu: `POST /cases/:id/xac-nhan` → PA Bổ trợ chạy ngay. Case MT không có bước này.
 */
export function XacNhanCasePanel({ data, onXong, tiep, ...chung }: ChungPanel & { data: CaseDetail; onXong: () => void; tiep?: TiepViec }) {
  const toast = useToast();
  const cv = useContext(ViecVuaLuu);   // N272 a5: Hoàn tác → dòng Công việc về chưa xong
  const htCaseLo = useContext(BaoHoanTacCase);
  const { ngan } = useNgayNghiepVu();
  const hanXn = data.sos?.dueOn ?? data.trangThaiV4?.han ?? null;   // cùng hạn chip đầu panel (`dauCase`)
  const caseId = data.id;
  const topic = data.topic ?? data.category ?? '';
  const ct = data.chuongTrinh ?? null;
  const pa = (data.interventions ?? []).find((x: any) => x.kind === 'bo_tro' && x.status === 'planned') ?? null;
  const goc: GiaTriPa | null = pa ? { ...paMoi(pa.kind), description: pa.description ?? '', soBuoi: pa.soBuoi == null ? '' : String(pa.soBuoi), nguoi: nguoiCuaPa(pa) } : null;
  /* HOAN-TAC-XN: mọi ô của form qua `useNhap` theo Case — Hoàn tác trả lại đúng nội dung vừa gửi (`traLaiO`). */
  const o = { nhom: `xac-nhan-case-nhom:${caseId}`, moTa: `xac-nhan-case-mo-ta:${caseId}`, sua: `xac-nhan-case-sua:${caseId}`, pa: `xac-nhan-case-pa:${caseId}` };
  const [nhom, setNhom] = useNhap<string[]>(o.nhom, []);
  const [moTa, setMoTa] = useNhap(o.moTa, '');
  const xoaNhap = useXoaNhap();
  const [sua, setSua] = useNhap(o.sua, false);
  const [v, setV] = useNhap<GiaTriPa | null>(o.pa, goc);
  const [busy, setBusy] = useState(false);
  const [bam, setBam] = useState<'luu' | 'tiep' | null>(null);
  const lf = useLoiForm();
  const loi = [
    ...dsLoi([{ khoa: 'nguyen-nhan', nhan: t('Nhóm nguyên nhân'), chon: true }, { khoa: 'mo-ta', nhan: t('Mô tả ngắn'), toiThieu: CHU_TOI_THIEU_CASE, toiDa: TRAN_CHU.moTaCase }],   // N35 · #4 ngưỡng chung
      { 'nguyen-nhan': nhom[0] ?? '', 'mo-ta': moTa }),
    ...(sua && v && goc ? loiFormPa(v, { goc }) : []),
  ];
  const daSua = !!(nhom.length || moTa.trim() || sua);
  const luu = async (diTiep = false) => {
    lf.bam();
    if (loi.length > 0) return;
    setBusy(true); setBam(diTiep ? 'tiep' : 'luu');
    try {
      let paSua: Record<string, unknown> | undefined;
      if (sua && v && goc) {
        const p = paPayload(v);
        paSua = {
          ...(v.description.trim() !== goc.description.trim() ? { description: p.description } : {}),
          ...(v.soBuoi.trim() !== goc.soBuoi.trim() ? { soBuoi: p.soBuoi } : {}),
          ...(khacNguoi(v.nguoi, goc.nguoi) ? datLaiNguoi(v.nguoi) : {}),
        };
      }
      await api.post(`/cases/${caseId}/xac-nhan`, { nhom, moTa: moTa.trim(), ...(paSua && Object.keys(paSua).length ? { pa: paSua } : {}) });
      invalidateCases();
      const traNhap = xoaNhap();
      const chu = pa ? t('Đã xác nhận Case — PA Bổ trợ bắt đầu từ hôm nay') : t('Đã xác nhận Case');
      /* HOAN-TAC-XN: Case về "Chờ xác nhận Case" (PA Bổ trợ về chờ), chữ mô tả về lại ô khi mở lại việc. */
      const hoanTac = async () => {
        await api.post(`/cases/${caseId}/hoan-tac-xac-nhan`);
        traNhap(); traLaiO(o.nhom, nhom); traLaiO(o.moTa, moTa); traLaiO(o.sua, sua); traLaiO(o.pa, v);
        invalidateCases();
        if (htCaseLo) htCaseLo(data.id); else cv?.bao(null);   // N272 a5: nhóm → HV về "còn n"; một việc → dòng bỏ ✓
      };
      /* "· việc tiếp ›": dải ở đầu việc kế nói kết quả — không thêm toast. */
      if (diTiep && tiep) tiep.lam({ chu, hoanTac });
      else { toastHoanTac(toast, chu, hoanTac); onXong(); }
    } catch (e: any) { toast.push('error', e.message); } finally { setBusy(false); }
  };
  const buoc2 = useContext(BuocPaXacNhan);
  /* Rà #389: chỉ người sửa được PA (`ghiDuoc` = luật Sửa PA) — FOU PA chung do GVCN dạy, GVBM không sửa (không để cả lần xác nhận bị từ chối). */
  const nutSua = pa?.ghiDuoc && !sua ? <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={() => setSua(true)}>{t('Sửa')}</button> : null;
  const [cau1, cau2] = pa ? cauPa(pa) : ['', ''];
  const khoiPa = !pa || !v ? null : !sua ? (
    <div className="the-pa"><div className="px-3.5 py-2.5">
      <p className="m-0 text-[14px] font-semibold text-slate-100">{cau1}</p>
      {cau2 && <p className="m-0 mt-0.5 text-[13px] text-slate-300">{cau2}</p>}
    </div></div>
  ) : (
    <FormPa phang v={v} dat={(p) => setV((x) => (x ? { ...x, ...p } : x))} lf={lf} loi={loi} studentId={data.student?.id} quyChe={{ mocChu: pa.mocChu ?? null }}
      ngay={<NgayKhoa chu={pa.mocChu ?? t('đến Cuối khoá')} />} />
  );
  const nut = <NutVaTiep chu={t('Xác nhận Case')} chuTiep={t('Xác nhận · việc tiếp ›')} busy={busy} bam={bam} tiep={tiep} luu={(x) => void luu(x)} />;
  return (
    <KhungPanel tieuDe={t('Xác nhận Case')} {...chung} onDong={chung.onClose}
      dau={dauCase(data, chung.lop, `Progress · ${tenMonNgan(ct, topic)}`, true)}
      chan={{ v3: true, chinh: <><DongTiep tiep={tiep} chan />{nut}</>, daSua, conThieu: lf.conThieu(loi), dongTren: busy || sua ? <TrangThaiLuu tt={busy ? 'dang' : 'nhap'} onHuy={() => { setSua(false); setV(goc); }} /> : undefined }}>
      <div className="flex flex-col gap-5 pt-4">
        <CanLam>
          <div>
            <span id={`nn-${caseId}`} className="mb-1.5 block text-[13px] font-semibold text-slate-300">{t('Nhóm nguyên nhân')}<span aria-hidden className="text-bad"> *</span></span>
            <div id={lf.oId('nguyen-nhan')} tabIndex={-1}><ChonNhom skill={topic} ct={ct} value={nhom} onChange={setNhom} disabled={busy} nhanId={`nn-${caseId}`} /></div>
            {lf.loiCua(loi, 'nguyen-nhan') && <p className="m-0 mt-1 text-xs text-bad" role="alert">{lf.loiCua(loi, 'nguyen-nhan')}</p>}
          </div>
          <Truong nhan={t('Mô tả ngắn')} batBuoc loi={lf.loiCua(loi, 'mo-ta')} dem={{ co: moTa.trim().length, can: CHU_TOI_THIEU_CASE }}>
            <textarea className="field w-full" rows={2} {...lf.o(loi, 'mo-ta')} value={moTa} disabled={busy} onChange={(e) => setMoTa(e.target.value)}
              placeholder={t('Ví dụ: Đọc chậm, đoán nghĩa từ mới yếu; bỏ trống 5 câu cuối phần Reading')} />
          </Truong>
          {/* Chủ SP 08/12 (PTA): panel Case có bước ② Phương án → PA Bổ trợ vẽ VÀO bước ② (portal: cùng trạng thái form, Xác nhận Case gửi kèm phần sửa) — câu đọc được, "Sửa" ở hàng tiêu đề. */}
          {pa && v && (buoc2?.than ? createPortal(khoiPa, buoc2.than) : <div><span className="mb-1 flex items-center gap-2 text-[13px] font-semibold text-slate-300">{t('Phương án')}{nutSua}</span>{khoiPa}</div>)}
          {pa && v && buoc2?.dau && nutSua && createPortal(nutSua, buoc2.dau)}
          {/* GD-4b Q27: dòng quy chế ngay trên hàng nút (chân v3 để nút trong thân). */}
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5"><span className="flex flex-wrap items-center gap-1.5 max-sm:hidden">{nut}</span><DongQuyChe kieu="i" qc={quyCheXacNhanCase(hanXn ? ngan(hanXn) : null)} /></div>
          <DongTiep tiep={tiep} />
        </CanLam>
      </div>
    </KhungPanel>
  );
}

/**
 * XÁC NHẬN PA — luôn mở panel (OV-13b, mockup OV-13 §9; chủ SP 15/10): PA quy chế điền sẵn loại + mốc; Cần làm = Nội dung / hướng dẫn * (gợi ý
 * `GOI_Y_MO_TA_PA`, ≥ CHU_TOI_THIEU_CASE) · Người dạy (loại có người) · Số buổi (Tutor / Tự học) · Bắt đầu *; nút chính "Xác nhận PA" + "Đề xuất PA khác…" (PA mới +
 * lý do → Quản lý duyệt; PA gốc chờ, chưa chạy) + "Không cần theo dõi…". QL từ chối PA khác → dòng lý do ở đầu, việc quay lại.
 */
/**
 * Góp ý GV 03/12 C (v33 c1e, N97): ba lối ít dùng của Xác nhận PA (Ghi kết quả… · Đề xuất PA khác… · Không cần theo dõi…) vào ⋯ ĐẦU PANEL.
 * Panel có ⋯ đầu (`NganCase`) cấp hàm này — form báo mục của mình theo id PA; không có (panel lô) → ⋯ ngay trong form.
 */
export const MenuPaDau = createContext<((paId: number, muc: MucMenu[] | null) => void) | null>(null);

export function XacNhanPaPanel({ pa, data, onXong, tiep, onGhiKetQua, ...chung }: ChungPanel & { pa: PaQuyChe; data: CaseDetail; onXong: (x?: DaLuuPanel) => void; tiep?: TiepViec;
  /** RKC-2b ③ (chủ SP 11/11): PA đã làm — ghi Kết quả luôn (lưu = Xác nhận PA), không qua bước xác nhận riêng. */
  onGhiKetQua?: () => void }) {
  const { homNay, ngan } = useNgayNghiepVu();
  /* Đợt 8 · N321 (chủ SP 22/12, thay XM-1 v33): Nội dung mở ra trống — GV ghi tập trung phần nào, kiến thức nào; quy chế chỉ là cách thức (thẻ cạnh Loại). */
  const goc: GiaTriPa = { ...paMoi(pa.kind), description: '', soBuoi: pa.soBuoi == null ? '' : String(pa.soBuoi), nguoi: nguoiCuaPa(pa) ?? nguoiMacDinh(pa.kind) };
  /* 6b-3: nội dung đang gõ ở nháp của việc — ✕ khi đang "Xem Case" (form ẩn) vẫn hỏi, mở lại việc thì chữ còn. */
  const [nhap, setV] = useNhap<GiaTriPa>(`xac-nhan-pa:${pa.id}`, goc);
  /* Nháp cũ trên máy còn nguyên câu mẫu (trước N321) → ô trống; chữ GV gõ giữ. */
  const v = laCauMauPaCu(nhap.description) ? { ...nhap, description: '' } : nhap;
  const xoaNhap = useXoaNhap();
  const [batDau, setBatDau] = useNhap(`xac-nhan-pa-bat-dau:${pa.id}`, homNay);
  const [cheDo, setCheDo] = useState<'xac-nhan' | 'doi' | 'ktd'>('xac-nhan');
  /* GD-3 (mockup v21 K4a / K4b): Chọn PA — hai ô chọn, mặc định Theo PA quy chế; dòng quy chế + nút chính đổi theo ô đang chọn. */
  const [chon, setChon] = useState<'quy-che' | 'giu'>('quy-che');
  /* K4b: lý do "Giữ PA của tôi" — không bắt buộc (Q3), ≤ 500 ký tự (N35, máy chủ cũng chặn); nháp của việc như Nội dung PA. */
  const [lyDoGiu, setLyDoGiu] = useNhap(`giu-pa-ly-do:${pa.id}`, '');
  const doi = useDoiPa(pa.kind);
  const [busy, setBusy] = useState(false);
  const [bam, setBam] = useState<'luu' | 'tiep' | null>(null);
  const [loiLuu, setLoiLuu] = useState<string | null>(null);
  const lf = useLoiForm();
  const loi = cheDo === 'doi' ? doi.loi : [
    ...loiFormPa(v, { toiThieu: CHU_TOI_THIEU_CASE }),
    ...(batDau ? [] : [{ khoa: 'bat-dau', nhan: t('Bắt đầu'), lyDo: t('Chọn ngày bắt đầu') }]),
  ];
  const tenLoai = dich(INTERVENTION_KIND_LABEL[pa.kind as keyof typeof INTERVENTION_KIND_LABEL] ?? t('PA theo quy chế'));
  /* SOS-TAM-PA: "Chọn PA" — PA của GV khác loại PA quy chế. "Theo PA quy chế" = Xác nhận PA, chạy CÙNG PA của GV (N157); "Giữ PA của tôi" → QL duyệt 3 ngày. */
  const paGv = pa.chonPa?.paChay.map((g) => ({ id: g.id, kind: g.loai, description: g.ten, performer: g.nguoi })) ?? null;
  const tenGv = paGv ? paGv.map((g) => dich(INTERVENTION_KIND_LABEL[g.kind as keyof typeof INTERVENTION_KIND_LABEL] ?? g.kind)).join(', ') : '';
  const giu = async () => {
    if (lyDoGiu.trim().length > 500) return;   // báo tại ô, chữ giữ
    setBusy(true); setLoiLuu(null);
    try {
      const ct = await api.post<any>(`/interventions/${pa.id}/giu-pa-gv`, { lyDo: lyDoGiu.trim() || undefined });
      xoaNhap();
      invalidateCases();
      const yc = (ct?.interventions ?? []).find((x: any) => x.id === pa.id)?.doiPa?.yeuCauId ?? null;
      onXong({
        chu: t('Đã gửi Head duyệt'),
        phu: chenHan(t('Giữ {gv} · quá {han:giu_pa_gv} chưa trả lời: chốt theo PA của bạn', { gv: tenGv })),
        hoanTac: yc ? async () => { await api.post(`/yeu-cau/${yc}/rut`); invalidateCases(); } : undefined,
      });
    } catch (e: any) { setLoiLuu(e?.message ?? t('Không lưu được')); } finally { setBusy(false); }
  };
  const luu = async (diTiep = false) => {
    lf.bam();
    if (loi.length > 0) return;
    setBusy(true); setLoiLuu(null); setBam(diTiep ? 'tiep' : 'luu');
    try {
      if (cheDo === 'doi') {
        const ct = await api.post<any>(`/interventions/${pa.id}/de-xuat-doi-pa`, doi.payload());
        invalidateCases();
        const yc = (ct?.interventions ?? []).find((x: any) => x.id === pa.id)?.doiPa?.yeuCauId ?? null;
        xoaNhap();
        onXong({
          chu: t('Đã gửi Head duyệt'),
          phu: t('{moi} thay {goc} · Case "Chờ duyệt đổi PA"', { moi: dich(INTERVENTION_KIND_LABEL[doi.v.kind as keyof typeof INTERVENTION_KIND_LABEL] ?? doi.v.kind), goc: tenLoai }),
          /* Hoàn tác = Rút đề xuất (người gửi rút được khi QL chưa trả lời). */
          hoanTac: yc ? async () => { await api.post(`/yeu-cau/${yc}/rut`); invalidateCases(); } : undefined,
        });
      } else {
        const { description, soBuoi } = paPayload(v);
        /* Người: chỉ gửi khi đổi (người máy gán đã nghỉ mà không đụng thì không bị 400); đổi thì đủ ba khoá — trống = xoá người. */
        const ct = await api.post<any>(`/interventions/${pa.id}/xac-nhan-pa`, {
          description, soBuoi, batDau, ...(paGv ? { chon: 'them' } : {}), ...(khacNguoi(v.nguoi, nguoiCuaPa(pa)) ? datLaiNguoi(v.nguoi) : {}),
        });
        invalidateCases();
        const iv = (ct?.interventions ?? []).find((x: any) => x.id === pa.id);
        const traNhap = xoaNhap();
        const x = {
          chu: paGv ? t('Đã chọn PA quy chế') : t('Đã xác nhận PA'),
          phu: [tenLoai, t('từ {tuanLich}', { tuanLich: tuanLich(batDau, homNay) }), iv?.actionDue ? t('hạn kết quả {ngay}', { ngay: ngan(iv.actionDue) }) : null,
            paGv ? t('chạy cùng PA của GV') : null].filter(Boolean).join(' · '),
          /* HOAN-TAC-XN: PA về chờ xác nhận (việc "Xác nhận PA" hiện lại cùng hạn), nội dung đã gõ về lại ô khi mở lại việc. */
          hoanTac: async () => {
            await api.post(`/interventions/${pa.id}/hoan-tac-xac-nhan`);
            traNhap(); traLaiO(`xac-nhan-pa:${pa.id}`, v); traLaiO(`xac-nhan-pa-bat-dau:${pa.id}`, batDau);
            invalidateCases();
          },
        };
        if (diTiep && tiep) tiep.lam(x); else onXong(x);
      }
    } catch (e: any) { setLoiLuu(e?.message ?? t('Không lưu được')); } finally { setBusy(false); }
  };
  /* Đề xuất PA khác gửi Quản lý duyệt — việc chưa xong (PA gốc chờ duyệt), không có "· việc tiếp ›". */
  const giuPa = !!paGv && chon === 'giu';
  /* v33 c1e: ba lối ít dùng → ⋯ (đầu panel khi có). Hàm bấm qua ref — mục báo lên cha không đổi theo từng lần vẽ. */
  const baoMenu = useContext(MenuPaDau);
  const goi = useRef({ ghi: onGhiKetQua, doi: () => {}, ktd: () => {} });
  goi.current = { ghi: onGhiKetQua, doi: () => { setCheDo('doi'); lf.datLai(); }, ktd: () => setCheDo('ktd') };
  const hienPhu = cheDo === 'xac-nhan' && !giuPa;
  const mucPhu: MucMenu[] = hienPhu ? [
    ...(onGhiKetQua ? [{ key: 'ghi-kq', nhan: t('Ghi kết quả…'), onChon: () => goi.current.ghi?.() }] : []),
    { key: 'doi-pa', nhan: t('Đề xuất PA khác…'), onChon: () => goi.current.doi() },
    { key: 'ktd', nhan: t('Không cần theo dõi…'), onChon: () => goi.current.ktd() },
  ] : [];
  useEffect(() => {
    if (!baoMenu) return undefined;
    baoMenu(pa.id, mucPhu.length ? mucPhu : null);
    return () => baoMenu(pa.id, null);
  }, [baoMenu, pa.id, hienPhu, !!onGhiKetQua]);   // eslint-disable-line react-hooks/exhaustive-deps
  const nut = cheDo === 'doi' || giuPa ? (
    <button type="button" className="btn btn-primary min-h-[40px] px-4 font-bold" disabled={busy} onClick={() => void (cheDo === 'doi' ? luu() : giu())}>
      {busy ? t('Đang gửi…') : t('Gửi Head duyệt')}
    </button>
  ) : <NutVaTiep chu={t('Xác nhận PA')} chuTiep={t('Xác nhận · việc tiếp ›')} busy={busy} bam={bam} tiep={tiep} luu={(x) => void luu(x)} />;
  const daSua = cheDo === 'doi' ? doi.daSua : giuPa ? !!lyDoGiu.trim() : !!v.description.trim();
  const theoLuot = data.nguyenNhanTheoLuot ?? [];
  const tuChoi = pa.doiPa?.trangThai === 'tu_choi' ? pa.doiPa : null;
  /* Nguyên nhân chính trước (cùng thứ tự `DongNguyenNhan`); "Xem Case" của panel việc nằm dưới Mô tả (mockup A1), không ở đầu panel. */
  const nn = [...(data.issues ?? [])].sort((a: any, b: any) => (a.role === 'primary' ? -1 : 0) - (b.role === 'primary' ? -1 : 0));
  const xemCase = chung.quayLai?.xem ? chung.quayLai.onClick : null;
  /* CASE-PA-UI: form nằm trong thẻ PA của panel Case — Case và tên PA đã ở ngay trên, không lặp. */
  const trongThe = useContext(KhungTrongThe);
  return (
    <KhungPanel tieuDe={paGv ? t('Chọn PA · {kn}', { kn: data.categoryLabel ?? '' }) : t('Xác nhận PA · {kn}', { kn: data.categoryLabel ?? '' })} {...chung} quayLai={xemCase ? undefined : chung.quayLai} onDong={chung.onClose}
      /* GD-4b: Q16 / Q17 Chọn PA · Q14 Xác nhận PA (ngày Bắt đầu đang chọn) · Không cần theo dõi: câu Q15 nằm trong form đó. */
      quyChe={cheDo !== 'xac-nhan' ? null : paGv ? quyCheChonPa(giuPa) : quyCheXacNhanPa(batDau && batDau !== homNay ? ngan(batDau) : null)}
      dau={dauCase(data, chung.lop, [`MT${data.tenSos?.mt ?? data.attemptNo ?? ''}`, data.categoryLabel ?? ''].filter(Boolean).join(' · '), true)}
      /* U01 #6 / #23 (audit 03/11, khung A1 · C1): chân dính MỘT hàng — trạng thái lưu / "Tiếp: …" trái · Xác nhận PA (phụ) · Xác nhận · việc tiếp › (chính). */
      chan={cheDo === 'ktd' ? undefined : { huy: null, daSua, conThieu: lf.conThieu(loi), chinh: nut,
        trai: busy || loiLuu || daSua ? <TrangThaiLuu tt={busy ? 'dang' : loiLuu ? 'loi' : 'nhap'} loi={loiLuu} onThuLai={() => void luu(bam === 'tiep')} />
          : cheDo === 'xac-nhan' ? <DongTiep tiep={tiep} chan /> : undefined }}>
      <div className="flex flex-col gap-6 pt-4">
        {tuChoi && (
          <p className="m-0 rounded-lg bg-late-bg px-3 py-2 text-[13px] text-slate-200" role="status">
            <b className="font-semibold text-late">{t('Head từ chối PA khác')}</b>{tuChoi.lyDoTuChoi ? ` · “${tuChoi.lyDoTuChoi}”` : ''}
          </p>
        )}
        {/* U01 #6 / #28 (mockup A1 `.khoi-pn`): CASE trước — trường tách rõ, không nền: Điểm · Nguyên nhân (chip) · Mô tả (trích + Xem Case); Phương án sau. */}
        {!trongThe && <section aria-label="Case">
          <MucH>Case</MucH>
          <TruongDoc dong={[
            [t('Điểm'), diemCase(data)],
            [t('Nguyên nhân'), nn.length ? <span className="flex flex-wrap gap-1.5">{nn.map((x) => <TheMuc key={x.code}>{dich(x.label)}</TheMuc>)}</span> : null],
            [t('Mô tả'), nn[0]?.observation || xemCase ? <>
              {nn[0]?.observation && <Trich><ChuDich chu={nn[0].observation} nguon={{ bang: 'case_issues', id: nn[0].id, cot: 'observation' }} /></Trich>}
              {xemCase && <button type="button" className="link mt-1 min-h-[44px] appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold sm:min-h-0" onClick={xemCase}>{t('Xem Case')}</button>}
            </> : null],
            [t('Nhận xét GV phụ trách'), nn[0]?.nhanXetPhuTrach ? <ChuDich chu={nn[0].nhanXetPhuTrach} nguon={data.attemptId ? { bang: 'assessment_scores', id: data.attemptId, cot: 'nhan_xet_phu_trach', kyNang: 'speaking' } : null} /> : null],
            [t('Theo lượt'), theoLuot.length > 1 ? (
              <ul className="m-0 list-none space-y-1 p-0 text-sm">
                {theoLuot.map((x) => <li key={x.attemptId}><b className="font-semibold">{x.luot}</b>: {x.nhom.map((g) => g.label).join(' · ') || '—'}{x.nhanXet ? <> — “<ChuDich chu={x.nhanXet} nguon={oDich(x.attemptId, data.topic)} />”</> : ''}</li>)}
              </ul>
            ) : null],
          ]} />
        </section>}
        <section className="flex flex-col gap-4" aria-label={t('Phương án')}>
          {cheDo === 'ktd' ? (
            <KhongTheoDoiForm caseId={data.id} onClose={() => setCheDo('xac-nhan')} onDone={() => onXong({ chu: t('Đã gửi Head duyệt'), phu: t('Không cần theo dõi') })} />
          ) : cheDo === 'doi' ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <MucH>{t('Đề xuất PA khác')}</MucH>
                <span className="flex-1" />
                <NutChu onClick={() => { setCheDo('xac-nhan'); lf.datLai(); }}>{t('‹ Xác nhận PA gốc')}</NutChu>
              </div>
              <FormDoiPa d={doi} lf={lf} studentId={data.student?.id} chuNgay={t('ngày Head duyệt')} />
              <p className="m-0 text-xs text-slate-400">{t('Nếu gửi: {goc} chờ, chưa chạy · Case "Chờ duyệt đổi PA"', { goc: tenLoai })}</p>
            </>
          ) : (
            <>
              {paGv && (
                <div className="flex flex-col gap-1.5">
                <span id={`chon-pa-${pa.id}`} className="text-[13px] font-semibold text-slate-200">{t('Phương án')}</span>
                <div role="radiogroup" aria-labelledby={`chon-pa-${pa.id}`} className="grid gap-2 sm:grid-cols-2" data-chon-pa>
                  {([['quy-che', t('Theo PA quy chế'), [tenLoai, pa.soBuoi && pa.kind !== 'tutor' ? t('{n} buổi', { n: pa.soBuoi }) : null].filter(Boolean).join(' · ')],
                    ['giu', t('Giữ PA của tôi'), paGv.map((g) => [dich(INTERVENTION_KIND_LABEL[g.kind as keyof typeof INTERVENTION_KIND_LABEL] ?? g.kind), g.description, g.performer].filter(Boolean).join(' · ')).join(', ')]] as const).map(([k, ten, phu]) => (
                    <button key={k} type="button" role="radio" aria-checked={chon === k} disabled={busy} onClick={() => setChon(k)}
                      className={`grid min-h-[64px] content-start gap-0.5 rounded-[10px] border px-3 pb-2.5 pt-2.5 text-left appearance-none disabled:cursor-not-allowed disabled:opacity-50 ${chon === k ? 'border-[color:var(--accent)] bg-[color:var(--accent-soft)] shadow-[0_0_0_1px_var(--accent)]' : 'border-[color:var(--line-strong)] surface-2 hover:border-[color:var(--accent)]'}`}>
                      <span className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                        <span aria-hidden className={`h-3.5 w-3.5 shrink-0 rounded-full border-[1.5px] ${chon === k ? 'border-[4px] border-[color:var(--accent)]' : 'border-[color:var(--o-vien,var(--line-strong))]'}`} />{ten}
                      </span>
                      <span className="pl-[22px] text-[13px] leading-snug text-slate-400">{phu}</span>
                      {k === 'quy-che' && <span className="ml-[22px] mt-1 justify-self-start rounded border px-[5px] text-xs font-semibold leading-4 text-slate-500" style={{ borderColor: 'var(--line-strong)' }}>{t('Mặc định')}</span>}
                    </button>
                  ))}
                </div>
                </div>
              )}
              {giuPa && (
                <Truong nhan={t('Lý do')} dem={{ co: lyDoGiu.trim().length, toiDa: 500 }}
                  loi={lyDoGiu.trim().length > 500 ? t('Tối đa {toiDa} ký tự (đang có {n})', { toiDa: 500, n: lyDoGiu.trim().length }) : undefined}>
                  <textarea className="field w-full" rows={2} value={lyDoGiu} readOnly={busy} onChange={(e) => setLyDoGiu(e.target.value)} />
                </Truong>
              )}
              {!giuPa && <>
              {/* Mockup A1: "Phương án · Học Tutor" + thẻ "theo quy chế" · mốc — KHÔNG hộp lồng vạch trái. */}
              {!trongThe && <MucH>{t('Phương án · {loai}', { loai: tenLoai })}<TheMuc>{t('theo quy chế')}</TheMuc>{pa.mocChu && <TheMuc>{dich(pa.mocChu)}</TheMuc>}</MucH>}
              <FormPa phang xacNhan v={v} dat={(p) => setV((x) => ({ ...x, ...p }))} lf={lf} loi={loi} toiThieu={CHU_TOI_THIEU_CASE} studentId={data.student?.id}
                ngay={(
                  <Truong nhan={t('Bắt đầu')} batBuoc loi={lf.loiCua(loi, 'bat-dau')}>
                    <ONgay kieu="ngay" value={batDau} onChange={setBatDau} toiThieu={homNay} ariaLabel={t('Bắt đầu')} id={lf.oId('bat-dau')} />
                  </Truong>
                )} />
              {/* v33 c1e: không có ⋯ đầu panel (panel lô) → ⋯ ngay dưới form. */}
              {!baoMenu && <div className="-mt-1 flex justify-end"><MenuDong giuMenu nhan={t('Thao tác phụ')} muc={mucPhu} /></div>}
              </>}
            </>
          )}
        </section>
      </div>
    </KhungPanel>
  );
}

/**
 * `KHÔNG CẦN THEO DÕI…` (S4-5, YC-12.4) — lý do chọn nhanh (Khác cần ghi rõ) rồi GỬI QUẢN LÝ DUYỆT. Case chưa đóng: hàng Case thành
 * "Chờ Quản lý duyệt · không theo dõi"; kết quả xem ở Yêu cầu của tôi.
 */
export function KhongTheoDoiForm({ caseId, onClose, onDone }: { caseId: number; onClose: () => void; onDone?: () => void }) {
  const toast = useToast();
  const [reason, setReason] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [daBam, setDaBam] = useState(false);

  const loiGhiRo = reasonNeedsText(reason) ? kiemGhiRoKhac(text) : null;
  const thieu = !reason ? t('Chọn một lý do.') : null;

  const gui = async () => {
    setDaBam(true);
    if (thieu || loiGhiRo) return;
    setBusy(true);
    try {
      await api.post(`/cases/${caseId}/dismiss`, { reasonCode: reason, reasonText: reasonNeedsText(reason) ? text.trim() : undefined });
      invalidateCases();
      toast.push('ok', t('Đã gửi Head duyệt — xem ở Yêu cầu của tôi'));
      onClose(); onDone?.();
    } catch (e: any) { toast.push('error', e.message); } finally { setBusy(false); }
  };

  return (
    <div className="space-y-2 rounded-lg p-2.5" style={{ background: 'var(--surface-2)' }} role="group" aria-label={t('Không cần theo dõi')}>
      <p className="m-0 text-xs text-slate-300">{t('Không cần theo dõi Case này vì:')}</p>
      <div className="flex flex-wrap gap-1.5">
        {CASE_DISMISS_REASONS.map((r) => (
          <NutChon key={r} nho chon={reason === r} onClick={() => setReason(r)}>
            {CASE_DISMISS_REASON_LABEL[r as CaseDismissReason]}
          </NutChon>
        ))}
      </div>
      <OKhac hien={reasonNeedsText(reason)} value={text} onChange={setText} goiY={t('Ví dụ: HV nghỉ ốm cả tuần Test')} loi={daBam ? loiGhiRo : null} />
      {daBam && thieu && <p className="m-0 text-xs text-bad" role="alert">{thieu}</p>}
      {/* GD-4b Q15: dòng quy chế ngay trên hàng nút. */}
      <DongQuyChe px="px-0" qc={quyCheKhongTheoDoi(hanDuyetNgay())} />
      <div className="flex gap-1.5">
        <button type="button" className="btn btn-sm" onClick={onClose} disabled={busy}>{t('Đóng')}</button>
        <button type="button" className="btn btn-sm btn-primary" disabled={busy} onClick={gui}>{t('Gửi Head duyệt')}</button>
      </div>
    </div>
  );
}
