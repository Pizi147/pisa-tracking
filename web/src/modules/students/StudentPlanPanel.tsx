import { useState } from 'react';
import { lazyHop } from '../../ui/lazyHop.tsx';
import { useApi } from '../../lib/useApi.ts';
import { api, invalidate, invalidateGop } from '../../lib/api.ts';
import { KhungPanel, NutTiep } from '../../ui/KhungPanel.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { Empty, ErrorState, SectionNote, Skeleton, Th } from '../../ui/ui.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { HangLichMt, daXoaMt, sauNgayThi, type BangLichMt } from './HangLichMt.tsx';
import { t } from '@shared/i18n/index.ts';
import { ngay, tuanLich } from '@shared/domain/index.ts';
import { baoXepCoHoanTac } from '../test/keHoach/hoanTacXep.ts';
/* TD-NGUOI-2: hộp mở bằng thao tác — mảnh riêng, tải khi mở (`ui/lazyHop.tsx`). */
const HopKyNang = lazyHop(() => import('../test/keHoach/HopKyNang.tsx').then((x) => x.HopKyNang));

/** Band 0–9, bước 0.5 — cùng luật máy chủ (máy chủ vẫn kiểm lại). */
export const laBand = (s: string) => s.trim() !== '' && Number.isFinite(Number(s)) && Number(s) >= 0 && Number(s) <= 9 && Number(s) * 2 === Math.round(Number(s) * 2);

/**
 * LỘ TRÌNH (FT) — ⋯ hồ sơ học viên: bảng các đợt MT — xếp / dời / huỷ lịch / nhập điểm ngay tại hàng (PR-LM), "+ Thêm MT", áp lịch hệ thống đề xuất.
 * OV-11d (HV-15): Tuần bắt đầu · ngày thi dự kiến · Target · Điểm đầu vào CHỈ ở Sửa thông tin (một khái niệm một chỗ sửa) — panel này không còn ô nhập.
 * Lịch MT giữ tinh thần cũ: hệ thống ĐỀ XUẤT rồi để người bấm áp, và khi áp thì KHÔNG đụng lượt Quản lý đã chốt tay hay lượt đã làm xong.
 */
