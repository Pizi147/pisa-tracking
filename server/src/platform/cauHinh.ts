/**
 * QTV2-HAN / QTV2-BAND — CẤU HÌNH CÓ PHIÊN BẢN (bảng chung `cau_hinh_phien_ban`, PTA chốt 11/11 — CAU-HINH-CASE-SOS dùng cùng bảng, `loai` khác).
 * Ba loại ở đây, MỘT lõi (`taoLoai`): Hạn mặc định (`han_mac_dinh`), Kỳ vọng MT FT (`ky_vong_ft`), Ngưỡng lớp thường (`nguong_thuong`).
 * Mỗi lần lưu (sửa, Hoàn tác, khôi phục) = MỘT dòng mới, không sửa / xoá dòng cũ. Bảng rỗng = bản gốc trong mã.
 * `tao_luc` = đồng hồ nghiệp vụ (`nowNghiepVu`) — cùng đồng hồ với mốc của việc ⇒ "chỉ áp cho cái sinh sau" (`banTaiMoc`, shared/domain/phienBan.ts).
 * Quyền: Quản trị hệ thống sửa (`ADMIN_CONFIG`); Quản trị + Quản lý xem (`xemDuocBangQuyDoi`).
 * Đọc ít: danh sách bản nhớ theo kết nối, làm mới khi `moc_he_thong.tham-chieu` đổi (trigger trên bảng này) hoặc ngay sau lưu — 0 câu / request khi không ai sửa.
 */
import { db } from '../db.ts';
import { can, require_, type Principal } from '../permissions.ts';
import {
  HAN_MAC_DINH_GOC, KY_VONG_FT_GOC, MA_HAN, NGUONG_THUONG_GOC, PERMISSIONS, RATIO_PASS_THRESHOLD, TEN_KY_VONG_FT, TEN_NGUONG_THUONG, datNguonBand, datNguonHan, datMocHanBpxl, datMocHanDot35, datMocHanDot90, datMocHanHetPa, KHOA_HAN_HET_PA, datMocHanMeeting, KHOA_HAN_BPXL, KHOA_HAN_DOT35, KHOA_HAN_DOT90, KHOA_HAN_MEETING, kiemHanMacDinh,
  kiemKyVongFt, kiemNguongThuong, ngayTheoGioVN, nhanTruongHan, type BanPhienBan, type HanMacDinh, type KyVongFt, type MaHan, type NguongThuong,
} from '../../../shared/domain/index.ts';
import { badRequest, conflict, forbidden, loi as loiDich, nowIso } from '../util.ts';
import type { Bien, Khoa } from '../../../shared/i18n/index.ts';
import { demoToday, nowNghiepVu } from '../demoConfig.ts';
import { writeAudit } from './audit.ts';
import { DUNG_GOM, layMoc } from './nguCanhRequest.ts';
import { xemDuocBangQuyDoi } from './bangQuyDoi.ts';

/** Cùng câu ở `schema.sql` (migrate `prCauHinhPhienBan` chạy các câu này). */
export const DDL_CAU_HINH_PHIEN_BAN = [
  `CREATE TABLE IF NOT EXISTS cau_hinh_phien_ban (
    id INTEGER PRIMARY KEY,
    loai TEXT NOT NULL,
    du_lieu TEXT NOT NULL,
    thay_doi TEXT,
    khoi_phuc_tu INTEGER,
    nguoi_id INTEGER REFERENCES users(id),
    tao_luc TEXT NOT NULL
  )`,
  'CREATE INDEX IF NOT EXISTS idx_chpb_loai ON cau_hinh_phien_ban(loai, id)',
  ...(['INSERT', 'UPDATE', 'DELETE'] as const).map((v) => `CREATE TRIGGER IF NOT EXISTS tg_tc_cau_hinh_phien_ban_${v.slice(0, 3).toLowerCase()} AFTER ${v} ON cau_hinh_phien_ban
    BEGIN UPDATE moc_he_thong SET so = so + 1 WHERE khoa = 'tham-chieu'; END`),
];

