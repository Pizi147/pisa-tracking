/**
 * BÀN GIAO ĐỔI GV (PR-B, đặc tả 2026-10-30-phan-cong-gv-design.md mục 2.7, 2b). Lần lưu phân công (`luuPhanCong`) có cặp A → B (ô tích "Tạo việc
 * bàn giao") → việc của A: mỗi em một góp ý mỗi cột (kỹ năng / GVCN), hạn 5 ngày từ khi tạo. Cùng (lớp, A, hiệu lực) đang mở → MỘT việc nhiều cột.
 * Đổi tiếp trước khi A xong (B → C) → cột đổi người nhận; về lại A → cột huỷ. A đã nghỉ → GVCN lớp viết; chính GVCN nghỉ → QL chi nhánh.
 * Ba bảng riêng (`migrate/prBanGiaoGv.ts`) — không đụng `ban_giao_mon` của chuyển lớp.
 */
import { DS_JSON, db, theoLoJson, tx } from '../db.ts';
import { dongBoViecChinh } from '../worklist/tuyenChinh.ts';
import {
  CO_PHIEU_SQL, LAN_QUAY_LAI_SQL, PERMISSIONS, hanViecBanGiaoGv, laCapBanGiao, nguoiVietBanGiao, nhanCotBg, kyHieuKyNang, tenMon,
  type PhieuBanGiaoGvDto, type SlotPhanCong, type TuDien, soTenViet } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { boVaiBpxl, boVaiCx, can, type Principal } from '../permissions.ts';
import { writeAudit } from '../platform/audit.ts';
import { HOAN_TAC_PHUT, type GhiDao } from '../platform/ghiDao.ts';
import { HV_DANG_HOC_SQL } from '../students/tamDung.ts';
import { CON_LAM } from '../worklist/hieuLuc.ts';
import { addDays, badRequest, chuTuDo, conflict, daHuy, forbidden, loi, notFound, nowIso } from '../util.ts';
import { docIds, giuChuMoi, tuDienTheoLo } from './banGiao.ts';
import { coTheRaLenh } from './quyenChuyenLop.ts';
import { phanLoaiNguoi } from './phanCongGv.ts';

const inHang = (n: number) => Array.from({ length: n }, () => '?').join(',');

export type DoiBg = { id: number; khoa: string; nguoiCu: number | null; nguoiMoi: number | null; hieuLuc: string; taoBanGiao: boolean };

/** Hạn việc: 5 ngày tính cả ngày tạo; hiệu lực "Từ tuần" sau → tính từ hiệu lực (PTA 30/10: không quá hạn trước khi đổi người). */
const hanViec = (hieuLuc: string, h = demoToday()) => hanViecBanGiaoGv(hieuLuc, h);   // PR-08 (B3-04): cùng hàm hộp Lưu

/** Việc hết cột đang mở → `huy` (góp ý đã viết giữ làm lịch sử). */
function dongViecHetCot(ids: readonly number[], g: GhiDao) {
  if (!ids.length) return;
  const dk = `id IN (${inHang(ids.length)}) AND trang_thai = 'mo' AND NOT EXISTS (SELECT 1 FROM ban_giao_gv_mon m WHERE m.ban_giao_id = ban_giao_gv.id AND m.trang_thai = 'mo')`;
  g.sua('ban_giao_gv', dk, ...ids);
  db().prepare(`UPDATE ban_giao_gv SET trang_thai = 'huy' WHERE ${dk}`).run(...ids);
}

/**
 * ĐỒNG BỘ VIỆC BÀN GIAO với các dòng đổi vừa chèn của MỘT lớp — gọi trong tx của `luuPhanCong`, sau khi chèn `doi_phan_cong`, trước khi áp.
 * `thay` = id lịch chờ vừa huỷ vì lần đổi sau (cùng ô). Mọi dòng sửa được `g` chụp (Hoàn tác); dòng thêm do nơi gọi theo dõi. Trả số việc mới.
 * ① cột trỏ lịch chờ vừa bị thay → theo lần đổi mới cùng ô của cùng GV cũ (A → C), không có thì huỷ.
 * ② người nhận của cột bị đổi tiếp NGAY (B → C) → cột đổi người nhận; B → A (về lại) hoặc B → Chưa có → cột huỷ.
 * ③ cặp A → B còn lại có ô tích → thêm cột vào việc đang mở (lớp, A, hiệu lực), không có thì tạo việc.
 */
export function dongBoViecBanGiao(p: Principal, o: { classId: number; ct: string | null; slotsTruoc: readonly SlotPhanCong[]; doi: DoiBg[]; thay?: readonly number[];
  duocXep?: ReadonlyMap<number, 'nghi' | 'ngoai-cn' | null>;
  /** Lưu nhiều lớp: ngày nghiệp vụ + cột / việc đang mở của lớp, đã đọc MỘT lần cho cả lô (`docBanGiaoLo`). */
  san?: { homNay: string; cot: readonly any[]; viecMo: readonly { id: number; nguoi_cu: number; hieu_luc: string }[] } }, g: GhiDao): number {
  const conn = db();
  const homNay = o.san?.homNay ?? demoToday();
  const cot = o.san?.cot ?? conn.prepare(
    `SELECT m.id, m.ban_giao_id, m.mon, m.nguoi_moi, m.doi_id, b.nguoi_cu AS bg_cu, b.hieu_luc AS bg_hl FROM ban_giao_gv_mon m JOIN ban_giao_gv b ON b.id = m.ban_giao_id
      WHERE b.class_id = ? AND b.trang_thai = 'mo' AND m.trang_thai = 'mo'`,
  ).all(o.classId) as any[];
  const daDung = new Set<number>();
  const viecCham = new Set<number>();
  const doiCot = (c: any, d: DoiBg | null) => {
    g.sua('ban_giao_gv_mon', 'id = ?', c.id);
    if (d) conn.prepare(`UPDATE ban_giao_gv_mon SET nguoi_moi = ?, doi_id = ? WHERE id = ?`).run(d.nguoiMoi, d.id, c.id);
    else conn.prepare(`UPDATE ban_giao_gv_mon SET trang_thai = 'huy' WHERE id = ?`).run(c.id);
    viecCham.add(c.ban_giao_id);
  };
  for (const c of cot) {
    if (o.thay?.includes(c.doi_id)) {
      const d = o.doi.find((x) => x.khoa === c.mon && x.nguoiCu === c.bg_cu);
      if (d) daDung.add(d.id);
      doiCot(c, d && laCapBanGiao(d) && d.taoBanGiao ? d : null);
      /* Lịch bị thay bằng lịch khác tuần → việc theo hiệu lực (và hạn) của lịch mới. */
      if (d && d.hieuLuc !== c.bg_hl) {
        g.sua('ban_giao_gv', 'id = ?', c.ban_giao_id);
        conn.prepare(`UPDATE ban_giao_gv SET hieu_luc = ?, han = ? WHERE id = ?`).run(d.hieuLuc, hanViec(d.hieuLuc, homNay), c.ban_giao_id);
      }
      continue;
    }
    /* ponytail: chỉ đổi tiếp NGAY mới đổi người nhận; B → C từ tuần sau giữ B tới khi áp (huỷ lịch đó không phải dò ngược cột). */
    const d = o.doi.find((x) => x.khoa === c.mon && x.nguoiCu === c.nguoi_moi && x.hieuLuc <= homNay);
    if (!d) continue;
    daDung.add(d.id);
    doiCot(c, d.nguoiMoi !== null && d.nguoiMoi !== c.bg_cu ? d : null);
  }
  dongViecHetCot([...viecCham], g);

  /* B vừa nhận lớp (cột đang mở trỏ B) không có gì để bàn giao — không tạo việc B → C. */
  const nhanCot = new Set(cot.map((c) => `${c.mon}|${c.nguoi_moi}`));
  const cap = o.doi.filter((d) => laCapBanGiao(d) && d.taoBanGiao && !daDung.has(d.id) && !nhanCot.has(`${d.khoa}|${d.nguoiCu}`));
  if (!cap.length) return 0;

  /* Ai viết: GV cũ đã nghỉ → GVCN (GVCN của bức tranh TRƯỚC lần lưu); người không có trong bản đồ ứng viên chi nhánh → phân loại một câu. */
  const gvcn = o.slotsTruoc.find((s) => s.isCore)?.userId ?? null;
  const ids = [...new Set([...cap.map((d) => d.nguoiCu!), ...(gvcn !== null ? [gvcn] : [])])];
  const phanLoai = phanLoaiNguoi(ids.filter((id) => !o.duocXep?.has(id)));
  const nghi = (id: number) => (o.duocXep?.has(id) ? o.duocXep.get(id) : phanLoai.get(id)?.loai) === 'nghi';

  const luc = nowIso();
  let moi = 0;
  const nhom = new Map<string, DoiBg[]>();
  for (const d of cap) nhom.set(`${d.nguoiCu}|${d.hieuLuc}`, [...(nhom.get(`${d.nguoiCu}|${d.hieuLuc}`) ?? []), d]);
  for (const ds of nhom.values()) {
    const { nguoiCu, hieuLuc } = ds[0];
    /* Việc đã đọc sẵn chỉ dùng được khi chưa có việc nào của lớp bị đóng (`dongViecHetCot`) trong lần này. */
    let bg = (o.san && !viecCham.size
      ? o.san.viecMo.filter((v) => v.nguoi_cu === nguoiCu && v.hieu_luc === hieuLuc).sort((a, b) => b.id - a.id)[0]
      : conn.prepare(`SELECT id FROM ban_giao_gv WHERE class_id = ? AND nguoi_cu = ? AND hieu_luc = ? AND trang_thai = 'mo' ORDER BY id DESC LIMIT 1`)
        .get(o.classId, nguoiCu, hieuLuc) as any)?.id as number | undefined;
    if (!bg) {
      const viet = nguoiVietBanGiao({ cuNghi: nghi(nguoiCu!), nguoiCu: nguoiCu!, gvcn, gvcnNghi: gvcn !== null && nghi(gvcn) });
      bg = Number(conn.prepare(
        `INSERT INTO ban_giao_gv (class_id, nguoi_cu, nguoi_lam, hieu_luc, han, trang_thai, tao_luc, tao_boi) VALUES (?,?,?,?,?, 'mo', ?, ?)`,
      ).run(o.classId, nguoiCu, viet.id, hieuLuc, hanViec(hieuLuc, homNay), luc, p.userId).lastInsertRowid);
      moi += 1;
    }
    for (const d of ds) {
      conn.prepare(`INSERT INTO ban_giao_gv_mon (ban_giao_id, mon, nguoi_moi, doi_id, trang_thai) VALUES (?,?,?,?, 'mo')`).run(bg, d.khoa, d.nguoiMoi, d.id);
    }
  }
  return moi;
}

