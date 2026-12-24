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

  void gv;
}
