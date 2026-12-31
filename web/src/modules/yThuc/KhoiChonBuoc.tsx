import { Fragment, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { duLyDoBuoc, fmtBand } from '@shared/domain/index.ts';
import { dich, dichDu, t } from '@shared/i18n/index.ts';
import { api, invalidate } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { useSession } from '../../lib/session.tsx';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { useNgayHan } from '../../ui/hanNgan.ts';
import { BaoMucDau, useBaoDangSua } from '../../ui/KhungPanel.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { MoCaseTaiCho } from '../congViec/KhoiCasePa.tsx';
import { kemViecChinh, type MucVuaSinh } from '../congViec/khoVuaSinh.ts';
import { Dau, DongCase, KhoiTuyen, LOP, thuTuKn } from './KhoiTuyen.tsx';
import type { BuocDoi, BuocTuyen, Tuyen } from './kieu.ts';

type Nguoi = { id: number; ten: string | null };
type BuocChon = { kind: string; ten: string; /** Meeting: [người xếp lịch, người ghi kết quả]. */ nguoi: Nguoi[]; tich: boolean; /** Q9: máy bỏ tích sẵn, không cần lý do. */ thiGan: boolean };
/** Đợt 41b: `coO` false = Case đang có PA hoặc đang mở từ MT trước, luôn chạy. */
type KyNangChon = { caseId: number; ten: string; band: number | null; thieu: number | null; nguoi: Nguoi | null; trangThai: string; coO: boolean; coPa: boolean };
type DsChon = { updatedAt: string | null; buoc: BuocChon[]; kyNang: KyNangChon[]; duocChon: boolean; boThang: boolean };
/** Một dòng có ô tích: bước phối hợp (`b:{kind}`; Đổi bước: `b:{id}`) hoặc kỹ năng (`k:{caseId}`). */
type Muc = { khoa: string; ten: string; tichSan: boolean; /** Bỏ mà không cần lý do. */ mienLyDo: boolean };

/** Đợt 42a (khung v75 màn 5): tên bước ở khung chọn, "Meeting CX/GĐCN với HV (sau Mock)" xuống hai dòng nên ghi gọn. */
const tenBuoc = (ten: string): string => (/^Meeting CX\/GĐCN (?:với HV )?\(sau Mock\)/.test(ten) ? t('Meeting CX / GĐCN') : dich(ten));
/** Nháp ô tích và lý do bỏ — chung cho Chọn bước và Đổi bước. */
function useNhapTich(muc: Muc[], bat: boolean) {
  const [tich, setTich] = useState<Record<string, boolean>>({});
  const [chu, setChu] = useState<Record<string, string>>({});
  const [daBam, setDaBam] = useState(false);
  const goc = useId();
  const con = (m: Muc) => tich[m.khoa] ?? m.tichSan;
  const canLyDo = (m: Muc) => !con(m) && !m.mienLyDo;
  const chuCua = (m: Muc) => (chu[m.khoa] ?? '').trim();
  const thieu = muc.filter((m) => canLyDo(m) && !duLyDoBuoc(chuCua(m)));
  useBaoDangSua(bat && muc.some((m) => canLyDo(m) && !!chuCua(m)));
  return { goc, con, canLyDo, chu, chuCua, thieu, daBam, setDaBam,
    /** Thiếu lý do → đưa tới ô thiếu đầu tiên, trả true. */
    chan: () => { if (!thieu.length) return false; setDaBam(true); document.getElementById(`${goc}-${thieu[0].khoa}-ld`)?.focus(); return true; },
    xoa: () => { setTich({}); setChu({}); setDaBam(false); },
    doiTich: (m: Muc) => setTich((x) => ({ ...x, [m.khoa]: !con(m) })), doiChu: (m: Muc, v: string) => setChu((x) => ({ ...x, [m.khoa]: v })) };
}
type Nhap = ReturnType<typeof useNhapTich>;
const lamMoi = () => { invalidate('/tuyen'); invalidate('/my-work'); invalidate('/yeu-cau'); invalidate('/students'); invalidate('/cases'); };

/** Lần lưu gần nhất ở khung SOS (Mở tuyến hoặc Đổi bước): panel giữ MỘT mục cho cả hai, lần sau thay lần trước. */
export type VuaLuu = Omit<MucVuaSinh, 'ds'>;
type DatVua = (v: VuaLuu | null) => void;
/** Đợt 42e: Hoàn tác của Mở tuyến / Đổi bước nằm ở hàng đầu khung, cạnh các bước vừa chạy (thay thông báo nổi). */
const vuaLuu = (chu: string, r: { hoanTacGiay: number; choDuyet: boolean }, duong: string, onHet: () => void, toast: ReturnType<typeof useToast>, kyNang?: number[]): VuaLuu => ({ chu, onHet, kyNang,
  them: r.choDuyet ? t('Phần bỏ chờ Head duyệt') : undefined, het: Date.now() + r.hoanTacGiay * 1000, hoan: kemViecChinh(async () => {
    try { await api.post(duong); return true; } catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); return false; } finally { lamMoi(); }
  }) });

