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
    assert(r2.cach.theoLanTruoc && r2.cach.chuaChac && x.entryListening === '6' && x.entryReading === '5.5' && x.entryWriting1 === '5' && x.entryWriting2 === '6'
      && x.entrySpeaking === '6.5' && x.entryWriting === undefined && x.baselineScore === undefined, JSON.stringify(r2));
    assert(!sanSang(xem(FT, r2.rows)[0]) && sanSang(xem(FT, r2.rows.map((h: any) => ({ ...h, cotChuaChac: undefined })))[0]), 'đọc theo lần trước: một lần xác nhận là sẵn sàng');
    /* Bảng khác cùng số ô, cùng kiểu (Overall L R W S) — không được "sẵn sàng". */
    assert(!sanSang(xem(FT, doc(FT, dong(6, 6.5, 6, 5.5, 5), { cotTruoc }).rows)[0]), 'bảng khác cùng số cột mà sẵn sàng');
    const sai = doc(FT, `${dong(6, 5.5, 55, 6, 6.5)}\n${dong(6, 5.5, 5, 6, 6.5).split('\t').slice(0, -1).join('\t')}`, { cotTruoc });
    assert(sai.cach.theoLanTruoc && sai.rows[0].entryWriting1 === '55' && sai.rows[1].entryWriting2 === '6' && sai.rows[1].entrySpeaking === undefined,
      `một ô sai / một dòng thiếu ô cuối: cả lần dán rơi về mẫu chung ${JSON.stringify(sai.rows)}`);
    const o55 = xem(FT, sai.rows.map((h: any) => ({ ...h, cotChuaChac: undefined })))[0].issues.filter((i: any) => i.muc === 'loi');
    assert(o55.length === 1 && o55[0].field === 'entryWriting1', `ô 55 báo tại đúng ô: ${JSON.stringify(o55)}`);
    for (const [ten, them, o] of [
      ['thiếu một cột', { cotTruoc }, [6, 5.5, 5, 6]],
      ['cột lạ gửi lên', { cotTruoc: ['fullName', 'xoa', null] }, [6, 5.5, 5, 6, 6.5]],
      ['người dùng bảo dòng đầu là học viên', { cotTruoc, coTieuDe: false }, [6, 5.5, 5, 6, 6.5]],
    ] as const) {
      const r = doc(FT, dong(...o), them);
      assert(!r.cach.theoLanTruoc && r.cach.chuaChac, `${ten}: ${JSON.stringify(r.cach)}`);
    }
  }));

  check('71n-6 · cả lần dán có điểm thì dòng chỉ có ô rơi ra ngoài cột điểm cũng chưa chắc (chỉ S → Target, chỉ Target → Đã thi tới MT, lớp thường chỉ L)', thu(() => {
    for (const [ten, lop, day, le, doc1] of [
      ['Overall L R W1 W2 S, HV chỉ có S', FT, [6, 6, 5.5, 5, 6, 6.5], ['', '', '', '', '', 6], 'Target 6'],
      ['Overall L R W1 W2 W S Target, HV chỉ có Target', FT, [6, 6, 5.5, 5, 6, 5.5, 6.5, 7], ['', '', '', '', '', '', '', 6], 'Đã thi tới MT 6'],
      ['lớp thường L R W1 W2 S, HV chỉ có L', FOU, [6, 5.5, 5, 6, 6.5], [6, '', '', '', ''], 'Chưa đọc được ô điểm nào'],
    ] as const) {
      const r = doc(lop, `${dong(...day)}\n${dong(...le)}\n${dong()}`);
      assert(r.rows[1].cotChuaChac === true, `${ten}: dòng lẻ không đánh dấu ${JSON.stringify(r.rows[1])}`);
      assert(!r.rows[2].cotChuaChac, `${ten}: dòng không có ô nào sau Email mà bị đánh dấu`);
      const x = xem(lop, r.rows)[1];
      assert(chuaChac(x).length === 1 && !sanSang(x) && chuaChac(x)[0].message.includes(doc1), `${ten}: ${JSON.stringify(x.issues)}`);
    }
    const mot = doc(FOU, dong(6, '', '', '', ''));
    assert(!sanSang(xem(FOU, mot.rows)[0]), `lớp thường một HV chỉ có L: mất điểm mà sẵn sàng ${JSON.stringify(mot.rows[0])}`);
  }));

  check('71n-4 · email chen giữa các cột: không dòng nào "sẵn sàng"', thu(() => {
    for (const o of [['Thu 71n E1', 6, 5.5, emailThu(), 5, 6], ['Thu 71n E2', emailThu(), 6, 5.5, 5, 6], ['Thu 71n E3', '12/05/2010', 6, emailThu(), 5.5, 5, 6]]) {
      const r = doc(FT, o.join('\t'));
      assert(!sanSang(xem(FT, r.rows)[0]), `${o.join(' · ')}: sẵn sàng ${JSON.stringify(r.rows[0])}`);
    }
  }));

  /** Lưới thật, máy chủ là hàm đọc và xem trước thật. */
  const moLuoi = async () => {
    const lop = conn.prepare('SELECT id, code, programme_code, branch_id, start_date, route FROM classes WHERE id = ?').get(FT) as any;
    const gui: any[] = [];
    const g = await moDomGia(`export { IntakePanel } from './modules/students/IntakePanel.tsx';`, { nhanh: 50, api: (_m, u, b) => {
      if (u === '/ref/classes') return [{ ...lop, scoring_mode: 'ielts_band' }];
      if (u !== '/intake/parse' && u !== '/intake/preview') return null;
      xoaNho();
      if (u === '/intake/preview') return JSON.parse(JSON.stringify(intake.previewIntake(P.admin, b)));
      gui.push(b);
      return JSON.parse(JSON.stringify(intake.parsePaste(b.text, { classId: b.classId, coTieuDe: b.coTieuDe, cotTruoc: b.cotTruoc })));
    } });
    await g.ve('IntakePanel', { defaultClass: { id: FT, code: lop.code }, onClose: () => {}, onDone: () => {} }); await g.yen(30);
    const dan = async (s: string) => { await g.phat(g.go1('textarea'), 'paste', { clipboardData: { getData: () => s } }); await g.yen(60); };
    const ten = () => g.doc.body.querySelectorAll('input').filter((x: any) => /^Họ và tên/.test(x.getAttribute('aria-label') ?? '')).map((x: any) => x.value).join();
    const coSan = (k: number) => new RegExp(`(^|\\D)${k} dòng sẵn sàng`).test(g.chu());
    return { g, gui, dan, ten, coSan };
  };
  const tieuDe = 'Họ và tên\tL\tR\tW1\tW2\tS';
  const hv = (t: string) => [t, 6, 5.5, 5, 6, 6.5].join('\t');

  await checkAsync('71n-5 · lưới: sửa một ô điểm hoặc "Đúng thứ tự cột" thì thêm được; đọc theo lần trước vẫn hỏi, có "Theo mẫu chung"', async () => {
    const { g, gui, dan, coSan } = await moLuoi();
    await dan([dong(6, 6, 5.5, 5, 6, 6.5), dong(6, 6, 5.5, 5, 6, 6.5), dong(6, 6, 5.5, 5, 6, 6.5)].join('\n'));
    assert(coSan(0) && g.chu().includes('Đúng thứ tự cột'), `chưa chắc mà báo sẵn sàng: ${g.chu().slice(0, 400)}`);
    await g.go(g.go1('input[aria-label="L dòng 2"]'), '7'); await g.yen(60);
    assert(coSan(1), 'sửa ô điểm của dòng mà chưa mở dòng');
    await g.bam('Đúng thứ tự cột'); await g.yen(60);
    assert(coSan(3) && !g.chu().includes('Đúng thứ tự cột'), 'xác nhận rồi vẫn chặn');
    await dan(`${tieuDe}\n${hv('Thu Bốn')}`);
    await dan(hv('Thu Năm'));
    assert(gui[gui.length - 1].cotTruoc?.[1] === 'entryListening', `lần sau không gửi cột lần trước: ${JSON.stringify(gui[gui.length - 1])}`);
    assert(g.chu().includes('Đã đọc theo cột của lần dán trước') && g.chu().includes('Đúng thứ tự cột') && coSan(4), 'đọc theo lần trước phải còn hỏi');
    await g.bam('Theo mẫu chung'); await g.yen(60);
    assert(gui[gui.length - 1].coTieuDe === false && g.chu().includes('Đã đọc theo mẫu Excel chung'), `không về được mẫu chung: ${g.chu().slice(0, 500)}`);
    await g.het();
  });

  await checkAsync('71n-7 · dán lại kèm tiêu đề thay đúng dòng chưa chắc theo tên: không ra dòng đôi, không mất HV trùng tên', async () => {
    const { g, dan, ten } = await moLuoi();
    /* Bảng `Tên L R W1 W2 S` không tiêu đề: L thành Ngày sinh, R thành Email. */
    const ba = [hv('Thu Một'), hv('Thu Trùng'), hv('Thu Trùng')].join('\n');
    await dan(ba);
    await dan(`${tieuDe}\n${ba}`);
    assert(ten() === 'Thu Một,Thu Trùng,Thu Trùng', `dán lại kèm tiêu đề: ${ten()}`);
    await g.het();

    const b = await moLuoi();
    await b.dan([hv('Thu Đôi'), hv('Thu Đôi')].join('\n'));
    await b.dan(`${tieuDe}\n${hv('Thu Đôi')}`);
    assert(b.ten() === 'Thu Đôi,Thu Đôi', `chỉ dán lại một trong hai HV trùng tên mà mất HV: ${b.ten()}`);
    await b.g.het();

    const c = await moLuoi();
    await c.dan(dong(6, 6, 5.5, 5, 6, 6.5).replace(/^[^\t]+/, 'Thu Khác'));
    await c.dan(`Họ và tên\tNgày sinh\tL\nThu Khác\t13/06/2011\t6`);
    assert(c.ten() === 'Thu Khác,Thu Khác', `hai HV cùng tên khác ngày sinh mà gộp mất một: ${c.ten()}`);
    await c.g.het();
  });
}
