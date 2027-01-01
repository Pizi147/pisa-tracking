import { fmtBand, ngayNgan } from '../../../shared/domain/display.ts';   // N268 ⑤
import { O_CHO_TU_SQL, capNhatConOCho } from '../fasttrack/conOCho.ts';
import { CHO_BAN_GIAO_SQL, datLaiHanKhiChuyenLop, giuVaTha, goChuongNhanCu, kyMoiKhiDoiLop } from '../cases/hanChuyenLop.ts';
import { ghiSoHocVien } from '../phanTich/soNghiaVu.ts';
import { THAM_SO_TOI_DA, chenNhieuDong, db, theoLo, tx } from '../db.ts';
import { O_TRONG,
  CO_DIEM_SQL, PERMISSIONS, docBaiTest, khongCoTest, ROUTE_KHAC, coMt0, finalRoiMt0, khacGoiY, mocLoTrinh, xepLopDich, cungThangTarget, dongKhiChuyen, roundToHalf, ghepMucTieu, huongMotEm, kiemDongChuyenTiep, luatDoiLop, targetLenFt, tuanChonDuoc, tuanHocTai, tuanKhoa, tuanLich, tuanXemTruoc,
  type HuongLenh, type LoaiLop, type LuatDoiLop, type MucTieuLenh, type ProgrammeCode, tenRoute, TEN_LO_TRINH_TOI_DA
} from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { badRequest, chuTuDo, forbidden, notFound, nowIso } from '../util.ts';
import { LOI_LENH_HEAD, datKckKhiChuyen, duocChuyenLop, khoaLenhNguoiKhac } from './quyenChuyenLop.ts';
import { ganChuCaseThieu, nguoiNhanTheoLop } from '../cases/owner.ts';
import { sauDoiChiNhanhEm } from '../worklist/giaoViec.ts';
import { xetLaiHen } from '../worklist/viecHen.ts';
import { daBietSapNhan, henDaBao, nguoiVaoLop } from '../worklist/nguoiNhan.ts';
import { seGiaoChuyenLop } from './lienPhongBan.ts';
import { can, require_, type Principal } from '../permissions.ts';
import { addJourney, notifyLo, writeAudit, writeAuditLo } from '../platform/audit.ts';
import { closeCasesBySystem, closeCasesOnProgrammeSwitch, dongPhoiHopLoTrinh, programmeOfCase } from '../cases/systemClose.ts';
import { boQuyetDinhNghi } from './lenhChuyen.ts';
import { taoMtMacDinh, taoMtMacDinhLo } from '../fasttrack/mtMacDinh.ts';
import { baoTrongLo, gonLoTrinh } from '../worklist/tuyenLe.ts';
import { classProgressMany, mocKetKhoa } from './schedule.ts';
import { isRatioClass, programmeByCode, taoBaiThuongMacDinh, theoLopMoiKhiChuyen } from '../normal/regular.ts';
import { cuoiKhoaTheoHocVien, sauChuyenCuoiKhoa } from '../normal/cuoiKhoa.ts';
import { ensurePeriod, mondayOf } from '../platform/week.ts';
import { chotHanXuLy, nhacNhoTheoLoTrinh, trangThaiYThuc } from '../yThuc/trangThai.ts';
import { rutBaoPhRoiLop } from '../yThuc/phoiHop.ts';
import { khoangTamDung } from '../students/tamDung.ts';
import { dongViecLuuTru } from '../students/dongLuuTru.ts';
import { TUAN_LUOT_SQL, doiMt0KhiVeThuong, huyKhiVeThuong, huyLuotChuaDiem, keHoachVeThuong, noiMt0VaoFt, tuanFinalCuaKhoa, tuanMt0May } from '../fasttrack/mt0.ts';
import { ghiBanChup } from '../loTrinh/banChup.ts';
import { evaluateAttempt } from '../fasttrack/scoring.ts';
import { mocQuyetDinh } from './mocChuyen.ts';

/**
 * LUẬT LỘ TRÌNH — MỘT CHỖ (PR-LT, §3.9) dùng chung cho Chuyển lớp một em (`students.ts`) và
 * Chuyển tiếp lớp cả lớp (`transition.ts`). `luatDoiLop` (shared/domain/lenLop.ts) trả lời
 * "đóng/mở khoá thế nào, Case đi đâu"; các hàm ở đây THI HÀNH câu trả lời đó trên database.
 */

// ---------------------------------------------------------------- lớp hiện tại + quyền (Q3)

/** Enrollment `active` hiện tại của em, kèm thông tin lớp — dùng cho mọi luồng chuyển lớp. */
export function lopHienTaiCua(studentId: number): any {
  return db()
    .prepare(
      `SELECT e.*, c.code, c.programme_code, c.is_fast_track, c.route, c.branch_id, c.moc_lap, c.bai_test, c.status AS class_status,
              b.name AS branch_name
         FROM enrollments e JOIN classes c ON c.id = e.class_id JOIN branches b ON b.id = c.branch_id
        WHERE e.student_id = ? AND e.status = 'active' ORDER BY e.id DESC LIMIT 1`,
    )
    .get(studentId) as any;
}

/** Q3: quyền kiểm Ở LỚP NGUỒN — GVCN lớp đó (hoặc QL phạm vi lớp đó), KHÔNG đòi quyền ở lớp chuyển đến. */
export function coTheChuyenLop(p: Principal, sid: number): { enr: any } | null {
  const enr = lopHienTaiCua(sid);
  if (!enr) return null;
  if (!duocChuyenLop(p, enr.class_id)) return null;   // PR-CT (Q30-1): chỉ người ra lệnh (Head / CX / Admin chi nhánh — N143), GVCN chỉ đề xuất
  return { enr };
}

/** Lớp chuyển đến hợp lệ: tồn tại, `status='active'`, khác lớp nguồn. Không kiểm quyền ở đây (Q3). */
export function lopDichHopLe(toClassId: number, lopNguonId: number): any | null {
  const lop = db().prepare('SELECT * FROM classes WHERE id = ?').get(toClassId) as any;
  if (!lop || lop.status !== 'active' || lop.id === lopNguonId) return null;
  return lop;
}

// ---------------------------------------------------------------- hướng Chuyển lớp một em (PR-CL B1)

type EnrNguon = { class_id: number; is_fast_track: any; programme_code: string | null };

/**
 * Chuyển lớp MỘT em — bối cảnh Cuối khoá hay giữa khoá. Lớp FT: không bao giờ. Q4 (chủ SP 29/10): từ thứ Hai tuần TRƯỚC Final (lúc mở việc Chốt lộ
 * trình, `mocLoTrinh.nhacTu`) tới hết tuần Final, Quản lý CHỌN "theo luồng chuyển tiếp lộ trình" (Test đi kèm: Lên FT có MT0 tuần Final, Xét lại, hạn bàn
 * giao Cuối khoá) hay chuyển giữa khoá — mặc định có (`theo` bỏ trống). Đã hết khoá: luôn Cuối khoá; trước cửa sổ: luôn giữa khoá (như cũ).
 */
export function boiCanhMotEm(enr: EnrNguon, homNay = demoToday(), theo?: boolean | null): { tuCuoiKhoa: boolean; coTheChon: boolean } {
  if (enr.is_fast_track) return { tuCuoiKhoa: false, coTheChon: false };
  const pr = classProgressMany([enr.class_id]).get(enr.class_id);
  const moc = mocKetKhoa(pr, homNay);
  const thu2 = mondayOf(homNay);
  /* Tuần Final thường là tuần cuối khoá (đã "hết khoá") — vẫn cho chọn tới hết tuần Final (chủ SP: "tuần 9 + 10"); sau đó ép Cuối khoá như cũ. */
  if (!pr?.finalWeekStart || pr.phase === 'finished' || thu2 > mondayOf(pr.finalWeekStart)) return { tuCuoiKhoa: moc.tuCuoiKhoa, coTheChon: false };
  if (thu2 < mocLoTrinh(pr.finalWeekStart).nhacTu) return { tuCuoiKhoa: moc.tuCuoiKhoa, coTheChon: false };
  return { tuCuoiKhoa: theo ?? true, coTheChon: true };
}
/** Lớp thường đã tới Cuối khoá — cùng mốc `tuCuoiKhoa` của `raLenh` / Chuyển tiếp lớp; Chuyển lớp một em theo `boiCanhMotEm` (Q4). */
export function tuCuoiKhoaCua(enr: EnrNguon, homNay = demoToday(), theo?: boolean | null): boolean {
  return boiCanhMotEm(enr, homNay, theo).tuCuoiKhoa;
}

/**
 * PR-CL (B1, D4): bối cảnh + hướng của Chuyển lớp MỘT em — gọi ở `/transfer`, duyệt Đề xuất chuyển lớp, xem trước. Lớp thường đã tới Cuối khoá đi
 * đúng luật Cuối khoá (Lên FT có MT0, Học lại mở khoá mới); lớp chuyển đến sai bậc thì `raLenh` báo "chương trình kế tiếp".
 */
export function huongChuyenMotEm(
  enr: EnrNguon, dich: { is_fast_track: any; programme_code: string | null } | null, homNay = demoToday(), tuCuoiKhoa = tuCuoiKhoaCua(enr, homNay),
): { boiCanh: 'cuoi-khoa' | 'giua-khoa'; huong: HuongLenh } {
  return {
    boiCanh: tuCuoiKhoa ? 'cuoi-khoa' : 'giua-khoa',
    huong: huongMotEm({ ft: !!enr.is_fast_track, ma: enr.programme_code }, dich && { ft: !!dich.is_fast_track, ma: dich.programme_code }, tuCuoiKhoa),
  };
}

// ---------------------------------------------------------------- GET /chuyen-lop/lop-dich (Q3)

/**
 * Lớp chuyển đến cho ô gõ tên lớp — MỌI chi nhánh. PR-CL (B2): chỉ lớp hợp lệ — nguồn lớp thường đã tới Cuối khoá chỉ còn lớp FT, cùng chương trình,
 * chương trình kế tiếp (vị từ `kiemDongChuyenTiep` của `raLenh`); giữa khoá / nguồn FT: mọi lớp đang hoạt động. Sĩ số chỉ cho người ra quyết định
 * (`class.edit` ở lớp em đang học) — GVCN đề xuất không thấy số học viên lớp khác.
 */
export function lopDichChoChuyen(p: Principal, sid: number, theo?: boolean | null, /** N36: form Đề xuất (GVCN không gọi được xem trước) cần bậc cho ô Reset bậc. */ bac = false) {
  const enr = lopHienTaiCua(sid);
  if (!enr) throw badRequest('Học viên không đang học lớp nào.');
  /* PR-CT: danh sách lớp là dữ liệu chỉ đọc, không lộ học viên — GVCN cần nó để chọn "Lớp chuyển đến" khi Đề xuất chuyển lớp. Ra lệnh vẫn chỉ Quản lý (`raLenh`). */
  const ra = duocChuyenLop(p, enr.class_id);   // N143: Admin chi nhánh không có `student.edit` nhưng ra lệnh được
  if (!ra) require_(p, PERMISSIONS.STUDENT_EDIT, { classId: enr.class_id }, 'Bạn không có quyền xem lớp chuyển đến của học viên này.');
  const ds = danhSachLopDich(enr.class_id, ra);
  const { tuCuoiKhoa, coTheChon } = boiCanhMotEm(enr, demoToday(), theo);
  const maTu = (enr.programme_code ?? null) as ProgrammeCode | null;
  const lop = !tuCuoiKhoa ? ds.lop : ds.lop.filter((c) => !kiemDongChuyenTiep({
    huong: huongMotEm({ ft: false, ma: maTu }, c, true) as 'len_lop' | 'hoc_lai' | 'fast_track', toClassId: c.id, toClass: { ma: c.ma, ft: c.ft }, mucTieu: 5,
  }, { maTu }));
  /* N36: +3 câu, chỉ khi form Đề xuất hỏi (`bac`) và em đang ở lớp thường. */
  const bacYThuc = bac && !enr.is_fast_track && !enr.route ? trangThaiYThuc([sid]).get(sid)?.bac ?? 0 : 0;
  /* #8 (G4-05): cùng chi nhánh, cùng loại lên đầu ô gõ tên lớp. */
  const xep = xepLopDich(lop, { chiNhanhId: enr.branch_id, ft: !!enr.is_fast_track, route: enr.route ?? null, ma: maTu });
  return { ...ds, lop: xep, nguon: { ft: !!enr.is_fast_track, tuCuoiKhoa, coTheChon, ma: maTu, bacYThuc } };
}

