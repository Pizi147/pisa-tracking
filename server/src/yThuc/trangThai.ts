/**
 * MỘT CỬA TRẠNG THÁI Ý THỨC (PR-YT4, T68, K1-26, M-08, T65) — mọi nhãn vi phạm, số "chưa xử lý / cần xử lý / quá hạn", việc `yt_*`,
 * thẻ Báo QL, huy hiệu, chỉ số và Phân tích đều đọc `trangThaiYThuc()` ở đây → luật thuần `shared/domain/yThuc.ts`. SQL ở file này
 * CHỈ nạp dữ liệu và lọc ứng viên; không chép luật (cửa sổ 2 tuần, 5 ngày, thứ tự nhãn) vào SQL.
 *
 * Nạp theo lô 400 id, BA câu cho cả lô (vi phạm + lần xử lý + liên kết · lộ trình + khai bậc · ghi danh hiện tại + ngày Quay lại),
 * nhớ theo request (`nho`) nên một request hỏi cùng em nhiều lần chỉ nạp một lần.
 */
import { DS_JSON, db, docTruoc } from '../db.ts';
import { demoToday } from '../demoConfig.ts';
import { coNho, coKhoa, datNho, nho, xoaNho } from '../platform/nguCanhRequest.ts';
import { nguoiGiuGoc, roiLop } from '../cases/lucHan.ts';
import type { NguoiNhanTin } from './nhacNho.ts';
import {
  LAN_QUAY_LAI_SQL, NGOAI_THANG, bacHienTai, bacTheoThang, KIND_THANG, bacCuaLoai, bacKeTiep, batBuocTu, chuoiThang, nhomEm, trangThaiViPham, hanTheoNgay, hanTai, ngayTheoGioVN,
  type MeasureStatus, type NhanYThucEm, type NhomEm, type TrangThaiViPhamKq, type TrangThaiVp, type ViPhamVao,
  nhomViPham, hanThucHienTuMoc, tenRoute, maTuan, nhanLoaiXuLy, VI_PHAM_TOI_DA_LAN, laChoXuLy, TEN_KHONG_NANG, laKhongNang, CACH_LAN_SQL, TEN_LAN_SQL,
} from '../../../shared/domain/index.ts';

export type XuLyEm = {
  id: number; kind: string; customName: string | null; status: MeasureStatus; performedOn: string | null; quyetLuc: string | null;
  cycleId: number | null; createdAt: string; violationIds: number[]; hanDuyet: string | null;
  /** N159: lúc GVCN mở panel xử lý (null = dữ liệu cũ → `createdAt`) — vi phạm ghi sau mốc này không bị lần đó "bỏ ra". */
  moLuc: string | null;
  /** N159 x4: đề xuất đổi bậc của lần này (sửa lần đã xong, không phải lần mới). */
  thayCho: number | null;
  /** N66: mốc ghi "xong" (`confirmed_at`, thiếu thì `created_at`) — so với mốc khai / sửa cấp bậc. */
  moc: string | null;
  /** N384: lần `done` còn việc Trao đổi với PH hoặc phần họp đang mở (việc báo bổ sung không tính). */
  conMo: boolean;
};
export type ViPhamEm = { id: number; category: string; /** N82: mọi nhóm (`nhom_ds` hoặc [category]). */ categories: string[]; occurredOn: string; reportedOn: string; ghiNhanLuc: string | null; cycleId: number | null; classId: number | null;
  /** N158: lúc ghi (dấu thời gian) · lúc Khôi phục từ Lịch sử gần nhất (null = chưa / đã Hoàn tác). */ createdAt: string; khoiPhucLuc: string | null;
  /** LG-12 */ yeuCau: boolean; khongXuLy: string | null; /** N50 (5): QL "Không xử lý" vượt luật 3 / 2 tuần */ vuotLuat?: boolean };

/**
 * PR-F: MỘT nơi trả lời "vi phạm / nhắc nhở này đã vào lần xử lý nào chưa" (lần xong, chờ Head, đã duyệt; từ chối / nháp / thu hồi / huỷ không tính).
 * Nhắc nhở không có trong `em.viPham` (ngoài luật) nên hỏi ở đây. Id có trong Map = đã vào.
 */
export const daVaoLan = (em: Pick<EmYThuc, 'xuLy'> | undefined): Map<number, 'da_xu_ly' | 'cho_duyet'> => new Map((em?.xuLy ?? [])
  .filter((m) => m.status === 'done' || m.status === 'cho_duyet' || m.status === 'da_duyet')
  .flatMap((m) => m.violationIds.map((id) => [id, m.status === 'cho_duyet' ? 'cho_duyet' : 'da_xu_ly'] as const)));