type Dong = { id: number; du_lieu: string; thay_doi: string | null; khoi_phuc_tu: number | null; tao_luc: string; ten?: string | null };
type Doi = { ma: string; truong: string; truoc: number; sau: number };

/** Một loại cấu hình: gốc trong mã, ghép bản lưu lên gốc (bản cũ thiếu khoá mới lấy gốc), kiểm, so khác, tên trường cho nhật ký. */
type DinhNghia<T> = {
  loai: string; ten: string; goc: T; ghep: (goc: T, du: any) => T; kiem: (v: unknown) => { ma: string | null; loi: string; khoa?: Khoa; bien?: Bien } | null;
  khac: (cu: T, moi: T) => Doi[]; nhan: (d: Doi) => string;
  /** Đồng hồ đóng dấu bản: Hạn = đồng hồ nghiệp vụ (cùng mốc ngày của việc); Band = giờ thật (cùng đồng hồ `created_at` / `ghi_luc` của lượt). */
  dongHo?: () => string;
};

/** Nhớ theo kết nối: trong request có phiên → làm mới khi mốc `tham-chieu` đổi; ngoài request → tới khi `xoaNho` (sau lưu; hàm định kỳ gọi đầu lượt). */
function nhoTheoKetNoi<V>(doc: () => V) {
  const nho = new WeakMap<object, { so: number | null; v: V }>();
  const ds = (): V => {
    const conn = db();
    const so = (layMoc() as { thamChieu?: number } | undefined)?.thamChieu ?? null;
    const c = nho.get(conn);
    if (c && (so === null || c.so === so)) return c.v;
    const v = doc();
    nho.set(conn, { so, v });
    return v;
  };
  return { ds, xoaNho: () => { nho.delete(db()); } };
}

