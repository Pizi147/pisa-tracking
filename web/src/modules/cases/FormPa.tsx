import { useId, type ReactNode } from 'react';
import { ChonNguoi } from '../../ui/PeoplePicker.tsx';
import { Khoi, Truong } from '../../ui/KhungPanel.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import type { useLoiForm } from '../../ui/loiForm.tsx';
import { OKhac } from '../../ui/OKhac.tsx';
import { OMau } from '../../ui/OMau.tsx';
import { NutChon } from '../../ui/ui.tsx';
import { CHU_TOI_THIEU_CASE,
  INTERVENTION_KIND_LABEL, TEN_PA_TOI_DA, MAU_NOI_DUNG_PA, chuThat,
  coNguoiDay, coSoBuoi, interventionKindsFor, khacNguoi, nguoiMacDinh, nhanNguoiDay, nhatKyPa,
  type GiaTriPa, type KetQuaNhatKy, type LoiTruong, type PaNhatKy,
} from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';

/**
 * MỘT FORM PA (PR-PA §8, mockup pa-dong-bo mục 3–7) — Thêm PA · Sửa PA · Thay PA · Xác nhận PA · Điều chỉnh dùng chung khối này:
 * "Phương án" (Loại · Nội dung · Số buổi) + "Người và thời gian" (Người dạy / Người thực hiện · Ngày bắt đầu do nơi gọi đưa vào).
 * Ô hiện theo Loại (`coSoBuoi`, `coNguoiDay`, `nhanNguoiDay`); đổi Loại giữ chữ Nội dung. Không có ô Người theo dõi.
 * Luật thuần (giá trị, lỗi, thân gửi) ở `shared/domain/paDongBo.ts`: `paMoi`, `loiFormPa`, `paPayload`, `thanSuaPa`.
 */

/** Góp ý GV 03/12 (v33 c1 · c2d): ô ít dùng gập vào "Thêm chi tiết" — Xác nhận / Thêm PA và Kết quả cuối Bổ trợ miễn phí (Người dạy). `mo`: ô trong có lỗi → mở. */
export function ThemChiTiet({ tom, mo, children }: { tom: string; mo?: boolean; children: ReactNode }) {
  return (
    <details className="them-ct group rounded-khung border" style={{ borderColor: 'var(--line)' }} open={mo || undefined}>
      <summary className="flex min-h-[44px] cursor-pointer list-none items-center gap-2 px-3.5 text-[13px] font-semibold text-slate-200 sm:min-h-[40px] [&::-webkit-details-marker]:hidden">
        <span aria-hidden className="inline-block transition-transform group-open:rotate-90">›</span><span className="shrink-0 whitespace-nowrap">{t('Thêm chi tiết')}</span><span className="min-w-0 truncate font-normal text-slate-400">{tom}</span>
      </summary>
      <div className="flex flex-wrap items-start gap-3.5 px-3.5 pb-3 pt-1 max-sm:flex-col max-sm:items-stretch">{children}</div>
    </details>
  );
}

const tenLoai = (k: string) => INTERVENTION_KIND_LABEL[k as keyof typeof INTERVENTION_KIND_LABEL] ?? k;

