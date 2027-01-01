import { db, docTruoc } from '../db.ts';
import type { CauDoc } from './docTurso.ts';
import { chuaGhiBang, coGhiTrongRequest, coNho, doiMoc, DUNG_GOM, layMoc, nho, nhoTheoBang } from './nguCanhRequest.ts';
import { BANG_THAM_CHIEU } from '../migrate/prTlNen.ts';

/**
 * MỐC CHUNG TOÀN HỆ THỐNG (TL-NEN, TRANG-LON S3) — bảng `moc_he_thong` (migrate/prTlNen.ts), đọc kèm câu phiên (`COT_MOC`, auth.ts): 0 câu thêm.
 * (1) `tham-chieu`: phiên bản bảng tham chiếu (lớp, chương trình, cấu hình) do trigger tăng → `nhoThamChieu` nhớ THEO TIẾN TRÌNH giữa các
 *     request, đọc lại khi số đổi (người ghi ở tiến trình nào cũng vậy). (2) `quet:*`: lượt quét đường đọc chạy TOÀN HỆ THỐNG theo mốc
 *     (chủ SP 31/10): ≥ 60 s từ lần quét trước, HOẶC đã có một lần ghi qua API và lượt trước ≥ 15 s (`luiMocQuetSauGhi`, GIAM-DOC-0611), HOẶC sang ngày nghiệp vụ khác.
 */
export type KhoaQuet = 'quet:yeu-cau' | 'quet:lenh' | 'quet:doi-qua-han' | 'quet:lop-trong';
/**
 * `soViec` (SỔ NGHĨA VỤ PR-2, Task 7a): `ghi` = số lần ghi thành công qua API (dòng `so-viec`, tăng ở `luiMocQuetSauGhi`); `cn` = số `ghi` + ngày nghiệp vụ
 * lúc sổ VIỆC của chi nhánh được ghi lại lần cuối (dòng `so-viec:<cn>`, `lamMoiViec`).
 */
export type MocHeThong = { thamChieu: number | null; quet: Partial<Record<KhoaQuet, { luc: string | null; ngay: string | null }>>;
  soViec: { ghi: number | null; cn: Map<number, { so: number | null; luc: string | null; ngay: string | null }> } };

/** Cột con thêm vào câu phiên — một dòng JSON `{ khoa: [so, luc, ngay] }`. */
export const COT_MOC = `(SELECT json_group_object(khoa, json_array(so, luc, ngay)) FROM moc_he_thong) AS u_moc`;

export function docMoc(json: string | null | undefined): MocHeThong {
  const m: MocHeThong = { thamChieu: null, quet: {}, soViec: { ghi: null, cn: new Map() } };
  let o: Record<string, [number | null, string | null, string | null]>;
  try { o = JSON.parse(json ?? ''); } catch { return m; }
  if (!o || typeof o !== 'object') return m;
  const tc = o['tham-chieu']?.[0];
  if (typeof tc === 'number') m.thamChieu = tc;
  for (const k of ['quet:yeu-cau', 'quet:lenh', 'quet:doi-qua-han', 'quet:lop-trong'] as const) {
    if (Array.isArray(o[k])) m.quet[k] = { luc: o[k][1] ?? null, ngay: o[k][2] ?? null };
  }
  for (const [k, v] of Object.entries(o)) {
    if (!Array.isArray(v)) continue;
    if (k === 'so-viec') m.soViec.ghi = typeof v[0] === 'number' ? v[0] : null;
    else if (k.startsWith('so-viec:')) m.soViec.cn.set(Number(k.slice(8)), { so: typeof v[0] === 'number' ? v[0] : null, luc: v[1] ?? null, ngay: v[2] ?? null });
  }
  return m;
}

/** Phép kiểm "giống hệt": bật → không dùng nhớ tiến trình (mọi lần đọc mới). */
export const thamChieuDayDuKhiKiem = { bat: false };

/** Theo KẾT NỐI (như db.ts): phép kiểm đổi kết nối / DB chép lại không thấy nhớ của kết nối cũ. */
const theoKetNoi = new WeakMap<object, Map<string, { so: number; giaTri: unknown }>>();
/** N49: kho riêng của `nhoTheoGhi` (khoá theo lần ghi, không theo bảng tham chiếu). */
const theoGhi = new WeakMap<object, Map<string, { so: string; giaTri: unknown }>>();

/**
 * Bảng tham chiếu nhớ theo tiến trình, khoá bằng phiên bản DB. Chỉ dùng khi đang trong request GET có phiên, request chưa ghi gì, cờ kiểm tắt;
 * còn lại tính như cũ (vẫn một lần mỗi request qua `nho`). Giá trị dùng chung giữa request — nơi gọi KHÔNG sửa tại chỗ.
 */
