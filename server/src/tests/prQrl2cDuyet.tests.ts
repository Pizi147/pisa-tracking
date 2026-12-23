/**
 * Q-RL2c (Duyet) — Huỷ quyết định ở Chờ duyệt cho loại đảo bằng bản ghi (`dao` ở loaiYeuCau.ts): Đề xuất sửa Target / lộ trình, Không cần theo dõi,
 * Ý thức (Duyệt + Từ chối), Từ chối Đề xuất chuyển lớp. Mỗi loại: quyết → huỷ → mọi bảng nghiệp vụ y hệt; đã đổi sau → 409 không đổi gì;
 * QL ngoài phạm vi 403; huỷ lần hai 409; Dời lịch Test (lich_thi) vẫn không huỷ được. Mọi phép chạy trong giao dịch cuộn lại.
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrQrl2cDuyetTests(t: YThucTestKit) {
  const { check, assert, conn, TODAY, P, addDays, classId } = t;
  const yc: any = await import('../duyet/yeuCau.ts');
  const dxs: any = await import('../duyet/deXuatSua.ts');
  const intake: any = await import('../classes/intake.ts');
  const sosAuto: any = await import('../cases/sosAuto.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const att: any = await import('../platform/attachments.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { voiXacNhan } = await import('../platform/nguCanhRequest.ts');
  console.log('\nQ-RL2c DUYET · Huỷ quyết định (đảo bằng bản ghi)');

  const hang = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const thu = (fn: () => void) => { conn.exec('BEGIN IMMEDIATE'); try { fn(); } finally { conn.exec('ROLLBACK'); } };
  const maLoi = (fn: () => unknown): number | string => { try { fn(); return 'không ném'; } catch (e: any) { return e?.status ?? String(e?.message ?? e); } };
  const chuLoi = (fn: () => unknown): string => { try { fn(); return ''; } catch (e: any) { return String(e?.message ?? e); } };

  /**
   * Ảnh mọi bảng nghiệp vụ (bỏ nhật ký / chuông / bản ghi đảo / thùng rác / cấu hình — chỉ ghi thêm). Thẻ Báo QL (`bao_len_*`) do quét-khi-đọc tự tạo / đóng
   * theo trạng thái sống, không phải quyết định — không so; quét chạy trước mỗi ảnh để dữ liệu của phép kiểm khác không lọt vào.
   */
  const BO = new Set(['audit_logs', 'notifications', 'ghi_dao', 'thung_rac', 'demo_config', 'sqlite_sequence']);
  const anh = () => Object.fromEntries((hang(`SELECT name FROM sqlite_master WHERE type = 'table'`) as any[])
    .filter((x) => !BO.has(x.name)).map((x) => [x.name, JSON.stringify(hang(`SELECT * FROM ${x.name}${x.name === 'yeu_cau_duyet' ? ` WHERE loai NOT LIKE 'bao_len%'` : ''}`)
      .map((r) => JSON.stringify(r)).sort())]));
  const lech = (a: Record<string, string>, b: Record<string, string>) => Object.keys(a).filter((k) => a[k] !== b[k]);
  const QL = P.mbManager;
  const QL_KHAC = P.cpManager;   // QL chi nhánh khác — ngoài phạm vi thẻ MB
  const gvcn = P.coreTeacher;
  const daXuLy = (id: number) => yc.hopChoDuyet(QL, { xem: 'da-xu-ly' }).the.find((x: any) => x.id === id);

  let seq = 0;
  const moiEm = (): number => {
    seq += 1;
    const ten = `QRL2C-D ${seq} ${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: classId('MB FT 101'), rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `qrl2c-d-${ten}` } as any);
    return mot('SELECT id FROM students WHERE full_name = ?', ten).id as number;
  };

  /** Chung cho mọi loại: quyết (trả cờ coTheHuy) → ảnh khớp sau huỷ; huỷ lần hai 409; QL ngoài phạm vi 403. */
  const quyetRoiHuy = (id: number, quyet: () => any, ten: string) => {
    yc.quetYeuCau();
    const truoc = anh();
    const kq = quyet();
    assert(kq.coTheHuy === true, `${ten}: cờ coTheHuy sau quyết định`);
    assert(daXuLy(id)?.coTheHuy === true, `${ten}: Đã xử lý hiện Huỷ quyết định`);
    assert(maLoi(() => yc.huyQuyetDinh(QL_KHAC, id)) === 403, `${ten}: QL ngoài phạm vi 403`);
    /* N279 ⑦: Huỷ → Hoàn tác = y như lúc vừa quyết, rồi Huỷ lại được (mọi loại thẻ ở tệp này). */
    const daQuyet = anh();
    yc.huyQuyetDinh(QL, id);
    yc.boHuyQuyetDinh(QL, id);
    const lq = lech(daQuyet, anh());
    assert(!lq.length, `${ten}: Hoàn tác Huỷ lệch: ${lq.join(', ')}`);
    yc.huyQuyetDinh(QL, id);
    /* N334 (PTA 23/12): thẻ Head huỷ quyết định mang dấu "Head đã huỷ" để web không tự duyệt lại — khác duy nhất so với trước. Ý thức tự chốt đường riêng: không dấu. */
    const dau = mot('SELECT loi_tu_duyet l FROM yeu_cau_duyet WHERE id = ?', id).l;
    assert(dau === (ten.startsWith('YT') ? null : 'Head đã huỷ'), `${ten}: dấu Head đã huỷ: ${dau}`);
    const boDau = (a: Record<string, string>) => ({ ...a, yeu_cau_duyet: a.yeu_cau_duyet.replaceAll('\\"loi_tu_duyet\\":\\"Head đã huỷ\\"', '\\"loi_tu_duyet\\":null') });
    const l = lech(boDau(truoc), boDau(anh()));
    assert(!l.length, `${ten}: bảng lệch sau huỷ: ${l.join(', ')}`);
    assert(mot('SELECT trang_thai FROM yeu_cau_duyet WHERE id = ?', id).trang_thai === 'cho', `${ten}: thẻ về chờ`);
    assert(maLoi(() => yc.huyQuyetDinh(QL, id)) === 409, `${ten}: huỷ lần hai 409`);
  };
  /** Đã đổi sau quyết định → bấm Huỷ 409, không đảo gì. (Danh sách Đã xử lý chỉ đọc MỘT câu — còn bản ghi đảo — vì trần câu SQL PR-TD; so từng
   *  dòng nguồn lúc bấm. Toast Hoàn tác ngay sau quyết định vẫn so kỹ.) */
  const doiSauThi409 = (id: number, doi: () => void, ten: string) => {
    doi();
    const truoc = anh();
    assert(maLoi(() => yc.huyQuyetDinh(QL, id)) === 409, `${ten}: đã đổi sau → 409`);
    assert(!lech(truoc, anh()).length, `${ten}: 409 không đổi gì`);
  };

  // ------------------------------------------------------------------ Đề xuất sửa Target / lộ trình
  check('QRL2cD-1 · Đề xuất sửa Target: Duyệt (Target, lượt Mock, bản ghi đổi Target, Hành trình) → Huỷ: mọi bảng y hệt; quyết lại được', () => thu(() => {
    const sid = moiEm();
    const { id } = dxs.guiDeXuatSua(gvcn, sid, { truong: 'target', moi: 7.5, lyDo: 'PH muốn mục tiêu cao hơn' });
    quyetRoiHuy(id, () => yc.duyetYeuCau(QL, id), 'Target duyệt');
    yc.duyetYeuCau(QL, id);
    assert(mot(`SELECT target_score FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid).target_score === 7.5, 'quyết lại sau huỷ');
    doiSauThi409(id, () => conn.prepare(`UPDATE learning_cycles SET note = 'sửa sau' WHERE student_id = ? AND status = 'active'`).run(sid), 'Target');
  }));
  check('QRL2cD-2 · Đề xuất sửa lộ trình Duyệt + Đề xuất sửa (khác) Từ chối → Huỷ: y hệt', () => thu(() => {
    const sid = moiEm();
    const lt = mot(`SELECT code FROM routes WHERE code != (SELECT COALESCE(route, '') FROM learning_cycles WHERE student_id = ? AND status = 'active') AND status = 'active' LIMIT 1`, sid)?.code;
    if (lt) {
      const { id } = dxs.guiDeXuatSua(gvcn, sid, { truong: 'lo-trinh', moi: lt, lyDo: 'Đổi lộ trình theo kết quả MT' });
      quyetRoiHuy(id, () => yc.duyetYeuCau(QL, id), 'lộ trình duyệt');
    }
    const { id: id2 } = dxs.guiDeXuatSua(gvcn, sid, { truong: 'khac', moi: 'Sửa ngày sinh', lyDo: 'Nhập sai' });
    quyetRoiHuy(id2, () => yc.tuChoiYeuCau(QL, id2, 'Cần giấy tờ'), 'sửa khác từ chối');
  }));

  // ------------------------------------------------------------------ Không cần theo dõi
  const theKtd = (): any => {
    for (const c of hang(`SELECT sc.id, sc.owner_user_id FROM sos_cases sc JOIN students s ON s.id = sc.student_id WHERE sc.status != 'done' AND sc.owner_user_id IS NOT NULL
        AND s.branch_id = (SELECT id FROM branches WHERE code = 'MB') ORDER BY sc.id`)) {
      const co = mot(`SELECT * FROM yeu_cau_duyet WHERE loai = 'khong_theo_doi' AND doi_tuong_id = ? AND trang_thai = 'cho'`, c.id);
      if (co) return co;
      try { sosAuto.guiKhongTheoDoi(loadPrincipal(c.owner_user_id), c.id, { reasonCode: 'single_incident' }); } catch { continue; }
      return mot(`SELECT * FROM yeu_cau_duyet WHERE loai = 'khong_theo_doi' AND doi_tuong_id = ? AND trang_thai = 'cho'`, c.id);
    }
    return null;
  };
  check('QRL2cD-3 · Không cần theo dõi Duyệt (Case đóng, PA huỷ, mốc, lịch sử, Hành trình, Trao đổi với PH) → Huỷ: y hệt; Case đổi sau → 409', () => thu(() => {
    const the = theKtd();
    assert(the, 'không dựng được thẻ Không cần theo dõi');
    quyetRoiHuy(the.id, () => yc.duyetYeuCau(QL, the.id), 'KTD duyệt');
    yc.duyetYeuCau(QL, the.id);
    assert(mot('SELECT status FROM sos_cases WHERE id = ?', the.doi_tuong_id).status === 'done', 'duyệt lại đóng Case');
    doiSauThi409(the.id, () => conn.prepare(`UPDATE sos_cases SET outcome_note = 'sửa sau' WHERE id = ?`).run(the.doi_tuong_id), 'KTD');
  }));
  check('QRL2cD-4 · Không cần theo dõi Từ chối (hạn mới, mốc) → Huỷ: y hệt', () => thu(() => {
    const the = theKtd();
    assert(the, 'không dựng được thẻ Không cần theo dõi');
    quyetRoiHuy(the.id, () => yc.tuChoiYeuCau(QL, the.id, 'HV cần theo dõi thêm'), 'KTD từ chối');
  }));

  // ------------------------------------------------------------------ Ý thức
  const guiWl3 = (): { measureId: number; id: number } => {
    const sid = moiEm();
    const ids = [1, 2, 3].map((i) => viol.recordViolation(P.subjectTeacher, { studentId: sid, category: 'homework', ten: `Vi phạm QRL2c ${i}`, occurredOn: addDays(TODAY, -i) }).violation.id);
    const nhap = xu.deXuat(gvcn, sid, { kind: 'wl_3', violationIds: ids, note: 'HV vi phạm nhiều lần, cần Head quyết' });
    att.addLink(gvcn, { ownerType: 'discipline_measure', ownerId: nhap.id, url: 'https://example.com/bang-chung', displayName: 'Biên bản' });
    xu.guiDeXuat(gvcn, nhap.id);
    return { measureId: nhap.id, id: mot(`SELECT id FROM yeu_cau_duyet WHERE loai = 'y_thuc' AND doi_tuong_id = ? AND trang_thai = 'cho'`, nhap.id).id };
  };
  check('QRL2cD-5 · Ý thức Duyệt (lần xử lý → đã duyệt) → Huỷ: y hệt; lần xử lý đổi sau → 409', () => thu(() => {
    const { measureId, id } = guiWl3();
    quyetRoiHuy(id, () => yc.duyetYeuCau(QL, id), 'YT duyệt');
    yc.duyetYeuCau(QL, id);
    doiSauThi409(id, () => conn.prepare(`UPDATE discipline_measures SET note = 'sửa sau' WHERE id = ?`).run(measureId), 'YT duyệt');
  }));
  check('QRL2cD-6 · Ý thức Từ chối (lần xử lý, việc Trao đổi với PH, hạn chốt vi phạm) → Huỷ: y hệt, thẻ về chờ', () => thu(() => {
    const { id } = guiWl3();
    quyetRoiHuy(id, () => yc.tuChoiYeuCau(QL, id, 'Chưa đủ căn cứ'), 'YT từ chối');
  }));

  // ------------------------------------------------------------------ Từ chối loại khác + lich_thi
  check('QRL2cD-7 · Từ chối Đề xuất chuyển lớp → Huỷ: y hệt; Duyệt chuyển lớp không qua đường này (huỷ lệnh riêng)', () => thu(() => {
    const sid = moiEm();
    const { id } = lenh.guiDeXuatChuyenLop(gvcn, sid, { lyDo: 'HV theo không kịp lớp' });
    quyetRoiHuy(id, () => yc.tuChoiYeuCau(QL, id, 'Chờ thêm một MT'), 'chuyển lớp từ chối');
  }));
  /* RKC-3c (PTA 07/11): Dời lịch Test (lich_thi) huỷ được bằng đường đảo riêng — kỹ năng về vắng chờ dời ở tuần cũ, đề nghị về chờ. */
  const theDoi = (): any => mot(`SELECT y.id, y.doi_tuong_id rid FROM yeu_cau_duyet y JOIN skill_move_requests r ON r.id = y.doi_tuong_id
      WHERE y.loai = 'lich_thi' AND y.trang_thai = 'cho' AND r.status = 'pending' ORDER BY y.id LIMIT 1`);
  const dongKn = (rid: number) => mot(`SELECT k.sit_status, k.planned_period_id, k.absence_move_count FROM attempt_skills k JOIN skill_move_requests r
      ON r.attempt_id = k.attempt_id AND r.skill = k.skill WHERE r.id = ?`, rid);
  check('QRL2cD-8 · Dời lịch Test (lich_thi) Duyệt / Từ chối → Huỷ quyết định: đề nghị về chờ, kỹ năng vắng ở tuần cũ; có điểm sau → 400 chỉ đường', () => thu(() => {
    const t = theDoi();
    assert(t, 'seed không có thẻ Dời lịch đang chờ');
    const r = mot('SELECT * FROM skill_move_requests WHERE id = ?', t.rid);
    yc.duyetYeuCau(P.admin, t.id);
    assert(mot('SELECT status FROM skill_move_requests WHERE id = ?', t.rid).status === 'approved', 'đã duyệt');
    assert(daXuLy(t.id) === undefined || daXuLy(t.id).coTheHuy === true, 'Đã xử lý hiện Huỷ quyết định');
    yc.huyQuyetDinh(P.admin, t.id);
    assert(mot('SELECT trang_thai FROM yeu_cau_duyet WHERE id = ?', t.id).trang_thai === 'cho', 'thẻ về chờ');
    const r2 = mot('SELECT * FROM skill_move_requests WHERE id = ?', t.rid);
    assert(r2.status === 'pending' && r2.decided_by === null && r2.decide_by >= r.decide_by, `đề nghị về chờ: ${r2.status}`);
    const k = dongKn(t.rid);
    assert(k.sit_status === 'absent' && k.planned_period_id === r.from_period_id && k.absence_move_count === Math.max(0, r.move_no - 1), `kỹ năng về vắng: ${JSON.stringify(k)}`);
    yc.tuChoiYeuCau(P.admin, t.id, 'Không còn tuần phù hợp');
    assert(mot('SELECT status FROM skill_move_requests WHERE id = ?', t.rid).status === 'declined', 'đã từ chối');
    yc.huyQuyetDinh(P.admin, t.id);
    const k2 = dongKn(t.rid);
    assert(mot('SELECT status, cancelled_part FROM skill_move_requests WHERE id = ?', t.rid).cancelled_part === 0 && k2.sit_status === 'absent', 'từ chối → huỷ: phần thi mở lại');
    yc.duyetYeuCau(P.admin, t.id);
    const o = r.skill === 'writing' ? 'writing1' : r.skill;
    if (!mot('SELECT 1 FROM assessment_scores WHERE attempt_id = ? AND skill = ?', r.attempt_id, o)) conn.prepare('INSERT INTO assessment_scores (attempt_id, skill) VALUES (?, ?)').run(r.attempt_id, o);
    conn.prepare('UPDATE assessment_scores SET raw_score = 5 WHERE attempt_id = ? AND skill = ?').run(r.attempt_id, o);
    assert(/đã có điểm sau quyết định/.test(chuLoi(() => yc.huyQuyetDinh(P.admin, t.id))), 'đã có điểm → chỉ đường ô điểm');
  }));
  /* RKC-3c: loại đảo bằng bản ghi mà dữ liệu đã đổi sau / quyết định cũ không có bản ghi → hỏi rồi ĐI THẲNG (không 409 cứng). */
  check('QRL2cD-8b · Đề xuất sửa Target Duyệt → Target đổi tiếp sau (hoặc không có bản ghi đảo) → Huỷ hỏi → trả Target trước đề xuất, thẻ về chờ', () => thu(() => {
    const sid = moiEm();
    const goc = mot(`SELECT target_score FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid).target_score;
    const { id } = dxs.guiDeXuatSua(gvcn, sid, { truong: 'target', moi: 7.5, lyDo: 'PH muốn mục tiêu cao hơn' });
    yc.duyetYeuCau(QL, id);
    conn.prepare(`UPDATE learning_cycles SET note = 'sửa sau' WHERE student_id = ? AND status = 'active'`).run(sid);
    const e = (() => { try { yc.huyQuyetDinh(QL, id); return null; } catch (x: any) { return x; } })();
    assert(e?.status === 409 && e.details?.canXacNhan, `đã đổi sau → hỏi: ${e?.status} ${e?.message}`);
    voiXacNhan(() => yc.huyQuyetDinh(QL, id));
    assert(mot(`SELECT target_score FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid).target_score === goc, 'Target về trước đề xuất');
    assert(mot('SELECT trang_thai FROM yeu_cau_duyet WHERE id = ?', id).trang_thai === 'cho', 'thẻ về chờ');
    yc.duyetYeuCau(QL, id);
    conn.prepare(`DELETE FROM ghi_dao WHERE loai = 'quyet_dinh' AND doi_tuong_id = ?`).run(id);
    voiXacNhan(() => yc.huyQuyetDinh(QL, id));
    assert(mot(`SELECT target_score FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid).target_score === goc, 'không bản ghi đảo: vẫn trả được');
  }));
  check('QRL2cD-8c · Không cần theo dõi Duyệt → Case đổi sau → Huỷ hỏi → Case mở lại, PA dừng vì KTD về trạng thái lúc duyệt', () => thu(() => {
    const the = theKtd();
    assert(the, 'không dựng được thẻ Không cần theo dõi');
    const pa = hang(`SELECT id, status FROM case_interventions WHERE case_id = ? AND status IN ('planned', 'started') ORDER BY id`, the.doi_tuong_id);
    yc.duyetYeuCau(QL, the.id);
    conn.prepare(`UPDATE sos_cases SET outcome_note = 'sửa sau' WHERE id = ?`).run(the.doi_tuong_id);
    voiXacNhan(() => yc.huyQuyetDinh(QL, the.id));
    assert(mot('SELECT status FROM sos_cases WHERE id = ?', the.doi_tuong_id).status !== 'done', 'Case mở lại');
    for (const r of pa) assert(mot('SELECT status FROM case_interventions WHERE id = ?', r.id).status === r.status, `PA ${r.id} về ${r.status}`);
    assert(mot('SELECT trang_thai FROM yeu_cau_duyet WHERE id = ?', the.id).trang_thai === 'cho', 'thẻ về chờ');
  }));

  // ------------------------------------------------------------------ rà sâu PTA: việc làm SAU quyết định ở dòng ngoài ảnh chụp → chặn (`dao.chan`)
  check('QRL2cD-9 · Ý thức Từ chối M1 → GVCN gửi M2 cho đúng các vi phạm đó → Huỷ 409 (không hai lần xử lý sống); vi phạm KHÁC của HV đổi sau không chặn', () => thu(() => {
    const { measureId, id } = guiWl3();
    const sid = mot('SELECT student_id FROM discipline_measures WHERE id = ?', measureId).student_id as number;
    const khac = viol.recordViolation(P.subjectTeacher, { studentId: sid, category: 'homework', ten: 'Vi phạm ngoài đề xuất', occurredOn: addDays(TODAY, -5) }).violation.id;
    yc.tuChoiYeuCau(QL, id, 'Chưa đủ căn cứ');
    conn.prepare(`UPDATE violations SET ten = 'Vi phạm ngoài đề xuất (sửa)' WHERE id = ?`).run(khac);
    yc.huyQuyetDinh(QL, id);   // chỉ chụp vi phạm của đề xuất → vi phạm khác đổi không chặn
    yc.tuChoiYeuCau(QL, id, 'Chưa đủ căn cứ');
    const ids = hang('SELECT violation_id FROM measure_violations WHERE measure_id = ?', measureId).map((r) => r.violation_id);
    const m2 = xu.deXuat(gvcn, sid, { kind: 'wl_3', violationIds: ids, note: 'Gửi lại với bằng chứng mới' });
    att.addLink(gvcn, { ownerType: 'discipline_measure', ownerId: m2.id, url: 'https://example.com/bang-chung-2', displayName: 'Biên bản 2' });
    xu.guiDeXuat(gvcn, m2.id);
    const truoc = anh();
    const e = (() => { try { yc.huyQuyetDinh(QL, id); return null; } catch (x: any) { return x; } })();
    assert(e?.status === 409 && /lần xử lý khác/.test(e.message), `M2 sống → 409: ${e?.status} ${e?.message}`);
    assert(!lech(truoc, anh()).length && mot('SELECT status FROM discipline_measures WHERE id = ?', measureId).status === 'tu_choi', '409 không đổi gì');
  }));
  check('QRL2cD-10 · Không cần theo dõi Duyệt khi PA của Case có thẻ Xin ý kiến đang chờ → không có Hoàn tác; quét đóng thẻ → Huỷ 409 (PA không kẹt chờ duyệt không thẻ)', () => thu(() => {
    const the = theKtd();
    assert(the, 'không dựng được thẻ Không cần theo dõi');
    /* Dựng thẳng trạng thái PTA nêu: PA còn sống của Case có thẻ Xin ý kiến đang chờ (đường giao diện bị chặn lúc thẻ Không cần theo dõi chờ). */
    const iv = mot(`SELECT id FROM case_interventions WHERE case_id = ? AND status IN ('planned', 'started') ORDER BY id LIMIT 1`, the.doi_tuong_id);
    assert(iv, 'Case không có PA còn sống');
    const paId = yc.taoYeuCau(conn, { loai: 'xin_y_kien', doiTuongLoai: 'intervention', doiTuongId: iv.id, hocVienId: the.hoc_vien_id, nguoiXin: the.nguoi_xin, lyDo: 'HV có nên đổi PA?' });
    assert(paId, 'không tạo được thẻ Xin ý kiến');
    const pa = { id: paId };
    const kq = yc.duyetYeuCau(QL, the.id);
    assert(kq.coTheHuy === false, 'thẻ Xin ý kiến sắp tự đóng → không hiện Hoàn tác');
    yc.quetYeuCau();
    assert(mot('SELECT trang_thai FROM yeu_cau_duyet WHERE id = ?', pa.id).trang_thai === 'tu_dong', 'quét đóng thẻ Xin ý kiến');
    const truoc = anh();
    const e = (() => { try { yc.huyQuyetDinh(QL, the.id); return null; } catch (x: any) { return x; } })();
    assert(e?.status === 409 && /tự đóng khi Case đóng/.test(e.message), `${e?.status} ${e?.message}`);
    assert(!lech(truoc, anh()).length, '409 không đổi gì');
  }));
  check('QRL2cD-11 · Duyệt sửa Target → nhập điểm một kỹ năng lượt Mock (chưa có điểm lúc duyệt) → Huỷ hỏi (RKC-3c) → Target về cũ; lượt có điểm giữ Target lúc làm bài', () => thu(() => {
    const sid = moiEm();
    const { id } = dxs.guiDeXuatSua(gvcn, sid, { truong: 'target', moi: 7.5, lyDo: 'PH muốn mục tiêu cao hơn' });
    yc.duyetYeuCau(QL, id);
    const luot = mot(`SELECT a.id FROM assessment_attempts a JOIN learning_cycles c ON c.id = a.cycle_id
      WHERE c.student_id = ? AND c.status = 'active' AND a.kind = 'mock' AND a.target_at_attempt = 7.5 ORDER BY a.id LIMIT 1`, sid);
    assert(luot, 'HV không có lượt Mock nhận Target mới');
    conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill, band) VALUES (?, 'listening', 6)`).run(luot.id);
    const truoc = anh();
    const e = (() => { try { yc.huyQuyetDinh(QL, id); return null; } catch (x: any) { return x; } })();
    assert(e?.status === 409 && e.details?.canXacNhan, `hỏi: ${e?.status} ${e?.message}`);
    assert(!lech(truoc, anh()).length, 'hỏi: chưa đổi gì');
    voiXacNhan(() => yc.huyQuyetDinh(QL, id));
    assert(mot('SELECT target_at_attempt FROM assessment_attempts WHERE id = ?', luot.id).target_at_attempt === 7.5, 'lượt có điểm giữ Target lúc làm bài');
    assert(mot(`SELECT target_score FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid).target_score !== 7.5, 'Target về trước đề xuất');
  }));
  check('QRL2cD-12 · Hàng loạt không tính cờ Hoàn tác từng thẻ (trần câu SQL) — một thẻ vẫn tính', () => thu(() => {
    const a = lenh.guiDeXuatChuyenLop(gvcn, moiEm(), { lyDo: 'HV theo không kịp lớp' }).id;
    const b = lenh.guiDeXuatChuyenLop(gvcn, moiEm(), { lyDo: 'HV theo không kịp lớp' }).id;
    assert(yc.tuChoiYeuCau(QL, a, 'Chờ thêm một MT', { boCo: true }).coTheHuy === undefined, 'lô: không tính');
    assert(yc.tuChoiYeuCau(QL, b, 'Chờ thêm một MT').coTheHuy === true, 'một thẻ: tính');
  }));
}
