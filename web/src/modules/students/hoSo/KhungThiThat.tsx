/**
 * Khung thi thật của Hồ sơ HV (N373 phần 6, mockup v57 `mauThi` · `khoiTk` · `khoiBuoc`): MỘT khung, ba bước nối nhau —
 * ① Nhập điểm → ② Tổng kết → ③ Bước tiếp. Logic lưu, Hoàn tác, quyền dùng chung với panel Công việc (`useThiThat`, `useLoTrinhMoi`).
 */
import { MuiChev } from '../../../ui/HangNhom.tsx';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ROUTE_KHAC, ROUTE_LO_TRINH_MOI, TEN_LO_TRINH_TOI_DA, kemGio, lopChonLoTrinhMoi, ngayTheoGioVN, tuanChonDuoc, tuanLich, type EntrySkill, type HuongSauThi, type ViecSeGiao } from '@shared/domain/index.ts';
import { khoangTuan } from '@shared/domain/tongKetLoTrinh.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { api, invalidate } from '../../../lib/api.ts';
import { fmtBand } from '../../../lib/format.ts';
import { useApi } from '../../../lib/useApi.ts';
import { Bang } from '../../../ui/Bang.tsx';
import { ChonLop } from '../../../ui/ChonLop.tsx';
import { HanBam } from '../../../ui/HanBam.tsx';
import { kemGiao } from '../../../ui/HopGiaoViec.tsx';
import { KhungPanel } from '../../../ui/KhungPanel.tsx';
import { ChuLuu } from '../../../ui/KhuonViec.tsx';
import { LichSuThayDoi } from '../../../ui/LichSuThayDoi.tsx';
import { ONgay } from '../../../ui/ONgay.tsx';
import { useToast } from '../../../ui/Toast.tsx';
import { OTuanDay } from '../../../ui/TuanDayGv.tsx';
import { useNgayHan } from '../../../ui/hanNgan.ts';
import { useNgayNghiepVu } from '../../../ui/ngayNghiepVu.ts';
import { ErrorState, LoiTaiNho, Skeleton } from '../../../ui/ui.tsx';
import type { SkillBoardRow } from '../../cases/SkillBoard.tsx';
import type { DongCacLoTrinh } from '../CacLoTrinh.tsx';
import { dong as caseDaDong } from '../CotCaseHv.tsx';
import { HopGiaHan } from '../HopGiaHan.tsx';
import { OVERALL, type ChonKn } from './duLieuKn.ts';
import { HOC_TIEP_TRONG, OThiTiep, useLoTrinhMoi, type GiaTriDung, type GiaTriHocTiep } from '../PanelLoTrinhMoi.tsx';
import { DongLanTruoc, type KyNangThi } from '../diemLanTruoc.tsx';
import type { Moc } from './DuongToiTarget.tsx';
import { GhiVaoLtCu } from './loTrinhCu.tsx';
import { ODiem, diemLoTrinh, type DiemLt, type LoTrinhHs, type LopQua, type LuotHs } from './oDiem.tsx';
import { KN, LAM_MOI, useThiThat } from './useThiThat.ts';

export type MoKhung = 'nhap' | 'tong-ket' | 'buoc-tiep';
type NhapLt = ReturnType<typeof useLoTrinhMoi>['nhap'];
/* ponytail: lựa chọn làm dở giữ trong bộ nhớ trang, tải lại trang là mất; cần giữ lâu hơn thì chuyển sang sessionStorage. */
const NHAP = new Map<number, { chon: HuongSauThi; dung: GiaTriDung; hocTiep: GiaTriHocTiep; lt: NhapLt }>();
const TEN_KN: Record<KyNangThi, string> = { l: 'Listening', r: 'Reading', w: 'Writing', s: 'Speaking' };
const MON: [EntrySkill, string][] = [['listening', 'Listening'], ['reading', 'Reading'], ['writing1', 'Writing 1'], ['writing2', 'Writing 2'], ['speaking', 'Speaking']];
const MON_CUA: Record<KyNangThi, EntrySkill[]> = { l: ['listening'], r: ['reading'], w: ['writing1', 'writing2'], s: ['speaking'] };
const tenLoTrinh = (r: string | null | undefined) => (r === 'LT1' || r === 'LT2' ? `Fast Track ${r}` : r === ROUTE_KHAC ? t('Khác') : r ?? '');
const dau = (d: number) => `${d > 0 ? '+' : ''}${fmtBand(d)}`;

