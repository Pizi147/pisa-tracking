import { useContext, useEffect, useState } from 'react';
import { api } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { useToast } from '../../ui/Toast.tsx';
import { ErrorState } from '../../ui/ui.tsx';
import { Hang2, Khoi, KhungPanel, KhungTaiCho, Truong } from '../../ui/KhungPanel.tsx';
import { useLoiForm } from '../../ui/loiForm.tsx';
import { ChonNgayGan } from '../../ui/ChonNgay.tsx';
import { ChonNguoi } from '../../ui/PeoplePicker.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { CHU_TOI_THIEU, bacNgan, luuRoiTiep, ngayNgan, nguoiThanhPayload, nguoiThieu, quyCheDaThucHien, type NguoiChon, bacDu } from '@shared/domain/index.ts';
import { NutDongPanel, TrangThaiLuu } from '../../ui/KhuonViec.tsx';
import { lamMoiYThucCua, type XuLyView } from './kieu.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { KhoiGiaoViec, useGiaoViec } from '../congViec/KhoiGiaoViec.tsx';
import { ViPhamCuaViec } from './TraLai.tsx';
import { MucViecCon, TuyenViec } from '../congViec/MucViecCon.tsx';
import { BlNhatKy } from '../congViec/KhungViecChung.tsx';
import { ChipRadio } from '../../ui/ChipRadio.tsx';
import { GopViPham } from './GopViPham.tsx';

/**
 * ĐÃ THỰC HIỆN (V4-10) — QL đã duyệt đề xuất (WL 3 · Meeting CX/GĐCN · Đình chỉ · Khác), GVCN ghi ngày đã làm (hạn 5 ngày từ ngày
 * duyệt). Ngày từ ngày duyệt tới hôm nay; người thực hiện nhận tên ngoài; ghi chú tuỳ chọn (nối vào mô tả đề xuất).
 */
