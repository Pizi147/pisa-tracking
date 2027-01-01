/**
 * KẾT QUẢ THI THẬT (PR-TK, TK-K) — GVCN nhập điểm IELTS em báo về: L, R, W, S + ngày thi, hoặc "Không thi". OVR và Đạt / Chưa đạt Target do MÁY tính
 * (`ketQuaThiThat`, so với Target; lộ trình đã đóng thì so với Target trong BẢN CHỤP — Target lúc đóng). Không còn ô chọn kết luận tay.
 * Mỗi lần lưu: làm mới bản chụp mới nhất (lộ trình đã đóng) + nhật ký. OV-8a: KHÔNG tự Lưu trữ nữa — có kết quả thì Quản lý chọn Bước tiếp (`buocTiep.ts`).
 */
import { dongBoViecTvvLoTrinh } from '../yThuc/baoPhTvv.ts';
import { DS_JSON, db, theoLoJson, tx } from '../db.ts';
import { lopCuoiCuaLoTrinh } from '../yThuc/access.ts';
import { ngayNgan, O_TRONG, daQuaHan, hanKqThiThat, PERMISSIONS, TRAN_CHU_DAI, canNamGan, diemThiHopLe, docLayLai, docTargetKyThi, kyThiCuaChuongTrinh, type KyThi, docNgayNhap, duongHoSoHocVien, ngay, trangThaiSauThi, tuanLich, type DongSauThi, type GiaiDoanSauThi, type TrangThaiSauThi } from '../../../shared/domain/index.ts';
import { fmtBand } from '../../../shared/domain/display.ts';
import { demoToday, gioNay } from '../demoConfig.ts';
import { badRequest, chuTuDo, conflict, forbidden, isIsoDate, loi, notFound, nowIso } from '../util.ts';
import { can, coQuyenBuocTiep, coQuyenBuocTiepEm, laAdminCua, lopDayDu, type Principal } from '../permissions.ts';
import { coTheGiuViecTvv, khongTvvDong, nguoiGiuTvv } from '../worklist/viecTvv.ts';
import { addJourney, writeAudit } from '../platform/audit.ts';
import { nho } from '../platform/nguCanhRequest.ts';
import { chupKhac, daoLai, luuGhiDao, type BanGhiDao, type DongChup } from '../platform/ghiDao.ts';
import { cycleById, examPlanOf, kiemNgayThiSauBatDau } from '../fasttrack/cycles.ts';
import { thiThatCuaCycle } from './banChup.ts';
import { ghiSoHocVien } from '../phanTich/soNghiaVu.ts';
import { datGioHan, gioHan, gioMoiCua } from '../worklist/hanGio.ts';
import { BANG_KHUNG, chuKhung, duocGiao, ghiNguoiLam, giaoChoNguoi, giaoCua } from '../worklist/khungViec.ts';
import { baoSuaXong, docViec, thuSuaXong } from '../worklist/giaoViec.ts';
import { coKetQuaThi } from '../students/tamDung.ts';

const DIEM = ['l', 'r', 'w', 's'] as const;
type Diem = Record<(typeof DIEM)[number], number | null>;
/** `layLai` (THI-LAI-1-KN): kỹ năng người nhập lấy điểm KQ thi thật lần trước (em chỉ thi lại kỹ năng khác); không gửi = giữ danh sách đang lưu. */
export type NhapThiThat = { ngayThi?: string | null; l?: unknown; r?: unknown; w?: unknown; s?: unknown; khongThi?: boolean; ghiChu?: unknown; layLai?: unknown };

/**
 * THI-LAI-1-KN (chủ SP 05/11): KQ thi thật LẦN TRƯỚC của em — lộ trình FT gần nhất trước lộ trình này (theo `seq`) có đủ 4 kỹ năng. Một câu, chỉ mục `idx_cycle_student`.
 * Em chỉ thi lại một / vài kỹ năng → kỹ năng còn lại lấy từ đây (ô form tự điền / một bấm), overall + Đạt Target tính như thường.
 */
export type ThiTruoc = { cycleId: number; l: number; r: number; w: number; s: number; ngay: string | null };
/* N51 Học tiếp: lần thi trước của CHÍNH lộ trình này (`thi_that_lich_su`) đứng trước lộ trình cũ — vẫn MỘT câu. */
const DU_4_KN = 'thi_that_khong_thi = 0 AND thi_that_l IS NOT NULL AND thi_that_r IS NOT NULL AND thi_that_w IS NOT NULL AND thi_that_s IS NOT NULL';
export function thiTruocCua(c: { id: number; route?: string | null; student_id: number; seq: number }): ThiTruoc | null {
  if (!c.route) return null;
  const r = db().prepare(`SELECT h.uu AS uu, h.id AS id, h.l AS l, h.r AS r, h.w AS w, h.s AS s, h.ngay AS ngay FROM (SELECT 0 AS uu, cycle_id AS id, thi_that_l AS l, thi_that_r AS r,
       thi_that_w AS w, thi_that_s AS s, ngay_thi AS ngay FROM thi_that_lich_su WHERE cycle_id = ? AND ${DU_4_KN} ORDER BY id DESC LIMIT 1) h
     UNION ALL SELECT * FROM (SELECT 1, id, thi_that_l, thi_that_r, thi_that_w, thi_that_s, thi_that_ngay FROM learning_cycles
       WHERE student_id = ? AND seq < ? AND id < ? AND route IS NOT NULL AND ${DU_4_KN} ORDER BY seq DESC LIMIT 1) ORDER BY uu LIMIT 1`).get(c.id, c.student_id, c.seq, c.id) as any;
  return r ? { cycleId: r.id, l: r.l, r: r.r, w: r.w, s: r.s, ngay: r.ngay ?? null } : null;
}

/** Để ở `yThuc/access.ts` (quyền vi phạm lộ trình cũ cũng hỏi, tránh nạp vòng). */
export { lopCuoiCuaLoTrinh };

/**
 * Ai được nhập: người sửa hồ sơ em như thường (`student.edit`: GVCN đang dạy, Quản lý, Quản trị; OV-8b: TVV / CX `student.edit_more`) VÀ — ngoại lệ DUY NHẤT trên hồ sơ chỉ xem —
 * GVCN của lớp cuối của lộ trình (kể cả lớp đã kết thúc, em đã Kết thúc học / Lưu trữ) và Quản lý chi nhánh.
 * N363 (chủ SP 23/12): lộ trình đã kết thúc → mọi GV đang phân công ở lớp cuối đó cũng nhập được (chỉ mở thêm, không bớt ai).
 */
