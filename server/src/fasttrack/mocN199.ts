/** N199 dữ liệu cũ: mốc deploy của "chờ điểm" (`migratePrN199`). Tệp lá, không import — `tamDung.ts` dùng được mà không vòng import. */
export const KHOA_MOC_N199 = 'pr_n199_moc_cho_diem';
/** Mảnh SQL: mốc N199 (đọc trong cùng câu, không thêm vòng mạng). */
export const MOC_N199_SQL = `COALESCE((SELECT value FROM demo_config WHERE key = '${KHOA_MOC_N199}'), '')`;
