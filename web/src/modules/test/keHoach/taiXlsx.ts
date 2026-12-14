import { dungXlsxSheet, type SheetXuat } from '@shared/xlsxSheet.ts';

export type { SheetXuat } from '@shared/xlsxSheet.ts';

/** Dựng `.xlsx` (thư viện `xlsx` nạp động — không vào gói chính) rồi tải về. `xuong`: ô xuống dòng + hàng cao theo chữ (Báo cáo PH song ngữ, N232). */
export async function taiXlsx(sheets: readonly SheetXuat[], tenTep: string, xuong = false): Promise<void> {
  const XLSX = await import('xlsx');
  const blob = new Blob([dungXlsxSheet(XLSX, sheets, xuong) as Uint8Array<ArrayBuffer>], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = tenTep;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