export function FormPa({ v, dat, lf, loi, chonLoai, quyChe, toiThieu = CHU_TOI_THIEU_CASE, daDay = 0, ngay, luat, cuoi, phang, studentId, tienTo = '', xacNhan = false, gonThem = false, goc, dsLoai, nhanLoai = t('Loại PA') }: {
  v: GiaTriPa; dat: (p: Partial<GiaTriPa>) => void;
  lf: ReturnType<typeof useLoiForm>; loi: readonly LoiTruong[];
  /** Thêm PA / Thay PA: chọn Loại. Không có = Loại khoá (Sửa PA, Xác nhận PA); `phang` mà không chọn Loại (Điều chỉnh) = không có ô Loại. */
  chonLoai?: boolean;
  /** PA theo quy chế (khoá có chữ "theo quy chế"; không có Thay PA nên phụ nói mốc). */
  quyChe?: { mocChu: string | null } | null;
  toiThieu?: number;
  /** Số buổi đã dạy (Sửa PA): Số buổi không nhỏ hơn. */
  daDay?: number;
  /** Ô Ngày bắt đầu (`ChonNgayGan` hoặc `NgayKhoa`) hay ô thay nó; không có = Thay PA (PA mới chạy từ Ngày ghi). */
  ngay?: ReactNode;
  /** ⓘ của khối Phương án · dòng cuối khối Người và thời gian. */
  luat?: ReactNode; cuoi?: ReactNode;
  /** Trong khối con (Thay PA, Điều chỉnh): không chia khối. */
  phang?: boolean;
  studentId?: number | null;
  /** Khoá ô lỗi riêng (cùng `tienTo` của `loiFormPa`) khi form nằm trong panel khác — Thay PA trong Kết quả: 'moi-'. */
  tienTo?: string;
  /** Xác nhận PA. TU11 (chủ SP 19/11, mockup Ⓣ1 B1): PA Tutor không còn ô Số buổi khi xác nhận — số buổi ghi "a / b" ở Kết quả. */
  xacNhan?: boolean;
  /** Góp ý GV 03/12 C (v33 c1g) — Thêm PA gọn như Xác nhận PA (Thêm chi tiết). */
  gonThem?: boolean;
  /** N339 (chủ SP 22/12): chọn PA không hỏi Người dạy, Số buổi — hai ô chỉ hiện khi PA đang có (`goc`) đã mang giá trị đó, để sửa / xoá được. */
  goc?: GiaTriPa;
  /** Form Kết quả PA: loại được chọn và nhãn "Phương án mới"; chưa chọn loại (`kind` trống) thì chưa có ô Nội dung. */
  dsLoai?: readonly string[]; nhanLoai?: string;
}) {
  const k = (x: string) => tienTo + x;
  const kinds = interventionKindsFor();
  const nhanNguoi = nhanNguoiDay(v.kind);
  /* Đổi Loại: Nội dung giữ; người còn là mặc định của loại cũ thì đổi theo mặc định của loại mới. */
  /* Đợt 8 · N321: Nội dung GV tự ghi — đổi Loại giữ chữ đang gõ (bỏ câu mẫu). */
  const doiLoai = (k: string) => dat({ kind: k, ...(khacNguoi(v.nguoi, nguoiMacDinh(v.kind)) ? {} : { nguoi: nguoiMacDinh(k) }) });
  const gon = xacNhan || gonThem;

  /* PA "Khác" (T13, Đợt 39b): Tên phương án ngay dưới Loại; máy chủ ghép "{tên} — {mô tả}" (Q9). */
  const oTen = (
    <OKhac hien={v.kind === 'other_proposal'} value={v.ghiRo} onChange={(x) => dat({ ghiRo: x })} nhan={t('Tên phương án')} goiY={t('Ví dụ: Học kèm 1-1 với Tutor')} toiDa={TEN_PA_TOI_DA}
      id={lf.oId(k('ghi-ro'))} onBlur={lf.roi(k('ghi-ro'))} khongBaoLoi={!loi.some((x) => x.khoa === k('ghi-ro'))} loi={lf.loiCua(loi, k('ghi-ro'))} />
  );
  const loai = chonLoai ? (
    <div>
      {/* S4-GD (Tutor 20/11, đề xuất 6): chip một hàng (xuống dòng khi hẹp) thay ô thả — chọn là xong; loại cần Head duyệt ghi ngay trên chip. Giá trị gửi lên (`kind`) và mọi nhánh ô theo loại giữ nguyên. */}
      <Truong nhan={nhanLoai} batBuoc as="div" loi={lf.loiCua(loi, k('loai'))}>
        <div {...lf.o(loi, k('loai'))} tabIndex={-1} role="group" aria-label={nhanLoai} className="flex flex-wrap gap-1.5 outline-none">
          {(dsLoai ?? [...kinds.selfServe, ...kinds.proposals]).map((k) => (
            <NutChon key={k} nho chon={v.kind === k} onClick={() => doiLoai(k)}>
              {(kinds.proposals as readonly string[]).includes(k) ? t('{tenLoai} · cần Head duyệt', { tenLoai: tenLoai(k) }) : tenLoai(k)}
            </NutChon>
          ))}
        </div>
      </Truong>
      {oTen}
    </div>
  ) : <>
    {!phang && <OKhoa nhan={t('Loại PA')} chu={tenLoai(v.kind)} sau={quyChe ? t('theo quy chế') : undefined}
      phu={quyChe ? (quyChe.mocChu ? t('Kết thúc theo quy chế: {mocChu}', { mocChu: dich(quyChe.mocChu) }) : undefined) : t('Đổi loại: Kết quả › Thay PA')} />}
    {oTen}
  </>;

  const noiDung = v.kind && (
    <Truong nhan={t('Nội dung')} batBuoc loi={lf.loiCua(loi, k('noi-dung'))} dem={{ co: chuThat(v.description, MAU_NOI_DUNG_PA).length, can: toiThieu }}>
      <OMau mau={MAU_NOI_DUNG_PA} rows={2} {...lf.o(loi, k('noi-dung'))} value={v.description} onChange={(x) => dat({ description: x })} />
    </Truong>
  );
  /* UI-CONG-VIEC (mockup U01): bỏ câu "Có số buổi thì web đếm…" — không đổi quyết định; giữ câu chặn khi đã dạy. */
  /* TU11 (mockup Ⓣ1 B3, XM-9): PA Tutor — "Tổng số buổi" tuỳ chọn (đếm "Đã học x / tổng"); PA loại khác giữ "Số buổi".
     Rà #1872 P2-17: PA Tutor có mốc quy chế SOS không đếm tổng (`coTongBuoi`) — Sửa / Điều chỉnh không hiện ô (số cũ là "/ 2 tuần", chỉ điền sẵn "b"). */
  const soBuoi = coSoBuoi(v.kind) && !!goc?.soBuoi.trim() && !(v.kind === 'tutor' && (xacNhan || quyChe || v.quyCheSos)) ? (
    <Truong nhan={v.kind === 'tutor' ? t('Tổng số buổi') : t('Số buổi')} tuyChon loi={lf.loiCua(loi, k('so-buoi'))}
      phu={daDay > 0 ? t('Đã dạy {daDay} buổi — không nhỏ hơn {daDay}', { daDay }) : undefined}>
      <input className={`field tabular-nums ${phang ? 'w-full' : 'w-24'}`} inputMode="numeric" maxLength={2} {...lf.o(loi, k('so-buoi'))} value={v.soBuoi}
        onChange={(e) => dat({ soBuoi: e.target.value })} placeholder="—" />
    </Truong>
  ) : null;
  const phuongAn = <>{loai}{noiDung}{soBuoi}</>;

  const nguoi = coNguoiDay(v.kind) && goc?.nguoi ? (
    <Truong nhan={nhanNguoi} tuyChon as="div" loi={lf.loiCua(loi, k('nguoi'))}
      phu={!phang && nhanNguoi === 'Người dạy' && !v.nguoi ? t('Chưa biết ai dạy thì để trống — ghi ở Kết quả từng tuần') : undefined}>
      {/* key: đổi nhãn (Người dạy ↔ Người thực hiện) thì ô vẽ lại đúng trạng thái trống / có tên. */}
      <ChonNguoi key={nhanNguoi} nhom="giao_vien" studentId={studentId} cungChiNhanh={v.kind === 'bo_tro'} value={v.nguoi} onChange={(x) => dat({ nguoi: x })}
        choTrong={t('Để trống')} placeholder={t('Chưa chọn · gõ tên để tìm')} ariaLabel={nhanNguoi}
        id={lf.oId(k('nguoi'))} onBlur={lf.roi(k('nguoi'))} invalid={!!lf.loiCua(loi, k('nguoi'))} />
    </Truong>
  ) : null;
  /* Ô người và Ngày bắt đầu mỗi ô một hàng: chữ phụ dưới Người dạy (mockup a1440) không bị cắt ở nửa cột. */
  const nguoiVaNgay = nguoi || ngay ? <>{nguoi}{ngay}</> : null;

  /* UI-CONG-VIEC (mockup U01 A1, PTA 04/11): trong khối con — Số buổi · Người · Bắt đầu MỘT hàng (≥ 640), 375 mỗi ô một hàng. */
  if (phang) {
    return (
      <div className="space-y-4">
        {loai}{noiDung}
        {gon ? <>
          {/* Góp ý GV 03/12 C (v33 c1 · c1f): Xác nhận PA — Bắt đầu một hàng; Người dạy / Số buổi (ít dùng) gập vào "Thêm chi tiết". */}
          {ngay && <div className="w-[200px] max-sm:w-full">{ngay}</div>}
          {(soBuoi || nguoi) && (
            <ThemChiTiet tom={[nguoi ? dich(nhanNguoi) : null, soBuoi ? t('Số buổi') : null].filter(Boolean).join(' · ')}>
              {nguoi && <div className="min-w-[180px] flex-1">{nguoi}</div>}
              {soBuoi && <div className="w-[140px] max-sm:w-full">{soBuoi}</div>}
            </ThemChiTiet>
          )}
        </> : (soBuoi || nguoi || ngay) && (
          <div className="flex flex-wrap items-start gap-3.5 max-sm:flex-col max-sm:items-stretch">
            {soBuoi && <div className="w-[140px] max-sm:w-full">{soBuoi}</div>}
            {nguoi && <div className="min-w-[180px] flex-1">{nguoi}</div>}
            {ngay && <div className="w-[200px] max-sm:w-full">{ngay}</div>}
          </div>
        )}
        {cuoi}
      </div>
    );
  }
  return <>
    <Khoi tieuDe={t('Phương án')} luat={luat}>{phuongAn}</Khoi>
    {(nguoiVaNgay || cuoi) && <Khoi tieuDe={t('Người và thời gian')}>{nguoiVaNgay}{cuoi}</Khoi>}
  </>;
}