/**
 * N434, Đợt 41b (khung `thiet-ke/v75` màn 5): dữ liệu + nháp của việc "Chọn bước SOS". Nháp giữ ở panel (không ở khối) — tích lại, lưu lỗi, 409 hay Hoàn tác
 * thì ô tích và chữ còn nguyên trong lần mở panel đó. `id` = dòng chọn (`cha.viecChon`), null = lượt đã mở tuyến.
 */
export function useChonBuoc(id: number | null, setVua: DatVua) {
  const { data, error, reload } = useApi<DsChon>(id ? `/phoi-hop-sos/${id}/chon-buoc` : null, [id]);
  const [dang, setDang] = useState(false);
  const toast = useToast();
  const buoc = data?.buoc ?? [], kyNang = data?.kyNang ?? [];
  const mucBuoc = (b: BuocChon): Muc => ({ khoa: `b:${b.kind}`, ten: tenBuoc(b.ten), tichSan: b.tich, mienLyDo: b.thiGan });
  const mucKn = (k: KyNangChon): Muc => ({ khoa: `k:${k.caseId}`, ten: k.ten, tichSan: true, mienLyDo: false });
  const coO = kyNang.filter((k) => k.coO), muc = [...buoc.map(mucBuoc), ...coO.map(mucKn)];
  const [daMo, setDaMo] = useState(false);   // vừa mở tuyến: chữ đã lưu, đổi việc không hỏi; Hoàn tác (dòng chọn quay lại) thì hỏi như cũ
  useEffect(() => { if (!id) setDaMo(false); }, [id]);
  const n = useNhapTich(muc, !!id && !daMo), { con, chuCua } = n;
  const soChay = muc.filter(con).length + kyNang.length - coO.length;
  const moTuyen = async () => {
    if (!id || !data || !muc.length || dang || n.chan()) return;
    setDang(true);
    try {
      const r = await api.post<{ hoanTacGiay: number; choDuyet: boolean }>(`/phoi-hop-sos/${id}/mo-tuyen`, { updatedAt: data.updatedAt, buoc: buoc.map((b) => b.kind),
        bo: buoc.filter((b) => !con(mucBuoc(b))).map((b) => ({ kind: b.kind, lyDo: b.thiGan ? '' : chuCua(mucBuoc(b)) })),
        kyNang: kyNang.filter((k) => k.trangThai === 'cho').map((k) => k.caseId), boKyNang: coO.filter((k) => !con(mucKn(k))).map((k) => ({ caseId: k.caseId, lyDo: chuCua(mucKn(k)) })) });
      setVua(vuaLuu(t('Đã mở tuyến'), r, `/phoi-hop-sos/${id}/mo-tuyen/hoan-tac`, () => setVua(null), toast,
        kyNang.filter((k) => k.trangThai === 'cho' && (!k.coO || con(mucKn(k)))).map((k) => k.caseId)));
      n.setDaBam(false); setDaMo(true);
      lamMoi();
    } catch (e: any) {
      toast.push(e?.details?.veTam ? 'info' : 'error', e?.message ?? t('Không lưu được'));   // N541: việc vừa rút, không phải lưu hỏng
      reload(); invalidate('/tuyen');
    } finally { setDang(false); }
  };
  return { id, n, data, error, reload, buoc, kyNang, mucBuoc, mucKn, soChay, tong: buoc.length + kyNang.length, dang, moTuyen };
}
type C = ReturnType<typeof useChonBuoc>;

