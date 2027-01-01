/**
 * LPB-1 (N73 ⑤, đặc tả `docs/superpowers/specs/2026-11-26-viec-lien-phong-ban/thiet-ke.md` 4.5) — tệp LÁ (chỉ db + bộ nhớ request + hieuLuc), để mọi hàm ghi
 * (lịch thi, Bước tiếp, thi thật, hồ sơ, bàn giao…) hỏi "người này có đang được giao đúng việc này không" mà không tạo vòng import.
 *
 * Tám loại việc có KHUNG (Phụ trách · Hạn · Theo dõi · Việc con) nhưng vẫn TÍNH khi đọc như nay (người mặc định, điều kiện xong giữ nguyên — N6, N20, N21, N57, N64):
 * bảng phụ chỉ có dòng khi có người giao / đặt hạn / mô tả / theo dõi (mẫu `viec_xu_ly`). Việc đã giao rời dòng của người mặc định; hạn đặt tay thắng hạn luật.
 */
import { db } from '../db.ts';
import { conflict } from '../util.ts';
import { nho } from '../platform/nguCanhRequest.ts';
import { CN_EM, CON_LAM } from './hieuLuc.ts';
import type { Principal } from '../permissions.ts';

/* N108 (chủ SP 01/12): bỏ việc Chốt ngày thi + Xét lại lộ trình — bảng `viec_chot_ngay_thi` / `viec_xet_lai` giữ (dòng cũ), không còn đọc / giao. */
export const LOAI_KHUNG = ['buoc_tiep', 'thi_that', 'bo_sung_ho_so', 'ban_giao', 'ban_giao_mon', 'ban_giao_gv', 'chot_lo_trinh', 'xep_lich_mt'] as const;
export type LoaiKhung = (typeof LOAI_KHUNG)[number];
export const laKhung = (loai: string): loai is LoaiKhung => (LOAI_KHUNG as readonly string[]).includes(loai);

export const BANG_KHUNG: Record<LoaiKhung, string> = {
  buoc_tiep: 'viec_buoc_tiep', thi_that: 'viec_thi_that', bo_sung_ho_so: 'viec_bo_sung_ho_so',
  ban_giao: 'viec_ban_giao', ban_giao_mon: 'viec_ban_giao_mon', ban_giao_gv: 'ban_giao_gv', chot_lo_trinh: 'viec_chot_lo_trinh', xep_lich_mt: 'viec_xep_lich_mt',
};
export const NHAN_KHUNG: Record<LoaiKhung, string> = {
  buoc_tiep: 'Chọn bước tiếp', thi_that: 'Cập nhật KQ thi thật', bo_sung_ho_so: 'Bổ sung hồ sơ thiếu', ban_giao: 'Bàn giao',
  ban_giao_mon: 'Bàn giao môn', ban_giao_gv: 'Bàn giao đổi GV', chot_lo_trinh: 'Chốt lộ trình', xep_lich_mt: 'Xếp lịch MT',
};
/** Việc của lớp (không một em). */
export const KHUNG_LOP: ReadonlySet<LoaiKhung> = new Set(['ban_giao', 'ban_giao_mon', 'ban_giao_gv', 'chot_lo_trinh']);

const SID_LT = (v: string) => `(SELECT lc_.student_id FROM learning_cycles lc_ WHERE lc_.id = ${v}.id)`;
const SID_MOC = (v: string) => `(SELECT COALESCE(sc_.student_id, a_.student_id) FROM case_interventions iv_ JOIN sos_cases sc_ ON sc_.id = iv_.case_id
  LEFT JOIN assessment_attempts a_ ON a_.id = sc_.attempt_id WHERE iv_.id = ${v}.id)`;