export function coTheNhapThiThat(p: Principal, c: { id: number; student_id: number }): boolean {
  return coTheNhapThiThatVai(p, c) || duocGiao(p, 'thi_that', c.id);   // LPB-1 (N73 ⑤): người được giao đúng lộ trình này (hỏi SAU quyền vai)
}
function coTheNhapThiThatVai(p: Principal, c: { id: number; student_id: number }): boolean {
  /* OV-13h (chủ SP 15/10): em đã Lưu trữ vẫn nhập kết quả thi thật (bỏ chặn OV-11d). N224 ①: nhóm xử lý Lưu trữ (QL, TVV / CX, Admin) làm như với em đang học. */
  /* OV-8b: TVV / CX (`student.edit_more`) nhập kết quả thi thật của HV chi nhánh mình (CX: mọi chi nhánh). */
  if ([PERMISSIONS.STUDENT_EDIT, PERMISSIONS.CYCLE_EDIT, PERMISSIONS.STUDENT_EDIT_MORE].some((q) => can(p, q, { studentId: c.student_id }))) return true;
  /* RA-2511 Q4 (chủ SP 25/11): Admin chi nhánh của em cũng nhập (việc vẫn ở TVV theo N6 — `sauThiCuaEm` không đổi). */
  if (laAdminCua(p, { studentId: c.student_id })) return true;
  return laGvcnLopCuoi(p, c.id, true);
}
/** `gvLtCu` (N363): lộ trình đã kết thúc thì tính cả GV bộ môn của lớp cuối. */
function laGvcnLopCuoi(p: Principal, cycleId: number, gvLtCu = false): boolean {
  const lop = lopCuoiCuaLoTrinh(cycleId);
  return !!lop && !!db().prepare(`SELECT 1 FROM teacher_assignments WHERE user_id = ? AND class_id = ? AND status = 'active'
    AND (is_core = 1${gvLtCu ? " OR EXISTS (SELECT 1 FROM learning_cycles WHERE id = ? AND status != 'active')" : ''})`).get(p.userId, lop, ...(gvLtCu ? [cycleId] : []));
}
/**
 * OV-13q → SV-TVV-VIEC: ai GIA HẠN được — chỉ "chờ bước tiếp" (người chọn được bước tiếp, cùng `coTheChon` của Bước tiếp: QL / QT / TVV / CX; em ở Lưu trữ thêm Admin — N224 ①).
 * "Chờ kết quả" không còn hạn (21/10-TVV) → không gia hạn. N224 ②: em Kết thúc học ở Lưu trữ chưa chọn bước = bước hiện tại Kết thúc (`trangThaiBuocTiep`) → không còn chờ, không gia hạn.
 */
export function coTheGiaHanSauThi(p: Principal, c: { id: number; student_id: number; em_status?: string | null; em_archived?: string | null }, giaiDoan: GiaiDoanSauThi): boolean {
  return giaiDoan === 'cho_buoc_tiep' && !(c.em_status === 'finished' && c.em_archived) && coQuyenBuocTiepEm(p, c.student_id, !!c.em_archived);
}

/** `kt` (P13 KET-PET): điểm Cambridge — số nguyên trong thang, lỗi gắn ô (`details.o` = l / r / w / s). Không có `kt` → band IELTS như cũ. */
const docDiem = (v: unknown, nhan: string, kt: KyThi | null = null): number | null => {
  if (kt) {   // cùng luật đọc với Target (`docTargetKyThi`): chỉ chữ số nguyên ("1e2", "150.0" → lỗi), trống → null
    const d = docTargetKyThi(kt, v);
    if ('loi' in d) throw badRequest(`${nhan}: ${d.loi}`, { o: nhan.toLowerCase() });
    return d.so;
  }
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  if (!Number.isFinite(n) || !diemThiHopLe(n)) throw loi(400, '{x}: điểm từ 0 đến 9, bước 0.5.', { x: nhan });
  return n;
};

