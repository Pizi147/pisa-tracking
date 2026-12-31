import { useEffect, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApi } from '../../lib/useApi.ts';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { Bang, OBang, type CotBang } from '../../ui/Bang.tsx';
import { MuiTenMo, boQuaNutCon } from '../../ui/HangNhom.tsx';
import { DauThe, NutXemToanBo, RongDau, SoO, VaoHangLoc, thamSoLoc, type PhamViPhanTich } from './dungChung.tsx';
import { dich, t } from '@shared/i18n/index.ts';
import {
  caseCategoryLabel, kyNangTheoCt, nhanKhoang, nhomDung, tiLeCap,
  type DongCap, type DongKnPa, type KyNangPaKq, type SoCap, type TongHopKetQua,
} from '@shared/domain/index.ts';

/**
 * KỸ NĂNG VÀ PHƯƠNG ÁN (39c, khung v75 màn 9; thay "PA nào hiệu quả") — mỗi kỹ năng một dòng: yếu bao nhiêu, vì sao, cách nào tăng điểm nhiều nhất.
 * Mở dòng: mọi nhóm nguyên nhân và mọi loại PA. Đo bằng điểm MT trước / sau PA (`capDiemPa`). Lớp thường không có hai cột chữ (Pre FOU, FOU ít Case).
 * `kyNang` ("Dưới kỳ vọng") lấy từ bảng con số đứng trên, không gọi thêm. Lọc `gv` đến từ URL (link hồ sơ GV) → viên "GV: … ✕" trên hàng lọc.
 */
type Hang = DongKnPa;
const TRONG: SoCap = { hv: 0, sau: 0, tang: 0, dat: 0 };
const NHAT = 'text-[color:var(--text-faint)]';
/** Số bấm được đứng cạnh mẫu số / %: cùng đường chân chữ, không xuống dòng. */
const GHEP = 'inline-flex items-baseline gap-1 whitespace-nowrap tabular-nums';

