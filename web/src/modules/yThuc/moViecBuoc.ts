import { createContext } from 'react';
import type { EmTuyen } from './moBuocChung.ts';
import type { XemCon } from './viecCuaBuoc.ts';

/** Đợt 74: nút Hoàn thành của việc đang mở (`KhoiGiaoViec`) — bước của chính việc đó trong Tuyến bấm như nút này. */
export const HtViecNay = createContext<{ xong: boolean; dang: boolean; bam: () => void } | null>(null);

/**
 * CV-2 (N95): bấm TÊN bước = mở đủ panel của việc đó (nơi chứa danh sách việc cung cấp — trang Công việc; panel mới có "‹" về việc trước).
 * Trả null = việc không mở được ở đây (không trong danh sách người xem) → tên là chữ thường, bấm dòng vẫn bung nội dung tại chỗ.
 * Tệp riêng: form ghi (`khoVuaSinh.ts`) đọc mà không kéo cả khối Tuyến.
 */
export const MoViecBuoc = createContext<((v: { loai: string; id: number; xem?: string; mon?: string; han?: string | null; gio?: string | null; ten?: string | null; nguoi?: string | null; khoa?: string | null; xemCon?: XemCon | null }, em?: EmTuyen) => (() => void) | null) | null>(null);   // KC-3: `em` = HV của tuyến (mở việc ngoài danh sách)
