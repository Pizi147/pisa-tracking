import { useRef, useState, type ReactNode } from 'react';
import { lopMuc } from '../../../ui/TyLe.tsx';
import { chuPhanTram, mucDiemThuong, type MucSo, GIAI_THICH_KCK, KCK, dauVaoXem, kyNangThiLai, laMt0DauVao, mondayOfDate, ngay, overallTam, shortDate, soMoc, tenBaiThuong, tuanLich } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { invalidate, invalidateGop } from '../../../lib/api.ts';
import { fmtBand } from '../../../lib/format.ts';
import { useApi } from '../../../lib/useApi.ts';
import { IconCo, IconGap } from '../../../ui/BieuTuong.tsx';
import { NhanLich } from '../../../ui/Nhan.tsx';
import { useChanRoiNhap } from '../../../ui/chanRoiNhap.tsx';
import { LoiTaiNho } from '../../../ui/ui.tsx';
import { HopLich, type HangHien, type LuuBody, type TrangThaiLuu } from '../HangLichThi.tsx';
import { useLuuLich, type LichNay } from '../luuLich.ts';
import { useSuaTarget, type SuaTargetProps } from './SuaTarget.tsx';
import { thiThatCua, thiThatTruocCua, type LoTrinhD, type ThiThatD } from './duLieuKn.ts';

/**
 * SỐ ĐẦU TRANG + ĐƯỜNG TỚI TARGET (N354, N373, mockup `thiet-ke/v57/ho-so-hv.html` `dauSo`, `mocDo`, `duongTg`): Overall gần nhất · Kỳ vọng · Thiếu nhiều nhất, dưới là
 * một dãy mốc Đầu vào → từng Mock Test → thi thật → Target. Chỉ đọc dữ liệu hồ sơ đã nạp, không thêm request (trừ lúc bấm sửa lịch thi đã có).
 */

export type LuotMoc = {
  id: number; attemptNo: number; kind: string; status: string; weekStart: string | null; overall: number | null; expectation: number | null;
  bands?: Record<string, number | null> | null; vangKn?: string[]; scored?: number; required?: number; tyLeTong?: number | null; nguongDat?: number; mocNguong?: string | null;
};
export type LoTrinhMoc = LoTrinhD & { khongCamKet?: boolean;
  baseline?: { source: string; score: number | null; attemptId: number | null; note: string | null; dauVao?: Parameters<typeof dauVaoXem>[0] } | null };
type HangKn = { category: string; label: string; gap: number | null; score: number | null; total: number | null; tuLopTruoc?: string | null };

const BO_MON = [['listening', 'L'], ['reading', 'R'], ['writing', 'W'], ['speaking', 'S']] as const;
type BoMon = (typeof BO_MON)[number][0];
const TEN_BO_MON: Record<BoMon, string> = { listening: 'Listening', reading: 'Reading', writing: 'Writing', speaking: 'Speaking' };
const pt = (x: number) => chuPhanTram(x * 100);

export type Moc = {
  khoa: string; loai: 'vao' | 'mt' | 'thi'; v: number | null; ten: string; nhan: string; gon: string; tuan: string | null;
  /** Mốc xếp thứ tự (yyyy-mm-dd). */ iso: string; /** Số MT: hai MT cùng tuần xếp số nhỏ trước. */ so?: number; id?: number; kyVong?: number | null;
  /** "3/4" — Overall tạm, thiếu kỹ năng (N13: không so Kỳ vọng / Target). */ du?: string | null;
  /** N590: màu % của lớp thường theo ngưỡng của lượt; thiếu môn, chưa có điểm, Fast Track thì không có. */ muc?: MucSo | null;
  /** Học lại 1–3 kỹ năng: điểm từng kỹ năng, không có Overall. */ rieng?: [BoMon, number][];
  /** Chữ thay điểm: "Chưa có điểm", "Vắng"… */ cho?: string | null;
  thiLai?: string | null;
  /** Mốc đầu là lần thi thật trước đó: ngày thi (yyyy-mm-dd) — biểu đồ đặt đúng tuần. */
  ngayTruoc?: string;
};

