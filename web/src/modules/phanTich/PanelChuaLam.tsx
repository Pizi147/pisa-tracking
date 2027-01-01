import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { addDaysIso, duongDotTest, duongHoSoGv, ngay, TAB_VIEC_HAN, TAB_VIEC_HAN_LABEL, type DongViecGon, type NguCanhDs, soTenViet } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { useApi } from '../../lib/useApi.ts';
import { KhungPanel } from '../../ui/KhungPanel.tsx';
import { HangTab } from '../../ui/HangTab.tsx';
import { NutLuat } from '../../ui/NutLuat.tsx';
import { NutSaoChep } from '../../ui/NutSaoChep.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { DauQuaHan, LOP_MUC_HAN } from '../../ui/Nhan.tsx';

/**
 * PANEL "CHƯA LÀM" — tab Giáo viên (GD-12a, mockup ⑨ D5 / D6 / D7, R9.1): bấm số bài / việc Chưa làm của dải → mọi bài / việc ĐÃ QUA HẠN chưa làm trong kỳ,
 * tab con Chấm Test · Việc, NHÓM THEO GV (tên là link hồ sơ GV, số), mỗi dòng = dòng việc chuẩn CHỈ ĐỌC ("Lớp · việc" · thẻ phụ em / tuần · viên quá hạn) —
 * nhóm cuối "S chéo chung · chưa ai nhận" không vào tỉ lệ (XM-6). Nguồn: `/phan-tich/giao-vien/danh-sach` (đường Excel đang có, chỉ khi mở panel) lọc `chua`.
 * Số đầu tab = số ô của dải (Σ Chưa làm của người, không gồm S chéo chung, không gồm Chưa phân công — ô riêng).
 */
type DongDs = { id: number; gv: string | null; gvId: number | null; dongViec?: DongViecGon };
export type TabChuaLam = 'cham' | 'viec';

const THE = 'h-5 min-w-0 shrink truncate rounded-md px-1.5 text-xs font-medium leading-5 text-dim';

/**
 * PTA rà #1681 (⑨ D5): bài Chấm Test gộp MỘT dòng mỗi lớp × lượt × kỹ năng ("MB FT 101 · W2" · thẻ MT1 · W1 SEP · 2 bài); một bài thì thẻ tên em (link).
 * Hạn quá = bài quá hạn lâu nhất của dòng. Việc giữ mỗi việc một dòng. Nguồn bài: `ten` = "đợt · môn".
 */
type Dong = { d: DongViecGon; n: number; /** lượt của các HV trong dòng */ ids: number[] };
function gopBai(ds: readonly DongViecGon[]): Dong[] {
  const m = new Map<string, Dong>();
  for (const d of ds) {
    const k = d.tab === 'cham' ? `${d.lop?.ma}|${d.ten}|${d.phu ?? ''}|${d.chiNhanh ?? ''}` : `v:${m.size}`;
    const x = m.get(k);
    if (!x) m.set(k, { d, n: 1, ids: d.bai ? [d.bai.id] : [] });
    else { x.n += 1; if (d.bai && !x.ids.includes(d.bai.id)) x.ids.push(d.bai.id); if ((d.treNgay ?? 0) > (x.d.treNgay ?? 0)) x.d = { ...x.d, treNgay: d.treNgay }; }
  }
  /* Chủ SP 29/11: việc xếp theo LOẠI VIỆC (Case · Bàn giao · Ý thức · Trao đổi với PH · Khác); bài chấm giữ thứ tự máy chủ (quá hạn lâu nhất trước). Sắp ổn định. */
  return [...m.values()].sort((a, b) => TAB_VIEC_HAN.indexOf(a.d.tab) - TAB_VIEC_HAN.indexOf(b.d.tab));
}

