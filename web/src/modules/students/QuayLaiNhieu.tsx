import { useEffect, useRef, useState } from 'react';
import { api } from '../../lib/api.ts';
import { Modal } from '../../ui/Drawer.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { kemGiao, useHopGiaoViec } from '../../ui/HopGiaoViec.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { gopViecSeGiao, tuanLich } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { useViecVuaSinh } from '../congViec/khoVuaSinh.ts';
import { NHAN_CACH, OQuayLai, lamMoi } from './QuayLaiHoc.tsx';
import { docNhieu, gopThongTin, hoanTacNhieu, luaChonDau, luuNhieu, tinhQuayLai, type LuaChon, type ThongTin } from './quayLaiLo.ts';

type Em = { id: number; ten: string };

/**
 * Quay lại học · n HV (Đợt 65d câu 4): cùng các ô của hộp một HV, áp cho cả nhóm; bấm một HV thì đổi riêng ngay dưới dòng đó.
 * HV không làm được ghi lý do tại dòng, các HV khác vẫn lưu. Một lượt lưu, một Hoàn tác; HV lưu hỏng ở lại hộp để sửa.
 */
export function HopQuayLaiNhieu({ ems, an, onClose, onXong, onHoanTac, onMotHv }: {
  ems: Em[]; /** Đang mở hộp một HV: hộp này ẩn, giữ nguyên mọi ô đã chọn. */ an: boolean; onClose: () => void; /** Các HV vừa lưu xong. */ onXong: (ids: number[]) => void; onHoanTac: () => void;
  /** HV chờ chọn Bước tiếp: làm ở hộp một HV. */ onMotHv: (em: Em) => void;
}) {
  const { homNay } = useNgayNghiepVu();
  const toast = useToast(), moVuaSinh = useViecVuaSinh(), hop = useHopGiaoViec();
  const [roi, setRoi] = useState<number[]>([]);
  const con = ems.filter((e) => !roi.includes(e.id));
  const [tt, setTt] = useState<Record<number, ThongTin> | null>(null);
  const [nhom, setNhom] = useState<ThongTin | null>(null);
  const [v, setV] = useState<LuaChon | null>(null);
  const [rieng, setRieng] = useState<Record<number, LuaChon>>({});
  const [mo, setMo] = useState<number | null>(null);
  const [hong, setHong] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState(false);
  const dang = useRef(false);   // bấm hai lần liền tay: state chưa kịp vẽ lại
  useEffect(() => {
    let bo = false;
    void docNhieu(ems.map((e) => e.id), api).then((d) => { if (bo) return; const n = gopThongTin(ems.map((e) => d[e.id])); setTt(d); setNhom(n); setV(luaChonDau(n)); });
    return () => { bo = true; };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps -- hộp đọc một lần khi mở

  const dong = !tt || !v ? [] : con.map((e) => ({ e, tt: tt[e.id], k: tinhQuayLai(tt[e.id], rieng[e.id] ?? v, homNay) }));
  const duoc = dong.filter((d) => !d.k.loi);
  const doiNhom = (x: Partial<LuaChon>) => { setV((c) => ({ ...c!, ...x })); setHong({}); };
  const doiRieng = (id: number, x: Partial<LuaChon> | null) => {
    setRieng(({ [id]: cu, ...r }) => (x ? { ...r, [id]: { ...(cu ?? v!), ...x } } : r));
    setHong(({ [id]: _, ...h }) => h);
  };

  const luu = async (giao?: boolean) => {
    if (dang.current || !duoc.length) return;
    const viec = gopViecSeGiao(duoc.flatMap((d) => d.k.viec));
    if (viec.length && giao === undefined) {
      hop.mo({ tieuDe: t('Quay lại học và giao {n} việc', { n: viec.length }), viec, chi: t('Chỉ lưu'), chinh: t('Lưu và giao việc'), luu });
      return;
    }
    dang.current = true; setBusy(true); setHong({});
    try {
      const kq = await luuNhieu(duoc.map((d) => ({ id: d.e.id, body: d.k.body })), api, giao === false ? { taoViec: false } : {});
      const xong = kq.filter((k) => k.xong), ids = xong.map((k) => k.id), het = xong.length === con.length;
      setHong(Object.fromEntries(kq.filter((k) => k.loi).map((k) => [k.id, k.loi!])));
      if (!xong.length) return;
      setRoi((r) => [...r, ...ids]); setMo(null);
      lamMoi(); onXong(ids); if (het) onClose();
      const hoan = async () => {
        const r = await hoanTacNhieu(xong, api);
        lamMoi(); onHoanTac();
        if (r.ok) toast.push('ok', r.ok === xong.length ? t('Đã hoàn tác') : t('Đã hoàn tác {ok}/{n}', { ok: r.ok, n: xong.length }));
        if (r.loi) toast.push('error', dich(r.loi));
        return !r.loi;
      };
      const n = giao ? viec.length : 0, them = xong.every((k) => k.hen) ? t('Đã hẹn {n} HV quay lại học', { n: xong.length }) : t('Đã cho {n} HV quay lại học', { n: xong.length }), chu = kemGiao(them, n);
      /* Còn HV chưa xong thì hộp ở lại: không mở khung việc đè lên. */
      if (!het || !moVuaSinh(xong.flatMap((k) => k.viecSinh ?? []), { chu, them, so: n, hoan })) toast.hoanTac(chu, () => void hoan(), { key: `quay-lai-nhieu:${ids.join(',')}` });
    } finally { dang.current = false; setBusy(false); }
  };

  const hen = duoc.length > 0 && duoc.every((d) => !d.k.ngay);
  return (<>
    <Modal open={!an} onClose={busy || hop.hop ? () => {} : onClose} width="max-w-4xl" title={t('Quay lại học · {n} HV', { n: con.length })}
      footer={<>
        {busy && <span className="mr-auto text-[13px] font-semibold text-[color:var(--accent)]" role="status">{t('Đang lưu…')}</span>}
        <button type="button" className="btn" onClick={onClose} disabled={busy}>{t('Đóng')}</button>
        <button type="button" className="btn btn-primary" onClick={() => void luu()} disabled={busy || !duoc.length}>
          {Object.keys(hong).length ? t('Thử lại') : hen ? t('Hẹn quay lại') : t('Quay lại học')}{duoc.length ? ` · ${duoc.length}` : ''}
        </button>
      </>}>
      {!nhom || !v ? <p className="m-0 text-sm text-slate-400" role="status">{t('Đang tải…')}</p> : (
        <div className="grid grid-cols-[320px_minmax(0,1fr)] items-start gap-6">
          <section className="space-y-4" aria-label={t('Cả nhóm')}>
            <h3 className="m-0 text-sm font-bold text-slate-100">{t('Cả nhóm')}</h3>
            <OQuayLai tt={nhom} v={v} doi={doiNhom} busy={busy} daBam={false} khoa="ql-nhom" />
          </section>
          <section aria-label={t('Từng HV')}>
            <h3 className="m-0 mb-2 text-sm font-bold text-slate-100">{t('Từng HV')}</h3>
            <ul className="m-0 list-none border-t border-[color:var(--line)] p-0">
              {dong.map(({ e, tt: x, k }) => {
                const loi = hong[e.id] ?? k.loi, r = rieng[e.id], bt = x.duoc && x.cycleId, doiDuoc = x.duoc && !x.cycleId;
                const than = (<>
                  <span className="flex items-baseline justify-between gap-3">
                    <b className="min-w-0 truncate text-sm text-slate-100">{e.ten}</b>
                    {bt ? <span className="shrink-0 text-[13px] font-semibold text-[color:var(--accent)]">{t('Bước tiếp')} ›</span>
                      : doiDuoc && <span className="shrink-0 text-[13px] text-slate-300">{[k.theoLenh ?? k.tenLop, t(NHAN_CACH[(r ?? v).cach]), tuanLich(k.tuan, homNay)].filter(Boolean).join(' · ')}</span>}
                  </span>
                  {x.lopCu?.daKetThuc && !x.cycleId && <span className="mt-0.5 block text-[13px] text-slate-400">{t('{lop} đã kết thúc', { lop: x.lopCu.code })}</span>}
                  {loi && <span className="mt-0.5 block text-[13px] text-late" role={hong[e.id] ? 'alert' : undefined}>{dich(loi)}</span>}
                  {x.hen && !loi && <span className="mt-0.5 block text-[13px] text-slate-400">{t('Đang hẹn {tuan}', { tuan: tuanLich(x.hen.tuan, homNay) })}</span>}
                </>);
                return (
                  <li key={e.id} className="border-b border-[color:var(--line)]">
                    {doiDuoc || bt
                      ? <button type="button" className="bam block w-full rounded py-2.5 text-left" disabled={busy} aria-expanded={bt ? undefined : mo === e.id}
                          onClick={() => (bt ? onMotHv(e) : setMo(mo === e.id ? null : e.id))}>{than}</button>
                      : <div className="py-2.5">{than}</div>}
                    {doiDuoc && mo === e.id && (
                      <div className="space-y-4 pb-4 pt-1">
                        <OQuayLai tt={x} v={r ?? v} doi={(d) => doiRieng(e.id, d)} busy={busy} daBam khoa={`ql-${e.id}`} />
                        {r && <button type="button" className="btn btn-sm" disabled={busy} onClick={() => doiRieng(e.id, null)}>{t('Theo cả nhóm')}</button>}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      )}
    </Modal>
    {hop.hop}
  </>);
}
