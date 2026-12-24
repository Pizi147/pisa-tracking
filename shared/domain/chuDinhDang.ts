/**
 * N126 ② (chủ SP 02/12): Mô tả / Kết quả có định dạng ở MỌI chỗ — B · I · U · danh sách · link. LƯU = chuỗi ký hiệu nhẹ (tương thích dữ liệu cũ của XM-2):
 * `**đậm**` · `*nghiêng*` · `__gạch chân__` · dòng `- ` = danh sách · `[chữ](https://…)` = link. HIỆN = phần tử thật (web dựng React, không innerHTML), không lộ ký hiệu.
 * Chỗ chỉ nhận chữ trơn (chuông, Excel, PDF, Dịch) dùng `chuTron`. Link chỉ http / https / mailto (`lienKetAnToan`) — chữ khác giữ nguyên là chữ.
 */

import { fmtBand } from './display.ts';

export type Doan =
  | { k: 'chu'; chu: string }
  | { k: 'b' | 'i' | 'u'; con: Doan[] }
  | { k: 'a'; href: string; con: Doan[] };
/** Một dòng chữ hoặc một danh sách (các dòng `- ` liền nhau). `tang` = tầng thụt (N188: Tab), lưu là 2 dấu cách đầu dòng mỗi tầng. */
export type KhoiDinhDang = { k: 'dong'; tang: number; doan: Doan[] } | { k: 'ds'; /** N244: danh sách đánh số (dòng `1. `) — số của mục đầu như đã gõ. */ so?: number; muc: { tang: number; doan: Doan[] }[] };
export const TANG_TOI_DA = 4;

/** Link được dựng: http(s) / mailto, không khoảng trắng. Trả về href đã chuẩn hoá hoặc null. */
export function lienKetAnToan(url: string): string | null {
  const u = url.trim();
  if (!u || /\s/.test(u)) return null;
  if (/^(https?:\/\/|mailto:)/i.test(u)) return u;
  if (/^www\.[^/]+\.[a-z]{2,}/i.test(u)) return `https://${u}`;
  return null;
}

const DAU: readonly [string, 'b' | 'i' | 'u'][] = [['**', 'b'], ['__', 'u'], ['*', 'i']];

/** Phân tích một dòng: ký hiệu lồng được (`**đậm *nghiêng***`), ký hiệu không đóng = chữ thường. */
export function phanTichDong(s: string): Doan[] {
  const out: Doan[] = [];
  let chu = '';
  const day = () => { if (chu) { out.push({ k: 'chu', chu }); chu = ''; } };
  let i = 0;
  while (i < s.length) {
    if (s[i] === '[') {
      const m = /^\[([^\]\n]+)\]\(([^)\s]+)\)/.exec(s.slice(i));
      const href = m ? lienKetAnToan(m[2]) : null;
      if (m && href) { day(); out.push({ k: 'a', href, con: phanTichDong(m[1]) }); i += m[0].length; continue; }
    }
    const d = DAU.find(([k]) => s.startsWith(k, i));
    if (d) {
      const [k, loai] = d;
      /* Đóng gần nhất có chữ ở giữa; `*` không ăn vào `**`. */
      let j = s.indexOf(k, i + k.length);
      while (j >= 0 && k === '*' && s[j + 1] === '*') j = s.indexOf(k, j + 2);
      while (j >= 0 && k === '**' && s[j + 2] === '*') j++;   // "***x***" = đậm(nghiêng x): đóng ở cặp `**` cuối

      if (j > i + k.length) { day(); out.push({ k: loai, con: phanTichDong(s.slice(i + k.length, j)) }); i = j + k.length; continue; }
    }
    chu += s[i]; i++;
  }
  day();
  return out;
}

const DONG_DS = /^[-•]\s+(.*)$/;
/** N244: dòng `1. ` / `2) ` = danh sách đánh số (mục đầu giữ số gõ: gạch đầu dòng chen giữa `1.` và `2.` không đếm lại từ 1; các mục sau tự đánh). */
const DONG_SO = /^(\d{1,3})[.)]\s+(.*)$/;

/** Tầng thụt từ khoảng trắng đầu dòng: 2 dấu cách hoặc 1 tab = 1 tầng (dòng cũ 1 dấu cách = tầng 0). */
function tachTang(l: string): [number, string] {
  const dau = /^[ \t]*/.exec(l)![0];
  const tab = dau.split('\t').length - 1;
  return [Math.min(TANG_TOI_DA, tab + Math.floor((dau.length - tab) / 2)), l.slice(dau.length)];
}
/** Khoảng trắng đầu dòng ghi tầng thụt (ô soạn dùng khi lưu). */
export const dauTang = (tang: number) => '  '.repeat(tang);

export function phanTichChu(chu: string): KhoiDinhDang[] {
  const out: KhoiDinhDang[] = [];
  for (const goc of chu.replace(/\r\n?/g, '\n').split('\n')) {
    const [tang, l] = tachTang(goc);
    const so = DONG_SO.exec(l);
    const noi = so ? so[2] : DONG_DS.exec(l)?.[1];
    const cuoi = out[out.length - 1];
    if (noi !== undefined) {
      const muc = { tang, doan: phanTichDong(noi) };
      if (cuoi?.k === 'ds' && !!cuoi.so === !!so) cuoi.muc.push(muc); else out.push(so ? { k: 'ds', so: Number(so[1]) || 1, muc: [muc] } : { k: 'ds', muc: [muc] });
    }
    else out.push({ k: 'dong', tang, doan: phanTichDong(l) });
  }
  return out;
}

const tronDoan = (ds: Doan[]): string => ds.map((d) => (d.k === 'chu' ? d.chu : d.k === 'a' ? `${tronDoan(d.con)} (${d.href})` : tronDoan(d.con))).join('');

