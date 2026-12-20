import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../../lib/useApi.ts';
import { KhungPanel } from '../../ui/KhungPanel.tsx';
import { ErrorState } from '../../ui/ui.tsx';
import { BangChung } from '../../ui/BangChung.tsx';
import { ChuNhe } from '../../ui/ChuDinhDang.tsx';
import { dauViec } from '../../ui/KhuonViec.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { bacDu, bacNgan, duongHoSoHocVien, ngayNgan } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { duongYThucHv, type ViPhamV4, type XuLyView, type YThucHocVien } from './kieu.ts';
import { DongViPham } from './DongViPham.tsx';
import { mauMon } from './BangLan.tsx';
import { KhoiGiaoViec, dongLichSuGiao, useGiaoViec } from '../congViec/KhoiGiaoViec.tsx';
import { MucViecCon, TuyenViec } from '../congViec/MucViecCon.tsx';
import { BinhLuanViec } from '../congViec/BinhLuanViec.tsx';
import { DsLichSu, LichSuGap } from '../../ui/LichSuThayDoi.tsx';
import { lucVn } from '../congViec/gioVn.ts';
import { XemXuLyPanel } from './XemXuLyPanel.tsx';

/**
 * N238 (chủ SP 17/12): xem lại việc "Xử lý vi phạm" ĐÃ XONG — CÙNG khung panel Xử lý ("Xử lý · {HV}", khối việc → khối vi phạm → Tuyến → Việc con → Bình luận → Nhật ký),
 * gắn cố định lần xử lý của đợt đó: tuyến `vi_pham:{lần}` + vi phạm của lần (`GET /y-thuc/xu-ly/:id`), không đọc đợt đang mở của em.
 * Khối giao việc / việc con / bình luận / nhật ký thuộc dòng `viec_xu_ly` (id = em, dùng lại cho đợt sau) — chỉ hiện khi đây là lần mới nhất và chưa có đợt mới (`!lanSau`, khối `!mo`).
 * N283: lần CŨ vẫn thêm được việc con — gắn đúng lần đang xem (`da_thuc_hien` × lần). "Không xử lý" cũ (sau đó có vi phạm mới) không có mã đợt để gắn → không nút.
 * "Không xử lý" (không có lần): vi phạm của đợt (`vpIds` từ dòng việc) + lý do; không có tuyến máy chủ.
 * N251 (chủ SP 16/12): việc đã xong vẫn đổi được quyết định trong quyền — lần xử lý: "Thu hồi…" (mở panel lần, cùng hộp Thu hồi của `XemXuLyPanel`).
 */