/** Mọi mốc theo thứ tự thời gian. Lượt huỷ không vẽ; lượt chưa thi giữ mốc rỗng. */
export function mocDuong(cy: LoTrinhMoc, attempts: readonly LuotMoc[], homNay: string): Moc[] {
  const nay = mondayOfDate(homNay), b = cy.baseline;
  const hoc = cy.monDangKy ? new Set(cy.monDangKy.map((k) => (k.startsWith('writing') ? 'writing' : k))) : null;
  const hocLai = !cy.ratio && !!hoc && hoc.size < BO_MON.length;
  const dauVaoId = b?.attemptId ?? null;
  const mt0 = attempts.find((a) => laMt0DauVao(a, dauVaoId));
  const ds: Moc[] = attempts.filter((a) => a.status !== 'cancelled' && !!a.weekStart && a !== mt0).map((a) => {
    const co = cy.ratio ? [] : BO_MON.flatMap(([k]) => (a.bands?.[k] != null && (!hocLai || hoc!.has(k)) ? [[k, a.bands[k]!] as [BoMon, number]] : []));
    const tam = cy.ratio || hocLai || a.overall != null ? null : overallTam(a.bands);
    const v = cy.ratio ? a.tyLeTong ?? null : hocLai ? null : a.overall ?? tam?.v ?? null;
    const thieu = cy.ratio ? v != null && (a.scored ?? 0) < (a.required ?? 0) ? `${a.scored}/${a.required}` : null
      : tam?.du ?? null;
    const ten = cy.ratio ? tenBaiThuong(attempts, a) : a.kind === 'mt0' ? 'MT0' : `MT${a.attemptNo}`;
    const coDiem = v != null || (hocLai && co.length > 0);
    return { khoa: `mt${a.id}`, loai: 'mt', v, ten, nhan: ten, gon: cy.ratio ? ten : String(a.attemptNo), tuan: tuanLich(a.weekStart!, homNay), iso: a.weekStart!, so: cy.ratio ? undefined : a.attemptNo, id: a.id,
      kyVong: a.expectation, du: thieu, muc: cy.ratio && !thieu ? mucDiemThuong(v, a.nguongDat, a.mocNguong) : null, rieng: hocLai && co.length ? co : undefined,
      cho: coDiem ? null : a.vangKn?.length ? t('Vắng') : a.weekStart! < nay ? (cy.ratio && a.scored ? t('Chưa đủ điểm') : t('Chưa có điểm')) : null };
  });
  const thi = (th: ThiThatD, iso: string, khoa: string): Moc => {
    const co = (['l', 'r', 'w', 's'] as const).filter((k) => th.diem[k] != null).length;
    const lai = th.layLai ? kyNangThiLai(th.layLai) : [];
    return { khoa, loai: 'thi', v: th.diem.ovr, ten: t('Thi thật'), nhan: t('Thi thật'), gon: t('Thi thật'), tuan: th.nhan, iso,
      cho: th.diem.ovr != null ? null : co ? t('Chưa đủ điểm') : t('Chưa có điểm'), thiLai: lai.length ? lai.map((k) => k.toUpperCase()).join(', ') : null };
  };
  thiThatTruocCua(cy, homNay).forEach((x, i) => { if (x.th !== 'khong') ds.push(thi(x.th, x.ngay ?? '', `thi-truoc${i}`)); });
  const th = thiThatCua(cy, homNay), ngayThi = cy.thiThat?.ngay ?? null;
  if (th && th !== 'khong' && th.loai !== 'du-kien' && !(ngayThi && ngayThi > homNay)) ds.push(thi(th, ngayThi ?? th.tuan ?? homNay, 'thi'));
  ds.sort(soMoc);
  /* Lộ trình sau một lần thi thật: máy chủ ghi `note` "KQ thi thật dd/mm/yyyy" (`luatLoTrinh.ts`) → mốc đầu là lần thi đó, không phải Đầu vào. */
  const thiCu = b?.source === 'previous_cycle' ? /^KQ thi thật(?: (\d\d)\/(\d\d)\/(\d{4}))?/.exec(b.note ?? '') : null;
  const nhanVao = thiCu ? t('Thi thật') : t('Đầu vào');
  const { v: vVao, du: duVao } = dauVaoXem({ ...(cy.ratio ? null : b?.dauVao ?? mt0?.bands), overall: b?.score });   // N539 ㉔, N593: còn thiếu kỹ năng thì số tạm
  const vao: Moc = { khoa: 'vao', loai: thiCu ? 'thi' : 'vao', v: vVao, du: duVao, ten: nhanVao, nhan: nhanVao, gon: nhanVao, iso: '', ngayTruoc: thiCu?.[1] ? `${thiCu[3]}-${thiCu[2]}-${thiCu[1]}` : undefined,
    tuan: thiCu?.[1] ? ngay(`${thiCu[3]}-${thiCu[2]}-${thiCu[1]}`, homNay) : mt0?.weekStart ? tuanLich(mt0.weekStart, homNay) : null, cho: vVao == null ? t('Chưa có điểm') : null };
  return vVao != null || (!cy.ratio && !ds.length) ? [vao, ...ds] : ds;
}