/**
 * Đợt 61 (K5): GV cũ đã viết góp ý, Head đổi GV về rồi đổi lại → cột vừa mở (trỏ `doiIds`) lấy chữ đã viết ở phiếu khác của cùng lớp, cùng GV cũ, cùng môn;
 * chữ mới hơn thắng, giữ người viết và ngày viết. Nhận xét chung chỉ điền khi còn trống. Gọi sau `dongBoViecBanGiao`, một lần cho cả lô; `g` chụp để Hoàn tác.
 */
export function mangChuBanGiao(doiIds: readonly number[], g: GhiDao): void {
  const conn = db(), ids = JSON.stringify(doiIds);
  const phieu = JSON.stringify((conn.prepare(
    `SELECT DISTINCT b.id FROM ban_giao_gv_mon m JOIN ban_giao_gv b ON b.id = m.ban_giao_id JOIN ban_giao_gv cu ON cu.class_id = b.class_id AND cu.nguoi_cu = b.nguoi_cu AND cu.id != b.id
      WHERE m.doi_id IN (${DS_JSON}) AND m.trang_thai = 'mo'`).all(ids) as { id: number }[]).map((r) => r.id));
  if (phieu === '[]') return;
  const cua = `ban_giao_id IN (${DS_JSON})`;
  g.sua('ban_giao_gv_em', cua, phieu);
  g.sua('ban_giao_gv', `id IN (${DS_JSON})`, phieu);
  g.theoDoi('ban_giao_gv_em', cua, [phieu], () => conn.prepare(
    `INSERT INTO ban_giao_gv_em (ban_giao_id, student_id, mon, noi_dung, nguoi_ghi, dien_thay, ghi_luc)
     SELECT b.id, e.student_id, e.mon, e.noi_dung, e.nguoi_ghi, e.dien_thay, e.ghi_luc FROM ban_giao_gv_mon m JOIN ban_giao_gv b ON b.id = m.ban_giao_id
       JOIN ban_giao_gv cu ON cu.class_id = b.class_id AND cu.nguoi_cu = b.nguoi_cu AND cu.id != b.id JOIN ban_giao_gv_em e ON e.ban_giao_id = cu.id AND e.mon = m.mon
      WHERE m.doi_id IN (${DS_JSON}) AND m.trang_thai = 'mo' ORDER BY e.ghi_luc, e.id
     ON CONFLICT (ban_giao_id, student_id, mon) DO UPDATE SET noi_dung = excluded.noi_dung, nguoi_ghi = excluded.nguoi_ghi, dien_thay = excluded.dien_thay, ghi_luc = excluded.ghi_luc
       WHERE excluded.ghi_luc > ghi_luc`).run(ids));
  conn.prepare(
    `UPDATE ban_giao_gv SET nhan_xet_chung = (SELECT cu.nhan_xet_chung FROM ban_giao_gv cu WHERE cu.class_id = ban_giao_gv.class_id AND cu.nguoi_cu = ban_giao_gv.nguoi_cu AND cu.nhan_xet_chung IS NOT NULL
        AND EXISTS (SELECT 1 FROM ban_giao_gv_mon a JOIN ban_giao_gv_mon c ON c.mon = a.mon WHERE a.ban_giao_id = cu.id AND c.ban_giao_id = ban_giao_gv.id AND c.trang_thai = 'mo') ORDER BY cu.id DESC LIMIT 1)
      WHERE id IN (${DS_JSON}) AND nhan_xet_chung IS NULL`).run(phieu);
  g.boKhongDoi('ban_giao_gv_em');
  g.boKhongDoi('ban_giao_gv');
}

/** Lưu nhiều lớp: cột đang mở + việc đang mở của các lớp — hai câu cho cả lô (thay vì hai câu mỗi lớp). */
export function docBanGiaoLo(classIds: readonly number[]) {
  const conn = db();
  const lop = inHang(classIds.length);
  const cot = new Map<number, any[]>(classIds.map((id) => [id, []]));
  const viecMo = new Map<number, { id: number; nguoi_cu: number; hieu_luc: string }[]>(classIds.map((id) => [id, []]));
  for (const r of conn.prepare(
    `SELECT m.id, m.ban_giao_id, m.mon, m.nguoi_moi, m.doi_id, b.nguoi_cu AS bg_cu, b.hieu_luc AS bg_hl, b.class_id FROM ban_giao_gv_mon m JOIN ban_giao_gv b ON b.id = m.ban_giao_id
      WHERE b.class_id IN (${lop}) AND b.trang_thai = 'mo' AND m.trang_thai = 'mo'`,
  ).all(...classIds) as any[]) cot.get(r.class_id)!.push(r);
  for (const r of conn.prepare(`SELECT id, class_id, nguoi_cu, hieu_luc FROM ban_giao_gv WHERE class_id IN (${lop}) AND trang_thai = 'mo'`).all(...classIds) as any[]) viecMo.get(r.class_id)!.push(r);
  return { cot, viecMo };
}

