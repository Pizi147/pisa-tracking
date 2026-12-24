/**
 * PHÉP KIỂM ĐỢT 21 · VIỆC 5 (N399) — thao tác ghi gửi nhiều câu mỗi lượt mạng (`ghiGop` ở db.ts, platform/giaoDichGop.ts).
 * Hai bản chép cùng một DB, mỗi bản một Turso giả (`hranaGia.ts`): "mới" = giao dịch gộp, "cũ" = `GHI_GOP=0` (giao dịch libsql từng câu). Gọi API thật.
 */
import fs from 'node:fs';
import Database from 'libsql';
import { LuongGop, BANG_TRIGGER_GHI } from '../platform/giaoDichGop.ts';
import { chepDbKiem } from './banSaoDb.ts';
import { moTursoGia, type TursoGia } from './prDot19.tests.ts';
import { TRAN_LUOT_GHI } from './tocDoDuong.ts';
import type { YThucTestKit } from './yThuc.tests.ts';

const { oDiem: TRAN_O_DIEM, phanCong: TRAN_PHAN_CONG, chuyenLop: TRAN_CHUYEN_LOP } = TRAN_LUOT_GHI;

type Ban = { ten: string; gop: boolean; gia: TursoGia; c: Database.Database; tep: Database.Database; duong: string; thuMuc: string };
type Tra = { ma: number; than: string; luot: number; cau: string[] };

