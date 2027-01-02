/**
 * PHÉP KIỂM ĐỢT 78b (N589, N590, `docs/superpowers/specs/2026-12-31-dot-78-quy-uoc/ke-hoach.md`): số, thời gian và màu điểm lớp thường ở chỗ gọi. Cách viết
 * chữ của từng tệp do lệnh `kiem-quy-uoc` lo; ở đây giữ phần dễ hỏng ngầm: chữ đã lưu từ trước vẫn đọc được, mốc màu đúng lớp, nhãn mức của việc giao tay.
 */
import { moDomGia } from './domGia.ts';

export async function runPrDot78bTests(t: any) {
  const { check, checkAsync, assert, conn, P, TODAY } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const bang = (a: unknown, b: unknown, chu: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${chu}: ${JSON.stringify(a)}, cần ${JSON.stringify(b)}`);
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho, chayTrongRequest } = await import('../platform/nguCanhRequest.ts') as any;
  const tk: any = await import('../loTrinh/tongKet.ts'), gv: any = await import('../worklist/giaoViec.ts'), sc: any = await import('../yThuc/sosCha.ts');
  const doc = <T = any>(fn: () => T): T => { xoaNho(); try { return chayTrongRequest('GET', fn); } finally { xoaNho(); } };
  /** Sửa tạm rồi trả lại. */
  const thu = (fn: () => void) => { conn.exec('SAVEPOINT d78b'); try { fn(); } finally { conn.exec('ROLLBACK TO d78b'); conn.exec('RELEASE d78b'); xoaNho(); } };
  console.log('\nĐỢT 78b: số, thời gian, màu điểm lớp thường (N589, N590)');

  const { cauDong, dongTinChuong }: any = await import('../../../shared/domain/cauTin.ts');
  check('78b-1 · tin lưu trước N589 ("đủ 8 / 8 lớp") đọc ra cùng câu với tin mới ("đủ 8/8 lớp")', () => {
    const cau = (so: string) => cauDong(dongTinChuong([{ id: 1, kind: 'bc_ph_dot', title: `Báo cáo tháng 12: đủ ${so} lớp`, body: null, dedup_key: null, created_at: `${TODAY}T01:00:00.000Z`, read_at: null, danh_dau: 0, loai: 'bc_ph_dot' }])[0], TODAY, '10:00');
    const cu = cau('8 / 8');
    assert(cu.dau.map((y: any) => y.chu).join('').includes('8/8 lớp'), JSON.stringify(cu));
    bang(cu, cau('8/8'), 'tin cũ');
  });

  check('78b-2 · Tổng kết lớp và Tổng kết HV gửi "Đạt từ" của lớp kèm dải; lớp chỉ ghi điểm (0) không tô', () => {
    const r = conn.prepare(`SELECT l.class_id AS lop, b.cycle_id AS cy, b.student_id AS hv FROM ban_chup_luot l JOIN ban_chup_lo_trinh b ON b.id = l.ban_chup_id JOIN classes c ON c.id = l.class_id
      WHERE l.kind = 'final' AND l.ty_le_tong IS NOT NULL AND l.trang_thai != 'cancelled' AND b.route IS NULL AND c.is_fast_track = 0
        AND b.lan = (SELECT MAX(x.lan) FROM ban_chup_lo_trinh x WHERE x.cycle_id = b.cycle_id) AND EXISTS (SELECT 1 FROM learning_cycles y WHERE y.id = b.cycle_id AND y.status != 'active') ORDER BY l.id LIMIT 1`).get() as any;
    assert(!!r, 'dữ liệu mẫu không có lộ trình lớp thường đã đóng có bài cuối khoá');
    for (const nguong of [0.8, 0]) thu(() => {
      conn.prepare(`UPDATE classes SET nguong_dat = ?, status = 'finished' WHERE id = ?`).run(nguong, r.lop);
      const hv = doc(() => tk.tongKetLoTrinh(P.admin, r.cy)), cuoi = hv.luot.find((x: any) => x.kind === 'final' && x.tyLe !== null);
      bang([hv.ketQua.nguong, cuoi.nguong], [nguong, nguong], 'Tổng kết HV');
      assert(!!cuoi.dai, 'bài cuối khoá có dải');
      const em = doc(() => tk.tongKetLop(P.admin, r.lop)).dong.find((x: any) => x.studentId === r.hv);
      if (em?.cuoiKhoa) bang(em.cuoiKhoa.nguong, nguong, 'Tổng kết lớp');
      if (nguong === 0) bang(d.mucTuDai(cuoi.dai, cuoi.nguong), null, 'ngưỡng 0');
    });
  });

  const { dichMau }: any = await import('../../../shared/i18n/index.ts');
  check('78b-4 · bản tiếng Anh đọc được cả tin đã lưu ("55%") lẫn tin mới ("55 %")', () => {
    for (const pt of ['55%', '55\u00a0%']) for (const [cau, can] of [
      [`Final Test ${pt} — Mini Test hạn 05/01/27.`, `Final Test ${pt} — Mini Test due 05/01/27.`],
      [`Final Test BE ${pt} — bổ trợ miễn phí`, `Final Test BE ${pt} — free extra class`],
      [`Mini Test ${pt} ngày 05/01/27 (cần từ ${pt}) — Case để mở, Head xử lý từng trường hợp.`, `Mini Test ${pt} on 05/01/27 (${pt} needed) — the case stays open; a Head handles each one.`],
    ]) bang(dichMau('en', cau), can, cau);
  });

  check('78b-3 · việc Trao đổi với PH sau Meeting CX / GĐCN đã giao tay mang mức SOS; kết quả Test thì không', () => {
    const v = conn.prepare(`SELECT v.id, ph.id AS ph, ${sc.sosLuotSql('a')} AS muc FROM viec_bao_ph v JOIN sos_coordination_actions ph ON ph.id = v.phoi_hop_id JOIN assessment_attempts a ON a.id = ph.attempt_id
      WHERE v.trang_thai = 'mo' AND ph.kind = 'talk_family' AND ${sc.sosLuotSql('a')} > 0 ORDER BY v.id LIMIT 1`).get() as any;
    assert(!!v, 'không có việc mẫu');
    const u = P.normalCoreTeacher.userId;
    for (const [kind, can] of [['cx_meeting_student', v.muc], ['talk_family', v.muc], ['bao_ph_tvv', undefined]] as const) thu(() => {
      conn.prepare('UPDATE sos_coordination_actions SET kind = ? WHERE id = ?').run(kind, v.ph);
      conn.prepare('UPDATE viec_bao_ph SET phu_trach_id = ? WHERE id = ?').run(u, v.id);
      const it = doc(() => gv.viecGiaoChoToi(loadPrincipal(u), { today: TODAY })).find((x: any) => x.key === `bao-ph:${v.id}`);
      assert(!!it, `${kind}: không thấy việc`);
      bang(it.sos, can, kind);
    });
  });

  await checkAsync('78b-4 · màu: ô điểm một môn, Đường tới mức đạt theo ngưỡng của chính lớp; thiếu môn, ngưỡng 0, Fast Track không tô', async () => {
    const g = await moDomGia(`
      import { mucCua, oThuong } from './modules/cham/LuoiThuong.tsx';
      import { mocDuong } from './modules/students/hoSo/DuongToiTarget.tsx';
      import { lopMuc } from './ui/TyLe.tsx';
      import { mauThuong } from './modules/classes/PhanTichLopTab.tsx';
      const dong = (ratio, passThreshold) => ({ status: 'done', skillSchedule: [], result: { skills: [{ skill: 'reading', score: ratio * 20, total: 20, ratio, outcome: 'pass' }], passThreshold, mocNguong: null } });
      const o = (r, n) => oThuong(dong(r, n), 'reading', '2026-12-31').cell.muc;
      const luot = (con) => ({ id: 1, attemptNo: 1, kind: 'progress', status: 'done', weekStart: '2026-12-07', overall: null, expectation: null, scored: 4, required: 4, tyLeTong: 0.65, ...con });
      const duong = (ratio, con) => mocDuong({ ratio, target: null, targetRevisions: [], monDangKy: null }, [luot(con)], '2026-12-31').find((m) => m.id === 1)?.muc ?? null;
      const ra = { o: [o(0.65, 0.65), o(0.65, 0.7), o(0.45, 0.7), o(0.45, 0)], ca: [mucCua(dong(0.65, 0.6), 0.65), mucCua(dong(0.65, 0.6), null)],
        duong: [duong(true, { nguongDat: 0.6 }), duong(true, { nguongDat: 0.7 }), duong(true, { nguongDat: 0 }), duong(true, { nguongDat: 0.6, scored: 3 }), duong(false, { overall: 6.5 })], lop: [lopMuc('soon'), lopMuc(null)],
        phanTich: [[65, 65, true], [69.6, 70, false], [45, 70, false], [45, 0, true]].map(([v, kv, dat]) => mauThuong({ v, kv, dat, mocNguong: null })) };
      export const Trang = () => <p id="ra">{JSON.stringify(ra)}</p>;`, { api: async () => ({}) });
    await g.ve('Trang');
    bang(JSON.parse(g.go1('[id="ra"]')!.textContent!), { o: ['ok', 'soon', 'late', null], ca: ['ok', null], duong: ['ok', 'soon', null, null, null], lop: ['text-slate-100', ''], phanTich: ['text-ok', 'text-slate-100', 'text-late', ''] }, 'mức');
  });
}
