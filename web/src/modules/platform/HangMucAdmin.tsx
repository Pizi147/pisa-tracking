import { useEffect, useRef, useState } from 'react';
import { useApi } from '../../lib/useApi.ts';
import { api, invalidate, invalidateGop } from '../../lib/api.ts';
import { useSession } from '../../lib/session.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { Card, ErrorState, Skeleton } from '../../ui/ui.tsx';
import { Bang, OBang, type CotBang } from '../../ui/Bang.tsx';
import { OChonThuong } from '../../ui/OChonThuong.tsx';
import { NhatKyMuc } from './NhatKyChung.tsx';
import { coKe, MuiTen, NHOM_HM, type DsNhom, type NhomViec } from '../worklist/NhomViec.tsx';
import { khacCua, mucNhoCua, NHOM_VIEC_LABEL, type NhomViec as NhomCv } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';

/** Dòng đang gõ: thêm mới hoặc đổi tên. `cu` = tên lúc mở ô (máy chủ so để không đè lần sửa của người khác). */
type Nhap = { id: number | 'moi'; ten: string; cn: number | null; cu: string | null; loi?: string };

const O = '!h-[50px] !py-1.5';
const COT: CotBang[] = [
  { key: 'ten', nhan: t('Tên'), kieu: 'ten', linhHoat: true },
  { key: 'cn', nhan: t('Dùng ở'), kieu: 'chu', rong: 160 },
  { key: 'viec', nhan: t('Việc giao tay'), kieu: 'so', rong: 108 },
  { key: 'nut', nhan: '', goiY: t('Thao tác'), kieu: 'nut', rong: 186 },
];
const [TEN, CN, VIEC, NUT_COT] = COT;
/* Khung v69: số canh phải, sát cột nút (bảng chung căn giữa); mép trong 18; từ 1400 px cột Dùng ở 192. */
const KHUNG_BANG = 'min-w-0 [&_:is(th,td):first-child]:!pl-[18px] [&_:is(th,td):last-child]:!pr-[18px] [&_[data-kieu=so]]:!pr-0 [&_[data-kieu=so]]:!text-right min-[1400px]:[&_col[data-cot=cn]]:!w-[192px] [&_tbody>tr:last-child>td]:border-b-0 [&_tbody>tr:last-child>td]:!shadow-none';
const NUT = 'btn btn-sm !h-7 px-2.5';
const VUONG = `${NUT} w-7 justify-center !px-0`;

/**
 * QUẢN TRỊ › HẠNG MỤC (N427, mockup `thiet-ke/v69/hang-muc.html` ảnh 2): trái bốn hạng mục lớn, giữa mục nhỏ (có sẵn → tự thêm → Khác → đã ẩn), phải nhật ký.
 * Quản trị sửa: bấm tên để đổi (Enter lưu, Esc bỏ) · ▲ ▼ · Ẩn / Hiện · + Thêm hạng mục. Lưu ngay, có Hoàn tác (của Thêm = Ẩn; không xoá, việc cũ giữ mục). Quản lý chỉ xem.
 */
