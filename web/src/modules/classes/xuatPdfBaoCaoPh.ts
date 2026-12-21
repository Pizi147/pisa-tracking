import { api } from '../../lib/api.ts';
import { t } from '@shared/i18n/index.ts';
import type { BaoCaoPdf } from '@shared/domain/index.ts';
import urlThuong from '../../assets/quicksand/Quicksand-Regular.ttf?url';
import urlDam from '../../assets/quicksand/Quicksand-Bold.ttf?url';
import urlLogo from '../../assets/logo-pisa-hong.png?url';

/**
 * XUẤT PDF BÁO CÁO PH (BCPH-PDF, chủ SP 07/11) — nạp LƯỜI cả tệp này (TabBaoCaoPh / việc Admin gọi `import()` khi bấm): pdf-lib + fontkit + fflate +
 * phông Quicksand + logo (N318) chỉ tải khi xuất, không vào gói trang đầu. Máy chủ trả nội dung từng em (cùng nguồn Excel), trình duyệt dựng PDF.
 * Một em → "{Lớp} - {Tên HV} - {Đợt}.pdf"; cả lớp → MỖI EM MỘT TỆP PDF, gói một .zip tải một lần (chủ SP 07/11). Trả tên tệp đã tải.
 */
export async function taiPdfBaoCaoPh(lopId: number, dot: string, emId: number | null, tienDo: ((i: number, n: number) => void) | undefined,
  tuy: { ghiDiem: boolean; banGoc: boolean }): Promise<{ tep: string; chuaDich: number }> {
  const [r, lib, fontkit, { dungPdfBaoCao, tenTepPdf, sachTenTep: sach }, r1, r2, r3] = await Promise.all([
    /* N232: `&goc=1` (ô "Chỉ tiếng Anh") — mặc định máy chủ trả Anh + Việt. */
    api.get<{ ds: BaoCaoPdf[]; lop: string; nhanDot: string; chuaDich?: number }>(
      `/classes/${lopId}/bao-cao-ph/xuat?kieu=pdf&dot=${encodeURIComponent(dot)}${emId ? `&em=${emId}` : ''}${tuy.ghiDiem ? '' : '&diem=0'}${tuy.banGoc ? '&goc=1' : ''}`),
    import('pdf-lib'), import('@pdf-lib/fontkit'), import('@shared/domain/pdfBaoCaoPh.ts'),
    fetch(urlThuong).then((x) => x.arrayBuffer()), fetch(urlDam).then((x) => x.arrayBuffer()), fetch(urlLogo).then((x) => x.arrayBuffer()),
  ]);
  if (!r.ds.length) throw new Error(t('Đợt này chưa có học viên nào để xuất'));
  const phong = { r: new Uint8Array(r1), b: new Uint8Array(r2) };
  const logo = new Uint8Array(r3);
  const tep: Record<string, Uint8Array<ArrayBuffer>> = {};
  /* U04: dựng tuần tự, báo "i/n". Một em lỗi → dừng, nêu tên em, KHÔNG tải zip thiếu (đơn giản nhất; tải lại là đủ). */
  for (const [i, bc] of r.ds.entries()) {
    tienDo?.(i + 1, r.ds.length);
    try { tep[tenTepPdf(bc, r.nhanDot, tep)] = new Uint8Array(await dungPdfBaoCao(lib, fontkit.default, phong, bc, logo)); }
    catch (e: any) { throw new Error(t('Chưa tạo được PDF của {ten}: {loi}', { ten: bc.hocVien, loi: e?.message ?? '' })); }
  }
  const ds = Object.keys(tep);
  const chuaDich = r.chuaDich ?? 0;
  if (ds.length === 1) { tai(new Blob([tep[ds[0]]], { type: 'application/pdf' }), ds[0]); return { tep: ds[0], chuaDich }; }
  const { zipSync } = await import('fflate');
  const ten = `${sach(`${r.lop} - ${t('Báo cáo PH')} - ${r.nhanDot}`)}.zip`;
  tai(new Blob([new Uint8Array(zipSync(tep, { level: 0 }))], { type: 'application/zip' }), ten);   // PDF đã nén sẵn — zip chỉ gói (level 0)
  return { tep: ten, chuaDich };
}

function tai(blob: Blob, ten: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = ten;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
