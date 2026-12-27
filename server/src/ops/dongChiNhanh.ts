/**
 * ĐÓNG MỘT CHI NHÁNH (N330, chủ SP 22/12): cất dữ liệu của chi nhánh ra thư mục lưu trữ ngoài web rồi xoá sạch khỏi BẢN CHÉP cục bộ.
 * Lệnh: `runDongChiNhanh.ts` · hướng dẫn: TRIEN_KHAI.md mục "Đóng một chi nhánh".
 *
 * Một cơ chế cho cả ba việc xem / cất / xoá — `tinhMat`: tập dòng sẽ mất, tính bằng câu CHỈ ĐỌC. Bắt đầu từ dòng `branches`, lan theo
 *   ① khoá ngoại + cột chi nhánh / lớp / HV không khai khoá ngoại (`COT_MEM`), trừ `CANH_NULL` (dòng của nơi khác: bỏ trống cột, giữ dòng);
 *   ② liên kết mềm (loại, id) và khoá chữ của việc / chuông / nhật ký (`MEM`); ③ việc Vận hành (`viecMat`: việc gắn HV hai chi nhánh ở lại).
 * An toàn: mọi thứ trong MỘT giao dịch giữ khoá ghi — tệp lưu trữ và phần xoá cùng một thời điểm; tệp chưa mở lại kiểm xong thì chưa xoá dòng
 * nào; kiểm cuối sai thì trả lại hết. Dữ liệu chéo hai chi nhánh (HV học lớp nơi khác) → dừng, không đoán.
 */
import fs from 'node:fs';
import path from 'node:path';
import * as XLSX from 'xlsx';
import { chayHenNgay, db, laDbTuXa, tx } from '../db.ts';
import { demoToday } from '../demoConfig.ts';
import { ATTEMPT_KIND_LABEL, laBaiTest, STUDENT_STATUS_LABEL, tenMon } from '../../../shared/domain/index.ts';
import { dungXlsxSheet, type SheetXuat } from '../../../shared/xlsxSheet.ts';
import { docNguoi, xoaTaiKhoanTrongGd } from '../platform/xoaTaiKhoan.ts';
import { tenBaiLop } from '../normal/regular.ts';
import { bangCuaLoai } from '../platform/thungRac.ts';
import { donGiaoHetHieuLuc } from '../worklist/giaoViec.ts';
import { BANG_KHONG_CHEP_DONG, KHONG_NOI_BO, demDong, saoLuuRaFile, tenBanSaoLuu, tenSql } from './saoLuu.ts';

type Dong = Record<string, any>;
type Ref = [bang: string, id: unknown];
type SoDong = { bang: string; dong: number };
export type XemDong = {
  ma: string; ten: string; so: Record<'lop' | 'hv' | 'test' | 'case' | 'caseMo' | 'viecMo' | 'nghiaVu' | 'nguoiGiu' | 'nguoiKhoa', number>;
  hvTheoTrangThai: Record<string, number>;
  hocVien: { ma: string; ten: string; lop: string }[];
  /** Dòng nối HV / lớp của hai chi nhánh — có thì `dongChiNhanh` dừng. */ cheo: SoDong[];
  /** Việc gắn cả HV nơi khác: ở lại, chỉ gỡ HV chi nhánh này. */ viecChung: number;
  bang: SoDong[];
};

const hang = (sql: string, ...a: unknown[]) => db().prepare(sql).all(...a) as Dong[];
const J = (ids: Iterable<unknown>) => JSON.stringify([...ids]);
const TRONG = '(SELECT value FROM json_each(?))';

/** Cột trỏ chi nhánh / lớp / HV theo tên, kể cả khi bảng không khai khoá ngoại. */
const COT_MEM: Record<string, string> = {
  branch_id: 'branches', chi_nhanh_id: 'branches', chi_nhanh: 'branches', cn: 'branches',
  class_id: 'classes', lop_id: 'classes', lop: 'classes', lop_nguon_id: 'classes', lop_dich_id: 'classes', goc_class_id: 'classes',
  student_id: 'students', hoc_vien_id: 'students', hoc_vien: 'students', hv_id: 'students',
};
/** Cột BỎ TRỐNG thay vì mất dòng (dòng là của chi nhánh khác) — kèm điều kiện của dòng. Mọi cột của `tasks` cũng vậy (`viecMat` quyết việc nào đi). */
const CANH_NULL: Record<string, string> = {
  'classes.previous_class_id': '1', 'tutors.noi_day_branch_id': '1', 'viec_nhan_tin_dong.lop_dich_id': '1',
  'sos_cases.previous_case_id': '1', 'case_followups.evidence_attempt_id': '1',
  'lenh_chuyen_lop.lop_dich_id': "trang_thai = 'huy'",   // lệnh chưa huỷ = HV đang / đã sang chi nhánh kia → chéo
};

