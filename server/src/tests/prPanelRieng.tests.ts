/**
 * PHÉP KIỂM PANEL-RIENG (PANEL-V10 B5–B7 + backlog PANEL [XM]):
 *   R1 — panel một em: tên = link + chip SOS có số (không lặp kỹ năng) · hàng Lớp · Target · TVV · Thi · dòng điểm lượt mới nhất.
 *   R2 — "Cần bổ sung đánh giá" → "n PA chưa có kết quả ⓘ", panel số chung (`NganDanhSach`).
 *   R3 — Xét lại: "Khi lưu" một dòng + ⓘ (đủ 4 ý cũ trong ⓘ), dòng điểm Final dùng `DongDiem`.
 *   XM-1 — đầu panel số: số + đơn vị trên dòng tiêu đề, "Cách tính" là ⓘ (không còn `<details>` cuối panel).
 *   XM-2 — bài quá hạn: "Hà chấm" / "… chấm chéo"; bài không ai giữ → `chuaPhanCong` (web: "chưa phân công" + Phân công ›).
 * Thành phần web không chạy được ở đây → quét nguồn (như prPanelChung); phần máy chủ gọi thẳng hàm.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { YThucTestKit } from './yThuc.tests.ts';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const doc = (f: string) => fs.readFileSync(path.join(REPO, f), 'utf8').replace(/\r\n/g, '\n');

export async function runPrPanelRiengTests(t: YThucTestKit & { P: any; checkAsync: (n: string, f: () => Promise<void>) => Promise<void> }) {
  const { check, checkAsync, assert, conn, P } = t;
  console.log('\nPANEL-RIENG · panel một HV · PA chưa có kết quả · Xét lại · đầu panel số · "Hà chấm"');
  const motEm = doc('web/src/modules/students/PanelMotEm.tsx');
  const canBoSung = doc('web/src/modules/cases/NeedsEvaluation.tsx');
  const hieuQua = doc('web/src/modules/phanTich/KyNangPhuongAn.tsx');
  const solieu = doc('web/src/ui/SoLieu.tsx');
  const khung = doc('web/src/ui/KhungPanel.tsx');
  const gvTre = doc('web/src/modules/worklist/PanelGvTre.tsx');

  check('R1 · PanelMotEm: data.diem → DongDiem; ChipSos nhận soLieu + hienKyNang={false}; tên HV là link hồ sơ; hàng Target · TVV · Thi', () => {
    assert(/<DongDiem d=\{data\.diem\}/.test(motEm), 'thiếu DongDiem của data.diem');
    assert(/<ChipSos[^>]*hienKyNang=\{false\}[^>]*soLieu=/.test(motEm.replace(/\n\s*/g, ' ')), 'ChipSos chưa nhận soLieu / hienKyNang={false}');
    assert(/tieu: \(/.test(motEm) && /to=\{duongHoSoHocVien\(studentId\)\}>\{ten\}<\/Link>/.test(motEm), 'tên HV ở đầu panel chưa là link hồ sơ');
    assert(motEm.includes("['Target', data.em.target]") && motEm.includes("[t('TVV'), data.em.tvv]") && motEm.includes('tachNhanLichThi('), 'thiếu hàng Lớp · Target · TVV · Thi');
  });

  await checkAsync('R1 · máy chủ panelMotEm: em.target = Target lộ trình mới nhất ("6.5" / "… KCK"), lichThi cùng hàm trangThaiLichThi', async () => {
    const { panelMotEm } = await import('../classes/hocVienSos.ts');
    const ds = conn.prepare(
      `SELECT c.student_id, c.target_score, c.khong_cam_ket FROM learning_cycles c
        WHERE c.id = (SELECT x.id FROM learning_cycles x WHERE x.student_id = c.student_id ORDER BY (x.status = 'active') DESC, x.seq DESC LIMIT 1)
        ORDER BY c.student_id LIMIT 6`,
    ).all() as any[];
    assert(ds.length > 0, 'demo phải có lộ trình');
    for (const r of ds) {
      const em = panelMotEm(P.admin, r.student_id).em;
      const mong = r.target_score != null ? `${Number(r.target_score).toFixed(1)}${r.khong_cam_ket ? ' KCK' : ''}` : r.khong_cam_ket ? 'KCK' : null;
      assert(em.target === mong, `HV ${r.student_id}: target ${em.target} ≠ ${mong}`);
      assert(em.lichThi === null || em.lichThi.trangThai !== 'chua-co', `HV ${r.student_id}: lichThi chua-co phải là null`);
    }
  });

  await checkAsync('PR-30 · panelMotEm.diemGan: ≤ 2 lượt (mới trước, lượt đầu = lượt SOS); lớp thường có tổng + kết quả theo ngưỡng; web Đang SOS mở rộng bằng MoRongSos', async () => {
    const { panelMotEm, dangSos } = await import('../classes/hocVienSos.ts');
    const rows = dangSos(P.admin).rows;
    assert(rows.length > 0, 'demo phải có em Đang SOS');
    let coHai = 0;
    for (const r of rows.slice(0, 40)) {
      const dg = panelMotEm(P.admin, r.studentId).diemGan;
      if (!dg) continue;
      assert(dg.luot.length <= 2 && new Set(dg.luot.map((l) => l.id)).size === dg.luot.length, `HV ${r.studentId}: lượt trùng / quá 2`);
      assert(dg.luot[0]?.id === r.attemptId, `HV ${r.studentId}: lượt đầu ${dg.luot[0]?.id} ≠ lượt SOS ${r.attemptId}`);
      if (dg.luot.length === 2) { coHai++; assert(dg.dauVao === null || !dg.ratio, 'lớp thường không có Đầu vào'); }
      assert(dg.ratio === !r.ft, `HV ${r.studentId}: ratio ${dg.ratio} ≠ lớp thường ${!r.ft}`);
      if (dg.ratio) for (const o of Object.values(dg.luot[0].o)) if (o.v !== null) assert(o.tong !== null, `HV ${r.studentId}: ô lớp thường thiếu tổng`);
    }
    assert(coHai > 0, 'demo phải có em SOS có 2 lượt điểm');
    const bang = doc('web/src/modules/students/DanhSachHvLop.tsx');
    assert(bang.includes('<MoRongSos r={r}') && bang.includes('hangRieng={hangCua}') && bang.includes('onClick={bamHang(() => doiMo(r))}'), 'BangSosGon chưa mở rộng tại chỗ (bấm dòng = mở rộng)');
  });

  check('R2 · không còn "Cần bổ sung đánh giá" / "PA chờ kết quả" trong web; NeedsEvaluation dùng NganDanhSach + ⓘ', () => {
    const quet = (d: string): string[] => fs.readdirSync(path.join(REPO, d), { withFileTypes: true })
      .flatMap((f) => (f.isDirectory() ? quet(path.join(d, f.name)) : /\.tsx?$/.test(f.name) ? [path.join(d, f.name)] : []));
    const con = quet('web/src').filter((f) => /Cần bổ sung đánh giá|PA chờ kết quả/.test(doc(f)));
    assert(!con.length, `còn chữ cũ: ${con.join(', ')}`);
    assert(/<NganDanhSach /.test(canBoSung) && /<NutLuat /.test(canBoSung) && canBoSung.includes("t('{n} PA chưa có kết quả'"), 'NeedsEvaluation chưa theo B6');
    /* 39c: khối mới đo bằng điểm MT sau, PA chưa ghi kết quả vẫn được tính → bỏ ⓘ "Không tính vào bảng hiệu quả…", giữ số bấm ra danh sách để ghi. */
    assert(/dong=chua-ghi-ket-qua/.test(hieuQua) && hieuQua.includes("t('PA chưa có kết quả')"), 'Phân tích › SOS thiếu dòng PA chưa có kết quả');
  });

  /* R3 (PanelXetLai) gỡ ở N108 — bỏ Xét lại lộ trình. */

  check('XM-1 · KhungPanel dau.tieu; NganDanhSach + PanelGvTre: số trên dòng tiêu đề, Cách tính là ⓘ (không <details>)', () => {
    assert(/tieu\?: ReactNode/.test(khung) && khung.includes('{dau.tieu ?? tieuDe}'), 'KhungPanel thiếu dau.tieu');
    for (const [ten, src] of [['NganDanhSach', solieu.slice(solieu.indexOf('export function NganDanhSach'), solieu.indexOf('export function DanhSachSoLieu'))], ['PanelGvTre', gvTre]] as const) {
      assert(/tieu: \(/.test(src) && /<NutLuat label=\{t\('Cách tính'\)\}>/.test(src), `${ten}: thiếu số / ⓘ trên dòng tiêu đề`);
      assert(!/<summary[^>]*>\{t\('Cách tính'\)\}<\/summary>/.test(src), `${ten}: còn <details> Cách tính`);
    }
  });

  await checkAsync('XM-2 · bài quá hạn: người giữ → "{tên} chấm" / "… chấm chéo"; không ai giữ → chuaPhanCong, web có "chưa phân công" + Phân công ›', async () => {
    const metrics: any = await import('../worklist/metrics.ts');
    const r = metrics.metricSet(P.admin, 'bai-qua-han-nhap-diem', {});
    const rows = metrics.metricResponse(r, true, P.admin).rows as any[];
    assert(rows.length > 0, 'demo phải có bài quá hạn');
    let coNguoi = 0;
    for (const row of rows) {
      const c = r.chiTiet.get(row.id);
      if (c?.nguoi.length) {
        coNguoi++;
        assert(c.chamCheo ? row.nguoi.endsWith('chấm chéo') : row.nguoi.endsWith(' chấm'), `bài ${row.id}: "${row.nguoi}"`);
        assert(!row.chuaPhanCong, `bài ${row.id}: có người mà chuaPhanCong`);
      } else if (c) assert(!!row.chuaPhanCong === !c.chamCheo, `bài ${row.id}: chuaPhanCong sai`);
    }
    assert(coNguoi > 0, 'demo phải có bài có người giữ');
    assert(solieu.includes("r.chuaPhanCong && !r.xong && t('chưa phân công')") && solieu.includes('?viec=phan-cong`'), 'web chưa vẽ "chưa phân công" + Phân công ›');
  });
}
