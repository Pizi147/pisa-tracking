/**
 * PHÉP KIỂM PR-J — mô hình Ý thức mới: Vi phạm và Biện pháp xử lý (21/09/2026).
 *
 * Tách khỏi `run.ts` vì `run.ts` đã gần một vạn dòng, và vì đây là MODULE THỨ CHÍN
 * (`server/src/yThuc/`, đặc tả §11) nên có chỗ kiểm riêng. Harness (`check`, `assert`, dữ liệu demo, các
 * tài khoản mẫu) vẫn do `run.ts` sở hữu và được truyền vào — file này không tự mở database.
 *
 * Mỗi mã luật V01–V14 · B01–B16 · W01–W06 của `thiet-ke/Y_THUC_VI_PHAM_VA_BIEN_PHAP.md` có ít nhất một phép kiểm,
 * tên phép kiểm bắt đầu bằng mã luật để tìm được bằng tay.
 */
import { boLichTuTao } from './luotThu.ts';
import type { Principal } from '../permissions.ts';
import { emailThu } from '../seed/emailThu.ts';

export type YThucTestKit = {
  check: (name: string, fn: () => void) => void;
  checkAsync: (name: string, fn: () => Promise<void>) => Promise<void>;
  assert: (cond: unknown, msg: string) => void;
  assertThrows: (fn: () => unknown, match: RegExp, msg: string) => void;
  conn: any;
  TODAY: string;
  P: Record<string, Principal>;
  addDays: (date: string, n: number) => string;
  classId: (code: string) => number;
  /** Id lớn nhất của từng bảng ngay sau khi dựng bộ demo — để phép kiểm soi dữ liệu demo không lẫn dữ liệu do chính các phép kiểm tạo ra. */
  seedMax: Record<string, number>;
  /** Ảnh chụp Ý thức của bộ demo NGAY sau seed (`chupDemoYThuc`) — các phép kiểm chạy trước có thể ghi thêm vi phạm vào cùng lớp. */
  demoYThuc?: DemoYThuc;
};

type EmChup = {
  id: number; lop: string | null; nhom: string | null; bac: number; ke: string | null; han: string | null; khai: number | null;
  deXuat: { kind: string; status: string; han: string | null } | null;
  vp: { id: number; t: string; nhan: string; han: string | null; lyDo: string | null; lop: string | null; ghiNhan: boolean }[];
};
export type DemoYThuc = { em: Record<string, EmChup>; the: { loai: string; trangThai: string; hv: string; han: string | null; bangChung: string | null; lyDoTuChoi: string | null }[] };

/** PR-YT4 (Task 11): chụp trạng thái Ý thức của các em trong bộ demo (một cửa `trangThaiYThuc`) + thẻ Ý thức / Báo QL Ý thức. */
export async function chupDemoYThuc(conn: any, homNay: string): Promise<DemoYThuc> {
  const { trangThaiYThuc } = await import('../yThuc/trangThai.ts');
  const hs = conn.prepare(`SELECT DISTINCT s.id, s.full_name FROM students s JOIN violations v ON v.student_id = s.id`).all() as any[];
  const trang = trangThaiYThuc(hs.map((h) => h.id), homNay);
  const lopCode = (id: number | null) => (id ? (conn.prepare('SELECT code FROM classes WHERE id = ?').get(id) as any)?.code ?? null : null);
  const em: Record<string, EmChup> = {};
  for (const h of hs) {
    const e = trang.get(h.id)!;
    em[h.full_name] = {
      id: h.id, lop: lopCode(e.lopId), nhom: e.nhom, bac: e.bac, ke: e.keTiep?.kind ?? null, han: e.han, khai: e.khai?.bac ?? null,
      deXuat: e.deXuat ? { kind: e.deXuat.kind, status: e.deXuat.status, han: e.deXuat.han } : null,
      vp: e.dsViPham.map((v) => {
        const k = e.viPham.get(v.id)!;
        return { id: v.id, t: k.t, nhan: k.nhan, han: k.han, lyDo: k.lyDoQuaHan, lop: lopCode(v.classId), ghiNhan: !!v.ghiNhanLuc };
      }),
    };
  }
  const the = (conn.prepare(
    `SELECT y.loai, y.trang_thai AS trangThai, s.full_name AS hv, y.han_duyet AS han, y.bang_chung AS bangChung, y.ly_do_tu_choi AS lyDoTuChoi
       FROM yeu_cau_duyet y JOIN students s ON s.id = y.hoc_vien_id WHERE y.loai IN ('y_thuc', 'bao_len_y_thuc') ORDER BY y.id`).all() as any[]);
  return { em, the };
}

