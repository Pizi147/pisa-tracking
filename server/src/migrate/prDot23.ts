/**
 * Đợt 23 (N397): năm cột của `notifications` — `boi` người làm (NULL = máy tự làm) · `loai`, `cua_ban`, `gop` theo `xepTin` · `hv` JSON id HV của tin nói về nhiều HV.
 * Chỉ thêm cột; điền loại cho tin 14 ngày gần nhất (`boi`, `hv` không suy lại được nên để trống). Tin cũ hơn: máy chủ xếp loại lúc đọc. Chạy lặp được.
 */
import { xepTin } from '../../../shared/domain/tinChuong.ts';

const COT = { boi: 'INTEGER', loai: 'TEXT', cua_ban: 'INTEGER', gop: 'TEXT', hv: 'TEXT' } as const;
const cotCua = (conn: any) => (conn.prepare('PRAGMA table_info(notifications)').all() as { name: string }[]).map((c) => c.name);

/** ĐẦU migrate: bước sau có thể gửi tin (`notify` ghi năm cột này). */
export function migratePrDot23Cot(conn: any, applied: string[]) {
  const cot = cotCua(conn);
  for (const [c, kieu] of cot.length ? Object.entries(COT) : []) if (!cot.includes(c)) {
    conn.exec(`ALTER TABLE notifications ADD COLUMN ${c} ${kieu}`);
    applied.push(`Đợt 23 (N397): cột notifications.${c}.`);
  }
}

/** CUỐI migrate: điền loại cho tin 14 ngày gần nhất chưa có. */
export function migratePrDot23(conn: any, applied: string[]) {
  const ds = conn.prepare(`SELECT id, kind, title, body, dedup_key AS dedupKey FROM notifications WHERE loai IS NULL AND created_at >= ?`)
    .all(new Date(Date.now() - 14 * 86_400_000).toISOString()) as { id: number; kind: string; title: string; body: string | null; dedupKey: string }[];
  if (!ds.length) return;
  const x = ds.map((n) => { const r = xepTin({ ...n, nhom: null }); return [n.id, r.loai, r.cua_ban, r.gop]; });
  conn.prepare(`UPDATE notifications SET loai = json_extract(j.value, '$[1]'), cua_ban = json_extract(j.value, '$[2]'), gop = json_extract(j.value, '$[3]')
      FROM json_each(?) j WHERE notifications.id = json_extract(j.value, '$[0]')`).run(JSON.stringify(x));
  applied.push(`Đợt 23 (N397): xếp loại ${ds.length} tin của 14 ngày gần nhất.`);
}
