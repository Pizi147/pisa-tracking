import { useEffect, useState, type ReactNode } from 'react';
import { api, invalidate } from '../../lib/api.ts';
import { HaiBan } from '../../ui/HaiBan.tsx';
import { useLuuLich, type LichNay } from '../students/luuLich.ts';
import { useApi } from '../../lib/useApi.ts';
import { fmtBand } from '../../lib/format.ts';
import { ChonLop } from '../../ui/ChonLop.tsx';
import { KhungPanel, NutTiep, Truong } from '../../ui/KhungPanel.tsx';
import { ChuLuu, LOP_DA_LUU, TruongDoc, dauViec, type TtLuu } from '../../ui/KhuonViec.tsx';
import { LichSuThayDoi, NutLichSuGap } from '../../ui/LichSuThayDoi.tsx';
import { CuoiThan } from './KhungViecChung.tsx';
import { ONgay } from '../../ui/ONgay.tsx';
import { NhanLich } from '../../ui/Nhan.tsx';
import { OTuanDay } from '../../ui/TuanDayGv.tsx';
import { ErrorState, LoiTaiNho, Skeleton } from '../../ui/ui.tsx';
import { useHopGiaoViec } from '../../ui/HopGiaoViec.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { useNgayHan } from '../../ui/hanNgan.ts';
import { useLoiForm } from '../../ui/loiForm.tsx';
import { PanelBuocTiep } from '../students/PanelBuocTiep.tsx';
import { Chon, ChonMon, ChonTuan, O, OGiaoViec, TEN_KN, monDuoiTarget } from '../students/hoSo/oThiThat.tsx';
import { CAU_LUU_NUA, KN, LAM_MOI, useThiThat } from '../students/hoSo/useThiThat.ts';
import { NHAN_HUONG_SAU_THI, NHAN_SAU_THI, ROUTE_KHAC, ROUTE_LO_TRINH_MOI, ROUTE_NAME, TEN_LO_TRINH_TOI_DA, chuGradeKyThi, chuMon, goiYSauThi, lopChonLoTrinhMoi, luuRoiTiep, ngayTheoGioVN, quyCheChotNgayThi, quyCheDungHoc,
  quyCheKqThiThat, targetGoiYSauThi, thangKe, tuanLich, type HuongSauThi, type ViecSeGiao } from '@shared/domain/index.ts';
import { NutVeLoTrinhCu } from '../students/NutVeLoTrinhCu.tsx';
import { OThiTiep, chiChonSauThi, useLoTrinhMoi } from '../students/PanelLoTrinhMoi.tsx';
import { dich, t } from '@shared/i18n/index.ts';
import { DongDangDoi, LuaChonRadio } from './PanelBaoPhTvv.tsx';
import { gioVnNay } from './gioVn.ts';
import { DongLanTruoc } from '../students/diemLanTruoc.tsx';

const TEN_HUONG: Record<HuongSauThi, string> = { lo_trinh_moi: t('Lộ trình mới'), hoc_tiep: t('Học tiếp'), dung: t('Kết thúc') };
const HUONG: HuongSauThi[] = ['lo_trinh_moi', 'hoc_tiep', 'dung'];

/**
 * THI THẬT (Đợt 40c-2, N495 ①, N496 ⑬; khung v75 màn 1 `A.VE.thi`) — MỘT khung cho việc "Cập nhật KQ thi thật" và "Chọn bước tiếp", hai phần liền nhau, lưu một lần:
 *  · Kết quả thi thật: Ngày thi, L R W S, Overall tự tính, Không thi. Thiếu kỹ năng vẫn lưu được khi chưa chọn bước tiếp.
 *  · Bước tiếp (người chọn được): Lộ trình mới · Học tiếp · Kết thúc, form ngay trong khung; bấm lại nút đang chọn là bỏ chọn. Người khác chỉ thấy "Chờ {tên} chọn".
 * Kiểm hết ô TRƯỚC khi gửi điểm; "Giao việc" tắt sẵn, tích thì qua hộp chờ rồi mới lưu.
 * SAU-THI-GON (RA đề xuất 15): bản DUY NHẤT ghi KQ thi thật — Công việc, Lịch thi, hồ sơ HV (`quayLai`), Tổng kết (lưu thiếu kỹ năng, Hoàn tác sau lưu, Khôi phục ở Lịch sử,
 * Tuần dạy, KET / PET thang Cambridge không Bước tiếp). Đã chọn bước tiếp từ trước → `PanelBuocTiep` (Đổi · Huỷ hẹn · Quay lại học).
 */