export function XuLyDaXong({ studentId, lan, vpIds, lop, dau: dauTai, onClose, onDone }: {
  studentId: number; lan: number | null; vpIds: readonly number[]; lop: string | null;
  dau?: Parameters<typeof KhungPanel>[0]['dau']; onClose: () => void; onDone?: () => void;
}) {
  const { homNay } = useNgayNghiepVu();
  const [moLan, setMoLan] = useState(false);
  const { data: m, error: loiM, reload: taiM } = useApi<XuLyView>(lan ? `/y-thuc/xu-ly/${lan}` : null, [lan]);
  const { data: d, error: loiD, reload: taiD } = useApi<YThucHocVien>(lan ? null : duongYThucHv(studentId), [lan, studentId]);
  const gv = useGiaoViec('xu_ly', studentId);
  const gvLan = useGiaoViec('da_thuc_hien', lan && m && (m.lanSau || gv.g?.mo) ? lan : null);
  const tieuDe = t('Xử lý vi phạm');
  const loi = loiM ?? loiD;
  if (loi) return <KhungPanel hd="xu-ly-vi-pham" tieuDe={tieuDe} dau={dauTai} onDong={onClose}><ErrorState message={loi.message} hint={loi.hint} status={loi.status} onRetry={lan ? taiM : taiD} /></KhungPanel>;
  const ten = m?.ten ?? d?.ten;
  if (!ten) return <KhungPanel hd="xu-ly-vi-pham" tieuDe={tieuDe} dau={dauTai} onDong={onClose}><p className="mt-3 text-sm text-slate-400">{t('Đang tải…')}</p></KhungPanel>;

  if (moLan && lan) return <XemXuLyPanel measureId={lan} onClose={onClose} onDone={() => { taiM(); onDone?.(); }} />;
  const vp: ViPhamV4[] = m ? m.viPham : (d?.viPham ?? []).filter((v) => vpIds.includes(v.id));
  const mauVp = mauMon(vp);
  const x = dauViec({ em: { id: studentId, ten }, lop });
  const dau = { ...x, loai: t('Việc · Ý thức & Phối hợp'), tieu: <>{t('Xử lý')} · <Link className="text-inherit no-underline hover:underline" to={duongHoSoHocVien(studentId)}>{ten}</Link></>,
    dong2: [lop ?? null, m ? bacNgan(dich(m.nhan)) : t('Không xử lý')] };
  const so = (n: number) => <span className="inline-grid h-5 min-w-[22px] place-items-center rounded-[10px] border px-1.5 text-xs font-semibold tabular-nums" style={{ background: 'var(--surface)', borderColor: 'var(--line-strong)' }}>{n}</span>;
  const kx = vp.find((v) => v.khongXuLy)?.khongXuLy ?? null;
  const moiNhat = m ? !m.lanSau : !!kx && !d!.viPham.some((v) => !vpIds.includes(v.id) && v.createdAt > kx.luc);
  const g = moiNhat && gv.g && !gv.g.mo ? gv.g : null;
  const con = g ? { g, taiLai: gv.reload } : gvLan.g ? { g: gvLan.g, taiLai: gvLan.reload } : null;
  /* Khối vi phạm của đợt — cùng kiểu khối "Chờ xử lý" của panel Xử lý, đầu khối là kết quả của lần (không nút: việc đã xong). */
  const khoiVp = (
    <section aria-label={t('Vi phạm')} className="grid grid-cols-[minmax(0,1fr)] gap-2.5 rounded-[10px] border px-3.5 pb-2.5 pt-3 max-sm:px-2.5" style={{ background: 'var(--surface-2)', borderColor: 'var(--line)' }}>
      <div className="flex min-h-[30px] flex-wrap items-center gap-x-2.5 gap-y-1">
        <h4 className="m-0 flex items-center gap-1.5 text-sm font-semibold">{m ? t('Đã xử lý') : t('Không xử lý')}{so(vp.length)}</h4>
        <span className="ml-auto text-[13px] text-dim">
          {m ? [bacDu(dich(m.nhan)), m.status !== 'done' ? dich(m.statusLabel) : null, m.performedOn ? ngayNgan(m.performedOn) : null, m.nguoi].filter(Boolean).join(' · ')
            : kx ? [kx.boiName, ngayNgan(kx.luc.slice(0, 10))].filter(Boolean).join(' · ') : null}
        </span>
        {m?.coTheThuHoi && <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[30px]" onClick={() => setMoLan(true)}>{t('Thu hồi…')}</button>}
      </div>
      {vp.length === 0 ? <p className="m-0 text-[13px] text-dim">{t('Vi phạm đã bị xoá — lần xử lý vẫn giữ, bậc không lùi.')}</p> : (
        <ul className="m-0 list-none divide-y divide-[color:var(--line)] rounded-lg border p-0" style={{ background: 'var(--surface)', borderColor: 'var(--line)' }}>
          {vp.map((v) => <li key={v.id} className="min-h-[48px] px-3 py-2 text-sm text-slate-200"><DongViPham v={v} mau={mauVp} ngay={ngayNgan(v.occurredOn)} tienTo={dich(v.categoryLabel)} duoi={v.reportedByName ?? undefined} /></li>)}
        </ul>
      )}
      {!m && kx && <p className="m-0 whitespace-pre-wrap break-words text-sm text-slate-200"><span className="text-dim">{t('Lý do')}: </span>{kx.lyDo}</p>}
      {m && (
        <div className="grid gap-1.5 border-t pt-2.5" style={{ borderColor: 'var(--line)' }}>
          <span className="text-[13px] font-semibold text-slate-300">{t('Tệp hoặc liên kết')}</span>
          <BangChung ownerType="discipline_measure" ownerId={m.id} canEdit={m.canManage} tieuDe="" />
        </div>
      )}
    </section>
  );
  /* Không có khối giao việc (lần cũ / đợt mới đã mở / Không xử lý): Mô tả = ghi chú của lần, chỉ đọc. */
  const moTa = m?.note ? (
    <section aria-label={t('Mô tả')} className="grid gap-1">
      <span className="text-[13px] font-semibold text-slate-300">{t('Mô tả')}</span>
      <div className="m-0 whitespace-pre-wrap break-words text-sm text-slate-200"><ChuNhe chu={m.note} /></div>
    </section>
  ) : null;
  return (
    <KhungPanel hd="xu-ly-vi-pham" rong="rong" tieuDe={tieuDe} hocVien={ten} onDong={onClose} dau={dau}>
      <div className="flex flex-col gap-4 pt-4">
        {g ? <KhoiGiaoViec g={g} dat={gv.dat} reload={gv.reload} onDaDoi={onDone} tenHv={ten} moTaMacDinh={m?.note ?? null} sauMoTa={khoiVp} /> : <>{moTa}{khoiVp}</>}
        {/* N278 ④: bước "Xử lý vi phạm" (việc `xu_ly_xong` của lần) là CHÍNH panel này — "Việc này", không link mở lại chính nó. */}
        <TuyenViec g={con && { ...con.g, loai: 'xu_ly' }} tuyen={m?.tuyen ?? null} dang={(b) => b.khoa === 'xu_ly'} />
        {con && <MucViecCon g={con.g} onDoi={con.taiLai} coTuyen={!!m?.tuyen} />}
        {g && <BinhLuanViec loai="xu_ly" id={g.id} />}
        {g && (() => { const ls = dongLichSuGiao(g, homNay ?? ''); return (
          <LichSuGap menu muc so={ls.length || null} tieuDe={t('Nhật ký')} phu={t('Người giao · Theo dõi · Lịch sử')}><DsLichSu dong={ls.reverse().map((l, i) => ({ key: i, gio: lucVn(l.luc), ai: l.nguoi, viec: l.tieu, phu: l.phu }))} /></LichSuGap>
        ); })()}
      </div>
    </KhungPanel>
  );
}