export function KhungThiThat({ cy, mo, hv, d, attempts, rows, lopQua, loTrinhs, ketThuc, tenLt, lop, gvcn, yThuc, nhapDuoc: nhapTrang, sau, onSau, onClose, onDoi, onXong }: {
  cy: LoTrinhHs; mo: MoKhung; hv: { id: number; ten: string }; d: DongCacLoTrinh | undefined;
  attempts: LuotHs[]; rows: SkillBoardRow[]; lopQua: LopQua[]; loTrinhs: LoTrinhHs[]; ketThuc: string | null;
  tenLt: string; lop: string | null; gvcn: string | null; yThuc: string | null; nhapDuoc: boolean;
  /** Lộ trình học sau lộ trình này: bấm tên là sang lộ trình đó. */ sau: string | null; onSau: () => void;
  onClose: () => void; onDoi: () => void; /** Đã chọn bước tiếp: đóng khung, trang đứng yên ở lộ trình vừa thi. */ onXong: () => void;
}) {
  const { homNay } = useNgayNghiepVu(), hn = homNay ?? '';
  const ngayHan = useNgayHan(), toast = useToast();
  const x = useThiThat(cy.id, onDoi);
  const { b, c, lfD, lf } = x;
  const dong = !!d && !d.dangHoc;
  const tk = useApi<{ lop: string | null; gvcn: string | null; ketQua?: { coTheNhap?: boolean }; ghiNhan: { tuan: string; ds: { ngay: string; noiDung: string; nguoi: string | null }[] }[] }>(dong ? `/lo-trinh/${cy.id}/tong-ket` : null, [cy.id, dong]);
  const nhapDuoc = nhapTrang || !!tk.data?.ketQua?.coTheNhap;
  const [nhap, setNhap] = useState<boolean | null>(null);   // đang ở form điểm
  const [boThi, setBoThi] = useState(false);
  const [doi, setDoi] = useState(false);                    // đang đổi bước tiếp đã lưu
  const [giaHan, setGiaHan] = useState(false);
  const [dangHuy, setDangHuy] = useState(false);
  const thanRef = useRef<HTMLDivElement>(null), buocRef = useRef<HTMLElement>(null);

  /* Hoàn tác chạy được cả khi khung đã đóng: chỉ gọi máy chủ rồi làm mới trang. */
  const daLuuBuoc = (chu: string, ht?: () => Promise<unknown>) => {
    NHAP.delete(cy.id);
    toast.hoanTac(`${hv.ten} · ${chu}`, () => {
      (ht ? ht() : api.del(`/cycles/${cy.id}/buoc-tiep`)).then(() => { LAM_MOI.forEach((k) => invalidate(k)); onDoi(); }, (e: any) => toast.push('error', e?.message ?? t('Không lưu được')));
    }, { key: `buoc-tiep:${cy.id}` });
    onXong();
  };
  const lt = useLoTrinhMoi({ bt: b, hocVien: hv, mo: x.chon === 'lo_trinh_moi' && !!x.bt.data,
    onSaved: (s, n) => { LAM_MOI.forEach((k) => invalidate(k)); onDoi(); daLuuBuoc(kemGiao(tenNut, n), s.hoanTac); } });
  const daChotRef = useRef(false);
  useEffect(() => { if (x.daChot && !daChotRef.current) { daChotRef.current = true; daLuuBuoc(kemGiao(tenNut, x.daChot.soViec ?? 0), x.daChot.ht); } }, [x.daChot]);

  const khongThi = !!c?.thi_that_khong_thi;
  const daNhap = !!c && (khongThi || KN.some((k) => c[`thi_that_${k}`] != null));
  const moNhap = () => { x.setSuaDiem(true); x.napDiem(c); setBoThi(khongThi); setNhap(true); };
  if (nhap === null && x.san) { const m = nhapDuoc && ((mo === 'nhap' && !khongThi && !x.duBon) || (mo === 'buoc-tiep' && !daNhap)); setNhap(m); if (m && daNhap) x.setSuaDiem(true); }
  const dangNhap = !!nhap;

  /* Lựa chọn làm dở: mở lại khung thì còn nguyên. */
  const daKhoiPhuc = useRef(false);
  useEffect(() => {
    if (daKhoiPhuc.current || !x.bt.data) return;
    daKhoiPhuc.current = true;
    const n = NHAP.get(cy.id);
    if (!n || !b.coTheChon) return;
    x.setChon(n.chon); x.setDung(n.dung); x.setHocTiep(n.hocTiep); lt.datNhap(n.lt); setDoi(!!b.chon);
  }, [x.bt.data]);
  useEffect(() => { if (x.chon) NHAP.set(cy.id, { chon: x.chon, dung: x.dung, hocTiep: x.hocTiep, lt: lt.nhap }); });

  /* Vào form: con trỏ ở ô điểm trống đầu tiên. */
  useEffect(() => { if (dangNhap) (thanRef.current?.querySelector<HTMLInputElement>('.hs-tk-diem input:placeholder-shown') ?? thanRef.current?.querySelector<HTMLInputElement>('.hs-tk-diem input'))?.focus(); }, [dangNhap]);
  useEffect(() => { if (mo === 'buoc-tiep' && x.san && !dangNhap) buocRef.current?.scrollIntoView({ block: 'start' }); }, [x.san, dangNhap]);

  const p = diemLoTrinh({ cy, attempts, rows, lopQua, loTrinhs, homNay: hn, ketThuc });
  const daLuuK: HuongSauThi | null = !b.chon ? null : b.chon === 'hoc_tiep' || b.chon === 'lo_trinh_moi' ? b.chon : 'dung';
  const ct = b.chiTiet ?? null, vao = (ct?.vao ?? null) as any;
  const sua = doi && x.chon === daLuuK && !!ct?.suaDuoc;   // cùng lựa chọn, chỉ đổi ô
  const caseMo = [...new Map(rows.flatMap((r) => r.cases.map((k) => [k.id, k] as const))).values()];
  const xong = caseMo.filter((k) => caseDaDong(k as any)).length, dangCase = caseMo.length - xong;

  /* Bấm một hướng: điền sẵn lựa chọn cũ khi đổi cùng hướng, còn lại điền gợi ý. */
  const chonHuong = (k: HuongSauThi, dangDoi = doi) => {
    lf.datLai(); x.setTt(null); x.setChon(k);
    const cu = dangDoi && k === daLuuK && vao;
    if (k === 'lo_trinh_moi' && x.chon !== k) lt.datNhap(cu
      ? { route: vao.route ?? null, ten: vao.routeTen ?? '', boTarget: !!vao.boTarget, tg: String(vao.mucTieu ?? ct?.target ?? b.target ?? ''), mon: vao.monDangKy ?? undefined, batDau: vao.batDau ?? 'ngay', thi: vao.thiTiep ?? '',
        soMt: vao.soMt != null ? String(vao.soMt) : '', lopKhac: !!vao.lopMoiId, lopMoiId: vao.lopMoiId ?? null, ...(vao.taoViec != null ? { taoViec: !!vao.taoViec } : {}) }
      : { tg: String((dangDoi && k === daLuuK ? ct?.target : null) ?? b.targetGoiY ?? b.target ?? '') });
    if (k === 'hoc_tiep' && x.chon !== k) x.setHocTiep(cu ? { ...HOC_TIEP_TRONG, thi: vao.thiTiep ?? '', batDau: b.hen ?? 'ngay', ...(b.hen ? { tg: vao.mucTieu != null ? String(vao.mucTieu) : null, lopKhac: !!vao.lopMoiId, lopMoiId: vao.lopMoiId ?? null, mon: vao.monDangKy ?? undefined, soMt: vao.soMt != null ? String(vao.soMt) : undefined } : {}) } : HOC_TIEP_TRONG);
    if (k === 'dung' && x.chon !== k) x.setDung(cu ? { ngay: ct?.ngay ?? '', lyDo: ct?.lyDo ?? '', quayLai: b.chon === 'tam_dung' } : { ngay: '', lyDo: '', quayLai: false });
    if (cu) x.setGhiChu(vao.ghiChu ?? '');
    requestAnimationFrame(() => buocRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
  };
  const chonRoute = (r: string) => {
    lt.setRoute(r as any); lt.setLopMoiId(null);
    /* RF: chọn sẵn kỹ năng dưới Target, trừ khi cả bốn đều dưới. */
    const kem = r === 'RF' && x.target != null && c ? KN.filter((k) => c[`thi_that_${k}`] != null && c[`thi_that_${k}`] < x.target!) : [];
    if (lt.mon === undefined && kem.length && kem.length < 4) lt.setMon(kem.flatMap((k) => MON_CUA[k]));
  };
  const moDoi = () => { setDoi(true); if (daLuuK) chonHuong(daLuuK, true); };
  const thoi = () => { NHAP.delete(cy.id); x.setChon(null); x.setTt(null); lf.datLai(); setDoi(false); };
  const huyHen = async () => {
    setDangHuy(true);
    try {
      await api.del(`/cycles/${cy.id}/buoc-tiep`);
      LAM_MOI.forEach((k) => invalidate(k)); x.bt.reload(); onDoi();
      if (vao) toast.hoanTac(t('Đã huỷ hẹn'), () => { api.post(`/cycles/${cy.id}/buoc-tiep`, vao).then(() => { LAM_MOI.forEach((k) => invalidate(k)); onDoi(); }, (e: any) => toast.push('error', e?.message ?? t('Không lưu được'))); }, { key: `buoc-tiep:${cy.id}` });
    } catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); } finally { setDangHuy(false); }
  };

  const tenNut = x.chon === 'lo_trinh_moi' ? (lt.khac ? lt.ten.trim() || t('Lộ trình khác') : tenLoTrinh(lt.r)) : x.chon === 'hoc_tiep' ? t('Học tiếp {lt}', { lt: tenLt }) : x.dung.quayLai ? t('Tạm dừng') : t('Kết thúc học');
  const nutBuoc = x.chon !== 'lo_trinh_moi' ? tenNut : lt.hen ? t('Hẹn {lt}, {tuan}', { lt: tenNut, tuan: tuanLich(lt.hen, hn) }) : t('Mở {lt}', { lt: tenNut });
  const luuBuoc = () => { if (x.chon === 'lo_trinh_moi') void lt.luu(sua); else void x.chot(sua); };
  const luuNhap = async () => { if (await (boThi ? x.guiDiem({ khongThi: true, ghiChu: c.outcome_note ?? '' }) : x.luuDiem())) setNhap(false); };
  const huyNhap = () => { x.setSuaDiem(false); x.setTtDiem(null); lfD.datLai(); x.napDiem(c); setBoThi(khongThi); setNhap(false); };
  const dangLuu = x.ttDiem === 'dang' || x.tt === 'dang' || lt.tt === 'dang';
  const daSua = dangNhap && !!c && (boThi !== khongThi || KN.some((k) => x.diem[k].trim() !== (c[`thi_that_${k}`] != null ? fmtBand(c[`thi_that_${k}`]) ?? '' : '') && !x.layLai.includes(k)));

  if (x.lichSu) return <LichSuThayDoi loai="thi-that" id={cy.id} dong2={[hv.ten, lop]} quayLai={{ nhan: t('Thi thật'), onClick: () => x.setLichSu(false) }} onClose={onClose} khoiPhuc={x.khoiPhuc} />;

  /* Chưa biết sẽ giao việc gì thì chưa cho lưu. */
  const choViec = x.chon === 'hoc_tiep' && x.hocTiep.lopKhac && !!x.hocTiep.lopMoiId && x.hocTiep.batDau === 'ngay' && !x.hocTiep.viec;
  const nutChinh = !x.san ? null
    : dangNhap ? <button type="button" className="btn btn-primary" disabled={dangLuu} onClick={() => void luuNhap()}>{boThi ? t('Lưu') : t('Lưu điểm')}</button>
    : x.chon && b.coTheChon ? <button type="button" className="btn btn-primary" disabled={dangLuu || (x.chon === 'lo_trinh_moi' ? lt.tat || lt.choXem : choViec)} title={x.chon === 'lo_trinh_moi' && lt.tat ? lt.lyDoTat ?? undefined : undefined} onClick={luuBuoc}>{nutBuoc}</button> : null;
  const tt = dangNhap ? { tt: x.ttDiem, loi: x.loiDiem } : x.chon === 'lo_trinh_moi' ? { tt: lt.tt, loi: lt.loi } : { tt: x.tt, loi: x.loi };

  return (
    <>
      <KhungPanel rong="viec" tieuDe={dangNhap ? t('Nhập điểm thi thật') : t('Tổng kết')} phu={<b className="hs-tk-ten">{hv.ten}</b>}
        dau={{ dong2: [tenLt, khoangTuan(cy.startedAt, dong ? cy.endedAt ?? null : null, hn)] }} daSua={daSua} nhapGiu={!!x.chon} onDong={onClose}
        chan={{ huyPhai: true,
          trai: x.san && (coLichSu(c) || b.chon) ? <button type="button" className="hs-nut-chu" onClick={() => x.setLichSu(true)}>{t('Lịch sử')}</button> : undefined,
          phu: tt.tt === 'loi' || (dangNhap && daNhap) ? <>{tt.tt === 'loi' && <ChuLuu tt="loi" loi={tt.loi} />}{dangNhap && daNhap && <button type="button" className="btn btn-ghost" onClick={huyNhap}>{t('Huỷ sửa')}</button>}</> : undefined, chinh: nutChinh }}>
        <div className="hs-tk" ref={thanRef}>
          {!x.san ? (x.cy.error || x.bt.error
            ? <ErrorState message={(x.cy.error ?? x.bt.error)!.message} onRetry={() => { x.cy.reload(); x.bt.reload(); }} /> : <Skeleton rows={6} />)
          : dangNhap ? (
            <>
              <GhiVaoLtCu />
              <section>
                <div className="hs-tk-thi">
                  {!boThi && <O nhan={t('Ngày thi')} loi={lfD.loiCua(x.loiD, 'ngay-thi')}>
                    <ONgay kieu="ngay" ariaLabel={t('Ngày thi')} toiDa={homNay ?? undefined} toiThieu={c.started_at ? ngayTheoGioVN(c.started_at) ?? undefined : undefined} id={lfD.oId('ngay-thi')} invalid={!!lfD.loiCua(x.loiD, 'ngay-thi')} value={x.ngayNhap || null} onChange={x.setNgayNhap} />
                  </O>}
                  <label className="hs-tk-tich"><input type="checkbox" checked={boThi} disabled={dangLuu} onChange={(e) => setBoThi(e.target.checked)} />{t('Không thi')}</label>
                </div>
                {!boThi && (
                  <div className="hs-tk-diem">
                    {KN.map((k) => (
                      <label key={k} className="hs-tk-o"><span>{TEN_KN[k]}</span>
                        <input {...lfD.o(x.loiD, `diem-${k}`)} type="text" inputMode="decimal" autoComplete="off" maxLength={4} placeholder=" " value={x.diem[k]} disabled={dangLuu}
                          onKeyDown={(e) => { if (e.key === 'Enter') void luuNhap(); }}
                          onChange={(e) => { x.setDiem({ ...x.diem, [k]: e.target.value.replace(',', '.') }); x.setLayLai(x.layLai.filter((y) => y !== k)); if (x.ttDiem === 'loi' || x.ttDiem === 'da') x.setTtDiem(null); }} />
                        <em>{x.layLai.includes(k) ? t('lần trước') : lfD.loiCua(x.loiD, `diem-${k}`) ? <span className="hs-tk-loi" role="alert">{lfD.loiCua(x.loiD, `diem-${k}`)}</span> : ''}</em>
                      </label>
                    ))}
                    <div className="hs-tk-ovr"><span>Overall</span><output>{x.kq?.ovr != null ? fmtBand(x.kq.ovr) : '–'}</output><em>{x.target != null ? `Target ${fmtBand(x.target)}` : ''}</em></div>
                  </div>
                )}
                {!boThi && x.trong.length > 0 && <DongLanTruoc truoc={c.thiTruoc} layLai={x.layLai} trong={x.trong} onLay={x.layTrong} />}
              </section>
              {p.moc.some((m) => m.khoa !== 'thi') && <section><BangTongKet p={p} ten={hv.ten} hn={hn} boThiThat /></section>}
            </>
          ) : (
            <>
              <section>
                <div className="hs-tk-kq">
                  {x.target != null && <><div><span className="hs-tk-nhan">Target</span><b className="dich">{fmtBand(x.target)}</b></div><i aria-hidden className="hs-tk-mui" /></>}
                  <div><span className="hs-tk-nhan"><i aria-hidden className="hs-dm hs-m-thi" />{t('Thi thật')}{daNhap && x.ngayThi && !khongThi ? ` ${ngayHan(x.ngayThi)}` : ''}</span>
                    <b className={khongThi || !daNhap ? 'chu' : ''}>{khongThi ? t('Không thi') : !daNhap ? t('Chưa có điểm') : x.kq?.ovr != null ? fmtBand(x.kq.ovr) : '–'}</b></div>
                  {daNhap && !khongThi && <CauKq diem={x.diem} ovr={x.kq?.ovr ?? null} target={x.target} />}
                  <span className="hs-tk-nut">
                    {daNhap && !khongThi && <OTuanDay chu kn="ovr" cycleId={cy.id} ten={hv.ten} target={c.thi_that_target ?? c.target_score ?? null} diem={{ l: c.thi_that_l, r: c.thi_that_r, w: c.thi_that_w, s: c.thi_that_s, ovr: c.outcome_score ?? null }}>{t('Tuần dạy')}</OTuanDay>}
                    {nhapDuoc && <button type="button" className="btn hs-nut" onClick={moNhap}>{daNhap ? t('Sửa') : t('Nhập điểm')}</button>}
                  </span>
                </div>
                <BangTongKet p={p} ten={hv.ten} hn={hn} />
                <dl className="hs-tk-d">
                  <div><dt>{t('Lớp')}</dt><dd>{(dong ? tk.data?.lop : null) ?? lop ?? '–'}</dd></div>
                  <div><dt>GVCN</dt><dd>{(dong ? tk.data?.gvcn : null) ?? gvcn ?? '–'}</dd></div>
                  <div><dt>Case</dt><dd>{!caseMo.length ? t('Không có') : <>{xong > 0 && t('{n} xong', { n: xong })}{xong > 0 && dangCase > 0 && ', '}{dangCase > 0 && <span className="cho">{t('{n} đang làm', { n: dangCase })}</span>}</>}</dd></div>
                  {yThuc !== null && <div><dt>{t('Ý thức')}</dt><dd>{yThuc}</dd></div>}
                </dl>
                {!!tk.data?.ghiNhan?.length && (
                  <details className="hs-tk-gn"><summary><MuiChev noi nho mo={false} />{t('Ghi nhận theo tuần')}</summary>
                    <dl>{tk.data.ghiNhan.map((g) => <div key={g.tuan}><dt>{g.tuan}</dt><dd>{g.ds.map((y, i) => <p key={i}>{y.noiDung}</p>)}</dd></div>)}</dl>
                  </details>
                )}
              </section>
              {buoc()}
            </>
          )}
        </div>
      </KhungPanel>
      {x.hop}{lt.hop}
      {giaHan && b.han && <HopGiaHan x={{ cycleId: cy.id, han: b.han, gio: b.gio, daGiaHan: b.daGiaHan } as any} hocVien={hv.ten} lop={lop} onClose={() => setGiaHan(false)} onDone={() => { setGiaHan(false); x.bt.reload(); onDoi(); }} />}
    </>
  );

  function buoc() {
    const ref = buocRef;
    /* Đã chọn, không đổi: tên lựa chọn + các ô đã điền. */
    if (b.chon && !(doi && b.coTheChon)) {
      const mo2 = [ct?.target ? `Target ${ct.target}` : null, ct?.soMt ? `${ct.soMt} Mock Test` : null, b.hen ? t('Bắt đầu {tuan}', { tuan: tuanLich(b.hen, hn) }) : ct?.tuan ? tuanLich(ct.tuan, hn) : null,
        vao?.thiTiep ? t('Thi {ngay}', { ngay: ngayHan(vao.thiTiep) }) : null, ct?.lop ?? null, ct?.lyDo ?? null].filter(Boolean) as string[];
      const ten = b.chon === 'lo_trinh_moi' ? (vao?.route === ROUTE_KHAC ? vao.routeTen || t('Khác') : tenLoTrinh(vao?.route ?? ct?.loTrinh)) : b.chon === 'hoc_tiep' ? t('Học tiếp {lt}', { lt: tenLt }) : b.chon === 'tam_dung' ? t('Tạm dừng') : t('Kết thúc học');
      return (
        <section ref={ref}>
          <div className="hs-tk-dau"><h3>{t('Bước tiếp')}</h3></div>
          <div className="hs-tk-da">
            {sau && b.chon === 'lo_trinh_moi' && !b.hen ? <button type="button" className="hs-nut-chu ten" onClick={onSau}>{ten}</button> : <b>{ten}</b>}
            {mo2.map((s) => <span key={s}>{s}</span>)}
            <span className="hs-tk-nut">
              {b.hen && b.coTheChon && b.hoanTacDuoc && <button type="button" className="hs-nut-chu" disabled={dangHuy} onClick={() => void huyHen()}>{t('Huỷ hẹn')}</button>}
              {!b.hen && b.coTheChon && b.daoDoiLop && <button type="button" className="hs-nut-chu" disabled={dangLuu} onClick={() => void x.hoanTac()}>{t('Hoàn tác')}</button>}
              {b.coTheChon && (b.chon === 'tam_dung' ? <button type="button" className="btn hs-nut" onClick={() => { setDoi(true); chonHuong('lo_trinh_moi'); }}>{t('Quay lại học')}</button> : null)}
              {b.coTheChon && <button type="button" className="btn hs-nut" onClick={moDoi}>{t('Đổi')}</button>}
            </span>
          </div>
          {b.kqDaDoi && <p className="hs-tk-bao">{t('Kết quả đã đổi — xem lại bước tiếp?')}</p>}
        </section>
      );
    }
    if (!doi && (!daNhap || (!khongThi && !x.duBon))) return null;   // còn thiếu điểm: chưa mở bước 3 (Đổi sau Học tiếp: điểm đã vào lịch sử, vẫn mở)
    if (!b.coTheChon) return <section ref={ref}><div className="hs-tk-dau"><h3>{t('Bước tiếp')}</h3></div><p className="hs-tk-cho">{b.nguoiChon ? t('Chờ {ten} chọn', { ten: b.nguoiChon }) : t('Chưa chọn')}</p></section>;
    const goiY = !b.goiY ? null : b.goiY === 'lo_trinh_moi' || b.goiY === 'hoc_tiep' ? b.goiY : 'dung';
    const huong: [HuongSauThi, string, string][] = [['lo_trinh_moi', t('Lộ trình mới'), t('LT1, LT2, RF hoặc khác')], ['hoc_tiep', t('Học tiếp'), t('Giữ {lop}', { lop: tenLt })], ['dung', t('Kết thúc'), t('Vào Lưu trữ')]];
    return (
      <section ref={ref}>
        <div className="hs-tk-dau"><h3>{t('Bước tiếp')}</h3>
          {doi ? <button type="button" className="btn hs-nut" onClick={thoi}>{t('Huỷ thay đổi')}</button>
            : b.coTheGiaHan && b.han ? <HanBam ten={kemGio(ngayHan(b.han), b.gio)} onClick={() => setGiaHan(true)} className="text-slate-400">{t('hạn {ngay}', { ngay: kemGio(ngayHan(b.han), b.gio) })}</HanBam> : null}
        </div>
        {doi && daLuuK === 'lo_trinh_moi' && !b.hen && !sua && <p className="hs-tk-bao">{t('{lt} chưa có dữ liệu thì được gỡ; đã có thì giữ lại.', { lt: tenLoTrinh(vao?.route ?? ct?.loTrinh) })}</p>}
        {doi && !!b.lanSauGiu?.length && <p className="hs-tk-bao">{t('Đã có dữ liệu lần thi sau ({ds}) — Hoàn tác / Đổi giữ nguyên phần này.', { ds: b.lanSauGiu.map((y) => dich(y)).join(', ') })}</p>}
        <div className="hs-tk-huong" role="radiogroup" aria-label={t('Bước tiếp')}>
          {huong.map(([k, ten, phu]) => (
            <button key={k} type="button" role="radio" aria-checked={x.chon === k} disabled={dangLuu} onClick={() => chonHuong(k)}>
              <b>{ten}</b><span>{phu}</span>{goiY === k && <em>{t('Gợi ý')}</em>}
            </button>
          ))}
        </div>
        {lf.loiCua(x.loiB, 'chon') && <p role="alert" className="hs-tk-loi">{lf.loiCua(x.loiB, 'chon')}</p>}
        {x.chon === 'lo_trinh_moi' && formLoTrinh()}
        {x.chon === 'hoc_tiep' && (b.hocTiepDuoc === false ? <p className="hs-tk-phu">{x.loiB[0]?.lyDo}</p> : <KhoiHocTiepHs v={x.hocTiep} onChange={x.setHocTiep} b={b} lop={lop} hn={hn} lf={lf} loi={x.loiB} tat={dangLuu} ghiChu={x.ghiChu} onGhiChu={x.setGhiChu} />)}
        {x.chon === 'dung' && (
          <div className="hs-tk-f">
            <div className="hs-tk-2">
              <O nhan={t('Từ ngày')}><ONgay kieu="ngay" ariaLabel={t('Từ ngày')} value={x.dung.ngay || null} onChange={(ngay) => x.setDung({ ...x.dung, ngay })} toiDa={homNay ?? undefined} disabled={dangLuu} /></O>
              <O nhan={t('Lý do')}><input className="field" maxLength={2000} autoComplete="off" placeholder={t('Tuỳ chọn')} value={x.dung.lyDo} disabled={dangLuu} onChange={(e) => x.setDung({ ...x.dung, lyDo: e.target.value })} /></O>
            </div>
            <label className="hs-tk-tich"><input type="checkbox" checked={x.dung.quayLai} disabled={dangLuu} onChange={(e) => x.setDung({ ...x.dung, quayLai: e.target.checked })} />{t('Có thể quay lại học')}</label>
            {dongCase()}
          </div>
        )}
      </section>
    );
  }

  function dongCase() { return dangCase > 0 && <p className="hs-tk-phu">{t('{n} Case đang làm sẽ đóng: Kết thúc lộ trình', { n: dangCase })}</p>; }

  function formLoTrinh() {
    const mon = lt.mon ?? lt.xem.data?.monDangKy ?? null, khoa = dangLuu;
    return (
      <div className="hs-tk-f">
        {/* Chưa xem trước được việc sẽ giao thì nút Mở còn khoá: nói lý do, cho tải lại. */}
        {lt.choXem && lt.xem.error && <LoiTaiNho chu={dich(lt.xem.error.message)} onRetry={lt.xem.reload} className="" />}
        <O nhom nhan={t('Lộ trình')}><Chon ds={ROUTE_LO_TRINH_MOI.map((r) => [r, tenLoTrinh(r)])} v={lt.r} ten={t('Lộ trình')} onChon={chonRoute} tat={khoa} /></O>
        {lt.khac && <O nhan={t('Tên lộ trình')} loi={lt.lf.loiCua(lt.loiO, 'ten')}><input className="field" maxLength={TEN_LO_TRINH_TOI_DA} autoComplete="off" {...lt.lf.o(lt.loiO, 'ten')} value={lt.ten} placeholder={t('Ví dụ: Speaking 1-1')} onChange={(e) => lt.setTen(e.target.value)} /></O>}
        <O nhom nhan={t('Môn học')} loi={lt.loiMon}><ChonMon v={mon} ten={t('Môn học')} onDoi={lt.setMon} tat={khoa} /></O>
        <div className="hs-tk-2">
          <O nhan="Target" loi={lt.boTarget ? null : lt.loiTg} phu={lt.khac ? <button type="button" className="hs-nut-chu" onClick={() => lt.setBoTarget(!lt.boTarget)}>{lt.boTarget ? t('Sửa') : t('Bỏ Target')}</button> : null}>
            <input className="field" inputMode="decimal" autoComplete="off" aria-invalid={(!lt.boTarget && !!lt.loiTg) || undefined} placeholder={t('Ví dụ: 6.5')} value={lt.boTarget ? '' : lt.tg} disabled={khoa || lt.boTarget} onChange={(e) => lt.setTg(e.target.value.replace(',', '.'))} />
          </O>
          {!lt.khac && <O nhan={t('Số Mock Test')} loi={lt.loiSoMt}><input className="field" type="number" inputMode="numeric" step={1} min={1} max={20} aria-invalid={!!lt.loiSoMt || undefined} placeholder={lt.r === 'RF' ? '2' : '3'} value={lt.soMt} disabled={khoa} onChange={(e) => lt.setSoMt(e.target.value)} /></O>}
        </div>
        <div className="hs-tk-2">
          <O nhan={t('Bắt đầu')}><ChonTuan v={lt.batDau} hn={hn} onDoi={lt.setBatDau} tat={khoa} /></O>
          <O nhan={t('Thi tiếp')}><OThiTiep value={lt.thi} onChange={lt.setThi} disabled={khoa} /></O>
        </div>
        <O nhom nhan={t('Lớp')} loi={lt.loiLop && !(lt.lopKhac && !lt.lopMoiId && !lt.bamLuu) ? lt.loiLop : null}>
          <Chon ds={[['giu', t('Giữ {lop}', { lop: lt.xem.data?.lopGiu?.code ?? b.lopNay?.code ?? lop ?? '' })], ['khac', t('Lớp khác')]]} v={lt.lopKhac ? 'khac' : 'giu'} ten={t('Lớp')} onChon={(k) => lt.setLopKhac(k === 'khac')} tat={khoa} />
          {lt.lopKhac && (lt.dsLop.error && !lt.dsLop.data ? <LoiTaiNho id={lt.lf.oId('lop')} chu={t('Không tải được lớp.')} onRetry={lt.dsLop.reload} className="" />
            : <ChonLop id={lt.lf.oId('lop')} ariaLabel={t('Lớp khác')} value={lt.lopMoiId} onChange={lt.setLopMoiId} invalid={lt.bamLuu && !lt.lopMoiId}
              khongKhop={lt.dsLop.data ? t('Không có lớp {lt} đang chạy', { lt: lt.r === 'RF' ? 'RF' : lt.khac ? 'FT' : 'LT' }) : t('Đang tải…')} ds={lt.r ? lopChonLoTrinhMoi(lt.r, lt.dsLop.data?.lop ?? []) : []} />)}
        </O>
        {!lt.lopKhac && <label className="hs-tk-tich"><input type="checkbox" checked={lt.taoViec} disabled={khoa} onChange={(e) => lt.setTaoViec(e.target.checked)} />{t('Tạo việc · GVCN, BPXL nhận thông tin')}</label>}
        {!doi && dongCase()}
      </div>
    );
  }

}

