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
  const { migratePrChuongTinBo, migratePrTb3TinCu, KHOA_TB3 } = await import('../migrate/prChuongTinBo.ts');
  const { demoToday } = await import('../demoConfig.ts');
  const gvMod = await import('../worklist/giaoViec.ts');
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

  check('CHUONG-V2-5 → TB3 B2 → N235 · web: số chuông = `tinMoi.moi` (tin mới từ lần mở chuông) của bản `/my-work` App đã tải (0 request thêm, mở chuông không tải lại /my-work), `/notifications` chỉ tải khi hộp mở', () => {
    const hd = nguon('web/src/modules/platform/Header.tsx'), hop = nguon('web/src/modules/platform/HopChuong.tsx'), app = nguon('web/src/App.tsx');
    assert(!hd.includes("'/notifications'") && !hd.includes("'/my-work'") && !/moiNeuCu|onMoChuong/.test(hd + app), 'Header không tự GET /notifications hay /my-work; mở chuông không tải lại');
    assert(/openMenu === 'notif' && <HopChuong /.test(hd), 'hộp (và GET /notifications) chỉ gắn khi chuông mở');
    assert(!hop.includes("'/my-work'") && hop.includes("useApi<any[]>('/notifications')") && !hop.includes('localStorage'), 'HopChuong chỉ GET /notifications, không còn "đã thấy" ở máy');
    assert(/<Header viec=\{viecGv\} soMoi=\{viecGv\?\.tinMoi\?\.moi\} \/>/.test(app), 'App truyền số tin mới (N235) của bản badge');
  });

  check('TB3 B2 · migrate `prTb3TinCu`: MỘT LẦN, tin chưa đọc quá 7 ngày → đã đọc (không xoá); tin ≤ 7 ngày + tin đã đọc giữ nguyên; chạy lại không đổi', () => {
    const u = (conn.prepare(`SELECT id FROM users WHERE status = 'active' ORDER BY id LIMIT 1`).get() as any).id as number;
    const ngay = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();
    conn.exec('BEGIN IMMEDIATE');
    try {
      conn.prepare('DELETE FROM demo_config WHERE key = ?').run(KHOA_TB3);
      conn.prepare('DELETE FROM notifications WHERE user_id = ?').run(u);
      const them = (k: string, tao: string, doc: string | null) => conn.prepare(`INSERT INTO notifications (user_id, kind, title, dedup_key, read_at, created_at) VALUES (?, 'giao_viec', 'TB3', ?, ?, ?)`).run(u, k, doc, tao);
      them('cu', ngay(8), null); them('cu-viec', ngay(30), null); them('moi', ngay(6), null); them('da-doc', ngay(30), '2026-11-01');
      const tong = (conn.prepare('SELECT COUNT(*) AS n FROM notifications').get() as any).n;
      const ap: string[] = [];
      migratePrTb3TinCu(conn, ap);
      const r = Object.fromEntries((conn.prepare('SELECT dedup_key AS k, read_at AS d FROM notifications WHERE user_id = ?').all(u) as any[]).map((x) => [x.k, x.d]));
      assert(r.cu && r['cu-viec'] && r.moi === null && r['da-doc'] === '2026-11-01', 'đánh dấu: ' + JSON.stringify(r));
      assert((conn.prepare('SELECT COUNT(*) AS n FROM notifications').get() as any).n === tong, 'không xoá tin');
      assert(ap.length === 1 && /quá 7 ngày/.test(ap[0]) && conn.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(KHOA_TB3), 'ghi khoá + báo: ' + ap.join(' | '));
      them('cu-sau', ngay(9), null);   // tin cũ xuất hiện sau lần chạy (vd chép dữ liệu) — đã có khoá thì không đụng
      const lai: string[] = [];
      migratePrTb3TinCu(conn, lai);
      assert(!lai.length && (conn.prepare(`SELECT read_at AS d FROM notifications WHERE user_id = ? AND dedup_key = 'cu-sau'`).get(u) as any).d === null, 'chạy lại không đổi');
    } finally { conn.exec('ROLLBACK'); }
  });

  check('TB3 B2 · link tin việc: người PHỤ TRÁCH mở `?viec=<khoá dòng>`, người theo dõi `?theo-doi=`; quá hạn ≥ 7 ngày `?theo-doi=loai:id` (tham số trang đọc thật)', () => {
    const gv: any = gvMod;
    for (const [l, id, k] of [['van_hanh', 5, 'mgmt:5'], ['bao_ph', 7, 'bao-ph:7'], ['tinh_hinh', 3, 'yt_hoi_tinh_hinh:3'], ['phoi_hop', 2, 'phoi_hop_viec:2'],
      ['tra_lai', 4, 'yt_tra_lai:4'], ['nhan_tin', 6, 'nhan_tin:6'], ['da_thuc_hien', 8, 'yt_thuc_hien:8'], ['xu_ly', 9, 'yt_xu_ly:9']] as const) {
      assert(d.khoaDongGiao(l, id) === k, `${l}: ${d.khoaDongGiao(l, id)} ≠ ${k}`);
      assert(JSON.stringify(d.giaoCuaDong({ key: k })) === JSON.stringify([l, id]), `${k} không đảo về ${l}`);
    }
    assert(d.khoaDongGiao('meeting', 1) === null && d.khoaDongGiao('ban_giao', 1) === null, 'Meeting / việc khung không đoán khoá');
    assert(gv.duongTinViec('bao_ph', 7, true) === '/cong-viec?viec=bao-ph:7' && gv.duongTinViec('bao_ph', 7, false) === '/cong-viec?theo-doi=bao_ph:7'
      && gv.duongTinViec('meeting', 1, true) === '/cong-viec?theo-doi=meeting:1', 'duongTinViec');
    /* Luồng thật: bật Khẩn việc Trao đổi với PH → tin người phụ trách theo luật mở chính việc. */
    const v = conn.prepare(`SELECT id FROM viec_bao_ph ORDER BY id LIMIT 1`).get() as any;
    const [u, boi] = (conn.prepare(`SELECT id FROM users WHERE status = 'active' AND deleted_at IS NULL ORDER BY id LIMIT 2`).all() as any[]).map((r) => r.id as number);
    if (v) {
      conn.exec('BEGIN IMMEDIATE');
      try {
        conn.prepare(`DELETE FROM viec_khan WHERE loai = 'bao_ph' AND ref_id = ?`).run(v.id);
        gv.ghiKhan('bao_ph', v.id, true, false, boi, { tieuDe: 'TB3', studentId: null, nguoiNhan: [u], bang: 'viec_bao_ph' });
        const duong = (conn.prepare(`SELECT duong FROM notifications WHERE user_id = ? AND dedup_key LIKE ?`).get(u, `gv:bao_ph:${v.id}:khan:%`) as any)?.duong;
        assert(duong === `/cong-viec?viec=bao-ph:${v.id}`, `tin Khẩn người phụ trách: ${duong}`);
      } finally { conn.exec('ROLLBACK'); }
    } else console.log('    (seed không có viec_bao_ph — bỏ luồng thật)');
    const qh = nguon('server/src/worklist/quaHan.ts'), cv = nguon('web/src/modules/congViec/HoTroHocVienTab.tsx');
    assert(!qh.includes('tab=theo-doi') && qh.includes('duong: `/cong-viec?theo-doi=${d.loai}:${d.id}`'), 'quá hạn ≥ 7 ngày: link theo-doi=loai:id');
    assert(cv.includes(`const theoDoiUrl = params.get('theo-doi');`) && !/params\.get\('tab'\)/.test(cv), 'Công việc đọc `theo-doi`, không đọc `tab`');
  });

  check('TB3 B2 · "(n)" đầu tiêu đề tab = số tin chưa đọc: mọi chỗ đặt tiêu đề đi qua `ghiTieuDe`, bản in bỏ "(n)"', () => {
    const ql = nguon('web/src/lib/quayLai.ts'), hd = nguon('web/src/modules/platform/Header.tsx'), app = nguon('web/src/App.tsx');
    assert((ql.match(/document\.title =/g) ?? []).length === 1 && /function ghiTieuDe\(s: string\) \{ document\.title = soTab \?/.test(ql), 'quayLai: một chỗ gán document.title (ghiTieuDe)');
    assert(/useEffect\(\(\) => \{ datSoTab\(soChuong\); \}, \[soChuong\]\)/.test(hd) && /datSoTab\(0\)/.test(hd), 'Header đặt "(n)" theo số chuông, gỡ khi rời');
    assert(!/document\.title\.replace\(\/ · PISA/.test(app) && /tieuDeKhongSo\(\)/.test(app), 'bản in đọc tiêu đề không "(n)"');
    for (const f of ['web/src/App.tsx', 'web/src/modules/platform/Header.tsx']) assert(!/document\.title =/.test(nguon(f)), `${f} gán document.title trực tiếp`);
  });

  check('TB3 B2 · `truongTin`: tin → nhãn loại · ai · việc · HV · lớp · hạn (hàng 1 / 2 / 3 của dòng tin chuông + pop-up)', () => {
    const tt = (kind: string, title: string, ten_hv: string | null = 'Trần Thu Hà', lop: string | null = 'MB FT 102') => JSON.stringify(d.truongTin({ kind, title, ten_hv, lop }));
    const ky = (loai: string, muc: string, ai: string | null, viec: string, hv: string | null, lop: string | null, han: string | null) => JSON.stringify({ loai, muc, ai, viec, hv, lop, han });
    assert(tt('giao_viec', 'Cô Lan nhắc bạn trong bình luận · Case Speaking · Trần Thu Hà') === ky('Nhắc tên bạn', '', 'Cô Lan', 'Case Speaking', 'Trần Thu Hà', 'MB FT 102', null), 'nhắc tên: ai riêng, HV sang hàng 3');
    assert(tt('duyet_qua_han', 'Quá hạn duyệt · Đề xuất PA · Trần Thu Hà · hạn 13/09') === ky('Quá hạn duyệt', '', null, 'Đề xuất PA', 'Trần Thu Hà', 'MB FT 102', '13/09'), 'hạn tách riêng');
    assert(tt('sos', 'Xác nhận Case Listening · Giang Hải Nam · HD FOU 06', 'Giang Hải Nam', 'HD FOU 06') === ky('SOS', 'khan', null, 'Xác nhận Case Listening', 'Giang Hải Nam', 'HD FOU 06', null), 'SOS: nhãn khẩn, lớp không lặp');
    assert(JSON.parse(tt('duyet_tu_choi', 'Yêu cầu Đề xuất sửa · Nguyễn Minh An · Bị từ chối: trùng lịch', null, null)).muc === 'tra', 'từ chối → nhãn trả lại');
    assert(JSON.parse(tt('case_giao', 'Nhận Case Pronunciation · Nông Gia Phúc', 'Nông Gia Phúc')).loai === 'Case', 'case_giao có tên loại');
  });

  check('GD-9 · chuông: bấm một loại → Công việc ĐÚNG TAB (cả tab, mockup ⑤ G2) — Báo cáo PH → Vận hành, Bàn giao → Hồ sơ & lộ trình; "Trao đổi với PH về kết quả Test", Xử lý vi phạm → Ý thức & PH; việc chấm, Phối hợp SOS → Học thuật (Đợt 39a-1); không dòng Chấm Speaking', () => {
    const tab = { score: 'case-hoc-thuat', no_plan: 'case-hoc-thuat', ghi_ket_qua_pa: 'case-hoc-thuat', yt_xu_ly: 'y-thuc', phoi_hop_sos: 'case-hoc-thuat', phoi_hop: 'y-thuc', bao_cao_ph: 'van-hanh', ban_giao: 'ho-so' };   // CV-M1: Bàn giao ở Hồ sơ & lộ trình › Chuyển lớp
    for (const [l, k] of Object.entries(tab)) assert(d.nhomViecCua(l) === k, `${l} → ${d.nhomViecCua(l)}, cần ${k}`);
    assert(/demDongViec\(laQuanLy \? (?:items|ds) : dongCuaToi\((?:items|ds)\)\)/.test(nguon('web/src/modules/congViec/HoTroHocVienTab.tsx')), '[XM-9a] đầu Công việc GV phải đếm dongCuaToi (cùng chuông)');
    /* GD-19 (mockup ⑪ K1): `gomViecTheoTab` — cùng `tabCuaViec` trang Công việc (TB3 B2: hộp chuông bỏ khối việc; hàm còn là phép đối chiếu một số mọi nơi). */
    const tabs = d.gomViecTheoTab([{ key: 'a', group: 'score', urgency: 'overdue', mine: true, studentId: 1, con: null }, { key: 'b', group: 'yt_xu_ly', urgency: 'today', mine: true, studentId: 2, con: null },
      { key: 'c', group: 'ban_giao', urgency: 'normal', mine: true, studentId: null, con: null }, { key: 'score:9|cc', group: 'score', urgency: 'overdue', mine: true, studentId: null, con: null }] as any);
    assert(tabs.map((x: any) => `${x.tab}:${x.n}:${x.quaHan}:${x.ganHan}`).join() === 'case-hoc-thuat:1:1:0,y-thuc:1:0:1,ho-so:1:0:0', JSON.stringify(tabs.map((x: any) => [x.tab, x.n])));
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
    /* TB3 B2 (N209 4.2): chấm chuông = số tin chưa đọc, một màu — việc gấp ở Nhắc việc. */
    assert(/className="cham-chuong">\{soChuong > 99 \? '99\+' : soChuong\}/.test(header) && !/chv-qua|chv-gan/.test(header + css), 'chấm chuông một màu, đếm tin chưa đọc');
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
      /* PR-TB3 B2 (N209 4.2): chuông bỏ khối "Việc cần làm" → tin việc là tin chuông như mọi tin (không còn xếp sau): chưa đọc trước, mới nhất trước. */
      assert(!ds.some((n) => bo.includes(n.id)), 'loại đã bỏ chuông vẫn hiện');
      const dau = ds.slice(0, tb.THONG_BAO_TOI_DA);
      assert(dau.every((n, i) => !i || (dau[i - 1].read_at ? !!n.read_at : true) && (!!dau[i - 1].read_at !== !n.read_at || dau[i - 1].id > n.id)), 'chưa đọc trước, mới nhất trước');
      assert(dau.every((n) => n.kind === 'nhac_viec') && !ds.some((n) => n.id === tin || n.id === daDoc), 'tin việc mới hơn đứng đầu như mọi tin');
      const applied: string[] = [];
      migratePrChuongTinBo(conn, applied);
      const conChua = conn.prepare(`SELECT COUNT(*) AS n FROM notifications WHERE read_at IS NULL AND kind IN ('huy_vang', 'cham_cheo_qua_han')`).get() as any;
      assert(conChua.n === 0 && applied.length === 1 && /\d+ tin cũ/.test(applied[0]), `migrate: còn ${conChua.n} chưa đọc · ${applied.join(' | ')}`);
      const lai: string[] = [];
      migratePrChuongTinBo(conn, lai);
      assert(!lai.length, 'migrate chạy lại phải không đổi');
    } finally { conn.exec('ROLLBACK'); }
  });
  check('TB3-1 · Nhắc việc (N327 thay nghĩa tab N209 4.1): Hôm nay · Muộn · Sắp tới 7 ngày (Khẩn · bị trả lại cả hạn xa); số = Hôm nay + Muộn; bỏ việc người khác + chấm chéo; xếp hạn gấp trên, cùng hạn Khẩn trước', () => {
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
    const k = d.chiaNhacViec(ds, '2026-12-14', '09:00');
    const khoa = (x: any[]) => x.map((y) => y.key).join(',');
    assert(khoa(k.muon) === 'muon-cu,muon-khan,muon-cung-han', 'Muộn: ' + khoa(k.muon));
    assert(khoa(k.nay) === 'nay,con-1', 'Hôm nay: ' + khoa(k.nay));
    assert(khoa(k.toi) === 'nguoi-tra,tra-lai,thuong,khan-xa', 'Sắp tới: ' + khoa(k.toi));   // thuong: hạn 20/12 = ngày thứ 7
    assert(k.n === 5, `số trên nút = ${k.n}`);
    assert(d.chiaNhacViec([], '2026-12-14', '09:00').n === 0, 'rỗng');
  });

  check('TB3-1b · Nhắc việc + Công việc: việc KHÔNG làm tại chỗ (Báo cáo PH quá hạn…; Nhận Case mở panel từ A3 #2912) mở trang của việc (`href`), không `/cong-viec?viec=` (báo sai "đã xong")', () => {
    const nv = nguon('web/src/modules/platform/NhacViec.tsx'), ltc = nguon('web/src/modules/congViec/lamTaiCho.ts'), cv = nguon('web/src/modules/congViec/HoTroHocVienTab.tsx');
    assert(!nv.includes('/cong-viec?viec='), 'Nhắc việc còn dẫn /cong-viec?viec=');
    assert(/if \(lamTaiCho\(it\)\) return <li><button[^\n]*onClick=\{onMo\}/.test(nv) && /<Link to=\{duongDoiTrang\(it\)\}/.test(nv), 'Nhắc việc: tại chỗ → panel, còn lại → duongDoiTrang');
    assert(/if \(!lamTaiCho\(it\)\) \{ navigate\(duongDoiTrang\(it\)\); return; \}/.test(cv), 'Công việc: cùng luật duongDoiTrang');
    /* Link `?viec=` (tin, Khẩn, F5) tới việc tìm thấy mà không làm tại chỗ → đổi trang, không tra Đã xong, không báo "đã xong". */
    assert(/const doiTrang = hTrang && !hTrang\.startsWith\('\/cong-viec\?viec='\)/.test(cv) && /if \(doiTrang\) navigate\(doiTrang, \{ replace: true \}\)/.test(cv), 'Công việc: ?viec= việc không tại chỗ chưa đổi trang');
    assert(/const canTra = !!viec && !chon && !doiTrang/.test(cv) && /const traXong = canTra && /.test(cv), 'Công việc: việc đổi trang vẫn tra mở việc theo khoá');
    assert(!ltc.includes(`case 'bc_ph_qua_han'`), 'bc_ph_qua_han thành làm tại chỗ — cập nhật phép kiểm');
    /* Dữ liệu thật: mọi dòng loại này có trang để mở (không rỗng, không trỏ lại Công việc theo khoá). */
    const ds: any[] = [];
    for (const { id } of conn.prepare(`SELECT DISTINCT u.id FROM users u JOIN user_roles ur ON ur.user_id = u.id AND ur.status = 'active' WHERE u.status = 'active' AND u.deleted_at IS NULL`).all() as any[]) {
      xoaNho();
      const kq: any = myWork(loadPrincipal(id), {});
      for (const it of [...(kq.dong ?? []), ...(kq.dong ?? []).flatMap((x: any) => x.con ?? [])]) if (it.group === 'bc_ph_qua_han') ds.push(it);
    }
    const hong = ds.filter((it) => !it.href || !it.href.startsWith('/') || it.href.startsWith('/cong-viec?viec='));
    assert(!hong.length, 'không có trang: ' + hong.map((it) => it.key).join(', '));
    console.log(`    (seed: ${ds.length} Báo cáo PH quá hạn)`);
  });

  check('TB3-2 · pop-up tin mới + số chuông (N209 4.2): `tinChuaDoc` = tin CHƯA ĐỌC chuông (B2: cả tin việc, bỏ tin đã đọc), 8 tin CỦA BẠN mới nhất (Đợt 23), `n` = số dòng chưa đọc — kèm `/my-work` "Của tôi"', () => {
    const u = (conn.prepare(`SELECT id FROM users WHERE status = 'active' ORDER BY id LIMIT 1`).get() as any).id as number;
    const hv = (conn.prepare(`SELECT id FROM students WHERE status IS NOT 'finished' ORDER BY id LIMIT 1`).get() as any).id as number;
    conn.exec('BEGIN IMMEDIATE');
    try {
      conn.prepare(`UPDATE notifications SET read_at = '2026-09-01' WHERE user_id = ? AND read_at IS NULL`).run(u);
      const chen = conn.prepare(`INSERT INTO notifications (user_id, kind, title, entity_type, entity_id, dedup_key, read_at, created_at, loai, cua_ban) VALUES (?, ?, ?, 'student', ?, ?, ?, '2026-12-14T03:00:00Z', 'khac', 1)`);
      const moi = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => Number(chen.run(u, 'transfer_in', 'TB3-2 tin ' + i, hv, 'tb3-2:' + i, null).lastInsertRowid));
      const daDoc = Number(chen.run(u, 'transfer_in', 'TB3-2 đã đọc', hv, 'tb3-2:doc', '2026-12-14').lastInsertRowid);
      const viec = Number(chen.run(u, 'nhac_viec', 'TB3-2 tin việc', hv, 'tb3-2:viec', null).lastInsertRowid);
      xoaNho();
      const r = tb.tinChuaDoc(u);
      assert(r.n === 10 && r.them === 2, `n = ${r.n}, thêm ${r.them} (9 tin + 1 tin việc chưa đọc)`);
      assert(r.ds.length === tb.TIN_MOI_TOI_DA && r.ds.map((x: any) => x.id).join() === [viec, ...moi.slice(2).reverse()].join(), 'ds = 8 tin mới nhất: ' + r.ds.map((x: any) => x.id).join());
      assert(!r.ds.some((x: any) => x.id === daDoc), 'lọt tin đã đọc');
      /* Cùng câu `thongBaoCua` — chuông B2 hiện mọi tin (không còn ẩn tin việc), chưa đọc trước. */
      const chuong = (tb.thongBaoCua(u) as any[]).filter((x) => !x.read_at);
      assert(chuong.length === r.n && chuong.slice(0, tb.TIN_MOI_TOI_DA).map((x) => x.id).join() === r.ds.map((x: any) => x.id).join(), `chuông ${chuong.map((x) => x.id)} ≠ tinChuaDoc ${r.ds.map((x: any) => x.id)}`);
      chen.run(u, 'transfer_in', 'TB3-2 tin 10', hv, 'tb3-2:10', null);
      xoaNho();
      assert(tb.tinChuaDoc(u).n === 11, 'thêm một tin chưa đọc: n = 11 (đếm thật, không cắt ở 8)');
      assert(r.ds.every((x: any) => typeof x.ten_hv === 'string' || x.ten_hv === null), 'thiếu ten_hv');
    } finally { conn.exec('ROLLBACK'); }
  });
}
