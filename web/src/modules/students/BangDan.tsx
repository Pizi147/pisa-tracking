import './luoiHv.css';
import { useMemo, useRef, useState } from 'react';
import { boDauNgay, CAU_DAN_QUA_LON, coDongTieuDe, danQuaLon, docBang, doanCot, ghiKieuNgay, khopBang, tachBang, TOI_DA_COT_DAN, TOI_DA_DONG_DAN, type BoiCanhDan, type CotDoan, type HvDan, type KhopDan } from '@shared/domain/danBang.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { KhungPanel } from '../../ui/KhungPanel.tsx';
import { useToast } from '../../ui/Toast.tsx';

/** Vùng dán đang chọn cột. `tu` = HV bắt đầu khi không có cột Họ và tên, `gan` = dòng ghép tay (chỉ số dòng dán → HV hoặc dòng mới). */
export type VungDan = { text: string; raw: string[][]; tieuDe: boolean; cot: CotDoan[]; tai: string | null; tu: number; gan: Record<number, number | 'moi'> };
type Truoc = (string | null)[] | null;

/** Có tab hoặc xuống dòng (trừ xuống dòng cuối: Excel luôn thêm khi chép MỘT ô) thì là vùng nhiều ô, mở bảng chọn cột; một ô thì dán như gõ, trừ ô ngày
 *  Excel ghi tháng trước: gõ thẳng vào thì thành ngày khác. */
export const nhieuO = (text: string) => boDauNgay(text.trim()) !== text.trim() || /[\t\n]/.test(text.replace(/\r/g, '').replace(/\n+$/, ''));
/** Chữ của lần dán, kèm dấu kiểu ngày đọc từ HTML Excel gửi cùng (3/5/2010 là tháng 3 hay tháng 5). */
export const chuDan = (e: { clipboardData: Pick<DataTransfer, 'getData'> }) => ghiKieuNgay(e.clipboardData.getData('text/plain'), e.clipboardData.getData('text/html'));
/** Chữ đang gõ dở trong ô vừa dán vào: chốt trước khi lưới nhường chỗ cho bảng dán (ô bị gỡ thì không có blur). */
export const chotODangGo = (e: { target: unknown }) => (e.target as HTMLElement).blur?.();
/** Vùng dán → bảng chọn cột; chuỗi = câu lỗi. `text` lấy qua `chuDan`. */
export function moVungDan(text: string, bc: BoiCanhDan, o: { tai?: string | null; tu?: number; soHv: number; truoc?: Truoc }): VungDan | string {
  const raw = tachBang(text), tu = o.tu ?? 0;
  if (!raw.length) return t('Không đọc được dòng nào từ nội dung đã dán.');
  if (danQuaLon(raw)) return dich(CAU_DAN_QUA_LON, { dong: TOI_DA_DONG_DAN, cot: TOI_DA_COT_DAN });
  const tieuDe = coDongTieuDe(raw, o.soHv - tu, o.tai);
  return { text, raw, tieuDe, cot: doanCot(raw, tieuDe, bc, { tai: o.tai, truoc: o.truoc }), tai: o.tai ?? null, tu, gan: {} };
}

/**
 * Đợt 77d (N587 ý 1): DÁN BẢNG TỪ EXCEL, dùng chung cho Thêm HV và Sửa cả lớp. Mỗi cột MỘT ô chọn ở đầu (gợi ý sẵn, không chắc thì vàng, "Bỏ qua" được),
 * chữ dán ngay dưới, dòng không khớp gom một chỗ. Bấm "Dán" mới vào lưới; Esc / Thôi dán về lưới, lưới nguyên như cũ.
 */
