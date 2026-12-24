/**
 * PHÉP KIỂM ĐỢT 28b, nửa đầu (N437). Việc 3: mọi lượt quét nền của một trang đi chung một câu nhận mốc và một lô câu đọc (`quetGop`).
 * Gọi API thật qua Turso giả, như prDot28a. Bản "cũ" của Việc 3 = gọi thẳng từng hàm quét theo thứ tự trước Đợt 28b, không gửi trước câu nào.
 */
import { moKhungGhiGop, type Ban, type KhungGhiGop } from './khungGhiGop.ts';
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot28b1Tests(t: YThucTestKit) {
  await quetMotLuot(t);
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
