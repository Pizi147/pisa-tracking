/**
 * Đợt 40a-2: ô nhập điểm lưới lớp thường và chân hộp chấm Fast Track. Tệp chạy trên DB riêng, mỗi ca trong giao dịch cuộn lại; phần web soi hàm thuần và nguồn.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot40a2Tests(t: YThucTestKit) {
  const { check, assert, conn, P, TODAY } = t as any;
  const d: any = await import('../../../shared/domain/index.ts');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const { saveRegularScore }: any = await import('../normal/regular.ts');
  const { hoanTacSuaDiem }: any = await import('../fasttrack/hoanTacDiem.ts');
  const { thieuDiem }: any = await import('../cham/thieuDiem.ts');
  const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
  const doc = (f: string) => fs.readFileSync(path.join(GOC, f), 'utf8').replace(/\r\n/g, '\n');
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  console.log('\nĐỢT 40a-2 — ô nhập điểm, chân hộp chấm');

  // ---------------------------------------------------------------- Việc 8: luật nút tại ô
  check('D40a2-1 · nutTaiO: ô trống ghi vắng được → Vắng; không ghi được, có điểm, đang vắng → ⋯; vừa lưu thắng tất cả; không đứng ô → không nút', () => {
    const n = (o: object) => d.nutTaiO({ dungO: true, coDiem: false, coVang: false, ghiVangDuoc: true, vuaLuu: false, ...o });
    const ca: Array<[string, object, string | null]> = [
      ['ô trống ghi vắng được', {}, 'vang'],
      ['ô trống không ghi vắng được', { ghiVangDuoc: false }, 'ba-cham'],
      ['có điểm', { coDiem: true }, 'ba-cham'],
      ['đang vắng', { coVang: true }, 'ba-cham'],
      ['vừa lưu, đang đứng', { coDiem: true, vuaLuu: true }, 'da-luu'],
      ['vừa lưu, đã sang ô khác', { dungO: false, coDiem: true, vuaLuu: true }, 'da-luu'],
      ['không đứng ô', { dungO: false }, null],
      ['không đứng ô, có điểm', { dungO: false, coDiem: true }, null],
    ];
    for (const [ten, vao, ra] of ca) assert(n(vao) === ra, `${ten}: ${n(vao)}`);
  });

  // ---------------------------------------------------------------- Việc 9: lưới lớp thường
  const o = (aid: number) => { const s = one("SELECT raw_score d, raw_total t, entered_by n FROM assessment_scores WHERE attempt_id = ? AND skill = 'listening'", aid); return [s?.d ?? null, s?.t ?? null, s?.n ?? null].join(); };
  check('D40a2-2a · đè 30/40 lên 25/40 rồi Hoàn tác (đúng lệnh lưới gửi) → 25/40, đúng người nhập cũ', thu(() => {
    const gv = P.normalCoreTeacher, a = one("SELECT s.attempt_id id FROM assessment_scores s JOIN assessment_attempts a ON a.id = s.attempt_id JOIN classes c ON c.id = a.class_id AND c.code = 'MB FOU 12' WHERE s.skill = 'listening' AND s.raw_score IS NOT NULL AND a.kind = 'final' LIMIT 1").id;
    saveRegularScore(P.mbManager, a, 'listening', { score: 25, total: 40 }, TODAY);
    const truoc = o(a); assert(truoc === `25,40,${P.mbManager.userId}`, truoc);
    const r = saveRegularScore(gv, a, 'listening', { score: 30, total: 40, diemLucMo: [25, 40] }, TODAY);
    assert(o(a) === `30,40,${gv.userId}` && r.dao, `sau lưu ${o(a)}, dao ${r.dao}`);
    hoanTacSuaDiem(gv, r.dao);
    assert(o(a) === truoc, `sau Hoàn tác ${o(a)}`);
  }));
  check('D40a2-2b · ô trống lưu 30/40 rồi Hoàn tác → ô trống như trước, còn trong Thiếu điểm; lần nhập đầu máy chủ không cấp `dao`', thu(() => {
    const gv = P.normalCoreTeacher, thieu = () => thieuDiem(P.mbManager, {}, TODAY).ds.filter((x: any) => x.lop === 'MB FOU 12' && x.kn === 'listening' && x.khung === 'thuong').flatMap((x: any) => x.hv.map((h: any) => `${x.periodId}:${h.id}`)).sort().join();
    const a = one("SELECT a.id, a.student_id sv FROM assessment_attempts a JOIN classes c ON c.id = a.class_id AND c.code = 'MB FOU 12' JOIN attempt_skills k ON k.attempt_id = a.id AND k.skill = 'listening' AND k.sit_status = 'scheduled' JOIN report_periods rp ON rp.id = k.planned_period_id AND rp.week_start < ? LEFT JOIN assessment_scores s ON s.attempt_id = a.id AND s.skill = 'listening' WHERE s.raw_score IS NULL AND s.no_show_at IS NULL LIMIT 1", d.mondayOfDate(TODAY))
      ?? (() => { const x = one("SELECT a.id, a.student_id sv, k.id kid FROM assessment_attempts a JOIN classes c ON c.id = a.class_id AND c.code = 'MB FOU 12' JOIN attempt_skills k ON k.attempt_id = a.id AND k.skill = 'listening' AND k.sit_status = 'scheduled' LEFT JOIN assessment_scores s ON s.attempt_id = a.id AND s.skill = 'listening' WHERE s.raw_score IS NULL AND s.no_show_at IS NULL LIMIT 1");
        conn.prepare('UPDATE attempt_skills SET planned_period_id = (SELECT id FROM report_periods WHERE week_start < ? ORDER BY week_start DESC LIMIT 1) WHERE id = ?').run(d.mondayOfDate(TODAY), x.kid);
        conn.prepare('UPDATE assessment_attempts SET o_cho_tu = ? WHERE id = ?').run('2026-01-01', x.id); xoaNho(); return x; })();
    const truoc = thieu(), oTruoc = o(a.id); assert(truoc.includes(`:${a.sv}`), `HV phải đang thiếu điểm: ${truoc}`);
    const r = saveRegularScore(gv, a.id, 'listening', { score: 30, total: 40, diemLucMo: [null, null] }, TODAY); xoaNho();
    assert(!r.dao && thieu() !== truoc, `lưu xong phải rời Thiếu điểm, dao ${r.dao}`);
    assert(!r.tuDong, `ca này không được kéo theo việc ngoài ô: ${JSON.stringify(r.tuDong)}`);
    saveRegularScore(gv, a.id, 'listening', { score: null, total: null, diemLucMo: [30, 40] }, TODAY); xoaNho();
    assert(o(a.id) === oTruoc && thieu() === truoc, `ô ${o(a.id)} (trước ${oTruoc}), thiếu ${thieu()}`);
  }));
  check('D40a2-2c · web: không còn nút Vắng nổi; nút ở chỗ ô tổng, ô tổng vẫn Tab tới; Hoàn tác tại ô thay toast sửa điểm; toast vắng, huỷ, xoá giữ', () => {
    const con = (fs.readdirSync(path.join(GOC, 'web/src'), { recursive: true }) as string[]).filter((f) => /\.(tsx?|css)$/.test(f) && /NutVangNoi|nut-vang-noi/.test(doc(`web/src/${f}`)));
    assert(!con.length, `còn NutVangNoi: ${con}`);
    const se = doc('web/src/modules/fasttrack/ScoreEntry.tsx'), lt = doc('web/src/modules/cham/LuoiThuong.tsx'), css = doc('web/src/index.css');
    assert(/lon \|\| vao === 'tong' \? null : nutTaiO\(/.test(se), 'đang ở ô tổng thì nút nhường chỗ');
    assert(/\.che-tong > span:first-child > :is\(span, input:last-child\) \{ opacity: 0; \}/.test(css), 'ô tổng chỉ trong suốt, không gỡ khỏi thứ tự Tab');
    assert(/if \(datVuaLuu\) datVuaLuu\([\s\S]{0,160}\n\s+else if \(r\?\.dao\) thongBaoSuaDiem\(/.test(lt), 'có dấu tại ô thì không toast sửa điểm');
    assert(/cu\[0\] !== null \|\| r\?\.tuDong\) return undefined/.test(lt), 'lần lưu có hệ quả: không nút Hoàn tác');
    assert(/thongBaoVang\(/.test(lt) && /key: `xoa-diem:/.test(lt) && /key: `huy-diem:/.test(lt), 'toast vắng, xoá, huỷ giữ');
  });
}