/** HUỶ LỊCH ĐỔI → cột trỏ các dòng đó huỷ, việc hết cột huỷ (Hoàn tác Huỷ lịch đổi mở lại — `g` chụp). */
export function huyViecTheoDoi(doiIds: readonly number[], g: GhiDao): void {
  if (!doiIds.length) return;
  const conn = db();
  const dk = `trang_thai = 'mo' AND doi_id IN (${inHang(doiIds.length)})`;
  const bg = [...new Set((conn.prepare(`SELECT ban_giao_id FROM ban_giao_gv_mon WHERE ${dk}`).all(...doiIds) as any[]).map((r) => r.ban_giao_id as number))];
  if (!bg.length) return;
  g.sua('ban_giao_gv_mon', dk, ...doiIds);
  conn.prepare(`UPDATE ban_giao_gv_mon SET trang_thai = 'huy' WHERE ${dk}`).run(...doiIds);
  dongViecHetCot(bg, g);
}

/** ĐỔI MỐC lịch chờ → việc trỏ các dòng đó đổi hiệu lực + hạn theo mốc mới. */
export function doiMocViecTheoDoi(doiIds: readonly number[], hieuLuc: string, g: GhiDao): void {
  if (!doiIds.length) return;
  const dk = `trang_thai = 'mo' AND id IN (SELECT ban_giao_id FROM ban_giao_gv_mon WHERE trang_thai = 'mo' AND doi_id IN (${inHang(doiIds.length)}))`;
  g.sua('ban_giao_gv', dk, ...doiIds);
  db().prepare(`UPDATE ban_giao_gv SET hieu_luc = ?, han = ? WHERE ${dk}`).run(hieuLuc, hanViec(hieuLuc), ...doiIds);
}

/**
 * Hoàn tác lần lưu phân công được không (phần việc bàn giao): chặn khi việc vừa tạo có góp ý viết SAU lần lưu (`tu`), khi cột vừa THÊM vào việc có sẵn có góp ý như vậy
 * (cùng việc + cột), hoặc khi việc vừa tạo đã có cột của lần lưu sau trỏ vào (xoá việc sẽ gãy khoá ngoại). Không xoá chữ người khác vừa viết.
 */
export function hoanTacViecDuoc(bgIds: readonly number[], cotIds: readonly number[], tu: string): boolean {
  const conn = db();
  if (bgIds.length && conn.prepare(`SELECT 1 FROM ban_giao_gv_em WHERE ban_giao_id IN (${inHang(bgIds.length)}) AND ghi_luc >= ? LIMIT 1`).get(...bgIds, tu)) return false;
  if (cotIds.length && conn.prepare(
    `SELECT 1 FROM ban_giao_gv_mon m JOIN ban_giao_gv_em e ON e.ban_giao_id = m.ban_giao_id AND e.mon = m.mon WHERE m.id IN (${inHang(cotIds.length)}) AND e.ghi_luc >= ? LIMIT 1`,
  ).get(...cotIds, tu)) return false;
  return !bgIds.length || !conn.prepare(
    `SELECT 1 FROM ban_giao_gv_mon WHERE ban_giao_id IN (${inHang(bgIds.length)})${cotIds.length ? ` AND id NOT IN (${inHang(cotIds.length)})` : ''} LIMIT 1`,
  ).get(...bgIds, ...cotIds);
}

// ==================================================================== phiếu

function docViecLo(ids: readonly number[]): any[] {
  return db().prepare(
    /* LPB-1 (N73 ⑤): người được giao (còn hiệu lực ở chi nhánh lớp) là người viết của việc — `nguoi_lam` đọc ra đã thay; người viết theo luật ở `nguoi_lam_luat`. */
    `SELECT b.*, b.nguoi_lam AS nguoi_lam_luat, COALESCE(CASE WHEN (b.trang_thai = 'mo' OR (b.trang_thai = 'xong' AND b.xong_boi = b.phu_trach_id)) AND b.phu_trach_id IS NOT NULL AND ${CON_LAM('b.phu_trach_id')} THEN b.phu_trach_id END, b.nguoi_lam) AS nguoi_lam,   -- rà #2280: xong → chỉ khi chính người được giao xác nhận (P1-A)
            (SELECT json_group_array(json_array(m.mon, m.nguoi_moi)) FROM ban_giao_gv_mon m WHERE m.ban_giao_id = b.id AND m.trang_thai = 'mo') AS cot_mo,   -- câu 16 (emDaXacNhan)
            CASE WHEN b.trang_thai = 'mo' AND b.tu_dien IS NOT NULL THEN (SELECT json_group_array(e.student_id || '|' || e.mon) FROM ban_giao_gv_em e WHERE e.ban_giao_id = b.id) END AS co_gop,
            c.code, c.programme_code AS ct, c.branch_id, uc.full_name AS ten_cu, ux.full_name AS ten_xong, ul.full_name AS ten_lam
       FROM ban_giao_gv b JOIN classes c ON c.id = b.class_id JOIN users uc ON uc.id = b.nguoi_cu LEFT JOIN users ux ON ux.id = b.xong_boi
       LEFT JOIN users ul ON ul.id = COALESCE(CASE WHEN (b.trang_thai = 'mo' OR (b.trang_thai = 'xong' AND b.xong_boi = b.phu_trach_id)) AND b.phu_trach_id IS NOT NULL AND ${CON_LAM('b.phu_trach_id')} THEN b.phu_trach_id END, b.nguoi_lam) WHERE b.id IN (${DS_JSON})`,
  ).all(JSON.stringify(ids)) as any[];
}
function docViec(id: number): any {
  const b = docViecLo([id])[0];
  if (!b) throw notFound('Không tìm thấy việc bàn giao');
  return b;
}

/** Quyền trên một việc: người viết (`nguoi_lam`); QL lớp điền thay khi việc không có người viết hoặc quá hạn; sau xác nhận người viết / QL vẫn sửa góp ý. */
function quyenViec(p: Principal, b: any) {
  const ql = coTheRaLenh(boVaiCx(p), b.class_id);
  const laNguoiLam = b.nguoi_lam === p.userId;
  /* RKC-4b → N64 (chủ SP 22/11): QL điền thay mọi lúc, không hỏi — panel hiện dải "Đang giao cho … — bạn làm thay". */
  const thay = ql && !laNguoiLam;
  const viet = b.trang_thai !== 'huy' && (laNguoiLam || thay);
  return { ql, laNguoiLam, thay, viet, xacNhan: viet && b.trang_thai === 'mo' };
}

/**
 * VH3 (rà workflow #11, PTA chốt 02/12 "luôn có đường sửa sai"): GV cũ chỉ góp ý HV mình ĐÃ dạy — HV vào lớp SAU ngày hiệu lực đổi GV (`hieu_luc`)
 * GV cũ chưa dạy, không đòi. MỘT điều kiện cho panel, Xác nhận, Công việc (`viecBanGiaoGv`) và dải lớp (`daiChuyenLop`). `e` = enrollments, `hl` = cột / tham số ngày hiệu lực.
 */
/** N539 ⑩: HV nghỉ rồi quay lại SAU khi phiếu tạo (`tao` = cột / tham số giờ tạo) → phiếu cũ không tính HV đó nữa. */
export const EM_GV_CU_DA_DAY_SQL = (e: string, hl: string, tao: string) => `substr(${e}.started_at, 1, 10) <= ${hl} AND COALESCE(${LAN_QUAY_LAI_SQL(`${e}.student_id`, 'created_at')} <= ${tao}, 1) AND NOT ${CO_LENH_CUOI_KHOA_SQL(e)}`;
/** N273 c12 (chủ SP 18/12): HV đã có lệnh Cuối khoá có phiếu ở lớp này → bàn giao đi theo lệnh chuyển lớp, không thêm phiếu đổi GV cùng HV cùng môn. */
const CO_LENH_CUOI_KHOA_SQL = (e: string) => `EXISTS (SELECT 1 FROM lenh_chuyen_lop lck WHERE lck.student_id = ${e}.student_id AND lck.lop_nguon_id = ${e}.class_id
  AND lck.trang_thai = 'cho' AND lck.boi_canh = 'cuoi-khoa' AND ${CO_PHIEU_SQL('lck')})`;

