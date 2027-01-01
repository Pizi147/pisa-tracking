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
  check('D40a2-2c · web: không còn nút Vắng nổi; nút ở chỗ ô tổng, ô tổng chỉ trong suốt (Đợt 78e: vào bằng "/", không qua Tab); Hoàn tác tại ô thay toast sửa điểm; toast vắng, huỷ, xoá giữ', () => {
    const con = (fs.readdirSync(path.join(GOC, 'web/src'), { recursive: true }) as string[]).filter((f) => /\.(tsx?|css)$/.test(f) && /NutVangNoi|nut-vang-noi/.test(doc(`web/src/${f}`)));
    assert(!con.length, `còn NutVangNoi: ${con}`);
    const se = doc('web/src/modules/fasttrack/ScoreEntry.tsx'), lt = doc('web/src/modules/cham/LuoiThuong.tsx'), css = doc('web/src/index.css');
    assert(/lon \|\| vao === 'tong' \? null : nutTaiO\(/.test(se), 'đang ở ô tổng thì nút nhường chỗ');
    assert(/\.o-cap:has\(> \.nut-vang\) > \.o-hai-so > :is\(span, \.o-tong\) \{ opacity: 0; \}/.test(css), 'ô tổng chỉ trong suốt, không gỡ khỏi trang');
    assert(/if \(datVuaLuu\) datVuaLuu\([\s\S]{0,160}\n\s+else if \(r\?\.dao && !mayLam\) thongBaoSuaDiem\(/.test(lt), 'có dấu tại ô thì không toast sửa điểm');
    assert(/cu\[0\] !== null \|\| r\?\.tuDong\) return undefined/.test(lt), 'lần lưu có hệ quả: không nút Hoàn tác');
    assert(/thongBaoVang\(/.test(lt) && /key: `xoa-diem:/.test(lt) && /key: `huy-diem:/.test(lt), 'toast vắng, xoá, huỷ giữ');
  });

  check('D40a2-2d · web (PTA xem ảnh): nút Vắng ở lưới một chữ (Đợt 78e: "Vắng → huỷ" khi lần này là huỷ), tuần dời tới ở title + aria-label; bảng nửa màn mọi cột môn cùng bề rộng, ⋯ đứng cạnh ô chứ không đè lên ô', () => {
    const se = doc('web/src/modules/fasttrack/ScoreEntry.tsx'), lt = doc('web/src/modules/cham/LuoiThuong.tsx'), css = doc('web/src/index.css');
    assert(/title=\{chuNutVang\(cell\.vangRa, homNay\)\} aria-label=\{chuNutVang\(cell\.vangRa, homNay\)\} data-huy=\{huyLuon \|\| undefined\}>\{huyLuon \? t\('Vắng → huỷ'\) : t\('Vắng'\)\}<\/button>/.test(se), 'chữ nút Vắng');
    assert(/rong: trongPanel \? rongMon : cotSuaDuoc\(k\) \? COT_MON : 128/.test(lt), 'cột môn nửa màn cùng một bề rộng');
    assert(!/\.luoi-thuong-pn \.o-ba \{[^}]*position: absolute/.test(css), '⋯ không đè lên ô nhập');
  });

  // ---------------------------------------------------------------- Việc 10: hộp chấm Fast Track
  const { classScoreSheet }: any = await import('../fasttrack/attempts.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  check('D40a2-3a · cờ boKyNang của lưới Fast Track: Head, Admin đúng chi nhánh có; GVCN, GV bộ môn, BPXL, Admin chi nhánh khác không', () => {
    const lop = one("SELECT id, branch_id cn FROM classes WHERE code = 'MB FT 101'");
    const admin = (dung: boolean) => one(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id AND r.key = 'office_admin' WHERE ur.status = 'active' AND ur.branch_id ${dung ? '=' : '!='} ?
      AND NOT EXISTS (SELECT 1 FROM user_roles k JOIN roles z ON z.id = k.role_id WHERE k.user_id = ur.user_id AND k.status = 'active' AND (k.branch_id IS NULL OR (k.branch_id = ?) != ?)) LIMIT 1`, lop.cn, lop.cn, dung ? 1 : 0)?.id;
    const bpxl = one("SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id AND r.key = 'scheduler' WHERE ur.status = 'active' LIMIT 1").id;
    /* Người không mở được lưới của lớp (403) cũng là không có cờ. */
    const co = (p: any): boolean => { xoaNho(); try { return classScoreSheet(p, lop.id, null, TODAY).quyen.boKyNang === true; } catch (e: any) { assert(e?.status === 403, String(e)); return false; } };
    assert(admin(true) && admin(false), 'bộ thử cần Admin MB và Admin chi nhánh khác');
    for (const [ten, p, ra] of [['Head MB', P.mbManager, true], ['Admin MB', loadPrincipal(admin(true)), true], ['GVCN', P.coreTeacher, false], ['GV bộ môn', P.subjectTeacher, false],
      ['BPXL', loadPrincipal(bpxl), false], ['Admin chi nhánh khác', loadPrincipal(admin(false)), false], ['Head CP', P.cpManager, false]] as const) assert(co(p) === ra, `${ten}: ${co(p)}`);
    assert('boKyNang' in classScoreSheet(P.coreTeacher, lop.id, null, TODAY).quyen, 'cờ phải có trong lưới');
  });
  check('D40a2-3b · web: chân hộp Vắng · Lưu · đóng · Lưu · bài tiếp; Vắng chỉ ở ô chưa có điểm, gõ điểm thì ẩn mà giữ chỗ; ⋯ có "Xoá {mon} khỏi {dot}" sau Huỷ điểm, chỉ khi có cờ', () => {
    const hop = doc('web/src/modules/fasttrack/HopNhapDiemHop.tsx'), tt = doc('web/src/modules/cham/thaoTacO.tsx');
    const chan = hop.slice(hop.indexOf('const chan = '), hop.indexOf('const menuDau')), than = hop.slice(hop.indexOf('const than = '), hop.indexOf('const chan = '));
    const v = chan.indexOf('onClick={ghiVang}'), dg = chan.indexOf("t('Lưu · đóng')"), tiep = chan.indexOf("t('Lưu · bài tiếp ›')");
    assert(v > 0 && v < dg && dg < tiep && !than.includes('ghiVang'), `thứ tự chân hộp ${[v, dg, tiep]}`);
    assert(/nut-vang \$\{doiDiem \? 'invisible' : ''\}/.test(chan), 'đang gõ điểm: Vắng ẩn, giữ chỗ');
    assert(chan.split('disabled={busy || trong}').length === 4 && /const trong = !!cm\.trung \|\| \(!daGo && !haiKieu && !nhap && !vang && !daLuu && !ketThuc && !cell\.noShow && !coDiemChinhThuc\(cell\)\);/.test(hop), 'hộp trống chưa gõ gì: hai nút Lưu mờ; bài đã có điểm vẫn bấm "Lưu · bài tiếp" để sang');
    assert(/key: 'huy-diem'[^\n]*\n\s*\.\.\.\(thaoTac\?\.boKyNang \? \[\{ key: 'bo-ky-nang', nhan: t\('Xoá \{mon\} khỏi \{dot\}'/.test(hop), 'mục Xoá sau Huỷ điểm');
    assert(/q\?\.boKyNang && tt !== 'khong-yeu-cau'/.test(tt), 'không cờ thì ẩn');
  });
  const { setSkillSkip }: any = await import('../fasttrack/attempts.ts');
  const { huyDiemKn }: any = await import('../fasttrack/absence.ts');
  check('D40a2-3c · Xoá kỹ năng đã có điểm khỏi MT rồi Hoàn tác (đúng hai lệnh web gửi) → kỹ năng về, điểm và band như trước; web có Hoàn tác ở toast', thu(() => {
    const a = one("SELECT s.attempt_id id FROM assessment_scores s JOIN assessment_attempts a ON a.id = s.attempt_id AND a.kind = 'mock' AND a.status != 'cancelled' JOIN classes c ON c.id = a.class_id AND c.code = 'MB FT 101' WHERE s.skill = 'reading' AND s.raw_score IS NOT NULL ORDER BY a.id DESC LIMIT 1").id;
    const xem = () => { xoaNho(); const s = one("SELECT raw_score r, band b FROM assessment_scores WHERE attempt_id = ? AND skill = 'reading'", a), k = one("SELECT required q FROM attempt_skills WHERE attempt_id = ? AND skill = 'reading'", a); return [s?.r ?? null, s?.b ?? null, k?.q ?? 1].join(); };
    const truoc = xem();
    const r = setSkillSkip(P.mbManager, a, 'reading', true, 'thử', { xoaDiem: true });
    assert(r.daXoaDiem === true, 'máy chủ phải báo đã xoá điểm để web trả lại đúng điểm');
    assert(xem() !== truoc && xem().endsWith(',0'), `sau xoá ${xem()}`);
    setSkillSkip(P.mbManager, a, 'reading', false); huyDiemKn(P.mbManager, a, 'reading', false);
    assert(xem() === truoc, `trước ${truoc}, sau Hoàn tác ${xem()}`);
    const hop = doc('web/src/modules/fasttrack/HopThaoTacMt.tsx');
    assert(/tt === 'bo-ky-nang' \? \{[^\n]*nhan: t\('Hoàn tác'\), onBam: \(\) => void traLaiKn\(\)/.test(hop) && /skip`, \{ skipped: false \}/.test(hop), 'toast Xoá phải có Hoàn tác');
  }));
}