export function KyNangPhuongAn(props: PhamViPhanTich & { kyNang: TongHopKetQua['kyNang'] | null; onData?: (d: KyNangPaKq | null) => void }) {
  const [params, setParams] = useSearchParams();
  const them: Record<string, string> = {};
  if (params.get('gv')) them.gv = params.get('gv')!;
  const query = thamSoLoc(props, them);
  const { data, loading, error, reload } = useApi<KyNangPaKq>(`/phan-tich/ky-nang-pa?${query}`, [query]);
  const { onData, kyNang } = props;
  useEffect(() => { onData?.(data ?? null); }, [data, onData]);
  const boLoc = (khoa: string) => {
    const next = new URLSearchParams(params);
    next.delete(khoa);
    setParams(next, { replace: false });
  };
  /* Link cũ `goc=hieu-qua-pa` → cuộn tới khối này một lần khi đã có số, rồi bỏ `cuon` khỏi URL. */
  useEffect(() => {
    if (!data || params.get('cuon') !== 'pa') return;
    document.getElementById('khoi-pa')?.scrollIntoView({ block: 'start' });
    boLoc('cuon');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);
  const [mo, setMo] = useState<string | null>(null);

  const thuong = props.ct === 'thuong';
  const cot: CotBang[] = [
    { key: 'kn', nhan: thuong ? t('Môn') : t('Kỹ năng'), kieu: 'ten', rong: 170 },
    { key: 'duoi', nhan: t('Dưới kỳ vọng'), kieu: 'so', rong: 140 },
    ...(thuong ? [] : [{ key: 'nhom', nhan: t('Nhóm nguyên nhân'), kieu: 'chu', rong: 256 }, { key: 'pa', nhan: t('Phương án tốt nhất'), kieu: 'chu', rong: 256 }] satisfies CotBang[]),
    { key: 'sau', nhan: thuong ? t('Có điểm sau') : t('Có MT sau'), kieu: 'so', rong: 132 },
    { key: 'tang', nhan: t('Tăng điểm'), kieu: 'so', rong: 146 },
    { key: 'dat', nhan: t('Đạt kỳ vọng'), kieu: 'so', rong: 132 },
  ];
  const nguon = (kn: string, dong: string, c: string) => `/phan-tich/ky-nang-pa/o?${query}&kn=${encodeURIComponent(kn)}&dong=${encodeURIComponent(dong)}&cot=${c}`;
  const so = (kn: string, dong: string, c: keyof SoCap | 'duoi', n: number, ten: string) => (n
    ? <SoO giaTri={n} nguon={nguon(kn, dong, c)} tieuDe={`${caseCategoryLabel(kn)} · ${ten}`} /> : <span className={`tabular-nums ${NHAT}`}>0</span>);
  /** "4 / 6 · 67 %"; dưới 5 HV có điểm sau: "2 / 3" nhạt, không %. */
  const tiLe = (kn: string, dong: string, x: SoCap, ten: string) => {
    const pt = tiLeCap(x);
    return x.sau ? <span className={GHEP}>{so(kn, dong, 'tang', x.tang, `${ten} · ${t('Tăng điểm')}`)}<span className={NHAT}>/{x.sau}</span>{pt !== null && <span>· {pt}&nbsp;%</span>}</span>
      : <span className={NHAT}>{thuong ? t('Chưa có điểm sau') : t('Chưa có MT sau')}</span>;
  };

  /* Lớp thường: môn chỉ có điểm (chưa Case nào) vẫn có dòng; hạng mục không điểm, không PA (Writing Task 1, 2 của Case cũ) thì không vẽ dòng toàn 0. */
  const hang: Hang[] = !data ? [] : (() => {
    const co = new Map(data.hang.filter((h) => !thuong || h.hv > 0 || kyNang?.[h.kn]).map((h) => [h.kn, h]));
    if (thuong) for (const kn of Object.keys(kyNang ?? {})) if (!co.has(kn)) co.set(kn, { kn, ...TRONG, nhom: [], pa: [], khongPa: null, totNhat: null });
    const thuTu = (kn: string) => { const i = (kyNangTheoCt(props.ct ?? 'ft') as readonly string[]).indexOf(kn); return i < 0 ? 99 : i; };
    return [...co.values()].sort((a, b) => thuTu(a.kn) - thuTu(b.kn));
  })();

  const o = (h: Hang, c: CotBang): ReactNode => {
    if (c.key === 'kn') {
      const ten = caseCategoryLabel(h.kn);
      return (
        <span className="inline-flex items-center gap-2.5 whitespace-nowrap font-bold">
          <MuiTenMo mo={mo === h.kn} onMo={() => setMo(mo === h.kn ? null : h.kn)} nhan={ten} />{ten}
        </span>
      );
    }
    if (c.key === 'duoi') {
      const x = kyNang?.[h.kn];
      return x ? <span className={GHEP}>{so(h.kn, '', 'duoi', x.duoi, t('Dưới kỳ vọng'))}<span className={NHAT}>/{x.co}</span></span> : <span className={NHAT}>0</span>;
    }
    if (c.key === 'nhom') { const x = nhomDung(h.nhom); return x && <>{dich(x.nhan)} <span className={`tabular-nums ${NHAT}`}>· {t('{n} HV', { n: x.hv })}</span></>; }
    if (c.key === 'pa') {
      return h.totNhat ? <><b>{dich(h.totNhat.nhan)}</b> <span className="tabular-nums">· {tiLeCap(h.totNhat)}&nbsp;%</span></> : h.hv > 0 && <span className={NHAT}>{t('Chưa đủ 5 HV')}</span>;
    }
    if (c.key === 'tang') { const pt = tiLeCap(h); return <span className={GHEP}>{so(h.kn, '', 'tang', h.tang, c.nhan)}{pt !== null && <span>· {pt}&nbsp;%</span>}</span>; }
    return so(h.kn, '', c.key as 'sau' | 'dat', h[c.key as 'sau' | 'dat'], c.nhan);
  };

  type Con = DongCap & { dong: string; mo?: boolean };
  const bangCon = (h: Hang, dau: string, ds: Con[]) => {
    const cotCon: CotBang[] = [{ key: 'ten', nhan: dau, kieu: 'ten', rong: 300 }, { key: 'hv', nhan: t('HV'), kieu: 'so', rong: 80 }, { key: 'tang', nhan: t('Tăng điểm'), kieu: 'so', rong: 150 }];
    return (
      <Bang<Con> ten={`${caseCategoryLabel(h.kn)} · ${dau}`} cot={cotCon} hang={ds} khoa={(x) => x.dong} khung={false} deu the375={false} rong={{ tieuDe: t('Chưa có HV nào có PA') }}
        oCua={(x, c) => (c.key === 'ten' ? <span className={x.mo ? NHAT : ''}>{dich(x.nhan)}</span>
          : c.key === 'hv' ? so(h.kn, x.dong, 'hv', x.hv, dich(x.nhan)) : tiLe(h.kn, x.dong, x, dich(x.nhan)))} />
    );
  };
  const moRong = (h: Hang) => (
    <div className="grid gap-x-6 gap-y-2 pb-3 pl-9 pr-4 pt-1 max-lg:pl-4 lg:grid-cols-2 lg:items-start">
      {bangCon(h, t('Nhóm nguyên nhân'), h.nhom.map((x) => ({ ...x, dong: `nhom:${x.ma}`, mo: x.ma === 'chua' })))}
      {bangCon(h, t('Phương án'), [...h.pa.map((x) => ({ ...x, dong: `pa:${x.ma}` })), ...(h.khongPa ? [{ ...h.khongPa, ma: 'khong-pa', nhan: t('Không có PA'), dong: 'khong-pa', mo: true }] : [])])}
    </div>
  );

  return (
    <section id="khoi-pa" data-hd="kn-pa" className="card scroll-mt-4 overflow-clip">
      {params.get('gv') && (
        <VaoHangLoc o="giua">
          {data?.loc.gv ? (
            <button type="button" onClick={() => boLoc('gv')} title={t('Bỏ lọc giáo viên')} className="nut-loc nut-loc-dang text-[color:var(--text)]">
              {t('GV: {ten}', { ten: data.loc.gv.ten })} <span aria-hidden>✕</span>
            </button>
          ) : data && (
            <button type="button" onClick={() => boLoc('gv')} className="btn h-9">{t('Không xem được giáo viên này — bỏ lọc')}</button>
          )}
        </VaoHangLoc>
      )}
      {error ? <div className="p-4"><ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /></div>
        : loading || !data ? <div className="p-4"><Skeleton rows={6} /></div>
        : data.scopeEmpty ? <RongDau chu={t('Bạn chưa được cấp phạm vi nào')} />
        : (
          <>
            <DauThe ten={thuong ? t('Môn và bổ trợ') : t('Kỹ năng và phương án')}
              cachTinh={<p className="m-0">{thuong
                ? t('So điểm bài gần nhất trước khi bắt đầu phương án với bài đầu tiên thi sau đó ít nhất một tuần. HV chưa có điểm sau thì không tính.')
                : t('So điểm MT gần nhất trước khi bắt đầu phương án với MT đầu tiên thi sau đó ít nhất một tuần. HV chưa có MT sau thì không tính.')}</p>} />
            {hang.length === 0
              ? <RongDau chu={t('Chưa có điểm hay phương án nào trong {khoang}.', { khoang: nhanKhoang(props.khoang).chinh })} nut={<NutXemToanBo />} />
              : (
                <Bang<Hang> ten={thuong ? t('Môn và bổ trợ') : t('Kỹ năng và phương án')} cot={cot} hang={hang} khoa={(h) => h.kn} khung={false} deu oCua={o}
                  sauThe={(h) => mo === h.kn && moRong(h)}
                  hangRieng={(h) => (
                    <>
                      <tr className="bam" onClick={(e) => boQuaNutCon(e, () => setMo(mo === h.kn ? null : h.kn))}>
                        {cot.map((c) => <OBang key={c.key} c={c}>{o(h, c)}</OBang>)}
                      </tr>
                      {mo === h.kn && <tr className="kn-con"><td colSpan={cot.length} className="td">{moRong(h)}</td></tr>}
                    </>
                  )} />
              )}
            {data.chuaGhi > 0 && (
              <p className="m-0 px-4 py-2.5 text-[13px] text-[color:var(--text-dim)]">
                <SoO giaTri={data.chuaGhi} nguon={`/phan-tich/hieu-qua-pa/o?${query}&dong=chua-ghi-ket-qua&cot=pa`} tieuDe={t('PA chưa có kết quả')} /> {t('PA chưa có kết quả')}
              </p>
            )}
          </>
        )}
    </section>
  );
}
