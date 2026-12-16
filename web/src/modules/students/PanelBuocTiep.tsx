import { useState } from 'react';
import { api, invalidate } from '../../lib/api.ts';
import { useToast } from '../../ui/Toast.tsx';
import { useApi } from '../../lib/useApi.ts';
import { LichSuThayDoi } from '../../ui/LichSuThayDoi.tsx';
import { KhungPanel } from '../../ui/KhungPanel.tsx';
import { ChipHan } from '../../ui/Nhan.tsx';
import { CanLam, KhoiDaLuu, NutChu, TrangThaiLuu, dauViec, type DaLuuPanel } from '../../ui/KhuonViec.tsx';
import { DongDangDoi, LuaChonRadio } from '../congViec/PanelBaoPhTvv.tsx';
import { HOC_TIEP_TRONG, KhoiDung, KhoiHocTiep, PanelLoTrinhMoi, loiHocTiep, thanHocTiep, type GiaTriDung, type GiaTriHocTiep } from './PanelLoTrinhMoi.tsx';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { CHU_DA_XONG, HUONG_SAU_THI, NHAN_HUONG_SAU_THI, NHAN_SAU_THI, ngay, shortDate, tuanLich, type HuongSauThi, type LuaChonSauThi } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { HopGiaHan } from './HopGiaHan.tsx';
import { HanBam } from '../../ui/HanBam.tsx';

/** `GET /cycles/:id/buoc-tiep` (máy chủ `trangThaiBuocTiep`). */
export type TrangThaiBuocTiep = {
  chon: LuaChonSauThi | null; luc: string | null; boi: string | null; coTheChon: boolean;
  /** Em đang ở Lưu trữ (N224: chọn / đổi như em đang học — `coTheChon` đã tính). */
  luuTru?: boolean;
  /** P7: gợi ý hướng (Đạt Target → Tạm dừng / Kết thúc học; chưa đạt / Không thi → Lộ trình mới). */
  goiY?: HuongSauThi | null;
  daXong: string; han: string; hen: string | null; henLop: string | null; lopNay: { id: number; code: string } | null; target: string; ngayThi: string | null;
  studentId: number; cycleId: number; ketLuan: string | null; hoanTacDuoc: boolean;
  /** OV-13q: hạn đã gia hạn · nút Gia hạn. */
  daGiaHan: boolean; coTheGiaHan: boolean;
  /** SUA-LUU-TRU (việc 5): kết quả thi thật đổi sau khi chọn — dòng nhắc nhẹ. */
  kqDaDoi?: boolean;
  /** N50 (12): đã đạt Target → Target gợi ý (+1.0) cho Lộ trình mới; null = giữ Target. */
  targetGoiY?: string | null;
  /** N51: Học tiếp làm được (em đang học chính lộ trình này) — false: lựa chọn tắt kèm lý do. */
  hocTiepDuoc?: boolean;
  /** N126 ⑫: môn đăng ký đang học (null = đủ môn) — ô "Kỹ năng học" của Học tiếp. */
  monDangKy?: string[] | null;
  /** PR-06 (B2-05): mã lộ trình — `KhoiHocTiep` / `KhoiDung` như panel Công việc. */
  route?: string | null;
  /** Rà PTA #1839: Học tiếp mà lần thi sau đã có dữ liệu — Hoàn tác / Đổi giữ phần đó (nhãn nhóm: "lịch thi", "KQ thi"…). */
  lanSauGiu?: string[];
};
type Chon = HuongSauThi;

const LAM_MOI = ['/students', '/classes', '/hoc-vien-lop', '/cases', '/lo-trinh', '/my-work', '/cycles', '/tong-quan'];
const lamMoi = () => LAM_MOI.forEach((k) => invalidate(k));
const gio = () => new Date().toTimeString().slice(0, 5);

/**
 * SUA-LUU-TRU (chủ SP 07/11): trả kết quả thi thật về bản trước của lần lưu `auditId` — toast Hoàn tác sau lưu (`hoanTac`: đã có người sửa sau → máy chủ 409, không đè)
 * và "Khôi phục bản trước" ở Lịch sử. Xong → toast Hoàn tác chính lần khôi phục. Lỗi ném cho nơi gọi báo.
 */