/** Ngày bắt đầu KHOÁ (Xác nhận PA; Sửa PA đã có Kết quả): chữ mã tuần · ngày + phụ. Còn đổi được thì nơi gọi dùng `ChonNgayGan`. */
export function NgayKhoa({ chu, phu }: { chu: string; phu?: string }) {
  return <OKhoa nhan={t('Ngày bắt đầu')} chu={chu} phu={phu} />;
}

/**
 * Ô KHOÁ (Loại PA, Ngày bắt đầu): ô `readOnly` vào được vòng Tab, nhãn bọc ô (trình đọc nghe "Loại PA, Tutor, chỉ đọc"),
 * chữ phụ nối qua `aria-describedby`. Phụ vẽ ngoài `Truong` (cùng lớp chữ phụ của `Truong`) để không lẫn vào tên ô.
 */
export function OKhoa({ nhan, chu, phu, sau }: { nhan: string; chu: string; phu?: string; sau?: string }) {
  const idPhu = useId();
  return (
    <div>
      <Truong nhan={nhan}>
        <span className="relative block">
          <input readOnly aria-readonly className={`field w-full cursor-not-allowed truncate tabular-nums text-slate-300 ${sau ? 'pr-28' : 'pr-8'}`}
            value={chu} aria-describedby={phu ? idPhu : undefined} />
          <span className="pointer-events-none absolute inset-y-0 right-3 inline-flex items-center gap-1 text-xs text-slate-500"><KhoaNho />{sau}</span>
        </span>
      </Truong>
      {phu && <span id={idPhu} className="mt-1 block truncate text-xs text-slate-500">{phu}</span>}
    </div>
  );
}

