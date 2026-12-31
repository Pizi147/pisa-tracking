import { useEffect, useRef, useState } from 'react';
import { api, invalidate } from '../../lib/api.ts';
import { useToast } from '../../ui/Toast.tsx';
import { useBaoDangSua } from '../../ui/KhungPanel.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { dich, dichDu, t } from '@shared/i18n/index.ts';
import { O_TRONG, INTERVENTION_KIND_LABEL, tenKhac, tenMon, tuanLich } from '@shared/domain/index.ts';
import type { CaseDetail } from './CasePanel.tsx';

/** `GET /cases/:id` → `banGiao` (máy chủ `caseDetail`, N140 PR-A2). */
export type BanGiaoCase =
  | { trangThai: 'cho_nhan'; nguoiCu: string | null; nguoiNhan: string | null; han: string; coTheChon: boolean; laNguoiNhan: boolean }
  | { trangThai: 'giu'; nguoiCu: string | null; khep: boolean; coTheBanGiaoNgay: boolean }
  | { trangThai: 'cho_gv'; nguoiCu: string | null; lop: string | null; mon: string | null };

/** 43b: vì sao đổi người (`nhanTu`, `kyChuyen` của `caseDetail`). */
export type ViDoi = 'chuyen-lop' | 'doi-gv';
export const chuViDoi = (v: ViDoi) => (v === 'doi-gv' ? t('Đổi GV') : t('Chuyển lớp'));

/** 43b: Case nhận từ ai, đang chờ lớp mới có GV (người cũ giữ), hay lớp đang học thiếu GV môn (GVCN giữ thay). */
export function DongDoiGv({ data }: { data: CaseDetail }) {
  const { homNay } = useNgayNghiepVu();
  const cho = data.banGiao?.trangThai === 'cho_gv' ? data.banGiao : null, mon = tenMon(data.chuongTrinh ?? null, cho?.mon ?? data.topic ?? data.category ?? '');
  return (
    <>
      {data.nhanTu && <p className="cs-dong"><b>{t('Nhận từ {ten}', { ten: data.nhanTu.ten })}</b><span className="tabular-nums">{tuanLich(data.nhanTu.ngay, homNay)} · {chuViDoi(data.nhanTu.vi)}</span></p>}
      {cho ? <p className="cs-dong canh"><b>{t('Chờ phân công GV')}</b><span>{t('{ten} giữ Case tới khi {lop} có GV {mon}', { ten: cho.nguoiCu ?? O_TRONG, lop: cho.lop ?? O_TRONG, mon })}</span></p>
        : data.choGvMon && <p className="cs-dong canh"><b>{t('Chờ phân công GV {mon}', { mon })}</b></p>}
    </>
  );
}

/**
 * N140 PR-A4: Case đang GIỮ ở GV cũ tới hết kỳ cuối (một dòng; Head "Bàn giao ngay…" cần lý do) hoặc CHỜ người nhận chọn
 * (Tiếp tục · Dừng hẳn… — lý do tuỳ chọn; Hoàn tác ngắn ở thông báo). Đầu thân Case, thay dòng "chỉ … làm được".
 */
/** Khung việc của khối (hộp người nhận; Head mở Bàn giao ngay dùng lại). */
const KHUNG = 'mt-4 flex flex-col gap-2 rounded-lg border p-3';
const KHUNG_MAU = { borderColor: 'var(--line-strong)', background: 'var(--surface-2)' } as const;