export function PanelSauThi({ cycleId, em, lop, quayLai, onDong, onDaLam, onTiep, viecThiThat = false }: {
  /** N251 (PTA rà #3065): mở từ VIỆC Thi thật (khoá `thi_that:`) — luôn panel Thi thật (KQ + Bước tiếp đã chọn), không chuyển sang panel Bước tiếp. */
  viecThiThat?: boolean;
  cycleId: number; em: { id: number; ten: string }; lop: string | null;
  /** Mở trong ngăn hồ sơ (thay nội dung, dòng "← …") — không panel chồng. */
  quayLai?: { nhan: string; onClick: () => void };
  onDong: () => void; onDaLam: () => void; onTiep: (() => void) | null;
}) {
  const { homNay } = useNgayNghiepVu();
  const ngayHan = useNgayHan();
  const x = useThiThat(cycleId, onDaLam);
  const { cy, bt, c, san, b, kt, coKq, ngayThi, target, napDiem, diem, setDiem, ngayNhap, setNgayNhap, layLai, setLayLai, suaDiem, setSuaDiem, ttDiem, setTtDiem, gioDiem, loiDiem,
    chon, dung, setDung, hocTiep, setHocTiep, ghiChu, setGhiChu, lfD, lf, tt, setTt, loi, daChot, lichSu, setLichSu, suaKq, setSuaKq, chonLucMo, khoiPhuc, chup,
    moDiem, kq, kqKt, loiD, trong, layTrong, duBon, daChonTruoc, daLuuK, doiChon, loiB, chot, hoanTac, luuCaHai } = x;
  const lt = useLoTrinhMoi({ bt: b, hocVien: em, mo: chon === 'lo_trinh_moi' && !!bt.data?.cycleId, napLop: true, onSaved: x.daMoLoTrinh });
  const hop = useHopGiaoViec();
  const [boThiGo, setBoThi] = useState<boolean | null>(null);   // null = theo KQ đã lưu
  const [tgTay, setTgTay] = useState(false);
  const boThi = boThiGo ?? !!c?.thi_that_khong_thi;
  /* Chưa sửa Target của Lộ trình mới thì ô đi theo điểm đang gõ: đạt thì +1.0 (N50), không thì Target cũ. */
  const dat = !boThi && kq?.ketLuan === 'reached', tgGoi = dat ? fmtBand(targetGoiYSauThi(target, true)) ?? '' : b.target ?? '';
  useEffect(() => { if (!tgTay && chon === 'lo_trinh_moi') lt.setTg(tgGoi); }, [tgTay, chon, tgGoi]);   // eslint-disable-line react-hooks/exhaustive-deps

  const tieuDe = t('Thi thật');
  const hn = homNay ?? '';
  const dau = dauViec({ em, lop, ngCanh: !c ? null : [kt ? `${kt.ten} ${kt.min}–${kt.max}` : null, target !== null ? `Target ${kt ? target : fmtBand(target)}` : null].filter(Boolean).join(' · ') || null });
  const rong = quayLai ? 'rong' as const : undefined;
  if (lichSu) return <LichSuThayDoi loai="thi-that" id={cycleId} dong2={[em.ten, lop]} quayLai={{ nhan: t('Thi thật'), onClick: () => setLichSu(false) }} onClose={onDong} khoiPhuc={khoiPhuc} />;
  const loiTai = cy.error ?? bt.error;
  if (loiTai) return <KhungPanel hd="sau-thi" tieuDe={tieuDe} dau={dau} quayLai={quayLai} rong={rong} onDong={onDong}><ErrorState message={loiTai.message} hint={loiTai.hint} status={loiTai.status} onRetry={() => { cy.reload(); bt.reload(); }} /></KhungPanel>;
  if (!san) return <KhungPanel hd="sau-thi" tieuDe={tieuDe} dau={dau} quayLai={quayLai} rong={rong} onDong={onDong}><div className="pt-3"><Skeleton rows={6} /></div></KhungPanel>;

  /* Đã chọn bước tiếp từ trước (mở lại từ hồ sơ / Lịch thi) → khối trạng thái của `PanelBuocTiep`: Đổi · Huỷ hẹn · Hoàn tác · Quay lại học · Sửa KQ (về form này). */
  if (chonLucMo && !suaKq && !kt && !viecThiThat) {
    return <PanelBuocTiep cycleId={cycleId} hocVien={em} lop={lop} quayLai={quayLai} onTiep={onTiep}
      onSuaKetQua={() => { setSuaKq(true); setSuaDiem(true); }} onClose={onDong} onDone={() => { cy.reload(); bt.reload(); onDaLam(); }} />;
  }

  const nutVeCu = b.veCu || b.daoVeCu ? <NutVeLoTrinhCu b={b} ten={em.ten} className="btn min-h-[44px] sm:min-h-0" onXong={() => { cy.reload(); bt.reload(); onDaLam(); }} /> : null;
  const dangLuu = ttDiem === 'dang' || tt === 'dang' || lt.tt === 'dang';
  /* ---- Lưu một lần: kiểm hết ô, hỏi giao việc, rồi mới gửi */
  const oDiem = !moDiem || boThi ? [] : [...loiD, ...(chon ? KN.filter((k) => !diem[k].trim()).map((k) => ({ khoa: `diem-${k}`, nhan: k.toUpperCase(), lyDo: t('Nhập điểm') })) : [])];
  const oBuoc = !b.coTheChon || kt || (moDiem && !chon) ? [] : chon === 'lo_trinh_moi' ? lt.loiO : loiB;
  const viec = chon === 'lo_trinh_moi' ? lt.viecGiao : x.viecGiao;
  const choViec = chon === 'lo_trinh_moi' ? !lt.r || lt.choXem : x.choViec;   // chưa biết sẽ giao việc gì thì chưa cho lưu
  const tenChon = chon === 'lo_trinh_moi' ? NHAN_SAU_THI.lo_trinh_moi : x.chuChot;
  const luu = async (tiep?: () => void) => {
    if (moDiem) lfD.bam();
    if (chon || !moDiem) lf.bam();
    if (chon === 'lo_trinh_moi') lt.bam();
    if (oDiem.length || oBuoc.length || (chon === 'lo_trinh_moi' && lt.lyDoTat) || (chon && choViec)) return;
    const diemGui = !moDiem ? null : boThi ? { khongThi: true, ghiChu: c.outcome_note ?? '' } : x.thanDiem();
    const gopChot = !chon ? null : chon === 'lo_trinh_moi' ? (giao?: boolean) => lt.luu(false, giao, true) : (giao?: boolean) => chot(false, giao, true);
    const gui = async (giao?: boolean) => { const xong = await luuCaHai(diemGui, gopChot, giao, tiep ? undefined : onDong); if (xong) setBoThi(null); return xong; };
    if (chon && viec.length) {
      hop.mo({ tieuDe: t('{chon} và giao {n} việc', { chon: tenChon, n: viec.length }), viec, tin: chon === 'lo_trinh_moi' ? lt.tin : x.tinGiao, chi: t('Chỉ lưu'), chinh: t('Lưu và giao việc'), luu: async (giao) => { if (await gui(giao)) tiep?.(); } });
    } else await (tiep ? luuRoiTiep(() => gui(), tiep) : gui());
  };
  const doiHuong = (k: HuongSauThi) => { x.setChon(k === chon || k === daLuuK ? null : k); x.setTaoViec(false); lf.datLai(); if (tt === 'loi') setTt(null); };

  const nutTiep = onTiep && <NutTiep onClick={onTiep} />;
  const nut = 'btn min-h-[44px] sm:min-h-0', chuLuuNut = chon && viec.length ? t('Lưu, giao {n} việc', { n: viec.length }) : t('Lưu');
  const nutLuu = (chinh: boolean) => <button type="button" data-nut-luu className={`${nut}${chinh ? ' btn-primary' : ''}`} disabled={dangLuu || (!!chon && choViec)} onClick={() => void luu()}>{chuLuuNut}</button>;
  const goDiem = moDiem && (boThi !== !!c.thi_that_khong_thi || KN.some((k) => (diem[k].trim() ? Number(diem[k]) : null) !== (c[`thi_that_${k}`] ?? null) && !layLai.includes(k)));
  const chan = daChot && !doiChon && !suaDiem ? {
    trai: tt === 'loi' ? <ChuLuu tt="loi" loi={loi} /> : <span role="status" className={`font-semibold ${LOP_DA_LUU}`}>✓ {t('Đã lưu {gio} · {chon}', { gio: daChot.gio, chon: daChot.chu })}</span>,
    phu: (b.hen || b.hoanTacDuoc || daChot.ht) ? <button type="button" className={nut} disabled={tt === 'dang'} onClick={() => void hoanTac()}>{t('Hoàn tác')}</button> : null,
    chinh: nutTiep,
  } : !moDiem && kt ? {
    trai: gioDiem ? <ChuLuu tt="da" luc={gioDiem} /> : null, chinh: nutTiep,
  } : !moDiem && ((daChonTruoc && !doiChon) || !b.coTheChon) ? {
    trai: tt === 'loi' ? <ChuLuu tt="loi" loi={loi} /> : b.chon ? undefined : <span className="text-slate-300">{t('Chờ chọn bước tiếp')}</span>,
    phu: b.veCu ? nutVeCu : b.chon && b.coTheChon && (b.hen || b.hoanTacDuoc || b.daoDoiLop) ? <button type="button" className={nut} disabled={tt === 'dang'} onClick={() => void hoanTac()}>{b.hen ? t('Huỷ hẹn') : t('Hoàn tác')}</button> : null,
    chinh: nutTiep,
  } : {
    daSua: !!chon || !!ghiChu.trim() || goDiem, chiChon: !ghiChu.trim() && !goDiem && chiChonSauThi(chon, hocTiep, dung), conThieu: [...(lfD.conThieu(oDiem) ?? []), ...((chon === 'lo_trinh_moi' ? lt.lf : lf).conThieu(oBuoc) ?? [])],
    trai: tt === 'loi' ? (loi?.startsWith(CAU_LUU_NUA) ? <span role="alert" className="text-[13px] text-late">{loi}</span> : <ChuLuu tt="loi" loi={loi} />) : ttDiem === 'loi' ? <ChuLuu tt="loi" loi={loiDiem} /> : dangLuu ? <ChuLuu tt="dang" />
      : ttDiem === 'da' && gioDiem ? <ChuLuu tt="da" luc={gioDiem} /> : null,
    /* GD-18 (lời 36): mở từ danh sách còn việc kế → Lưu · "Lưu · việc tiếp ›" (chính); mở lẻ → Lưu (chính). */
    ...(onTiep && (chon || !b.coTheChon) ? {
      phu: nutLuu(false),
      chinh: <button type="button" className={`${nut} btn-primary`} disabled={dangLuu || (!!chon && choViec)} onClick={() => void luu(onTiep)}>{t('Lưu · việc tiếp ›')}</button>,
    } : { chinh: nutLuu(true) }),
  };

  /* N97: ô điểm đã lưu bấm là sửa (thay nút "Sửa điểm") — trừ khi đã Học tiếp (KQ đã vào lịch sử). */
  const suaDuocO = !chup && b.chon !== 'hoc_tiep';
  const moSua = () => { if (!moDiem && suaDuocO) setSuaDiem(true); };
  const du = boThi || (KN.every((k) => diem[k].trim()) && !!kq), goiY = du ? goiYSauThi({ khongThi: boThi, ketLuan: kq?.ketLuan ?? null }) : null;
  /* PR-38c (K8 / N251): lựa chọn đã lưu — chi tiết vẫn hiện dưới nhóm nút. ponytail: sửa từng ô vẫn ở panel Bước tiếp. */
  const ct = !chon && !moDiem ? b.chiTiet ?? null : null;
  const tgKhac = (x: string | number | null | undefined) => (x && Number(x) !== target ? x : null);   // N627: Target đầu panel đã ghi
  const chiTietDoc: [string, ReactNode][] = !ct ? [] : daLuuK === 'dung'
    ? [[t('Từ ngày'), ct.ngay ? ngayHan(ct.ngay) : null], [t('Lý do'), ct.lyDo], [t('Có thể quay lại học'), b.chon === 'tam_dung' ? t('Có') : t('Không')]]
    : daLuuK === 'hoc_tiep'
      ? [[t('Bắt đầu'), b.hen ? tuanLich(b.hen, hn) : null], ['Target', tgKhac(b.target)], [t('Lớp'), b.henLop ?? b.lopNay?.code ?? null], [t('Môn học'), dich(chuMon(b.monDangKy ?? null))]]
      : [[t('Lộ trình'), ct.loTrinh], ['Target', tgKhac(ct.target)], [t('Môn học'), dich(chuMon(ct.mon ?? null))], [t('Lớp'), ct.lop], [t('Bắt đầu'), ct.tuan ? tuanLich(ct.tuan, hn) : null],
        [t('Số MT'), ct.vao?.route === ROUTE_KHAC ? null : ct.soMt ?? null]];
  const giuLop = t('Giữ {lop}', { lop: b.lopNay?.code ?? lop ?? '' }), tuanNay = t('{tuan}, tuần này', { tuan: tuanLich(hn, hn) });
  const oGhiChu = <O nhan={t('Ghi chú')}><input className="field" autoComplete="off" disabled={dangLuu} value={ghiChu} onChange={(e) => setGhiChu(e.target.value)} /></O>;

  const formLoTrinh = () => (
    <>
      {lt.xem.error && <LoiTaiNho chu={dich(lt.xem.error.message)} onRetry={lt.xem.reload} className="" />}
      <O nhom nhan={t('Lộ trình')}><Chon ds={ROUTE_LO_TRINH_MOI.map((r) => [r, r === ROUTE_KHAC ? ROUTE_NAME.KHAC : r])} v={lt.r} ten={t('Lộ trình')} tat={dangLuu}
        onChon={(r) => { lt.setRoute(r); lt.setLopKhac(false); lt.setLopMoiId(null); const kem = r === 'RF' && !boThi ? monDuoiTarget(Object.fromEntries(KN.map((k) => [k, diem[k].trim() ? Number(diem[k]) : null])) as Record<(typeof KN)[number], number | null>, target) : null; if (kem && lt.mon === undefined) lt.setMon(kem); }} /></O>
      {lt.khac && <O nhan={t('Tên lộ trình')} loi={lt.lf.loiCua(lt.loiO, 'ten')}><input className="field" maxLength={TEN_LO_TRINH_TOI_DA} autoComplete="off" {...lt.lf.o(lt.loiO, 'ten')} value={lt.ten} disabled={dangLuu} placeholder={t('Ví dụ: Speaking 1-1')} onChange={(e) => lt.setTen(e.target.value)} /></O>}
      <div className="tt-3">
        <O nhan={lt.khac ? 'Target' : t('Target mới')} loi={lt.boTarget ? null : lt.loiTg} phu={lt.khac ? <button type="button" className="hs-nut-chu" onClick={() => lt.setBoTarget(!lt.boTarget)}>{lt.boTarget ? t('Sửa') : t('Bỏ Target')}</button> : null}>
          <input className="field" inputMode="decimal" autoComplete="off" aria-label={t('Target mới')} aria-invalid={(!lt.boTarget && !!lt.loiTg) || undefined} value={lt.boTarget ? '' : lt.tg} disabled={dangLuu || lt.boTarget} onChange={(e) => { setTgTay(true); lt.setTg(e.target.value.replace(',', '.')); }} /></O>
        <O nhom nhan={t('Lớp')} loi={lt.loiLop}>
          <ChonLop id={lt.lf.oId('lop')} ariaLabel={t('Lớp')} macDinhTrong={giuLop} value={lt.lopMoiId} tat={dangLuu} onChange={(id) => { lt.setLopKhac(!!id); lt.setLopMoiId(id); }}
            khongKhop={giuLop} ds={lt.r ? lopChonLoTrinhMoi(lt.r, lt.dsLop.data?.lop ?? []) : []} />{lt.dsLop.error && !lt.dsLop.data && <LoiTaiNho chu={t('Không tải được lớp.')} onRetry={lt.dsLop.reload} className="" />}</O>
        <O nhan={t('Tuần bắt đầu')}><ChonTuan v={lt.batDau} hn={hn} nay={tuanNay} onDoi={lt.setBatDau} tat={dangLuu} /></O>
      </div>
      <div className="tt-3 tt-mon">
        <O nhom nhan={t('Môn học')} loi={lt.loiMon}><ChonMon ngan v={lt.mon !== undefined ? lt.mon : lt.xem.data?.monDangKy ?? null} ten={t('Môn học')} onDoi={lt.setMon} tat={dangLuu} /></O>
        {!lt.khac && <O nhan={t('Số MT')} loi={lt.loiSoMt}><input className="field" inputMode="numeric" autoComplete="off" aria-invalid={!!lt.loiSoMt || undefined} placeholder={lt.r === 'RF' ? '2' : '3'} value={lt.soMt} disabled={dangLuu} onChange={(e) => lt.setSoMt(e.target.value)} /></O>}
        <O nhan={t('Thi tiếp')}><OThiTiep ngan value={lt.thi} onChange={lt.setThi} disabled={dangLuu} /></O>
      </div>
      {!b.luuTru && <OGiaoViec co={lt.taoViec} onCo={lt.setTaoViec} viec={lt.xem.data?.viec ?? null} lopKhac={lt.lopKhac} tat={dangLuu} />}
    </>
  );
  const giaoLe = (lopKhac = false) => !b.luuTru && <OGiaoViec co={x.taoViec} onCo={x.setTaoViec} viec={lopKhac ? x.viecGiao : x.viecXem.data?.viec ?? null} loi={x.viecXem.error?.message} taiLai={x.viecXem.reload} lopKhac={lopKhac} tat={dangLuu} />;
  const oNgayThi = lfD.loiCua(oDiem, 'ngay-thi');
  return (
    <KhungPanel hd="sau-thi" tieuDe={tieuDe} dau={dau} quayLai={quayLai} rong={rong} onDong={onDong} chan={chan}
      quyChe={daChot && !doiChon ? null : chon === 'dung' ? quyCheDungHoc(b.han ? ngayHan(b.han) : null) : moDiem && !chon ? quyCheKqThiThat() : null}>
      {hop.hop}
      <div className="tt-thi">
        <section aria-label={t('Kết quả thi thật')}>
          <header><h3>{t('Kết quả thi thật')}</h3>
            {!(kt && !moDiem) && <label className="hs-tk-tich"><input type="checkbox" checked={boThi} disabled={dangLuu || !suaDuocO} onChange={(e) => { setBoThi(e.target.checked); if (coKq) setSuaDiem(true); }} />{t('Không thi')}</label>}
          </header>
          {boThi ? c.outcome_note && <p className="hs-tk-phu">{c.outcome_note}</p> : (
            <div className="tt-bon">
              <O nhom nhan={t('Ngày thi')} loi={oNgayThi}>{moDiem
                ? <ONgay kieu="ngay" nutTrong khongPhu ariaLabel={t('Ngày thi')} toiDa={homNay} toiThieu={ngayTheoGioVN(c.started_at) ?? undefined} id={lfD.oId('ngay-thi')} invalid={!!oNgayThi} value={ngayNhap} onChange={setNgayNhap} disabled={dangLuu} />
                : <input className="field" readOnly aria-label={t('Ngày thi')} value={ngayThi ? ngayHan(ngayThi) : ''} onClick={moSua} />}</O>
              {KN.map((k) => (
                <O key={k} nhan={TEN_KN[k]} loi={lfD.loiCua(oDiem, `diem-${k}`)}>
                  <input className="field so" inputMode={kt ? 'numeric' : 'decimal'} autoComplete="off" maxLength={4} aria-label={t('Điểm {kn}', { kn: TEN_KN[k] })} readOnly={!moDiem} disabled={dangLuu} onClick={moSua}
                    {...(moDiem ? lfD.o(oDiem, `diem-${k}`) : {})} value={diem[k]} onChange={(e) => { setDiem({ ...diem, [k]: e.target.value.replace(',', '.') }); setLayLai(layLai.filter((y) => y !== k)); if (ttDiem === 'loi' || ttDiem === 'da') setTtDiem(null); }}
                    onKeyDown={(e) => { if (e.key !== 'Enter') return; if (!moDiem) { moSua(); return; } e.preventDefault(); const ds = [...(e.currentTarget.closest('.tt-bon')?.querySelectorAll<HTMLElement>('.so') ?? [])]; (ds[ds.indexOf(e.currentTarget) + 1] ?? e.currentTarget.closest('.tt-thi')?.querySelector<HTMLElement>('.tt-huong button'))?.focus(); }} />
                </O>
              ))}
              <O nhom nhan="Overall"><output aria-label={t('Overall tự tính')} className={(kt ? kqKt && !kqKt.khongThi && kqKt.dat : kq?.ketLuan === 'reached' ? true : kq?.ketLuan === 'not_reached' ? false : null) === true ? 'dat' : (kt ? kqKt && !kqKt.khongThi && kqKt.dat === false : kq?.ketLuan === 'not_reached') ? 'duoi' : ''}>
                <b>{kt ? (kqKt && !kqKt.khongThi && kqKt.tong != null ? kqKt.tong : '–') : kq?.ovr != null ? fmtBand(kq.ovr) : '–'}</b>
                <small>{kt ? (kqKt && !kqKt.khongThi && kqKt.tong != null ? chuGradeKyThi(kqKt) : '') : kq?.ketLuan === 'reached' ? t('Đạt Target') : kq?.ketLuan === 'not_reached' ? t('Chưa đạt') : ''}</small></output></O>
            </div>
          )}
          {!boThi && !kt && <DongLanTruoc truoc={c.thiTruoc} layLai={layLai} trong={trong} onLay={layTrong} />}
          {((!moDiem && !kt && !boThi && duBon) || (suaDiem && coKq)) && <div className="tt-duoi">
            {/* TL-GV (v20, XM-4): đã lưu đủ 4 kỹ năng → "Tuần dạy" mở hộp tóm tắt 5 kỹ năng. */}
            {!moDiem ? <OTuanDay chu kn="ovr" cycleId={cycleId} ten={em.ten} target={c.thi_that_target ?? c.target_score ?? null} diem={{ l: c.thi_that_l, r: c.thi_that_r, w: c.thi_that_w, s: c.thi_that_s, ovr: c.outcome_score ?? null }}>{t('Tuần dạy')}</OTuanDay>
              : <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={() => { setSuaDiem(false); setSuaKq(false); setBoThi(null); setTtDiem(null); lfD.datLai(); napDiem(c); }}>{t('Huỷ sửa')}</button>}
          </div>}
        </section>

        {!kt && (
          <section aria-label={t('Bước tiếp')}>
            <header><h3>{t('Bước tiếp')}</h3>{b.coTheChon && !daLuuK && goiY && <span>{t('Gợi ý: {huong}', { huong: TEN_HUONG[goiY] })}</span>}</header>
            {!b.coTheChon ? (daLuuK ? <p><b>{NHAN_SAU_THI[b.chon!] ?? NHAN_HUONG_SAU_THI[daLuuK]}</b></p>
              : /* N295 ⑮ (Đợt 3): khoá vì không quyền → "Chờ {tên} chọn" (máy chủ `nguoiChon`: TVV của HV, không TVV → Head). */
                <p>{b.nguoiChon ? t('Chờ {ten} chọn', { ten: b.nguoiChon }) : t('Chờ TVV chọn')}</p>) : (
              <div className="tt-huong" {...lf.o(oBuoc, 'chon')} tabIndex={-1} role="group" aria-label={t('Bước tiếp')}>
                {HUONG.map((k) => <button key={k} type="button" aria-pressed={(chon ?? daLuuK) === k} disabled={dangLuu} onClick={() => doiHuong(k)}>{TEN_HUONG[k]}</button>)}
              </div>
            )}
            {lf.loiCua(oBuoc, 'chon') && <p role="alert" className="hs-tk-loi">{lf.loiCua(oBuoc, 'chon')}</p>}
            {/* N191: đang đổi → nói đổi từ đâu + lui một bấm. */}
            {doiChon && b.chon && <DongDangDoi tu={NHAN_SAU_THI[b.chon]} onGiu={() => { x.setChon(null); lf.datLai(); if (tt === 'loi') setTt(null); }} />}
            {b.coTheChon && chon === 'lo_trinh_moi' && formLoTrinh()}
            {b.coTheChon && chon === 'hoc_tiep' && (b.hocTiepDuoc === false ? !lf.loiCua(oBuoc, 'chon') && <p className="hs-tk-loi">{loiB[0]?.lyDo}</p>
              : <><OHocTiep b={b} v={hocTiep} onChange={setHocTiep} loiCua={(k) => lf.loiCua(loiB, k)} oLoi={(k) => lf.o(loiB, k)} idLop={lf.oId('lop-hoc-tiep')} giuLop={giuLop} tuanNay={tuanNay} hn={hn} tat={dangLuu} />
                {oGhiChu}{giaoLe(hocTiep.lopKhac)}</>)}
            {b.coTheChon && chon === 'dung' && <>
              <div className="tt-3 tt-het">
                <O nhom nhan={t('Từ ngày')}><ONgay kieu="ngay" nutTrong khongPhu ariaLabel={t('Từ ngày')} value={dung.ngay || homNay || null} onChange={(ngay) => setDung({ ...dung, ngay })} toiDa={homNay ?? undefined} disabled={dangLuu} /></O>
                <O nhan={t('Lý do')}><input className="field" maxLength={2000} autoComplete="off" value={dung.lyDo} disabled={dangLuu} onChange={(e) => setDung({ ...dung, lyDo: e.target.value })} /></O>
              </div>
              <label className="hs-tk-tich"><input type="checkbox" checked={dung.quayLai} disabled={dangLuu} onChange={(e) => setDung({ ...dung, quayLai: e.target.checked })} />{t('Có thể quay lại học')}</label>
              {oGhiChu}{giaoLe()}
            </>}
            <TruongDoc dong={chiTietDoc} />
            {!b.chon && !chon && b.daoVeCu && <div>{nutVeCu}</div>}
          </section>
        )}
        {/* GD-4c: "Lịch sử" mở panel Lịch sử thay nội dung. LPB-3 (PTA rà #2318): cùng dáng dòng gập "Lịch sử", nằm sau Việc con khi có khung việc. */}
        <CuoiThan><div className="[&>.nut-ls]:flex [&>.nut-ls>button]:min-h-[44px]"><NutLichSuGap so={null} mo={false} nhan={em.ten} onClick={() => setLichSu(true)} /></div></CuoiThan>
      </div>
    </KhungPanel>
  );
}