/** Vạch buổi 120 × 6 (mockup `.vach`): chưa đủ màu nhấn · đủ xanh · vượt cam. Chữ bên cạnh đã nói số, nên vạch ẩn với trình đọc. */
export function VachBuoi({ da, tong, tt }: { da: number; tong: number; tt: 'chua' | 'du' | 'vuot' }) {
  const mau = tt === 'du' ? 'bg-ok' : tt === 'vuot' ? 'bg-late' : 'bg-[color:var(--accent)]';
  return (
    <span aria-hidden className="relative block h-1.5 w-[120px] shrink-0 overflow-hidden rounded-full" style={{ background: 'var(--line-strong)' }}>
      <i className={`absolute inset-y-0 left-0 rounded-full ${mau}`} style={{ width: `${Math.min(100, Math.round((da / tong) * 100))}%` }} />
    </span>
  );
}

/** Ổ khoá 12px nét 1.5 — PA theo quy chế, ô khoá (thay emoji: ký tự nhỏ không đồng nét với bộ biểu tượng). */
export function KhoaNho() {
  return (
    <svg aria-hidden viewBox="0 0 12 12" width="12" height="12" className="shrink-0">
      <rect x="2.25" y="5.25" width="7.5" height="5.5" rx="1" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M4 5.25V3.75a2 2 0 0 1 4 0v1.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

/**
 * NHẬT KÝ PA (mockup §6) — MỘT khối dùng chung: Sửa PA, và dòng PA ở panel Case ("Nhật ký PA (n)", `soDongNhatKyPa`).
 * Mới nhất lên trên: "<b>06/10 · Phạm Thu Trang</b> · Kết quả W1 OCT · dạy 3 buổi". Luật dựng dòng ở `nhatKyPa` (shared).
 */
export function NhatKyPa({ pa, ketQua }: { pa: PaNhatKy; ketQua: readonly KetQuaNhatKy[] }) {
  const { homNay, ngan } = useNgayNghiepVu();
  return (
    <ol className="m-0 flex list-none flex-col gap-0.5 p-0 text-xs text-slate-500">
      {nhatKyPa(pa, ketQua, homNay).map((d) => (
        <li key={d.khoa} className="break-words"><b className="font-semibold text-slate-300 tabular-nums">{d.ngay ? ngan(d.ngay) : '—'} · {d.ai}</b> · {dich(d.chu)}</li>
      ))}
    </ol>
  );
}
