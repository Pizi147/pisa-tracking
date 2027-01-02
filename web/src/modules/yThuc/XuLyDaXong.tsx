import { useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, invalidate } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { useSession } from '../../lib/session.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { DauMuc } from '../../ui/DauMuc.tsx';
import { ConfirmDialog } from '../../ui/Drawer.tsx';
import { DongQuyChe, KhungPanel, Truong } from '../../ui/KhungPanel.tsx';
import { ErrorState } from '../../ui/ui.tsx';
import { BadgeDuKien } from '../../ui/BadgeDuKien.tsx';
import { BangChung } from '../../ui/BangChung.tsx';
import { dauViec } from '../../ui/KhuonViec.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { useKhoaGiay } from '../../ui/khoaGiay.ts';
import { CHU_TOI_THIEU, TRAN_CHU_DAI, bacDu, duongHoSoHocVien, hanDuyetNgay, ngay as ngayHien, ngayNgan, ngayTheoGioVN, quyCheThuHoi, type ViecSinh } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { duongYThucHv, lamMoiYThuc, type BuocTuyen, type ViPhamV4, type XuLyView, type YThucHocVien } from './kieu.ts';
import { DongViPham, DsViPham, nhanVp } from './DongViPham.tsx';
import { GopViPham } from './GopViPham.tsx';
import { HOAN_TAC_MS } from './TraLai.tsx';
import { useKhoiPhucLan } from './khoiPhucLan.ts';
import { BaoDoiViec, OChu, useGiaoViec } from '../congViec/KhoiGiaoViec.tsx';
import { chiXemAi } from '../congViec/KhoiEmBaoPh.tsx';
import { KhuonThan } from '../congViec/KhuonThan.tsx';
import { NhatKyViec, ThanViec, chanViec, type DongNk } from '../congViec/KhungViecChung.tsx';
import { HangVuaSinh } from '../congViec/HangVuaSinh.tsx';
import { kemViecChinh, type MucVuaSinh } from '../congViec/khoVuaSinh.ts';
import { MucViecCon, TuyenViec } from '../congViec/MucViecCon.tsx';

/**
 * MỘT PANEL cho MỘT LẦN XỬ LÝ (N298, PR-E) — mở từ bất kì đâu (Công việc, Lịch sử hồ sơ HV / lớp, Tuyến, form Xử lý khi HV đang có lần chưa xong) đều là panel này:
 * lần đã xử lý · đề xuất chờ Head · Head từ chối · đã thu hồi, và đợt "Không xử lý" (`lan` null: vi phạm của đợt + lý do).
 * CÙNG khuôn panel việc (N238, N293): khối việc → Mô tả → Vi phạm → Đã xử lý → Tuyến → Việc con → Bình luận → Nhật ký. Quyền do máy chủ tính (`coThe…`).
 * Khối việc / bình luận thuộc dòng `viec_xu_ly` (id = HV, dùng lại cho đợt sau) — chỉ hiện ở lần mới nhất khi chưa có đợt mới, hoặc lần đang chờ Head.
 * N283: lần CŨ vẫn thêm được việc con — gắn đúng lần đang xem (`da_thuc_hien` × lần).
 */
