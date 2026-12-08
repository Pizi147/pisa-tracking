/** N159 (chủ SP 09/12): `viec_bao_ph.vi_pham_them` — việc "Báo PH bổ sung" (cùng `bao_lai_cua`, JSON id vi phạm thêm sau khi đã báo PH) · `discipline_measures.mo_luc` —
 *  lúc GVCN mở panel xử lý (vi phạm ghi sau mốc này không tính là bị lần đó bỏ ra) · `discipline_measures.thay_cho` — đề xuất đổi bậc thay lần cũ (x4). CHỈ THÊM CỘT, khớp `schema.sql`, chạy lặp được. */
export function migratePrN159(conn: any, applied: string[]) {
  const cot = (bang: string) => (conn.prepare(`SELECT name FROM pragma_table_info('${bang}')`).all() as any[]).map((c) => c.name as string);
  const bp = cot('viec_bao_ph');
  if (bp.length && !bp.includes('vi_pham_them')) {
    conn.exec('ALTER TABLE viec_bao_ph ADD COLUMN vi_pham_them TEXT');
    applied.push('N159: thêm viec_bao_ph.vi_pham_them (Trao đổi với PH bổ sung). Dữ liệu cũ giữ.');
  }
  const dm = cot('discipline_measures');
  if (dm.length && !dm.includes('mo_luc')) {
    conn.exec('ALTER TABLE discipline_measures ADD COLUMN mo_luc TEXT');
    applied.push('N159: thêm discipline_measures.mo_luc (lúc mở panel xử lý). Dữ liệu cũ giữ.');
  }
  if (dm.length && !dm.includes('thay_cho')) {
    conn.exec('ALTER TABLE discipline_measures ADD COLUMN thay_cho INTEGER REFERENCES discipline_measures(id)');
    applied.push('N159: thêm discipline_measures.thay_cho (đề xuất đổi bậc thay lần cũ). Dữ liệu cũ giữ.');
  }
  if (dm.length && !conn.prepare(`SELECT 1 FROM sqlite_master WHERE type = 'index' AND name = 'idx_measure_thay_cho'`).get()) {
    conn.exec('CREATE INDEX idx_measure_thay_cho ON discipline_measures(thay_cho) WHERE thay_cho IS NOT NULL');
    applied.push('N159: thêm chỉ mục idx_measure_thay_cho.');
  }
}
