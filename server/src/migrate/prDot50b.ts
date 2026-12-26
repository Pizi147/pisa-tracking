/**
 * Đợt 50b (chạy lặp được): cột `programmes.bai_test` = tên bài Test của chương trình (JSON, `docBaiTest`) và bản chụp `classes.bai_test` lúc tạo lớp.
 * Trống = tên như trước. Chỉ thêm cột, không ghi dòng nào.
 */
export function migratePrDot50b(conn: any, applied: string[]) {
  const thieu = ['programmes', 'classes'].filter((b) => {
    const cot = (conn.prepare(`SELECT name FROM pragma_table_info('${b}')`).all() as any[]).map((c) => c.name as string);
    return cot.length && !cot.includes('bai_test');
  });
  for (const b of thieu) conn.exec(`ALTER TABLE ${b} ADD COLUMN bai_test TEXT`);
  if (thieu.length) applied.push(`Đợt 50b: thêm cột tên bài Test (${thieu.map((b) => `${b}.bai_test`).join(', ')}).`);
}
