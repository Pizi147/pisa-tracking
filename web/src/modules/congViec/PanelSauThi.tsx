import { useState, type ReactNode } from 'react';
import { api, invalidate } from '../../lib/api.ts';
import { fmtBand } from '../../lib/format.ts';
import { KhungPanel, NutTiep, Truong } from '../../ui/KhungPanel.tsx';
import { ChuLuu, LOP_DA_LUU, TruongDoc, dauViec, type TtLuu } from '../../ui/KhuonViec.tsx';
import { LichSuThayDoi, NutLichSuGap } from '../../ui/LichSuThayDoi.tsx';
import { CuoiThan } from './KhungViecChung.tsx';
import { ONgay } from '../../ui/ONgay.tsx';
import { NhanKq, NhanLich } from '../../ui/Nhan.tsx';
import { OTuanDay } from '../../ui/TuanDayGv.tsx';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { useNgayHan } from '../../ui/hanNgan.ts';
import { useLoiForm } from '../../ui/loiForm.tsx';
import { PanelBuocTiep } from '../students/PanelBuocTiep.tsx';
import { KN, LAM_MOI, useThiThat } from '../students/hoSo/useThiThat.ts';
import { chuMon, tenRoute, tuanLich, HUONG_SAU_THI, NHAN_HUONG_SAU_THI, NHAN_SAU_THI, ROUTE_KHAC, chuGradeKyThi, quyCheChotNgayThi, quyCheDungHoc, quyCheKqThiThat, luuRoiTiep, thangKe, ngayTheoGioVN } from '@shared/domain/index.ts';
import { KhoiDung, KhoiHocTiep, PanelLoTrinhMoi } from '../students/PanelLoTrinhMoi.tsx';
import { dich, t } from '@shared/i18n/index.ts';
import { DongDangDoi, LuaChonRadio } from './PanelBaoPhTvv.tsx';
import { gioVnNay } from './gioVn.ts';
import { DongLanTruoc } from '../students/diemLanTruoc.tsx';

