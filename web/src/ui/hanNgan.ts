import { createContext, useContext } from 'react';
import { ngay, ngayNgan } from '@shared/domain/index.ts';

/** N176 ② (chủ SP 08/12): trang Công việc bật hạn `dd/mm/yy` cho mọi ô hạn bên trong (danh sách + panel); trang khác giữ `dd/mm/yyyy`. Ô nhập ngày (`ONgay`) không đổi. */
export const HanNgan = createContext(false);
export const useNgayHan = () => (useContext(HanNgan) ? ngayNgan : ngay);