export type EmYThuc = {
  studentId: number; lopId: number | null; gvcnId: number | null; tamDung: boolean;
  /** Lộ trình hiện tại + chuỗi đếm thang (Q-C). */
  cycleId: number | null; chuoi: number[]; nhanChuoi: string;
  /** N568: lộ trình đang tính là RF → thang bậc riêng. */ rf: boolean;
  bac: number; keTiep: ReturnType<typeof bacKeTiep>;
  /** `cycleId` = lộ trình dòng khai trỏ tới (sửa / hoàn tác ghi đúng dòng này — N36: chuỗi nối dài thì dòng khai có thể không còn ở đầu chuỗi). */
  khai: { bac: number; /** Bậc ghi ở dòng khai; khác `bac` khi HV RF khai RP 1.2, RP 2.2 từ trước N568. */ bacGoc: number; thang: string | null; ghiChu: string; boi: string | null; luc: string; coTheSua: boolean; cycleId: number;
    /** N580: dòng giữ chỗ của thẻ khai lần đầu đang chờ Head, HV chưa khai thật. */ giuCho: boolean;
    /** N66: mốc lưu gần nhất (sửa, không thì khai) — lần xử lý xong sau mốc này mới đẩy bậc. */ moc: string;
    /** N70: yêu cầu SỬA bậc của GVCN đang chờ Head (thẻ `sua_khai_bac`, còn khớp bậc lúc gửi) — bậc ở trên vẫn là bậc cũ. */
    cho: { id: number; bac: number; thang: string | null; ghiChu: string; han: string | null; nguoiXin: number | null } | null } | null;
  /** Em đã từng khai ở chuỗi nào chưa (Q8: không hỏi khai lại). */
  tungKhai: boolean;
  /** Số lần xử lý ĐÃ XONG (`done`) trong chuỗi hiện tại — khai bậc chỉ khi 0 (Q7, H5; rà 11/11 G3-3: đề xuất chờ / bị từ chối không tính). */
  soXuLyChuoi: number;
  viPham: Map<number, TrangThaiViPhamKq>;
  dsViPham: ViPhamEm[];
  /** Đợt 40b: vi phạm đang bị trả lại (chờ GV sửa). */
  biTra: ReadonlySet<number>;
  /** Lần xử lý còn hiệu lực (mọi trạng thái trừ nháp và `thu_hoi`) — MỌI số / bậc / nhãn vi phạm đọc từ đây. */
  xuLy: XuLyEm[];
  /** LUAT-5: lần "Đã thu hồi" — chỉ để hiện dòng thời gian (giữ dòng + lịch sử), không vào bậc, nhãn, số đếm nào. */
  thuHoi: XuLyEm[];
  nhom: NhomEm | null;
  /** Hạn sớm nhất trong các vi phạm bắt buộc (Cần xử lý / Quá hạn vì chưa xử lý). */
  han: string | null;
  soMoi: number; soBatBuoc: number;
  /** LG-12: số vi phạm bắt buộc vì được YÊU CẦU (chưa "Không xử lý") · em có bắt buộc theo luật 3 vi phạm / 2 tuần không (chữ việc `yt_xu_ly`). */
  soYeuCau: number; theoLuat: boolean;
  /** = `theoLuat`, tên gửi web: không nâng bậc thì phải qua Head. N526: vi phạm đã "Báo PH, không nâng bậc" là đã xử lý, không đếm nữa. */
  duBa: boolean;
  /** LG-12: vi phạm bắt buộc THEO LUẬT 3 vi phạm / 2 tuần (bỏ phần "được yêu cầu") — `khongXuLy` chặn trước khi ghi. */
  batBuocLuat: ReadonlySet<number>;
  /** N246: hạn sớm nhất trong các vi phạm "Chờ GVCN quyết" (chưa ghi nhận, chưa vào lần xử lý). */
  hanXem: string | null;
  /** N246: hạn việc "Vi phạm / Xử lý vi phạm" của em = min(hạn bắt buộc, hạn chờ quyết) — không bao giờ lùi. */
  hanXl: string | null;
  /** N504: mọi vi phạm chờ đang bị trả lại — việc Vi phạm không hạn (kể cả hạn đặt tay) tới khi GV gửi lại. */
  choGvSua: boolean;
  /**
   * Đề xuất ĐẠI DIỆN (PR-S3F #7): đã duyệt có ngày duyệt SỚM NHẤT (chưa "Đã thực hiện" — không để đề xuất gửi thêm sau che mất nó); không có thì
   * đề xuất chờ QL mới nhất. `han`: hạn duyệt (chờ) / hạn thực hiện (đã duyệt). `quaHan`: BẤT KỲ đề xuất đã duyệt nào quá 5 ngày chưa thực hiện.
   */
  deXuat: { id: number; kind: string; customName: string | null; status: 'cho_duyet' | 'da_duyet'; han: string | null; quaHan: boolean } | null;
  /** MỌI đề xuất đã duyệt chờ "Đã thực hiện", cũ nhất trước — Công việc sinh một việc cho từng lần xử lý (khoá `yt_thuc_hien:{id}`). */
  daDuyet: { id: number; kind: string; customName: string | null; han: string | null; quaHan: boolean; /** N219 A3: lớp gốc (lớp vi phạm đầu của lần xử lý). */ goc: number | null }[];
  /** N219 A3: lớp gốc của việc Xử lý vi phạm — lớp của vi phạm bắt buộc xử lý SỚM NHẤT (em chuyển lớp trước hạn → GVCN lớp đó giữ). */
  gocXl: number | null;
  /** N273 c14: mốc lớp (max ngày vào lớp đang học, ngày Quay lại) — hạn "Đã thực hiện" của lần đã xong sau khi em vào lớp này tính từ đây. */
  mocLop: string | null;
  /** Có đề xuất đang chờ QL duyệt (kể cả khi đề xuất đại diện là một đề xuất đã duyệt). */
  coChoDuyet: boolean;
  /**
   * N184 (chủ SP 10/12, PTA chốt): LẦN XỬ LÝ ĐANG ĐI — chờ Head duyệt hoặc đã duyệt chưa "Đã thực hiện" (phần GVCN chưa xong; không tính đề xuất đổi bậc
   * của lần đã xong). Một em chỉ một lần đang đi: có thì không tạo lần mới — vi phạm mới gộp vào lần này. Lần `done` còn Trao đổi với PH mở KHÔNG tính.
   * N384: có thể hai lần cùng đi (tạo lần mới khi lần kia còn dở) → lần MỚI nhất.
   */
  lanDangDi: { id: number; kind: string; customName: string | null; status: 'cho_duyet' | 'da_duyet' } | null;
  /**
   * N384 luật 5: LẦN CÒN DỞ của lộ trình đang học — chờ Head, đã duyệt chưa xong, hoặc đã xong mà Trao đổi với PH / họp còn mở. Nhiều lần → lần mới nhất chưa đủ 8 mục
   * (đủ hết thì mới nhất). Đang chờ đổi bậc → chính đề xuất đó (`choHead`), không phải lần cũ.
   */
  lanDo: { id: number; nhan: string; status: 'cho_duyet' | 'da_duyet' | 'done'; choHead: boolean; tuan: string; soMuc: number } | null;
  /** K2-06 (N184, N246): còn việc "Vi phạm / Xử lý vi phạm" — có vi phạm bắt buộc HOẶC chờ GVCN quyết, không Tạm dừng, không đề xuất chờ duyệt, không lần đang đi
   *  (vi phạm mới gộp vào lần đó — một em một việc). MỘT điều kiện cho /my-work, khối việc, chuông, hồ sơ. */
  conViecXuLy: boolean;
  /** Ngày lần xử lý xong gần nhất (mọi chuỗi) — nhóm "Đã xử lý (7 ngày)". */
  xuLyGanNhat: string | null;
};

const LO = 400;
const cho = (n: number) => Array.from({ length: n }, () => '?').join(',');
/** GVCN đang hiệu lực (tham số: hôm nay ×2) của lớp ghi danh `e` — việc Ý thức về người này; `trangThaiYThuc` và lọc "Của tôi" (`ungVienVaThe`) dùng chung. */
export const GVCN_LOP_SQL = (e: string) => `(SELECT ta.user_id FROM teacher_assignments ta WHERE ta.class_id = ${e}.class_id AND ta.is_core = 1 AND ta.status = 'active'
                AND ta.effective_from <= ? AND (ta.effective_to IS NULL OR ta.effective_to >= ?) ORDER BY ta.id LIMIT 1)`;

/**
 * Trạng thái Ý thức của các em (Map theo id). Em không tồn tại vẫn có một dòng rỗng (không vi phạm) để nơi gọi khỏi kiểm null.
 * `homNay` mặc định ngày nghiệp vụ.
 */
/**
 * Bậc đang có của dòng khai `k` (bí danh `y_thuc_khai_bac`) bằng SQL: `bacHienTai` cho thẻ `sua_khai_bac` (luật tự đóng thẻ chạy bằng một câu). Lộ trình của chuỗi = từ lộ trình dòng khai trỏ
 * tới trở đi; lần xử lý chỉ tính khi xong SAU mốc khai nên chuỗi cũ không lọt. Chưa quy theo thang RF (`bacTheoThang`): nơi so đọc `BAC_RF_SQL`. Đ69-19 so với `trangThaiYThuc`.
 * `toi` = biểu thức mốc: bậc tính tới lúc đó.
 */
export const BAC_DANG_CO_SQL = (k: string, toi?: string): string => `MAX(${k}.bac, COALESCE((SELECT MAX(CASE ${KIND_THANG.map((x) => `WHEN dc_.kind = '${x}' THEN ${bacCuaLoai(x)}`).join(' ')}
    WHEN dc_.kind GLOB 'report_[0-9]*' THEN CAST(substr(dc_.kind, 8) AS INTEGER) ELSE 0 END) FROM discipline_measures dc_
  WHERE dc_.student_id = ${k}.student_id AND dc_.status = 'done' AND dc_.cycle_id >= ${k}.chuoi_cycle_id AND COALESCE(dc_.confirmed_at, dc_.created_at) > COALESCE(${k}.sua_luc, ${k}.khai_luc)${toi ? ` AND COALESCE(dc_.confirmed_at, dc_.created_at) <= ${toi}` : ''}), 0))`;
/** `bacTheoThang` bằng SQL. `x` = biểu thức bậc, `rf` = điều kiện SQL. */
export const BAC_RF_SQL = (x: string, rf: string): string => `(CASE WHEN ${rf} AND ${x} IN (2, 5) THEN ${x} - 1 ELSE ${x} END)`;

/**
 * N580: GVCN khai LẦN ĐẦU thấp hơn bậc HV đang có (bậc do lần xử lý) → thẻ Sửa cấp bậc chờ Head, thẻ cần một dòng khai để bám: dòng GIỮ CHỖ, bậc 0, `sua_luc` = mốc này (trước mọi lần xử lý)
 * nên bậc vẫn do các lần xử lý quyết. Chỉ tính khi thẻ còn chờ VÀ còn khớp (`khaiCho`); Head từ chối, GVCN rút, thẻ tự đóng thì HV lại là chưa khai (dòng ở lại để Hoàn tác rút, Huỷ quyết định dùng).
 */
export const MOC_GIU_CHO = '2000-01-01T00:00:00.000Z';

