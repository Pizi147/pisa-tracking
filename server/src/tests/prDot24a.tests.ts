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
}
