/**
 * ĐỢT 42e (`docs/superpowers/specs/2026-12-26-sau-v75/42e-khung-viec-vua-sinh.md`, N494 mục 6 ⑩ · mục 8 ②): TVV hỏi tình hình là tuyến BA bước (TVV hỏi → GVCN trả lời → TVV báo PH) ·
 * đường ghi trả việc vừa sinh (`viecSinh`) · khung việc vừa sinh trên web.
 */
import fs from 'node:fs';
import { emailThu } from '../seed/emailThu.ts';

export async function runDot42eTests(t: { check: any; checkAsync: any; assert: any; conn: any; P: any; TODAY: string; addDays: any; classId: any }) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays, classId } = t;
  console.log('\nĐợt 42e — khung việc vừa sinh, tình hình học tập ba bước');
  const intake: any = await import('../classes/intake.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const th: any = await import('../yThuc/tinhHinh.ts');
  const bp: any = await import('../yThuc/baoPhTvv.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const ht: any = await import('../worklist/hoanThanh.ts');
  const bl: any = await import('../worklist/binhLuan.ts');
  const qh: any = await import('../worklist/quaHan.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const { xoaNho, soCauSql } = await import('../platform/nguCanhRequest.ts');
  const LOP = classId('MB FT 101'), GVCN = P.coreTeacher, QL = P.mbManager;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const thu = (fn: () => void | Promise<void>) => async () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); await fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const doc = <T,>(fn: () => T): T => { xoaNho(); try { return fn(); } finally { xoaNho(); } };
  let dem = 0;
  const tvvMoi = (ma: string) => loadPrincipal(accounts.createAccount(P.admin, { email: `d42e.${ma}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-dot42e', fullName: `TVV D42E ${ma}`, roles: [{ role: 'consultant', branches: ['MB'] }] }).userId);
  const A = tvvMoi('a'), B = tvvMoi('b');
  const moiEm = (tvv: number | null = A.userId): number => {
    const ten = `D42E HV ${++dem}-${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: LOP, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `d42e-${ten}` } as any);
    const id = one('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    boLichTuTao(conn, one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", id).id);
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv, id);
    return id;
  };
  const hoi = (sid: number, p = A) => doc(() => th.guiTinhHinh(p, { chieu: 'tvv_gvcn', studentIds: [sid], noiDung: `PH hỏi HV có theo kịp không ${++dem}` })).ids[0] as number;
  const TL = 'HV theo kịp, cần thêm Task 2';
  const traLoi = (id: number, chu = TL, p = GVCN) => doc(() => th.traLoiTinhHinh(p, id, { traLoi: chu }));
  /** Nút Hoàn tác ngay sau Hoàn thành (đường web gọi). */
  const lui = (p: any, id: number) => doc(() => ht.hoanThanhViec(p, 'tinh_hinh', id, { xong: false, nhanh: true }));
  const viec = (id: number) => all('SELECT * FROM viec_bao_ph WHERE tinh_hinh_id = ?', id);
  const cau = (id: number) => one('SELECT * FROM tinh_hinh_hoc_tap WHERE id = ?', id);
  const tin = (u: number, dau: string) => all('SELECT id, dedup_key AS k FROM notifications WHERE user_id = ? AND dedup_key LIKE ?', u, `${dau}%`);
  const baoXong = (v: number, p = A) => doc(() => bp.ghiKetQuaBaoPh(p, { viecIds: [v], ketQua: 'da_bao', ghiChu: 'Đã báo mẹ, mẹ đồng ý' }));

  // ------------------------------------------------------------------ Việc 1
  await checkAsync('42e-1a · GVCN trả lời → TVV của HV có đúng 1 việc báo PH, hạn Chủ nhật tối thiểu 4 ngày, GVCN theo dõi', thu(() => {
    const sid = moiEm(), id = hoi(sid);
    assert(viec(id).length === 0, 'chưa trả lời: chưa có việc');
    const r = traLoi(id);
    const v = viec(id);
    assert(r.sinh === true && v.length === 1 && v[0].trang_thai === 'mo' && v[0].student_id === sid && v[0].han === d.hanBaoPh(TODAY, 'tinh_hinh'), JSON.stringify([r, v]));
    assert(doc(() => gv.docViec('bao_ph', v[0].id)).phuTrach.join() === String(A.userId), 'TVV của HV giữ');
    assert(all(`SELECT 1 FROM viec_theo_doi WHERE loai = 'bao_ph' AND ref_id = ? AND user_id = ?`, v[0].id, GVCN.userId).length === 1, 'GVCN vừa trả lời theo dõi việc');
    assert(doc(() => (myWork(A, {}) as any).items).some((x: any) => x.key === `bao-ph:${v[0].id}` && x.mine), 'ở Công việc của TVV');
  }));

  await checkAsync('42e-1b · Người hỏi là người giữ việc: 1 tin việc mới, không tin "đã trả lời"; người khác hỏi thay: mỗi người đúng tin của mình', thu(() => {
    const id = hoi(moiEm()); traLoi(id);
    const v = viec(id)[0].id;
    const cuaA = () => all('SELECT dedup_key AS k FROM notifications WHERE user_id = ? AND (dedup_key LIKE ? OR dedup_key LIKE ? OR dedup_key LIKE ?)', A.userId, `bao-ph-moi:${v}:%`, `tinh-hinh-tra-loi:${id}%`, `gv:tinh_hinh:${id}:%`);
    assert(cuaA().length === 1 && cuaA()[0].k.startsWith('bao-ph-moi:'), JSON.stringify(cuaA()));
    const id2 = hoi(moiEm(), B); traLoi(id2);
    const v2 = viec(id2)[0].id;
    assert(tin(A.userId, `bao-ph-moi:${v2}:`).length === 1 && tin(A.userId, `tinh-hinh-tra-loi:${id2}`).length === 0 && tin(A.userId, `gv:tinh_hinh:${id2}:`).length === 0, 'A: đúng tin việc mới');
    assert(tin(B.userId, `tinh-hinh-tra-loi:${id2}`).length === 1 && tin(B.userId, `bao-ph-moi:${v2}:`).length === 0, 'B: đúng tin đã trả lời');
  }));

  await checkAsync('42e-1c · Sửa câu trả lời, bấm lưu hai lần: vẫn 1 việc, không thêm tin', thu(() => {
    const id = hoi(moiEm()); traLoi(id);
    const n = () => all('SELECT id FROM notifications WHERE user_id = ?', A.userId).length;
    const truoc = n();
    assert(traLoi(id).sinh === false && traLoi(id, 'HV theo kịp, thêm Task 1 nữa').sinh === false, 'không sinh lại');
    assert(viec(id).length === 1 && n() === truoc, `việc ${viec(id).length}, tin ${truoc} → ${n()}`);
  }));

  await checkAsync('42e-1d · Việc của TVV không đổi câu của GVCN: báo xong, mở lại, câu vẫn xong; GVCN đang mở lại mà TVV báo xong thì câu vẫn mở', thu(() => {
    const id = hoi(moiEm()); traLoi(id);
    const v = viec(id)[0].id;
    baoXong(v);
    assert(viec(id)[0].trang_thai === 'xong' && cau(id).trang_thai === 'xong', 'báo xong');
    doc(() => bp.moLaiBaoPh(A, v));
    assert(viec(id)[0].trang_thai === 'mo' && cau(id).trang_thai === 'xong', 'mở lại việc TVV: câu của GVCN giữ xong');
    doc(() => bl.vietBinhLuan(A, 'bao_ph', v, { noiDung: 'Mẹ hẹn gọi lại tối nay' }));
    assert(doc(() => th.moLaiTinhHinh(GVCN, id)).giuViec === true, 'giữ việc');
    baoXong(v);
    assert(cau(id).trang_thai === 'mo', 'GVCN đang viết lại: câu không tự xong');
  }));

  await checkAsync('42e-1e · Hoàn tác trả lời trong 2 phút: việc chưa ai đụng thì gỡ cùng tin; TVV đã ghi thì giữ', thu(() => {
    const id = hoi(moiEm()); traLoi(id);
    const v = viec(id)[0].id;
    lui(GVCN, id);
    assert(viec(id).length === 0 && cau(id).trang_thai === 'mo' && cau(id).tra_loi === TL, JSON.stringify(cau(id)));
    assert(tin(A.userId, `bao-ph-moi:${v}:`).length === 0 && !one(`SELECT 1 c FROM viec_theo_doi WHERE loai = 'bao_ph' AND ref_id = ?`, v), 'tin, người theo dõi đi theo việc');
    for (const [ten, dung] of [['kết quả', (x: number) => baoXong(x)], ['bình luận', (x: number) => doc(() => bl.vietBinhLuan(A, 'bao_ph', x, { noiDung: 'Mẹ hẹn gọi lại tối nay' }))],
      ['chữ Kết quả đang viết', (x: number) => doc(() => ht.suaKhoiChu(A, 'bao_ph', x, { khoi: 'ket_qua', noiDung: 'Mẹ nói con học muộn', noiDungCu: null }))]] as const) {
      const i = hoi(moiEm()); traLoi(i);
      const x = viec(i)[0].id; dung(x);
      lui(GVCN, i);
      assert(viec(i).length === 1 && cau(i).trang_thai === 'mo', `${ten}: ${JSON.stringify(cau(i))}`);
    }
  }));

  await checkAsync('42e-1f · Mở lại rồi trả lời lại: vẫn 1 việc; việc TVV đã bỏ hoặc đã xong giữ nguyên, không đẻ việc hai', thu(() => {
    const id = hoi(moiEm()); traLoi(id);
    doc(() => th.moLaiTinhHinh(GVCN, id));
    assert(viec(id).length === 0, 'chưa ai đụng: gỡ');
    traLoi(id, 'HV theo kịp, cần thêm Task 2 và Speaking');
    assert(viec(id).length === 1 && viec(id)[0].trang_thai === 'mo', 'trả lời lại: 1 việc');
    doc(() => bp.boViecBaoPh(A, viec(id)[0].id, { lyDo: 'other', lyDoKhac: 'PH đã biết' }));
    assert(doc(() => th.moLaiTinhHinh(GVCN, id)).giuViec === true && traLoi(id).sinh === false && viec(id).length === 1 && viec(id)[0].trang_thai === 'bo', 'đã bỏ giữ nguyên');
    assert(tin(A.userId, `tinh-hinh-tra-loi:${id}`).length === 1, 'việc đã bỏ: tin "đã trả lời" vẫn tới TVV');
    const i2 = hoi(moiEm()); traLoi(i2); baoXong(viec(i2)[0].id);
    doc(() => th.moLaiTinhHinh(GVCN, i2)); traLoi(i2, 'Câu trả lời khác hẳn lần trước');
    assert(viec(i2).length === 1 && viec(i2)[0].trang_thai === 'xong', 'đã xong giữ nguyên');
  }));

  await checkAsync('42e-1g · HV chưa có TVV: việc về Lead TVV hoặc Head, có Gán TVV; máy tự chốt sau 7 ngày: không sinh việc', thu(() => {
    const sid = moiEm(null), id = hoi(sid, QL); traLoi(id);
    const v = viec(id)[0].id, giu = doc(() => gv.docViec('bao_ph', v)).phuTrach as number[];
    const lead = viec(id)[0].nguoi_luat as number | null;
    assert(giu.length === 1 && giu[0] === (lead ?? doc(() => bp.nguoiGiuBaoPh(sid))[0]), JSON.stringify({ giu, lead }));
    if (!lead) assert(!!doc(() => bp.xemViecBaoPh(QL, v)).ganTvv, 'Head: gán TVV tại chỗ');
    const i2 = hoi(moiEm());
    conn.prepare('UPDATE tinh_hinh_hoc_tap SET tao_luc = ?, han = ? WHERE id = ?').run(`${addDays(TODAY, -20)}T02:00:00.000Z`, addDays(TODAY, -18), i2);
    doc(() => qh.quaHanChiNhanh(one('SELECT branch_id b FROM classes WHERE id = ?', LOP).b, TODAY));
    assert(cau(i2).trang_thai === 'xong' && cau(i2).tra_loi_boi === null && viec(i2).length === 0, `${JSON.stringify(cau(i2))}`);
    assert(traLoi(i2).sinh === true && viec(i2).length === 1, 'GVCN trả lời thật sau khi máy chốt: có việc');
  }));

  await checkAsync('42e-1h · GVCN đã trả lời rồi Mở lại, câu quá 7 ngày: đêm máy không đè câu trả lời; câu máy tự chốt mà mở lại thì đêm sau chốt như cũ', thu(() => {
    const cu = (i: number) => conn.prepare('UPDATE tinh_hinh_hoc_tap SET tao_luc = ?, han = ? WHERE id = ?').run(`${addDays(TODAY, -20)}T02:00:00.000Z`, addDays(TODAY, -18), i);
    const dem1 = () => doc(() => qh.quaHanChiNhanh(one('SELECT branch_id b FROM classes WHERE id = ?', LOP).b, TODAY));
    const id = hoi(moiEm()); traLoi(id); cu(id);
    doc(() => th.moLaiTinhHinh(GVCN, id)); dem1();
    assert(cau(id).trang_thai === 'mo' && cau(id).tra_loi === TL && cau(id).tra_loi_boi === GVCN.userId, JSON.stringify(cau(id)));
    assert(traLoi(id).sinh === true && viec(id).length === 1, 'trả lời lại: TVV có việc');
    const i2 = hoi(moiEm()); cu(i2); dem1();
    conn.prepare("UPDATE tinh_hinh_hoc_tap SET trang_thai = 'mo' WHERE id = ?").run(i2); dem1();
    assert(cau(i2).trang_thai === 'xong' && cau(i2).tra_loi_boi === null, `chưa ai trả lời: ${JSON.stringify(cau(i2))}`);
  }));

  await checkAsync('42e-1i · TVV đã thêm việc con, sửa hạn hoặc giao người khác: Mở lại, Hoàn tác giữ việc, việc con còn việc chính', thu(async () => {
    const mg: any = await import('../worklist/mgmttasks.ts');
    const dung: [string, (v: number) => unknown][] = [
      ['việc con', (v) => mg.createMgmtTask(A, { title: 'Gửi bài mẫu cho PH', chaLoai: 'bao_ph', chaId: v, due: TODAY })],
      ['sửa hạn', (v) => gv.suaHan(A, 'bao_ph', v, { han: addDays(TODAY, 9), hanCu: null })],
      ['giao người khác', (v) => gv.doiPhuTrach(A, 'bao_ph', v, { userId: B.userId, phuTrachCu: null })],
    ];
    for (const [ten, f] of dung) for (const [cach, moLai] of [['Mở lại', (i: number) => doc(() => th.moLaiTinhHinh(GVCN, i))], ['Hoàn tác', (i: number) => lui(GVCN, i)]] as const) {
      const id = hoi(moiEm()); traLoi(id);
      doc(() => f(viec(id)[0].id));
      moLai(id);
      assert(viec(id).length === 1 && viec(id)[0].trang_thai === 'mo', `${ten} · ${cach}: ${JSON.stringify(viec(id))}`);
    }
    assert(!one("SELECT id FROM tasks t WHERE t.cha_loai = 'bao_ph' AND NOT EXISTS (SELECT 1 FROM viec_bao_ph b WHERE b.id = t.cha_id)"), 'việc con mồ côi');
  }));

  // ------------------------------------------------------------------ Việc 2
  const T = (id: number, p = A) => doc(() => tuyen.dungTuyen(p, { loai: 'tinh_hinh', khoa: String(id) }));
  const tt = (x: any) => x.buoc.map((b: any) => b.trangThai).join();
  await checkAsync('42e-2a · Tuyến ba bước: xong,dang,cho → xong,xong,dang (có việc) → kết thúc khi TVV báo xong', thu(() => {
    const id = hoi(moiEm());
    let x = T(id);
    assert(tt(x) === 'xong,dang,cho' && x.tong === 3 && x.buoc[2].ten === 'TVV báo lại PH' && !x.buoc[2].viec, `${tt(x)} ${JSON.stringify(x.buoc[2])}`);
    traLoi(id); x = T(id);
    const v = viec(id)[0].id;
    assert(tt(x) === 'xong,xong,dang' && x.buoc[2].viec.loai === 'bao_ph' && x.buoc[2].viec.id === v && x.buoc[2].laToi && !x.ketThuc, tt(x));
    baoXong(v); x = T(id);
    assert(tt(x) === 'xong,xong,xong' && x.ketThuc === true, tt(x));
  }));

  await checkAsync('42e-2b · Câu trả lời trước ngày lên bản và câu máy tự chốt: hai bước, tuyến kết thúc, không bước chờ', thu(() => {
    for (const boi of [GVCN.userId, null]) {
      const id = hoi(moiEm());
      conn.prepare(`UPDATE tinh_hinh_hoc_tap SET trang_thai = 'xong', tra_loi = 'cũ', tra_loi_boi = ?, tra_loi_luc = ? WHERE id = ?`).run(boi, `${TODAY}T02:00:00.000Z`, id);
      const x = T(id);
      assert(tt(x) === 'xong,xong' && x.ketThuc === true, tt(x));
    }
  }));

  await checkAsync('42e-2c · tinhHinhCuaEm sau trả lời: theo việc của TVV (mở, hạn, bỏ)', thu(() => {
    const sid = moiEm(), id = hoi(sid);
    const xem = (p = A) => doc(() => th.tinhHinhCuaEm(p, [sid]))[0];
    assert(xem().buoc === 'tra_loi' && xem().trangThai === 'mo' && xem().han === addDays(TODAY, 2), 'chờ GVCN');
    traLoi(id);
    const x = xem();
    assert(x.trangThai === 'mo' && x.buoc === 'bao_ph' && x.han === d.hanBaoPh(TODAY, 'tinh_hinh') && x.coTheSua === false && x.baoPh?.coTheGhi === true && x.traLoi === TL, JSON.stringify(x));
    assert(xem(GVCN).baoPh.coTheGhi === false && xem(GVCN).hoanTacDuoc === true, 'GVCN: không ghi báo PH, còn Hoàn tác');
    baoXong(viec(id)[0].id);
    assert(xem().trangThai === 'xong' && xem().baoPh.lan.noiDung === 'Đã báo mẹ, mẹ đồng ý', 'TVV báo xong');
    const s2 = moiEm(), i2 = hoi(s2); traLoi(i2);
    doc(() => bp.boViecBaoPh(A, viec(i2)[0].id, { lyDo: 'other', lyDoKhac: 'PH đã biết' }));
    assert(doc(() => th.tinhHinhCuaEm(A, [s2]))[0].trangThai === 'bo', 'TVV bỏ');
  }));

  await checkAsync('42e-2d · Việc của TVV đọc câu trả lời và tên GVCN, không đọc câu hỏi và tên TVV; chiều GV gửi giữ nguyên', thu(() => {
    const sid = moiEm(), id = hoi(sid); traLoi(id);
    const v = viec(id)[0].id;
    const x = doc(() => bp.xemViecBaoPh(A, v)), k = doc(() => gv.xemGiaoViec(A, 'bao_ph', v));
    assert(x.boiCanh.noiDung === TL && x.boiCanh.nguoiLuu === GVCN.fullName, JSON.stringify(x.boiCanh));
    assert(k.viecChinh?.moTa === TL && k.moTaTuDong === 'TVV báo PH tình hình học tập GVCN trả lời.', JSON.stringify([k.viecChinh, k.moTaTuDong]));
    const dong = doc(() => (myWork(A, {}) as any).items).find((i: any) => i.key === `bao-ph:${v}`);
    const chu = d.chuDuTen(d.tenViecDu(dong));
    assert(chu.includes(GVCN.fullName) && !chu.includes(A.fullName), chu);
    /* Dữ liệu cũ: câu trả lời đã gỡ mà việc còn giữ thì hiện câu hỏi. */
    baoXong(v); conn.prepare("UPDATE tinh_hinh_hoc_tap SET tra_loi = NULL, tra_loi_boi = NULL, tra_loi_luc = NULL, trang_thai = 'mo' WHERE id = ?").run(id); xoaNho();
    assert(doc(() => bp.xemViecBaoPh(A, v)).boiCanh.noiDung === cau(id).noi_dung, 'câu trả lời đã gỡ: hiện câu hỏi');
    const g = doc(() => th.guiTinhHinh(P.w1Teacher, { chieu: 'gv_tvv', studentIds: [moiEm()], noiDung: 'HV vắng 2 buổi Writing' })).ids[0];
    const vg = viec(g)[0].id, xg = doc(() => bp.xemViecBaoPh(A, vg));
    assert(xg.boiCanh.noiDung === 'HV vắng 2 buổi Writing' && xg.boiCanh.nguoiLuu === P.w1Teacher.fullName && doc(() => gv.xemGiaoViec(A, 'bao_ph', vg)).moTaTuDong === 'TVV báo PH tình hình học tập GV đã gửi.', JSON.stringify(xg.boiCanh));
  }));

  // ------------------------------------------------------------------ Việc 3: đường ghi trả việc vừa sinh (HTTP thật: máy chủ cuộn giao dịch treo ở đầu mỗi lời gọi nên các ca này không bọc `thu`; tệp chạy trên bản DB riêng)
  const { createApp } = await import('../app.ts');
  const { TRAN_VIEC_SINH } = await import('./tocDoDuong.ts') as any;
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const may = createApp().listen(0), goc = `http://127.0.0.1:${(may.address() as any).port}/api`;
  const ck = new Map<number, string>();
  const goi = async (p: any, url: string, body: unknown): Promise<any> => {
    if (!ck.has(p.userId)) ck.set(p.userId, (await fetch(`${goc}/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: p.userId }) })).headers.get('set-cookie')!.split(';')[0]!);
    const r = await fetch(goc + url, { method: 'POST', headers: { 'content-type': 'application/json', cookie: ck.get(p.userId)! }, body: JSON.stringify(body) });
    const j: any = await r.json();
    assert(r.status === 200, `${url}: ${r.status} ${JSON.stringify(j).slice(0, 300)}`);
    return j;
  };
  const khoa = (ds: any[]) => ds.map((v) => `${v.loai}:${v.id}`);
  const nhieu = (ids: number[], ten = 'Đi muộn 42e') => ({ studentIds: ids, lines: [{ category: 'conduct', ten, occurredOn: addDays(TODAY, -1) }], idempotencyKey: `42e-${++dem}-${Math.random()}` });
  const dang = (p: any, k: string) => doc(() => tuyen.dungTuyen(p, { loai: 'vi_pham', khoa: k })).buoc.filter((b: any) => b.trangThai === 'dang' && b.viec);

  await checkAsync('42e-3a · Ghi vi phạm cho 3 HV của 3 GVCN: 3 việc Xử lý vi phạm, đúng tên GVCN, hạn, HV', async () => {
    const hv = all(`SELECT MIN(e.student_id) sid, ta.user_id gvcn, u.full_name ten FROM enrollments e JOIN classes c ON c.id = e.class_id AND c.status = 'active' JOIN students s ON s.id = e.student_id AND s.archived_at IS NULL
        JOIN teacher_assignments ta ON ta.class_id = c.id AND ta.is_core = 1 AND ta.status = 'active' JOIN users u ON u.id = ta.user_id
      WHERE e.status = 'active' AND c.branch_id = (SELECT id FROM branches WHERE code = 'MB') AND NOT EXISTS (SELECT 1 FROM violations v WHERE v.student_id = s.id) GROUP BY ta.user_id LIMIT 3`);
    assert(hv.length === 3, `seed: ${hv.length} GVCN`);
    const r = await goi(P.admin, '/violations/nhieu', nhieu(hv.map((x) => x.sid)));
    assert(r.viecSinh.length === 3 && r.viecSinh.every((v: any) => v.loai === 'xu_ly' && v.han >= TODAY), JSON.stringify(r.viecSinh));
    for (const h of hv) assert(r.viecSinh.find((v: any) => v.em.id === h.sid)?.nguoi === h.ten, `${h.ten}: ${JSON.stringify(r.viecSinh)}`);
    const m = await goi(P.admin, '/violations', { studentId: moiEm(), category: 'conduct', ten: 'Đi muộn', occurredOn: TODAY });
    assert(m.viecSinh.length === 1 && m.viecSinh[0].nguoi === GVCN.fullName, 'ghi một HV');
  });

  await checkAsync('42e-3b · Xử lý bậc có họp: đúng bằng các bước đang chạy của tuyến, có bao_ph và meeting; tình hình: gửi, trả lời', async () => {
    const sid = moiEm(), vid = viol.recordViolation(P.subjectTeacher, { studentId: sid, category: 'homework', ten: 'Không làm bài', occurredOn: addDays(TODAY, -1) }).violation.id;
    xu.khaiBac(GVCN, sid, { bac: 3, ghiChu: 'WL1 theo hồ sơ cũ' });
    xoaNho();
    const r = await goi(GVCN, `/students/${sid}/y-thuc/xu-ly`, { violationIds: [vid], performedOn: TODAY, performerName: null, note: 'Nhắc nhở và hẹn họp phụ huynh' });
    const can = dang(GVCN, String(r.id)).map((b: any) => `${b.viec.loai}:${b.viec.id}`);
    assert(khoa(r.viecSinh).join() === can.join() && ['bao_ph', 'meeting'].every((l) => r.viecSinh.some((v: any) => v.loai === l)), `${khoa(r.viecSinh)} ≠ ${can}`);
    assert(r.viecSinh.find((v: any) => v.loai === 'bao_ph').nguoi === A.fullName, 'TVV giữ việc báo PH');
    const h = await goi(A, '/tinh-hinh', { chieu: 'tvv_gvcn', studentIds: [sid], noiDung: 'PH hỏi HV học thế nào' });
    assert(h.viecSinh.length === 1 && h.viecSinh[0].loai === 'tinh_hinh' && h.viecSinh[0].nguoi === GVCN.fullName, JSON.stringify(h.viecSinh));
    /* GVCN ghi Kết quả rồi bấm Hoàn thành (đường web gọi): web lấy việc vừa sinh từ Tuyến trả kèm. */
    doc(() => ht.suaKhoiChu(GVCN, 'tinh_hinh', h.ids[0], { khoi: 'ket_qua', noiDung: TL, noiDungCu: null }));
    await goi(GVCN, `/giao-viec/tinh_hinh/${h.ids[0]}/hoan-thanh`, { xong: true });
    const sinh = viec(h.ids[0]);
    assert(sinh.length === 1 && doc(() => gv.docViec('bao_ph', sinh[0].id)).phuTrach.join() === String(A.userId), JSON.stringify(sinh));
    await goi(GVCN, `/giao-viec/tinh_hinh/${h.ids[0]}/hoan-thanh`, { xong: true });
    assert(viec(h.ids[0]).length === 1, 'bấm Hoàn thành hai lần: vẫn một việc');
  });

  await checkAsync('42e-3c · GV bộ môn ghi vi phạm: không đọc được chữ vi phạm của người khác, việc của GVCN mở chỉ xem', async () => {
    const sid = moiEm();
    viol.recordViolation(GVCN, { studentId: sid, category: 'conduct', ten: 'Chuyện riêng GVCN ghi', occurredOn: addDays(TODAY, -2) }); xoaNho();
    const r = await goi(P.subjectTeacher, '/violations', { studentId: sid, category: 'homework', ten: 'Thiếu bài', occurredOn: TODAY });
    const v = r.viecSinh.find((x: any) => x.loai === 'xu_ly');
    assert(v && v.xem === `vi_pham:em${sid}` && !v.laToi && !JSON.stringify(r.viecSinh).includes('Chuyện riêng'), JSON.stringify(r.viecSinh));
    assert(doc(() => tuyen.xemViecQuaTuyen(P.subjectTeacher, { loai: 'vi_pham', khoa: `em${sid}` }, v.loai, v.id)), 'khoá xem mở được việc');
  });

  await checkAsync('42e-3f · HV đang có việc chờ: ghi vào lộ trình cũ, GVCN tự ghi nhận → không báo "Đã giao" việc cũ; GV bộ môn ghi thêm thì vẫn báo', async () => {
    const cyc: any = await import('../fasttrack/cycles.ts');
    const sid = moiEm(), cu = one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", sid).id;
    cyc.createCycle(QL, { studentId: sid, route: 'RF', targetScore: 7, startedAt: TODAY }); xoaNho();
    const vp = (o = {}) => ({ studentId: sid, category: 'conduct', ten: 'Đi muộn', occurredOn: TODAY, ...o });
    const a = await goi(P.subjectTeacher, '/violations', vp());
    assert(a.viecSinh.length === 1, `việc chờ: ${JSON.stringify(a.viecSinh)}`);
    const b = await goi(GVCN, '/violations', vp({ ten: 'Lộ trình cũ', cycleId: cu })), b2 = await goi(GVCN, '/violations/nhieu', { ...nhieu([sid], 'Lộ trình cũ 2'), cycleId: cu });
    assert(b.violation.cycleId === cu && b.viecSinh.length === 0 && b2.ok.length === 1 && b2.viecSinh.length === 0, `lộ trình cũ: ${JSON.stringify([b.viecSinh, b2.viecSinh])}`);
    const c = await goi(GVCN, '/violations', vp({ ten: 'GVCN tự ghi' })), s2 = moiEm();
    await goi(P.subjectTeacher, '/violations', { ...vp(), studentId: s2 });
    const c2 = await goi(GVCN, '/violations/nhieu', nhieu([s2], 'GVCN tự ghi 2'));
    assert(c.viecSinh.length === 0 && c2.viecSinh.length === 0, `GVCN chỉ ghi nhận: ${JSON.stringify([c.violation.nhanTrangThai, c.viecSinh, c2.viecSinh])}`);
    const e = await goi(P.subjectTeacher, '/violations/nhieu', nhieu([s2], 'Thiếu bài'));
    assert(e.viecSinh.length === 1 && e.viecSinh[0].loai === 'xu_ly', `GV ghi thêm: ${JSON.stringify(e.viecSinh)}`);
  });

  await checkAsync('42e-3d · Đọc việc vừa sinh bị lỗi: lần lưu vẫn 200, viecSinh = [], vi phạm đã lưu', async () => {
    const sid = moiEm(), log = console.error; let dong = '';
    conn.exec('ALTER TABLE tasks RENAME TO tasks_42e');
    console.error = (...a: unknown[]) => { dong += a.join(' '); };
    try {
      const r = await goi(P.subjectTeacher, '/violations', { studentId: sid, category: 'conduct', ten: 'Đi muộn', occurredOn: TODAY });
      assert(Array.isArray(r.viecSinh) && r.viecSinh.length === 0 && one('SELECT id FROM violations WHERE id = ?', r.violation.id), JSON.stringify(r).slice(0, 200));
      assert(dong.includes('[viec-sinh]') && dong.includes(`vi_pham:em${sid}`), `log: ${dong}`);
    } finally { console.error = log; conn.exec('ALTER TABLE tasks_42e RENAME TO tasks'); xoaNho(); }
  });

  await checkAsync('42e-3e · 1 HV và 8 HV: cùng số câu SQL đọc việc vừa sinh (`TRAN_VIEC_SINH`)', thu(() => {
    const ids = Array.from({ length: 8 }, () => moiEm());
    for (const s of ids) viol.recordViolation(P.subjectTeacher, { studentId: s, category: 'conduct', ten: 'Đi muộn', occurredOn: TODAY });
    const dem1 = (ds: number[]) => { xoaNho(); const c = soCauSql(); const r = tuyen.viecSinhCua(P.subjectTeacher, ds.map((s) => ({ loai: 'vi_pham', khoa: `em${s}` }))); assert(r.length === ds.length, `${r.length}/${ds.length}`); return soCauSql() - c; };
    const mot = dem1(ids.slice(0, 1)), tam = dem1(ids);
    console.log(`    đo 42e-3e: 1 HV ${mot} câu · 8 HV ${tam} câu`);
    assert(mot === tam && tam <= TRAN_VIEC_SINH, `${mot} · ${tam} > ${TRAN_VIEC_SINH}`);
  }));
  may.close();

  /* Việc 4 và 6: hàm thuần của web, nhập thẳng mã web (kho một mục cần React: bấm thử trên trình duyệt). */
  const vb: any = await import('../../../web/src/modules/yThuc/viecCuaBuoc.ts');
  const vs = (loai: string, id: number, ten: string, em: number) => ({ loai, id, ten, nguoi: 'A', laToi: false, han: null, em: { id: em, ten: `HV ${em}`, lop: null } });
  check('42e-4a · Gộp ô: 3 HV cùng "Xử lý vi phạm" và 1 việc khác → 2 ô, ô đầu 3 việc (N409)', () => {
    const g = d.gopViecSinh([vs('xu_ly', 1, 'Xử lý vi phạm', 1), vs('xu_ly', 2, 'Xử lý vi phạm', 2), vs('bao_ph', 9, 'Báo PH', 1), vs('xu_ly', 3, 'Xử lý vi phạm', 3)]);
    assert(g.length === 2 && g[0].ds.length === 3 && g[1].ds.length === 1, JSON.stringify(g));
  });
  check('42e-4c · Nhận ra khung đang mở là việc nào: đúng khoá dòng của từng loại việc, không nhầm id trùng loại khác', () => {
    assert(vb.laDongCua('xem_viec:vi_pham:em5|bao_ph:9', vs('bao_ph', 9, 'x', 5)) && !vb.laDongCua('xem_viec:vi_pham:em5|bao_ph:19', vs('bao_ph', 9, 'x', 5)), 'chỉ xem');
    assert(vb.laDongCua('meeting_ket_qua:7', vs('meeting', 7, 'x', 5)) && !vb.laDongCua('meeting_ket_qua:7', vs('bao_ph', 7, 'x', 5)), 'Meeting');
    assert(vb.laDongCua('yt_xu_ly:5', vs('xu_ly', 77, 'x', 5)) && !vb.laDongCua('yt_xu_ly:6', vs('xu_ly', 77, 'x', 5)), 'Xử lý theo HV');
  });
  const bc = (khoa: string, trangThai: string, loai = 'bao_ph') => ({ khoa, trangThai, viec: { loai } });
  check('42e-6a · Bước vừa chạy: trước rỗng, sau 3 bước đang và 1 chờ → 3 khoá; việc con giao tay không tính', () => {
    const r = vb.buocMoi([], [bc('a', 'dang'), bc('b', 'dang'), bc('c', 'dang'), bc('e', 'cho'), bc('v', 'dang', 'mgmt')]);
    assert(r.join() === 'a,b,c', r.join());
  });
  check('42e-6b · Tải lại không đổi gì → không tô bước nào; bước xong thì thôi tô', () => {
    const s1 = [bc('a', 'dang'), bc('b', 'cho')];
    assert(vb.buocMoi(vb.buocDangChay(s1), s1).length === 0, 'tải lại');
    assert(vb.buocMoi(['a'], [bc('a', 'xong'), bc('b', 'dang')]).join() === 'b', 'GVCN xác nhận xong a, b chạy');
  });
  check('42e-6c · Mốc so bước: bản nhớ cũ rồi bản mới (chưa làm gì) → không bước nào; vừa ghi → bước mới; ghi xong mà người khác làm tiếp → không tính của họ', () => {
    const cu = [bc('a', 'dang'), bc('b', 'cho'), bc('c', 'cho')], nay = [bc('a', 'xong'), bc('b', 'dang'), bc('c', 'cho')], sau = [bc('a', 'xong'), bc('b', 'xong'), bc('c', 'dang')];
    const mo = vb.buocDangChay(cu);
    assert(vb.buocMoi(vb.mocBuoc(mo, cu, nay, false, false), nay).length === 0, 'mở lại');
    const m = vb.mocBuoc(mo, cu, nay, true, true);
    assert(vb.buocMoi(m, nay).join() === 'b', 'vừa ghi');
    assert(vb.buocMoi(vb.mocBuoc(m, nay, nay, true, false), nay).join() === 'b', 'tải lại: giữ');
    assert(vb.buocMoi(vb.mocBuoc(m, nay, sau, true, false), sau).length === 0, 'người khác làm tiếp');
  });
}