/** N70: thẻ sửa bậc đang chờ CÒN KHỚP dòng khai (cùng lộ trình, bậc lúc gửi = bậc hiện tại) — lệch (Head vừa sửa thẳng, HV vừa có thêm lần xử lý) thì coi như không còn chờ; quét đóng thẻ (`chet`). */
function khaiCho(k: { chuoi_cycle_id: number; bac: number; cho?: string | null }, bacCo: number, rf: boolean): NonNullable<EmYThuc['khai']>['cho'] {
  if (!k.cho) return null;
  const y = JSON.parse(k.cho) as { id: number; han: string | null; nguoiXin: number | null; d: { bacCu?: number; bacDangCo?: number; bac?: number; thang?: string | null; ghiChu?: string; cycleId?: number } | null };
  if (!y.d || y.d.cycleId !== k.chuoi_cycle_id || y.d.bacCu !== k.bac || typeof y.d.bac !== 'number') return null;
  /* Đợt 69: bậc đang có khác lúc gửi. Thẻ gửi từ trang cũ (không có `bacDangCo`) mà xin đúng bậc khai: bậc đang có cao hơn thì áp vào là mất bậc. */
  if (y.d.bacDangCo === undefined ? y.d.bac === y.d.bacCu && y.d.bac < bacCo : bacTheoThang(y.d.bacDangCo, rf) !== bacCo) return null;
  return { id: y.id, bac: y.d.bac, thang: y.d.thang ?? null, ghiChu: y.d.ghiChu ?? '', han: y.han, nguoiXin: y.nguoiXin };
}

/** Hạn "Đã thực hiện" của lần xử lý tính từ ngày Head duyệt (`quyet_luc`). PR-20b K2-20: panel lần đã xong đọc cùng hàm (không còn "Chưa có hạn"). */
export const hanThucHienTu = (quyetLuc: string | null): string | null =>
  (quyetLuc ? hanThucHienTuMoc(quyetLuc, null) : null);

export function trangThaiYThuc(studentIds: readonly number[], homNay = demoToday()): Map<number, EmYThuc> {
  const ids = [...new Set(studentIds)];
  const khoa = (id: number) => `yt4:${homNay}:${id}`;
  const out = new Map<number, EmYThuc>();
  const canNap = coNho() ? ids.filter((id) => !coKhoa(khoa(id))) : ids;
  for (let i = 0; i < canNap.length; i += LO) {
    for (const [id, em] of napLo(canNap.slice(i, i + LO), homNay)) {
      datNho(khoa(id), em);
      out.set(id, em);
    }
  }
  for (const id of ids) if (!out.has(id)) out.set(id, nho(khoa(id), () => napLo([id], homNay).get(id)!));
  return out;
}

/**
 * N304: hồ sơ HV mở ở lộ trình CŨ (ngoài chuỗi đang tính) — bậc, chuỗi, khai của lộ trình đó, chỉ để xem: không việc, không hạn, không lần đang đi; trạng thái vi phạm
 * giữ như thật ("Lộ trình cũ — không tính"). null = lộ trình không phải của HV.
 */
export function trangThaiLoTrinhCu(sid: number, cycleId: number, homNay: string): EmYThuc | null {
  const cu = napLo([sid], homNay, cycleId).get(sid)!;
  return !cu.chuoi.length ? null : { ...cu, viPham: trangThaiYThuc([sid], homNay).get(sid)!.viPham, nhom: null, han: null, hanXem: null, hanXl: null, soMoi: 0, soBatBuoc: 0, soYeuCau: 0,
    deXuat: null, lanDangDi: null, lanDo: null, daDuyet: [], coChoDuyet: false, conViecXuLy: false };
}

/* S5: danh sách em một tham số JSON (`DS_JSON`) — cùng chuỗi SQL cho mọi cỡ lô. */
const ph = DS_JSON;
const cauViPhamXuLy = (json: string): any[] => (db().prepare(
    /* VIEC-NHO 2: MỌI cột vế đầu có AS (cả cột trần `id`) — Turso đặt tên cột khác libsql file (như `scoreHistoryOf` #256; DTL1). */
    `SELECT 0 AS loai, id AS id, student_id AS student_id, cycle_id AS cycle_id,
            category AS a, occurred_on AS b, reported_on AS c, ghi_nhan_luc AS d, class_id AS e, yeu_cau_xu_ly AS f, khong_xu_ly_luc AS g, khong_xu_ly_vuot AS h, nhom_ds AS i,
            created_at AS j, khoi_phuc_luc AS k,
            EXISTS (SELECT 1 FROM vi_pham_tra_lai t WHERE t.violation_id = violations.id AND t.trang_thai = 'mo') AS con_mo,
            CASE WHEN EXISTS (SELECT 1 FROM vi_pham_tra_lai t WHERE t.violation_id = violations.id) THEN (SELECT MAX(t.xong_luc) FROM vi_pham_tra_lai t WHERE t.violation_id = violations.id AND (t.trang_thai = 'xong' AND t.ket_qua IN ('da_sua', 'khong_sua', 'giu_nguyen') OR t.trang_thai = 'rut' AND t.xong_boi IS NOT NULL)) END AS gui_lai
       FROM violations WHERE student_id IN (${ph}) AND chi_nhac = 0   /* TINH-HINH: nhắc nhở ngoài luật, bậc, việc */
     UNION ALL
     SELECT 1, m.id, m.student_id, m.cycle_id, m.kind, m.status, m.performed_on, m.quyet_luc, mv.violation_id, ${TEN_LAN_SQL('m')}, m.created_at,
            (SELECT y.han_duyet FROM yeu_cau_duyet y WHERE y.loai = 'y_thuc' AND y.doi_tuong_loai = 'discipline_measure'
                AND y.doi_tuong_id = m.id AND y.trang_thai = 'cho'), m.confirmed_at, m.mo_luc, m.thay_cho,
            CASE WHEN m.status = 'done' THEN EXISTS (SELECT 1 FROM viec_bao_ph b WHERE b.measure_id = m.id AND b.trang_thai = 'mo')
              OR EXISTS (SELECT 1 FROM meeting_phan mp WHERE mp.xu_ly_id = m.id AND mp.trang_thai = 'mo') END, NULL
       FROM discipline_measures m LEFT JOIN measure_violations mv ON mv.measure_id = m.id
      WHERE m.student_id IN (${ph}) AND m.status NOT IN ('nhap', 'rut')
     ORDER BY 1, 6, 2`).all(json, json) as any[]);
const cauLoTrinh = (json: string): any[] => (db().prepare(
    `SELECT lc.id, lc.student_id, lc.seq, lc.route, lc.route_ten, lc.status, lc.reset_bac_y_thuc, k.bac, k.thang, k.ghi_chu, k.khai_luc, k.sua_luc, u.full_name AS boi,
            /* N70: thẻ sửa bậc đang chờ của HV — câu con theo chỉ mục một-thẻ-chờ (ux_ycd_dang_cho), chỉ ở dòng có khai; không thêm vòng mạng. */
            CASE WHEN k.id IS NOT NULL THEN (SELECT json_object('id', y.id, 'han', y.han_duyet, 'nguoiXin', y.nguoi_xin, 'd', json(y.du_lieu)) FROM yeu_cau_duyet y
               WHERE y.loai = 'sua_khai_bac' AND y.doi_tuong_loai = 'hoc_vien_khai_bac' AND y.doi_tuong_id = lc.student_id AND y.trang_thai = 'cho') END AS cho
       FROM learning_cycles lc LEFT JOIN y_thuc_khai_bac k ON k.chuoi_cycle_id = lc.id AND k.student_id = lc.student_id
       LEFT JOIN users u ON u.id = COALESCE(k.sua_boi, k.khai_boi)   /* PTA rà #2016: người + ngày = lần sửa mới nhất */
      WHERE lc.student_id IN (${ph})`).all(json) as any[]);
const cauGhiDanh = (json: string, homNay: string): any[] => (db().prepare(
    `SELECT s.id, s.status AS s_status, s.archived_at AS s_luu_tru, e.class_id, e.started_at,
            ${LAN_QUAY_LAI_SQL('s.id', 'ca_hai')} AS quay_lai,   -- Lưu trữ (26/11): lần quay lại THẬT (sau một lần dừng) — cùng mốc với việc chấm
            ${GVCN_LOP_SQL('e')} AS gvcn
       FROM students s LEFT JOIN enrollments e ON e.student_id = s.id AND e.status IN ('active', 'paused')
      WHERE s.id IN (${ph}) ORDER BY e.id`).all(homNay, homNay, json) as any[]);