/** Câu SQL: id em của dòng việc (`v` = bí danh bảng phụ); việc của lớp → NULL. */
export const SID_KHUNG: Record<LoaiKhung, (v: string) => string> = {
  buoc_tiep: SID_LT, thi_that: SID_LT, bo_sung_ho_so: (v) => `${v}.id`, xep_lich_mt: SID_MOC,
  ban_giao: () => 'NULL', ban_giao_mon: () => 'NULL', ban_giao_gv: () => 'NULL', chot_lo_trinh: () => 'NULL',
};
const CN_LOP = (lop: string) => `(SELECT cl_.branch_id FROM classes cl_ WHERE cl_.id = ${lop})`;
/** Câu SQL: chi nhánh HIỆN TẠI của việc — chi nhánh em; việc của lớp = chi nhánh lớp. */
export const CN_KHUNG = (loai: LoaiKhung, v: string): string =>
  loai === 'ban_giao_mon' ? CN_LOP(`${v}.lop_id`) : loai === 'ban_giao_gv' ? CN_LOP(`${v}.class_id`) : KHUNG_LOP.has(loai) ? CN_LOP(`${v}.id`) : CN_EM(SID_KHUNG[loai](v));

export type GiaoKhung = { loai: LoaiKhung; id: number; pt: number | null; han: string | null; /** Lúc đặt `han` (dòng lịch sử hạn cuối). */ hanLuc: string | null; giaoTen: string | null; sid: number | null; lop: number | null; mon: string | null;
  /** Rà #2280 vòng 3: người được giao đã làm (dòng còn 'mo' — Hoàn tác ngắn) + trường đã lưu (Bổ sung hồ sơ). */ lamBoi: number | null; lamTruong: string[];
  /** PTA 28/11 (a): chi nhánh hiện tại của việc (Head / GĐCN theo dõi mặc định việc đã giao — tab Đang theo dõi). */ cn: number | null;
  /** PR ① (L01a): lớp đang học của em (việc về một em) — GVBM theo dõi mặc định; việc của lớp → []. */ lopEm: number[]; /** N470: TVV của HV — theo dõi mặc định; việc của lớp → null. */ tvv: number | null };
const khoa = (loai: LoaiKhung, id: number | string) => `${loai}:${id}`;

/**
 * MỌI việc khung đang mở có người giao / hạn đặt tay (thường vài dòng) — MỘT câu mỗi request (chỉ mục một phần `phu_trach_id`; dòng chỉ hạn quét bảng nhỏ).
 * `pt` chỉ khi người được giao còn hoạt động + còn vai ở chi nhánh của việc (hết hiệu lực → như chưa giao: việc về người mặc định).
 * Khoá `loai:id`; Bàn giao môn thêm khoá `ban_giao_mon:{lớp}:{môn}` (Công việc tính theo lớp × môn).
 */