/**
 * SAU THI (UI-CV-TVV, mockup `thiet-ke/v5/tvv.html` panelSau; C16, T09, N6) — MỘT panel hai bước cho việc "Cập nhật KQ thi thật" và "Chọn bước tiếp":
 *  ① Kết quả thi thật L R W S (Overall máy tính) LƯU RIÊNG — chưa cần chọn bước tiếp; "Không thi" vẫn có (đường sẵn có).
 *  ② Bước tiếp mở sau khi có điểm; hạn = ngày có KQ + 7 (máy chủ). P7 (N12) + N51: ba hướng — Tạm dừng / Kết thúc học (hộp N11 tại chỗ, ô "Có thể quay lại học" tắt sẵn) ·
 *     Học tiếp (`KhoiHocTiep` tại chỗ: chọn là xong, Target / Lớp tuỳ chọn) · Lộ trình mới (nội dung panel đổi thành `PanelLoTrinhMoi`, ‹ Sau thi).
 * SAU-THI-GON (RA đề xuất 15): bản DUY NHẤT ghi KQ thi thật — Công việc, Lịch thi, hồ sơ HV (`quayLai`), Tổng kết; thay `KetQuaThiThatPanel` (ngày thi, lưu thiếu kỹ năng,
 * Hoàn tác sau lưu, Khôi phục ở Lịch sử, Tuần dạy, KET / PET thang Cambridge không Bước tiếp). Đã chọn bước tiếp từ trước → `PanelBuocTiep` (Đổi · Huỷ hẹn · Quay lại học).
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
  const { cy, bt, c, san, b, kt, coKq, ngayThi, target, napDiem, diem, setDiem, ngayNhap, setNgayNhap, layLai, setLayLai, suaDiem, setSuaDiem, ttDiem, setTtDiem, gioDiem, loiDiem,
    chon, setChon, dung, setDung, hocTiep, setHocTiep, ghiChu, setGhiChu, lfD, lf, tt, setTt, loi, daChot, lichSu, setLichSu, suaKq, setSuaKq, chonLucMo, khoiPhuc, chup,
    moDiem, kq, kqKt, guiDiem, loiD, trong, layTrong, duBon, daChonTruoc, daLuuK, doiChon, moChon, khoaBuoc2, loiB, chot, hoanTac, gopChot, luuCaHai, daMoLoTrinh, hop, viecGiao, moHop } = useThiThat(cycleId, onDaLam);

  const tieuDe = t('Thi thật');
  /* CV-5c (mockup v30 d20): dòng 2 = HV · lớp · ngày thi (hạn ở ô Hạn của khung việc — bỏ chip hạn R4 P3 trùng); Target / thang ở dải căn cứ trong thân; trạng thái nằm ở chân (bỏ chip trùng). */
  const dau = dauViec({ em, lop, ngCanh: c && ngayThi ? (kt ? `${kt.ten} ${ngayHan(ngayThi)}` : t('thi {ngay}', { ngay: ngayHan(ngayThi) })) : null });
  const rong = quayLai ? 'rong' as const : undefined;
  if (lichSu) return <LichSuThayDoi loai="thi-that" id={cycleId} dong2={[em.ten, lop]} quayLai={{ nhan: t('Thi thật'), onClick: () => setLichSu(false) }} onClose={onDong} khoiPhuc={khoiPhuc} />;
  const loiTai = cy.error ?? bt.error;
  if (loiTai) return <KhungPanel hd="sau-thi" tieuDe={tieuDe} dau={dau} quayLai={quayLai} rong={rong} onDong={onDong}><ErrorState message={loiTai.message} hint={loiTai.hint} status={loiTai.status} onRetry={() => { cy.reload(); bt.reload(); }} /></KhungPanel>;
  /* `buoc-tiep` trả null khi chưa có kết quả thi thật — bước 2 khoá. */
  if (!san) return <KhungPanel hd="sau-thi" tieuDe={tieuDe} dau={dau} quayLai={quayLai} rong={rong} onDong={onDong}><div className="pt-3"><Skeleton rows={6} /></div></KhungPanel>;

  /* Đã chọn bước tiếp từ trước (mở lại từ hồ sơ / Lịch thi) → khối trạng thái của `PanelBuocTiep`: Đổi · Huỷ hẹn · Hoàn tác · Quay lại học · Sửa KQ (về form này). */
  if (chonLucMo && !suaKq && !kt && !viecThiThat) {
    return <PanelBuocTiep cycleId={cycleId} hocVien={em} lop={lop} quayLai={quayLai} onTiep={onTiep}
      onSuaKetQua={() => { setSuaKq(true); setSuaDiem(true); }} onClose={onDong} onDone={() => { cy.reload(); bt.reload(); onDaLam(); }} />;
  }

  const nutTiep = onTiep && <NutTiep onClick={onTiep} />;
  const chan = daChot && !doiChon ? {
    trai: <span role="status" className={`font-semibold ${LOP_DA_LUU}`}>✓ {t('Đã lưu {gio} · {chon}', { gio: daChot.gio, chon: daChot.chu })}</span>,
    phu: (b.hen || b.hoanTacDuoc || daChot.ht) ? <button type="button" className="btn min-h-[44px] sm:min-h-0" disabled={tt === 'dang'} onClick={() => void hoanTac()}>{t('Hoàn tác')}</button> : null,
    chinh: nutTiep,
  } : moDiem ? {
    trai: tt === 'loi' ? <ChuLuu tt="loi" loi={loi} /> : ttDiem === 'dang' || tt === 'dang' ? <ChuLuu tt="dang" />
      : ttDiem === 'da' && gioDiem ? <ChuLuu tt="da" luc={gioDiem} /> : null,
    /* Chủ SP 21/11: chưa có KQ → "Không thi" cùng hàng, cùng cỡ nút chính (em không thi mới phát hiện chưa cập nhật — một bấm). */
    phu: !coKq && !kt ? <button type="button" className="btn min-h-[44px] sm:min-h-0" disabled={ttDiem === 'dang' || tt === 'dang'} onClick={() => void guiDiem({ khongThi: true })}>{t('Không thi')}</button> : null,
    chinh: <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" disabled={ttDiem === 'dang' || tt === 'dang'} onClick={() => void luuCaHai()}>{t('Lưu')}</button>,
  } : kt ? {
    trai: gioDiem ? <ChuLuu tt="da" luc={gioDiem} /> : null, chinh: nutTiep,
  } : (daChonTruoc && !doiChon) || !b.coTheChon ? {
    trai: tt === 'loi' ? <ChuLuu tt="loi" loi={loi} /> : <span className="text-slate-300">{b.chon ? t('Đã chọn: {chon}', { chon: NHAN_SAU_THI[b.chon] }) : t('Chờ chọn bước tiếp')}</span>,
    phu: b.chon && b.coTheChon && (b.hen || b.hoanTacDuoc || b.daoDoiLop) ? <button type="button" className="btn min-h-[44px] sm:min-h-0" disabled={tt === 'dang'} onClick={() => void hoanTac()}>{b.hen ? t('Huỷ hẹn') : t('Hoàn tác')}</button> : null,
    chinh: nutTiep,
  } : {
    daSua: !!chon || !!ghiChu.trim(), conThieu: lf.conThieu(loiB),
    /* N126 ⑫: chân gọn — bỏ chữ "Bước tiếp chưa chốt" (dấu nhìn: nút Lưu). */
    trai: tt === 'loi' ? <ChuLuu tt="loi" loi={loi} /> : tt === 'dang' ? <ChuLuu tt="dang" /> : null,
    /* GD-18 (lời 36, dòng 40c ⓪): mở từ danh sách còn việc kế → Lưu · "Lưu · việc tiếp ›" (chính); mở lẻ → Lưu (chính). */
    ...(onTiep ? {
      phu: <button type="button" className="btn min-h-[44px] sm:min-h-0" disabled={tt === 'dang'} onClick={() => void chot()}>{t('Lưu')}</button>,
      chinh: <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" disabled={tt === 'dang'} onClick={() => { if (viecGiao.length && !loiB.length) moHop(false, onTiep); else void luuRoiTiep(chot, onTiep); }}>{t('Lưu · việc tiếp ›')}</button>,
    } : {
      chinh: <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" disabled={tt === 'dang'} onClick={() => void chot()}>{t('Lưu')}</button>,
    }),
  };
  if (chon === 'lo_trinh_moi' && !khoaBuoc2 && !moDiem && moChon) {
    /* PR-06 (B2-03): vừa lưu điểm thì `buoc-tiep` còn bản cũ (chưa có cycleId / Target) đang tải lại — chờ bản đủ, không dựng form thiếu Target, không gọi `cycles/undefined`. */
    if (!bt.data?.cycleId) return <KhungPanel hd="sau-thi" tieuDe={tieuDe} dau={dau} quayLai={quayLai} rong={rong} onDong={onDong}><div className="pt-3"><Skeleton rows={6} /></div></KhungPanel>;
    return (
      <PanelLoTrinhMoi bt={b} hocVien={em} lop={lop} dau={dau} onClose={onDong} quayLai={{ nhan: t('Thi thật'), onClick: () => setChon(null), cung: true }}
        onSaved={daMoLoTrinh} />
    );
  }

  const khongThiLuu = !!c.thi_that_khong_thi && !moDiem;
  /* N97: ô điểm đã lưu bấm là sửa (thay nút "Sửa điểm") — trừ khi đã Học tiếp (KQ đã vào lịch sử). */
  const suaDuocO = !chup && b.chon !== 'hoc_tiep';
  const loiNgayThi = moDiem ? lfD.loiCua(loiD, 'ngay-thi') : null;
  const loiO = moDiem ? KN.map((k) => lfD.loiCua(loiD, `diem-${k}`) && `${k.toUpperCase()}: ${lfD.loiCua(loiD, `diem-${k}`)}`).filter(Boolean) : [];
  const chonHien = moChon ? chon : daLuuK ?? chon;
  /* PR-38c (agent PR-41, K8 / N251): lựa chọn đã lưu — chi tiết vẫn hiện dưới nhóm nút (trước đây Lưu xong 6 ô biến mất). Cùng hàng chỉ đọc của panel Bước tiếp;
     ponytail: sửa từng ô vẫn ở panel Bước tiếp (PR-41 đang sửa `PanelBuocTiep`) — gộp khối sửa tại ô vào đây sau khi PR-41 merge. */
  const ct = !moChon && !moDiem ? b.chiTiet ?? null : null;
  const chiTietDoc: [string, ReactNode][] = !ct ? [] : daLuuK === 'dung'
    ? [[t('Từ ngày'), ct.ngay ? ngayHan(ct.ngay) : null], [t('Lý do'), ct.lyDo], [t('Có thể quay lại học'), b.chon === 'tam_dung' ? t('Có') : t('Không')]]
    : daLuuK === 'hoc_tiep'
      ? [[t('Bắt đầu'), b.hen ? tuanLich(b.hen, homNay ?? '') : null], ['Target', b.target || null], [t('Lớp'), b.henLop ?? b.lopNay?.code ?? null], [t('Kỹ năng học'), dich(chuMon(b.monDangKy ?? null))]]
      : [[t('Lộ trình'), ct.loTrinh], ['Target', ct.target], [t('Môn học'), dich(chuMon(ct.mon ?? null))], [t('Lớp'), ct.lop], [t('Bắt đầu'), ct.tuan ? tuanLich(ct.tuan, homNay ?? '') : null],
        [t('Số lượng MT'), ct.vao?.route === ROUTE_KHAC ? null : ct.soMt ?? null]];
  /* Hàng dưới bảng điểm: kết luận Target, Grade, Tuần dạy, trạng thái lưu điểm, Sửa điểm / Không thi / Huỷ sửa — giữ mọi thao tác cũ. */
  const hangDuoi = [
    !moDiem && kq && (kq.ketLuan === 'reached' ? <NhanKq key="kq" kq="dat">{t('Đạt Target {tg}', { tg: fmtBand(target) })}</NhanKq>
      : kq.ketLuan === 'not_reached' ? <NhanKq key="kq" kq="chua-dat">{t('Chưa đạt Target {tg}', { tg: fmtBand(target) })}</NhanKq> : null),
    /* P13: Grade + CEFR tính từ Overall (không lưu) — "Grade B · B1". */
    kqKt && !kqKt.khongThi && kqKt.tong != null && <span key="gr" className="text-[13px] tabular-nums text-slate-300">{chuGradeKyThi(kqKt)}</span>,
    kqKt && !kqKt.khongThi && kqKt.dat !== null && <NhanKq key="kt" kq={kqKt.dat ? 'dat' : 'chua-dat'}>{kqKt.dat ? t('Đạt Target') : t('Chưa đạt Target')}</NhanKq>,
    /* TL-GV (v20, XM-4): đã lưu đủ 4 kỹ năng → "Tuần dạy" mở hộp tóm tắt 5 kỹ năng. */
    !moDiem && !kt && !c.thi_that_khong_thi && duBon && (
      <OTuanDay key="td" chu kn="ovr" cycleId={cycleId} ten={em.ten} target={c.thi_that_target ?? c.target_score ?? null}
        diem={{ l: c.thi_that_l, r: c.thi_that_r, w: c.thi_that_w, s: c.thi_that_s, ovr: c.outcome_score ?? null }}>{t('Tuần dạy')}</OTuanDay>
    ),
    ttDiem === 'loi' && <span key="loi" className="text-[13px]"><ChuLuu tt="loi" loi={loiDiem} /></span>,
    ttDiem === 'dang' && <span key="dang" className="text-[13px]"><ChuLuu tt="dang" /></span>,
    ...(moDiem ? [
      coKq && !c.thi_that_khong_thi && !kt && <button key="kt0" type="button" className="btn btn-sm btn-ghost ml-auto min-h-[44px] sm:min-h-0" disabled={ttDiem === 'dang'} onClick={() => void guiDiem({ khongThi: true, ghiChu: c.outcome_note ?? '' })}>{t('Không thi')}</button>,
      suaDiem && <button key="huy" type="button" className={`btn btn-sm min-h-[44px] sm:min-h-0 ${coKq && !c.thi_that_khong_thi && !kt ? '' : 'ml-auto'}`} onClick={() => { setSuaDiem(false); setSuaKq(false); napDiem(c); }}>{t('Huỷ sửa')}</button>,
    ] : []),   // N97 / N126 ⑫: bỏ nút "Sửa điểm" — bấm ô điểm là sửa (`suaDuocO`)
  ].filter(Boolean);
  return (
    <KhungPanel hd="sau-thi" tieuDe={tieuDe} dau={dau} quayLai={quayLai} rong={rong} onDong={onDong} chan={chan}
      quyChe={daChot && !doiChon ? null : moDiem && !gopChot ? quyCheKqThiThat() : !khoaBuoc2 && moChon && chon === 'dung' ? quyCheDungHoc(b.han ? ngayHan(b.han) : null) : null}>
      {hop}
      {/* CV-5c (mockup v30 d20): MỘT panel Thi thật — dải căn cứ · bảng điểm một hàng · Bước tiếp · Ghi chú (bỏ hai khung ① ②; KQ và bước tiếp lưu bằng MỘT nút). */}
      <div className="flex flex-col gap-4 pt-4">
        <div className="tt-can-cu">
          {kt && <span><span className="tt-lb">{t('Thang')}</span><b>{kt.ten} {kt.min}–{kt.max}</b></span>}
          {target !== null && <span><span className="tt-lb">Target</span><b>{kt ? target : fmtBand(target)}</b></span>}
          {/* Ngày thi (KQTT cũ): sửa được khi nhập điểm; mặc định ngày thi đã chốt. */}
          {moDiem ? (
            <span className="inline-flex items-center"><span className="tt-lb" aria-hidden>{t('Ngày thi')}</span>
              <span className="w-[190px]"><ONgay kieu="ngay" ariaLabel={t('Ngày thi')} toiDa={homNay} toiThieu={ngayTheoGioVN(c.started_at) ?? undefined} id={lfD.oId('ngay-thi')} invalid={!!loiNgayThi} value={ngayNhap} onChange={setNgayNhap} /></span></span>
          ) : ngayThi ? <span><span className="tt-lb">{t('Ngày thi')}</span><b>{ngayHan(ngayThi)}</b></span> : null}
        </div>
        {loiNgayThi && <p role="alert" className="m-0 -mt-2 text-[13px] text-bad">{t('Ngày thi')}: {loiNgayThi}</p>}
        <div className="flex flex-col gap-2">
          {khongThiLuu ? <p className="m-0 text-sm text-slate-200">{t('Không thi')}{c.outcome_note ? <span className="text-slate-400"> · {c.outcome_note}</span> : null}</p> : (
            <div className="tt-diem" role="table" aria-label={t('Kết quả thi thật')}>
              <div className="tt-diem-h tt-diem-dau" role="row">
                <span role="columnheader"><span className="sr-only">{t('Kỹ năng')}</span></span>
                {KN.map((k) => <span key={k} role="columnheader">{k.toUpperCase()}</span>)}
                <span role="columnheader">Overall</span>
              </div>
              <div className="tt-diem-h" role="row">
                <span role="rowheader">{t('Điểm')}</span>
                {KN.map((k) => (
                  <span key={k} role="cell">
                    <input className="tt-o tabular-nums" inputMode={kt ? 'numeric' : 'decimal'} autoComplete="off" aria-label={t('Điểm {kn}', { kn: k.toUpperCase() })} readOnly={!moDiem}
                      onClick={() => { if (!moDiem && suaDuocO) setSuaDiem(true); }} onKeyDown={(ev) => { if (ev.key === 'Enter' && !moDiem && suaDuocO) setSuaDiem(true); }}
                      {...(moDiem ? lfD.o(loiD, `diem-${k}`) : {})} value={diem[k]} onChange={(e) => { setDiem({ ...diem, [k]: e.target.value }); setLayLai(layLai.filter((x) => x !== k)); if (ttDiem === 'loi' || ttDiem === 'da') setTtDiem(null); }} />
                  </span>
                ))}
                <span role="cell" className="font-semibold tabular-nums" aria-label={t('Overall tự tính')}>
                  {kt ? (kqKt && !kqKt.khongThi && kqKt.tong != null ? kqKt.tong : '–')
                    : kq?.ovr != null ? <span className={kq.ketLuan === 'reached' ? 'text-kq-bang' : kq.ketLuan === 'not_reached' ? 'text-bad' : 'text-slate-100'}>{kq.ketLuan === 'reached' ? '✓ ' : ''}{fmtBand(kq.ovr)}</span> : '–'}
                </span>
              </div>
            </div>
          )}
          {loiO.length > 0 && <p role="alert" className="m-0 text-[13px] text-bad">{loiO.join(' · ')}</p>}
          {!khongThiLuu && !kt && <DongLanTruoc truoc={c.thiTruoc} layLai={layLai} trong={trong} onLay={layTrong} />}
          {hangDuoi.length > 0 && <div className="flex flex-wrap items-center gap-2">{hangDuoi}</div>}
        </div>

        {!kt && (
          <>
            <Truong as="div" nhan={t('Bước tiếp')} batBuoc luat={t('Chọn sau khi đủ điểm 4 kỹ năng. Chưa có điểm thì để trống.')}>
              {/* N126 ⑫ (mockup v30 d20): MỘT hàng ba nút đều nhau, không chip hạn chen (hạn ở khối đầu — sửa hạn theo N119). */}
              <div {...lf.o(loiB, 'chon')} tabIndex={-1} className="outline-none">
                <LuaChonRadio doan deu ten={`bt-${cycleId}`} nhan={t('Bước tiếp')} value={chonHien} disabled={khoaBuoc2}
                  muc={HUONG_SAU_THI.map((k) => [k, k === 'dung' ? t('Kết thúc') : NHAN_HUONG_SAU_THI[k]] as const)} onChange={(k) => { setChon(k); if (tt === 'loi') setTt(null); }} />
              </div>
              {/* Học tiếp không được (lộ trình đã đóng…): `KhoiHocTiep` ngay dưới đã nói lý do + bước kế — không lặp câu. */}
              {lf.loiCua(loiB, 'chon') && !(chon === 'hoc_tiep' && b.hocTiepDuoc === false && !khoaBuoc2 && !moDiem) && <p role="alert" className="m-0 mt-1.5 text-[13px] text-bad">{lf.loiCua(loiB, 'chon')}</p>}
              {/* N191: đang đổi → nói đổi từ đâu + lui một bấm; bị khoá → lý do + bước kế tại nhóm nút. */}
              {doiChon && b.chon && (
                <div className="mt-1.5"><DongDangDoi tu={NHAN_SAU_THI[b.chon]} onGiu={() => { setChon(null); lf.datLai(); if (tt === 'loi') setTt(null); }} /></div>
              )}
              {/* N295 ⑮ (Đợt 3): khoá vì không quyền → "Chờ {tên} chọn" (máy chủ `nguoiChon`: TVV của HV, không TVV → Head). N224: Lưu trữ không khoá. */}
              {!b.coTheChon && <p className="m-0 mt-1.5 text-[13px] text-slate-400">{b.nguoiChon ? t('Chờ {ten} chọn', { ten: b.nguoiChon }) : t('Chờ TVV chọn')}</p>}
            </Truong>
            {chon === 'dung' && !khoaBuoc2 && moChon && <KhoiDung v={dung} onChange={setDung} loTrinh={tenRoute(c)} disabled={tt === 'dang'} />}
            {chon === 'hoc_tiep' && !khoaBuoc2 && !moDiem && moChon && <KhoiHocTiep bt={b} v={hocTiep} onChange={setHocTiep} loTrinh={c.route ?? null} bamLuu={lf.daBam} disabled={tt === 'dang'} nen="var(--surface-2)" />}
            <TruongDoc dong={chiTietDoc} />
            <Truong nhan={t('Ghi chú')}>
              <textarea className="field w-full" rows={3} autoComplete="off" disabled={khoaBuoc2} value={ghiChu} placeholder={t('Ví dụ: PH muốn học tiếp lên 7.0')}
                onChange={(e) => setGhiChu(e.target.value)} />
            </Truong>
          </>
        )}

        {/* GD-4c: "Lịch sử" mở panel Lịch sử thay nội dung. LPB-3 (PTA rà #2318): cùng dáng dòng gập "Lịch sử" (mockup L6a), nằm sau Việc con khi có khung việc. */}
        <CuoiThan><div className="[&>.nut-ls]:flex [&>.nut-ls>button]:min-h-[44px]"><NutLichSuGap so={null} mo={false} nhan={em.ten} onClick={() => setLichSu(true)} /></div></CuoiThan>
      </div>
    </KhungPanel>
  );
}

