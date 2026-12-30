/**
 * PHÉP KIỂM ĐỢT 71n — dán bảng Thêm HV KHÔNG có dòng tiêu đề: cột điểm đọc theo vị trí nên L R W1 W2 S vào nhầm kỹ năng mà dòng vẫn "Sẵn sàng".
 * Không suy chắc được (số cột + kiểu giá trị giống hệt mẫu chung) → dòng KHÔNG sẵn sàng, ghi đang đọc ô nào vào đâu; sửa ô, "Đúng thứ tự cột" hoặc dán kèm
 * tiêu đề là thêm được. Chắc chắn: không có điểm, hoặc cùng cột với lần dán có tiêu đề ngay trước. Tên trong ca là tên giả.
 */
import { moDomGia } from './domGia.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrDot71nTests({ check, checkAsync, assert, conn, P, classId }: any) {
  console.log('\nĐợt 71n · dán bảng Thêm HV không tiêu đề');
  const intake: any = await import('../classes/intake.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const FT = classId('MB FT 101'), FOU = classId('MB FOU 12');
  let n = 0;
  /** Một dòng dán: Họ tên · Ngày sinh · Email · các ô sau. */
  const dong = (...o: (string | number)[]) => [`Thu 71n ${++n}`, '12/05/2010', emailThu(), ...o].join('\t');
  const doc = (lop: number, text: string, them: object = {}) => intake.parsePaste(text, { classId: lop, ...them });
  const xem = (lop: number, rows: any[]) => intake.previewIntake(P.admin, { classId: lop, rows }).rows as any[];
  const chuaChac = (x: any) => x.issues.filter((i: any) => i.muc === 'loi' && /^Chưa chắc cột điểm/.test(i.message));
  const sanSang = (x: any) => !x.issues.some((i: any) => i.muc === 'loi');

  check('71n-1 · không tiêu đề mà có điểm: mọi kiểu dán đều không "sẵn sàng", không được thêm, câu ghi đang đọc ô nào vào đâu', thu(() => {
    const kieu: [string, number, (string | number)[]][] = [
      ['Overall L R W1 W2 S', FT, [6, 6, 5.5, 5, 6, 6.5]],
      ['Overall L R W1 W2 S Target', FT, [6, 6, 5.5, 5, 6, 6.5, 7]],
      ['L R W1 W2 S', FT, [6, 5.5, 5, 6, 6.5]],
      ['L R W1 W2 S Target', FT, [6, 5.5, 5, 6, 6.5, 7]],
      ['L R W1 W2 W S', FT, [6, 5.5, 5, 6, 5.5, 6.5]],
      ['L R W S', FT, [6, 5.5, 5, 6]],
      ['L R W S Target', FT, [6, 5.5, 5, 6, 7]],
      ['mẫu chung đủ cột', FT, [6, 6, 5.5, 5, 6, 7, '05/2027', 0]],
      ['lớp thường L R W1 W2 S', FOU, [6, 5.5, 5, 6, 6.5]],
      ['lớp thường L R W S', FOU, [6, 5.5, 5, 6]],
    ];
    for (const [ten, lop, o] of kieu) {
      const r = doc(lop, dong(...o));
      assert(r.cach.chuaChac === true && r.rows[0].cotChuaChac === true, `${ten}: không đánh dấu ${JSON.stringify(r.rows[0])}`);
      const x = xem(lop, r.rows)[0];
      assert(chuaChac(x).length === 1 && !sanSang(x), `${ten}: vẫn sẵn sàng ${JSON.stringify(x.issues)}`);
      assert(intake.commitIntake(P.admin, { classId: lop, rows: r.rows, idempotencyKey: `71n-${++n}` }).added === 0, `${ten}: vẫn thêm được`);
    }
    const cau = chuaChac(xem(FT, doc(FT, dong(6, 6, 5.5, 5, 6, 6.5)).rows)[0])[0].message;
    assert(cau.endsWith('Overall 6 · L 6 · R 5.5 · W 5 · S 6 · Target 6.5'), `câu không nói W1 → W, S → Target: ${cau}`);
  }));

  check('71n-2 · không có điểm nào (chỉ Target / không gì) thì đọc chắc: sẵn sàng', thu(() => {
    for (const o of [[], ['', '', '', '', '', 6.5]]) {
      const r = doc(FT, dong(...o));
      assert(!r.cach.chuaChac && !r.rows[0].cotChuaChac && sanSang(xem(FT, r.rows)[0]), JSON.stringify(r.rows[0]));
    }
  }));

  check('71n-3 · dán lần hai không tiêu đề: cùng cột với lần dán có tiêu đề thì đọc đúng theo lần đó; khác số cột / sai kiểu thì vẫn chưa chắc', thu(() => {
    const dau = 'Họ và tên\tNgày sinh\tEmail\tL\tR\tW1\tW2\tS';
    const r1 = doc(FT, `${dau}\n${dong(6, 5.5, 5, 6, 6.5)}`);
    assert(!r1.cach.chuaChac && r1.rows[0].entryWriting1 === '5' && Array.isArray(r1.cach.cot), JSON.stringify(r1));
    const cotTruoc = r1.cach.cot;
    const r2 = doc(FT, dong(6, 5.5, 5, 6, 6.5), { cotTruoc });
    const x = r2.rows[0];
    assert(r2.cach.theoLanTruoc && !r2.cach.chuaChac && x.entryListening === '6' && x.entryReading === '5.5' && x.entryWriting1 === '5' && x.entryWriting2 === '6'
      && x.entrySpeaking === '6.5' && x.entryWriting === undefined && x.baselineScore === undefined && sanSang(xem(FT, r2.rows)[0]), JSON.stringify(r2));
    for (const [ten, them, o] of [
      ['thiếu một cột', { cotTruoc }, [6, 5.5, 5, 6]],
      ['ô điểm không phải band', { cotTruoc }, [6, 5.5, 55, 6, 6.5]],
      ['cột lạ gửi lên', { cotTruoc: ['fullName', 'xoa', null] }, [6, 5.5, 5, 6, 6.5]],
      ['người dùng bảo dòng đầu là học viên', { cotTruoc, coTieuDe: false }, [6, 5.5, 5, 6, 6.5]],
    ] as const) {
      const r = doc(FT, dong(...o), them);
      assert(!r.cach.theoLanTruoc && r.cach.chuaChac, `${ten}: ${JSON.stringify(r.cach)}`);
    }
  }));

  check('71n-4 · email chen giữa các cột: không dòng nào "sẵn sàng"', thu(() => {
    for (const o of [['Thu 71n E1', 6, 5.5, emailThu(), 5, 6], ['Thu 71n E2', emailThu(), 6, 5.5, 5, 6], ['Thu 71n E3', '12/05/2010', 6, emailThu(), 5.5, 5, 6]]) {
      const r = doc(FT, o.join('\t'));
      assert(!sanSang(xem(FT, r.rows)[0]), `${o.join(' · ')}: sẵn sàng ${JSON.stringify(r.rows[0])}`);
    }
  }));

  await checkAsync('71n-5 · lưới: "Đúng thứ tự cột" hoặc sửa một ô điểm thì dòng thêm được; lần dán sau gửi kèm cột của lần có tiêu đề', async () => {
    const gui: any[] = [];
    const dongLuoi = (x: string) => (x.startsWith('Họ') ? null : { fullName: x.replace(/^\?/, ''), entryListening: '6', ...(x.startsWith('?') ? { cotChuaChac: true } : {}) });
    const g = await moDomGia(`export { IntakePanel } from './modules/students/IntakePanel.tsx';`, { nhanh: 50, api: (_m, u, b) => {
      if (u === '/ref/classes') return [{ id: 1, code: 'MB FOU 1', programme_code: 'FOU', scoring_mode: 'ratio', branch_id: 1, start_date: '2026-12-07' }];
      if (u === '/intake/parse') { gui.push(b); const rows = b.text.split('\n').map(dongLuoi).filter(Boolean); const tieuDe = b.text.startsWith('Họ');
        return { rows, cotBoQua: [], cach: { coTieuDe: tieuDe, boQua: [], thuTu: ['fullName', 'entryListening'], cot: ['fullName', 'entryListening'], thua: 0, thieu: 0, chuaChac: rows.some((r: any) => r.cotChuaChac) } }; }
      if (u === '/intake/preview') return { rows: b.rows.map((r: any, i: number) => ({ row: i + 1, issues: r.cotChuaChac ? [{ row: i + 1, field: 'entryListening', message: 'Chưa chắc cột điểm. Đang đọc: L 6', muc: 'loi' }] : [] })), issues: [], tvv: [] };
      return null;
    } });
    await g.ve('IntakePanel', { defaultClass: { id: 1, code: 'MB FOU 1' }, onClose: () => {}, onDone: () => {} }); await g.yen(30);
    const dan = (s: string) => g.phat(g.go1('textarea'), 'paste', { clipboardData: { getData: () => s } });
    await dan('?A\n?B\n?C'); await g.yen(60);
    assert(g.chu().includes('0 dòng sẵn sàng') && g.chu().includes('Đúng thứ tự cột'), `chưa chắc mà báo sẵn sàng: ${g.chu().slice(0, 400)}`);
    await g.go(g.go1('input[aria-label="L dòng 2"]'), '7'); await g.yen(60);
    assert(g.chu().includes('1 dòng sẵn sàng'), 'sửa ô điểm của dòng mà chưa mở dòng');
    await g.bam('Đúng thứ tự cột'); await g.yen(60);
    assert(g.chu().includes('3 dòng sẵn sàng') && !g.chu().includes('Đúng thứ tự cột'), 'xác nhận rồi vẫn chặn');
    /* Làm theo lời nhắc "dán lại kèm tiêu đề": dòng chưa chắc của cùng HV được THAY, không nằm lại thành hai dòng. */
    await dan('?G'); await g.yen(60); await dan('Họ và tên\tL\nG'); await g.yen(60);
    const ten = g.doc.body.querySelectorAll('input').filter((x: any) => /^Họ và tên/.test(x.getAttribute('aria-label') ?? '')).map((x: any) => x.value).join();
    assert(ten === 'A,B,C,G' && g.chu().includes('4 dòng sẵn sàng'), `dán lại kèm tiêu đề: ${ten}`);
    await dan('E\nF'); await g.yen(30);
    assert(gui[gui.length - 1].cotTruoc?.join() === 'fullName,entryListening', `lần sau không gửi cột lần trước: ${JSON.stringify(gui[gui.length - 1])}`);
  });
}
