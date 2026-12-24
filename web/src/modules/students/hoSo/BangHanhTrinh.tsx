import { useState, type ReactNode } from 'react';
import { bacDu, catLoTrinh, mondayOfDate, ngayNgan, NHAN_SAU_THI, TRANG_THAI_VP_LABEL, tuanLich, type DongYtCat } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { api, invalidate } from '../../../lib/api.ts';
import { useSession } from '../../../lib/session.tsx';
import { useApi } from '../../../lib/useApi.ts';
import { Bang, type CotBang } from '../../../ui/Bang.tsx';
import { IconGap } from '../../../ui/BieuTuong.tsx';
import { HopNeo } from '../../../ui/HopNeo.tsx';
import { useToast } from '../../../ui/Toast.tsx';
import { ErrorState, Skeleton } from '../../../ui/ui.tsx';
import type { SkillBoardRow } from '../../cases/SkillBoard.tsx';
import { ChiTietViPham, conXuLyDuoc } from '../../yThuc/ChiTietViPham.tsx';
import type { DongThoiGianYt, ViPhamV4, YThucHocVien } from '../../yThuc/kieu.ts';
import { usePanelYThuc } from '../../yThuc/panelYThuc.tsx';
import type { DongCacLoTrinh } from '../CacLoTrinh.tsx';
import { ChuongLop, type ChuongWeb } from '../ChuongLop.tsx';
import { dong, tinhCase, type CaseCard } from '../CotCaseHv.tsx';
import { OVERALL, type ChonKn, type ThiThatD } from './duLieuKn.ts';
import type { TrangThaiBuocTiep } from '../PanelBuocTiep.tsx';
import type { Moc } from './DuongToiTarget.tsx';
import { NhanXetLanDo, ODiem, diemLoTrinh, type LoTrinhHs, type LopQua, type LuotHs } from './oDiem.tsx';

type XuLy = Extract<DongThoiGianYt, { loai: 'xu-ly' }>;
type CaseR = CaseCard & { r: SkillBoardRow };
/** Vi phạm còn chờ một quyết định: chữ vàng. */
const CHO_YT = new Set(['moi', 'can_xu_ly', 'qua_han', 'cho_duyet']);

/**
 * HÀNH TRÌNH MỘT LỘ TRÌNH (N373 phần 5, mockup `thiet-ke/v57/ho-so-hv.html` `tabHt`): mỗi Mock Test một hàng, mới ở trên, Đầu vào dưới cùng. Bốn cụm cột: lần đo · điểm
 * từng kỹ năng · Case mở từ lần đó · Ý thức cho tới lần sau (`catLoTrinh`). Thi thật ở hàng sáng trên cùng kèm bước tiếp; vào lớp, chuyển lớp, tạm dừng là hàng mảnh.
 * Dựng từ hồ sơ đã nạp, mở tab không gọi máy chủ. Mỗi lúc một hàng mở: nhận xét của lần đo, hoặc một Case.
 */