export function datKetQuaThiThat(p: Principal, cycleId: number, input: NhapThiThat) {
  const c = cycleById(cycleId);
  if (!c) throw notFound('Không tìm thấy lộ trình');
  if (!coTheNhapThiThat(p, c)) throw forbidden('Chỉ GVCN lớp cuối, Head, TVV, CX hoặc Admin của chi nhánh nhập được kết quả thi thật.');
  const quaGiao = !coTheNhapThiThatVai(p, c);
  /* P13 KET-PET: lộ trình KET / PET có kết quả thi thật theo điểm Cambridge — chỉ 4 cột + Target lúc nhập; KHÔNG kết luận / Overall band (`outcome*`),
     không bản chụp, không Bước tiếp (luồng FT lọc `route IS NOT NULL`). Overall · Grade · CEFR tính khi hiện (`ketQuaKyThi`). */
  const kt = !c.route ? kyThiCuaChuongTrinh(c.programme_code) : null;
  if (!c.route && !kt) throw badRequest('Chỉ lộ trình Fast Track có kết quả thi thật.');
  /* HOTFIX-MO-KHOA (chủ SP 07/11): lộ trình đóng vì chuyển lớp vẫn sửa được (em có thể đã thi) — nhật ký `cycle.thi_that` như mọi lần lưu. */
  const homNay = demoToday();
  const khongThi = input.khongThi === true;
  let ngayThi: string | null = c.thi_that_ngay ?? null;
  if (input.ngayThi !== undefined) {
    ngayThi = input.ngayThi ? String(input.ngayThi).slice(0, 10) : null;
    if (ngayThi && (!isIsoDate(ngayThi) || ngayThi > homNay)) throw badRequest('Ngày thi không hợp lệ hoặc sau hôm nay.');
    if (ngayThi) kiemNgayThiSauBatDau(c, ngayThi);
  }
  const cu: Diem = { l: c.thi_that_l ?? null, r: c.thi_that_r ?? null, w: c.thi_that_w ?? null, s: c.thi_that_s ?? null };
  const moi: Diem = { ...cu };
  for (const k of DIEM) if ((input as any)[k] !== undefined) moi[k] = docDiem((input as any)[k], k.toUpperCase(), kt);
  const ghiChu = input.ghiChu === undefined ? c.outcome_note ?? null : chuTuDo(input.ghiChu, 'Ghi chú', TRAN_CHU_DAI);
  /* "Không thi" bỏ qua điểm: không giữ điểm gõ dở cạnh một lộ trình không thi. */
  const ghi: Diem = khongThi ? { l: null, r: null, w: null, s: null } : moi;
  /* THI-LAI-1-KN: chỉ giữ kỹ năng có điểm ĐÚNG bằng lần trước — ô lấy lại bị sửa = em đã thi lại kỹ năng đó. */
  if (input.layLai !== undefined && input.layLai !== null
    && (!Array.isArray(input.layLai) || input.layLai.some((k) => !(DIEM as readonly unknown[]).includes(k)))) throw badRequest('Kỹ năng lấy điểm lần trước không hợp lệ.');
  const dsLay = input.layLai !== undefined ? ((input.layLai ?? []) as string[]) : docLayLai(c.thi_that_lay_lai)?.kn ?? [];
  const truoc = !khongThi && dsLay.length ? thiTruocCua(c) : null;
  const lay = truoc ? DIEM.filter((k) => dsLay.includes(k) && ghi[k] === truoc[k]) : [];
  const layLaiJson = lay.length ? JSON.stringify({ kn: lay, ngay: truoc!.ngay }) : null;
  const kq = kt ? { ketLuan: null, ovr: null } : thiThatCuaCycle({
    laFt: true, target: c.target_score ?? null, khongCamKet: !!c.khong_cam_ket, ...ghi, khongThi, outcome: null, outcomeScore: null,
  });
  const ngayLuu = khongThi ? null : ngayThi;
  const conn = db();
  return tx(() => {
    if (quaGiao) ghiNguoiLam(p, 'thi_that', c.id);   // rà #2280 P1-A: người được giao đã làm → giữ quyền Hoàn tác / sửa lại
    /* SUA-LUU-TRU: bản trước đủ cột, đọc lại TRONG giao dịch (lần lưu xen giữa không bị bỏ qua); bản chụp chỉ khi lần này đổi nó. */
    const hoan = banHoan(cycleById(cycleId), !kt && c.status !== 'active');
    conn.prepare(`UPDATE learning_cycles SET thi_that_ngay = ?, thi_that_l = ?, thi_that_r = ?, thi_that_w = ?, thi_that_s = ?, thi_that_khong_thi = ?,
        thi_that_nhap_boi = ?, thi_that_nhap_luc = ?, outcome = ?, outcome_attempt_id = NULL, outcome_score = ?, outcome_note = ?,
        thi_that_target = ?, thi_that_lay_lai = ? WHERE id = ?`)   // P12: Target lúc nhập — đổi Target sau không đổi báo cáo thi thật đã qua
      .run(ngayLuu, ghi.l, ghi.r, ghi.w, ghi.s, khongThi ? 1 : 0, p.userId, nowIso(), kq.ketLuan, kq.ovr, ghiChu, c.target_score ?? null, layLaiJson, cycleId);
    /* Lộ trình đã đóng → bản chụp MỚI NHẤT theo kết quả mới; so với Target TRONG bản chụp (Target lúc đóng), không phải Target hiện tại. */
    const bc = conn.prepare('SELECT * FROM ban_chup_lo_trinh WHERE cycle_id = ? ORDER BY lan DESC LIMIT 1').get(cycleId) as any;
    if (!kt && c.status !== 'active' && bc) {
      const k2 = thiThatCuaCycle({ laFt: true, target: bc.target ?? null, khongCamKet: !!bc.khong_cam_ket, ...ghi, khongThi, outcome: null, outcomeScore: null });
      conn.prepare(`UPDATE ban_chup_lo_trinh SET thi_that_ngay = ?, thi_that_l = ?, thi_that_r = ?, thi_that_w = ?, thi_that_s = ?, thi_that_ovr = ?, thi_that_khong_thi = ?,
          thi_that_nhap_boi = ?, thi_that_nhap_luc = ?, ket_luan = ?, lam_moi_luc = ? WHERE id = ?`)
        .run(ngayLuu, ghi.l, ghi.r, ghi.w, ghi.s, k2.ovr, khongThi ? 1 : 0, p.userId, nowIso(), k2.ketLuan, nowIso(), bc.id);
    }
    const tom = (d: Diem, kt: boolean, ovr: number | null) => (kt ? 'Không thi' : `L ${fmtBand(d.l)} · R ${fmtBand(d.r)} · W ${fmtBand(d.w)} · S ${fmtBand(d.s)}${ovr !== null ? ` · OVR ${fmtBand(ovr)}` : ''}`);
    /* OV-15g: kèm ghi chú; lưu lại nguyên giá trị thì không mốc, không tin, không nhật ký (Lịch sử thay đổi không có mục rỗng). */
    const truocNk = { ...cu, ngayThi: c.thi_that_ngay ?? null, khongThi: !!c.thi_that_khong_thi, ghiChu: c.outcome_note ?? null,
      layLai: docLayLai(c.thi_that_lay_lai)?.kn.join(' ') ?? null, ovr: c.outcome_score ?? null, ketLuan: c.outcome ?? null };
    const sauNk = { ...ghi, ngayThi: ngayLuu, khongThi, ghiChu, layLai: lay.join(' ') || null };
    let khoiPhucId: number | null = null;
    if (Object.keys(sauNk).some((k) => (sauNk as any)[k] !== (truocNk as any)[k])) {   // ovr / kết luận suy từ điểm — không tự thành lần đổi
      addJourney({
        studentId: c.student_id, cycleId, eventType: 'cycle_outcome', eventDate: homNay, title: 'Kết quả thi thật',
        detail: `${tom(cu, !!c.thi_that_khong_thi, c.outcome_score ?? null)} → ${tom(ghi, khongThi, kq.ovr)}${lay.length ? ` · ${lay.map((k) => k.toUpperCase()).join(' ')}: điểm lần trước` : ''}`,
        refTable: 'learning_cycles', refId: cycleId, createdBy: p.userId,
      });
      if (c.thi_that_nhap_luc) baoSuaXong(docViec('thi_that', cycleId), p, 'sửa kết quả thi thật');   // chủ SP 09/12 trưa: việc đã xong
      khoiPhucId = writeAudit({ actorUserId: p.userId, action: 'cycle.thi_that', entityType: 'learning_cycle', entityId: cycleId,
        before: { ...truocNk, _hoan: hoan }, after: { ...sauNk, ovr: kq.ovr, ketLuan: kq.ketLuan, ...(kt ? { kyThi: kt.ma } : {}) } });
    }
    /* N51: lộ trình đang Học tiếp có đủ KQ lần thi sau → lựa chọn Học tiếp xong việc (lần đó ở `thi_that_lich_su`) — bỏ lựa chọn để Bước tiếp lần này
       hiện như thường (việc Chọn bước tiếp, hạn sau thi). Dòng `hoc_tiep` cũ (OV-8a, không `hocTiep`) giữ nguyên. */
    if (c.buoc_tiep === 'hoc_tiep' && (khongThi || DIEM.every((k) => ghi[k] !== null)) && /"hocTiep":/.test(c.buoc_tiep_json ?? '')) {
      conn.prepare('UPDATE learning_cycles SET buoc_tiep = NULL, buoc_tiep_luc = NULL, buoc_tiep_boi = NULL, buoc_tiep_json = NULL, buoc_tiep_hen = NULL WHERE id = ?').run(cycleId);
      writeAudit({ actorUserId: p.userId, action: 'cycle.buoc_tiep', entityType: 'learning_cycle', entityId: cycleId,
        before: { buocTiep: 'hoc_tiep', buocTiepHen: null }, after: { buocTiep: null, buocTiepHen: null, _nguon: 'Kết quả thi lần sau' } });
    }
    /* SỔ NGHĨA VỤ (rà 25/11): KQ thi thật đổi "MT chưa làm còn là việc" (N46, `LUOT_CON_KE_HOACH_SQL`) — ghi lại lượt của em ngay, không chờ đối chiếu đêm. */
    ghiSoHocVien([c.student_id]);
    /* `khoiPhucId`: nhật ký của lần lưu này — toast Hoàn tác gửi lại (`khoiPhucThiThat`); không đổi gì → null (không có gì để hoàn tác). */
    dongBoViecTvvLoTrinh([cycleId]);   // BAOPH-0 (N46, rà #2233 P1-A): có KQ thi thật → việc TVV của lộ trình đóng ở gốc
    return { ...cycleById(cycleId), khoiPhucId };
  });
}

