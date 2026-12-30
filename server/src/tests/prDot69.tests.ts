/**
 * PHÉP KIỂM ĐỢT 69 (N568, chủ SP 30/12): lộ trình RF có thang bậc vi phạm riêng RP1 › WL1 › RP2 + M › WL2 › RP 3.1 › RP 3.2…; lộ trình khác giữ thang N346.
 * Số bậc giữ như cũ (RF bỏ bậc 2 và 5); lần xử lý đã ghi giữ tên lúc ghi. Mọi ca ghi chạy trong giao dịch cuộn lại.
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
  const { boLichTuTao } = await import('./luotThu.ts');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');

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
  /** Lần xử lý đã xong từ trước (dữ liệu cũ). */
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
    bang([dong(2, true), dong(5, true)], ['RP1✓ RP 1.2✓ WL1* RP2 + M WL2 RP 3.1', 'RP1✓ WL1✓ RP2 + M✓ RP 2.2✓ WL2* RP 3.1'], 'RF đang ở bậc cũ RP 1.2, RP 2.2');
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
  check('Đ69-4 · RP2 + M sinh Xếp lịch họp + Kết quả họp với PH như RP 2.1 + M; mô tả của TVV, GVCN nói đúng tên bậc', thu(() => {
    const [a, b] = [emMoi('RF'), emMoi('LT1')];
    for (const s of [a, b]) lam(() => xu.khaiBac(gvcn, s, { bac: 3, ghiChu: 'WL1 theo hồ sơ cũ' }));
    ghiVp(a); const xem = lam(() => gv.xemGiaoViec(gvcn, 'xu_ly', a)).moTaTuDong as string;
    assert(/RP2 \+ M\*\* \(bậc kế\)/.test(xem) && /xếp lịch để CX\/GĐCN gặp PH/.test(xem) && /RP2, có họp với CX/.test(xem), xem);
    const [ma, mb] = [nang(a), nang(b)];
    const phan = (m: any) => all('SELECT phan, trang_thai FROM meeting_phan WHERE xu_ly_id = ? ORDER BY phan', m.id);
    bang(phan(ma), phan(mb), 'phần họp'); assert(phan(ma).length === 2, 'đủ hai phần');
    const v = one('SELECT id FROM viec_bao_ph WHERE measure_id = ?', ma.id).id, tvv = loadPrincipal(TVV);
    assert(/xử lý lần này: RP2, có họp với CX\. BPXL xếp lịch họp\.$/.test(lam(() => gv.xemGiaoViec(tvv, 'bao_ph', v)).moTaTuDong), 'mô tả TVV');
    const viec = (lam(() => myWork(tvv, {})).items as any[]).find((x) => x.key.includes(`${v}`) && x.studentId === a);
    assert(viec && /Vi phạm · RP2 \+ M/.test(viec.tieuDe), JSON.stringify(viec?.tieuDe));
  }));

  // ---------------------------------------------------------------- chuyển lộ trình, dữ liệu cũ
  check('Đ69-5 · HV RF cũ ở RP 1.2 thì bậc kế WL1, ở RP 2.2 thì bậc kế WL2; lần đã ghi giữ tên lúc ghi', thu(() => {
    for (const [kind, ten, ke] of [['report_2', 'RP 1.2', 'WL1'], ['report_5', 'RP 2.2', 'WL2']]) {
      const s = emMoi(); lanCu(s, kind); const h = hs(s);
      bang([h.bacNhan, h.keTiep.nhan, h.dongThoiGian.find((x: any) => x.loai === 'xu-ly').nhan], [ten, ke, ten], kind);
    }
    const s = emMoi(); lanCu(s, 'report_1'); const h = hs(s);
    bang([h.bacNhan, h.keTiep.nhan, h.dongThoiGian.find((x: any) => x.loai === 'xu-ly').nhan], ['RP1', 'WL1', 'RP 1.1'], 'bậc theo thang RF, lần đã ghi giữ tên');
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
    const cu = lam(() => board.bangYThucLop(P.admin, LOP)); assert(cu.daKetThuc === true && cu.emLop.find((x: any) => x.studentId === b).bacNhan === 'RP 1.1', `lớp đã kết thúc: ${JSON.stringify(cu.emLop.find((x: any) => x.studentId === b))}`);
  }));

  // ---------------------------------------------------------------- khai bậc
  check('Đ69-8 · Khai bậc: RF không có RP 1.2, RP 2.2 (HV đang ở đó thì giữ được); lô cả lớp mỗi HV theo thang của mình; thẻ sửa bậc ghi tên RF', thu(() => {
    const [a, b, c] = [emMoi('RF'), emMoi('LT1'), emMoi('RF')];
    for (const bac of [2, 5]) assert(/^400 .*lộ trình RF/i.test(loi(() => xu.khaiBac(gvcn, a, { bac, ghiChu: 'x' }))), `RF khai ${bac}: ${loi(() => xu.khaiBac(gvcn, a, { bac, ghiChu: 'x' }))}`);
    const r = lam(() => lo.loCapBac(gvcn, LOP, { em: [{ studentId: a, bac: 1 }, { studentId: b, bac: 2 }, { studentId: c, bac: 2 }] })).em;
    bang(r.map((x: any) => [x.ok, x.nhan ?? null]), [[true, 'RP1'], [true, 'RP 1.2'], [false, null]], 'lô trộn hai thang');
    lanCu(c, 'report_2'); assert(loi(() => xu.khaiBac(gvcn, c, { bac: 2, ghiChu: 'RP 1.2 cũ' })) === 'không ném', 'HV RF đang ở RP 1.2 khai đúng bậc đó');
    const g = lam(() => xu.suaKhaiBac(gvcn, a, { bac: 4, ghiChu: 'Hồ sơ giấy có RP2', bacCu: 1 }));
    const the = lam(() => yc.hopChoDuyet(head, {})).the.find((x: any) => x.id === g.yeuCauId);
    assert(/RP1 → RP2 \+ M/.test(the.tieuDe) && /lần xử lý kế tiếp: WL2/.test(the.neuDuyet), JSON.stringify([the.tieuDe, the.neuDuyet]));
    lam(() => yc.duyetYeuCau(head, g.yeuCauId)); bang([hs(a).bacNhan, hs(a).keTiep.nhan], ['RP2 + M', 'WL2'], 'sau duyệt');
  }));

  // ---------------------------------------------------------------- qua Head
  check('Đ69-9 · Vượt bậc và Không nâng bậc của RF qua Head: bậc kế (WL1) không phải vượt, RP2 + M là vượt; mã thang thường bị từ chối; thẻ, họp, bậc đúng', thu(() => {
    const a = emMoi(); nang(a); const vp = ghiVp(a, 3), dx = (kind: string, ds: number[]) => xu.deXuat(gvcn, a, { kind, violationIds: ds, note: 'Vi phạm nặng, xin xử lý khác', taoMoi: true });
    for (const k of ['wl_1', 'report_1', 'report_2', 'report_4_meeting']) assert(/^400 /.test(loi(() => dx(k, vp))), `${k}: ${loi(() => dx(k, vp))}`);
    const n = lam(() => dx('rp_1', vp)); assert(n.nhan === d.TEN_KHONG_NANG, n.nhan);
    lam(() => xu.guiDeXuat(gvcn, n.id, { taoMoi: true }));
    const the = (id: number) => lam(() => yc.hopChoDuyet(head, {})).the.find((x: any) => x.doiTuongId === id || x.id === one("SELECT id FROM yeu_cau_duyet WHERE loai = 'y_thuc' AND doi_tuong_id = ? ORDER BY id DESC", id).id);
    const t1 = the(n.id); assert(/Giữ RP1/.test(JSON.stringify(t1.truong)) && /WL1/.test(JSON.stringify(t1.truong)), JSON.stringify(t1));
    lam(() => yc.duyetYeuCau(head, t1.id)); bang([hs(a).bacNhan, one('SELECT COUNT(*) n FROM meeting_phan WHERE xu_ly_id = ?', n.id).n], ['RP1', 0], 'không nâng: giữ RP1, không họp');
    const vp2 = ghiVp(a, 3), v = lam(() => dx('rp_2_meeting', vp2)); lam(() => xu.guiDeXuat(gvcn, v.id, { taoMoi: true }));
    const t2 = the(v.id); assert(/^Vượt bậc · RP2 \+ M$/.test(t2.tieuDe) && /BPXL xếp lịch họp với PH/.test(t2.neuDuyet), JSON.stringify(t2));
    lam(() => yc.duyetYeuCau(head, t2.id));
    bang([hs(a).bacNhan, hs(a).keTiep.nhan, one('SELECT COUNT(*) n FROM meeting_phan WHERE xu_ly_id = ?', v.id).n], ['RP2 + M', 'WL2', 2], 'vượt: lên RP2 + M, có họp');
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
