import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { kyHieuDoan, lienKetAnToan, phanTichChu, type Doan } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';

/**
 * N126 ② (chủ SP 02/12, mockup v30 `vb()` d9 · d13 · d22): MỘT cách hiện + MỘT ô soạn cho mọi Mô tả / Kết quả. Lưu vẫn là chuỗi ký hiệu nhẹ
 * (`shared/domain/chuDinhDang.ts`) — dữ liệu cũ đọc được; người dùng KHÔNG thấy ký hiệu (hiện = đậm / nghiêng / gạch chân / danh sách / link thật).
 * Không innerHTML với chữ người dùng: hiện bằng phần tử React, ô soạn dựng DOM bằng createElement + textContent; link chỉ http / https / mailto.
 */

function DoanChu({ ds }: { ds: Doan[] }) {
  return <>{ds.map((d, i) => (d.k === 'chu' ? d.chu
    : d.k === 'b' ? <b key={i}><DoanChu ds={d.con} /></b>
      : d.k === 'i' ? <i key={i}><DoanChu ds={d.con} /></i>
        : d.k === 'u' ? <u key={i}><DoanChu ds={d.con} /></u>
          : d.k === 'a' && <a key={i} className="link" href={d.href} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}><DoanChu ds={d.con} /></a>))}</>;
}

