/**
 * BAOPH-0 (4.6): cắt phần lược đồ BAOPH-0 khỏi CHỮ schema.sql (đã đổi CRLF → LF) — phép kiểm "DB cũ → migrate" dựng DB trước BAOPH-0;
 * so cột với schema.sql hiện tại thì chạy thêm `themCotPrBaoPh0` (bước thêm cột của BAOPH-0). Bỏ: cột giao việc của discipline_measures, bảng viec_xu_ly
 * + hai chỉ mục, cột việc cha của tasks + chỉ mục. Khuôn đổi → ném lỗi (sửa bộ cắt).
 */
export function catBaoPh0(schema: string): string {
  const cat = catDot98(catN159(schema))
    /* N273 PR-57: view + trigger việc chính SOS (đọc tasks.cha_loai) thêm sau BAOPH-0 — DB cũ chưa có; `migratePrN273Tuyen` tạo. */
    .replace(/-- N273 c2 \(chủ SP 18\/12\): việc chính SOS tự xong[\s\S]*?CREATE TRIGGER trg_sos_cha_task_doi[\s\S]*?\nEND;\n?/, '')
    /* S3 D1: tuyen_loai / tuyen_khoa thêm SAU BAOPH-0 (cuối tasks) — nơi so cột chạy `migratePrTuyenChinh` sau `themCotPrTepXuLy`. */
    .replace(/,\n  \/\* S3 D1 \(PTA 09\/12\)[\s\S]*?tuyen_loai TEXT, tuyen_khoa INTEGER\n\);/, '\n);').replace(/CREATE INDEX idx_task_tuyen[^\n]*\n/, '')
    /* TEP-XU-LY (N116 ③): tep_bo thêm SAU BAOPH-0 — cắt cùng khối; nơi so cột chạy `themCotPrTepXuLy` sau `themCotPrBaoPh0`. */
    .replace(/,\n  -- BAOPH-0 \(N72 ⑥, 4\.6\): giao việc[^\n]*\n  phu_trach_id[^\n]*\n  -- TEP-XU-LY[^\n]*\n  tep_bo TEXT\n\);/, '\n);')
    .replace(/-- BAOPH-0 \(N72 ⑥, 4\.6\): KHỐI GIAO VIỆC[\s\S]*?idx_dm_giao[^\n]*\n/, '')
    .replace(/hang_muc TEXT,\n  \/\* BAOPH-0[\s\S]*?cha_loai TEXT, cha_id INTEGER\n\);\nCREATE INDEX idx_task_cha[^\n]*\n/, 'hang_muc TEXT\n);\n');
  if (/BAOPH-0|viec_xu_ly|cha_loai|tep_bo|tuyen_loai/.test(cat)) throw new Error('schema.sql đổi khuôn — sửa bộ cắt catBaoPh0');
  return cat;
}

/** Đợt 98: cắt tasks.khung_id + bảng khung lặp (thêm sau cùng) — nơi so cột chạy `migratePrDot98` sau `migratePrTuyenChinh`. Khuôn đổi → ném lỗi. */
export function catDot98(schema: string): string {
  const cat = schema.replace(/,\n  \/\* Đợt 98 \(N640\): việc do khung lặp[\s\S]*?khung_id INTEGER\n\);/, '\n);').replace(/CREATE UNIQUE INDEX ux_tasks_khung[^\n]*\n/, '')
    .replace(/-- Đợt 98 \(N640\): VIỆC LẶP có khung riêng[\s\S]*?CREATE INDEX idx_khung_lap_hv[^\n]*\n/, '');
  if (/khung_id|khung_lap/.test(cat)) throw new Error('schema.sql đổi khuôn — sửa bộ cắt catDot98');
  return cat;
}

/** N572 (trước: N223 · N280 ②): cắt hai trigger người giữ Trao đổi với PH (đọc lenh_chuyen_id, tinh_hinh_id) — DB cũ chưa có; `migratePrN223` tạo. */
export function catN223(schema: string): string {
  const cat = schema.replace(/-- N572: việc Trao đổi với PH[^\n]*\n(?:CREATE TRIGGER trg_bao_ph_em_[\s\S]*?\nEND;\n){2}/, '');
  if (/trg_bao_ph_em_/.test(cat)) throw new Error('schema.sql đổi khuôn — sửa bộ cắt catN223');
  return cat;
}