/** Đợt 28b (`docTruoc`): ba câu của `trangThaiYThuc` không chờ nhau. Phải khai kèm một hàm gọi `trangThaiYThuc` với đúng danh sách này. */
export function docTrangThai(studentIds: readonly number[], homNay = demoToday()): (() => unknown)[] {
  const ids = [...new Set(studentIds)];
  if (!ids.length || ids.length > LO) return [];
  const json = JSON.stringify(ids);
  return [() => cauViPhamXuLy(json), () => cauLoTrinh(json), () => cauGhiDanh(json, homNay)];
}

/** `xemLt` (N304): tính như thể HV đang ở lộ trình này. */
function napLo(lo: number[], homNay: string, xemLt?: number): Map<number, EmYThuc> {
  const json = JSON.stringify(lo);
  docTruoc([() => cauViPhamXuLy(json), () => cauLoTrinh(json), () => cauGhiDanh(json, homNay)]);   // Đợt 86: ba câu không chờ nhau
  /*
   * Vi phạm (`loai` 0) và lần xử lý + liên kết (`loai` 1) chung MỘT câu UNION ALL — mỗi câu trên Turso ~20–50 ms. Cột chung đặt tên
   * trung tính; ý nghĩa theo `loai` ghi ngay dưới.
   *   loai 0: a = category · b = occurred_on · c = reported_on · d = ghi_nhan_luc · e = class_id · f = yeu_cau_xu_ly · g = khong_xu_ly_luc (LG-12) · h = khong_xu_ly_vuot (N50 câu 5) · i = nhom_ds (N82)
   *           j = created_at · k = khoi_phuc_luc (N158) · con_mo = đang bị trả lại · gui_lai = lúc GV gửi lại, hoặc người trả rút, gần nhất (N504, N517 ⑥; máy rút thì không)
   *   loai 1: a = kind · b = status · c = performed_on · d = quyet_luc · e = violation_id · f = custom_name · g = created_at · h = hạn thẻ chờ · i = confirmed_at (N66)
   *           j = mo_luc (N159) · con_mo (N384)
   */
  const vp = new Map<number, ViPhamEm[]>(), biTra = new Set<number>(), guiLai = new Map<number, string>();
  const xl = new Map<number, Map<number, XuLyEm>>();
  for (const r of cauViPhamXuLy(json)) {
    if (r.loai === 0) {
      const a = vp.get(r.student_id) ?? []; vp.set(r.student_id, a);
      if (r.con_mo) biTra.add(r.id);
      if (r.gui_lai) guiLai.set(r.id, r.gui_lai);
      a.push({ id: r.id, category: r.a, categories: nhomViPham({ category: r.a, nhom_ds: r.i }), occurredOn: r.b, reportedOn: r.c, ghiNhanLuc: r.d ?? null, cycleId: r.cycle_id ?? null, classId: r.e ?? null, yeuCau: !!r.f, khongXuLy: r.g ?? null, vuotLuat: !!r.g && !!r.h,
        createdAt: r.j, khoiPhucLuc: r.k ?? null });
      continue;
    }
    const theoEm = xl.get(r.student_id) ?? new Map<number, XuLyEm>(); xl.set(r.student_id, theoEm);
    let m = theoEm.get(r.id);
    if (!m) {
      m = { id: r.id, kind: r.a, customName: r.f ?? null, status: r.b, performedOn: r.c ?? null,
        quyetLuc: r.d ?? null, cycleId: r.cycle_id ?? null, createdAt: r.g, violationIds: [], hanDuyet: r.h ?? null, moc: r.i ?? r.g ?? null, moLuc: r.j ?? null, thayCho: r.k ?? null, conMo: !!r.con_mo };
      theoEm.set(r.id, m);
    }
    if (r.e != null) m.violationIds.push(r.e);
  }
  /* Lộ trình + dòng khai bậc (nếu có) của lộ trình đó — một câu. Khai trỏ lộ trình ĐẦU chuỗi, luôn là lộ trình của chính em. */
  const lt = new Map<number, { id: number; seq: number; route: string | null; ten: string | null; status: string; resetBac: boolean }[]>();
  const kb = new Map<number, any[]>();
  for (const r of cauLoTrinh(json)) {
    const a = lt.get(r.student_id) ?? []; lt.set(r.student_id, a);
    a.push({ id: r.id, seq: r.seq, route: r.route ?? null, ten: tenRoute(r), status: r.status, resetBac: !!r.reset_bac_y_thuc });
    if (r.bac != null) {
      const k = kb.get(r.student_id) ?? []; kb.set(r.student_id, k);
      k.push({ chuoi_cycle_id: r.id, bac: r.bac, thang: r.thang, ghi_chu: r.ghi_chu, khai_luc: r.khai_luc, sua_luc: r.sua_luc, boi: r.boi, cho: r.cho });
    }
  }
  /* Ghi danh hiện tại (đang học hoặc tạm dừng) mới nhất + GVCN đang hiệu lực của lớp đó + trạng thái em + ngày Quay lại gần nhất. */
  const gd = new Map<number, { lopId: number | null; batDau: string | null; gvcn: number | null; tamDung: boolean; ketThuc?: boolean }>();
  const quayLai = new Map<number, string>(), quayLaiLuc = new Map<number, string>();
  for (const r of cauGhiDanh(json, homNay)) {
    gd.set(r.id, { lopId: r.class_id ?? null, batDau: r.started_at ?? null, gvcn: r.gvcn ?? null, tamDung: r.s_status === 'inactive', ketThuc: r.s_status === 'finished' && !!r.s_luu_tru });
    const [ngay, luc] = JSON.parse(r.quay_lai) as [string | null, string];
    if (ngay) { quayLai.set(r.id, ngay); quayLaiLuc.set(r.id, luc); }
  }

  const out = new Map<number, EmYThuc>();
  for (const sid of lo) {
    const g = gd.get(sid) ?? { lopId: null, batDau: null, gvcn: null, tamDung: false, ketThuc: false };
    const dsVp = vp.get(sid) ?? [];
    const lopVp = new Map(dsVp.map((v) => [v.id, v.classId]));
    /* LUAT-5: tách lần đã thu hồi MỘT lần ở đây — mọi nơi đọc `xuLy` (bậc, vi phạm, chuỗi, đề xuất, Phân tích, Công việc) tự bỏ nó. */
    const tatCaXl = [...(xl.get(sid)?.values() ?? [])];
    const dsXl = tatCaXl.filter((m) => m.status !== 'thu_hoi' && m.status !== 'huy');   // N125 ②: lần huỷ (hết vi phạm) không tính bậc
    const theoVp = new Map<number, ViPhamVao['xuLy']>();
    for (const m of dsXl) {
      for (const v of m.violationIds) {
        const a = theoVp.get(v) ?? []; theoVp.set(v, a);
        a.push({ id: m.id, kind: m.kind, status: m.status, performedOn: m.performedOn, quyetLuc: m.quyetLuc, customName: m.customName });
      }
    }
    /* Lưu trữ (chủ SP 26/11): việc Ý thức phát sinh TRƯỚC lần quay lại học thật gần nhất không mở lại — vi phạm chưa xử lý (`dungLuuTru`), đề xuất chờ / đã duyệt.
       Ngày so theo giờ VN (mốc dấu thời gian UTC → `ngayTheoGioVN`, rà #2223 P2-4). Vi phạm có lần xử lý TẠO SAU mốc (GVCN đề xuất lại) đi luồng thường (P2-2).
       Em Kết thúc học (đang Lưu trữ): mọi vi phạm chưa xử lý Dừng — Hoàn tác / Học lại xoá Lưu trữ thì tự trả (P2-5). */
    const ql = quayLai.get(sid)?.slice(0, 10) ?? null;
    /* N539 ①: cùng ngày thì so giờ ghi thật (`lucGhi`; mặc định chính `luc`). */
    const truocQl = (luc: string | null | undefined, lucGhi: string | null | undefined = luc) => {
      if (!ql || !luc) return false;
      const x = ngayTheoGioVN(luc) ?? luc.slice(0, 10);
      return x < ql || (x === ql && !!lucGhi && lucGhi.length > 10 && lucGhi < quayLaiLuc.get(sid)!);
    };
    const coXuLySau = new Set(dsXl.filter((m) => !truocQl(m.createdAt)).flatMap((m) => m.violationIds));
    /* N158: lần xử lý bỏ vi phạm ra = lần ghi SAU vi phạm (và sau Khôi phục) không gồm nó; Head từ chối không tính (xử lý không diễn ra). */
    /* N246: ngày (giờ VN) của dấu thời gian thật — không quá `homNay` (bản thử có ngày demo lùi: so được với ngày ghi / ngày chạm ngưỡng theo ngày demo). */
    const ngayVN = (luc: string | null): string | null => { if (!luc) return null; const x = ngayTheoGioVN(luc) ?? luc.slice(0, 10); return x > homNay ? homNay : x; };
    const xlBoRa = dsXl.filter((m) => m.status !== 'tu_choi').sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1));
    const boRaTu = (v: ViPhamEm): string | null => {
      const tu = v.khoiPhucLuc && v.khoiPhucLuc > v.createdAt ? v.khoiPhucLuc : v.createdAt;
      /* N159 (sửa [XM] panel mở): so với lúc GVCN MỞ panel — vi phạm ghi trong lúc panel đang mở chưa được thấy, không tính là bị bỏ ra. */
      const m = xlBoRa.find((x) => (x.moLuc ?? x.createdAt) > tu && !x.violationIds.includes(v.id));
      return m ? ngayVN(m.createdAt) : null;
    };
    /* N246: "Chỉ ghi nhận" (`ghi_nhan_luc` — cả dấu "Đã xem" cũ, máy lúc deploy) còn hiệu lực khi không có Khôi phục SAU nó. */
    const ghiNhan = (v: ViPhamEm) => (v.ghiNhanLuc && (!v.khoiPhucLuc || v.ghiNhanLuc > v.khoiPhucLuc) ? ngayVN(v.ghiNhanLuc) : null);
    /* N203 (chủ SP 10/12): Ý thức tính RIÊNG theo lộ trình — cùng chuỗi với bậc (`chuoiThang`). Vi phạm / lần xử lý của lộ trình đã kết thúc: không chặn,
       không đếm, không sinh việc ở lộ trình mới; chỉ xem (vi phạm "Lộ trình cũ"). Vi phạm không gắn lộ trình (dữ liệu cũ) vẫn tính như trước. */
    const cycles = lt.get(sid) ?? [];
    const hienTai = (xemLt != null ? cycles.filter((c) => c.id === xemLt) : [...cycles]).sort((a, b) => Number(b.status === 'active') - Number(a.status === 'active') || b.seq - a.seq)[0] ?? null;
    const chuoi = hienTai ? chuoiThang(cycles, hienTai.id) : [];
    const trongChuoi = new Set(chuoi);
    /* Em chưa có lộ trình nào (dữ liệu dựng tay): mọi lần xử lý tính vào một chuỗi. */
    const xlChuoi = chuoi.length ? dsXl.filter((m) => m.cycleId != null && trongChuoi.has(m.cycleId)) : dsXl;
    /* Việc / hạn / chặn: lần xử lý của chuỗi đang tính + lần không gắn lộ trình (dữ liệu cũ — như vi phạm). */
    const xlTinh = chuoi.length ? dsXl.filter((m) => m.cycleId == null || trongChuoi.has(m.cycleId)) : dsXl;
    const vao: ViPhamVao[] = dsVp.map((v) => ({ id: v.id, occurredOn: v.occurredOn, reportedOn: v.reportedOn, boRaTu: boRaTu(v), ghiNhan: ghiNhan(v), khoiPhuc: ngayVN(v.khoiPhucLuc),
      yeuCau: v.yeuCau, khongXuLy: v.khongXuLy, vuotLuat: v.vuotLuat,
      dungLuuTru: !!g.ketThuc || (truocQl(v.reportedOn, v.createdAt) && !coXuLySau.has(v.id)),
      ...(chuoi.length && v.cycleId != null && !trongChuoi.has(v.cycleId) ? { loTrinhCu: true } : {}), xuLy: theoVp.get(v.id) ?? [] }));
    /* N504: vi phạm còn ở GV thì theo lần gửi lại mới nhất của HV — GV gửi lại từng vi phạm một, việc không đỏ vì vi phạm chưa gửi. */
    const guiMoi = vao.map((v) => guiLai.get(v.id)).filter((x): x is string => !!x).sort().pop() ?? null;
    if (guiMoi) for (const v of vao) v.guiLai = ngayVN(biTra.has(v.id) ? guiMoi : guiLai.get(v.id) ?? null);
    const bb = batBuocTu(vao);
    const mocLop = [g.batDau?.slice(0, 10), quayLai.get(sid)?.slice(0, 10)].filter((x): x is string => !!x).sort().pop() ?? null;
    const dd = xlTinh.filter((m) => (m.status === 'cho_duyet' || m.status === 'da_duyet') && !m.thayCho
      && !truocQl(m.status === 'da_duyet' ? m.quyetLuc ?? m.createdAt : m.createdAt)).sort((a, b) => b.id - a.id)[0];
    const lanDangDi = dd ? { id: dd.id, kind: dd.kind, customName: dd.customName, status: dd.status as 'cho_duyet' | 'da_duyet' } : null;
    const doiBac = new Set(xlTinh.filter((m) => m.status === 'cho_duyet').map((m) => m.thayCho));
    const dangDo = xlTinh.filter((m) => (m.status === 'done' ? m.conMo : (m.status === 'cho_duyet' || m.status === 'da_duyet') && !truocQl(m.status === 'da_duyet' ? m.quyetLuc ?? m.createdAt : m.createdAt))
      && !doiBac.has(m.id)).sort((a, b) => b.id - a.id);
    const ld = dangDo.find((m) => m.violationIds.length < VI_PHAM_TOI_DA_LAN) ?? dangDo[0];
    const lanDo = !ld ? null : { id: ld.id, nhan: nhanLoaiXuLy(ld.kind, ld.customName), status: ld.status as 'cho_duyet' | 'da_duyet' | 'done', choHead: ld.status === 'cho_duyet',
      tuan: maTuan(ld.performedOn ?? ngayVN(ld.quyetLuc ?? ld.createdAt)!).ma, soMuc: ld.violationIds.length };
    const xong = dsXl.filter((m) => m.status === 'done' && m.performedOn).map((m) => m.performedOn!).sort().pop() ?? null;
    /* N273 c14 (thay N269 ⑩): chuyển lớp mọi kiểu → hạn tính lại từ `mocLop` (ngày vào lớp mới). */
    const n = { homNay, mocLop, tamDung: g.tamDung, dangDi: !!lanDangDi, xongGanNhat: xong };
    const viPham = new Map(vao.map((v) => [v.id, trangThaiViPham(v, bb.get(v.id) ?? null, n)]));
    /* N504: MỌI vi phạm chờ của HV đang bị trả lại → hạn dừng như HV Tạm dừng (không hạn, không quá hạn) tới khi GV gửi lại; việc và số đếm giữ nguyên. */
    const dangCho = vao.filter((v) => laChoXuLy(viPham.get(v.id)!));
    const choGvSua = dangCho.length > 0 && dangCho.every((v) => biTra.has(v.id));
    if (choGvSua) for (const v of dangCho) viPham.set(v.id, trangThaiViPham(v, bb.get(v.id) ?? null, { ...n, tamDung: true }));

    /* Rà 11/11 G3-3: chỉ lần `done` là lần xử lý — đề xuất chờ duyệt / bị từ chối / đã duyệt chưa làm không khoá Khai cấp bậc. */
    const xongChuoi = xlChuoi.filter((m) => m.status === 'done');
    /* Khai trỏ lộ trình đầu chuỗi lúc khai. N36: lớp thường → FT nay nối chuỗi — dòng khai ở lộ trình FT (đầu chuỗi theo luật cũ) vẫn tính; nhiều dòng
       trong một chuỗi (dữ liệu cũ) → dòng ở lộ trình MỚI nhất, đúng bậc em đang thấy trước N36. */
    const rf = hienTai?.route === 'RF', bacXuLy = bacTheoThang(bacHienTai(xongChuoi, null), rf);
    const dongKhaiThat = (k: any): boolean => k.sua_luc !== MOC_GIU_CHO || (trongChuoi.has(k.chuoi_cycle_id) && !!khaiCho(k, bacXuLy, rf));
    const khaiRow = (kb.get(sid) ?? []).filter((k) => trongChuoi.has(k.chuoi_cycle_id) && dongKhaiThat(k))
      .sort((a, b) => chuoi.indexOf(b.chuoi_cycle_id) - chuoi.indexOf(a.chuoi_cycle_id))[0] ?? null;
    const mocKhai: string | null = khaiRow ? khaiRow.sua_luc ?? khaiRow.khai_luc : null;
    const bac = bacTheoThang(bacHienTai(xongChuoi, khaiRow?.bac ?? null, mocKhai), rf);

    /* PR-S3F #7: V4-9 cho đề xuất bất cứ lúc nào nên có thể hai đề xuất cùng lúc — đã duyệt (sớm nhất) thắng, rồi mới tới chờ duyệt (mới nhất). */
    /* N273 c14: em vào lớp đang học sau ngày Head duyệt (chuyển lớp) → hạn "Đã thực hiện" tính lại từ ngày vào lớp (GVCN mới nhận). */
    const hanThucHien = (m: XuLyEm) => (g.tamDung || !m.quyetLuc ? null : hanThucHienTuMoc(m.quyetLuc, mocLop));
    const daDuyet = xlTinh.filter((m) => m.status === 'da_duyet' && !truocQl(m.quyetLuc ?? m.createdAt))
      .sort((a, b) => (a.quyetLuc ?? '').localeCompare(b.quyetLuc ?? '') || a.id - b.id)
      .map((m) => { const han = hanThucHien(m); return { id: m.id, kind: m.kind, customName: m.customName, han, quaHan: !!han && homNay > han,
        goc: m.violationIds.map((v) => lopVp.get(v)).find((x) => x != null) ?? null }; });
    const choDuyet = xlTinh.filter((m) => m.status === 'cho_duyet' && !truocQl(m.createdAt)).sort((a, b) => b.id - a.id)[0] ?? null;
    const dx = daDuyet[0] ? { ...daDuyet[0], status: 'da_duyet' as const } : choDuyet ? { id: choDuyet.id, kind: choDuyet.kind, customName: choDuyet.customName, status: 'cho_duyet' as const } : null;
    const hanDx = daDuyet[0] ? daDuyet[0].han : choDuyet ? choDuyet.hanDuyet : null;
    const dxQuaHan = daDuyet.some((x) => x.quaHan);

    const ds: TrangThaiVp[] = [...viPham.values()].map((x) => x.t);
    if (dxQuaHan) ds.push('qua_han');
    const batBuoc = [...viPham.values()].filter((x) => x.t === 'can_xu_ly' || x.lyDoQuaHan === 'xu-ly');
    const moi = [...viPham.values()].filter((x) => x.t === 'moi' || x.lyDoQuaHan === 'xem');
    const dangBb = (id: number) => { const x = viPham.get(id); return !!x && (x.t === 'can_xu_ly' || x.lyDoQuaHan === 'xu-ly'); };
    /* LG-12: bản đồ luật 3 (bỏ cờ yêu cầu) — tính MỘT lần, chỉ khi em có vi phạm còn được yêu cầu; không có thì chính là `bb`. */
    const luat = vao.some((v) => v.yeuCau && !v.khongXuLy) ? batBuocTu(vao.map((v) => ({ ...v, yeuCau: false }))) : bb;
    const soYeuCau = vao.filter((v) => v.yeuCau && !v.khongXuLy && dangBb(v.id)).length;
    const theoLuat = [...luat.keys()].some(dangBb);
    const minHan = (a: TrangThaiViPhamKq[]) => a.map((x) => x.han).filter((h): h is string => !!h).sort()[0] ?? null;
    const route = hienTai?.ten ?? null;

    out.set(sid, {
      studentId: sid, lopId: g.lopId, gvcnId: g.gvcn, tamDung: g.tamDung,
      cycleId: hienTai?.id ?? null, chuoi,
      /* N36: chuỗi lớp thường → FT (FT luôn đứng cuối chuỗi — chuoiThang cắt sau lộ trình FT) ghi cả hai đầu. */
      nhanChuoi: !route ? 'lớp thường' : chuoi.length > 1 ? `lớp thường → ${route}` : route,
      rf, bac, keTiep: bacKeTiep(bac, rf),
      khai: khaiRow ? {
        bac: bacTheoThang(khaiRow.bac, rf), bacGoc: khaiRow.bac, thang: khaiRow.thang ?? null, ghiChu: khaiRow.ghi_chu, boi: khaiRow.boi ?? null, luc: mocKhai === MOC_GIU_CHO ? khaiRow.khai_luc : mocKhai!,
        /* N50 (8) (chủ SP 16/11, A1-21): GVCN tự sửa bậc đã khai mọi lúc (lịch sử ở nhật ký) — thay "chỉ QL sửa sau khi có lần xử lý trên web". */
        coTheSua: true, cycleId: khaiRow.chuoi_cycle_id, moc: mocKhai!, giuCho: mocKhai === MOC_GIU_CHO, cho: khaiCho(khaiRow, bac, rf),
      } : null,
      tungKhai: (kb.get(sid) ?? []).some(dongKhaiThat),
      soXuLyChuoi: xongChuoi.length,
      viPham, dsViPham: dsVp, biTra, xuLy: dsXl, thuHoi: tatCaXl.filter((m) => m.status === 'thu_hoi'),
      nhom: nhomEm({ ds, coDeXuatCho: !!dx, xuLyGanNhat: xong }, homNay),
      han: minHan(batBuoc), soMoi: moi.length, soBatBuoc: batBuoc.length, hanXem: minHan(moi), hanXl: minHan([...batBuoc, ...moi]), choGvSua, soYeuCau, theoLuat, duBa: theoLuat, batBuocLuat: new Set(luat.keys()),
      deXuat: dx ? { id: dx.id, kind: dx.kind, customName: dx.customName, status: dx.status, han: hanDx, quaHan: dxQuaHan } : null,
      daDuyet, coChoDuyet: !!choDuyet, lanDangDi, lanDo, conViecXuLy: !g.tamDung && batBuoc.length + moi.length > 0 && !choDuyet && !lanDangDi,
      /* N219 A3 + N246: lớp gốc = lớp vi phạm SỚM NHẤT còn chờ (bắt buộc hoặc chờ GVCN quyết). */
      gocXl: [...viPham].filter(([, x]) => x.t === 'can_xu_ly' || x.t === 'moi' || x.t === 'qua_han').map(([id]) => lopVp.get(id)).find((x) => x != null) ?? null,
      xuLyGanNhat: xong, mocLop,
    });
  }
  return out;
}