const CUNG_HO_SO = (tu: { pathname: string }, toi: { pathname: string }) => tu.pathname === toi.pathname;

/** Sửa lịch thi ngay tại đường (đã có lịch hay chưa): cùng hộp `HopLich` và đường lưu của trang Lịch thi. Hồ sơ không gửi ngày đã chốt và nơi thi → đọc bản đang lưu lúc bấm. */
export function HopSuaLich({ cycleId, tenHv, onDong, onDaLuu }: { cycleId: number; tenHv: string; onDong: () => void; onDaLuu: () => void }) {
  const { data, error, reload } = useApi<{ nay: LichNay }>(`/hoc-vien-lop/lich-thi/${cycleId}/lich-su`, [cycleId]);
  const { luu, dang, loi, trung, nay } = useLuuLich(cycleId, data?.nay ?? null, () => { invalidate('/hoc-vien-lop'); invalidateGop('/my-work'); }, () => { onDong(); onDaLuu(); });
  const giu = useRef<LuuBody>({}), gui = (b: LuuBody) => { giu.current = b; void luu(b); };
  useChanRoiNhap(!!loi || !!trung, t('Còn {n} ô chưa lưu, rời đi sẽ mất.', { n: 1 }), CUNG_HO_SO);
  if (!nay) return error ? <LoiTaiNho chu={error.message} onRetry={reload} /> : null;
  const tt: TrangThaiLuu | undefined = dang ? { kieu: 'luu' } : loi ? { kieu: 'loi', loi, lai: () => gui(giu.current) } : undefined;
  return <div className="ho-so-lich"><HopLich onHuy={onDong} onLuu={gui} trung={trung} r={{ ten: tenHv, buoc: null, ...nay, tt: { lich: tt } } as unknown as HangHien} /></div>;
}

const Dau = ({ loai, rong }: { loai: Moc['loai']; rong?: boolean }) => <i aria-hidden className={`hs-dm hs-m-${loai}${rong ? ' rong' : ''}`} />;

