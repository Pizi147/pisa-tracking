/**
 * CHUONG-V2 (chủ SP 11/11, mockup `thiet-ke/2026-11-11-chuong-v2/` duyệt vòng 2): chuông = Việc cần làm (gom theo loại, từ bản `/my-work` của badge)
 * + Cập nhật (tin một chiều của `/notifications`). "Dùng số chung": số chuông = badge Công việc (`summary.canLamNgay`).
 *  · V2-1 tên loại ở web (`NHAN_LOAI_VIEC`) = `GROUP_META.label` máy chủ, đủ mọi loại.
 *  · V2-2 mọi vai: tổng các dòng loại = `summary.viec`; quá hạn + hôm nay = `summary.canLamNgay` (số chuông = badge).
 *  · V2-3 tin việc (loại "Cần làm" cũ của `thongBao.ts`) không vào Cập nhật — trừ Báo QL (`bao_len`) / bị từ chối (`duyet_tu_choi`): tin cho người xin / QL biết.
 *  · V2-4 tách kết quả tin + nhóm ngày.
 *  · V2-5 web: chuông không tự tải `/notifications` khi mở trang (chỉ khi hộp mở), không GET `/my-work` riêng (nhận bản của App).
 *  · V2-6 rà 02/12: tin việc ẩn lọc trước khi cắt 50 dòng; loại đã bỏ chuông (`huy_vang`, `cham_cheo_qua_han`) không hiện, migrate đánh dấu đã đọc một lần.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export async function runPrChuongV2Tests(t: any) {
  const { check, assert, conn } = t;
  console.log('\nCHUONG-V2 · chuông: Việc cần làm theo loại + Cập nhật');
  const d: any = await import('../../../shared/domain/index.ts');
  const { myWork, NHOM_VIEC_TVV } = await import('../worklist/mywork.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const tb: any = await import('../platform/thongBao.ts');
  const { migratePrChuongTinBo } = await import('../migrate/prChuongTinBo.ts');
  const { demoToday } = await import('../demoConfig.ts');
  const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
  const nguon = (f: string) => fs.readFileSync(path.join(ROOT, f), 'utf8');

  check('CHUONG-V2-1 · tên loại việc ở chuông = GROUP_META.label (đủ mọi loại)', () => {
    const src = nguon('server/src/worklist/mywork.ts');
    const khoi = src.slice(src.indexOf('const GROUP_META'), src.indexOf('};', src.indexOf('const GROUP_META')));
    const cap = [...khoi.matchAll(/^\s{2}([a-z_]+): \{[\s\S]*?label: '([^']+)'/gm)].map((m) => [m[1], m[2]] as const);
    assert(cap.length >= 20, `đọc được ${cap.length} loại`);
    const lech = cap.filter(([k, nhan]) => d.NHAN_LOAI_VIEC[k] !== nhan).map(([k, nhan]) => `${k}: "${d.NHAN_LOAI_VIEC[k]}" ≠ "${nhan}"`);
    assert(lech.length === 0, lech.join(' · '));
  });

  check('CHUONG-V2-2 · mọi vai: Σ dòng loại = summary.viec, Σ(quá hạn + hôm nay) = summary.canLamNgay (số chuông = badge Công việc)', () => {
    const nguoi = conn.prepare(`SELECT MIN(u.id) AS id, r.key FROM users u JOIN user_roles ur ON ur.user_id = u.id AND ur.status = 'active' JOIN roles r ON r.id = ur.role_id
      WHERE u.status = 'active' AND u.deleted_at IS NULL GROUP BY r.key`).all() as any[];
    assert(nguoi.length >= 4, `seed có ${nguoi.length} vai`);
    let coViec = 0;
    for (const { id, key } of nguoi) {
      xoaNho();
      const p = loadPrincipal(id);
      /* cùng nhánh `GET /my-work` không tham số: TVV (không quyền Công việc) đọc nhóm việc TVV. */
      const kq: any = p.roleKeys.includes('consultant') && !p.roleKeys.some((r: string) => r === 'manager' || r === 'teacher' || r === 'admin')
        ? myWork(p, { chiNhom: NHOM_VIEC_TVV }) : myWork(p, {});
      if (!kq.dong) continue;
      const loai = d.gomViecChuong(kq.dong, demoToday());
      const n = loai.reduce((a: number, l: any) => a + l.n, 0), gap = loai.reduce((a: number, l: any) => a + l.quaHan + l.ganHan, 0);
      const tab = d.gomViecTheoTab(kq.dong, demoToday()).reduce((a: number, l: any) => a + l.quaHan + l.ganHan, 0);
      assert(tab === kq.summary.canLamNgay, `${key}#${id}: N148 Σ tab chuông (quá hạn + gần hạn) ${tab} ≠ số chuông ${kq.summary.canLamNgay}`);
      assert(n === kq.summary.viec, `${key}#${id}: Σ loại ${n} ≠ summary.viec ${kq.summary.viec}`);
      /* GD-9 [XM-9a]: đầu trang Công việc của GV / TVV đếm CÙNG hàm (`dongCuaToi` → `demDongViec`) — việc làm thay có trong danh sách nhưng không tính. */
      assert(d.demDongViec(d.dongCuaToi(kq.dong)).n === n, `${key}#${id}: đầu Công việc ${d.demDongViec(d.dongCuaToi(kq.dong)).n} ≠ chuông ${n}`);
      assert(gap === kq.summary.canLamNgay, `${key}#${id}: Σ quá hạn + gần hạn ${gap} ≠ canLamNgay ${kq.summary.canLamNgay}`);
      assert(loai.every((l: any) => l.ten && l.ten !== l.loai), `${key}#${id}: có loại chưa có tên — ${loai.filter((l: any) => l.ten === l.loai).map((l: any) => l.loai)}`);
      if (n) coViec++;
    }
    assert(coViec >= 2, `ít nhất 2 vai có việc trong seed (có ${coViec})`);
    xoaNho();
  });

  check('CHUONG-V2-3 · tin việc ("Cần làm" cũ) không vào Cập nhật; Báo QL / bị từ chối / tin một chiều thì vào', () => {
    const src = nguon('server/src/platform/thongBao.ts');
    const kinds = [...(src.match(/const KIND_CAN_LAM = \[([\s\S]*?)\]/)?.[1] ?? '').matchAll(/'([a-z_]+)'/g)].map((m) => m[1]);
    assert(kinds.length >= 10, `đọc được ${kinds.length} loại Cần làm`);
    const giu = new Set(['bao_len', 'duyet_tu_choi', 'sos']);   // sos: gắn Case = việc, gắn lượt = tin (kiểm riêng dưới)
    const sot = kinds.filter((k) => !giu.has(k) && !d.laTinViec({ kind: k }));
    assert(sot.length === 0, `loại việc còn lọt vào Cập nhật: ${sot}`);
    assert(d.laTinViec({ kind: 'sos', entity_type: 'sos_case' }) && !d.laTinViec({ kind: 'sos', entity_type: 'assessment_attempt' }), 'sos: Case = việc, lượt = tin');
    for (const k of ['bao_len', 'duyet_tu_choi', 'duyet_ket_qua', 'transfer_in', 'doi_lich_lop', 'case_dong_gv', 'discipline_de_biet']) {
      assert(!d.laTinViec({ kind: k }), `${k} phải ở Cập nhật`);
    }
    assert(d.laViecTuTin({ kind: 'dang_ky', con_viec: 1 }) && !d.laViecTuTin({ kind: 'dang_ky', con_viec: 0 }), 'đăng ký chờ duyệt → dòng việc; đã duyệt → không');
  });

  check('CHUONG-V2-4 · tách kết quả tin (chữ + màu) và nhóm ngày Xem tất cả', () => {
    const a = d.tachTin({ kind: 'duyet_ket_qua', title: 'Yêu cầu Đổi Target · Nguyễn Minh An · Đã duyệt' });
    assert(a.kq?.tone === 'ok' && a.kq.chu === 'Đã duyệt' && a.chu === 'Đổi Target · Nguyễn Minh An', JSON.stringify(a));
    const b = d.tachTin({ kind: 'duyet_tu_choi', title: 'Yêu cầu Xin dời MT3 · Trịnh Quốc Bảo · Bị từ chối: trùng lịch' });
    assert(b.kq?.tone === 'bad' && b.chu === 'Xin dời MT3 · Trịnh Quốc Bảo — trùng lịch', JSON.stringify(b));
    const c = d.tachTin({ kind: 'transfer_in', title: 'Lê Gia Hân chuyển vào lớp MB FT 101' });
    assert(c.kq === null && c.chu === 'Lê Gia Hân chuyển vào lớp MB FT 101', JSON.stringify(c));
    assert(d.tachTin({ kind: 'lenh_loi', title: 'Chưa thi hành được' }).kq?.tone === 'bad', 'tin lỗi → Lỗi');
    const homNay = '2026-11-12';   // thứ Năm
    const nn = (iso: string) => d.nhomNgayTin(iso, homNay);
    assert(nn('2026-11-12T02:00:00Z') === 'hom-nay' && nn('2026-11-11T09:00:00Z') === 'hom-qua' && nn('2026-11-09T03:00:00Z') === 'tuan-nay'
      && nn('2026-11-08T03:00:00Z') === 'truoc', `nhóm ngày: ${['12', '11', '09', '08'].map((x) => nn(`2026-11-${x}T03:00:00Z`))}`);
    assert(d.soViecMoi(['a', 'b', 'c'], new Set(['a'])) === 2 && d.soViecMoi(['a'], null) === 0, 'mới: so với tập đã thấy; máy chưa từng mở → 0');
  });

  check('CHUONG-V2-5 · web: chuông nhận bản `/my-work` + `/yeu-cau/dem` của App, `/notifications` chỉ tải khi hộp mở; localStorage bọc try/catch', () => {
    const hd = nguon('web/src/modules/platform/Header.tsx'), hop = nguon('web/src/modules/platform/HopChuong.tsx'), app = nguon('web/src/App.tsx');
    assert(!hd.includes("'/notifications'") && !hd.includes("'/my-work'"), 'Header không tự GET /notifications hay /my-work');
    assert(/openMenu === 'notif' && <HopChuong /.test(hd), 'hộp (và GET /notifications) chỉ gắn khi chuông mở');
    assert(!hop.includes("'/my-work'") && hop.includes("useApi<any[]>('/notifications')"), 'HopChuong không GET /my-work');
    /* AUDIT-1611 BADGE-NHE: + `onMoChuong` (mở chuông → bản ≥ 60 s thì tải lại một lần). */
    assert(/<Header viec=\{viecGv\} dem=\{dem\} so=\{so\} onMoChuong=\{/.test(app), 'App truyền bản badge (viecGv, dem, so)');
    const ls = [...hop.matchAll(/localStorage\.\w+\(/g)].length, tc = [...hop.matchAll(/try \{ [^\n]*localStorage/g)].length;
    assert(ls >= 2 && ls === tc, `localStorage ${ls} lần, trong try ${tc}`);
  });

  check('GD-9 · chuông: bấm một loại → Công việc ĐÚNG TAB (cả tab, mockup ⑤ G2) — Báo cáo PH → Vận hành, Bàn giao → Hồ sơ & lộ trình; "Trao đổi với PH về kết quả Test", Xử lý vi phạm, Phối hợp SOS → Ý thức & Phối hợp; không dòng Chấm Speaking', () => {
    const tab = { score: 'cham-diem', no_plan: 'case-hoc-thuat', ghi_ket_qua_pa: 'case-hoc-thuat', yt_xu_ly: 'y-thuc', phoi_hop_sos: 'y-thuc', phoi_hop: 'y-thuc', bao_cao_ph: 'van-hanh', ban_giao: 'ho-so' };   // CV-M1: Bàn giao ở Hồ sơ & lộ trình › Chuyển lớp
    for (const [l, k] of Object.entries(tab)) assert(d.nhomViecCua(l) === k, `${l} → ${d.nhomViecCua(l)}, cần ${k}`);
    assert(/demDongViec\(laQuanLy \? (?:items|ds) : dongCuaToi\((?:items|ds)\)\)/.test(nguon('web/src/modules/congViec/HoTroHocVienTab.tsx')), '[XM-9a] đầu Công việc GV phải đếm dongCuaToi (cùng chuông)');
    const hop = nguon('web/src/modules/platform/HopChuong.tsx');
    assert(/chv-con-duoi/.test(hop) && /\.chv-con-duoi \{ -webkit-mask-image/.test(nguon('web/src/index.css')), 'vùng cuộn chuông: lớp mờ đáy khi còn dòng (375)');
    /* GD-19 (mockup ⑪ K1): một thanh mỗi TAB (`gomViecTheoTab` — cùng `tabCuaViec` trang Công việc), bấm thanh → `?nhom=<tab>`, TVV theo nhóm TVV. */
    assert(/new URLSearchParams\(\{ nhom: tab \}\)/.test(hop) && !/new URLSearchParams\(\{ loai: /.test(hop), 'chuông chưa mở đúng tab (còn ?loai= lọc riêng loại)');
    assert(/gomViecTheoTab\(\(viec\?\.dong/.test(hop) && !/viecQuanLy/.test(hop), 'CV-M1: mọi vai cùng năm nhóm — cùng hàm trang Công việc');
    const tabs = d.gomViecTheoTab([{ key: 'a', group: 'score', urgency: 'overdue', mine: true, studentId: 1, con: null }, { key: 'b', group: 'yt_xu_ly', urgency: 'today', mine: true, studentId: 2, con: null },
      { key: 'c', group: 'ban_giao', urgency: 'normal', mine: true, studentId: null, con: null }, { key: 'score:9|cc', group: 'score', urgency: 'overdue', mine: true, studentId: null, con: null }] as any);
    assert(tabs.map((x: any) => `${x.tab}:${x.n}:${x.quaHan}:${x.ganHan}`).join() === 'cham-diem:1:1:0,y-thuc:1:0:1,ho-so:1:0:0', JSON.stringify(tabs.map((x: any) => [x.tab, x.n])));
    const cheo = d.gomViecChuong([{ key: 'score:1|cc', group: 'score', urgency: 'overdue', mine: true, studentId: null, con: null }] as any);
    assert(!cheo.length, 'chuông không có dòng Chấm Speaking (việc chung)');
  });

  check('N148 (T19, T29) · chuông / badge = quá hạn + GẦN HẠN theo `mucHan` sẵn có (hôm nay → còn ≤ HAN_GAN_NGAY ngày); không cộng trùng dòng gộp; hạn tạm dừng không vàng; badge vàng rồi đỏ', () => {
    const h = '2026-12-06';
    const v = (key: string, due: string | null, urgency = 'normal', them: object = {}) => ({ key, group: 'cause', urgency, due, mine: true, studentId: Number(key.slice(1)) || 1, con: null, ...them });
    const mai = v('a2', '2026-12-07'), kia = v('a3', '2026-12-08'), xa = v('a4', '2026-12-09'), nay = v('a5', h, 'today'), khong = v('a6', null);
    const tamDung = v('a7', '2026-12-07', 'normal', { choGvSua: true });
    assert(d.HAN_GAN_NGAY === 2 && d.mucHan('2026-12-08', h) === 'sap' && d.mucHan('2026-12-09', h) === 'xa', 'ngưỡng vàng = hàm sẵn có, không ngưỡng mới');
    /* T29: chỉ việc vàng tương lai (mai, ngày kia) → có trong tổng; còn 3 ngày / không hạn / tạm dừng → không. */
    const vang = d.demDongViec([mai, kia, xa, khong, tamDung], h);
    assert(vang.quaHan === 0 && vang.ganHan === 2 && vang.canLamNgay === 2 && vang.n === 5, `chỉ vàng: ${JSON.stringify(vang)}`);
    /* T19: thêm việc đỏ → tổng đúng, có quá hạn (badge đỏ). */
    const do_ = d.demDongViec([mai, kia, nay, v('a8', '2026-12-01', 'overdue')], h);
    assert(do_.quaHan === 1 && do_.ganHan === 3 && do_.canLamNgay === 4, `vàng + đỏ: ${JSON.stringify(do_)}`);
    /* Không có ngày nghiệp vụ → như cũ (chỉ hôm nay) — chỗ gọi chưa truyền ngày không đổi số. */
    assert(d.demDongViec([mai, nay]).canLamNgay === 1, 'không truyền homNay: chỉ đếm hạn hôm nay');
    /* Dòng gộp nhiều HV = MỘT đơn vị (việc gấp nhất đại diện) — không cộng trùng cha / con. */
    const gop = { key: 'gop:score:1', group: 'score', urgency: 'normal', mine: true, studentId: null, due: '2026-12-07',
      con: [{ key: 'score:1', group: 'score', studentId: 11, urgency: 'normal', due: '2026-12-07' }, { key: 'score:2', group: 'score', studentId: 12, urgency: 'normal', due: '2026-12-08' }] };
    assert(d.demDongViec([gop], h).canLamNgay === 1, 'dòng gộp cả lớp = 1');
    /* Cùng một số: chuông theo tab / theo loại · badge tab · ô "Của tôi". */
    const ds = [mai, kia, xa, nay, gop];
    const tong = (gs: any[]) => gs.reduce((a, g) => a + g.quaHan + g.ganHan, 0);
    assert(tong(d.gomViecTheoTab(ds, h)) === 4 && tong(d.gomViecChuong(ds, h)) === 4 && d.badgeTab(ds, h).so === 4 && d.soCuaToi(ds, undefined, h) === 4,
      `một số mọi nơi: tab ${tong(d.gomViecTheoTab(ds, h))} · loại ${tong(d.gomViecChuong(ds, h))} · badge ${d.badgeTab(ds, h).so} · Của tôi ${d.soCuaToi(ds, undefined, h)}`);
    /* Web: badge menu + chấm chuông có nhánh VÀNG (không quá hạn), đỏ khi có quá hạn; đọc đúng `summary.canLamNgay`. */
    const header = nguon('web/src/modules/platform/Header.tsx'), app = nguon('web/src/App.tsx'), css = nguon('web/src/index.css');
    assert(/cham-chuong\$\{so\.quaHan \? ' chv-qua' : ' chv-gan'\}/.test(header) && /\.cham-chuong\.chv-gan \{[^}]*soon/.test(css), 'chấm chuông vàng khi chỉ có gần hạn');
    assert(/so\.quaHan \? 'border-late-line bg-late-bg text-late' : 'border-soon-line bg-soon-bg text-soon'/.test(app), 'badge Công việc vàng khi chỉ có gần hạn');
  });

  check('CHUONG-V2-6 · rà 02/12: tin việc ẩn lọc TRƯỚC khi cắt 50 dòng (tin Cập nhật chưa đọc + đã đọc không bị đẩy ra) · loại đã bỏ chuông (huy_vang N38, cham_cheo_qua_han T18) không hiện; migrate đánh dấu đã đọc một lần', () => {
    const u = (conn.prepare(`SELECT id FROM users WHERE status = 'active' ORDER BY id LIMIT 1`).get() as any).id as number;
    const hv = (conn.prepare(`SELECT id FROM students WHERE status IS NOT 'finished' ORDER BY id LIMIT 1`).get() as any).id as number;
    conn.exec('BEGIN IMMEDIATE');
    try {
      const chen = conn.prepare(`INSERT INTO notifications (user_id, kind, title, entity_type, entity_id, dedup_key, read_at, created_at) VALUES (?, ?, ?, 'student', ?, ?, ?, '2026-09-01T00:00:00Z')`);
      const daDoc = Number(chen.run(u, 'transfer_in', 'V2-6 tin đã đọc', hv, 'v2-6:da-doc', '2026-09-02').lastInsertRowid);
      const tin = Number(chen.run(u, 'transfer_in', 'V2-6 tin Cập nhật', hv, 'v2-6:tin', null).lastInsertRowid);
      const bo = ['huy_vang', 'cham_cheo_qua_han'].map((k) => Number(chen.run(u, k, 'V2-6 ' + k, hv, 'v2-6:' + k, null).lastInsertRowid));
      for (let i = 0; i < tb.THONG_BAO_TOI_DA + 5; i++) chen.run(u, 'nhac_viec', 'V2-6 việc ẩn', hv, 'v2-6:an:' + i, null);   // mới hơn, chưa đọc
      xoaNho();
      const ds = tb.thongBaoCua(u) as any[];
      assert(ds.length <= tb.THONG_BAO_TOI_DA + tb.CAN_LAM_DA_DOC_THEM, ds.length + ' dòng');
      assert(ds.some((n) => n.id === tin), 'tin Cập nhật chưa đọc bị tin việc ẩn đẩy ra');
      assert(ds.some((n) => n.id === daDoc), 'tin Cập nhật đã đọc (Xem tất cả) bị tin việc ẩn đẩy ra');
      assert(!ds.some((n) => bo.includes(n.id)), 'loại đã bỏ chuông vẫn hiện');
      const capNhat = ds.filter((n) => !d.laTinViec(n));
      assert(capNhat.every((n, i) => n.read_at || capNhat.slice(0, i).every((m) => !m.read_at)), 'Cập nhật chưa đọc trước');
      const applied: string[] = [];
      migratePrChuongTinBo(conn, applied);
      const conChua = conn.prepare(`SELECT COUNT(*) AS n FROM notifications WHERE read_at IS NULL AND kind IN ('huy_vang', 'cham_cheo_qua_han')`).get() as any;
      assert(conChua.n === 0 && applied.length === 1 && /\d+ tin cũ/.test(applied[0]), `migrate: còn ${conChua.n} chưa đọc · ${applied.join(' | ')}`);
      const lai: string[] = [];
      migratePrChuongTinBo(conn, lai);
      assert(!lai.length, 'migrate chạy lại phải không đổi');
    } finally { conn.exec('ROLLBACK'); }
  });
  check('TB3-1 · Nhắc việc (N209 4.1): 3 tab Quan trọng (Khẩn · bị trả lại, cả chưa tới hạn) · Hôm nay · Muộn; số = việc KHÁC NHAU; bỏ việc người khác + chấm chéo; xếp hạn gấp trên, cùng hạn Khẩn trước', () => {
    const v = (key: string, o: Record<string, unknown> = {}) => ({ key, studentId: null, urgency: 'upcoming', mine: true, group: 'cause', due: '2026-12-20', ...o });
    const ds = [
      v('muon-khan', { urgency: 'overdue', due: '2026-12-10', khan: true }),
      v('muon-cu', { urgency: 'overdue', due: '2026-12-08' }),
      v('muon-cung-han', { urgency: 'overdue', due: '2026-12-10' }),
      v('nay', { urgency: 'today', due: '2026-12-14' }),
      v('tra-lai', { group: 'yt_tra_lai' }),
      v('nguoi-tra', { nguoiTra: 'Head A', due: '2026-12-18' }),
      v('khan-xa', { khan: true, due: '2027-01-05' }),
      v('thuong', {}),
      v('cua-nguoi-khac', { mine: false, urgency: 'overdue' }),
      v('cham|cc', { urgency: 'overdue' }),
      v('cha', { mine: false, studentId: 1, con: [v('con-1', { studentId: 1, urgency: 'today', due: '2026-12-14' }), v('con-2', { studentId: 1, mine: false })] }),
    ];
    const k = d.chiaNhacViec(ds);
    const khoa = (x: any[]) => x.map((y) => y.key).join(',');
    assert(khoa(k.muon) === 'muon-cu,muon-khan,muon-cung-han', 'Muộn: ' + khoa(k.muon));
    assert(khoa(k.nay) === 'nay,con-1', 'Hôm nay: ' + khoa(k.nay));
    assert(khoa(k.qt) === 'muon-khan,nguoi-tra,tra-lai,khan-xa', 'Quan trọng: ' + khoa(k.qt));
    assert(k.n === 8, `số việc khác nhau = ${k.n}`);   // muon-khan ở 2 tab đếm 1; thuong (không gấp) không vào
    assert(d.chiaNhacViec([]).n === 0, 'rỗng');
  });

  check('TB3-1b · Nhắc việc + Công việc: việc KHÔNG làm tại chỗ (Nhận Case, Báo cáo PH quá hạn…) mở trang của việc (`href`), không `/cong-viec?viec=` (báo sai "đã xong")', () => {
    const nv = nguon('web/src/modules/platform/NhacViec.tsx'), ltc = nguon('web/src/modules/congViec/lamTaiCho.ts'), cv = nguon('web/src/modules/congViec/HoTroHocVienTab.tsx');
    assert(!nv.includes('/cong-viec?viec='), 'Nhắc việc còn dẫn /cong-viec?viec=');
    assert(/if \(lamTaiCho\(it\)\) return <li><button[^\n]*onClick=\{onMo\}/.test(nv) && /<Link to=\{duongDoiTrang\(it\)\}/.test(nv), 'Nhắc việc: tại chỗ → panel, còn lại → duongDoiTrang');
    assert(/if \(!lamTaiCho\(it\)\) \{ navigate\(duongDoiTrang\(it\)\); return; \}/.test(cv), 'Công việc: cùng luật duongDoiTrang');
    /* Link `?viec=` (tin, Khẩn, F5) tới việc tìm thấy mà không làm tại chỗ → đổi trang, không tra Đã xong, không báo "đã xong". */
    assert(/const doiTrang = hTrang && !hTrang\.startsWith\('\/cong-viec\?viec='\)/.test(cv) && /if \(doiTrang\) navigate\(doiTrang, \{ replace: true \}\)/.test(cv), 'Công việc: ?viec= việc không tại chỗ chưa đổi trang');
    assert(/const traXong = !!viec && !chon && !doiTrang/.test(cv) && /const viecMat = !!viec && !chon && !doiTrang/.test(cv), 'Công việc: việc đổi trang vẫn tra Đã xong / báo mất');
    for (const g of ['nhan_case', 'bc_ph_qua_han']) assert(!ltc.includes(`case '${g}'`), `${g} thành làm tại chỗ — cập nhật phép kiểm`);
    /* Dữ liệu thật: mọi dòng hai loại này có trang để mở (không rỗng, không trỏ lại Công việc theo khoá). */
    const ds: any[] = [];
    for (const { id } of conn.prepare(`SELECT DISTINCT u.id FROM users u JOIN user_roles ur ON ur.user_id = u.id AND ur.status = 'active' WHERE u.status = 'active' AND u.deleted_at IS NULL`).all() as any[]) {
      xoaNho();
      const kq: any = myWork(loadPrincipal(id), {});
      for (const it of [...(kq.dong ?? []), ...(kq.dong ?? []).flatMap((x: any) => x.con ?? [])]) if (it.group === 'nhan_case' || it.group === 'bc_ph_qua_han') ds.push(it);
    }
    const hong = ds.filter((it) => !it.href || !it.href.startsWith('/') || it.href.startsWith('/cong-viec?viec='));
    assert(!hong.length, 'không có trang: ' + hong.map((it) => it.key).join(', '));
    console.log(`    (seed: ${ds.filter((x) => x.group === 'nhan_case').length} Nhận Case · ${ds.filter((x) => x.group === 'bc_ph_qua_han').length} Báo cáo PH quá hạn)`);
  });

  check('TB3-2 · pop-up tin mới (N209 4.2): `tinChuaDoc` = tin CHƯA ĐỌC chuông hiện (bỏ tin việc, tin đã đọc), mới nhất trước, tối đa 5 + cờ "còn nữa" (n = 6, đọc ≤ 6 dòng) — kèm `/my-work` "Của tôi"', () => {
    const u = (conn.prepare(`SELECT id FROM users WHERE status = 'active' ORDER BY id LIMIT 1`).get() as any).id as number;
    const hv = (conn.prepare(`SELECT id FROM students WHERE status IS NOT 'finished' ORDER BY id LIMIT 1`).get() as any).id as number;
    conn.exec('BEGIN IMMEDIATE');
    try {
      conn.prepare(`UPDATE notifications SET read_at = '2026-09-01' WHERE user_id = ? AND read_at IS NULL`).run(u);
      const chen = conn.prepare(`INSERT INTO notifications (user_id, kind, title, entity_type, entity_id, dedup_key, read_at, created_at) VALUES (?, ?, ?, 'student', ?, ?, ?, '2026-12-14T03:00:00Z')`);
      const moi = [1, 2, 3, 4, 5, 6].map((i) => Number(chen.run(u, 'transfer_in', 'TB3-2 tin ' + i, hv, 'tb3-2:' + i, null).lastInsertRowid));
      const daDoc = Number(chen.run(u, 'transfer_in', 'TB3-2 đã đọc', hv, 'tb3-2:doc', '2026-12-14').lastInsertRowid);
      const viec = Number(chen.run(u, 'nhac_viec', 'TB3-2 tin việc', hv, 'tb3-2:viec', null).lastInsertRowid);
      xoaNho();
      const r = tb.tinChuaDoc(u);
      assert(r.n === 6, `n = ${r.n}`);
      assert(r.ds.length === tb.TIN_MOI_TOI_DA && r.ds.map((x: any) => x.id).join() === moi.slice(1).reverse().join(), 'ds = 5 tin mới nhất: ' + r.ds.map((x: any) => x.id).join());
      assert(!r.ds.some((x: any) => x.id === daDoc || x.id === viec), 'lọt tin đã đọc / tin việc');
      /* Cùng luật tin việc với chuông web (`laTinViec`) và cùng câu `thongBaoCua`. */
      const chuong = (tb.thongBaoCua(u) as any[]).filter((x) => !x.read_at && !d.laTinViec(x));
      assert(chuong.slice(0, tb.TIN_MOI_TOI_DA).map((x) => x.id).join() === r.ds.map((x: any) => x.id).join(), `chuông ${chuong.map((x) => x.id)} ≠ tinChuaDoc ${r.ds.map((x: any) => x.id)}`);
      chen.run(u, 'transfer_in', 'TB3-2 tin 7', hv, 'tb3-2:7', null);
      xoaNho();
      assert(tb.tinChuaDoc(u).n === tb.TIN_MOI_TOI_DA + 1, '7 tin chưa đọc: n giữ ở 6 (chỉ cờ "còn nữa")');
      assert(r.ds.every((x: any) => typeof x.ten_hv === 'string' || x.ten_hv === null), 'thiếu ten_hv');
    } finally { conn.exec('ROLLBACK'); }
  });
}