/* SUA-LUU-TRU (chủ SP 07/11): cột kết quả thi thật của lộ trình + bản chụp mới nhất — chép ĐỦ vào nhật ký (`_hoan`) để trả đúng bản trước. */
const COT_HOAN = ['thi_that_ngay', 'thi_that_l', 'thi_that_r', 'thi_that_w', 'thi_that_s', 'thi_that_khong_thi', 'thi_that_nhap_boi', 'thi_that_nhap_luc',
  'outcome', 'outcome_attempt_id', 'outcome_score', 'outcome_note', 'thi_that_target', 'thi_that_lay_lai'] as const;
const COT_HOAN_BC = ['thi_that_ngay', 'thi_that_l', 'thi_that_r', 'thi_that_w', 'thi_that_s', 'thi_that_ovr', 'thi_that_khong_thi', 'thi_that_nhap_boi',
  'thi_that_nhap_luc', 'ket_luan', 'lam_moi_luc'] as const;
type BanHoan = { c: Record<string, unknown>; bc: (Record<string, unknown> & { id: number }) | null };
const chonCot = (r: any, cot: readonly string[]) => Object.fromEntries(cot.map((k) => [k, r[k] ?? null]));
/** Bản đủ cột của lộ trình `c` + bản chụp mới nhất (`coBc`: lần lưu này đổi bản chụp — FT đã đóng) — trong giao dịch của nơi gọi. */
function banHoan(c: any, coBc: boolean): BanHoan {
  const bc = coBc ? db().prepare('SELECT * FROM ban_chup_lo_trinh WHERE cycle_id = ? ORDER BY lan DESC LIMIT 1').get(c.id) as any : null;
  return { c: chonCot(c, COT_HOAN), bc: bc ? { id: bc.id, ...chonCot(bc, COT_HOAN_BC) } : null };
}
/** Trường hiện ở Lịch sử thi thật (cùng dạng nhật ký `datKetQuaThiThat`). */
const truongNk = (r: any) => ({ l: r.thi_that_l ?? null, r: r.thi_that_r ?? null, w: r.thi_that_w ?? null, s: r.thi_that_s ?? null, ngayThi: r.thi_that_ngay ?? null,
  khongThi: !!r.thi_that_khong_thi, ghiChu: r.outcome_note ?? null, layLai: docLayLai(r.thi_that_lay_lai)?.kn.join(' ') ?? null, ovr: r.outcome_score ?? null, ketLuan: r.outcome ?? null });

/**
 * POST /cycles/:id/thi-that/khoi-phuc { auditId, hoanTac? } — SUA-LUU-TRU (chủ SP 07/11): trả kết quả thi thật về BẢN TRƯỚC của một lần lưu (nhật ký
 * `cycle.thi_that` có `_hoan`): cột lộ trình + bản chụp mới nhất (cùng lần chụp). Cùng quyền nhập (`coTheNhapThiThat`), cả em đã lưu trữ.
 * `hoanTac` (toast ngay sau lưu): đã có người lưu sau lần đó → 409, không đè. Khôi phục cũng ghi nhật ký có `_hoan` → hoàn tác được. Không đụng Bước tiếp.
 */
