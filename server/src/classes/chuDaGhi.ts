import { tuanKnSql } from '../fasttrack/mt0.ts';
import { DS_JSON, db } from '../db.ts';
import { type Principal } from '../permissions.ts';
import { badRequest, forbidden, isIsoDate } from '../util.ts';
import { chonDot, diemGocNhieu, docLop, napChung, quyenBc } from './baoCaoPh.ts';
import { banGiaoMoCuaToi } from './banGiaoGv.ts';
import { tenBaiLop } from '../normal/regular.ts';
import { trangThaiYThuc, type EmYThuc } from '../yThuc/trangThai.ts';
import { emXemYThuc } from './dongHocVien.ts';
import { PA_DANG_CHAY } from '../cases/sosState.ts';
import { TEN_LAN_SQL, nhanLoaiXuLy, noteTheoTen, BO_MT_THEM_SQL, addDaysIso, bacHoacNgoaiThang, chuTron, dotTruoc, nhanDot, type CachViPham, type ChuDaGhi, type ChuDaGhiEm, type DotBc, type DuLieuChuDaGhi, type PhanBc } from '../../../shared/domain/index.ts';

/** Khoảng đọc tối đa — một đợt tháng / Progress + bàn giao cả khoá ngắn; chặn đọc cả lịch sử. */
const TOI_DA_NGAY = 120;

/**
 * Khoảng của "Bạn đã ghi" theo đợt Báo cáo PH (GD-20a): FT "tháng này" = từ ngày 1 tháng của đợt tới hạn đợt; lớp thường / đợt thêm "đợt này" = từ ngày mở
 * đợt trước (không có: hạn − 120 ngày) tới hạn đợt. Luôn ≤ 120 ngày.
 */
function khoangDot(p: Principal, classId: number, dotMa: string): { tu: string; den: string; d: DotBc; bo: readonly PhanBc[] } {
  const { ds, homNay, bo } = napChung(p, classId);
  const d = chonDot(ds, dotMa, homNay);
  const tu = d.loai === 'thang' ? `${d.mo.slice(0, 8)}01` : dotTruoc(d, ds)?.mo ?? addDaysIso(d.han, -TOI_DA_NGAY);
  return { tu: [tu, addDaysIso(d.han, -TOI_DA_NGAY)].sort().at(-1)!, den: d.han, d, bo };
}

/** Vi phạm đi tới đâu + lần xử lý nó nằm trong (xong mới nhất thắng, rồi chờ Head, rồi đã duyệt chưa thực hiện: thứ tự `trangThaiViPham`) — đọc từ `trangThaiYThuc`, 0 câu. */
function cachXuLy(em: EmYThuc | undefined, id: number, nhac: boolean): Pick<ChuDaGhi, 'cach' | 'xuLy'> {
  const thu = (s: string) => ['done', 'cho_duyet', 'da_duyet'].indexOf(s);
  const lan = em?.xuLy.filter((m) => m.violationIds.includes(id) && thu(m.status) >= 0)
    .sort((a, b) => thu(a.status) - thu(b.status) || (b.performedOn ?? '').localeCompare(a.performedOn ?? '') || b.id - a.id)[0];
  if (lan) return lan.status === 'done' ? { cach: 'xong', xuLy: { kind: lan.kind, ten: lan.customName, ngay: lan.performedOn } } : { cach: lan.status === 'cho_duyet' ? 'cho' : 'da_duyet' };
  const cach: CachViPham = nhac ? 'nhac' : em?.dsViPham.find((v) => v.id === id)?.khongXuLy ? 'khong' : em?.viPham.get(id)?.t === 'da_ghi_nhan' ? 'ghi_nhan' : 'chua';
  return { cach };
}