const coLichSu = (c: any) => !!c && (!!c.thi_that_khong_thi || KN.some((k) => c[`thi_that_${k}`] != null));

/** Học tiếp lộ trình này: cùng bộ ô với Lộ trình mới, trừ ô Lộ trình. */
function KhoiHocTiepHs({ v, onChange, b, lop, hn, lf, loi, tat, ghiChu, onGhiChu }: { v: GiaTriHocTiep; onChange: (v: GiaTriHocTiep) => void; b: ReturnType<typeof useThiThat>['b']; lop: string | null; hn: string;
  lf: ReturnType<typeof useThiThat>['lf']; loi: ReturnType<typeof useThiThat>['loiB']; tat: boolean; ghiChu: string; onGhiChu: (v: string) => void }) {
  const dsLop = useApi<{ lop: { id: number; code: string }[]; viec?: ViecSeGiao[] }>(v.lopKhac ? `/students/${b.studentId}/hoc-lai/lop-dich?hocTiep=1` : null, [v.lopKhac, b.studentId]);
  /* N367: việc sẽ giao về cùng danh sách lớp; lớp điền sẵn (đang hẹn) cũng cần biết. */
  useEffect(() => { if (dsLop.data) onChange({ ...v, viec: dsLop.data.viec ?? [] }); }, [dsLop.data]);
  const ds = lopChonLoTrinhMoi((b.route ?? 'LT1') as any, (dsLop.data?.lop ?? []) as any).filter((l) => l.id !== b.lopNay?.id);
  const loiCua = (k: string) => lf.loiCua(loi, k);
  return (
    <div className="hs-tk-f">
      <O nhom nhan={t('Kỹ năng học')} loi={loiCua('mon-hoc-tiep')}><ChonMon v={v.mon ?? b.monDangKy ?? null} ten={t('Kỹ năng học')} onDoi={(mon) => onChange({ ...v, mon })} tat={tat} /></O>
      <div className="hs-tk-2">
        <O nhan="Target" loi={loiCua('target-hoc-tiep')}><input className="field" inputMode="decimal" autoComplete="off" {...lf.o(loi, 'target-hoc-tiep')} value={v.tg ?? b.target ?? ''} disabled={tat} onChange={(e) => { const s = e.target.value.replace(',', '.'); onChange({ ...v, tg: s === b.target ? null : s }); }} /></O>
        {b.route !== ROUTE_KHAC && <O nhan={t('Số Mock Test')} loi={loiCua('so-mt-hoc-tiep')}><input className="field" type="number" inputMode="numeric" step={1} min={1} max={20} {...lf.o(loi, 'so-mt-hoc-tiep')} value={v.soMt ?? String(b.soMt ?? '')} disabled={tat} onChange={(e) => onChange({ ...v, soMt: e.target.value === String(b.soMt ?? '') ? undefined : e.target.value })} /></O>}
      </div>
      <div className="hs-tk-2">
        <O nhan={t('Bắt đầu')}><ChonTuan v={v.batDau} hn={hn} onDoi={(batDau) => onChange({ ...v, batDau })} tat={tat} /></O>
        <O nhan={t('Thi tiếp')}><OThiTiep value={v.thi} onChange={(thi) => onChange({ ...v, thi })} disabled={tat} /></O>
      </div>
      <O nhom nhan={t('Lớp')} loi={loiCua('lop-hoc-tiep')}>
        <Chon ds={[['giu', t('Giữ {lop}', { lop: b.lopNay?.code ?? lop ?? '' })], ['khac', t('Lớp khác')]]} v={v.lopKhac ? 'khac' : 'giu'} ten={t('Lớp')} onChon={(k) => onChange({ ...v, lopKhac: k === 'khac', lopMoiId: null })} tat={tat} />
        {v.lopKhac && (dsLop.error && !dsLop.data ? <LoiTaiNho id={lf.oId('lop-hoc-tiep')} chu={t('Không tải được lớp.')} onRetry={dsLop.reload} className="" />
          : <ChonLop id={lf.oId('lop-hoc-tiep')} ariaLabel={t('Lớp khác')} value={v.lopMoiId} onChange={(lopMoiId) => onChange({ ...v, lopMoiId })} invalid={!!loiCua('lop-hoc-tiep')} khongKhop={dsLop.data ? t('Không có lớp Fast Track khác đang chạy') : t('Đang tải…')} ds={ds} />)}
      </O>
      <O nhan={t('Ghi chú')}><input className="field" maxLength={2000} autoComplete="off" placeholder={t('Tuỳ chọn')} value={ghiChu} disabled={tat} onChange={(e) => onGhiChu(e.target.value)} /></O>
    </div>
  );
}

