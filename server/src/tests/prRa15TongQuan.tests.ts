/**
 * PR-15 (rà toàn web 16/12): Tổng quan — số khớp nhau và khớp trang đích.
 *  · K1-01 / K1-21: ô HV SOS cần chú ý = SOS 2 + SOS 3 của Tình hình (gồm em lớp đã kết thúc / đã chuyển lớp); panel `tong=1` đúng tập đó, URL không mang id.
 *  · K1-02 / K1-03: "Người quá hạn" không lọc theo người xem — hai Head cùng chi nhánh cùng số; dòng mang vai người phụ trách (`kemVai`).
 *  · K1-10: panel Thi tháng này có ngày thi + đơn vị HV · K1-20: panel Chưa chốt bước tiếp = số của ô.
 */
export async function runPrRa15TongQuanTests(t: any) {
  const { check, assert, conn, P } = t;
  const v5 = await import('../worklist/tongQuanV5.ts');
  const bang = await import('../worklist/bangChiNhanh.ts');
  const hv = await import('../worklist/hvCuaToi.ts');
  const bc = await import('../phanTich/baoCao.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { tx, db } = await import('../db.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const fs: any = await import('node:fs'); const path: any = await import('node:path'); const { fileURLToPath } = await import('node:url');
  console.log('\nPR-15 — Tổng quan: số khớp nhau');
  const mb = (conn.prepare(`SELECT id FROM branches WHERE code = 'MB'`).get() as any).id as number;
  const cxId = (conn.prepare(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'cx' AND ur.status = 'active' ORDER BY ur.user_id LIMIT 1`).get() as any)?.id;
  const cx = cxId ? loadPrincipal(cxId) : null;

  check('oSosBangTinhHinh · mọi phạm vi × FT / Lớp thường × chế độ lớp / chi nhánh: panel SOS 2–3 tổng (`tong`) = SOS 2 + SOS 3 của Tình hình, từng mức', () => {
    const ca: [string, any, number | null][] = [['Head MB', P.mbManager, null], ['QT toàn hệ thống', P.admin, null], ['QT · MB', P.admin, mb]];
    if (cx) ca.push(['CX', cx, null], ['CX · MB', cx, mb]);
    for (const [ten, p, cn] of ca) {
      for (const ct of ['ft', 'thuong'] as const) {
        const tq = v5.tongQuanV5(p, { branchId: cn, ct, gon: true });
        const o = bang.sos23ChiNhanh(p, { branchId: tq.branchId, ids: [], tong: ct });
        const muc = (m: number) => o.rows.filter((r: any) => r.sos?.muc === m).length;
        assert(o.n === tq.sos[1] + tq.sos[2], `${ten} ${ct}: panel ${o.n} ≠ Tình hình SOS 2 + 3 = ${tq.sos[1]} + ${tq.sos[2]}`);
        assert(muc(2) === tq.sos[1] && muc(3) === tq.sos[2], `${ten} ${ct}: SOS 2 ${muc(2)}/${tq.sos[1]} · SOS 3 ${muc(3)}/${tq.sos[2]}`);
      }
    }
  });

  check('gvQuaHanCungSoMoiHead · hai Head cùng chi nhánh thấy cùng "Người quá hạn" (người · việc), kể cả việc học thuật của chính Head đang xem', () => {
    const qh = (p: any) => d.quaHanCuaGv(myWork(p, { branchId: mb, nguoi: 'tat-ca', tachCuaToi: true }).dong!) as any[];
    const goc = qh(P.mbManager);
    const gv = goc.find((r) => r.ownerId && r.ownerId !== P.mbManager.userId && ['cham-diem', 'case-hoc-thuat'].includes(d.nhomCuaViec(r)));
    assert(gv, 'bộ demo cần việc chấm / Case quá hạn của một GV MB');
    const tom = (ds: any[]) => `${new Set(ds.map((x) => x.ownerId)).size} người · ${ds.length} việc · ${ds.map((x) => x.key).sort().join(',').length}`;
    let a = '', b = '';
    try {
      tx(() => {
        /* GV đó kiêm Head MB (như Head 60 dạy lớp): trước PR-15 việc của chính họ bị bỏ khỏi số của họ → lệch Head kia. */
        db().prepare(`INSERT INTO user_roles (user_id, role_id, branch_id, status, created_at) VALUES (?, (SELECT id FROM roles WHERE key = 'manager'), ?, 'active', '2099-01-01T00:00:00.000Z')`).run(gv.ownerId, mb);
        xoaNho();
        a = tom(qh(loadPrincipal(P.mbManager.userId)));
        b = tom(qh(loadPrincipal(gv.ownerId)));
        throw new Error('tra-lai');
      });
    } catch (e: any) { if (e.message !== 'tra-lai') throw e; }
    xoaNho();
    assert(a && a === b, `Head ${P.mbManager.userId}: ${a} ≠ Head ${gv.ownerId}: ${b}`);
  });

  check('K1-02 · "Người quá hạn": dòng có vai người phụ trách khi xin `kemVai` (không xin thì không gửi); nhãn vai ngắn, GV trước', () => {
    const co = myWork(P.mbManager, { branchId: mb, nguoi: 'tat-ca', tachCuaToi: true, kemVai: true }).dong as any[];
    const khong = myWork(P.mbManager, { branchId: mb, nguoi: 'tat-ca', tachCuaToi: true }).dong as any[];
    assert(co.some((x) => x.ownerVai?.includes('teacher')), 'không dòng nào mang vai GV');
    assert(co.every((x) => x.ownerId === null || x.ownerVai?.length), 'dòng có người phụ trách mà thiếu vai');
    assert(!khong.some((x) => x.ownerVai), 'không xin `kemVai` mà vẫn gửi vai');
    assert(d.nhanVaiNguoi(['consultant', 'teacher']) === 'GV · TVV' && d.nhanVaiNguoi(['cx', 'office_admin', 'scheduler']) === 'CX · Admin' && d.nhanVaiNguoi([]) === null, 'nhãn vai');
  });

  check('K1-10 · panel Thi tháng này: đơn vị HV, mỗi dòng có ngày thi', () => {
    const p = bc.oBaoCao(P.mbManager, { branchId: null, ct: 'ft', tu: '2026-12-07', den: '2026-12-07', o: 'thi-thang-nay' } as any) as any;
    assert(p.unit === 'hoc-vien', `unit ${p.unit}`);
    assert(p.rows.every((r: any) => /^\d{4}-\d{2}-\d{2}$/.test(r.ngayThi)), JSON.stringify(p.rows[0]));
  });

  check('K1-20 · panel Chưa chốt bước tiếp = số ô (cùng chip `cho-buoc-tiep`)', () => {
    for (const p of [cx, P.admin].filter(Boolean)) {
      const o = hv.oChoBuocTiep(p, {});
      assert(o.n === hv.soHocVien(p, {}).dem['cho-buoc-tiep'] && o.rows.length === o.n, `panel ${o.n} ≠ ô`);
    }
  });

  check('PR-15 web · ô SOS đọc `d.sos` + panel `tong=1` (không id trên URL); số % qua `chuDiem`; "Xem hết" lớp mở tại chỗ; đúng hạn hồ sơ GV ghi phạm vi', () => {
    const doc = (f: string) => fs.readFileSync(path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..'), f), 'utf8') as string;
    const tq = doc('web/src/modules/worklist/TongQuanVai.tsx');
    assert(/const \[, s2, s3\] = d\.sos;/.test(tq) && /sos23\?\$\{thamSoTq\(d\.branchId, d\.ct\)\}&tong=1/.test(tq) && !/sos23Ids\.join|ids=\$\{ids\.join/.test(tq), 'ô SOS không theo Tình hình / còn gửi id tổng');
    assert(!/t\('GV quá hạn'\)/.test(tq) && /<ChipVai/.test(tq) && /t\('\+ \{n\} lớp'/.test(tq), 'Người quá hạn / + n lớp');
    assert(/chuDiem\(d\.overall, d\.donVi === '%'\)/.test(doc('web/src/ui/SoLieu.tsx')), 'Overall % còn fmtBand thô');
    assert(/phamVi=\{gv\.laChinhMinh \? null/.test(doc('web/src/modules/giaoVien/HoSoGiaoVienPage.tsx')), 'đúng hạn hồ sơ GV không ghi phạm vi');
  });
}