function taoLoai<T>(d: DinhNghia<T>) {
  const entityType = `cau_hinh.${d.loai}`;
  /** Bản đã lưu (cũ → mới). `tu` = NGÀY giờ VN của lần lưu (lưu 00:00–06:59 sáng VN không áp ngược cho hôm trước). Dòng hỏng bỏ qua. */
  const doc = (): BanPhienBan<T>[] => {
    let rows: Dong[] = [];
    try { rows = db().prepare('SELECT id, du_lieu, tao_luc FROM cau_hinh_phien_ban WHERE loai = ? ORDER BY id').all(d.loai) as Dong[]; } catch (e) { if (e === DUNG_GOM) throw e; rows = []; }   // DB chưa migrate
    const ds: BanPhienBan<T>[] = [{ id: 0, tu: '', v: d.goc }];
    for (const r of rows) {
      let du: unknown;
      try { du = JSON.parse(r.du_lieu); } catch { console.error('[cau-hinh] bản hỏng', d.loai, r.id); continue; }
      ds.push({ id: r.id, tu: ngayTheoGioVN(r.tao_luc) ?? r.tao_luc.slice(0, 10), luc: r.tao_luc, v: d.ghep(d.goc, du ?? {}) });
    }
    return ds;
  };
  const { ds, xoaNho } = nhoTheoKetNoi(doc);
  const moiNhat = () => ds().at(-1)!;

  /** Bản đang dùng + 30 lần đổi gần nhất (ai · lúc · đổi gì). QT + QL xem. */
  const xem = (p: Principal) => {
    if (!xemDuocBangQuyDoi(p)) throw forbidden(`Chỉ Quản trị hệ thống và Head xem được ${d.ten}.`);
    const hien = moiNhat();
    const rows = db().prepare(
      `SELECT b.id, b.thay_doi, b.khoi_phuc_tu, b.tao_luc, u.full_name AS ten FROM cau_hinh_phien_ban b LEFT JOIN users u ON u.id = b.nguoi_id
        WHERE b.loai = ? ORDER BY b.id DESC LIMIT 30`,
    ).all(d.loai) as Dong[];
    return {
      id: hien.id, v: hien.v, goc: d.goc, suaDuoc: can(p, PERMISSIONS.ADMIN_CONFIG, { anyScope: true }),
      lichSu: rows.map((r) => ({ id: r.id, luc: r.tao_luc, nguoi: r.ten ?? null, khoiPhucTu: r.khoi_phuc_tu, doi: r.thay_doi ? JSON.parse(r.thay_doi) : [] })),
    };
  };

  /**
   * Lưu một bản mới (hiệu lực ngay cho cái sinh sau). `tuPhienBan` = bản người sửa đang thấy; khác bản đang dùng → 409 (không đè). Giống hệt → không
   * thêm bản. Chỉ Quản trị hệ thống (`ADMIN_CONFIG`).
   */
  const luu = (p: Principal, input: { giaTri?: unknown; tuPhienBan?: unknown; khoiPhucTu?: unknown }) => {
    require_(p, PERMISSIONS.ADMIN_CONFIG, { anyScope: true }, `Chỉ Quản trị hệ thống sửa được ${d.ten}.`);
    const loi = d.kiem(input.giaTri);
    /* QTV2 (PTA): câu có biến đi kèm khoá từ điển — web tiếng Anh dịch được (`loi` của util). */
    if (loi) throw loi.khoa ? loiDich(400, loi.khoa, loi.bien, { o: loi.ma }) : badRequest(loi.loi, { o: loi.ma });
    const hien = moiNhat();
    if (Number(input.tuPhienBan) !== hien.id) throw conflict(`Vừa có người sửa ${d.ten} — tải lại rồi sửa tiếp.`);
    const moi = input.giaTri as T;
    const doi = d.khac(hien.v, moi);
    if (doi.length === 0) return { id: hien.id, doi, truocId: hien.id, truocGiaTri: hien.v };
    const khoiPhucTu = input.khoiPhucTu == null ? null : Number(input.khoiPhucTu);
    /* Bản đang dùng có thể hiệu lực từ ngày mai (N325) — bản sau không được có hiệu lực sớm hơn nó: việc sinh hôm nay giữ hạn cũ. */
    const bayGio = (d.dongHo ?? nowNghiepVu)();
    const luc = hien.luc && hien.luc > bayGio ? hien.luc : bayGio;
    const id = Number(db().prepare(
      'INSERT INTO cau_hinh_phien_ban (loai, du_lieu, thay_doi, khoi_phuc_tu, nguoi_id, tao_luc) VALUES (?, ?, ?, ?, ?, ?)',
    ).run(d.loai, JSON.stringify(moi), JSON.stringify(doi), Number.isFinite(khoiPhucTu) ? khoiPhucTu : null, p.userId, luc).lastInsertRowid);
    writeAudit({
      actorUserId: p.userId, action: `${entityType}.${khoiPhucTu != null ? 'khoi_phuc' : 'sua'}`, entityType, entityId: id, entityLabel: d.ten,
      before: Object.fromEntries(doi.map((x) => [d.nhan(x), x.truoc])), after: Object.fromEntries(doi.map((x) => [d.nhan(x), x.sau])),
    });
    xoaNho();
    return { id, doi, truocId: hien.id, truocGiaTri: hien.v };
  };
  return { ds, xoaNho, xem, luu, entityType };
}

/** So hai bản phẳng `{ truong: số }` — `ma` = trường. */
const khacPhang = <T extends Record<string, number>>(cu: T, moi: T): Doi[] =>
  Object.keys(moi).filter((k) => cu[k] !== moi[k]).map((k) => ({ ma: k, truong: '', truoc: cu[k], sau: moi[k] }));