/** N301: `nhacNho.ts` đăng ký lúc nạp (nó cần trạng thái ở đây và việc báo PH; import thẳng là vòng lặp). */
let dongBoNhac: ((sids: readonly number[], o: { ve?: readonly number[]; tinVe?: readonly number[]; trang?: Map<number, EmYThuc>; nhan?: NguoiNhanTin }) => void) | null = null;
export const datDongBoNhacNho = (f: NonNullable<typeof dongBoNhac>): void => { dongBoNhac = f; };
/** N301: lộ trình của HV vừa đổi (mở mới, Hoàn tác) mà đường đó không chốt hạn vi phạm → nhắc nhở lộ trình cũ rời việc của TVV / về lại. Gọi TRONG tx, sau khi ghi lộ trình. */
export function nhacNhoTheoLoTrinh(sids: readonly number[]): void { dongBoNhac?.(sids, {}); }

/**
 * PR-Pb2-b (Q14) — CHỐT HẠN XỬ LÝ vào `violations.han_xu_ly` để bảng Phân tích giáo viên đo "Xử lý vi phạm đúng hạn" theo hạn LÚC thành
 * "Cần xử lý", không theo hạn suy lại hôm nay. Luật hạn không chép: đọc `trangThaiYThuc` (không qua bộ nhớ request).
 *   · vi phạm bắt buộc (Cần xử lý / Quá hạn vì chưa xử lý) có hạn, chưa chốt → chốt; `ghiDe` (chuyển lớp D1, Quay lại học / Học lại) → chốt lại nếu chưa
 *     phản hồi. Lưu trữ (26/11): vi phạm trước lần quay lại đã Dừng — hết bắt buộc nên rơi vào vế dưới (bỏ hạn chốt).
 *   · vi phạm hết bắt buộc (sửa / xoá vi phạm khác, Q1) mà chưa phản hồi → bỏ hạn chốt.
 * Gọi TRONG giao dịch ghi của: ghi · sửa · xoá vi phạm, QL từ chối đề xuất, Quay lại học.
 */
