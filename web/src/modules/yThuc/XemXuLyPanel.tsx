import { useContext, useState } from 'react';
import { api, invalidate } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { useSession } from '../../lib/session.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { DongQuyChe, Hang2, Khoi, KhungPanel, Truong } from '../../ui/KhungPanel.tsx';
import { ConfirmDialog } from '../../ui/Drawer.tsx';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { BangChung } from '../../ui/BangChung.tsx';
import { ChonNgayGan } from '../../ui/ChonNgay.tsx';
import { ChonNguoi } from '../../ui/PeoplePicker.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { CHU_TOI_THIEU, bacDu, hanDuyetNgay, kindCuaBac, ngayNgan, nguoiThanhPayload, nguoiThieu, nhanLoaiXuLy, quyCheThuHoi, type NguoiChon } from '@shared/domain/index.ts';
import { lamMoiYThuc, type XuLyView } from './kieu.ts';
import { DongViPham } from './DongViPham.tsx';
import { dich, t } from '@shared/i18n/index.ts';
import { ChuNhe } from '../../ui/ChuDinhDang.tsx';
import { GopViPham } from './GopViPham.tsx';
import { BaoDoiViec } from '../congViec/KhoiGiaoViec.tsx';

/**
 * XEM MỘT LẦN XỬ LÝ — `GET /y-thuc/xu-ly/:id`. Lần xử lý đã xong, đề xuất đang chờ / đã duyệt / bị từ chối (lý do từ chối nằm ở thẻ — Q13). Tệp/liên kết vẫn
 * bổ sung được khi người xem xử lý được Ý thức của em (quyền do máy chủ kiểm).
 *
 * PR-LUI-a1 (mockup 16–17): `Sửa vi phạm` (thêm / bỏ vi phạm của lần xử lý, còn ≥ 1) và `Xoá lần xử lý` (chỉ lần mới nhất của chuỗi; hỏi một dòng,
 * bậc tự tính lại). Quyền do máy chủ tính: `coTheSua` / `coTheXoa` — nút chỉ hiện khi máy chủ cho.
 * OV-7a: lần đã thực hiện `Sửa` ngày / người / mô tả; đề xuất QL đã duyệt mà bấm nhầm "Đã thực hiện" → `Chưa thực hiện`; đề xuất còn chờ: người gửi
 * `Sửa` mô tả (thẻ Chờ duyệt đổi theo) hoặc `Rút đề xuất` (thay Xoá lần xử lý — thẻ đóng "Người gửi đã rút").
 * LUAT-5 (luật 5): `Xoá lần xử lý` → `Thu hồi…` (cùng chỗ, cùng hộp hỏi + ô Lý do *): GVCN gửi QL duyệt, QL thu hồi thẳng; dòng trạng thái thu hồi
 * (chờ / QL từ chối + lý do / đã thu hồi) — người gửi `Rút yêu cầu thu hồi` khi QL chưa quyết. Lần "Đã thu hồi" chỉ xem.
 */