/** Chỗ còn thiếu ở chân panel. Thiếu lý do nút vẫn bấm được: đưa tới ô thiếu đầu tiên. */
function ChuThieu({ n }: { n: Nhap }) {
  const ngan = n.thieu.length > 0 && n.thieu.every((m) => n.chuCua(m)), ds = n.thieu.map((m) => m.ten).join(', '), con = n.thieu.length - 1;
  const chu = (x: string) => (!n.thieu.length ? '' : ngan ? t('Lý do cần từ 3 ký tự: {ds}', { ds: x }) : t('Còn thiếu lý do: {ds}', { ds: x }));
  return <span role="status" title={chu(ds)} className={`chon-thieu${n.daBam ? ' do' : ''}`}>{chu(`${n.thieu[0]?.ten}${con > 0 ? ` +${con}` : ''}`)}</span>;
}
/** Chân panel lúc chưa mở tuyến: chỗ còn thiếu, rồi nút. */
export function NutMoTuyen({ c }: { c: C }) {
  if (!c.data?.duocChon) return null;
  return <><ChuThieu n={c.n} />
    <button type="button" className="btn btn-primary" disabled={c.dang} onClick={() => void c.moTuyen()}>{c.dang ? t('Đang lưu…') : c.soChay || c.data.boThang ? t('Mở tuyến') : t('Gửi Head duyệt')}</button>
  </>;
}

/** Một dòng ô tích của tuyến SOS; bỏ tích → ô "Lý do bỏ" ngay dưới. `ly` = lý do đã lưu của phần đã bỏ. */
function DongTich({ n, m, ng, ct, khoa, ly }: { n: Nhap; m: Muc; ng: { ten: string | null; toi: boolean } | null; ct?: ReactNode; khoa: boolean; ly?: string | null }) {
  const o = `${n.goc}-${m.khoa}`, tich = n.con(m), chu = n.chu[m.khoa] ?? '', sai = n.daBam && n.thieu.some((x) => x.khoa === m.khoa), ten = ng && (ng.toi ? t('Bạn') : ng.ten);
  return <>
    <li className={`tb con chon-b${tich ? '' : ' tat'}`}>
      <label className="chon-o"><input type="checkbox" id={o} checked={tich} disabled={khoa} onChange={() => n.doiTich(m)} /></label>
      <label className="tb-ten" htmlFor={o}>{m.ten}</label>
      <span className="tb-ng">{ng?.toi ? <span className="ban">{ten}</span> : ten}</span><span className="tb-ct">{ct}</span>
      <span className="tb-phu2">{ten}{ten && ct ? ' · ' : ''}{ct}</span>
    </li>
    {n.canLyDo(m) && <li className="chon-ld">
      <input id={`${o}-ld`} autoFocus={!chu} className="field w-full" maxLength={200} value={chu} placeholder={t('Lý do bỏ')} aria-label={t('Lý do bỏ {ten}', { ten: m.ten })} aria-required disabled={khoa}
        aria-invalid={sai || undefined} onChange={(e) => n.doiChu(m, e.target.value)} />
    </li>}
    {!tich && ly && <li className="tb-ly chon-ly"><span>{ly}</span></li>}
  </>;
}

/** Khối Tuyến lúc chưa mở: mỗi bước, mỗi kỹ năng một ô tích; bỏ tích → ô "Lý do bỏ" ngay dưới dòng. Người chỉ xem: ô tích tắt. */
export function KhoiChonBuoc({ c, tuyen }: { c: C; tuyen: Tuyen }) {
  const toi = useSession().session?.user?.id;
  const moCase = useContext(MoCaseTaiCho);
  if (!c.data) return c.error ? <ErrorState message={c.error.message} hint={c.error.hint} status={c.error.status} onRetry={c.reload} /> : <Skeleton rows={4} />;
  const { duocChon } = c.data;
  const ten = (n: Nguoi | null | undefined) => (n ? (n.id === toi ? t('Bạn') : n.ten) : null);
  const dong = (m: Muc, ng: Nguoi | null | undefined, ct: ReactNode) => <DongTich key={m.khoa} n={c.n} m={m} ng={ng ? { ten: ng.id ? ng.ten : dichDu(ng.ten), toi: ng.id === toi } : null} ct={ct} khoa={!duocChon || c.dang} />;
  return <KhoiTuyen tuyen={tuyen} anCha chon={{
    thay: (b) => b.viec?.loai === 'phoi_hop' && b.viec.id === c.id,
    tien: <>{t('Chọn')} <b>{c.soChay}/{c.tong}</b></>,
    dong: <>
      <li className="nhom"><span>{t('Phối hợp')}</span></li>
      {c.buoc.map((b) => {
        const m = c.mucBuoc(b);
        return dong(m, b.nguoi[0], !c.n.con(m) && b.thiGan ? t('Thi thật trong 21 ngày') : b.nguoi[1]?.ten ? t('{ten} ghi kết quả', { ten: ten(b.nguoi[1])! }) : null);
      })}
      {c.kyNang.length > 0 && <li className="nhom"><span>{t('Kỹ năng cần PA')}</span></li>}
      {c.kyNang.map((k) => {
        if (k.coO) return dong(c.mucKn(k), k.nguoi, k.band != null && <span className="chon-diem"><b>{fmtBand(k.band)}</b>{k.thieu != null && <span className="text-late"> −{fmtBand(k.thieu)}</span>}</span>);
        const ct = k.coPa ? t('PA đang chạy') : t('Case đang mở');
        return <li key={k.caseId} className="tb con dang chon-chay"><Dau tt="dang" />
          <span className="tb-ten">{moCase ? <button type="button" className="tb-lk" onClick={() => moCase(k.caseId)} aria-label={t('Mở Case {kn} ›', { kn: k.ten })}>{k.ten}</button> : k.ten}</span>
          <span className="tb-ng">{k.nguoi?.id === toi ? <span className="ban">{t('Bạn')}</span> : k.nguoi?.ten}</span><span className="tb-ct">{ct}</span>
          <span className="tb-phu2">{[ten(k.nguoi), ct].filter(Boolean).join(' · ')}</span></li>;
      })}
    </>,
  }} />;
}