type Hook = ReturnType<typeof useThiThat>;
/** Học tiếp lộ trình này: cùng bộ ô với Lộ trình mới, trừ ô Lộ trình; để nguyên là giữ. */
function OHocTiep({ b, v, onChange, loiCua, oLoi, idLop, giuLop, tuanNay, hn, tat }: { b: Hook['b']; v: Hook['hocTiep']; onChange: (v: Hook['hocTiep']) => void; loiCua: (k: string) => string | null; oLoi: (k: string) => object;
  idLop: string; giuLop: string; tuanNay: string; hn: string; tat: boolean }) {
  const dsLop = useApi<{ lop: { id: number; code: string; tinNgay?: string | null }[]; viec?: ViecSeGiao[] }>(`/students/${b.studentId}/hoc-lai/lop-dich?hocTiep=1`, [b.studentId]);
  const soMtCu = b.soMt != null ? String(b.soMt) : '';
  return (
    <>
      <div className="tt-3">
        <O nhan="Target" loi={loiCua('target-hoc-tiep')}><input className="field" inputMode="decimal" autoComplete="off" {...oLoi('target-hoc-tiep')} value={v.tg ?? b.target ?? ''} disabled={tat} onChange={(e) => { const s = e.target.value.replace(',', '.'); onChange({ ...v, tg: s === b.target ? null : s }); }} /></O>
        <O nhom nhan={t('Lớp')} loi={loiCua('lop-hoc-tiep')}>
          <ChonLop id={idLop} ariaLabel={t('Lớp')} macDinhTrong={giuLop} value={v.lopMoiId} tat={tat} onChange={(id) => onChange({ ...v, lopKhac: !!id, lopMoiId: id, viec: dsLop.data?.viec ?? [], lopTin: dsLop.data?.lop })}
            khongKhop={giuLop} ds={lopChonLoTrinhMoi((b.route ?? 'LT1') as any, (dsLop.data?.lop ?? []) as any).filter((l) => l.id !== b.lopNay?.id)} />{dsLop.error && !dsLop.data && <LoiTaiNho chu={t('Không tải được lớp.')} onRetry={dsLop.reload} className="" />}</O>
        <O nhan={t('Tuần bắt đầu')}><ChonTuan v={v.batDau} hn={hn} nay={tuanNay} onDoi={(batDau) => onChange({ ...v, batDau })} tat={tat} /></O>
      </div>
      <div className="tt-3 tt-mon">
        <O nhom nhan={t('Môn học')} loi={loiCua('mon-hoc-tiep')}><ChonMon ngan v={v.mon !== undefined ? v.mon : b.monDangKy ?? null} ten={t('Môn học')} onDoi={(mon) => onChange({ ...v, mon })} tat={tat} /></O>
        {b.route !== ROUTE_KHAC && <O nhan={t('Số MT')} loi={loiCua('so-mt-hoc-tiep')}><input className="field" inputMode="numeric" autoComplete="off" {...oLoi('so-mt-hoc-tiep')} placeholder={b.route === 'RF' ? '2' : '3'} value={v.soMt ?? soMtCu} disabled={tat} onChange={(e) => onChange({ ...v, soMt: e.target.value === soMtCu ? undefined : e.target.value })} /></O>}
        <O nhan={t('Thi tiếp')}><OThiTiep ngan value={v.thi} onChange={(thi) => onChange({ ...v, thi })} disabled={tat} /></O>
      </div>
    </>
  );
}

