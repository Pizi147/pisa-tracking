/**
 * PHÉP KIỂM ĐỢT 28a (N437). Việc 1: khuôn câu đọc dùng chung giữa người cùng vai (`platform/nhoCau.ts`). Việc 2: các lần lưu đi giao dịch gộp (`ghiGop`).
 * Gọi API thật qua Turso giả (`hranaGia.ts`), như prDot20 và prDot21a.
 */
import { mock } from 'node:test';
import type Database from 'libsql';
import { tepDbDangDung } from './banSaoDb.ts';
import { moKhungGhiGop, type Goi, type KhungGhiGop, type Tra as TraGhi } from './khungGhiGop.ts';
import { moTursoGia } from './prDot19.tests.ts';
import { TRAN_LUOT_GHI } from './tocDoDuong.ts';
import type { YThucTestKit } from './yThuc.tests.ts';

type Tra = { ma: number; than: string; luot: number; cau: string[] };

export async function runPrDot28aTests(t: YThucTestKit) {
  await khuonChung(t);
  await luuGop(t);
}

/** Việc 2: mỗi lần lưu so với bản `GHI_GOP=0`, đo lượt mạng, chen người khác giữa chừng, làm mất kết nối ở từng câu ghi. */
async function luuGop(t: YThucTestKit) {
  const { checkAsync, assert, conn } = t as any;
  const { createSession, datGocNhin } = await import('../auth.ts');
  const { boPhanBc, issuesForTopic, tieuChiPhan } = await import('../../../shared/domain/index.ts');
  console.log('\nĐỢT 28a · Việc 2 · Lưu gửi gộp (N437)');
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const phien = (id: number, k: string): string => { const x = createSession(id); datGocNhin(x, k as any); return x; };
  const head = mot("SELECT ur.user_id AS id, ur.branch_id AS cn FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'manager' AND ur.branch_id IS NOT NULL ORDER BY ur.id LIMIT 1") as { id: number; cn: number };
  const HEAD = phien(head.id, 'manager');
  /** GV đang dạy lớp của chi nhánh: lớp → các GV kèm phiên (mở trước khi chép DB). */
  const GV = (conn.prepare(`SELECT ta.class_id AS lop, ta.user_id AS id, ta.skill AS mon, ta.is_core AS gvcn, c.is_fast_track AS ft FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id
      WHERE ta.status = 'active' AND c.status = 'active' AND c.branch_id = ? ORDER BY ta.class_id, ta.id`).all(head.cn) as { lop: number; id: number; mon: string | null; gvcn: number; ft: number }[])
    .map((x) => ({ ...x, phien: phien(x.id, 'teacher') }));
  /**
   * 2d: PA quy chế chờ xác nhận của chi nhánh Head, Case chưa mô tả thì thêm mô tả. Ba PA đầu để xác nhận thẳng, hai PA sau có thêm một PA của GV đang chạy ở cùng Case, PA thứ sáu ở
   * Case đã hoàn thành, PA cuối để làm mất kết nối.
   */
  const homNay = mot("SELECT value AS v FROM demo_config WHERE key = 'demo_date'").v as string;
  const PA = conn.prepare(`SELECT iv.id, iv.case_id AS ca, iv.kind, iv.description AS mo FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id JOIN students s ON s.id = sc.student_id
      WHERE iv.preset = 1 AND iv.status = 'planned' AND iv.confirmed_at IS NULL AND iv.kind <> 'bo_tro' AND sc.status = 'open' AND s.status = 'active' AND s.branch_id = ?
        AND NOT EXISTS (SELECT 1 FROM yeu_cau_duyet y WHERE y.doi_tuong_loai = 'sos_case' AND y.doi_tuong_id = sc.id AND y.trang_thai = 'cho') ORDER BY iv.id LIMIT 7`)
    .all(head.cn) as { id: number; ca: number; kind: string; mo: string }[];
  for (const [i, x] of PA.entries()) {
    conn.prepare(`INSERT INTO case_issues (case_id, role, taxonomy_code, skill, observation, created_by, created_at) SELECT id, 'primary', 'other', topic, 'Đọc chậm, hay bỏ sót ý chính', ?, created_at FROM sos_cases
        WHERE id = ? AND NOT EXISTS (SELECT 1 FROM case_issues WHERE case_id = sos_cases.id AND role = 'primary')`).run(head.id, x.ca);
    if (i === 3 || i === 4) conn.prepare(`INSERT INTO case_interventions (case_id, kind, description, recorded_by, status, started_date, cycle_no, cycle_started_on, action_due, created_at, updated_at)
        SELECT id, 'extra_homework', 'Làm thêm bài nghe', ?, 'started', ?, 1, ?, ?, created_at, created_at FROM sos_cases WHERE id = ?`).run(head.id, homNay, homNay, homNay, x.ca);
    if (i === 5) conn.prepare("UPDATE sos_cases SET status = 'done', outcome = 'resolved', outcome_by = ?, outcome_at = created_at, closed_by = ?, closed_at = created_at WHERE id = ?").run(head.id, head.id, x.ca);
  }
  const k = await moKhungGhiGop(t, 'dot28a');
  const doc = async (ai: string, url: string) => JSON.parse((await k.goi(k.moi, { ai, method: 'GET', url })).than);
  const doTran = (ds: { ten: string; a: TraGhi; b: TraGhi }[], tran: number, nhan: string): string[] => {
    const cao = (x: 'a' | 'b') => `${Math.min(...ds.map((d) => d[x].luot))}–${Math.max(...ds.map((d) => d[x].luot))}`;
    console.log(`      đo lượt ${nhan}: ${cao('b')} → ${cao('a')} (${ds.length} lần: ${ds.map((d) => d.a.luot).join(' ')})`);
    const vuot = ds.filter((d) => d.a.luot > tran);
    return vuot.length ? [`${vuot.length} lần quá ${tran} lượt mạng, vd ${vuot[0].ten}: ${vuot[0].a.luot}\n${k.vet(vuot[0].a)}`] : [];
  };
  /* Sửa dữ liệu mẫu thẳng trên CẢ HAI bản chép (PTA rà). */
  const doc1 = (sql: string, ...a: unknown[]) => k.moi.tep.prepare(sql).get(...a) as any, docHet = (sql: string, ...a: unknown[]) => k.moi.tep.prepare(sql).all(...a) as any[];
  const haiBan = (sql: string, ...a: unknown[]) => { for (const b of [k.moi, k.cu]) b.tep.prepare(sql).run(...a); };
  /** PA xác nhận ở phép trước: Hoàn tác chỉ còn 15 giây, máy chậm thì quá hạn trước khi tới phép này. */
  const conHanHoanTac = (id: number) => haiBan("UPDATE audit_logs SET created_at = ? WHERE entity_type = 'case_intervention' AND action = 'case.preset.confirm' AND entity_id = ?", new Date().toISOString(), id);
  const gui = (method: string, url: string, body: object = {}, ai = HEAD, dongY?: string[]): Goi => ({ ai, method, url, body, dongY });
  /** `dk` đúng thì câu ghi nhật ký (câu cuối của thao tác) hỏng ở cả hai bản. */
  const hongKhi = async (dk: string, viec: () => Promise<unknown>) => {
    haiBan(`CREATE TRIGGER zz_hong BEFORE INSERT ON audit_logs WHEN ${dk} BEGIN SELECT RAISE(ABORT, 'hỏng thử'); END`);
    const loi = console.error; console.error = () => {};
    try { await viec(); } finally { console.error = loi; haiBan('DROP TRIGGER zz_hong'); }
  };
  try {
    await luuBaoCao();
    await luuLich();
    await luuBuocTiep();
    await xacNhanPa();
    await suaCaseLe();
    await luuKetQua();
    await conLai();
    await raLai();
  } finally { k.dong(); }

  /** 2a · tự lưu Báo cáo PH (mỗi 1,5 giây khi GV gõ). */
  async function luuBaoCao() {
    type O = { ai: string; ten: string; url: string; dot: string; phan: string; tc: string[]; em: number[]; coDiem: boolean };
    const o: O[] = [];
    for (const g of GV) for (const ft of [1, 0]) {
      if (g.ft !== ft || o.filter((x) => x.ten.startsWith(ft ? 'FT' : 'thường')).length >= 4 || o.some((x) => x.url === `/classes/${g.lop}/bao-cao-ph` && x.phan !== 'chung')) continue;
      const url = `/classes/${g.lop}/bao-cao-ph`, tr = await doc(g.phien, url);
      const ph = (tr?.phan ?? []).filter((x: any) => x.cuaToi).at(-1);
      if (!tr?.dot || !ph || !tr.em.length) continue;
      const bo = boPhanBc(tr.lop.ct)!.find((x) => x.khoa === ph.khoa)!;
      o.push({ ai: g.phien, ten: `${ft ? 'FT' : 'thường'} ${ph.khoa}`, url, dot: tr.dot, phan: ph.khoa, tc: tieuChiPhan(bo).map((x) => x.khoa), em: tr.em.map((e: any) => e.id), coDiem: !!bo.coDiem });
    }
    const than = (x: O, em: number, chu: string, them: object = {}) => ({ ai: x.ai, method: 'PUT', url: x.url, body: { dot: x.dot, phan: x.phan, studentId: em, muc: Object.fromEntries(x.tc.slice(0, 2).map((k) => [k, 'tot'])), chu, ...them } });

    await checkAsync('GB-1 · Báo cáo PH: GV đúng phần, GVCN, Head viết hộ; lưu mới, lưu tiếp, sửa điểm, bị chặn → câu trả lời và mọi bảng như `GHI_GOP=0`, đúng trần lượt mạng', async () => {
      const ds: { ten: string; a: TraGhi; b: TraGhi }[] = [];
      const r = await k.chayDoi(async (lam) => {
        for (const x of o) {
          const luu = async (ten: string, g: Goi) => { const [a, b] = await lam(g); if (a.ma === 200) ds.push({ ten: `${x.ten} ${ten}`, a, b }); return a; };
          const a = await luu('mới', than(x, x.em[0], 'Nghe ổn', { suaLuc: null }));
          await luu('tiếp', than(x, x.em[0], 'Nghe ổn hơn', { datSan: x.tc.slice(0, 1) }));
          await luu('Head viết hộ', { ...than(x, x.em[0], 'Head sửa'), ai: HEAD });
          if (x.coDiem) await luu('sửa điểm', than(x, x.em[1] ?? x.em[0], 'Có điểm', { diemSua: x.ten.startsWith('FT') ? '6.5' : 5, boDiem: true }));
          await lam(than(x, x.em[0], 'x', { suaLuc: null }));   // 409: ô đã có bản
          await lam(than(x, 999999, 'x'));
          await lam({ ...than(x, x.em[0], 'x'), ai: GV.find((g) => `/classes/${g.lop}/bao-cao-ph` !== x.url && g.id !== GV.find((y) => y.phien === x.ai)!.id)!.phien });
          assert(a.ma === 200, `${x.ten}: ${a.ma} ${a.than}`);
        }
      });
      const themCau = (d: { ten: string }) => /^thường .* sửa điểm$/.test(d.ten);   // cần điểm gốc của đúng đợt: thêm một lượt
      const sai = [...r.sai, ...doTran(ds.filter((d) => !themCau(d)), TRAN_LUOT_GHI.baoCaoPh, 'Báo cáo PH'), ...doTran(ds.filter(themCau), TRAN_LUOT_GHI.baoCaoPh + 1, 'Báo cáo PH, sửa điểm lớp thường')];
      assert(o.some((x) => x.ten.startsWith('FT')) && o.some((x) => x.ten.startsWith('thường')) && r.ma[200] >= 12 && r.ma[409] === o.length, `đã so: ${o.map((x) => x.ten)} ${JSON.stringify(r.ma)}`);
      assert(!sai.length, sai.join('\n      '));
    });

    await checkAsync('GB-2 · hai người cùng một ô: người kia lưu xong giữa lúc kiểm quyền và `BEGIN` → 409, chữ người trước còn nguyên', async () => {
      const x = o[0], em = x.em[2], sql = `INSERT INTO bao_cao_ph (class_id, dot, student_id, phan, muc, dat_san, chu, du, sua_boi, sua_luc) VALUES (?,?,?,?,'{}','[]','Chữ người trước',1,?,'2026-08-21T01:00:00.000Z')`;
      let ra: TraGhi[] = [];
      const r = await k.chayDoi(async (lam) => { await k.chenTruocBegin(sql, [Number(x.url.split('/')[2]), x.dot, em, x.phan, head.id], async () => { ra = await lam(than(x, em, 'Chữ người sau', { suaLuc: null })); }); });
      const con = k.moi.tep.prepare('SELECT chu FROM bao_cao_ph WHERE dot = ? AND student_id = ? AND phan = ?').get(x.dot, em, x.phan) as any;
      assert(!r.sai.length && ra[0].ma === 409 && con?.chu === 'Chữ người trước', `${ra[0]?.ma} ${ra[0]?.than} ${JSON.stringify(con)} ${r.sai.join(' · ')}`);
    });

    await checkAsync('GB-3 · mất kết nối ở từng câu ghi: báo lỗi và không bảng nào đổi, lưu lại thì được', async () => {
      const r = await k.matLuong(than(o[0], o[0].em[3], 'Mất mạng giữa chừng'));
      assert(!r.sai.length && r.hong >= 2, `${r.hong} lần hỏng · ${r.sai.join('\n      ')}`);
    });
  }

  /** 2b · lưu lịch một đợt Test (`/dot`) và xếp MT mới (`/xep-moi`). */
  async function luuLich() {
    const homNay = mot("SELECT value AS v FROM demo_config WHERE key = 'demo_date'").v as string;
    const tuan = (conn.prepare('SELECT id, substr(week_start, 1, 10) AS w FROM report_periods WHERE substr(week_start, 1, 10) > ? ORDER BY week_start LIMIT 30').all(homNay) as { id: number; w: string }[]);
    const dot = (loai: string, n: number) => (conn.prepare(`SELECT a.id, a.student_id AS hv, a.class_id AS lop, a.kind, a.attempt_no AS so FROM assessment_attempts a JOIN classes c ON c.id = a.class_id
        WHERE c.branch_id = ? AND c.status = 'active' AND a.status <> 'cancelled' AND a.lich_su = 0 AND a.kind ${loai} AND EXISTS (SELECT 1 FROM enrollments e WHERE e.student_id = a.student_id AND e.class_id = a.class_id AND e.status = 'active')
          AND EXISTS (SELECT 1 FROM attempt_skills k JOIN report_periods r ON r.id = k.planned_period_id WHERE k.attempt_id = a.id AND k.required = 1 AND substr(r.week_start, 1, 10) > ?)
          AND NOT EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = a.id AND (s.band IS NOT NULL OR s.raw_score IS NOT NULL)) GROUP BY a.student_id ORDER BY a.id LIMIT ${n}`)
      .all(head.cn, homNay) as { id: number; hv: number; lop: number; kind: string; so: number }[])
      .map((a) => ({ ...a, kn: (conn.prepare('SELECT skill, planned_period_id AS p FROM attempt_skills WHERE attempt_id = ? AND required = 1 ORDER BY id').all(a.id) as { skill: string; p: number }[]) }));
    const FT = dot("= 'mock'", 4), THUONG = dot("NOT IN ('mock', 'mt0')", 3);
    /** Tuần `i` kể từ cuối danh sách, khác mọi tuần HV đang có bài. */
    const ranh = (hv: number, i: number) => {
      const ban = new Set((conn.prepare('SELECT k.planned_period_id AS p FROM attempt_skills k JOIN assessment_attempts a ON a.id = k.attempt_id WHERE a.student_id = ?').all(hv) as any[]).map((x) => x.p));
      return tuan.filter((x) => !ban.has(x.id)).slice(-1 - i)[0].id;
    };
    const guiDot = (id: number, kyNang: object[], them: object = {}, ai = HEAD): Goi => ({ ai, method: 'POST', url: '/ke-hoach-test/dot', body: { attemptId: id, kyNang, force: true, ...them } });

    await checkAsync('GB-4 · Lưu lịch một đợt Test: một kỹ năng, cả đợt, kéo lượt sau, bỏ rồi đưa lại, có Hoàn tác, kèm ghi chú, xếp MT mới, bị chặn → như `GHI_GOP=0`, đúng trần', async () => {
      const ds: { ten: string; a: TraGhi; b: TraGhi }[] = [], khac: string[] = [];
      const r = await k.chayDoi(async (lam) => {
        const luu = async (ten: string, g: Goi) => { const [a, b] = await lam(g); if (a.ma === 200) ds.push({ ten, a, b }); else khac.push(`${ten} ${a.ma} ${a.than.slice(0, 160)}`); return a; };
        for (const [nhom, lo] of [['FT', FT], ['thường', THUONG]] as const) for (const x of lo) {
          await luu(`${nhom} một kỹ năng`, guiDot(x.id, [{ skill: x.kn[0].skill, periodId: ranh(x.hv, 0) }]));
          await luu(`${nhom} cả đợt`, guiDot(x.id, x.kn.map((q) => ({ skill: q.skill, periodId: ranh(x.hv, 1) })), { reason: 'Đổi lịch' }));
          await luu(`${nhom} có Hoàn tác`, guiDot(x.id, x.kn.map((q) => ({ skill: q.skill, periodId: ranh(x.hv, 2) })), { hoanTac: true }));
          await luu(`${nhom} kèm ghi chú`, guiDot(x.id, x.kn.map((q) => ({ skill: q.skill, periodId: ranh(x.hv, 3) })), { ghiChu: { classId: x.lop, studentId: x.hv, dot: x.kind === 'mock' ? `mt${x.so}` : x.kind, noiDung: 'Nhớ báo PH' } }));
          await lam(guiDot(x.id, [{ skill: x.kn[0].skill, periodId: ranh(x.hv, 0) }], {}, GV.find((g) => !conn.prepare('SELECT 1 FROM teacher_assignments WHERE user_id = ? AND class_id = ?').get(g.id, x.lop))!.phien));
        }
        for (const x of FT) {
          await luu('FT bỏ một kỹ năng', guiDot(x.id, [{ skill: x.kn[0].skill, bo: true }], { lyDoBo: 'Miễn' }));
          await luu('FT đưa lại', guiDot(x.id, [{ skill: x.kn[0].skill, bo: false, periodId: ranh(x.hv, 3) }]));
          await luu('FT bỏ có Hoàn tác', guiDot(x.id, [{ skill: x.kn[0].skill, bo: true }], { lyDoBo: 'Miễn', hoanTac: true }));   // Đợt 35d: chụp thêm phần SOS
          await lam(guiDot(x.id, [{ skill: x.kn[0].skill, bo: false, periodId: ranh(x.hv, 3) }]));
          await luu('FT kéo lượt sau', guiDot(x.id, x.kn.map((q) => ({ skill: q.skill, periodId: ranh(x.hv, 4) })), { doiSau: 1 }));
          await luu('FT xếp MT mới', { ai: HEAD, method: 'POST', url: '/ke-hoach-test/xep-moi', body: { studentId: x.hv, tuan: Object.fromEntries(['listening', 'reading', 'writing', 'speaking'].map((q) => [q, ranh(x.hv, 0)])), force: true } });
        }
        await lam(guiDot(999999, [{ skill: 'listening', periodId: tuan[0].id }]));
      });
      const nhom = [...new Set(ds.map((d) => d.ten))];
      const sai = [...r.sai, ...nhom.flatMap((t) => doTran(ds.filter((d) => d.ten === t), TRAN_LUOT_GHI.lich[t.replace(/^(FT|thường) /, '') as keyof typeof TRAN_LUOT_GHI.lich], t))];
      if (khac.length) console.log(`      không lưu được: ${khac.join('\n        ')}`);
      assert(nhom.length === 13 && khac.every((x) => / 400 \{"error":"MT\d+ phải trước/.test(x)) && r.ma[403] === FT.length + THUONG.length, `${nhom} · ${khac} · ${JSON.stringify(r.ma)}`);
      assert(!sai.length, sai.join('\n      '));
    });

    await checkAsync('GB-5 · Lưu lịch: mất kết nối ở từng câu ghi (có Hoàn tác, kèm ghi chú, xếp MT mới) → báo lỗi và không bảng nào đổi, lưu lại thì được', async () => {
      const x = THUONG[0], y = dot("= 'mock'", 5)[4], kn = x.kn.map((q) => ({ skill: q.skill, periodId: ranh(x.hv, 5) }));
      for (const [ten, g] of [['Hoàn tác', guiDot(x.id, kn, { hoanTac: true, ghiChu: { classId: x.lop, studentId: x.hv, dot: x.kind, noiDung: 'Lần hai' } })],
        ['MT mới', { ai: HEAD, method: 'POST', url: '/ke-hoach-test/xep-moi', body: { studentId: y.hv, tuan: Object.fromEntries(['listening', 'reading', 'writing', 'speaking'].map((q) => [q, ranh(y.hv, 0)])), force: true } }]] as [string, Goi][]) {
        const r = await k.matLuong(g);
        assert(!r.sai.length && r.hong >= 2, `${ten}: ${r.hong} lần hỏng · ${r.sai.join('\n      ')}`);
      }
    });
  }

  /** 2c · chọn, sửa, Hoàn tác Bước tiếp sau thi thật (`/cycles/:id/buoc-tiep`). */
  async function luuBuocTiep() {
    const homNay = mot("SELECT value AS v FROM demo_config WHERE key = 'demo_date'").v as string;
    const hen = mot('SELECT substr(week_start, 1, 10) AS w FROM report_periods WHERE substr(week_start, 1, 10) > ? ORDER BY week_start LIMIT 1 OFFSET 2', homNay).w as string;
    const HV = conn.prepare(`SELECT cy.id AS cy, cy.student_id AS hv, e.class_id AS lop FROM learning_cycles cy JOIN students s ON s.id = cy.student_id JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' JOIN classes c ON c.id = e.class_id
        WHERE cy.status = 'active' AND cy.route IS NOT NULL AND cy.buoc_tiep IS NULL AND s.status = 'active' AND s.branch_id = ? AND c.branch_id = ? AND c.is_fast_track = 1 AND c.status = 'active' GROUP BY s.id ORDER BY s.id DESC LIMIT 4`)
      .all(head.cn, head.cn) as { cy: number; hv: number; lop: number }[];
    const lopKhac = (x: { lop: number }) => mot("SELECT c.id, c.route FROM classes c WHERE c.branch_id = ? AND c.is_fast_track = 1 AND c.status = 'active' AND c.id <> ? ORDER BY c.id LIMIT 1", head.cn, x.lop) as { id: number; route: string };
    const chon = (x: { cy: number }, body: object, ai = HEAD): Goi => ({ ai, method: 'POST', url: `/cycles/${x.cy}/buoc-tiep`, body });
    const bo = (x: { cy: number }, them = ''): Goi => ({ ai: HEAD, method: 'DELETE', url: `/cycles/${x.cy}/buoc-tiep${them}` });
    const coKq = (x: { cy: number }): Goi => ({ ai: HEAD, method: 'PUT', url: `/cycles/${x.cy}/outcome`, body: { ngayThi: homNay, l: 7, r: 6.5, w: 6, s: 6.5 } });

    await checkAsync('GB-6 · Bước tiếp: Tạm dừng, Kết thúc, Học tiếp, Lộ trình mới (ngay, hẹn, lớp khác), sửa ô, đổi, Hoàn tác, bị chặn → như `GHI_GOP=0`, đúng trần', async () => {
      const ds: { ten: string; a: TraGhi; b: TraGhi }[] = [], khac: string[] = [];
      const r = await k.chayDoi(async (lam) => {
        const luu = async (ten: string, g: Goi) => { const [a, b] = await lam(g); if (a.ma === 200) ds.push({ ten, a, b }); else khac.push(`${ten} ${a.ma} ${a.than.slice(0, 200)}`); return a; };
        for (const x of HV.slice(0, 3)) {
          const l = lopKhac(x);
          await lam(chon(x, { chon: 'tam_dung' }));   // 400: chưa có kết quả thi
          await lam(coKq(x));
          await lam(chon(x, { chon: 'hoc_tiep' }, GV.find((g) => !conn.prepare('SELECT 1 FROM teacher_assignments WHERE user_id = ? AND class_id = ?').get(g.id, x.lop))!.phien));
          await luu('chọn', chon(x, { chon: 'tam_dung', lyDo: 'Nghỉ hè' }));
          await luu('Hoàn tác', bo(x));
          await luu('chọn', chon(x, { chon: 'ket_thuc' }));
          await luu('đổi', chon(x, { chon: 'hoc_tiep' }));
          await luu('Hoàn tác', bo(x));
          await luu('Hoàn tác', bo(x));
          await luu('hẹn', chon(x, { chon: 'lo_trinh_moi', batDau: hen, ghiChu: 'PH đồng ý' }));
          await luu('Huỷ hẹn', bo(x));
          const d = await luu('đổi lớp ngay', chon(x, { chon: 'hoc_tiep', lopMoiId: l.id }));
          await luu('Hoàn tác đổi lớp', { ai: HEAD, method: 'POST', url: `/cycles/${x.cy}/buoc-tiep/hoan-tac-doi-lop`, body: { dao: JSON.parse(d.than).dao } });
          await luu('chọn', chon(x, { chon: 'lo_trinh_moi' }));
          await luu('Hoàn tác', bo(x));
          await luu('chọn', chon(x, { chon: 'hoc_tiep' }));
          await luu('sửa ô', chon(x, { chon: 'hoc_tiep', sua: true, ghiChu: 'Sửa ghi chú' }));
          await luu('gửi lại', chon(x, { chon: 'hoc_tiep', sua: true, ghiChu: 'Sửa ghi chú' }));
          await lam(chon(x, { chon: 'tam_dung', sua: true }));   // 409: đang là lựa chọn khác
        }
      });
      const sai = [...r.sai, ...[...new Set(ds.map((d) => d.ten))].flatMap((t) => doTran(ds.filter((d) => d.ten === t), TRAN_LUOT_GHI.buocTiep[t as keyof typeof TRAN_LUOT_GHI.buocTiep] ?? 0, t))];
      if (khac.length) console.log(`      không lưu được: ${khac.join('\n        ')}`);
      assert(HV.length === 4 && !khac.length && r.ma[403] === 3 && r.ma[409] === 3 && r.ma[400] === 3, `${HV.length} HV · ${JSON.stringify(r.ma)}`);
      assert(!sai.length, sai.join('\n      '));
    });

    await checkAsync('GB-7 · Bước tiếp: mất kết nối ở từng câu ghi → báo lỗi và không bảng nào đổi, lưu lại thì được', async () => {
      const x = HV[3];
      await k.chayDoi(async (lam) => { await lam(coKq(x)); });
      for (const [ten, g] of [['Học tiếp đổi lớp', chon(x, { chon: 'hoc_tiep', lopMoiId: lopKhac(x).id })]] as [string, Goi][]) {
        const r = await k.matLuong(g);
        assert(!r.sai.length && r.hong >= 2, `${ten}: ${r.hong} lần hỏng · ${r.sai.join('\n      ')}`);
      }
    });
  }

  /** 2d · Xác nhận PA theo quy chế (`/interventions/:id/xac-nhan-pa`). */
  async function xacNhanPa() {
    const xn = (x: { id: number }, body: object, ai = HEAD, dongY?: string[]): Goi => ({ ai, method: 'POST', url: `/interventions/${x.id}/xac-nhan-pa`, body, dongY });
    const bo = (x: { id: number }): Goi => ({ ai: HEAD, method: 'POST', url: `/interventions/${x.id}/hoan-tac-xac-nhan` });
    const lopCua = (ca: number) => mot("SELECT e.class_id AS l FROM sos_cases sc JOIN enrollments e ON e.student_id = sc.student_id AND e.status = 'active' WHERE sc.id = ?", ca)?.l;

    await checkAsync('GB-8 · Xác nhận PA: nguyên văn, sửa rồi xác nhận, Chạy thêm, Thay, Giữ, Case đã hoàn thành, bị chặn → như `GHI_GOP=0`, đúng trần', async () => {
      const ds: { ten: string; a: TraGhi; b: TraGhi }[] = [], khac: string[] = [];
      const r = await k.chayDoi(async (lam) => {
        const luu = async (ten: string, g: Goi) => { const [a, b] = await lam(g); if (a.ma === 200) ds.push({ ten, a, b }); else khac.push(`${ten} ${a.ma} ${a.than.slice(0, 200)}`); return a; };
        for (const x of PA.slice(0, 3)) {
          await lam(xn(x, {}));   // 400: thiếu mô tả
          await lam(xn(x, { description: x.mo }, GV.find((g) => g.lop !== lopCua(x.ca) && !conn.prepare('SELECT 1 FROM teacher_assignments WHERE user_id = ? AND class_id = ?').get(g.id, lopCua(x.ca)))!.phien));   // 403
          await luu('xác nhận', xn(x, { description: x.mo }));
          await lam(xn(x, { description: x.mo }));   // 400: đã xác nhận (người khác vừa làm)
          await lam(bo(x));
          await luu('xác nhận', xn(x, { description: 'Làm lại đề nghe tuần này, ghi lỗi sai', performerName: x.kind === 'tutor' ? 'Tutor ngoài' : undefined, batDau: homNay }));
        }
        for (const x of PA.slice(3, 5)) {
          const cu = mot("SELECT id FROM case_interventions WHERE case_id = ? AND kind = 'extra_homework'", x.ca).id as number;
          await lam(xn(x, { description: x.mo }));   // 409: còn PA đang chạy, phải chọn
          await luu('xác nhận', xn(x, { description: x.mo, chon: 'them' }));
          await lam(bo(x));
          await luu('xác nhận', xn(x, { description: x.mo, chon: 'thay', thayIds: [cu] }));
          await lam(bo(x));
          await luu('xác nhận', xn(x, { chon: 'giu', lyDo: 'HV đang tiến bộ' }));
        }
        const hoi = (await lam(xn(PA[5], { description: PA[5].mo })))[0];   // 409: mở lại Case?
        await luu('mở lại Case', xn(PA[5], { description: PA[5].mo }, HEAD, [JSON.parse(hoi.than).details?.ma ?? '']));
      });
      const sai = [...r.sai, ...[...new Set(ds.map((d) => d.ten))].flatMap((t) => doTran(ds.filter((d) => d.ten === t), TRAN_LUOT_GHI.xacNhanPa[t as keyof typeof TRAN_LUOT_GHI.xacNhanPa] ?? 0, t))];
      if (khac.length) console.log(`      không lưu được: ${khac.join('\n        ')}`);
      assert(PA.length === 7 && !khac.length && r.ma[403] === 3 && r.ma[400] === 6 && r.ma[409] === 3, `${PA.length} PA · ${JSON.stringify(r.ma)}`);
      assert(!sai.length, sai.join('\n      '));
    });

    await checkAsync('GB-9 · Xác nhận PA: mất kết nối ở từng câu ghi → báo lỗi và không bảng nào đổi, lưu lại thì được', async () => {
      const r = await k.matLuong(xn(PA[6], { description: 'Làm lại đề nghe tuần này, ghi lỗi sai' }));
      assert(!r.sai.length && r.hong >= 2, `${r.hong} lần hỏng · ${r.sai.join('\n      ')}`);
    });

    await checkAsync('GB-23 · Case đã hoàn thành, thao tác sẽ hỏng ở câu ghi cuối → báo đúng lỗi đó, không hỏi "mở lại Case"', async () => {
      const x = PA[0], g = (dongY?: string[]) => gui('POST', `/interventions/${x.id}/xac-nhan-pa`, { description: x.mo }, HEAD, dongY);
      let ma: number[] = [], hong: string[] = [];
      const r = await k.chayDoi(async (lam) => {
        conHanHoanTac(x.id);
        await lam(gui('POST', `/interventions/${x.id}/hoan-tac-xac-nhan`));
        haiBan("UPDATE sos_cases SET status = 'done', outcome = 'resolved', outcome_by = ?1, outcome_at = created_at, closed_by = ?1, closed_at = created_at WHERE id = ?2", head.id, x.ca);
        await hongKhi(`NEW.entity_type = 'case_intervention' AND NEW.entity_id = ${x.id}`, async () => { hong = (await lam(g())).map((t) => t.than); });
        const [hoi] = await lam(g());
        ma.push(hoi.ma, (await lam(g([JSON.parse(hoi.than).details?.ma ?? ''])))[0].ma);
      });
      assert(!r.sai.length && hong.length === 2 && hong.every((c) => !/ở lại Case|"details"/.test(c)) && ma.join() === '409,200', `${ma} · ${hong} · ${r.sai.join('\n      ')}`);
    });

    await checkAsync('GB-25 · Xác nhận PA khi PA đang chạy ở Case KHÁC cùng kỹ năng: phải chọn, Chạy thêm, Thay, Giữ → như `GHI_GOP=0`', async () => {
      const x = PA[1], cot = docHet("SELECT name FROM pragma_table_info('sos_cases') WHERE name NOT IN ('id', 'attempt_id', 'dedup_key', 'parallel', 'origin_kind', 'status')").map((c) => c.name).join();
      const gv = GV.find((g) => g.gvcn && g.lop === doc1("SELECT e.class_id AS l FROM sos_cases sc JOIN enrollments e ON e.student_id = sc.student_id AND e.status = 'active' WHERE sc.id = ?", x.ca).l)!;
      const ma: string[] = [];
      const r = await k.chayDoi(async (lam) => {
        const xn = async (body: object, ai = HEAD) => { const [a] = await lam(gui('POST', `/interventions/${x.id}/xac-nhan-pa`, body, ai)); ma.push(`${a.ma}`); if (a.ma === 200) await bo(ai); };
        const bo = (ai = HEAD) => lam(gui('POST', `/interventions/${x.id}/hoan-tac-xac-nhan`, {}, ai));
        conHanHoanTac(x.id);
        await bo();
        haiBan(`INSERT INTO sos_cases (${cot}, parallel, origin_kind, status) SELECT ${cot}, 1, 'teacher_report', 'in_progress' FROM sos_cases WHERE id = ?`, x.ca);
        const ca = doc1('SELECT MAX(id) AS id FROM sos_cases').id as number;
        haiBan(`INSERT INTO case_interventions (case_id, kind, description, recorded_by, status, started_date, cycle_no, cycle_started_on, action_due, created_at, updated_at)
            SELECT id, 'extra_homework', 'Làm thêm bài nghe', ?1, 'started', ?2, 1, ?2, ?2, created_at, created_at FROM sos_cases WHERE id = ?3`, head.id, homNay, ca);
        const cu = doc1('SELECT id FROM case_interventions WHERE case_id = ?', ca).id as number;
        await xn({ description: x.mo });
        await xn({ description: x.mo }, gv.phien);
        await xn({ description: x.mo, chon: 'them' });
        await xn({ description: x.mo, chon: 'thay', thayIds: [cu] }, gv.phien);
        await xn({ chon: 'giu', lyDo: 'HV đang tiến bộ' });
      });
      assert(!r.sai.length && ma.join() === '409,409,200,200,200', `${ma} · ${r.sai.join('\n      ')}`);
    });
  }

  /** 2e · Sửa Case (`PATCH /cases/:id`): tên, mức độ, mô tả, nhóm nguyên nhân, kỹ năng; Case chưa xác nhận thì là Xác nhận Case. */
  async function suaCaseLe() {
    const sua = (id: number, body: object, ai = HEAD, dongY?: string[]): Goi => ({ ai, method: 'PATCH', url: `/cases/${id}`, body, dongY });
    const CASE = (dk: string, n: number) => conn.prepare(`SELECT sc.id, sc.topic, sc.goc_programme_code AS ct FROM sos_cases sc JOIN students s ON s.id = sc.student_id LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
        WHERE s.branch_id = ? AND s.status = 'active' AND sc.tam = 0 AND ${dk} ORDER BY sc.id LIMIT ?`).all(head.cn, n) as { id: number; topic: string; ct: string }[];
    const CO_NHOM = "EXISTS (SELECT 1 FROM case_issues ci WHERE ci.case_id = sc.id AND ci.role = 'primary')", PA_CU = PA.map((x) => x.ca).join();
    const MT = CASE(`sc.status = 'in_progress' AND a.kind = 'mock' AND ${CO_NHOM} AND sc.id NOT IN (${PA_CU})`, 4), LE = CASE("sc.status <> 'done' AND sc.origin_kind = 'teacher_report' AND EXISTS (SELECT 1 FROM case_interventions iv WHERE iv.case_id = sc.id)", 2);
    const XONG = CASE(`sc.status = 'done' AND a.kind = 'mock' AND ${CO_NHOM}`, 1), CHUA = CASE(`sc.status = 'open' AND a.kind = 'progress' AND NOT ${CO_NHOM} AND sc.id NOT IN (${PA_CU})`, 3);
    const nhomCua = (topic: string) => issuesForTopic(topic as any, 'FT').map((x: any) => x.code as string).filter((x: string) => !/other$/.test(x));
    const luc = async (id: number) => (await doc(HEAD, `/cases/${id}`)).capNhatLuc as string;
    const MOI = 'Nghe sót số và tên riêng ở phần đầu bài';

    await checkAsync('GB-10 · Sửa Case: tên, mức độ, mô tả, nhóm, kỹ năng, Case đã xong, Case chưa xác nhận, không đổi gì, bị chặn → như `GHI_GOP=0`, đúng trần', async () => {
      const ds: { ten: string; a: TraGhi; b: TraGhi }[] = [], khac: string[] = [];
      const r = await k.chayDoi(async (lam) => {
        const luu = async (ten: string, g: Goi) => { const [a, b] = await lam(g); if (a.ma === 200) ds.push({ ten, a, b }); else khac.push(`${ten} ${a.ma} ${a.than.slice(0, 200)}`); };
        const [gvKhac] = GV.filter((g) => !conn.prepare('SELECT 1 FROM sos_cases sc JOIN enrollments e ON e.student_id = sc.student_id JOIN teacher_assignments ta ON ta.class_id = e.class_id WHERE sc.id = ? AND ta.user_id = ?').get(MT[0].id, g.id));
        for (const x of MT.slice(0, 3)) {
          const nh = nhomCua(x.topic);
          await lam(sua(x.id, { observation: 'ngắn', nhom: nh.slice(0, 1) }));   // 400
          await luu('sửa', sua(x.id, { title: 'Tên Case mới', urgency: 'urgent' }));
          await luu('sửa', sua(x.id, { observation: MOI, nhom: nh.slice(0, 2) }));
          await luu('sửa', sua(x.id, { observation: `${MOI}, chưa kịp ghi`, nhom: nh.slice(1, 2) }));
          await luu('không đổi', sua(x.id, { title: 'Tên Case mới' }));
        }
        await lam(sua(MT[0].id, { title: 'Người ngoài sửa' }, gvKhac.phien));   // 403
        await lam(sua(MT[0].id, { title: 'Bản cũ', luc: '2000-01-01T00:00:00.000Z' }));   // 409
        await luu('sửa', sua(XONG[0].id, { title: 'Tên Case đã xong' }));
        await luu('sửa', sua(LE[0].id, { summary: 'HV sai lặp lại dạng điền số trong hai tuần liền.', title: 'Yếu phần nghe số' }));
        const doiMon = { topic: 'reading', primaryCode: nhomCua('reading')[0] };
        const hoi = (await lam(sua(LE[1].id, doiMon)))[0];   // 409: Case có PA, hỏi
        await luu('đổi kỹ năng', sua(LE[1].id, doiMon, HEAD, [JSON.parse(hoi.than).details?.ma ?? '']));
        for (const x of CHUA.slice(0, 2)) await luu('xác nhận Case', sua(x.id, { nhom: [issuesForTopic(x.topic as any, x.ct)[0].code], summary: 'HV mất điểm vì thiếu nền ngữ pháp cơ bản.', urgency: 'attention' }));
      });
      const sai = [...r.sai, ...[...new Set(ds.map((d) => d.ten))].flatMap((t) => doTran(ds.filter((d) => d.ten === t), TRAN_LUOT_GHI.suaCase[t as keyof typeof TRAN_LUOT_GHI.suaCase] ?? 0, t))];
      assert(!khac.length && r.ma[400] === 3 && r.ma[403] === 1 && r.ma[409] === 2, `${khac.join('\n        ')} · ${JSON.stringify(r.ma)}`);
      assert(!sai.length, sai.join('\n      '));
    });

    await checkAsync('GB-11 · Sửa Case: người khác lưu xong giữa lúc kiểm quyền và `BEGIN` → 409 kèm bản đang lưu, chữ người trước còn nguyên', async () => {
      const x = MT[3], gio = '2030-01-01T00:00:00.000Z', g = sua(x.id, { title: 'Người sau', luc: await luc(x.id) });
      let ma: number[] = [];
      const chen = await k.chenTruocBegin('UPDATE sos_cases SET title = ?, updated_at = ? WHERE id = ?', ['Người trước', gio, x.id], async () => { ma = [(await k.goi(k.moi, g)).ma, (await k.goi(k.cu, g)).ma]; });
      const con = [k.moi, k.cu].map((b) => (b.tep.prepare('SELECT title AS t FROM sos_cases WHERE id = ?').get(x.id) as any).t);
      assert(chen.join() === '1,1' && ma.join() === '409,409' && con.every((t) => t === 'Người trước'), `${chen} · ${ma} · ${con}`);
    });

    await checkAsync('GB-12 · Sửa Case, Xác nhận Case: mất kết nối ở từng câu ghi → báo lỗi và không bảng nào đổi, lưu lại thì được', async () => {
      const nh = issuesForTopic(CHUA[2].topic as any, CHUA[2].ct)[0].code;
      for (const g of [sua(MT[3].id, { observation: `${MOI} hai`, nhom: nhomCua(MT[3].topic).slice(0, 2) }), sua(CHUA[2].id, { nhom: [nh], summary: 'HV mất điểm vì thiếu nền ngữ pháp cơ bản.' })]) {
        const r = await k.matLuong(g);
        assert(!r.sai.length && r.hong >= 2, `${g.url}: ${r.hong} lần hỏng · ${r.sai.join('\n      ')}`);
      }
    });
  }

  /** 2f · Lưu Kết quả PA (`POST /interventions/:id/result`) và Sửa lần ghi gần nhất (`/followups/:id/sua-ket-qua`). */
  async function luuKetQua() {
    type P = { id: number; ca: number; kind: string; preset: number; ky: number; nb: string | null; sb: number | null; lop: number; hv: number };
    const ds0 = k.moi.tep.prepare(`SELECT iv.id, iv.case_id AS ca, iv.kind, iv.preset, COALESCE(iv.cycle_no, 1) AS ky, iv.nhom_bo_tro AS nb, iv.so_buoi AS sb, e.class_id AS lop, s.id AS hv
        FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id JOIN students s ON s.id = sc.student_id JOIN enrollments e ON e.student_id = s.id AND e.status = 'active'
        WHERE s.branch_id = ? AND s.status = 'active' AND iv.status = 'started' AND sc.status <> 'done' AND (iv.preset = 0 OR iv.confirmed_at IS NOT NULL) GROUP BY iv.id ORDER BY iv.id`).all(head.cn) as P[];
    const loc = (kind: string, preset: number) => ds0.filter((x) => x.kind === kind && x.preset === preset);
    const TU = loc('self_study', 0), QC = loc('self_study', 1), TT = loc('tutor', 0), BT = loc('bo_tro', 1), MP = loc('bo_tro_mien_phi', 1);
    const ghi = (x: { id: number }, body: object, ai = HEAD, dongY?: string[]): Goi => ({ ai, method: 'POST', url: `/interventions/${x.id}/result`, body: { outcome: 'partial', note: 'HV làm đủ bài, còn sai phần nối âm', ...body }, dongY });
    const kyCua = (x: P) => (k.moi.tep.prepare('SELECT COALESCE(cycle_no, 1) AS n FROM case_interventions WHERE id = ?').get(x.id) as any).n as number;
    const NHAP = (luc: string) => JSON.stringify({ outcome: 'improved', note: 'Nháp của người khác, vừa lưu xong', luc, boiId: 1, boi: 'Người khác' });

    await checkAsync('GB-13 · Kết quả PA: Giữ nguyên, Điều chỉnh, Xin hỗ trợ Head, Thay, Kết thúc, Tutor, lần cuối kèm Mini Test, bị chặn → như `GHI_GOP=0`, đúng trần', async () => {
      const ds: { ten: string; a: TraGhi; b: TraGhi }[] = [], khac: string[] = [];
      const r = await k.chayDoi(async (lam) => {
        const luu = async (ten: string, g: Goi) => { const [a, b] = await lam(g); if (a.ma === 200) ds.push({ ten, a, b }); else khac.push(`${ten} ${g.url} ${a.ma} ${a.than.slice(0, 200)}`); };
        const gvKhac = GV.find((g) => !conn.prepare('SELECT 1 FROM enrollments e JOIN teacher_assignments ta ON ta.class_id = e.class_id WHERE e.student_id = ? AND ta.user_id = ?').get(TU[0].hv, g.id))!;
        await lam(ghi(TU[0], { note: 'ngắn' }));   // 400
        await lam(ghi(TU[0], {}, gvKhac.phien));   // 403
        for (const x of [TU[0], QC[0], BT[0]]) {
          await luu('giữ nguyên', ghi(x, { decision: 'keep', ky: kyCua(x), nhapCoSo: null }));
          await lam(ghi(x, { decision: 'keep', ky: x.ky, nhapCoSo: null }));   // 409: kỳ đã chốt
        }
        await luu('giữ nguyên', ghi(TU[0], { decision: 'adjust', decisionNote: 'Đổi sang bài ngắn hơn', adjust: { description: 'Mỗi ngày nghe một đoạn ngắn rồi chép lại' } }));
        await luu('giữ nguyên', ghi(TU[1], { decision: 'ask_manager', decisionNote: 'Nhờ Head xem giúp hướng tiếp theo' }));
        await luu('Tutor', ghi(TT[0], { decision: 'keep', soBuoi: 2, buoiDuKien: 3, buoi: [{ tutorId: null, tutor: 'Tutor ngoài', soBuoi: 2, nhanXet: 'HV theo được bài, cần luyện thêm' }] }));
        await luu('Thay', ghi(TU[0], { decision: 'replace', decisionNote: 'Tự học chưa đủ', newPlan: { kind: 'extra_homework', description: 'Giao thêm một đề nghe mỗi tuần' } }));
        await luu('Kết thúc', ghi(TU[2], { outcome: 'improved', decision: 'end' }));
        const mp = MP.find((x) => x.sb === 2)!;
        await luu('lần cuối', ghi(mp, { outcome: 'improved', soBuoi: 2, miniTest: { dung: 8, tong: 10, ngay: homNay } }));
      });
      const sai = [...r.sai, ...[...new Set(ds.map((d) => d.ten))].flatMap((t) => doTran(ds.filter((d) => d.ten === t), TRAN_LUOT_GHI.ketQuaPa[t as keyof typeof TRAN_LUOT_GHI.ketQuaPa] ?? 0, t))];
      assert(!khac.length && r.ma[400] === 1 && r.ma[403] === 1 && r.ma[409] === 3, `${khac.join('\n        ')} · ${JSON.stringify(r.ma)}`);
      assert(!sai.length, sai.join('\n      '));
    });

    await checkAsync('GB-14 · Kết quả PA: người khác chốt kỳ / lưu nháp giữa lúc kiểm quyền và `BEGIN` → 409, không ghi đè', async () => {
      const x = QC[1], g = ghi(x, { decision: 'keep', ky: x.ky, nhapCoSo: null });
      for (const [cau, ts, cot, giu] of [['UPDATE case_interventions SET nhap_ket_qua = ? WHERE id = ?', [NHAP('2030-01-01T00:00:00.000Z'), x.id], 'nhap_ket_qua', NHAP('2030-01-01T00:00:00.000Z')],
        ['UPDATE case_interventions SET cycle_no = ? WHERE id = ?', [x.ky + 1, x.id], 'cycle_no', x.ky + 1]] as const) {
        let ma: number[] = [];
        const chen = await k.chenTruocBegin(cau, [...ts], async () => { ma = [(await k.goi(k.moi, g)).ma, (await k.goi(k.cu, g)).ma]; });
        const con = [k.moi, k.cu].map((b) => [(b.tep.prepare(`SELECT ${cot} AS v FROM case_interventions WHERE id = ?`).get(x.id) as any).v, (b.tep.prepare('SELECT COUNT(*) AS n FROM case_followups WHERE intervention_id = ?').get(x.id) as any).n]);
        const truoc = (conn.prepare('SELECT COUNT(*) AS n FROM case_followups WHERE intervention_id = ?').get(x.id) as any).n;
        assert(chen.join() === '1,1' && ma.join() === '409,409' && con.every(([v, n]) => v === giu && n === truoc), `${cot}: ${chen} · ${ma} · ${JSON.stringify(con)}`);
      }
    });

    await checkAsync('GB-15 · Kết quả PA: mất kết nối ở từng câu ghi → báo lỗi và không bảng nào đổi, lưu lại thì được', async () => {
      const r = await k.matLuong(ghi(BT[1], { decision: 'ask_manager', decisionNote: 'Nhờ Head xem giúp hướng tiếp theo' }));
      assert(!r.sai.length && r.hong >= 2, `${r.hong} lần hỏng · ${r.sai.join('\n      ')}`);
    });
  }
  /** 2g · Trạng thái HV, chuyển lớp, bàn giao môn, vi phạm nhiều HV, việc giao tay. */
  async function conLai() {
    const HV = (lop: number) => (k.moi.tep.prepare("SELECT s.id FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = ? AND e.status = 'active' AND s.status = 'active' ORDER BY s.id").all(lop) as { id: number }[]).map((x) => x.id);
    const LOP = (dk: string) => (k.moi.tep.prepare(`SELECT c.id, COUNT(*) AS n FROM classes c JOIN enrollments e ON e.class_id = c.id AND e.status = 'active' WHERE c.branch_id = ? AND c.status = 'active' AND ${dk}
      AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop l WHERE l.lop_nguon_id = c.id AND l.trang_thai = 'cho') GROUP BY c.id HAVING n >= 5 ORDER BY n DESC, c.id`).all(head.cn) as { id: number }[]).map((x) => x.id);
    const FT = LOP('c.is_fast_track = 1')[0], TH = LOP("c.is_fast_track = 0 AND c.programme_code = 'FOU'");
    const LENH = k.moi.tep.prepare(`SELECT l.id, l.student_id AS hv, l.lop_nguon_id AS lop, l.huong FROM lenh_chuyen_lop l JOIN classes c ON c.id = l.lop_nguon_id WHERE l.trang_thai = 'cho' AND c.branch_id = ? ORDER BY l.id`)
      .all(head.cn) as { id: number; hv: number; lop: number; huong: string }[];
    const gui = (method: string, url: string, body: object, ai = HEAD, dongY?: string[]): Goi => ({ ai, method, url, body, dongY });
    const doi = (hv: number, status: string, them: object = {}, ai = HEAD) => gui('POST', `/students/${hv}/status`, { status, date: homNay, reason: 'Gia đình có việc bận', ...them }, ai);
    /** Chạy các lần lưu của một phép kiểm: 200 thì đo lượt theo tên, còn lại ghi vào `khac`. */
    const soLuu = async (nhom: keyof typeof TRAN_LUOT_GHI.conLai, viec: (luu: (ten: string, g: Goi) => Promise<TraGhi>, chan: (ma: number, g: Goi) => Promise<unknown>) => Promise<unknown>) => {
      const ds: { ten: string; a: TraGhi; b: TraGhi }[] = [], khac: string[] = [];
      const r = await k.chayDoi(async (lam) => viec(
        async (ten, g) => { const [a, b] = await lam(g); if (a.ma === 200) ds.push({ ten, a, b }); else khac.push(`${ten} ${g.url} ${a.ma} ${a.than.slice(0, 200)}`); return a; },
        async (ma, g) => { const [a] = await lam(g); if (a.ma !== ma) khac.push(`chờ ${ma}: ${g.url} ${a.ma} ${a.than.slice(0, 200)}`); }));
      const tran = TRAN_LUOT_GHI.conLai[nhom] as Record<string, number>;
      const sai = [...khac, ...r.sai, ...[...new Set(ds.map((d) => d.ten))].flatMap((t) => doTran(ds.filter((d) => d.ten === t), tran[t] ?? 0, `${nhom} · ${t}`))];
      assert(!sai.length, sai.join('\n      '));
    };

    await checkAsync('GB-16 · Trạng thái HV: Tạm dừng, Quay lại học, Kết thúc học, kèm Tạo việc, huỷ quyết định chuyển lớp, không đổi, bị chặn → như `GHI_GOP=0`, đúng trần', async () => {
      const ft = HV(FT), th = HV(TH[0]), coLenh = LENH.at(-1)!.hv;
      await soLuu('trangThai', async (luu, chan) => {
        for (const x of [ft[0], th[0]]) {
          await luu('Tạm dừng', doi(x, 'inactive'));
          await luu('không đổi', doi(x, 'inactive'));
          await luu('Quay lại', doi(x, 'active'));
        }
        await luu('Tạm dừng', doi(ft[1], 'inactive', { taoViec: true }));
        await luu('Kết thúc', doi(ft[2], 'finished'));
        await luu('Kết thúc', doi(th[1], 'finished', { taoViec: true }));
        await luu('Kết thúc', doi(coLenh, 'finished', { huyLenh: true }));
        await chan(400, doi(ft[3], 'inactive', { date: '2099-01-01' }));
        await chan(403, doi(ft[3], 'finished', {}, GV.find((g) => !GV.some((y) => y.id === g.id && y.lop === FT))?.phien ?? 'x'));
      });
    });

    await checkAsync('GB-17 · Bàn giao môn: GV đúng môn, Head viết hộ, sửa câu, phiếu đã chụp, bị chặn → như `GHI_GOP=0`, đúng trần', async () => {
      const l = LENH.filter((x) => x.huong === 'len_lop'), ghi = (id: number, mon: string, noiDung: string, ai = HEAD) => gui('PUT', `/lenh-chuyen/${id}/ban-giao-mon`, { mon, noiDung }, ai);
      const xong = (k.moi.tep.prepare("SELECT l.id FROM lenh_chuyen_lop l JOIN classes c ON c.id = l.lop_nguon_id WHERE l.tu_dien IS NOT NULL AND c.branch_id = ? ORDER BY l.id LIMIT 1").get(head.cn) as any).id as number;
      const gv = GV.find((g) => g.lop === l[0].lop && g.mon)!;
      await soLuu('banGiaoMon', async (luu, chan) => {
        await luu('ghi', ghi(l[0].id, gv.mon!, 'Theo kịp lớp, còn chậm ở phần cuối', gv.phien));
        await luu('ghi', ghi(l[0].id, gv.mon!, 'Theo kịp lớp', gv.phien));
        await luu('ghi', ghi(l[1].id, 'speaking', 'Nói được câu dài'));
        await luu('ghi', ghi(xong, 'listening', 'Nghe tốt hơn đầu khoá'));
        await chan(400, ghi(l[0].id, 'listening', ''));
        await chan(400, ghi(l[0].id, 'mon-la', 'x'));
        await chan(404, ghi(999999, 'listening', 'x'));
      });
    });

    await checkAsync('GB-18 · Việc giao tay: xong, mở lại, Hoàn tác, việc con cuối xong, bị chặn → như `GHI_GOP=0`, đúng trần', async () => {
      const nguoi = GV[0], tao = async (them: object) => { const [a, b] = [await k.goi(k.moi, gui('POST', '/mgmt-tasks', { title: 'Chuẩn bị phòng thi', assigneeUserId: nguoi.id, branchId: head.cn, due: homNay, ...them })), await k.goi(k.cu, gui('POST', '/mgmt-tasks', { title: 'Chuẩn bị phòng thi', assigneeUserId: nguoi.id, branchId: head.cn, due: homNay, ...them }))];
        assert(a.ma === 200 && b.ma === 200, `tạo việc: ${a.ma} ${a.than.slice(0, 200)}`); return JSON.parse(a.than).id as number; };
      const cha = await tao({}), con = await tao({ parentTaskId: cha }), cap = (id: number, progress: string, them: object = {}, ai = nguoi.phien) => gui('POST', `/mgmt-tasks/${id}/update`, { progress, ...them }, ai);
      await soLuu('viecTay', async (luu, chan) => {
        const p0 = JSON.parse((await k.goi(k.moi, { ai: HEAD, method: 'GET', url: `/mgmt-tasks/${con}` })).than).updatedAt ?? null;
        await luu('cập nhật', cap(con, 'doing', { note: 'Đã đặt phòng' }));
        await chan(409, cap(con, 'done', { phienBan: `${p0}x` }));
        await luu('cập nhật', cap(con, 'done'));
        await luu('cập nhật', cap(con, 'doing', { nhanh: true }));
        await luu('cập nhật', cap(con, 'done', { nhanh: true }));
        await luu('cập nhật', cap(cha, 'doing', {}, HEAD));
        await chan(400, cap(con, 'paused'));
        await chan(403, cap(con, 'done', {}, GV.find((g) => g.id !== nguoi.id)!.phien));
      });
    });

    await checkAsync('GB-19 · Chuyển lớp một HV: từ tuần sau, sửa quyết định, ngay hôm nay → như `GHI_GOP=0`, đúng trần', async () => {
      const x = HV(TH[1]), den = TH[0], sau = (n: number) => { const d = new Date(`${homNay}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + ((8 - d.getUTCDay()) % 7 || 7) + 7 * n); return d.toISOString().slice(0, 10); };
      const chuyen = (hv: number, tuan: string, them: object = {}) => gui('POST', `/students/${hv}/transfer`, { toClassId: den, tuan, lyDo: 'Đổi giờ học', ...them });
      await soLuu('chuyenLop', async (luu, chan) => {
        await luu('tuần sau', chuyen(x[0], sau(0)));
        await luu('tuần sau', chuyen(x[0], sau(1), { luuDe: true }));
        await luu('ngay', chuyen(x[1], homNay));
        await chan(400, chuyen(x[2], sau(0), { toClassId: TH[1] }));
      });
    });

    await checkAsync('GB-20 · nhóm 2g: người khác vừa sửa trước `BEGIN` → việc giao tay 409, giữ bản của người trước', async () => {
      const t0 = k.moi.tep.prepare("SELECT id FROM tasks WHERE title = 'Chuẩn bị phòng thi' AND parent_task_id IS NULL ORDER BY id DESC LIMIT 1").get() as { id: number }, moc = '2030-01-01T00:00:00.000Z';
      let ma: number[] = [];
      const g = gui('POST', `/mgmt-tasks/${t0.id}/update`, { progress: 'done' });
      for (const b of [k.moi, k.cu]) b.tep.prepare("UPDATE tasks SET progress = 'doing', completed_at = NULL WHERE id = ?").run(t0.id);
      const chen = await k.chenTruocBegin('UPDATE tasks SET updated_at = ? WHERE id = ?', [moc, t0.id], async () => { ma = [(await k.goi(k.moi, g)).ma, (await k.goi(k.cu, g)).ma]; });
      const con = [k.moi, k.cu].map((b) => b.tep.prepare('SELECT updated_at AS u, progress AS p FROM tasks WHERE id = ?').get(t0.id) as any);
      assert(chen.join() === '1,1' && ma.join() === '409,409' && con.every((c) => c.u === moc && c.p !== 'done'), `${chen} · ${ma} · ${JSON.stringify(con)}`);
    });

    await checkAsync('GB-21 · nhóm 2g: mất kết nối ở từng câu ghi → báo lỗi và không bảng nào đổi, lưu lại thì được', async () => {
      const sai: string[] = [];
      for (const [ten, g] of [['trạng thái', doi(HV(FT)[5], 'inactive')], ['bàn giao môn', gui('PUT', `/lenh-chuyen/${LENH.filter((x) => x.huong === 'len_lop')[2].id}/ban-giao-mon`, { mon: 'speaking', noiDung: 'Nói trôi hơn' })],
        ['việc giao tay', gui('POST', `/mgmt-tasks/${(k.moi.tep.prepare("SELECT id FROM tasks WHERE title = 'Chuẩn bị phòng thi' AND parent_task_id IS NOT NULL ORDER BY id DESC LIMIT 1").get() as any).id}/update`, { progress: 'doing' })]] as [string, Goi][]) {
        const r = await k.matLuong(g);
        if (r.sai.length || r.hong < 2) sai.push(`${ten}: ${r.hong} lần hỏng · ${r.sai.join(' · ')}`);
      }
      assert(!sai.length, sai.join('\n      '));
    });
  }
  /** PTA rà: chỗ bắt lỗi giữa giao dịch, hàm khai câu đọc bị nuốt tín hiệu dừng, hai đường lịch chưa so. Sửa dữ liệu mẫu thẳng trên CẢ HAI bản chép. */
  async function raLai() {
    const dbMod: any = await import('../db.ts');
    const { docViec } = await import('../worklist/giaoViec.ts');
    await checkAsync('GB-22 (N539 ①) · Hoàn tác Tạm dừng dữ liệu trước Đợt 62: một Case hỏng ở câu ghi cuối lúc khôi phục → Case đó ở lại Thùng rác, Case khác vẫn về, trạng thái vẫn lưu, như `GHI_GOP=0`', async () => {
      const HV = docHet(`SELECT s.id FROM students s JOIN sos_cases c ON c.student_id = s.id AND c.status <> 'done' WHERE s.status = 'active' AND s.branch_id = ?
          AND EXISTS (SELECT 1 FROM enrollments e WHERE e.student_id = s.id AND e.status = 'active') GROUP BY s.id HAVING COUNT(*) >= 2 ORDER BY s.id LIMIT 2`, head.cn).map((x) => x.id as number);
      const tt = (hv: number, status: string) => gui('POST', `/students/${hv}/status`, { status, date: homNay, reason: 'Gia đình có việc bận' });
      const con: string[] = [];
      const r = await k.chayDoi(async (lam) => {
        for (const [i, hv] of HV.entries()) {
          /* Dữ liệu cũ: lần Tạm dừng khi đó bỏ Case vào Thùng rác, nhật ký giữ id mục. */
          for (const c of docHet("SELECT id FROM sos_cases WHERE student_id = ? AND status <> 'done' ORDER BY id", hv)) await lam(gui('DELETE', `/cases/${c.id}`, { reason: 'Thử dữ liệu cũ' }));
          await lam(tt(hv, 'inactive'));
          haiBan(`UPDATE audit_logs SET after_json = json_set(after_json, '$.dongLuuTru.thungRac', json((SELECT json_group_array(id) FROM thung_rac WHERE hoc_vien_id = ?1 AND loai = 'case' AND khoi_phuc_luc IS NULL)))
            WHERE id = (SELECT MAX(id) FROM audit_logs WHERE entity_type = 'student' AND entity_id = ?1 AND action = 'student.status')`, hv);
          const rac = docHet("SELECT id FROM thung_rac WHERE hoc_vien_id = ? AND loai = 'case' AND khoi_phuc_luc IS NULL AND het_han_luc IS NULL ORDER BY id", hv).map((x) => x.id as number);
          const hong = i ? rac.at(-1) : rac[0];   // hỏng ở mục đầu, rồi ở mục cuối
          await hongKhi(`NEW.action LIKE '%.restore' AND json_extract(NEW.after_json, '$.thungRacId') = ${hong}`, () => lam(gui('POST', `/students/${hv}/hoan-tac-tam-dung`)));
          const ve = docHet('SELECT id FROM thung_rac WHERE id IN (SELECT value FROM json_each(?)) AND khoi_phuc_luc IS NULL', JSON.stringify(rac)).map((x) => x.id);
          con.push(`${rac.length >= 2 && ve.join() === String(hong)}${doc1('SELECT status AS s FROM students WHERE id = ?', hv).s}`);
        }
      });
      assert(!r.sai.length && !r.ma[500] && con.join() === 'trueactive,trueactive', `${HV} · ${JSON.stringify(r.ma)} · ${con} · ${r.sai.join('\n      ')}`);
    });

    await checkAsync('GB-24 · Việc con của việc chính Ý thức / Phối hợp: người giữ việc chính sửa được, GV khác 403, như `GHI_GOP=0`', async () => {
      haiBan(`INSERT INTO viec_xu_ly (id, student_id, trang_thai, tao_luc) SELECT s.id, s.id, 'mo', ? FROM students s WHERE s.branch_id = ? AND s.status = 'active' ON CONFLICT(id) DO UPDATE SET trang_thai = 'mo'`, homNay, head.cn);
      const ung: [string, number[]][] = [['xu_ly', docHet("SELECT id FROM students WHERE branch_id = ? AND status = 'active' ORDER BY id LIMIT 40", head.cn).map((x) => x.id)],
        ['phoi_hop', docHet("SELECT x.id FROM sos_coordination_actions x JOIN students s ON s.id = x.student_id WHERE x.status = 'pending' AND s.branch_id = ? ORDER BY x.id", head.cn).map((x) => x.id)]];
      /** Việc chính có người giữ là GV của chi nhánh. */
      const chinh = ung.flatMap(([loai, ids]) => {
        dbMod.datKetNoiChoPhepKiem(k.moi.tep);
        try { for (const id of ids) { try { const giu = docViec(loai as any, id).phuTrach; const gv = GV.find((g) => giu.includes(g.id)); if (gv) return [{ loai, id, gv }]; } catch { /* việc của TVV */ } } return []; } finally { dbMod.datKetNoiChoPhepKiem(conn); }
      });
      assert(chinh.length === 2, `việc chính: ${JSON.stringify(chinh.map((c) => c.loai))}`);
      const r = await k.chayDoi(async (lam) => {
        for (const c of chinh) {
          const [lamCon, la] = GV.filter((g, i) => g.id !== c.gv.id && GV.findIndex((y) => y.id === g.id) === i);
          const [a] = await lam(gui('POST', '/mgmt-tasks', { title: 'Gọi PH hẹn gặp', chaLoai: c.loai, chaId: c.id, assigneeUserId: lamCon.id, due: homNay }));
          assert(a.ma === 200, `${c.loai}: tạo ${a.ma} ${a.than.slice(0, 200)}`);
          const cap = (progress: string, ai: string) => gui('POST', `/mgmt-tasks/${JSON.parse(a.than).id}/update`, { progress }, ai);
          await lam(cap('doing', c.gv.phien));
          await lam(cap('done', c.gv.phien));
          await lam(cap('doing', la.phien));   // 403
        }
      });
      assert(!r.sai.length && r.ma[200] === 6 && r.ma[403] === 2, `${JSON.stringify(r.ma)} · ${r.sai.join('\n      ')}`);
    });

    await checkAsync('GB-26 · Áp lịch MT đề xuất (`/cycles/:id/apply-suggested-mocks`): tạo / dời, áp lại, bị chặn, mất kết nối → như `GHI_GOP=0`, đúng trần', async () => {
      const LT = docHet(`SELECT c.id, e.class_id AS lop FROM learning_cycles c JOIN enrollments e ON e.student_id = c.student_id AND e.status = 'active' JOIN classes l ON l.id = e.class_id JOIN students s ON s.id = c.student_id
          WHERE c.status = 'active' AND c.start_period_id IS NOT NULL AND l.is_fast_track = 1 AND l.branch_id = ? AND s.status = 'active' AND s.branch_id = ?
            AND EXISTS (SELECT 1 FROM assessment_attempts a WHERE a.cycle_id = c.id AND a.status = 'planned') GROUP BY c.id ORDER BY c.id LIMIT 4`, head.cn, head.cn) as { id: number; lop: number }[];
      for (const x of LT) {   // lượt chưa thi về "chưa có lịch" để có cái mà áp
        haiBan("UPDATE assessment_attempts SET plan_source = 'auto', planned_period_id = NULL WHERE cycle_id = ? AND status = 'planned'", x.id);
        haiBan("UPDATE attempt_skills SET planned_period_id = NULL WHERE attempt_id IN (SELECT id FROM assessment_attempts WHERE cycle_id = ? AND status = 'planned')", x.id);
      }
      const ap = (x: { id: number }, ai = HEAD) => gui('POST', `/cycles/${x.id}/apply-suggested-mocks`, {}, ai), ds: { ten: string; a: TraGhi; b: TraGhi }[] = [];
      let doi = 0;
      const r = await k.chayDoi(async (lam) => {
        for (const x of LT.slice(0, 3)) {
          await lam(ap(x, GV.find((g) => !conn.prepare('SELECT 1 FROM teacher_assignments WHERE user_id = ? AND class_id = ?').get(g.id, x.lop))!.phien));   // 403
          const [a, b] = await lam(ap(x)), t = JSON.parse(a.than);
          ds.push({ ten: `lộ trình ${x.id}`, a, b });
          doi += (t.created ?? 0) + (t.moved ?? 0);
          await lam(ap(x));
        }
        await lam(ap({ id: 999999 }));
      });
      const mat = await k.matLuong(ap(LT[3]));
      const sai = [...r.sai, ...mat.sai, ...doTran(ds, TRAN_LUOT_GHI.lich['áp đề xuất'], 'áp lịch đề xuất')];
      assert(!sai.length && LT.length === 4 && doi > 0 && r.ma[200] === 6 && r.ma[403] === 3 && mat.hong >= 2, `${LT.length} lộ trình, ${doi} lượt, ${mat.hong} lần hỏng · ${JSON.stringify(r.ma)} · ${sai.join('\n      ')}`);
    });

    await checkAsync('GB-27 · Xếp bài mới của lớp thường (`/xep-moi`): Progress, Final, có Hoàn tác, kèm ghi chú, đã có bài, bị chặn, mất kết nối → như `GHI_GOP=0`, đúng trần', async () => {
      const HV = docHet(`SELECT e.student_id AS hv, e.class_id AS lop, c.programme_code AS ct FROM enrollments e JOIN classes c ON c.id = e.class_id JOIN students s ON s.id = e.student_id JOIN learning_cycles l ON l.student_id = s.id AND l.status = 'active' AND l.route IS NULL
          WHERE e.status = 'active' AND s.status = 'active' AND c.is_fast_track = 0 AND c.status = 'active' AND c.branch_id = ? AND c.programme_code IN ('FOU', 'BE', 'ELE') GROUP BY s.id ORDER BY s.id`, head.cn) as { hv: number; lop: number; ct: string }[];
      const tuan = docHet('SELECT id FROM report_periods WHERE substr(week_start, 1, 10) > ? ORDER BY week_start LIMIT 30', homNay).map((x) => x.id as number);
      type Bai = { hv: number; lop: number; kind: string; kn: string[] };
      const BAI: Bai[] = [];
      for (const kind of ['progress', 'final']) for (const x of HV) {   // chưa có bài, hoặc bỏ bài chưa thi để có chỗ xếp mới
        if (BAI.filter((b) => b.kind === kind).length >= 3 || BAI.some((b) => b.hv === x.hv)) continue;
        const a = doc1('SELECT id, status AS tt FROM assessment_attempts WHERE student_id = ? AND kind = ?', x.hv, kind);
        const kn = docHet(`SELECT skill FROM attempt_skills WHERE required = 1 AND attempt_id = (SELECT MIN(a.id) FROM assessment_attempts a JOIN classes c ON c.id = a.class_id WHERE a.kind = ? AND c.programme_code = ?) ORDER BY id`, kind, x.ct).map((q) => q.skill as string);
        if (!kn.length || (a && a.tt !== 'planned')) continue;
        if (a) try { haiBan('DELETE FROM assessment_attempts WHERE id = ?', a.id); } catch { continue; }   // có bảng khác trỏ tới
        BAI.push({ hv: x.hv, lop: x.lop, kind, kn });
      }
      const xep = (x: Bai, them: object = {}, ai = HEAD) => gui('POST', '/ke-hoach-test/xep-moi', { studentId: x.hv, classId: x.lop, kind: x.kind, tuan: Object.fromEntries(x.kn.map((q) => [q, tuan.at(x.kind === 'final' ? -1 : 2)])), force: true, ...them }, ai);
      const kieu: object[] = [{}, { hoanTac: true }], ds: { ten: string; a: TraGhi; b: TraGhi }[] = [], khac: string[] = [];
      const r = await k.chayDoi(async (lam) => {
        for (const kind of ['progress', 'final']) for (const [i, x] of BAI.filter((b) => b.kind === kind).slice(0, 2).entries()) {
          await lam(xep(x, {}, GV.find((g) => !conn.prepare('SELECT 1 FROM teacher_assignments WHERE user_id = ? AND class_id = ?').get(g.id, x.lop))!.phien));   // 403
          const [a, b] = await lam(xep(x, { ...kieu[i], ghiChu: { classId: x.lop, studentId: x.hv, dot: kind, noiDung: 'Nhớ báo PH' } }));
          if (a.ma === 200) ds.push({ ten: `${kind} ${x.hv}`, a, b }); else khac.push(`${kind} ${a.ma} ${a.than.slice(0, 200)}`);
          await lam(xep(x));   // 400: đã có bài
        }
      });
      const mat = await k.matLuong(xep(BAI.filter((b) => b.kind === 'progress')[2]));
      const sai = [...khac, ...r.sai, ...mat.sai, ...doTran(ds, TRAN_LUOT_GHI.lich['xếp bài lớp thường'], 'xếp bài lớp thường')];
      assert(!sai.length && r.ma[200] === 4 && r.ma[403] === 4 && r.ma[400] === 4 && mat.hong >= 2, `${JSON.stringify(BAI.map((b) => b.kind))} ${JSON.stringify(r.ma)}, ${mat.hong} lần hỏng · ${sai.join('\n      ')}`);
    });
  }
}

async function khuonChung(t: YThucTestKit) {
  const { checkAsync, assert, conn } = t as any;
  const dbMod: any = await import('../db.ts');
  const { createApp } = await import('../app.ts');
  const { createSession, resolveSession, SESSION_COOKIE } = await import('../auth.ts');
  const { cungKhuon, moNhoCau, nhoTienTrinh } = await import('../platform/nhoCau.ts');
  const { chayTrongRequest, khoNhoCau } = await import('../platform/nguCanhRequest.ts');
  console.log('\nĐỢT 28a · Việc 1 · Khuôn câu đọc dùng chung giữa người cùng vai (N437)');

  const gia = await moTursoGia(tepDbDangDung());
  const moi: Database.Database = dbMod.moKetNoiTurso(gia.url, 'gia');
  const may = createApp().listen(0);
  const goi = async (token: string, url: string, nho = true): Promise<Tra> => {
    dbMod.datKetNoiChoPhepKiem(moi);
    if (!nho) process.env.NHO_CAU = '0';
    await gia.dem();
    try {
      const r = await fetch(`http://127.0.0.1:${(may.address() as any).port}/api${url}`, { headers: { cookie: `${SESSION_COOKIE}=${token}` } });
      const than = await r.text();
      const d = await gia.dem();
      return { ma: r.status, than, luot: d.luot, cau: d.cau };
    } finally { delete process.env.NHO_CAU; dbMod.datKetNoiChoPhepKiem(conn); }
  };
  const quen = () => { nhoTienTrinh.clear(); cungKhuon.clear(); };
  /** Không lượt quét nền nào chen vào phép so. */
  const moc = () => { conn.prepare("UPDATE moc_he_thong SET luc = ?, ngay = (SELECT value FROM demo_config WHERE key = 'demo_date') WHERE khoa LIKE 'quet:%'").run(new Date().toISOString()); };
  const vaiCua = (uid: number) => [...resolveSession(createSession(uid))!.roleKeys].sort().join();
  type Gv = { gv: number; lop: number; cn: number; hv: number };
  /** GVCN lớp FT chỉ có vai GV, mỗi người một lớp, kèm một HV của lớp. */
  const GVCN = (conn.prepare(`SELECT ta.user_id AS gv, MIN(c.id) AS lop, c.branch_id AS cn FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id
      WHERE ta.is_core = 1 AND ta.status = 'active' AND c.status = 'active' AND c.is_fast_track = 1 GROUP BY ta.user_id ORDER BY ta.user_id`).all() as Gv[])
    .flatMap((x) => {
      const hv = (conn.prepare("SELECT MIN(student_id) AS id FROM enrollments WHERE class_id = ? AND status = 'active'").get(x.lop) as any).id as number | null;
      return hv && vaiCua(x.gv) === 'teacher' ? [{ ...x, hv }] : [];
    });
  const BA = GVCN.filter((x, i) => GVCN.findIndex((y) => y.lop === x.lop) === i).slice(0, 3);
  const TRANG: [string, (x: Gv) => string][] = [
    ['/my-work', () => '/my-work'], ['da-xong', () => '/my-work/da-xong'], ['y-thuc HV', (x) => `/students/${x.hv}/y-thuc`], ['bai-tren-lop', (x) => `/students/${x.hv}/bai-tren-lop`],
    ['diem-theo-luot', (x) => `/classes/${x.lop}/diem-theo-luot`], ['viec-theo-em', (x) => `/classes/${x.lop}/viec-theo-em?chi=toi`], ['roster', (x) => `/classes/${x.lop}/roster`],
  ];
  /** Việc tự sinh lúc mở lần đầu xong trước khi so. */
  const lamAm = async (ds: readonly Gv[]) => { for (const x of ds) { const k = createSession(x.gv); for (const [, u] of TRANG) { moc(); await goi(k, u(x), false); } } quen(); };

  try {
    await checkAsync('KC-1 · ba GVCN khác lớp: người thứ ba mở lần đầu bớt lượt mạng ở mọi trang trên 8 lượt, trang đã ít lượt (Đợt 28b) không thêm quá một, `/my-work` quá hai, nội dung như `NHO_CAU=0`', async () => {
      assert(BA.length === 3, `thiếu dữ liệu mẫu: ${GVCN.length} GVCN`);
      await lamAm(BA);
      const sai: string[] = [], do_: string[] = [];
      for (const [ten, u] of TRANG) {
        quen();
        const k = createSession(BA[2].gv), url = u(BA[2]);
        moc(); const tat = await goi(k, url, false);
        for (const x of BA.slice(0, 2)) { moc(); await goi(createSession(x.gv), u(x)); }
        moc(); const ba = await goi(k, url);
        do_.push(`${ten} ${tat.luot} → ${ba.luot}`);
        if (tat.ma !== 200 || ba.than !== tat.than) sai.push(`${ten}: khác bản tắt (${tat.ma} · ${ba.ma})`);
        /* Đợt 28b: `/my-work` tự gửi theo lô nên khuôn không bớt thêm; lô chia ba kết nối chạy cùng lúc đếm dư 1–2 lượt mà không chậm hơn (trễ 25 ms: 352 ms, tắt khuôn 357 ms). */
        if (ten === '/my-work' ? ba.luot >= tat.luot + 3 : tat.luot > 8 ? ba.luot >= tat.luot : ba.luot > tat.luot + 1) sai.push(`${ten}: ${tat.luot} → ${ba.luot} lượt`);
      }
      console.log(`      người thứ ba: ${do_.join(' · ')}`);
      assert(!sai.length, sai.join('\n      '));
    });

    await checkAsync('KC-2 · khuôn chung đổi mã người và số trong địa chỉ; câu khác nhau ở hai người, khác vai, khác ngày, chỉ một người đã mở → không gửi trước', async () => {
      const token = 'phien-bi-mat';
      const mo = (uid: number, vai: string, url: string, cau: [string, unknown[]][]) => chayTrongRequest('GET', () => {
        const xong = moNhoCau(url, [`${token}-${uid}`], `${token}-${uid}`, { uid, vai }), n = khoNhoCau()!, cho = [...n.cho.values()].map((c) => `${c.sql}|${JSON.stringify(c.args)}`);
        for (const [sql, args] of cau) n.dung.set(`${sql}${JSON.stringify(args)}`, { sql, args } as any);
        xong(200);
        return cho;
      }) as string[];
      const cua = (uid: number, lop: number, rieng: number): [string, unknown[]][] => [['toi', [uid]], ['lop', [lop]], ['chuoi', [String(lop)]], ['mang', [`[${uid}]`]], ['chung', ['x']], ['rieng', [rieng]]];
      const sai: string[] = [];
      const la = (nhan: string, thay: string[], dung: string[]) => { if (thay.join(' ') !== dung.join(' ')) sai.push(`${nhan}: ${thay.join(' ') || 'không câu nào'}`); };
      const DUNG = ['toi|[33]', 'lop|[903]', 'chuoi|["903"]', 'mang|["[33]"]', 'chung|["x"]'];
      quen();
      mo(11, 'teacher', '/api/classes/901/roster?chi=toi', cua(11, 901, 501));
      la('mới một người mở', mo(12, 'teacher', '/api/classes/902/roster?chi=toi', cua(12, 902, 502)), []);
      la('khác vai', mo(34, 'manager', '/api/classes/903/roster?chi=toi', []), []);
      la('khác trang', mo(34, 'teacher', '/api/classes/903/roster', []), []);
      la('người thứ ba', mo(33, 'teacher', '/api/classes/903/roster?chi=toi', cua(33, 903, 503)), DUNG);
      /* Cùng một người mở hai lớp: khuôn chung vẫn phải là hai người khác nhau. */
      quen();
      mo(11, 'teacher', '/api/classes/901/roster', cua(11, 901, 501));
      mo(11, 'teacher', '/api/classes/904/roster', cua(11, 904, 504));
      la('một người mở hai lớp', mo(12, 'teacher', '/api/classes/902/roster', []), []);
      /* Khuôn của chính người đó thắng khuôn chung: `rieng` giống nhau ở hai lần của họ thì được gửi. */
      quen();
      for (const [uid, lop] of [[11, 901], [12, 902], [33, 905], [33, 906]]) mo(uid, 'teacher', `/api/classes/${lop}/roster`, cua(uid, lop, uid * 10));
      la('khuôn của chính người đó', mo(33, 'teacher', '/api/classes/903/roster', []), [...DUNG, 'rieng|[330]']);
      quen();
      for (const uid of [11, 12]) mo(uid, 'teacher', '/api/my-work', [['toi', [uid]]]);
      la('địa chỉ không có số', mo(33, 'teacher', '/api/my-work', []), ['toi|[33]']);
      mock.timers.enable({ apis: ['Date'], now: Date.now() + 86_400_000 });
      try { la('khác ngày', mo(34, 'teacher', '/api/my-work', []), []); } finally { mock.timers.reset(); }
      /* Không lộ mã phiên, số khoá có trần. */
      const giu = JSON.stringify([...cungKhuon, ...nhoTienTrinh]);
      if (giu.includes(token) || giu.includes('/api/')) sai.push('mã phiên hoặc địa chỉ nằm trong bộ nhớ');
      for (let i = 0; i < 300; i++) for (const uid of [11, 12]) mo(uid, 'teacher', `/api/trang${i}/7`, [['a', [i]]]);
      if (cungKhuon.size > 500 || nhoTienTrinh.size > 500) sai.push(`${cungKhuon.size} · ${nhoTienTrinh.size} khoá`);
      quen();
      assert(!sai.length, sai.join('\n      '));
    });

    await checkAsync('KC-3 · người chi nhánh A mở sau hai người cùng vai ở chi nhánh B (GVCN; Head khi dữ liệu mẫu đủ ba người): nội dung như `NHO_CAU=0`, không có tên HV của B', async () => {
      const sai: string[] = [];
      const daCo: string[] = [];
      const heads = (conn.prepare(`SELECT ur.user_id AS gv, MIN(ur.branch_id) AS cn FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'manager' AND ur.branch_id IS NOT NULL
        GROUP BY ur.user_id HAVING COUNT(DISTINCT ur.branch_id) = 1 ORDER BY ur.user_id`).all() as { gv: number; cn: number }[]);
      /* Ba người cùng bộ vai: hai ở một chi nhánh, một ở chi nhánh khác. */
      const bo = <T extends { gv: number; cn: number }>(ds: T[]): [T, T, T] | null => {
        for (const b of ds) for (const b2 of ds) if (b2.gv !== b.gv && b2.cn === b.cn && vaiCua(b.gv) === vaiCua(b2.gv)) { const a = ds.find((x) => x.cn !== b.cn && vaiCua(x.gv) === vaiCua(b.gv)); if (a) return [b, b2, a]; }
        return null;
      };
      for (const [nhom, ba, trang] of [['GVCN', bo(GVCN), TRANG.map(([, u]) => u)], ['Head', bo(heads), [() => '/my-work?nguoi=tat-ca', () => '/my-work']]] as [string, any[] | null, ((x: any) => string)[]][]) {
        if (!ba) continue;
        daCo.push(nhom);
        const tenB = (conn.prepare(`SELECT DISTINCT s.full_name AS t FROM students s JOIN enrollments e ON e.student_id = s.id JOIN classes c ON c.id = e.class_id WHERE c.branch_id = ?
          AND s.full_name NOT IN (SELECT s2.full_name FROM students s2 JOIN enrollments e2 ON e2.student_id = s2.id JOIN classes c2 ON c2.id = e2.class_id WHERE c2.branch_id <> ?)`).all(ba[0].cn, ba[0].cn) as any[]).map((x) => x.t as string);
        for (const u of trang) {
          const k = createSession(ba[2].gv), url = u(ba[2]);
          for (const x of ba) { moc(); await goi(createSession(x.gv), u(x), false); }
          quen();
          moc(); const tat = await goi(k, url, false);
          for (const x of ba.slice(0, 2)) { moc(); await goi(createSession(x.gv), u(x)); }
          moc(); const a = await goi(k, url);
          if (tat.ma !== 200 || a.than !== tat.than) sai.push(`${nhom} ${url}: khác bản tắt (${tat.ma} · ${a.ma})`);
          const lo = tenB.find((x) => a.than.includes(x));
          if (lo && !tat.than.includes(lo)) sai.push(`${nhom} ${url}: có HV của chi nhánh kia`);
        }
      }
      console.log(`      đã so: ${daCo.join(', ')}`);
      assert(daCo.length > 0, `ca vô nghĩa: ${GVCN.length} GVCN, ${heads.length} Head, không đủ ba người hai chi nhánh`);
      assert(!sai.length, sai.join('\n      '));
    });
  } finally {
    dbMod.datKetNoiChoPhepKiem(conn);
    quen();
    may.close(); may.closeAllConnections();
    gia.dong();
  }
}
