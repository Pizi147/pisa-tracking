/**
 * 43b thay N140: chuyển lớp, đổi GV nay cho Case sang GV mới đúng ngày. Luật cũ (chờ kỳ cuối của GV cũ rồi mời nhận) chỉ còn chạy cho Case treo từ trước 43b và GV nghỉ.
 * Phép kiểm nói về Case treo dựng lại đúng trạng thái đó ngay sau lần chuyển: Case, PA, hạn về người cũ `cu`, dòng giữ KHÔNG cờ mốc `moc`, người nhận = người vừa nhận.
 */
export const treoCu = (conn: any, hcl: any, xoaNho: () => void) => (cid: number, cu: number, moc: string): void => {
  const run = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const moi = conn.prepare('SELECT owner_user_id u FROM sos_cases WHERE id = ?').get(cid).u as number;
  const giu = conn.prepare(`SELECT han_cu FROM viec_han_lan WHERE loai = 'cho_chuyen' AND viec_id = ?`).get(cid) as any;
  run(`DELETE FROM viec_han_lan WHERE loai = 'cho_chuyen' AND viec_id = ?`, cid);
  if (giu?.han_cu) run('UPDATE sos_cases SET dedup_key = ? WHERE id = ? AND dedup_key IS NULL', giu.han_cu, cid);
  if (moi !== cu) {
    run(`UPDATE case_interventions SET ky_4_tuan_tu = NULL, action_due = h.han_cu FROM viec_han_lan h WHERE h.loai = 'chuyen_lop:action_due' AND h.viec_id = case_interventions.id
      AND h.id = (SELECT MAX(x.id) FROM viec_han_lan x WHERE x.loai = h.loai AND x.viec_id = h.viec_id) AND case_interventions.case_id = ?`, cid);
    run('UPDATE case_interventions SET performer_user_id = ? WHERE case_id = ? AND performer_user_id = ?', cu, cid, moi);
    run('UPDATE sos_cases SET owner_user_id = ? WHERE id = ?', cu, cid);
    run(`DELETE FROM viec_han_lan WHERE loai LIKE 'chuyen_lop:%' AND (viec_id = ?1 OR viec_id IN (SELECT id FROM case_interventions WHERE case_id = ?1))`, cid);
    run(`DELETE FROM notifications WHERE user_id = ? AND dedup_key LIKE 'nhan_case:%'`, moi);
    run(`DELETE FROM sos_case_history WHERE case_id = ? AND field IN ('owner_user_id', 'pa_performer')`, cid);
  }
  xoaNho(); hcl.giuVaTha([{ caseId: cid, nguoiCu: cu, moc, nguoiMoi: moi !== cu ? moi : null }], null); xoaNho();
};
