import { createContext } from 'react';
import { ngayNgan } from '@shared/domain/index.ts';

/** N176 ② (chủ SP 08/12): trang Công việc bật hạn `dd/mm/yy` cho mọi ô hạn bên trong (danh sách + panel); trang khác giữ `dd/mm/yyyy`. Ô nhập ngày (`ONgay`) không đổi. */
export const HanNgan = createContext(false);
/** PR-39 (K7 / B27, chủ SP 16/12): hạn `dd/mm/yy` ở MỌI trang — không còn phụ thuộc vùng `HanNgan` (giữ export cho chỗ bọc cũ). */
export const useNgayHan = () => ngayNgan;