/** TD-GHI: nguồn của mọi `nhoThamChieu` — bảng có trigger `tham-chieu` + `users` (tên) + `cau_hinh_phien_ban` + `branches` (`bang-chi-nhanh`). */
export const NGUON_THAM_CHIEU = [...BANG_THAM_CHIEU, 'users', 'cau_hinh_phien_ban', 'viec_ten', 'viec_han_gio'];   // + viec_ten (N167 tên ghi đè, trigger ở migrate/prTenGhiDe.ts)
/** Bảng chi nhánh (vài dòng) — nhớ theo tiến trình, khoá phiên bản DB (`branches` có trigger `tham-chieu` từ TOC-DO-2511). Nơi gọi không sửa tại chỗ. */
export const bangChiNhanhNho = (): { id: number; code: string; name: string }[] =>
  nhoThamChieu('bang-chi-nhanh', () => db().prepare('SELECT id, code, name FROM branches ORDER BY id').all() as any[]);
/** Tên chi nhánh theo id (mọi trạng thái) — như `SELECT name FROM branches WHERE id = ?`, đọc bảng nhớ; không có → null. */
export const tenChiNhanhNho = (id: number): string | null => bangChiNhanhNho().find((b) => b.id === id)?.name ?? null;
/** TOC-PUT: `nhoThamChieu` sẽ dùng nhớ tiến trình (request có phiên, chưa ghi bảng tham chiếu) — nơi đọc lẻ một dòng bảng lớp chọn đọc bảng đã nhớ thay câu riêng. */
export const thamChieuNhoDuoc = (): boolean => (layMoc() as MocHeThong | undefined)?.thamChieu != null && !thamChieuDayDuKhiKiem.bat && chuaGhiBang(NGUON_THAM_CHIEU);
export function nhoThamChieu<T>(khoa: string, tinh: () => T): T {
  return nhoTheoBang(NGUON_THAM_CHIEU, khoa, () => {   // TD-GHI: request ghi nhớ tới câu ghi chạm bảng tham chiếu
    const so = (layMoc() as MocHeThong | undefined)?.thamChieu;
    /* TOC-PUT: request GHI (lưu điểm…) cũng dùng nhớ tiến trình khi CHƯA ghi bảng tham chiếu nào (`chuaGhiBang`) — trước: mọi câu ghi tắt nhớ (lưu một ô đọc lại chương trình, cả bảng lớp). */
    if (so == null || thamChieuDayDuKhiKiem.bat || !chuaGhiBang(NGUON_THAM_CHIEU)) return tinh();
    const conn = db();
    let m = theoKetNoi.get(conn);
    if (!m) theoKetNoi.set(conn, m = new Map());
    const cu = m.get(khoa);
    if (cu && cu.so === so) return cu.giaTri as T;
    const giaTri = tinh();
    m.set(khoa, { so, giaTri });
    return giaTri;
  });
}

/**
 * N49 (AU-VIEC): như `nhoThamChieu` nhưng khoá bằng bộ đếm GHI qua API (`so-viec`, đọc kèm câu phiên) + ngày nghiệp vụ — giá trị suy từ dữ liệu
 * thường (bản ghi, ghi danh…) dùng lại giữa các request tới lần ghi kế tiếp ở bất cứ đâu. Không mốc / request có ghi / phép kiểm "đầy đủ" → tính như cũ.
 */
export function nhoTheoGhi<T>(khoa: string, ngay: string, tinh: () => T): T {
  return nho(khoa, () => {
    const ghi = (layMoc() as MocHeThong | undefined)?.soViec.ghi;
    if (ghi == null || thamChieuDayDuKhiKiem.bat || !coNho() || coGhiTrongRequest()) return tinh();
    const conn = db();
    let m = theoGhi.get(conn);
    if (!m) theoGhi.set(conn, m = new Map());
    const so = `${ghi}:${ngay}`;
    const cu = m.get(khoa);
    if (cu && cu.so === so) return cu.giaTri as T;
    const giaTri = tinh();
    m.set(khoa, { so, giaTri });
    return giaTri;
  });
}

/** Phép kiểm (TL-NEN N1-e): nhớ tiến trình của kết nối hiện tại. */
export const nhoThamChieuHienTai = () => theoKetNoi.get(db());

/** Bỏ mọi nhớ tiến trình của kết nối hiện tại (tests/dbGoc.ts, `clearScoringModeCache`). */
export function xoaNhoThamChieu(): void {
  theoKetNoi.delete(db());
  theoGhi.delete(db());
}

export const QUET_DOC_MS = 60_000;