const HAN = taoLoai<HanMacDinh>({
  loai: 'han_mac_dinh', ten: 'hạn mặc định', goc: HAN_MAC_DINH_GOC as unknown as HanMacDinh, kiem: kiemHanMacDinh,
  /* Ghép theo từng hạn VÀ từng trường. Bản lưu trước N325 chưa có `bao_ph_khac` → số báo PH của chính bản đó (việc cũ giữ hạn). */
  ghep: (goc, du) => Object.fromEntries(MA_HAN.map((ma) => [ma, { ...goc[ma], ...(du[ma] ?? (ma === 'bao_ph_khac' ? du.bao_ph_vi_pham : null) ?? {}) }])) as HanMacDinh,
  khac: (cu, moi) => {
    const r: Doi[] = [];
    for (const ma of MA_HAN) for (const [k, v] of Object.entries(moi[ma])) {
      const t = (cu[ma] as Record<string, number>)[k];
      if (t !== v) r.push({ ma, truong: k, truoc: t, sau: v as number });
    }
    return r;
  },
  nhan: (x) => nhanTruongHan(x.ma as MaHan, x.truong),
});
const KY_VONG = taoLoai<KyVongFt>({
  loai: 'ky_vong_ft', ten: 'kỳ vọng MT Fast Track', goc: { ...KY_VONG_FT_GOC }, kiem: kiemKyVongFt, dongHo: nowIso,
  ghep: (goc, du) => ({ ...goc, ...du }), khac: khacPhang, nhan: (x) => TEN_KY_VONG_FT[x.ma as keyof KyVongFt] ?? x.ma,
});
/** "Lên từ" phải dưới "Đạt từ" nhỏ nhất của các chương trình đúng / tổng đang dùng (không thì dải "Lên + bổ trợ" rỗng). Một câu, chỉ lúc lưu. */
function kiemNguongVoiChuongTrinh(v: unknown) {
  const loi = kiemNguongThuong(v);
  if (loi) return loi;
  const r = db().prepare(`SELECT MIN(COALESCE(nguong_dat, ?)) AS n FROM programmes WHERE scoring_mode = 'ratio' AND status = 'active' AND COALESCE(lap_moi_tuan, 1) != 0`).get(RATIO_PASS_THRESHOLD) as { n: number | null } | undefined;
  const dat = Math.round((r?.n ?? RATIO_PASS_THRESHOLD) * 100);
  const khoa = '"Lên từ" phải dưới "Đạt từ" nhỏ nhất của các chương trình ({dat} %).' as const;
  return (v as NguongThuong).len >= dat ? { ma: 'len', loi: khoa.replace('{dat}', String(dat)), khoa, bien: { dat } } : null;
}
const NGUONG = taoLoai<NguongThuong>({
  loai: 'nguong_thuong', ten: 'ngưỡng lớp thường', goc: { ...NGUONG_THUONG_GOC }, kiem: kiemNguongVoiChuongTrinh, dongHo: nowIso,
  ghep: (goc, du) => ({ ...goc, ...du }), khac: khacPhang, nhan: (x) => TEN_NGUONG_THUONG[x.ma as keyof NguongThuong] ?? x.ma,
});
/* Nạp mô-đun này (routes, hàm định kỳ) = mọi hàm luật dùng chung đọc bản trong DB. */
datNguonHan(HAN.ds);
/** Năm mốc lên bản của hạn (phần Meeting, N430, Đợt 35c, Đợt 62, Đợt 90), MỘT câu cho cả năm, nhớ như bảng hạn (mọi bước SOS mở đều hỏi mốc); lỗi đọc → không mốc, như `getConfig`. */
const MOC_HAN = nhoTheoKetNoi(() => new Map((db().prepare('SELECT key, value FROM demo_config WHERE key IN (?, ?, ?, ?, ?)').all(KHOA_HAN_MEETING, KHOA_HAN_BPXL, KHOA_HAN_DOT35, KHOA_HAN_HET_PA, KHOA_HAN_DOT90) as { key: string; value: string }[]).map((r) => [r.key, r.value])));
export const mocHan = (khoa: string, chuaCo = ''): string => {
  try {
    return MOC_HAN.ds().get(khoa) ?? chuaCo;
  } catch (e) {
    if (e === DUNG_GOM) throw e;   // docTruoc (db.ts)
    return chuaCo;
  }
};
datMocHanMeeting(() => mocHan(KHOA_HAN_MEETING));   // PR-63: phần Meeting tạo trước mốc lên bản giữ hạn cũ
datMocHanBpxl(() => mocHan(KHOA_HAN_BPXL));   // N430: Xếp lịch họp tạo trước mốc giữ hạn cũ
datMocHanDot35(() => mocHan(KHOA_HAN_DOT35, '9999-12-31'));   // N479: việc sinh trước mốc giữ hạn cũ; mã mới chạy trước migrate → mọi việc giữ hạn cũ
datMocHanDot90(() => mocHan(KHOA_HAN_DOT90, '9999-12-31'));   // N625: như trên, cho việc Chọn bước SOS
datMocHanHetPa(() => mocHan(KHOA_HAN_HET_PA, '?') === '?' ? demoToday() : mocHan(KHOA_HAN_HET_PA));   // Đợt 62b: Case hết PA từ trước mốc tính từ mốc; mã mới chạy trước migrate → từ hôm nay (chỉ lúc đó mới hỏi ngày, khỏi một câu mỗi Case)
datNguonBand(KY_VONG.ds, NGUONG.ds);