/**
 * LG-13 (H1, H2 — overhaul V6 đợt 4): "Bạn đã ghi" của CẢ LỚP (kiểu `ChuDaGhi` ở `shared/domain/chuDaGhi.ts`) — gợi ý cho ô chữ Báo cáo PH / bàn giao (web chỉ gọi khi mở panel viết, MỘT lần cho lớp).
 * Khoảng: `?dot=` (đợt Báo cáo PH, `khoangDot`) hoặc `?tu=&den=` (bàn giao: 30 ngày gần nhất) — trả lại `khoang` đã dùng.
 * Theo em × kỹ năng: nhận xét bài Test theo ngày nghiệp vụ có điểm (`nhap_dau_ngay`; Speaking chấm chéo: nhận xét của GV phụ trách trước) · kết quả PA (Tiến triển) · mô tả Case đang mở (không theo khoảng).
 * Case kèm PA đang chạy; `?dot=` thêm điểm bài Test của đợt theo kỹ năng (`diem`).
 * Phần Chung: vi phạm (xảy ra HOẶC có lần xử lý xong trong khoảng, N498 ④) kèm cách xử lý + xử lý đã thực hiện + Tình hình học tập; `bac` = bậc Ý thức nay. Chỉ em đang học trong lớp; em / kỹ năng không có gì → không có khoá. Mới nhất trước.
 * Quyền = xem Báo cáo PH của lớp (`quyenBc().xem`: QL · QT · Admin · TVV chi nhánh lớp + GV có phân công lớp).
 * Bậc, vi phạm, xử lý: CHỈ trả khi người đọc xem được Ý thức của lớp (`emXemYThuc`) — BPXL, người viết hộ ngoài lớp không nhận; GV đã rời lớp thêm điều kiện giữ phần Chung.
 * Turso: 4 câu (em · nhận xét · Case + kết quả PA · vi phạm + xử lý + tình hình), mỗi câu theo danh sách em của lớp (chỉ mục theo em) + `trangThaiYThuc` một lần cho cả lớp.
 */
