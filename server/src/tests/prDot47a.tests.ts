/**
 * Đợt 47a (N499, N500, chủ SP 26/12): bỏ hẳn hai việc kiểu "nhắc" — "Nhập điểm MT cũ" (`lich-su:{lớp}`) và "Báo cáo PH quá hạn" (`bc-ph-qh:{lớp}:{đợt}`);
 * vài loại tin cũ trong chuông chỉ để đọc. Mỗi ca ghi trong một giao dịch rồi cuộn lại (`thu`).
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot47aTests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays } = t as any;
  const { xoaNho, soCauSql, trongBoNho }: any = await import('../platform/nguCanhRequest.ts');
  const { getConfig, setConfig }: any = await import('../demoConfig.ts');
  const perm: any = await import('../permissions.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { notify }: any = await import('../platform/audit.ts');
  const tb: any = await import('../platform/thongBao.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const gd: any = await import('../worklist/ghiDe.ts');
  const td: any = await import('../worklist/theoDoiViec.ts');
  const mo: any = await import('../worklist/moViec.ts');
  const vh: any = await import('../worklist/mgmttasks.ts');
  const { vaiDong }: any = await import('../phanTich/vaiNghiaVu.ts');
  const { viecTheoEmCuaLop }: any = await import('../classes/viecTheoEm.ts');
  const bc: any = await import('../classes/baoCaoPh.ts');
  const { viecBaoCaoPhGv }: any = await import('../classes/xuatBaoCaoPh.ts');
  const { mtLichSuChuaNhap }: any = await import('../cham/canCham.ts');
  const dl: any = await import('../cham/diemTheoLuot.ts');
  const att: any = await import('../fasttrack/attempts.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const hd: any = await import('../../../shared/huongDan/index.ts');
  const { napTuDienEn }: any = await import('../../../shared/i18n/tuDien.ts');
  const { dichMau }: any = await import('../../../shared/i18n/index.ts');
  console.log('\nĐỢT 47a — bỏ hai việc kiểu nhắc, tin cũ chỉ để đọc');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const mot = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const chay = (sql: string, ...a: unknown[]) => Number(conn.prepare(sql).run(...a).lastInsertRowid);
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const ma = (fn: () => unknown): number => { try { fn(); return 200; } catch (e: any) { if (e?.status) return e.status; throw e; } };
  const MOC = 'bc_ph_viec_gv_tu', NOW = new Date().toISOString();
  /** Ngày bật Báo cáo PH lùi về đầu năm (đợt tháng 8 của bộ thử thành quá hạn), `ngay` = ngày hôm nay của ca. */
  const thu = (fn: () => void, ngay: string = TODAY) => () => {
    const cu = { moc: getConfig(MOC), ngay: getConfig('demo_date') };
    conn.exec('BEGIN IMMEDIATE');
    try { setConfig(MOC, '2026-01-01'); setConfig('demo_date', ngay); xoaNho(); fn(); }
    finally { conn.exec('ROLLBACK'); setConfig(MOC, cu.moc); setConfig('demo_date', cu.ngay); xoaNho(); }
  };
  const nap = (u: number) => { xoaNho(); return perm.loadPrincipal(u); };
  const viec = (p: any, f: object = {}): any => { xoaNho(); return mw.myWork(p, f); };
  const coXemHet = (p: any) => p.grants.some((g: any) => ['manager', 'system_admin', 'office_admin'].includes(g.roleKey));
  const laBo = (x: any) => /^(lich-su|bc-ph-qh):/.test(x.key) || x.group === 'bc_ph_qua_han' || ['Nhập điểm MT cũ', 'Báo cáo PH quá hạn'].includes(x.tieuDe);
  const cua = (w: any) => [...(w.items ?? []), ...(w.dong ?? [])].flatMap((x: any) => [x, ...(x.con ?? [])]);
  let so = 0;
  const taiKhoan = (role: string, cn: string) => accounts.createAccount(P.admin, { email: `d47a.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d47a', fullName: `Thử D47A ${so}`, roles: [{ role, branches: [cn] }] }).userId as number;
  /** Lớp MB có MT cũ còn ô trống + một ô L / R trống của lượt đó. */
  const lopCu = () => {
    const l = mtLichSuChuaNhap(P.mbManager)[0];
    assert(l, 'bộ thử: cần lớp MB có MT cũ còn ô trống');
    const o = mot(`SELECT a.id AS aid, a.attempt_no AS so, k.skill AS kn FROM assessment_attempts a JOIN attempt_skills k ON k.attempt_id = a.id AND k.required = 1 AND k.sit_status != 'cancelled' AND k.skill IN ('listening', 'reading')
      WHERE a.class_id = ? AND a.lich_su = 1 AND a.kind = 'mock' AND a.status = 'planned' AND NOT EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = a.id AND s.skill = k.skill) ORDER BY a.id LIMIT 1`, l.classId);
    assert(o, 'bộ thử: cần ô L / R trống của MT cũ');
    return { ...l, ...o, khoa: `lich-su:${l.classId}` } as { classId: number; classCode: string; emIds: number[]; aid: number; so: number; kn: string; khoa: string };
  };
  /** Đợt Báo cáo PH đã quá hạn của một lớp MB mà GV còn thiếu. */
  const dotCu = () => {
    const nguoi = all(`SELECT DISTINCT user_id AS u FROM teacher_assignments WHERE status = 'active'`).map((r) => perm.loadPrincipal(r.u));
    const v = viecBaoCaoPhGv(nguoi.map((p: any) => ({ userId: p.userId, assignments: p.assignments, lopCu: p.lopPcHet })), TODAY, '2026-01-01')
      .filter((x: any) => x.han < addDays(TODAY, -7) && mot(`SELECT 1 FROM classes c JOIN branches b ON b.id = c.branch_id AND b.code = 'MB' WHERE c.id = ?`, x.classId))
      .sort((a: any, b: any) => b.han.localeCompare(a.han) || a.classId - b.classId)[0];
    assert(v, 'bộ thử: cần đợt Báo cáo PH quá hạn hơn 7 ngày mà GV chưa viết đủ');
    return v as { userId: number; classId: number; dot: string; han: string };
  };

  check('D47a-1 · hai việc không còn ở mọi vai: Của tôi, Tất cả, lọc theo lớp, việc của HV, Đang theo dõi; số trên trang khớp danh sách', thu(() => {
    const l = lopCu(), b = dotCu(), vai = new Set<string>();
    for (const { id } of all(`SELECT id FROM users WHERE status = 'active' AND deleted_at IS NULL ORDER BY id`)) {
      const p = nap(id);
      for (const k of p.roleKeys) vai.add(k);
      for (const f of [{}, ...(coXemHet(p) ? [{ nguoi: 'tat-ca' }, { nguoi: 'tat-ca', chiLop: l.classId }, { nguoi: 'tat-ca', chiLop: b.classId }] : [])]) {
        const w = viec(p, f), con = cua(w).filter(laBo);
        assert(!con.length, `${p.fullName} ${JSON.stringify(f)}: còn ${con.map((x) => x.key).join(', ')}`);
        assert(!(w.groups ?? []).some((g: any) => g.key === 'bc_ph_qua_han'), `${p.fullName}: còn nhóm Báo cáo PH quá hạn`);
        if (!Object.keys(f).length && w.dong) {
          const n = d.demDongViec(w.dong.filter((x: any) => x.mine), TODAY);
          bang([w.summary.viec, w.summary.viecQuaHan], [n.n, n.quaHan], `${p.fullName}: số trên trang`);
        }
      }
    }
    for (const k of ['teacher', 'manager', 'office_admin', 'system_admin']) assert(vai.has(k), `bộ thử thiếu vai ${k}`);
    const gvcn = mot(`SELECT user_id AS u FROM teacher_assignments WHERE class_id = ? AND is_core = 1 AND status = 'active'`, l.classId).u as number;
    const chu = JSON.stringify(viecTheoEmCuaLop(nap(gvcn), l.classId));
    assert(!/lich-su:|Nhập điểm MT cũ/.test(chu), 'việc theo HV của GVCN còn "Nhập điểm MT cũ"');
  }));

  /* 40 ngày: Công việc thôi hiện việc quá hạn trên 30 ngày (N81, có từ trước) — việc vẫn còn ở nguồn (`kemQuaHan30`, sổ Phân tích) tới khi GV viết xong. */
  for (const [them, f] of [[8, {}], [40, { kemQuaHan30: true }]] as const) {
    check(`D47a-2 · đợt Báo cáo PH quá hạn ${them} ngày: GV còn thiếu vẫn có việc Viết Báo cáo PH; Head không có việc nhắc${them === 8 ? '; Admin vẫn có dòng theo dõi đợt' : ''}`, () => {
      let v: any;
      thu(() => { v = dotCu(); })();
      thu(() => {
        const w = viec(nap(v.userId), f), dong = cua(w).find((x) => x.key === `bc-ph:${v.userId}:${v.classId}:${v.dot}`);
        assert(dong?.mine && dong.group === 'bao_cao_ph' && dong.urgency === 'overdue' && dong.tieuDe === 'Viết Báo cáo PH', `việc của GV: ${JSON.stringify(dong)}`);
        const ql = viec(P.mbManager, { nguoi: 'tat-ca', ...f });
        assert(!cua(ql).some(laBo), 'Head còn việc nhắc');
        assert(cua(ql).some((x) => x.key === dong.key), 'Head không còn thấy việc của GV ở Tất cả');
        if (them === 8) assert(cua(ql).some((x) => x.group === 'bc_ph_dot'), 'mất dòng theo dõi đợt của Admin');
      }, addDays(v.han, them))();
    });
  }

  check('D47a-3 · ô trống MT cũ còn nguyên ở trang Test: dòng nhắc ở Lịch Test, lọc "MT cũ", GVCN và Head nhập lưu được', thu(() => {
    const l = lopCu();
    const gvcn = nap(mot(`SELECT user_id AS u FROM teacher_assignments WHERE class_id = ? AND is_core = 1 AND status = 'active'`, l.classId).u);
    assert(mtLichSuChuaNhap(gvcn, { classIds: [l.classId] })[0]?.emIds.length === l.emIds.length, 'GVCN: dòng "MT cũ chưa nhập" ở Lịch Test');
    for (const p of [gvcn, P.mbManager]) {
      xoaNho();
      const b = dl.bangTheoLuot(p, l.classId, `mt:${l.so}`), hang = (b.ft?.rows ?? []).find((r: any) => r.attemptId === l.aid);
      assert(b.emMtCu.length > 0 && hang?.cells.find((x: any) => x.skill === l.kn)?.canEdit === true, `${p.fullName}: ô MT cũ phải mở và sửa được`);
    }
    xoaNho();
    assert(ma(() => att.saveScore(gvcn, l.aid, l.kn, { band: 6 })) === 200, 'GVCN lưu điểm MT cũ');
    bang(mot('SELECT band FROM assessment_scores WHERE attempt_id = ? AND skill = ?', l.aid, l.kn)?.band, 6, 'điểm đã lưu');
  }));

  check('D47a-4 · người đang được giao tay hai việc: hết việc, hết quyền có nhờ việc đó; người có quyền theo vai không đổi; dữ liệu cũ còn, link cũ không ra lỗi máy chủ', thu(() => {
    const l = lopCu(), b = dotCu(), khoaBc = `bc-ph-qh:${b.classId}:${b.dot}`;
    const xa = taiKhoan('teacher', 'CP'), xem = taiKhoan('teacher', 'CP'), MB = mot(`SELECT id FROM branches WHERE code = 'MB'`).id;
    /* Dòng giao tay từ trước Đợt 47: ghi thẳng như máy chủ cũ đã ghi. */
    const giao = (loai: string, khoa: string, lop: number, nhan: string) => {
      const id = chay(`INSERT INTO viec_khoa (loai, khoa, tao_luc, phu_trach_id, branch_id, giao_boi, giao_luc, nhan, lop_id) VALUES (?,?,?,?,?,?,?,?,?)`, loai, khoa, NOW, xa, MB, P.mbManager.userId, NOW, nhan, lop);
      chay(`INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) VALUES (?, ?, 'phu_trach', NULL, ?, ?, ?)`, loai, id, String(xa), P.mbManager.userId, NOW);
      return id;
    };
    const idMt = giao('mt_cu', l.khoa, l.classId, 'Nhập điểm MT cũ');
    giao('bc_ph_qh', khoaBc, b.classId, 'Báo cáo PH quá hạn');
    chay(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, them_boi, luc) VALUES ('k:mt_cu', ?, ?, ?, ?)`, idMt, xem, P.mbManager.userId, NOW);
    const chup = () => JSON.stringify(['viec_khoa', 'viec_giao_lan', 'viec_theo_doi'].map((x) => all(`SELECT * FROM ${x} ORDER BY rowid`)));
    const truoc = chup();
    const p = nap(xa);
    assert(!cua(viec(p)).some(laBo), 'người được giao còn thấy việc');
    assert(!cua(viec(P.mbManager, { nguoi: 'tat-ca' })).some(laBo), 'Head còn thấy việc đã giao');
    const o = { lich_su: 1, kind: 'mock', id: l.aid };
    for (const [ten, u] of [['người được giao', xa], ['người theo dõi', xem]] as const) {
      const q = nap(u);
      bang([perm.scoreEditPath(q, l.classId, l.kn, o), ma(() => dl.bangTheoLuot(q, l.classId, `mt:${l.so}`)), ma(() => dl.danhSachLuot(q, l.classId)), ma(() => att.saveScore(q, l.aid, l.kn, { band: 5 }))], [null, 403, 403, 403], `${ten}: MT cũ`);
      bang([ma(() => bc.trangBaoCaoPh(q, b.classId, b.dot))], [403], `${ten}: Báo cáo PH`);
      bang(td.nhomTheoDoiViec(q), [], `${ten}: Đang theo dõi`);
      for (const k of [l.khoa, khoaBc]) { xoaNho(); bang(ma(() => mo.moViecTheoKhoa(q, k)), 404, `${ten}: mở link cũ ${k}`); }
    }
    const head = nap(P.mbManager.userId);
    assert(ma(() => bc.trangBaoCaoPh(head, b.classId, b.dot)) === 200 && ma(() => dl.bangTheoLuot(head, l.classId, `mt:${l.so}`)) === 200 && perm.scoreEditPath(head, l.classId, l.kn, o), 'Head: quyền theo vai không đổi');
    for (const k of [l.khoa, khoaBc]) { xoaNho(); bang(ma(() => mo.moViecTheoKhoa(head, k)), 404, `Head: mở link cũ ${k}`); }
    bang([ma(() => gd.doiGhiDe(head, 'mt_cu', { khoa: l.khoa, userId: xem, phuTrachCu: xa })), ma(() => gd.doiGhiDe(head, 'bc_ph_qh', { khoa: khoaBc, userId: xem, phuTrachCu: xa }))], [400, 400], 'giao mới hai việc đã bỏ');
    assert(chup() === truoc, 'dữ liệu cũ bị đổi');
  }));

  check('D47a-5 · việc con tay gắn dòng "Nhập điểm MT cũ" từ trước: người nhận vẫn mở, vẫn làm xong được', thu(() => {
    const l = lopCu(), xa = taiKhoan('teacher', 'CP');
    const lopKb = mot(`SELECT id FROM classes WHERE code = 'MB FT 101'`).id;
    const c = vh.createMgmtTask(P.mbManager, { title: 'Gọi GV cũ xin điểm', chaLoai: 'khoa', chaKhoa: { loai: 'khai_bac', khoa: `khai_bac:${lopKb}` }, assigneeUserId: xa, due: '2026-12-30' });
    chay(`UPDATE viec_khoa SET loai = 'mt_cu', khoa = ?, nhan = 'Nhập điểm MT cũ' WHERE id = (SELECT cha_id FROM tasks WHERE id = ?)`, l.khoa, c.id);
    const p = nap(xa);
    assert(cua(viec(p)).some((x) => x.key === `mgmt:${c.id}`), 'người nhận mất việc con');
    bang(vh.mgmtTaskDetail(p, c.id).chaViec ?? null, null, 'việc chính đã bỏ');
    vh.updateMgmtTask(p, c.id, { progress: 'done' });
    bang(mot('SELECT progress FROM tasks WHERE id = ?', c.id).progress, 'done', 'làm xong');
  }));

  // ---------------------------------------------------------------- Chuông
  const gui = (u: number, o: object) => { notify({ nhom: 'biet', userId: u, kind: 'giao_viec', title: 'Tin thử', dedupKey: `d47a:${++so}`, ...o }); return mot('SELECT MAX(id) AS id FROM notifications').id as number; };
  const bam = (n: any) => d.duongThongBao(n) as string | null;
  /** Tin lúc đọc ở hộp chuông và ở tin mới (`tinMoi`): cùng một kết quả. */
  const doc = (u: number, ids: number[]) => {
    const p = nap(u), hop = tb.thongBaoCua(u, 'tat-ca', p) as any[]; xoaNho();
    const moi = tb.tinChuaDoc(u, [], p).ds as any[];
    return ids.map((id) => {
      const a = hop.find((n) => n.id === id), b = moi.find((n) => n.id === id);
      assert(a, `tin ${id} biến khỏi hộp chuông`);
      if (b) bang(bam(b), bam(a), `tin mới lệch hộp chuông ở "${a.title}"`);
      return bam(a);
    });
  };

  check('D47a-6 · "Bạn thôi {lớp}": còn xem được lớp thì bấm mở lớp, hết xem được thì chỉ để đọc; dòng tin trong DB không đổi', thu(() => {
    const u = taiKhoan('teacher', 'MB'), lop = mot(`SELECT id FROM classes WHERE code = 'MB FT 101'`).id as number, duong = `/hoc-vien/lop/${lop}`;
    const pc = chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,'reading',0,'2026-01-01','active',?)`, u, lop, NOW);
    const id = gui(u, { kind: 'thoi_day', title: 'Bạn thôi MB FT 101 · R', entityType: 'class', entityId: lop, duong });
    bang(doc(u, [id]), [duong], 'còn xem được lớp');
    chay(`UPDATE teacher_assignments SET status = 'ended', effective_to = '2026-02-01' WHERE id = ?`, pc);
    assert(!perm.can(nap(u), d.PERMISSIONS.ATTEMPT_VIEW, { classId: lop }), 'tiền đề: hết xem được lớp');
    bang(doc(u, [id]), [null], 'hết xem được lớp');
    bang(mot('SELECT duong FROM notifications WHERE id = ?', id).duong, duong, 'dòng tin trong DB');
  }));

  check('D47a-7 · tin giao bài chấm của lớp đã kết thúc và tin của hai việc đã bỏ chỉ để đọc; lớp mở lại thì bấm được; tin khác không đổi', thu(() => {
    const u = P.coreTeacher.userId as number, L = lopCu(), lop = L.classId, sid = L.emIds[0];
    const vk = (loai: string, khoa: string) => chay('INSERT INTO viec_khoa (loai, khoa, tao_luc) VALUES (?,?,?)', loai, khoa, NOW);
    const link = (k: string) => `/cong-viec?viec=${encodeURIComponent(k)}`;
    const cham = `score:${lop}|mock|p1|u${u}`, khac = `score:${mot(`SELECT id FROM classes WHERE status = 'active' AND id != ? ORDER BY id LIMIT 1`, lop).id}|mock|p1|u${u}`, qh = `bc-ph-qh:${lop}:2026-08`;
    const iCham = vk('cham', cham), iMt = vk('mt_cu', L.khoa), iQh = vk('bc_ph_qh', qh), viecKhoa = (id: number) => ({ entityType: 'viec_khoa', entityId: id });
    const T = {
      cham: gui(u, { ...viecKhoa(iCham), duong: link(cham) }), chamVe: gui(u, { ...viecKhoa(iCham), duong: '/cong-viec' }), chamEm: gui(u, { entityType: 'student', entityId: sid, duong: link(cham) }),
      mt: gui(u, { ...viecKhoa(iMt), duong: link(L.khoa) }), mtVe: gui(u, { ...viecKhoa(iMt), duong: '/cong-viec' }), qh: gui(u, { ...viecKhoa(iQh), duong: link(qh) }),
    };
    const K = {
      khac: [gui(u, { duong: link(khac) }), link(khac)], bcPh: [gui(u, { duong: link(`bc-ph:${u}:${lop}:2026-08`) }), link(`bc-ph:${u}:${lop}:2026-08`)],
      theoDoi: [gui(u, { duong: '/cong-viec?theo-doi=sos:1' }), '/cong-viec?theo-doi=sos:1'], chung: [gui(u, { duong: '/cong-viec' }), '/cong-viec'], em: [gui(u, { entityType: 'student', entityId: sid }), `/hoc-vien/${sid}`],
    } as Record<string, [number, string]>;
    const chamIds = [T.cham, T.chamVe, T.chamEm], boIds = [T.mt, T.mtVe, T.qh], giuIds = Object.values(K).map((x) => x[0]), giuDuong = Object.values(K).map((x) => x[1]);
    bang([doc(u, chamIds), doc(u, boIds), doc(u, giuIds)], [[link(cham), '/cong-viec', link(cham)], [null, null, null], giuDuong], 'lớp đang mở');
    chay(`UPDATE classes SET status = 'finished' WHERE id = ?`, lop);
    bang([doc(u, chamIds), doc(u, boIds), doc(u, giuIds)], [[null, null, null], [null, null, null], giuDuong], 'lớp đã kết thúc');
    chay(`UPDATE classes SET status = 'active' WHERE id = ?`, lop);
    bang(doc(u, chamIds), [link(cham), '/cong-viec', link(cham)], 'lớp mở lại');
    /* Đã đọc rồi vẫn hiện, vẫn theo cùng luật ở ba tab. */
    chay('UPDATE notifications SET read_at = ?, danh_dau = 1 WHERE id = ?', NOW, T.mt); xoaNho();
    assert(tb.thongBaoCua(u, 'danh-dau', P.coreTeacher).find((n: any) => n.id === T.mt && bam(n) === null), 'tab Đã đánh dấu');
  }));

  check('D47a-8 · đọc chuông: số câu không tăng theo số tin', thu(() => {
    const u = P.coreTeacher.userId as number;
    const dem = () => { const p = nap(u); return trongBoNho(() => { const a = soCauSql(); tb.thongBaoCua(u, 'tat-ca', p); return soCauSql() - a; }) as number; };   // như một request
    const lop = all('SELECT id FROM classes ORDER BY id LIMIT 12').map((r) => r.id as number);
    const them = () => { for (const c of lop) { gui(u, { kind: 'thoi_day', entityType: 'class', entityId: c, duong: `/hoc-vien/lop/${c}` }); gui(u, { duong: `/cong-viec?viec=${encodeURIComponent(`score:${c}|mock|p1|u1`)}` }); } };
    const goc = dem(); them();
    const it = dem(); them();
    assert(it <= goc + 2, `thêm nhiều hơn hai câu (bảng lớp): ${goc} → ${it}`);
    bang(dem(), it, 'số câu');
  }));

  await checkAsync('D47a-9 · hướng dẫn: hết thẻ Báo cáo PH quá hạn, hết lối vào "Công việc › Nhập điểm MT cũ"; bản Anh đủ chữ; nhật ký cũ vẫn có tên', async () => {
    const chu = JSON.stringify(hd.HUONG_DAN);
    assert(!/bc-ph-qua-han|bc_ph_qua_han|Báo cáo PH quá hạn|Công việc › Nhập điểm MT cũ|Dòng <b>Nhập điểm MT cũ/.test(chu), 'còn câu nói về hai việc');
    assert(!hd.MA_VIEC_TACH.includes('mt_cu'), 'còn loại việc riêng mt_cu');
    assert(chu.includes('MT cũ'), 'cách nhập ô trống MT cũ ở trang Test phải còn');
    await napTuDienEn();
    const k = mw.GROUP_META.missing_data.hint;
    assert(!/MT cũ/.test(k) && dichMau('en', k) !== k, `chú thích nhóm: ${k}`);
    bang(d.nhanHanhDongNhatKy('score.lich_su'), 'Nhập điểm MT cũ', 'nhật ký cũ');
  });

  check('D47a-10 · Phân tích: dòng "Báo cáo PH quá hạn" còn trong sổ cũ vẫn tính cho Head, không sang GV', () => {
    bang([vaiDong('viec', 'bc_ph_qua_han', new Set(['Head', 'GV'])), vaiDong('viec', 'bc_ph_qua_han', new Set())], ['Head', 'Head'], 'vai');
  });
}
