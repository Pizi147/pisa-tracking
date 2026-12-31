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

  check('71n-2 · chỉ có Tên · Ngày sinh · Email thì đọc chắc: sẵn sàng', thu(() => {
    for (const o of [[], ['', '', '']]) {
      const r = doc(FT, dong(...o));
      assert(!r.cach.chuaChac && !r.rows[0].cotChuaChac && sanSang(xem(FT, r.rows)[0]), JSON.stringify(r.rows[0]));
    }
  }));

  /* Mẫu chung sau Email: Overall · L · R · W · S · Target · Dự kiến thi · Đã thi tới MT · Tuần bắt đầu · W1 · W2 · Grammar · Số lượng MT. */
  const o = (vi: number, v: string | number) => Array.from({ length: vi + 1 }, (_, i) => (i === vi ? v : ''));
  check('71n-8 · lần dán không tiêu đề mà KHÔNG HV nào đủ điểm: có ô ngoài Tên · Ngày sinh · Email thì mọi dòng chưa chắc', thu(() => {
    for (const [ten, lop, cac] of [
      ['mọi HV chỉ có S, rơi vào Target', FT, [o(5, 6), o(5, 5.5)]],
      ['mọi HV chỉ có Target, rơi vào Đã thi tới MT', FT, [o(7, 6), o(7, 7)]],
      ['chỉ Số lượng MT', FT, [o(12, 6), []]],
      ['chỉ Tuần bắt đầu', FT, [o(8, 'W1 JAN'), []]],
      ['chỉ Grammar, lớp thường', FOU, [o(11, '35/50'), []]],
      ['chỉ Overall', FT, [o(0, 6), []]],
    ] as const) {
      const r = doc(lop, cac.map((c) => dong(...c)).join('\n'));
      assert(r.cach.chuaChac && r.rows.length === 2 && r.rows.every((x: any) => x.cotChuaChac === true), `${ten}: ${JSON.stringify(r.rows)}`);
      assert(xem(lop, r.rows).every((x) => chuaChac(x).length === 1), `${ten}: còn dòng sẵn sàng`);
      assert(intake.commitIntake(P.admin, { classId: lop, rows: r.rows, idempotencyKey: `71n-${++n}` }).added === 0, `${ten}: vẫn thêm được`);
    }
    /* Lần trước dán `Họ và tên, Target`, lần sau bảng `Tên, Overall`: đọc theo lần trước nhưng phải hỏi. */
    const cotTruoc = doc(FT, 'Họ và tên\tTarget\nThu 71n T1\t7').cach.cot;
    const r = doc(FT, 'Thu 71n T2\t6', { cotTruoc });
    assert(r.cach.theoLanTruoc && r.rows[0].target === '6' && r.rows[0].cotChuaChac === true && !sanSang(xem(FT, r.rows)[0]), JSON.stringify(r));
    /* Dòng trống hoàn toàn (chỉ dấu phẩy) không thành HV. */
    assert(doc(FT, `${dong(6, 6, 5.5, 5, 6, 6.5)}\n,,,,`).rows.length === 1, 'dòng chỉ có dấu ngăn thành một HV rỗng');
  }));

  check('71n-9 · đọc theo lần trước: một ô Ngày sinh "12/5" hay email gõ sai không làm cả lần dán lệch, lỗi báo tại ô', thu(() => {
    const cotTruoc = doc(FT, `Họ và tên\tNgày sinh\tEmail\tL\tR\tW1\tW2\tS\n${dong(6, 5.5, 5, 6, 6.5)}`).cach.cot;
    const thay = (vi: number, v: string) => { const c = dong(6, 5.5, 5, 6, 6.5).split('\t'); c[vi] = v; return c.join('\t'); };
    for (const [ten, vi, v, o0] of [['ngày sinh 12/5', 1, '12/5', 'dob'], ['email gõ sai', 2, 'thu@@example.test', 'email']] as const) {
      const r = doc(FT, `${thay(vi, v)}\n${dong(6, 5.5, 5, 6, 6.5)}`, { cotTruoc });
      assert(r.cach.theoLanTruoc && r.rows.every((x: any) => x.entryListening === '6' && x.baselineScore === undefined), `${ten}: cả lần dán lệch ${JSON.stringify(r.rows)}`);
      const i = xem(FT, r.rows)[0].issues;
      assert(i.some((x: any) => x.field === o0), `${ten}: không báo tại ô ${JSON.stringify(i)}`);
    }
    /* Ô ngày sinh là một con số = lệch cột thật → vẫn về mẫu chung. */
    assert(!doc(FT, thay(1, '6'), { cotTruoc }).cach.theoLanTruoc, 'ngày sinh là số mà vẫn đọc theo lần trước');
  }));

  const chuTre: any = await import('../../../shared/i18n/index.ts');
  check('71n-10 · câu "Đang đọc" bản tiếng Anh không còn nhãn tiếng Việt', thu(() => {
    const r = doc(FT, dong('', '', '', '', '', 6.5, '05/2027', 6, 'W1 JAN', '', '', '35/50', 12));
    const vi = chuaChac(xem(FT, r.rows)[0])[0].message;
    for (const nhan of ['Dự kiến thi', 'Đã thi tới MT', 'Số lượng MT', 'Tuần bắt đầu LT']) assert(vi.includes(nhan), `ca thiếu nhãn ${nhan}: ${vi}`);
    const en = chuTre.dichMau('en', vi);
    assert(!/[À-ỹĐđ]/.test(en), en);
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
      assert(r.rows[2].cotChuaChac === true, `${ten}: HV để trống điểm trong lần dán chưa chắc cũng phải hỏi`);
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

  const cot6 = (...t: string[]) => t.map(hv).join('\n');

  await checkAsync('71n-11 · dán lại kèm tiêu đề: HV để trống điểm và dòng đã sửa một ô vẫn được thay, không thành hai dòng', async () => {
    const { g, dan, ten } = await moLuoi();
    const bang = `${hv('Thu An')}\nThu Bình\t\t\t\t\t`;
    await dan(bang);
    await g.go(g.go1('input[aria-label="L dòng 1"]'), '7'); await g.yen(60);
    await dan(`${tieuDe}\n${bang}`);
    assert(ten() === 'Thu An,Thu Bình', `dán lại: ${ten()}`);
    await g.het();
  });

  await checkAsync('71n-12 · dán An, Chi hai lần rồi dán lại cả hai kèm tiêu đề: mỗi người một dòng', async () => {
    const { g, dan, ten } = await moLuoi();
    await dan(cot6('Thu An', 'Thu Chi'));
    await dan(cot6('Thu An', 'Thu Chi'));
    await dan(`${tieuDe}\n${cot6('Thu An', 'Thu Chi')}`);
    assert(ten() === 'Thu An,Thu Chi', `còn dòng đôi: ${ten()}`);
    assert(g.chu().includes('Đã thay 4 dòng'), g.chu().slice(0, 600));
    await g.het();
  });

  await checkAsync('71n-13 · thay dòng: "Đã thay n dòng · Hoàn tác" tại lưới, ô gõ tay mà bảng mới không có thì giữ, Hoàn tác trả đủ dòng cũ', async () => {
    const { g, dan, ten } = await moLuoi();
    const o = (nhan: string) => g.go1(`input[aria-label="${nhan}"]`);
    await dan(cot6('Thu An', 'Thu Chi'));
    await g.go(o('Email dòng 1'), 'an.71n@example.test'); await g.yen(30);
    await g.go(o('Target dòng 1'), '7'); await g.yen(30);
    await g.go(o('L dòng 1'), '8'); await g.yen(60);
    await dan(`${tieuDe}\n${cot6('Thu An', 'Thu Chi')}`);
    assert(ten() === 'Thu An,Thu Chi' && g.chu().includes('Đã thay 2 dòng'), `thay dòng: ${ten()} · ${g.chu().slice(0, 600)}`);
    assert(o('Email dòng 1').value === 'an.71n@example.test' && o('Target dòng 1').value === '7', `mất ô đã gõ: ${o('Email dòng 1').value} · ${o('Target dòng 1').value}`);
    assert(o('L dòng 1').value === '6', `bảng mới có cột L thì bảng mới thắng: ${o('L dòng 1').value}`);
    await g.bam('Hoàn tác'); await g.yen(60);
    assert(ten() === 'Thu An,Thu Chi' && !g.chu().includes('Đã thay'), `hoàn tác phải bỏ dòng mới đã thế chỗ: ${ten()}`);
    assert(o('L dòng 1').value === '8' && o('Email dòng 1').value === 'an.71n@example.test', 'dòng cũ trả lại không còn ô đã sửa');
    await g.het();

    /* Đổi cách đọc của chính lần dán đã thay dòng → dòng bị thay trở lại. */
    const b = await moLuoi();
    await b.dan(cot6('Thu An', 'Thu Chi'));
    await b.dan(`${tieuDe}\n${cot6('Thu An', 'Thu Chi')}`);
    await b.g.bam('Dòng đầu là học viên?'); await b.g.yen(60);
    assert(b.ten() === 'Thu An,Thu Chi,Họ và tên,Thu An,Thu Chi' && !b.g.chu().includes('Đã thay'), `đọc lại: ${b.ten()}`);
    await b.g.het();
  });

  check('71n-14 · điểm rơi vào ô Ngày sinh / Email (bảng Tên, Ngày sinh, L hay Tên, L, R) thì cả lần dán chưa chắc', thu(() => {
    for (const s of ['Thu 71n A1\t12/05/2010\t6\nThu 71n A2\t12/05/2010', 'Thu 71n B1\t6\t5.5\nThu 71n B2']) {
      const r = doc(FT, s);
      assert(r.cach.chuaChac && r.rows.length === 2 && r.rows.every((x: any) => x.cotChuaChac === true), `${s}: ${JSON.stringify(r.rows)}`);
    }
    assert(!doc(FT, 'Thu 71n C1\t12/5\tthu@').cach.chuaChac, 'ngày sinh, email gõ dở (không phải số) mà bị coi là lệch cột');
  }));

  await checkAsync('71n-14b · lưới: bảng Tên, L, R không tiêu đề rồi dán lại kèm tiêu đề, HV trống điểm không thành hai dòng', async () => {
    const { g, dan, ten } = await moLuoi();
    await dan('Thu An\t6\t5.5\nThu Bình');
    await dan('Họ và tên\tL\tR\nThu An\t6\t5.5\nThu Bình');
    assert(ten() === 'Thu An,Thu Bình', `dán lại: ${ten()}`);
    await g.het();
  });

  const an1 = ['Thu An', 7, 7.5, 8, 7, 8.5].join('\t');
  const haiLan = async () => {
    const m = await moLuoi();
    const o = (nhan: string) => m.g.go1(`input[aria-label="${nhan}"]`);
    const mot = [an1, hv('Thu Chi')].join('\n'), hai = [hv('Thu An'), hv('Thu Dũng')].join('\n');
    await m.dan(mot); await m.dan(hai);
    await m.g.go(o('Email dòng 1'), 'an1.71n@example.test'); await m.g.yen(30);
    await m.g.go(o('Email dòng 3'), 'an2.71n@example.test'); await m.g.yen(60);
    const email = () => [1, 2, 3, 4].map((i) => o(`Email dòng ${i}`).value).filter((v: string) => v.endsWith('@example.test')).join();
    return { ...m, mot, hai, email };
  };

  await checkAsync('71n-15 · hai HV cùng tên ở hai lần dán: dán lại phần nào thay đúng phần đó, không mất người kia', async () => {
    for (const [phan, dung, con] of [['hai', 'Thu An,Thu Chi,Thu An,Thu Dũng', 'an1.71n@example.test'], ['mot', 'Thu An,Thu Dũng,Thu An,Thu Chi', 'an2.71n@example.test']] as const) {
      const m = await haiLan();
      await m.dan(`${tieuDe}\n${m[phan]}`);
      assert(m.ten() === dung && m.g.chu().includes('Đã thay 2 dòng'), `dán lại phần ${phan}: ${m.ten()} · ${m.g.chu().slice(0, 500)}`);
      assert(m.email() === con, `phần ${phan}: email phải còn đúng ở dòng cũ, không chép sang dòng mới: ${m.email()}`);
      await m.g.het();
    }
    const m = await haiLan();
    await m.dan(`${tieuDe}\n${m.mot}\n${m.hai}`);
    assert(m.ten() === 'Thu An,Thu Chi,Thu An,Thu Dũng' && m.email() === '', `dán lại cả hai: email gõ tay không được đổi chéo — ${m.ten()} · ${m.email()}`);
    await m.g.bam('Hoàn tác'); await m.g.yen(60);
    assert(m.ten() === 'Thu An,Thu Chi,Thu An,Thu Dũng' && m.email() === 'an1.71n@example.test,an2.71n@example.test', `hoàn tác: ${m.ten()} · ${m.email()}`);
    await m.g.het();
  });

  await checkAsync('71n-16 · "Đúng thứ tự cột" chỉ gỡ lần dán đang nói tới, còn lần khác thì nút hiện tiếp cho lần đó', async () => {
    const { g, dan, coSan } = await moLuoi();
    await dan(dong(6, 6, 5.5, 5, 6, 6.5));
    await dan(dong(6, 6, 5.5, 5, 6, 6.5));
    assert(coSan(0), 'chưa soát mà sẵn sàng');
    await g.bam('Đúng thứ tự cột'); await g.yen(60);
    assert(coSan(1) && g.chu().includes('Đúng thứ tự cột'), `một lần bấm gỡ cả hai lần dán: ${g.chu().slice(0, 500)}`);
    assert(g.chu().includes('Dòng 1: Chưa chắc cột điểm'), `nút còn lại không nói lần dán nào: ${g.chu().slice(0, 900)}`);
    await g.bam('Đúng thứ tự cột'); await g.yen(60);
    assert(coSan(2) && !g.chu().includes('Đúng thứ tự cột'), 'xác nhận đủ hai lần vẫn chặn');
    await g.het();
  });

  await checkAsync('71n-17 · đổi lớp thì bỏ "Đã thay n dòng · Hoàn tác"', async () => {
    const { g, dan } = await moLuoi();
    await dan(cot6('Thu An'));
    await dan(`${tieuDe}\n${cot6('Thu An')}`);
    assert(g.chu().includes('Đã thay 1 dòng'), g.chu().slice(0, 500));
    await g.bam(/Bỏ chọn MB FT 101/); await g.yen(60);
    assert(!g.chu().includes('Đã thay'), `còn Hoàn tác sau khi đổi lớp: ${g.chu().slice(0, 500)}`);
    await g.het();
  });

  await checkAsync('71n-18 · Hoàn tác giữ dòng mới đã sửa tay và HV mới không thế chỗ ai', async () => {
    const { g, dan, ten } = await moLuoi();
    await dan(cot6('Thu An', 'Thu Chi'));
    await dan(`${tieuDe}\n${cot6('Thu An', 'Thu Chi', 'Thu Mới')}`);
    await g.go(g.go1('input[aria-label="L dòng 1"]'), '7'); await g.yen(60);
    await g.bam('Hoàn tác'); await g.yen(60);
    assert(ten() === 'Thu An,Thu Chi,Thu An,Thu Mới', `hoàn tác: ${ten()}`);
    await g.het();
  });
}
