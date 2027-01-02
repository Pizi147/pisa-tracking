import { useCallback, useEffect, useRef, useState, type KeyboardEvent as KE } from 'react';
import { createPortal } from 'react-dom';
import { ApiError, api } from '../lib/api.ts';
import { goiGop } from '../lib/useApi.ts';
import { hoanTacXoa } from '../lib/thungRac.ts';
import { fmtDateTime } from '../lib/format.ts';
import { useToast } from './Toast.tsx';
import { ATTACHMENT_MAX_BYTES, MIME_ANH_XEM, type KhoiTep } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';

/**
 * N244 (chủ SP 17/12, mockup v43): HÀNG ẢNH DƯỚI Ô CHỮ — dán (Ctrl+V) / kéo thả / 📎 ảnh vào ô `OSoan` → ô ảnh nhỏ (đang tải · xong · lỗi Thử lại),
 * số 1, 2, 3 cố định theo lúc dán, ✕ gỡ theo quyền (thùng rác + Hoàn tác), bấm ảnh → xem to phủ trang (← → Esc · Tải về · Gỡ ảnh).
 * Ảnh là dòng `attachments` mang `khoi` (ô chữ) — không nằm trong chuỗi chữ; tải lên NGAY khi dán (bản ghi đã có) nên chữ đang gõ không bị đụng (luật (a) của attachments.ts).
 * Nháp (chưa có bản ghi): ảnh chờ, `taiLen(id)` sau khi lưu bản ghi. Ảnh nén ở trình duyệt (cạnh dài ≤ 1600 px, WebP / JPEG 0,85; GIF giữ nguyên).
 */

export type TepO = {
  id: number; kind: 'file' | 'link'; displayName: string; href: string; mimeType: string | null;
  uploadedBy: number; uploadedByName: string | null; createdAt: string; khoi?: string | null;
};

export const laAnh = (r: TepO) => r.kind === 'file' && !!r.mimeType && MIME_ANH_XEM.includes(r.mimeType);
/** Ảnh của ô `khoi` (hàng ảnh). */
const laAnhCuaO = (r: TepO, khoi: KhoiTep) => laAnh(r) && r.khoi === khoi;
/** Tệp còn lại — dòng tệp / chip như cũ (ảnh cũ chưa thuộc ô nào cũng ở đây: N244 [XM] 1). */
export const laTepDong = (r: TepO) => !(laAnh(r) && r.khoi);

/** Số cố định: tên lưu "Ảnh 3…" (gỡ ảnh không đánh số lại; Hoàn tác trả đúng số). Tên khác → thứ tự. */
const SO = /^Ảnh (\d+)\b/;
const soCua = (ds: readonly TepO[]) => ds.map((r, i) => Number(SO.exec(r.displayName)?.[1]) || i + 1);
const DUOI: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' };
const CANH_TOI_DA = 1600;

/** Nén ảnh ở trình duyệt: cạnh dài ≤ 1600 px, WebP (không có thì JPEG) 0,85. GIF / ảnh đã nhỏ giữ nguyên; nén ra to hơn thì giữ bản gốc. */
async function nenAnh(f: File): Promise<Blob> {
  if (f.type === 'image/gif' || !f.type.startsWith('image/')) return f;
  let bm: ImageBitmap;
  try { bm = await createImageBitmap(f); } catch { return f; }
  const k = Math.min(1, CANH_TOI_DA / Math.max(bm.width, bm.height));
  if (k === 1 && f.size <= 1024 * 1024) { bm.close(); return f; }
  const c = document.createElement('canvas');
  c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k);
  c.getContext('2d')?.drawImage(bm, 0, 0, c.width, c.height);
  bm.close();
  const ra = (loai: string) => new Promise<Blob | null>((ok) => c.toBlob(ok, loai, 0.85));
  let b = await ra('image/webp');
  if (!b || b.type !== 'image/webp') b = await ra('image/jpeg');
  return b && b.size < f.size ? b : f;
}

/** Tên lưu: "Ảnh 3.webp" (dán) · "Ảnh 3 · IMG_1234.jpg" (chọn tệp có tên). */
function tenAnh(so: number, b: Blob, goc: File): string {
  const duoi = DUOI[b.type] ?? 'png';
  const ten = goc.name && !/^image\.\w+$/i.test(goc.name) ? goc.name.replace(/\.[^.]+$/, '').replace(/[\\/]/g, ' ').slice(0, 120) : '';
  return ten ? `Ảnh ${so} · ${ten}.${duoi}` : `Ảnh ${so}.${duoi}`;
}

