/**
 * PR-90 (N301, N304, N258): nhắc nhở nằm 3 ngày → một việc Trao đổi với PH của TVV; tin cho TVV; vi phạm lộ trình cũ. Ca ghi chạy trong giao dịch cuộn lại.
 * Giờ thử: ghi "ngày 1" = D, "đêm ngày n" = D + n − 1.
 */
import { readFileSync } from 'node:fs';
import { emailThu } from '../seed/emailThu.ts';

export async function runNhacNhoTests(t: any) {
  const { check, assert, conn, P, TODAY, addDays, classId } = t;
  const intake: any = await import('../classes/intake.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const bp: any = await import('../yThuc/baoPhTvv.ts');
  const tl: any = await import('../yThuc/traLai.ts');
  const nn: any = await import('../yThuc/nhacNho.ts');
  const tt: any = await import('../yThuc/trangThai.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const vdx: any = await import('../phanTich/viecDaXong.ts');
  const mv: any = await import('../worklist/moViec.ts');
  const rac: any = await import('../platform/khoiPhucRac.ts');
  const board: any = await import('../yThuc/board.ts');
  const lo: any = await import('../yThuc/lo.ts');
  const stu: any = await import('../students/students.ts');
  const att: any = await import('../platform/attachments.ts');
  const acc: any = await import('../yThuc/access.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const llt: any = await import('../classes/luatLoTrinh.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const htcn: any = await import('../classes/hoanTacChuyenNgay.ts');
  const cyc: any = await import('../fasttrack/cycles.ts');
  const reg: any = await import('../normal/regular.ts');
  const thiThat: any = await import('../loTrinh/thiThat.ts');
  const bt: any = await import('../loTrinh/buocTiep.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho, chayVoi } = await import('../platform/nguCanhRequest.ts') as any;
  void chayVoi;
  console.log('\nPR-90 · N301 / N304 / N258: nhắc nhở sinh việc TVV, tin cho TVV, vi phạm lộ trình cũ');
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { setConfig('demo_date', D); xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const gvcn = P.coreTeacher, gvbm = P.subjectTeacher;
  const { CHO_MAI_TU_NGAY_GHI, demDongViec, laDongLs } = await import('../../../shared/domain/index.ts');
  const { setConfig } = await import('../demoConfig.ts');
  /* Luật chỉ áp cho nhắc nhở ghi từ mốc → đồng hồ demo đứng sau mốc, trong chính giao dịch cuộn lại. */
  const D: string = TODAY > CHO_MAI_TU_NGAY_GHI ? TODAY : addDays(CHO_MAI_TU_NGAY_GHI, 1), D4: string = addDays(D, 3);
  let seq = 0;
  const emMoi = () => {
    const ten = `N301 ${++seq} ${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: classId('MB FT 101'), rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `n301-${ten}` } as any);
    const sid = one('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    boLichTuTao(conn, one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", sid).id);
    const tvv = one(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN branches b ON b.id = ur.branch_id
      WHERE r.key = 'consultant' AND ur.status = 'active' AND b.code = 'MB' ORDER BY ur.user_id`).id as number;
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv, sid);
    xoaNho();
    return { sid, tvv, ten, cn: one('SELECT branch_id b FROM students WHERE id = ?', sid).b as number };
  };
  /** `lui`: ngày ghi lùi `lui` ngày so với D (âm = ghi sau D). */
  const ghi = (sid: number, o: { nhac?: boolean; ten?: string; lui?: number; boi?: any } = {}) => {
    const id = viol.recordViolation(o.boi ?? gvbm, { studentId: sid, category: 'homework', ten: o.ten ?? 'Không làm bài N301', occurredOn: D, chiNhac: o.nhac ?? true }).violation.id as number;
    if (o.lui) conn.prepare('UPDATE violations SET reported_on = ? WHERE id = ?').run(addDays(D, -o.lui), id);
    xoaNho(); return id;
  };
  const dem = (cn: number, ngay: string) => { xoaNho(); nn.nhacNhoDem(cn, ngay); xoaNho(); };
  const hang = (sid: number) => all('SELECT * FROM viec_bao_ph WHERE student_id = ? AND nhac_nho_id IS NOT NULL ORDER BY nhac_nho_id', sid);
  const mo = (sid: number) => hang(sid).filter((r) => r.trang_thai === 'mo');
  const congViec = (u: number) => { xoaNho(); const ds = mw.myWork(loadPrincipal(u), {}).items as any[]; xoaNho(); return ds; };
  /** Nhắc nhở chỉ đi kèm vi phạm (luật sẵn có) → kèm một vi phạm thường. */
  const xuLyNhac = (sid: number, vps: number[]) => xuLy(sid, [...vps, ghi(sid, { nhac: false, ten: `Vi phạm kèm ${++seq} N301` })]);
  const xuLy = (sid: number, vps: number[]) => { const id = xu.xacNhanXuLy(gvcn, sid, { violationIds: vps, performedOn: D, performerName: null, note: 'Nhắc nhở HV N301' }).id as number; xoaNho(); return id; };
  /** N384: TVV báo PH xong → lần xử lý không còn dở, vi phạm ghi sau mở đợt mới. */
  const xongPh = (e: { sid: number; tvv: number }, lan: number) => { bp.ghiKetQuaBaoPh(loadPrincipal(e.tvv), { viecIds: all("SELECT id FROM viec_bao_ph WHERE measure_id = ? AND trang_thai = 'mo'", lan).map((h) => h.id), ketQua: 'da_bao', ghiChu: 'Đã gọi PH' }, { traVe: false }); xoaNho(); };
  const tin = (u: number, dau: string) => all('SELECT * FROM notifications WHERE user_id = ? AND dedup_key >= ? AND dedup_key < ? ORDER BY id', u, dau, `${dau.slice(0, -1)};`);
  /** HV có một việc nhắc nhở đang mở (ghi ngày 1, hàm đêm ngày 4). */
  const emCoViec = (n = 1) => { const e = emMoi(); const vps = Array.from({ length: n }, (_, i) => ghi(e.sid, { ten: `Nhắc ${i + 1} N301` })); dem(e.cn, D4); return { ...e, vps }; };

  // ------------------------------------------------------------------ ngày + gộp
  check('N301 · ghi ngày 1: đêm ngày 3 chưa có việc, đêm ngày 4 có, hạn ngày 8; chạy lại hoặc lỡ một đêm không nhân đôi', thu(() => {
    const e = emMoi(), v = ghi(e.sid);
    dem(e.cn, addDays(D, 2)); assert(!hang(e.sid).length, 'đêm ngày 3 đã sinh việc');
    dem(e.cn, addDays(D, 3)); dem(e.cn, addDays(D, 3));
    const h = hang(e.sid);
    assert(h.length === 1 && h[0].nhac_nho_id === v && h[0].trang_thai === 'mo', `đêm ngày 4: ${JSON.stringify(h)}`);
    assert(h[0].han === addDays(D, 7), `hạn ${h[0].han}, đúng ra ${addDays(D, 7)}`);
    const e2 = emMoi(); ghi(e2.sid); dem(e2.cn, addDays(D, 5)); assert(mo(e2.sid).length === 1, 'lỡ đêm thì đêm sau không bù');
  }));
  check('N301 · 3 nhắc nhở của một HV (2 người ghi) = MỘT dòng ở Công việc TVV, một tin "Việc mới"; panel đủ 3 nội dung', thu(() => {
    const e = emMoi(); ghi(e.sid); ghi(e.sid, { lui: -2, boi: gvcn, ten: 'Nói chuyện N301' }); ghi(e.sid, { lui: -3, ten: 'Đi muộn N301' }); dem(e.cn, D4);
    assert(mo(e.sid).length === 3, 'không gộp đủ nhắc nhở ghi sau');
    const het = congViec(e.tvv), ds = het.filter((x) => x.studentId === e.sid);
    assert(demDongViec(het).n - demDongViec(het.filter((x) => x.studentId !== e.sid)).n === 1, 'số trên thẻ đếm khác 1');
    assert(ds.length === 1, `Công việc có ${ds.length} dòng: ${ds.map((x) => x.key)}`);
    assert(/Trao đổi với PH · 3 nội dung/.test(ds[0].tieuDe ?? ''), `tên việc: ${ds[0].tieuDe}`);
    assert(tin(e.tvv, 'bao-ph-moi:').filter((x) => x.title.includes(e.ten)).length === 1, 'không đúng một tin Việc mới');
    const v = bp.xemViecBaoPh(loadPrincipal(e.tvv), mo(e.sid)[0].id);
    assert(v.noiDung.length === 3 && v.noiDung.every((x: any) => x.nhacNhoId && x.viPham.length === 1), `panel ${v.noiDung.length} nội dung`);
    const td = gv.viecTheoDoi(loadPrincipal(gvcn.userId)).nhom.flatMap((g: any) => g.mo).filter((x: any) => x.loai === 'bao_ph' && mo(e.sid).some((h) => h.id === x.refId));
    assert(td.length === 1, `GVCN theo dõi ${td.length} dòng`);
    const ids = mo(e.sid).map((h) => h.id);
    bp.ghiKetQuaBaoPh(loadPrincipal(e.tvv), { viecIds: ids, ketQua: 'da_bao', ghiChu: 'Đã gọi PH' }, { traVe: false }); xoaNho();
    const dx = vdx.daXongCua(loadPrincipal(e.tvv), {}).ds.filter((x: any) => x.studentId === e.sid);
    assert(dx.length === 1 && dx[0].key === `bao-ph:${ids[0]}`, `Đã hoàn thành ${dx.length} dòng`);
    assert(mv.moViecTheoKhoa(loadPrincipal(e.tvv), `bao-ph:${ids[2]}`).key === `bao-ph:${ids[0]}`, 'link của nhắc nhở sau không mở được');
  }));
  check('N301 · nhắc nhở mới khi việc đang mở: vào luôn, giữ hạn cũ, đúng MỘT tin "Nội dung mới" (không kèm tin vi phạm)', thu(() => {
    const e = emCoViec(), han = mo(e.sid)[0].han;
    const t0 = tin(e.tvv, 'bao-ph-moi:').length, v0 = tin(e.tvv, 'vp-tvv:').length;
    ghi(e.sid, { ten: 'Thêm N301' });
    assert(mo(e.sid).length === 2 && mo(e.sid).every((h) => h.han === han), `hạn ${mo(e.sid).map((h) => h.han)}`);
    const moi = tin(e.tvv, 'bao-ph-moi:').slice(t0);
    assert(moi.length === 1 && /^Nội dung mới/.test(moi[0].title) && tin(e.tvv, 'vp-tvv:').length === v0, `tin: ${moi.map((x) => x.title)}`);
  }));
  check('N301 · việc xong rồi mới nhắc nhở → đợt mới, đếm lại 3 ngày; việc cũ không đổi', thu(() => {
    const e = emCoViec(), cu = mo(e.sid)[0];
    bp.ghiKetQuaBaoPh(loadPrincipal(e.tvv), { viecIds: [cu.id], ketQua: 'da_bao', ghiChu: 'Đã gọi PH' }, { traVe: false });
    ghi(e.sid); assert(!mo(e.sid).length, 'vào việc đã xong');
    dem(e.cn, addDays(D, 2)); assert(!mo(e.sid).length, 'chưa đủ 3 ngày đã có việc');
    dem(e.cn, addDays(D, 3)); assert(mo(e.sid).length === 1 && one('SELECT trang_thai t FROM viec_bao_ph WHERE id = ?', cu.id).t === 'xong', 'đợt mới sai');
  }));

  // ------------------------------------------------------------------ rời / về
  check('N301 · một trong hai nhắc nhở vào lần xử lý → rời việc; nốt cái còn lại → việc hết; Hoàn tác → về việc, hạn cũ', thu(() => {
    const e = emCoViec(2), han = mo(e.sid)[0].han, kem = ghi(e.sid, { nhac: false, ten: 'Kèm lần hai N301' });   // N384: ghi trước lần một (ghi sau thì tự vào lần một)
    xuLyNhac(e.sid, [e.vps[0]]);
    assert(mo(e.sid).length === 1 && mo(e.sid)[0].nhac_nho_id === e.vps[1], 'nhắc nhở đã xử lý chưa rời việc');
    const m2 = xuLy(e.sid, [e.vps[1], kem]); assert(!mo(e.sid).length, 'việc rỗng còn mở');
    assert(!congViec(e.tvv).some((x) => hang(e.sid).some((h) => x.key === `bao-ph:${h.id}`)), 'Công việc còn dòng nhắc nhở');
    xu.hoanTacXuLy(gvcn, m2); xoaNho();
    assert(mo(e.sid).length === 1 && mo(e.sid)[0].nhac_nho_id === e.vps[1] && mo(e.sid)[0].han === han, 'Hoàn tác không về việc cũ');
  }));
  check('N301 · thu hồi lần xử lý → nhắc nhở chờ 3 ngày mới rồi mới thành việc, hạn mới', thu(() => {
    const e = emCoViec(), m = xuLyNhac(e.sid, e.vps);
    xu.thuHoiXuLy(gvcn, m, { lyDo: 'GVCN ghi nhầm cho HV', baoLai: false }); xoaNho();
    conn.prepare('UPDATE discipline_measures SET updated_at = ? WHERE id = ?').run(`${D}T03:00:00.000Z`, m);
    assert(!mo(e.sid).length, 'thu hồi xong có việc ngay'); dem(e.cn, addDays(D, 2)); assert(!mo(e.sid).length, 'chưa đủ 3 ngày');
    dem(e.cn, addDays(D, 3)); assert(mo(e.sid).length === 1 && mo(e.sid)[0].han === addDays(D, 7), `sau 3 ngày: ${JSON.stringify(mo(e.sid).map((h) => h.han))}`);
  }));
  check('N301 · đổi nhắc nhở thành vi phạm → rời; đổi lại → 3 ngày mới; đổi vi phạm thành nhắc nhở khi việc đang mở → vào luôn', thu(() => {
    const e = emCoViec(2);
    viol.editViolation(gvcn, e.vps[0], { chiNhac: false }); xoaNho();
    assert(mo(e.sid).length === 1, 'đổi loại chưa rời');
    viol.editViolation(gvcn, e.vps[0], { chiNhac: true }); xoaNho();
    assert(mo(e.sid).length === 2, 'có việc mở mà không vào luôn');
    const e2 = emCoViec(); viol.editViolation(gvcn, e2.vps[0], { chiNhac: false }); viol.editViolation(gvcn, e2.vps[0], { chiNhac: true });
    conn.prepare("UPDATE violation_history SET created_at = ? WHERE violation_id = ? AND field = 'chi_nhac'").run(`${D}T03:00:00.000Z`, e2.vps[0]);
    dem(e2.cn, addDays(D, 2)); assert(!mo(e2.sid).length, 'không đếm lại từ lúc đổi'); dem(e2.cn, addDays(D, 3)); assert(mo(e2.sid).length === 1, 'đủ 3 ngày không về việc');
  }));
  check('N301 · xoá nhắc nhở → rời việc, tin "Việc mới" gỡ; khôi phục → về đúng việc, hạn, người theo dõi, bình luận', thu(() => {
    const e = emCoViec(), h = mo(e.sid)[0];
    const dem1 = () => [one("SELECT COUNT(*) n FROM viec_theo_doi td JOIN viec_bao_ph b ON b.id = td.ref_id WHERE td.loai = 'bao_ph' AND b.student_id = ?", e.sid).n].join();
    const truoc = dem1(); assert(Number(truoc) > 0, 'không ai theo dõi');
    const r = viol.deleteViolation(gvcn, e.vps[0]); xoaNho();
    assert(!hang(e.sid).length && !tin(e.tvv, 'bao-ph-moi:').some((x) => x.title.includes(e.ten)), 'xoá mà việc / tin còn');
    assert(!all("SELECT 1 FROM viec_theo_doi WHERE loai = 'bao_ph' AND ref_id = ?", h.id).length, 'người theo dõi mồ côi');
    rac.khoiPhucRac(gvcn, r.thungRacId); xoaNho();
    assert(mo(e.sid).length === 1 && mo(e.sid)[0].han === h.han && dem1() === truoc, `khôi phục: ${JSON.stringify(mo(e.sid))} ${dem1()}/${truoc}`);
  }));

  // ------------------------------------------------------------------ HV
  check('N301 · đổi TVV → việc sang TVV mới; chưa có TVV → Lead TVV / Head giữ; Tạm dừng vẫn sinh; Lưu trữ không sinh', thu(() => {
    const e = emCoViec(), tvv2 = one(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'consultant' AND ur.status = 'active' AND ur.branch_id = ? AND ur.user_id != ?`, e.cn, e.tvv)?.id;
    const key = `bao-ph:${mo(e.sid)[0].id}`;
    if (tvv2) { conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv2, e.sid); assert(congViec(tvv2).some((x) => x.key === key) && !congViec(e.tvv).some((x) => x.key === key), 'đổi TVV việc không đi theo'); }
    const e2 = emMoi(); conn.prepare('UPDATE students SET consultant_user_id = NULL WHERE id = ?').run(e2.sid); ghi(e2.sid); dem(e2.cn, D4);
    const giu = bp.nguoiGiuBaoPh(e2.sid, mo(e2.sid)[0].nguoi_luat)[0];
    assert(giu && congViec(giu).some((x) => x.key === `bao-ph:${mo(e2.sid)[0].id}`), 'HV chưa có TVV: không ai giữ');
    const e3 = emMoi(); ghi(e3.sid); conn.prepare('UPDATE students SET archived_at = ? WHERE id = ?').run(`${D}T00:00:00.000Z`, e3.sid); dem(e3.cn, D4);
    assert(!hang(e3.sid).length, 'HV lưu trữ vẫn sinh');
    const e4 = emMoi(); ghi(e4.sid); conn.prepare("UPDATE students SET status = 'inactive' WHERE id = ?").run(e4.sid); dem(e4.cn, D4);
    assert(mo(e4.sid).length === 1, 'HV Tạm dừng (chưa vào Lưu trữ) không sinh');
  }));
  check('N301 · bậc, luật 3 vi phạm / 2 tuần, việc GVCN không đổi vì nhắc nhở thành việc', thu(() => {
    const e = emMoi(); ghi(e.sid); ghi(e.sid, { nhac: false });
    const chup = () => { xoaNho(); const x = tt.trangThaiYThuc([e.sid]).get(e.sid); return JSON.stringify([x.soBatBuoc, x.han, x.bac, x.soCho]); };
    const a = chup(), cv = congViec(gvcn.userId).filter((x) => x.studentId === e.sid).map((x) => x.key).join();
    dem(e.cn, D4); assert(mo(e.sid).length === 1 && chup() === a, `${a} → ${chup()}`);
    assert(congViec(gvcn.userId).filter((x) => x.studentId === e.sid).map((x) => x.key).join() === cv, 'việc GVCN đổi');
  }));

  // ------------------------------------------------------------------ lộ trình mới
  const roi = (sid: number) => !mo(sid).length && hang(sid).every((h) => h.trang_thai === 'bo' && h.bo_ly_do === 'system_nhac_lo_trinh');
  const daoTheo = (ten: string, dung: (e: any) => void, dao: (e: any) => void) => check(`N301 · ${ten} → nhắc nhở lộ trình cũ rời việc TVV, đêm sau không sinh lại; Hoàn tác → về đúng việc, hạn cũ, không tin mới`, thu(() => {
    const e = emCoViec(2), cu = mo(e.sid).map((h) => [h.id, h.han]), key = `bao-ph:${cu[0][0]}`;
    dung(e); xoaNho();
    assert(roi(e.sid) && !congViec(e.tvv).some((x) => x.key === key), `lộ trình mới: ${JSON.stringify(hang(e.sid).map((h) => [h.trang_thai, h.bo_ly_do]))}`);
    dem(e.cn, addDays(D, 9)); assert(roi(e.sid), 'đêm sau sinh lại việc của lộ trình cũ');
    const t = tin(e.tvv, 'bao-ph-moi:').length;
    dao(e); xoaNho();
    assert(JSON.stringify(mo(e.sid).map((h) => [h.id, h.han])) === JSON.stringify(cu), `Hoàn tác: ${JSON.stringify(hang(e.sid).map((h) => [h.id, h.han, h.trang_thai, h.bo_ly_do]))}`);
    assert(congViec(e.tvv).some((x) => x.key === key) && tin(e.tvv, 'bao-ph-moi:').length <= t, 'Hoàn tác: việc không về hoặc có tin mới');
  }));
  const lopThuong = one(`SELECT c.id FROM classes c JOIN branches b ON b.id = c.branch_id WHERE b.code = 'MB' AND c.is_fast_track = 0 AND c.status = 'active' AND c.start_period_id IS NOT NULL ORDER BY c.id LIMIT 1`).id as number;
  const veLopThuong = (sid: number) => { conn.prepare("UPDATE enrollments SET class_id = ? WHERE student_id = ? AND status = 'active'").run(lopThuong, sid); xoaNho(); };
  let kq: any;
  daoTheo('Chuyển lớp ngay FT → lớp thường', (e) => {
    const enr = llt.lopHienTaiCua(e.sid), { boiCanh, huong } = llt.huongChuyenMotEm(enr, llt.lopDichHopLe(lopThuong, enr.class_id), D, llt.tuCuoiKhoaCua(enr, D, undefined));
    kq = htcn.chuyenNgayCoHoanTac(P.mbManager, e.sid, [enr.class_id, lopThuong], () => lenh.raLenh(P.mbManager, { lopNguonId: enr.class_id, boiCanh, tuanChung: D,
      dongs: [lenh.dongTuBody({ studentId: e.sid, huong, toClassId: lopThuong, lyDo: 'Thử N301' })] }), (x: any) => x.daChuyen.includes(e.sid));
    assert(kq.dao, JSON.stringify(kq));
  }, (e) => htcn.hoanTacChuyenNgay(P.mbManager, e.sid, kq.dao));
  /* Lớp thường → FT cùng chuỗi bậc (N36) trừ khi chọn "Reset bậc vi phạm". */
  daoTheo('Chốt lộ trình cả lớp (lớp thường → FT, reset bậc)', (e) => {
    conn.prepare('UPDATE learning_cycles SET route = NULL WHERE student_id = ?').run(e.sid); veLopThuong(e.sid);
    kq = htcn.chotCaLop(P.mbManager, lopThuong, { tuanChung: null, dongs: [{ studentId: e.sid, huong: 'fast_track', toClassId: classId('MB FT 101'), tuan: D, lyDo: 'N301', mucTieu: 6.5, resetBac: true }] });
    assert(kq.dao, JSON.stringify(kq));
  }, () => htcn.hoanTacChuyenNgay(P.mbManager, lopThuong, kq.dao, 'classes'));
  daoTheo('Bước tiếp › Lộ trình mới', (e) => {
    e.cy = one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", e.sid).id;
    thiThat.datKetQuaThiThat(P.mbManager, e.cy, { ngayThi: D, l: 6, r: 6, w: 6, s: 6 }); xoaNho();
    bt.chonBuocTiep(P.mbManager, e.cy, { chon: 'lo_trinh_moi' });
  }, (e) => bt.boChonBuocTiep(P.mbManager, e.cy));
  check('N301 · Tạo lộ trình ở hồ sơ, Lập kế hoạch Test lớp thường mở lộ trình mới → nhắc nhở cũ rời ngay; nhắc nhở ghi ở lộ trình mới đếm riêng', thu(() => {
    const e = emCoViec(); cyc.createCycle(P.mbManager, { studentId: e.sid, route: 'RF', targetScore: 7, startedAt: D } as any); xoaNho();
    assert(roi(e.sid), `tạo lộ trình: ${JSON.stringify(hang(e.sid))}`);
    const m = ghi(e.sid, { ten: 'Nhắc lộ trình mới N301' }); dem(e.cn, D4);
    assert(mo(e.sid).length === 1 && mo(e.sid)[0].nhac_nho_id === m, `lộ trình mới: ${JSON.stringify(mo(e.sid))}`);
    const e2 = emCoViec(); veLopThuong(e2.sid);
    reg.planRegularTests(P.mbManager, lopThuong, { studentIds: [e2.sid] }); xoaNho();
    assert(roi(e2.sid), `lớp thường: ${JSON.stringify(hang(e2.sid))}`);
  }));

  // ------------------------------------------------------------------ quyền + trả lại
  check('N301 · GV, GVCN, TVV khác không hoàn thành được; TVV giữ việc hoàn thành được', thu(() => {
    const e = emCoViec(), id = mo(e.sid)[0].id;
    for (const u of [gvbm.userId, gvcn.userId]) {
      let loi = false; try { bp.ghiKetQuaBaoPh(loadPrincipal(u), { viecIds: [id], ketQua: 'da_bao', ghiChu: 'x x x x' }, { traVe: false }); } catch { loi = true; }
      assert(loi && one('SELECT trang_thai t FROM viec_bao_ph WHERE id = ?', id).t === 'mo', `người ${u} hoàn thành được`);
    }
    bp.ghiKetQuaBaoPh(loadPrincipal(e.tvv), { viecIds: [id], ketQua: 'da_bao', ghiChu: 'Đã gọi PH' }, { traVe: false });
    assert(one('SELECT trang_thai t FROM viec_bao_ph WHERE id = ?', id).t === 'xong', 'TVV không hoàn thành được');
    bp.moLaiViecBaoPh?.(loadPrincipal(e.tvv), id, { traVe: false });
    dem(e.cn, addDays(D, 1)); assert(hang(e.sid).length === 1, 'sinh lại việc đã có');
  }));
  check('N301 · trả lại MỘT nhắc nhở về GV đã ghi: nội dung đó chờ, cái kia vẫn báo được; GV gửi lại → chạy tiếp', thu(() => {
    const e = emCoViec(2), tvv = loadPrincipal(e.tvv);
    const r = tl.traLai(tvv, { violationId: e.vps[0], lyDo: 'Cần ghi rõ bài nào chưa làm' }); xoaNho();
    assert(r.phuTrach.some((x: any) => x.id === gvbm.userId || x.userId === gvbm.userId), `trả về ${JSON.stringify(r.phuTrach)}`);
    const hs = hang(e.sid); assert(hs[0].tra_lai_id === r.id && hs[1].tra_lai_id == null, 'sai nội dung chờ');
    const v = bp.xemViecBaoPh(tvv, hs[0].id); assert(v.noiDung.filter((x: any) => x.traLai.length).length === 1, 'panel không hiện nội dung đang chờ');
    tl.giuNguyenTraLai(loadPrincipal(gvbm.userId), r.id, { traLoi: 'Bài Writing tuần 2 chưa nộp' }); xoaNho();
    assert(hang(e.sid)[0].tra_lai_id == null && hang(e.sid)[0].trang_thai === 'mo', 'GV trả lời rồi vẫn chờ');
  }));

  // ------------------------------------------------------------------ hồ sơ HV, hồ sơ lớp
  const lopMB = classId('MB FT 101') as number;
  const dongHv = (sid: number, p: any = gvcn) => { xoaNho(); const ds = xu.yThucHocVien(p, sid, { phamVi: 'tat-ca' }).dongThoiGian as any[]; xoaNho(); return ds; };
  const dongLop = (sid: number, p: any = gvcn) => { xoaNho(); const ds = (board.bangYThucLop(p, lopMB, D4).dongThoiGian as any[]).filter((x) => x.studentId === sid); xoaNho(); return ds; };
  check('N301 · màn: nhắc nhở trong việc đang mở → ở "Vi phạm đang chờ" + cờ đang trao đổi; TVV xong hoặc bỏ việc có lý do → sang Lịch sử; hồ sơ HV và hồ sơ lớp như nhau', thu(() => {
    for (const doc of [dongHv, dongLop]) {
      const e = emCoViec(2), moi = emMoi(), v = ghi(moi.sid), tvv = loadPrincipal(e.tvv);
      const x = (sid: number, id: number) => doc(sid).find((y) => y.loai === 'vi-pham' && y.id === id);
      assert(x(moi.sid, v).dangCho && !x(moi.sid, v).nhacPh, 'chưa vào việc mà đã ghi đang trao đổi');
      for (const id of e.vps) assert(x(e.sid, id).dangCho && x(e.sid, id).nhacPh?.trangThai === 'mo', JSON.stringify(x(e.sid, id)));
      bp.ghiKetQuaBaoPh(tvv, { viecIds: mo(e.sid).map((h) => h.id), ketQua: 'da_bao', ghiChu: 'PH sẽ nhắc con làm bài' }, { traVe: false });
      for (const id of e.vps) assert(!x(e.sid, id).dangCho && x(e.sid, id).nhacPh.trangThai === 'xong' && x(e.sid, id).nhacPh.ngay, `xong: ${JSON.stringify(x(e.sid, id))}`);
      const b = emCoViec(); bp.boViecBaoPh(loadPrincipal(b.tvv), mo(b.sid)[0].id, { lyDo: 'other', lyDoKhac: 'PH đã biết qua GVCN' });
      assert(!x(b.sid, b.vps[0]).dangCho && x(b.sid, b.vps[0]).nhacPh.trangThai === 'bo', `bỏ: ${JSON.stringify(x(b.sid, b.vps[0]))}`);
      const r = emCoViec(), m = xuLyNhac(r.sid, r.vps); xu.thuHoiXuLy(gvcn, m, { lyDo: 'GVCN ghi nhầm cho HV', baoLai: false });
      assert(x(r.sid, r.vps[0]).dangCho && !x(r.sid, r.vps[0]).nhacPh, `thu hồi: ${JSON.stringify(x(r.sid, r.vps[0]))}`);
    }
  }));
  check('N301 · chữ: vi phạm chưa ai quyết = "Chờ xử lý" ở mọi vai; nhắc nhở trong việc = "Đang trao đổi PH"; không còn "Chờ GVCN quyết", "Chờ bạn quyết"', () => {
    const doc = (f: string) => readFileSync(f, 'utf8');
    const man = ['StudentYThucSection', 'ClassYThucCard', 'khoiYThuc'].map((f) => doc(`web/src/modules/yThuc/${f}.tsx`));
    for (const s of [...man, doc('shared/domain/yThuc.ts'), doc('shared/domain/nhatKy.ts'), doc('server/src/yThuc/tuyen.ts'), doc('server/src/yThuc/violations.ts'), doc('server/src/worklist/mywork.ts')])
      assert(!/['`(][^'`\n]*(Chờ|chờ) (GVCN|bạn) quyết[^'`\n]*['`]\)?[,;:} ]/.test(s.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')), 'còn chữ "chờ … quyết"');
    for (const s of man.slice(0, 2)) assert(/t\('Đang trao đổi PH'\)/.test(s) && /t\('Chờ xử lý'\)/.test(s) && !/nhan: t\('Chưa xử lý'\)/.test(s), 'nhãn ở hồ sơ HV / lớp');
  });

  // ------------------------------------------------------------------ vi phạm lộ trình cũ (N304)
  /** Gửi đề xuất xử lý lên Head → mã yêu cầu duyệt. */
  const gui = (e: any, v: number[], ai: any) => {
    const nhap = xu.deXuat(ai, e.sid, { kind: 'wl_3', violationIds: v, note: 'HV vi phạm nhiều lần, cần Head quyết' });
    att.addLink(ai, { ownerType: 'discipline_measure', ownerId: nhap.id, url: 'https://example.com/bang-chung', displayName: 'Biên bản' });
    xu.guiDeXuat(ai, nhap.id); xoaNho();
    return one("SELECT id FROM yeu_cau_duyet WHERE loai = 'y_thuc' AND doi_tuong_id = ? AND trang_thai = 'cho'", nhap.id).id as number;
  };
  /** HV có đủ loại dòng ở lộ trình đang học: vi phạm còn chờ, nhắc nhở, vi phạm đã xử lý + lần xử lý, vi phạm không gắn lộ trình (dữ liệu cũ). */
  const emDuDong = () => {
    const e = emMoi(), cho = ghi(e.sid, { nhac: false, ten: 'Còn chờ N304' }), xong = ghi(e.sid, { nhac: false, ten: 'Đã xử lý N304' });
    const nhac = ghi(e.sid, { ten: 'Nhắc N304' }), roiLt = ghi(e.sid, { ten: 'Không lộ trình N304' }), lan = xuLy(e.sid, [xong]);   // N384: ghi trước lần xử lý (ghi sau thì tự vào lần)
    conn.prepare('UPDATE violations SET cycle_id = NULL WHERE id = ?').run(roiLt); xoaNho();
    return { ...e, cho, xong, lan, nhac, roiLt, cu: one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", e.sid).id as number };
  };
  const khoa = (ds: any[]) => ds.map((x) => `${x.loai}:${x.id}`).sort().join(' ');
  const moLoTrinh = (sid: number) => { const r = cyc.createCycle(P.mbManager, { studentId: sid, route: 'RF', targetScore: 7, startedAt: D } as any); xoaNho(); return r; };
  const xemLt = (p: any, sid: number, loTrinh: number) => { xoaNho(); const r = xu.yThucHocVien(p, sid, { phamVi: 'tat-ca', loTrinh }); xoaNho(); return r; };
  check('N304 · mở lộ trình mới → vi phạm, nhắc nhở, lần xử lý cũ rời cả "đang chờ" lẫn Lịch sử ở hồ sơ HV, hồ sơ lớp; không đếm; dòng không gắn lộ trình vẫn hiện', thu(() => {
    const e = emDuDong(); assert(dongHv(e.sid).length === 5 && dongLop(e.sid).length === 5, `trước: ${khoa(dongHv(e.sid))}`);
    moLoTrinh(e.sid);
    for (const ds of [dongHv(e.sid), dongLop(e.sid)]) assert(khoa(ds) === `vi-pham:${e.roiLt}`, `sau: ${khoa(ds)}`);
    const soLs = () => { xoaNho(); return board.bangYThucLop(gvcn, lopMB, D4).emLop.find((x: any) => x.studentId === e.sid).soLs; };
    assert(soLs() === 0 && !xu.yThucHocVien(gvcn, e.sid, { phamVi: 'tat-ca' }).chiXem, `đếm ${soLs()}`);
    const m = ghi(e.sid, { nhac: false, ten: 'Lộ trình mới N304' });
    assert(khoa(dongHv(e.sid)) === khoa([{ loai: 'vi-pham', id: e.roiLt }, { loai: 'vi-pham', id: m }]), 'vi phạm lộ trình mới không hiện');
    const viec = one('SELECT id FROM viec_bao_ph WHERE measure_id = ?', e.lan).id;
    assert(congViec(e.tvv).some((x) => x.key === `bao-ph:${viec}`), 'việc Trao đổi với PH của lần xử lý cũ mất khỏi Công việc TVV');
    conn.prepare("UPDATE classes SET status = 'finished' WHERE id = ?").run(lopMB);
    assert(dongLop(e.sid).length === 6, `lớp đã kết thúc phải giữ lịch sử: ${khoa(dongLop(e.sid))}`);
  }));
  check('N304 · Hoàn tác mở lộ trình → mọi dòng về như cũ; mới kết thúc, chưa mở lộ trình mới → vẫn hiện', thu(() => {
    const e = emDuDong(), chup = () => JSON.stringify([dongHv(e.sid), dongLop(e.sid)]), truoc = chup();
    thiThat.datKetQuaThiThat(P.mbManager, e.cu, { ngayThi: D, l: 6, r: 6, w: 6, s: 6 }); xoaNho();
    assert(dongHv(e.sid).length === 5, `có kết quả thi, chưa mở lộ trình mới: ${khoa(dongHv(e.sid))}`);
    bt.chonBuocTiep(P.mbManager, e.cu, { chon: 'lo_trinh_moi' }); assert(khoa(dongHv(e.sid)) === `vi-pham:${e.roiLt}`, khoa(dongHv(e.sid)));
    bt.boChonBuocTiep(P.mbManager, e.cu); assert(chup() === truoc, `Hoàn tác: ${khoa(dongHv(e.sid))}`);
    conn.prepare("UPDATE learning_cycles SET status = 'finished' WHERE id = ?").run(e.cu); assert(dongHv(e.sid).length === 5, 'kết thúc mà chưa có lộ trình mới đã ẩn');
  }));
  check('N304 · cùng lộ trình đổi lớp, lớp thường lên FT (cùng chuỗi) → không mất dòng nào', thu(() => {
    const e = emDuDong(), truoc = khoa(dongHv(e.sid));
    conn.prepare("UPDATE enrollments SET class_id = ? WHERE student_id = ? AND status = 'active'").run(classId('MB FT 102'), e.sid); assert(khoa(dongHv(e.sid, P.mbManager)) === truoc, 'đổi lớp mất dòng');
    const f = emDuDong(), ds = khoa(dongHv(f.sid)); conn.prepare('UPDATE learning_cycles SET route = NULL WHERE id = ?').run(f.cu); moLoTrinh(f.sid);
    assert(khoa(dongHv(f.sid)) === ds, `lớp thường → FT: ${khoa(dongHv(f.sid))}`);
  }));
  check('N304 · hồ sơ mở ở lộ trình cũ → đủ vi phạm, nhắc nhở, lần xử lý, đúng bậc của lộ trình đó, không dòng "đang chờ", chỉ đọc với mọi vai; mở đúng lộ trình đang học thì như thường', thu(() => {
    const e = emDuDong(), bac = xu.yThucHocVien(gvcn, e.sid, {}).bac; assert(bac > 0, 'ca dựng không có bậc');
    moLoTrinh(e.sid); const nay = one("SELECT id FROM learning_cycles WHERE student_id = ? ORDER BY seq DESC LIMIT 1", e.sid).id as number;
    for (const p of [gvcn, P.mbManager, P.admin, loadPrincipal(e.tvv)]) {
      const r = xemLt(p, e.sid, e.cu);
      assert(khoa(r.dongThoiGian) === khoa([{ loai: 'vi-pham', id: e.cho }, { loai: 'vi-pham', id: e.nhac }, { loai: 'vi-pham', id: e.xong }, { loai: 'xu-ly', id: e.lan }]), khoa(r.dongThoiGian));
      assert(r.bac === bac && r.chiXem === true && r.chuoi.cycleIds.join() === String(e.cu) && !r.dongThoiGian.some((x: any) => x.dangCho), `bậc ${r.bac}/${bac}`);
      const quyen = ['canManage', 'canRecord', 'canSuaKhai', 'coTheKhai', 'qlApThang', 'suaKhaiCanDuyet', 'coTheBao', 'coTheHoi'].filter((k) => r[k]);
      assert(!quyen.length && !r.deXuat && !r.lanDangDi && !r.nhom && !/"coThe\w+":true/.test(JSON.stringify([r.dongThoiGian, r.tinhHinh, r.hang])), `còn quyền ${quyen}`);
    }
    const bt0 = xemLt(gvcn, e.sid, nay); xoaNho();
    assert(JSON.stringify(bt0) === JSON.stringify(xu.yThucHocVien(gvcn, e.sid, { phamVi: 'tat-ca' })) && bt0.canManage, 'lộ trình đang học phải như thường');
  }));
  check('N304 · đề xuất còn chờ Head / đã duyệt ở lộ trình cũ: mở lộ trình cũ thấy ở Lịch sử kèm trạng thái, một nơi, đề xuất không đổi; lộ trình đang học không hiện', thu(() => {
    for (const [tt, nhan] of [['cho_duyet', 'Chờ Head duyệt'], ['da_duyet', 'Đã duyệt · chờ thực hiện']] as const) {
      const e = emDuDong(), the = gui(e, [e.cho], gvcn), m = one('SELECT doi_tuong_id id FROM yeu_cau_duyet WHERE id = ?', the).id as number;
      if (tt === 'da_duyet') { conn.prepare("UPDATE discipline_measures SET status = 'da_duyet', quyet_luc = ? WHERE id = ?").run(D, m); xoaNho(); }
      const lan = (ds: any[]) => ds.find((x) => x.loai === 'xu-ly' && x.id === m);
      assert(lan(dongHv(e.sid)).dangCho && !laDongLs(lan(dongHv(e.sid))), `${tt}: lộ trình đang học phải ở "đang chờ"`);
      moLoTrinh(e.sid); assert(!lan(dongHv(e.sid)), `${tt}: còn hiện ở lộ trình mới`);
      const r = xemLt(gvcn, e.sid, e.cu), ls = r.dongThoiGian.filter(laDongLs);
      assert(lan(ls)?.statusLabel === nhan, `${tt}: Lịch sử không có lần này — ${khoa(ls)}`);
      assert(!ls.some((x: any) => x.loai === 'vi-pham' && x.id === e.cho) && ls.some((x: any) => x.id === e.lan), `${tt}: vi phạm hiện hai nơi — ${khoa(ls)}`);
      assert(!r.deXuat && !r.lanDangDi && one('SELECT status s FROM discipline_measures WHERE id = ?', m).s === tt, `${tt}: chỉ xem mà đổi đề xuất`);
    }
    assert(/x\.status === 'done' \? x\.nguoi : dich\(x\.statusLabel\)/.test(readFileSync('web/src/modules/yThuc/StudentYThucSection.tsx', 'utf8')), 'Lịch sử chưa ghi trạng thái');
  }));
  check('N304 · panel lần xử lý của lộ trình cũ (xong / chờ Head / đã duyệt / đã thu hồi) chỉ đọc với mọi vai; lộ trình đang học thì như thường', thu(() => {
    const GHI = ['coTheSua', 'coTheKhoiPhuc', 'coTheThuHoi', 'canManage', 'thuHoiThang', 'daBaoPh'];
    const ghiCon = (v: any) => [...GHI.filter((k) => v[k]), ...(v.chuaXuLy.length ? ['chuaXuLy'] : [])];
    const ca: [string, number, number][] = [];
    for (const tt of ['done', 'cho_duyet', 'da_duyet', 'thu_hoi'] as const) {
      const e = emDuDong();
      let m = e.lan;
      if (tt === 'cho_duyet' || tt === 'da_duyet') m = one('SELECT doi_tuong_id id FROM yeu_cau_duyet WHERE id = ?', gui(e, [e.cho], gvcn)).id;
      if (tt === 'da_duyet') conn.prepare("UPDATE discipline_measures SET status = 'da_duyet', quyet_luc = ? WHERE id = ?").run(D, m);
      if (tt === 'thu_hoi') conn.prepare("UPDATE discipline_measures SET status = 'thu_hoi' WHERE id = ?").run(m);
      xoaNho();
      assert(!xu.xemXuLy(P.admin, m).chiXem && ghiCon(xu.xemXuLy(P.admin, m)).length > 0, `${tt}: lộ trình đang học — QT phải còn quyền ghi`);
      moLoTrinh(e.sid); xoaNho(); ca.push([tt, m, e.tvv]);
    }
    for (const [tt, m, tvv] of ca) for (const p of [gvcn, P.mbManager, P.admin, loadPrincipal(tvv)]) {
      xoaNho(); const v = xu.xemXuLy(p, m);
      assert(v.chiXem === true && !ghiCon(v).length && v.viPham.length > 0, `${tt} · vai ${p.userId}: còn ${ghiCon(v)} (chiXem ${v.chiXem})`);
    }
    const web = readFileSync('web/src/modules/yThuc/XuLyDaXong.tsx', 'utf8');
    assert(/const g = m\?\.chiXem \? null/.test(web) && /const con = m\?\.chiXem \? null/.test(web), 'panel lộ trình cũ còn khối việc / việc con của đợt đang học');
  }));
  check('N304 · mọi lệnh ghi gọi thẳng lên lần của lộ trình cũ → 403 "lộ trình cũ, chỉ xem"; lộ trình đang học vẫn được; Head vẫn quyết đề xuất còn chờ', thu(() => {
    const { measureOwner, LO_TRINH_CU } = acc;
    const ma = (fn: () => void) => { try { fn(); xoaNho(); return 'ok'; } catch (x: any) { xoaNho(); return x.status === 403 && x.message === LO_TRINH_CU ? 'chan' : `${x.status} ${x.message}`; } };
    const lenh = (p: any, tvv: number, m: number, vp: number): Record<string, () => void> => ({
      sua: () => xu.suaXuLy(p, m, { note: 'Sửa N304' }),
      suaLan: () => xu.suaLanXuLy(p, m, { note: 'Sửa cả lần N304', violationIds: [vp] }),
      themVp: () => xu.suaViPhamXuLy(p, m, { them: [vp] }),
      moTa: () => xu.suaMoTaLan(p, m, { moTa: 'Mô tả N304' }),
      hoanTacSua: () => xu.hoanTacSuaLan(p, m),
      tep: () => measureOwner(m).requireEdit(p),
      tepBo: () => xu.suaTepBo(p, m, { tepBo: [] }),
      lienKet: () => att.addLink(p, { ownerType: 'discipline_measure', ownerId: m, url: 'https://example.com/n304', displayName: 'N304' }),
      traLai: () => tl.traLai(loadPrincipal(tvv), { measureId: m, lyDo: 'Cần sửa lần N304' }),
      xinThuHoi: () => xu.thuHoiXuLy(gvcn, m, { lyDo: 'Xin thu hồi N304' }),
      thuHoi: () => xu.thuHoiXuLy(p, m, { lyDo: 'Thu hồi N304' }),
      hoanTacXuLy: () => xu.hoanTacXuLy(p, m),
      xoa: () => xu.xoaXuLy(p, m),
    });
    const cu = emDuDong(), nay = emDuDong();
    xu.thuHoiXuLy(P.admin, cu.lan, { lyDo: 'Thu hồi trước N304' }); xoaNho();
    const lanTh = cu.lan, lanDone = xuLy(cu.sid, [ghi(cu.sid, { nhac: false, ten: 'Lần hai N304' })]);
    const th = one('SELECT doi_tuong_id id FROM yeu_cau_duyet WHERE id = ?', gui(cu, [cu.cho], gvcn)).id as number, vpCu = ghi(cu.sid, { nhac: false, ten: 'Chờ thêm N304' });
    moLoTrinh(cu.sid); xoaNho();
    for (const [k, f] of Object.entries(lenh(P.admin, cu.tvv, lanDone, vpCu))) assert(ma(f) === 'chan', `lộ trình cũ · ${k}: ${ma(f)}`);
    for (const [k, f] of Object.entries({ khoiPhuc: () => xu.khoiPhucThuHoi(P.admin, lanTh), hoanTacThuHoi: () => xu.hoanTacThuHoi(P.admin, lanTh),
      hoanTacKhoiPhuc: () => xu.hoanTacKhoiPhucThuHoi(P.admin, lanTh), suaDeXuat: () => xu.suaDeXuatYThuc(th, 'Ghi chú N304'), rutDeXuat: () => xu.rutDeXuatYThuc(gvcn, th, []) }))
      assert(ma(f) === 'chan', `lộ trình cũ · ${k}: ${ma(f)}`);
    assert(one('SELECT status s FROM discipline_measures WHERE id = ?', lanTh).s === 'thu_hoi' && one('SELECT status s FROM discipline_measures WHERE id = ?', lanDone).s === 'done', 'bị chặn mà vẫn ghi');
    /* Lộ trình đang học: không lệnh nào bị chặn vì lộ trình (lỗi khác theo trạng thái thì được); sửa, tệp, liên kết chạy thật. */
    const vpNay = ghi(nay.sid, { nhac: false, ten: 'Chờ thêm N304 nay' });
    for (const [k, f] of Object.entries(lenh(P.admin, nay.tvv, nay.lan, vpNay))) assert(ma(f) !== 'chan', `lộ trình đang học · ${k} bị chặn`);
    /* Head vẫn quyết đề xuất còn chờ ở lộ trình cũ. */
    const chot = ma(() => xu.chotDeXuatYThuc(th, D, P.mbManager.userId)), sau = one('SELECT status s FROM discipline_measures WHERE id = ?', th).s;
    assert(chot === 'ok' && sau !== 'cho_duyet', `Head không duyệt được đề xuất ở lộ trình cũ: ${chot} · ${sau}`);
  }));
  check('N304 · lộ trình không phải của HV đó → 404; người không xem được HV → 403; link chuông cũ tới vi phạm, lần xử lý cũ vẫn mở được', thu(() => {
    const e = emDuDong(), khac = emDuDong(); moLoTrinh(e.sid);
    const ma = (fn: () => void) => { try { fn(); return 200; } catch (x: any) { return x.status; } };
    assert(ma(() => xemLt(gvcn, e.sid, khac.cu)) === 404 && ma(() => xemLt(gvcn, e.sid, 99999999)) === 404, 'lộ trình lạ');
    const la = all("SELECT u.id FROM users u WHERE u.status = 'active'").map((u) => loadPrincipal(u.id)).find((p) => ma(() => xu.yThucHocVien(p, e.sid, {})) === 403);
    assert(la && ma(() => xemLt(la, e.sid, e.cu)) === 403 && ma(() => xemLt(la, e.sid, khac.cu)) === 403, 'người ngoài xem được lộ trình cũ');
    assert(viol.violationDetail(gvcn, e.cho).id === e.cho && viol.violationDetail(gvcn, e.nhac).id === e.nhac && xu.xemXuLy(gvcn, e.lan).viPham.length === 1, 'link cũ không mở được');
    assert(xu.yThucHocVien(gvcn, e.sid, { phamVi: 'tat-ca' }).viPham.some((v: any) => v.id === e.xong), 'panel việc cũ đã đóng mất nội dung');
  }));
  check('N304 · màn: hồ sơ HV đọc Ý thức theo lộ trình trên địa chỉ (đầu hồ sơ + tab, một địa chỉ); lộ trình cũ thì hộp vi phạm không Sửa / Xoá', () => {
    const doc = (f: string) => readFileSync(`web/src/modules/${f}`, 'utf8');
    assert(/duongYThucHv = \(id: number \| string, loTrinh\?/.test(doc('yThuc/kieu.ts')), 'địa chỉ chưa nhận lộ trình');
    assert(/duongYThucHv\(id, p\.loTrinh\)/.test(doc('students/StudentDetailPage.tsx')) && /<StudentYThucSection [^>]*loTrinh=\{p\.loTrinh\}/.test(doc('students/StudentDetailPage.tsx')), 'hồ sơ chưa truyền');
    assert(/duongYThucHv\(studentId, loTrinh\)/.test(doc('yThuc/StudentYThucSection.tsx')) && /chiXem=\{d\.chiXem\}/.test(doc('yThuc/StudentYThucSection.tsx')) && /const suaDuoc = d\.canEdit;/.test(doc('yThuc/ChiTietViPham.tsx')) && /coThe && !traLai && !chiXem/.test(doc('yThuc/ChiTietViPham.tsx')), 'hộp vi phạm còn sửa được');
  });

  // ------------------------------------------------------------------ hạn đợt cũ
  check('PR-90 · form Xử lý: đợt mới không lấy hạn / người giữ của đợt cũ (đợt cũ xử lý, chỉ ghi nhận, xoá hết vi phạm, hoàn tác lần xử lý của đợt mới); Hoàn tác đợt cũ thì hạn cũ về', thu(() => {
    const vp = (sid: number) => ghi(sid, { nhac: false }), khoi = (sid: number) => { xoaNho(); const k = gv.xemGiaoViec(gvcn, 'xu_ly', sid); xoaNho(); return k; };
    /** Đợt 1: một vi phạm, GVCN chọn hạn D + 9. */
    const dot1 = () => { const e = emMoi(), v = vp(e.sid); gv.suaHan(gvcn, 'xu_ly', e.sid, { han: addDays(D, 9), hanCu: null }); assert(khoi(e.sid).han === addDays(D, 9), 'đặt hạn'); return { ...e, v }; };
    const moi = (sid: number, nhan: string) => { const k = khoi(sid); assert(k.mo && k.hanChon === null && k.han === k.hanMacDinh && k.han !== addDays(D, 9), `${nhan}: đợt mới lấy hạn cũ ${k.han} (mặc định ${k.hanMacDinh})`); };
    const a = dot1(), m1 = xuLy(a.sid, [a.v]); xongPh(a, m1); const a2 = vp(a.sid); moi(a.sid, 'xử lý');
    const m2 = xuLy(a.sid, [a2]); assert(khoi(a.sid).hanChon === null, `đợt 2 đã xong hiện hạn đợt 1: ${khoi(a.sid).han}`);
    xu.hoanTacXuLy(gvcn, m2); moi(a.sid, 'hoàn tác lần xử lý của đợt 2');
    const b = dot1(); xu.chiGhiNhan(gvcn, b.sid); vp(b.sid); moi(b.sid, 'chỉ ghi nhận');
    const c = dot1(); viol.deleteViolation(gvcn, c.v); xoaNho(); vp(c.sid); moi(c.sid, 'xoá hết vi phạm');
    const d = dot1(), m = xuLy(d.sid, [d.v]); xu.hoanTacXuLy(gvcn, m); assert(khoi(d.sid).han === addDays(D, 9), 'Hoàn tác xử lý mất hạn đã chọn');
    /* Gửi lại cùng khoá (mất phản hồi) không làm mất hạn mà Hoàn tác cần. */
    const g = dot1(), gui = () => { const r = lo.loXuLy(gvcn, classId('MB FT 101'), { em: [{ studentId: g.sid }], performedOn: D, note: 'Nhắc nhở HV N301', idempotencyKey: `n301-lo-${g.sid}` }); xoaNho(); assert(r.em[0].ok, JSON.stringify(r.em)); };
    gui(); gui(); xu.hoanTacXuLy(gvcn, one('SELECT MAX(id) id FROM discipline_measures WHERE student_id = ?', g.sid).id);
    assert(khoi(g.sid).han === addDays(D, 9), `gửi lại cả lượt rồi Hoàn tác: hạn ${khoi(g.sid).han}`);
    assert(m1 > 0, '');
  }));

  // ------------------------------------------------------------------ PTA rà PR-90 (21/12)
  check('N301 · việc đóng vì HV vào Lưu trữ: chưa báo PH thì không xuống Lịch sử; Hoàn tác Tạm dừng → hạn cũ; Quay lại học → sinh lại, hạn mới; còn Lưu trữ thì không', thu(() => {
    const nhacPh = (sid: number, id: number) => dongHv(sid).find((y) => y.loai === 'vi-pham' && y.id === id);
    const dung = (sid: number) => { stu.setStudentStatus(P.mbManager, sid, 'inactive', D, 'Bảo lưu N301'); xoaNho(); };
    const a = emCoViec(2), cu = mo(a.sid).map((h) => [h.id, h.han]); dung(a.sid);
    assert(!mo(a.sid).length && hang(a.sid).every((h) => h.bo_ly_do === 'system_luu_tru'), 'Tạm dừng không đóng việc');
    dem(a.cn, addDays(D, 9)); assert(!mo(a.sid).length, 'HV còn ở Lưu trữ mà sinh lại');
    stu.hoanTacTamDung(P.mbManager, a.sid); xoaNho();
    assert(JSON.stringify(mo(a.sid).map((h) => [h.id, h.han])) === JSON.stringify(cu), `Hoàn tác Tạm dừng: ${JSON.stringify(mo(a.sid))}`);
    const b = emCoViec(), id = mo(b.sid)[0].id; dung(b.sid);
    stu.setStudentStatus(P.mbManager, b.sid, 'active', D, 'Học tiếp N301'); xoaNho();
    const x = nhacPh(b.sid, b.vps[0]); assert(x.dangCho && !x.nhacPh, `chưa báo PH mà đã vào Lịch sử: ${JSON.stringify(x)}`);
    dem(b.cn, addDays(D, 9));
    assert(mo(b.sid).length === 1 && mo(b.sid)[0].id === id && mo(b.sid)[0].han === addDays(D, 13), `quay lại học: ${JSON.stringify(hang(b.sid).map((h) => [h.trang_thai, h.bo_ly_do, h.han]))}`);
    assert(nhacPh(b.sid, b.vps[0]).nhacPh?.trangThai === 'mo', 'sinh lại mà màn không ghi đang trao đổi');
    /* Vào lần xử lý trong lúc việc còn đóng, rồi Hoàn tác: không lôi hạn trước Tạm dừng về. */
    const c = emCoViec(); dung(c.sid); stu.setStudentStatus(P.mbManager, c.sid, 'active', D, 'Học tiếp N301'); xoaNho();
    xu.hoanTacXuLy(gvcn, xuLyNhac(c.sid, c.vps)); xoaNho(); assert(!mo(c.sid).length, 'Hoàn tác xử lý mở lại việc đã đóng lúc Lưu trữ');
  }));
  check('N301 · nhắc nhở về lại khi HV đang có việc nhắc nhở mở hạn khác → theo hạn việc đang mở (một việc một hạn)', thu(() => {
    const e = emCoViec(), m = xuLyNhac(e.sid, e.vps); assert(!mo(e.sid).length, 'ca dựng');
    const sau = ghi(e.sid, { ten: 'Đợt sau N301', lui: -6 }); xu.suaViPhamXuLy(gvcn, m, { bo: [sau], hoanTac: true }); xoaNho();   // N384: tự vào lần còn dở → GVCN bỏ ra, về hàng chờ
    dem(e.cn, addDays(D, 9));
    const dang = mo(e.sid)[0]; assert(mo(e.sid).length === 1 && dang.han === addDays(D, 13), `việc đợt sau: ${JSON.stringify(mo(e.sid).map((h) => h.han))}`);
    gv.suaHan(loadPrincipal(e.tvv), 'bao_ph', dang.id, { han: addDays(D, 15), hanCu: null }); xoaNho();
    xu.hoanTacXuLy(gvcn, m); xoaNho();
    const hs = mo(e.sid); assert(hs.length === 2 && hs.every((h) => h.han === dang.han && h.han_chon === addDays(D, 15)), `hai hạn: ${JSON.stringify(hs.map((h) => [h.han, h.han_chon]))}`);
  }));
  check('PR-90 · Chỉ ghi nhận vi phạm mới khi đề xuất trước còn chờ Head → Head từ chối / người gửi rút: việc vẫn về người được giao, hạn cũ', thu(() => {
    const dong = (sid: number) => one('SELECT trang_thai, phu_trach_id, han_chon FROM viec_xu_ly WHERE id = ?', sid);
    for (const [ket, ai] of [['tuChoi', gvbm], ['rut', gvbm], ['rut', gvcn]] as const) {
      const e = emMoi(), v = [1, 2].map(() => ghi(e.sid, { nhac: false }));
      gv.doiPhuTrach(gvcn, 'xu_ly', e.sid, { userId: gvbm.userId, phuTrachCu: null }); gv.suaHan(gvcn, 'xu_ly', e.sid, { han: addDays(D, 9), hanCu: null });
      conn.prepare('UPDATE viec_xu_ly SET phu_trach_id = ? WHERE id = ?').run(ai.userId, e.sid); xoaNho();   // Head giao đích danh GVCN
      const the = gui(e, v, ai);
      ghi(e.sid, { nhac: false, ten: 'Vi phạm sau N301' }); xu.chiGhiNhan(gvcn, e.sid); xoaNho();
      xu.hoanTacGhiNhan(gvcn, e.sid); xoaNho(); assert(dong(e.sid).trang_thai === 'xong', `${ket}: Hoàn tác Chỉ ghi nhận mở lại đợt của đề xuất đang chờ`);
      xu.chiGhiNhan(gvcn, e.sid); xoaNho();
      if (ket === 'tuChoi') yc.tuChoiYeuCau(P.admin, the, 'Chưa đủ căn cứ'); else yc.rutYeuCau(ai, the);
      const r = dong(e.sid);
      assert(r.trang_thai === 'mo' && r.phu_trach_id === ai.userId && r.han_chon === addDays(D, 9), `${ket}: ${JSON.stringify(r)}`);
    }
    /* Đợt 1 đã xử lý xong (có hạn, người giao) → đợt 2 gửi đề xuất rồi rút: không lấy hạn, người của đợt 1. */
    const e = emMoi(), v1 = ghi(e.sid, { nhac: false });
    gv.doiPhuTrach(gvcn, 'xu_ly', e.sid, { userId: gvbm.userId, phuTrachCu: null }); gv.suaHan(gvcn, 'xu_ly', e.sid, { han: addDays(D, 9), hanCu: null }); xoaNho();
    xongPh(e, xuLy(e.sid, [v1])); const the = gui(e, [1, 2].map(() => ghi(e.sid, { nhac: false })), gvcn); yc.rutYeuCau(gvcn, the);
    assert(dong(e.sid).phu_trach_id === null && dong(e.sid).han_chon === null, `đợt 2 lấy người / hạn đợt 1: ${JSON.stringify(dong(e.sid))}`);
  }));
  check('N301 · Đang theo dõi: hai đợt đã báo khác ngày = hai dòng; một nội dung Chờ GV sửa vẫn MỘT dòng, trạng thái và hạn của nội dung còn báo được', thu(() => {
    const td = (sid: number, o: 'mo' | 'vuaXong') => { xoaNho(); const ds = gv.viecTheoDoi(gvcn).nhom.flatMap((g: any) => g[o]).filter((x: any) => x.loai === 'bao_ph' && x.studentId === sid); xoaNho(); return ds as any[]; };
    const bao = (e: any, ngay: string) => { const ids = mo(e.sid).map((h) => h.id); bp.ghiKetQuaBaoPh(loadPrincipal(e.tvv), { viecIds: ids, ketQua: 'da_bao', ghiChu: 'Đã gọi PH' }, { traVe: false });
      for (const id of ids) conn.prepare('UPDATE viec_bao_ph_lan SET ngay = ? WHERE viec_id = ?').run(ngay, id); };
    const a = emCoViec(2); bao(a, D4); ghi(a.sid); ghi(a.sid, { lui: -5 }); dem(a.cn, addDays(D, 9)); bao(a, addDays(D, 9));
    assert(td(a.sid, 'vuaXong').length === 2, `hai đợt đã báo: ${td(a.sid, 'vuaXong').length} dòng`);
    for (const i of [0, 1]) {
      const e = emCoViec(2), tvv = loadPrincipal(e.tvv); conn.prepare('UPDATE viec_bao_ph SET han = ? WHERE nhac_nho_id = ?').run(addDays(D, -1), e.vps[i]);
      tl.traLai(tvv, { violationId: e.vps[i], lyDo: 'Cần ghi rõ bài nào chưa làm' });
      const ds = td(e.sid, 'mo'), con = mo(e.sid).find((h) => h.tra_lai_id == null);
      assert(ds.length === 1 && ds[0].nhanTrangThai === 'Chưa hoàn thành' && ds[0].han === con.han && !ds[0].quaHan && ds[0].refId === con.id, `nội dung ${i + 1} chờ sửa: ${JSON.stringify(ds)}`);
      tl.traLai(tvv, { violationId: e.vps[1 - i], lyDo: 'Cần ghi rõ bài nào chưa làm' });
      assert(td(e.sid, 'mo').length === 1 && /sửa/.test(td(e.sid, 'mo')[0].nhanTrangThai), `mọi nội dung chờ sửa: ${JSON.stringify(td(e.sid, 'mo'))}`);
    }
  }));
  check('N301 · Hoàn tác lần xử lý có cả nhắc nhở và vi phạm → tin TVV tách đúng loại', thu(() => {
    const e = emMoi(), n = ghi(e.sid), v = ghi(e.sid, { nhac: false }), cua = () => tin(e.tvv, 'vp-tvv:').filter((x) => x.title.includes(e.ten));
    const m = xuLy(e.sid, [n, v]); assert(!cua().length, 'ca dựng: tin cũ chưa gỡ');
    xu.hoanTacXuLy(gvcn, m);
    assert(cua().map((x) => `${x.title.split(' · ')[0]} ${JSON.parse(x.dedup_key.slice(7))}`).sort().join('|') === [`Nhắc nhở ${n}`, `Vi phạm mới ${v}`].join('|'), JSON.stringify(cua().map((x) => [x.title, x.dedup_key])));
  }));

  // ------------------------------------------------------------------ tin
  check('N301 · tin cho TVV: vi phạm / nhắc nhở mới một tin, GVCN tự ghi vẫn có, người ghi là TVV thì không; xoá → gỡ', thu(() => {
    const e = emMoi(), v = ghi(e.sid, { nhac: false });
    const cua = () => tin(e.tvv, 'vp-tvv:').filter((x) => x.title.includes(e.ten));
    assert(cua().length === 1 && /^Vi phạm mới · /.test(cua()[0].title) && /y-thuc/.test(cua()[0].duong), JSON.stringify(cua()));
    ghi(e.sid, { boi: gvcn, ten: 'GVCN ghi N301' }); assert(cua().length === 2 && /^Nhắc nhở · /.test(cua()[1].title), 'GVCN tự ghi: TVV không biết');
    viol.deleteViolation(gvcn, v); assert(cua().length === 1, 'xoá vi phạm mà tin còn');
    const e2 = emMoi(); conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(gvbm.userId, e2.sid); ghi(e2.sid);
    assert(!tin(gvbm.userId, 'vp-tvv:').some((x) => x.title.includes(e2.ten)), 'người ghi tự nhận tin');
  }));
  check('N301 · ghi nhiều HV một lượt → một tin "n HV" mở tab Ý thức lớp; vào lần xử lý hết → tin gỡ, chỉ còn tin việc', thu(() => {
    const a = emMoi(), b = emMoi();
    const t0 = tin(a.tvv, 'vp-tvv:').length;
    const kq = viol.recordViolations(gvbm, { studentIds: [a.sid, b.sid], lines: [{ category: 'homework', ten: 'Thiếu bài N301', occurredOn: D }], idempotencyKey: `n301-lo-${seq}` });
    xoaNho();
    const ds = tin(a.tvv, 'vp-tvv:').slice(t0);
    assert(kq.ok.length === 2 && ds.length === 1 && / · 2 HV · /.test(ds[0].title) && /\/hoc-vien\/lop\/\d+\?tab=y-thuc/.test(ds[0].duong), JSON.stringify(ds));
    xuLy(a.sid, kq.ok[0].ids); assert(tin(a.tvv, 'vp-tvv:').length === t0 + 1, 'còn HV chưa xử lý mà tin đã gỡ');
    const m2 = xuLy(b.sid, kq.ok[1].ids); assert(tin(a.tvv, 'vp-tvv:').length === t0, 'đã có việc báo PH mà tin vi phạm còn');
    xu.hoanTacXuLy(gvcn, m2); const lai = tin(a.tvv, 'vp-tvv:').slice(t0);
    assert(lai.length === 1 && lai[0].title.includes(b.ten) && lai[0].title.endsWith(ds[0].title.split(' · ').at(-1)), `Hoàn tác: ${JSON.stringify(lai)}`);
  }));
}
