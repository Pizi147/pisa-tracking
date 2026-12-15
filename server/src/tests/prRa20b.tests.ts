/**
 * PR-20b (rà toàn web 16/12 · `docs/superpowers/specs/2026-12-16-ra-toan-web/02-ke-hoach-sua.md`): Công việc — panel.
 *   K2-20 hạn của "Đã thực hiện" đã xong · K2-18 / B3-07 tên việc · chủ SP 17/12: tuyến Chuyển lớp — Bàn giao một bước có bước con, BPXL cùng người một bước.
 */
export async function runPrRa20bTests(t: any) {
  const { check, assert, conn, P } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const ttMod: any = await import('../yThuc/trangThai.ts');
  const { xoaNho, soCauSql, chayTrongRequest } = await import('../platform/nguCanhRequest.ts') as any;
  const fs = await import('node:fs');
  console.log('\nPR-20b · Công việc: panel');

  check('RA20b-1 · K2-18 / B3-07: tên ngắn Xác nhận cấp bậc vi phạm HV cũ · Nhận Case là mục riêng trong Case & phương án', () => {
    assert(d.tenNganViec({ key: 'k', group: 'khai_bac' }) === 'Xác nhận cấp bậc vi phạm HV cũ' && d.mucCuaViec({ key: 'k', group: 'nhan_case' }) === 'nhan-case'
      && d.nhanMucCv('nhan-case') === 'Nhận Case' && d.nhomCuaMucCv('nhan-case') === 'case-hoc-thuat' && !d.HANG_MUC_CV.some(([k]: [string]) => k === 'nhan-case'), 'tên ngắn · mục Nhận Case riêng (chỉ máy sinh)');
  });

  check('RA20b-2 · K2-20: hanThucHienTu — lần đã xong vẫn có hạn từ lúc duyệt; không lúc duyệt → null', () => {
    assert(typeof ttMod.hanThucHienTu('2026-12-10T03:00:00.000Z') === 'string' && ttMod.hanThucHienTu(null) === null, 'hạn');
  });

  check('RA20b-4 · K2-08 (PTA chọn A): demBuocSos số câu HẰNG theo lô — 1 dòng SOS = nhiều dòng; 0 dòng → 0 câu; /my-work chỉ gọi khi có dòng SOS; số = tuyến', () => {
    const ids = (conn.prepare(`SELECT DISTINCT attempt_id AS a FROM sos_coordination_actions ORDER BY attempt_id LIMIT 6`).all() as { a: number }[]).map((r) => r.a);
    assert(ids.length >= 3, `bộ mẫu ít lượt SOS: ${ids.length}`);
    const cau = (x: number[]) => { let n = 0; xoaNho(); chayTrongRequest('GET', () => { const c0 = soCauSql(); tuyen.demBuocSos(x); n = soCauSql() - c0; }); xoaNho(); return n; };
    const mot = cau(ids.slice(0, 1)), nhieu = cau(ids);
    assert(mot === nhieu && mot > 0, `1 dòng ${mot} câu · ${ids.length} dòng ${nhieu} câu`);
    assert(cau([]) === 0, 'không dòng SOS: 0 câu');
    assert(/if \(dongSos\.length\) \{\s*const dem = demBuocSos\(/.test(fs.readFileSync('server/src/worklist/mywork.ts', 'utf8')), '/my-work chỉ gọi demBuocSos khi có dòng SOS');
    const dem = tuyen.demBuocSos(ids); xoaNho();
    for (const a of ids) {
      const t = tuyen.dungTuyen(P.admin, { loai: 'phoi_hop', khoa: String(a) }); xoaNho();
      const d = dem.get(a);
      assert(d && d.xong === t.xong && d.tong === t.tong, `lượt ${a}: dem ${JSON.stringify(d)} · tuyến ${t.xong}/${t.tong}`);
    }
  });

  check('RA20b-3 · chủ SP 17/12: tuyến Chuyển lớp — có bàn giao môn thì "GVCN bàn giao" là MỘT bước, bàn giao chung + từng môn là bước con (cha, trong dải cùng lúc); BPXL cùng người một bước', () => {
    const neo = (conn.prepare(`SELECT MIN(id) AS n FROM lenh_chuyen_lop GROUP BY lop_nguon_id, ngay_ra_lenh`).all() as { n: number }[]).map((r) => r.n);
    xoaNho();
    const ts: any[] = tuyen.dungTuyenLo(P.admin, neo.map((n) => ({ loai: 'chuyen_lop_lo', khoa: String(n) }))); xoaNho();
    let coNhom = 0;
    for (const x of ts) {
      const b: any[] = x.buoc;
      const mon = b.filter((s) => s.khoa.startsWith('ban_giao_mon'));
      const cha = b.find((s) => s.khoa === 'ban_giao_nhom');
      if (mon.length && b.some((s) => s.khoa === 'ban_giao')) {
        coNhom++;
        const con = b.filter((s) => s.cha === 'ban_giao_nhom');
        assert(cha && cha.cungLuc && !cha.cha && cha.ten === 'GVCN bàn giao' && con.length === mon.length + 1 && con.every((s) => s.cungLuc)
          && con.some((s) => s.khoa === 'ban_giao' && s.ten === 'GVCN bàn giao chung') && b.indexOf(cha) < b.indexOf(con[0]), `${x.tieuDe}: ${JSON.stringify(b.map((s) => [s.khoa, s.ten, s.cha]))}`);
        assert(cha.chiTiet === `${con.filter((s) => s.trangThai === 'xong' || s.trangThai === 'bo').length}/${con.length} việc con xong`, `chi tiết: ${cha.chiTiet}`);
      } else assert(!cha, `${x.tieuDe}: không bàn giao môn → không bước nhóm`);
      const nt = b.filter((s) => s.khoa.startsWith('nhan_tin:'));
      const nguoi = nt.map((s) => String(s.nguoi ?? s.khoa));
      assert(new Set(nguoi).size === nguoi.length, `${x.tieuDe}: BPXL trùng người phải gộp: ${JSON.stringify(nt.map((s) => [s.khoa, s.nguoi]))}`);
    }
    assert(ts.length > 0, 'bộ mẫu có tuyến Chuyển lớp');
    if (!coNhom) console.log('    (bộ mẫu chưa có lô có bàn giao môn — phần nhóm chỉ soát không có bước nhóm thừa)');
  });
}