export async function runYThucTests(t: YThucTestKit) {
  const { check, assert } = t;
  const domain = await import('../../../shared/domain/index.ts');

  {
  // ================================================================== bộ demo Ý thức v4 (PR-YT4 Task 11, D14 · D15 · H5) — thay J10 (18 tình huống v3)

  console.log('\nPR-J · 0. Bộ demo Ý thức v4 — mười hai tình huống a–m (trừ h) của đặc tả §10 (soi vào chính dữ liệu demo, không phải luật)');

  const { conn, TODAY } = t;
  const VMAX = t.seedMax.violations, MMAX = t.seedMax.discipline_measures;
  const rows = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const D = t.demoYThuc ?? await chupDemoYThuc(conn, TODAY);
  /** Em của bộ demo theo TÊN — hỏng ngay nếu không có, thay vì soi nhầm em khác. */
  const em = (ten: string) => {
    const e = D.em[ten];
    assert(e, `Bộ demo phải có HV "${ten}" có vi phạm`);
    return e;
  };
  const the = (loai: string, hv: string) => D.the.filter((x) => x.loai === loai && x.hv === hv);
  const nhan = (ten: string) => em(ten).vp.map((v) => v.nhan);

  check('YT4 (11) · DEMO ba luật cứng: không gì sau ngày demo; lần xử lý đã xong không chứa vi phạm xảy ra SAU ngày thực hiện; mọi liên kết trỏ đúng một học viên', () => {
    assert(VMAX > 0 && MMAX > 0, 'Bộ demo chưa có vi phạm hoặc lần xử lý nào');
    const future = one(
      `SELECT (SELECT COUNT(*) FROM violations WHERE id <= ? AND (occurred_on > ? OR reported_on > ? OR substr(created_at,1,10) > ? OR COALESCE(ghi_nhan_luc,'') > ?))
            + (SELECT COUNT(*) FROM discipline_measures WHERE id <= ? AND (substr(created_at,1,10) > ? OR COALESCE(performed_on,'') > ? OR COALESCE(quyet_luc,'') > ?
                 OR substr(COALESCE(confirmed_at,''),1,10) > ?)) AS n`, VMAX, TODAY, TODAY, TODAY, TODAY, MMAX, TODAY, TODAY, TODAY, TODAY).n;
    assert(future === 0, `${future} dòng Ý thức trong bộ demo nằm sau ngày demo ${TODAY}`);
    const late = rows(
      `SELECT dm.id FROM discipline_measures dm JOIN measure_violations mv ON mv.measure_id = dm.id JOIN violations v ON v.id = mv.violation_id
        WHERE dm.status = 'done' AND v.occurred_on > dm.performed_on AND dm.id <= ?`, MMAX);
    assert(late.length === 0, `Lần xử lý ${late[0]?.id} đã xong mà chứa vi phạm xảy ra sau ngày thực hiện`);
    const cross = rows(
      `SELECT dm.id FROM discipline_measures dm JOIN measure_violations mv ON mv.measure_id = dm.id JOIN violations v ON v.id = mv.violation_id
        WHERE v.student_id != dm.student_id AND dm.id <= ?`, MMAX);
    assert(cross.length === 0, 'Có lần xử lý chứa vi phạm của học viên khác');
    assert(!rows(`SELECT id FROM discipline_measures WHERE id <= ? AND status IN ('preparing', 'nhap')`, MMAX).length, 'Không còn "Đang chuẩn bị" / nháp trong bộ demo');
  });

  check('YT4 (11) · DEMO vi phạm đã XOÁ: đúng một, còn đúng MỘT dòng audit giữ nội dung (Trần Thu Hà — "Không nộp bài Reading")', () => {
    const del = rows(`SELECT * FROM audit_logs WHERE action = 'violation.delete' AND entity_label LIKE 'Bộ demo · %'`);
    assert(del.length === 1, `Đúng một vi phạm đã xoá trong bộ demo, đang có ${del.length}`);
    const b = JSON.parse(del[0].before_json);
    assert(b.studentId === em('Trần Thu Hà').id && /Không nộp bài Reading/.test(b.description) && Array.isArray(b.measureIds), del[0].before_json);
    /* id có thể được dòng ghi sau dùng lại (SQLite không AUTOINCREMENT) — soi đúng dòng đã xoá: cùng em, cùng nội dung. */
    assert(!rows('SELECT id FROM violations WHERE id = ? AND student_id = ? AND description = ?', del[0].entity_id, b.studentId, b.description).length, 'Vi phạm đã xoá mà còn dòng');
  });

  check('YT4 (11) · DEMO (a) → N246 Trần Thu Hà: 2 vi phạm của GVBM có dấu "Đã xem" cũ → "Đã ghi nhận" (chưa đủ 3 / 2 tuần, không việc)', () => {
    const e = em('Trần Thu Hà');
    assert(e.vp.length === 2 && e.vp.every((v) => v.t === 'da_ghi_nhan' && v.ghiNhan) && e.nhom === null, JSON.stringify(e));
  });

  check('YT4 (11) · DEMO (b) Lê Quang Huy: 3 vi phạm 08–10/09 ghi 10/09 → Cần xử lý, hạn hôm nay (còn 1 ngày), bậc kế RP 1.1', () => {
    const e = em('Lê Quang Huy');
    assert(e.nhom === 'bat_buoc' && e.vp.length === 3 && e.vp.every((v) => v.t === 'can_xu_ly' && v.han === TODAY), JSON.stringify(e.vp));
    assert(e.ke === 'report_1' && t.addDays(TODAY, 0) === e.han, 'bậc kế / hạn');
  });

  check('YT4 (11) · DEMO (c) Phạm Bảo Ngọc: 3 vi phạm ghi 07–09/09 → Quá hạn (vì chưa xử lý; N246: vi phạm chưa ghi nhận lấy hạn chờ quyết nếu sớm hơn), không thẻ Báo Head (N206 Q1)', () => {
    const e = em('Phạm Bảo Ngọc');
    const q = e.vp.filter((v) => v.t === 'qua_han');
    assert(e.nhom === 'qua_han' && q.length === 3 && q.every((v) => v.lyDo === 'xu-ly' && !!v.han && v.han <= '2026-09-13') && q.some((v) => v.nhan === 'Quá hạn 1 ngày'), JSON.stringify(e.vp));
    assert(!the('bao_len_y_thuc', 'Phạm Bảo Ngọc').some((x) => x.trangThai === 'cho'), 'không thẻ Báo Head');
  });

  /* Chủ SP 06/11: vi phạm chưa xem vẫn Quá hạn (việc đỏ của GVCN) nhưng KHÔNG Báo QL — thẻ seed (nếu có) tự đóng ở lượt quét. */
  check('YT4 (11) · DEMO (d) → N246 Vũ Hải Đăng: 1 vi phạm cô Trang ghi 04/09, GVCN chưa quyết → Quá hạn chờ quyết (hạn 08/09), KHÔNG thẻ Báo QL đang chờ', () => {
    const e = em('Vũ Hải Đăng');
    assert(e.vp.length === 1 && e.vp[0].t === 'qua_han' && e.vp[0].lyDo === 'xem' && e.vp[0].han === '2026-09-08' && !e.vp[0].ghiNhan, JSON.stringify(e.vp));
    assert(!the('bao_len_y_thuc', 'Vũ Hải Đăng').some((x) => x.trangThai === 'cho'), 'không thẻ Báo QL đang chờ');
  });

  check('YT4 (11) · DEMO (e) Nguyễn Minh An: RP 1.1 → RP 1.2 → WL1 (có tệp) → bậc kế "RP 2.1 + M"; một vi phạm Mới', () => {
    const e = em('Nguyễn Minh An');
    assert(e.bac === 3 && e.ke === 'report_4_meeting' && e.nhom === 'moi', JSON.stringify({ bac: e.bac, ke: e.ke, nhom: e.nhom }));
    const wl1 = one(`SELECT id FROM discipline_measures WHERE student_id = ? AND kind = 'wl_1' AND status = 'done' AND id <= ?`, e.id, MMAX);
    assert(wl1 && one(`SELECT COUNT(*) n FROM attachments WHERE owner_type = 'discipline_measure' AND owner_id = ?`, wl1.id).n === 1, 'WL1 có tệp');
  });

  check('YT4 (11) · DEMO (f) Lương Gia Bảo: khai bậc 6 (WL2) + 3 vi phạm → đề xuất WL3 chờ QL, thẻ Ý thức có bằng chứng, hạn duyệt còn 2 ngày', () => {
    const e = em('Lương Gia Bảo');
    assert(e.khai === 6 && e.nhom === 'cho_duyet' && e.vp.every((v) => v.t === 'cho_duyet'), JSON.stringify(e));
    assert(e.deXuat?.kind === 'wl_3' && e.deXuat.status === 'cho_duyet' && e.deXuat.han === t.addDays(TODAY, 1), JSON.stringify(e.deXuat));
    const c = the('y_thuc', 'Lương Gia Bảo');
    assert(c.length === 1 && c[0].trangThai === 'cho' && JSON.parse(c[0].bangChung ?? '[]').length === 1 && c[0].han === t.addDays(TODAY, 1), JSON.stringify(c));
  });

  check('YT4 (11) · DEMO (g) Kiều Minh Đức: đề xuất Đình chỉ bị từ chối (có lý do) → vi phạm về Cần xử lý, hạn tính từ ngày QL từ chối (16/09)', () => {
    const e = em('Kiều Minh Đức');
    assert(e.nhom === 'bat_buoc' && e.vp.every((v) => v.t === 'can_xu_ly' && v.han === '2026-09-16'), JSON.stringify(e.vp));
    const c = the('y_thuc', 'Kiều Minh Đức');
    assert(c.length === 1 && c[0].trangThai === 'tu_choi' && (c[0].lyDoTuChoi ?? '').length >= 10, JSON.stringify(c));
  });

  check('YT4 (11) · DEMO (i) Tô Ngọc Hân: HS cũ khai bậc 2 (H5) → bậc kế WL1, GVCN tự Xác nhận xử lý được (không cần QL)', () => {
    const e = em('Tô Ngọc Hân');
    assert(e.khai === 2 && e.bac === 2 && e.ke === 'wl_1', JSON.stringify(e));
  });

  check('YT4 (11) · DEMO (j) Quách Thành Nam (D15): 3 vi phạm ở MB FT 101, chuyển sang MB FT 102 ngày 12/09 → vẫn Cần xử lý (dính), hạn đặt lại 16/09 (M-08)', () => {
    const e = em('Quách Thành Nam');
    assert(e.lop === 'MB FT 102' && e.vp.length === 3 && e.vp.every((v) => v.lop === 'MB FT 101'), JSON.stringify(e));
    assert(e.nhom === 'bat_buoc' && e.han === '2026-09-16' && e.vp.every((v) => v.t === 'can_xu_ly'), JSON.stringify(e.vp));
  });

  check('YT4 (11) · DEMO (k) Mạc Tuấn Kiệt: khai WL1 → RP 2.1 + M → RP 2.2 → bậc kế "WL2" (không cần QL)', () => {
    const e = em('Mạc Tuấn Kiệt');
    assert(e.khai === 3 && e.bac === 5 && e.ke === 'wl_2', JSON.stringify(e));
  });

  check('YT4 (11) · DEMO (l) Nguyễn Bảo Trâm: lớp thường FOU → BE, RP 1.1 ở khoá trước vẫn cùng chuỗi → bậc kế RP 1.2 (Q-C)', () => {
    const e = em('Nguyễn Bảo Trâm');
    assert(e.lop === 'HD BE 21' && e.bac === 1 && e.ke === 'report_2', JSON.stringify(e));
    const r1 = one(`SELECT cycle_id FROM discipline_measures WHERE student_id = ? AND kind = 'report_1' AND id <= ?`, e.id, MMAX);
    const hienTai = one(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`, e.id);
    assert(r1 && hienTai && r1.cycle_id !== hienTai.id, 'RP 1.1 nằm ở lộ trình khoá trước');
  });

  check('YT4 (11) · DEMO (m) Hà Phương Linh: Meeting CX/GĐCN QL duyệt + Đã thực hiện → "Đã xử lý · Meeting CX/GĐCN", bậc giữ RP 1.1 (M-11)', () => {
    const e = em('Hà Phương Linh');
    assert(nhan('Hà Phương Linh').filter((x) => x === 'Đã xử lý · Meeting CX/GĐCN').length === 2, nhan('Hà Phương Linh').join(' ; '));
    assert(e.bac === 1 && e.ke === 'report_2' && e.nhom === 'da_xu_ly', JSON.stringify(e));
    assert(the('y_thuc', 'Hà Phương Linh').some((x) => x.trangThai === 'duyet'), 'thẻ đã duyệt');
  });

  check('YT4 (11) · DEMO Q5 + T27 → N246: vi phạm GVCN tự ghi → Đã ghi nhận (Đỗ Minh Khôi); N36: lớp thường → FT giữ bậc (Trần Hải Kiên: RP 1.1, 2 ở lớp BE → sang FT vẫn bậc 2, kế WL1)', () => {
    const k = em('Đỗ Minh Khôi');
    assert(k.vp.length === 2 && k.vp.every((v) => v.t === 'da_ghi_nhan'), JSON.stringify(k.vp));
    const ki = em('Trần Hải Kiên');
    assert(ki.bac === 2 && ki.ke === 'wl_1' && ki.vp.filter((v) => v.t === 'da_xu_ly').length === 4, JSON.stringify(ki));
  });

  check('PR-J · DEMO #11 + #12 + #13 + #14 + #15 Case học thuật giữ nguyên: mức Bình thường và mức Gấp; SOS chỉ ghi nhận có LÝ DO; SOS gắn vào case đang mở; GV tạo case trực tiếp không có tín hiệu', () => {
    assert(one(`SELECT COUNT(*) n FROM sos_cases WHERE urgency = 'attention' AND id <= ?`, t.seedMax.sos_cases).n > 0, '#11 Không có case học thuật mức Bình thường');
    assert(one(`SELECT COUNT(*) n FROM sos_cases WHERE urgency = 'urgent' AND origin_kind = 'teacher_report' AND id <= ?`, t.seedMax.sos_cases).n > 0, '#12 Không có case học thuật mức Gấp');
    const noted = rows(`SELECT resolution_note FROM case_signals WHERE status = 'noted'`);
    assert(noted.length > 0 && noted.every((s) => s.resolution_note && s.resolution_note.trim().length > 0), '#13 Mọi tín hiệu "ghi nhận, không tạo case" phải kèm lý do');
    const linked = rows(`SELECT sg.case_id, sc.status FROM case_signals sg JOIN sos_cases sc ON sc.id = sg.case_id WHERE sg.status = 'linked'`);
    assert(linked.some((s) => s.status !== 'done'), '#14 Không có tín hiệu nào gắn vào case đang mở');
    const direct = rows(`SELECT sc.id FROM sos_cases sc WHERE sc.origin_kind = 'teacher_report' AND sc.id <= ? AND NOT EXISTS (SELECT 1 FROM case_signals sg WHERE sg.case_id = sc.id)`, t.seedMax.sos_cases);
    assert(direct.length > 0, '#15 Không có case học thuật do GV tạo trực tiếp (không qua tín hiệu)');
  });

  }

  console.log('\nPR-J · 1. Từ vựng thuần của Ý thức (shared/domain/yThuc.ts)');

  check('PR-J · J2 Năm nhóm vi phạm đúng thứ tự bày ra, bỏ `Tham gia trên lớp` (Y04)', () => {
    assert(JSON.stringify(domain.VIOLATION_CATEGORIES) === JSON.stringify(['attendance', 'homework', 'conduct', 'classroom', 'other']),
      `Năm nhóm sai: ${JSON.stringify(domain.VIOLATION_CATEGORIES)}`);
    const labels = domain.VIOLATION_CATEGORIES.map((c) => domain.VIOLATION_CATEGORY_LABEL[c]);
    assert(JSON.stringify(labels) === JSON.stringify(['Chuyên cần', 'BTVN', 'Thái độ / hành vi', 'Kỷ luật lớp học', 'Khác']),
      `Nhãn năm nhóm sai: ${JSON.stringify(labels)}`);
    assert(!labels.some((l) => /Tham gia/.test(l)), 'Nhóm "Tham gia trên lớp" đã bỏ');
    /* Dữ liệu cũ nhóm `participation` đổi sang `Thái độ / hành vi`. */
    assert(domain.legacyTopicToViolationCategory('participation') === 'conduct', 'participation phải đổi sang conduct');
    assert(domain.legacyTopicToViolationCategory('homework') === 'homework' && domain.legacyTopicToViolationCategory('attendance') === 'attendance'
      && domain.legacyTopicToViolationCategory('other') === 'other', 'Ba nhóm còn lại giữ nguyên');
  });

  console.log('\nPR-J · 2. Bốn bảng mới (J1)');

  const colsOf = (table: string) => (t.conn.prepare(`PRAGMA table_info(${table})`).all() as any[]).map((c) => c.name as string);
  const indexesOf = (table: string) => (t.conn.prepare(`PRAGMA index_list(${table})`).all() as any[]).map((i) => i.name as string);

  check('PR-J · J1 Bảng violations đúng cột của đặc tả §4.1 — và KHÔNG có severity · status · due_date · episode_no · urgency', () => {
    const cols = colsOf('violations');
    const want = ['id', 'student_id', 'cycle_id', 'class_id', 'category', 'skill', 'occurred_on', 'reported_on', 'reported_by', 'ten', 'description',
      'valid', 'invalid_reason', 'invalidated_by', 'invalidated_at', 'idempotency_key', 'created_at', 'updated_at',
      /* PR-YT4: Ghi nhận (V4-1) — trạng thái vẫn suy ra, không có cột status */ 'ghi_nhan_luc', 'ghi_nhan_boi',
      /* PR-Pb2-b (Q14): hạn xử lý chốt + ngày phản hồi — hai NGÀY, vẫn không có cột status */ 'han_xu_ly', 'phan_hoi_ngay',
      /* TINH-HINH (chủ SP 12/11): "Chỉ nhắc nhở" — cờ, không phải trạng thái */ 'chi_nhac',
      /* LG-12: cờ "Yêu cầu GVCN xử lý" + "Không xử lý" (ngày, người, lý do) — vẫn không có cột status */ 'yeu_cau_xu_ly', 'khong_xu_ly_luc', 'khong_xu_ly_boi', 'khong_xu_ly_ly_do',
      /* DUONG-LUI-2 (N50 câu 5): QL "Không xử lý" vượt luật — cờ, không phải trạng thái */ 'khong_xu_ly_vuot',
      /* VI-PHAM-NHIEU (N82): nhiều nhóm / kỹ năng một lần ghi */ 'nhom_ds', 'ky_nang_ds', /* tuyến quá hạn (N125): máy rút */ 'rut_luc', /* N158: Khôi phục */ 'khoi_phuc_luc', /* Đợt 40b: đề xuất nâng bậc */ 'de_xuat_nang_bac'];
    assert(JSON.stringify(cols) === JSON.stringify(want), `Cột violations sai: ${cols.join(', ')}`);
    for (const banned of ['severity', 'status', 'due_date', 'episode_no', 'urgency']) {
      assert(!cols.includes(banned), `violations không được có cột ${banned} (quyết định của đặc tả §4.1, không phải thiếu sót)`);
    }
    for (const ix of ['idx_violation_student', 'idx_violation_class', 'idx_violation_valid']) {
      assert(indexesOf('violations').includes(ix), `Thiếu chỉ mục ${ix}`);
    }
  });

  check('PR-J · J1 Bảng discipline_measures đúng cột §4.2 — hai trạng thái, không có cột duyệt', () => {
    const cols = colsOf('discipline_measures');
    const want = ['id', 'student_id', 'cycle_id', 'class_id', 'kind', 'custom_name', 'status', 'owner_user_id', 'note', 'performed_on',
      'performed_by', 'performer_name', 'participants', 'confirmed_by', 'confirmed_at', 'violation_count_at_confirm', 'idempotency_key',
      'created_at', 'created_by', 'updated_at', /* PR-YT4: ngày QL duyệt / từ chối */ 'quyet_luc',
      /* BAOPH-0 (4.6): giao việc "Đã thực hiện" — người được giao · hạn đặt tay (không phải cột duyệt) */ 'phu_trach_id', 'giao_boi', 'giao_luc', 'han_chon',
      /* TEP-XU-LY (N116 ③): tệp vi phạm bỏ khỏi khối Tệp của lần xử lý */ 'tep_bo',
      /* N159: mốc mở panel · x4 đề xuất thay lần cũ */ 'mo_luc', 'thay_cho',
      /* Đợt 69: mã trước khi đổi sang thang RF */ 'kind_goc'];
    assert(JSON.stringify(cols) === JSON.stringify(want), `Cột discipline_measures sai: ${cols.join(', ')}`);
    assert(!cols.some((c) => /approv|pending/.test(c)), 'Y01: không có cột duyệt');
    for (const ix of ['idx_measure_student', 'idx_measure_class', 'idx_measure_preparing']) {
      assert(indexesOf('discipline_measures').includes(ix), `Thiếu chỉ mục ${ix}`);
    }
  });

  check('PR-J · J1 measure_violations là bảng nối NHIỀU–NHIỀU: khoá chính (biện pháp, vi phạm), không nhét khoá ngoại vào bảng nào khác', () => {
    const cols = colsOf('measure_violations');
    assert(JSON.stringify(cols) === JSON.stringify(['measure_id', 'violation_id', 'added_by', 'added_at']), `Cột sai: ${cols.join(', ')}`);
    const pk = (t.conn.prepare('PRAGMA table_info(measure_violations)').all() as any[]).filter((c) => c.pk > 0).map((c) => c.name);
    assert(pk.join() === 'measure_id,violation_id', `Khoá chính sai: ${pk.join()}`);
    assert(indexesOf('measure_violations').includes('idx_mv_violation'), 'Thiếu chỉ mục theo vi phạm');
    assert(!colsOf('violations').includes('measure_id') && !colsOf('discipline_measures').includes('violation_id'),
      'Một vi phạm gắn nhiều biện pháp, một biện pháp chứa nhiều vi phạm: không có khoá ngoại ở hai bảng chính');
  });

  check('PR-J · J1 violation_history đúng cột §4.4', () => {
    const cols = colsOf('violation_history');
    assert(JSON.stringify(cols) === JSON.stringify(['id', 'violation_id', 'field', 'old_value', 'new_value', 'reason', 'actor_user_id', 'created_at']),
      `Cột sai: ${cols.join(', ')}`);
    assert(indexesOf('violation_history').includes('idx_vh_violation'), 'Thiếu chỉ mục');
  });

  // ================================================================== dữ liệu và tài khoản dùng chung cho các phép kiểm dưới

  const { assertThrows, conn, P, TODAY, addDays } = t;
  const intake = await import('../classes/intake.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const viol = await import('../yThuc/violations.ts');

  const CLASS = t.classId('MB FT 101');
  const one = (sql: string, ...args: unknown[]) => (conn.prepare(sql).get(...args) as any)?.n as number;
  /** Học viên mới, riêng cho từng phép kiểm, để số đếm của phép này không lẫn với phép khác. */
  const makeStudent = (name: string, classId = CLASS): { id: number; cycleId: number } => {
    intake.commitIntake(P.admin, { classId, rows: [{ fullName: `PJ ${name}`, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `pj-${name}` });
    const st = conn.prepare('SELECT id FROM students WHERE full_name = ?').get(`PJ ${name}`) as any;
    const cy = conn.prepare("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'").get(st.id) as any;
    assert(st && cy, `Không dựng được học viên thử "${name}"`);
    boLichTuTao(conn, cy.id);   // PR-MT: em thử Ý thức không cần lịch MT tự tạo (luotThu.ts)
    return { id: st.id, cycleId: cy.id };
  };
  /** Giáo viên KHÔNG có phân công nào ở lớp thử — kiểm "ngoài phạm vi". */
  const outsider = loadPrincipal((conn.prepare(
    `SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id
      WHERE r.key = 'teacher' AND ur.user_id NOT IN (SELECT user_id FROM teacher_assignments WHERE class_id = ? AND status = 'active')
      ORDER BY ur.user_id LIMIT 1`).get(CLASS) as any).id);
  const gvbm = P.w1Teacher;       // dạy Writing 1 ở lớp thử, không chủ nhiệm
  const gvbm2 = P.w2Teacher;      // đồng nghiệp: dạy Writing 2
  const gvcn = P.coreTeacher;     // chủ nhiệm lớp thử
  const recordTho = (who: Principal, studentId: number, extra: Record<string, unknown> = {}) =>
    viol.recordViolation(who, { studentId, category: 'homework', description: 'Không nộp bài Writing Task 2 buổi này', ...extra } as any) as any;
  /* G3-19 (Môn bắt buộc) đã bỏ — N82 (chủ SP 29/11): kỹ năng chọn nhiều hoặc để trống. */
  const record = recordTho;
  const vid = (r: any) => r.violation.id as number;

  console.log('\nPR-J · 3. Ghi vi phạm (V01–V08)');

  check('PR-J · V01 Mọi giáo viên dạy lớp ghi được vi phạm cho học viên của lớp — không cần HV có SOS; ngoài lớp thì không', () => {
    const st = makeStudent('V01');
    assert(!one('SELECT COUNT(*) n FROM case_signals WHERE student_id = ?', st.id) && !one('SELECT COUNT(*) n FROM sos_cases WHERE student_id = ?', st.id),
      'Học viên thử phải chưa có SOS hay case nào');
    for (const [name, who] of [['GVBM', gvbm], ['GVBM khác', gvbm2], ['GVCN', gvcn], ['Head MB', P.mbManager], ['Quản trị', P.admin]] as const) {
      const r = record(who, st.id, { description: `${name} ghi một vi phạm hợp lệ` });
      assert(r.violation.id > 0 && r.violation.studentId === st.id && r.violation.reportedBy === who.userId, `${name} không ghi được vi phạm`);
    }
    assertThrows(() => record(outsider, st.id), /phạm vi|quyền/, 'Giáo viên không dạy lớp này ghi được vi phạm');
    assertThrows(() => record(P.cpManager, st.id), /phạm vi|quyền/, 'Head chi nhánh khác ghi được vi phạm');
    assertThrows(() => record(gvbm, 999999), /Không tìm thấy/, 'Ghi cho học viên không tồn tại');
    /* Học viên đã rời lớp thì không còn "học viên của lớp". */
    const gone = makeStudent('V01 đã nghỉ');
    conn.prepare("UPDATE enrollments SET status = 'completed' WHERE student_id = ?").run(gone.id);
    /* RKC-3a: em đã học xong khoá → ghi vào lớp vừa học xong (không chặn) — chỉ em CHƯA TỪNG xếp lớp mới chặn. */
    record(gvbm, gone.id);
    const khongLop = makeStudent('V01 chưa xếp lớp');
    conn.prepare('DELETE FROM enrollments WHERE student_id = ?').run(khongLop.id);
    assertThrows(() => record(P.mbManager, khongLop.id), /chưa xếp lớp|phạm vi|quyền/, 'Ghi vi phạm cho HV chưa từng xếp lớp');   // DON-LUONG K23: học xong khoá → "xếp lớp mới trước khi ghi vi phạm"
  });

  check('PR-J · V02 Bắt buộc học viên · nhóm · ô Vi phạm 3–60 ký tự (PR-LUI-a1); môn, Mô tả và tệp là tùy chọn', () => {
    const st = makeStudent('V02');
    assertThrows(() => record(gvbm, st.id, { category: undefined }), /nhóm/i, 'Thiếu nhóm');
    assertThrows(() => record(gvbm, st.id, { category: 'participation' }), /nhóm/i, 'Nhóm Tham gia trên lớp đã bỏ (Y04)');
    assertThrows(() => record(gvbm, st.id, { category: 'severe' }), /nhóm/i, 'Nhóm lạ');
    assertThrows(() => record(gvbm, st.id, { description: 'ng' }), /3 ký tự/, 'Vi phạm 2 ký tự');
    assertThrows(() => record(gvbm, st.id, { description: '         x         ' }), /3 ký tự/, 'Vi phạm toàn khoảng trắng');
    assertThrows(() => record(gvbm, st.id, { ten: 'x'.repeat(61), description: undefined }), /Tối đa 60 ký tự/, 'Vi phạm 61 ký tự');
    const exact = record(gvbm, st.id, { description: '12345678' });
    assert(exact.violation.ten === '12345678' && exact.violation.moTa === '', 'Chữ ngắn gửi kiểu cũ thành Vi phạm');
    for (const c of ['attendance', 'homework', 'conduct', 'classroom']) {
      assert(record(gvbm, st.id, { category: c, description: `Vi phạm nhóm ${c} hợp lệ`, occurredOn: addDays(TODAY, -3) }).violation.category === c, `Nhóm ${c} không nhận`);
    }
    assertThrows(() => record(gvbm, st.id, { skill: 'kungfu' }), /môn/i, 'Môn lạ');
  });

  check('PR-J · V03 Ngày xảy ra mặc định hôm nay, cho chọn ngày quá khứ, KHÔNG cho ngày tương lai; ngày ghi nhận là ngày hệ thống', () => {
    const st = makeStudent('V03');
    const today = record(gvbm, st.id).violation;
    assert(today.occurredOn === TODAY && today.reportedOn === TODAY, `Mặc định phải là hôm nay: ${today.occurredOn}/${today.reportedOn}`);
    const past = record(gvbm, st.id, { occurredOn: addDays(TODAY, -4), description: 'GV nhớ ra vi phạm từ mấy hôm trước' }).violation;
    assert(past.occurredOn === addDays(TODAY, -4) && past.reportedOn === TODAY, 'Ngày xảy ra ≠ ngày ghi nhận (GV nhớ ra muộn)');
    assertThrows(() => record(gvbm, st.id, { occurredOn: addDays(TODAY, 1) }), /tương lai/, 'Ngày mai');
    assertThrows(() => record(gvbm, st.id, { occurredOn: '2026-13-45' }), /Ngày xảy ra/, 'Ngày không hợp lệ');
  });

  check('PR-J · V04 Môn tự điền theo phân công của GV ở lớp đó; dạy nhiều môn thì để trống; bỏ trống rõ ràng thì giữ trống; sửa được', () => {
    const st = makeStudent('V04');
    assert(record(gvbm, st.id).violation.skill === 'writing1', 'GV chỉ dạy Writing 1 → tự điền writing1');
    assert(record(gvbm, st.id, { skill: 'speaking' }).violation.skill === 'speaking', 'GV sửa sang môn khác được');
    assert(record(gvbm, st.id, { skill: null }).violation.skill === null, 'GV chủ động bỏ trống thì phải trống');
    assert(record(P.mbManager, st.id).violation.skill === null, 'Quản lý không dạy môn nào → để trống');
    /* GV dạy hai môn ở lớp này: hệ thống không đoán. */
    const extra = Number(conn.prepare(
      `INSERT INTO teacher_assignments (class_id, user_id, skill, is_core, status, effective_from, created_at)
       VALUES (?, ?, 'speaking', 0, 'active', '2026-01-01', ?)`).run(CLASS, gvbm.userId, new Date().toISOString()).lastInsertRowid);
    try {
      const two = loadPrincipal(gvbm.userId);
      /* N82 (chủ SP 29/11, thay G3-19): dạy hai môn không đoán, không bắt buộc — để trống được; chọn nhiều kỹ năng được. */
      assert(recordTho(two, st.id).violation.skill === null, 'GV dạy hai môn không chọn: để trống');
      assert(record(two, st.id, { skill: 'speaking' }).violation.skill === 'speaking', 'GV dạy hai môn chọn một môn');
      const hai = record(two, st.id, { skills: ['speaking', 'writing1'] }).violation;
      assert(hai.skills.length === 2 && hai.skills.includes('speaking') && hai.skills.includes('writing1') && /·/.test(hai.skillLabel), `hai kỹ năng: ${JSON.stringify([hai.skills, hai.skillLabel])}`);
      assert(record(two, st.id, { skills: [] }).violation.skills.length === 0, 'skills [] = để trống');
      const lo = viol.recordViolations(two, { studentIds: [st.id], lines: [{ category: 'homework', ten: 'Quên vở' }], idempotencyKey: 'g319-lo-thieu-mon' }) as any;
      assert(lo.ok.length === 1 && lo.loi.length === 0, 'ghi nhiều: không môn vẫn ghi được');
      assert(domain.dsLoiGhiViPham({ hocVien: [st.id], dong: [{ nhom: ['homework'], ten: 'Quên vở' }] }).length === 0
        && domain.dsLoiGhiViPham({ hocVien: [st.id], dong: [{ nhom: [], ten: 'Quên vở' }] })[0]?.khoa === 'nhom-1', 'web: nhóm là danh sách, trống thì lỗi ô Nhóm');
    } finally { conn.prepare('DELETE FROM teacher_assignments WHERE id = ?').run(extra); }
  });

  check('N82 · nhiều nhóm một lần ghi = MỘT vi phạm: lưu category = nhóm đầu + nhom_ds, nhãn ghép; luật 3 lần / 2 tuần đếm 1 (soLanCuaViPham); sửa nhóm có lịch sử; lọc theo nhóm thứ hai thấy', () => {
    const st = makeStudent('N82');
    const v = record(gvbm, st.id, { categories: ['conduct', 'homework', 'homework'], ten: 'Quên vở, nói chuyện' }).violation;
    const r = conn.prepare('SELECT category, nhom_ds, skill, ky_nang_ds FROM violations WHERE id = ?').get(v.id) as any;
    assert(r.category === 'homework' && r.nhom_ds === 'homework,conduct', `cột: ${JSON.stringify(r)}`);
    assert(v.categories.join(',') === 'homework,conduct' && v.categoryLabel.includes(' · '), `view: ${JSON.stringify([v.categories, v.categoryLabel])}`);
    assert(domain.soLanCuaViPham(v) === 1, 'N82: một lần ghi = 1 lần');
    /* hai lần ghi (một lần 2 nhóm) → chưa đủ 3 → chưa bắt buộc */
    record(gvbm, st.id, { categories: ['attendance', 'classroom'], ten: 'Đi muộn, mất trật tự' });
    const em = viol.listViolations(gvcn, { studentId: st.id }).rows;
    assert(em.length === 2 && em.every((x: any) => x.trangThai !== 'can_xu_ly'), `2 lần ghi (4 nhóm) chưa bắt buộc: ${em.map((x: any) => x.trangThai)}`);
    assert(viol.listViolations(gvcn, { studentId: st.id, category: 'conduct' }).rows.length === 1, 'lọc theo nhóm thứ hai thấy');
    const sua = viol.editViolation(gvbm, v.id, { categories: ['other'] });
    assert(sua.categories.join(',') === 'other' && (conn.prepare('SELECT nhom_ds FROM violations WHERE id = ?').get(v.id) as any).nhom_ds === null, 'sửa về một nhóm: nhom_ds NULL');
    assert((conn.prepare(`SELECT old_value, new_value FROM violation_history WHERE violation_id = ? AND field = 'category'`).get(v.id) as any)?.old_value === 'homework,conduct', 'lịch sử sửa nhóm ghi danh sách cũ');
    assertThrows(() => record(gvbm, st.id, { categories: ['xx'] }), /nhóm/i, 'nhóm lạ phải 400');
    /* PTA rà #2352 P2: cảnh báo trùng theo MỌI nhóm (chung ≥ 1 nhóm), câu nêu đúng nhóm trùng; nhãn lịch sử dịch từng mã. */
    const ngay = (viol.listViolations(gvcn, { studentId: st.id }).rows.find((x: any) => x.categories.includes('attendance')) as any).occurredOn;
    const tr = viol.similarViolations(gvcn, { studentId: st.id, category: 'conduct,attendance', occurredOn: ngay });
    assert(tr.length === 1 && tr[0].categories.includes('attendance'), `trùng theo nhóm thứ hai: ${tr.length}`);
    assert(/Chuyên cần/.test(domain.cauCanhBaoTrung(tr as any, null, ['conduct', 'attendance']) ?? ''), `câu trùng: ${domain.cauCanhBaoTrung(tr as any, null, ['conduct', 'attendance'])}`);
    const ls = domain.nhanLichSuViPham({ field: 'category', oldValue: 'homework,conduct', newValue: 'other' } as any);
    assert(ls.cu.includes(' · ') && !ls.cu.includes(','), `nhãn lịch sử: ${JSON.stringify(ls)}`);
  });

  check('PR-LUI-a1 · V05 Nhóm `Khác` không còn ô Ghi rõ: ô Vi phạm là chữ ngắn đó, Mô tả đứng riêng', () => {
    const st = makeStudent('V05');
    assertThrows(() => record(gvbm, st.id, { category: 'other', ten: 'ab' }), /ít nhất 3 ký tự/, 'Vi phạm 2 ký tự');
    const ok = record(gvbm, st.id, { category: 'other', ten: 'Quên sách', description: 'Không mang sách buổi 12' });
    assert(ok.violation.category === 'other' && ok.violation.ten === 'Quên sách' && ok.violation.moTa === 'Không mang sách buổi 12', JSON.stringify(ok.violation));
    const sua = viol.editViolation(gvbm, ok.violation.id, { description: 'Không mang sách buổi 12 và 13' }) as any;
    assert(sua.ten === 'Quên sách' && sua.moTa === 'Không mang sách buổi 12 và 13', `Sửa Mô tả không đụng Vi phạm: ${JSON.stringify(sua)}`);
    assert(record(gvbm, st.id, { category: 'attendance', description: 'Đi muộn 20' }).violation.id > 0, 'Nhóm thường cũng chỉ cần Vi phạm');
  });

  check('PR-J · V06 Cảnh báo trùng MỀM: cùng học viên · nhóm · ngày → trả bản đang có, KHÔNG chặn, KHÔNG tự gộp', () => {
    const st = makeStudent('V06');
    const first = record(gvcn, st.id, { category: 'homework', description: 'Không nộp bài về nhà lần đầu' });
    assert(first.similar.length === 0, 'Vi phạm đầu tiên thì không có gì trùng');
    const probe = viol.similarViolations(gvbm, { studentId: st.id, category: 'homework', occurredOn: TODAY }) as any[];
    assert(probe.length === 1 && probe[0].id === vid(first) && probe[0].reportedByName, `Phải trả về đúng bản ghi đang có kèm tên GV ghi: ${JSON.stringify(probe)}`);
    const second = record(gvbm, st.id, { category: 'homework', description: 'Không nộp bài về nhà — GV khác cũng thấy' });
    assert(second.violation.id !== vid(first), 'Cảnh báo mềm KHÔNG được chặn: vẫn phải tạo dòng thứ hai');
    assert(second.similar.length === 1 && second.similar[0].id === vid(first), 'Kết quả ghi phải kèm bản trùng để form hiện "Xem vi phạm đó"');
    assert(one('SELECT COUNT(*) n FROM violations WHERE student_id = ?', st.id) === 2, 'Không tự gộp, không tự xoá');
    assert((viol.similarViolations(gvbm, { studentId: st.id, category: 'conduct', occurredOn: TODAY }) as any[]).length === 0, 'Khác nhóm thì không trùng');
    assert((viol.similarViolations(gvbm, { studentId: st.id, category: 'homework', occurredOn: addDays(TODAY, -1) }) as any[]).length === 0, 'Khác ngày thì không trùng');
    viol.deleteViolation(P.mbManager, vid(first));
    viol.deleteViolation(P.mbManager, vid(second));
    assert((viol.similarViolations(gvbm, { studentId: st.id, category: 'homework', occurredOn: TODAY }) as any[]).length === 0, 'Vi phạm đã xoá không tính là trùng');
  });

  check('NT-SUA · Hoàn tác ghi vi phạm: người vừa ghi xoá được ngay bản vừa tạo (thùng rác 30 ngày), số vi phạm của HV trở lại như trước; GV khác không xoá được', () => {
    const st = makeStudent('NT-SUA');
    const truoc = one('SELECT COUNT(*) n FROM violations WHERE student_id = ?', st.id);
    const v = vid(record(gvbm, st.id, { description: 'Vi phạm vừa ghi, bấm Hoàn tác trong toast' }));
    assert(one('SELECT COUNT(*) n FROM violations WHERE student_id = ?', st.id) === truoc + 1, 'đã ghi');
    assertThrows(() => viol.deleteViolation(gvbm2, v), /không có quyền|người ghi|chủ nhiệm/, 'Hoàn tác chỉ của người ghi / GVCN / Head');
    const kq = viol.deleteViolation(gvbm, v);
    assert(kq.ok && kq.thungRacId > 0, `Hoàn tác = xoá vào thùng rác (khôi phục được): ${JSON.stringify(kq)}`);
    assert(one('SELECT COUNT(*) n FROM violations WHERE student_id = ?', st.id) === truoc, 'Hoàn tác trả số vi phạm về như trước');
  });

  check('PR-J · V07 Gửi lại cùng một request (idempotency_key) không tạo dòng thứ hai', () => {
    const st = makeStudent('V07');
    const a = record(gvbm, st.id, { idempotencyKey: 'pj-v07-key' });
    /* Đếm audit TRƯỚC và SAU lần gửi lại: mã vi phạm có thể tái dùng sau khi một vi phạm cao nhất bị xoá (V13′) nên không đếm theo mã một mình. */
    const auditOf = () => one("SELECT COUNT(*) n FROM audit_logs WHERE action = 'violation.record' AND entity_id = ?", vid(a));
    const auditBefore = auditOf();
    const b = record(gvbm, st.id, { idempotencyKey: 'pj-v07-key' });
    assert(vid(a) === vid(b), 'Cùng khoá phải trả về cùng vi phạm');
    assert(one('SELECT COUNT(*) n FROM violations WHERE student_id = ?', st.id) === 1, 'Chỉ một dòng');
    assert(auditOf() === auditBefore, 'Thử lại không ghi audit thêm');
  });

  check('PR-J · V07 (rà soát) Khoá gửi lại chỉ phát lại cho ĐÚNG người, ĐÚNG học viên — dùng khoá của bản ghi khác thì bị từ chối, không lộ vi phạm của HV khác', () => {
    const a = makeStudent('V07 khóa A'), b = makeStudent('V07 khóa B');
    const first = record(gvbm, a.id, { idempotencyKey: 'pj-v07-scope' });
    assertThrows(() => record(gvbm, b.id, { idempotencyKey: 'pj-v07-scope' }), /khoá|đã dùng/i, 'Cùng khoá cho học viên khác phải bị từ chối');
    assertThrows(() => record(gvbm2, a.id, { idempotencyKey: 'pj-v07-scope' }), /khoá|đã dùng/i, 'Người khác dùng khoá của người ghi phải bị từ chối');
    assert(one('SELECT COUNT(*) n FROM violations WHERE student_id = ?', b.id) === 0, 'Bị từ chối mà vẫn ghi vi phạm cho HV B');
    assert(vid(record(gvbm, a.id, { idempotencyKey: 'pj-v07-scope' })) === vid(first), 'Người ghi gửi lại đúng khoá cho đúng HV vẫn phải nhận lại bản cũ');
  });

  check('PR-J · V08 (PR-YT4) Ghi vi phạm KHÔNG sinh biện pháp, case, tín hiệu, việc — N503: GVCN một tin "Vi phạm mới" mỗi lần ghi, không tin khoá cũ', () => {
    const st = makeStudent('V08');
    const count = () => ['discipline_measures', 'measure_violations', 'sos_cases', 'case_signals', 'tasks', 'case_interventions']
      .map((tb) => `${tb}=${one(`SELECT COUNT(*) n FROM ${tb}`)}`).join(' ');
    const before = count();
    record(gvbm, st.id, { occurredOn: addDays(TODAY, -8), description: 'Vi phạm cũ hơn năm ngày, vẫn không sinh gì' });
    record(gvbm, st.id, { category: 'attendance', description: 'Nghỉ không phép ba buổi liên tiếp' });
    assert(count() === before, `Ghi vi phạm đã sinh dữ liệu ở nơi khác:\n  trước: ${before}\n  sau:   ${count()}`);
    assert(one(`SELECT COUNT(*) n FROM notifications WHERE entity_id = ? AND dedup_key LIKE 'yt-moi:%'`, st.id) === 0, 'còn tin khoá cũ');
    assert(one(`SELECT COUNT(*) n FROM notifications WHERE user_id = ${gvcn.userId} AND kind = 'discipline' AND entity_id = ? AND dedup_key LIKE 'vp-cn:%'`, st.id) === 2, 'GVCN không nhận tin');
  });

  console.log('\nPR-J · 4. Sửa vi phạm (V09–V10) — phần xoá (V11′–V14′) do PR-T thay, xem sosV3.tests.ts');

  check('PR-J · V09 Sửa mô tả · nhóm · môn · ngày xảy ra; mỗi trường đổi ghi MỘT dòng lịch sử (cũ → mới); giữ luật V02–V05', () => {
    const st = makeStudent('V09');
    const v = vid(record(gvbm, st.id, { ten: 'Vi phạm ban đầu', description: 'Mô tả ban đầu của vi phạm' }));
    viol.editViolation(gvbm, v, { description: 'Mô tả đã sửa cho rõ hơn', category: 'attendance', skill: 'reading', occurredOn: addDays(TODAY, -2) });
    const row = conn.prepare('SELECT * FROM violations WHERE id = ?').get(v) as any;
    assert(row.description === 'Mô tả đã sửa cho rõ hơn' && row.category === 'attendance' && row.skill === 'reading' && row.occurred_on === addDays(TODAY, -2), 'Giá trị mới chưa lưu');
    const hist = conn.prepare('SELECT field, old_value, new_value FROM violation_history WHERE violation_id = ? ORDER BY id').all(v) as any[];
    const by = Object.fromEntries(hist.map((h) => [h.field, h]));
    assert(hist.length === 4 && by.description.old_value === 'Mô tả ban đầu của vi phạm' && by.description.new_value === 'Mô tả đã sửa cho rõ hơn'
      && by.category.old_value === 'homework' && by.category.new_value === 'attendance'
      && by.skill.old_value === 'writing1' && by.skill.new_value === 'reading' && by.occurred_on.new_value === addDays(TODAY, -2),
      `Lịch sử sai: ${JSON.stringify(hist)}`);
    viol.editViolation(gvbm, v, { description: 'Mô tả đã sửa cho rõ hơn' });
    assert(one('SELECT COUNT(*) n FROM violation_history WHERE violation_id = ?', v) === 4, 'Không đổi gì thì không ghi lịch sử');
    assertThrows(() => viol.editViolation(gvbm, v, { ten: 'ab' }), /3 ký tự/, 'Sửa Vi phạm xuống dưới 3 ký tự');
    assertThrows(() => viol.editViolation(gvbm, v, { occurredOn: addDays(TODAY, 3) }), /tương lai/, 'Đổi sang ngày tương lai');
    assertThrows(() => viol.editViolation(gvbm, v, { occurredOn: '2026-99-99' }), /Ngày xảy ra/, 'Đổi sang ngày sai định dạng');
    const again = viol.editViolation(gvbm, v, { description: 'Mô tả sửa lần ba, vẫn hợp lệ' }) as any;
    assert(again.id === v && again.description === 'Mô tả sửa lần ba, vẫn hợp lệ', 'Sửa phải trả về bản ghi mới');
  });

  check('PR-LUI-a1 · V09 vi phạm "Khác" CŨ (`A — B`, cột ten NULL) hiện tách A / B; form gửi lại nguyên chữ đã tách thì cột giữ nguyên, chỉ ngày/môn đổi', () => {
    const st = makeStudent('V09K');
    const v = vid(record(gvbm, st.id, { description: 'Mô tả cũ chưa tách' }));
    conn.prepare(`UPDATE violations SET category = 'other', ten = NULL, description = 'Quên sách — Không mang sách buổi 12' WHERE id = ?`).run(v);
    const doc = viol.loadViolation(v);
    assert(doc.ten === 'Quên sách' && doc.moTa === 'Không mang sách buổi 12', JSON.stringify(doc));
    const sua = viol.editViolation(gvbm, v, {
      category: 'other', ten: doc.ten, description: doc.moTa, occurredOn: addDays(TODAY, -1), skill: 'reading',
    }) as any;
    const row = conn.prepare('SELECT ten, description, occurred_on, skill FROM violations WHERE id = ?').get(v) as any;
    assert(row.ten === null && row.description === 'Quên sách — Không mang sách buổi 12', `Cột chữ giữ nguyên: ${JSON.stringify(row)}`);
    assert(row.occurred_on === addDays(TODAY, -1) && row.skill === 'reading' && sua.ten === 'Quên sách', `Ngày/môn phải đổi: ${JSON.stringify(row)}`);
    const doi = viol.editViolation(gvbm, v, { ten: 'Quên vở' }) as any;
    assert(doi.ten === 'Quên vở' && doi.moTa === 'Không mang sách buổi 12', 'Sửa Vi phạm lưu ten thật, Mô tả đã tách');
  });

  check('PR-J · V10 Ai sửa hoặc xoá được: người ghi (của mình) · GVCN của lớp · Quản lý trong phạm vi — GV khác không sửa được vi phạm đồng nghiệp', () => {
    const st = makeStudent('V10');
    const v = vid(record(gvbm, st.id, { description: 'Vi phạm do GV Writing 1 ghi' }));
    assertThrows(() => viol.editViolation(gvbm2, v, { description: 'GV Writing 2 sửa hộ đồng nghiệp' }), /không có quyền|người ghi|chủ nhiệm/, 'Đồng nghiệp sửa được vi phạm của người khác');
    assertThrows(() => viol.deleteViolation(gvbm2, v), /không có quyền|người ghi|chủ nhiệm/, 'Đồng nghiệp xoá được vi phạm của người khác');
    assertThrows(() => viol.editViolation(outsider, v, { description: 'Người ngoài lớp sửa' }), /phạm vi|quyền/, 'Giáo viên ngoài lớp sửa được');
    assertThrows(() => viol.editViolation(P.cpManager, v, { description: 'Head chi nhánh khác sửa' }), /phạm vi|quyền/, 'Head chi nhánh khác sửa được');
    viol.editViolation(gvbm, v, { description: 'Người ghi tự sửa lỗi của chính mình' });
    viol.editViolation(gvcn, v, { description: 'GVCN của lớp sửa vi phạm của GVBM' });
    viol.editViolation(P.mbManager, v, { description: 'Head trong phạm vi sửa vi phạm' });
    viol.editViolation(P.admin, v, { description: 'Quản trị hệ thống sửa vi phạm' });
    const other = vid(record(gvbm2, st.id, { description: 'Vi phạm do GV Writing 2 ghi' }));
    viol.deleteViolation(gvcn, other);
    const mine = vid(record(gvbm, st.id, { description: 'Vi phạm của mình ghi nhầm HV', category: 'conduct' }));
    viol.deleteViolation(gvbm, mine);
    assert(one('SELECT COUNT(*) n FROM violations WHERE id IN (?, ?)', other, mine) === 0, 'Cả hai phải đã bị xoá');
  });

  // ================================================================== PR-YT4: khối Biện pháp xử lý v3 (B01–B16, Y01) thay bằng khối 4–5 của prYt4.tests.ts

  const xuLySvc = await import('../yThuc/xuLy.ts');
  const attachmentsSvc = await import('../platform/attachments.ts');

  /** Ghi `n` vi phạm cho một học viên (khác ngày để không trùng), trả về danh sách id. */
  const violations = (studentId: number, n: number, extra: Record<string, unknown> = {}): number[] =>
    Array.from({ length: n }, (_, i) => vid(record(gvbm, studentId, {
      occurredOn: addDays(TODAY, -(i + 1)), description: `Vi phạm thứ ${i + 1} dùng cho phép kiểm xử lý`, ...extra,
    })));
  /** Một lần Xác nhận xử lý v4 (bậc tự điền — máy chủ quyết). */
  const xuLy = (who: Principal, studentId: number, ids: number[]) =>
    xuLySvc.xacNhanXuLy(who, studentId, { violationIds: ids, performedOn: addDays(TODAY, -1), performerName: 'Cô Thu (GVCN)', note: 'Đã gọi điện và gửi report cho gia đình' }) as any;
  const link = (who: Principal, measureId: number, name = 'Bằng chứng xử lý') =>
    attachmentsSvc.addLink(who, { ownerType: 'discipline_measure', ownerId: measureId, url: 'https://example.com/bang-chung', displayName: name });

  // PR-YT4: khối cảnh báo mềm 5 ngày (W01–W06) thay bằng khối 3 của prYt4.tests.ts (một cửa trạng thái, Quá hạn / Bắt buộc).

  // ================================================================== Tám chỉ số Ý thức (J6, HOP_DONG_SO_LIEU §5)

  const metricsSvc = await import('../worklist/metrics.ts');
  const mbId = (conn.prepare("SELECT id FROM branches WHERE code = 'MB'").get() as any).id as number;
  const cpId = (conn.prepare("SELECT id FROM branches WHERE code = 'CP'").get() as any).id as number;
  const ms = (who: Principal, id: string, f: Record<string, unknown> = {}) => metricsSvc.metricSet(who, id, f as any) as any;
  const ids = (sql: string, ...args: unknown[]) => (conn.prepare(sql).all(...args) as any[]).map((r) => r.id as number);
  /** Lớp ĐANG HỌC của học viên — dùng cho chỉ số hiện trạng; chỉ số theo kỳ dùng lớp GHI LÚC ĐÓ. */
  const NOW_BRANCH = `(SELECT c2.branch_id FROM enrollments e2 JOIN classes c2 ON c2.id = e2.class_id
                        WHERE e2.student_id = v.student_id AND e2.status = 'active' ORDER BY e2.id DESC LIMIT 1)`;

  console.log('\nPR-J · 9. Tám chỉ số Ý thức (J6) — mỗi chỉ số MỘT hàm trả tập ID');

  check('PR-J · J6 Sổ chỉ số có đủ bảy chỉ số Ý thức (v3 bỏ `vi-pham-khong-hieu-luc`) đúng đơn vị và loại thời gian; không còn "Tái diễn Ý thức"; ba đơn vị (vi phạm · học viên · biện pháp) khác nhau', () => {
    const want: Record<string, [string, string]> = {
      'vi-pham-tong': ['vi-pham', 'phat-sinh-trong-ky'], 'vi-pham-chua-xu-ly': ['vi-pham', 'hien-trang'],
      'hv-co-vi-pham': ['hoc-vien', 'phat-sinh-trong-ky'],
      'hv-can-xu-ly': ['hoc-vien', 'hien-trang'], 'bien-phap-da-thuc-hien': ['bien-phap', 'ket-qua-trong-ky'],
      'bien-phap-cho-duyet': ['bien-phap', 'hien-trang'], 'bien-phap-theo-loai': ['bien-phap', 'ket-qua-trong-ky'],
      /* PR-YT4 */ 'hv-theo-bac': ['hoc-vien', 'hien-trang'],
    };
    for (const [id, [unit, time]] of Object.entries(want)) {
      const m = domain.metricById(id) as any;
      assert(m, `Sổ thiếu chỉ số ${id}`);
      assert(m.donVi === unit && m.thoiGian === time, `${id}: đơn vị/thời gian sai (${m.donVi}/${m.thoiGian})`);
      for (const f of ['ten', 'cauHoi', 'tapDuDieuKien', 'khuTrung', 'drilldown']) assert(String(m[f] ?? '').trim(), `${id} thiếu trường ${f}`);
      assert(metricsSvc.LISTED_METRICS.includes(id), `${id} phải có hàm tập ID`);
    }
    assert(!(domain.METRICS as readonly any[]).some((m) => /tái diễn/i.test(m.ten)), 'Chỉ số "Tái diễn Ý thức" đã hết hiệu lực');
    assert(new Set(['vi-pham', 'hoc-vien', 'bien-phap'].map((u) => domain.METRIC_UNIT_LABEL[u as keyof typeof domain.METRIC_UNIT_LABEL])).size === 3, 'Ba đơn vị phải có nhãn riêng');
  });

  check('PR-J · J6 `vi-pham-tong`: đếm theo NGÀY XẢY RA không theo ngày ghi nhận; vi phạm đã xoá không còn trong tập', () => {
    const st = makeStudent('J6 tổng');
    const old = vid(record(gvbm, st.id, { occurredOn: addDays(TODAY, -40), description: 'Vi phạm xảy ra từ 40 ngày trước, mới ghi hôm nay' }));
    const recent = vid(record(gvbm, st.id, { occurredOn: addDays(TODAY, -2), category: 'attendance', description: 'Vi phạm mới xảy ra hai ngày trước' }));
    const bad = vid(record(gvbm, st.id, { occurredOn: addDays(TODAY, -1), category: 'conduct', description: 'Vi phạm sẽ bị xoá ngay sau đó' }));
    viol.deleteViolation(gvcn, bad);
    const week = ms(P.mbManager, 'vi-pham-tong', { branchId: mbId, from: addDays(TODAY, -7), to: TODAY });
    assert(week.ids.includes(recent) && !week.ids.includes(old) && !week.ids.includes(bad), 'Kỳ 7 ngày: có vi phạm mới, KHÔNG có vi phạm 40 ngày trước dù ghi hôm nay, KHÔNG có vi phạm đã xoá');
    const all = ms(P.mbManager, 'vi-pham-tong', { branchId: mbId });
    assert(all.ids.includes(old) && all.ids.includes(recent) && !all.ids.includes(bad), 'Không giới hạn kỳ: có cả hai, vẫn không có vi phạm đã xoá');
    assert(all.n === all.ids.length && all.unit === 'vi-pham', 'Số phải là độ dài của tập ID và có đơn vị vi phạm');
    const truth = ids(`SELECT v.id FROM violations v JOIN classes c ON c.id = v.class_id WHERE c.branch_id = ? ORDER BY v.id`, mbId);
    assert(JSON.stringify([...all.ids].sort((a: number, b: number) => a - b)) === JSON.stringify(truth), 'Tập ID phải bằng sự thật độc lập dựng bằng SQL');
  });

  check('PR-J · J6 `hv-co-vi-pham`: đếm DUY NHẤT học viên có vi phạm — HV có ba vi phạm vẫn là MỘT học viên; HV chỉ có vi phạm đã xoá thì không', () => {
    const many = makeStudent('J6 nhiều'), onlyBad = makeStudent('J6 chỉ xoá');
    violations(many.id, 3);
    const [x] = violations(onlyBad.id, 1);
    viol.deleteViolation(gvcn, x);
    const r = ms(P.mbManager, 'hv-co-vi-pham', { branchId: mbId });
    assert(r.ids.filter((id: number) => id === many.id).length === 1 && r.ids.includes(many.id), 'HV có ba vi phạm xuất hiện đúng một lần');
    assert(!r.ids.includes(onlyBad.id), 'HV chỉ có vi phạm đã xoá không được đếm');
    assert(r.unit === 'hoc-vien' && r.n === r.ids.length && new Set(r.ids).size === r.ids.length, 'Đơn vị học viên, số = độ dài tập, không trùng');
    const truth = ids(`SELECT DISTINCT v.student_id AS id FROM violations v JOIN classes c ON c.id = v.class_id WHERE c.branch_id = ? ORDER BY v.student_id`, mbId);
    assert(JSON.stringify([...r.ids].sort((a: number, b: number) => a - b)) === JSON.stringify(truth), 'Tập ID phải bằng sự thật độc lập');
    const vp = ms(P.mbManager, 'vi-pham-tong', { branchId: mbId });
    assert(vp.n > r.n, 'Số vi phạm và số học viên là hai đơn vị khác nhau, không bằng nhau');
  });

  check('PR-J · J6 Quyền: Quản lý chỉ thấy chi nhánh mình (hỏi chi nhánh khác bị từ chối), Quản trị thấy tất cả, GVBM và GVCN không xem thống kê chi nhánh (số 0, có nhãn) — drill-down cùng quyền với số tổng', () => {
    const st = makeStudent('J6 quyền');
    const [v] = violations(st.id, 1);
    for (const id of ['vi-pham-tong', 'vi-pham-chua-xu-ly', 'hv-co-vi-pham']) {
      const mb = ms(P.mbManager, id), cp = ms(P.cpManager, id);
      const own = id === 'hv-co-vi-pham' ? st.id : v;
      assert(mb.ids.includes(own) && !cp.ids.includes(own), `${id}: dữ liệu chi nhánh MB không được lẫn vào Quản lý CP`);
      assertThrows(() => ms(P.cpManager, id, { branchId: mbId }), /phạm vi/, `${id}: Head CP hỏi chi nhánh MB phải bị từ chối chứ không trả tập rút gọn`);
      assert(ms(P.admin, id).ids.includes(own), `${id}: Quản trị thấy toàn hệ thống`);
      assert(ms(P.admin, id, { branchId: cpId }).ids.every((x: number) => !mb.ids.includes(x)), `${id}: lọc chi nhánh CP không chứa dữ liệu MB`);
      for (const [name, who] of [['GVBM', gvbm], ['GVCN', gvcn]] as const) {
        const r = ms(who, id);
        assert(r.ids.length === 0 && r.n === 0 && r.empty === true && r.note === 'Không có dữ liệu trong phạm vi', `${name} không có quyền xem thống kê chi nhánh — phải là rỗng có nhãn, không phải toàn hệ thống: ${JSON.stringify({ n: r.n, empty: r.empty, note: r.note })}`);
      }
    }
    const resp = metricsSvc.metricResponse(ms(P.mbManager, 'vi-pham-tong', { branchId: mbId }), true) as any;
    assert(resp.n === resp.ids.length && resp.rows.length === resp.ids.length && resp.rows.every((r: any) => r.title && r.href.startsWith('/hoc-vien/')),
      'Panel danh sách: số = độ dài tập = số dòng, mỗi dòng có tên và đường dẫn');
    const mResp = metricsSvc.metricResponse(ms(P.mbManager, 'bien-phap-da-thuc-hien', { branchId: mbId }), true) as any;
    assert(mResp.rows.length === mResp.ids.length && mResp.rows.every((r: any) => r.title && r.sub), 'Dòng của tập biện pháp cũng đủ tên và học viên');
  });

  // ================================================================== Kho tệp cho vi phạm và biện pháp, ba khu vực của lớp

  console.log('\nPR-J · 10. Bằng chứng của vi phạm và biện pháp; ba khu vực của lớp (J8)');

  await t.checkAsync('PR-J · J8 Kho tệp có nơi chủ cho vi phạm và biện pháp: quyền xem = quyền xem học viên, quyền thêm/gỡ = quyền sửa bản ghi chủ (B10: biện pháp đã thực hiện vẫn bổ sung được)', async () => {
    const st = makeStudent('J8 tệp');
    const [v] = violations(st.id, 1);
    /* Vi phạm: người ghi và GVCN thêm được; đồng nghiệp chỉ xem. */
    const own = attachmentsSvc.addLink(gvbm, { ownerType: 'violation', ownerId: v, url: 'https://example.com/anh-chup', displayName: 'Ảnh chụp lớp' }) as any;
    assert(own.id > 0, 'Người ghi thêm được bằng chứng cho vi phạm của mình');
    assert((attachmentsSvc.listAttachments(gvbm2, 'violation', v) as any[]).length === 1, 'Đồng nghiệp dạy lớp xem được bằng chứng');
    assertThrows(() => attachmentsSvc.addLink(gvbm2, { ownerType: 'violation', ownerId: v, url: 'https://example.com/x', displayName: 'x' }), /quyền/, 'Đồng nghiệp thêm được bằng chứng vào vi phạm của người khác');
    assertThrows(() => attachmentsSvc.listAttachments(outsider, 'violation', v), /phạm vi|quyền/, 'Giáo viên ngoài lớp xem được bằng chứng');
    assertThrows(() => attachmentsSvc.listAttachments(P.cpManager, 'violation', v), /phạm vi|quyền/, 'Head chi nhánh khác xem được bằng chứng');
    assert(attachmentsSvc.addLink(gvcn, { ownerType: 'violation', ownerId: v, url: 'https://example.com/gvcn', displayName: 'GVCN bổ sung' }).id > 0, 'GVCN thêm được');
    assert((viol.violationDetail(gvbm, v) as any).attachmentCount === 2, 'Chi tiết vi phạm đếm đúng tệp');
    await attachmentsSvc.removeAttachment(gvbm, own.id);
    /* Biện pháp: GVBM đọc được, không thêm được; GVCN thêm được kể cả khi đã thực hiện. */
    const m = xuLy(gvcn, st.id, [v]);   // PR-YT4: lần xử lý xong ngay (không còn Đang chuẩn bị)
    assertThrows(() => attachmentsSvc.addLink(gvbm, { ownerType: 'discipline_measure', ownerId: m.id, url: 'https://example.com/y', displayName: 'y' }), /quyền/, 'GVBM thêm được bằng chứng cho biện pháp');
    const file = link(gvcn, m.id, 'Ghi chú cuộc gặp') as any;
    assert((attachmentsSvc.listAttachments(gvbm, 'discipline_measure', m.id) as any[]).length === 1, 'GVBM đọc được bằng chứng của biện pháp');
    assert(link(gvcn, m.id, 'Bổ sung sau khi thực hiện').id > 0, 'Biện pháp đã thực hiện vẫn bổ sung được bằng chứng');
    await attachmentsSvc.removeAttachment(gvcn, file.id);
    assert(one("SELECT COUNT(*) n FROM audit_logs WHERE action = 'attachment.delete' AND entity_id = ?", file.id) === 1, 'Gỡ tệp của biện pháp có audit');
  });


  // ================================================================== PR-K3: rà soát sau PR-K2 (§7.1 "Gần đây" theo học viên, canRecord)

  console.log('\nPR-K3 · 14. Rà soát PR-K2: "Gần đây" theo từng học viên, canRecord của bảng ba khu vực (K3-1, K3-5)');

  const permsMod = await import('../permissions.ts');

  // ================================================================== Gọi thẳng đường HTTP (nghiệm thu 5, 22)

  const { createApp } = await import('../app.ts');
  const { createSession } = await import('../auth.ts');
  const server = createApp().listen(0);
  const port = (server.address() as any).port as number;
  const call = async (who: Principal | null, method: string, url: string, body?: unknown) => {
    const headers: Record<string, string> = { 'content-type': 'application/json' };
    if (who) headers.cookie = `pisa_demo_session=${createSession(who.userId)}`;
    const res = await fetch(`http://127.0.0.1:${port}/api${url}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    let json: any = null;
    try { json = await res.json(); } catch { /* không có thân */ }
    return { status: res.status, json };
  };

  const hs = makeStudent('HTTP');
  const hv = violations(hs.id, 3);
  const noAuth = await call(null, 'GET', `/classes/${CLASS}/y-thuc`);
  const gvbmXuLy = await call(gvbm, 'POST', `/students/${hs.id}/y-thuc/xu-ly`, { violationIds: hv, performedOn: TODAY, note: 'GVBM thử xác nhận xử lý' });
  const gvbmKhai = await call(gvbm, 'POST', `/students/${hs.id}/y-thuc/khai-bac`, { bac: 2, ghiChu: 'GVBM khai thử' });
  const gvbmDeXuat = await call(gvbm, 'POST', `/students/${hs.id}/y-thuc/de-xuat`, { kind: 'suspension', violationIds: hv, note: 'GVBM đề xuất thử đình chỉ' });
  const gvbmBoard = await call(gvbm, 'GET', `/classes/${CLASS}/y-thuc`);
  const gvcnBoard = await call(gvcn, 'GET', `/classes/${CLASS}/y-thuc`);
  const gvbmHv = await call(gvbm, 'GET', `/students/${hs.id}/y-thuc`);
  const r1 = await call(gvcn, 'POST', `/students/${hs.id}/y-thuc/xu-ly`, { violationIds: [hv[0]], performedOn: TODAY, performerName: 'Cô Thu', note: 'Đã trao đổi với HV và gia đình', bacDaThay: 0 });
  const r1Cu = await call(gvcn, 'POST', `/students/${hs.id}/y-thuc/xu-ly`, { violationIds: [hv[1]], performedOn: TODAY, note: 'Bấm từ panel cũ còn bậc 0', bacDaThay: 0 });
  const gvbmRead = await call(gvbm, 'GET', `/y-thuc/xu-ly/${r1.json?.id}`);
  const hs5 = makeStudent('HTTP WL3');
  const hv5 = violations(hs5.id, 4);
  const khai5 = await call(gvcn, 'POST', `/students/${hs5.id}/y-thuc/khai-bac`, { bac: 6, ghiChu: 'Đã WL2 tháng 8 (giấy)' });
  const wl3XuLy = await call(gvcn, 'POST', `/students/${hs5.id}/y-thuc/xu-ly`, { violationIds: hv5.slice(0, 2), performedOn: TODAY, note: 'Sau WL2 là RP 3.1, tự xác nhận được' });
  const wl3Nhap = await call(gvcn, 'POST', `/students/${hs5.id}/y-thuc/de-xuat`, { kind: 'wl_3', violationIds: hv5.slice(2), note: 'Đề xuất WL3 sau WL2' });
  const wl3KhongTep = await call(gvcn, 'POST', `/y-thuc/xu-ly/${wl3Nhap.json?.id}/gui`);   // N146: WL không tệp → 400, nháp còn
  await call(gvcn, 'POST', '/attachments/link', { ownerType: 'discipline_measure', ownerId: wl3Nhap.json?.id, url: 'https://example.com/wl3', displayName: 'Thư WL3' });
  const wl3Gui = await call(gvcn, 'POST', `/y-thuc/xu-ly/${wl3Nhap.json?.id}/gui`);
  const vPost = await call(gvbm, 'POST', '/violations', { studentId: hs.id, category: 'attendance', description: 'Đi muộn 15 phút buổi sáng', idempotencyKey: 'pj-http-1' });
  const vPostAgain = await call(gvbm, 'POST', '/violations', { studentId: hs.id, category: 'attendance', description: 'Đi muộn 15 phút buổi sáng', idempotencyKey: 'pj-http-1' });
  const vOutsider = await call(outsider, 'POST', '/violations', { studentId: hs.id, category: 'attendance', description: 'Người ngoài lớp ghi vi phạm' });
  const vPeer = await call(gvbm2, 'PATCH', `/violations/${vPost.json?.violation?.id}`, { description: 'Đồng nghiệp sửa vi phạm của người khác' });
  const vSimilar = await call(gvbm2, 'GET', `/violations/similar?studentId=${hs.id}&category=attendance&occurredOn=${TODAY}`);
  const statCp = await call(P.cpManager, 'GET', `/metrics/vi-pham-tong?branchId=${mbId}`);
  const statGvbm = await call(gvbm, 'GET', '/metrics/vi-pham-tong?rows=1');
  const statMb = await call(P.mbManager, 'GET', `/metrics/vi-pham-tong?rows=1&branchId=${mbId}`);
  /* MA-QL-VIEC: QL làm thay GVCN, cách khác Nâng 1 bậc → áp thẳng một bước (không thẻ Chờ duyệt). */
  const hs6 = makeStudent('HTTP Head ap');
  const hv6 = violations(hs6.id, 2);
  const qlHv = await call(P.mbManager, 'GET', `/students/${hs6.id}/y-thuc`);
  const gvcnHv = await call(gvcn, 'GET', `/students/${hs6.id}/y-thuc`);
  const qlNhap = await call(P.mbManager, 'POST', `/students/${hs6.id}/y-thuc/de-xuat`, { kind: 'meeting_cx', violationIds: hv6, note: 'Head áp Meeting CX ngay, không qua thẻ duyệt' });
  const qlLink = await call(P.mbManager, 'POST', '/attachments/link', { ownerType: 'discipline_measure', ownerId: qlNhap.json?.id, url: 'https://example.com/meeting', displayName: 'Biên bản' });
  const qlGui = await call(P.mbManager, 'POST', `/y-thuc/xu-ly/${qlNhap.json?.id}/gui`);
  server.close();

  console.log('\nPR-J · 11. Gọi thẳng đường HTTP — máy chủ từ chối, không chỉ ẩn nút');

  check('PR-J · #22 (PR-YT4) GVBM gọi thẳng API Xác nhận xử lý · Khai bậc · Đề xuất → 403; đọc tab lớp, tab HV, một lần xử lý thì được; chưa đăng nhập → 401', () => {
    assert(noAuth.status === 401, `Chưa đăng nhập: ${noAuth.status}`);
    for (const [name, r] of [['xác nhận xử lý', gvbmXuLy], ['khai bậc', gvbmKhai], ['đề xuất', gvbmDeXuat]] as const) {
      assert(r.status === 403, `GVBM ${name} qua HTTP phải bị 403, được ${r.status} ${JSON.stringify(r.json)}`);
    }
    assert(gvbmRead.status === 200 && gvbmRead.json?.id === r1.json?.id && gvbmRead.json?.canManage === false, 'GVBM đọc được lần xử lý của lớp mình dạy');
    assert(gvbmHv.status === 200 && gvbmHv.json?.canManage === false && gvbmHv.json?.canRecord === true, 'GVBM đọc tab Ý thức của HV');
    assert(gvbmBoard.status === 200 && gvbmBoard.json?.canManage === false && gvcnBoard.json?.canManage === true,
      'Tab Ý thức của lớp: GVBM đọc được nhưng canManage = false; GVCN = true');
    for (const k of ['nhom', 'dongThoiGian']) assert(k in (gvbmBoard.json ?? {}), `Tab Ý thức của lớp thiếu khung ${k} (M6)`);
  });

  check('PR-J · #5 (PR-YT4) Gọi thẳng HTTP: bậc do máy chủ quyết (RP 1.1), panel cũ → 409; khai WL2 → bậc kế RP 3.1 xác nhận một bước được (200), WL3 chỉ đi bằng đề xuất: không tệp vẫn gửi được (N117)', () => {
    assert(r1.status === 200 && r1.json?.kind === 'report_1' && r1.json?.status === 'done', `Lần đầu: ${r1.status} ${JSON.stringify(r1.json)}`);
    assert(r1Cu.status === 409 && /Bậc đã đổi/.test(r1Cu.json?.error ?? ''), `Panel cũ: ${r1Cu.status} ${r1Cu.json?.error}`);
    assert(khai5.status === 200, `Khai bậc 6: ${khai5.status} ${khai5.json?.error}`);
    assert(wl3XuLy.status === 200 && wl3XuLy.json?.kind === 'report_7' && wl3XuLy.json?.status === 'done', `Sau WL2 một bước: ${wl3XuLy.status} ${JSON.stringify(wl3XuLy.json)}`);
    assert(wl3KhongTep.status === 400, `N146 · WL không tệp → 400: ${wl3KhongTep.status}`);
    assert(wl3Nhap.status === 200 && wl3Gui.status === 200 && wl3Gui.json?.status === 'cho_duyet', `N146 · có link thì gửi được: ${wl3Gui.status} ${wl3Gui.json?.error}`);
  });

  check('MA-QL-VIEC · QL gửi cách khác Nâng 1 bậc → áp thẳng: done (N278 ②), không thẻ Chờ duyệt, có việc Trao đổi với PH, nhật ký "QL áp"; GVCN vẫn qua QL (qlApThang false)', () => {
    assert(qlHv.json?.qlApThang === true && gvcnHv.json?.qlApThang === false, `qlApThang QL / GVCN: ${qlHv.json?.qlApThang} / ${gvcnHv.json?.qlApThang}`);
    assert(qlNhap.status === 200 && qlLink.status === 200 && qlGui.status === 200 && qlGui.json?.status === 'done', `QL gửi: ${qlGui.status} ${JSON.stringify(qlGui.json)}`);
    const id = qlNhap.json?.id;
    assert(one("SELECT COUNT(*) n FROM yeu_cau_duyet WHERE loai = 'y_thuc' AND doi_tuong_id = ?", id) === 0, 'QL áp thẳng không tạo thẻ Chờ duyệt');
    assert(one("SELECT COUNT(*) n FROM audit_logs WHERE action = 'discipline.apply' AND entity_id = ? AND entity_label LIKE '%Head áp%'", id) === 1, 'Nhật ký "QL áp"');
    assert(one('SELECT COUNT(*) n FROM viec_bao_ph WHERE measure_id = ?', id) === 1, 'Áp thẳng sinh việc Trao đổi với PH như khi QL duyệt');
    assert(wl3Gui.json?.status === 'cho_duyet', 'GVCN vẫn gửi QL duyệt');
  });

  check('PR-J · J8 Đường HTTP ghi vi phạm: gửi lại cùng khoá không tạo dòng thứ hai (V07); người ngoài lớp 403; đồng nghiệp sửa vi phạm của người khác 403; cảnh báo trùng trả bản đang có', () => {
    assert(vPost.status === 200 && vPost.json?.violation?.id > 0 && Array.isArray(vPost.json?.similar), `Ghi vi phạm: ${vPost.status} ${JSON.stringify(vPost.json)}`);
    assert(vPostAgain.json?.violation?.id === vPost.json?.violation?.id, 'Cùng khoá idempotency phải ra cùng vi phạm');
    assert(vOutsider.status === 403, `Người ngoài lớp ghi vi phạm: ${vOutsider.status}`);
    assert(vPeer.status === 403, `Đồng nghiệp sửa vi phạm của người khác: ${vPeer.status}`);
    assert(vSimilar.status === 200 && (vSimilar.json?.rows ?? []).some((r: any) => r.id === vPost.json?.violation?.id), 'Cảnh báo trùng trả về vi phạm đang có');
  });

  check('PR-J · J8 Đường HTTP thống kê: Quản lý CP hỏi chi nhánh MB → 403 (không trả tập rút gọn); GVBM không có thống kê chi nhánh → rỗng có nhãn; Quản lý MB có dòng bấm được', () => {
    assert(statCp.status === 403, `Quản lý CP hỏi chi nhánh MB: ${statCp.status}`);
    assert(statGvbm.status === 200 && statGvbm.json?.n === 0 && statGvbm.json?.empty === true && statGvbm.json?.note === 'Không có dữ liệu trong phạm vi', `GVBM: ${JSON.stringify(statGvbm.json)}`);
    assert(statMb.status === 200 && statMb.json?.n === statMb.json?.ids?.length && statMb.json?.rows?.length === statMb.json?.n && statMb.json?.n > 0, 'Quản lý MB: số = độ dài tập = số dòng');
  });

  // ================================================================== J9 — gỡ mô hình Case Ý thức: nâng cấp database cũ

  console.log('\nPR-J · 12. Gỡ mô hình Case Ý thức (J9) — nâng cấp database cũ');

  const fsMod = await import('node:fs');
  const pathMod = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const { default: SqliteDb } = await import('libsql');
  const migrateMod = await import('../migrate.ts');
  const REPO = pathMod.resolve(fileURLToPath(new URL('../../../../', import.meta.url)));
  const LEGACY = 'behav' + 'iour'; // giá trị cũ của cột track — chỉ để dựng dữ liệu cũ trong phép kiểm

  /** Dựng một database THỜI CASE Ý THỨC: schema hiện tại + các cột/bảng của mô hình đã bỏ + dữ liệu cũ. */
  const legacyDatabase = (opts: { file?: string } = {}) => {
    /* `file`: dựng trên schema THẬT của thời trước PR-J (tệp chụp ở `scripts/fixtures/`, ngoài server/src để lệnh quét mô hình cũ không bắt nó), không phải schema mới cộng ALTER. */
    const m = new SqliteDb(opts.file ?? ':memory:');
    if (opts.file) m.exec(fsMod.readFileSync(pathMod.join(REPO, 'scripts/fixtures/schema-truoc-pr-j.sql'), 'utf8'));
    else m.exec(fsMod.readFileSync(pathMod.join(REPO, 'server/src/schema.sql'), 'utf8'));
    if (!opts.file) m.exec(`
      ALTER TABLE sos_cases ADD COLUMN track TEXT NOT NULL DEFAULT 'academic';
      ALTER TABLE sos_cases ADD COLUMN episode_no INTEGER NOT NULL DEFAULT 1;
      ALTER TABLE sos_cases ADD COLUMN merge_until TEXT;
      ALTER TABLE sos_cases ADD COLUMN urgency_raised_at TEXT;
      ALTER TABLE case_signals ADD COLUMN track TEXT NOT NULL DEFAULT 'academic';
      ALTER TABLE tasks ADD COLUMN track TEXT;
      CREATE TABLE case_reports (
        id INTEGER PRIMARY KEY, case_id INTEGER NOT NULL REFERENCES sos_cases(id), reported_by INTEGER REFERENCES users(id),
        source_skill TEXT, source_attempt_id INTEGER, reported_on TEXT NOT NULL, observed_on TEXT, summary TEXT NOT NULL,
        idempotency_key TEXT UNIQUE, created_at TEXT NOT NULL);
      DROP TRIGGER trg_lo_trinh_rf_bac;   -- Đợt 69: DB cũ chưa có trigger này (migrate tạo sau khi thêm cột kind_goc)
      DROP TABLE measure_violations; DROP TABLE discipline_measures; DROP TABLE violation_history; DROP TABLE violations;
    `);
    const NOW = '2026-09-10T00:00:00.000Z';
    const q = (sql: string, ...a: unknown[]) => Number(m.prepare(sql).run(...a).lastInsertRowid);
    q(`INSERT INTO branches (code, name, created_at) VALUES ('MB', 'Monbay', ?)`, '2026-09-10T00:00:00.000Z');
    for (const [i, n] of [[1, 'Quản trị'], [2, 'Cô Hà']] as const) {
      q(`INSERT INTO users (id, code, full_name, email, title, password_hash, password_salt, status, created_at) VALUES (?,?,?,?,?,?,?,?,?)`, i, `NV${i}`, n, `u${i}@x.vn`, 'GV', 'h', 's', 'active', NOW);
    }
    q(`INSERT INTO classes (id, code, branch_id, kind, status, created_at) VALUES (1, 'MB FT 1', 1, 'FT', 'active', ?)`, NOW);
    for (const i of [1, 2]) {
      q(`INSERT INTO students (id, student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?,1,'active',?)`, i, `PISA${i}`, `HV ${i}`, `HV ${i}`, NOW);
      q(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,1,'active','2026-08-01',?)`, i, NOW);
      q(`INSERT INTO learning_cycles (id, student_id, seq, started_at, status, created_at) VALUES (?,?,1,'2026-08-01','active',?)`, i, i, NOW);
    }
    const legacyCase = (student: number, topic: string, origin: string, summary: string | null, track = LEGACY) =>
      q(`INSERT INTO sos_cases (student_id, cycle_id, track, topic, category, origin_kind, detected_at, reported_by, summary, status, created_at)
         VALUES (?,?,?,?,?,?, '2026-09-01', 2, ?, 'open', ?)`, student, student, track, topic, track === 'academic' ? 'reading' : LEGACY, origin, summary, NOW);
    const A = legacyCase(1, 'participation', 'teacher_report', 'Nói chuyện riêng');
    const B = legacyCase(2, 'other', 'mock', null);
    const C = legacyCase(1, 'homework', 'teacher_report', 'Thiếu BTVN nhiều lần trong tháng');
    const D = legacyCase(2, 'reading', 'teacher_report', 'Reading yếu phần True/False', 'academic');
    const rep = (caseId: number, by: number, skill: string | null, on: string, obs: string | null, text: string) =>
      q(`INSERT INTO case_reports (case_id, reported_by, source_skill, reported_on, observed_on, summary, created_at) VALUES (?,?,?,?,?,?,?)`, caseId, by, skill, on, obs, text, NOW);
    rep(A, 2, 'writing1', '2026-09-01', '2026-08-30', 'Nói chuyện riêng trong giờ Writing');
    rep(A, 1, null, '2026-09-03', null, 'Nói chuyện riêng trong giờ chủ nhiệm');
    const iv = (caseId: number, kind: string, status: string, done: string | null, note: string) =>
      q(`INSERT INTO case_interventions (case_id, kind, description, status, completed_date, performer_name, recorded_by, created_at) VALUES (?,?,?,?,?,?,?,?)`, caseId, kind, note, status, done, kind === 'talk_student' ? 'Cô Hà' : null, 2, NOW);
    iv(A, 'talk_student', 'completed', '2026-09-02', 'Gặp HV cuối buổi');
    iv(A, 'talk_parent', 'completed', '2026-09-03', 'Gọi cho mẹ');
    const letter = iv(A, 'warning_letter', 'completed', '2026-09-04', 'Gửi thư cảnh cáo');
    /* Tệp bằng chứng đã đính ở PR-N: thư cảnh cáo cũ có tệp, và cả case cũng có một liên kết. */
    const att = (ownerType: string, ownerId: number, name: string) =>
      q(`INSERT INTO attachments (owner_type, owner_id, kind, url, display_name, uploaded_by, created_at) VALUES (?,?,'link','https://drive.example/x',?,2,?)`, ownerType, ownerId, name, NOW);
    att('case_intervention', letter, 'Thư cảnh cáo cũ.pdf');
    att('sos_case', A, 'Biên bản của case.pdf');
    att('sos_case', B, 'Của case không có vi phạm nào.pdf');
    iv(A, 'meeting_cx', 'planned', null, 'Hẹn CX gặp phụ huynh');
    iv(A, 'talk_parent', 'cancelled', null, 'Đã huỷ');
    const dIv = iv(D, 'tutor', 'started', null, 'Học tutor Reading');
    q(`INSERT INTO case_signals (student_id, cycle_id, attempt_id, class_id, track, skill, category, detected_on, raised_on, verify_due, status, dedup_key, created_at)
       VALUES (2, 2, NULL, 1, 'academic', 'reading', 'reading', '2026-09-01', '2026-09-01', '2026-09-03', 'pending', 'k1', ?)`, NOW);
    q(`INSERT INTO case_signals (student_id, cycle_id, attempt_id, class_id, track, skill, category, detected_on, raised_on, verify_due, status, dedup_key, created_at)
       VALUES (2, 2, NULL, 1, ?, NULL, ?, '2026-09-01', '2026-09-01', '2026-09-03', 'pending', 'k2', ?)`, LEGACY, LEGACY, NOW);
    q(`INSERT INTO tasks (code, task_type, kind, class_id, track, topic, title, progress, created_at) VALUES ('CV1','in_period','teacher_task',1,?, 'homework','Giao việc nhắc BTVN','not_started',?)`, LEGACY, NOW);
    return { m, ids: { A, B, C, D, dIv, letter } };
  };

  check('PR-J · J9 Nâng cấp database cũ: báo cáo của case Ý thức thành vi phạm (Tham gia trên lớp → Thái độ / hành vi), việc trao đổi thành biện pháp, case cũ được gỡ sạch, case học thuật còn nguyên', () => {
    const { m, ids: I } = legacyDatabase();
    const applied: string[] = [];
    migrateMod.migrateYThuc(m, applied);
    migrateMod.migrateLegacyDisciplineCases(m, applied);
    const all = (sql: string, ...a: unknown[]) => m.prepare(sql).all(...a) as any[];

    const viols = all('SELECT * FROM violations ORDER BY id');
    assert(viols.length === 3, `2 báo cáo + 1 case chưa có báo cáo nào = 3 vi phạm, có ${viols.length}`);
    const fromA = viols.filter((v) => v.description.startsWith('Nói chuyện riêng'));
    assert(fromA.length === 2 && fromA.every((v) => v.category === 'conduct' && v.valid === 1 && v.student_id === 1), 'Hai báo cáo của case A: nhóm participation → conduct');
    assert(fromA.find((v) => v.description.includes('Writing')).skill === 'writing1' && fromA.find((v) => v.description.includes('Writing')).occurred_on === '2026-08-30',
      'Môn và ngày xảy ra (observed_on) được giữ');
    assert(fromA.find((v) => v.description.includes('chủ nhiệm')).skill === null && fromA.find((v) => v.description.includes('chủ nhiệm')).occurred_on === '2026-09-03', 'Không có observed_on thì lấy ngày báo');
    const fromC = viols.find((v) => v.description.startsWith('Thiếu BTVN'));
    assert(fromC && fromC.category === 'homework' && fromC.occurred_on === '2026-09-01', 'Case chưa có dòng báo cáo nào thì sinh một vi phạm từ chính mô tả của case');

    const measures = all('SELECT * FROM discipline_measures WHERE student_id = 1 ORDER BY id');
    assert(measures.length === 4, `4 biện pháp (đã huỷ thì bỏ), có ${measures.length}: ${measures.map((x) => x.kind).join()}`);
    const byKind = Object.fromEntries(measures.map((x) => [x.custom_name === 'Thư cảnh cáo (dữ liệu cũ)' ? 'warning_old' : x.kind, x]));
    assert(byKind.meeting_student.status === 'done' && byKind.meeting_student.performed_on === '2026-09-02' && byKind.meeting_student.performer_name === 'Cô Hà', 'talk_student → meeting_student đã thực hiện, giữ ngày và người');
    assert(byKind.family_report.status === 'done' && byKind.family_report.performed_on === '2026-09-03' && byKind.family_report.violation_count_at_confirm === 2, 'talk_parent → family_report; ảnh chụp = 2 vi phạm');
    assert(byKind.warning_old.kind === 'other' && byKind.warning_old.status === 'done', 'Thư cảnh cáo cũ không có lần thứ mấy → loại Khác, KHÔNG phá chuỗi 1→2→3');
    assert(byKind.meeting_cx.status === 'preparing' && byKind.meeting_cx.performed_on === null, 'Việc chưa xong → đang chuẩn bị');
    assert(all('SELECT * FROM discipline_measures WHERE kind IN (\'warning_1\',\'warning_2\',\'warning_3\')').length === 0, 'Không tự bịa Thư cảnh cáo lần 1/2/3');
    for (const ms of measures) assert(all('SELECT * FROM measure_violations WHERE measure_id = ?', ms.id).length === 2, `Biện pháp ${ms.id} phải liên kết cả hai vi phạm của case`);
    assert(all('SELECT * FROM measure_violations WHERE violation_id = ?', fromC.id).length === 0, 'Vi phạm của case C không có biện pháp → chưa xử lý');

    assert(all('SELECT id FROM sos_cases WHERE id IN (?,?,?)', I.A, I.B, I.C).length === 0, 'Case Ý thức cũ phải được gỡ hết');
    assert(all('SELECT id FROM sos_cases WHERE id = ?', I.D).length === 1 && all('SELECT id FROM case_interventions WHERE id = ?', I.dIv).length === 1, 'Case học thuật và phương án của nó còn nguyên');
    assert(all('SELECT * FROM case_interventions WHERE case_id IN (?,?,?)', I.A, I.B, I.C).length === 0, 'Phương án của case Ý thức cũ đã chuyển thành biện pháp nên được gỡ');
    /* Tệp bằng chứng KHÔNG được mất theo: tệp của phương án đi theo biện pháp nó thành; tệp của case đi theo biện pháp đầu tiên của case. */
    const letterMeasure = all("SELECT id FROM discipline_measures WHERE custom_name = 'Thư cảnh cáo (dữ liệu cũ)'")[0];
    const firstMeasure = all('SELECT MIN(id) id FROM discipline_measures WHERE student_id = 1')[0];
    const keep = all("SELECT owner_type, owner_id, display_name FROM attachments WHERE owner_type = 'discipline_measure' ORDER BY id");
    assert(keep.some((a) => a.display_name === 'Thư cảnh cáo cũ.pdf' && a.owner_id === letterMeasure.id), 'Tệp của thư cảnh cáo cũ phải chuyển sang đúng biện pháp "Thư cảnh cáo (dữ liệu cũ)"');
    assert(keep.some((a) => a.display_name === 'Biên bản của case.pdf' && a.owner_id === firstMeasure.id), 'Tệp của case cũ phải chuyển sang biện pháp đầu tiên của case');
    assert(!all("SELECT * FROM attachments WHERE owner_type IN ('sos_case','case_intervention') AND owner_id IN (?,?,?,?)", I.A, I.B, I.C, I.letter).length, 'Không còn tệp nào trỏ vào case hoặc phương án đã gỡ');
    assert(all('SELECT * FROM case_signals').length === 1 && all('SELECT skill FROM case_signals')[0].skill === 'reading', 'Tín hiệu Ý thức cũ gỡ, tín hiệu học thuật còn');
    assert(all('SELECT topic FROM tasks WHERE code = \'CV1\'')[0].topic === null, 'Việc giao GV theo nhóm ý thức: bỏ chủ đề (không còn là kỹ năng)');

    for (const [table, col] of [['sos_cases', 'track'], ['sos_cases', 'episode_no'], ['sos_cases', 'merge_until'], ['sos_cases', 'urgency_raised_at'], ['case_signals', 'track'], ['tasks', 'track']]) {
      assert(!all(`PRAGMA table_info(${table})`).some((c) => c.name === col), `Cột ${table}.${col} phải được gỡ`);
    }
    assert(!all(`SELECT name FROM sqlite_master WHERE type='table' AND name = 'case_reports'`).length, 'Bảng case_reports phải được gỡ');
    assert(applied.some((x) => /vi phạm/.test(x)), 'Phải báo đã chuyển bao nhiêu vi phạm và biện pháp');
  });

  check('PR-J · J9 Nâng cấp chạy lặp lại không đổi gì (idempotent), và không dựng lại cột/bảng của mô hình đã bỏ; database mới dựng từ schema.sql thì không phải làm gì', () => {
    const { m } = legacyDatabase();
    const applied: string[] = [];
    migrateMod.migrateYThuc(m, applied);
    migrateMod.migrateLegacyDisciplineCases(m, applied);
    const snap = () => JSON.stringify(['violations', 'discipline_measures', 'measure_violations', 'sos_cases', 'case_interventions'].map((t) => (m.prepare(`SELECT COUNT(*) n FROM ${t}`).get() as any).n));
    const before = snap();
    const again: string[] = [];
    migrateMod.migrateYThuc(m, again);
    migrateMod.migrateLegacyDisciplineCases(m, again);
    assert(again.length === 0 && snap() === before, `Chạy lần hai phải không đổi gì: ${again.join(' | ')}`);
    /* Database mới dựng từ schema.sql: không có gì để nâng cấp. */
    const fresh = new SqliteDb(':memory:');
    fresh.exec(fsMod.readFileSync(pathMod.join(REPO, 'server/src/schema.sql'), 'utf8'));
    const none: string[] = [];
    migrateMod.migrateYThuc(fresh, none);
    migrateMod.migrateLegacyDisciplineCases(fresh, none);
    assert(none.length === 0, `Database mới không được có gì để nâng cấp: ${none.join(' | ')}`);
  });

  check('PR-J · J9 Chạy trọn `migrate()` trên database đã ở mô hình mới không dựng lại cột `track`, `episode_no`, `merge_until` hay bảng `case_reports` của mô hình đã bỏ', () => {
    const before = migrateMod.migrate();
    void before;
    const cols = (tb: string) => (conn.prepare(`PRAGMA table_info(${tb})`).all() as any[]).map((c) => c.name as string);
    for (const [tb, col] of [['sos_cases', 'track'], ['sos_cases', 'episode_no'], ['sos_cases', 'merge_until'], ['sos_cases', 'urgency_raised_at'], ['case_signals', 'track'], ['tasks', 'track']]) {
      assert(!cols(tb).includes(col), `migrate() đã dựng lại cột ${tb}.${col}`);
    }
    assert(!conn.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name = 'case_reports'`).get(), 'migrate() đã dựng lại bảng case_reports');
    const second = migrateMod.migrate();
    assert(!second.applied.some((x) => /Ý thức|vi phạm|biện pháp/.test(x)), `Chạy lần hai không được áp lại bước Ý thức: ${second.applied.join(' | ')}`);
  });

  const osMod = await import('node:os');
  const cp = await import('node:child_process');

  check('PR-J · J9 Nâng cấp một database THẬT của thời trước PR-J (schema gốc + dữ liệu cũ) bằng chính lệnh `migrate`: có sao lưu, tệp bằng chứng đi theo, chạy lần hai không đổi gì', () => {
    const dir = fsMod.mkdtempSync(pathMod.join(osMod.tmpdir(), 'pj-legacy-'));
    const file = pathMod.join(dir, 'legacy.sqlite');
    const { m } = legacyDatabase({ file });
    m.pragma('journal_mode = DELETE');
    m.close();
    const run = () => cp.execFileSync(process.execPath, [pathMod.join(REPO, 'dist-server/server/src/migrate/run.js')], {
      env: { ...process.env, PISA_DB: file }, encoding: 'utf8',
    }) as string;
    const first = run();
    assert(/đã sao lưu sang/.test(first) && fsMod.existsSync(file + '.truoc-pr-j.bak'), 'Phải sao lưu database TRƯỚC khi xoá mô hình cũ');
    assert(/Chuyển mô hình Case Ý thức/.test(first), `Lần một phải chuyển mô hình: ${first.slice(-400)}`);
    const after = new SqliteDb(file, { readonly: true });
    const n = (sql: string) => (after.prepare(sql).get() as any).n as number;
    assert(n('SELECT COUNT(*) n FROM violations') === 3 && n('SELECT COUNT(*) n FROM discipline_measures') === 4, 'Phải ra 3 vi phạm và 4 biện pháp từ dữ liệu cũ');
    assert(n("SELECT COUNT(*) n FROM attachments WHERE owner_type = 'discipline_measure'") === 2, 'Hai tệp bằng chứng phải đi theo biện pháp');
    assert(!(after.prepare('PRAGMA table_info(sos_cases)').all() as any[]).some((c) => c.name === 'track'), 'Cột track phải được gỡ');
    assert(n('SELECT COUNT(*) n FROM sos_cases') === 1, 'Chỉ còn lại case học thuật');
    assert((after.pragma('foreign_key_check') as unknown[]).length === 0, 'Không được để lại khoá ngoại treo');
    after.close();
    const second = run();
    assert(!/Chuyển mô hình|Thêm bốn bảng|sao lưu/.test(second), `Lần hai không được làm lại bước Ý thức: ${second.slice(-300)}`);
    try { fsMod.rmSync(dir, { recursive: true, force: true }); } catch { /* Windows còn giữ file — bỏ qua dọn dẹp */ }
  });

  // ================================================================== J9 — mô hình cũ ĐÃ BIẾN MẤT khỏi mã, không chỉ khỏi giao diện

  console.log('\nPR-J · 13. Mô hình Case Ý thức đã gỡ hẳn khỏi mã nguồn và tài liệu (J9, J11)');

  const walk = (dir: string, out: string[] = []): string[] => {
    for (const e of fsMod.readdirSync(dir, { withFileTypes: true })) {
      const p = pathMod.join(dir, e.name);
      if (e.isDirectory()) walk(p, out); else if (/\.(ts|tsx|sql)$/.test(e.name)) out.push(p);
    }
    return out;
  };
  const DATE = /\b\d{2}\/\d{2}\/\d{4}\b/;

  check('PR-J · J9 Mã của mô hình cũ trong server/src và shared chỉ còn chú thích LỊCH SỬ CÓ GHI NGÀY; bảng `case_reports` chỉ còn nhắc ở bước nâng cấp', () => {
    const files = [...walk(pathMod.join(REPO, 'server/src')), ...walk(pathMod.join(REPO, 'shared'))];
    assert(files.length > 50, 'Quét được quá ít tệp — đường dẫn sai');
    const bad: string[] = [];
    for (const f of files) {
      const rel = pathMod.relative(REPO, f).replace(/\\/g, '/');
      const lines = fsMod.readFileSync(f, 'utf8').split(/\r?\n/);
      lines.forEach((line, i) => {
        if (line.includes(LEGACY)) {
          const around = lines.slice(Math.max(0, i - 2), i + 3).join('\n');
          if (!DATE.test(around)) bad.push(`${rel}:${i + 1}`);
        }
        if (/case_reports/.test(line) && !/^server\/src\/(migrate|tests\/)/.test(rel)) bad.push(`${rel}:${i + 1} (case_reports)`);
      });
    }
    assert(bad.length === 0, `Còn dấu vết mô hình cũ không có ghi chú ngày: ${bad.slice(0, 8).join(' · ')}`);
  });

  const casesSvc = await import('../cases/cases.ts');
  const classesSvcJ = await import('../classes/classes.ts');
  const signalsJ = await import('../cases/signals.ts');
  const regularJ = await import('../normal/regular.ts');

  check('PR-J · J9 Không còn hằng số, hàm nào của mô hình cũ được xuất ra: nhóm ý thức, cửa sổ gộp, kết quả ý thức, bảng ý thức của lớp, chu kỳ theo đầu mục', () => {
    for (const [name, mod] of [['shared/domain', domain], ['cases', casesSvc], ['classes', classesSvcJ], ['signals', signalsJ], ['normal', regularJ]] as const) {
      const hit = Object.keys(mod).filter((k) => /behav/i.test(k));
      assert(hit.length === 0, `${name} còn xuất ${hit.join(', ')}`);
    }
    const cyc = (domain as any).cycleDeadline as (d: string, extra?: unknown) => string;
    assert(cyc.length === 1, `cycleDeadline nay chỉ có một tham số (không còn phân theo đầu mục), đang có ${cyc.length}`);
    const cols = (tb: string) => (conn.prepare(`PRAGMA table_info(${tb})`).all() as any[]).map((c) => c.name as string);
    assert(!cols('sos_cases').includes('track') && !cols('case_signals').includes('track'), 'Còn cột đầu mục ở case hoặc tín hiệu');
  });

  check('PR-J · J9 Máy chủ TỪ CHỐI báo case với chủ đề Ý thức cũ (BTVN · Chuyên cần · Tham gia) — Ý thức nay là vi phạm, không đi qua cửa case', () => {
    const st = conn.prepare("SELECT s.id FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' WHERE e.class_id = ? LIMIT 1").get(t.classId('MB FT 101')) as any;
    const before = (conn.prepare('SELECT COUNT(*) n FROM sos_cases').get() as any).n;
    for (const topic of ['homework', 'attendance', 'participation']) {
      let threw = false;
      try {
        casesSvc.reportIssue(t.P.admin, {
          studentId: st.id, topic, parallel: true, title: `Thử ${topic}`, summary: 'Báo case bằng chủ đề của Ý thức cũ, phải bị từ chối.',
        } as any);
      } catch { threw = true; }
      assert(threw, `Báo case chủ đề "${topic}" vẫn được nhận`);
    }
    assert((conn.prepare('SELECT COUNT(*) n FROM sos_cases').get() as any).n === before, 'Báo bị từ chối mà vẫn để lại một case');
  });

  check('PR-J · J9 Hằng số C03 và C04 CÒN nguyên giá trị nhưng ghi rõ HẾT HIỆU LỰC 21/09/2026 kèm lý do — không xoá, không rải luật ở chỗ khác', () => {
    const src = fsMod.readFileSync(pathMod.join(REPO, 'shared/domain/policy.ts'), 'utf8');
    for (const name of ['C03_CUA_SO_GOP_CASE_Y_THUC_NGAY', 'C04_BAO_CAO_MOI_SAU_KHI_DONG']) {
      const at = src.indexOf(`export const ${name}`);
      assert(at > 0, `Đã xoá hằng số ${name}`);
      const before = src.slice(Math.max(0, at - 900), at);
      assert(/HẾT HIỆU LỰC 21\/09\/2026/.test(before) && /LÝ DO HẾT HIỆU LỰC/.test(before), `${name} phải có chú thích "HẾT HIỆU LỰC 21/09/2026" kèm lý do ngay phía trên`);
    }
    assert((domain as any).C03_CUA_SO_GOP_CASE_Y_THUC_NGAY === 3 && (domain as any).C04_BAO_CAO_MOI_SAU_KHI_DONG === 'doi-moi-lien-ket', 'Giá trị hằng số đã bị đổi');
    /* C02 vẫn CÒN hiệu lực và KHÔNG áp cho Ý thức — kiểm ở phần quyền, ở đây chỉ chắn việc bị xoá nhầm. */
    assert((domain as any).C02_GVCN_XU_LY_CASE_TRAI_MON === 'gvcn-dung-mon', 'C02 phải còn nguyên');
  });

  check('PR-J · J11 Bảng `sos_cases`, `case_interventions` còn nguyên (không đổi tên, không xoá); `violations` KHÔNG bị gộp vào `sos_cases`', () => {
    for (const tb of ['sos_cases', 'case_interventions', 'violations', 'discipline_measures', 'measure_violations', 'violation_history', 'attachments']) {
      assert(conn.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name = ?").get(tb), `Thiếu bảng ${tb}`);
    }
    const sosCols = (conn.prepare('PRAGMA table_info(sos_cases)').all() as any[]).map((c) => c.name as string);
    assert(!sosCols.includes('valid') && !sosCols.includes('invalid_reason'), 'Cột của vi phạm bị nhét vào sos_cases');
  });

  check('PR-J · J11 Hai tệp DEMO_SCENARIOS.md và DEMO_ASSUMPTIONS.md đã thay bằng MỘT tệp DEMO.md; không tài liệu nào còn trỏ tới hai tệp cũ', () => {
    assert(fsMod.existsSync(pathMod.join(REPO, 'DEMO.md')), 'Thiếu DEMO.md');
    for (const old of ['DEMO_SCENARIOS.md', 'DEMO_ASSUMPTIONS.md']) assert(!fsMod.existsSync(pathMod.join(REPO, old)), `${old} vẫn còn`);
    const docs = ['README.md', 'CODE_MAP.md', 'plan.md'];
    for (const d of docs) {
      const p = pathMod.join(REPO, d);
      if (!fsMod.existsSync(p)) continue;
      const txt = fsMod.readFileSync(p, 'utf8');
      assert(!/DEMO_SCENARIOS|DEMO_ASSUMPTIONS/.test(txt), `${d} còn nhắc tới tệp demo cũ`);
    }
    const demo = fsMod.readFileSync(pathMod.join(REPO, 'DEMO.md'), 'utf8');
    /* PR-YT4: mười tám tình huống v3 → a–m (trừ h — Q2) của Ý thức v4. */
    for (const i of 'abcdefgijklm') assert(new RegExp(`(^|\\n)\\s*\\|\\s*${i}\\s*\\|`).test(demo), `DEMO.md thiếu dòng của tình huống ${i}`);
  });
}