export function chotHanXuLy(studentIds: readonly number[], o: { ghiDe?: boolean; /** Trạng thái đã tính SAU khi ghi (nơi gọi theo lô đã `xoaNho()`) — khỏi tính lại. */ trang?: Map<number, EmYThuc>;
  /** N301: nhắc nhở vừa được Hoàn tác ra khỏi lần xử lý → về việc cũ của TVV, hạn cũ. */ nhacVe?: readonly number[];
  /** N503: vi phạm vừa được Hoàn tác ghi nhận / khôi phục → tin của GVCN trở lại. */ tinVe?: readonly number[]; /** Người nhận tin đã đọc sẵn. */ nhan?: NguoiNhanTin } = {}): void {
  if (!studentIds.length) return;
  if (!o.trang) xoaNho();
  const trang = o.trang ?? trangThaiYThuc(studentIds);
  const theoHan = new Map<string, number[]>();
  const bo: number[] = [];
  for (const em of trang.values()) {
    for (const [id, t] of em.viPham) {
      /* N246: vi phạm chờ GVCN quyết cũng có hạn (việc Vi phạm) → chốt như bắt buộc; ghi nhận / Không xử lý mà chưa phản hồi → bỏ hạn chốt. */
      if (t.t === 'can_xu_ly' || t.t === 'moi' || t.t === 'qua_han') {
        if (t.han) theoHan.set(t.han, [...(theoHan.get(t.han) ?? []), id]);
      } else if (t.t === 'da_ghi_nhan') bo.push(id);
    }
  }
  const conn = db();
  for (const [han, ids] of theoHan) {
    for (let i = 0; i < ids.length; i += LO) {
      const lo = ids.slice(i, i + LO);
      conn.prepare(`UPDATE violations SET han_xu_ly = ? WHERE id IN (${cho(lo.length)})
                      AND (han_xu_ly IS NULL${o.ghiDe ? ' OR phan_hoi_ngay IS NULL' : ''})`).run(han, ...lo);
    }
  }
  for (let i = 0; i < bo.length; i += LO) {
    const lo = bo.slice(i, i + LO);
    conn.prepare(`UPDATE violations SET han_xu_ly = NULL WHERE id IN (${cho(lo.length)}) AND han_xu_ly IS NOT NULL AND phan_hoi_ngay IS NULL`).run(...lo);
  }
  dongBoNhac?.(studentIds, { ve: o.nhacVe, tinVe: o.tinVe, trang, nhan: o.nhan });
}