type EmPhieu = { id: number; ten: string; ngaySinh: string | null };
/** Em đang học lớp (lúc đọc) mà GV cũ đã dạy (vào lớp không sau `hieuLuc`) — một câu. */
function emDangHoc(classId: number, hieuLuc: string, taoLuc: string): EmPhieu[] {
  return (db().prepare(
    `SELECT s.id, s.full_name, s.dob FROM enrollments e JOIN students s ON s.id = e.student_id
      WHERE e.class_id = ? AND e.status = 'active' AND ${HV_DANG_HOC_SQL('s')} AND ${EM_GV_CU_DA_DAY_SQL('e', '?', '?')} ORDER BY s.id`,
  ).all(classId, hieuLuc, taoLuc) as any[]).map((r) => ({ id: r.id as number, ten: r.full_name as string, ngaySinh: (r.dob ?? null) as string | null })).sort((a, b) => soTenViet(a.ten, b.ten));   // L41 (N123)
}

/**
 * N577: `ban_giao_gv.tu_dien` = { HV: bản chụp + `xn` (lần xác nhận HV đó, các môn lúc đó; việc thêm môn thì HV về chưa xác nhận) }. Phiếu còn mở: các HV đã xác nhận trước; xong: mọi HV. Bản chụp trước Đợt 75b không có `xn`.
 */
type Chup = Record<string, TuDien & { xn?: { luc: string; boi: number; mon: string[] } }>;
const daXacNhan = (x: Chup[string] | undefined, cot: readonly string[]): boolean => !!x?.xn && cot.every((m) => x.xn!.mon.includes(m));
const chupCua = (b: any): Chup => (b.tu_dien ? JSON.parse(b.tu_dien) : {});

/** Em của phiếu: đã xác nhận → đúng các em trong bản chụp (phiếu không đổi theo ghi danh sau đó); chưa → em đang học. */
function emCuaPhieu(b: any): { ds: EmPhieu[]; chup: Record<string, TuDien> | null } {
  if (b.trang_thai !== 'xong' || !b.tu_dien) return { ds: emDangHoc(b.class_id, b.hieu_luc, b.tao_luc), chup: null };   // N577: phiếu còn mở có thể đã chụp vài HV
  const chup = chupCua(b);
  const ids = Object.keys(chup).map(Number);
  const ten = new Map<number, { full_name: string; dob: string | null }>();
  theoLoJson(ids, (json) => {
    for (const r of db().prepare(`SELECT id, full_name, dob FROM students WHERE id IN (${DS_JSON})`).all(json) as any[]) ten.set(r.id, r);
  });
  return { ds: ids.map((id) => ({ id, ten: ten.get(id)?.full_name ?? '', ngaySinh: ten.get(id)?.dob ?? null })).sort((a, c) => soTenViet(a.ten, c.ten)), chup };
}

/**
 * S8 L3 (PTA 09/12, N83 / N140): GV cũ / người viết của việc bàn giao CÒN MỞ ở lớp đọc "Bạn đã ghi" theo khoảng ngày (không có `?dot=`) — chỉ tới ngày đổi GV
 * (`hieuLuc`, thời gian mình giữ lớp) và chỉ các cột của việc (`gvcn` → phần Chung). Không có việc → null. Hai câu.
 */
export function banGiaoMoCuaToi(p: Principal, classId: number): { hieuLuc: string; khoa: Set<string> } | null {
  const r = db().prepare(`SELECT id FROM ban_giao_gv WHERE class_id = ?1 AND trang_thai = 'mo' AND (nguoi_cu = ?2 OR nguoi_lam = ?2 OR phu_trach_id = ?2) ORDER BY id DESC LIMIT 1`)
    .get(classId, p.userId) as { id: number } | undefined;
  if (!r) return null;
  const b = docViec(r.id);
  if (b.nguoi_cu !== p.userId && !quyenViec(p, b).viet) return null;
  const khoa = new Set((db().prepare(`SELECT mon FROM ban_giao_gv_mon WHERE ban_giao_id = ? AND trang_thai = 'mo'`).all(r.id) as { mon: string }[]).map((m) => (m.mon === 'gvcn' ? 'chung' : m.mon)));
  return { hieuLuc: b.hieu_luc as string, khoa };
}

/** S8 L5: vai không phải GV / BPXL (TVV, Lead TVV, GĐCN, Head…) — GV chưa xác nhận vẫn theo luật cũ (người mới đọc sau xác nhận). */
const chiVaiQuanLyHv = (p: Principal): Principal => ({ ...p, roleKeys: p.roleKeys.filter((k) => k !== 'scheduler' && k !== 'teacher'), grants: p.grants.filter((g) => g.roleKey !== 'scheduler' && g.roleKey !== 'teacher') });

/** Cửa đọc CẢ phiếu (`phieuBanGiaoGv`). BPXL không đọc (Case, PA, Ý thức; N57, N63 ⑤). */
const docHet = (p: Principal, b: any, q = quyenViec(p, b)): boolean => q.viet || q.ql || (b.nguoi_cu === p.userId && b.trang_thai === 'mo')
  || (b.trang_thai !== 'huy' && can(b.trang_thai === 'xong' ? boVaiBpxl(p) : chiVaiQuanLyHv(p), PERMISSIONS.STUDENT_VIEW, { classId: b.class_id }));
/**
 * N581 câu 16 (chủ SP 31/12): phiếu còn mở, người NHẬN môn của phiếu (và xem được HV lớp) đọc từng HV đã xác nhận đủ môn, đủ góp ý; HV khác và nhận xét chung chờ tới khi xong. null = không phải người nhận.
 * Không thêm câu: môn đang mở và HV nào có góp ý đọc kèm `docViecLo`.
 */
function emDaXacNhan(p: Principal, b: any): Set<number> | null {
  if (b.trang_thai !== 'mo') return null;
  const cot = JSON.parse(b.cot_mo) as [string, number][];
  if (!cot.some(([, moi]) => moi === p.userId) || !can(boVaiBpxl(p), PERMISSIONS.STUDENT_VIEW, { classId: b.class_id })) return null;
  const mon = cot.map(([m]) => m), chup = chupCua(b), gop = new Set<string>(JSON.parse(b.co_gop ?? '[]'));
  return new Set(Object.keys(chup).filter((id) => daXacNhan(chup[id], mon) && mon.every((m) => gop.has(`${id}|${m}`))).map(Number));
}
/** Người xem mở được phiếu: cả phiếu, hoặc phần HV đã xác nhận. */
const docDuoc = (p: Principal, b: any): boolean => docHet(p, b) || !!emDaXacNhan(p, b)?.size;
/** Đợt 43a: dòng "Bàn giao" dưới mốc đổi GV ở Hành trình, theo lô: còn chờ ai (không có người viết thì Head), người xem mở được phiếu không. */
export const tinhTrangBanGiaoGv = (p: Principal, ids: readonly number[]): Map<number, { cho: string[]; du: boolean; doc: boolean }> =>
  new Map(docViecLo(ids).map((b) => [b.id as number, { cho: b.trang_thai === 'mo' ? [(b.ten_lam as string | null) ?? 'Head'] : [], du: b.trang_thai === 'xong', doc: docDuoc(p, b) }]));

/** Đợt 77c: dải ở Hồ sơ lớp cho người nhận môn: phiếu còn mở → các HV người đó đọc được. Một câu cho mọi phiếu. */
export const hvNguoiNhanDoc = (p: Principal, ids: readonly number[]): Map<number, Set<number>> =>
  new Map(ids.length ? docViecLo(ids).map((b) => [b.id as number, emDaXacNhan(p, b) ?? new Set<number>()]) : []);