/** Mốc quét còn hạn (cùng ngày, < 60 s): lượt gọi này không phải quét. Ngoài request có phiên → false. */
export const quetConHan = (khoa: KhoaQuet, homNay: string): boolean => {
  const q = (layMoc() as MocHeThong | undefined)?.quet[khoa];
  return !!q?.luc && q.ngay === homNay && Date.now() - Date.parse(q.luc) < QUET_DOC_MS;
};

/** Lượt quét mỗi ngày một lần: chỉ xét `ngay`, không xét 60 s. */
const HANG_NGAY: KhoaQuet = 'quet:lop-trong';
/** `doc`: các hàm chỉ đọc mà `chay` sẽ gọi (như ở `docTruoc`: không nuốt `DUNG_GOM`). `nuotLoi`: lỗi chỉ ghi log với tên này, không ném ra trang. */
export type ViecQuet = { khoa: KhoaQuet; doc?: readonly (() => unknown)[]; chay: () => void; nuotLoi?: string };

/**
 * Đợt 28b (N437): mọi lượt quét của một trang — MỘT câu nhận các mốc hết hạn, MỘT lô `docTruoc` cho câu đọc đầu của chúng, rồi chạy lần lượt theo thứ tự đưa vào.
 * Mốc còn hạn (cùng ngày, < 60 s) → bỏ qua, 0 câu. Nhận lượt bằng UPDATE có điều kiện: chỉ khoá trả về mới quét — nhiều tiến trình không quét trùng. Ngoài request
 * có phiên (phép kiểm gọi thẳng, ops) → chạy thẳng. Lượt nào lỗi thì chỉ mốc của lượt đó về NULL (lần sau thử lại), các lượt khác vẫn chạy, rồi lỗi đầu tiên ném tiếp.
 * Trả các khoá đã quét.
 */
export function quetGop(viec: readonly ViecQuet[], homNay: string): ReadonlySet<KhoaQuet> {
  const moc = layMoc() as MocHeThong | undefined;
  /* Thiếu dòng mốc (DB dựng thiếu / bị xoá): quét như chưa có mốc — không bao giờ tắt hẳn lượt quét. */
  const chay = new Set(viec.map((v) => v.khoa).filter((k) => !moc?.quet[k]));
  const hoi = viec.map((v) => v.khoa).filter((k) => moc?.quet[k] && (k === HANG_NGAY ? moc.quet[k]!.ngay !== homNay : !quetConHan(k, homNay)));
  const conn = db();
  if (hoi.length) {
    const bayGio = Date.now(), luc = new Date(bayGio).toISOString();
    /*
     * `RETURNING` qua `all()`, không `run()`: câu nhận lượt chỉ chạm `moc_he_thong` — không xoá bộ nhớ request, không tắt nhớ bảng tham chiếu.
     * Nhận lượt lỗi (khoá bận, Hrana…) → VẪN quét như trước PR (+ log): không bao giờ tắt quét âm thầm.
     */
    try {
      const r = conn.prepare(`UPDATE moc_he_thong SET luc = ?, ngay = ? WHERE khoa IN (${hoi.map(() => '?').join(',')})
          AND (ngay IS NOT ? OR (khoa != '${HANG_NGAY}' AND (luc IS NULL OR luc < ?))) RETURNING khoa`)
        .all(luc, homNay, ...hoi, homNay, new Date(bayGio - QUET_DOC_MS).toISOString()) as { khoa: KhoaQuet }[];
      for (const x of r) chay.add(x.khoa);
    } catch (e) {
      if (e === DUNG_GOM) throw e;   // docTruoc (db.ts): đang gom câu đọc, chưa phải lần chạy thật
      console.error('[moc-quet] không nhận được lượt quét — vẫn quét', e);
      for (const k of hoi) chay.add(k);
    }
    /* Đã hỏi xong: khoá không nhận được là người khác vừa nhận — cả hai đều còn hạn với phần còn lại của request này. */
    doiMoc({ ...moc!, quet: { ...moc!.quet, ...Object.fromEntries(hoi.map((k) => [k, { luc, ngay: homNay }])) } });
  }
  if (!chay.size) return chay;
  const lam = viec.filter((v) => chay.has(v.khoa));
  docTruoc(lam.flatMap((v) => v.doc ?? []));
  const hong: KhoaQuet[] = [];
  let loi: { e: unknown } | null = null;
  for (const v of lam) {
    try {
      if (moc?.quet[v.khoa]) v.chay();
      else if (v.khoa === HANG_NGAY) quetMoiNgay(v.khoa, homNay, v.chay);   // chưa có dòng mốc: tự tạo, tự trả mốc khi lỗi
      else nho(`quet-moc:${v.khoa}:${homNay}`, () => { v.chay(); return true; });
    } catch (e) {
      hong.push(v.khoa);
      if (v.nuotLoi) console.error(v.nuotLoi, e); else loi ??= { e };
    }
  }
  if (hong.length && moc) {
    const sau = layMoc() as MocHeThong;
    doiMoc({ ...sau, quet: { ...sau.quet, ...Object.fromEntries(hong.filter((k) => sau.quet[k]).map((k) => [k, { luc: null, ngay: null }])) } });
    conn.prepare(`UPDATE moc_he_thong SET luc = CASE WHEN khoa = '${HANG_NGAY}' THEN luc END, ngay = CASE WHEN khoa = '${HANG_NGAY}' THEN NULL ELSE ngay END
      WHERE khoa IN (${hong.map(() => '?').join(',')})`).run(...hong);
  }
  if (loi) throw loi.e;
  return chay;
}

