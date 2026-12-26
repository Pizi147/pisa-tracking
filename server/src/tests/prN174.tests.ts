/**
 * PHÉP KIỂM N174 → N313 ① (chủ SP 19/12): Mô tả vi phạm lập sẵn MỘT dòng — `moTaViPham` ("**bậc** · n vi phạm · ngày", danh sách vi phạm ngay dưới kể đủ) · `tachTenMoTa` · `chuMotDong`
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

  check('N174-1 · moTaViPham (N313 ①): một dòng "**bậc** · n vi phạm · ngày"; bậc kèm ngoặc chỉ đậm tên; ghi chú người gõ một dòng; không vi phạm → ghi chú', () => {
    const v = (ngay: string) => ({ ngay });
    assert(bp.moTaViPham([v('2026-12-14'), v('2026-12-15')], 'RP 1.1') === '**RP 1.1** · 2 vi phạm · 14/12 – 15/12', 'nhiều');
    assert(bp.moTaViPham([v('2026-12-08')], 'RP 1.1 (bậc kế)') === '**RP 1.1** (bậc kế) · 1 vi phạm · 08/12', 'bậc kế: chỉ đậm tên bậc');
    assert(bp.moTaViPham([v('2026-12-08'), v('2026-12-08')], null) === '2 vi phạm · 08/12', 'cùng ngày, không bậc');
    assert(bp.moTaViPham([v('2026-12-08')], 'RP 1.1', 'Gọi PH\n- hẹn lại') === '**RP 1.1** · 1 vi phạm · 08/12\n- **Ghi chú GVCN:** Gọi PH · hẹn lại', 'ghi chú người gõ');
    /* Dữ liệu cũ (cột tên trống) mô tả dài có định dạng → tên cắt từ chữ trơn, không lộ ký hiệu; chữ thường như cũ. */
    const tm = tachTenMoTa(null, 'Em nói chuyện riêng nhiều lần trong giờ **Speaking**, đã nhắc hai lần nhưng không dừng\n- Dùng điện thoại', 'conduct');
    assert(!tm.ten.includes('**') && tm.ten.endsWith('…') && tm.moTa.includes('**Speaking**'), `tên cắt: ${tm.ten}`);
    assert(JSON.stringify(tachTenMoTa(null, 'Đi muộn 20 phút', 'conduct')) === JSON.stringify({ ten: 'Đi muộn 20 phút', moTa: '' }), 'chữ thường ngắn như cũ');
    /* PTA rà #2784: ngắn nhiều dòng → không lặp tên; `*` / `_` lẻ giữ */
    assert(JSON.stringify(tachTenMoTa(null, 'Đi muộn\n- 20 phút', 'conduct')) === JSON.stringify({ ten: 'Đi muộn · 20 phút', moTa: '' }), 'ngắn nhiều dòng không lặp tên');
    assert(tachTenMoTa(null, 'Điểm 3*4 sai, file bai_tap_1_2', 'conduct').ten === 'Điểm 3*4 sai, file bai_tap_1_2', '`*` / `_` lẻ giữ');
    assert(bp.moTaViPham([], 'RP 1.1', ' Ghi chú ') === 'Ghi chú' && bp.moTaViPham([], null) === null, 'không vi phạm');
    assert(chuMotDong('**Đậm** dòng 1\n- mục a\n- mục [b](https://a.vn)') === 'Đậm dòng 1 · mục a · mục b (https://a.vn)' && chuMotDong(null) === '', chuMotDong('**Đậm** dòng 1\n- mục a'));
  });

  check('N174-2 · Khối việc: Xử lý vi phạm có Mô tả lập sẵn một dòng (bậc kế · n vi phạm · ngày); Đã thực hiện có bậc + ghi chú; mô tả đã lưu thì vẫn giữ', () => {
    const em = moiEm();
    const a = viPham(em.id, -3, 'Nói **to** trong giờ');
    conn.prepare('UPDATE violations SET chi_nhac = 1 WHERE id = ?').run(viPham(em.id, -2));   // chỉ nhắc: không vào "lần thứ"
    const b = viPham(em.id, -1);
    const k = gv.xemGiaoViec(P.coreTeacher, 'xu_ly', em.id); xoaNho();
    const mt = k.moTaTuDong as string;
    /* N313 ①: một dòng + dòng từng vai (N509), không kể lại tên / mô tả GV (danh sách ngay dưới). */
    assert(k.viPham?.length >= 2 && new RegExp(`^\\*\\*.+\\*\\* \\(bậc kế\\) · ${k.viPham.length} vi phạm · ${dd(-3)} – ${dd(-1)}\\n- \\*\\*GVCN:\\*\\* xử lý vi phạm với HV\\.\\n- \\*\\*TVV:\\*\\* trao đổi với PH\\.$`).test(mt)
      && !mt.includes('Nói chuyện riêng'), mt);
    const m = xu.xacNhanXuLy(P.coreTeacher, em.id, { violationIds: [a, b], performedOn: TODAY, performerName: null, note: 'Nhắc nhở HV sau giờ học' }); xoaNho();
    const bao = mot('SELECT id FROM viec_bao_ph WHERE measure_id = ?', m.id).id as number;
    const kb = gv.xemGiaoViec(P.coreTeacher, 'bao_ph', bao); xoaNho();
    /* PR-C (N293): Mô tả việc con một dòng; chữ GVCN ở Mô tả việc chính (chữ gốc, không dòng Bậc). */
    assert(/^(TVV|Head) trao đổi với PH về 2 vi phạm, xử lý RP \d\.\d\.$/.test(kb.moTaTuDong) && kb.moTa === null && kb.viecChinh.moTa === 'Nhắc nhở HV sau giờ học', `Trao đổi với PH: ${kb.moTaTuDong} | ${kb.viecChinh?.moTa}`);
    /* Tốc độ: khung lập trong bộ nhớ từ vi phạm đã đọc ("lần thứ" là câu con trong CÙNG câu vi phạm) — số câu mở panel ghi vào mô tả PR. */
    const { soCauSql, trongBoNho } = nc;
    const demCau = <T>(fn: () => T): number => { xoaNho(); const s0 = soCauSql(); trongBoNho(fn); return soCauSql() - s0; };
    const cXl = demCau(() => gv.xemGiaoViec(P.coreTeacher, 'xu_ly', em.id)), cBp = demCau(() => gv.xemGiaoViec(P.coreTeacher, 'bao_ph', bao)), cTvv = demCau(() => bp.xemViecBaoPh(P.admin, bao));
    console.log(`      (đo: khối Xử lý vi phạm ${cXl} câu · khối Trao đổi với PH ${cBp} · panel TVV ${cTvv})`);
  });

  check('N174-3 · N313 ①: xemXuLy — Mô tả là câu máy tự ghi → moTaMay một dòng (note giữ nguyên để sửa); chữ người gõ → null', () => {
    const em = moiEm(), a = viPham(em.id, -2);
    const m = xu.xacNhanXuLy(P.coreTeacher, em.id, { violationIds: [a], performedOn: TODAY, performerName: null, note: '' }); xoaNho();
    const v = xu.xemXuLy(P.coreTeacher, m.id); xoaNho();
    assert(v.note?.startsWith('**') && v.note.includes('Nói chuyện riêng') && new RegExp(`^\\*\\*.+\\*\\* · 1 vi phạm · ${dd(-2)}\\n- \\*\\*GVCN:\\*\\* xử lý vi phạm với HV\\.\\n- \\*\\*TVV:\\*\\* trao đổi với PH\\.$`).test(v.moTaMay ?? ''), `${v.note} | ${v.moTaMay}`);
    const em2 = moiEm(), b = viPham(em2.id, -1);
    const m2 = xu.xacNhanXuLy(P.coreTeacher, em2.id, { violationIds: [b], performedOn: TODAY, performerName: null, note: 'Gọi PH chiều nay' }); xoaNho();
    assert(xu.xemXuLy(P.coreTeacher, m2.id).moTaMay === null, 'chữ người gõ → null');
    xoaNho();
  });

  check('N174-4 · N313 ①: viPhamXuLy mang soTep cùng câu (0 / 1 tệp) — số câu mở khối Xử lý vi phạm không đổi khi có tệp', () => {
    const em = moiEm(), a = viPham(em.id, -2, 'Nói to');
    const { soCauSql, trongBoNho } = nc;
    const demCau = (): number => { xoaNho(); const s0 = soCauSql(); trongBoNho(() => gv.xemGiaoViec(P.coreTeacher, 'xu_ly', em.id)); return soCauSql() - s0; };
    assert(bp.viPhamXuLy(null, [a])[0].soTep === 0, '0 tệp');
    const c0 = demCau();
    conn.prepare("INSERT INTO attachments (owner_type, owner_id, kind, display_name, url, uploaded_by, created_at) VALUES ('violation', ?, 'link', 'anh', 'https://example.com/a', ?, '2026-01-01')").run(a, P.w1Teacher.userId);
    xoaNho();
    const k = gv.xemGiaoViec(P.coreTeacher, 'xu_ly', em.id);
    assert(bp.viPhamXuLy(null, [a])[0].soTep === 1 && k.viPham.find((x: any) => x.id === a)?.soTep === 1, '1 tệp');
    const c1 = demCau();
    assert(c1 === c0, `số câu ${c0} → ${c1}`);
    xoaNho();
  });

  check('N174-5 · N313 ③: xemXuLy.lopCu — lần ở lớp khác lớp đang học → mã lớp đó; cùng lớp / không lớp → null; không thêm câu', () => {
    const em = moiEm(), a = viPham(em.id, -2);
    const m = xu.xacNhanXuLy(P.coreTeacher, em.id, { violationIds: [a], performedOn: TODAY, performerName: null, note: 'Gọi PH chiều nay' }); xoaNho();
    const { soCauSql, trongBoNho } = nc;
    const xem = () => { xoaNho(); const s0 = soCauSql(); const v = trongBoNho(() => xu.xemXuLy(P.coreTeacher, m.id)); return { v, n: soCauSql() - s0 }; };
    const r0 = xem();
    assert(r0.v.lopCu === null, `cùng lớp: ${r0.v.lopCu}`);
    const khac = conn.prepare(`SELECT id, code FROM classes WHERE id != COALESCE((SELECT class_id FROM discipline_measures WHERE id = ?), -1) ORDER BY id LIMIT 1`).get(m.id) as any;
    const cu = (conn.prepare('SELECT class_id FROM discipline_measures WHERE id = ?').get(m.id) as any).class_id;
    try {
      conn.prepare('UPDATE discipline_measures SET class_id = ? WHERE id = ?').run(khac.id, m.id);
      const r1 = xem();
      assert(r1.v.lopCu === khac.code && r1.n === r0.n, `lớp cũ: ${r1.v.lopCu} · câu ${r0.n} → ${r1.n}`);
      conn.prepare('UPDATE discipline_measures SET class_id = NULL WHERE id = ?').run(m.id);
      assert(xem().v.lopCu === null, 'không lớp → null');
    } finally { conn.prepare('UPDATE discipline_measures SET class_id = ? WHERE id = ?').run(cu, m.id); xoaNho(); }
  });

  check('N174-6 · N313 ①: câu máy tự ghi có tên vi phạm chứa ", " vẫn nhận ra (không hiện câu dài cũ); chữ người gõ giữ nguyên', () => {
    const ten = ['Không nộp BTVN', 'Homework not submitted', 'Homework not submitted', 'Thiếu bài W1, W2 NOV; Không chịu viết'];
    const r = (note: string) => bp.ghiChuNguoiGo({ kind: 'report_5', note }, ten);
    assert(r('**RP 2.2** · Không nộp BTVN, Homework not submitted, Thiếu bài W1, W2 NOV; Không chịu viết') === '', 'tên có dấu phẩy');
    assert(r('**RP 2.2** · Homework not submitted') === '', 'một tên');
    assert(r('**RP 2.2** · Không nộp BTVN, đã gọi PH') === '**RP 2.2** · Không nộp BTVN, đã gọi PH', 'có chữ người gõ');
    assert(r('Gọi PH chiều nay') === 'Gọi PH chiều nay', 'chữ người gõ');
  });
}

