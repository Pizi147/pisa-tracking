/**
 * N126 ② (chủ SP 02/12): Mô tả / Kết quả có định dạng ở MỌI chỗ — B · I · U · danh sách · link. LƯU = chuỗi ký hiệu nhẹ (tương thích dữ liệu cũ của XM-2):
 * `**đậm**` · `*nghiêng*` · `__gạch chân__` · dòng `- ` = danh sách · `[chữ](https://…)` = link. HIỆN = phần tử thật (web dựng React, không innerHTML), không lộ ký hiệu.
 * Chỗ chỉ nhận chữ trơn (chuông, Excel, PDF, Dịch) dùng `chuTron`. Link chỉ http / https / mailto (`lienKetAnToan`) — chữ khác giữ nguyên là chữ.
 */

export type Doan =
  | { k: 'chu'; chu: string }
  | { k: 'b' | 'i' | 'u'; con: Doan[] }
  | { k: 'a'; href: string; con: Doan[] };
/** Một dòng chữ hoặc một danh sách (các dòng `- ` liền nhau). */
export type KhoiDinhDang = { k: 'dong'; doan: Doan[] } | { k: 'ds'; muc: Doan[][] };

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

const DONG_DS = /^\s*[-•]\s+(.*)$/;

export function phanTichChu(chu: string): KhoiDinhDang[] {
  const out: KhoiDinhDang[] = [];
  for (const l of chu.replace(/\r\n?/g, '\n').split('\n')) {
    const m = DONG_DS.exec(l);
    const cuoi = out[out.length - 1];
    if (m) { if (cuoi?.k === 'ds') cuoi.muc.push(phanTichDong(m[1])); else out.push({ k: 'ds', muc: [phanTichDong(m[1])] }); }
    else out.push({ k: 'dong', doan: phanTichDong(l) });
  }
  return out;
}

const tronDoan = (ds: Doan[]): string => ds.map((d) => (d.k === 'chu' ? d.chu : d.k === 'a' ? `${tronDoan(d.con)} (${d.href})` : tronDoan(d.con))).join('');

/** Chữ trơn cho chuông / Excel / PDF / Dịch: bỏ ký hiệu, link = "chữ (url)", danh sách = "• ". */
export function chuTron(chu: string | null | undefined): string {
  if (!chu) return '';
  return phanTichChu(chu).map((k) => (k.k === 'dong' ? tronDoan(k.doan) : k.muc.map((m) => `• ${tronDoan(m)}`).join('\n'))).join('\n');
}

/** N174: chữ trơn MỘT dòng cho dòng danh sách / bảng / hộp rê chuột — các dòng (và mục danh sách) nối bằng " · ", không vỡ bố cục. */
export function chuMotDong(chu: string | null | undefined): string {
  return chuTron(chu).split('\n').map((l) => l.replace(/^• /, '').trim()).filter(Boolean).join(' · ');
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
