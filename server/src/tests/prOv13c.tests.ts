/**
 * PHÉP KIỂM OV-13c (đặc tả OV-13 §0 Q4, §3 dòng 4; mockup OV-13 §3a) — Gom Công việc:
 *  · khoá gộp mới: Case SOS FT (Xác nhận PA, Ghi nhận xét) theo lớp + tuần thi + mức SOS (khác MT vẫn gộp, khác SOS / tuần tách); Thêm PA từng dòng;
 *    Nhập điểm theo tuần thi qua nhiều lớp; dòng "1 em" hai việc ghi "1 em · 2 việc".
 *  · Xác nhận PA cùng lúc: n PA xong, m PA lỗi báo riêng (giữ lại), quyền từng PA; người dạy chung không đè người đã có; ngày bắt đầu.
 *  · số trên dòng = số em trong dòng (panel đọc `con`) — cùng nguồn `/my-work`.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrOv13cTests(t: YThucTestKit) {
  const { check, assert, assertThrows, conn, P, TODAY, addDays } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const mywork: any = await import('../worklist/mywork.ts');
  const sosAuto: any = await import('../cases/sosAuto.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const hanGio: any = await import('../platform/hanGio.ts');
  console.log('\nOV-13c · gom Công việc theo tuần + lớp + mức SOS · Xác nhận PA cùng lúc');

  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  /** PA quy chế đang chờ "Xác nhận PA" — đúng tập việc của Công việc (đã loại Case chờ "Không cần theo dõi"). */
  const choPa = () => (mywork.myWork(P.mbManager, { nguoi: 'tat-ca' }).items as any[]).filter((x) => x.group === 'xac_nhan_pa')
    .map((x) => ({ id: x.paId as number, lo: `${x.kn ?? x.kyNang?.join('')}|${x.classId}|${x.mt}|${x.loaiPa}`, kind: x.pa.kind as string, topic: all('SELECT topic FROM sos_cases WHERE id = ?', x.caseId)[0].topic as string }))
    .sort((a, b) => a.id - b.id);
  /** N332: hai PA làm cùng lúc được (cùng kỹ năng · lớp · MT · loại PA). */
  const capLo = () => {
    const ds = choPa(), a = ds.find((x) => x.kind !== 'self_study')!, b = ds.find((x) => x.id !== a.id && x.lo.split('|').slice(0, 3).join() === a.lo.split('|').slice(0, 3).join())!;
    assert(a && b, `cần hai PA chờ xác nhận cùng kỹ năng, lớp, MT: ${JSON.stringify(ds.map((x) => x.lo))}`);
    conn.prepare('UPDATE case_interventions SET kind = ? WHERE id = ?').run(a.kind, b.id);   // dữ liệu mẫu khác loại PA → cho giống (trong giao dịch cuộn lại)
    conn.prepare('UPDATE sos_cases SET owner_user_id = (SELECT o.owner_user_id FROM sos_cases o JOIN case_interventions i ON i.case_id = o.id WHERE i.id = ?) WHERE id = (SELECT case_id FROM case_interventions WHERE id = ?)').run(a.id, b.id);
    xoaNho();
    const sau = choPa().filter((x) => x.id === a.id || x.id === b.id);
    assert(sau.length === 2 && sau[0].lo === sau[1].lo, `cùng lô: ${JSON.stringify(sau)}`);
    return sau;
  };
  const nhan = (g: string) => ({ xac_nhan_pa: 'Xác nhận PA', ghi_nhan_xet: 'Mô tả Case', score: 'Nhập điểm', no_plan: 'Thêm PA' } as any)[g] ?? g;
  const v = (o: Record<string, unknown>) => ({
    key: 'xnpa:1', group: 'xac_nhan_pa', urgency: 'normal', due: '2026-09-18', studentId: 1, studentName: 'An', classId: 10, classCode: 'CP FT 139',
    khung: 'ft', ownerId: 7, tieuDe: 'Xác nhận PA · Reading · An', contextLabel: 'MT3', count: null, href: '/hoc-vien/1', actionLabel: 'Xác nhận PA',
    phu: 'Reading', caseSos: true, tuanThi: '2026-09-07', sos: 3, ...o,
  });

  /* CV-M1 (N109 ⑤, thay OV-13c Q4): Case cùng mục + lớp + người MỘT dòng — khác MT / tuần / mức SOS vẫn gộp (mức SOS dòng = cao nhất); khác lớp tách. */
  check('OV13c-1 · Case SOS FT cùng mục + lớp + người → MỘT dòng (khác MT / tuần / SOS); khác lớp → tách; Thêm PA gộp như mọi Case', () => {
    for (const group of ['xac_nhan_pa', 'ghi_nhan_xet', 'no_plan']) {
      const g = d.gopViecTheoLop([v({ group, key: `${group}:1` }), v({ group, key: `${group}:2`, studentId: 2, contextLabel: 'MT2', sos: 1, tuanThi: '2026-09-14' })], nhan);
      assert(g.length === 1 && g[0].con.length === 2 && g[0].sos === 3, `${group}: phải gộp (${g.length} dòng)`);
      assert(g[0].tieuDe === `${nhan(group)} · CP FT 139 · 2 HV`, `dòng: ${g[0].tieuDe}`);
      assert(d.gopViecTheoLop([v({ group, key: 'a' }), v({ group, key: 'b', studentId: 2, classId: 11 })], nhan).length === 2, `${group} khác lớp: tách`);
    }
  });

  check('OV13c-2 · dòng gộp một HV hai việc: "1 HV · 2 việc" (không mất số việc); số trên dòng = số HV khác nhau trong dòng', () => {
    const g = d.gopViecTheoLop([v({ key: 'xnpa:1' }), v({ key: 'xnpa:2', phu: 'Listening' })], nhan);
    assert(g.length === 1 && g[0].actionLabel === '1 HV · 2 việc' && g[0].tieuDe.endsWith('· 1 HV · 2 việc'), `nhãn: ${g[0]?.actionLabel} / ${g[0]?.tieuDe}`);
    const h = d.gopViecTheoLop([v({ key: 'xnpa:1' }), v({ key: 'xnpa:2', studentId: 2 }), v({ key: 'xnpa:3', studentId: 3 })], nhan);
    assert(h[0].actionLabel === '3 HV' && new Set(h[0].con.map((c: any) => c.studentId)).size === 3, `3 HV: ${h[0].actionLabel}`);
  });

  check('OV13c-3 · SUA-2211-B (chủ SP 22/11 ý 9): Nhập điểm theo tuần thi — MỖI LỚP MỘT DÒNG (không còn dòng "Cả lớp · n lớp"); cùng lớp + cùng tuần gộp "Nhập điểm · W2 SEP · n bài"', () => {
    const s = (o: Record<string, unknown>) => v({ key: 'score:10|mock|p1|u7', group: 'score', studentId: null, studentName: 'Lớp CP FT 139', caseSos: undefined, sos: undefined,
      tieuDe: 'Nhập điểm Reading', phu: 'Reading', contextLabel: 'MT3 W2 SEP', soBai: 4, count: 4, ...o });
    const hai = d.gopViecTheoLop([s({}), s({ key: 'score:11|mock|p1|u7', classId: 11, classCode: 'CP FT 140', soBai: 5, cn: 2 })], nhan);
    assert(hai.length === 2 && hai.every((x: any) => !x.con && x.classId !== null) && hai.every((x: any) => !/lớp$/.test(x.contextLabel ?? '')), `hai lớp phải hai dòng: ${JSON.stringify(hai.map((x: any) => [x.key, x.contextLabel]))}`);
    const g = d.gopViecTheoLop([s({}), s({ key: 'score:10|regular|p1|u7', soBai: 5, phu: 'Listening' })], nhan);
    assert(g.length === 1 && g[0].tieuDe === 'Nhập điểm · W2 SEP · 9 bài' && g[0].contextLabel === null && g[0].classId === 10 && g[0].classCode === 'CP FT 139', `dòng tuần một lớp: ${JSON.stringify(g.map((x: any) => [x.tieuDe, x.contextLabel, x.classId]))}`);
    /* AUDIT-1611 P1-02: dòng gộp mang TỔNG bài của việc con; bài quá hạn cũng tổng. */
    assert(g[0].soBai === 9 && g[0].baiQuaHan === 0, `soBai dòng gộp: ${g[0].soBai} / quá hạn ${g[0].baiQuaHan}`);
    const q = d.gopViecTheoLop([s({ urgency: 'overdue' }), s({ key: 'score:10|regular|p1|u7', soBai: 5 })], nhan);
    assert(q[0].soBai === 9 && q[0].baiQuaHan === 4 && d.demBai(q).quaHan === 4 && q[0].contextLabel === '4 bài quá hạn', `bài quá hạn dòng gộp: ${q[0].baiQuaHan} / ${q[0].contextLabel}`);
    assert(d.gopViecTheoLop([s({}), s({ key: 'score:10|mock|p2|u7', tuanThi: '2026-09-14' })], nhan).length === 2, 'khác tuần: hai dòng');
    assert(d.gopViecTheoLop([s({}), s({ key: 'score:10|regular|p1|u9', ownerId: 9 })], nhan).length === 2, 'khác người giữ: hai dòng');
    assert(d.khoaGopCua(s({ key: 'score:10|mock|p1|u0|cc', ownerId: null })) === 'gop:cham-cheo:score:10:u0|cc', 'chấm chéo: khoá lớp, giữ đuôi |cc (RA-LUONG-1)');
    const ccGop = d.gopViecTheoLop([s({ key: 'score:10|mock|p1|u0|cc', ownerId: null }), s({ key: 'score:10|mock|p2|u0|cc', ownerId: null, tuanThi: '2026-09-07' })], nhan);
    assert(ccGop.length === 1 && d.laViecChamCheo(ccGop[0]), `RA-LUONG-1: dòng gộp chấm chéo phải là việc chấm chéo: ${ccGop.map((x: any) => x.key)}`);
  });

  check('OV13c-4 · /my-work: Nhập điểm theo tuần thi (khoá có tuần, tuần trong dòng phụ); Xác nhận PA cùng lớp + người → một dòng, số HV trên dòng = số HV trong dòng', () => thu(() => {
    capLo();
    const w = mywork.myWork(P.mbManager, { nguoi: 'tat-ca' });
    const phang = (w.dong as any[]).flatMap((x) => x.con ?? [x]);
    const diem = phang.filter((x) => x.group === 'score' && x.tuanThi);
    assert(diem.length > 0 && diem.every((x) => /\|p\d+\|/.test(x.key) && x.contextLabel.endsWith(d.tuanLich(x.tuanThi))), `Nhập điểm theo tuần: ${diem.slice(0, 3).map((x) => `${x.key} ${x.contextLabel}`)}`);
    /* SUA-2211-B: không dòng Nhập điểm nào gom nhiều lớp. */
    assert((w.dong as any[]).every((x) => !(x.group === 'score' && x.con && new Set(x.con.map((c: any) => c.classId)).size > 1)), 'còn dòng Nhập điểm nhiều lớp');
    for (const r of (w.dong as any[]).filter((x) => x.con && x.group === 'score' && x.key.startsWith('gop:score:t'))) {
      const bai = r.con.reduce((n: number, c: any) => n + (c.soBai ?? 0), 0);
      assert(r.actionLabel === `${bai} bài` && r.soBai === bai, `dòng ${r.key}: ${r.actionLabel} / soBai ${r.soBai} ≠ ${bai} bài`);
    }
    /* AUDIT-1611 P1-02: TỔNG DÒNG = TỔNG LÁ — Σ soBai trên dòng hiển thị = Σ soBai trên việc lẻ (QL Tất cả + GVCN, mọi khung). */
    for (const [ten, x] of [['Head tất cả', w], ['GVCN', mywork.myWork(P.coreTeacher, {})]] as const) {
      const sum = (ds: any[]) => ds.filter((it) => it.group === 'score').reduce((n, it) => n + (it.soBai ?? 0), 0);
      assert(sum(x.dong) === sum(x.items) && sum(x.items) > 0, `${ten}: Σ bài dòng ${sum(x.dong)} ≠ Σ bài lá ${sum(x.items)}`);
    }
    /* CV-M1 + N332: hai PA chờ xác nhận giống hết (lớp, người, kỹ năng, MT, loại PA) → một dòng gộp (mục Phương án). */
    const pa = phang.filter((x) => x.group === 'xac_nhan_pa' && x.ownerId !== null);
    const cap = pa.flatMap((a, i) => pa.slice(i + 1).filter((b) => b.classId === a.classId && b.ownerId === a.ownerId && b.studentId !== a.studentId && d.khoaGopCua(b) === d.khoaGopCua(a)).map((b) => [a, b]))[0];
    assert(cap, `cần hai PA chờ xác nhận cùng lớp + người: ${pa.map((x) => `${x.key} ${x.classId} ${x.ownerId}`)}`);
    const dong = (w.dong as any[]).find((x) => x.con?.some((c: any) => c.key === cap[0].key));
    assert(dong && dong.con.some((c: any) => c.key === cap[1].key) && dong.key.startsWith('gop:pa:case:'), `một dòng gộp: ${dong?.key}`);
    assert(dong.actionLabel.startsWith(`${new Set(dong.con.map((c: any) => c.studentId)).size} HV`) && dong.con.filter((c: any) => c.group === 'xac_nhan_pa').every((c: any) => c.pa?.kind), `số HV / PA: ${dong.actionLabel}`);
  }));

  check('OV13c-5 · Xác nhận PA cùng lúc: n xong, PA lỗi báo riêng (quyền 403, không có 404, nội dung ngắn 400) mà PA khác vẫn xong; người dạy chung không đè; ngày bắt đầu', () => thu(() => {
    const cho = capLo();
    const [a, b] = cho;
    /* a: đã có người dạy riêng (GV L) → giữ; b: trống → nhận người chung. */
    conn.prepare('UPDATE case_interventions SET performer_user_id = ?, performer_name = NULL WHERE id = ?').run(P.lrTeacher.userId, a.id);
    conn.prepare('UPDATE case_interventions SET performer_user_id = NULL, performer_name = NULL WHERE id = ?').run(b.id);
    xoaNho();
    const batDau = addDays(TODAY, 3);
    const moTa = 'Hai buổi Tutor mỗi tuần, chữa đề Reading bấm giờ, Tutor gửi nhận xét.';
    const kq = sosAuto.xacNhanPaNhieu(P.mbManager, {
      chung: { soBuoi: 4, description: moTa, batDau, performerUserId: P.sTeacher.userId },
      ds: [{ id: a.id }, { id: b.id }, { id: 99999999 }, { id: 'x' }],
    });
    assert(JSON.stringify(kq.ok) === JSON.stringify([a.id, b.id]), `xong: ${JSON.stringify(kq)}`);
    assert(kq.loi.some((l: any) => l.id === 99999999 && l.ma === 404) && kq.loi.some((l: any) => l.id === 'x' && l.ma === 400), `lỗi riêng: ${JSON.stringify(kq.loi)}`);
    const sau = all(`SELECT id, performer_user_id, started_date, description, confirmed_by FROM case_interventions WHERE id IN (?, ?) ORDER BY id`, a.id, b.id);
    const pa = (id: number) => sau.find((x) => x.id === id);
    assert(pa(a.id).performer_user_id === P.lrTeacher.userId, `không đè người dạy đã có: ${pa(a.id).performer_user_id}`);
    assert(pa(b.id).performer_user_id === P.sTeacher.userId, `điền người chung cho PA trống: ${pa(b.id).performer_user_id}`);
    assert(sau.every((x) => x.started_date === batDau && x.description === moTa && x.confirmed_by === P.mbManager.userId), `ngày bắt đầu / nội dung: ${JSON.stringify(sau)}`);
  }));

  check('OV13c-6 · lô: nội dung riêng thắng chung; PA lỗi (nội dung ngắn) giữ lại, PA khác xong; GV không đúng kỹ năng → 403 riêng PA đó; lô rỗng / quá trần → 400', () => thu(() => {
    const cho = choPa();
    const khongL = cho.find((x) => x.topic !== 'listening')!;
    const coL = cho.find((x) => x.topic === 'listening')!;
    assert(khongL && coL, `cần PA Listening và PA kỹ năng khác: ${JSON.stringify(cho)}`);
    assertThrows(() => sosAuto.xacNhanPaQuyChe(P.mbManager, coL.id, { description: 'Nội dung đủ dài để xác nhận PA.', batDau: addDays(TODAY, 60) }), /tối đa 30 ngày/, 'ngày bắt đầu quá xa');
    /* RKC-2b: lùi quá 7 ngày được (ghi bù PA đã làm) — lỗi nếu có là của ô khác, không phải ngày. */
    try { sosAuto.xacNhanPaQuyChe(P.mbManager, coL.id, { description: 'Nội dung đủ dài để xác nhận PA.', batDau: addDays(TODAY, -8) }); }
    catch (e: any) { assert(!/Ngày bắt đầu/.test(String(e?.message)), `lùi 8 ngày vẫn bị chặn ngày: ${e?.message}`); }
    const gv = sosAuto.xacNhanPaNhieu(P.lrTeacher, { chung: { soBuoi: 4, description: 'Nội dung chung đủ dài để xác nhận PA.' }, ds: [{ id: coL.id }] });
    const gvR = sosAuto.xacNhanPaNhieu(P.lrTeacher, { chung: { soBuoi: 4, description: 'Nội dung chung đủ dài để xác nhận PA.' }, ds: [{ id: khongL.id }] });   // N332: lô một kỹ năng
    assert(gv.ok.includes(coL.id) && gvR.loi.some((l: any) => l.id === khongL.id && l.ma === 403), `quyền từng PA: ${JSON.stringify([gv, gvR])}`);
  }));

  check('OV13c-6b · lô: nội dung riêng thắng chung; PA lỗi (nội dung ngắn) giữ lại, PA khác xong', () => thu(() => {
    const con = capLo();
    {
      const ql = sosAuto.xacNhanPaNhieu(P.mbManager, { chung: { soBuoi: 4, description: 'Nội dung chung đủ dài để xác nhận PA.' },
        ds: [{ id: con[0].id, description: 'Nội dung riêng của HV này, đủ mười lăm ký tự.' }, { id: con[1].id, description: 'ngắn' }] });
      assert(ql.ok.length === 1 && ql.ok[0] === con[0].id && ql.loi[0]?.id === con[1].id && ql.loi[0].ma === 400, `PA lỗi giữ lại: ${JSON.stringify(ql)}`);
      assert(all('SELECT description FROM case_interventions WHERE id = ?', con[0].id)[0].description === 'Nội dung riêng của HV này, đủ mười lăm ký tự.', 'nội dung riêng thắng');
      assert(all('SELECT confirmed_at FROM case_interventions WHERE id = ?', con[1].id)[0].confirmed_at === null, 'PA lỗi chưa xác nhận');
    }
    assertThrows(() => sosAuto.xacNhanPaNhieu(P.mbManager, { chung: {}, ds: [] }), /Chọn từ 1/, 'lô rỗng');
    assertThrows(() => sosAuto.xacNhanPaNhieu(P.mbManager, { ds: Array.from({ length: 51 }, (_, i) => ({ id: i + 1 })) }), /Chọn từ 1/, 'quá trần');
  }));

  check('OV13c-7 · (rà #412) gửi lại sau mạng chập: PA đã xác nhận → ✓ không lỗi; lùi 7 ngày: hạn kỳ Ghi kết quả đầu tiên không trước hôm nay', () => thu(() => {
    const [a] = choPa();
    assert(a, 'cần một PA chờ xác nhận');
    const than = { chung: { soBuoi: 4, description: 'Hai buổi mỗi tuần, chữa đề bấm giờ, GV gửi nhận xét.', batDau: addDays(TODAY, -7) }, ds: [{ id: a.id }] };
    const lan1 = sosAuto.xacNhanPaNhieu(P.mbManager, than);
    const lan2 = sosAuto.xacNhanPaNhieu(P.mbManager, than);
    assert(lan1.ok[0] === a.id && lan2.ok[0] === a.id && !lan2.loi.length, `gửi lại: ${JSON.stringify(lan2)}`);
    const iv = all('SELECT started_date, action_due FROM case_interventions WHERE id = ?', a.id)[0];
    assert(iv.started_date === addDays(TODAY, -7) && iv.action_due >= TODAY, `hạn kỳ đầu: ${JSON.stringify(iv)}`);
  }));

  check('OV13c-8 · (rà #412) còn < 4 s của lời gọi → không mở PA tiếp, trả `chuaLam` (web gửi tiếp); không PA nào bị ghi', () => thu(() => {
    const { chayVoiHan } = hanGio;
    const ds = capLo();
    const kq = chayVoiHan(Date.now() + 3_000, () => sosAuto.xacNhanPaNhieu(P.mbManager, { chung: { soBuoi: 4, description: 'Nội dung chung đủ dài để xác nhận PA.' }, ds: ds.map((x) => ({ id: x.id })) }));
    assert(!kq.ok.length && !kq.loi.length && JSON.stringify(kq.chuaLam) === JSON.stringify(ds.map((x) => x.id)), JSON.stringify(kq));
    assert(all(`SELECT 1 FROM case_interventions WHERE id IN (?, ?) AND confirmed_at IS NOT NULL`, ds[0].id, ds[1].id).length === 0, 'PA chưa làm bị ghi');
  }));

}