/* N278 ④: bước "Xử lý vi phạm" (việc `xu_ly_xong` của lần) là CHÍNH panel này — "Việc này", không link mở lại chính nó. */
const laBuocXuLy = (b: BuocTuyen) => b.khoa === 'xu_ly';
export function XuLyDaXong({ studentId: emId, lan, vpIds = [], lop, dau: dauTai, goiGop, vuaSinh, onClose, onDone, onTiep }: {
  /** Đợt 42e: việc lần này vừa sinh (chỉ ngay sau khi lưu), đứng đầu khung kèm Hoàn tác. */ vuaSinh?: MucVuaSinh | null;
  /** Nơi gọi chỉ biết lần xử lý thì bỏ trống (đọc từ lần). */ studentId?: number; lan: number | null; vpIds?: readonly number[]; lop: string | null;
  /** N184: vi phạm vừa chọn ở form Xử lý — tích sẵn ở khối thêm. */ goiGop?: readonly number[];
  dau?: Parameters<typeof KhungPanel>[0]['dau']; onClose: () => void; onDone?: () => void; onTiep?: (() => void) | null;
}) {
  const toast = useToast();
  const { homNay } = useNgayNghiepVu();
  const { session } = useSession();
  const { data: m, error: loiM, reload: taiM } = useApi<XuLyView>(lan ? `/y-thuc/xu-ly/${lan}` : null, [lan]);
  const { data: d, error: loiD, reload: taiD } = useApi<YThucHocVien>(lan || !emId ? null : duongYThucHv(emId), [lan, emId]);
  const studentId = emId ?? m?.studentId ?? null;
  const gv = useGiaoViec('xu_ly', studentId);
  const gvLan = useGiaoViec('da_thuc_hien', lan && m?.status === 'done' && (m.lanSau || gv.g?.mo) ? lan : null);
  /* PR-48 ④: thu hồi mở lại việc Xử lý của HV — dòng danh sách đang giữ "✓ xong" hiện lại như việc mở. */
  const baoDoi = useContext(BaoDoiViec);
  const khoiPhucLan = useKhoiPhucLan(() => { onDone?.(); taiM(); gv.reload(); });
  const [hoi, setHoi] = useState(false);
  const [thuSinh, setThuSinh] = useState<MucVuaSinh | null>();   // đã thu hồi: hàng việc báo lại PH (không nhờ = null), thay hàng của lần lưu; hoàn tác thu hồi = trở lại hàng cũ
  const hangSinh = thuSinh === undefined ? vuaSinh : thuSinh;
  const [lyDo, setLyDo] = useState('');
  const [baoLai, setBaoLai] = useState(true);   // YT-BAO-PH: TVV đã báo PH → mặc định nhờ TVV báo lại
  const [daBam, setDaBam] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loiMay, setLoiMay] = useState<string | null>(null);
  const [thuHet, setThuHet] = useState(false);
  const giaoBaoLai = hoi && m?.status !== 'cho_duyet' && !!m?.daBaoPh && baoLai;   // N367: thu hồi kèm việc Báo lại PH → nút chờ 5 giây
  const conKhoa = useKhoaGiay(giaoBaoLai);

  const tieuDe = t('Xử lý vi phạm');
  const loi = loiM ?? loiD;
  if (loi) return <KhungPanel hd="xu-ly-vi-pham" tieuDe={tieuDe} dau={dauTai} onDong={onClose}><ErrorState message={loi.message} hint={loi.hint} status={loi.status} onRetry={lan ? taiM : taiD} /></KhungPanel>;
  const ten = m?.ten ?? d?.ten;
  /* Chờ cả khối việc rồi mới vẽ — ô Mô tả không đổi chỗ giữa lúc gõ. */
  if (!ten || !studentId || (!gv.g && !gv.error)) return <KhungPanel hd="xu-ly-vi-pham" tieuDe={tieuDe} dau={dauTai} onDong={onClose}><p className="mt-3 text-sm text-slate-400">{t('Đang tải…')}</p></KhungPanel>;

  const vp: ViPhamV4[] = m ? m.viPham : (d?.viPham ?? []).filter((v) => vpIds.includes(v.id));
  const the = m?.the ?? null;
  const th = m?.thuHoi ?? null;
  const choHead = m?.status === 'cho_duyet' || m?.status === 'da_duyet';
  /* SUA-NO-RA (LUAT-5-c): người gửi đã rời lớp → không còn Sửa / Rút; Head xử lý thẻ. */
  const laNguoiGui = !!the && the.trangThai === 'cho' && the.nguoiXinId === session?.user?.id && !!m?.coTheSua;
  const rutDuoc = m?.status === 'cho_duyet' && laNguoiGui;
  const kx = vp.find((v) => v.khongXuLy)?.khongXuLy ?? null;
  const ngayLan = m ? (choHead || m.status === 'tu_choi' ? the?.taoLuc ?? m.createdAt : m.performedOn) : kx?.luc ?? null;
  const x = dauViec({ em: { id: studentId, ten }, lop });
  const lienKet = <Link className="text-inherit di-trang" to={duongHoSoHocVien(studentId)}>{ten}</Link>;
  const dau = { ...x, loai: t('Việc · Ý thức & Phối hợp'), tieu: <span>{t('Xử lý')} · {lienKet}</span>, ten: t('Xử lý'), duoiTen: <span>· {lienKet}</span>,
    dong2: [m?.lopCu ?? lop ?? null, !m ? t('Không xử lý') : m.status === 'cho_duyet' ? <BadgeDuKien key="bac" nhan={m.nhan} /> : bacDu(dich(m.nhan)),
      !ngayLan ? null : choHead || m?.status === 'tu_choi' ? t('gửi {ngay}', { ngay: ngayNgan(ngayLan) }) : ngayNgan(ngayLan)] };
  const moiNhat = m ? m.status === 'done' && !m.lanSau : !!kx && !d!.viPham.some((v) => !vpIds.includes(v.id) && v.createdAt > kx.luc);
  /* N304: lần của lộ trình cũ — không khối việc / việc con (thuộc đợt đang học), chỉ đọc. */
  const g = m?.chiXem ? null : choHead ? gv.g ?? null : moiNhat && gv.g && !gv.g.mo ? gv.g : null;
  const con = m?.chiXem ? null : g ? { g, taiLai: gv.reload } : gvLan.g ? { g: gvLan.g, taiLai: gvLan.reload } : null;

  const taiHet = () => { lamMoiYThuc(); invalidate('/yeu-cau'); onDone?.(); taiM(); gv.reload(); };
  /** Thu hồi (có lý do) / rút đề xuất — cùng hộp hỏi. */
  const thuHoi = async () => {
    if (!m) return;
    if (!rutDuoc && lyDo.trim().length < CHU_TOI_THIEU) { setDaBam(true); return; }
    setBusy(true); setLoiMay(null);
    const nhan = bacDu(dich(m.nhan));
    try {
      if (rutDuoc) {
        const kq = await api.post<{ coTheHoanTac?: boolean }>(`/yeu-cau/${the!.id}/rut`), chu = t('Đã rút đề xuất {nhan}', { nhan });
        const moi = () => { lamMoiYThuc(); invalidate('/yeu-cau'); onDone?.(); };
        moi();
        if (!kq?.coTheHoanTac) toast.push('ok', chu);   // rút đề xuất xoá cả lần xử lý: máy chủ chưa đảo được thì không hứa
        else toast.hoanTac(chu, () => void api.post(`/yeu-cau/${the!.id}/rut/hoan-tac`)
          .then(() => { moi(); toast.push('ok', t('Đã hoàn tác')); }, (e: any) => toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.'))),
        { key: `rut-${the!.id}` });
        onClose();
        return;
      }
      const het = Date.now() + HOAN_TAC_MS;
      const r = await api.post<{ viecSinh?: ViecSinh[] }>(`/discipline-measures/${m.id}/thu-hoi`, { lyDo: lyDo.trim(), ...(m.daBaoPh ? { baoLai } : {}) });
      taiHet();
      baoDoi?.({ loai: 'xu_ly', id: studentId, han: null, moLai: true });   // sau `onDone` (nó đánh dấu dòng "vừa làm")
      const hoan = async (): Promise<boolean> => {
        try { await api.post(`/discipline-measures/${m.id}/thu-hoi/hoan-tac`); taiHet(); baoDoi?.({ loai: 'xu_ly', id: studentId, han: null, taiLai: true }); setThuSinh(undefined); toast.push('ok', t('Đã hoàn tác')); return true; }
        catch (e: any) { toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.')); return false; }
      };
      const coViec = giaoBaoLai && !!r.viecSinh?.length;
      setThuSinh(coViec ? { ds: r.viecSinh!, het, hoan: kemViecChinh(hoan) } : null);
      if (!coViec) toast.hoanTac(t('Đã thu hồi {nhan}', { nhan }), () => void hoan(), { key: `thu-hoi-${m.id}` });
      setHoi(false); setDaBam(false); setLyDo('');
    } catch (e: any) { setLoiMay(e?.message ?? t('Không lưu được')); } finally { setBusy(false); }
  };
  const khoiPhuc = async () => { setBusy(true); try { await khoiPhucLan({ id: m!.id, studentId, nhan: m!.nhan }); } finally { setBusy(false); } };

  /* N303: thêm / bớt vi phạm của lần; đề xuất đổi bậc đang chờ Head thì khoá (N159 x4) → ẩn. Luôn còn ≥ 1 vi phạm thật. */
  const suaVp = !!m?.coTheSua && !m.thayThe;
  const soThat = vp.filter((v) => !v.chiNhac).length;
  const datVp = (body: { them?: number[]; bo?: number[]; hoanTac?: true }) => api.patch(`/discipline-measures/${m!.id}/vi-pham`, body).then(taiHet);
  const boVp = async (v: ViPhamV4) => {
    setBusy(true);
    try {
      await datVp({ bo: [v.id] });
      toast.hoanTac(t('Đã bỏ "{ten}" khỏi lần xử lý', { ten: v.ten }), () => void datVp({ them: [v.id], hoanTac: true })
        .catch((e) => toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.'))), { key: `bo-vp-${v.id}` });
    } catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); } finally { setBusy(false); }
  };
  const chuaHoanTat = !!m && (choHead || (m.status === 'done' && (m.tuyen ? !m.tuyen.ketThuc : !m.lanSau)));
  const themKhac = suaVp && !thuHet && m!.chuaXuLy.some((v) => !(chuaHoanTat && v.dangCho) && !goiGop?.includes(v.id));

  const dongHead = !m || !the || m.status === 'done' || m.status === 'thu_hoi' ? null
    : the.trangThai === 'tu_choi' ? t('{x} từ chối {ngay}: “{lyDo}”', { x: the.nguoiDuyet ?? 'Head', ngay: ngayNgan(m.quyetLuc), lyDo: the.lyDoTuChoi ?? '' })
    : the.trangThai === 'duyet' ? t('{x} đã duyệt {ngay}', { x: the.nguoiDuyet ?? 'Head', ngay: ngayNgan(m.quyetLuc) })
    : the.trangThai === 'cho' && the.hanDuyet ? t('Trả lời trước {ngay}', { ngay: ngayNgan(the.hanDuyet) }) : null;
  const dongThuHoi = !th || !m ? null
    : th.trangThai === 'cho' ? t('Chờ Head duyệt · gửi {ngay}: “{lyDo}”', { ngay: ngayNgan(th.taoLuc), lyDo: th.lyDo ?? '' })
    : th.trangThai === 'tu_choi' ? t('{x} từ chối {ngay}: “{lyDo}”', { x: th.nguoiDuyet ?? 'Head', ngay: ngayNgan(th.xuLyLuc), lyDo: th.lyDoTuChoi ?? '' })
    : m.status === 'thu_hoi' ? `${th.nguoiDuyet ?? th.nguoiXin ?? 'Head'} · ${ngayNgan(th.xuLyLuc)}: “${th.lyDo ?? ''}”` : null;
  const nutMuc = 'btn btn-sm min-h-[44px] sm:min-h-[30px]';

  const khoiVp = (<>
    <section aria-label={t('Vi phạm')} className="muc-pn">
      <DauMuc chu={t('Vi phạm')} so={vp.length} phai={themKhac && <button type="button" className={nutMuc} onClick={() => setThuHet(true)}>{t('Thêm vi phạm')}</button>} />
      {vp.length === 0 ? <p className="m-0 text-[13px] text-dim">{t('Vi phạm đã bị xoá — lần xử lý vẫn giữ, bậc không lùi.')}</p> : (
        <DsViPham>{vp.map((v) => (
          <DongViPham key={v.id} v={v} ngay={ngayNgan(v.occurredOn)} tienTo={dich(v.categoryLabel)} nguoi={v.reportedByName} nhan={nhanVp(v)}
            nut={suaVp && vp.length > 1 && (v.chiNhac || soThat > 1) ? <button type="button" className={nutMuc} disabled={busy} aria-label={t('Bỏ khỏi lần xử lý: {ten}', { ten: v.ten })} onClick={() => void boVp(v)}>{t('Bỏ')}</button>
              : suaVp ? <span aria-hidden="true" /> : undefined /* K9: giữ cột nút để "Người ghi" thẳng với bảng Vi phạm mới */} />
        ))}</DsViPham>
      )}
    </section>
    {m && suaVp && <GopViPham m={m} dangCho={chuaHoanTat} het={thuHet} tickThem={goiGop} onDoi={taiHet} />}
    {(m || kx) && (
      <section aria-label={t('Xử lý')} className="muc-pn">
        <DauMuc chu={!m ? t('Không xử lý') : choHead || m.status === 'tu_choi' ? t('Đề xuất') : m.status === 'done' ? t('Đã xử lý') : dich(m.statusLabel)} phai={<>
          <span className="vp-phai">{/* N627: bậc, ngày ở đầu panel; trạng thái chờ ở nút của khối việc, từ chối ở dòng "Head duyệt". */
            !m ? kx!.boiName : choHead ? !g && dich(m.statusLabel) : m.status === 'tu_choi' ? !dongHead && dich(m.statusLabel) : m.status === 'thu_hoi' ? null : m.nguoi}</span>
          {rutDuoc && <button type="button" className={nutMuc} onClick={() => { setLoiMay(null); setHoi(true); }}>{t('Rút đề xuất')}</button>}
          {!rutDuoc && m?.coTheThuHoi && <button type="button" className={nutMuc} onClick={() => { setLoiMay(null); setDaBam(false); setHoi(true); }}>{t('Thu hồi…')}</button>}
          {m?.coTheKhoiPhuc && <button type="button" className={nutMuc} disabled={busy} onClick={() => void khoiPhuc()}>{t('Khôi phục')}</button>}
        </>} />
        {(!m || m.thayThe || dongHead || dongThuHoi || m.canManage || m.soTep > 0) && <div className="xl-the xl-xem">
          {m ? <>
            {m.thayThe && <Truong nhan={t('Bậc xử lý')} as="div"><span>{t('Chờ Head duyệt đổi sang {nhan}', { nhan: bacDu(dich(m.thayThe.nhan)) })}</span></Truong>}
            {dongHead && <Truong nhan={t('Head duyệt')} as="div"><span>{dongHead}</span></Truong>}
            {dongThuHoi && <Truong nhan={t('Thu hồi')} as="div"><span role="status">{dongThuHoi}</span></Truong>}
            {(m.canManage || m.soTep > 0) && <Truong nhan={t('Tệp đính kèm')} as="div"><div className="min-w-0"><BangChung ownerType="discipline_measure" ownerId={m.id} canEdit={m.canManage} tieuDe="" /></div></Truong>}
          </> : <Truong nhan={t('Lý do')} as="div"><p className="m-0 whitespace-pre-wrap break-words">{kx!.lyDo}</p></Truong>}
        </div>}
      </section>
    )}
  </>);
  /* Mô tả của chính lần này — khi khối việc không mang chữ của lần: đề xuất chờ Head (người gửi sửa, thẻ Chờ duyệt đổi theo), lần cũ, lần đã thu hồi. */
  const suaMt = !!m && (choHead ? rutDuoc : m.status === 'done' && suaVp);
  const moTa = m && (m.note || suaMt) ? (
    /* N313 ①: câu máy tự ghi hiện một dòng (`moTaMay`); bấm sửa bắt đầu từ dòng đó, không đổi thì không lưu. */
    <OChu nhan={t('Mô tả')} chu={m.moTaMay ? null : m.note} macDinh={m.moTaMay} dich={m.moTaMay ? undefined : { nguon: { bang: 'discipline_measures', id: m.id, cot: 'note' } }} suaDuoc={suaMt} tran={TRAN_CHU_DAI} placeholder={t('Cần làm gì, lưu ý gì')} onTaiLai={taiM}
      onLuu={async (note) => { if (choHead) await api.put(`/yeu-cau/${the!.id}`, { note }); else await api.patch(`/discipline-measures/${m.id}`, { note }); taiHet(); }} />
  ) : null;

  /* N289: "Đã thực hiện" chỉ là một dòng Nhật ký, và chỉ khi ngày / người khác lúc lưu (hoặc lúc Head duyệt). */
  const lucChot = m?.quyetLuc ?? m?.createdAt ?? '';
  const nk: DongNk[] = !m ? [] : [
    { luc: m.createdAt, nguoi: m.taoBoi, tieu: `${the ? t('Gửi Head duyệt') : t('Xử lý')} · ${bacDu(dich(m.nhan))}` },
    ...(the && m.quyetLuc && (the.trangThai === 'duyet' || the.trangThai === 'tu_choi') ? [{ luc: m.quyetLuc, nguoi: the.nguoiDuyet, tieu: the.trangThai === 'duyet' ? t('Head duyệt') : t('Head từ chối'), phu: [the.lyDoTuChoi] }] : []),
    ...(m.performedOn && (m.performedOn !== ngayTheoGioVN(lucChot) || m.nguoi !== m.taoBoi) ? [{ luc: lucChot, nguoi: m.nguoi, tieu: `${t('Đã thực hiện')} · ${ngayNgan(m.performedOn)}` }] : []),
    ...m.nhatKyThuHoi.map((r) => ({ luc: r.luc, nguoi: r.nguoi, tieu: r.viec === 'thu_hoi' ? t('Đã thu hồi') : t('Đã khôi phục'), phu: [r.lyDo] })),
  ];
  const bacVe = m?.bacVeNhan ? bacDu(dich(m.bacVeNhan)) : t('chưa có bậc');

  return (<>
    <KhungPanel hd="xu-ly-vi-pham" rong="rong" tieuDe={tieuDe} hocVien={ten} onDong={onClose} dau={dau}
      chan={chanViec({ onDong: onClose, onTiep, xem: m?.chiXem ? t('Chỉ xem') : m && !m.canManage && m.status !== 'thu_hoi' ? chiXemAi(gv.g) : null })}>
      <div className="pt-4">
        {hangSinh && <HangVuaSinh m={hangSinh} />}
        {g ? <ThanViec gv={{ ...gv, g }} tuyen={m?.tuyen} dang={laBuocXuLy} onDaDoi={onDone} onDoi={m ? taiM : undefined} tenHv={ten} nhatKy={nk}
            anChu={choHead} oHt={choHead ? <span className="nut-ht tinh">{dich(m!.statusLabel)}</span> : undefined} rieng={<>{choHead && moTa}{khoiVp}</>} />
          : <KhuonThan moTa={moTa} rieng={khoiVp} tuyen={<TuyenViec g={con && { ...con.g, loai: 'xu_ly' }} tuyen={m?.tuyen ?? null} dang={laBuocXuLy} />}
            viecCon={con && <MucViecCon g={con.g} onDoi={con.taiLai} coTuyen={!!m?.tuyen} />} nhatKy={nk.length > 0 && <NhatKyViec g={con?.g ?? null} them={nk} />} />}
      </div>
    </KhungPanel>
    {m && (
      <ConfirmDialog open={hoi} onClose={() => setHoi(false)} onConfirm={() => void thuHoi()} danger busy={busy} z="z-[60]"
        title={rutDuoc ? t('Rút đề xuất này?') : t('Thu hồi lần xử lý này?')} confirmLabel={rutDuoc ? t('Rút đề xuất') : giaoBaoLai ? t('Thu hồi và giao việc') : t('Thu hồi')} khoa={giaoBaoLai ? conKhoa : undefined}
        busyLabel={rutDuoc ? t('Đang rút…') : t('Đang thu hồi…')} daSua={!rutDuoc && !!lyDo.trim()}
        body={<>
          <p className="m-0">{!rutDuoc ? t('{nhan} · {length} vi phạm · bậc về {bacVe}', { nhan: bacDu(dich(m.nhan)), length: vp.length, bacVe })
            : m.soTep ? t('Rút đề xuất · mất lần xử lý {nhan} ngày {ngay} và {soTep} tệp bằng chứng · {length} vi phạm về chưa xử lý', { nhan: bacDu(dich(m.nhan)), ngay: ngayNgan(the!.taoLuc), length: vp.length, soTep: m.soTep })
            : t('Rút đề xuất · mất lần xử lý {nhan} ngày {ngay} · {length} vi phạm về chưa xử lý', { nhan: bacDu(dich(m.nhan)), ngay: ngayNgan(the!.taoLuc), length: vp.length })}</p>
          {!rutDuoc && (
            <div className="pt-3">
              <Truong nhan={t('Lý do')} batBuoc loi={daBam && lyDo.trim().length < CHU_TOI_THIEU ? t('Cần ít nhất {n} ký tự', { n: CHU_TOI_THIEU }) : null}>
                <textarea className="field w-full" rows={2} value={lyDo} onChange={(e) => setLyDo(e.target.value)} autoFocus />
              </Truong>
              {m.daBaoPh && (
                <label className="mt-2 flex min-h-[44px] items-center gap-2 text-sm text-slate-200 sm:min-h-0">
                  <input type="checkbox" className="h-[18px] w-[18px] accent-[color:var(--accent)]" checked={baoLai} disabled={busy} onChange={(e) => setBaoLai(e.target.checked)} />
                  {t('Nhờ TVV báo lại PH')}
                </label>
              )}
              {giaoBaoLai && m.viecBaoLai && <p className="m-0 pl-6 text-[13px] text-slate-300">{[dich(m.viecBaoLai.viec), `${dich(m.viecBaoLai.vai)} ${m.viecBaoLai.nguoi.join(', ')}`.trim(), ngayHien(m.viecBaoLai.han)].join(' · ')}</p>}
            </div>
          )}
          {loiMay && <p className="m-0 mt-2 text-xs text-late" role="alert">{loiMay}</p>}
          {!rutDuoc && <div className="mt-3"><DongQuyChe px="px-0" qc={quyCheThuHoi({ ql: true, soNgay: hanDuyetNgay(homNay), daBaoPh: !!m.daBaoPh, baoLai })} /></div>}
        </>} />
    )}
  </>);
}