export function HangMucAdmin() {
  const r = useApi<DsNhom>('/mgmt-tasks/nhom?dem=1');
  const quanTri = !!useSession().session?.nav?.admin;
  const toast = useToast();
  const [lon, setLon] = useState<NhomCv>('van-hanh');
  /* Mỗi hạng mục lớn một dòng đang gõ: xem mục khác rồi quay lại vẫn còn chữ. */
  const [cacNhap, setCacNhap] = useState<Partial<Record<NhomCv, Nhap>>>({});
  const nhap = cacNhap[lon];
  const setNhap = (x?: Nhap) => setCacNhap((d) => ({ ...d, [lon]: x }));
  const [dang, setDang] = useState(false);
  const cacCn = useApi<{ id: number; name: string }[]>(nhap?.id === 'moi' ? '/ref/branches' : null).data ?? [];
  /* Dòng đổi chỗ hoặc ô gõ đóng làm mất tiêu điểm → trả về nút vừa dùng (nút đầu còn bấm được). */
  const khung = useRef<HTMLElement>(null);
  const veLai = useRef<string[]>([]);
  useEffect(() => {
    if (!veLai.current.length || document.activeElement !== document.body) return;
    const nut = veLai.current.map((k) => khung.current?.querySelector<HTMLElement>(`[data-ve="${k}"]:not(:disabled)`)).find(Boolean);
    if (nut) { nut.focus({ preventScroll: true }); veLai.current = []; }
  }, [r.data, cacNhap]);

  if (r.error) return <Card title={t('Hạng mục công việc')}><ErrorState message={r.error.message} hint={r.error.hint} status={r.error.status} onRetry={r.reload} /></Card>;
  if (!r.data) return <Card title={t('Hạng mục công việc')}><Skeleton rows={8} /></Card>;
  const { rows, dem } = r.data;
  const hien = rows.filter((g) => !g.an);
  const muc = mucNhoCua(lon, hien);
  const daAn = mucNhoCua(lon, rows.filter((g) => g.an)).filter((m) => m.nhom);

  const goi = async (f: Promise<DsNhom>) => {
    const x = await f;
    invalidate('/mgmt-tasks'); invalidate('/admin/nhat-ky'); invalidateGop('/my-work');
    return x.rows;
  };
  const sua = (id: number, b: object) => goi(api.patch<DsNhom>(`/mgmt-tasks/nhom/${id}`, b));
  const baoLoi = (e: any) => { toast.push('error', e?.message ?? t('Không lưu được')); r.reload(); };
  const hoanTac = (chu: string, id: number, b: object) => toast.hoanTac(chu, () => { sua(id, b).then(() => toast.push('ok', t('Đã hoàn tác'))).catch(baoLoi); }, { key: `hang-muc-${id}` });
  /** Nút một bấm (▲ ▼ Ẩn Hiện): lưu ngay, `lui` = lần gửi của Hoàn tác, `ve` = nút nhận lại tiêu điểm. */
  const bam = async (id: number, b: object, chu: string, lui: object, ve: string[]) => {
    if (dang) return;
    setDang(true); veLai.current = ve;
    try { await sua(id, b); hoanTac(chu, id, lui); } catch (e) { baoLoi(e); } finally { setDang(false); }
  };
  const luu = async () => {
    if (!nhap || dang) return;
    const ten = nhap.ten.trim();
    if (!ten) { setNhap({ ...nhap, loi: t('Hạng mục phải có tên.') }); return; }
    if (ten === nhap.cu) { bo(); return; }
    setDang(true);
    try {
      if (nhap.id === 'moi') {
        const moi = (await goi(api.post<DsNhom>('/mgmt-tasks/nhom', { ten, branchId: nhap.cn, hangMuc: khacCua(lon) }))).find((g) => g.ten === ten && g.branchId === nhap.cn && g.hangMuc === khacCua(lon));
        if (moi) hoanTac(t('Đã thêm {ten}', { ten }), moi.id, { an: true });
      } else {
        const cu = nhap.cu ?? rows.find((g) => g.id === nhap.id)?.ten;   // null = vừa 409: so với tên mới tải
        await sua(nhap.id, { ten, tenCu: cu });
        hoanTac(t('Đã đổi tên hạng mục'), nhap.id, { ten: cu, tenCu: ten });
      }
      bo();
    } catch (e: any) {
      /* 409: người khác vừa đổi tên → tải tên mới, giữ chữ đang gõ; bấm Lưu lần nữa là lưu đè có chủ ý. */
      if (e?.status === 409) r.reload();
      setNhap({ ...nhap, ...(e?.status === 409 && { cu: null }), loi: e?.message ?? t('Không lưu được') });
    } finally { setDang(false); }
  };
  const bo = () => { veLai.current = [nhap?.id === 'moi' ? 'them' : `ten-${nhap?.id}`]; setNhap(); };

  const oGo = (n: Nhap) => (
    <>
      <input autoFocus className="field -ml-2.5 w-[calc(100%+10px)] max-w-[280px]" maxLength={60} aria-label={t('Tên hạng mục')} value={n.ten} readOnly={dang}
        aria-invalid={!!n.loi} aria-describedby={n.loi ? 'hang-muc-loi' : undefined} onChange={(e) => setNhap({ ...n, ten: e.target.value, loi: undefined })}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); void luu(); }
          if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (!dang) bo(); }
        }} />
      {n.loi && <span id="hang-muc-loi" role="alert" className="mt-1 block text-xs text-late">{n.loi}</span>}
    </>
  );
  const nutGo = (chu: string) => (
    <span className="flex justify-end gap-1.5">
      <button type="button" className={NUT} disabled={dang} onClick={bo}>{t('Huỷ')}</button>
      <button type="button" className={`${NUT} btn-primary`} disabled={dang} onClick={() => void luu()}>{chu}</button>
    </span>
  );
  const nutCua = (g: NhomViec) => {
    if (!quanTri || !g.coTheSua) return g.an && <span className="text-faint">{t('Đã ẩn')}</span>;
    if (g.an) return <button type="button" data-ve={`hien-${g.id}`} className={NUT} onClick={() => void bam(g.id, { an: false }, t('Đã hiện {ten}', { ten: g.ten }), { an: true }, [`an-${g.id}`])}>{t('Hiện')}</button>;
    if (nhap?.id === g.id) return nutGo(t('Lưu'));
    const mui = (h: 'len' | 'xuong', doi: -1 | 1) => (
      <button type="button" data-ve={`${h}-${g.id}`} className={VUONG} aria-label={t(h === 'len' ? 'Lên: {ten}' : 'Xuống: {ten}', { ten: g.ten })} disabled={!coKe(rows, g, doi)}
        onClick={() => void bam(g.id, { doi }, t('Đã đổi thứ tự'), { doi: -doi }, h === 'len' ? [`len-${g.id}`, `xuong-${g.id}`] : [`xuong-${g.id}`, `len-${g.id}`])}><MuiTen h={h} /></button>
    );
    return (
      <span className="flex justify-end gap-1.5">{mui('len', -1)}{mui('xuong', 1)}
        <button type="button" data-ve={`an-${g.id}`} className={NUT} onClick={() => void bam(g.id, { an: true }, t('Đã ẩn {ten}', { ten: g.ten }), { an: false }, [`hien-${g.id}`])}>{t('Ẩn')}</button>
      </span>
    );
  };
  const dong = (m: (typeof muc)[number]) => {
    const g = m.nhom;
    const dangSua = !!g && nhap?.id === g.id;
    return (
      <tr key={m.khoa} className={g?.an ? 'text-faint' : undefined}>
        <OBang c={TEN} className={O}>
          {dangSua ? oGo(nhap) : g && !g.an && quanTri && g.coTheSua
            ? <button type="button" data-ve={`ten-${g.id}`} title={t('Đổi tên')} disabled={!!nhap} onClick={() => setNhap({ id: g.id, ten: g.ten, cn: g.branchId, cu: g.ten })}
                className="-ml-[11px] max-w-full cursor-text break-words rounded-lg border border-transparent bg-transparent px-2.5 py-1 text-left font-semibold hover:border-[color:var(--line-strong)] disabled:cursor-default disabled:border-transparent">{dich(m.ten)}</button>
            : <span className={`break-words ${g?.an ? 'font-medium' : 'font-semibold'}`}>{dich(m.ten)}</span>}
        </OBang>
        <OBang c={CN} className={O}>{g?.tenCn ?? t('Mọi chi nhánh')}</OBang>
        <OBang c={VIEC} className={O}>{dem && (dem[m.khoa] ?? 0)}</OBang>
        <OBang c={NUT_COT} className={O}>{g ? nutCua(g) : <span className="text-faint">{t('Có sẵn')}</span>}</OBang>
      </tr>
    );
  };

  const dongThem = nhap?.id === 'moi' ? (
    <tr>
      <OBang c={TEN} className={O}>{oGo(nhap)}</OBang>
      <OBang c={CN} className={O}>
        <OChonThuong aria-label={t('Dùng ở')} className="w-full" value={nhap.cn ?? ''} disabled={dang} onChange={(e) => setNhap({ ...nhap, cn: e.target.value ? Number(e.target.value) : null, loi: undefined })}>
          <option value="">{t('Mọi chi nhánh')}</option>
          {cacCn.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </OChonThuong>
      </OBang>
      <OBang c={VIEC} className={O} />
      <OBang c={NUT_COT} className={O}>{nutGo(t('Thêm'))}</OBang>
    </tr>
  ) : (
    <tr><td colSpan={4} className={`td ${O}`}>
      <button type="button" data-ve="them" className="link border-0 bg-transparent p-0 font-semibold disabled:opacity-45" disabled={!!nhap} onClick={() => setNhap({ id: 'moi', ten: '', cn: null, cu: null })}>{t('+ Thêm hạng mục')}</button>
    </td></tr>
  );

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
      <section ref={khung} className="card min-w-0 self-start overflow-clip" aria-label={t('Hạng mục công việc')}>
        <header className="flex h-[52px] items-center border-b px-[18px]" style={{ borderColor: 'var(--line)' }}>
          <h2 className="h-khoi m-0 text-base font-bold">{t('Hạng mục công việc')}</h2>
        </header>
        <div className="grid sm:grid-cols-[232px_minmax(0,1fr)]">
          <div className="grid content-start gap-0.5 border-r p-2" style={{ borderColor: 'var(--line)' }}>
            {NHOM_HM.map((n) => (
              <button key={n} type="button" aria-pressed={n === lon} onClick={() => setLon(n)}
                className="flex h-[42px] items-center justify-between gap-2 rounded-lg border-0 bg-transparent px-3 text-left text-sm font-medium hover:bg-[color:var(--surface-2)] aria-pressed:bg-[color:var(--accent-soft)] aria-pressed:font-semibold aria-pressed:text-[color:var(--accent)]">
                <span className="truncate">{NHOM_VIEC_LABEL[n]}</span><span className="font-normal tabular-nums text-faint">{mucNhoCua(n, hien).length}</span></button>
            ))}
          </div>
          <div className={KHUNG_BANG}>
            <Bang<(typeof muc)[number] | 'them'> ten={t('Hạng mục công việc')} cot={COT} khung={false} the375={false} khoa={(m) => (m === 'them' ? m : m.khoa)}
              hang={[...muc.slice(0, -1), ...(quanTri ? ['them' as const] : []), ...muc.slice(-1), ...daAn]} hangRieng={(m) => (m === 'them' ? dongThem : dong(m))} />
          </div>
        </div>
      </section>
      <NhatKyMuc muc="hang-muc" quanTri={quanTri} />
    </div>
  );
}
