/**
 * PHÉP KIỂM ĐỢT 77d (N587 ý 1) — dán bảng từ Excel vào lưới Thêm HV và Sửa cả lớp: dán → cột gợi ý ở đầu mỗi cột → đổi cột sai hoặc "Bỏ qua" → Dán.
 * Mỗi tình huống chạy ở CẢ hai lưới. Không có đường nào ghi nhầm cột, nhầm HV hay xoá giá trị cũ mà người dùng không thấy. Tên trong ca là tên giả.
 */
import { moDomGia } from './domGia.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrDot77dTests({ check, checkAsync, assert, assertThrows, conn, P, classId, TODAY }: any) {
  console.log('\nĐợt 77d · dán bảng từ Excel vào Thêm HV, Sửa cả lớp');
  const D: any = await import('../../../shared/domain/danBang.ts');
  const intake: any = await import('../classes/intake.ts');
  const sua: any = await import('../classes/suaCaLop.ts');
  const { classRoster }: any = await import('../classes/classes.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { TRAN_GHI_LO } = await import('./tocDoDuong.ts');
  const { datTran } = { datTran: (n: number, tran: number, ten: string) => assert(n <= tran, `${ten}: ${n} câu, trần ${tran}`) };
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const FT = classId('MB FT 101'), FOU = classId('MB FOU 12');
  const json = (x: unknown) => JSON.stringify(x);
  const bang = (...d: (string | number)[][]) => d.map((r) => r.join('\t')).join('\r\n') + '\r\n';
  const bcThem = (thuong = false) => ({ homNay: TODAY, luoi: 'them', cot: D.cotDanThem(thuong, !thuong), tvv: [{ id: 7, ten: 'Tư Vấn Một' }, { id: 8, ten: 'Tư Vấn Hai' }], mon: null, kyThi: null });
  const QUYEN = { lopThuong: false, coMonHoc: true, coTheDoiMon: true, coTheDoiTuan: true, coTheSuaTarget: true, nhapLienHe: true };
  const bcSua = (q: object = {}) => ({ homNay: TODAY, luoi: 'sua', cot: D.cotDanSua({ ...QUYEN, ...q }), tvv: [{ id: 7, ten: 'Tư Vấn Một' }, { id: 8, ten: 'Tư Vấn Hai' }], mon: null, kyThi: null });
  /** Đoán cột như web: tự nhận tiêu đề rồi gợi ý. Trả khoá cột, cột không chắc kèm "?". */
  const doan = (text: string, bc: any, o: any = {}) => {
    const raw = D.tachBang(text), td = o.tieuDe ?? D.coDongTieuDe(raw, o.soHv);
    return { raw, td, cot: D.doanCot(raw, td, bc, o), chu: D.doanCot(raw, td, bc, o).map((c: any) => (c.f ?? '-') + (c.chac ? '' : '?')).join(' ') };
  };

  /* ------------------------------------------------------------------ 1 · đọc chữ Excel */
  check('77d-1 · chữ Excel: ô xuống dòng trong ngoặc kép, dòng trống cuối, dòng trống giữa giữ chỗ, dấu phẩy không phải dấu ngăn', () => {
    const r = D.tachBang('Họ tên\t"Ghi\r\nchú"\r\nAn Thử\t"gọi ""mẹ""\nlúc 5h"\r\nBình Thử\t\r\n\r\n\t\r\n');
    assert(json(r) === json([['Họ tên', 'Ghi chú'], ['An Thử', 'gọi "mẹ" lúc 5h'], ['Bình Thử', '']]), json(r));
    assert(json(D.tachBang('6,5\r\n\r\n7\r\n')) === json([['6,5'], [''], ['7']]), `một cột có dấu phẩy thập phân và dòng trống giữa: ${json(D.tachBang('6,5\r\n\r\n7\r\n'))}`);
    assert(json(D.tachBang('\r\n6\r\n')) === json([[''], ['6']]), 'ô trống đầu vùng dán phải giữ chỗ');
    assert(json(D.tachBang('L, R, W1\r\nL, R\r\n')) === json([['L, R, W1'], ['L, R']]), 'cột Môn học bị tách theo dấu phẩy');
    assert(json(D.tachBang('Họ và tên,Email\nAn Thử,a@x.vn')) === json([['Họ và tên', 'Email'], ['An Thử', 'a@x.vn']]), 'CSV có tiêu đề Họ và tên vẫn đọc được');
    assert(json(D.tachBang('"Bi" An Thử\t6\r\n')) === json([['"Bi" An Thử', '6']]), 'ngoặc kép trong tên bị nuốt');
    assert(D.tachBang('\r\n\t\r\n').length === 0, 'vùng trống');
  });

  check('77d-2 · dòng tiêu đề: nhận cả bảng một cột; HV đầu tiên không bao giờ bị nuốt làm tiêu đề', () => {
    const td = (t: string, n?: number) => D.coDongTieuDe(D.tachBang(t), n);
    assert(td('Target\n6.5\n7') && td('Họ tên\tTarget\nAn Thử\t6.5') && td('Điểm kỳ vọng\n6.5\n7') && td('STT\tHọ và tên\n1\tAn Thử'), 'tiêu đề không nhận ra');
    assert(!td('An Thử\t6.5\nBình Thử\t7') && !td('6.5\n7') && !td('An Thử\tS\nBình Thử\tL') && !td('S\nL, R'), 'dòng HV bị coi là tiêu đề');
    assert(!td('An Thử\tS\nBình Thử\t'), 'Môn học một chữ ở HV đầu tiên');
    assert(!td('vắng\n6.5\n7', 3) && td('Điểm mới\n6.5\n7\n8', 3), 'bảng một cột: số dòng bằng số HV thì dòng đầu là HV');
  });

  /* ------------------------------------------------------------------ 2 · gợi ý cột */
  check('77d-3 · gợi ý theo tiêu đề, ở cả hai lưới: đảo thứ tự, thừa cột, hai tiêu đề cùng trường, trường lưới không có', () => {
    const t = bang(['STT', 'Target', 'Email', 'Họ tên HV', 'Ghi chú', 'Điểm kỳ vọng', 'L', 'Đầu vào W', 'Overall'], [1, '6,5', 'a@x.vn', 'An Thử', 'đã gọi', '7', '6', '5.5', '6']);
    assert(doan(t, bcThem()).chu === '- target email fullName - -? entryListening entryWriting baselineScore', doan(t, bcThem()).chu);
    assert(doan(t, bcSua()).chu === '- target email fullName - -? dvL dvW baseline', doan(t, bcSua()).chu);
    assert(doan(t, bcThem(true)).chu.endsWith('entryListening entryWriting -') && doan(t, bcSua({ lopThuong: true })).chu.endsWith('dvL dvW -'), 'lớp thường không có Overall');
    assert(doan(t, bcSua({ coTheSuaTarget: false })).chu.startsWith('- - email'), 'cột người dùng không được sửa mà vẫn gợi ý');
    const hai = bang(['Họ tên', 'Target', 'Mục tiêu'], ['An Thử', '6', '7']);
    assert(doan(hai, bcThem()).chu === 'fullName target? -?' && doan(hai, bcSua()).chu === 'fullName target? -?', 'hai tiêu đề cùng trường: cả hai tô vàng');
    assert(doan(bang(['Họ tên', 'SĐT HV', 'Môn học', 'TVV'], ['An Thử', '901234567', 'L, R', 'Tư Vấn Một']), bcSua()).chu === 'fullName phone monDangKy consultantUserId', 'cột chỉ Sửa cả lớp có');
  });

  check('77d-4 · thiếu tiêu đề: kiểu dữ liệu rõ thì chắc; cột điểm KHÔNG BAO GIỜ là chắc, W1 W2 không ép vào W', () => {
    const d = (n: number) => ['An Thử', '12/05/2010', 'a@x.vn', ...[6, 6.5, 5, 6, 5.5, 6, 7].slice(0, n)];
    const hai = (n: number) => bang(d(n), ['Bình Thử', '1/2/2011', 'b@x.vn', ...[5, 5.5, 6, 6, 5, 6.5, 6].slice(0, n)]);
    assert(doan(hai(0), bcThem()).chu === 'fullName dob email', doan(hai(0), bcThem()).chu);
    assert(doan(hai(4), bcThem()).chu === 'fullName dob email entryListening? entryReading? entryWriting? entrySpeaking?', doan(hai(4), bcThem()).chu);
    assert(doan(hai(5), bcSua()).chu === 'fullName dob email dvL? dvR? dvW1? dvW2? dvS?', doan(hai(5), bcSua()).chu);
    assert(doan(hai(6), bcThem()).chu === 'fullName dob email baselineScore? entryListening? entryReading? entryWriting1? entryWriting2? entrySpeaking?', doan(hai(6), bcThem()).chu);
    assert(doan(hai(7), bcThem()).chu.endsWith('entrySpeaking? target?') && doan(hai(6), bcThem(true)).chu.endsWith('entrySpeaking? target?'), 'bảy cột FT, sáu cột lớp thường: cột cuối là Target');
    assert(doan(hai(2), bcThem()).chu === 'fullName dob email -? -?', 'hai cột số không đoán được thì Bỏ qua, tô vàng');
    assert(doan(bang(['An Thử', '05/2027', 'W3 JAN', '6.5 KCK', 'Tư Vấn Hai'], ['Bình Thử', '6/2027', 'W2 JAN', 'KCK', 'Tư Vấn Một']), bcThem()).chu === 'fullName examDate startWeek target consultant', 'tháng thi, mã tuần, KCK, TVV');
    /* Mẫu Excel chung 12 cột (chủ SP 04/10): kiểu từng cột khớp hết thì gợi ý theo mẫu, vẫn tô vàng cột điểm. */
    assert(doan(bang(['An Thử', '12/05/2010', 'a@x.vn', 5, 5, 5.5, 5, 5, 6.5, '05/2027', 0, 'W1 JAN']), bcThem()).chu
      === 'fullName dob email baselineScore? entryListening? entryReading? entryWriting? entrySpeaking? target? examDate daThiToiMt? startWeek', 'mẫu chung');
  });

  check('77d-5 · dán vào ô đang đứng và dán lần sau: một cột vào đúng cột đó; bảng cùng dáng lần trước thì lấy cột lần trước, vẫn tô vàng', () => {
    for (const [bc, tai] of [[bcThem(), 'entryReading'], [bcSua(), 'dvR']] as const) {
      assert(doan('6\n6,5', bc, { tai }).chu === tai, `một cột tại ${tai}: ${doan('6\n6,5', bc, { tai }).chu}`);
      const ba = doan('6\t5\t5.5\n6\t5\t6', bc, { tai }).chu.split(' ');
      assert(ba[0] === `${tai}?` && /1\?$/.test(ba[1]) && /2\?$/.test(ba[2]), `ba cột từ ${tai}: ${ba}`);
      assert(doan('a@x.vn\nb@x.vn', bc, { tai }).chu === 'email', 'email dán vào ô điểm: theo kiểu dữ liệu');
    }
    const truoc = ['fullName', 'entryWriting', 'target'];
    assert(doan('An Thử\t6\t7', bcThem(), { truoc }).chu === 'fullName entryWriting? target?', 'cột lần trước');
    assert(doan('An Thử\ta@x.vn\t7', bcThem(), { truoc }).chu === 'fullName email -?', 'khác kiểu thì không lấy cột lần trước');
  });

  /* ------------------------------------------------------------------ 3 · đọc từng ô */
  const mot = (bc: any, key: string, ...v: string[]) => D.docBang(v.map((x) => [x]), false, [key], bc).map((d: any) => d[0]);
  check('77d-6 · đọc ô: phẩy thập phân, ngày kiểu Excel, SĐT mất số 0, ô sai giữ nguyên chữ kèm lý do, ô trống là không có gì', () => {
    for (const [bc, L, W] of [[bcThem(), 'entryListening', 'startWeek'], [bcSua(), 'dvL', 'startWeek']] as const) {
      const [a, b, c, e, g] = mot(bc, L, '6,5', '7', '65', '6,3', '');
      assert(a.v === '6.5' && !a.loi && b.v === '7.0' && c.v === '65' && c.loi && e.v === '6.3' && e.loi && g === null, json([a, b, c, e, g]));
      const n = mot(bc, 'dob', '5/3/2010', '05-Mar-10', '40242', '2010-03-05 00:00:00', '31/02/2010', '-');
      assert(n.slice(0, 4).every((x: any) => x.v === '2010-03-05' && x.chu === '05/03/10') && n[4].v === '31/02/2010' && n[4].loi && n[5] === null, json(n));
      const t = mot(bc, 'examDate', 'May-27', '5/2027', '15/5/2027', 'sau Tết');
      assert(t.map((x: any) => x.chu).join() === '05/2027,05/2027,15/05/27,sau Tết' && t[3].loi, json(t));
      const w = mot(bc, W, 'w1 jan', 'lung tung');
      assert(/^2027-0?1|^2026-12/.test(w[0].v) && !w[0].loi && w[1].loi, json(w));
      const k = mot(bc, 'target', '6,5', '-', '6.5 kck', '6.7');
      assert(k.map((x: any) => x.v).join() === '6.5,KCK,6.5 KCK,6.7' && k[3].loi && !k[0].loi, json(k));
    }
    const s = mot(bcSua(), 'phone', '901234567', '0901 234 567', '12');
    assert(s[0].v === '0901234567' && !s[1].loi && s[2].loi, json(s));
    const m = mot(bcSua(), 'monDangKy', 'L, R W1', 'Đủ môn', 'L R W1 W2 S', 'Toán');
    assert(json(m.map((x: any) => x.v)) === json(['["listening","reading","writing1"]', '', '', '["Toán"]']) && m[3].loi && !m[1].loi, json(m));
    const v = mot(bcSua(), 'consultantUserId', 'tư vấn  một', 'Người Lạ');
    assert(v[0].v === '7' && v[0].chu === 'Tư Vấn Một' && v[1].v === 'Người Lạ' && v[1].loi, json(v));
  });

  check('77d-7 · cột ngày kiểu tháng/ngày (Excel tiếng Anh): cả cột đọc tháng trước; lẫn hai kiểu thì ngày đảo được báo sai, không lặng lẽ thành ngày khác', () => {
    for (const bc of [bcThem(), bcSua()]) {
      const n = mot(bc, 'dob', '3/5/2010', '5/13/2010', '4/4/2010', '20/5/2010');
      assert(mot(bc, 'dob', '3/5/2010', '5/13/2010').map((x: any) => x.v).join(' ') === '2010-03-05 2010-05-13', 'cả cột tháng trước');
      assert(n[0].loi && n[1].loi && !n[2].loi && D.docBang([[n[0].v]], false, ['dob'], bc)[0][0].loi, json(n));
      assert(!mot(bc, 'dob', '3/5/2010', '13/5/2010')[0].loi, 'cột ngày/tháng bình thường bị báo sai');
    }
  });

  check('77d-8 · bản đồ cột gửi lên: sai số cột, trùng trường, trường lạ, không cột nào đều bị từ chối', () => {
    for (const bc of [bcThem(), bcSua()]) {
      const b = bc.luoi === 'them' ? 'baselineScore' : 'baseline';
      assert(D.loiBanDo(['fullName', b], 2, bc) === null && D.loiBanDo([null, b], 2, bc) === null, 'bản đồ đúng bị chặn');
      for (const xau of [['fullName'], [b, b], ['fullName', 'xoa'], [null, null], 'fullName', undefined]) assert(D.loiBanDo(xau, 2, bc), `nhận ${json(xau)}`);
    }
    assert(D.loiBanDo(['fullName'], 1, bcSua()) && !D.loiBanDo(['fullName'], 1, bcThem()), 'Sửa cả lớp: chỉ có Họ và tên thì không có gì để dán');
  });

  /* ------------------------------------------------------------------ 4 · ghép dòng */
  const LOP = [{ id: 11, ten: 'Trần An Thử', dob: '2010-05-12' }, { id: 12, ten: 'Lê Hoà Thử', dob: '2011-01-02' }, { id: 13, ten: 'Đỗ Trùng Thử', dob: '2010-01-01' }, { id: 14, ten: 'Đỗ Trùng Thử', dob: '2011-03-03' }];
  const ghep = (them: boolean, dong: { ten?: string; dob?: string | null; o?: string }[], o: any = {}) => D.khopDong({ them, hv: o.hv ?? LOP, tu: o.tu ?? 0, gan: o.gan ?? {},
    dong: dong.map((x) => ({ ten: x.ten, dob: x.dob ?? null, email: null, trong: !x.ten && !x.o, goc: json(x) })), coTen: dong.some((x) => x.ten !== undefined) })
    .map((k: any) => (k.trong ? '_' : k.id ?? k.ly)).join(' | ');
  check('77d-9 · ghép theo Họ tên ở cả hai lưới: thứ tự khác, kiểu gõ dấu, gõ không dấu; tên khác dấu là người khác', () => {
    for (const them of [false, true]) {
      const la = them ? 'moi' : 'Không có trong lớp';
      assert(ghep(them, [{ ten: 'lê  hòa thử' }, { ten: 'TRAN AN THU' }, { ten: '' }]) === '12 | 11 | _', ghep(them, [{ ten: 'lê  hòa thử' }, { ten: 'TRAN AN THU' }, { ten: '' }]));
      assert(ghep(them, [{ ten: 'Trần Ân Thử' }, { ten: 'Người Mới Thử' }]) === `${la} | ${la}`, `tên khác dấu bị ghép vào HV khác: ${ghep(them, [{ ten: 'Trần Ân Thử' }])}`);
      assert(ghep(them, [{ ten: '', o: '6' }]) === 'Thiếu tên', 'dòng có điểm mà thiếu tên');
    }
  });
  check('77d-10 · trùng tên: cần Ngày sinh; một HV có hai dòng khác nhau thì không tự chọn dòng nào', () => {
    for (const them of [false, true]) {
      assert(ghep(them, [{ ten: 'Đỗ Trùng Thử' }]) === 'Trùng tên, cần Ngày sinh', 'trùng tên không ngày sinh');
      assert(ghep(them, [{ ten: 'Đỗ Trùng Thử', dob: '2011-03-03' }, { ten: 'Đỗ Trùng Thử', dob: '2010-01-01' }]) === '14 | 13', 'trùng tên có ngày sinh');
      assert(ghep(them, [{ ten: 'Trần An Thử', o: '6' }, { ten: 'Trần An Thử', o: '7' }]) === 'Dòng lặp | Dòng lặp', 'hai dòng khác nhau cho một HV');
      assert(ghep(them, [{ ten: 'Trần An Thử', o: '6' }, { ten: 'Trần An Thử', o: '6' }]) === '11 | Dòng lặp', 'hai dòng giống hệt');
    }
    assert(ghep(false, [{ ten: 'Trần An Thử', dob: '2009-09-09' }]) === '11', 'Sửa cả lớp: đổi ngày sinh của HV');
    assert(ghep(true, [{ ten: 'Trần An Thử', dob: '2009-09-09' }]) === 'moi', 'Thêm HV: cùng tên khác ngày sinh là người khác');
    assert(ghep(true, [{ ten: 'Bé Thử' }, { ten: 'Bé Thử' }], { hv: [] }) === 'moi | moi', 'Thêm HV: hai HV mới cùng tên không mất ai');
  });
  check('77d-11 · không có cột tên: theo thứ tự từ HV đang chọn, dòng trống giữ chỗ (không lệch dòng), thừa dòng để riêng; ghép tay', () => {
    for (const them of [false, true]) {
      assert(ghep(them, [{ o: '6' }, {}, { o: '7' }]) === '11 | _ | 13', `dòng trống làm lệch dòng: ${ghep(them, [{ o: '6' }, {}, { o: '7' }])}`);
      assert(ghep(them, [{ o: '6' }, { o: '7' }], { tu: 3 }) === '14 | Thừa dòng', 'thừa dòng');
      assert(ghep(them, [{ ten: 'Tên Gõ Sai' }], { gan: { 0: 12 } }) === '12', 'ghép tay');
    }
    assert(ghep(true, [{ o: '6' }], { hv: [] }) === 'moi', 'Thêm HV lưới trống: dòng mới');
    assert(ghep(true, [{ o: '6' }, { o: '7' }], { tu: 4 }) === 'moi | moi', 'Thêm HV: dán ở dòng trống cuối lưới là dòng mới');
  });

  /* ------------------------------------------------------------------ 5 · máy chủ */
  check('77d-12 · Thêm HV, máy chủ: đọc đúng bản đồ cột đã chọn, tự kiểm lại; không tiêu đề mà không có bản đồ thì từ chối; dòng trống giữ chỗ', thu(() => {
    const t = bang(['An Thử', 6, 5.5, 5, 6, 6.5], ['Bình Thử', '', '', '', '', ''], ['Chi Thử', '6,5', '65', 5, 5, 5]);
    assertThrows(() => intake.parsePaste(t, { classId: FT }), /Chọn cột/, 'đoán hộ cột điểm');
    const cot = ['fullName', 'entryListening', 'entryReading', null, 'entryWriting', 'entrySpeaking'];
    const r = intake.parsePaste(t, { classId: FT, cot, coTieuDe: false }).rows;
    assert(r.length === 3 && json(r[0]) === json({ fullName: 'An Thử', entryListening: '6.0', entryReading: '5.5', entryWriting: '6.0', entrySpeaking: '6.5' }) && json(r[1]) === json({ fullName: 'Bình Thử' }), json(r));
    const pv = intake.previewIntake(P.admin, { classId: FT, rows: r }).rows;
    assert(!pv[0].issues.some((i: any) => i.muc === 'loi') && pv[2].issues.some((i: any) => i.field === 'entryReading' && i.muc === 'loi'), `ô sai phải chặn đúng HV đó: ${json(pv.map((x: any) => x.issues))}`);
    assert(intake.commitIntake(P.admin, { classId: FT, rows: r, idempotencyKey: '77d-12' }).added === 2, 'HV có ô sai vẫn được thêm');
    for (const xau of [['fullName'], [...cot.slice(0, 5), 'fullName'], ['fullName', 'baselineScore', null, null, null, 'xoa']]) assertThrows(() => intake.parsePaste(t, { classId: FT, cot: xau }), /cột/i, json(xau));
    assertThrows(() => intake.parsePaste(t, { classId: FOU, cot: ['fullName', 'baselineScore', null, null, null, null] }), /cột/i, 'lớp thường nhận Overall');
    assert(intake.parsePaste(bang(['Target'], ['6,5'], [''], [7]), { classId: FT, cot: ['target'], coTieuDe: true }).rows.map(json).join() === '{"target":"6.5"},{},{"target":"7.0"}', 'không cột tên: dòng trống phải giữ chỗ');
  }));

  check('77d-13 · Thêm HV: TVV dán sai tên thì HV đó chưa thêm được tới khi chọn lại hoặc để trống', thu(() => {
    const r = { fullName: 'An Thử', email: emailThu(), consultant: 'Người Lạ Thử' };
    const x = (them: object) => intake.previewIntake(P.admin, { classId: FT, rows: [{ ...r, ...them }] }).rows[0].issues.filter((i: any) => i.muc === 'loi');
    assert(x({}).length === 1 && x({})[0].field === 'consultantUserId' && x({ consultantUserId: '' }).length === 0, json(x({})));
  }));

  const lop = (p: any = P.admin, id = FT) => sua.duLieuSuaCaLop(p, id);
  const danSua = (text: string, o: any = {}, p: any = P.admin, id = FT) => {
    const d = lop(p, id), raw = D.tachBang(text), bc = { homNay: TODAY, luoi: 'sua', cot: D.cotDanSua(d), tvv: d.tvv, mon: d.monLop, kyThi: d.kyThi };
    const tieuDe = o.tieuDe ?? D.coDongTieuDe(raw), cot = o.cot ?? D.doanCot(raw, tieuDe, bc).map((c: any) => c.f);
    const khop = o.khop ?? D.khopBang(raw, tieuDe, cot, bc, d.rows.map((r: any) => ({ id: r.studentId, ten: r.fullName, dob: r.dob })), o.tu ?? 0, o.gan ?? {}).map((k: any) => k.id);
    return { khop, kq: sua.docDanCaLop(p, id, { text, tieuDe, cot, tu: o.tu, gan: o.gan, khop }) };
  };
  check('77d-14 · Sửa cả lớp, máy chủ: 1 cột, 2 cột, đủ, thừa, thiếu tiêu đề, đảo thứ tự: ra đúng HV, đúng ô; ô trống và cột không chọn không có trong kết quả', thu(() => {
    const em = lop().rows; assert(em.length >= 6, 'seed: MB FT 101 cần ≥ 6 HV');
    const o = (kq: any, i: number) => kq.rows.find((x: any) => x.studentId === em[i].studentId)?.o;
    const hai = danSua(bang(['Họ tên', 'Target'], [em[1].fullName, '6,5'], [em[0].fullName, ''], [em[2].fullName, 7])).kq;
    assert(json(o(hai, 1)) === '{"target":"6.5"}' && o(hai, 0) === undefined && json(o(hai, 2)) === '{"target":"7.0"}', json(hai));
    const motCot = danSua('6\n\n6,5', { cot: ['dvL'], tu: 1 }).kq;
    assert(json(o(motCot, 1)) === '{"dvL":"6.0"}' && o(motCot, 2) === undefined && json(o(motCot, 3)) === '{"dvL":"6.5"}', json(motCot));
    const dao = danSua(bang(['STT', 'Target', 'Họ và tên', 'Lớp', 'Ghi chú', 'Email'], [1, 6, em[3].fullName, 'MB FT 101', 'x', 'thu77d@example.test'])).kq;
    assert(json(o(dao, 3)) === '{"target":"6.0","email":"thu77d@example.test"}', json(dao));
    const ko = danSua(bang([em[4].fullName, 6, 5.5, 5, 6, 6.5], [em[5].fullName, 5, 5, 5, 5, 5])).kq;
    assert(json(o(ko, 4)) === '{"dvL":"6.0","dvR":"5.5","dvW1":"5.0","dvW2":"6.0","dvS":"6.5"}', `W1 W2 S vào nhầm cột: ${json(ko)}`);
    const bo = danSua(bang(['Họ tên', 'Target', 'Email'], [em[0].fullName, 7, 'x@y.vn']), { cot: ['fullName', 'target', null] }).kq;
    assert(json(o(bo, 0)) === '{"target":"7.0"}', 'cột Bỏ qua vẫn vào');
    assert(json(o(danSua(bang(['Họ tên', 'Target'], [em[0].fullName, '65'])).kq, 0)) === '{"target":"65"}', 'ô sai phải vào lưới');
  }));

  check('77d-15 · Sửa cả lớp, máy chủ không tin web: bản đồ sai, cột không được sửa, người ngoài phạm vi, ghép dòng khác lúc xem đều bị từ chối', thu(() => {
    const em = lop().rows, t = bang(['Họ tên', 'Target'], [em[0].fullName, 7]);
    assertThrows(() => danSua(t, { cot: ['fullName', 'fullName'] }), /cột/i, 'trùng trường');
    assertThrows(() => danSua(t, { cot: ['fullName'] }), /cột/i, 'thiếu cột');
    assertThrows(() => danSua(t, { cot: ['fullName', 'target'] }, P.coreTeacher), /cột/i, 'GVCN dán Target');
    assertThrows(() => danSua(t, { khop: [em[1].studentId] }), /vừa đổi/, 'ghép sang HV khác');
    assertThrows(() => sua.docDanCaLop(P.cpManager, FT, { text: t, tieuDe: true, cot: ['fullName', 'target'], khop: [em[0].studentId] }), /phạm vi|quyền/i, 'GV lớp khác');
    assertThrows(() => danSua(t, { gan: { 0: 999999 }, khop: [999999] }), /vừa đổi/, 'ghép tay vào HV ngoài lớp');
  }));

  check('77d-16 · Sửa cả lớp: lưu kết quả dán chỉ đổi đúng ô đã dán; HV có ô sai không lưu được', thu(() => {
    const em = lop().rows, a = em[0], b = em[1];
    const kq = danSua(bang(['Họ tên', 'Email', 'Target'], [a.fullName, 'thu77d16@example.test', ''], [b.fullName, 'hong-email', ''])).kq;
    const dong = kq.rows.map((x: any) => ({ studentId: x.studentId, ...x.o }));
    const xem = sua.xemTruocSuaCaLop(P.admin, FT, { rows: dong }).rows;
    assert(!xem[0].issues.length && xem[1].issues.some((i: any) => i.field === 'email' && i.muc === 'loi'), json(xem));
    sua.luuSuaCaLop(P.admin, FT, { rows: [dong[0]], idempotencyKey: '77d-16' }); xoaNho();
    const sau = lop().rows.find((x: any) => x.studentId === a.studentId);
    assert(json({ ...sau, email: a.email }) === json(a) && sau.email === 'thu77d16@example.test', `ô khác bị đổi: ${json(sau)}`);
  }));

  check('77d-16b · Sửa cả lớp: ô sai của MỌI cột (ngày, tuần, tháng thi, TVV, môn, điểm, SĐT) đều bị xem trước chặn đúng ô, không ô nào lặng lẽ thành trống', thu(() => {
    const em = lop().rows.filter((x: any) => x.coLoTrinh && x.laFt), sai: Record<string, string> = { dob: '31/02/2010', email: 'hong', consultantUserId: 'Người Lạ Thử', phone: '12', startWeek: 'lung tung', examDate: 'sau Tết', target: '65', monDangKy: 'Toán', dvL: '65', dvW1: '6,3' };
    const d = lop(), co = new Set(D.cotDanSua(d).map((c: any) => c.key)); let k = 0;
    for (const [cot, chu] of Object.entries(sai)) {
      if (!co.has(cot)) continue;
      const a = em[k++ % em.length], kq = danSua(bang([a.fullName, chu]), { cot: ['fullName', cot], tieuDe: false }).kq.rows;
      assert(kq.length === 1 && kq[0].o[cot], `${cot}: ô sai không vào lưới ${json(kq)}`);
      const v = kq[0].o[cot], xem = sua.xemTruocSuaCaLop(P.admin, FT, { rows: [{ studentId: a.studentId, [cot]: cot === 'monDangKy' ? JSON.parse(v) : v }] }).rows;
      assert(xem[0].issues.some((i: any) => i.field === cot && i.muc === 'loi'), `${cot} = ${v}: ${json(xem)}`);
    }
    assert(k >= 9, `chỉ kiểm được ${k} cột`);
  }));

  check('77d-17 · N586: đổi Target cả lớp không cần lý do; để trống vẫn có ai, lúc nào, từ mấy sang mấy', thu(() => {
    const a = lop().rows.find((x: any) => typeof x.target === 'number' && x.coLoTrinh), moi = a.target === 7 ? 6.5 : 7;
    const r = sua.luuSuaCaLop(P.admin, FT, { rows: [{ studentId: a.studentId, target: moi }], idempotencyKey: '77d-17' });
    assert(r.daSua === 1, json(r));
    const v = conn.prepare('SELECT old_target, new_target, reason, actor_user_id FROM cycle_target_revisions ORDER BY id DESC LIMIT 1').get() as any;
    assert(v.old_target === a.target && v.new_target === moi && v.actor_user_id === P.admin.userId && !v.reason, json(v));
  }));

  check('77d-18 · số câu đọc: dán cả lớp không tăng theo số HV', thu(() => {
    const em = lop().rows, dem = (n: number) => { xoaNho(); const t = bang(['Họ tên', 'Target'], ...em.slice(0, n).map((e: any) => [e.fullName, 7])); let k = 0; const goc = conn.prepare.bind(conn); conn.prepare = (s: string) => { k++; return goc(s); };
      try { sua.docDanCaLop(P.admin, FT, { text: t, tieuDe: true, cot: ['fullName', 'target'], khop: em.slice(0, n).map((e: any) => e.studentId) }); } finally { delete conn.prepare; } return k; };
    const mot1 = dem(1), het = dem(em.length);
    console.log(`     77d-18: dán 1 HV ${mot1} câu, cả lớp ${em.length} HV ${het} câu`);
    datTran(het, mot1 + 1, 'dán cả lớp'); datTran(het, TRAN_GHI_LO.danCaLop, 'dán cả lớp');
  }));

  /* ------------------------------------------------------------------ 6 · lưới thật (React thật, máy chủ là hàm thật) */
  const chon = (g: any, j: number) => g.go1(`select[aria-label="Cột ${j}: dán vào"]`);
  const cotDangChon = (g: any) => g.doc.body.querySelectorAll('select').filter((x: any) => /^Cột \d+: dán vào$/.test(x.getAttribute('aria-label') ?? '')).map((x: any) => x.value).join(' ');
  const oL = (g: any, nhan: string) => { const x = g.go1(`input[aria-label="${nhan}"]`); if (!x) throw new Error(`không thấy ô "${nhan}": ${g.doc.body.querySelectorAll('input').map((y: any) => y.getAttribute('aria-label')).join(' | ')}`); return x; };
  const danVao = async (g: any, el: any, s: string, html = '') => { const e = await g.phat(el, 'paste', { clipboardData: { getData: (k: string) => (k === 'text/html' ? html : s) } }); await g.yen(60); return e; };

  const moThem = async (lopId = FT) => {
    const l = conn.prepare('SELECT id, code, programme_code, branch_id, start_date, route FROM classes WHERE id = ?').get(lopId) as any, gui: any[] = [];
    const g = await moDomGia(`export { IntakePanel } from './modules/students/IntakePanel.tsx';`, { nhanh: 50, api: (_m, u, b) => {
      xoaNho();
      if (u === '/ref/classes') return [{ ...l, scoring_mode: lopId === FOU ? 'ratio' : 'ielts_band' }];
      try {
        if (u === '/intake/preview') return JSON.parse(json(intake.xemTruocNhap(P.admin, b)));
        if (u === '/intake/parse') { gui.push(b); return JSON.parse(json(intake.parsePaste(b.text, { classId: b.classId, coTieuDe: b.coTieuDe, cot: b.cot }))); }
      } catch (e: any) { return { ma: e.status ?? 500, than: { error: e.message } }; }
      return null;
    } });
    await g.ve('IntakePanel', { defaultClass: { id: lopId, code: l.code }, onClose: () => {}, onDone: () => {} }); await g.yen(30);
    return { g, gui, dan: (s: string, el?: any, html?: string) => danVao(g, el ?? g.go1('textarea'), s, html), xong: async () => { await g.bam(/^\|?Dán \d+ cột cho|Dán \d+ cột cho/); await g.yen(60); },
      ten: () => g.doc.body.querySelectorAll('input').filter((x: any) => /^Họ và tên dòng/.test(x.getAttribute('aria-label') ?? '')).map((x: any) => x.value).join() };
  };

  await checkAsync('77d-19 · lưới Thêm HV: dán → chọn cột → Dán; đổi cột, Bỏ qua, một trường chỉ một cột; một Hoàn tác cho cả lần dán', async () => {
    const { g, gui, dan, xong, ten } = await moThem();
    await g.go(oL(g, 'Họ và tên dòng 1'), 'Có Sẵn Thử'); await g.yen(60);
    await dan(bang(['An Thử', 6, 5.5, 5, 6, 6.5], ['Bình Thử', 5, 5, 5, 5, 5]));
    assert(cotDangChon(g) === 'fullName entryListening entryReading entryWriting1 entryWriting2 entrySpeaking', cotDangChon(g));
    assert(!g.doc.body.querySelectorAll('input').some((x: any) => /^Dán cột/.test(x.getAttribute('aria-label') ?? '')) && g.chu().includes('Bình Thử'), 'còn ô tích riêng, hoặc không thấy chữ dưới cột');
    await g.go(chon(g, 4), 'entryWriting'); await g.go(chon(g, 5), 'entrySpeaking');
    assert(cotDangChon(g) === 'fullName entryListening entryReading entryWriting entrySpeaking ', `chọn trùng trường: cột kia phải về Bỏ qua — ${cotDangChon(g)}`);
    await xong();
    assert(json(gui[0].cot) === json(['fullName', 'entryListening', 'entryReading', 'entryWriting', 'entrySpeaking', null]), json(gui));
    assert(ten() === 'Có Sẵn Thử,An Thử,Bình Thử' && oL(g, 'W dòng 2').value === '5.0' && oL(g, 'S dòng 2').value === '6.0' && !g.go1('input[aria-label="W1 dòng 2"]') && !!g.tim('button', /\+ W1/)[0], `lưới sau khi dán: ${ten()}`);
    assert(g.chu().includes('Đã dán 5 cột cho 2 HV'), g.chu().slice(0, 600));
    await g.go(oL(g, 'L dòng 3'), '8'); await g.yen(60);
    await g.bam('Hoàn tác'); await g.yen(60);
    assert(ten() === 'Có Sẵn Thử', `Hoàn tác: dòng mới của lần dán không còn Họ tên thì đi cả dòng: ${ten()}`);
    assert(!g.chu().includes('Đã dán') && !g.tim('button', 'Chọn lại cột').length, 'hoàn tác rồi mà còn dòng "Đã dán"');
    await g.het();
  });

  await checkAsync('77d-20 · lưới Thêm HV: dán thêm cột cho HV đang có thì ghép theo tên, ô trống không xoá, không ra dòng đôi; Hoàn tác trả đúng ô cũ', async () => {
    const { g, dan, xong, ten } = await moThem();
    await dan(bang(['Họ tên', 'Ngày sinh', 'Target'], ['An Thử', '5/3/2010', 6], ['Bình Thử', '6/3/2010', 7])); await xong();
    await dan(bang(['Tên', 'Target', 'Email'], ['Bình Thử', '', 'binh77d@example.test'], ['An Thử', '6,5', '']), oL(g, 'Target dòng 1')); await xong();
    assert(ten() === 'An Thử,Bình Thử' && oL(g, 'Target dòng 1').value === '6.5' && oL(g, 'Target dòng 2').value === '7.0' && oL(g, 'Email dòng 2').value === 'binh77d@example.test', `${ten()} · ${oL(g, 'Target dòng 2').value}`);
    await g.bam('Hoàn tác'); await g.yen(60);
    assert(ten() === 'An Thử,Bình Thử' && oL(g, 'Target dòng 1').value === '6.0' && oL(g, 'Email dòng 2').value === '', 'Hoàn tác không trả ô cũ');
    /* Dán một cột vào ô đang đứng: theo thứ tự, nói rõ, bắt đầu ở dòng đó. */
    await dan('7\r\n8\r\n', oL(g, 'Target dòng 2'));
    assert(g.chu().includes('Không có Họ và tên') && cotDangChon(g) === 'target', `${cotDangChon(g)} · ${g.chu().slice(0, 400)}`);
    await g.bam('Thôi dán'); await g.yen(30);
    assert(ten() === 'An Thử,Bình Thử' && oL(g, 'Target dòng 1').value === '6.0', 'Thôi dán làm đổi lưới');
    await g.het();
  });

  await checkAsync('77d-21 · lưới Thêm HV: ô sai vào lưới màu đỏ, HV đó chưa thêm được; sửa xong thì được; một ô dán thường không mở bảng', async () => {
    const { g, dan, xong } = await moThem();
    await dan(bang(['Họ tên', 'Email', 'L'], ['An Thử', emailThu(), 65], ['Bình Thử', emailThu(), 6])); await xong();
    assert(oL(g, 'L dòng 1').value === '65' && oL(g, 'L dòng 1').getAttribute('aria-invalid') === 'true' && /(^|\D)1 dòng sẵn sàng/.test(g.chu()) && g.chu().includes('1 dòng cần sửa'), g.chu().slice(-500));
    await g.go(oL(g, 'L dòng 1'), '6.5'); await g.yen(60);
    assert(/(^|\D)2 dòng sẵn sàng/.test(g.chu()), 'sửa ô sai rồi vẫn chặn');
    await g.bam(/\+ R$/); const e = await dan('7.0\r\n', oL(g, 'R dòng 1'));
    assert(!e.defaultPrevented && !g.chu().includes('Thôi dán'), 'dán một ô vào lưới phải như gõ thường');
    await g.het();
  });

  const moSua = async (p: any = P.admin) => {
    const gui: any[] = [], luu: any[] = [];
    const g = await moDomGia(`export { SuaCaLopPanel } from './modules/students/SuaCaLopPanel.tsx';`, { nhanh: 50, api: (m, u, b) => {
      xoaNho();
      try {
        if (u.endsWith('/sua-ca-lop') && m === 'GET') return JSON.parse(json(sua.duLieuSuaCaLop(p, FT)));
        if (u.endsWith('/xem-truoc')) return JSON.parse(json(sua.xemTruocSuaCaLop(p, FT, b)));
        if (u.endsWith('/sua-ca-lop/dan')) { gui.push(b); return JSON.parse(json(sua.docDanCaLop(p, FT, b))); }
        if (u.endsWith('/sua-ca-lop')) { luu.push(b); return { daSua: b.rows.length }; }
      } catch (e: any) { return { ma: e.status ?? 500, than: { error: e.message } }; }
      return null;
    } });
    await g.ve('SuaCaLopPanel', { classId: FT, onClose: () => {}, onDone: () => {} }); await g.yen(30);
    const mo = async () => { if (!g.go1('textarea')) await g.bam('Dán từ Excel'); };
    return { g, gui, luu, dan: async (s: string, el?: any, html?: string) => { if (!el) await mo(); return danVao(g, el ?? g.go1('textarea'), s, html); }, xong: async () => { await g.bam(/Dán \d+ cột cho/); await g.yen(60); } };
  };

  await checkAsync('77d-22 · lưới Sửa cả lớp: mở sẵn nhóm Học tập; dán hai cột Họ tên, Target; ô trống không xoá; một Hoàn tác; lưu không cần lý do', async () => {
    const em = lop().rows, { g, luu, dan, xong } = await moSua();
    const nhom = (t: string) => g.tim('button', new RegExp(`\\|${t}`))[0];
    assert(nhom('Học tập')?.getAttribute('aria-pressed') === 'true' && !g.go1(`input[aria-label="L · ${em[0].fullName}"]`), 'chưa mở sẵn nhóm Học tập');
    const T = (i: number) => oL(g, `Target · ${em[i].fullName}`), cu = [0, 1, 2].map((i) => T(i).value), moi = cu.map((v) => (v === '7.5' ? '8.0' : '7.5'));
    await dan(bang(['Họ tên', 'Target'], [em[2].fullName, moi[2]], [em[0].fullName, moi[0]], [em[1].fullName, ''], ['Người Lạ Thử', 5]));
    assert(g.chu().includes('Không khớp') && g.chu().includes('Không có trong lớp') && g.chu().includes('Dán 1 cột cho 3 HV'), g.chu().slice(0, 900));
    await xong();
    assert(T(0).value === moi[0] && T(1).value === cu[1] && T(2).value === moi[2], `Target sau khi dán: ${[0, 1, 2].map((i) => T(i).value)}`);
    assert(g.chu().includes('Lý do đổi Target') && !/Lý do đổi Target[^A-Za-z]*\*/.test(g.chu()), 'Lý do đổi Target còn dấu *');
    await g.go(T(1), '9.0'); await g.yen(60);
    await g.bam('Hoàn tác'); await g.yen(60);
    assert(T(0).value === cu[0] && T(1).value === '9.0' && T(2).value === cu[2], 'Hoàn tác phải trả đúng ô đã dán, giữ ô gõ sau');
    await g.bam('Lưu 1 HV'); await g.yen(60);
    assert(luu.length === 1 && luu[0].rows.length === 1 && luu[0].rows[0].studentId === em[1].studentId, `lưu không lý do: ${json(luu)}`);
    await g.het();
  });

  await checkAsync('77d-23 · lưới Sửa cả lớp: ô sai vào lưới màu đỏ, chỉ HV đó chưa lưu được; dán điểm thì sang nhóm Đầu vào', async () => {
    const em = lop().rows, { g, luu, dan, xong } = await moSua();
    await dan(bang([em[0].fullName, 6, 5.5, 5, 6], [em[1].fullName, 65, 5, 5, 5]));
    assert(cotDangChon(g) === 'fullName dvL dvR dvW dvS', cotDangChon(g));
    await g.go(chon(g, 4), ''); await xong();
    const L = (i: number) => oL(g, `L · ${em[i].fullName}`);
    assert(L(0).value === '6.0' && L(1).value === '65' && L(1).getAttribute('aria-invalid') === 'true', 'ô sai không vào lưới');
    assert(!g.doc.body.querySelectorAll('input').some((x: any) => x.getAttribute('aria-label') === `Target · ${em[0].fullName}`), 'chưa sang nhóm Đầu vào');
    await g.bam('Lưu 1 HV'); await g.yen(60);
    assert(luu[0]?.rows.length === 1 && luu[0].rows[0].studentId === em[0].studentId && !('dvW' in luu[0].rows[0]), json(luu));
    await g.het();
  });

  await checkAsync('77d-24 · lưới Sửa cả lớp: một cột không tiêu đề dán vào ô Target: theo thứ tự từ HV đó, nói rõ, đổi được HV bắt đầu; ghép tay dòng không khớp', async () => {
    const em = lop().rows, { g, gui, dan, xong } = await moSua();
    const T = (i: number) => oL(g, `Target · ${em[i].fullName}`), cu = T(3).value;
    await dan('6\r\n\r\n6,5\r\n', T(1));
    assert(g.chu().includes('Không có Họ và tên') && g.go1('select[aria-label="Dán từ HV"]').value === '1', g.chu().slice(0, 500));
    await g.go(g.go1('select[aria-label="Dán từ HV"]'), '0'); await xong();
    assert(T(0).value === '6.0' && T(2).value === '6.5' && T(3).value === cu && gui[0].tu === 0, `theo thứ tự: ${[0, 1, 2, 3].map((i) => T(i).value)}`);
    await dan(bang(['Họ tên', 'Target'], ['Tên Gõ Sai Thử', 5]));
    await g.go(g.go1('select[aria-label="Dòng 1: dán vào"]'), String(em[4].studentId)); await xong();
    assert(T(4).value === '5.0', 'ghép tay không vào đúng HV');
    await g.het();
  });

  /* ------------------------------------------------------------------ 7 · bảng tình huống sau lượt rà mã (31/12): không chắc thì vàng, không tự ghi */
  const K4 = { them: ['entryListening', 'entryReading', 'entryWriting', 'entrySpeaking'], sua: ['dvL', 'dvR', 'dvW', 'dvS'] };
  const haiLuoi = (fn: (bc: any, k: string[], w1: string, w2: string, ovr: string) => void) => {
    fn(bcThem(), K4.them, 'entryWriting1', 'entryWriting2', 'baselineScore'); fn(bcSua(), K4.sua, 'dvW1', 'dvW2', 'baseline');
  };
  const la = (text: string, bc: any, mong: string, o?: any) => { const x = doan(text, bc, o); assert(x.chu === mong, `[${bc.luoi}] cần "${mong}", ra "${x.chu}" · ${json(x.raw)}`); return x; };

  check('77d-25 · tiêu đề hai dòng, ô gộp: đọc theo cả hai dòng, dòng phụ không thành HV; ô gộp một dòng thì vàng', () => haiLuoi((bc, [l, r, w, s], w1, w2, ovr) => {
    const x = la(bang(['Họ tên', 'Ngày sinh', 'Đầu vào', '', '', '', 'Target'], ['', '', 'L', 'R', 'W', 'S', ''], ['An Thử', '05/03/2010', 6, 5.5, 5, 6, 7]), bc, `fullName dob ${l} ${r} ${w} ${s} target`);
    assert(x.td && x.raw.length === 2 && x.raw[1][0] === 'An Thử', json(x.raw));
    la(bang(['Họ tên', 'L', 'R', 'Writing', '', 'S'], ['', '', '', 'Task 1', 'Task 2', ''], ['An Thử', 6, 5, 5, 6, 7]), bc, `fullName ${l} ${r} ${w1} ${w2} ${s}`);
    la(bang(['Họ tên', 'Writing', ''], ['', 'W1', 'W2'], ['An Thử', 5, 6]), bc, `fullName ${w1} ${w2}`);
    /* Nhóm ở dòng trên, tên cột ở dòng dưới; điểm đầu ra không vào điểm đầu vào. */
    la(bang(['', 'Đầu vào', '', 'Đầu ra', ''], ['Họ tên', 'L', 'R', 'L', 'R'], ['An Thử', 5, 5, 7, 7]), bc, `fullName ${l} ${r} -? -?`);
    la(bang(['Họ tên', 'Đầu ra', '', 'Target'], ['', 'L', 'R', ''], ['An Thử', 7, 7, 6]), bc, 'fullName -? -? target');
    /* Ô gộp mà không có dòng phụ: cột đầu nhóm cũng phải vàng. */
    la(bang(['Họ tên', 'Đầu vào', '', '', ''], ['An Thử', 6, 5.5, 5, 6]), bc, `fullName ${ovr}? -? -? -?`);
    la(bang(['Họ tên', 'Writing', ''], ['An Thử', 5, 6]), bc, `fullName ${w}? -?`);
    la(bang(['Họ tên', 'Target', ''], ['An Thử', 5, '']), bc, 'fullName target');
    /* Dòng HV đầu tiên không bị nuốt làm dòng phụ. */
    const hv = doan(bang(['Họ tên', 'Target', 'Email'], ['An Thử', '', ''], ['Bình Thử', 7, 'b@x.vn']), bc);
    assert(hv.raw.length === 3 && hv.raw[1][0] === 'An Thử', json(hv.raw));
  }));

  check('77d-26 · dòng đầu là KCK, N/A hoặc đang đứng ở một ô của lưới: là HV, điểm không lệch dòng; tên cột đã biết vẫn là tiêu đề', () => {
    const td = (t: string, n?: number, tai?: string) => D.coDongTieuDe(D.tachBang(t), n, tai);
    for (const dau of ['KCK', '6.5 KCK', 'N/A', '-', 'không cam kết']) assert(!td(`${dau}\n6.5\n7\n`, 6), `"${dau}" bị coi là tiêu đề`);
    assert(!td('vắng\n6.5\n7\n', 6, 'target') && td('Target\n6.5\n7\n', 6, 'target') && td('Mục tiêu\n6.5\n', 1, 'dvL'), 'đang đứng ở ô');
    const bc = bcSua(), raw = D.tachBang('KCK\n6.5\n7\n'), t2 = D.coDongTieuDe(raw, 4, 'target'), hv = LOP;
    assert(json(D.khopBang(raw, t2, ['target'], bc, hv, 0).map((k: any, i: number) => [k.id, D.docBang(raw, t2, ['target'], bc)[i][0].v])) === json([[11, 'KCK'], [12, '6.5'], [13, '7.0']]), 'điểm lệch HV');
  });

  check('77d-27 · tên trùng hẳn thắng tên bỏ dấu; ghép kiểu bỏ dấu mà ngày sinh khác thì vào Không khớp', () => {
    const anh = [{ id: 1, ten: 'Mai Lan Ánh', dob: '2010-05-05' }, { id: 2, ten: 'Mai Lan Anh', dob: '2011-01-01' }];
    for (const them of [false, true]) {
      assert(ghep(them, [{ ten: 'Mai Lan Anh', o: '6' }, { ten: 'Mai Lan Ánh', o: '7' }], { hv: anh }) === '2 | 1', ghep(them, [{ ten: 'Mai Lan Anh', o: '6' }, { ten: 'Mai Lan Ánh', o: '7' }], { hv: anh }));
      assert(ghep(them, [{ ten: 'Mai Lan Anh', dob: '2012-01-01' }], { hv: [anh[0]] }) === (them ? 'moi' : 'Không có trong lớp'), 'điểm vào HV khác');
      assert(ghep(them, [{ ten: 'Mai Lan Anh', dob: '2010-05-05' }], { hv: [anh[0]] }) === '1' && ghep(them, [{ ten: 'MAI LAN ANH' }], { hv: [anh[0]] }) === '1', 'gõ không dấu vẫn ghép được');
    }
  });

  check('77d-28 · hai cột cùng trường, hai bộ kỹ năng, hai cột tên, điểm thô /40, mã năm chữ số: đều vàng', () => haiLuoi((bc, [l, r, w, s]) => {
    la(bang(['Họ tên', 'L', 'R', 'W', 'S', 'L', 'R', 'W', 'S'], ['An Thử', 4, 4, 4, 4, 7, 7, 7, 7]), bc, `fullName ${l}? ${r}? ${w}? ${s}? -? -? -? -?`);
    la(bang(['Phạm Phụ Huynh', 'An Thử', 'a@x.vn'], ['Lê Phụ Huynh', 'Bình Thử', 'b@x.vn']), bc, 'fullName? -? email');
    const g = bc.luoi === 'them' ? 'entryGrammar' : 'dvGrammar';
    la(bang(['An Thử', '32/40', '30/40'], ['Bình Thử', '28/40', '25/40']), bc, `fullName ${g}? -?`); la(bang(['An Thử', '32/40'], ['Bình Thử', '28/40']), bc, `fullName ${g}?`);
    la(bang(['20123', 'An Thử', '05/03/2010'], ['20124', 'Bình Thử', '02/01/2011']), bc, '-? fullName dob');
    la(bang(['Mã', 'Họ tên', 'Ngày sinh'], ['20123', 'An Thử', '40242']), bc, '-? fullName dob');
  }));

  check('77d-29 · Họ | Tên hai cột: ghép thành Họ và tên; đứng ngược thì vàng', () => haiLuoi((bc) => {
    for (const ho of ['Họ', 'Họ đệm', 'Họ và tên đệm', 'Họ và tên lót']) {
      const x = la(bang(['STT', ho, 'Tên', 'Target'], [1, 'Trần An', 'Thử', 7], [2, '', 'Bình', 6]), bc, '- fullName target');
      assert(x.raw[1][1] === 'Trần An Thử' && x.raw[2][1] === 'Bình', json(x.raw));
    }
    la(bang(['Tên', 'Họ', 'Target'], ['Thử', 'Trần An', 7]), bc, 'fullName? -? target');
    la(bang(['Họ và tên', '', 'Target'], ['Trần An', 'Thử', 7]), bc, 'fullName? fullName? target');   // Đợt 79c: ghép hai cột
    la(bang(['Họ và tên', '', 'Target'], ['Họ', 'Tên', ''], ['Trần An', 'Thử', 7]), bc, 'fullName target');
  }));

  check('77d-30 · dòng tên bảng hoặc dòng trống trên tiêu đề: bỏ các dòng đó; không có tiêu đề thì dòng trống đầu vẫn giữ chỗ', () => haiLuoi((bc, [l, r]) => {
    for (const tren of [[['DANH SÁCH LỚP FT 101', '', '']], [['', '', '']], [['TRUNG TÂM', '', ''], ['Lớp FT 101', '', 'GV: Cô Thử'], ['', '', '']]]) {
      const x = la(bang(...tren, ['Họ tên', 'L', 'R'], ['An Thử', 6, 5]), bc, `fullName ${l} ${r}`);
      assert(x.td && x.raw.length === 2, json(x.raw));
    }
    la(bang(['ĐIỂM THI ĐẦU VÀO', '', '', ''], ['Họ tên', 'Đầu vào', '', 'Target'], ['', 'L', 'R', ''], ['An Thử', 6, 5, 7]), bc, `fullName ${l} ${r} target`);
    assert(D.tachBang(bang(['An Thử', '05/03/2010', 6], ['Họ tên', 'Ngày sinh', 'Target'], ['Bình Thử', '06/03/2010', 7])).length === 3, 'dòng HV phía trên bị bỏ');
    assert(json(D.tachBang('\r\n6\r\n')) === json([[''], ['6']]), 'dòng trống đầu, không tiêu đề');
  }));

  check('77d-31 · Dự kiến thi đã qua: lưới Sửa nhận như máy chủ (lùi 3 năm), lưới Thêm thì không', () => {
    const doc = (bc: any, o: string) => D.docBang([[o]], false, ['examDate'], bc)[0][0], nam = +TODAY.slice(0, 4);
    assert(doc(bcSua(), `15/05/${nam - 1}`).loi === null && doc(bcSua(), `11/${nam - 2}`).loi === null && doc(bcSua(), `11/${nam - 5}`).loi, 'lưới Sửa');
    assert(doc(bcThem(), `15/05/${nam - 1}`).loi, 'lưới Thêm: máy chủ không nhận ngày đã qua');
  });

  await checkAsync('77d-32 · lưới Sửa: ngày gõ sai ở lại lưới khi đổi nhóm, khi mở rồi Thôi dán; vẫn chặn lưu HV đó, không xoá ngày sinh cũ', async () => {
    const em = lop().rows, trong = em.slice(4).find((r: any) => !r.examDate), { g, luu, dan } = await moSua(), nhom = async (t: string) => { await g.bam(new RegExp(`^${t}|\\|${t}`)); await g.yen(60); };
    const ns = (i: number) => oL(g, `Ngày sinh · ${em[i].fullName}`), go = async (el: any, v: string) => { await g.go(el, v); await g.phat(el, 'blur'); await g.phat(el, 'focusout'); await g.yen(60); };
    await go(oL(g, `Dự kiến thi · ${em[1].fullName}`), '31/02/2027'); await go(oL(g, `Tuần bắt đầu LT · ${em[2].fullName}`), 'tuần lạ');
    await nhom('Hồ sơ'); await go(ns(0), '31/02/2010');
    const con = (luc: string) => assert(ns(0).value === '31/02/2010' && ns(0).getAttribute('aria-invalid') === 'true' && !g.tim('button', /Lưu \d HV/).length, `${luc}: ${ns(0).value} · ${g.chu().slice(-200)}`);
    con('vừa gõ'); await nhom('Học tập');
    assert(oL(g, `Dự kiến thi · ${em[1].fullName}`).value === '31/02/2027' && oL(g, `Tuần bắt đầu LT · ${em[2].fullName}`).value === 'tuần lạ', 'ô tuần, Dự kiến thi mất chữ');
    assert(g.chu().includes('3 ô cần sửa'), g.chu().slice(-300));
    await dan(bang(['Họ tên', 'Target'], [em[3].fullName, 9])); await g.bam('Thôi dán'); await g.yen(60);
    assert(oL(g, `Dự kiến thi · ${em[1].fullName}`).value === '31/02/2027', 'Thôi dán làm mất chữ'); await nhom('Hồ sơ'); con('sau khi Thôi dán');
    await go(ns(0), '12/05/2010'); await g.yen(60); await g.bam('Lưu 1 HV'); await g.yen(60);
    assert(luu.length === 1 && luu[0].rows.length === 1 && luu[0].rows[0].dob === '2010-05-12', json(luu));
    await go(ns(1), '99/99'); await g.bam(`Hoàn tác Ngày sinh · ${em[1].fullName}`); await g.yen(60);
    assert(ns(1).value !== '99/99', '↺ không trả chữ cũ');
    /* Ô vốn trống (vừa xoá trắng, lưu rồi mở lại cũng vậy): gõ sai rồi trả về trống thì chữ sai phải đi. */
    await nhom('Học tập'); const w = () => oL(g, `Dự kiến thi · ${trong.fullName}`);
    assert(w().value === '', 'cần HV chưa có Dự kiến thi'); await go(w(), '99/99'); assert(w().value === '99/99', 'chưa giữ chữ sai');
    await g.bam(`Hoàn tác Dự kiến thi · ${trong.fullName}`); await g.yen(60); assert(w().value === '' && w().getAttribute('aria-invalid') !== 'true', `ô trống còn chữ sai: ${w().value}`);
    await g.het();
  });

  await checkAsync('77d-33 · lưới Thêm HV: ngày sinh, tuần gõ sai ở lại lưới khi mở rồi Thôi dán; HV đó chưa thêm được', async () => {
    const { g, dan, xong } = await moThem(), go = async (el: any, v: string) => { await g.go(el, v); await g.phat(el, 'blur'); await g.phat(el, 'focusout'); await g.yen(60); };
    await dan(bang(['Họ tên', 'Ngày sinh', 'Email'], ['An Thử', '05/03/2010', emailThu()], ['Bình Thử', '06/03/2010', emailThu()])); await xong();
    await go(oL(g, 'Ngày sinh dòng 1'), '31/02/2010'); await go(oL(g, 'Tuần bắt đầu LT dòng 2'), 'tuần lạ');
    await dan(bang(['Họ tên', 'L'], ['An Thử', 6]), oL(g, 'Họ và tên dòng 1')); await g.bam('Thôi dán'); await g.yen(60);
    assert(oL(g, 'Ngày sinh dòng 1').value === '31/02/2010' && oL(g, 'Tuần bắt đầu LT dòng 2').value === 'tuần lạ', `${oL(g, 'Ngày sinh dòng 1').value} · ${oL(g, 'Tuần bắt đầu LT dòng 2').value}`);
    assert(!/[1-9] dòng sẵn sàng/.test(g.chu()) && g.chu().includes('2 dòng cần sửa'), g.chu().slice(-400));
    await go(oL(g, 'Ngày sinh dòng 1'), '05/03/2010'); assert(/(^|\D)1 dòng sẵn sàng/.test(g.chu()), g.chu().slice(-400));
    await g.het();
  });

  await checkAsync('77d-34 · lưới Thêm HV: dán nhầm, sửa một ô rồi Hoàn tác thì dòng dán nhầm đi hết; Chọn lại cột vào đúng dòng cũ, không ra dòng đôi', async () => {
    const { g, dan, xong, ten } = await moThem();
    await dan(bang(['An Thử', 6, 5.5, 5, 6], ['Bình Thử', 5, 5, 5, 5])); await xong();
    await g.bam(/\+ Ngày sinh/); await g.go(oL(g, 'Ngày sinh dòng 1'), '05/03/2010'); await g.phat(oL(g, 'Ngày sinh dòng 1'), 'blur'); await g.phat(oL(g, 'Ngày sinh dòng 1'), 'focusout'); await g.yen(60);
    await g.bam('Chọn lại cột'); await g.yen(60); await g.go(chon(g, 2), 'entryReading'); await xong();
    assert(ten() === 'An Thử,Bình Thử' && oL(g, 'Ngày sinh dòng 1').value === '05/03/10' && oL(g, 'R dòng 1').value === '6.0' && !g.go1('input[aria-label="L dòng 1"]'), `chọn lại cột: ${ten()} · ${g.chu().slice(-300)}`);
    await g.bam('Hoàn tác'); await g.yen(60);
    assert(ten() === '' && !g.go1('input[aria-label="Họ và tên dòng 2"]') && !g.go1('input[aria-label="Ngày sinh dòng 1"]')?.value && !(g.go1('input[aria-label="R dòng 1"]')?.value), `Hoàn tác còn ô dán nhầm: ${ten()}`);
    await g.het();
  });

  await checkAsync('77d-35 · lưới Sửa: xoá W1, W2 trong lưới rồi dán W thì W vào lưới; dán cả W1, W2, W thì bảng dán nói W tự tính', async () => {
    const em = lop().rows;
    const { g, dan, xong } = await moSua(), o = (k: string) => oL(g, `${k} · ${em[0].fullName}`);
    await dan(bang(['Họ tên', 'W1', 'W2', 'W'], [em[0].fullName, 6, 6, 7])); assert(g.chu().includes('Có W1 W2 thì W tự tính'), g.chu().slice(0, 600)); await xong();
    assert(o('W1').value === '6.0' && o('W').value !== '7.0', `W dán đè W tự tính: ${o('W').value}`);
    await g.go(o('W1'), ''); await g.go(o('W2'), ''); await g.yen(60);
    await dan(bang(['Họ tên', 'W'], [em[0].fullName, 7])); await xong(); assert(o('W').value === '7.0', `W không vào: ${o('W').value}`);
    await g.het();
  });
  check('77d-36 · máy chủ trả W đã dán về cho lưới quyết, kể cả khi HV đang lưu W1 và W2', thu(() => {
    const em = lop().rows[0]; sua.luuSuaCaLop(P.admin, FT, { rows: [{ studentId: em.studentId, dvW1: '6', dvW2: '6' }], idempotencyKey: '77d-36' }); xoaNho();
    const kq = danSua(bang(['Họ tên', 'W'], [em.fullName, 7])).kq; assert(json(kq.rows[0]?.o) === '{"dvW":"7.0"}', json(kq));
  }));

  /* ------------------------------------------------------------------ 8 · Excel thật (31/12, 43 bảng) */
  /** HTML đúng khuôn Excel 16 đưa ra khi chép: định dạng ô nằm ở lớp `.xlNN`, ô gộp là rowspan / colspan. `[chữ, định dạng]`. */
  const htmlExcel = (dong: (string | [string, string])[][]) => {
    const dd = [...new Set(dong.flat().flatMap((o) => (Array.isArray(o) ? [o[1]] : [])))];
    return `<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><style>\r\n<!--td\r\n\t{padding-top:1px;\r\n\tmso-number-format:General;}\r\n.xl65\r\n\t{mso-number-format:"\\@";}\r\n${dd.map((f, i) => `.xl${66 + i}\r\n\t{mso-number-format:"${f}";}\r\n`).join('')}--></style></head><body><table border=0>\r\n<!--StartFragment-->\r\n <col width=99>\r\n`
      + dong.map((d) => ` <tr height=19 style='height:14.4pt'>\r\n${d.map((o, j) => (Array.isArray(o) ? `  <td class=xl${66 + dd.indexOf(o[1])} align=right>${o[0]}</td>` : `  <td ${j ? '' : 'height=19 '}class=xl65 style='height:14.4pt'>${o}</td>`)).join('\r\n')}\r\n </tr>\r\n`).join('') + '<!--EndFragment-->\r\n</table></body></html>';
  };
  /** Dán như trình duyệt đưa: chữ + HTML. Trả [giá trị cột đầu tiên có trường `f`, cột đó có vàng không]. */
  const danHtml = (dong: (string | [string, string])[][], bc: any, f: string, coHtml = true): [string, boolean, any] => {
    const text = D.ghiKieuNgay(bang(...dong.map((d) => d.map((o) => (Array.isArray(o) ? o[0] : o)))), coHtml ? htmlExcel(dong) : ''), raw = D.tachBang(text), td = D.coDongTieuDe(raw), c = D.doanCot(raw, td, bc), j = c.findIndex((x: any) => x.f === f);
    assert(j >= 0, `không có cột ${f}: ${json(raw)} ${json(c)}`);
    return [D.docBang(raw, td, c.map((x: any) => x.f), bc).map((d: any) => (d[j]?.loi ? 'ĐỎ' : d[j]?.v ?? '')).join(' '), !c[j].chac, { raw, text }];
  };
  const MD = 'm\\/d\\/yyyy', DM = 'dd\\/mm\\/yyyy', bay = (f: string | null, ...ds: string[]) => [['Họ và tên', 'Ngày sinh'], ...ds.map((x, i) => [`An Thử ${i}`, f ? [x, f] : x])] as (string | [string, string])[][];
  check('77d-37 · Excel ghi định dạng tháng trước: đọc đúng ngày, cột vàng, kể cả khi mọi ngày ≤ 12', () => haiLuoi((bc) => {
    for (const f of [MD, 'mm\\/dd\\/yyyy', '\\[$-409\\]m\\/d\\/yyyy\\;\\@', '\\[ENG\\]\\[$-409\\]m\\/d\\/yyyy\\\\ h\\:mm\\\\ AM\\/PM\\;\\@']) {
      const [v, vang, { raw }] = danHtml(bay(f, '3/5/2010', '7/4/2009', '2/11/2010'), bc, 'dob');
      assert(v === '2010-03-05 2009-07-04 2010-02-11' && vang, `${f}: ${v} ${vang}`); assert(D.boDauNgay(raw[1][1]) === '3/5/2010', 'chữ hiện phải như trong Excel');
    }
    assert(json(danHtml(bay(MD, '5/14/2010', '3/5/2010', '12/25/2009', '7/4/2009'), bc, 'dob').slice(0, 2)) === '["2010-05-14 2010-03-05 2009-12-25 2009-07-04",true]', 'cột có cả ngày > 12');
    assert(json(danHtml(bay(DM, '03/05/2010', '07/04/2009'), bc, 'dob').slice(0, 2)) === '["2010-05-03 2009-04-07",false]', 'định dạng ngày trước');
    const kt = danHtml([['Họ và tên', 'Email', 'Dự kiến thi'], ['An Thử', 'a@demo.test', ['3/5/2027', MD]], ['Bình Thử', 'b@demo.test', ['4/6/2027', MD]]], bc, 'examDate');
    assert(kt[0] === (bc.luoi === 'sua' ? '2027-03-05 2027-04-06' : '05/03/27 06/04/27') && kt[1], `Dự kiến thi: ${kt[0]}`);
  }));
  check('77d-38 · không HTML hoặc định dạng không rõ: cột tự lộ kiểu tháng trước thì đọc cả cột theo kiểu đó, vàng; không dấu hiệu thì ngày trước; lẫn hai kiểu thì ô lệch đỏ', () => haiLuoi((bc) => {
    for (const co of [false, true]) {
      const d = (...ds: string[]) => json(danHtml(bay(co ? 'Short Date' : null, ...ds), bc, 'dob', co).slice(0, 2));
      assert(d('5/14/2010', '3/5/2010', '12/25/2009', '7/4/2009') === '["2010-05-14 2010-03-05 2009-12-25 2009-07-04",true]', `cả cột tháng trước: ${d('5/14/2010', '3/5/2010', '12/25/2009', '7/4/2009')}`);
      assert(d('05/03/2010', '04/07/2009') === '["2010-03-05 2009-07-04",false]', 'không dấu hiệu: ngày trước, không vàng');
      assert(d('14/05/2010', '05/03/2010') === '["2010-05-14 2010-03-05",false]', 'cột ngày trước');
      assert(d('5/14/2010', '15/05/2010', '3/5/2010', '6/6/2010') === '["ĐỎ 2010-05-15 ĐỎ 2010-06-06",false]', `lẫn: ${d('5/14/2010', '15/05/2010', '3/5/2010', '6/6/2010')}`);
    }
    /* Excel theo máy (Short Date) mà ngày không có số 0 đứng trước: máy đặt kiểu Mỹ hay Úc không biết được → đọc ngày trước, nhưng vàng. */
    assert(json(danHtml(bay('Short Date', '3/5/2010', '7/4/2009'), bc, 'dob').slice(0, 2)) === '["2010-05-03 2009-04-07",true]', 'Short Date không số 0');
    /* Bảng s4e: hai ô gõ chữ dd/mm, một ô Excel Mỹ đã hiểu thành ngày m/d. */
    assert(danHtml([['Họ và tên', 'Ngày sinh'], ['An Thử', '15/05/2010'], ['Bình Thử', ['5/3/2010', MD]], ['Chi Thử', '28/02/2009']], bc, 'dob')[0] === '2010-05-15 ĐỎ 2009-02-28', 'ô lệch trong cột chữ');
    /* Không tiêu đề: cột ngày tháng trước vẫn nhận ra là Ngày sinh, HV đầu không thành tiêu đề. */
    const k = danHtml([['An Thử', ['5/14/2010', MD]], ['Bình Thử', ['3/5/2010', MD]]], bc, 'dob'); assert(k[0] === '2010-05-14 2010-03-05' && k[1], json(k));
  }));
  check('77d-39 · HTML không khớp chữ, không phải Excel, ô gộp, ô nhiều dòng: không gán nhầm ô', () => {
    const t = bang(['Họ và tên', 'Ngày sinh'], ['An Thử', '3/5/2010']);
    for (const h of ['', '<p>x</p>', htmlExcel(bay(MD, '3/5/2010', '3/5/2010')), htmlExcel([['Họ và tên', 'Ngày sinh'], ['An Thử', ['9/9/2010', MD]]])]) assert(D.ghiKieuNgay(t, h) === t, 'đánh dấu dù không khớp');
    const gop = htmlExcel([['a']]).replace(/<tr[\s\S]*<\/tr>/, '<tr><td rowspan=2 class=xl65>Họ và tên</td><td colspan=2 class=xl65>Đầu vào</td><td rowspan=2 class=xl65>Ngày sinh</td></tr><tr><td class=xl65>L</td><td class=xl65>R</td></tr><tr><td class=xl65>An<br>\r\n  Thử</td><td class=xl65>6</td><td class=xl65>5</td><td class=xl66>3/5/2010</td></tr>').replace('--></style>', `.xl66\r\n\t{mso-number-format:"${MD}";}\r\n--></style>`);
    const text = 'Họ và tên\tĐầu vào\t\tNgày sinh\r\n\tL\tR\t\r\n"An\nThử"\t6\t5\t3/5/2010\r\n', raw = D.tachBang(D.ghiKieuNgay(text, gop));
    assert(raw.length === 2 && raw[1][0] === 'An Thử' && D.docBang(raw, true, ['fullName', null, null, 'dob'], bcSua())[0][3].v === '2010-03-05', json(raw));
  });
  check('77d-40 · ngày có tên tháng tiếng Anh, mọi kiểu Excel hay ra; máy chủ đọc y như web', () => haiLuoi((bc) => {
    for (const o of ['May 14, 2010', 'May 14 2010', '14-May-10', '14-May-2010', '14 May 2010', '14 May, 2010', 'Friday, May 14, 2010', 'Friday, 14 May 2010', 'Fri 14-May-10', 'may 14, 2010', '14/May/2010', '2010-05-14', '5/14/2010 12:00:00 AM'])
      assert(danHtml(bay(null, o), bc, 'dob', false)[0] === '2010-05-14', `${o} → ${danHtml(bay(null, o), bc, 'dob', false)[0]}`);
    assert(danHtml(bay(null, 'March 5, 2010', 'December 25, 2009'), bc, 'dob', false)[0] === '2010-03-05 2009-12-25', 'tên tháng đủ chữ');
    for (const o of ['Foo 14, 2010', '14-May', 'May 41, 2010']) assert(danHtml(bay(null, o), bc, 'dob', false)[0] === 'ĐỎ', `${o} phải đỏ`);
    const kt = (o: string) => danHtml([['Họ và tên', 'Dự kiến thi'], ['An Thử', o]], bc, 'examDate', false)[0], s = bc.luoi === 'sua';
    assert(kt('May 14, 2027') === (s ? '2027-05-14' : '14/05/27') && kt('May-27') === (s ? '2027-05' : '05/2027') && kt('May 2027') === kt('May-27'), `Dự kiến thi: ${kt('May 14, 2027')} ${kt('May-27')}`);
  }));
  await checkAsync('77d-41 · hai lưới thật: dán ngày m/d kèm HTML Excel → vàng, vào lưới và lưu đúng ngày; một ô ngày m/d dán vào lưới cũng qua bảng chọn cột', async () => {
    const o = (i: number, d: string): (string | [string, string])[] => [em[i].fullName, [d, MD]], em = lop().rows, vung = (ds: any[][]) => [bang(...ds.map((d) => d.map((x) => (Array.isArray(x) ? x[0] : x)))), htmlExcel(ds)] as const;
    const s = await moSua(), [t1, h1] = vung([['Họ và tên', 'Ngày sinh'], o(0, '3/5/2010'), o(1, '7/4/2009')]);
    await s.dan(t1, undefined, h1);
    assert(s.g.chu().includes('1 cột chưa chắc') && s.g.chu().includes('05/03/10') && !s.g.chu().includes('(m/d)'), s.g.chu().slice(0, 500)); await s.xong();
    assert(oL(s.g, `Ngày sinh · ${em[0].fullName}`).value === '05/03/10', oL(s.g, `Ngày sinh · ${em[0].fullName}`).value);
    const [t2, h2] = vung([[['2/11/2010', MD]]]), e = await s.dan(t2, oL(s.g, `Ngày sinh · ${em[2].fullName}`), h2);
    assert(e.defaultPrevented && cotDangChon(s.g) === 'dob', `một ô m/d: ${cotDangChon(s.g)}`); await s.xong();
    assert(oL(s.g, `Ngày sinh · ${em[2].fullName}`).value === '11/02/10', oL(s.g, `Ngày sinh · ${em[2].fullName}`).value);
    await s.g.bam(/Lưu 3 HV/); await s.g.yen(60); assert(s.luu[0].rows.map((x: any) => x.dob).sort().join() === '2009-07-04,2010-02-11,2010-03-05', json(s.luu)); await s.g.het();
    const th = await moThem(), [t3, h3] = vung([['Họ và tên', 'Ngày sinh'], ['An Thử', ['3/5/2010', MD]]]);
    await th.dan(t3, undefined, h3); await th.xong(); assert(oL(th.g, 'Ngày sinh dòng 1').value === '05/03/10', 'lưới Thêm'); await th.g.het();
  });

  check('77d-42 · Thêm HV Fast Track: đủ L R W S mà Overall trống thì Overall tự tính như Sửa thông tin (N195), danh sách lớp hiện ngay; thiếu thì để trống; Overall có sẵn giữ; lớp thường không có Overall', thu(() => {
    const E = { entryListening: 6, entryReading: 6, entryWriting1: 5, entryWriting2: 6, entrySpeaking: 5.5 };   // W = 5.5, TB 5.75 → 6.0
    const them = (id: number, ...r: object[]) => {
      const rows = r.map((x, i) => ({ fullName: `Ovr Thử ${i}`, email: emailThu(), ...x }));
      assert(intake.commitIntake(P.admin, { classId: id, rows, idempotencyKey: `77d-42-${id}` }).added === r.length, 'chưa thêm được');
      return rows.map((x) => conn.prepare('SELECT s.id, cy.baseline_score AS o FROM students s JOIN learning_cycles cy ON cy.student_id = s.id WHERE s.email = ?').get(x.email) as any);
    };
    const { entrySpeaking: _s, ...thieu } = E, ft = them(FT, E, { ...thieu, entryWriting: null }, { ...E, baselineScore: 5 }, { entryListening: 6, entryReading: 6.5, entryWriting: 6, entrySpeaking: 6 }, {});
    assert(json(ft.map((x) => x.o)) === '[6,null,5,6,null]', json(ft)); assert(them(FOU, E)[0].o === null, 'lớp thường');
    assert(classRoster(P.admin, FT).find((x: any) => x.id === ft[0].id)?.dauVao?.overall === 6, 'danh sách lớp còn "–"');
    const pv = intake.previewIntake(P.admin, { classId: FT, rows: [{ fullName: 'Ovr Sai Thử', email: emailThu(), ...E, entryListening: 65 }] }).rows[0];
    assert(pv.baselineScore === null && pv.issues.some((i: any) => i.field === 'entryListening' && i.muc === 'loi'), 'ô sai thì không tính');
  }));

  const { studentProfile }: any = await import('../students/profile.ts');
  const { dangSos }: any = await import('../classes/hocVienSos.ts');
  const { danhSachHocVienLop }: any = await import('../classes/hocVienLop.ts');
  const { xuatDanhSach }: any = await import('../classes/xuatDanhSach.ts');
  const { dauVaoTuMt0 }: any = await import('../fasttrack/mt0.ts');
  const { ghiBanChup }: any = await import('../loTrinh/banChup.ts');
  const { tongKetLoTrinh }: any = await import('../loTrinh/tongKet.ts');
  const { dauVaoLoTrinhMoi }: any = await import('../classes/luatLoTrinh.ts');
  const boDv = (id: number) => conn.prepare(`UPDATE learning_cycles SET baseline_attempt_id = NULL, baseline_score = NULL, baseline_source = NULL, baseline_listening = NULL, baseline_reading = NULL,
    baseline_writing = NULL, baseline_speaking = NULL, baseline_writing1 = NULL, baseline_writing2 = NULL, baseline_grammar = NULL WHERE id = ?`).run(id);
  const dongLt = (sid: number) => conn.prepare("SELECT * FROM learning_cycles WHERE student_id = ? AND status = 'active' ORDER BY seq DESC LIMIT 1").get(sid) as any;
  /** HV của MB FT 101 có lượt đã có điểm (có kỳ vọng, có thể đang SOS) và không có MT0. */
  const hvCoDiem = () => conn.prepare(`SELECT cy.id cid, cy.student_id sid, MIN(a.id) aid FROM learning_cycles cy JOIN enrollments e ON e.student_id = cy.student_id AND e.class_id = ? AND e.status = 'active'
      JOIN assessment_attempts a ON a.cycle_id = cy.id AND a.status != 'cancelled' AND EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = a.id AND s.band IS NOT NULL)
     WHERE cy.status = 'active' AND NOT EXISTS (SELECT 1 FROM assessment_attempts m WHERE m.cycle_id = cy.id AND m.kind = 'mt0') GROUP BY cy.id ORDER BY cy.id LIMIT 1`).get(FT) as any;

  check('77d-43 · Sửa cả lớp Fast Track: dán Họ tên, L, R, Target cho HV chưa có điểm đầu vào thì lưu hết, Overall để trống; dán thêm W, S thì Overall tự tính', thu(() => {
    const em = lop().rows[0]; boDv(dongLt(em.studentId).id); xoaNho();
    const tg = em.target === 8 ? 7.5 : 8, luu = (o: object, khoa: string) => { xoaNho(); const rows = [{ studentId: em.studentId, ...o }], is = sua.xemTruocSuaCaLop(P.admin, FT, { rows }).rows[0].issues.filter((x: any) => x.muc === 'loi'); assert(!is.length, json(is)); sua.luuSuaCaLop(P.admin, FT, { rows, idempotencyKey: khoa }); xoaNho(); return dongLt(em.studentId); };
    const kq = danSua(bang(['Họ tên', 'L', 'R', 'Target'], [em.fullName, 6, 6.5, tg])).kq.rows[0].o, c = luu(kq, '77d-43a');
    assert(c.baseline_listening === 6 && c.baseline_reading === 6.5 && c.baseline_writing === null && c.baseline_speaking === null && c.baseline_score === null && c.target_score === tg, json(c));
    const d = luu({ dvW1: '5', dvW2: '6', dvS: '5.5' }, '77d-43b'); assert(d.baseline_score === 6 && d.baseline_writing === 5.5, `đủ thì tự tính: ${d.baseline_score}`);
    const e = luu({ baseline: '', dvS: '' }, '77d-43c'); assert(e.baseline_score === null && e.baseline_listening === 6, 'bỏ Overall và S');
    const f = luu({ dvL: '', dvR: '', dvW1: '', dvW2: '', dvW: '' }, '77d-43d'); assert(f.baseline_source === null && f.baseline_listening === null, 'xoá hết');
  }));

  check('77d-44 · điểm đầu vào thiếu kỹ năng, Overall trống: kỳ vọng, SOS, MT của HV không đổi một số nào; mọi nơi đọc đầu vào hiện đúng ô có điểm, Overall đã lưu vẫn trống, Danh sách ghi số tạm "2/4" (N593); MT0 có điểm vẫn thắng', thu(() => {
    const h = hvCoDiem(); assert(h, 'cần HV có điểm MT, không MT0'); boDv(h.cid); xoaNho();
    const nap = () => {
      xoaNho(); const hs = studentProfile(P.admin, h.sid, h.cid), sos = dangSos(P.admin, {}), ds = danhSachHocVienLop(P.admin, {});
      return { hs, luot: json(hs.attempts), sos: json(sos), ds: ds.hocVien.find((x: any) => x.id === h.sid), ro: classRoster(P.admin, FT).find((x: any) => x.id === h.sid) };
    };
    const a = nap();
    sua.luuSuaCaLop(P.admin, FT, { rows: [{ studentId: h.sid, dvL: '6', dvR: '6.5' }], idempotencyKey: '77d-44' }); const b = nap(), bl = b.hs.cycle.baseline;
    assert(a.luot === b.luot && a.sos === b.sos && json(a.hs.currentBands) === json(b.hs.currentBands), 'điểm đầu vào thiếu làm đổi kỳ vọng, SOS hoặc điểm MT');
    assert(bl.score === null && bl.bands.listening === 6 && bl.bands.speaking === null && bl.dauVao.overall === null && b.ds.dauVao === 6.5 && b.ds.dauVaoDu === '2/4' && !b.ds.dauVaoMt0 && b.ro.dauVao.listening === 6 && b.ro.dauVao.overall === null, json([bl, b.ds.dauVao, b.ro.dauVao]));
    assert(json(b.ro.missing) === json(a.ro.missing), 'cờ Thiếu thông tin vẫn như khi chưa có Overall');
    const x = xuatDanhSach(P.admin, { ids: [h.sid], mau: 'ket-qua-thi', cot: ['ten', 'dauVao'], boLoc: '', pham: 'chon', xemTruoc: true }); assert(!/NaN|undefined/.test(json(x)), json(x).slice(0, 400));
    /* Lộ trình mới từ lộ trình này: chép đúng phần có, không bịa Overall. */
    const moi = dauVaoLoTrinhMoi({ ...dongLt(h.sid), id: -1 }, { ft: true, ma: dongLt(h.sid).programme_code }); assert(moi && moi.score === null && moi.l === 6 && moi.w === null, json(moi));
    /* Bản chụp và Tổng kết của lộ trình đã đóng. */
    conn.exec('SAVEPOINT tk'); ghiBanChup(conn, [h.cid], { lyDo: 'chuyen_lop', ngay: TODAY }); conn.prepare("UPDATE learning_cycles SET status = 'abandoned' WHERE id = ?").run(h.cid); xoaNho();
    const tk = tongKetLoTrinh(P.admin, h.cid); assert(tk.dauVao === null && tk.dauVaoKn.l === 6 && tk.dauVaoKn.s === null, json(tk.dauVaoKn)); conn.exec('ROLLBACK TO tk'); xoaNho();
    /* Nối MT0: có điểm thì thắng số nhập tay; điểm bị xoá thì số nhập tay hiện lại. */
    conn.prepare("UPDATE assessment_attempts SET kind = 'mt0', attempt_no = 0 WHERE id = ?").run(h.aid); dauVaoTuMt0(h.aid);
    const m = nap(); assert(dongLt(h.sid).baseline_attempt_id === h.aid && m.ds.dauVaoMt0 && m.ro.dauVao.mt0, json([m.ds.dauVao, m.ro.dauVao]));
    conn.prepare('UPDATE assessment_scores SET band = NULL WHERE attempt_id = ?').run(h.aid); const n = nap();
    assert(n.ro.dauVao?.listening === 6 && n.ro.dauVao.overall === null && n.hs.cycle.baseline.dauVao.listening === 6, json(n.ro.dauVao));
  }));

  await checkAsync('77d-45 · lưới Thêm HV: Dự kiến thi là ngày thì ghi dd/mm/yy như Ngày sinh (dán, gõ tay), máy chủ đọc đúng ngày; đủ cột thì lưới vừa 1440, tiêu đề Lộ trình không bị che', async () => {
    const nam = +TODAY.slice(0, 4) + 1, yy = String(nam).slice(2), { g, dan, xong } = await moThem(), email = emailThu();
    await dan(bang(['Họ tên', 'Email', 'Dự kiến thi'], ['An Thử', email, `15/01/${nam}`], ['Bình Thử', emailThu(), `03/${nam}`])); await xong();
    const o = (i: number) => oL(g, `Dự kiến thi dòng ${i}`); assert(o(1).value === `15/01/${yy}` && o(2).value === `03/${nam}`, `${o(1).value} ${o(2).value}`);
    const go = async (v: string) => { await g.go(o(2), v); await g.phat(o(2), 'blur'); await g.phat(o(2), 'focusout'); await g.yen(60); };
    await go(`20/06/${nam}`); assert(o(2).value === `20/06/${yy}`, `gõ tay: ${o(2).value}`); await go('31/02/2027'); assert(o(2).value === '31/02/2027' && o(2).getAttribute('aria-invalid') === 'true', 'chữ sai giữ nguyên');
    const pv = intake.previewIntake(P.admin, { classId: FT, rows: [{ fullName: 'An Thử', email, examDate: `15/01/${yy}` }] }).rows[0]; assert(pv.examDate === `${nam}-01-15`, `máy chủ: ${pv.examDate}`); await g.het();
    /* Bề ngang: 18 cột như bảng t1, email thật dài. */
    const t = await moThem(), dau = ['Họ và tên', 'Ngày sinh', 'Email', 'L', 'R', 'W1', 'W2', 'S', 'Grammar', 'Target', 'Dự kiến thi', 'Số lượng MT', 'Tuần bắt đầu LT', 'Lộ trình', 'TVV'];
    await t.dan(bang(dau, ['Nguyễn Hoàng Gia Khôi Thử', '05/03/2010', 'nguyen.hoang.gia.khoi.2010@example.test', 5, 5, 5, 6, 6, '30/50', '6.5 KCK', `15/01/${nam}`, 3, 'W3 SEP', 'LT1', ''])); await t.xong();
    const rong = Number(/calc\(\((\d+)px/.exec(t.g.go1('table.lh-them').getAttribute('style') ?? JSON.stringify(t.g.go1('table.lh-them').style))?.[1]); assert(rong > 1200 && rong <= 1396, `lưới rộng ${rong}`); await t.g.het();
  });
  await checkAsync('77d-46 · lưới Thêm HV: sửa tay ô khác rồi Hoàn tác thì cả dòng mới của lần dán đi, trừ dòng người dùng tự gõ tên; Chọn lại cột vẫn giữ chữ gõ tay, Thôi dán thì như Hoàn tác', async () => {
    const { g, dan, xong, ten } = await moThem(), t = bang(['An Thử', 6, 5.5, 5, 6], ['Bình Thử', 5, 5, 5, 5], ['Chi Thử', 4, 4, 4, 4]);
    const sua = async () => { await g.go(oL(g, 'L dòng 1'), '8'); await g.go(oL(g, 'Họ và tên dòng 2'), 'Bình Gõ Thử'); await g.yen(60); };
    await dan(t); await xong(); await sua(); await g.bam('Hoàn tác'); await g.yen(60);
    assert(ten() === 'Bình Gõ Thử' && !g.go1('input[aria-label="L dòng 1"]')?.value, `sau Hoàn tác: ${ten()}`);
    await g.bam(/Bỏ dòng 1|✕/).catch(() => {}); await g.go(oL(g, 'Họ và tên dòng 1'), ''); await g.yen(60);
    await dan(t, oL(g, 'Họ và tên dòng 1')); await xong(); await sua(); await g.bam('Chọn lại cột'); await g.yen(60); await xong();
    assert(ten() === 'An Thử,Bình Thử,Chi Thử' || ten() === 'An Thử,Bình Gõ Thử,Chi Thử', `chọn lại cột ra dòng đôi: ${ten()}`);
    await sua(); await g.bam('Chọn lại cột'); await g.yen(60); await g.bam('Thôi dán'); await g.yen(60); assert(ten() === 'Bình Gõ Thử', `Thôi dán sau Chọn lại cột: ${ten()}`); await g.het();
  });
  await checkAsync('77d-47 · nút Dán đếm đúng số cột sẽ ghi: cột W bị bỏ hết vì W tự tính, cột toàn ô trống thì không đếm', async () => {
    const em = lop().rows, { g, dan, xong } = await moSua();
    await dan(bang(['Họ tên', 'W1', 'W2', 'W', 'Target', 'Email'], [em[0].fullName, 6, 6, 7, 7, ''], [em[1].fullName, 5, 5, 6, 7, ''])); assert(g.chu().includes('Dán 3 cột cho 2 HV'), g.chu().slice(-200)); await xong(); assert(g.chu().includes('Đã dán 3 cột cho 2 HV'), 'câu sau khi dán');
    await dan(bang(['Họ tên', 'W'], [em[0].fullName, 7])); assert(g.go1('button[disabled]') && !/Dán \d+ cột cho/.test(g.chu()), `không cột nào ghi được: ${g.chu().slice(-200)}`); await g.het();
  });
}
