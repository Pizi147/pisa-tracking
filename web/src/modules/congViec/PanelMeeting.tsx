import { useContext, useEffect, useState } from 'react';
import { api } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { BaoCha, KhungPanel, NUT_DONG } from '../../ui/KhungPanel.tsx';
import { chipNguon, dauTuViec } from './dauPanelViec.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { t } from '@shared/i18n/index.ts';
import { ngayGioHop, tenViecDu } from '@shared/domain/index.ts';
import { MenuDong } from '../../ui/MenuDong.tsx';
import { BaoDoiViec, duongGiaoViec, lamMoiGiaoViec, type KhoiGv } from './KhoiGiaoViec.tsx';
import { ThanViec, chanViec } from './KhungViecChung.tsx';
import { chiXemAi } from './KhoiEmBaoPh.tsx';
import { lucVn } from './gioVn.ts';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { MoViecBuoc } from '../yThuc/KhoiTuyen.tsx';
import type { Tuyen } from '../yThuc/kieu.ts';

/** `GET /phoi-hop-sos/:id/meeting` — các phần người xem đọc được (Xếp lịch họp · Kết quả meeting). */
type MeetingBaPhan = { phan: KhoiGv[]; tuyen?: Tuyen | null };
/** N282: dòng Meeting → đường panel (Meeting vi phạm theo lần xử lý). */
const duongCua = (it: WorkItem) => (it.xuLyId ? `/y-thuc/xu-ly/${it.xuLyId}/meeting` : it.phoiHopId ? `/phoi-hop-sos/${it.phoiHopId}/meeting` : null);

/**
 * PANEL MEETING (PR-C, N293): phần của người mở (Xếp lịch họp · Kết quả meeting) trong KHUÔN CHUNG — lịch họp, kết quả họp ghi ở ô Kết quả; phần kia,
 * GVCN xác nhận, Trao đổi với PH là bước ở khối Tuyến. Riêng của Meeting: Khôi phục họp (đã huỷ trong dữ liệu cũ) ở ⋯.
 */
export function PanelMeeting({ it, onDong, onDaLam, onTiep }: { it: WorkItem; onDong: () => void; onDaLam: () => void; onTiep: (() => void) | null }) {
  const { data, error, reload } = useApi<MeetingBaPhan>(duongCua(it), [it.phoiHopId, it.xuLyId]);
  const [ban, setBan] = useState<KhoiGv | null>(null);
  useEffect(() => setBan(null), [data]);
  const toast = useToast();
  const baoDoi = useContext(BaoDoiViec);
  const moViec = useContext(MoViecBuoc);
  const g = ban ?? data?.phan.find((x) => x.meeting?.phan === (it.group === 'meeting_ket_qua' ? 'ket_qua' : 'xep_lich')) ?? data?.phan[0] ?? null;
  const m = g?.meeting ?? null;
  /* N287: mở từ chuông / link — dòng không mang HV, lớp → lấy từ tuyến của lượt (cùng request). */
  const em = data?.tuyen?.em;
  /* Đợt 3 · e (PTA 22/12): đầu panel Kết quả họp ghi giờ họp (phần Xếp lịch). */
  const gio = g?.meeting?.phan === 'ket_qua' && g.meeting.gioHop ? t('Meeting {gio}', { gio: ngayGioHop(g.meeting.gioHop) }) : null;
  const dau = dauTuViec(it.studentName || !em ? it : { ...it, studentId: em.id, studentName: em.ten, classCode: it.classCode ?? em.lop ?? null }, chipNguon(g) ?? tenViecDu(it).dau);   // N493: không có mức SOS / bậc thì ghi họp về việc gì
  if (gio) dau.dong2.push(gio);
  if (g) dau.han = null;   // hạn ở khối đầu, không lặp trên dòng HV
  /* BPXL: máy chủ không trả `viecChinh` (không đọc chữ GVCN, N293) — nút ‹ về việc chính lấy theo tuyến. */
  const cha = g && !g.viecChinh ? data?.tuyen?.cha ?? null : null;
  const khung = { hd: 'phoi-hop-sos' as const, tieuDe: g?.tenRieng ?? m?.ten ?? t('Meeting CX/GĐCN'), onDong };
  if (error) return <KhungPanel {...khung} dau={dau}><ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /></KhungPanel>;
  if (!g || !m) return <KhungPanel {...khung} dau={dau}><div className="pt-3"><Skeleton rows={6} /></div></KhungPanel>;

  /* N312 ①: không còn Huỷ họp; họp đã huỷ từ trước vẫn khôi phục được. Không phải "xong": danh sách tải lại, dòng không ✓. */
  const khoiPhuc = async () => {
    try {
      const moi = await api.post<KhoiGv>(`${duongGiaoViec('meeting', g.id)}/khoi-phuc-hop`);
      setBan(moi); baoDoi?.({ loai: 'meeting', id: moi.id, han: moi.han, moLai: true, taiLai: true }); lamMoiGiaoViec(g.studentId); reload();
      toast.push('ok', t('Đã khôi phục meeting'));
    } catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); reload(); }
  };
  const muc = m.coTheKhoiPhuc ? [{ key: 'khoi-phuc-hop', nhan: t('Khôi phục meeting'), onChon: () => void khoiPhuc() }] : [];
  const xem = m.huy ? [t('Đã huỷ meeting'), m.huy.lyDo, m.huy.nguoi, lucVn(m.huy.luc)].filter(Boolean).join(' · ')
    : m.trangThai === 'bo' ? (m.hetHieuLuc ? t('Lần xử lý không còn hiệu lực') : t('Meeting đã đưa về Cần xử lý'))
    : g.hoanThanh?.coThe ? null : chiXemAi(g);
  return (
    <KhungPanel {...khung} dau={muc.length ? { ...dau, ghim: <MenuDong giuMenu nhan={t('Thao tác phụ')} lopNut={NUT_DONG} muc={muc} /> } : dau} chan={chanViec({ onDong, onTiep, xem })}>
      {/* KC-1 (N126 ⑨): `onDaLam` chỉ khi đổi trạng thái; đổi thuộc tính không phải "xong". */}
      {cha && <BaoCha d={{ nhan: cha.ten, onClick: moViec?.({ loai: 'sos_cha', id: cha.attemptId, ten: cha.ten }) ?? null, khoa: `sos_cha:${cha.attemptId}` }} />}
      <div className="pt-4"><ThanViec gv={{ g, reload, dat: setBan }} tuyen={data?.tuyen} tenHv={it.studentName ?? em?.ten} onDaDoi={onDaLam} /></div>
    </KhungPanel>
  );
}