/** N539 ⑨: hạn đã chốt của vi phạm chưa phản hồi trước lần Quay lại học (`chotHanXuLy` bỏ / đổi) — nhật ký giữ để Hoàn tác trả đúng. */
export type HanChot = [id: number, han: string][];
export const docHanChot = (sid: number): HanChot => (db().prepare('SELECT id, han_xu_ly AS h FROM violations WHERE student_id = ? AND han_xu_ly IS NOT NULL AND phan_hoi_ngay IS NULL ORDER BY id').all(sid) as { id: number; h: string }[]).map((r) => [r.id, r.h]);
export function traHanChot(ds: HanChot | undefined): void {
  if (ds?.length) db().prepare(`UPDATE violations SET han_xu_ly = json_extract(j.value, '$[1]') FROM json_each(?) j WHERE violations.id = json_extract(j.value, '$[0]') AND violations.phan_hoi_ngay IS NULL`).run(JSON.stringify(ds));
}

/** PR-Pb2-b (Q14): ngày nghiệp vụ lần đầu GVCN phản hồi (xác nhận xử lý / gửi đề xuất) các vi phạm này — lần sau không đổi. */
export function ghiPhanHoi(violationIds: readonly number[], homNay = demoToday()): void {
  for (let i = 0; i < violationIds.length; i += LO) {
    const lo = violationIds.slice(i, i + LO);
    db().prepare(`UPDATE violations SET phan_hoi_ngay = ? WHERE id IN (${cho(lo.length)}) AND phan_hoi_ngay IS NULL`).run(homNay, ...lo);
  }
}



/** Vi phạm `v` chưa vào lần xử lý nào còn hiệu lực. */
export const VP_CHUA_XU_LY = `v.chi_nhac = 0 AND NOT EXISTS (SELECT 1 FROM measure_violations mv JOIN discipline_measures m ON m.id = mv.measure_id
                                         WHERE mv.violation_id = v.id AND m.status IN ('done', 'cho_duyet', 'da_duyet'))`;
/**
 * Em có việc Ý thức (vi phạm chưa xử lý / biện pháp chờ) — MỘT câu. N206 Q1: bỏ thẻ Báo QL Ý thức → không còn kèm em có thẻ.
 */
export function ungVienVaThe(f: { branchId?: number | null; lopIds?: readonly number[] | null;
  /** TD-VIEC-2: QL / Quản trị "Của tôi" — chỉ em mà lớp đang học (ghi danh mới nhất, như `trangThaiYThuc`) chưa có GVCN hoặc GVCN là người này. */
  gvcnLa?: { nguoi: number; homNay: string };
  /**
   * N83 (PTA 01/12): + em RỜI các lớp `lopIds` (chuyển / kết thúc) từ ngày này — việc quá hạn lúc em còn ở lớp vẫn của GVCN cũ (`nguoiLucHan`).
   * Nơi gọi truyền hôm nay − 30: việc quá hạn hơn 30 ngày đã rời Công việc (N81).
   */
  daRoiTu?: string } = {}): { id: number; ten: string; lop: string | null }[] {
  /* TD-VIEC: `lopIds` = chỉ em đang học / tạm dừng ở các lớp này (tập cha do nơi gọi chọn); [] → không em nào. */
  if (f.lopIds && !f.lopIds.length) return [];
  const loc: string[] = [];
  const args: unknown[] = [];
  if (f.lopIds) {
    /* Vài lớp GVCN → `IN (?,…)` (như `dsCho` của Công việc): ứng viên vẫn đi từ `violations` (TD6). */
    loc.push(`s.id IN (SELECT e.student_id FROM enrollments e WHERE e.class_id IN (${cho(f.lopIds.length)}) AND (e.status IN ('active', 'paused')${f.daRoiTu
      ? " OR (e.status IN ('transferred', 'completed') AND substr(e.ended_at, 1, 10) >= ?)" : ''}))`);
    args.push(...f.lopIds, ...(f.daRoiTu ? [f.daRoiTu] : []));
  }
  if (f.branchId) {
    loc.push(`COALESCE((SELECT c.branch_id FROM enrollments e JOIN classes c ON c.id = e.class_id
                         WHERE e.student_id = s.id AND e.status IN ('active', 'paused') ORDER BY e.id DESC LIMIT 1), s.branch_id) = ?`);
    args.push(f.branchId);
  }
  if (f.gvcnLa) {
    loc.push(`COALESCE((SELECT ${GVCN_LOP_SQL('e')} FROM enrollments e WHERE e.student_id = s.id AND e.status IN ('active', 'paused') ORDER BY e.id DESC LIMIT 1), ?) = ?`);
    args.push(f.gvcnLa.homNay, f.gvcnLa.homNay, f.gvcnLa.nguoi, f.gvcnLa.nguoi);
  }
  /* TD6: lọc bằng `s.id IN (…)` thay `EXISTS … = s.id` lồng OR — câu cũ quét MỌI học viên; nay chỉ đọc vi phạm / biện pháp / thẻ đang mở. */
  /* TD-VIEC-2: có `lopIds` (GV: vài lớp) → đi từ em của lớp, tra vi phạm theo em (`idx_violation_student`); trước quét CẢ bảng `violations` mỗi lần.
     Không lớp (QL / Quản trị cả chi nhánh) giữ đi từ `violations` (ít dòng hơn bảng em). */
  return (db().prepare(
    `SELECT s.id, s.full_name AS ten,
            (SELECT c.code FROM enrollments e JOIN classes c ON c.id = e.class_id
              WHERE e.student_id = s.id AND e.status IN ('active', 'paused') ORDER BY e.id DESC LIMIT 1) AS lop
       FROM students s
      WHERE (s.archived_at IS NULL${loc.map((x) => ` AND ${x}`).join('')}
        AND ${f.lopIds ? `(EXISTS (SELECT 1 FROM violations v WHERE v.student_id = s.id AND ${VP_CHUA_XU_LY})
          OR EXISTS (SELECT 1 FROM discipline_measures m WHERE m.student_id = s.id AND m.status IN ('cho_duyet', 'da_duyet')))`
        : `s.id IN (SELECT v.student_id FROM violations v WHERE ${VP_CHUA_XU_LY}
          UNION SELECT m.student_id FROM discipline_measures m WHERE m.status IN ('cho_duyet', 'da_duyet'))`})
      ORDER BY s.id`).all(...args) as any[]).map((r) => ({ id: r.id as number, ten: r.ten, lop: r.lop ?? null }));
}