/** Lớp ĐANG hoạt động để chọn làm lớp chuyển đến (trừ lớp `boQuaLopId`) + chi nhánh — dùng chung Chuyển lớp và Học lại sang lớp mới (PR-LUI-b). */
export function danhSachLopDich(boQuaLopId: number, demHocVien = false) {
  const conn = db();
  const branches = conn.prepare(`SELECT id, name FROM branches WHERE status = 'active' ORDER BY name`).all() as any[];
  const lopRows = conn
    .prepare(
      `SELECT c.id, c.code, c.branch_id, b.code AS branch_code, c.programme_code, c.is_fast_track, c.route,
              (SELECT u.full_name FROM teacher_assignments ta JOIN users u ON u.id = ta.user_id
                WHERE ta.class_id = c.id AND ta.is_core = 1 AND ta.status = 'active' ORDER BY ta.id LIMIT 1) AS gvcn
         FROM classes c JOIN branches b ON b.id = c.branch_id WHERE c.status = 'active' AND c.id != ?1
        ORDER BY c.branch_id = (SELECT branch_id FROM classes WHERE id = ?1) DESC, c.code`,   // chủ SP 07/12: cùng chi nhánh lớp cũ trước, chi nhánh khác sau (mọi nơi dùng)
    )
    .all(boQuaLopId) as any[];
  const tienDo = classProgressMany(lopRows.map((r) => r.id));
  /* Chỉ Quản lý (Học lại, Chuyển lớp) thấy sĩ số; GVCN chọn lớp chuyển đến không được thấy số học viên lớp khác. */
  const siSo = new Map<number, number>();
  if (demHocVien) for (const r of conn.prepare(`SELECT class_id, COUNT(*) n FROM enrollments WHERE status = 'active' GROUP BY class_id`).all() as any[]) siSo.set(r.class_id, r.n);
  return {
    chiNhanh: branches.map((b) => ({ id: b.id, name: b.name })),
    lop: lopRows.map((r) => {
      const pr = tienDo.get(r.id);
      return {
        id: r.id, code: r.code, chiNhanhId: r.branch_id, branchCode: r.branch_code as string, ma: (r.programme_code ?? null) as ProgrammeCode | null,
        ft: !!r.is_fast_track, route: (r.route ?? null) as string | null,
        tenChuongTrinh: r.programme_code ? (programmeByCode(r.programme_code)?.name ?? null) : null,
        tuan: pr?.currentWeek && pr.totalWeeks && pr.currentWeek >= 1 ? tuanKhoa(pr.currentWeek, pr.totalWeeks) : null,
        tuanCuoi: !!pr?.currentWeek && !!pr.totalWeeks && pr.currentWeek >= pr.totalWeeks,   // Đợt 9: panel Chuyển lớp nhắc "Lớp ở tuần cuối", không chặn
        gvcn: r.gvcn ?? null,
        ...(demHocVien ? { siSo: siSo.get(r.id) ?? 0 } : {}),
      };
    }),
  };
}

// ---------------------------------------------------------------- người nhận Case gợi ý (Q14)

/** Mỗi Case đang mở → người gợi ý nhận ở lớp chuyển đến: GV đúng môn → GVCN lớp chuyển đến → giữ người cũ (null). Cùng luật tạo Case (`nguoiNhanTheoLop`: còn vai ở chi nhánh lớp, Writing chung N208).
 *  43b: chủ (`owner_user_id`) còn dạy môn đó ở lớp chuyển đến → chính chủ (K8, cùng `doiChuTheoLopMoi`), không phải GV đầu tiên của môn. */
export function nguoiNhanGoiY(caseRows: readonly { id: number; category: string | null; owner_user_id: number | null }[], toClassId: number): Map<number, { id: number; ten: string } | null> {
  if (!caseRows.length) return new Map();
  const nhan = nguoiNhanTheoLop(toClassId);
  return new Map(caseRows.map((c) => [c.id, nhan(c.category, c.owner_user_id) as { id: number; ten: string } | null]));
}

// ---------------------------------------------------------------- thông báo nơi nhận (Q21)

/**
 * N329 (chủ SP 22/12): HV vào lớp → mọi GV đang dạy lớp đến + Head gán đúng chi nhánh lớp đến, mỗi người một tin, trừ người bấm. GVCN (`is_core`) là việc cho mình
 * (chuông + đẩy), còn lại để biết (chỉ chuông). `chiGvcn`: nhiều HV vào một lớp trong một lần thi hành → người "để biết" nhận MỘT tin chung (`baoDaNhan`).
 */
export function thongBaoChuyenVao(i: {
  sid: number; tenHocVien: string; enrollmentMoiId: number; actorUserId: number | null;
  tuMa: string; tuChiNhanh: string; lyDo: string | null; chiGvcn?: boolean; /** N559: vào lớp để học lộ trình mới (`gonLoTrinh`). */ ltm?: string | null;
  denLop: { id: number; code: string; branchId: number };
}) {
  if (henDaBao()?.lop === i.denLop.id) return;   // N543: đã báo lúc lưu hẹn
  const nhan = nguoiVaoLop(i.denLop.id, i.denLop.branchId);
  /* K5-18 (PR-YT4): GVCN mới biết ngay em mang theo việc Ý thức (hạn đặt lại từ ngày chuyển — M-08). */
  const yt = trangThaiYThuc([i.sid]).get(i.sid);
  const soYt = yt?.soBatBuoc ?? 0;   // LG-11: chỉ vi phạm bắt buộc xử lý
  const body = `Từ ${i.tuMa} (${i.tuChiNhanh})${i.lyDo ? ` · ${i.lyDo}` : ''}${i.ltm ? ` · ${i.ltm}` : ''}${soYt > 0 ? ` · đang có ${soYt} vi phạm cần xử lý` : ''}`;
  notifyLo([...nhan].filter(([u, gvcn]) => u !== i.actorUserId && !daBietSapNhan(i.sid, u) && (gvcn || !i.chiGvcn)).map(([userId, gvcn]) => ({ nhom: gvcn ? 'viec' : 'biet',
    userId, kind: 'transfer_in', title: `${i.tenHocVien} chuyển vào lớp ${i.denLop.code}`, body,
    entityType: 'student', entityId: i.sid, dedupKey: `transfer:${i.enrollmentMoiId}`,
  })));
}


// ---------------------------------------------------------------- P7: Lộ trình mới sau thi (N12)

/** Lựa chọn ở panel Lộ trình mới (P7, N12) — `cuoiId` = lộ trình vừa xong (có KQ thi thật / Không thi). Ghi ở `buoc_tiep_json.loTrinhMoi` để đường hẹn / lệnh chuyển lớp đọc lại. */
/** N381: tên lộ trình "Khác" người dùng gửi — quá 15 ký tự → 400, trừ khi trùng một tên đang lưu (`cu`). */
export const docTenKhac = (v: unknown, ...cu: unknown[]): string | null =>
  chuTuDo(v, 'Tên lộ trình', TEN_LO_TRINH_TOI_DA, cu.find((x) => typeof x === 'string' && x === String(v ?? '').trim()) as string | undefined);

export type LoTrinhMoiSauThi = { route: string; routeTen: string | null; boTarget: boolean; cuoiId: number;
  /** P8 (N13): môn đăng ký đã chuẩn hoá (`luuMon`) — lượt MT mặc định tạo theo môn này. Dữ liệu hẹn cũ không có → đủ môn. */
  monDangKy?: string | null;
  /** N224 ⑧: Quay lại học › Lộ trình mới (không sau thi) — giữ dự kiến thi lộ trình cũ khi không gửi "Thi tiếp" (như Học lại trước đó). */
  giuThi?: boolean;
  /** N239: Số lượng MT ở panel Lộ trình mới — trống = mặc định lộ trình (NULL); không chép số của lộ trình đã thi. */
  soMt?: number | null };

/** Điểm đầu vào của lộ trình mới (E3): KQ thi thật của lộ trình vừa xong (đủ 4 kỹ năng); không có → MT có Overall gần nhất của lộ trình đó, ghi nguồn. Không ghép điểm nhiều lần thi. */
export type DauVaoLoTrinh = { score: number | null; l: number | null; r: number | null; w: number | null; s: number | null; attemptId: number | null; nguon: string };
export function dauVaoTuLoTrinh(cuoi: any): DauVaoLoTrinh | null {
  if (!cuoi) return null;
  const tt = dauVaoThiThat(cuoi);
  if (tt) return { score: tt.score, l: tt.l, r: tt.r, w: tt.w, s: tt.s, attemptId: null, nguon: tt.note! };
  const conn = db();
  const luot = conn.prepare(`SELECT id, attempt_no FROM assessment_attempts WHERE cycle_id = ? AND kind = 'mock' AND status != 'cancelled' ORDER BY attempt_no DESC, id DESC`).all(cuoi.id) as any[];
  if (!luot.length) return null;
  const diem = new Map<number, Record<string, number | null>>();
  theoLo(luot.map((a) => a.id as number), (lo, ph) => {
    for (const r of conn.prepare(`SELECT attempt_id, skill, band FROM assessment_scores WHERE attempt_id IN (${ph})`).all(...lo) as any[]) {
      diem.set(r.attempt_id, { ...(diem.get(r.attempt_id) ?? {}), [r.skill]: r.band ?? null });
    }
  });
  for (const a of luot) {
    const ov = evaluateAttempt(null, 1, diem.get(a.id) ?? {}).overall;
    if (ov !== null) return { score: ov, l: null, r: null, w: null, s: null, attemptId: a.id, nguon: `MT${a.attempt_no} gần nhất (chưa có KQ thi thật)` };
  }
  return null;
}

/** N559: kết quả thi gần nhất của lộ trình vừa xong, cho mô tả việc (`dong`) và tin (`gon`) của Lộ trình mới. */
export function chuKqGan(cuoi: any): { dong: string; gon: string } | null {
  const dv = dauVaoTuLoTrinh(cuoi);
  if (!dv || dv.score === null) return null;
  const mt = dv.attemptId ? dv.nguon.split(' ')[0] : null, luc = mt ?? (cuoi.thi_that_ngay ? ngayNgan(String(cuoi.thi_that_ngay).slice(0, 10)) : null);
  return { gon: `${mt ?? 'KQ'} ${fmtBand(dv.score)}`,
    dong: `- Kết quả thi: ${fmtBand(dv.score)}${dv.l === null ? '' : ` (L ${fmtBand(dv.l)}, R ${fmtBand(dv.r)}, W ${fmtBand(dv.w)}, S ${fmtBand(dv.s)})`}${luc ? ` · ${luc}` : ''}` };
}

/** Các cột đầu vào ghi vào lộ trình mới (`baseline_*`). */
export type CotDauVao = { score: number | null; l: number | null; r: number | null; w: number | null; s: number | null; w1: number | null; w2: number | null;
  grammar: number | null; attemptId: number | null; source: string; note: string | null };

/** Phần thi thật của `dauVaoTuLoTrinh` — hàm thuần, không câu SQL (Chuyển tiếp lớp cả lớp gọi theo từng em). */
export function dauVaoThiThat(cu: any): CotDauVao | null {
  const tt = cu ? [cu.thi_that_l, cu.thi_that_r, cu.thi_that_w, cu.thi_that_s] as (number | null)[] : [];
  if (!cu || cu.thi_that_khong_thi || !tt.every((x) => x !== null && x !== undefined)) return null;
  const ngay = cu.thi_that_ngay ? ngayNgan(String(cu.thi_that_ngay).slice(0, 10)) : null;
  return { score: roundToHalf((tt as number[]).reduce((a, b) => a + b, 0) / 4), l: tt[0], r: tt[1], w: tt[2], s: tt[3], w1: null, w2: null, grammar: null,
    attemptId: null, source: 'previous_cycle', note: ngay ? `KQ thi thật ${ngay}` : 'KQ thi thật' };
}

/**
 * N153 ④ (N12): ĐẦU VÀO của lộ trình mới mở từ lộ trình `cu` — MỌI đường (Bước tiếp Lộ trình mới, Chuyển lớp đóng-mở, Học lại, Chuyển tiếp lớp, Cuối khoá).
 * Chỉ lộ trình FT (đích FT) hoặc đường sau thi (`sauThi`); khoá lớp thường giữ đầu vào nhập lúc thêm HV (F09).
 * Chỉ khi cùng thang (`cungThangTarget`). Thứ tự: KQ thi thật của `cu` > MT có Overall gần nhất của `cu` > (FT → FT) giữ đầu vào cũ của `cu`. Lớp thường → FT không giữ đầu vào cũ: MT0 thành đầu vào (`noiMt0VaoFt`).
 */
