/**
 * NHỚ CÂU ĐỌC CỦA MỖI TRANG (Đợt 20, N387). Lần đầu mở một trang, máy chủ ghi lại các câu đọc kèm tham số; lần sau, câu đọc đầu tiên nằm trong danh sách kéo cả danh sách
 * đi MỘT lượt mạng vào kho gửi trước của Đợt 19 (`khoTruoc`), rồi trang chạy như thường.
 *   · Chỉ nhớ câu và tham số, KHÔNG nhớ kết quả giữa hai request: dữ liệu luôn đọc mới. Trang chỉ nhận dòng của đúng câu + tham số nó đang hỏi, nên danh sách cũ hay
 *     nhầm chỉ làm tốn câu, không làm sai dữ liệu.
 *   · Chỉ GET, chỉ kết nối Turso đọc thẳng, ngoài giao dịch (`CauDocThang`, db.ts), và chỉ sau khi `resolveSession` nhận người (`attachPrincipal`).
 *   · Khoá = băm của mã phiên + địa chỉ + principal (vai, quyền, góc nhìn, phân công) + ngày nghiệp vụ: đổi một thứ là danh sách khác. Mã phiên không nằm trong khoá, danh sách hay log.
 *   · Câu ghi xen giữa xoá kho (`ghiNhanBang`); câu đọc kế gửi lại phần chưa dùng, tối đa `TOI_DA_LAN` lần mỗi request.
 * Tắt khẩn cấp: `NHO_CAU=0`. `DOC_THANG=0` cũng tắt (không có đường đọc thẳng thì không có câu nào để nhớ).
 */
import { createHash } from 'node:crypto';
import { todayInBusinessTz } from '../util.ts';
import type { CauDoc } from './docTurso.ts';
import { coNho, datNhoCau, khoTruoc, type NhoCau } from './nguCanhRequest.ts';

const TOI_DA_KHOA = 500, TOI_DA_CAU = 150, TOI_DA_LAN = 3;
/** Khoá → câu đọc của lần mở gần nhất. Khoá lâu không dùng ở đầu. */
export const nhoTienTrinh = new Map<string, CauDoc[]>();

/** Khoá của một câu đọc trong kho gửi trước; null = tham số không làm khoá được (blob). */
export const khoaCau = (sql: string, args: readonly unknown[]): string | null =>
  (args.some((a) => a !== null && typeof a === 'object') ? null : `${sql}\n${args.map((a) => `${typeof a}:${String(a)}`).join('\n')}`);

/** Mở danh sách cho request GET này; trả hàm gọi khi đã trả lời (nhận mã HTTP) để nhớ cho lần sau. `kin`: câu mang giá trị này (mã phiên) không được nhớ. */
export function moNhoCau(phan: readonly string[], kin?: string): (ma: number) => void {
  if (!coNho() || process.env.NHO_CAU === '0') return () => {};
  const khoa = createHash('sha256').update([...phan, todayInBusinessTz()].join('\0')).digest('base64');
  const n: NhoCau = { cho: new Map((nhoTienTrinh.get(khoa) ?? []).map((c) => [khoaCau(c.sql, c.args)!, c])), dung: new Map(), lan: 0, kin };
  datNhoCau(n);
  return (ma) => {
    if (n.hong) { nhoTienTrinh.delete(khoa); return; }
    if (ma >= 400 || !n.dung.size) return;   // lỗi, hoặc trang trả từ `nhoDoc` không đọc gì: giữ danh sách cũ
    nhoTienTrinh.delete(khoa);
    nhoTienTrinh.set(khoa, [...n.dung.values()]);
    if (nhoTienTrinh.size > TOI_DA_KHOA) nhoTienTrinh.delete(nhoTienTrinh.keys().next().value as string);
  };
}

/** Trước một câu đọc: câu này nằm trong danh sách mà chưa có kết quả → gửi mọi câu còn lại một lượt. Lô hỏng thì bỏ danh sách, trang đọc lẻ như cũ. */
export function guiNhoCau(n: NhoCau, khoa: string, gui: (ds: CauDoc[]) => void): void {
  if (n.lan >= TOI_DA_LAN || !n.cho.has(khoa) || khoTruoc()?.has(khoa)) return;
  const ds = [...n.cho].flatMap(([k, c]) => (khoTruoc()?.has(k) ? [] : [c]));
  if (ds.length < 2) return;
  n.lan++;
  try { gui(ds); } catch (e) {
    n.hong = true;
    n.cho.clear();
    console.warn(`[turso] gửi ${ds.length} câu của lần mở trước hỏng, đọc lẻ từng câu: ${(e as Error).message}`);
  }
}

/** Trang vừa dùng câu này (từ kho hay đọc lẻ). `xem` = mới chạy thử trong `docTruoc`: kết quả còn trong kho, có câu ghi xen giữa thì vẫn gửi lại. */
export function ghiCauDaDung(n: NhoCau, khoa: string, cau: CauDoc, xem = false): void {
  if (!xem) n.cho.delete(khoa);
  if (n.dung.size < TOI_DA_CAU && !(n.kin && cau.args.includes(n.kin))) n.dung.set(khoa, cau);
}
