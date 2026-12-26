import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { chuanHoaDan, dauTang, docDongDiem, fmtBand, kyHieuDoan, lienKetAnToan, LINK_TRON, phanTichChu, soOverall, TANG_TOI_DA, type Doan } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import { HangAnh, LoiHangAnh, type AnhO, type TepO } from './HangAnh.tsx';

/**
 * N126 ② (chủ SP 02/12, mockup v30 `vb()` d9 · d13 · d22): MỘT cách hiện + MỘT ô soạn cho mọi Mô tả / Kết quả. Lưu vẫn là chuỗi ký hiệu nhẹ
 * (`shared/domain/chuDinhDang.ts`) — dữ liệu cũ đọc được; người dùng KHÔNG thấy ký hiệu (hiện = đậm / nghiêng / gạch chân / danh sách / link thật).
 * Không innerHTML với chữ người dùng: hiện bằng phần tử React, ô soạn dựng DOM bằng createElement + textContent; link chỉ http / https / mailto.
 */

/** N244: link trơn (`https://…`, `www.…`) trong chữ hiện thành link bấm được — chỉ khi hiện, chuỗi lưu giữ nguyên. Trong `<a>` có sẵn thì không bọc lại. */
function ChuLink({ chu }: { chu: string }) {
  const out: ReactNode[] = [];
  let i = 0;
  for (const m of chu.matchAll(LINK_TRON)) {
    const href = lienKetAnToan(m[0]);
    if (!href) continue;
    if (m.index > i) out.push(chu.slice(i, m.index));
    out.push(<a key={m.index} className="link" href={href} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>{m[0]}</a>);
    i = m.index + m[0].length;
  }
  if (!out.length) return <>{chu}</>;
  if (i < chu.length) out.push(chu.slice(i));
  return <>{out}</>;
}

function DoanChu({ ds, trongLink }: { ds: Doan[]; trongLink?: boolean }) {
  return <>{ds.map((d, i) => (d.k === 'chu' ? (trongLink ? d.chu : <ChuLink key={i} chu={d.chu} />)
    : d.k === 'b' ? <b key={i}><DoanChu ds={d.con} trongLink={trongLink} /></b>
      : d.k === 'i' ? <i key={i}><DoanChu ds={d.con} trongLink={trongLink} /></i>
        : d.k === 'u' ? <u key={i}><DoanChu ds={d.con} trongLink={trongLink} /></u>
          : d.k === 'a' && <a key={i} className="link" href={d.href} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}><DoanChu ds={d.con} trongLink /></a>))}</>;
}

/** Điểm · kỳ vọng của lượt trong panel việc (bước "Máy báo SOS" của Tuyến) — ô Overall ghi thiếu bao nhiêu so với kỳ vọng lúc đó. */
export const DiemLuot = createContext<{ overall: number | null; kyVong: number | null } | null>(null);

/** v60 đề xuất 2 (N375): dòng điểm máy ghi thành từng ô. `nang`: kỹ năng thiếu nhiều nhất. */
function ODiemMoTa({ o }: { o: NonNullable<ReturnType<typeof docDongDiem>> }) {
  const luot = useContext(DiemLuot);
  const nhat = Math.max(...o.map((x) => x.thieu));
  return <li className="chu-o-diem">{o.map((x) => {
    const ov = x.ten === 'Overall' ? soOverall(x.so, luot) : undefined;
    return <span key={x.ten} className={x.thieu > 0 && x.thieu === nhat ? 'nang' : undefined}>{x.ten} <b>{x.so ?? t('Đạt')}{ov && <i> {ov}</i>}</b>{ov !== undefined && <> <small>{t('Kỳ vọng {kv}', { kv: fmtBand(luot!.kyVong) })}</small></>}</span>;
  })}</li>;
}