const cuaBuoc = (id: number) => (x: BuocTuyen) => x.khoa === `x${id}` || x.khoa.startsWith(`x${id}:`);
/**
 * Đợt 42a (khung v75 màn 5): "Đổi bước" của tuyến đã mở — nháp trên dữ liệu tuyến đã nạp, chưa lưu thì tuyến đang chạy giữ nguyên. Đang tích = đang chạy; tích lại phần đã bỏ
 * hoặc đang chờ Head = lấy lại. Phần người xem không đổi được (máy chủ `sua` / `khoiPhuc`) không có ô tích.
 */
export function useDoiBuoc(tuyen: Tuyen | null, setVua: DatVua) {
  const [mo, setMo] = useState<string | null>(null);
  const [dang, setDang] = useState(false);
  const toast = useToast();
  const ds = tuyen?.doiBuoc ?? [], bo = tuyen?.kyNangBo ?? [], cases = tuyen?.cha?.cases ?? [];
  const mucBuoc = (b: BuocDoi): Muc => ({ khoa: `b:${b.id}`, ten: tenBuoc(b.ten), tichSan: b.trangThai === 'mo', mienLyDo: b.trangThai !== 'mo' });
  const mucKn = (k: { caseId: number; ten: string }): Muc => ({ khoa: `k:${k.caseId}`, ten: k.ten, tichSan: false, mienLyDo: true });
  const coO = ds.filter((b) => b.sua), knO = bo.filter((k) => k.khoiPhuc), dangMo = !!tuyen?.doiBuoc && mo === tuyen.khoa;
  const n = useNhapTich([...coO.map(mucBuoc), ...knO.map(mucKn)], dangMo), { con } = n;
  const boMoi = coO.filter((b) => b.trangThai === 'mo' && !con(mucBuoc(b))), lai = [...coO.filter((b) => b.trangThai !== 'mo' && con(mucBuoc(b))).map((b) => ({ id: b.id })), ...knO.filter((k) => con(mucKn(k))).map((k) => ({ caseId: k.caseId }))];
  const dong = () => { n.xoa(); setMo(null); };
  const luu = async () => {
    if (dang || n.chan()) return;
    if (!boMoi.length && !lai.length) { dong(); return; }
    const duong = `/phoi-hop-sos/luot/${tuyen!.khoa}/doi-buoc`;
    setDang(true);
    try {
      const r = await api.post<{ hoanTacGiay: number; choDuyet: boolean }>(duong, { thay: ds.map((b) => ({ id: b.id, trangThai: b.trangThai })), bo: boMoi.map((b) => ({ id: b.id, lyDo: n.chuCua(mucBuoc(b)) })), lai });
      setVua(vuaLuu(t('Đã đổi bước'), r, `${duong}/hoan-tac`, () => setVua(null), toast));
      dong();
    } catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); } finally { setDang(false); lamMoi(); }
  };
  return { co: !!tuyen?.doiBuoc, dangMo, mo: () => setMo(tuyen!.khoa), dong, luu, dang, n, ds, bo, cases, mucBuoc, mucKn, guiHead: boMoi.some((b) => !b.thang),
    soChay: ds.filter((b) => (b.sua ? con(mucBuoc(b)) : b.trangThai === 'mo' || b.trangThai === 'xong')).length + cases.length + knO.filter((k) => con(mucKn(k))).length, tong: ds.length + cases.length + bo.length };
}
type D = ReturnType<typeof useDoiBuoc>;