/** Một ô của form: nhãn 13 trên ô, lỗi ngay dưới ô. `nhom` = nhóm nút (không bọc `<label>`). */
function O({ nhan, loi, phu, nhom, children }: { nhan: string; loi?: string | null; phu?: ReactNode; nhom?: boolean; children: ReactNode }) {
  const trong = <>{phu ? <span className="hs-tk-nhan2"><span>{nhan}</span>{phu}</span> : <span>{nhan}</span>}{children}{loi && <span role="alert" className="hs-tk-loi">{loi}</span>}</>;
  return nhom || phu ? <div className="hs-tk-nh">{trong}</div> : <label className="hs-tk-nh">{trong}</label>;
}
function Chon<K extends string>({ ds, v, ten, onChon, tat }: { ds: [K, string][]; v: string | null; ten: string; onChon: (k: K) => void; tat: boolean }) {
  return <div className="hs-tk-chon" role="radiogroup" aria-label={ten}>{ds.map(([k, chu]) => <button key={k} type="button" role="radio" aria-checked={v === k} disabled={tat} onClick={() => onChon(k)}>{chu}</button>)}</div>;
}
/** `null` = đủ 5 môn (như `NutMon`), tắt hết = [] để máy chủ và ô báo lỗi. */
function ChonMon({ v, ten, onDoi, tat }: { v: readonly string[] | null; ten: string; onDoi: (v: string[] | null) => void; tat: boolean }) {
  const co = new Set<string>(v ?? MON.map(([k]) => k));
  const bat = (k: string) => { const moi = MON.map(([m]) => m).filter((m) => (m === k ? !co.has(m) : co.has(m))); onDoi(moi.length === MON.length ? null : moi); };
  return <div className="hs-tk-chon" role="group" aria-label={ten}>{MON.map(([k, chu]) => <button key={k} type="button" aria-pressed={co.has(k)} disabled={tat} onClick={() => bat(k)}>{chu}</button>)}</div>;
}
function ChonTuan({ v, hn, onDoi, tat }: { v: string; hn: string; onDoi: (v: any) => void; tat: boolean }) {
  const ds = tuanChonDuoc(hn, 4);
  return (
    <select className="field" value={v} disabled={tat} onChange={(e) => onDoi(e.target.value)}>
      <option value="ngay">{t('Ngay bây giờ')}</option>
      {[...(v !== 'ngay' && !ds.includes(v) ? [v] : []), ...ds].map((m) => <option key={m} value={m}>{tuanLich(m, hn)}</option>)}
    </select>
  );
}