/** Hiện chữ đã định dạng (giữ xuống dòng). Dòng `- ` liền nhau = một danh sách. Một dòng = phần tử trong dòng. */
export function ChuNhe({ chu, oDiem }: { chu: string; /** Mô tả trong panel việc: dòng điểm thành từng ô (`docDongDiem`). */ oDiem?: boolean }) {
  const ks = phanTichChu(chu);
  if (ks.length === 1 && ks[0].k === 'dong' && !ks[0].tang) return <DoanChu ds={ks[0].doan} />;   // một dòng: giữ trong dòng (chỗ hiện chữ ngắn không đổi bố cục)
  return <>{ks.map((k, i) => (k.k === 'ds'
    ? (k.so
      ? <ol key={i} start={k.so} className="chu-ds chu-so">{k.muc.map((m, j) => <li key={j} data-tang={m.tang || undefined}><DoanChu ds={m.doan} /></li>)}</ol>
      : <ul key={i} className="chu-ds">{k.muc.map((m, j) => { const o = oDiem && !m.tang ? docDongDiem(m.doan) : null; return o ? <ODiemMoTa key={j} o={o} /> : <li key={j} data-tang={m.tang || undefined}><DoanChu ds={m.doan} /></li>; })}</ul>)
    : <span key={i} className="block" data-tang={k.tang || undefined}>{k.doan.length ? <DoanChu ds={k.doan} /> : ' '}</span>))}</>;
}

/* ---- ô soạn: chuỗi ký hiệu ⇄ DOM ---- */

function dungDoan(ds: Doan[], cha: Node) {
  for (const d of ds) {
    if (d.k === 'chu') { cha.appendChild(document.createTextNode(d.chu)); continue; }
    const el = document.createElement(d.k);
    if (d.k === 'a') el.setAttribute('href', d.href);
    dungDoan(d.con, el);
    cha.appendChild(el);
  }
}
function dungDom(chu: string, goc: HTMLElement) {
  goc.replaceChildren();
  if (!chu) return;
  for (const k of phanTichChu(chu)) {
    if (k.k === 'ds') {
      const ul = document.createElement(k.so ? 'ol' : 'ul');
      if (ul instanceof HTMLOListElement && k.so) ul.start = k.so;
      for (const m of k.muc) { const li = document.createElement('li'); datTang(li, m.tang); dungDoan(m.doan, li); if (!m.doan.length) li.appendChild(document.createElement('br')); ul.appendChild(li); }
      goc.appendChild(ul);
    } else {
      const div = document.createElement('div');
      datTang(div, k.tang);
      dungDoan(k.doan, div);
      const cuoi = div.lastChild;
      if (cuoi instanceof Text) cuoi.data = cuoi.data.replace(/ $/, '\u00a0');   // nhãn điền sẵn "Nhãn: ": dấu cách thường ở cuối dòng bị trình duyệt nuốt, gõ tiếp dính vào nhãn
      if (!k.doan.length) div.appendChild(document.createElement('br'));
      goc.appendChild(div);
    }
  }
}

const KHOI = new Set(['DIV', 'P']);
function docDoan(n: Node): Doan[] {
  if (n.nodeType === Node.TEXT_NODE) return n.textContent ? [{ k: 'chu', chu: n.textContent.replace(/ /g, ' ') }] : [];
  if (!(n instanceof HTMLElement)) return [];
  if (n.tagName === 'BR') return [{ k: 'chu', chu: ' ' }];
  const con = [...n.childNodes].flatMap(docDoan);
  const tag = n.tagName, st = n.style;
  if (tag === 'B' || tag === 'STRONG' || Number(st.fontWeight) >= 600 || st.fontWeight === 'bold') return [{ k: 'b', con }];
  if (tag === 'I' || n.localName === 'em' || st.fontStyle === 'italic') return [{ k: 'i', con }];
  if (tag === 'U' || st.textDecoration.includes('underline') || st.textDecorationLine.includes('underline')) return [{ k: 'u', con }];
  if (tag === 'A') { const h = lienKetAnToan(n.getAttribute('href') ?? ''); return h ? [{ k: 'a', href: h, con }] : con; }
  return con;
}
type Dong = { ds: boolean; /** Số của mục đầu danh sách số chứa dòng này. */ so?: number; tang: number; doan: Doan[] };
/** N188: tầng thụt của một dòng nằm ở `data-tang` của khối (div / li) — Enter tách khối thì dòng mới giữ tầng. */
function datTang(el: HTMLElement, tang: number) { if (tang > 0) el.dataset.tang = String(Math.min(TANG_TOI_DA, tang)); else delete el.dataset.tang; }
const tangCua = (el: Element, md = 0) => (el instanceof HTMLElement && el.dataset.tang != null ? Math.min(TANG_TOI_DA, Number(el.dataset.tang) || 0) : md);
function docKhoi(el: Element, out: Dong[], tang = 0) {
  let dong: Doan[] = [];
  let co = false;
  const day = () => { out.push({ ds: false, tang, doan: dong }); dong = []; co = false; };
  for (const n of el.childNodes) {
    if (n instanceof HTMLElement && KHOI.has(n.tagName)) { if (co) day(); docKhoi(n, out, tangCua(n, tang)); continue; }
    if (n instanceof HTMLElement && (n.tagName === 'UL' || n.tagName === 'OL')) {
      if (co) day();
      for (const li of n.children) out.push({ ds: true, so: n instanceof HTMLOListElement ? n.start : undefined, tang: tangCua(li), doan: [...li.childNodes].flatMap(docDoan) });
      continue;
    }
    if (n instanceof HTMLElement && n.tagName === 'BR') { day(); continue; }
    dong.push(...docDoan(n)); co = true;
  }
  if (co) day();
}
/** DOM của ô soạn → chuỗi lưu (bỏ dòng trống cuối). */
function docDom(goc: HTMLElement): string {
  const out: Dong[] = [];
  docKhoi(goc, out);
  let stt = 0;
  const dong = out.map((d, i) => {
    const chu = kyHieuDoan(d.doan).replace(/^\s+|\s+$/g, '');   // dấu cách đầu dòng là tầng thụt — chữ gõ đầu dòng không đổi tầng
    stt = d.ds && d.so ? (out[i - 1]?.ds && out[i - 1]?.so ? stt + 1 : d.so) : 0;   // N244: danh sách số đánh liên tiếp từ mục đầu khi lưu
    return d.ds ? `${dauTang(d.tang)}${d.so ? `${stt}.` : '-'} ${chu}`.trimEnd() : chu && dauTang(d.tang) + chu;
  });
  while (dong.length && !dong[dong.length - 1]) dong.pop();
  return dong.join('\n');
}