/** Chân panel lúc đổi bước (nút trái "Không đổi" do panel vẽ). */
export function NutLuuDoiBuoc({ d }: { d: D }) {
  return <><ChuThieu n={d.n} />
    <button type="button" className="btn btn-primary" disabled={d.dang} onClick={() => void d.luu()}>{d.dang ? t('Đang lưu…') : d.guiHead ? t('Gửi Head duyệt') : t('Lưu')}</button></>;
}
/** ⋯ đầu panel: "Đổi bước". */
export function MucDoiBuoc({ d }: { d: D }) {
  const bao = useContext(BaoMucDau), co = d.co && !d.dangMo;
  const mo = useRef(d.mo); mo.current = d.mo;
  useEffect(() => {
    if (!bao || !co) return undefined;
    bao('doi-buoc', { key: 'doi-buoc', nhan: t('Đổi bước'), onChon: () => mo.current() });
    return () => bao('doi-buoc', null);
  }, [bao, co]);
  return null;
}

/** Khối Tuyến lúc đổi bước: bước đang mở, đã bỏ, đang chờ Head có ô tích; bước đã xong và Case đang chạy thì không. */
export function KhoiDoiBuoc({ d, tuyen }: { d: D; tuyen: Tuyen }) {
  const ngay = useNgayHan();
  const chuTt = (x: string) => (x === 'cho' ? t('Chờ Head duyệt bỏ') : x === 'bo' ? t('Đã bỏ') : null);
  const nguoi = (x: BuocTuyen | undefined) => (x && (x.laToi || x.nguoi) ? { ten: x.nguoi && dichDu(x.nguoi), toi: x.laToi } : null);
  const tinh = (khoa: string, tt: 'xong' | 'dang' | 'bo', ten: string, ng: ReturnType<typeof nguoi>, ct: string | null, luc: string | null, ly: string | null) => {
    const chuNg = ng && (ng.toi ? t('Bạn') : ng.ten);
    return <Fragment key={khoa}><li className={`tb con ${LOP[tt]}`}><Dau tt={tt} /><span className="tb-ten">{ten}</span><span className="tb-ng">{ng?.toi ? <span className="ban">{chuNg}</span> : chuNg}</span>
      <span className="tb-ct">{ct}</span><span className="tb-ngay">{luc && ngay(luc)}</span><span /><span className="tb-phu2">{[chuNg, ct].filter(Boolean).join(' · ')}</span></li>
      {ly && <li className="tb-ly"><span>{ly}</span></li>}</Fragment>;
  };
  return <KhoiTuyen tuyen={tuyen} anCha chon={{
    thay: (b) => d.ds.some((x) => cuaBuoc(x.id)(b) || (!!b.cha && cuaBuoc(x.id)({ ...b, khoa: b.cha }))),
    tien: <>{t('Chọn')} <b>{d.soChay}/{d.tong}</b></>,
    dong: <>
      <li className="nhom"><span>{t('Phối hợp')}</span></li>
      {d.ds.map((b) => {
        /* Lần "Chưa liên hệ được" (`:l`) không phải bước; họp có hai người: người xếp lịch, người ghi kết quả. */
        const hang = tuyen.buoc.filter((x) => cuaBuoc(b.id)(x) && !/:l\d+$/.test(x.khoa)), ng = nguoi(hang[0]), hai = hang.length > 1 ? nguoi(hang.at(-1)) : null, m = d.mucBuoc(b);
        if (!b.sua) return tinh(m.khoa, b.trangThai === 'xong' ? 'xong' : b.trangThai === 'mo' ? 'dang' : 'bo', m.ten, b.trangThai === 'xong' ? hai ?? ng : ng, chuTt(b.trangThai), b.trangThai === 'xong' ? hang.at(-1)?.ngay ?? null : null, b.lyDo);
        return <DongTich key={m.khoa} n={d.n} m={m} ng={ng} khoa={d.dang} ly={b.lyDo} ct={!d.n.con(m) ? chuTt(b.trangThai) : hai ? t('{ten} ghi kết quả', { ten: hai.toi ? t('Bạn') : hai.ten! }) : null} />;
      })}
      {d.cases.length + d.bo.length > 0 && <li className="nhom"><span>{t('Kỹ năng cần PA')}</span></li>}
      {[...d.cases].sort((a, b) => thuTuKn(a.kyNang) - thuTuKn(b.kyNang)).map((c) => <DongCase key={c.id} c={c} />)}
      {d.bo.map((k) => { const m = d.mucKn(k); return k.khoiPhuc ? <DongTich key={m.khoa} n={d.n} m={m} ng={null} khoa={d.dang} ly={k.lyDo} ct={d.n.con(m) ? null : chuTt(k.trangThai)} /> : tinh(m.khoa, 'bo', k.ten, null, chuTt(k.trangThai), null, k.lyDo); })}
    </>,
  }} />;
}
