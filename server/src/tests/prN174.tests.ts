/**
 * PHÉP KIỂM N174 (chủ SP 08/12 tối): Mô tả vi phạm theo khung — `moTaViPham` (câu đầu "**Em** vi phạm **{tên}** · {ngày}." + dòng nhãn đậm: Bậc · Lần thứ
 * trong khoá · Kỹ năng / môn · GV ghi · Mô tả của GV; nhiều vi phạm mỗi vi phạm một dòng) · Mô tả của GV có định dạng / nhiều dòng vào MỘT dòng mục · `chuMotDong`
 * cho dòng danh sách / bảng · khối việc Xử lý vi phạm + Đã thực hiện có `moTaTuDong` (người không đọc nội dung tuyến → null).
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrN174Tests(t: YThucTestKit) {
  const { check, assert, conn, TODAY, P, classId, addDays } = t as any;
  console.log('\nN174 · Mô tả vi phạm theo khung');

  const intake: any = await import('../classes/intake.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const bp: any = await import('../yThuc/baoPhTvv.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const { chuMotDong, tachTenMoTa } = await import('../../../shared/domain/index.ts');
  const nc: any = await import('../platform/nguCanhRequest.ts');
  const { xoaNho } = nc;
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const lop = classId('MB FT 101');
  let dem = 0;
  const moiEm = (): { id: number; ten: string } => {
    const ten = `N174 HV ${++dem}-${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `n174-${ten}` } as any);
    const st = mot('SELECT id FROM students WHERE full_name = ?', ten);
    boLichTuTao(conn, mot("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", st.id).id);
    return { id: st.id as number, ten };
  };
  const viPham = (sid: number, ngay: number, description = '') => viol.recordViolation(P.w1Teacher, { studentId: sid, category: 'conduct', ten: 'Nói chuyện riêng trong giờ', description, occurredOn: addDays(TODAY, ngay) }).violation.id as number;
  const dd = (n: number) => { const d = addDays(TODAY, n); return `${d.slice(8, 10)}/${d.slice(5, 7)}`; };

  check('N174-1 · moTaViPham: một vi phạm → câu đầu + dòng nhãn đậm; Mô tả GV có danh sách / nhiều dòng vào một dòng; nhiều vi phạm mỗi vi phạm một dòng; không vi phạm → ghi chú', () => {
    const v = { ngay: '2026-09-07', ten: 'Đi học muộn', moTa: 'Muộn **20 phút**\n- không báo trước\n- lần 2 trong tuần', skills: ['reading'], nguoiGhi: 'Cô A', thu: 3 };
    const mt1 = bp.moTaViPham('Nguyễn B', [v], 'Report 1', null);
    const dong = mt1.split('\n');
    assert(dong[0] === '**Nguyễn B** vi phạm **Đi học muộn** · 07/09.' && dong[1] === '- **Bậc:** Report 1' && dong[2] === '- **Lần thứ trong khoá:** 3'
      && dong[3].startsWith('- **Kỹ năng / môn:** ') && dong[4] === '- **GV ghi:** Cô A' && dong[5] === '- **Mô tả của GV:** Muộn **20 phút** · không báo trước · lần 2 trong tuần' && dong.length === 6, mt1);
    const mt2 = bp.moTaViPham('Nguyễn B', [v, { ...v, ngay: '2026-09-09', moTa: '', skills: [], nguoiGhi: null, thu: 4 }], null, 'Nhắc nhở');
    assert(mt2 === `**Nguyễn B** có **2 vi phạm** · 07/09 – 09/09.\n- **Đi học muộn** · 07/09 · lần 3 trong khoá · ${mt1.split('\n')[3].slice('- **Kỹ năng / môn:** '.length)} · GV ghi: Cô A — Muộn **20 phút** · không báo trước · lần 2 trong tuần\n- **Đi học muộn** · 09/09 · lần 4 trong khoá\n- **Ghi chú GVCN:** Nhắc nhở`, mt2);
    /* Dữ liệu cũ (cột tên trống) mô tả dài có định dạng → tên cắt từ chữ trơn, không lộ ký hiệu; chữ thường như cũ. */
    const tm = tachTenMoTa(null, 'Em nói chuyện riêng nhiều lần trong giờ **Speaking**, đã nhắc hai lần nhưng không dừng\n- Dùng điện thoại', 'conduct');
    assert(!tm.ten.includes('**') && tm.ten.endsWith('…') && tm.moTa.includes('**Speaking**'), `tên cắt: ${tm.ten}`);
    assert(JSON.stringify(tachTenMoTa(null, 'Đi muộn 20 phút', 'conduct')) === JSON.stringify({ ten: 'Đi muộn 20 phút', moTa: '' }), 'chữ thường ngắn như cũ');
    /* PTA rà #2784: không lặp — tên cắt từ mô tả → dòng chỉ hiện mô tả một lần; mô tả = tên → không đuôi; chỉ nhắc (thu 0) → không "lần"; ngắn nhiều dòng → không lặp tên; `*` / `_` lẻ giữ */
    const cu = { ngay: '2026-09-10', ...tm, skills: [], nguoiGhi: 'Cô C', thu: 0 };
    const mt3 = bp.moTaViPham('Nguyễn B', [v, cu, { ...v, ten: 'Đi muộn', moTa: 'Đi muộn', thu: 0 }], null, null).split('\n');
    assert(mt3[2] === '- Em nói chuyện riêng nhiều lần trong giờ **Speaking**, đã nhắc hai lần nhưng không dừng · Dùng điện thoại · 10/09 · GV ghi: Cô C'
      && mt3[3].startsWith('- **Đi muộn** · 07/09 · ') && !mt3[3].includes('—') && !mt3[3].includes('lần '), mt3.join('\n'));
    assert(!bp.moTaViPham('Nguyễn B', [{ ...v, thu: 0 }], null, null).includes('Lần thứ'), 'một vi phạm chỉ nhắc: không dòng Lần thứ');
    assert(JSON.stringify(tachTenMoTa(null, 'Đi muộn\n- 20 phút', 'conduct')) === JSON.stringify({ ten: 'Đi muộn · 20 phút', moTa: '' }), 'ngắn nhiều dòng không lặp tên');
    assert(tachTenMoTa(null, 'Điểm 3*4 sai, file bai_tap_1_2', 'conduct').ten === 'Điểm 3*4 sai, file bai_tap_1_2', '`*` / `_` lẻ giữ');
    assert(bp.moTaViPham('X', [], 'Report 1', ' Ghi chú ') === 'Ghi chú' && bp.moTaViPham('X', [], null, null) === null, 'không vi phạm');
    assert(chuMotDong('**Đậm** dòng 1\n- mục a\n- mục [b](https://a.vn)') === 'Đậm dòng 1 · mục a · mục b (https://a.vn)' && chuMotDong(null) === '', chuMotDong('**Đậm** dòng 1\n- mục a'));
  });

  check('N174-2 · Khối việc: Xử lý vi phạm có Mô tả lập sẵn (bậc kế, lần thứ trong khoá, mô tả GV); Đã thực hiện có bậc + ghi chú; mô tả đã lưu thì vẫn giữ; vi phạm chỉ nhắc không đếm lần', () => {
    const em = moiEm();
    const a = viPham(em.id, -3, 'Nói **to** trong giờ');
    conn.prepare('UPDATE violations SET chi_nhac = 1 WHERE id = ?').run(viPham(em.id, -2));   // chỉ nhắc: không vào "lần thứ"
    const b = viPham(em.id, -1);
    const k = gv.xemGiaoViec(P.coreTeacher, 'xu_ly', em.id); xoaNho();
    const mt = k.moTaTuDong as string;
    assert(k.viPham?.length >= 2 && mt.startsWith(`**${em.ten}** có **${k.viPham.length} vi phạm** · `) && /- \*\*Bậc:\*\* .+ \(bậc kế\)/.test(mt)
      && mt.includes(`- **Nói chuyện riêng trong giờ** · ${dd(-3)} · lần 1 trong khoá`) && mt.includes(`- **Nói chuyện riêng trong giờ** · ${dd(-1)} · lần 2 trong khoá`)
      && mt.includes('— Nói **to** trong giờ'), mt);
    const m = xu.xacNhanXuLy(P.coreTeacher, em.id, { violationIds: [a, b], performedOn: TODAY, performerName: null, note: 'Nhắc nhở HV sau giờ học' }); xoaNho();
    const bao = mot('SELECT id FROM viec_bao_ph WHERE measure_id = ?', m.id).id as number;
    const kb = gv.xemGiaoViec(P.coreTeacher, 'bao_ph', bao); xoaNho();
    assert((kb.moTaTuDong as string).startsWith(`**${em.ten}** có **2 vi phạm** · ${dd(-3)} – ${dd(-1)}.\n- **Bậc:** `) && kb.moTa === null, `Trao đổi với PH: ${kb.moTaTuDong}`);
    /* Panel Trao đổi với PH (TVV) dùng CÙNG hàm, có thêm ghi chú GVCN. */
    const x = bp.xemViecBaoPh(P.admin, bao); xoaNho();
    assert(x.boiCanh.noiDung === `${kb.moTaTuDong}\n- **Ghi chú GVCN:** Nhắc nhở HV sau giờ học`, `${x.boiCanh.noiDung}`);
    /* Tốc độ: khung lập trong bộ nhớ từ vi phạm đã đọc ("lần thứ" là câu con trong CÙNG câu vi phạm) — số câu mở panel ghi vào mô tả PR. */
    const { soCauSql, trongBoNho } = nc;
    const demCau = <T>(fn: () => T): number => { xoaNho(); const s0 = soCauSql(); trongBoNho(fn); return soCauSql() - s0; };
    const cXl = demCau(() => gv.xemGiaoViec(P.coreTeacher, 'xu_ly', em.id)), cBp = demCau(() => gv.xemGiaoViec(P.coreTeacher, 'bao_ph', bao)), cTvv = demCau(() => bp.xemViecBaoPh(P.admin, bao));
    console.log(`      (đo: khối Xử lý vi phạm ${cXl} câu · khối Trao đổi với PH ${cBp} · panel TVV ${cTvv})`);
  });
}
