/**
 * PHÉP KIỂM ĐỢT 24a — gom lỗi phần máy chủ (docs/superpowers/specs/2026-12-24-loi-gom-dem/ke-hoach.md, mục 1, 2, 3, 5, 8).
 *  · D24a-1…: việc có giờ hạn làm trễ TRONG NGÀY = làm muộn ở sổ nghĩa vụ, Phân tích, Tổng quan TVV (N326).
 */
export async function runPrDot24aTests(t: { check: any; checkAsync: any; assert: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string }) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  /** Giờ VN `HH:MM` của ngày `d` → mốc UTC như cột lưu. */
  const utc = (d: string, gio: string) => new Date(`${d}T${gio}:00+07:00`).toISOString();

  /* ------------------------------------------------------------------ Mục 1 · hạn có giờ */
  console.log('\nĐỢT 24a — mục 1: hạn có giờ, làm trễ trong ngày');
  const nv: any = await import('../phanTich/soNghiaVu.ts');
  const dem: any = await import('../phanTich/demNghiaVu.ts');
  const dx: any = await import('../phanTich/viecDaXong.ts');
  const vh: any = await import('../phanTich/vanHanh.ts');
  const tq: any = await import('../worklist/tongQuanV5.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const HQ = addDays(TODAY, -1);
  const gioHan = (loai: string, id: number, gio: string | null) => { chay('DELETE FROM viec_han_gio WHERE loai = ? AND ref_id = ?', loai, id); if (gio) chay('INSERT INTO viec_han_gio (loai, ref_id, ngay, gio, luc) VALUES (?,?,?,?,?)', loai, id, HQ, gio, utc(HQ, '08:00')); };
  /** Một việc đã xong: [đúng hạn ở "Đã hoàn thành", ô của sổ nghĩa vụ]. */
  const kq = (cn: number, khoaXong: string, khoaSo = khoaXong) => {
    xoaNho();
    const x = dx.viecXongCn({ cns: [cn], khung: 'ft', tu: addDays(HQ, -30), cuoi: TODAY, homNay: TODAY }).get(cn).find((v: any) => v.key === khoaXong);
    xoaNho();
    const s = nv.tinhViecChiNhanh(cn).find((v: any) => v.khoa === nv.khoaViec(khoaSo));
    assert(x && s, `không thấy việc ${khoaXong} / ${khoaSo}: ${!!x} ${!!s}`);
    return [x.dung, dem.trangThai(s, TODAY)];
  };
  /** Ma trận chung: `dat(giờ xong)` ghi việc xong hôm qua lúc đó; hạn hôm qua. */
  const maTran = (ten: string, loai: string, id: number, dat: (gio: string) => void, doc: () => unknown[]) => {
    gioHan(loai, id, '16:00');
    dat('16:00'); bang(doc(), [true, 'dung'], `${ten} · xong đúng phút hạn`);
    dat('17:30'); bang(doc(), [false, 'muon'], `${ten} · hạn 16:00, xong 17:30`);
    gioHan(loai, id, null); bang(doc(), [true, 'dung'], `${ten} · hạn không giờ, xong 17:30`);
  };

  const viecBp = () => {
    const r = get(`SELECT v.id, v.student_id AS hv, s.branch_id AS cn, s.consultant_user_id AS tvv FROM viec_bao_ph v JOIN students s ON s.id = v.student_id
      WHERE v.trang_thai = 'mo' AND v.phu_trach_id IS NULL AND s.consultant_user_id IS NOT NULL AND s.status = 'active' AND v.nhac_nho_id IS NULL AND v.phoi_hop_id IS NULL ORDER BY v.id LIMIT 1`);
    assert(r, 'seed: cần Trao đổi với PH đang mở');
    chay(`UPDATE viec_bao_ph SET trang_thai = 'xong', han = ?, han_chon = ?, tao_luc = ? WHERE id = ?`, HQ, HQ, utc(HQ, '08:00'), r.id);
    return r;
  };
  const bao = (id: number, ngay: string, luc: string) => { chay('DELETE FROM viec_bao_ph_lan WHERE viec_id = ?', id); chay(`INSERT INTO viec_bao_ph_lan (viec_id, ket_qua, ngay, ghi_luc) VALUES (?, 'da_bao', ?, ?)`, id, ngay, luc); };

  check('D24a-1a · Trao đổi với PH hạn 16:00, báo 17:30 cùng ngày = làm muộn; đúng phút = đúng hạn; hạn không giờ giữ như cũ; ghi bù hôm sau so theo ngày báo', () => thu(() => {
    const v = viecBp();
    const doc = () => kq(v.cn, `bao-ph:${v.id}`);
    maTran('Trao đổi với PH', 'bao_ph', v.id, (g) => bao(v.id, HQ, utc(HQ, g)), doc);
    gioHan('bao_ph', v.id, '16:00');
    bao(v.id, HQ, utc(TODAY, '09:00'));
    bang(doc(), [true, 'dung'], 'báo hôm qua, hôm nay mới ghi: không biết giờ báo → so ngày');
    bao(v.id, addDays(HQ, -1), utc(addDays(HQ, -1), '20:00'));
    bang(doc(), [true, 'dung'], 'xong từ hôm trước hạn, giờ muộn hơn giờ hạn');
  }));

  check('D24a-1b · Nhận thông tin, Bàn giao đổi GV: trễ trong ngày = làm muộn', () => thu(() => {
    const l = get(`SELECT c.id, c.branch_id AS cn, ta.user_id AS gv FROM classes c JOIN teacher_assignments ta ON ta.class_id = c.id AND ta.status = 'active' WHERE c.branch_id IS NOT NULL ORDER BY c.id LIMIT 1`);
    const nt = Number(chay(`INSERT INTO viec_nhan_tin (loai, class_id, branch_id, trang_thai, han, nguoi_luat, tao_luc, xong_luc) VALUES ('nhan_lop', ?, ?, 'xong', ?, ?, ?, ?)`,
      l.id, l.cn, HQ, l.gv, utc(HQ, '08:00'), utc(HQ, '16:00')).lastInsertRowid);
    maTran('Nhận thông tin', 'nhan_tin', nt, (g) => chay('UPDATE viec_nhan_tin SET xong_luc = ? WHERE id = ?', utc(HQ, g), nt), () => kq(l.cn, `nhan_tin:${nt}`));
    const bg = Number(chay(`INSERT INTO ban_giao_gv (class_id, nguoi_cu, nguoi_lam, hieu_luc, han, trang_thai, tao_luc, tao_boi, xong_luc, xong_boi) VALUES (?,?,?,?,?,'xong',?,?,?,?)`,
      l.id, l.gv, l.gv, HQ, HQ, utc(HQ, '08:00'), l.gv, utc(HQ, '16:00'), l.gv).lastInsertRowid);
    maTran('Bàn giao đổi GV', 'ban_giao_gv', bg, (g) => chay('UPDATE ban_giao_gv SET xong_luc = ? WHERE id = ?', utc(HQ, g), bg), () => kq(l.cn, `ban-giao-xong:gv:${bg}`, `ban_giao_gv:${bg}`));
  }));

  check('D24a-1c · việc con Phối hợp SOS: giờ xong = lúc bấm Hoàn thành (nhật ký), sửa ghi chú sau đó không đổi', () => thu(() => {
    const co = d.maViecCoHan().filter((k: string) => !d.laViecTvvBaoPh(k) && !d.laMeetingCx(k));
    const x = get(`SELECT x.id, s.branch_id AS cn FROM sos_coordination_actions x JOIN students s ON s.id = x.student_id JOIN enrollments e ON e.student_id = s.id AND e.status = 'active'
      WHERE x.status = 'pending' AND x.kind IN (SELECT value FROM json_each(?)) AND s.branch_id IS NOT NULL ORDER BY x.id LIMIT 1`, JSON.stringify(co));
    assert(x, 'seed: cần việc con Phối hợp SOS đang mở');
    const gv = get(`SELECT id FROM users WHERE status = 'active' ORDER BY id LIMIT 1`).id;
    const dat = (g: string) => {
      chay(`UPDATE sos_coordination_actions SET status = 'done', performed_on = ?, han_chon = ?, phu_trach_id = ?, updated_at = ? WHERE id = ?`, HQ, HQ, gv, utc(TODAY, '10:00'), x.id);
      chay(`DELETE FROM audit_logs WHERE entity_type = 'sos_coordination_action' AND entity_id = ?`, x.id);
      for (const [l, truoc] of [[utc(HQ, g), 'pending'], [utc(HQ, '20:00'), 'done'], [utc(TODAY, '10:00'), 'done']]) chay(`INSERT INTO audit_logs (action, entity_type, entity_id, before_json, created_at)
        VALUES ('sos_coordination.confirm', 'sos_coordination_action', ?, ?, ?)`, x.id, JSON.stringify({ status: truoc }), l);
    };
    maTran('Phối hợp SOS', 'phoi_hop', x.id, dat, () => kq(x.cn, `phoi-hop-giao-xong:${x.id}`, `phoi_hop_viec:${x.id}`));
  }));

  check('D24a-1d · Chọn bước tiếp, KQ thi thật: giờ xong = lúc ghi vào Hành trình, không phải lúc lượt quét ngày đóng khung', () => thu(() => {
    const c = get(`SELECT c.id, c.student_id AS hv, s.branch_id AS cn FROM learning_cycles c JOIN students s ON s.id = c.student_id
      WHERE s.consultant_user_id IS NOT NULL AND s.branch_id IS NOT NULL AND c.route IS NOT NULL AND s.status = 'active' ORDER BY c.id LIMIT 1`);
    chay(`DELETE FROM journey_events WHERE cycle_id = ? AND event_type IN ('cycle_outcome', 'buoc_tiep')`, c.id);
    chay('DELETE FROM thi_that_lich_su WHERE cycle_id = ?', c.id);
    chay(`UPDATE learning_cycles SET thi_that_ngay = ?, exam_date = ?, thi_that_l = 6, thi_that_r = 6, thi_that_w = 6, thi_that_s = 6, buoc_tiep = 'tam_dung', buoc_tiep_luc = ? WHERE id = ?`, addDays(HQ, -3), addDays(HQ, -3), HQ, c.id);
    for (const b of ['viec_buoc_tiep', 'viec_thi_that']) {
      chay(`DELETE FROM ${b} WHERE id = ?`, c.id);
      chay(`INSERT INTO ${b} (id, trang_thai, han_chon, tao_luc, xong_luc) VALUES (?, 'xong', ?, ?, ?)`, c.id, HQ, utc(addDays(HQ, -2), '08:00'), utc(HQ, '23:30'));
    }
    const ghi = (loai: string, g: string) => {
      chay('DELETE FROM journey_events WHERE cycle_id = ? AND event_type = ?', c.id, loai);
      chay(`INSERT INTO journey_events (student_id, cycle_id, event_type, event_date, title, created_at) VALUES (?, ?, ?, ?, 'x', ?)`, c.hv, c.id, loai, HQ, utc(HQ, g));
    };
    ghi('cycle_outcome', '09:00');
    maTran('Chọn bước tiếp', 'buoc_tiep', c.id, (g) => ghi('buoc_tiep', g), () => kq(c.cn, `buoc_tiep:${c.id}`));
    maTran('KQ thi thật', 'thi_that', c.id, (g) => ghi('cycle_outcome', g), () => kq(c.cn, `thi_that:${c.id}`));
  }));

  check('D24a-1e · Xử lý vi phạm: giờ xong = lúc xử lý / ghi nhận (nhật ký)', () => thu(() => {
    const v = get(`SELECT v.id, v.student_id AS hv, v.class_id AS lop, c.branch_id AS cn FROM violations v JOIN classes c ON c.id = v.class_id
      JOIN teacher_assignments ta ON ta.class_id = c.id AND ta.is_core = 1 AND ta.status = 'active' AND ta.effective_to IS NULL WHERE v.phan_hoi_ngay IS NULL ORDER BY v.id LIMIT 1`);
    assert(v, 'seed: cần vi phạm chưa xử lý');
    chay('UPDATE violations SET phan_hoi_ngay = ?, han_xu_ly = ? WHERE id = ?', HQ, HQ, v.id);
    const dat = (g: string) => {
      chay(`DELETE FROM audit_logs WHERE entity_type = 'violation' AND entity_id = ?`, v.id);
      chay(`INSERT INTO audit_logs (action, entity_type, entity_id, created_at) VALUES ('violation.khong_xu_ly', 'violation', ?, ?)`, v.id, utc(HQ, g));
    };
    maTran('Xử lý vi phạm', 'xu_ly', v.hv, dat, () => kq(v.cn, `yt-xong:${v.hv}:${HQ}`, `yt_xu_ly:${v.hv}:${HQ}`));
  }));

  check('D24a-1f · Phân tích › Vận hành đếm "làm muộn", ngày xong vẫn là ngày; Tổng quan TVV cùng kết quả', () => thu(() => {
    const v = viecBp();
    gioHan('bao_ph', v.id, '16:00');
    const doc = (g: string) => {
      bao(v.id, HQ, utc(HQ, g)); xoaNho();
      nv.ghiSoViecChiNhanh(v.cn); xoaNho();
      const r = vh.viecVanHanh(P.admin, { cn: v.cn, tu: addDays(HQ, -6), den: TODAY, nguoi: v.tvv }).rows.find((x: any) => x.khoa === nv.khoaViec(`bao-ph:${v.id}`));
      xoaNho();
      const { baoPh } = tq.tongQuanTvv(loadPrincipal(v.tvv));
      return { r: [r?.trangThai, r?.xongLuc, r?.treNgay], baoPh };
    };
    const dung = doc('15:00'), tre = doc('17:30');
    bang(dung.r, ['dung', HQ, 0], 'xong 15:00'); bang(tre.r, ['muon', HQ, 0], 'xong 17:30');
    bang([tre.baoPh.dung, tre.baoPh.treXong, tre.baoPh.tong], [dung.baoPh.dung - 1, dung.baoPh.treXong + 1, dung.baoPh.tong], 'Tổng quan TVV');
  }));

  /* ------------------------------------------------------------------ Mục 2 · quyền xem thêm 7 ngày theo ngày VN */
  console.log('\nĐỢT 24a — mục 2: quyền xem thêm 7 ngày theo giờ VN');
  const { duocGiaoViPham } = await import('../yThuc/access.ts');
  check('D24a-2 · người được giao xử lý vi phạm xem lại được 7 ngày tính từ 00:00 giờ VN (không phải 07:00), cả lần xử lý và Chỉ ghi nhận', () => thu(() => {
    /* Câu SQL lấy giờ thật của máy (cột `created_at` cũng là giờ thật), nên mốc dựng từ giờ thật. */
    const nayVn = new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);
    const v = get(`SELECT v.id, v.student_id AS hv FROM violations v ORDER BY v.id LIMIT 1`);
    const u = P.mbTeacher ?? P.gvcn ?? loadPrincipal(get(`SELECT ur.user_id AS id FROM user_roles ur JOIN users u ON u.id = ur.user_id WHERE ur.status = 'active' AND u.status = 'active' ORDER BY u.id LIMIT 1`).id);
    chay('DELETE FROM viec_xu_ly WHERE id = ?', v.hv);
    chay(`INSERT INTO viec_xu_ly (id, student_id, trang_thai, phu_trach_id, tao_luc) VALUES (?, ?, 'xong', ?, ?)`, v.hv, v.hv, u.userId, utc(addDays(nayVn, -9), '08:00'));
    const xem = () => { xoaNho(); return duocGiaoViPham(u, v.hv); };
    const don = () => { chay('UPDATE discipline_measures SET created_by = (SELECT MAX(id) FROM users) WHERE student_id = ?', v.hv); chay('UPDATE violations SET ghi_nhan_boi = NULL, ghi_nhan_luc = NULL WHERE student_id = ?', v.hv); };
    don(); bang(xem(), false, 'chưa làm gì');
    for (const [ten, dat] of [
      ['Chỉ ghi nhận', (luc: string) => chay('UPDATE violations SET ghi_nhan_boi = ?, ghi_nhan_luc = ? WHERE id = ?', u.userId, luc, v.id)],
      ['Lần xử lý', (luc: string) => chay(`INSERT INTO discipline_measures (student_id, kind, status, created_at, created_by) VALUES (?, 'report_1', 'done', ?, ?)`, v.hv, luc, u.userId)],
    ] as const) for (const [ngay, gio, duoc] of [[-7, '00:30', true], [-7, '06:59', true], [-8, '23:30', false], [0, '00:01', true]] as const) {
      don(); dat(utc(addDays(nayVn, ngay), gio));
      bang(xem(), duoc, `${ten} lúc ${gio} ngày ${ngay}`);
    }
  }));

  /* ------------------------------------------------------------------ Mục 5 · đổi GV trong ngày rồi đổi tiếp */
  console.log('\nĐỢT 24a — mục 5: đổi GV "Ngay hôm nay" rồi đổi tiếp, việc Nhận thông tin theo người đang dạy');
  const pc: any = await import('../classes/phanCongGv.ts');
  const lpb: any = await import('../classes/lienPhongBan.ts');
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const QL = P.mbManager;
  /** Lớp + ô môn có GV, và ba người khác của chi nhánh nhận được ô đó. */
  const oDoi = () => {
    const o = get(`SELECT ta.class_id AS lop, ta.skill AS mon, ta.user_id AS a, c.branch_id AS cn FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id JOIN branches b ON b.id = c.branch_id
      WHERE b.code = 'MB' AND c.status = 'active' AND ta.status = 'active' AND ta.skill = 'listening' AND NOT EXISTS (SELECT 1 FROM doi_phan_cong d WHERE d.class_id = c.id)
        AND NOT EXISTS (SELECT 1 FROM sos_cases k JOIN enrollments e ON e.student_id = k.student_id WHERE e.class_id = c.id)
        AND (SELECT COUNT(*) FROM teacher_assignments t2 WHERE t2.class_id = c.id AND t2.skill = 'listening' AND t2.status = 'active') = 1 ORDER BY c.id LIMIT 1`);
    assert(o, 'seed: cần lớp MB có GV Listening');
    const khac = all(`SELECT DISTINCT ur.user_id AS u FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id WHERE r.key = 'teacher' AND ur.status = 'active' AND u.status = 'active'
      AND ur.branch_id = ? AND ur.user_id != ? ORDER BY ur.user_id LIMIT 3`, o.cn, o.a).map((r) => r.u as number);
    assert(khac.length === 3, 'seed: cần ba GV khác');
    const slots = (u: number) => all(`SELECT user_id, skill, is_core FROM teacher_assignments WHERE class_id = ? AND status = 'active'`, o.lop).map((r) => ({ userId: r.skill === o.mon ? u : r.user_id, skill: r.skill, isCore: r.is_core === 1 }));
    const sang = (u: number, giao?: boolean) => { const r = pc.luuPhanCong(QL, { lop: [{ classId: o.lop, slots: slots(u), ...(giao === undefined ? {} : { banGiao: { [o.mon]: giao } }) }] }); xoaNho(); return r; };
    const viec = () => all(`SELECT * FROM viec_nhan_tin WHERE class_id = ? AND loai = 'doi_gv' ORDER BY id`, o.lop);
    const ten = (u: number) => get('SELECT full_name AS n FROM users WHERE id = ?', u).n as string;
    /** Bảng panel: "cũ → mới" mỗi dòng, `✕` khi dòng đã huỷ. */
    const bangPanel = (id: number) => { xoaNho(); return lpb.xemNhanTin(P.admin, id).doi.map((x: any) => `${x.gvCu} → ${x.gvMoi}${x.trangThai === 'huy' ? ' ✕' : ''}`); };
    const chinh = (id: number) => get(`SELECT * FROM tasks WHERE tuyen_loai = 'doi_gv' AND tuyen_khoa = ?`, id);
    const capNhat = (id: number) => all(`SELECT body FROM notifications WHERE dedup_key LIKE ? ORDER BY id`, `nt:${id}:%`).map((x) => x.body as string);
    const chuong = (r: any) => all(`SELECT title FROM notifications WHERE dedup_key = ?`, `doi-gv:${r.lo}`).filter((x) => /Chuyển lớp · Đổi GV/.test(x.title)).length;
    const xacNhan = (id: number) => { lpb.xacNhanNhanTin(P.admin, id); xoaNho(); };
    return { ...o, b: khac[0], c: khac[1], sang, viec, ten, bangPanel, chinh, capNhat, chuong, xacNhan };
  };

  check('D24a-5a · A → B rồi về A bằng tay, không giao việc: việc A → B tự đóng, việc chính Dừng hẳn, chuông gỡ; Hoàn tác lần đổi về → mở lại đủ. Đổi về có tích (Đợt 25b b2: mỗi lớp một việc mở): vẫn việc đó, thêm dòng B → A', () => {
    for (const giao of [false, true]) thu(() => {
      const o = oDoi();
      const r1 = o.sang(o.b); const v = o.viec()[0];
      const chuong1 = o.chuong(r1);
      bang([v.trang_thai, chuong1], ['mo', 1], 'đổi A → B');
      const r2 = o.sang(o.a, giao);
      if (giao) bang([o.viec().map((x: any) => x.trang_thai), o.bangPanel(v.id), o.chinh(v.id).progress !== 'stopped'], [['mo'], [`${o.ten(o.a)} → ${o.ten(o.b)} ✕`, `${o.ten(o.b)} → ${o.ten(o.a)}`], true], 'có tích: đổi về A');
      else {
        bang([o.viec()[0].trang_thai, o.viec()[0].bo_ly_do, o.chinh(v.id).progress, o.chuong(r1)], ['bo', 'het_doi', 'stopped', 0], 'đổi về A');
        bang([o.viec().length, o.bangPanel(v.id)], [1, [`${o.ten(o.a)} → ${o.ten(o.b)} ✕`]], 'không việc mới, panel vẫn đủ nội dung');
      }
      pc.hoanTacLuu(QL, { lo: r2.lo }); xoaNho();
      bang([o.viec()[0].trang_thai, o.chinh(v.id).progress !== 'stopped', o.chuong(r1), o.bangPanel(v.id)], ['mo', true, 1, [`${o.ten(o.a)} → ${o.ten(o.b)}`]], `${giao}: Hoàn tác`);
    });
  });

  check('D24a-5b · A → B → C trong ngày, không tích: việc đang mở ghi A → C (panel, mô tả việc chính); về A thì đóng; Hoàn tác từng bước đúng người. Có tích: việc đang mở thêm dòng B → C', () => {
    thu(() => {
      const o = oDoi(); o.sang(o.b); const v = o.viec()[0];
      const r2 = o.sang(o.c, false);
      bang([o.viec().length, o.viec()[0].trang_thai, o.bangPanel(v.id)], [1, 'mo', [`${o.ten(o.a)} → ${o.ten(o.c)}`]], 'sang C');
      assert(o.chinh(v.id).note.includes(`${o.ten(o.a)} → ${o.ten(o.c)} ·`) && !o.chinh(v.id).note.includes(o.ten(o.b)), `mô tả việc chính: ${o.chinh(v.id).note}`);
      const r3 = o.sang(o.a, false);
      bang([o.viec()[0].trang_thai, o.chinh(v.id).progress], ['bo', 'stopped'], 'C về A');
      pc.hoanTacLuu(QL, { lo: r3.lo }); xoaNho();
      bang([o.viec()[0].trang_thai, o.bangPanel(v.id)], ['mo', [`${o.ten(o.a)} → ${o.ten(o.c)}`]], 'Hoàn tác về C');
      pc.hoanTacLuu(QL, { lo: r2.lo }); xoaNho();
      bang([o.viec()[0].trang_thai, o.bangPanel(v.id)], ['mo', [`${o.ten(o.a)} → ${o.ten(o.b)}`]], 'Hoàn tác về B');
      assert(o.chinh(v.id).note.includes(`${o.ten(o.a)} → ${o.ten(o.b)} ·`), `mô tả sau Hoàn tác: ${o.chinh(v.id).note}`);
    });
    thu(() => {
      const o = oDoi(); o.sang(o.b); o.sang(o.a, false); o.sang(o.c, true);   // Đợt 25b b2: việc đã tự đóng không mở lại khi lưu
      bang([o.viec().map((x: any) => x.trang_thai), o.bangPanel(o.viec()[1].id)], [['bo', 'mo'], [`${o.ten(o.a)} → ${o.ten(o.c)}`]], 'A → B → A → C');
    });
    thu(() => {
      const o = oDoi(); o.sang(o.b); o.sang(o.c, true);
      bang([o.viec().map((x: any) => x.trang_thai), o.bangPanel(o.viec()[0].id)], [['mo'], [`${o.ten(o.a)} → ${o.ten(o.b)}`, `${o.ten(o.b)} → ${o.ten(o.c)}`]], 'có tích');
    });
  });

  check('D24a-5c · BPXL đã xác nhận rồi mới đổi về / sang C trong ngày: việc giữ xong, một tin "Cập nhật"; có tích thì đã có việc riêng, không thêm tin; Hoàn tác báo lại đúng người', () => {
    for (const giao of [false, true]) thu(() => {
      const o = oDoi(); o.sang(o.b); const v = o.viec()[0]; o.xacNhan(v.id);
      const r = o.sang(o.a, giao);
      bang([o.viec()[0].trang_thai, o.capNhat(v.id).length, o.bangPanel(v.id)], ['xong', giao ? 0 : 1, [`${o.ten(o.a)} → ${o.ten(o.b)} ✕`]], `${giao}: về A`);
      if (!giao) assert(/lịch đổi GV đã huỷ/.test(o.capNhat(v.id)[0]), o.capNhat(v.id)[0]);
      pc.hoanTacLuu(QL, { lo: r.lo }); xoaNho();
      bang([o.viec()[0].trang_thai, o.bangPanel(v.id)], ['xong', [`${o.ten(o.a)} → ${o.ten(o.b)}`]], `${giao}: Hoàn tác`);
    });
    thu(() => {
      const o = oDoi(); o.sang(o.b); const v = o.viec()[0]; o.xacNhan(v.id);
      o.sang(o.c);
      bang([o.viec().length, o.viec()[0].trang_thai, o.capNhat(v.id).length], [1, 'xong', 1], 'sang C');
      assert(o.capNhat(v.id)[0].includes(`${o.ten(o.a)} → ${o.ten(o.c)}`), o.capNhat(v.id)[0]);
    });
  });

  check('D24a-5d · khác ngày: việc A → B còn mở mà hôm sau về A → tự đóng; việc đã xác nhận hôm trước giữ nguyên A → B, không tin; ô khác của lớp không bị đụng', () => {
    const lui = (o: any) => { chay(`UPDATE doi_phan_cong SET hieu_luc = ?, ap_luc = ?, tao_luc = ? WHERE class_id = ?`, HQ, utc(HQ, '08:00'), utc(HQ, '08:00'), o.lop); chay('UPDATE viec_nhan_tin_dong SET mau = ? WHERE viec_id IN (SELECT id FROM viec_nhan_tin WHERE class_id = ?)', HQ, o.lop); xoaNho(); };
    thu(() => {
      const o = oDoi(); o.sang(o.b); lui(o); const v = o.viec()[0];
      const r = o.sang(o.a, false);
      bang([o.viec()[0].trang_thai, o.chinh(v.id).progress], ['bo', 'stopped'], 'còn mở');
      pc.hoanTacLuu(QL, { lo: r.lo }); xoaNho();
      bang(o.viec()[0].trang_thai, 'mo', 'Hoàn tác');
    });
    thu(() => {
      const o = oDoi(); o.sang(o.b); const v = o.viec()[0]; o.xacNhan(v.id); lui(o);
      o.sang(o.a, false);
      bang([o.viec()[0].trang_thai, o.capNhat(v.id).length, o.bangPanel(v.id)], ['xong', 0, [`${o.ten(o.a)} → ${o.ten(o.b)}`]], 'đã xác nhận');
    });
  });

  /* ------------------------------------------------------------------ Mục 8 · Báo cáo PH: phần nào đổi người, ai giữ phần nào */
  console.log('\nĐỢT 24a — mục 8: hộp đổi người ghi các phần, dải GV cũ ghi đúng người từng phần');
  const ghiDe: any = await import('../worklist/ghiDe.ts');
  const bcPh: any = await import('../classes/baoCaoPh.ts');
  const daiLop: any = await import('../classes/daiChuyenLop.ts');
  const { dichMau } = await import('../../../shared/i18n/index.ts');
  const chuTre: any = await import('../../../shared/i18n/chuTre.ts');
  const { readFileSync } = await import('node:fs');
  /** Lớp FT mà một GV giữ đúng W1 và W2, không giữ phần nào khác. */
  const lopW = () => get(`SELECT c.id AS lop, ta.user_id AS a FROM classes c JOIN branches b ON b.id = c.branch_id JOIN teacher_assignments ta ON ta.class_id = c.id AND ta.status = 'active'
    WHERE b.code = 'MB' AND c.status = 'active' AND c.kind = 'FT' GROUP BY c.id, ta.user_id HAVING group_concat(COALESCE(ta.skill, 'gvcn'), ',') IN ('writing1,writing2', 'writing2,writing1') ORDER BY c.id LIMIT 1`);

  check('D24a-8a · hộp đổi người Báo cáo PH ghi đúng các phần đổi theo (cùng bộ với các cột đổi tên); GV một phần chỉ ghi phần đó; việc khác giữ tiêu đề; bản Anh', () => thu(() => {
    const { lop, a } = lopW();
    const trang = () => { xoaNho(); return bcPh.trangBaoCaoPh(QL, lop); };
    const t0 = trang(), hop = (u: number) => { xoaNho(); return ghiDe.xemHopGhiDe(QL, 'bc_ph', `bc-ph:${u}:${lop}:${t0.dot}`).tieuDe; };
    bang(hop(a), 'Viết Báo cáo PH · W1 · W2', 'GV giữ W1 và W2');
    const s = t0.phan.find((x: any) => x.khoa === 'speaking').gv[0].id;
    bang(hop(s), 'Viết Báo cáo PH · S', 'GV một phần');
    const g = t0.phan.find((x: any) => x.khoa === 'chung').gv[0].id;
    bang(hop(g), `Viết Báo cáo PH · ${t0.phan.filter((x: any) => x.gv.some((y: any) => y.id === g)).map((x: any) => x.ngan).join(' · ')}`, 'GVCN');
    const r = ghiDe.doiGhiDe(QL, 'bc_ph', { khoa: `bc-ph:${a}:${lop}:${t0.dot}`, userId: g, phuTrachCu: null });
    const doi = trang().phan.filter((x: any, i: number) => JSON.stringify(x.nguoi) !== JSON.stringify(t0.phan[i].nguoi)).map((x: any) => x.ngan).join(' · ');
    bang(doi, 'W1 · W2', 'các cột đổi người = phần ghi trong hộp');
    const cuaG = `Viết Báo cáo PH · ${trang().phan.filter((x: any) => x.gv.some((y: any) => y.id === g)).map((x: any) => x.ngan).join(' · ')}`;
    bang([r.tieuDe, hop(g), hop(a)], [cuaG, cuaG, 'Viết Báo cáo PH'], 'người mới giữ thêm W1, W2; người cũ hết phần');
    bang(ghiDe.xemHopGhiDe(QL, 'bc_ph_qh', `bc-ph-qh:${lop}:${t0.dot}`).tieuDe, 'Báo cáo PH quá hạn', 'việc khác');
    bang([dichMau('en', 'Viết Báo cáo PH · W1 · W2'), dichMau('en', 'Viết Báo cáo PH · Chung · L')], ['Write the parent report · W1 · W2', 'Write the parent report · General · L'], 'bản Anh');
  }));

  check('D24a-8b · dải "Chỉ xem" của GV cũ: W1 giao B, W2 giao C thì ghi hai người; cùng một người thì gộp; đổi tiếp cùng phần lấy lần cuối', () => {
    const doc = (a: number, lop: number) => { xoaNho(); const x = daiLop.daiLop(loadPrincipal(a), lop, { pr: { phase: 'running', finalWeekStart: null, startWeekStart: null, totalWeeks: 8 }, ft: true, ct: 'FT' }).xemTam;
      return x.giao.map((g: any) => `${g.monNgan.join(', ')} → ${g.id}`); };
    const dung = (b: number, c: number) => {
      const { lop, a } = lopW();
      const slots = all(`SELECT user_id, skill, is_core FROM teacher_assignments WHERE class_id = ? AND status = 'active'`, lop)
        .map((r) => ({ userId: r.skill === 'writing1' ? b : r.skill === 'writing2' ? c : r.user_id, skill: r.skill, isCore: !!r.is_core }));
      pc.luuPhanCong(QL, { lop: [{ classId: lop, slots }] });
      return { lop, a };
    };
    const khac = () => all(`SELECT DISTINCT ta.user_id AS u FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id WHERE c.branch_id = (SELECT branch_id FROM classes WHERE id = ?) AND ta.status = 'active' AND ta.user_id != ? ORDER BY 1`, lopW().lop, lopW().a).map((r) => r.u as number);
    thu(() => { const [b, c] = khac(), o = dung(b, c); bang(doc(o.a, o.lop), [`W1 → ${b}`, `W2 → ${c}`], 'hai người'); });
    thu(() => {
      const [b, c] = khac(), o = dung(b, c);
      const doi = (u: number) => { xoaNho(); pc.luuPhanCong(QL, { lop: [{ classId: o.lop, slots: all(`SELECT user_id, skill, is_core FROM teacher_assignments WHERE class_id = ? AND status = 'active'`, o.lop)
        .map((r) => ({ userId: r.skill === 'writing1' ? u : r.user_id, skill: r.skill, isCore: !!r.is_core })) }] }); };
      doi(o.a); doi(c);
      bang(doc(o.a, o.lop), [`W1, W2 → ${c}`], 'W1 về lại rồi giao C');
    });
    thu(() => { const [b] = khac(), o = dung(b, b); bang(doc(o.a, o.lop), [`W1, W2 → ${b}`], 'một người'); });
  });

  /* ------------------------------------------------------------------ Mục 1 (chữ) · trễ trong ngày không ghi "0 ngày" */
  check('D24a-1g · trễ trong ngày (0 ngày): "Làm muộn", "Chưa làm · quá hạn", cột Trễ "< 1 ngày"; từ 1 ngày như cũ; ba màn dùng chung; bản Anh', () => {
    bang([chuTre.chuLamMuon(0), chuTre.chuChuaLam(0), chuTre.chuTre(0)], ['Làm muộn', 'Chưa làm · quá hạn', '< 1 ngày'], '0 ngày');
    bang([chuTre.chuLamMuon(null), chuTre.chuLamMuon(2), chuTre.chuChuaLam(3), chuTre.chuTre(1)], ['Làm muộn', 'Làm muộn 2 ngày', 'Chưa làm · quá 3 ngày', '1 ngày'], 'từ 1 ngày');
    bang([dichMau('en', 'Chưa làm · quá hạn'), dichMau('en', '< 1 ngày')], ['Not done · overdue', '< 1 day'], 'bản Anh');
    for (const [tep, ham] of [['phanTich/BangVanHanh.tsx', 'chuTre('], ['../ui/BangLuotPanel.tsx', 'chuLamMuon('], ['phanTich/xuatV2.ts', 'chuChuaLam(']] as const) {
      const ma = readFileSync(`web/src/modules/${tep}`, 'utf8');
      assert(ma.includes(ham) && !/Làm muộn \{n\} ngày|quá \{n\} ngày/.test(ma), `${tep} chưa dùng ${ham})`);
    }
  });

  /* ------------------------------------------------------------------ N401 ② · điểm vào tháng thi thật của từng kỹ năng */
  console.log('\nĐỢT 24a — N401 ②: Báo cáo PH tháng lấy điểm theo tháng thi thật của kỹ năng');
  check('D24a-9 · MT thi cuối tháng, S thi tháng sau: S vào báo cáo tháng sau, kỹ năng khác giữ tháng; mỗi điểm đúng một tháng; tháng sau có MT mới thì lấy bài thi sau; chữ và điểm sửa tay đã lưu không đổi', () => thu(() => {
    const tuanCuoi = (nam: number, thang: number) => get('SELECT id, week_start AS ws FROM report_periods WHERE year = ? AND month = ? ORDER BY week_start DESC LIMIT 1', nam, thang);
    const tuanDau = (nam: number, thang: number) => get('SELECT id, week_start AS ws FROM report_periods WHERE year = ? AND month = ? ORDER BY week_start LIMIT 1', nam, thang);
    const KN = ['listening', 'reading', 'writing1', 'writing2', 'speaking'];
    const luot = get(`SELECT a.id, a.student_id AS hv, a.class_id AS lop, a.attempt_no AS so FROM assessment_attempts a JOIN classes c ON c.id = a.class_id AND c.kind = 'FT'
      WHERE a.kind = 'mock' AND a.status != 'cancelled' AND (SELECT COUNT(*) FROM assessment_scores s WHERE s.attempt_id = a.id AND s.band IS NOT NULL AND s.skill IN (${KN.map((k) => `'${k}'`).join()})) = 5
        AND (SELECT COUNT(DISTINCT k.skill) FROM attempt_skills k WHERE k.attempt_id = a.id) = 4 ORDER BY a.id LIMIT 1`);
    assert(luot, 'seed: cần một lượt Mock đủ 5 điểm');
    const w8 = tuanCuoi(2026, 8), w9 = tuanDau(2026, 9), c = get('SELECT * FROM classes WHERE id = ?', luot.lop);
    chay(`UPDATE assessment_attempts SET status = 'cancelled' WHERE student_id = ? AND id != ?`, luot.hv, luot.id);
    chay('UPDATE assessment_attempts SET planned_period_id = ? WHERE id = ?', w8.id, luot.id);
    const xep = (kn: string, ky: number | null) => chay('UPDATE attempt_skills SET planned_period_id = ? WHERE attempt_id = ? AND skill = ?', ky, luot.id, kn);
    for (const k of ['listening', 'reading', 'writing', 'speaking']) xep(k, w8.id);
    const co = (thang: number) => { xoaNho(); return KN.filter((k) => bcPh.diemGoc(c, d.dotThang(2026, thang), k, [luot.hv]).has(luot.hv)); };
    bang([co(7), co(8), co(9), co(10)], [[], KN, [], []], 'cả lượt trong tháng 8: như nay');
    const luuTruoc = JSON.stringify(all('SELECT * FROM bao_cao_ph'));

    xep('speaking', w9.id);
    bang([co(7), co(8), co(9), co(10)], [[], KN.slice(0, 4), ['speaking'], []], 'S thi tháng 9');
    const s9 = bcPh.diemGoc(c, d.dotThang(2026, 9), 'speaking', [luot.hv]).get(luot.hv);
    bang([s9.luot, s9.tuan], [`MT${luot.so}`, w9.ws], 'ghi đúng lượt, đúng tuần');
    xep('writing', w9.id);
    bang([co(8), co(9)], [['listening', 'reading'], ['writing1', 'writing2', 'speaking']], 'W1, W2 theo tuần thi Writing');
    bang(JSON.stringify(all('SELECT * FROM bao_cao_ph')) === luuTruoc, true, 'bản đã lưu');

    xep('listening', null);
    bang(co(8), ['listening', 'reading'], 'kỹ năng chưa có tuần riêng: theo tuần của lượt');
    chay('DELETE FROM assessment_scores WHERE attempt_id = ? AND skill = ?', luot.id, 'speaking');
    bang([co(8), co(9)], [['listening', 'reading'], ['writing1', 'writing2']], 'S chưa thi: không có điểm ở tháng nào');

    /* đợt thêm: lượt gần nhất có tuần thi ≤ hạn — cùng tuần của kỹ năng */
    const them = (han: string) => KN.filter((k) => bcPh.diemGoc(c, { ma: 'them:0', loai: 'them', mo: '2026-08-01', han }, k, [luot.hv]).has(luot.hv));
    bang([them(w8.ws), them(w9.ws)], [['listening', 'reading'], ['listening', 'reading', 'writing1', 'writing2']], 'đợt thêm');
  }));

  check('D24a-9b · hai lượt trong một tháng: lấy bài thi sau theo tuần thi của kỹ năng, không theo số lượt', () => thu(() => {
    const hai = all(`SELECT a.id, a.student_id AS hv, a.class_id AS lop, a.attempt_no AS so FROM assessment_attempts a JOIN classes c ON c.id = a.class_id AND c.kind = 'FT' JOIN assessment_scores s ON s.attempt_id = a.id AND s.skill = 'speaking' AND s.band IS NOT NULL
      JOIN attempt_skills k ON k.attempt_id = a.id AND k.skill = 'speaking' WHERE a.kind = 'mock' AND a.status != 'cancelled'
        AND a.student_id = (SELECT a2.student_id FROM assessment_attempts a2 JOIN classes c2 ON c2.id = a2.class_id AND c2.kind = 'FT' JOIN assessment_scores s2 ON s2.attempt_id = a2.id AND s2.skill = 'speaking' AND s2.band IS NOT NULL
          JOIN attempt_skills k2 ON k2.attempt_id = a2.id AND k2.skill = 'speaking' WHERE a2.kind = 'mock' AND a2.status != 'cancelled' GROUP BY a2.student_id HAVING COUNT(*) >= 2 ORDER BY 1 LIMIT 1) ORDER BY a.attempt_no LIMIT 2`);
    assert(hai.length === 2, 'seed: cần một HV hai lượt có điểm S');
    const t9 = all('SELECT id FROM report_periods WHERE year = 2026 AND month = 9 ORDER BY week_start').map((x) => x.id), t8 = get('SELECT id FROM report_periods WHERE year = 2026 AND month = 8 ORDER BY week_start LIMIT 1').id;
    chay(`UPDATE assessment_attempts SET status = 'cancelled' WHERE student_id = ? AND id NOT IN (?, ?)`, hai[0].hv, hai[0].id, hai[1].id);
    /* lượt trước: cả lượt tháng 8, S thi cuối tháng 9; lượt sau: đầu tháng 9 */
    chay('UPDATE assessment_attempts SET planned_period_id = ? WHERE id = ?', t8, hai[0].id); chay('UPDATE assessment_attempts SET planned_period_id = ? WHERE id = ?', t9[0], hai[1].id);
    chay(`UPDATE attempt_skills SET planned_period_id = ? WHERE attempt_id = ? AND skill = 'speaking'`, t9.at(-1), hai[0].id);
    chay(`UPDATE attempt_skills SET planned_period_id = ? WHERE attempt_id = ? AND skill = 'speaking'`, t9[0], hai[1].id);
    xoaNho();
    bang(bcPh.diemGoc(get('SELECT * FROM classes WHERE id = ?', hai[0].lop), d.dotThang(2026, 9), 'speaking', [hai[0].hv]).get(hai[0].hv)?.luot, `MT${hai[0].so}`, 'bài S thi sau cùng');
  }));

  check('D24a-5e · lớp có Case đang giữ cho GV cũ: A → B → C trong ngày rồi Hoàn tác từng bước được, dòng giữ Case và chủ Case về đúng như trước mỗi lần đổi', () => {
    const giu = () => all('SELECT loai, viec_id, nguoi_cu, nguoi_moi, han_cu, han_moi, ngay FROM viec_han_lan ORDER BY viec_id, loai, ngay');
    const chu = () => all('SELECT id, owner_user_id FROM sos_cases ORDER BY id');
    let daThu = 0;
    for (const o of all(`SELECT ta.class_id AS lop, ta.skill AS mon, ta.user_id AS a, c.branch_id AS cn FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id
      WHERE c.status = 'active' AND ta.status = 'active' AND ta.is_core = 0 AND EXISTS (SELECT 1 FROM sos_cases k JOIN enrollments e ON e.student_id = k.student_id WHERE e.class_id = c.id AND k.owner_user_id = ta.user_id AND k.status != 'done')
        AND (SELECT COUNT(*) FROM teacher_assignments t2 WHERE t2.class_id = c.id AND t2.skill = ta.skill AND t2.status = 'active') = 1
        AND NOT EXISTS (SELECT 1 FROM teacher_assignments t3 WHERE t3.class_id = c.id AND t3.user_id = ta.user_id AND t3.is_core = 1 AND t3.status = 'active') ORDER BY c.id, ta.skill`)) thu(() => {
      const [b, c] = all(`SELECT DISTINCT ur.user_id AS u FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id WHERE r.key = 'teacher' AND ur.status = 'active' AND u.status = 'active' AND ur.branch_id = ?
        AND NOT EXISTS (SELECT 1 FROM teacher_assignments t WHERE t.class_id = ? AND t.user_id = ur.user_id AND t.status = 'active') ORDER BY 1 LIMIT 2`, o.cn, o.lop).map((r) => r.u as number);
      if (!c) return;
      const sang = (u: number) => { const r = pc.luuPhanCong(P.admin, { lop: [{ classId: o.lop, slots: all(`SELECT user_id, skill, is_core FROM teacher_assignments WHERE class_id = ? AND status = 'active'`, o.lop)
        .map((x) => ({ userId: x.skill === o.mon ? u : x.user_id, skill: x.skill, isCore: x.is_core === 1 })) }] }); xoaNho(); return r.lo; };
      const luc0 = [giu(), chu()], l1 = sang(b), luc1 = [giu(), chu()], l2 = sang(c);
      if (luc1[0].length === luc0[0].length) return;   // đổi GV không giữ Case nào
      daThu += 1;
      pc.hoanTacLuu(P.admin, { lo: l2 }); xoaNho(); bang([giu(), chu()], luc1, `lớp ${o.lop} · Hoàn tác B → C`);
      pc.hoanTacLuu(P.admin, { lo: l1 }); xoaNho(); bang([giu(), chu()], luc0, `lớp ${o.lop} · Hoàn tác A → B`);
    });
    assert(daThu > 0, 'seed: cần một lớp có Case đang giữ khi đổi GV');
  });

  /* ------------------------------------------------------------------ N401 ③ · HV mới tinh không sinh việc Xác nhận cấp bậc */
  console.log('\nĐỢT 24a — N401 ③: HV mới tinh không sinh việc "Xác nhận cấp bậc vi phạm HV cũ"');
  const intake: any = await import('../classes/intake.ts');
  const xl: any = await import('../yThuc/xuLy.ts');
  const T2 = d.mondayOfDate(TODAY) as string;
  const lopMoi = (ma = 'MB FT 101') => get('SELECT id, branch_id AS cn FROM classes WHERE code = ?', ma);
  let soThem = 0;
  const dong = (startWeek?: string) => ({ fullName: `Đ24a thử ${++soThem}`, target: 7, email: `d24a-${soThem}@vi-du.test`, dob: '2010-01-01', ...(startWeek ? { startWeek } : {}) });
  /** Thêm một HV qua đúng đường web; giờ tạo = ngày demo. */
  const themHv = (lop: number, startWeek?: string): number => {
    const r = intake.commitIntake(P.admin, { classId: lop, rows: [dong(startWeek)], idempotencyKey: `d24a-${soThem}` });
    assert(r.added === 1, JSON.stringify(r).slice(0, 300));
    chay('UPDATE students SET created_at = ? WHERE id = ?', `${TODAY}T03:00:00.000Z`, r.studentIds[0]); xoaNho();
    return r.studentIds[0];
  };
  const viecKhai = (cn: number, hv: number) => { xoaNho(); return nv.tinhViecChiNhanh(cn).find((v: any) => v.khoa === nv.khoaViec(`khai_bac_em:${hv}`)); };

  check('D24a-10 · HV mới tinh không có việc; HV đã học / có vi phạm từ trước tuần thêm thì có; HV mới tinh đổi lớp vẫn không có', () => {
    const l = lopMoi();
    thu(() => { const hv = themHv(l.id); bang(!!viecKhai(l.cn, hv), false, 'mới tinh, vào học tuần này'); });
    thu(() => { const hv = themHv(l.id, T2); bang(!!viecKhai(l.cn, hv), false, 'gõ đúng Thứ Hai tuần này'); });
    thu(() => { const hv = themHv(l.id, addDays(T2, 7)); bang(!!viecKhai(l.cn, hv), false, 'vào học tuần sau'); });
    thu(() => { const hv = themHv(l.id, addDays(T2, -7)); bang(!!viecKhai(l.cn, hv), true, 'đã học từ tuần trước'); });
    thu(() => {
      const hv = themHv(l.id), c = get('SELECT id FROM learning_cycles WHERE student_id = ?', hv).id;
      chay('UPDATE learning_cycles SET started_at = ? WHERE id = ?', addDays(T2, -28), c);
      bang(!!viecKhai(l.cn, hv), true, 'lùi ngày bắt đầu lộ trình về trước');
    });
    thu(() => {
      const hv = themHv(l.id), ghi = (ngay: string) => chay(`INSERT INTO violations (student_id, class_id, category, occurred_on, reported_on, description, reported_by, created_at)
        VALUES (?, ?, 'homework', ?, ?, 'Thiếu bài', ?, ?)`, hv, l.id, ngay, TODAY, P.admin.userId, utc(TODAY, '09:00'));
      ghi(TODAY); bang(!!viecKhai(l.cn, hv), false, 'vi phạm ghi sau khi thêm');
      ghi(addDays(T2, -10)); bang(!!viecKhai(l.cn, hv), true, 'vi phạm xảy ra trước tuần thêm');
    });
    thu(() => {
      const hv = themHv(l.id), khac = lopMoi('MB FT 102');
      chay(`UPDATE enrollments SET status = 'transferred', ended_at = ? WHERE student_id = ?`, TODAY, hv);
      chay(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?, ?, 'active', ?, ?)`, hv, khac.id, TODAY, utc(TODAY, '10:00'));
      bang(!!viecKhai(l.cn, hv), false, 'mới tinh rồi đổi lớp');
    });
    /* tuần của giờ VN: tạo 01:00 sáng Thứ Hai (giờ VN) còn là Chủ nhật theo UTC */
    thu(() => { const hv = themHv(l.id, T2); chay('UPDATE students SET created_at = ? WHERE id = ?', utc(T2, '01:00'), hv); bang(!!viecKhai(l.cn, hv), false, 'tạo rạng sáng Thứ Hai'); });
  });

  check('D24a-10b · đã khai: HV đã học từ trước vào sổ việc xong; HV mới tinh GV tự khai thì không vào sổ', () => {
    const l = lopMoi();
    for (const [tuan, mong] of [[addDays(T2, -7), true], [undefined, false]] as const) thu(() => {
      const hv = themHv(l.id, tuan);
      xl.khaiBac(P.admin, hv, { bac: 1 }); chay('UPDATE y_thuc_khai_bac SET khai_luc = ? WHERE student_id = ?', utc(TODAY, '11:00'), hv); xoaNho();
      const x = dx.viecXongCn({ cns: [l.cn], khung: 'ft', tu: addDays(TODAY, -30), cuoi: addDays(TODAY, 30), homNay: TODAY }).get(l.cn).some((v: any) => v.key === `khai_bac_em:${hv}`);
      bang(x, mong, `khai xong, tuần bắt đầu ${tuan ?? 'tuần này'}`);
    });
  });

  check('D24a-10c · hộp "Thêm và giao việc" khớp việc thật: mới tinh không kể Xác nhận cấp bậc; có HV đã học từ trước thì kể đúng người, đúng hạn', () => {
    const l = lopMoi(), TEN = 'Xác nhận cấp bậc vi phạm HV cũ';
    const hop = (rows: any[]) => { xoaNho(); return intake.xemTruocNhap(P.mbManager, { rows, classId: l.id }).viec.filter((v: any) => v.viec === TEN); };
    thu(() => {
      bang(hop([dong(), dong(T2)]), [], 'hai HV mới tinh');
      bang(hop([{ ...dong(addDays(T2, -7)), fullName: '' }, dong()]), [], 'dòng lỗi không được thêm thì không kể');
      const co = hop([dong(), dong(addDays(T2, -7)), dong(addDays(T2, -14))]);
      const that = viecKhai(l.cn, themHv(l.id, addDays(T2, -7)));
      bang(co.map((v: any) => [v.nguoi, v.han]), [[[get('SELECT full_name AS ten FROM users WHERE id = ?', that.nguoi).ten], that.han]], 'người, hạn');
    });
  });
}