export function dauVaoLoTrinhMoi(cu: any, den: { ft: boolean; ma: string | null }, sauThi = false): CotDauVao | null {
  if (!cu || !(den.ft || sauThi) || !cungThangTarget(cu.programme_code, den.ma)) return null;   // P13: KET / PET (điểm Cambridge) ↔ band không mang điểm sang
  const dv = dauVaoTuLoTrinh(cu);
  if (dv) return { score: dv.attemptId ? null : dv.score, l: dv.l, r: dv.r, w: dv.w, s: dv.s, w1: null, w2: null, grammar: null,
    attemptId: dv.attemptId, source: 'previous_cycle', note: dv.nguon };
  if (!den.ft || cu.route == null) return null;
  const co = cu.baseline_attempt_id != null || cu.baseline_score != null || cu.baseline_grammar != null
    || [cu.baseline_listening, cu.baseline_reading, cu.baseline_writing, cu.baseline_speaking, cu.baseline_writing1, cu.baseline_writing2].some((x) => x != null);
  return co ? { score: cu.baseline_score ?? null, l: cu.baseline_listening ?? null, r: cu.baseline_reading ?? null, w: cu.baseline_writing ?? null,
    s: cu.baseline_speaking ?? null, w1: cu.baseline_writing1 ?? null, w2: cu.baseline_writing2 ?? null, grammar: cu.baseline_grammar ?? null,
    attemptId: cu.baseline_attempt_id ?? null, source: cu.baseline_source ?? 'previous_cycle', note: cu.baseline_note ?? null } : null;
}

// ---------------------------------------------------------------- thi hành luật (Task 4, Task 5)

/**
 * MỞ LỘ TRÌNH MỚI cho học viên ở lớp `toClass` (PR-LUI-b tách từ `apDungMotDong`): số thứ tự kế tiếp, Target / Dự kiến thi giữ theo luật PR-NT (FT → FT hoặc thường →
 * thường giữ Target; thường → thường giữ cả Dự kiến thi), lịch MT mặc định (FT) hoặc bài Giữa khoá / Cuối khoá (thường). KHÔNG đóng lộ trình cũ — nơi gọi lo.
 * `target` / `kck`: Target do người dùng nhập (sang FT từ lớp thường là bắt buộc — nơi gọi kiểm); trống thì giữ của `cuCycle` khi luật cho giữ.
 */
export function moLoTrinhMoi(p: Principal, o: {
  sid: number; ngay: string; toClass: any; tuLop: LoaiLop; denLop: LoaiLop; cuCycle: any | null;
  target?: number | null; kck?: boolean; thangThi?: string | null;
  /** P7 (N12): Lộ trình mới sau thi — mã lộ trình chọn ở panel (có thể khác lớp: LT2 ở lớp LT1, Khác), tên "Khác", Bỏ Target; KHÔNG chép ngày thi (E1); đầu vào = KQ thi thật (E3). */
  sauThi?: LoTrinhMoiSauThi | null;
  /** N36: "Reset bậc vi phạm" lúc chuyển — GVCN chọn (đề xuất) hoặc Quản lý (ra lệnh / duyệt) — lộ trình mới mở chuỗi đếm thang mới. */
  resetBac?: boolean;
}): { moiId: number; route: string | null } {
  const conn = db();
  const seq = ((conn.prepare('SELECT MAX(seq) n FROM learning_cycles WHERE student_id = ?').get(o.sid) as any)?.n ?? 0) + 1;
  const st = o.sauThi ?? null;
  const route = st && o.denLop.ft ? st.route : o.denLop.ft ? (o.toClass.route ?? o.cuCycle?.route ?? 'LT1') : null;   // lộ trình mới = lộ trình lớp chuyển đến (M-20); P7: lộ trình đã chọn
  /* N153 ④: đầu vào lấy từ lộ trình vừa xong (P7) hoặc lộ trình cũ (Chuyển lớp đóng-mở, Học lại) — trước đây chỉ đường P7 có, đường khác để trống. */
  const nguonDv = st ? conn.prepare('SELECT * FROM learning_cycles WHERE id = ?').get(st.cuoiId) : o.cuCycle;
  const dv = dauVaoLoTrinhMoi(nguonDv, o.denLop, !!st);
  const startPeriodId = o.denLop.ft ? ensurePeriod(mondayOf(o.ngay)).id : (o.toClass.start_period_id ?? null);
  /*
   * Q7: FT → FT giữ target cũ. Chủ sản phẩm 04/10 (PR-NT): lớp thường → lớp thường giữ cả Target lẫn Dự kiến thi.
   * PR-LCb (§7 "Dự kiến thi giữ như cũ"): Dự kiến thi giữ ở MỌI chiều khi không gửi tháng thi mới.
   */
  /* P13 KET-PET: Target chỉ giữ khi cùng thang (`cungThangTarget`) — KET / PET (điểm Cambridge) ↔ lớp khác (band) không mang Target sang. */
  const giuTarget = ((o.tuLop.ft && o.denLop.ft) || (!o.tuLop.ft && !o.denLop.ft)) && cungThangTarget(o.tuLop.ma, o.denLop.ma);
  const giuThi = !o.thangThi && (!st || !!st.giuThi);   // P7 (E1): Lộ trình mới sau thi không chép ngày thi của lộ trình đã thi
  const cu = o.cuCycle;
  const boTg = !!st?.boTarget;
  const moiId = Number(conn
    .prepare(
      `INSERT INTO learning_cycles (student_id, seq, route, route_ten, programme_code, target_score, khong_cam_ket, exam_month, exam_date, exam_period_id,
                                    baseline_score, baseline_listening, baseline_reading, baseline_writing, baseline_speaking, baseline_writing1, baseline_writing2, baseline_grammar,
                                    baseline_attempt_id, baseline_source, baseline_note,
                                    start_period_id, started_at, status, created_at, mon_dang_ky, reset_bac_y_thuc, so_mt)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?, 'active', ?, ?, ?, ?)`,
    )
    .run(o.sid, seq, route, route === ROUTE_KHAC ? st?.routeTen ?? null : null, o.denLop.ma,
      boTg ? null : o.target ?? (giuTarget ? cu?.target_score ?? null : null),
      !boTg && (o.kck || (o.target == null && giuTarget && cu?.khong_cam_ket)) ? 1 : 0,   // … kể cả KCK (Q29-1)
      /* Rà #2552 ①: "Thi tiếp" / ngày thi của lệnh có thể là NGÀY đủ — tách như Lịch thi (tháng → exam_month; ngày → exam_month + exam_date), không ghi thô ngày vào cột tháng. */
      giuThi ? cu?.exam_month ?? null : o.thangThi ? o.thangThi.slice(0, 7) : null,
      giuThi ? cu?.exam_date ?? null : o.thangThi && o.thangThi.length === 10 ? o.thangThi : null, giuThi ? cu?.exam_period_id ?? null : null,
      dv?.score ?? null, dv?.l ?? null, dv?.r ?? null, dv?.w ?? null, dv?.s ?? null, dv?.w1 ?? null, dv?.w2 ?? null, dv?.grammar ?? null, dv?.attemptId ?? null,
      dv?.source ?? null, dv?.note ?? null,
      startPeriodId, o.ngay, nowIso(), o.denLop.ft ? st?.monDangKy ?? null : null, o.resetBac ? 1 : 0,   // P8: chỉ FT
      /* N239: Lộ trình mới sau thi = ô của panel; Chuyển lớp / Học lại = số HV đã mua của lộ trình cũ (Đợt 36a: cả lớp thường → FT, thường → thường); FT → lớp thường = trống. */
      o.denLop.ft ? (st ? st.soMt ?? null : cu?.so_mt ?? null) : o.tuLop.ft ? null : cu?.so_mt ?? null).lastInsertRowid);
  if (o.denLop.ft) taoMtMacDinh(moiId, { actorUserId: p.userId });   // M1: vào lớp FT / đổi LT ↔ RF = lộ trình mới có lịch MT mặc định
  else taoBaiThuongMacDinh([moiId], p.userId, o.ngay);               // PR-LT2a M1b: sang lớp thường = tự có bài Progress / Final Test (OV-13l: bài tuần này vẫn có)
  return { moiId, route };
}

export type DongApDung = {
  sid: number;
  toClassId: number;
  ngay: string;
  lyDo?: string | null;
  luuY?: string | null;
  mucTieu?: number | null;
  thangThi?: string | null;
  /** caseId → userId người nhận (Q14). */
  nguoiNhan?: Record<number, number> | null;
  boiCanh: 'giua-khoa' | 'cuoi-khoa';
  /** N36: lộ trình mới (nếu mở) bắt đầu lại bậc vi phạm — từ lệnh `reset_bac`. */
  resetBac?: boolean;
  /** N329: nhiều HV cùng vào lớp này trong một lần thi hành (`thongBaoChuyenVao` `chiGvcn`). */
  nhieu?: boolean;
};

/**
 * N540 ① (chủ SP 29/12): bài của khoá LỚP THƯỜNG chưa tới khi HV rời khoá ngày `ngay` (biểu thức SQL) — Progress, Final, Checkpoint chưa ô nào có điểm, tuần test từ
 * ngày đó trở đi (thứ Hai ≥ `ngay`: rời giữa tuần thì bài của tuần đó ở lại) hoặc chưa xếp tuần. Ở lại lớp cũ (N71): bài còn ô chờ từ tuần trước, và bài đã tới tuần rồi
 * mới bị dời ra sau (thi bù, N476) — tuần cũ trong nhật ký lịch đã bắt đầu lúc dời. `a` = lượt.
 */
export const BAI_CHUA_TOI_SQL = (ngay: string) => `a.kind IN ('progress', 'final', 'checkpoint') AND a.status = 'planned' AND a.lich_su = 0 AND NOT ${CO_DIEM_SQL('a')}
  AND COALESCE(CASE WHEN a.o_cho_tu = '' THEN ${O_CHO_TU_SQL} ELSE a.o_cho_tu END,
    (SELECT MIN(w.week_start) FROM attempt_skills k JOIN report_periods w ON w.id = k.planned_period_id WHERE k.attempt_id = a.id AND k.required = 1),
    (SELECT w.week_start FROM report_periods w WHERE w.id = a.planned_period_id), '9999') >= ${ngay}
  AND NOT EXISTS (SELECT 1 FROM attempt_schedule_history h JOIN report_periods w ON w.code = h.old_value
    WHERE h.attempt_id = a.id AND w.week_start < ${ngay} AND w.week_start <= date(h.created_at, '+7 hours'))`;
/** Huỷ bài chưa tới của các khoá lớp thường vừa đóng — trước bản chụp khoá (`ghiBanChup`). Hoàn tác chuyển lớp trả lại (`dongDaoChuyenNgay` chụp lượt + nhật ký lịch). */
function huyBaiChuaToi(actorUserId: number, cycleIds: readonly number[], ngay: string): void {
  if (!cycleIds.length) return;
  huyLuotChuaDiem(actorUserId, (db().prepare(`SELECT a.id FROM assessment_attempts a WHERE a.cycle_id IN (SELECT value FROM json_each(?1)) AND ${BAI_CHUA_TOI_SQL('?2')}`)
    .all(JSON.stringify(cycleIds), ngay) as { id: number }[]).map((r) => r.id), 'Chuyển lớp');
}

/**
 * ÁP DỤNG luật lộ trình cho một dòng — dùng chung Chuyển lớp một em (Task 4, một dòng) và
 * Chuyển tiếp lớp cả lớp (Task 5, nhiều dòng). Giả định dòng đã qua kiểm hợp lệ ở nơi gọi.
 */
/** OV-13j: chuyển lớp sang chi nhánh khác → nhật ký ghi kèm chi nhánh cũ → mới (Lịch sử sửa của em). Cùng chi nhánh → không ghi. */
const doiCn = (cu: number | null, moi: number | null) => (cu !== moi ? { truoc: { branchId: cu }, sau: { branchId: moi } } : { truoc: {}, sau: {} });

/** OV-13o: lộ trình mới mang Target / KCK khác lộ trình cũ → nhật ký Chuyển lớp ghi cũ → mới (Lịch sử sửa có dòng Target / KCK). Không đổi → không ghi. */
export function doiTg(cu: { target_score?: number | null; khong_cam_ket?: number | null } | null | undefined,
  moi: { target_score?: number | null; khong_cam_ket?: number | null } | null | undefined) {
  const truoc: Record<string, unknown> = {}, sau: Record<string, unknown> = {};
  if ((cu?.target_score ?? null) !== (moi?.target_score ?? null)) { truoc.targetScore = cu?.target_score ?? null; sau.targetScore = moi?.target_score ?? null; }
  if (!!cu?.khong_cam_ket !== !!moi?.khong_cam_ket) { truoc.khongCamKet = !!cu?.khong_cam_ket; sau.khongCamKet = !!moi?.khong_cam_ket; }
  return { truoc, sau };
}

