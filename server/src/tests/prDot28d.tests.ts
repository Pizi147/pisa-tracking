/**
 * PHÉP KIỂM ĐỢT 28d (N456, tiếp N437) — các lần lưu Đợt 28a còn để lại đi giao dịch gộp (`ghiGop`). Khung so: `khungGhiGop.ts` ("cũ" = `GHI_GOP=0`), cách viết như prDot28a.
 */
import { moKhungGhiGop, type Goi, type Tra as TraGhi } from './khungGhiGop.ts';
import { TRAN_LUOT_GHI } from './tocDoDuong.ts';
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot28dTests(t: YThucTestKit) {
  const { checkAsync, assert, conn } = t as any;
  const { createSession, datGocNhin } = await import('../auth.ts');
  console.log('\nĐỢT 28d · Lưu gửi gộp, phần 28a để lại (N456)');
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const phien = (id: number, k: string): string => { const x = createSession(id); datGocNhin(x, k as any); return x; };
  const head = mot("SELECT ur.user_id AS id, ur.branch_id AS cn FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'manager' AND ur.branch_id IS NOT NULL ORDER BY ur.id LIMIT 1") as { id: number; cn: number };
  const HEAD = phien(head.id, 'manager');
  const GV = (conn.prepare(`SELECT ta.class_id AS lop, ta.user_id AS id, ta.skill AS mon, ta.is_core AS gvcn FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id
      WHERE ta.status = 'active' AND c.status = 'active' AND c.branch_id = ? ORDER BY ta.class_id, ta.id`).all(head.cn) as { lop: number; id: number; mon: string | null; gvcn: number }[])
    .map((x) => ({ ...x, phien: phien(x.id, 'teacher') }));
  const quanTri = mot("SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'system_admin' ORDER BY ur.id LIMIT 1");
  const ADMIN = phien(quanTri.id, 'system_admin'), cnKhac = mot("SELECT id FROM branches WHERE status = 'active' AND id <> ? ORDER BY id LIMIT 1", head.cn).id as number;
  const homNay = mot("SELECT value AS v FROM demo_config WHERE key = 'demo_date'").v as string;
  const MOI_VAI = (conn.prepare(`SELECT r.key AS vai, MIN(ur.user_id) AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id
      WHERE ur.status = 'active' AND u.status = 'active' GROUP BY r.key`).all() as { vai: string; id: number }[]).map((x) => ({ ...x, phien: createSession(x.id) }));
  const k = await moKhungGhiGop(t, 'dot28d');
  const docHet = (sql: string, ...a: unknown[]) => k.moi.tep.prepare(sql).all(...a) as any[], doc1 = (sql: string, ...a: unknown[]) => docHet(sql, ...a)[0];
  const haiBan = (sql: string, ...a: unknown[]) => { for (const b of [k.moi, k.cu]) b.tep.prepare(sql).run(...a); };
  const gui = (method: string, url: string, body: object = {}, ai = HEAD, dongY?: string[]): Goi => ({ ai, method, url, body, dongY });
  type Luu = (ten: string, g: Goi) => Promise<TraGhi>;
  type Chan = (ma: number, g: Goi) => Promise<TraGhi>;
  /** Chạy một chuỗi lần lưu trên hai bản: 200 thì đo lượt theo tên (trần `tran`), lần bị chặn thì đúng mã, thiếu quyền thì không đọc nhiều câu hơn bản cũ (N453). */
  const soLuu = async (nhom: string, tran: Record<string, number>, viec: (luu: Luu, chan: Chan) => Promise<unknown>) => {
    const ds: { ten: string; a: TraGhi; b: TraGhi }[] = [], sai: string[] = [];
    const r = await k.chayDoi((lam) => viec(
      async (ten, g) => { const [a, b] = await lam(g); if (a.ma === 200) ds.push({ ten, a, b }); else sai.push(`${ten} ${g.url} ${a.ma} ${a.than.slice(0, 200)}`); return a; },
      async (ma, g) => {
        const [a, b] = await lam(g);
        if (a.ma !== ma) sai.push(`chờ ${ma}: ${g.url} ${a.ma} ${a.than.slice(0, 200)}`);
        const [na, nb] = [a, b].map((x) => x.cau.filter((c) => !/^\s*PRAGMA/.test(c)).length);   // `PRAGMA` đi cùng `BEGIN` của giao dịch gộp
        if ([403, 404].includes(ma) && na > nb) sai.push(`bị chặn ${ma} ${g.url}: đọc ${na} câu, trước ${nb}\n${k.vet(a)}`);
        return a;
      }));
    const cao = (x: { a: TraGhi; b: TraGhi }[], ben: 'a' | 'b') => `${Math.min(...x.map((d) => d[ben].luot))}–${Math.max(...x.map((d) => d[ben].luot))}`;
    for (const ten of new Set(ds.map((d) => d.ten))) {
      const x = ds.filter((d) => d.ten === ten), vuot = x.filter((d) => d.a.luot > (tran[ten] ?? 0));
      console.log(`      đo lượt ${nhom} · ${ten}: ${cao(x, 'b')} → ${cao(x, 'a')} (${x.length} lần: ${x.map((d) => d.a.luot).join(' ')})`);
      if (vuot.length) sai.push(`${ten}: ${vuot.length} lần quá ${tran[ten] ?? 0} lượt mạng, vd ${vuot[0].a.luot}\n${k.vet(vuot[0].a)}`);
    }
    assert(!sai.length && !r.sai.length, [...sai, ...r.sai].join('\n      '));
    return ds;
  };
  /** `dk` đúng thì câu chèn vào `bang` hỏng ở cả hai bản. */
  const hongKhi = async (bang: string, dk: string, viec: () => Promise<unknown>) => {
    haiBan(`CREATE TRIGGER zz_hong BEFORE INSERT ON ${bang} WHEN ${dk} BEGIN SELECT RAISE(ABORT, 'hỏng thử'); END`);
    const loi = console.error; console.error = () => {};
    try { await viec(); } finally { console.error = loi; haiBan('DROP TRIGGER zz_hong'); }
  };
  /** GV thứ `n` của chi nhánh, không trùng. */
  const nguoi = (n: number) => [...new Map(GV.map((g) => [g.id, g])).values()][n];
  const ngay = (n: number) => { const d = new Date(`${homNay}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  try {
    await viPham();
    await suaKetQua();
    await taoViec();
    await suaViec();
    await chiNhanh();
    await hamVuaDay();
  } finally { k.dong(); }

  /** Việc 1 · Ghi vi phạm cho nhiều HV / nhiều vi phạm cho một HV (`POST /violations/nhieu`). */
  async function viPham() {
    /** Lớp đông của chi nhánh có cả GVCN và GV bộ môn: người ghi là GV bộ môn thì có tin cho GVCN và TVV. */
    const lop = (docHet(`SELECT e.class_id AS id FROM enrollments e JOIN students s ON s.id = e.student_id AND s.status = 'active' WHERE e.status = 'active' GROUP BY e.class_id HAVING COUNT(*) >= 8 ORDER BY COUNT(*) DESC, 1`) as { id: number }[])
      .map((x) => x.id).find((id) => GV.some((g) => g.lop === id && g.gvcn) && GV.some((g) => g.lop === id && !g.gvcn && !GV.some((y) => y.lop === id && y.gvcn && y.id === g.id)))!;
    const gvcn = GV.find((g) => g.lop === lop && g.gvcn)!, gvbm = GV.find((g) => g.lop === lop && !g.gvcn && g.id !== gvcn.id)!;
    const HV = docHet("SELECT s.id FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = ? AND e.status = 'active' AND s.status = 'active' ORDER BY s.id", lop).map((x) => x.id as number);
    const NGOAI = doc1(`SELECT s.id FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' JOIN classes c ON c.id = e.class_id WHERE c.branch_id <> ? AND s.status = 'active' ORDER BY s.id`, head.cn).id as number;
    let n = 0;
    const dong = (ten: string, them: object = {}) => ({ categories: ['homework'], ten, moTa: '', occurredOn: homNay, ...them });
    const ghi = (ids: number[], them: object = {}, ai = gvbm.phien): Goi => gui('POST', '/violations/nhieu', { studentIds: ids, lines: [dong('Không nộp bài')], idempotencyKey: `dot28d-vp-${++n}`, ...them }, ai);
    const TRAN = TRAN_LUOT_GHI.viPhamNhieu;

    await checkAsync('GD-1 · Vi phạm nhiều HV: một / nhiều HV, nhiều dòng, nhắc nhở, gửi lại, đủ 3 vi phạm, vào lần xử lý còn dở, HV ngoài phạm vi trong nhóm, bị chặn → như `GHI_GOP=0`, đúng trần, không tăng theo số HV', async () => {
      const ds = await soLuu('vi phạm', TRAN, async (luu, chan) => {
        await luu('ghi', ghi(HV.slice(0, 1)));
        await luu('ghi', ghi(HV.slice(0, 2)));
        await luu('ghi', ghi(HV.slice(0, 4)));
        await luu('ghi', ghi(HV.slice(0, 8), { moTaRieng: { [HV[1]]: 'Nộp nửa bài' } }));   // có HV đủ 3 vi phạm trong 2 tuần
        await luu('ghi', ghi(HV.slice(0, 8), {}, gvcn.phien));   // GVCN tự ghi
        await luu('ghi', ghi(HV.slice(0, 8), { chiNhac: true }));
        await luu('ghi', ghi(HV.slice(0, 1), { lines: Array.from({ length: 10 }, (_, i) => dong(`Vi phạm số ${i + 1}`)) }));
        const g = ghi([HV[3], NGOAI, 99_999_999, HV[4]]), a = JSON.parse((await luu('ghi', g)).than);
        assert(a.ok.length === 2 && a.loi.map((x: any) => x.ma).join() === '403,404', JSON.stringify(a));
        const lai = JSON.parse((await luu('gửi lại', g)).than);
        assert(JSON.stringify(lai.ok) === JSON.stringify(a.ok), `gửi lại: ${JSON.stringify(lai)}`);
        const la = JSON.parse((await luu('bị từ chối', ghi([NGOAI, 99_999_999]))).than);
        assert(!la.ok.length && la.loi.length === 2, JSON.stringify(la));
        /* Xử lý xong, việc Trao đổi với PH còn mở → vi phạm sau tự vào lần đó (N384). */
        for (const h of HV.slice(0, 2)) {
          const vp = docHet('SELECT id FROM violations WHERE student_id = ? AND chi_nhac = 0 ORDER BY id DESC LIMIT 3', h).map((x) => x.id);
          const [x] = [await k.goi(k.moi, gui('POST', `/students/${h}/y-thuc/xu-ly`, { violationIds: vp, performedOn: homNay, performerUserId: gvcn.id, note: 'Đã nhắc riêng', idempotencyKey: `dot28d-xl-${h}` }, gvcn.phien)),
            await k.goi(k.cu, gui('POST', `/students/${h}/y-thuc/xu-ly`, { violationIds: vp, performedOn: homNay, performerUserId: gvcn.id, note: 'Đã nhắc riêng', idempotencyKey: `dot28d-xl-${h}` }, gvcn.phien))];
          assert(x.ma === 200, `xử lý: ${x.ma} ${x.than.slice(0, 200)}`);
        }
        const v = JSON.parse((await luu('vào lần xử lý', ghi(HV.slice(0, 8)))).than);
        assert(v.ok.filter((x: any) => x.vaoLan).length === 2, `vào lần: ${JSON.stringify(v)}`);
        await chan(400, ghi(HV.slice(0, 2), { lines: [dong('ab')] }));
        await chan(400, ghi(HV.slice(0, 9)));
        /* Hoàn tác ngay sau khi ghi = xoá vi phạm vừa ghi. */
        const vua = JSON.parse((await luu('ghi', ghi(HV.slice(5, 7)))).than);
        for (const o of vua.ok) await chan(200, gui('DELETE', `/violations/${o.ids[0]}`, {}, gvbm.phien));
      });
      const luot = (i: number) => ds.filter((d) => d.ten === 'ghi')[i].a.luot;
      assert(luot(3) <= luot(1) + 2, `8 HV ${luot(3)} lượt, 2 HV ${luot(1)} lượt: tăng theo số HV`);
    });

    await checkAsync('GD-2 · Vi phạm nhiều HV: một HV hỏng ở câu ghi (vi phạm, nhật ký) → HV đó vào `loi`, HV khác vẫn lưu, như `GHI_GOP=0`', async () => {
      const ra: any[] = [];
      const r = await k.chayDoi(async (lam) => {
        await hongKhi('violations', `NEW.student_id = ${HV[1]}`, async () => { ra.push(JSON.parse((await lam(ghi(HV.slice(0, 3))))[0].than)); });
        const ma = (k.moi.tep.prepare('SELECT student_code AS m FROM students WHERE id = ?').get(HV[2]) as any).m;
        await hongKhi('audit_logs', `NEW.entity_label LIKE '${ma}%'`, async () => { ra.push(JSON.parse((await lam(ghi(HV.slice(0, 3))))[0].than)); });
      });
      assert(!r.sai.length && ra.map((x) => `${x.ok.map((o: any) => o.studentId)}|${x.loi.map((l: any) => l.studentId)}`).join(' ') === `${HV[0]},${HV[2]}|${HV[1]} ${HV[0]},${HV[1]}|${HV[2]}`, `${JSON.stringify(ra)} · ${r.sai.join('\n      ')}`);
    });

    await checkAsync('GD-3 · Vi phạm nhiều HV: cùng khoá gửi hai lần, lần kia lưu xong giữa lúc kiểm và `BEGIN` → không thêm dòng thứ hai', async () => {
      const g = ghi(HV.slice(2, 4)), key = `${(g.body as any).idempotencyKey}:${HV[2]}:0`;
      let ra: TraGhi[] = [];
      const r = await k.chayDoi(async (lam) => {
        await k.chenTruocBegin(`INSERT INTO violations (student_id, cycle_id, class_id, category, occurred_on, reported_on, reported_by, ten, description, idempotency_key, created_at)
          SELECT student_id, cycle_id, class_id, category, occurred_on, reported_on, reported_by, ten, description, ?, created_at FROM violations WHERE student_id = ? ORDER BY id DESC LIMIT 1`, [key, HV[2]], async () => { ra = await lam(g); });
      });
      const kq = JSON.parse(ra[0].than), so = doc1('SELECT COUNT(*) AS n FROM violations WHERE idempotency_key = ?', key).n;
      assert(!r.sai.length && so === 1 && kq.ok.some((o: any) => o.studentId === HV[3]), `${so} dòng · ${ra[0].than} · ${r.sai.join('\n      ')}`);
    });

    await checkAsync('GD-4 · Vi phạm nhiều HV: mất kết nối ở từng câu ghi → báo lỗi và không bảng nào đổi, lưu lại thì được', async () => {
      for (const g of [ghi(HV.slice(0, 4)), ghi(HV.slice(4, 5), { lines: [dong('Một'), dong('Hai trong'), dong('Ba trong')].slice(1) }), ghi(HV.slice(4, 8), { chiNhac: true })]) {
        const r = await k.matLuong(g);
        assert(!r.sai.length && r.hong >= 2, `${r.hong} lần hỏng · ${r.sai.join('\n      ')}`);
      }
    });
  }

  /** Việc 2 · Sửa lần ghi Kết quả PA (`POST /followups/:id/sua`): giữ lựa chọn = sửa chữ, đổi lựa chọn = đảo hệ quả cũ rồi ghi lại. */
  async function suaKetQua() {
    type P = { id: number; kind: string; preset: number; sb: number | null; hv: number };
    const ds = docHet(`SELECT iv.id, iv.kind, iv.preset, iv.so_buoi AS sb, s.id AS hv FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id JOIN students s ON s.id = sc.student_id
        JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' WHERE s.branch_id = ? AND s.status = 'active' AND iv.status = 'started' AND sc.status <> 'done' AND (iv.preset = 0 OR iv.confirmed_at IS NOT NULL)
        GROUP BY iv.id ORDER BY iv.id`, head.cn) as P[];
    const loc = (kind: string, preset: number) => ds.filter((x) => x.kind === kind && x.preset === preset);
    const TU = loc('self_study', 0), QC = loc('self_study', 1), TT = loc('tutor', 0), BT = loc('bo_tro', 1), MP = loc('bo_tro_mien_phi', 1);
    const gvKhac = GV.find((g) => !conn.prepare('SELECT 1 FROM enrollments e JOIN teacher_assignments ta ON ta.class_id = e.class_id WHERE e.student_id = ? AND ta.user_id = ?').get(TU[0].hv, g.id))!;
    const NHO = { decision: 'ask_manager', decisionNote: 'Nhờ Head xem giúp hướng tiếp theo' };
    const than = (b: object) => ({ outcome: 'partial', note: 'HV làm đủ bài, còn sai phần nối âm', decision: 'keep', ...b });
    const ghi = (x: P, b: object = {}): Goi => gui('POST', `/interventions/${x.id}/result`, than(b));
    const lan = (x: P) => doc1('SELECT id FROM case_followups WHERE intervention_id = ? ORDER BY id DESC LIMIT 1', x.id).id as number;
    const sua = (x: P, b: object = {}, ai = HEAD, f = lan(x)): Goi => gui('POST', `/followups/${f}/sua`, than(b), ai);
    /** Lần ghi ban đầu ở cả hai bản, không đo. */
    const gvCua = (x: P) => GV.find((g) => conn.prepare("SELECT 1 FROM enrollments e WHERE e.class_id = ? AND e.student_id = ? AND e.status = 'active'").get(g.lop, x.hv) && g.gvcn)!.phien;
    const san = async (g: Goi) => { for (const b of [k.moi, k.cu]) { const r = await k.goi(b, g); assert(r.ma === 200, `${g.url}: ${r.ma} ${r.than.slice(0, 200)}`); } };

    await checkAsync('GD-5 · Sửa kết quả PA: sửa chữ, đổi quyết định qua lại, Tutor, lần cuối kèm Mini Test, Hoàn tác sau khi sửa, bị chặn → như `GHI_GOP=0`, đúng trần', async () => {
      await soLuu('sửa kết quả', TRAN_LUOT_GHI.suaKetQua, async (luu, chan) => {
        await san(ghi(TU[0]));
        await luu('sửa chữ', sua(TU[0], { note: 'HV làm đủ bài, sửa lại nhận xét' }));
        await luu('sửa chữ', sua(TU[0], { note: 'HV làm đủ bài, sửa lại nhận xét' }));   // không đổi gì
        await chan(403, sua(TU[0], { note: 'Người ngoài sửa nhận xét' }, gvKhac.phien));
        await chan(400, sua(TU[0], { note: 'ngắn' }));
        await chan(404, sua(TU[0], {}, HEAD, 99_999_999));
        await luu('đảo', sua(TU[0], { decision: 'adjust', decisionNote: 'Đổi sang bài ngắn hơn', adjust: { description: 'Mỗi ngày nghe một đoạn ngắn rồi chép lại' } }));
        await luu('sửa chữ', sua(TU[0], { decision: 'adjust', decisionNote: 'Đổi sang bài ngắn hơn, dễ hơn' }));
        await luu('đảo', sua(TU[0], NHO));
        await luu('sửa chữ', sua(TU[0], { ...NHO, decisionNote: 'Nhờ Head gọi phụ huynh trong tuần này' }));
        await luu('đảo', sua(TU[0], { outcome: 'unchanged' }));
        await luu('đảo', sua(TU[0], { outcome: 'improved', decision: 'end' }));
        await luu('sửa chữ', sua(TU[0], { outcome: 'improved', decision: 'end', note: 'HV làm đủ bài, đã nối âm được' }));
        await luu('đổi sang Thay', sua(TU[0], { decision: 'replace', decisionNote: 'Tự học chưa đủ', newPlan: { kind: 'extra_homework', description: 'Giao thêm một đề nghe mỗi tuần' } }));
        await luu('đảo', sua(TU[0]));   // bỏ Thay: xoá PA mới
        await chan(200, gui('POST', `/followups/${lan(TU[0])}/hoan-tac`));
        for (const x of [QC[0], BT[0]]) { await san(ghi(x)); await luu('sửa chữ', sua(x, { note: 'HV làm đủ bài, sửa lại nhận xét' })); await luu('đảo', sua(x, { outcome: 'unchanged' })); }
        const gv = gvCua(QC[1]);   // GV tự ghi rồi tự sửa
        await san({ ...ghi(QC[1]), ai: gv });
        await luu('sửa chữ', sua(QC[1], { note: 'HV làm đủ bài, GV sửa lại nhận xét' }, gv));
        await luu('đảo', sua(QC[1], { outcome: 'unchanged' }, gv));
        const buoi = (n: number, chu: string) => ({ soBuoi: n, buoiDuKien: 3, buoi: [{ tutorId: null, tutor: 'Tutor ngoài', soBuoi: n, nhanXet: chu }] });
        await san(ghi(TT[0], buoi(2, 'HV theo được bài, cần luyện thêm')));
        await luu('sửa chữ', sua(TT[0], buoi(3, 'HV theo được bài, đã luyện thêm')));
        await luu('đảo', sua(TT[0], { outcome: 'unchanged', ...buoi(1, 'HV nghỉ một buổi, chưa theo kịp') }));
        const mp = MP.find((x) => x.sb === 2)!, mt = (dung: number) => ({ outcome: 'improved', soBuoi: 2, miniTest: { dung, tong: 10, ngay: homNay } });
        await san(ghi(mp, mt(8)));
        await luu('Mini Test', sua(mp, mt(5)));
        await luu('Mini Test', sua(mp, mt(9)));
        /* Lần ghi cũ (đã có lần sau): sửa chữ được, đổi lựa chọn thì không. */
        await san(ghi(TU[1])); const cu = lan(TU[1]);
        await san(ghi(TU[1], { outcome: 'unchanged' }));
        await luu('sửa chữ', sua(TU[1], { note: 'HV làm đủ bài, sửa lần ghi cũ' }, HEAD, cu));
        await chan(400, sua(TU[1], { outcome: 'improved' }, HEAD, cu));
      });
    });

    await checkAsync('GD-6 · Sửa kết quả PA: người khác đổi lần ghi này ngay trước `BEGIN` → người sau gặp đúng câu báo (404 / chỉ sửa được chữ), không ghi đè', async () => {
      const x = TU[2]; await san(ghi(x)); const f = lan(x);
      const r = await k.chayDoi(async (lam) => {
        let ra: TraGhi[] = [];
        const chen = await k.chenTruocBegin(`INSERT INTO case_followups (case_id, intervention_id, observed_on, observer_user_id, outcome, note, next_step, cycle_no, late, created_at)
          SELECT case_id, intervention_id, observed_on, observer_user_id, 'unchanged', 'Người khác ghi kỳ sau', next_step, cycle_no + 1, 0, created_at FROM case_followups WHERE id = ?`, [f], async () => { ra = await lam(sua(x, { outcome: 'improved' }, HEAD, f)); });
        assert(chen.join() === '1,1' && ra[0].ma === 400 && ra[0].than.includes('Lần ghi cũ'), `${chen} · ${ra[0]?.ma} ${ra[0]?.than.slice(0, 200)}`);
        const chen2 = await k.chenTruocBegin('DELETE FROM case_followups WHERE id = ?', [f], async () => { ra = await lam(sua(x, { note: 'Sửa lần ghi đã bị xoá' }, HEAD, f)); });
        assert(chen2.join() === '1,1' && ra[0].ma === 404, `${chen2} · ${ra[0]?.ma}`);
      });
      assert(!r.sai.length, r.sai.join('\n      '));
    });

    await checkAsync('GD-7 · Sửa kết quả PA: mất kết nối ở từng câu ghi → báo lỗi và không bảng nào đổi, lưu lại thì được', async () => {
      for (const [x, b] of [[QC[0], { outcome: 'unchanged', note: 'HV làm đủ bài, sửa lần hai' }], [BT[0], NHO]] as const) {
        const r = await k.matLuong(sua(x, b));
        assert(!r.sai.length && r.hong >= 2, `${r.hong} lần hỏng · ${r.sai.join('\n      ')}`);
      }
    });
  }

  /** Tạo việc giao tay ở cả hai bản, không đo; trả id. */
  async function taoSan(them: object, ai = HEAD): Promise<number> {
    const g = gui('POST', '/mgmt-tasks', { title: 'Chuẩn bị phòng thi thử', branchId: head.cn, due: homNay, assigneeUserId: GV[0].id, ...them }, ai);
    const [a, b] = [await k.goi(k.moi, g), await k.goi(k.cu, g)];
    assert(a.ma === 200 && b.ma === 200 && JSON.parse(a.than).id === JSON.parse(b.than).id, `tạo việc: ${a.ma} ${a.than.slice(0, 200)}`);
    return JSON.parse(a.than).id as number;
  }
  /** Việc 3 · Tạo việc giao tay (`POST /mgmt-tasks`). */
  async function taoViec() {
    const lop = GV[0].lop, HV = docHet("SELECT s.id FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = ? AND e.status = 'active' AND s.status = 'active' ORDER BY s.id LIMIT 3", lop).map((x) => x.id as number);
    let n = 0;
    const tao = (them: object = {}, ai = HEAD): Goi => gui('POST', '/mgmt-tasks', { title: 'Chuẩn bị phòng thi thử', branchId: head.cn, due: ngay(2), assigneeUserId: nguoi(0).id, idempotencyKey: `dot28d-viec-${++n}`, ...them }, ai);
    const con = (m: number) => Array.from({ length: m }, (_, i) => ({ title: `Bước ${i + 1}: gọi phụ huynh`, assigneeUserId: nguoi(i % 4).id, due: ngay(i % 3), ...(i ? {} : { gio: '15:30', khan: true, theoDoiIds: [nguoi(5).id] }) }));

    await checkAsync('GD-8 · Tạo việc giao tay: một việc, có giờ / khẩn / theo dõi, lớp + HV, kèm việc con, việc con của việc tay, của Ý thức, của SOS, Nhân bản tệp, gửi lại, bị chặn → như `GHI_GOP=0`, đúng trần', async () => {
      await soLuu('tạo việc', TRAN_LUOT_GHI.taoViec, async (luu, chan) => {
        const a = JSON.parse((await luu('một việc', tao())).than).id as number;
        await luu('một việc', tao({ gio: '14:00', khan: true, theoDoiIds: [nguoi(1).id, nguoi(2).id], note: 'Kê lại bàn ghế' }));
        await luu('một việc', tao({ assigneeUserId: nguoi(1).id, branchId: null }, nguoi(0).phien));   // GV giao GV, máy tự lấy chi nhánh
        await luu('một việc', tao({ assigneeUserId: nguoi(0).id }, nguoi(0).phien));   // tự giao
        await luu('một việc', tao({ classId: lop, studentIds: HV, lap: { kieu: 'tuan', ngay: [1, 3] } }));
        await luu('kèm việc con', tao({ viecCon: con(1) }));
        await luu('kèm việc con', tao({ viecCon: con(5), khan: true }));
        const g = tao({ viecCon: con(2) }), x = JSON.parse((await luu('kèm việc con', g)).than).id;
        assert(JSON.parse((await luu('gửi lại', g)).than).id === x, 'gửi lại ra việc khác');
        haiBan("INSERT INTO attachments (owner_type, owner_id, kind, url, display_name, uploaded_by, created_at) VALUES ('task', ?, 'link', 'https://vi-du.test/de', 'Đề thi thử', ?, '2026-01-01T00:00:00.000Z')", a, head.id);
        await luu('một việc', tao({ tepTu: [doc1("SELECT id FROM attachments WHERE owner_type = 'task' AND owner_id = ? ORDER BY id DESC", a).id] }));
        await luu('việc con', tao({ parentTaskId: a, assigneeUserId: null, due: null }));
        await luu('việc con', tao({ parentTaskId: a, assigneeUserId: nguoi(1).id }, nguoi(0).phien));   // người giữ việc chính chia việc
        const yt = HV[0], vp = gui('POST', '/violations/nhieu', { studentIds: [yt], lines: [1, 2, 3].map((i) => ({ categories: ['homework'], ten: `Không nộp bài ${i}`, moTa: '', occurredOn: homNay })), idempotencyKey: 'dot28d-viec-vp' }, HEAD);
        for (const b of [k.moi, k.cu]) { const r = await k.goi(b, vp); assert(r.ma === 200 && JSON.parse(r.than).ok.length === 1, `vi phạm: ${r.ma} ${r.than.slice(0, 200)}`); }
        const sos = doc1(`SELECT DISTINCT x.attempt_id AS id FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id AND COALESCE(a.kind, 'mock') = 'mock'
            JOIN students s ON s.id = a.student_id LEFT JOIN viec_sos_cha v ON v.attempt_id = a.id WHERE v.xong_luc IS NULL AND s.status = 'active' AND s.branch_id = ? ORDER BY 1`, head.cn)?.id;
        await luu('việc con', tao({ chaLoai: 'xu_ly', chaId: yt }));
        await luu('việc con', tao({ chaLoai: 'sos', chaId: sos }));
        await chan(400, tao({ assigneeUserId: null }));
        await chan(400, tao({ assigneeUserId: 99_999_999 }));
        await chan(400, tao({ viecCon: [...con(2), { title: '' }] }));   // việc con cuối sai: cả lần không lưu
        await chan(403, tao({ parentTaskId: a }, nguoi(3).phien));
        await chan(404, tao({ parentTaskId: 99_999_999 }));
        await chan(200, gui('DELETE', `/mgmt-tasks/${x}`));   // Hoàn tác ngay = xoá việc vừa tạo
      });
    });

    await checkAsync('GD-9 · Tạo việc giao tay: người khác vừa lấy mất mã việc, hoặc cùng khoá đã lưu xong ngay trước `BEGIN` → mã kế tiếp, không thêm việc thứ hai', async () => {
      const chen = (khoa: string | null, ma: string) => [`INSERT INTO tasks (code, title, kind, task_type, branch_id, progress, source_type, created_by, created_at, idempotency_key)
          VALUES (?, 'Việc người khác vừa tạo', 'branch_ops', 'long_term', ?, 'not_started', 'manual', ?, '2026-01-01T00:00:00.000Z', ?)`, [ma, head.cn, head.id, khoa]] as [string, unknown[]];
      const ke = () => { const m = Number(doc1("SELECT MAX(CAST(SUBSTR(code, 4) AS INTEGER)) AS m FROM tasks WHERE code GLOB 'CV-[0-9]*'").m) + 1; return `CV-${String(m).padStart(4, '0')}`; };
      const r = await k.chayDoi(async (lam) => {
        let ra: TraGhi[] = [];
        const m = ke(), c1 = await k.chenTruocBegin(...chen(null, m), async () => { ra = await lam(tao({ viecCon: con(2) })); });
        assert(c1.join() === '1,1' && ra[0].ma === 200 && JSON.parse(ra[0].than).code > m, `${c1} · ${m} · ${ra[0].than.slice(0, 120)}`);
        const g = tao(), c2 = await k.chenTruocBegin(...chen((g.body as any).idempotencyKey, ke()), async () => { ra = await lam(g); });
        assert(c2.join() === '1,1' && ra[0].ma === 200 && JSON.parse(ra[0].than).title === 'Việc người khác vừa tạo', `${c2} · ${ra[0].ma} ${ra[0].than.slice(0, 200)}`);
      });
      assert(!r.sai.length, r.sai.join('\n      '));
    });

    await checkAsync('GD-10 · Tạo việc giao tay: mất kết nối ở từng câu ghi → báo lỗi và không bảng nào đổi, lưu lại thì được', async () => {
      for (const g of [tao({ gio: '14:00', khan: true, classId: lop, studentIds: HV }), tao({ viecCon: con(3) })]) {
        const r = await k.matLuong(g);
        assert(!r.sai.length && r.hong >= 2, `${r.hong} lần hỏng · ${r.sai.join('\n      ')}`);
      }
    });
  }

  /** Việc 4 · Sửa việc giao tay (`PATCH /mgmt-tasks/:id`), Duyệt đề nghị hạn và Hoàn tác duyệt đi cùng hàm (`apDungDeNghiHan`, `huyDuyetHan`). */
  async function suaViec() {
    const lop = GV[0].lop, HV = docHet("SELECT s.id FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = ? AND e.status = 'active' AND s.status = 'active' ORDER BY s.id LIMIT 3", lop).map((x) => x.id as number);
    const sua = (id: number, b: object, ai = HEAD): Goi => gui('PATCH', `/mgmt-tasks/${id}`, b, ai);
    const ngoai = nguoi(6);

    await checkAsync('GD-11 · Sửa việc giao tay: chữ, hạn, giờ, đổi người + Hoàn tác, theo dõi, lặp, lớp + HV, đổi chi nhánh kèm việc con, việc đã xong, duyệt / huỷ duyệt hạn, bị chặn → như `GHI_GOP=0`, đúng trần', async () => {
      const cha = await taoSan({ theoDoiIds: [nguoi(1).id] }), con = await taoSan({ parentTaskId: cha, assigneeUserId: nguoi(1).id, due: ngay(1) }), con2 = await taoSan({ parentTaskId: cha, assigneeUserId: nguoi(2).id, classId: lop, studentIds: HV.slice(0, 2) });
      await soLuu('sửa việc', TRAN_LUOT_GHI.suaViec, async (luu, chan) => {
        await luu('chữ, hạn', sua(cha, { title: 'Chuẩn bị phòng thi thử lần 2', note: 'Kê lại bàn ghế' }));
        await luu('chữ, hạn', sua(cha, {}));
        await luu('chữ, hạn', sua(cha, { due: ngay(3), gio: '15:00', lyDoDoiHan: 'Phòng bận' }));
        await luu('chữ, hạn', sua(cha, { due: ngay(4) }));
        await luu('chữ, hạn', sua(con, { title: 'Gọi phụ huynh', due: ngay(2) }, nguoi(0).phien));   // người giữ việc chính sửa việc con
        await luu('chữ, hạn', sua(con, { note: 'Đã gọi hai người' }, nguoi(1).phien));   // người phụ trách
        await luu('đổi người', sua(cha, { assigneeUserId: nguoi(2).id }));
        await luu('Hoàn tác đổi người', sua(cha, { hoanTacGiao: true }));
        await luu('đổi người', sua(con, { assigneeUserId: nguoi(3).id }, nguoi(1).phien));   // người nhận chuyển việc
        await luu('Hoàn tác đổi người', sua(con, { hoanTacGiao: true }, nguoi(1).phien));
        await luu('đổi người', sua(cha, { assigneeUserId: nguoi(3).id, due: ngay(5), theoDoiIds: [nguoi(1).id, nguoi(4).id] }));
        await luu('theo dõi, lặp', sua(cha, { theoDoiIds: [nguoi(4).id, nguoi(5).id] }));
        await luu('theo dõi, lặp', sua(cha, { watcherUserId: nguoi(1).id }));
        await luu('theo dõi, lặp', sua(cha, { lap: { kieu: 'tuan', ngay: [2] } }));
        await luu('theo dõi, lặp', sua(cha, { lap: null }));
        await luu('theo dõi, lặp', sua(cha, { classId: lop, studentIds: HV }));
        await luu('theo dõi, lặp', sua(cha, { studentIds: HV.slice(1), classId: lop }));
        const p0 = JSON.parse((await k.goi(k.moi, { ai: HEAD, method: 'GET', url: `/mgmt-tasks/${cha}` })).than).updatedAt;
        await chan(409, sua(cha, { title: 'Người sau sửa', phienBan: `${p0}x` }));
        await chan(400, sua(cha, { title: '' }));
        await chan(400, sua(cha, { assigneeUserId: 99_999_999 }));
        await chan(403, sua(cha, { title: 'Người ngoài sửa' }, ngoai.phien));
        await chan(403, sua(con2, { due: ngay(9) }, nguoi(2).phien));   // người nhận không tự đổi hạn
        await chan(404, sua(99_999_999, { title: 'Không có việc này' }));
        /* Người nhận đề nghị hạn → người giao duyệt → huỷ quyết định → duyệt lại; đề nghị nữa rồi Head sửa hạn thẳng (thẻ tự đóng). */
        const xin = async (n: number) => { for (const b of [k.moi, k.cu]) { const r = await k.goi(b, gui('POST', `/giao-viec/van_hanh/${con2}/de-nghi-han`, { han: ngay(n), gio: '16:00', lyDo: 'Chờ phụ huynh trả lời' }, nguoi(2).phien)); assert(r.ma === 200, `đề nghị: ${r.ma} ${r.than.slice(0, 200)}`); }
          return doc1("SELECT id FROM yeu_cau_duyet WHERE loai = 'doi_han' ORDER BY id DESC").id as number; };
        const yc = await xin(6);
        await luu('duyệt hạn', gui('POST', `/yeu-cau/${yc}/duyet`));
        await luu('duyệt hạn', gui('POST', `/yeu-cau/${yc}/huy-quyet-dinh`, { lyDo: 'Duyệt nhầm hạn' }));
        await luu('chữ, hạn', sua(con2, { due: ngay(7) }));
        await luu('đổi chi nhánh', sua(cha, { branchId: cnKhac }, ADMIN));
        await luu('đổi chi nhánh', sua(cha, { branchId: head.cn }, ADMIN));
        for (const b of [k.moi, k.cu]) await k.goi(b, gui('POST', `/mgmt-tasks/${con}/update`, { progress: 'done' }));
        await luu('đổi người', sua(con, { assigneeUserId: nguoi(4).id, due: ngay(8) }));   // việc đã xong: một chuông "A đã sửa …"
        await luu('chữ, hạn', sua(con, { note: 'Bổ sung sau khi xong' }));
      });
    });

    await checkAsync('GD-12 · Sửa việc giao tay: người khác sửa ngay trước `BEGIN` → người sau 409, giữ bản của người trước', async () => {
      const id = await taoSan({}), moc = '2030-01-01T00:00:00.000Z';
      const r = await k.chayDoi(async (lam) => {
        for (const b of [{ title: 'Người sau sửa' }, { assigneeUserId: nguoi(2).id }]) {
          haiBan('UPDATE tasks SET updated_at = NULL WHERE id = ?', id);
          let ra: TraGhi[] = [];
          const c = await k.chenTruocBegin('UPDATE tasks SET updated_at = ? WHERE id = ?', [moc, id], async () => { ra = await lam(sua(id, b)); });
          const t0 = doc1('SELECT title AS t, assignee_user_id AS a, updated_at AS u FROM tasks WHERE id = ?', id);
          assert(c.join() === '1,1' && ra[0].ma === 409 && t0.u === moc && t0.a === nguoi(0).id && t0.t === 'Chuẩn bị phòng thi thử', `${c} · ${ra[0].ma} · ${JSON.stringify(t0)}`);
        }
      });
      assert(!r.sai.length, r.sai.join('\n      '));
    });

    await checkAsync('GD-13 · Sửa việc giao tay: mất kết nối ở từng câu ghi → báo lỗi và không bảng nào đổi, lưu lại thì được', async () => {
      const id = await taoSan({ theoDoiIds: [nguoi(1).id] });
      for (const b of [{ due: ngay(6), gio: '10:00', note: 'Dời một ngày' }, { assigneeUserId: nguoi(2).id }, { theoDoiIds: [nguoi(4).id], classId: lop, studentIds: HV }]) {
        const r = await k.matLuong(sua(id, b));
        assert(!r.sai.length && r.hong >= 2, `${Object.keys(b)}: ${r.hong} lần hỏng · ${r.sai.join('\n      ')}`);
      }
    });
  }

  /** Việc 6 · `GET /ref/branches`: hai biến thể trả đúng phạm vi từng vai (phần kèm phiên = câu trả lời không `muc`: KEM-1 ở prDot28c). */
  async function chiNhanh() {
    await checkAsync('GD-14 · Danh sách chi nhánh mọi vai: không `muc` = phạm vi xem, `muc=tao-lop` = nơi được mở lớp kèm quyền phân công', async () => {
      const cn = docHet("SELECT id, code, name FROM branches WHERE status = 'active' ORDER BY id"), sai: string[] = [];
      const xem = async (ai: string, muc = '') => { const r = await k.goi(k.moi, { ai, method: 'GET', url: `/ref/branches${muc}` }); return r.ma === 200 ? r.than : `mã ${r.ma}`; };
      assert(MOI_VAI.length >= 8 && cn.length >= 2, `${MOI_VAI.length} vai, ${cn.length} chi nhánh — ca vô nghĩa`);
      for (const { vai, id, phien: ai } of MOI_VAI) {
        const [thuong, taoLop] = [await xem(ai), await xem(ai, '?muc=tao-lop')];
        const cua = docHet('SELECT DISTINCT branch_id AS id, branch_id IS NULL AS het FROM user_roles WHERE user_id = ? AND status = \'active\'', id), het = cua.some((x) => x.het) || vai === 'scheduler';
        const lop = docHet("SELECT DISTINCT c.branch_id AS id FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id WHERE ta.user_id = ? AND ta.status = 'active'", id);
        const mong = cn.filter((b) => vai !== 'head_tutor' && (het || [...cua, ...lop].some((x) => x.id === b.id)));   // Head Tutor không có `attempt.view`
        if (thuong !== JSON.stringify(mong)) sai.push(`${vai}: ${thuong} ≠ ${JSON.stringify(mong)}`);
        if ((JSON.parse(taoLop) as any[]).some((b) => typeof b.phanCong !== 'boolean' || !cn.some((c) => c.id === b.id && c.name === b.name))) sai.push(`${vai} tạo lớp: ${taoLop}`);
        if (vai === 'system_admin' && taoLop !== JSON.stringify(cn.map((b) => ({ ...b, phanCong: true })))) sai.push(`${vai} tạo lớp phải đủ chi nhánh: ${taoLop}`);
        if (vai === 'teacher' && taoLop !== '[]') sai.push(`${vai} không được mở lớp: ${taoLop}`);
      }
      assert(!sai.length, sai.join('\n      '));
    });
  }

  /** Việc 7 · Kết nối mới (hàm vừa dậy): trang chỉ đọc không gửi `PRAGMA`; lệnh ghi nào cũng có khoá ngoại bật trước nó, đúng một lần. */
  async function hamVuaDay() {
    await checkAsync('GD-15 · Kết nối mới: đọc thì không bật khoá ngoại, ghi lẻ / giao dịch / sau khi luồng bị bỏ đều bật trước lệnh ghi đầu; bật hỏng thì không ghi', async () => {
      const dbMod: any = await import('../db.ts'), { gia } = k.moi, sai: string[] = [];
      const BAT = /^\s*PRAGMA foreign_keys = ON/i, GHI = /^\s*(BEGIN|INSERT|UPDATE|DELETE)/i;
      const SQL = "INSERT INTO moc_he_thong (khoa) VALUES (?) ON CONFLICT(khoa) DO UPDATE SET so = COALESCE(so, 0) + 1", KHOA = 'dot28d-khoa-ngoai';
      const thu = async (ten: string, viec: (c: any) => unknown, soBat = 1) => {
        const c = dbMod.moKetNoiTurso(gia.url, 'gia');
        await gia.dem(); dbMod.datKetNoiChoPhepKiem(c);
        try { await viec(c); } finally { dbMod.datKetNoiChoPhepKiem(conn); }
        const cau = (await gia.dem()).cau, bat = cau.findIndex((x) => BAT.test(x)), ghi = cau.findIndex((x) => GHI.test(x));
        if (cau.filter((x) => BAT.test(x)).length !== soBat || (soBat && (ghi < 0 || bat > ghi))) sai.push(`${ten}: ${cau.map((x) => x.slice(0, 50)).join(' ¦ ')}`);
      };
      const lay = () => doc1('SELECT so FROM moc_he_thong WHERE khoa = ?', KHOA)?.so ?? null;
      const xem = await k.goi({ ...k.moi, c: dbMod.moKetNoiTurso(gia.url, 'gia') }, { ai: HEAD, method: 'GET', url: '/ref/branches' });
      assert(xem.ma === 200 && !xem.cau.some((x) => BAT.test(x)), `GET ${xem.ma}: ${xem.cau.join(' ¦ ').slice(0, 300)}`);
      await thu('đọc', (c) => c.prepare('SELECT 1 AS n').get(), 0);
      await thu('ghi lẻ', (c) => { c.prepare(SQL).run(KHOA); c.prepare(SQL).run(KHOA); });
      await thu('tx', (c) => dbMod.tx(() => c.prepare(SQL).run(KHOA)));
      await thu('ghiGop', () => dbMod.ghiGop(() => dbMod.tx(() => dbMod.db().prepare(SQL).run(KHOA))));
      await thu('ghiGop, ghi lẻ', () => dbMod.ghiGop(() => dbMod.db().prepare(SQL).run(KHOA)));
      const warn = console.warn; console.warn = () => {};
      try {
        await thu('luồng bị bỏ', async (c) => { c.prepare(`${SQL} RETURNING so`).all(KHOA); await gia.cheDo({ boLuong: true }); await gia.dem(); c.prepare(SQL).run(KHOA); });
        const truoc = lay();
        await thu('bật hỏng', async (c) => {
          await gia.cheDo({ http: { ma: 401, n: 1 } });
          let loi: Error | null = null;
          try { c.prepare(SQL).run(KHOA); } catch (e) { loi = e as Error; }
          if (!loi || lay() !== truoc) sai.push(`bật hỏng: ${loi?.message ?? 'không báo lỗi'} · ${truoc} → ${lay()}`);
          await gia.cheDo({}); await gia.dem();
          c.prepare(SQL).run(KHOA);   // thử lại được, và vẫn bật trước
        });
        if (lay() !== truoc + 1) sai.push(`ghi lại sau khi bật hỏng: ${truoc} → ${lay()}`);
      } finally { console.warn = warn; await gia.cheDo({}); }
      assert(!sai.length, sai.join('\n      '));
    });
  }
}
