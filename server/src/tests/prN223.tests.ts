/**
 * N223 (chủ SP 15/12, mockup `thiet-ke/mockup-n223-trao-doi-ph-2026-12-15.html`): MỖI EM MỘT việc "Trao đổi với PH" đang mở — các hàng mở của em là NỘI DUNG.
 * Câu logic [M] (docs/pta/cau-hoi-logic.md): A4 · C2 · C3 · C4 · D1 · E4 · E5 · F1 · H1 + 3 ca biên (trigger người giữ · Lead chỉ chốt nội dung đầu · bấm đôi).
 */
export async function runPrN223Tests(t: { check: any; assert: any; conn: any; P: any }) {
  const { check, assert, conn } = t;
  console.log('\nN223 — Trao đổi với PH: mỗi em một việc');
  if (!conn) return;
  const { migratePrN223, NHOM_LECH_SQL, TRIGGER_BAO_PH_EM } = await import('../migrate/prN223.ts');
  const { xemViecBaoPh, nguoiGiuBaoPh, boViecBaoPh, khoiPhucViecBaoPh, boHoacKhoiPhucLo, chotLeadBaoPh, khoaNd, noiDungCacEm } = await import('../yThuc/baoPhTvv.ts');
  const { khoangTamDung } = await import('../students/tamDung.ts');
  const { hoanThanhViec, suaKhoiChu } = await import('../worklist/hoanThanh.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const { khoaGopCua } = await import('../../../shared/domain/gopViec.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts') as any;
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const tt = (id: number) => get('SELECT trang_thai t FROM viec_bao_ph WHERE id = ?', id).t;

  /** Em có một việc vi phạm đang mở + 2 nội dung thêm (Báo PH bổ sung — `bao_lai_cua`, không trùng `measure_id`), tạo SAU → "mới". */
  const dung = () => {
    const a = get(`SELECT id, student_id, nguoi_luat, measure_id FROM viec_bao_ph v WHERE trang_thai = 'mo' AND measure_id IS NOT NULL AND phoi_hop_id IS NULL AND tinh_hinh_id IS NULL
      AND NOT EXISTS (SELECT 1 FROM viec_bao_ph o WHERE o.student_id = v.student_id AND o.trang_thai = 'mo' AND o.id != v.id) ORDER BY id LIMIT 1`);
    assert(a, 'seed cần một em có đúng một việc Trao đổi với PH vi phạm đang mở');
    const cot = (conn.prepare('PRAGMA table_info(viec_bao_ph)').all() as any[]).map((c) => c.name).filter((c: string) => c !== 'id').join(', ');
    const ban = () => {
      const id = Number(conn.prepare(`INSERT INTO viec_bao_ph (${cot}) SELECT ${cot.replace('measure_id', 'NULL').replace('tao_luc', "'2099-01-01T00:00:00Z'")} FROM viec_bao_ph WHERE id = ?`).run(a.id).lastInsertRowid);
      conn.prepare('UPDATE viec_bao_ph SET bao_lai_cua = ? WHERE id = ?').run(a.measure_id, id);   // người giữ: trigger chép từ nội dung đầu
      return id;
    };
    const b = ban(), c = ban();
    const tvv = loadPrincipal(nguoiGiuBaoPh(a.student_id, a.nguoi_luat)[0]);
    return { a, b, c, tvv };
  };
  const cuaEm = (p: any, sid: number) => { xoaNho(); return ((myWork(p, {}) as any).items as any[]).filter((x) => x.studentId === sid && x.key.startsWith('bao-ph:')); };

  check('C3 · D1 · H1: /my-work — 3 nội dung của em = MỘT dòng (khoá + viecId = nội dung đầu, "3 nội dung", có "mới") · panel mở từ id nào cũng ra cùng nội dung · gộp lớp × người không theo nguồn', thu(() => {
    const { a, b, c, tvv } = dung();
    const ds = cuaEm(tvv, a.student_id);
    assert(ds.length === 1 && ds[0].key === `bao-ph:${a.id}` && ds[0].viecId === a.id, `một dòng: ${JSON.stringify(ds.map((x) => [x.key, x.viecId]))}`);
    const nd = ds[0].noiDung;
    assert(nd?.so === 3 && nd.ids.join() === [a.id, b, c].join() && nd.moi === true && /3 nội dung/.test(ds[0].phu), `nội dung: ${JSON.stringify(nd)} · ${ds[0].phu}`);
    assert(!('_em' in ds[0]) && !('gopNguon' in ds[0]), 'trường tạm đã xoá');
    const tu = [a.id, b, c].map((id) => xemViecBaoPh(tvv, id).noiDung.map((x) => x.id).join());
    assert(new Set(tu).size === 1 && tu[0] === [a.id, b, c].join(), `D1 panel cùng nội dung: ${tu.join(' | ')}`);
    const the = xemViecBaoPh(tvv, a.id).noiDung;
    assert(!the[0].moi && the[1].moi && the[2].moi && the.every((x) => x.ten && x.han), `thẻ: ${JSON.stringify(the.map((x) => [x.ten, x.moi, x.han]))}`);
    assert(khoaGopCua(ds[0]) === `gop:${khoaGopCua(ds[0])!.split(':')[1]}:bao_ph_yt:${ds[0].classId}:u${ds[0].ownerId ?? 0}|lvi_pham`, `khoá gộp lớp × người × loại (N280 ②): ${khoaGopCua(ds[0])}`);
  }));

  check('E4 · E5 · F1: Xong 2/3 nội dung (một lần gọi) → 2 xong, nội dung thứ ba ở lại việc (không chặn) · nhật ký từng nội dung của người bấm · Hoàn tác đúng lô → mở lại, "mới" hiện lại', thu(() => {
    const { a, b, c, tvv } = dung();
    suaKhoiChu(tvv, 'bao_ph', a.id, { khoi: 'ket_qua', noiDung: 'Đã gọi PH, PH nắm hai nội dung', noiDungCu: '' });
    hoanThanhViec(tvv, 'bao_ph', a.id, { xong: true, cung: [b] });
    assert(tt(a.id) === 'xong' && tt(b) === 'xong' && tt(c) === 'mo', `xong: ${tt(a.id)} ${tt(b)} ${tt(c)}`);
    assert(get(`SELECT COUNT(*) n FROM viec_bao_ph_lan WHERE viec_id IN (?, ?) AND ket_qua = 'da_bao' AND ghi_boi = ?`, a.id, b, tvv.userId).n === 2, 'E4 nhật ký của người bấm');
    const con = cuaEm(tvv, a.student_id);
    assert(con.length === 1 && con[0].viecId === c && !con[0].noiDung, `còn một nội dung: ${JSON.stringify(con.map((x) => [x.viecId, x.noiDung]))}`);
    hoanThanhViec(tvv, 'bao_ph', a.id, { xong: false, cung: [b] });
    assert(tt(a.id) === 'mo' && tt(b) === 'mo', `Hoàn tác: ${tt(a.id)} ${tt(b)}`);
    const lai = cuaEm(tvv, a.student_id);
    assert(lai.length === 1 && lai[0].noiDung?.so === 3 && lai[0].noiDung.moi, `E5 mở lại đủ 3, "mới" hiện lại: ${JSON.stringify(lai.map((x) => x.noiDung))}`);
  }));

  check('Kết quả ở nội dung đầu khi bỏ tích nội dung đầu (`ketQuaTu`) · bấm đôi trả `daCo` (biên)', thu(() => {
    const { a, b, c, tvv } = dung();
    suaKhoiChu(tvv, 'bao_ph', a.id, { khoi: 'ket_qua', noiDung: 'PH nắm nội dung hai và ba', noiDungCu: '' });
    hoanThanhViec(tvv, 'bao_ph', b, { xong: true, cung: [c], ketQuaTu: a.id });
    assert(tt(a.id) === 'mo' && tt(b) === 'xong' && tt(c) === 'xong', `bỏ tích đầu: ${tt(a.id)} ${tt(b)} ${tt(c)}`);
    assert(get(`SELECT ghi_chu g FROM viec_bao_ph_lan WHERE viec_id = ? ORDER BY id DESC LIMIT 1`, c)?.g === 'PH nắm nội dung hai và ba', 'nội dung mang Kết quả của việc');
    const r = hoanThanhViec(tvv, 'bao_ph', b, { xong: true, ketQuaTu: a.id });
    assert(r.daCo === true && r.hoanThanh.xong, `bấm đôi: ${JSON.stringify(r.daCo)}`);
  }));

  check('C4 · E5: "Bỏ n nội dung" một giao dịch — lẫn HV khác → 400, không bỏ gì · bỏ 2 → Hoàn tác đúng lô', thu(() => {
    const { a, b, c, tvv } = dung();
    const khac = get(`SELECT id FROM viec_bao_ph WHERE trang_thai = 'mo' AND student_id != ? LIMIT 1`, a.student_id)?.id;
    const bo = (id: number) => boViecBaoPh(tvv, id, { lyDo: 'other', lyDoKhac: 'PH đã biết qua GVCN' });
    if (khac) {
      let loi = 0; try { boHoacKhoiPhucLo(tvv, a.id, [b, khac], bo); } catch (e: any) { loi = e.status; }
      assert(loi === 400 && tt(a.id) === 'mo' && tt(b) === 'mo', `lẫn HV: ${loi} ${tt(a.id)} ${tt(b)}`);
    }
    boHoacKhoiPhucLo(tvv, a.id, [b], bo);
    assert(tt(a.id) === 'bo' && tt(b) === 'bo' && tt(c) === 'mo', `bỏ 2: ${tt(a.id)} ${tt(b)} ${tt(c)}`);
    boHoacKhoiPhucLo(tvv, a.id, [b], (id) => khoiPhucViecBaoPh(tvv, id));
    assert(tt(a.id) === 'mo' && tt(b) === 'mo', `Hoàn tác lô: ${tt(a.id)} ${tt(b)}`);
  }));

  check('C2: panel lô theo lớp — em nhiều nội dung có thẻ (đủ id, "mới") · em một nội dung vi phạm có mô tả (không cần nguồn TVV) · vi phạm đọc theo lô = như panel lẻ', thu(() => {
    const { a, b, c, tvv } = dung();
    const e2 = get(`SELECT id, student_id FROM viec_bao_ph v WHERE trang_thai = 'mo' AND measure_id IS NOT NULL AND phoi_hop_id IS NULL AND student_id != ?
      AND NOT EXISTS (SELECT 1 FROM viec_bao_ph o WHERE o.student_id = v.student_id AND o.trang_thai = 'mo' AND o.id != v.id) ORDER BY id LIMIT 1`, a.student_id);
    assert(e2, 'seed cần em thứ hai có một việc vi phạm đang mở');
    const sids = [a.student_id, e2.student_id];
    const lo = noiDungCacEm(tvv, sids, '2026-12-15', null, new Set([khoaNd(e2.student_id, 'vi_pham')]));   // N280 ②: khoá HV + loại
    const m = lo.get(khoaNd(a.student_id, 'vi_pham'))!, n = lo.get(khoaNd(e2.student_id, 'vi_pham'))!;
    assert(m?.map((x) => x.id).join() === [a.id, b, c].join() && !m[0].moi && m[1].moi, `em nhiều nội dung: ${JSON.stringify(m?.map((x) => [x.id, x.moi]))}`);
    assert(n?.length === 1 && n[0].id === e2.id && !!n[0].moTa, `em một nội dung vi phạm: ${JSON.stringify(n)}`);
    const le = noiDungCacEm(tvv, [a.student_id], '2026-12-15', khoangTamDung([a.student_id])).get(khoaNd(a.student_id, 'vi_pham'))!;
    assert(JSON.stringify(le.map((x) => x.moTa)) === JSON.stringify(m.map((x) => x.moTa)), `mô tả lô = lẻ: ${JSON.stringify([le.map((x) => x.moTa), m.map((x) => x.moTa)])}`);
    assert(!noiDungCacEm(tvv, [e2.student_id], '2026-12-15', khoangTamDung([e2.student_id])).has(khoaNd(e2.student_id, 'vi_pham')), 'panel lẻ: em một nội dung không thẻ');
  }));

  check('Biên: trigger — nội dung mới chép người giữ của việc · đổi Phụ trách một nội dung lan cả việc · Lead TVV chỉ chốt nội dung đầu', thu(() => {
    const { a, b, c } = dung();
    const u = get(`SELECT id FROM users WHERE status = 'active' AND id NOT IN (SELECT COALESCE(phu_trach_id, 0) FROM viec_bao_ph WHERE id = ?) ORDER BY id LIMIT 1`, a.id).id;
    conn.prepare('UPDATE viec_bao_ph SET phu_trach_id = ?, giao_boi = ?, giao_luc = ? WHERE id = ?').run(u, u, '2026-12-15T00:00:00Z', a.id);
    const pt = (id: number) => get('SELECT phu_trach_id p FROM viec_bao_ph WHERE id = ?', id).p;
    assert(pt(b) === u && pt(c) === u, `lan: ${pt(b)} ${pt(c)}`);
    const cot = (conn.prepare('PRAGMA table_info(viec_bao_ph)').all() as any[]).map((x) => x.name).filter((x: string) => x !== 'id').join(', ');
    const d = Number(conn.prepare(`INSERT INTO viec_bao_ph (${cot}) SELECT ${cot.replace('measure_id', 'NULL').replace('phu_trach_id', 'NULL')} FROM viec_bao_ph WHERE id = ?`).run(c).lastInsertRowid);
    assert(pt(d) === u, `nội dung mới chép người giữ: ${pt(d)}`);
    conn.prepare(`UPDATE viec_bao_ph SET nguoi_luat = NULL WHERE student_id = ?`).run(a.student_id);
    chotLeadBaoPh([d]);
    assert(get('SELECT nguoi_luat n FROM viec_bao_ph WHERE id = ?', d).n == null, 'Lead không chốt riêng nội dung sau');
  }));

  check('A4 · I1: migrate — em lệch người giữ → đồng bộ theo nội dung đầu, báo số em trước → sau · chạy lại không đổi gì · đủ 3 trigger', thu(() => {
    const { a, b } = dung();
    for (const ten of Object.keys(TRIGGER_BAO_PH_EM)) conn.exec(`DROP TRIGGER IF EXISTS ${ten}`);
    const u = get(`SELECT id FROM users WHERE status = 'active' ORDER BY id DESC LIMIT 1`).id;
    conn.prepare('UPDATE viec_bao_ph SET phu_trach_id = ? WHERE id = ?').run(u, b);
    assert(get(NHOM_LECH_SQL).n >= 1, 'có em lệch');
    const a1: string[] = [];
    migratePrN223(conn, a1);
    assert(get(NHOM_LECH_SQL).n === 0 && get('SELECT phu_trach_id p FROM viec_bao_ph WHERE id = ?', b).p === get('SELECT phu_trach_id p FROM viec_bao_ph WHERE id = ?', a.id).p, 'đồng bộ theo nội dung đầu');
    assert(a1.length === 2 && /→ 0/.test(a1[0]), `nhật ký: ${a1.join(' | ')}`);
    assert(Object.keys(TRIGGER_BAO_PH_EM).every((ten) => get(`SELECT 1 c FROM sqlite_master WHERE type = 'trigger' AND name = ?`, ten)), 'đủ trigger');
    const a2: string[] = [];
    migratePrN223(conn, a2);
    assert(a2.length === 0, `chạy lại: ${a2.join(' | ')}`);
  }));
}
