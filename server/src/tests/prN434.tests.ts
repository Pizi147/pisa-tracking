/**
 * PHÉP KIỂM N434 (chủ SP 24/12, cách B): SOS chốt → chỉ việc GVCN "Chọn bước phối hợp"; "Mở tuyến" → bước còn tích chạy ngay, bước bị bỏ chờ Head / GĐCN duyệt.
 * Bộ kiểm cũ chạy với `TU_CHON.bat = true` (`run.ts`) — ở đây tắt tại chỗ, mỗi phép một giao dịch rồi trả lại.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');

export async function runPrN434Tests(t: any) {
  const { check, assert, conn, TODAY } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts') as any;
  const ph: any = await import('../yThuc/phoiHop.ts');
  const cha: any = await import('../yThuc/sosCha.ts');
  const { resultOf, kckCuaLuot, routeCuaLuot } = await import('../fasttrack/attempts.ts') as any;
  const { LUOT_SAU_THI_SQL } = await import('../students/tamDung.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  console.log('\nN434 · GVCN chọn bước phối hợp SOS rồi tuyến mới mở');

  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const thu = (fn: () => void) => {
    conn.exec('BEGIN IMMEDIATE'); ph.TU_CHON.bat = false;
    try { xoaNho(); fn(); } finally { ph.TU_CHON.bat = true; conn.exec('ROLLBACK'); xoaNho(); }
  };

  /* Lượt Mock FT có SOS thật (không KCK), HV có GVCN + TVV, bảng bước có Trao đổi với PH + Meeting CX/GĐCN — chọn MỘT lần, dùng lại. */
  const ung = all(`SELECT a.*, e.class_id AS lop, s.consultant_user_id AS tvv, c.branch_id AS cn,
      (SELECT ta.user_id FROM teacher_assignments ta WHERE ta.class_id = e.class_id AND ta.is_core = 1 AND ta.status = 'active' ORDER BY ta.id LIMIT 1) AS gvcn
     FROM assessment_attempts a JOIN students s ON s.id = a.student_id AND s.archived_at IS NULL AND s.consultant_user_id IS NOT NULL
     JOIN enrollments e ON e.student_id = a.student_id AND e.status = 'active' JOIN classes c ON c.id = e.class_id AND c.is_fast_track = 1 AND c.status = 'active'
    WHERE COALESCE(a.kind, 'mock') = 'mock' AND a.status != 'cancelled' AND NOT ${LUOT_SAU_THI_SQL('a')}
      AND EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = a.id)
      AND EXISTS (SELECT 1 FROM teacher_assignments ta WHERE ta.class_id = e.class_id AND ta.is_core = 1 AND ta.status = 'active') ORDER BY a.id`);
  const bang = (a: any, muc: number): string[] => [...d.sosCoordinationFor(a.attempt_no, muc, routeCuaLuot(a), undefined)];
  const luot = ung.find((a) => {
    const r = resultOf(a);
    if (!r.sosLevel || r.kckDuoi || kckCuaLuot(a)) return false;
    const ds = bang(a, r.sosLevel);
    return ds.includes('talk_family') && ds.some(d.laMeetingCx) && ds.length >= 3;
  });
  assert(luot, 'seed: cần lượt Mock FT SOS có Trao đổi với PH + Meeting CX/GĐCN');
  const gv = loadPrincipal(luot.gvcn);
  const MUC: number = resultOf(luot).sosLevel;

  const xoaViec = (id: number) => {
    const viec = `SELECT id FROM sos_coordination_actions WHERE attempt_id = ${Number(id)}`;
    conn.prepare(`DELETE FROM meeting_phan WHERE phoi_hop_id IN (${viec})`).run();
    conn.prepare(`DELETE FROM viec_bao_ph WHERE phoi_hop_id IN (${viec})`).run();
    conn.prepare('DELETE FROM sos_coordination_actions WHERE attempt_id = ?').run(id);
    conn.prepare("DELETE FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ?").run(id);
    conn.prepare('DELETE FROM viec_sos_cha WHERE attempt_id = ?').run(id);
    conn.prepare("DELETE FROM audit_logs WHERE entity_type = 'assessment_attempt' AND action = 'sos_coordination.thay_mt' AND entity_id = ?").run(id);
  };
  const dongBo = (muc: number, a = luot) => { xoaNho(); ph.syncSosCoordination(a, muc); xoaNho(); };
  /** Như lúc SOS vừa chốt trên máy thật: chưa có việc phối hợp nào của lượt. */
  const lenSos = (muc = MUC) => { xoaViec(luot.id); dongBo(muc); return dongChon(); };
  const dongChon = () => get('SELECT * FROM sos_coordination_actions WHERE attempt_id = ? AND kind = ?', luot.id, 'chon_buoc_sos');
  const dong = (id = luot.id) => all('SELECT * FROM sos_coordination_actions WHERE attempt_id = ? ORDER BY id', id);
  const buocCua = () => dong().filter((x) => x.kind !== 'chon_buoc_sos');
  const soViecSau = () => get(`SELECT (SELECT COUNT(*) FROM meeting_phan mp JOIN sos_coordination_actions x ON x.id = mp.phoi_hop_id WHERE x.attempt_id = ?1)
      + (SELECT COUNT(*) FROM viec_bao_ph v JOIN sos_coordination_actions x ON x.id = v.phoi_hop_id WHERE x.attempt_id = ?1) n`, luot.id).n as number;
  const khoaViec = (uid: number): string[] => { xoaNho(); return ((myWork(loadPrincipal(uid), {}) as any).items ?? []).map((i: any) => i.key).sort(); };

  check('N434-1a · SOS chốt: đúng một dòng chọn bước đang chờ; TVV, BPXL, CX, GĐCN không thêm việc, không thêm tin', () => thu(() => {
    const vai = all(`SELECT DISTINCT u.id, r.key FROM users u JOIN user_roles ur ON ur.user_id = u.id AND ur.status = 'active' JOIN roles r ON r.id = ur.role_id
      WHERE u.status = 'active' AND r.key IN ('scheduler', 'cx', 'branch_director', 'manager') AND (ur.branch_id IS NULL OR ur.branch_id = ?)`, luot.cn);
    const nguoi = [...new Set([luot.tvv, ...vai.map((v) => v.id)])] as number[];
    assert(['scheduler', 'cx'].every((k) => vai.some((v) => v.key === k)), `seed: cần đủ người của các vai sau, có ${JSON.stringify(vai)}`);
    xoaViec(luot.id);
    const truoc = new Map(nguoi.map((u) => [u, khoaViec(u).join()]));
    const tin = get('SELECT COUNT(*) n FROM notifications').n;
    dongBo(MUC);
    const ds = dong();
    assert(ds.length === 1 && ds[0].kind === 'chon_buoc_sos' && ds[0].status === 'pending' && ds[0].preset === 1, `dòng sinh ra: ${JSON.stringify(ds.map((x) => [x.kind, x.status]))}`);
    assert(soViecSau() === 0, 'đã có việc Trao đổi với PH / phần Meeting trước khi chọn');
    for (const u of nguoi) assert(khoaViec(u).join() === truoc.get(u), `người #${u} thêm việc trước khi GVCN chọn`);
    assert(get('SELECT COUNT(*) n FROM notifications').n === tin, 'có tin trước khi GVCN chọn');
    assert(d.tenViec('chon_buoc_sos') === 'Chọn bước phối hợp', `tên: ${d.tenViec('chon_buoc_sos')}`);
    const han = d.hanPhoiHop('chon_buoc_sos', ds[0].created_at, null, ds[0].pb_moc);
    assert(han === d.addDaysIso(d.ngayTheoGioVN(ds[0].created_at), 1), `hạn việc chọn (Q10): ${han}`);
    const cv = cha.chaCuaLuot([luot.id]).get(luot.id);
    assert(cv?.trangThai === 'mo' && cv.han === d.hanSos(ds[0].created_at), `việc chính lúc chờ chọn: ${JSON.stringify({ tt: cv?.trangThai, han: cv?.han })}`);
  }));

  check('N434-1b · MT mới SOS: việc chưa làm của MT trước khép "Thay bởi MTn" ngay lúc sinh dòng chọn', () => thu(() => {
    const cu = get(`SELECT a.* FROM assessment_attempts a WHERE a.student_id = ? AND a.cycle_id IS ? AND a.attempt_no < ? AND COALESCE(a.kind, 'mock') = 'mock' AND a.status != 'cancelled' ORDER BY a.attempt_no DESC LIMIT 1`,
      luot.student_id, luot.cycle_id, luot.attempt_no);
    let moi = luot, truoc = cu;
    if (!truoc) {   // lượt mẫu là MT đầu: lượt mẫu đóng vai MT trước, thêm một MT sau
      const cot = all('PRAGMA table_info(assessment_attempts)').map((c) => c.name).filter((c) => c !== 'id' && c !== 'attempt_no');
      const id = Number(conn.prepare(`INSERT INTO assessment_attempts (attempt_no, ${cot.join(', ')}) SELECT attempt_no + 1, ${cot.join(', ')} FROM assessment_attempts WHERE id = ?`).run(luot.id).lastInsertRowid);
      truoc = luot; moi = get('SELECT * FROM assessment_attempts WHERE id = ?', id);
    }
    xoaViec(truoc.id); xoaViec(moi.id);
    ph.TU_CHON.bat = true; dongBo(MUC, truoc); ph.TU_CHON.bat = false;
    const mo = dong(truoc.id).filter((x) => x.status === 'pending');
    assert(mo.length >= 1, 'chưa dựng được việc mở của MT trước');
    dongBo(MUC, moi);
    assert(dong(moi.id).map((x) => x.kind).join() === 'chon_buoc_sos', `MT mới: ${dong(moi.id).map((x) => x.kind)}`);
    const sau = dong(truoc.id).filter((x) => mo.some((m) => m.id === x.id));
    assert(sau.every((x) => x.status === 'removed' && x.remove_reason_code === 'system_thay_mt' && x.remove_reason_text === `Thay bởi MT${moi.attempt_no}`),
      `việc MT trước: ${JSON.stringify(sau.map((x) => [x.kind, x.status, x.remove_reason_text]))}`);
  }));

  check('N434-1c · sửa điểm hết SOS khi chưa chọn: dòng chọn tự khép; SOS trở lại: hồi, vẫn chưa sinh bước', () => thu(() => {
    const c = lenSos();
    dongBo(0);
    const bo = dongChon();
    assert(bo.status === 'removed' && bo.remove_reason_code === 'system_sos_changed', `hết SOS: ${JSON.stringify([bo.status, bo.remove_reason_code])}`);
    assert(!cha.dongChaCongViec([luot.lop], true).some((x: any) => x.attemptId === luot.id), 'hết SOS mà việc chính còn ở Công việc');
    dongBo(MUC);
    const lai = dongChon();
    assert(lai.id === c.id && lai.status === 'pending' && !lai.remove_reason_code && !lai.removed_at && !buocCua().length, `SOS lại: ${JSON.stringify(dong().map((x) => [x.kind, x.status]))}`);
  }));

  check('N434-1d · lượt đã có việc con từ trước: đồng bộ lại không đổi một cột nào, không thêm dòng chọn', () => thu(() => {
    xoaViec(luot.id);
    ph.TU_CHON.bat = true; dongBo(MUC); ph.TU_CHON.bat = false;
    const anh = () => JSON.stringify([dong(), all('SELECT * FROM meeting_phan WHERE phoi_hop_id IN (SELECT id FROM sos_coordination_actions WHERE attempt_id = ?) ORDER BY id', luot.id),
      all('SELECT * FROM viec_bao_ph WHERE phoi_hop_id IN (SELECT id FROM sos_coordination_actions WHERE attempt_id = ?) ORDER BY id', luot.id)]);
    const truoc = anh();
    assert(buocCua().length === bang(luot, MUC).length, 'chưa dựng được lượt cũ');
    dongBo(MUC);
    assert(anh() === truoc, 'lượt cũ bị đổi khi đồng bộ lại');
  }));

  check('N434-1e · đã chọn, mức SOS tăng: bước mới thêm và chạy ngay, không hỏi lại; dòng chọn giữ nguyên', () => thu(() => {
    const cap = ung.flatMap((a) => [[1, 2], [1, 3], [2, 3]].map(([x, y]) => ({ a, x, y, them: bang(a, y).filter((k) => !bang(a, x).includes(k)), cu: bang(a, x) }))).find((o) => o.cu.length && o.them.some(d.laMeetingCx) && resultOf(o.a).sosLevel);
    assert(cap, 'bảng mốc không có cặp mức tăng thêm Meeting');
    conn.prepare("UPDATE learning_cycles SET exam_date = NULL, exam_period_id = NULL WHERE id = ?").run(cap!.a.cycle_id);
    xoaViec(cap!.a.id);
    dongBo(cap!.x, cap!.a);
    const chon = dong(cap!.a.id)[0];
    assert(chon?.kind === 'chon_buoc_sos' && dong(cap!.a.id).length === 1, 'chưa ở bước chọn');
    ph.sinhBuoc(cap!.a, cap!.x, { bo: new Map() });
    conn.prepare("UPDATE sos_coordination_actions SET status = 'done' WHERE id = ?").run(chon.id);
    dongBo(cap!.y, cap!.a);
    const sau = dong(cap!.a.id);
    for (const k of cap!.them) {
      const r = sau.find((x) => x.kind === k);
      assert(r?.status === 'pending', `bước mới "${k}" chưa chạy: ${JSON.stringify(sau.map((x) => [x.kind, x.status]))}`);
      if (d.laMeetingCx(k)) assert(all('SELECT 1 FROM meeting_phan WHERE phoi_hop_id = ?', r.id).length === 2, 'Meeting mới chưa có hai phần');
    }
    assert(sau.find((x) => x.id === chon.id).status === 'done', 'dòng chọn bị đổi khi mức SOS tăng');
    /* Q3: có bước chờ duyệt → dòng chọn còn `pending`; đồng bộ lại không được đóng nó. */
    conn.prepare("UPDATE sos_coordination_actions SET status = 'pending' WHERE id = ?").run(chon.id);
    dongBo(cap!.y, cap!.a);
    assert(dong(cap!.a.id).find((x) => x.id === chon.id).status === 'pending', 'dòng chọn đang chờ duyệt bị máy đóng khi đồng bộ lại');
  }));

  check('N434-1f · hạn việc chính tính từ lúc mở tuyến: bỏ qua dòng chọn và bước chờ duyệt bỏ', () => thu(() => {
    const c = lenSos();
    conn.prepare('UPDATE sos_coordination_actions SET created_at = ? WHERE id = ?').run(`${d.addDaysIso(TODAY, -3)}T03:00:00.000Z`, c.id);
    const kinds = bang(luot, MUC);
    ph.sinhBuoc(luot, MUC, { bo: new Map([[kinds[0], { code: 'cho_duyet_bo', text: 'HV đã gặp riêng' }]]) });
    const cho = buocCua().find((x) => x.kind === kinds[0]);
    assert(cho?.status === 'removed' && cho.remove_reason_code === 'cho_duyet_bo' && cho.remove_reason_text === 'HV đã gặp riêng', `bước chờ duyệt: ${JSON.stringify(cho)}`);
    conn.prepare('UPDATE sos_coordination_actions SET created_at = ? WHERE id = ?').run(`${d.addDaysIso(TODAY, -2)}T03:00:00.000Z`, cho.id);
    xoaNho();
    const chay = buocCua().find((x) => x.status === 'pending');
    const muon = d.hanSos(chay.created_at);
    assert(cha.chaCuaLuot([luot.id]).get(luot.id).han === muon, `chaCuaLuot: ${cha.chaCuaLuot([luot.id]).get(luot.id).han} ≠ ${muon}`);
    const cv = cha.dongChaCongViec([luot.lop], true).find((x: any) => x.attemptId === luot.id);
    assert(cv?.han === muon, `dongChaCongViec: ${cv?.han} ≠ ${muon}`);
    assert(d.COORDINATION_REMOVE_REASON_LABEL.cho_duyet_bo === 'Chờ duyệt bỏ' && !d.COORDINATION_USER_REMOVE_REASONS.includes('cho_duyet_bo') && !d.COORDINATION_SYNC_REVIVE_REASONS.includes('cho_duyet_bo'), 'mã cho_duyet_bo');
  }));

  check('N434-1g · cờ sinh thẳng của seed tắt sẵn ở máy thật; seed chạy xong thì trả lại', () => {
    const may = path.join(REPO, 'server/src');
    assert(/export const TU_CHON = \{ bat: false \}/.test(fs.readFileSync(path.join(may, 'yThuc/phoiHop.ts'), 'utf8')), 'cờ TU_CHON không tắt sẵn');
    const sai = (fs.readdirSync(may, { recursive: true }) as string[]).filter((f) => f.endsWith('.ts') && !/^(tests|seed)[\\/]/.test(f)
      && /TU_CHON\.bat\s*=/.test(fs.readFileSync(path.join(may, f), 'utf8')));
    assert(!sai.length, `mã máy chủ tự bật cờ: ${sai}`);
  });

  // ---------------------------------------------------------------- Việc 2: Mở tuyến + Hoàn tác
  const cb: any = await import('../yThuc/chonBuocSos.ts').catch(() => ({}));
  const dnb: any = await import('../yThuc/deNghiBo.ts');
  const giao: any = await import('../worklist/giaoViec.ts');
  const { chayTrongRequest, soCauSql } = await import('../platform/nguCanhRequest.ts') as any;
  const { TRAN_CHON_BUOC } = await import('./tocDoDuong.ts') as any;
  /** Mã lỗi HTTP (0 = chạy được). */
  const ma = (fn: () => unknown): number => { xoaNho(); try { fn(); return 0; } catch (e: any) { if (!e?.status) throw e; return e.status; } finally { xoaNho(); } };
  const cau = (fn: () => unknown): string => { try { fn(); return ''; } catch (e: any) { return String(e.message); } };
  const nguoiVai = (vai: string, cn: number, khac = false) => {
    const u = get(`SELECT u.id FROM users u JOIN user_roles ur ON ur.user_id = u.id AND ur.status = 'active' JOIN roles r ON r.id = ur.role_id
      WHERE u.status = 'active' AND r.key = ? AND ur.branch_id ${khac ? '!=' : '='} ? AND (NOT ? OR NOT EXISTS (SELECT 1 FROM user_roles o WHERE o.user_id = u.id AND (o.branch_id IS NULL OR o.branch_id = ?))) ORDER BY u.id LIMIT 1`, vai, cn, khac ? 1 : 0, cn);
    assert(u, `seed: thiếu ${vai} ${khac ? 'khác chi nhánh' : ''}`);
    return loadPrincipal(u.id);
  };
  const boThiThat = () => conn.prepare('UPDATE learning_cycles SET exam_date = NULL, exam_period_id = NULL WHERE id = ?').run(luot.cycle_id);
  const LY = 'HV đã gặp riêng tuần trước';
  const KS = bang(luot, MUC), MEETING = KS.find(d.laMeetingCx)!;
  const mo = (p: any, bo: { kind: string; lyDo?: string }[] = [], updatedAt: unknown = dongChon().updated_at) => { xoaNho(); try { return cb.moTuyen(p, dongChon().id, { updatedAt, bo }); } finally { xoaNho(); } };
  const theCho = () => all("SELECT * FROM yeu_cau_duyet WHERE loai = 'bo_buoc_sos' AND doi_tuong_id = ? AND trang_thai = 'cho'", dongChon().id);
  const tinMoi = (tu: number) => all('SELECT * FROM notifications WHERE id > ?', tu);
  const mocTin = () => get('SELECT COALESCE(MAX(id), 0) n FROM notifications').n as number;
  const buoc = (kind: string) => buocCua().find((x) => x.kind === kind);
  /** Mọi bảng Mở tuyến đụng tới, trừ nhật ký + bản ghi đảo. */
  const BANG_DUNG = ['sos_coordination_actions', 'viec_bao_ph', 'viec_bao_ph_lan', 'meeting_phan', 'viec_theo_doi', 'viec_giao_lan', 'viec_sos_cha', 'yeu_cau_duyet', 'notifications'];
  const anhBang = () => JSON.stringify(BANG_DUNG.map((b) => all(`SELECT * FROM ${b} ORDER BY rowid`)));

  /** Người giữ phần Meeting (chi nhánh chưa có CX / GĐCN thì Head giữ). */
  const giuPhan = (m: any) => giao.nguoiMeeting(m.phan, m.branch_id, m.nguoi_luat, luot.tvv).u;
  /** Dòng chỉ có ở một phía, theo bảng. */
  const khacNhau = (truoc: string, sau: string) => BANG_DUNG.flatMap((b, i) => {
    const [x, y] = [truoc, sau].map((t) => new Set((JSON.parse(t)[i] as unknown[]).map((r) => JSON.stringify(r))));
    return [...[...x].filter((r) => !y.has(r)).map((r) => `${b} −${r}`), ...[...y].filter((r) => !x.has(r)).map((r) => `${b} +${r}`)];
  }).join('\n        ');

  check('N434-2a · tích hết: đủ bước theo mức SOS, hạn từ lúc bấm, dòng chọn xong, không thẻ; TVV, BPXL, CX/GĐCN có việc và có tin', () => thu(() => {
    boThiThat(); lenSos();
    conn.prepare('UPDATE sos_coordination_actions SET created_at = ? WHERE id = ?').run(`${d.addDaysIso(TODAY, -1)}T03:00:00.000Z`, dongChon().id);
    const x = cb.xemChon(gv, dongChon().id);
    assert(x.buoc.map((b: any) => b.kind).join() === KS.join() && x.buoc.every((b: any) => b.tich && !b.thiGan && b.ten === d.tenViec(b.kind) && b.nguoi.length) && x.duocChon === true && x.boThang === false, `GET: ${JSON.stringify(x)}`);
    const tin = mocTin();
    const kq = mo(gv);
    assert(kq.choDuyet === false && kq.hoanTacGiay === 60, `trả: ${JSON.stringify(kq)}`);
    assert(buocCua().map((r) => r.kind).sort().join() === [...KS].sort().join() && buocCua().every((r) => r.status === 'pending'), `bước: ${JSON.stringify(buocCua().map((r) => [r.kind, r.status]))}`);
    for (const r of buocCua()) assert(d.ngayTheoGioVN(r.created_at) === TODAY && d.hanPhoiHop(r.kind, r.created_at, null, r.pb_moc) === d.hanPhoiHop(r.kind, `${TODAY}T03:00:00.000Z`, null, r.pb_moc), `hạn ${r.kind}: ${r.created_at}`);
    const c = dongChon();
    assert(c.status === 'done' && c.performed_by === luot.gvcn && c.performed_on === TODAY, `dòng chọn: ${JSON.stringify(c)}`);
    assert(!theCho().length, 'tích hết mà có thẻ duyệt');
    const phan = all('SELECT * FROM meeting_phan WHERE phoi_hop_id = ?', buoc(MEETING).id);
    assert(phan.length === 2 && phan.every((m) => m.trang_thai === 'mo' && giuPhan(m)), `thiếu hai phần Meeting có người làm: ${JSON.stringify(phan)}`);
    assert(get("SELECT COUNT(*) n FROM viec_bao_ph WHERE phoi_hop_id = ? AND trang_thai = 'mo'", buoc('talk_family').id).n === 1, 'TVV chưa có việc');
    const nhan = new Set(tinMoi(tin).map((n) => n.user_id));
    for (const u of [luot.tvv, ...phan.map(giuPhan)]) assert(nhan.has(u), `người #${u} không có tin việc mới`);
    const ls = get("SELECT * FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ? AND truong = 'chon_buoc'", luot.id);
    assert(ls?.boi === luot.gvcn && ls.moi && !ls.cu, `lịch sử: ${JSON.stringify(ls)}`);
  }));

  check('N434-2b · bỏ một: bước khác chạy ngay; bước bỏ chờ duyệt kèm lý do, người làm bước đó 0 việc 0 tin; một thẻ chờ; dòng chọn chưa khép', () => thu(() => {
    boThiThat(); lenSos();
    const tin = mocTin();
    const kq = mo(gv, [{ kind: MEETING, lyDo: `  ${LY} ` }]);
    assert(kq.choDuyet === true, 'chưa báo chờ duyệt');
    const b = buoc(MEETING);
    assert(b.status === 'removed' && b.remove_reason_code === 'cho_duyet_bo' && b.remove_reason_text === LY && !b.removed_by, `bước bỏ: ${JSON.stringify(b)}`);
    assert(buocCua().filter((r) => r.kind !== MEETING).every((r) => r.status === 'pending') && buocCua().length === KS.length, 'bước còn tích chưa chạy');
    assert(!all('SELECT 1 FROM meeting_phan WHERE phoi_hop_id = ?', b.id).length, 'BPXL / CX đã có việc dù bước đang chờ duyệt');
    assert(!tinMoi(tin).some((n) => String(n.dedup_key).startsWith('hop-moi:')), 'BPXL / CX đã có tin');
    const the = theCho();
    assert(the.length === 1 && the[0].nguoi_xin === luot.gvcn && the[0].chi_nhanh_id === luot.cn && the[0].han_duyet === d.hanDuyetMacDinh('bo_buoc_sos', TODAY), `thẻ: ${JSON.stringify(the)}`);
    const dl = JSON.parse(the[0].du_lieu);
    assert(dl.attemptId === luot.id && dl.buoc.length === 1 && dl.buoc[0].id === b.id && dl.buoc[0].lyDo === LY && dl.buoc[0].ten === d.tenViec(MEETING), `du_lieu: ${the[0].du_lieu}`);
    assert(dongChon().status === 'pending', 'dòng chọn khép trước khi Head trả lời');
    assert(cha.chaCuaLuot([luot.id]).get(luot.id).trangThai === 'mo', 'việc chính khép trong lúc chờ');
  }));

  check('N434-2c · thiếu lý do, "ab", toàn dấu cách, không chữ cái, bước lạ, bước lặp, thân sai kiểu: 400, không ghi gì', () => thu(() => {
    boThiThat(); lenSos();
    const truoc = anhBang(), id = dongChon().id;
    const sai: unknown[] = [[{ kind: MEETING }], [{ kind: MEETING, lyDo: 'ab' }], [{ kind: MEETING, lyDo: '      ' }], [{ kind: MEETING, lyDo: '.....' }], [{ kind: MEETING, lyDo: 123456 }],
      [{ kind: MEETING, lyDo: 'a'.repeat(d.TRAN_CHU_DAI + 1) }], [{ kind: 'viec_la', lyDo: LY }], [{ kind: 'chon_buoc_sos', lyDo: LY }],
      [{ kind: MEETING, lyDo: LY }, { kind: MEETING, lyDo: LY }], 'tat_ca', [null], undefined];
    for (const bo of sai) assert(ma(() => cb.moTuyen(gv, id, { updatedAt: null, bo })) === 400, `${JSON.stringify(bo)?.slice(0, 60)} không bị chặn`);
    assert(ma(() => cb.moTuyen(gv, id, { bo: [] })) === 400, 'thiếu updatedAt không bị chặn');
    assert(anhBang() === truoc, 'bị từ chối mà vẫn ghi');
  }));

  check('N434-2d · gửi hai lần cùng updatedAt: lần hai 409, không trùng dòng; bản cũ hơn cũng 409', () => thu(() => {
    boThiThat(); lenSos();
    mo(gv, [{ kind: MEETING, lyDo: LY }], null);
    const truoc = anhBang();
    for (const bo of [[], [{ kind: MEETING, lyDo: LY }]]) assert(ma(() => mo(gv, bo, null)) === 409, 'lần hai không bị chặn');
    assert(ma(() => mo(gv, [])) === 409, 'mở lại tuyến đã mở (đúng updatedAt) không bị chặn');
    assert(anhBang() === truoc, 'lần hai có ghi');
    lenSos();
    conn.prepare("UPDATE sos_coordination_actions SET updated_at = '2026-01-01T00:00:00.000Z' WHERE id = ?").run(dongChon().id);
    assert(ma(() => mo(gv, [], null)) === 409 && !buocCua().length, 'panel cũ vẫn mở được tuyến');
  }));

  check('N434-2e · Head tự chọn, bỏ một: không thẻ, bước bỏ thẳng "Khác" + chữ + người bỏ; vẫn phải có lý do; bỏ hết thì việc chính khép', () => thu(() => {
    const head = nguoiVai('manager', luot.cn);
    boThiThat(); lenSos();
    assert(cb.xemChon(head, dongChon().id).boThang === true, 'GET không nói Head bỏ thẳng');
    assert(ma(() => mo(head, [{ kind: MEETING }])) === 400, 'Head bỏ không cần lý do');
    assert(mo(head, [{ kind: MEETING, lyDo: LY }]).choDuyet === false, 'Head bỏ mà chờ duyệt');
    const b = buoc(MEETING);
    assert(b.status === 'removed' && b.remove_reason_code === 'other' && b.remove_reason_text === LY && b.removed_by === head.userId, `bước: ${JSON.stringify(b)}`);
    assert(!theCho().length && dongChon().status === 'done', 'còn thẻ / dòng chọn chưa xong');
    lenSos();
    mo(head, KS.map((kind) => ({ kind, lyDo: LY })));
    assert(buocCua().every((r) => r.status === 'removed') && cha.chaCuaLuot([luot.id]).get(luot.id).trangThai !== 'mo', 'Head bỏ hết mà việc chính còn mở');
  }));

  check('N434-2f · GV bộ môn, GVCN lớp khác, Head chi nhánh khác, TVV: không mở, không hoàn tác được (403); GV bộ môn chỉ xem', () => thu(() => {
    boThiThat(); lenSos();
    const bm = get(`SELECT ta.user_id u FROM teacher_assignments ta WHERE ta.class_id = ?1 AND ta.is_core = 0 AND ta.status = 'active' AND ta.user_id != ?2
      AND NOT EXISTS (SELECT 1 FROM teacher_assignments o WHERE o.class_id = ?1 AND o.user_id = ta.user_id AND o.is_core = 1 AND o.status = 'active') LIMIT 1`, luot.lop, luot.gvcn)?.u;
    const khac = get(`SELECT ta.user_id u FROM teacher_assignments ta WHERE ta.is_core = 1 AND ta.status = 'active' AND NOT EXISTS (SELECT 1 FROM teacher_assignments o WHERE o.class_id = ? AND o.user_id = ta.user_id) LIMIT 1`, luot.lop)?.u;
    assert(bm && khac, 'seed: thiếu GV bộ môn / GVCN lớp khác');
    const ngoai = [loadPrincipal(bm), loadPrincipal(khac), nguoiVai('manager', luot.cn, true), loadPrincipal(luot.tvv)];
    const truoc = anhBang();
    for (const p of ngoai) assert(ma(() => mo(p)) === 403, `#${p.userId} mở được tuyến`);
    assert(anhBang() === truoc, 'bị từ chối mà vẫn ghi');
    assert(cb.xemChon(ngoai[0], dongChon().id).duocChon === false, 'GV bộ môn thấy ô tích bật');
    for (const p of [ngoai[1], ngoai[2]]) assert(ma(() => cb.xemChon(p, dongChon().id)) === 403, `#${p.userId} xem được`);
    mo(gv);
    for (const p of ngoai) assert(ma(() => cb.hoanTacMoTuyen(p, dongChon().id)) === 403, `#${p.userId} hoàn tác được`);
  }));

  check('N434-2g · Hoàn tác: mọi bảng về y như trước khi bấm, mở lại được; có người đụng việc vừa sinh → 409, không đổi gì; quá giờ / người khác → 409', () => {
    const head = nguoiVai('manager', luot.cn);
    thu(() => {
    for (const [p, bo] of [[gv, []], [gv, [{ kind: MEETING, lyDo: LY }]], [head, KS.map((kind) => ({ kind, lyDo: LY }))]] as [any, any[]][]) {
      boThiThat(); lenSos();
      const truoc = anhBang();
      mo(p, bo);
      assert(anhBang() !== truoc, 'mở tuyến không ghi gì');
      xoaNho(); cb.hoanTacMoTuyen(p, dongChon().id); xoaNho();
      const sau = anhBang();
      assert(sau === truoc, `Hoàn tác (bỏ ${bo.length}) còn khác ở: ${khacNhau(truoc, sau)}`);
      assert(ma(() => cb.hoanTacMoTuyen(p, dongChon().id)) === 409, 'hoàn tác hai lần');
      mo(p, bo); xoaNho(); cb.hoanTacMoTuyen(p, dongChon().id); xoaNho();   // mở lại được sau Hoàn tác, rồi hoàn tác tiếp cũng được
      assert(anhBang() === truoc, `lần hai còn khác: ${khacNhau(truoc, anhBang())}`);
    }
    });
    const CAU = 'Việc đã có người làm. Khôi phục hoặc đề nghị bỏ từng bước.';
    const dung: [string, () => void][] = [
      ['TVV ghi', () => conn.prepare("INSERT INTO viec_bao_ph_lan (viec_id, ket_qua, ngay, ghi_boi, ghi_luc) SELECT id, 'chua_lien_he', ?, ?, ? FROM viec_bao_ph WHERE phoi_hop_id = ?").run(TODAY, luot.tvv, new Date().toISOString(), buoc('talk_family').id)],
      ['bình luận', () => conn.prepare("INSERT INTO viec_binh_luan (loai, ref_id, nguoi_id, noi_dung, tao_luc) SELECT 'meeting', id, ?, 'Đã gọi', ? FROM meeting_phan WHERE phoi_hop_id = ? LIMIT 1").run(luot.tvv, new Date().toISOString(), buoc(MEETING).id)],
      ['GVCN xong bước', () => conn.prepare("UPDATE sos_coordination_actions SET status = 'done', updated_at = ? WHERE id = ?").run(new Date().toISOString(), buocCua().find((x) => x.kind !== 'talk_family' && !d.laMeetingCx(x.kind)).id)],
    ];
    for (const [ten, lam] of dung) thu(() => {
      lenSos(); mo(gv); lam();
      const truoc = anhBang();
      const loi = cau(() => cb.hoanTacMoTuyen(gv, dongChon().id));
      assert(loi === CAU, `${ten}: "${loi}"`);
      assert(anhBang() === truoc, `${ten}: 409 mà vẫn đổi dữ liệu`);
    });
    thu(() => {
    lenSos(); mo(gv);
    assert(ma(() => cb.hoanTacMoTuyen(head, dongChon().id)) === 409, 'Head hoàn tác lần mở của GVCN');
    conn.prepare("UPDATE ghi_dao SET luc = ? WHERE loai = 'chon_buoc_sos' AND doi_tuong_id = ? AND dao_luc IS NULL").run(new Date(Date.now() - 75_000).toISOString(), dongChon().id);
    assert(ma(() => cb.hoanTacMoTuyen(gv, dongChon().id)) === 409, 'quá 60 giây + 10 vẫn hoàn tác được');
    });
  });

  check('N434-2h · thi thật trong 21 ngày: Meeting CX/GĐCN bỏ tích sẵn, mở không cần lý do, không vào thẻ; tích lại thì chạy như bước thường', () => thu(() => {
    conn.prepare('UPDATE learning_cycles SET exam_date = ?, thi_that_khong_thi = 0 WHERE id = ?').run(d.addDaysIso(TODAY, 10), luot.cycle_id);
    lenSos();
    const m = cb.xemChon(gv, dongChon().id).buoc.find((b: any) => b.kind === MEETING);
    assert(m.tich === false && m.thiGan === true, `GET Meeting: ${JSON.stringify(m)}`);
    assert(mo(gv, [{ kind: MEETING }]).choDuyet === false, 'bỏ vì thi gần mà phải chờ duyệt');
    assert(buoc(MEETING).status === 'removed' && buoc(MEETING).remove_reason_code === d.LY_DO_THI_GAN && !theCho().length && dongChon().status === 'done', `Meeting: ${JSON.stringify(buoc(MEETING))}`);
    lenSos();
    mo(gv, [{ kind: MEETING }, { kind: 'talk_family', lyDo: LY }]);
    assert(JSON.parse(theCho()[0].du_lieu).buoc.map((b: any) => b.ten).join() === d.tenViec('talk_family'), 'Meeting thi gần lọt vào thẻ');
    lenSos();
    mo(gv);
    assert(buoc(MEETING).status === 'pending' && all('SELECT 1 FROM meeting_phan WHERE phoi_hop_id = ?', buoc(MEETING).id).length === 2, 'tích lại mà Meeting không chạy');
  }));

  check('N434-2i · hạn việc chính tính từ lúc mở tuyến, không từ ngày SOS chốt', () => thu(() => {
    boThiThat(); lenSos();
    conn.prepare('UPDATE sos_coordination_actions SET created_at = ? WHERE id = ?').run(`${d.addDaysIso(TODAY, -4)}T03:00:00.000Z`, dongChon().id);
    mo(gv, [{ kind: MEETING, lyDo: LY }]);
    const muon = d.hanSos(buoc('talk_family').created_at);
    assert(cha.chaCuaLuot([luot.id]).get(luot.id).han === muon && muon === d.hanSos(`${TODAY}T03:00:00.000Z`), `hạn việc chính: ${cha.chaCuaLuot([luot.id]).get(luot.id).han} ≠ ${muon}`);
  }));

  check('N434-2j · dòng chọn không Hoàn thành / Bỏ / Đề nghị bỏ / Mở lại / đổi hạn bằng đường chung; chưa mở tuyến thì không thêm bước, không Hoàn thành việc chính', () => thu(() => {
    const head = nguoiVai('manager', luot.cn);
    const chung = (id: number) => {
      const truoc = anhBang();
      for (const p of [gv, head]) for (const [ten, fn] of [
        ['Hoàn thành', () => ph.confirmCoordination(p, id, { performedOn: TODAY, note: 'Đã làm xong việc này' })],
        ['Bỏ', () => ph.removeCoordination(p, id, { reasonCode: 'other', reasonText: LY })],
        ['Đề nghị bỏ', () => dnb.deNghiBo(p, id, { reasonCode: 'other', reasonText: LY })],
        ['Mở lại', () => ph.moLaiCoordination(p, id)],
        ['đổi hạn', () => ph.suaHanPhoiHop(p, id, { han: d.addDaysIso(TODAY, 9), hanCu: null })],
      ] as [string, () => unknown][]) assert(ma(fn) >= 400, `${ten} dòng chọn được`);
      assert(anhBang() === truoc, 'bị chặn mà vẫn ghi');
    };
    boThiThat(); lenSos();
    chung(dongChon().id);
    assert(ma(() => ph.addCoordination(gv, luot.id, { kind: 'other', customName: 'Gọi thêm' })) === 409, 'thêm bước khi chưa mở tuyến');
    assert(ma(() => cha.hoanThanhCha(gv, luot.id, {})) === 409, 'Hoàn thành việc chính khi chưa mở tuyến = bỏ hết bước không ai duyệt');
    mo(gv);
    assert(ma(() => cb.moTuyen(gv, buoc(MEETING).id, { updatedAt: null, bo: [] })) === 400, 'mở tuyến trên một bước thường');
    chung(dongChon().id);
    assert(ma(() => ph.addCoordination(gv, luot.id, { kind: 'other', customName: 'Gọi thêm' })) === 0, 'mở tuyến rồi mà không thêm bước được');
    assert(ma(() => cha.hoanThanhCha(gv, luot.id, {})) === 0, 'mở tuyến rồi mà không Hoàn thành được');
  }));

  check('N434-2k · tốc độ (trần `TRAN_CHON_BUOC`): xem bước · mở tuyến tích hết · mở tuyến có bỏ', () => thu(() => {
    boThiThat(); lenSos();
    const dem = (fn: () => unknown, kieu = 'POST') => { xoaNho(); return chayTrongRequest(kieu, () => { const c = soCauSql(); fn(); return soCauSql() - c; }) as number; };
    const id = dongChon().id;
    const xem = dem(() => cb.xemChon(gv, id), 'GET'), het = dem(() => cb.moTuyen(gv, id, { updatedAt: null, bo: [] }));
    lenSos();
    const co = dem(() => cb.moTuyen(gv, dongChon().id, { updatedAt: null, bo: [{ kind: KS.find((k) => k !== 'talk_family' && !d.laMeetingCx(k))!, lyDo: LY }] }));
    console.log(`    đo: xem ${xem} câu · mở tuyến ${het} câu · có bỏ ${co} câu`);
    assert(xem <= TRAN_CHON_BUOC.xem && het <= TRAN_CHON_BUOC.mo && co <= TRAN_CHON_BUOC.moCoBo, `xem ${xem} · mở ${het} · có bỏ ${co}`);
  }));
}