export function DaThucHienPanel({ measureId, dau, onClose, onDone, onTiep = null, goiGop }: {
  measureId: number | null; onClose: () => void; onDone?: () => void;
  /** N184: mở từ "Xử lý vi phạm" khi em đang có lần này — vi phạm (ngoài cụm chờ) tích sẵn để gộp. */
  goiGop?: readonly number[];
  /** R4 P1 / P10: đầu panel từ dòng việc (hạn · tên em link · lớp) — có ngay lúc tải, lúc lỗi, lúc đã lưu. */
  dau?: Parameters<typeof KhungPanel>[0]['dau'];
  /** Việc kế ở danh sách Công việc (GD-4d) — có thì chân thêm "Lưu · việc tiếp ›". */
  onTiep?: (() => void) | null;
}) {
  const toast = useToast();
  const { homNay } = useNgayNghiepVu();
  const { data: m, error: loiTai, reload } = useApi<XuLyView>(measureId ? `/y-thuc/xu-ly/${measureId}` : null, [measureId]);
  /* TUYEN-1 (N72 ⑥, 4.6): khối Phụ trách · Hạn · Theo dõi của việc Đã thực hiện — một GET song song; tuyến đi cùng `/y-thuc/xu-ly/:id`. */
  const gv = useGiaoViec('da_thuc_hien', measureId);
  const [ngayTh, setNgayTh] = useState(homNay);
  const [nguoi, setNguoi] = useState<NguoiChon | null>({ kieu: 'toi' });
  const [ghiChu, setGhiChu] = useState('');
  /* YT-BAO-PH ([XM 1]): Meeting CX/GĐCN có PH dự → việc Trao đổi với PH của TVV tự xong (mặc định có). */
  const [phDu, setPhDu] = useState(true);
  const lf = useLoiForm();
  const [busy, setBusy] = useState(false);
  /* R4 P1: lỗi lưu hiện ở chân (⚠ Không lưu được — lý do · Thử lại), chữ đang gõ giữ. */
  const [loiLuu, setLoiLuu] = useState<string | null>(null);
  /* OV-11c (CV-7): ở Công việc (tại chỗ) lưu xong panel ở lại "Đã lưu", dòng giữ chỗ mờ + gạch; nơi khác đóng như cũ. */
  const taiCho = useContext(KhungTaiCho);
  const [daLuu, setDaLuu] = useState<string | null>(null);
  /* TUYEN-1 (mockup v27 T2): Kết quả "Đã thực hiện │ Chưa thực hiện". Chưa lưu: "Chưa thực hiện" = việc vẫn mở (không ghi gì). Đã ghi "Đã thực hiện":
     "Chưa thực hiện" = sửa sai bấm nhầm — đường sẵn có `POST /y-thuc/xu-ly/:id/chua-thuc-hien` (OV-7a, quyền Sửa xử lý ở máy chủ). */
  const [ketQua, setKetQua] = useState<'da' | 'chua'>('da');
  useEffect(() => { setNgayTh(homNay); setNguoi({ kieu: 'toi' }); setGhiChu(''); setPhDu(true); setKetQua('da'); lf.datLai(); }, [measureId, homNay]);
  /* XM SVX A2 (chủ SP 09/12 "bấm vào chỗ nào thì sửa chỗ đấy"): lần đã thực hiện — ô Ngày · Người · Mô tả hiện sẵn bản đã lưu, sửa thẳng (thay "Sửa" ở panel xem xử lý). */
  const banDaLuu = (x: XuLyView) => ({ ngay: x.performedOn ?? '', moTa: x.note ?? '',
    nguoi: (x.nguoiNgoai ? { kieu: 'ngoai', ten: x.nguoiNgoai } : x.nguoiId ? { kieu: 'tai_khoan', id: x.nguoiId, ten: x.nguoi ?? '' } : null) as NguoiChon | null });
  useEffect(() => {
    if (m?.status !== 'done') return;
    const b = banDaLuu(m);
    setNgayTh(b.ngay); setNguoi(b.nguoi); setGhiChu(b.moTa); setKetQua('da');
  }, [m?.status, m?.performedOn, m?.note, m?.nguoiId, m?.nguoiNgoai]);   // eslint-disable-line react-hooks/exhaustive-deps
  const veChua = async () => {
    setBusy(true);
    /* N278 ④ (4.4, K5): Mở lại có Hoàn tác — ghi lại "Đã thực hiện" đúng ngày · người cũ (ghi chú không mất khi mở lại nên không gửi). */
    const cu = m?.performedOn ? banDaLuu(m) : null;
    const xong = () => { onDone?.(); lamMoiYThucCua({ studentIds: m ? [m.studentId] : [] }); reload(); gv.reload(); };
    try {
      await api.post(`/y-thuc/xu-ly/${measureId}/chua-thuc-hien`);
      xong(); setDaLuu(null); setKetQua('da');
      /* ponytail: Meeting CX/GĐCN — Hoàn tác không tự đóng lại Trao đổi với PH (phDu false): thà để TVV một việc mở còn hơn đóng nhầm việc của TVV. */
      const hoan = cu ? async () => {
        try { await api.post(`/y-thuc/xu-ly/${measureId}/da-thuc-hien`, { performedOn: cu.ngay, ...nguoiThanhPayload(cu.nguoi), phDu: false }); xong(); }
        catch (e: any) { toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.')); }
      } : null;
      if (hoan) toast.hoanTac(t('Đã đưa về Chưa thực hiện'), () => void hoan()); else toast.push('ok', t('Đã đưa về Chưa thực hiện'));
    } catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); } finally { setBusy(false); }
  };

  if (!measureId) return null;
  if (loiTai) return <KhungPanel hd="xu-ly-vi-pham" tieuDe={t('Thực hiện xử lý')} dau={dau} onDong={onClose}><ErrorState message={loiTai.message} hint={loiTai.hint} status={loiTai.status} onRetry={reload} /></KhungPanel>;
  if (!m) return <KhungPanel hd="xu-ly-vi-pham" tieuDe={t('Thực hiện xử lý')} dau={dau} onDong={onClose}><p className="mt-3 text-sm text-slate-400">{t('Đang tải…')}</p></KhungPanel>;

  if (daLuu) {
    return (
      <KhungPanel hd="xu-ly-vi-pham" tieuDe={t('Thực hiện xử lý')} hocVien={m.ten} dau={dau} onDong={onClose}
        chan={{ huy: null, phu: <button type="button" className="btn min-h-[44px] sm:min-h-0" disabled={busy} onClick={() => void veChua()}>{t('Chưa thực hiện')}</button>, chinh: onTiep
          ? <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={onTiep}>{t('Việc tiếp ›')}</button>
          : <button type="button" className="btn min-h-[44px] sm:min-h-0" onClick={onClose}>{t('Đóng')}</button> }}>
        <Khoi tieuDe={t('Đã lưu')}><p className="m-0 text-sm text-slate-200">{daLuu}</p></Khoi>
      </KhungPanel>
    );
  }
  const loiNgay = m.quyetLuc && ngayTh < m.quyetLuc.slice(0, 10) ? t('Chọn từ ngày Head duyệt ({ngay}) trở đi', { ngay: ngayNgan(m.quyetLuc) }) : null;
  const loiNguoi = nguoiThieu(nguoi, true);
  const laMeeting = m.kind === 'meeting_cx';
  const suaXong = m.status === 'done' && ketQua === 'da' && m.coTheSua;
  const bDl = banDaLuu(m);
  const doiXong = suaXong && (ngayTh !== bDl.ngay || ghiChu.trim() !== bDl.moTa.trim() || JSON.stringify(nguoi) !== JSON.stringify(bDl.nguoi));
  const loiMoTa = suaXong && ghiChu.trim().length > 0 && ghiChu.trim().length < CHU_TOI_THIEU ? t('Mô tả cần ít nhất {n} ký tự', { n: CHU_TOI_THIEU }) : null;
  const luuXong = async () => {
    lf.bam();
    if (!ngayTh || loiNguoi || loiMoTa) return;
    setBusy(true); setLoiLuu(null);
    const cu = bDl;
    const dat = (b: typeof cu) => api.patch(`/discipline-measures/${m.id}`, { note: b.moTa.trim(), performedOn: b.ngay, ...nguoiThanhPayload(b.nguoi) });
    const xong = () => { onDone?.(); lamMoiYThucCua({ studentIds: [m.studentId] }); reload(); gv.reload(); };
    try {
      await dat({ ngay: ngayTh, moTa: ghiChu, nguoi });
      xong(); lf.datLai();
      toast.hoanTac(t('Đã lưu lần xử lý'), async () => { try { await dat(cu); xong(); } catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); } });
    } catch (e: any) { setLoiLuu(e.message); } finally { setBusy(false); }
  };
  const luu = async (): Promise<boolean> => {
    lf.bam();
    if (loiNgay || loiNguoi) return false;
    setBusy(true); setLoiLuu(null);
    try {
      await api.post(`/y-thuc/xu-ly/${measureId}/da-thuc-hien`, { performedOn: ngayTh, ...nguoiThanhPayload(nguoi), note: ghiChu.trim() || undefined, ...(laMeeting ? { phDu } : {}) });
      onDone?.();
      lamMoiYThucCua({ studentIds: [m.studentId] });
      const chu = t('Đã ghi {nhan} cho {ten} — {length} vi phạm chuyển sang Đã xử lý.', { nhan: m.nhan, ten: m.ten, length: m.viPham.length });
      toast.push('ok', chu);
      if (taiCho || onTiep) setDaLuu(chu); else onClose();
      return true;
    } catch (e: any) { setLoiLuu(e.message); return false; } finally { setBusy(false); }
  };

  return (
    /* TUYEN-1 (mockup v27 T2): đầu panel "tên em · lớp · WL 3" — hạn chỉ ở khối Phụ trách · Hạn, ngày Head duyệt ở bước Tuyến. */
    <KhungPanel hd="xu-ly-vi-pham" tieuDe={t('Thực hiện xử lý')} hocVien={m.ten} dau={dau && gv.g ? { ...dau, han: null, dong2: [...dau.dong2, bacNgan(dich(m.nhan))] } : dau} onDong={onClose}
      quyChe={m.status === 'da_duyet' && m.coTheSua ? quyCheDaThucHien(m.bac ? bacDu(dich(m.nhan)) : null, laMeeting && phDu) : null}
      /* TUYEN-1: ngày Head duyệt nay ở bước "Head duyệt" của Tuyến — đầu panel chỉ còn bậc. */
      ngCanh={dau && gv.g ? undefined : <span className="truncate">{bacDu(dich(m.nhan))}</span>}
      chan={{
        htRieng: true,   // PR-36b (mục 12): "Lưu · Đã thực hiện" là đường hoàn thành — chân không thêm "Hoàn thành" của công tắc (không 3 nút)
        /* N278 ④: ô Ghi chú chỉ là chữ đang gõ khi còn chờ ghi — việc đã xong (người chỉ xem, "Chưa thực hiện") nạp sẵn ghi chú đã lưu, không hỏi "Bỏ chữ đang gõ?". */
        daSua: suaXong ? doiXong : m.coTheSua && m.status === 'da_duyet' && !daLuu && !!ghiChu.trim(),
        trai: loiLuu ? <TrangThaiLuu tt="loi" loi={loiLuu} onThuLai={() => void (suaXong ? luuXong() : luu())} /> : m.status === 'da_duyet' && ketQua === 'chua' ? <span className="text-slate-400">{t('Việc vẫn mở')}</span> : undefined,
        conThieu: lf.daBam && (loiNgay || loiNguoi) ? [{ nhan: t('Đã thực hiện'), lyDo: loiNgay ?? loiNguoi ?? '' }] : undefined,
        /* GD-4d (lời 36, dòng 40c ⓪): còn việc kế → "Đóng" · Lưu · "Lưu · việc tiếp ›" (375: Đóng qua ✕); không có → như cũ. Chỉ khi còn làm được. */
        /* N269 ③ (PTA chốt 18/12): người không làm được (TVV, GV bộ môn mở thẳng từ hồ sơ / chuông) — panel chỉ đọc, chỉ "Đóng". */
        ...(!m.coTheSua ? {
          huy: null, chinh: <button type="button" className="btn min-h-[44px] sm:min-h-0" onClick={onClose}>{t('Đóng')}</button>,
        } : suaXong ? {
          huy: null, chinh: doiXong ? <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" disabled={busy} onClick={() => void luuXong()}>{busy ? t('Đang lưu…') : t('Lưu')}</button> : undefined,
        } : m.status === 'da_duyet' && ketQua === 'chua' ? {
          huy: null,
          chinh: <button type="button" className="btn min-h-[44px] sm:min-h-0" onClick={onClose}>{t('Đóng')}</button>,
        } : m.status === 'done' && ketQua === 'chua' ? {
          huy: null, chinh: <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" disabled={busy} onClick={() => void veChua()}>{t('Lưu · Chưa thực hiện')}</button>,
        } : onTiep && m.status === 'da_duyet' ? {
          huy: null,
          phu: <><NutDongPanel busy={busy} /><button type="button" className="btn min-h-[44px] sm:min-h-0" disabled={busy} onClick={() => void luu()}>{t('Lưu')}</button></>,
          chinh: <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" disabled={busy} onClick={() => void luuRoiTiep(luu, onTiep)}>{t('Lưu · việc tiếp ›')}</button>,
        } : {
          chinh: <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" disabled={busy || m.status !== 'da_duyet'} onClick={() => void luu()}>{t('Lưu · Đã thực hiện')}</button>,
        }) }}>
      {/* TUYEN-1 (mockup v27 T2) · chủ SP 15/12 (PR-20b): Mô tả → vi phạm → Gộp + Tuyến (thông tin) → form Kết quả (làm việc) → Kết quả / ghi chú → Việc con → Lịch sử. */}
      {(() => {
        const thongTin = <>
          <div className="pt-4 empty:hidden"><GopViPham m={m} tickThem={goiGop} onDoi={() => { onDone?.(); lamMoiYThucCua({ studentIds: [m.studentId] }); reload(); gv.reload(); }} /></div>
          <div className="pt-4"><TuyenViec g={gv.g} tuyen={m.tuyen} /></div>
        </>;
        const form = (
          <div className="muc-pn space-y-3">
            {m.status !== 'da_duyet' && m.status !== 'done' && <p className="m-0 text-sm text-slate-400">{t('Lần xử lý này không còn chờ "Đã thực hiện" ({statusLabel}).', { statusLabel: m.statusLabel })}</p>}
            {(m.status === 'da_duyet' || m.status === 'done') && m.coTheSua && <Truong nhan={t('Kết quả')} as="div">
              <ChipRadio nhan={t('Kết quả')} value={m.status === 'done' && ketQua === 'da' ? 'da' : ketQua} onChange={setKetQua} disabled={busy}
                muc={[{ k: 'da', chu: t('Đã thực hiện') }, { k: 'chua', chu: t('Chưa thực hiện') }]} />
            </Truong>}
            {suaXong && <>
            <Hang2>
              <Truong nhan={t('Ngày thực hiện')} batBuoc loi={lf.daBam && !ngayTh ? t('Chọn ngày thực hiện') : null}>
                <ChonNgayGan value={ngayTh} onChange={setNgayTh} soNgay={30} />
              </Truong>
              <Truong nhan={t('Người thực hiện')} batBuoc as="div" loi={lf.daBam ? loiNguoi : null}>
                <ChonNguoi nhom="nhan_vien" value={nguoi} onChange={setNguoi} studentId={m.studentId} />
              </Truong>
            </Hang2>
            <Truong nhan={t('Mô tả')} tuyChon loi={lf.daBam ? loiMoTa : null}>
              <textarea className="field w-full" rows={2} value={ghiChu} onChange={(e) => setGhiChu(e.target.value)} placeholder={t('Để trống: máy ghi bậc · vi phạm')} />
            </Truong>
            </>}
            {m.status === 'done' && !m.coTheSua && ketQua === 'da' && <div className="grid grid-cols-2 gap-3 text-sm">
              <Truong nhan={t('Ngày thực hiện')} as="div">{m.performedOn ? ngayNgan(m.performedOn) : '—'}</Truong>
              <Truong nhan={t('Người thực hiện')} as="div">{m.nguoi ?? '—'}</Truong>
            </div>}
            {m.status === 'da_duyet' && ketQua === 'da' && m.coTheSua && <>
            <Hang2>
              <Truong nhan={t('Ngày thực hiện')} batBuoc loi={lf.daBam ? loiNgay : null}>
                <ChonNgayGan value={ngayTh} onChange={setNgayTh} soNgay={30} />
              </Truong>
              <Truong nhan={t('Người thực hiện')} batBuoc as="div" loi={lf.daBam ? loiNguoi : null}>
                <ChonNguoi nhom="nhan_vien" value={nguoi} onChange={setNguoi} studentId={m.studentId} />
              </Truong>
            </Hang2>
            <Truong nhan={t('Ghi chú')} tuyChon>
              <textarea className="field w-full" rows={2} value={ghiChu} onChange={(e) => setGhiChu(e.target.value)}
                placeholder={t('Ví dụ: Đã họp PH chiều 30/09, có biên bản')} />
            </Truong>
            {laMeeting && (
              <label className="flex min-h-[44px] items-center gap-2 text-sm text-slate-200 sm:min-h-0">
                <input type="checkbox" className="h-[18px] w-[18px] accent-[color:var(--accent)]" checked={phDu} onChange={(e) => setPhDu(e.target.checked)} />
                {t('PH dự họp — việc Trao đổi với PH của TVV tự xong')}
              </label>
            )}
            </>}
          </div>
        );
        return gv.g ? <div className="pt-4"><KhoiGiaoViec g={gv.g} dat={gv.dat} reload={gv.reload} onDaDoi={onDone} sauDau={form}
          sauMoTa={<>{gv.g.viPham?.length ? <ViPhamCuaViec ds={gv.g.viPham} hn={homNay ?? ''} onDoi={() => { gv.reload(); onDone?.(); }} /> : null}{thongTin}</>} /></div>
          : <>{thongTin}{form}</>;
      })()}
      {/* TUYEN-1: khối "n vi phạm được xử lý" bỏ khi Tuyến có bước "GV ghi n vi phạm" (mở xem từng vi phạm tại chỗ); không có Tuyến thì giữ. */}
      {!m.tuyen && !gv.g?.viPham?.length && <Khoi tieuDe={t('{n} vi phạm được xử lý', { n: m.viPham.length })}>
        <p className="m-0 text-xs text-slate-400">{m.viPham.map((v) => `${ngayNgan(v.occurredOn)} ${dich(v.categoryLabel)}`).join(' · ') || '—'}</p>
      </Khoi>}
      {gv.g && <div className="flex flex-col gap-4 pt-4"><MucViecCon g={gv.g} onDoi={gv.reload} coTuyen={!!m.tuyen} />
        <BlNhatKy g={gv.g} />   {/* N251: + Bình luận, Nhật ký cùng dáng mọi panel việc */}
      </div>}
    </KhungPanel>
  );
}