export function XemXuLyPanel({ measureId, onClose, onDaThucHien, onDone, goiGop }: {
  measureId: number | null; onClose: () => void;
  /** N184: mở từ "Xử lý vi phạm" khi em đang có lần này — vi phạm (ngoài cụm chờ) tích sẵn để gộp. */
  goiGop?: readonly number[];
  /** Đề xuất đã duyệt, chờ "Đã thực hiện" → nút mở panel Đã thực hiện. */
  onDaThucHien?: (id: number) => void;
  /** Sau khi sửa / xoá: nơi gọi làm mới thang + danh sách. */
  onDone?: () => void;
}) {
  const toast = useToast();
  const { homNay } = useNgayNghiepVu();
  const { data: d, error, reload } = useApi<XuLyView>(measureId !== null ? `/y-thuc/xu-ly/${measureId}` : null, [measureId]);
  const [sua, setSua] = useState(false);
  const [chon, setChon] = useState<number[]>([]);
  const [daBam, setDaBam] = useState(false);
  const [hoiXoa, setHoiXoa] = useState(false);
  const [lyDo, setLyDo] = useState('');
  /* YT-BAO-PH ([XM 1]): QL thu hồi thẳng lần TVV đã báo PH → mặc định nhờ TVV báo lại. */
  const [baoLai, setBaoLai] = useState(true);
  const [busy, setBusy] = useState(false);
  const [loiMay, setLoiMay] = useState<string | null>(null);
  /* OV-7a: sửa thông tin (ngày / người / mô tả) — `null` = không sửa. */
  const [tt, setTt] = useState<{ ngay: string; nguoi: NguoiChon | null; moTa: string } | null>(null);
  const { session } = useSession();
  /* PR-48 ④: thu hồi mở lại việc Xử lý của em — dòng danh sách đang giữ "✓ xong" (T8: danh sách chưa tải lại khi panel mở) hiện lại như việc mở. */
  const baoDoi = useContext(BaoDoiViec);
  if (measureId === null) return null;
  const the = d?.the;
  /* SUA-NO-RA (LUAT-5-c): người gửi đã rời lớp (máy chủ: hết quyền sửa lần xử lý) → không còn Sửa / Rút; QL xử lý thẻ. */
  const laNguoiGui = !!the && the.trangThai === 'cho' && the.nguoiXinId === session?.user?.id && !!d?.coTheSua;
  const rutDuoc = d?.status === 'cho_duyet' && laNguoiGui;
  /* LUAT-5: QL thu hồi thẳng (cờ máy chủ theo quyền duyệt của em); người khác gửi QL. */
  /* N125 ① (chủ SP 02/12): thu hồi không cần duyệt — GVCN cũng thu hồi thẳng (máy chủ áp ngay, Hoàn tác 60 giây). */
  const ql = true;
  const th = d?.thuHoi ?? null;
  const rutThuHoi = th?.trangThai === 'cho' && th.nguoiXinId === session?.user?.id && !!d?.coTheSua;
  const dongThuHoi = !th || !d ? null
    /* LG-10 (chủ SP 15/11): QL quá hạn chưa quyết → máy chốt theo GVCN (thu hồi có hiệu lực). */
    : th.trangThai === 'cho' ? (th.hanDuyet
      ? t('Chờ Head duyệt thu hồi · gửi {ngay} · quá {han} tự chốt theo GVCN: “{lyDo}”', { ngay: ngayNgan(th.taoLuc), han: ngayNgan(th.hanDuyet), lyDo: th.lyDo ?? '' })
      : t('Chờ Head duyệt thu hồi · gửi {ngay}: “{lyDo}”', { ngay: ngayNgan(th.taoLuc), lyDo: th.lyDo ?? '' }))
    : th.trangThai === 'tu_choi' ? t('{x} từ chối thu hồi {ngay}: “{lyDo}”', { x: th.nguoiDuyet ?? 'Head', ngay: ngayNgan(th.xuLyLuc), lyDo: th.lyDoTuChoi ?? '' })
    : th.trangThai === 'duyet' && d.status === 'thu_hoi' ? t('Đã thu hồi {ngay} · {x} duyệt: “{lyDo}”', { x: th.nguoiDuyet ?? 'Head', ngay: ngayNgan(th.xuLyLuc), lyDo: th.lyDo ?? '' })
    : th.trangThai === 'tu_dong' && d.status === 'thu_hoi' ? t('Đã thu hồi {ngay} · tự chốt vì hết hạn duyệt: “{lyDo}”', { ngay: ngayNgan(th.xuLyLuc), lyDo: th.lyDo ?? '' })
    : null;

  const moSua = () => { if (d) { setChon(d.viPham.map((v) => v.id)); setDaBam(false); setLoiMay(null); setTt(null); setSua(true); } };
  const moSuaTt = () => {
    if (!d) return;
    setSua(false); setDaBam(false); setLoiMay(null);
    setTt({ ngay: d.performedOn ?? '', moTa: d.note ?? '', nguoi: d.nguoiNgoai ? { kieu: 'ngoai', ten: d.nguoiNgoai } : d.nguoiId ? { kieu: 'tai_khoan', id: d.nguoiId, ten: d.nguoi ?? '' } : null });
  };
  const dong = () => { setSua(false); setTt(null); setHoiXoa(false); setLyDo(''); setLoiMay(null); onClose(); };
  /* PTA 03/12 (⑤): lần đã thực hiện — Mô tả KHÔNG bắt buộc như lúc tạo (trống → máy ghi câu "{bậc} · {vi phạm}"); có chữ thì ≥ N. Đề xuất (Lý do) giữ bắt buộc. */
  const ngan = (x: string) => (d?.status === 'done' ? x.trim().length > 0 && x.trim().length < CHU_TOI_THIEU : x.trim().length < CHU_TOI_THIEU);
  const loiTt = tt ? (ngan(tt.moTa) ? t('Mô tả cần ít nhất {n} ký tự', { n: CHU_TOI_THIEU }) : d?.status === 'done' && !tt.ngay ? t('Chọn ngày thực hiện') : d?.status === 'done' ? nguoiThieu(tt.nguoi, true) : null) : null;

  const luuTt = async () => {
    setDaBam(true);
    if (!d || !tt || loiTt) return;
    setBusy(true); setLoiMay(null);
    try {
      if (d.status === 'done') await api.patch(`/discipline-measures/${d.id}`, { note: tt.moTa.trim(), performedOn: tt.ngay, ...nguoiThanhPayload(tt.nguoi) });
      else await api.put(`/yeu-cau/${the!.id}`, { note: tt.moTa.trim() });
      lamMoiYThuc(); invalidate('/yeu-cau'); onDone?.(); reload();
      toast.push('ok', t('Đã lưu lần xử lý'));
      setTt(null); setDaBam(false);
    } catch (e: any) { setLoiMay(e.message); } finally { setBusy(false); }
  };
  const chuaThucHien = async () => {
    if (!d) return;
    setBusy(true); setLoiMay(null);
    /* N278 ④ (4.4, K5): như "Chưa thực hiện" ở panel Thực hiện xử lý — Hoàn tác ghi lại "Đã thực hiện" đúng ngày · người cũ. */
    const cu = d.performedOn ? { performedOn: d.performedOn, ...nguoiThanhPayload(d.nguoiNgoai ? { kieu: 'ngoai', ten: d.nguoiNgoai } : d.nguoiId ? { kieu: 'tai_khoan', id: d.nguoiId, ten: d.nguoi ?? '' } : null) } : null;
    const xong = () => { lamMoiYThuc(); onDone?.(); reload(); };
    try {
      await api.post(`/y-thuc/xu-ly/${d.id}/chua-thuc-hien`);
      xong();
      const chu = t('{nhan}: về Đã duyệt · chờ thực hiện', { nhan: bacDu(dich(d.nhan)) });
      if (cu) toast.hoanTac(chu, async () => {
        try { await api.post(`/y-thuc/xu-ly/${d.id}/da-thuc-hien`, { ...cu, phDu: false }); xong(); }
        catch (e: any) { toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.')); }
      }); else toast.push('ok', chu);
    } catch (e: any) { setLoiMay(e.message); } finally { setBusy(false); }
  };
  const doi = (id: number) => setChon((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));

  const luu = async () => {
    setDaBam(true);
    if (!chon.length || !d) return;
    setBusy(true); setLoiMay(null);
    try {
      await api.patch(`/discipline-measures/${d.id}/vi-pham`, { violationIds: chon });
      lamMoiYThuc(); onDone?.(); reload();
      toast.push('ok', t('Đã lưu lần xử lý'));
      setSua(false);
    } catch (e: any) { setLoiMay(e.message); } finally { setBusy(false); }
  };

  const xoa = async () => {
    if (!d) return;
    if (!rutDuoc && lyDo.trim().length < CHU_TOI_THIEU) { setDaBam(true); return; }   // RA-2511 (N50 ⑥): như máy chủ
    setBusy(true); setLoiMay(null);
    try {
      if (rutDuoc) await api.post(`/yeu-cau/${the!.id}/rut`);
      else await api.post(`/discipline-measures/${d.id}/thu-hoi`, { lyDo: lyDo.trim(), ...(ql && d.daBaoPh ? { baoLai } : {}) });
      lamMoiYThuc(); invalidate('/yeu-cau');
      if (rutDuoc) toast.push('ok', t('Đã rút đề xuất {nhan}', { nhan: bacDu(dich(d.nhan)) }));
      else {
        const id = d.id, sid = d.studentId;
        toast.hoanTac(t('Đã thu hồi {nhan}', { nhan: bacDu(dich(d.nhan)) }), async () => {
          try { await api.post(`/discipline-measures/${id}/thu-hoi/hoan-tac`); lamMoiYThuc(); invalidate('/yeu-cau'); onDone?.(); baoDoi?.({ loai: 'xu_ly', id: sid, han: null, taiLai: true }); reload(); toast.push('ok', t('Đã hoàn tác')); }
          catch (e: any) { toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.')); }
        }, { key: `thu-hoi-${id}` });
      }
      setHoiXoa(false); setDaBam(false); onDone?.();
      if (!rutDuoc) baoDoi?.({ loai: 'xu_ly', id: d.studentId, han: null, moLai: true });   // sau `onDone` (nó đánh dấu dòng "vừa làm")
      if (rutDuoc) dong(); else { setLyDo(''); reload(); }
    } catch (e: any) { setLoiMay(e.message); } finally { setBusy(false); }
  };
  /* N269 ⑧ (K5): lần đã thu hồi — Khôi phục sau khi toast Hoàn tác tắt (máy chủ: người sửa được lần xử lý). N273 23: toast "✓ · Hoàn tác" (máy chủ đảo y nguyên). */
  const khoiPhuc = async () => {
    if (!d) return;
    setBusy(true); setLoiMay(null);
    try {
      await api.post(`/discipline-measures/${d.id}/khoi-phuc`);
      const id = d.id, sid = d.studentId;
      const taiLai = () => { lamMoiYThuc(); invalidate('/yeu-cau'); onDone?.(); baoDoi?.({ loai: 'xu_ly', id: sid, han: null, taiLai: true }); reload(); };
      taiLai();
      toast.hoanTac(t('Đã khôi phục {nhan}', { nhan: bacDu(dich(d.nhan)) }), async () => {
        try { await api.post(`/discipline-measures/${id}/khoi-phuc/hoan-tac`); taiLai(); toast.push('ok', t('Đã hoàn tác')); }
        catch (e: any) { toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.')); }
      }, { key: `khoi-phuc-${id}` });
    } catch (e: any) { setLoiMay(e.message); } finally { setBusy(false); }
  };
  const rutTh = async () => {
    if (!th || !d) return;
    setBusy(true); setLoiMay(null);
    try {
      await api.post(`/yeu-cau/${th.id}/rut`);
      invalidate('/yeu-cau'); onDone?.(); reload();
      toast.push('ok', t('Đã rút yêu cầu thu hồi {nhan}', { nhan: bacDu(dich(d.nhan)) }));
    } catch (e: any) { setLoiMay(e.message); } finally { setBusy(false); }
  };

  /* Mọi vi phạm để chọn: đang gắn (đã chọn sẵn) + chưa xử lý của em, cũ trước mới sau. */
  const dsChon = d ? [...d.viPham, ...d.chuaXuLy].sort((a, b) => a.occurredOn.localeCompare(b.occurredOn) || a.id - b.id) : [];
  const dangGan = new Set(d?.viPham.map((v) => v.id));
  const bacVe = d?.bacVe ? bacDu(dich(nhanLoaiXuLy(kindCuaBac(d.bacVe)))) : t('chưa có bậc');

  return (
    <>
      <KhungPanel tieuDe={d ? bacDu(dich(d.nhan)) : t('Lần xử lý')} hocVien={d?.ten} onDong={dong}
        ngCanh={d ? <span className="truncate">{dich(d.statusLabel)}{d.bac ? t(' · bậc {bac} trên thang', { bac: d.bac }) : t(' · ngoài thang, không đổi bậc')}</span> : undefined}
        chan={{
          daSua: sua || !!tt,
          huy: sua || tt ? { nhan: t('Huỷ thay đổi'), onClick: () => { setSua(false); setTt(null); setLoiMay(null); }, disabled: busy } : { nhan: t('Đóng'), onClick: dong },
          xoa: sua || tt ? undefined
            : d?.coTheThuHoi || rutDuoc ? { nhan: rutDuoc ? t('Rút đề xuất') : t('Thu hồi…'), onClick: () => { setLoiMay(null); setLyDo(''); setBaoLai(true); setDaBam(false); setHoiXoa(true); } }
            : rutThuHoi ? { nhan: t('Rút yêu cầu thu hồi'), onClick: () => void rutTh() } : undefined,
          phu: d?.status === 'done' && d.quyetLuc && d.coTheSua && !sua && !tt
            ? <button type="button" className="btn min-h-[44px] sm:min-h-0" disabled={busy} onClick={() => void chuaThucHien()}>{t('Chưa thực hiện')}</button>
            : d?.coTheKhoiPhuc ? <button type="button" className="btn min-h-[44px] sm:min-h-0" disabled={busy} onClick={() => void khoiPhuc()}>{busy ? t('Đang lưu…') : t('Khôi phục')}</button> : undefined,
          conThieu: tt && daBam && loiTt ? [{ nhan: t('Lần xử lý'), lyDo: loiTt }] : undefined,
          chinh: sua
            ? <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" disabled={busy} onClick={() => void luu()}>{busy ? t('Đang lưu…') : t('Lưu')}</button>
            : tt
              ? <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" disabled={busy} onClick={() => void luuTt()}>{busy ? t('Đang lưu…') : t('Lưu')}</button>
              : d?.status === 'da_duyet' && d.canManage && onDaThucHien
                ? <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={() => onDaThucHien(d.id)}>{t('Đã thực hiện…')}</button> : undefined,
        }}>
        {error ? <div className="pt-3"><ErrorState message={error.message} status={error.status} onRetry={reload} /></div> : !d ? <div className="pt-3"><Skeleton rows={4} /></div> : (
          <>
            {dongThuHoi && <p className="m-0 pt-3 text-sm text-slate-300" role="status">{dongThuHoi}</p>}
            {d.status === 'done' && tt ? (
              <Khoi tieuDe={t('Đã thực hiện')}>
                <Hang2>
                  <Truong nhan={t('Ngày thực hiện')} batBuoc loi={daBam && !tt.ngay ? t('Chọn ngày thực hiện') : null}>
                    <ChonNgayGan value={tt.ngay} onChange={(v) => setTt({ ...tt, ngay: v })} />
                  </Truong>
                  <Truong nhan={t('Người thực hiện')} batBuoc as="div" loi={daBam ? nguoiThieu(tt.nguoi, true) : null}>
                    <ChonNguoi nhom="nhan_vien" value={tt.nguoi} onChange={(v) => setTt({ ...tt, nguoi: v })} studentId={d.studentId} />
                  </Truong>
                </Hang2>
                <Truong nhan={t('Mô tả')} batBuoc={d.status !== 'done'} tuyChon={d.status === 'done'} loi={daBam && ngan(tt.moTa) ? t('Cần ít nhất {n} ký tự', { n: CHU_TOI_THIEU }) : null} dem={{ co: tt.moTa.trim().length, can: CHU_TOI_THIEU }}>
                  <textarea className="field w-full" rows={3} value={tt.moTa} onChange={(e) => setTt({ ...tt, moTa: e.target.value })} placeholder={d.status === 'done' ? t('Để trống: máy ghi bậc · vi phạm') : undefined} />
                </Truong>
                {loiMay && <p className="m-0 text-xs text-late" role="alert">{loiMay}</p>}
              </Khoi>
            ) : d.status === 'done' || (d.status === 'thu_hoi' && d.performedOn) ? (
              <Khoi tieuDe={t('Đã thực hiện')}>
                {d.coTheSua && !sua && <button type="button" className="btn btn-sm min-h-[44px] self-start sm:min-h-0" onClick={moSuaTt}>{t('Sửa')}</button>}
                <div className="grid grid-cols-2 gap-3 text-sm text-slate-200">
                  <Truong nhan={t('Ngày thực hiện')} as="div">{ngayNgan(d.performedOn)}</Truong>
                  <Truong nhan={t('Người thực hiện')} as="div">{d.nguoi ?? '—'}</Truong>
                </div>
                <Truong nhan={t('Mô tả')} as="div"><div className="m-0 whitespace-pre-wrap break-words text-sm text-slate-200">{d.note ? <ChuNhe chu={d.note} /> : '—'}</div></Truong>
                {!tt && !sua && !hoiXoa && loiMay && <p className="m-0 text-xs text-late" role="alert">{loiMay}</p>}
              </Khoi>
            ) : (
              <Khoi tieuDe={t('Đề xuất Head duyệt')}>
                {rutDuoc && !tt && !sua && <button type="button" className="btn btn-sm min-h-[44px] self-start sm:min-h-0" onClick={moSuaTt}>{t('Sửa')}</button>}
                {tt ? (
                  <Truong nhan={t('Mô tả')} batBuoc loi={daBam && tt.moTa.trim().length < CHU_TOI_THIEU ? t('Cần ít nhất {n} ký tự', { n: CHU_TOI_THIEU }) : null} dem={{ co: tt.moTa.trim().length, can: CHU_TOI_THIEU }}>
                    <textarea className="field w-full" rows={3} value={tt.moTa} onChange={(e) => setTt({ ...tt, moTa: e.target.value })} />
                  </Truong>
                ) : <div className="m-0 whitespace-pre-wrap break-words text-sm text-slate-200">{d.note ? <ChuNhe chu={d.note} /> : '—'}</div>}
                {tt && loiMay && <p className="m-0 text-xs text-late" role="alert">{loiMay}</p>}
                {the && (
                  <p className="m-0 text-xs text-slate-400">
                    {t('Gửi {ngay}{x}{x2}{x3}', { ngay: ngayNgan(the.taoLuc), x: the.trangThai === 'cho' && the.hanDuyet ? t(' · Head trả lời trước {ngay}', { ngay: ngayNgan(the.hanDuyet) }) : '', x2: the.trangThai === 'duyet' ? t(' · {x} đã duyệt {ngay} — ghi "Đã thực hiện" trong 5 ngày', { x: the.nguoiDuyet ?? 'Head', ngay: ngayNgan(d.quyetLuc) }) : '', x3: the.trangThai === 'tu_choi' ? t(' · {x} từ chối {ngay}: “{x2}”', { x: the.nguoiDuyet ?? 'Head', ngay: ngayNgan(d.quyetLuc), x2: the.lyDoTuChoi ?? '' }) : '' })}
                  </p>
                )}
              </Khoi>
            )}
            {!sua && <GopViPham m={d} tickThem={goiGop} onDoi={() => { lamMoiYThuc(); onDone?.(); reload(); }} />}
            <Khoi tieuDe={t('{n} vi phạm', { n: d.viPham.length })}>
              {d.coTheSua && !sua && <button type="button" className="btn btn-sm self-start" onClick={moSua}>{t('Sửa vi phạm')}</button>}
              {sua ? (
                <>
                  <ul className="m-0 list-none space-y-0.5 p-0">
                    {dsChon.map((v) => (
                      <li key={v.id} className="min-h-[44px] py-1 text-sm text-slate-200 sm:min-h-0">
                        {/* VI-PHAM-MO: ô tick chỉ chọn; bấm TÊN mở mô tả tại chỗ. */}
                        <DongViPham v={v} ngay={ngayNgan(v.occurredOn)}
                          truoc={<label className="-m-3 shrink-0 cursor-pointer p-3"><input type="checkbox" className="mt-0.5 block" checked={chon.includes(v.id)} onChange={() => doi(v.id)} aria-label={`${ngayNgan(v.occurredOn)} ${dich(v.categoryLabel)}: ${v.ten}`} /></label>}
                          duoi={<>{dich(v.categoryLabel)}{dangGan.has(v.id) ? '' : t(' · chưa xử lý')}</>} />
                      </li>
                    ))}
                  </ul>
                  {daBam && !chon.length && <p className="m-0 text-xs text-late" role="alert">{t('Còn ít nhất 1 vi phạm')}</p>}
                  {loiMay && <p className="m-0 text-xs text-late" role="alert">{loiMay}</p>}
                </>
              ) : d.viPham.length === 0 ? <p className="m-0 text-xs text-slate-400">{t('Vi phạm đã bị xoá — lần xử lý vẫn giữ, bậc không lùi.')}</p> : (
                <ul className="m-0 list-none space-y-1 p-0 text-sm text-slate-200">
                  {d.viPham.map((v) => <li key={v.id} className="min-w-0"><DongViPham v={v} nhom={dich(v.categoryLabel)} ngay={ngayNgan(v.occurredOn)} /></li>)}
                </ul>
              )}
            </Khoi>
            <Khoi tieuDe={t('Tệp hoặc liên kết')}>
              <BangChung ownerType="discipline_measure" ownerId={d.id} canEdit={d.canManage} tieuDe="" />
            </Khoi>
          </>
        )}
      </KhungPanel>

      {/* Hộp hỏi MỘT DÒNG (mẫu `DeleteViolationConfirm`): panel con, lớp z trên, không đóng panel này. LUAT-5: Thu hồi thêm ô Lý do *. */}
      {/* 6c-2 (lỗi 9): hộp nhỏ trong panel (không ngăn 480 đè); LUAT-5: Thu hồi có ô Lý do * — đang gõ thì đóng hỏi một lần. */}
      {d && (
        <ConfirmDialog open={hoiXoa} onClose={() => setHoiXoa(false)} onConfirm={() => void xoa()} danger busy={busy} z="z-[60]"
          title={rutDuoc ? t('Rút đề xuất này?') : ql ? t('Thu hồi lần xử lý này?') : t('Gửi Head thu hồi?')}
          confirmLabel={rutDuoc ? t('Rút đề xuất') : ql ? t('Thu hồi') : t('Gửi Head')} busyLabel={rutDuoc ? t('Đang rút…') : ql ? t('Đang thu hồi…') : t('Đang gửi…')} daSua={!rutDuoc && !!lyDo.trim()}
          body={<>
            <p className="m-0">
              {rutDuoc ? t('Rút đề xuất · mất lần xử lý {nhan} ngày {ngay} và {soTep} tệp bằng chứng · {length} vi phạm về chưa xử lý', { nhan: bacDu(dich(d.nhan)), ngay: the?.taoLuc ? ngayNgan(the.taoLuc) : '—', length: d.viPham.length, soTep: d.soTep }) : t('{nhan} · {length} vi phạm · bậc về {bacVe}', { nhan: bacDu(dich(d.nhan)), length: d.viPham.length, bacVe })}
            </p>
            {!rutDuoc && (
              <div className="pt-3">
                <Truong nhan={t('Lý do')} batBuoc loi={daBam && lyDo.trim().length < CHU_TOI_THIEU ? t('Cần ít nhất {n} ký tự', { n: CHU_TOI_THIEU }) : null}>
                  <textarea className="field w-full" rows={2} value={lyDo} onChange={(e) => setLyDo(e.target.value)} autoFocus />
                </Truong>
                {ql && d.daBaoPh && (
                  <label className="mt-2 flex min-h-[44px] items-center gap-2 text-sm text-slate-200 sm:min-h-0">
                    <input type="checkbox" className="h-[18px] w-[18px] accent-[color:var(--accent)]" checked={baoLai} disabled={busy} onChange={(e) => setBaoLai(e.target.checked)} />
                    {t('Nhờ TVV báo lại PH')}
                  </label>
                )}
              </div>
            )}
            {loiMay && <p className="m-0 mt-2 text-xs text-late" role="alert">{loiMay}</p>}
            {/* GD-4b Q50 + lời 33 (LG-10): dòng quy chế thu hồi, ngay trên hàng nút của hộp. */}
            {!rutDuoc && <div className="mt-3"><DongQuyChe px="px-0" qc={quyCheThuHoi({ ql, soNgay: hanDuyetNgay(homNay), daBaoPh: !!d.daBaoPh, baoLai })} /></div>}
          </>} />
      )}
    </>
  );
}
