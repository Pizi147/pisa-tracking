/**
 * PHÉP KIỂM panel nhóm Kết quả PA (CaseLo). N266 (chủ SP 17/12): bỏ ghi gộp — mỗi HV một dòng, mỗi kỹ năng một nút, ghi từng PA ở thân Case.
 *  · `ghiNhanhDuoc` (Ghi nhanh trên DÒNG một HV ở danh sách, OV-13b): PA thường có; Tutor đếm buổi / Mini Test / kết quả cuối không.
 *  · N259 ②: PA đã ghi kỳ này mở lại = khối gọn ✓; PR-45: HV 2 PA cùng Case = một nút kỹ năng.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrGhiNhanhTests(t: YThucTestKit) {
  const { check, assert } = t as any;
  const d: any = await import('../../../shared/domain/index.ts');
  console.log('\nPanel nhóm Kết quả PA (CaseLo)');

  check('GN-1 · ghiNhanhDuoc (dòng một HV): PA thường có, Tutor đếm buổi / Mini Test / kết quả cuối không', () => {
    assert(d.ghiNhanhDuoc({ kind: 'self_study', soBuoi: null, lanCuoi: false }), 'Tự học không ghi nhanh được');
    assert(!d.ghiNhanhDuoc({ kind: 'self_study', soBuoi: null, lanCuoi: true }), 'kết quả cuối ghi nhanh được');
    assert(!d.ghiNhanhDuoc({ kind: 'bo_tro_mien_phi', soBuoi: 4, lanCuoi: false }), 'PA đếm buổi / Mini Test ghi nhanh được');
  });

  check('GN-7 · N259 ② web: PA đã ghi kỳ này mở theo việc Kết quả PA → khối gọn ✓ (không form rỗng); khung lô báo PA vừa ghi', () => {
    const cp = readFileSync(join(process.cwd(), 'web/src/modules/cases/CasePanel.tsx'), 'utf8');
    const lo = readFileSync(join(process.cwd(), 'web/src/modules/congViec/CaseLo.tsx'), 'utf8');
    assert(/if \(!dichMo \|\| !vw\.canEdit \|\| dichGhiXong\) return null;/.test(cp) && /data-pa-da-ghi/.test(cp), 'CasePanel chưa gập PA đã ghi');
    assert(/xXong && viecCua\(x\.group\) === 'ghi-ket-qua' \? 'da-ghi-ket-qua'/.test(lo), 'CaseLo chưa báo PA vừa ghi');
    /* PTA 17/12 (K8): mở từ Đã hoàn thành (`sua`) cũng khối gọn — không form Sửa điền sẵn. */
    assert(/return !!dichMo\.daGhi \|\| !!dichMo\.sua \|\|/.test(cp) && !/suaKq: f\.id/.test(cp), 'mở việc đã xong còn ra form Sửa');
  });

  check('GN-9 · N259 ② (PTA 17/12): lưu kết quả PA mới → "✓ Đã lưu · Hoàn tác" (đường đảo máy chủ), khung nhóm bỏ ✓ PA vừa hoàn tác; Kết quả PA / Phương án đếm theo dòng', () => {
    const cn = readFileSync(join(process.cwd(), 'web/src/modules/cases/CapNhatTuan.tsx'), 'utf8');
    const cp = readFileSync(join(process.cwd(), 'web/src/modules/cases/CasePanel.tsx'), 'utf8');
    const lo = readFileSync(join(process.cwd(), 'web/src/modules/congViec/CaseLo.tsx'), 'utf8');
    assert(/const fMoi = sua \? null/.test(cn) && /hoanTac: fMoi \? async \(\) => \{ (if \(moCase\) await api\.post\(`\/cases\/\$\{moCase\}\/mo-lai`, \{ hoanTac: true \}\); )?await api\.post\(`\/followups\/\$\{fMoi\.id\}\/hoan-tac`/.test(cn), 'lưu kết quả chưa có Hoàn tác');
    assert(/if \(baoHtPa\) \{ reload\(\); baoHtPa\(iv\.id\); \}/.test(cp) && /<BaoHoanTacPa\.Provider value=\{boXongPa\}>/.test(lo), 'Hoàn tác không bỏ ✓ ở khung nhóm');
    /* Mở lại nhóm: HV đã lưu vẫn ở danh sách (✓), N giữ nguyên. */
    assert(/const nhoNhom = new Map/.test(lo) && /useState\(\(\) => dsMoLai\(it\)\)/.test(lo) && /nhoNhom\.set\(it\.key, \{ ds, xong \}\)/.test(lo), 'mở lại nhóm mất HV đã xong');
    /* Số đếm = số dòng: hai kỳ (hạn) Kết quả PA cùng lớp × người là MỘT dòng → MỘT việc. */
    const v = (due: string, sid: number) => ({ group: 'ghi_ket_qua_pa', due, studentId: sid });
    assert(d.khoaDemCu(v('2026-12-01', 1) as any) === d.khoaDemCu(v('2026-12-15', 2) as any), 'Kết quả PA còn đếm tách theo hạn');
    const dong1 = { key: 'gop:kq-pa:case:1:u2', studentId: null, urgency: 'overdue', con: [{ ...v('2026-12-15', 7), key: 'action:1', urgency: 'overdue' }, { ...v('2026-12-15', 7), key: 'action:2', urgency: 'overdue' }] };
    assert(d.donViDem([dong1]).length === 1, 'dòng Kết quả PA một HV hai PA còn đếm 2');
    /* PR-36 (f): nhóm Phương án — một HV hai PA (L, R) là MỘT dòng → đếm MỘT; hai HV vẫn đếm theo nhóm như cũ. */
    const pa = (sid: number, k: string) => ({ group: 'xac_nhan_pa', due: '2026-12-01', khung: 'ft', caseSos: true, tuanThi: 'W2 NOV', sos: 3, studentId: sid, key: k, urgency: 'overdue' });
    assert(d.donViDem([{ key: 'gop:pa:case:1:u2', studentId: null, urgency: 'overdue', con: [pa(7, 'xnpa:1'), pa(7, 'xnpa:2')] } as any]).length === 1, 'dòng Phương án một HV hai PA còn đếm 2');
  });

  check('GN-8 · PR-45 (chủ SP 16/12): HV 2 PA cùng Case (cùng kỹ năng) → MỘT nút kỹ năng (L → R → W → S); N266 trái mỗi HV một dòng, không gộp ghi', () => {
    const V = (key: string, sv: number, cs: number) => ({ key, studentId: sv, caseId: cs });
    const g = d.gomTheoCase([V('a1', 1, 10), V('a2', 1, 11), V('a3', 1, 10), V('b1', 2, 20), V('a4', 1, 11)]);
    assert(g.length === 3, `số mục sai: ${g.length}`);
    assert(g[0].map((x: any) => x.key).join() === 'a1,a3' && g[1].map((x: any) => x.key).join() === 'a2,a4', 'gom sai Case / sai thứ tự (PA tới trước phải đứng đầu)');
    assert(d.khoaCaseLo(V('x', 1, 10)) !== d.khoaCaseLo(V('y', 2, 10)) && d.khoaCaseLo({ key: 'k', studentId: 1, caseId: null }) === '1|k', 'khoá HV + Case sai');
    assert(d.gomTheoCase([{ key: 's', studentId: 1, caseId: 4, kn: 'Speaking' }, { key: 'r', studentId: 1, caseId: 1, kyNang: ['R'] }, { key: 'w', studentId: 1, caseId: 3, kn: 'Writing Task 1' }, { key: 'l', studentId: 1, caseId: 2, kyNang: ['L'] }]).map((g: any) => g[0].key).join('') === 'lrws', 'tab / dòng kỹ năng chưa theo L → R → W → S');
    const lo = readFileSync(join(process.cwd(), 'web/src/modules/congViec/CaseLo.tsx'), 'utf8');
    assert(/const nhomHv = \(sid: number \| null\) => gomTheoCase\(cuaHv\(sid\)\)/.test(lo) && /cacCase = em \? nhomHv\(em\.studentId\)/.test(lo), 'tab kỹ năng chưa gom theo Case');
    /* N266 (chủ SP 17/12): Kết quả PA không gộp ghi — không ô tick, không "ghi riêng", không dòng con kỹ năng, không form Ghi nhanh lô. */
    assert(!/type="checkbox"/.test(lo) && !/ghi riêng/.test(lo) && !/cs-lo-con/.test(lo) && !/function GhiNhanh/.test(lo) && !/ket-qua-lo/.test(lo), 'panel nhóm còn phần ghi gộp (N266)');
    assert(/hvXong\(h\.studentId\) && <span className="text-ok"/.test(lo), 'dòng HV chưa có ✓ khi xong');
    /* PTA 17/12 (K3 + K5): thân Case đã mở giữ lại (ẩn) — đổi HV / kỹ năng không hỏi, quay lại còn chữ; chỉ ✕ / Esc / Việc tiếp hỏi (mở lại đúng HV còn chữ). */
    assert(/<div key=\{k\} hidden=\{k !== kEm\}><HienLaiPanel\.Provider/.test(lo) && /const dongPanel = \(\) => boChuRoi\(\(\) => setDong\(true\)/.test(lo)
      && /onDong=\{dongPanel\}/.test(lo) && /onClose=\{dongPanel\}/.test(lo) && (lo.match(/boChuRoi\(/g) ?? []).length === 2, 'đổi HV còn hỏi bỏ chữ / đóng không hỏi');
    assert(/if \(daBo\.current\) \{ tiep\(\); return; \}/.test(readFileSync(join(process.cwd(), 'web/src/ui/KhungPanel.tsx'), 'utf8')), 'Bỏ chữ rồi còn hỏi lần hai');
    assert(/hvs\.length > 1 && conLai > 0 && <button/.test(lo), '"HV tiếp ›" còn hiện khi đã còn 0');
    assert(/const baoXong = \(them: string\[\]\) => \{ if \(ds\.every\(/.test(lo) && !/\n\s*onDaLam\(\);\r?\n\s*\};/.test(lo), 'lưu một PA / vài HV không được báo cả nhóm đã làm (✓ dòng nhóm)');
  });
}
