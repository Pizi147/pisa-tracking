/**
 * Đợt 39f (N496 ⑮): tin MỚI gọi việc cùng tên với danh sách Công việc (`tenViecDu`); khoá gộp, người nhận, số tin không đổi, tin cũ giữ chữ.
 * Mỗi ca chạm DB trong giao dịch cuộn lại. Tên trong ca là tên giả.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot39fTests(t: YThucTestKit) {
  const { check, assert, conn, TODAY, P, addDays } = t as any;
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { myWork }: any = await import('../worklist/mywork.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const kd: any = await import('../worklist/khanDong.ts');
  const { LOAI_KHUNG }: any = await import('../worklist/khungViec.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  console.log('\nĐỢT 39f — tên việc trong tin');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const la = (x: any): any[] => (x.con?.length ? x.con.flatMap(la) : [x]);
  const dong = (p: any, nguoi: string) => { xoaNho(); return (myWork(p, { nguoi }).dong as any[]).flatMap(la); };
  const la3 = (mong: string, co: string, nhan: string) => assert(co === mong, `${nhan}: "${co}" ≠ "${mong}"`);
  const tenDs = (it: any) => d.chuDuTen(d.tenViecDu(it)) as string;
  const tinSau = (moc: number) => all('SELECT user_id AS u, title, dedup_key AS k FROM notifications WHERE id > ? ORDER BY id', moc);
  const mocTin = () => (one('SELECT COALESCE(MAX(id), 0) AS n FROM notifications').n as number);

  check('D39f-1 · tên trong tin: mẫu máy đặt đổi theo danh sách; tên người gõ, tên đã kín, loại khác giữ nguyên', () => {
    const BANG: [string, string, string][] = [
      ['bao_ph', 'Trao đổi với PH · Phối hợp SOS · MT2 · Lê An', 'Trao đổi với PH · SOS · MT2 · Lê An'],
      ['bao_ph', 'Trao đổi với PH · Phối hợp SOS · Lê An', 'Trao đổi với PH · SOS · Lê An'],
      ['bao_ph', 'Trao đổi với PH · Tình hình học tập · Lê An', 'Trao đổi với PH · Tình hình học · Lê An'],
      ['bao_ph', 'Trao đổi với PH · Kết quả Final · Chuyển lớp · Lê An', 'Trao đổi với PH · Kết quả Final · kèm chuyển lớp · Lê An'],
      ['bao_ph', 'Trao đổi với PH · Lê An', 'Trao đổi với PH · Kết quả meeting · Lê An'],
      ['bao_ph', 'Trao đổi với PH · Vi phạm · WL3 · Lê An', 'Trao đổi với PH · Vi phạm · WL3 · Lê An'],
      ['bao_ph', 'Trao đổi với PH · Phối hợp SOS · MT2 · 2 HV: Lê An, Trần Bình', 'Trao đổi với PH · SOS · MT2 · 2 HV: Lê An, Trần Bình'],
      ['bao_ph', 'Trao đổi với PH · hỏi lại · Chuyển lớp · Lê An', 'Trao đổi với PH · hỏi lại · Chuyển lớp · Lê An'],
      ['bao_ph', 'Gọi cho ba Lê An · Lê An', 'Gọi cho ba Lê An · Lê An'],
      ['thi_that', 'Cập nhật KQ thi thật · Lê An', 'Nhập KQ · Thi thật · Lê An'],
      ['buoc_tiep', 'Chọn bước tiếp · Lê An', 'Chọn bước tiếp · Thi thật · Lê An'],
      ['bo_sung_ho_so', 'Bổ sung hồ sơ thiếu · Lê An', 'Bổ sung hồ sơ · Lê An'],
      ['ban_giao', 'Bàn giao · MB FT 101', 'Bàn giao · Chuyển lớp · MB FT 101'],
      ['ban_giao_gv', 'Bàn giao đổi GV · MB FT 101', 'Bàn giao · Đổi GV · MB FT 101'],
      ['tra_lai', 'Lần xử lý bị trả lại · Lê An', 'Sửa vi phạm · Lê An'],
      ['van_hanh', 'CVXL nhận thông tin · Lê An', 'Nhận thông tin · Lê An'],
      ['van_hanh', 'Trao đổi với PH · kết luận FT · Lê An', 'Trao đổi với PH · Kết luận FT · Lê An'],
      ['van_hanh', 'Bàn giao · chìa khoá phòng 3', 'Bàn giao · chìa khoá phòng 3'],
      ['van_hanh', 'Trao đổi với PH', 'Trao đổi với PH'],
      ['nhan_tin', 'Nhận thông tin · Chuyển lớp · MB FT 101', 'Nhận thông tin · Chuyển lớp · MB FT 101'],
      ['phoi_hop', 'Trao đổi ngắn với HV · Lê An', 'Trao đổi ngắn với HV · Lê An'],
      ['xu_ly', 'Xử lý vi phạm · Lê An', 'Xử lý vi phạm · Lê An'],
    ];
    for (const [loai, vao, mong] of BANG) la3(mong, d.tenTin(loai, vao), `${loai} · ${vao}`);
  });

  check('D39f-2 · dữ liệu mẫu: tên trong tin của Trao đổi với PH và việc máy tự sinh là phần đầu của tên ở danh sách', () => {
    const o = new Map<string, any>();
    for (const p of [P.head ?? P.mbManager, P.mbManager]) for (const x of dong(p, 'tat-ca')) o.set(x.key, x);
    let so = 0; const loi: string[] = [];
    const bang: Record<string, string> = { bao_ph: `SELECT id FROM viec_bao_ph WHERE trang_thai = 'mo'` };
    for (const loai of ['bao_ph', ...LOAI_KHUNG] as string[]) for (const id of bang[loai] ? all(bang[loai]).map((r) => r.id) : [...o.keys()].flatMap((k) => (k.startsWith(`${loai}:`) ? [Number(k.split(':')[1])] : []))) {
      let v: any; try { v = gv.docViec(loai, id); } catch { continue; }
      const it = o.get(/viec=(.*)$/.exec(gv.duongTinViec(loai, id, true, v.phuTrach[0] ?? null))?.[1] ?? ''); if (!it || it.tenRieng) continue;
      so += 1;
      const ten = d.tenTin(loai, v.tieuDe).replace(` · ${v.tenEm}`, ''), ds = tenDs(it).replace(/^Gán TVV/, 'Trao đổi với PH');
      if (!ds.startsWith(ten)) loi.push(`${loai}:${id} tin "${ten}" · danh sách "${ds}"`);
    }
    assert(so >= 5, `chỉ so được ${so} việc`); assert(!loi.length, loi.join('\n      '));
  });

  const viecPh = () => { const r = one(`SELECT v.id, s.full_name AS ten FROM viec_bao_ph v JOIN sos_coordination_actions k ON k.id = v.phoi_hop_id JOIN students s ON s.id = v.student_id WHERE v.trang_thai = 'mo' AND k.kind = 'talk_family' ORDER BY v.id LIMIT 1`);
    assert(r, 'dữ liệu mẫu: thiếu việc Trao đổi với PH của SOS'); return r as { id: number; ten: string }; };
  const nguoi = (tru: readonly number[]) => (one(`SELECT u.id FROM users u JOIN user_roles ur ON ur.user_id = u.id JOIN roles r ON r.id = ur.role_id AND r.key = 'consultant' WHERE u.status = 'active' AND u.id NOT IN (${tru.join() || 0}) ORDER BY u.id LIMIT 1`).id as number);
  const HEAD = P.mbManager;

  check('D39f-3 · có kết quả, sửa sau khi xong, Hoàn tác: tin mang tên mới, vẫn MỘT tin gộp trong khung 30 phút, tin chữ cũ cũng gộp và thu được', thu(() => {
    const { id, ten } = viecPh(), v = gv.docViec('bao_ph', id), p = { ...HEAD, fullName: 'Người Thử' };
    let moc = mocTin();
    gv.baoTheoDoiLo('bao_ph', [{ id, suKien: 'ket_qua', tieuDe: v.tieuDe, khoa: 'thu', studentId: v.studentId, phuTrach: v.phuTrach, them: [...v.phuTrach, nguoi([p.userId, ...v.phuTrach])] }], p.userId);
    let tin = tinSau(moc); assert(tin.length && tin.every((x) => x.title.includes('Trao đổi với PH · SOS') && x.title.endsWith(ten) && !x.title.includes('Phối hợp SOS')), JSON.stringify(tin));
    assert(tin.every((x) => x.k === `gv:bao_ph:${id}:ket_qua:thu`), 'khoá gộp giữ nguyên');
    moc = mocTin(); gv.baoSuaXong(v, p, 'sửa kết quả'); gv.baoSuaXong(v, p, 'sửa hạn');
    tin = tinSau(moc); assert(tin.length && new Set(tin.map((x) => x.u)).size === tin.length, `một người một tin: ${JSON.stringify(tin)}`);
    la3(`Người Thử đã sửa kết quả, sửa hạn · ${d.tenTin('bao_ph', v.tieuDe)}`, tin[0].title, 'gộp');
    gv.thuSuaXong(v, p, 'sửa hạn'); la3(`Người Thử đã sửa kết quả · ${d.tenTin('bao_ph', v.tieuDe)}`, tinSau(moc)[0].title, 'thu một mục');
    /* Tin gửi trước bản này còn chữ cũ: vẫn gộp, vẫn thu. */
    conn.prepare('UPDATE notifications SET title = ? WHERE id > ?').run(`Người Thử đã sửa kết quả · ${v.tieuDe}`, moc);
    gv.baoSuaXong(v, p, 'sửa hạn'); la3(`Người Thử đã sửa kết quả, sửa hạn · ${d.tenTin('bao_ph', v.tieuDe)}`, tinSau(moc)[0].title, 'gộp vào tin chữ cũ');
    conn.prepare('UPDATE notifications SET title = ? WHERE id > ?').run(`Người Thử đã sửa hạn · ${v.tieuDe}`, moc);
    gv.thuSuaXong(v, p, 'sửa hạn'); assert(!tinSau(moc).length, 'thu tin chữ cũ');
  }));

  check('D39f-4 · tên người dùng đặt lại (N167) vào tin nguyên chữ', thu(() => {
    const { id, ten } = viecPh();
    conn.prepare('INSERT INTO viec_ten (loai, ref_id, ten, sua_boi, sua_luc) VALUES (?, ?, ?, ?, ?)').run('bao_ph', id, 'Gọi lại cho ba', HEAD.userId, `${TODAY}T01:00:00.000Z`); xoaNho();
    const v = gv.docViec('bao_ph', id); la3(`Gọi lại cho ba · ${ten}`, v.tieuDe, 'tên việc');
    const moc = mocTin(); gv.baoSuaXong(v, HEAD, 'sửa hạn');
    assert(tinSau(moc).every((x) => x.title.endsWith(`· Gọi lại cho ba · ${ten}`)), JSON.stringify(tinSau(moc)));
  }));

  check('D39f-5 · Khẩn cấp một dòng danh sách: tin ghi tên dòng · kỹ năng · HV hoặc lớp; tắt thì gỡ', thu(() => {
    xoaNho(); const it = (myWork(HEAD, { nguoi: 'tat-ca' }).items as any[]).find((x) => x.group === 'score' && x.ownerId && x.ownerId !== HEAD.userId && kd.laViecLuat(x)); assert(it, 'dữ liệu mẫu: thiếu dòng chấm bật được Khẩn cấp');
    const moc = mocTin(); kd.datKhanDong(HEAD, { khoa: it.key, nhom: 'score', khan: true, khanCu: false });
    const [tin, thua] = tinSau(moc); assert(tin && !thua && tin.u === it.ownerId, JSON.stringify([tin, thua]));
    la3(`Khẩn cấp · ${tenDs(it)} · ${it.phu} · ${it.studentId ? it.studentName : it.classCode}`, tin.title, 'chữ');
    kd.datKhanDong(HEAD, { khoa: it.key, nhom: 'score', khan: false, khanCu: true }); assert(!tinSau(moc).length, 'tắt: gỡ tin chưa đọc');
  }));

  check('D39f-6 · tên dòng trong tin (`tenTinDong`): giữ kỹ năng, HV, lớp; tên người đặt giữ nguyên; việc tay như cũ', () => {
    const it = (o: any) => ({ key: 'x:1', studentId: 1, studentName: 'Lê An', classCode: 'MB FT 101', ...o });
    const BANG: [string, any, string][] = [
      ['chấm cả lớp', it({ studentId: null, studentName: 'Lớp MB FT 101', group: 'score', kind: 'mock', luot: 'mt:1', contextLabel: 'W1 JUL', tieuDe: 'Nhập điểm Listening, Reading' }), 'Chấm Test · MT1 · W1 JUL · Listening, Reading · MB FT 101'],
      ['mô tả Case', it({ group: 'ghi_nhan_xet', contextLabel: 'MT2', tuanThi: '2026-08-17', tieuDe: 'Mô tả Case · Reading · MT2 · Lê An' }), 'Mô tả Case · MT2 · W3 AUG · Reading · Lê An'],
      ['kết quả PA không kỹ năng', it({ group: 'mini_test', loaiPa: 'bo_tro_mien_phi', contextLabel: 'Bổ trợ miễn phí', tieuDe: 'Kết quả PA · Lê An' }), 'Kết quả PA · Bổ trợ miễn phí · Lê An'],
      ['chốt lộ trình', it({ studentId: null, studentName: 'Lớp MB FT 101', group: 'chot_len_ft', tieuDe: 'Chốt lộ trình · MB FT 101' }), 'Chốt lộ trình · MB FT 101'],
      ['tên riêng', it({ group: 'bao_ph_yt', tieuDe: 'Gọi lại cho ba · Lê An', tenRieng: 'Gọi lại cho ba' }), 'Gọi lại cho ba · Lê An'],
      ['việc tay', it({ key: 'mgmt:1', group: 'mgmt', studentId: null, tieuDe: 'In đề · Lê An', hangMuc: 'khac' }), 'In đề · Lê An'],
    ];
    for (const [nhan, x, mong] of BANG) la3(mong, d.tenTinDong(x), nhan);
  });

  const { readFileSync } = await import('node:fs');
  const { resolve } = await import('node:path');
  const { ROOT } = await import('../db.ts');
  const { cauDong, dongTinChuong }: any = await import('../../../shared/domain/cauTin.ts');
  const doc = (p: string) => readFileSync(resolve(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
  const css = doc('web/src/index.css');
  const co = (chuoi: string, re: RegExp, nhan: string) => assert(re.test(chuoi), `${nhan}: không thấy ${re}`);

  check('D39f-7 · hộp chuông (ý ①, N630 khung v82): rộng 560, chữ 14, cột ảnh 44; câu không cắt, lời tối đa hai hàng, hạn ở cột riêng; rê dòng thấy đủ chữ', () => {
    co(css, /\.tbc-hop \{[^}]*width: min\(560px,[^}]*font-size: 14px/, 'khung hộp');
    co(css, /\.tbc-luoi \{[^}]*grid-template-columns: 44px max-content minmax\(0, 1fr\) max-content/, 'bốn cột thẳng cả hộp');
    const cau = /\.tbc-cau \{[^}]*\}/.exec(css)![0]; assert(!/ellipsis|line-clamp|nowrap/.test(cau), `câu bị cắt: ${cau}`);
    co(css, /\.tbc-loi \{[^}]*-webkit-line-clamp: 2/, 'lời nhắn hai hàng');
    co(css, /\.tbc-han \{[^}]*grid-column: 4/, 'hạn ở cột cuối');
    co(doc('web/src/modules/platform/HopChuong.tsx'), /<li key=\{n\.id\} title=\{`\$\{nhanSr\}/, 'title đủ chữ');
    const tin = { id: 1, title: 'Việc mới · Trao đổi với PH · SOS · MT2 · Lê An', body: null, loai: 'giao', kind: 'giao_viec', boi: 2, ten_boi: 'Vy', cua_ban: 1, hv: null, student_id: 1, ten_hv: 'Lê An', lop: 'MB FT 101', mon: null, created_at: `${TODAY}T02:00:00.000Z` };
    for (const [han, mong] of [[TODAY, 1], [addDays(TODAY, -2), 1], [null, 0]] as [string | null, number][]) {
      const c = cauDong(dongTinChuong([{ ...tin, han }])[0], TODAY, '10:00');
      assert(c.duoi.filter((x: any) => x.o === 'han').length === mong && (!mong || c.duoi.at(-1).o === 'han'), `hạn ${han}: ${JSON.stringify(c.duoi)}`);
    }
  });

  check('D39f-8 · tin góc màn, hộp Nhắc việc, toast gọn (ý ②, N630): 400 / 400 / 24rem; tin góc có title đủ chữ', () => {
    co(css, /\.nv \.pu \{[^}]*width: 400px/, 'tin góc');
    co(css, /\.nv-hop \{[^}]*width: 400px/, 'Nhắc việc');
    co(doc('web/src/ui/Toast.tsx'), /vung-toast [^"]*max-w-\[min\(24rem,/, 'toast');
    assert(doc('web/src/modules/platform/NhacViec.tsx').split('className="tbc-mo" title={chu}').length === 3, 'hai dạng tin góc đều có title');
  });

  check('D39f-9 · cột phải Công việc 320, dưới 1440 còn 300 (ý ⑦); chip lớp một cột, không khoá 480 / 420', () => {
    co(css, /\.cv-trang \{ --pn-w: min\(60vw, 720px\);[^}]*--rong-ben: 300px; \}/, '1280');
    co(css, /@media \(min-width: 1440px\) \{ \.cv-trang \{[^}]*--rong-ben: 320px; \} \}/, '1440');
    co(css, /\.lct li > \.lct-chip \{ grid-area: 1 \/ 2 \/ span 3; \}/, 'chip bên phải');
  });
}