function DongChiDoc({ d, n, ids }: Dong) {
  const { homNay } = useNgayNghiepVu();
  const bai = d.tab === 'cham';
  const cat = bai ? d.ten.indexOf(' · ') : -1;
  const dot = cat >= 0 ? d.ten.slice(0, cat) : null, mon = cat >= 0 ? d.ten.slice(cat + 3) : d.ten;
  const phu = [d.bai ? null : dot, !bai ? dich(TAB_VIEC_HAN_LABEL[d.tab]) : null, d.phu, d.chiNhanh, bai && n > 1 ? t('{n} bài', { n }) : null].filter((x): x is string => !!x);
  const em = n === 1 ? d.em : null;
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 border-t px-4 py-2.5" style={{ borderColor: 'var(--line)' }}>
      <span className="min-w-0">
        <span className="block truncate text-[14px] font-medium text-[color:var(--text)]">{[d.lop?.ma, mon].filter(Boolean).join(' · ')}</span>
        {(em || d.bai || phu.length > 0) && (
          <span className="mt-[3px] flex min-w-0 flex-wrap items-center gap-[3px]">
            {em && <Link to={`/hoc-vien/${em.id}`} className="ten-hv min-h-5 min-w-0 rounded-md px-1.5 text-xs font-medium leading-5 text-dim di-trang" style={{ background: 'var(--surface-2)' }}>{em.ten}</Link>}
            {d.bai && dot && <Link to={duongDotTest({ ...d.bai, classId: d.lop?.id, studentId: d.em?.id })} state={{ ds: { loai: 'luot', ids, nhan: d.lop?.ma ?? '' } satisfies NguCanhDs }} className={THE} style={{ background: 'var(--surface-2)', color: 'var(--accent)' }}>{dot}</Link>}
            {phu.map((x) => <span key={x} className={THE} style={{ background: 'var(--surface-2)' }}>{x}</span>)}
          </span>
        )}
      </span>
      {/* B27 (chủ SP 16/12): ngày quá hạn đỏ + ⚠ trước ngày (`DauQuaHan`). */}
      {d.treNgay != null && d.treNgay > 0 && homNay
        ? <span className={`whitespace-nowrap text-[13px] tabular-nums ${LOP_MUC_HAN.qua}`}><DauQuaHan />{ngay(addDaysIso(homNay, -d.treNgay))}</span>
        : <span />}
    </li>
  );
}

