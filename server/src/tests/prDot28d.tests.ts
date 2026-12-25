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
  const homNay = mot("SELECT value AS v FROM demo_config WHERE key = 'demo_date'").v as string;
  const k = await moKhungGhiGop(t, 'dot28d');
  const docHet = (sql: string, ...a: unknown[]) => k.moi.tep.prepare(sql).all(...a) as any[], doc1 = (sql: string, ...a: unknown[]) => docHet(sql, ...a)[0];
  const haiBan = (sql: string, ...a: unknown[]) => { for (const b of [k.moi, k.cu]) b.tep.prepare(sql).run(...a); };
  const gui = (method: string, url: string, body: object = {}, ai = HEAD, dongY?: string[]): Goi => ({ ai, method, url, body, dongY });
  type Luu = (ten: string, g: Goi) => Promise<TraGhi>;
  type Chan = (ma: number, g: Goi) => Promise<TraGhi>;
  /** Chạy một chuỗi lần lưu trên hai bản: 200 thì đo lượt theo tên (trần `tran`), lần bị chặn thì đúng mã và không đọc nhiều câu hơn bản cũ (N453). */
  const soLuu = async (nhom: string, tran: Record<string, number>, viec: (luu: Luu, chan: Chan) => Promise<unknown>) => {
    const ds: { ten: string; a: TraGhi; b: TraGhi }[] = [], sai: string[] = [];
    const r = await k.chayDoi((lam) => viec(
      async (ten, g) => { const [a, b] = await lam(g); if (a.ma === 200) ds.push({ ten, a, b }); else sai.push(`${ten} ${g.url} ${a.ma} ${a.than.slice(0, 200)}`); return a; },
      async (ma, g) => {
        const [a, b] = await lam(g);
        if (a.ma !== ma) sai.push(`chờ ${ma}: ${g.url} ${a.ma} ${a.than.slice(0, 200)}`);
        if (a.cau.length > b.cau.length) sai.push(`bị chặn ${ma} ${g.url}: đọc ${a.cau.length} câu, trước ${b.cau.length}\n${k.vet(a)}`);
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
  try {
    await viPham();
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
}
