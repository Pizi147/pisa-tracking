/**
 * PHÉP KIỂM N434 (chủ SP 24/12, cách B): SOS chốt → chỉ việc GVCN "Chọn bước SOS"; "Mở tuyến" → bước còn tích chạy ngay, bước bị bỏ chờ Head / GĐCN duyệt.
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
  const { chayHenNgay, tx } = await import('../db.ts');
  const { getConfig, setConfig } = await import('../demoConfig.ts') as any;
  const { xoaNhoHan } = await import('../platform/cauHinh.ts') as any;
  const { migrate } = await import('../migrate.ts') as any;
  const { myWork } = await import('../worklist/mywork.ts');
  console.log('\nN434 · GVCN chọn bước phối hợp SOS rồi tuyến mới mở');

  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  /* `tx` thật (không BEGIN tay): việc hẹn trước COMMIT chạy như máy thật khi `goi` / `mo` gọi `chayHenNgay`. */
  const TRA_LAI = new Error('trả lại');
  const thu = (fn: () => void) => {
    ph.TU_CHON.bat = false; xoaNho();
    try { tx(() => { fn(); throw TRA_LAI; }); } catch (e) { if (e !== TRA_LAI) throw e; } finally { ph.TU_CHON.bat = true; xoaNho(); }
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
    assert(d.tenViec('chon_buoc_sos') === 'Chọn bước SOS', `tên: ${d.tenViec('chon_buoc_sos')}`);
    const han = d.hanPhoiHop('chon_buoc_sos', ds[0].created_at, null, ds[0].pb_moc);
    assert(han === d.addDaysIso(d.ngayTheoGioVN(ds[0].created_at), 2), `hạn việc chọn (Q10): ${han}`);
    const cv = cha.chaCuaLuot([luot.id]).get(luot.id);
    assert(cv?.trangThai === 'mo' && cv.han === han, `việc chính lúc chờ chọn: ${JSON.stringify({ tt: cv?.trangThai, han: cv?.han })}`);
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
    const muon = d.hanChuNhatSau(chay.created_at);   // N479: theo bước muộn nhất = Kết quả họp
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
  const thiThatSau = (n: number) => conn.prepare('UPDATE learning_cycles SET exam_date = ?, thi_that_khong_thi = 0 WHERE id = ?').run(d.addDaysIso(TODAY, n), luot.cycle_id);
  const LY = 'HV đã gặp riêng tuần trước';
  const KS = bang(luot, MUC), MEETING = KS.find(d.laMeetingCx)!;
  const mo = (p: any, bo: { kind: string; lyDo?: string }[] = [], updatedAt: unknown = dongChon().updated_at) => { xoaNho(); try { const x = cb.moTuyen(p, dongChon().id, { updatedAt, bo }); chayHenNgay(); return x; } finally { xoaNho(); } };
  const theCho = () => all("SELECT * FROM yeu_cau_duyet WHERE loai = 'bo_buoc_sos' AND doi_tuong_id = ? AND trang_thai = 'cho'", dongChon().id);
  const tinMoi = (tu: number) => all('SELECT * FROM notifications WHERE id > ?', tu);
  const mocTin = () => get('SELECT COALESCE(MAX(id), 0) n FROM notifications').n as number;
  const buoc = (kind: string) => buocCua().find((x) => x.kind === kind);
  /** Mọi bảng Mở tuyến đụng tới, trừ nhật ký + bản ghi đảo. */
  const BANG_DUNG = ['sos_coordination_actions', 'viec_bao_ph', 'viec_bao_ph_lan', 'meeting_phan', 'viec_theo_doi', 'viec_giao_lan', 'viec_sos_cha', 'yeu_cau_duyet', 'notifications'];
  const anhBang = () => JSON.stringify(BANG_DUNG.map((b) => all(`SELECT * FROM ${b} ORDER BY rowid`)));

  /** Người giữ phần Meeting (chi nhánh chưa có CX / GĐCN thì Head giữ). */
  const giuPhan = (m: any) => giao.nguoiMeeting(m.phan, m.branch_id, m.nguoi_luat, luot.tvv, false).u;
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
    thiThatSau(10);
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
    const muon = d.hanChuNhat(buoc('talk_family').created_at, 4);   // N479: họp đã bỏ → bước GVCN, TVV
    assert(cha.chaCuaLuot([luot.id]).get(luot.id).han === muon && muon === d.hanChuNhat(TODAY, 4), `hạn việc chính: ${cha.chaCuaLuot([luot.id]).get(luot.id).han} ≠ ${muon}`);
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

  // ---------------------------------------------------------------- Việc 3: thẻ duyệt
  const yc: any = await import('../duyet/yeuCau.ts');
  const { heQuaHuyLuot, thanHuyLuot } = await import('../fasttrack/attempts.ts') as any;
  const { dongViecLuuTru } = await import('../students/dongLuuTru.ts');
  const { dongPhoiHopLoTrinh } = await import('../cases/systemClose.ts');
  const { KHOA_TU_DUYET } = await import('../migrate/prDot10Han.ts') as any;
  const head = nguoiVai('manager', luot.cn);
  const TU = 'Bước này vẫn cần làm';
  const goi = <T>(fn: () => T): T => { xoaNho(); try { const x = fn(); chayHenNgay(); return x; } finally { xoaNho(); } };
  /** Mở tuyến có bỏ `kinds`, trả thẻ đang chờ. */
  const choDuyet = (kinds: string[] = [MEETING]) => { boThiThat(); lenSos(); mo(gv, kinds.map((kind) => ({ kind, lyDo: LY }))); const the = theCho(); assert(the.length === 1, 'chưa có thẻ'); return the[0]; };
  const theCua = (id: number) => get('SELECT * FROM yeu_cau_duyet WHERE id = ?', id);
  const viecChinh = () => goi(() => cha.chaCuaLuot([luot.id]).get(luot.id).trangThai as string);
  const lamXong = (kinds: string[]) => { for (const k of kinds) conn.prepare("UPDATE viec_bao_ph SET trang_thai = 'xong' WHERE phoi_hop_id = ?").run(buoc(k).id);
    goi(() => { conn.prepare("UPDATE sos_coordination_actions SET status = 'done', performed_on = ? WHERE id IN (SELECT value FROM json_each(?))").run(TODAY, JSON.stringify(kinds.map((k) => buoc(k).id))); }); };
  /** Việc con của bước đang mở: hai phần Meeting (có người, có tin) hoặc việc TVV. */
  const coViecCon = (kind: string, tin: number) => {
    const b = buoc(kind);
    assert(b.status === 'pending' && !b.remove_reason_code && !b.remove_reason_text && !b.removed_at && d.ngayTheoGioVN(b.created_at) === TODAY, `bước ${kind} chưa chạy: ${JSON.stringify(b)}`);
    const phan = all("SELECT * FROM meeting_phan WHERE phoi_hop_id = ? AND trang_thai = 'mo'", b.id), tvv = all("SELECT * FROM viec_bao_ph WHERE phoi_hop_id = ? AND trang_thai = 'mo'", b.id);
    if (d.laMeetingCx(kind)) assert(phan.length === 2, `thiếu phần Meeting: ${phan.length}`);
    if (kind === 'talk_family') assert(tvv.length === 1, `việc TVV: ${tvv.length}`);
    const nhan = new Set(tinMoi(tin).map((n) => n.user_id));
    for (const u of [...phan.map(giuPhan), ...(tvv.length ? [luot.tvv] : [])]) assert(nhan.has(u), `${kind}: người #${u} không có tin việc mới`);
  };
  /** Lùi mọi mốc của lượt + thẻ `n` ngày: như thẻ đã chờ n ngày. */
  const luiNgay = (n: number) => { for (const c of ['created_at', 'removed_at']) conn.prepare(`UPDATE sos_coordination_actions SET ${c} = strftime('%Y-%m-%dT%H:%M:%fZ', ${c}, ?) WHERE attempt_id = ? AND ${c} IS NOT NULL`).run(`-${n} days`, luot.id); };

  check('N434-3a · Head duyệt: bước thành "Khác" + chữ GVCN gõ, người bỏ = Head, GVCN có tin, dòng chọn xong; Khôi phục thì bước chạy lại từ hôm nay (cả Trao đổi với PH)', () => {
    for (const kind of [MEETING, 'talk_family']) thu(() => {
      const the = choDuyet([kind]); luiNgay(2);
      const tin = mocTin();
      goi(() => yc.duyetYeuCau(head, the.id));
      const b = buoc(kind);
      assert(b.status === 'removed' && b.remove_reason_code === 'other' && b.remove_reason_text === LY && b.removed_by === head.userId, `bước: ${JSON.stringify(b)}`);
      assert(theCua(the.id).trang_thai === 'duyet' && dongChon().status === 'done', `thẻ ${theCua(the.id).trang_thai} · dòng chọn ${dongChon().status}`);
      assert(tinMoi(tin).some((n) => n.user_id === luot.gvcn && n.kind === 'duyet_ket_qua'), 'GVCN không có tin duyệt');
      assert(viecChinh() === 'mo', 'bước khác còn mở mà việc chính khép');
      const tin2 = mocTin();
      goi(() => cb.moLaiBuoc(gv, b.id));
      coViecCon(kind, tin2);
      assert(ma(() => cb.moLaiBuoc(gv, b.id)) === 409, 'Khôi phục lần hai không bị chặn');
    });
  });

  check('N434-3b · Head từ chối: mọi bước bị bỏ chạy, hạn tính từ lúc từ chối, việc con sinh, người làm có tin, GVCN có tin kèm lý do', () => thu(() => {
    const the = choDuyet(KS); luiNgay(2);
    const tin = mocTin();
    goi(() => yc.tuChoiYeuCau(head, the.id, TU));
    for (const k of KS) coViecCon(k, tin);
    assert(theCua(the.id).trang_thai === 'tu_choi' && dongChon().status === 'done' && viecChinh() === 'mo', 'thẻ / dòng chọn / việc chính sai');
    assert(tinMoi(tin).some((n) => n.user_id === luot.gvcn && n.kind === 'duyet_tu_choi' && String(n.title).includes(TU)), 'GVCN không có tin từ chối');
    assert(ma(() => yc.duyetYeuCau(head, the.id)) === 400, 'thẻ đã từ chối vẫn duyệt được');
  }));

  check('N434-3c · GVCN Rút lại: bước chạy như từ chối, không tin "từ chối"; Hoàn tác Rút: về chờ duyệt, việc vừa sinh mất; người khác không rút được; có người làm rồi thì không hoàn tác', () => {
    for (const kind of [MEETING, 'talk_family']) thu(() => {
      const the = choDuyet([kind]);
      const truoc = anhBang(), tin = mocTin();
      assert(ma(() => yc.rutYeuCau(head, the.id)) === 403, 'người khác rút được');
      assert(goi(() => yc.rutYeuCau(gv, the.id)).coTheHoanTac === true, 'rút không cho Hoàn tác');
      coViecCon(kind, tin);
      assert(theCua(the.id).trang_thai === 'tu_dong' && theCua(the.id).ly_do_dong === d.LY_DO_RUT && dongChon().status === 'done', 'thẻ / dòng chọn');
      assert(!tinMoi(tin).some((n) => n.user_id === luot.gvcn && String(n.kind).startsWith('duyet_')), 'rút mà báo từ chối');
      goi(() => yc.boRutYeuCau(gv, the.id));
      assert(anhBang() === truoc, `Hoàn tác rút không về y như trước:\n        ${khacNhau(truoc, anhBang())}`);
      goi(() => yc.rutYeuCau(gv, the.id));
      const v = d.laMeetingCx(kind) ? ['meeting', get('SELECT id FROM meeting_phan WHERE phoi_hop_id = ? LIMIT 1', buoc(kind).id).id] : ['bao_ph', get('SELECT id FROM viec_bao_ph WHERE phoi_hop_id = ?', buoc(kind).id).id];
      conn.prepare('INSERT INTO viec_binh_luan (loai, ref_id, nguoi_id, noi_dung, tao_luc) VALUES (?, ?, ?, ?, ?)').run(v[0], v[1], luot.tvv, 'Đã hẹn PH thứ Bảy', new Date().toISOString());
      const sau = anhBang();
      assert(ma(() => yc.boRutYeuCau(gv, the.id)) === 409 && anhBang() === sau, 'có người ghi mà Hoàn tác rút vẫn xoá việc');
    });
  });

  check('N434-3d · Head quá 3 ngày: máy làm theo GVCN đúng một lần; chưa quá hạn thì giữ', () => thu(() => {
    const the = choDuyet();
    const chay = () => goi(() => yc.quetYeuCau(TODAY));
    chay();
    assert(theCua(the.id).trang_thai === 'cho' && buoc(MEETING).remove_reason_code === 'cho_duyet_bo', 'chưa quá hạn mà đã đóng');
    conn.prepare("INSERT INTO demo_config (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(KHOA_TU_DUYET, d.addDaysIso(TODAY, -9));
    conn.prepare('UPDATE yeu_cau_duyet SET han_duyet = ? WHERE id = ?').run(d.addDaysIso(TODAY, -1), the.id);
    chay();
    const b = buoc(MEETING);
    assert(theCua(the.id).trang_thai === 'duyet' && theCua(the.id).nguoi_duyet === null, `thẻ: ${JSON.stringify(theCua(the.id))}`);
    assert(b.status === 'removed' && b.remove_reason_code === 'other' && b.remove_reason_text === LY && b.removed_by === null && dongChon().status === 'done', `bước: ${JSON.stringify(b)}`);
    const sau = anhBang(); chay();
    assert(anhBang() === sau, 'quét lần hai còn ghi');
    goi(() => yc.huyQuyetDinh(head, the.id));
    assert(theCua(the.id).trang_thai === 'cho' && buoc(MEETING).remove_reason_code === 'cho_duyet_bo' && dongChon().status === 'pending', 'Head huỷ quyết định của máy không về lúc chờ');
    chay();
    assert(theCua(the.id).trang_thai === 'cho', 'Head đã huỷ mà máy tự duyệt lại');
  }));

  check('N434-3e · Huỷ quyết định Duyệt / Từ chối: về đúng lúc chờ, Hoàn tác được; bước đã có người ghi thì huỷ Từ chối bị chặn, giữ nguyên', () => {
    const BO_TIN = ['yeu_cau_duyet', 'notifications'];
    const anh = () => { const x = JSON.parse(anhBang()); return JSON.stringify(x.map((v: any, i: number) => (BO_TIN.includes(BANG_DUNG[i]) ? [] : v))); };
    for (const kinds of [[MEETING], ['talk_family'], KS]) for (const quyet of ['duyệt', 'từ chối']) thu(() => {
      const the = choDuyet(kinds), truoc = anh();
      const kq = goi(() => (quyet === 'duyệt' ? yc.duyetYeuCau(head, the.id) : yc.tuChoiYeuCau(head, the.id, TU)));
      assert(kq.coTheHuy === true, `${quyet} ${kinds}: không có Hoàn tác`);
      const sau = anh();
      goi(() => yc.huyQuyetDinh(head, the.id));
      assert(anh() === truoc && theCua(the.id).trang_thai === 'cho' && theCho().length === 1, `huỷ ${quyet} ${kinds} không về như lúc chờ:\n        ${khacNhau(truoc, anh())}`);
      goi(() => yc.boHuyQuyetDinh(head, the.id));
      assert(anh() === sau, `Hoàn tác huỷ ${quyet} ${kinds}:\n        ${khacNhau(sau, anh())}`);
    });
    for (const [ten, lam] of [
      ['TVV ghi chưa liên hệ được', () => conn.prepare("INSERT INTO viec_bao_ph_lan (viec_id, ket_qua, ngay, ghi_chu, ghi_boi, ghi_luc) VALUES (?, 'chua_lien_he', ?, 'PH chưa nghe máy', ?, ?)").run(get('SELECT id FROM viec_bao_ph WHERE phoi_hop_id = ?', buoc('talk_family').id).id, TODAY, luot.tvv, new Date().toISOString())],
      ['bình luận', () => conn.prepare("INSERT INTO viec_binh_luan (loai, ref_id, nguoi_id, noi_dung, tao_luc) VALUES ('phoi_hop', ?, ?, 'Đã hẹn PH', ?)").run(buoc('talk_family').id, luot.tvv, new Date().toISOString())],
      ['đã làm xong', () => conn.prepare("UPDATE sos_coordination_actions SET status = 'done', performed_on = ? WHERE id = ?").run(TODAY, buoc('talk_family').id)],
    ] as [string, () => unknown][]) thu(() => {
      const the = choDuyet(['talk_family']);
      goi(() => yc.tuChoiYeuCau(head, the.id, TU));
      lam();
      const sau = anhBang(), loi = cau(() => goi(() => yc.huyQuyetDinh(head, the.id)));
      assert(loi.length > 10 && anhBang() === sau, `${ten}: "${loi}"`);
      assert(ma(() => yc.huyQuyetDinh(head, the.id)) === 409, `${ten}: không phải 409`);
    });
  });

  check('N434-3f · bỏ hết bước: chờ Head thì việc chính còn mở; duyệt xong việc chính tự khép; huỷ quyết định thì mở lại', () => thu(() => {
    const the = choDuyet(KS);
    assert(viecChinh() === 'mo', 'chưa duyệt mà việc chính khép');
    goi(() => yc.duyetYeuCau(head, the.id));
    assert(viecChinh() !== 'mo' && buocCua().every((r) => r.remove_reason_code === 'other'), 'duyệt bỏ hết mà việc chính còn mở');
    goi(() => yc.huyQuyetDinh(head, the.id));
    assert(viecChinh() === 'mo', 'huỷ duyệt mà việc chính không mở lại');
  }));

  check('N434-3g · bước còn tích xong trước khi Head trả lời: việc chính chờ thẻ; từ chối → bước chạy, việc chính mở; duyệt → khép', () => {
    for (const quyet of ['duyệt', 'từ chối']) thu(() => {
      const the = choDuyet();
      lamXong(KS.filter((k) => k !== MEETING));
      assert(viecChinh() === 'mo', 'còn chờ Head mà việc chính khép');
      const tin = mocTin();
      goi(() => (quyet === 'duyệt' ? yc.duyetYeuCau(head, the.id) : yc.tuChoiYeuCau(head, the.id, TU)));
      if (quyet === 'từ chối') coViecCon(MEETING, tin);
      assert((viecChinh() === 'mo') === (quyet === 'từ chối'), `${quyet}: việc chính ${viecChinh()}`);
    });
  });

  check('N434-3h · huỷ lượt, Lưu trữ HV, điểm đổi hết SOS khi thẻ đang chờ: thẻ tự đóng, bước giữ "đã bỏ" lý do hệ thống, không sinh việc', () => {
    for (const [ten, lam] of [
      ['huỷ lượt', () => thanHuyLuot(head, get('SELECT * FROM assessment_attempts WHERE id = ?', luot.id), 'Huỷ thử', heQuaHuyLuot(luot.id))],
      ['Lưu trữ', () => dongViecLuuTru(head.userId, luot.student_id, TODAY, 'luu_tru')],
      ['kết thúc lộ trình', () => dongPhoiHopLoTrinh([luot.cycle_id], TODAY)],
      ['điểm đổi', () => dongBo(0)],
    ] as [string, () => void][]) thu(() => {
      const the = choDuyet(), id = buoc(MEETING).id;
      goi(lam); goi(() => yc.quetYeuCau(TODAY));
      const b = get('SELECT * FROM sos_coordination_actions WHERE id = ?', id);
      assert(theCua(the.id).trang_thai === 'tu_dong', `${ten}: thẻ còn ${theCua(the.id).trang_thai}`);
      assert(b.status === 'removed' && String(b.remove_reason_code).startsWith('system_'), `${ten}: bước ${JSON.stringify(b)}`);
      assert(!all('SELECT 1 FROM meeting_phan WHERE phoi_hop_id = ?', id).length && dongChon().status !== 'pending', `${ten}: sinh việc / dòng chọn còn mở`);
      assert(ma(() => yc.duyetYeuCau(head, the.id)) === 400, `${ten}: thẻ đã đóng vẫn duyệt được`);
    });
  });

  check('N434-3i · Head chi nhánh khác, GVCN, TVV: không thấy thẻ, không duyệt / từ chối được; Head chi nhánh thấy tên bước + lý do, mở đúng tuyến', () => thu(() => {
    const the = choDuyet(KS.slice(0, 2));
    const hop = (p: any) => goi(() => JSON.stringify(yc.hopChoDuyet(p, {})));
    const truoc = anhBang();
    for (const p of [nguoiVai('manager', luot.cn, true), gv, loadPrincipal(luot.tvv)]) {
      assert(ma(() => yc.duyetYeuCau(p, the.id)) === 403 && ma(() => yc.tuChoiYeuCau(p, the.id, TU)) === 403, `#${p.userId} quyết được`);
      assert(!(() => { try { return hop(p); } catch (e: any) { if (e?.status !== 403) throw e; return ''; } })().includes(LY), `#${p.userId} thấy thẻ ở hộp`);
    }
    assert(anhBang() === truoc, 'bị chặn mà vẫn ghi');
    const t2 = hop(head);
    assert(t2.includes(LY) && KS.slice(0, 2).every((k) => t2.includes(d.tenViec(k))) && t2.includes(`viec=sos_cha:${luot.id}`), 'thẻ của Head thiếu tên bước / lý do / đường mở');
  }));

  check('N434-2l · điểm đổi làm bảng bước khác đi khi GVCN đang mở panel: gửi danh sách bước đã thấy thì 409, không chạy bước chưa thấy', () => thu(() => {
    boThiThat(); lenSos();
    const id = dongChon().id, thay = goi(() => cb.xemChon(gv, id)).buoc.map((b: any) => b.kind), truoc = anhBang();
    assert(ma(() => cb.moTuyen(gv, id, { updatedAt: null, bo: [], buoc: thay.slice(1) })) === 409 && ma(() => cb.moTuyen(gv, id, { updatedAt: null, bo: [], buoc: 'x' })) === 409 && anhBang() === truoc, 'danh sách cũ vẫn mở');
    goi(() => cb.moTuyen(gv, id, { updatedAt: null, bo: [], buoc: thay }));
    assert(dongChon().status === 'done', 'danh sách đúng mà không mở');
  }));

  check('N434-3k · Khôi phục một bước đang chờ duyệt: lấy khỏi thẻ, chạy như Rút; thẻ hết bước thì đóng', () => thu(() => {
    const hai = [MEETING, 'talk_family'], the = choDuyet(hai);
    assert(ma(() => cb.moLaiBuoc(loadPrincipal(luot.tvv), buoc(MEETING).id)) === 403, 'TVV Khôi phục được bước của GVCN');
    let tin = mocTin();
    goi(() => cb.moLaiBuoc(gv, buoc(MEETING).id)); coViecCon(MEETING, tin);
    const t2 = theCua(the.id);
    assert(t2.trang_thai === 'cho' && JSON.parse(t2.du_lieu).buoc.map((x: any) => x.id).join() === String(buoc('talk_family').id) && !t2.ly_do.includes(d.tenViec(MEETING)), `thẻ: ${JSON.stringify(t2)}`);
    assert(dongChon().status === 'pending', 'thẻ còn bước mà dòng chọn đã khép');
    tin = mocTin();
    goi(() => cb.moLaiBuoc(gv, buoc('talk_family').id)); coViecCon('talk_family', tin);
    assert(theCua(the.id).trang_thai === 'tu_dong' && dongChon().status === 'done', 'thẻ hết bước mà chưa đóng');
    assert(theCua(the.id).ly_do_dong === d.LY_DO_RUT, `người gửi khôi phục = rút: ${theCua(the.id).ly_do_dong}`);
    const the2 = choDuyet([MEETING]);
    goi(() => cb.moLaiBuoc(head, buoc(MEETING).id));
    assert(theCua(the2.id).trang_thai === 'tu_dong' && theCua(the2.id).ly_do_dong === d.LY_DO_KHOI_PHUC_BUOC, `Head khôi phục mà thẻ ghi "${theCua(the2.id).ly_do_dong}"`);
  }));

  check('N434-3l · thẻ tự đóng vì Lưu trữ HV / huỷ lượt, rồi HV / lượt trở lại: GVCN Khôi phục được bước đó, chạy đủ việc con; chưa trở lại thì chặn', () => {
    for (const kind of [MEETING, 'talk_family']) thu(() => {
      choDuyet([kind]);
      const id = buoc(kind).id, cuHv = get('SELECT status FROM students WHERE id = ?', luot.student_id).status;
      goi(() => dongViecLuuTru(head.userId, luot.student_id, TODAY, 'luu_tru')); goi(() => yc.quetYeuCau(TODAY));
      conn.prepare("UPDATE students SET status = 'inactive' WHERE id = ?").run(luot.student_id);
      assert(ma(() => cb.moLaiBuoc(gv, id)) === 409 && buoc(kind).status === 'removed', `${kind}: HV đang Lưu trữ mà Khôi phục được`);
      conn.prepare('UPDATE students SET status = ? WHERE id = ?').run(cuHv, luot.student_id);
      assert(d.boTheoThe(buoc(kind).remove_reason_code, buoc(kind).remove_reason_text), `${kind}: web không hiện Khôi phục`);
      const tin = mocTin();
      goi(() => cb.moLaiBuoc(gv, id)); coViecCon(kind, tin);
    });
    thu(() => {
      choDuyet([MEETING]); const id = buoc(MEETING).id;
      goi(() => thanHuyLuot(head, get('SELECT * FROM assessment_attempts WHERE id = ?', luot.id), 'Huỷ thử', heQuaHuyLuot(luot.id))); goi(() => yc.quetYeuCau(TODAY));
      assert(ma(() => cb.moLaiBuoc(gv, id)) >= 400 && buoc(MEETING).status === 'removed', 'lượt đã huỷ mà Khôi phục được');
    });
    thu(() => {   // bước đang chạy bị máy đóng (không qua thẻ): vẫn như cũ, không Khôi phục tay
      boThiThat(); lenSos(); mo(gv); const id = buocCua().find((x) => x.status === 'pending' && !d.laMeetingCx(x.kind) && x.kind !== 'talk_family').id;
      goi(() => dongViecLuuTru(head.userId, luot.student_id, TODAY, 'luu_tru'));
      assert(ma(() => cb.moLaiBuoc(gv, id)) === 400, 'bước máy đóng khi đang chạy lại Khôi phục tay được');
    });
  });

  /** MT sau lượt mẫu vừa chốt SOS → việc chưa làm của lượt mẫu khép "Thay bởi MTn". */
  const mtSau = () => {
    const cot = all('PRAGMA table_info(assessment_attempts)').map((c) => c.name).filter((c) => c !== 'id' && c !== 'attempt_no').join(', ');
    const id = Number(conn.prepare(`INSERT INTO assessment_attempts (attempt_no, ${cot}) SELECT (SELECT MAX(attempt_no) + 1 FROM assessment_attempts WHERE student_id = ?1), ${cot} FROM assessment_attempts WHERE id = ?2`)
      .run(luot.student_id, luot.id).lastInsertRowid);
    const moi = get('SELECT * FROM assessment_attempts WHERE id = ?', id);
    dongBo(MUC, moi); goi(() => yc.quetYeuCau(TODAY));
    return moi;
  };
  const CACH_MO = [['Mở lại việc chính', (p: any) => cha.hoanThanhCha(p, luot.id, { hoanTac: true })], ['Khôi phục dòng chọn', (p: any) => cb.moLaiBuoc(p, dongChon().id)]] as [string, (p: any) => unknown][];

  check('N434-3m · lượt chưa chọn bước bị MT mới thay, hoặc đóng vì Lưu trữ rồi HV học lại: Mở lại việc chính / Khôi phục thì chọn lại được từ hôm nay; Hoàn tác về đúng như trước', () => {
    const datHv = (tt: string) => conn.prepare('UPDATE students SET status = ? WHERE id = ?').run(tt, luot.student_id);
    const cuHv = get('SELECT status FROM students WHERE id = ?', luot.student_id).status;
    const luuTru = () => { goi(() => dongViecLuuTru(head.userId, luot.student_id, TODAY, 'luu_tru')); };
    for (const [ten, lam] of CACH_MO) for (const p of [gv, head]) for (const [vi, dong_, ma_] of [['MT mới', mtSau, 'system_thay_mt'], ['Lưu trữ', luuTru, 'system_luu_tru']] as [string, () => unknown, string][]) thu(() => {
      const o = `${ten} · ${vi} · #${p.userId}`;
      boThiThat(); lenSos(); luiNgay(6); dong_();
      assert(dongChon().status === 'removed' && dongChon().remove_reason_code === ma_ && viecChinh() !== 'mo', `${o}: chưa dựng được ca kẹt ${JSON.stringify(dongChon())}`);
      const truoc = anhBang();
      datHv('paused');
      assert(ma(() => lam(p)) >= 400 && anhBang() === truoc, `${o}: HV không học mà mở được`);
      datHv(cuHv);
      goi(() => lam(p));
      const c = dongChon(), han = d.addDaysIso(TODAY, 2), v = goi(() => cha.chaCuaLuot([luot.id]).get(luot.id));
      assert(c.status === 'pending' && !c.remove_reason_code && !c.remove_reason_text && !c.removed_at, `${o}: dòng chọn ${JSON.stringify(c)}`);
      assert(d.hanPhoiHop(c.kind, c.created_at, c.han_chon) === han && v.trangThai === 'mo' && v.han === han && v.viecChon === c.id, `${o}: việc chính ${JSON.stringify({ tt: v.trangThai, han: v.han, chon: v.viecChon })}`);
      assert(goi(() => cb.xemChon(p, c.id)).buoc.length === KS.length, `${o}: danh sách bước rỗng`);
      goi(() => cha.hoanThanhCha(p, luot.id, { nhanh: true }));
      assert(anhBang() === truoc, `${o}: Hoàn tác khác lúc trước:\n        ${khacNhau(truoc, anhBang())}`);
      goi(() => lam(p));
      dongBo(MUC);
      assert(dongChon().status === 'pending', `${o}: lưu lại điểm đóng mất dòng chọn`);
      mo(p);
      assert(dongChon().status === 'done' && buocCua().length === KS.length && viecChinh() === 'mo', `${o}: Mở tuyến ${buocCua().map((x) => `${x.kind}:${x.status}`)}`);
    });
    for (const [ten, lam] of CACH_MO) thu(() => {
      boThiThat(); lenSos(); dongBo(0);
      const truoc = anhBang();
      assert(ma(() => lam(gv)) >= 400 && anhBang() === truoc, `${ten}: điểm đổi hết SOS mà mở lại được`);
    });
    thu(() => {
      boThiThat(); lenSos(); mtSau();
      for (const [ten, lam] of CACH_MO) assert(ma(() => lam(loadPrincipal(luot.tvv))) === 403, `${ten}: TVV mở lại được`);
    });
  });

  check('N434-3n · bước đang chờ duyệt bỏ mà MT mới thay: Khôi phục được, chạy đủ việc con từ hôm nay (cả Trao đổi với PH); bước đang chạy bị thay vẫn Khôi phục như cũ', () => {
    for (const kind of [MEETING, 'talk_family']) thu(() => {
      const the = choDuyet([kind]); luiNgay(2); mtSau();
      const b = buoc(kind);
      assert(theCua(the.id).trang_thai === 'tu_dong' && b.remove_reason_code === 'system_thay_mt' && b.remove_reason_text === LY && dongChon().status === 'done', `${kind}: ${JSON.stringify(b)}`);
      const tin = mocTin();
      goi(() => cb.moLaiBuoc(gv, b.id)); coViecCon(kind, tin);
    });
    thu(() => {
      boThiThat(); lenSos(); mo(gv); luiNgay(2);
      const cu = buocCua().find((x) => x.status === 'pending' && !d.laMeetingCx(x.kind) && x.kind !== 'talk_family');
      mtSau();
      assert(buoc(cu.kind).remove_reason_code === 'system_thay_mt' && ma(() => cb.moLaiBuoc(gv, buoc('talk_family').id)) === 400, 'việc TVV đang chạy bị thay: TVV khôi phục, không phải GVCN');
      goi(() => cb.moLaiBuoc(gv, cu.id));
      assert(buoc(cu.kind).status === 'pending' && buoc(cu.kind).created_at === cu.created_at, `bước đang chạy bị thay: hạn đổi ${JSON.stringify(buoc(cu.kind))}`);
    });
  });

  // ---------------------------------------------------------------- Việc 4: máy mở sau hạn
  const { doiChieuSo } = await import('../ops/doiChieuSo.ts');
  const dem = () => goi(() => cb.moBuocQuaHan(luot.cn, TODAY) as number);
  /** SOS chốt `n` ngày trước, GVCN chưa chọn. */
  const chuaChon = (n: number) => { lenSos(); luiNgay(n); return dongChon(); };
  const mayMo = (id = luot.id) => all("SELECT * FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ? AND truong = 'chon_buoc'", id);
  /** Làm hỏng việc sinh bước của một lượt (null = mọi lượt). */
  const chanLuot = (id: number | null) => conn.exec(`CREATE TEMP TRIGGER hong_n434 BEFORE INSERT ON sos_coordination_actions WHEN ${id === null ? '1' : `NEW.attempt_id = ${id}`} BEGIN SELECT RAISE(ABORT, 'hỏng thử'); END`);
  const imLang = <T>(fn: () => T): { kq: T; loi: number } => { const cu = console.error; let loi = 0; console.error = () => { loi += 1; }; try { return { kq: fn(), loi }; } finally { console.error = cu; } };

  check('N434-4a · hôm nay = hạn: chưa mở; quá hạn: máy mở đủ bước, việc con + tin, hạn từ hôm nay, lịch sử "Máy", GVCN đúng một tin; Meeting sát ngày thi vẫn bỏ sẵn', () => {
    thu(() => {
      boThiThat(); chuaChon(2);
      const truoc = anhBang();
      dem();
      assert(anhBang() === truoc, `đúng ngày hạn mà máy đã mở:\n        ${khacNhau(truoc, anhBang())}`);
      luiNgay(1);
      const tin = mocTin();
      dem();
      const c = dongChon();
      assert(c.status === 'done' && c.performed_by === null && c.performed_on === TODAY, `dòng chọn: ${JSON.stringify(c)}`);
      assert(buocCua().length === KS.length && viecChinh() === 'mo' && theCho().length === 0, `bước: ${buocCua().map((x) => `${x.kind}:${x.status}`)}`);
      for (const k of KS) coViecCon(k, tin);
      const ls = mayMo(), cua = tinMoi(tin).filter((n) => n.user_id === luot.gvcn && /hệ thống mở/i.test(n.title));
      assert(ls.length === 1 && ls[0].boi === null && ls[0].cu === null && KS.every((k) => ls[0].moi.includes(d.tenViec(k))), `lịch sử: ${JSON.stringify(ls)}`);
      assert(d.nhanHanhDongNhatKy('sos_coordination.may_mo').startsWith('Hệ thống mở đủ bước') && get("SELECT COUNT(*) n FROM audit_logs WHERE action = 'sos_coordination.may_mo' AND actor_user_id IS NULL AND entity_id = ?", luot.id).n === 1, 'nhật ký thiếu "Hệ thống mở đủ bước"');
      assert(cua.length === 1 && cua[0].duong === `/cong-viec?viec=sos_cha:${luot.id}`, `tin GVCN: ${JSON.stringify(cua)}`);
    });
    thu(() => {
      thiThatSau(10); chuaChon(3);
      dem();
      const b = buoc(MEETING);
      assert(b.status === 'removed' && b.remove_reason_code === d.LY_DO_THI_GAN && KS.filter((k) => k !== MEETING).every((k) => buoc(k).status === 'pending') && mayMo()[0].cu.includes(d.tenViec(MEETING)), `Meeting sát ngày thi: ${JSON.stringify(b)}`);
    });
  });

  check('N434-4b · chạy đêm hai lần: không trùng; tuyến GVCN đã mở (cả khi thẻ đang chờ) thì máy không đụng', () => {
    thu(() => { boThiThat(); chuaChon(3); dem(); const sau = anhBang(); dem(); assert(anhBang() === sau && mayMo().length === 1, khacNhau(sau, anhBang())); });
    thu(() => { choDuyet(); luiNgay(5); const sau = anhBang(); dem(); assert(anhBang() === sau, khacNhau(sau, anhBang())); });
  });

  check('N434-4c · lớp chưa có GVCN: máy vẫn mở đủ bước; chi nhánh khác không đụng', () => thu(() => {
    boThiThat(); chuaChon(3);
    conn.prepare("UPDATE teacher_assignments SET status = 'ended' WHERE class_id = ? AND is_core = 1").run(luot.lop);
    const truoc = anhBang();
    goi(() => cb.moBuocQuaHan(get('SELECT id FROM branches WHERE id != ? ORDER BY id', luot.cn).id, TODAY));
    assert(anhBang() === truoc, 'chi nhánh khác mà mở');
    dem();
    assert(dongChon().status === 'done' && KS.every((k) => buoc(k).status === 'pending'), 'lớp chưa có GVCN: chưa mở');
  }));

  /* Đợt 90 (N625): hạn việc chọn = ngày chốt + 2, chỉ cho việc sinh từ ngày lên bản. T2 04/01/27. */
  const datMoc90 = (v: string | null) => { if (v === null) conn.prepare('DELETE FROM demo_config WHERE key = ?').run(d.KHOA_HAN_DOT90); else setConfig(d.KHOA_HAN_DOT90, v); xoaNho(); xoaNhoHan(); };
  const voiMoc90 = (v: string | null, fn: () => void) => { const cu = get('SELECT value v FROM demo_config WHERE key = ?', d.KHOA_HAN_DOT90)?.v ?? null; try { datMoc90(v); fn(); } finally { datMoc90(cu); } };

  check('90a-3a · chốt thứ Hai hạn hết thứ Tư (chốt 23:30 giờ VN vẫn là thứ Hai); việc sinh trước ngày lên bản và lúc chưa có mốc giữ + 1; hạn tự đặt vẫn thắng', () => {
    const han = (luc: string, chon: string | null = null) => d.hanPhoiHop('chon_buoc_sos', luc, chon), T2 = '2027-01-04T03:00:00.000Z', KHUYA = '2027-01-04T16:30:00.000Z', SANG = '2027-01-04T17:30:00.000Z';
    const bo = () => [han(T2), han(KHUYA), han(SANG), han(T2, '2027-02-01')].join();
    voiMoc90('2027-01-04', () => assert(bo() === '2027-01-06,2027-01-06,2027-01-07,2027-02-01', `từ mốc: ${bo()}`));
    voiMoc90('2027-01-05', () => assert(bo() === '2027-01-05,2027-01-05,2027-01-07,2027-02-01', `trước mốc: ${bo()}`));
    voiMoc90(null, () => assert(bo() === '2027-01-05,2027-01-05,2027-01-06,2027-02-01', `chưa migrate: ${bo()}`));
    assert(han(T2) === '2027-01-06', `DB mới: ${han(T2)}`);
  });

  check('90a-3b · việc sinh trước ngày lên bản: đêm sau hạn cũ máy vẫn mở; cùng ngày chốt mà sinh từ mốc thì chưa mở; việc chính, tuyến, việc chọn ra cùng một hạn', () => {
    for (const [moc, mo_, k] of [[d.addDaysIso(TODAY, -1), true, 1], [d.addDaysIso(TODAY, -2), false, 2]] as [string, boolean, number][]) thu(() => voiMoc90(moc, () => {
      boThiThat(); const c = chuaChon(2), han = d.addDaysIso(d.ngayTheoGioVN(c.created_at), k);
      const ds = [d.hanPhoiHop(c.kind, c.created_at, c.han_chon), goi(() => cha.chaCuaLuot([luot.id]).get(luot.id)).han, goi(() => cb.xemChon(gv, c.id)).han];
      assert(ds.every((x) => x === han), `mốc ${moc}: ${ds} ≠ ${han}`);
      dem();
      assert((dongChon().status === 'done') === mo_, `mốc ${moc}: ${dongChon().status}`);
    }));
  });

  check('90a-3c · migrate hai lần: một khoá = ngày lên bản lần đầu, không sửa dòng việc nào', () => {
    const khoa = () => all('SELECT value v FROM demo_config WHERE key = ?', d.KHOA_HAN_DOT90).map((r) => r.v).join(), chup = () => JSON.stringify(all('SELECT * FROM sos_coordination_actions ORDER BY id'));
    const ngayCu = getConfig('demo_date');
    assert(khoa() === '', `DB mới: ${khoa()}`);
    migrate();
    voiMoc90(null, () => { try {
      const nen = chup();
      setConfig('demo_date', '2027-01-04'); xoaNho(); migrate(); assert(khoa() === '2027-01-04', `lần đầu: ${khoa()}`);
      setConfig('demo_date', '2027-01-08'); xoaNho(); migrate(); assert(khoa() === '2027-01-04' && chup() === nen, `lần hai: ${khoa()}`);
    } finally { setConfig('demo_date', ngayCu); } });
  });

  check('N434-4e · hàm đêm: GVCN vừa mở tuyến lúc máy đang chạy thì máy bỏ qua; lượt của lộ trình đã thi thật thì không mở', () => {
    thu(() => {
      boThiThat(); const r = chuaChon(3);
      const cu = conn.prepare.bind(conn);
      let lan = 0;   // GVCN bấm Mở tuyến ngay sau khi máy đọc danh sách
      (conn as any).prepare = (sql: string) => {
        const st = cu(sql);
        if (lan || !sql.includes(`c.kind = '${d.KIND_CHON_BUOC}' AND c.status = 'pending'`)) return st;
        lan = 1;
        return { all: (...a: any[]) => { const ds = st.all(...a); cu("UPDATE sos_coordination_actions SET status = 'done', performed_by = ? WHERE id = ?").run(luot.gvcn, r.id); return ds; } };
      };
      try { assert(dem() === 0 && lan === 1, 'máy vẫn mở'); } finally { delete (conn as any).prepare; }
      assert(dongChon().performed_by === luot.gvcn && !mayMo().length, `dòng chọn bị máy ghi đè: ${JSON.stringify(dongChon())}`);
    });
    thu(() => {
      boThiThat(); chuaChon(3);
      conn.prepare('UPDATE learning_cycles SET thi_that_khong_thi = 1, buoc_tiep = NULL WHERE id = ?').run(luot.cycle_id);
      assert(dem() === 0 && dongChon().status === 'pending', 'mở tuyến cho lượt đã thi thật');
    });
  });

  check('N434-4d · một lượt lỗi không chặn lượt khác, không chặn sổ việc; bước máy mở vào sổ ngay đêm đó', () => {
    const khac = ung.find((a) => a.id !== luot.id && a.student_id !== luot.student_id && a.cn === luot.cn && (() => { const r = resultOf(a); return !!r.sosLevel && !r.kckDuoi && !kckCuaLuot(a); })());
    assert(khac, 'seed: cần hai lượt SOS cùng chi nhánh');
    thu(() => {
      boThiThat(); chuaChon(3);
      xoaViec(khac.id); dongBo(resultOf(khac).sosLevel, khac);
      conn.prepare("UPDATE sos_coordination_actions SET created_at = strftime('%Y-%m-%dT%H:%M:%fZ', created_at, '-3 days') WHERE attempt_id = ?").run(khac.id);
      chanLuot(luot.id);
      const { loi } = imLang(dem);
      assert(loi === 1 && dongChon().status === 'pending' && buocCua().length === 0, `lượt hỏng phải còn nguyên (log ${loi} lỗi)`);
      assert(get("SELECT status FROM sos_coordination_actions WHERE attempt_id = ? AND kind = 'chon_buoc_sos'", khac.id).status === 'done', 'lượt lành bị chặn theo');
    });
    const so = () => all("SELECT khoa FROM nghia_vu WHERE loai = 'viec' AND chi_nhanh = ? AND khong_tinh IS NULL AND xong_luc IS NULL", luot.cn).map((r) => r.khoa as string);
    const demDu = () => goi(() => doiChieuSo(TODAY, [luot.cn], false));
    thu(() => {
      boThiThat(); chuaChon(3); conn.prepare("DELETE FROM nghia_vu WHERE loai = 'viec' AND chi_nhanh = ?").run(luot.cn);
      demDu();
      const ds = so(), phan = all('SELECT id FROM meeting_phan WHERE phoi_hop_id = ?', buoc(MEETING).id);
      assert(phan.length === 2 && phan.every((x) => ds.some((k) => k.startsWith('viec:meeting_') && k.endsWith(`:${x.id}`))), `việc Meeting chưa vào sổ: ${ds.filter((k) => k.includes('meeting')).slice(0, 6)}`);
    });
    thu(() => {
      boThiThat(); chuaChon(3); conn.prepare("DELETE FROM nghia_vu WHERE loai = 'viec' AND chi_nhanh = ?").run(luot.cn);
      chanLuot(null);
      imLang(demDu);
      assert(dongChon().status === 'pending' && so().length > 0, 'lỗi mở bước làm hỏng sổ việc');
    });
  });

  /* ------------------------------------------------------------------ Việc 5 · các nơi đọc */
  const ty: any = await import('../yThuc/tuyen.ts');
  const { datLaiHanKhiHocTiep: hocTiep } = await import('../cases/hanChuyenLop.ts');
  const { nhomTheoLoai } = { nhomTheoLoai: (g: string) => d.NHAN_LOAI_VIEC[g] ?? g };
  const cuaToi = (uid: number) => goi(() => myWork(loadPrincipal(uid), {}) as any);
  const dongSos = (uid: number, id = luot.id) => (cuaToi(uid).dong as any[]).filter((x) => x.key === `sos_cha:${id}`);
  const chonCua = (uid: number) => khoaViec(uid).filter((k) => k === `phoi_hop_viec:${dongChon().id}`).length;
  const buocGvcn = () => buocCua().filter((x) => x.status === 'pending' && !d.laMeetingCx(x.kind) && x.kind !== 'talk_family');
  const tuyen = (p = gv) => goi(() => ty.dungTuyen(p, { loai: 'phoi_hop', khoa: String(luot.id) }) as any);
  /** Số việc của GVCN ở tab Công việc · Tổng quan / badge · chuông — phải cùng một số. */
  const baSo = () => {
    const kq = cuaToi(luot.gvcn), dong = d.dongCuaToi(kq.dong), tab = d.demDongViec(dong);
    const loai = d.gomViecChuong(kq.dong, TODAY) as any[];
    const chuong = [loai.reduce((n, l) => n + l.n, 0), loai.reduce((n, l) => n + l.quaHan + l.ganHan, 0)];
    assert(tab.n === kq.summary.viec && chuong[0] === tab.n && chuong[1] === kq.summary.canLamNgay, `tab ${tab.n} · Tổng quan ${kq.summary.viec} / ${kq.summary.canLamNgay} · chuông ${chuong}`);
    return tab.n as number;
  };

  check('N434-5a · số việc GVCN: tab = Tổng quan = chuông lúc chưa chọn, chờ duyệt, đã duyệt; mỗi lượt SOS một dòng, đếm việc chính + từng bước của GVCN (N583), bước của GVCN xong hết thì hết việc dù thẻ còn chờ', () => {
    thu(() => {
      boThiThat(); xoaViec(luot.id);
      const nen = baSo();
      lenSos();
      assert(baSo() === nen + 1, `chưa chọn: ${baSo()} (nền ${nen})`);
      const [r] = dongSos(luot.gvcn);
      assert(r?.chonBuoc === true && r.tieuDe === `Chọn bước SOS · ${r.studentName}` && r.contextLabel.startsWith(`MT${luot.attempt_no}`), `dòng chưa chọn: ${JSON.stringify([r?.tieuDe, r?.contextLabel, r?.chonBuoc])}`);
      assert(r.due === d.addDaysIso(d.ngayTheoGioVN(dongChon().created_at), 2), `hạn dòng chưa chọn: ${r.due}`);
      assert(chonCua(luot.gvcn) === 1, 'GVCN không giữ việc chọn');
      const the = choDuyet();
      const buoc = buocGvcn().length;
      assert(buoc > 0 && baSo() === nen + 1 + buoc, `chờ duyệt: ${baSo()} (nền ${nen}, ${buoc} bước)`);
      const [s] = dongSos(luot.gvcn);
      assert(!s.chonBuoc && s.tieuDe === `SOS · ${s.studentName}` && s.due === d.hanChuNhat(buocGvcn()[0].created_at, 4), `đã chọn: ${JSON.stringify([s.tieuDe, s.due, s.chonBuoc])}`);
      assert(chonCua(luot.gvcn) === 0, 'dòng chọn đã mở vẫn là việc');
      goi(() => yc.duyetYeuCau(head, the.id));
      assert(baSo() === nen + 1 + buoc && chonCua(luot.gvcn) === 0, `đã duyệt: ${baSo()}`);
    });
    thu(() => {
      boThiThat(); xoaViec(luot.id);
      const nen = baSo();
      choDuyet(); lamXong(buocGvcn().map((x) => x.kind));
      assert(baSo() === nen && dongSos(luot.gvcn).length === 0 && viecChinh() === 'mo', `GVCN hết bước, thẻ còn chờ: ${baSo()} việc (nền ${nen}), việc chính ${viecChinh()}`);
      conn.prepare("UPDATE sos_coordination_actions SET created_at = strftime('%Y-%m-%dT%H:%M:%fZ', created_at, '-20 days') WHERE id = ?").run(dongChon().id);
      assert(baSo() === nen, 'dòng chọn chờ duyệt thành việc quá hạn');
    });
  });

  const lopKhac = get(`SELECT c.id, ta.user_id AS gvcn FROM classes c JOIN teacher_assignments ta ON ta.class_id = c.id AND ta.is_core = 1 AND ta.status = 'active'
    WHERE c.branch_id = ? AND c.status = 'active' AND c.is_fast_track = 1 AND c.id != ? AND ta.user_id != ?
      AND NOT EXISTS (SELECT 1 FROM teacher_assignments t2 WHERE t2.class_id = ? AND t2.user_id = ta.user_id AND t2.status = 'active') ORDER BY c.id LIMIT 1`, luot.cn, luot.lop, luot.gvcn, luot.lop);

  check('N434-5a2 · cùng lớp hai HV chưa chọn: một dòng "2 HV" mở ra từng HV, đếm 2; người được Head giao việc chính không thấy chữ "Chọn bước"', () => {
    const ban = ung.find((a) => a.lop === luot.lop && a.student_id !== luot.student_id && resultOf(a).sosLevel && !resultOf(a).kckDuoi && !kckCuaLuot(a));
    assert(ban, 'seed: cần hai HV SOS cùng lớp');
    thu(() => {
      boThiThat(); xoaViec(ban.id); xoaViec(luot.id);
      const nen = baSo();
      lenSos(); dongBo(resultOf(ban).sosLevel, ban);
      assert(baSo() === nen + 2, `đếm: ${baSo()} (nền ${nen})`);
      const hai = [...dongSos(luot.gvcn), ...dongSos(luot.gvcn, ban.id)];
      const ra = d.gopDeHien(hai, nhomTheoLoai, TODAY) as any[];
      assert(ra.length === 1 && ra[0].gopHien && ra[0].con.length === 2 && ra[0].chonBuoc === true && /2 HV/.test(ra[0].tieuDe) && /Chọn bước SOS/.test(ra[0].tieuDe), `dòng nhóm: ${JSON.stringify(ra.map((x) => [x.tieuDe, x.con?.length]))}`);
      assert(d.donViDem(ra).length === 2 && new Set(ra[0].con.map((c: any) => c.key)).size === 2, 'nhóm phải đếm từng HV');
      mo(gv);
      assert((d.gopDeHien([...dongSos(luot.gvcn), ...dongSos(luot.gvcn, ban.id)], nhomTheoLoai, TODAY) as any[]).every((x) => !x.gopHien), 'việc chính đã mở vẫn đứng riêng');
    });
    thu(() => {
      boThiThat(); lenSos();
      const khac = loadPrincipal(lopKhac.gvcn);
      conn.prepare('INSERT INTO viec_sos_cha (attempt_id, phu_trach_id) VALUES (?, ?) ON CONFLICT(attempt_id) DO UPDATE SET phu_trach_id = excluded.phu_trach_id').run(luot.id, khac.userId);
      const [r] = dongSos(khac.userId);
      assert(r && !r.chonBuoc && r.tieuDe.startsWith('SOS · ') && chonCua(khac.userId) === 0, `người được giao: ${JSON.stringify([r?.tieuDe, r?.chonBuoc])}`);
      assert(chonCua(luot.gvcn) === 1, 'GVCN mất việc chọn khi Head giao việc chính');
    });
  });

  const doiGvcn = (lop: number, moi: number) => {
    conn.prepare("UPDATE teacher_assignments SET status = 'ended', effective_to = ? WHERE class_id = ? AND is_core = 1 AND status = 'active'").run(d.addDaysIso(TODAY, -1), lop);
    const cot = all('PRAGMA table_info(teacher_assignments)').map((c) => c.name).filter((c) => !['id', 'user_id', 'status', 'effective_from', 'effective_to'].includes(c));
    conn.prepare(`INSERT INTO teacher_assignments (user_id, status, effective_from, effective_to, ${cot.join(', ')}) SELECT ?, 'active', ?, NULL, ${cot.join(', ')} FROM teacher_assignments WHERE class_id = ? AND is_core = 1 ORDER BY id DESC LIMIT 1`).run(moi, TODAY, lop);
  };
  check('N434-5a3 · việc chọn bước Head giao tay: người được giao có việc lúc chưa chọn, mở tuyến có bước chờ duyệt thì hết việc', () => thu(() => {
    boThiThat(); lenSos();
    conn.prepare('UPDATE sos_coordination_actions SET phu_trach_id = ? WHERE id = ?').run(lopKhac.gvcn, dongChon().id);
    assert(chonCua(lopKhac.gvcn) === 1 && chonCua(luot.gvcn) === 0, `chưa chọn: được giao ${chonCua(lopKhac.gvcn)}, GVCN ${chonCua(luot.gvcn)}`);
    choDuyet();   // dựng lượt lại từ đầu → giao lại
    conn.prepare('UPDATE sos_coordination_actions SET phu_trach_id = ? WHERE id = ?').run(lopKhac.gvcn, dongChon().id);
    assert(dongChon().status === 'pending' && chonCua(lopKhac.gvcn) === 0, 'đã mở tuyến mà việc chọn vẫn ở người được giao');
  }));

  check('N434-5b · đổi GVCN khi chưa chọn: người mới thấy và mở được tuyến, người cũ không còn việc, không mở được', () => thu(() => {
    assert(lopKhac, 'seed: cần GVCN khác cùng chi nhánh');
    boThiThat(); lenSos(); doiGvcn(luot.lop, lopKhac.gvcn);
    assert(chonCua(lopKhac.gvcn) === 1 && dongSos(lopKhac.gvcn)[0]?.chonBuoc === true, 'GVCN mới không thấy việc chọn');
    assert(chonCua(luot.gvcn) === 0 && dongSos(luot.gvcn).length === 0, 'GVCN cũ còn việc chọn');
    assert(ma(() => mo(loadPrincipal(luot.gvcn))) === 403, 'GVCN cũ vẫn mở được tuyến');
    assert(ma(() => mo(loadPrincipal(lopKhac.gvcn))) === 0 && buocCua().length >= 3, 'GVCN mới không mở được tuyến');
  }));

  check('N434-5c · HV chuyển lớp khi chưa chọn: việc chọn và việc chính theo GVCN lớp mới, GVCN lớp cũ không còn', () => thu(() => {
    boThiThat(); lenSos();
    const cot = all('PRAGMA table_info(enrollments)').map((c) => c.name).filter((c) => !['id', 'class_id', 'status', 'started_at', 'ended_at'].includes(c));
    conn.prepare(`INSERT INTO enrollments (class_id, status, started_at, ended_at, ${cot.join(', ')}) SELECT ?, 'transferred', started_at, ?, ${cot.join(', ')} FROM enrollments WHERE student_id = ? AND class_id = ? AND status = 'active'`).run(lopKhac.id, TODAY, luot.student_id, luot.lop);
    /* dòng vừa chép mang lớp mới: đổi vai hai dòng — dòng cũ đóng ở lớp cũ, dòng mới đang học lớp mới. */
    const moi = get("SELECT id FROM enrollments WHERE student_id = ? AND class_id = ? AND status = 'transferred' ORDER BY id DESC LIMIT 1", luot.student_id, lopKhac.id).id;
    conn.prepare("UPDATE enrollments SET status = 'transferred', ended_at = ? WHERE student_id = ? AND class_id = ? AND status = 'active'").run(TODAY, luot.student_id, luot.lop);
    conn.prepare("UPDATE enrollments SET status = 'active', ended_at = NULL, started_at = ? WHERE id = ?").run(TODAY, moi);
    assert(chonCua(lopKhac.gvcn) === 1 && dongSos(lopKhac.gvcn)[0]?.chonBuoc === true, `GVCN lớp mới: ${chonCua(lopKhac.gvcn)} việc chọn, ${dongSos(lopKhac.gvcn).length} dòng`);
    assert(chonCua(luot.gvcn) === 0 && dongSos(luot.gvcn).length === 0, 'GVCN lớp cũ còn việc chọn');
    assert(goi(() => cha.chaCuaLuot([luot.id]).get(luot.id)).phuTrach.id === lopKhac.gvcn, 'việc chính chưa theo GVCN lớp mới');
    assert(ma(() => mo(loadPrincipal(lopKhac.gvcn))) === 0, 'GVCN lớp mới không mở được tuyến');
  }));

  check('N434-5d · hồ sơ HV, bảng Phối hợp SOS, báo cáo phoi-hop-*: dòng chọn không là một bước; lượt chưa chọn / chờ duyệt vẫn là "đang xử lý"', () => {
    const luotO = (ds: any[]) => ds.find((x) => x.attemptId === luot.id);
    const dongLop = () => (goi(() => ph.dongPhoiHopLop([luot.lop])) as any[])[0]?.pendingCount ?? 0;
    let nenLop = 0;
    const bao = (id: string) => (goi(() => ph.phoiHopMetric(head, id, {}).ids) as number[]).includes(luot.id);
    const xem = (ten: string, soBuoc: number, xong: boolean) => {
      for (const [noi, r] of [['hồ sơ HV', luotO(goi(() => ph.coordinationOfStudent(gv, luot.student_id).rows))], ['bảng lớp', luotO(goi(() => ph.coordinationOfClass(gv, luot.lop, { includeDone: true }).rows))]] as [string, any][]) {
        assert(r && r.actions.length === soBuoc && !r.actions.some((x: any) => x.kind === 'chon_buoc_sos'), `${ten} · ${noi}: ${JSON.stringify(r?.actions.map((x: any) => x.kind))}`);
        assert(r.summary.complete === xong, `${ten} · ${noi}: complete ${r.summary.complete}`);
      }
      assert(bao('phoi-hop-dang-xu-ly') === !xong && bao('phoi-hop-hoan-thanh') === xong && bao('phoi-hop-luot-sos'), `${ten}: báo cáo đang ${bao('phoi-hop-dang-xu-ly')} xong ${bao('phoi-hop-hoan-thanh')}`);
      assert(dongLop() === nenLop + (xong ? 0 : 1), `${ten}: dòng lớp ${dongLop()} (nền ${nenLop})`);
    };
    thu(() => {
      boThiThat(); xoaViec(luot.id); nenLop = dongLop(); lenSos(); xem('chưa chọn', 0, false);
      const the = choDuyet(); xem('chờ duyệt', KS.length, false);
      luiNgay(30);
      assert(!bao('phoi-hop-qua-han') || buocGvcn().length > 0, 'quá hạn');
      lamXong(KS.filter((k) => k !== MEETING)); xem('bước còn lại xong, thẻ chờ', KS.length, false);
      assert(!bao('phoi-hop-qua-han'), 'dòng chọn chờ duyệt bị tính quá hạn');
      goi(() => yc.duyetYeuCau(head, the.id)); xem('đã duyệt', KS.length, true);
    });
    thu(() => {   // SOS hết khi chưa chọn: lượt không còn là "chưa xong"
      boThiThat(); lenSos(); dongBo(0 as any); if (dongChon().status !== 'removed') dongBo(null as any);
      assert(dongChon().status === 'removed', 'dòng chọn chưa khép');
      const r = luotO(goi(() => ph.coordinationOfClass(gv, luot.lop, {}).rows));
      assert(!r, 'lượt hết SOS còn ở "chưa hoàn thành"');
    });
  });

  const soCase = (x: any): number => x.cha.cases.length;   // Đợt 41b: bước chọn đếm cả kỹ năng của lượt
  check('N434-5d2 · Tuyến: bước đầu "Chọn bước SOS" (người · 2/3 bước · ngày; máy mở = "Máy"); bước bỏ "Chờ Head duyệt bỏ" kèm hạn + lý do; "Xong n/m" không đếm hai thứ đó', () => {
    thu(() => {
      boThiThat(); lenSos();
      const t = tuyen(), ds = t.buoc.filter((b: any) => b.khoa !== 'len_sos');
      assert(ds.length === 1 && ds[0].ten === 'Chọn bước SOS' && ds[0].trangThai === 'dang' && ds[0].laToi && ds[0].han === d.addDaysIso(d.ngayTheoGioVN(dongChon().created_at), 2) && !ds[0].cungLuc, `chưa chọn: ${JSON.stringify(ds)}`);
      const nguoiHop = cb.xemChon(gv, dongChon().id).buoc.find((b: any) => b.kind === MEETING).nguoi[0].ten;   // người chưa nhận việc vẫn ghi tên như lúc chọn
      const gvc = giao.xemGiaoViec(gv, 'phoi_hop', dongChon().id);
      assert(gvc.chonBuoc === dongChon().attempt_id && !gvc.choBo, `mở từ hồ sơ không ra khối chọn bước: ${gvc.chonBuoc}`);
      const the = choDuyet();
      const xem = (p = gv) => { const x = tuyen(p), b = x.buoc.filter((y: any) => y.khoa !== 'len_sos'); return { x, dau: b[0], bo: b.find((y: any) => y.them?.choBo), con: b.slice(1) }; };
      const { x, dau, bo, con } = xem();
      assert(dau.ten === 'Chọn bước SOS' && dau.trangThai === 'xong' && dau.chiTiet === `${KS.length - 1 + soCase(x)}/${KS.length + soCase(x)}` && dau.nguoi === gv.fullName && dau.laToi && dau.ngay === d.ngayTheoGioVN(new Date().toISOString()) && !dau.cungLuc, `bước đầu: ${JSON.stringify(dau)}`);
      assert(bo && bo.trangThai === 'tam_dung' && bo.chiTiet === 'Chờ Head duyệt bỏ' && bo.han === null && bo.viec?.id === buoc(MEETING).id && bo.nguoi === nguoiHop, `bước chờ duyệt: ${JSON.stringify(bo)}`);
      assert(JSON.stringify(bo.them.choBo) === JSON.stringify({ yc: the.id, han: the.han_duyet, lyDo: LY, xin: luot.gvcn }), `thẻ ở bước: ${JSON.stringify(bo.them.choBo)}`);
      assert(con.filter((b: any) => !b.them?.choBo).every((b: any) => b.trangThai === 'dang'), 'bước còn tích không chạy');
      assert(giao.xemGiaoViec(gv, 'phoi_hop', buoc(MEETING).id).choBo === true, 'panel của bước chờ duyệt vẫn ghi "Đã bỏ"');
      assert(!/Chọn bước SOS/.test(x.cha.moTa ?? '') && /GVCN:/.test(x.cha.moTa ?? ''), `mô tả việc chính: ${x.cha.moTa}`);
      const dem = con.filter((b: any) => !b.them?.choBo && !(b.cha && b.cungLuc)).length;
      assert(x.xong === 0 && x.tong === dem && x.buoc.filter((b: any) => b.khongDem).length === 2, `Xong ${x.xong}/${x.tong}, cần 0/${dem}`);
      assert(x.soDang === dem, `"+n bước" ở hồ sơ đếm cả bước chờ duyệt bỏ: ${x.soDang}, cần ${dem}`);
      const r = dongSos(luot.gvcn)[0];
      assert(r.conXong === 0 && r.conTong === dem, `dòng Công việc ${r.conXong}/${r.conTong}`);
      assert(xem(loadPrincipal(luot.tvv)).dau.nguoi === gv.fullName, 'TVV không thấy ai chọn');
      goi(() => yc.duyetYeuCau(head, the.id));
      const sau = tuyen();
      assert(sau.buoc.find((b: any) => b.viec?.id === buoc(MEETING).id && b.viec?.loai === 'phoi_hop')?.trangThai === 'bo' && sau.tong === dem, `đã duyệt: ${sau.xong}/${sau.tong}`);
      const tenBo = (t: any) => t.buoc.find((b: any) => b.viec?.id === buoc(MEETING).id && b.viec?.loai === 'phoi_hop')?.ten;
      assert(tenBo(sau) === tenBo(x), `duyệt xong tên bước đổi: "${tenBo(x)}" → "${tenBo(sau)}"`);
    });
    thu(() => {   // tích hết · máy mở · lượt cũ
      boThiThat(); lenSos(); mo(gv);
      { const x = tuyen(), n = KS.length + soCase(x); assert(x.buoc.find((b: any) => b.khoa !== 'len_sos').chiTiet === `${n}/${n}`, 'tích hết'); }
      chuaChon(3); imLang(dem);
      const m = tuyen().buoc.find((b: any) => b.khoa !== 'len_sos');
      assert(m.ten === 'Chọn bước SOS' && m.trangThai === 'xong' && m.nguoi === null && !m.laToi && m.may === true, `máy mở: ${JSON.stringify(m)}`);
      xoaViec(luot.id); ph.TU_CHON.bat = true; dongBo(MUC); ph.TU_CHON.bat = false;
      assert(!tuyen().buoc.some((b: any) => /Chọn bước/.test(b.ten)), 'lượt cũ không có bước chọn');
    });
  });

  check('N434-5e · `/my-work` của GVCN: ba lúc không nhiều câu hơn lượt cũ', () => thu(() => {
    boThiThat();
    const so = () => { xoaNho(); return chayTrongRequest('GET', () => { const a = soCauSql(); myWork(loadPrincipal(luot.gvcn), {}); return soCauSql() - a; }) as number; };
    xoaViec(luot.id); ph.TU_CHON.bat = true; dongBo(MUC); ph.TU_CHON.bat = false; so();
    const cu = so();
    lenSos(); const chua = so();
    const the = choDuyet(); const cho = so();
    goi(() => yc.duyetYeuCau(head, the.id)); const xong = so();
    assert(chua <= cu && cho <= cu && xong <= cu, `số câu: lượt cũ ${cu} · chưa chọn ${chua} · chờ duyệt ${cho} · đã duyệt ${xong}`);
    console.log(`     /my-work GVCN: lượt cũ ${cu} · chưa chọn ${chua} · chờ duyệt ${cho} · đã duyệt ${xong} câu`);
  }));

  check('N434-5f · việc chính lúc chưa chọn: hạn = hạn việc chọn, không ai đổi được (máy mới mở đúng đêm); mở tuyến rồi hạn việc chính theo bước muộn nhất (N479); Học tiếp không kéo hạn đó', () => thu(() => {
    boThiThat(); lenSos();
    const c = goi(() => cha.chaCuaLuot([luot.id], gv).get(luot.id)), md = d.addDaysIso(d.ngayTheoGioVN(dongChon().created_at), 2);
    assert(c.han === md && c.hanMacDinh === md && c.hanChon === null, `hạn: ${JSON.stringify([c.han, c.hanMacDinh, c.hanChon])}`);
    for (const p of [gv, head]) for (const body of [{ han: d.addDaysIso(TODAY, 30), hanCu: null }, { han: null, hanCu: null, gio: '17:00', gioCu: null }]) {
      assert(ma(() => cha.suaHanCha(p, luot.id, body)) === 409, `#${p.userId} đổi được hạn chọn bước: ${JSON.stringify(body)}`);
    }
    assert(dongChon().han_chon === null && !get('SELECT han_chon FROM viec_sos_cha WHERE attempt_id = ?', luot.id)?.han_chon, 'bị chặn mà vẫn ghi hạn');
    /* Học tiếp dời hạn: chỉ hạn việc chọn dài ra (chọn sau 20 ngày → + 2 ngày), không ghi hạn 5 ngày lên việc chính. */
    const sau = d.addDaysIso(TODAY, 20);
    hocTiep(luot.student_id, luot.cycle_id, sau, null, 'n434-5f');
    assert(dongChon().han_chon === d.addDaysIso(sau, 2) && !get('SELECT han_chon FROM viec_sos_cha WHERE attempt_id = ?', luot.id)?.han_chon
      && !get(`SELECT 1 FROM viec_han_lan WHERE loai = 'hoc_tiep:sos_cha.han_chon' AND viec_id = ? AND luc = 'n434-5f'`, luot.id), `Học tiếp: dòng chọn ${dongChon().han_chon}`);
    mo(gv);
    const s = goi(() => cha.chaCuaLuot([luot.id], gv).get(luot.id));
    assert(s.han === d.hanChuNhatSau(buocGvcn()[0].created_at) && s.hanChon === null, `sau khi mở: ${s.han}`);
  }));
}