export function StudentPlanPanel({ cycleId, studentName, ratio, onSuaThongTin, onClose, onDone, onTiep, tieuDe }: {
  cycleId: number; studentName: string; ratio: boolean;
  /** Đợt 8 · Việc 4: mở từ việc "MT sau ngày thi" — đầu panel cùng tên việc (mặc định "Lịch MT"). */ tieuDe?: string;
  /** Chưa có Tuần bắt đầu → nút sang Sửa thông tin (nơi duy nhất sửa ô này). */
  onSuaThongTin?: () => void;
  onClose: () => void; onDone: () => void; onTiep?: (() => void) | null;
}) {
  const toast = useToast();
  const cycle = useApi<any>(`/cycles/${cycleId}`);
  const sugg = useApi<BangLichMt>(ratio ? null : `/cycles/${cycleId}/suggested-mocks`, [cycleId]);
  /** Hàng đang mở dải nhập điểm (một hàng một lúc) · hộp "+ Thêm MT" · có hộp xếp lịch đang mở (Esc chỉ đóng hộp, không đóng panel). */
  const [moDiem, setMoDiem] = useState<number | null>(null);
  const [themMt, setThemMt] = useState<HTMLElement | null>(null);
  const [hopMo, setHopMo] = useState(false);
  const doiLich = () => { sugg.reload(); cycle.reload(); onDone(); };
  const [busy, setBusy] = useState(false);
  const startPeriodId: number | null = cycle.data?.start_period_id ?? null;

  const applyPlan = async () => {
    setBusy(true);
    try {
      const r = await api.post<{ created: number; moved: number; kept: number; boThi: number; dao?: number }>(
        `/cycles/${cycleId}/apply-suggested-mocks`, {},
      );
      invalidate('/attempts'); invalidate('/classes'); invalidate('/students'); invalidateGop('/my-work');   // PTA 30/11: lịch MT xếp xong → việc "Xếp lịch MT" hết
      /* R2 C7: Hoàn tác — lượt vừa tạo / dời về như trước (máy chủ chụp `dao`). */
      const boThi = r.boThi ? t('{n} lượt vướng ngày thi', { n: r.boThi }) : null;
      if (!r.created && !r.moved) toast.push('info', boThi ?? t('Lịch đã đúng'));
      else baoXepCoHoanTac(toast, [r.dao], 'ok',
        t('Đã lên lịch: thêm {them} lượt, xếp {doi} lượt', { them: r.created, doi: r.moved })
        + (r.kept ? t(', giữ nguyên {n} lượt đã có lịch', { n: r.kept }) : '') + (boThi ? `, ${boThi}` : ''), () => { doiLich(); invalidate('/students'); invalidateGop('/my-work'); });
      sugg.reload(); onDone();
    } catch (e: any) { toast.push('error', e.message); } finally { setBusy(false); }
  };

  const bang = sugg.data;
  const rows = bang?.hang ?? [];
  /* Có gì để áp không — cờ `apDuoc` của máy chủ (cùng luật với lúc Áp lịch): chỉ lượt chưa có lịch; lượt đã có lịch giữ nguyên (chủ SP 10/11). */
  const actionable = rows.filter((r) => r.apDuoc).length, vuongThi = rows.filter((r) => r.boThi).length;
  /* B5-10: lượt chưa thi đã xếp KHÁC tuần đề xuất (người dời, chuyển lớp…) — Áp lịch giữ nguyên (quyết định, không phải lỗi) nhưng không phải "Lịch đã đúng". */
  const khacDeXuat = rows.filter((r) => r.luot && !r.luot.lichSu && !daXoaMt(r.luot) && (r.luot.trangThai === 'da-xep' || r.luot.trangThai === 'chua-xep')
    && r.periodId !== null && r.existingPeriodId !== null && r.existingPeriodId !== r.periodId).length;
  /* MT-QUA-THI (PTA 26/11): ngày thi cụ thể (thi thật đã nhập, không thì dự kiến — như `ngayThiSauThi`) ở đầu panel; Head dời MT về trước ngày này. */
  const ngayThi: string | null = (cycle.data?.thi_that_ngay ?? cycle.data?.exam_date ?? null)?.slice(0, 10) ?? null;
  const { homNay } = useNgayNghiepVu();
  const soSauThi = rows.filter((r) => sauNgayThi(r.luot, ngayThi)).length, daThi = !!ngayThi && ngayThi < homNay;
  /* N130 (chủ SP 02/12): mỗi tuần MỘT lượt MT / HV — dữ liệu cũ còn hai lượt chưa thi cùng tuần → nói ở đầu bảng (việc QL "Xếp lại MT trùng tuần" mở panel này). */
  const trungTuan = (() => {
    const m = new Map<string, number[]>();
    for (const r of rows) {
      const l = r.luot;
      if (!l || l.lichSu || daXoaMt(l) || (l.trangThai !== 'da-xep' && l.trangThai !== 'chua-xep')) continue;
      for (const w of new Set(l.kyNang.filter((k) => !k.daThi && k.weekStart).map((k) => k.weekStart!.slice(0, 10)))) m.set(w, [...(m.get(w) ?? []), r.attemptNo]);
    }
    return [...m].filter(([, a]) => a.length > 1).sort(([a], [b]) => a.localeCompare(b));
  })();

  return (
    <KhungPanel tieuDe={tieuDe ?? t('Lịch MT')} hocVien={studentName} rong="rong" onDong={hopMo ? () => { /* Esc đóng hộp xếp lịch trước */ } : onClose}
      chan={{ huy: { nhan: t('Đóng'), onClick: onClose, disabled: busy }, chinh: onTiep ? <NutTiep onClick={onTiep} /> : undefined }}>
      {/* N287: việc Xếp lịch MT giao cho người không xem được lộ trình — nói ai xếp, không hộp lỗi (như Chốt lộ trình). */}
      {cycle.error?.status === 403 ? <p className="pt-3 text-sm text-dim" role="status">{t('Chỉ Head / Quản trị / BPXL xếp lịch MT.')}</p>
        : cycle.error ? <ErrorState message={cycle.error.message} hint={cycle.error.hint} status={cycle.error.status} onRetry={cycle.reload} />
        : cycle.loading ? <div className="pt-3"><Skeleton rows={6} /></div> : (
        <div className="space-y-4 pt-3">
          {ratio ? (
            <SectionNote>
              {t('Lớp thường: cả lớp thi Progress / Final cùng tuần — sửa ở trang lớp.')}
            </SectionNote>
          ) : (
            <div>
              {ngayThi && (
                <p className="mb-3 text-sm text-slate-300">
                  {t('Ngày thi')}: <span className="font-semibold tabular-nums text-slate-100">{ngay(ngayThi, homNay)}</span>
                  {soSauThi > 0 && <span className="font-semibold text-late"> · {daThi ? t('{n} MT không cần nữa', { n: soSauThi }) : t('{n} MT xếp sau ngày thi — dời về trước hoặc xoá', { n: soSauThi })}</span>}
                </p>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                <span className="label">{t('Lịch MT hệ thống đề xuất')}</span>
                {/* OV-11d (HV-22): không áp được thì nói lý do bằng chữ (không nút mờ). */}
                {!bang?.coTheXep ? <span className="text-xs text-slate-400">{t('Head xếp lịch MT')}</span>
                  : actionable ? <button className="btn btn-sm btn-primary min-h-[44px] sm:min-h-0" disabled={busy} onClick={applyPlan}>{t('Áp lịch cho {n} lượt', { n: actionable })}</button>
                  : vuongThi ? <span className="text-xs text-slate-400">{t('{n} lượt vướng ngày thi', { n: vuongThi })}</span>
                  : !trungTuan.length && !soSauThi && <span className="text-xs text-slate-400">{khacDeXuat ? t('{n} lượt khác tuần đề xuất · giữ lịch đã xếp', { n: khacDeXuat }) : t('Lịch đã đúng')}</span>}
              </div>
              {trungTuan.map(([w, ds]) => (
                <p key={w} className="mb-2 text-sm font-semibold text-late">
                  {t('{mt} cùng tuần {tuanLich} — mỗi tuần một lượt MT, xếp lại một lượt', { mt: ds.map((n) => `MT${n}`).join(' · '), tuanLich: tuanLich(w) })}
                </p>
              ))}

              {!startPeriodId ? (
                <Empty title={t('Chưa có Tuần bắt đầu LT')} hint={t('Điền Tuần bắt đầu LT ở Sửa thông tin — lịch MT đề xuất hiện ngay ở đây.')}
                  action={onSuaThongTin ? <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={onSuaThongTin}>{t('Sửa thông tin')}</button> : undefined} />
              ) : rows.length === 0 ? (
                sugg.error ? <ErrorState message={sugg.error.message} hint={sugg.error.hint} status={sugg.error.status} onRetry={sugg.reload} /> : <Skeleton rows={3} />
              ) : (
                <div className="surface-2 rounded-lg overflow-x-auto">
                  <table className="bang-lich-mt w-full text-sm sm:[&_:is(td,th)]:px-1.5 sm:[&_:is(td,th):first-child]:pl-3 sm:[&_:is(td,th):last-child]:pr-3 [&_th:last-child]:!text-right">
                    <thead>
                      <tr>
                        <Th hint={t('Số thứ tự lượt Mock Test trong lộ trình này, kèm kỳ vọng của lượt. Sang lộ trình mới thì đánh lại từ 1.')}>{t('Lượt')}</Th>
                        <Th hint={t('Tuần hệ thống tính ra từ tuần bắt đầu học (tuần thứ mấy — mốc mặc định Fast Track tuần 6 · 12 · 16 · 20 · 24). Áp lịch chỉ xếp lượt chưa có lịch.')}>{t('Tuần đề xuất')}</Th>
                        <Th hint={t('Lượt đang ở tuần nào, và bấm Áp lịch thì lượt này ra sao. Lượt đã có lịch (kể cả sau chuyển lớp) giữ nguyên.')}>{t('Hiện tại')}</Th>
                        <Th align="right">{t('Thao tác')}</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => (
                        <HangLichMt key={r.attemptNo} h={r} bang={bang!} hocVien={studentName} homNay={homNay} ngayThi={ngayThi}
                          moDiem={moDiem === r.attemptNo} onMoDiem={(mo) => setMoDiem(mo ? r.attemptNo : null)}
                          onHienDien={setHopMo} onDoi={doiLich} />
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {bang?.coTheXep && bang.classId !== null && startPeriodId && (
                <div className="mt-2">
                  <button type="button" className="btn btn-sm min-h-[40px] sm:min-h-0" onClick={(e) => setThemMt(e.currentTarget)}>
                    {t('+ Thêm MT{n}', { n: bang.soKeTiep })}
                  </button>
                </div>
              )}
              {themMt && bang && bang.classId !== null && (
                <HopKyNang anchor={themMt} tieuDe={`${studentName} · MT${bang.soKeTiep}`} loai="ft" classId={bang.classId} studentId={bang.studentId} diem={bang.diem} huy={bang.huy} han={bang.han}
                  dot={{ loai: 'ft', attemptNo: bang.soKeTiep }} attemptId={null} kn={{}} kyNangDau={null}
                  onClose={() => setThemMt(null)} onSaved={doiLich} onHienDien={setHopMo} />
              )}
            </div>
          )}
        </div>
      )}
    </KhungPanel>
  );
}
