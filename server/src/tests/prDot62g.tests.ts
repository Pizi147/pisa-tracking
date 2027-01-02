/**
 * PHÉP KIỂM ĐỢT 62g (N541, chủ SP 29/12): lượt đã chốt SOS mà hết chốt → SOS tạm, việc SOS chưa ai ghi rút ngay ở mọi vai; phần đã ghi giữ; chốt lại thì việc sinh lại,
 * hạn theo lần chốt mới. Gọi qua API như web; cờ `TU_CHON` tắt (máy thật: SOS chốt chỉ sinh việc Chọn bước).
 */
import { emailThu } from '../seed/emailThu.ts';
import { tieuChiThu } from '../seed/tieuChiThu.ts';

export async function runPrDot62gTests(t: any) {
  const { checkAsync, assert, conn, P, TODAY, addDays, classId } = t;
  console.log('\nĐợt 62g · SOS về tạm thì rút việc');
  const d: any = await import('../../../shared/domain/index.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { createApp } = await import('../app.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { boLichTuTao, luotThu } = await import('./luotThu.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const svc: any = await import('../fasttrack/attempts.ts');
  const scoring: any = await import('../fasttrack/scoring.ts');
  const absence: any = await import('../fasttrack/absence.ts');
  const ph: any = await import('../yThuc/phoiHop.ts');
  const cha: any = await import('../yThuc/sosCha.ts');
  const chonKn: any = await import('../cases/chonKyNang.ts');
  const { myWork } = await import('../worklist/mywork.ts');

  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const LOP = classId('MB FT 101');
  let seq = 0;
  const mot = (role: string) => accounts.createAccount(P.admin, { email: `d62g.${++seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-dot62', fullName: `Thử D62g ${seq}`, roles: [{ role, branches: ['MB'] }] }).userId as number;
  const ID = { tvv: mot('consultant'), cx: mot('cx'), bpxl: mot('scheduler') };
  const HEAD = P.mbManager.userId as number;
  const GVCN = one("SELECT user_id u FROM teacher_assignments WHERE class_id = ? AND is_core = 1 AND status = 'active' ORDER BY id LIMIT 1", LOP).u as number;
  const VAI = [...new Set([GVCN, HEAD, ID.tvv, ID.cx, ID.bpxl, ...all("SELECT DISTINCT user_id u FROM teacher_assignments WHERE class_id = ? AND status = 'active'", LOP).map((r) => r.u as number)])];
  const tuan = (n: number) => week.ensurePeriod(week.mondayOf(addDays(TODAY, 7 * n)));

  const may = createApp().listen(0);
  const goc = `http://127.0.0.1:${(may.address() as any).port}/api`, phien = new Map<number, string>();
  const goi = async (ai: number, url: string, body?: unknown, method = body === undefined ? 'GET' : 'POST') => {
    if (!phien.has(ai)) {
      const s = await fetch(`${goc}/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: ai }) });
      phien.set(ai, (s.headers.get('set-cookie') ?? '').split(';')[0]);
    }
    const res = await fetch(`${goc}${url}`, { method, headers: { 'content-type': 'application/json', cookie: phien.get(ai)! }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    const kq: any = await res.json().catch(() => null);
    xoaNho();
    return { ma: res.status, loi: kq?.error as string | undefined, kq };
  };

  const nhap = (id: number, diem: Record<string, number>) => {
    for (const [k, b] of Object.entries(diem)) svc.saveScore(P.admin, id, k, { ...(k === 'listening' ? { rawScore: scoring.LISTENING_BY_RAW.indexOf(b) } : k === 'reading' ? { rawScore: scoring.READING_BY_RAW.indexOf(b) } : { criteria: tieuChiThu(b) }), lyDo: 'Phép kiểm' });
    xoaNho();
  };
  const BUOC_GV = 'talk_student';   // bước GVCN tự làm, có ở mọi mức
  const LRW = ['listening', 'reading', 'writing'];
  /** HV mới, MT1 tuần này, Speaking dưới kỳ vọng, ba kỹ năng còn lại trống. */
  const tam = (speaking = 4, no = 1) => {
    const ten = `D62g HV ${++seq}`;
    intake.commitIntake(P.admin, { classId: LOP, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `d62g-${seq}` });
    const sid = one('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(ID.tvv, sid);
    const cy = one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", sid).id as number;
    boLichTuTao(conn, cy);
    const id = luotThu(conn, svc.createAttempt, P.admin, { studentId: sid, cycleId: cy, classId: LOP, no, periodId: tuan(0).id }).id as number;
    nhap(id, { speaking });
    return { id, sid };
  };
  const huyLrw = (id: number, ds = LRW) => { for (const k of ds) absence.huyDiemKn(P.admin, id, k, true, 'HV không thi'); xoaNho(); };
  /** Ca của chủ SP: huỷ L R W → máy chốt SOS. */
  const chot = (speaking = 4, no = 1) => { const x = tam(speaking, no); huyLrw(x.id); return x; };
  const doi = (id: number, n = 1, skills = LRW, them: object = {}) => goi(HEAD, '/ke-hoach-test/dot', { attemptId: id, kyNang: skills.map((skill) => ({ skill, periodId: tuan(n).id })), hoanTac: true, force: true, ...them });
  const hoanTac = (dao: number) => goi(HEAD, '/ke-hoach-test/hoan-tac', { dao: [dao] });

  const kq = (id: number) => { xoaNho(); return svc.resultOf(one('SELECT * FROM assessment_attempts WHERE id = ?', id)); };
  const dong = (id: number) => all('SELECT * FROM sos_coordination_actions WHERE attempt_id = ? ORDER BY id', id);
  const cho = (id: number) => dong(id).filter((x) => x.status === 'pending');
  const chonCua = (id: number) => dong(id).find((x) => x.kind === 'chon_buoc_sos');
  const caseS = (sid: number) => one("SELECT * FROM sos_cases WHERE student_id = ? AND topic = 'speaking' AND status != 'done' ORDER BY id DESC LIMIT 1", sid);
  const soCase = (sid: number) => one("SELECT COUNT(*) n FROM sos_cases WHERE student_id = ? AND topic = 'speaking'", sid).n as number;
  /** Việc SOS / Case của HV ở Công việc của mọi vai: `người: khoá`. Việc nhập điểm, lịch Test không phải việc SOS. */
  const viecSos = (sid: number, id: number): string[] => VAI.flatMap((u) => { xoaNho(); return ((myWork(loadPrincipal(u), {}) as any).items ?? [])
    .filter((i: any) => (i.studentId === sid || i.attemptId === id) && !/^(score|chotft|moc|mgmt|khai_bac|kyvong|ban_giao|minitest|nhan_tin|ghi_nhan_xet|thieu-mt)/.test(i.key)).map((i: any) => `${u}: ${i.key}`); });
  const tinChuaDoc = (id: number, sid: number): string[] => {
    const cs = all('SELECT id FROM sos_cases WHERE student_id = ?', sid).map((c) => c.id), v = dong(id).map((x) => x.id);
    return all('SELECT dedup_key k, title, entity_type e, entity_id i FROM notifications WHERE read_at IS NULL')
      .filter((n) => n.k.startsWith(`sos:${id}:`) || n.k.startsWith(`gv:sos:${id}:`) || (n.e === 'sos_case' && cs.includes(n.i)) || v.some((x) => n.k.startsWith(`gv:phoi_hop:${x}:`)) || (n.k.startsWith('case-mt:') && one('SELECT 1 x FROM notifications n, json_each(n.hv) j WHERE n.dedup_key = ? AND j.value = ? AND n.read_at IS NULL', n.k, sid)))
      .map((n) => `${n.k} ${n.title}`);
  };
  const theCua = (id: number) => one("SELECT y.* FROM yeu_cau_duyet y JOIN sos_coordination_actions c ON c.id = y.doi_tuong_id WHERE y.loai = 'bo_buoc_sos' AND c.attempt_id = ? ORDER BY y.id DESC LIMIT 1", id);
  /** Việc con còn mở của tuyến: Trao đổi với PH (TVV), hai phần họp. */
  const con = (id: number) => [...all("SELECT b.id, 'bao_ph' l, b.han, b.han_chon FROM viec_bao_ph b JOIN sos_coordination_actions x ON x.id = b.phoi_hop_id WHERE x.attempt_id = ? AND b.trang_thai = 'mo'", id),
    ...all("SELECT m.id, 'meeting' l, m.tao_luc han, m.han_chon FROM meeting_phan m JOIN sos_coordination_actions x ON x.id = m.phoi_hop_id WHERE x.attempt_id = ? AND m.trang_thai = 'mo'", id)];
  const xemChon = async (id: number) => (await goi(GVCN, `/phoi-hop-sos/${chonCua(id).id}/chon-buoc`)).kq;
  /** GVCN mở tuyến như web; bỏ các bước `bo`, `boCase` = xin bỏ luôn kỹ năng Speaking. */
  const moTuyen = async (id: number, bo: string[] = [], boCase = false) => {
    const v = await xemChon(id), kn = v.kyNang.filter((k: any) => k.trangThai === 'cho').map((k: any) => k.caseId);
    const r = await goi(GVCN, `/phoi-hop-sos/${chonCua(id).id}/mo-tuyen`, { updatedAt: v.updatedAt, buoc: v.buoc.map((b: any) => b.kind), bo: bo.map((kind) => ({ kind, lyDo: 'Thử bỏ bước' })), kyNang: kn, boKyNang: boCase ? kn.map((caseId: number) => ({ caseId, lyDo: 'Thử bỏ kỹ năng' })) : [] });
    assert(r.ma === 200, `mở tuyến: ${r.ma} ${r.loi}`);
  };
  /** Lùi mọi mốc của lượt `n` ngày: như lần chốt đã từ mấy hôm trước. */
  const cuDi = (id: number, n: number) => {
    const m = `${addDays(TODAY, -n)}T03:00:00.000Z`;
    conn.prepare('UPDATE sos_coordination_actions SET created_at = ? WHERE attempt_id = ?').run(m, id);
    conn.prepare('UPDATE meeting_phan SET tao_luc = ? WHERE phoi_hop_id IN (SELECT id FROM sos_coordination_actions WHERE attempt_id = ?)').run(m, id);
    conn.prepare('UPDATE viec_bao_ph SET tao_luc = ?, han = ? WHERE phoi_hop_id IN (SELECT id FROM sos_coordination_actions WHERE attempt_id = ?)').run(m, addDays(TODAY, -n + 3), id);
    xoaNho();
  };
  const luuLai = (id: number) => { xoaNho(); svc.refreshOutcome(P.admin, id); xoaNho(); };
  const viecChinh = (id: number) => { xoaNho(); return cha.chaCuaLuot([id], loadPrincipal(GVCN)).get(id); };
  const caDb = () => new Map((conn.prepare(`SELECT name n FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT IN ('audit_logs', 'ghi_dao', 'demo_sessions', 'moc_he_thong')`).all() as { n: string }[])
    .map(({ n }) => [n, new Map((conn.prepare(`SELECT rowid AS r_, * FROM ${n}`).all() as any[]).map((r) => [r.r_, JSON.stringify(r)]))]));
  /** Tin gộp nhiều HV `case-mt:` gỡ rồi gửi lại lúc Hoàn tác nên khác id, giờ: so người nhận, chữ, HV. */
  const tinCaseMt = () => all("SELECT user_id u, dedup_key k, title, hv, duong, read_at IS NULL moi FROM notifications WHERE dedup_key LIKE 'case-mt:%' ORDER BY 1, 2").map((r) => JSON.stringify(r)).join();
  const lech = (a: ReturnType<typeof caDb>, b: ReturnType<typeof caDb>) => [...a].flatMap(([n, x]) => [...new Set([...x.keys(), ...b.get(n)!.keys()])].filter((r) => x.get(r) !== b.get(n)!.get(r)).map((r) => `${n}#${r}: ${x.get(r)} → ${b.get(n)!.get(r)}`));

  ph.TU_CHON.bat = false; xoaNho();
  try {
    await checkAsync('62g-1 · ca chủ SP: S dưới kỳ vọng, huỷ L R W → có việc Chọn bước; xếp lại L R W sang tuần khác → không vai nào còn việc, tin chưa đọc hết, Case về tạm', async () => {
      const x = chot();
      assert(kq(x.id).chot && chonCua(x.id)?.status === 'pending' && viecSos(x.sid, x.id).length > 0, `dựng: chốt ${kq(x.id).chot}, ${JSON.stringify(dong(x.id).map((r) => [r.kind, r.status]))}, việc ${viecSos(x.sid, x.id)}`);
      assert(tinChuaDoc(x.id, x.sid).length > 0 && caseS(x.sid)?.chon_sos === 'cho', `dựng: tin ${tinChuaDoc(x.id, x.sid)}, Case ${JSON.stringify(caseS(x.sid))}`);
      const r = await doi(x.id);
      assert(r.ma === 200 && !kq(x.id).chot, `dời: ${r.ma} ${r.loi}, chốt ${kq(x.id).chot}`);
      assert(!cho(x.id).length && !viecSos(x.sid, x.id).length, `việc còn: ${JSON.stringify(cho(x.id).map((y) => y.kind))} · ${viecSos(x.sid, x.id)}`);
      assert(!tinChuaDoc(x.id, x.sid).length, `tin còn: ${tinChuaDoc(x.id, x.sid).join(' | ')}`);
      const c = caseS(x.sid);
      assert(c?.tam === 1 && c.chon_sos === null && c.han_xac_nhan === null, `Case: ${JSON.stringify(c)}`);
      assert(!viecChinh(x.id) || viecChinh(x.id).trangThai === 'mo', 'việc chính hiện thành đã xong');
      assert(viecChinh(x.id)?.veTam === true && viecChinh(x.id).trangThai === 'mo', `việc chính: ${JSON.stringify(viecChinh(x.id))}`);
    });

    await checkAsync('62g-1b · thẻ xin bỏ bước, xin bỏ kỹ năng đang chờ Head: về tạm thì thẻ tự đóng, bước và kỹ năng thôi chờ; lưu lại lần nữa không đổi gì', async () => {
      const x = chot(), k = (await xemChon(x.id)).buoc.map((b: any) => b.kind);
      await moTuyen(x.id, [k[0]], true);
      const the = theCua(x.id);
      assert(the?.trang_thai === 'cho' && dong(x.id).some((y) => y.remove_reason_code === 'cho_duyet_bo') && caseS(x.sid).chon_sos === 'xin_bo', `dựng: ${JSON.stringify([the, caseS(x.sid)])}`);
      assert((await doi(x.id)).ma === 200, 'dời');
      assert(theCua(x.id).trang_thai === 'tu_dong' && theCua(x.id).ly_do_dong === 'SOS về tạm, chờ đủ điểm', `thẻ: ${JSON.stringify(theCua(x.id))}`);
      assert(chonCua(x.id).status === 'done' && dong(x.id).filter((y) => y.kind !== 'chon_buoc_sos').every((y) => y.remove_reason_code === 'system_ve_tam'), JSON.stringify(dong(x.id).map((y) => [y.kind, y.status, y.remove_reason_code])));
      assert(caseS(x.sid).tam === 1 && caseS(x.sid).chon_sos === null, 'kỹ năng còn chờ duyệt');
      assert(!viecSos(x.sid, x.id).length && !tinChuaDoc(x.id, x.sid).length, `còn: ${viecSos(x.sid, x.id)} · ${tinChuaDoc(x.id, x.sid)}`);
      const a = caDb(); luuLai(x.id); chonKn.chinhKyNangCho(null, x.sid);
      const l = lech(a, caDb()).filter((d) => !/^(assessment_attempts|assessment_scores|sos_cases)#/.test(d));
      assert(!l.length && caseS(x.sid)?.tam === 1, `lưu lại đổi: ${l.slice(0, 5).join('\n')}`);
    });

    await checkAsync('62g-2 · tuyến đã mở, một bước đã ghi: bước đó giữ, bước khác rút ở mọi vai, việc chính còn mở; hết việc con thì không thành "Tự xong"', async () => {
      const x = chot();
      await moTuyen(x.id);
      const b = cho(x.id).find((y) => y.kind === BUOC_GV);
      assert(b && caseS(x.sid).tam === 0, `dựng: ${JSON.stringify(dong(x.id).map((y) => [y.kind, y.status]))}`);
      const ghi = await goi(GVCN, `/giao-viec/phoi_hop/${b.id}/chu`, { khoi: 'ket_qua', noiDung: 'Đã gặp HV', noiDungCu: null }, 'PUT');
      assert(ghi.ma === 200, `ghi: ${ghi.ma} ${ghi.loi}`);
      assert((await doi(x.id)).ma === 200, 'dời');
      assert(JSON.stringify(cho(x.id).map((y) => y.id)) === JSON.stringify([b.id]), `còn chờ: ${JSON.stringify(cho(x.id).map((y) => y.kind))}`);
      assert(caseS(x.sid).tam === 1 && !all("SELECT 1 x FROM case_interventions WHERE case_id = ? AND status != 'cancelled'", caseS(x.sid).id).length, 'Case chưa ai đụng phải về tạm');
      assert(!con(x.id).length, `việc con còn: ${JSON.stringify(con(x.id))}`);
      const v = viecSos(x.sid, x.id);
      assert(v.length > 0 && v.every((s) => s.startsWith(`${GVCN}: `)), `việc còn: ${v}`);
      assert(viecChinh(x.id)?.trangThai === 'mo', `việc chính: ${viecChinh(x.id)?.trangThai}`);

      const y = chot();
      await moTuyen(y.id);
      const c = cho(y.id).find((z) => z.kind === b.kind);
      assert((await goi(GVCN, `/giao-viec/phoi_hop/${c.id}/chu`, { khoi: 'ket_qua', noiDung: 'Đã gặp HV', noiDungCu: null }, 'PUT')).ma === 200, 'ghi y');
      conn.prepare("INSERT INTO viec_giao_lan (loai, ref_id, truong, luc) VALUES ('sos', ?, 'mo_lai', ?)").run(y.id, new Date().toISOString());   // GVCN từng tự Mở lại việc chính
      const xong = await goi(GVCN, `/giao-viec/phoi_hop/${c.id}/hoan-thanh`, { xong: true });
      assert(xong.ma === 200, `xong bước: ${xong.ma} ${xong.loi}`);
      assert((await doi(y.id)).ma === 200, 'dời y');
      assert(one('SELECT status s FROM sos_coordination_actions WHERE id = ?', c.id).s === 'done' && !cho(y.id).length, 'bước xong bị đụng');
      assert(!viecSos(y.sid, y.id).length, `việc còn: ${viecSos(y.sid, y.id)}`);
      assert(!one("SELECT 1 x FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ? AND truong = 'tu_xong_con'", y.id) && viecChinh(y.id)?.trangThai === 'mo', `tự xong: ${viecChinh(y.id)?.trangThai}`);
      assert(!one("SELECT 1 x FROM notifications WHERE dedup_key LIKE ?", `gv:sos:${y.id}:xong:%`), 'tin Xong');
    });

    await checkAsync('62g-3 · chốt lại (đủ điểm vẫn trượt, hoặc huỷ lại): việc về đúng một lần, không Case trùng, hạn và "Máy báo SOS" theo lần chốt mới; bước Head đã duyệt bỏ vẫn bỏ', async () => {
      const x = chot();
      cuDi(x.id, 6);
      assert((await doi(x.id)).ma === 200, 'dời');
      conn.prepare("UPDATE notifications SET read_at = '2026-01-01T00:00:00.000Z' WHERE dedup_key LIKE ?").run(`sos:${x.id}:%`);
      nhap(x.id, { listening: 5.5, reading: 5.5, writing1: 5.5, writing2: 5.5 });
      assert(kq(x.id).chot && dong(x.id).length === 1 && chonCua(x.id).status === 'pending', `chốt lại: ${JSON.stringify(dong(x.id).map((y) => [y.kind, y.status, y.remove_reason_code]))}`);
      assert(d.ngayTheoGioVN(chonCua(x.id).created_at) === TODAY && viecChinh(x.id).han === addDays(TODAY, 2), `hạn: ${viecChinh(x.id).han}`);
      assert(soCase(x.sid) === 1 && caseS(x.sid).chon_sos === 'cho', `Case: ${soCase(x.sid)} ${JSON.stringify(caseS(x.sid))}`);
      assert(tinChuaDoc(x.id, x.sid).some((n) => n.startsWith(`sos:${x.id}:`)), 'GVCN không có tin SOS mới');
      const hanTin = all('SELECT han FROM notifications WHERE dedup_key GLOB ?', `sos:${x.id}:*`).map((n) => n.han);   // N631: tin ghi hạn của việc Chọn bước
      assert(hanTin.length && hanTin.every((h) => h === addDays(TODAY, 2)), `hạn trong tin SOS: ${hanTin}`);
      assert(viecSos(x.sid, x.id).length > 0, 'không ai có việc');

      const y = tam(2.5, 2), LR = ['listening'];
      nhap(y.id, { writing1: 2.5, writing2: 2.5, reading: 4 }); huyLrw(y.id, LR);
      const ks = (await xemChon(y.id)).buoc.map((b: any) => b.kind); const boK = 'talk_family';
      assert(ks.length === 3 && ks.includes(boK), `dựng: cần 3 bước, có ${ks}`);
      await moTuyen(y.id, [boK]);
      assert((await goi(HEAD, `/yeu-cau/${theCua(y.id).id}/duyet`, {})).ma === 200, 'duyệt bỏ');
      cuDi(y.id, 6);
      const xong = cho(y.id).find((z) => z.kind === 'gvcn_meeting');
      conn.prepare("UPDATE sos_coordination_actions SET status = 'done' WHERE id = ?").run(xong.id);
      conn.prepare('UPDATE sos_coordination_actions SET han_chon = ? WHERE attempt_id = ? AND status = ?').run(addDays(TODAY, -4), y.id, 'pending');
      assert((await doi(y.id, 1, LR)).ma === 200 && !cho(y.id).length, 'dời y');
      const n0 = dong(y.id).length;
      huyLrw(y.id, LR);
      const song = dong(y.id);
      assert(kq(y.id).chot && song.length === n0, `thêm dòng: ${song.length} / ${n0}`);
      assert(song.find((z) => z.kind === boK).status === 'removed' && song.find((z) => z.kind === boK).remove_reason_code === 'other', 'bước Head duyệt bỏ sống lại');
      const lai = cho(y.id);
      assert(lai.length === ks.length - 2 && lai.every((z) => d.ngayTheoGioVN(z.created_at) === TODAY && z.han_chon === null), `hồi: ${JSON.stringify(song.map((z) => [z.kind, z.status, z.created_at, z.han_chon]))}`);
      assert(con(y.id).every((z) => (z.han_chon ?? TODAY) >= TODAY && (z.han ?? TODAY) >= TODAY), `hạn việc con: ${JSON.stringify(con(y.id))}`);
      assert(soCase(y.sid) === 1 && caseS(y.sid).tam === 0 && caseS(y.sid).han_xac_nhan > TODAY, `Case y: ${JSON.stringify(caseS(y.sid))}`);
      assert(all("SELECT 1 x FROM case_interventions WHERE case_id = ? AND status != 'cancelled'", caseS(y.sid).id).length === 1, 'PA quy chế trùng');
      const c = viecChinh(y.id);
      assert(c.trangThai === 'mo' && d.ngayTheoGioVN(c.sosLuc) === TODAY && c.han >= TODAY, `việc chính: ${JSON.stringify([c.trangThai, c.sosLuc, c.han])}`);
      const t = (await goi(GVCN, `/tuyen/phoi_hop/${y.id}`)).kq;
      assert(t.buoc[0].khoa === 'len_sos' && t.buoc[0].ngay === TODAY, `Máy báo SOS: ${t.buoc[0].ngay}`);
    });

    await checkAsync('62g-3b · chốt lại hai lần: việc của TVV và hai phần họp mở lại đúng dòng cũ, hạn mới, không sinh thêm; người nhận có tin mới', async () => {
      const x = tam(2.5, 2), L = ['listening'];
      nhap(x.id, { writing1: 2.5, writing2: 2.5, reading: 4 }); huyLrw(x.id, L);
      await moTuyen(x.id);
      const k = () => con(x.id).map((z) => `${z.l}:${z.id}`).sort().join(), dau = k(), n0 = dong(x.id).length, viec = () => viecSos(x.sid, x.id).map((z) => (/meeting_xep_lich/.test(z) ? '' : z)).filter(Boolean).sort().join(), viec0 = viec();   // người xếp lịch họp chọn lại lúc mở lại (luật sẵn có)
      assert(viec0.includes(`${ID.tvv}: `), `dựng: TVV không có việc: ${viec0}`);
      assert(/bao_ph/.test(dau) && dau.split(',').filter((z) => z.startsWith('meeting')).length === 2, `dựng: ${dau}`);
      for (const lan of [1, 2]) {
        cuDi(x.id, 6);
        conn.prepare("UPDATE viec_bao_ph SET han_chon = ? WHERE student_id = ?").run(addDays(TODAY, -5), x.sid);
        conn.prepare("UPDATE meeting_phan SET han_chon = ? WHERE student_id = ?").run(addDays(TODAY, -5), x.sid);
        conn.prepare("UPDATE notifications SET read_at = '2026-01-01T00:00:00.000Z' WHERE read_at IS NULL").run();
        assert((await doi(x.id, lan, L)).ma === 200 && !con(x.id).length, `lần ${lan}: việc con còn ${k()}`);
        huyLrw(x.id, L);
        assert(k() === dau && dong(x.id).length === n0 && cho(x.id).length === 3, `lần ${lan}: ${k()} / ${dau}, ${dong(x.id).length} dòng`);
        assert(con(x.id).every((z) => z.han_chon === null && z.han >= TODAY), `lần ${lan} hạn: ${JSON.stringify(con(x.id))}`);
        assert(viec() === viec0, `lần ${lan}: việc các vai ${viec()} / ${viec0}`);
        assert(tinChuaDoc(x.id, x.sid).some((s) => s.startsWith(`sos:${x.id}:`)), `lần ${lan}: không có tin SOS mới`);
        assert(all("SELECT 1 x FROM case_interventions p JOIN sos_cases c ON c.id = p.case_id WHERE c.student_id = ? AND c.topic = 'speaking' AND p.status != 'cancelled'", x.sid).length === 1, `lần ${lan}: PA quy chế`);
      }
    });

    /** Bảng người dùng thấy: so cả DB, trừ bản ghi Hoàn tác, nhật ký. */
    await checkAsync('62g-4 · Hoàn tác xếp lịch trả đúng như trước lần lưu: tuyến chưa mở, tuyến đã mở, còn thẻ chờ Head (so cả DB)', async () => {
      const ca: [string, () => Promise<{ id: number; sid: number }>][] = [
        ['chưa mở tuyến', async () => chot()],
        ['đã mở tuyến', async () => { const x = chot(); await moTuyen(x.id); return x; }],
        ['xin bỏ bước và kỹ năng', async () => { const x = chot(); await moTuyen(x.id, [BUOC_GV], true); return x; }],
      ];
      for (const [ten, dung] of ca) {
        const x = await dung(), truoc = caDb(), tin = tinCaseMt(), viec = viecSos(x.sid, x.id).sort().join();
        const r = await doi(x.id);
        assert(r.ma === 200 && r.kq.dao && !viecSos(x.sid, x.id).length, `${ten}: dời ${r.ma} ${r.loi} ${viecSos(x.sid, x.id)}`);
        const h = await hoanTac(r.kq.dao);
        assert(h.ma === 200, `${ten}: hoàn tác ${h.ma} ${h.loi}`);
        const l = lech(truoc, caDb()).filter((d) => !d.includes('"case-mt:'));
        assert(tinCaseMt() === tin, `${ten}: tin Case ${tinCaseMt()} / ${tin}`);
        assert(!l.length, `${ten}: còn lệch ${l.length}: ${l.slice(0, 6).join('\n')}`);
        assert(viecSos(x.sid, x.id).sort().join() === viec && kq(x.id).chot, `${ten}: việc ${viecSos(x.sid, x.id)}`);
      }
    });

    await checkAsync('62g-4b · sau lần xếp lịch có người bình luận ở Case: Hoàn tác giữ chữ, lịch về, lượt chốt lại nên việc SOS vẫn về', async () => {
      const x = chot(), r = await doi(x.id), c = caseS(x.sid);
      await new Promise((z) => setTimeout(z, 5));
      conn.prepare("INSERT INTO viec_binh_luan (loai, ref_id, nguoi_id, noi_dung, tao_luc) VALUES ('case', ?, ?, 'Đã gọi HV', ?)").run(c.id, GVCN, new Date().toISOString());
      const h = await hoanTac(r.kq.dao);
      assert(h.ma === 200, `hoàn tác ${h.ma} ${h.loi}`);
      assert(kq(x.id).chot && chonCua(x.id).status === 'pending' && caseS(x.sid).chon_sos === 'cho' && viecSos(x.sid, x.id).length > 0, `sau: ${JSON.stringify([kq(x.id).chot, chonCua(x.id).status, caseS(x.sid)])}`);
      assert(one("SELECT 1 x FROM viec_binh_luan WHERE loai = 'case' AND ref_id = ?", c.id) && soCase(x.sid) === 1, 'mất bình luận / Case trùng');
    });

    await checkAsync('62g-4c · Xếp hàng loạt dời lượt đang có việc SOS: việc rút, Hoàn tác cả lô trả lại', async () => {
      const x = chot(), z = tam(), truoc = caDb();
      const p1 = tuan(1).id, lo = await goi(HEAD, '/ke-hoach-test/hang-loat', { classId: LOP, attemptNo: 1, studentIds: [x.sid, z.sid], tuan: { listening: p1, reading: p1, writing: p1 }, kyNang: LRW, force: true, lyDo: 'Đổi phòng' });
      assert(lo.ma === 200 && lo.kq.daLuu === 2 && lo.kq.dao, `lô: ${lo.ma} ${lo.loi} ${JSON.stringify(lo.kq?.dong)}`);
      assert(!kq(x.id).chot && !cho(x.id).length && !viecSos(x.sid, x.id).length, `còn: ${viecSos(x.sid, x.id)}`);
      const h = await hoanTac(lo.kq.dao);
      assert(h.ma === 200, `hoàn tác ${h.ma} ${h.loi}`);
      const l = lech(truoc, caDb());
      assert(!l.length, `còn lệch ${l.length}: ${l.slice(0, 6).join('\n')}`);
    });

    await checkAsync('62g-5 · panel đang mở lúc việc vừa rút: bấm lưu ở bước nào cũng nhận "SOS về tạm, chờ đủ điểm"; panel mở lại đủ nội dung, Tuyến một dòng; không vai nào còn ở Đang theo dõi', async () => {
      const CHU = 'SOS về tạm, chờ đủ điểm', td: any = await import('../yThuc/tuyen.ts');
      const x = chot(), v = await xemChon(x.id), body = { updatedAt: v.updatedAt, buoc: v.buoc.map((b: any) => b.kind), bo: [], kyNang: v.kyNang.map((k: any) => k.caseId), boKyNang: [] };
      await doi(x.id);
      const m = await goi(GVCN, `/phoi-hop-sos/${chonCua(x.id).id}/mo-tuyen`, body);
      assert(m.ma === 409 && m.loi === CHU, `mở tuyến: ${m.ma} ${m.loi}`);
      const t = await goi(GVCN, `/tuyen/phoi_hop/${x.id}`);
      assert(t.ma === 200 && t.kq.cha?.veTam === true && t.kq.cha.trangThai === 'mo' && !t.kq.cha.viecChon, `tuyến: ${t.ma} ${JSON.stringify(t.kq?.cha)}`);
      assert(JSON.stringify(t.kq.buoc.map((b: any) => [b.khoa, b.ten, b.ngay])) === JSON.stringify([['len_sos', t.kq.buoc[0].ten, TODAY], ['ve_tam', CHU, t.kq.buoc[1]?.ngay]]), `bước: ${JSON.stringify(t.kq.buoc)}`);

      const y = tam(2.5, 2); nhap(y.id, { writing1: 2.5, writing2: 2.5, reading: 4 }); huyLrw(y.id, ['listening']);
      await moTuyen(y.id);
      const theoDoi = (u: number) => { xoaNho(); return td.theoDoiTuyen(loadPrincipal(u)).tuyen.filter((z: any) => z.khoa === String(y.id)); };
      const buoc = cho(y.id), viec = con(y.id), gv = buoc.find((z) => z.kind === 'gvcn_meeting');
      await doi(y.id, 1, ['listening']);
      const lan: [string, any][] = [
        ['Hoàn thành bước GVCN', await goi(GVCN, `/giao-viec/phoi_hop/${gv.id}/hoan-thanh`, { xong: true })],
        ...await Promise.all(viec.map(async (z) => [`Hoàn thành ${z.l}`, await goi(P.admin.userId, `/giao-viec/${z.l}/${z.id}/hoan-thanh`, { xong: true, ketQua: 'Đã làm', noiDung: 'Đã làm' })] as [string, any])),
        ['Xác nhận bước', await goi(GVCN, `/phoi-hop-sos/${gv.id}/confirm`, { performedOn: TODAY, note: 'Đã gặp' })],
        ['Đưa lại bước', await goi(GVCN, `/phoi-hop-sos/${gv.id}/mo-lai`, {})],
      ];
      assert(lan.length === 6 && lan.every(([, r]) => r.ma === 409 && r.loi === CHU), lan.map(([k, r]) => `${k}: ${r.ma} ${r.loi}`).join(' | '));
      for (const z of [{ l: 'phoi_hop', id: gv.id }, ...viec]) { const r = await goi(P.admin.userId, `/giao-viec/${z.l}/${z.id}`); assert(r.ma === 200 && r.kq.mo === false, `mở panel ${z.l}: ${r.ma} ${r.loi} mo=${r.kq?.mo}`); }
      for (const u of VAI) assert(!theoDoi(u).length, `Đang theo dõi của ${u}: ${JSON.stringify(theoDoi(u))}`);
      huyLrw(y.id, ['listening']);
      const t2 = (await goi(GVCN, `/tuyen/phoi_hop/${y.id}`)).kq;
      assert(!t2.cha.veTam && !t2.buoc.some((b: any) => b.khoa === 've_tam'), 'chốt lại mà còn dòng SOS về tạm');
      const z = chot(); await moTuyen(z.id); await doi(z.id); nhap(z.id, { listening: 9, reading: 9, writing1: 9, writing2: 9, speaking: 9 });
      assert(kq(z.id).chot && !dong(z.id).some((b) => b.remove_reason_code === 'system_ve_tam') && !viecChinh(z.id)?.veTam && !viecSos(z.sid, z.id).length, `đạt rồi: ${JSON.stringify(dong(z.id).map((b) => [b.kind, b.status, b.remove_reason_code]))}`);
    });

    await checkAsync('62g-3c · xoá kỹ năng đã có điểm ở lượt đang SOS (một lần lưu: hết điểm rồi chốt lại): việc, hạn, tin đứng yên, không dòng "SOS về tạm" / "chốt lại"', async () => {
      const x = tam(); nhap(x.id, { listening: 4, reading: 4, writing1: 4, writing2: 4 }); await moTuyen(x.id);
      const chup = () => JSON.stringify([dong(x.id).map((b) => [b.id, b.status, b.han_chon, b.updated_at]), con(x.id), tinChuaDoc(x.id, x.sid).sort()]), truoc = chup();
      const r = await fetch(`${goc}/ke-hoach-test/dot`, { method: 'POST', headers: { 'content-type': 'application/json', cookie: phien.get(HEAD) ?? (await goi(HEAD, '/me'), phien.get(HEAD)!), 'x-xac-nhan': ['Kỹ năng đã có điểm — Xoá cả điểm?', 'Lượt đủ điểm, hệ thống sẽ chốt kết quả. Vẫn xoá?'].map(encodeURIComponent).join(',') }, body: JSON.stringify({ attemptId: x.id, kyNang: [{ skill: 'listening', bo: true }], hoanTac: true, force: true }) });
      const k: any = await r.json(); xoaNho();
      assert(r.status === 200 && kq(x.id).chot && kq(x.id).sosLevel, `xoá: ${r.status} ${k?.error} ${kq(x.id).chot}`);
      const lan = all("SELECT truong FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ? AND truong IN ('ve_tam', 'chot_lai')", x.id);
      assert(!lan.length && chup() === truoc, `${JSON.stringify(lan)}\n      ${truoc}\n      ${chup()}`);
    });

    await checkAsync('62g-6 · migrate: lượt đang kẹt (hết chốt mà còn việc SOS) về tạm một lần; bước đã ghi, Case đã đụng giữ; HV đã lưu trữ không đụng; chạy lại không đổi', async () => {
      const m: any = await import('../migrate/dot62g.ts');
      /** Như bản trước 62g: lịch về "chưa thi" mà không ai xét lại lượt. */
      const ket = (id: number) => { conn.prepare("UPDATE attempt_skills SET sit_status = 'scheduled' WHERE attempt_id = ? AND skill IN ('listening', 'reading', 'writing')").run(id); conn.prepare('DELETE FROM assessment_scores WHERE attempt_id = ? AND band IS NULL').run(id); assert(!kq(id).chot, 'dựng lượt kẹt'); };
      const a = chot(), b = chot(), c = chot(), z = chot(), du = chot();
      await moTuyen(b.id); await moTuyen(c.id, [BUOC_GV]);
      const ghi = cho(b.id).find((x) => x.kind === BUOC_GV); await goi(GVCN, `/giao-viec/phoi_hop/${ghi.id}/ket-qua`, { noiDung: 'Đã gặp HV' });
      conn.prepare("INSERT OR IGNORE INTO viec_ket_qua (loai, ref_id, noi_dung, sua_boi, sua_luc) VALUES ('phoi_hop', ?, 'Đã gặp HV', ?, ?)").run(ghi.id, GVCN, new Date().toISOString());
      for (const x of [a, b, c, z]) ket(x.id);
      conn.prepare('UPDATE students SET archived_at = ? WHERE id = ?').run(TODAY, z.sid);
      conn.prepare('DELETE FROM demo_config WHERE key = ?').run(m.KHOA_DOT62G); xoaNho();
      const giu = JSON.stringify([dong(z.id), dong(du.id)]), nk: string[] = [], lam = m.migrateDot62g(conn, nk).map((x: any) => x.attemptId); xoaNho();
      assert([a, b, c].every((x) => lam.includes(x.id)) && ![z, du].some((x) => lam.includes(x.id)) && nk.length === 1 && /^Đợt 62g: \d+ lượt/.test(nk[0]), `đổi ${lam} · ${nk}`);
      assert(!cho(a.id).length && cho(b.id).map((x) => x.id).join() === String(ghi.id) && !cho(c.id).length && theCua(c.id).trang_thai !== 'cho', `còn: a ${cho(a.id).length}, b ${cho(b.id).map((x) => x.kind)}, c ${cho(c.id).length}, thẻ ${theCua(c.id).trang_thai}`);
      assert(!viecSos(a.sid, a.id).length && !tinChuaDoc(a.id, a.sid).length && caseS(a.sid).tam === 1 && giu === JSON.stringify([dong(z.id), dong(du.id)]), `a: ${viecSos(a.sid, a.id)} ${tinChuaDoc(a.id, a.sid)} tạm ${caseS(a.sid).tam}`);
      const chup = () => JSON.stringify([a, b, c].map((x) => [dong(x.id), all('SELECT * FROM viec_giao_lan WHERE loai = ? AND ref_id = ?', 'sos', x.id)]));
      const mot = chup(); assert(!m.migrateDot62g(conn, []).length && chup() === mot, 'chạy lại (đã khoá)');
      conn.prepare('DELETE FROM demo_config WHERE key = ?').run(m.KHOA_DOT62G); assert(!m.migrateDot62g(conn, []).some((x: any) => [a, b, c].some((y) => y.id === x.attemptId)) && chup() === mot, 'gỡ khoá chạy lại vẫn không đổi');
      huyLrw(a.id); assert(cho(a.id).length === 1 && caseS(a.sid).chon_sos === 'cho' && viecSos(a.sid, a.id).length > 0, `chốt lại ${kq(a.id).chot}: ${JSON.stringify([cho(a.id).map((x) => x.kind), caseS(a.sid).chon_sos, viecSos(a.sid, a.id)])}`);
    });
  } finally {
    ph.TU_CHON.bat = true; xoaNho(); may.close();
  }
}
