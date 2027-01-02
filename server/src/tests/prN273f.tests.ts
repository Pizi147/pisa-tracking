/**
 * N273 PR-58 — chuông theo MỘT luật (c3) + link mở thẳng (c22) + N277 (Head nhận chuông HV mới) + hai việc kèm (Hoàn tác Mở lại rút chuông ·
 * Case vào Thùng rác lúc HV Tạm dừng báo GV giữ Case). Mỗi ca ghi chạy trong giao dịch rồi cuộn lại (`thu`).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), '..');

export async function runPrN273fTests(t: { check: any; assert: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string; classId: (code: string) => number }) {
  const { check, assert, conn, P, TODAY, addDays, classId } = t;
  const mt: any = await import('../worklist/mgmttasks.ts');
  const sc: any = await import('../yThuc/sosCha.ts');
  const tl: any = await import('../worklist/tuyenLe.ts');
  const dl: any = await import('../students/dongLuuTru.ts');
  const { headCua } = await import('../worklist/nguoiNhan.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nN273 PR-58 · Chuông một luật (c3, c22, N277)');
  if (!conn) return;
  const doc = (f: string) => fs.readFileSync(path.join(REPO, f), 'utf8').replace(/\r/g, '');
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const dem = (uid: number, khoa: string) => one(`SELECT COUNT(*) n FROM notifications WHERE user_id = ? AND dedup_key LIKE ?`, uid, khoa).n as number;
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const xem = (p: any, id: number): any => { xoaNho(); return mt.mgmtTaskDetail(p, id); };

  check('N273 c3, N637 · ma trận: người theo dõi chỉ nhận Xong (Có kết quả) / Dừng / Bỏ / người khác sửa việc (`doi`, Đợt 96) — mọi sự kiện khác cột người theo dõi = bo', () => {
    const m = doc('server/src/worklist/giaoViec.ts').match(/const NHOM_SU_KIEN[^{]*\{([\s\S]*?)\};/)?.[1] ?? '';
    const cap = [...m.matchAll(/(\w+): \['(\w+)', '(\w+)'\]/g)].map((x) => [x[1], x[3]]);
    assert(cap.length >= 13, `đọc được ma trận: ${cap.length} dòng`);
    const sai = cap.filter(([k, td]) => (['xong', 'ket_qua', 'dung', 'bo', 'doi'].includes(k) ? td !== 'biet' : td !== 'bo'));
    assert(!sai.length, `cột người theo dõi sai: ${JSON.stringify(sai)}`);
  });

  check('N273 c3 · việc tay: người theo dõi không nhận Giao, nhận tin sửa (N637) và Xong; người giao nhận Xong', thu(() => {
    xoaNho(); const id = mt.createMgmtTask(P.mbManager, { title: 'Việc c3 ma trận', group: 'teacher', assigneeUserId: P.coreTeacher.userId, due: addDays(TODAY, 5), theoDoiIds: [P.w1Teacher.userId] }).id as number;
    const td = P.w1Teacher.userId;
    assert(xem(P.mbManager, id).theoDoi.some((x: any) => x.id === td), 'người theo dõi đã gắn');
    assert(dem(P.coreTeacher.userId, `gv:van_hanh:${id}:%`) >= 1, 'người nhận có tin Việc mới');
    assert(dem(td, `gv:van_hanh:${id}:%`) === 0, 'người theo dõi không nhận tin giao');
    xoaNho(); mt.editMgmtTask(P.mbManager, id, { title: 'Việc c3 ma trận (sửa)', phienBan: xem(P.mbManager, id).updatedAt });
    assert(dem(td, `gv:van_hanh:${id}:doi:%`) === 1 && dem(td, `gv:van_hanh:${id}:%`) === 1, 'người theo dõi nhận một tin sửa (N637)');
    xoaNho(); mt.updateMgmtTask(P.coreTeacher, id, { progress: 'done', on: TODAY });
    assert(dem(td, `gv:van_hanh:${id}:xong:%`) === 1, 'người theo dõi nhận Xong');
    assert(dem(P.mbManager.userId, `gv:van_hanh:${id}:xong:%`) === 1, 'người giao nhận Xong');
  }));

  check('N273 c3 · bước con xong → người giữ việc chính nhận MỘT tin: còn việc con mở / luồng riêng chưa xong → tin việc con; việc con cuối (N295 ㉑) → tin Xong việc chính', thu(() => {
    xoaNho(); const id = mt.createMgmtTask(P.mbManager, { title: 'Việc chính c3', group: 'teacher', assigneeUserId: P.coreTeacher.userId, due: addDays(TODAY, 5) }).id as number;
    xoaNho(); const con = mt.createMgmtTask(P.mbManager, { title: 'Con c3', parentTaskId: id, assigneeUserId: P.w1Teacher.userId, due: addDays(TODAY, 4) }).id as number;
    const taoCon = (cha: number) => { xoaNho(); return mt.createMgmtTask(P.mbManager, { title: 'Con c3', parentTaskId: cha, assigneeUserId: P.w1Teacher.userId, due: addDays(TODAY, 4) }).id as number; };
    const xong = (c: number) => { xoaNho(); mt.updateMgmtTask(P.w1Teacher, c, { progress: 'done', on: TODAY }); };
    const G = P.coreTeacher.userId, cuoi = taoCon(id);
    xong(con);
    assert(dem(G, `gv:van_hanh:${con}:xong:%`) === 1 && dem(G, `gv:van_hanh:${id}:xong:%`) === 0, 'còn việc con mở: một tin "đã xong" của việc con, chưa tin việc chính');
    xong(cuoi);
    assert(dem(G, `gv:van_hanh:${id}:xong:%`) === 1 && dem(G, `gv:van_hanh:${cuoi}:xong:%`) === 0, 'việc con cuối: chỉ tin Xong việc chính');
    /* Việc chính Chuyển lớp: việc con giao tay cuối xong mà bước của luồng (báo PH, bàn giao…) còn mở → việc chính chưa xong, vẫn báo việc con. */
    const cl = (conn.prepare(`SELECT id FROM tasks t WHERE tuyen_loai = 'chuyen_lop' AND progress NOT IN ('done', 'stopped') AND NOT EXISTS (SELECT 1 FROM tasks c WHERE c.parent_task_id = t.id) ORDER BY id`).all() as any[]).map((r) => r.id as number);
    const chua = cl.find((c) => {
      conn.prepare('UPDATE tasks SET assignee_user_id = ? WHERE id = ?').run(G, c);
      const x = taoCon(c); xong(x);
      if (one('SELECT progress p FROM tasks WHERE id = ?', c).p === 'done') return false;
      assert(dem(G, `gv:van_hanh:${x}:xong:%`) === 1 && dem(G, `gv:van_hanh:${c}:xong:%`) === 0, 'luồng riêng chưa xong: vẫn tin của việc con');
      return true;
    });
    assert(chua, 'dựng: không có việc chính Chuyển lớp còn bước mở');
  }));

  /* Lượt SOS đang chạy (việc chính chưa xong) — dữ liệu nền. */
  const L = one(`SELECT a.id, (SELECT x.id FROM sos_coordination_actions x WHERE x.attempt_id = a.id ORDER BY x.id LIMIT 1) AS ph
     FROM assessment_attempts a JOIN students s ON s.id = a.student_id AND s.archived_at IS NULL AND s.status = 'active'
    WHERE COALESCE(a.kind, 'mock') = 'mock' AND a.status != 'cancelled'
      AND EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = a.id)
      AND NOT EXISTS (SELECT 1 FROM viec_sos_cha v WHERE v.attempt_id = a.id AND v.xong_luc IS NOT NULL) ORDER BY a.id LIMIT 1`);
  if (L) {
    const cha = (p: any = P.admin) => { xoaNho(); return sc.chaCuaLuot([L.id], p).get(L.id); };
    check('N273 c3 · bước của lượt SOS có kết quả → người giữ việc chính SOS (link mở thẳng việc chính)', () => {
      xoaNho(); const g = sc.giuChinhSos(L.ph);
      const u = cha().phuTrach?.id;
      assert(u ? g.rieng[0] === u && g.duongRieng === `/cong-viec?viec=sos_cha:${L.id}` : !g.rieng.length, `giữ việc chính ${u}: ${JSON.stringify(g)}`);
      assert(!sc.giuChinhSos(null).rieng.length, 'không phải bước SOS → không ai');
    });
    check('N273 c3 · SOS Hoàn thành báo người phụ trách + người theo dõi; Hoàn tác trên toast gỡ tin', thu(() => {
      const c = cha();
      const p = c.phuTrach?.id ? loadPrincipal(c.phuTrach.id) : P.admin;
      const nhan = new Set([c.phuTrach?.id, ...c.theoDoi.map((x: any) => x.id)].filter((u) => u && u !== p.userId));
      const tin = () => one(`SELECT COUNT(*) n FROM notifications WHERE dedup_key GLOB ?`, `gv:sos:${L.id}:xong:*`).n as number;
      xoaNho(); sc.hoanThanhCha(p, L.id, {});
      assert(tin() === nhan.size, `tin Xong: ${tin()} / ${nhan.size} người`);
      xoaNho(); sc.hoanThanhCha(p, L.id, { hoanTac: true, nhanh: true });
      assert(tin() === 0, 'Hoàn tác trên toast gỡ tin Xong chưa đọc');
    }));
  }

  check('N277 · HV mới vào lớp → Head chi nhánh lớp nhận MỘT chuông; Head là người bấm thì không', thu(() => {
    const lopId = classId('MB FT 101');
    const lop = one('SELECT branch_id cn FROM classes WHERE id = ?', lopId);
    const h = headCua(lop?.cn);
    if (!h) return;
    const hv = one(`SELECT id, full_name ten FROM students WHERE archived_at IS NULL LIMIT 1`);
    xoaNho(); tl.tuyenLe(P.admin, 'hv_moi', { khoa: 'n277-a', lop: lopId, hv: [hv], dong: [], tao: false });
    assert(dem(h, `hv-moi:n277-a:${lopId}`) === 1, 'Head nhận chuông HV mới');
    xoaNho(); tl.tuyenLe(loadPrincipal(h), 'hv_moi', { khoa: 'n277-b', lop: lopId, hv: [hv], dong: [], tao: false });
    assert(dem(h, `hv-moi:n277-b:${lopId}`) === 0, 'Head bấm thì không tự báo mình');
  }));

  check('PR-53 kèm · HV Tạm dừng: Case đóng → GV giữ Case ngoài lớp nhận tin; Hoàn tác gỡ tin chưa đọc', thu(() => {
    const c = one(`SELECT c.student_id sid, c.owner_user_id u FROM sos_cases c JOIN students s ON s.id = c.student_id AND s.archived_at IS NULL
        JOIN users ou ON ou.id = c.owner_user_id AND ou.status = 'active' AND ou.deleted_at IS NULL
      WHERE c.status != 'done' AND c.owner_user_id != ? ORDER BY c.id LIMIT 1`, P.admin.userId);
    if (!c) return;
    /* N539 ⑳: GV của lớp đã có tin Tạm dừng → chỉ người giữ Case ngoài lớp có tin riêng. */
    conn.prepare(`UPDATE teacher_assignments SET status = 'ended' WHERE user_id = ? AND class_id IN (SELECT class_id FROM enrollments WHERE student_id = ?)`).run(c.u, c.sid);
    xoaNho(); const r = dl.dongViecLuuTru(P.admin.userId, c.sid, TODAY, 'luu_tru');
    assert(r.case?.length, 'Case đóng');
    const n = one(`SELECT title FROM notifications WHERE user_id = ? AND dedup_key LIKE 'case-tam-dung:%'`, c.u);
    assert(n?.title.includes('đã đóng') && n.title.includes('Tạm dừng'), `tin GV giữ Case: ${n?.title}`);
    xoaNho(); dl.moLaiViecLuuTru(P.admin.userId, c.sid, r);
    assert(dem(c.u, 'case-tam-dung:%') === 0, 'Hoàn tác gỡ tin chưa đọc');
  }));

  check('N273 c22 · "Có kết quả" / "Đã duyệt" mở thẳng việc / PA · PR-52 kèm: Hoàn tác Mở lại gửi `nhanh`', () => {
    const yc = doc('server/src/duyet/yeuCau.ts');
    assert(/duongTinViec\(/.test(yc) && /duongHoSoHocVien\([^)]*paId/.test(yc), 'Đã duyệt: link việc / Case / PA');
    const bp = doc('server/src/yThuc/baoPhTvv.ts');
    assert(/giuChinhSos\(x\.phoi_hop_id\)/.test(bp), 'Trao đổi PH có kết quả: người giữ việc chính SOS');
    assert(/nhanh && \{ nhanh \}/.test(doc('web/src/modules/congViec/PanelViec.tsx')), 'panel gửi `nhanh` khi Hoàn tác Mở lại');
    assert(/thuSuaXong\(v, p, 'mở lại'\);\s*daoLai\(db\(\)/.test(doc('server/src/worklist/hoanThanh.ts')), 'khung việc: rút "mở lại"');
  });
}