/** Chữ trơn cho chuông / Excel / PDF / Dịch: bỏ ký hiệu, link = "chữ (url)", danh sách = "• ". */
export function chuTron(chu: string | null | undefined): string {
  if (!chu) return '';
  return phanTichChu(chu).map((k) => (k.k === 'dong' ? dauTang(k.tang) + tronDoan(k.doan) : k.muc.map((m, i) => `${dauTang(m.tang)}${k.so ? `${k.so + i}.` : '•'} ${tronDoan(m.doan)}`).join('\n'))).join('\n');
}

/** N174: chữ trơn MỘT dòng cho dòng danh sách / bảng / hộp rê chuột — các dòng (và mục danh sách) nối bằng " · ", không vỡ bố cục. */
export function chuMotDong(chu: string | null | undefined): string {
  return chuTron(chu).split('\n').map((l) => l.trim().replace(/^(•|\d{1,3}\.) /, '')).filter(Boolean).join(' · ');
}

/** Ghi lại ký hiệu từ đoạn (dùng khi ô soạn chuyển nội dung đã định dạng về chuỗi lưu). */
export function kyHieuDoan(ds: Doan[]): string {
  return ds.map((d) => {
    if (d.k === 'chu') return d.chu;
    const trong = kyHieuDoan(d.con);
    if (!trong.trim()) return trong;
    if (d.k === 'a') return `[${trong}](${d.href})`;
    const k = d.k === 'b' ? '**' : d.k === 'u' ? '__' : '*';
    /* Khoảng trắng đầu / cuối để ngoài ký hiệu ("** x**" không đọc lại được). */
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(trong)!;
    return `${m[1]}${k}${m[2]}${k}${m[3]}`;
  }).join('');
}

/**
 * v60 đề xuất 2 (N375): dòng điểm máy ghi trong Mô tả Phối hợp SOS (`phoiHop.ts`: "Overall **4.5:** Listening **−2.0** · Reading đạt kỳ vọng") → từng ô.
 * Phải khớp TRỌN dòng: người dùng đã sửa chữ, hoặc bản dịch, thì null = hiện chữ như cũ. `so` null = đạt kỳ vọng.
 */
export function docDongDiem(doan: Doan[]): { ten: string; so: string | null; thieu: number }[] | null {
  const m = /^(?:Overall \*\*([\d.]+):\*\* )?(.+)$/.exec(kyHieuDoan(doan).trim());
  if (!m) return null;
  const kn = m[2].split(' · ').map((x) => /^([^*]+?) (?:\*\*−([\d.]+)\*\*|đạt kỳ vọng)$/.exec(x));
  if (!kn.every((x) => x) || kn.length + (m[1] ? 1 : 0) < 2) return null;
  return [...m[1] ? [{ ten: 'Overall', so: m[1], thieu: 0 }] : [], ...kn.map((x) => ({ ten: x![1], so: x![2] ? `−${x![2]}` : null, thieu: Number(x![2] ?? 0) }))];
}

/** Ô Overall của dòng điểm: số so với kỳ vọng của chính lượt đó ("−1.5"; "Đạt" = null). Chữ đang ghi Overall khác điểm của lượt (chữ cũ, đã sửa điểm) → undefined = không ghi. */
export function soOverall(so: string | null, d: { overall: number | null; kyVong: number | null } | null | undefined): string | null | undefined {
  if (so == null || d?.overall == null || d.kyVong == null || Number(so) !== d.overall) return undefined;
  const x = Math.round((d.kyVong - d.overall) * 10) / 10;
  return x > 0 ? `−${fmtBand(x)}` : null;
}

/** N244: link trơn trong chữ (`https://…`, `www.…`) — hiện thành link bấm được (chỉ khi HIỆN; chuỗi lưu không đổi). Dấu câu cuối không thuộc link. */
export const LINK_TRON = /\b(?:https?:\/\/|www\.)[^\s<>"]+[^\s<>".,;:!?)\]'"”]/gi;

/**
 * N244: chữ dán từ Zalo / Word (chữ trơn) → chuỗi lưu: xuống dòng giữ, gạch đầu dòng lạ (• · ▪ ◦ ‣ ○ ● – — * ) thành `- `, số `1)` / `1.` thành `1. `,
 * tab đầu dòng thành tầng thụt. Màu / phông không đi theo vì chỉ đọc chữ trơn.
 */
export function chuanHoaDan(chu: string): string {
  return chu.replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ').split('\n').map((l) => {
    const [tang, r] = tachTang(l);
    const m = /^[•·▪◦‣○●■□➢➤►–—*-][\s\u00a0]+(.*)$/.exec(r);
    if (m && m[1]) return `${dauTang(tang)}- ${m[1]}`;
    const n = /^(\d{1,3})[.)][\s\u00a0]+(.*)$/.exec(r);
    if (n) return `${dauTang(tang)}${n[1]}. ${n[2]}`;
    return dauTang(tang) + r;
  }).join('\n').replace(/\n{3,}/g, '\n\n').replace(/^\n+|\n+$/g, '');
}

/** Ghép hai câu: đúng một dấu chấm ở giữa, câu đầu có sẵn dấu chấm hay không đều được. */
export const noiCau = (a: string, b: string): string => `${a.replace(/\.\s*$/, '')}. ${b}`;

/** Chữ trong vòng ảnh khi chưa có ảnh: chữ đầu của hai từ cuối ("Lê Thu Hà" → TH). Phần trong ngoặc ("(bạn)") không phải tên. */
export const chuDauTen = (ten: string | null | undefined): string =>
  ((ten ?? '').replace(/\([^)]*\)/g, ' ').trim() || '?').split(/\s+/).slice(-2).map((w) => [...w][0]).join('').toUpperCase();