/** N577: phần tự điền + lúc xác nhận của MỘT HV. `du` = phiếu còn mở, HV đã xác nhận đủ các môn đang có. */
function docChup(x: Chup[string] | undefined, song: TuDien | undefined, b: any, du: boolean): { tuDien: TuDien | null; xacNhan: string | null } {
  if (b.trang_thai !== 'xong' && !du) return { tuDien: song ?? null, xacNhan: null };
  const { xn, ...tuDien } = x ?? ({} as Chup[string]);
  return { tuDien: x ? tuDien as TuDien : null, xacNhan: xn?.luc ?? b.xong_luc };
}

/** ĐỌC PHIẾU (`GET /ban-giao-gv/:id`). Trước xác nhận: người viết + QL (+ GV cũ), GV mới chỉ HV đã xác nhận (`emDaXacNhan`); sau: ai xem được học viên lớp đó. Số câu không theo số em. */
export function phieuBanGiaoGv(p: Principal, id: number): PhieuBanGiaoGvDto {
  const b = docViec(id);
  const q = quyenViec(p, b);
  /* GV cũ chỉ đọc việc CÒN MỞ của mình — việc huỷ không có bản chụp, đọc sẽ lộ dữ liệu em hiện tại (rà sâu #731). */
  /* S8 L5 (PTA 09/12): việc CÒN MỞ cũng đọc được (chỉ đọc) cho ai xem được HV lớp — Lead TVV thấy dòng / bước tuyến thì mở được, không 403; ghi vẫn `quyenViec`. */
  const chi = docHet(p, b, q) ? null : emDaXacNhan(p, b);   // khác null: chỉ đọc các HV này
  if (chi ? !chi.size : !docHet(p, b, q)) throw b.trang_thai === 'huy' && (b.nguoi_cu === p.userId || q.laNguoiLam) ? daHuy('Việc bàn giao đã huỷ.') : forbidden('Bạn không có quyền đọc bàn giao này.');
  const conn = db();
  const ct = (b.ct ?? null) as string | null;
  const cot = (conn.prepare(
    `SELECT m.mon, m.nguoi_moi, u.full_name FROM ban_giao_gv_mon m JOIN users u ON u.id = m.nguoi_moi WHERE m.ban_giao_id = ? AND m.trang_thai = 'mo' ORDER BY m.mon = 'gvcn', m.id`,
  ).all(id) as any[]).map((r) => ({ mon: r.mon as string, nhan: nhanCotBg(ct, r.mon), ten: r.mon === 'gvcn' ? 'Chủ nhiệm' : tenMon(ct, r.mon), nguoiMoi: { id: r.nguoi_moi as number, ten: r.full_name as string } }));
  const { ds: moi, chup } = emCuaPhieu(b), ds = chi ? moi.filter((e) => chi.has(e.id)) : moi;
  const daChup = chupCua(b);
  const tuDien = chup ? null : tuDienTheoLo({ id: b.class_id, ct }, ds.map((e) => ({ id: e.id, student_id: e.id, lop_dich_id: null })));
  /* Tên người xác nhận từng HV; phiếu cũ không ghi riêng thì là người xác nhận cả phiếu. */
  const boi = [...new Set(ds.flatMap((e) => daChup[e.id]?.xn?.boi ?? []))];
  const tenBoi = new Map((boi.length ? conn.prepare(`SELECT id, full_name FROM users WHERE id IN (${DS_JSON})`).all(JSON.stringify(boi)) as any[] : []).map((r) => [r.id as number, r.full_name as string]));
  const gop = new Map<string, any>();
  for (const r of conn.prepare(
    `SELECT e.student_id, e.mon, e.noi_dung, e.dien_thay, e.ghi_luc, u.full_name FROM ban_giao_gv_em e JOIN users u ON u.id = e.nguoi_ghi WHERE e.ban_giao_id = ?`,
  ).all(id) as any[]) gop.set(`${r.student_id}|${r.mon}`, r);
  return {
    id, lop: { id: b.class_id, code: b.code, ct }, nguoiCu: { id: b.nguoi_cu, ten: b.ten_cu }, nguoiLam: b.ten_lam ?? null, cot, han: b.han_chon ?? b.han, hieuLuc: b.hieu_luc, trangThai: b.trang_thai,
    homNay: demoToday(), nhanXetChung: chi ? null : b.nhan_xet_chung ?? null,
    xacNhan: b.xong_luc ? { boi: b.ten_xong ?? '', luc: b.xong_luc, thay: !!b.xong_thay } : null,
    tongHv: moi.length,
    em: ds.map((e) => ({
      studentId: e.id, ten: e.ten, ngaySinh: e.ngaySinh, ...docChup(daChup[e.id], tuDien?.get(e.id), b, cot.every((c) => gop.has(`${e.id}|${c.mon}`)) && daXacNhan(daChup[e.id], cot.map((c) => c.mon))), xacNhanBoi: tenBoi.get(daChup[e.id]?.xn?.boi ?? 0) ?? b.ten_xong ?? null,
      gopY: Object.fromEntries(cot.map((c) => {
        const r = gop.get(`${e.id}|${c.mon}`);
        return [c.mon, r ? { noiDung: r.noi_dung, nguoiGhi: r.full_name, ghiLuc: r.ghi_luc, dienThay: !!r.dien_thay } : null];
      })),
    })),
    nguoiXem: { viet: q.viet, xacNhan: q.xacNhan, thay: q.viet && !q.laNguoiLam, lamThay: q.thay && b.trang_thai === 'mo' && b.ten_lam ? { ten: b.ten_lam } : null, moLai: q.viet && b.trang_thai === 'xong', nhan: !!chi },
    viecChinh: (conn.prepare(`SELECT t.id, t.title AS ten FROM ban_giao_gv_mon m JOIN viec_nhan_tin_dong d ON d.doi_id = m.doi_id
        JOIN tasks t ON t.tuyen_loai = 'doi_gv' AND t.tuyen_khoa = d.viec_id WHERE m.ban_giao_id = ? ORDER BY t.id LIMIT 1`).get(id) as { id: number; ten: string } | undefined) ?? null,   // S8 L4 (L16): việc chính "Đổi GV · {lớp}"
  };
}

/** GÓP Ý một em một cột (`PUT /ban-giao-gv/:id/gop-y`) — lưu khi rời ô; không để trống (không độ dài tối thiểu), ≤ 1000 ký tự. */
/**
 * GD-20b (mockup ⑫ B4): "Hoàn tác" 10 giây sau "Chèn cho n em" — gỡ góp ý VỪA chèn (máy chủ không nhận góp ý rỗng). Cùng quyền `ghiGopYGv`; chỉ xoá khi góp ý
 * đang lưu đúng bằng `noiDung` (đã sửa → giữ, trả false). Có nhật ký.
 */
export function goGopYVuaChen(p: Principal, id: number, body: { studentId?: unknown; mon?: unknown; noiDung?: unknown }): boolean {
  const b = docViec(id);
  const q = quyenViec(p, b);
  if (!q.viet) throw forbidden(b.trang_thai === 'huy' ? 'Việc bàn giao đã huỷ.' : 'Chỉ người được giao hoặc Head phụ trách viết bàn giao.');
  const mon = String(body?.mon ?? ''), sid = Number(body?.studentId), chu = String(body?.noiDung ?? '').trim();
  return tx(() => {
    /* Rà 77c: người khác đã xác nhận câu này thì không gỡ (đọc lại trong giao dịch). */
    const nay = docViec(id);
    if (nay.trang_thai === 'xong' || chupCua(nay)[sid]?.xn?.mon.includes(mon)) throw conflict('HV đã được xác nhận, câu được giữ. Sửa ngay tại ô.');
    if (!chu || !db().prepare('DELETE FROM ban_giao_gv_em WHERE ban_giao_id = ? AND student_id = ? AND mon = ? AND noi_dung = ?').run(id, sid, mon, chu).changes) return false;
    writeAudit({ actorUserId: p.userId, action: 'ban_giao_gv.go_chen', entityType: 'student', entityId: sid, before: { banGiaoId: id, mon, noiDung: chu } });
    return true;
  });
}

