/**
 * DOM tối giản để React THẬT (`react-dom/client`) chạy ngoài trình duyệt: vẽ, effect, portal, bấm nút, gõ ô, phím. Không bố cục, không CSS, không focus tự động theo Tab.
 * Mọi biến toàn cục của trình duyệt đi qua tham số của gói, không ghi vào `globalThis` (tệp kiểm khác không bị ảnh hưởng).
 */
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const GOC = fileURLToPath(new URL('../../../../', import.meta.url));
type Nghe = { f: any; bat: boolean };

class Nut {
  childNodes: any[] = []; parentNode: any = null; nghe = new Map<string, Nghe[]>();
  constructor(public ownerDocument: any, public nodeType: number, public nodeName: string) {}
  get firstChild() { return this.childNodes[0] ?? null; }
  get lastChild() { return this.childNodes[this.childNodes.length - 1] ?? null; }
  get nextSibling(): any { const p = this.parentNode; return p ? p.childNodes[p.childNodes.indexOf(this) + 1] ?? null : null; }
  get parentElement() { return this.parentNode?.nodeType === 1 ? this.parentNode : null; }
  get isConnected(): boolean { let x: any = this; while (x.parentNode) x = x.parentNode; return x === this.ownerDocument; }
  insertBefore(n: any, moc: any) { n.parentNode?.removeChild(n); const i = moc ? this.childNodes.indexOf(moc) : this.childNodes.length; this.childNodes.splice(i, 0, n); n.parentNode = this; return n; }
  appendChild(n: any) { return this.insertBefore(n, null); }
  removeChild(n: any) { this.childNodes.splice(this.childNodes.indexOf(n), 1); n.parentNode = null; return n; }
  remove() { this.parentNode?.removeChild(this); }
  contains(n: any) { for (let x = n; x; x = x.parentNode) if (x === this) return true; return false; }
  addEventListener(l: string, f: any, o?: any) { const ds = this.nghe.get(l) ?? this.nghe.set(l, []).get(l)!; ds.push({ f, bat: o === true || !!o?.capture }); }
  removeEventListener(l: string, f: any) { this.nghe.set(l, (this.nghe.get(l) ?? []).filter((x) => x.f !== f)); }
  get textContent(): string { return this.childNodes.map((x) => x.textContent).join(''); }
  set textContent(v: string) { this.childNodes = []; if (v) this.appendChild(this.ownerDocument.createTextNode(v)); }
}
class Chu extends Nut {
  constructor(d: any, public data: string) { super(d, 3, '#text'); }
  get nodeValue() { return this.data; } set nodeValue(v: string) { this.data = v; }
  get textContent() { return this.data; } set textContent(v: string) { this.data = v; }
}
class PhanTu extends Nut {
  attrs = new Map<string, string>(); dataset: any = {}; namespaceURI = 'http://www.w3.org/1999/xhtml'; scrollTop = 0; scrollWidth = 0; clientWidth = 0; offsetHeight = 0; offsetWidth = 0;
  style: any = new Proxy({} as any, { get: (o, k) => (k === 'setProperty' ? (a: string, b: string) => { o[a] = b; } : k === 'removeProperty' ? () => {} : o[k] ?? '') });
  classList = { add() {}, remove() {}, toggle() {}, contains: () => false };
  constructor(d: any, ten: string) { super(d, 1, ten.toUpperCase()); }
  get tagName() { return this.nodeName; }
  setAttribute(ten: string, v: any) { const k = ten.toLowerCase(); this.attrs.set(k, String(v)); if (k === 'disabled' && this.ownerDocument?.activeElement === this) this.ownerDocument.activeElement = this.ownerDocument.body;   /* như trình duyệt: ô đang giữ con trỏ mà bị tắt thì con trỏ rơi, không có blur */ if (k.startsWith('data-')) this.dataset[k.slice(5)] = String(v); }
  getAttribute(k: string) { return this.attrs.get(k.toLowerCase()) ?? null; }
  hasAttribute(k: string) { return this.attrs.has(k.toLowerCase()); }
  removeAttribute(k: string) { this.attrs.delete(k.toLowerCase()); }
  toggleAttribute(k: string, co = !this.hasAttribute(k)) { if (co) this.setAttribute(k, ''); else this.removeAttribute(k); return co; }
  setAttributeNS(_: any, k: string, v: any) { this.setAttribute(k, v); }
  get children() { return this.childNodes.filter((x) => x.nodeType === 1); }
  get id() { return this.attrs.get('id') ?? ''; }
  get isContentEditable() { return this.attrs.get('contenteditable') === 'true'; }
  khop(chon: string): boolean {   // ponytail: chỉ `thẻ`, `.lớp`, `[a]`, `[a="b"]`, `cha con`, ghép dấu phẩy; đủ cho nguồn đang kiểm
    return chon.split(',').some((c) => { const day = c.trim().split(/\s+(?![^[]*\])/), m = /^([a-z0-9]*)((?:\.[\w-]+|\[[^\]]+\])*)$/i.exec(day.pop()!); if (!m || (!m[1] && !m[2])) return false;
      return (!m[1] || m[1].toUpperCase() === this.nodeName) && [...m[2].matchAll(/\[([\w-]+)(?:="([^"]*)")?\]/g)].every(([, k, v]) => this.attrs.has(k) && (v === undefined || this.attrs.get(k) === v))
        && [...m[2].replace(/\[[^\]]*\]/g, '').matchAll(/\.([\w-]+)/g)].every(([, l]) => (this.getAttribute('class') ?? '').split(/\s+/).includes(l))
        && (!day.length || !!this.parentNode?.closest?.(day.join(' '))); });
  }
  matches(c: string) { return this.khop(c); }
  closest(c: string): any { for (let x: any = this; x?.nodeType === 1; x = x.parentNode) if (x.khop(c)) return x; return null; }
  querySelectorAll(c: string): any[] { const ra: any[] = []; const di = (n: any) => n.childNodes.forEach((x: any) => { if (x.nodeType === 1) { if (x.khop(c)) ra.push(x); di(x); } }); di(this); return ra; }
  querySelector(c: string) { return this.querySelectorAll(c)[0] ?? null; }
  focus() { const d = this.ownerDocument, cu = d.activeElement; if (cu === this) return; if (cu && cu !== d.body && cu.isConnected) phat(cu, 'focusout', { relatedTarget: this }); d.activeElement = this; phat(this, 'focusin', { relatedTarget: cu }); }
  blur() { const d = this.ownerDocument; if (d.activeElement !== this) return; d.activeElement = d.body; phat(this, 'focusout', { relatedTarget: null }); }
  getBoundingClientRect() { return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0, x: 0, y: 0 }; }
  getClientRects() { return []; } scrollIntoView() {} scrollTo() {} select() {} setSelectionRange() {} click() { phat(this, 'click', { detail: 0 }); }
  set innerHTML(v: string) { this.textContent = v; } get innerHTML() { return this.textContent; }
}
/** Ô nhập: React theo dõi `value` qua accessor của lớp, nên giá trị phải là accessor. */
class ONhap extends PhanTu {
  gt = ''; tich = false; disabled = false; selectionStart = 0; selectionEnd = 0;
  get type() { return this.attrs.get('type') ?? 'text'; } set type(v: string) { this.attrs.set('type', v); }
  get value() { return this.gt; } set value(v: string) { this.gt = String(v); }
  get checked() { return this.tich; } set checked(v: boolean) { this.tich = v; }
}
class OVanBan extends PhanTu { gt = ''; disabled = false; selectionStart = 0; selectionEnd = 0; defaultValue = ''; type = 'textarea'; get value() { return this.gt; } set value(v: string) { this.gt = String(v); } }
class OChon extends PhanTu { gt = ''; disabled = false; multiple = false; type = 'select-one'; get options() { return this.querySelectorAll('option'); }
  get value() { return [...this.options].reverse().find((o) => o.selected)?.value ?? this.gt; } set value(v: string) { this.gt = String(v); for (const o of this.options) o.selected = o.value === this.gt; } }
