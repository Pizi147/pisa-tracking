/**
 * PHÉP KIỂM ĐỢT 33a (`docs/superpowers/specs/2026-12-25-gop-y-buoi-hop/ke-hoach.md` mục 33a): N473 GV thấy việc Trao đổi với PH của HV mình dạy (chỉ xem) ·
 * N471 Test mở đúng tuần, đúng phạm vi theo vai.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot33aTests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays } = t;
  if (!conn) return;
  console.log('\nĐợt 33a (N471, N473) — việc nhỏ cho GV');
  const { studentProfile } = await import('../students/profile.ts');
  const { loadPrincipal, laGvSpeaking } = await import('../permissions.ts');
  const cham: any = await import('../cham/canCham.ts');
  const { mondayOf, ensurePeriod } = await import('../platform/week.ts');
  const { createApp } = await import('../app.ts');
  const { createSession, SESSION_COOKIE } = await import('../auth.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const token = new Map<number, string>();
  const may = createApp().listen(0);
  const goi = async (uid: number, url: string, than?: object) => {
    if (!token.has(uid)) token.set(uid, createSession(uid));
    const r = await fetch(`http://127.0.0.1:${(may.address() as any).port}/api${url}`, { method: than ? 'POST' : 'GET',
      headers: { cookie: `${SESSION_COOKIE}=${token.get(uid)}`, 'content-type': 'application/json' }, ...(than ? { body: JSON.stringify(than) } : {}) });
    return { ma: r.status, d: await r.json().catch(() => null) as any };
  };

  try {
    // ---------------------------------------------------------------- N473
    /* Việc của TVV đang mở, HV đang học ở lớp có GVBM; GV khác cùng chi nhánh không dạy lớp đó. */
    const v = one(`SELECT v.id, v.student_id AS sid, e.class_id AS lop, c.branch_id AS cn, s.consultant_user_id AS tvv,
        (SELECT a.user_id FROM teacher_assignments a WHERE a.class_id = e.class_id AND a.skill IS NOT NULL AND a.status = 'active' ORDER BY a.id LIMIT 1) AS gv
      FROM viec_bao_ph v JOIN students s ON s.id = v.student_id JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' JOIN classes c ON c.id = e.class_id
      WHERE v.trang_thai = 'mo' AND s.status = 'active' AND s.consultant_user_id IS NOT NULL AND v.phu_trach_id IS NULL AND gv IS NOT NULL ORDER BY v.id LIMIT 1`);
    const gvNgoai = v && one(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id AND u.status = 'active'
      WHERE r.key = 'teacher' AND ur.status = 'active' AND ur.branch_id = ? AND ur.user_id NOT IN (SELECT user_id FROM teacher_assignments WHERE class_id = ?) ORDER BY 1 LIMIT 1`, v.cn, v.lop)?.id;
    const baoPh = (uid: number) => {
      xoaNho();
      const viec = (studentProfile(loadPrincipal(uid), v.sid) as any).dauHoSo.viec;
      const loc = (ds: any[]) => ds.filter((x) => String(x.key).startsWith('bao-ph:'));
      return { cua: loc(viec.cuaBan), khac: loc(viec.nguoiKhac) };
    };

    check('33A-1 · GV đang dạy lớp của HV thấy việc Trao đổi với PH ở "người khác", đúng các dòng TVV giữ; TVV vẫn là người giữ', () => {
      assert(v && gvNgoai, 'seed: cần việc Trao đổi với PH mở của HV có TVV, có GVBM, có GV không dạy lớp');
      const gv = baoPh(v.gv), tvv = baoPh(v.tvv);
      assert(tvv.cua.length > 0 && !tvv.khac.length, `TVV: ${JSON.stringify(tvv)}`);
      assert(!gv.cua.length && gv.khac.map((x) => x.key).join() === tvv.cua.map((x) => x.key).join(), `GV: ${JSON.stringify(gv)}`);
    });

    check('33A-2 · GV không dạy lớp của HV: không dòng Trao đổi với PH; "Việc của tôi" của GV không thêm việc này', () => {
      const x = (() => { try { return baoPh(gvNgoai); } catch (e: any) { assert(e.status === 403 || e.status === 404, String(e)); return { cua: [], khac: [] }; } })();
      assert(!x.cua.length && !x.khac.length, JSON.stringify(x));
    });

    await checkAsync('33A-3 · GV mở panel: 200, chỉ xem; ghi kết quả 403; hồ sơ và panel không có Ghi chú riêng của TVV', async () => {
      const DAU = 'GHI-CHU-RIENG-TVV-33A';
      const cu = one('SELECT note FROM students WHERE id = ?', v.sid).note;
      conn.prepare('UPDATE students SET note = ? WHERE id = ?').run(DAU, v.sid);
      try {
        const panel = await goi(v.gv, `/y-thuc/bao-ph/${v.id}`), hoSo = await goi(v.gv, `/students/${v.sid}`), tvv = await goi(v.tvv, `/students/${v.sid}`);
        assert(panel.ma === 200 && panel.d.coTheGhi === false, `panel ${panel.ma} ${panel.d?.coTheGhi}`);
        assert(hoSo.ma === 200 && !JSON.stringify([panel.d, hoSo.d]).includes(DAU), 'lộ Ghi chú riêng của TVV');
        assert(JSON.stringify(tvv.d).includes(DAU), 'TVV phải thấy Ghi chú (phép so có nghĩa)');
        const ghi = await goi(v.gv, '/y-thuc/bao-ph/ghi', { viecIds: [v.id], ketQua: 'da_bao', ghiChu: 'thử', ngay: TODAY });
        assert(ghi.ma === 403, `GV ghi kết quả: ${ghi.ma} ${JSON.stringify(ghi.d)}`);
        assert(one('SELECT trang_thai AS t FROM viec_bao_ph WHERE id = ?', v.id).t === 'mo', 'việc bị đổi');
      } finally { conn.prepare('UPDATE students SET note = ? WHERE id = ?').run(cu, v.sid); }
    });

    // ---------------------------------------------------------------- N471
    const NAY = mondayOf(TODAY), tuanNay = ensurePeriod(TODAY).id, TRUOC = addDays(NAY, -7);
    /* GV chỉ dạy L R W: tài khoản chỉ có vai GV, có phân công môn, không môn nào là S, không có kỹ năng S. */
    const gvThuan = all(`SELECT DISTINCT a.user_id AS id FROM teacher_assignments a JOIN users u ON u.id = a.user_id AND u.status = 'active' WHERE a.status = 'active' ORDER BY 1`)
      .map((r) => loadPrincipal(r.id)).filter((p) => p.roleKeys.every((k) => k === 'teacher'));
    const mon = (p: any) => p.assignments.map((a: any) => a.skill).filter(Boolean);
    const lrw = gvThuan.find((p) => mon(p).length && !mon(p).includes('speaking') && !laGvSpeaking(p, TODAY));
    const s = gvThuan.find((p) => laGvSpeaking(p, TODAY));
    const lich = async (p: any, q = '') => { const r = await goi(p.userId, `/cham/lich-test${q}`); assert(r.ma === 200, `${q}: ${r.ma}`); return r.d; };

    await checkAsync('33A-4 · mở Test từ menu: GV S → tuần này, Tất cả; GV chỉ L R W → tuần trước, Lớp tôi dạy; Head, TVV, CX, Admin, QT → tuần này', async () => {
      assert(s && lrw, 'seed: cần GV Speaking và GV chỉ dạy L R W');
      const a = await lich(s), b = await lich(lrw);
      assert(a.tuan.weekStart === NAY && a.phamVi === 'tat-ca', `GV S: ${a.tuan.weekStart} ${a.phamVi}`);
      assert(b.tuan.weekStart === TRUOC && b.phamVi === 'cua-toi' && b.laTuanNay === false, `GV L R W: ${b.tuan.weekStart} ${b.phamVi}`);
      for (const k of ['manager', 'consultant', 'cx', 'office_admin', 'system_admin']) {
        const uid = one(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id AND u.status = 'active'
          WHERE r.key = ? AND ur.status = 'active' AND NOT EXISTS (SELECT 1 FROM user_roles x WHERE x.user_id = ur.user_id AND x.role_id != ur.role_id) ORDER BY ur.id LIMIT 1`, k)?.id;
        assert(uid, `seed thiếu ${k}`);
        assert((await lich({ userId: uid })).tuan.weekStart === NAY, `${k}: không mở tuần này`);
      }
    });

    await checkAsync('33A-5 · link ghi tuần thắng: chọn tuần này ở lại tuần này; link theo lớp giữ tuần này, phạm vi cũ; phạm vi trên link thắng', async () => {
      assert((await lich(lrw, `?periodId=${tuanNay}`)).tuan.weekStart === NAY, 'GV L R W chọn tuần này bị kéo về tuần trước');
      const lop = lrw!.assignments[0].classId, lopS = s!.assignments[0].classId;
      assert((await lich(lrw, `?classId=${lop}`)).tuan.weekStart === NAY, 'link lớp của GV L R W đổi tuần');
      assert((await lich(s, `?classId=${lopS}`)).phamVi === 'cua-toi', 'link lớp của GV S đổi phạm vi');
      assert((await lich(s, '?phamVi=cua-toi')).phamVi === 'cua-toi', 'phạm vi trên link');
    });

    check('33A-6 · ô "Quá hạn chấm" cùng phạm vi với trang: không gửi phạm vi = gửi đúng phạm vi mặc định của trang', () => {
      for (const p of [s!, lrw!, P.mbManager]) {
        const pv = cham.lichTest(p, tuanNay, null, TODAY).phamVi;
        const o = (x: object) => JSON.stringify(cham.oQuaHanCham(p, x, TODAY));
        assert(o({}) === o({ phamVi: pv }), `${p.userId}: ô quá hạn lệch trang (${pv})`);
      }
    });
  } finally { may.close(); }
}