export function ghiGopYGv(p: Principal, id: number, body: { studentId?: unknown; mon?: unknown; noiDung?: unknown; /** {@link giuChuMoi} */ vuaLuu?: unknown }): void {
  const b = docViec(id);
  const q = quyenViec(p, b);
  if (!q.viet) throw forbidden(b.trang_thai === 'huy' ? 'Việc bàn giao đã huỷ.' : 'Chỉ người được giao hoặc Head phụ trách viết bàn giao.');
  const mon = String(body?.mon ?? '');
  const sid = Number(body?.studentId);
  const conn = db();
  if (!conn.prepare(`SELECT 1 FROM ban_giao_gv_mon WHERE ban_giao_id = ? AND mon = ? AND trang_thai = 'mo'`).get(id, mon)) throw badRequest('Cột này không có trong việc bàn giao.');
  if (!emCuaPhieu(b).ds.some((e) => e.id === sid)) throw badRequest('Học viên không thuộc phiếu bàn giao này.');
  const chu = chuTuDo(body?.noiDung, 'Góp ý', 1000);
  if (!chu) throw badRequest('Viết góp ý cho HV này.');
  tx(() => {
    const cu = conn.prepare(`SELECT noi_dung, ghi_luc FROM ban_giao_gv_em WHERE ban_giao_id = ? AND student_id = ? AND mon = ?`).get(id, sid, mon) as any;
    giuChuMoi(body?.vuaLuu, cu?.noi_dung, chu, cu?.ghi_luc);
    conn.prepare(
      `INSERT INTO ban_giao_gv_em (ban_giao_id, student_id, mon, noi_dung, nguoi_ghi, dien_thay, ghi_luc) VALUES (?,?,?,?,?,?,?)
       ON CONFLICT (ban_giao_id, student_id, mon) DO UPDATE SET noi_dung = excluded.noi_dung, nguoi_ghi = excluded.nguoi_ghi, dien_thay = excluded.dien_thay, ghi_luc = excluded.ghi_luc`,
    ).run(id, sid, mon, chu, p.userId, q.laNguoiLam ? 0 : 1, nowIso());
    writeAudit({ actorUserId: p.userId, action: 'ban_giao_gv.gop_y', entityType: 'student', entityId: sid,
      before: cu ? { banGiaoId: id, mon, noiDung: cu.noi_dung } : undefined, after: { banGiaoId: id, mon, noiDung: chu, dienThay: !q.laNguoiLam } });
  });
}

/** NHẬN XÉT CHUNG cả lớp (`PUT /ban-giao-gv/:id/nhan-xet`) — tuỳ chọn; rỗng = xoá. */
export function ghiNhanXetChungGv(p: Principal, id: number, chu: unknown, vuaLuu?: unknown): void {
  const b = docViec(id);
  const qv = quyenViec(p, b);
  if (!qv.viet) throw forbidden('Chỉ người được giao hoặc Head phụ trách viết bàn giao.');
  const nx = chuTuDo(chu, 'Nhận xét chung', 2000);
  tx(() => {
    if (vuaLuu !== undefined) giuChuMoi(vuaLuu, (db().prepare('SELECT nhan_xet_chung AS nx FROM ban_giao_gv WHERE id = ?').get(id) as { nx: string | null }).nx, nx);
    db().prepare('UPDATE ban_giao_gv SET nhan_xet_chung = ? WHERE id = ?').run(nx, id);
    writeAudit({ actorUserId: p.userId, action: 'ban_giao_gv.nhan_xet', entityType: 'class', entityId: b.class_id,
      before: { banGiaoId: id, nhanXetChung: b.nhan_xet_chung }, after: { banGiaoId: id, nhanXetChung: nx } });
  });
}

/** XÁC NHẬN (`POST /ban-giao-gv/:id/xac-nhan`): mọi em × mọi cột có góp ý; chụp tự điền; báo mỗi GV mới một lần. */
export function xacNhanBanGiaoGv(p: Principal, id: number): KqXacNhanHv {
  const b = docViec(id);
  const q = quyenViec(p, b);
  if (b.trang_thai !== 'mo') throw conflict(b.trang_thai === 'xong' ? 'Bàn giao đã được xác nhận.' : 'Việc bàn giao đã huỷ.');
  if (!q.xacNhan) throw forbidden('Chỉ người được giao hoặc Head phụ trách xác nhận bàn giao.');
  return tx(() => {
    const tt = tinhTrangEm(b);
    if (tt.thieu.size) throw loi(400, 'Còn {n} HV thiếu góp ý.', { n: tt.thieu.size });
    return chotEm(p, b, q, tt, tt.em, true);
  });
}

/** N577: `xacNhan` = HV vừa xác nhận ở lần này · `daXong` = HV gửi lên mà người khác đã xác nhận · `conThieu` = HV của phiếu còn thiếu góp ý · `xong` = phiếu vừa xong · `luc` = dấu của lần bấm. */
type KqXacNhanHv = { xacNhan: number[]; thieu: number; daXong: number; conThieu: number; xong: boolean; luc: string };

/** HV đang tính của phiếu còn mở và HV nào còn thiếu góp ý ở cột đang mở. */
function tinhTrangEm(b: any): { em: number[]; thieu: Set<number>; cot: string[] } {
  const em = emDangHoc(b.class_id, b.hieu_luc, b.tao_luc).map((e) => e.id);
  const cot = (db().prepare(`SELECT mon FROM ban_giao_gv_mon WHERE ban_giao_id = ? AND trang_thai = 'mo'`).all(b.id) as { mon: string }[]).map((r) => r.mon);
  const co = new Set((db().prepare(`SELECT student_id, mon FROM ban_giao_gv_em WHERE ban_giao_id = ?`).all(b.id) as any[]).map((r) => `${r.student_id}|${r.mon}`));
  return { em, cot, thieu: new Set(em.filter((s) => cot.some((m) => !co.has(`${s}|${m}`)))) };
}

/** TRONG tx: chụp tự điền các HV `chon` (đủ góp ý, chưa xác nhận); mọi HV của phiếu đã xác nhận thì phiếu xong. `caPhieu` = nút Xác nhận cả phiếu: đóng phiếu cả khi không còn HV nào để chốt thêm. */
function chotEm(p: Principal, b: any, q: ReturnType<typeof quyenViec>, { em, thieu, cot }: ReturnType<typeof tinhTrangEm>, chon: readonly number[], caPhieu = false): KqXacNhanHv {
  const chup = chupCua(b), luc = nowIso(), moi = chon.filter((s) => !thieu.has(s) && !daXacNhan(chup[s], cot));
  const td = moi.length ? tuDienTheoLo({ id: b.class_id, ct: b.ct ?? null }, moi.map((s) => ({ id: s, student_id: s, lop_dich_id: null }))) : new Map<number, TuDien>();
  for (const s of moi) chup[s] = { ...td.get(s)!, xn: { luc, boi: p.userId, mon: cot } };
  const xong = (caPhieu || moi.length > 0) && em.every((s) => !thieu.has(s) && daXacNhan(chup[s], cot));
  const kq = { xacNhan: moi, thieu: chon.filter((s) => thieu.has(s)).length, daXong: chon.filter((s) => !thieu.has(s)).length - moi.length, conThieu: thieu.size, xong, luc };
  if (!moi.length && !xong) return kq;
  const r = db().prepare(`UPDATE ban_giao_gv SET tu_dien = ?${xong ? `, trang_thai = 'xong', xong_luc = ?, xong_boi = ?, xong_thay = ?` : ''} WHERE id = ? AND trang_thai = 'mo' AND tu_dien IS ?`)
    .run(JSON.stringify(chup), ...(xong ? [luc, p.userId, q.laNguoiLam ? 0 : 1] : []), b.id, b.tu_dien);
  if (!r.changes) throw conflict('Bàn giao vừa được xác nhận.');
  /* N206 Q5 (PTA 13/12): không chuông "Đã có bàn giao" cho GV mới — bàn giao đọc ở trang lớp. */
  writeAudit({ actorUserId: p.userId, action: xong ? 'ban_giao_gv.xac_nhan' : 'ban_giao_gv.xac_nhan_hv', entityType: 'class', entityId: b.class_id,
    after: { banGiaoId: b.id, thay: !q.laNguoiLam, soEm: xong ? em.length : moi.length } });
  if (xong) dongBoViecChinh({ banGiaoGv: [b.id], boi: p.userId });   // S3 D1: việc con cuối xong → việc chính Đổi GV tự xong
  return kq;
}