/* ---- Liên kết mềm: loại → bảng ---- */
const LOAI: Record<string, string> = {
  class: 'classes', lop: 'classes', hoc_vien: 'students', case: 'sos_cases', cho_chuyen: 'sos_cases', cho_khep: 'sos_cases', cho_nhan: 'sos_cases',
  sos: 'assessment_attempts', sos_cha: 'assessment_attempts', ft: 'assessment_attempts', thuong: 'assessment_attempts', lich_thi: 'learning_cycles',
  pa: 'case_interventions', ket_qua_pa: 'case_followups', vi_pham: 'violations', tep: 'attachments', assessment_score: 'assessment_scores',
  learning_cycle: 'learning_cycles', teacher_assignment: 'teacher_assignments', attachment: 'attachments', mgmt: 'tasks',
};
/** Bảng khung (việc tính khi đọc): id dòng = id đơn vị của việc, không khai khoá ngoại. */
const DON_VI: Record<string, string> = {
  viec_buoc_tiep: 'learning_cycles', viec_thi_that: 'learning_cycles', viec_chot_ngay_thi: 'learning_cycles', viec_bo_sung_ho_so: 'students', viec_xu_ly: 'students',
  viec_xep_lich_mt: 'case_interventions', viec_ban_giao: 'classes', viec_chot_lo_trinh: 'classes', viec_xet_lai: 'classes',
};
/** Loại việc (khung giao việc) → bảng đích. */
const cuaViec = (loai: string): string | null => { const b = LOAI[loai] ?? bangCuaLoai(`gv_${loai}`); return b ? DON_VI[b] ?? b : null; };
/** `entity_type` / `bang` của nhật ký, chuông, bản ghi đảo → bảng đích. */
const cuaMuc = (loai: string, coBang: ReadonlySet<string>): string | null => {
  const b = LOAI[loai] ?? bangCuaLoai(loai) ?? (coBang.has(loai) ? loai : null);
  return b ? DON_VI[b] ?? b : cuaViec(loai);
};
/** Hạn đã dời theo lô (`chuyen_lop:` · `reset_case:` · `hoc_tiep:`): đuôi → bảng. */
const HAN_LO: Record<string, string> = {
  han_xac_nhan: 'sos_cases', han_them_pa: 'sos_cases', moc: 'sos_cases', action_due: 'case_interventions',
  'sca.han_chon': 'sos_coordination_actions', 'sos_cha.han_chon': 'assessment_attempts', 'bao_ph.han_chon': 'viec_bao_ph', 'mp.han_chon': 'meeting_phan',
};
/** Khoá Công việc `<loại>:<id>…` → bảng của id. */
const KHOA: Record<string, string> = {
  score: 'classes', khai_bac: 'classes', kyvong: 'classes', 'lich-su': 'classes', 'bc-ph-qh': 'classes', chotft: 'classes', 'mt-trung': 'students', 'xep-lai-vang': 'assessment_attempts',
  bai: 'assessment_attempts', xem_nx_s: 'assessment_attempts', 'mt-thi': 'learning_cycles', 'thieu-mt': 'learning_cycles', moc: 'case_interventions', action: 'case_interventions', xnpa: 'case_interventions',
  support: 'sos_cases', cause: 'sos_cases', ghi_nhan_xet: 'sos_cases', 'xnpa-case': 'sos_cases', owner: 'sos_cases', nhan_case: 'sos_cases', 'bc-dot': 'branches',
  'so-viec': 'branches', 'bao-ph': 'viec_bao_ph', yt_thuc_hien: 'discipline_measures', yt_xu_ly: 'students', yt_tra_lai: 'vi_pham_tra_lai', yt_hoi_tinh_hinh: 'tinh_hinh_hoc_tap',
};
const theoKhoa = (khoa: string): Ref[] => {
  const p = khoa.split(':');
  if (p[0] === 'bc-ph') return [['classes', Number(p[2])]];   // bc-ph:<GV>:<lớp>:<đợt>
  if (p[0] === 'intake' || p[0] === 'xephl') return [['classes', Number(p[2])]];   // dấu chống gửi hai lần ở `demo_config`
  const b = KHOA[p[0]] ?? cuaViec(p[0]);
  return b ? [[b, parseInt(p[1] ?? '', 10)]] : [];
};
const DUONG: [RegExp, string][] = [
  [/^\/hoc-vien\/lop\/(\d+)/, 'classes'], [/^\/bang-diem-thuong\/(\d+)/, 'classes'], [/[?&]classId=(\d+)/, 'classes'], [/^\/hoc-vien\/(\d+)/, 'students'],
  [/^\/(?:mock-test|luot-test)\/(\d+)/, 'assessment_attempts'], [/^\/hoc-thuat\/case\/(\d+)/, 'sos_cases'],
];
const theoChuong = (d: Dong, coBang: ReadonlySet<string>): Ref[] => {
  const duong = String(d.duong ?? ''), khoa = String(d.dedup_key ?? '');
  const ref: Ref[] = d.entity_id != null && d.entity_type ? [[cuaMuc(String(d.entity_type), coBang) ?? '', d.entity_id]] : [];
  for (const [mau, bang] of DUONG) { const m = mau.exec(duong); if (m) ref.push([bang, Number(m[1])]); }
  const q = new URLSearchParams(duong.split('?')[1] ?? '');
  for (const k of [q.get('viec'), q.get('theo-doi'), /^(?:gv|qua-han|bl):(.+)/.exec(khoa)?.[1], /^(?:nhac|khan-dong):(?:gop:)?(.+)/.exec(khoa)?.[1]]) if (k) ref.push(...theoKhoa(k));
  return ref;
};
const viecRef = (d: Dong): Ref[] => [[cuaViec(String(d.loai)) ?? '', d.ref_id]];

