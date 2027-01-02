/**
 * PR-76 (N279 ②–⑦, chủ SP 19/12): chuông Head khi có xử lý vi phạm cần duyệt · người theo dõi việc Trao đổi với PH · một sự việc một tin ·
 * lý do từ chối · "đang chờ GVCN sửa" · Hoàn tác Huỷ quyết định. Mọi ca ghi chạy trong giao dịch cuộn lại.
 */
import { emailThu } from '../seed/emailThu.ts';
import { todayInBusinessTz } from '../util.ts';

export async function runPrN279Tests(t: { check: any; assert: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string; classId: (c: string) => number }) {
  const { check, assert, conn, P, TODAY, addDays, classId } = t;
  const intake: any = await import('../classes/intake.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const bp: any = await import('../yThuc/baoPhTvv.ts');
  const attachments: any = await import('../platform/attachments.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts') as any;
  const { loadPrincipal } = await import('../permissions.ts');
  const { dichMau } = await import('../../../shared/i18n/index.ts');
  console.log('\nPR-76 · N279 ②–⑦: chuông và theo dõi');
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const gvcn = P.coreTeacher, QL = P.mbManager;
  let seq = 0;
  /** HV mới ở MB FT 101 (có TVV chi nhánh MB) + một vi phạm Mới. */
  const emMoi = () => {
    seq += 1;
    const ten = `N279 ${seq} ${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: classId('MB FT 101'), rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `n279-${ten}` } as any);
    const sid = one('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    boLichTuTao(conn, one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", sid).id);
    const tvv = one(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN branches b ON b.id = ur.branch_id
      WHERE r.key = 'consultant' AND ur.status = 'active' AND b.code = 'MB' ORDER BY ur.user_id`).id as number;
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv, sid);
    const vp = viol.recordViolation(P.subjectTeacher, { studentId: sid, category: 'homework', ten: 'Không làm bài N279', occurredOn: addDays(TODAY, -1) }).violation.id as number;
    xoaNho();
    return { sid, vp, tvv, ten };
  };
  /** GVCN gửi Head duyệt (kind ngoài thang / WL 3). */
  const deXuat = (kind = 'wl_3') => {
    const e = emMoi();
    const nhap = xu.deXuat(gvcn, e.sid, { kind, violationIds: [e.vp], note: 'HV vi phạm nhiều lần, cần Head quyết' });
    attachments.addLink(gvcn, { ownerType: 'discipline_measure', ownerId: nhap.id, url: 'https://example.com/bang-chung', displayName: 'Biên bản' });
    xu.guiDeXuat(gvcn, nhap.id);
    xoaNho();
    return { ...e, mid: nhap.id as number, the: one(`SELECT id FROM yeu_cau_duyet WHERE loai = 'y_thuc' AND doi_tuong_id = ? ORDER BY id DESC`, nhap.id).id as number };
  };
  const mocTin = () => one('SELECT COALESCE(MAX(id), 0) m FROM notifications').m as number;
  const tinMoi = (u: number, moc: number) => all('SELECT id, kind, title, dedup_key, read_at, duong FROM notifications WHERE user_id = ? AND id > ? ORDER BY id', u, moc);
  const chu = (ds: any[]) => JSON.stringify(ds.map((x) => `${x.title} [${x.dedup_key}]`));

  // ------------------------------------------------------------------ ④ một sự việc một tin
  check('N279 ④a · Head quá hạn, hệ thống tự chốt theo GVCN → GVCN đúng MỘT tin', thu(() => {
    const x = deXuat();
    conn.prepare('UPDATE yeu_cau_duyet SET han_duyet = ? WHERE id = ?').run(addDays(TODAY, -1), x.the);
    const moc = mocTin();
    xu.quetYThucHetHan(conn, TODAY);
    const tin = tinMoi(gvcn.userId, moc);
    assert(tin.length === 1 && tin[0].dedup_key === `yt-da-duyet:${x.mid}`, chu(tin));
  }));
  check('N279 ④b · Head duyệt rồi Huỷ khi GVCN CHƯA đọc → gỡ im lặng, GVCN không còn tin nào của lần này', thu(() => {
    const x = deXuat(), moc = mocTin();
    yc.duyetYeuCau(QL, x.the);
    assert(tinMoi(gvcn.userId, moc).length === 1, 'duyệt: một tin');
    yc.huyQuyetDinh(QL, x.the);
    assert(!tinMoi(gvcn.userId, moc).length, chu(tinMoi(gvcn.userId, moc)));
    yc.duyetYeuCau(QL, x.the);
    assert(tinMoi(gvcn.userId, moc).length === 1, `duyệt lại: một tin ${chu(tinMoi(gvcn.userId, moc))}`);
  }));
  check('N279 ④c · Head duyệt, GVCN ĐÃ đọc, Head Huỷ → đúng một tin "Head huỷ quyết định"; tin cũ giữ làm lịch sử; duyệt lại báo được', thu(() => {
    const x = deXuat(), moc = mocTin();
    yc.duyetYeuCau(QL, x.the);
    conn.prepare('UPDATE notifications SET read_at = ? WHERE user_id = ? AND id > ?').run(TODAY, gvcn.userId, moc);
    yc.huyQuyetDinh(QL, x.the);
    const tin = tinMoi(gvcn.userId, moc), chua = tin.filter((r) => !r.read_at);
    assert(tin.length === 2 && chua.length === 1 && /^Head huỷ quyết định/.test(chua[0].title), chu(tin));
    yc.duyetYeuCau(QL, x.the);
    assert(tinMoi(gvcn.userId, moc).filter((r) => !r.read_at && r.dedup_key === `yt-da-duyet:${x.mid}`).length === 1, 'duyệt lại: tin mới');
  }));
  check('N279 ④b · Từ chối rồi Huỷ khi GVCN chưa đọc → cũng gỡ im lặng', thu(() => {
    const x = deXuat(), moc = mocTin();
    yc.tuChoiYeuCau(QL, x.the, 'Chưa đủ bằng chứng để lên WL3');
    assert(tinMoi(gvcn.userId, moc).length === 1, `từ chối: một tin ${chu(tinMoi(gvcn.userId, moc))}`);
    yc.huyQuyetDinh(QL, x.the);
    assert(!tinMoi(gvcn.userId, moc).length, chu(tinMoi(gvcn.userId, moc)));
  }));
  check('N279 ④d · TVV báo hai việc của một HV (N572: mỗi việc một lần bấm) → GVCN mỗi lần một tin (N629)', thu(() => {
    const e = emMoi();
    const vp2 = viol.recordViolation(P.subjectTeacher, { studentId: e.sid, category: 'homework', ten: 'Không làm bài N279 b', occurredOn: TODAY }).violation.id;   // N384: ghi trước lần một, không thì tự vào lần đó
    const m1 = xu.xacNhanXuLy(gvcn, e.sid, { violationIds: [e.vp], performedOn: TODAY, performerName: null, note: 'Nhắc nhở HV lần một' });
    xoaNho();
    const m2 = xu.xacNhanXuLy(gvcn, e.sid, { violationIds: [vp2], performedOn: TODAY, performerName: null, note: 'Nhắc nhở HV lần hai' });
    xoaNho();
    const viec = all(`SELECT id, nhan FROM viec_bao_ph WHERE measure_id IN (?, ?) AND trang_thai = 'mo' ORDER BY id`, m1.id, m2.id);
    assert(viec.length === 2, `hai việc báo PH: ${JSON.stringify(viec)}`);
    for (const v of viec) conn.prepare(`INSERT OR IGNORE INTO viec_theo_doi (loai, ref_id, user_id, nguon, luc, them_boi) VALUES ('bao_ph', ?, ?, 'tay', ?, ?)`).run(v.id, P.admin.userId, TODAY, P.admin.userId);
    const moc = mocTin();
    for (const v of viec) { bp.ghiKetQuaBaoPh(loadPrincipal(e.tvv), { viecIds: [v.id], ketQua: 'da_bao', ghiChu: 'Đã gọi PH, PH đồng ý nhắc HV' }, { traVe: false }); xoaNho(); }
    const gv = tinMoi(gvcn.userId, moc), nhan = viec.map((v) => v.nhan as string);
    assert(gv.length === 2 && nhan.every((n: string) => gv.filter((r) => r.title.includes(n)).length === 1), chu(gv));
    const td = tinMoi(P.admin.userId, moc);
    assert(td.length === 2 && viec.every((v) => td.filter((r) => r.duong.includes(`bao_ph:${v.id}`)).length === 1), `người theo dõi tay: đúng một tin mỗi việc, có ${JSON.stringify(td.map((r) => r.duong))}`);
    assert(all('SELECT user_id, dedup_key FROM notifications WHERE id > ? GROUP BY user_id, dedup_key HAVING COUNT(*) > 1', moc).length === 0
      && all(`SELECT user_id, duong FROM notifications WHERE id > ? AND duong LIKE '%bao_ph:%' GROUP BY user_id, duong HAVING COUNT(*) > 1`, moc).length === 0, 'có người nhận hai tin cho một việc');
  }));