/** TL-HVL: ghi danh của MỘT lớp (mọi trạng thái), một câu mỗi request — hồ sơ lớp lọc bằng JS theo điều kiện từng nơi. */
export function ghiDanhLop(classId: number): readonly { studentId: number; status: string; archived: boolean }[] {
  return nho('ghi-danh-lop:' + classId, () => (db().prepare(
    `SELECT e.student_id, e.status, s.archived_at FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = ? ORDER BY e.id`,
  ).all(classId) as any[]).map((r) => ({ studentId: r.student_id as number, status: r.status as string, archived: !!r.archived_at })));
}

/** Em ĐANG HỌC (hoặc tạm dừng) ở một lớp — em đã Lưu trữ không hiện ở danh sách lớp (chủ SP 29/11). */
export function emCuaLop(classId: number): number[] {
  return [...new Set(ghiDanhLop(classId).filter((e) => !e.archived && (e.status === 'active' || e.status === 'paused')).map((e) => e.studentId))].sort((a, b) => a - b);
}

/** Nhãn ngắn cho dòng em ở danh sách lớp / Tổng quan (K1-17): chỉ hai nhóm cần hành động; nhóm khác → null. */
export function nhanNhomEm(em: EmYThuc | undefined): NhanYThucEm | null {
  if (!em || (em.nhom !== 'qua_han' && em.nhom !== 'bat_buoc')) return null;
  const quaHan = Math.max(0, ...[...em.viPham.values()].map((t) => t.quaHanNgay ?? 0)) || null;
  return em.nhom === 'qua_han'
    ? { nhom: 'qua_han', so: em.soBatBuoc || em.soMoi || 1, han: em.han ?? em.hanXem ?? em.deXuat?.han ?? null, quaHanNgay: quaHan }
    : { nhom: 'bat_buoc', so: em.soBatBuoc, han: em.han, quaHanNgay: null };
}

/** Bậc của HV ngay TRƯỚC lần `lanId`: lần đã thực hiện có id nhỏ hơn trong chuỗi + bậc khai (như `bacSauThuHoi`). */
export const bacTruocLan = (em: EmYThuc, lanId: number): number =>
  bacTheoThang(bacHienTai(em.xuLy.filter((x) => x.id < lanId && x.status === 'done' && (!em.chuoi.length || (x.cycleId != null && em.chuoi.includes(x.cycleId)))), em.khai?.bac ?? null, em.khai?.moc ?? null), em.rf);
/**
 * N187 (chủ SP 10/12): quyết định bậc của lần xử lý `m` — chữ trong ngoặc ở dòng Bậc của Mô tả việc. N525: đọc quyết định đã ghi (`CACH_LAN_SQL`), không so lại với bậc —
 * khai lại bậc sau đó không đổi nhãn của lần cũ. Một câu, chỉ khi mở một việc.
 */
export function quyetBac(m: { id: number; student_id: number; kind: string; custom_name?: string | null; status: string }): string {
  if (m.status === 'thu_hoi') return 'Thu hồi';
  if (laKhongNang(m.kind, m.custom_name)) return TEN_KHONG_NANG;
  if ((NGOAI_THANG as readonly string[]).includes(m.kind)) return 'Ngoài thang';
  const { cach } = (db().prepare(`SELECT ${CACH_LAN_SQL('m')} AS cach FROM discipline_measures m WHERE m.id = ?`).get(m.id) ?? {}) as { cach?: string | null };
  return cach === 'khong_nang' ? TEN_KHONG_NANG : cach === 'vuot' ? 'Vượt bậc' : 'Nâng bậc';
}
/** N187: "{nhãn} ({quyết định})" — nhãn đã nói thu hồi (việc báo lại) thì không lặp. */
export const nhanCoQuyetBac = (nhan: string, m: Parameters<typeof quyetBac>[0]): string => {
  const q = quyetBac(m);
  return nhan.toLowerCase().includes(q.toLowerCase()) ? nhan : `${nhan} (${q})`;
};

/**
 * Người giữ việc Ý thức — khoá `x:{em}` (Xử lý vi phạm) · `d:{lần xử lý}` (Đã thực hiện). N273 c14 (chủ SP 18/12, SỬA N140 / N83 / N219 A3 riêng việc vi phạm):
 * em đang học lớp KHÁC lớp gốc (chuyển lớp) → không khoá = GVCN lớp em đang học, hạn đã tính lại từ ngày vào lớp. Em không còn lớp nào (lớp kết thúc) → GVCN lớp gốc
 * lúc rời (N71); còn ở lớp gốc mà quá hạn → GVCN lúc hạn (N83 đổi GVCN); mất vai → Head chi nhánh lớp gốc làm thay. Tạm dừng: không việc.
 * Một hàm cho Công việc + quyền (`requireLamViecYThuc`, `giuThucHienLucHan`). Tối đa hai câu cho cả lô (ngày rời · người lúc hạn), 0 khi không em nào có việc.
 */
export function nguoiGiuYThuc(ems: ReadonlyMap<number, EmYThuc>, homNay: string): Map<string, number> {
  const dong: { k: string; sid: number; han: string | null; lop: number | null }[] = [];
  for (const [sid, em] of ems) {
    if (em.tamDung) continue;
    if (em.soBatBuoc > 0 || em.soMoi > 0) dong.push({ k: `x:${sid}`, sid, han: em.hanXl, lop: em.gocXl });   // N246: việc Vi phạm cả khi chỉ có vi phạm chờ quyết
    for (const x of em.daDuyet) dong.push({ k: `d:${x.id}`, sid, han: x.han, lop: x.goc });
  }
  /* N273 c14: em đang ở lớp khác lớp gốc → bỏ dòng (GVCN hôm nay giữ). Chỉ em không còn lớp (lopId null) mới đọc ngày rời — 0 câu khi không em nào như vậy. */
  const giu = dong.filter((d) => { const lop = ems.get(d.sid)?.lopId ?? null; return d.lop == null || lop == null || d.lop === lop; });
  const goc = roiLop(giu.flatMap((d) => (d.lop != null && d.lop !== ems.get(d.sid)?.lopId ? [[d.sid, d.lop] as [number, number]] : [])));
  return nguoiGiuGoc(giu.map((d) => { const g = d.lop != null ? goc.get(`${d.sid}:${d.lop}`) : undefined; return { k: d.k, sid: d.sid, han: d.han, roi: g?.roi ?? null, cnGoc: g?.cn ?? null }; }), homNay);
}
