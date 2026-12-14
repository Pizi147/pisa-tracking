import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { datBandXlsx } from './domain/xuatMt.ts';

/** Sheet máy chủ dựng sẵn (hàng 1 = tiêu đề). */
export type SheetXuat = { ten: string; aoa: (string | number | null)[][] };

/**
 * Dựng `.xlsx` từ mảng hai chiều máy chủ trả (`XLSX` = thư viện `xlsx`, web nạp động). Chữ vào ô KIỂU CHỮ — "=…" không thành công thức (C15-7).
 * Sheet đầu có lọc; cột rộng theo chữ dài nhất 200 dòng đầu (≤ 48).
 * `xuong` (N232, Báo cáo PH song ngữ): mọi ô xuống dòng (wrapText, căn trên) + chiều cao hàng theo số dòng — `xlsx` bản cộng đồng không ghi kiểu ô,
 * nên vá `styles.xml` sau khi ghi (fflate có sẵn).
 */
export function dungXlsxSheet(XLSX: any, sheets: readonly SheetXuat[], xuong = false): Uint8Array {
  const wb = XLSX.utils.book_new();
  sheets.forEach((s, i) => {
    const ws = XLSX.utils.aoa_to_sheet(s.aoa);
    datBandXlsx(ws, (s.aoa[0] ?? []) as (string | number | null)[]);   // A-1 (N53): band "7.0"
    if (i === 0 && ws['!ref']) ws['!autofilter'] = { ref: ws['!ref'] };
    const rong = (s.aoa[0] ?? []).map((_, c) => Math.min(48, Math.max(8, ...s.aoa.slice(0, 200).map((h) => String(h[c] ?? '').length + 2))));
    ws['!cols'] = rong.map((wch) => ({ wch }));
    /* ponytail: số dòng ước theo ký tự / độ rộng cột — chữ rộng (W, M) có thể thiếu một dòng; Excel tự giãn khi người dùng bấm đúp mép hàng. */
    if (xuong) ws['!rows'] = s.aoa.map((h) => ({ hpt: 15 * Math.max(1, ...h.map((o, c) => String(o ?? '').split('\n')
      .reduce((n, d) => n + Math.max(1, Math.ceil(d.length / Math.max(1, (rong[c] ?? 8) - 2))), 0))) }));
    XLSX.utils.book_append_sheet(wb, ws, s.ten);
  });
  const u8 = new Uint8Array(XLSX.write(wb, { type: 'array', bookType: 'xlsx' }));
  if (!xuong) return u8;
  const z = unzipSync(u8);
  z['xl/styles.xml'] = strToU8(strFromU8(z['xl/styles.xml']).replace(/<cellXfs[\s\S]*?<\/cellXfs>/,
    (m) => m.replace(/<xf ([^>]*?)\/>/g, '<xf $1 applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>')));
  return zipSync(z);
}