function CauKq({ diem, ovr, target }: { diem: Record<KyNangThi, string>; ovr: number | null; target: number | null }) {
  const thieu = KN.filter((k) => diem[k].trim() === '');
  if (thieu.length) return <span className="cau phu">{t('Còn thiếu {ds}', { ds: thieu.length > 2 ? t('{n} kỹ năng', { n: thieu.length }) : thieu.map((k) => TEN_KN[k]).join(', ') })}</span>;
  if (ovr == null || target == null) return null;
  const c = ovr - target;
  return <span className={`cau ${c < 0 ? 'kem' : 'dat'}`}>{c < 0 ? t('Chưa đạt, {d}', { d: dau(c) }) : c > 0 ? t('Vượt Target {d}', { d: fmtBand(c)! }) : t('Đạt Target')}</span>;
}

/** Mọi lần đo của lộ trình trong một bảng, mới nhất trên cùng; hàng Thi thật ghi mức tăng so với đầu vào. */
function BangTongKet({ p, ten, hn, boThiThat }: { p: DiemLt; ten: string; hn: string; boThiThat?: boolean }) {
  const ngayHan = useNgayHan();
  const { ds, moc, ratio } = p;
  const ks: ChonKn[] = [...((ratio ? ds.length > 1 : ds.length > 3) ? [OVERALL as ChonKn] : []), ...ds.map((r) => r.category as ChonKn)];
  const coO = ks[0] === OVERALL, hai = ks.includes('writing1' as ChonKn) && ks.includes('writing2' as ChonKn), dv = p.cy.baseline?.dauVao ?? null;
  const vao = moc.find((m) => m.khoa === 'vao');
  const hang = [...moc.filter((m) => m !== vao && !(m.khoa === 'thi' && (boThiThat || !p.thiCua(m))))].reverse();
  hang.sort((a, b) => Number(b.khoa === 'thi') - Number(a.khoa === 'thi'));   // Thi thật của lộ trình luôn trên cùng
  if (vao) hang.push(vao);
  if (!hang.length || !ks.length) return null;
  const lopK = (k: ChonKn) => `td k${k === OVERALL ? ' o' : ''}${k === ks[0] ? ' dau' : ''}${k === ks[ks.length - 1] ? ' cuoi' : ''}`;
  const tang = (k: ChonKn, v: number) => {
    const g = !vao ? null : k === OVERALL ? vao.v : String(k).startsWith('writing') && hai ? dv?.writing ?? null : p.o(k, vao).v;
    return g == null ? null : <em className={v < g ? 'giam' : v > g ? 'tang' : ''}>{v === g ? '=' : dau(v - g)}</em>;
  };
  const o = (m: Moc) => ks.map((k) => {
    const x = p.o(k, m), chung = hai && (m.khoa === 'vao' ? p.o('writing1' as ChonKn, m).phu != null : m.loai === 'thi');
    if (chung && k === 'writing2') return null;
    const giu = m.loai === 'thi' && x.phu != null, kem = x.duoi && m.loai === 'mt';
    return (
      <td key={k} className={`${lopK(k)}${chung && k === 'writing1' && ks[ks.length - 1] === 'writing2' ? ' cuoi' : ''}`} colSpan={chung && k === 'writing1' ? 2 : undefined}>
        {x.v == null ? <em>{x.khuyet}</em> : <ODiem p={p} ten={ten} k={k} m={m} lop={kem ? 'kem' : giu ? 'giu' : ''} />}
        {k === OVERALL && x.phu && <em>{x.phu}</em>}
        {m.khoa === 'thi' && x.v != null && !giu && tang(k, x.v)}
      </td>
    );
  });
  const coDiem = (m: Moc) => m.v != null || !!m.rieng || ds.some((r) => p.o(r.category as ChonKn, m).v != null);
  const tenKn = (k: ChonKn) => (k === OVERALL ? 'Overall' : p.tenKn(ds.find((r) => r.category === k)!));
  return (
    <div className={`hs-ht hs-tk-bang${coO ? ' co-o' : ''}${ks.length < 4 ? ' it' : ''}`}>
      <Bang ten={t('Các lần đo')} khung={false} the375={false} hang={hang} khoa={(m) => m.khoa}
        cot={[{ key: 'moc', nhan: t('Lần đo'), kieu: 'ten', rong: 152, linhHoat: true }, ...ks.map((k) => ({ key: String(k), nhan: tenKn(k), kieu: 'diem' as const, rong: k === OVERALL ? 88 : ks.length < 4 ? 480 / ks.length : 78 }))]}
        hangRieng={(m) => (
          <tr key={m.khoa} className={m.khoa === 'thi' ? 'ht-thi' : m.khoa === 'vao' ? 'ht-dk' : undefined}>
            <td className="td"><span className="hs-ht-ten"><i aria-hidden className={`hs-dm hs-m-${m.loai}${m.loai === 'mt' && !coDiem(m) ? ' rong' : ''}`} /><span>
              <b>{m.khoa === 'vao' ? t('Đầu vào') : m.khoa === 'thi' ? t('Thi thật') : m.loai === 'thi' ? t('Thi thật trước') : m.ten}</b>
              {m.khoa === 'thi' ? (vao ? <em>{t('so với đầu vào')}</em> : null) : m.khoa === 'vao' ? (p.cy.startedAt ? <em>{tuanLich(p.cy.startedAt, hn)}</em> : null) : m.loai === 'thi' ? <em>{ngayHan(m.iso)}</em> : m.iso ? <em>{tuanLich(m.iso, hn)}</em> : null}
            </span></span></td>
            {coDiem(m) ? o(m) : <td className="td k dau cuoi" colSpan={ks.length}><em>{ks.length === 1 ? '–' : m.cho ?? t('Chưa có điểm')}</em></td>}
          </tr>
        )} />
    </div>
  );
}
