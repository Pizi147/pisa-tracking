/** PHÉP KIỂM ĐỢT 79a: lỗi bấm thử nhóm Công việc. Hoàn tác "Mở lại" trả nguyên trạng, Hoàn tác "Hoàn thành" rút tin; Nhắc việc; các việc nhỏ. Mọi ca ghi cuộn lại. */
import fs from 'node:fs';
import path from 'node:path';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrDot79aTests(t: any) {
  const { check, assert, conn, P, TODAY, addDays, classId } = t;
  console.log('\nĐợt 79a · Sửa lỗi bấm thử nhóm Công việc');
  const intake: any = await import('../classes/intake.ts'), viol: any = await import('../yThuc/violations.ts'), xu: any = await import('../yThuc/xuLy.ts');
  const gv: any = await import('../worklist/giaoViec.ts'), ht: any = await import('../worklist/hoanThanh.ts'), th: any = await import('../yThuc/tinhHinh.ts');
  const dm: any = await import('../../../shared/domain/index.ts'), vb: any = await import('../../../web/src/modules/yThuc/viecCuaBuoc.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any, all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const lam = <T = any>(fn: () => T): T => { xoaNho(); try { return fn(); } finally { xoaNho(); } };
  const loiCua = (fn: () => unknown): any => { conn.exec('SAVEPOINT l79'); try { lam(fn); return null; } catch (e) { conn.exec('ROLLBACK TO l79'); return e; } finally { conn.exec('RELEASE l79'); xoaNho(); } };
  const bang = (co: unknown, can: unknown, ten: string) => assert(JSON.stringify(co) === JSON.stringify(can), `${ten}: ${JSON.stringify(co)}, cần ${JSON.stringify(can)}`);
  const gvcn = P.coreTeacher, TUAN_TRUOC = addDays(TODAY, -8), LUC = `${TUAN_TRUOC}T03:00:00.000Z`;
  const TVV = one(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN branches b ON b.id = ur.branch_id
      WHERE r.key = 'consultant' AND ur.status = 'active' AND b.code = 'MB' ORDER BY ur.user_id`).id as number, tvv = loadPrincipal(TVV);
  type Loai = 'bao_ph' | 'phoi_hop' | 'tinh_hinh' | 'meeting' | 'nhan_tin';
  const BANG: Record<Loai, string> = { bao_ph: 'viec_bao_ph', phoi_hop: 'sos_coordination_actions', tinh_hinh: 'tinh_hinh_hoc_tap', meeting: 'meeting_phan', nhan_tin: 'viec_nhan_tin' };

  /* Nhật ký thao tác và lịch sử đổi hạn được thêm dòng; mọi bảng khác phải y nguyên. */
  const BO = new Set(['audit_logs', 'ghi_dao', 'viec_han_lan', 'sqlite_sequence']);
  const TEN = all("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE '%_fts%'").map((r) => r.name as string).filter((n) => !BO.has(n));
  const chup = () => new Map(TEN.map((n) => [n, all(`SELECT * FROM "${n}"`).map((r) => JSON.stringify(r)).sort()]));
  const khac = (a: Map<string, string[]>, b: Map<string, string[]>) => TEN.flatMap((n) => {
    const x = new Set(a.get(n)), y = new Set(b.get(n));
    return [...[...x].filter((r) => !y.has(r)).map((r) => `${n} mất ${r.slice(0, 260)}`), ...[...y].filter((r) => !x.has(r)).map((r) => `${n} thêm ${r.slice(0, 260)}`)];
  });

  const kq = (p: any, loai: Loai, id: number, chu = 'Đã làm xong, ghi kết quả đầy đủ') =>
    lam(() => ht.suaKhoiChu(p, loai, id, { khoi: 'ket_qua', noiDung: chu, noiDungCu: lam(() => gv.xemGiaoViec(p, loai, id)).ketQua?.noiDung ?? '' }));
  let seq = 0;
  const em = () => {
    const ten = `D79 ${++seq}`;
    lam(() => intake.commitIntake(P.admin, { classId: classId('MB FT 101'), rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `d79-${ten}` }));
    const sid = one('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    chay('UPDATE students SET consultant_user_id = ? WHERE id = ?', TVV, sid);
    return sid;
  };
  const viecBp = () => {
    const sid = em();
    const v = lam(() => viol.recordViolation(P.subjectTeacher, { studentId: sid, category: 'homework', ten: 'Thiếu bài', occurredOn: addDays(TODAY, -1) }).violation.id as number);
    const mid = lam(() => xu.xacNhanXuLy(gvcn, sid, { violationIds: [v], performedOn: TODAY, performerName: null, note: 'Nhờ TVV báo PH' }).id as number);
    return one('SELECT id FROM viec_bao_ph WHERE measure_id = ?', mid).id as number;
  };
  /** Bước Meeting SOS đủ hai phần còn mở. */
  const hop = () => one(`SELECT k.id kq, x.id xl, k.phoi_hop_id ph FROM meeting_phan k JOIN meeting_phan x ON x.phoi_hop_id = k.phoi_hop_id AND x.phan = 'xep_lich' JOIN sos_coordination_actions a ON a.id = k.phoi_hop_id
      WHERE k.phan = 'ket_qua' AND k.trang_thai = 'mo' AND x.trang_thai = 'mo' AND a.status = 'pending' ORDER BY k.id LIMIT 1`);
  const buocGvcn = () => one(`SELECT id FROM sos_coordination_actions WHERE kind = 'gvcn_meeting' AND status = 'pending' ORDER BY id DESC LIMIT 1`)?.id as number;
  const hoi = () => lam(() => th.guiTinhHinh(tvv, { chieu: 'tvv_gvcn', studentIds: [em()], noiDung: 'HV học trên lớp thế nào?' }).ids[0] as number);
  const nhanTin = () => one("SELECT id FROM viec_nhan_tin WHERE trang_thai = 'mo' LIMIT 1")?.id as number;
  /** Mỗi loại một việc còn mở, kèm người làm. */
  const moiLoai = (): [Loai, number, any, string][] => { const h = hop(); return [['bao_ph', viecBp(), tvv, 'Trao đổi với PH'], ['phoi_hop', buocGvcn(), P.admin, 'GVCN meeting với HV'], ['meeting', h.xl, P.admin, 'Xếp lịch meeting'],
    ['meeting', h.kq, P.admin, 'Kết quả meeting'], ['tinh_hinh', hoi(), gvcn, 'Tình hình học tập'], ['nhan_tin', nhanTin(), P.admin, 'Nhận thông tin']]; };
  /** Lùi việc vừa xong về tuần trước, như việc xong thật từ lâu. */
  const lui = (loai: Loai, id: number) => {
    const ph = loai === 'phoi_hop' ? id : one(`SELECT ${loai === 'bao_ph' || loai === 'meeting' ? 'phoi_hop_id' : 'NULL'} p FROM ${BANG[loai]} WHERE id = ?`, id).p;
    if (ph) chay("UPDATE sos_coordination_actions SET performed_on = ?, updated_at = ? WHERE id = ? AND status = 'done'", TUAN_TRUOC, LUC, ph);
    if (loai === 'meeting') chay("UPDATE meeting_phan SET xong_luc = ? WHERE trang_thai = 'xong' AND phoi_hop_id = ?", LUC, ph);
    if (loai === 'bao_ph') chay('UPDATE viec_bao_ph_lan SET ngay = ?, ghi_luc = ? WHERE viec_id = ?', TUAN_TRUOC, LUC, id);
    if (loai === 'tinh_hinh') chay('UPDATE tinh_hinh_hoc_tap SET tra_loi_luc = ? WHERE id = ?', LUC, id);
    if (loai === 'nhan_tin') chay('UPDATE viec_nhan_tin SET xong_luc = ? WHERE id = ?', LUC, id);
  };

  check('79a-1 · Mở lại rồi Hoàn tác việc xong từ tuần trước: ngày, người làm, kết quả, hạn, tin, mọi bảng y nguyên, cho cả năm loại việc', thu(() => {
    const sai: string[] = [];
    for (const [loai, id, p, ten] of moiLoai()) {
      assert(id, `mẫu: ${ten}`);
      kq(p, loai, id); lam(() => ht.hoanThanhViec(p, loai, id, { xong: true })); lui(loai, id);
      const truoc = chup();
      lam(() => ht.hoanThanhViec(P.admin, loai, id, { xong: false }));
      assert(khac(truoc, chup()).length > 0, `${ten}: Mở lại phải đổi gì đó`);
      const r = lam(() => ht.hoanThanhViec(P.admin, loai, id, { xong: true, nhanh: true }));
      const d = khac(truoc, chup());
      if (d.length) sai.push(`${ten}: ${d.join('\n        ')}`);
      if (!r.hoanThanh.xong) sai.push(`${ten}: trả về chưa xong`);
      /* Lần sau bấm Hoàn thành thật thì là hôm nay, không lấy lại ngày cũ. */
      lam(() => ht.hoanThanhViec(P.admin, loai, id, { xong: false })); if (loai !== 'nhan_tin') kq(P.admin, loai, id, 'Làm lại hôm nay, kết quả mới'); lam(() => ht.hoanThanhViec(P.admin, loai, id, { xong: true }));
      assert(!khac(truoc, chup()).every((x) => !x.startsWith(BANG[loai])), `${ten}: Hoàn thành mới phải ghi lại`);
      if (loai === 'meeting') lam(() => ht.hoanThanhViec(P.admin, loai, id, { xong: false, nhanh: true }));
    }
    assert(!sai.length, sai.join('\n      '));
  }));

  check('79a-2 · Mọi việc đã xong trong dữ liệu mẫu: Mở lại rồi Hoàn tác đều y nguyên', thu(() => {
    const dem: Record<string, number> = {}, sai: string[] = [];
    for (const loai of Object.keys(BANG) as Loai[]) for (const { id } of all(`SELECT id FROM ${BANG[loai]} WHERE ${loai === 'phoi_hop' ? "status = 'done' OR remove_reason_code = 'system_theo_cha'" : "trang_thai = 'xong'"} ORDER BY id DESC LIMIT 60`)) {
      if ((dem[loai] ?? 0) >= 6) break;
      const truoc = chup();
      if (loiCua(() => ht.hoanThanhViec(P.admin, loai, id, { xong: false }))) continue;
      const e = loiCua(() => ht.hoanThanhViec(P.admin, loai, id, { xong: true, nhanh: true })), d = khac(truoc, chup());
      dem[loai] = (dem[loai] ?? 0) + 1;
      if (e || d.length) sai.push(`${loai}:${id} ${e?.message ?? ''} ${d.slice(0, 4).join('\n        ')}`);
    }
    console.log(`      (đã soi: ${JSON.stringify(dem)})`);
    assert((dem.bao_ph ?? 0) > 0 && (dem.phoi_hop ?? 0) > 0 && (dem.meeting ?? 0) > 0, `mẫu ít: ${JSON.stringify(dem)}`);
    assert(!sai.length, `${sai.length} việc: ${sai.slice(0, 5).join('\n      ')}`);
  }));

  check('79a-3 · Đổi tiếp sau Mở lại: tự đổi hạn thì giữ hạn mới và vẫn về ngày cũ; Kết quả vừa sửa, hay người khác vừa làm xong thì báo, không đè; người khác không hoàn tác thay', thu(() => {
    const moiMo = () => { const id = viecBp(); kq(tvv, 'bao_ph', id); lam(() => ht.hoanThanhViec(tvv, 'bao_ph', id, { xong: true })); lui('bao_ph', id); lam(() => ht.hoanThanhViec(tvv, 'bao_ph', id, { xong: false })); return id; };
    const lan = (id: number) => all('SELECT ngay FROM viec_bao_ph_lan WHERE viec_id = ?', id).map((r) => r.ngay), tt = (id: number) => one('SELECT trang_thai t FROM viec_bao_ph WHERE id = ?', id).t;
    const a = moiMo(), han = addDays(TODAY, 9);
    lam(() => gv.suaHan(tvv, 'bao_ph', a, { han, hanCu: lam(() => gv.xemGiaoViec(tvv, 'bao_ph', a)).hanChon }));
    lam(() => ht.hoanThanhViec(tvv, 'bao_ph', a, { xong: true, nhanh: true }));
    bang([tt(a), lan(a), lam(() => gv.xemGiaoViec(tvv, 'bao_ph', a)).han], ['xong', [TUAN_TRUOC], han], 'tự đổi hạn');
    const b = moiMo(); kq(tvv, 'bao_ph', b, 'Chữ vừa sửa sau khi mở lại');
    bang([loiCua(() => ht.hoanThanhViec(tvv, 'bao_ph', b, { xong: true, nhanh: true }))?.status, tt(b), lam(() => gv.xemGiaoViec(tvv, 'bao_ph', b)).ketQua.noiDung], [409, 'mo', 'Chữ vừa sửa sau khi mở lại'], 'sửa Kết quả');
    const c = moiMo(); lam(() => ht.hoanThanhViec(P.admin, 'bao_ph', c, { xong: true }));
    bang([lam(() => ht.hoanThanhViec(tvv, 'bao_ph', c, { xong: true, nhanh: true })).daCo, lan(c)], [true, [TUAN_TRUOC, TODAY]], 'người khác vừa làm xong');
    const d = moiMo(); assert(loiCua(() => ht.hoanThanhViec(P.admin, 'bao_ph', d, { xong: true, nhanh: true }))?.status === 409 && tt(d) === 'mo', 'người khác hoàn tác thay');
  }));

  check('79a-4 · Hoàn thành rồi Hoàn tác, năm lần: tin "đã xong" chưa đọc được rút, mọi loại việc; tin đã đọc giữ', thu(() => {
    const sai: string[] = [];
    for (const [loai, id, p, ten] of moiLoai()) {
      kq(p, loai, id);
      const m0 = one('SELECT MAX(id) m FROM notifications').m as number, moi = () => all('SELECT id, user_id u, title, dedup_key k FROM notifications WHERE id > ?', m0);
      let gui = 0;
      for (let i = 0; i < 5; i++) {
        lam(() => ht.hoanThanhViec(p, loai, id, { xong: true })); gui = Math.max(gui, moi().length);
        lam(() => ht.hoanThanhViec(p, loai, id, { xong: false, nhanh: i % 2 ? true : undefined }));
      }
      assert(gui > 0, `${ten}: mẫu phải có tin`);
      /* Còn lại chỉ được là việc mới sinh theo (Kết quả meeting sau Xếp lịch) và tin "mở lại". */
      const con = moi().filter((n) => !/^(hop-moi|bao-ph-moi|viec-moi)/.test(n.k) && !/mở lại/.test(n.title));
      if (con.length) sai.push(`${ten}: ${con.length} tin: ${con.slice(0, 3).map((n) => `${n.k} | ${n.title}`).join(' ; ')}`);
    }
    assert(!sai.length, sai.join('\n      '));
    const [loai, id, p] = moiLoai()[1];
    kq(p, loai, id); const m0 = one('SELECT MAX(id) m FROM notifications').m as number;
    lam(() => ht.hoanThanhViec(p, loai, id, { xong: true })); chay('UPDATE notifications SET read_at = ? WHERE id > ?', LUC, m0);
    const n = all('SELECT id FROM notifications WHERE id > ?', m0).length;
    lam(() => ht.hoanThanhViec(p, loai, id, { xong: false, nhanh: true }));
    assert(n > 0 && all('SELECT id FROM notifications WHERE id > ?', m0).length === n, 'tin đã đọc');
  }));

  const doc = (f: string) => fs.readFileSync(path.resolve(f), 'utf8');
  check('79a-5 · Hoàn tác "Mở lại": web không gửi ngày, máy chủ tự trả ngày thật', () => {
    for (const f of ['hoanThanhBuoc.tsx', 'KhoiEmBaoPh.tsx', 'PanelBaoPhTvv.tsx', 'KhoiGiaoViec.tsx']) assert(!/&& \{ ngay: |; ngay\?: string|\*\/ ngay\?: string/.test(doc(`web/src/modules/congViec/${f}`)), f);
  });

  check('79a-6 · Nhắc việc: việc chính và việc con SOS của một HV là hai dòng khác chữ; việc con mang tên như ở Công việc', () => {
    const chung = { group: 'phoi_hop_sos', attemptId: 7, attemptNo: 3, studentId: 1, studentName: 'HV Mẫu', classCode: 'MB FT 1', due: TODAY, mine: true, urgency: 'normal' };
    const cha = { ...chung, key: 'sos_cha:7', tieuDe: 'SOS · HV Mẫu', conTong: 4, conXong: 1 }, con = { ...chung, key: 'phoi_hop:9', tieuDe: 'GVCN meeting với HV · HV Mẫu' };
    const chon = { ...chung, key: 'sos_cha:8', tieuDe: 'Chọn bước SOS · HV Mẫu', chonBuoc: true };
    bang([dm.dongNhac(cha).viec ?? null, dm.dongNhac(con).viec, dm.dongNhac(chon).viec ?? null], [null, 'GVCN meeting với HV', null], 'tên việc con');
    bang(dm.dongNhac(con).viec, dm.tenViecDu(con).viec, 'cùng chữ với Công việc');
    bang([dm.dongNhac(con).lop, dm.dongNhac(con).chu], ['MB FT 1', 'HV Mẫu'], 'lớp, HV giữ nguyên');
    assert(/\{viec && <span className="nv-viec" title=\{viec\}>/.test(doc('web/src/modules/platform/NhacViec.tsx')), 'dòng Nhắc việc vẽ tên việc con');
  });

  check('79a-7 · Khung việc mở ở bất kì đâu (Nhắc việc, lớp, hồ sơ, Tổng quan) đều bấm được tên bước, có thanh Bạn cần làm', () => {
    const mb = doc('web/src/modules/congViec/MoBuocTaiCho.tsx'), pv = doc('web/src/modules/congViec/PanelViec.tsx'), td = doc('web/src/modules/congViec/TabTheoDoi.tsx');
    const goc = pv.slice(pv.indexOf('export function PanelViec('), pv.indexOf('function PanelMotViec('));
    assert(/useContext\(MoViecBuoc\) \?/.test(goc) && /<MoBuocTaiCho /.test(goc), 'PanelViec tự có bộ mở bước khi nơi gọi không cấp');
    assert(/export function MoBuocTaiCho/.test(mb) && !/function MoChinhTheoDoi/.test(td) && /<MoBuocTaiCho key=\{khoaTd\(d\)\}/.test(td), 'một bộ mở bước, không hai bản');
  });

  check('79a-8 · Hồ sơ HV gọi bước GVCN theo tên ở Tuyến; mở lại việc của mình không hiện "Đã giao cho bạn"; số ở menu của CX, Lead theo ô chi nhánh như trang', () => {
    assert(!/Đã trao đổi với HV/.test(doc('web/src/modules/yThuc/StudentYThucSection.tsx')), 'tên bước ở hồ sơ');
    const b = (khoa: string, trangThai: string, id = 1) => ({ khoa, trangThai, viec: { loai: 'phoi_hop', id } });
    const nay = [b('a', 'dang'), b('b', 'dang')], sau = (cu: string) => vb.buocMoi(vb.mocBuoc(['a'], [b('a', 'dang'), b('b', cu)], nay, true, true), nay);
    bang([sau('xong'), sau('cho')], [[], ['b']], 'bước đã xong nay mở lại không phải việc vừa giao');
    const q = (nav: Record<string, boolean>, cn: number | null) => dm.duongViecCua({ workSupport: true, ...nav }, cn);
    bang([q({}, 3), q({ workOps: true }, 3), q({ workCx: true }, 3), q({ workLeadBpxl: true }, 3), q({ hvCuaToi: true }, 3), q({ workCx: true }, null)],
      ['/my-work', '/my-work?branchId=3', '/my-work?branchId=3', '/my-work?branchId=3', '/my-work?branchId=3', '/my-work'], 'đường số ở menu');
    assert(/\.cv-dau:has\(> \.o-cn\) > h1\[title\] \{ flex: 1 1 160px; max-width: max-content; \}/.test(doc('web/src/index.css')), 'tên người dài co lại, nút + Task ở nguyên hàng');
  });
}
