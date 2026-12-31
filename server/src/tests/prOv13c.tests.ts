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
      assert(g.length === 1 && g[0].con.length === 2 && JSON.stringify([g[0].sos, g[0].demSos]) === '[null,{"1":1,"3":1}]' /* N585: khác mức → số HV từng mức */, `${group}: phải gộp (${g.length} dòng)`);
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

  check('OV13c-5 · hai HV cùng nhóm, mỗi HV tự xác nhận PA của mình: ngày bắt đầu, nội dung, người dạy đúng HV đó; HV kia vẫn chờ; PA không có → 404', () => thu(() => {
    const [a, b] = capLo();
    /* a: đã có người dạy riêng (GV L) → giữ; b: trống → người gửi lên. */
    conn.prepare('UPDATE case_interventions SET performer_user_id = ?, performer_name = NULL WHERE id = ?').run(P.lrTeacher.userId, a.id);
    conn.prepare('UPDATE case_interventions SET performer_user_id = NULL, performer_name = NULL WHERE id = ?').run(b.id);
    xoaNho();
    const batDau = addDays(TODAY, 3), moTa = (n: number) => `Hai buổi Tutor mỗi tuần, chữa đề Reading bấm giờ, phần ${n}.`;
    const pa = (id: number) => all('SELECT performer_user_id, started_date, description, confirmed_by, confirmed_at FROM case_interventions WHERE id = ?', id)[0];
    sosAuto.xacNhanPaQuyChe(P.mbManager, a.id, { soBuoi: 4, description: moTa(1), batDau }); xoaNho();
    assert(pa(a.id).performer_user_id === P.lrTeacher.userId && pa(a.id).started_date === batDau && pa(a.id).description === moTa(1) && pa(a.id).confirmed_by === P.mbManager.userId, `HV đầu: ${JSON.stringify(pa(a.id))}`);
    assert(pa(b.id).confirmed_at === null && pa(b.id).performer_user_id === null, 'HV kia chưa đổi gì');
    sosAuto.xacNhanPaQuyChe(P.mbManager, b.id, { soBuoi: 4, description: moTa(2), batDau, performerUserId: P.sTeacher.userId });
    assert(pa(b.id).performer_user_id === P.sTeacher.userId && pa(b.id).description === moTa(2), `HV sau: ${JSON.stringify(pa(b.id))}`);
    assertThrows(() => sosAuto.xacNhanPaQuyChe(P.mbManager, 99999999, { description: moTa(3) }), /Không tìm thấy/, 'PA không có');
  }));

  check('OV13c-6 · ngày bắt đầu tối đa 30 ngày tới, lùi 8 ngày được; GV không đúng kỹ năng → 403', () => thu(() => {
    const cho = choPa();
    const khongL = cho.find((x) => x.topic !== 'listening')!;
    const coL = cho.find((x) => x.topic === 'listening')!;
    assert(khongL && coL, `cần PA Listening và PA kỹ năng khác: ${JSON.stringify(cho)}`);
    assertThrows(() => sosAuto.xacNhanPaQuyChe(P.mbManager, coL.id, { description: 'Nội dung đủ dài để xác nhận PA.', batDau: addDays(TODAY, 60) }), /tối đa 30 ngày/, 'ngày bắt đầu quá xa');
    /* RKC-2b: lùi quá 7 ngày được (ghi bù PA đã làm) — lỗi nếu có là của ô khác, không phải ngày. */
    try { sosAuto.xacNhanPaQuyChe(P.mbManager, coL.id, { description: 'Nội dung đủ dài để xác nhận PA.', batDau: addDays(TODAY, -8) }); }
    catch (e: any) { assert(!/Ngày bắt đầu/.test(String(e?.message)), `lùi 8 ngày vẫn bị chặn ngày: ${e?.message}`); }
    const than = { soBuoi: 4, description: 'Nội dung đủ dài để xác nhận PA.' };
    let ma = 0; try { sosAuto.xacNhanPaQuyChe(P.lrTeacher, khongL.id, than); } catch (e: any) { ma = e.status; }
    assert(ma === 403, `GV Listening xác nhận PA kỹ năng khác: ${ma}`);
  }));

  check('OV13c-6b · nội dung ngắn → 400, PA của HV đó chưa xác nhận; HV khác đã lưu không mất', () => thu(() => {
    const [a, b] = capLo();
    sosAuto.xacNhanPaQuyChe(P.mbManager, a.id, { soBuoi: 4, description: 'Nội dung của HV này, đủ mười lăm ký tự.' }); xoaNho();
    let ma = 0; try { sosAuto.xacNhanPaQuyChe(P.mbManager, b.id, { soBuoi: 4, description: 'ngắn' }); } catch (e: any) { ma = e.status; }
    const [x, y] = [a, b].map((q) => all('SELECT description, confirmed_at FROM case_interventions WHERE id = ?', q.id)[0]);
    assert(ma === 400 && y.confirmed_at === null, `nội dung ngắn: ${ma} ${JSON.stringify(y)}`);
    assert(x.confirmed_at && x.description === 'Nội dung của HV này, đủ mười lăm ký tự.', `HV đã lưu: ${JSON.stringify(x)}`);
  }));

  check('OV13c-7 · (rà #412) lùi 7 ngày: hạn kỳ Ghi kết quả đầu tiên không trước hôm nay', () => thu(() => {
    const [a] = choPa();
    assert(a, 'cần một PA chờ xác nhận');
    sosAuto.xacNhanPaQuyChe(P.mbManager, a.id, { soBuoi: 4, description: 'Hai buổi mỗi tuần, chữa đề bấm giờ, GV gửi nhận xét.', batDau: addDays(TODAY, -7) });
    const iv = all('SELECT started_date, action_due FROM case_interventions WHERE id = ?', a.id)[0];
    assert(iv.started_date === addDays(TODAY, -7) && iv.action_due >= TODAY, `hạn kỳ đầu: ${JSON.stringify(iv)}`);
  }));


}