/** Hiện chữ đã định dạng (giữ xuống dòng). Dòng `- ` liền nhau = một danh sách. Một dòng = phần tử trong dòng. */
export function ChuNhe({ chu }: { chu: string }) {
  const ks = phanTichChu(chu);
  if (ks.length === 1 && ks[0].k === 'dong') return <DoanChu ds={ks[0].doan} />;   // một dòng: giữ trong dòng (chỗ hiện chữ ngắn không đổi bố cục)
  return <>{ks.map((k, i) => (k.k === 'ds'
    ? <ul key={i} className="chu-ds">{k.muc.map((m, j) => <li key={j}><DoanChu ds={m} /></li>)}</ul>
    : <span key={i} className="block">{k.doan.length ? <DoanChu ds={k.doan} /> : ' '}</span>))}</>;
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
      const ul = document.createElement('ul');
      for (const m of k.muc) { const li = document.createElement('li'); dungDoan(m, li); if (!m.length) li.appendChild(document.createElement('br')); ul.appendChild(li); }
      goc.appendChild(ul);
    } else {
      const div = document.createElement('div');
      dungDoan(k.doan, div);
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
type Dong = { ds: boolean; doan: Doan[] };
function docKhoi(el: Element, out: Dong[]) {
  let dong: Doan[] = [];
  let co = false;
  const day = () => { out.push({ ds: false, doan: dong }); dong = []; co = false; };
  for (const n of el.childNodes) {
    if (n instanceof HTMLElement && KHOI.has(n.tagName)) { if (co) day(); docKhoi(n, out); continue; }
    if (n instanceof HTMLElement && (n.tagName === 'UL' || n.tagName === 'OL')) {
      if (co) day();
      for (const li of n.children) out.push({ ds: true, doan: [...li.childNodes].flatMap(docDoan) });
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
  const dong = out.map((d) => `${d.ds ? '- ' : ''}${kyHieuDoan(d.doan)}`.replace(/\s+$/, ''));
  while (dong.length && !dong[dong.length - 1]) dong.pop();
  return dong.join('\n');
}

/* Hàm (không hằng): nhãn qua `t()` lúc vẽ — đổi ngôn ngữ không cần tải lại. */
const nutDinhDang = (): readonly { lenh: 'bold' | 'italic' | 'underline' | 'insertUnorderedList'; nhan: string; hien: ReactNode; phim?: string }[] => [
  { lenh: 'bold', nhan: t('Đậm'), hien: <b>B</b>, phim: 'Ctrl+B' },
  { lenh: 'italic', nhan: t('Nghiêng'), hien: <i className="font-serif">I</i>, phim: 'Ctrl+I' },
  { lenh: 'underline', nhan: t('Gạch chân'), hien: <u>U</u>, phim: 'Ctrl+U' },
  { lenh: 'insertUnorderedList', nhan: t('Danh sách'), hien: <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4 fill-none stroke-current" strokeWidth={1.6}><path d="M6 4h7M6 8h7M6 12h7" /><circle cx="3" cy="4" r=".9" fill="currentColor" /><circle cx="3" cy="8" r=".9" fill="currentColor" /><circle cx="3" cy="12" r=".9" fill="currentColor" /></svg> },
];
const ICON_LINK = <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4 fill-none stroke-current" strokeWidth={1.6} strokeLinecap="round"><path d="M6.8 9.2a2.6 2.6 0 0 0 3.7 0l2.2-2.2a2.6 2.6 0 0 0-3.7-3.7l-.9.9" /><path d="M9.2 6.8a2.6 2.6 0 0 0-3.7 0L3.3 9a2.6 2.6 0 0 0 3.7 3.7l.9-.9" /></svg>;

/**
 * Ô SOẠN có định dạng (thay textarea): soạn trực quan — B · I · U · danh sách · link (thanh dưới ô, mockup v30), Ctrl + B / I / U, dán = chữ trơn.
 * `value` / `onChange` là chuỗi ký hiệu như textarea; đổi `value` từ ngoài (Huỷ, tải lại) thì vẽ lại. `cuoiThanh`: nút riêng của nơi dùng (Huỷ · Lưu) bên phải thanh.
 * Rời ô sang thanh / ô link KHÔNG tính là rời (nơi dùng lưu khi rời cả khối: `onBlur` của khối kiểm `relatedTarget`).
 */
export function OSoan({ id, value, onChange, placeholder, ariaLabel, invalid, describedBy, readOnly, onKeyDown, onBlur, cuoiThanh, thanhThem, thap, toiDa }: {
  id?: string; value: string; onChange: (v: string) => void; placeholder?: string; ariaLabel?: string; invalid?: boolean; describedBy?: string; readOnly?: boolean;
  onKeyDown?: (e: KeyboardEvent<HTMLDivElement>) => void; /** Rời CẢ ô (kể cả thanh, ô link) — như onBlur của textarea. */ onBlur?: () => void; cuoiThanh?: ReactNode; /** Nút thêm của nơi dùng ngay sau 🔗 (vd 📎 đính tệp vào việc — chủ SP 03/12). */ thanhThem?: ReactNode; /** Ô gọn (form có nhiều ô): cao tối thiểu 72 thay 96. */ thap?: boolean;
  /** Trần ký tự (thay `maxLength` của textarea): quá thì báo ngay dưới ô (máy chủ vẫn chặn). */ toiDa?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const cuoi = useRef<string | null>(null);
  const vung = useRef<Range | null>(null);
  const [bat, setBat] = useState<ReadonlySet<string>>(new Set());
  const [link, setLink] = useState<{ url: string; loi: boolean } | null>(null);
  useLayoutEffect(() => { const el = ref.current; if (el && value !== cuoi.current) { dungDom(value, el); cuoi.current = value; } }, [value]);
  const doc = () => { const el = ref.current; if (!el) return; const v = docDom(el); cuoi.current = v; if (v !== value) onChange(v); };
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
      trangThai();
    };
    document.addEventListener('selectionchange', f);
    return () => document.removeEventListener('selectionchange', f);
  }, []);
  const lenh = (l: string, gt?: string) => {
    if (readOnly) return;
    ref.current?.focus();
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
    <div className={`vb-soan ${thap ? 'thap' : ''}`} onBlur={onBlur && ((e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) onBlur(); })}>
      <div ref={ref} id={id} role="textbox" aria-multiline="true" aria-label={ariaLabel} aria-invalid={invalid || undefined} aria-describedby={describedBy} aria-readonly={readOnly || undefined}
        contentEditable={!readOnly} suppressContentEditableWarning tabIndex={0} className={`vb-soan-o ${trong ? 'trong' : ''}`} data-goi-y={placeholder}
        onInput={doc} onKeyUp={trangThai} onMouseUp={trangThai}
        onPaste={(e) => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); }}
        onDrop={(e) => e.preventDefault()}
        onKeyDown={onKeyDown} />
      <div className="vb-thanh" role="toolbar" aria-label={t('Định dạng')} onMouseDown={(e) => { if (!(e.target as HTMLElement).closest('input, .vb-thanh-phai')) e.preventDefault(); }}>
        {nutDinhDang().map((n) => (
          <button key={n.lenh} type="button" aria-label={n.nhan} title={n.phim ? `${n.nhan} (${n.phim})` : n.nhan} aria-pressed={bat.has(n.lenh)} disabled={readOnly}
            onClick={() => lenh(n.lenh)}>{n.hien}</button>
        ))}
        <button type="button" aria-label={t('Liên kết')} title={t('Liên kết')} aria-expanded={!!link} disabled={readOnly} onClick={moLink}>{ICON_LINK}</button>
        {thanhThem}
        {cuoiThanh && <span className="vb-thanh-phai">{cuoiThanh}</span>}
      </div>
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
