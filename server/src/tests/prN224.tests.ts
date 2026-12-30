/**
 * N224 (chủ SP 15/12, plan.md N224 · `docs/superpowers/specs/2026-12-15-n224-luu-tru/01-ra-soat.md`): Lưu trữ — NHÓM XỬ LÝ (QT · Head · GĐCN · Admin ·
 * Lead TVV · TVV · CX) làm đủ và như nhau với em Tạm dừng lẫn Kết thúc học; GV giữ quyền cũ; Bước tiếp không ngõ cụt; web = máy chủ (cờ = hàm ghi).
 * Bảng vai × thao tác × (TD, KT): cờ web (Lưu trữ, ⋮ hồ sơ, GET quay-lai, xem trước hàng loạt) so với hàm ghi một em; lệch 1 · 2 · 3 · 4 · 10 · 12 · 13.
 * Mỗi ca ghi trong giao dịch rồi cuộn lại; mỗi lần thử hàm ghi chạy trong savepoint riêng (`cuon`).
 */
export async function runPrN224Tests(t: { check: any; assert: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string }) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  const students: any = await import('../students/students.ts');
  const thv: any = await import('../students/trangThaiHv.ts');
  const profileMod: any = await import('../students/profile.ts');
  const hl: any = await import('../students/hangLoat.ts');
  const bt: any = await import('../loTrinh/buocTiep.ts');
  const thiThat: any = await import('../loTrinh/thiThat.ts');
  const { lopHocCua } = await import('../classes/loTrinhTiep.ts');
  const { danhSachLuuTru } = await import('../classes/luuTru.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { tx } = await import('../db.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nN224 · Lưu trữ: nhóm xử lý làm đủ, như nhau với em TD / KT · GV giữ quyền cũ · Bước tiếp không ngõ cụt · cờ web = hàm ghi');

  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const hs = (sid: number) => get('SELECT status, archived_at FROM students WHERE id = ?', sid);
  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  /** Chạy hàm ghi trong savepoint rồi cuộn lại — trả lỗi (null = chạy được). */
  const CUON = new Error('cuộn lại');
  const cuon = (fn: () => unknown): any => { xoaNho(); try { tx(() => { fn(); throw CUON; }); } catch (e: any) { xoaNho(); return e === CUON ? null : e; } xoaNho(); return null; };
  const duoc = (fn: () => unknown) => { const e = cuon(fn); if (e && e.status !== 403) throw e; return !e; };

  let seq = 0;
  const nguoi = (role: string) => {
    seq += 1;
    return loadPrincipal(accounts.createAccount(P.admin, { email: `n224.${seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-n224', fullName: `Thử N224 ${seq}`, roles: [{ role, branches: ['MB'] }] }).userId);
  };
  /** Em đang học MB FT 101 (GVCN = `P.coreTeacher`), lộ trình đang chạy. */
  const emFt = (n = 1): { sid: number; cy: number }[] => (conn.prepare(`SELECT s.id AS sid, cy.id AS cy FROM students s
      JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' JOIN classes c ON c.id = e.class_id AND c.code = 'MB FT 101'
      JOIN learning_cycles cy ON cy.student_id = s.id AND cy.status = 'active'
     WHERE s.status = 'active' AND s.archived_at IS NULL ORDER BY s.id LIMIT ?`).all(n) as any[]);
  const coKq = (cy: number) => conn.prepare(`UPDATE learning_cycles SET thi_that_l = 7, thi_that_r = 7, thi_that_w = 6.5, thi_that_s = 6.5, thi_that_ngay = ? WHERE id = ?`).run(addDays(TODAY, -3), cy);

  /* Vai: nhóm xử lý (7) + GVCN. Tạo trong giao dịch của từng ca (cuộn lại cùng em). */
  const vaiCua = () => ({
    QT: P.admin, Head: P.mbManager, 'GĐCN': nguoi('branch_director'), Admin: nguoi('office_admin'),
    'Lead TVV': nguoi('lead_consultant'), TVV: nguoi('consultant'), CX: nguoi('cx'), GVCN: P.coreTeacher,
  }) as Record<string, any>;
  const NHOM = ['QT', 'Head', 'GĐCN', 'Admin', 'Lead TVV', 'TVV', 'CX'];

  check('N224-1 · bảng vai × thao tác × (TD, KT): cờ Lưu trữ / ⋮ hồ sơ / GET quay-lai / xem trước hàng loạt = hàm ghi; nhóm xử lý làm đủ + Hoàn tác; GVCN giữ quyền cũ (lệch 10, 12)', () => thu(() => {
    const vai = vaiCua();
    const [a] = emFt(1);
    const lech: string[] = [];
    for (const loai of ['TD', 'KT'] as const) {
      for (const [ten, p] of Object.entries(vai)) {
        const ca = (fn: () => void) => { const e = cuon(() => { students.setStudentStatus(P.admin, a.sid, loai === 'TD' ? 'inactive' : 'finished', TODAY, 'N224 tiền đề'); xoaNho(); fn(); }); if (e) throw e; };
        ca(() => {
          const dong = danhSachLuuTru(p).hocVien.find((s: any) => s.id === a.sid);
          xoaNho();
          const q = lopHocCua(p, a.sid, null).quyen as any;
          const tt = thv.thongTinQuayLai(p, a.sid);
          const xt = (viec: string) => { try { return !hl.xemTruoc(p, { viec, studentIds: [a.sid] }).rows[0].lyDoBo; } catch (e: any) { if (e.status !== 403) throw e; return false; } };
          /* Hàm ghi một em — N224 ⑥: Quay lại học hai cách, như nhau với em TD / KT. */
          const quayLai = duoc(() => thv.quayLaiHoc(p, a.sid, { cach: 'hoc_tiep' }));
          const ltm = duoc(() => thv.quayLaiHoc(p, a.sid, { cach: 'lo_trinh_moi' }));
          const doiTt = duoc(() => students.setStudentStatus(p, a.sid, loai === 'TD' ? 'finished' : 'inactive', TODAY, 'N224'));
          const sua = duoc(() => students.updateStudent(p, a.sid, { fullName: `Thử N224 ${ten}` }));
          const cap: [string, boolean | undefined, boolean][] = [
            ['Lưu trữ › Quay lại học', dong?.coTheQuayLai, quayLai || ltm], ['GET quay-lai duoc', tt.duoc, quayLai || ltm],
            ['GET quay-lai Học tiếp', tt.hocTiep.duoc, quayLai], ['GET quay-lai Lộ trình mới', tt.loTrinhMoi.duoc, ltm],
            ['⋮ hồ sơ Quay lại học', q.quayLai, quayLai || ltm],
            ['Lưu trữ › TD ↔ KT', dong?.coTheDoiTrangThai, doiTt], ['⋮ hồ sơ TD ↔ KT', loai === 'TD' ? q.ketThuc : q.tamDung, doiTt],
            ['Lưu trữ › Sửa thông tin', dong?.coTheSuaThongTin, sua],
            /* Hàng loạt 'hoc-lai' (API cũ, web không bày) = Lộ trình mới của nhóm xử lý; Lưu trữ làm loạt = POST một em (`quayLaiLo`). */
            ['hàng loạt', xt(loai === 'TD' ? 'ket-thuc' : 'hoc-lai'), loai === 'TD' ? doiTt : ltm],
          ];
          for (const [co, flag, ham] of cap) if (flag !== undefined && flag !== ham) lech.push(`${ten}/${loai}/${co}: cờ ${flag} · hàm ${ham}`);
          if (NHOM.includes(ten)) {
            if (!dong) lech.push(`${ten}/${loai}: không thấy em ở Lưu trữ`);
            if (!quayLai || !ltm || !doiTt || !sua) lech.push(`${ten}/${loai}: nhóm xử lý thiếu quyền (học tiếp ${quayLai} · lộ trình mới ${ltm} · đổi ${doiTt} · sửa ${sua})`);
            /* Hoàn tác — về đúng trạng thái trước. */
            const e1 = cuon(() => {
              thv.quayLaiHoc(p, a.sid, { cach: 'hoc_tiep' }); students.hoanTacQuayLai(p, a.sid);
              assert(hs(a.sid).status === (loai === 'TD' ? 'inactive' : 'finished') && !!hs(a.sid).archived_at, `${ten}/${loai}: Hoàn tác Quay lại học`);
              students.setStudentStatus(p, a.sid, loai === 'TD' ? 'finished' : 'inactive', TODAY, 'N224');
              if (loai === 'TD') students.hoanTacKetThuc(p, a.sid); else students.hoanTacTamDung(p, a.sid);
              assert(hs(a.sid).status === (loai === 'TD' ? 'inactive' : 'finished') && !!hs(a.sid).archived_at, `${ten}/${loai}: Hoàn tác TD ↔ KT`);
            });
            if (e1) lech.push(`${ten}/${loai} Hoàn tác: ${e1.message}`);
          } else if (loai === 'TD') {
            /* GVCN (`student.edit` lớp em — em TD còn ghi danh tạm dừng ở lớp): Học tiếp về lớp cũ + Kết thúc được; Lộ trình mới chỉ nhóm xử lý.
               Lệch 10: Hoàn tác của chính lần đó được. */
            if (!quayLai || !doiTt) lech.push(`GVCN/TD: mất quyền (học tiếp ${quayLai} · kết thúc ${doiTt})`);
            if (ltm) lech.push('GVCN/TD: Lộ trình mới được (phải chỉ nhóm xử lý)');
            const e2 = cuon(() => { thv.quayLaiHoc(p, a.sid, { cach: 'hoc_tiep' }); students.hoanTacQuayLai(p, a.sid); assert(hs(a.sid).status === 'inactive' && !!hs(a.sid).archived_at, 'GVCN hoàn tác Học tiếp'); });
            if (e2) lech.push(`GVCN/TD Hoàn tác Học tiếp: ${e2.message}`);
            const e3 = cuon(() => { students.setStudentStatus(p, a.sid, 'finished', TODAY, 'N224'); students.hoanTacKetThuc(p, a.sid); assert(hs(a.sid).status === 'inactive', 'GVCN hoàn tác KT'); });
            if (e3) lech.push(`GVCN/TD Hoàn tác Kết thúc: ${e3.message}`);
          } else if (quayLai || ltm || doiTt) lech.push('GVCN/KT: em đã rời lớp (ghi danh xong) — ngoài phạm vi GV, chỉ nhóm xử lý'); /* [XM] N224 ⑥: phạm vi GV theo lớp, không đổi */
        });
      }
    }
    assert(lech.length === 0, lech.join(' · '));
  }));

  check('N224-2 · lệch 1, 2: chưa có KQ — cờ chọn Bước tiếp (`coTheChonBuocTiep`) = POST / DELETE (N499 ②: GVCN của lớp chọn được; Hoàn tác lựa chọn của người khác chỉ khi HV còn ở lớp)', () => thu(() => {
    const vai = vaiCua();
    const [a] = emFt(1);
    /* Cờ đọc lúc CHƯA có KQ (panel Thi thật mở bước 2 theo cờ này) — POST thử sau khi có KQ (chưa có KQ máy chủ trả 400 trước). */
    const co = Object.fromEntries(['GVCN', 'TVV', 'Head'].map((ten) => [ten, bt.coTheChonBuocTiep(vai[ten], a.cy)]));
    coKq(a.cy);
    for (const ten of ['GVCN', 'TVV', 'Head']) {
      const post = duoc(() => bt.chonBuocTiep(vai[ten], a.cy, { chon: 'tam_dung' }));
      assert(co[ten] === post && post, `${ten}: cờ ${co[ten]} · POST ${post}`);
    }
    bt.chonBuocTiep(P.mbManager, a.cy, { chon: 'tam_dung' });
    xoaNho();
    assert(cuon(() => bt.boChonBuocTiep(vai.GVCN, a.cy))?.status === 403 && bt.trangThaiBuocTiep(vai.GVCN, a.cy).coTheChon === false, 'GVCN Hoàn tác Bước tiếp 403 (lệch 2)');
    assert(cuon(() => bt.boChonBuocTiep(vai.TVV, a.cy)) === null, 'TVV Hoàn tác được');
  }));

  check('N224-3 · lệch 3: em đã vào Lưu trữ rồi mới chọn Kết thúc / Tạm dừng → vẫn Đổi / Hoàn tác; KT qua Bước tiếp → Học tiếp → Hoàn tác → chọn lại được', () => thu(() => {
    const [a, b] = emFt(2);
    coKq(a.cy); coKq(b.cy);
    /* Em Tạm dừng trước (Lưu trữ), sau đó chọn Tạm dừng ở Bước tiếp. */
    students.setStudentStatus(P.mbManager, a.sid, 'inactive', TODAY, 'trước thi');
    bt.chonBuocTiep(P.mbManager, a.cy, { chon: 'tam_dung' });
    xoaNho();
    const ta = bt.trangThaiBuocTiep(P.mbManager, a.cy);
    assert(ta.chon === 'tam_dung' && ta.coTheChon && ta.hoanTacDuoc, `TD trước rồi chọn Tạm dừng: ${JSON.stringify(ta).slice(0, 200)}`);
    /* KT qua Bước tiếp → Đổi Học tiếp (= Quay lại học) → Hoàn tác → về Kết thúc, chọn lại được. */
    bt.chonBuocTiep(P.mbManager, b.cy, { chon: 'ket_thuc' });
    assert(hs(b.sid).status === 'finished' && !!hs(b.sid).archived_at, 'Kết thúc qua Bước tiếp → Lưu trữ');
    xoaNho();
    assert(bt.trangThaiBuocTiep(P.mbManager, b.cy).coTheChon, 'em KT qua Bước tiếp: còn Đổi');
    bt.chonBuocTiep(P.mbManager, b.cy, { chon: 'hoc_tiep' });
    assert(hs(b.sid).status === 'active' && !hs(b.sid).archived_at, `Đổi sang Học tiếp: ${JSON.stringify(hs(b.sid))}`);
    xoaNho();
    bt.boChonBuocTiep(P.mbManager, b.cy);
    xoaNho();
    const tb = bt.trangThaiBuocTiep(P.mbManager, b.cy);
    assert(tb.chon === 'ket_thuc' && tb.coTheChon && hs(b.sid).status === 'finished', `Hoàn tác về Kết thúc: ${JSON.stringify([tb.chon, tb.coTheChon, hs(b.sid)])}`);
    bt.chonBuocTiep(P.mbManager, b.cy, { chon: 'tam_dung' });
    assert(hs(b.sid).status === 'inactive', 'chọn lại (Tạm dừng) được');
  }));

  check('N224-4 · em KT trực tiếp (không qua Bước tiếp): bước hiện tại = Kết thúc, Đổi được (nhóm xử lý, cả Admin); Đổi Tạm dừng → Hoàn tác về KT; GVCN không chọn', () => thu(() => {
    const vai = vaiCua();
    const [a] = emFt(1);
    coKq(a.cy);
    students.setStudentStatus(P.mbManager, a.sid, 'finished', TODAY, 'Thôi');
    xoaNho();
    for (const ten of [...NHOM, 'GVCN']) {
      const p = vai[ten];
      const s = bt.trangThaiBuocTiep(p, a.cy);
      const post = duoc(() => bt.chonBuocTiep(p, a.cy, { chon: 'tam_dung' }));
      assert(s.chon === 'ket_thuc' && !s.hoanTacDuoc && s.coTheChon === post && post === (ten !== 'GVCN'), `${ten}: ${JSON.stringify([s.chon, s.coTheChon, post])}`);
    }
    bt.chonBuocTiep(vai.Admin, a.cy, { chon: 'tam_dung' });
    assert(hs(a.sid).status === 'inactive' && !!hs(a.sid).archived_at, 'Admin đổi KT → Tạm dừng');
    xoaNho();
    bt.boChonBuocTiep(vai.Admin, a.cy);
    assert(hs(a.sid).status === 'finished', 'Hoàn tác về Kết thúc học');
  }));

  check('N224-5 · lệch 4: em KT có KQ → hướng Lộ trình mới — GET quay-lai `duoc` = POST Bước tiếp (TVV / CX / Admin được, GVCN không)', () => thu(() => {
    const vai = vaiCua();
    const [a] = emFt(1);
    coKq(a.cy);
    bt.chonBuocTiep(P.mbManager, a.cy, { chon: 'ket_thuc' });
    xoaNho();
    for (const ten of ['TVV', 'CX', 'Admin', 'GVCN']) {
      const tt = thv.thongTinQuayLai(vai[ten], a.sid);
      const post = duoc(() => bt.chonBuocTiep(vai[ten], a.cy, { chon: 'lo_trinh_moi', batDau: 'ngay' }));
      assert(tt.cycleId === a.cy && tt.duoc === post && tt.loTrinhMoi.duoc === post && post === (ten !== 'GVCN'), `${ten}: ${JSON.stringify([tt.cycleId, tt.duoc, post])}`);
      assert(cuon(() => thv.quayLaiHoc(vai[ten], a.sid, { cach: 'lo_trinh_moi' }))?.status === 400, `${ten}: POST quay-lai khi có Bước tiếp phải 400 (chỉ đường panel)`);
      if (!tt.duoc) assert(!!tt.lyDo, `${ten}: thiếu lý do`);
    }
  }));

  check('N224-6 · lệch 13: Gia hạn Bước tiếp — cờ `sauThiCuaEm.coTheGiaHan` = `datHanSauThi`; em TD ở Lưu trữ: Admin được; em KT chưa chọn (bước = Kết thúc): không ai', () => thu(() => {
    const vai = vaiCua();
    const [a, b] = emFt(2);
    coKq(a.cy); coKq(b.cy);
    students.setStudentStatus(P.mbManager, a.sid, 'inactive', TODAY, 'Tạm dừng');
    students.setStudentStatus(P.mbManager, b.sid, 'finished', TODAY, 'Thôi');
    xoaNho();
    const han = addDays(TODAY, 30);
    for (const ten of ['Admin', 'TVV', 'GVCN', 'Head']) {
      const p = vai[ten];
      for (const [loai, em] of [['TD', a], ['KT', b]] as const) {
        const co = !!thiThat.sauThiCuaEm(p, em.sid)?.coTheGiaHan;
        const e = cuon(() => thiThat.datHanSauThi(p, em.cy, { han, lyDo: 'N224' }));
        assert(co === !e, `${ten}/${loai}: cờ ${co} · ghi ${e ? e.status : 'được'}`);
        if (loai === 'KT') assert(!co, `${ten}/KT: em đã Kết thúc vẫn gia hạn`);
        if (loai === 'TD') assert(co === (ten !== 'GVCN'), `${ten}/TD: ${co}`);
      }
    }
  }));

  check('N224-7 · ⑥ Quay lại học hai cách × (TD, KT): Học tiếp mở lại lộ trình dở, MT chưa thi dời theo tuần nghỉ, giữ bậc; Lộ trình mới reset bậc; Hoàn tác về đúng trạng thái trước', () => thu(() => {
    /* Em FT có ô MT chưa thi sắp tới (như N198 ⑧) — đủ để thấy MT xếp tiếp từ tuần quay lại. */
    const k = get(`SELECT k.id, p.week_start, a.student_id sid, cy.id cy FROM attempt_skills k JOIN assessment_attempts a ON a.id = k.attempt_id JOIN report_periods p ON p.id = k.planned_period_id
      JOIN learning_cycles cy ON cy.id = a.cycle_id AND cy.route IS NOT NULL AND cy.status = 'active' JOIN students s ON s.id = a.student_id AND s.status = 'active' AND s.archived_at IS NULL
      WHERE a.kind = 'mock' AND a.status = 'planned' AND k.required = 1 AND k.sit_status = 'scheduled' AND p.week_start > ?
        AND NOT EXISTS (SELECT 1 FROM assessment_scores x WHERE x.attempt_id = a.id AND x.skill = k.skill) ORDER BY k.id LIMIT 1`, TODAY);
    assert(k, 'seed thiếu em có ô MT sắp tới');
    const tuan = () => get('SELECT p.week_start w FROM attempt_skills k JOIN report_periods p ON p.id = k.planned_period_id WHERE k.id = ?', k.id).w;
    const dangChay = () => get(`SELECT id, reset_bac_y_thuc r FROM learning_cycles WHERE student_id = ? AND status = 'active' ORDER BY id DESC LIMIT 1`, k.sid);
    const soLoTrinh = () => get('SELECT COUNT(*) n FROM learning_cycles WHERE student_id = ?', k.sid).n;
    const dung = addDays(TODAY, -14);
    const loi: string[] = [];
    for (const loai of ['TD', 'KT'] as const) {
      for (const cach of ['hoc_tiep', 'lo_trinh_moi'] as const) {
        const e = cuon(() => {
          students.setStudentStatus(P.admin, k.sid, loai === 'TD' ? 'inactive' : 'finished', dung, 'N224 ⑥');
          const truoc = { st: hs(k.sid).status, n: soLoTrinh(), w: tuan() };
          xoaNho();
          const tt = thv.thongTinQuayLai(P.admin, k.sid);
          assert(tt.hocTiep.duoc && tt.loTrinhMoi.duoc && !tt.cycleId && tt.tamDung === (loai === 'TD'), `${loai}: hai cách phải mở ${JSON.stringify([tt.hocTiep, tt.loTrinhMoi, tt.cycleId, tt.tamDung])}`);
          thv.quayLaiHoc(P.admin, k.sid, { cach, date: TODAY });
          const cy = dangChay();
          assert(hs(k.sid).status === 'active' && !hs(k.sid).archived_at, `${loai}/${cach}: phải đang học`);
          if (cach === 'hoc_tiep') {
            assert(cy?.id === k.cy && !cy.r && soLoTrinh() === truoc.n, `${loai}/Học tiếp: lộ trình dở mở lại, giữ bậc ${JSON.stringify(cy)}`);
            assert(tuan() === addDays(k.week_start, 14), `${loai}/Học tiếp: ô MT ${k.week_start} → ${tuan()} (phải dời 2 tuần)`);
          } else assert(cy && cy.id !== k.cy && cy.r === 1 && soLoTrinh() === truoc.n + 1, `${loai}/Lộ trình mới: lộ trình mới reset bậc ${JSON.stringify(cy)}`);
          xoaNho();
          students.hoanTacQuayLai(P.admin, k.sid);
          assert(hs(k.sid).status === truoc.st && !!hs(k.sid).archived_at && soLoTrinh() === truoc.n && tuan() === truoc.w, `${loai}/${cach} Hoàn tác: ${JSON.stringify([hs(k.sid), soLoTrinh(), tuan(), truoc])}`);
        });
        if (e) loi.push(`${loai}/${cach}: ${e.message}`);
      }
    }
    assert(loi.length === 0, loi.join(' · '));
  }));

  check('N224-8 · ⑥ em Tạm dừng ở lớp ĐÃ kết thúc: Lộ trình mới (chọn lớp) rồi Hoàn tác — lớp cũ vẫn kết thúc, em về Tạm dừng; Học tiếp (chọn lớp) không có Hoàn tác (tamDung + chonLop)', () => thu(() => {
    /* Em đang học, một ghi danh, lớp còn lớp khác cùng chi nhánh đang chạy để chọn. */
    const e = get(`SELECT s.id sid, e.class_id lop, c.branch_id br FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' JOIN classes c ON c.id = e.class_id AND c.status = 'active'
      WHERE s.status = 'active' AND s.archived_at IS NULL AND (SELECT COUNT(*) FROM enrollments x WHERE x.student_id = s.id) = 1
        AND EXISTS (SELECT 1 FROM classes d WHERE d.branch_id = c.branch_id AND d.status = 'active' AND d.id <> c.id) ORDER BY s.id LIMIT 1`);
    assert(e, 'seed thiếu em phù hợp');
    students.setStudentStatus(P.admin, e.sid, 'inactive', addDays(TODAY, -14), 'N224-8');
    conn.prepare(`UPDATE classes SET status = 'finished', finished_at = ? WHERE id = ?`).run(addDays(TODAY, -7), e.lop);
    xoaNho();
    const tt = thv.thongTinQuayLai(P.admin, e.sid);
    assert(tt.tamDung === true && tt.chonLop === true && tt.lop.length > 0, `GET: ${JSON.stringify([tt.tamDung, tt.chonLop, tt.lop.length])}`);
    const lopMoiId = tt.goiYId ?? tt.lop[0].id;
    thv.quayLaiHoc(P.admin, e.sid, { cach: 'lo_trinh_moi', lopMoiId, date: TODAY });
    assert(hs(e.sid).status === 'active', 'Lộ trình mới: phải đang học');
    xoaNho();
    students.hoanTacQuayLai(P.admin, e.sid);
    const lop = get('SELECT status FROM classes WHERE id = ?', e.lop).status;
    assert(lop === 'finished' && hs(e.sid).status === 'inactive', `Hoàn tác: lớp cũ ${lop} (phải finished), em ${hs(e.sid).status}`);
    xoaNho();
    assert(thv.thongTinQuayLai(P.admin, e.sid).chonLop === true, 'sau Hoàn tác vẫn phải chọn lớp');
  }));

  check('N224-9 · ④ em Tạm dừng ở lớp ĐÃ kết thúc: nút Quay lại học (Lưu trữ · ⋮ hồ sơ) = GET quay-lai `duoc` cho mọi vai — GVCN không thấy nút (phải chọn lớp), nhóm xử lý thấy', () => thu(() => {
    const { studentProfile } = profileMod;
    const [a] = emFt(1);
    const lop = get(`SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'active'`, a.sid).class_id;
    students.setStudentStatus(P.admin, a.sid, 'inactive', TODAY, 'N224-9');
    conn.prepare(`UPDATE classes SET status = 'finished', finished_at = ? WHERE id = ?`).run(TODAY, lop);
    const lech: string[] = [];
    for (const [ten, p] of Object.entries(vaiCua())) {
      xoaNho();
      const tt = thv.thongTinQuayLai(p, a.sid);
      const dong = danhSachLuuTru(p).hocVien.find((s: any) => s.id === a.sid);
      xoaNho();
      const q = studentProfile(p, a.sid).lopHoc.quyen;
      if (dong && dong.coTheQuayLai !== tt.duoc) lech.push(`${ten} Lưu trữ ${dong.coTheQuayLai} ≠ GET ${tt.duoc}`);
      if (q.quayLai !== tt.duoc) lech.push(`${ten} ⋮ hồ sơ ${q.quayLai} ≠ GET ${tt.duoc}`);
      if (NHOM.includes(ten) !== tt.duoc) lech.push(`${ten} GET duoc ${tt.duoc}`);
    }
    assert(!lech.length, lech.join(' · '));
  }));

  /* ---- Rà PTA #2939 (lỗi chặn ① – ⑤) ---- */
  const moc = (sid: number) => JSON.stringify(conn.prepare('SELECT id, event_type, title FROM journey_events WHERE student_id = ? ORDER BY id').all(sid));
  const lopFtKhac = () => get(`SELECT id FROM classes WHERE branch_id = (SELECT branch_id FROM classes WHERE code = 'MB FT 101') AND is_fast_track = 1 AND status = 'active'
      AND code <> 'MB FT 101' ORDER BY id LIMIT 1`)?.id as number;
  const dongLop = (sid: number) => { const l = get(`SELECT class_id FROM enrollments WHERE student_id = ? ORDER BY id DESC LIMIT 1`, sid).class_id; conn.prepare(`UPDATE classes SET status = 'finished', finished_at = ? WHERE id = ?`).run(addDays(TODAY, -7), l); return l as number; };
  const lopDangHoc = (sid: number) => get(`SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'active' ORDER BY id DESC LIMIT 1`, sid)?.class_id;

  check('N224-10 · rà #2939 ①: Hoàn tác Quay lại học chỉ gỡ Học lại do CHÍNH Quay lại học tạo — Học lại của Bước tiếp / hàng loạt → 409 (cả GVCN lẫn nhóm xử lý), hoàn tác ở đường của nó', () => thu(() => {
    const [a, b] = emFt(2);
    coKq(a.cy);
    bt.chonBuocTiep(P.mbManager, a.cy, { chon: 'ket_thuc' });
    xoaNho();
    bt.chonBuocTiep(P.mbManager, a.cy, { chon: 'hoc_tiep' });   // em KT ở Lưu trữ → Học lại (quayLaiTu) trước
    assert(hs(a.sid).status === 'active', 'Bước tiếp › Học tiếp: em phải đang học');
    xoaNho();
    /* ⑦: GVCN không phải người làm → 403 trước (quyền theo người làm); nhóm xử lý → 409. */
    for (const [p, ma] of [[P.coreTeacher, 403], [P.admin, 409]] as const) assert(cuon(() => students.hoanTacQuayLai(p, a.sid))?.status === ma, `Học lại của Bước tiếp: Hoàn tác Quay lại học phải ${ma}`);
    students.setStudentStatus(P.admin, b.sid, 'finished', TODAY, 'N224-10');
    xoaNho();
    const r = hl.chay(P.admin, { viec: 'hoc-lai', studentIds: [b.sid] });
    assert(r.ok.includes(b.sid), `hàng loạt Học lại: ${JSON.stringify(r.failed)}`);
    xoaNho();
    for (const [p, ma] of [[P.coreTeacher, 409], [P.admin, 409]] as const) assert(cuon(() => students.hoanTacQuayLai(p, b.sid))?.status === ma, `Học lại hàng loạt: Hoàn tác Quay lại học phải ${ma}`);
    assert(cuon(() => students.hoanTacHocLai(P.admin, b.sid)) === null, 'Học lại hàng loạt: Hoàn tác Học lại vẫn được');
  }));

  check('N224-11 · rà #2939 ②: em Tạm dừng › Lộ trình mới rồi Hoàn tác (Lưu trữ hoặc Hoàn tác Học lại) — Hành trình y như trước, không mốc thừa; em về Tạm dừng', () => thu(() => {
    const [a] = emFt(1);
    students.setStudentStatus(P.admin, a.sid, 'inactive', addDays(TODAY, -14), 'N224-11');
    const truoc = moc(a.sid);
    for (const hoan of [() => students.hoanTacQuayLai(P.admin, a.sid), () => students.hoanTacHocLai(P.admin, a.sid)]) {
      const e = cuon(() => {
        xoaNho();
        thv.quayLaiHoc(P.admin, a.sid, { cach: 'lo_trinh_moi', date: TODAY });
        xoaNho();
        hoan();
        assert(hs(a.sid).status === 'inactive' && !!hs(a.sid).archived_at, `về Tạm dừng: ${JSON.stringify(hs(a.sid))}`);
        assert(moc(a.sid) === truoc, `Hành trình: ${moc(a.sid)} ≠ ${truoc}`);
      });
      if (e) throw e;
    }
  }));

  check('N224-12 · rà #2939 ③: Bước tiếp › Học tiếp của em ở Lưu trữ, lớp cũ đã kết thúc — không lớp mới → 400 "chọn lớp" (em TD lẫn KT), lớp cũ KHÔNG mở lại', () => thu(() => {
    const [a, b] = emFt(2);
    coKq(a.cy); coKq(b.cy);
    students.setStudentStatus(P.admin, a.sid, 'inactive', TODAY, 'N224-12');
    students.setStudentStatus(P.admin, b.sid, 'finished', TODAY, 'N224-12');
    const lop = dongLop(a.sid);
    for (const em of [a, b]) {
      xoaNho();
      const e = cuon(() => bt.chonBuocTiep(P.mbManager, em.cy, { chon: 'hoc_tiep' }));
      assert(e?.status === 400 && /chọn lớp/.test(e.message), `${em.sid}: phải 400 chọn lớp — ${e?.status} ${e?.message}`);
      assert(get('SELECT status FROM classes WHERE id = ?', lop).status === 'finished', 'lớp cũ bị mở lại');
    }
  }));

  check('N224-13 · rà #2939 ④: Quay lại học › Học tiếp + chọn lớp (lớp cũ đã kết thúc) — em TD và em KT như nhau: CÙNG lộ trình dở chạy tiếp ở lớp mới, không mở lại lớp cũ', () => thu(() => {
    const [a, b] = emFt(2);
    const lop = dongLop(a.sid);
    const loi: string[] = [];
    for (const [loai, em] of [['TD', a], ['KT', b]] as const) {
      const e = cuon(() => {
        students.setStudentStatus(P.admin, em.sid, loai === 'TD' ? 'inactive' : 'finished', addDays(TODAY, -14), 'N224-13');
        xoaNho();
        const tt = thv.thongTinQuayLai(P.admin, em.sid);
        assert(tt.chonLop && tt.hocTiep.duoc, `${loai}: GET ${JSON.stringify([tt.chonLop, tt.hocTiep])}`);
        const lopMoiId = tt.goiYId ?? tt.lop[0].id;
        const n = get('SELECT COUNT(*) n FROM learning_cycles WHERE student_id = ?', em.sid).n;
        thv.quayLaiHoc(P.admin, em.sid, { cach: 'hoc_tiep', lopMoiId, date: TODAY });
        const cy = get(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active' ORDER BY id DESC LIMIT 1`, em.sid);
        assert(hs(em.sid).status === 'active' && lopDangHoc(em.sid) === lopMoiId, `${loai}: phải đang học ở lớp mới`);
        assert(cy?.id === em.cy && get('SELECT COUNT(*) n FROM learning_cycles WHERE student_id = ?', em.sid).n === n, `${loai}: phải chạy tiếp lộ trình dở ${em.cy}, thấy ${cy?.id}`);
        assert(get('SELECT status FROM classes WHERE id = ?', lop).status === 'finished', `${loai}: lớp cũ bị mở lại`);
      });
      if (e) loi.push(`${loai}: ${e.message}`);
    }
    assert(!loi.length, loi.join(' · '));
  }));

  check('N224-14 · rà #2939 ⑤: lựa chọn chọn từ Lưu trữ — Admin Hoàn tác được trong cửa sổ Hoàn tác; quá hạn (hoặc cờ cũ `true`) thì Admin hết quyền khi em đã ra học', () => thu(() => {
    const vai = vaiCua();
    const [a] = emFt(1);
    coKq(a.cy);
    students.setStudentStatus(P.admin, a.sid, 'inactive', TODAY, 'N224-14');
    xoaNho();
    bt.chonBuocTiep(vai.Admin, a.cy, { chon: 'hoc_tiep' });
    assert(hs(a.sid).status === 'active', 'Admin Học tiếp từ Lưu trữ: em phải đang học');
    xoaNho();
    assert(bt.trangThaiBuocTiep(vai.Admin, a.cy).coTheChon && cuon(() => bt.boChonBuocTiep(vai.Admin, a.cy)) === null, 'trong cửa sổ: Admin Hoàn tác được');
    for (const cu of ['"2020-01-01T00:00:00.000Z"', 'true']) {
      conn.prepare(`UPDATE learning_cycles SET buoc_tiep_json = json_set(buoc_tiep_json, '$.tuLuuTru', json(?)) WHERE id = ?`).run(cu, a.cy);
      xoaNho();
      assert(!bt.trangThaiBuocTiep(vai.Admin, a.cy).coTheChon && cuon(() => bt.boChonBuocTiep(vai.Admin, a.cy))?.status === 403, `tuLuuTru ${cu}: Admin phải hết quyền`);
      assert(cuon(() => bt.boChonBuocTiep(P.mbManager, a.cy)) === null, `tuLuuTru ${cu}: QL vẫn Hoàn tác được`);
    }
  }));

  /* ── N224 ⑦ (bấm nhầm, PTA giao thêm vào #2939) ── */
  const ghiDanh = (sid: number) => conn.prepare('SELECT id, class_id FROM enrollments WHERE student_id = ?').all(sid) as { id: number; class_id: number }[];
  const coHt = (p: any, sid: number) => (lopHocCua(p, sid, null, true, ghiDanh(sid)).quyen as any).hoanTac ?? null;
  const dongLt = (p: any, sid: number) => danhSachLuuTru(p).hocVien.find((r: any) => r.id === sid)?.hoanTac ?? null;
  const mt = (sid: number) => JSON.stringify(conn.prepare(`SELECT k.id, k.planned_period_id FROM attempt_skills k JOIN assessment_attempts a ON a.id = k.attempt_id
      WHERE a.student_id = ? AND a.kind = 'mock' AND a.status = 'planned' ORDER BY k.id`).all(sid));

  check('N224-15 · ⑦ Hoàn tác cố định theo người làm: GVCN không Hoàn tác việc người khác làm (cờ hồ sơ / Lưu trữ tắt, API 403); việc của chính GVCN thì được; nhóm xử lý luôn được', () => thu(() => {
    const [a, b, c] = emFt(3);
    students.setStudentStatus(P.admin, a.sid, 'inactive', TODAY, 'N224-15 QT');
    students.setStudentStatus(P.coreTeacher, b.sid, 'inactive', TODAY, 'N224-15 GVCN');
    students.setStudentStatus(P.coreTeacher, c.sid, 'finished', TODAY, 'N224-15 GVCN');
    xoaNho();
    assert(coHt(P.coreTeacher, a.sid) === null && dongLt(P.coreTeacher, a.sid) === null, `GVCN thấy Hoàn tác việc của QT: ${coHt(P.coreTeacher, a.sid)} / ${dongLt(P.coreTeacher, a.sid)}`);
    assert(cuon(() => students.hoanTacTamDung(P.coreTeacher, a.sid))?.status === 403, 'GVCN Hoàn tác Tạm dừng của QT phải 403');
    assert(coHt(P.mbManager, a.sid) === 'tam_dung' && dongLt(P.mbManager, a.sid) === 'tam_dung' && cuon(() => students.hoanTacTamDung(P.mbManager, a.sid)) === null, 'Head (nhóm xử lý) Hoàn tác được');
    assert(coHt(P.coreTeacher, b.sid) === 'tam_dung' && dongLt(P.coreTeacher, b.sid) === 'tam_dung' && cuon(() => students.hoanTacTamDung(P.coreTeacher, b.sid)) === null, 'GVCN Hoàn tác Tạm dừng của mình');
    assert(coHt(P.coreTeacher, c.sid) === 'ket_thuc' && dongLt(P.coreTeacher, c.sid) === 'ket_thuc' && cuon(() => students.hoanTacKetThuc(P.coreTeacher, c.sid)) === null, 'GVCN Hoàn tác Kết thúc học của mình');
    /* Quay lại học do QT → GVCN không gỡ; cờ hồ sơ em đang học = 'quay_lai' cho nhóm xử lý. */
    thv.quayLaiHoc(P.admin, a.sid, { cach: 'hoc_tiep', date: TODAY });
    xoaNho();
    assert(coHt(P.coreTeacher, a.sid) === null && cuon(() => students.hoanTacQuayLai(P.coreTeacher, a.sid))?.status === 403, 'GVCN gỡ Quay lại học của QT phải tắt / 403');
    assert(coHt(P.mbManager, a.sid) === 'quay_lai' && cuon(() => students.hoanTacQuayLai(P.mbManager, a.sid)) === null, 'Head gỡ Quay lại học được');
  }));

  check('N224-16 · ⑦ lô Tạm dừng: mỗi em Hoàn tác riêng được (nút cố định), em kia giữ nguyên; lô sinh chuông như Tạm dừng một em', () => thu(() => {
    const [a, b] = emFt(2);
    const chuong = () => get('SELECT COUNT(*) n FROM notifications').n as number;
    let mot = 0; let lo = 0;
    assert(cuon(() => { const n = chuong(); thv.doiTrangThai(P.admin, a.sid, { status: 'inactive', date: TODAY }); mot = chuong() - n; }) === null, 'một em');
    assert(cuon(() => { const n = chuong(); hl.chay(P.admin, { viec: 'tam-dung', studentIds: [a.sid] }); lo = chuong() - n; }) === null, 'lô');
    assert(mot > 0 && lo === mot, `chuông: một em ${mot}, lô ${lo}`);
    const r = hl.chay(P.admin, { viec: 'tam-dung', studentIds: [a.sid, b.sid], date: TODAY });
    assert(r.ok.length === 2, `lô: ${JSON.stringify(r.failed)}`);
    xoaNho();
    assert(dongLt(P.admin, a.sid) === 'tam_dung' && dongLt(P.admin, b.sid) === 'tam_dung', 'cờ Hoàn tác từng em sau lô');
    students.hoanTacTamDung(P.admin, a.sid);
    xoaNho();
    assert(hs(a.sid).status === 'active' && hs(b.sid).status === 'inactive' && dongLt(P.admin, b.sid) === 'tam_dung', `một em hoàn tác: ${JSON.stringify([hs(a.sid), hs(b.sid)])}`);
  }));

  check('N224-17 · ⑦ Tạm dừng → Kết thúc học: Hoàn tác về Tạm dừng (khoảng Tạm dừng còn mở, MT không dời, Hành trình như sau Tạm dừng); Học tiếp → MT dời từ ngày Tạm dừng', () => thu(() => {
    const [a] = emFt(1);
    students.setStudentStatus(P.admin, a.sid, 'inactive', addDays(TODAY, -14), 'N224-17');
    const mocTd = moc(a.sid); const mtTd = mt(a.sid);
    xoaNho();
    students.setStudentStatus(P.admin, a.sid, 'finished', addDays(TODAY, -7), 'N224-17');
    xoaNho();
    assert(dongLt(P.admin, a.sid) === 'ket_thuc', `cờ Hoàn tác KT: ${dongLt(P.admin, a.sid)}`);
    const e = cuon(() => {
      students.hoanTacKetThuc(P.admin, a.sid);
      assert(hs(a.sid).status === 'inactive' && String(hs(a.sid).archived_at).slice(0, 10) === addDays(TODAY, -14), `về Tạm dừng: ${JSON.stringify(hs(a.sid))}`);
      assert(moc(a.sid) === mocTd, `Hành trình: ${moc(a.sid)} ≠ ${mocTd}`);
      assert(mt(a.sid) === mtTd, 'MT không dời khi Hoàn tác Kết thúc');
    });
    if (e) throw e;
    xoaNho();
    const coMt = (get(`SELECT COUNT(*) n FROM attempt_skills k JOIN assessment_attempts x ON x.id = k.attempt_id JOIN report_periods p ON p.id = k.planned_period_id
      WHERE x.student_id = ? AND x.kind = 'mock' AND x.status = 'planned' AND k.sit_status = 'scheduled' AND k.required = 1 AND p.week_start >= ?`, a.sid, addDays(TODAY, -21)).n as number) > 0;
    thv.quayLaiHoc(P.admin, a.sid, { cach: 'hoc_tiep', date: TODAY });
    assert(hs(a.sid).status === 'active' && !hs(a.sid).archived_at, 'Học tiếp: em đang học');
    assert(!coMt || mt(a.sid) !== mtTd, 'Học tiếp: MT chưa thi phải dời theo thời gian nghỉ (từ ngày Tạm dừng)');
  }));

  check('N224-18 · ⑦ Quay lại học sang lớp FT từ lớp thường: Target sẵn có (GET `targetSan`) dùng luôn; không có → 400 "Lên FT cần Target", gửi ô Target thì lưu', () => thu(() => {
    const em = get(`SELECT s.id sid, e.class_id lop FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active'
        JOIN classes c ON c.id = e.class_id AND c.is_fast_track = 0 AND c.status = 'active' AND c.branch_id = (SELECT branch_id FROM classes WHERE code = 'MB FT 101')
       WHERE s.status = 'active' AND s.archived_at IS NULL ORDER BY s.id LIMIT 1`);
    assert(em, 'thiếu em lớp thường');
    students.setStudentStatus(P.admin, em.sid, 'inactive', TODAY, 'N224-18');
    conn.prepare(`UPDATE classes SET status = 'finished', finished_at = ? WHERE id = ?`).run(addDays(TODAY, -1), em.lop);
    conn.prepare('UPDATE learning_cycles SET target_score = NULL, khong_cam_ket = 0 WHERE student_id = ?').run(em.sid);
    conn.prepare('DELETE FROM lo_trinh_tiep_theo WHERE student_id = ?').run(em.sid);
    xoaNho();
    const tt = thv.thongTinQuayLai(P.admin, em.sid);
    const ft = tt.lop.find((l: any) => l.ft);
    assert(tt.chonLop && tt.nguonFt === false && ft && ft.targetSan === null, `GET: ${JSON.stringify([tt.chonLop, tt.nguonFt, ft])}`);
    for (const cach of ['hoc_tiep', 'lo_trinh_moi']) {
      const e = cuon(() => thv.quayLaiHoc(P.admin, em.sid, { cach, lopMoiId: ft.id, date: TODAY }));
      assert(e?.status === 400 && /Target/.test(e.message), `${cach} không Target: ${e?.status} ${e?.message}`);
      assert(cuon(() => {
        thv.quayLaiHoc(P.admin, em.sid, { cach, lopMoiId: ft.id, date: TODAY, mucTieu: 6.5 });
        assert(lopDangHoc(em.sid) === ft.id, `${cach}: phải đang học lớp FT`);
      }) === null, `${cach} có Target`);
    }
    /* Target sẵn có ở lộ trình (cùng thang) → GET điền sẵn, POST không ô Target vẫn lưu. */
    conn.prepare('UPDATE learning_cycles SET target_score = 6 WHERE student_id = ?').run(em.sid);
    xoaNho();
    const ft2 = thv.thongTinQuayLai(P.admin, em.sid).lop.find((l: any) => l.id === ft.id);
    if (ft2.targetSan !== null) assert(cuon(() => thv.quayLaiHoc(P.admin, em.sid, { cach: 'lo_trinh_moi', lopMoiId: ft.id, date: TODAY })) === null, `Target sẵn ${ft2.targetSan}: không ô Target vẫn lưu`);
  }));

  check('N224-19 · ⑦ em Tạm dừng mà lộ trình dở đã có KQ thi thật, chưa chọn Bước tiếp → Quay lại học mở panel Bước tiếp (GET `cycleId`); chưa có KQ → hộp thường', () => thu(() => {
    const [a, b] = emFt(2);
    coKq(a.cy);
    students.setStudentStatus(P.admin, a.sid, 'inactive', TODAY, 'N224-19');
    students.setStudentStatus(P.admin, b.sid, 'inactive', TODAY, 'N224-19');
    xoaNho();
    assert(thv.thongTinQuayLai(P.admin, a.sid).cycleId === a.cy, 'có KQ: phải đi Bước tiếp');
    assert(thv.thongTinQuayLai(P.admin, b.sid).cycleId === null, 'chưa KQ: hộp thường');
  }));

  /* ⑧ (chủ SP 15/12): hộp Quay lại học = Học tiếp ở Bước tiếp — Thi tiếp (ngày / tháng) + Kỹ năng học; Lộ trình mới thêm Lộ trình (+ Tên). Lưu như Bước tiếp, Hoàn tác gỡ đủ. */
  const lichMon = (cy: number) => get('SELECT route, route_ten, mon_dang_ky, exam_month, exam_date, exam_period_id FROM learning_cycles WHERE id = ?', cy);
  const cuoiCua = (sid: number) => get('SELECT id FROM learning_cycles WHERE student_id = ? ORDER BY seq DESC, id DESC LIMIT 1', sid).id as number;
  const BA_MON = ['listening', 'reading', 'speaking'];
  check('N224-20 · ⑧ Học tiếp (TD · KT, QT + GVCN): Thi tiếp + Kỹ năng học lưu vào lộ trình dở; Hoàn tác trả lịch thi + môn như cũ', () => thu(() => {
    const [a] = emFt(1);
    const truoc = lichMon(a.cy);
    const thi = addDays(TODAY, 90);
    const loi: string[] = [];
    for (const [loai, vai] of [['TD', 'GVCN'], ['KT', 'QT']] as const) {
      const e = cuon(() => {
        students.setStudentStatus(P.admin, a.sid, loai === 'TD' ? 'inactive' : 'finished', addDays(TODAY, -7), 'N224 ⑧');
        xoaNho();
        const tt = thv.thongTinQuayLai(P.admin, a.sid);
        assert(tt.loTrinhCuoi?.route === truoc.route, `${loai}: GET loTrinhCuoi ${JSON.stringify(tt.loTrinhCuoi)}`);
        thv.quayLaiHoc(vai === 'GVCN' ? P.coreTeacher : P.admin, a.sid, { cach: 'hoc_tiep', date: TODAY, thiTiep: thi, monDangKy: BA_MON });
        const sau = lichMon(a.cy);
        assert(sau.exam_date === thi && sau.mon_dang_ky === JSON.stringify(BA_MON), `${loai}/${vai}: lưu ${JSON.stringify(sau)}`);
        xoaNho();
        students.hoanTacQuayLai(vai === 'GVCN' ? P.coreTeacher : P.admin, a.sid);
        const ve = lichMon(a.cy);
        assert(JSON.stringify(ve) === JSON.stringify(truoc), `${loai}/${vai} Hoàn tác: ${JSON.stringify(ve)} ≠ ${JSON.stringify(truoc)}`);
      });
      if (e) loi.push(`${loai}: ${e.message}`);
    }
    assert(loi.length === 0, loi.join(' · '));
  }));

  check('N224-21 · ⑧ Lộ trình mới: Lộ trình (RF · Khác + Tên) + Thi tiếp (tháng) + Kỹ năng học vào lộ trình mới; không gửi Thi tiếp → giữ dự kiến thi cũ; Hoàn tác gỡ lộ trình mới', () => thu(() => {
    const [a] = emFt(1);
    conn.prepare('UPDATE learning_cycles SET exam_month = ?, exam_date = NULL WHERE id = ?').run(addDays(TODAY, 120).slice(0, 7), a.cy);
    const truoc = lichMon(a.cy);
    const thang = addDays(TODAY, 150).slice(0, 7);
    const loi: string[] = [];
    for (const loai of ['TD', 'KT'] as const) {
      const e = cuon(() => {
        students.setStudentStatus(P.admin, a.sid, loai === 'TD' ? 'inactive' : 'finished', addDays(TODAY, -7), 'N224 ⑧');
        const n = get('SELECT COUNT(*) n FROM learning_cycles WHERE student_id = ?', a.sid).n;
        xoaNho();
        thv.quayLaiHoc(P.admin, a.sid, { cach: 'lo_trinh_moi', date: TODAY, route: 'RF', thiTiep: thang, monDangKy: BA_MON });
        const moi = lichMon(cuoiCua(a.sid));
        assert(moi.route === 'RF' && moi.exam_month === thang && !moi.exam_date && moi.mon_dang_ky === JSON.stringify(BA_MON), `${loai}: lộ trình mới ${JSON.stringify(moi)}`);
        xoaNho();
        students.hoanTacQuayLai(P.admin, a.sid);
        assert(get('SELECT COUNT(*) n FROM learning_cycles WHERE student_id = ?', a.sid).n === n && JSON.stringify(lichMon(a.cy)) === JSON.stringify(truoc), `${loai} Hoàn tác: còn lộ trình mới / lộ trình cũ đổi`);
      });
      if (e) loi.push(`${loai}: ${e.message}`);
    }
    const e2 = cuon(() => {
      students.setStudentStatus(P.admin, a.sid, 'inactive', addDays(TODAY, -7), 'N224 ⑧');
      xoaNho();
      thv.quayLaiHoc(P.admin, a.sid, { cach: 'lo_trinh_moi', date: TODAY, route: 'KHAC', routeTen: 'Speaking 1-1' });
      const moi = lichMon(cuoiCua(a.sid));
      assert(moi.route === 'KHAC' && moi.route_ten === 'Speaking 1-1' && moi.exam_month === truoc.exam_month && moi.mon_dang_ky === truoc.mon_dang_ky, `Khác, không Thi tiếp: ${JSON.stringify(moi)}`);
    });
    if (e2) loi.push(`Khác: ${e2.message}`);
    assert(loi.length === 0, loi.join(' · '));
  }));

  check('N224-22 · ⑧ kiểm dữ liệu vào quay-lai: Thi tiếp trước hôm nay / sai dạng, môn rỗng, lộ trình lạ, Khác thiếu Tên → 400, không đổi gì', () => thu(() => {
    const [a] = emFt(1);
    students.setStudentStatus(P.admin, a.sid, 'inactive', addDays(TODAY, -7), 'N224 ⑧');
    xoaNho();
    const sai: [string, Record<string, unknown>][] = [
      ['thi quá khứ', { cach: 'hoc_tiep', thiTiep: addDays(TODAY, -1) }], ['thi sai dạng', { cach: 'hoc_tiep', thiTiep: '2027-13' }],
      ['môn rỗng', { cach: 'hoc_tiep', monDangKy: [] }], ['môn lạ', { cach: 'lo_trinh_moi', monDangKy: ['bơi'] }],
      ['lộ trình lạ', { cach: 'lo_trinh_moi', route: 'LT9' }], ['Khác thiếu Tên', { cach: 'lo_trinh_moi', route: 'KHAC', routeTen: '  ' }],
    ];
    const lech = sai.flatMap(([ten, o]) => { const e = cuon(() => thv.quayLaiHoc(P.admin, a.sid, { date: TODAY, ...o })); return e?.status === 400 ? [] : [`${ten}: ${e?.status ?? 'chạy được'} ${e?.message ?? ''}`]; });
    assert(lech.length === 0 && hs(a.sid).status === 'inactive', lech.join(' · '));
  }));

  const dcfg: any = await import('../demoConfig.ts');
  const { tuanChonDuoc } = await import('../../../shared/domain/index.ts');
  const hen = (sid: number) => get('SELECT hen_quay_lai_tuan t, hen_quay_lai j FROM students WHERE id = ?', sid);
  /** Chạy lượt hẹn như cron Thứ Hai `ngay` (ngày nghiệp vụ = `ngay`, trả lại sau). */
  const chayHen = (ngay: string) => { const cu = dcfg.getConfig('demo_date'); try { dcfg.setConfig('demo_date', ngay); xoaNho(); return thv.chayHenQuayLai(ngay); } finally { dcfg.setConfig('demo_date', cu); xoaNho(); } };

  check('N224-23 · ⑩ Quay lại học có Lớp + Tuần: tuần này = làm ngay (Hoàn tác như cũ); tuần sau = HẸN — em ở Lưu trữ, tới Thứ Hai đó lượt hẹn làm đúng lựa chọn với ngày đó; tuần sai → 400', () => thu(() => {
    const [a] = emFt(1);
    const [t1, t2] = tuanChonDuoc(TODAY);
    const lop0 = lopDangHoc(a.sid);
    students.setStudentStatus(P.admin, a.sid, 'inactive', addDays(TODAY, -7), 'N224 ⑩');
    xoaNho();
    const sai = [addDays(t1, 1), addDays(t1, -14), '2027-02-30', 'abc'].flatMap((tuan) => { const e = cuon(() => thv.quayLaiHoc(P.admin, a.sid, { cach: 'hoc_tiep', tuan })); return e?.status === 400 ? [] : [`${tuan}: ${e?.status ?? 'chạy được'}`]; });
    assert(!sai.length, `tuần sai phải 400: ${sai.join(' · ')}`);
    /* Tuần này (gửi rõ `tuan` = hôm nay) = như trước: đang học ngay, Hoàn tác về Lưu trữ. */
    assert(cuon(() => {
      thv.quayLaiHoc(P.admin, a.sid, { cach: 'hoc_tiep', tuan: TODAY });
      assert(hs(a.sid).status === 'active' && lopDangHoc(a.sid) === lop0 && !hen(a.sid).t, 'tuần này: đang học ở lớp cũ, không hẹn');
      xoaNho();
      students.hoanTacQuayLai(P.admin, a.sid);
      assert(hs(a.sid).status === 'inactive' && !!hs(a.sid).archived_at, 'tuần này: Hoàn tác về Lưu trữ');
    }) === null, 'tuần này');
    /* Tuần sau = hẹn: không đổi gì của em ngoài hẹn; GET trả hẹn để hộp mở lại đúng lựa chọn. */
    const r = thv.quayLaiHoc(P.admin, a.sid, { cach: 'hoc_tiep', tuan: t1, thiTiep: null });
    xoaNho();
    const tt = thv.thongTinQuayLai(P.admin, a.sid);
    assert(r.hen === t1 && hs(a.sid).status === 'inactive' && !!hs(a.sid).archived_at && hen(a.sid).t === t1, `hẹn: ${JSON.stringify([r, hs(a.sid), hen(a.sid).t])}`);
    assert(tt.hen?.tuan === t1 && tt.hen.cach === 'hoc_tiep' && !tt.hen.lopMoiId, `GET hẹn: ${JSON.stringify(tt.hen)}`);
    assert(danhSachLuuTru(P.admin).hocVien.find((x: any) => x.id === a.sid)?.henQuayLai === t1, 'Lưu trữ: dòng em có hẹn');
    assert(chayHen(addDays(t1, -1)) === 0 && hs(a.sid).status === 'inactive', 'chưa tới tuần: không làm');
    assert(chayHen(t1) === 1, 'tới tuần: phải làm 1 em');
    const resume = get(`SELECT MAX(event_date) d FROM journey_events WHERE student_id = ? AND event_type = 'resume'`, a.sid).d;
    assert(hs(a.sid).status === 'active' && !hs(a.sid).archived_at && lopDangHoc(a.sid) === lop0 && resume === t1, `tới tuần: đang học lớp cũ từ ${t1}, thấy ${JSON.stringify([hs(a.sid), resume])}`);
    assert(!hen(a.sid).t && !hen(a.sid).j && chayHen(t2) === 0, 'trigger bỏ hẹn; chạy lại không làm gì');
  }));

  check('N224-24 · ⑩ sửa / Huỷ hẹn / Hoàn tác: lưu lại = sửa (Hoàn tác về hẹn trước), Huỷ một bấm (Hoàn tác khôi phục), học lại bằng đường khác → trigger bỏ hẹn', () => thu(() => {
    const [a] = emFt(1);
    const [t1, t2] = tuanChonDuoc(TODAY);
    students.setStudentStatus(P.admin, a.sid, 'finished', addDays(TODAY, -7), 'N224 ⑩');
    xoaNho();
    thv.quayLaiHoc(P.admin, a.sid, { cach: 'hoc_tiep', tuan: t1 });
    const luu2 = thv.quayLaiHoc(P.admin, a.sid, { cach: 'lo_trinh_moi', tuan: t2 });
    const j = JSON.parse(hen(a.sid).j);
    assert(hen(a.sid).t === t2 && j.vao.cach === 'lo_trinh_moi' && j.truoc?.tuan === t1, `sửa hẹn: ${hen(a.sid).j}`);
    assert(thv.suaHenQuayLai(P.admin, a.sid, 'hoan_tac', luu2.luc).hen === t1 && JSON.parse(hen(a.sid).j).vao.cach === 'hoc_tiep', 'Hoàn tác lần sửa → hẹn trước');
    assert(thv.suaHenQuayLai(P.admin, a.sid, 'huy').hen === null && !hen(a.sid).t && !!hen(a.sid).j, 'Huỷ: bỏ tuần, giữ lựa chọn cho Hoàn tác');
    assert(chayHen(t1) === 0 && hs(a.sid).status === 'finished', 'đã huỷ: tới tuần không làm');
    assert(thv.suaHenQuayLai(P.admin, a.sid, 'khoi_phuc').hen === t1 && hen(a.sid).t === t1, 'Hoàn tác Huỷ → hẹn lại');
    assert(cuon(() => thv.suaHenQuayLai(P.admin, a.sid, 'xoa'))?.status === 400, 'lam lạ → 400');
    /* Quay lại ngay (tuần này) khi đang có hẹn → em đang học, trigger bỏ hẹn. */
    thv.quayLaiHoc(P.admin, a.sid, { cach: 'hoc_tiep' });
    assert(hs(a.sid).status === 'active' && !hen(a.sid).t && !hen(a.sid).j, 'học ngay → hẹn bỏ');
    assert(cuon(() => thv.suaHenQuayLai(P.admin, a.sid, 'huy'))?.status === 400, 'không còn hẹn → 400');
  }));

  check('N224-25 · ⑩ ô Lớp: lớp cũ gửi lên = không đổi lớp; lớp khác chỉ nhóm xử lý (GVCN 403), phải trong danh sách lớp đang mở; hẹn lớp khác mà lớp đó đóng trước tuần → bỏ hẹn, em ở Lưu trữ, báo người hẹn', () => thu(() => {
    const [a] = emFt(1);
    const [t1] = tuanChonDuoc(TODAY);
    const lop0 = lopDangHoc(a.sid);
    students.setStudentStatus(P.admin, a.sid, 'inactive', addDays(TODAY, -7), 'N224 ⑩');
    xoaNho();
    const tt = thv.thongTinQuayLai(P.admin, a.sid);
    const khac = tt.lop.find((l: any) => l.ft && l.id !== lop0) ?? tt.lop.find((l: any) => l.id !== lop0);
    assert(tt.doiLop && !tt.chonLop && khac, `GET QT: ${JSON.stringify([tt.doiLop, tt.chonLop, tt.lop.length])}`);
    const gv = thv.thongTinQuayLai(P.coreTeacher, a.sid);
    assert(!gv.doiLop && gv.lop.length === 0, `GET GVCN: không danh sách lớp ${JSON.stringify([gv.doiLop, gv.lop.length])}`);
    assert(cuon(() => thv.quayLaiHoc(P.coreTeacher, a.sid, { cach: 'hoc_tiep', lopMoiId: khac.id }))?.status === 403, 'GVCN lớp khác → 403');
    assert(cuon(() => thv.quayLaiHoc(P.admin, a.sid, { cach: 'hoc_tiep', lopMoiId: 999999 }))?.status === 400, 'lớp ngoài danh sách → 400');
    assert(cuon(() => { thv.quayLaiHoc(P.admin, a.sid, { cach: 'hoc_tiep', lopMoiId: lop0 }); assert(lopDangHoc(a.sid) === lop0, 'lớp cũ'); }) === null, 'gửi lớp cũ = không đổi lớp');
    assert(cuon(() => { thv.quayLaiHoc(P.admin, a.sid, { cach: 'hoc_tiep', lopMoiId: khac.id, mucTieu: 6.5 }); assert(hs(a.sid).status === 'active' && lopDangHoc(a.sid) === khac.id, 'phải học lớp mới'); }) === null, 'QT lớp khác tuần này');
    /* Hẹn lớp khác; lớp đó kết thúc trước tuần → lượt hẹn không làm được: bỏ hẹn, em ở nguyên Lưu trữ, chuông cho người hẹn. */
    thv.quayLaiHoc(P.admin, a.sid, { cach: 'hoc_tiep', lopMoiId: khac.id, mucTieu: 6.5, tuan: t1 });
    assert(JSON.parse(hen(a.sid).j).vao.lopMoiId === khac.id, 'hẹn giữ lớp đến');
    conn.prepare(`UPDATE classes SET status = 'finished', finished_at = ? WHERE id = ?`).run(TODAY, khac.id);
    assert(chayHen(t1) === 0 && hs(a.sid).status === 'inactive' && !hen(a.sid).t, `lỗi hẹn: ${JSON.stringify([hs(a.sid), hen(a.sid).t])}`);
    assert(get(`SELECT COUNT(*) n FROM notifications WHERE kind = 'hen_quay_lai_loi' AND entity_id = ? AND user_id = ?`, a.sid, P.admin.userId).n === 1, 'chuông cho người hẹn');
  }));
  /* ---- Rà sâu PTA #2939 ⑩ (8 lỗi) — mỗi lỗi một phép kiểm. */
  const { soCauSql, chayTrongRequest } = await import('../platform/nguCanhRequest.ts');
  const { TRAN_QUAY_LAI } = await import('./tocDoDuong.ts');
  const rac: any = await import('../platform/khoiPhucRac.ts');
  const xoaHV: any = await import('../students/xoaHocVien.ts');
  const dem = <T>(fn: () => T): [T, number] => { xoaNho(); const c0 = soCauSql(); const kq = fn(); return [kq, soCauSql() - c0]; };
  /** Em FT ở Lưu trữ (TD hoặc KT) + một lớp FT khác đang mở. */
  const emLuuTru = (status: 'inactive' | 'finished' = 'inactive') => {
    const [a] = emFt(1);
    const lop0 = lopDangHoc(a.sid);
    students.setStudentStatus(P.admin, a.sid, status, addDays(TODAY, -7), 'N224 rà ⑩');
    xoaNho();
    const khac = thv.thongTinQuayLai(P.admin, a.sid).lop.find((l: any) => l.ft && l.id !== lop0);
    return { sid: a.sid, lop0, khac };
  };

  check('N224-26 · rà ⑩-1: lượt hẹn gặp lỗi KHÔNG phải 4xx (dữ liệu hỏng, máy chủ bận, mất mạng) → GIỮ hẹn cho lượt sau, không chuông; lỗi 4xx vẫn bỏ hẹn (N224-25)', () => thu(() => {
    const { sid } = emLuuTru();
    const [t1] = tuanChonDuoc(TODAY);
    thv.quayLaiHoc(P.admin, sid, { cach: 'hoc_tiep', tuan: t1 });
    conn.prepare('UPDATE students SET hen_quay_lai = ? WHERE id = ?').run('{hỏng', sid);   // JSON.parse ném SyntaxError (không phải HttpError)
    assert(chayHen(t1) === 0 && hen(sid).t === t1 && hen(sid).j === '{hỏng' && hs(sid).status === 'inactive', `phải giữ hẹn: ${JSON.stringify(hen(sid))}`);
    assert(get(`SELECT COUNT(*) n FROM notifications WHERE kind = 'hen_quay_lai_loi' AND entity_id = ?`, sid).n === 0, 'không chuông khi giữ hẹn');
  }));

  check('N224-27 · rà ⑩-2: hẹn lớp khác — GET trả mã lớp đã hẹn (GV không có lớp đó trong danh sách, lớp đã đóng vẫn thấy đúng); người không đổi được lớp lưu đè / quay lại ngay / huỷ → 403', () => thu(() => {
    const { sid, khac } = emLuuTru();
    const [t1, t2] = tuanChonDuoc(TODAY);
    thv.quayLaiHoc(P.admin, sid, { cach: 'hoc_tiep', lopMoiId: khac.id, mucTieu: 6.5, tuan: t1 });
    xoaNho();
    const gv = thv.thongTinQuayLai(P.coreTeacher, sid);
    assert(!gv.doiLop && gv.lop.length === 0 && gv.hen?.lopMoiId === khac.id && gv.hen.lopMa === khac.code, `GET GVCN: ${JSON.stringify(gv.hen)}`);
    for (const [ten, fn] of [['lưu hẹn', () => thv.quayLaiHoc(P.coreTeacher, sid, { cach: 'hoc_tiep', tuan: t2 })], ['quay lại ngay', () => thv.quayLaiHoc(P.coreTeacher, sid, { cach: 'hoc_tiep' })],
      ['huỷ', () => thv.suaHenQuayLai(P.coreTeacher, sid, 'huy')]] as const) assert(cuon(fn)?.status === 403, `GVCN ${ten} phải 403`);
    assert(hen(sid).t === t1 && JSON.parse(hen(sid).j).vao.lopMoiId === khac.id, 'hẹn lớp khác giữ nguyên');
    conn.prepare(`UPDATE classes SET status = 'finished', finished_at = ? WHERE id = ?`).run(TODAY, khac.id);
    xoaNho();
    const qt = thv.thongTinQuayLai(P.admin, sid);
    assert(qt.hen?.lopMa === khac.code && !qt.lop.some((l: any) => l.id === khac.id), `GET QT lớp đã đóng: ${JSON.stringify(qt.hen)}`);
    assert(cuon(() => thv.quayLaiHoc(P.admin, sid, { cach: 'hoc_tiep', lopMoiId: khac.id, mucTieu: 6.5, tuan: t2 }))?.status === 400, 'lưu lại với lớp đã đóng → 400');
  }));

  check('N224-28 · rà ⑩-3: Hoàn tác "quay lại ngay" trả lại hẹn đang có (em TD và em KT); tuần hẹn đã tới → không trả', () => thu(() => {
    const [t1] = tuanChonDuoc(TODAY);
    for (const st of ['inactive', 'finished'] as const) {
      const { sid } = emLuuTru(st);
      thv.quayLaiHoc(P.admin, sid, { cach: 'hoc_tiep', tuan: t1 });
      const j0 = hen(sid).j, bo = (j: string) => { const { viecHen, ...x } = JSON.parse(j); return JSON.stringify([x, viecHen.o]); };   // N543: việc của hẹn có lúc sinh riêng
      thv.quayLaiHoc(P.admin, sid, { cach: 'hoc_tiep' });
      assert(hs(sid).status === 'active' && !hen(sid).t, `${st}: quay lại ngay → hẹn bỏ`);
      xoaNho();
      students.hoanTacQuayLai(P.admin, sid);
      assert(hs(sid).status === st && hen(sid).t === t1 && bo(hen(sid).j) === bo(j0), `${st}: Hoàn tác → hẹn trở lại ${JSON.stringify([hs(sid).status, hen(sid).t])}`);
    }
    /* Không có hẹn lúc quay lại → Hoàn tác không sinh hẹn. */
    const { sid } = emLuuTru();
    thv.quayLaiHoc(P.admin, sid, { cach: 'hoc_tiep' });
    xoaNho();
    students.hoanTacQuayLai(P.admin, sid);
    assert(!hen(sid).t && !hen(sid).j, 'không hẹn → Hoàn tác không sinh hẹn');
  }));

  check('N224-29 · rà ⑩-4: ghi hẹn chỉ khi HV còn ở Lưu trữ — HV đã học lại (đường khác chen giữa) → 409, không ghi', () => thu(() => {
    const { sid } = emLuuTru();
    const [t1] = tuanChonDuoc(TODAY);
    conn.prepare(`UPDATE students SET status = 'active' WHERE id = ?`).run(sid);
    assert(cuon(() => thv.ghiHen(t1, '{}', sid))?.status === 409 && !hen(sid).t, 'HV đang học → 409');
    conn.prepare(`UPDATE students SET status = 'finished' WHERE id = ?`).run(sid);
    assert(cuon(() => { thv.ghiHen(t1, '{}', sid); assert(hen(sid).t === t1, 'ghi'); }) === null, 'HV Kết thúc → ghi được');
  }));

  check('N224-30 · rà ⑩-5: lưu hẹn kiểm Target như lưu ngay — Target 12 / chữ lạ → 400, không ghi hẹn; "6.5 KCK" được', () => thu(() => {
    const { sid, khac } = emLuuTru();
    const [t1] = tuanChonDuoc(TODAY);
    for (const mt of [12, 'abc']) assert(cuon(() => thv.quayLaiHoc(P.admin, sid, { cach: 'hoc_tiep', lopMoiId: khac.id, mucTieu: mt, tuan: t1 }))?.status === 400, `Target ${mt} → 400`);
    assert(!hen(sid).t, 'không ghi hẹn');
    assert(cuon(() => thv.quayLaiHoc(P.admin, sid, { cach: 'hoc_tiep', lopMoiId: khac.id, mucTieu: '6.5 KCK', tuan: t1 })) === null, '"6.5 KCK" được');
  }));

  check('N224-31 · rà ⑩-6: tốc độ — chỉ GET nạp danh sách lớp; lưu hẹn / quay lại ngay / sửa hẹn chỉ kiểm lớp đến (trần TRAN_QUAY_LAI); lượt quét trên GET ≤ 3 HV', () => thu(() => {
    const { sid, khac } = emLuuTru();
    const [t1] = tuanChonDuoc(TODAY);
    /* Đợt 70: đo trong một request như lúc chạy thật (danh sách người giữ vai đọc một lần cho mọi lớp). */
    const [, cGet] = dem(() => chayTrongRequest('GET', () => thv.thongTinQuayLai(P.admin, sid)));
    const [r, cHen] = dem(() => chayTrongRequest('POST', () => thv.quayLaiHoc(P.admin, sid, { cach: 'hoc_tiep', lopMoiId: khac.id, mucTieu: 6.5, tuan: t1 })));
    const [, cSua] = dem(() => thv.suaHenQuayLai(P.admin, sid, 'hoan_tac', r.luc));
    const [, cNgay] = dem(() => chayTrongRequest('POST', () => thv.quayLaiHoc(P.admin, sid, { cach: 'hoc_tiep', lopMoiId: khac.id, mucTieu: 6.5 })));   // như lúc chạy thật: trong một request câu lặp không đọc lại
    console.log(`    đo rà ⑩-6: GET ${cGet} · lưu hẹn ${cHen} · Hoàn tác hẹn ${cSua} · quay lại ngay (lớp khác) ${cNgay} câu`);
    const T = TRAN_QUAY_LAI;
    assert(cGet <= T.get && cHen <= T.hen && cSua <= T.sua && cNgay <= T.ngay, `vượt trần ${JSON.stringify(T)}: ${[cGet, cHen, cSua, cNgay]}`);
    /* Lượt quét trên GET (`quetLenhDenHan`) chỉ 3 HV; cron 20. */
    const ems = emFt(4).map((e) => e.sid);
    for (const id of ems) { students.setStudentStatus(P.admin, id, 'inactive', addDays(TODAY, -7), 'N224 rà ⑩-6'); xoaNho(); thv.quayLaiHoc(P.admin, id, { cach: 'hoc_tiep', tuan: t1 }); }
    const cu = dcfg.getConfig('demo_date');
    let n = 0;
    try { dcfg.setConfig('demo_date', t1); xoaNho(); n = thv.chayHenQuayLai(t1, 3); } finally { dcfg.setConfig('demo_date', cu); xoaNho(); }
    assert(n === 3 && ems.filter((id) => hen(id).t).length === 1, `quét GET 3 HV: làm ${n}, còn hẹn ${ems.filter((id) => hen(id).t).length}`);
  }));

  check('N224-32 · rà ⑩-7: Hoàn tác hẹn chỉ đảo đúng lần lưu đã bấm — người khác vừa lưu hẹn mới / thiếu mốc lưu → 409, hẹn mới giữ', () => thu(() => {
    const { sid } = emLuuTru();
    const [t1, t2] = tuanChonDuoc(TODAY);
    thv.quayLaiHoc(P.admin, sid, { cach: 'hoc_tiep', tuan: t1 });
    const lucA = '2000-01-01T00:00:00.000Z';   // mốc lần lưu A (khác chắc chắn lần B, không phụ thuộc đồng hồ)
    conn.prepare('UPDATE students SET hen_quay_lai = json_set(hen_quay_lai, ?, ?) WHERE id = ?').run('$.luc', lucA, sid);
    const b = thv.quayLaiHoc(P.mbManager, sid, { cach: 'lo_trinh_moi', tuan: t2 });
    assert(!!b.luc && b.luc !== lucA, `mốc lưu B: ${b.luc}`);
    for (const luc of [lucA, undefined]) assert(cuon(() => thv.suaHenQuayLai(P.admin, sid, 'hoan_tac', luc))?.status === 409, `Hoàn tác với mốc ${luc} → 409`);
    assert(hen(sid).t === t2, 'hẹn mới giữ');
    assert(thv.suaHenQuayLai(P.mbManager, sid, 'hoan_tac', b.luc).hen === t1 && hen(sid).t === t1, 'mốc đúng → về hẹn trước');
  }));

  check('N224-33 · rà ⑩-8: xoá HV có hẹn rồi khôi phục từ Thùng rác → không mang hẹn cũ (không tự quay lại học)', () => thu(() => {
    const { sid } = emLuuTru();
    const [t1] = tuanChonDuoc(TODAY);
    thv.quayLaiHoc(P.admin, sid, { cach: 'hoc_tiep', tuan: t1 });
    const ma = get('SELECT student_code m FROM students WHERE id = ?', sid).m;
    xoaNho();
    const { thungRacId } = xoaHV.xoaHocVien(P.admin, sid, { maXacNhan: ma });
    xoaNho();
    rac.khoiPhucRac(P.admin, thungRacId);
    const s2 = get('SELECT id, hen_quay_lai_tuan t, hen_quay_lai j FROM students WHERE student_code = ?', ma);
    assert(s2 && !s2.t && !s2.j && chayHen(t1) === 0, `khôi phục: ${JSON.stringify(s2)}`);
  }));
}