// ------------------------------------------------------------------ ② chuông Head: đề xuất xử lý chờ duyệt
  const { thongBaoCua, tinChuaDoc, docHet } = await import('../platform/thongBao.ts') as any;
  const headCua = (ma: string) => all(`SELECT DISTINCT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id LEFT JOIN branches b ON b.id = ur.branch_id
    WHERE r.key = 'manager' AND ur.status = 'active' AND u.status = 'active' AND u.deleted_at IS NULL AND (ur.branch_id IS NULL OR b.code = ?)`, ma).map((r) => r.u as number).sort();
  /** Tin chờ duyệt của một thẻ trong chuông người đó (đọc như web). */
  const tinDuyet = (u: number, the: number) => thongBaoCua(u).filter((n: any) => n.dedup_key === `duyet-yt:${the}`);
  const { duongThongBao } = await import('../../../shared/domain/duongHoSo.ts') as any;
  const { LOAI_YC_META } = await import('../../../shared/domain/yeuCauDuyet.ts') as any;
  check('N279 ② · GVCN gửi đề xuất → mỗi Head của chi nhánh đúng MỘT tin, người khác không; mở đúng thẻ chờ duyệt', thu(() => {
    const moc = mocTin(), x = deXuat();
    const nhan = all(`SELECT user_id u, title, entity_type, entity_id, kind, duong FROM notifications WHERE id > ? AND dedup_key = ?`, moc, `duyet-yt:${x.the}`);
    assert(JSON.stringify(nhan.map((r) => r.u).sort()) === JSON.stringify(headCua('MB')) && nhan.length > 0, `người nhận ${JSON.stringify(nhan)} ≠ ${headCua('MB')}`);
    assert(nhan[0].title === `Việc mới · Duyệt xử lý vi phạm · WL3 · ${x.ten}`, nhan[0].title);
    assert(tinDuyet(QL.userId, x.the).length === 1 && tinChuaDoc(QL.userId).ds.some((n: any) => n.dedup_key === `duyet-yt:${x.the}`), 'hiện ở chuông + pop-up');
    assert(duongThongBao({ ...nhan[0], student_id: x.sid, attempt_id: null })?.includes(String(x.the)), `đường ${duongThongBao({ ...nhan[0], student_id: x.sid, attempt_id: null })}`);
    assert(!all('SELECT 1 FROM notifications WHERE id > ? AND user_id = ? AND dedup_key = ?', moc, gvcn.userId, `duyet-yt:${x.the}`).length, 'GVCN không nhận');
  }));
  for (const [ten, quyet] of [['duyệt', (x: any) => yc.duyetYeuCau(QL, x.the)], ['từ chối', (x: any) => yc.tuChoiYeuCau(QL, x.the, 'Chưa đủ bằng chứng')],
    ['GVCN rút', (x: any) => yc.rutYeuCau(gvcn, x.the)],
    ['tự chốt', (x: any) => { conn.prepare('UPDATE yeu_cau_duyet SET han_duyet = ? WHERE id = ?').run(addDays(TODAY, -1), x.the); xu.quetYThucHetHan(conn, TODAY); }]] as const) {
    check(`N279 ② · Head chưa đọc, thẻ đã ${ten} → tin rời chuông mọi Head`, thu(() => {
      const x = deXuat();
      for (const u of headCua('MB')) assert(tinDuyet(u, x.the).length === 1, `trước: Head ${u} có tin`);
      quyet(x); xoaNho();
      for (const u of headCua('MB')) assert(!tinDuyet(u, x.the).length, `${ten}: Head ${u} còn tin`);
      docHet(QL.userId, TODAY);
      assert(!tinDuyet(QL.userId, x.the).length, `${ten}: bấm Đọc tất cả → tin đang ẩn không hiện lại`);
    }));
  }
  check('N279 ② · Head đã đọc tin rồi duyệt → tin ở lại làm lịch sử; Huỷ quyết định không gửi tin mới cho Head', thu(() => {
    const x = deXuat();
    conn.prepare('UPDATE notifications SET read_at = ? WHERE user_id = ? AND dedup_key = ?').run(TODAY, QL.userId, `duyet-yt:${x.the}`);
    yc.duyetYeuCau(QL, x.the); xoaNho();
    assert(tinDuyet(QL.userId, x.the).length === 1, 'còn trong lịch sử');
    const moc = mocTin();
    yc.huyQuyetDinh(QL, x.the); xoaNho();
    assert(!tinMoi(QL.userId, moc).length && tinDuyet(QL.userId, x.the).length === 1, chu(tinMoi(QL.userId, moc)));
  }));
  check('N279 ② · Head tự gửi (áp thẳng) → không thẻ, không tin chờ duyệt', thu(() => {
    const e = emMoi(), moc = mocTin();
    const nhap = xu.deXuat(QL, e.sid, { kind: 'wl_3', violationIds: [e.vp], note: 'Head xử lý thẳng' });
    attachments.addLink(QL, { ownerType: 'discipline_measure', ownerId: nhap.id, url: 'https://example.com/bc', displayName: 'Biên bản' });
    xu.guiDeXuat(QL, nhap.id);
    assert(!all(`SELECT 1 FROM notifications WHERE id > ? AND dedup_key LIKE 'duyet-yt:%'`, moc).length, 'có tin thừa');
  }));
  check('N279 ② · GVCN đổi bậc lần đã xử lý → Head nhận một tin của đề xuất mới', thu(() => {
    const e = emMoi();
    const m = xu.xacNhanXuLy(gvcn, e.sid, { violationIds: [e.vp], performedOn: TODAY, performerName: null, note: 'Nhắc nhở HV' });
    xoaNho();
    const moc = mocTin();
    xu.suaLanXuLy(gvcn, m.id, { kind: 'report_2', violationIds: [e.vp], note: 'Đổi sang RP 1.2 vì HV tái phạm nhiều lần', capNhatLuc: one('SELECT COALESCE(updated_at, created_at) l FROM discipline_measures WHERE id = ?', m.id).l });
    xoaNho();
    const tin = all(`SELECT user_id u FROM notifications WHERE id > ? AND dedup_key LIKE 'duyet-yt:%'`, moc);
    assert(tin.length === headCua('MB').length, JSON.stringify(tin));
  }));
  check('N279 ② · Tên thẻ duyệt theo tên ở Công việc: "Xử lý vi phạm" / "Thu hồi xử lý vi phạm"', () => {
    assert(LOAI_YC_META.y_thuc.nhan === 'Xử lý vi phạm' && LOAI_YC_META.thu_hoi_y_thuc.nhan === 'Thu hồi xử lý vi phạm', `${LOAI_YC_META.y_thuc.nhan} | ${LOAI_YC_META.thu_hoi_y_thuc.nhan}`);
  });

  // ------------------------------------------------------------------ ⑦ Hoàn tác Huỷ quyết định
  const ma = (fn: () => unknown): number => { try { xoaNho(); fn(); return 200; } catch (e: any) { return e?.status ?? 500; } finally { xoaNho(); } };
  /** Ảnh MỌI bảng (kể cả chuông — trừ dấu đã đọc không đổi ở đây); bỏ nhật ký và bản ghi đảo (chỉ ghi thêm). */
  const BO = new Set(['audit_logs', 'ghi_dao', 'sqlite_sequence', 'demo_config']);
  const anh = () => Object.fromEntries(all(`SELECT name FROM sqlite_master WHERE type = 'table'`).filter((x) => !BO.has(x.name))
    .map((x) => [x.name, JSON.stringify(all(`SELECT * FROM ${x.name}`).map((r) => JSON.stringify(r)).sort())]));
  const lech = (a: Record<string, string>, b: Record<string, string>) => Object.keys(a).filter((k) => a[k] !== b[k]);
  /** Quyết → huỷ → Hoàn tác huỷ: mọi bảng y như lúc vừa quyết; sai người 403, bấm hai lần 409; sau đó vẫn Huỷ lại và Hoàn tác lại được. */
  const boHuyY = (id: number, quyet: () => unknown, ten: string, nguoi = QL) => {
    yc.quetYeuCau();
    quyet(); xoaNho();
    for (const lan of [1, 2]) {
      const truoc = anh();
      const kq = yc.huyQuyetDinh(nguoi, id); xoaNho();
      assert(kq.coTheHoanTac === true, `${ten}: huỷ trả cờ Hoàn tác`);
      assert(lech(truoc, anh()).includes('yeu_cau_duyet'), `${ten}: huỷ có đổi thẻ`);
      assert(ma(() => yc.boHuyQuyetDinh(P.admin, id)) === 403, `${ten}: người khác 403`);
      yc.boHuyQuyetDinh(nguoi, id); xoaNho();
      const l = lech(truoc, anh());
      assert(!l.length, `${ten} lần ${lan}: lệch ${l.join(', ')}`);
      assert(ma(() => yc.boHuyQuyetDinh(nguoi, id)) === 409, `${ten}: hoàn tác hai lần 409`);
    }
  };
  check('N279 ⑦ · Vi phạm WL3 duyệt → Huỷ → Hoàn tác: lần xử lý, việc Trao đổi với PH, chuông về y như đã duyệt; Huỷ lại được', thu(() => { const x = deXuat(); boHuyY(x.the, () => yc.duyetYeuCau(QL, x.the), 'WL3'); }));
  check('N279 ⑦ · Vi phạm có Meeting duyệt → Huỷ → Hoàn tác: hai phần họp + người theo dõi trở lại', thu(() => { const x = deXuat('meeting_cx'); boHuyY(x.the, () => yc.duyetYeuCau(QL, x.the), 'Meeting CX'); }));
  check('N279 ⑦ · Vi phạm Từ chối → Huỷ → Hoàn tác: lý do từ chối còn nguyên', thu(() => { const x = deXuat(); boHuyY(x.the, () => yc.tuChoiYeuCau(QL, x.the, 'Chưa đủ bằng chứng để lên WL3'), 'từ chối'); }));
  check('N279 ⑦ · GVCN đã đọc tin: Hoàn tác thu tin "Head huỷ quyết định", tin cũ về như trước', thu(() => {
    const x = deXuat();
    boHuyY(x.the, () => { yc.duyetYeuCau(QL, x.the); conn.prepare('UPDATE notifications SET read_at = ? WHERE dedup_key = ?').run(TODAY, `yt-da-duyet:${x.mid}`); }, 'đã đọc');
  }));
  check('N279 ⑦ · Huỷ xong có người đổi tiếp (duyệt lại) → Hoàn tác 409, không đổi gì; quá 15 phút → 409', thu(() => {
    const x = deXuat();
    yc.duyetYeuCau(QL, x.the); yc.huyQuyetDinh(QL, x.the); yc.duyetYeuCau(QL, x.the); xoaNho();
    const truoc = anh();
    assert(ma(() => yc.boHuyQuyetDinh(QL, x.the)) === 409, 'đã duyệt lại → 409');
    assert(!lech(truoc, anh()).length, '409 không đổi gì');
    yc.huyQuyetDinh(QL, x.the);
    conn.prepare(`UPDATE ghi_dao SET luc = ? WHERE loai = 'huy_quyet_dinh'`).run(new Date(Date.now() - 16 * 60_000).toISOString());
    assert(ma(() => yc.boHuyQuyetDinh(QL, x.the)) === 409, 'quá 15 phút → 409');
  }));
  const dxs: any = await import('../duyet/deXuatSua.ts');
  check('N279 ⑦ · Đề xuất sửa Target duyệt → Huỷ → Hoàn tác: Target + bài + Hành trình y như đã duyệt', thu(() => {
    const { sid } = emMoi();
    const { id } = dxs.guiDeXuatSua(gvcn, sid, { truong: 'target', moi: 7.5, lyDo: 'PH muốn mục tiêu cao hơn' });
    boHuyY(id, () => yc.duyetYeuCau(QL, id), 'Target');
  }));

  // ------------------------------------------------------------------ ③ người theo dõi việc Trao đổi với PH
  const gv: any = await import('../worklist/giaoViec.ts');
  const nguoiVai = (...vai: string[]) => new Set(all(`SELECT DISTINCT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.status = 'active' AND r.key IN (${vai.map((v) => `'${v}'`).join()})`).map((r) => r.u as number));
  /** Head + GĐCN chi nhánh MB, mọi GV đang dạy lớp của HV. */
  const dich = (sid: number) => [...new Set(all(`SELECT DISTINCT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id JOIN branches b ON b.id = ur.branch_id
      WHERE r.key IN ('manager', 'branch_director') AND ur.status = 'active' AND u.status = 'active' AND u.deleted_at IS NULL AND b.code = 'MB'
      UNION SELECT ta.user_id FROM teacher_assignments ta JOIN enrollments e ON e.class_id = ta.class_id AND e.status = 'active' WHERE e.student_id = ? AND ta.status = 'active'
        AND ta.effective_from <= ? AND (ta.effective_to IS NULL OR ta.effective_to >= ?)`, sid, TODAY, TODAY).map((r) => r.u as number))].sort((a, b) => a - b);
  const theoDoiCua = (id: number): number[] => { xoaNho(); return gv.xemGiaoViec(P.admin, 'bao_ph', id).theoDoi.map((x: any) => x.id).sort((a: number, b: number) => a - b); };
  const trongTab = (u: number, id: number) => { xoaNho(); return gv.viecTheoDoi(loadPrincipal(u)).nhom.filter((g: any) => g.loai === 'bao_ph').flatMap((g: any) => [...g.mo, ...g.vuaXong]).filter((d: any) => d.refId === id); };
  const vpDuyet = (kind: string) => { const x = deXuat(kind); yc.duyetYeuCau(QL, x.the); xoaNho(); return { ...x, viec: one('SELECT id FROM viec_bao_ph WHERE measure_id = ?', x.mid).id as number }; };
  const cxDat = nguoiVai('cx'), bpxl = nguoiVai('scheduler', 'lead_scheduler');
  check('N279 ③ · Vi phạm không Meeting: người theo dõi = Head + GĐCN + mọi GV của HV; không CX, không BPXL; ai cũng thấy ở Đang theo dõi', thu(() => {
    const x = vpDuyet('wl_3');
    const co = theoDoiCua(x.viec), can = dich(x.sid);
    assert(can.length >= 3 && JSON.stringify(co) === JSON.stringify(can), `có ${co} ≠ cần ${can}`);
    assert(!co.some((u) => (cxDat.has(u) || bpxl.has(u)) && !can.includes(u)), 'CX / BPXL');
    for (const u of can) assert(trongTab(u, x.viec).length === 1, `tab của ${u}`);
    assert(!trongTab(x.tvv, x.viec).length, 'TVV đang giữ việc → không ở Đang theo dõi');
  }));
  check('N279 ③ · Vi phạm có Meeting: thêm CX chi nhánh HV', thu(() => {
    const x = vpDuyet('meeting_cx');
    const co = theoDoiCua(x.viec), can = dich(x.sid), them = co.filter((u) => !can.includes(u));
    assert(can.every((u) => co.includes(u)) && them.length > 0 && them.every((u) => cxDat.has(u)), `có ${co}, cần ${can}, thêm ${them}`);
  }));
  check('N279 ③ · Việc giao cho người khác → TVV phụ trách theo dõi (panel, tab, tin kết quả); bỏ theo dõi được', thu(() => {
    const x = vpDuyet('wl_3');
    const khac = P.subjectTeacher.userId;
    gv.doiPhuTrach(QL, 'bao_ph', x.viec, { userId: khac, phuTrachCu: null });
    assert(theoDoiCua(x.viec).includes(x.tvv) && !theoDoiCua(x.viec).includes(khac), `panel ${theoDoiCua(x.viec)}`);
    assert(trongTab(x.tvv, x.viec).length === 1, 'tab TVV');
    const moc = mocTin();
    conn.exec('SAVEPOINT bao'); bp.ghiKetQuaBaoPh(loadPrincipal(khac), { viecIds: [x.viec], ketQua: 'da_bao', ghiChu: 'Đã gọi PH, PH đồng ý nhắc HV' }, { traVe: false });
    assert(tinMoi(x.tvv, moc).length === 1, `tin kết quả ${chu(tinMoi(x.tvv, moc))}`);
    conn.exec('ROLLBACK TO bao'); conn.exec('RELEASE bao');
    conn.prepare(`DELETE FROM viec_theo_doi WHERE loai = 'bao_ph' AND ref_id = ? AND user_id = ?`).run(x.viec, x.tvv);
    assert(trongTab(x.tvv, x.viec).length === 1, 'tính khi đọc: không cần dòng lưu');
    xoaNho(); gv.boTheoDoi(loadPrincipal(x.tvv), 'bao_ph', x.viec, x.tvv);
    assert(!theoDoiCua(x.viec).includes(x.tvv) && !trongTab(x.tvv, x.viec).length, 'đã bỏ');
  }));
  check('N279 ③ · Kết quả Test: mọi GV của HV theo dõi, không CX; Trao đổi gia đình của SOS như vậy (PR-90, thắng N258)', thu(() => {
    const e = emMoi();
    const cy = one('SELECT id FROM learning_cycles WHERE student_id = ?', e.sid).id;
    const at = Number(conn.prepare(`INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, status, created_at) VALUES (?, ?, 1, 'final', ?, 'done', ?)`).run(cy, e.sid, classId('MB FT 101'), TODAY).lastInsertRowid);
    const them = (kind: string) => Number(conn.prepare(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, status, created_at) VALUES (?, ?, ?, 'pending', ?)`).run(at, e.sid, kind, TODAY).lastInsertRowid);
    const t = them('bao_ph_tvv'), s = them('talk_family');
    bp.dongBoViecTvvLuot([at]); xoaNho();
    const id = (ph: number) => one('SELECT id FROM viec_bao_ph WHERE phoi_hop_id = ?', ph)?.id as number;
    const co = theoDoiCua(id(t));
    assert(JSON.stringify(co) === JSON.stringify(dich(e.sid)), `Test: có ${co} ≠ cần ${dich(e.sid)}`);
    for (const u of co) assert(trongTab(u, id(t)).length === 1, `tab của ${u}`);
    assert(JSON.stringify(theoDoiCua(id(s))) === JSON.stringify(dich(e.sid)), `SOS: có ${theoDoiCua(id(s))} ≠ cần ${dich(e.sid)}`);
  }));
  check('N279 ③ · Dọn khi nâng cấp: dòng CX máy thêm cũ bị xoá, người thêm tay / được nhắc giữ; chạy lại không đổi', thu(() => {
    const x = vpDuyet('wl_3');
    gv.theoDoiVaiBaoPh();
    conn.prepare(`DELETE FROM viec_theo_doi WHERE loai = 'bao_ph' AND ref_id = ? AND user_id IN (SELECT value FROM json_each(?))`).run(x.viec, JSON.stringify([...cxDat]));
    const ds = [[...cxDat][0], P.admin.userId, gvcn.userId];
    const ghi = conn.prepare(`INSERT OR REPLACE INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) VALUES ('bao_ph', ?, ?, ?, ?, ?)`);
    ghi.run(x.viec, ds[0], 'cx', null, TODAY); ghi.run(x.viec, ds[1], 'tay', QL.userId, TODAY); ghi.run(x.viec, ds[2], 'tag', QL.userId, TODAY);
    const cua = () => all(`SELECT user_id u FROM viec_theo_doi WHERE loai = 'bao_ph' AND ref_id = ?`, x.viec).map((r) => r.u as number);
    const n = gv.theoDoiVaiBaoPh();
    assert(n === 1 && !cua().includes(ds[0]) && ds.slice(1).every((u) => cua().includes(u)), `bỏ ${n} dòng, còn ${cua()}`);
    assert(gv.theoDoiVaiBaoPh() === 0, 'chạy lại không đổi');
  }));
  // ------------------------------------------------------------------ ⑥ việc chờ GVCN sửa
  const tl: any = await import('../yThuc/traLai.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const canLam = (u: number, f: object = {}) => { xoaNho(); return (mw.myWork(loadPrincipal(u), f) as any).items as any[]; };
  const coViec = (u: number, id: number, f?: object) => canLam(u, f).filter((x: any) => x.key === `bao-ph:${id}`);
  const dongEmTab = (u: number, sid: number) => { xoaNho(); return gv.viecTheoDoi(loadPrincipal(u)).nhom.flatMap((g: any) => g.mo).filter((d: any) => d.studentId === sid); };
  const tra = (u: number, mid: number) => { xoaNho(); return tl.traLai(loadPrincipal(u), { measureId: mid, lyDo: 'Mô tả vi phạm chưa rõ ngày giờ' }).id as number; };
  const tenGv = () => one('SELECT full_name t FROM users WHERE id = ?', gvcn.userId).t as string;
  check('N279 ⑥ · TVV trả lại → việc rời Cần làm, đúng MỘT dòng ở Đang theo dõi "Đang ở GVCN sửa · tên", không quá hạn; GVCN gửi lại → về Cần làm', thu(() => {
    const x = vpDuyet('wl_3');
    const truoc = canLam(x.tvv).length;
    assert(coViec(x.tvv, x.viec).length === 1 && !trongTab(x.tvv, x.viec).length, 'trước khi trả: ở Cần làm');
    const id = tra(x.tvv, x.mid);
    assert(!coViec(x.tvv, x.viec).length && canLam(x.tvv).length === truoc - 1, `sau khi trả còn ở Cần làm: ${coViec(x.tvv, x.viec).length}, số việc ${truoc} → ${canLam(x.tvv).length}`);
    const ds = dongEmTab(x.tvv, x.sid);
    assert(ds.length === 1 && ds[0].loai === 'bao_ph' && ds[0].refId === x.viec && ds[0].giuCho === true && !ds[0].quaHan, `tab: ${JSON.stringify(ds)}`);
    assert(ds[0].nhanTrangThai === `Đang ở GVCN sửa · ${tenGv()}`, ds[0].nhanTrangThai);
    assert(dichMau('en', ds[0].nhanTrangThai) === `With core teacher to fix · ${tenGv()}`, dichMau('en', ds[0].nhanTrangThai));
    xoaNho(); tl.giuNguyenTraLai(gvcn, id, { traLoi: 'Đã kiểm tra lại, ngày giờ đúng như mô tả' });
    assert(coViec(x.tvv, x.viec).length === 1 && !trongTab(x.tvv, x.viec).length, 'GVCN gửi lại → về Cần làm');
  }));
  check('N279 ⑥ · TVV rút / Hoàn tác trả lại → về Cần làm', thu(() => {
    const x = vpDuyet('wl_3');
    for (const ve of [(i: number) => tl.rutTraLai(loadPrincipal(x.tvv), i), (i: number) => tl.hoanTacTraLai(loadPrincipal(x.tvv), i)]) {
      const id = tra(x.tvv, x.mid);
      assert(!coViec(x.tvv, x.viec).length && trongTab(x.tvv, x.viec).length === 1, 'đang chờ');
      xoaNho(); ve(id);
      assert(coViec(x.tvv, x.viec).length === 1 && !trongTab(x.tvv, x.viec).length, 'đã về');
    }
  }));
  check('N279 ⑥ · Head trả lại thay TVV → TVV vẫn thấy ở Đang theo dõi; Head "Tất cả" không còn việc ở TVV, có việc của GVCN', thu(() => {
    const x = vpDuyet('wl_3');
    const id = tra(QL.userId, x.mid);
    assert(!coViec(x.tvv, x.viec).length && dongEmTab(x.tvv, x.sid).filter((d: any) => d.refId === x.viec).length === 1, `TVV: ${JSON.stringify(dongEmTab(x.tvv, x.sid))}`);
    assert(!coViec(QL.userId, x.viec, { nguoi: 'tat-ca' }).length, 'Head Tất cả');
    assert(canLam(gvcn.userId).some((d: any) => d.key === `yt_tra_lai:${id}`), 'việc sửa ở GVCN');
  }));
  check('N279 ⑥ · Việc đã giao người khác, GVCN phải sửa → người được giao: rời Cần làm, một dòng ở Đang theo dõi; TVV vẫn theo dõi', thu(() => {
    const x = vpDuyet('wl_3');
    const khac = P.subjectTeacher.userId;
    gv.doiPhuTrach(QL, 'bao_ph', x.viec, { userId: khac, phuTrachCu: null });
    assert(coViec(khac, x.viec).length === 1, 'người được giao có việc');
    tra(x.tvv, x.mid);
    assert(!coViec(khac, x.viec).length, 'rời Cần làm người được giao');
    const a = trongTab(khac, x.viec), b = trongTab(x.tvv, x.viec);
    assert(a.length === 1 && a[0].giuCho === true && b.length === 1 && !b[0].giuCho, `được giao ${JSON.stringify(a)} · TVV ${JSON.stringify(b)}`);
  }));
  check('N279 ⑥ · Một HV có việc chờ sửa + việc còn làm: chỉ việc chờ rời đi', thu(() => {
    const x = vpDuyet('wl_3');
    const v2 = Number(conn.prepare(`INSERT INTO viec_bao_ph (student_id, bao_lai_cua, nhan, han, trang_thai, tao_luc) SELECT student_id, measure_id, nhan, han, 'mo', tao_luc FROM viec_bao_ph WHERE id = ?`).run(x.viec).lastInsertRowid);
    assert(coViec(x.tvv, x.viec).length === 1 && coViec(x.tvv, v2).length === 1, 'trước: gộp một dòng');
    tra(x.tvv, x.mid);
    conn.prepare('UPDATE viec_bao_ph SET tra_lai_id = NULL WHERE id = ?').run(v2);
    const con = coViec(x.tvv, v2);
    assert(con.length === 1 && !con[0].noiDung && !con[0].choGvSua && !coViec(x.tvv, x.viec).length, `còn: ${JSON.stringify(con)}`);
    assert(trongTab(x.tvv, x.viec).length === 1 && !trongTab(x.tvv, v2).length, 'tab chỉ có việc chờ');
  }));
  // ------------------------------------------------------------------ ⑤ lý do Head từ chối ngay trong panel GVCN
  const LY_DO = 'Chưa đủ căn cứ lên bậc, xử lý theo bậc kế';
  const panel = (sid: number) => { xoaNho(); return xu.yThucHocVien(gvcn, sid); };
  check('N279 ⑤ · Head từ chối → panel Xử lý vi phạm của GVCN có lý do + người + ngày; gửi lại → hết; từ chối lần hai → lý do mới', thu(() => {
    const x = deXuat();
    assert(!panel(x.sid).hang.tuChoi, 'chờ duyệt: chưa có từ chối');
    yc.tuChoiYeuCau(QL, x.the, LY_DO);
    const t = panel(x.sid).hang.tuChoi;
    assert(t?.id === x.mid && t.lyDo === LY_DO && t.nguoi === one('SELECT full_name t FROM users WHERE id = ?', QL.userId).t && !!t.luc && todayInBusinessTz(new Date(t.luc)) === TODAY, JSON.stringify(t));   // luc là giờ UTC (giao diện đổi sang giờ VN); so slice(0, 10) đỏ khi chạy 0h–7h
    const n2 = xu.deXuat(gvcn, x.sid, { kind: 'wl_3', violationIds: [x.vp], note: 'Gửi lại, đã thêm biên bản' });
    attachments.addLink(gvcn, { ownerType: 'discipline_measure', ownerId: n2.id, url: 'https://example.com/bang-chung-2', displayName: 'Biên bản 2' });
    xu.guiDeXuat(gvcn, n2.id);
    assert(!panel(x.sid).hang.tuChoi, `gửi lại còn dòng: ${JSON.stringify(panel(x.sid).hang.tuChoi)}`);
    xoaNho();
    yc.tuChoiYeuCau(QL, one(`SELECT id FROM yeu_cau_duyet WHERE loai = 'y_thuc' AND doi_tuong_id = ? ORDER BY id DESC`, n2.id).id, 'Lần hai vẫn thiếu chữ ký phụ huynh');
    assert(panel(x.sid).hang.tuChoi?.lyDo === 'Lần hai vẫn thiếu chữ ký phụ huynh', JSON.stringify(panel(x.sid).hang.tuChoi));
  }));
  check('N279 ⑤ · Head huỷ quyết định từ chối → dòng từ chối mất', thu(() => {
    const x = deXuat();
    yc.tuChoiYeuCau(QL, x.the, LY_DO);
    xoaNho(); yc.huyQuyetDinh(QL, x.the);
    assert(!panel(x.sid).hang.tuChoi && panel(x.sid).deXuat?.id === x.mid, JSON.stringify(panel(x.sid).hang.tuChoi));
  }));
  // ------------------------------------------------------------------ sau lượt "người dùng bấm thử" 20/12
  const docHetTin = (u: number, moc: number) => conn.prepare('UPDATE notifications SET read_at = ? WHERE user_id = ? AND id > ?').run(TODAY, u, moc);
  const chuaDoc = (u: number, moc: number) => tinMoi(u, moc).filter((r) => !r.read_at);
  for (const daDoc of [false, true]) {
    check(`N279 ④ · Head huỷ duyệt, TVV ${daDoc ? 'ĐÃ đọc tin "Việc mới" → đúng một tin "Head huỷ quyết định"; duyệt lại → chỉ còn tin việc mới' : 'CHƯA đọc tin "Việc mới" → gỡ im lặng'}`, thu(() => {
      const x = deXuat(), moc = mocTin();
      yc.duyetYeuCau(QL, x.the);
      assert(tinMoi(x.tvv, moc).length === 1 && /^Việc mới/.test(tinMoi(x.tvv, moc)[0].title), `duyệt: ${chu(tinMoi(x.tvv, moc))}`);
      if (daDoc) docHetTin(x.tvv, moc);
      yc.huyQuyetDinh(QL, x.the);
      const t = chuaDoc(x.tvv, moc);
      assert(daDoc ? t.length === 1 && /^Head huỷ quyết định/.test(t[0].title) : !t.length, `huỷ: ${chu(t)}`);
      yc.duyetYeuCau(QL, x.the);
      const l = chuaDoc(x.tvv, moc);
      assert(l.length === 1 && /^Việc mới/.test(l[0].title), `duyệt lại: ${chu(l)}`);
    }));
  }
  check('N279 ⑦ · TVV đã đọc tin "Việc mới": Huỷ → Hoàn tác thu tin huỷ, tin cũ về như trước', thu(() => {
    const x = deXuat(), moc = mocTin();
    boHuyY(x.the, () => { yc.duyetYeuCau(QL, x.the); docHetTin(x.tvv, moc); }, 'TVV đã đọc');
  }));
  check('N279 ④ · GVCN đã đọc, Head huỷ rồi duyệt lại khi tin huỷ chưa đọc → GVCN còn đúng một tin chưa đọc', thu(() => {
    const x = deXuat(), moc = mocTin();
    yc.duyetYeuCau(QL, x.the); docHetTin(gvcn.userId, moc);
    yc.huyQuyetDinh(QL, x.the); yc.duyetYeuCau(QL, x.the);
    const t = chuaDoc(gvcn.userId, moc);
    assert(t.length === 1 && t[0].dedup_key === `yt-da-duyet:${x.mid}`, chu(t));
  }));
  for (const [ten, dong] of [['TVV rút', (x: any, id: number) => tl.rutTraLai(loadPrincipal(x.tvv), id)],
    ['TVV đã báo PH', (x: any) => bp.ghiKetQuaBaoPh(loadPrincipal(x.tvv), { viecIds: [x.viec], ketQua: 'da_bao', ghiChu: 'Đã gọi PH, PH đồng ý nhắc HV' }, { traVe: false })]] as const) {
    for (const daDoc of [false, true]) {
      check(`N279 ④ · Trả lại rồi ${ten}, GVCN ${daDoc ? 'đã đọc tin trả lại → một tin kết thúc' : 'chưa đọc → tin trả lại gỡ, không thêm tin kết thúc'}`, thu(() => {
        const x = vpDuyet('wl_3'), moc = mocTin();
        const id = tra(x.tvv, x.mid);
        assert(tinMoi(gvcn.userId, moc).length === 1, `trả lại: ${chu(tinMoi(gvcn.userId, moc))}`);
        if (daDoc) docHetTin(gvcn.userId, moc);
        xoaNho(); dong(x, id);
        const t = chuaDoc(gvcn.userId, moc).filter((r) => /tra-lai|tra_lai/.test(r.dedup_key));
        assert(t.length === (daDoc ? 1 : 0), chu(t));
      }));
    }
  }
  check('N279 ④ · TVV báo PH xong, mở lại rồi xong lại khi tin chưa đọc → mỗi người một tin "Có kết quả"', thu(() => {
    const x = vpDuyet('wl_3'), moc = mocTin(), p = loadPrincipal(x.tvv);
    const xong = () => { xoaNho(); bp.ghiKetQuaBaoPh(p, { viecIds: [x.viec], ketQua: 'da_bao', ghiChu: 'Đã gọi PH, PH đồng ý nhắc HV' }, { traVe: false }); xoaNho(); };
    const kq = () => all(`SELECT user_id u, COUNT(*) n FROM notifications WHERE id > ? AND read_at IS NULL AND (dedup_key LIKE 'gv:bao_ph:%:ket_qua:%' OR dedup_key LIKE 'bao-ph-vp:%') GROUP BY user_id`, moc);
    xong();
    const dau = kq();
    assert(dau.length >= 3 && dau.every((r) => r.n === 1), JSON.stringify(dau));
    bp.moLaiBaoPh(p, x.viec, { traVe: false });
    assert(!kq().length, `mở lại còn ${JSON.stringify(kq())}`);
    xong();
    assert(JSON.stringify(kq()) === JSON.stringify(dau), JSON.stringify(kq()));
  }));
  check('N279 ⑤ · Bị từ chối, GVCN gửi lại → "Yêu cầu của tôi" không còn đếm lần bị từ chối cũ', thu(() => {
    const truoc = yc.demYeuCau(gvcn).cuaToiTuChoi, x = deXuat();
    yc.tuChoiYeuCau(QL, x.the, 'Chưa đủ bằng chứng để lên WL3'); xoaNho();
    assert(yc.demYeuCau(gvcn).cuaToiTuChoi === truoc + 1, 'bị từ chối: +1');
    const n2 = xu.deXuat(gvcn, x.sid, { kind: 'wl_3', violationIds: [x.vp], note: 'Gửi lại, đã thêm biên bản' });
    attachments.addLink(gvcn, { ownerType: 'discipline_measure', ownerId: n2.id, url: 'https://example.com/bang-chung-2', displayName: 'Biên bản 2' });
    xu.guiDeXuat(gvcn, n2.id); xoaNho();
    assert(yc.demYeuCau(gvcn).cuaToiTuChoi === truoc, `gửi lại: ${yc.demYeuCau(gvcn).cuaToiTuChoi} ≠ ${truoc}`);
  }));
  check('N279 ⑥ · TVV báo PH khi đang chờ GVCN sửa → tuyến ghi "TVV đã báo PH", không "Đã gửi lại"', thu(() => {
    const x = vpDuyet('wl_3'), id = tra(x.tvv, x.mid);
    bp.ghiKetQuaBaoPh(loadPrincipal(x.tvv), { viecIds: [x.viec], ketQua: 'da_bao', ghiChu: 'Đã gọi PH, PH đồng ý nhắc HV' }, { traVe: false }); xoaNho();
    const b = tuyen.dungTuyen(QL, tuyen.khoaCuaViec('tra_lai', id)).buoc.find((y: any) => y.khoa === `tl${id}` || y.viec?.id === id);
    assert(b?.chiTiet === 'TVV đã báo PH', JSON.stringify(b));
  }));
  check('N279 ③ · Nhãn người theo dõi: Lead TVV không bị ghi là CX', thu(() => {
    const x = vpDuyet('meeting_cx');
    const cn = one('SELECT branch_id b FROM students WHERE id = ?', x.sid).b;
    const u = P.subjectTeacher.userId;
    conn.prepare('DELETE FROM user_roles WHERE user_id = ?').run(u);
    conn.prepare(`INSERT INTO user_roles (user_id, role_id, branch_id, status, created_at) SELECT ?, id, ?, 'active', ? FROM roles WHERE key = 'lead_consultant'`).run(u, cn, TODAY);
    conn.prepare(`INSERT OR REPLACE INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) VALUES ('bao_ph', ?, ?, 'cx', NULL, ?)`).run(x.viec, u, TODAY);
    xoaNho();
    const d = gv.xemGiaoViec(P.admin, 'bao_ph', x.viec).theoDoi.find((y: any) => y.id === u);
    assert(d?.vai === 'lead_tvv', JSON.stringify(d));
  }));
}
