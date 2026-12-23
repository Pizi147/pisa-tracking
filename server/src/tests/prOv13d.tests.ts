/**
 * PHÉP KIỂM OV-13d — Ý thức nhiều em cùng lúc ở mức lớp (đặc tả OV-13 §0 Q5, §3 dòng 5; mockup OV-13 mục 4).
 * Lô xử lý (bậc kế từng em, em cần QL bị loại, lỗi một em không làm hỏng em khác, chống gửi trùng; N158: em chưa bắt buộc xử lý được — bỏ Ghi nhận) · Xác nhận cấp bậc lô
 * (bậc 0 "Chưa có xử lý vi phạm" thoát việc 14 ngày, em đã xử lý trên web khoá) · quyền (GVCN / QL đúng lớp được, GV khác 403).
 * Mọi nhóm chạy trong giao dịch cuộn lại (`thu`).
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrOv13dTests(t: YThucTestKit) {
  const { checkAsync, assert, conn, TODAY, P, addDays, classId } = t;
  console.log('\nOV-13d · Ý thức nhiều HV cùng lúc');

  const thu = async (fn: () => void | Promise<void>) => { conn.exec('BEGIN IMMEDIATE'); try { await fn(); } finally { conn.exec('ROLLBACK'); } };
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const maLoi = (fn: () => unknown): number | string => { try { fn(); return 'không ném'; } catch (e: any) { return e?.status ?? String(e?.message ?? e); } };

  const intake: any = await import('../classes/intake.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const lo: any = await import('../yThuc/lo.ts');
  const mywork: any = await import('../worklist/mywork.ts');
  const attachments: any = await import('../platform/attachments.ts');
  const studentsSvc: any = await import('../students/students.ts');
  const LOP = 'MB FT 101';
  const cid = classId(LOP);
  const gvcn = P.coreTeacher;
  const gvbm = P.subjectTeacher;
  let seq = 0;
  const moiEm = (): number => {
    seq += 1;
    const ten = `OV13d ${seq} ${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: cid, rows: [{ fullName: ten, target: 7, email: `ov13d${seq}@demo.test`, dob: '2010-01-01' }], idempotencyKey: `ov13d-${ten}` } as any);
    const st = get('SELECT id FROM students WHERE full_name = ?', ten);
    boLichTuTao(conn, get("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", st.id).id);
    return st.id as number;
  };
  const nVp = (sid: number, n: number): number[] => Array.from({ length: n }, (_, i) =>
    viol.recordViolation(gvbm, { studentId: sid, category: 'homework', ten: `Vi phạm OV13d ${i + 1}`, occurredOn: addDays(TODAY, -(i + 1)) }).violation.id as number);
  const soXuLy = (sid: number) => get(`SELECT COUNT(*) n FROM discipline_measures WHERE student_id = ? AND status = 'done'`, sid).n as number;
  const kq = (r: any, sid: number) => r.em.find((x: any) => x.studentId === sid);
  const MO_TA = 'Đã gửi Report cho phụ huynh qua Zalo, PH đã đọc.';

  await checkAsync('OV13d-1 · Lô xử lý: mỗi HV tự lấy bậc kế (An → RP 1.1 · Bình khai RP 1.1 → RP 1.2); HV có đề xuất chờ QL bị loại kèm lý do; N158: HV chưa bắt buộc vẫn xử lý được; mô tả riêng thắng mô tả chung', () => thu(() => {
    const an = moiEm(), binh = moiEm(), chi = moiEm(), huy = moiEm();
    nVp(an, 3); nVp(binh, 3); const vChi = nVp(chi, 3); nVp(huy, 1);
    xu.khaiBac(gvcn, binh, { bac: 1, ghiChu: 'RP 1.1 trước khi dùng web' });
    const nhap = xu.deXuat(gvcn, chi, { kind: 'wl_3', violationIds: vChi, note: 'HV vi phạm nhiều lần, cần Head quyết' });
    attachments.addLink(gvcn, { ownerType: 'discipline_measure', ownerId: nhap.id, url: 'https://example.com/bb', displayName: 'Biên bản' });
    xu.guiDeXuat(gvcn, nhap.id);

    const bang = lo.loYThucLop(gvcn, cid);
    const dong = (sid: number) => bang.em.find((x: any) => x.studentId === sid);   // N384 luật 16: lý do nói lần còn dở
    assert(dong(an).xuLy.duoc && dong(an).keTiep.nhan === 'RP 1.1' && dong(binh).keTiep.nhan === 'RP 1.2', JSON.stringify([dong(an), dong(binh)]));
    assert(!dong(chi).xuLy.duoc && /có lần WL3 chưa xong/.test(dong(chi).xuLy.lyDo.chu), JSON.stringify(dong(chi).xuLy));
    assert(dong(huy).xuLy.duoc && dong(huy).xuLy.soViPham === 1 && !('ghiNhan' in dong(huy)), JSON.stringify(dong(huy)));

    const r = lo.loXuLy(gvcn, cid, {
      em: [{ studentId: an }, { studentId: binh, note: 'Đã gửi WL qua Zalo, bố HV xác nhận đọc.' }, { studentId: chi }, { studentId: huy }],
      performedOn: TODAY, note: MO_TA, idempotencyKey: 'ov13d-1',
    });
    assert(kq(r, an).ok && kq(r, an).nhan === 'RP 1.1' && kq(r, binh).ok && kq(r, binh).nhan === 'RP 1.2', JSON.stringify(r));
    assert(!kq(r, chi).ok && /có lần WL3 chưa xong/.test(kq(r, chi).loi.chu) && kq(r, huy).ok && kq(r, huy).nhan === 'RP 1.1', JSON.stringify(r));
    assert(get(`SELECT note FROM discipline_measures WHERE student_id = ? AND status = 'done'`, binh).note.startsWith('Đã gửi WL') &&
      get(`SELECT note FROM discipline_measures WHERE student_id = ? AND status = 'done'`, an).note === MO_TA, 'mô tả riêng / chung');
    assert(soXuLy(chi) === 0 && soXuLy(huy) === 1, 'HV bị loại không có lần xử lý; HV chưa bắt buộc có');
    assert(xu.yThucHocVien(gvcn, an).soBatBuoc === 0 && xu.yThucHocVien(gvcn, binh).bac === 2, 'hết bắt buộc · bậc mới');
  }));

  await checkAsync('OV13d-2 · Lỗi một HV (bậc vừa đổi → 409) không làm hỏng HV khác; gửi lại cùng khoá không tạo lần xử lý thứ hai', () => thu(() => {
    const an = moiEm(), binh = moiEm();
    nVp(an, 3); nVp(binh, 3);
    const body = { em: [{ studentId: an, bacDaThay: 0 }, { studentId: binh, bacDaThay: 3 }], performedOn: TODAY, note: MO_TA, idempotencyKey: 'ov13d-2' };
    const r = lo.loXuLy(gvcn, cid, body);
    assert(kq(r, an).ok && !kq(r, binh).ok && /Bậc đã đổi/.test(kq(r, binh).loi.chu), JSON.stringify(r));
    assert(soXuLy(an) === 1 && soXuLy(binh) === 0, 'HV lỗi không ghi, HV kia vẫn ghi');
    const r2 = lo.loXuLy(gvcn, cid, { ...body, em: [{ studentId: an, bacDaThay: 0 }] });
    assert(kq(r2, an).ok && soXuLy(an) === 1, `gửi trùng: ${JSON.stringify(r2)} · ${soXuLy(an)}`);
    assert(maLoi(() => lo.loXuLy(gvcn, cid, { ...body, note: 'ngắn' })) === 400, 'mô tả chung ngắn (không HV nào có mô tả riêng) → 400');
    assert(maLoi(() => lo.loXuLy(gvcn, cid, { ...body, performedOn: addDays(TODAY, 1) })) === 400, 'ngày tương lai → 400');
  }));

  await checkAsync('OV13d-3 · Quyền: GVCN lớp + QL đúng chi nhánh làm được; GVBM / QL chi nhánh khác 403; HV không thuộc lớp báo riêng', () => thu(() => {
    const an = moiEm(), binh = moiEm();
    nVp(an, 3); nVp(binh, 3);
    const body = (sid: number, k: string) => ({ em: [{ studentId: sid }], performedOn: TODAY, note: MO_TA, idempotencyKey: k });
    assert(maLoi(() => lo.loXuLy(gvbm, cid, body(an, 'a'))) === 403 && maLoi(() => lo.loYThucLop(gvbm, cid).em) !== 403, 'GVBM xử lý 403 (xem vẫn được)');
    assert(maLoi(() => lo.loXuLy(P.cpManager, cid, body(an, 'b'))) === 403, 'QL chi nhánh khác 403');
    assert(maLoi(() => lo.loCapBac(gvbm, cid, { em: [{ studentId: an, bac: 0 }] })) === 403, 'GVBM cấp bậc 403');
    assert(kq(lo.loXuLy(gvcn, cid, body(an, 'c')), an).ok, 'GVCN');
    assert(kq(lo.loXuLy(P.mbManager, cid, body(binh, 'd')), binh).ok, 'QL MB');
    const khac = get(`SELECT e.student_id FROM enrollments e WHERE e.status = 'active' AND e.class_id != ? LIMIT 1`, cid).student_id;
    const r = lo.loXuLy(gvcn, cid, body(khac, 'e'));
    assert(!kq(r, khac).ok && /không học lớp/.test(kq(r, khac).loi.chu), JSON.stringify(r));
  }));

  await checkAsync('OV13d-4 · N158: bỏ Ghi nhận lô (không còn hàm); HV không còn vi phạm chờ xử lý bị loại kèm lý do', () => thu(() => {
    assert(!('loGhiNhan' in lo) && !('ghiNhan' in xu) && !('boGhiNhan' in xu), 'không còn đường Đã xem');
    const sach = moiEm();
    const dong = lo.loYThucLop(gvcn, cid).em.find((x: any) => x.studentId === sach);
    assert(!dong.xuLy.duoc && /không có vi phạm chờ xử lý/.test(dong.xuLy.lyDo.chu), JSON.stringify(dong));
    const r = lo.loXuLy(gvcn, cid, { em: [{ studentId: sach }], performedOn: TODAY, note: MO_TA, idempotencyKey: 'ov13d-4' });
    assert(!kq(r, sach).ok && soXuLy(sach) === 0, JSON.stringify(r));
  }));

  await checkAsync('OV13d-5 · Xác nhận cấp bậc lô: bậc 0 "Chưa có xử lý vi phạm" lưu được và HV thoát việc 14 ngày; N66: HV đã có xử lý trên web chưa khai GVCN khai được; N50 (8): bậc đã khai GVCN sửa được', () => thu(() => {
    const moi = moiEm(), cu = moiEm(), daXl = moiEm(), ql = moiEm(), tinh = moiEm();
    conn.prepare('UPDATE students SET created_at = ? WHERE id IN (?, ?, ?, ?, ?)').run(`${addDays(TODAY, -2)}T08:00:00.000Z`, moi, cu, daXl, ql, tinh);
    /* N401 ③: chỉ HV đã học từ trước tuần được thêm vào web mới có việc khai bậc; `tinh` = HV mới tinh. */
    conn.prepare('UPDATE enrollments SET started_at = ? WHERE class_id = ? AND student_id IN (?, ?, ?, ?)').run(addDays(TODAY, -14), cid, moi, cu, daXl, ql);
    const viec = () => (mywork.myWork(gvcn).items as any[]).find((i) => i.group === 'khai_bac' && i.classId === cid);
    assert(viec()?.emIds?.includes(moi) && viec().emIds.includes(cu), 'trước: HV đã học từ trước nằm trong việc khai bậc');
    assert(!viec().emIds.includes(tinh), 'N401 ③: HV mới tinh không nằm trong việc khai bậc');
    const v = nVp(daXl, 1);
    xu.xacNhanXuLy(gvcn, daXl, { violationIds: v, performedOn: TODAY, note: MO_TA });
    xu.khaiBac(gvcn, ql, { bac: 2, ghiChu: 'RP 1.2 tháng 8' });
    const vQl = nVp(ql, 1);
    const nQl = xu.nhapXuLy(gvcn, ql);   // N146: khai 2 → WL 1 cần thư cảnh cáo riêng
    attachments.addLink(gvcn, { ownerType: 'discipline_measure', ownerId: nQl.id, url: 'https://example.com/thu-wl1', displayName: 'Thư WL1' });
    xu.xacNhanXuLy(gvcn, ql, { violationIds: vQl, performedOn: TODAY, note: MO_TA, nhapId: nQl.id });

    const bang = lo.loYThucLop(gvcn, cid);
    const dong = (sid: number) => bang.em.find((x: any) => x.studentId === sid);
    assert(dong(moi).capBac.duoc && dong(moi).capBac.khai === null, JSON.stringify(dong(moi)));
    assert(dong(daXl).capBac.duoc && dong(ql).capBac.duoc, 'N66: GVCN khai được HV đã xử lý trên web (chưa khai); HV đã khai mở (N50 câu 8)');
    assert(lo.loYThucLop(P.mbManager, cid).em.find((x: any) => x.studentId === ql).capBac.duoc, 'QL thấy mở (HV đã khai)');

    const r = lo.loCapBac(gvcn, cid, { em: [{ studentId: moi, bac: 0 }, { studentId: cu, bac: 3 }, { studentId: daXl, bac: 1 }] });
    assert(kq(r, moi).ok && kq(r, cu).ok && kq(r, daXl).ok, JSON.stringify(r));
    assert(xu.yThucHocVien(gvcn, daXl).bac === 1 && xu.yThucHocVien(gvcn, daXl).keTiep.nhan === 'RP 1.2', 'N66: khai mới hơn lần xử lý = bậc đã tới');
    assert(get('SELECT bac FROM y_thuc_khai_bac WHERE student_id = ?', moi).bac === 0 && xu.yThucHocVien(gvcn, cu).keTiep.nhan === 'RP 2.1 + M', 'bậc 0 / bậc 3 lưu');
    assert(!viec()?.emIds?.includes(moi) && !viec()?.emIds?.includes(cu), 'sau: hai HV thoát việc 14 ngày');
    assert(xu.yThucHocVien(gvcn, moi).keTiep.nhan === 'RP 1.1', 'bậc 0 → lần kế RP 1.1');
    assert(dong(tinh).capBac.duoc && kq(lo.loCapBac(gvcn, cid, { em: [{ studentId: tinh, bac: 1 }] }), tinh).ok && xu.yThucHocVien(gvcn, tinh).keTiep.nhan === 'RP 1.2', 'N401 ③: HV mới tinh vẫn khai bậc được từ hồ sơ lớp');
    /* N70 (chủ SP 24/11): GVCN sửa bậc đã khai trong lô → gửi Head duyệt (cần ghi chú chung làm lý do), bậc giữ. */
    const g = kq(lo.loCapBac(gvcn, cid, { em: [{ studentId: ql, bac: 3 }], ghiChu: 'Rà lại hồ sơ giấy' }), ql);
    assert(g.ok && g.guiDuyet === true && get('SELECT bac FROM y_thuc_khai_bac WHERE student_id = ?', ql).bac === 2, 'N70: GVCN sửa bậc đã khai → gửi Head duyệt, bậc giữ');
    assert(kq(lo.loCapBac(P.mbManager, cid, { em: [{ studentId: ql, bac: 4 }] }), ql).ok && get('SELECT bac FROM y_thuc_khai_bac WHERE student_id = ?', ql).bac === 4, 'QL sửa được');
    /* RKC-3a (thay rà #408 (4)): em Tạm dừng khai được (không ảnh hưởng đầu ra). */
    const td = moiEm();
    studentsSvc.setStudentStatus(P.admin, td, 'inactive', TODAY, 'Tạm dừng thử cấp bậc lô');
    const dTd = lo.loYThucLop(gvcn, cid).em.find((x: any) => x.studentId === td);
    assert(!dTd || dTd.capBac.duoc, JSON.stringify(dTd));
    assert(maLoi(() => lo.loCapBac(gvcn, cid, { em: [{ studentId: moi, bac: 9 }] })) === 400 || !kq(lo.loCapBac(gvcn, cid, { em: [{ studentId: moi, bac: 9 }] }), moi).ok, 'bậc ngoài 0–6 bị từ chối');
  }));

  const { soCauSql: demCau } = await import('../platform/nguCanhRequest.ts');
  const { TRAN_GHI_LO } = await import('./tocDoDuong.ts');
  await checkAsync('KHAI-BAC-LO · lô cấp bậc: tháng + ghi chú chung (rỗng hợp lệ), N66 HV đã xử lý trên web vẫn lưu, Hoàn tác cả lô (về chưa khai / bậc cũ), bậc đã đổi thì không đè; khai từng HV ghi chú rỗng hợp lệ', () => thu(() => {
    const a = moiEm(), b = moiEm(), khoa = moiEm(), c = moiEm();
    const bacDb = (sid: number) => get('SELECT bac, thang, ghi_chu FROM y_thuc_khai_bac WHERE student_id = ?', sid);
    xu.khaiBac(gvcn, b, { bac: 1, thang: '2026-08', ghiChu: '' });   // khai từng em: ghi chú tuỳ chọn
    assert(bacDb(b).bac === 1 && bacDb(b).ghi_chu === '', `khai một HV ghi chú rỗng: ${JSON.stringify(bacDb(b))}`);
    xu.xacNhanXuLy(gvcn, khoa, { violationIds: nVp(khoa, 1), performedOn: TODAY, note: MO_TA });   // N66: có xử lý trên web vẫn khai được
    assert(maLoi(() => lo.loCapBac(gvcn, cid, { em: [{ studentId: a, bac: 3 }], thang: '2026-13' })) === 400, 'tháng sai → cả lô 400');

    /* N70: lô có em ĐÃ KHAI (b) — Head lưu thì áp ngay + Hoàn tác về bậc cũ; GVCN lưu em đã khai = gửi duyệt (prN70-8). */
    const head = P.mbManager;
    const r = lo.loCapBac(head, cid, { em: [{ studentId: a, bac: 3 }, { studentId: b, bac: 2 }, { studentId: khoa, bac: 1 }], thang: '2026-09', ghiChu: '' });
    assert(kq(r, a).ok && kq(r, b).ok && kq(r, khoa).ok, `N66: HV đã xử lý trên web cũng lưu: ${JSON.stringify(r)}`);
    assert(kq(r, a).truoc === null && kq(r, a).bac === 3 && kq(r, b).truoc.bac === 1 && kq(r, b).bac === 2, `trả bậc trước / bậc vừa lưu: ${JSON.stringify(r)}`);
    assert(bacDb(a).thang === '2026-09' && /Xác nhận theo lớp/.test(bacDb(a).ghi_chu), `khai mới: tháng chung, ghi chú tự điền: ${JSON.stringify(bacDb(a))}`);
    assert(bacDb(b).bac === 2 && bacDb(b).thang === '2026-09' && bacDb(b).ghi_chu === '', `sửa: tháng chung, giữ ghi chú cũ: ${JSON.stringify(bacDb(b))}`);
    const r2 = lo.loCapBac(gvcn, cid, { em: [{ studentId: c, bac: 0 }], ghiChu: 'Cả lớp xác nhận 28/10' });
    assert(bacDb(c).ghi_chu === 'Cả lớp xác nhận 28/10' && bacDb(c).thang === null, `ghi chú chung, không tháng: ${JSON.stringify(bacDb(c))}`);

    /* Hoàn tác: a về chưa khai, b về bậc 1 (tháng / ghi chú cũ); GVBM không có quyền lô. */
    const lai = (x: any) => ({ studentId: x.studentId, bac: x.bac, truoc: x.truoc });
    assert(maLoi(() => lo.loHoanTacCapBac(gvbm, cid, { em: [lai(kq(r, a))] })) === 403, 'GVBM 403');
    /* Rà Hoàn tác 25/11: `truoc` gửi GIẢ → máy chủ không dùng số đó: b (có lần sửa của Head) về đúng bản máy chủ ghi (bậc 1 · 2026-08);
       a (lần lưu là khai mới) mà web báo "về bậc 4" → từ chối, dòng giữ nguyên; a gửi đúng (`truoc: null`) → xoá dòng vừa khai. */
    const giaA = lo.loHoanTacCapBac(head, cid, { em: [{ ...lai(kq(r, a)), truoc: { bac: 4, thang: '2026-01', ghiChu: 'giả' } }] });
    assert(!kq(giaA, a).ok && bacDb(a).bac === 3, `truoc giả cho dòng khai mới → từ chối: ${JSON.stringify(giaA)}`);
    const c0 = demCau();
    const h = lo.loHoanTacCapBac(head, cid, { em: [lai(kq(r, a)), { ...lai(kq(r, b)), truoc: { bac: 5, thang: '2026-01', ghiChu: 'giả' } }] });
    const cauHt = demCau() - c0;
    console.log(`      đo: hoàn tác cấp bậc 2 HV ${cauHt} câu`);
    assert(cauHt <= TRAN_GHI_LO.loHoanTacCapBac2Em, `hoàn tác cấp bậc ${cauHt} câu > ${TRAN_GHI_LO.loHoanTacCapBac2Em}`);
    assert(kq(h, a).ok && kq(h, b).ok, JSON.stringify(h));
    assert(!bacDb(a) && bacDb(b).bac === 1 && bacDb(b).thang === '2026-08', `hoàn tác: ${JSON.stringify([bacDb(a), bacDb(b)])}`);
    /* Bậc đã đổi sau lần lưu (QL sửa) → không đè. */
    lo.loCapBac(P.mbManager, cid, { em: [{ studentId: c, bac: 4 }] });
    assert(!kq(lo.loHoanTacCapBac(gvcn, cid, { em: [lai(kq(r2, c))] }), c).ok && bacDb(c).bac === 4, 'bậc đã đổi → không hoàn tác');
    assert(xu.yThucHocVien(gvcn, a).keTiep.nhan === 'RP 1.1', 'a về chưa khai: lần kế RP 1.1');
    /* Không gửi tháng → em đã khai giữ tháng cũ (b về bậc 1 · 2026-08 sau Hoàn tác). */
    lo.loCapBac(head, cid, { em: [{ studentId: b, bac: 3 }] });
    assert(bacDb(b).bac === 3 && bacDb(b).thang === '2026-08', `giữ tháng cũ: ${JSON.stringify(bacDb(b))}`);
    /* Bảo mật: Hoàn tác gửi giả (truoc: null) không xoá được bậc QL đã khai / lần lưu không phải của mình hôm nay. */
    const d = moiEm();
    xu.khaiBac(P.mbManager, d, { bac: 2, ghiChu: 'Head khai' });
    const gia = lo.loHoanTacCapBac(gvcn, cid, { em: [{ studentId: d, bac: 2, truoc: null }, { studentId: c, bac: 4, truoc: { bac: 6, ghiChu: '' } }] });
    assert(!kq(gia, d).ok && /chính bạn/.test(kq(gia, d).loi.chu) && bacDb(d)?.bac === 2, `không xoá bậc QL khai: ${JSON.stringify(gia)}`);
    assert(!kq(gia, c).ok && bacDb(c).bac === 4, 'không đè bậc QL sửa bằng truoc giả');
  }));

  /* Rà planning #408: lô chạy trên Netlify (~7,5 s, Turso ~20–50 ms/câu) — khoá số câu SQL mỗi em để một lời gọi web (≤ 4 em xử lý · ≤ 12 em cấp bậc) vừa giờ. */
  const { soCauSql } = await import('../platform/nguCanhRequest.ts');
  const dem = (fn: () => unknown) => { const truoc = soCauSql(); fn(); return soCauSql() - truoc; };
  const accounts: any = await import('../platform/accounts.ts');
  await checkAsync('OV13d-6 · Tốc độ: Xác nhận xử lý ≤ 20 câu / HV (SV-YT-TVV +2: việc Trao đổi với PH + chuông người giữ; VAI-0 +2 khi chi nhánh có Lead TVV, HV chưa có TVV: một câu đọc + một câu chốt — N76b; PR-75 N279 ① +1: ghi tin "Việc mới" — đo 20.0) (lô 4 HV, mỗi HV 3 vi phạm) · Xác nhận cấp bậc ≤ 6 câu / HV (lô 12 HV)', () => thu(() => {
    /* VAI-0 (rà PTA): đo khi chi nhánh lớp CÓ Lead TVV và em chưa có TVV — đường chốt Lead TVV (`chotLeadBaoPh`) chạy thật. */
    const cnLop = (conn.prepare('SELECT b.code FROM classes c JOIN branches b ON b.id = c.branch_id WHERE c.id = ?').get(cid) as any).code as string;
    accounts.createAccount(P.admin, { email: `ov13d.lead${accounts.EMAIL_SUFFIX}`, password: 'matkhau-ov13d-lead', fullName: 'Đo Lead TVV', roles: [{ role: 'lead_consultant', branches: [cnLop] }] });
    const ems = Array.from({ length: 4 }, () => moiEm());
    for (const sid of ems) { nVp(sid, 3); conn.prepare('UPDATE students SET consultant_user_id = NULL WHERE id = ?').run(sid); }
    const nXl = dem(() => { const r = lo.loXuLy(gvcn, cid, { em: ems.map((studentId) => ({ studentId })), performedOn: TODAY, note: MO_TA, idempotencyKey: 'ov13d-6' }); assert(r.em.every((x: any) => x.ok), JSON.stringify(r)); });
    const moi = Array.from({ length: 12 }, () => moiEm());
    const nCb = dem(() => { const r = lo.loCapBac(gvcn, cid, { em: moi.map((studentId) => ({ studentId, bac: 0 })) }); assert(r.em.every((x: any) => x.ok), JSON.stringify(r)); });
    console.log(`      đo: xử lý ${nXl} câu / 4 HV = ${(nXl / 4).toFixed(1)} · cấp bậc ${nCb} câu / 12 HV = ${(nCb / 12).toFixed(1)}`);
    /* SOS-YT (PTA 30/11, kiểm kê 2 L8): +2 câu cho CẢ LÔ (`noiTheoDoiTuyen` — theo dõi tuyến đi theo lần xử lý), không theo số HV → trừ trước khi chia. */
    /* PR-90 (N301): +4 câu cho CẢ LÔ (`dongBoNhacNho`: nhắc nhở vào lần xử lý rời việc TVV, gỡ tin) — đo 86 câu / 4 HV, 154 câu / 8 HV. */
    assert((nXl - 6) / 4 <= 20, `xử lý ${((nXl - 6) / 4).toFixed(1)} câu / HV (+6 câu / lô)`);
    assert(nCb / 12 <= 6, `cấp bậc ${(nCb / 12).toFixed(1)} câu / HV`);
  }));
}
