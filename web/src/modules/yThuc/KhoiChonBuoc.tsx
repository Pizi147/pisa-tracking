import { Fragment, useContext, useId, useState, type ReactNode } from 'react';
import { duLyDoBuoc, fmtBand } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { api, invalidate } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { useSession } from '../../lib/session.tsx';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { useBaoDangSua } from '../../ui/KhungPanel.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { MoCaseTaiCho } from '../congViec/KhoiCasePa.tsx';
import { Dau, KhoiTuyen } from './KhoiTuyen.tsx';
import type { Tuyen } from './kieu.ts';

type Nguoi = { id: number; ten: string | null };
type BuocChon = { kind: string; ten: string; /** Meeting: [người xếp lịch, người ghi kết quả]. */ nguoi: Nguoi[]; tich: boolean; /** Q9: máy bỏ tích sẵn, không cần lý do. */ thiGan: boolean };
/** Đợt 41b: `coO` false = Case đang có PA hoặc đang mở từ MT trước, luôn chạy. */
type KyNangChon = { caseId: number; ten: string; band: number | null; thieu: number | null; nguoi: Nguoi | null; trangThai: string; coO: boolean; coPa: boolean };
type DsChon = { updatedAt: string | null; buoc: BuocChon[]; kyNang: KyNangChon[]; duocChon: boolean; boThang: boolean };
/** Một dòng có ô tích: bước phối hợp (`b:{kind}`) hoặc kỹ năng (`k:{caseId}`). */
type Muc = { khoa: string; ten: string; tichSan: boolean; /** Bỏ mà không cần lý do. */ mienLyDo: boolean };

/**
 * N434, Đợt 41b (khung `thiet-ke/v75` màn 5): dữ liệu + nháp của việc "Chọn bước SOS". Nháp giữ ở panel (không ở khối) — tích lại, lưu lỗi, 409 hay Hoàn tác
 * thì ô tích và chữ còn nguyên trong lần mở panel đó. `id` = dòng chọn (`cha.viecChon`), null = lượt đã mở tuyến.
 */
export function useChonBuoc(id: number | null) {
  const { data, error, reload } = useApi<DsChon>(id ? `/phoi-hop-sos/${id}/chon-buoc` : null, [id]);
  const [tich, setTich] = useState<Record<string, boolean>>({});
  const [chu, setChu] = useState<Record<string, string>>({});
  const [dang, setDang] = useState(false);
  const [daBam, setDaBam] = useState(false);
  const goc = useId();
  const toast = useToast();
  const buoc = data?.buoc ?? [], kyNang = data?.kyNang ?? [];
  const mucBuoc = (b: BuocChon): Muc => ({ khoa: `b:${b.kind}`, ten: dich(b.ten), tichSan: b.tich, mienLyDo: b.thiGan });
  const mucKn = (k: KyNangChon): Muc => ({ khoa: `k:${k.caseId}`, ten: k.ten, tichSan: true, mienLyDo: false });
  const coO = kyNang.filter((k) => k.coO), muc = [...buoc.map(mucBuoc), ...coO.map(mucKn)];
  const con = (m: Muc) => tich[m.khoa] ?? m.tichSan;
  const canLyDo = (m: Muc) => !con(m) && !m.mienLyDo;
  const chuCua = (m: Muc) => (chu[m.khoa] ?? '').trim();
  const thieu = muc.filter((m) => canLyDo(m) && !duLyDoBuoc(chuCua(m)));
  const soChay = muc.filter(con).length + kyNang.length - coO.length;
  useBaoDangSua(!!id && muc.some((m) => canLyDo(m) && !!chuCua(m)));
  const lamMoi = () => { invalidate('/tuyen'); invalidate('/my-work'); invalidate('/yeu-cau'); invalidate('/students'); invalidate('/cases'); };
  const moTuyen = async () => {
    if (!id || !data || !muc.length || dang) return;
    if (thieu.length) { setDaBam(true); document.getElementById(`${goc}-${thieu[0].khoa}-ld`)?.focus(); return; }
    setDang(true);
    try {
      const r = await api.post<{ hoanTacGiay: number; choDuyet: boolean }>(`/phoi-hop-sos/${id}/mo-tuyen`, { updatedAt: data.updatedAt, buoc: buoc.map((b) => b.kind),
        bo: buoc.filter((b) => !con(mucBuoc(b))).map((b) => ({ kind: b.kind, lyDo: b.thiGan ? '' : chuCua(mucBuoc(b)) })),
        kyNang: kyNang.filter((k) => k.trangThai === 'cho').map((k) => k.caseId), boKyNang: coO.filter((k) => !con(mucKn(k))).map((k) => ({ caseId: k.caseId, lyDo: chuCua(mucKn(k)) })) });
      toast.hoanTac(r.choDuyet ? t('Đã mở tuyến, gửi Head duyệt phần bỏ') : t('Đã mở tuyến'), () => void api.post(`/phoi-hop-sos/${id}/mo-tuyen/hoan-tac`).then(lamMoi, (e: any) => { toast.push('error', e?.message ?? t('Không lưu được')); lamMoi(); }),
        { key: `mo-tuyen:${id}`, ms: r.hoanTacGiay * 1000 });
      setDaBam(false);
      lamMoi();
    } catch (e: any) {
      toast.push('error', e?.message ?? t('Không lưu được'));
      reload(); invalidate('/tuyen');
    } finally { setDang(false); }
  };
  return { id, goc, data, error, reload, buoc, kyNang, mucBuoc, mucKn, con, canLyDo, chu, chuCua, thieu, soChay, tong: buoc.length + kyNang.length, dang, daBam, moTuyen,
    doiTich: (m: Muc) => setTich((x) => ({ ...x, [m.khoa]: !con(m) })), doiChu: (m: Muc, v: string) => setChu((x) => ({ ...x, [m.khoa]: v })) };
}
type C = ReturnType<typeof useChonBuoc>;

