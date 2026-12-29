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
}
