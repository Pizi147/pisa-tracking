/**
 * PHÉP KIỂM GOPY-CON-BAI (chủ SP 03/12, Admin CP: "chấm xong 1 lượt, chưa chấm hết, web đã cho hoàn thành, tô xanh và ẩn cv, F5 mới hiện lại").
 * Gốc: panel nhập điểm (theo tuần — Mock / Speaking theo tuần; theo lượt — Progress / Final / MT0) gọi `onDaLam` ở MỖI lần lưu ô → Công việc ẩn dòng
 * (`anCho`) rồi coi là xong vì dòng không còn trong bản đang hiện. Đúng: dòng chỉ xong khi hết bài (còn 0).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { YThucTestKit } from './yThuc.tests.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const doc = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

export async function runPrGopYConBaiTests(t: YThucTestKit) {
  const { check, assert } = t as any;
  const d: any = await import('../../../shared/domain/index.ts');
  console.log('\nGOPY-CON-BAI · lưu một ô không phải xong việc chấm');

  check('GOPY-CON-BAI ① · xongViecCham: chưa lưu / còn bài / chưa biết số → chưa xong; đã lưu + còn 0 → xong', () => {
    assert(!d.xongViecCham(false, 0), 'chưa lưu trong panel → không báo (việc đã hết từ trước)');
    assert(!d.xongViecCham(true, 2), 'lưu 1/3 HV (còn 2) → dòng còn');
    assert(!d.xongViecCham(true, null) && !d.xongViecCham(true, undefined), 'chưa biết số còn → không báo');
    assert(d.xongViecCham(true, 0), 'lưu hết → xong');
  });

  check('GOPY-CON-BAI ② · hai panel nhập điểm không gọi onDaLam ở mỗi lần lưu — qua useXongViecCham (theo tuần: Mock / S tuần; theo lượt: Progress / Final / MT0)', () => {
    const tuan = doc('web/src/modules/congViec/PanelNhapDiemTuan.tsx');
    const viec = doc('web/src/modules/congViec/PanelViec.tsx');
    assert(!/const daLuu = \(\) => \{[^}]*onDaLam\(\)/.test(tuan) && /useXongViecCham\(motLop \? demBai\?\.con : null, onDaLam\)/.test(tuan), 'PanelNhapDiemTuan còn báo xong mỗi lần lưu');
    assert(!/const daLuu = \(daThay\?: boolean\) => \{[^}]*onDaLam\(\)/.test(viec) && /useXongViecCham\(conBai, onDaLam\)/.test(viec), 'PanelNhapDiem còn báo xong mỗi lần lưu');
    assert(/xongViecCham\(daLuu, con\)/.test(tuan), 'hook phải đọc xongViecCham');
    /* Speaking chấm chéo (PanelChamSpeaking) đã đúng: chỉ báo khi hàng đợi hết hẳn. */
    assert(/const hetHet = soLuu > 0 && data\?\.soBai === 0;/.test(doc('web/src/modules/congViec/PanelChamSpeaking.tsx')), 'Chấm Speaking: chỉ báo khi hết hàng đợi');
  });
}