export function khoiPhucThiThat(p: Principal, cycleId: number, input: { auditId?: unknown; hoanTac?: unknown }) {
  const c = cycleById(cycleId);
  if (!c) throw notFound('Không tìm thấy lộ trình');
  if (!coTheNhapThiThat(p, c)) throw forbidden('Chỉ GVCN lớp cuối, Head, TVV, CX hoặc Admin của chi nhánh nhập được kết quả thi thật.');
  const auditId = Number(input.auditId);
  if (!Number.isInteger(auditId) || auditId <= 0) throw badRequest('Bản trước không hợp lệ.');
  const conn = db();
  const nk = conn.prepare(`SELECT before_json FROM audit_logs WHERE id = ? AND action = 'cycle.thi_that' AND entity_type = 'learning_cycle' AND entity_id = ?`).get(auditId, cycleId) as any;
  if (!nk) throw notFound('Không tìm thấy bản trước.');
  let h: BanHoan | undefined;
  try { h = JSON.parse(nk.before_json ?? '{}')?._hoan; } catch { h = undefined; }
  if (!h?.c) throw badRequest('Bản này ghi trước khi có Khôi phục — sửa tay ở Kết quả thi thật.');
  const b = h;
  const kt = !c.route ? kyThiCuaChuongTrinh(c.programme_code) : null;
  return tx(() => {
    if (input.hoanTac === true && conn.prepare(`SELECT 1 FROM audit_logs WHERE action IN ('cycle.thi_that', 'cycle.outcome') AND entity_type = 'learning_cycle' AND entity_id = ? AND id > ?`).get(cycleId, auditId)) {
      throw conflict('Đã có người sửa kết quả sau lần lưu này — mở Lịch sử để khôi phục đúng bản.');
    }
    const cu = cycleById(cycleId);
    const coBc = !kt && cu.status !== 'active';
    const hoan = banHoan(cu, coBc);
    const cot = COT_HOAN.filter((k) => k in b.c);
    conn.prepare(`UPDATE learning_cycles SET ${cot.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`).run(...cot.map((k) => b.c[k] ?? null), cycleId);
    const sau = cycleById(cycleId);
    /* Đợt 61: Hoàn tác "KQ + bước tiếp" gỡ bước tiếp trước rồi mới tới đây. Lộ trình lại chưa có KQ = việc Chọn bước tiếp chưa từng có → rút tin "đã bỏ chọn bước tiếp" chưa đọc vừa gửi. */
    if (input.hoanTac === true && !coKetQuaThi(sau)) thuSuaXong(docViec('buoc_tiep', cycleId), p, MUC_BO_CHON, nowIso());
    /* Bản chụp mới nhất (FT đã đóng): đúng lần chụp đã ghi → trả nguyên cột; lần chụp MỚI hơn (đóng sau lần lưu) → tính lại từ kết quả vừa khôi phục,
       cùng cách `datKetQuaThiThat` (so Target trong bản chụp) — bản chụp và lộ trình không lệch nhau. */
    const bcNay = hoan.bc;
    if (coBc && bcNay && b.bc?.id === bcNay.id) {
      const bcb = b.bc;
      const cb = COT_HOAN_BC.filter((k) => k in bcb);
      conn.prepare(`UPDATE ban_chup_lo_trinh SET ${cb.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`).run(...cb.map((k) => bcb[k] ?? null), bcb.id);
    } else if (coBc && bcNay) {
      const r = conn.prepare('SELECT target, khong_cam_ket FROM ban_chup_lo_trinh WHERE id = ?').get(bcNay.id) as any;
      const d = { l: sau.thi_that_l ?? null, r: sau.thi_that_r ?? null, w: sau.thi_that_w ?? null, s: sau.thi_that_s ?? null };
      const k2 = thiThatCuaCycle({ laFt: true, target: r.target ?? null, khongCamKet: !!r.khong_cam_ket, ...d, khongThi: !!sau.thi_that_khong_thi, outcome: null, outcomeScore: null });
      conn.prepare(`UPDATE ban_chup_lo_trinh SET thi_that_ngay = ?, thi_that_l = ?, thi_that_r = ?, thi_that_w = ?, thi_that_s = ?, thi_that_ovr = ?, thi_that_khong_thi = ?,
          thi_that_nhap_boi = ?, thi_that_nhap_luc = ?, ket_luan = ?, lam_moi_luc = ? WHERE id = ?`)
        .run(sau.thi_that_ngay ?? null, d.l, d.r, d.w, d.s, k2.ovr, sau.thi_that_khong_thi ? 1 : 0, sau.thi_that_nhap_boi ?? null, sau.thi_that_nhap_luc ?? null, k2.ketLuan, nowIso(), bcNay.id);
    }
    const tom = (r: any) => (r.thi_that_khong_thi ? 'Không thi' : `L ${fmtBand(r.thi_that_l)} · R ${fmtBand(r.thi_that_r)} · W ${fmtBand(r.thi_that_w)} · S ${fmtBand(r.thi_that_s)}${r.outcome_score != null ? ` · OVR ${fmtBand(r.outcome_score)}` : ''}`   /* A-3 (N53) */);
    addJourney({
      studentId: c.student_id, cycleId, eventType: 'cycle_outcome', eventDate: demoToday(), title: 'Kết quả thi thật',
      detail: `${tom(cu)} → ${tom(sau)} · khôi phục bản trước`, refTable: 'learning_cycles', refId: cycleId, createdBy: p.userId,
    });
    const khoiPhucId = writeAudit({ actorUserId: p.userId, action: 'cycle.thi_that', entityType: 'learning_cycle', entityId: cycleId,
      before: { ...truongNk(cu), _hoan: hoan }, after: { ...truongNk(sau), _nguon: 'Khôi phục bản trước' } });
    ghiSoHocVien([c.student_id]);   // SỔ NGHĨA VỤ: như lần lưu
    dongBoViecTvvLoTrinh([cycleId]);   // BAOPH-0 (N46): gỡ / khôi phục KQ thi thật → việc TVV mở lại / đóng theo
    return { ...sau, khoiPhucId };
  });
}

// ------------------------------------------------------------------ việc nhắc "Cập nhật kết quả thi thật"
/* OV-13q: cột / câu dùng chung ở tệp lá `cotSauThi.ts` (không import gì) — buocTiep.ts dựng SQL lúc nạp module, không vướng vòng import. */
export { COT_SAU_THI, LO_TRINH_MOI_NHAT, NGAY_CO_KQ, cotSauThi, ngayCoKq } from './cotSauThi.ts';
import { COT_SAU_THI, LO_TRINH_MOI_NHAT, MUC_BO_CHON } from './cotSauThi.ts';

/**
 * Lộ trình FT chưa có kết quả thi thật đã qua ngày thi (`trangThaiSauThi` = "Đã thi · chờ kết quả") — MỘT câu cho việc GVCN / QL (`viecThiThat`),
 * góc Cần làm của TVV (OV-12f), ô Tổng quan "Đã thi · chờ kết quả" (OV-13q) và migrate `prOv13q`.
 */
export const SQL_CHO_KET_QUA_THI = `SELECT c.id, c.student_id, s.full_name AS ten, s.consultant_user_id AS tvv, ${COT_SAU_THI},
      COALESCE((SELECT class_id FROM ban_chup_lo_trinh b WHERE b.cycle_id = c.id AND b.class_id IS NOT NULL ORDER BY lan DESC LIMIT 1),
               (SELECT a.class_id FROM assessment_attempts a WHERE a.cycle_id = c.id AND a.class_id IS NOT NULL AND a.kind != 'mt0' ORDER BY a.id DESC LIMIT 1),
               (SELECT e.class_id FROM enrollments e WHERE e.student_id = c.student_id ORDER BY e.id DESC LIMIT 1)) AS class_id
    FROM learning_cycles c JOIN students s ON s.id = c.student_id LEFT JOIN report_periods ep ON ep.id = c.exam_period_id
   WHERE c.route IS NOT NULL AND c.thi_that_khong_thi = 0 AND (c.thi_that_l IS NULL OR c.thi_that_r IS NULL OR c.thi_that_w IS NULL OR c.thi_that_s IS NULL)
     /* Kết quả CŨ (chỉ Overall / kết luận chọn tay) là đã có kết quả. */
     AND c.outcome_score IS NULL AND COALESCE(c.outcome, 'unknown') = 'unknown'
     /* TD4: tập cha của "đã thi" — ngày thi (trangThaiSauThi) ≥ cận dưới này; lọc JS giữ nguyên. TD7: đứng TRƯỚC các điều kiện có câu con — SQLite xét
        nó ngay trên dòng lộ trình. LT-SV: chỉ tuần / tháng không còn là ngày thi (lọc JS bỏ lộ trình có dự kiến mà chưa ngày). */
     AND COALESCE(c.thi_that_ngay, c.exam_date, c.ended_at) < ?
     AND ${LO_TRINH_MOI_NHAT}
     /* Đóng vì CHUYỂN LỚP (đóng-mở): HV không đi thi — không nhắc. */
     AND NOT EXISTS (SELECT 1 FROM ban_chup_lo_trinh b WHERE b.cycle_id = c.id AND b.ly_do = 'chuyen_lop' AND b.lan = (SELECT MAX(lan) FROM ban_chup_lo_trinh WHERE cycle_id = c.id))`;