/** N577: đọc phiếu, kiểm quyền rồi mới đọc danh sách HV web gửi. */
function docViecSua(p: Principal, id: number) {
  const b = docViec(id), q = quyenViec(p, b);
  if (!q.viet) throw forbidden(b.trang_thai === 'huy' ? 'Việc bàn giao đã huỷ.' : 'Chỉ người được giao hoặc Head phụ trách xác nhận bàn giao.');
  return { b, q };
}

/** XÁC NHẬN MỘT PHẦN (`POST /ban-giao-gv/:id/xac-nhan-hv`, N577): các HV web chọn đã đủ góp ý; HV thiếu, HV người khác vừa xác nhận thì bỏ qua. Phiếu xong khi đủ mọi HV. */
export function xacNhanHvGv(p: Principal, id: number, body: { ids?: unknown }): KqXacNhanHv {
  return tx(() => {
    const { b, q } = docViecSua(p, id), ids = docIds(body?.ids);
    if (b.trang_thai !== 'mo') throw conflict('Bàn giao đã được xác nhận.');
    const tt = tinhTrangEm(b), ngoai = ids.filter((s) => !tt.em.includes(s));
    /* HV vừa rời lớp: bỏ qua, HV khác vẫn xác nhận. Chưa từng ở lớp này: từ chối cả lần gửi. */
    if (ngoai.length && (db().prepare(`SELECT COUNT(DISTINCT student_id) AS n FROM enrollments WHERE class_id = ? AND student_id IN (${DS_JSON})`).get(b.class_id, JSON.stringify(ngoai)) as { n: number }).n !== ngoai.length) throw notFound('Học viên không thuộc phiếu bàn giao này.');
    return chotEm(p, b, q, tt, ids.filter((s) => tt.em.includes(s)));
  });
}

/**
 * N577: Hoàn tác MỘT lần xác nhận (`POST /ban-giao-gv/:id/xac-nhan-hv/hoan-tac`) — bỏ xác nhận đúng các HV người này chốt ở lần `luc` mà chưa ai khác sửa góp ý từ đó;
 * góp ý giữ nguyên, HV khác giữ nguyên. `ids` rỗng = lần bấm chỉ đóng phiếu (mọi HV đã xác nhận từ trước): mở lại phiếu, giữ mọi xác nhận. Phiếu đã xong thì về đang làm (hạn đã qua → hôm nay + 3, như Mở lại).
 */
export function hoanTacXacNhanHvGv(p: Principal, id: number, body: { ids?: unknown; luc?: unknown }): { traLai: number; giu: number } {
  return tx(() => {
    const { b } = docViecSua(p, id), chiDong = Array.isArray(body?.ids) && !body.ids.length, ids = chiDong ? [] : docIds(body?.ids), chup = chupCua(b);
    if (chiDong && !(b.trang_thai === 'xong' && b.xong_luc === body.luc && b.xong_boi === p.userId)) throw conflict('Bàn giao vừa đổi — tải lại rồi thử lại.');
    const khacSua = new Set((db().prepare(`SELECT DISTINCT student_id AS s FROM ban_giao_gv_em WHERE ban_giao_id = ? AND ghi_luc > ? AND nguoi_ghi != ?`).all(id, String(body.luc), p.userId) as { s: number }[]).map((r) => r.s));
    const cua = ids.filter((s) => chup[s]?.xn?.luc === body.luc && chup[s].xn!.boi === p.userId && !khacSua.has(s));
    if (cua.length || chiDong) {
      for (const s of cua) delete chup[s];
      const tuDien = Object.keys(chup).length ? JSON.stringify(chup) : null;
      const r = b.trang_thai === 'xong'
        ? db().prepare(`UPDATE ban_giao_gv SET trang_thai = 'mo', tu_dien = ?, xong_luc = NULL, xong_boi = NULL, xong_thay = 0, han = ?, han_chon = ? WHERE id = ? AND trang_thai = 'xong' AND tu_dien IS ?`).run(tuDien, ...hanMoLai(b), id, b.tu_dien)
        : db().prepare(`UPDATE ban_giao_gv SET tu_dien = ? WHERE id = ? AND trang_thai = 'mo' AND tu_dien IS ?`).run(tuDien, id, b.tu_dien);
      if (!r.changes) throw conflict('Bàn giao vừa đổi — tải lại rồi thử lại.');
      writeAudit({ actorUserId: p.userId, action: 'ban_giao_gv.hoan_tac_xac_nhan', entityType: 'ban_giao_gv', entityId: id, entityLabel: b.code, before: { trangThai: b.trang_thai }, after: { soEm: cua.length } });
      if (b.trang_thai === 'xong') dongBoViecChinh({ banGiaoGv: [id], boi: p.userId });
    }
    return { traLai: cua.length, giu: ids.length - cua.length };
  });
}

/** Hạn khi phiếu đã xong về đang làm. Hạn hiệu lực = hạn người giao chọn (`han_chon`) ?? hạn luật, cùng nguồn với khối Hạn và Công việc. Đã qua → hôm nay + 3, bỏ hạn chọn cũ. */
function hanMoLai(b: any): [string, string | null] {
  const homNay = demoToday();
  return (b.han_chon ?? b.han) < homNay ? [addDays(homNay, 3), null] : [b.han, b.han_chon];
}

/**
 * PR-38c (N251 mục 7, K5): MỞ LẠI bàn giao đã xác nhận (`POST /ban-giao-gv/:id/mo-lai`) — người viết / Head (cùng quyền viết góp ý); về đang làm, góp ý giữ,
 * bỏ bản chụp tự điền (đọc lại tự điền hiện tại). Hạn giữ, đã qua → hôm nay + 3 (như Mở lại Bàn giao chuyển lớp). Bản đã xác nhận nằm nguyên trong nhật ký
 * (`ban_giao_gv.mo_lai` `before`) → Hoàn tác trả lại đúng bản đó, không cột mới (chủ SP 16/12: PR-38c không migrate). Việc chính Đổi GV mở lại theo việc con.
 */
export function moLaiBanGiaoGv(p: Principal, id: number): void {
  const b = docViec(id);
  if (b.trang_thai !== 'xong') throw conflict(b.trang_thai === 'mo' ? 'Bàn giao chưa xác nhận.' : 'Việc bàn giao đã huỷ.');
  if (!quyenViec(p, b).viet) throw forbidden('Chỉ người được giao hoặc Head phụ trách mở lại bàn giao.');
  const [han, hanChon] = hanMoLai(b);
  tx(() => {
    const r = db().prepare(`UPDATE ban_giao_gv SET trang_thai = 'mo', tu_dien = NULL, xong_luc = NULL, xong_boi = NULL, xong_thay = 0, han = ?, han_chon = ? WHERE id = ? AND trang_thai = 'xong'`).run(han, hanChon, id);
    if (!r.changes) throw conflict('Bàn giao vừa đổi — tải lại rồi thử lại.');
    writeAudit({ actorUserId: p.userId, action: 'ban_giao_gv.mo_lai', entityType: 'ban_giao_gv', entityId: id, entityLabel: b.code,
      before: { tuDien: b.tu_dien, xongLuc: b.xong_luc, xongBoi: b.xong_boi, xongThay: b.xong_thay, han: b.han, hanChon: b.han_chon }, after: { han, hanChon } });
    dongBoViecChinh({ banGiaoGv: [id], boi: p.userId });
  });
}