export function BangDan({ ve, lop, bc, vung, hv, so, truoc, doi, onDan, onThoi }: {
  /** Tên panel phía sau. */ ve: string; lop?: string | null;
  bc: BoiCanhDan; vung: VungDan; doi: (v: VungDan) => void; truoc?: Truoc;
  /** HV / dòng đang có trong lưới, đúng thứ tự lưới. */ hv: readonly HvDan[];
  /** So ô dán với ô đang có: `cu` = chữ đang có, `khoa` = lý do không dán được vào HV này. */
  so: (id: number, key: string, v: string) => { cu: string; khac: boolean; khoa?: string | null };
  onDan: (khop: KhopDan[], soCot: number, soHv: number) => Promise<void>; onThoi: () => void;
}) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const them = bc.luoi === 'them', { raw, tieuDe, cot, tu, gan } = vung, fs = useMemo(() => cot.map((c) => c.f), [cot]);
  const o = useMemo(() => docBang(raw, tieuDe, fs, bc), [raw, tieuDe, fs, bc]);
  const khop = useMemo(() => khopBang(raw, tieuDe, fs, bc, hv, tu, gan), [raw, tieuDe, fs, bc, hv, tu, gan]);
  const dong = raw.slice(tieuDe ? 1 : 0).map((d) => d.map(boDauNgay)), jTen = fs.indexOf('fullName'), coTen = jTen >= 0, tenHv = useMemo(() => new Map(hv.map((h) => [h.id, h.ten])), [hv]);
  const nhan = (f: string) => dich(bc.cot.find((c) => c.key === f)?.nhan ?? f);
  const theoThuTu = !coTen && hv.length > 0, cotVao = !coTen || (them && hv.length > 0);
  const vao = khop.flatMap((k, i) => (k.id === null ? [] : [i])), le = khop.flatMap((k, i) => (k.id === null && !k.trong ? [i] : []));
  const khung = khop.flatMap((k, i) => ((k.id === null && !k.trong) || gan[i] !== undefined ? [i] : []));
  const khoa = (i: number, j: number) => {
    const id = khop[i].id, x = o[i][j];
    if (typeof id !== 'number' || !x || fs[j] === 'fullName') return null;
    /* W dán cùng W1, W2 (hoặc lưới đang có): W tự tính, không dán W. */
    if (fs[j] === 'dvW' && ['dvW1', 'dvW2'].every((k) => o[i][fs.indexOf(k)] || so(id, k, '').cu)) return 'Có W1 W2 thì W tự tính';
    return so(id, fs[j]!, x.v).khoa ?? null;
  };
  /** Cột sẽ ghi: còn ít nhất một ô có chữ, không bị khoá (W tự tính, HV chưa có lộ trình…). */
  const nCot = fs.filter((f, j) => f && (them || f !== 'fullName') && vao.some((i) => o[i][j] && !khoa(i, j))).length, chua = cot.flatMap((c, j) => (c.chac ? [] : [j]));
  const nSai = vao.reduce((n, i) => n + o[i].filter((x, j) => x?.loi && !khoa(i, j)).length, 0);
  const oCot = useRef<(HTMLSelectElement | null)[]>([]);

  const chon = (j: number, f: string | null) => {
    const doiTen = f === 'fullName' || fs[j] === 'fullName';
    /** Họ | Tên ở các cột liền nhau: cùng là Họ và tên, chữ ghép lại. Trường khác chỉ một cột. */
    const ghep = (k: number) => f === 'fullName' && fs.slice(Math.min(j, k) + 1, Math.max(j, k)).every((x) => x === f);
    doi({ ...vung, cot: cot.map((c, k) => (k === j ? { f, chac: true } : f && c.f === f && !ghep(k) ? { f: null, chac: false } : c)), gan: doiTen ? {} : gan });
  };
  const doiTieuDe = () => doi({ ...vung, tieuDe: !tieuDe, cot: doanCot(raw, !tieuDe, bc, { tai: vung.tai, truoc }), gan: {} });
  const ganTay = (i: number, v: string) => { const { [i]: _bo, ...con } = gan; doi({ ...vung, gan: v === '' ? con : { ...con, [i]: v === 'moi' ? 'moi' : Number(v) } }); };
  const dan = async () => {
    setBusy(true);
    try { await onDan(khop, nCot, vao.length); } catch (e: any) { toast.push('error', e?.message ?? t('Chưa dán được, thử lại.')); setBusy(false); }
  };
  const thoi = () => { if (!busy) onThoi(); };
  const daCo = new Set(khop.map((k) => k.id));

  return (
    /* Lưới phía sau có thể đang giữ ô chưa lưu: `daSua` để rời trang vẫn hỏi, `tuHoi` để ✕ / Esc / Thôi dán về lưới không hỏi. */
    <KhungPanel tieuDe={t('Dán từ Excel')} phu={ve} lop={lop} rong="toan" onDong={thoi}
      chan={{
        daSua: true, tuHoi: true, huy: { nhan: t('Thôi dán'), onClick: thoi, disabled: busy },
        phu: (nSai > 0 || le.length > 0) && (
          <span className="flex flex-wrap gap-x-4 text-sm font-semibold tabular-nums">
            {nSai > 0 && <span className="text-late">{t('{n} ô sai', { n: nSai })}</span>}
            {le.length > 0 && <span className="text-soon">{t('{n} dòng không khớp', { n: le.length })}</span>}
          </span>
        ),
        chinh: (
          <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" disabled={busy || !nCot || !vao.length} onClick={() => void dan()}>
            {busy ? t('Đang dán…') : nCot && vao.length ? t('Dán {n} cột cho {m} HV', { n: nCot, m: vao.length }) : t('Dán')}
          </button>
        ),
      }}>
      <fieldset disabled={busy} className="m-0 min-w-0 space-y-4 border-0 p-0 pt-3">
        <div className="flex min-h-[34px] flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-200">
          <label className="inline-flex cursor-pointer items-center gap-2"><input type="checkbox" className="h-4 w-4" checked={tieuDe} onChange={doiTieuDe} />{t('Dòng đầu là tiêu đề')}</label>
          {theoThuTu && (
            <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
              <b className="text-soon">{t('Không có Họ và tên')}</b>{t('Dán theo thứ tự dòng, từ')}
              <select className="field !w-56" aria-label={t('Dán từ HV')} value={tu} onChange={(e) => doi({ ...vung, tu: Number(e.target.value), gan: {} })}>
                {hv.map((h, i) => <option key={h.id} value={i}>{i + 1}. {h.ten || t('Dòng {n}', { n: i + 1 })}</option>)}
                {them && <option value={hv.length}>{t('Dòng mới')}</option>}
              </select>
              {tu < hv.length && dong.length !== hv.length - tu && <b className="text-soon tabular-nums">{t('{n} dòng', { n: dong.length })} · {t('{n} HV', { n: hv.length - tu })}</b>}
            </span>
          )}
          {chua.length > 0 && (
            <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 text-sm font-semibold lh-vang sm:min-h-0"
              onClick={() => { const e = oCot.current[chua[0]]; e?.scrollIntoView({ block: 'nearest', inline: 'center' }); e?.focus({ preventScroll: true }); }}>{t('{n} cột chưa chắc', { n: chua.length })}</button>
          )}
        </div>

        {khung.length > 0 && (
          <section className="lh-le" aria-label={t('Không khớp')}>
            <h3 className="m-0 mb-1.5 text-sm font-bold">{t('Không khớp')}{le.length > 0 && <span className="ml-2 text-sm font-medium text-soon">{t('{n} dòng', { n: le.length })}</span>}</h3>
            {khung.map((i) => {
              const chu = [o[i][jTen]?.chu, ...dong[i].filter((_, j) => fs[j] !== 'fullName')].filter(Boolean).slice(0, 4).join(' · ');
              return (
                <div key={i}>
                  <span className="text-center text-[13px] tabular-nums text-dim">{i + 1}</span><b title={chu}>{chu}</b>
                  {khop[i].id === null ? <span className="text-soon">{dich(khop[i].ly ?? '')}</span> : <span className="text-ok">✓ {t('Đã chọn')}</span>}
                  <select className="field" aria-label={t('Dòng {n}: dán vào', { n: i + 1 })} value={gan[i] ?? ''} onChange={(e) => ganTay(i, e.target.value)}>
                    <option value="">{t('Không dán')}</option>
                    {them && <option value="moi">{t('Dòng mới')}</option>}
                    {hv.map((h, k) => (gan[i] === h.id || !daCo.has(h.id)) && <option key={h.id} value={h.id}>{h.ten || t('Dòng {n}', { n: k + 1 })}</option>)}
                  </select>
                </div>
              );
            })}
          </section>
        )}

        <div className="overflow-x-auto">
          <table className="lh-dan" aria-label={t('Vùng vừa dán')}>
            <thead>
              <tr>
                <th className="th">#</th>
                {cotVao && <th className="th lh-vao">{t('Dán vào')}</th>}
                {cot.map((c, j) => (
                  <th key={j} className={`th${c.f ? '' : ' tat'}${c.chac ? '' : ' chua'}${j === jTen ? ' sticky-col' : ''}`} title={c.chac ? undefined : t('Chưa chắc, kiểm lại')}>
                    <select ref={(e) => { oCot.current[j] = e; }} className="field" aria-label={t('Cột {n}: dán vào', { n: j + 1 })} value={c.f ?? ''} onChange={(e) => chon(j, e.target.value || null)}>
                      <option value="">{t('Bỏ qua')}</option>
                      {bc.cot.map((x) => <option key={x.key} value={x.key}>{nhan(x.key)}{x.key !== c.f && fs.includes(x.key) ? ' ✓' : ''}</option>)}
                    </select>
                    {tieuDe && <small title={raw[0][j]}>{raw[0][j] || '\u00a0'}</small>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {vao.map((i) => {
                const id = khop[i].id;
                return (
                  <tr key={i}>
                    <td className="td stt tabular-nums">{i + 1}</td>
                    {cotVao && <td className="td cu">{id === 'moi' ? t('Dòng mới') : tenHv.get(id as number) || t('Dòng {n}', { n: hv.findIndex((h) => h.id === id) + 1 })}</td>}
                    {fs.map((f, j) => {
                      const x = o[i][j];
                      if (!f || (f === 'fullName' && j !== jTen)) return <td key={j} className="td tat" title={dong[i][j]}>{dong[i][j]}</td>;
                      const s = typeof id === 'number' ? (f === 'fullName' ? { cu: tenHv.get(id) ?? '', khac: false, khoa: null } : so(id, f, x?.v ?? '')) : null;
                      if (!x) return <td key={j} className="td tat">{s?.cu ? t('giữ') : ''}</td>;
                      const kh = khoa(i, j), ghi = kh ? dich(kh) : x.loi ? dich(x.loi) : f === 'fullName' ? (s && s.cu !== x.chu ? s.cu : '') : s?.khac ? s.cu : '';
                      return <td key={j} title={ghi || undefined} className={`td${kh ? ' tat' : x.loi ? ' sai' : s && !s.khac && !ghi ? ' cu' : ''}${j === jTen ? ' sticky-col' : ''}`}>{x.chu}{ghi && <small>{ghi}</small>}</td>;
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </fieldset>
    </KhungPanel>
  );
}