/** Nơi không đọc tệp cùng chi tiết: tải tệp của bản ghi khi mở — hai ô của cùng bản ghi mở cùng lúc dùng chung một request. */
const dangLay = new Map<string, Promise<TepO[]>>();
function layTep(ownerType: string, ownerId: number): Promise<TepO[]> {
  const k = `${ownerType}:${ownerId}`;
  let p = dangLay.get(k);
  if (!p) {
    p = goiGop<{ rows: TepO[] }>(`/attachments?ownerType=${ownerType}&ownerId=${ownerId}`).then((r) => r.rows).finally(() => dangLay.delete(k));
    dangLay.set(k, p);
  }
  return p;
}

type Dang = { key: number; so: number; file: File; url: string; tt: 'cho' | 'tai' | 'loi' | 'qua' | 'xong'; loi?: string; id?: number };

export function useAnhO({ ownerType, ownerId, khoi, tenO, tep, onDoi }: {
  ownerType: string;
  /** null = nháp: ảnh chờ tới `taiLen(id)`. */
  ownerId: number | null;
  khoi: KhoiTep;
  /** Tên ô trong toast / xem to ("Mô tả", "Kết quả"…). */
  tenO: string;
  /** Tệp của bản ghi (đọc cùng chi tiết — không gọi thêm). Không truyền = hook tự tải khi mở (bản ghi chưa đọc tệp cùng chi tiết). */
  tep?: readonly TepO[];
  /** Sau khi thêm / gỡ: nơi dùng tải lại chi tiết. */
  onDoi?: () => void;
}) {
  const toast = useToast();
  const [dang, setDangS] = useState<Dang[]>([]);
  const dangRef = useRef<Dang[]>([]);
  const setDang = (f: (d: Dang[]) => Dang[]) => { dangRef.current = f(dangRef.current); setDangS(dangRef.current); };
  const seq = useRef(0);
  const moi = useRef<number[]>([]);
  useEffect(() => () => { for (const d of dangRef.current) URL.revokeObjectURL(d.url); }, []);

  const [tepTai, setTepTai] = useState<TepO[] | null>(null);
  const tuTai = tep === undefined && ownerId != null;
  const taiLai = useCallback(() => { if (tuTai) layTep(ownerType, ownerId!).then(setTepTai, () => { /* lỗi đọc: hàng ảnh trống, chữ vẫn dùng được */ }); }, [tuTai, ownerType, ownerId]);
  useEffect(taiLai, [taiLai]);
  const doi = () => { taiLai(); onDoi?.(); };
  const anh = (tep ?? tepTai ?? []).filter((r) => laAnhCuaO(r, khoi)).sort((a, b) => a.id - b.id);
  const so = soCua(anh);
  const coId = new Set(anh.map((r) => r.id));
  /* Ảnh vừa tải xong giữ ô tạm tới khi chi tiết tải lại có dòng đó (không nháy). */
  const hienDang = dang.filter((d) => !(d.tt === 'xong' && d.id && coId.has(d.id)));
  useEffect(() => {
    const thua = dangRef.current.filter((d) => d.tt === 'xong' && d.id && coId.has(d.id));
    if (!thua.length) return;
    for (const d of thua) URL.revokeObjectURL(d.url);
    setDang((ds) => ds.filter((d) => !thua.includes(d)));
  });

  const patch = (key: number, p: Partial<Dang>) => setDang((ds) => ds.map((d) => (d.key === key ? { ...d, ...p } : d)));
  const bo = (key: number) => setDang((ds) => { const d = ds.find((x) => x.key === key); if (d) URL.revokeObjectURL(d.url); return ds.filter((x) => x.key !== key); });

  const gui = async (key: number, id: number | readonly number[], im = false) => {
    const d = dangRef.current.find((x) => x.key === key);
    if (!d || d.tt === 'qua') return;
    patch(key, { tt: 'tai', loi: undefined });
    try {
      let rowId = 0;
      for (const oid of typeof id === 'number' ? [id] : id) {   // nhiều bản ghi (ghi vi phạm cho nhiều HV một lần): mỗi bản một bản ảnh
        const form = new FormData();
        form.append('ownerType', ownerType); form.append('ownerId', String(oid)); form.append('khoi', khoi); form.append('file', d.file);
        const row = await api.upload<{ id: number }>('/attachments/file', form);
        moi.current.push(row.id); rowId = row.id;
      }
      patch(key, { tt: 'xong', id: rowId });
      if (!im) doi();
      if (!im && ownerId == null) bo(key);   // Thử lại ảnh của nháp đã gửi: ảnh về bản ghi, rời ô soạn
    } catch (e) {
      patch(key, { tt: 'loi', loi: e instanceof ApiError ? e.message : t('mất kết nối') });
    }
  };

  /** Dán / kéo thả / chọn: mỗi ảnh lấy số kế tiếp, nén, rồi tải (bản ghi đã có) hoặc chờ (nháp). */
  const them = async (files: readonly File[]) => {
    let n = Math.max(0, ...so, ...dangRef.current.map((d) => d.so));
    for (const goc of files) {
      if (!goc.type.startsWith('image/')) continue;
      const key = (seq.current += 1), s = (n += 1);
      setDang((ds) => [...ds, { key, so: s, file: goc, url: URL.createObjectURL(goc), tt: ownerId ? 'tai' : 'cho' }]);
      const b = await nenAnh(goc);
      const file = new File([b], tenAnh(s, b, goc), { type: b.type || goc.type });
      if (file.size > ATTACHMENT_MAX_BYTES) {
        patch(key, { file, tt: 'qua', loi: goc.type === 'image/gif' ? t('quá 4 MB nên không gửi kèm (ảnh động không thu nhỏ được)') : t('quá 4 MB nên không gửi kèm') });
        continue;
      }
      patch(key, { file });
      if (ownerId) void gui(key, ownerId);
    }
  };
  const idSau = useRef<number | readonly number[] | null>(null);
  const thuLai = (key: number) => { const id = ownerId ?? idSau.current; if (id) void gui(key, id); };
  /** Nháp: sau khi bản ghi có id (hoặc nhiều id — mỗi bản ghi một bản ảnh) — tải mọi ảnh chờ / lỗi. Trả số ảnh còn lỗi (nơi dùng giữ panel mở / báo). */
  const taiLen = async (id: number | readonly number[]): Promise<number> => {
    idSau.current = id;
    const cho = dangRef.current.filter((x) => x.tt === 'cho' || x.tt === 'loi');
    for (const d of cho) await gui(d.key, id, true);
    if (cho.length) doi();   // một lần đọc lại cho cả lô
    /* Ô soạn nháp không đọc tệp của bản ghi mới: ảnh đã tải rời ô (bản ghi tự hiện chúng); ảnh lỗi ở lại + Thử lại. */
    if (ownerId == null) setDang((ds) => ds.filter((d) => { if (d.tt !== 'xong') return true; URL.revokeObjectURL(d.url); return false; }));
    moi.current = [];
    return dangRef.current.filter((x) => x.tt === 'loi').length;
  };

  const go = async (r: TepO) => {
    const n = so[anh.indexOf(r)] ?? 0;
    try {
      const x = await api.del<{ thungRacId?: number }>(`/attachments/${r.id}`);
      moi.current = moi.current.filter((i) => i !== r.id);
      doi();
      hoanTacXoa(toast, x?.thungRacId, t('Đã gỡ ảnh {n} · {o}', { n, o: tenO }), () => doi());
    } catch (e) { toast.push('error', e instanceof ApiError ? e.message : t('Không gỡ được ảnh — thử lại.')); }
  };

  /** Lưu xong: ảnh mới dán thành ảnh của bản ghi (Huỷ lần sau không bỏ chúng). Trả id ảnh dán trong lượt — Hoàn tác lần lưu đó gỡ chúng (`boAnhVuaDan`). */
  const chot = () => { const ids = moi.current; moi.current = []; return ids; };
  /** Huỷ khi đang sửa: bỏ cả ảnh mới dán trong lượt sửa (thùng rác) + Hoàn tác. */
  const huyMoi = async () => {
    for (const d of dangRef.current) URL.revokeObjectURL(d.url);
    setDang(() => []);
    const ids = moi.current; moi.current = [];
    if (!ids.length) return;
    const rac: number[] = [];
    for (const id of ids) { try { const x = await api.del<{ thungRacId?: number }>(`/attachments/${id}`); if (x?.thungRacId) rac.push(x.thungRacId); } catch { /* đã gỡ ở nơi khác */ } }
    doi();
    const key = `bo-anh-${rac.join('-')}`;
    toast.hoanTac(t('Đã bỏ {n} ảnh mới dán · {o}', { n: ids.length, o: tenO }), async () => {
      try { for (const id of rac) await api.post(`/thung-rac/${id}/khoi-phuc`); doi(); toast.push('ok', t('Đã khôi phục'), { key }); }
      catch (e: any) { doi(); toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.'), { key }); }
    }, { key });
  };

  return {
    anh, so, dang: hienDang, tenO, them, thuLai, taiLen, go, chot, huyMoi, boDang: bo,
    /** Còn ảnh đang tải / chờ / lỗi — đóng panel thì hỏi như "chưa lưu". */
    conDo: hienDang.some((d) => d.tt === 'tai' || d.tt === 'cho' || d.tt === 'loi'),
    coAnh: anh.length > 0 || hienDang.length > 0,
    /** Có ảnh mới dán trong lượt sửa này (chưa `chot` / `huyMoi`). */ coMoi: moi.current.length > 0,
  };
}
export type AnhO = ReturnType<typeof useAnhO>;

/** N244 ③ (PR-39): Hoàn tác một lần Lưu chữ → gỡ luôn ảnh dán trong lần sửa đó (vào thùng rác). Không cần hook còn sống (panel đã đóng vẫn gỡ); nơi gọi tải lại. */
export async function boAnhVuaDan(ids: readonly number[]) {
  for (const id of ids) { try { await api.del(`/attachments/${id}`); } catch { /* đã gỡ ở nơi khác */ } }
}

const IC = {
  x: <svg aria-hidden viewBox="0 0 12 12"><path d="M3 3l6 6M9 3l-6 6" /></svg>,
  canh: <svg aria-hidden viewBox="0 0 12 12"><path d="M6 1.5 11 10.5H1z" /><path d="M6 5v2.5M6 9v.01" /></svg>,
  tai: <svg aria-hidden viewBox="0 0 16 16"><path d="M8 2.5v8M4.5 7 8 10.5 11.5 7M3 13.5h10" /></svg>,
  go: <svg aria-hidden viewBox="0 0 16 16"><path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5" /></svg>,
  trai: <svg aria-hidden viewBox="0 0 20 20"><path d="M12.5 4.5 7 10l5.5 5.5" /></svg>,
  phai: <svg aria-hidden viewBox="0 0 20 20"><path d="M7.5 4.5 13 10l-5.5 5.5" /></svg>,
};

/** Dòng báo ảnh lỗi của một ô — ô soạn đặt DƯỚI cả khung (sau thanh định dạng, v43 A1); chỉ xem: dưới hàng ảnh. */
export function LoiHangAnh({ o }: { o: AnhO }) {
  const loi = o.dang.find((d) => d.tt === 'loi' || d.tt === 'qua');
  if (!loi) return null;
  return <p className="hang-anh-loi" role="alert">{loi.tt === 'qua' ? t('Ảnh {n} {ly}.', { n: loi.so, ly: loi.loi ?? '' }) : t('Ảnh {n} chưa tải được: {ly}. Chữ đang gõ vẫn còn.', { n: loi.so, ly: loi.loi ?? '' })}</p>;
}

/**
 * Hàng ảnh của một ô. `soan` = trong khung ô soạn (giữa chữ và thanh định dạng); không thì dưới phần chữ đang xem.
 * `coTheGo(r)`: được gỡ ảnh này không (máy chủ vẫn kiểm: người sửa được bản ghi / người dán; bình luận: người viết).
 */
export function HangAnh({ o, coTheGo, soan }: { o: AnhO; coTheGo: (r: TepO) => boolean; soan?: boolean }) {
  const [xem, setXem] = useState<number | null>(null);
  const ulRef = useRef<HTMLUListElement>(null);
  const traVe = useRef<number | null>(null);
  if (!o.coAnh) return null;
  const dangTai = o.dang.filter((d) => d.tt === 'tai').length;
  const focusSau = (i: number) => requestAnimationFrame(() => {
    const ds = ulRef.current?.querySelectorAll<HTMLElement>('.anh-nut');
    (ds?.[Math.min(i, ds.length - 1)] ?? ulRef.current?.closest('.vb-soan')?.querySelector<HTMLElement>('.vb-soan-o'))?.focus();
  });
  const goAnh = (r: TepO) => { const i = o.anh.indexOf(r); void o.go(r).then(() => focusSau(i)); };
  return (
    <>
      {/* Bấm khe giữa ảnh không mở chế độ sửa của khối chữ cha. */}
      <ul ref={ulRef} className={`hang-anh${soan ? ' hang-anh-soan' : ''}`} aria-label={t('Ảnh · {o}', { o: o.tenO })} onClick={(e) => e.stopPropagation()}>
        {o.anh.map((r, i) => (
          <li key={r.id} className="anh-o">
            <button type="button" className="anh-nut" aria-label={t('Xem ảnh {n} to', { n: o.so[i] })} onClick={() => { traVe.current = i; setXem(i); }}>
              <img src={r.href} alt="" loading="lazy" />
            </button>
            <span className="anh-so" aria-hidden>{o.so[i]}</span>
            {coTheGo(r) && <button type="button" className="anh-x" aria-label={t('Gỡ ảnh {n}', { n: o.so[i] })} title={t('Gỡ ảnh {n}', { n: o.so[i] })} onClick={() => goAnh(r)}>{IC.x}</button>}
          </li>
        ))}
        {o.dang.map((d) => (
          <li key={`d${d.key}`} className={`anh-o${d.tt === 'tai' || d.tt === 'cho' ? ' dang-tai' : d.tt === 'loi' || d.tt === 'qua' ? ' tai-loi' : ''}`} data-anh-tt={d.tt}>
            <span className="anh-nut" aria-label={d.tt === 'tai' ? t('Ảnh {n}, đang tải', { n: d.so }) : d.tt === 'cho' ? t('Ảnh {n}, gửi kèm khi lưu', { n: d.so }) : d.tt === 'xong' ? t('Ảnh {n}', { n: d.so }) : t('Ảnh {n}, tải lỗi', { n: d.so })} role="img" onClick={d.tt === 'loi' ? () => o.thuLai(d.key) : undefined}>   {/* v43 A1: cả ô lỗi là vùng bấm Thử lại (nút Thử lại cho bàn phím) */}
              <img src={d.url} alt="" />
            </span>
            <span className="anh-so" aria-hidden>{d.so}</span>
            {d.tt === 'tai' && <span className="anh-tt"><span className="vong" aria-hidden /><b>{t('Đang tải')}</b></span>}
            {d.tt === 'cho' && <span className="anh-tt"><b>{t('Chờ lưu')}</b></span>}
            {d.tt === 'loi' && <span className="anh-tt"><b>{IC.canh}{t('Tải lỗi')}</b><button type="button" className="anh-thu" aria-label={t('Thử lại ảnh {n}', { n: d.so })} onClick={() => o.thuLai(d.key)}>{t('Thử lại')}</button></span>}
            {d.tt === 'qua' && <span className="anh-tt"><b>{IC.canh}{t('Quá 4 MB')}</b></span>}
            {d.tt !== 'tai' && d.tt !== 'xong' && <button type="button" className="anh-x" aria-label={t('Bỏ ảnh {n}', { n: d.so })} title={t('Bỏ ảnh {n}', { n: d.so })} onClick={() => o.boDang(d.key)}>{IC.x}</button>}
          </li>
        ))}
      </ul>
      {/* Một vùng thông báo cho cả hàng (không đọc "Đang tải" lặp từng ô). */}
      <span className="sr-only" role="status">{dangTai ? t('Đang tải {n} ảnh', { n: dangTai }) : ''}</span>
      {!soan && <LoiHangAnh o={o} />}
      {xem != null && o.anh[xem] && (
        <XemTo o={o} i={xem} setI={setXem} coTheGo={coTheGo}
          onDong={() => { setXem(null); const i = traVe.current ?? 0; requestAnimationFrame(() => ulRef.current?.querySelectorAll<HTMLElement>('.anh-nut')[i]?.focus()); }}
          onGo={(r) => { const i = o.anh.indexOf(r); setXem(null); void o.go(r).then(() => focusSau(i)); }} />
      )}
    </>
  );
}

/** Xem to phủ trang (không panel lồng panel): ← → trong ảnh của CÙNG ô, Esc / ✕ đóng, giữ focus trong hộp; 375: vuốt ngang, chạm đúp phóng to. */
function XemTo({ o, i, setI, coTheGo, onDong, onGo }: {
  o: AnhO; i: number; setI: (i: number) => void; coTheGo: (r: TepO) => boolean; onDong: () => void; onGo: (r: TepO) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const cham = useRef<number | null>(null);
  const [phong, setPhong] = useState(false);
  const r = o.anh[i], n = o.so[i];
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('.xem-to-dong')?.focus();
    const cu = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = cu; };
  }, []);
  useEffect(() => setPhong(false), [i]);
  const di = (j: number) => { if (j >= 0 && j < o.anh.length) setI(j); };
  const phim = (e: KE<HTMLDivElement>) => {
    if (e.key === 'Escape') { e.preventDefault(); onDong(); }
    else if (e.key === 'ArrowLeft') di(i - 1);
    else if (e.key === 'ArrowRight') di(i + 1);
    else if (e.key === 'Tab') {
      const ds = [...(ref.current?.querySelectorAll<HTMLElement>('button:not(:disabled), a[href]') ?? [])];
      const dau = ds[0], cuoi = ds[ds.length - 1];
      if (e.shiftKey && document.activeElement === dau) { e.preventDefault(); cuoi?.focus(); }
      else if (!e.shiftKey && document.activeElement === cuoi) { e.preventDefault(); dau?.focus(); }
      return;
    } else return;
    e.stopPropagation();
  };
  const nguon = [o.tenO, r.uploadedByName && t('{ai} dán {luc}', { ai: r.uploadedByName, luc: fmtDateTime(r.createdAt) })].filter(Boolean).join(' · ');
  return createPortal(
    /* Sự kiện trong portal vẫn nổi lên cây React (khối chữ cha mở chế độ sửa khi bấm, panel đóng khi Esc) — chặn ở đây. */
    <div ref={ref} className="xem-to" role="dialog" aria-modal="true" aria-label={t('Ảnh {n}', { n })} onKeyDown={phim}
      onClick={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()}>
      <div className="xem-to-dau">
        <div className="xem-to-ten"><b>{t('Ảnh {n}', { n })}</b><span>{nguon}</span></div>
        <a className="xem-to-nut" href={r.href} download={r.displayName} aria-label={t('Tải về')}>{IC.tai}<span className="chu-nut">{t('Tải về')}</span></a>
        {coTheGo(r) && <button type="button" className="xem-to-nut nut-go" aria-label={t('Gỡ ảnh {n}', { n })} onClick={() => onGo(r)}>{IC.go}<span className="chu-nut">{t('Gỡ ảnh')}</span></button>}
        <button type="button" className="xem-to-nut xem-to-dong" aria-label={t('Đóng (Esc)')} title={t('Đóng (Esc)')} onClick={onDong}>{IC.x}</button>
      </div>
      <div className={`xem-to-giua${phong ? ' phong-to' : ''}`} onDoubleClick={() => setPhong((p) => !p)}
        onTouchStart={(e) => { cham.current = e.touches.length === 1 ? e.touches[0].clientX : null; }}
        onTouchEnd={(e) => { if (cham.current == null || phong) return; const dx = e.changedTouches[0].clientX - cham.current; cham.current = null; if (Math.abs(dx) > 50) di(dx < 0 ? i + 1 : i - 1); }}>
        <img src={r.href} alt={[t('Ảnh {n}', { n }), o.tenO, r.uploadedByName].filter(Boolean).join(' · ')} />
      </div>
      <div className="xem-to-duoi">
        <button type="button" className="xem-to-qua ve-trai" aria-label={t('Ảnh trước')} disabled={i === 0} onClick={() => di(i - 1)}>{IC.trai}</button>
        {o.anh.map((x, j) => (
          <button key={x.id} type="button" className="xem-to-anh-nho" aria-label={t('Ảnh {n}', { n: o.so[j] })} aria-current={j === i} onClick={() => di(j)}><img src={x.href} alt="" /></button>
        ))}
        <span className="xem-to-so">{i + 1}/{o.anh.length}</span>
        <button type="button" className="xem-to-qua ve-phai" aria-label={t('Ảnh sau')} disabled={i === o.anh.length - 1} onClick={() => di(i + 1)}>{IC.phai}</button>
      </div>
    </div>,
    document.body,
  );
}
