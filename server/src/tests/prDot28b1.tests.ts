/**
 * PHÉP KIỂM ĐỢT 28b, nửa đầu (N437). Việc 3: mọi lượt quét nền của một trang đi chung một câu nhận mốc và một lô câu đọc (`quetGop`).
 * Gọi API thật qua Turso giả, như prDot28a. Bản "cũ" của Việc 3 = gọi thẳng từng hàm quét theo thứ tự trước Đợt 28b, không gửi trước câu nào.
 */
import { moKhungGhiGop, type Ban, type KhungGhiGop } from './khungGhiGop.ts';
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot28b1Tests(t: YThucTestKit) {
  await quetMotLuot(t);
  await hoanThanhGop(t);
  await congViecMotLuot(t);
}

async function quetMotLuot(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays } = t as any;
  const dbMod: any = await import('../db.ts');
  const ngu: any = await import('../platform/nguCanhRequest.ts');
  const moc: any = await import('../platform/mocHeThong.ts');
  const { createSession } = await import('../auth.ts');
  const { tuanChonDuoc } = await import('../../../shared/domain/index.ts');
  console.log('\nĐỢT 28b · Việc 3 · Quét nền đi một lượt (N437)');
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const im = async <T>(fn: () => T | Promise<T>): Promise<T> => { const [e, w] = [console.error, console.warn]; console.error = () => {}; console.warn = () => {}; try { return await fn(); } finally { console.error = e; console.warn = w; } };

  /* ---- `quetGop` gọi thẳng ---- */
  const KHOA = ['quet:lenh', 'quet:lop-trong', 'quet:yeu-cau', 'quet:doi-qua-han'];
  conn.prepare("INSERT OR IGNORE INTO moc_he_thong (khoa) VALUES ('quet:lop-trong')").run();   // dòng này chỉ có sau lượt quét ngày đầu tiên
  const chuaQuet = () => { conn.prepare("UPDATE moc_he_thong SET luc = NULL, ngay = NULL WHERE khoa LIKE 'quet:%'").run(); };
  const docMoc = () => Object.fromEntries((conn.prepare("SELECT khoa, luc, ngay FROM moc_he_thong WHERE khoa LIKE 'quet:%'").all() as any[]).map((r) => [r.khoa, r]));
  const trongMot = (fn: () => unknown) => ngu.chayTrongRequest('GET', () => { ngu.datMoc(moc.docMoc(JSON.stringify(Object.fromEntries(KHOA.map((k) => [k, [null, null, null]]))))); return fn(); });

  check('QN-1 · hai lượt mở cùng lúc (cùng thấy mốc cũ): mỗi mốc chỉ một lượt quét, đúng thứ tự; hỏi lại trong cùng lượt mở thì không quét nữa', () => {
    chuaQuet();
    const da: string[] = [];
    const viec = KHOA.map((khoa) => ({ khoa, chay: () => { da.push(khoa); } }));
    trongMot(() => { moc.quetGop(viec, TODAY); moc.quetGop(viec, TODAY); });
    trongMot(() => moc.quetGop(viec, TODAY));
    assert(da.join() === KHOA.join(), da.join());
  });

  check('QN-2 · một lượt quét lỗi: các lượt khác vẫn chạy và giữ mốc, chỉ mốc lỗi về trống để lần sau thử lại; lớp trống lỗi thì không làm hỏng trang', () => {
    for (const hong of KHOA) {
      chuaQuet();
      const da: string[] = [], log = console.error;
      let loi = '';
      console.error = () => {};
      try {
        trongMot(() => moc.quetGop(KHOA.map((khoa) => ({ khoa, chay: () => { if (khoa === hong) throw new Error('hỏng thử'); da.push(khoa); }, ...(khoa === 'quet:lop-trong' ? { nuotLoi: 'x' } : {}) })), TODAY));
      } catch (e: any) { loi = e.message; } finally { console.error = log; }
      const m = docMoc(), trong = KHOA.filter((k) => (k === 'quet:lop-trong' ? m[k].ngay === null : m[k].luc === null));
      assert(da.length === 3 && trong.join() === hong && loi === (hong === 'quet:lop-trong' ? '' : 'hỏng thử'), `${hong}: đã chạy ${da} · mốc trống ${trong} · lỗi "${loi}"`);
    }
  });

  check('QN-7 · request đã ghi rồi mới nhận lượt quét (cả lượt lỗi): dấu "đã ghi" còn nguyên, số nhớ theo lần ghi không trả bản cũ', () => {
    chuaQuet();
    const so = JSON.stringify({ 'so-viec': [1, null, null], 'quet:lenh': [null, null, null], 'quet:yeu-cau': [null, null, null] });
    const trong1 = (fn: () => unknown) => ngu.chayTrongRequest('GET', () => { ngu.datMoc(moc.docMoc(so)); return fn(); });
    const doc = (v: string) => moc.nhoTheoGhi('thu-28b-qn7', TODAY, () => v);
    trong1(() => doc('cũ'));
    const r = trong1(() => {
      const dau = ngu.coGhiTrongRequest();
      conn.prepare("UPDATE moc_he_thong SET so = so WHERE khoa = 'quet:lenh'").run();
      moc.quetGop([{ khoa: 'quet:lenh', chay: () => {} }], TODAY);
      const giua = ngu.coGhiTrongRequest();
      const log = console.error; console.error = () => {};
      try { moc.quetGop([{ khoa: 'quet:yeu-cau', chay: () => { throw new Error('hỏng thử'); }, nuotLoi: 'x' }], TODAY); } finally { console.error = log; }
      return [dau, giua, ngu.coGhiTrongRequest(), doc('mới')];
    }) as unknown[];
    assert(r.join() === 'false,true,true,mới', r.join(' · '));
  });

  const { viecXongCn } = await import('../phanTich/viecDaXong.ts');
  check('QN-8 · trong request ghi (đổi chủ Case, đổi TVV) sổ việc đã xong đọc mốc luật đúng một lần', () => {
    const goc = conn.prepare;
    let n = 0;
    conn.prepare = function (sql: string, ...a: unknown[]) { if (/key AS k, value AS v FROM demo_config WHERE key IN/.test(sql)) n++; return goc.call(this, sql, ...a); };
    try { ngu.chayTrongRequest('POST', () => viecXongCn({ cns: [1], khung: 'ft', tu: '2000-01-01', cuoi: '2100-12-31', homNay: TODAY })); } finally { conn.prepare = goc; }
    assert(n === 1, `${n} lần`);
  });

  /* ---- Mở trang thật ---- */
  const cn = mot("SELECT ur.user_id AS id, ur.branch_id AS cn FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'manager' AND ur.branch_id IS NOT NULL ORDER BY ur.id LIMIT 1") as { id: number; cn: number };
  const vai = (k: string) => mot('SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = ? ORDER BY ur.id LIMIT 1', k).id as number;
  const HEAD = createSession(cn.id), QT = createSession(vai('system_admin')), GV = createSession(vai('teacher')), CX = createSession(vai('cx')), TVV = createSession(vai('consultant'));

  /* Hẹn quay lại học: dùng đúng nút "Quay lại học" để hẹn. */
  const students: any = await import('../students/students.ts');
  const thv: any = await import('../students/trangThaiHv.ts');
  const emHen = mot(`SELECT s.id FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' JOIN classes c ON c.id = e.class_id AND c.is_fast_track = 1 AND c.status = 'active'
      WHERE s.status = 'active' AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop l WHERE l.student_id = s.id AND l.trang_thai = 'cho') ORDER BY s.id LIMIT 1`).id as number;
  students.setStudentStatus(P.admin, emHen, 'inactive', addDays(TODAY, -7), 'Đợt 28b');
  ngu.xoaNho();
  const tuanSau = tuanChonDuoc(TODAY)[1];
  thv.quayLaiHoc(P.admin, emHen, { cach: 'hoc_tiep', tuan: tuanSau });
  ngu.xoaNho();

  const k: KhungGhiGop = await moKhungGhiGop(t, 'dot28b1');
  const homNay = (b: Ban) => (b.tep.prepare("SELECT value AS v FROM demo_config WHERE key = 'demo_date'").get() as any).v as string;
  const datMoc = (b: Ban, luc: string | null, ngay = homNay(b)) => b.tep.prepare("UPDATE moc_he_thong SET luc = ?, ngay = ? WHERE khoa LIKE 'quet:%'").run(luc, ngay);
  const bayGio = () => new Date().toISOString();
  const haiBan = (sql: string, ...a: unknown[]) => { for (const b of [k.moi, k.cu]) b.tep.prepare(sql).run(...a); };
  const mo = (b: Ban, ai: string, url = '/my-work') => k.goi(b, { ai, method: 'GET', url });
  const laGhi = (c: string) => /^\s*(INSERT|UPDATE|DELETE|REPLACE|BEGIN|SAVEPOINT)/i.test(c) && !/^\s*UPDATE (moc_he_thong|sessions) /i.test(c);
  /** Đúng thứ tự trước Đợt 28b, từng hàm gọi thẳng trên tệp. */
  const quetRoi = async () => {
    const [lenh, bt, pc, han, xoa, gv, yc, vang] = await Promise.all([import('../classes/lenhChuyen.ts'), import('../loTrinh/buocTiep.ts'), import('../classes/phanCongGv.ts'), import('../cases/hanChuyenLop.ts'),
      import('../classes/xoaKetThucLop.ts'), import('../worklist/giaoViec.ts'), import('../duyet/yeuCau.ts'), import('../fasttrack/absence.ts')]) as any[];
    const ngay = homNay(k.cu);
    dbMod.datKetNoiChoPhepKiem(k.cu.tep);
    try {
      ngu.xoaNho();
      lenh.thiHanhLenhDenHan(ngay); bt.batDauHenDenHan(ngay); thv.chayHenQuayLai(ngay, 3); pc.quetDoiDenHan(ngay); han.banGiaoCaseCho();
      xoa.dongLopTrong(ngay); gv.donTheoDoiCu(ngay); gv.dongKhungHetViec();
      yc.quetYeuCau(ngay);
      vang.sweepExpiredMoves(); gv.dongXuLyHetDot(ngay);
    } finally { dbMod.datKetNoiChoPhepKiem(conn); ngu.xoaNho(); }
  };

  try {
    await checkAsync('QN-3 · không có gì tới hạn: mở Công việc đúng lượt quét chỉ thêm một câu nhận mốc và một lô câu đọc (3 kết nối song song), không câu ghi nào khác', async () => {
      const sai: string[] = [];
      for (const [ten, ai] of [['Head', HEAD], ['QT', QT], ['GV', GV], ['CX', CX], ['TVV', TVV]] as const) {
        datMoc(k.moi, bayGio()); await mo(k.moi, ai);
        await im(async () => { datMoc(k.moi, null, '2000-01-01'); await mo(k.moi, ai); });   // dọn việc tới hạn sẵn có của dữ liệu mẫu
        datMoc(k.moi, bayGio()); const am = await mo(k.moi, ai);
        datMoc(k.moi, null); const quet = await mo(k.moi, ai);
        const ghi = quet.cau.filter(laGhi), nhan = quet.cau.filter((c) => /^\s*UPDATE moc_he_thong SET luc = \?, ngay = \?/.test(c)).length;
        if (quet.ma !== 200 || quet.than !== am.than) sai.push(`${ten}: ${quet.ma}, nội dung khác lượt không quét`);
        if (ghi.length || nhan !== 1) sai.push(`${ten}: ${nhan} câu nhận mốc, câu ghi: ${ghi.map((c) => c.slice(0, 60))}`);
        if (quet.luot > am.luot + 6) sai.push(`${ten}: ${am.luot} → ${quet.luot} lượt\n${k.vet(quet)}`);
      }
      assert(!sai.length, sai.join('\n      '));
    });

    /* Từ đây hai bản đi song song: "mới" mở Công việc, "cũ" gọi từng hàm quét. Đưa bản cũ về cùng dữ liệu trước. */
    await im(quetRoi);
    const lech0 = k.khacBang().filter((x) => !/^(moc_he_thong|sessions|sqlite_sequence)/.test(x));
    const canCo: [string, () => void, string][] = [
      ['hẹn bắt đầu', () => {
        const c = k.moi.tep.prepare("SELECT lc.id FROM learning_cycles lc JOIN students s ON s.id = lc.student_id AND s.status = 'active' WHERE lc.buoc_tiep IS NULL ORDER BY lc.id LIMIT 1").get() as any;
        haiBan("UPDATE learning_cycles SET buoc_tiep = 'hoc_tiep', buoc_tiep_hen = ?, buoc_tiep_luc = ?, buoc_tiep_boi = ?, buoc_tiep_json = '{\"vao\":{}}' WHERE id = ?", TODAY, `${TODAY}T01:00:00.000Z`, P.admin.userId, c.id);
      }, 'SELECT COUNT(*) AS n FROM learning_cycles WHERE buoc_tiep_hen IS NOT NULL'],
      ['lịch đổi GV', () => {
        const c = k.moi.tep.prepare("SELECT ta.class_id AS lop, ta.user_id AS cu, (SELECT x.user_id FROM teacher_assignments x WHERE x.user_id <> ta.user_id AND x.status = 'active' ORDER BY x.user_id LIMIT 1) AS moi FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id AND c.status = 'active' WHERE ta.is_core = 1 AND ta.status = 'active' ORDER BY ta.class_id LIMIT 1").get() as any;
        haiBan("INSERT INTO doi_phan_cong (class_id, khoa, nguoi_cu, nguoi_moi, hieu_luc, trang_thai, tao_boi, tao_luc) VALUES (?, 'gvcn', ?, ?, ?, 'cho', ?, ?)", c.lop, c.cu, c.moi, TODAY, P.admin.userId, `${TODAY}T01:00:00.000Z`);
      }, "SELECT COUNT(*) AS n FROM doi_phan_cong WHERE trang_thai = 'cho' AND thu_ngay IS NULL"],
      ['đợt vi phạm hết', () => {
        const s = k.moi.tep.prepare("SELECT id FROM students s WHERE status = 'active' AND NOT EXISTS (SELECT 1 FROM violations d WHERE d.student_id = s.id) ORDER BY id LIMIT 1").get() as any;
        haiBan("INSERT INTO viec_xu_ly (id, student_id, trang_thai, phu_trach_id, tao_luc) VALUES (?, ?, 'mo', ?, ?)", s.id, s.id, P.admin.userId, `${TODAY}T01:00:00.000Z`);
      }, "SELECT COUNT(*) AS n FROM viec_xu_ly WHERE trang_thai = 'mo'"],
      ['lớp trống', () => {
        const c = k.moi.tep.prepare("SELECT id FROM classes c WHERE status = 'active' AND is_fast_track = 1 AND EXISTS (SELECT 1 FROM enrollments e WHERE e.class_id = c.id AND e.status = 'active') AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop l WHERE l.trang_thai = 'cho' AND l.lop_dich_id = c.id) ORDER BY id DESC LIMIT 1").get() as any;
        haiBan("UPDATE enrollments SET status = 'transferred', ended_at = ? WHERE class_id = ?", addDays(TODAY, -40), c.id);
      }, "SELECT COUNT(*) AS n FROM classes WHERE status = 'finished'"],
    ];
    /** Một lượt quét ở cả hai bản rồi so mọi bảng; trả các chỗ khác. */
    const soLuot = async (ten: string): Promise<string[]> => {
      datMoc(k.moi, null, '2000-01-01');
      const r = await im(async () => { const x = await mo(k.moi, HEAD); await quetRoi(); return x; });
      const lech = k.khacBang().filter((x) => !/^(moc_he_thong|sessions|sqlite_sequence)/.test(x));
      const [a, b] = await im(async () => { datMoc(k.moi, bayGio()); datMoc(k.cu, bayGio()); return [await mo(k.moi, HEAD), await mo(k.cu, HEAD)]; });
      return [...(r.ma === 200 ? [] : [`${ten}: ${r.ma} ${r.than.slice(0, 160)}`]), ...lech.map((x) => `${ten} · ${x}`), ...(a.than.replace(/\d{4}-\d\d-\d\dT[\d:.]+Z/g, 'T') === b.than.replace(/\d{4}-\d\d-\d\dT[\d:.]+Z/g, 'T') ? [] : [`${ten}: Công việc của Head khác nhau`])];
    };

    await checkAsync('QN-4 · từng loại việc tới hạn (hẹn bắt đầu, lịch đổi GV, đợt vi phạm hết, lớp trống): mở Công việc cho dữ liệu y như gọi từng lượt quét rời', async () => {
      const sai = [...lech0];
      for (const [ten, dung, dem] of canCo) {
        const n = () => (k.moi.tep.prepare(dem).get() as any).n as number;
        const truoc = n(); dung(); const dat = n();
        sai.push(...await soLuot(ten));
        if (ten === 'lớp trống' ? n() <= truoc : n() >= dat) sai.push(`${ten}: lượt quét không làm việc này (${truoc} → ${dat} → ${n()})`);
      }
      assert(!sai.length, sai.join('\n      '));
    });

    await checkAsync('QN-5 · tới thứ Hai tuần sau (lệnh chuyển lớp, hẹn quay lại học) rồi mọi thẻ chờ duyệt và lịch xin dời cùng quá hạn: dữ liệu y như gọi từng lượt quét rời', async () => {
      const sai: string[] = [];
      const dem = (sql: string) => (k.moi.tep.prepare(sql).get() as any).n as number;
      const LENH = "SELECT COUNT(*) AS n FROM lenh_chuyen_lop WHERE trang_thai = 'cho'", HEN = 'SELECT COUNT(*) AS n FROM students WHERE hen_quay_lai_tuan IS NOT NULL',
        THE = "SELECT COUNT(*) AS n FROM yeu_cau_duyet WHERE trang_thai = 'cho'", DOI = "SELECT COUNT(*) AS n FROM skill_move_requests WHERE status = 'pending'";
      const truoc = [LENH, HEN, THE, DOI].map(dem);
      haiBan("UPDATE demo_config SET value = ? WHERE key = 'demo_date'", tuanSau);
      sai.push(...await soLuot('thứ Hai'));
      const giua = [LENH, HEN, THE, DOI].map(dem);
      haiBan("UPDATE demo_config SET value = ? WHERE key = 'demo_date'", addDays(tuanSau, 63));
      sai.push(...await soLuot('quá hạn hết'));
      const sau = [LENH, HEN, THE, DOI].map(dem);
      if (!(giua[0] < truoc[0] && giua[1] < truoc[1] && sau[2] < truoc[2] && truoc[3] > 0 && sau[3] === 0)) sai.push(`chưa đủ tình huống (lệnh, hẹn quay lại, thẻ, xin dời): ${truoc} → ${giua} → ${sau}`);
      assert(!sai.length, sai.join('\n      '));
    });

    await checkAsync('QN-6 · sang ngày mới: lượt mở đầu quét ngay cả bốn mốc dù vừa quét xong; lượt sau không quét nữa', async () => {
      datMoc(k.moi, bayGio(), addDays(homNay(k.moi), -1));
      const nhan = (c: string[]) => c.filter((x) => /^\s*UPDATE moc_he_thong SET luc = \?, ngay = \?/.test(x)).length;
      const [a, b] = await im(async () => [await mo(k.moi, HEAD), await mo(k.moi, HEAD)]);
      const m = (k.moi.tep.prepare("SELECT khoa FROM moc_he_thong WHERE khoa LIKE 'quet:%' AND ngay = ?").all(homNay(k.moi)) as any[]).length;
      assert(nhan(a.cau) === 1 && nhan(b.cau) === 0 && m === 4, `${nhan(a.cau)} · ${nhan(b.cau)} · ${m} mốc sang ngày`);
    });
  } finally { k.dong(); }
}

