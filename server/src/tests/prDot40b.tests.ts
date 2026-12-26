/**
 * PHÉP KIỂM ĐỢT 40b, PR 1 (N479, N492 ①, N494, N499 ④): cột và ô "Đề xuất nâng bậc", câu hay dùng theo nhóm, Khôi phục vi phạm máy tự rút có Hoàn tác,
 * tin vi phạm cho TVV nói rõ vi phạm nào. Mỗi ca chạy trong giao dịch cuộn lại, đồng hồ demo đứng sau mốc `CHO_MAI_TU_NGAY_GHI`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot40bTests(t: YThucTestKit) {
  const { assert, conn } = t as any;
  console.log('\nĐợt 40b · đề xuất nâng bậc · câu hay dùng · Khôi phục vi phạm máy rút · tin TVV');

  const { default: SqliteDb } = await import('libsql');
  const { migratePrDot40b } = await import('../migrate/prDot40b.ts');
  const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
  const SCHEMA = fs.readFileSync(path.join(REPO, 'server/src/schema.sql'), 'utf8').replace(/\r\n/g, '\n');

  (t as any).check('40b-1a · migrate: DB cũ và DB mới cùng cột, cùng thứ tự; chạy lần hai không đổi; dòng cũ = 0', () => {
    const cot = (d: any) => JSON.stringify((d.prepare('PRAGMA table_info(violations)').all() as any[]).map((c) => [c.name, c.type, c.notnull, c.dflt_value]));
    const cat = SCHEMA.replace(/,\n  -- Đợt 40b[^\n]*\n  de_xuat_nang_bac [^\n]*\n\);/, '\n);');
    assert(cat !== SCHEMA && !cat.includes('de_xuat_nang_bac'), 'bộ cắt schema.sql');
    const cu = new SqliteDb(':memory:'), moi = new SqliteDb(':memory:');
    cu.exec(cat); moi.exec(SCHEMA);
    cu.exec('PRAGMA foreign_keys = OFF');
    cu.exec(`INSERT INTO violations (id, student_id, category, occurred_on, reported_on, reported_by, description, created_at) VALUES (1, 1, 'homework', '2026-12-01', '2026-12-01', 1, '', '2026-12-01T00:00:00.000Z')`);
    const a: string[] = [], b: string[] = [], c: string[] = [];
    migratePrDot40b(cu, a); migratePrDot40b(cu, b); migratePrDot40b(conn, c);
    assert(a.length === 1 && b.length === 0 && c.length === 0, `${a} | ${b} | ${c}`);
    assert(cot(cu) === cot(moi), `lệch cột: ${cot(cu)} / ${cot(moi)}`);
    assert((cu.prepare('SELECT de_xuat_nang_bac AS x FROM violations WHERE id = 1').get() as any).x === 0, 'dòng cũ = 0');
  });
}