class OMuc extends PhanTu { chon = false; get selected() { return this.chon; } set selected(v: boolean) { if (v) for (const o of this.closest('select')?.options ?? []) o.chon = false; this.chon = v; } disabled = false; get value() { return this.getAttribute('value') ?? this.textContent; } }
class KhungNhung extends PhanTu {}
class TheoDoi { observe() {} unobserve() {} disconnect() {} }

function phat(dich: any, loai: string, them: Record<string, unknown> = {}) {
  const duong: any[] = []; for (let x = dich; x; x = x.parentNode) duong.push(x);
  const cs = dich.ownerDocument?.defaultView; if (cs) duong.push(cs);
  const e: any = { type: loai, target: dich, bubbles: true, cancelable: true, timeStamp: Date.now(), button: 0, buttons: 0, eventPhase: 0, isTrusted: true, defaultPrevented: false, cancelBubble: false,
    preventDefault() { this.defaultPrevented = true; }, stopPropagation() { this.cancelBubble = true; }, stopImmediatePropagation() { this.cancelBubble = true; }, getModifierState: () => false, ...them };
  const goi = (ds: any[], bat: boolean) => { for (const x of ds) { if (e.cancelBubble) return; for (const n of [...(x.nghe.get(loai) ?? [])]) if (n.bat === bat) { e.currentTarget = x; (n.f.handleEvent ?? n.f).call(x, e); } } };
  goi([...duong].reverse(), true); goi(duong, false);
  return e;
}