export function useKhoiPhucThiThat(cycleId: number, sau?: () => void) {
  const toast = useToast();
  const kp = async (auditId: number, hoanTac = false): Promise<void> => {
    const r = await api.post<{ khoiPhucId: number }>(`/cycles/${cycleId}/thi-that/khoi-phuc`, { auditId, hoanTac });
    lamMoi(); sau?.();
    toast.hoanTac(hoanTac ? t('Đã hoàn tác kết quả thi thật') : t('Đã khôi phục bản trước'),
      () => { kp(r.khoiPhucId, true).catch((e: any) => toast.push('error', e?.message ?? t('Không lưu được'))); }, { key: `thi-that-kp:${cycleId}` });
  };
  return kp;
}

/**
 * BƯỚC TIẾP SAU THI (OV-13m, mockup `mockup-ov13-buoc-tiep-2026-10-15.html` §1–3) — panel v3: đầu "Bước tiếp · Hạn …", kết quả thi một dòng "✓ Đã xong · OVR … · Sửa",
 * P7 (N12, mockup V6 `trang-thai-hv.html` k4) + N51: BA nút lớn không chọn sẵn — "Tạm dừng / Kết thúc học" (hộp N11 ngay trong panel, ô "Có thể quay lại học"
 * tắt sẵn) · "Học tiếp" (`KhoiHocTiep` ngay trong panel: chọn là xong, Target / Lớp tuỳ chọn) · "Lộ trình mới" (nội dung panel đổi thành `PanelLoTrinhMoi`, ‹ Bước tiếp). Gia hạn 1 tuần, Lịch sử, Hoàn tác, Huỷ hẹn giữ. Đã chọn → khối trạng thái + Huỷ hẹn / Hoàn tác (Tạm dừng: Quay lại học = Lộ trình mới). GVCN / người
 * không chọn được: chỉ đọc. Dùng ở panel Kết quả thi thật (đổi tại chỗ), ngăn Tổng kết, hồ sơ (`?buoc-tiep=`), Công việc.
 */