/** Một lượt quét lẻ theo mốc — như `quetGop`, một lần mỗi request. Trả true khi đã quét. */
export function quetTheoMoc(khoa: KhoaQuet, homNay: string, fn: () => void): boolean {
  return nho(`quet-moc:${khoa}:${homNay}`, () => quetGop([{ khoa, chay: fn }], homNay).has(khoa));
}

/**
 * Lượt quét MỖI NGÀY MỘT LẦN (LOP-TRONG): mốc trong câu phiên đã là hôm nay → 0 câu. Còn lại nhận lượt bằng MỘT câu upsert có điều kiện (thiếu dòng mốc thì
 * tạo — không bao giờ tắt hẳn): chỉ tiến trình đổi được `ngay` mới quét. Quét lỗi → trả `ngay` về NULL (lần sau thử lại), lỗi ném tiếp.
 */
export function quetMoiNgay(khoa: KhoaQuet, homNay: string, fn: () => void): boolean {
  return nho(`quet-ngay:${khoa}:${homNay}`, () => {
    if ((layMoc() as MocHeThong | undefined)?.quet[khoa]?.ngay === homNay) return false;
    const conn = db();
    const r = conn.prepare(`INSERT INTO moc_he_thong (khoa, luc, ngay) VALUES (?, ?, ?)
        ON CONFLICT (khoa) DO UPDATE SET luc = excluded.luc, ngay = excluded.ngay WHERE ngay IS NOT excluded.ngay RETURNING khoa`)
      .all(khoa, new Date().toISOString(), homNay) as unknown[];
    if (r.length !== 1) return false;
    try { fn(); } catch (e) {
      conn.prepare('UPDATE moc_he_thong SET ngay = NULL WHERE khoa = ?').run(khoa);
      throw e;
    }
    return true;
  });
}

/** GIAM-DOC-0611 [XM-A] (chủ SP 06/11 đồng ý): sau một lần ghi, quét lại khi lượt trước đã đủ từng này — trước quét ngay ở GET kế, gần như mỗi lần ghi một lượt. */
export const QUET_SAU_GHI_MS = 15_000;

/**
 * Một lần ghi thành công qua API → lượt quét kế (của bất kỳ ai, tiến trình nào) chạy khi lượt trước đã ≥ `QUET_SAU_GHI_MS` (thẻ tự tạo / tự đóng trễ tối đa 15 s).
 * Lùi mốc MỘT lần: mốc mới hơn `now − 45 s` (lượt vừa quét, chưa lùi) → mốc − 45 s, tức hết hạn 60 s ở lượt trước + 15 s; ghi tiếp không lùi thêm (mốc đã cũ hơn
 * `now − 45 s`). Mốc NULL / cũ hơn giữ nguyên (đằng nào cũng quét trong ≤ 15 s).
 */
export function luiMocQuetSauGhi(): void {
  const { sql, args } = cauLuiMoc();
  db().prepare(sql).run(...args);
}
/** Đợt 86: câu của `luiMocQuetSauGhi`, để giao dịch gộp gửi cùng lượt `COMMIT` (`datSauGhi`). */
export function cauLuiMoc(): CauDoc {
  const lui = QUET_DOC_MS - QUET_SAU_GHI_MS;
  /* Cùng câu: SỔ NGHĨA VỤ (PR-2, Task 7a) — đếm lần ghi (`so-viec`); GET đọc sổ việc thấy số đổi thì ghi lại sổ việc của chi nhánh (`lamMoiViec`). */
  return { sql: `UPDATE moc_he_thong SET so = CASE WHEN khoa = 'so-viec' THEN COALESCE(so, 0) + 1 ELSE so END,
      luc = CASE WHEN khoa = 'so-viec' THEN luc ELSE strftime('%Y-%m-%dT%H:%M:%fZ', luc, ?) END
    WHERE khoa = 'so-viec' OR (khoa LIKE 'quet:%' AND luc > ?)`, args: [`-${lui / 1000} seconds`, new Date(Date.now() - lui).toISOString()] };
}