/** TD7: nhớ trong request GET — Công việc, Học viên & Lớp, Tổng quan gọi 2–5 lần mỗi request (cả hệ thống, kết quả như nhau). Người gọi không sửa kết quả. */
export function loTrinhChoKetQuaThi(today: string): { c: any; s: TrangThaiSauThi }[] {
  return nho(`cho-kq-thi:${today}`, () => {
    /* TURSO-1211: câu đi chỉ mục ngày thi (`idx_cycle_cho_kq_ngay`) — xếp lại theo (em, lộ trình) như thứ tự cũ (`idx_cycle_cho_kq`), JSON không đổi. */
    const ds = (db().prepare(SQL_CHO_KET_QUA_THI).all(today) as any[]).sort((a, b) => a.student_id - b.student_id || a.id - b.id);
    return ds.map((c) => ({ c, s: trangThaiSauThi(c, today) })).filter((x) => x.s.giaiDoan === 'da_thi_cho_kq');
  });
}
/** "Đã thi T7 10/10 · hạn 17/10 · đã gia hạn" — dòng phụ việc Công việc (OV-13q). */
export const chuDaThi = (s: TrangThaiSauThi, today: string): string =>
  [s.ngayThi ? `Đã thi ${ngay(s.ngayThi, today)}` : null, s.han ? `hạn ${ngay(s.han, today)}` : null, s.daGiaHan ? 'đã gia hạn' : null].filter(Boolean).join(' · ');

/**
 * Một dòng việc cho mỗi lộ trình FT chưa có kết quả thi thật (chưa đủ 4 kỹ năng, không "Không thi") mà đã qua ngày thi (OV-13q: từ HÔM SAU ngày thi).
 * SV-TVV-VIEC (21/10-TVV): người giữ = TVV của em, em chưa có TVV → Quản lý chi nhánh (`chuViecTvv`); GVCN không còn việc này; KHÔNG hạn
 * (không quá hạn, không chuông). Hết việc khi lưu đủ 4 kỹ năng hoặc "Không thi". Một câu cho cả tập + một câu lớp + một câu TVV (không N+1).
 */
export function viecThiThat(p: Principal, f: { today: string; tatCa: boolean; branchId: number | null }): any[] {
  if (!coTheGiuViecTvv(p) && !giaoChoNguoi(p.userId, 'thi_that').length) return [];   // LPB-1: việc giao cho tôi
  const moc = loTrinhChoKetQuaThi(f.today);
  if (!moc.length) return [];
  const lop = lopDayDu();
  const giu = nguoiGiuTvv(p, f.today);
  const out: any[] = [];
  for (const { c, s } of moc) {
    const l = c.class_id ? lop.get(c.class_id) : null;
    if (f.branchId && l && l.branch_id !== f.branchId) continue;
    /* LPB-1 (N73 ⑤): việc đã giao rời dòng TVV / Head; hạn đặt tay (việc không hạn → có hạn). */
    const chu = chuKhung(p, f.tatCa, 'thi_that', c.id, giu(l?.branch_id ?? null, c.tvv ?? null, f.tatCa, c.student_id));
    if (!chu) continue;
    const ke = examPlanOf({ exam_period_id: null, exam_month: c.exam_month, exam_date: c.exam_date, ...(c.exam_week ? { exam_period_id: 1, exam_week_code: tuanLich(c.exam_week), exam_week_start: c.exam_week } : {}) });
    const thi = ke.confidence === 'none' ? null : ke.label;
    /* Tuyến quá hạn PR-B (spec 5.2): hạn 14 ngày tính cả ngày thi; hạn đặt tay (gia hạn N119 / khung giao việc) thắng. */
    const han = hanKqThiThat(s.ngayThi, chu.han);
    out.push({
      key: `thi_that:${c.id}`, group: 'thi_that', urgency: 'normal', cycleId: c.id, daGiaHan: false,
      studentId: c.student_id, studentName: c.ten, classId: c.class_id ?? null, classCode: l?.code ?? null,
      attemptId: null, attemptNo: null, caseId: null, level: null, contextLabel: chuDaThi(s, f.today), count: null,
      reason: [c.ten, l?.code ?? O_TRONG, thi ? `thi ${thi}` : null].filter(Boolean).join(' · '), tieuDe: 'Cập nhật kết quả thi thật', actionLabel: 'Nhập KQ thi',
      href: duongHoSoHocVien(c.student_id, { loTrinh: c.id, viec: 'thi-that' }), ownerId: chu.ownerId, owner: null, mine: chu.mine,
      due: han, statusLabel: han ? `hạn ${ngayNgan(han)}` : 'Không tính hạn',
      ...(han ? { urgency: han < f.today ? 'overdue' : han === f.today ? 'today' : 'normal' } : {}),
      ...(chu.giaoBoi ? { giaoBoi: chu.giaoBoi } : {}), khungViec: { loai: 'thi_that', id: c.id },
      ...(khongTvvDong(chu, c.tvv) ? { khongTvv: khongTvvDong(chu, c.tvv)! } : {}),   // VAI-1 XM-2
    });
  }
  return out;
}

// ------------------------------------------------------------------ OV-13q: hạn sau thi + Gia hạn
/**
 * PR-06 (B2-01 — "cùng số liệu cùng nguồn, cùng hàm tính"): hạn Chọn bước tiếp ĐANG ÁP DỤNG = hạn đặt tay ở Công việc (khung `viec_buoc_tiep.han_chon`: "Sửa hạn",
 * duyệt đề nghị hạn) nếu có, không thì hạn luật (`trangThaiSauThi`: ngày thi + 7, gia hạn, ngày có KQ + 7). MỘT hàm cho việc Công việc, panel Bước tiếp, hồ sơ, panel
 * một em, bảng lớp, HV của tôi. Đọc `giaoKhung` (một câu mỗi request, chung với Công việc) — chỉ khi lộ trình đang chờ bước tiếp.
 */
export function sauThiHieuLuc(c: DongSauThi & { id: number }, today: string): TrangThaiSauThi {
  const st = trangThaiSauThi(c, today);
  const dat = st.giaiDoan === 'cho_buoc_tiep' ? giaoCua('buoc_tiep', c.id)?.han ?? null : null;
  const x = dat && dat !== st.han ? { ...st, han: dat, daGiaHan: false, quaHan: today > dat } : st;
  return x.han === today && !x.quaHan && daQuaHan(today, gioHan('buoc_tiep', c.id, today), today, gioNay()) ? { ...x, quaHan: true } : x;   // N326: quá giờ hạn hôm nay = quá hạn
}
/** Trạng thái sau thi của MỘT lộ trình (hồ sơ, panel một em, trả lời API gia hạn) — cùng cột, cùng hàm với danh sách. */
const dongSauThi = (cycleId: number): any =>
  db().prepare(`SELECT c.id, c.student_id, s.status AS em_status, s.archived_at AS em_archived, ${COT_SAU_THI} FROM learning_cycles c JOIN students s ON s.id = c.student_id LEFT JOIN report_periods ep ON ep.id = c.exam_period_id WHERE c.id = ?`).get(cycleId);   // N224: trạng thái em cho quyền Gia hạn (cùng câu)