export function PanelBuocTiep({ cycleId, hocVien, lop, quayLai, chonSan, onSuaKetQua, onClose, onDone, onTiep }: {
  cycleId: number; hocVien: { id: number; ten: string } | null; lop?: string | null;
  quayLai?: { nhan: string; onClick: () => void };
  /** Mở sẵn một lựa chọn — "Quay lại học" của em Tạm dừng sau thi mở sẵn Lộ trình mới. */
  chonSan?: Chon;
  /** "Sửa" ở dòng kết quả thi — về form Kết quả thi thật (nơi gọi). */
  onSuaKetQua?: () => void;
  onClose: () => void; onDone?: () => void; onTiep?: (() => void) | null;
}) {
  const { homNay } = useNgayNghiepVu();
  const { data: bt, error, reload } = useApi<TrangThaiBuocTiep>(`/cycles/${cycleId}/buoc-tiep`, [cycleId]);
  const [doi, setDoi] = useState(!!chonSan);
  const [chon, setChon] = useState<Chon | null>(chonSan ?? null);
  const [dung, setDung] = useState<GiaTriDung>({ ngay: '', lyDo: '', quayLai: false });
  const [hocTiep, setHocTiep] = useState<GiaTriHocTiep>(HOC_TIEP_TRONG);
  const [bamHt, setBamHt] = useState(false);
  const [tt, setTt] = useState<'dang' | 'loi' | null>(null);
  const [loi, setLoi] = useState<string | null>(null);
  const [daLuu, setDaLuu] = useState<{ x: DaLuuPanel; luc: string } | null>(null);
  const [giaHan, setGiaHan] = useState(false);
  const [lichSu, setLichSu] = useState(false);   // OV-15g: Lịch sử thay nội dung panel, ← Bước tiếp
  const khoiPhuc = useKhoiPhucThiThat(cycleId, () => { reload(); onDone?.(); });

  const tieuDe = t('Bước tiếp');
  const em = hocVien ?? (bt ? { id: bt.studentId, ten: '' } : null);
  const dau = dauViec({
    han: bt && !bt.chon && bt.coTheChon ? <ChipHan loai="sau-thi" han={bt.han} /> : null,
    em: em?.ten ? em : null, lop: lop ?? bt?.lopNay?.code ?? null, ngCanh: bt?.chon ? CHU_DA_XONG : null,   // PR-06 (B2-07): chưa chọn bước thì không ghi "Đã xong"
  });
  if (lichSu) {
    return <LichSuThayDoi loai="thi-that" id={cycleId} dong2={[em?.ten || null, lop ?? bt?.lopNay?.code ?? null]} quayLai={{ nhan: tieuDe, onClick: () => setLichSu(false) }} onClose={onClose} khoiPhuc={khoiPhuc} />;
  }
  if (error) return <KhungPanel hd="sau-thi" tieuDe={tieuDe} dau={dau} quayLai={quayLai} onDong={onClose}><ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /></KhungPanel>;
  if (!bt) return <KhungPanel hd="sau-thi" tieuDe={tieuDe} dau={dau} quayLai={quayLai} onDong={onClose}><div className="pt-3"><Skeleton rows={4} /></div></KhungPanel>;

  const hn = homNay ?? '';
  const gui = async (fn: () => Promise<unknown>, x: DaLuuPanel) => {
    setTt('dang'); setLoi(null);
    try {
      const r = await fn() as { thongBao?: string | null } | undefined;
      /* P7: câu phụ theo trạng thái thật máy chủ trả (không tự nói "đã vào Lưu trữ"). */
      const phu = r?.thongBao ? dich(r.thongBao) : x.phu;
      lamMoi(); setTt(null); setDaLuu({ x: { ...x, phu }, luc: gio() }); setDoi(false); reload(); onDone?.();
    } catch (e: any) {
      setTt('loi'); setLoi(e?.message ?? null);
    }
  };
  /* SUA-LUU-TRU (việc 3): đang chọn lại (đã có lựa chọn) — chữ "Đã đổi sang …"; Hoàn tác (máy chủ) về đúng lựa chọn cũ. */
  const daChonTruoc = !!bt.chon;
  const boChon = () => api.del(`/cycles/${cycleId}/buoc-tiep`).then(() => { lamMoi(); reload(); onDone?.(); });
  /* "Tạm dừng / Kết thúc học": ô bật → `tam_dung`, tắt → `ket_thuc` (máy chủ ghi như cũ), ngày + lý do của hộp. */
  const luuDung = () => {
    const chonMay: LuaChonSauThi = dung.quayLai ? 'tam_dung' : 'ket_thuc';
    void gui(() => api.post(`/cycles/${cycleId}/buoc-tiep`, { chon: chonMay, date: dung.ngay || undefined, lyDo: dung.lyDo.trim() || undefined }),
      { chu: daChonTruoc ? t('Đã đổi sang {chon}', { chon: NHAN_SAU_THI[chonMay] }) : t('Đã chọn {chon}', { chon: NHAN_SAU_THI[chonMay] }), hoanTac: boChon });
  };
  /* N51: Học tiếp — thân POST từ hai ô tuỳ chọn. R2 C6: lớp khác (đã chuyển ngay) → máy chủ trả `dao`, Hoàn tác = em về lớp cũ, lựa chọn về chờ chọn. */
  const luuHocTiep = () => {
    setBamHt(true);
    if (loiHocTiep(hocTiep, bt).length) return;
    const doiLop = hocTiep.lopKhac && !!hocTiep.lopMoiId;
    let dao: number | undefined;
    const hoanTacDoiLop = () => (dao ? api.post(`/cycles/${cycleId}/buoc-tiep/hoan-tac-doi-lop`, { dao }).then(() => { lamMoi(); reload(); onDone?.(); }) : boChon());
    void gui(async () => { const r = await api.post<{ dao?: number }>(`/cycles/${cycleId}/buoc-tiep`, thanHocTiep(hocTiep)); dao = r?.dao; return r; },
      { chu: daChonTruoc ? t('Đã đổi sang {chon}', { chon: NHAN_SAU_THI.hoc_tiep }) : t('Đã chọn {chon}', { chon: NHAN_SAU_THI.hoc_tiep }), hoanTac: doiLop ? hoanTacDoiLop : boChon });
  };
  const viecTiep = onTiep
    ? <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={onTiep}>{t('Việc tiếp ›')}</button>
    : <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={onClose}>{t('Đóng')}</button>;

  const dongKetQua = (
    <div className="m-0 flex flex-wrap items-center gap-x-2 gap-y-1 pt-3 text-[14px]">
      <span className="font-semibold text-slate-100"><span className="text-ok">✓</span> {dich(bt.daXong)}</span>
      {bt.ngayThi && <span className="text-slate-400">· {t('thi {ngay}', { ngay: shortDate(bt.ngayThi, hn) })}</span>}
      {/* OV-13q + chủ SP 26/11: bấm ngày hạn → hộp gia hạn nhỏ đè panel này (không đóng panel); không còn nút "Gia hạn". */}
      {!bt.chon && bt.coTheGiaHan && bt.han && <HanBam ten={shortDate(bt.han, hn)} onClick={() => setGiaHan(true)} className="text-slate-400">{t('hạn {ngay}', { ngay: shortDate(bt.han, hn) })}</HanBam>}
      <span className="flex-1" />
      {onSuaKetQua && bt.chon !== 'hoc_tiep' && <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 font-semibold sm:min-h-0" onClick={onSuaKetQua}>{t('Sửa')}</button>}
      <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 sm:min-h-0" onClick={() => setLichSu(true)}>{t('Lịch sử')}</button>
      {giaHan && <HopGiaHan x={{ cycleId, han: bt.han, daGiaHan: bt.daGiaHan }} hocVien={em?.ten || null} lop={lop ?? bt.lopNay?.code ?? null}
        onClose={() => setGiaHan(false)} onDone={() => { reload(); onDone?.(); }} />}
    </div>
  );

  if (daLuu) {
    return (
      <KhungPanel hd="sau-thi" tieuDe={tieuDe} dau={dau} quayLai={quayLai} onDong={onClose}>
        <KhoiDaLuu x={daLuu.x} luc={daLuu.luc} nutChinh={viecTiep} onHoanTac={() => setDaLuu(null)} />
      </KhungPanel>
    );
  }

  /* Đã chọn (hoặc người xem không chọn được): khối trạng thái — Huỷ hẹn / Hoàn tác / Quay lại học. */
  /* N224 lệch 4: mở sẵn Lộ trình mới (`chonSan`) chỉ khi người xem chọn được — không thì khối trạng thái, không form gửi ra 403. */
  if (!bt.coTheChon || (!doi && bt.chon)) {
    const chu = !bt.chon ? t('Chờ chọn bước tiếp')
      : bt.hen ? t('Hẹn bắt đầu {tuan} · {lop}', { tuan: tuanLich(bt.hen, hn), lop: bt.henLop ?? '—' })
        : t('Đã chọn: {chon}', { chon: NHAN_SAU_THI[bt.chon] });
    return (
      <KhungPanel hd="sau-thi" tieuDe={tieuDe} dau={dau} quayLai={quayLai} onDong={onClose}
        chan={{ v3: true, dongTren: tt ? <TrangThaiLuu tt={tt} loi={loi} /> : undefined }}>
        {dongKetQua}
        <div className="mt-3 rounded-[10px] px-3 py-2.5 text-sm" style={{ background: 'var(--surface-2)' }}>
          <b className="font-semibold text-slate-100">{chu}</b>
          {bt.chon && <span className="text-slate-400">{bt.luc ? ` · ${ngay(bt.luc, hn)}` : ''}{bt.boi ? ` · ${bt.boi}` : ''}</span>}
        </div>
        {/* SUA-LUU-TRU (việc 5): kết quả thi thật đổi sau khi chọn — nhắc nhẹ, không chặn. */}
        {bt.chon && bt.kqDaDoi && <p className="m-0 mt-2 text-sm text-soon">{t('Kết quả đã đổi — xem lại bước tiếp?')}</p>}
        {bt.chon === 'hoc_tiep' && !!bt.lanSauGiu?.length && <p className="m-0 mt-2 text-sm text-slate-400">{t('Đã có dữ liệu lần thi sau ({ds}) — Hoàn tác / Đổi giữ nguyên phần này.', { ds: bt.lanSauGiu.map((x) => dich(x)).join(', ') })}</p>}
        {/* N224 (chủ SP 15/12): Lưu trữ không khoá Bước tiếp — chỉ người không chọn được (vai) thấy lý do, không nút. */}
        {!bt.coTheChon && <p className="m-0 mt-2 text-[13px] text-slate-400">{t('Chỉ TVV / CX / Lead TVV, Head, GĐCN, Quản trị hoặc người được giao chọn Bước tiếp.')}</p>}
        {bt.chon && bt.coTheChon && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {/* SUA-LUU-TRU (việc 3): Đổi = chọn lại tại chỗ (máy chủ gỡ lựa chọn cũ + làm mới, một giao dịch). HOTFIX-MO-KHOA: luôn bấm được — không hoàn tác
                chính xác được thì máy chủ đi thẳng từ trạng thái hiện tại. */}
            <NutChu onClick={() => { setDoi(true); setChon(null); setTt(null); setLoi(null); }} disabled={tt === 'dang'}>{t('Đổi')}</NutChu>
            {bt.chon === 'tam_dung' && <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={() => { setDoi(true); setChon('lo_trinh_moi'); }}>{t('Quay lại học')}</button>}
            {(bt.hen || bt.hoanTacDuoc) && (
              <NutChu onClick={() => { setTt('dang'); setLoi(null); boChon().then(() => setTt(null), (e: any) => { setTt('loi'); setLoi(e?.message ?? null); }); }} disabled={tt === 'dang'}>
                {bt.hen ? t('Huỷ hẹn') : t('Hoàn tác')}
              </NutChu>
            )}
          </div>
        )}
      </KhungPanel>
    );
  }

  if (chon === 'lo_trinh_moi') {
    return (
      <PanelLoTrinhMoi bt={bt} hocVien={em?.ten ? em : null} lop={lop} dau={dau} onClose={onClose}
        quayLai={{ nhan: tieuDe, onClick: () => setChon(null), cung: true }}   // N251 ③: bước của chính việc — giữ khung chung
        onSaved={(x) => { lamMoi(); setDaLuu({ x: { ...x, hoanTac: x.hoanTac ? () => (x.hoanTac as () => Promise<void>)().then(() => { lamMoi(); reload(); onDone?.(); }) : undefined }, luc: gio() }); setDoi(false); reload(); onDone?.(); }} />
    );
  }
  const nut = chon === 'dung'
    ? <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={luuDung} disabled={tt === 'dang'}>{dung.quayLai ? NHAN_SAU_THI.tam_dung : NHAN_SAU_THI.ket_thuc}</button>
    : chon === 'hoc_tiep'
      ? <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={luuHocTiep} disabled={tt === 'dang' || bt.hocTiepDuoc === false}>{NHAN_SAU_THI.hoc_tiep}</button>
      : undefined;
  const luuChon = chon === 'hoc_tiep' ? luuHocTiep : luuDung;
  return (
    <KhungPanel hd="sau-thi" tieuDe={tieuDe} dau={dau} quayLai={quayLai} onDong={onClose}
      chan={{ v3: true, daSua: chon === 'dung' || chon === 'hoc_tiep', chinh: nut, dongTren: chon ? <TrangThaiLuu tt={tt ?? 'nhap'} loi={loi} onThuLai={luuChon} /> : undefined }}>
      {dongKetQua}
      <div className="pt-3">
        <CanLam>
          {bt.chon && (
            <div className="mb-2"><DongDangDoi tu={NHAN_SAU_THI[bt.chon]} onGiu={() => { setDoi(false); setChon(null); setTt(null); setLoi(null); }} /></div>
          )}
          {/* N191 (chủ SP 10/12 "3 nút xấu"): cùng nhóm nút đoạn đều bề ngang với panel Thi thật (`LuaChonRadio doan deu`) — mô tả từng hướng đã có ở khối "Khi lưu, web sẽ". */}
          <LuaChonRadio doan deu ten={`bt-doi-${cycleId}`} nhan={tieuDe} value={chon}
            muc={HUONG_SAU_THI.map((k) => [k, k === 'dung' ? t('Kết thúc') : NHAN_HUONG_SAU_THI[k]] as const)} onChange={(k) => setChon(k)} />
          {bt.goiY && <p className="m-0 mt-1.5 text-[13px] text-slate-400">{t('gợi ý')}: {bt.goiY === 'dung' ? t('Kết thúc') : NHAN_HUONG_SAU_THI[bt.goiY]}</p>}
          {chon === 'dung' && <KhoiDung v={dung} onChange={setDung} loTrinh={bt.route ?? null} disabled={tt === 'dang'} />}
          {chon === 'hoc_tiep' && <KhoiHocTiep bt={bt} v={hocTiep} onChange={setHocTiep} loTrinh={bt.route ?? null} bamLuu={bamHt} disabled={tt === 'dang'} />}
          {(chon === 'dung' || chon === 'hoc_tiep') && <div className="hidden flex-wrap items-center gap-2 sm:flex">{nut}</div>}
        </CanLam>
      </div>
    </KhungPanel>
  );
}