export function KhoiBanGiao({ data, toi, onDoi }: { data: CaseDetail; toi: number | null; onDoi: (d: CaseDetail) => void }) {
  const bg = data.banGiao!;
  const toast = useToast();
  const { ngan } = useNgayNghiepVu();
  const [mo, setMo] = useState(false);
  const [lyDo, setLyDo] = useState('');
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  /* Vá #2689: Esc chỉ đóng ô (chữ còn, mở lại vẫn thấy); Huỷ mới xoá chữ + lỗi cũ. Đóng ô → focus về nút đã mở. */
  useBaoDangSua(lyDo.trim().length > 0);
  const nutMo = useRef<HTMLButtonElement>(null);
  const traFocus = useRef(false);
  useEffect(() => { if (!mo && traFocus.current) { traFocus.current = false; nutMo.current?.focus(); } }, [mo]);
  const dong = (xoa: boolean) => { traFocus.current = true; setMo(false); if (xoa) { setLyDo(''); setLoi(null); } };

  const gui = async (duong: string, body: object, chu: string, hoanTac?: string) => {
    setBusy(true); setLoi(null);
    try {
      const d = await api.post<CaseDetail>(`/cases/${data.id}/${duong}`, body);
      invalidate('/cases'); invalidate('/students');
      setMo(false); setLyDo('');
      onDoi(d);
      const key = `nhan-case:${data.id}`;
      if (hoanTac) {
        toast.hoanTac(chu, async () => {
          try { onDoi(await api.post<CaseDetail>(`/cases/${data.id}/${hoanTac}`)); invalidate('/cases'); invalidate('/students'); toast.push('ok', t('Đã hoàn tác'), { key }); }
          catch (e: any) { toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.'), { key }); }
        }, { key });
      } else toast.push('ok', chu, { key });
    } catch (e: any) { setLoi(e?.message ?? t('Không lưu được')); } finally { setBusy(false); }
  };

  const oLyDo = (nhan: string, batBuoc: boolean, nut: string, bam: () => void, lop = 'btn-primary') => (
    <div className="grid gap-2">
      <label className="grid gap-1 text-[13px] font-semibold text-slate-200">
        <span>{nhan}{batBuoc && <><span aria-hidden className="text-bad"> *</span><span className="sr-only"> {t('(bắt buộc)')}</span></>}</span>
        <textarea className="field w-full font-normal" rows={2} autoFocus value={lyDo} aria-required={batBuoc || undefined}
          onChange={(e) => setLyDo(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); dong(false); } }} />
      </label>
      <span className="flex flex-wrap items-center gap-2">
        <button type="button" className={`btn btn-sm ${lop} min-h-[44px] sm:min-h-0`} disabled={busy || (batBuoc && !lyDo.trim())} onClick={bam}>
          {busy ? t('Đang lưu…') : nut}</button>
        <button type="button" className="link-nho min-h-[44px] sm:min-h-0" disabled={busy} onClick={() => dong(true)}>{t('Huỷ')}</button>
      </span>
    </div>
  );
  const baoLoi = loi && <span role="alert" className="text-[13px] text-bad">⚠ {loi}</span>;

  if (bg.trangThai === 'cho_gv') return null;   // 43b: `DongDoiGv`

  if (bg.trangThai === 'giu') {
    const cuLaToi = data.ownerUserId != null && data.ownerUserId === toi;
    const chuDong = cuLaToi ? t('Bạn giữ Case tới hết kỳ cuối') : t('Đang ở {ten} tới hết kỳ cuối', { ten: bg.nguoiCu ?? O_TRONG });
    /* Vá #2689: Head mở "Bàn giao ngay" → cùng khung viền hộp người nhận (việc làm, không phải dải chỉ xem). */
    if (mo) return (
      <div className={KHUNG} style={KHUNG_MAU}>
        <span className="text-[13px] font-semibold">{chuDong}</span>
        {oLyDo(t('Lý do bàn giao ngay'), true, t('Bàn giao ngay'),
          () => void gui('ban-giao-ngay', { lyDo: lyDo.trim() }, t('Đã bàn giao — chờ người nhận chọn'), 'ban-giao-ngay/hoan-tac'))}
        {baoLoi}
      </div>
    );
    return (
      <div className="bao-chi-xem mt-4 flex-wrap">
        <span className="min-w-0 flex-1">{chuDong}</span>
        {bg.coTheBanGiaoNgay && <button ref={nutMo} type="button" className="link-nho min-h-[44px] sm:min-h-0" onClick={() => setMo(true)}>{t('Bàn giao ngay…')}</button>}
        {baoLoi}
      </div>
    );
  }

  const cu = bg.nguoiCu ?? O_TRONG;
  /* PTA 07/12: Dừng hẳn huỷ MỌI PA đang chạy (cả PA Bổ trợ GV khác giữ) — hộp nêu đúng PA + người giữ; Hoàn tác khôi phục cả PA. */
  const paHuy = (data.interventions ?? []).filter((x: any) => x.status === 'planned' || x.status === 'started')
    .map((x: any) => [tenKhac(x) || dichDu(x.description) || dich(INTERVENTION_KIND_LABEL[x.kind as keyof typeof INTERVENTION_KIND_LABEL] ?? x.kind), x.performer].filter(Boolean).join(' · '));
  const han = ngan(bg.han);
  if (!bg.coTheChon) return <p className="bao-chi-xem m-0 mt-4">{t('Chờ {ten} nhận Case từ {cu} · chọn trước {ngay}', { ten: bg.nguoiNhan ?? O_TRONG, cu, ngay: han })}</p>;
  return (
    <div className={KHUNG} style={KHUNG_MAU}>
      <span className="text-[13px] font-semibold">{bg.laNguoiNhan ? t('Nhận Case từ {cu} · chọn trước {ngay}', { cu, ngay: han })
        : t('{ten} nhận Case từ {cu} · chọn trước {ngay}', { ten: bg.nguoiNhan ?? O_TRONG, cu, ngay: han })}</span>
      {mo && paHuy.length > 0 && <div className="text-[13px] text-slate-200">{t('PA đang chạy sẽ huỷ:')}
        <ul className="m-0 mt-1 grid gap-0.5 pl-5">{paHuy.map((x, i) => <li key={i}>{x}</li>)}</ul></div>}
      {mo ? oLyDo(t('Lý do dừng (không bắt buộc)'), false, t('Dừng hẳn Case'),
        () => void gui('nhan', { chon: 'dung', lyDo: lyDo.trim() || undefined }, t('Đã dừng Case'), 'nhan/hoan-tac'), 'btn-danger') : (
        <span className="flex flex-wrap items-center gap-2">
          <button type="button" className="btn btn-sm btn-primary min-h-[44px] sm:min-h-0" disabled={busy}
            onClick={() => void gui('nhan', { chon: 'tiep_tuc' }, bg.laNguoiNhan ? t('Đã nhận Case') : t('Đã giao Case cho {ten}', { ten: bg.nguoiNhan ?? O_TRONG }), 'nhan/hoan-tac')}>
            {busy ? t('Đang lưu…') : t('Tiếp tục')}</button>
          <button ref={nutMo} type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" disabled={busy} onClick={() => setMo(true)}>{t('Dừng hẳn…')}</button>
        </span>
      )}
      {/* Vá #2689 (chủ SP 07/12, L15: panel không nút giải thích): một câu hậu quả của Tiếp tục, ngay dưới lựa chọn. */}
      {!mo && <span className="text-[13px] text-slate-300">{bg.laNguoiNhan ? t('Bạn thành người phụ trách Case và nhận các PA đang chạy (PA Bổ trợ vẫn ở người dạy).')
        : t('{ten} thành người phụ trách Case và nhận các PA đang chạy (PA Bổ trợ vẫn ở người dạy).', { ten: bg.nguoiNhan ?? O_TRONG })}</span>}
      {baoLoi}
    </div>
  );
}