export function apDungMotDong(p: Principal, d: DongApDung): { luat: LuatDoiLop | null; toClassCode: string } {
  const conn = db();
  const enr = lopHienTaiCua(d.sid);
  const toClass = conn.prepare('SELECT * FROM classes WHERE id = ?').get(d.toClassId) as any;
  if (!toClass) throw notFound('Không tìm thấy lớp chuyển đến');

  /* Xếp lớp LẦN ĐẦU (chưa từng ghi danh) — không có khoá cũ để đóng, không luật lộ trình nào áp dụng. */
  if (!enr) {
    return tx((): { luat: LuatDoiLop | null; toClassCode: string } => {
      /* OV-11d: em Tạm dừng (ghi danh `paused` giữ lớp cũ) được xếp lớp mới → đóng lớp giữ, em đang học lại — không để hai ghi danh / quyền GVCN cũ. */
      const giu = (conn.prepare(`SELECT id FROM enrollments WHERE student_id = ? AND status = 'paused'`).all(d.sid) as any[]).map((r) => r.id as number);
      for (const id of giu) conn.prepare(`UPDATE enrollments SET status = 'completed', ended_at = ?, end_reason = ?, end_kind = NULL WHERE id = ?`).run(d.ngay, d.lyDo ?? null, id);
      const cnCu = (conn.prepare('SELECT branch_id b FROM students WHERE id = ?').get(d.sid) as any)?.b ?? null;
      const quayLai = giu.length > 0 && conn.prepare(`UPDATE students SET status = 'active', archived_at = NULL WHERE id = ? AND status = 'inactive'`).run(d.sid).changes > 0;   // P7: tạm dừng ở Lưu trữ
      const insEnr = conn
        .prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`)
        .run(d.sid, d.toClassId, d.ngay, nowIso());
      const sangCn = conn.prepare('UPDATE students SET branch_id = ?1 WHERE id = ?2 AND branch_id IS NOT ?1').run(toClass.branch_id, d.sid).changes > 0;
      /* CV-LOI: Case chưa có người phụ trách của em → gán theo lớp mới (GV môn → GVCN), cùng giao dịch, có lịch sử. */
      ganChuCaseThieu({ studentIds: [d.sid], actorId: p.userId, luc: nowIso(), ngay: d.ngay, nguoiNhan: d.nguoiNhan });
      /* GV-1 (N58, 2 · 7): em đổi lớp → người theo dõi `gvcn` theo GVCN lớp mới; người được giao hết vai ở chi nhánh mới → việc về người theo luật. */
      sauDoiChiNhanhEm([d.sid], p.userId, sangCn ? [d.sid] : []);
      if (giu.length) rutBaoPhRoiLop({ studentIds: [d.sid] });   // N215: em Tạm dừng rời lớp giữ chỗ
      addJourney({
        studentId: d.sid, eventType: 'transfer', eventDate: d.ngay, title: `Chuyển sang lớp ${toClass.code}`,
        detail: [d.lyDo, d.luuY].filter(Boolean).join(' — ') || null, createdBy: p.userId,
      });
      writeAudit({
        actorUserId: p.userId, action: 'student.transfer', entityType: 'student', entityId: d.sid, entityLabel: toClass.code,
        before: { classId: null, ...(giu.length ? { ghiDanhGiu: giu } : {}), ...doiCn(cnCu, toClass.branch_id).truoc, ...(quayLai ? { status: 'inactive' } : {}) },
        after: { classId: d.toClassId, ...doiCn(cnCu, toClass.branch_id).sau, ...(quayLai ? { status: 'active' } : {}) },
      });
      /* Hết Tạm dừng (như Quay lại học): mốc resume khép khoảng dừng, hạn Ý thức tính lại từ ngày vào lớp mới; việc cũ không mở lại (N539 ①). */
      if (quayLai) {
        xetLaiHen(p.userId, { hv: [d.sid] });
        addJourney({ studentId: d.sid, eventType: 'resume', eventDate: d.ngay, title: 'Quay lại học', detail: `vào lớp ${toClass.code}`, createdBy: p.userId });
        boQuyetDinhNghi(d.sid, d.ngay, p.userId);   // Đợt 39b-4 (N499), Hoàn tác: `xepLopCoHoanTac`
        chotHanXuLy([d.sid], { ghiDe: true });   // như Quay lại học (Lưu trữ 26/11: vi phạm cũ dừng hẳn, còn bắt buộc thì chốt lại)
      }
      thongBaoChuyenVao({
        sid: d.sid, tenHocVien: (conn.prepare('SELECT full_name FROM students WHERE id = ?').get(d.sid) as any).full_name,
        enrollmentMoiId: Number(insEnr.lastInsertRowid), actorUserId: p.userId,
        tuMa: O_TRONG, tuChiNhanh: O_TRONG, lyDo: d.lyDo ?? null, chiGvcn: d.nhieu,
        denLop: { id: d.toClassId, code: toClass.code, branchId: toClass.branch_id },
      });
      return { luat: null, toClassCode: toClass.code };
    });
  }

  const tuLop: LoaiLop = { ma: (enr.programme_code ?? null) as ProgrammeCode | null, ft: !!enr.is_fast_track, lt: enr.route };
  const denLop: LoaiLop = { ma: (toClass.programme_code ?? null) as ProgrammeCode | null, ft: !!toClass.is_fast_track, lt: toClass.route };
  const luat = luatDoiLop(tuLop, denLop, d.boiCanh);

  return tx((): { luat: LuatDoiLop; toClassCode: string } => {
  conn.prepare(`UPDATE enrollments SET status = 'transferred', ended_at = ?, end_reason = ?, end_kind = ? WHERE id = ?`)
    .run(d.ngay, d.lyDo ?? null, luat.endKind, enr.id);
  const insEnr = conn
    .prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`)
    .run(d.sid, d.toClassId, d.ngay, nowIso());
  const sangCn = conn.prepare('UPDATE students SET branch_id = ?1 WHERE id = ?2 AND branch_id IS NOT ?1').run(toClass.branch_id, d.sid).changes > 0;
  /* CV-LOI: Case chưa có người phụ trách của em → gán theo lớp mới (GV môn → GVCN), cùng giao dịch, có lịch sử.
     N140: đổi chương trình → gán SAU khi giữ / đóng Case chương trình cũ (`closeCasesOnProgrammeSwitch`) — Case sắp đóng không giao cho GV lớp mới. */
  if (!luat.dongCase) ganChuCaseThieu({ studentIds: [d.sid], actorId: p.userId, luc: nowIso(), ngay: d.ngay, nguoiNhan: d.nguoiNhan });
  /* GV-1 (N58, 2 · 7): em đổi lớp → người theo dõi `gvcn` theo GVCN lớp mới; người được giao hết vai ở chi nhánh mới → việc về người theo luật. */
  sauDoiChiNhanhEm([d.sid], p.userId, sangCn ? [d.sid] : [], new Map([[d.sid, enr.branch_id as number]]));

  const curCycle = conn.prepare(`SELECT * FROM learning_cycles WHERE student_id = ? AND status = 'active'`).get(d.sid) as any;
  /*
   * PR-DUYET (T44): target mới chỉ nhận khi giao diện hỏi (sang FT — `canMucTieu`) hoặc người gọi có `cycle.edit` (Quản lý).
   * GVCN gửi `mucTieu` thẳng qua API lúc FT → FT mở lộ trình mới thì BỎ QUA — giữ target cũ như giao diện.
   */
  const mucTieu = luat.canMucTieu || can(p, PERMISSIONS.CYCLE_EDIT, { studentId: d.sid }) ? d.mucTieu : undefined;
  /* Đợt 50a: rời lớp không có Test → bài "Test" chưa điểm nào của lớp đó huỷ (bài của riêng lớp, lớp mới không có); bài đã có điểm ở lại lớp cũ.
     Bài còn chờ điểm từ tuần test TRƯỚC tuần chuyển (đã làm) cũng ở lại cho GV lớp cũ chấm (N71, cùng điều kiện `diTheo` dưới). */
  /* Bài tự đặt (Đợt 50b): lộ trình đóng thì theo `huyBaiChuaToi` dưới; cùng chương trình thì theo tuần lớp mới (`theoLopMoiKhiChuyen`). */
  if (khongCoTest(enr)) {
    huyLuotChuaDiem(p.userId, (conn.prepare(`SELECT a.id FROM assessment_attempts a WHERE a.student_id = ? AND a.class_id = ? AND a.kind = 'checkpoint' AND a.status = 'planned' AND NOT ${CO_DIEM_SQL('a')}
        AND NOT COALESCE(${O_CHO_TU_SQL} < ?, 0)`)
      .all(d.sid, enr.class_id, mondayOf(d.ngay)) as any[]).map((r) => r.id as number), 'Chuyển lớp');
  }
  let tg = doiTg(null, null);
  /* OV-13m ("Điểm khi chuyển", chủ SP 15/10): lộ trình ĐÃ XONG (có kết quả thi, Bước tiếp = Lộ trình mới) → đóng hẳn, mở lộ trình MỚI ở lớp đích, điểm cũ ở lại;
     lộ trình chưa xong giữ luật thường (FT → FT chạy tiếp). Em vừa Quay lại học sau Tạm dừng (không còn lộ trình chạy) → cũng mở lộ trình mới. Target của lệnh do QL / TVV
     đặt lúc chọn Bước tiếp. */
  const cuoiCycle = curCycle ?? (denLop.ft ? conn.prepare('SELECT * FROM learning_cycles WHERE student_id = ? ORDER BY seq DESC LIMIT 1').get(d.sid) as any : null);
  const sauThi = !!cuoiCycle && cuoiCycle.buoc_tiep === 'lo_trinh_moi' && (!!curCycle || denLop.ft);
  /* P7 (N12): lựa chọn ở panel Lộ trình mới (lộ trình · tên Khác · Bỏ Target) — ghi ở bước tiếp, đọc lại cả khi lệnh chuyển lớp thi hành tuần sau. */
  const loTrinhMoi: LoTrinhMoiSauThi | null = sauThi ? (() => { try { return JSON.parse(cuoiCycle.buoc_tiep_json ?? '{}').loTrinhMoi ?? null; } catch { return null; } })() : null;
  let ltm: string | null = null;
  if (luat.khoa === 'dong-mo' || sauThi) {
    if (curCycle) conn.prepare(`UPDATE learning_cycles SET status = 'completed', ended_at = ? WHERE id = ?`).run(d.ngay, curCycle.id);
    /* PR-CL (B4.4, §7 "chuyển từ FT: Target giữ như cũ", Q1): FT → thường giữ Target / KCK của lộ trình FT — chỉ nhánh này (Lưu trữ "Học lại" không đổi). */
    /* P13: chỉ chép khi cùng thang (`cungThangTarget`) — Target FT (band) / mục tiêu lệnh (band) không sang KET / PET (điểm Cambridge). */
    const veThuong = tuLop.ft && !denLop.ft && !!curCycle && cungThangTarget(curCycle.programme_code, denLop.ma);
    const mtLenh = cungThangTarget(null, denLop.ma) ? (sauThi ? d.mucTieu : mucTieu) ?? null : null;
    const { moiId } = moLoTrinhMoi(p, {
      sid: d.sid, ngay: d.ngay, toClass, tuLop, denLop, cuCycle: curCycle ?? cuoiCycle, thangThi: d.thangThi,
      target: mtLenh ?? (veThuong ? curCycle.target_score ?? null : null), kck: veThuong && mtLenh == null && !!curCycle.khong_cam_ket,
      sauThi: loTrinhMoi, resetBac: d.resetBac,
    });
    tg = doiTg(curCycle ?? cuoiCycle, conn.prepare('SELECT target_score, khong_cam_ket FROM learning_cycles WHERE id = ?').get(moiId) as any);
    if (sauThi) ltm = gonLoTrinh(moiId, chuKqGan(cuoiCycle)?.gon);
    /* PR-MT0 (T5b): từ lớp thường — sang FT thì MT0 thành mốc đầu vào lộ trình mới; hướng khác thì MT0 chưa điểm huỷ. */
    if (!tuLop.ft && curCycle) huyBaiChuaToi(p.userId, [curCycle.id], d.ngay);
    if (!tuLop.ft && curCycle) noiMt0VaoFt(p.userId, [{ sid: d.sid, cuCycleId: curCycle.id, ftCycleId: denLop.ft ? moiId : null, ngay: d.ngay }]);
    /* PR-CL (B4, R-C1): FT → thường — huỷ MT0 / Mock chưa điểm TRƯỚC bản chụp; MT0 có điểm về khoá thường + bỏ đầu vào SAU bản chụp (bản chụp = lúc đóng). */
    const veTh = veThuong ? keHoachVeThuong(curCycle) : null;
    if (veTh) huyKhiVeThuong(p.userId, veTh);
    /* PR-TK: bản chụp CÙNG giao dịch, lớp lúc đóng = lớp cũ (ghi danh đã đổi ở trên). Lý do = đúng loại kết thúc ghi danh.
       PR-MT0: ghi SAU khi MT0 đã sang lộ trình FT (bản chụp khoá cũ không giữ MT0 đã thành đầu vào FT), TRƯỚC khi Case FT→FT đi theo. */
    if (curCycle) ghiBanChup(conn, [curCycle.id], { lyDo: sauThi ? 'lo_trinh_moi' : luat.endKind as 'len_lop' | 'hoc_lai' | 'sang_ft' | 'chuyen_lop', ngay: d.ngay, lopId: enr.class_id, routeMoi: denLop.lt });
    if (veTh) doiMt0KhiVeThuong(curCycle.id, veTh);
    /* N317 ④ (Q-RL3): lộ trình FT đóng không qua Lộ trình mới (vd FT → lớp thường) — Phối hợp SOS còn chờ của nó đóng theo, việc TVV không mồ côi. */
    if (curCycle?.route != null && !sauThi) dongPhoiHopLoTrinh([curCycle.id], d.ngay);
  }

  /* Q12: bài chưa làm CHỈ đi theo em khi GIỮ khoá — đóng khoá thì bài đã tới tuần ở lại lớp cũ, bài chưa tới huỷ (N540 ①). MT0 máy tạo không đi theo (PR-MT0): chưa điểm thì huỷ;
     MT0 xếp tay đi theo (N340). */
  if (luat.khoa === 'giu' && curCycle && !sauThi) {
    /* N71 (rà 25/11): bài còn ô chờ điểm từ tuần thi TRƯỚC tuần chuyển (`O_CHO_TU_SQL`; `planned` ≠ chưa thi) ở lại lớp lúc thi — việc + quyền nhập của GV
       lớp cũ tới khi chấm xong (`LOP_CON_VIEC_SQL`). Bài tuần này (đang dở, OV-13l chủ SP) và bài chưa tới tuần thi đi theo em như cũ.
       Đợt 25b: hết ô chờ mà đã có điểm (đủ điểm trừ kỹ năng Đã huỷ — vẫn `planned`) = đã thi → ở lại. */
    const diTheo = (conn.prepare(`SELECT a.id FROM assessment_attempts a WHERE a.cycle_id = ? AND a.status = 'planned' AND (a.kind != 'mt0' OR a.plan_source = 'manual')
        AND NOT COALESCE(${O_CHO_TU_SQL} < ?, ${CO_DIEM_SQL('a')})`).all(curCycle.id, mondayOf(d.ngay)) as any[]).map((r) => r.id as number);
    theoLo(diTheo, (lo, ph) => conn.prepare(`UPDATE assessment_attempts SET class_id = ? WHERE id IN (${ph})`).run(d.toClassId, ...lo), THAM_SO_TOI_DA - 1);
    /* N315: lớp thường — Progress / Final chưa điểm theo tuần mốc lớp mới (qua mốc → huỷ). */
    theoLopMoiKhiChuyen(diTheo, d.toClassId, d.ngay, p.userId);
    if (docBaiTest(toClass.bai_test).bai.length || toClass.moc_lap) taoBaiThuongMacDinh([curCycle.id], p.userId, d.ngay);   // Đợt 50b: bài của lớp mới mà HV chưa có; N557: cả Checkpoint sắp tới
    /* TD7b: lớp đích có thể chấm theo cách khác (bộ môn, band ↔ số câu đúng) → cờ "còn ô chờ" của các lượt vừa đổi lớp. */
    capNhatConOCho(diTheo);
    /* LO-TRINH-THEO-HV (chủ SP 11/11, thay OV-13l "đổi mã theo lớp"): lộ trình theo EM — FT → FT sang lớp khác lộ trình vẫn giữ LT1 / LT2 / RF của em;
       đổi lộ trình ở Sửa thông tin (`apDoiLoTrinh`). */
    if (!tuLop.ft) noiMt0VaoFt(p.userId, [{ sid: d.sid, cuCycleId: curCycle.id, ftCycleId: null, ngay: d.ngay }], 'Chuyển lớp');
  }

  /* N215: bài Progress ở lại lớp cũ (đủ điểm / còn ô chờ) — Trao đổi với PH chưa làm của bài đó rút (TVV báo theo lớp em đang học). */
  rutBaoPhRoiLop({ studentIds: [d.sid] });

  if (luat.dongCase) {
    closeCasesOnProgrammeSwitch(p.userId, d.sid, luat.dongCase, d.ngay);
    ganChuCaseThieu({ studentIds: [d.sid], actorId: p.userId, luc: nowIso(), ngay: d.ngay, nguoiNhan: d.nguoiNhan });
  }
  /* OV-13m (rà #422): lộ trình đã xong sang lớp khác = như "Lớp này" / Thôi học — Case còn mở của lộ trình cũ hệ thống đóng ("kết thúc khoá"), không bàn giao cho GV lớp mới. */
  /* P7 (N12, Q2): lý do riêng "Kết thúc lộ trình" (PA đang chạy "Dừng — kết thúc lộ trình", không vào Hiệu quả PA) — chỉ đường Lộ trình mới. */
  if (sauThi && cuoiCycle) {
    const cs = closeCasesBySystem({ actorUserId: p.userId, studentId: d.sid, reason: 'ket_thuc_lo_trinh', on: d.ngay, cycleIds: [cuoiCycle.id] });
    const ph = dongPhoiHopLoTrinh([cuoiCycle.id], d.ngay);   // Q-RL3
    /* N558: nhớ đúng Case, Phối hợp đóng lần này (`GhiBuocTiep`) — Về lộ trình cũ mở lại chúng dù bản chụp đã dọn. */
    conn.prepare(`UPDATE learning_cycles SET buoc_tiep_json = json_set(COALESCE(buoc_tiep_json, '{}'), '$.dongCaseLt', json(?), '$.dongPhoiHop', json(?)) WHERE id = ?`)
      .run(JSON.stringify({ chup: cs.chup, tinHieu: cs.withdrawnSignalIds }), JSON.stringify(ph), cuoiCycle.id);
  }
  /* PR-LT2b: lên / học lại / sang FT từ lớp thường — Case đi theo + Cuối khoá (bổ trợ miễn phí, Trao đổi với PH, Tutor FT). Sau `closeCasesOnProgrammeSwitch`. */
  if (luat.khoa === 'dong-mo' && (luat.endKind === 'len_lop' || luat.endKind === 'hoc_lai' || luat.endKind === 'sang_ft') && !tuLop.ft) {
    sauChuyenCuoiKhoa(p, [{
      sid: d.sid, fromClassId: enr.class_id, toClassId: d.toClassId, toFt: denLop.ft, ngay: d.ngay,
      huong: luat.endKind === 'sang_ft' ? 'fast_track' : luat.endKind,
    }]);
  }
  /* N219 A2 (N217, bỏ PR-SOS K3-44): FT → FT không đổi người làm PA quy chế — PA đi theo chủ lúc bàn giao Case (N140 `giaoChuCase`). */

  if (d.nguoiNhan) {
    const doiChu: { caseId: number; nguoiCu: number | null }[] = [];
    /* 43b (thay N140): Case có chủ sang thẳng người nhận chọn tay đúng ngày (`giuVaTha`) — phần lớn đã sang ở `ganChuCaseThieu` trên. Case chưa có chủ: giao thẳng như cũ. */
    const giu: Parameters<typeof giuVaTha>[0][number][] = [];
    const ids = Object.keys(d.nguoiNhan).map(Number);
    const mo = new Map((ids.length ? conn.prepare(`SELECT id, owner_user_id, ${CHO_BAN_GIAO_SQL} AS cho FROM sos_cases WHERE status != 'done' AND id IN (SELECT value FROM json_each(?))`)
      .all(JSON.stringify(ids)) as any[] : []).map((c) => [c.id as number, c]));
    for (const [caseIdStr, userId] of Object.entries(d.nguoiNhan)) {
      const caseId = Number(caseIdStr);
      const c = mo.get(caseId);
      /* Đợt 32e (N465): HV về lại lớp của chủ lúc Case đang chờ bàn giao → vẫn đi `giuVaTha` để bỏ dòng giữ cũ (không thì Case sang nhầm GV lớp vừa rời). */
      if (!c || (c.owner_user_id === userId && !c.cho)) continue;
      if (c.owner_user_id != null) { giu.push({ caseId, nguoiCu: c.owner_user_id, moc: d.ngay, nguoiMoi: userId, thang: 1 }); continue; }
      conn.prepare('UPDATE sos_cases SET owner_user_id = ?, updated_at = ? WHERE id = ?').run(userId, nowIso(), caseId);
      conn
        .prepare(
          `INSERT INTO sos_case_history (case_id, field, old_value, new_value, actor_user_id, created_at)
           VALUES (?, 'owner', NULL, 'bàn giao khi chuyển lớp', ?, ?)`,
        )
        .run(caseId, p.userId, nowIso());
      doiChu.push({ caseId, nguoiCu: null });
    }
    datLaiHanKhiChuyenLop(doiChu, d.ngay, p.userId);   // chủ SP 10/11: GV lớp mới — hạn tính lại từ ngày chuyển
    giuVaTha(giu, p.userId);
    goChuongNhanCu(giu.map((x) => x.caseId).filter((id) => mo.get(id).cho === 'cho_nhan'));
  }

  kyMoiKhiDoiLop([d.sid], d.ngay);   // Đợt 39b-3: Case ở nguyên GV — kỳ Kết quả PA đếm lại từ tuần vào lớp mới

  /* PR-S6F-a Q1 (D1): lớp đổi → mốc vào lớp đổi → hạn xử lý vi phạm chưa phản hồi chốt LẠI (như Quay lại học) — hạn ở màn Ý thức = hạn bảng GV. */
  chotHanXuLy([d.sid], { ghiDe: true });

  addJourney({
    studentId: d.sid, eventType: d.boiCanh === 'cuoi-khoa' ? 'promote' : 'transfer', eventDate: d.ngay,
    title: d.boiCanh === 'cuoi-khoa' ? `Lên lớp ${toClass.code}` : `Chuyển sang lớp ${toClass.code}`,
    detail: [d.lyDo, d.luuY].filter(Boolean).join(' — ') || null, createdBy: p.userId,
  });
  writeAudit({
    actorUserId: p.userId, action: 'student.transfer', entityType: 'student', entityId: d.sid, entityLabel: toClass.code,
    before: { classId: enr.class_id, endKind: null, ...doiCn(enr.branch_id, toClass.branch_id).truoc, ...tg.truoc },
    after: { classId: d.toClassId, endKind: luat.endKind, ...doiCn(enr.branch_id, toClass.branch_id).sau, ...tg.sau },
  });
  thongBaoChuyenVao({
    sid: d.sid, tenHocVien: (conn.prepare('SELECT full_name FROM students WHERE id = ?').get(d.sid) as any).full_name,
    enrollmentMoiId: Number(insEnr.lastInsertRowid), actorUserId: p.userId,
    tuMa: enr.code, tuChiNhanh: enr.branch_name,
    lyDo: d.lyDo ?? null, chiGvcn: d.nhieu, ltm, denLop: { id: d.toClassId, code: toClass.code, branchId: toClass.branch_id },
  });

  return { luat, toClassCode: toClass.code };
  });
}