/** Việc 4: nút Hoàn thành và ba khối chữ của năm loại việc liên phòng ban, so với bản `GHI_GOP=0`. */
async function hoanThanhGop(t: YThucTestKit) {
  const { checkAsync, assert, conn, P } = t as any;
  const { createSession } = await import('../auth.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const thSvc: any = await import('../yThuc/tinhHinh.ts');
  console.log('\nĐỢT 28b · Việc 4 · Hoàn thành và ba khối chữ gửi gộp (N437)');
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const ids = (sql: string) => (conn.prepare(sql).all() as any[]).map((r) => r.id as number);
  const QT = createSession(P.admin.userId);
  const cn = mot("SELECT ur.user_id AS id, ur.branch_id AS cn FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'manager' AND ur.branch_id IS NOT NULL ORDER BY ur.id LIMIT 1");
  const HEAD = createSession(cn.id);
  /* Một câu TVV hỏi GVCN (dữ liệu mẫu không có). */
  const em = mot("SELECT s.id, s.consultant_user_id AS tvv FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' JOIN classes c ON c.id = e.class_id AND c.status = 'active' WHERE s.status = 'active' AND s.consultant_user_id IS NOT NULL ORDER BY s.id LIMIT 1");
  xoaNho();
  const hoi = thSvc.guiTinhHinh(loadPrincipal(em.tvv), { chieu: 'tvv_gvcn', studentIds: [em.id], noiDung: 'HV học trên lớp thế nào?' }).ids as number[];
  xoaNho();
  const VIEC: [string, number[]][] = [
    ['bao_ph', ids(`SELECT id FROM (SELECT v.id, ROW_NUMBER() OVER (PARTITION BY v.phoi_hop_id IS NULL, v.lenh_chuyen_id IS NULL, v.nhac_nho_id IS NULL ORDER BY v.id) AS n FROM viec_bao_ph v
        JOIN students s ON s.id = v.student_id WHERE v.trang_thai = 'mo' AND s.archived_at IS NULL) WHERE n <= 2 ORDER BY id`)],
    ['phoi_hop', ids(`SELECT id FROM (SELECT x.id, ROW_NUMBER() OVER (PARTITION BY x.kind ORDER BY x.id) AS n FROM sos_coordination_actions x JOIN students s ON s.id = x.student_id
        WHERE x.status = 'pending' AND s.archived_at IS NULL AND x.kind NOT IN ('talk_family', 'bao_ph_tvv')) WHERE n <= 2 ORDER BY id`)],
    ['meeting', ids("SELECT id FROM (SELECT id, ROW_NUMBER() OVER (PARTITION BY phan ORDER BY id) AS n FROM meeting_phan WHERE trang_thai = 'mo') WHERE n <= 2 ORDER BY id")],
    ['tinh_hinh', hoi],
    ['nhan_tin', ids("SELECT id FROM viec_nhan_tin WHERE trang_thai = 'mo' ORDER BY id LIMIT 2")],
  ];
  const k = await moKhungGhiGop(t, 'dot28b1-ht');
  const CHU = 'Đã trao đổi 15 phút, HV hứa nộp bài đúng hạn và học thêm từ vựng.';
  try {
    await checkAsync('HT-1 · năm loại việc: ghi Kết quả, Hoàn thành, bấm đôi, Mở lại, sửa chữ, Hoàn tác nhanh cho câu trả lời và dữ liệu y như cũ', async () => {
      const luot = new Map<string, string[]>(), cao: Record<string, number> = {}, cau = [0, 0], nhieu: string[] = [];
      const kq = await k.chayDoi(async (lam) => {
        for (const [loai, ds] of VIEC) for (const [i, id] of ds.entries()) {
          const ai = i % 2 ? HEAD : QT;
          const gui = async (ten: string, duong: 'chu' | 'hoan-thanh', body: object) => {
            const [a, b] = await lam({ ai, method: duong === 'chu' ? 'PUT' : 'POST', url: `/giao-viec/${loai}/${id}/${duong}`, body });
            cau[0] += a.cau.length; cau[1] += b.cau.length;
            if (a.ma === 200) cao[loai] = Math.max(cao[loai] ?? 0, a.luot);
            if (a.luot > b.luot) nhieu.push(`${loai} ${id} ${ten}: ${b.luot} → ${a.luot}`);
            const key = `${loai} · ${ten}`; luot.set(key, [...(luot.get(key) ?? []), `${b.ma === 200 ? '' : `(${b.ma}) `}${b.luot}→${a.luot}`]);
            if (process.env.VET?.split(',').includes(loai) && !i) console.log(`--- ${key} ${a.ma} ${a.luot}\n${k.vet(a)}`);
          };
          await gui('thiếu chữ', 'hoan-thanh', { xong: true });
          await gui('trả về', 'hoan-thanh', { xong: false });
          await gui('ghi KQ', 'chu', { khoi: 'ket_qua', noiDung: CHU, noiDungCu: null });
          await gui('chữ cũ lệch', 'chu', { khoi: 'ket_qua', noiDung: 'x', noiDungCu: 'khác' });
          await gui('xong', 'hoan-thanh', { xong: true });
          await gui('bấm đôi', 'hoan-thanh', { xong: true });
          await gui('sửa KQ khi xong', 'chu', { khoi: 'ket_qua', noiDung: `${CHU} Thêm.`, noiDungCu: CHU });
          await gui('mở lại nhanh', 'hoan-thanh', { xong: false, nhanh: true });
          await gui('xong lần 2', 'hoan-thanh', { xong: true });
          await gui('mở lại', 'hoan-thanh', { xong: false });
          await gui('xong nhanh', 'hoan-thanh', { xong: true, nhanh: true });
          await gui('mở lại 2', 'hoan-thanh', { xong: false });
          await gui('mô tả', 'chu', { khoi: 'mo_ta', noiDung: 'Gọi trước 18 giờ.', noiDungCu: null });
          await gui('mô tả chính', 'chu', { khoi: 'mo_ta_chinh', noiDung: 'Theo sát HV tuần này.', noiDungCu: null });
          await gui('xoá KQ', 'chu', { khoi: 'ket_qua', noiDung: '', noiDungCu: `${CHU} Thêm.` });
        }
      });
      if (process.env.VET) for (const [k2, v] of luot) console.log(`      ${k2}: ${v.join('  ')}`);
      console.log(`      lượt cao nhất ${JSON.stringify(cao)} · số câu cả chuỗi ${cau[1]} → ${cau[0]}`);
      /* Đợt 39d: tinh_hinh 26 → 28 (tin Có kết quả tới người theo dõi mặc định), nhan_tin 20 → 22 (tin tới người theo dõi việc chính): các câu đọc nối nhau. */
      const TRAN: Record<string, number> = { bao_ph: 39, phoi_hop: 36, meeting: 32, tinh_hinh: 33, nhan_tin: 22 };   // Đợt 79a: tinh_hinh 32 → 33 (Mở lại chụp việc báo PH sắp gỡ để Hoàn tác trả nguyên) · Đợt 71l: bao_ph 38 → 39 (chỉ việc của quyết định chuyển lớp: một câu tìm quyết định đang chờ để tính lại việc "Báo lại") · Đợt 42e: tinh_hinh 28 → 32 (trả lời sinh việc báo PH, mở lại gỡ việc đó)
      const vuot = [...Object.entries(cao).filter(([l, n]) => n > TRAN[l]).map(([l, n]) => `${l}: ${n} lượt > ${TRAN[l]}`), ...nhieu, ...(cau[0] > cau[1] * 1.1 ? [`số câu ${cau[1]} → ${cau[0]}, quá 10 %`] : [])];
      assert(!vuot.length, vuot.join('\n      '));
      assert(!kq.sai.length && VIEC.every(([, ds]) => ds.length), `${JSON.stringify(kq.ma)} ${JSON.stringify(VIEC)}\n      ${kq.sai.join('\n      ')}`);
    });

    /* Mỗi loại ba việc còn mở chưa dùng ở HT-1, đã có Kết quả trên cả hai bản. */
    const BANG = { bao_ph: ['viec_bao_ph', 'trang_thai', 'mo', 'phoi_hop_id IS NOT NULL'], phoi_hop: ['sos_coordination_actions', 'status', 'pending', "kind NOT IN ('talk_family', 'bao_ph_tvv')"], meeting: ['meeting_phan', 'trang_thai', 'mo', "phan = 'ket_qua'"] } as const;
    type L = keyof typeof BANG;
    const conMo = (loai: L, n: number): number[] => (k.moi.tep.prepare(`SELECT id FROM ${BANG[loai][0]} WHERE ${BANG[loai][1]} = '${BANG[loai][2]}' AND ${BANG[loai][3]} AND id NOT IN (SELECT value FROM json_each(?)) ORDER BY id LIMIT ?`)
      .all(JSON.stringify(VIEC.find(([l]) => l === loai)![1]), n) as any[]).map((r) => r.id);
    const bam = (loai: L, id: number, xong: boolean) => ({ ai: QT, method: 'POST', url: `/giao-viec/${loai}/${id}/hoan-thanh`, body: { xong } });
    const chu = (loai: L, id: number, noiDung: string, cu: string | null) => ({ ai: QT, method: 'PUT', url: `/giao-viec/${loai}/${id}/chu`, body: { khoi: 'ket_qua', noiDung, noiDungCu: cu } });
    const LOAI = Object.keys(BANG) as L[], TT = (loai: L, id: number) => (k.moi.tep.prepare(`SELECT ${BANG[loai][1]} AS t FROM ${BANG[loai][0]} WHERE id = ?`).get(id) as any).t as string;

    await checkAsync('HT-2 · người khác vừa đổi việc đúng lúc bấm Hoàn thành / Mở lại: câu trả lời và dữ liệu y như cũ, không đè', async () => {
      const sai: string[] = [];
      for (const loai of LOAI) {
        const [b, cot, mo] = BANG[loai], [id] = conMo(loai, 1), gio = loai === 'phoi_hop' ? 'updated_at' : loai === 'meeting' ? 'xong_luc' : 'bo_luc', xong = loai === 'phoi_hop' ? 'done' : 'xong';
        for (const [ten, g, sql, sau, ma] of [
          ['xong', bam(loai, id, true), `UPDATE ${b} SET ${cot} = '${xong}', ${gio} = '2099-01-01T00:00:00.000Z' WHERE id = ?`, xong, loai === 'bao_ph' ? 200 : 409],
          ['mở lại', bam(loai, id, false), `UPDATE ${b} SET ${cot} = '${mo}' WHERE id = ?`, mo, loai === 'bao_ph' ? 200 : 409]] as const) {
          let hai: any[] = [];
          const r = await k.chayDoi(async (lam) => {
            if (ten === 'xong') await lam(chu(loai, id, CHU, null));
            const chen = await k.chenTruocBegin(sql, [id], async () => { hai = await lam(g); });
            if (chen.some((n) => !n)) sai.push(`${loai} ${ten}: chưa chen được (${chen})`);
          });
          if (r.sai.length || hai[0].ma !== ma || TT(loai, id) !== sau) sai.push(`${loai} ${id} ${ten}: ${hai[0].ma} ${hai[0].than.slice(0, 120)} · ${TT(loai, id)}\n      ${r.sai.join('\n      ')}`);
        }
      }
      assert(!sai.length, sai.join('\n      '));
    });

    await checkAsync('HT-3 · mất kết nối ở từng câu ghi (Kết quả, Hoàn thành, Mở lại): báo lỗi và không lưu dở, bấm lại được, dữ liệu như bản cũ', async () => {
      const sai: string[] = [], hong: number[] = [];
      for (const loai of LOAI) {
        const id = conMo(loai, 2)[1];
        for (const [ten, g] of [['chữ', chu(loai, id, CHU, null)], ['xong', bam(loai, id, true)], ['mở lại', bam(loai, id, false)]] as const) {
          const r = await k.matLuong(g);
          hong.push(r.hong);
          if (r.sai.length || !r.hong) sai.push(`${loai} ${id} ${ten} (hỏng ${r.hong}): ${r.sai.join('\n      ')}`);
        }
      }
      console.log(`      số lần làm hỏng: ${hong.join(' ')}`);
      assert(!sai.length, sai.join('\n      '));
    });

    await checkAsync('HT-4 · câu ghi nhật ký hỏng: báo lỗi như cũ, không dòng nào đổi; hết hỏng thì bấm lại được', async () => {
      const sai: string[] = [], haiBan = (sql: string) => { for (const b of [k.moi, k.cu]) b.tep.prepare(sql).run(); };
      for (const loai of LOAI) {
        const id = conMo(loai, 3)[2];
        const r = await k.chayDoi(async (lam) => {
          await lam(chu(loai, id, CHU, null));
          for (const xong of [true, false]) {
            const truoc = k.bang(k.moi), loi = console.error;
            haiBan("CREATE TRIGGER zz_hong BEFORE INSERT ON audit_logs BEGIN SELECT RAISE(ABORT, 'hỏng thử'); END");
            console.error = () => {};
            try {
              const [a] = await lam(bam(loai, id, xong));
              const doi = [...k.bang(k.moi)].filter(([t, ds]) => ds.join('\n') !== truoc.get(t)!.join('\n')).map(([t]) => t);
              if (a.ma < 400 || doi.length) sai.push(`${loai} ${id} ${xong}: ${a.ma}, bảng đã đổi: ${doi.join(', ')}`);
            } finally { console.error = loi; haiBan('DROP TRIGGER zz_hong'); }
            const [b] = await lam(bam(loai, id, xong));
            if (b.ma !== 200) sai.push(`${loai} ${id} ${xong} bấm lại: ${b.ma} ${b.than.slice(0, 160)}`);
          }
        });
        sai.push(...r.sai);
      }
      assert(!sai.length, sai.join('\n      '));
    });

    await checkAsync('HT-5 · Trao đổi với PH, trang cũ còn gửi `cung` (N572 bỏ): chỉ đúng việc đang bấm xong, mở lại; việc khác không đổi', async () => {
      const id = (k.moi.tep.prepare("SELECT id FROM viec_bao_ph WHERE trang_thai = 'mo' AND measure_id IS NOT NULL AND phoi_hop_id IS NULL AND tinh_hinh_id IS NULL ORDER BY id LIMIT 1").get() as any).id as number, cot = (k.moi.tep.prepare("SELECT name FROM pragma_table_info('viec_bao_ph') WHERE name != 'id'").all() as any[]).map((r) => r.name).join(', ');
      const cung = [0, 1].map(() => [k.moi, k.cu].map((b) => Number(b.tep.prepare(`INSERT INTO viec_bao_ph (${cot}) SELECT ${cot.replace(/\bmeasure_id\b/, 'NULL').replace('bao_lai_cua', 'measure_id')} FROM viec_bao_ph WHERE id = ?`).run(id).lastInsertRowid))[0]);
      const khac = (k.moi.tep.prepare("SELECT id FROM viec_bao_ph WHERE trang_thai = 'mo' AND student_id != (SELECT student_id FROM viec_bao_ph WHERE id = ?) LIMIT 1").get(id) as any).id;
      const ma: number[] = [];
      const r = await k.chayDoi(async (lam) => {
        const dang = k.moi.tep.prepare("SELECT noi_dung AS n FROM viec_ket_qua WHERE loai = 'bao_ph' AND ref_id = ?").get(id) as any;
        if (!dang?.n) await lam(chu('bao_ph', id, CHU, null));
        for (const [xong, c] of [[true, [khac]], [true, cung], [false, cung]] as const) { const [a] = await lam({ ...bam('bao_ph', id, xong), body: { xong, cung: c } }); ma.push(a.ma); }
      });
      const tt = k.moi.tep.prepare(`SELECT group_concat(DISTINCT trang_thai) AS t FROM viec_bao_ph WHERE id IN (${[id, khac, ...cung].join()})`).get() as any;
      assert(!r.sai.length && ma.join() === '200,200,200' && tt.t === 'mo', `${tt.t} ${ma} ${[id, ...cung]}\n      ${r.sai.join('\n      ')}`);
    });
  } finally { k.dong(); }
}

/** Việc 5a: Công việc, Đã hoàn thành, Học viên theo vai, việc của một lớp khi bộ nhớ máy chủ còn trống. "Cũ" = mở thẳng tệp: `docTruoc` không gửi gì, mỗi câu đọc tại chỗ. */
async function congViecMotLuot(t: YThucTestKit) {
  const { checkAsync, assert, conn } = t as any;
  const { createSession } = await import('../auth.ts');
  const { nhoTienTrinh, cungKhuon }: any = await import('../platform/nhoCau.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nĐỢT 28b · Việc 5a · Bốn đường Công việc đọc theo lô (N437)');
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const vai = (k: string) => createSession(mot("SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id WHERE r.key = ? AND ur.status = 'active' AND u.status = 'active' ORDER BY ur.user_id LIMIT 1", k).id);
  const V: Record<string, string> = { QL: vai('manager'), QT: vai('system_admin'), GV: vai('teacher'), TVV: vai('consultant'), CX: vai('cx'), Admin: vai('office_admin'),
    GVCN: createSession(mot('SELECT user_id AS id FROM teacher_assignments WHERE is_core = 1 GROUP BY user_id ORDER BY COUNT(*) DESC, user_id LIMIT 1').id) };
  const lop = mot("SELECT id FROM classes WHERE code = 'MB FT 101'").id as number;
  /** Trần lượt mạng lúc bộ nhớ trống = đo + 2. */
  const DUONG: Record<string, [string, Record<string, number>][]> = {
    /* Đợt 55c (N524): CX toàn hệ thống nay giữ việc Kết quả họp của bộ mẫu (trước Head giữ) → đọc thêm phần họp: 20 và 15 lượt. Giao việc đó lại cho Head thì vẫn trong trần cũ. */
    '5a-1 · Công việc': [
      ['/my-work', { QL: 19, QT: 12, GV: 21, GVCN: 16, TVV: 7, CX: 6, Admin: 6 }],
      ['/my-work?nguoi=tat-ca', { QL: 19, QT: 20, CX: 17, Admin: 5 }],
      ['/my-work?nguoi=tat-ca&cuaToi=0', { QL: 24, QT: 24, CX: 22, Admin: 5 }],
    ],
    '5a-2 · Đã hoàn thành và Lưu trữ': [
      ['/my-work/da-xong', { QL: 13, QT: 14, GV: 13, GVCN: 13, TVV: 10, CX: 13, Admin: 10 }],
      ['/my-work/da-xong?nguoi=tat-ca', { QL: 16, QT: 17, CX: 16 }],
      ['/my-work/da-xong?nguoi=gv', { QL: 17, QT: 17 }],
      ['/my-work/da-xong?cu=1', { QL: 12, GVCN: 12, TVV: 10 }],
      ['/my-work/da-xong?q=ng', { GVCN: 14 }],
    ],
    '5a-3 · Học viên theo vai': [['/hoc-vien-lop/theo-vai', { TVV: 13, CX: 13 }], ['/hoc-vien-lop/theo-vai?theoTrang=1', { TVV: 14, CX: 14 }]],
    /* Đợt 41c: GVCN (GV ở đây cũng chủ nhiệm lớp này) thấy việc cả lớp như QL + một lượt tính lại quyền làm thay; CX có việc của lớp (trước không dựng): ba lô `nhomLop` ở `myWork`, trước lô là 27. */
    '5a-4 · Việc của một lớp': [[`/classes/${lop}/viec-theo-em`, { QL: 18, QT: 18, GV: 19, GVCN: 19, CX: 17 }], [`/classes/${lop}/viec-theo-em?chi=toi`, { QL: 18, GVCN: 19, CX: 17 }]],
  };
  const k = await moKhungGhiGop(t, 'dot28b1-5a');
  const thang = { ...k.moi, c: k.moi.tep };
  const lanh = async (b: Ban, ai: string, url: string) => { nhoTienTrinh.clear(); cungKhuon.clear(); xoaNho(); return k.goi(b, { ai, method: 'GET', url }); };
  try {
    for (const [ten, ds] of Object.entries(DUONG)) {
      await checkAsync(`${ten}: từng vai thấy y như đọc từng câu, số lượt mạng không quá trần`, async () => {
        const sai: string[] = [];
        for (const [url, tran] of ds) for (const [v, n] of Object.entries(tran)) {
          const moi = await lanh(k.moi, V[v], url), cu = await lanh(thang, V[v], url);
          if (moi.ma !== 200 || cu.ma !== 200 || moi.than !== cu.than) sai.push(`${v} ${url}: ${moi.ma} | ${cu.ma}, nội dung ${moi.than === cu.than ? 'giống' : 'khác'}`);
          if (moi.luot > n) sai.push(`${v} ${url}: ${moi.luot} lượt / ${moi.cau.length} câu, trần ${n}${process.env.VET ? `\n${k.vet(moi)}` : ''}`);
        }
        assert(!sai.length, sai.join('\n      '));
      });
    }
  } finally { k.dong(); }
}
