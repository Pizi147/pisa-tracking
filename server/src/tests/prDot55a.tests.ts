/**
 * Đợt 55a (N522 ②, ⑤, ⑪, chủ SP 27/12): HV hết SOS rồi SOS lại ghi "Tái diễn SOS" · người kiêm Head và CX thấy việc học thuật ở Công việc › Tất cả ·
 * chấm bù Final khi HV đã học tiếp chỉ ghi điểm. Mọi ca ghi chạy trong giao dịch cuộn lại.
 */
import { readFileSync } from 'node:fs';

export async function runPrDot55aTests(t: { check: any; assert: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string; classId: (c: string) => number }) {
  const { check, assert, conn, P } = t;
  console.log('\nĐợt 55a · N522: Tái diễn SOS, kiêm Head và CX, chấm bù Final');
  const d: any = await import('../../../shared/domain/index.ts');
  const i18n: any = await import('../../../shared/i18n/index.ts');
  const doc = (x: string) => readFileSync(x, 'utf8');
  /** Hai danh sách dài thì chỉ in phần lệch. */
  const lech = (a: unknown, b: unknown) => (Array.isArray(a) && Array.isArray(b) ? `thừa ${JSON.stringify(a.filter((x) => !b.includes(x)).slice(0, 4))} · thiếu ${JSON.stringify(b.filter((x) => !a.includes(x)).slice(0, 4))} · ` : '');
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${lech(a, b)}${JSON.stringify(a).slice(0, 300)} ≠ ${JSON.stringify(b).slice(0, 300)}`);

  // ------------------------------------------------------------------ Việc 1: Tái diễn SOS
  const mt = (id: number, sosLevel: number | null, them = {}) => ({ id, kind: 'mock', status: 'done', sosLevel, truot: ['listening', 'reading'], ...them });
  /** Cột "So với đợt trước" của từng đợt, cũ trước. */
  const cot = (...tl: any[]) => { const ds = d.dotSosCua(tl); return ds.map((x: any, i: number) => d.soDotSos(ds[i - 1] ?? null, x).loai); };
  check('Đ55a-1a · SOS, rồi một MT đủ điểm không SOS, rồi SOS lại → Tái diễn SOS, không so với đợt cũ; đợt kế tiếp lại so như thường', () => {
    bang(cot(mt(1, 2), mt(2, 0), mt(3, 1)), ['dau', 'tai-dien'], 'SOS2, không, SOS1');
    bang(cot(mt(1, 1), mt(2, 0), mt(3, 3, { thieu: ['speaking'], tam: true })), ['dau', 'tai-dien'], 'SOS lại khi MT mới còn thiếu điểm');
    bang(cot(mt(1, 2), mt(2, 0), mt(3, 1), mt(4, 2)), ['dau', 'tai-dien', 'nang-hon'], 'đợt sau tái diễn');
    const ds = d.dotSosCua([mt(1, 2), mt(2, 0), mt(3, 1)]);
    bang(d.soDotSos(ds[0], ds[1]), { loai: 'tai-dien', phu: null }, 'không kèm số so sánh');
  });
  check('Đ55a-1b · MT còn thiếu điểm, MT huỷ, Đầu vào, MT chưa kết luận không tính là đã hết SOS → so như trước', () => {
    for (const [ten, giua] of [['còn thiếu điểm', mt(2, 0, { thieu: ['speaking'] })], ['kết quả tạm', mt(2, 0, { tam: true })], ['đã huỷ', mt(2, 0, { status: 'cancelled' })], ['Đầu vào', mt(2, 0, { kind: 'mt0' })], ['chưa kết luận', mt(2, null)]] as const)
      bang(cot(mt(1, 2), giua, mt(3, 1)), ['dau', 'tien-bo'], ten);
    bang(cot(mt(1, 2), mt(3, 1)), ['dau', 'tien-bo'], 'liền nhau');
    bang(cot(mt(1, 0), mt(2, 1)), ['dau'], 'chưa từng SOS');
  });
  check('Đ55a-1c · nhãn dùng chung có bản tiếng Anh; máy chủ gửi cờ kết quả tạm của từng MT; bảng SOS đọc qua hàm chung', () => {
    assert(d.NHAN_SO_SOS['tai-dien'] === 'Tái diễn SOS', d.NHAN_SO_SOS['tai-dien']);
    assert(i18n.EN?.['Tái diễn SOS'] ?? /'Tái diễn SOS':/.test(doc('shared/i18n/en/dot55a.ts')), 'thiếu bản Anh');
    assert(/result\.provisional \? \{ tam: true/.test(doc('server/src/classes/classes.ts')), 'roster chưa gửi `tam`');
    assert(/\.sos-vach\.tai-dien/.test(doc('web/src/index.css')), 'vạch đợt cũ chưa có màu');
  });

  // ------------------------------------------------------------------ Việc 3: người kiêm Head và CX
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { myWork }: any = await import('../worklist/mywork.ts');
  const { viecTheoEmCuaLop }: any = await import('../classes/viecTheoEm.ts');
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const doc1 = <T = any>(fn: () => T): T => { xoaNho(); const x = fn(); xoaNho(); return x; };
  let seq = 0;
  const nguoi = (...roles: [string, string[]][]): any => {
    seq += 1;
    const id = accounts.createAccount(P.admin, { email: `dot55a.${seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-dot55a', fullName: `Thu D55a ${seq}`, roles: roles.map(([role, branches]) => ({ role, branches })) }).userId as number;
    return doc1(() => loadPrincipal(id));
  };
  const tatCa = (p: any): any[] => doc1(() => myWork(p, { nguoi: 'tat-ca', tachCuaToi: true }).items);
  const gon = (ds: any[]) => ds.map((i) => [i.key, i.ownerId, !!i.mine, !!i.lamThay, i.due, i.urgency].join('|')).sort();
  const MB = all("SELECT id FROM branches WHERE code = 'MB'")[0].id as number;

  check('Đ55a-3a · kiêm Head MB và CX toàn hệ thống: Tất cả hiện đúng các việc học thuật Head MB thường thấy, chi nhánh khác vẫn không', thu(() => {
    const kiem = nguoi(['manager', ['MB']], ['cx', []]), head = nguoi(['manager', ['MB']]);
    const a = tatCa(kiem), b = tatCa(head), ht = (ds: any[]) => ds.filter((i) => d.laViecHocThuat(i));
    assert(ht(b).some((i) => i.group === 'score') && ht(b).some((i) => i.group !== 'score'), 'dựng: Head MB phải có bài chấm và Case');
    bang(gon(ht(a)), gon(ht(b)), 'việc học thuật');
    assert(a.some((i) => i.cn !== null && i.cn !== MB), 'dựng: CX toàn hệ thống phải thấy việc chi nhánh khác');
    const coHead = new Set(b.map((i) => i.key)), sot = [...coHead].filter((k) => !a.some((i) => i.key === k));
    assert(!sot.length, `Head thường thấy mà người kiêm không thấy: ${sot.slice(0, 4).join(', ')}`);
  }));
  check('Đ55a-3b · CX không kiêm Head (CX thuần, GĐCN kiêm CX, GV kiêm CX): Tất cả vẫn không có việc học thuật của người khác', thu(() => {
    for (const vai of [[['cx', []]], [['cx', ['MB']], ['branch_director', ['MB']]], [['cx', []], ['teacher', ['MB']]]] as [string, string[]][][])
      bang(tatCa(nguoi(...vai)).filter((i) => !i.mine && d.laViecHocThuat(i)).map((i) => i.key), [], vai.map((v) => v[0]).join('+'));
  }));
  check('Đ55a-3c · Hồ sơ Lớp của người kiêm: số quá hạn, cột Công việc, việc theo HV như Head thường', thu(() => {
    const kiem = nguoi(['manager', ['MB']], ['cx', []]), head = nguoi(['manager', ['MB']]);
    let coSo = 0;
    for (const { id } of all("SELECT id FROM classes WHERE branch_id = ? AND status = 'active' ORDER BY id", MB)) {
      const a = doc1(() => viecTheoEmCuaLop(kiem, id)), b = doc1(() => viecTheoEmCuaLop(head, id));
      if (b.soQuaHanLop) coSo += 1;
      bang(a.soQuaHanLop, b.soQuaHanLop, `lớp ${id} số quá hạn`);
      bang(gon(a.cot ?? []), gon(b.cot ?? []), `lớp ${id} cột việc`);
      bang(Object.keys(a.theoEm), Object.keys(b.theoEm), `lớp ${id} theo HV`);
    }
    assert(coSo > 0, 'dựng: phải có lớp có việc quá hạn');
  }));
}
