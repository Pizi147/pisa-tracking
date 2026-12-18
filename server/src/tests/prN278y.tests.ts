/**
 * PR-69 (N278 ④, kế hoạch `docs/superpowers/specs/2026-12-18-crm-ra-soat/ke-hoach.md` 4.1a · 4.1c · 4.4): vi phạm — chip môn một dòng, cột chip theo chip dài nhất ·
 * bước "Đã thực hiện" ĐÃ XONG vẫn mang việc (mở `DaThucHienPanel`) · bước "Xử lý vi phạm" mở khung lần (`xu_ly_xong`) · Mở lại theo quyền N142 + Hoàn tác.
 * Mọi ca ghi chạy trong giao dịch cuộn lại.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { emailThu } from '../seed/emailThu.ts';

const REPO = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), '..');

export async function runPrN278yTests(t: { check: any; assert: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string; classId: (c: string) => number }) {
  const { check, assert, conn, P, TODAY, addDays, classId } = t;
  const intake: any = await import('../classes/intake.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const attachments: any = await import('../platform/attachments.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const { xoaNho, soCauSql, chayTrongRequest } = await import('../platform/nguCanhRequest.ts') as any;
  console.log('\nPR-69 · N278 ④: chip môn · bước vi phạm đã xong mở được · Mở lại theo quyền');
  const doc = (f: string) => fs.readFileSync(path.join(REPO, f), 'utf8').replace(/\r/g, '');
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const ma = (fn: () => unknown): number => { try { xoaNho(); fn(); return 200; } catch (e: any) { return e?.status ?? 500; } finally { xoaNho(); } };
  const gvcn = P.coreTeacher;
  let seq = 0;
  /** Em mới ở MB FT 101 (TVV = một TVV chi nhánh MB) + WL3 Head đã duyệt + GVCN ghi "Đã thực hiện". */
  const lanXong = () => {
    seq += 1;
    const ten = `N278y ${seq} ${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: classId('MB FT 101'), rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `n278y-${ten}` } as any);
    const sid = one('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    boLichTuTao(conn, one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", sid).id);
    const tvv = one(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN branches b ON b.id = ur.branch_id
      WHERE r.key = 'consultant' AND ur.status = 'active' AND b.code = 'MB' ORDER BY ur.user_id`).id as number;
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv, sid);
    const vp = viol.recordViolation(P.subjectTeacher, { studentId: sid, category: 'homework', ten: 'Không làm bài N278y', occurredOn: addDays(TODAY, -1) }).violation.id as number;
    const nhap = xu.deXuat(gvcn, sid, { kind: 'wl_3', violationIds: [vp], note: 'HV vi phạm nhiều lần, cần Head quyết' });
    attachments.addLink(gvcn, { ownerType: 'discipline_measure', ownerId: nhap.id, url: 'https://example.com/bang-chung', displayName: 'Biên bản' });
    xu.guiDeXuat(gvcn, nhap.id);
    yc.duyetYeuCau(P.mbManager, one(`SELECT id FROM yeu_cau_duyet WHERE loai = 'y_thuc' AND doi_tuong_id = ? AND trang_thai = 'cho'`, nhap.id).id);
    xu.daThucHien(gvcn, nhap.id, { performedOn: TODAY, performerName: 'Cô Thu', note: 'Đã họp PH' });
    xoaNho();
    return { sid, mid: nhap.id as number, tvv: loadPrincipal(tvv) };
  };
  const buoc = (p: any, mid: number, khoa: string) => { xoaNho(); const x = tuyen.dungTuyen(p, { loai: 'vi_pham', khoa: String(mid) }).buoc.find((b: any) => b.khoa === khoa); xoaNho(); return x; };
  /** GĐCN chi nhánh MB (seed có thể không có) — gán vai trong giao dịch thử cho Head chi nhánh BC. */
  const gdcnMb = () => {
    conn.prepare(`INSERT INTO user_roles (user_id, role_id, branch_id, status, created_at) SELECT ?, id, (SELECT id FROM branches WHERE code = 'MB'), 'active', '2026-01-01T00:00:00Z'
      FROM roles WHERE key = 'branch_director'`).run(P.bcManager.userId);
    xoaNho();
    return loadPrincipal(P.bcManager.userId);
  };

  check('N278y-1 · 4.1c: bước "Đã thực hiện" ĐÃ XONG mang việc `da_thuc_hien` (trước: null) — GVCN / Head / QT mở panel thường; TVV mở chỉ đọc qua tuyến (`xem`)', thu(() => {
    const x = lanXong();
    assert(one('SELECT status FROM discipline_measures WHERE id = ?', x.mid).status === 'done', 'lần xử lý đã xong');
    for (const [ten, p] of [['GVCN', gvcn], ['Head', P.mbManager], ['QT', P.admin]] as const) {
      const b = buoc(p, x.mid, 'thuc_hien');
      assert(b?.trangThai === 'xong' && b.viec?.loai === 'da_thuc_hien' && b.viec.id === x.mid && !b.viec.xem, `${ten}: ${JSON.stringify(b?.viec)}`);
    }
    const bt = buoc(x.tvv, x.mid, 'thuc_hien');
    assert(bt?.viec?.loai === 'da_thuc_hien' && bt.viec.xem === `vi_pham:${x.mid}`, `TVV chỉ xem: ${JSON.stringify(bt?.viec)}`);
    xoaNho();
    const r = tuyen.xemViecQuaTuyen(x.tvv, { loai: 'vi_pham', khoa: String(x.mid) }, 'da_thuc_hien', x.mid);
    assert(r && r.tuyen, 'TVV: đường chỉ xem trả khối + tuyến');
    assert(ma(() => tuyen.dungTuyen(P.cpManager, { loai: 'vi_pham', khoa: String(x.mid) })) === 404, 'Head chi nhánh khác: không thấy tuyến');
  }));

  check('N278y-2 · 4.1c: bước "Xử lý vi phạm" của lần mở khung lần (`xu_ly_xong`, không đường chỉ xem); xem qua tuyến với `xu_ly_xong` → 404', thu(() => {
    const x = lanXong();
    for (const p of [gvcn, P.mbManager, P.admin, x.tvv]) {
      const b = buoc(p, x.mid, 'xu_ly');
      assert(b?.viec?.loai === 'xu_ly_xong' && b.viec.id === x.mid && !b.viec.xem, JSON.stringify(b?.viec));
    }
    assert(ma(() => tuyen.xemViecQuaTuyen(x.tvv, { loai: 'vi_pham', khoa: String(x.mid) }, 'xu_ly_xong', x.mid)) === 404, 'không đường chỉ xem');
    /* Bước chỉ là mốc giữ ⌄: GV ghi, Head duyệt. */
    assert(!buoc(gvcn, x.mid, 'ghi')?.viec && !buoc(gvcn, x.mid, 'duyet')?.viec, 'mốc không mang việc');
    /* Khung lần mở từ bước của chính nó: "Việc này", không link tới chính nó. */
    assert(/<TuyenViec[^>]*dang=\{\(b\) => b\.khoa === 'xu_ly'\}/.test(doc('web/src/modules/yThuc/XuLyDaXong.tsx')), 'XuLyDaXong: bước xu_ly = Việc này');
  }));

  check('N278y-3 · 4.4 (N142, Q5): Mở lại "Đã thực hiện" — QT / Head / GĐCN chi nhánh / GVCN được (cờ `coTheSua`), Head chi nhánh khác + GVBM 403, TVV chỉ xem; Hoàn tác ghi lại đúng ngày · người', thu(() => {
    const x = lanXong();
    const gd = gdcnMb();
    for (const [ten, p] of [['QT', P.admin], ['Head', P.mbManager], ['GĐCN', gd], ['GVCN', gvcn]] as const) {
      xoaNho();
      assert(xu.xemXuLy(p, x.mid).coTheSua === true, `${ten}: thấy Kết quả (Mở lại)`);
    }
    xoaNho();
    assert(xu.xemXuLy(x.tvv, x.mid).coTheSua === false, 'TVV: chỉ xem');
    assert(ma(() => xu.chuaThucHien(P.cpManager, x.mid)) === 403 && ma(() => xu.chuaThucHien(P.subjectTeacher, x.mid)) === 403 && ma(() => xu.chuaThucHien(x.tvv, x.mid)) === 403, 'ngoài phạm vi 403');
    const cu = one('SELECT performed_on, performer_name FROM discipline_measures WHERE id = ?', x.mid);
    for (const p of [P.admin, P.mbManager, gd, gvcn]) {
      xoaNho();
      xu.chuaThucHien(p, x.mid);
      assert(one('SELECT status FROM discipline_measures WHERE id = ?', x.mid).status === 'da_duyet', 'mở lại → chờ thực hiện');
      assert(buoc(p, x.mid, 'thuc_hien')?.trangThai === 'dang', 'Tuyến: bước về đang làm');
      /* Hoàn tác (web `DaThucHienPanel.veChua`): ghi lại "Đã thực hiện" bằng ngày · người cũ, ghi chú giữ. */
      xoaNho();
      xu.daThucHien(p, x.mid, { performedOn: cu.performed_on, performerName: cu.performer_name, phDu: false });
      const m = one('SELECT status, performed_on, performer_name, note FROM discipline_measures WHERE id = ?', x.mid);
      assert(m.status === 'done' && m.performed_on === cu.performed_on && m.performer_name === cu.performer_name && m.note.includes('Đã họp PH'), JSON.stringify(m));
    }
    const w = doc('web/src/modules/yThuc/DaThucHienPanel.tsx');
    assert(/toast\.hoanTac\(t\('Đã đưa về Chưa thực hiện'\)/.test(w) && /da-thuc-hien`, \{ performedOn: cu\.ngay, \.\.\.nguoiThanhPayload\(cu\.nguoi\), phDu: false \}/.test(w), 'web: Mở lại có Hoàn tác');
  }));

  check('N278y-4 · K18: tuyến vi phạm — số câu SQL như cũ (trường thêm trong tuyến đã dựng); 1 lần hay 3 lần cùng số câu', thu(() => {
    const ids = [lanXong().mid, lanXong().mid, lanXong().mid];
    const cau = (k: number[]) => { let n = 0; xoaNho(); chayTrongRequest('GET', () => { const c0 = soCauSql(); tuyen.dungTuyenLo(P.admin, k.map((id) => ({ loai: 'vi_pham', khoa: String(id) }))); n = soCauSql() - c0; }); xoaNho(); return n; };
    const mot = cau(ids.slice(0, 1)), ba = cau(ids);
    console.log(`    tuyến vi phạm: 1 lần ${mot} câu · 3 lần ${ba} câu`);
    assert(mot === ba, `không N+1: ${mot} / ${ba}`);
  }));

  check('N278y-5 · 4.1a: chip môn một dòng (`whitespace-nowrap`); danh sách vi phạm Trao đổi với PH: cột chip `auto` theo chip dài nhất (không 28 px cố định), chi tiết thẳng cột tên', () => {
    const b = doc('web/src/modules/yThuc/BangLan.tsx');
    assert(/export function ChipMon[\s\S]{0,400}whitespace-nowrap/.test(b), 'ChipMon nowrap');
    const r = doc('web/src/modules/yThuc/TraLai.tsx');
    assert(!/84px_28px/.test(r) && /grid-cols-\[84px_auto_minmax\(0,1fr\)_auto_16px\]/.test(r), 'cột chip auto');
    assert(/const mau = mauMon\(viPham\)/.test(r) && /<CotMon x=\{x\} mau=\{mau\} \/>/.test(r) && /<CotMon mau=\{mau\} \/>/.test(r), 'mọi dòng + chi tiết cùng bộ chip ẩn');
    assert(/export function CotMon/.test(b) && /export const mauMon/.test(b), 'CotMon + mauMon dùng chung ở BangLan');
    /* Panel Xử lý (Chờ quyết · đã ghi nhận · lịch sử) và khung lần đã xong: cùng cột chip. */
    assert(/mau \? <CotMon x=\{v\} mau=\{mau\} \/>/.test(doc('web/src/modules/yThuc/DongViPham.tsx')), 'DongViPham dùng CotMon khi có mau');
    assert(/const mauVp = mauMon\(d\.viPham\)/.test(doc('web/src/modules/yThuc/XacNhanXuLyPanel.tsx')) && /const mauVp = mauMon\(vp\)/.test(doc('web/src/modules/yThuc/XuLyDaXong.tsx')), 'panel Xử lý + khung lần đã xong cùng bộ chip');
  });
}