export function PanelChuaLam({ nguon, tab: tabDau, tieuDe, ngCanh, onDong, chi }: { nguon: string; tab: TabChuaLam; tieuDe: string; ngCanh: string; onDong: () => void;
  /** K10-L07: bảng đang lọc theo người → panel chỉ những người đó (khớp số trên thẻ), bỏ nhóm S chéo chung. */
  chi?: ReadonlySet<number> | null }) {
  /* AUDIT-1611 P1-05: tên GV → hồ sơ GV cùng kỳ của panel (`tu` / `den` trong `nguon`). */
  const qNguon = new URLSearchParams(nguon.split('?')[1] ?? '');
  const kyNguon = qNguon.get('tu') && qNguon.get('den') ? { tu: qNguon.get('tu')!, den: qNguon.get('den')! } : null;
  const { data, loading, error, reload } = useApi<{ rows: DongDs[] }>(nguon, [nguon]);
  const { homNay, ngan } = useNgayNghiepVu();
  const [tab, setTab] = useState<TabChuaLam>(tabDau);
  const chua = (data?.rows ?? []).filter((r): r is DongDs & { dongViec: DongViecGon } => r.dongViec?.trangThai === 'chua' && (!chi || (r.gvId != null && chi.has(r.gvId) && !r.dongViec.sChung)));
  const theoTab = (k: TabChuaLam) => chua.filter((r) => (r.dongViec.tab === 'cham') === (k === 'cham'));
  const rieng = (ds: typeof chua) => ds.filter((r) => r.gvId != null && !r.dongViec.sChung);
  const ds = theoTab(tab);
  const nhom = new Map<number, { ten: string; ds: DongViecGon[] }>();
  for (const r of rieng(ds)) (nhom.get(r.gvId!) ?? nhom.set(r.gvId!, { ten: r.gv ?? '', ds: [] }).get(r.gvId!)!).ds.push(r.dongViec);
  const nhomDs = [...nhom].sort((a, b) => soTenViet(a[1].ten, b[1].ten));
  const sc = ds.filter((r) => r.dongViec.sChung).map((r) => r.dongViec);
  const soTab = (k: TabChuaLam) => rieng(theoTab(k)).length;
  const donVi = tab === 'cham' ? t('bài') : t('việc');
  /* GD-21 (⑬ H9, XM-6): chữ thuần theo tab đang xem — đơn vị theo badge ("n bài" ở Chấm Test, "n việc" ở Việc); không tên học viên. */
  const chuChep = (ten: string, dong: DongViecGon[]) => [t('{gv} · {n} {dv} quá hạn (tới {ngay})', { gv: ten, n: dong.length, dv: donVi, ngay: ngan(homNay) }),
    ...gopBai(dong).map(({ d, n }) => {
      const cat = d.tab === 'cham' ? d.ten.indexOf(' · ') : -1;
      return `• ${[d.lop?.ma, cat >= 0 ? `${d.ten.slice(0, cat)} · ${d.ten.slice(cat + 3)}` : d.ten, d.tab === 'cham' ? t('{n} bài', { n }) : null, d.treNgay ? t('hạn {ngay}', { ngay: ngay(addDaysIso(homNay, -d.treNgay)) }) : null].filter(Boolean).join(' · ')}`;
    })].join('\n');
  const khoi = (khoa: string, ten: ReactNode, n: number, dong: DongViecGon[], phu?: string, tenChep?: string) => (
    <section key={khoa} className="overflow-clip rounded-lg border" style={{ borderColor: 'var(--line-strong)' }}>
      <h3 className="m-0 flex min-h-11 items-center gap-2 px-4 py-2 text-[14px] font-bold text-[color:var(--text)] shadow-[inset_3px_0_0_var(--hang-lon-vach)]" style={{ background: 'var(--hang-lon-bg)' }}>
        {ten}
        <span className="inline-flex h-[22px] min-w-[22px] items-center justify-center rounded border px-[7px] text-xs font-semibold tabular-nums" style={{ borderColor: 'var(--line-strong)' }}>{n}</span>
        {phu && <span className="text-[13px] font-normal text-[color:var(--text-dim)]">{phu}</span>}
        {tenChep && homNay && <span className="-my-1 ml-auto"><NutSaoChep chu={chuChep(tenChep, dong)} ten={tenChep} /></span>}
      </h3>
      <ul className="m-0 list-none p-0 [&>li:first-child]:border-t-0">{gopBai(dong).map((x, i) => <DongChiDoc key={i} {...x} />)}</ul>
    </section>
  );
  return (
    <KhungPanel tieuDe={tieuDe} loai={t('Số · Giáo viên')} rong="so" onDong={onDong} ngCanh={ngCanh}
      tabs={(
        <HangTab ariaLabel={t('Quá hạn')} panelId="pt-chua-lam" value={tab} onChange={setTab}
          tabs={[{ key: 'cham', label: t('Chấm Test'), so: data ? soTab('cham') : null }, { key: 'viec', label: t('Việc'), so: data ? soTab('viec') : null }]} />
      )}
      vungTab={{ id: 'pt-chua-lam', nhan: tab === 'cham' ? t('Chấm Test') : t('Việc') }}
      chan={{ huy: { nhan: t('Đóng'), onClick: onDong }, huyPhai: true }}>
      {error ? <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} />
        : loading || !data ? <Skeleton rows={5} />
        : (
          <div className="flex flex-col gap-3">
            <p className="m-0 flex items-center gap-1.5 text-[14px] font-bold text-[color:var(--text)]">
              {t('{n} {dv} · {g} GV', { n: soTab(tab), dv: donVi, g: nhomDs.length })}
              <NutLuat label={t('Quá hạn')}>{t('Bài / việc có hạn trong kỳ đã qua hạn mà chưa xong, của từng người được phân công. S chéo chung (bài Speaking chấm chéo chưa ai nhận) để riêng cuối danh sách, không vào số và tỉ lệ của ai.')}</NutLuat>
            </p>
            {!nhomDs.length && !sc.length && <p className="m-0 text-sm text-[color:var(--text-dim)]">{tab === 'cham' ? t('Không còn bài nào quá hạn chưa chấm.') : t('Không còn việc nào quá hạn.')}</p>}
            {nhomDs.map(([id, g]) => khoi(`gv:${id}`, <Link to={duongHoSoGv(id, kyNguon, qNguon.get('ct'))} className="ten-ho-so">{g.ten}</Link>, g.ds.length, g.ds, undefined, g.ten))}
            {sc.length > 0 && khoi('s-chung', <i className="font-bold">{t('S chéo chung')}</i>, sc.length, sc, t('chưa ai nhận · không vào tỉ lệ'))}
          </div>
        )}
    </KhungPanel>
  );
}