/** Các bản cho phiên đăng nhập (web tính cùng hàm). 0 câu khi không ai sửa. */
export const dsBanHan = HAN.ds;
export const dsBanKyVong = KY_VONG.ds;
export const dsBanNguong = NGUONG.ds;
/**
 * SQL: ngưỡng Mini Test (tỉ lệ) theo bản tại LÚC GHI (`cot` = cột giờ ISO, vd `m.ghi_luc`) — CASE từ bản mới về cũ. Chỉ chèn số và giờ ISO đã kiểm
 * (bản lưu qua `kiemNguongThuong`, `luc` do máy chủ đóng dấu) — không có chữ người dùng.
 */
export function sqlNguongMiniTest(cot: string): string {
  const ds = NGUONG.ds();
  const so = (n: number) => { const x = Number(n) / 100; if (!Number.isFinite(x)) throw new Error('ngưỡng hỏng'); return String(x); };
  const nhanh = ds.slice(1).reverse().filter((b) => !!b.luc && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/.test(b.luc))
    .map((b) => `WHEN ${cot} >= '${b.luc}' THEN ${so(b.v.miniTest)}`);
  return nhanh.length ? `(CASE ${nhanh.join(' ')} ELSE ${so(ds[0].v.miniTest)} END)` : so(ds[0].v.miniTest);
}
/** Xoá nhớ của cả ba loại (lần lưu ở lambda khác không xoá được nhớ của lambda này — hàm định kỳ gọi đầu mỗi lượt). */
export const xoaNhoHan = () => { MOC_HAN.xoaNho(); HAN.xoaNho(); KY_VONG.xoaNho(); NGUONG.xoaNho(); };

/** GET /admin/cau-hinh/han — giữ dạng `{ id, han, goc, suaDuoc, lichSu }` (màn Hạn mặc định). */
export function xemHanMacDinh(p: Principal) { const x = HAN.xem(p); return { ...x, han: x.v }; }
/** PUT /admin/cau-hinh/han { han, tuPhienBan, khoiPhucTu? } → `{ id, doi, truocId, truocHan }`. */
export function luuHanMacDinh(p: Principal, input: { han?: unknown; tuPhienBan?: unknown; khoiPhucTu?: unknown }) {
  const r = HAN.luu(p, { giaTri: input.han, tuPhienBan: input.tuPhienBan, khoiPhucTu: input.khoiPhucTu });
  return { id: r.id, doi: r.doi, truocId: r.truocId, truocHan: r.truocGiaTri };
}

/** QTV2-BAND: GET/PUT /admin/cau-hinh/ky-vong-ft · /admin/cau-hinh/nguong-thuong — `{ id, v, goc, suaDuoc, lichSu }`; PUT `{ giaTri, tuPhienBan, khoiPhucTu? }`. */
const LOAI_BAND: Record<string, { xem: (p: Principal) => unknown; luu: (p: Principal, i: { giaTri?: unknown; tuPhienBan?: unknown; khoiPhucTu?: unknown }) => unknown }> = {
  'ky-vong-ft': KY_VONG, 'nguong-thuong': NGUONG,
};
const loaiBand = (loai: string) => {
  if (!Object.hasOwn(LOAI_BAND, loai)) throw badRequest('Không có mục cấu hình này.');
  return LOAI_BAND[loai];
};
export const xemBand = (p: Principal, loai: string) => loaiBand(loai).xem(p);
export const luuBand = (p: Principal, loai: string, input: { giaTri?: unknown; tuPhienBan?: unknown; khoiPhucTu?: unknown }) => loaiBand(loai).luu(p, input);
