/**
 * PHÉP KIỂM N154 PR2 (chủ SP 08/12) — đổi người phụ trách việc TÍNH LÚC ĐỌC (`worklist/ghiDe.ts`): Head đổi → việc đứng tên người mới (người theo luật mất việc ở
 * "Của tôi", người mới thấy kể cả khi lượt của họ không sinh việc đó); GV 403; người không còn làm việc 400 (PR-83: còn làm việc thì ai cũng được); lệch người 409; Về mặc định trả lại; lịch sử + nhật ký + thông báo.
 * Mỗi ca ghi trong một giao dịch rồi cuộn lại (`thu`).
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runGhiDeTests(t: YThucTestKit) {
  const { check, assert, conn, P } = t;
  const ghiDe: any = await import('../worklist/ghiDe.ts');
  const mywork: any = await import('../worklist/mywork.ts');
  const perm: any = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nN154 PR2 · đổi người phụ trách việc tính lúc đọc (ghi đè viec_khoa)');

  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const maLoi = (fn: () => unknown) => { try { fn(); return 0; } catch (e: any) { return e?.status ?? -1; } };
  const viecCua = (uid: number, f: Record<string, unknown> = {}) => { xoaNho(); return (mywork.myWork(perm.loadPrincipal(uid), f).items ?? []) as any[]; };

  /** Một GV ở chi nhánh MB có việc ghi đè được (đứng tên mình) và một ứng viên KHÁC (không phải QT) cho việc đó. */
  const tim = () => {
    const gvs = all(`SELECT DISTINCT ta.user_id id FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id JOIN branches b ON b.id = c.branch_id
       WHERE ta.status = 'active' AND b.code = 'MB' ORDER BY ta.user_id`).map((r) => r.id as number);
    for (const gv of gvs) {
      for (const it of viecCua(gv)) {
        const loai = ghiDe.loaiCua(it);
        if (!loai || it.ownerId !== gv) continue;
        const hop = ghiDe.xemHopGhiDe(P.admin, loai, it.key);
        /* Ứng viên = người ĐÃ làm được việc (không mở quyền mới) — demo: GV đó + Head + QT. QT (`P.admin`) giao cho người khác GV, khác chính mình. */
        const khac = hop.ungVien.find((u: any) => u.id !== gv && u.id !== P.admin.userId);
        if (khac) return { gv, loai, key: it.key as string, moi: khac.id as number };
      }
    }
    return null;
  };
  const ca = thu(() => tim());
  if (!ca) { check('GD-0 demo có việc ghi đè được', () => assert(false, 'demo không có việc tính lúc đọc ở MB có ứng viên khác')); return; }

  check('XM-2 (rà PTA 3) · đổi người (ghi đè) chốt người lúc xong của chi nhánh TRƯỚC khi ghi — việc vừa xong chưa qua lượt ghi sổ không đổi chủ theo người mới', () => thu(() => {
    const cn = (one(`SELECT id FROM branches WHERE code = 'MB'`)).id as number;
    conn.prepare('DELETE FROM viec_xong_nguoi').run();
    ghiDe.doiGhiDe(P.admin, ca.loai, { khoa: ca.key, userId: ca.moi, phuTrachCu: null });
    const n = one('SELECT count(*) AS n FROM viec_xong_nguoi WHERE cn = ?', cn).n as number;
    assert(n > 0, 'ghi đè không chốt người lúc xong (seed MB cần việc xong 7 ngày)');
  }));

  check('GD-1 QT giao sang người khác → người cũ mất việc, người mới thấy (kể cả việc lượt mình không sinh); Head "Tất cả" thấy tên người mới; lịch sử + nhật ký + thông báo', () => thu(() => {
    const giao = P.admin;
    const r = ghiDe.doiGhiDe(giao, ca.loai, { khoa: ca.key, userId: ca.moi, phuTrachCu: null });
    assert(r.phuTrach?.id === ca.moi, `hộp sau khi đổi: ${JSON.stringify(r.phuTrach)}`);
    assert(!viecCua(ca.gv).some((it) => it.key === ca.key), 'người theo luật không còn việc');
    const cuaMoi = viecCua(ca.moi).find((it) => it.key === ca.key);
    assert(cuaMoi && cuaMoi.ownerId === ca.moi && cuaMoi.mine && cuaMoi.giaoBoi, `người mới thấy việc: ${JSON.stringify(cuaMoi && { o: cuaMoi.ownerId, g: cuaMoi.giaoBoi })}`);
    const cuaHead = viecCua(P.mbManager.userId, { nguoi: 'tat-ca' }).find((it) => it.key === ca.key);
    assert(cuaHead && cuaHead.ownerId === ca.moi && cuaHead.doiNguoi?.khoa === ca.key, `Head Tất cả: ${JSON.stringify(cuaHead && { o: cuaHead.ownerId, d: cuaHead.doiNguoi })}`);
    const k = one('SELECT * FROM viec_khoa WHERE loai = ? AND khoa = ?', ca.loai, ca.key);
    assert(k && k.phu_trach_id === ca.moi && k.giao_boi === giao.userId, `dòng ghi đè: ${JSON.stringify(k)}`);
    const ls = one(`SELECT * FROM viec_giao_lan WHERE loai = ? AND ref_id = ? AND truong = 'phu_trach' ORDER BY id DESC`, ca.loai, k.id);
    assert(ls && ls.cu === null && ls.moi === String(ca.moi) && ls.boi === giao.userId, `lịch sử: ${JSON.stringify(ls)}`);
    assert(one(`SELECT 1 x FROM audit_logs WHERE action = 'ghi_de.giao' AND entity_id = ?`, k.id), 'nhật ký');
    assert(one(`SELECT 1 x FROM notifications WHERE user_id = ? AND entity_type = 'viec_khoa' AND entity_id = ?`, ca.moi, k.id), 'người mới nhận thông báo');
  }));

  check('GD-2 Về mặc định (userId null) → việc về người theo luật; lịch sử moi = NULL', () => thu(() => {
    ghiDe.doiGhiDe(P.admin, ca.loai, { khoa: ca.key, userId: ca.moi, phuTrachCu: null });
    const r = ghiDe.doiGhiDe(P.admin, ca.loai, { khoa: ca.key, userId: null, phuTrachCu: ca.moi });
    assert(r.phuTrach === null, 'hộp: theo luật');
    const k = one('SELECT id FROM viec_khoa WHERE loai = ? AND khoa = ?', ca.loai, ca.key);
    assert(one(`SELECT 1 x FROM notifications WHERE user_id = ? AND entity_type = 'viec_khoa' AND entity_id = ? AND title LIKE 'Việc chuyển sang%'`, ca.moi, k.id), 'người được giao trước nhận tin mất việc');
    assert(viecCua(ca.gv).some((it) => it.key === ca.key && it.ownerId === ca.gv), 'người theo luật có lại việc');
    assert(!viecCua(ca.moi).some((it) => it.key === ca.key && it.mine && it.giaoBoi), 'người được giao không còn bản giao');
    const ls = one(`SELECT l.* FROM viec_giao_lan l JOIN viec_khoa k ON k.id = l.ref_id AND k.loai = l.loai WHERE k.khoa = ? ORDER BY l.id DESC`, ca.key);
    assert(ls.cu === String(ca.moi) && ls.moi === null, `lịch sử về mặc định: ${JSON.stringify(ls)}`);
  }));

  check('GD-3 GV 403 · người không còn làm việc 400 · lệch người 409 · khoá sai 400 · thiếu phuTrachCu 400 — bị chặn thì không ghi', () => thu(() => {
    const gv = perm.loadPrincipal(ca.gv);
    assert(maLoi(() => ghiDe.doiGhiDe(gv, ca.loai, { khoa: ca.key, userId: ca.moi, phuTrachCu: null })) === 403, 'GV → 403');
    assert(maLoi(() => ghiDe.xemHopGhiDe(gv, ca.loai, ca.key)) === 403, 'GV mở hộp → 403');
    const tvv = one(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'consultant' ORDER BY ur.user_id`).id;
    conn.prepare(`UPDATE users SET status = 'inactive' WHERE id = ?`).run(tvv);
    assert(maLoi(() => ghiDe.doiGhiDe(P.admin, ca.loai, { khoa: ca.key, userId: tvv, phuTrachCu: null })) === 400, 'tài khoản đã nghỉ → 400');
    assert(maLoi(() => ghiDe.doiGhiDe(P.admin, ca.loai, { khoa: ca.key, userId: ca.moi, phuTrachCu: ca.gv })) === 409, 'phuTrachCu lệch → 409');
    assert(maLoi(() => ghiDe.doiGhiDe(P.admin, ca.loai, { khoa: 'x' + ca.key, userId: ca.moi, phuTrachCu: null })) === 400, 'khoá sai → 400');
    assert(maLoi(() => ghiDe.doiGhiDe(P.admin, ca.loai, { khoa: ca.key, userId: ca.moi })) === 400, 'thiếu phuTrachCu → 400');
    assert(!one('SELECT phu_trach_id p FROM viec_khoa WHERE loai = ? AND khoa = ?', ca.loai, ca.key)?.p, 'không ghi');
  }));

  check('GD-4 người được giao hết vai ở chi nhánh → ghi đè hết hiệu lực, việc về người theo luật (dòng giữ)', () => thu(() => {
    ghiDe.doiGhiDe(P.admin, ca.loai, { khoa: ca.key, userId: ca.moi, phuTrachCu: null });
    conn.prepare(`UPDATE users SET status = 'inactive' WHERE id = ?`).run(ca.moi);
    assert(viecCua(ca.gv).some((it) => it.key === ca.key && it.ownerId === ca.gv), 'về người theo luật');
    assert(one('SELECT phu_trach_id p FROM viec_khoa WHERE loai = ? AND khoa = ?', ca.loai, ca.key).p === ca.moi, 'dòng giữ');
  }));

  check('GD-5 không có ghi đè: dòng việc giữ nguyên người theo luật; GV không có cờ doiNguoi', () => thu(() => {
    const it = viecCua(ca.gv).find((x) => x.key === ca.key);
    assert(it && it.ownerId === ca.gv && !it.doiNguoi && !it.giaoBoi, `việc gốc: ${JSON.stringify(it && { o: it.ownerId, d: it.doiNguoi })}`);
  }));
}
