/**
 * CV-M1 (N109 ⑦, PTA 02/12) + PR-28 RC08 (PTA 16/12): MỘT hàm tên bước — khối Tuyến (máy chủ `yThuc/tuyen.ts`) và tiêu đề panel việc (web) cùng gọi.
 * Bước ghi VAI ở đầu = vai người ĐANG giữ (GVCN / TVV / Lead TVV / BPXL / GĐCN / CX / Head); không truyền vai → vai mặc định theo luật.
 * Việc phối hợp tên do Quản trị đặt (`themVai`): thêm vai khi tên chưa bắt đầu bằng vai. Tên đã có vai giữ. Phần sau " · " giữ.
 */
const VAI_BUOC: Record<string, readonly [string, string]> = {
  'Xử lý vi phạm': ['GVCN', 'xử lý'], 'Đã thực hiện': ['GVCN', 'thực hiện xử lý'], 'Trao đổi với PH': ['TVV', 'trao đổi với PH'], 'Báo lại PH': ['TVV', 'báo lại PH'],
  'Vi phạm bị trả lại': ['GV', 'sửa vi phạm'], 'Lần xử lý bị trả lại': ['GVCN', 'sửa lần xử lý'], 'Tình hình học tập': ['GVCN', 'trả lời tình hình'],
  'Nhận thông tin (BPXL)': ['CVXL', 'nhận thông tin'], 'Bàn giao': ['GV cũ', 'bàn giao'], 'Lưu phân công': ['Head', 'lưu phân công'], 'Quyết định chuyển lớp': ['Head', 'chuyển lớp'],
};
const LA_VAI = /^(GVCN|GVBM|GV|TVV|Lead TVV|Head|BPXL|CVXL|CX|GĐCN|Quản trị)\s/;
export function tenBuocTuyen(ten: string, vai?: string, themVai = false): string {
  const [dau, ...sau] = ten.split(' · ');
  const m = VAI_BUOC[dau];
  const moi = m ? `${vai ?? m[0]} ${m[1]}` : themVai && vai && !LA_VAI.test(`${dau} `) ? `${vai} ${dau.charAt(0).toLowerCase()}${dau.slice(1)}` : dau;
  return [moi, ...sau].join(' · ');
}
/** Đợt 81b: tên bước như khối Tuyến ghi, bỏ phần nguồn sau " · " ("TVV trao đổi với PH · Phối hợp SOS · MT2"); "· HV / PH" là người dự họp, thuộc tên. Mọi nơi ghi tên bước dùng hàm này. */
export const tenBuocHien = (ten: string): string => { const [dau, ...sau] = ten.split(' · '); return sau.length && sau.every((x) => /^(HV|PH|HV \/ PH)$/.test(x)) ? ten : dau; };
/** Tên bước của một việc con SOS suy từ dòng việc (khung chưa tải Tuyến, nút về); null = không phải việc con SOS. */
export function tenBuocSos(it: { group: string; tieuDe?: string | null }): string | null {
  const ten = it.tieuDe ?? '';
  return it.group === 'phoi_hop_sos' && ten && !/^(Meeting|Chọn bước SOS|Phối hợp SOS|SOS)/.test(ten) ? tenBuocHien(tenBuocTuyen(ten, 'GVCN', true))
    : it.group === 'bao_ph_yt' && / · Phối hợp SOS/.test(ten) ? tenBuocHien(tenBuocTuyen(ten)) : null;
}
/** Tên gốc các bước tuyến Chuyển lớp (đưa qua `tenBuocTuyen`). */
export const BUOC_CL = { gvcn: 'GVCN bàn giao', mon: (monNgan: string) => `Bàn giao môn ${monNgan}`, tvv: 'Trao đổi với PH', bpxl: 'Nhận thông tin (BPXL)' } as const;