export async function runPrDot21aTests(t: YThucTestKit) {
  const { checkAsync, assert, conn } = t as any;
  const dbMod: any = await import('../db.ts');
  const { createApp } = await import('../app.ts');
  const { createSession, datGocNhin, SESSION_COOKIE } = await import('../auth.ts');
  const { demoToday } = await import('../demoConfig.ts');
  const { chayTrongRequest } = await import('../platform/nguCanhRequest.ts') as any;
  console.log('\nĐỢT 21 · Việc 5 · Giao dịch gộp (N399)');

  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const vai = (k: string) => mot('SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = ? AND ur.branch_id IS NOT NULL ORDER BY ur.id LIMIT 1', k).id as number;
  const phienCua = (id: number, k: string): string => { const x = createSession(id); datGocNhin(x, k as any); return x; };
  const token = (k: string) => phienCua(vai(k), k);
  const [HEAD, ADMIN] = [token('manager'), token('office_admin')];
  conn.prepare("UPDATE moc_he_thong SET luc = '2099-01-01T00:00:00.000Z', ngay = ? WHERE khoa LIKE 'quet:%'").run(demoToday());   // không lượt quét nền nào chen vào phép so

  const CN = mot('SELECT branch_id AS id FROM user_roles WHERE user_id = ? AND branch_id IS NOT NULL', vai('manager')).id as number;
  /** Lượt Mock Test của chi nhánh, rải theo lớp. */
  const LUOT = conn.prepare(`SELECT a.id, a.class_id AS lop FROM assessment_attempts a JOIN classes c ON c.id = a.class_id WHERE a.kind = 'mock' AND a.status <> 'cancelled' AND c.branch_id = ?
      AND EXISTS (SELECT 1 FROM attempt_skills k WHERE k.attempt_id = a.id AND k.skill = 'listening') ORDER BY (a.id * 7919) % 1009 LIMIT 12`).all(CN) as { id: number; lop: number }[];
  /** Lượt có GV Listening của lớp (người lưu thứ hai) + phiên của GV đó (mở trước khi chép DB). */
  const CO_GV = LUOT.flatMap((l) => {
    const g = mot(`SELECT ta.user_id AS id FROM teacher_assignments ta WHERE ta.class_id = ? AND ta.skill = 'listening' AND ta.status = 'active' AND ta.user_id <> ? LIMIT 1`, l.lop, vai('manager'));
    return g ? [{ ...l, gv: g.id as number, phien: phienCua(g.id, 'teacher') }] : [];
  });

  const moBan = async (ten: string, gop: boolean): Promise<Ban> => {
    const { thuMuc, tep } = chepDbKiem(`dot21a-${ten}`);
    const d = new Database(tep);   // bảng của GG-9: có trước lần ghi gộp đầu (khoá ngoại đọc một lần mỗi kết nối)
    d.exec(`CREATE TABLE zz_cha (id INTEGER PRIMARY KEY, ten TEXT); CREATE TABLE zz_con (id INTEGER PRIMARY KEY, cha INTEGER REFERENCES zz_cha(id) ON DELETE CASCADE);
      INSERT INTO zz_cha VALUES (1, 'một'), (2, 'hai'); INSERT INTO zz_con VALUES (1, 1), (2, 2)`);
    d.close();
    const gia = await moTursoGia(tep);
    return { ten, gop, gia, c: dbMod.moKetNoiTurso(gia.url, 'gia'), tep: new Database(tep), duong: tep, thuMuc };
  };
  const [moi, cu] = [await moBan('moi', true), await moBan('cu', false)];
  const may = createApp().listen(0);
  const voi = async <T>(b: Ban, fn: () => T | Promise<T>): Promise<T> => {
    const truoc = process.env.GHI_GOP;
    if (b.gop) delete process.env.GHI_GOP; else process.env.GHI_GOP = '0';
    dbMod.datKetNoiChoPhepKiem(b.c);
    try { return await fn(); } finally {
      dbMod.datKetNoiChoPhepKiem(conn);
      if (truoc === undefined) delete process.env.GHI_GOP; else process.env.GHI_GOP = truoc;
    }
  };
  const goi = (b: Ban, ai: string, method: string, url: string, body?: unknown): Promise<Tra> => voi(b, async () => {
    await b.gia.dem();
    const r = await fetch(`http://127.0.0.1:${(may.address() as any).port}/api${url}`, { method, headers: { 'content-type': 'application/json', cookie: `${SESSION_COOKIE}=${ai}` }, body: body === undefined ? undefined : JSON.stringify(body) });
    const than = await r.text();
    const d = await b.gia.dem();
    return { ma: r.status, than, luot: d.luot, cau: d.cau };
  });
  /** Bỏ dấu giờ (ISO và giờ hiển thị `dd/mm/yy hh:mm`: hai lần gọi có thể nằm hai bên mốc đổi phút) và mã ngẫu nhiên. */
  const gon = (s: string) => s.replace(/\d{4}-\d\d-\d\d[T ]\d\d:\d\d:\d\d(\.\d+)?Z?/g, 'T').replace(/\b\d\d\/\d\d\/\d\d \d\d:\d\d\b/g, 'T').replace(/[0-9a-f]{32,}/g, 'H').replace(/mã [0-9a-f]{8}|"ma":"[0-9a-f]{8}"/g, 'M');
  const bang = (d: Database.Database): Map<string, string[]> => new Map((d.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'").all() as any[])
    .map(({ name }) => [name, (d.prepare(`SELECT * FROM "${name}"`).all() as any[]).map((r) => gon(JSON.stringify(r))).sort()]));
  const khacBang = (): string[] => {
    const [a, b] = [bang(moi.tep), bang(cu.tep)];
    return [...a].flatMap(([k, ds]) => { const x = b.get(k)!; const i = ds.findIndex((r, j) => r !== x[j]); return i < 0 && ds.length === x.length ? [] : [`${k}: ${ds.length} | ${x.length} dòng · ${ds[i]?.slice(0, 200)} | ${x[i]?.slice(0, 200)}`]; });
  };
  /** Cùng một chuỗi trên hai bản; trả các chỗ khác nhau. */
  const chayDoi = async (viec: (goiDoi: (ai: string, method: string, url: string, body?: unknown) => Promise<[Tra, Tra]>) => Promise<void>): Promise<{ sai: string[]; ma: Record<number, number> }> => {
    const sai: string[] = [], ma: Record<number, number> = {};
    await viec(async (ai, method, url, body) => {
      const [a, b] = [await goi(moi, ai, method, url, body), await goi(cu, ai, method, url, body)];
      ma[a.ma] = (ma[a.ma] ?? 0) + 1;
      if (a.ma !== b.ma || gon(a.than) !== gon(b.than)) sai.push(`${method} ${url} ${JSON.stringify(body)?.slice(0, 80)}: ${a.ma} ${gon(a.than).slice(0, 160)} | ${b.ma} ${gon(b.than).slice(0, 160)}`);
      return [a, b];
    });
    return { sai: [...sai, ...khacBang()], ma };
  };
  const dem = (b: Ban, sql: string, ...a: unknown[]) => Object.values(b.tep.prepare(sql).get(...a) as any)[0] as number;

  /** `diemLucMo` = điểm ô đang có (giống nhau ở hai bản). */
  const lucMo = (l: { id: number }) => Object.values(moi.tep.prepare("SELECT raw_score, band, c1, c2, c3, c4 FROM assessment_scores WHERE attempt_id = ? AND skill = 'listening'").get(l.id) as any);
  const oDiem = (l: { id: number; lop: number }, k: string) => `/attempts/${l.id}/scores/${k}?hang=${l.lop}`;

  try {
    await checkAsync('GG-0 · `gon`: hai câu báo chỉ khác phút thì bằng nhau; khác điểm hoặc khác tên thì vẫn khác', async () => {
      const cau = (ten: string, luc: string, diem: string) => gon(`Đã chấm bởi ${ten} lúc ${luc}: ${diem} — ghi đè bằng điểm của bạn?`);
      const goc = cau('Lan', '24/12/26 17:33', '5.5');
      assert(goc === cau('Lan', '24/12/26 17:34', '5.5'), `khác phút phải bằng nhau: ${goc}`);
      assert(goc !== cau('Lan', '24/12/26 17:33', '6.0'), 'khác điểm phải khác nhau');
      assert(goc !== cau('Minh', '24/12/26 17:33', '5.5'), 'khác tên phải khác nhau');
    });

    await checkAsync(`GG-1 · lưu một ô điểm (điểm dưới kỳ vọng → tín hiệu, Case; rồi sửa lên đạt) không quá ${TRAN_O_DIEM} lượt mạng; \`GHI_GOP=0\` đi đường cũ`, async () => {
      const sai: string[] = []; let xong = 0, caseMoi = 0, cuNhieu = 0;
      /* Người lưu điểm luôn đã mở lưới của lớp: đo sau khi mở, như lúc dùng thật. */
      for (const b of [moi, cu]) for (const lop of new Set(LUOT.map((l) => l.lop))) await goi(b, HEAD, 'GET', `/classes/${lop}/cham`);
      for (const l of LUOT) for (const raw of [8, 36]) {
        const c0 = dem(moi, 'SELECT COUNT(*) FROM sos_cases');
        const [a, b] = [await goi(moi, HEAD, 'PUT', oDiem(l, 'listening'), { rawScore: raw }), await goi(cu, HEAD, 'PUT', oDiem(l, 'listening'), { rawScore: raw })];
        if (a.ma !== b.ma) sai.push(`lượt ${l.id}: ${a.ma} | ${b.ma}`);
        if (a.ma !== 200) continue;
        xong++; caseMoi += dem(moi, 'SELECT COUNT(*) FROM sos_cases') - c0; cuNhieu = Math.max(cuNhieu, b.luot);
        if (a.luot > TRAN_O_DIEM) sai.push(`lượt ${l.id} điểm thô ${raw}: ${a.luot} lượt mạng, ${a.cau.length} câu (đường cũ ${b.luot})`);
      }
      assert(xong >= 10 && caseMoi > 0, `ca vô nghĩa: ${xong} lần lưu được, ${caseMoi} Case mới`);
      assert(cuNhieu > TRAN_O_DIEM, `đường cũ chỉ ${cuNhieu} lượt: \`GHI_GOP=0\` không tắt được giao dịch gộp`);
      assert(!sai.length, sai.join('\n      '));
    });

    await checkAsync('GG-2 · cùng chuỗi nhập, sửa, vắng, nhập sai, Hoàn tác trên hai bản: câu trả lời và MỌI bảng giống bản cũ', async () => {
      const { sai, ma } = await chayDoi(async (lam) => {
        for (const [i, l] of LUOT.slice(0, 8).entries()) {
          let dao: unknown = null;
          for (const [k, body] of [['listening', { rawScore: 12 }], ['reading', { rawScore: 34, rawTotal: 40 }], ['writing1', { criteria: { c1: 5, c2: 5, c3: 5, c4: 5 }, nhanXet: 'viết yếu', nhomNguyenNhan: ['kien_thuc'] }],
            ['writing2', { band: 6, nhanXet: 'ổn' }], ['speaking', { band: 4, nhanXet: 'nói chậm' }], ['speaking', { band: 7.5, lyDo: 'sửa', nhanXet: 'nói tốt' }], ['reading', { noShow: true }],
            ['reading', { rawScore: 15 }], ['listening', { rawScore: 99 }], ['khong_co', { band: 5 }], ['writing2', { nhanXet: 'chỉ nhận xét' }]] as [string, unknown][]) {
            const [a] = await lam(i % 3 === 2 ? ADMIN : HEAD, 'PUT', oDiem(l, k), body);
            try { dao = JSON.parse(a.than).dao ?? dao; } catch { /* câu lỗi */ }
          }
          if (dao) await lam(HEAD, 'POST', '/diem/hoan-tac', { dao });
        }
      });
      assert((ma[200] ?? 0) >= 40 && (ma[400] ?? 0) >= 8, `ca vô nghĩa: ${JSON.stringify(ma)}`);
      assert(!sai.length, sai.join('\n      '));
    });

    await checkAsync('GG-16 · Đợt 24d: nhập điểm band vào lượt chỉ có kỹ năng Tổng hợp → 400 câu rõ, không 500, không ghi gì; điểm Tổng hợp hợp lệ thì lưu được; hai cách ghi giống nhau', async () => {
      const l = moi.tep.prepare(`SELECT a.id, a.class_id AS lop FROM assessment_attempts a JOIN attempt_skills k ON k.attempt_id = a.id JOIN classes c ON c.id = a.class_id
        WHERE a.kind = 'final' AND a.status <> 'cancelled' AND c.branch_id = ? GROUP BY a.id HAVING group_concat(k.skill) = 'tong_hop' ORDER BY a.id LIMIT 1`).get(CN) as { id: number; lop: number };
      assert(l, 'dữ liệu mẫu không có lượt Final một kỹ năng Tổng hợp');
      const diem = () => JSON.stringify(moi.tep.prepare('SELECT skill, raw_score, raw_total, band, comment FROM assessment_scores WHERE attempt_id = ? ORDER BY id').all(l.id));
      const truoc = diem(), hong: string[] = [];
      const { sai, ma } = await chayDoi(async (lam) => {
        for (const [k, body] of [['listening', { rawScore: 12 }], ['writing1', { band: 5 }], ['speaking', { nhanXet: 'ổn' }], ['reading', { rawScore: null }]] as [string, unknown][]) {
          const [a] = await lam(HEAD, 'PUT', oDiem(l, k), body);
          if (a.ma !== 400 || !/không nằm trong phạm vi/.test(a.than)) hong.push(`${k}: ${a.ma} ${a.than.slice(0, 120)}`);
        }
        if (diem() !== truoc) hong.push('điểm đã đổi dù báo lỗi');
        const [a] = await lam(HEAD, 'PUT', `/regular/attempts/${l.id}/scores/tong_hop?hang=${l.lop}`, { score: 26, total: 40, lyDo: 'sửa' });
        if (a.ma !== 200 || diem() === truoc) hong.push(`tong_hop: ${a.ma} ${a.than.slice(0, 120)}`);
      });
      assert(!hong.length && !sai.length, `${JSON.stringify(ma)} ${[...hong, ...sai].join('\n      ')}`);
    });

    await checkAsync('GG-14 · điền mốc phương án hỏng thì lần lưu điểm vẫn xong như bản cũ, sổ nghĩa vụ vẫn ghi (`xaMoc`)', async () => {
      /* Lưu điểm trước tuần thi → tự dời tuần → điền mốc phương án "đến lúc thi" ngay trước COMMIT. */
      const l = moi.tep.prepare(`SELECT a.id, a.class_id AS lop, a.cycle_id AS lt, iv.id AS pa FROM assessment_attempts a JOIN report_periods p ON p.id = a.planned_period_id
          JOIN attempt_skills k ON k.attempt_id = a.id AND k.skill = 'listening' AND k.sit_status = 'scheduled' JOIN sos_cases s ON s.student_id = a.student_id AND s.cycle_id = a.cycle_id AND s.status <> 'done'
          JOIN case_interventions iv ON iv.case_id = s.id JOIN classes c ON c.id = a.class_id
        WHERE a.kind = 'mock' AND a.status = 'planned' AND c.branch_id = ? AND p.week_start > ? ORDER BY p.week_start, a.id, iv.id LIMIT 1`).get(CN, demoToday()) as any;
      assert(l, 'dữ liệu mẫu không có lượt sắp tới của HV có phương án');
      for (const b of [moi, cu]) {
        b.tep.prepare("UPDATE case_interventions SET preset = 1, status = 'started', closed_reason = NULL, moc_quy_che = 'until_exam', followup_due = '2001-01-01' WHERE id = ?").run(l.pa);
        b.tep.prepare("UPDATE learning_cycles SET exam_date = '2030-01-15' WHERE id = ?").run(l.lt);
        b.tep.exec("CREATE TRIGGER zz_moc BEFORE UPDATE OF followup_due ON case_interventions BEGIN SELECT RAISE(ABORT, 'mốc hỏng'); END");
      }
      const log: string[] = [], loi = console.error;
      const moc = () => dem(moi, 'SELECT followup_due FROM case_interventions WHERE id = ?', l.pa) as unknown;
      const nv = () => dem(moi, "SELECT group_concat(khoa || cap_nhat) FROM nghia_vu") as unknown;
      const nvTruoc = nv();
      console.error = (...a: unknown[]) => { log.push(a.join(' ')); };
      let kq: { sai: string[]; ma: Record<number, number> };
      try { kq = await chayDoi(async (lam) => { await lam(HEAD, 'PUT', oDiem(l, 'listening'), { rawScore: 30 }); }); } finally {
        console.error = loi;
        for (const b of [moi, cu]) b.tep.exec('DROP TRIGGER zz_moc');
      }
      assert(log.filter((x) => /moc-quy-che/.test(x)).length === 2, `ca vô nghĩa, mốc không hỏng ở cả hai bản: ${log.join(' | ')}`);
      assert(kq.ma[200] === 1, `lưu điểm phải xong: ${JSON.stringify(kq.ma)}\n      ${kq.sai.join('\n      ')}`);
      assert(dem(moi, "SELECT raw_score FROM assessment_scores WHERE attempt_id = ? AND skill = 'listening'", l.id) === 30 && moc() === '2001-01-01' && nv() !== nvTruoc, `điểm, mốc cũ, sổ: ${moc()}`);
      assert(!kq.sai.length, kq.sai.join('\n      '));
    });

    await checkAsync('GG-3 · hai người lưu cùng một ô: người sau gửi điểm lúc mở đã cũ → cùng câu báo và cùng điểm trong bảng như bản cũ', async () => {
      const l = CO_GV[1], url = oDiem(l, 'listening');
      const { sai, ma } = await chayDoi(async (lam) => {
        await lam(HEAD, 'PUT', url, { rawScore: 12, lyDo: 'x' });
        const diemLucMo = lucMo(l);
        await lam(l.phien, 'PUT', url, { rawScore: 20, lyDo: 'x', diemLucMo });
        await lam(HEAD, 'PUT', url, { rawScore: 30, lyDo: 'x', diemLucMo });
      });
      assert(dem(moi, "SELECT raw_score FROM assessment_scores WHERE attempt_id = ? AND skill = 'listening'", l.id) === 20, `điểm người lưu trước phải còn: ${JSON.stringify(ma)}`);
      assert(ma[409] === 1, `phải đúng một lần 409: ${JSON.stringify(ma)}`);
      assert(!sai.length, sai.join('\n      '));
    });

    await checkAsync('GG-4 · người khác lưu xong đúng lúc giữa các câu kiểm đầu và `BEGIN`: lần lưu thấy điểm mới (đọc SAU khi giữ khoá ghi), kết quả như bản cũ', async () => {
      const l = CO_GV[2], url = oDiem(l, 'listening'), cuMo = LuongGop.prototype.mo;
      const chen = (b: Ban) => b.tep.prepare("UPDATE assessment_scores SET raw_score = 5, entered_by = ? WHERE attempt_id = ? AND skill = 'listening'").run(l.gv, l.id);
      let lan = 0;
      const { sai, ma } = await chayDoi(async (lam) => {
        await lam(HEAD, 'PUT', url, { rawScore: 12, lyDo: 'x' });
        const diemLucMo = lucMo(l);
        LuongGop.prototype.mo = function (...a) { if (!lan++) chen(moi); return cuMo.apply(this, a); };
        const execCu = cu.c.exec; let lanCu = 0;
        (cu.c as any).exec = function (this: any, sql: string) { if (/^BEGIN/.test(sql) && !lanCu++) chen(cu); return execCu.call(this, sql); };
        try { await lam(HEAD, 'PUT', url, { rawScore: 30, lyDo: 'x', diemLucMo }); } finally { LuongGop.prototype.mo = cuMo; delete (cu.c as any).exec; }
        assert(lan >= 1 && lanCu >= 1, `ca vô nghĩa: chen ${lan} | ${lanCu}`);
      });
      assert(ma[409] === 1, `điểm vừa bị đổi → 409: ${JSON.stringify(ma)}`);
      assert(!sai.length, sai.join('\n      '));
    });

    /** Trang phân công theo bản MỚI (hai bản giống nhau từng bảng). */
    const trangPc = async () => JSON.parse((await goi(moi, HEAD, 'GET', '/hoc-vien-lop/phan-cong')).than) as { lop: any[]; gv: any[] };
    /** Đổi GV một môn của lớp: dòng gửi `/phan-cong/luu`; `n` chọn GV mới. null = lớp không đổi được. */
    const doiGv = (tr: { lop: any[]; gv: any[] }, lopId: number, n = 0) => {
      const l = tr.lop.find((x) => x.id === lopId);
      for (const [i, sl] of (l?.slots ?? []).entries()) {
        if (!sl.skill || l.slots.some((x: any, j: number) => j !== i && x.userId === sl.userId)) continue;
        const gvMoi = tr.gv.filter((g) => !g.nghi && g.kyNang.includes(sl.skill) && !l.slots.some((x: any) => x.userId === g.id));
        if (!gvMoi.length) continue;
        if (l.slots.some((x: any, j: number) => j !== i && x.userId === l.slots[0].userId) || !l.slots.some((x: any) => !x.skill && x.userId === sl.userId)) {
          return { classId: l.id, phienBan: l.phienBan, slots: l.slots.map((x: any, j: number) => (j === i ? { ...x, userId: gvMoi[n % gvMoi.length].id } : x)) };
        }
      }
      return null;
    };
    const HOM_NAY = { loai: 'hom-nay' };

    await checkAsync(`GG-10 · Lưu phân công (một lớp, hai lớp, từ tuần sau, phiên bản cũ) + Hoàn tác: câu trả lời và MỌI bảng giống bản cũ; một lớp không quá ${TRAN_PHAN_CONG} lượt mạng`, async () => {
      const lopDoi = (await trangPc()).lop.filter((l) => l.soHv > 0).map((l) => l.id as number);
      const tuan = mot('SELECT id FROM report_periods WHERE week_start > ? ORDER BY week_start LIMIT 1 OFFSET 1', demoToday()).id as number;
      const vuot: string[] = []; let motLop = 0, haiLop = 0, cho = 0, hoan = 0, cuNhieu = 0;
      const { sai, ma } = await chayDoi(async (lam) => {
        for (const [n, id] of lopDoi.slice(0, 10).entries()) {
          const tr = await trangPc(), a = doiGv(tr, id, n), kem = n % 4 === 1 ? doiGv(tr, lopDoi[(n + 5) % lopDoi.length], n) : null;
          if (!a) continue;
          const tuanSau = n % 4 === 2;
          const body = { lop: kem ? [a, kem] : [a], hieuLuc: tuanSau ? { loai: 'tuan', tuanId: tuan } : HOM_NAY };
          const [x, y] = await lam(HEAD, 'POST', '/phan-cong/luu', body);
          await lam(HEAD, 'POST', '/phan-cong/luu', body);   // người thứ hai gửi phiên bản đã cũ
          if (x.ma !== 200) continue;
          if (kem) haiLop++; else if (tuanSau) cho++; else { motLop++; cuNhieu = Math.max(cuNhieu, y.luot); if (x.luot > TRAN_PHAN_CONG) vuot.push(`lớp ${id}: ${x.luot} lượt mạng, ${x.cau.length} câu (đường cũ ${y.luot})`); }
          const lo = JSON.parse(x.than).lo;
          if (n % 2 && lo) { const [h] = await lam(HEAD, 'POST', '/phan-cong/hoan-tac', { lo }); if (h.ma === 200) hoan++; }
        }
      });
      assert(motLop >= 3 && haiLop >= 1 && cho >= 1 && hoan >= 2 && (ma[409] ?? 0) >= 4 && cuNhieu > TRAN_PHAN_CONG, `ca vô nghĩa: ${JSON.stringify({ motLop, haiLop, cho, hoan, ma, cuNhieu })}`);
      assert(!sai.length && !vuot.length, [...vuot, ...sai].join('\n      '));
    });

    /* Như D24a-5e, trên cả hai đường ghi: dòng giữ Case của lần đổi đầu bị xoá rồi SQLite cấp lại đúng id đó cho dòng mới. */
    await checkAsync('GG-15 · lớp có Case đang giữ cho GV cũ: A → B → C trong ngày rồi Hoàn tác từng bước: câu trả lời và MỌI bảng giống bản cũ, dòng giữ Case và chủ Case về như trước', async () => {
      const giu = () => JSON.stringify([moi.tep.prepare('SELECT loai, viec_id, nguoi_cu, nguoi_moi, han_cu, han_moi, ngay FROM viec_han_lan ORDER BY viec_id, loai, ngay').all(), moi.tep.prepare('SELECT id, owner_user_id FROM sos_cases ORDER BY id').all()]);
      const soGiu = () => dem(moi, 'SELECT COUNT(*) FROM viec_han_lan');
      const o = moi.tep.prepare(`SELECT ta.class_id AS lop, ta.skill AS mon, ta.user_id AS a FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id
        WHERE c.status = 'active' AND c.branch_id = ? AND ta.status = 'active' AND ta.is_core = 0 AND EXISTS (SELECT 1 FROM sos_cases k JOIN enrollments e ON e.student_id = k.student_id WHERE e.class_id = c.id AND k.owner_user_id = ta.user_id AND k.status <> 'done')
          AND NOT EXISTS (SELECT 1 FROM teacher_assignments t WHERE t.class_id = c.id AND t.status = 'active' AND t.id <> ta.id AND (t.skill = ta.skill OR (t.user_id = ta.user_id AND t.is_core = 1))) ORDER BY c.id, ta.skill`).all(CN) as { lop: number; mon: string; a: number }[];
      const loi: string[] = []; let daThu = 0;
      const { sai } = await chayDoi(async (lam) => {
        for (const x of o) {
          const tr = await trangPc(), l = tr.lop.find((y) => y.id === x.lop);
          const [b, c] = tr.gv.filter((g) => !g.nghi && g.kyNang.includes(x.mon) && !l?.slots.some((y: any) => y.userId === g.id)).map((g) => g.id as number);
          if (!l || !c) continue;
          const sang = async (u: number) => {
            const lop = (await trangPc()).lop.find((y) => y.id === x.lop);
            const [r] = await lam(HEAD, 'POST', '/phan-cong/luu', { lop: [{ classId: x.lop, phienBan: lop.phienBan, slots: lop.slots.map((y: any) => (y.skill === x.mon ? { ...y, userId: u } : y)) }], hieuLuc: HOM_NAY });
            return r.ma === 200 ? JSON.parse(r.than).lo as number : null;
          };
          const [g0, n0] = [giu(), soGiu()], l1 = await sang(b), [g1, n1] = [giu(), soGiu()], l2 = await sang(c);
          if (!l1 || !l2) { loi.push(`lớp ${x.lop} ${x.mon}: không lưu được`); continue; }
          for (const [lo, dung, ten] of [[l2, g1, 'B → C'], [l1, g0, 'A → B']] as const) {
            const [r] = await lam(HEAD, 'POST', '/phan-cong/hoan-tac', { lo });
            if (r.ma !== 200 || giu() !== dung) loi.push(`lớp ${x.lop} ${x.mon} · Hoàn tác ${ten}: ${r.ma} ${r.than.slice(0, 160)}`);
          }
          if (n1 > n0) daThu++;
        }
      });
      assert(daThu > 0, `ca vô nghĩa: ${o.length} lớp, không lớp nào có Case được giữ khi đổi GV`);
      assert(!loi.length && !sai.length, [...loi, ...sai].join('\n      '));
    });

    await checkAsync(`GG-11 · chuyển lớp một HV "Ngay hôm nay" (đi, về lớp cũ, lớp đích sai) + Hoàn tác, và từ tuần sau: câu trả lời và MỌI bảng giống bản cũ; không quá ${TRAN_CHUYEN_LOP} lượt mạng`, async () => {
      const lop = (await trangPc()).lop.map((l) => l.id as number);
      const hv = moi.tep.prepare(`SELECT student_id AS s, class_id AS c FROM enrollments WHERE status = 'active' AND class_id IN (SELECT value FROM json_each(?)) ORDER BY (student_id * 7919) % 1009 LIMIT 10`).all(JSON.stringify(lop)) as { s: number; c: number }[];
      const tuan = mot('SELECT week_start AS t FROM report_periods WHERE week_start > ? ORDER BY week_start LIMIT 1 OFFSET 1', demoToday()).t.slice(0, 10) as string;
      const vuot: string[] = []; let xong = 0, hoan = 0, sau = 0, chot = 0, chotHoan = 0, cuNhieu = 0;
      const { sai, ma } = await chayDoi(async (lam) => {
        for (const [n, h] of hv.entries()) {
          const dich = lop.filter((x) => x !== h.c), url = `/students/${h.s}/transfer`, den = dich[(n * 5) % dich.length];
          if (n % 4 === 3) { const [x] = await lam(HEAD, 'POST', url, { toClassId: den, tuan, lyDo: 'đổi giờ' }); if (x.ma === 200) sau++; }
          const [x, y] = await lam(HEAD, 'POST', url, { toClassId: den, tuan: demoToday(), lyDo: 'đổi giờ' });
          if (n % 5 === 0) await lam(HEAD, 'POST', url, { toClassId: den, tuan: demoToday(), lyDo: 'lần hai' });   // đã ở lớp đó
          if (x.ma !== 200) continue;
          xong++; cuNhieu = Math.max(cuNhieu, y.luot);
          if (x.luot > TRAN_CHUYEN_LOP) vuot.push(`HV ${h.s}: ${x.luot} lượt mạng, ${x.cau.length} câu (đường cũ ${y.luot})`);
          const dao = JSON.parse(x.than).dao;
          if (n % 2 && dao) { const [r] = await lam(HEAD, 'POST', `/students/${h.s}/hoan-tac-chuyen-ngay`, { dao }); if (r.ma === 200) hoan++; }
          else if (n % 5) await lam(HEAD, 'POST', url, { toClassId: h.c, tuan: demoToday(), lyDo: 'về lớp cũ' });
        }
        /* Chốt cả lớp thường "Ngay hôm nay" (dùng chung `chuyenNgayCoHoanTac`) rồi Hoàn tác. */
        for (const l of moi.tep.prepare('SELECT id, programme_code AS ct FROM classes WHERE is_fast_track = 0 AND id IN (SELECT value FROM json_each(?)) ORDER BY id').all(JSON.stringify(lop)) as any[]) {
          if (chot >= 2) break;
          const em = (moi.tep.prepare("SELECT student_id AS s FROM enrollments WHERE class_id = ? AND status = 'active' ORDER BY student_id LIMIT 3").all(l.id) as any[]).map((x) => x.s);
          const dich = moi.tep.prepare("SELECT id FROM classes WHERE programme_code = ? AND id <> ? AND id IN (SELECT value FROM json_each(?)) ORDER BY id LIMIT 1").get(l.ct, l.id, JSON.stringify(lop)) as any;
          if (em.length < 2 || !dich) continue;
          const [x] = await lam(HEAD, 'POST', `/classes/${l.id}/transition`, { tuanChung: demoToday(), dongs: em.map((studentId) => ({ studentId, huong: 'hoc_lai', toClassId: dich.id, lyDo: 'học lại' })) });
          const kq = x.ma === 200 ? JSON.parse(x.than) : null;
          if (!kq?.dao) continue;
          chot++;
          if ((await lam(HEAD, 'POST', `/classes/${l.id}/hoan-tac-chuyen-ngay`, { dao: kq.dao }))[0].ma === 200) chotHoan++;
        }
      });
      assert(chot >= 1 && chotHoan >= 1, `không chốt được lớp thường nào: ${chot} · Hoàn tác ${chotHoan}`);
      assert(xong >= 6 && hoan >= 2 && sau >= 1 && (ma[400] ?? 0) >= 1 && cuNhieu > TRAN_CHUYEN_LOP, `ca vô nghĩa: ${JSON.stringify({ xong, hoan, sau, ma, cuNhieu })}`);
      assert(!sai.length && !vuot.length, [...vuot, ...sai].join('\n      '));
    });

    await checkAsync('GG-12 · người khác đổi phân công đúng lúc giữa câu kiểm đầu và `BEGIN` → 409 như bản cũ (đọc lại SAU khi giữ khoá ghi), không đổi gì', async () => {
      const tr = await trangPc(), a = tr.lop.map((l) => doiGv(tr, l.id)).find((x) => x)!, cuMo = LuongGop.prototype.mo;
      const chen = (b: Ban) => b.tep.prepare("UPDATE teacher_assignments SET status = 'ended', effective_to = '2020-01-01' WHERE id = (SELECT MIN(id) FROM teacher_assignments WHERE class_id = ? AND status = 'active' AND skill IS NOT NULL)").run(a.classId);
      let lan = 0, lanCu = 0;
      const { sai, ma } = await chayDoi(async (lam) => {
        LuongGop.prototype.mo = function (...x) { if (!lan++) chen(moi); return cuMo.apply(this, x); };
        const execCu = cu.c.exec;
        (cu.c as any).exec = function (this: any, sql: string) { if (/^BEGIN/.test(sql) && !lanCu++) chen(cu); return execCu.call(this, sql); };
        try { await lam(HEAD, 'POST', '/phan-cong/luu', { lop: [a], hieuLuc: HOM_NAY }); } finally { LuongGop.prototype.mo = cuMo; delete (cu.c as any).exec; }
      });
      assert(lan >= 1 && lanCu >= 1 && ma[409] === 1, `phải 409: ${JSON.stringify({ lan, lanCu, ma })}`);
      assert(!sai.length, sai.join('\n      '));
    });

    await checkAsync('GG-5 · luồng mất ở bất kì câu ghi nào giữa giao dịch → báo lỗi, KHÔNG ghi lẻ dòng nào; lưu lại thì được', async () => {
      const l = LUOT[3], url = oDiem(l, 'listening');
      await goi(moi, HEAD, 'PUT', url, { rawScore: 36, lyDo: 'x' });
      await goi(cu, HEAD, 'PUT', url, { rawScore: 36, lyDo: 'x' });
      const cau = (await goi(cu, HEAD, 'PUT', url, { rawScore: 9, lyDo: 'x' })).cau;
      const chuGhi = [...new Set(cau.flatMap((c) => /^\s*((?:INSERT(?: OR \w+)? INTO|UPDATE) \w+)/.exec(c)?.[1] ?? []))].filter((c) => !/moc_he_thong|sessions/.test(c));
      let truoc = bang(moi.tep), loiThat = 0;
      const sai: string[] = [];
      const loi = console.error, canh = console.warn;
      console.error = () => {}; console.warn = () => {};
      try {
        for (const kieu of ['boLuongKhiThay', 'cuonSau', 'cuonSau+giuLuong']) for (const chu of [...chuGhi, 'COMMIT']) {
          if (kieu !== 'boLuongKhiThay' && chu === 'COMMIT') continue;   // đã COMMIT xong thì không còn gì để cuộn
          await moi.gia.cheDo({ [kieu.split('+')[0]]: chu, giuLuong: kieu.includes('+') });
          const r = await goi(moi, HEAD, 'PUT', url, { rawScore: 9, lyDo: 'x' });
          await moi.gia.cheDo({});
          const sau = bang(moi.tep);
          const doi = [...sau].filter(([k, ds]) => ds.join('\n') !== truoc.get(k)!.join('\n')).map(([k]) => k);
          if (r.ma === 200 && doi.includes('assessment_scores')) { await goi(moi, HEAD, 'PUT', url, { rawScore: 36, lyDo: 'x' }); truoc = bang(moi.tep); continue; }   // câu đi cùng lượt COMMIT: đã lưu trọn
          if (r.ma < 500 || doi.length) sai.push(`${kieu} · ${chu}: ${r.ma}, bảng đã đổi: ${doi.join(', ') || 'không'}`); else loiThat++;
        }
      } finally { console.error = loi; console.warn = canh; await moi.gia.cheDo({}); }
      assert(chuGhi.length >= 4 && loiThat >= 8, `ca vô nghĩa: ${chuGhi.join(', ')} · ${loiThat} lần hỏng`);
      const r = await goi(moi, HEAD, 'PUT', url, { rawScore: 9, lyDo: 'x' });
      if (r.ma !== 200) sai.push(`lưu lại: ${r.ma} ${r.than.slice(0, 120)}`);
      assert(!sai.length, sai.join('\n      '));
    });

    await checkAsync('GG-6 · kho câu đọc: gửi cùng `BEGIN`, chính giao dịch ghi thì đọc lại; SAVEPOINT cuộn lại; lỗi thì cuộn hết; ghi ngoài giao dịch và đọc sau COMMIT như thường', async () => {
      moi.tep.exec('CREATE TABLE zz_gop (id INTEGER PRIMARY KEY, ten TEXT); CREATE TABLE zz_khac (id INTEGER PRIMARY KEY)');
      moi.tep.prepare('INSERT INTO zz_gop (id, ten) VALUES (?, ?)').run(1, 'một');
      const doc = (id = 1) => (dbMod.db().prepare('SELECT ten FROM zz_gop WHERE id = ?').get(id) as any)?.ten;
      const ghi = (sql: string, ...a: unknown[]) => dbMod.db().prepare(sql).run(...a);
      const trongGop = <T>(fn: () => T): Promise<T> => voi(moi, () => chayTrongRequest('PUT', () => dbMod.ghiGop(fn)));
      await moi.gia.dem();
      const ra = await trongGop(() => {
        dbMod.docKhiMo([() => doc(1), () => doc(2)]);
        const r = dbMod.tx(() => {
          const v = [doc(1), doc(2)];
          ghi('INSERT INTO zz_khac (id) VALUES (?)', 1); v.push(doc(1));
          ghi('UPDATE zz_gop SET ten = ? WHERE id = 1', 'hai'); v.push(doc(1));
          try { dbMod.tx(() => { ghi('UPDATE zz_gop SET ten = ? WHERE id = 1', 'ba'); v.push(doc(1)); throw new Error('x'); }); } catch { /* savepoint */ }
          v.push(doc(1));
          v.push((dbMod.db().prepare('UPDATE zz_gop SET ten = ? WHERE id = 1 RETURNING ten').get('bốn') as any).ten, doc(1));
          return v;
        });
        ghi('INSERT INTO zz_gop (id, ten) VALUES (?, ?)', 2, 'ngoài');
        return [...r, doc(1), doc(2)];
      });
      assert(JSON.stringify(ra) === JSON.stringify(['một', null, 'một', 'hai', 'ba', 'hai', 'bốn', 'bốn', 'bốn', 'ngoài'].map((x) => x ?? undefined)), JSON.stringify(ra));
      let e: any = null;
      try { await trongGop(() => dbMod.tx(() => { ghi('UPDATE zz_gop SET ten = ? WHERE id = 1', 'hỏng'); ghi('INSERT INTO zz_gop (id) VALUES (1)'); })); } catch (x) { e = x; }
      assert(e?.name === 'SqliteError' && /UNIQUE/.test(e.message), `trùng khoá: ${e?.name} ${e?.message}`);
      assert(dem(moi, 'SELECT ten FROM zz_gop WHERE id = 1') as unknown === 'bốn', 'lỗi phải cuộn hết');
      moi.tep.exec('DROP TABLE zz_gop; DROP TABLE zz_khac');
    });

    await checkAsync('GG-9 · câu ghi gửi sau: lỗi bị bắt thì vẫn không COMMIT; phần phụ `ghiNhe` hỏng thì thao tác chính vẫn lưu; ROLLBACK TO bỏ câu chưa gửi; xoá dòng cha thì đọc lại bảng con', async () => {
      const ghi = (sql: string, ...a: unknown[]) => dbMod.db().prepare(sql).run(...a);
      const demCon = () => (dbMod.db().prepare('SELECT COUNT(*) AS n FROM zz_con').get() as any).n;
      const thu = async (fn: () => unknown) => { let e: any = null, v: unknown; try { v = await voi(moi, () => chayTrongRequest('PUT', () => dbMod.ghiGop(() => dbMod.tx(fn)))); } catch (x) { e = x; } return { e, v }; };
      const ten = (id: number) => dem(moi, 'SELECT (SELECT ten FROM zz_cha WHERE id = ?)', id) as unknown;
      const sai: string[] = [], loi = console.error;
      console.error = () => {};
      try {
        const nuot = await thu(() => { ghi("UPDATE zz_cha SET ten = 'đổi' WHERE id = 1"); ghi("INSERT INTO zz_cha VALUES (1, 'trùng')"); try { demCon(); } catch { /* nơi gọi nuốt lỗi */ } });
        if (!nuot.e || ten(1) !== 'một') sai.push(`nuốt lỗi: ${nuot.e} · ${ten(1)}`);
        const nhe = await thu(() => { ghi("UPDATE zz_cha SET ten = 'chính' WHERE id = 1"); dbMod.ghiNhe('phụ', () => ghi("INSERT INTO zz_cha VALUES (1, 'trùng')")); ghi("UPDATE zz_cha SET ten = 'chính 2' WHERE id = 2"); });
        if (nhe.e || ten(1) !== 'chính' || ten(2) !== 'chính 2') sai.push(`ghi nhẹ: ${nhe.e} · ${ten(1)} · ${ten(2)}`);
        const lui = await thu(() => { ghi("UPDATE zz_cha SET ten = 'trước' WHERE id = 1"); try { dbMod.tx(() => { ghi("UPDATE zz_cha SET ten = 'bỏ' WHERE id = 1"); throw new Error('x'); }); } catch { /* savepoint */ } });
        if (lui.e || ten(1) !== 'trước') sai.push(`savepoint: ${lui.e} · ${ten(1)}`);
        /* `tx` lồng dùng lại tên `sp_1`: cuộn đúng điểm lưu MỚI nhất, phần đã RELEASE trước đó còn nguyên. */
        const them = (id: number) => ghi('INSERT INTO zz_cha VALUES (?, ?)', id, `d${id}`);
        const long = (ids: number[], hong: boolean, giua?: () => void) => { try { dbMod.tx(() => { ids.forEach(them); giua?.(); if (hong) throw new Error('x'); }); } catch { /* savepoint */ } };
        const con = () => (moi.tep.prepare('SELECT group_concat(id) AS s FROM (SELECT id FROM zz_cha WHERE id >= 10 ORDER BY id)').get() as any).s;
        for (const [ca, mong, fn] of [
          ['hai điểm lưu cùng tên, cả hai còn chờ', '10,11,13', () => { long([10], false); them(11); long([12], true); them(13); }],
          ['điểm lưu trong hỏng, điểm lưu ngoài giữ', '20,22,23', () => { long([20], false, () => { long([21], true); them(22); }); them(23); }],
          ['điểm lưu trong giữ, điểm lưu ngoài hỏng', '30,33', () => { long([30], false); long([31], true, () => long([32], false)); them(33); }],
          ['điểm lưu thứ nhất đã gửi, thứ hai còn chờ', '40,41,43', () => { long([40], false, demCon); them(41); long([42], true); them(43); }],
          ['điểm lưu thứ nhất còn chờ, thứ hai đã gửi', '50,51,53', () => { long([50], false); them(51); long([52], true, demCon); them(53); }],
        ] as [string, string, () => void][]) {
          const r = await thu(fn);
          if (r.e || con() !== mong) sai.push(`${ca}: ${r.e} · còn ${con()}, mong ${mong}`);
          moi.tep.exec('DELETE FROM zz_cha WHERE id >= 10');
        }
        /* Đợt 28a: phần tự gửi hết (`guiHetGhi`) trong `tx` rồi hỏng, nơi gọi bỏ qua → chỉ phần đó cuộn, giao dịch vẫn lưu; câu hỏng nằm NGOÀI `tx` đó thì vẫn không COMMIT. */
        const thuPhan = (truoc: () => void) => thu(() => { truoc(); try { dbMod.tx(() => { them(71); them(1); dbMod.guiHetGhi(); }); } catch { /* bỏ qua phần hỏng */ } them(72); });
        const phan = await thuPhan(() => them(70));
        if (phan.e || con() !== '70,72') sai.push(`phần hỏng bỏ qua được: ${phan.e} · còn ${con()}, mong 70,72`);
        moi.tep.exec('DELETE FROM zz_cha WHERE id >= 10');
        const ngoai = await thuPhan(() => { them(70); them(2); });
        if (!ngoai.e || con() !== null) sai.push(`câu hỏng ngoài phần đó: ${ngoai.e} · còn ${con()}`);
        const haiNhe = await thu(() => { dbMod.ghiNhe('phụ 1', () => them(1)); dbMod.ghiNhe('phụ 2', () => them(60)); });
        if (haiNhe.e || con() !== '60') sai.push(`hai phần phụ khác nhau: ${haiNhe.e} · còn ${con()}`);
        moi.tep.exec('DELETE FROM zz_cha WHERE id >= 10');
        const xoa = await thu(() => { const n = demCon(); ghi('DELETE FROM zz_cha WHERE id = 2'); return [n, demCon()]; });
        if (xoa.e || JSON.stringify(xoa.v) !== '[2,1]') sai.push(`xoá cha: ${xoa.e} · ${JSON.stringify(xoa.v)}`);
      } finally { console.error = loi; }
      assert(!sai.length, sai.join('\n      '));
    });

    await checkAsync('GG-13 · phân công, chuyển lớp: luồng mất ở bất kì câu ghi nào giữa giao dịch → báo lỗi, KHÔNG ghi lẻ dòng nào; lưu lại thì được', async () => {
      const tr = await trangPc(), pc = tr.lop.map((l) => doiGv(tr, l.id)).filter((x) => x).at(-1)!;
      const h = moi.tep.prepare("SELECT student_id AS s, class_id AS c FROM enrollments WHERE status = 'active' AND class_id IN (SELECT value FROM json_each(?)) ORDER BY student_id DESC LIMIT 1").get(JSON.stringify(tr.lop.map((l) => l.id))) as any;
      const sai: string[] = [], loi = console.error, canh = console.warn;
      for (const [ten, url, body] of [['phân công', '/phan-cong/luu', { lop: [pc], hieuLuc: HOM_NAY }],
        ['chuyển lớp', `/students/${h.s}/transfer`, { toClassId: tr.lop.find((l) => l.id !== h.c)!.id, tuan: demoToday(), lyDo: 'đổi giờ' }]] as [string, string, unknown][]) {
        const mau = await goi(cu, HEAD, 'POST', url, body);
        const chuGhi = [...new Set(mau.cau.flatMap((c) => /^\s*((?:INSERT(?: OR \w+)? INTO|UPDATE|DELETE FROM) \w+)/.exec(c)?.[1] ?? []))].filter((c) => !/moc_he_thong|sessions/.test(c));
        const truoc = bang(moi.tep); let loiThat = 0;
        console.error = () => {}; console.warn = () => {};
        try {
          for (const chu of chuGhi) {
            await moi.gia.cheDo({ boLuongKhiThay: chu });
            const r = await goi(moi, HEAD, 'POST', url, body);
            await moi.gia.cheDo({});
            const doi = [...bang(moi.tep)].filter(([k, ds]) => ds.join('\n') !== truoc.get(k)!.join('\n')).map(([k]) => k);
            if (r.ma < 500 || doi.length) { sai.push(`${ten} · ${chu}: ${r.ma}, bảng đã đổi: ${doi.join(', ') || 'không'}`); if (doi.length) break; } else loiThat++;
          }
        } finally { console.error = loi; console.warn = canh; await moi.gia.cheDo({}); }
        const r = await goi(moi, HEAD, 'POST', url, body);
        if (mau.ma !== 200 || r.ma !== 200 || loiThat < 5) sai.push(`${ten}: bản cũ ${mau.ma}, lưu lại ${r.ma} ${r.than.slice(0, 120)}, ${loiThat} lần hỏng / ${chuGhi.length} câu`);
      }
      assert(!sai.length, sai.join('\n      '));
    });

    await checkAsync('GG-7 · khoá ghi đang bị giữ → lỗi bận như bản cũ, chưa ghi gì, hàm ghi không chạy', async () => {
      const giu = new Database(moi.duong);
      const thu = async (b: Ban) => { let chay = 0, e: any = null; try { await voi(b, () => chayTrongRequest('PUT', () => dbMod.ghiGop(() => dbMod.tx(() => { chay++; })))); } catch (x) { e = x; } return { chay, e: `${e?.status ?? e?.code} ${e?.message}` }; };
      const giuCu = new Database(cu.duong);
      giu.exec('BEGIN IMMEDIATE'); giuCu.exec('BEGIN IMMEDIATE');
      const [a, b] = [await thu(moi), await thu(cu)];
      giu.exec('ROLLBACK'); giuCu.exec('ROLLBACK'); giu.close(); giuCu.close();
      assert(a.chay === 0 && b.chay === 0 && a.e === b.e && !/undefined/.test(a.e), `${JSON.stringify(a)} | ${JSON.stringify(b)}`);
    });

    await checkAsync('GG-8 · mọi trigger ghi sang bảng khác đều có trong `BANG_TRIGGER_GHI` (kho câu đọc phải biết bảng nào vừa đổi)', async () => {
      const thieu: string[] = [];
      for (const { name, tbl_name: b, sql } of conn.prepare("SELECT name, tbl_name, sql FROM sqlite_master WHERE type = 'trigger'").all() as any[]) {
        const than = sql.slice(sql.search(/\bBEGIN\b/i));
        for (const m of than.matchAll(/\b(?:INSERT\s+(?:OR\s+\w+\s+)?INTO|UPDATE(?!\s+SET\b)(?:\s+OR\s+\w+)?|DELETE\s+FROM)\s+(\w+)/gi)) {
          const g = m[1].toLowerCase();
          if (g !== b.toLowerCase() && g !== 'moc_he_thong' && !BANG_TRIGGER_GHI[b.toLowerCase()]?.includes(g)) thieu.push(`${name}: ${b} → ${g}`);
        }
      }
      assert(!thieu.length, thieu.join('; '));
    });
  } finally {
    may.close();
    for (const b of [moi, cu]) { b.gia.dong(); b.tep.close(); try { fs.rmSync(b.thuMuc, { recursive: true, force: true }); } catch { /* Windows còn giữ tệp — run.ts dọn sau */ } }
  }
}