export function sauThiCuaLoTrinh(cycleId: number, today = demoToday()): (TrangThaiSauThi & { cycleId: number }) | null {
  const c = dongSauThi(cycleId);
  return c ? { ...sauThiHieuLuc(c, today), cycleId } : null;
}

/** GET /cycles/:id/han-sau-thi — panel Kết quả thi thật: giai đoạn + hạn + nút Gia hạn. Ai xem được hồ sơ em thì đọc được. */
export function docHanSauThi(p: Principal, cycleId: number) {
  const c = cycleById(cycleId);
  if (!c || !can(p, PERMISSIONS.STUDENT_VIEW, { studentId: c.student_id })) throw notFound('Không tìm thấy lộ trình');
  const dong = dongSauThi(cycleId);
  const st = { ...sauThiHieuLuc(dong, demoToday()), cycleId };
  return { ...st, gio: gioHan('buoc_tiep', cycleId, st.han), coTheGiaHan: coTheGiaHanSauThi(p, dong, st.giaiDoan) };
}

/**
 * PUT /cycles/:id/han-sau-thi { han, lyDo? } — Gia hạn (nhiều lần được, đếm `han_sau_thi_so_lan`) · `han: null` = Bỏ gia hạn (về hạn gốc).
 * Không chặn việc nào: hạn mới chỉ đổi chữ hạn / quá hạn. Hạn mới trước hôm nay hoặc không sau hạn gốc → 400 nói lý do.
 * Đợt 37c: có đổi thì trả `dao`; gửi lại `{ hoanTac: dao }` = Hoàn tác lần đó (cùng quyền gia hạn), trả đủ hạn, giờ, lý do, số lần, hạn đặt tay, lịch sử.
 */
export function datHanSauThi(p: Principal, cycleId: number, input: { han?: unknown; lyDo?: unknown; gio?: unknown; gioCu?: unknown; hoanTac?: unknown }) {
  const c = cycleById(cycleId);
  if (!c || !can(p, PERMISSIONS.STUDENT_VIEW, { studentId: c.student_id })) throw notFound('Không tìm thấy lộ trình');   // PR-27 A8: phạm vi (xem em, như `docHanSauThi`) trước giai đoạn
  const homNay = demoToday();
  const dong = dongSauThi(cycleId);
  const st = trangThaiSauThi(dong, homNay);
  if (st.giaiDoan !== 'cho_buoc_tiep') throw badRequest('Chỉ gia hạn Chọn bước tiếp (đã có kết quả, chưa chọn) — nhập kết quả thi thật không tính hạn.');
  if (!coTheGiaHanSauThi(p, dong, st.giaiDoan)) throw forbidden('Đã có kết quả — chỉ TVV / CX / Lead TVV, Head, GĐCN hoặc Quản trị gia hạn được.');
  if (input.hoanTac !== undefined) return hoanTacHanSauThi(p, c, input.hoanTac);
  const vao = input.han === null || input.han === undefined || input.han === '' ? null : docNgayNhap(input.han, homNay, canNamGan(homNay));
  if (vao && !vao.iso) throw loi(400, 'Hạn mới: {x}', { x: vao.loi ?? 'không hợp lệ' });   // rà #436: ngày không có thật (31/09) → 400
  const han = vao?.iso ?? null;
  const lyDo = han ? chuTuDo(input.lyDo, 'Lý do', 500) : null;
  if (han) {
    if (han < homNay) throw badRequest('Hạn mới không được trước hôm nay.');
    const goc = trangThaiSauThi({ ...dong, han_sau_thi: null }, homNay).han;   // hạn khi không gia hạn (Bước tiếp: gồm ngày có kết quả)
    if (goc && han <= goc) throw loi(400, 'Hạn mới phải sau hạn gốc {ngay}.', { ngay: ngay(goc, homNay) });
  }
  const cu = c.han_sau_thi ?? null;
  /* PR-06 (B2-01): MỘT hạn hiệu lực — gia hạn ở đây là lần sửa mới nhất, nên bỏ hạn đặt tay của việc (khung "Sửa hạn" ở Công việc thắng hạn luật, `sauThiHieuLuc`). */
  const hanDat = giaoCua('buoc_tiep', cycleId)?.han ?? null;
  /* N326: giờ đi theo hạn hiệu lực của việc Chọn bước tiếp; Bỏ gia hạn = bỏ luôn giờ. */
  const { gio, gioCu } = gioMoiCua('buoc_tiep', cycleId, han ? input : { gioCu: input.gioCu, gio: null }, hanDat ?? st.han, han ?? st.hanGoc);
  if (han === cu && !hanDat && gio === gioCu) return { ...st, cycleId, gio };
  const ghi = () => {
    db().prepare(`UPDATE learning_cycles SET han_sau_thi = ?, han_sau_thi_boi = ?, han_sau_thi_luc = ?, han_sau_thi_ly_do = ?,
        han_sau_thi_so_lan = han_sau_thi_so_lan + ? WHERE id = ?`).run(han, p.userId, nowIso(), lyDo, han ? 1 : 0, cycleId);
    if (hanDat) {   // lịch sử hạn của việc (panel Công việc) ghi lần đổi này như "Sửa hạn"
      db().prepare(`UPDATE ${BANG_KHUNG.buoc_tiep} SET han_chon = NULL WHERE id = ? AND trang_thai = 'mo'`).run(cycleId);
      db().prepare('INSERT INTO viec_han_lan (loai, viec_id, han_cu, han_moi, mac_dinh, boi, luc, gio_cu, gio_moi) VALUES (?,?,?,?,?,?,?,?,?)')
        .run('buoc_tiep', cycleId, hanDat, han ?? st.hanGoc ?? '', han ? 0 : 1, p.userId, nowIso(), gioCu, gio);
    }
    datGioHan('buoc_tiep', cycleId, han, gio, p.userId);
    addJourney({
      studentId: c.student_id, cycleId, eventType: 'han_sau_thi', eventDate: homNay, title: han ? 'Gia hạn sau thi' : 'Bỏ gia hạn sau thi',
      detail: [`${cu ? ngay(cu, homNay) : `hạn gốc ${st.hanGoc ? ngay(st.hanGoc, homNay) : O_TRONG}`} → ${han ? `${ngay(han, homNay)}${gio ? ` ${gio}` : ''}` : 'hạn gốc'}`, lyDo].filter(Boolean).join(' · '),
      refTable: 'learning_cycles', refId: cycleId, createdBy: p.userId, dedupKey: `han_sau_thi:${cycleId}:${nowIso()}`,
    });
    writeAudit({ actorUserId: p.userId, action: 'cycle.han_sau_thi', entityType: 'learning_cycle', entityId: cycleId,
      before: { hanSauThi: cu, ...(hanDat ? { hanDat } : {}) }, after: { hanSauThi: han, lyDo } });
  };
  const dao = tx(() => luuGhiDao(db(), { loai: LOAI_DAO_HAN, bang: 'learning_cycles', id: cycleId, nguoi: p.userId, ghi: chupKhac(db(), dongHan(cycleId), ghi).g }));
  const moi = sauThiCuaLoTrinh(cycleId, homNay);
  return moi && { ...moi, gio, dao };
}