/* Hàm (không hằng): nhãn qua `t()` lúc vẽ — đổi ngôn ngữ không cần tải lại. */
const nutDinhDang = (): readonly { lenh: 'bold' | 'italic' | 'underline' | 'insertUnorderedList' | 'insertOrderedList'; nhan: string; hien: ReactNode; phim?: string }[] => [
  { lenh: 'bold', nhan: t('Đậm'), hien: <b>B</b>, phim: 'Ctrl+B' },
  { lenh: 'italic', nhan: t('Nghiêng'), hien: <i className="font-serif">I</i>, phim: 'Ctrl+I' },
  { lenh: 'underline', nhan: t('Gạch chân'), hien: <u>U</u>, phim: 'Ctrl+U' },
  { lenh: 'insertUnorderedList', nhan: t('Danh sách'), hien: <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4 fill-none stroke-current" strokeWidth={1.6}><path d="M6 4h7M6 8h7M6 12h7" /><circle cx="3" cy="4" r=".9" fill="currentColor" /><circle cx="3" cy="8" r=".9" fill="currentColor" /><circle cx="3" cy="12" r=".9" fill="currentColor" /></svg> },
  /* N244: danh sách đánh số (mockup v43 a2). */
  { lenh: 'insertOrderedList', nhan: t('Danh sách số'), hien: <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4 fill-none stroke-current" strokeWidth={1.6}><path d="M7 4h6.5M7 8h6.5M7 12h6.5" /><text x="1" y="5.6" fontSize="5.2" fontWeight="700" fill="currentColor" stroke="none">1</text><text x="1" y="9.6" fontSize="5.2" fontWeight="700" fill="currentColor" stroke="none">2</text><text x="1" y="13.6" fontSize="5.2" fontWeight="700" fill="currentColor" stroke="none">3</text></svg> },
];
/**
 * N188 ② (chủ SP 10/12): con trỏ đặt bằng chuột / lúc mở ô / sau Enter → chữ gõ tiếp KHÔNG mang đậm · nghiêng · gạch chân của chữ bên cạnh.
 * Gốc lỗi: trình duyệt đặt con trỏ ở mép `<b>` (cuối dòng đậm — Mô tả lập sẵn "**Nhãn:** …", ô mở đặt con trỏ cuối chữ) nên gõ tiếp thành đậm.
 * Định dạng chỉ bật bằng B · I · U / Ctrl + B · I · U. Chữ đã có không đổi: chỉ tắt kiểu gõ tại con trỏ.
 */
function boKieuGo(goc: HTMLElement) {
  const s = window.getSelection();
  if (!s?.rangeCount || !s.isCollapsed || !goc.contains(s.anchorNode)) return;
  try {
    document.execCommand('styleWithCSS', false, 'false');
    for (const k of ['bold', 'italic', 'underline']) if (document.queryCommandState(k)) document.execCommand(k);
  } catch { /* trình duyệt không hỗ trợ */ }
}
const laKhoi = (n: Node): n is HTMLElement => n instanceof HTMLElement && (KHOI.has(n.tagName) || n.tagName === 'UL' || n.tagName === 'OL');
/** Chữ gõ thẳng vào ô (chưa nằm trong khối dòng) → bọc từng dòng vào div để gắn được tầng; giữ nguyên chỗ chọn. */
function bocDong(goc: HTMLElement) {
  if (![...goc.childNodes].some((n) => !laKhoi(n))) return;
  const s = window.getSelection()!;
  const [a, ao, f, fo] = [s.anchorNode, s.anchorOffset, s.focusNode, s.focusOffset];
  let div: HTMLElement | null = null;
  for (const n of [...goc.childNodes]) {
    if (laKhoi(n)) { div = null; continue; }
    if (!div) { div = document.createElement('div'); goc.insertBefore(div, n); }
    div.appendChild(n);
    if (n.nodeName === 'BR') div = null;
  }
  if (a && f && a !== goc && f !== goc) s.setBaseAndExtent(a, ao, f, fo);
}
/**
 * N188 ①: Tab = thụt dòng vào một tầng, Shift + Tab = lùi ra (dòng thường và mục danh sách). Tab giữa / cuối dòng (không chọn chữ) KHÔNG thụt
 * → focus đi tiếp như thường: người dùng bàn phím vẫn thoát ô bằng Tab; Shift + Tab ở dòng tầng 0 cũng đi lùi như thường.
 * Trả về true khi đã thụt / lùi (nơi gọi chặn Tab mặc định).
 */
function thut(goc: HTMLElement, buoc: 1 | -1): boolean {
  const s = window.getSelection();
  if (!s?.rangeCount || !goc.contains(s.anchorNode)) return false;
  if (!goc.childNodes.length) { const d = document.createElement('div'); d.appendChild(document.createElement('br')); goc.appendChild(d); s.collapse(d, 0); }
  bocDong(goc);
  const r = s.getRangeAt(0);
  const la = (b: HTMLElement) => !b.querySelector('div, p, li');
  let ds: HTMLElement[];
  if (r.collapsed) {
    const n = r.startContainer === goc ? goc.childNodes[Math.min(r.startOffset, goc.childNodes.length - 1)] : r.startContainer;
    const b = (n instanceof Element ? n : n.parentElement)?.closest<HTMLElement>('div, p, li');
    if (!b || b === goc || !goc.contains(b)) return false;
    if (buoc > 0) { const truoc = document.createRange(); truoc.setStart(b, 0); truoc.setEnd(r.startContainer, r.startOffset); if (truoc.toString()) return false; }
    ds = [b];
  } else ds = [...goc.querySelectorAll<HTMLElement>('div, p, li')].filter((b) => la(b) && r.intersectsNode(b));
  const doi = ds.filter((b) => (buoc > 0 ? tangCua(b) < TANG_TOI_DA : tangCua(b) > 0));
  doi.forEach((b) => datTang(b, tangCua(b) + buoc));
  return doi.length > 0;
}

/**
 * N244: chữ dán nhiều dòng (Zalo / Word, đã `chuanHoaDan`) → DOM ô soạn: dòng `- ` thành danh sách, `1. ` thành danh sách số, dòng khác giữ nguyên chữ.
 * Dựng bằng nút chữ (textContent) — dấu `*` `_` trong chữ dán không thành định dạng.
 */
function dungDan(chu: string): DocumentFragment {
  const f = document.createDocumentFragment();
  let ds: HTMLElement | null = null;
  for (const l of chu.split('\n')) {
    const m = /^\s*(?:(-)|(\d{1,3})\.) (.*)$/.exec(l);
    if (m) {
      const tag = m[1] ? 'UL' : 'OL';
      let o = ds as HTMLElement | null;
      if (o?.tagName !== tag) { o = document.createElement(tag); if (o instanceof HTMLOListElement) o.start = Number(m[2]) || 1; f.appendChild(o); ds = o; }
      const li = document.createElement('li'); li.textContent = m[3]; o.appendChild(li);
      continue;
    }
    ds = null;
    const d = document.createElement('div');
    if (l) d.textContent = l; else d.appendChild(document.createElement('br'));
    f.appendChild(d);
  }
  return f;
}
const anhTrong = (dt: DataTransfer | null) => [...(dt?.files ?? [])].filter((f) => f.type.startsWith('image/'));

const ICON_LINK = <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4 fill-none stroke-current" strokeWidth={1.6} strokeLinecap="round"><path d="M6.8 9.2a2.6 2.6 0 0 0 3.7 0l2.2-2.2a2.6 2.6 0 0 0-3.7-3.7l-.9.9" /><path d="M9.2 6.8a2.6 2.6 0 0 0-3.7 0L3.3 9a2.6 2.6 0 0 0 3.7 3.7l.9-.9" /></svg>;

/**
 * Ô SOẠN có định dạng (thay textarea): soạn trực quan — B · I · U · danh sách · link (thanh dưới ô, mockup v30), Ctrl + B / I / U, dán = chữ trơn.
 * `value` / `onChange` là chuỗi ký hiệu như textarea; đổi `value` từ ngoài (Huỷ, tải lại) thì vẽ lại. `cuoiThanh`: nút riêng của nơi dùng (Huỷ · Lưu) bên phải thanh.
 * Rời ô sang thanh / ô link KHÔNG tính là rời (nơi dùng lưu khi rời cả khối: `onBlur` của khối kiểm `relatedTarget`).
 */
const ICON_KEP = <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4 fill-none stroke-current" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"><path d="M10.5 4.5 5.6 9.4a1.6 1.6 0 0 0 2.3 2.3l5-5a3 3 0 0 0-4.3-4.3l-5 5a4.4 4.4 0 0 0 6.2 6.2l4.2-4.2" /></svg>;

export function OSoan({ id, value, onChange, placeholder, ariaLabel, invalid, describedBy, readOnly, onKeyDown, onBlur, cuoiThanh, thanhThem, thap, toiDa, anh, viDu }: {
  /** Đợt 39b: ví dụ mờ sau dòng chỉ có nhãn — ["Nhãn:", ví dụ]. */ viDu?: readonly (readonly [string, string])[];
  id?: string; value: string; onChange: (v: string) => void; placeholder?: string; ariaLabel?: string; invalid?: boolean; describedBy?: string; readOnly?: boolean;
  onKeyDown?: (e: KeyboardEvent<HTMLDivElement>) => void; /** Rời CẢ ô (kể cả thanh, ô link) — như onBlur của textarea. */ onBlur?: () => void; cuoiThanh?: ReactNode; /** Nút thêm của nơi dùng ngay sau 🔗 (vd 📎 đính tệp vào việc — chủ SP 03/12). */ thanhThem?: ReactNode; /** Ô gọn (form có nhiều ô): cao tối thiểu 72 thay 96. */ thap?: boolean;
  /** Trần ký tự (thay `maxLength` của textarea): quá thì báo ngay dưới ô (máy chủ vẫn chặn). */ toiDa?: number;
  /** N244: hàng ảnh của ô (`useAnhO`) — dán / kéo thả ảnh vào ô thành ảnh nhỏ dưới chữ, trong khung ô. Không có = dán chỉ lấy chữ như cũ. */
  anh?: { o: AnhO; coTheGo: (r: TepO) => boolean };
}) {
  const ref = useRef<HTMLDivElement>(null);
  const cuoi = useRef<string | null>(null);
  const vung = useRef<Range | null>(null);
  /** N188 ②: con trỏ vừa do bàn phím / nút định dạng đặt → giữ kiểu gõ (B rồi gõ = đậm); chuột / mở ô → bỏ kiểu gõ (`boKieuGo`). */
  const giuKieu = useRef(false);
  const [bat, setBat] = useState<ReadonlySet<string>>(new Set());
  const [link, setLink] = useState<{ url: string; loi: boolean } | null>(null);
  useLayoutEffect(() => { const el = ref.current; if (el && value !== cuoi.current) { dungDom(value, el); cuoi.current = value; } }, [value]);
  /** Bật / tắt ví dụ mờ từng dòng. Gọi cả sau mỗi lần gõ: Enter chép luôn thuộc tính sang dòng mới. */
  const danhVi = () => {
    if (!viDu) return;
    for (const d of ref.current?.children ?? []) if (d instanceof HTMLElement) {
      const v = viDu.find(([n]) => n === d.textContent?.replace(/\u00a0/g, ' ').trim())?.[1];
      if (v) d.dataset.viDu = v; else delete d.dataset.viDu;
    }
  };
  useLayoutEffect(danhVi);
  const doc = () => { const el = ref.current; if (!el) return; danhVi(); const v = docDom(el); cuoi.current = v; if (v !== value) onChange(v); };
  const trangThai = () => {
    const s = new Set<string>();
    try { for (const n of nutDinhDang()) if (document.queryCommandState(n.lenh)) s.add(n.lenh); } catch { /* trình duyệt không hỗ trợ: thôi tô */ }
    setBat(s);
  };
  useEffect(() => {
    /* Nhớ chỗ con trỏ cuối cùng trong ô (bấm 🔗 chuyển focus sang ô link — gắn link về đúng chỗ này). */
    const f = () => {
      const el = ref.current; const sl = window.getSelection();
      if (!el || document.activeElement !== el) return;
      if (sl?.rangeCount && el.contains(sl.anchorNode)) vung.current = sl.getRangeAt(0).cloneRange();
      if (!giuKieu.current) boKieuGo(el);
      trangThai();
    };
    document.addEventListener('selectionchange', f);
    return () => document.removeEventListener('selectionchange', f);
  }, []);
  const lenh = (l: string, gt?: string) => {
    if (readOnly) return;
    ref.current?.focus();
    giuKieu.current = true;
    document.execCommand('styleWithCSS', false, 'false');
    document.execCommand(l, false, gt);
    doc(); trangThai();
  };
  const moLink = () => {
    if (readOnly) return;
    const s = window.getSelection();
    if (s?.rangeCount && ref.current?.contains(s.anchorNode)) vung.current = s.getRangeAt(0).cloneRange();
    setLink({ url: '', loi: false });
  };
  const ganLink = () => {
    if (!link) return;
    const h = lienKetAnToan(link.url);
    if (!h) { setLink({ ...link, loi: true }); return; }
    const el = ref.current!;
    el.focus();
    const s = window.getSelection()!;
    s.removeAllRanges();
    if (vung.current && el.contains(vung.current.startContainer)) s.addRange(vung.current); else { const r = document.createRange(); r.selectNodeContents(el); r.collapse(false); s.addRange(r); }
    if (s.isCollapsed) {
      const a = document.createElement('a'); a.setAttribute('href', h); a.textContent = link.url.trim();
      const r = s.getRangeAt(0); r.insertNode(a); r.setStartAfter(a); r.collapse(true); s.removeAllRanges(); s.addRange(r);
    } else document.execCommand('createLink', false, h);
    setLink(null); doc();
  };
  const trong = !value;
  return (
    /* N188 ② gốc lỗi chính: ô nằm trong <label> (Field, form Giao việc…) → bấm chuột vào ô thì trình duyệt "kích hoạt nhãn" = bấm hộ nút đầu tiên
       trong nhãn = nút B → mỗi cú bấm bật / tắt đậm. Huỷ hành vi mặc định của click (trừ nút, ô nhập) để bấm chuột chỉ đặt con trỏ. */
    <div className={`vb-soan ${thap ? 'thap' : ''}`} onClick={(e) => { const x = (e.target as Element).closest('button, input, select, textarea, label'); if (!x || !e.currentTarget.contains(x)) e.preventDefault(); }} onBlur={onBlur && ((e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) onBlur(); })}>
      <div ref={ref} id={id} role="textbox" aria-multiline="true" aria-label={ariaLabel} aria-invalid={invalid || undefined} aria-describedby={describedBy} aria-readonly={readOnly || undefined}
        contentEditable={!readOnly} suppressContentEditableWarning tabIndex={0} className={`vb-soan-o ${viDu ? '[&>[data-vi-du]]:after:text-[color:var(--o-nhap-goi-y)] [&>[data-vi-du]]:after:content-[attr(data-vi-du)]' : ''} ${trong ? 'trong' : ''} ${anh?.o.coAnh ? 'co-anh' : ''}`} data-goi-y={placeholder}
        onInput={(e) => { if ((e.nativeEvent as InputEvent).inputType === 'insertParagraph') boKieuGo(e.currentTarget); doc(); }} onKeyUp={trangThai} onMouseUp={trangThai}
        onMouseDown={() => { giuKieu.current = false; }} onFocus={() => { giuKieu.current = false; }}
        onPaste={(e) => {
          e.preventDefault();
          if (readOnly) return;
          /* N244: ảnh trong lần dán → hàng ảnh (chữ đi kèm, vd từ Word, vẫn vào ô); chữ Zalo / Word giữ xuống dòng + gạch đầu dòng, bỏ màu / phông. */
          const hinh = anhTrong(e.clipboardData);
          if (hinh.length && anh) void anh.o.them(hinh);
          const chu = chuanHoaDan(e.clipboardData.getData('text/plain'));
          if (!chu) return;
          if (!chu.includes('\n')) { document.execCommand('insertText', false, chu); return; }
          const tam = document.createElement('div'); tam.appendChild(dungDan(chu));
          document.execCommand('insertHTML', false, tam.innerHTML);
          doc();
        }}
        onDragOver={(e) => { if (anh && !readOnly && [...e.dataTransfer.items].some((i) => i.kind === 'file')) e.preventDefault(); }}
        onDrop={(e) => { e.preventDefault(); const hinh = anhTrong(e.dataTransfer); if (hinh.length && anh && !readOnly) void anh.o.them(hinh); }}
        onKeyDown={(e) => {
          giuKieu.current = true;
          if (e.key === 'Tab' && !e.ctrlKey && !e.altKey && !e.metaKey && !readOnly && thut(e.currentTarget, e.shiftKey ? -1 : 1)) { e.preventDefault(); doc(); return; }
          onKeyDown?.(e);
        }} />
      {anh && <HangAnh o={anh.o} coTheGo={anh.coTheGo} soan />}
      <div className="vb-thanh" role="toolbar" aria-label={t('Định dạng')} onMouseDown={(e) => { if (!(e.target as HTMLElement).closest('input, .vb-thanh-phai')) e.preventDefault(); }}>
        {nutDinhDang().map((n) => (
          <button key={n.lenh} type="button" aria-label={n.nhan} title={n.phim ? `${n.nhan} (${n.phim})` : n.nhan} aria-pressed={bat.has(n.lenh)} disabled={readOnly}
            onClick={() => lenh(n.lenh)}>{n.hien}</button>
        ))}
        <button type="button" aria-label={t('Liên kết')} title={t('Liên kết')} aria-expanded={!!link} disabled={readOnly} onClick={moLink}>{ICON_LINK}</button>
        {thanhThem ?? (anh && <label className="vb-nut-anh" aria-label={t('Đính ảnh')} title={t('Đính ảnh')} aria-disabled={readOnly || undefined}>
          {/* N244 (v43 A4): ô không có 📎 riêng (bình luận…) — chọn ảnh từ máy / thư viện điện thoại (khó dán). */}
          <input type="file" accept="image/*" multiple className="sr-only" disabled={readOnly} onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ''; if (f.length) void anh.o.them(f); }} />{ICON_KEP}</label>)}
        {cuoiThanh && <span className="vb-thanh-phai">{cuoiThanh}</span>}
      </div>
      {anh && <LoiHangAnh o={anh.o} />}
      {toiDa != null && value.length > toiDa && <span role="alert" className="pt-1 text-[13px] font-semibold text-late">{t('Quá {n} ký tự — bớt chữ để lưu', { n: value.length - toiDa })}</span>}
      {link && (
        <div className="vb-link">
          <input className="field" type="url" inputMode="url" autoFocus aria-label={t('Địa chỉ liên kết')} placeholder="https://…" value={link.url} aria-invalid={link.loi || undefined}
            onChange={(e) => setLink({ url: e.target.value, loi: false })}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); ganLink(); } if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setLink(null); ref.current?.focus(); } }} />
          <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[32px]" onClick={ganLink}>{t('Gắn link')}</button>
          <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[32px]" onClick={() => { setLink(null); ref.current?.focus(); }}>{t('Đóng')}</button>
          {link.loi && <span role="alert" className="basis-full text-[13px] font-semibold text-late">{t('Link phải bắt đầu bằng https:// hoặc mailto:')}</span>}
        </div>
      )}
    </div>
  );
}