/** Đóng gói `nguon` (tsx, đứng ở `web/src`) với React thật rồi mở trong DOM giả. `api(m, url, body)` đứng sau `fetch` giả: trả thân JSON, `{ ma, than }` cho lỗi. `nhanh`: chia thời gian `setTimeout` của mã web. */
export async function moDomGia(nguon: string, { api, nhanh = 1, toi = 7 }: { api?: (m: string, url: string, body?: any) => any; nhanh?: number; /** id người đang mở màn */ toi?: number } = {}) {
  const { build } = await import('esbuild' as string);
  const goi = await build({
    stdin: { resolveDir: path.join(GOC, 'web/src'), loader: 'tsx', contents: `export { createRoot } from 'react-dom/client'; export * as R from 'react';
      import { MemoryRouter } from 'react-router-dom'; import { SessionCtx } from './lib/session.tsx'; import { ToastProvider } from './ui/Toast.tsx';
      export const Vo = ({ children }) => <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><SessionCtx.Provider value={{ session: { demoDate: '2026-12-30', user: { id: ${toi}, fullName: 'Người Xem' } } }}><ToastProvider>{children}</ToastProvider></SessionCtx.Provider></MemoryRouter>;
      ${nguon}` },
    bundle: true, write: false, platform: 'browser', format: 'cjs', jsx: 'automatic', logLevel: 'silent', define: { 'import.meta.env': '{}', 'process.env.NODE_ENV': '"production"' },
    loader: { '.css': 'empty', '.svg': 'dataurl', '.png': 'dataurl', '.woff2': 'empty', '.ttf': 'empty' }, alias: { '@shared': path.join(GOC, 'shared') },
    plugins: [{ name: 'phien', setup(b: any) {
      const them = (loc: RegExp, doi: (s: string) => string) => b.onLoad({ filter: loc }, (a: any) => ({ loader: 'tsx', contents: doi(fs.readFileSync(a.path, 'utf8')), resolveDir: path.dirname(a.path) }));
      them(/lib[\\/]session\.tsx$/, (s) => `${s}\nexport { SessionCtx };`);
      /* Ô soạn B / I / U cần vùng chọn của trình duyệt: thay bằng textarea cùng giá trị, cùng sự kiện. */
      them(/ui[\\/]ChuDinhDang\.tsx$/, (s) => `${s.replace('export function OSoan(', 'export function OSoanThat(')}\nexport const OSoan = ({ id, value, onChange, ariaLabel, readOnly, onBlur, onKeyDown }: any) => <textarea id={id} aria-label={ariaLabel} readOnly={readOnly} value={value} onChange={(e) => onChange(e.target.value)} onBlur={onBlur} onKeyDown={onKeyDown} />;`);
    } }],
  });
  const doc: any = new Nut(null, 9, '#document'); doc.ownerDocument = doc;
  const tao = (ten: string) => { const k = ten.toLowerCase(); return new (k === 'input' ? ONhap : k === 'textarea' ? OVanBan : k === 'select' ? OChon : k === 'option' ? OMuc : PhanTu)(doc, ten); };
  Object.assign(doc, { createElement: tao, createElementNS: (_: any, k: string) => tao(k), createTextNode: (s: string) => new Chu(doc, s), createComment: (s: string) => new Chu(doc, s), hidden: false, visibilityState: 'visible', hasFocus: () => true, cookie: '', oninput: null,
    querySelector: (c: string) => doc.documentElement.querySelector(c), querySelectorAll: (c: string) => doc.documentElement.querySelectorAll(c), getElementById: (id: string) => doc.documentElement.querySelector(`[id="${id}"]`), execCommand: () => false, getSelection: () => null });
  doc.documentElement = doc.appendChild(tao('html')); doc.body = doc.documentElement.appendChild(tao('body')); doc.activeElement = doc.body;
  const kho = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, String(v)); }, removeItem: (k: string) => { m.delete(k); }, key: (i: number) => [...m.keys()][i] ?? null, get length() { return m.size; } }; };
  const cho = (f: any, ms = 0, ...a: any[]) => setTimeout(f, ms / nhanh, ...a);
  const cs: any = new Nut(null, 0, 'window');
  const bien: Record<string, any> = { document: doc, CSS: { escape: (x: string) => x }, navigator: { userAgent: 'gia', onLine: true, language: 'vi' }, location: { pathname: '/', search: '', hash: '', href: 'http://x/', origin: 'http://x' }, sessionStorage: kho(), localStorage: kho(), setTimeout: cho, clearTimeout,
    HTMLElement: PhanTu, Element: PhanTu, Node: Nut, HTMLIFrameElement: KhungNhung, HTMLInputElement: ONhap, HTMLTextAreaElement: OVanBan, HTMLSelectElement: OChon, ResizeObserver: TheoDoi, MutationObserver: TheoDoi, getComputedStyle: () => ({ getPropertyValue: () => '' }), matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    fetch: async (url: string, i: any = {}) => {
      const r = await (api ?? (() => null))(i.method ?? 'GET', String(url).replace(/^\/api/, ''), typeof i.body === 'string' ? JSON.parse(i.body) : undefined), ma = r?.ma ?? 200;
      return { ok: ma < 400, status: ma, headers: { get: () => null }, text: async () => JSON.stringify(r?.ma ? r.than : r ?? null) };
    },
    requestAnimationFrame: (f: any) => setTimeout(() => f(Date.now()), 0), cancelAnimationFrame: clearTimeout, getSelection: () => null, scrollTo() {}, history: { state: null, length: 1, pushState() {}, replaceState() {}, go() {}, scrollRestoration: 'auto' } };
  Object.assign(cs, bien, { innerWidth: 1440, innerHeight: 900, dispatchEvent() {} }); cs.window = cs; cs.self = cs; cs.top = cs; cs.parent = cs; doc.defaultView = cs;
  const m = { exports: {} as any };
  new Function('module', 'exports', 'require', 'window', ...Object.keys(bien), goi.outputFiles[0].text)(m, m.exports, createRequire(path.join(GOC, 'package.json')), cs, ...Object.values(bien));
  const hop = doc.body.appendChild(tao('div')), goc = m.exports.createRoot(hop);
  const yen = async (ms = 0) => { for (let i = 0; i < 6; i++) await new Promise((r) => setTimeout(r, i ? 0 : ms)); };
  const chuNut = (x: any) => (x.getAttribute('aria-label') ?? '') + '|' + x.textContent;
  const tim = (the: string, chu: string | RegExp) => doc.body.querySelectorAll(the).filter((x: any) => (typeof chu === 'string' ? chuNut(x).split('|').some((s: string) => s.trim() === chu) : chu.test(chuNut(x))));
  return {
    m: m.exports, doc, tim, yen, chu: () => doc.body.textContent as string,
    /** `ten` = tên component trong gói; bọc router, phiên, toast. */
    ve: async (ten: string, p: any = {}) => { const { R, Vo } = m.exports; goc.render(R.createElement(Vo, null, R.createElement(m.exports[ten], p))); await yen(); },
    /* Đặt giá trị qua accessor của lớp (không qua accessor React gắn lên ô) thì React mới thấy ô đổi, như người gõ thật. */
    /** Bấm nút theo chữ hoặc aria-label; `thu` = thứ mấy khi có nhiều nút cùng tên. */
    bam: async (chu: string | RegExp, thu = 0) => { const x = tim('button', chu)[thu]; if (!x) throw new Error(`không thấy nút ${chu}; đang có: ${doc.body.querySelectorAll('button').map(chuNut).join(' , ')}`); if (!x.disabled && !x.hasAttribute('disabled')) phat(x, 'click'); await yen(); },
    go: async (o: any, chu: string) => { o.focus(); Object.getOwnPropertyDescriptor(Object.getPrototypeOf(o), 'value')!.set!.call(o, chu); phat(o, 'input'); if (o.nodeName === 'SELECT') phat(o, 'change'); await yen(); },
    tich: async (o: any) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(o), 'checked')!.set!.call(o, !o.tich); phat(o, 'click'); await yen(); },
    phat: async (o: any, loai: string, them: Record<string, unknown> = {}) => { const e = phat(o, loai, them); await yen(); return e; },
    go1: (chon: string) => doc.body.querySelector(chon), het: async () => { goc.unmount(); await yen(); },
  };
}
