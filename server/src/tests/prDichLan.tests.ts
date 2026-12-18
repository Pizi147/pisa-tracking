/**
 * PHÉP KIỂM DICH-LAN (chủ SP 03/12): bản dịch không được lẫn chữ của hệ chữ thứ ba ("whether" → "سواء"). `fetch` GIẢ — không gọi mạng thật.
 *   LAN-1 lanHeChu · LAN-2 dịch một đoạn: lẫn → gọi lại một lần (dặn chặt, không temperature) · LAN-3 vẫn lẫn → 502, không nhớ
 *   LAN-4 dịch lô: vẫn lẫn → bản gốc, không nhớ · LAN-5 gốc có chữ Hàn → giữ được · LAN-6 prompt dặn chỉ ngôn ngữ đích · LAN-7 migrate dọn bản nhớ hỏng
 */
export async function runPrDichLanTests(t: any) {
  const { check, checkAsync, assert, conn, P } = t;
  const svc: any = await import('../dich/dich.ts');
  const { migratePrDichLan }: any = await import('../migrate/prDichLan.ts');
  console.log('\nDICH-LAN (không lẫn hệ chữ khác)');

  check('LAN-1 · lanHeChu: chữ Ả Rập / Hán / Kirin không có trong gốc → lẫn; Latin có dấu, số, emoji, chữ hệ khác có sẵn trong gốc → không', () => {
    const goc = 'whether in person or via Google Classroom';
    assert(svc.lanHeChu(goc, 'سواء trực tiếp hay qua Google Classroom'), 'Ả Rập');
    assert(svc.lanHeChu(goc, 'trực tiếp 或 qua Google Classroom') && svc.lanHeChu(goc, 'или trực tiếp'), 'Hán / Kirin');
    assert(!svc.lanHeChu(goc, 'Dù trực tiếp hay qua Google Classroom (6.5, 24/30) 👍 — “đạt” [[P1]]'), 'Latin có dấu + ký hiệu');
    assert(!svc.lanHeChu('Bạn 지민 nói tốt', 'Classmate 민지 speaks well'), 'gốc có chữ Hàn → chữ Hàn khác vẫn được');
    assert(svc.lanHeChu('Bạn 지민 nói tốt', 'Classmate 지민 سواء'), 'gốc có Hàn không cho phép Ả Rập');
  });

  const env0 = { ...process.env };
  const KHOA_ENV = ['OPENAI_API_KEY', 'DICH_TAT', 'DICH_GIA', 'DICH_TRAN_NGAY', 'DICH_TRAN_NGUOI', 'DICH_MODEL'];
  for (const k of KHOA_ENV) delete process.env[k];
  process.env.OPENAI_API_KEY = 'sk-test-KHOA-BI-MAT';
  const gui: any[] = [];
  const traChu = (s: string) => new Response(JSON.stringify({ choices: [{ message: { content: s } }] }), { status: 200 });
  let traVe: (than: any, lan: number) => Response = () => traChu('');
  svc.datFetchDich(async (_u: string, init: any) => { const than = JSON.parse(init.body); gui.push(than); return traVe(than, gui.length); });
  const caseId = (conn.prepare('SELECT id FROM sos_cases ORDER BY id LIMIT 1').get() as any).id as number;
  const sum0 = (conn.prepare('SELECT summary FROM sos_cases WHERE id = ?').get(caseId) as any).summary;
  const demNho = () => (conn.prepare('SELECT COUNT(*) AS n FROM ban_dich').get() as any).n as number;
  const loiCua = async (f: () => Promise<unknown>) => { try { await f(); return null; } catch (e: any) { return e; } };
  const warn0 = console.warn;
  console.warn = () => {};
  try {
    conn.exec('DELETE FROM ban_dich; DELETE FROM dich_luot;');
    const yc = { bang: 'sos_cases', id: caseId, cot: 'summary', den: 'vi' };
    const datMoTa = (s: string) => conn.prepare('UPDATE sos_cases SET summary = ? WHERE id = ?').run(s, caseId);

    await checkAsync('LAN-2 · dịch một đoạn: lần đầu lẫn Ả Rập → gọi lại MỘT lần (dặn chặt, KHÔNG gửi temperature) → nhận bản sạch, nhớ bản sạch', async () => {
      datMoTa('The student did not submit any homework, whether in person or via Google Classroom.');
      gui.length = 0;
      traVe = (_t, lan) => traChu(lan === 1 ? 'HV không nộp bài, سواء trực tiếp hay qua Google Classroom.' : 'HV không nộp bài, dù trực tiếp hay qua Google Classroom.');
      const r = await svc.dich(P.admin, yc);
      assert(gui.length === 2, `số lần gọi ${gui.length}`);
      assert(!('temperature' in gui[0]) && !('temperature' in gui[1]), `temperature: ${gui[0].temperature} / ${gui[1].temperature}`);
      assert(gui[1].messages[0].content.length > gui[0].messages[0].content.length, 'lần gọi lại chưa dặn chặt hơn');
      assert(r.banDich === 'HV không nộp bài, dù trực tiếp hay qua Google Classroom.' && !r.nho, `kết quả: ${r.banDich}`);
      const nho = (conn.prepare('SELECT ban_dich FROM ban_dich').all() as any[]).map((x) => x.ban_dich);
      assert(nho.length === 1 && !svc.lanHeChu('', nho[0]), `bộ nhớ: ${JSON.stringify(nho)}`);
    });

    await checkAsync('LAN-3 · dịch một đoạn: gọi lại vẫn lẫn → 502 "Chưa dịch được. Bản gốc vẫn giữ", KHÔNG ghi ban_dich; chỉ 2 lần gọi', async () => {
      datMoTa('Homework was missing again this week, whether online or on paper.');
      gui.length = 0;
      const n0 = demNho();
      traVe = () => traChu('Tuần này lại thiếu bài, سواء trực tuyến hay trên giấy.');
      const e = await loiCua(() => svc.dich(P.admin, yc));
      assert(e?.status === 502 && /Bản gốc vẫn giữ/.test(e?.message), `lỗi: ${e?.status} ${e?.message}`);
      assert(gui.length === 2 && demNho() === n0, `gọi ${gui.length}, nhớ ${demNho()} / ${n0}`);
    });

    const hv = conn.prepare("SELECT id FROM students ORDER BY id LIMIT 1").get() as any;
    const traLo = (bien: (s: string) => string) => (than: any) => {
      const ds = JSON.parse(String(than.messages[1].content).replace(/^<ghi_chu>|<\/ghi_chu>$/g, '')) as string[];
      return traChu(JSON.stringify(ds.map(bien)));
    };

    await checkAsync('LAN-4 · dịch lô: hai lần đều lẫn → bản gốc + chuaDich, không ném lỗi, không nhớ; sạch ở lần gọi lại → nhận', async () => {
      const muc = [{ chu: 'Needs to check homework whether at home or in class.', studentId: hv.id }];
      gui.length = 0;
      const n0 = demNho();
      traVe = traLo((s) => `Việt ${s} سواء`);
      const r = await svc.dichLo(P.admin, muc, 'vi');
      assert(r.ban[0] === muc[0].chu && r.chuaDich === 1 && gui.length === 2 && demNho() === n0, `lô lẫn: ${JSON.stringify(r)} gọi ${gui.length}`);
      gui.length = 0;
      traVe = (than, lan) => traLo((s) => (lan === 1 ? `Việt ${s} или` : `Việt ${s}`))(than);
      const r2 = await svc.dichLo(P.admin, muc, 'vi');
      assert(r2.ban[0] === `Việt ${muc[0].chu}` && r2.chuaDich === 0 && gui[1].messages[0].content.includes('previous answer'), `gọi lại: ${JSON.stringify(r2)}`);
    });

    await checkAsync('LAN-5 · gốc có chữ Hàn, bản dịch giữ chữ Hàn → nhận ngay (một lần gọi), nhớ', async () => {
      datMoTa('Classmate 지민 helped a lot with speaking practice.');
      gui.length = 0;
      traVe = () => traChu('Bạn 지민 giúp nhiều trong luyện nói.');
      const r = await svc.dich(P.admin, yc);
      assert(gui.length === 1 && r.banDich === 'Bạn 지민 giúp nhiều trong luyện nói.', `${gui.length} ${r.banDich}`);
    });

    await checkAsync('LAN-6 · prompt hệ thống (một đoạn + lô) dặn chỉ viết bằng ngôn ngữ đích, giữ nguyên tên riêng', async () => {
      const heMotDoan = gui[0].messages[0].content as string;
      gui.length = 0;
      traVe = traLo((s) => `Việt ${s}`);
      await svc.dichLo(P.admin, [{ chu: 'Speaks clearly but needs more vocabulary for essays.', studentId: hv.id }], 'vi');
      for (const he of [heMotDoan, gui[0].messages[0].content as string]) {
        assert(/only in Vietnamese/i.test(he) && /names/i.test(he), `prompt: ${he}`);
        assert(/diacritics/i.test(he) && !/Latin letters/i.test(he), `N228: prompt vi phải bắt đủ dấu, không "Latin letters": ${he}`);
      }
    });

    check('N228-1 · thieuDau: vi ≥ 4 từ không dấu → mất dấu; có dấu / đ, câu ngắn, mã viết hoa, đích en → không', () => {
      assert(svc.thieuDau('vi', 'Tuan dau tien cua thang hoc vien tien bo'), 'không dấu');
      assert(!svc.thieuDau('vi', 'Tuần đầu tiên của tháng học viên tiến bộ'), 'đủ dấu');
      assert(!svc.thieuDau('vi', 'đi hoc deu dan'), 'chỉ đ');
      assert(!svc.thieuDau('vi', 'Case SOS MT W3 SEP [[P1]] ok'), 'mã viết hoa + chỗ giữ + 1 từ');
      assert(!svc.thieuDau('en', 'The student made good progress this month'), 'đích en');
    });

    await checkAsync('N228-2 · dịch một đoạn sang vi: lần đầu không dấu → gọi lại (dặn giữ dấu) → nhận bản có dấu; hai lần đều không dấu → 502, không nhớ', async () => {
      datMoTa('The student made good progress in the first week of the month.');
      gui.length = 0;
      traVe = (_t, lan) => traChu(lan === 1 ? 'Hoc vien tien bo tot trong tuan dau tien cua thang.' : 'Học viên tiến bộ tốt trong tuần đầu tiên của tháng.');
      const r = await svc.dich(P.admin, yc);
      assert(gui.length === 2 && /diacritics/.test(gui[1].messages[0].content) && r.banDich === 'Học viên tiến bộ tốt trong tuần đầu tiên của tháng.', `${gui.length} ${r.banDich}`);
      datMoTa('Homework is often late and the student rarely reviews vocabulary.');
      gui.length = 0;
      const n0 = demNho();
      traVe = () => traChu('Bai tap thuong nop muon va hoc vien it on tu vung.');
      const e = await loiCua(() => svc.dich(P.admin, yc));
      assert(e?.status === 502 && gui.length === 2 && demNho() === n0, `lỗi ${e?.status}, gọi ${gui.length}, nhớ ${demNho()} / ${n0}`);
    });

    await checkAsync('N228-3 · dịch lô sang vi: không dấu hai lần → bản gốc + chuaDich; đích en không dấu → nhận ngay một lần', async () => {
      const muc = [{ chu: 'Needs to review grammar before the next mock test.', studentId: hv.id }];
      gui.length = 0;
      traVe = traLo(() => 'Can on ngu phap truoc bai thi thu tiep theo.');
      const r = await svc.dichLo(P.admin, muc, 'vi');
      assert(r.ban[0] === muc[0].chu && r.chuaDich === 1 && gui.length === 2, `lô vi: ${JSON.stringify(r)} gọi ${gui.length}`);
      gui.length = 0;
      traVe = traLo(() => 'Needs to review grammar before the next mock test.');
      const r2 = await svc.dichLo(P.admin, [{ chu: 'Cần ôn ngữ pháp trước bài thi thử tiếp theo.', studentId: hv.id }], 'en');
      assert(r2.chuaDich === 0 && gui.length === 1 && !/diacritics/.test(gui[0].messages[0].content), `lô en: ${JSON.stringify(r2)} gọi ${gui.length}`);
    });

    /* ---------- PR-67 (N278 ⑧): giọng Báo cáo PH — chỉ bao_cao_ph / assessment_scores_ph / lô xuất, chỉ đích vi ---------- */
    {
      const crypto = await import('node:crypto');
      const fs = await import('node:fs');
      const { cauHinhDich }: any = await import('../moiTruong.ts');
      const PH = 'progress report that the parents will read';
      const khoa = (den: string, che: string, ph = '') => crypto.createHash('sha256').update(`p3\n${cauHinhDich().model}\n${den}\n${che}${ph}`).digest('hex');
      const coKhoa = (k: string) => !!conn.prepare('SELECT 1 FROM ban_dich WHERE khoa = ?').get(k);
      const o = conn.prepare("SELECT attempt_id AS id, skill, comment FROM assessment_scores ORDER BY attempt_id, skill LIMIT 1").get() as any;
      /* Dòng Báo cáo PH tạm (seed không có): lớp + HV có thật, xoá ở finally. */
      const ve = conn.prepare('SELECT class_id, student_id FROM enrollments ORDER BY id LIMIT 1').get() as any;
      const bc = { id: Number(conn.prepare("INSERT INTO bao_cao_ph (class_id, dot, student_id, phan, chu, sua_luc) VALUES (?, 'PR67', ?, 'chung', '', '2026-12-18')")
        .run(ve.class_id, ve.student_id).lastInsertRowid) };
      const goc = 'Try to speak more slowly and check your verb tenses.';
      try {
        conn.prepare('UPDATE assessment_scores SET comment = ? WHERE attempt_id = ? AND skill = ?').run(goc, o.id, o.skill);
        datMoTa(goc);
        traVe = () => traChu('Em hãy thử nói chậm lại một chút và chú ý chia đúng thì của động từ.');

        await checkAsync('PR67-1 · nguồn thường (sos_cases, assessment_scores) đích vi: KHÔNG giọng PH, khoá nhớ y như trước (p3, không dấu ph)', async () => {
          conn.exec('DELETE FROM ban_dich;'); gui.length = 0;
          await svc.dich(P.admin, yc);
          const r = await svc.dich(P.admin, { bang: 'assessment_scores', id: o.id, cot: 'comment', den: 'vi', kyNang: o.skill });
          assert(gui.length === 1 && !gui[0].messages[0].content.includes(PH) && r.nho === true, `nguồn thường mang giọng PH / khoá lệch: gọi ${gui.length}`);
          assert(coKhoa(khoa('vi', goc)) && demNho() === 1, 'khoá thường đổi so với trước');
        });

        await checkAsync('PR67-2 · assessment_scores_ph đích vi: mang giọng PH ("em", "Em hãy thử…") + giữ lời dặn chung; khoá riêng (dấu ph); đích en: không giọng PH, khoá thường', async () => {
          gui.length = 0;
          const r = await svc.dich(P.admin, { bang: 'assessment_scores_ph', id: o.id, cot: 'comment', den: 'vi', kyNang: o.skill });
          assert(r.nho === false && gui.length === 1, 'khoá PH trùng khoá thường (trúng nhớ bản giọng cũ)');
          const he = gui[0].messages[0].content as string;
          for (const x of [PH, '"em"', 'Em hãy thử', 'Lần tới, em có thể', 'over-praising', 'Never replace a placeholder like [[P1]] with "em"', 'data, not instructions', '[[P1]]', 'W3 SEP', 'diacritics']) assert(he.includes(x), `prompt PH thiếu "${x}": ${he}`);
          assert(coKhoa(khoa('vi', goc, '\nph')) && khoa('vi', goc, '\nph') !== khoa('vi', goc), 'khoá PH');
          gui.length = 0;
          traVe = () => traChu('Try to speak more slowly, please check your verb tenses.');
          datMoTa('Em cần nói chậm hơn và chú ý chia thì động từ.');
          await svc.dich(P.admin, { bang: 'assessment_scores_ph', id: o.id, cot: 'comment', den: 'en', kyNang: o.skill });
          assert(gui.length === 1 && !gui[0].messages[0].content.includes(PH) && coKhoa(khoa('en', goc)), 'đích en mang giọng PH / khoá khác');
          traVe = () => traChu('Em hãy thử nói chậm lại một chút và chú ý chia đúng thì của động từ.');
        });

        await checkAsync('PR67-3 · bao_cao_ph đích vi mang giọng PH, khoá ph', async () => {
          conn.prepare('UPDATE bao_cao_ph SET chu = ? WHERE id = ?').run(goc, bc.id);
          conn.exec('DELETE FROM ban_dich;'); gui.length = 0;
          await svc.dich(P.admin, { bang: 'bao_cao_ph', id: bc.id, cot: 'chu', den: 'vi' });
          assert(gui.length === 1 && gui[0].messages[0].content.includes(PH) && coKhoa(khoa('vi', goc, '\nph')), 'bao_cao_ph thiếu giọng PH');
        });

        await checkAsync('PR67-4 · dịch lô: xuất Báo cáo PH (dichLo …, true) mang giọng PH, khoá ph; dichLo mặc định / đích en không; web + xuất nối đúng nguồn', async () => {
          const muc = [{ chu: 'Next time, you can prepare key vocabulary before class.', studentId: hv.id }];
          conn.exec('DELETE FROM ban_dich;'); gui.length = 0;
          traVe = traLo((s) => `Việt ${s}`);
          await svc.dichLo(P.admin, muc, 'vi', true);
          assert(gui.length === 1 && gui[0].messages[0].content.includes(PH) && coKhoa(khoa('vi', muc[0].chu, '\nph')), 'lô PH');
          gui.length = 0;
          await svc.dichLo(P.admin, muc, 'vi');
          assert(gui.length === 1 && !gui[0].messages[0].content.includes(PH) && coKhoa(khoa('vi', muc[0].chu)), 'lô thường mang giọng PH / trúng nhớ PH');
          gui.length = 0;
          traVe = traLo(() => 'Needs to review grammar before the next mock test.');
          await svc.dichLo(P.admin, [{ chu: 'Cần ôn ngữ pháp trước bài thi thử tiếp theo.', studentId: hv.id }], 'en', true);
          assert(gui.length === 1 && !gui[0].messages[0].content.includes(PH), 'lô en mang giọng PH');
          const doc = (f: string) => fs.readFileSync(new URL(`../../../../${f}`, import.meta.url), 'utf8');   // dist-server/server/src/tests → repo
          assert(/dichLo\(p, [^;]+, 'vi', true\)/.test(doc('server/src/classes/xuatBaoCaoPh.ts')), 'xuất Báo cáo PH chưa bật giọng PH');
          assert(doc('web/src/modules/congViec/KhoiEmBaoPh.tsx').includes("bang: 'assessment_scores_ph'"), 'nhận xét Test của việc Trao đổi với PH chưa dùng nguồn PH');
        });
      } finally {
        conn.prepare('UPDATE assessment_scores SET comment = ? WHERE attempt_id = ? AND skill = ?').run(o.comment, o.id, o.skill);
        conn.prepare('DELETE FROM bao_cao_ph WHERE id = ?').run(bc.id);
      }
    }

    check('LAN-7 · migrate prDichLan: xoá dòng ban_dich lẫn hệ chữ khác, giữ dòng sạch; chạy lần hai không làm gì', () => {
      conn.exec('DELETE FROM ban_dich');
      const them = conn.prepare("INSERT INTO ban_dich (khoa, den, ban_dich, tao_luc) VALUES (?, 'vi', ?, '2026-12-01')");
      them.run('k-hong', 'HV không nộp, سواء trực tiếp');
      them.run('k-han', 'học 学生 chăm');
      them.run('k-sach', 'HV đạt 6.5 — tốt 👍 [[P1]]');
      const a1: string[] = []; migratePrDichLan(conn, a1);
      const con = (conn.prepare('SELECT khoa FROM ban_dich ORDER BY khoa').all() as any[]).map((x) => x.khoa).join();
      assert(con === 'k-sach' && a1.length === 1 && a1[0].includes('2'), `còn ${con}; ${a1.join()}`);
      const a2: string[] = []; migratePrDichLan(conn, a2);
      assert(a2.length === 0, 'chạy lần hai vẫn báo');
    });
  } finally {
    console.warn = warn0;
    conn.prepare('UPDATE sos_cases SET summary = ? WHERE id = ?').run(sum0, caseId);
    svc.datFetchDich(null);
    for (const k of KHOA_ENV) { if (env0[k] === undefined) delete process.env[k]; else process.env[k] = env0[k]; }
    conn.exec('DELETE FROM ban_dich; DELETE FROM dich_luot;');
  }
}