export function DuongToiTarget({ cy, attempts, rows, homNay, cu, lichHien, lichThi, onDienTarget, chuDienTarget, suaTarget, onDeXuatTarget, onMoLuot, dotId, onChonKn, onPhieu, phu }: {
  cy: LoTrinhMoc; attempts: LuotMoc[]; rows: readonly HangKn[] | null | undefined; homNay: string;
  /** Lộ trình cũ: không có góc lịch thi. */ cu: boolean;
  /** Lịch thi sắp tới, chữ máy chủ (`dauHoSo.thongTin.thiDuKien`). */ lichHien: { nhan: string; gt: string } | null | undefined;
  /** Người sửa được lịch thi (máy chủ `coTheSuaThongTin`) — thiếu thì chỉ đọc. */ lichThi?: { cycleId: number; tenHv: string; onDaLuu: () => void };
  onDienTarget?: () => void; chuDienTarget: string;
  /** N586: người đổi thẳng được Target sửa ngay tại chỗ. */ suaTarget?: SuaTargetProps;
  /** Người chỉ được đề xuất: bấm số Target mở panel đề xuất. */ onDeXuatTarget?: () => void;
  onMoLuot: (id: number) => void; dotId?: number | null; onChonKn: (k: string) => void;
  /** Mở phiếu MT tại chỗ (Fast Track). */ onPhieu?: (id: number, ten: string) => void;
  /** Các nhóm sau dãy điểm (`BaNhom.tsx`), cùng hàng, ngăn bằng vạch. */ phu?: ReactNode;
}) {
  const [moLich, setMoLich] = useState(false);
  const st = useSuaTarget(cy.ratio ? undefined : suaTarget);
  const dien = st.duocSua ? st.mo : onDienTarget, suaSo = st.duocSua ? st.mo : cy.ratio ? undefined : onDeXuatTarget;
  const ds = mocDuong(cy, attempts, homNay), nguong = attempts.find((a) => a.nguongDat != null)?.nguongDat ?? null;
  const T = cy.ratio ? nguong : cy.target, so = (x: number) => (cy.ratio ? pt(x) : fmtBand(x)!);
  const iNay = ds.reduce((a, d, k) => (d.v != null || d.rieng ? k : a), -1), nay = ds[iNay] as Moc | undefined;
  const hieu = (x: number) => (cy.ratio ? pt(x) : fmtBand(x)!);
  /* Thiếu kỹ năng (Overall tạm) và học lại: không kết luận so với Kỳ vọng, Target (N13). */
  const chac = nay?.v != null && !nay.du ? nay.v : null;
  const dat = T != null && chac != null && chac >= T;
  const kyVong = !cy.ratio && nay?.loai === 'mt' && !nay.rieng ? nay.kyVong ?? null : null;
  const thieu = nay?.loai === 'thi' && iNay > 0 ? null : (rows ?? []).filter((r) => !r.tuLopTruoc)
    .map((r) => ({ kn: r.category, ten: dich(r.label), gap: cy.ratio ? (r.score != null && r.total && nguong != null ? r.score / r.total - nguong : null) : r.gap }))
    .filter((r): r is typeof r & { gap: number } => r.gap != null && r.gap < -0.001).sort((a, b) => a.gap - b.gap)[0] ?? null;

  /* Chỗ cho mỗi mốc (px, bề ngang hẹp nhất 1280): chật thì chữ rút gọn, giữ đủ ở mốc đầu, cuối, thi thật. */
  const n = ds.length, nThi = ds.filter((d) => d.loai === 'thi').length, mot = (780 - nThi * 66) / Math.max(1, n - nThi);
  const mt = ds.filter((d) => d.loai === 'mt'), nhieu = n > 9;
  const nhanLich = lichHien ? dich(lichHien.nhan) : null;
  const daThi = ds.some((d) => d.khoa === 'thi');
  const chuLich = lichHien ? <>{nhanLich} <b>{lichHien.gt}</b></> : <>{t('Thi thật')} <NhanLich loai="chua">{t('Chưa có lịch')}</NhanLich></>;

  const moc = (d: Moc, k: number) => {
    const hienTuan = n < 8 || k === 0 || d.loai === 'thi' || k === iNay || (k === iNay + 1 && mot > 62);
    const nhan = mot < 47 && d.loai === 'mt' && d !== mt[0] && d !== mt[mt.length - 1] ? d.gon : d.nhan;
    const doc = [d.ten, d.tuan, d.v != null ? so(d.v) : d.rieng?.map(([z, v]) => `${TEN_BO_MON[z]} ${fmtBand(v)}`).join(', ') ?? d.cho ?? t('Chưa thi'), d.du ? t('{n} kỹ năng', { n: d.du }) : null].filter(Boolean).join(', ');
    const trong: ReactNode = <>
      <b className={lopMuc(d.muc)}>{d.v != null ? so(d.v) : ' '}</b><Dau loai={d.loai} rong={d.v == null && !d.rieng} />
      <span title={cy.ratio ? nhan : undefined}>{nhan}</span>
      <em>{hienTuan && d.tuan}
        {d.rieng?.map(([z, v]) => <u key={z}>{mot > 84 ? TEN_BO_MON[z] : BO_MON.find((x) => x[0] === z)![1]} {fmtBand(v)}</u>)}
        {d.cho && (hienTuan || d.loai !== 'mt') && <u>{d.cho}</u>}
        {d.du && <u>{mot > 84 ? t('{n} kỹ năng', { n: d.du }) : d.du}</u>}</em>
    </>;
    return (
      <li key={d.khoa} className={[k < iNay && 'qua', k === iNay && 'hs-m-nay', d.rieng && 'hs-m-rieng', d.loai === 'thi' && n > 7 && 'hs-m-hep'].filter(Boolean).join(' ')}>
        {d.id != null && (d.v != null || d.rieng)
          ? <button type="button" aria-label={doc} aria-pressed={dotId === d.id} onClick={() => onMoLuot(d.id!)}>{trong}</button>
          : <span className="hs-m-o" role="img" aria-label={doc}>{trong}</span>}
      </li>
    );
  };

  const mtNay = nay?.ten;

  return <div className="min-w-0">
    <div className="hs-nhom"><dl className="hs-so">
      <div><dt>Overall</dt><dd>
        <b className={lopMuc(nay?.muc)}>{nay?.v != null ? so(nay.v) : '–'}</b>
        {nay && !nay.rieng && <span className="grid">
          {onPhieu && nay.id != null ? <button type="button" aria-haspopup="dialog" className="hs-luot" onClick={() => onPhieu(nay.id!, mtNay!)}>{[mtNay, nay.tuan].filter(Boolean).join(' · ')}</button>
            : <span className="flex items-center gap-2 whitespace-nowrap"><Dau loai={nay.loai} />{nay.ten}{nay.tuan && <span className="text-dim">{nay.tuan}</span>}</span>}
          {nay.du && <em>{t('{n} kỹ năng', { n: nay.du })}</em>}
          {nay.thiLai && <em>{t('thi lại {kn}', { kn: nay.thiLai })}</em>}
        </span>}
      </dd></div>
      {kyVong != null && <div><dt>{t('Kỳ vọng')}</dt><dd><b>{fmtBand(kyVong)}</b>
        {chac != null && (chac >= kyVong ? <span className="text-kq-bang">✓ {t('Đạt')}</span> : <span className="text-bad">-{fmtBand(kyVong - chac)}</span>)}</dd></div>}
      {thieu && <div><dt>{t('Thiếu nhiều nhất')}</dt><dd>
        <button type="button" className="hs-yeu" onClick={() => onChonKn(thieu.kn)}>{thieu.ten} -{hieu(-thieu.gap)}<IconGap mo={false} className="h-3 w-3" /></button></dd></div>}
    </dl>{phu}</div>
    {(!cy.ratio || (nguong != null && n > 0)) && <>
      <div className="hs-duong-dau">
        <h2>{cy.ratio ? t('Đường tới mức đạt') : t('Đường tới Target')}</h2>
        {!cu && !cy.ratio && !daThi && (cy.thiThat?.khongThi ? <span>{t('Không thi')}</span>
          : lichThi ? <button type="button" aria-expanded={moLich} title={t('Sửa lịch thi')} onClick={() => setMoLich((x) => !x)}>{chuLich}</button> : <span>{chuLich}</span>)}
      </div>
      {moLich && lichThi && <HopSuaLich {...lichThi} onDong={() => setMoLich(false)} />}
      <ol className={`hs-moc${nhieu ? ' hs-m-nhieu' : ''}${cy.ratio ? ' hs-ten-dai' : ''}`}>
        {ds.map(moc)}
        <li className={`hs-m-dich${dat ? ' dat' : ''}`}>
          {(() => {
            const bam = !st.o && T != null && !!suaSo;
            const trong = <>
              {st.o ?? <b className={bam ? 'hs-dich' : undefined}>{T != null ? so(T) : ' '}</b>}
              <i aria-hidden className="hs-dm hs-m-co">{dat ? <svg viewBox="0 0 16 16" className="h-4 w-4 fill-none stroke-current" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M3.5 8.4l3 3 6-6.4" /></svg> : <IconCo size={16} />}</i>
              {T == null && !st.o && dien ? <button type="button" ref={st.nutRef} className="hs-dien" onClick={dien}>{chuDienTarget}</button>
                : <span>{cy.ratio ? t('Mức đạt') : 'Target'}{!cy.ratio && cy.khongCamKet && <> <abbr title={GIAI_THICH_KCK}>{KCK}</abbr></>}</span>}
              <em>{T == null ? !dien && t('Chưa có') : dat ? <u>{t('Đã đạt')}</u> : chac != null && <u>-{hieu(T - chac)}</u>}</em>
            </>;
            return bam ? <button type="button" ref={st.nutRef} aria-label={`${t('Sửa')} Target ${so(T!)}`} onClick={suaSo}>{trong}</button>
              : <span className="hs-m-o">{trong}</span>;
          })()}
          {st.daLuu}
        </li>
      </ol>
    </>}
  </div>;
}