/** Bảng có liên kết mềm → các dòng đích của một dòng. Đích nào mất thì dòng mất. */
const MEM: Record<string, (d: Dong, coBang: ReadonlySet<string>) => Ref[]> = {
  viec_theo_doi: viecRef, viec_giao_lan: viecRef, viec_mo_ta: viecRef, viec_khan: viecRef, viec_ket_qua: viecRef, viec_ten: viecRef, viec_han_gio: viecRef, viec_binh_luan: viecRef,
  viec_han_lan: (d) => [[HAN_LO[String(d.loai).split(':')[1] ?? ''] ?? cuaViec(String(d.loai)) ?? '', d.viec_id]],
  ...Object.fromEntries(Object.entries(DON_VI).map(([b, dich]) => [b, (d: Dong): Ref[] => [[dich, d.id]]])),
  viec_bao_ph: (d) => [['sos_coordination_actions', d.phoi_hop_id], ['tinh_hinh_hoc_tap', d.tinh_hinh_id], ['vi_pham_tra_lai', d.tra_lai_id], ['lenh_chuyen_lop', d.lenh_chuyen_id], ['violations', d.nhac_nho_id]],
  viec_nhan_tin_dong: (d) => [['lenh_chuyen_lop', d.lenh_id], ['doi_phan_cong', d.doi_id]],
  meeting_phan: (d) => [['discipline_measures', d.xu_ly_id]],
  ...Object.fromEntries(['viec_khoa', 'viec_khan_dong', 'viec_xong_nguoi', 'tuyen_bo_theo_doi', 'nghia_vu_lech', 'moc_he_thong'].map((b) => [b, (d: Dong) => theoKhoa(String(d.khoa))])),
  demo_config: (d) => theoKhoa(String(d.key ?? d.KEY)),
  attachments: (d) => [[bangCuaLoai(String(d.owner_type)) ?? '', d.owner_id]],
  audit_logs: (d, co) => [[cuaMuc(String(d.entity_type), co) ?? '', d.entity_id]],
  notifications: theoChuong,
  thung_rac: (d, co) => [[cuaMuc(String(d.loai), co) ?? '', d.doi_tuong_id]],
  yeu_cau_duyet: (d, co) => [[cuaMuc(String(d.doi_tuong_loai), co) ?? '', d.doi_tuong_id]],
  ghi_dao: (d, co) => { const [bang, loai] = String(d.bang).split(':'); return [[(loai ? cuaViec(loai) : cuaMuc(bang, co)) ?? '', d.doi_tuong_id]]; },   // `viec_theo_doi:<loại>:<người>`
};
/** Tuyến của việc chính → bảng của `tuyen_khoa` (còn lại: HV). */
const TUYEN: Record<string, string> = { chuyen_lop: 'lenh_chuyen_lop', doi_gv: 'viec_nhan_tin', lo_trinh_moi: 'learning_cycles', hoc_tiep: 'learning_cycles', lop_moi: 'classes' };

type Canh = { bang: string; cot: string; dich: string; trong: string | null };
type Mat = {
  id: number; ma: string; ten: string; mat: Map<string, Set<number>>; canh: Canh[];
  viecChung: Map<number, number>; giu: number[]; khoa: number[];
};

