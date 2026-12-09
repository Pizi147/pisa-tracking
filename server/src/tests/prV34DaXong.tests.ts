/**
 * PHÉP KIỂM N142 (chủ SP 06/12 + 07/12, mockup v34 mục 5, 8) — `GET /my-work/da-xong`: Đã hoàn thành 30 ngày (thay "Vừa xong 7 ngày") · tìm tên / mã HV / lớp /
 * tên việc · lọc lớp · số khớp theo nhóm · Xem thêm keyset 20 dòng · Lưu trữ › Công việc (`cu=1`, cũ hơn 30 ngày, Từ – Đến) · người xem như `/my-work?nguoi=`.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrV34DaXongTests(t: YThucTestKit) {
  const { checkAsync, check, assert, conn, P, TODAY } = t;
  const domain: any = await import('../../../shared/domain/index.ts');
  const { nhomCuaViec } = await import('../../../shared/domain/tongQuan.ts');
  const vx: any = await import('../phanTich/viecDaXong.ts');
  const nv: any = await import('../phanTich/soNghiaVu.ts');
  const nguCanh: any = await import('../platform/nguCanhRequest.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const ht: any = await import('../worklist/hoanThanh.ts');
  const owner: any = await import('../cases/owner.ts');
  const hcl: any = await import('../cases/hanChuyenLop.ts');
  const st: any = await import('../students/students.ts');
  const tocDo: any = await import('./tocDoDuong.ts');
  const hl: any = await import('../worklist/hieuLuc.ts');
  const { createApp } = await import('../app.ts');
  console.log('\nN142 · Đã hoàn thành 30 ngày + Lưu trữ › Công việc (`/my-work/da-xong`)');

  const moc = domain.addDaysIso(TODAY, -vx.DA_XONG_NGAY);
  /* Người có nhiều việc xong nhất trong 30 ngày (seed) — dùng cho các phép kiểm lọc / trang. */
  const theoVai = (Object.entries(P) as [string, any][]).map(([ten, p]) => ({ ten, p, d: vx.daXongCua(p, {}) }));
  const nhieu = theoVai.sort((a, b) => Object.values(b.d.dem as Record<string, number>).reduce((s, n) => s + n, 0)
    - Object.values(a.d.dem as Record<string, number>).reduce((s, n) => s + n, 0))[0];
  const tong = (d: any) => Object.values(d.dem as Record<string, number>).reduce((s, n) => s + n, 0);
  const het = (p: any, o: any = {}) => {
    const out: any[] = [];
    let sau: string | undefined;
    for (let i = 0; i < 200; i++) {
      const d = vx.daXongCua(p, { ...o, sau });
      out.push(...d.ds);
      if (!d.tiep) return out;
      sau = d.tiep;
    }
    throw new Error('Xem thêm không dừng');
  };

  check('N142-1 · 30 ngày: chỉ việc của tôi, ngày xong trong [hôm nay − 30, hôm nay], chứa trọn "Vừa xong 7 ngày"', () => {
    for (const { ten, p } of theoVai) {
      const ds = het(p);
      /* XM-2: + việc tôi giữ LÚC XONG (đã chốt) mà nay người khác giữ. */
      const lucXong = new Set((conn.prepare('SELECT khoa || xong AS k FROM viec_xong_nguoi WHERE nguoi = ?').all(p.userId) as any[]).map((r) => r.k));
      assert(ds.every((v) => (v.ownerId === p.userId || lucXong.has(v.key + v.xong)) && v.xong >= moc && v.xong <= TODAY), `${ten}: ngoài 30 ngày / việc người khác`);
      const k = new Set(ds.map((v) => v.key + v.xong));
      const thieu = (vx.vuaXongCuaToi(p) as any[]).filter((v) => !k.has(v.key + v.xong));
      assert(!thieu.length, `${ten}: thiếu việc 7 ngày ${thieu.map((v) => v.key).join(', ')}`);
    }
    assert(tong(nhieu.d) > 0, 'seed: không vai nào có việc xong trong 30 ngày');
    console.log(`    ${nhieu.ten}: ${tong(nhieu.d)} việc · ${JSON.stringify(nhieu.d.dem)}`);
  });

  check(`N142-2 · Xem thêm keyset ${vx.DA_XONG_LUOT} / lượt: đủ, không trùng, mới → cũ; dem = số khớp theo nhóm; nhom chỉ cắt danh sách`, () => {
    const ds = het(nhieu.p);
    assert(ds.length === tong(nhieu.d), `gom các lượt ${ds.length} ≠ tổng đếm ${tong(nhieu.d)}`);
    assert(new Set(ds.map((v) => `${v.xong}|${v.key}`)).size === ds.length, 'trùng dòng giữa các lượt');
    assert(ds.every((v, i) => !i || `${ds[i - 1].xong}|${ds[i - 1].key}` > `${v.xong}|${v.key}`), 'chưa xếp mới trước');
    assert(nhieu.d.ds.length === Math.min(vx.DA_XONG_LUOT, ds.length), 'lượt đầu sai cỡ');
    for (const [n, so] of Object.entries(nhieu.d.dem as Record<string, number>)) {
      const d = het(nhieu.p, { nhom: n });
      assert(d.length === so && d.every((v) => nhomCuaViec(v) === n), `nhóm ${n}: ${d.length} ≠ ${so}`);
      assert(JSON.stringify(vx.daXongCua(nhieu.p, { nhom: n }).dem) === JSON.stringify(nhieu.d.dem), 'dem đổi theo nhom');
    }
  });

  check('N142-3 · Tìm (không dấu, tên HV · mã HV · lớp · tên việc) + lọc lớp; không khớp → rỗng', () => {
    const ds = het(nhieu.p);
    const mau = ds.find((v) => v.studentId && v.studentName && v.classId);
    assert(mau, 'seed: không có việc có HV + lớp');
    const ho = String(mau.studentName).split(' ').pop()!;
    const khongDau = ho.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toUpperCase();
    const q = het(nhieu.p, { q: khongDau });
    const tat = new Set(ds.map((v) => v.key + v.xong));
    assert(q.some((v) => v.key === mau.key) && q.length <= ds.length && q.every((v) => tat.has(v.key + v.xong)), 'tìm tên không dấu');
    const ma = (conn.prepare('SELECT student_code AS m FROM students WHERE id = ?').get(mau.studentId) as any).m as string;
    assert(het(nhieu.p, { q: ma }).every((v) => v.studentId === mau.studentId || String(v.tieuDe + v.classCode).toLowerCase().includes(ma.toLowerCase())) && het(nhieu.p, { q: ma }).some((v) => v.key === mau.key), 'tìm mã HV');
    const lop = het(nhieu.p, { lop: mau.classId });
    assert(lop.length && lop.every((v) => v.classId === mau.classId), 'lọc lớp');
    const d = vx.daXongCua(nhieu.p, { q: 'khong-co-viec-nao-zzz' });
    assert(!d.ds.length && !tong(d) && d.tiep === null, 'không khớp phải rỗng');
  });

  /* N175 (chủ SP 08/12): Đã hoàn thành lọc theo NGÀY XONG, không theo khoảng hạn — việc xong trong 30 ngày mà hạn còn xa ở tương lai (hay đã rất trễ) vẫn hiện. */
  check('N175 · Đã hoàn thành theo ngày xong: Trao đổi với PH xong hôm nay, hạn hôm nay / +200 / −200 ngày → vẫn ở Đã hoàn thành (trước: hạn ngoài ±60 ngày thì mất)', () => {
    /* Dựng một việc Trao đổi với PH ĐÃ XONG hôm nay (lần "đã báo" đầu = hôm nay), giao cho Head MB (`phu_trach_id`) — seed không có sẵn trong 30 ngày. */
    const tvv = P.mbManager;
    const cn = tvv.grants.find((g: any) => g.branchId != null)?.branchId;
    const hv = (conn.prepare('SELECT id FROM students WHERE branch_id = ? ORDER BY consultant_user_id = ? DESC, id LIMIT 1').get(cn, tvv.userId) as any).id;
    const id = Number(conn.prepare(`INSERT INTO viec_bao_ph (student_id, nhan, han, trang_thai, tao_luc, han_chon, phu_trach_id) VALUES (?, 'Kết quả Final', ?, 'xong', ?, NULL, ?)`)
      .run(hv, TODAY, `${TODAY}T01:00:00.000Z`, tvv.userId).lastInsertRowid);
    conn.prepare(`INSERT INTO viec_bao_ph_lan (viec_id, ket_qua, ngay, ghi_boi, ghi_luc) VALUES (?, 'da_bao', ?, ?, ?)`).run(id, TODAY, tvv.userId, `${TODAY}T02:00:00.000Z`);
    try {
      for (const d of [0, 200, -200]) {
        const han = domain.addDaysIso(TODAY, d);
        conn.prepare('UPDATE viec_bao_ph SET han_chon = ? WHERE id = ?').run(han, id);
        nguCanh.xoaNho();
        const v = het(tvv).find((x) => x.key === `bao-ph:${id}`);
        assert(v && v.xong === TODAY && v.due === han, `hạn ${han}: việc xong hôm nay không ở Đã hoàn thành (${JSON.stringify(v ?? null)})`);
        assert(vx.daXongCua(tvv, { cu: true }).ds.every((x: any) => x.key !== `bao-ph:${id}`), `hạn ${han}: lọt sang Lưu trữ`);
      }
    } finally {
      conn.prepare('DELETE FROM viec_bao_ph_lan WHERE viec_id = ?').run(id);
      conn.prepare('DELETE FROM viec_bao_ph WHERE id = ?').run(id);
      nguCanh.xoaNho();
    }
  });

  check('N142-4 · Lưu trữ (`cu`): chỉ việc xong TRƯỚC mốc 30 ngày, Từ – Đến kẹp trong đó; ngày sai / Từ > Đến → 400', () => {
    for (const { ten, p } of theoVai.slice(0, 6)) {
      const d = vx.daXongCua(p, { cu: true });
      assert(d.den < moc && het(p, { cu: true }).every((v) => v.xong < moc), `${ten}: Lưu trữ lẫn việc 30 ngày`);
    }
    const tu = domain.addDaysIso(TODAY, -60); const den = domain.addDaysIso(TODAY, -40);
    const k = vx.daXongCua(nhieu.p, { cu: true, tu, den });
    assert(k.tu === tu && k.den === den && het(nhieu.p, { cu: true, tu, den }).every((v) => v.xong >= tu && v.xong <= den), 'Từ – Đến');
    assert(vx.daXongCua(nhieu.p, { cu: true, den: TODAY }).den < moc, 'Đến không vượt mốc 30 ngày');
    const loi = (o: any) => { try { vx.daXongCua(nhieu.p, o); return 0; } catch (e: any) { return e.status; } };
    assert(loi({ cu: true, tu: '07/12/2026' }) === 400 && loi({ cu: true, tu: den, den: tu }) === 400, 'ngày sai phải 400');
  });

  check('XM-2 N142 · đổi chủ Case SAU khi xong (Xác nhận Case): người lúc xong (đã chốt kèm lượt ghi sổ) VẪN thấy ở Đã hoàn thành + người hiện nay cũng thấy; ghi sổ lại không đè người lúc xong', () => {
    const { xoaNho } = nguCanh;
    const tu = domain.addDaysIso(TODAY, -vx.CHOT_XONG_NGAY);
    const mau = theoVai.flatMap(({ p }) => het(p).filter((v) => v.key.startsWith('cause:') && v.xong >= tu).map((v) => ({ p, v })))[0];
    assert(mau, 'seed: không có Xác nhận Case xong trong 7 ngày');
    const id = Number(mau.v.key.slice('cause:'.length));
    const r = conn.prepare('SELECT sc.owner_user_id AS pt, s.branch_id AS cn FROM sos_cases sc JOIN students s ON s.id = sc.student_id WHERE sc.id = ?').get(id) as any;
    const b = (Object.values(P) as any[]).find((x) => x.userId !== mau.p.userId)!;
    const co = (p: any) => het(p).some((v) => v.key === mau.v.key);
    try {
      nv.ghiSoViecChiNhanh(r.cn);
      const chot = conn.prepare('SELECT nguoi, xong FROM viec_xong_nguoi WHERE khoa = ?').get(mau.v.key) as any;
      assert(chot?.nguoi === mau.p.userId && chot.xong === mau.v.xong, `chưa chốt người lúc xong: ${JSON.stringify(chot)}`);
      conn.prepare('UPDATE sos_cases SET owner_user_id = ? WHERE id = ?').run(b.userId, id);
      xoaNho();
      nv.ghiSoViecChiNhanh(r.cn);
      xoaNho();
      assert((conn.prepare('SELECT nguoi FROM viec_xong_nguoi WHERE khoa = ?').get(mau.v.key) as any).nguoi === mau.p.userId, 'ghi sổ lại đè người lúc xong');
      assert(co(mau.p), 'người lúc xong mất việc ở Đã hoàn thành');
      assert(co(b), 'người phụ trách hiện nay không thấy việc');
    } finally {
      conn.prepare('UPDATE sos_cases SET owner_user_id = ? WHERE id = ?').run(r.pt, id);
      xoaNho();
    }
  });

  check('XM-2 N142 · mở lại (nút Hoàn thành) + xem panel: người lúc xong được sau khi đổi người (6 loại); người không quyền 403; chốt (b) trước khi đổi người', () => {
    const { xoaNho } = nguCanh;
    /* Mỗi loại: một dòng bất kỳ đưa về ĐÃ XONG (trong giao dịch, cuộn lại) + một người KHÔNG có quyền theo vai → 403; ghi người đó là người lúc xong → panel + mở lại được. */
    const homNay = TODAY;
    const LOAI: [string, string, string, string][] = [
      ['nhan_tin', 'nhan_tin', `SELECT id FROM viec_nhan_tin ORDER BY id LIMIT 1`, `UPDATE viec_nhan_tin SET trang_thai = 'xong', xong_luc = ? WHERE id = ?`],
      ['yt_hoi_tinh_hinh', 'tinh_hinh', `SELECT id FROM tinh_hinh_hoc_tap WHERE chieu = 'tvv_gvcn' ORDER BY id LIMIT 1`, `UPDATE tinh_hinh_hoc_tap SET trang_thai = 'xong', tra_loi_luc = ? WHERE id = ?`],
      ['meeting_ket_qua', 'meeting', `SELECT id FROM meeting_phan WHERE phan = 'ket_qua' ORDER BY id LIMIT 1`, `UPDATE meeting_phan SET trang_thai = 'xong', xong_luc = ? WHERE id = ?`],
      ['yt_thuc_hien', 'da_thuc_hien', `SELECT id FROM discipline_measures WHERE quyet_luc IS NOT NULL ORDER BY id LIMIT 1`, `UPDATE discipline_measures SET status = 'done', performed_on = ? WHERE id = ?`],
      ['phoi-hop-giao-xong', 'phoi_hop', `SELECT id FROM sos_coordination_actions WHERE kind NOT IN (SELECT value FROM json_each('${JSON.stringify([...domain.VIEC_TVV_BAO_PH, 'cx_meeting_student', 'cx_meeting_family'])}')) ORDER BY id LIMIT 1`, `UPDATE sos_coordination_actions SET status = 'done', performed_on = ? WHERE id = ?`],
      ['bao-ph', 'bao_ph', `SELECT id FROM viec_bao_ph ORDER BY id LIMIT 1`, `UPDATE viec_bao_ph SET trang_thai = 'xong' WHERE id = ?2 AND ?1 IS NOT NULL`],
    ];
    const ma = (e: any) => e?.status ?? e?.statusCode;
    const thu = (f: () => unknown) => { try { f(); return 200; } catch (e: any) { if (ma(e) == null) throw e; return ma(e); } };
    const ai = Object.values(P) as any[];
    const kq: string[] = [];
    let mo = 0;
    for (const [k, loai, chon, xong] of LOAI) {
      conn.exec('BEGIN');
      try {
        /* Seed không có câu TVV hỏi tình hình → tạo một dòng (cuộn lại cùng giao dịch). */
        const tao = () => {
          const em = conn.prepare(`SELECT s.id, s.consultant_user_id AS tvv FROM students s WHERE s.consultant_user_id IS NOT NULL ORDER BY s.id LIMIT 1`).get() as any;
          return em ? Number(conn.prepare(`INSERT INTO tinh_hinh_hoc_tap (student_id, chieu, noi_dung, nguoi_gui, tao_luc, han) VALUES (?, 'tvv_gvcn', 'Thử XM-2', ?, ?, ?)`)
            .run(em.id, em.tvv, `${homNay}T01:00:00.000Z`, homNay).lastInsertRowid) : undefined;
        };
        const id = ((conn.prepare(chon).get() as any)?.id as number | undefined) ?? (loai === 'tinh_hinh' ? tao() : undefined);
        if (!id) { kq.push(`${loai}: seed không có dòng`); continue; }
        const khoa = `${k}:${id}`;
        conn.prepare(xong).run(homNay, id);
        conn.prepare('DELETE FROM viec_xong_nguoi WHERE khoa = ?').run(khoa);
        xoaNho();
        assert(gv.laXong(gv.docViec(loai, id)), `${loai}: dựng trạng thái xong hỏng`);
        /* Người lúc xong phải còn vai ở chi nhánh của việc (rà PTA 2) nhưng KHÔNG có quyền theo vai với việc này. */
        const cnV = gv.docViec(loai, id).branchId;
        const p = ai.find((x) => !gv.coTheHoanThanh(x, gv.docViec(loai, id)) && (conn.prepare(`SELECT ${hl.HOAT_DONG_O('?1', '?2')} AS ok`).get(x.userId, cnV) as any).ok === 1);
        if (!p) { kq.push(`${loai}: không có người còn vai mà không quyền`); continue; }
        assert(thu(() => ht.hoanThanhViec(p, loai, id, { xong: false })) === 403, `${loai}: người không quyền mở lại được`);
        const cn = gv.docViec(loai, id).branchId;
        conn.prepare('INSERT INTO viec_xong_nguoi (khoa, nguoi, xong, cn) VALUES (?, ?, ?, ?)').run(khoa, p.userId, homNay, cn);
        xoaNho();
        assert(gv.coTheHoanThanh(p, gv.docViec(loai, id)), `${loai}: người lúc xong chưa có nút Hoàn thành`);
        /* Rà PTA 2: mất vai ở chi nhánh của việc (hoặc tài khoản thôi hoạt động) → hết quyền người lúc xong. */
        conn.exec('SAVEPOINT mat_vai');
        conn.prepare(`UPDATE user_roles SET status = 'inactive' WHERE user_id = ? AND (branch_id IS NULL OR branch_id IS ?)`).run(p.userId, cn);
        xoaNho();
        const matVai = !gv.coTheHoanThanh(p, gv.docViec(loai, id)) && thu(() => ht.hoanThanhViec(p, loai, id, { xong: false })) === 403;
        conn.exec('ROLLBACK TO mat_vai'); conn.exec('RELEASE mat_vai');
        xoaNho();
        assert(matVai, `${loai}: người lúc xong đã mất vai vẫn mở lại được`);
        assert(thu(() => gv.xemGiaoViec(p, loai, id)) === 200, `${loai}: người lúc xong không mở được panel`);
        const r = thu(() => ht.hoanThanhViec(p, loai, id, { xong: false }));
        assert(r === 200, `${loai}: người lúc xong mở lại → ${r}`);
        xoaNho();
        assert(!gv.laXong(gv.docViec(loai, id)), `${loai}: mở lại không đổi trạng thái`);
        /* Rà PTA 1: mở lại xoá dòng — lần xong sau (kể cả cùng ngày) chốt người lúc đó. */
        assert(!conn.prepare('SELECT 1 FROM viec_xong_nguoi WHERE khoa = ?').get(khoa), `${loai}: mở lại còn dòng người lúc xong`);
        conn.exec('SAVEPOINT xong_lai');
        conn.prepare(xong).run(homNay, id);
        const b2 = ai.find((x) => x.userId !== p.userId)!;
        vx.chotNguoiXong(new Map([[cn, [{ key: khoa, ownerId: b2.userId, xong: homNay }]]]));
        const sau = (conn.prepare('SELECT nguoi FROM viec_xong_nguoi WHERE khoa = ?').get(khoa) as any)?.nguoi;
        conn.exec('ROLLBACK TO xong_lai'); conn.exec('RELEASE xong_lai');
        assert(sau === b2.userId, `${loai}: xong lại cùng ngày không chốt người mới (${sau})`);
        mo += 1; kq.push(`${loai}: ✓`);
      } finally {
        conn.exec('ROLLBACK');
        xoaNho();
      }
    }
    console.log(`    ${kq.join(' · ')}`);
    assert(mo === 6, `mở lại được ${mo}/6 loại`);
    /* Chốt (b): đường đổi người gọi `chotTruocDoiNguoi` — chưa có dòng (lượt ghi sổ chưa chạy) thì ghi người giữ hiện nay trước khi đổi. */
    const tu = domain.addDaysIso(TODAY, -vx.CHOT_XONG_NGAY);
    const ca = theoVai.flatMap(({ p }) => het(p).filter((v) => v.key.startsWith('cause:') && v.xong >= tu && v.ownerId === p.userId).map((v) => ({ p, v })))[0];
    if (ca) {
      conn.exec('BEGIN');
      try {
        conn.prepare('DELETE FROM viec_xong_nguoi WHERE khoa = ?').run(ca.v.key);
        vx.chotTruocDoiNguoi({ caseIds: [Number(ca.v.key.slice('cause:'.length))] });
        assert((conn.prepare('SELECT nguoi FROM viec_xong_nguoi WHERE khoa = ?').get(ca.v.key) as any)?.nguoi === ca.p.userId, 'chốt (b) không ghi người lúc xong');
      } finally { conn.exec('ROLLBACK'); xoaNho(); }
    }
  });

  check('XM-2 (rà PTA 4) · việc tôi giữ lúc xong ở chi nhánh tôi ĐÃ RỜI vẫn hiện ở Đã hoàn thành', () => {
    const { xoaNho } = nguCanh;
    const ca = theoVai.flatMap(({ p }) => het(p).filter((v) => v.key.startsWith('cause:') && v.ownerId === p.userId).map((v) => ({ p, v })))[0];
    assert(ca, 'seed: không có Xác nhận Case xong');
    const id = Number(ca.v.key.slice('cause:'.length));
    const cn = (conn.prepare('SELECT s.branch_id AS cn FROM sos_cases sc JOIN students s ON s.id = sc.student_id WHERE sc.id = ?').get(id) as any).cn;
    const roi = (Object.values(P) as any[]).find((x) => x.userId !== ca.p.userId && !x.grants.some((g: any) => g.branchId === null))!;
    const khac = (conn.prepare('SELECT id FROM branches WHERE id IS NOT ? ORDER BY id LIMIT 1').get(cn) as any)?.id;
    assert(khac != null, 'seed: cần hai chi nhánh');
    conn.exec('BEGIN');
    try {
      /* Người `roi` giữ việc lúc xong; nay chỉ còn vai ở chi nhánh KHÁC (không lớp ở chi nhánh của việc). */
      conn.prepare('INSERT INTO viec_xong_nguoi (khoa, nguoi, xong, cn) VALUES (?, ?, ?, ?) ON CONFLICT (khoa) DO UPDATE SET nguoi = excluded.nguoi, xong = excluded.xong, cn = excluded.cn')
        .run(ca.v.key, roi.userId, ca.v.xong, cn);
      xoaNho();
      const p2 = { ...roi, grants: [{ ...(roi.grants[0] ?? {}), branchId: khac }], assignments: [] };
      assert(het(p2).some((v) => v.key === ca.v.key), 'việc lúc xong ở chi nhánh đã rời không hiện');
    } finally { conn.exec('ROLLBACK'); xoaNho(); }
  });

  check('XM-2 (rà PTA 5) · tốc độ: chốt (b) trên các đường đổi người trong trần', () => {
    const { xoaNho, soCauSql, trongBoNho } = nguCanh;
    const { TRAN_DOI_NGUOI } = tocDo;
    const dem = (fn: () => unknown) => { xoaNho(); const s0 = soCauSql(); trongBoNho(fn); return soCauSql() - s0; };
    const c = conn.prepare(`SELECT sc.id, sc.owner_user_id AS cu FROM sos_cases sc WHERE sc.owner_user_id IS NOT NULL AND sc.status != 'done' ORDER BY sc.id LIMIT 1`).get() as any;
    const em = conn.prepare(`SELECT s.id, s.consultant_user_id AS tvv, s.branch_id AS cn FROM students s WHERE s.consultant_user_id IS NOT NULL ORDER BY s.id LIMIT 1`).get() as any;
    const o: Record<string, number> = {};
    conn.exec('BEGIN');
    try {
      o.chot = dem(() => vx.chotTruocDoiNguoi({ caseIds: [c.id] }));
      const uv = (owner.ungVienChuCase(c.id) as any[]).find((u) => u.id !== c.cu);
      if (uv) { try { o.doiChuCase = dem(() => owner.doiChuCase(P.admin, c.id, { ownerId: uv.id, ownerCu: c.cu })); } catch (e: any) { console.log(`    doiChuCase: ${e?.message}`); } }
      const caCu = conn.prepare('SELECT owner_user_id AS u FROM sos_cases WHERE id = ?').get(c.id) as any;
      const khac = (Object.values(P) as any[]).find((x) => x.userId !== caCu.u)!;
      o.giaoChuCase = dem(() => { vx.chotTruocDoiNguoi({ caseIds: [c.id] }); hcl.giaoChuCase(c.id, caCu.u, khac.userId, P.admin.userId); });   // nhận Case: nhanCase chốt rồi giao
      const tvv2 = (conn.prepare(`SELECT DISTINCT s.consultant_user_id AS u FROM students s WHERE s.branch_id = ? AND s.consultant_user_id IS NOT ? AND s.consultant_user_id IS NOT NULL LIMIT 1`).get(em.cn, em.tvv) as any)?.u;
      if (tvv2) o.doiTvv = dem(() => st.updateStudent(P.admin, em.id, { consultantUserId: tvv2 }));
    } finally { conn.exec('ROLLBACK'); xoaNho(); }
    console.log(`    đo: ${JSON.stringify(o)} câu (trước PR = đo − chot)`);
    for (const [k, n] of Object.entries(o)) assert(n <= (TRAN_DOI_NGUOI as any)[k], `${k}: ${n} > trần ${(TRAN_DOI_NGUOI as any)[k]}`);
  });

  check('XM-2 · dòng đã xong mở đúng panel: Bàn giao GVCN / GVBM có lenhId · Xác nhận PA có paId · Mini Test có caseId + paId; hàng Hoàn thành: người lúc xong + Phụ trách nay', () => {
    const dem: Record<string, number> = {};
    for (const { ten, p } of theoVai) {
      for (const v of het(p)) {
        const loai = /^ban-giao-xong:(gvcn|gvbm):/.test(v.key) ? 'bg' : v.key.startsWith('xnpa-case:') ? 'xnpa' : v.key.startsWith('minitest:') ? 'mt' : null;
        if (loai) dem[loai] = (dem[loai] ?? 0) + 1;
        if (loai === 'bg') assert(v.lenhId > 0, `${ten} ${v.key}: thiếu lenhId`);
        if (loai === 'xnpa') assert(v.paId > 0 && v.caseId > 0, `${ten} ${v.key}: thiếu paId`);
        if (loai === 'mt' && v.paId) assert(v.caseId > 0, `${ten} ${v.key}: có paId mà thiếu caseId`);
        assert(v.nguoiXong === p.fullName, `${ten} ${v.key}: nguoiXong ${v.nguoiXong}`);
        assert(!!v.phuTrachNay === (v.ownerId !== p.userId), `${ten} ${v.key}: phuTrachNay ${v.phuTrachNay} · owner ${v.ownerId}`);
      }
    }
    console.log(`    dòng soi: ${JSON.stringify(dem)}`);
  });

  const may = createApp().listen(0);
  const cong = (may.address() as any).port as number;
  const goi = async (url: string, cookie: string) => {
    const res = await fetch(`http://127.0.0.1:${cong}/api${url}`, { headers: { cookie } });
    let json: any = null;
    try { json = await res.json(); } catch { /* không thân */ }
    return { status: res.status, json };
  };
  const vao = async (userId: number) => {
    const res = await fetch(`http://127.0.0.1:${cong}/api/demo/session`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId }),
    });
    return (res.headers.get('set-cookie') ?? '').split(';')[0];
  };
  try {
    await checkAsync('N142-5 · HTTP: của tôi 200 (= hàm) · `nguoi` theo quyền `/my-work?nguoi=` (GV xem GV khác 403) · ngày sai 400', async () => {
      const cTa = await vao(nhieu.p.userId);
      const r = await goi('/my-work/da-xong', cTa);
      assert(r.status === 200 && JSON.stringify(r.json.dem) === JSON.stringify(nhieu.d.dem), `${r.status} ${JSON.stringify(r.json).slice(0, 200)}`);
      const cGv = await vao(P.lrTeacher.userId);
      const khac = (Object.values(P) as any[]).find((p) => p.userId !== P.lrTeacher.userId)!;
      assert((await goi(`/my-work/da-xong?nguoi=${khac.userId}`, cGv)).status === 403, 'GV xem người khác phải 403');
      assert((await goi('/my-work/da-xong?cu=1&tu=abc', cTa)).status === 400, 'ngày sai phải 400');
      const cQt = await vao(P.admin.userId);
      const q = await goi(`/my-work/da-xong?nguoi=${nhieu.p.userId}`, cQt);
      assert(q.status === 200 && JSON.stringify(q.json.dem) === JSON.stringify(nhieu.d.dem), `QT xem ${nhieu.ten}: ${q.status} ${q.json?.error}`);
    });
  } finally {
    may.close();
  }
}
