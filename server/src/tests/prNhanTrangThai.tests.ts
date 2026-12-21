/**
 * PHÉP KIỂM PR-85 (chủ SP 20–21/12) — N307 danh sách việc một kiểu dòng (mockup v45) · N308 hạn chỉ bằng màu · N292 một cặp nhãn trạng thái ·
 * N298 ⑦ một lần xử lý một dòng ở Đang theo dõi · N295 ⑭ "Chờ GVCN sửa".
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), '..');
const doc = (f: string) => fs.readFileSync(path.join(REPO, f), 'utf8');
function tepNguon(dir: string, duoi = /\.(tsx?|css)$/): string[] {
  const out: string[] = [];
  const di = (d: string) => { for (const e of fs.readdirSync(path.join(REPO, d), { withFileTypes: true })) {
    const p = `${d}/${e.name}`; if (e.isDirectory()) di(p); else if (duoi.test(e.name)) out.push(p); } };
  di(dir); return out;
}
const boChuThich = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');

export async function runPrNhanTrangThaiTests(t: { check: any; assert: any; conn: any }) {
  const { check, assert, conn } = t;
  const td: any = await import('../classes/theoDoiBcPh.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const hl: any = await import('../worklist/hieuLuc.ts');
  const bp: any = await import('../yThuc/baoPhTvv.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nPR-85 — nhãn trạng thái, dòng việc một kiểu, hạn chỉ bằng màu');
  const web = tepNguon('web/src');

  check('PR85-① N307: không còn kiểu dòng riêng (cvA-dot / dot-bc / chiDotBc / td-A / yc-A), cột "Việc", DaiNhom không vạch trái', () => {
    const loi = web.filter((f) => /cvA-dot|dot-bc|chiDotBc|\btd-A\b|\byc-A\b/.test(boChuThich(doc(f))));
    assert(loi.length === 0, 'còn kiểu dòng riêng: ' + loi.join(', '));
    const ds = doc('web/src/modules/congViec/DanhSachViec.tsx');
    const dau = ds.match(/className="cv-cot-dau"[^\n]*/g) ?? [];
    assert(dau.length >= 2 && dau.every((d) => /t\('Việc'\)/.test(d) && !/t\('Chi tiết'\)/.test(d)), 'tiêu đề cột thứ ba = "Việc": ' + dau.length);
    const dai = ds.slice(ds.indexOf('export function DaiNhom'), ds.indexOf('export function DaiNhom') + 4000);
    assert(dai.length > 100 && !/border-l-\[3px\]|borderLeftColor/.test(dai), 'DaiNhom còn vạch trái');
  });

  check('PR85-② N307: dòng theo dõi Báo cáo PH — 1 lớp, nhiều lớp, quá ba mã, đủ hết', () => {
    const lop = (n: number, thieu: number) => Array.from({ length: n }, (_, i) => ({ id: i + 1, ma: `MB L${i + 1}`, du: i >= thieu }));
    const dong = (n: number, thieu: number) => td.truongDongBc({ key: 'k', chiNhanh: 1, ten: 'Báo cáo tháng · Tháng 12', han: '2026-12-30', hanRieng: false, lop: lop(n, thieu), thieu, xong: null });
    const a = dong(1, 1);
    assert(a.studentName === 'MB L1' && a.statusLabel === 'Thiếu báo cáo' && a.contextLabel === null, '1 lớp: ' + JSON.stringify(a));
    const b = dong(3, 2);
    assert(b.studentName === '3 lớp' && b.statusLabel === 'Thiếu 2 lớp' && b.contextLabel === 'MB L1, MB L2', 'nhiều lớp: ' + JSON.stringify(b));
    const c = dong(6, 5);
    assert(c.statusLabel === 'Thiếu 5 lớp' && c.contextLabel === 'MB L1, MB L2, MB L3 +2', 'quá ba mã: ' + c.contextLabel);
    const d = dong(5, 0);
    assert(d.statusLabel === 'Đủ 5 / 5 lớp' && d.contextLabel === null, 'đủ hết: ' + JSON.stringify(d));
  });

  check('PR85-③ N298 ⑦: Đang theo dõi — các việc của MỘT lần xử lý gộp vào MỘT dòng tuyến; hai lần = hai dòng; số dòng khớp', () => {
    /* Ứng viên: lần xử lý (không nháp) + Head chi nhánh của HV; việc giả (id lớn) mang khoá lần — gộp chỉ dựa trên `tuyen` máy chủ đã gắn, không đọc lại việc. */
    const ung = conn.prepare(`SELECT m.id AS m, (SELECT ur.user_id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'manager' AND ur.branch_id = s.branch_id
        ORDER BY ur.user_id LIMIT 1) AS u FROM discipline_measures m JOIN students s ON s.id = m.student_id WHERE m.status != 'nhap' ORDER BY m.id DESC LIMIT 60`).all() as { m: number; u: number | null }[];
    const viec = (m: number, i: number) => ['bao_ph', 'meeting', 'tra_lai'].map((loai, j) => ({ loai, refId: 9_000_000 + i * 10 + j, xlTuyen: `vi_pham:${m}` }));
    const dem = (r: any) => r.tuyen.length + r.nhom.flatMap((g: any) => g.mo).filter((d: any) => !r.tuyen.some((x: any) => x.viec.includes(`${d.loai}:${d.refId}`))).length;
    const theoNguoi = new Map<number, number[]>();
    for (const x of ung) if (x.u) (theoNguoi.get(x.u) ?? theoNguoi.set(x.u, []).get(x.u)!).push(x.m);
    let mot = false, hai = false;
    for (const [u, ms] of theoNguoi) {
      xoaNho();
      const p = loadPrincipal(u);
      const coDong = ms.filter((m) => {
        const r = tuyen.voiTuyen(p, { nhom: [{ mo: viec(m, 0), vuaXong: [] }] });
        const ds = r.tuyen.filter((x: any) => x.loai === 'vi_pham' && x.khoa === String(m));
        if (!ds.length) return false;
        assert(ds.length === 1 && viec(m, 0).every((v) => ds[0].viec.includes(`${v.loai}:${v.refId}`)), `lần ${m}: ba việc phải gom vào một dòng — ${JSON.stringify(ds.map((x: any) => x.viec))}`);
        assert(dem(r) === r.tuyen.length, `lần ${m}: số dòng = số dòng tuyến (việc đã gộp không thành dòng riêng)`);
        mot = true;
        return true;
      });
      if (coDong.length >= 2) {
        const [m1, m2] = coDong;
        const r = tuyen.voiTuyen(p, { nhom: [{ mo: [...viec(m1, 1), ...viec(m2, 2)], vuaXong: [] }] });
        const ds = r.tuyen.filter((x: any) => x.loai === 'vi_pham' && (x.khoa === String(m1) || x.khoa === String(m2)));
        assert(ds.length === 2 && dem(r) === r.tuyen.length, `hai lần ${m1}, ${m2} = hai dòng: ${ds.length}`);
        hai = true;
      }
      if (mot && hai) break;
    }
    assert(mot, 'không dựng được dòng tuyến nào từ việc mang khoá lần xử lý (dữ liệu thử thiếu?)');
    /* Câu chính Đang theo dõi gắn khoá lần (0 câu thêm): cột `xl_tuyen` cùng luật `khoaCuaViec`. */
    const gv = doc('server/src/worklist/giaoViec.ts');
    assert(/AS xl_tuyen/.test(gv) && /xlTuyen: `vi_pham:\$\{r\.xl_tuyen\}`/.test(gv), 'viecTheoDoi: cột xl_tuyen + trường xlTuyen');
  });

  check('PR85-④ N308: không "còn {n} ngày" ở web / shared/domain; Theo dõi BC, Bảng vận hành không "quá {n} ngày"', () => {
    const tep = [...web.filter((f) => /\.tsx?$/.test(f)), ...tepNguon('shared/domain', /\.ts$/)];
    const con = tep.filter((f) => /còn \{n\} ngày|còn \$\{[^}]+\} ngày/.test(boChuThich(doc(f))));
    assert(con.length === 0, 'còn chuỗi "còn n ngày": ' + con.join(', '));
    for (const f of ['web/src/modules/congViec/PanelTheoDoiBc.tsx', 'web/src/modules/phanTich/BangVanHanh.tsx']) {
      assert(!/quá \{n\} ngày|quá \$\{[^}]+\} ngày/.test(boChuThich(doc(f))), `${f}: còn "quá n ngày"`);
    }
  });

  check('PR85-⑤ N292: cặp "Chưa hoàn thành" / "Hoàn thành" (vòng + ✓) chỉ dựng ở TrangThaiViec', () => {
    const loi = web.filter((f) => /\.tsx$/.test(f) && f !== 'web/src/ui/TrangThaiViec.tsx')
      .filter((f) => /className="nut-ht"|className="vong vong-xong"|className=\{`nut-ht/.test(boChuThich(doc(f))));
    assert(loi.length === 0, 'tự dựng nút / vòng Hoàn thành: ' + loi.join(', '));
    assert(bp.CHUA_HT === 'Chưa hoàn thành' && bp.DA_HT === 'Hoàn thành', 'hằng nhãn máy chủ');
  });

  check('PR85-⑥ N295 ⑭: "Chờ GVCN sửa" khi người phải sửa là GVCN hiện tại (cả lần, lẻ của GVCN, đổi người phụ trách); GVBM → "Chờ GV sửa"', () => {
    assert(bp.nhanChoSua(true) === 'Chờ GVCN sửa' && bp.nhanChoSua(false) === 'Chờ GV sửa', 'nhãn');
    const x = conn.prepare(`SELECT e.student_id AS sid, ta.user_id AS gvcn, (SELECT v.id FROM violations v WHERE v.student_id = e.student_id ORDER BY v.id LIMIT 1) AS vid,
        (SELECT m.id FROM discipline_measures m WHERE m.student_id = e.student_id ORDER BY m.id LIMIT 1) AS mid,
        (SELECT u.id FROM users u WHERE u.id != ta.user_id AND NOT EXISTS (SELECT 1 FROM teacher_assignments z WHERE z.user_id = u.id AND z.class_id = e.class_id AND z.is_core = 1) ORDER BY u.id LIMIT 1) AS gvbm
      FROM enrollments e JOIN teacher_assignments ta ON ta.class_id = e.class_id AND ta.is_core = 1 AND ta.status = 'active'
        AND ta.effective_from <= date('now') AND (ta.effective_to IS NULL OR ta.effective_to >= date('now'))
     WHERE e.status = 'active' AND EXISTS (SELECT 1 FROM violations v WHERE v.student_id = e.student_id) ORDER BY e.id LIMIT 1`).get() as any;
    assert(x?.vid && x.gvbm, 'dữ liệu thử: HV có GVCN + vi phạm');
    conn.exec('BEGIN IMMEDIATE');
    try {
      const them = conn.prepare(`INSERT INTO vi_pham_tra_lai (student_id, violation_id, measure_id, ly_do, nguoi_tra, tra_luc, han, nguoi_nhan, phu_trach_id)
        VALUES (?, ?, ?, 'thử', ?, '2026-12-21', '2026-12-25', ?, ?)`);
      const sua = (vid: number | null, mid: number | null, nhan: number, pt: number | null) => {
        const id = Number(them.run(x.sid, vid, mid, x.gvbm, nhan, pt).lastInsertRowid);
        const ok = (conn.prepare(`SELECT ${hl.SUA_LA_GVCN_SQL('?', '?')} AS ok`).get(x.sid, id) as any).ok === 1;   // thứ tự dấu ?: HV trước, yêu cầu sau
        conn.prepare('DELETE FROM vi_pham_tra_lai WHERE id = ?').run(id);   // một yêu cầu mở mỗi vi phạm (khoá duy nhất)
        return ok;
      };
      if (x.mid) assert(sua(null, x.mid, x.gvcn, null), 'cả lần, GVCN sửa → Chờ GVCN sửa');
      assert(sua(x.vid, null, x.gvcn, null), 'lẻ của GVCN → Chờ GVCN sửa');
      assert(!sua(x.vid, null, x.gvbm, null), 'lẻ của GVBM → Chờ GV sửa');
      assert(!sua(x.vid, null, x.gvcn, x.gvbm), 'đổi người phụ trách sang GV khác → Chờ GV sửa');
      assert(sua(x.vid, null, x.gvbm, x.gvcn), 'đổi người phụ trách sang GVCN → Chờ GVCN sửa');
    } finally { conn.exec('ROLLBACK'); }
  });

  check('PR85-K5 khung ⑤: Mô tả HV trong nhóm Chuyển lớp bỏ phần lặp đầu panel — chỉ khi lặp nguyên văn; SOS / Test / Final không kèm Thực trạng thì giữ', async () => {
    const { moTaLapDauPanel: lap } = await import('../../../shared/domain/baoPhTvv.ts');
    const cl = (dat = false, tt = false) => ({ cauDau: `**HV 01** ${dat ? 'đạt Final, ' : ''}chuyển **CP FT 141 → CP FT 142**.`,
      dong: [...(tt ? [{ nhan: 'Thực trạng' }] : []), { nhan: 'Lớp mới' }, { nhan: 'Vào lớp' }, { nhan: 'GVCN lớp mới' }] });
    const em = { lopCu: 'CP FT 141', lopMoi: 'CP FT 142' };
    const dau = { lopCu: 'CP FT 141', lopMoi: 'CP FT 142' };
    assert(lap(cl(), em, dau), 'BỎ: đầu panel "Chuyển lớp · CP FT 141 → CP FT 142", câu đầu lặp nguyên văn');
    assert(lap(cl(true, true), em, dau), 'BỎ: "đạt Final" đã có ở dòng Thực trạng');
    assert(!lap(cl(true, false), em, dau), 'GIỮ: "đạt Final" không có dòng Thực trạng — thông tin riêng');
    assert(!lap(cl(), em, { lopCu: null, lopMoi: 'CP FT 142' }), 'GIỮ: nhóm nhiều lớp cũ — đầu panel không ghi lớp cũ');
    assert(!lap(cl(), { lopCu: 'CP FT 140', lopMoi: 'CP FT 142' }, { lopCu: 'CP FT 140', lopMoi: 'CP FT 142' }), 'GIỮ: câu đầu không khớp lớp đầu panel');
    assert(!lap(cl(), em, null), 'GIỮ: nhóm trộn nguồn / không phải Chuyển lớp');
    assert(!lap({ cauDau: '**HV 01** chưa đạt kỳ vọng sau **MT1**.', dong: [] }, em, dau), 'GIỮ: SOS / Test — câu đầu mang kết quả, lượt');
    const kh = doc('web/src/modules/congViec/KhoiEmBaoPh.tsx');
    assert(/!tran && !boLap && /.test(kh) && /boLap && d\.nhan === 'Lớp mới'/.test(kh) && /\{!boLap && <span/.test(kh), 'MoTaEmBaoPh ẩn câu đầu, dòng Lớp mới, tên đầu ô khi boLap');
    assert(/dauLop=\{laChuyenLop && !tron \?/.test(doc('web/src/modules/congViec/PanelBaoPhNhieu.tsx')), 'panel nhóm chỉ truyền lớp khi dòng 2 ghi "Chuyển lớp · A → B"');
    /* N312 ③: dòng "Vào lớp" chỉ khi tuần của HV khác tuần chung ở đầu panel. */
    assert(/boTuan && d\.nhan === 'Vào lớp'/.test(kh) && /boTuan=\{!!dauLop\?\.tuan && em\.tuan === dauLop\.tuan\}/.test(kh)
      && /tuan: tuanChinh \} : null\}/.test(doc('web/src/modules/congViec/PanelBaoPhNhieu.tsx')), 'bỏ dòng "Vào lớp" khi trùng tuần chung');
  });
}
