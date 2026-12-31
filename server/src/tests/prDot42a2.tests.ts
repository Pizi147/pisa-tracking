/**
 * PHÉP KIỂM ĐỢT 42a-2 (N479, N493, `docs/superpowers/specs/2026-12-26-sau-v75/42a-case-trong-tuyen.md` Việc 7–9): tuyến SOS chỉ còn Case ở lại Đang theo dõi, người theo dõi
 * Xử lý vi phạm có dòng, danh sách chia năm mục; thẻ xin Kết thúc PA tự rút khi GV xác nhận chạy tiếp. Mỗi phép một giao dịch rồi cuộn lại (`thu`).
 */
export async function runPrDot42a2Tests(t: any) {
  const { check, assert, conn, P, classId, TODAY, addDays } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  console.log('\nĐợt 42a-2 · Đang theo dõi theo mục');
  const attempts: any = await import('../fasttrack/attempts.ts');
  const skillSchedule: any = await import('../fasttrack/skillSchedule.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const ph: any = await import('../yThuc/phoiHop.ts');
  const cb: any = await import('../yThuc/chonBuocSos.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const giao: any = await import('../worklist/giaoViec.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { xoaNho, chayTrongRequest, datNguoiLam, soCauSql }: any = await import('../platform/nguCanhRequest.ts');
  const { chayHenNgay, tx }: any = await import('../db.ts');
  const { tieuChiThu } = await import('../seed/tieuChiThu.ts');
  const { emailThu } = await import('../seed/emailThu.ts');
  const { readFileSync } = await import('node:fs');
  const ma = (f: string) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const loiCua = (fn: () => unknown): any => { try { fn(); return null; } catch (e) { return e; } };
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const TRA_LAI = new Error('trả lại');
  const thu = (fn: () => void) => () => {
    ph.TU_CHON.bat = false; xoaNho();
    try { tx(() => { fn(); throw TRA_LAI; }); } catch (e) { if (e !== TRA_LAI) throw e; } finally { ph.TU_CHON.bat = true; xoaNho(); }
  };
  /** Một lần bấm của `p` như đường ghi thật. */
  const goi = <T,>(p: any, fn: () => T): T => { xoaNho(); try { return chayTrongRequest('POST', () => { datNguoiLam(p.userId); const ra = fn(); chayHenNgay(); return ra; }); } finally { xoaNho(); } };

  // ---------------------------------------------------------------- bộ mẫu T1 (như prDot42a1): một lượt MT dưới kỳ vọng ở L và S, tuyến đã mở, GVCN giữ Case L, GV bộ môn giữ Case S
  const lop = classId('MB FT 101'), KY = week.ensurePeriod('2026-11-02').id as number;
  week.ensurePeriod('2026-11-09');
  const emMoi = (ten: string, khoa: string) => intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: khoa }).studentIds[0] as number;
  const sid = emMoi('Theo dõi theo mục HV', '42a2');
  const MT = all(`SELECT id FROM assessment_attempts WHERE student_id = ? AND kind = 'mock' ORDER BY attempt_no`, sid).slice(-2)[0].id as number;
  const luot = () => one('SELECT * FROM assessment_attempts WHERE id = ?', MT), SO = luot().attempt_no as number;
  const cnLop = one('SELECT branch_id AS b FROM classes WHERE id = ?', lop).b as number;
  const vaiO = (vai: string, cn = cnLop) => one(`SELECT u.id FROM users u JOIN user_roles ur ON ur.user_id = u.id AND ur.status = 'active' JOIN roles r ON r.id = ur.role_id WHERE r.key = ? AND u.status = 'active' AND (ur.branch_id = ? OR ur.branch_id IS NULL)
      AND (SELECT COUNT(*) FROM user_roles x WHERE x.user_id = u.id AND x.status = 'active') = 1 ORDER BY u.id LIMIT 1`, vai, cn)?.id as number;
  const TVV = vaiO('consultant'), BPXL = vaiO('scheduler'), BA = '2026-01-01T00:00:00Z';
  let GDCN = 0;   // seed không có GĐCN ở MB → `t1` dựng một người trong giao dịch thử
  chay('UPDATE students SET consultant_user_id = ? WHERE id = ?', TVV, sid);
  const GVCN = P.coreTeacher, HEAD = P.mbManager;
  chay('UPDATE learning_cycles SET exam_date = NULL, exam_period_id = NULL, exam_month = NULL WHERE id = ?', luot().cycle_id);
  const TAT: Record<string, string> = { L: 'listening', R: 'reading', W1: 'writing1', W2: 'writing2', S: 'speaking' };
  const nhom = (s: string) => d.issuesForTopic(s).filter((i: any) => !d.laKhac(i.code)).slice(0, 2).map((i: any) => i.code);
  const caseCua = (k: string) => one(`SELECT * FROM sos_cases WHERE student_id = ? AND topic = ? ORDER BY id DESC LIMIT 1`, sid, TAT[k]);
  const GVS = () => (all(`SELECT DISTINCT ta.user_id AS u FROM teacher_assignments ta WHERE ta.class_id = ? AND ta.status = 'active' ORDER BY 1`, lop).map((r) => r.u as number)).find((u) => u !== GVCN.userId)!;
  const t1 = (r = 7) => {
    GDCN = Number(chay(`INSERT INTO users (code, email, full_name, status, created_at) VALUES ('42a2-gdcn', 'gdcn.42a2@demo.local', 'GĐCN 42a2', 'active', ?)`, BA).lastInsertRowid);
    chay(`INSERT INTO user_roles (user_id, role_id, branch_id, status, created_at) SELECT ?, id, ?, 'active', ? FROM roles WHERE key = 'branch_director'`, GDCN, cnLop, BA);
    skillSchedule.ensureSkillRows(MT);
    chay(`UPDATE attempt_skills SET planned_period_id = ?, sit_status = 'scheduled', required = 1, absence_move_count = 0, huy_vang = 0, absent_from_no_show = 0, deadline_override = NULL WHERE attempt_id = ?`, KY, MT);
    chay(`UPDATE assessment_attempts SET status = 'planned', lich_su = 0, planned_period_id = ?, deadline_override = NULL, target_at_attempt = ? WHERE id = ?`, KY, 6.5 + d.expectationDelta(SO, attempts.routeCuaLuot(luot())), MT);
    xoaNho();
    for (const [k, band] of [['L', 3], ['R', r], ['W1', 7], ['W2', 7], ['S', 5]] as [string, number][]) {
      attempts.saveScore(HEAD, MT, TAT[k], { ...(k === 'L' || k === 'R' ? { band } : { criteria: tieuChiThu(band) }), nhanXet: `Nhận xét ${k}: làm chậm, sai dạng bài quen thuộc.`, ...(band < 6.5 ? { nhomNguyenNhan: nhom(TAT[k]) } : {}) }, '2026-11-04');
      xoaNho();
    }
    const chon = one(`SELECT id FROM sos_coordination_actions WHERE attempt_id = ? AND kind = 'chon_buoc_sos'`, MT).id as number, x = cb.xemChon(GVCN, chon);
    goi(GVCN, () => cb.moTuyen(GVCN, chon, { updatedAt: x.updatedAt, buoc: x.buoc.map((b: any) => b.kind), bo: [], kyNang: x.kyNang.filter((k: any) => k.trangThai === 'cho').map((k: any) => k.caseId), boKyNang: [] }));
    chay('UPDATE sos_cases SET owner_user_id = ? WHERE id = ?', GVCN.userId, caseCua('L').id);
    chay('UPDATE sos_cases SET owner_user_id = ? WHERE id = ?', GVS(), caseCua('S').id);
    xoaNho();
  };
  /** Mọi bước của tuyến xong từ `n` ngày trước. */
  const xongBuoc = (n: number) => {
    const ngay = addDays(TODAY, -n), luc = `${ngay}T03:00:00.000Z`, cua = '(SELECT id FROM sos_coordination_actions WHERE attempt_id = ?)';
    chay(`INSERT INTO viec_bao_ph_lan (viec_id, ket_qua, ngay, ghi_chu, ghi_boi, ghi_luc) SELECT id, 'da_bao', ?, 'Đã gọi PH', ?, ? FROM viec_bao_ph WHERE trang_thai = 'mo' AND phoi_hop_id IN ${cua}`, ngay, TVV, luc, MT);
    chay(`UPDATE viec_bao_ph_lan SET ngay = ?, ghi_luc = ? WHERE viec_id IN (SELECT id FROM viec_bao_ph WHERE phoi_hop_id IN ${cua})`, ngay, luc, MT);
    chay(`UPDATE viec_bao_ph SET trang_thai = 'xong' WHERE phoi_hop_id IN ${cua}`, MT);
    chay(`UPDATE meeting_phan SET trang_thai = 'xong', xong_luc = ?, xong_boi = ? WHERE phoi_hop_id IN ${cua}`, luc, BPXL, MT);
    chay(`UPDATE meeting_phan SET xong_luc = ? WHERE phan = 'xep_lich' AND phoi_hop_id IN ${cua}`, `${addDays(ngay, -1)}T03:00:00.000Z`, MT);
    chay(`UPDATE sos_coordination_actions SET status = 'done', performed_on = ?, performed_by = ? WHERE attempt_id = ? AND status = 'pending'`, ngay, GVCN.userId, MT);
    chay(`UPDATE sos_coordination_actions SET created_at = ?, updated_at = ?, performed_on = ? WHERE attempt_id = ?`, luc, luc, ngay, MT);
    chay(`UPDATE viec_giao_lan SET luc = ? WHERE loai = 'sos' AND ref_id = ?`, luc, MT);
    chay('UPDATE viec_sos_cha SET xong_luc = ? WHERE attempt_id = ?', luc, MT);
    xoaNho();
  };
  const dongCase = (k: string, ngay: string | null) => { chay('UPDATE sos_cases SET status = ?, closed_at = ? WHERE id = ?', ngay ? 'done' : 'open', ngay && `${ngay}T03:00:00.000Z`, caseCua(k).id); xoaNho(); };
  const nguoi = (x: any) => (typeof x === 'number' ? loadPrincipal(x) : x);
  const theoDoi = (x: any) => { xoaNho(); const p = nguoi(x); return tuyen.voiTuyen(p, giao.viecTheoDoi(p)); };
  const dongSos = (x: any) => theoDoi(x).tuyen.filter((r: any) => r.loai === 'phoi_hop' && r.khoa === String(MT));

  // ---------------------------------------------------------------- Việc 7 · tuyến chỉ còn Case
  check('42a2-7a · hết bước 20 ngày trước, còn Case: Head, GĐCN, TVV, GVCN mỗi người một dòng "chỉ còn Case", không hạn, không đỏ; GV giữ Case S không có dòng; đóng hết Case thì "Vừa xong", 8 ngày sau mất', thu(() => {
    t1();
    const truoc = dongSos(HEAD)[0];
    bang([truoc.chiConCase, truoc.kns, truoc.mt, truoc.sos > 0, truoc.tien.xong, truoc.tien.tong > 0, dongSos(GVCN).length], [undefined, undefined, SO, true, 0, true, 0], 'còn bước');
    xongBuoc(20);
    const AI: [string, any][] = [['Head', HEAD], ['GĐCN', GDCN], ['TVV', TVV], ['GVCN', GVCN]];
    for (const [ten, p] of AI) {
      const ds = dongSos(p);
      bang(ds.map((r: any) => [r.chiConCase, r.kns, r.nguoiGiu.length, r.mt, r.han, r.quaHan, r.ketThuc]), [[true, ['L', 'S'], 2, SO, null, false, false]], ten);
    }
    bang(dongSos(GVS()), [], 'GV giữ Case S');
    dongCase('L', TODAY);
    bang(dongSos(HEAD).map((r: any) => [r.chiConCase, r.kns]), [[true, ['S']]], 'đóng L');
    dongCase('S', TODAY);
    for (const [ten, p] of AI) bang(dongSos(p).map((r: any) => [r.chiConCase, r.ketThuc, r.ketThucLuc]), [[undefined, true, TODAY]], `${ten}, đóng cả hai hôm nay`);
    for (const k of ['L', 'S']) dongCase(k, addDays(TODAY, -8));
    for (const [ten, p] of AI) bang(dongSos(p), [], `${ten}, đóng 8 ngày trước`);
  }));
  check('42a2-7b · BPXL từng xếp lịch họp: tuyến hết bước coi là xong như trước, không nhận kỹ năng, người giữ Case', thu(() => {
    t1(3);   // đủ thấp để có họp CX / GĐCN
    xongBuoc(3);
    const ds = dongSos(BPXL);
    bang(ds.map((r: any) => [r.chiConCase, r.ketThuc]), [[undefined, true]], 'dòng của BPXL');
    assert(!/"(kns|nguoiGiu|chiConCase)"/.test(JSON.stringify(theoDoi(BPXL))), 'BPXL nhận trường của Case');
    xongBuoc(20);
    bang(dongSos(BPXL), [], 'quá 7 ngày');
  }));
  check('42a2-7c · bỏ theo dõi rồi Case đổi: không tự hiện lại; lượt "Thay bởi MTn" không ở "Chỉ còn Case"', thu(() => {
    t1(); xongBuoc(20);
    for (const p of [HEAD, GVCN]) goi(p, () => tuyen.boTheoDoiTuyen(p, { loai: 'phoi_hop', khoa: String(MT) }));
    dongCase('L', TODAY); chay('UPDATE sos_cases SET updated_at = ? WHERE id = ?', new Date().toISOString(), caseCua('S').id);
    bang([dongSos(HEAD), dongSos(GVCN)], [[], []], 'bỏ rồi vẫn hiện');
    bang(dongSos(GDCN).length, 1, 'GĐCN không bỏ');
    chay(`UPDATE viec_sos_cha SET ly_do = 'thay:9' WHERE attempt_id = ?`, MT); xoaNho();
    bang(dongSos(GDCN), [], 'thay bởi MT sau');
  }));

  // ---------------------------------------------------------------- Việc 8 · người theo dõi Xử lý vi phạm có dòng (A9)
  const viPham = (hv: number, boi: any = GVCN) => { chay(`INSERT INTO violations (student_id, class_id, category, occurred_on, reported_on, reported_by, ten, description, created_at) VALUES (?, ?, 'di_muon', ?, ?, ?, 'Đi muộn', 'Đi muộn 15 phút', ?)`,
    hv, lop, TODAY, TODAY, boi.userId ?? boi, `${TODAY}T03:00:00.000Z`); xoaNho(); };
  const nguoiMoi = (vai: string, cn: number | null) => { const id = Number(chay(`INSERT INTO users (code, email, full_name, status, created_at) VALUES (?1, ?1 || '@demo.local', ?1, 'active', ?2)`, `42a2-${vai}-${cn}`, BA).lastInsertRowid);
    chay(`INSERT INTO user_roles (user_id, role_id, branch_id, status, created_at) SELECT ?, id, ?, 'active', ? FROM roles WHERE key = ?`, id, cn, BA, vai); xoaNho(); return id; };
  const dongVp = (x: any, hv = sid) => theoDoi(x).tuyen.filter((r: any) => r.loai === 'vi_pham' && r.studentId === hv);
  check('42a2-8a · HV có vi phạm chờ xử lý: GV bộ môn lớp đang học, TVV, Head, GĐCN mỗi người đúng một dòng; GVCN phụ trách, Head chi nhánh khác, BPXL, Admin không; tự bỏ thì mất', thu(() => {
    const cnKhac = one('SELECT id FROM branches WHERE id != ? ORDER BY id LIMIT 1', cnLop).id as number;
    const GD = nguoiMoi('branch_director', cnLop), AD = nguoiMoi('office_admin', cnLop), HK = nguoiMoi('manager', cnKhac), BP = nguoiMoi('scheduler', cnLop);
    viPham(sid);
    for (const [ten, p, n] of [['GV bộ môn', GVS(), 1], ['TVV', TVV, 1], ['Head', HEAD, 1], ['GĐCN', GD, 1], ['GVCN', GVCN, 0], ['Head chi nhánh khác', HK, 0], ['BPXL', BP, 0], ['Admin', AD, 0]] as [string, any, number][]) {
      const ds = dongVp(p);
      bang([ds.length, ds.every((r: any) => !r.ketThuc && r.viec.includes(`xu_ly:${sid}`))], [n, true], ten);
    }
    goi(nguoi(GVS()), () => giao.boTheoDoi(nguoi(GVS()), 'xu_ly', sid, GVS()));
    bang(dongVp(GVS()), [], 'GV bộ môn tự bỏ ở panel');
  }));
  check('42a2-8b · quét mọi vi phạm còn mở × mọi người: có tên ở ô Theo dõi của panel khi và chỉ khi có đúng một dòng ở danh sách', thu(() => {
    nguoiMoi('branch_director', cnLop); viPham(sid);
    const m = one(`SELECT id FROM discipline_measures WHERE status = 'cho_duyet' LIMIT 1`);
    chay(`UPDATE discipline_measures SET status = 'da_duyet', quyet_luc = ? WHERE id = ?`, TODAY, m.id);   // lần đã duyệt chờ thực hiện (dữ liệu trước N278 ②)
    chay(`UPDATE yeu_cau_duyet SET trang_thai = 'duyet', nguoi_duyet = ?, xu_ly_luc = ? WHERE doi_tuong_loai = 'discipline_measure' AND doi_tuong_id = ? AND trang_thai = 'cho'`, P.admin.userId, `${TODAY}T03:00:00.000Z`, m.id);
    xoaNho();
    const viec: [string, number][] = [...all(`SELECT DISTINCT student_id AS id FROM violations WHERE chi_nhac = 0`).filter((r) => { xoaNho(); return giao.docViec('xu_ly', r.id).mo; }).map((r) => ['xu_ly', r.id] as [string, number]),
      ...all(`SELECT id FROM discipline_measures WHERE status = 'da_duyet'`).map((r) => ['da_thuc_hien', r.id] as [string, number])];
    const ai = all(`SELECT DISTINCT ur.user_id AS u FROM user_roles ur JOIN users x ON x.id = ur.user_id WHERE ur.status = 'active' AND x.status = 'active' AND x.deleted_at IS NULL`).map((r) => r.u as number);
    const tab = new Map(ai.map((u) => { const r = theoDoi(u), v = r.tuyen.flatMap((x: any) => x.viec); return [u, (k: string) => v.filter((x: string) => x === k).length]; }));
    const lech: string[] = [], dem: Record<string, number> = {};
    for (const [loai, id] of viec) {
      xoaNho();
      const ten = new Map(giao.xemGiaoViec(P.admin, loai, id).theoDoi.filter((x: any) => x.nguon !== 'viec_chinh' && !x.giu).map((x: any) => [x.id, x.vai]));
      for (const u of ai) {
        const n = tab.get(u)!(`${loai}:${id}`);
        if (n !== (ten.has(u) ? 1 : 0)) lech.push(`${loai}:${id} · người ${u}: panel ${ten.get(u) ?? 'không'}, danh sách ${n}`);
        if (ten.has(u)) dem[`${loai}/${ten.get(u)}`] = (dem[`${loai}/${ten.get(u)}`] ?? 0) + 1;
      }
    }
    assert(!lech.length, `${lech.length} lệch:\n${lech.slice(0, 20).join('\n')}`);
    for (const v of ['head', 'gdcn', 'gv', 'tvv']) assert(dem[`xu_ly/${v}`] && dem[`da_thuc_hien/${v}`], `thiếu ô ${v}: ${JSON.stringify(dem)}`);
  }));
  check('42a2-8c · một HV hay hai mươi HV vi phạm: cùng số câu, mọi vai', thu(() => {
    const GD = nguoiMoi('branch_director', cnLop), ai: [string, any][] = [['Head', HEAD], ['GĐCN', GD], ['GV bộ môn', GVS()], ['TVV', TVV]];
    const cau = (p: any) => { xoaNho(); const q = nguoi(p); let c = 0; chayTrongRequest('GET', () => { const c0 = soCauSql(); tuyen.theoDoiTuyen(q); c = soCauSql() - c0; }); return c; };
    viPham(sid); for (const [, p] of ai) cau(p);
    const mot = ai.map(([, p]) => cau(p));
    const hv = all(`SELECT e.student_id AS id FROM enrollments e WHERE e.class_id = ? AND e.status = 'active' LIMIT 20`, lop).map((r) => r.id as number);
    for (const id of hv) { chay('UPDATE students SET consultant_user_id = ? WHERE id = ?', TVV, id); viPham(id); }
    bang(ai.map(([, p]) => cau(p)), mot, `${hv.length} HV`);
    assert(hv.length > 5 && dongVp(TVV, hv[1]).length === 1, 'dựng');
  }));

  // ---------------------------------------------------------------- Việc 9 · web: năm mục
  check('42a2-9a · mỗi dòng đúng một mục; số không đếm Chỉ còn Case, Vừa xong', () => {
    const m = (o: object) => d.mucTheoDoi({ trangThai: 'mo', toiGiao: false, loai: 'tuyen', tuyenLoai: null, chiConCase: false, ...o });
    bang([m({ toiGiao: true, tuyenLoai: 'phoi_hop' }), m({ toiGiao: true, tuyenLoai: 'phoi_hop', chiConCase: true }), m({ toiGiao: true, tuyenLoai: 'phoi_hop', trangThai: 'xong' }), m({ tuyenLoai: 'phoi_hop', chiConCase: true })], ['giao', 'giao', 'da', 'case'], 'SOS');
    bang([m({ tuyenLoai: 'doi_gv' }), m({ tuyenLoai: 'chuyen_lop' }), m({ loai: 'van_hanh', tuyenLoai: 'chuyen_lop' }), m({ loai: 'nhan_tin' }), m({ loai: 'ban_giao_gv' })], ['vh', 'vh', 'vh', 'vh', 'vh'], 'Chuyển lớp, Đổi GV');
    bang([m({ loai: 'bc_ph' }), m({ loai: 'cham' }), m({ tuyenLoai: 'vi_pham' }), m({ loai: 'van_hanh' }), m({ loai: 'bao_ph', trangThai: 'bo' })], ['ph', 'ph', 'ph', 'ph', 'da'], 'còn lại');
    bang(d.soTheoDoi(['giao', 'ph', 'case', 'da']), 2, 'số');
  });
  check('42a2-9b · gộp theo lớp: thứ tự theo hạn sớm nhất của lớp; hạn gần trước, cùng hạn thì SOS cao trước, không hạn cuối, quá hạn và Khẩn lên đầu', () => {
    const r = (id: string, lop: string | null, han: string | null, o: object = {}) => ({ id, lop, han, quaHan: false, ...o });
    const ds = [r('a', 'A', '2026-09-20'), r('b', 'B', '2026-09-18'), r('c', 'A', '2026-09-20', { sos: 3 }), r('e', 'A', null), r('k', 'C', '2026-09-30', { khan: true })].sort(d.xepTheoDoi);
    bang(ds.map((x: any) => x.id).join(''), 'kbcae', 'thứ tự');
    bang(d.gopLop(ds).map((g: any) => `${g.lop}${g.ds.length}`), ['C1', 'B1', 'A3'], 'ba lớp');
    bang(d.gopLop([r('x', null, null), r('y', null, null)]).length, 2, 'dòng không lớp đứng riêng');
  });
  check('42a2-9c · web: không còn nút "Đã giao", link cũ `loc=da-giao` mở mục Bạn giao; số ở cột mục và đầu trang cùng `soTheoDoi`, không gọi thêm lúc mở trang', () => {
    const w = ma('web/src/modules/congViec/TabTheoDoi.tsx'), h = ma('web/src/modules/congViec/HoTroHocVienTab.tsx');
    assert(!/t\('Đã giao'\)|aria-pressed/.test(w) && w.includes("params.get('loc') === 'da-giao'") && w.includes("if (muc.some((m) => m.k === 'giao') && !moMuc('giao')) doiMuc('giao', true);"), 'link cũ');
    bang([(w.match(/soTheoDoi\(/g) ?? []).length, /(useApi|api\.get)[^\n]*my-work\/theo-doi/.test(h)], [2, false], 'số');
    assert(h.includes('!demTheo || demTheo.cn !== (cnLoc ?? branchId) ? null : !dangTim ? demTheo.tat'), 'cột mục: chưa nạp hoặc khác chi nhánh thì không số');
  });
  check('42a2-9d · bậc vi phạm trên dòng: GVBM, Head nhận; BPXL không', thu(() => {
    viPham(sid);
    for (const p of [GVS(), HEAD]) bang(dongVp(p).map((r: any) => !!r.bac?.ten), [true], 'có bậc');
    for (const { u } of all(`SELECT DISTINCT ur.user_id AS u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'scheduler' AND ur.status = 'active' AND NOT EXISTS (SELECT 1 FROM user_roles x WHERE x.user_id = ur.user_id AND x.role_id != ur.role_id AND x.status = 'active')`))
      assert(!/"bac":/.test(JSON.stringify(theoDoi(u))), `BPXL ${u} nhận bậc`);
  }));
}