const docGiao = (): { khung: Map<string, GiaoKhung>; sos: { luot: number; lop: number | null; pt: number }[] } =>
  nho('lpb1:giao-khung', () => {
    const ve = LOAI_KHUNG.map((l) => {
      const b = BANG_KHUNG[l];
      return `SELECT '${l}' AS loai, v.id AS id, CASE WHEN v.phu_trach_id IS NOT NULL AND ${CON_LAM('v.phu_trach_id')} THEN v.phu_trach_id END AS pt,
          v.han_chon AS han, CASE WHEN v.han_chon IS NOT NULL THEN (SELECT MAX(h_.luc) FROM viec_han_lan h_ WHERE h_.loai = '${l}' AND h_.viec_id = v.id) END AS han_luc, v.giao_boi, ${SID_KHUNG[l]('v')} AS sid, ${CN_KHUNG(l, 'v')} AS cn, ${l === 'ban_giao_mon' ? 'v.lop_id' : 'NULL'} AS lop, ${l === 'ban_giao_mon' ? 'v.mon' : 'NULL'} AS mon,
          ${l === 'ban_giao_gv' ? 'NULL AS lam_boi, NULL AS lam_truong' : 'v.lam_boi AS lam_boi, v.lam_truong AS lam_truong'},
          ${KHUNG_LOP.has(l) ? 'NULL' : `(SELECT group_concat(e_.class_id) FROM enrollments e_ WHERE e_.student_id = ${SID_KHUNG[l]('v')} AND e_.status = 'active')`} AS lop_em,
          ${KHUNG_LOP.has(l) ? 'NULL' : `(SELECT s_.consultant_user_id FROM students s_ WHERE s_.id = ${SID_KHUNG[l]('v')})`} AS tvv
        FROM ${b} v WHERE v.trang_thai = 'mo' AND (v.phu_trach_id IS NOT NULL OR v.han_chon IS NOT NULL)`;
    });
    /* N287: việc chính SOS đang mở có người giao — cùng câu, không thêm câu nào ở Công việc. */
    ve.push(`SELECT 'sos_cha', v.attempt_id, v.phu_trach_id, NULL, NULL, NULL, NULL, NULL, (SELECT a_.class_id FROM assessment_attempts a_ WHERE a_.id = v.attempt_id), NULL, NULL, NULL, NULL, NULL
        FROM viec_sos_cha v WHERE v.xong_luc IS NULL AND v.phu_trach_id IS NOT NULL`);
    const sos: { luot: number; lop: number | null; pt: number }[] = [];
    const m = new Map<string, GiaoKhung>();
    for (const r of db().prepare(`SELECT x.*, g.full_name AS giao_ten FROM (${ve.join(' UNION ALL ')}) x LEFT JOIN users g ON g.id = x.giao_boi`).all() as any[]) {
      if (r.loai === 'sos_cha') { sos.push({ luot: r.id, lop: r.lop ?? null, pt: r.pt }); continue; }
      const g: GiaoKhung = { loai: r.loai, id: r.id, pt: r.pt ?? null, han: r.han ?? null, hanLuc: r.han_luc ?? null, giaoTen: r.pt ? r.giao_ten ?? null : null, sid: r.sid ?? null, lop: r.lop ?? null, mon: r.mon ?? null,
        lamBoi: r.pt && r.lam_boi === r.pt ? r.lam_boi : null, lamTruong: r.lam_truong ? JSON.parse(r.lam_truong) : [], cn: r.cn ?? null,
        lopEm: r.lop_em ? String(r.lop_em).split(',').map(Number) : [], tvv: r.tvv ?? null };
      m.set(khoa(g.loai, g.id), g);
      if (g.loai === 'ban_giao_mon') m.set(khoa('ban_giao_mon', `${g.lop}:${g.mon}`), g);
    }
    return { khung: m, sos };
  });
export const giaoKhung = (): Map<string, GiaoKhung> => docGiao().khung;
/** N287: việc chính SOS đang mở giao cho `uid` (lượt + lớp của lượt). */
export const sosGiaoCho = (uid: number): { luot: number; lop: number | null }[] => docGiao().sos.filter((s) => s.pt === uid);
/** Câu SQL: người được giao phiếu Bàn giao của lớp `lop` (việc đang mở, người còn làm), như `giaoCua('ban_giao', lop)?.pt`. */
export const GIAO_BG_SQL = (lop: string) => `(SELECT vb_.phu_trach_id FROM ${BANG_KHUNG.ban_giao} vb_ WHERE vb_.id = ${lop} AND vb_.trang_thai = 'mo' AND ${CON_LAM('vb_.phu_trach_id')})`;
export const giaoCua = (loai: LoaiKhung, id: number | string): GiaoKhung | undefined => giaoKhung().get(khoa(loai, id));
/** Q1 (N407): hạn đặt tay của việc Bàn giao một lớp chỉ cho các quyết định có trước lúc đặt; HV chuyển sau giữ hạn theo tuần chuyển của mình. */
export const hanTayCho = (g: Pick<GiaoKhung, 'han' | 'hanLuc'> | undefined, lenhTaoLuc: string): string | null => (g?.han && !(g.hanLuc && lenhTaoLuc > g.hanLuc) ? g.han : null);
/** N540 ③: mốc so với hạn đặt tay của khung = lần sửa hạn riêng của quyết định (`suaHanLenh`), chưa sửa thì lúc ra quyết định — hạn đặt sau cùng thắng. `l` = quyết định. */
export const MOC_HAN_LENH_SQL = (l: string): string => `COALESCE((SELECT MAX(hl_.luc) FROM viec_han_lan hl_ WHERE hl_.loai = 'ban_giao_lenh' AND hl_.viec_id = ${l}.id), ${l}.tao_luc)`;
/** Cùng luật `hanTayCho` ở SQL: `v` = dòng khung, `l` = quyết định chuyển lớp. */
export const HAN_TAY_BG_SQL = (loai: 'ban_giao' | 'ban_giao_mon', v: string, l: string): string =>
  `CASE WHEN ${v}.han_chon IS NULL OR ${MOC_HAN_LENH_SQL(l)} > (SELECT MAX(h_.luc) FROM viec_han_lan h_ WHERE h_.loai = '${loai}' AND h_.viec_id = ${v}.id) THEN NULL ELSE ${v}.han_chon END`;