function tinhMat(ma: string): Mat | null {
  if (laDbTuXa()) throw new Error('Chỉ chạy trên bản chép cục bộ (PISA_DB), không chạy trên database từ xa.');
  const cn = hang('SELECT id, code, name FROM branches WHERE upper(code) = upper(?)', ma.trim())[0];
  if (!cn) return null;
  const bang = hang(`SELECT name FROM sqlite_master WHERE type = 'table' AND ${KHONG_NOI_BO} ORDER BY name`).map((b) => b.name as string);
  const coBang = new Set(bang);
  const canh: Canh[] = bang.flatMap((b) => {
    const dich = new Map<string, string>(hang(`PRAGMA table_info(${tenSql(b)})`).filter((c) => COT_MEM[c.name]).map((c) => [c.name, COT_MEM[c.name]]));
    for (const f of hang(`PRAGMA foreign_key_list(${tenSql(b)})`)) dich.set(f.from, f.table);
    return [...dich].map(([cot, d]) => ({ bang: b, cot, dich: d, trong: b === 'tasks' ? '1' : CANH_NULL[`${b}.${cot}`] ?? null }));
  });
  const mat = new Map<string, Set<number>>([['branches', new Set([cn.id])]]);
  const coMat = (b: string, id: unknown) => mat.get(b)?.has(Number(id)) ?? false;
  const them = (b: string, ids: Iterable<number>) => { const s = mat.get(b) ?? mat.set(b, new Set()).get(b)!; const n = s.size; for (const i of ids) s.add(i); return s.size > n; };

  const dongMem = Object.keys(MEM).filter((b) => coBang.has(b)).map((b) => [b, hang(`SELECT rowid AS r_, * FROM ${tenSql(b)}`).map((d) => [d.r_, MEM[b](d, coBang)] as const)] as const);
  const daLan = new Map<string, number>();
  let viecChung = new Map<number, number>();
  for (let doi = true; doi;) {
    doi = false;
    for (const c of canh) {
      const s = mat.get(c.dich);
      if (!s || daLan.get(`${c.bang}.${c.cot}`) === s.size) continue;
      daLan.set(`${c.bang}.${c.cot}`, s.size);
      if (c.trong === '1') continue;
      if (them(c.bang, hang(`SELECT rowid AS r FROM ${tenSql(c.bang)} WHERE ${c.cot} IN ${TRONG}${c.trong ? ` AND NOT (${c.trong})` : ''}`, J(s)).map((x) => x.r))) doi = true;
    }
    for (const [b, ds] of dongMem) if (them(b, ds.filter(([, ref]) => ref.some(([d, id]) => coMat(d, id))).map(([r]) => r))) doi = true;
    const v = viecMat(cn.id, coMat);
    viecChung = v.chung;
    if (them('tasks', v.mat)) doi = true;
  }

  /* Người: còn vai đang dùng nơi khác (hoặc vai toàn hệ thống) thì giữ; hết vai thì khoá. */
  const nguoi = hang(`SELECT u.id, EXISTS (SELECT 1 FROM user_roles k WHERE k.user_id = u.id AND k.status = 'active' AND k.branch_id IS NOT ?1) AS con
    FROM users u WHERE u.status = 'active' AND EXISTS (SELECT 1 FROM user_roles r WHERE r.user_id = u.id AND r.status = 'active' AND r.branch_id = ?1) ORDER BY u.id`, cn.id);
  const khoa = nguoi.filter((u) => !u.con).map((u) => u.id as number);
  them('notifications', hang(`SELECT id FROM notifications WHERE user_id IN ${TRONG}`, J(khoa)).map((x) => x.id));

  /* Chuông / nhật ký không trỏ bản ghi nào còn mà nhắc tên chi nhánh, mã lớp, tên HV (không trùng HV nơi khác) hay vai ở chi nhánh. Bản ghi còn (ghi chú "quê Hải Dương" của HV nơi khác) thì giữ. */
  const chu = [cn.name, ...hang(`SELECT code FROM classes WHERE id IN ${TRONG}`, J(mat.get('classes') ?? [])).map((x) => x.code),
    ...hang(`SELECT DISTINCT s.full_name AS ten FROM students s WHERE s.id IN ?1 AND NOT EXISTS (SELECT 1 FROM students k WHERE k.id NOT IN ?1 AND instr(k.full_name, s.full_name) > 0)`.replaceAll('?1', '(SELECT value FROM json_each(?1))'), J(mat.get('students') ?? [])).map((x) => x.ten)].map((s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const nhac = new RegExp(`(?<![\\p{L}\\d])(?:${chu.join('|')}|\\w+:${cn.code})(?![\\p{L}\\d])`, 'u');
  const ton = new Map<string, Set<number>>();
  const con = ([b, id]: Ref) => coBang.has(b) && b !== 'users' && (ton.get(b) ?? ton.set(b, new Set(hang(`SELECT rowid AS r FROM ${tenSql(b)}`).map((x) => x.r))).get(b)!).has(Number(id));
  for (const [b, cot, dk] of [['notifications', "title || ' ' || COALESCE(body, '')", '1'], ['audit_logs', "COALESCE(entity_label, '') || ' ' || COALESCE(before_json, '') || ' ' || COALESCE(after_json, '')", "action <> 'user.delete'"]] as const) {
    them(b, hang(`SELECT rowid AS r_, *, ${cot} AS chu_ FROM ${b} WHERE ${dk}`).filter((d) => nhac.test(d.chu_) && !MEM[b](d, coBang).some(con)).map((d) => d.r_));
  }
  for (const [b, s] of mat) if (!s.size) mat.delete(b);
  return { id: cn.id, ma: cn.code, ten: cn.name, mat, canh, viecChung, giu: nguoi.filter((u) => u.con).map((u) => u.id), khoa };
}

/**
 * Việc Vận hành nào đi: gắn HV nơi khác → ở lại (`chung`: việc của chi nhánh này thì sang chi nhánh HV còn lại); chỉ gắn HV chi nhánh này → đi; không gắn HV → theo
 * chi nhánh của việc, rồi theo việc chính / tuyến đã mất (việc con đặt riêng ở chi nhánh khác thì ở lại).
 */
function viecMat(cn: number, coMat: (b: string, id: unknown) => boolean): { mat: number[]; chung: Map<number, number> } {
  const viec = hang(`SELECT t.id, t.branch_id AS rieng, COALESCE(t.branch_id, c.branch_id, r.branch_id) AS cn, t.parent_task_id AS cha, t.cha_loai, t.cha_id, t.tuyen_loai, t.tuyen_khoa
    FROM tasks t LEFT JOIN classes c ON c.id = t.class_id LEFT JOIN reporting_units r ON r.id = t.reporting_unit_id ORDER BY t.id`);
  const hv = new Map<number, Dong[]>();
  for (const s of hang('SELECT ts.task_id, ts.student_id, s.branch_id FROM task_students ts JOIN students s ON s.id = ts.student_id ORDER BY ts.id')) hv.set(s.task_id, [...(hv.get(s.task_id) ?? []), s]);
  const chung = new Map<number, number>(), mat = new Set<number>();
  for (let n = -1; n !== mat.size;) {
    n = mat.size;
    for (const t of viec) {
      const ds = hv.get(t.id) ?? [], ngoai = ds.filter((s) => !coMat('students', s.student_id));
      if (ngoai.length) { if (ngoai.length < ds.length || t.cn === cn) chung.set(t.id, t.cn === cn ? ngoai[0].branch_id : t.cn); continue; }
      const cha = (t.cha && (mat.has(t.cha) || coMat('tasks', t.cha))) || (t.cha_id && coMat(cuaViec(String(t.cha_loai)) ?? '', t.cha_id))
        || (t.tuyen_loai && coMat(TUYEN[t.tuyen_loai] ?? 'students', t.tuyen_khoa));
      if (ds.length || t.cn === cn || (cha && (t.rieng === null || t.rieng === viec.find((x) => x.id === t.cha)?.rieng))) mat.add(t.id);
    }
  }
  return { mat: [...mat], chung };
}

const soDong = (mat: Mat['mat']): SoDong[] => [...mat].map(([bang, s]) => ({ bang, dong: s.size })).sort((a, b) => b.dong - a.dong || a.bang.localeCompare(b.bang));

/** Dòng sẽ mất mà trỏ một HV / lớp Ở LẠI + phân công đang chạy ở lớp nơi khác của người sắp khoá (không có vai ở đó). */
function timCheo(m: Mat): SoDong[] {
  const kq = new Map<string, Set<number>>();
  for (const c of m.canh) {
    if (!['students', 'classes'].includes(c.dich) || !m.mat.has(c.bang) || c.bang === 'tasks' || c.trong === '1') continue;
    for (const x of hang(`SELECT x.rowid AS r FROM ${tenSql(c.bang)} x JOIN ${c.dich} d ON d.id = x.${c.cot} WHERE x.rowid IN ${TRONG} AND d.id NOT IN ${TRONG}${c.trong ? ` AND NOT (${c.trong})` : ''}`,
      J(m.mat.get(c.bang)!), J(m.mat.get(c.dich) ?? []))) (kq.get(c.bang) ?? kq.set(c.bang, new Set()).get(c.bang)!).add(x.r);
  }
  const day = hang(`SELECT ta.id FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id WHERE ta.user_id IN ${TRONG} AND ta.status = 'active' AND c.status = 'active' AND c.id NOT IN ${TRONG}
    AND (ta.effective_to IS NULL OR ta.effective_to >= ?)`, J(m.khoa), J(m.mat.get('classes') ?? []), demoToday()).map((x) => x.id as number);
  if (day.length) kq.set('teacher_assignments', new Set([...kq.get('teacher_assignments') ?? [], ...day]));
  return soDong(kq);
}

function tomTat(m: Mat): XemDong {
  const dem = (bang: string, dk = '1') => Number(hang(`SELECT COUNT(*) AS n FROM ${bang} WHERE id IN ${TRONG} AND ${dk}`, J(m.mat.get(bang) ?? []))[0].n);
  const hv = hang(`SELECT s.student_code AS ma, s.full_name AS ten, s.status, COALESCE((SELECT c.code FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE e.student_id = s.id
    ORDER BY e.status = 'active' DESC, e.id DESC LIMIT 1), '') AS lop FROM students s WHERE s.id IN ${TRONG} ORDER BY lop, ten`, J(m.mat.get('students') ?? []));
  const hvTheoTrangThai: Record<string, number> = {};
  for (const h of hv) { const k = (STUDENT_STATUS_LABEL as Record<string, string>)[h.status] ?? h.status; hvTheoTrangThai[k] = (hvTheoTrangThai[k] ?? 0) + 1; }
  return {
    ma: m.ma, ten: m.ten, hvTheoTrangThai, hocVien: hv.map(({ ma, ten, lop }) => ({ ma, ten, lop })), cheo: timCheo(m), viecChung: m.viecChung.size, bang: soDong(m.mat),
    so: { lop: dem('classes'), hv: hv.length, test: dem('assessment_attempts'), case: dem('sos_cases'), caseMo: dem('sos_cases', "status <> 'done'"), viecMo: dem('tasks', 'completed_at IS NULL'),
      nghiaVu: dem('nghia_vu'), nguoiGiu: m.giu.length, nguoiKhoa: m.khoa.length },
  };
}

/** Xem trước — chỉ đọc. null = không có chi nhánh mã này. */
export function xemDongChiNhanh(ma: string): XemDong | null {
  const m = tinhMat(ma);
  return m && tomTat(m);
}

/* ---- Tệp lưu trữ ---- */
const O_TOI_DA = 32_767;   // Excel: một ô tối đa 32 767 chữ
const o = (v: unknown): string | number | null => {
  if (v == null) return null;
  if (typeof v === 'bigint') return Number.isSafeInteger(Number(v)) ? Number(v) : String(v);
  if (typeof v === 'number') return v;
  if (v instanceof ArrayBuffer || Buffer.isBuffer(v)) return `[tệp nhị phân ${v.byteLength} byte — xem tệp .sqlite]`;
  const s = String(v), duoi = ' … [cắt bớt — xem tệp .sqlite]';
  return s.length > O_TOI_DA ? s.slice(0, O_TOI_DA - duoi.length) + duoi : s;
};

function trangTomTat(m: Mat): SheetXuat {
  const luot = hang(`SELECT s.id AS sid, s.student_code, s.full_name, s.status, lc.route, lc.route_ten, lc.programme_code AS ct, COALESCE(a.target_at_attempt, lc.target_score) AS target,
      COALESCE(c.code, (SELECT c2.code FROM enrollments e JOIN classes c2 ON c2.id = e.class_id WHERE e.student_id = s.id ORDER BY e.status = 'active' DESC, e.id DESC LIMIT 1)) AS lop,
      a.id AS aid, a.class_id, a.kind, a.attempt_no, rp.week_start
    FROM students s LEFT JOIN assessment_attempts a ON a.student_id = s.id LEFT JOIN classes c ON c.id = a.class_id LEFT JOIN report_periods rp ON rp.id = a.planned_period_id
      LEFT JOIN learning_cycles lc ON lc.id = COALESCE(a.cycle_id, (SELECT MAX(l2.id) FROM learning_cycles l2 WHERE l2.student_id = s.id))
    WHERE s.id IN ${TRONG} ORDER BY s.full_name, s.id, rp.week_start, a.id`, J(m.mat.get('students') ?? []));
  const diem = hang(`SELECT attempt_id, skill, COALESCE(band, raw_score) AS d FROM assessment_scores WHERE attempt_id IN ${TRONG}`, J(m.mat.get('assessment_attempts') ?? []));
  const mon = [...new Set(diem.map((d) => d.skill as string))].sort();
  const theo = new Map(diem.map((d) => [`${d.attempt_id}|${d.skill}`, d.d]));
  return { ten: 'Tóm tắt', aoa: [['Mã HV', 'Họ tên', 'Trạng thái', 'Lớp', 'Lộ trình', 'Target', 'Bài', 'Tuần (thứ Hai)', ...mon.map((k) => tenMon(null, k))],
    ...luot.map((r) => [r.student_code, r.full_name, (STUDENT_STATUS_LABEL as Record<string, string>)[r.status] ?? r.status, r.lop, r.route_ten ?? r.route ?? r.ct, r.target,
      r.aid ? tenBaiLop(r.class_id, r.kind, r.attempt_no) ?? (laBaiTest(r.kind, r.attempt_no) ? 'Test' : `${(ATTEMPT_KIND_LABEL as Record<string, string>)[r.kind] ?? 'Test'} ${r.attempt_no}`) : null, r.week_start, ...mon.map((k) => theo.get(`${r.aid}|${k}`) ?? null)].map(o))] };
}

/** `HD-du-lieu.xlsx`: Tóm tắt · Tệp · mỗi bảng mất dòng một trang đủ cột. Ghi rồi MỞ LẠI, so số dòng từng trang. */
function ghiExcel(m: Mat, tep: string): void {
  const trang: SheetXuat[] = [trangTomTat(m),
    { ten: 'Tệp', aoa: [['Đường dẫn', 'Tên tệp', 'Của', 'Id'], ...hang(`SELECT url, display_name, owner_type, owner_id FROM attachments WHERE id IN ${TRONG} ORDER BY id`, J(m.mat.get('attachments') ?? []))
      .map((d) => [d.url, d.display_name, d.owner_type, d.owner_id].map(o))] }];
  for (const { bang } of soDong(m.mat)) {
    if (BANG_KHONG_CHEP_DONG.has(bang)) continue;
    const cot = hang(`PRAGMA table_info(${tenSql(bang)})`).map((c) => c.name as string);
    const dong = db().prepare(`SELECT * FROM ${tenSql(bang)} WHERE rowid IN ${TRONG} ORDER BY rowid`).safeIntegers(true).all(J(m.mat.get(bang)!)) as Dong[];
    trang.push({ ten: bang, aoa: [cot, ...dong.map((d) => cot.map((c) => o(d[c])))] });
  }
  fs.writeFileSync(tep, dungXlsxSheet(XLSX, trang), { flag: 'wx' });
  let wb: XLSX.WorkBook;
  try { wb = XLSX.read(fs.readFileSync(tep)); } catch (e) { throw new Error(`Tệp Excel mở lại bị hỏng (${(e as Error).message}).`); }
  for (const t of trang) {
    const ref = wb.Sheets[t.ten]?.['!ref'];
    const co = ref ? XLSX.utils.decode_range(ref).e.r + 1 : 0;
    if (co !== t.aoa.length) throw new Error(`Tệp Excel, trang ${t.ten}: có ${co - 1} dòng, đúng ra ${t.aoa.length - 1}.`);
  }
}

const tenThuMuc = (ten: string) => `${ten.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${tenBanSaoLuu().slice(5, 15)}`;

/** Bản đầy đủ + Excel vào một thư mục mới; hỏng thì xoá đúng những gì lần này vừa tạo. */
function luuTru(m: Mat, goc: string): string {
  const thuMuc = path.join(goc, tenThuMuc(m.ten));
  if (fs.existsSync(thuMuc)) throw new Error(`Đã có thư mục ${thuMuc} — không ghi đè bản lưu trữ nào. Đổi tên thư mục đó rồi chạy lại.`);
  fs.mkdirSync(thuMuc);
  try {
    saoLuuRaFile(db(), path.join(thuMuc, `pisa-truoc-khi-dong-${m.ma}.sqlite`));
    ghiExcel(m, path.join(thuMuc, `${m.ma}-du-lieu.xlsx`));
  } catch (e) {
    fs.rmSync(thuMuc, { recursive: true, force: true });
    throw e;
  }
  return thuMuc;
}

/* ---- Xoá ---- */
/** Dữ liệu các chi nhánh khác, đọc bằng câu riêng (không qua `tinhMat`) — trước và sau khi xoá phải y nhau. */
const noiKhac = (cn: number): string => JSON.stringify([
  'SELECT id FROM students WHERE branch_id IS NOT ?1', 'SELECT id FROM classes WHERE branch_id IS NOT ?1', 'SELECT id FROM nghia_vu WHERE chi_nhanh IS NOT ?1',
  'SELECT e.id FROM enrollments e JOIN students s ON s.id = e.student_id WHERE s.branch_id IS NOT ?1',
  'SELECT a.id FROM assessment_attempts a JOIN students s ON s.id = a.student_id WHERE s.branch_id IS NOT ?1',
  'SELECT x.id FROM assessment_scores x JOIN assessment_attempts a ON a.id = x.attempt_id JOIN students s ON s.id = a.student_id WHERE s.branch_id IS NOT ?1',
  'SELECT k.id FROM sos_cases k LEFT JOIN assessment_attempts a ON a.id = k.attempt_id JOIN students s ON s.id = COALESCE(k.student_id, a.student_id) WHERE s.branch_id IS NOT ?1',
  'SELECT DISTINCT ts.task_id AS id FROM task_students ts JOIN students s ON s.id = ts.student_id WHERE s.branch_id IS NOT ?1',
  'SELECT id FROM tasks t WHERE t.branch_id <> ?1 AND t.parent_task_id IS NULL AND t.cha_id IS NULL AND t.tuyen_khoa IS NULL AND NOT EXISTS (SELECT 1 FROM task_students ts WHERE ts.task_id = t.id)',
].map((sql) => hang(`${sql} ORDER BY 1`, cn).map((x) => x.id)));

function xoa(m: Mat): void {
  const c = db();
  const truoc = noiKhac(m.id);
  const conLai = new Map([...m.mat].map(([b, s]) => [b, demDong(c, b) - s.size]));
  c.pragma('defer_foreign_keys = ON');   // xoá theo bảng, thứ tự nào cũng được; khoá ngoại xét ở cuối

  /* Trước khi gỡ lớp / đơn vị: việc không ghi chi nhánh riêng lấy chi nhánh từ hai cột đó. */
  for (const [id, cn] of m.viecChung) c.prepare(`UPDATE tasks SET branch_id = ?1 WHERE id = ?2 AND COALESCE(branch_id, (SELECT branch_id FROM classes WHERE id = class_id),
    (SELECT branch_id FROM reporting_units WHERE id = reporting_unit_id)) = ?3`).run(cn, id, m.id);
  for (const { bang, cot, dich, trong } of m.canh) {
    if (!trong || !m.mat.has(dich) || (bang === 'tasks' && cot === 'branch_id')) continue;
    c.prepare(`UPDATE ${tenSql(bang)} SET ${cot} = NULL WHERE ${cot} IN ${TRONG} AND (${trong}) AND rowid NOT IN ${TRONG}`).run(J(m.mat.get(dich)!), J(m.mat.get(bang) ?? []));
  }
  for (const t of hang(`SELECT id, cha_loai, cha_id, tuyen_loai, tuyen_khoa FROM tasks WHERE (cha_id IS NOT NULL OR tuyen_khoa IS NOT NULL) AND id NOT IN ${TRONG}`, J(m.mat.get('tasks') ?? []))) {
    if (m.mat.get(cuaViec(String(t.cha_loai)) ?? '')?.has(Number(t.cha_id))) c.prepare('UPDATE tasks SET cha_loai = NULL, cha_id = NULL WHERE id = ?').run(t.id);
    if (t.tuyen_loai && m.mat.get(TUYEN[t.tuyen_loai] ?? 'students')?.has(Number(t.tuyen_khoa))) c.prepare('UPDATE tasks SET tuyen_loai = NULL, tuyen_khoa = NULL WHERE id = ?').run(t.id);
  }
  for (const [b, s] of m.mat) c.prepare(`DELETE FROM ${tenSql(b)} WHERE rowid IN ${TRONG}`).run(J(s));
  for (const [b, n] of conLai) if (demDong(c, b) !== n) throw new Error(`Bảng ${b}: còn ${demDong(c, b)} dòng, đúng ra ${n}.`);

  for (const u of hang('SELECT id, requested_branches AS r FROM users WHERE requested_branches IS NOT NULL')) {
    const ds = JSON.parse(u.r) as unknown[];
    if (Array.isArray(ds) && ds.includes(m.ma)) c.prepare('UPDATE users SET requested_branches = ? WHERE id = ?').run(JSON.stringify(ds.filter((x) => x !== m.ma)), u.id);
  }
  /* Tài khoản đã xoá trước đây: nhật ký giữ quyền riêng để Khôi phục trả lại — bỏ quyền ở chi nhánh không còn (không thì Khôi phục vướng khoá ngoại). */
  for (const d of hang("SELECT id, before_json AS j FROM audit_logs WHERE action = 'user.delete' AND before_json LIKE '%quyenRieng%'")) {
    const j = JSON.parse(d.j);
    const giu = (j.quyenRieng ?? []).filter((q: Dong) => q.branch_id !== m.id);
    if (giu.length !== (j.quyenRieng ?? []).length) c.prepare('UPDATE audit_logs SET before_json = ? WHERE id = ?').run(JSON.stringify({ ...j, quyenRieng: giu }), d.id);
  }

  /* Người SAU dữ liệu: Case / việc của chi nhánh đã đi nên không sinh nhật ký, chuông chuyển việc. */
  for (const id of m.giu) donGiaoHetHieuLuc({ userId: id }, null);
  for (const id of m.khoa) xoaTaiKhoanTrongGd(docNguoi(id, demoToday()), demoToday(), null);
  chayHenNgay();

  if (c.prepare('PRAGMA foreign_key_check').all().length) throw new Error('Còn dòng trỏ tới bản ghi đã xoá.');
  for (const { bang, cot, dich } of m.canh) {
    const s = COT_MEM[cot] === dich ? m.mat.get(dich) : null;
    if (s && hang(`SELECT 1 FROM ${tenSql(bang)} WHERE ${cot} IN ${TRONG} LIMIT 1`, J(s)).length) throw new Error(`${bang}.${cot} còn trỏ tới ${dich} đã xoá.`);
  }
  if (noiKhac(m.id) !== truoc) throw new Error('Dữ liệu chi nhánh khác bị đổi.');
}

/** Cất rồi xoá. `goc` = LUU_TRU_DIR (đã có). null = không có chi nhánh mã này. Lỗi ở bất kỳ bước nào → database y như trước. */
export function dongChiNhanh(ma: string, goc: string): (XemDong & { thuMuc: string }) | null {
  return tx(() => {
    const m = tinhMat(ma);
    if (!m) return null;
    const xem = tomTat(m);
    if (xem.cheo.length) throw new Error(`Có dữ liệu nối với HV / lớp chi nhánh khác (${xem.cheo.map((x) => `${x.bang}: ${x.dong}`).join(', ')}) — chuyển xong các HV đó, cấp vai ở chi nhánh kia cho GV còn dạy, rồi chạy lại.`);
    const thuMuc = luuTru(m, goc);
    try { xoa(m); } catch (e) { throw new Error(`${(e as Error).message} Chưa xoá gì; bản lưu trữ vẫn ở ${thuMuc}.`); }
    return { ...xem, thuMuc };
  });
}