// ---------------------------------------------------------------- GET /students/:id/chuyen-lop

/**
 * Case đang mở + luật áp dụng nếu đã chọn lớp chuyển đến — bày sẵn cho panel Chuyển lớp (Q13, Q14). PR-CL (B3): bối cảnh + hướng theo
 * `huongChuyenMotEm` (luật đúng như lúc ra lệnh), Target đã có khi Lên FT, MT0, việc FT → thường (`keHoachVeThuong` — cùng kế hoạch lúc thi hành)
 * và khối "Khi chuyển, web sẽ" (`dongKhiChuyen`) — web chỉ vẽ.
 */
export function xemChuyenLop(p: Principal, sid: number, toClassId?: number | null, theo?: boolean | null, /** Tuần đang chọn: xa hơn `tuanChonDuoc` thì dựng thêm việc + MT0 của tuần đó. */ tuan?: string | null) {
  const enr = lopHienTaiCua(sid);
  if (!enr) throw badRequest('Học viên không đang học lớp nào.');
  if (!duocChuyenLop(p, enr.class_id)) throw forbidden('Bạn không có quyền chuyển lớp học viên này.');   // PR-CT (Q30-1) · N143: + Admin chi nhánh
  const conn = db();
  const homNay = demoToday();
  const openCases = conn
    .prepare(
      `SELECT sc.id, sc.title, sc.category, sc.topic, sc.tam, sc.attempt_id, COALESCE(sc.cycle_id, a.cycle_id) AS eff_cycle_id, sc.owner_user_id, u.full_name AS owner FROM sos_cases sc
         LEFT JOIN users u ON u.id = sc.owner_user_id LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
        WHERE sc.student_id = ? AND sc.status != 'done' ORDER BY sc.id`,
    )
    .all(sid) as any[];
  const ft = !!enr.is_fast_track;
  /* Khoá / lộ trình đang chạy + tuần bắt đầu — MỘT câu cho tuần học (FT), Target (Lên FT), kế hoạch FT → thường. */
  const cyc = conn.prepare(`SELECT cy.*, sp.week_start FROM learning_cycles cy LEFT JOIN report_periods sp ON sp.id = cy.start_period_id
                             WHERE cy.student_id = ? AND cy.status = 'active'`).get(sid) as any;
  const pr = ft ? undefined : classProgressMany([enr.class_id]).get(enr.class_id);
  const tuCuoiKhoa = boiCanhMotEm(enr, homNay, theo).tuCuoiKhoa;   // Q4

  let luat: LuatDoiLop | null = null;
  let goiY = new Map<number, { id: number; ten: string } | null>();
  let doiChiNhanh = false;
  const seDong = new Set<number>();
  let huong: { boiCanh: 'cuoi-khoa' | 'giua-khoa'; huong: HuongLenh } | null = null;
  let targetSan: MucTieuLenh | null = null;
  let nguonTarget: 'gvcn' | 'khoa' | 'quyet-dinh' | null = null;
  let mt0: { tuXep: string | null; dangO?: string | null; theoTuan?: Record<string, string> } | null = null;
  let veThuong: { route: string | null; mt0: { coDiem: boolean; kyNang: string[] } | null; mockHuy: string[]; giuDiem: string[] } | null = null;
  let khoi: { khiChuyen: string[]; canhBao: boolean } = { khiChuyen: [], canhBao: false };
  /** LPB-2b: "Sau khi lưu · việc tự giao" — chỉ khi đã chọn lớp đích (cùng GET, không request mới). */
  let seGiao: ReturnType<typeof seGiaoChuyenLop> | null = null;
  if (toClassId) {
    const toClass = lopDichHopLe(toClassId, enr.class_id);
    if (!toClass) throw badRequest('Lớp chuyển đến không hợp lệ.');
    const tuLop: LoaiLop = { ma: (enr.programme_code ?? null) as ProgrammeCode | null, ft, lt: enr.route };
    const denLop: LoaiLop = { ma: (toClass.programme_code ?? null) as ProgrammeCode | null, ft: !!toClass.is_fast_track, lt: toClass.route };
    huong = huongChuyenMotEm(enr, toClass, homNay, tuCuoiKhoa);
    luat = luatDoiLop(tuLop, denLop, huong.boiCanh);
    seGiao = seGiaoChuyenLop(sid, { id: enr.class_id, ft, vao: enr.started_at }, { id: toClassId, branch_id: toClass.branch_id ?? null }, { ...huong, homNay, tuan, boi: p.userId });
    goiY = nguoiNhanGoiY(openCases, toClassId);
    doiChiNhanh = enr.branch_id !== toClass.branch_id;
    if (!ft && denLop.ft) {
      /* Target như `raLenh` (LCa-2): Target GVCN ghi ở Lộ trình tiếp theo → khoá đang chạy (KCK giữ) → null (web hỏi). */
      const lt = conn.prepare('SELECT muc_tieu FROM lo_trinh_tiep_theo WHERE student_id = ? AND class_id = ?').get(sid, enr.class_id) as any;
      const khoa = cyc && !cyc.route && cungThangTarget(cyc.programme_code, toClass.programme_code) ? { target: cyc.target_score ?? null, kck: !!cyc.khong_cam_ket } : null;   // P13: chỉ cùng thang
      targetSan = targetLenFt({ lt: lt ? { mucTieu: lt.muc_tieu ?? null } : null, khoa });
      nguonTarget = targetSan === null ? null : typeof lt?.muc_tieu === 'number' ? 'gvcn' : 'khoa';
      /* R-C6: lệnh `cho` mang Target → giữ Target đó (như R-C3), chữ "(đã quyết)". */
      const lc = conn.prepare(`SELECT muc_tieu, khong_cam_ket FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`).get(sid) as any;
      if (lc && (lc.khong_cam_ket || typeof lc.muc_tieu === 'number')) { targetSan = ghepMucTieu(lc.muc_tieu, lc.khong_cam_ket); nguonTarget = 'quyet-dinh'; }
      /* MT0 thành đầu vào: MT0 đang có (giữa khoá `noiMt0VaoFt` mang theo); Cuối khoá, hoặc giữa khoá trước cửa sổ Chốt lộ trình (N347), thì `dongBoMt0` mở lại / tự xếp (`tuanMt0May`). */
      const m = cyc && !cyc.route ? conn.prepare(`SELECT status, ${TUAN_LUOT_SQL('assessment_attempts')} AS tuan FROM assessment_attempts WHERE cycle_id = ? AND kind = 'mt0' ORDER BY id DESC LIMIT 1`).get(cyc.id) as any : null;
      const tuanFinal = pr?.finalWeekStart ?? null;
      const cuoiKhoaCoMt0 = coMt0(tuLop.ma, 'fast_track') && (tuCuoiKhoa || (finalRoiMt0(tuanFinal) && mondayOf(homNay) < mocLoTrinh(tuanFinal!).nhacTu));
      if (m && (m.status !== 'cancelled' || cuoiKhoaCoMt0)) mt0 = { tuXep: null, dangO: m.status !== 'cancelled' && m.tuan ? tuanLich(m.tuan, homNay) : null };
      else if (!m && cuoiKhoaCoMt0) {
        const f = cyc ? tuanFinalCuaKhoa([cyc.id]).get(cyc.id) : null;
        const tuanCua = (vao: string | null) => { const w = tuanMt0May(tuanFinal, f && f.classId === enr.class_id ? f.cuoi : null, mondayOf(homNay), vao); return w && tuanLich(w, homNay); };
        /* N347: MT0 theo tuần vào FT đang chọn — tính sẵn cho mọi tuần chọn được, đổi tuần không gọi lại. */
        mt0 = { tuXep: tuanCua(null), ...(finalRoiMt0(tuanFinal) ? { theoTuan: Object.fromEntries(tuanXemTruoc(homNay, tuan).map((w) => [w, tuanCua(w)!])) } : {}) };
      }
    }
    if (ft && !denLop.ft && cyc) {
      const k = keHoachVeThuong(cyc);
      veThuong = { route: cyc.route ?? null, mt0: k.mt0 && { coDiem: k.mt0.coDiem, kyNang: k.mt0.kyNang }, mockHuy: k.mockHuy.map((x) => x.ten), giuDiem: k.giuDiem };
    }
    /* Fix M1: Case tự đóng = đúng phạm vi `closeCasesOnProgrammeSwitch` (chương trình cũ); Case khác đi theo em. Vài Case một em — `programmeOfCase` từng Case. */
    const ctDong = luat.dongCase === 'normal' ? 'band' : luat.dongCase === 'ft' ? 'ratio' : null;
    for (const c of openCases) if (ctDong && programmeOfCase({ ...c, cycle_id: c.eff_cycle_id ?? null }) === ctDong) seDong.add(c.id);
    khoi = dongKhiChuyen({
      nguonFt: ft, dichFt: denLop.ft, dichCp: !!toClass.moc_lap, khoa: luat.khoa, routeNguon: tenRoute(cyc ?? {}) ?? enr.route ?? null, routeDich: denLop.ft ? (ft && luat.khoa === 'giu' ? cyc?.route ?? enr.route : toClass.route ?? enr.route ?? 'LT1') : null,
      maNguon: tuLop.ma, mt0, target: targetSan === null || !nguonTarget ? null : { giaTri: targetSan, nguon: nguonTarget }, veThuong,
      soCase: ctDong ? seDong.size : openCases.length, dongCase: luat.dongCase, doiChiNhanh,
    });
  }
  /*
   * Rà #1879 (N56 ②): Lý do vẫn bắt buộc khi Head chọn KHÁC gợi ý Cuối khoá (PR-UXF-a Q1) — tính ĐÚNG như `raLenh` (`kiemDongLenh`) để web chỉ đòi
   * Lý do đúng ca máy chủ đòi. Chỉ lớp thường đã tới Cuối khoá + đã chọn lớp mới đọc gợi ý của MỘT em.
   */
  const canLyDo = !!huong && !ft && (huong.boiCanh === 'cuoi-khoa' || mocKetKhoa(pr, homNay).tuCuoiKhoa)
    && khacGoiY(huong.huong, cuoiKhoaTheoHocVien(enr.class_id, [sid]).get(sid)?.goiY);
  const truoc = ft ? conn.prepare(
    `SELECT c.code, c.is_fast_track FROM enrollments e JOIN classes c ON c.id = e.class_id
      WHERE e.student_id = ? AND e.id != ? ORDER BY e.started_at DESC, e.id DESC LIMIT 1`,
  ).get(sid, enr.id) as any : null;

  let lenhCho: any = null;
  return {
    hienTai: {
      lop: { id: enr.class_id, code: enr.code }, ma: (enr.programme_code ?? null) as ProgrammeCode | null,
      ft, chiNhanhId: enr.branch_id, route: (tenRoute(cyc ?? {}) ?? enr.route ?? null) as string | null,   // bấm thử Đợt 4: lộ trình của HV (như `routeNguon`), không của lớp
      tuanHoc: (() => {
        /* PR-UXF-a Q6 (Q31-11): FT không giới hạn tuần — "tuần học n" của EM (từ tuần bắt đầu lộ trình, bỏ tuần Tạm dừng), không mẫu số. */
        if (ft) {
          const th = cyc?.week_start ? tuanHocTai(cyc.week_start, homNay, khoangTamDung([sid])[sid] ?? []) : null;
          return th ? { tuan: th.tuan, tong: null as number | null, dangDung: th.dangDung } : null;
        }
        return pr?.currentWeek && pr.totalWeeks && pr.currentWeek >= 1 ? { tuan: pr.currentWeek as number | null, tong: pr.totalWeeks as number | null, dangDung: false } : null;
      })(),
    },
    caseMo: openCases.map((c) => ({
      id: c.id, title: c.title, category: c.category, owner: c.owner ?? null,
      seDong: seDong.has(c.id),
      goiY: toClassId ? (goiY.get(c.id) ?? null) : null,
    })),
    /** 43b: Case sang người khác khi chuyển; `moi` null = lớp mới chưa có ai, người cũ giữ. Case tự đóng, Case chưa có người, Case tạm (chưa là việc, N271) không kể. */
    caseDoiGv: toClassId ? openCases.filter((c) => c.owner && !c.tam && !seDong.has(c.id) && goiY.get(c.id)?.id !== c.owner_user_id)
      .map((c) => ({ mon: (c.topic ?? c.category) as string | null, ct: (enr.programme_code ?? null) as string | null, cu: c.owner as string, moi: goiY.get(c.id)?.ten ?? null })) : [],
    luat, canLuuY: openCases.length === 0, doiChiNhanh, canLyDo,
    /** PR-CL (B3): bối cảnh + hướng máy chủ sẽ ra lệnh; Target đã có khi Lên FT (`null` → web hiện ô Target); MT0; việc FT → thường. */
    boiCanh: huong?.boiCanh ?? null, huong: huong?.huong ?? null, targetSan, nguonTarget, mt0, veThuong,
    /** Đợt 53: false = ô Target không có KCK (người này không đặt được, HV chưa có KCK — cùng luật `raLenh`). */
    datKck: targetSan !== null || !!cyc?.khong_cam_ket || datKckKhiChuyen(p, { id: enr.class_id, branch_id: enr.branch_id }),
    khiChuyen: khoi.khiChuyen, canhBao: khoi.canhBao, seGiao,
    /** OV-11d (HV-13): tuần Final của lớp nguồn (lớp thường) — panel điền sẵn tuần vào lớp FT. */
    tuanFinal: (pr?.finalWeekStart ?? null) as string | null,
    /** Em FT có ghi danh ngay trước ở lớp thường → mã lớp đó ("tuần 1 · từ CP ELE 30"). */
    tuLopThuong: truoc && !truoc.is_fast_track ? (truoc.code as string) : null,
    /** N36: bậc vi phạm hiện tại khi em đang ở lộ trình lớp thường — > 0 thì panel hiện ô "Reset bậc vi phạm". FT: 0 (sau FT chuỗi luôn gãy). */
    bacYThuc: ft || cyc?.route ? 0 : trangThaiYThuc([sid], homNay).get(sid)?.bac ?? 0,
    /** PR-CT: lệnh đang chờ của em (nếu có) — panel mở ở chế độ sửa + Huỷ quyết định. */
    lenh: (() => {
      const l = lenhCho = conn.prepare(`SELECT id, huong, lop_dich_id, tuan_bat_dau, muc_tieu, khong_cam_ket, ngay_thi, ngay_xem_lai, ly_do, loi, han_gvcn, reset_bac, lop_nguon_id, boi_canh, nguoi_ra_lenh,
          (SELECT code FROM classes WHERE id = lop_dich_id) AS lop_ma, (SELECT full_name FROM users WHERE id = nguoi_ra_lenh) AS nguoi FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`).get(sid) as any;
      return l ? {
        id: l.id as number, huong: l.huong as string, lopDichId: (l.lop_dich_id ?? null) as number | null, tuan: l.tuan_bat_dau as string,
        lopMa: (l.lop_ma ?? null) as string | null, nguoi: (l.nguoi ?? null) as string | null,   // PR-84 (N291 C1): hàng HV ở chuyển nhiều nêu quyết định đang có
        mucTieu: ghepMucTieu(l.muc_tieu, l.khong_cam_ket), ngayThi: (l.ngay_thi ?? null) as string | null,
        lyDo: (l.ly_do ?? null) as string | null, loi: (l.loi ?? null) as string | null, hanGvcn: (l.han_gvcn ?? null) as string | null,
        resetBac: !!l.reset_bac,
        /** N286: quyết định Head chốt mà người xem không sửa / huỷ được → câu chỉ đường; panel chỉ hiện, không bày nút rồi 403. */
        khoa: khoaLenhNguoiKhac(p, l) ? LOI_LENH_HEAD : null,
      } : null;
    })(),
    /** PR-88 (N295 ㉔): mốc quyết định lúc mở panel — gửi lại khi lưu để báo trước khi lưu đè. */ moc: mocQuyetDinh(enr.class_id, lenhCho),
    /** PR-84 (N291 B3): đề xuất của GVCN đang chờ duyệt → panel Chuyển lớp điền sẵn lớp · tuần · lý do (đổi được). */
    deXuat: deXuatDangCho(sid, homNay),
    tuanChon: tuanChonDuoc(homNay),
    today: homNay,
  };
}

