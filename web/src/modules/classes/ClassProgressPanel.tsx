import { useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../../lib/useApi.ts';
import { api, invalidate } from '../../lib/api.ts';
import { WeekPicker, type WindowPeriod } from '../../ui/Filters.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { useHoiDoiMt, type MtSeDoi } from '../../ui/HopDoiMt.tsx';
import { useSession } from '../../lib/session.tsx';
import { Field, Skeleton } from '../../ui/ui.tsx';
import { useLoiForm } from '../../ui/loiForm.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { MOC_KIEM_TRA_NORMAL } from '../../ui/chu.ts';
import { O_TRONG, addDaysIso, kyHieuLop, tuanLich, type LoiTruong } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { DongXem, PhanThongTin } from './ThongTinLopPanel.tsx';

type Progress = {
  programmeCode: string | null; programmeName: string | null;
  totalWeeks: number | null; currentWeek: number | null;
  startPeriodId: number | null; startWeekStart: string | null;
  progressWeek: number | null; finalWeek: number | null;
  progressOverridden: boolean; finalOverridden: boolean; progressWeekMacDinh?: number | null;
  progressWeekStart: string | null; finalWeekStart: string | null;
  phase: string; phaseLabel: string; weeksLeft: number | null;
  needsPlacement: boolean;
  placementOptions: { code: string; name: string }[];
  activeStudents: number;
  label: string | null;
  /** K2-23: chương trình có mốc Giữa khoá (Pre FOU không có). */
  coGiuaKhoa: boolean;
  lichMt: number[];
  /** K2-22: tóm tắt MT của lớp FT (null với lớp thường / người không xem được lớp). */
  tomTatMt: { soEm: number; coMocSapToi: number; daXongMtCuoi: number } | null;
  /** B5-06: số bài chưa điểm đang ở đúng tuần mốc (dời theo khi đổi mốc) — lớp thường; null với FT. */
  baiTheoMoc: { progress: number; final: number; bai?: { tuan: number; n: number }[] } | null;
  /** Đợt 50b: bài tự đặt của lớp, tên riêng của Progress / Final. */
  baiThem?: { so: number; ten: string; tuan: number; weekStart: string | null }[]; tenMoc?: { progress: string | null; final: string | null };
};

/**
 * PHẦN "LỊCH TEST CỦA LỚP" / "TUẦN KHAI GIẢNG" (FT) của panel Thông tin lớp (PR-OV3a; trước là panel riêng — mục 7.6, E7, K2-22, K2-23).
 * Sửa (SUA-LICH-LOP, chủ SP 06/11): GVCN lớp đó, Admin chi nhánh, Quản lý (`viewer.canEditSchedule`); máy chủ kiểm lại. Đổi mốc → bài, MT0, đợt Báo cáo PH, hạn bàn giao dời theo.
 * FT: chỉ tuần khai giảng — là tuần bắt đầu MẶC ĐỊNH khi thêm học viên; lịch MT do từng em (Test › Kế hoạch Test). Lớp thường: tuần khai giảng +
 * hai mốc kiểm tra (ô Giữa khoá chỉ khi chương trình có mốc đó).
 *
 * Hai ô mốc tính sẵn theo chương trình, nên phần lớn lớp không ai phải đụng vào — chỉ lớp nghỉ lễ hoặc học bù mới
 * cần xê dịch. Đặt ô về trống là QUAY LẠI mốc mặc định, không phải xoá mốc: cần có đường
 * quay lại, nếu không thì một lần gõ nhầm là lớp đó vĩnh viễn lệch chuẩn.
 *
 * Lớp đã hết chương trình (owner 13/09/2026): phần nói thẳng còn bao nhiêu em cần xếp lớp và hai đường đi tiếp của các em.
 */
export function PhanLichTest({ classId, tieuDe, suaDuoc, onDone, onChuyenTiep }: {
  classId: number; tieuDe: string; suaDuoc: boolean; onDone?: () => void;
  /** Lớp hết khoá: nút "Cuối khoá ›" ngay trong phần (chỉ khi người xem chuyển tiếp được — P9b). */
  onChuyenTiep?: () => void;
}) {
  const toast = useToast();
  const { session } = useSession();
  const { homNay } = useNgayNghiepVu();
  const { data, loading, error, reload } = useApi<Progress>(`/classes/${classId}/progress`, [classId]);
  const [dangSua, setDangSua] = useState(false);
  const [startPeriodId, setStartPeriodId] = useState<number | null>(null);
  const [progressWeek, setProgressWeek] = useState<string>('');
  const [finalWeek, setFinalWeek] = useState<string>('');
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loiLuu, setLoiLuu] = useState<string | null>(null);
  const lf = useLoiForm();
  const { hoi, cauGiu, hop } = useHoiDoiMt();

  /* Nạp giá trị hiện tại MỘT LẦN — nếu không thì mỗi lần tải lại sẽ xoá cái người đang gõ. */
  if (data && !touched) {
    if (startPeriodId === null && data.startPeriodId) setStartPeriodId(data.startPeriodId);
    if (progressWeek === '' && data.progressOverridden && data.progressWeek) setProgressWeek(String(data.progressWeek));
    if (finalWeek === '' && data.finalOverridden && data.finalWeek) setFinalWeek(String(data.finalWeek));
  }

  /* Đợt 61 ý 84: mốc lúc bấm Sửa. Người khác vừa sửa mốc nào thì máy chủ báo, không đè; nhớ mốc mới đó để Lưu lần nữa là thay. */
  const goc = useRef<{ startPeriodId: number | null; progressWeek: number | null; finalWeek: number | null } | null>(null);
  const moSua = () => {
    if (!data) return;
    const moc = { startPeriodId: data.startPeriodId ?? null, progressWeek: data.progressOverridden ? data.progressWeek : null, finalWeek: data.finalOverridden ? data.finalWeek : null };
    goc.current = moc;
    setStartPeriodId(moc.startPeriodId); setProgressWeek(String(moc.progressWeek ?? '')); setFinalWeek(String(moc.finalWeek ?? '')); setDangSua(true);
  };

  const laLopThuong = !!data?.totalWeeks;
  /*
   * B5-06 (N221 ⓐ): xem trước dưới ô — mốc mới rơi vào tuần đã qua thì "n bài sẽ về tuần đã qua". Tuần khai giảng mới lấy từ cửa sổ tuần của
   * WeekPicker (cùng đường + khoá cache như `usePeriodWindow`, không request thêm; chỉ khi đang sửa lớp thường); mốc = khai giảng + 7·(tuần − 1), tuần trống = mặc định (đã ghi đè thì không đoán được → bỏ qua).
   */
  const cuaSo = useApi<WindowPeriod[]>(dangSua && laLopThuong && startPeriodId ? `/ref/period-window?anchorId=${startPeriodId}&scope=planning` : null, [dangSua, laLopThuong, startPeriodId]).data;
  const khaiMoi = cuaSo?.find((w) => w.isAnchor)?.weekStart?.slice(0, 10) ?? null;
  const veQua = (() => {
    if (!dangSua || !data?.baiTheoMoc || !khaiMoi || !homNay) return 0;
    const moc = (o: string, macDinh: number | null, daGhiDe: boolean) => {
      const tuan = o.trim() !== '' ? Number(o) : daGhiDe ? null : macDinh;
      return tuan && Number.isInteger(tuan) && tuan >= 1 ? addDaysIso(khaiMoi, 7 * (tuan - 1)) : null;
    };
    const quaKhi = (m: string | null, cu: string | null) => !!m && m !== cu?.slice(0, 10) && addDaysIso(m, 6) < homNay;
    return (data.coGiuaKhoa && quaKhi(moc(progressWeek, data.progressWeek, data.progressOverridden), data.progressWeekStart) ? data.baiTheoMoc.progress : 0)
      + (quaKhi(moc(finalWeek, data.finalWeek, data.finalOverridden), data.finalWeekStart) ? data.baiTheoMoc.final : 0)
      + (data.baiTheoMoc.bai ?? []).reduce((n, b) => n + (quaKhi(addDaysIso(khaiMoi, 7 * (b.tuan - 1)), data.baiThem?.find((x) => x.tuan === b.tuan)?.weekStart ?? null) ? b.n : 0), 0);
  })();
  const tenGiua = data?.tenMoc?.progress ?? 'Progress Test', tenCuoi = data?.tenMoc?.final ?? 'Final Test';
  /* Báo sớm dưới ô — máy chủ vẫn kiểm (tuần trong khoá, Giữa khoá trước Cuối khoá). */
  const ngoaiKhoa = (v: string) => v.trim() !== '' && (!Number.isInteger(Number(v)) || Number(v) < 1 || Number(v) > (data?.totalWeeks ?? 0));
  const loi: LoiTruong[] = !data ? [] : [
    ...(laLopThuong && !startPeriodId ? [{ khoa: 'khai-giang', nhan: t('Tuần khai giảng'), lyDo: t('Chưa chọn') }] : []),
    ...(laLopThuong && data.coGiuaKhoa && ngoaiKhoa(progressWeek) ? [{ khoa: 'giua-khoa', nhan: t('Tuần {ten}', { ten: tenGiua }), lyDo: t('Từ 1 đến {n}', { n: data.totalWeeks }) }] : []),
    ...(laLopThuong && ngoaiKhoa(finalWeek) ? [{ khoa: 'cuoi-khoa', nhan: t('Tuần {ten}', { ten: tenCuoi }), lyDo: t('Từ 1 đến {n}', { n: data.totalWeeks }) }] : []),
  ];

  /* Huỷ: về giá trị đã lưu (nạp lại một lần ở lượt vẽ sau). */
  const huy = () => {
    setDangSua(false); setLoiLuu(null); setTouched(false);
    setStartPeriodId(null); setProgressWeek(''); setFinalWeek('');
  };

  const save = async () => {
    lf.bam();
    if (loi.length > 0 || busy) return;
    setLoiLuu(null);
    /* N351: lớp FT đổi khai giảng mà có MT dời theo → hỏi trước khi gửi. */
    let doiMt: boolean | null = false, giuMt: string | null = null;
    if (data && !laLopThuong && data.startPeriodId && startPeriodId && startPeriodId !== data.startPeriodId) {
      try {
        doiMt = await hoi(async () => {
          setBusy(true);
          try { return await api.get<MtSeDoi[]>(`/classes/${classId}/progress/mt-se-doi?startPeriodId=${startPeriodId}`); } finally { setBusy(false); }
        });
      } catch (e: any) { setLoiLuu(e.message); toast.push('error', t('Chưa lưu: {loi}', { loi: e.message })); return; }
      if (doiMt === null) return;
      giuMt = cauGiu();
    }
    setBusy(true);
    /* R2 C1: mốc đang lưu (trước khi đổi) — Hoàn tác gửi lại qua cùng PATCH, máy chủ dời bài + việc cả lớp về như cũ. */
    const cu = goc.current;
    const moi = { startPeriodId: startPeriodId ?? null, progressWeek: progressWeek.trim() === '' ? null : Number(progressWeek), finalWeek: finalWeek.trim() === '' ? null : Number(finalWeek) };
    const lamMoi = () => { for (const k of ['/classes', '/ke-hoach-test', '/attempts', '/my-work']) invalidate(k); reload(); onDone?.(); };
    try {
      const r = await api.patch<{ hvDoiMt?: number; dao?: number | null }>(`/classes/${classId}/progress`, {
        ...moi, ...(doiMt ? { doiMt } : {}), ...(cu ? { cu } : {}),
      });
      invalidate('/classes');
      /* A7 + N351: chọn "Dời MT theo" → báo số HV có MT dời. Hoàn tác kèm `dao`: trả đúng HV lần này đã đổi. */
      const chu = [r?.hvDoiMt ? t('Đã lưu {ten} · {n} HV dời lịch MT', { ten: tieuDe.toLowerCase(), n: r.hvDoiMt }) : t('Đã lưu {ten}', { ten: tieuDe.toLowerCase() }), giuMt].filter(Boolean).join(' · ');
      if (!cu) toast.push('ok', chu);
      else toast.hoanTac(chu, async () => {
        try { await api.patch(`/classes/${classId}/progress`, { ...cu, cu: moi, dao: r?.dao ?? null }); lamMoi(); toast.push('ok', t('Đã hoàn tác'), { key: `moc-lop-${classId}` }); }
        catch (e: any) { toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.'), { key: `moc-lop-${classId}` }); }
      }, { key: `moc-lop-${classId}` });
      setDangSua(false); setTouched(false);
      reload(); onDone?.();
    } catch (e: any) {
      if (e?.status === 409 && e.details?.truong && goc.current) goc.current = { ...goc.current, [e.details.truong]: e.details.hien };
      setLoiLuu(e.message); toast.push('error', e.message);
    } finally { setBusy(false); }
  };

  const hetKhoa = data?.needsPlacement && (
    /* LỚP ĐÃ HỌC XONG → MỖI EM PHẢI ĐƯỢC XẾP LỚP TIẾP. Hệ thống KHÔNG tự chuyển ai: chỉ nói "đến lúc rồi" và bày sẵn hai đường. */
    <div className="mt-3 rounded-lg border p-3" style={{ borderColor: 'var(--line)' }}>
      <p className="text-sm text-slate-100 m-0">
        {t('Lớp đã học hết {n} tuần.', { n: data.totalWeeks })} <strong>{t('{n} học viên', { n: data.activeStudents })}</strong> {t('cần được xếp lớp tiếp theo.')}
      </p>
      <p className="text-xs text-slate-300 mt-1.5 mb-0">
        {t('Hai đường đi:')}
        {' '}{data.placementOptions.map((o) => `${o.name} (${o.code})`).join(` — ${t('hoặc')} — `)}
      </p>
      {onChuyenTiep && (
        <button type="button" className="btn btn-sm btn-primary mt-2 min-h-[44px] sm:min-h-0" onClick={onChuyenTiep}>{t('Cuối khoá ›')}</button>
      )}
    </div>
  );
  const tuanMoc = (tuan: number | null, ws: string | null, xepLai: boolean) => (
    <span className="tabular-nums">{tuan ? t('tuần {n}', { n: tuan }) : O_TRONG}{ws ? ` · ${tuanLich(ws, homNay)}` : ''}{xepLai ? ` · ${t('đã xếp lại')}` : ''}</span>
  );

  return (
    <PhanThongTin tieuDe={tieuDe} suaDuoc={suaDuoc && !!data} dangSua={dangSua} daDoi={touched} busy={busy} loi={loiLuu}
      onSua={moSua} onHuy={huy} onLuu={save}>
      {error ? <p className="m-0 text-xs text-rose-200">{error.message}</p> : loading || !data ? <Skeleton rows={3} /> : !dangSua ? (
        <>
          <DongXem dong={[
            [t('Khai giảng'), data.startWeekStart ? <span className="tabular-nums">{tuanLich(data.startWeekStart, homNay)}</span> : <span className="text-amber-200">{t('Chưa chọn')}</span>],
            ...(laLopThuong ? [
              ...[...(data.coGiuaKhoa ? [{ ten: tenGiua, tuan: data.progressWeek, weekStart: data.progressWeekStart, sua: data.progressOverridden }] : []), ...(data.baiThem ?? []).map((b) => ({ ...b, sua: false }))]
                .sort((a, b) => (a.tuan ?? 0) - (b.tuan ?? 0)).map((b): [string, ReactNode] => [b.ten, tuanMoc(b.tuan, b.weekStart, b.sua)]),
              [tenCuoi, tuanMoc(data.finalWeek, data.finalWeekStart, data.finalOverridden)] as [string, ReactNode],
            ] : []),
          ]} />
          {!laLopThuong && data.tomTatMt && (
            <p className="m-0 mt-2 text-sm tabular-nums text-slate-200">
              {t('{n} HV', { n: data.tomTatMt.soEm })} · {t('{n} HV có MT sắp tới', { n: data.tomTatMt.coMocSapToi })} · {t('{n} HV đã xong MT cuối', { n: data.tomTatMt.daXongMtCuoi })}
              {session?.nav?.testPlan && <>{' '}<Link to={`/test/ke-hoach?loai=ft&classId=${classId}`} className="link">{t('Xem ở Kế hoạch Test →')}</Link></>}
            </p>
          )}
          {laLopThuong && hetKhoa}
        </>
      ) : (
        <div className="space-y-4">
          <p className="m-0 text-xs text-slate-400">{data.label ? dich(data.label) : t('Chưa tính được tiến độ')}</p>
          <Field as="div" label={t('Tuần khai giảng')} required={laLopThuong} loi={lf.loiCua(loi, 'khai-giang')}
            hint={laLopThuong ? `${t('Tuần khai giảng = tuần học 1.')} ${dich(MOC_KIEM_TRA_NORMAL)}` : t('Tuần bắt đầu mặc định khi thêm học viên vào lớp.')}>
            <div {...lf.o(loi, 'khai-giang')}>
              <WeekPicker periodId={startPeriodId} label={null} scope="planning"
                onPeriod={(id) => { setTouched(true); setStartPeriodId(id); }} />
            </div>
          </Field>

          {laLopThuong ? (
            <div className={`grid gap-3 ${data.coGiuaKhoa ? 'sm:grid-cols-2' : ''}`}>
              {/* K2-23: Pre FOU chỉ có Cuối khoá — không vẽ ô Giữa khoá. */}
              {data.coGiuaKhoa && (
                <Field label={t('Tuần {ten} (tuần học)', { ten: tenGiua })} loi={lf.loiCua(loi, 'giua-khoa')}
                  hint={t('Mặc định của {ct}: tuần {tuan}. Để trống là dùng mặc định.', { ct: kyHieuLop(data.programmeCode, null) ?? data.programmeCode, tuan: data.progressWeekMacDinh ?? O_TRONG })}>
                  <input type="number" min={1} max={data.totalWeeks ?? undefined} className="field w-full"
                    {...lf.o(loi, 'giua-khoa')} value={progressWeek} placeholder={String(data.progressWeekMacDinh ?? '')}
                    onChange={(e) => { setTouched(true); setProgressWeek(e.target.value); }} />
                </Field>
              )}
              <Field label={t('Tuần {ten} (tuần học)', { ten: tenCuoi })} loi={lf.loiCua(loi, 'cuoi-khoa')}
                hint={t('Để trống là dùng mốc mặc định của chương trình.')}>
                <input type="number" min={1} max={data.totalWeeks ?? undefined} className="field w-full"
                  {...lf.o(loi, 'cuoi-khoa')} value={finalWeek} placeholder={String(data.finalWeek ?? '')}
                  onChange={(e) => { setTouched(true); setFinalWeek(e.target.value); }} />
              </Field>
            </div>
          ) : null}
          {veQua > 0 && <p className="m-0 text-xs text-amber-200" role="status">{t('{n} bài sẽ về tuần đã qua', { n: veQua })}</p>}
        </div>
      )}
      {hop}
    </PhanThongTin>
  );
}