const LOAI_DAO_HAN = 'cycle.han_sau_thi';
/** Năm nhóm dòng mà một lần Gia hạn / Bỏ gia hạn chạm tới. */
const dongHan = (id: number): DongChup[] => [
  { bang: 'learning_cycles', dk: 'id = ?', args: [id], k: 'sua' }, { bang: BANG_KHUNG.buoc_tiep, dk: 'id = ?', args: [id], k: 'sua' },
  { bang: 'viec_han_gio', dk: `loai = 'buoc_tiep' AND ref_id = ?`, args: [id], k: 'ca' }, { bang: 'viec_han_lan', dk: `loai = 'buoc_tiep' AND viec_id = ?`, args: [id], k: 'ca' },
  { bang: 'journey_events', dk: 'cycle_id = ?', args: [id], k: 'ca' }];

/** Quyền + giai đoạn đã kiểm ở `datHanSauThi`. Có người gia hạn tiếp, hay Sửa hạn của việc ở Công việc sau đó → 409, không đè. */
function hoanTacHanSauThi(p: Principal, c: any, dao: unknown) {
  tx(() => {
    const g = db().prepare('SELECT * FROM ghi_dao WHERE id = ? AND loai = ? AND bang = ? AND doi_tuong_id = ?').get(Number(dao), LOAI_DAO_HAN, 'learning_cycles', c.id) as BanGhiDao | undefined;
    if (!g) throw notFound('Không còn bản ghi để hoàn tác.');
    if (db().prepare(`SELECT 1 FROM viec_han_lan WHERE loai = 'buoc_tiep' AND viec_id = ? AND luc > ?`).get(c.id, g.luc)) throw conflict('Hạn vừa được người khác sửa — mở lại việc để xem hạn mới.');
    daoLai(db(), g, p.userId);
    const sau = cycleById(c.id);
    writeAudit({ actorUserId: p.userId, action: 'cycle.han_sau_thi', entityType: 'learning_cycle', entityId: c.id,
      before: { hanSauThi: c.han_sau_thi ?? null }, after: { hanSauThi: sau.han_sau_thi ?? null, lyDo: sau.han_sau_thi_ly_do ?? null, _hoan: true } });
  });
  const st = sauThiCuaLoTrinh(c.id);
  return st && { ...st, gio: gioHan('buoc_tiep', c.id, st.han) };
}

/**
 * OV-14b: nhãn "Đã thi · chờ kết quả" / "chờ bước tiếp" cho cả lô em (bảng lớp QL / GV, hồ sơ lớp FT) — cùng lọc + cùng hàm với `sauThiCuaEm`, không nút.
 */
export type NhanSauThiEm = Pick<TrangThaiSauThi, 'giaiDoan' | 'han' | 'quaHan' | 'daGiaHan'>;
export function sauThiTheoEm(ids: number[], today = demoToday()): Map<number, NhanSauThiEm> {
  const out = new Map<number, NhanSauThiEm>();
  theoLoJson(ids, (json) => {
    for (const c of db().prepare(`SELECT c.id, c.student_id, ${COT_SAU_THI} FROM learning_cycles c JOIN students s ON s.id = c.student_id LEFT JOIN report_periods ep ON ep.id = c.exam_period_id
       WHERE c.student_id IN (${DS_JSON}) AND c.route IS NOT NULL AND ${LO_TRINH_MOI_NHAT}`).all(json) as any[]) {
      const st = sauThiHieuLuc(c, today);
      if (st.giaiDoan === 'da_thi_cho_kq' || st.giaiDoan === 'cho_buoc_tiep') out.set(c.student_id, { giaiDoan: st.giaiDoan, han: st.han, quaHan: st.quaHan, daGiaHan: st.daGiaHan });
    }
  });
  return out;
}

export type SauThiEm = TrangThaiSauThi & { cycleId: number; coTheNhap: boolean; coTheChon: boolean; coTheGiaHan: boolean };
/**
 * Lộ trình FT MỚI NHẤT của em đang "Đã thi · chờ kết quả" / "Đã xong · chờ bước tiếp" + nút người xem bấm được — panel một em (Học viên & Lớp) và đầu hồ sơ.
 * Em Kết thúc học ở Lưu trữ / lộ trình khác giai đoạn → null (cùng lọc với việc Công việc, `LO_TRINH_MOI_NHAT`); em Tạm dừng vẫn có (N224: chọn được như em đang học).
 */
export function sauThiCuaEm(p: Principal, studentId: number, today = demoToday()): SauThiEm | null {
  const c = db().prepare(`SELECT c.id, c.student_id, s.status AS em_status, s.archived_at AS em_archived, ${COT_SAU_THI} FROM learning_cycles c JOIN students s ON s.id = c.student_id LEFT JOIN report_periods ep ON ep.id = c.exam_period_id
     WHERE c.student_id = ? AND c.route IS NOT NULL AND ${LO_TRINH_MOI_NHAT}`).get(studentId) as any;
  if (!c) return null;
  const st = sauThiHieuLuc(c, today);
  if (st.giaiDoan !== 'da_thi_cho_kq' && st.giaiDoan !== 'cho_buoc_tiep') return null;
  /* Nút của LUỒNG VIỆC = người nhận việc (GVCN lớp cuối, QL, QT, TVV); CX / Admin chỉ xem (CX vẫn nhập được ở ⋯ hồ sơ như OV-8b). */
  const coTheGiaHan = coTheGiaHanSauThi(p, c, st.giaiDoan);
  const nguoiNhan = coQuyenBuocTiep(p, studentId) || laGvcnLopCuoi(p, c.id);
  return { ...st, cycleId: c.id, coTheNhap: st.giaiDoan === 'da_thi_cho_kq' && nguoiNhan && coTheNhapThiThat(p, c), coTheChon: st.giaiDoan === 'cho_buoc_tiep' && coQuyenBuocTiepEm(p, studentId, !!c.em_archived), coTheGiaHan };   // N224 ②: em Lưu trữ vẫn Chọn bước tiếp (cùng `chonDuoc`)
}