function deXuatDangCho(sid: number, homNay: string): { lopDichId: number | null; tuan: string | null; lyDo: string | null; nguoi: string | null } | null {
  const y = db().prepare(`SELECT y.ly_do, json_extract(y.du_lieu, '$.lopDichId') AS lop, json_extract(y.du_lieu, '$.tuan') AS tuan,
      (SELECT full_name FROM users WHERE id = y.nguoi_xin) AS nguoi FROM yeu_cau_duyet y
    WHERE y.trang_thai = 'cho' AND y.loai = 'de_xuat_chuyen_lop' AND y.doi_tuong_loai = 'student:chuyen-lop' AND y.doi_tuong_id = ?`).get(sid) as any;
  if (!y) return null;
  const tuan = typeof y.tuan === 'string' ? y.tuan : null;
  /* Tuần đã qua như lúc duyệt thẻ (`tuanDuyet`): "Ngay hôm nay" gửi hôm trước → hôm nay; tuần cũ → để panel chọn. */
  return { lopDichId: typeof y.lop === 'number' ? y.lop : null, tuan: tuan && tuan < homNay ? (mondayOf(tuan) !== tuan ? homNay : null) : tuan, lyDo: y.ly_do ?? null, nguoi: y.nguoi ?? null };
}

// ---------------------------------------------------------------- Chuyển tiếp CẢ LỚP (Task 5, Q20 — ghi theo nhóm)

