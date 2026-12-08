/**
 * PHÉP KIỂM PR SOS-chính (PTA 02/12, N87 · N91): việc chính "SOS · {HV}" có
 *  · "+ Thêm việc con" — việc tay `tasks.cha_loai = 'sos'` (`POST /mgmt-tasks` chaLoai 'sos'); GVCN / Head của HV; tính vào "còn n việc con"; việc chính Hoàn thành tay → không thêm;
 *  · Theo dõi — `viec_theo_doi` loai 'sos'; GVCN / Head thêm / bỏ, mỗi người tự bỏ mình; người theo dõi thấy tuyến ở "Đang theo dõi".
 * Đọc việc chính vẫn MỘT câu (theo dõi + việc con đi cùng câu). Mọi ghi trong giao dịch huỷ.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrSosChinhTests(t: YThucTestKit) {
  const { check, assert, conn, P } = t as any;
  const sc: any = await import('../yThuc/sosCha.ts');
  const mt: any = await import('../worklist/mgmttasks.ts');
  const ty: any = await import('../yThuc/tuyen.ts');
  const ht: any = await import('../worklist/hoanThanh.ts');
  const xoaHV: any = await import('../students/xoaHocVien.ts');
  const rac: any = await import('../platform/khoiPhucRac.ts');
  const at: any = await import('../fasttrack/attempts.ts');
  const perms: any = await import('../permissions.ts');
  const { xoaNho, soCauSql, trongBoNho } = await import('../platform/nguCanhRequest.ts');
  const dem = <T>(fn: () => T): { x: T; n: number } => { xoaNho(); const s0 = soCauSql(); const x = trongBoNho(fn); return { x, n: soCauSql() - s0 }; };
  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const ma = (fn: () => unknown) => { try { fn(); return 200; } catch (e: any) { return e?.status ?? 500; } };
  console.log('\nPR SOS-chính · việc chính SOS: + Thêm việc con, Theo dõi');

  const luot = (conn.prepare(`SELECT DISTINCT x.attempt_id AS id FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id
      JOIN enrollments e ON e.student_id = a.student_id AND e.status = 'active' JOIN classes c ON c.id = e.class_id AND c.code = 'MB FT 101'
      LEFT JOIN viec_sos_cha vc ON vc.attempt_id = a.id WHERE vc.xong_luc IS NULL AND COALESCE(a.kind, 'mock') = 'mock' ORDER BY x.attempt_id LIMIT 1`).get() as any)?.id as number;
  const doc = (p: any) => sc.chaCuaLuot([luot], p).get(luot);

  check('SOSC-1 · + Thêm việc con: GVCN tạo việc tay dưới việc chính, vào "còn n việc con"; GVBM / Head chi nhánh khác 403; Hoàn thành tay → 400', () => thu(() => {
    assert(luot, 'seed: cần lượt SOS của HV MB FT 101, việc chính chưa Hoàn thành');
    const c0 = doc(P.coreTeacher);
    assert(c0.quanViecCon && c0.coTheSua && c0.viecCon.length === 0, `GVCN quản việc con: ${JSON.stringify({ q: c0.quanViecCon, s: c0.coTheSua, n: c0.viecCon.length })}`);
    const tao = (p: any, k: string) => mt.createMgmtTask(p, { title: 'Gọi lại PH sau buổi họp', chaLoai: 'sos', chaId: luot, assigneeUserId: P.lrTeacher.userId, idempotencyKey: k });
    assert(ma(() => tao(P.subjectTeacher, 'sosc-gvbm')) === 403, 'GVBM không phải GVCN thêm được việc con việc chính');
    assert(ma(() => tao(P.cpManager, 'sosc-cp')) === 403, 'Head chi nhánh khác thêm được việc con');
    const v = tao(P.coreTeacher, 'sosc-gvcn');
    const c1 = doc(P.coreTeacher);
    assert(c1.viecCon.length === 1 && c1.viecCon[0].id === v.id && c1.viecCon[0].nguoi, `viecCon: ${JSON.stringify(c1.viecCon)}`);
    assert(c1.conMo === c0.conMo + 1, `còn n việc con: ${c0.conMo} → ${c1.conMo}`);
    const r = conn.prepare('SELECT cha_loai, cha_id, branch_id FROM tasks WHERE id = ?').get(v.id) as any;
    assert(r.cha_loai === 'sos' && r.cha_id === luot && r.branch_id === c1.branchId, JSON.stringify(r));
    assert(ma(() => mt.mgmtTaskDetail(P.coreTeacher, v.id)) === 200 && ma(() => mt.mgmtTaskDetail(P.lrTeacher, v.id)) === 200, 'GVCN / người nhận không mở được việc con');
    sc.hoanThanhCha(P.coreTeacher, luot, {});
    assert(!doc(P.coreTeacher).quanViecCon && ma(() => tao(P.coreTeacher, 'sosc-xong')) === 400, 'việc chính Hoàn thành tay vẫn thêm được việc con');
  }));

  check('SOSC-2 · Theo dõi việc chính: GVCN thêm / bỏ (lịch sử có tên), GVBM khác 403, người theo dõi tự bỏ được; thấy tuyến ở Đang theo dõi', () => thu(() => {
    const ai = P.lrTeacher.userId;
    assert(ma(() => sc.themTheoDoiCha(P.subjectTeacher, luot, { userIds: [ai] })) === 403, 'GVBM thêm được người theo dõi việc chính');
    const c = sc.themTheoDoiCha(P.coreTeacher, luot, { userIds: [ai] });
    assert(c.theoDoi.some((x: any) => x.id === ai && x.ten), `theoDoi: ${JSON.stringify(c.theoDoi)}`);
    const l = c.lichSu.find((x: any) => x.truong === 'theo_doi' && x.moi === String(ai));
    assert(l && l.ten && l.nguoi, `lịch sử theo dõi: ${JSON.stringify(l)}`);
    const td = ty.theoDoiTuyen(P.lrTeacher).tuyen;
    assert(td.some((x: any) => x.loai === 'phoi_hop' && x.khoa === String(luot)), `Đang theo dõi thiếu tuyến lượt ${luot}: ${td.map((x: any) => `${x.loai}:${x.khoa}`)}`);
    assert(ma(() => sc.boTheoDoiCha(P.subjectTeacher, luot, ai)) === 403, 'GVBM bỏ được người theo dõi khác');
    const sau = sc.boTheoDoiCha(P.lrTeacher, luot, ai);
    assert(!sau.theoDoi.some((x: any) => x.id === ai) && sau.lichSu.some((x: any) => x.truong === 'theo_doi' && x.cu === String(ai)), 'tự bỏ theo dõi không ghi');
  }));

  check('SOSC-6 · PR ① (N167): theo dõi mặc định Head CN · GV lớp em tính khi đọc (không dòng), trừ người phụ trách; tự bỏ / tự thêm lại = lịch sử', () => thu(() => {
    const { loadPrincipal } = perms;
    const c = doc(P.mbManager), hd = P.mbManager.userId;
    const head = c.theoDoi.find((x: any) => x.id === hd);
    assert(head?.nguon === 'mac_dinh' && head.vai === 'head' && head.ten, `Head CN không theo dõi mặc định: ${JSON.stringify(c.theoDoi)}`);
    assert(!c.theoDoi.some((x: any) => x.id === c.phuTrach?.id), 'người phụ trách theo dõi việc của chính mình');
    const gv = c.theoDoi.find((x: any) => x.vai === 'gv')?.id as number;
    assert(gv, `thiếu GV lớp em: ${JSON.stringify(c.theoDoi)}`);
    const bo = sc.boTheoDoiCha(P.mbManager, luot, hd);
    assert(!bo.theoDoi.some((x: any) => x.id === hd) && bo.lichSu.some((l: any) => l.truong === 'theo_doi' && l.cu === String(hd)), `Head tự bỏ: ${JSON.stringify(bo.theoDoi)}`);
    const pg = loadPrincipal(gv);
    assert(!sc.boTheoDoiCha(pg, luot, gv).theoDoi.some((x: any) => x.id === gv), 'GV tự bỏ không ẩn');
    const lai = sc.themTheoDoiCha(pg, luot, { userIds: [gv] });
    assert(lai.theoDoi.some((x: any) => x.id === gv && x.nguon === 'mac_dinh'), `GV tự thêm lại: ${JSON.stringify(lai.theoDoi)}`);
    assert(ma(() => sc.themTheoDoiCha(pg, luot, { userIds: [hd] })) === 403, 'GV không giữ việc thêm được người khác');
    assert(!conn.prepare(`SELECT 1 FROM viec_theo_doi WHERE loai = 'sos' AND ref_id = ?`).get(luot), 'người mặc định thêm dòng viec_theo_doi');
  }));

  check('SOSC-3 · số câu: đọc việc chính không thêm câu (theo dõi + việc con cùng câu); thêm theo dõi · thêm việc con có trần', () => thu(() => {
    const doc1 = dem(() => doc(P.coreTeacher));
    const them = dem(() => sc.themTheoDoiCha(P.coreTeacher, luot, { userIds: [P.lrTeacher.userId] }));
    const con = dem(() => mt.createMgmtTask(P.coreTeacher, { title: 'Việc con đo câu', chaLoai: 'sos', chaId: luot, idempotencyKey: 'sosc-dem' }));
    console.log(`    đọc việc chính ${doc1.n} câu · thêm theo dõi ${them.n} · thêm việc con ${con.n}`);
    assert(doc1.n <= TRAN.doc && them.n <= TRAN.theoDoi && con.n <= TRAN.con, `vượt trần: đọc ${doc1.n}/${TRAN.doc} · theo dõi ${them.n}/${TRAN.theoDoi} · việc con ${con.n}/${TRAN.con}`);
  }));

  check('SOSC-4 · xoá HV: việc con tay của việc chính tách khỏi lượt (cha_id NULL — việc của người nhận giữ), theo dõi / lịch sử / Kết quả loai sos xoá; khôi phục thùng rác → trở lại đủ', () => thu(() => {
    const v = mt.createMgmtTask(P.coreTeacher, { title: 'Việc con trước khi xoá HV', chaLoai: 'sos', chaId: luot, assigneeUserId: P.lrTeacher.userId, idempotencyKey: 'sosc-xoa' });
    sc.themTheoDoiCha(P.coreTeacher, luot, { userIds: [P.lrTeacher.userId] });
    ht.suaKetQuaRieng(P.coreTeacher, 'sos', luot, { khoi: 'ket_qua', noiDung: 'Đã gọi PH, hẹn họp', noiDungCu: '' });
    const n = (sql: string) => (conn.prepare(sql).get(luot) as any).n as number;
    const dem = () => ({
      con: n(`SELECT COUNT(*) n FROM tasks WHERE cha_loai = 'sos' AND cha_id = ?`), td: n(`SELECT COUNT(*) n FROM viec_theo_doi WHERE loai = 'sos' AND ref_id = ?`),
      ls: n(`SELECT COUNT(*) n FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ?`), kq: n(`SELECT COUNT(*) n FROM viec_ket_qua WHERE loai = 'sos' AND ref_id = ?`),
    });
    const truoc = dem();
    assert(truoc.con >= 1 && truoc.td >= 1 && truoc.ls >= 1 && truoc.kq === 1, `dữ liệu trước xoá: ${JSON.stringify(truoc)}`);
    const em = conn.prepare('SELECT s.id, s.student_code FROM assessment_attempts a JOIN students s ON s.id = a.student_id WHERE a.id = ?').get(luot) as any;
    const x = xoaHV.xoaHocVien(P.admin, em.id, { maXacNhan: em.student_code });
    const sau = dem();
    assert(!sau.con && !sau.td && !sau.ls && !sau.kq, `còn dữ liệu loai sos của lượt đã xoá: ${JSON.stringify(sau)}`);
    const t = conn.prepare('SELECT cha_loai, cha_id FROM tasks WHERE id = ?').get(v.id) as any;
    assert(t && t.cha_loai === 'sos' && t.cha_id === null, `việc con của người nhận phải còn, tách khỏi lượt: ${JSON.stringify(t)}`);
    rac.khoiPhucRac(P.admin, x.thungRacId);
    xoaNho();
    assert(JSON.stringify(dem()) === JSON.stringify(truoc), `khôi phục chưa đủ: ${JSON.stringify(dem())} ≠ ${JSON.stringify(truoc)}`);
    assert(doc(P.coreTeacher).viecCon.some((y: any) => y.id === v.id), 'khôi phục em → việc con chưa gắn lại việc chính');
  }));

  check('SOSC-5 · huỷ lượt: việc con tay của việc chính KHÔNG tự dừng; người nhận có tin "Việc chính đã huỷ · {việc}" (một tin, gửi lại không nhân đôi)', () => thu(() => {
    const v = mt.createMgmtTask(P.coreTeacher, { title: 'Việc con trước khi huỷ lượt', chaLoai: 'sos', chaId: luot, assigneeUserId: P.lrTeacher.userId, idempotencyKey: 'sosc-huy' });
    const tin = () => conn.prepare(`SELECT title, body FROM notifications WHERE user_id = ? AND kind = 'giao_viec' AND dedup_key LIKE ?`).all(P.lrTeacher.userId, `gv:van_hanh:${v.id}:huy_cha:%`) as any[];
    assert(!tin().length, 'đã có tin huỷ trước khi huỷ');
    let loi = ''; try { at.huyLuot(P.admin, luot, { lyDo: 'Kiểm SOSC-5' }); } catch (e: any) { loi = e?.message ?? String(e); }
    assert(!loi, `huỷ lượt lỗi: ${loi}`);
    const ds = tin();
    assert(ds.length === 1 && ds[0].title === 'Việc chính đã huỷ · Việc con trước khi huỷ lượt' && /đã huỷ/.test(ds[0].body ?? ''), `tin: ${JSON.stringify(ds)}`);
    const t = conn.prepare('SELECT progress, cha_id FROM tasks WHERE id = ?').get(v.id) as any;
    assert(t.progress === 'not_started' && t.cha_id === luot, `việc con bị đổi khi huỷ lượt: ${JSON.stringify(t)}`);
  }));
}
/** Trần câu = đo + đệm (02/12: đọc 11 — như trước PR, theo dõi + việc con đi cùng câu · thêm theo dõi 26 = đọc + kiểm người + ghi + đọc lại · thêm việc con 42 — đường `POST /mgmt-tasks` sẵn có). */
const TRAN = { doc: 14, theoDoi: 32, con: 50 };
