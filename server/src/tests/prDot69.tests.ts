/**
 * PHÉP KIỂM ĐỢT 69 (N568, chủ SP 30/12): lộ trình RF có thang bậc vi phạm riêng RP1 › WL1 › RP2 + M › WL2 › RP 3.1 › RP 3.2…; lộ trình khác giữ thang N346.
 * Số bậc giữ như cũ (RF bỏ bậc 2 và 5). Lời chủ SP sau đó: HV RF đang RP 1.1 / RP 1.2 → RP1, RP 2.1 + M / RP 2.2 → RP2 + M, chỉ đổi tên, không nâng ai;
 * lần của lộ trình khác giữ tên. Đ69-14 trở đi: Sửa cấp bậc không được làm mất bậc đang có. Mọi ca ghi chạy trong giao dịch cuộn lại.
 */
import { readFileSync } from 'node:fs';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrDot69Tests(t: { check: any; assert: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string; classId: (c: string) => number }) {
  const { check, assert, conn, P, TODAY, addDays, classId } = t;
  console.log('\nĐợt 69 · N568: thang bậc vi phạm riêng của lộ trình RF');
  const d: any = await import('../../../shared/domain/index.ts');
  const { dichMau }: any = await import('../../../shared/i18n/index.ts');
  const intake: any = await import('../classes/intake.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const lo: any = await import('../yThuc/lo.ts');
  const board: any = await import('../yThuc/board.ts');
  const tk: any = await import('../yThuc/thongKe.ts');
  const pt: any = await import('../phanTich/yThucPhanTich.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const { myWork }: any = await import('../worklist/mywork.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { boLichTuTao, napXinThuHoi, xinThuHoiCho } = await import('./luotThu.ts');
  await napXinThuHoi();
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const { migratePrDot69, LUI_DOT69 }: any = await import('../migrate/prDot69.ts');
  const tqh: any = await import('../yThuc/tuyenQuaHan.ts');
  const rac: any = await import('../platform/khoiPhucRac.ts');
  const { dinhNghiaCua }: any = await import('../duyet/loaiYeuCau.ts');
  const xoaHv: any = await import('../students/xoaHocVien.ts');
  const dl: any = await import('../fasttrack/doiLoTrinh.ts');
  const tt: any = await import('../yThuc/trangThai.ts');

  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const lam = <T = any>(fn: () => T): T => { xoaNho(); try { return fn(); } finally { xoaNho(); } };
  const loi = (fn: () => unknown): string => { try { lam(fn); return 'không ném'; } catch (e: any) { return `${e?.status ?? ''} ${e?.message ?? e}`; } };
  const gvcn = P.coreTeacher, head = P.mbManager, LOP = classId('MB FT 101');
  const MB = one("SELECT id FROM branches WHERE code = 'MB'").id as number;
  const TVV = one(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'consultant' AND ur.status = 'active' AND ur.branch_id = ? ORDER BY ur.user_id`, MB).id as number;
  let so = 0;
  /** HV mới ở MB FT 101; `route` = lộ trình đang học. */
  const emMoi = (route: string | null = 'RF'): number => {
    const ten = `D69 ${++so} ${Math.random().toString(36).slice(2, 6)}`;
    lam(() => intake.commitIntake(P.admin, { classId: LOP, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `d69-${ten}` } as any));
    const sid = one('SELECT id FROM students WHERE full_name = ?', ten).id as number, cy = one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", sid).id as number;
    boLichTuTao(conn, cy);
    conn.prepare('UPDATE learning_cycles SET route = ? WHERE id = ?').run(route, cy);
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(TVV, sid);
    xoaNho();
    return sid;
  };
  /** N384: vi phạm mới tự vào lần còn việc dở → đóng việc báo PH, họp của các lần trước (dữ liệu thử). */
  const xongLanTruoc = (sid: number) => { conn.prepare("UPDATE viec_bao_ph SET trang_thai = 'xong' WHERE student_id = ? AND trang_thai = 'mo'").run(sid); conn.prepare("UPDATE meeting_phan SET trang_thai = 'xong' WHERE trang_thai = 'mo' AND xu_ly_id IN (SELECT id FROM discipline_measures WHERE student_id = ?)").run(sid); xoaNho(); };
  const ghiVp = (sid: number, n = 1): number[] => { xongLanTruoc(sid); return Array.from({ length: n }, (_, i) => lam(() => viol.recordViolation(P.admin, { studentId: sid, category: 'homework', ten: `Không làm bài D69 ${i + 1}`, occurredOn: addDays(TODAY, -1) })).violation.id as number); };
  const thuWl = (m: number) => { conn.prepare(`INSERT INTO attachments (owner_type, owner_id, kind, url, display_name, uploaded_by, created_at) VALUES ('discipline_measure', ?, 'link', 'https://example.com/thu', 'thu', ?, ?)`).run(m, gvcn.userId, TODAY); xoaNho(); };
  const hs = (sid: number, p = gvcn) => lam(() => xu.yThucHocVien(p, sid));
  const lan = (id: number) => one('SELECT * FROM discipline_measures WHERE id = ?', id);
  /** GVCN nâng đúng một bậc; bậc WL thì kèm thư. */
  const nang = (sid: number): any => {
    const [vp] = ghiVp(sid), ke = hs(sid).keTiep.kind as string;
    let nhapId: number | undefined;
    if (d.laWl(ke)) { nhapId = lam(() => xu.nhapXuLy(gvcn, sid)).id; thuWl(nhapId!); }
    return lam(() => xu.xacNhanXuLy(gvcn, sid, { violationIds: [vp], performedOn: TODAY, taoMoi: true, ...(nhapId ? { nhapId } : {}) }));
  };
  /** Như lúc lên bản: đổi tên lần xử lý cũ của lộ trình RF. */
  const lenBan = () => { const ra: string[] = []; migratePrDot69(conn, ra); xoaNho(); return ra; };
  /** Lần xử lý đã xong từ trước (dữ liệu cũ, chưa qua `lenBan`). */
  const lanCu = (sid: number, kind: string, cy?: number) => { conn.prepare(`INSERT INTO discipline_measures (student_id, cycle_id, class_id, kind, status, performed_on, confirmed_at, owner_user_id, created_by, created_at) VALUES (?, ?, ?, ?, 'done', ?, ?, ?, ?, ?)`)
    .run(sid, cy ?? one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", sid).id, LOP, kind, addDays(TODAY, -20), `${addDays(TODAY, -20)}T03:00:00.000Z`, gvcn.userId, gvcn.userId, `${addDays(TODAY, -20)}T03:00:00.000Z`); xoaNho(); };
  const tenThang = (h: any) => h.dongThang.map((x: any) => x.nhan).join(' › ');

  const RF = ['RP1', 'WL1', 'RP2 + M', 'WL2', 'RP 3.1', 'RP 3.2'], THUONG = ['RP 1.1', 'RP 1.2', 'WL1', 'RP 2.1 + M', 'RP 2.2', 'WL2', 'RP 3.1', 'RP 3.2', 'RP 3.3'];

  // ---------------------------------------------------------------- hàm chung
  check('Đ69-1 · Bậc kế và dòng thang theo lộ trình: RF nhảy qua bậc 2, 5; lộ trình khác không đổi một chữ', () => {
    const di = (rf: boolean, n: number) => { const ra: string[] = []; for (let b = 0; ra.length < n;) { const k = d.bacKeTiep(b, rf); ra.push(d.nhanLoaiXuLy(k.kind)); assert(d.bacCuaLoai(k.kind) === k.bac && d.kindCuaBac(k.bac, rf) === k.kind, JSON.stringify(k)); b = k.bac; } return ra; };
    bang(di(true, 6), RF, 'RF'); bang(di(false, 9), THUONG, 'thang thường');
    bang([1, 3, 4, 6, 7].map((b) => d.kindCuaBac(b, true)), ['rp_1', 'wl_1', 'rp_2_meeting', 'wl_2', 'report_7'], 'mã RF');
    const dong = (bac: number, rf: boolean) => d.dongThang(bac, null, rf).map((x: any) => `${x.nhan}${x.trangThai === 'qua' ? '✓' : x.trangThai === 'lan-nay' ? '*' : ''}`).join(' ');
    bang([dong(0, true), dong(3, true), dong(6, true)], ['RP1* WL1 RP2 + M WL2 RP 3.1', 'RP1✓ WL1✓ RP2 + M* WL2 RP 3.1', 'RP1✓ WL1✓ RP2 + M✓ WL2✓ RP 3.1*'], 'dòng thang RF');
    bang([1, 2, 3, 4, 5, 6, 7].map((b) => d.bacTheoThang(b, true)), [1, 1, 3, 4, 4, 6, 7], 'RF: bậc cũ 2 → 1, 5 → 4'); bang([1, 2, 5].map((b) => d.bacTheoThang(b, false)), [1, 2, 5], 'thang thường giữ');
    bang([dong(0, false), dong(4, false)], ['RP 1.1* RP 1.2 WL1 RP 2.1 + M RP 2.2 WL2 RP 3.1', 'RP 1.1✓ RP 1.2✓ WL1✓ RP 2.1 + M✓ RP 2.2* WL2 RP 3.1'], 'dòng thang thường');
    const o = d.oThang(d.dongThang(10, null, true)); assert(o.length === 7 && o[0].tt === 'gop' && o[6].nhan === 'RP 3.6' && new Set(o.map((x: any) => x.kind)).size === 7, JSON.stringify(o));
    bang(d.oThang(d.dongThang(10, null, false)).map((x: any) => x.nhan), ['…', 'RP 3.1', 'RP 3.2', 'RP 3.3', 'RP 3.4', 'RP 3.5', 'RP 3.6'], 'ô gộp thang thường');
  });
  check('Đ69-2 · Tên RF qua mọi hàm đổi tên giữ nguyên (RP1 không thành RP 1.1); tên cũ đã lưu vẫn ra tên N346', () => {
    for (const x of ['RP1', 'RP2', 'RP2 + M', 'Vi phạm · RP1 · HV A', 'RP1 → WL1', 'RP2 + M đã thu hồi']) { assert(d.bacNgan(x) === x, `${x} → ${d.bacNgan(x)}`); assert(d.bacNgan(d.bacDu(x)) === d.bacDu(x) && d.bacDu(x).replace(/\u00A0/g, ' ') === x, `bacDu ${x} → ${d.bacDu(x)}`); }
    assert(d.bacDu('RP2 + M') === 'RP2\u00A0+\u00A0M', 'dấu cách không ngắt');
    bang(['Report 1', 'Report 2 → Report 1', 'RP4+M', 'Report 4 + Meeting CX/GĐCN', 'RP5'].map((x) => d.bacNgan(x)), ['RP 1.1', 'RP 1.2 → RP 1.1', 'RP 2.1 + M', 'RP 2.1 + M', 'RP 2.2'], 'tên cũ');
    bang([d.nhanBacGon('RP2 + M'), d.veGiBaoPh({ nhan: 'RP1', viPham: true })], ['RP2\u00A0+\u00A0M', 'Vi phạm · RP1'], 'nhãn');
    bang([d.khongTangBac('rp_1', 1), d.khongTangBac('rp_2_meeting', 3), d.BAC_CO_MEETING.includes('rp_2_meeting')], [true, false, true], 'luật theo bậc');
  });

  // ---------------------------------------------------------------- đi hết thang
  check('Đ69-3 · HV RF đi hết thang RP1 › WL1 › RP2 + M › WL2 › RP 3.1 › RP 3.2: mã, tên, bậc kế, việc báo PH mang đúng tên; WL thiếu thư bị chặn', thu(() => {
    const sid = emMoi(), ra: string[] = [];
    assert(hs(sid).rf === true && hs(sid).keTiep.nhan === 'RP1' && tenThang(hs(sid)) === 'RP1 › WL1 › RP2 + M › WL2 › RP 3.1', tenThang(hs(sid)));
    for (let i = 0; i < 6; i++) {
      if (i === 1) { const [vp] = ghiVp(sid); assert(/^400 .*WL/.test(loi(() => xu.xacNhanXuLy(gvcn, sid, { violationIds: [vp], performedOn: TODAY, taoMoi: true }))), 'WL1 không thư'); }
      const m = nang(sid); ra.push(`${m.kind}:${m.nhan}`);
      assert(hs(sid).bacNhan === RF[i] && (i === 5 || hs(sid).keTiep.nhan === RF[i + 1]), `${i}: ${hs(sid).bacNhan} → ${hs(sid).keTiep.nhan}`);
      assert(one('SELECT nhan FROM viec_bao_ph WHERE measure_id = ?', m.id).nhan === RF[i], `việc báo PH lần ${i}`);
    }
    bang(ra, ['rp_1:RP1', 'wl_1:WL1', 'rp_2_meeting:RP2 + M', 'wl_2:WL2', 'report_7:RP 3.1', 'report_8:RP 3.2'], 'các lần');
  }));
  check('Đ69-4 · RP2 + M sinh Xếp lịch meeting + Kết quả meeting với PH như RP 2.1 + M; mô tả của TVV, GVCN nói đúng tên bậc', thu(() => {
    const [a, b] = [emMoi('RF'), emMoi('LT1')];
    for (const s of [a, b]) lam(() => xu.khaiBac(gvcn, s, { bac: 3, ghiChu: 'WL1 theo hồ sơ cũ' }));
    ghiVp(a); const xem = lam(() => gv.xemGiaoViec(gvcn, 'xu_ly', a)).moTaTuDong as string;
    assert(/RP2 \+ M\*\* \(bậc kế\)/.test(xem) && /xếp lịch để CX\/GĐCN meeting với PH/.test(xem) && /RP2, có meeting với CX/.test(xem), xem);
    const [ma, mb] = [nang(a), nang(b)];
    const phan = (m: any) => all('SELECT phan, trang_thai FROM meeting_phan WHERE xu_ly_id = ? ORDER BY phan', m.id);
    bang(phan(ma), phan(mb), 'phần meeting'); assert(phan(ma).length === 2, 'đủ hai phần');
    const v = one('SELECT id FROM viec_bao_ph WHERE measure_id = ?', ma.id).id, tvv = loadPrincipal(TVV);
    assert(/xử lý lần này: RP2, có meeting với CX\. CVXL xếp lịch meeting\.$/.test(lam(() => gv.xemGiaoViec(tvv, 'bao_ph', v)).moTaTuDong), 'mô tả TVV');
    const viec = (lam(() => myWork(tvv, {})).items as any[]).find((x) => x.key.includes(`${v}`) && x.studentId === a);
    assert(viec && /Vi phạm · RP2 \+ M/.test(viec.tieuDe), JSON.stringify(viec?.tieuDe));
  }));

  // ---------------------------------------------------------------- chuyển lộ trình, dữ liệu cũ
  /** Ảnh chụp mọi thứ một lần đổi tên không được đụng: việc, họp, tin, thẻ, và các cột khác của lần xử lý. */
  const chupQuanh = () => JSON.stringify([...['viec_bao_ph', 'meeting_phan', 'notifications', 'yeu_cau_duyet', 'tasks', 'viec_xu_ly', 'violations', 'y_thuc_khai_bac', 'journey_events', 'audit_logs'].map((b) => all(`SELECT * FROM ${b} ORDER BY rowid`)),
    all('SELECT * FROM discipline_measures ORDER BY id').map(({ kind, kind_goc, ...x }) => x)]);
  check('Đ69-5 · Lên bản: HV RF đang RP 1.1, RP 1.2 → RP1 (kế WL1); RP 2.1 + M, RP 2.2 → RP2 + M (kế WL2); chỉ đổi tên, không nâng, không việc, không tin; chạy lại không đổi; trả lại được', thu(() => {
    const ca = [[['report_1'], 'RP1', 'WL1'], [['report_1', 'report_2'], 'RP1', 'WL1'], [['report_4_meeting'], 'RP2 + M', 'WL2'], [['report_1', 'report_5'], 'RP2 + M', 'WL2'], [['wl_1'], 'WL1', 'RP2 + M']] as [string[], string, string][];
    const hv = ca.map(([kinds]) => { const s = emMoi(); kinds.forEach((k) => lanCu(s, k)); return s; }), lt = emMoi('LT1'); lanCu(lt, 'report_2');
    const truoc = chupQuanh(), kindCu = JSON.stringify(all('SELECT id, kind FROM discipline_measures ORDER BY id')), ra = lenBan();
    assert(ra.length === 1 && chupQuanh() === truoc, 'chỉ `kind` đổi');
    ca.forEach(([kinds, ten, ke], i) => { const h = hs(hv[i]); bang([h.bacNhan, h.keTiep.nhan, tenThang(h), h.dongThoiGian.filter((x: any) => x.loai === 'xu-ly').length], [ten, ke, 'RP1 › WL1 › RP2 + M › WL2 › RP 3.1', kinds.length], kinds.join()); });
    bang(hs(hv[1]).dongThoiGian.filter((x: any) => x.loai === 'xu-ly').map((x: any) => x.nhan), ['RP1', 'RP1'], 'hai lần cũ vẫn là hai lần');
    bang([hs(lt).bacNhan, hs(lt).dongThoiGian.find((x: any) => x.loai === 'xu-ly').nhan], ['RP 1.2', 'RP 1.2'], 'lộ trình khác giữ tên');
    const sau = JSON.stringify(all('SELECT id, kind, kind_goc FROM discipline_measures ORDER BY id')); assert(lenBan().length === 0 && JSON.stringify(all('SELECT id, kind, kind_goc FROM discipline_measures ORDER BY id')) === sau, 'chạy lại');
    conn.exec('UPDATE discipline_measures SET kind = kind_goc, kind_goc = NULL WHERE kind_goc IS NOT NULL'); assert(JSON.stringify(all('SELECT id, kind FROM discipline_measures ORDER BY id')) === kindCu, 'trả lại');
  }));
  check('Đ69-5b · HV RF có lần cũ ở lộ trình khác, hoặc đã khai RP 1.2, RP 2.2: bậc của HV theo tên RF, lần của lộ trình khác giữ tên; việc báo PH đang mở, mô tả máy ghi theo tên mới', thu(() => {
    const s = emMoi(null), cu = one("SELECT * FROM learning_cycles WHERE student_id = ? AND status = 'active'", s); lanCu(s, 'report_2', cu.id);
    conn.prepare("UPDATE learning_cycles SET status = 'completed' WHERE id = ?").run(cu.id); const cot = Object.keys(cu).filter((k) => k !== 'id');
    conn.prepare(`INSERT INTO learning_cycles (${cot.join(',')}) VALUES (${cot.map(() => '?').join(',')})`).run(...cot.map((k) => (k === 'seq' ? cu.seq + 1 : k === 'route' ? 'RF' : k === 'status' ? 'active' : cu[k])));
    lenBan(); const h = hs(s); bang([h.bac, h.bacNhan, h.keTiep.nhan, h.dongThoiGian.find((x: any) => x.loai === 'xu-ly').nhan], [1, 'RP1', 'WL1', 'RP 1.2'], 'lớp thường RP 1.2 → RF');
    const cy = one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", s).id;
    for (const [bac, moi, ten, ke] of [[2, 1, 'RP1', 'WL1'], [5, 4, 'RP2 + M', 'WL2']]) {
      conn.prepare('DELETE FROM y_thuc_khai_bac WHERE student_id = ?').run(s); conn.prepare("INSERT INTO y_thuc_khai_bac (student_id, chuoi_cycle_id, bac, ghi_chu, khai_boi, khai_luc) VALUES (?, ?, ?, 'khai cũ', ?, ?)").run(s, cy, bac, gvcn.userId, `${addDays(TODAY, -5)}T03:00:00.000Z`); xoaNho();
      const k = hs(s); bang([k.bac, k.khai.bac, k.bacNhan, k.keTiep.nhan], [moi, moi, ten, ke], `khai ${bac}`);
    }
    /* Khai cũ RP 2.2 (nay RP2 + M): GVCN xin hạ, Head duyệt, thẻ không tự đóng vì số bậc cũ. */
    const g = lam(() => xu.suaKhaiBac(gvcn, s, { bac: 3, ghiChu: 'Hồ sơ giấy mới WL1', bacCu: 4, bacDangCo: 4 })); assert(hs(s).khai.cho?.id === g.yeuCauId, 'thẻ còn chờ');
    lam(() => yc.duyetYeuCau(head, g.yeuCauId)); bang(hs(s).bacNhan, 'WL1', 'sau duyệt');
    /* Việc báo PH đang mở + câu máy ghi của lần cũ. */
    const b = emMoi('LT1'); nang(b); const m2 = nang(b), viec = () => one('SELECT * FROM viec_bao_ph WHERE measure_id = ?', m2.id), v0 = viec(), note = lan(m2.id).note; assert(/^\*\*RP 1\.2\*\*/.test(note), note);
    conn.prepare("UPDATE learning_cycles SET route = 'RF' WHERE student_id = ?").run(b); xoaNho();
    bang(viec(), v0, 'việc giữ nguyên người, hạn'); const tvv = loadPrincipal(TVV), x = (lam(() => myWork(tvv, {})).items as any[]).find((i) => i.key.includes(`${v0.id}`) && i.studentId === b);
    assert(x && /Vi phạm · RP1/.test(x.tieuDe) && !/RP 1\.2/.test(JSON.stringify(x)), JSON.stringify(x)); assert(!/RP 1\.2/.test(JSON.stringify(lam(() => xu.xemXuLy(gvcn, m2.id)))), JSON.stringify(lam(() => xu.xemXuLy(gvcn, m2.id))));
    const g2 = lam(() => gv.xemGiaoViec(tvv, 'bao_ph', v0.id)); assert(/RP1/.test(g2.moTaTuDong) && !/RP 1\.2/.test(JSON.stringify(g2)), JSON.stringify(g2));
    const cd = JSON.stringify(lam(() => hs(b, head))); assert(!/RP 1\.[12]/.test(cd), cd.slice(0, 1500));
  }));
  check('Đ69-5c · Đổi lộ trình đang học sang RF rồi Hoàn tác: tên lần xử lý đi theo lộ trình, về đúng như trước; RF sang LT cũng vậy; không sinh việc báo PH, meeting', thu(() => {
    const kinds = (s: number) => all('SELECT kind, kind_goc FROM discipline_measures WHERE student_id = ? ORDER BY id', s), dem = () => [one('SELECT COUNT(*) n FROM viec_bao_ph').n, one('SELECT COUNT(*) n FROM meeting_phan').n];
    const cy = (s: number) => one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", s).id;
    const a = emMoi('LT1'); for (const k of ['report_1', 'report_2', 'report_5']) lanCu(a, k); const t0 = kinds(a), n0 = dem();
    const x = lam(() => dl.doiLoTrinh(P.admin, cy(a), { route: 'RF' })); bang(kinds(a).map((r) => r.kind), ['rp_1', 'rp_1', 'rp_2_meeting'], 'LT → RF'); bang([hs(a).bacNhan, hs(a).keTiep.nhan], ['RP2 + M', 'WL2'], 'bậc');
    lam(() => dl.hoanTacDoiLoTrinh(P.admin, cy(a), x.dao)); bang(kinds(a), t0, 'Hoàn tác'); bang(hs(a).bacNhan, 'RP 2.2', 'bậc cũ');
    const b = emMoi('RF'); nang(b); lanCu(b, 'report_2'); lenBan(); const t1 = kinds(b), n1 = dem(), y = lam(() => dl.doiLoTrinh(P.admin, cy(b), { route: 'LT1' })); bang([kinds(b).map((r) => r.kind), hs(b).bacNhan], [['report_1', 'report_2'], 'RP 1.2'], 'RF → LT: lần cũ về mã cũ');
    lam(() => dl.hoanTacDoiLoTrinh(P.admin, cy(b), y.dao)); bang([kinds(b).map((r) => r.kind), hs(b).bacNhan], [t1.map((r) => r.kind), 'RP1'], 'Hoàn tác về RF'); assert(dem()[1] === n0[1] && dem()[0] === n1[0], 'không việc mới');
  }));
  check('Đ69-6 · Lớp thường sang RF giữ bậc rồi đi tiếp thang RF; LT sang RF đặt lại từ đầu như nay (N36)', thu(() => {
    const sang = (truoc: string | null) => {
      const s = emMoi(truoc), cu = one("SELECT * FROM learning_cycles WHERE student_id = ? AND status = 'active'", s); lanCu(s, 'report_1', cu.id);
      bang([hs(s).bacNhan, hs(s).keTiep.nhan], ['RP 1.1', 'RP 1.2'], 'trước khi sang');
      conn.prepare("UPDATE learning_cycles SET status = 'completed' WHERE id = ?").run(cu.id);
      const cot = Object.keys(cu).filter((k) => k !== 'id');
      conn.prepare(`INSERT INTO learning_cycles (${cot.join(',')}) VALUES (${cot.map(() => '?').join(',')})`).run(...cot.map((k) => (k === 'seq' ? cu.seq + 1 : k === 'route' ? 'RF' : k === 'status' ? 'active' : cu[k])));
      xoaNho(); const h = hs(s); return [h.bac, h.bacNhan, h.keTiep.nhan, tenThang(h)];
    };
    bang(sang(null), [1, 'RP1', 'WL1', 'RP1 › WL1 › RP2 + M › WL2 › RP 3.1'], 'lớp thường → RF');
    bang(sang('LT1'), [0, null, 'RP1', 'RP1 › WL1 › RP2 + M › WL2 › RP 3.1'], 'LT → RF');
  }));
  check('Đ69-7 · Lớp có cả RF và LT: bảng lớp, dòng HV, Công việc mỗi HV một thang; LT giữ y như cũ', thu(() => {
    const [a, b] = [emMoi('RF'), emMoi('LT1')]; for (const s of [a, b]) { nang(s); ghiVp(s, 3); }
    const bg = lam(() => board.bangYThucLop(gvcn, LOP)), e = (s: number) => bg.emLop.find((x: any) => x.studentId === s);
    bang([e(a).bacNhan, e(a).bacKe, e(b).bacNhan, e(b).bacKe], ['RP1', 'WL1', 'RP 1.1', 'RP 1.2'], 'bảng lớp');
    const vc = (s: number) => (lam(() => myWork(gvcn, {})).items as any[]).find((x) => x.key === `yt_xu_ly:${s}`);
    assert(vc(a).bac === 'WL1' && /bậc kế tiếp: WL1$/.test(vc(a).tieuDe) && vc(b).bac === 'RP 1.2' && /bậc kế tiếp: RP 1\.2$/.test(vc(b).tieuDe), JSON.stringify([vc(a), vc(b)]));
    const l = lam(() => lo.loYThucLop(gvcn, LOP)), el = (s: number) => l.em.find((x: any) => x.studentId === s);
    bang([el(a).rf, el(a).bacNhan, el(a).keTiep.nhan, el(b).rf, el(b).keTiep.nhan], [true, 'RP1', 'WL1', false, 'RP 1.2'], 'bảng khai bậc');
    conn.prepare("UPDATE learning_cycles SET route = 'RF' WHERE student_id = ?").run(b); conn.prepare("UPDATE classes SET status = 'finished', finished_at = ? WHERE id = ?").run(TODAY, LOP); xoaNho();
    const cu = lam(() => board.bangYThucLop(P.admin, LOP)); assert(cu.daKetThuc === true && cu.emLop.find((x: any) => x.studentId === b).bacNhan === 'RP1', `lớp đã kết thúc: ${JSON.stringify(cu.emLop.find((x: any) => x.studentId === b))}`);
  }));

  // ---------------------------------------------------------------- khai bậc
  check('Đ69-8 · Khai bậc: RF không có RP 1.2, RP 2.2; lô cả lớp mỗi HV theo thang của mình; thẻ sửa bậc ghi tên RF', thu(() => {
    const [a, b, c] = [emMoi('RF'), emMoi('LT1'), emMoi('RF')];
    for (const bac of [2, 5]) assert(/^400 .*lộ trình RF/i.test(loi(() => xu.khaiBac(gvcn, a, { bac, ghiChu: 'x' }))), `RF khai ${bac}: ${loi(() => xu.khaiBac(gvcn, a, { bac, ghiChu: 'x' }))}`);
    const r = lam(() => lo.loCapBac(gvcn, LOP, { em: [{ studentId: a, bac: 1 }, { studentId: b, bac: 2 }, { studentId: c, bac: 2 }] })).em;
    bang(r.map((x: any) => [x.ok, x.nhan ?? null]), [[true, 'RP1'], [true, 'RP 1.2'], [false, null]], 'lô trộn hai thang');
    lanCu(c, 'report_2'); assert(/^400 .*lộ trình RF/i.test(loi(() => xu.khaiBac(gvcn, c, { bac: 2, ghiChu: 'RP 1.2 cũ' }))), 'HV RF từng ở RP 1.2 cũng khai RP1');
    const g = lam(() => xu.suaKhaiBac(gvcn, a, { bac: 4, ghiChu: 'Hồ sơ giấy có RP2', bacCu: 1 }));
    const the = lam(() => yc.hopChoDuyet(head, {})).the.find((x: any) => x.id === g.yeuCauId);
    assert(/RP1 → RP2 \+ M/.test(the.tieuDe) && /lần xử lý kế tiếp: WL2/.test(the.neuDuyet), JSON.stringify([the.tieuDe, the.neuDuyet]));
    lam(() => yc.duyetYeuCau(head, g.yeuCauId)); bang([hs(a).bacNhan, hs(a).keTiep.nhan], ['RP2 + M', 'WL2'], 'sau duyệt');
  }));

  // ---------------------------------------------------------------- Sửa cấp bậc không làm mất bậc đang có
  const THANG = addDays(TODAY, -40).slice(0, 7), LD = 'Ghi lại đúng tháng xử lý';
  const khaiCua = (s: number) => one('SELECT bac, thang, ghi_chu, khai_boi, khai_luc, sua_boi, sua_luc FROM y_thuc_khai_bac WHERE student_id = ?', s);
  /** HV khai "Chưa có xử lý vi phạm" rồi bị xử lý một lần: bậc khai 0, bậc đang có 1. Mốc khai lùi một phút để lần xử lý chắc chắn đứng sau. */
  const luiMoc = (s: number) => { const l = (x: string | null) => (x ? new Date(Date.parse(x) - 60_000).toISOString() : null), k = khaiCua(s); conn.prepare('UPDATE y_thuc_khai_bac SET khai_luc = ?, sua_luc = ? WHERE student_id = ?').run(l(k.khai_luc), l(k.sua_luc), s); xoaNho(); };
  const daNang = (route: string | null, khai = 0) => { const s = emMoi(route); lam(() => xu.khaiBac(gvcn, s, { bac: khai, ghiChu: 'Khai đầu khoá' })); luiMoc(s); nang(s);
    conn.prepare('UPDATE discipline_measures SET created_at = ? WHERE student_id = ?').run(`${addDays(TODAY, -1)}T03:00:00.000Z`, s); return s; };   // giờ ghi thật muộn hơn ngày thử, `chan` của Huỷ quyết định so hai mốc đó
  const bacCua = (s: number) => [hs(s).bac, hs(s).bacNhan, hs(s).keTiep.nhan];
  const the = (id: number) => one('SELECT * FROM yeu_cau_duyet WHERE id = ?', id);
  const quet = () => lam(() => yc.quetYeuCau(TODAY));
  const DUONG = ['RF', 'LT1', null] as (string | null)[], RP1 = (r: string | null) => (r === 'RF' ? [1, 'RP1', 'WL1'] : [1, 'RP 1.1', 'RP 1.2']);
  check('Đ69-14 · Sửa cấp bậc chỉ đổi tháng: bậc đang có giữ nguyên (GVCN gửi rồi Head duyệt · Head sửa thẳng · thẻ hết hạn tự chốt · cả lớp) ở RF, FT, lớp thường', thu(() => {
    for (const r of DUONG) {
      const gui = { bac: 1, thang: THANG, ghiChu: LD, bacCu: 0, bacDangCo: 1 }, [a, b, c, e, f] = [0, 0, 0, 0, 0].map(() => daNang(r)); bang(bacCua(a), RP1(r), `${r} trước`);
      const ga = lam(() => xu.suaKhaiBac(gvcn, a, gui)); assert(ga.guiDuyet, 'gửi Head'); lam(() => yc.duyetYeuCau(head, ga.yeuCauId));
      lam(() => xu.suaKhaiBac(head, b, gui));
      const gc = lam(() => xu.suaKhaiBac(gvcn, c, gui)); conn.prepare('UPDATE yeu_cau_duyet SET han_duyet = ? WHERE id = ?').run(addDays(TODAY, -1), gc.yeuCauId); quet(); assert(the(gc.yeuCauId).trang_thai === 'tu_dong' && the(gc.yeuCauId).ly_do_dong !== d.LY_DO_SUA_KHAI_LECH, `tự chốt: ${JSON.stringify(the(gc.yeuCauId))}`);
      const mot = (s: number) => ({ studentId: s, bac: 1, thang: THANG, luc: hs(s).khai.luc, bacDangCo: 1 }), k1 = lam(() => lo.loCapBac(head, LOP, { em: [mot(e)] })).em[0], k2 = lam(() => lo.loCapBac(gvcn, LOP, { em: [mot(f)], ghiChu: LD })).em[0];
      assert(k1.ok && k2.ok && k2.guiDuyet, JSON.stringify([k1, k2])); lam(() => yc.duyetYeuCau(head, k2.ycId));
      for (const [ten, s] of Object.entries({ duyet: a, head: b, tuChot: c, loHead: e, loGvcn: f })) { bang(bacCua(s), RP1(r), `${r} ${ten}`); assert(khaiCua(s).thang === THANG, `${ten}: tháng ${khaiCua(s).thang}`); }
    }
  }));
  check('Đ69-15 · Trang cũ gửi lại bậc khai cũ thấp hơn bậc đang có → 409, không ghi gì; bậc panel thấy khác bậc thật → 409; hạ bậc có chủ ý vẫn hạ; chưa đổi gì thì không gửi', thu(() => {
    const a = daNang('LT1'), k0 = JSON.stringify(khaiCua(a)), cu = { bac: 0, thang: THANG, ghiChu: LD, bacCu: 0 };
    for (const p of [gvcn, head]) { assert(/^409 /.test(loi(() => xu.suaKhaiBac(p, a, cu))), `trang cũ: ${loi(() => xu.suaKhaiBac(p, a, cu))}`); assert(/^409 /.test(loi(() => xu.suaKhaiBac(p, a, { ...cu, bacDangCo: 0 }))), 'lệch bậc đang có'); }
    for (const p of [gvcn, head]) for (const x of [{}, { bacDangCo: 0 }]) { const k = lam(() => lo.loCapBac(p, LOP, { em: [{ studentId: a, bac: 0, thang: THANG, luc: hs(a).khai.luc, ...x }], ghiChu: LD })).em[0]; assert(!k.ok && k.ma === 409, JSON.stringify(k)); }
    assert(JSON.stringify(khaiCua(a)) === k0 && !hs(a).khai.cho, 'không ghi gì'); bang(bacCua(a), [1, 'RP 1.1', 'RP 1.2'], 'bậc giữ');
    assert(/^400 Chưa đổi gì/.test(loi(() => xu.suaKhaiBac(gvcn, a, { bac: 1, ghiChu: LD, bacCu: 0, bacDangCo: 1 }))), 'đúng bậc đang có, không đổi tháng');
    const g = lam(() => xu.suaKhaiBac(gvcn, a, { bac: 0, ghiChu: 'Xử lý nhầm, xin hạ', bacCu: 0, bacDangCo: 1 })); lam(() => yc.duyetYeuCau(head, g.yeuCauId)); bang(hs(a).bac, 0, 'GVCN xin hạ, Head duyệt');
    const b = daNang('RF', 3); bang(hs(b).bacNhan, 'RP2 + M', 'trước'); lam(() => xu.suaKhaiBac(head, b, { bac: 1, ghiChu: 'Hạ theo hồ sơ', bacCu: 3, bacDangCo: 4 })); bang(bacCua(b), [1, 'RP1', 'WL1'], 'Head hạ thẳng');
    const c = daNang('RF', 6); bang(hs(c).bacNhan, 'RP 3.1', 'quá WL2'); lam(() => xu.suaKhaiBac(head, c, { bac: 7, thang: THANG, ghiChu: LD, bacCu: 6, bacDangCo: 7 })); bang([hs(c).bac, khaiCua(c).thang], [7, THANG], 'RP 3.1 chỉ đổi tháng');
    assert(/^400 /.test(loi(() => xu.suaKhaiBac(head, c, { bac: 8, ghiChu: LD, bacCu: 7, bacDangCo: 7 }))), 'không khai vượt bậc đang có quá WL2');
  }));
  check('Đ69-16 · Thẻ Head ghi bậc đang có → bậc xin; thẻ gửi trước bản này hiện như cũ', thu(() => {
    const a = daNang('RF'), g = lam(() => xu.suaKhaiBac(gvcn, a, { bac: 3, ghiChu: 'Hồ sơ giấy có WL1', bacCu: 0, bacDangCo: 1 })), xem = () => lam(() => yc.hopChoDuyet(head, {})).the.find((x: any) => x.id === g.yeuCauId);
    assert(xem().tieuDe === 'Sửa cấp bậc · RP1 → WL1' && xem().truong.ht[0] === 'RP1', JSON.stringify(xem()));
    const tuyen = JSON.stringify(lam(() => xu.yThucHocVien(gvcn, a)).khai.cho); assert(/"bac":3/.test(tuyen), tuyen);
    const b = emMoi('LT1'); lam(() => xu.khaiBac(gvcn, b, { bac: 1, ghiChu: 'x' })); const h = lam(() => xu.suaKhaiBac(gvcn, b, { bac: 2, ghiChu: 'Thẻ gửi từ trước', bacCu: 1 }));
    conn.prepare("UPDATE yeu_cau_duyet SET du_lieu = json_remove(du_lieu, '$.bacDangCo') WHERE id = ?").run(h.yeuCauId); xoaNho(); assert(lam(() => yc.hopChoDuyet(head, {})).the.find((x: any) => x.id === h.yeuCauId).tieuDe === 'Sửa cấp bậc · RP 1.1 → RP 1.2', 'thẻ cũ');
    lam(() => yc.duyetYeuCau(head, h.yeuCauId)); bang(hs(b).bacNhan, 'RP 1.2', 'thẻ cũ duyệt được');
  }));
  check('Đ69-17 · Thẻ đang chờ mà HV có thêm một lần xử lý xong: thẻ tự đóng, báo người gửi; duyệt và tự chốt không làm mất lần đó; thẻ gửi từ trang cũ (xin đúng bậc khai) cũng tự đóng', thu(() => {
    for (const r of DUONG) for (const kieu of ['quét', 'duyệt', 'hết hạn', 'thẻ cũ']) {
      const a = daNang(r), g = lam(() => xu.suaKhaiBac(gvcn, a, { bac: kieu === 'thẻ cũ' ? 1 : 0, thang: THANG, ghiChu: 'Xin sửa lại bậc', bacCu: 0, bacDangCo: 1 }));
      if (kieu === 'thẻ cũ') conn.prepare("UPDATE yeu_cau_duyet SET du_lieu = json_set(json_remove(du_lieu, '$.bacDangCo'), '$.bac', 0) WHERE id = ?").run(g.yeuCauId);
      else { conn.prepare('UPDATE yeu_cau_duyet SET tao_luc = ? WHERE id = ?').run(new Date(Date.now() - 30_000).toISOString(), g.yeuCauId); nang(a); }
      const truoc = bacCua(a), cho = hs(a).khai.cho; assert(cho === null, `${kieu}: hồ sơ thôi báo chờ`);
      if (kieu === 'hết hạn') conn.prepare('UPDATE yeu_cau_duyet SET han_duyet = ? WHERE id = ?').run(addDays(TODAY, -1), g.yeuCauId);
      if (kieu === 'duyệt') assert(loi(() => yc.duyetYeuCau(head, g.yeuCauId)) !== 'không ném', 'duyệt thẻ lệch'); else quet();
      const y = the(g.yeuCauId); bang([y.trang_thai, y.ly_do_dong], ['tu_dong', d.LY_DO_SUA_KHAI_LECH], `${r} ${kieu}`); bang(bacCua(a), truoc, `${r} ${kieu}: bậc`); assert(truoc[0] === (kieu === 'thẻ cũ' ? 1 : r === 'RF' ? 3 : 2), JSON.stringify(truoc));
      assert(one("SELECT COUNT(*) n FROM notifications WHERE user_id = ? AND title LIKE '%Tự đóng: %' AND (entity_id = ? OR dedup_key LIKE ?)", gvcn.userId, g.yeuCauId, `%${g.yeuCauId}%`).n > 0, `${kieu}: báo người gửi`);
    }
    /* Lần "không nâng bậc" xen giữa không đổi bậc: thẻ vẫn sống. */
    const b = daNang('RF', 3), g = lam(() => xu.suaKhaiBac(gvcn, b, { bac: 3, ghiChu: 'Xin hạ về WL1', bacCu: 3, bacDangCo: 4 })), [vp] = ghiVp(b); lam(() => xu.xacNhanXuLy(gvcn, b, { violationIds: [vp], performedOn: TODAY, taoMoi: true, khongNang: true })); quet();
    assert(the(g.yeuCauId).trang_thai === 'cho', 'không nâng: thẻ còn'); lam(() => yc.duyetYeuCau(head, g.yeuCauId)); bang(hs(b).bacNhan, 'WL1', 'duyệt hạ');
  }));
  check('Đ69-18 · Hoàn tác Sửa cấp bậc (một HV · cả lớp · Head huỷ quyết định) trả đúng bậc và dòng khai như trước', thu(() => {
    for (const r of DUONG) {
      const [a, b, c] = [0, 0, 0].map(() => daNang(r)), k = [a, b, c].map((s) => JSON.stringify(khaiCua(s))), gui = { bac: 3, thang: THANG, ghiChu: LD, bacCu: 0, bacDangCo: 1 };
      lam(() => xu.suaKhaiBac(head, a, gui)); bang(hs(a).bac, 3, 'đã sửa'); lam(() => lo.hoanTacCapBacEm(head, a, { bac: 3 }));
      const kq = lam(() => lo.loCapBac(head, LOP, { em: [{ studentId: b, bac: 3, thang: THANG, luc: hs(b).khai.luc, bacDangCo: 1 }] })).em[0]; assert(kq.ok, JSON.stringify(kq)); const h = lam(() => lo.loHoanTacCapBac(head, LOP, { em: [{ studentId: b, bac: 3, truoc: kq.truoc }] })).em[0]; assert(h.ok, JSON.stringify(h));
      const g = lam(() => xu.suaKhaiBac(gvcn, c, gui)); lam(() => yc.duyetYeuCau(head, g.yeuCauId)); lam(() => yc.huyQuyetDinh(head, g.yeuCauId));
      [a, b, c].forEach((s, i) => { bang(bacCua(s), RP1(r), `${r} ${['một HV', 'cả lớp', 'huỷ quyết định'][i]}`); assert(JSON.stringify(khaiCua(s)) === k[i], `${r} ${i}: ${JSON.stringify(khaiCua(s))} ≠ ${k[i]}`); });
    }
  }));
  check('Đ69-19 · Luật tự đóng thẻ tính bậc bằng SQL khớp bậc của hồ sơ, cho mọi HV đã khai', thu(() => {
    const s = [daNang('RF'), daNang('LT1'), daNang('RF', 6), daNang(null, 2)]; lanCu(s[1], 'report_5'); lenBan();
    const ds = all(`SELECT k.student_id s, k.chuoi_cycle_id c, ${tt.BAC_DANG_CO_SQL('k')} b FROM y_thuc_khai_bac k`), tr = lam(() => tt.trangThaiYThuc(ds.map((x) => x.s), TODAY));
    const lech = ds.filter((x) => { const e = tr.get(x.s); return e?.khai?.cycleId === x.c && d.bacTheoThang(x.b, e.rf) !== e.bac; }); assert(ds.length >= 4 && !lech.length, JSON.stringify(lech.slice(0, 5)));
  }));
  check('Đ69-20 · Web: Sửa cấp bậc chọn sẵn, đánh dấu, so "chưa đổi gì" theo bậc đang có và gửi bậc panel đã thấy', () => {
    const w = (f: string) => readFileSync(`web/src/modules/yThuc/${f}`, 'utf8'), mot = w('KhaiBacPanel.tsx'), lop = w('KhaiBacLoPanel.tsx');
    assert(/: laSua && d\?\.khai \? d\.bac : null/.test(mot) && /cu=\{laSua && d\.khai \? d\.bac : null\}/.test(mot) && /chuaDoi = canDuyet && !!d\.khai && bac === d\.bac/.test(mot) && /bacDangCo: d\.bac/.test(mot), 'panel một HV');
    assert(/bacDangCo: /.test(lop) && !/bacMoi\[e\.studentId\] !== e\.capBac\.khai/.test(lop), 'panel cả lớp');
  });

  /* ---- PTA rà mã Đ69 */
  const lanCuoi = (s: number) => one("SELECT id FROM discipline_measures WHERE student_id = ? AND status = 'done' ORDER BY id DESC", s).id as number;
  const thuHoi = (s: number) => lam(() => xu.thuHoiXuLy(head, lanCuoi(s), { lyDo: 'Bấm nhầm bậc này' }));
  const chiThang = (s: number, bac = hs(s).bac) => ({ bac, thang: THANG, ghiChu: LD, bacCu: hs(s).khai.bac, bacDangCo: hs(s).bac });
  check('Đ69-21 · Chỉ đổi tháng không xác nhận lại bậc: thu hồi lần xử lý sau đó thì bậc về đúng, mọi đường lưu; HV đã quá WL2 cũng vậy', thu(() => {
    for (const r of [...DUONG, 'quá WL2'] as (string | null)[]) {
      const khai = r === 'quá WL2' ? 6 : 0, hv = [0, 0, 0, 0, 0].map(() => daNang(khai ? 'RF' : r, khai)), [a, b, c, e, f] = hv, k0 = hv.map(khaiCua);
      lam(() => xu.suaKhaiBac(head, a, chiThang(a)));
      const gb = lam(() => xu.suaKhaiBac(gvcn, b, chiThang(b))); lam(() => yc.duyetYeuCau(head, gb.yeuCauId));
      const gc = lam(() => xu.suaKhaiBac(gvcn, c, chiThang(c))); conn.prepare('UPDATE yeu_cau_duyet SET han_duyet = ? WHERE id = ?').run(addDays(TODAY, -1), gc.yeuCauId); quet();
      const mot = (s: number) => ({ studentId: s, bac: hs(s).bac, thang: THANG, luc: hs(s).khai.luc, bacDangCo: hs(s).bac });
      const k1 = lam(() => lo.loCapBac(head, LOP, { em: [mot(e)] })).em[0], k2 = lam(() => lo.loCapBac(gvcn, LOP, { em: [mot(f)], ghiChu: LD })).em[0]; assert(k1.ok && k2.guiDuyet, JSON.stringify([k1, k2])); lam(() => yc.duyetYeuCau(head, k2.ycId));
      hv.forEach((s, i) => { const ten = `${r} đường ${i}`, k = khaiCua(s);
        bang([k.thang, k.bac, k.sua_luc, k.sua_boi, hs(s).bac], [THANG, khai, k0[i].sua_luc, k0[i].sua_boi, khai + 1], `${ten}: chỉ tháng đổi`);
        thuHoi(s); bang([hs(s).bac, khaiCua(s).thang], [khai, THANG], `${ten}: sau thu hồi`); });
    }
  }));
  check('Đ69-22 · Chỉ đổi tháng rồi Hoàn tác (một HV · cả lớp · Head huỷ quyết định), kể cả khi đã có lần xử lý mới; GVCN không Hoàn tác được lần khai đã có Head sửa', thu(() => {
    for (const [r, khai] of [['RF', 0], ['LT1', 0], ['RF', 6]] as [string, number][]) {
      const hv = [0, 0, 0, 0].map(() => daNang(r, khai)), [a, b, c, e] = hv, k0 = hv.map((s) => JSON.stringify(khaiCua(s))), bac = khai + 1;
      lam(() => xu.suaKhaiBac(head, a, chiThang(a))); lam(() => lo.hoanTacCapBacEm(head, a, { bac }));
      const kq = lam(() => lo.loCapBac(head, LOP, { em: [{ studentId: b, bac, thang: THANG, luc: hs(b).khai.luc, bacDangCo: bac }] })).em[0]; assert(kq.ok, JSON.stringify(kq));
      const h = lam(() => lo.loHoanTacCapBac(head, LOP, { em: [{ studentId: b, bac: kq.bac, truoc: kq.truoc }] })).em[0]; assert(h.ok, JSON.stringify(h));
      const g = lam(() => xu.suaKhaiBac(gvcn, c, chiThang(c))); lam(() => yc.duyetYeuCau(head, g.yeuCauId)); lam(() => yc.huyQuyetDinh(head, g.yeuCauId));
      lam(() => xu.suaKhaiBac(head, e, chiThang(e))); nang(e); const sau = hs(e).bac; lam(() => lo.hoanTacCapBacEm(head, e, { bac })); bang(hs(e).bac, sau, 'lần mới còn tính');
      hv.forEach((s, i) => { assert(JSON.stringify(khaiCua(s)) === k0[i], `${r} ${khai} đường ${i}: ${JSON.stringify(khaiCua(s))} ≠ ${k0[i]}`); if (s !== e) bang(hs(s).bac, bac, `đường ${i}`); });
      assert(/^400 /.test(loi(() => lo.hoanTacCapBacEm(head, a, { bac: 5 }))), 'không hoàn tác lần thứ hai');
    }
    const s = emMoi('LT1'); lam(() => xu.khaiBac(gvcn, s, { bac: 1, ghiChu: 'Khai đầu khoá' })); const g = lam(() => xu.suaKhaiBac(gvcn, s, chiThang(s))); lam(() => yc.duyetYeuCau(head, g.yeuCauId));
    assert(/^400 /.test(loi(() => lo.hoanTacCapBacEm(gvcn, s, { bac: 1 }))) && khaiCua(s)?.thang === THANG, 'dòng khai Head vừa duyệt sửa không bị xoá');
    const x = emMoi('LT1'); lam(() => xu.khaiBac(gvcn, x, { bac: 1, ghiChu: 'Khai nhầm' })); lam(() => lo.hoanTacCapBacEm(gvcn, x, { bac: 1 })); assert(!khaiCua(x), 'khai chưa ai sửa: Hoàn tác xoá như cũ');
    /* Dòng khai còn mã thang thường (bậc 2) của HV RF: đổi tháng không đụng, Hoàn tác được. */
    const y = emMoi(); lam(() => xu.khaiBac(gvcn, y, { bac: 1, ghiChu: 'x' })); conn.prepare('UPDATE y_thuc_khai_bac SET bac = 2 WHERE student_id = ?').run(y); const ky = JSON.stringify(khaiCua(y));
    lam(() => xu.suaKhaiBac(head, y, chiThang(y))); bang([khaiCua(y).bac, khaiCua(y).thang, hs(y).bacNhan], [2, THANG, 'RP1'], 'mã cũ'); lam(() => lo.hoanTacCapBacEm(head, y, { bac: 1 })); assert(JSON.stringify(khaiCua(y)) === ky, 'về như trước');
  }));
  check('Đ69-23 · Lùi bản khi đã có lần xử lý RF ghi sau khi lên bản: không còn mã thang RF nào, lần cũ về đúng mã cũ', thu(() => {
    const a = emMoi(); lanCu(a, 'report_2'); lanCu(a, 'report_5'); lenBan(); const b = emMoi(); for (let i = 0; i < 3; i++) nang(b);
    conn.exec(LUI_DOT69); xoaNho();
    bang(all('SELECT kind FROM discipline_measures WHERE student_id IN (?, ?) ORDER BY student_id, id', a, b).map((x) => x.kind), ['report_2', 'report_5', 'report_1', 'wl_1', 'report_4_meeting'], 'mã sau khi lùi');
    assert(!one("SELECT 1 FROM discipline_measures WHERE kind IN ('rp_1', 'rp_2_meeting') OR kind_goc IS NOT NULL") && !one("SELECT 1 FROM sqlite_master WHERE name = 'trg_lo_trinh_rf_bac'"), 'sạch');
  }));
  const doiRoute = (s: number, r: string | null) => { conn.prepare("UPDATE learning_cycles SET route = ? WHERE student_id = ? AND status = 'active'").run(r, s); xoaNho(); };
  check('Đ69-24 · Head duyệt / từ chối đề xuất, rồi HV đổi sang hoặc rời RF, rồi Head huỷ quyết định: huỷ được, mã theo lộ trình bây giờ', thu(() => {
    for (const [tu, den, kindTu, kindDen] of [['LT1', 'RF', 'report_4_meeting', 'rp_2_meeting'], ['RF', 'LT1', 'rp_2_meeting', 'report_4_meeting']]) for (const cach of ['duyệt', 'từ chối']) {
      const a = emMoi(tu), v = lam(() => xu.deXuat(gvcn, a, { kind: kindTu, violationIds: ghiVp(a, 3), note: 'Vi phạm nặng, xin xử lý khác', taoMoi: true })); lam(() => xu.guiDeXuat(gvcn, v.id, { taoMoi: true }));
      const id = one("SELECT id FROM yeu_cau_duyet WHERE loai = 'y_thuc' AND doi_tuong_id = ?", v.id).id; lam(() => (cach === 'duyệt' ? yc.duyetYeuCau(head, id) : yc.tuChoiYeuCau(head, id, 'Chưa đủ căn cứ để vượt bậc')));
      doiRoute(a, den); bang(lan(v.id).kind, kindDen, 'mã theo lộ trình mới'); const l = loi(() => yc.huyQuyetDinh(head, id));
      bang([l, lan(v.id).status, lan(v.id).kind, the(id).trang_thai], ['không ném', 'cho_duyet', kindDen, 'cho'], `${tu} → ${den}, ${cach}`);
    }
  }));
  const xemThe = (id: number, xem = 'cho') => lam(() => yc.hopChoDuyet(head, { xem })).the.find((x: any) => x.id === id);
  check('Đ69-25 · Thẻ đang chờ đọc tên bậc theo lộ trình bây giờ; thẻ đã quyết giữ như lúc quyết', thu(() => {
    const gui = (r: string | null) => { const s = daNang(r, 0); return [s, lam(() => xu.suaKhaiBac(gvcn, s, { bac: 4, ghiChu: 'Hồ sơ giấy có bậc cao hơn', bacCu: 0, bacDangCo: 1 })).yeuCauId as number]; };
    const LT = 'Sửa cấp bậc · RP 1.1 → RP 2.1 + M', R = 'Sửa cấp bậc · RP1 → RP2 + M';
    for (const [tu, den, cu, moi] of [['LT1', 'RF', LT, R], ['RF', 'LT1', R, LT]]) for (const cach of ['duyệt', 'từ chối']) {
      const [s, id] = gui(tu); assert(xemThe(id).tieuDe === cu, xemThe(id).tieuDe); doiRoute(s, den); assert(xemThe(id).tieuDe === moi, `đang chờ, đã sang ${den}: ${xemThe(id).tieuDe}`);
      lam(() => (cach === 'duyệt' ? yc.duyetYeuCau(head, id) : yc.tuChoiYeuCau(head, id, 'Chưa đủ căn cứ để đổi bậc'))); doiRoute(s, tu);
      assert(xemThe(id, 'da-xu-ly').tieuDe === moi, `đã ${cach}: ${xemThe(id, 'da-xu-ly').tieuDe}`);
    }
    /* Thẻ thu hồi còn chờ (gửi trước N125, thẻ ghi sẵn lộ trình lúc gửi): lượt đọc kế áp ngay → chữ lúc chờ đọc ở định nghĩa thẻ, sau đó ở Đã xử lý. */
    const dn = dinhNghiaCua('thu_hoi_y_thuc');
    for (const [tu, den, cu, moi] of [['RF', 'LT1', 'RP1', 'RP 1.1'], ['LT1', 'RF', 'RP 1.1', 'RP1']]) {
      const s = emMoi(tu); nang(s); const m = nang(s), id = xinThuHoiCho(conn, gvcn, m.id, 'Xin thu hồi từ trước'); conn.prepare('UPDATE yeu_cau_duyet SET du_lieu = json_patch(du_lieu, ?) WHERE id = ?').run(JSON.stringify({ bacVe: 1, soViPham: 1, rf: tu === 'RF' }), id);
      const cho = () => lam(() => dn.moTa(the(id), { homNay: TODAY, hocVien: new Map(), lop: new Map(), nguoi: new Map(), them: dn.nap(conn, [the(id)]) })).neuDuyet, co = (chu: string, x: string) => chu.includes(`bậc về ${x},`);
      assert(co(cho(), cu), cho()); doiRoute(s, den); assert(co(cho(), moi), `thu hồi, sang ${den}: ${cho()}`);
      quet(); doiRoute(s, tu); const xong = xemThe(id, 'da-xu-ly')?.neuDuyet ?? `không thấy thẻ: ${JSON.stringify(the(id))}`; assert(co(xong, moi), `thu hồi đã áp: ${xong}`);
    }
  }));
  check('Đ69-26 · Thẻ gửi trước bản này (không ghi bậc đang có): hiện bậc đang có, không tự đóng, duyệt xong vẫn ghi đúng', thu(() => {
    for (const [r, ten, xin, b] of [['RF', 'RP1', 'RP1', 1], ['LT1', 'RP 1.1', 'RP 1.1', 1], ['RF', 'RP1', 'WL1', 3]] as [string, string, string, number][]) {
      const s = daNang(r), g = lam(() => xu.suaKhaiBac(gvcn, s, { bac: b, thang: THANG, ghiChu: LD, bacCu: 0, bacDangCo: 1 }));
      conn.prepare("UPDATE yeu_cau_duyet SET du_lieu = json_remove(du_lieu, '$.bacDangCo', '$.rf'), tao_luc = ? WHERE id = ?").run(new Date().toISOString(), g.yeuCauId); quet();   // giờ gửi thật: ngày thử lùi hơn giờ ghi của lần xử lý
      const x = xemThe(g.yeuCauId); assert(x?.tieuDe === `Sửa cấp bậc · ${ten} → ${xin}` && x.truong.ht[0] === ten, JSON.stringify(x));
      lam(() => yc.duyetYeuCau(head, g.yeuCauId)); bang([hs(s).bac, xemThe(g.yeuCauId, 'da-xu-ly').tieuDe], [b, `Sửa cấp bậc · ${ten} → ${xin}`], 'duyệt');
      lam(() => yc.huyQuyetDinh(head, g.yeuCauId)); quet(); bang([the(g.yeuCauId).trang_thai, hs(s).bac], ['cho', 1], 'huỷ quyết định: thẻ về chờ, không tự đóng');
    }
  }));
  check('Đ69-27 · Khôi phục lần xử lý từ Thùng rác: mã theo lộ trình bây giờ, cả hai chiều; bản chụp trước khi lên bản cũng vậy', thu(() => {
    const ca: [string, string, string, string, boolean][] = [['LT1', 'RF', 'report_2', 'rp_1', false], ['RF', 'LT1', 'rp_2_meeting', 'report_4_meeting', false], ['RF', 'RF', 'report_5', 'rp_2_meeting', true]];
    for (const [tu, den, kind, mong, cu] of ca) {
      const s = emMoi(tu); lanCu(s, kind); const id = one('SELECT id FROM discipline_measures WHERE student_id = ?', s).id;
      conn.prepare("UPDATE discipline_measures SET status = 'huy', updated_at = ? WHERE id = ?").run(`${addDays(TODAY, -5)}T03:00:00.000Z`, id); lam(() => tqh.tuyenQuaHanChiNhanh(MB, TODAY));
      const m = one("SELECT id FROM thung_rac WHERE loai = 'xu_ly' AND doi_tuong_id = ? ORDER BY id DESC", id); assert(m && !lan(id), 'vào Thùng rác');
      if (cu) conn.prepare(`UPDATE thung_rac SET du_lieu = replace(du_lieu, ',"kind_goc":null', '') WHERE id = ?`).run(m.id);
      doiRoute(s, den); const k = lam(() => rac.khoiPhucRac(head, m.id)); bang(lan(k.doiTuongId).kind, mong, `${tu} → ${den}`);
      if (tu !== den) { doiRoute(s, tu); bang(lan(k.doiTuongId).kind, kind, 'đổi lộ trình lại thì mã về như cũ'); }
    }
    /* Cả HV về từ Thùng rác, bản chụp trước khi lên bản (mã thang thường ở lộ trình RF). */
    const s = emMoi(); lanCu(s, 'report_1'); lanCu(s, 'report_5'); const x = lam(() => xoaHv.xoaHocVien(P.admin, s)); const k = lam(() => rac.khoiPhucRac(P.admin, x.thungRacId));
    bang([hs(k.doiTuongId).bacNhan, all('SELECT kind FROM discipline_measures WHERE student_id = ? ORDER BY id', k.doiTuongId).map((r) => r.kind)], ['RP2 + M', ['rp_1', 'rp_2_meeting']], 'HV về từ Thùng rác');
  }));

  // ---------------------------------------------------------------- qua Head
  check('Đ69-9 · Vượt bậc và Không nâng bậc của RF qua Head: bậc kế (WL1) không phải vượt, RP2 + M là vượt; mã thang thường bị từ chối; thẻ, meeting, bậc đúng', thu(() => {
    const a = emMoi(); nang(a); const vp = ghiVp(a, 3), dx = (kind: string, ds: number[]) => xu.deXuat(gvcn, a, { kind, violationIds: ds, note: 'Vi phạm nặng, xin xử lý khác', taoMoi: true });
    for (const k of ['wl_1', 'report_1', 'report_2', 'report_4_meeting']) assert(/^400 /.test(loi(() => dx(k, vp))), `${k}: ${loi(() => dx(k, vp))}`);
    const n = lam(() => dx('rp_1', vp)); assert(n.nhan === d.TEN_KHONG_NANG, n.nhan);
    lam(() => xu.guiDeXuat(gvcn, n.id, { taoMoi: true }));
    const the = (id: number) => lam(() => yc.hopChoDuyet(head, {})).the.find((x: any) => x.doiTuongId === id || x.id === one("SELECT id FROM yeu_cau_duyet WHERE loai = 'y_thuc' AND doi_tuong_id = ? ORDER BY id DESC", id).id);
    const t1 = the(n.id); assert(/Giữ RP1/.test(JSON.stringify(t1.truong)) && /WL1/.test(JSON.stringify(t1.truong)), JSON.stringify(t1));
    lam(() => yc.duyetYeuCau(head, t1.id)); bang([hs(a).bacNhan, one('SELECT COUNT(*) n FROM meeting_phan WHERE xu_ly_id = ?', n.id).n], ['RP1', 0], 'không nâng: giữ RP1, không meeting');
    const vp2 = ghiVp(a, 3), v = lam(() => dx('rp_2_meeting', vp2)); lam(() => xu.guiDeXuat(gvcn, v.id, { taoMoi: true }));
    const t2 = the(v.id); assert(/^Vượt bậc · RP2 \+ M$/.test(t2.tieuDe) && /CVXL xếp lịch meeting với PH/.test(t2.neuDuyet), JSON.stringify(t2));
    lam(() => yc.duyetYeuCau(head, t2.id));
    bang([hs(a).bacNhan, hs(a).keTiep.nhan, one('SELECT COUNT(*) n FROM meeting_phan WHERE xu_ly_id = ?', v.id).n], ['RP2 + M', 'WL2', 2], 'vượt: lên RP2 + M, có meeting');
  }));
  check('Đ69-10 · Đổi bậc của lần đã xử lý: RF chỉ đổi trong thang RF', thu(() => {
    const a = emMoi(), m = nang(a), l = lan(m.id), vp = all('SELECT violation_id v FROM measure_violations WHERE measure_id = ?', m.id).map((x) => x.v);
    const doi = (kind: string) => xu.suaLanXuLy(gvcn, m.id, { violationIds: vp, capNhatLuc: l.updated_at ?? l.created_at, kind, note: 'Xin đổi bậc theo hồ sơ' });
    assert(/^400 /.test(loi(() => doi('report_4_meeting'))), 'mã thang thường'); lam(() => doi('rp_2_meeting'));
    const t2 = lam(() => yc.hopChoDuyet(head, {})).the.find((x: any) => /Đổi bậc · RP1 → RP2 \+ M/.test(x.tieuDe)); assert(t2, 'thẻ đổi bậc');
  }));
  check('Đ69-11 · Thu hồi của RF: hộp hỏi và thẻ nói bậc về đúng tên RF, bậc về bậc trước', thu(() => {
    const a = emMoi(); nang(a); const m = nang(a);
    bang(hs(a).bacNhan, 'WL1', 'trước'); const x = lam(() => xu.xemXuLy(gvcn, m.id)); bang([x.bacVe, x.bacVeNhan], [1, 'RP1'], 'bậc về');
    lam(() => xu.thuHoiXuLy(gvcn, m.id, { lyDo: 'Bấm nhầm bậc này' })); bang([hs(a).bacNhan, hs(a).keTiep.nhan], ['RP1', 'WL1'], 'sau thu hồi');
    const b = emMoi('LT1'); nang(b); bang(lam(() => xu.xemXuLy(gvcn, nang(b).id)).bacVeNhan, 'RP 1.1', 'LT như cũ');
  }));

  // ---------------------------------------------------------------- thống kê, Excel, bản Anh
  check('Đ69-12 · Thống kê theo loại, theo bậc và số Excel cộng đủ: RP1 cùng dòng RP 1.1, RP2 + M cùng dòng RP 2.1 + M', thu(() => {
    const loc = { from: addDays(TODAY, -60), to: TODAY, branchId: null, classId: null };
    const dem = () => ({ loai: lam(() => tk.yThucMetric(P.admin, 'bien-phap-theo-loai', loc)), xong: lam(() => tk.yThucMetric(P.admin, 'bien-phap-da-thuc-hien', loc)), bac: lam(() => tk.yThucMetric(P.admin, 'hv-theo-bac', loc)), x: lam(() => pt.yThucPhanTich(P.admin, loc)).bienPhapTheoLoai });
    const cu = dem(), a = emMoi(); nang(a); nang(a); nang(a); const moi = dem();
    const tang = (k: string) => [moi.loai.byKind[k].length - cu.loai.byKind[k].length, (moi.x[k] ?? 0) - (cu.x[k] ?? 0)];
    bang(['report_1', 'wl_1', 'report_4_meeting', 'loai-cu'].map(tang), [[1, 1], [1, 1], [1, 1], [0, 0]], 'mỗi loại');
    assert(moi.loai.ids.length === moi.xong.ids.length && !Object.keys(moi.loai.byKind).some((k) => /^rp_/.test(k)), 'tổng khớp, không thêm dòng');
    assert(moi.bac.byKind['4'].includes(a), 'HV theo bậc: bậc 4');
  }));
  check('Đ69-13 · Chữ mới có bản tiếng Anh; web chọn bậc theo thang của HV; phần giải thích nói thang RF', () => {
    const anh = dichMau('en', 'Lộ trình RF không có bậc RP 1.2 — chọn RP1, WL1, RP2 + M hoặc WL2.'); assert(/^The RF route has no level RP 1\.2/.test(anh), anh);
    const web = (f: string) => readFileSync(`web/src/modules/${f}`, 'utf8');
    for (const f of ['yThuc/XacNhanXuLyPanel.tsx', 'yThuc/KhaiBacPanel.tsx', 'yThuc/KhaiBacLoPanel.tsx']) assert(/thangCua\(|bacChon\(/.test(web(f)) && !/\bTHANG\b/.test(web(f)), `${f} còn dùng thang cứng`);
    assert(/RP1 › WL1 › RP2 \+ M › WL2/.test(web('phanTich/YThucPhoiHop.tsx')) && /RP1 › WL1 › RP2 \+ M › WL2/.test(readFileSync('shared/huongDan/gv.ts', 'utf8')) && /RP1 › WL1 › RP2 \+ M › WL2/.test(readFileSync('shared/huongDan/ql.ts', 'utf8')), 'giải thích');
  });
}
