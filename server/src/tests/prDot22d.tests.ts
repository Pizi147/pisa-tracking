/**
 * PHÉP KIỂM ĐỢT 22d (N395): người được giao Báo cáo PH / Nhập điểm mà không dạy lớp thấy và sửa được ô Theo dõi của ĐÚNG việc đó · SĐT lúc Quản trị tạo tài khoản.
 * Mỗi ca trong giao dịch rồi cuộn lại (`thu`).
 */
export async function runPrDot22dTests(t: any) {
  const { check, assert, conn, P } = t;
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const ghiDe: any = await import('../worklist/ghiDe.ts');
  const td: any = await import('../worklist/theoDoiViec.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const bc: any = await import('../classes/baoCaoPh.ts');
  const cham: any = await import('../cham/canCham.ts');
  const cases: any = await import('../cases/cases.ts');
  console.log('\nĐỢT 22d · Theo dõi của người được giao · SĐT tài khoản');

  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const ma = (fn: () => unknown): number => { try { fn(); return 200; } catch (e: any) { if (e?.status) return e.status; throw e; } };
  let so = 0;
  const taiKhoan = (role = 'teacher', cn = 'MB') => loadPrincipal(accounts.createAccount(P.admin, {
    email: `dot22d.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-dot22d', fullName: `DOT22D ${role} ${so}`, roles: [{ role, branches: [cn] }],
  }).userId as number);
  const QL = P.mbManager;

  xoaNho();
  const dong = (mw.myWork(QL, { nguoi: 'tat-ca' }).items as any[]).flatMap((x) => [x, ...(x.con ?? [])]);
  const VIEC: [string, string, RegExp][] = [['bc_ph', 'Báo cáo PH', /^bc-ph:(\d+):(\d+):/], ['cham', 'Nhập điểm', /^score:(\d+)\|[a-z0-9_]+\|p\d+\|u([1-9]\d*)$/]];

  for (const [loai, ten, mau] of VIEC) {
    const khoa = dong.find((x) => mau.test(x.key))?.key as string;
    /** Khoá cùng việc nhưng mang id `uid` ở chỗ người giữ — như trình duyệt tự viết. */
    const khoaCua = (uid: number) => loai === 'bc_ph' ? khoa.replace(/^bc-ph:\d+:/, `bc-ph:${uid}:`) : khoa.replace(/u\d+$/, `u${uid}`);
    const lop = khoa ? Number(mau.exec(khoa)![loai === 'bc_ph' ? 2 : 1]) : 0;
    /** Khoá đang dùng: khoá Báo cáo PH mang người đang viết nên đổi theo mỗi lần giao (Đợt 32b). */
    let hien = khoa;
    const dotKhac = () => { xoaNho(); return bc.trangBaoCaoPh(QL, lop).dsDot.map((x: any) => x.ma).find((x: string) => !khoa.endsWith(`:${x}`)); };
    const thuK = (fn: () => void) => thu(() => { hien = khoa; fn(); });
    const giao = (userId: number | null, phuTrachCu: number | null) => { hien = ghiDe.doiGhiDe(QL, loai, { khoa: hien, userId, phuTrachCu }).khoa; xoaNho(); };
    const doc = (p: any, k = hien) => { xoaNho(); return ma(() => td.docTheoDoiViec(p, loai, k)); };
    const them = (p: any, uid: number, k = hien) => { xoaNho(); return ma(() => td.themTheoDoiViec(p, loai, k, { userIds: [uid] })); };
    const bo = (p: any, uid: number) => { xoaNho(); return ma(() => td.boTheoDoiViec(p, loai, hien, uid)); };

    check(`D22D-1a · ${ten}: người được giao ngoài lớp đọc, thêm, bỏ được người theo dõi của đúng việc đó`, thuK(() => {
      assert(khoa, `seed: cần một việc ${ten} ở MB`);
      const nhan = taiKhoan(), khach = taiKhoan();
      assert(doc(nhan) === 403 && them(nhan, khach.userId) === 403, 'chưa giao: phải 403');
      giao(nhan.userId, null);
      assert(doc(nhan) === 200, `đọc: ${doc(nhan)}`);
      assert(td.docTheoDoiViec(nhan, loai, hien).coTheSua === true, 'ô Theo dõi phải sửa được');
      assert(them(nhan, khach.userId) === 200 && doc(khach) === 200, 'thêm người theo dõi');
      assert(them(khach, nhan.userId) === 403, 'người theo dõi không thêm được người khác');
      assert(bo(nhan, khach.userId) === 200 && doc(khach) === 403, 'bỏ người theo dõi');
    }));

    check(`D22D-1b · ${ten}: giao lại cho người khác → người cũ hết quyền thêm, bỏ (chỉ còn đọc, Đợt 8); người mới sửa được`, thuK(() => {
      const cu = taiKhoan(), moi = taiKhoan(), khach = taiKhoan();
      giao(cu.userId, null);
      assert(them(cu, khach.userId) === 200, 'người cũ lúc đang giữ');
      giao(moi.userId, cu.userId);
      assert(them(cu, taiKhoan().userId) === 403 && bo(cu, khach.userId) === 403, 'người cũ phải 403');
      assert(td.docTheoDoiViec(cu, loai, hien).coTheSua === false, 'người cũ chỉ xem');
      assert(bo(moi, khach.userId) === 200, 'người mới sửa được');
    }));

    check(`D22D-1c · ${ten}: người lạ tự viết khoá mang id mình → 403; được giao một việc không mở việc khác của lớp`, thuK(() => {
      const la = taiKhoan(), nhan = taiKhoan(), khach = taiKhoan();
      assert(doc(la, khoaCua(la.userId)) === 403 && them(la, khach.userId, khoaCua(la.userId)) === 403, 'người lạ');
      giao(nhan.userId, null);
      const kKhac = loai === 'bc_ph' ? `bc-ph:${nhan.userId}:${lop}:${dotKhac()}` : khoaCua(nhan.userId);   // Báo cáo PH: đợt khác của lớp, mang id mình
      assert(doc(nhan, kKhac) === 403 && them(nhan, khach.userId, kKhac) === 403, 'người được giao viết khoá khác');
      assert(doc(la) === 403 && them(la, khach.userId) === 403, 'người lạ gửi khoá đã giao cho người khác');
    }));

    check(`D22D-1d · ${ten}: BPXL được giao mở được Theo dõi của việc đó, không đọc thêm điểm, Case, Báo cáo PH (N57)`, thuK(() => {
      const bpxl = taiKhoan('scheduler'), khach = taiKhoan();
      const [, , ...d] = khoa.split(':').slice(1), k = /\|([a-z0-9_]+)\|p(\d+)\|/.exec(khoa);
      const cid = conn.prepare(`SELECT sc.id FROM sos_cases sc JOIN enrollments e ON e.student_id = sc.student_id AND e.status = 'active' JOIN classes c ON c.id = e.class_id
        JOIN branches b ON b.id = c.branch_id AND b.code = 'MB' LIMIT 1`).get().id as number;
      const kBc = dong.find((x) => /^bc-ph:/.test(x.key) && x.key !== khoa).key as string, kCham = dong.find((x) => VIEC[1][2].test(x.key) && x.key !== khoa).key as string;
      /** Mọi đường đọc nội dung ở lớp của việc và quanh nó: mã trả về + nội dung. */
      const nhin = () => {
        xoaNho();
        const p = loadPrincipal(bpxl.userId), thay = (fn: () => unknown) => { try { return JSON.stringify(fn()); } catch (e: any) { if (e?.status) return e.status; throw e; } };
        return [
          thay(() => bc.trangBaoCaoPh(p, lop, loai === 'bc_ph' ? d.join(':') : undefined)), thay(() => cham.chamSheet(p, lop, {})),
          thay(() => cham.chamSheet(p, lop, k ? { periodId: Number(k[2]), kind: k[1] } : {})), thay(() => cases.listCases(p, {})),
          thay(() => td.docTheoDoiViec(p, 'case', String(cid))), thay(() => td.docTheoDoiViec(p, 'bc_ph', kBc)), thay(() => td.docTheoDoiViec(p, 'cham', kCham)),
        ];
      };
      const truoc = nhin();
      assert(truoc.slice(4).every((x) => x === 403), `chưa giao: ${truoc.slice(4)}`);
      giao(bpxl.userId, null);
      const luc = nhin();
      assert(doc(bpxl) === 200 && them(bpxl, khach.userId) === 200, 'BPXL được giao: Theo dõi của đúng việc');
      const tra = td.docTheoDoiViec(bpxl, loai, hien);
      assert(Object.keys(tra).sort().join() === 'branchId,coTheSua,khoa,lichSu,loai,theoDoi', `khuôn Theo dõi có thêm trường: ${Object.keys(tra)}`);
      const sau = nhin();
      assert(sau.join('\n') === luc.join('\n'), 'thêm người theo dõi làm BPXL đọc rộng hơn');
      assert(sau[3] === truoc[3] && sau.slice(4).every((x) => x === 403), `Case và việc khác: ${sau.slice(4)}`);
      if (loai === 'bc_ph') assert(sau[1] === truoc[1] && sau[2] === truoc[2], 'giao Báo cáo PH mà đọc thêm điểm');
      else assert(sau[0] === truoc[0], 'giao Nhập điểm mà đọc thêm Báo cáo PH');
      giao(null, bpxl.userId);
      assert(nhin().join('\n') === truoc.join('\n'), 'hoàn tác: phải về như chưa giao');
    }));

    check(`D22D-1e · ${ten}: hoàn tác giao → mất quyền theo, kể cả khi đã thử tự thêm mình vào Theo dõi`, thuK(() => {
      const nhan = taiKhoan(), khach = taiKhoan();
      giao(nhan.userId, null);
      assert(them(nhan, nhan.userId) === 400, 'tự thêm mình khi đang giữ việc được giao');
      xoaNho();
      const r = td.themTheoDoiViec(nhan, loai, hien, { userIds: [nhan.userId, khach.userId] });
      assert(r.theoDoi.map((x: any) => x.id).join() === String(khach.userId), `chọn kèm người khác: chỉ thêm người khác: ${JSON.stringify(r.theoDoi)}`);
      giao(null, nhan.userId);
      assert(doc(nhan) === 403 && them(nhan, khach.userId) === 403 && bo(nhan, khach.userId) === 403, 'hoàn tác: phải 403');
    }));
  }

  check('D22D-2 · Quản trị tạo tài khoản: SĐT có chữ / quá ngắn → 400, không tạo; trống và số đúng vẫn được; số cũ sai không chặn khi lưu ô khác', thu(() => {
    const tao = (phone: unknown) => accounts.createAccount(P.admin, { email: `dot22d.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-dot22d', fullName: `DOT22D SDT ${so}`, phone, roles: [{ role: 'teacher', branches: ['MB'] }] }).userId as number;
    const sdt = (id: number) => conn.prepare('SELECT phone FROM users WHERE id = ?').get(id).phone as string | null;
    const n = () => conn.prepare('SELECT COUNT(*) n FROM users').get().n as number;
    const truoc = n();
    for (const x of ['không có', '09123abc', '12345', { a: 1 }]) assert(ma(() => tao(x)) === 400, `${JSON.stringify(x)}: phải 400`);
    assert(n() === truoc, 'số sai mà vẫn tạo tài khoản');
    for (const x of [undefined, null, '', '  ']) assert(sdt(tao(x)) === null, `${JSON.stringify(x)}: phải lưu trống`);
    const id = tao(' 0900 000  001 ');
    assert(sdt(id) === '0900 000 001', `số đúng: ${sdt(id)}`);
    conn.prepare('UPDATE users SET phone = ? WHERE id = ?').run('gọi mẹ', id); xoaNho();
    accounts.adminUpdateAccount(P.admin, id, { fullName: 'DOT22D đổi tên', phone: 'gọi mẹ' });
    assert(sdt(id) === 'gọi mẹ', 'số cũ sai: lưu ô khác không được chặn');
  }));
}
