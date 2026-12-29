/** PHÉP KIỂM ĐỢT 62, phần 62k · Số buổi chỉ ở Kết quả PA (N547 ① ②, `docs/superpowers/specs/2026-12-29-dot-62/ke-hoach.md`). Mỗi ca cuộn lại (`thu`). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { YThucTestKit } from './yThuc.tests.ts';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');

export async function runPrDot62kTests(t: YThucTestKit) {
  const { check, assert, conn, P, TODAY, addDays, classId } = t as any;
  console.log('\nĐợt 62k · Số buổi chỉ ở Kết quả PA');
  const d: any = await import('../../../shared/domain/index.ts');
  const cases: any = await import('../cases/cases.ts');
  const intake: any = await import('../classes/intake.ts');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const { tx }: any = await import('../db.ts');

  /** Mã web bỏ chú thích: chỉ soi cái người dùng thấy. */
  const web = (f: string) => fs.readFileSync(path.join(REPO, 'web/src', f), 'utf8').replace(/\r\n/g, '\n').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/ .*$/gm, '');
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const TRA_LAI = new Error('trả lại');
  const thu = (fn: () => void) => () => { xoaNho(); try { tx(() => { fn(); throw TRA_LAI; }); } catch (e) { if (e !== TRA_LAI) throw e; } finally { xoaNho(); } };
  const maLoi = (fn: () => unknown) => { try { fn(); return 0; } catch (e: any) { return e?.status ?? -1; } };
  const QL = P.mbManager;
  let so = 0;
  /** Case + PA `kind` đang chạy, tổng `tong` buổi (số cũ, ghi thẳng như dữ liệu trước N547). */
  const paChay = (kind: string, tong: number | null) => {
    so += 1;
    const sid = intake.commitIntake(P.admin, { classId: classId('MB FT 101'), rows: [{ fullName: `Thu D62k ${so}`, target: 6.5, dob: '2010-01-01', email: `dot62k.${so}@thu.vn` }], idempotencyKey: `dot62k-${so}` }).studentIds[0];
    const cid = cases.reportIssue(P.lrTeacher, { title: `D62k ${so}`, primaryCode: 'student.listening.technique', studentId: sid, topic: 'listening', summary: 'Case dựng cho phép kiểm 62k.', idempotencyKey: `d62k-case-${so}`, parallel: true }).id as number;
    cases.recordIntervention(QL, cid, { kind: 'self_study', description: 'Nghe chép Section 3 mỗi tuần', status: 'started', startedDate: addDays(TODAY, -21) });
    const id = one('SELECT id FROM case_interventions WHERE case_id = ? AND preset IS NOT 1 ORDER BY id DESC LIMIT 1', cid).id as number;
    conn.prepare('UPDATE case_interventions SET kind = ?, so_buoi = ? WHERE id = ?').run(kind, tong, id);
    xoaNho();
    return { cid, id };
  };
  const pa = (id: number) => one('SELECT * FROM case_interventions WHERE id = ?', id);
  const lan = (id: number) => one('SELECT * FROM case_followups WHERE intervention_id = ? ORDER BY id DESC LIMIT 1', id);
  const kq = (x: object = {}) => ({ decision: 'keep', outcome: 'partial', note: 'Làm đúng thêm ba câu so với tuần trước', observedOn: TODAY, ...x });
  const dong = { tutor: 'Tutor Ngoài', nhanXet: 'Chữa Section 3 điền bảng' };

  // ---------------------------------------------------------------- ① phương án
  check('D62k-1 · Form phương án, thẻ PA, cột Case: không ô Số buổi, không đếm buổi', () => {
    const fp = web('modules/cases/FormPa.tsx'), cp = web('modules/cases/CasePanel.tsx');
    assert(!/ố buổi|so-buoi/.test(fp), 'FormPa còn ô Số buổi');
    assert(!/ố buổi|setSua\('buoi'\)|coTongBuoi|daTongBuoi/.test(cp), 'thẻ PA còn Số buổi');
    assert(!/buổi/.test(web('modules/students/CotCaseHv.tsx')), 'cột Case ở hồ sơ còn "n/m buổi"');
    assert(!/buổi \{a\}/.test(web('modules/classes/BangDiemLopThuong.tsx')), 'bảng điểm lớp thường còn "buổi a / b"');
    for (const c of ['keep', 'adjust', 'replace', 'end', 'ask_manager', 'xin_ket_thuc']) assert(!/số buổi/.test(`${d.PLAN_DECISION_HINT[c]} ${d.PLAN_DECISION_NGHIA[c]}`), `câu giải thích "${c}" còn nói số buổi`);
  });

  check('D62k-2 · Sửa, Điều chỉnh, Xác nhận PA cũ đang có 6 buổi: thân gửi không kèm số buổi, số cũ còn nguyên', thu(() => {
    for (const kind of ['tutor', 'self_study', 'bo_tro', 'bo_tro_mien_phi']) {
      const { id } = paChay(kind, 6), goc = d.giaTriCuaPa({ kind, description: pa(id).description, soBuoi: 6 });
      const v = { ...goc, description: 'Nghe chép Section 4, chữa trên lớp' };
      const than = d.thanSuaPa(v, goc, { moi: '', cu: null });
      assert(!('soBuoi' in than), `${kind}: thân có soBuoi`);
      assert(d.loiFormPa(v, { goc, daDay: 9 }).length === 0, `${kind}: số cũ nhỏ hơn đã dạy không chặn sửa nội dung`);
      cases.suaPa(QL, id, than); xoaNho();
      bang([pa(id).so_buoi, pa(id).description], [6, v.description], `${kind} sau khi sửa`);
    }
    const { id } = paChay('tutor', 6);
    cases.updateResult(QL, id, kq({ decision: 'adjust', decisionNote: 'Đổi phần tập trung', adjust: { description: 'Nghe chép Section 4, chữa trên lớp' }, buoi: [dong] })); xoaNho();
    bang([pa(id).so_buoi, lan(id).so_buoi], [6, null], 'Điều chỉnh');
  }));

  check('D62k-3 · Form phương án đổi loại: số buổi ẩn của loại cũ không đi theo loại mới', () => {
    assert(/doiLoai = [^\n]*soBuoi: k === goc\?\.kind \? goc\.soBuoi : ''/.test(web('modules/cases/FormPa.tsx')), 'FormPa.doiLoai');
  });

  // ---------------------------------------------------------------- ② Kết quả
  check('D62k-4 · Form Kết quả: một ô "Số buổi", không "dự kiến", không dòng đếm, tên PA không ghi số buổi', () => {
    const s = web('modules/cases/CapNhatTuan.tsx');
    assert(!/dự kiến|duKien|DuKien|coTongBuoi|demSauKetQua|VachBuoi|Đã dạy|Đã học|sau khi lưu|\{soBuoi\} buổi|Số buổi kỳ này/.test(s), (s.match(/dự kiến|duKien|DuKien|coTongBuoi|demSauKetQua|VachBuoi|Đã dạy|Đã học|sau khi lưu|\{soBuoi\} buổi|Số buổi kỳ này/g) ?? []).join(', '));
    assert((s.match(/o\('so-buoi-tuan'\)/g) ?? []).length === 1, 'đúng một ô');
    bang(d.loiKetQuaTuan({ kind: 'bo_tro' }, '61', null).map((x: any) => x.nhan), ['Số buổi'], 'nhãn ô khi báo lỗi');
    assert(/nháp/.test(web('modules/congViec/PaDangChay.tsx')) && !/buoiDuKien/.test(web('modules/congViec/PaDangChay.tsx')), 'nhãn nháp không còn "a / b"');
  });

  check('D62k-5 · Kết quả: trống, 0, 3 lưu được; 61 → 400 (Tutor, Bổ trợ, Tự học có số cũ)', thu(() => {
    for (const [kind, tong] of [['tutor', null], ['tutor', 6], ['bo_tro', null], ['self_study', 6]] as const) {
      for (const n of [null, 0, 3]) {
        const { id } = paChay(kind, tong);
        cases.updateResult(QL, id, kq({ soBuoi: n, ...(kind === 'tutor' ? { buoi: n === 0 ? [] : [{ ...dong, soBuoi: n }] } : {}) })); xoaNho();
        bang([lan(id).so_buoi, lan(id).buoi_du_kien, pa(id).so_buoi], [n, null, tong], `${kind} ${tong} ghi ${n}`);
      }
      const { id } = paChay(kind, tong);
      bang([maLoi(() => cases.updateResult(QL, id, kq({ soBuoi: 61, ...(kind === 'tutor' ? { buoi: [dong] } : {}) }))), lan(id) ?? null], [400, null], `${kind} 61 buổi`);
    }
  }));

  check('D62k-6 · Lần ghi cũ "2 / 5": web không gửi dự kiến → sửa chữ, đổi lựa chọn đều giữ 5; Lịch sử vẫn đọc được', thu(() => {
    const { cid, id } = paChay('tutor', null);
    cases.updateResult(QL, id, kq({ soBuoi: 2, buoiDuKien: 5, buoi: [{ ...dong, soBuoi: 2 }] })); xoaNho();
    cases.suaKetQua(QL, lan(id).id, kq({ soBuoi: 2, buoi: [{ ...dong, nhanXet: 'Chữa Section 4 điền từ', soBuoi: 2 }] })); xoaNho();
    bang([lan(id).so_buoi, lan(id).buoi_du_kien], [2, 5], 'sửa chữ');
    cases.suaKetQua(QL, lan(id).id, kq({ outcome: 'improved', soBuoi: 3, buoi: [{ ...dong, soBuoi: 3 }] })); xoaNho();
    bang([lan(id).outcome, lan(id).so_buoi, lan(id).buoi_du_kien], ['improved', 3, 5], 'đổi lựa chọn');
    bang(cases.caseDetail(QL, cid).followups.filter((f: any) => f.interventionId === id).map((f: any) => d.abBuoi(f.soBuoi, f.buoiDuKien)), ['3\u00a0/\u00a05\u00a0buổi'], 'Lịch sử');
  }));

  check('D62k-7 · Bổ trợ miễn phí có tổng do hệ thống đặt: lần cuối vẫn theo số buổi đã ghi (web giữ phép so)', () => {
    assert(/pa\.kind === 'bo_tro_mien_phi' && !!pa\.batBuoc && !!pa\.soBuoi[\s\S]{0,120}\(pa\.daDay \?\? 0\) \+ Math\.max\(0, soBuoiTu\(tuan\) \?\? 0\) >= pa\.soBuoi/.test(web('modules/cases/CapNhatTuan.tsx')), 'lanCuoiTuNhien');
  });

  // ---------------------------------------------------------------- ③ Đánh giá band điểm lúc Chốt Case
  const KL = 'Bài tuần cuối đúng nhiều hơn hẳn đầu đợt', GV = P.lrTeacher;
  const { bangHienHanh }: any = await import('../platform/bangQuyDoi.ts');
  const { voiXacNhan }: any = await import('../platform/nguCanhRequest.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const O = (kieu: string, x: object) => ({ ...d.oDiemTrong(kieu), ...x });
  const band = (skill: string, score: number) => [{ skill, component: null, score, total: null }];
  const cau = (skill: string, score: number, total = 40) => [{ skill, component: null, score, total }];
  const tieuChi = (skill: string, v: (number | null)[]) => d.tieuChiCua(skill).flatMap((component: string, i: number) => (v[i] == null ? [] : [{ skill, component, score: v[i], total: null }]));
  /** Case mới của HV mới; `lop` lớp thường thì môn theo lớp. */
  const caseMoi = (topic: string, lop = 'MB FT 101') => {
    so += 1;
    const sid = intake.commitIntake(P.admin, { classId: classId(lop), rows: [{ fullName: `Thu D62k ${so}`, target: 6.5, dob: '2010-01-01', email: `dot62k.${so}@thu.vn` }], idempotencyKey: `dot62k-${so}` }).studentIds[0];
    const cid = cases.reportIssue(QL, { title: `D62k ${so}`, primaryCode: d.issuesForTopic(topic, lop === 'MB FT 101' ? null : 'FOU')[0].code, studentId: sid, topic, summary: 'Case dựng cho phép kiểm 62k.', idempotencyKey: `d62k-case-${so}`, parallel: true }).id as number;
    xoaNho();
    return { sid, cid };
  };
  const chot = (cid: number, metrics?: unknown, p: any = QL) => { const x = cases.closeCaseOutcome(p, cid, { outcome: 'improved', note: KL, metrics }); xoaNho(); return x; };
  const doc = (x: any) => (x.diemChot ? d.docDiemChot(x.diemChot) : null);
  const soDong = (cid: number) => one('SELECT COUNT(*) n FROM case_followups WHERE case_id = ?', cid).n as number;
  const nemLoi = (fn: () => unknown): any => { try { fn(); return null; } catch (e) { return e; } };
  /** PA quy chế đang chạy tới lần ghi cuối. */
  const paCuoi = () => { const x = paChay('self_study', null); conn.prepare(`UPDATE case_interventions SET preset = 1, confirmed_at = ?, followup_due = ?, action_due = ?, moc_quy_che = 'one_month' WHERE id = ?`).run(`${TODAY}T01:00:00.000Z`, addDays(TODAY, -1), addDays(TODAY, -1), x.id); xoaNho(); return x; };
  const cuoi = (x: object = {}) => ({ outcome: 'improved', note: KL, cuoi: { ket: 'ket_thuc' }, ...x });

  check('D62k-8 · Khối điểm: kiểu theo kỹ năng, câu báo lỗi, tự tính, đổi cách không mất chữ, không bỏ âm thầm số đã gõ', () => {
    bang([['listening', false], ['reading', false], ['writing1', false], ['writing2', false], ['speaking', false], ['writing', true], ['reading', true], [null, false], ['tong_hop', false]].map(([k, r]) => d.kieuDiemCua(k, r)),
      ['cau', 'cau', 'tc', 'tc', 'tc', null, null, null, null], 'kiểu');
    const L = (x: object) => d.loiDiem('cau', 'listening', O('cau', x)), W = (x: object) => d.loiDiem('tc', 'writing2', O('tc', x));
    bang([L({}), L({ band: '6,5' }), L({ band: '6.3' })?.o, L({ band: '9.5' })?.o, L({ band: 'abc' })?.o, L({ cach: 'phu' }), L({ cach: 'phu', phu: ['32'] }), L({ cach: 'phu', phu: ['41'] })?.o, L({ cach: 'phu', phu: ['20.5'] })?.o],
      [null, null, 'band', 'band', 'band', null, null, 0, 0], 'Listening');
    bang([W({ cach: 'phu', phu: ['6', '7', '6', '7'] }), W({ cach: 'phu', phu: ['6', '7', '', ''] }), W({ cach: 'phu', phu: ['6', '7', '6.5', '7'] })],
      [null, { o: 2, chu: 'Còn thiếu LR, GRA' }, { o: 2, chu: 'LR: số nguyên từ 0 đến 9' }], 'Writing 2');
    const bq = bangHienHanh();
    bang([d.raDiem('cau', 'listening', ['26'], bq), d.raDiem('cau', 'listening', ['26'], null), d.raDiem('tc', 'writing2', ['6', '7', '6', '7']), d.raDiem('tc', 'writing2', ['6', '7', '', '7'])],
      [d.fmtBand(d.bandTuSoCau(bq, 'listening', 26)), null, d.fmtBand(d.bandTieuChi([6, 7, 6, 7])), null], 'tự tính');
    const tc = O('tc', { cach: 'phu', phu: ['6', '7', '6', '7'] }), sang = d.doiCach('tc', 'writing2', tc, 'band');
    bang([sang.band, sang.phu, d.doiCach('tc', 'writing2', { ...tc, band: '8.0', tay: true }, 'band').band], [d.fmtBand(d.bandTieuChi([6, 7, 6, 7])), tc.phu, '8.0'], 'sang Band mang band vừa tính, band gõ tay giữ nguyên');
    const luu = (x: object) => d.truocKhiLuu('tc', 'writing2', O('tc', x)).cach;
    bang([luu({ phu: ['6', '7', '', ''] }), luu({ phu: ['6', '7', '6', '7'], tay: true }), luu({ cach: 'phu', band: '6.5', tay: true }), luu({ cach: 'phu', phu: ['6', '', '', ''], band: '6.5', tay: true }), luu({})],
      ['phu', 'band', 'band', 'phu', 'band'], 'bên kia gõ dở thì mở lại; Band xoá có chủ ý thì để trống; Band gõ tay thì dùng');
    bang([d.dongDiemGui('tc', 'writing2', O('tc', {})), d.dongDiemGui('cau', 'listening', O('cau', { band: '6,5' })), d.dongDiemGui('cau', 'reading', O('cau', { cach: 'phu', phu: ['32'] })), d.dongDiemGui('tc', 'writing2', tc)],
      [[], band('listening', 6.5), cau('reading', 32), tieuChi('writing2', [6, 7, 6, 7])], 'dòng gửi');
  });

  check('D62k-9 · Chốt Case FT, năm kỹ năng: trống, band, số câu, tiêu chí lưu đúng, máy chủ tính band; đọc lại ở "Đánh giá sau Case"', thu(() => {
    for (const k of ['listening', 'reading', 'writing1', 'writing2', 'speaking']) {
      const a = caseMoi(k), ct = chot(a.cid);
      bang([ct.status, ct.diemChot, soDong(a.cid)], ['done', null, 0], `${k} trống`);
      bang(doc(chot(caseMoi(k).cid, band(k, 6.5))), { band: '6.5', goc: '' }, `${k} band`);
      const lr = k === 'listening' || k === 'reading';
      const b = caseMoi(k), ct2 = chot(b.cid, lr ? cau(k, 32) : tieuChi(k, [6, 7, 6, 7]));
      const ra = d.fmtBand(lr ? d.bandTuSoCau(bangHienHanh(), k, 32) : d.bandTieuChi([6, 7, 6, 7]));
      const ten = d.tieuChiNganCua(k);
      bang(doc(ct2), { band: ra, goc: lr ? '32/40 câu' : `${ten[0]} 6 · ${ten[1]} 7 · ${ten[2]} 6 · ${ten[3]} 7` }, `${k} tính`);
      bang(d.oDiemTu(d.kieuDiemCua(k, false), k, ct2.diemChot).phu, lr ? ['32'] : ['6', '7', '6', '7'], `${k} mở lại ô`);
    }
  }));

  check('D62k-10 · Điểm sai: 400, Case không đổi, không dòng nào được ghi', thu(() => {
    const L = caseMoi('listening').cid, W = caseMoi('writing2').cid, F = caseMoi('reading', 'MB FOU 12').cid;
    const sai: [string, number, unknown][] = [['band 6.3', L, band('listening', 6.3)], ['band 9.5', L, band('listening', 9.5)], ['41/40', L, cau('listening', 41)], ['20.5/40', L, cau('listening', 20.5)], ['26/50', L, cau('listening', 26, 50)],
      ['kỹ năng khác', L, band('reading', 6)], ['thiếu tiêu chí', W, tieuChi('writing2', [6, 7, null, 7])], ['tiêu chí lẻ', W, tieuChi('writing2', [6, 7, 6.5, 7])], ['lớp thường ghi đạt / tổng', F, cau('reading', 18, 25)], ['lớp thường ghi band', F, band('reading', 6)]];
    for (const [ten, cid, m] of sai) bang([maLoi(() => chot(cid, m)), one('SELECT status FROM sos_cases WHERE id = ?', cid).status !== 'done', soDong(cid)], [400, true, 0], ten);
    chot(L, [{ ...cau('listening', 26)[0], band: 9 }]);
    bang(one('SELECT metrics FROM case_followups WHERE case_id = ?', L).metrics.includes(`"band":${d.bandTuSoCau(bangHienHanh(), 'listening', 26)}`), true, 'band do máy chủ tính, không lấy của web');
  }));

  check('D62k-11 · Lớp thường không có khối điểm: chốt bằng nhận xét; điểm đạt / tổng cũ vẫn ở Lịch sử, không thành "Đánh giá sau Case"', thu(() => {
    const { cid } = caseMoi('reading', 'MB FOU 12');
    bang([chot(cid).status, soDong(cid)], ['done', 0], 'chốt');
    conn.prepare(`INSERT INTO case_followups (case_id, observed_on, observer_user_id, note, metrics, created_at) VALUES (?, ?, ?, ?, ?, ?)`).run(cid, TODAY, QL.userId, KL, JSON.stringify(cau('reading', 18, 25)), `${TODAY}T23:00:00.000Z`); xoaNho();
    const x = cases.caseDetail(QL, cid);
    bang([d.docDiemChot(x.diemChot), x.followups[0].metrics], [null, cau('reading', 18, 25)], 'điểm cũ');
  }));

  check('D62k-21 · Khối điểm theo chương trình của Case, không theo lớp HV đang học; nháp cũ có điểm vẫn chốt được; sửa kết quả cuối của Case lớp thường giữ điểm cũ', thu(() => {
    const loTrinhFou = one('SELECT cycle_id FROM sos_cases WHERE id = ?', caseMoi('reading', 'MB FOU 12').cid).cycle_id as number;
    const { cid, id } = paCuoi();   // HV đang học Fast Track, Case của lộ trình lớp thường
    conn.prepare('UPDATE sos_cases SET cycle_id = ? WHERE id = ?').run(loTrinhFou, cid);
    conn.prepare('UPDATE case_interventions SET nhap_ket_qua = ? WHERE id = ?').run(JSON.stringify({ tienTrien: 'improved', nhanXet: KL, quyetDinh: { chon: 'ket_thuc_case', diem: O('cau', { cach: 'phu', phu: ['26'] }) } }), id); xoaNho();
    const c = cases.caseDetail(QL, cid);
    bang([c.ratio, d.kieuDiemCua('listening', c.ratio)], [true, null], 'form không có khối');
    const loi = nemLoi(() => voiXacNhan(() => cases.updateResult(QL, id, cuoi({ metrics: cau('listening', 26) }), { boQuaKy: true })));
    bang([loi?.status, loi?.message], [400, 'Lớp thường chốt Case bằng nhận xét, không ghi điểm.'], 'gửi điểm mới');
    xoaNho(); bang(voiXacNhan(() => cases.updateResult(QL, id, cuoi(), { boQuaKy: true })).status, 'done', 'nháp cũ vẫn chốt được');
    const CU = cau('listening', 18, 25);
    conn.prepare('UPDATE case_followups SET metrics = ? WHERE id = ?').run(JSON.stringify(CU), lan(id).id); xoaNho();
    voiXacNhan(() => cases.suaKetQua(QL, lan(id).id, cuoi({ note: `${KL}, đủ bốn tuần` }))); xoaNho();
    bang([lan(id).note, JSON.parse(lan(id).metrics)], [`${KL}, đủ bốn tuần`, CU], 'sửa chữ giữ điểm cũ');
  }));

  check('D62k-12 · Mở lại Case: điểm cũ còn ở Lịch sử; chốt lại không ghi điểm thì không hiện điểm cũ; ghi thì hiện điểm mới', thu(() => {
    const { cid } = caseMoi('listening');
    chot(cid, band('listening', 6));
    conn.prepare(`UPDATE case_followups SET created_at = '2026-01-01T00:00:00.000Z' WHERE case_id = ?`).run(cid);
    bang(cases.moLaiCase(QL, cid).diemChot, null, 'Case đang mở'); xoaNho();
    const lan2 = chot(cid);
    bang([lan2.diemChot, lan2.followups.filter((f: any) => f.metrics).length], [null, 1], 'chốt lại không điểm');
    cases.moLaiCase(QL, cid); xoaNho();
    conn.prepare(`UPDATE case_milestones SET created_at = '2026-01-02T00:00:00.000Z' WHERE case_id = ? AND kind = 'reopened'`).run(cid);
    bang(doc(chot(cid, band('listening', 6.5)))?.band, '6.5', 'chốt lại có điểm');
  }));

  check('D62k-13 · Kết quả cuối kèm Chốt Case: một dòng; sửa chữ giữ điểm; sửa điểm; bỏ điểm; Hoàn tác trả điểm về nháp', thu(() => {
    const { cid, id } = paCuoi();
    const ghi = voiXacNhan(() => cases.updateResult(QL, id, cuoi({ metrics: cau('listening', 26) }), { boQuaKy: true })); xoaNho();
    const b26 = d.fmtBand(d.bandTuSoCau(bangHienHanh(), 'listening', 26));
    bang([ghi.status, soDong(cid), doc(ghi)], ['done', 1, { band: b26, goc: '26/40 câu' }], 'ghi');
    bang([maLoi(() => voiXacNhan(() => cases.suaKetQua(QL, lan(id).id, cuoi({ metrics: cau('listening', 41) })))), lan(id).metrics.includes('26')], [400, true], 'sửa sai: 400, điểm cũ còn');
    voiXacNhan(() => cases.suaKetQua(QL, lan(id).id, cuoi({ note: `${KL}, đọc đề kỹ hơn` }))); xoaNho();
    bang([lan(id).note, doc(cases.caseDetail(QL, cid))?.band], [`${KL}, đọc đề kỹ hơn`, b26], 'sửa chữ');
    voiXacNhan(() => cases.suaKetQua(QL, lan(id).id, cuoi({ outcome: 'partial' }))); xoaNho();
    bang([lan(id).outcome, doc(cases.caseDetail(QL, cid))?.band, soDong(cid)], ['partial', b26, 1], 'đổi mức');
    bang(d.oDiemTu('cau', 'listening', cases.moSuaKetQua(QL, lan(id).id).giaTri.diem).phu, ['26'], 'form Sửa điền sẵn');
    voiXacNhan(() => cases.suaKetQua(QL, lan(id).id, cuoi({ outcome: 'partial', metrics: band('listening', 7) }))); xoaNho();
    bang(doc(cases.caseDetail(QL, cid)), { band: '7.0', goc: '' }, 'sửa điểm');
    voiXacNhan(() => cases.hoanTacKetQua(QL, lan(id).id)); xoaNho();
    const x = cases.caseDetail(QL, cid);
    bang([x.status !== 'done', x.diemChot, x.interventions.find((i: any) => i.id === id).nhapKetQua.quyetDinh.diem], [true, null, O('cau', { band: '7.0', tay: true })], 'Hoàn tác');
    voiXacNhan(() => cases.updateResult(QL, id, cuoi({ metrics: band('listening', 7) }), { boQuaKy: true })); xoaNho();
    voiXacNhan(() => cases.suaKetQua(QL, lan(id).id, cuoi({ metrics: [] }))); xoaNho();
    bang(cases.caseDetail(QL, cid).diemChot, null, 'bỏ điểm');
  }));

  check('D62k-22 · Bảng quy đổi chưa tải được: gõ 26 câu rồi sang Band (trống) và Lưu thì vẫn gửi 26 câu; đang Sửa thì điểm đã lưu còn; tự xoá Band thì mới bỏ', () => {
    const go = O('cau', { cach: 'phu', phu: ['26'] }), sang = d.doiCach('cau', 'listening', go, 'band', null), luu = (o: any) => d.truocKhiLuu('cau', 'listening', o);
    bang([sang.band, luu(sang), d.dongDiemGui('cau', 'listening', luu(sang))], ['', go, cau('listening', 26)], 'ghi mới');
    const gui = (o: any) => d.diemGuiKhiLuu({ kieu: 'cau', skill: 'listening', chot: true, cuChot: true, sua: true, dau: go, o: luu(o) });
    bang([gui(sang), gui({ ...sang, tay: true })], [undefined, []], 'đang Sửa: giữ; tự xoá Band: bỏ');
    const xoaRoiGo = d.doiCach('cau', 'listening', { ...go, phu: ['30'], tay: true }, 'band', bangHienHanh());
    bang([xoaRoiGo.band, xoaRoiGo.tay], [d.fmtBand(d.bandTuSoCau(bangHienHanh(), 'listening', 30)), false], 'xoá Band rồi gõ số câu khác: Band điền lại');
    assert(/band: v, tay: true/.test(web('modules/cases/DanhGiaDiem.tsx')), 'ô Band phải ghi nhận người dùng đã sửa, kể cả khi xoá trống');
  });
  check('D62k-20 · Sửa kết quả cuối ở form không có Chốt Case (Case đã mở lại, còn PA khác): không gửi điểm nên điểm cũ còn; chỉ đổi từ Chốt Case sang lựa chọn khác mới bỏ', () => {
    const dau = O('cau', { cach: 'phu', phu: ['26'] }), moi = O('cau', { cach: 'phu', phu: ['30'] });
    const gui = (x: any) => d.diemGuiKhiLuu({ kieu: 'cau', skill: 'listening', chot: false, cuChot: false, dau, o: dau, sua: true, ...x });
    bang([gui({}), gui({ o: moi })], [undefined, undefined], 'form không có khối: giữ');
    bang(gui({ cuChot: true }), [], 'thôi Chốt Case: bỏ');
    bang([gui({ chot: true, cuChot: true }), gui({ chot: true, cuChot: true, o: moi })?.[0].score], [undefined, 30], 'còn Chốt Case: chỉ gửi khi đổi');
    bang([gui({ sua: false }), gui({ sua: false, chot: true })?.[0].score], [undefined, 26], 'ghi mới');
  });
  check('D62k-14 · Nháp giữ điểm đang gõ, kể cả gõ dở', thu(() => {
    const o = O('tc', { cach: 'phu', phu: ['6', '7', '', ''] });
    bang(d.docNhapQd({ chon: 'ket_thuc_case', diem: o })?.diem, o, 'gõ dở');
    bang([d.docNhapQd({ diem: O('tc', {}) }), d.docNhapQd({ diem: 'x' }), d.docNhapQd({ diem: { cach: 'phu', phu: ['1', 2, '3', '4', '5'], band: 7 } })?.diem], [null, null, { cach: 'phu', band: '', tay: false, phu: ['1', '', '3', '4'] }], 'trống, chữ lạ');
  }));

  check('D62k-15 · Thẻ chờ Head: "MT1 5.5 → 6.0"; không có điểm cũ thì chỉ điểm mới; không ghi điểm thì không có dòng; duyệt xong đọc đúng điểm đã xin', thu(() => {
    const dong = (cid: number) => { xoaNho(); return yc.theCuaDoiTuong('sos_case', [cid])[0].truong.dn.slice(2); };
    const luot = one(`SELECT a.id, a.attempt_no n FROM assessment_attempts a JOIN assessment_scores s ON s.attempt_id = a.id AND s.skill = 'listening' WHERE a.kind = 'mock' AND s.band IS NOT NULL ORDER BY a.id LIMIT 1`);
    conn.prepare(`UPDATE assessment_scores SET band = 5.5 WHERE attempt_id = ? AND skill = 'listening'`).run(luot.id);
    const ganBai = (cid: number, id: number) => conn.prepare('UPDATE sos_cases SET attempt_id = ? WHERE id = ?').run(id, cid);
    const xin = (cid: number, metrics?: unknown) => voiXacNhan(() => chot(cid, metrics, GV));
    const m = d.fmtBand(d.bandTuSoCau(bangHienHanh(), 'listening', 26));
    const a = paChay('self_study', null); ganBai(a.cid, luot.id); xin(a.cid, cau('listening', 26));
    bang(dong(a.cid), [`Đánh giá sau Case: MT${luot.n} 5.5 → ${m} · 26/40 câu`], 'có điểm cũ');
    const b = paChay('self_study', null); xin(b.cid, band('listening', 6));
    bang(dong(b.cid), ['Đánh giá sau Case: Band 6.0'], 'không có điểm cũ');
    const c = paChay('self_study', null); ganBai(c.cid, luot.id); xin(c.cid);
    bang(dong(c.cid), [], 'không ghi điểm');
    const the = one(`SELECT id FROM yeu_cau_duyet WHERE loai = 'ket_thuc_case' AND doi_tuong_id = ? AND trang_thai = 'cho'`, a.cid).id;
    yc.duyetYeuCau(QL, the); xoaNho();
    bang([doc(cases.caseDetail(QL, a.cid)), soDong(a.cid)], [{ band: m, goc: '26/40 câu' }, 1], 'duyệt');
    yc.huyQuyetDinh(QL, the); xoaNho();
    bang([cases.caseDetail(QL, a.cid).diemChot, soDong(a.cid), dong(a.cid).length], [null, 0, 1], 'Head huỷ quyết định: thẻ vẫn còn điểm');
  }));

  check('D62k-16 · Thẻ từ Kết quả cuối còn PA khác: điểm đọc ở lần ghi, sửa điểm thì thẻ theo; duyệt không đẻ dòng thứ hai', thu(() => {
    const { cid, id } = paCuoi();
    cases.recordIntervention(QL, cid, { kind: 'self_study', description: 'Nghe chép Section 2 mỗi tuần', status: 'started', startedDate: TODAY }); xoaNho();
    cases.updateResult(GV, id, cuoi({ metrics: band('listening', 6) }), { boQuaKy: true }); xoaNho();
    const the = () => { xoaNho(); return yc.theCuaDoiTuong('sos_case', [cid])[0]; };
    bang(the().truong.dn.slice(2), ['Đánh giá sau Case: Band 6.0'], 'lần ghi');
    cases.suaKetQua(GV, lan(id).id, cuoi({ metrics: band('listening', 6.5) }));
    bang(the().truong.dn.slice(2), ['Đánh giá sau Case: Band 6.5'], 'sửa điểm');
    yc.duyetYeuCau(QL, the().id); xoaNho();
    bang([doc(cases.caseDetail(QL, cid))?.band, one('SELECT COUNT(*) n FROM case_followups WHERE case_id = ? AND metrics IS NOT NULL', cid).n], ['6.5', 1], 'duyệt');
  }));

  check('D62k-24 · Case nhập bù của Fast Track, Mở lại rồi Chốt kèm điểm: máy chủ tính band, có "Đánh giá sau Case", form Sửa điền sẵn; của lớp thường thì mở lại rồi chốt cũng không nhận điểm; lúc nhập bù giữ cách kiểm cũ', thu(() => {
    const bu = (topic: string, lop: string, metrics?: unknown) => {
      const { sid } = caseMoi(topic, lop);
      const cid = cases.backfillCase(QL, { studentId: sid, topic, primaryCode: d.issuesForTopic(topic, lop === 'MB FT 101' ? null : 'FOU')[0].code, title: 'Nhập bù thử 62k', summary: 'Nhập bù cho phép kiểm 62k.', fromDate: addDays(TODAY, -40), toDate: addDays(TODAY, -20),
        actions: [{ description: 'Nghe chép Section 3 mỗi tuần', performerSelf: true, fromDate: addDays(TODAY, -40), toDate: addDays(TODAY, -21), ketQua: 'improved' }], outcome: 'improved', note: KL, metrics, confirmDuplicate: true, idempotencyKey: `d62k-bu-${so}` }).id as number;
      xoaNho(); return cid;
    };
    const moLai = (cid: number) => { cases.moLaiCase(QL, cid); xoaNho(); conn.prepare(`UPDATE case_milestones SET created_at = '2000-01-01T00:00:00.000Z' WHERE case_id = ? AND kind = 'reopened'`).run(cid); xoaNho(); };
    const L = bu('listening', 'MB FT 101'), W = bu('writing2', 'MB FT 101'), F = bu('reading', 'MB FOU 12', cau('reading', 18, 25));
    for (const c of [L, W, F]) moLai(c);
    bang(doc(chot(L, cau('listening', 26))), { band: d.fmtBand(d.bandTuSoCau(bangHienHanh(), 'listening', 26)), goc: '26/40 câu' }, 'Listening');
    const w = chot(W, tieuChi('writing2', [6, 7, 6, 7]));
    bang([doc(w)?.band, d.oDiemTu('tc', 'writing2', w.diemChot).phu], [d.fmtBand(d.bandTieuChi([6, 7, 6, 7])), ['6', '7', '6', '7']], 'Writing 2');
    bang([nemLoi(() => chot(F, cau('reading', 20, 25)))?.message, chot(F).status], ['Lớp thường chốt Case bằng nhận xét, không ghi điểm.', 'done'], 'lớp thường');
  }));
  check('D62k-23 · Lần ghi có điểm mà thẻ Chốt Case bị từ chối hoặc rút: Head chốt sau đó không ghi điểm thì không hiện điểm cũ; ghi thì hiện điểm mới; thẻ gửi lại được duyệt thì hiện', thu(() => {
    const cho = () => {
      const { cid, id } = paCuoi();
      cases.recordIntervention(QL, cid, { kind: 'self_study', description: 'Nghe chép Section 2 mỗi tuần', status: 'started', startedDate: TODAY }); xoaNho();
      cases.updateResult(GV, id, cuoi({ metrics: cau('listening', 20) }), { boQuaKy: true }); xoaNho();
      return { cid, id, the: one(`SELECT id FROM yeu_cau_duyet WHERE loai = 'ket_thuc_case' AND doi_tuong_id = ? AND trang_thai = 'cho'`, cid).id as number };
    };
    const headChot = (cid: number, m?: unknown) => { xoaNho(); voiXacNhan(() => chot(cid, m)); xoaNho(); return doc(cases.caseDetail(QL, cid)); };
    const a = cho(); yc.tuChoiYeuCau(QL, a.the, 'Cần thêm một bài kiểm'); bang(headChot(a.cid), null, 'từ chối');
    bang(cases.caseDetail(QL, a.cid).followups.some((f: any) => f.metrics?.[0]?.score === 20), true, 'điểm cũ còn ở Lịch sử');
    const b = cho(); yc.rutYeuCau(GV, b.the); bang(headChot(b.cid), null, 'rút');
    const e = cho(); yc.tuChoiYeuCau(QL, e.the, 'Cần thêm một bài kiểm'); bang(headChot(e.cid, band('listening', 6))?.band, '6.0', 'từ chối, Head ghi điểm');
    const g = cho(); yc.duyetYeuCau(QL, g.the); xoaNho(); bang(doc(cases.caseDetail(QL, g.cid))?.goc, '20/40 câu', 'duyệt');
  }));

  check('D62k-17 · Điểm Section, Passage cũ vẫn đọc được; sửa chữ lần ghi cũ không mất; điểm band 40 câu không thành "26 trên 40" ở biểu đồ', thu(() => {
    const { cid, id } = paCuoi();
    voiXacNhan(() => cases.updateResult(QL, id, cuoi(), { boQuaKy: true }));
    const CU = [{ skill: 'listening', component: 'Section 3', score: 5, total: 10 }];
    conn.prepare('UPDATE case_followups SET metrics = ? WHERE id = ?').run(JSON.stringify(CU), lan(id).id); xoaNho();
    voiXacNhan(() => cases.suaKetQua(QL, lan(id).id, cuoi({ note: `${KL}, đủ bốn tuần` }))); xoaNho();
    const x = cases.caseDetail(QL, cid);
    bang([x.followups[0].metrics, d.docDiemChot(x.diemChot), d.oDiemTu('cau', 'listening', x.diemChot)], [CU, null, d.oDiemTrong('cau')], 'dữ liệu cũ');
  }));

  // ---------------------------------------------------------------- mô tả PA do hệ thống tạo
  check('D62k-18 · Mô tả PA hệ thống tạo không còn "n buổi"; mô tả cũ đã lưu vẫn đọc ra số buổi / tuần', thu(() => {
    const nguon = (f: string) => fs.readFileSync(path.join(REPO, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const ct of ['FOU', 'BE']) assert(!/buổi\/tuần|\d+ buổi/.test(d.moTaPaBoTro(ct, 'writing')) && d.moTaPaBoTro(ct, 'writing').startsWith('Bổ trợ ·'), d.moTaPaBoTro(ct, 'writing'));
    assert(/2 buổi\/tuần/.test(d.moTaBoTro('FOU', 'writing')), 'câu báo phụ huynh vẫn nói số buổi');
    assert(!/Tutor \$\{n\} buổi/.test(nguon('server/src/normal/kyVong.ts')), 'mô tả PA Tutor còn "n buổi"');
    assert(!/buổi miễn phí|đã đủ \$\{/.test(nguon('server/src/normal/cuoiKhoa.ts')), 'mô tả Bổ trợ miễn phí còn "n buổi"');
  }));

  check('D62k-19 · Web: Chốt Case và form Kết quả dùng chung một khối, ẩn khi Case không gắn kỹ năng; bảng quy đổi chỉ gọi khi ghi theo số câu', () => {
    const k = web('modules/cases/DanhGiaDiem.tsx');
    assert(/useApi<BangQuyDoi>\(kieu === 'cau' && o\.cach === 'phu' \? '\/ref\/bang-quy-doi' : null/.test(k), 'bảng quy đổi gọi sớm');
    for (const f of ['ThaoTacCase', 'CapNhatTuan']) assert(/<DanhGiaDiem /.test(web(`modules/cases/${f}.tsx`)), `${f} chưa có khối`);
    assert(/Đánh giá sau Case/.test(web('modules/cases/CasePanel.tsx')) && /Đánh giá sau Case/.test(web('modules/duyet/KhungYeuCau.tsx')), 'chỗ đọc lại');
  });
}