/**
 * N159: cắt ba cột N159 (`discipline_measures.mo_luc` + `thay_cho`, `viec_bao_ph.vi_pham_them`) — bộ cắt cũ khớp cột cuối bảng; nơi so cột với schema.sql chạy thêm
 * `migratePrN159` rồi `migratePrN301` (cột `nhac_nho_id` thêm sau cùng, cắt cùng khối). Khuôn đổi → ném lỗi.
 */
export function catN159(schema: string): string {
  const cat = catN223(schema)
    .replace(/(\n {2}tep_bo TEXT),\n {2}-- N159:[^\n]*\n {2}mo_luc TEXT,\n {2}-- N159 x4:[^\n]*\n {2}thay_cho INTEGER REFERENCES discipline_measures\(id\)(?:,\n {2}-- Đợt 69[^\n]*\n {2}kind_goc TEXT)?\n\);/, '$1\n);').replace(/CREATE TRIGGER trg_lo_trinh_rf_bac[\s\S]*?\nEND;\n/, '')
    .replace(/(\n {2}lenh_mau TEXT),( +-- LPB-0:[^\n]*)\n {2}vi_pham_them TEXT[^\n]*\n {2}nhac_nho_id INTEGER[^\n]*\n\);/, '$1$2\n);').replace(/CREATE UNIQUE INDEX IF NOT EXISTS idx_viec_bao_ph_nhac_nho [^\n]*\n/, '')
    .replace(/\nCREATE INDEX idx_measure_thay_cho [^\n]*/, '');
  if (/mo_luc|vi_pham_them|thay_cho|nhac_nho_id/.test(cat)) throw new Error('schema.sql đổi khuôn — sửa bộ cắt catN159');
  return cat;
}

/**
 * LPB-1 (N73 ⑤): cắt phần lược đồ LPB-1 khỏi CHỮ schema.sql (LF) — DB trước LPB-1 (bảng phụ khung việc + chỉ mục, cột giao trên ban_giao_gv + chỉ mục).
 * So với schema.sql hiện tại thì chạy thêm `migratePrLpb1`. Khuôn đổi → ném lỗi.
 */
export function catLpb1(schema: string): string {
  const cat = schema
    .replace(/(\n {2}xong_thay INTEGER NOT NULL DEFAULT 0),\n {2}phu_trach_id INTEGER REFERENCES users\(id\), giao_boi[^\n]*\n\);\nCREATE INDEX IF NOT EXISTS idx_ban_giao_gv_giao[^\n]*\n/, '$1\n);\n')
    .replace(/-- LPB-1 \(N73 ⑤\): KHUNG việc chung[\s\S]*?idx_viec_ban_giao_mon_giao[^\n]*\n/, '');
  if (/LPB-1|viec_chot_ngay_thi|viec_ban_giao_mon|idx_ban_giao_gv_giao/.test(cat)) throw new Error('schema.sql đổi khuôn — sửa bộ cắt catLpb1');
  return cat;
}

/**
 * LPB-0 (N73): cắt phần lược đồ LPB-0 khỏi CHỮ schema.sql (LF) — DB trước LPB-0 (cột viec_bao_ph.lenh_chuyen_id / lenh_mau + chỉ mục, bảng viec_nhan_tin /
 * viec_nhan_tin_dong). So với schema.sql hiện tại thì chạy thêm `migratePrLpb0`. Khuôn đổi → ném lỗi.
 */
export function catLpb0(schema: string): string {
  const cat = catN159(schema)
    .replace(/(\n {2}nguoi_luat INTEGER REFERENCES users\(id\)),( {2}-- VAI-0 \(N76b\)[^\n]*)\n {2}lenh_chuyen_id INTEGER,[^\n]*\n {2}lenh_mau TEXT[^\n]*\n\);\nCREATE INDEX IF NOT EXISTS idx_viec_bao_ph_lenh[^\n]*\n/,
      '$1 $2\n);\n')
    .replace(/-- LPB-0 \(N73 ① ②, N77\): việc BPXL[\s\S]*?idx_vnt_dong_doi[^\n]*\n/, '');
  if (/LPB-0|lenh_chuyen_id|viec_nhan_tin/.test(cat)) throw new Error('schema.sql đổi khuôn — sửa bộ cắt catLpb0');
  return cat;
}