/**
 * Hoàn tác sửa hạn Bàn giao (cả lớp, môn, một HV): GỠ các dòng `viec_han_lan` từ lần sửa `lan` (lần đầu trong một lần mở ô) thay vì ghi thêm dòng — thêm dòng thì thành
 * "đặt sau cùng" và đè hạn đặt trước đó. Người khác đã sửa sau → 409. Trả dòng `lan` (hai hạn trước lần sửa của `ban_giao_lenh`). Gọi trong tx; nhật ký do nơi gọi ghi.
 */
export function goLanHan(loai: 'ban_giao' | 'ban_giao_mon' | 'ban_giao_lenh', id: number, lan: number, uid: number | null): { han_cu: string; ngay: string | null } {
  const ds = db().prepare('SELECT id, han_cu, ngay, boi FROM viec_han_lan WHERE loai = ? AND viec_id = ? AND id >= ? ORDER BY id').all(loai, id, lan) as { id: number; han_cu: string; ngay: string | null; boi: number | null }[];
  if (ds[0]?.id !== lan || ds.some((x) => x.boi !== uid)) throw conflict('Hạn vừa được người khác sửa — mở lại để xem hạn mới.');
  db().prepare('DELETE FROM viec_han_lan WHERE loai = ? AND viec_id = ? AND id >= ?').run(loai, id, lan);
  return ds[0];
}
/** Việc khung giao cho `uid` (còn hiệu lực) của các loại `loai`. */
export const giaoChoNguoi = (uid: number, ...loai: LoaiKhung[]): GiaoKhung[] => [...new Set(giaoKhung().values())].filter((g) => g.pt === uid && loai.includes(g.loai));

/**
 * Người giữ việc sau khi xét giao: giao cho tôi → của tôi; giao người khác → bỏ (người mặc định không thấy), "Tất cả" (`tatCa`, người xem có phạm vi — `goc` khác null)
 * đứng tên người được giao; chưa giao → `goc` (người mặc định như nay). `han` = hạn đặt tay (thắng hạn luật).
 */
export function chuKhung(p: Principal, tatCa: boolean, loai: LoaiKhung, id: number | string, goc: { ownerId: number | null; mine: boolean } | null):
  { ownerId: number | null; mine: boolean; giaoBoi?: string | null; han?: string | null; viec?: { loai: LoaiKhung; id: number } } | null {
  const g = giaoCua(loai, id);
  if (!g) return goc;
  const them = { ...(g.han ? { han: g.han } : {}), viec: { loai, id: g.id } };
  if (!g.pt) return goc ? { ...goc, ...them } : null;
  if (g.pt === p.userId) return { ownerId: p.userId, mine: true, giaoBoi: g.giaoTen, ...them };
  return tatCa && goc ? { ownerId: g.pt, mine: false, giaoBoi: g.giaoTen, ...them } : null;
}

