import { useState } from 'react';
import { api, invalidate } from '../../lib/api.ts';
import { useToast } from '../../ui/Toast.tsx';
import { Truong } from '../../ui/KhungPanel.tsx';
import { HopBoChu, Modal } from '../../ui/Drawer.tsx';
import { ONgay } from '../../ui/ONgay.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { addDaysStr } from '../../lib/format.ts';
import { useLoiForm } from '../../ui/loiForm.tsx';
import { BadgeHan, Nhan } from '../../ui/Nhan.tsx';
import { chuSauThi, kemGio, ngay, type GiaiDoanSauThi } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';

/** Thông tin hạn sau thi mà nơi gọi đã có (việc Công việc, panel Bước tiếp, panel một em, hồ sơ). */
export type HanSauThi = { cycleId: number; han: string | null; gio?: string | null; daGiaHan: boolean };

/**
 * HỘP GIA HẠN SAU THI (OV-13q, mẫu "Dời hạn chấm" + hộp nhỏ "Kết thúc PA"): Hạn mới (ô gõ được + lịch, mặc định hạn đang áp dụng + 7) · Lý do tuỳ chọn ·
 * Lưu / Bỏ gia hạn (khi đã gia hạn). Hộp cạnh ngày hạn vừa bấm (`Modal` có `neo`, v60 B1) — không đóng, không phủ panel (6c lỗi 9). Máy chủ kiểm lại (hạn trước hôm nay → câu lỗi hiện trong hộp, giữ chữ).
 */
export function HopGiaHan({ x, hocVien, lop, onClose, onDone }: { x: HanSauThi; hocVien?: string | null; lop?: string | null; onClose: () => void; onDone?: () => void }) {
  const toast = useToast();
  const { homNay } = useNgayNghiepVu();
  const goc = x.han && homNay && x.han > homNay ? x.han : homNay;
  const [han, setHan] = useState(goc ? addDaysStr(goc, 7) : '');
  const [gio, setGio] = useState<string | null>(x.gio ?? null);
  const [lyDo, setLyDo] = useState('');
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const lf = useLoiForm();
  const loiO = !han ? [{ khoa: 'han', nhan: t('Hạn mới'), lyDo: t('Chưa chọn') }] : [];
  const duong = `/cycles/${x.cycleId}/han-sau-thi`, key = `gia-han-${x.cycleId}`;
  const lamMoi = () => ['/my-work', '/students', '/hoc-vien-lop', '/tong-quan', '/cycles', '/lo-trinh'].forEach((k) => invalidate(k));
  const gui = async (moi: string | null) => {
    if (moi !== null) { lf.bam(); if (loiO.length) return; }
    setBusy(true); setLoi(null);
    try {
      const r = await api.put<{ dao?: number } | null>(duong, { han: moi, lyDo: lyDo.trim() || null, gio: moi ? gio : null, gioCu: x.gio ?? null });
      lamMoi();
      const chu = moi ? t('Đã gia hạn tới {ngay}', { ngay: kemGio(ngay(moi, homNay), gio) }) : t('Đã bỏ gia hạn');
      if (r?.dao) toast.hoanTac(chu, () => {
        api.put(duong, { hoanTac: r.dao }).then(() => { lamMoi(); toast.push('ok', t('Đã hoàn tác'), { key }); }, (e: any) => toast.push('error', e?.message ?? t('Không lưu được'), { key }));
      }, { key });
      else toast.push('ok', chu);
      onDone?.(); onClose();
    } catch (e: any) { setLoi(e?.message ?? t('Không lưu được')); } finally { setBusy(false); }
  };
  /* 6c (bảng kê lỗi 9): việc một ô → HỘP NHỎ (G5 bậc 2) trong panel đang mở, không ngăn 480 phủ panel. Đang chạy thì không đóng; còn lý do đang gõ → hỏi một lần. */
  const [hoi, setHoi] = useState(false);
  const dong = () => { if (busy) return; if (lyDo.trim()) setHoi(true); else onClose(); };
  const ngu = [hocVien, lop].filter(Boolean).join(' · ');
  return (
    <Modal open onClose={dong} width="max-w-[440px]" z="z-[60]" neo={{ rong: 400, nhan: t('Gia hạn') }}
      title={<>{t('Gia hạn')}{ngu && <span className="ml-2 font-normal text-slate-400">{ngu}</span>}</>}
      footer={<>
        <button type="button" className="btn min-h-[44px] sm:min-h-0" onClick={dong} disabled={busy}>{lyDo.trim() ? t('Huỷ thay đổi') : t('Đóng')}</button>
        {x.daGiaHan && <button type="button" className="btn min-h-[44px] sm:min-h-0" disabled={busy} onClick={() => void gui(null)}>{t('Bỏ gia hạn')}</button>}
        <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" disabled={busy} onClick={() => void gui(han)}>{busy ? t('Đang lưu…') : t('Lưu')}</button>
      </>}>
      {hoi && <HopBoChu viec={t('Gia hạn')} nut={t('Bỏ chữ, đóng')} onO={() => setHoi(false)} onBo={onClose} />}
      <div className="space-y-3">
        <Truong nhan={t('Hạn mới')} batBuoc loi={lf.loiCua(loiO, 'han')}>
          <ONgay kieu="ngay" value={han} onChange={setHan} gio={gio} onGio={setGio} toiThieu={homNay ?? undefined} ariaLabel={t('Hạn mới')} id={lf.oId('han')} onBlur={lf.roi('han')} invalid={!!lf.loiCua(loiO, 'han')} />
          {x.han && <span className="mt-1 block text-xs text-slate-500">{t('Hạn đang áp dụng')}{' '}{kemGio(ngay(x.han, homNay), x.gio)}{x.daGiaHan ? ` · ${t('đã gia hạn')}` : ''}</span>}
        </Truong>
        <Truong nhan={t('Lý do')} tuyChon>
          <textarea className="field w-full" rows={2} maxLength={500} aria-label={t('Lý do')} value={lyDo} onChange={(e) => setLyDo(e.target.value)} placeholder={t('Ví dụ: HV chờ phiếu điểm từ IDP')} />
        </Truong>
        {loi && <p className="m-0 text-xs font-semibold text-bad" role="alert">{loi}</p>}
      </div>
    </Modal>
  );
}

/**
 * "Thi thật xong · chờ KQ" / "Thi thật xong · chờ bước tiếp" — MỘT badge (một component) cho đầu hồ sơ, panel một em, cột Lịch thi bảng HV, HV của tôi, tab Lịch thi
 * (chủ SP 08/12: giữ dạng badge, đồng bộ, thẳng hàng; quá hạn: màu + chữ sr-only). KHÔNG ngày hạn, không Gia hạn — hạn + gia hạn chỉ ở việc trong Công việc.
 */
export function NhanSauThi({ s }: { s: { giaiDoan: GiaiDoanSauThi; quaHan: boolean } }) {
  const chu = chuSauThi(s);
  if (!chu) return null;
  const tone = s.quaHan ? 'late' : s.giaiDoan === 'cho_buoc_tiep' ? 'ok' : 'soon';
  const quaHan = s.quaHan && <span className="sr-only"> · {t('quá hạn')}</span>;
  return <Nhan tone={tone}>{chu}{quaHan}</Nhan>;
}