export function BangHanhTrinh({ hv, tenLt, cy, attempts, rows, lopQua, loTrinhs, homNay, ketThuc, tamDung, yThuc, xemYt, khongXemCase, dongLt, buocTiep, nhapDiem, onNhapDiem, onTongKet, onBuocTiep, onMoCase, onDoi, thiODau, ketQuaMt, ketQuaThi }: {
  hv: { id: number; ten: string; lop?: string | null }; tenLt: string; cy: LoTrinhHs; attempts: LuotHs[]; rows: SkillBoardRow[]; lopQua: LopQua[]; loTrinhs: { id: number; startedAt: string | null; endedAt?: string | null }[];
  homNay: string; ketThuc: string | null; tamDung?: { tu: string; den: string | null }[];
  yThuc: YThucHocVien | null; /** Máy chủ quyết: không xem được Ý thức thì không có cột đó. */ xemYt: boolean; khongXemCase: boolean;
  /** Dòng của lộ trình này ở `/students/:id/lo-trinh` (đã đóng / đã thi mới có) · bước tiếp của hồ sơ. */ dongLt: DongCacLoTrinh | null; buocTiep: TrangThaiBuocTiep | null;
  nhapDiem: boolean; onNhapDiem: () => void; onTongKet?: () => void; onBuocTiep: () => void; onMoCase: (caseId: number) => void; onDoi: () => void;
  /** Đầu hồ sơ đã ghi Dự kiến thi (lớp thường) → bảng không nhắc lại. */ thiODau?: boolean;
  ketQuaMt: (a: any) => ReactNode; ketQuaThi: (th: ThiThatD) => ReactNode;
}) {
  const p = diemLoTrinh({ cy, attempts, rows, lopQua, loTrinhs, homNay, ketThuc });
  const { ratio, ds, moc, nay, tenKn } = p;
  const [mo, setMo] = useState<string | null>(null);
  const [vpMo, setVpMo] = useState<{ v: ViPhamV4; neo: HTMLElement } | null>(null);
  const toast = useToast();
  const toi = useSession().session?.user?.id ?? null;
  const { mo: moYt, panels } = usePanelYThuc({ onDone: onDoi, maLop: hv.lop });

  const co = (m: Moc) => m.v != null || !!m.rieng || ds.some((r) => p.o(r.category, m).v != null);
  const cases: CaseR[] = [...new Map(rows.flatMap((r) => r.cases.map((c) => [c.id, { ...c, r }] as const))).values()];
  const cat = catLoTrinh<CaseR, ViPhamV4, XuLy>({
    cycleId: cy.id, cases, viPham: yThuc?.viPham ?? [], xuLy: (yThuc?.dongThoiGian ?? []).filter((x): x is XuLy => x.loai === 'xu-ly'),
    moc: moc.filter((m) => m.loai !== 'thi' && m.iso <= homNay).map((m) => ({ khoa: m.khoa, iso: m.iso, attemptNo: p.luotCua(m)?.attemptNo, kind: p.luotCua(m)?.kind })),
  });

  const ks: ChonKn[] = [...((ratio ? ds.length > 1 : ds.length > 3) ? [OVERALL] : []), ...ds.map((r) => r.category)];
  const coO = ks[0] === OVERALL, nCuoi = xemYt ? 2 : 1, nc = ks.length + 1 + nCuoi, hai = ks.includes('writing1') && ks.includes('writing2');
  const cot: CotBang[] = [{ key: 'moc', nhan: ratio ? 'Test' : 'Mock Test', kieu: 'ten', rong: 190 },
    ...ks.map((k) => ({ key: k, nhan: k === OVERALL ? 'Overall' : tenKn(ds.find((r) => r.category === k)!), kieu: 'diem' as const, rong: k === OVERALL ? 104 : ks.length < 4 ? 120 : 80 })),
    { key: 'case', nhan: khongXemCase ? '' : 'Case', kieu: 'chu', linhHoat: true }, ...(xemYt ? [{ key: 'yt', nhan: t('Ý thức'), kieu: 'chu' as const, rong: 324 }] : [])];
  const lopK = (k: ChonKn) => `td k${k === OVERALL ? ' o' : ''}${k === ks[0] ? ' dau' : ''}${k === ks[ks.length - 1] ? ' cuoi' : ''}`;

  /* ---- các hàng, mới ở trên ---- */
  const vao = moc.find((m) => m.khoa === 'vao'), hang: Moc[] = [...moc.filter((m) => m !== vao)].reverse();
  hang.push(vao ?? { khoa: 'vao', loai: 'vao', v: null, ten: t('Đầu khoá'), nhan: '', gon: '', tuan: null, iso: '' });
  const thi = p.thNay, chuaThi = thi === 'khong' ? { ten: t('Thi thật'), phu: '', chu: t('Không thi') } : thi && !thiODau && !moc.some((m) => m.khoa === 'thi') ? { ten: t('Dự kiến thi'), phu: thi.nhan, chu: null } : null;
  const mtMoi = hang.find((m) => m.loai === 'mt' && co(m));

  /* ---- hàng mảnh: vào lớp, chuyển lớp, tạm dừng ---- */
  const lopDau = [...lopQua].filter((e) => e.startedAt !== e.endedAt).sort((a, b) => a.startedAt.localeCompare(b.startedAt) || a.id - b.id).find((e) => mondayOfDate(e.startedAt) >= p.tu && mondayOfDate(e.startedAt) <= p.den);
  const vaoLop = lopDau && !p.chuyen.some((x) => x.tuan === mondayOfDate(lopDau.startedAt)) ? [{ tuan: mondayOfDate(lopDau.startedAt), nhan: tuanLich(lopDau.startedAt, homNay), chu: t('Vào {lop}', { lop: lopDau.classCode }) }] : [];
  const suKien = [...vaoLop, ...p.chuyen.map((x) => ({ ...x, nhan: tuanLich(x.tuan, homNay) })),
    ...(tamDung ?? []).filter((x) => mondayOfDate(x.tu) >= p.tu && mondayOfDate(x.tu) <= p.den).map((x) => ({ tuan: mondayOfDate(x.tu), nhan: tuanLich(x.tu, homNay), chu: `${t('Tạm dừng')} ${tuanLich(x.tu, homNay)} – ${x.den ? tuanLich(x.den, homNay) : t('nay')}` }))]
    .sort((a, b) => b.tuan.localeCompare(a.tuan));
  /* Cùng tuần thì hàng sự kiện nằm trên lần đo, nhưng dưới lần thi thật (việc trong lộ trình đều xảy ra trước khi thi). */
  const khoaTuan = (m: Moc) => (m.iso ? mondayOfDate(m.iso) + (m.loai === 'thi' && m.khoa !== 'vao' ? '~' : '') : '');
  const hangLop = (sau: string, toi_: string) => suKien.filter((x) => x.tuan >= sau && x.tuan < toi_).map((x) => (
    <tr key={x.tuan + x.chu} className="ht-lop"><td className="td"><span className="hs-ht-ten"><i aria-hidden className="hs-g-chuyen" /><em>{x.nhan}</em></span></td><td className="td" colSpan={nc - 1}>{x.chu}</td></tr>));

  /* ---- từng ô ---- */
  const dau = (loai: Moc['loai'], rong: boolean) => <i aria-hidden className={`hs-dm hs-m-${loai}${rong ? ' rong' : ''}`} />;
  const oTen = (d: ReactNode, ten: ReactNode, phu: ReactNode, khoa: string | null) => {
    const trong = <>{d}<span><b>{ten}</b>{phu ? <em>{phu}</em> : null}</span></>;
    return <td className="td">{khoa ? <button type="button" className="hs-ht-ten" aria-expanded={mo === khoa} onClick={() => setMo(mo === khoa ? null : khoa)}>{trong}<IconGap mo={mo === khoa} /></button> : <span className="hs-ht-ten">{trong}</span>}</td>;
  };
  const oTrong = (chu: ReactNode) => <td className="td k dau cuoi" colSpan={ks.length}><em>{chu}</em></td>;
  const oDiem = (m: Moc) => ks.map((k) => {
    const x = p.o(k, m), chung = hai && (m.khoa === 'vao' ? p.o('writing1', m).phu != null : m.loai === 'thi');
    if (chung && k === 'writing2') return null;
    const giu = m.loai === 'thi' && x.phu != null, kem = x.duoi && m.loai === 'mt';
    return (
      <td key={k} className={`${lopK(k)}${chung && k === 'writing1' && ks[ks.length - 1] === 'writing2' ? ' cuoi' : ''}`} colSpan={chung && k === 'writing1' ? 2 : undefined}
        title={kem ? ratio ? t('Mức đạt {v}', { v: p.fmt(x.kv!) }) : t('Kỳ vọng {v}', { v: p.fmt(x.kv!) }) : giu ? t('Giữ điểm lần thi trước') : undefined}>
        {x.v == null ? <em>{x.khuyet}</em> : <ODiem p={p} ten={hv.ten} k={k} m={m} lop={kem ? 'kem' : giu ? 'giu' : ''} />}{k === OVERALL && x.phu && <em>{x.phu}</em>}
      </td>
    );
  });
  const oCase = (m: Moc) => {
    const cua = cat.get(m.khoa)?.cases ?? [];
    /* Mock Test mới nhất còn dưới kỳ vọng vì Case mở từ lần trước: nói rõ là đang làm, không để ô đỏ trông như chưa ai lo. */
    const dangLam = m === mtMoi ? cases.filter((c) => !dong(c) && !cua.some((x) => x.id === c.id) && c.openedOn && p.o(c.r.category, m).duoi) : [];
    return (
      <td className="td">
        {cua.map((c) => { const x = tinhCase(c, c.r, { attempts, ratio, homNay, toi }), khoa = `ca${c.id}`; return (
          <button key={c.id} type="button" className={`hs-ht-ca${dong(c) ? ' xong' : ''}`} aria-expanded={mo === khoa} onClick={() => setMo(mo === khoa ? null : khoa)}><span><b>{tenKn(c.r)}</b>{x.paHien || !dong(c) ? <em title={x.chuPa}>{x.chuPa}</em> : null}</span>{x.tt}<IconGap mo={mo === khoa} /></button>
        ); })}
        {dangLam.map((c) => <span key={c.id} className="hs-ht-tu">{t('{kn}: đang làm từ {tuan}', { kn: tenKn(c.r), tuan: tuanLich(c.openedOn!, homNay) })}</span>)}
      </td>
    );
  };
  const oYt = (m: Moc) => <td className="td">{(cat.get(m.khoa)?.yThuc ?? []).map((d) => dongYt(d))}</td>;
  const dongYt = ({ xuLy, viPham, ngay }: DongYtCat<ViPhamV4, XuLy>) => {
    const v = viPham[0], bac = xuLy ? bacDu(dich(xuLy.nhan)) : v.chiNhac ? t('Nhắc nhở') : dich(v.trangThai === 'qua_han' ? TRANG_THAI_VP_LABEL.qua_han : v.nhanTrangThai);
    return (
      <button key={xuLy ? `x${xuLy.id}` : `v${v.id}`} type="button" className="hs-ht-yt" aria-haspopup="dialog" onClick={(e) => (xuLy ? moYt({ loai: 'xem', id: xuLy.id }) : setVpMo({ v, neo: e.currentTarget }))}>
        <b className={xuLy ? /^WL/i.test(bac) ? 'nang' : '' : !v.chiNhac && CHO_YT.has(v.trangThai) ? 'cho' : 'nhe'}>{bac}</b><span>{viPham.map((x) => x.ten).join(', ')}</span><em>{ngayNgan(ngay)}</em>
      </button>
    );
  };

  /* ---- hàng mở: nhận xét của lần đo, hoặc một Case ---- */
  const hangMo = (m: Moc) => {
    const c = cat.get(m.khoa)?.cases.find((x) => mo === `ca${x.id}`);
    if (!c && mo !== m.khoa) return null;
    return <tr className="ht-mo"><td className="td" colSpan={nc}><div>{c ? caseMo(c) : <NhanXetLanDo p={p} ten={hv.ten} m={m} ketQuaMt={ketQuaMt} ketQuaThi={ketQuaThi} />}</div></td></tr>;
  };
  const caseMo = (c: CaseR) => {
    const x = tinhCase(c, c.r, { attempts, ratio, homNay, toi });
    const o = (ten: string, chinh: ReactNode, phu?: ReactNode) => <div><h4>{ten}</h4><p>{chinh}</p>{phu ? <p className="phu">{phu}</p> : null}</div>;
    return (
      <>
        <div className="hs-ht-ct">
          {o(t('Vì sao mở'), x.lyDo, x.d.mo ? <>{x.d.mo.ten}: {x.d.mo.chu}{x.d.mo.thieu && <u className="hs-kem">{x.d.mo.thieu}</u>}</> : null)}
          {o(t('Phương án'), x.chuPa, x.phuPa)}
          {x.d.mo && x.d.sau && o(t('Kết quả'), <>{x.d.mo.chu} → {x.d.sau.chu}{x.d.sau.thieu && <u className="hs-kem">{x.d.sau.thieu}</u>}</>, x.d.sau.ten)}
          {o(t('Người thực hiện'), x.nguoi ?? '–', dong(c) ? c.closedOn ? t('Đóng {tuan}', { tuan: tuanLich(c.closedOn, homNay) }) : null : x.chuHan)}
        </div>
        <button type="button" className="btn hs-nut" onClick={() => onMoCase(c.id)}>{t('Mở Case')}</button>
      </>
    );
  };

  /* ---- hàng Thi thật: điểm rồi bước tiếp ---- */
  const huyHen = async () => {
    try { await api.del(`/cycles/${cy.id}/buoc-tiep`); } catch (e: any) { toast.push('error', e.message); return; }
    ['/students', '/lo-trinh', '/my-work', '/hoc-vien-lop'].forEach((x) => invalidate(x)); onDoi();
  };
  const bt = buocTiep?.cycleId === cy.id ? buocTiep : dongLt?.buocTiep ?? null;
  const huong = dongLt?.huong ?? (bt?.chon ? NHAN_SAU_THI[bt.chon] : null);
  const oBuoc = (m: Moc | null) => {
    const th = m ? p.thiCua(m) : null, chinh = !m || m.khoa === 'thi', xong = thi === 'khong' || (th?.loai === 'kq');
    return (
      <td className="td" colSpan={nCuoi}><div className="hs-ht-buoc">
        {!coO && th?.diem.ovr != null && <span><b>{p.fmt(th.diem.ovr)}</b> Overall</span>}
        {chinh && !xong && nhapDiem && <button type="button" className="btn btn-primary hs-nut" onClick={onNhapDiem}>{t('Nhập điểm')}</button>}
        {chinh && xong && (bt?.hen ? <><span>{t('Bước tiếp')} <b>{huong ? dich(huong) : t('Lộ trình mới')}</b>, {t('hẹn {tuan}', { tuan: tuanLich(bt.hen, homNay) })}</span>{bt.coTheChon && <button type="button" className="hs-nut-chu" onClick={() => void huyHen()}>{t('Huỷ hẹn')}</button>}</>
          : bt?.chon || (!bt && huong && !dongLt?.dangHoc) ? <><span>{t('Bước tiếp')} <b>{huong ? dich(huong) : ''}</b></span>{bt?.kqDaDoi && <button type="button" className="hs-nut-chu" onClick={onBuocTiep}>{t('Kết quả đã đổi — xem lại bước tiếp?')}</button>}</>
            : bt?.coTheChon ? <button type="button" className="btn btn-primary hs-nut" onClick={onBuocTiep}>{t('Chọn bước tiếp')}</button>
              : bt ? <span>{bt.luuTru ? t('HV đang trong Lưu trữ') : bt.nguoiChon ? t('Chờ {ten} chọn bước tiếp', { ten: bt.nguoiChon }) : t('Chờ chọn bước tiếp')}</span> : null)}
      </div></td>
    );
  };

  return (
    <section className="card hs-the">
      <div className="hs-the-dau">
        <h2>{t('Hành trình')}</h2><span>{tenLt}</span>
        <span className="hs-chu-giai"><span><i aria-hidden className="hs-o-kem" />{ratio ? t('Dưới mức đạt') : t('Dưới kỳ vọng')}</span></span>
        {onTongKet && <span className="hs-the-nut"><button type="button" className="btn hs-nut" onClick={onTongKet}>{t('Tổng kết')}</button></span>}
      </div>
      <div className={`hs-ht${coO ? ' co-o' : ''}${ks.length < 4 ? ' it' : ''}`}>
        <Bang ten={t('Hành trình')} khung={false} the375={false} cot={cot} hang={hang} khoa={(m) => m.khoa} hangRieng={(m) => {
          const i = hang.indexOf(m), truoc = hang[i + 1], c = co(m), laThi = m.loai === 'thi' && m.khoa !== 'vao', a = p.luotCua(m), o = cat.get(m.khoa);
          const boQua = m === hang[hang.length - 1] && !vao && !o;
          return (
            <>
              {i === 0 && chuaThi && <tr className={chuaThi.chu ? 'ht-thi' : 'ht-dk'}>{oTen(dau(chuaThi.chu ? 'thi' : 'mt', !chuaThi.chu), chuaThi.ten, chuaThi.phu, null)}{chuaThi.chu ? <>{oTrong(chuaThi.chu)}{oBuoc(null)}</>
                : <>{coO && <td className="td k o dau" />}<td className={`td k cuoi${coO ? '' : ' dau'}`} colSpan={ks.length - (coO ? 1 : 0)} /><td className="td" />{xemYt && <td className="td" />}</>}</tr>}
              {i === 0 && hangLop(khoaTuan(m) || p.tu, '9999')}
              {!boQua && <tr className={laThi ? 'ht-thi' : ''}>
                {oTen(dau(m.loai, !c), m.khoa === 'vao' && m.loai === 'thi' ? t('Thi thật trước') : m.ten, m.tuan, a && c ? m.khoa : null)}
                {c ? oDiem(m) : oTrong(!vao && m.khoa === 'vao' ? '' : m.iso > nay ? t('Chưa thi') : m.cho ?? t('Chưa có điểm'))}
                {laThi ? oBuoc(m) : <>{oCase(m)}{xemYt && oYt(m)}</>}
              </tr>}
              {!laThi && hangMo(m)}
              {truoc && hangLop(khoaTuan(truoc) || p.tu, khoaTuan(m) || '9999')}
            </>
          );
        }} />
      </div>
      {panels}
      {vpMo && (
        <HopNeo neo={{ current: vpMo.neo }} nhan={t('Chi tiết vi phạm')} onNgoai={() => setVpMo(null)}>
          <div className="grid gap-0.5"><b className="text-sm font-bold text-[color:var(--text)]">{vpMo.v.ten}</b><span className="text-xs text-dim">{[ngayNgan(vpMo.v.occurredOn), vpMo.v.reportedByName].filter(Boolean).join(' · ')}</span></div>
          <ChiTietViPham violationId={vpMo.v.id} chiXem={yThuc?.chiXem} onSua={(v) => { setVpMo(null); moYt({ loai: 'sua', v, studentName: hv.ten }); }} onDaXoa={() => { setVpMo(null); onDoi(); }} onMoXuLy={(id) => { setVpMo(null); moYt({ loai: 'xem', id }); }}
            onXuLy={yThuc?.canManage && conXuLyDuoc(yThuc.dongThoiGian, vpMo.v.id) ? () => { setVpMo(null); moYt({ loai: 'xu-ly', studentId: vpMo.v.studentId, tick: [vpMo.v.id] }); } : undefined} />
        </HopNeo>
      )}
    </section>
  );
}

/** LỚP ĐÃ HỌC: phần gập dưới bảng, dùng lại nguyên `ChuongLop` (bàn giao, hồ sơ lớp, vì sao sang lớp sau). Mở ra mới gọi máy chủ. Bấm một lớp = xem lộ trình của lớp đó. */
export function LopDaHoc({ studentId, onChon }: { studentId: number; onChon: (c: ChuongWeb) => void }) {
  const [mo, setMo] = useState(false);
  const { data, loading, error, reload } = useApi<{ chuong?: ChuongWeb[]; lapLai?: { kyNang: string; lop: string[] }[]; homNay: string }>(mo ? `/students/${studentId}/hanh-trinh` : null, [studentId, mo]);
  return (
    <section className="card hs-the hs-the-gap">
      <h2><button type="button" aria-expanded={mo} onClick={() => setMo(!mo)}>{t('Lớp đã học')}<IconGap mo={mo} /></button></h2>
      {mo && (error ? <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /> : loading || !data ? <Skeleton rows={3} />
        : <ChuongLop chuong={data.chuong ?? []} lapLai={data.lapLai ?? []} homNay={data.homNay} onChon={onChon} />)}
    </section>
  );
}