export type DongCaLop = {
  sid: number; huong: 'len_lop' | 'hoc_lai' | 'fast_track';
  toClassId: number; toClass: { ma: ProgrammeCode | null; ft: boolean; branchId: number; code: string; route?: string | null };
  mucTieu?: number | null;
  thangThi?: string | null;
  /** N36: lộ trình mới mở chuỗi đếm thang Ý thức mới. */ resetBac?: boolean;
};

/**
 * ÁP DỤNG "lên lớp / học lại / sang Fast Track" cho CẢ LÔ học viên của một lớp đã hết khoá —
 * ghi THEO NHÓM (Q20), không một câu SQL nào lặp theo từng em, TRỪ `closeCasesOnProgrammeSwitch`
 * của những em sang FT (ngoại lệ duy nhất được phép, S17).
 *
 * Mọi dòng trong `dongs` đứng CÙNG lớp nguồn (`boiCanh = 'cuoi-khoa'`, từ luôn là lớp thường) —
 * nên `luatDoiLop` luôn ra `khoa = 'dong-mo'` bất kể lớp chuyển đến: bài đã tới tuần Ở LẠI lớp cũ (Q12, N71),
 * bài chưa tới huỷ (N540 ①, `huyBaiChuaToi`).
 */
export function apDungCaLop(p: Principal, o: {
  fromClass: { id: number; code: string };
  ngay: string;
  dongs: DongCaLop[];
}): void {
  if (!o.dongs.length) return;
  const conn = db();
  const now = nowIso();

  // 1) Đóng enrollment cũ — nhóm theo end_kind (tối đa 3 câu, không phụ thuộc số em).
  for (const huong of ['len_lop', 'hoc_lai', 'fast_track'] as const) {
    const ids = o.dongs.filter((d) => d.huong === huong).map((d) => d.sid);
    if (!ids.length) continue;
    const endKind = huong === 'fast_track' ? 'sang_ft' : huong;
    const ph = ids.map(() => '?').join(',');
    conn
      .prepare(
        `UPDATE enrollments SET status = 'transferred', ended_at = ?, end_kind = ?
          WHERE class_id = ? AND status = 'active' AND student_id IN (${ph})`,
      )
      .run(o.ngay, endKind, o.fromClass.id, ...ids);
  }

  // 2) Mở enrollment mới — MỘT INSERT nhiều dòng.
  {
    const rows = o.dongs.map(() => '(?,?,\'active\',?,?)').join(',');
    const params = o.dongs.flatMap((d) => [d.sid, d.toClassId, o.ngay, now]);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES ${rows}`).run(...params);
  }

  // 3) students.branch_id — nhóm theo chi nhánh đích (thường chỉ 1). OV-13j: chi nhánh cũ đọc trước (MỘT câu mỗi lô) cho nhật ký từng em.
  const cnCu = new Map<number, number | null>();
  theoLo(o.dongs.map((d) => d.sid), (lo, ph) => {
    for (const r of conn.prepare(`SELECT id, branch_id FROM students WHERE id IN (${ph})`).all(...lo) as any[]) cnCu.set(r.id, r.branch_id);
  });
  {
    const byBranch = new Map<number, number[]>();
    for (const d of o.dongs) {
      if (!byBranch.has(d.toClass.branchId)) byBranch.set(d.toClass.branchId, []);
      byBranch.get(d.toClass.branchId)!.push(d.sid);
    }
    for (const [branchId, ids] of byBranch) {
      const ph = ids.map(() => '?').join(',');
      conn.prepare(`UPDATE students SET branch_id = ? WHERE id IN (${ph})`).run(branchId, ...ids);
    }
  }
  /* CV-LOI: Case chưa có người phụ trách của các em → gán theo lớp mới, cùng giao dịch (ponytail: một lô ≤ cỡ một lớp, dưới trần 900 tham số). */
  /* N140: em sang FT — gán SAU khi giữ / đóng Case lớp thường (bước 6), không giao Case sắp đóng cho GV FT. */
  const diFt = new Set(o.dongs.filter((d) => d.huong === 'fast_track').map((d) => d.sid));
  const ganTruoc = o.dongs.map((d) => d.sid).filter((sid) => !diFt.has(sid));
  if (ganTruoc.length) ganChuCaseThieu({ studentIds: ganTruoc, actorId: p.userId, luc: now, ngay: o.ngay });   // rỗng = quét cả hệ thống → không gọi   // N83: mốc = ngày chuyển của lô
  /* GV-1 (N58, 2 · 7): như chuyển lớp một em — cả lô một lượt. */
  sauDoiChiNhanhEm(o.dongs.map((d) => d.sid), p.userId, o.dongs.filter((d) => cnCu.get(d.sid) !== d.toClass.branchId).map((d) => d.sid), cnCu);

  /* PR-NT (chủ sản phẩm 04/10): lên lớp / học lại lớp thường giữ Target + Dự kiến thi — đọc khoá cũ MỘT câu trước khi đóng. */
  const khoaCu = new Map<number, any>();
  theoLo(o.dongs.map((d) => d.sid), (lo, ph) => {
    for (const c of conn.prepare(`SELECT id, student_id, target_score, khong_cam_ket, exam_month, exam_date, exam_period_id, programme_code, so_mt,
                                          thi_that_l, thi_that_r, thi_that_w, thi_that_s, thi_that_ngay, thi_that_khong_thi FROM learning_cycles
                                   WHERE status = 'active' AND student_id IN (${ph})`).all(...lo) as any[]) khoaCu.set(c.student_id, c);
  });

  // 4) Đóng khoá đang chạy — MỘT UPDATE (mọi dòng ở đây đều dong-mo).
  const dongTheoLyDo = new Map<'len_lop' | 'hoc_lai' | 'sang_ft', number[]>();
  {
    const sids = o.dongs.map((d) => d.sid);
    const ph = sids.map(() => '?').join(',');
    /* PR-TK: id các lộ trình đang chạy lấy TRƯỚC câu UPDATE, rồi ghi bản chụp MỘT lần cho cả lô (nhóm theo lý do: một lô có thể trộn lên lớp / học lại / sang FT). */
    const huongCua = new Map(o.dongs.map((d) => [d.sid, d.huong]));
    theoLo(sids, (lo, ph2) => {
      for (const r of conn.prepare(`SELECT id, student_id FROM learning_cycles WHERE status = 'active' AND student_id IN (${ph2})`).all(...lo) as any[]) {
        const h = huongCua.get(r.student_id);
        const lyDo = h === 'fast_track' ? 'sang_ft' : h!;
        dongTheoLyDo.set(lyDo, [...(dongTheoLyDo.get(lyDo) ?? []), r.id as number]);
      }
    });
    conn.prepare(`UPDATE learning_cycles SET status = 'completed', ended_at = ? WHERE student_id IN (${ph}) AND status = 'active'`)
      .run(o.ngay, ...sids);
  }

  // 5) Mở khoá mới — đọc seq theo lô (MỘT câu), rồi MỘT INSERT nhiều dòng.
  let ftMoiCua = new Map<number, number>();
  const tgMoi = new Map<number, ReturnType<typeof doiTg>>();
  {
    const sids = o.dongs.map((d) => d.sid);
    const ph = sids.map(() => '?').join(',');
    const seqRows = conn
      .prepare(`SELECT student_id, MAX(seq) n FROM learning_cycles WHERE student_id IN (${ph}) GROUP BY student_id`)
      .all(...sids) as any[];
    const seqOf = new Map(seqRows.map((r) => [r.student_id, r.n as number]));
    const toClassIds = [...new Set(o.dongs.map((d) => d.toClassId))];
    const ph2 = toClassIds.map(() => '?').join(',');
    const toClassRows = conn.prepare(`SELECT id, start_period_id FROM classes WHERE id IN (${ph2})`).all(...toClassIds) as any[];
    const startPeriodOf = new Map(toClassRows.map((r) => [r.id, r.start_period_id as number | null]));
    /* Cùng một ngày hiệu lực cho cả lớp — chỉ cần MỘT lần ensurePeriod cho mọi em sang FT. */
    const ftPeriodId = o.dongs.some((d) => d.toClass.ft) ? ensurePeriod(mondayOf(o.ngay)).id : null;

    /* PR-DUYET (T44): target chỉ nhận khi sang FT (bắt buộc có) hoặc người gọi có `cycle.edit` — như Chuyển lớp một em. */
    /* Mọi em cùng MỘT lớp nguồn → kiểm quyền một lần theo lớp (không truy vấn theo từng em, Q20). */
    const coSuaTarget = can(p, PERMISSIONS.CYCLE_EDIT, { classId: o.fromClass.id });
    /* FT→FT cũng nhận target: chỉ QL/QT gọi được (CYCLE_EDIT), vô hại — rà #117 (PR-Dọn VN03). */
    const params = o.dongs.map((d) => {
      /* P13: mục tiêu lệnh (band) và Target khoá cũ chỉ chép khi cùng thang (`cungThangTarget`). */
      const mucTieu = (d.toClass.ft || coSuaTarget) && cungThangTarget(null, d.toClass.ma) ? d.mucTieu ?? null : null;
      const cu0 = d.toClass.ft ? null : khoaCu.get(d.sid);   // lớp nguồn luôn là lớp thường → sang lớp thường thì giữ Target
      const cu = cu0 && cungThangTarget(cu0.programme_code, d.toClass.ma) ? cu0 : null;
      /* PR-LCb (§7): Dự kiến thi giữ ở mọi chiều (cả Lên FT) khi lệnh không mang tháng thi. */
      const thiCu = khoaCu.get(d.sid);
      const giuThi = !!thiCu && !d.thangThi;
      const dv = d.toClass.ft && thiCu && cungThangTarget(thiCu.programme_code, d.toClass.ma) ? dauVaoThiThat(thiCu) : null;   // N153 ④ (N12): sang FT, khoá cũ có KQ thi thật → đầu vào lộ trình FT; không có thì MT0 lo (`noiMt0VaoFt`)
      return [
        d.sid, (seqOf.get(d.sid) ?? 0) + 1, d.toClass.ft ? (d.toClass.route ?? 'LT1') : null, d.toClass.ma,
        mucTieu ?? cu?.target_score ?? null, mucTieu == null && cu?.khong_cam_ket ? 1 : 0,
        giuThi ? thiCu.exam_month ?? null : d.thangThi ? d.thangThi.slice(0, 7) : null, giuThi ? thiCu.exam_date ?? null : d.thangThi && d.thangThi.length === 10 ? d.thangThi : null, giuThi ? thiCu.exam_period_id ?? null : null,
        d.toClass.ft ? ftPeriodId : (startPeriodOf.get(d.toClassId) ?? null), o.ngay, 'active', now, d.resetBac ? 1 : 0,
        dv?.score ?? null, dv?.l ?? null, dv?.r ?? null, dv?.w ?? null, dv?.s ?? null, dv?.source ?? null, dv?.note ?? null,
        thiCu?.so_mt ?? null,   // Đợt 36a: Số lượng MT đi theo HV (lớp nguồn luôn là lớp thường)
      ];
    });
    /* OV-13o: Target / KCK lộ trình mới so với khoá cũ — cho nhật ký Chuyển lớp từng em (cột 5, 6 của dòng chèn). */
    o.dongs.forEach((d, i) => tgMoi.set(d.sid, doiTg(khoaCu.get(d.sid), { target_score: params[i][4] as number | null, khong_cam_ket: params[i][5] as number })));
    /* 22 cột/em: `chenNhieuDong` tự chia lô theo trần tham số. */
    chenNhieuDong(
      `INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, khong_cam_ket, exam_month, exam_date, exam_period_id,
                                    start_period_id, started_at, status, created_at, reset_bac_y_thuc,
                                    baseline_score, baseline_listening, baseline_reading, baseline_writing, baseline_speaking, baseline_source, baseline_note, so_mt)`, params);
    /* M1: em sang FT có lịch MT mặc định. INSERT nhiều dòng không trả id → đọc lại MỘT câu; tạo lượt theo lô (PR-TOC). */
    const ftSids = o.dongs.filter((d) => d.toClass.ft).map((d) => d.sid);
    if (ftSids.length) {
      const ftCycles = conn.prepare(
        `SELECT id, student_id FROM learning_cycles WHERE student_id IN (${ftSids.map(() => '?').join(',')}) AND status = 'active' AND route IS NOT NULL`,
      ).all(...ftSids) as any[];
      taoMtMacDinhLo(ftCycles.map((c) => ({ cycleId: c.id })), { actorUserId: p.userId });
      ftMoiCua = new Map(ftCycles.map((c) => [c.student_id as number, c.id as number]));
    }
    /* PR-LT2a M1b: em sang lớp thường (Chuyển tiếp lớp) tự có bài Giữa khoá / Cuối khoá — MỘT câu đọc lại lộ trình mới + tạo theo lô. */
    const thuongSids = o.dongs.filter((d) => !d.toClass.ft).map((d) => d.sid);
    if (thuongSids.length) {
      const cyc = conn.prepare(
        `SELECT id FROM learning_cycles WHERE student_id IN (${thuongSids.map(() => '?').join(',')}) AND status = 'active' AND route IS NULL`,
      ).all(...thuongSids) as any[];
      taoBaiThuongMacDinh(cyc.map((c) => c.id as number), p.userId, o.ngay);
    }
  }

  huyBaiChuaToi(p.userId, [...khoaCu.values()].map((c) => c.id as number), o.ngay);
  // 5b) PR-MT0 (T5b): sang FT → MT0 thành mốc đầu vào lộ trình FT mới; hướng khác → MT0 chưa điểm huỷ. Theo lô.
  noiMt0VaoFt(p.userId, o.dongs.map((d) => ({ sid: d.sid, cuCycleId: khoaCu.get(d.sid)?.id ?? null, ftCycleId: ftMoiCua.get(d.sid) ?? null, ngay: o.ngay })));
  /* PR-TK: bản chụp MỘT lần cho cả lô (nhóm theo lý do). PR-MT0: SAU bước 5b — MT0 đã thành đầu vào FT không nằm trong bản chụp khoá cũ. */
  for (const [lyDo, ids] of dongTheoLyDo) ghiBanChup(conn, ids, { lyDo, ngay: o.ngay, lopId: o.fromClass.id });

  // 6) Case: chỉ em sang FT đóng Case lớp thường — ngoại lệ per-em DUY NHẤT được phép (S17).
  /* PR-TOC: lọc trước MỘT câu — chỉ em còn Case mở / tín hiệu chờ mới đi từng em (em không có gì thì hàm đóng vốn không làm gì). */
  const sangFt = o.dongs.filter((d) => d.huong === 'fast_track').map((d) => d.sid);
  const coViecMo = new Set<number>();
  theoLo(sangFt, (lo, ph) => {
    for (const r of conn.prepare(
      `SELECT COALESCE(sc.student_id, a.student_id) AS sid FROM sos_cases sc LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
        WHERE sc.status != 'done' AND COALESCE(sc.student_id, a.student_id) IN (${ph})
       UNION SELECT student_id FROM case_signals WHERE status = 'pending' AND student_id IN (${ph})`).all(...lo, ...lo) as any[]) {
      coViecMo.add(r.sid);
    }
  }, THAM_SO_TOI_DA / 2);
  for (const sid of sangFt) {
    if (coViecMo.has(sid)) closeCasesOnProgrammeSwitch(p.userId, sid, 'ft', o.ngay);
  }
  const ganFt = sangFt.filter((sid) => coViecMo.has(sid));
  if (ganFt.length) ganChuCaseThieu({ studentIds: ganFt, actorId: p.userId, luc: now, ngay: o.ngay });

  // 6b) PR-LT2b: Cuối khoá — Case đi theo em (lớp thường → lớp thường) + bổ trợ miễn phí, Trao đổi với PH về kết quả Test, Tutor FT. Sau bước 6 (Case FT đã đóng).
  if (isRatioClass(o.fromClass.id)) {
    sauChuyenCuoiKhoa(p, o.dongs.map((d) => ({ sid: d.sid, fromClassId: o.fromClass.id, toClassId: d.toClassId, toFt: d.toClass.ft, huong: d.huong, ngay: o.ngay })));
  }
  kyMoiKhiDoiLop(o.dongs.map((d) => d.sid), o.ngay);   // Đợt 39b-3: như Chuyển lớp một em
  /* N215: bài Progress ở lại lớp cũ (Q12) — Trao đổi với PH chưa làm của bài đó rút (TVV báo theo lớp em đang học). */
  rutBaoPhRoiLop({ studentIds: o.dongs.map((d) => d.sid) });
  nhacNhoTheoLoTrinh(o.dongs.map((d) => d.sid));   // N301

  // 7) Hành trình — MỘT INSERT nhiều dòng.
  {
    const rows = o.dongs.map(() => '(?,?,?,?,NULL,NULL,?,?)').join(',');
    const params = o.dongs.flatMap((d) => [
      d.sid, 'promote', o.ngay,
      d.huong === 'fast_track' ? `Lên FT ${d.toClass.code}`
        : d.huong === 'hoc_lai' ? `Học lại ${d.toClass.code}` : `Lên lớp ${d.toClass.code}`,
      p.userId, now,
    ]);
    conn
      .prepare(
        `INSERT INTO journey_events (student_id, event_type, event_date, title, ref_table, ref_id, created_by, created_at)
         VALUES ${rows}`,
      )
      .run(...params);
  }
  /* OV-13j: mỗi em một dòng nhật ký Chuyển lớp (lớp + chi nhánh nếu đổi) — MỘT câu. */
  writeAuditLo(o.dongs.map((d) => ({
    actorUserId: p.userId, action: 'student.transfer', entityType: 'student', entityId: d.sid, entityLabel: d.toClass.code,
    before: { classId: o.fromClass.id, ...doiCn(cnCu.get(d.sid) ?? null, d.toClass.branchId).truoc, ...tgMoi.get(d.sid)?.truoc },
    after: { classId: d.toClassId, huong: d.huong, ...doiCn(cnCu.get(d.sid) ?? null, d.toClass.branchId).sau, ...tgMoi.get(d.sid)?.sau },
  })));
}

/**
 * Tạm dừng học (bảo lưu) cả lô — MỘT UPDATE học viên, ghi `end_reason` THEO NHÓM lý do (số nhóm bị chặn bởi số
 * lý do KHÁC NHAU trong lô, không phải theo từng em), MỘT INSERT hành trình. Ghi `created_by`
 * đúng người bấm xác nhận (sửa sau rà PR #86, vấn đề 7c — trước đây ghi NULL).
 */
export function apDungBaoLuuCaLop(p: Principal, o: { fromClassId: number; ngay: string; dongs: { sid: number; lyDo: string }[] }): void {
  if (!o.dongs.length) return;
  const conn = db();
  const now = nowIso();
  const ids = o.dongs.map((d) => d.sid);
  const ph = ids.map(() => '?').join(',');
  /* Rà #2219 P1-2 (Lưu trữ, chủ SP 26/11): Tạm dừng cả lớp = vào Lưu trữ như Tạm dừng một em — `archived_at`, đóng việc, nhật ký đủ để Hoàn tác Tạm dừng. */
  const ghiDanhDung = new Map<number, number[]>();
  for (const e of conn.prepare(`SELECT id, student_id FROM enrollments WHERE class_id = ? AND status = 'active' AND student_id IN (${ph})`).all(o.fromClassId, ...ids) as any[])
    (ghiDanhDung.get(e.student_id) ?? ghiDanhDung.set(e.student_id, []).get(e.student_id)!).push(e.id);
  conn.prepare(`UPDATE students SET status = 'inactive', archived_at = ? WHERE id IN (${ph})`).run(o.ngay, ...ids);
  const byLyDo = new Map<string, number[]>();
  for (const d of o.dongs) {
    if (!byLyDo.has(d.lyDo)) byLyDo.set(d.lyDo, []);
    byLyDo.get(d.lyDo)!.push(d.sid);
  }
  for (const [lyDo, sids] of byLyDo) {
    const ph2 = sids.map(() => '?').join(',');
    conn
      .prepare(
        `UPDATE enrollments SET status = 'paused', end_kind = 'bao_luu', end_reason = ?
          WHERE class_id = ? AND status = 'active' AND student_id IN (${ph2})`,
      )
      .run(lyDo, o.fromClassId, ...sids);
  }
  const rows = o.dongs.map(() => '(?,?,?,?,NULL,NULL,?,?)').join(',');
  const params = o.dongs.flatMap((d) => [d.sid, 'pause', o.ngay, `Tạm dừng học (bảo lưu) — ${d.lyDo}`, p.userId, now]);
  const mocId = new Map<number, number>();
  for (const r of conn
    .prepare(
      `INSERT INTO journey_events (student_id, event_type, event_date, title, ref_table, ref_id, created_by, created_at)
       VALUES ${rows} RETURNING id, student_id`,
    )
    .all(...params) as any[]) mocId.set(r.student_id, r.id);
  /* OV-13j: mỗi em một dòng nhật ký Tạm dừng — MỘT câu; kèm ghi danh dừng + mốc + việc đã đóng (rà #2219 P1-2) → "Hoàn tác Tạm dừng" từng em. */
  writeAuditLo(o.dongs.map((d) => ({
    actorUserId: p.userId, action: 'student.status', entityType: 'student', entityId: d.sid,
    before: { status: 'active', archivedAt: null },
    after: { status: 'inactive', date: o.ngay, reason: d.lyDo, archivedAt: o.ngay, ghiDanhDung: ghiDanhDung.get(d.sid) ?? [], journeyId: mocId.get(d.sid),
      dongLuuTru: dongViecLuuTru(p.userId, d.sid, o.ngay, 'luu_tru') },
  })));
  ghiSoHocVien(ids);   // SỔ NGHĨA VỤ: em tạm dừng từ ngày này
  baoTrongLo('tam_dung', p.userId, ...ids);   // N539 ⑳: một tin cho cả lô
}
