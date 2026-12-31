/**
 * PHÉP KIỂM ĐỢT 71i (`docs/superpowers/specs/2026-12-30-dot-71-sua-loi-ra/ke-hoach.md`, nhóm 23): chữ, màu, con trỏ còn sót.
 * U1-L01 (lớp CSS viết ghép) do `scripts/kiem-css.mjs` bắt, không lặp ở đây.
 */
import fs from 'node:fs';
import path from 'node:path';

export async function runPrDot71iTests(t: { check: (ten: string, fn: () => void) => void; assert: (ok: unknown, chu: string) => void }) {
  const { check, assert } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  console.log('\nĐỢT 71i: chữ, màu, con trỏ còn sót');

  const doc = (f: string) => fs.readFileSync(path.resolve(f), 'utf8');
  /* Bỏ chú thích: chỉ soi chữ chạy. */
  const ma = (f: string) => doc(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1');
  const cay = (g: string): string[] => fs.readdirSync(path.resolve(g), { recursive: true }).map(String).filter((f) => /\.tsx?$/.test(f)).map((f) => path.join(g, f).replace(/\\/g, '/'));

  check('71i-1 (U1-L02) · kết quả Case: mức nào cùng tên với kết quả PA thì cùng màu', () => {
    const tone = d.CASE_OUTCOME_TONE as Record<string, string> | undefined;
    assert(tone, 'chưa có bảng màu kết quả Case');
    for (const [ma1, ten] of Object.entries(d.CASE_OUTCOME_LABEL as Record<string, string>)) {
      assert(['ok', 'warn', 'danger', 'muted'].includes(tone![ma1]), `${ma1} chưa có màu`);
      const pa = Object.entries(d.FOLLOWUP_OUTCOME_LABEL as Record<string, string>).find(([, x]) => x === ten)?.[0];
      if (pa) assert(tone![ma1] === d.OUTCOME_TONE[pa], `"${ten}": Case ${tone![ma1]}, PA ${d.OUTCOME_TONE[pa]}`);
    }
    assert(tone!.much_better === 'ok' && tone!.worse === 'danger', 'tiến bộ rõ phải xanh, tệ hơn phải đỏ');
    assert(/CASE_OUTCOME_TONE\[/.test(ma('web/src/modules/cases/CasePanel.tsx')), 'panel Case chưa dùng bảng màu của Case');
  });

  check('71i-2 (U1-L06) · không còn tên loại PA "Tutor" viết cứng trong chữ hiện ra màn', () => {
    const sai = /(Case \+ |\bPA |\bCase |Học kèm 1-1 với |[Ss]ố buổi |\+ PA\b.{0,12}|ghi PA, )Tutor\b|Tutor · tính|'Tutor \(học kèm\)'|Bổ trợ, Tutor|<span>Tutor /;
    const tep = [...cay('web/src'), ...cay('shared/domain'), ...cay('shared/huongDan'), ...cay('server/src').filter((f) => !/\/(tests|migrate|seed)\/|\/migrate\.ts$/.test(f))];
    const con = tep.flatMap((f) => ma(f).split('\n').filter((l) => sai.test(l)).map((l) => `${f}: ${l.match(sai)![0]}`));
    assert(!con.length, con.join(' | '));
  });

  check('71i-3 (U1-L10) · "GVCN <tên>" một khối chung cho Danh sách HV và Kế hoạch Test', () => {
    for (const f of ['web/src/modules/students/StudentsPage.tsx', 'web/src/modules/test/keHoach/LopKeHoach.tsx']) assert(/<GvcnLop\b/.test(ma(f)) && /ui\/GvcnLop\.tsx/.test(ma(f)), `${f} chưa dùng khối chung`);
  });

  check('71i-4 (U1-L12) · tên bài viết liền "MT1", không "MT 1" hay "Mock Test 1"', () => {
    for (const f of ['web/src/modules/students/CotCaseHv.tsx', 'web/src/modules/students/hoSo/DuongToiTarget.tsx', 'server/src/students/suKien.ts']) {
      const con = ma(f).match(/(Mock Test |\bMT )\$\{(a\.attemptNo|l\.so)\}/g);
      assert(!con, `${f}: ${con?.join(', ')}`);
    }
  });

  check('71i-5 (K10-L13) · Hướng dẫn: Thi thật mặc định một tháng; không còn khối "Điểm Mock Test của lớp"', () => {
    for (const f of ['ql', 'cx', 'tvv']) assert(!/Chi nhánh(?: mặc định)? một tháng, SOS/.test(doc(`shared/huongDan/${f}.ts`)), `${f}: còn câu chỉ nói Chi nhánh một tháng`);
    assert(!doc('shared/huongDan/admin.ts').includes('Điểm Mock Test của lớp'), 'admin: còn tên khối cũ');
  });

  check('71i-6 (L1-L08, L2-L11) · Xác nhận PA đặt sẵn con trỏ; lịch ô Hạn đã qua mở ở tháng này', () => {
    assert(/autoFocus=\{xacNhan\}/.test(ma('web/src/modules/cases/FormPa.tsx')), 'ô Nội dung của Xác nhận PA chưa đặt con trỏ');
    assert(/if \(!soan\)[\s\S]{0,600}preventScroll: true/.test(ma('web/src/ui/OMau.tsx')), 'ô soạn chưa nhận con trỏ (hoặc làm panel cuộn)');
    assert(/laHan && dangChon < homNay \? homNay : dangChon/.test(ma('web/src/ui/LichNho.tsx')), 'lịch ô Hạn còn mở ở tháng của hạn cũ');
    assert(/<LichNho laHan\b/.test(ma('web/src/ui/DongHan.tsx')), 'dòng Hạn chưa báo là ô Hạn');
  });
}
