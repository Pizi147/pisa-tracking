import { LOI_TUAN_BAT_DAU } from '../../../../shared/domain/index.ts';

/** Ô cần điền: ba cột của bảng, hoặc phần mở dưới dòng (`duoi`: lý do, Target, Kỳ vọng). */
export type OThieu = { o: 'huong' | 'lop' | 'tuan' | 'duoi'; chu: string };

/** Câu của `kiemDongLenh` → ô phải điền, gọi đúng tên cột của bảng. */
const O_CUA_LOI: Record<string, OThieu> = {
  'Chọn lớp chuyển đến': { o: 'lop', chu: 'Chọn lớp mới' },
  'Chọn tuần bắt đầu.': { o: 'tuan', chu: 'Chọn tuần' },
  [LOI_TUAN_BAT_DAU]: { o: 'tuan', chu: LOI_TUAN_BAT_DAU },
  'Chọn tuần xem lại': { o: 'tuan', chu: 'Chọn tuần xem lại' },
  'Ghi lý do ngắn': { o: 'duoi', chu: 'Ghi lý do' },
};

/** Đợt 57a: dòng này bấm Chốt được chưa. null = được. `sai` = câu lỗi của dòng (`kiemDongLenh`, Kỳ vọng), `doi` = có gì để gửi. */
export function thieuDeChot(d: { huong: string; sai: string | null; doi: boolean }): OThieu | null {
  if (!d.huong) return { o: 'huong', chu: 'Chọn bước tiếp' };
  if (d.sai) return O_CUA_LOI[d.sai] ?? { o: 'duoi', chu: d.sai };
  return d.doi ? null : { o: 'huong', chu: 'Chưa đổi gì' };
}

const gon = (x: string | null) => (x ?? '').trim();
/** Chữ trong ô khác bản đã lưu (bỏ khoảng trắng hai đầu, như máy chủ). */
export const nhanXetKhac = (daLuu: string | null, trongO: string): boolean => gon(daLuu) !== gon(trongO);

/** Lưu chữ đang có trong ô; gõ thêm lúc đang lưu thì lưu tiếp cho tới khi khớp. Trả chữ đã lưu cuối. Lỗi thì ném, chữ trong ô không đổi. */
export async function luuToiKhiHet(doc: () => string, gui: (v: string) => Promise<void>): Promise<string> {
  for (;;) {
    const v = doc();
    await gui(v);
    if (!nhanXetKhac(v, doc())) return v;
  }
}