export function chuDaGhiLop(p: Principal, classId: number, q: { tu?: unknown; den?: unknown; dot?: unknown }): DuLieuChuDaGhi {
  const c = docLop(classId);
  const quyen = quyenBc(p, c);
  /* Rà #2353 P1-1: GV đã rời lớp — BẮT BUỘC `?dot=` đợt mình còn phải viết; chỉ trả khoá kỹ năng mình nhập (Chung chỉ khi nhập phần Chung). */
  /* S8 L3: không `?dot=` → GV cũ của việc bàn giao còn mở (`banGiaoMoCuaToi`): khoảng cắt tới ngày đổi GV, chỉ cột của việc. */
  const bg = quyen.xem || typeof q.dot === 'string' ? null : banGiaoMoCuaToi(p, classId);
  const gvCu = quyen.xem ? null : typeof q.dot === 'string' ? quyen.gvCu().get(q.dot) ?? null : bg?.khoa ?? null;
  if (!quyen.xem && !gvCu) throw forbidden('Lớp này nằm ngoài phạm vi bạn được xem.');
  const dot = typeof q.dot === 'string' && q.dot ? khoangDot(p, classId, q.dot) : null;
  const vao: { tu?: unknown; den?: unknown } = dot ?? q;
  if (!isIsoDate(vao.tu) || !isIsoDate(vao.den) || vao.tu > vao.den || vao.den > addDaysIso(vao.tu, TOI_DA_NGAY)) throw badRequest('Khoảng ngày không hợp lệ.');
  const den: string = bg && vao.den > bg.hieuLuc ? bg.hieuLuc : vao.den;
  const tu: string = den === vao.den ? vao.tu : [vao.tu, addDaysIso(den, -30)].sort()[0];
  const khoang = { tu, den };
  const conn = db();
  const chi = typeof q.dot === 'string' ? quyen.chiHv(q.dot) : null;   // Đợt 56: GV lớp cũ chỉ đọc HV của mình
  const ids = (conn.prepare(`SELECT DISTINCT student_id FROM enrollments WHERE class_id = ? AND status = 'active' ORDER BY student_id`).all(classId) as any[]).map((r) => r.student_id as number).filter((id) => !chi || chi.has(id));
  const xemYThuc = new Set(gvCu && !gvCu.has('chung') ? [] : emXemYThuc(p, new Map([[classId, ids]])));
  const yThuc = xemYThuc.size > 0;
  if (!ids.length) return { khoang, yThuc, em: [] };
  const json = JSON.stringify(ids);
  const theoEm = new Map<number, ChuDaGhiEm>();
  const em = (id: number) => theoEm.get(id) ?? (theoEm.set(id, { id, kyNang: {}, chung: [] }).get(id)!);
  const them = (id: number, kn: string | null, x: ChuDaGhi) => {
    if (!x.chu && x.loai !== 'case') return;   // Case chưa mô tả vẫn có: tham khảo nói HV đang có Case
    if (!kn) { em(id).chung.push(x); return; }
    (em(id).kyNang[kn] ??= []).push(x);
  };
  const gon = (s: unknown) => chuTron(String(s ?? '')).trim();   // N156: gợi ý chèn vào Báo cáo PH / Bàn giao là chữ trơn (mô tả máy ghi có ký hiệu đậm)
  const nguoi = (r: any) => ({ nguoiId: r.nguoi_id ?? null, nguoi: r.nguoi ?? null });
  const so = (x: number) => String(Number(x));
  /* Người ghi nhận xét: GV phụ trách S (nhận xét riêng) trước, rồi người chấm, rồi người nhập. */
  const NGUOI_NX = `CASE WHEN NULLIF(TRIM(s.nhan_xet_phu_trach), '') IS NOT NULL THEN s.nhan_xet_phu_trach_by ELSE COALESCE(s.examiner_user_id, s.entered_by) END`;

  for (const r of conn.prepare(
    `SELECT a.id AS id, a.student_id AS student_id, s.skill AS skill, a.kind AS kind, a.attempt_no AS attempt_no, a.class_id AS class_id, ${tuanKnSql('a.id', 's.skill', 'rp.week_start')} AS tuan, s.band AS band, s.raw_score AS raw, s.raw_total AS tong,
            COALESCE(NULLIF(TRIM(s.nhan_xet_phu_trach), ''), s.comment) AS chu, s.nhap_dau_ngay AS ngay, ${NGUOI_NX} AS nguoi_id, u.full_name AS nguoi
       FROM assessment_attempts a JOIN assessment_scores s ON s.attempt_id = a.id
       LEFT JOIN report_periods rp ON rp.id = a.planned_period_id
       LEFT JOIN users u ON u.id = ${NGUOI_NX}
      WHERE a.student_id IN (${DS_JSON}) AND a.status != 'cancelled' AND ${BO_MT_THEM_SQL('a')}
        AND COALESCE(NULLIF(TRIM(s.nhan_xet_phu_trach), ''), NULLIF(TRIM(s.comment), '')) IS NOT NULL
        AND s.nhap_dau_ngay BETWEEN ? AND ?
      ORDER BY ngay DESC, s.id DESC`,
  ).all(json, tu, den) as any[]) {
    them(r.student_id, r.skill, { id: r.id, loai: 'nx-mt', ngay: r.ngay, chu: gon(r.chu), tuan: r.tuan ?? null, luot: tenBaiLop(r.class_id, r.kind, r.attempt_no) ?? nhanDot(r.kind, r.attempt_no ?? null),
      diem: r.band != null ? so(r.band) : r.raw != null && r.tong ? `${so(r.raw)}/${so(r.tong)}` : null, ...nguoi(r) });
  }

  /* Mô tả Case đang mở (bàn giao cần dù viết từ trước khoảng) + Tiến triển của lần ghi kết quả PA trong khoảng — một câu. */
  for (const r of conn.prepare(
    `SELECT sc.student_id AS student_id, sc.topic AS topic, 'case' AS loai, substr(COALESCE(sc.detected_at, date(sc.created_at, '+7 hours')), 1, 10) AS ngay, sc.summary AS chu, sc.id AS k,
            (SELECT iv.kind FROM case_interventions iv WHERE iv.case_id = sc.id AND ${PA_DANG_CHAY('iv')} ORDER BY iv.id DESC LIMIT 1) AS pa_kind, NULL AS pa_mo_ta, NULL AS tien_trien, sc.reported_by AS nguoi_id, u.full_name AS nguoi
       FROM sos_cases sc LEFT JOIN users u ON u.id = sc.reported_by
      WHERE sc.student_id IN (${DS_JSON}) AND sc.status != 'done' AND sc.tam = 0
     UNION ALL
     SELECT sc.student_id, sc.topic, 'kq-pa', f.observed_on, f.note, f.id, iv.kind, iv.description, f.outcome, f.observer_user_id, u.full_name
       FROM sos_cases sc JOIN case_followups f ON f.case_id = sc.id LEFT JOIN case_interventions iv ON iv.id = f.intervention_id LEFT JOIN users u ON u.id = f.observer_user_id
      WHERE sc.student_id IN (${DS_JSON}) AND NULLIF(TRIM(f.note), '') IS NOT NULL AND f.observed_on BETWEEN ? AND ?
     ORDER BY ngay DESC, k DESC`,
  ).all(json, json, tu, den) as any[]) {
    them(r.student_id, r.topic === 'tong_hop' ? null : r.topic, { id: r.k, loai: r.loai, ngay: r.ngay, chu: gon(r.chu),
      pa: r.pa_kind ? { kind: r.pa_kind, moTa: gon(r.pa_mo_ta) || null } : null, ...(r.loai === 'kq-pa' ? { tienTrien: r.tien_trien ?? null } : {}), ...nguoi(r) });
  }

  /* Phần Chung: vi phạm (kể cả "Chỉ nhắc nhở") + lần xử lý đã thực hiện + Tình hình học tập (GV báo TVV, GVCN trả lời TVV; bỏ bản đã rút) — một câu. */
  const TH_NGAY = `substr(CASE WHEN th.chieu = 'gv_tvv' THEN th.tao_luc ELSE th.tra_loi_luc END, 1, 10)`;
  const TH_NGUOI = `CASE WHEN th.chieu = 'gv_tvv' THEN th.nguoi_gui ELSE th.tra_loi_boi END`;
  const tt = trangThaiYThuc([...xemYThuc]);
  for (const [id, y] of tt) { const bac = bacHoacNgoaiThang(y.bac, y.xuLy, y.rf); if (bac) em(id).bac = bac; }
  const jsonYt = JSON.stringify([...xemYThuc]);
  for (const r of conn.prepare(
    `SELECT v.student_id AS student_id, 'vi-pham' AS loai, v.occurred_on AS ngay, v.ten AS ten, v.description AS chu, v.chi_nhac AS kind, v.id AS k, v.reported_by AS nguoi_id, u.full_name AS nguoi
       FROM violations v LEFT JOIN users u ON u.id = v.reported_by
      WHERE v.student_id IN (${DS_JSON}) AND (v.occurred_on BETWEEN ? AND ? OR EXISTS (SELECT 1 FROM measure_violations mv JOIN discipline_measures m ON m.id = mv.measure_id
            WHERE mv.violation_id = v.id AND m.status = 'done' AND m.performed_on BETWEEN ? AND ?))
     UNION ALL
     SELECT m.student_id, 'xu-ly', m.performed_on, ${TEN_LAN_SQL('m')}, m.note, m.kind, m.id, COALESCE(m.performed_by, m.confirmed_by), u.full_name
       FROM discipline_measures m LEFT JOIN users u ON u.id = COALESCE(m.performed_by, m.confirmed_by)
      WHERE m.student_id IN (${DS_JSON}) AND m.status = 'done' AND m.performed_on BETWEEN ? AND ?
     UNION ALL
     SELECT th.student_id, 'tinh-hinh', ${TH_NGAY}, NULL, CASE WHEN th.chieu = 'gv_tvv' THEN th.noi_dung ELSE th.tra_loi END, th.chieu, th.id, ${TH_NGUOI}, u.full_name
       FROM tinh_hinh_hoc_tap th LEFT JOIN users u ON u.id = ${TH_NGUOI}
      WHERE th.student_id IN (${DS_JSON}) AND th.trang_thai != 'rut' AND ${TH_NGAY} BETWEEN ? AND ?
     ORDER BY ngay DESC, k DESC`,
  ).all(jsonYt, tu, den, tu, den, jsonYt, tu, den, json, tu, den) as any[]) {
    const x = { id: r.k as number, ngay: r.ngay, ...nguoi(r) };
    if (r.loai === 'vi-pham') them(r.student_id, null, { loai: 'vi-pham', ...x, ...cachXuLy(tt.get(r.student_id), r.k, !!r.kind), chu: [gon(r.ten), gon(r.chu)].filter(Boolean).join(' — ') });
    else if (r.loai === 'xu-ly') them(r.student_id, null, { loai: 'xu-ly', ...x, chu: gon(noteTheoTen(r.chu, nhanLoaiXuLy(r.kind))), xuLy: { kind: r.kind, ten: gon(r.ten) || null } });
    else them(r.student_id, null, { loai: 'tinh-hinh', ...x, chu: gon(r.chu) });
  }
  /* Điểm bài Test của đợt (hàng điểm ở phần Chung): cùng luật điểm gốc của từng phần, một câu cho mọi kỹ năng. */
  if (dot) for (const [id, x] of diemGocNhieu(c, dot.d, dot.bo.filter((b) => b.coDiem && (!gvCu || gvCu.has(b.khoa))).map((b) => b.khoa), ids)) em(id).diem = x;
  const ds = [...theoEm.values()].sort((a, b) => a.id - b.id);
  if (!gvCu) return { khoang, yThuc, em: ds };
  /* GV đã rời lớp: chỉ kỹ năng mình nhập của đợt; Chung chỉ khi nhập phần Chung. Đợt 56: từng phần chỉ HV mình giữ phần đó. */
  const chiPhan = new Map([...gvCu].map((k) => [k, typeof q.dot === 'string' ? quyen.chiHv(q.dot, k) : null]));
  const duoc = (id: number, k: string) => gvCu.has(k) && chiPhan.get(k)?.has(id) !== false;
  const loc = <T,>(id: number, x: Record<string, T>) => Object.fromEntries(Object.entries(x).filter(([k]) => duoc(id, k)));
  return { khoang, yThuc, em: ds.map((e) => ({ ...e, kyNang: loc(e.id, e.kyNang), chung: duoc(e.id, 'chung') ? e.chung : [], bac: duoc(e.id, 'chung') ? e.bac : undefined, diem: e.diem && loc(e.id, e.diem) }))
    .filter((e) => e.bac || e.chung.length || Object.keys(e.diem ?? {}).length || Object.keys(e.kyNang).length) };
}
