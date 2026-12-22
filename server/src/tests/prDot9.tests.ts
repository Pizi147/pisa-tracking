/**
 * Đợt 9 (chủ SP 22/12): đầu trang Công việc (N322, N328), thứ tự việc con SOS (N323), lớp tuần cuối, Phân tích việc sau thi cho TVV (N6),
 * "Thi tuần" khi nhập điểm phần đã huỷ, báo GV khi HV cũ vào lớp (N329). Mỗi ca ghi trong một giao dịch rồi cuộn lại (`thu`).
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot9Tests(t: YThucTestKit) {
  const { check, assert, conn, P } = t as any;
  console.log('\nĐợt 9 · đầu trang Công việc, việc con SOS, sửa nhỏ');
  const { readFileSync } = await import('node:fs');
  const { join } = await import('node:path');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const doc = (f: string) => readFileSync(join(process.cwd(), f), 'utf8').replace(/\r\n/g, '\n');

  check('Dot9-1 · đầu trang Công việc: số luôn "n việc · m quá hạn" (không "Khớp" / "đang làm"), chỗ xem ở đầu trang, năm nhóm một hàng có tên ngắn, "Tất cả | Đã giao n" luôn hiện', () => {
    const s = doc('web/src/modules/congViec/HoTroHocVienTab.tsx');
    assert(!/t\('(Khớp:|đang làm|việc đang làm|việc khớp|Việc gấp|việc đã hoàn thành · 30 ngày)'\)/.test(s), 'bỏ chữ Khớp / đang làm / Việc gấp ở đầu trang');
    const dau = s.slice(s.indexOf('<header className="cv-dau"'), s.indexOf('</header>'));
    assert(dau.indexOf('{elCn}') > 0 && dau.indexOf('{elCn}') < dau.indexOf("elDem('')") && dau.indexOf("elDem('')") < dau.indexOf('<CapXem') && dau.indexOf('<CapXem') < dau.indexOf('{nutTao}'), 'hàng 1: chi nhánh · số việc · chỗ xem · nút tạo');
    assert(!/elCn/.test(s.slice(s.indexOf('const hopLoc = ('), s.indexOf('const soO ='))) && !/elCn|elXem/.test(s.slice(s.indexOf('const hangDk ='), s.indexOf('const nhomKhop'))), 'chi nhánh không còn trong hộp Lọc / hàng lọc');
    assert(!/branchId|cnLoc/.test(/const soLocKhac = .*/.exec(s)![0]), '"Lọc · n" không đếm chi nhánh');
    const css = doc('web/src/index.css');
    assert(/@container cv-cot \(max-width: 759px\) \{\s*\.cv-nhom-dai, \.cv-ten-dai \{ display: none; \}/.test(css), 'cột < 760: tên ngắn');
    assert(/\.cv-nhom \{ display: flex; align-items: center;/.test(css) && !/\.cv-nhom-bang/.test(css), 'năm nhóm một hàng, không xuống hàng');
    const td = doc('web/src/modules/congViec/TabTheoDoi.tsx');
    assert(!/giaoKhoa\.size > 0 \|\| chiGiao/.test(td) && (td.match(/<div>\{elGiao\}/g) ?? []).length >= 4, '"Tất cả | Đã giao" hiện cả khi 0, đang tải, lỗi, trống');
  });

  check('Dot9-1b · ô chi nhánh: người chỉ có một chi nhánh không thấy; GV dùng cùng ô, giữ `cn=`, có số việc từng chi nhánh', () => {
    const f = doc('web/src/ui/Filters.tsx'), s = doc('web/src/modules/congViec/HoTroHocVienTab.tsx');
    assert(/if \(ds\.length <= 1 \|\| \(branchCount <= 1 && !luon\)\) return null;/.test(f), 'BranchFilter tự ẩn khi một chi nhánh');
    assert(/const elCn = dsCn\.length > 1 \? \(\s*<OChiNhanh branches=\{dsCn\} branchId=\{cnLoc\} dem=\{demCn\} onBranch=\{\(id\) => setParam\('cn', id \? String\(id\) : null\)\}/.test(s), 'GV > 1 chi nhánh: cùng ô, `cn=`');
    assert(!/<select/.test(f.slice(f.indexOf('export function OChiNhanh'))), 'một mẫu ô mới cho mọi trang');
  });

  /* ---------------------------------------------------------------- Việc 2 (N323) */
  const ph: any = await import('../yThuc/phoiHop.ts');
  check('Dot9-2 · Trao đổi với PH của SOS: Nhận xét GV + Case tách khỏi Mô tả (đúng thứ tự); không nhận xét → không khối; Case kèm trạng thái cùng số dòng', () => thu(() => {
    const r = one(`SELECT x.id, x.attempt_id aid FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id AND COALESCE(a.kind, 'mock') = 'mock'
      JOIN case_signals g ON g.attempt_id = a.id AND g.status != 'withdrawn' AND g.case_id IS NOT NULL
      JOIN assessment_scores s ON s.attempt_id = a.id AND s.skill = g.skill AND s.band IS NOT NULL WHERE x.kind = 'talk_family' AND x.status != 'removed' ORDER BY x.id LIMIT 1`);
    assert(r, 'có việc Trao đổi với PH của SOS có Case');
    conn.prepare(`UPDATE assessment_scores SET comment = NULL, nhan_xet_phu_trach = NULL WHERE attempt_id = ?`).run(r.aid);
    const khong = ph.moTaBaoPhLo(P.admin, [r.id]).get(r.id).dong;
    assert(!khong.some((d: any) => d.nhanXet), 'không nhận xét → không khối');
    const cs = khong.find((d: any) => d.tt);
    assert(cs && cs.con.length === cs.tt.length && cs.tt.every((x: string) => ['cho_mo_ta', 'cho_pa', 'cho_xac_nhan', 'dang', 'xong'].includes(x)), `Case kèm trạng thái: ${JSON.stringify(cs)}`);
    assert(ph.nhanXetSosLuot(P.admin, r.aid) === null, 'việc một HV: không nhận xét → không khối');
    conn.prepare(`UPDATE assessment_scores SET comment = 'Nhận xét thử' WHERE attempt_id = ?`).run(r.aid);
    const co = ph.moTaBaoPhLo(P.admin, [r.id]).get(r.id).dong;
    assert(co.findIndex((d: any) => d.du && d.nhanXet) === co.findIndex((d: any) => d.tt) - 1, 'Nhận xét GV ngay trước Case');
    assert(ph.nhanXetSosLuot(P.admin, r.aid)?.luot === '', 'nguồn SOS nhận ra bằng `luot` rỗng → panel đưa vào mục Nhận xét GV');
  }));
  check('Dot9-2b · web: chỉ nguồn SOS vào mục Nhận xét GV; kết quả Progress / Final giữ dưới Mô tả như cũ', () => {
    const s = doc('web/src/modules/congViec/PanelBaoPhTvv.tsx'), e = doc('web/src/modules/congViec/KhoiEmBaoPh.tsx');
    assert(/const nxSos = !nhieuThe && v\.bangDiem && !v\.bangDiem\.luot \? v\.bangDiem : null;/.test(s) && /\{v\.bangDiem && !nxSos && <MoTaEmBaoPh/.test(s) && /nhanXet=\{nxSos && <MucNhanXetGv/.test(s), 'PanelBaoPhTvv');
    assert(/const nx = moTa\.dong\.find\(\(d\) => d\.du && d\.nhanXet\), cs = moTa\.dong\.find\(\(d\) => d\.tt\);/.test(e), 'việc nhóm: lớp thường không có `du` / `tt` → một hộp như cũ');
  });

  /* ---------------------------------------------------------------- Việc 3 */
  const lt: any = await import('../classes/luatLoTrinh.ts');
  check('Dot9-3 · lớp chuyển đến ở tuần cuối: có dòng nhắc, lớp giữa khoá không, vẫn chọn được (không bị lọc bỏ)', () => {
    const ds = lt.danhSachLopDich(0).lop as any[];
    const so = (l: any) => /(\d+)\/(\d+)/.exec(l.tuan ?? '')?.slice(1).map(Number);
    for (const l of ds) { const x = so(l); assert(l.tuanCuoi === (!!x && x[0] >= x[1]), `${l.code} ${l.tuan}: ${l.tuanCuoi}`); }
    assert(ds.some((l) => l.tuan && !l.tuanCuoi), 'có lớp giữa khoá');
    const w = doc('web/src/modules/students/ChuyenLopPanel.tsx');
    assert((w.match(/<LopTuanCuoi \/>/g) ?? []).length === 2 && (w.match(/\{oLop\}\{nhacTuan\}/g) ?? []).length === 2, 'một HV + nhiều HV');
  });

  /* ---------------------------------------------------------------- Việc 4 (N6) */
  const vn: any = await import('../phanTich/vaiNghiaVu.ts');
  check('Dot9-4 · hai việc sau thi tính cho TVV (kể cả TVV trưởng kiêm CX), không tính phần GV; HV không có TVV → Head làm thay ra vai Head; người trên sổ = TVV của HV', () => {
    const co = (...v: string[]) => new Set(v);
    for (const k of ['thi_that', 'buoc_tiep']) {
      const v = (ds: Set<string>, toan = co()) => vn.vaiDong('viec', k, ds, toan);
      assert(v(co('TVV')) === 'TVV' && v(co('CX', 'TVV')) === 'TVV' && v(co()) === 'TVV', `${k}: TVV`);
      assert(v(co('Head', 'GV')) === 'Head' && v(co('GV'), co('Head')) === 'Head', `${k}: Head làm thay`);
      assert(!vn.laPhanGv(v(co('GV', 'TVV'))), `${k}: không vào phần GV`);
    }
    const lech = one(`SELECT COUNT(*) n FROM nghia_vu n JOIN teacher_assignments ta ON ta.class_id = n.lop AND ta.user_id = n.nguoi AND ta.is_core = 1 AND ta.status = 'active'
      JOIN students s ON s.id = n.hoc_vien WHERE n.kieu IN ('thi_that', 'buoc_tiep') AND n.nguoi != s.consultant_user_id
        AND NOT EXISTS (SELECT 1 FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = n.nguoi AND ur.status = 'active' AND r.key IN ('manager', 'system_admin', 'consultant', 'lead_consultant'))`).n;
    assert(lech === 0, `sổ không ghi GVCN: ${lech}`);
  });
}