/** Chân panel lúc chưa mở tuyến: chỗ còn thiếu, rồi nút. Thiếu lý do nút vẫn bấm được: đưa tới ô thiếu đầu tiên. */
export function NutMoTuyen({ c }: { c: C }) {
  if (!c.data?.duocChon) return null;
  const ngan = c.thieu.length > 0 && c.thieu.every((m) => c.chuCua(m)), ds = c.thieu.map((m) => m.ten).join(', '), con = c.thieu.length - 1;
  const chu = (x: string) => (!c.thieu.length ? '' : ngan ? t('Lý do cần từ 3 ký tự: {ds}', { ds: x }) : t('Còn thiếu lý do: {ds}', { ds: x }));
  return <>
    <span role="status" title={chu(ds)} className={`chon-thieu${c.daBam ? ' do' : ''}`}>{chu(`${c.thieu[0]?.ten}${con > 0 ? ` +${con}` : ''}`)}</span>
    <button type="button" className="btn btn-primary" disabled={c.dang} onClick={() => void c.moTuyen()}>{c.dang ? t('Đang lưu…') : c.soChay || c.data.boThang ? t('Mở tuyến') : t('Gửi Head duyệt')}</button>
  </>;
}

/** Khối Tuyến lúc chưa mở: mỗi bước, mỗi kỹ năng một ô tích; bỏ tích → ô "Lý do bỏ" ngay dưới dòng. Người chỉ xem: ô tích tắt. */
export function KhoiChonBuoc({ c, tuyen }: { c: C; tuyen: Tuyen }) {
  const toi = useSession().session?.user?.id;
  const moCase = useContext(MoCaseTaiCho);
  if (!c.data) return c.error ? <ErrorState message={c.error.message} hint={c.error.hint} status={c.error.status} onRetry={c.reload} /> : <Skeleton rows={4} />;
  const { duocChon } = c.data;
  const ten = (n: Nguoi | null | undefined) => (n ? (n.id === toi ? t('Bạn') : n.ten) : null);
  const dong = (m: Muc, ng: Nguoi | null | undefined, ct: ReactNode) => {
    const o = `${c.goc}-${m.khoa}`, tich = c.con(m), chu = c.chu[m.khoa] ?? '', sai = c.daBam && c.thieu.some((x) => x.khoa === m.khoa);
    return <Fragment key={m.khoa}>
      <li className={`tb con chon-b${tich ? '' : ' tat'}`}>
        <label className="chon-o"><input type="checkbox" id={o} checked={tich} disabled={!duocChon || c.dang} onChange={() => c.doiTich(m)} /></label>
        <label className="tb-ten" htmlFor={o}>{m.ten}</label>
        <span className="tb-ng">{ng?.id === toi && ng ? <span className="ban">{ten(ng)}</span> : ten(ng)}</span><span className="tb-ct">{ct}</span>
        <span className="tb-phu2">{ten(ng)}{ng && ct ? ' · ' : ''}{ct}</span>
      </li>
      {duocChon && c.canLyDo(m) && <li className="chon-ld">
        <input id={`${o}-ld`} autoFocus={!chu} className="field w-full" maxLength={200} value={chu} placeholder={t('Lý do bỏ')} aria-label={t('Lý do bỏ {ten}', { ten: m.ten })} aria-required disabled={c.dang}
          aria-invalid={sai || undefined} onChange={(e) => c.doiChu(m, e.target.value)} />
      </li>}
    </Fragment>;
  };
  return <KhoiTuyen tuyen={tuyen} anCha anCase chon={{
    id: c.id!,
    tien: <>{t('Chọn')} <b>{c.soChay}/{c.tong}</b></>,
    dong: <>
      <li className="nhom"><span>{t('Phối hợp')}</span></li>
      {c.buoc.map((b) => {
        const m = c.mucBuoc(b);
        return dong(m, b.nguoi[0], !c.con(m) && b.thiGan ? t('Thi thật trong 21 ngày') : b.nguoi[1]?.ten ? t('{ten} ghi kết quả', { ten: ten(b.nguoi[1])! }) : null);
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
