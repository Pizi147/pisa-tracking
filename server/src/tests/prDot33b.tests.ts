/**
 * ĐỢT 33b (N469, chủ SP 25/12): PA bắt đầu TỪ NGÀY ÁP DỤNG ghi kết quả 4 tuần một lần, kỳ cuối còn dưới nửa kỳ thì gộp vào Kết quả cuối; PA đang chạy giữ
 * kỳ 2 tuần, không đổi một hạn nào.
 */
const T0 = '2027-01-04';   // Thứ Hai — "ngày 0" của bảng ví dụ trong kế hoạch 33b

/** Hàm thuần (không DB) — chạy riêng được bằng `node`. */
export function kiemHamHan33b(t: any, d: any, han: any, nguon: (() => any) | null = null) {
  const { check, assert } = t;
  const ng = (n: number) => d.addDaysIso(T0, n);
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} (mong ${JSON.stringify(b)})`);
  const goc = han.HAN_MAC_DINH_GOC;
  /** Ba bản như DB thật: gốc (2 tuần, thứ Ba) · Đợt 10 (thứ Năm) · Đợt 33b (4 tuần) áp từ `T0`. */
  const BAN = [{ id: 1, tu: '', v: goc }, { id: 2, tu: '2026-12-23', v: { ...goc, ghi_kq_pa: { kyTuan: 2, thu: 5 } } }, { id: 3, tu: T0, v: { ...goc, ghi_kq_pa: { kyTuan: 4, thu: 5 } } }];
  const voiBan = (fn: () => void) => () => { han.datNguonHan(() => BAN); try { fn(); } finally { han.datNguonHan(nguon); } };
  /** Mọi hạn ghi của một PA tới lần cuối (hạn đầu tiên sau mốc); không mốc → `n` hạn đầu. */
  const cacHan = (batDau: string, moc: string | null, n = 3) => {
    const ra: string[] = []; let sau: string | null = null;
    while (ra.length < n) { sau = d.hanKyGhiKetQua(batDau, sau, null, moc); ra.push(sau!); if (moc && sau! > moc) break; }
    return ra;
  };

  check('33b-1 · Bảng ví dụ: mốc ngày 13 / 34 / 41 / 48 / không mốc', voiBan(() => {
    for (const [moc, cho] of [[13, [17]], [34, [38]], [41, [45]], [48, [31, 52]], [null, [31, 59, 87]]] as const) {
      bang(cacHan(T0, moc === null ? null : ng(moc)), cho.map(ng), `mốc ${moc}`);
    }
  }));

  check('33b-2 · Ca biên: bắt đầu Chủ nhật, mốc giữa tuần, mốc trước kỳ đầu, đúng nửa kỳ, mốc trước ngày bắt đầu', voiBan(() => {
    bang(cacHan(ng(6), ng(48)), [31, 52].map(ng), 'bắt đầu Chủ nhật: cùng lưới với thứ Hai tuần đó');
    bang(cacHan(ng(6), ng(6)), [ng(10)], 'bắt đầu Chủ nhật, mốc cùng ngày');
    bang(cacHan(T0, ng(30)), [ng(38)], 'mốc là ngày thi thứ Tư');
    bang(cacHan(T0, ng(44)), [ng(52)], 'mốc còn 13 ngày sau hạn lưới: gộp');
    bang(cacHan(T0, ng(45)), [31, 52].map(ng), 'mốc còn đúng 14 ngày: không gộp');
    bang(cacHan(T0, ng(3)), [ng(10)], 'mốc ngay tuần đầu');
    bang(d.hanKyGhiKetQua(ng(7), null, null, T0), ng(17), 'mốc trước ngày bắt đầu: coi như mốc ở tuần bắt đầu, hạn không lùi trước ngày bắt đầu');
  }));

  check('33b-3 · Hạn trả về LUÔN sau `sau` (vòng N90 không treo), lưới sau hạn cuối cách đúng một kỳ', voiBan(() => {
    for (const bd of [0, 3, 6]) for (const moc of [null, 2, 13, 30, 34, 41, 45, 48, 62, 90]) for (let s = -5; s < 200; s++) {
      const h = d.hanKyGhiKetQua(ng(bd), ng(s), null, moc === null ? null : ng(moc));
      assert(h > ng(s), `bắt đầu ${bd}, mốc ${moc}, sau ${s}: trả ${h}, không tiến`);
    }
    bang([45, 72, 73].map((s) => d.hanKyGhiKetQua(T0, ng(s), null, ng(41))), [73, 73, 101].map(ng), 'sau hạn cuối (45): 73, 101…');
  }));

  check('33b-4 · PA bắt đầu trước ngày áp dụng: có mốc hay không, mọi hạn như công thức cũ', voiBan(() => {
    for (const [bd, lech] of [['2026-12-14', 1], ['2026-12-24', 3], ['2027-01-03', 3]] as const) {
      const t2 = d.mondayOfDate(bd);
      for (const moc of [null, d.addDaysIso(t2, 27), d.addDaysIso(t2, 41)]) for (let s = 0; s < 90; s++) {
        const sau = d.addDaysIso(bd, s);
        let k = 1; while (d.addDaysIso(t2, 14 * k + lech) <= sau) k++;
        bang(d.hanKyGhiKetQua(bd, sau, null, moc), d.addDaysIso(t2, 14 * k + lech), `PA ${bd}, sau ${sau}, mốc ${moc}`);
      }
    }
  }));

  check('33b-5 · PA một buổi của kỳ mới vẫn 1 tuần, không gộp', voiBan(() => {
    bang([1, 2, 3].map((k) => d.hanKyGhiKetQua(T0, k === 1 ? null : ng(7 * (k - 1) + 3), 1, ng(13))), [10, 17, 24].map(ng), 'kỳ 1 tuần');
  }));

  check('33b-6 · `hanKe`: ghi sớm / đúng / muộn khép đúng kỳ; ghi trước đầu kỳ thì giữ hạn', voiBan(() => {
    const ke = (h: number, ghi: number, moc: number | null) => d.hanKe(T0, ng(h), ng(ghi), null, moc === null ? null : ng(moc));
    bang(ke(31, 29, 48), ng(52), 'ghi sớm 2 ngày kỳ 1 → kỳ cuối 52');
    bang(ke(31, 33, 48), ng(52), 'ghi muộn kỳ 1 → 52');
    bang(ke(59, 20, null), ng(59), 'không mốc: ghi trước đầu kỳ giữ hạn');
    bang(ke(59, 28, null), ng(87), 'không mốc: ghi từ đầu kỳ khép kỳ');
  }));

  /** Dòng PA quy chế như DB: bắt đầu `T0`, hạn `h`, mốc `m`; `x` đè cột. */
  const pa = (h: number | null, m: number | null, x: any = {}) => ({ action_due: h === null ? null : ng(h), followup_due: m === null ? null : ng(m), started_date: T0, cycle_started_on: T0,
    so_buoi: null, preset: 1, closed_reason: null, moc_quy_che: 'until_next_mt', kind: 'tu_hoc', ky_4_tuan_tu: null, ...x });

  check('33b-7 · N90: kỳ cuối quá hạn 30 / 31 / 60 / 90 ngày sang kỳ kế theo hạn cuối, luôn tiến; kỳ giữa quá hạn sang đúng hạn gộp', voiBan(() => {
    for (const [qua, cho] of [[30, 45], [31, 73], [60, 101], [90, 129]]) bang(d.hanKqPaHieuLuc(pa(45, 41), ng(45 + qua)), ng(cho), `quá ${qua} ngày`);
    bang(d.hanKqPaHieuLuc(pa(31, 48), ng(62)), ng(52), 'kỳ 31 quá 31 ngày → hạn cuối 52');
    bang(d.hanKqPaHieuLuc(pa(45, 41, { kind: 'bo_tro_mien_phi' }), ng(200)), ng(45), 'bổ trợ miễn phí giữ hạn');
  }));

  check('33b-8 · Mốc chỉ gộp hạn khi tới mốc PA khép bằng Kết quả cuối: PA quy chế, PA được thay còn nợ; PA của GV bị kéo mốc thì không', voiBan(() => {
    bang(d.paKyCua(pa(31, 41)).moc, ng(41), 'quy chế');
    bang(d.paKyCua(pa(31, 41, { preset: 0, closed_reason: 'superseded' })).moc, ng(41), 'được thay');
    bang(d.paKyCua(pa(31, 41, { preset: 0 })).moc, null, 'PA của GV');
  }));

  const doi = (cu: any, sua: any, hn: number) => d.hanKhiDoiMoc(cu, { ...cu, ...sua }, ng(hn));
  const moc = (n: number | null) => ({ followup_due: n === null ? null : ng(n) });
  check('33b-9 · Mốc đổi khi kỳ CHƯA tới hạn: sớm, muộn, thành trống, từ trống có mốc, đã ghi kỳ 1, có xếp bù', voiBan(() => {
    for (const [h, m, m2, cho] of [[45, 41, 48, 31], [31, 48, 41, 45], [45, 41, null, 31], [31, null, 34, 38], [31, null, 48, 31], [31, 48, 13, 17], [38, null, 41, 45], [38, null, 90, 38], [38, 55, 45, 52]] as const) {
      bang(doi(pa(h, m), moc(m2), 10), ng(cho), `hạn ${h}, mốc ${m} → ${m2}`);
    }
    const ghi1 = pa(52, 48, { cycle_started_on: ng(29) });
    for (const [m2, hn, cho] of [[62, 40, 66], [90, 40, 59], [null, 40, 59], [41, 40, 45], [34, 40, 52], [30, 29, 38], [27, 29, 52]] as const) bang(doi(ghi1, moc(m2), hn), ng(cho), `đã ghi kỳ 1, mốc 48 → ${m2}, hôm nay ${hn}`);
  }));

  check('33b-10 · Mốc đổi khi kỳ ĐÃ tới hạn / quá hạn: giữ nguyên hạn; không hạn vẫn không hạn; PA bắt đầu trước ngày áp dụng không đổi', voiBan(() => {
    for (const [h, m, m2, hn] of [[45, 41, 48, 45], [45, 41, null, 50], [31, 48, 41, 31], [31, null, 34, 33]] as const) bang(doi(pa(h, m), moc(m2), hn), ng(h), `hạn ${h}, mốc ${m} → ${m2}, hôm nay ${hn}`);
    bang(doi(pa(null, 41), moc(48), 10), null, 'Case tạm: không hạn');
    const cu = pa(10, 41, { started_date: '2026-12-28', cycle_started_on: '2026-12-28' });
    for (const m2 of [null, 3, 13, 20, 60]) bang(doi(cu, moc(m2), 1), ng(10), `PA cũ, mốc → ${m2}`);
  }));

  check('33b-11 · PA của GV được gắn dấu quy chế / bị thay: hạn theo mốc vừa có; chỉ bị kéo mốc: hạn giữ', voiBan(() => {
    bang(doi(pa(31, null, { preset: 0 }), { preset: 1, ...moc(41) }, 10), ng(45), 'gắn dấu');
    bang(doi(pa(31, 10, { preset: 0 }), { closed_reason: 'superseded', ...moc(20) }, 20), ng(24), 'được thay');
    bang(doi(pa(31, 10, { preset: 0 }), moc(41), 20), ng(31), 'kéo mốc');
  }));

  check('33b-12 · Đạt kỳ vọng (MT kế chốt): hạn = muộn hơn giữa hạn đang có và ngày chốt + 2; kỳ giữa đang nợ giữ hạn; PA cũ giữ hạn', voiBan(() => {
    for (const [h, m, chot, cho, ten] of [[45, 41, 20, 45, 'chốt sớm'], [45, 41, 44, 46, 'chốt sát hạn'], [45, 41, 50, 52, 'chốt sau hạn cuối'], [31, 48, 20, 31, 'giữa kỳ 1'], [31, 48, 36, 31, 'kỳ 1 đang nợ'], [31, null, 36, 31, 'kỳ 1 đang nợ, chưa có mốc']] as const) {
      bang(d.hanKhiDat(pa(h, m), ng(chot)), ng(cho), ten);
    }
    bang(d.hanKhiDat(pa(null, 41), ng(20)), null, 'không hạn');
    bang(d.hanKhiDat(pa(10, 41, { started_date: '2026-12-28' }), ng(9)), ng(10), 'PA cũ');
  }));

  check('33b-13 · Ngày mở: sớm hơn giữa hạn − 2 và mốc + 1; đã chốt / được thay mở từ ngày mốc; PA cũ vẫn hạn − 2', voiBan(() => {
    const mo = (x: any) => d.moGhiKqTu(x.action_due, d.paKyCua(x));
    bang([mo(pa(45, 41)), mo(pa(31, 48)), mo(pa(52, 48)), mo(pa(31, null))], [42, 29, 49, 29].map(ng), 'kỳ 4 tuần');
    bang([mo(pa(45, 20, { moc_quy_che: 'dat_ky_vong' })), mo(pa(24, 20, { preset: 0, closed_reason: 'superseded' }))], [20, 20].map(ng), 'đã chốt');
    const cu = { started_date: '2026-12-28', cycle_started_on: '2026-12-28' };
    bang([mo(pa(24, 5, cu)), mo(pa(24, 5, { ...cu, moc_quy_che: 'dat_ky_vong' })), d.moGhiKqTu(ng(24))], [22, 22, 22].map(ng), 'PA cũ, không biết PA');
    bang([41, 42].map((n) => d.toiKyGhi(ng(45), ng(n), d.paKyCua(pa(45, 41)))), [false, true], '`toiKyGhi` cùng ngưỡng');
  }));

  check('33b-14 · Chữ kỳ: từ tuần của hạn trước (tuần bắt đầu PA) tới tuần trước tuần hạn; ghi muộn, đổi mốc, quay lại học không lệch; PA cũ hai tuần', voiBan(() => {
    const ky = (x: any) => d.kyGhiKetQua(x.action_due, ng(30), d.paKyCua(x));
    bang(ky(pa(31, 48)), 'W1–W4 JAN', 'kỳ 1');
    bang(ky(pa(45, 41)), 'W1 JAN – W2 FEB', 'gộp');
    for (const cs of [29, 31, 36]) bang(ky(pa(52, 48, { cycle_started_on: ng(cs) })), 'W1–W3 FEB', `kỳ cuối bị rút, lần trước ghi ngày ${cs}`);
    bang(ky(pa(52, 44, { cycle_started_on: ng(29), moc_quy_che: 'dat_ky_vong' })), 'W1–W3 FEB', 'đã chốt trước mốc');
    bang(ky(pa(94, null)), 'W2 MAR – W1 APR', 'quay lại học ngày 63: bốn tuần trước hạn');
    bang([d.kyGhiKetQua(ng(17), ng(1)), d.kyGhiKetQua(ng(17), ng(1), d.paKyCua(pa(17, 41, { started_date: '2027-01-01', cycle_started_on: '2027-01-01' })))], ['W1–W2 JAN', 'W1–W2 JAN'], 'hai tuần');
  }));

  check('33b-15 · "Ghi bù n kỳ" đếm bằng hàm hạn; PA cũ và PA một buổi như công thức cũ', voiBan(() => {
    const nhan = (x: any, hn: number) => d.nhanTuanGhiKetQua(x.action_due, ng(hn), d.paKyCua(x));
    bang([nhan(pa(31, null), 29), nhan(pa(31, null), 58).soKy, nhan(pa(31, null), 59)], [{ tieuDe: 'Kết quả PA · W1–W4 JAN', soKy: 1 }, 1, { tieuDe: 'Kết quả PA · W1 JAN – W4 FEB (ghi bù 2 kỳ)', soKy: 2 }], 'không mốc');
    bang([nhan(pa(45, 41), 72).soKy, nhan(pa(45, 41), 73).soKy, nhan(pa(31, 48), 52).soKy], [1, 2, 2], 'kỳ gộp, kỳ bị rút');
    const cu = { batDau: '2026-12-14' };
    bang([d.hanGhiBu(ng(3), ng(2), cu), d.hanGhiBu(ng(3), ng(17), cu), d.hanGhiBu(ng(3), ng(17), { ...cu, soBuoi: 1 })], [[3], [3, 17], [3, 10, 17]].map((x) => x.map(ng)), 'PA cũ');
    bang(d.nhanTuanGhiKetQua(ng(3), ng(17), cu), d.nhanTuanGhiKetQua(ng(3), ng(17)), 'PA cũ: chữ như không truyền PA');
  }));

  check('33b-16 · Tính lại hạn TỪ MỘT NGÀY (quay lại học, SOS chốt, chuyển lớp): số tuần theo ngày bắt đầu của CHÍNH PA — PA cũ sau ngày áp dụng vẫn hai tuần', voiBan(() => {
    const cu = { batDau: '2026-12-14' };
    bang([d.hanTuNgay(ng(23), cu), d.hanTuNgay(ng(23), { ...cu, soBuoi: 1 }), d.hanTuNgay(ng(23), { ...cu, moc: ng(27) })], [38, 31, 38].map(ng), 'PA cũ: tuần của ngày + 2 tuần, một buổi + 1 tuần, không gộp');
    bang(d.hanTuNgay('2026-12-15', cu), d.hanKyGhiKetQua('2026-12-15'), 'trước ngày áp dụng: đúng công thức cũ');
    const m = { batDau: T0 };
    bang([d.hanTuNgay(ng(65), m), d.hanTuNgay(ng(65), { ...m, soBuoi: 1 })], [94, 73].map(ng), 'PA mới: đủ bốn tuần từ ngày quay lại');
    bang([d.hanTuNgay(ng(9), { ...m, moc: ng(48) }), d.hanTuNgay(ng(9), { ...m, moc: ng(41) }), d.hanTuNgay(ng(65), { ...m, moc: ng(41) })], [52, 45, 94].map(ng), 'còn mốc thì gộp theo mốc; mốc đã qua thì đủ một kỳ');
  }));
}

/** Phần có DB: mỗi ca dựng trong một giao dịch rồi cuộn lại; đồng hồ là `demo_date`. */
export async function runPrDot33bTests(t: any) {
  const { check, assert, conn, P, classId } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const han: any = await import('../../../shared/domain/hanMacDinh.ts');
  console.log('\nĐỢT 33b · Kết quả PA 4 tuần một lần, chỉ PA mới (N469)');
  const ch: any = await import('../platform/cauHinh.ts');
  kiemHamHan33b(t, d, han, ch.dsBanHan);

  const mg: any = await import('../migrate/prDot33bKqPa.ts');
  const attempts: any = await import('../fasttrack/attempts.ts');
  const skillSchedule: any = await import('../fasttrack/skillSchedule.ts');
  const sosAuto: any = await import('../cases/sosAuto.ts');
  const cases: any = await import('../cases/cases.ts');
  const hcl: any = await import('../cases/hanChuyenLop.ts');
  const mywork: any = await import('../worklist/mywork.ts');
  const metrics: any = await import('../worklist/metrics.ts');
  const tongQuan: any = await import('../worklist/tongQuan.ts');
  const profile: any = await import('../students/profile.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { kyGhi } = cases;   // N151: bộ kiểm tắt chặn kỳ sau seed, ở đây bật như máy chủ thật
  const { getConfig, setConfig, demoToday } = await import('../demoConfig.ts');
  const { xoaNho, trongBoNho } = await import('../platform/nguCanhRequest.ts');
  const { tieuChiThu } = await import('../seed/tieuChiThu.ts');
  const { emailThu } = await import('../seed/emailThu.ts');
  const { duXacNhan } = await import('./luotThu.ts');

  const ng = (n: number) => d.addDaysIso(T0, n) as string;
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} (mong ${JSON.stringify(b)})`);
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const NGAY_GOC = getConfig('demo_date');
  const sang = (ngay: string) => { setConfig('demo_date', ngay); xoaNho(); };
  const themBan = (ds: [string, number][]) => {
    conn.exec(`DELETE FROM cau_hinh_phien_ban WHERE loai = 'han_mac_dinh'`);
    /* 17:00 UTC hôm trước = 00:00 giờ VN ngày hiệu lực. */
    for (const [tu, kyTuan] of ds) conn.prepare(`INSERT INTO cau_hinh_phien_ban (loai, du_lieu, tao_luc) VALUES ('han_mac_dinh', ?, ?)`)
      .run(JSON.stringify({ ...han.HAN_MAC_DINH_GOC, ghi_kq_pa: { kyTuan, thu: 5 } }), `${d.addDaysIso(tu, -1)}T17:00:00.000Z`);
    ch.xoaNhoHan(); xoaNho();
  };
  /** Một giao dịch rồi cuộn lại, "hôm nay" = `homNay`; PA bắt đầu từ `T0` ghi 4 tuần một lần. */
  const thu = <T>(homNay: string, fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    const chanCu = kyGhi.chan; kyGhi.chan = true;
    try { themBan([['2026-01-05', 2], [T0, 4]]); sang(homNay); return fn(); } finally { kyGhi.chan = chanCu; conn.exec('ROLLBACK'); setConfig('demo_date', NGAY_GOC); ch.xoaNhoHan(); xoaNho(); }
  };
  const loi = (fn: () => unknown): any => { try { fn(); return null; } catch (e) { return e; } };

  // ------------------------------------------------------------------ Migrate, PA đang chạy
  const cns = all('SELECT id FROM branches ORDER BY id').map((r) => r.id as number);
  const motPa = () => JSON.stringify([all('SELECT * FROM case_interventions ORDER BY id'), all('SELECT * FROM case_followups ORDER BY id')]);
  const soNghiaVu = (hn: string) => { xoaNho(); return trongBoNho(() => [...metrics.nghiaVuKetQuaPa(P.admin, cns, hn).ct.entries()]) as [number, any][]; };
  const viecKq = () => { xoaNho(); return (trongBoNho(() => mywork.myWork(P.admin, { nguoi: 'tat-ca', tachCuaToi: true, kemQuaHan30: true }).items) as any[]).filter((x) => x.group === 'ghi_ket_qua_pa'); };
  const soBan = () => one(`SELECT COUNT(*) n FROM cau_hinh_phien_ban WHERE loai = 'han_mac_dinh'`).n as number;

  check('33b-20 · Migrate: thêm đúng một bản hạn 2 → 4 tuần áp từ hôm sau, chạy hai lần như một lần; mọi PA, mọi lần ghi giữ từng cột', () => thu(NGAY_GOC, () => {
    themBan([['2026-01-05', 2]]); conn.prepare('DELETE FROM demo_config WHERE key = ?').run(mg.KHOA_PR_DOT33B);
    const truoc = motPa(), hn = demoToday(), ap: string[] = [];
    mg.migratePrDot33bKqPa(conn, ap); ch.xoaNhoHan();
    bang([soBan(), d.hanTai('ghi_kq_pa', hn), d.hanTai('ghi_kq_pa', d.addDaysIso(hn, 1)), getConfig(mg.KHOA_PR_DOT33B)], [2, { kyTuan: 2, thu: 5 }, { kyTuan: 4, thu: 5 }, d.addDaysIso(hn, 1)], 'một bản, áp hôm sau');
    const n = ap.length;
    sang(d.addDaysIso(hn, 9)); mg.migratePrDot33bKqPa(conn, ap); ch.xoaNhoHan();
    bang([soBan(), ap.length, getConfig(mg.KHOA_PR_DOT33B)], [2, n, d.addDaysIso(hn, 1)], 'chạy lần hai, chín ngày sau');
    assert(motPa() === truoc, 'không đổi một cột nào của PA / lần ghi');
  }));

  check('33b-21 · Migrate: Quản trị đã tự đặt 3 tuần → giữ số của Quản trị, vẫn ghi khoá (không hỏi lại)', () => thu(NGAY_GOC, () => {
    themBan([['2026-01-05', 3]]); conn.prepare('DELETE FROM demo_config WHERE key = ?').run(mg.KHOA_PR_DOT33B);
    mg.migratePrDot33bKqPa(conn, []); ch.xoaNhoHan();
    bang([soBan(), d.hanTai('ghi_kq_pa', d.addDaysIso(demoToday(), 1)).kyTuan, !!getConfig(mg.KHOA_PR_DOT33B)], [1, 3, true], 'giữ 3');
  }));

  /* PA đã xác nhận mà ngày bắt đầu ở tương lai (≥ ngày áp dụng) là PA kỳ mới theo luật N469: hạn đang có giữ, kỳ sau 4 tuần — không nằm trong phép so này. */
  check('33b-22 · PA bắt đầu trước ngày áp dụng: sổ nghĩa vụ và việc Kết quả PA bằng nhau từng dòng trước / sau migrate, hôm nay và 45 ngày sau', () => thu(NGAY_GOC, () => {
    themBan([['2026-01-05', 2]]); conn.prepare('DELETE FROM demo_config WHERE key = ?').run(mg.KHOA_PR_DOT33B);
    const hn = demoToday(), moc = [hn, d.addDaysIso(hn, 45)];
    const tuongLai = new Set(all('SELECT id FROM case_interventions WHERE started_date > ?', hn).map((r) => r.id));
    const chup = () => moc.map((m) => { sang(m); return JSON.stringify([soNghiaVu(m).filter(([, x]) => !tuongLai.has(x.iv)), viecKq().filter((x) => !tuongLai.has(x.paId))]); });
    const truoc = chup();
    assert(soNghiaVu(hn).length > 0 && viecKq().length > 0, 'tiền đề: bộ demo có nghĩa vụ và việc Kết quả PA');
    sang(hn); mg.migratePrDot33bKqPa(conn, []); ch.xoaNhoHan();
    const sau = chup();
    moc.forEach((m, i) => {
      const [a, b] = [JSON.parse(truoc[i]), JSON.parse(sau[i])], khac = (x: any[], y: any[]) => x.map((r) => JSON.stringify(r)).filter((r) => !y.some((q) => JSON.stringify(q) === r)).slice(0, 2);
      assert(sau[i] === truoc[i], `lệch ngày ${m}: sổ ${khac(a[0], b[0])} → ${khac(b[0], a[0])} · việc ${khac(a[1], b[1])} → ${khac(b[1], a[1])}`);
    });
  }));

  // ------------------------------------------------------------------ HV có MT1 (tuần trước T0), MT2 (Chủ nhật = ngày 41), MT3
  const QL = P.mbManager;
  const lop = classId('MB FT 101');
  const tuanMt = (n: number) => [-7, 35, 63][n - 1];
  for (let k = -7; k <= 70; k += 7) week.ensurePeriod(ng(k));
  const sid = intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: 'Đợt ba ba HV', target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: 'dot-33b-hv' }).studentIds[0] as number;
  const mt = all(`SELECT id, attempt_no FROM assessment_attempts WHERE student_id = ? AND kind = 'mock' AND attempt_no >= 1 ORDER BY attempt_no`, sid) as { id: number; attempt_no: number }[];
  const MT = (n: number) => mt.find((x) => x.attempt_no === n)!.id;
  /** Xếp MT`n` vào tuần của ngày `k`, rồi lần đọc sau điền lại mốc như máy chủ (`dienMocQuyChe`). */
  const xepMt = (n: number, k: number) => {
    const ky = week.ensurePeriod(ng(k)).id;
    conn.prepare('UPDATE attempt_skills SET planned_period_id = ? WHERE attempt_id = ?').run(ky, MT(n));
    conn.prepare('UPDATE assessment_attempts SET planned_period_id = ? WHERE id = ?').run(ky, MT(n));
    xoaNho(); sosAuto.dienMocQuyChe({ studentId: sid }); xoaNho();
  };
  const dungHv = () => {
    assert(mt.length >= 3, `tiền đề: HV có MT1–MT3: ${JSON.stringify(mt)}`);
    conn.prepare('UPDATE learning_cycles SET exam_date = NULL, exam_period_id = NULL, exam_month = NULL WHERE student_id = ?').run(sid);
    for (const n of [1, 2, 3]) {
      const a = one('SELECT * FROM assessment_attempts WHERE id = ?', MT(n));
      skillSchedule.ensureSkillRows(a.id);
      conn.prepare(`UPDATE attempt_skills SET sit_status = 'scheduled', required = 1 WHERE attempt_id = ?`).run(a.id);
      conn.prepare(`UPDATE assessment_attempts SET status = 'planned', lich_su = 0, target_at_attempt = ? WHERE id = ?`).run(6.5 + d.expectationDelta(n, attempts.routeCuaLuot(a)), a.id);
      xepMt(n, tuanMt(n));
    }
  };
  const nhom = (s: string) => d.issuesForTopic(s).filter((i: any) => !d.laKhac(i.code)).slice(0, 2).map((i: any) => i.code) as string[];
  const diem = (n: number, s: string, band: number, ngay: string) => {
    const so = s === 'listening' || s === 'reading' ? { band } : { criteria: tieuChiThu(band) };
    attempts.saveScore(QL, MT(n), s, { ...so, nhanXet: `Nhận xét ${s}: làm chậm, sai dạng bài quen thuộc.`, ...(band < 6.5 ? { nhomNguyenNhan: nhom(s) } : {}) }, ngay);
    xoaNho();
  };
  /** Chốt MT`n` ở SOS 0 / 1 / 3 vào ngày `ngay` (SOS 1: chỉ Listening dưới). */
  const cham = (n: number, sos: 0 | 1 | 3, ngay: string) => {
    diem(n, 'listening', sos ? 3 : 7, ngay);
    diem(n, 'reading', sos === 3 ? 5 : 7, ngay); diem(n, 'writing1', 7, ngay); diem(n, 'writing2', 7, ngay); diem(n, 'speaking', sos === 3 ? 5 : 7, ngay);
  };
  const caseL = () => one(`SELECT * FROM sos_cases WHERE student_id = ? AND topic = 'listening' AND status != 'done' ORDER BY id`, sid);
  const iv = (id: number) => one('SELECT * FROM case_interventions WHERE id = ?', id);
  const cho = (caseId: number) => one(`SELECT * FROM case_interventions WHERE case_id = ? AND preset = 1 AND status = 'planned' AND confirmed_at IS NULL ORDER BY id`, caseId);
  const xacNhan = (id: number, them: Record<string, unknown> = {}) => {
    sosAuto.xacNhanPaQuyChe(QL, id, { ...duXacNhan(conn, id, { description: 'Theo đề cương, GV kiểm tra hằng tuần và ghi chú tiến bộ.' }), ...them });
    xoaNho();
    return iv(id);
  };
  /** MT1 SOS 3 → PA Học Tutor "đến MT2", xác nhận hôm nay. */
  const paTutor = (sos: 1 | 3 = 3) => { dungHv(); cham(1, sos, ng(-3)); const c = caseL(); return { c, pa: xacNhan(cho(c.id).id) }; };
  const hm = (id: number) => { const x = iv(id); return [x.action_due, x.followup_due]; };
  /** PA "đến lúc thi" (đường có sẵn tự dời mốc khi đổi lịch): đặt ngày thi = ngày `k`, lần đọc sau điền lại mốc và hạn. */
  const doiNgayThi = (id: number, k: number) => {
    conn.prepare(`UPDATE case_interventions SET moc_quy_che = 'until_exam' WHERE id = ?`).run(id);
    conn.prepare('UPDATE learning_cycles SET exam_date = ? WHERE student_id = ?').run(ng(k), sid);
    xoaNho(); sosAuto.dienMocQuyChe({ studentId: sid }); xoaNho();
  };
  const viecCua = (id: number) => (mywork.myWork(QL, { nguoi: 'tat-ca' }).items as any[]).find((x) => x.key === `action:${id}`);
  const kq = { outcome: 'partial', note: 'HV làm đủ bài nghe, còn sai Part 3.', buoi: [{ tutor: 'Tutor Thử', nhanXet: 'Chữa Part 3, HV nghe lại hai lần.' }] };
  const anh = () => JSON.stringify(all(`SELECT * FROM case_interventions WHERE case_id IN (SELECT id FROM sos_cases WHERE student_id = ?) ORDER BY id`, sid).map(({ updated_at: _, ...x }) => x));

  check('33b-23 · Xác nhận PA: ngày áp dụng → 4 tuần, kỳ cuối gộp về thứ Năm sau tuần MT2; hôm trước ngày áp dụng → vẫn hai tuần', () => {
    thu(T0, () => bang(hm(paTutor().pa.id), [ng(45), ng(41)], 'bắt đầu ngày áp dụng'));
    thu(ng(-1), () => bang(hm(paTutor().pa.id), [ng(10), ng(41)], 'bắt đầu hôm trước'));
  });

  check('33b-24 · Một PA, một hạn ở mọi nơi: chưa mở tới hết ngày mốc, mở từ hôm sau mốc; ghi sớm bị chặn; lần ghi đó là Kết quả cuối, PA khép', () => thu(T0, () => {
    const { c, pa } = paTutor();
    sang(ng(41));
    const e = loi(() => cases.updateResult(QL, pa.id, kq));
    assert(e?.status >= 400 && e.status < 500 && !viecCua(pa.id), `ngày mốc: chưa có việc, chưa ghi được: ${e?.status}`);
    sang(ng(42));
    const x = cases.caseDetail(QL, c.id).interventions.find((i: any) => i.id === pa.id);
    const v = viecCua(pa.id);
    bang([v?.due, x.actionDue, x.lanCuoi, d.kyGhiKetQua(v.due, ng(42), v.ky)], [ng(45), ng(45), true, 'W1 JAN – W2 FEB'], 'Công việc, panel Case');
    const hs = profile.studentProfile(QL, sid).dauHoSo.viec, dong = [...(hs.cuaBan ?? []), ...(hs.nguoiKhac ?? [])].filter((y: any) => String(y.key).includes(String(pa.id)) && y.han === ng(45));
    assert(dong.length === 1, `hồ sơ HV: đúng một việc hạn ${ng(45)}: ${JSON.stringify([...(hs.cuaBan ?? []), ...(hs.nguoiKhac ?? [])].map((y: any) => [y.key, y.han]))}`);
    cases.updateResult(QL, pa.id, kq); xoaNho();
    bang([iv(pa.id).status, iv(pa.id).closed_reason], ['completed', 'het_moc'], 'ghi xong');
  }));

  check('33b-25 · Quá hạn: Công việc, Tổng quan, sổ nghĩa vụ cùng hạn; quá 30 ngày sang kỳ kế 4 tuần, việc không mất', () => thu(T0, () => {
    const { pa } = paTutor();
    for (const [n, h] of [[46, 45], [75, 45], [76, 73]] as const) {
      sang(ng(n));
      const tq = metrics.metricSet(P.admin, 'pa-can-cap-nhat', {}) as any;
      const so = soNghiaVu(ng(n)).filter(([, x]) => x.iv === pa.id).map(([, x]) => x.han);
      bang([viecKq().find((x) => x.key === `action:${pa.id}`)?.due, tq.chiTiet?.get(pa.id)?.han, so], [ng(h), [ng(h)], n > 73 ? [ng(45), ng(73)] : [ng(45)]], `ngày ${n}`);
    }
  }));

  check('33b-26 · Mốc dài hơn: kỳ 1 (31), rồi Kết quả cuối (52); khối "PA đang chạy" của GV và Công việc không trùng PA', () => thu(T0, () => {
    const { pa } = paTutor();
    doiNgayThi(pa.id, 48);
    bang(hm(pa.id), [ng(31), ng(48)], 'mốc lùi một tuần');
    sang(ng(29)); cases.updateResult(QL, pa.id, kq); xoaNho();
    bang([hm(pa.id), iv(pa.id).status], [[ng(52), ng(48)], 'started'], 'ghi kỳ 1');
    const gv = all(`SELECT DISTINCT ta.user_id u FROM teacher_assignments ta WHERE ta.class_id = ? AND ta.status = 'active'`, lop).map((r) => loadPrincipal(r.u));
    for (const [n, chay] of [[48, 1], [49, 0]] as const) {
      sang(ng(n));
      const dangChay = gv.flatMap((p) => { xoaNho(); return tongQuan.sapToiCuaGv(p).paDangChay as any[]; }).filter((x) => x.paId === pa.id);
      bang([dangChay.length, !!viecCua(pa.id)], [chay, !chay], `ngày ${n}`);
    }
  }));

  check('33b-27 · Đổi lịch khi kỳ chưa tới: hạn theo mốc, đổi về chỗ cũ thì đúng lại cả hai cột; kỳ đang nợ thì chỉ mốc đổi; MT2 chưa xếp rồi mới xếp', () => {
    thu(T0, () => {
      const { pa } = paTutor();
      doiNgayThi(pa.id, 41); bang(hm(pa.id), [ng(45), ng(41)], 'tiền đề');
      sang(ng(5));
      doiNgayThi(pa.id, 13); bang(hm(pa.id), [ng(17), ng(13)], 'sớm');
      doiNgayThi(pa.id, 16); bang(hm(pa.id), [ng(24), ng(16)], 'ngày thi giữa tuần');
      doiNgayThi(pa.id, 48); bang(hm(pa.id), [ng(31), ng(48)], 'muộn');
      doiNgayThi(pa.id, 41); bang(hm(pa.id), [ng(45), ng(41)], 'về như cũ');
      sang(ng(45)); doiNgayThi(pa.id, 55); bang(hm(pa.id), [ng(45), ng(55)], 'đúng ngày hạn: giữ hạn');
      sang(ng(47)); doiNgayThi(pa.id, 62); bang(hm(pa.id), [ng(45), ng(62)], 'quá hạn: giữ hạn');
    });
    thu(T0, () => {
      dungHv(); cham(1, 3, ng(-3));
      conn.prepare('UPDATE attempt_skills SET planned_period_id = NULL WHERE attempt_id = ?').run(MT(2)); conn.prepare('UPDATE assessment_attempts SET planned_period_id = NULL WHERE id = ?').run(MT(2)); xoaNho();
      const pa = xacNhan(cho(caseL().id).id);
      bang(hm(pa.id), [ng(31), null], 'MT2 chưa xếp: theo lưới');
      sang(ng(5)); xepMt(2, 35); bang(hm(pa.id), [ng(45), ng(41)], 'xếp MT2: gộp');
    });
  });

  check('33b-28 · MT2 đạt: mở Kết quả cuối ngay; hạn = muộn hơn giữa hạn đang có và ngày chốt + 2', () => {
    for (const [chot, h] of [[37, 45], [44, 46], [50, 52]] as const) thu(T0, () => {
      const { pa } = paTutor();
      sang(ng(chot)); cham(2, 0, ng(chot));
      bang([hm(pa.id)[0], viecCua(pa.id)?.due, iv(pa.id).moc_quy_che], [ng(h), ng(h), d.MOC_DAT_KY_VONG], `chốt ngày ${chot}`);
      cases.updateResult(QL, pa.id, kq);
      bang(iv(pa.id).status, 'completed', `ghi ngay ngày ${chot}`);
    });
    thu(ng(-1), () => {
      const { pa } = paTutor();
      const h = hm(pa.id)[0];
      sang(ng(5)); xepMt(2, 0); cham(2, 0, ng(5));
      bang([hm(pa.id)[0], iv(pa.id).moc_quy_che], [h, d.MOC_DAT_KY_VONG], 'PA cũ: giữ hạn như nay');
    });
  });

  check('33b-29 · MT2 còn SOS → Chạy thêm / Thay: hạn PA cũ theo mốc mới; Hoàn tác trả đúng cả hạn lẫn mốc', () => {
    for (const chon of ['them', 'thay'] as const) thu(T0, () => {
      const { c, pa } = paTutor(1);
      const dau = hm(pa.id);
      sang(ng(25)); xepMt(2, 21); cham(2, 3, ng(25));
      const q = cho(c.id), truoc = anh();
      bang(hm(pa.id), dau, 'MT2 còn SOS: PA cũ chưa đổi');
      const moi = xacNhan(q.id, { chon, ...(chon === 'thay' ? { thayIds: [pa.id] } : {}) });
      const s = iv(pa.id);
      if (chon === 'them') bang([s.followup_due, s.action_due], [moi.followup_due, d.hanKhiDoiMoc(pa, s, ng(25))], 'Chạy thêm: kéo mốc và hạn');
      else assert(s.closed_reason === 'superseded' && s.followup_due <= ng(25) && s.action_due > ng(25) && !!viecCua(pa.id), `Thay: còn nợ Kết quả cuối, mở ghi ngay: ${JSON.stringify(hm(pa.id))}`);
      assert(JSON.stringify(hm(pa.id)) !== JSON.stringify(dau), `${chon}: tiền đề, hai cột có đổi`);
      sosAuto.hoanTacXacNhanPa(QL, q.id); xoaNho();
      assert(anh() === truoc, `${chon}: Hoàn tác, trước = sau`);
    });
  });

  check('33b-30 · Đổi Số buổi 1 ↔ nhiều: kỳ 1 tuần rồi về đúng hạn gộp', () => thu(T0, () => {
    const { pa } = paTutor();
    sang(ng(2));
    cases.suaPa(QL, pa.id, { soBuoi: 1 }); xoaNho(); bang(hm(pa.id), [ng(10), ng(41)], 'một buổi');
    cases.suaPa(QL, pa.id, { soBuoi: 4 }); xoaNho(); bang(hm(pa.id), [ng(45), ng(41)], 'bốn buổi');
  }));

  check('33b-31 · Vắng xếp bù: hạn và mốc cùng +7 ngày; Hoàn tác trả cả hai', () => thu(T0, () => {
    const { pa } = paTutor(), dau = hm(pa.id);
    cases.xepBuPa(QL, pa.id); xoaNho(); bang(hm(pa.id), [ng(52), ng(48)], 'xếp bù');
    cases.xepBuPa(QL, pa.id, { lui: true }); xoaNho(); bang(hm(pa.id), dau, 'Hoàn tác');
  }));

  check('33b-32 · Nghỉ rồi quay lại: PA mới còn mốc thì gộp theo mốc, mốc đã qua thì đủ bốn tuần; PA cũ cũng bốn tuần (Đợt 35a, chủ SP 25/12)', () => {
    thu(T0, () => {
      const { pa } = paTutor();
      sang(ng(20)); sosAuto.datLaiHanCase(sid, ng(20)); bang(hm(pa.id)[0], ng(45), 'quay lại ngày 20');
      sang(ng(65)); sosAuto.datLaiHanCase(sid, ng(65)); bang(hm(pa.id)[0], ng(94), 'quay lại sau mốc');
    });
    thu(ng(-1), () => {
      const { pa } = paTutor();
      sang(ng(20)); sosAuto.datLaiHanCase(sid, ng(20)); bang(hm(pa.id)[0], ng(45), 'PA cũ quay lại sau ngày áp dụng');
    });
  });

  check('33b-33 · Chuyển lớp: kỳ chưa tới tính lại theo mốc, kỳ quá hạn giữ; GV cũ giữ Case tới khi ghi kỳ chứa ngày chuyển', () => {
    thu(T0, () => {
      const { c, pa } = paTutor();
      const giu = (n: number) => !hcl.kyCuoiXong([{ caseId: c.id, moc: ng(n) }]).has(c.id);
      bang([giu(14), giu(0)], [true, false], 'chuyển giữa kỳ: GV cũ còn kỳ; PA bắt đầu từ ngày chuyển: không');
      hcl.datLaiHanKhiChuyenLop([{ caseId: c.id, nguoiCu: QL.userId }], ng(14), null); bang(hm(pa.id)[0], ng(45), 'chưa tới hạn: vẫn hạn gộp');
      hcl.datLaiHanKhiChuyenLop([{ caseId: c.id, nguoiCu: QL.userId }], ng(47), null); bang(hm(pa.id)[0], ng(45), 'quá hạn: giữ (N83)');
    });
    thu(T0, () => {
      const { c, pa } = paTutor(); doiNgayThi(pa.id, 48);
      sang(ng(30)); cases.updateResult(QL, pa.id, kq); xoaNho();
      bang([hm(pa.id)[0], hcl.kyCuoiXong([{ caseId: c.id, moc: ng(14) }]).has(c.id)], [ng(52), true], 'đã ghi kỳ chứa ngày chuyển: thả');
    });
  });

  check('33b-34 · PA của GV không có mốc quy chế: bốn tuần theo lưới, sổ đếm đúng hạn theo lưới đó', () => thu(T0, () => {
    const { c } = paTutor();
    cases.recordIntervention(QL, c.id, { kind: 'extra_homework', description: 'Bài nghe thêm mỗi tuần, GV chữa trên lớp.', status: 'started', performerSelf: true }); xoaNho();
    const g = one(`SELECT * FROM case_interventions WHERE case_id = ? AND preset = 0 ORDER BY id DESC`, c.id);
    bang(g.action_due, ng(31), 'kỳ 1');
    sang(ng(31)); cases.updateResult(QL, g.id, kq); xoaNho();
    sang(ng(60));
    bang([iv(g.id).action_due, soNghiaVu(ng(60)).filter(([, x]) => x.iv === g.id).map(([, x]) => [x.han, x.ghi])], [ng(59), [[ng(31), ng(31)], [ng(59), null]]], 'kỳ 2 và sổ');
  }));

  check('33b-35 · Chữ kỳ theo chính PA: câu quy chế, câu Xác nhận PA, bản tiếng Anh', () => {
    assert(d.quyCheKetQuaPa(null, 4).chu.includes('Kỳ 4 tuần') && d.quyCheKetQuaPa(null).chu.includes('Kỳ 2 tuần'), d.quyCheKetQuaPa(null, 4).chu);
    assert(d.quyCheXacNhanPa(null, 4).chu.includes('4 tuần một lần') && d.quyCheXacNhanPa('05/01/27', 1).chu.includes('1 tuần một lần'), d.quyCheXacNhanPa(null, 4).chu);
  });

  check('33b-36 · PA xác nhận trước ngày lên bản, bắt đầu từ ngày áp dụng (N469, chốt 25/12): giữ hạn đang có, kỳ sau 4 tuần', () => {
    for (const [lenBan, keTiep] of [[true, 45], [false, 31]] as const) thu(ng(-5), () => {
      themBan([['2026-01-05', 2]]);
      dungHv(); cham(1, 3, ng(-7));
      const pa = xacNhan(cho(caseL().id).id, { batDau: T0 });
      bang([pa.started_date, ...hm(pa.id)], [T0, ng(17), ng(41)], 'xác nhận khi còn luật cũ');
      if (lenBan) themBan([['2026-01-05', 2], [T0, 4]]);
      sang(ng(17));
      bang([hm(pa.id)[0], viecCua(pa.id)?.due], [ng(17), ng(17)], 'lên bản: hạn đang có giữ');
      cases.updateResult(QL, pa.id, kq); xoaNho();
      bang(hm(pa.id), [ng(keTiep), ng(41)], lenBan ? 'kỳ sau 4 tuần, gộp vào Kết quả cuối' : 'đối chứng: không lên bản thì vẫn hai tuần');
    });
  });
}
