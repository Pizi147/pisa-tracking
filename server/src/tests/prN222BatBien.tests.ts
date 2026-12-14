/**
 * N222-K (chủ SP 14/12, `docs/pta/cau-hoi-logic.md`): bất biến trên MỌI loại việc của /my-work, theo từng người — D1 (mở được) · B2/B3 (việc con ↔ việc chính) ·
 * C3/H1 (một cách đếm) · A4 (sinh việc chạy lại không đổi) · E4 (xong → Việc đã xong) · link tin / chuông đúng tham số. Loại việc lấy từ `NHOM_VIEC_MAY`;
 * luật mở tại chỗ lấy từ chính `web/.../lamTaiCho.ts` (đóng gói bằng esbuild — không chép tay).
 * `DANG_SUA`: lệch đã biết đang có PR sửa — kiểm NGƯỢC (vẫn còn lệch); PR sửa xong thì phép đỏ → gỡ mục đó.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const GOC = fileURLToPath(new URL('../../../../', import.meta.url));
const nguon = (f: string) => fs.readFileSync(path.join(GOC, f), 'utf8');

/** `lamTaiCho` + `moCaDong` của web (tsx của WorkList chỉ cần một hằng → thay bằng đúng dòng nguồn của nó). */
async function napLamTaiCho(): Promise<{ lamTaiCho: (x: any) => boolean; moCaDong: (x: any) => boolean }> {
  const hang = nguon('web/src/modules/worklist/WorkList.tsx').match(/export const VIEC_LO_Y_THUC\b[^\n]*=([^\n]*);/);
  if (!hang) throw new Error('Không đọc được VIEC_LO_Y_THUC ở WorkList.tsx');
  const { build } = await import('esbuild' as string);
  const ra = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'z2-ltc-')), 'lamTaiCho.mjs');
  await build({
    entryPoints: [path.join(GOC, 'web/src/modules/congViec/lamTaiCho.ts')], bundle: true, format: 'esm', outfile: ra, logLevel: 'silent',
    alias: { '@shared': path.join(GOC, 'shared') },
    plugins: [{ name: 'gia-worklist', setup: (b: any) => {
      b.onResolve({ filter: /WorkList\.tsx$/ }, () => ({ path: 'wl', namespace: 'gia' }));
      b.onLoad({ filter: /.*/, namespace: 'gia' }, () => ({ contents: `export const VIEC_LO_Y_THUC = ${hang[1]};`, loader: 'js' }));
    } }],
  });
  const m = await import(pathToFileURL(ra).href);
  fs.rmSync(path.dirname(ra), { recursive: true, force: true });
  return m;
}

/** Nhóm không mở panel mà mở TRANG — có chủ đích (kèm lý do). Nhóm mới không làm tại chỗ phải được ghi vào đây, không thì đỏ. */
const MO_TRANG: Record<string, string> = {
  bc_ph_qua_han: 'tab Báo cáo PH của lớp (nhắc GV hoặc tự viết)',
  missing_data: 'nhập điểm / mốc thi cần cả trang',
};
/** Nhóm khai trong `GROUP_META` nhưng máy chủ không còn dựng dòng. */
const KHONG_SINH = ['phoi_hop'];