/**
 * Người xem ĐANG là người được giao (còn hiệu lực) của đúng việc này — quyền ghi mở cho đúng việc đó (N58, N73 ⑤). Đọc `giaoKhung` (một câu mỗi request,
 * chung với Công việc). Bàn giao môn: `id` = `{lớp}:{môn}`. Nơi gọi hỏi SAU quyền vai (người có vai: 0 câu).
 */
export function duocGiao(p: Principal, loai: LoaiKhung, id: number | string): boolean {
  const g = giaoCua(loai, id);
  /* Rà PTA #2280 (bảo mật 1): quyền theo việc đóng khi việc xong (không chờ lượt quét ngày) — "còn việc" cùng hàm Công việc (`khungDoc`, đăng ký lúc nạp;
     chưa nạp → chặn). P1-A (luật "không khoá cứng"): người được giao ĐÃ LÀM việc (`lam_boi`) giữ quyền Hoàn tác / sửa lại như người giữ mặc định; người được giao
     mà việc hết do người khác làm / giao đi / Lưu trữ thì không. */
  /* Rà #2280 vòng 3: "người đã làm" = Hoàn tác NGẮN — chỉ khi dòng còn 'mo' (trước lượt quét ngày đóng dòng); dòng 'xong' / 'bo' không mở quyền. */
  if (g?.pt !== p.userId) return false;
  return g.lamBoi === p.userId || (!!conMo && nho(`lpb1:con-mo:${loai}:${g.id}`, () => conMo!(loai, g.id)));
}
/** Câu điều kiện một dòng bảng phụ theo id (Bàn giao môn: `{lớp}:{môn}`). */
const dongTheo = (loai: LoaiKhung, id: number | string): [string, unknown[]] =>
  loai === 'ban_giao_mon' && typeof id === 'string' ? ['v.lop_id = ? AND v.mon = ?', [Number(id.split(':')[0]), id.split(':').slice(1).join(':')]] : ['v.id = ?', [Number(id)]];
/** Trường người xem đã lưu cho việc này (người được giao đã làm, dòng còn 'mo') — Bổ sung hồ sơ chỉ sửa lại được đúng các trường đó. Đọc `giaoKhung` (0 câu thêm). */
export function truongDaLam(p: Principal, loai: LoaiKhung, id: number | string): string[] {
  const g = giaoCua(loai, id);
  return g?.pt === p.userId && g.lamBoi === p.userId ? g.lamTruong : [];
}
/**
 * Đường ghi mở bằng `duocGiao`: ghi người được giao là người đã làm (+ trường vừa lưu, gộp với lần trước) — một câu theo khoá chính; dòng không giao cho người này
 * → không đổi. Gọi TRONG giao dịch lưu, sau câu ghi chính.
 */
export function ghiNguoiLam(p: Principal, loai: LoaiKhung, id: number | string, truong: readonly string[] = []): void {
  if (loai === 'ban_giao_gv') return;
  const [dk, ts] = dongTheo(loai, id);
  const cu = truong.length ? truongDaLam(p, loai, id) : [];
  db().prepare(`UPDATE ${BANG_KHUNG[loai]} AS v SET lam_boi = ?, lam_truong = ? WHERE ${dk} AND v.trang_thai = 'mo' AND v.phu_trach_id = ?`)
    .run(p.userId, truong.length ? JSON.stringify([...new Set([...cu, ...truong])]) : null, ...ts, p.userId);
}
/** `khungDoc.ts` đăng ký hàm "việc còn mở" (tệp này là tệp lá — không import ngược). */
let conMo: ((loai: LoaiKhung, id: number) => boolean) | null = null;
export const datConMo = (f: (loai: LoaiKhung, id: number) => boolean) => { conMo = f; };
/** Việc khung còn mở lúc này (không chờ lượt quét ngày) — nhớ trong request, chung khoá với `duocGiao`. Chưa nạp `khungDoc.ts` → coi như còn. */
export const khungConMo = (loai: LoaiKhung, id: number): boolean => !conMo || nho(`lpb1:con-mo:${loai}:${id}`, () => conMo!(loai, id));
