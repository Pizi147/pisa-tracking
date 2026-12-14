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
          /* Hàm ghi một em. */
          const quayLai = duoc(() => loai === 'TD' ? thv.quayLaiHoc(p, a.sid, {}) : students.hocLai(p, a.sid, { moLaiLop: true }));
          const doiTt = duoc(() => students.setStudentStatus(p, a.sid, loai === 'TD' ? 'finished' : 'inactive', TODAY, 'N224'));
          const sua = duoc(() => students.updateStudent(p, a.sid, { fullName: `Thử N224 ${ten}` }));
          const cap: [string, boolean | undefined, boolean][] = [
            ['Lưu trữ › Quay lại học', dong?.coTheQuayLai, quayLai], ['GET quay-lai duoc', tt.duoc, quayLai],
            ['⋮ hồ sơ Quay lại / Học lại', loai === 'TD' ? q.quayLai : q.hocLai, quayLai],
            ['Lưu trữ › TD ↔ KT', dong?.coTheDoiTrangThai, doiTt], ['⋮ hồ sơ TD ↔ KT', loai === 'TD' ? q.ketThuc : q.tamDung, doiTt],
            ['Lưu trữ › Sửa thông tin', dong?.coTheSuaThongTin, sua],
            ['hàng loạt', xt(loai === 'TD' ? 'ket-thuc' : 'hoc-lai'), loai === 'TD' ? doiTt : quayLai],
          ];
          for (const [co, flag, ham] of cap) if (flag !== undefined && flag !== ham) lech.push(`${ten}/${loai}/${co}: cờ ${flag} · hàm ${ham}`);
          if (NHOM.includes(ten)) {
            if (!dong) lech.push(`${ten}/${loai}: không thấy em ở Lưu trữ`);
            if (!quayLai || !doiTt || !sua) lech.push(`${ten}/${loai}: nhóm xử lý thiếu quyền (quay lại ${quayLai} · đổi ${doiTt} · sửa ${sua})`);
            /* Hoàn tác — về đúng trạng thái trước. */
            const e1 = cuon(() => {
              if (loai === 'TD') { thv.quayLaiHoc(p, a.sid, {}); students.hoanTacQuayLai(p, a.sid); } else { students.hocLai(p, a.sid, { moLaiLop: true }); students.hoanTacHocLai(p, a.sid); }
              assert(hs(a.sid).status === (loai === 'TD' ? 'inactive' : 'finished') && !!hs(a.sid).archived_at, `${ten}/${loai}: Hoàn tác Quay lại học`);
              students.setStudentStatus(p, a.sid, loai === 'TD' ? 'finished' : 'inactive', TODAY, 'N224');
              if (loai === 'TD') students.hoanTacKetThuc(p, a.sid); else students.hoanTacTamDung(p, a.sid);
              assert(hs(a.sid).status === (loai === 'TD' ? 'inactive' : 'finished') && !!hs(a.sid).archived_at, `${ten}/${loai}: Hoàn tác TD ↔ KT`);
            });
            if (e1) lech.push(`${ten}/${loai} Hoàn tác: ${e1.message}`);
          } else if (loai === 'TD') {
            /* GVCN (`student.edit` lớp em): em TD — về lớp cũ + Kết thúc được; lệch 10: Hoàn tác Kết thúc của chính lần đó được. */
            if (!quayLai || !doiTt) lech.push(`GVCN/TD: mất quyền cũ (quay lại ${quayLai} · kết thúc ${doiTt})`);
            const e2 = cuon(() => { students.setStudentStatus(p, a.sid, 'finished', TODAY, 'N224'); students.hoanTacKetThuc(p, a.sid); assert(hs(a.sid).status === 'inactive', 'GVCN hoàn tác KT'); });
            if (e2) lech.push(`GVCN/TD Hoàn tác Kết thúc: ${e2.message}`);
          } else if (quayLai) lech.push('GVCN/KT: Học lại được (phải chỉ nhóm xử lý)');
        });
      }
    }
    assert(lech.length === 0, lech.join(' · '));
  }));

  check('N224-2 · lệch 1, 2: chưa có KQ — cờ chọn Bước tiếp (`coTheChonBuocTiep`) = POST / DELETE (GVCN 403 cả hai, TVV được)', () => thu(() => {
    const vai = vaiCua();
    const [a] = emFt(1);
    /* Cờ đọc lúc CHƯA có KQ (panel Thi thật mở bước 2 theo cờ này) — POST thử sau khi có KQ (chưa có KQ máy chủ trả 400 trước). */
    const co = Object.fromEntries(['GVCN', 'TVV', 'Head'].map((ten) => [ten, bt.coTheChonBuocTiep(vai[ten], a.cy)]));
    coKq(a.cy);
    for (const ten of ['GVCN', 'TVV', 'Head']) {
      const post = duoc(() => bt.chonBuocTiep(vai[ten], a.cy, { chon: 'tam_dung' }));
      assert(co[ten] === post && post === (ten !== 'GVCN'), `${ten}: cờ ${co[ten]} · POST ${post}`);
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
      assert(tt.huong === 'lo-trinh-moi' && tt.duoc === post && post === (ten !== 'GVCN'), `${ten}: ${JSON.stringify([tt.huong, tt.duoc, post])}`);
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
}