const CHUA_CO_LICH: LichNay = { lichThi: { trangThai: 'chua-co', ngay: null, thang: null, tuan: null }, coNgay: false, noiThi: null };

/**
 * CHỐT NGÀY THI (UI-CV-TVV, mockup `tvv.html` panelChot; N6 — không hạn): em đã tới tháng dự kiến mà chưa có ngày thi. Chốt = Ngày thi (ngày đã qua chọn
 * được — em đã thi) hoặc Dời tháng dự kiến. Cùng đường lưu với Học viên & Lớp › Lịch thi (`PUT /hoc-vien-lop/lich-thi/:cycleId`, máy chủ kiểm quyền + ghi nhật ký).
 * Đợt 71a: người khác vừa đặt lịch thì hiện bản của họ để chọn (`useLuuLich`). DUONG-LUI-2 (B1-09): lưu xong ô vẫn sửa được — đổi ô thì chân về "Chốt ngày" (lưu lại = sửa, có lịch sử ở Lịch thi), không phải sang trang khác.
 */
export function PanelChotNgayThi({ cycleId, em, lop, duKien, thangDuKien = null, lichNay, onDong, onDaLam, onTiep }: {
  cycleId: number; em: { id: number; ten: string }; lop: string | null; duKien: string | null; thangDuKien?: string | null;
  /** Lịch đang lưu lúc đọc danh sách việc; không có (việc đã xong mở lại) = coi như chưa có, máy chủ sẽ báo bản đang lưu. */ lichNay?: LichNay;
  onDong: () => void; onDaLam: () => void; onTiep: (() => void) | null;
}) {
  const [kieu, setKieu] = useState<'ngay' | 'thang'>('ngay');
  const [ngayThi, setNgayThi] = useState('');
  const [thang, setThang] = useState('');
  const [daLuu, setDaLuu] = useState<{ gio: string; kieu: 'ngay' | 'thang'; gia: string } | null>(null);
  const { luu: gui, dang, loi, trung } = useLuuLich(cycleId, lichNay ?? CHUA_CO_LICH, () => LAM_MOI.forEach((k) => invalidate(k)), ({ lichThi: l }, ai, luc) => {
    const k = l.ngay ? 'ngay' : 'thang', gia = l.ngay ?? l.thang ?? '';
    if (ai === 'kia') { setKieu(k); setNgayThi(l.ngay ?? ''); setThang(l.ngay ? '' : gia); }
    setDaLuu(ai === 'hoan-tac' || !gia ? null : { gio: luc || gioVnNay(), kieu: k, gia });
    if (ai !== 'hoan-tac' && gia) onDaLam();
  });
  const tt: TtLuu | null = dang ? 'dang' : loi ? 'loi' : null;
  const lfC = useLoiForm();
  /* S4-GD (đề xuất 13): "Dời tháng dự kiến" điền sẵn THÁNG KẾ của tháng dự kiến (`thangDuKien` = yyyy-mm thô từ máy chủ). */
  const thangMacDinh = thangDuKien ? thangKe(thangDuKien) : '';
  const gia = kieu === 'ngay' ? ngayThi : thang;
  /* Đang hiện "Đã lưu" khi ô còn y như lần lưu; sửa ô → về trạng thái lưu. */
  const xong = daLuu && daLuu.kieu === kieu && daLuu.gia === gia ? daLuu.gio : null;
  const loiC = gia ? [] : [{ khoa: kieu, nhan: kieu === 'ngay' ? t('Ngày thi') : t('Tháng thi'), lyDo: kieu === 'ngay' ? t('Chọn ngày thi') : t('Chọn tháng thi') }];
  const luu = async (): Promise<boolean> => {
    lfC.bam();
    if (loiC.length) return false;
    return gui(kieu === 'ngay' ? { ketLuan: 'chot-ngay', ngay: ngayThi } : { ketLuan: 'chuyen-thang', thang });
  };
  const nutTiep = onTiep && <NutTiep onClick={onTiep} />;
  return (
    <KhungPanel hd="chot-ngay-thi" tieuDe={t('Chốt ngày thi')} onDong={onDong} quyChe={xong ? null : quyCheChotNgayThi(kieu === 'thang')}
      dau={dauViec({ em, lop, ngCanh: duKien ? <span className="inline-flex items-center gap-1.5"><NhanLich loai="du-kien">{duKien}</NhanLich></span> : null })}
      chan={xong ? { trai: <span role="status" className={`font-semibold ${LOP_DA_LUU}`}>✓ {t('Đã lưu {gio} · Việc xong', { gio: xong })}</span>,
        chinh: nutTiep }
        : { daSua: kieu === 'ngay' ? !!ngayThi : !!thang && thang !== thangMacDinh, conThieu: lfC.conThieu(loiC), trai: tt || gia ? <ChuLuu tt={tt ?? 'nhap'} loi={loi} /> : null,
          /* GD-18 (lời 36): còn việc kế → Chốt ngày · "Chốt ngày · việc tiếp ›" (chính). */
          ...(onTiep && tt !== 'loi' ? {
            phu: <button type="button" data-nut-luu className="btn min-h-[44px] sm:min-h-0" disabled={tt === 'dang' || !!trung} onClick={() => void luu()}>{t('Chốt ngày')}</button>,
            chinh: <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" disabled={tt === 'dang' || !!trung} onClick={() => void luuRoiTiep(luu, onTiep)}>{t('Chốt ngày · việc tiếp ›')}</button>,
          } : {
            chinh: <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" disabled={tt === 'dang' || !!trung} onClick={() => void luu()}>{tt === 'loi' ? t('Thử lại') : t('Chốt ngày')}</button>,
          }) }}>
      <div className="flex flex-col gap-4 pt-4">
        <Truong nhan={t('Chốt')} as="div">
          <LuaChonRadio ten={`chot-${cycleId}`} nhan={t('Chốt')} value={kieu} disabled={tt === 'dang'} onChange={(k) => { setKieu(k); if (k === 'thang' && !thang) setThang(thangMacDinh); }}
            muc={[['ngay', t('Ngày thi')], ['thang', t('Dời tháng dự kiến')]]} />
        </Truong>
        {kieu === 'ngay'
          ? <Truong nhan={t('Ngày thi')} loi={lfC.loiCua(loiC, 'ngay')}><div className="max-w-[220px]"><ONgay kieu="ngay" id={lfC.oId('ngay')} invalid={!!lfC.loiCua(loiC, 'ngay')} value={ngayThi} onChange={setNgayThi} disabled={tt === 'dang'} /></div></Truong>
          : <Truong nhan={t('Tháng thi')} loi={lfC.loiCua(loiC, 'thang')}><div className="max-w-[220px]"><ONgay kieu="thang" id={lfC.oId('thang')} invalid={!!lfC.loiCua(loiC, 'thang')} value={thang} onChange={setThang} disabled={tt === 'dang'} /></div></Truong>}
        {trung && <HaiBan {...trung} onGiu={() => void luu()} />}
      </div>
    </KhungPanel>
  );
}