export async function runPrN222BatBienTests(t: any) {
  const { check, checkAsync, assert, conn, P, TODAY } = t;
  console.log('\nN222-K · bất biến Công việc (mọi loại việc × mọi người)');
  const { loadPrincipal, can } = await import('../permissions.ts');
  const { PERMISSIONS, demDongViec, gomViecChuong, gomViecTheoTab, dongCuaToi } = await import('../../../shared/domain/index.ts') as any;
  const mw: any = await import('../worklist/mywork.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const mg: any = await import('../worklist/mgmttasks.ts');
  const bp: any = await import('../yThuc/baoPhTvv.ts');
  const vx: any = await import('../phanTich/viecDaXong.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const pcGv: any = await import('../classes/phanCongGv.ts');
  const tuyen: any = await import('../worklist/tuyenChinh.ts');
  const qh: any = await import('../worklist/quaHan.ts');
  const xl: any = await import('../yThuc/xuLy.ts');
  const { getConfig, setConfig } = await import('../demoConfig.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  let web: Awaited<ReturnType<typeof napLamTaiCho>>;
  await checkAsync('N222-K · nạp luật mở tại chỗ từ web', async () => { web = await napLamTaiCho(); });

  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const ngayCu = getConfig('demo_date');
  const NGAY = ngayCu ?? TODAY;
  /* Ngày sau đợt Báo cáo PH + 7: chỉ để soi thêm nhóm quá hạn — ở ngày này việc cũ tự đóng (N203) nên không dùng làm ngày chính. */
  const NGAY_SAU = '2026-10-20';

  /* ---- Dựng thêm cho nhóm seed chưa có ---- */
  (await import('../seed/ytSeed.ts') as any).buildYtDemo(conn);   // bộ Ý thức của bản demo: trả lại · khai bậc · hỏi tình hình
  const chay = (sql: string) => conn.prepare(sql).run().changes;
  chay(`UPDATE sos_cases SET owner_user_id = NULL WHERE id IN (SELECT sc.id FROM sos_cases sc JOIN students s ON s.id = sc.student_id AND s.status = 'active' AND s.archived_at IS NULL
    JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' WHERE sc.status != 'done' AND sc.tam = 0 ORDER BY sc.id DESC LIMIT 12)`);
  chay(`UPDATE assessment_scores SET cho_phu_trach_xem = 1 WHERE skill = 'speaking' AND attempt_id IN (SELECT sc.attempt_id FROM sos_cases sc
    JOIN assessment_attempts a ON a.id = sc.attempt_id AND a.kind = 'mock' WHERE sc.topic = 'speaking' AND sc.status != 'done')`);
  conn.prepare(`INSERT INTO lenh_chuyen_lop (student_id, lop_nguon_id, lop_dich_id, huong, boi_canh, tuan_bat_dau, nguoi_ra_lenh, ngay_ra_lenh, trang_thai, tao_luc)
    SELECT s.id, c.id, (SELECT id FROM classes WHERE is_fast_track = 1 AND branch_id = c.branch_id LIMIT 1), 'fast_track', 'cuoi-khoa', '2026-08-03', ?, '2026-08-01', 'cho', '2026-08-01T00:00:00Z'
      FROM classes c JOIN enrollments e ON e.class_id = c.id AND e.status = 'active' JOIN students s ON s.id = e.student_id AND s.status = 'active'
     WHERE c.programme_code IN ('BE', 'ELE', 'FOU') LIMIT 1`).run(P.admin.userId);
  chay(`UPDATE sos_coordination_actions SET kind = 'cx_meeting_family' WHERE id = (SELECT phoi_hop_id FROM viec_bao_ph WHERE trang_thai = 'mo' AND phoi_hop_id IS NOT NULL ORDER BY id LIMIT 1)`);
  xoaNho();

  /* ---- Góc nhìn: đúng route `/my-work` ---- */
  const nguoi = all(`SELECT id FROM users WHERE deleted_at IS NULL AND status = 'active'`).map((u) => u.id as number);
  const cuaAi = (uid: number) => {
    xoaNho();
    const p = loadPrincipal(uid);
    const w = mw.myWork(p, can(p, PERMISSIONS.WORK_VIEW, { anyScope: true }) ? {} : { chiNhom: mw.NHOM_VIEC_TVV }) as any;
    return { p, items: (w.items ?? []) as any[], dong: (w.dong ?? []) as any[], summary: w.summary };
  };
  const quet = () => nguoi.map(cuaAi);
  const phang = (ds: any[]): any[] => ds.flatMap((d) => (d.con?.length ? [d, ...phang(d.con)] : [d]));
  let xem: ReturnType<typeof quet> = [];
  check('N222-K · đọc được /my-work của mọi người', () => { xem = quet(); assert(xem.some((v) => v.items.length > 20), 'seed không có việc'); });
  const tatCa: any[] = [];
  let sau: ReturnType<typeof quet> = [];
  setConfig('demo_date', NGAY_SAU); xoaNho();
  check('N222-K · đọc được /my-work ở ngày sau', () => { sau = quet(); });
  setConfig('demo_date', NGAY); xoaNho();
  for (const v of xem) {
    if (!mw.phamViXemViec?.(v.p)) continue;
    xoaNho();
    tatCa.push(...((mw.myWork(v.p, { nguoi: 'tat-ca', tachCuaToi: true }) as any).items ?? []));
  }
  const moiViec = [...[...xem, ...sau].flatMap((v) => [...v.items, ...phang(v.dong)]), ...tatCa];

  check('N222-K · phủ đủ: mọi loại việc của máy chủ có dữ liệu', () => {
    const co = new Set(moiViec.map((x) => x.group));
    const thieu = (mw.NHOM_VIEC_MAY as string[]).filter((g) => !co.has(g) && !KHONG_SINH.includes(g));
    assert(!thieu.length, `chưa dựng được: ${thieu.join(', ')}`);
    const thua = KHONG_SINH.filter((g) => co.has(g));
    assert(!thua.length, `nhóm đã có dòng, gỡ khỏi KHONG_SINH: ${thua.join(', ')}`);
  });

  /* ---- D1 ---- */
  check('N222-K D1 · mọi mục mở được: panel tại chỗ, hoặc trang có chủ đích', () => {
    const loi = new Map<string, string>();
    for (const x of moiViec) {
      if (web.lamTaiCho(x) || x.con?.length) continue;   // dòng gộp: bấm xổ, từng em được soi riêng
      if (!String(x.href ?? '').startsWith('/')) loi.set(x.group, `${x.group} (${x.key}) không panel, không href`);
      else if (!(x.group in MO_TRANG)) loi.set(x.group, `${x.group} (${x.key}) → ${x.href}`);
    }
    assert(!loi.size, [...loi.values()].join(' · '));
  });
  check('N222-K D1 · việc đang mở không nằm trong "Vừa xong"', () => {
    const loi: string[] = [];
    for (const v of xem) {
      if (!v.items.length) continue;
      xoaNho();
      /* khoá nhập điểm gộp (lớp · kỳ · người) dùng cho nhiều em → so cả em. */
      const xong = new Set((vx.vuaXongCuaToi(v.p) as any[]).map((x) => `${x.key}#${x.studentId ?? ''}`));
      for (const x of v.items) if (x.mine && xong.has(`${x.key}#${x.studentId ?? ''}`)) loi.push(`${v.p.userId}:${x.key}`);
    }
    assert(!loi.length, loi.slice(0, 8).join(' '));
  });

  /* ---- C3 / H1 ---- */
  check('N222-K C3/H1 · số đầu trang = badge = tab = chuông; dòng gộp mở ra đúng các mục; không khoá trùng', () => {
    for (const [v, ngay] of [...xem.map((v) => [v, NGAY] as const), ...sau.map((v) => [v, NGAY_SAU] as const)]) {
      const toi = `người ${v.p.userId} (${ngay})`;
      const moRa = new Set(phang(v.dong).map((d) => d.key));
      const thieu = v.items.filter((x) => !moRa.has(x.key)).map((x) => x.key);
      assert(!thieu.length, `${toi}: mục không nằm trong dòng nào: ${thieu.slice(0, 5)}`);
      const khoa = v.items.map((x) => x.key);
      assert(new Set(khoa).size === khoa.length, `${toi}: khoá trùng ${khoa.filter((k, i) => khoa.indexOf(k) !== i).slice(0, 5)}`);
      const badge = demDongViec(dongCuaToi(v.dong, (d: any) => d.mine), ngay);
      const tong = (ds: any[]) => ds.reduce((s, g) => s + g.n, 0);
      assert(v.summary.viec === badge.n && v.summary.viecQuaHan === badge.quaHan, `${toi}: máy chủ ${v.summary.viec}/${v.summary.viecQuaHan} ≠ badge ${badge.n}/${badge.quaHan}`);
      assert(tong(gomViecChuong(v.dong, ngay)) === badge.n, `${toi}: chuông ${tong(gomViecChuong(v.dong, ngay))} ≠ badge ${badge.n}`);
      assert(tong(gomViecTheoTab(v.dong, ngay)) === badge.n, `${toi}: tab ${tong(gomViecTheoTab(v.dong, ngay))} ≠ badge ${badge.n}`);
    }
  });

  /* ---- B2 / B3 ---- */
  check('N222-K B2/B3 · bước của việc chính SOS: người giữ mở được, thấy đúng việc chính', () => {
    const LOAI: Record<string, string> = { phoi_hop_sos: 'phoi_hop', bao_ph_yt: 'bao_ph', phoi_hop_tvv: 'bao_ph', meeting_xep_lich: 'meeting', meeting_ket_qua: 'meeting' };
    let soi = 0;
    for (const v of xem) {
      for (const cha of v.dong.filter((d) => String(d.key).startsWith('sos_cha:'))) {
        for (const c of phang(cha.con ?? [])) {
          const loai = LOAI[c.group], id = c.viecId;
          if (!loai || !id || !c.mine) continue;
          xoaNho();
          const g = gv.xemGiaoViec(v.p, loai, id);
          soi += 1;
          assert(g.viecChinh?.attemptId === Number(cha.key.split(':')[1]), `${c.key}: việc chính ${JSON.stringify(g.viecChinh?.attemptId)} ≠ ${cha.key}`);
        }
      }
    }
    assert(soi > 0, 'không soi được bước SOS nào');
  });

  /* Việc con tay: dưới một việc Vận hành và dưới một việc Ý thức (`cha_loai`). */
  let conVh: any, conYt: any;
  const tvvId = (moiViec.find((x) => x.group === 'bao_ph_yt' && x.mine && x.viecId) as any);
  check('N222-K B2 · dựng việc con tay (dưới việc Vận hành · dưới việc Ý thức)', () => {
    xoaNho();
    const nhan = xem.find((v) => v.items.some((x) => x.key === tvvId?.key && x.mine))!.p.userId;
    const goc = mg.createMgmtTask(P.admin, { title: 'N222 việc chính', assigneeUserId: nhan, due: '2026-11-30', branchId: get('SELECT branch_id AS b FROM students WHERE id = ?', tvvId.studentId).b });
    conVh = { nhan, cha: goc.id, id: mg.createMgmtTask(P.admin, { title: 'N222 việc con', parentTaskId: goc.id, assigneeUserId: nhan, due: '2026-11-30', branchId: goc.branchId }).id };
    conYt = { nhan, chaId: tvvId.viecId, id: mg.createMgmtTask(P.admin, { title: 'N222 việc con Báo PH', chaLoai: 'bao_ph', chaId: tvvId.viecId, assigneeUserId: nhan, due: '2026-11-30' }).id };
  });
  check('N222-K B2/B3 · việc con Vận hành trả tham chiếu việc chính; người giữ đọc được việc chính', () => {
    xoaNho();
    const p = loadPrincipal(conVh.nhan);
    const d = mg.mgmtTaskDetail(p, conVh.id);
    assert(d.cha?.id === conVh.cha, `cha = ${JSON.stringify(d.cha)}`);
    mg.mgmtTaskDetail(p, conVh.cha);
    gv.xemGiaoViec(p, 'bao_ph', conYt.chaId);   // việc con Ý thức: người giữ đọc được việc chính
    /* ② (A3 #2912): việc con tay dưới việc Ý thức trỏ về việc chính khác loại qua `chaViec` (`.cha` chỉ cho việc chính Vận hành — N212). */
    const dy = mg.mgmtTaskDetail(loadPrincipal(conYt.nhan), conYt.id);
    assert(dy.chaViec?.loai === 'bao_ph' && dy.chaViec.id === conYt.chaId, `chaViec = ${JSON.stringify(dy.chaViec)}`);
  });

  /* ---- A4 ---- */
  check('N222-K A4 · sinh việc chạy hai lần không thêm mục, khoá, tin', () => {
    const sinh = () => {
      xoaNho(); lenh.quetLenhDenHan(NGAY); pcGv.quetDoiDenHan(NGAY); tuyen.quetViecChinh(); xl.quetYThucHetHan(conn, NGAY); qh.baoQuaHanToanHt(NGAY); xoaNho();
      return { viec: quet().flatMap((v) => v.items.map((x) => `${v.p.userId}|${x.key}`)).sort(), tin: get('SELECT COUNT(*) AS n FROM notifications').n };
    };
    const a = sinh(), b = sinh();
    assert(JSON.stringify(a.viec) === JSON.stringify(b.viec), `lệch mục: ${b.viec.filter((k) => !a.viec.includes(k)).slice(0, 5)} / ${a.viec.filter((k) => !b.viec.includes(k)).slice(0, 5)}`);
    assert(a.tin === b.tin, `tin ${a.tin} → ${b.tin}`);
  });

  /* ---- Link trong tin / chuông: tham số web đọc được, người nhận đúng tham số ---- */
  const thamSo = new Set<string>();
  for (const f of fs.readdirSync(path.join(GOC, 'web/src/modules/congViec')).filter((f) => f.endsWith('.tsx'))) {
    for (const m of nguon(`web/src/modules/congViec/${f}`).matchAll(/(?:params|searchParams|sp)\.get\('([\w-]+)'\)/g)) thamSo.add(m[1]);
  }
  const tinMoi: { uid: number; duong: string }[] = [];
  check('N222-K · tạo tin giao việc / Khẩn / quá hạn', () => {
    const moc = get('SELECT COALESCE(MAX(id), 0) AS m FROM notifications').m;
    xoaNho();
    const g = gv.xemGiaoViec(P.admin, 'bao_ph', tvvId.viecId);
    const nguoiKhac = all(`SELECT u.id FROM users u JOIN user_roles r ON r.user_id = u.id JOIN roles ro ON ro.id = r.role_id WHERE ro.key = 'consultant' AND u.id != ?`, conYt.nhan);
    for (const u of nguoiKhac) {
      try { xoaNho(); gv.doiPhuTrach(P.admin, 'bao_ph', tvvId.viecId, { userId: u.id }); break; } catch { /* TVV chi nhánh khác */ }
    }
    xoaNho(); gv.datKhan(P.admin, 'bao_ph', tvvId.viecId, { khan: !g.khan, khanCu: g.khan });
    xoaNho(); qh.baoQuaHanToanHt('2026-11-20');
    tinMoi.push(...all(`SELECT user_id AS uid, duong FROM notifications WHERE id > ? AND duong LIKE '/cong-viec?%'`, moc));
    assert(tinMoi.length > 0, 'không sinh tin nào');
  });
  const lechLink = () => {
    const la: { uid: number; duong: string; vi: string }[] = [];
    const nho = new Map<number, { khoa: Set<string>; td: Set<string>; p: any }>();
    const cua = (uid: number) => {
      let r = nho.get(uid);
      if (!r) {
        const v = cuaAi(uid);
        const td = (gv.viecTheoDoi(v.p).nhom as any[]).flatMap((n) => [...n.mo, ...n.vuaXong]).map((d: any) => `${d.loai}:${d.refId}`);
        nho.set(uid, r = { khoa: new Set([...v.items, ...phang(v.dong)].map((x) => x.key)), td: new Set(td), p: v.p });
      }
      return r;
    };
    for (const { uid, duong } of tinMoi) {
      const q = new URL(duong, 'http://x').searchParams;
      const bo = [...q.keys()].filter((k) => !thamSo.has(k));
      if (bo.length) { la.push({ uid, duong, vi: `web không đọc "${bo}"` }); continue; }
      const viec = q.get('viec'), td = q.get('theo-doi');
      if (viec && !cua(uid).khoa.has(viec) && !(vx.daXongCua(cua(uid).p, { khoa: viec }).ds ?? []).length) la.push({ uid, duong, vi: 'người nhận không có việc này (?viec=)' });
      if (td && !cua(uid).td.has(td)) la.push({ uid, duong, vi: cua(uid).khoa.size ? 'người nhận không theo dõi (?theo-doi=)' : 'không theo dõi' });
    }
    return la;
  };
  let lech: ReturnType<typeof lechLink> = [];
  check('N222-K · link tin / chuông / quá hạn đúng tham số của người nhận', () => {
    lech = lechLink();
    const con = lech.filter((x) => !DANG_SUA.tinNguoiLam.hop(x) && !DANG_SUA.quaHanTab.hop(x));
    assert(!con.length, con.slice(0, 6).map((x) => `${x.uid} ${x.duong}: ${x.vi}`).join(' · '));
  });

  /* ---- E4 ---- */
  const daSang = (uid: number, key: string) => {
    const v = cuaAi(uid);
    assert(!v.items.some((x) => x.key === key), `${key} còn ở việc đang mở (chờ / quá hạn)`);
    xoaNho();
    assert((vx.vuaXongCuaToi(v.p) as any[]).some((x) => x.key === key), `${key} không vào "Vừa xong" của người ${uid}`);
  };
  const trongVuaXong = (uid: number, key: string) => { xoaNho(); return (vx.vuaXongCuaToi(loadPrincipal(uid)) as any[]).some((x) => x.key === key); };
  let thay: { key: string; actor: number } | undefined, khongTvv: { key: string; actor: number } | undefined;
  check('N222-K E4 · làm xong → rời việc đang mở, vào "Vừa xong" của người giữ (Vận hành · Báo PH · làm thay)', () => {
    xoaNho();
    mg.updateMgmtTask(loadPrincipal(conVh.nhan), conVh.id, { progress: 'done' });
    daSang(conVh.nhan, `mgmt:${conVh.id}`);
    const cuaTvv = (x: any) => get('SELECT s.consultant_user_id AS u FROM viec_bao_ph v JOIN students s ON s.id = v.student_id WHERE v.id = ?', x.viecId).u as number | null;
    const ds = xem.flatMap((v) => v.items.filter((x) => x.group === 'bao_ph_yt' && x.mine && x.viecId && x.viecId !== tvvId.viecId).map((x) => ({ x, uid: v.p.userId })));
    const tvvTu = ds.filter((d) => cuaTvv(d.x) === d.uid);
    const moCoi = ds.find((d) => cuaTvv(d.x) === null);
    if (tvvTu.length < 2 || !moCoi) throw new Error('cần hai việc Báo PH của TVV và một việc của em chưa có TVV');
    const bao = (uid: number, id: number) => { xoaNho(); bp.ghiKetQuaBaoPh(loadPrincipal(uid), { viecIds: [id], ketQua: 'da_bao', ngay: NGAY, ghiChu: 'Đã báo mẹ HV kết quả và lịch họp.' }); };
    const [tu, ho] = [tvvTu[0], tvvTu.find((d) => d.x.viecId !== tvvTu[0].x.viecId)!];
    bao(tu.uid, tu.x.viecId);
    daSang(tu.uid, tu.x.key);
    bao(P.admin.userId, ho.x.viecId);   // làm thay
    daSang(ho.uid, ho.x.key);
    thay = { key: ho.x.key, actor: P.admin.userId };
    bao(moCoi.uid, moCoi.x.viecId);
    khongTvv = { key: moCoi.x.key, actor: moCoi.uid };
  });

  /* ---- DANG_SUA: kiểm ngược ---- */
  check(`N222-K · DANG_SUA còn đúng (PR sửa xong thì gỡ mục): ${Object.values(DANG_SUA).map((d) => `${d.nhan} → ${d.pr}`).join(' · ')}`, () => {
    const conLech: Record<keyof typeof DANG_SUA, boolean> = {
      chuongMoTrang: !/lamTaiCho|\.href/.test(nguon('web/src/modules/platform/HopChuong.tsx'))
        && !/navigate\((x|chuaPanel)\??\.href/.test(nguon('web/src/modules/congViec/HoTroHocVienTab.tsx')),
      tinNguoiLam: lech.some(DANG_SUA.tinNguoiLam.hop),
      quaHanTab: lech.some(DANG_SUA.quaHanTab.hop),
      xongLamThay: !!thay && !trongVuaXong(thay.actor, thay.key),
      xongKhongTvv: !!khongTvv && !trongVuaXong(khongTvv.actor, khongTvv.key),
    };
    const het = (Object.keys(DANG_SUA) as (keyof typeof DANG_SUA)[]).filter((k) => !conLech[k]);
    assert(!het.length, `hết lệch — gỡ khỏi DANG_SUA: ${het.join(', ')}`);
  });

  setConfig('demo_date', ngayCu ?? TODAY); xoaNho();
}

const DANG_SUA = {
  chuongMoTrang: { nhan: '① chuông / link ?viec= không mở mục không panel', pr: 'PR-TB3' },
  /* ② việc con tay dưới việc Ý thức → việc chính · ③ Nhận Case mở panel: A3 #2912 đã sửa — kiểm thuận ở B2/B3 và D1. */
  tinNguoiLam: { nhan: '④ tin cho người làm dùng ?theo-doi=', pr: 'PR-TB3', hop: (x: { vi: string; duong: string }) => x.duong.includes('?theo-doi=') && x.vi.includes('theo dõi') },
  quaHanTab: { nhan: '⑤ tin quá hạn dùng ?tab= (web không đọc)', pr: 'PR-TB3', hop: (x: { duong: string }) => x.duong === '/cong-viec?tab=theo-doi' },
  xongLamThay: { nhan: '⑥ làm thay: không vào "Vừa xong" của người làm', pr: 'chưa giao' },
  xongKhongTvv: { nhan: '⑦ Báo PH em chưa có TVV: xong không vào "Vừa xong" của ai', pr: 'chưa giao' },
};