/**
 * CHỐT NGÀY THI (UI-CV-TVV, mockup `tvv.html` panelChot; N6 — không hạn): em đã tới tháng dự kiến mà chưa có ngày thi. Chốt = Ngày thi (ngày đã qua chọn
 * được — em đã thi) hoặc Dời tháng dự kiến. Cùng đường lưu với Học viên & Lớp › Lịch thi (`PUT /hoc-vien-lop/lich-thi/:cycleId`, máy chủ kiểm quyền + ghi nhật ký).
 * DUONG-LUI-2 (B1-09): lưu xong ô vẫn sửa được — đổi ô thì chân về "Chốt ngày" (lưu lại = sửa, có lịch sử ở Lịch thi), không phải sang trang khác.
 */
export function PanelChotNgayThi({ cycleId, em, lop, duKien, thangDuKien = null, onDong, onDaLam, onTiep }: {
  cycleId: number; em: { id: number; ten: string }; lop: string | null; duKien: string | null; thangDuKien?: string | null;
  onDong: () => void; onDaLam: () => void; onTiep: (() => void) | null;
}) {
  const [kieu, setKieu] = useState<'ngay' | 'thang'>('ngay');
  const [ngayThi, setNgayThi] = useState('');
  const [thang, setThang] = useState('');
  const [tt, setTt] = useState<TtLuu | null>(null);
  const [loi, setLoi] = useState<string | null>(null);
  const [daLuu, setDaLuu] = useState<{ gio: string; kieu: 'ngay' | 'thang'; gia: string } | null>(null);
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
    setTt('dang'); setLoi(null);
    try {
      await api.put(`/hoc-vien-lop/lich-thi/${cycleId}`, kieu === 'ngay' ? { ketLuan: 'chot-ngay', ngay: ngayThi } : { ketLuan: 'chuyen-thang', thang });
      LAM_MOI.forEach((k) => invalidate(k));
      setTt(null); setDaLuu({ gio: gioVnNay(), kieu, gia }); onDaLam();
      return true;
    } catch (e: any) { setTt('loi'); setLoi(e?.message ?? null); return false; }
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
            phu: <button type="button" className="btn min-h-[44px] sm:min-h-0" disabled={tt === 'dang'} onClick={() => void luu()}>{t('Chốt ngày')}</button>,
            chinh: <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" disabled={tt === 'dang'} onClick={() => void luuRoiTiep(luu, onTiep)}>{t('Chốt ngày · việc tiếp ›')}</button>,
          } : {
            chinh: <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" disabled={tt === 'dang'} onClick={() => void luu()}>{tt === 'loi' ? t('Thử lại') : t('Chốt ngày')}</button>,
          }) }}>
      <div className="flex flex-col gap-4 pt-4">
        <Truong nhan={t('Chốt')} as="div">
          <LuaChonRadio ten={`chot-${cycleId}`} nhan={t('Chốt')} value={kieu} disabled={tt === 'dang'} onChange={(k) => { setKieu(k); if (k === 'thang' && !thang) setThang(thangMacDinh); }}
            muc={[['ngay', t('Ngày thi')], ['thang', t('Dời tháng dự kiến')]]} />
        </Truong>
        {kieu === 'ngay'
          ? <Truong nhan={t('Ngày thi')} loi={lfC.loiCua(loiC, 'ngay')}><div className="max-w-[220px]"><ONgay kieu="ngay" id={lfC.oId('ngay')} invalid={!!lfC.loiCua(loiC, 'ngay')} value={ngayThi} onChange={setNgayThi} disabled={tt === 'dang'} /></div></Truong>
          : <Truong nhan={t('Tháng thi')} loi={lfC.loiCua(loiC, 'thang')}><div className="max-w-[220px]"><ONgay kieu="thang" id={lfC.oId('thang')} invalid={!!lfC.loiCua(loiC, 'thang')} value={thang} onChange={setThang} disabled={tt === 'dang'} /></div></Truong>}
      </div>
    </KhungPanel>
  );
}