/** Hoàn tác Mở lại: chỉ người vừa mở, trong {@link HOAN_TAC_PHUT} phút, khi chưa ai xác nhận lại (dòng nhật ký cuối của phiếu vẫn là `mo_lai`). */
export function hoanTacMoLaiBanGiaoGv(p: Principal, id: number): void {
  const b = docViec(id);
  const a = db().prepare(`SELECT actor_user_id, action, before_json, created_at FROM audit_logs WHERE entity_type = 'ban_giao_gv' AND entity_id = ? ORDER BY id DESC LIMIT 1`).get(id) as
    { actor_user_id: number; action: string; before_json: string; created_at: string } | undefined;
  if (b.trang_thai !== 'mo' || b.tu_dien || a?.action !== 'ban_giao_gv.mo_lai') throw conflict('Bàn giao đã xác nhận lại hoặc không vừa mở lại — không còn gì để hoàn tác.');
  if (a.actor_user_id !== p.userId) throw forbidden('Chỉ người vừa mở lại hoàn tác được — người khác dùng Xác nhận.');
  if (Date.now() - Date.parse(a.created_at) > HOAN_TAC_PHUT * 60_000) throw conflict('Đã quá thời gian hoàn tác — dùng Xác nhận bàn giao.');
  const cu = JSON.parse(a.before_json) as { tuDien: string | null; xongLuc: string; xongBoi: number | null; xongThay: number; han: string; hanChon?: string | null };
  tx(() => {
    const r = db().prepare(`UPDATE ban_giao_gv SET trang_thai = 'xong', tu_dien = ?, xong_luc = ?, xong_boi = ?, xong_thay = ?, han = ?, han_chon = ? WHERE id = ? AND trang_thai = 'mo'`)
      .run(cu.tuDien, cu.xongLuc, cu.xongBoi, cu.xongThay, cu.han, cu.hanChon ?? null, id);
    if (!r.changes) throw conflict('Bàn giao vừa đổi — tải lại rồi thử lại.');
    writeAudit({ actorUserId: p.userId, action: 'ban_giao_gv.mo_lai_hoan_tac', entityType: 'ban_giao_gv', entityId: id, entityLabel: b.code, after: { xongLuc: cu.xongLuc } });
    dongBoViecChinh({ banGiaoGv: [id], boi: p.userId });
  });
}

// ==================================================================== việc (Công việc) — ≤ 3 câu cho mọi việc

export type ViecBanGiaoGv = { id: number; userId: number | null; lopId: number; code: string; monNgan: string[]; kyNang: string[]; nguoiMoi: string; du: number; tong: number; han: string; emIds: number[]; tenHv: string[];
  /** LPB-1 (N73 ⑤): việc đã giao — tên người giao (người giữ = `userId`). */ giaoBoi?: string | null };

/**
 * Việc bàn giao đổi GV đang mở: của MỘT người (`nguoi_lam = userId`, kèm việc không người viết — nơi gọi lọc QL bằng `can`), hoặc mọi người
 * (`userId` null); `ids` = chỉ các việc này (hộp Chờ đổi). Ba câu cho mọi việc: việc × cột · em đang học các lớp · góp ý đã có.
 */
export function viecBanGiaoGv(userId: number | null, branchId?: number | null, ids?: readonly number[]): ViecBanGiaoGv[] {
  const conn = db();
  /* LPB-1 (N73 ⑤): người được giao (còn hiệu lực ở chi nhánh lớp) thắng người viết theo luật; hạn đặt tay thắng. */
  const dk = [`b.trang_thai = 'mo'`, ...(userId !== null ? ['(b.nguoi_lam = ? OR b.nguoi_lam IS NULL OR b.phu_trach_id = ?)'] : []), ...(branchId ? ['c.branch_id = ?'] : []),
    ...(ids ? [`b.id IN (${DS_JSON})`] : [])];
  const rows = conn.prepare(
    `SELECT b.id, b.class_id, COALESCE(CASE WHEN b.phu_trach_id IS NOT NULL AND ${CON_LAM('b.phu_trach_id')} THEN b.phu_trach_id END, b.nguoi_lam) AS nguoi_lam,
            CASE WHEN b.phu_trach_id IS NOT NULL AND ${CON_LAM('b.phu_trach_id')} THEN (SELECT g.full_name FROM users g WHERE g.id = b.giao_boi) END AS giao_ten,
            COALESCE(b.han_chon, b.han) AS han, b.hieu_luc, b.tao_luc, c.code, c.programme_code AS ct, m.mon, u.full_name AS moi
       FROM ban_giao_gv b JOIN classes c ON c.id = b.class_id
       JOIN ban_giao_gv_mon m ON m.ban_giao_id = b.id AND m.trang_thai = 'mo' JOIN users u ON u.id = m.nguoi_moi
      WHERE ${dk.join(' AND ')} ORDER BY COALESCE(b.han_chon, b.han), b.id, m.mon = 'gvcn', m.id`,
  ).all(...[userId, userId, branchId].filter((x) => x !== null && x !== undefined), ...(ids ? [JSON.stringify(ids)] : [])) as any[];
  if (!rows.length) return [];
  const viec = new Map<number, { r: any; cot: string[]; moi: string[] }>();
  for (const r of rows) {
    const v = viec.get(r.id) ?? { r, cot: [], moi: [] };
    v.cot.push(r.mon);
    if (!v.moi.includes(r.moi)) v.moi.push(r.moi);
    viec.set(r.id, v);
  }
  const em = new Map<number, { id: number; ten: string; vao: string; ql: string | null }[]>();
  theoLoJson([...new Set(rows.map((r) => r.class_id as number))], (json) => {
    for (const r of conn.prepare(
      `SELECT e.class_id, s.id, s.full_name, substr(e.started_at, 1, 10) AS vao, ${LAN_QUAY_LAI_SQL('s.id', 'created_at')} AS ql FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id IN (${DS_JSON}) AND e.status = 'active' AND ${HV_DANG_HOC_SQL('s')} AND NOT ${CO_LENH_CUOI_KHOA_SQL('e')}`,
    ).all(json) as any[]) em.set(r.class_id, [...(em.get(r.class_id) ?? []), { id: r.id, ten: r.full_name, vao: r.vao, ql: r.ql }]);
  });
  const co = new Set<string>();
  theoLoJson([...viec.keys()], (json) => {
    for (const r of conn.prepare(`SELECT ban_giao_id, student_id, mon FROM ban_giao_gv_em WHERE ban_giao_id IN (${DS_JSON})`).all(json) as any[]) co.add(`${r.ban_giao_id}|${r.student_id}|${r.mon}`);
  });
  return [...viec.values()].flatMap(({ r, cot, moi }) => {
    const hv = (em.get(r.class_id) ?? []).filter((x) => x.vao <= r.hieu_luc && !(x.ql && x.ql > r.tao_luc)), ds = hv.map((x) => x.id);   // `EM_GV_CU_DA_DAY_SQL` (cùng điều kiện, lọc tại chỗ — không thêm câu)
    /* N273 c12: không còn HV nào phải góp ý (cả lớp có lệnh Cuối khoá / đã rời lớp) → không hiện việc, không quá hạn. */
    if (!ds.length) return [];
    return [{
      id: r.id, userId: r.nguoi_lam ?? null, lopId: r.class_id, code: r.code, monNgan: cot.map((m) => nhanCotBg(r.ct ?? null, m)), kyNang: kyHieuKyNang(r.ct ?? null, ...cot), nguoiMoi: moi.join(', '),
      du: ds.filter((s) => cot.every((m) => co.has(`${r.id}|${s}|${m}`))).length, tong: ds.length, han: r.han, emIds: ds, tenHv: hv.map((x) => x.ten), ...(r.giao_ten ? { giaoBoi: r.giao_ten } : {}),
    }];
  });
}
