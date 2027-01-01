/**
 * BƯỚC TIẾP SAU THI THẬT (OV-8a; OV-13m, chủ SP 15/10). Lộ trình FT có kết quả thi thật (đủ 4 kỹ năng / Không thi / kết quả cũ) = "Đã xong" — kể cả khi em còn
 * ghi danh (lộ trình còn mở). QL + TVV chi nhánh (`coQuyenBuocTiep`) chọn; lộ trình đóng thật khi chọn:
 *  · Thôi học (`ket_thuc`) — Kết thúc học + Lưu trữ. · Tạm dừng (`tam_dung`) — đóng lộ trình + Tạm dừng em; sau này "Quay lại học" = chọn Lộ trình mới.
 *  · Lộ trình mới (`lo_trinh_moi`) — Lớp này: `hocLai` về lớp cũ (Kết thúc học + Học lại một giao dịch, lộ trình MỚI); Lớp khác, em đang học: đúng đường
 *    Chuyển lớp (`raLenh`, OV-13l: "Ngay bây giờ" chuyển ngay, tuần sau = lệnh chờ + phiếu bàn giao), `apDungMotDong` đóng-mở vì lộ trình đã xong.
 *    Bắt đầu một Thứ Hai sau (không qua lệnh) = "Hẹn bắt đầu" (`buoc_tiep_hen`), tới tuần đó tự bắt đầu (`batDauHenDenHan`, cùng cron / quét khi đọc).
 *  · Học tiếp (`hoc_tiep`, N51 chủ SP 18/11) — CÙNG lộ trình chạy tiếp, giữ lớp / Target / môn / MT / Case / PA: KQ lần này + dự kiến thi chép vào `thi_that_lich_su`
 *    rồi trả về như chưa thi (lần thi sau: Chốt ngày thi, nhập KQ, Bước tiếp như thường). Tuỳ chọn Target (`updateCycle`) · lớp (đúng đường Chuyển lớp, FT → FT giữ lộ trình).
 *    Dòng `hoc_tiep` cũ (OV-8a "học tiếp lộ trình mới", không có `hocTiep` trong `buoc_tiep_json`) và `hoc_lai` — chỉ dữ liệu cũ, hoàn tác như cũ.
 * P7 SV-LO-TRINH (N12): web hai hướng — "Tạm dừng / Kết thúc học" (`tam_dung` / `ket_thuc` theo ô "Có thể quay lại học", ngày + lý do của hộp) · "Lộ trình mới" chọn
 *  LT1 / LT2 / RF / Khác (`route`, `routeTen`, `boTarget`): lớp đích là lớp FT bất kỳ (`kiemLopLoTrinhMoi`, lộ trình theo em), không chép ngày thi (E1), đầu vào = KQ thi thật (E3), Giữ lớp đã
 *  kết thúc → máy chủ tự mở lại lớp (E2), Case chưa xong của lộ trình cũ đóng "Kết thúc lộ trình" (PA "Dừng — kết thúc lộ trình", không vào Hiệu quả PA).
 * Mỗi lựa chọn MỘT giao dịch; đổi lựa chọn = hoàn tác đúng lựa chọn cũ (`buoc_tiep_json`) rồi làm cái mới. Target giữ (Sửa = `mucTieu`).
 * Việc "Chọn bước tiếp" (QL / TVV): lộ trình FT mới nhất có kết quả, chưa chọn, em chưa Lưu trữ; hạn = hạn sau thi (OV-13q `trangThaiSauThi`), đỏ không chặn.
 */
import { ghiSoHocVien } from '../phanTich/soNghiaVu.ts';
import { DS_JSON, chayHenNgay, db, docKhiMo, docTruocGhi, ghiGop, gapLoiTam, tx } from '../db.ts';
import { HOAN_TAC_PHUT, chayCoChup, daoDuoc, daoLai, luuGhiDao, timGhiDao, type BanGhiDao, type DongChup } from '../platform/ghiDao.ts';
import { LOAI_DOI_LOP, dongDaoLoTrinhMoi } from '../classes/hoanTacChuyenNgay.ts';
import { coTheVe, maDaoVe } from './veLoTrinhCu.ts';
import { O_TRONG,
  LOI_TUAN_BAT_DAU, LUA_CHON_SAU_THI, ROUTE_KHAC, ROUTE_LO_TRINH_MOI, ghepMucTieu, kiemLopLoTrinhMoi, routeGoiYLoTrinhMoi, tenRoute, tenMonNgan, ngay, nhanThang, LUA_CHON_SAU_THI_CU, NHAN_SAU_THI, PERMISSIONS, chuTargetKck, duongHoSoHocVien, goiYSauThi, huongTiep, nhanDaXong, targetGoiYSauThi, trangThaiSauThi, tuanHopLe, tuanLich,
  type DongSauThi, type HuongSauThi, type LuaChonSauThi,
  chuMon, luuMon, tachKck, type MonVao, docNgayNhap, canNamGan,
  TRAN_CHU_DAI, type ViecSeGiao,
  nhanLoTrinhMt,
} from '../../../shared/domain/index.ts';
import { fmtBand, ngayNgan } from '../../../shared/domain/display.ts';
import { demoToday } from '../demoConfig.ts';
import { HttpError, addDays, badRequest, conflict, forbidden, isIsoDate, notFound, nowIso, chuTuDo, loi as loiHttp } from '../util.ts';
import { can, coQuyenBuocTiepEm, grantPhiaTvv, isCoreTeacherOf, laAdminCua, loadPrincipal, napTruocPhamVi, quyenTamXuLy, type Principal } from '../permissions.ts';
import { archiveStudent, coQuyenBuocTiep, docChoTrangThai, goQuayLaiCuaBuocTiep, hoanTacHocLai, hoanTacKetThuc, hoanTacQuayLai, hoanTacTamDung, hocLai, ketThucSangTamDung, setStudentStatus, unarchiveStudent, viecTrangThaiCuoi } from '../students/students.ts';
import { huyLenh, raLenh } from '../classes/lenhChuyen.ts';
import { HOAN_TAC_BUOC_TIEP, giuLanDaBao, nhanTinCacLop, seGiaoChuyenLop, tinhLaiBaoPh } from '../classes/lienPhongBan.ts';
import { chuKqGan, dauVaoTuLoTrinh, docTenKhac, type LoTrinhMoiSauThi } from '../classes/luatLoTrinh.ts';
import { lichMtCua } from '../classes/schedule.ts';
import { mondayOf } from '../platform/week.ts';
import { thongBaoTrangThai } from '../students/trangThaiHv.ts';
import { closeCasesBySystem, dongPhoiHopLoTrinh, moLaiCaseHeThongDong, moLaiPhoiHopLoTrinh, type ChupCaseDong } from '../cases/systemClose.ts';
import { ghiBanChup } from './banChup.ts';
import { moLaiMtLoTrinh } from '../fasttrack/mt0.ts';
import { chanThemKck, docTarget, updateCycle } from '../fasttrack/cycles.ts';
import { apMonDangKy } from '../fasttrack/monDangKy.ts';
import { henDienMoc } from '../cases/sosAuto.ts';
import { datLaiHanKhiHocTiep, hoanTacHanHocTiep } from '../cases/hanChuyenLop.ts';
import { COT_SAU_THI, MUC_BO_CHON, NGAY_CO_KQ } from './cotSauThi.ts';
import { lopCuoiCuaLoTrinh, sauThiHieuLuc } from './thiThat.ts';
import { gioHan } from '../worklist/hanGio.ts';
import { chuViecTvv, coTheGiuViecTvv, khongTvvDong } from '../worklist/viecTvv.ts';
import { ghiHanhTrinh, ghiNhatKy, notify, notifyLo, theoHen, vaiTheoHen } from '../platform/audit.ts';
import { gvcnCua } from '../fasttrack/skillSchedule.ts';
import { nho } from '../platform/nguCanhRequest.ts';
import { CO_KET_QUA_THI_SQL } from '../students/tamDung.ts';
import { chuKhung, duocGiao, ghiNguoiLam, giaoChoNguoi } from '../worklist/khungViec.ts';
import { adminO, headCua } from '../worklist/nguoiNhan.ts';
import { baoSuaXong, docViec, hanKhiBoXong, thuSuaXong } from '../worklist/giaoViec.ts';
import { CN_EM } from '../worklist/hieuLuc.ts';
import { docViecChinh, tinMoViecChinh } from '../worklist/tuyenChinh.ts';
import { aiBietHen, baoRoiLenh, baoSangLenh, daXetHen, doiCua, dongBoViecHen, gopTinLenh, henKhongThanh, henToiTuan, nguoiGiuViecMo, thiHanhHen, traKhoaHen, trongTraHen, tuanO, type HenVao, type OHen, type ViecHen } from '../worklist/viecHen.ts';
import { boHenKetThuc, ketThucSau, lucHenBuocTiep } from './henKetThuc.ts';
import { TIN_TU, boChuongKetThuc, docTaoViec, dungTuyenLe, gomKetThucHoc, khoaHenBuocTiep, khoaHenQuayLai, seGiaoTuyenLe, themLaiTin, tinKetThuc, traTinKetThuc, tuyenLe, tuyenLeHv } from '../worklist/tuyenLe.ts';


/** Lộ trình FT có kết quả thi thật (cùng nghĩa `!canChoThiThat`): đủ 4 kỹ năng, "Không thi", hoặc kết quả CŨ (Overall / kết luận chọn tay). */
const CO_KET_QUA = CO_KET_QUA_THI_SQL('c');
export { coKetQuaThi } from '../students/tamDung.ts';
const BAN_CHUP_CUOI = 'b.cycle_id = c.id AND b.lan = (SELECT MAX(lan) FROM ban_chup_lo_trinh WHERE cycle_id = c.id)';
/** Ghi danh đang giữ của em (đang học / tạm dừng) — lớp "Lớp này" và lớp nguồn của Chuyển lớp. */
const GHI_DANH = `(SELECT e.id FROM enrollments e WHERE e.student_id = c.student_id AND e.status IN ('active', 'paused') ORDER BY e.id DESC LIMIT 1)`;

export function docLoTrinh(cycleId: number) {
  return db().prepare(
    `SELECT c.*, ${CO_KET_QUA} AS co_kq, b.ly_do AS bc_ly_do, b.ket_luan AS bc_ket_luan, b.class_id AS bc_class_id, b.class_code AS bc_class_code, ${NGAY_CO_KQ} AS ngay_kq, ep.week_start AS exam_week,
            (SELECT MAX(seq) FROM learning_cycles x WHERE x.student_id = c.student_id) AS seq_cuoi, u.full_name AS boi_ten,
            s.status AS em_status, s.archived_at AS em_archived, s.finished_at AS em_finished, e.class_id AS lop_id, e.status AS ghi_danh, l.code AS lop_code,
            EXISTS (SELECT 1 FROM ghi_dao g WHERE g.bang = 'learning_cycles' AND g.doi_tuong_id = c.id AND g.loai = 'buoc_tiep.ve_lo_trinh_cu' AND g.dao_luc IS NULL) AS co_dao_ve   -- N558
       FROM learning_cycles c JOIN students s ON s.id = c.student_id LEFT JOIN ban_chup_lo_trinh b ON ${BAN_CHUP_CUOI} LEFT JOIN users u ON u.id = c.buoc_tiep_boi
       LEFT JOIN report_periods ep ON ep.id = c.exam_period_id LEFT JOIN enrollments e ON e.id = ${GHI_DANH} LEFT JOIN classes l ON l.id = e.class_id WHERE c.id = ?`,
  ).get(cycleId) as any;
}
/** Lộ trình có mục Bước tiếp: FT, không đóng vì chuyển lớp (em không đi thi), không phải lộ trình HV đã rời để về lộ trình cũ (N558), có kết quả — hoặc đã chọn (kết quả bị xoá sau vẫn hiện lựa chọn). OV-13m: cả khi còn mở. */
const coMuc = (c: any) => !!c && !!c.route && (c.status === 'active' || !['chuyen_lop', 've_lo_trinh_cu'].includes(c.bc_ly_do)) && (!!c.co_kq || !!c.buoc_tiep);
const ketLuanCua = (c: any): string | null => (c.status !== 'active' ? c.bc_ket_luan : null) ?? c.outcome ?? null;
const daXongCua = (c: any) => nhanDaXong({ khongThi: !!c.thi_that_khong_thi, ovr: c.outcome_score ?? null, ketLuan: ketLuanCua(c) });
/** SUA-LUU-TRU (việc 5): dấu kết quả thi thật lúc chọn bước tiếp — khác dấu hiện tại = "Kết quả đã đổi — xem lại bước tiếp?". */
/**
 * N51 Học tiếp: cột của LẦN THI — chép vào `thi_that_lich_su` (`cot_json`) rồi về giá trị "chưa thi" bên phải: lộ trình chờ thi lần sau như thường
 * (Lịch thi, Chốt ngày thi, Cập nhật KQ, Bước tiếp) và việc Case / PA / MT hiện lại (N46 đọc `CO_KET_QUA_THI_SQL`). Hoàn tác trả nguyên — theo NHÓM (`NHOM_HOC_TIEP`).
 */
const COT_HOC_TIEP: Record<string, string | number | null> = {
  thi_that_ngay: null, thi_that_l: null, thi_that_r: null, thi_that_w: null, thi_that_s: null, thi_that_khong_thi: 0, thi_that_nhap_boi: null, thi_that_nhap_luc: null,
  thi_that_target: null, thi_that_lay_lai: null, outcome: null, outcome_attempt_id: null, outcome_score: null, outcome_note: null,
  exam_month: null, exam_period_id: null, exam_date: null, noi_thi: null,
  lich_thi_ket_luan: null, lich_thi_thang: null, lich_thi_ghi_chu: null, lich_thi_ghi_chu_boi: null, lich_thi_ghi_chu_luc: null,
  han_sau_thi: null, han_sau_thi_boi: null, han_sau_thi_luc: null, han_sau_thi_ly_do: null, han_sau_thi_so_lan: 0,
};
/**
 * Rà PTA #1839 (chống mất dữ liệu): sau Học tiếp, lần thi SAU có thể đã ghi (Chốt ngày thi, KQ một phần, gia hạn) mà Học tiếp chưa gỡ. Hoàn tác / Đổi trả lại
 * từng NHÓM chỉ khi cả nhóm còn "chưa thi"; nhóm đã có dữ liệu mới thì GIỮ (không trộn điểm hai lần thi), ghi nhật ký. KQ lần sau giữ → dòng lịch sử
 * (KQ lần trước) cũng giữ.
 */
const NHOM_HOC_TIEP: Record<'kq' | 'lichThi' | 'han', string[]> = {
  kq: ['thi_that_ngay', 'thi_that_l', 'thi_that_r', 'thi_that_w', 'thi_that_s', 'thi_that_khong_thi', 'thi_that_nhap_boi', 'thi_that_nhap_luc', 'thi_that_target',
    'thi_that_lay_lai', 'outcome', 'outcome_attempt_id', 'outcome_score', 'outcome_note'],
  lichThi: ['exam_month', 'exam_period_id', 'exam_date', 'noi_thi', 'lich_thi_ket_luan', 'lich_thi_thang', 'lich_thi_ghi_chu', 'lich_thi_ghi_chu_boi', 'lich_thi_ghi_chu_luc'],
  han: ['han_sau_thi', 'han_sau_thi_boi', 'han_sau_thi_luc', 'han_sau_thi_ly_do', 'han_sau_thi_so_lan'],
};
const NHAN_NHOM_HOC_TIEP = { kq: 'KQ thi', lichThi: 'lịch thi', han: 'hạn sau thi' } as const;
/** Nhóm đã có dữ liệu của lần thi sau (khác "chưa thi") trên dòng lộ trình THÔ (chưa ghép KQ lịch sử). */
const nhomLanSau = (c: any, lichDat?: Record<string, unknown> | null) => (Object.keys(NHOM_HOC_TIEP) as (keyof typeof NHOM_HOC_TIEP)[])
  .filter((n) => NHOM_HOC_TIEP[n].some((k) => (c[k] ?? null) !== COT_HOC_TIEP[k])
    /* N126 ⑫: lịch thi do chính lần Học tiếp đặt ("Thi tiếp") còn nguyên → không phải dữ liệu lần thi sau. */
    && !(n === 'lichThi' && lichDat && NHOM_HOC_TIEP.lichThi.every((k) => (c[k] ?? null) === (lichDat[k] ?? null))));
/** Lịch thi đang có khác lịch lần Học tiếp đặt (`lichDat`; không đặt = chưa có lịch) → đã có người đổi ở chỗ khác. */
const lichThiDaDoi = (c: any, lichDat?: Record<string, unknown> | null) => NHOM_HOC_TIEP.lichThi.some((k) => (c[k] ?? null) !== ((lichDat ?? COT_HOC_TIEP)[k] ?? null));
/** Dòng lịch sử của lần Học tiếp đang chọn — null: lựa chọn khác, hoặc `hoc_tiep` cũ (OV-8a, không có `hocTiep`). */
const dongHocTiep = (c: any): any => {
  if (c?.buoc_tiep !== 'hoc_tiep') return null;
  const id = (JSON.parse(c.buoc_tiep_json ?? '{}') as GhiBuocTiep).hocTiep;
  return id ? db().prepare('SELECT * FROM thi_that_lich_su WHERE id = ?').get(id) ?? null : null;
};
/** Lộ trình + KQ lần thi vừa chọn Học tiếp (cột đã chép sang lịch sử) — panel Bước tiếp, xem trước Lộ trình mới khi Đổi đọc như lúc chọn. */
const kemKqHocTiep = (c: any): any => {
  const h = dongHocTiep(c);
  return h ? { ...c, ...JSON.parse(h.cot_json), co_kq: 1 } : c;
};
/**
 * N216 (chủ SP 13/12, N219 A4): Học tiếp mà LẦN THI SAU đã tới (qua ngày thi) — Học tiếp lần trước chỉ còn là lịch sử (`thi_that_lich_su`); việc của lần này là
 * nhập KQ rồi Bước tiếp của CHÍNH lần đó (đủ KQ → `datKetQuaThiThat` gỡ `hoc_tiep`). Trước ngày thi (kể cả đã nhập một phần KQ — #1839): Học tiếp vẫn Đổi / Hoàn tác được.
 */
const lanThiMoi = (c: any) => c.buoc_tiep === 'hoc_tiep' && /"hocTiep":/.test(c.buoc_tiep_json ?? '') && !c.co_kq
  /* rà lại #2896: chỉ ngày thi của LẦN SAU (thi thật / dự kiến) — không rơi về `ended_at` (Kết thúc học khi chưa có lịch thi lần sau không phải lần thi mới) */
  && trangThaiSauThi({ ...c, buoc_tiep: null, ended_at: null }, demoToday()).giaiDoan === 'da_thi_cho_kq';
/** N53 (chủ SP 18/11): Target band luôn ".0 / .5" ("7.0", "6.5 KCK") — chữ Target của panel Bước tiếp, xem trước Lộ trình mới, ô Học tiếp. */
export const tgChu = (c: any) => chuTargetKck(c.target_score == null ? null : fmtBand(c.target_score), !!c.khong_cam_ket);
const dauKq = (c: any) => JSON.stringify([!!c.thi_that_khong_thi, c.thi_that_l ?? null, c.thi_that_r ?? null, c.thi_that_w ?? null, c.thi_that_s ?? null, c.outcome_score ?? null, c.outcome ?? null]);

export type TrangThaiBuocTiep = {
  chon: LuaChonSauThi | null; luc: string | null; boi: string | null; goiY: HuongSauThi | null; coTheChon: boolean; luuTru: boolean;
  /** Đợt 3 (N295 ⑮): người xem không chọn được → tên người sẽ chọn (TVV của HV; không TVV → Head chi nhánh HV, N6). null khi chọn được / không ai. */
  nguoiChon: string | null;
  /** OV-13m: "Đã xong · OVR 6.5 · Đạt Target" · hạn chọn (ngày có kết quả + 7) · Thứ Hai hẹn bắt đầu + lớp hẹn · lớp đang giữ ("Lớp này") · Target giữ. */
  daXong: string; han: string; hen: string | null; henLop: string | null; lopNay: { id: number; code: string } | null; target: string; ngayThi: string | null;
  studentId: number; cycleId: number;
  /** 'reached' · 'not_reached' · null — màu nhãn "Đã xong" (không so chữ). */
  ketLuan: string | null;
  /** false khi lựa chọn không hoàn tác được nữa (Lộ trình mới · Lớp khác đã chuyển lớp) — web ẩn nút. */
  hoanTacDuoc: boolean;
  /** Đợt 36b (N487, A7): đã đổi lớp ngay mà còn Hoàn tác được (hạn `HOAN_TAC_PHUT`, chưa ai đổi tiếp, người xem chọn được) → mã cho đường `hoan-tac-doi-lop`. */
  daoDoiLop: string | null;
  /** OV-13q: hạn đã gia hạn (chữ "đã gia hạn") · nút Gia hạn (chưa chọn, người làm được việc — `coTheGiaHanSauThi`). */
  daGiaHan: boolean; coTheGiaHan: boolean; gio: string | null;
  /** SUA-LUU-TRU (việc 5): đã chọn mà kết quả thi thật đổi sau đó — dòng nhắc nhẹ, không chặn. Lựa chọn cũ (trước PR) không có dấu → false. */
  kqDaDoi: boolean;
  /** N50 (12) — chủ SP 16/11: KQ thi thật ≥ Target → Lộ trình mới gợi ý Target cũ + 1.0 band (tối đa 9.0), ô Target mở sẵn, sửa được; chưa đạt / Không thi → null (giữ). */
  targetGoiY: string | null;
  /** N51: Học tiếp làm được — em đang học CHÍNH lộ trình này (hoặc đã có lựa chọn: Đổi hoàn tác trước rồi máy chủ kiểm lại). false → web tắt kèm lý do. */
  hocTiepDuoc: boolean;
  monDangKy: string[] | null;
  /** PR-06 (B2-05): mã lộ trình — ô Kỹ năng học / lớp gợi ý của Học tiếp ở hồ sơ như panel Công việc. `routeTen` = tên của lộ trình Khác. */
  route: string | null;
  routeTen: string | null;
  /** N254: Số lượng MT của lộ trình (ô Học tiếp điền sẵn; trống = mặc định). */
  soMt: number | null;
  /** Rà PTA #1839: Học tiếp mà lần thi sau đã có dữ liệu (lịch thi / KQ một phần / gia hạn) — Hoàn tác / Đổi giữ phần đó; web nhắc một dòng. */
  lanSauGiu: string[];
  /** N558: Lộ trình mới đã chạy → về lại lộ trình này được (`veLoTrinhCu`) · mã Hoàn tác của lần vừa về. */
  veCu: boolean; daoVeCu: string | null;
  /** N251 (chủ SP 16/12, xem ảnh #3071): chi tiết đã lưu của lựa chọn — panel hiện dưới lựa chọn sáng, sửa tại chỗ khi `suaDuoc` (gửi lại `vao` + ô mới, `sua: true`). */
  chiTiet: ChiTietBuocTiep | null;
};
export type ChiTietBuocTiep = {
  vao: ChonBuocTiepVao | null; suaDuoc: boolean;
  loTrinh?: string | null; target?: string | null; mon?: string[] | null; lop?: string | null; tuan?: string | null; soMt?: number | null;
  ngay?: string | null; lyDo?: string | null;
};
const monCua = (x: string | null | undefined): string[] | null => (x ? JSON.parse(x) as string[] : null);
/**
 * N251: chi tiết đã lưu. Lộ trình mới đã bắt đầu → đọc lộ trình mới (một câu, không vòng); hẹn → tham số đã lưu. Sửa tại chỗ = Đổi cùng lựa chọn (gỡ + áp lại một giao dịch):
 * chỉ khi có `vao`, Hoàn tác được, và Lộ trình mới còn hẹn / chọn trong tuần này (áp lại không dời tuần bắt đầu).
 */
function chiTietDaChon(c: any, g: GhiBuocTiep, chon: LuaChonSauThi | null, coTheChon: boolean, hoanTacDuoc: boolean): ChiTietBuocTiep | null {
  if (!chon || chon === 'hoc_lai') return null;
  const vao = g.vao ?? null;
  /* `buoc_tiep_luc` có thể là ngày giờ (dữ liệu cũ / seed) → lấy 10 ký tự ngày. */
  const cungTuan = () => /^\d{4}-\d{2}-\d{2}/.test(String(c.buoc_tiep_luc ?? '')) && mondayOf(String(c.buoc_tiep_luc).slice(0, 10)) === mondayOf(demoToday());
  const suaDuoc = coTheChon && !!vao && hoanTacDuoc && (chon !== 'lo_trinh_moi' || !!c.buoc_tiep_hen || cungTuan());
  if (chon === 'tam_dung' || chon === 'ket_thuc') return { vao, suaDuoc, ngay: vao?.date ?? null, lyDo: typeof vao?.lyDo === 'string' ? vao.lyDo : null };
  /* Học tiếp: Target / lớp / môn đã có ở `target`, `lopNay`, `monDangKy` (cùng lộ trình). N254: ô Bắt đầu = tuần hẹn (còn chờ) / tuần hẹn đã áp; Số lượng MT của lộ trình. */
  if (chon !== 'lo_trinh_moi') return { vao, suaDuoc, tuan: c.buoc_tiep_hen ?? g.batDauTuan ?? null, soMt: c.so_mt ?? null };
  const moi = !c.buoc_tiep_hen && c.seq !== c.seq_cuoi ? db().prepare(
    `SELECT x.route, x.route_ten, x.target_score, x.khong_cam_ket, x.mon_dang_ky, x.so_mt, rp.week_start FROM learning_cycles x LEFT JOIN report_periods rp ON rp.id = x.start_period_id
      WHERE x.student_id = ? ORDER BY x.seq DESC, x.id DESC LIMIT 1`).get(c.student_id) as any : null;
  const lt = g.loTrinhMoi;
  return {
    vao, suaDuoc, loTrinh: tenRoute(lt ?? moi ?? {}),
    target: tgChu(moi ?? (vao?.mucTieu != null ? (({ target, kck }) => ({ target_score: target, khong_cam_ket: kck }))(docTarget(vao.mucTieu)) : c)),
    mon: moi ? monCua(moi.mon_dang_ky) : vao && vao.monDangKy !== undefined ? vao.monDangKy as string[] | null : monCua(c.mon_dang_ky),
    lop: moi ? c.lop_code ?? null : g.lopMoiCode ?? c.lop_code ?? c.bc_class_code ?? null,
    tuan: c.buoc_tiep_hen ?? moi?.week_start ?? null, soMt: moi ? moi.so_mt ?? null : vao?.soMt != null ? Number(vao.soMt) : null,
  };
}
/** N50 (12): Target gợi ý cho Lộ trình mới khi em đã đạt Target — +1.0 band, trần 9.0. Không có Target số / chưa đạt → null. */
export function targetGoiYSauDat(c: { target_score?: number | null; outcome_score?: number | null; thi_that_khong_thi?: number | null }, ketLuan: string | null): string | null {
  const tg = c.target_score ?? null;
  if (tg === null || c.thi_that_khong_thi) return null;
  const dat = ketLuan === 'reached' || (c.outcome_score != null && c.outcome_score >= tg);
  return dat ? fmtBand(targetGoiYSauThi(tg, true)!) : null;
}

/** Mục "Bước tiếp" (ngăn Tổng kết, panel Bước tiếp, Các lộ trình) — null khi lộ trình không có mục. `coTheChon` = `chonDuoc` (N224: cùng hàm lúc chọn), máy chủ kiểm lại khi chọn. */
/** Đợt 28a: câu đọc của `trangThaiBuocTiep`, mỗi hàm một câu để đi chung lượt mạng. */
const docChoXem = (p: Principal, cycleId: number, studentId: number): (() => unknown)[] => [() => docLoTrinh(cycleId), () => coQuyenBuocTiep(p, studentId), () => duocGiao(p, 'buoc_tiep', cycleId),
  () => hanBuocTiep(docLoTrinh(cycleId), demoToday()), () => gioHan('buoc_tiep', cycleId, demoToday())];
export function trangThaiBuocTiep(p: Principal, cycleId: number, /** false: trong lần lưu, bản đảo chưa ghi. */ timDao = true): TrangThaiBuocTiep | null {
  const c0 = docLoTrinh(cycleId);
  if (!coMuc(c0) || lanThiMoi(c0)) return null;   // N216: lần thi sau đã tới — mục Bước tiếp chờ KQ lần này (panel mở ô nhập KQ)
  const c = kemKqHocTiep(c0);   // N51: Học tiếp — nhãn "Đã xong", gợi ý, Target gợi ý theo KQ lần thi đã chọn
  const g = JSON.parse(c.buoc_tiep_json ?? '{}') as GhiBuocTiep;
  const coTheChon = chonDuoc(p, c);   // N224 ②: em ở Lưu trữ không khoá (bỏ "vào Lưu trữ do chính bước này")
  /* N224 ②: em đã Kết thúc học (bất kỳ đường nào) mà chưa chọn bước → bước hiện tại = Kết thúc (không "Chờ chọn"), Đổi được; không có gì để Hoàn tác. */
  const ketThucSan = !c.buoc_tiep && c.em_status === 'finished' && !!c.em_archived;
  const chon = (c.buoc_tiep ?? (ketThucSan ? 'ket_thuc' : null)) as LuaChonSauThi | null;
  const daChuyen = (c.buoc_tiep === 'lo_trinh_moi' || c.buoc_tiep === 'hoc_tiep') && !!g.lenhId && (db().prepare('SELECT trang_thai FROM lenh_chuyen_lop WHERE id = ?').get(g.lenhId) as any)?.trang_thai === 'da_chuyen';
  const hoanTacDuoc = !daChuyen && !ketThucSan;
  return {
    chon, luc: c.buoc_tiep_luc ?? (ketThucSan ? c.em_finished ?? null : null), boi: c.boi_ten ?? null,
    goiY: goiYSauThi({ khongThi: !!c.thi_that_khong_thi, ketLuan: ketLuanCua(c) }),
    ...phanForm(c, coTheChon), luuTru: !!c.em_archived, daGiaHan: sauThiHieuLuc({ ...c, buoc_tiep: null }, demoToday()).daGiaHan,
    coTheGiaHan: !chon && coTheChon && coQuyenBuocTiepEm(p, c.student_id, !!c.em_archived),   // rà #436: cùng quyền `coTheGiaHanSauThi` — GVCN chọn được (N499 ②) nhưng không gia hạn
    daXong: daXongCua(c), han: hanBuocTiep(c, demoToday()), gio: gioHan('buoc_tiep', c.id, hanBuocTiep(c, demoToday())), hen: c.buoc_tiep_hen ?? null, henLop: c.buoc_tiep_hen ? g.lopMoiCode ?? c.lop_code ?? c.bc_class_code ?? null : null,
    ngayThi: c.thi_that_ngay ?? null, ketLuan: c.thi_that_khong_thi ? null : ketLuanCua(c),
    hoanTacDuoc, daoDoiLop: timDao && daChuyen && coTheChon ? maDaoDoiLop(cycleId) : null,
    kqDaDoi: !!c.buoc_tiep && g.kq !== undefined && g.kq !== dauKq(c),
    targetGoiY: targetGoiYSauDat(c, ketLuanCua(c)),
    lanSauGiu: c !== c0 ? nhomLanSau(c0, g.lichThiDat).map((n) => NHAN_NHOM_HOC_TIEP[n]) : [],
    veCu: coTheChon && coTheVe(c), daoVeCu: timDao && c.co_dao_ve && !c.buoc_tiep && coTheChon ? maDaoVe(cycleId) : null,
    chiTiet: chiTietDaChon(c, g, chon, coTheChon, hoanTacDuoc),
  };
}
/** Phần của form Bước tiếp không phụ thuộc KQ. `nguoiChon` chỉ đọc khi người xem không chọn được. */
const phanForm = (c: any, coTheChon: boolean) => ({
  cycleId: c.id as number, studentId: c.student_id as number, coTheChon, nguoiChon: coTheChon ? null : nguoiChonBuocTiep(c.student_id),
  lopNay: (c.lop_id ? { id: c.lop_id, code: c.lop_code } : c.bc_class_id ? { id: c.bc_class_id, code: c.bc_class_code } : null) as { id: number; code: string } | null,
  target: tgChu(c), route: (c.route ?? null) as string | null, routeTen: (c.route_ten ?? null) as string | null,
  soMt: (c.so_mt ?? null) as number | null,   // N254: ô Số lượng MT của Học tiếp (điền sẵn)
  monDangKy: monCua(c.mon_dang_ky),   // N126 ⑫: ô Kỹ năng học của Học tiếp
  hocTiepDuoc: !!c.buoc_tiep || dangHocLoTrinh(c) || hocTiepSauQuayLai(c),
});
/** Đợt 40c-2: khung Nhập KQ mở khi lộ trình CHƯA có mục Bước tiếp (chưa có KQ) — đủ dữ liệu cho form, không có `chon`. */
export function formBuocTiep(p: Principal, cycleId: number) { const c = docLoTrinh(cycleId); return phanForm(c, chonDuoc(p, c)); }
/** Mã đảo của lần đổi lớp gần nhất; quá hạn thì khỏi so từng bảng. */
function maDaoDoiLop(cycleId: number): string | null {
  const g = timGhiDao(db(), LOAI_DOI_LOP, 'learning_cycles', cycleId);
  return g && conHanDao(g) && daoDuoc(g) ? String(g.id) : null;
}
/** Đợt 3 (N295 ⑮): ai sẽ chọn Bước tiếp — TVV còn làm việc của HV, không có thì Head chi nhánh HV (N6). Một câu (+ một câu tên Head khi không TVV). */
function nguoiChonBuocTiep(studentId: number): string | null {
  const r = db().prepare(`SELECT s.branch_id AS cn, u.full_name AS tvv FROM students s
      LEFT JOIN users u ON u.id = s.consultant_user_id AND u.status = 'active' AND u.deleted_at IS NULL WHERE s.id = ?`).get(studentId) as { cn: number | null; tvv: string | null } | undefined;
  if (r?.tvv) return r.tvv;
  const h = headCua(r?.cn ?? null);
  return h ? (db().prepare('SELECT full_name FROM users WHERE id = ?').get(h) as { full_name: string } | undefined)?.full_name ?? null : null;
}
/** HOTFIX-MO-KHOA: Hoàn tác không trả đúng như trước được (em đã đổi sau đó, lộ trình mới đã có điểm, lệnh chuyển lớp đã chạy) — một câu ngắn, đường làm thay là "Đổi". */
/* N224 ②: em ở Lưu trữ vẫn có "Đổi" — câu chỉ một đường. */
const KHONG_SUA_TAI_CHO = 'Lộ trình đã có dữ liệu mới — không sửa tại chỗ được, sửa ở hồ sơ HV.';
const KHONG_HOAN_TAC = 'Không trả về đúng như trước được — chọn lại bằng "Đổi".';

export type ChonBuocTiepVao = {
  chon?: unknown; lopMoiId?: unknown; mucTieu?: number | string | null; thangThi?: string | null; date?: string; lyDo?: unknown; moLaiLop?: boolean;
  /** OV-13m (Lộ trình mới): 'ngay' / trống = Ngay bây giờ (tuần này là tuần 1), hoặc Thứ Hai từ tuần sau = Hẹn bắt đầu. */
  batDau?: unknown;
  /** UI-CV-TVV (mockup `tvv.html` Sau thi ②): ghi chú trao đổi với HV / PH — lưu cùng lựa chọn (`buoc_tiep_json`, nhật ký). */
  ghiChu?: unknown;
  /** P7 (N12): Lộ trình mới — LT1 · LT2 · RF · KHAC (trống = gợi ý: LT1 xong → LT2, còn lại giữ) · tên lộ trình Khác (bắt buộc) · Bỏ Target (chỉ Khác). */
  route?: unknown; routeTen?: unknown; boTarget?: unknown;
  /** P8 (N13): môn đăng ký của lộ trình mới (mảng L R W1 W2 S; null = đủ) — không gửi = môn của lộ trình cũ. */
  monDangKy?: unknown;
  /** N126 ⑫ (N128 PTA chốt): thời gian thi tiếp của Học tiếp / Lộ trình mới — MỘT ô: ngày `YYYY-MM-DD` HOẶC tháng `YYYY-MM` (N121), ghi vào lịch thi HV. */
  thiTiep?: unknown;
  /** N200 ② (L32): Lộ trình mới · Giữ lớp — ô "Tạo việc" (web mặc định tắt → chỉ chuông GVCN); không gửi = mặc định máy chủ.
      Đợt 13 (N367): `false` cũng là "Chỉ lưu" ở hộp báo khi Học tiếp / Lộ trình mới sang lớp khác → chuyển lớp không giao việc.
      Đợt 40c-2 (N499): ô "Giao việc" của cả ba hướng — chỉ `true` mới giao; Lớp khác không gửi thì vẫn bàn giao như trước. */
  taoViec?: unknown;
  /** N239: Số lượng MT của lộ trình mới (1–20); trống = mặc định lộ trình. */
  soMt?: unknown;
  /** N251: sửa một ô của lựa chọn đã lưu (panel Bước tiếp) — gỡ lựa chọn cũ không được thì 409, không đi thẳng (không lưu nửa vời). */
  sua?: unknown;
};

/** N126 ⑫: đọc "Thi tiếp" — trống = không đổi; ngày không trước hôm nay, tháng không trước tháng này; sai dạng → 400. */
export function docThiTiep(v: unknown, homNay: string): string | null {
  if (v === undefined || v === null || v === '') return null;
  /* Rà #2552 ②: CÙNG bộ đọc với Lịch thi / Dự kiến thi (`docDuKienThi`): ngày / tháng có thật, trong ±3 năm (`canNamGan`) — "2027-13", "2027-02-30" → 400
     NGAY lúc chọn (không để cron Hẹn bắt đầu ném lỗi rồi gỡ cả Bước tiếp). */
  const t = docNgayNhap(v, homNay, { choThang: true, ...canNamGan(homNay) });
  if (t.loi || !t.iso) throw loiHttp(400, 'Thi tiếp: {x}', { x: t.loi ?? 'Gõ dạng dd/mm/yyyy hoặc mm/yyyy' });
  if (t.iso.length === 7 ? t.iso < homNay.slice(0, 7) : t.iso < homNay) throw badRequest('Thi tiếp không được trước hôm nay.');
  return t.iso;
}
/** Cột lịch thi (nhóm `lichThi` của Học tiếp) đang có — Hoàn tác nhận ra lịch do CHÍNH lần chọn đặt (không coi là "dữ liệu lần thi sau"). */
const chupLichThi = (cycleId: number): Record<string, unknown> => {
  const r = db().prepare(`SELECT ${NHOM_HOC_TIEP.lichThi.join(', ')} FROM learning_cycles WHERE id = ?`).get(cycleId) as any;
  return Object.fromEntries(NHOM_HOC_TIEP.lichThi.map((k) => [k, r?.[k] ?? null]));
};
/** N126 ⑫: lộ trình mới nhất của HV (Lộ trình mới vừa mở) — nơi ghi "Thi tiếp". */
const loTrinhCuoiCua = (sid: number): number | null => (db().prepare('SELECT id FROM learning_cycles WHERE student_id = ? ORDER BY seq DESC, id DESC LIMIT 1').get(sid) as any)?.id ?? null;

export const CHI_QL = 'Chỉ GVCN, TVV / CX / Lead TVV, Head, GĐCN, Quản trị hoặc người được giao chọn được bước tiếp sau thi.';   // PR-06 (B2-08): đúng vai `coQuyenBuocTiep` + `duocGiao` (TVV mọi em chi nhánh, không riêng TVV của HV)
const LY_DO_MOI = 'Lộ trình mới sau thi';

/** Ngày của hộp "Tạm dừng / Kết thúc học" trong panel Bước tiếp: trống → hôm nay; sai dạng / sau hôm nay → 400. */
function docNgayDung(v: unknown, homNay: string): string {
  if (v === undefined || v === null || v === '') return homNay;
  const s = String(v);
  if (!isIsoDate(s)) throw badRequest('Ngày không hợp lệ.');
  if (s > homNay) throw badRequest('Ngày hiệu lực không được sau hôm nay.');
  return s;
}

/** Lớp "Giữ lớp" của Lộ trình mới: lớp đang giữ, không có thì lớp cuối của bản chụp (có thể đã kết thúc — E2). */
const lopGiuCua = (c: any): any => {
  const id = c.lop_id ?? c.bc_class_id ?? null;
  return id ? db().prepare('SELECT id, code, is_fast_track, route, status, lich_mt, branch_id FROM classes WHERE id = ?').get(id) : null;
};

/** P7 (N12): đọc + kiểm lựa chọn Lộ trình mới (lộ trình, tên Khác, Bỏ Target, lớp đích hợp loại). Một hàm cho chọn (400) và xem trước (câu `loi`). */
function docLoTrinhMoi(c: any, input: ChonBuocTiepVao, lopMoiId: number | null, chiKiem = false, hoanTac = false): { route: string; routeTen: string | null; boTarget: boolean; monDangKy: string | null; soMt: number | null; lopDich: any; loi: string | null } {
  const raw = input.route === undefined || input.route === null || input.route === '' ? routeGoiYLoTrinhMoi(c.route) : String(input.route);
  if (!(ROUTE_LO_TRINH_MOI as readonly string[]).includes(raw)) throw badRequest('Lộ trình không hợp lệ — chọn LT1, LT2, LT3, RF hoặc Khác.');
  const khac = raw === ROUTE_KHAC;
  const routeTen = khac ? docTenKhac(input.routeTen, c.route_ten, (JSON.parse(c.buoc_tiep_json ?? '{}') as GhiBuocTiep).loTrinhMoi?.routeTen, hoanTac ? input.routeTen : null) : null;
  const lopDich = lopMoiId ? db().prepare('SELECT id, code, is_fast_track, route, status, lich_mt, branch_id FROM classes WHERE id = ?').get(lopMoiId) as any : lopGiuCua(c);
  /* P8 (N13): mặc định môn của lộ trình cũ; gửi rỗng / lạ → lỗi (xem trước trả ở `loi`). */
  let monDangKy: string | null = c.mon_dang_ky ?? null, loiMon: string | null = null;
  if (input.monDangKy !== undefined) try { monDangKy = luuMon(input.monDangKy as MonVao); } catch (e: any) { loiMon = e.message; }
  if (lopDich && !lopDich.is_fast_track) { monDangKy = null; if (input.monDangKy !== undefined) loiMon = 'Môn học chỉ áp cho lộ trình Fast Track.'; }   // N22 ④
  /* N239: Số lượng MT — cùng luật ô nhập HV / Sửa thông tin (1–20); lớp thường bỏ qua. */
  const soMtGui = input.soMt === undefined || input.soMt === null || input.soMt === '' ? null : Number(input.soMt);
  const loiSoMt = soMtGui !== null && !(Number.isInteger(soMtGui) && soMtGui >= 1 && soMtGui <= 20) ? 'Số lượng MT: số nguyên 1–20' : null;
  const soMt = lopDich && !lopDich.is_fast_track ? null : loiSoMt ? null : soMtGui;
  const loi = (khac && !routeTen ? 'Ghi tên lộ trình "Khác".' : null) ?? loiMon ?? loiSoMt
    ?? (lopDich ? kiemLopLoTrinhMoi(raw, { code: lopDich.code, ft: !!lopDich.is_fast_track, route: lopDich.route }) : 'Chọn lớp cho lộ trình mới.');
  if (loi && !chiKiem) throw badRequest(loi);
  return { route: raw, routeTen, boTarget: khac && input.boTarget === true, monDangKy, soMt, lopDich, loi };
}

/** Lớp khác chỉ trong phạm vi người xem — không lộ mã / lịch / người của lớp ngoài phạm vi. */
export function chanLopNgoai(p: Principal, c: any, lopId: number): void {
  if (!can(p, PERMISSIONS.STUDENT_VIEW, { classId: lopId })
    /* N499 ②: GVCN chọn lớp khác cùng chi nhánh HV (đúng danh sách ô Lớp khác). */
    && !(gvcnChon(p, c) && (db().prepare('SELECT branch_id AS b FROM classes WHERE id = ?').get(lopId) as any)?.b === cnEm(c.student_id))) throw forbidden('Lớp này nằm ngoài phạm vi bạn được xem.');
}

/**
 * GET /cycles/:id/lo-trinh-moi/xem-truoc — khối "Khi lưu, web sẽ" của panel Lộ trình mới (k1–k3), đọc CÙNG hàm lúc thi hành: lộ trình gợi ý, lớp đích + kiểm loại
 * (`docLoTrinhMoi`), lịch MT của lớp đích (`lichMtCua`, Khác = 0), đầu vào (`dauVaoTuLoTrinh`), Case / PA của lộ trình cũ sẽ đóng (phạm vi `closeCasesBySystem` theo lộ trình).
 * Ai xem được panel Bước tiếp thì đọc được; lỗi chọn (lớp sai loại, thiếu tên) trả ở `loi`, không ném.
 */
export function xemTruocLoTrinhMoi(p: Principal, cycleId: number, input: ChonBuocTiepVao & { lopMoiId?: unknown }) {
  const c = kemKqHocTiep(docLoTrinh(cycleId));   // N51: Đổi từ Học tiếp → đầu vào = KQ lần thi đó (Hoàn tác trả lại trước khi mở)
  /* Đợt 40c-2: khung Nhập KQ xem trước lúc chưa có KQ — chỉ người chọn được. */
  if (!coMuc(c) && !(c?.route && c.status === 'active' && chonDuoc(p, c))) throw notFound('Lộ trình không có Bước tiếp');
  const conn = db();
  const homNay = demoToday();
  const lopMoiId = input.lopMoiId ? Number(input.lopMoiId) : null;
  if (lopMoiId !== null && (!Number.isInteger(lopMoiId) || lopMoiId <= 0)) throw badRequest('Lớp không hợp lệ.');
  if (lopMoiId !== null) chanLopNgoai(p, c, lopMoiId);
  const lt = docLoTrinhMoi(c, input, lopMoiId, true);
  const batDau = input.batDau === undefined || input.batDau === null || input.batDau === '' || input.batDau === 'ngay' ? homNay : String(input.batDau);
  if (!tuanHopLe(batDau, homNay)) throw badRequest(LOI_TUAN_BAT_DAU);
  const mucTieu = input.mucTieu === undefined || input.mucTieu === null || input.mucTieu === '' ? null : input.mucTieu;
  const tg = lt.boTarget ? '' : mucTieu !== null ? String(mucTieu) : tgChu(c);
  const ten = lt.route === ROUTE_KHAC ? `"${lt.routeTen ?? 'Khác'}"` : `FT ${lt.route}`;
  const lich = lt.lopDich ? lichMtCua(lt.lopDich, lt.route) : [];
  const t2 = mondayOf(batDau);
  const dv = dauVaoTuLoTrinh(c);
  const caseMo = (conn.prepare(`SELECT sc.id, sc.category FROM sos_cases sc LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
    WHERE COALESCE(sc.student_id, a.student_id) = ? AND sc.status != 'done' AND COALESCE(sc.cycle_id, a.cycle_id) = ?`).all(c.student_id, cycleId) as any[]);
  const soPa = caseMo.length ? (conn.prepare(`SELECT COUNT(*) n FROM case_interventions WHERE status IN ('planned', 'started') AND case_id IN (${caseMo.map(() => '?').join(',')})`)
    .get(...caseMo.map((x) => x.id)) as any).n as number : 0;
  const mon = [...new Set(caseMo.filter((x) => x.category).map((x) => tenMonNgan(null, x.category)))].join(', ');
  const tenCu = tenRoute(c) ?? 'lộ trình cũ';
  const dong = [
    /* P8 (mockup k1, k3): môn học trong dòng đầu — "đủ 5 môn" · "chỉ S" · "L · R · W2 · S". */
    `Mở ${ten} ở ${lt.lopDich?.code ?? O_TRONG} từ ${batDau === homNay ? ngay(batDau, homNay) : `Thứ Hai ${ngay(batDau, homNay)}`}${!lt.lopDich?.is_fast_track ? '' : ` · ${!lt.monDangKy ? 'đủ 5 môn' : JSON.parse(lt.monDangKy).length === 1 ? `chỉ ${chuMon(lt.monDangKy)}` : chuMon(lt.monDangKy)}`}${tg ? ` · Target ${tg}` : ''}`,
    lich.length ? `Tạo MT1–MT${lich.length}: ${lich.map((w) => tuanLich(addDays(t2, 7 * (w - 1)), homNay)).join(' · ')}` : 'Không tạo MT · thêm "+ MT" ở Kế hoạch Test khi cần',
    ...(dv && c.co_kq ? [dv.attemptId ? `Đầu vào = ${dv.nguon.split(' ')[0]} (Overall ${fmtBand(dv.score)}) — chưa có KQ thi thật`
      : `Đầu vào = KQ thi ${ngay(c.thi_that_ngay, homNay)}: L ${fmtBand(dv.l)} · R ${fmtBand(dv.r)} · W ${fmtBand(dv.w)} · S ${fmtBand(dv.s)}`] : []),
    ...(lopMoiId && c.lop_id && lopMoiId !== c.lop_id ? [`Rời ${c.lop_code}`] : []),
    caseMo.length ? `Kết thúc ${tenCu} · đóng ${caseMo.length} Case${mon ? ` (${mon})` : ''} — Kết thúc lộ trình` : `Kết thúc ${tenCu}`,
    ...(soPa ? [`Dừng ${soPa} PA — Dừng · kết thúc lộ trình`] : []),
  ];
  const cl = lt.lopDich && lopMoiId && dangHocSauDoi(c) ? chuyenLopSauThi(p, c.student_id, lopMoiId, batDau, c.buoc_tiep === 'lo_trinh_moi' ? (JSON.parse(c.buoc_tiep_json ?? '{}') as GhiBuocTiep).lenhId : undefined, true) : null;
  const giu = lopMoiId ? lopGiuCua(c) : lt.lopDich;   // không chọn lớp khác → lớp đích chính là lớp giữ (đã đọc một lần)
  return {
    routeGoiY: routeGoiYLoTrinhMoi(c.route), route: lt.route, loi: lt.loi, dong, lopGiu: giu ? { id: giu.id as number, code: giu.code as string } : null,
    /** P8: môn đang chọn (mặc định của lộ trình cũ) — panel bật sẵn 5 nút theo đây; null = đủ môn. */
    monDangKy: (lt.monDangKy ? JSON.parse(lt.monDangKy) : null) as string[] | null,
    /** N367: việc sẽ giao nếu lưu (Giữ lớp: khi có "Tạo việc"), cho hộp báo. HV đang học sang lớp khác đi đường Chuyển lớp (hẹn tuần vẫn ra quyết định ngay);
        còn lại đi đường Học lại, hẹn tuần sau cũng giao ngay lúc lưu (N543).
        ponytail: Đổi mà lộ trình mới cũ đã có điểm (`diThang`) thì lúc lưu không sinh việc, xem trước vẫn kể; muốn đúng cả ca đó phải thử hoàn tác trước. */
    viec: !lt.lopDich ? [] : cl && lopMoiId ? [...cl.viecGiao[batDau] ?? [],
        ...(lopMoiId === c.lop_id ? [] : seGiaoTuyenLe(p.userId, 'lo_trinh_moi', [lopMoiId], { tuan: batDau }).get(lopMoiId) ?? []).filter((v) => v.vai !== 'BPXL' && (v.vai !== 'Admin' || batDau === homNay)).map((v) => (batDau === homNay && v.vai !== 'Admin' ? { ...v, han: homNay } : v))]   // N559: GVCN lớp mới
      : seGiaoTuyenLe(p.userId, 'lo_trinh_moi', [lt.lopDich.id], { tuan: batDau }).get(lt.lopDich.id) ?? [],
    /** N563: sang lớp khác ngay → BPXL chỉ có tin. */ tinNgay: batDau === homNay ? cl?.tinNgay ?? null : null,
  };
}
/** GET /cycles/:id/buoc-tiep/viec — ô "Giao việc" (Đợt 40c-2): việc và người nhận nếu lưu ngay với ô tích, đúng hàm lúc giao. HV không có lớp / ở Lưu trữ → rỗng (không giao).
 *  N543: Học tiếp hẹn tuần giao ngay lúc lưu → `tuan` (hạn theo tuần đó); `lop` = sang lớp khác từ tuần đó, việc của quyết định chuyển lớp. */
export function viecSeGiaoBuocTiep(p: Principal, cycleId: number, chon: unknown, o: { tuan?: string; lop?: number } = {}): ViecSeGiao[] {
  const c = docLoTrinh(cycleId);
  if (!c) throw notFound('Không tìm thấy lộ trình');
  if (!chonDuoc(p, c)) throw forbidden(CHI_QL);
  const loai = ({ hoc_tiep: 'hoc_tiep', ket_thuc: 'dung_hoc', tam_dung: 'tam_dung' } as const)[String(chon) as 'hoc_tiep' | 'ket_thuc' | 'tam_dung'];
  if (!loai) throw badRequest('Bước tiếp không hợp lệ.');
  const lop = dangHocSauDoi(c) ? c.lop_id ?? c.bc_class_id : null;
  if (!lop) return [];
  if (o.tuan && (loai !== 'hoc_tiep' || !tuanHopLe(o.tuan, demoToday()))) throw badRequest(LOI_TUAN_BAT_DAU);
  if (o.lop && o.tuan) {
    chanLopNgoai(p, c, o.lop);
    return chuyenLopSauThi(p, c.student_id, o.lop, o.tuan, c.buoc_tiep_hen ? (JSON.parse(c.buoc_tiep_json ?? '{}') as GhiBuocTiep).lenhId : undefined)?.viecGiao[o.tuan] ?? [];
  }
  const tvv = loai === 'dung_hoc' ? (db().prepare('SELECT consultant_user_id AS u FROM students WHERE id = ?').get(c.student_id) as any)?.u ?? null : null;
  return seGiaoTuyenLe(p.userId, loai, [lop], { khoa: loai === 'hoc_tiep' ? c.id : c.student_id, tvv, tuan: o.tuan }).get(lop) ?? [];
}
/** Lúc lưu Lộ trình mới HV đang học lớp cũ: đang học sẵn, hoặc Đổi từ Tạm dừng / Kết thúc (gỡ lựa chọn cũ trước, HV về đang học). */
const dangHocSauDoi = (c: any): boolean => (c.ghi_danh === 'active' && c.em_status === 'active') || c.buoc_tiep === 'tam_dung' || c.buoc_tiep === 'ket_thuc';
/** N367: việc `raLenh` của Bước tiếp sẽ sinh khi HV rời lớp đang giữ sang `lopDichId` từ `tuan` — cùng tham số lệnh (giữa khoá · chuyển lớp). `boLenh` = lệnh của lựa chọn đang lưu: Đổi / sửa tại chỗ huỷ nó trước (`hoanTac`). */
function chuyenLopSauThi(p: Principal, studentId: number, lopDichId: number, tuan: string, boLenh?: number, ltm = false): ReturnType<typeof seGiaoChuyenLop> | null {
  const e = db().prepare(`SELECT e.class_id, e.started_at, l.is_fast_track, (SELECT branch_id FROM classes WHERE id = ?2) AS cn_dich FROM enrollments e JOIN classes l ON l.id = e.class_id
    WHERE e.student_id = ?1 ORDER BY e.status IN ('active', 'paused') DESC, e.id DESC LIMIT 1`).get(studentId, lopDichId) as any;
  if (!e || e.class_id === lopDichId) return null;
  return seGiaoChuyenLop(studentId, { id: e.class_id, ft: !!e.is_fast_track, vao: e.started_at }, { id: lopDichId, branch_id: e.cn_dich ?? null },
    { huong: 'chuyen_lop', boiCanh: 'giua-khoa', homNay: demoToday(), boLenh, tuan, boi: p.userId, ltm });
}
/** N367: Học tiếp ngay sang lớp khác — việc sẽ giao theo từng lớp chọn được: "Ngay hôm nay" chỉ có Bàn giao của lớp cũ, lớp đến nào cũng như nhau → tính một lần. */
export function viecHocTiepLopKhac(p: Principal, studentId: number, lopDichId: number | undefined): ViecSeGiao[] {
  if (!lopDichId) return [];
  /* N543: lựa chọn đang hẹn đã ra quyết định chuyển lớp; lưu "ngay" huỷ nó trước. */
  const hen = db().prepare(`SELECT buoc_tiep_json ->> '$.lenhId' AS l FROM learning_cycles WHERE student_id = ? AND buoc_tiep_hen IS NOT NULL ORDER BY seq DESC LIMIT 1`).get(studentId) as { l: number | null } | undefined;
  return chuyenLopSauThi(p, studentId, lopDichId, demoToday(), hen?.l ?? undefined)?.viecGiao[demoToday()] ?? [];
}
/** `GET …/hoc-lai/lop-dich?hocTiep=1`: + việc sẽ giao, + BPXL có tin theo từng lớp (N563). Theo lô, không câu theo số lớp. */
export function lopHocTiepKhac<L extends { id: number; chiNhanhId: number | null }, R extends { lop: L[]; lopCu: { id: number } | null }>(p: Principal, studentId: number, r: R): Omit<R, 'lop'> & { viec: ViecSeGiao[]; lop: (L & { tinNgay: string | null })[] } {
  const khac = r.lop.filter((l) => l.id !== r.lopCu?.id);
  const nt = r.lopCu ? nhanTinCacLop(khac.map((l) => ({ id: l.id, branchId: l.chiNhanhId })), false, r.lopCu.id, p.userId) : null;
  return { ...r, viec: viecHocTiepLopKhac(p, studentId, khac[0]?.id), lop: r.lop.map((l) => ({ ...l, tinNgay: nt?.get(l.id)?.tinNgay ?? null })) };
}

/**
 * Ai thực hiện các hàm một em bên dưới (Kết thúc học, Lưu trữ, Học lại, Tạm dừng, Chuyển lớp và hoàn tác — vốn đòi `cycle.edit` / `class.edit` / `student.edit`). Quản lý: chính họ.
 * TVV (đã qua `coQuyenBuocTiep`): cấp TẠM đúng các quyền đó, phạm vi chi nhánh của vai TVV, CHỈ trong lần gọi Bước tiếp này — TVV không có đường Học lại / chuyển lớp / xếp lớp /
 * Case chung (các đường đó vẫn kiểm quyền thật của người gọi). Nhật ký ghi đúng người bấm.
 */
const cnEm = (studentId: number): number | null => (db().prepare(`SELECT ${CN_EM('?')} AS b`).get(studentId, studentId) as any)?.b ?? null;
export function nguoiLam(p: Principal, c: LoTrinhQuyen, o: { heThong?: boolean } = {}): Principal {
  const studentId = c.student_id;
  if (can(p, PERMISSIONS.CYCLE_EDIT, { studentId })) return p;
  const g = p.grants.find((x) => grantPhiaTvv(x) && can({ ...p, grants: [x] }, PERMISSIONS.STUDENT_EDIT_MORE, { studentId }));   // N52: CX như TVV
  const quyen = new Set<string>([PERMISSIONS.CYCLE_EDIT, PERMISSIONS.CLASS_EDIT, PERMISSIONS.STUDENT_EDIT, PERMISSIONS.STUDENT_EDIT_MORE]);
  if (g) return { ...p, grants: [...p.grants, { ...g, id: -1, roleKey: 'buoc_tiep', roleName: 'Bước tiếp sau thi', permissions: quyen }] };
  /* LPB-1 (N73 ⑤): người được giao "Chọn bước tiếp" của ĐÚNG lộ trình này — cấp tạm như TVV, phạm vi chi nhánh em, chỉ lần gọi này. `heThong`: lượt quét
     thi hành Hẹn mà người chọn (người được giao, việc đã xong nên hết giao) — lựa chọn đã kiểm lúc chọn. */
  /* N224 ①: Admin chi nhánh của em (đã qua `chonDuoc` — em ở Lưu trữ) — cùng quyền tạm của nhóm xử lý Lưu trữ. */
  if (laAdminCua(p, { studentId })) return quyenTamXuLy(p, studentId, CHI_QL);
  /* N499 ②: GVCN của lớp HV — cùng quyền tạm, cùng phạm vi chi nhánh HV. */
  if (o.heThong || duocGiao(p, 'buoc_tiep', c.id) || gvcnChon(p, c)) {
    const cn = cnEm(studentId);
    if (cn !== null) return { ...p, grants: [...p.grants, { id: -1, roleKey: 'buoc_tiep', roleName: 'Bước tiếp sau thi', branchId: cn, branchName: null, permissions: quyen }] };
  }
  throw forbidden(CHI_QL);
}
/* N224 ①: em ở Lưu trữ thêm Admin chi nhánh; lựa chọn vừa chọn lúc em ở Lưu trữ (em đã ra học) — Admin Đổi / Hoàn tác được trong cùng cửa sổ Hoàn tác
   (`HOAN_TAC_PHUT`), quá thì em đang học là việc của QL / TVV (rà PTA #2939 ⑤). MỘT hàm cho cờ `coTheChon`, GET / POST / DELETE, Hoàn tác đổi lớp. */
const vuaChonTuLuuTru = (v: unknown) => typeof v === 'string' && Date.now() - Date.parse(v) <= HOAN_TAC_PHUT * 60_000;
export type LoTrinhQuyen = { id: number; student_id: number; status: string; lop_id?: number | null; em_archived?: string | null; buoc_tiep_boi?: number | null; buoc_tiep_json?: string | null };
export const chonDuoc = (p: Principal, c: LoTrinhQuyen) =>
  coQuyenBuocTiepEm(p, c.student_id, !!c.em_archived || vuaChonTuLuuTru((JSON.parse(c.buoc_tiep_json ?? '{}') as GhiBuocTiep).tuLuuTru)) || duocGiao(p, 'buoc_tiep', c.id) || gvcnChon(p, c);
/**
 * N499 ② (chủ SP 26/12): GVCN chọn được bước tiếp cho HV của lớp mình. Chỉ ở đây, KHÔNG nới `coQuyenBuocTiep` / `nhomXuLy` / `quyenTrangThai` (Lưu trữ, gia hạn, việc của TVV giữ nguyên):
 *  · HV không ở Lưu trữ, lộ trình thuộc lớp HV đang học (đang mở: chính lớp đó; đã đóng: lớp cuối của lộ trình), người xem là GVCN lớp ấy; hoặc
 *  · chính GVCN vừa chọn (HV đã sang lớp khác / vào Lưu trữ vì lựa chọn đó), trong `HOAN_TAC_PHUT`, và chỉ khi HV vẫn ở đúng chỗ lựa chọn đó đưa tới: người khác đã đổi trạng thái / lớp HV sau đó thì hết.
 */
function gvcnCuaLoTrinh(p: Principal, c: LoTrinhQuyen): number | null {
  if (c.em_archived || !p.assignments.some((a) => a.isCore)) return null;
  const lop = c.lop_id && c.status === 'active' ? c.lop_id : lopCuoiCuaLoTrinh(c.id);
  return lop && (!c.lop_id || c.lop_id === lop) && isCoreTeacherOf(p, lop) ? lop : null;
}
function gvcnVuaChon(p: Principal, c: LoTrinhQuyen): GhiBuocTiep['gvcn'] | null {
  const { gvcn: g, vao } = JSON.parse(c.buoc_tiep_json ?? '{}') as GhiBuocTiep;
  if (!g || c.buoc_tiep_boi !== p.userId || Date.now() - Date.parse(g.luc) > HOAN_TAC_PHUT * 60_000 || !isCoreTeacherOf(p, g.lop)) return null;
  if (!c.em_archived && c.lop_id !== g.lop && c.lop_id !== Number(vao?.lopMoiId)) return null;
  const cuoi = viecTrangThaiCuoi(c.student_id);
  return cuoi && cuoi.actor !== p.userId && cuoi.luc > g.luc ? null : g;
}
const gvcnChon = (p: Principal, c: LoTrinhQuyen): boolean => !!gvcnCuaLoTrinh(p, c) || !!gvcnVuaChon(p, c);
/** N224 lệch 1: cờ chọn được khi lộ trình chưa có mục Bước tiếp (chưa có KQ) — panel Thi thật mở bước 2 theo đúng hàm lúc chọn. */
export const coTheChonBuocTiep = (p: Principal, cycleId: number): boolean => { const c = docLoTrinh(cycleId); return !!c && chonDuoc(p, c); };
/** N499 ②: GVCN chọn được bước tiếp ở lộ trình mới nhất của HV → chi nhánh HV (ô Lớp khác của form chỉ có lớp chi nhánh đó); không phải → null. */
export function cnGvcnChon(p: Principal, studentId: number): number | null {
  if (!p.assignments.some((a) => a.isCore)) return null;
  const id = loTrinhCuoiCua(studentId), c = id ? docLoTrinh(id) : null;
  return c && gvcnChon(p, c) ? cnEm(studentId) : null;
}
export type GhiBuocTiep = {
  /** N499 ②: người chọn được nhờ là GVCN — giờ chọn + lớp lúc đó (Hoàn tác của chính họ trong `HOAN_TAC_PHUT`). */
  gvcn?: { luc: string; lop: number };
  ketThucHoc?: boolean; luuTru?: boolean; dongHan?: boolean; huongCu?: string | null;
  /** OV-13m: Tạm dừng — lộ trình đóng lần này · em Tạm dừng lần này. */
  dongLoTrinh?: boolean; tamDung?: boolean;
  /** OV-13m: Lộ trình mới — lệnh Chuyển lớp (lớp khác) · hẹn chưa bắt đầu (lớp + Target để bắt đầu) · từ Tạm dừng (Quay lại học; hoàn tác = Tạm dừng lại). */
  /** UI-CV-TVV: ghi chú của lần chọn. */
  ghiChu?: string | null;
  lenhId?: number; lopMoiId?: number | null; lopMoiCode?: string | null; mucTieu?: number | string | null; tuTamDung?: boolean;
  /** Lựa chọn Tạm dừng trước đó (dữ liệu hoàn tác + ngày + người) — hoàn tác Lộ trình mới trả đúng về nó. */
  tamDungCu?: { json: string | null; luc: string | null; boi: number | null };
  /** P7: ngày Tạm dừng (ngày vào Lưu trữ) trước Lộ trình mới — hoàn tác Tạm dừng lại đúng ngày đó. */
  tamDungNgay?: string | null;
  /** Tham số lần chọn (lớp · bắt đầu · Target) — lưu lại đúng lựa chọn này thì không làm lại (bấm đúp). */
  thamSo?: string;
  /** P7 (N12): lựa chọn panel Lộ trình mới (đường hẹn / lệnh chuyển lớp đọc lại) · Case lộ trình cũ đóng "Kết thúc lộ trình" lần này (Hoàn tác mở lại đúng chúng). */
  loTrinhMoi?: LoTrinhMoiSauThi;
  /** N126 ⑫: "Thi tiếp" của lần chọn (đường hẹn đọc lại) · lịch thi Học tiếp vừa đặt (Hoàn tác nhận ra) · môn đăng ký trước khi Học tiếp đổi (Hoàn tác trả). */
  thiTiep?: string | null; lichThiDat?: Record<string, unknown>; monCu?: string | null; monMoi?: string | null; dongCaseMon?: { chup: ChupCaseDong[]; tinHieu: number[] };
  dongCaseLt?: { chup: ChupCaseDong[]; tinHieu: number[] };
  /** Q-RL3: việc Phối hợp SOS của lộ trình cũ đóng lần này — hoàn tác mở lại. */
  dongPhoiHop?: number[];
  /** SUA-LUU-TRU: dấu kết quả thi thật lúc chọn (`dauKq`). */
  kq?: string;
  /** HOTFIX-MO-KHOA: lần Đổi này không hoàn tác chính xác được lựa chọn cũ — đi thẳng từ trạng thái lúc đó (nhật ký). */
  diThang?: boolean;
  /** HOTFIX-MO-KHOA: Hẹn chọn từ Kết thúc học mà không gỡ Kết thúc — cờ của lần Kết thúc đó (Hoàn tác về Kết thúc dùng lại). */
  giuKetThuc?: { ketThucHoc: boolean; luuTru: boolean; /** Đợt 40c-2: việc của lần Kết thúc đó. */ viecLuc?: string };
  /** N555: Kết thúc học chọn khi HV đã Kết thúc học sẵn (hẹn từ Lưu trữ). */ voKetThuc?: boolean;
  /** SUA-LUU-TRU (Đổi): đầu vào ĐÃ KIỂM của lần chọn này (chọn lại đúng nó được) · lựa chọn TRƯỚC lần Đổi (Hoàn tác = chọn lại nó, chuỗi lùi được). */
  vao?: ChonBuocTiepVao;
  truoc?: TruocDoi | null;
  /** N51 Học tiếp: dòng `thi_that_lich_su` của lần này · Target trước khi Sửa (Hoàn tác trả lại; chỉ khi đổi). */
  hocTiep?: number; /** N216: khoá `luc` các dòng hạn Case / PA Học tiếp đặt lại (`datLaiHanKhiHocTiep`). */ hanLuc?: string; targetCu?: string | number | null; targetMoi?: string | number | null;
  /** N224: chọn lúc em ở Lưu trữ — lúc chọn (ISO; Admin Hoàn tác được trong `HOAN_TAC_PHUT` sau khi em ra; bản cũ `true`) · Tạm dừng thẳng từ Kết thúc học (Hoàn tác về Kết thúc) · Học tiếp từ Lưu trữ = Quay lại học trước (Hoàn tác gỡ). */
  tuLuuTru?: boolean | string; ketThucSangTd?: boolean; quayLaiTu?: 'tam_dung' | 'ket_thuc';
  /** N254: Số lượng MT trước / sau khi Học tiếp đổi (Hoàn tác trả lại) · Thứ Hai Học tiếp hẹn đã áp (ô Bắt đầu đã lưu ghi tuần đó). */
  soMtCu?: number | null; soMtMoi?: number | null; batDauTuan?: string;
  /** Đợt 40c-2: lúc bắt đầu giao việc của lựa chọn này (Học tiếp giữ lớp · Kết thúc · Tạm dừng) — Hoàn tác dừng việc tạo từ đó. */
  viecLuc?: string;
  /** N543: hẹn chưa tới tuần: việc đã sinh lúc lưu (`viecHen.ts`) · người đặt hẹn đầu tiên. */
  viecHen?: ViecHen; dat?: number;
  /** Hẹn Lộ trình mới tới tuần lúc HV còn nghỉ: lúc báo "Quay lại học" (Hoàn tác gỡ tin). */ veHocLuc?: string;
  /** N543: hẹn đã bắt đầu sớm: việc của nó, để Hoàn tác về đúng hẹn cũ. */ henCu?: ViecHen;
};
type TruocDoi = { vao: ChonBuocTiepVao; kq?: string; truoc?: TruocDoi | null; batDauTuan?: string; /** Tin "Kết thúc học" lúc Đổi (`tinKetThuc`), hoặc tin "Học tiếp" lúc đổi lớp, tuần của hẹn (`tinHocTiep`). */ tin?: Record<string, unknown>[] };   // N254: tuần Học tiếp đã bắt đầu — Hoàn tác về đúng tuần đó
/** Bản chụp mới nhất của lộ trình (hai tham số: cycle_id, cycle_id). */
const BAN_CHUP_MOI = 'cycle_id = ? AND lan = (SELECT MAX(lan) FROM ban_chup_lo_trinh WHERE cycle_id = ?)';

/** Hoàn tác đúng lựa chọn đang có (trong giao dịch của nơi gọi). Vướng (Học lại đã có điểm / em đã đổi trạng thái / đã chuyển lớp) → 409 `KHONG_HOAN_TAC`. */
export function hoanTac(p: Principal, c: any, /** Sửa một ô của chính lựa chọn này: việc đã giao để nguyên. */ giuViec = false, /** Lần lưu này ghi đè quyết định chuyển lớp đang chờ, không huỷ. */ giuLenh = false) {
  const g = JSON.parse(c.buoc_tiep_json ?? '{}') as GhiBuocTiep, viecTu = giuViec ? null : g.viecLuc;
  const conn = db();
  try {
    if (c.buoc_tiep === 'ket_thuc') {
      if (g.ketThucHoc) hoanTacKetThuc(p, c.student_id, { viecTu });
      else if (g.luuTru) unarchiveStudent(p, c.student_id);
    } else if (c.buoc_tiep === 'tam_dung') {
      if (g.tamDung || g.ketThucSangTd) hoanTacTamDung(p, c.student_id, { viecTu });   // N224: Kết thúc → Tạm dừng thẳng cũng về đúng Kết thúc học
      if (g.dongLoTrinh && conn.prepare(`UPDATE learning_cycles SET status = 'active', ended_at = NULL WHERE id = ? AND status = 'completed'`).run(c.id).changes) moLaiMtLoTrinh(p.userId, [c.id], 'Hoàn tác Tạm dừng');
    } else if (c.buoc_tiep === 'hoc_tiep' && g.hocTiep) {
      if (viecTu) dungTuyenLe('hoc_tiep', c.id, 'Hoàn tác Học tiếp', viecTu, p.userId);
      /* N51: Target về như trước, KQ lần thi + dự kiến thi trả nguyên từ lịch sử. Lớp đã chuyển (đường Chuyển lớp) giữ — đổi lại bằng Chuyển lớp (web ẩn Hoàn tác). */
      /* Target: chỉ trả khi vẫn là Target Học tiếp đặt (người khác đã Sửa Target sau đó → giữ). */
      if (g.targetCu !== undefined && ghepMucTieu(c.target_score ?? null, !!c.khong_cam_ket) === (g.targetMoi ?? null)) updateCycle(p, c.id, { targetScore: g.targetCu ?? '', lyDo: 'Hoàn tác Học tiếp' });
      /* N126 ⑫: môn đăng ký Học tiếp đổi → trả về (chỉ khi vẫn là môn lần chọn đặt). */
      /* Rà #2552 ③ ④: chỉ trả môn khi môn vẫn là môn lần chọn này đặt (người khác vừa sửa ở Môn học → giữ); Case môn bỏ đóng lần này mở lại. */
      if (g.monCu !== undefined && c.status === 'active' && (c.mon_dang_ky ?? null) === (g.monMoi ?? null)) {
        apMonDangKy(p, c.id, (g.monCu ? JSON.parse(g.monCu) : null) as MonVao);
        if (g.dongCaseMon?.chup.length) moLaiCaseHeThongDong({ actorUserId: p.userId, studentId: c.student_id, reason: 'khong_con_hoc_mon', chup: g.dongCaseMon.chup, tinHieu: g.dongCaseMon.tinHieu, lyDo: 'Hoàn tác Học tiếp' });
      }
      /* N254: Số lượng MT về như trước — chỉ khi vẫn là số lần chọn đặt (người khác vừa sửa → giữ). MT máy đã xếp thêm giữ (N239: xếp thừa không sao). */
      if (g.soMtCu !== undefined && (c.so_mt ?? null) === (g.soMtMoi ?? null)) updateCycle(p, c.id, { soMt: g.soMtCu });
      const h =conn.prepare('SELECT cot_json FROM thi_that_lich_su WHERE id = ?').get(g.hocTiep) as any;
      const giu = h ? nhomLanSau(c, g.lichThiDat) : [];
      /* N216: hạn Case / PA về như trước khi chọn — TRỪ khi giữ KQ lần sau (em đã sang lần thi sau, Case / PA còn hiện → hạn kéo dài vẫn đúng; rà lại #2896) */
      if (g.hanLuc && !giu.includes('kq')) hoanTacHanHocTiep(g.hanLuc);
      if (h) {
        const cot = JSON.parse(h.cot_json) as Record<string, unknown>;
        const ten = (Object.keys(NHOM_HOC_TIEP) as (keyof typeof NHOM_HOC_TIEP)[]).filter((n) => !giu.includes(n)).flatMap((n) => NHOM_HOC_TIEP[n]).filter((k) => k in cot);
        if (ten.length) conn.prepare(`UPDATE learning_cycles SET ${ten.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`).run(...ten.map((k) => cot[k] ?? null), c.id);
        if (ten.some((k) => k.startsWith('exam_'))) henDienMoc({ hv: [c.student_id] });   // rà #2552 ⑤: lịch thi trả về → mốc PA quy chế "đến lúc thi" tính lại (như updateCycle)
        if (!giu.includes('kq')) conn.prepare('DELETE FROM thi_that_lich_su WHERE id = ?').run(g.hocTiep);   // KQ lần sau giữ → KQ lần trước ở lại lịch sử
        /* rà #2896 ②: dòng ở lại chỉ còn là KQ lần trước — lựa chọn Học tiếp đã huỷ (Việc đã xong 9b bỏ "Chọn bước tiếp" của dòng này) */
        else conn.prepare(`UPDATE thi_that_lich_su SET cot_json = json_set(cot_json, '$._huyChon', ?) WHERE id = ?`).run(demoToday(), g.hocTiep);
        if (giu.length) ghiNhatKy({ actorUserId: p.userId, action: 'cycle.buoc_tiep', entityType: 'learning_cycle', entityId: c.id,
          before: { buocTiep: 'hoc_tiep' }, after: { _nguon: `Hoàn tác Học tiếp — giữ dữ liệu lần thi sau: ${giu.map((n) => NHAN_NHOM_HOC_TIEP[n]).join(', ')}`, giuLanSau: giu } });
      }
      /* N224 ②: Học tiếp chọn lúc em ở Lưu trữ đã Quay lại học trước — gỡ nốt, em về Lưu trữ đúng như trước. */
      if (g.quayLaiTu === 'tam_dung') hoanTacQuayLai(p, c.student_id);
      else if (g.quayLaiTu === 'ket_thuc') hoanTacHocLai(p, c.student_id);
    } else if ((c.buoc_tiep === 'lo_trinh_moi' || (c.buoc_tiep === 'hoc_tiep' && c.buoc_tiep_hen)) && g.lenhId) {
      const l = giuLenh ? null : conn.prepare('SELECT trang_thai FROM lenh_chuyen_lop WHERE id = ?').get(g.lenhId) as any;
      if (l?.trang_thai === 'da_chuyen') throw conflict(KHONG_HOAN_TAC);
      if (l?.trang_thai === 'cho') {
        conn.prepare('UPDATE learning_cycles SET buoc_tiep = NULL WHERE id = ?').run(c.id);   // nhật ký do nơi gọi ghi — `huyMotLenh` không ghi lần hai
        huyLenh(p, g.lenhId, HOAN_TAC_BUOC_TIEP, true);
      }
    } else if (!((c.buoc_tiep === 'lo_trinh_moi' || c.buoc_tiep === 'hoc_tiep') && c.buoc_tiep_hen)) {   // hẹn chưa bắt đầu (Lộ trình mới · N254 Học tiếp): chưa đổi gì để gỡ
      hoanTacHocLai(p, c.student_id, { veDangHoc: !!g.ketThucHoc && !g.tuLuuTru });
      if (g.veHocLuc) dungTuyenLe('quay_lai', c.student_id, 'Hoàn tác Lộ trình mới', g.veHocLuc, p.userId);
      if (g.dongHan) conn.prepare(`UPDATE learning_cycles SET status = 'abandoned' WHERE id = ? AND status = 'completed'`).run(c.id);
      if (g.ketThucHoc) hoanTacKetThuc(p, c.student_id, { boMoc: !!g.tuTamDung });   // OV-11d: em còn ghi danh lúc chọn → trả về đang học như trước
      /* P7: Case của lộ trình cũ đóng "Kết thúc lộ trình" lần này → mở lại đúng chúng (PA về trạng thái cũ). */
      if (g.dongCaseLt?.chup.length) moLaiCaseHeThongDong({ actorUserId: p.userId, studentId: c.student_id, reason: 'ket_thuc_lo_trinh', chup: g.dongCaseLt.chup, tinHieu: g.dongCaseLt.tinHieu, lyDo: 'Hoàn tác Lộ trình mới' });
      if (g.dongPhoiHop?.length) moLaiPhoiHopLoTrinh(g.dongPhoiHop);
    }
    /* Lộ trình mới chọn lúc em Tạm dừng (Quay lại học) → hoàn tác = Tạm dừng lại, lựa chọn về "Tạm dừng". */
    if (g.tuTamDung && (conn.prepare('SELECT status FROM students WHERE id = ?').get(c.student_id) as any)?.status === 'active') {
      if (g.tamDungNgay) goQuayLaiCuaBuocTiep(p, c.student_id);   // N539 ①: về đúng lần Tạm dừng cũ, Hoàn tác tiếp được
      else { setStudentStatus(p, c.student_id, 'inactive', demoToday(), 'Hoàn tác Lộ trình mới', undefined, { buocTiep: true }); ghiSoHocVien([c.student_id]); }   // HV đã tự quay lại trước khi chọn: lựa chọn này không ghi lần quay lại nào
    }
  } catch (e) {
    if (e instanceof HttpError && e.status === 409) throw conflict(KHONG_HOAN_TAC);   // Đổi bắt lỗi này rồi đi thẳng (`chonBuocTiep`)
    throw e;
  }
  if (g.huongCu !== undefined) conn.prepare(`UPDATE ban_chup_lo_trinh SET huong_tiep = ? WHERE ${BAN_CHUP_MOI}`).run(g.huongCu, c.id, c.id);
  /* Lộ trình đã thi mở lại (hoàn tác Thôi học / Tạm dừng) → bỏ bản chụp lúc đóng lần này (lộ trình đang mở không có bản chụp). */
  const bc = conn.prepare(`SELECT b.id FROM ban_chup_lo_trinh b JOIN learning_cycles c ON c.id = b.cycle_id
    WHERE b.cycle_id = ? AND c.status = 'active' AND b.ly_do IN ('ket_thuc', 'tam_dung') ORDER BY b.lan DESC LIMIT 1`).get(c.id) as any;
  if (bc) { conn.prepare('DELETE FROM ban_chup_luot WHERE ban_chup_id = ?').run(bc.id); conn.prepare('DELETE FROM ban_chup_lo_trinh WHERE id = ?').run(bc.id); }
  const cu = g.tuTamDung ? g.tamDungCu ?? { json: '{}', luc: c.buoc_tiep_luc, boi: c.buoc_tiep_boi } : null;
  conn.prepare('UPDATE learning_cycles SET buoc_tiep = ?, buoc_tiep_luc = ?, buoc_tiep_boi = ?, buoc_tiep_json = ?, buoc_tiep_hen = NULL WHERE id = ?')
    .run(cu ? 'tam_dung' : null, cu?.luc ?? null, cu?.boi ?? null, cu ? cu.json ?? '{}' : null, c.id);
}

const KHONG_HOC_TIEP = 'Học tiếp chỉ khi HV đang học lộ trình này (lộ trình đã đóng, hoặc HV tạm dừng / đã nghỉ) — chọn Lộ trình mới.';
/** Em đang học CHÍNH lộ trình này: lộ trình mở, em đang học (không Lưu trữ), ghi danh đang học — điều kiện Học tiếp (một chỗ cho panel và lúc lưu). */
const dangHocLoTrinh = (c: any) => c.status === 'active' && c.em_status === 'active' && c.ghi_danh === 'active' && !c.em_archived;
/** N224 ②: em ở Lưu trữ mà Quay lại học xong là đang học CHÍNH lộ trình này — Tạm dừng: lộ trình còn mở; Kết thúc học: lộ trình mới nhất đóng lúc Kết thúc (Học lại mở lại). */
const hocTiepSauQuayLai = (c: any) => !!c.em_archived && c.seq === c.seq_cuoi && (c.em_status === 'inactive' ? c.status === 'active' : c.em_status === 'finished' && c.status === 'abandoned');
/** N224 ②: Học tiếp với em ở Lưu trữ = Quay lại học trước theo đúng đường máy chủ của Quay lại học (Tạm dừng → về lớp cũ; Kết thúc → Học lại về lớp cũ), cùng giao dịch; Hoàn tác gỡ cả hai. */
function quayLaiDeHocTiep(q: Principal, c: any, homNay: string, ghi: GhiBuocTiep, lopMoiId: number | null): any {
  if (!c.em_archived) return c;
  /* Rà PTA #2939 ③: như POST /quay-lai — lớp cũ đã kết thúc thì không mở lại lớp cho một em: ghi danh về lớp cũ rồi Học tiếp sang lớp chọn (Chuyển lớp, cùng giao dịch). */
  if (c.em_status === 'inactive') { setStudentStatus(q, c.student_id, 'active', homNay, 'Quay lại học — Học tiếp sau thi', null, { lopKetThucDuoc: true, buocTiep: true }); ghi.quayLaiTu = 'tam_dung'; }
  else if (c.em_status === 'finished') { hocLai(q, c.student_id, { date: homNay, lyDo: 'Học tiếp sau thi', lopKetThucDuoc: true, baoSau: true }); ghi.quayLaiTu = 'ket_thuc'; }
  const c2 = docLoTrinh(c.id);
  const lop = db().prepare('SELECT code, status FROM classes WHERE id = ?').get(c2.lop_id ?? -1) as any;
  if (lop?.status === 'finished' && (!lopMoiId || lopMoiId === c2.lop_id)) throw loiHttp(400, 'Lớp {x} đã kết thúc — chọn lớp để HV học tiếp.', { x: lop.code });
  return c2;
}
/**
 * N51 HỌC TIẾP (chủ SP 18/11): CÙNG lộ trình chạy tiếp — mặc định lớp cũ, Target cũ, mọi thứ giữ. KQ lần này + dự kiến thi vào `thi_that_lich_su`, cột về
 * "chưa thi" (`COT_HOC_TIEP`). Tuỳ chọn: Target (`updateCycle`, cùng luật Sửa Target + Hành trình) · lớp FT khác (đúng đường Chuyển lớp `raLenh` "Ngay bây giờ";
 * FT → FT giữ lộ trình, bài chưa làm đi theo). Trong giao dịch của `chonBuocTiep`; lựa chọn đã ghi trước (`apDungMotDong` thấy `hoc_tiep` → không đóng lộ trình).
 */
function hocTiep(q: Principal, p: Principal, c: any, o: { tg: { target: number | null; kck: boolean } | null; mucTieu: number | string | null; lopMoiId: number | null; homNay: string; taoViec?: boolean }, ghi: GhiBuocTiep) {
  if (!c.co_kq) throw badRequest('Lộ trình chưa có kết quả thi thật — nhập kết quả (hoặc Không thi) trước khi chọn bước tiếp.');
  if (!dangHocLoTrinh(c)) throw badRequest(KHONG_HOC_TIEP);
  const conn = db();
  const doiLop = !!o.lopMoiId && o.lopMoiId !== c.lop_id;
  const lopMoi = doiLop ? conn.prepare('SELECT id, is_fast_track FROM classes WHERE id = ?').get(o.lopMoiId) as any : null;
  if (doiLop && !lopMoi?.is_fast_track) throw badRequest('Học tiếp: chọn lớp Fast Track (lộ trình giữ nguyên).');
  const cot = Object.fromEntries(Object.keys(COT_HOC_TIEP).map((k) => [k, c[k] ?? null]));
  ghi.hocTiep = Number(conn.prepare(`INSERT INTO thi_that_lich_su (cycle_id, student_id, class_id, ngay_thi, thi_that_l, thi_that_r, thi_that_w, thi_that_s, thi_that_khong_thi,
      thi_that_lay_lai, outcome, outcome_score, target, khong_cam_ket, cot_json, chon_luc, chon_boi, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
    .run(c.id, c.student_id, c.lop_id ?? null, c.thi_that_ngay ?? c.exam_date ?? null, c.thi_that_l ?? null, c.thi_that_r ?? null, c.thi_that_w ?? null, c.thi_that_s ?? null,
      c.thi_that_khong_thi ? 1 : 0, c.thi_that_lay_lai ?? null, c.outcome ?? null, c.outcome_score ?? null, c.thi_that_target ?? c.target_score ?? null, c.khong_cam_ket ? 1 : 0,
      JSON.stringify(cot), o.homNay, p.userId, nowIso()).lastInsertRowid);
  conn.prepare(`UPDATE learning_cycles SET ${Object.keys(COT_HOC_TIEP).map((k) => `${k} = ?`).join(', ')} WHERE id = ?`).run(...Object.values(COT_HOC_TIEP), c.id);
  /* N216: Case / PA ẩn chờ Bước tiếp (N46) hiện lại — hạn tính lại từ ngày chọn, người giữ giữ nguyên. */
  const luc = `${nowIso()}#${c.id}`;   // rà #2896 ①: khoá riêng từng lộ trình (Hoàn tác chỉ trả hạn của lộ trình này)
  if (datLaiHanKhiHocTiep(c.student_id, c.id, o.homNay, p.userId, luc)) ghi.hanLuc = luc;
  if (o.tg && (o.tg.target !== (c.target_score ?? null) || o.tg.kck !== !!c.khong_cam_ket)) {
    ghi.targetCu = ghepMucTieu(c.target_score ?? null, !!c.khong_cam_ket);
    ghi.targetMoi = ghepMucTieu(o.tg.target, o.tg.kck);
    /* N262 (chủ SP 16/12, thay bản PTA của N254): cùng đường sửa Target — MT CHƯA có điểm + kỳ vọng cuối theo Target mới, MT đã có điểm giữ kỳ vọng (`apTargetLuotChuaDiem`). */
    updateCycle(q, c.id, { targetScore: o.mucTieu, lyDo: 'Học tiếp sau thi' });
  }
  if (lopMoi) {
    const r = raLenh(q, {
      lopNguonId: c.lop_id, boiCanh: 'giua-khoa', tuanChung: null,
      dongs: [{ studentId: c.student_id, huong: 'chuyen_lop', toClassId: lopMoi.id, tuan: o.homNay, lyDo: 'Học tiếp sau thi', mucTieu: null, ...(o.taoViec === false ? { banGiao: false } : {}) }],
    });
    if (r.failed.length) throw badRequest(r.failed[0].message);
    ghi.lenhId = (conn.prepare('SELECT id FROM lenh_chuyen_lop WHERE student_id = ? ORDER BY id DESC LIMIT 1').get(c.student_id) as any).id;
  }
}

/** N254 + N239: ô Số lượng MT của Học tiếp — không gửi = giữ (undefined); trống = mặc định lộ trình (null); có số thì nguyên 1–20 (cùng luật `updateCycle`). */
function docSoMtHocTiep(v: unknown): number | null | undefined {
  if (v === undefined) return undefined;
  if (v === null || v === '') return null;
  const n = Number(v);
  if (!(Number.isInteger(n) && n >= 1 && n <= 20)) throw badRequest('Số lượng MT: số nguyên 1–20');
  return n;
}
/**
 * N51 + N254: ÁP Học tiếp — MỘT hàm cho "Ngay bây giờ" (`chonBuocTiep`) và tới tuần hẹn (`batDauHenDenHan`): Quay lại học trước nếu em ở Lưu trữ, KQ vào lịch sử,
 * Target / lớp (`hocTiep`), rồi lần thi sau (Thi tiếp), kỹ năng học, Số lượng MT — mỗi ô nhớ giá trị cũ để Hoàn tác trả đúng.
 */
function apHocTiep(q: Principal, p: Principal, c: any, homNay: string, ghi: GhiBuocTiep,
  o: { tg: { target: number | null; kck: boolean } | null; mucTieu: number | string | null; lopMoiId: number | null; thiTiep: string | null; monHocTiep?: string | null; soMtHocTiep?: number | null; taoViec?: boolean; /** Sửa một ô: việc đã giao để nguyên. */ giuViec?: boolean;
    /** Lịch thi người khác đã đổi sau lần Học tiếp trước (`co`) + lịch lần trước đặt (`dat`): giữ `co`, không ghi lại `thiTiep` cũ. */ giuLich?: { co: Record<string, unknown>; dat?: Record<string, unknown> } | null }) {
  const c2 = quayLaiDeHocTiep(q, c, homNay, ghi, o.lopMoiId);
  hocTiep(q, p, c2, { tg: o.tg, mucTieu: o.mucTieu, lopMoiId: o.lopMoiId, homNay, taoViec: o.taoViec }, ghi);
  if (ghi.quayLaiTu) tinhLaiBaoPh([c.student_id]);   // Đợt 76b (N581 câu 28): như Quay lại học
  ghi.batDauTuan = mondayOf(homNay);   // N254: ô Bắt đầu đã lưu ghi tuần đã áp (hẹn: nơi gọi ghi đè bằng tuần hẹn)
  /* N126 ⑫: lần thi sau — lịch thi (ngày / tháng) + kỹ năng học; nhớ để Hoàn tác trả đúng. */
  if (o.giuLich) {
    const { co, dat } = o.giuLich;
    db().prepare(`UPDATE learning_cycles SET ${NHOM_HOC_TIEP.lichThi.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`).run(...NHOM_HOC_TIEP.lichThi.map((k) => co[k] ?? null), c.id);
    henDienMoc({ hv: [c.student_id] });
    if (dat) ghi.lichThiDat = dat;   // vẫn là lịch lần chọn đặt: lần sửa sau và Hoàn tác còn nhận ra lịch này do người khác đặt
  } else if (o.thiTiep) { updateCycle(q, c.id, { examDate: o.thiTiep }); ghi.lichThiDat = chupLichThi(c.id); }
  if (o.monHocTiep !== undefined && o.monHocTiep !== (c2.mon_dang_ky ?? null)) {
    ghi.monCu = c2.mon_dang_ky ?? null; ghi.monMoi = o.monHocTiep;
    const tm = apMonDangKy(q, c.id, (o.monHocTiep ? JSON.parse(o.monHocTiep) : null) as MonVao);
    if (tm.chupCase) ghi.dongCaseMon = tm.chupCase;   // rà #2552 ④: Case môn bỏ đóng lần này — Hoàn tác mở lại
  }
  /* N254: Số lượng MT — cùng `updateCycle` như Sửa thông tin (tăng thì máy xếp thêm MT, N239). */
  if (o.soMtHocTiep !== undefined && o.soMtHocTiep !== (c2.so_mt ?? null)) {
    ghi.soMtCu = c2.so_mt ?? null; ghi.soMtMoi = o.soMtHocTiep;
    updateCycle(q, c.id, { soMt: o.soMtHocTiep }, { tuTuanMtMoi: mondayOf(homNay) });   // N254 (PTA 16/12): MT mới từ tuần bắt đầu Học tiếp, số nối tiếp
  }
  /* Đợt 40c-2: "Giao việc" khi giữ lớp (lớp khác: việc bàn giao của Chuyển lớp). HV ở Lưu trữ lúc chọn: không giao, ô cũng không hiện; nghỉ sau khi hẹn thì vẫn giao. */
  if (o.taoViec === true && !o.giuViec && !(c.em_archived && ghi.tuLuuTru) && !(o.lopMoiId && o.lopMoiId !== c2.lop_id)) {
    const luc = nowIso(), sau = docLoTrinh(c.id), tg = tgChu(sau), thi = sau.exam_date ? ngay(sau.exam_date, homNay) : sau.exam_month ? nhanThang(sau.exam_month) : null;
    const nhan = tuyenLeHv(p, 'hoc_tiep', c.student_id, c.id, [`- Học tiếp từ ${tuanLich(mondayOf(homNay), homNay)}`, ...(tg ? [`- Target: ${tg}`] : []), ...(thi ? [`- Thi tiếp: ${thi}`] : [])], true);
    if (nhan.length) ghi.viecLuc = luc;   // việc lần trước còn mở thì không tạo: không nhận việc đó là của lần này
  }
}

/**
 * Bắt đầu Lộ trình mới bằng `hocLai` (Lớp này, hoặc Lớp khác khi em không còn ghi danh đang học): Kết thúc học (nếu còn học) + Học lại cùng giao dịch, lộ trình MỚI
 * bắt đầu `date` (tuần đó là tuần 1). Target giữ; `mucTieu` (Sửa) → Target của lộ trình mới.
 */
function batDauBangHocLai(q: Principal, c: any, o: { date: string; lopMoiId: number | null; mucTieu?: number | string | null; moLaiLop?: boolean; lyDo?: unknown; thangThi?: string | null; taoViec?: boolean }, ghi: GhiBuocTiep) {
  const conn = db();
  /* P7 (N12): Lộ trình mới — Case chưa xong của lộ trình cũ đóng "Kết thúc lộ trình" TRƯỚC Kết thúc học (Kết thúc học chỉ còn đóng Case không thuộc lộ trình nào, như cũ). */
  if (ghi.loTrinhMoi) {
    const cs = closeCasesBySystem({ actorUserId: q.userId, studentId: c.student_id, reason: 'ket_thuc_lo_trinh', on: o.date, cycleIds: [c.id] });
    if (cs.chup.length || cs.withdrawnSignalIds.length) ghi.dongCaseLt = { chup: cs.chup, tinHieu: cs.withdrawnSignalIds };
    const ph = dongPhoiHopLoTrinh([c.id], o.date);
    if (ph.length) ghi.dongPhoiHop = ph;
  }
  if ((conn.prepare('SELECT status FROM students WHERE id = ?').get(c.student_id) as any).status !== 'finished') {
    setStudentStatus(q, c.student_id, 'finished', o.date, LY_DO_MOI, undefined, { giuViec: true, buocTiep: true });   // rà #2219 P1-1: em vẫn học (Học lại ngay dưới) — không đóng việc Lưu trữ
    ghi.ketThucHoc = true;
  }
  /* Về lớp cũ: lộ trình đã thi KHÔNG chạy tiếp → đóng hẳn trước, `hocLai` thấy không còn lộ trình để chạy tiếp thì mở lộ trình mới ở lớp cũ. */
  if (!o.lopMoiId) ghi.dongHan = conn.prepare(`UPDATE learning_cycles SET status = 'completed' WHERE id = ? AND status = 'abandoned'`).run(c.id).changes > 0;
  /* P7 (E2): Lộ trình mới "Giữ lớp" khi lớp cũ đã kết thúc → máy chủ tự mở lại lớp (web không phải gửi `moLaiLop`). */
  hocLai(q, c.student_id, { date: o.date, lyDo: o.lyDo ?? LY_DO_MOI, moLaiLop: o.moLaiLop === true || !!ghi.loTrinhMoi, lopMoiId: o.lopMoiId, mucTieu: o.mucTieu ?? null, thangThi: o.thangThi ?? null, sauThi: ghi.loTrinhMoi ?? null, taoViec: o.taoViec,
    resetBac: !!ghi.tuLuuTru, baoDu: !!(ghi.tuTamDung || ghi.tuLuuTru) });   // N224 ⑥: em ở Lưu trữ lúc chọn — Bước tiếp › Lộ trình mới là Quay lại học › Lộ trình mới: reset bậc vi phạm (đang học: giữ, N36)
}

/** "Hướng tiếp" của bản chụp mới nhất theo lựa chọn (một nguồn cho Tổng kết, Các lộ trình, Tổng kết lớp); nhớ hướng cũ để hoàn tác. Chưa có bản chụp (hẹn chưa bắt đầu) → không làm gì. */
function datHuong(cycleId: number, chon: LuaChonSauThi, routeMoi: string | null, ghi: GhiBuocTiep) {
  const conn = db();
  const bc = conn.prepare(`SELECT huong_tiep FROM ban_chup_lo_trinh WHERE ${BAN_CHUP_MOI}`).get(cycleId, cycleId) as any;
  if (!bc) return;
  ghi.huongCu = bc.huong_tiep ?? null;
  const huong = chon === 'hoc_tiep' || chon === 'lo_trinh_moi' ? huongTiep('lo_trinh_moi', routeMoi) : chon;
  conn.prepare(`UPDATE ban_chup_lo_trinh SET huong_tiep = ? WHERE ${BAN_CHUP_MOI}`).run(huong, cycleId, cycleId);
}

/** N543: các ô của một hẹn, theo thứ tự ở mô tả việc và tin Cập nhật. */
export function oHen(c: any, v: { chon: string; route?: string | null; routeTen?: string | null; lop: string | null; ft: boolean; tuan: string; target: string | null; thiTiep?: string | null; mon: string | null; soMt?: number | null; ghiChu?: string | null; /** Lộ trình mới đã mở (làm ngay). */ daMo?: boolean }): OHen[] {
  const cu = c.route ? nhanLoTrinhMt({ route: c.route, routeTen: c.route_ten }) : '';
  const lan = v.chon === 'lo_trinh_moi' && v.route ? (v.daMo ? 0 : 1) + ((db().prepare('SELECT COUNT(*) AS n FROM learning_cycles WHERE student_id = ? AND route = ? AND route_ten IS ?').get(c.student_id, v.route, v.routeTen ?? null) as any).n as number) : 1;
  const homNay = demoToday(), thi = v.thiTiep ? (v.thiTiep.length === 7 ? nhanThang(v.thiTiep) : ngay(v.thiTiep, homNay)) : null;
  return ([
    v.chon === 'lo_trinh_moi' && v.route ? ['Lộ trình mới', `${nhanLoTrinhMt({ route: v.route, routeTen: v.routeTen, thuTu: lan })}${cu ? ` (trước: ${cu})` : ''}`] : null,
    v.lop ? ['Lớp', v.lop] : null, ['Bắt đầu', tuanO(v.tuan), v.tuan], v.ft ? ['Môn học', chuMon(v.mon)] : null, v.target ? ['Target', v.target] : null,
    thi ? ['Thi tiếp', thi, v.thiTiep] : null, v.soMt ? ['Số lượng MT', String(v.soMt)] : null, v.ghiChu ? ['Ghi chú', v.ghiChu.replace(/\s+/g, ' ')] : null,
  ] as (OHen | null)[]).filter((x) => x !== null);
}
export const lopCua = (id: number | null | undefined) => (id ? db().prepare('SELECT id, code, is_fast_track AS ft FROM classes WHERE id = ?').get(id) as { id: number; code: string; ft: number } | undefined : undefined);
/** Hẹn không qua quyết định chuyển lớp → việc của nó. Không có lớp (HV chưa từng có lớp) → không việc. */
function moTaHen(c: any, v: { chon: LuaChonSauThi; lopMoiId: number | null; tuan: string; tao: boolean | undefined; lt: ReturnType<typeof docLoTrinhMoi> | null; target: string | null; thiTiep: string | null; mon: string | null | undefined; soMt?: number | null; ghiChu: string | null; quayLai: boolean }): HenVao | null {
  const cuId = (c.lop_id ?? c.bc_class_id ?? lopCuoiCuaLoTrinh(c.id)) as number | null, lop = lopCua(v.lopMoiId ?? cuId), moi = v.chon === 'lo_trinh_moi';
  if (!lop) return null;
  const o = oHen(c, { chon: v.chon, route: v.lt?.route, routeTen: v.lt?.routeTen, lop: lop.code, ft: !!lop.ft, tuan: v.tuan, target: v.target, thiTiep: v.thiTiep, mon: moi ? v.lt?.monDangKy ?? null : v.mon !== undefined ? v.mon : c.mon_dang_ky ?? null, soMt: v.soMt, ghiChu: v.ghiChu });
  const chung = { lop: lop.id, tuan: v.tuan, o, tuLop: v.lopMoiId && v.lopMoiId !== cuId ? lopCua(cuId)?.code ?? null : null };
  /* N559: GV lớp cũ cũng biết HV sang lộ trình nào, lớp nào, tuần nào (HV Tạm dừng, Lưu trữ: hẹn không đi đường quyết định chuyển lớp). */
  const kq = moi && chung.tuLop ? chuKqGan(c) : null;
  if (moi) return { ...chung, loai: 'lo_trinh_moi', khoa: khoaHenBuocTiep(c.id), tao: docTaoViec('lo_trinh_moi', v.tao ?? (v.lopMoiId ? undefined : false)), quayLai: v.quayLai, ...(chung.tuLop ? { lopCu: cuId!, ...(kq ? { phu: [kq.dong] } : {}), gon: gonLtm(o, kq) } : {}) };
  /* HV ở Lưu trữ: Học tiếp cũng là quay lại học, chỉ báo tin (N539 ⑳), không giao việc. */
  return c.em_archived ? { ...chung, loai: 'quay_lai', khoa: khoaHenQuayLai(c.student_id), tao: false } : { ...chung, loai: 'hoc_tiep', khoa: c.id, tao: v.tao === true };
}
/** Các ô của lựa chọn đã lưu (`vao`), hẹn đi đường quyết định chuyển lớp: so hai lần lưu để ghi tin Cập nhật. */
function oCuaVao(c: any, vao: ChonBuocTiepVao | undefined, tuan: string, daMo = false): OHen[] {
  const v = vao ?? {}, lop = lopCua(Number(v.lopMoiId) || c.lop_id), moi = v.chon === 'lo_trinh_moi';
  return oHen(c, { daMo, chon: String(v.chon), route: v.route as string | undefined, routeTen: v.routeTen as string | null | undefined, lop: lop?.code ?? null, ft: !!lop?.ft, tuan, target: v.boTarget ? null : v.mucTieu != null ? String(v.mucTieu) : tgChu(c),
    thiTiep: typeof v.thiTiep === 'string' ? v.thiTiep : null, mon: v.monDangKy !== undefined ? luuMon(v.monDangKy as MonVao) : moi ? null : c.mon_dang_ky ?? null, soMt: Number(v.soMt) || null, ghiChu: (v.ghiChu as string | undefined) ?? null });
}
/** Tin: "LT2 (trước: LT1), Target 7, KQ 6.0". */
export const gonLtm = (o: readonly OHen[], kq: ReturnType<typeof chuKqGan>): string => { const cua = (n: string) => o.find((x) => x[0] === n)?.[1]; return [cua('Lộ trình mới'), cua('Target') ? `Target ${cua('Target')}` : null, kq?.gon].filter(Boolean).join(', '); };
/** N559: thông tin của lựa chọn Lộ trình mới sang lớp khác (lộ trình vừa thi `cycleId`, vào lớp từ `tuan`): dòng mô tả việc, chữ gọn cho tin, tên lộ trình. */
export function thongTinLoTrinhMoi(cycleId: number, tuan: string, v: { tuLop: string; daMo: boolean }): { dong: string[]; gon: string; lt: string } {
  const c = docLoTrinh(cycleId), o = oCuaVao(c, (JSON.parse(c.buoc_tiep_json ?? '{}') as GhiBuocTiep).vao, tuan, v.daMo), kq = chuKqGan(c);
  const dong = o.map(([n, x]) => `- ${n}: ${n === 'Lớp' ? `${v.tuLop} → ${x}` : x}`), i = dong.findIndex((d) => d.startsWith('- Target: '));
  if (kq) dong.splice(i < 0 ? dong.length : i + 1, 0, kq.dong);
  return { dong, gon: gonLtm(o, kq), lt: o.find((x) => x[0] === 'Lộ trình mới')?.[1] ?? '' };
}
/** Nhật ký Bước tiếp cuối, khi đó là lần bỏ chọn: lúc bỏ, lựa chọn vừa bỏ (`thamSo`), việc của hẹn vừa huỷ — chọn lại đúng hẹn đó ("Hoàn tác" sau Huỷ hẹn) thì việc cũ mở lại. */
const lanBoCuoi = (cycleId: number): { luc: string; thamSo: string | null; viecHen: ViecHen | null } | null => {
  const r = db().prepare(`SELECT created_at AS luc, json_extract(after_json, '$._boThamSo') AS thamSo, json_extract(after_json, '$._viecHen') AS v FROM audit_logs
    WHERE entity_type = 'learning_cycle' AND entity_id = ? AND action = 'cycle.buoc_tiep' ORDER BY id DESC LIMIT 1`).get(cycleId) as { luc: string; thamSo: string | null; v: string | null } | undefined;
  return r ? { luc: r.luc, thamSo: r.thamSo, viecHen: r.v ? JSON.parse(r.v) : null } : null;
};
/** N257: TVV của HV + GVCN lớp học tiếp. */
const nhanHocTiep = (sid: number, lop: number | null, /** N569: Admin chi nhánh của lớp này cũng có tin. */ lopAdmin: number | null = null): { ten: string; nhan: number[] } => {
  const s = db().prepare('SELECT full_name AS ten, consultant_user_id AS u, (SELECT branch_id FROM classes WHERE id = ?2) AS cn FROM students WHERE id = ?1').get(sid, lopAdmin) as { ten: string; u: number | null; cn: number | null };
  return { ten: s.ten, nhan: [s.u, ...gvcnCua(lop), ...adminO(s.cn)].filter((u): u is number => !!u) };
};

const tinHocTiep = (cycleId: number) => db().prepare('SELECT * FROM notifications WHERE dedup_key >= ? AND dedup_key < ?').all(`hoc_tiep:${cycleId}:`, `hoc_tiep:${cycleId};`) as Record<string, unknown>[];
/** Đã đọc tin đó và vẫn là người nhận của hẹn mới. */
const nguoiConHocTiep = (cycleId: number, nhan: readonly number[]): number[] => (tinHocTiep(cycleId) as { user_id: number; read_at: string | null }[]).filter((x) => x.read_at && nhan.includes(x.user_id)).map((x) => x.user_id);
const tinN257 = (cycleId: number, sid: number, us: readonly number[], chu: { title: string; body: string | null }, khoa: string) => us.map((userId) => ({ nhom: 'biet' as const, userId, kind: 'hoc_tiep', ...chu, entityType: 'student', entityId: sid,
  dedupKey: `hoc_tiep:${cycleId}:${khoa}`, duong: duongHoSoHocVien(sid, { buocTiep: cycleId }) }));
const chuHocTiep = (ten: string, lop: string | null | undefined, hen: string | null) => ({ title: `Học tiếp · ${ten}${lop ? ` · ${lop}` : ''}`, body: hen ? `Bắt đầu ${tuanLich(hen, demoToday())}` : null });
/**
 * Đợt 63a: hẹn Học tiếp đổi lớp, đổi tuần qua quyết định chuyển lớp → tin "Học tiếp" (N257) đã gửi theo hẹn mới: chưa đọc thì sửa chữ; ai không còn là người nhận (GVCN lớp cũ) thì gỡ,
 * đã đọc thì có tin huỷ, trừ người đã có tin khác về HV này trong chính lần lưu (từ `luc`); người nhận mới (GVCN lớp mới) có tin như lần chọn đầu.
 */
function doiTinHocTiep(p: Principal, cycleId: number, sid: number, s: { ten: string; nhan: number[] }, chu: { title: string; body: string | null }, luc: string): void {
  const conn = db(), tin = tinHocTiep(cycleId) as { id: number; user_id: number; read_at: string | null }[], cu = tin.filter((x) => !s.nhan.includes(x.user_id));
  conn.prepare(`UPDATE notifications SET title = ?, body = ? WHERE id IN (${DS_JSON})`).run(chu.title, chu.body, JSON.stringify(tin.filter((x) => !x.read_at && !cu.includes(x)).map((x) => x.id)));
  conn.prepare(`DELETE FROM notifications WHERE id IN (${DS_JSON})`).run(JSON.stringify(cu.filter((x) => !x.read_at).map((x) => x.id)));
  const biet = [...new Set(cu.filter((x) => x.read_at && x.user_id !== p.userId).map((x) => x.user_id))], nay = nowIso();
  notifyLo(tinN257(cycleId, sid, [...new Set(s.nhan)].filter((u) => u !== p.userId && !tin.some((x) => x.user_id === u)), chu, nay));
  if (!biet.length) return;
  const coTin = new Set((conn.prepare(`SELECT DISTINCT user_id AS u FROM notifications WHERE ${TIN_TU} AND user_id IN (${DS_JSON}) AND (instr(title, ?) OR instr(COALESCE(body, ''), ?))`).all(luc, JSON.stringify(biet), s.ten, s.ten) as { u: number }[]).map((r) => r.u));
  notifyLo(biet.filter((u) => !coTin.has(u)).map((userId) => ({ nhom: 'biet', userId, kind: 'giao_viec', title: `Đã huỷ hẹn · Học tiếp · ${s.ten}`, body: null, entityType: 'student', entityId: sid, dedupKey: `hen-huy:hoc_tiep:${cycleId}:${nay}`, duong: duongHoSoHocVien(sid) })));
}
/** Hoàn tác lần đổi trên: tin về như trước (`cu`), tin huỷ gỡ; ai đã đọc tin huỷ thì tin cũ hiện lại là chưa đọc. */
function traTinHocTiep(cycleId: number, cu: readonly Record<string, unknown>[]): void {
  const conn = db(), nay = new Map(tinHocTiep(cycleId).map((x) => [`${x.user_id}|${x.dedup_key}`, x])), huy = [`hen-huy:hoc_tiep:${cycleId}:`, `hen-huy:hoc_tiep:${cycleId};`];
  const docHuy = new Set((conn.prepare('SELECT user_id AS u FROM notifications WHERE dedup_key >= ? AND dedup_key < ? AND read_at IS NOT NULL').all(...huy) as { u: number }[]).map((r) => r.u));
  conn.prepare('DELETE FROM notifications WHERE dedup_key >= ? AND dedup_key < ? AND read_at IS NULL').run(...huy);
  for (const t of cu) {
    const k = `${t.user_id}|${t.dedup_key}`, x = nay.get(k), dong = docHuy.has(t.user_id as number) ? { ...t, read_at: null } : t;
    nay.delete(k);
    if (!x) themLaiTin(dong);
    else if (x.title !== t.title || x.body !== t.body || dong !== t) conn.prepare('UPDATE notifications SET title = ?, body = ?, read_at = ? WHERE id = ?').run(t.title, t.body, dong.read_at, x.id);
  }
  conn.prepare(`DELETE FROM notifications WHERE id IN (${DS_JSON})`).run(JSON.stringify([...nay.values()].map((x) => x.id)));   // tin gửi vì lần đổi vừa lùi
}

/** Hai lần chọn gửi cùng tham số. Target "7" và "7.0" là một: ô điền lại từ lựa chọn đã lưu hiện "7.0". */
const cungThamSo = (a: string | undefined, b: string): boolean => {
  const chuan = (s: string) => { const x = JSON.parse(s); if (x[2] != null) { const g = docTarget(x[2]); x[2] = ghepMucTieu(g.target, g.kck); } return JSON.stringify(x); };
  return a === b || (!!a && chuan(a) === chuan(b));
};
const dongDung = (viec: string, tu: string, lyDo: string | null) => [`- ${viec} từ ${ngayNgan(tu)}`, ...(lyDo ? [`- Lý do: ${lyDo}`] : [])];
const ttEm = (id: number): any => db().prepare('SELECT status, archived_at FROM students WHERE id = ?').get(id);
/** POST /cycles/:id/buoc-tiep — chọn (hoặc đổi) bước tiếp. Một giao dịch: hoàn tác lựa chọn cũ → làm cái mới → ghi lựa chọn + mốc Hành trình + nhật ký. */
export function chonBuocTiep(p: Principal, cycleId: number, input: ChonBuocTiepVao, o: { truoc?: TruocDoi | null; kq?: string; hoanTac?: boolean; batDauTuan?: string; tin?: TruocDoi['tin'] } = {}) {
  const c0 = docLoTrinh(cycleId);
  if (!c0) throw notFound('Không tìm thấy lộ trình');
  if (!chonDuoc(p, c0)) throw forbidden(CHI_QL);
  const q = nguoiLam(p, c0), lopCn = gvcnCuaLoTrinh(p, c0);
  const chon = input.chon as LuaChonSauThi;
  if (![...LUA_CHON_SAU_THI, ...LUA_CHON_SAU_THI_CU].includes(chon)) throw badRequest('Bước tiếp không hợp lệ.');
  if (!coMuc(c0) || lanThiMoi(c0) || !(c0.co_kq || dongHocTiep(c0))) throw badRequest('Lộ trình chưa có kết quả thi thật — nhập kết quả (hoặc Không thi) trước khi chọn bước tiếp.');
  const lopMoiId = input.lopMoiId ? Number(input.lopMoiId) : null;
  /* OV-12a: TVV chỉ xếp sang lớp thuộc chi nhánh của mình (quyền tạm `nguoiLam` theo chi nhánh TVV); QL giữ luật cũ (Q3: không đòi quyền lớp mới). */
  if (lopMoiId && q !== p && !can(q, PERMISSIONS.CLASS_EDIT, { classId: lopMoiId })) throw forbidden('Lớp chuyển đến nằm ngoài chi nhánh của bạn.');
  const conn = db();
  const homNay = demoToday();
  /* N254 (chủ SP 16/12): Học tiếp cũng có "Bắt đầu" Ngay bây giờ / Thứ Hai tuần … như Lộ trình mới — hẹn = chưa đổi gì, tới tuần đó `batDauHenDenHan` áp Học tiếp. */
  const batDau = (chon !== 'lo_trinh_moi' && chon !== 'hoc_tiep') || input.batDau === undefined || input.batDau === null || input.batDau === '' || input.batDau === 'ngay' ? homNay : String(input.batDau);
  if (!tuanHopLe(batDau, homNay)) throw badRequest(LOI_TUAN_BAT_DAU);
  const hen = batDau !== homNay ? batDau : null;
  /* Target (Sửa) kiểm TRƯỚC khi ghi — cùng luật `docTarget` của hocLai / lệnh: sai → 400 ngay, không để lượt hẹn / lệnh mang Target hỏng. */
  const mucTieu = input.mucTieu === undefined || input.mucTieu === null || input.mucTieu === '' ? null : input.mucTieu;
  const tg = mucTieu === null ? null : docTarget(mucTieu);
  if (tg?.kck && !o.hoanTac) chanThemKck(p, c0.student_id, true, c0.khong_cam_ket || tachKck((JSON.parse(c0.buoc_tiep_json ?? '{}') as GhiBuocTiep).vao?.mucTieu).kck);   // Đợt 52
  const tgLenh = tg ? ghepMucTieu(tg.target, tg.kck) : null;
  const ghiChu = chuTuDo(input.ghiChu, 'Ghi chú', TRAN_CHU_DAI);
  /* P7 (N12): Lộ trình mới — lộ trình + lớp đích hợp loại, kiểm TRƯỚC khi ghi (cùng hàm panel xem trước). Hộp "Tạm dừng / Kết thúc học": ngày + lý do. */
  const lt = chon === 'lo_trinh_moi' ? docLoTrinhMoi(c0, input, lopMoiId, false, o.hoanTac) : null;
  const taoViec = input.taoViec == null ? undefined : docTaoViec('lo_trinh_moi', input.taoViec);
  const lyDoDung = chon === 'tam_dung' || chon === 'ket_thuc' ? chuTuDo(input.lyDo, 'Lý do', 2000) : null;
  const ngayDung = chon === 'tam_dung' || chon === 'ket_thuc' ? docNgayDung(input.date, homNay) : homNay;
  /* N126 ⑫: Học tiếp / Lộ trình mới — "Thi tiếp" (ngày HOẶC tháng) + kỹ năng học (Học tiếp; Lộ trình mới đã có ô Môn học). Kiểm TRƯỚC khi ghi. */
  const thiTiep = chon === 'hoc_tiep' || chon === 'lo_trinh_moi' ? docThiTiep(input.thiTiep, homNay) : null;
  const monHocTiep = chon === 'hoc_tiep' && input.monDangKy !== undefined ? luuMon(input.monDangKy as MonVao) : undefined;
  /* N254 + N239: Số lượng MT của Học tiếp (cùng lộ trình) — cùng luật 1–20; không gửi = giữ. */
  const soMtHocTiep = chon === 'hoc_tiep' ? docSoMtHocTiep(input.soMt) : undefined;
  /* Ghi chú vào khoá chỉ khi có — lựa chọn cũ (không ghi chú) gửi lại vẫn là "không làm lại gì". */
  const thamSo = JSON.stringify([lopMoiId, hen, mucTieu === null ? null : String(mucTieu), ...(ghiChu ? [ghiChu] : []), ...(lt ? [lt.route, lt.routeTen, lt.boTarget, ...(lt.monDangKy ? [lt.monDangKy] : []), ...(lt.soMt ? [`soMt:${lt.soMt}`] : [])] : []),
    ...(chon === 'tam_dung' || chon === 'ket_thuc' ? [`dung:${ngayDung}:${lyDoDung ?? ''}`] : []),   // N251: sửa ngày / lý do tại chỗ không bị coi là bấm đúp
    ...(thiTiep ? [`thi:${thiTiep}`] : []), ...(monHocTiep !== undefined ? [`mon:${monHocTiep}`] : []), ...(taoViec === false ? ['khongViec'] : []), ...(taoViec && !lopMoiId && chon !== 'lo_trinh_moi' ? ['viec'] : []),
    ...(soMtHocTiep !== undefined ? [`soMt:${soMtHocTiep}`] : [])]);
  docKhiMo([...docChoXem(p, cycleId, c0.student_id), ...docChoTrangThai(c0.student_id), () => lanBoCuoi(cycleId)]);
  return tx(() => {
    /* Đọc lại TRONG giao dịch: hai người bấm cùng lúc thì người sau hoàn tác đúng lựa chọn người trước vừa ghi. */
    const cu = docLoTrinh(cycleId);
    /* N254 (bấm thử): sửa một ô của lựa chọn đang lưu — người khác vừa đổi sang lựa chọn khác thì không lật lại lặng lẽ. */
    const nhom = (x: string | null) => (x === 'tam_dung' || x === 'ket_thuc' ? 'dung' : x === 'hoc_lai' ? 'lo_trinh_moi' : x);   // cùng nhóm panel (`daLuuK`): Kết thúc ↔ Tạm dừng là sửa ô
    if (input.sua === true && nhom(cu.buoc_tiep) !== nhom(chon)) throw conflict('Bước tiếp vừa được người khác đổi, tải lại để xem.');
    if (!coQuyenBuocTiep(p, c0.student_id)) ghiNguoiLam(p, 'buoc_tiep', cycleId);   // rà #2280 P1-A: người được giao đã làm → giữ quyền Hoàn tác
    /* Lưu lại ĐÚNG lựa chọn đang có (bấm đúp, gửi lại, Đổi mà không sửa gì) → không làm lại gì. `khongDoi`: lần lưu này không có gì để Hoàn tác, gỡ là gỡ mất lựa chọn đang có. */
    if (cu.buoc_tiep === chon && cungThamSo((JSON.parse(cu.buoc_tiep_json ?? '{}') as GhiBuocTiep).thamSo, thamSo)) return { ...trangThaiBuocTiep(p, cycleId)!, khongDoi: true };
    /* SUA-LUU-TRU (Đổi): nhớ đầu vào đã kiểm của lần này + lựa chọn trước (Hoàn tác về đúng nó). Lựa chọn ghi trước PR không có `vao` → Hoàn tác về chờ chọn như cũ. */
    const gCu = JSON.parse(cu.buoc_tiep_json ?? '{}') as GhiBuocTiep;
    const vao: ChonBuocTiepVao = {
      chon, ...(lopMoiId ? { lopMoiId } : {}), ...(hen ? { batDau: hen } : {}), ...(mucTieu !== null ? { mucTieu } : {}), ...(ghiChu ? { ghiChu } : {}),
      ...(lt ? { route: lt.route, routeTen: lt.routeTen, boTarget: lt.boTarget, monDangKy: lt.monDangKy ? JSON.parse(lt.monDangKy) : null, ...(lt.soMt ? { soMt: lt.soMt } : {}) } : {}),
      ...(chon === 'tam_dung' || chon === 'ket_thuc' ? { date: ngayDung, ...(lyDoDung ? { lyDo: lyDoDung } : {}) } : {}),
      ...(input.thangThi ? { thangThi: input.thangThi } : {}), ...(input.moLaiLop === true ? { moLaiLop: true } : {}),
      ...(thiTiep ? { thiTiep } : {}), ...(monHocTiep !== undefined ? { monDangKy: monHocTiep ? JSON.parse(monHocTiep) : null } : {}),
      ...(taoViec !== undefined ? { taoViec } : {}), ...(soMtHocTiep !== undefined ? { soMt: soMtHocTiep } : {}),
    };
    /* Tạm dừng → Lộ trình mới (Quay lại học) đã có đường lùi riêng (`tuTamDung`: hoàn tác = Tạm dừng lại) — không nhớ thêm. */
    const quayLaiTuTamDung = cu.buoc_tiep === 'tam_dung' && chon === 'lo_trinh_moi';
    /* HOTFIX-MO-KHOA: lựa chọn Kết thúc / Tạm dừng ghi trước #1172 (không `vao`) — Hoàn tác sau Đổi vẫn về đúng nó. */
    const vaoCu = gCu.vao ?? (cu.buoc_tiep === 'ket_thuc' || cu.buoc_tiep === 'tam_dung' ? { chon: cu.buoc_tiep } : null);
    const quaLenhCua = (x: any) => !!lopMoiId && lopMoiId !== x.lop_id && x.ghi_danh === 'active' && x.em_status === 'active' && (chon === 'lo_trinh_moi' || (chon === 'hoc_tiep' && !!hen));
    /* Đợt 63a: hẹn Học tiếp đổi lớp / tuần mà lựa chọn cũ hoặc mới đi đường quyết định chuyển lớp. */
    const doiHocTiep = chon === 'hoc_tiep' && cu.buoc_tiep === 'hoc_tiep' && !!cu.buoc_tiep_hen && (!!gCu.lenhId || quaLenhCua(cu)) && ((Number(gCu.vao?.lopMoiId) || null) !== lopMoiId || cu.buoc_tiep_hen !== hen);
    if (o.hoanTac && o.tin && chon === 'hoc_tiep') traTinHocTiep(cycleId, o.tin);
    const truoc: TruocDoi | null = o.truoc !== undefined ? o.truoc : cu.buoc_tiep && vaoCu && !quayLaiTuTamDung ? { vao: vaoCu, kq: gCu.kq, truoc: gCu.truoc ?? null, ...(gCu.batDauTuan ? { batDauTuan: gCu.batDauTuan } : {}), ...(cu.buoc_tiep === 'ket_thuc' && chon !== 'ket_thuc' ? { tin: tinKetThuc(cu.student_id) } : doiHocTiep ? { tin: tinHocTiep(cycleId) } : {}) } : null;
    /* Chọn lại lúc chỉ còn nhờ cửa sổ của lần chọn trước thì giữ mốc cũ, không tự gia hạn. */
    const ghi: GhiBuocTiep = { thamSo, kq: o.kq ?? dauKq(kemKqHocTiep(cu)), vao, ...(lopCn ? { gvcn: { luc: nowIso(), lop: lopCn } } : gvcnVuaChon(p, c0) ? { gvcn: gvcnVuaChon(p, c0)! } : {}), ...(cu.em_archived ? { tuLuuTru: nowIso() } : {}), ...(truoc ? { truoc } : {}), ...(ghiChu ? { ghiChu } : {}), ...(lt ? { loTrinhMoi: { route: lt.route, routeTen: lt.routeTen, boTarget: lt.boTarget, monDangKy: lt.monDangKy, soMt: lt.soMt, cuoiId: cycleId } } : {}) };
    /* K5: sửa / lưu lại Học tiếp đã áp mà không gõ lịch khác (hoặc Hoàn tác một lần sửa), trong khi lịch thi đã có người đổi → giữ lịch đang có. Đọc TRƯỚC `hoanTac`. */
    const giuLich = chon === 'hoc_tiep' && !hen && cu.buoc_tiep === 'hoc_tiep' && gCu.hocTiep && (o.hoanTac || thiTiep === (gCu.vao?.thiTiep ?? null)) && lichThiDaDoi(cu, gCu.lichThiDat)
      ? { co: cu, dat: gCu.lichThiDat } : null;
    /* Đợt 40c-2: sửa một ô (hoặc Hoàn tác lần sửa) của lựa chọn đang có việc → việc, tin để nguyên, không dừng rồi giao lại. */
    const giuViec = (input.sua === true || !!o.hoanTac) && cu.buoc_tiep === chon && taoViec === true && !!gCu.viecLuc && !hen && !(lopMoiId && lopMoiId !== cu.lop_id);
    const tinCu = giuViec && chon === 'ket_thuc' ? tinKetThuc(cu.student_id) : null;
    /* N543: lựa chọn cũ và mới cùng đi đường quyết định chuyển lớp → lưu đè quyết định đang chờ (việc của nó đổi theo), không huỷ rồi ra lại. */
    const giuLenh = quaLenhCua(cu) && !!gCu.lenhId && !!cu.buoc_tiep_hen && (conn.prepare('SELECT trang_thai FROM lenh_chuyen_lop WHERE id = ?').get(gCu.lenhId) as any)?.trang_thai === 'cho';
    /* Đợt 63a: chọn lại đúng lựa chọn mình vừa bỏ (Hoàn tác sau Huỷ hẹn) → rút tin "đã bỏ chọn bước tiếp" chưa đọc của lần bỏ đó. */
    const boCuoi = lanBoCuoi(cycleId);
    if (boCuoi?.thamSo === thamSo) thuSuaXong(docViec('buoc_tiep', cycleId), p, MUC_BO_CHON, boCuoi.luc);
    const lucDau = nowIso(), henCu = hen && cu.buoc_tiep === chon ? gCu.henCu : undefined;   // đã bắt đầu sớm, nay về lại hẹn
    if (hen) ghi.dat = (cu.buoc_tiep_hen ? gCu.dat ?? cu.buoc_tiep_boi : null) ?? p.userId;
    if (giuViec) ghi.viecLuc = gCu.viecLuc;
    /* N555: đang hẹn mà chọn Kết thúc học → ai sắp có tin Kết thúc học thì tin đó nói luôn hẹn đã bỏ. */
    const henBo = chon === 'ket_thuc' && cu.buoc_tiep_hen && cu.em_status !== 'finished' ? { chu: `${NHAN_SAU_THI[cu.buoc_tiep as LuaChonSauThi]}, ${tuanLich(cu.buoc_tiep_hen, homNay)}`, tu: lucDau } : null;
    if (gCu.giuKetThuc && chon === 'lo_trinh_moi') ghi.giuKetThuc = gCu.giuKetThuc;   // Đợt 40c-2: dời hẹn, bắt đầu sớm vẫn nhớ lần Kết thúc trước hẹn, lùi hết thì HV về đang học
    /* OV-13m: em Tạm dừng sau thi → Lộ trình mới = Quay lại học (hạn tính lại từ hôm nay), không gỡ Tạm dừng; hoàn tác thì Tạm dừng lại. */
    if (quayLaiTuTamDung) {
      if (cu.em_status === 'inactive') setStudentStatus(q, cu.student_id, 'active', homNay, 'Quay lại học', null, { lopKetThucDuoc: true, buocTiep: true });   // P7 (E2): lớp giữ đã kết thúc → mở lại ở dưới
      ghi.tuTamDung = true;
      ghi.tamDungNgay = cu.em_archived ?? null;
      ghi.tamDungCu = { json: cu.buoc_tiep_json ?? null, luc: cu.buoc_tiep_luc ?? null, boi: cu.buoc_tiep_boi ?? null };
    } else if (cu.buoc_tiep === 'ket_thuc' && chon === 'lo_trinh_moi' && hen && !lopMoiId && (!o.hoanTac || gCu.voKetThuc)) {   // N555: Hoàn tác Kết thúc học về hẹn đặt lúc đang học → gỡ Kết thúc học như thường
      /* HOTFIX-MO-KHOA: Kết thúc học → Hẹn bắt đầu (Giữ lớp; lớp khác vẫn qua lệnh Chuyển lớp): em ở nguyên Lưu trữ tới tuần hẹn (không mở lại lớp / lộ trình cũ cả tuần); tới hẹn `batDauHenDenHan` Học lại.
         Nhớ cờ của lần Kết thúc — Hoàn tác về "Kết thúc học" giữ được đường về đang học. */
      ghi.giuKetThuc = { ketThucHoc: !!gCu.ketThucHoc || !!gCu.giuKetThuc?.ketThucHoc, luuTru: !!gCu.luuTru || !!gCu.giuKetThuc?.luuTru, ...(gCu.viecLuc ? { viecLuc: gCu.viecLuc } : {}) };
    } else if (cu.buoc_tiep) {
      /* HOTFIX-MO-KHOA (chủ SP 07/11, không chặn cứng): hoàn tác chính xác trong savepoint; vướng (409 / 400) → cuộn lại phần đó, đi THẲNG từ trạng thái hiện tại. */
      const go = () => hoanTac(q, cu, giuViec, giuLenh);
      try { tx(() => (henCu ? trongTraHen(henCu, go) : go())); } catch (e) {
        if (!(e instanceof HttpError && (e.status === 409 || e.status === 400))) throw e;
        if (input.sua === true) throw conflict(KHONG_SUA_TAI_CHO);   // N251: sửa tại chỗ — không đi thẳng
        ghi.diThang = true;
      }
    }
    const c = docLoTrinh(cycleId);
    /* Rà PTA #2939 ⑤: Đổi một lựa chọn chọn từ Lưu trữ — gỡ xong em lại ở Lưu trữ → lần này cũng chọn từ Lưu trữ (mốc mới, không chép cờ cũ). */
    if (c.em_archived && !ghi.tuLuuTru) ghi.tuLuuTru = nowIso();
    /* Đã có lựa chọn: lộ trình sau là của nó (Lộ trình mới đã có dữ liệu, hoàn tác không gỡ được) — Đổi không chặn. */
    const coLtSau = c.seq !== c.seq_cuoi;
    if (coLtSau && !cu.buoc_tiep) throw badRequest('HV đã có lộ trình sau lộ trình này — bước tiếp chọn ở lộ trình mới nhất.');
    /* N543: việc, tin của hẹn theo lần lưu này. Bắt đầu sớm một hẹn đã sinh việc: việc giữ, đổi theo ngày mới, phần thi hành dưới không sinh lại. */
    const quaLenh = quaLenhCua(c), viecCu = gCu.viecHen ?? (henCu ? traKhoaHen(henCu) : null), som = !hen && !!viecCu && cu.buoc_tiep === chon && !quaLenh && viecCu.tt === c.em_status;
    const taHen = () => moTaHen(c, { chon, lopMoiId, tuan: batDau, tao: taoViec, lt, target: lt?.boTarget ? null : mucTieu !== null ? String(mucTieu) : tgChu(c), thiTiep, mon: monHocTiep, soMt: soMtHocTiep ?? lt?.soMt, ghiChu, quayLai: !!(ghi.tuLuuTru || ghi.tuTamDung) });
    if ((hen || som) && !quaLenh) docTruocGhi([taHen]);
    const vaoHen = (hen || som) && !quaLenh ? taHen() : null;
    const docHt = doiHocTiep ? nguoiConHocTiep(cycleId, nhanHocTiep(c.student_id, lopMoiId ?? c.lop_id ?? null).nhan) : [];
    const biet = quaLenh && viecCu ? aiBietHen(viecCu) : [], roiLenh = vaoHen && !viecCu && gCu.lenhId && cu.buoc_tiep_hen ? gCu.lenhId : null;
    const viecHen = dongBoViecHen(p, c.student_id, viecCu ?? (vaoHen ? boCuoi?.viecHen : null), vaoHen, { chu: hen ? 'Đổi bước tiếp' : 'Huỷ hẹn', tru: vaoHen && chon === 'hoc_tiep' && cu.buoc_tiep !== 'hoc_tiep' ? nhanHocTiep(c.student_id, lopMoiId ?? c.lop_id ?? null).nhan : [], im: quaLenh, chup: !o.hoanTac, ...(roiLenh ? { dat: ghi.dat } : {}) });
    if (roiLenh && viecHen) baoRoiLenh(p, c.student_id, roiLenh, lucDau, { o: oCuaVao(c, gCu.vao, cu.buoc_tiep_hen) }, viecHen, docHt);
    if (viecHen && hen && !quaLenh) ghi.viecHen = viecHen;
    const denHen = nowIso();
    const chay = <T>(fn: () => T, khoaMoi?: () => number | null): T => (som && viecHen ? thiHanhHen(viecHen, c.student_id, p.userId, fn, khoaMoi) : fn());
    const lucLenh = nowIso();
    /* Ghi lựa chọn TRƯỚC khi làm: "Ngay bây giờ" ở lớp khác chuyển ngay trong cùng giao dịch, `apDungMotDong` đọc lựa chọn này để đóng lộ trình đã xong, mở lộ trình mới. */
    conn.prepare('UPDATE learning_cycles SET buoc_tiep = ?, buoc_tiep_luc = ?, buoc_tiep_boi = ?, buoc_tiep_hen = ?, buoc_tiep_json = ? WHERE id = ?').run(chon, homNay, p.userId, hen, JSON.stringify(ghi), cycleId);
    if (chon === 'ket_thuc') {
      if (c.em_status !== 'finished') {
        /* Đợt 40c-2: "Giao việc" = Trao đổi với PH + Gỡ lịch MT (như Kết thúc học giữa chừng, N177). Lớp lấy TRƯỚC khi ghi danh đóng; người nhận việc không nhận thêm tin Kết thúc học. */
        const giao = taoViec === true && !giuViec && !c.em_archived && c.lop_id ? conn.prepare('SELECT full_name AS ten, consultant_user_id AS tvv FROM students WHERE id = ?').get(c.student_id) as { ten: string; tvv: number | null } : null;
        const luc = nowIso();
        gomKetThucHoc(p.userId, () => {
          setStudentStatus(q, c.student_id, 'finished', ngayDung, lyDoDung ?? 'Kết thúc sau thi', undefined, { buocTiep: true, viecLuc: ghi.viecLuc, hen: henBo ? { ...henBo, den: denHen } : undefined });
          const nhan = giao ? tuyenLe(p, 'dung_hoc', { khoa: c.student_id, lop: c.lop_id, hv: [{ id: c.student_id, ten: giao.ten }], tao: true, tvv: giao.tvv, dong: dongDung('Kết thúc học', ngayDung, lyDoDung) }) : [];
          boChuongKetThuc(nhan);
          if (nhan.length) ghi.viecLuc = luc;
        });
        ghi.ketThucHoc = true;
      }
      else if (gCu.giuKetThuc?.ketThucHoc) { ghi.ketThucHoc = true; ghi.voKetThuc = true; if (gCu.giuKetThuc.viecLuc) ghi.viecLuc = gCu.giuKetThuc.viecLuc; }   // về từ Hẹn đã giữ nguyên Kết thúc (trên)
      if (!(conn.prepare('SELECT archived_at FROM students WHERE id = ?').get(c.student_id) as any).archived_at) { archiveStudent(q, c.student_id); ghi.luuTru = true; }
      else if (gCu.giuKetThuc?.luuTru) ghi.luuTru = true;
      if (o.tin ?? tinCu) traTinKetThuc(c.student_id, (o.tin ?? tinCu)!);   // Hoàn tác về "Kết thúc học": tin như cũ, không báo lại
    } else if (chon === 'tam_dung') {
      if (c.status === 'active') {
        conn.prepare(`UPDATE learning_cycles SET status = 'completed', ended_at = ? WHERE id = ?`).run(ngayDung, cycleId);
        ghiBanChup(conn, [cycleId], { lyDo: 'tam_dung', ngay: ngayDung });
        ghi.dongLoTrinh = true;
      }
      if (c.em_status === 'active') {
        const giao = taoViec === true && !giuViec && !c.em_archived && !!c.lop_id, luc = nowIso();
        setStudentStatus(q, c.student_id, 'inactive', ngayDung, lyDoDung ?? 'Tạm dừng sau thi', undefined, { buocTiep: true, viecLuc: ghi.viecLuc }); ghi.tamDung = true;
        if (!giuViec && tuyenLeHv(p, 'tam_dung', c.student_id, c.student_id, dongDung('Tạm dừng', ngayDung, lyDoDung), giao).length) ghi.viecLuc = luc;   // N539 ⑳: không giao việc vẫn báo
      }
      else if (c.em_status === 'finished') { ketThucSangTamDung(q, c.student_id, ngayDung, lyDoDung ?? 'Tạm dừng sau thi', { buocTiep: true }); ghi.ketThucSangTd = true; }   // HOTFIX-MO-KHOA: Kết thúc → Tạm dừng thẳng · N224: Hoàn tác về Kết thúc
    } else if ((chon === 'lo_trinh_moi' || quaLenh) && lopMoiId && c.ghi_danh === 'active' && (conn.prepare('SELECT status FROM students WHERE id = ?').get(c.student_id) as any).status === 'active') {
      /* Lớp khác, em đang học: đúng đường Chuyển lớp (OV-13l) — cùng luật lớp đích, phiếu bàn giao, hạn ≥ 7 ngày; "Ngay bây giờ" = chuyển ngay. */
      const r = raLenh(q, {
        lopNguonId: c.lop_id, boiCanh: 'giua-khoa', tuanChung: null,
        /* N126 ⑫: "Thi tiếp" đi theo lệnh (`ngay_thi`) → lịch thi lộ trình mới khi thi hành. */
        dongs: [{ studentId: c.student_id, huong: 'chuyen_lop', toClassId: lopMoiId, tuan: batDau, lyDo: chon === 'hoc_tiep' ? 'Học tiếp sau thi' : LY_DO_MOI,
          /* Học tiếp hẹn: lệnh chỉ chuyển lớp (FT → FT giữ lộ trình); Target, Thi tiếp áp khi hẹn chạy, sau lệnh. */
          mucTieu: chon === 'hoc_tiep' ? null : tgLenh, ...(thiTiep && chon !== 'hoc_tiep' ? { ngayThi: thiTiep } : {}), ...(taoViec === false ? { banGiao: false } : giuLenh ? { banGiao: true } : {}) }],
      });
      if (r.failed.length) throw badRequest(r.failed[0].message);
      ghi.lenhId = (conn.prepare('SELECT id FROM lenh_chuyen_lop WHERE student_id = ? ORDER BY id DESC LIMIT 1').get(c.student_id) as any).id;
      const { dongCaseLt, dongPhoiHop } = JSON.parse((conn.prepare('SELECT buoc_tiep_json AS j FROM learning_cycles WHERE id = ?').get(cycleId) as any).j ?? '{}') as GhiBuocTiep;
      if (dongCaseLt) Object.assign(ghi, { dongCaseLt, dongPhoiHop });   // `apDungMotDong` vừa ghi: `ghi` lưu đè cả cột ở dưới
      if (viecCu && viecHen?.huy) baoSangLenh(p, c.student_id, viecCu, biet, ghi.lenhId!, { o: oCuaVao(c, vao, batDau) }, lucDau);
      if (giuLenh && hen) gopTinLenh(p, c.student_id, ghi.lenhId!, lucLenh, [ghi.dat!, ...docHt], doiCua({ o: oCuaVao(c, gCu.vao, cu.buoc_tiep_hen) }, { o: oCuaVao(c, vao, hen) }));
    } else if (chon === 'lo_trinh_moi' && coLtSau && !hen && c.em_status === 'active') {
      /* Đi thẳng, em đang học lộ trình sau (của lựa chọn cũ): đã ở lộ trình mới — chỉ ghi lựa chọn; ngày thi + Số lượng MT (N239, cùng `updateCycle` như Sửa thông tin: tăng thì máy xếp thêm MT) áp vào lộ trình đó. */
      const vaoMoi = { ...(thiTiep ? { examDate: thiTiep } : {}), ...(lt?.soMt != null ? { soMt: lt.soMt } : {}) };
      if (Object.keys(vaoMoi).length) { const moi = loTrinhCuoiCua(c.student_id); if (moi) updateCycle(q, moi, vaoMoi); }
    } else if (chon === 'lo_trinh_moi' && hen) {
      /* Hẹn bắt đầu: chưa đổi gì — tới Thứ Hai đó `batDauHenDenHan` bắt đầu bằng đúng đường "Ngay bây giờ" (đọc `thiTiep`). */
      Object.assign(ghi, { lopMoiId, mucTieu, ...(thiTiep ? { thiTiep } : {}) });
    } else if (chon === 'hoc_tiep' && hen) {
      /* N254: Học tiếp hẹn tuần — chưa đổi gì (KQ, Case / PA, lớp giữ nguyên tới Thứ Hai đó); kiểm ngay điều kiện lúc áp để không hẹn một lựa chọn chắc hỏng. */
      if (!c.co_kq) throw badRequest('Lộ trình chưa có kết quả thi thật — nhập kết quả (hoặc Không thi) trước khi chọn bước tiếp.');
      if (!dangHocLoTrinh(c) && !hocTiepSauQuayLai(c)) throw badRequest(KHONG_HOC_TIEP);
      if (lopMoiId && lopMoiId !== c.lop_id && !(conn.prepare('SELECT is_fast_track FROM classes WHERE id = ?').get(lopMoiId) as any)?.is_fast_track) throw badRequest('Học tiếp: chọn lớp Fast Track (lộ trình giữ nguyên).');
    } else if (chon === 'hoc_tiep') {
      chay(() => apHocTiep(q, p, c, homNay, ghi, { tg, mucTieu, lopMoiId, thiTiep, monHocTiep, soMtHocTiep, taoViec, giuViec, giuLich }));
      if (som && viecHen?.loai === 'hoc_tiep' && viecHen.tao) ghi.viecLuc = viecHen.luc;
      /* N254 (bấm thử): sửa ô / lưu lại (Đợt 25b b15) / Hoàn tác về Học tiếp đã áp — giữ tuần đã bắt đầu, không nhảy sang tuần của ngày sửa. */
      const tuanCu = o.batDauTuan ?? (cu.buoc_tiep === 'hoc_tiep' ? gCu.batDauTuan : undefined);
      if (tuanCu) ghi.batDauTuan = tuanCu;
    } else if (chon === 'lo_trinh_moi' || chon === 'hoc_lai') {
      chay(() => batDauBangHocLai(q, c, { date: chon === 'lo_trinh_moi' ? homNay : typeof input.date === 'string' && input.date ? input.date : homNay, lopMoiId,
        mucTieu, moLaiLop: input.moLaiLop, lyDo: chon === 'lo_trinh_moi' ? undefined : input.lyDo, thangThi: input.thangThi, taoViec: taoViec ?? (lopMoiId ? undefined : false) }, ghi), () => loTrinhCuoiCua(c.student_id));
      if (thiTiep) { const moi = loTrinhCuoiCua(c.student_id); if (moi && moi !== c.id) updateCycle(q, moi, { examDate: thiTiep }); }
    }
    if (som && viecHen) ghi.henCu = { ...viecHen, ...(viecHen.loai === 'lo_trinh_moi' ? { khoaThat: loTrinhCuoiCua(c.student_id) ?? undefined } : {}) };
    const lopMoi = lopMoiId ? conn.prepare('SELECT code, route FROM classes WHERE id = ?').get(lopMoiId) as any : null;
    if (lopMoi) ghi.lopMoiCode = lopMoi.code;
    const lop = lopMoi?.code ?? null;
    if (chon !== 'hoc_tiep') datHuong(cycleId, chon, lt?.route ?? lopMoi?.route ?? null, ghi);   // P7: hướng theo lộ trình đã chọn (LT2 ở lớp LT1 vẫn "Lên LT2"); N51: lộ trình không đóng
    conn.prepare('UPDATE learning_cycles SET buoc_tiep_json = ? WHERE id = ?').run(JSON.stringify(ghi), cycleId);
    ghiHanhTrinh({
      studentId: c.student_id, cycleId, eventType: 'buoc_tiep', eventDate: homNay, title: o.hoanTac ? `Sau thi: hoàn tác — về ${NHAN_SAU_THI[chon]}` : `Sau thi: ${NHAN_SAU_THI[chon]}`,
      detail: [lop ? `lớp ${lop}` : null, hen ? `hẹn bắt đầu ${tuanLich(hen, homNay)}` : null, cu.buoc_tiep ? `đổi từ ${NHAN_SAU_THI[cu.buoc_tiep as LuaChonSauThi]}` : null, ghiChu]
        .filter(Boolean).join(' · ') || null,
      refTable: 'learning_cycles', refId: cycleId, createdBy: p.userId, dedupKey: `buoc_tiep:${cycleId}:${nowIso()}`,
    });
    /* OV-13j: nhật ký theo trường (Lịch sử sửa đọc `buoc_tiep` / `buoc_tiep_hen`). */
    ghiNhatKy({ actorUserId: p.userId, action: 'cycle.buoc_tiep', entityType: 'learning_cycle', entityId: cycleId,
      before: { buocTiep: cu.buoc_tiep ?? null, buocTiepHen: cu.buoc_tiep_hen ?? null }, after: { buocTiep: chon, buocTiepHen: hen, lopMoiId, ...ghi, ...(viecHen?.huy ? { _viecHen: viecHen } : {}) } });
    /* N257 (chủ SP 16/12): chọn Học tiếp (kể cả Head / QL làm thay) → TVV của HV + GVCN lớp học tiếp nhận chuông "để biết"; người bấm không nhận. Sửa ô / Hoàn tác không báo lại. */
    const nhanHt = () => nhanHocTiep(c.student_id, ghi.viecLuc || (ghi.viecHen?.tao && Object.keys(ghi.viecHen.han).length) ? null : lopMoiId ?? c.lop_id ?? null,
      hen || ghi.viecLuc || ghi.quayLaiTu || (lopMoiId && lopMoiId !== c.lop_id) ? null : c.lop_id);   /* N569: giữ lớp, làm ngay, không giao việc thì Admin có tin ở đây; đã giao việc "Nhận thông tin" cho GVCN: không báo thêm tin thứ hai */
    if (doiHocTiep && !(o.hoanTac && o.tin)) { const s = nhanHt(); doiTinHocTiep(p, cycleId, c.student_id, s, chuHocTiep(s.ten, lop ?? c.lop_code, hen), lucDau); }
    if (chon === 'hoc_tiep' && cu.buoc_tiep !== 'hoc_tiep' && !o.hoanTac) {
      const s = nhanHt();
      const nhan = new Set(s.nhan.filter((u) => u !== p.userId));
      notifyLo(tinN257(cycleId, c.student_id, [...nhan], chuHocTiep(s.ten, lop ?? c.lop_code, hen), hen ? nowIso() : homNay));
      const vc = ghi.viecLuc || ghi.viecHen?.tao ? docViecChinh('hoc_tiep', [cycleId]).get(cycleId) : undefined;
      if (vc) tinMoViecChinh([[vc.id, `hoc_tiep:${cycleId}:`, `hoc_tiep:${cycleId};`]]);   // N570 ③
      /* N539 ⑳: HV đang ở Lưu trữ thì đây cũng là quay lại học — báo nốt người chưa có tin trên. */
      if (ghi.quayLaiTu) tuyenLeHv(p, 'quay_lai', c.student_id, c.student_id, [], false, !hen && !!lopMoiId && lopMoiId !== c.lop_id, null, { tru: [...nhan] });
    }
    docTruocGhi([...docChoXem(p, cycleId, c.student_id), () => ttEm(c.student_id)]);
    daXetHen(c.student_id);
    const kq = trangThaiBuocTiep(p, cycleId, false);
    /* P7: "Tạm dừng / Kết thúc học" — câu báo theo trạng thái thật của em (cùng hàm hộp hồ sơ). */
    return chon === 'tam_dung' || chon === 'ket_thuc'
      ? { ...kq, thongBao: thongBaoTrangThai(ttEm(c.student_id)) } : kq;
  });
}

/**
 * R2 C6 (rà 24/11): HỌC TIẾP CÓ ĐỔI LỚP — chuyển ngay sang lớp khác (đường Chuyển lớp) nên `boChonBuocTiep` không gỡ được. Lần chọn chụp mọi dòng của em
 * như Chuyển lớp "Ngay hôm nay" (`dongDaoChuyenNgay` + lịch sử thi thật, lịch sử Target) → `dao`; Hoàn tác = em về lớp cũ, lựa chọn về "chờ chọn", y như trước.
 * Không đổi lớp → đường cũ (không chụp).
 * VH3 (rà workflow #2, PTA 02/12): LỘ TRÌNH MỚI · LỚP KHÁC · NGAY cũng chuyển lớp ngay (lệnh `da_chuyen` → `hoanTac` 409) — cùng cách chụp, cùng Hoàn tác.
 * Lộ trình mới HẸN (Thứ Hai sau) chưa đổi gì → đường cũ (Huỷ hẹn).
 * Đợt 40c-2: lựa chọn cũ là Học tiếp có Giao việc → đổi lớp dừng việc đó, thu tin; chụp cả việc (chính + con), lịch sử việc, tin để Hoàn tác mở lại đúng chúng.
 */
function dongDaoViecHocTiep(c: any): DongChup[] {
  if (c.buoc_tiep !== 'hoc_tiep' || !(JSON.parse(c.buoc_tiep_json ?? '{}') as GhiBuocTiep).viecLuc) return [];
  const ids = (db().prepare(`SELECT id AS id FROM tasks WHERE tuyen_loai = 'hoc_tiep' AND tuyen_khoa = ?1 UNION SELECT t.id AS id FROM tasks v JOIN tasks t ON t.parent_task_id = v.id WHERE v.tuyen_loai = 'hoc_tiep' AND v.tuyen_khoa = ?1`)
    .all(c.id) as { id: number }[]).map((r) => r.id);
  const trong = `(${ids.map(() => '?').join(',')})`;
  return [
    { bang: 'tasks', dk: `id IN ${trong}`, args: ids, k: 'sua' }, { bang: 'task_history', dk: `task_id IN ${trong}`, args: ids, k: 'them' },
    { bang: 'notifications', dk: Array(ids.length + 2).fill('dedup_key GLOB ?').join(' OR '), args: [`tuyen-le:hoc_tiep:${c.id}:*`, `hoc_tiep:${c.id}:*`, ...ids.map((id) => `gv:van_hanh:${id}:*`)], k: 'ca' }];
}
const conHanDao = (g: BanGhiDao) => Date.now() - Date.parse(g.luc) <= HOAN_TAC_PHUT * 60_000;
/** Đợt 28a (N437): chọn, Hoàn tác đều đi giao dịch gộp (`ghiGop`, db.ts); luật và câu ghi ở các hàm `…Gop`. */
export const chonBuocTiepCoHoanTac = (...a: Parameters<typeof chonGop>): ReturnType<typeof chonGop> => ghiGop(() => chonGop(...a));
function chonGop(p: Principal, cycleId: number, input: ChonBuocTiepVao) {
  const c0 = docLoTrinh(cycleId);
  const lopMoiId = Number(input.lopMoiId) || null;
  const batDauNgay = !input.batDau || input.batDau === 'ngay';
  const ltmNgay = input.chon === 'lo_trinh_moi' && batDauNgay;
  /* N224: em ở Lưu trữ — Quay lại học đi trước (`quayLaiDeHocTiep` / Học lại), Hoàn tác theo đường thường (không chụp đổi lớp). N254: Học tiếp hẹn chưa chuyển lớp → Huỷ hẹn thường. */
  if (!c0 || c0.em_archived || !(input.chon === 'hoc_tiep' && batDauNgay && c0.lop_id || ltmNgay) || !lopMoiId || lopMoiId === c0.lop_id) return chonBuocTiep(p, cycleId, input);
  const conn = db();
  return tx(() => {
    const ds: DongChup[] = [...dongDaoLoTrinhMoi(c0.student_id, cycleId, [c0.lop_id, lopMoiId].filter((x): x is number => !!x), ltmNgay), ...dongDaoViecHocTiep(c0)];
    const { kq, g } = chayCoChup(conn, ds, () => { const r = chonBuocTiep(p, cycleId, input); chayHenNgay(); return r; });
    if (g.rong || !kq) return kq;
    const dao = luuGhiDao(conn, { loai: LOAI_DOI_LOP, bang: 'learning_cycles', id: cycleId, nguoi: p.userId, ghi: g });
    return { ...kq, dao, daoDoiLop: String(dao) };
  });
}

/** POST /cycles/:id/buoc-tiep/hoan-tac-doi-lop { dao } — quyền Bước tiếp (QL / TVV cùng chi nhánh), kiểm TRƯỚC khi ghi; đổi tiếp sau đó → 409. */
export const hoanTacHocTiepDoiLop = (...a: Parameters<typeof hoanTacDoiLopGop>): ReturnType<typeof hoanTacDoiLopGop> => ghiGop(() => hoanTacDoiLopGop(...a));
function hoanTacDoiLopGop(p: Principal, cycleId: number, daoVao: unknown) {
  const c = docLoTrinh(cycleId);
  if (!c) throw notFound('Không tìm thấy lộ trình');
  if (!chonDuoc(p, c)) throw forbidden(CHI_QL);
  const conn = db();
  const g = conn.prepare('SELECT * FROM ghi_dao WHERE id = ? AND loai = ? AND bang = ? AND doi_tuong_id = ?').get(Number(daoVao), LOAI_DOI_LOP, 'learning_cycles', cycleId) as BanGhiDao | undefined;
  if (!g) throw notFound('Không còn bản ghi để hoàn tác.');
  /* PTA rà #2026: cùng hạn với Hoàn tác xếp lịch / thêm HV — quá hạn thì Chuyển lớp (đổi lại bằng đường Chuyển lớp). */
  if (!conHanDao(g)) throw loiHttp(409, 'Đã quá {n} phút — dùng Chuyển lớp để đưa HV về lớp cũ.', { n: HOAN_TAC_PHUT });
  tx(() => {
    conn.pragma('defer_foreign_keys = ON');
    const giu = giuLanDaBao(g);
    daoLai(conn, giu.g, p.userId);
    giu.sauDao();
    ghiNhatKy({ actorUserId: p.userId, action: 'cycle.buoc_tiep', entityType: 'learning_cycle', entityId: cycleId,
      before: { buocTiep: c.buoc_tiep ?? null }, after: { buocTiep: null, _hoan: true, _nguon: c.buoc_tiep === 'lo_trinh_moi' ? 'Hoàn tác Lộ trình mới đổi lớp' : 'Hoàn tác Học tiếp đổi lớp' } });
  });
  return trangThaiBuocTiep(p, cycleId);
}

/** DELETE /cycles/:id/buoc-tiep — Hoàn tác lựa chọn / Huỷ hẹn (về "chờ chọn"; Lộ trình mới chọn lúc Tạm dừng → về Tạm dừng). */
export const boChonBuocTiep = (...a: Parameters<typeof boChonGop>): ReturnType<typeof boChonGop> => ghiGop(() => boChonGop(...a));
function boChonGop(p: Principal, cycleId: number, motBuoc = false) {
  const c = docLoTrinh(cycleId);
  if (!c) throw notFound('Không tìm thấy lộ trình');
  if (!chonDuoc(p, c)) throw forbidden(CHI_QL);
  if (!c.buoc_tiep) return trangThaiBuocTiep(p, cycleId);
  /* SUA-LUU-TRU: lựa chọn này là một lần ĐỔI → Hoàn tác = chọn lại lựa chọn trước (một giao dịch: gỡ cái mới, làm lại cái cũ), giữ chuỗi lùi phía trước. */
  const g = JSON.parse(c.buoc_tiep_json ?? '{}') as GhiBuocTiep;
  /* N254: đang HẸN → Huỷ hẹn bỏ cả các lần sửa ô (N251) của chính hẹn đó (cùng lựa chọn, còn hẹn), về lựa chọn trước hẹn. `motBuoc` (Hoàn tác một lần sửa ô) chỉ lùi một. */
  let truoc = g.truoc;
  while (c.buoc_tiep_hen && !motBuoc && truoc?.vao && truoc.vao.chon === c.buoc_tiep && truoc.vao.batDau) truoc = truoc.truoc ?? undefined;
  /* Đợt 61: thôi Học tiếp → tin "Học tiếp" (N257) chưa đọc của lựa chọn đó gỡ; lùi một lần sửa ô vẫn là Học tiếp thì tin giữ. */
  const goTinHocTiep = () => { if (c.buoc_tiep === 'hoc_tiep' && truoc?.vao?.chon !== 'hoc_tiep') db().prepare('DELETE FROM notifications WHERE read_at IS NULL AND dedup_key >= ? AND dedup_key < ?').run(`hoc_tiep:${cycleId}:`, `hoc_tiep:${cycleId};`); };
  if (truoc?.vao) {
    const { vao } = truoc, o = { truoc: truoc.truoc ?? null, kq: truoc.kq, hoanTac: true, batDauTuan: truoc.batDauTuan, tin: truoc.tin };
    try { return tx(() => { goTinHocTiep(); return chonBuocTiep(p, cycleId, vao, o); }); }
    catch (e) { if (e instanceof HttpError && (e.status === 400 || e.status === 409)) throw conflict(KHONG_HOAN_TAC); throw e; }   // vd Hẹn cũ đã qua tuần
  }
  docKhiMo([...docChoXem(p, cycleId, c.student_id), ...docChoTrangThai(c.student_id)]);
  return tx(() => {
    hoanTac(nguoiLam(p, c), c);
    goTinHocTiep();
    const viecHen = dongBoViecHen(p, c.student_id, g.viecHen, null, { chu: 'Huỷ hẹn' });
    ghiHanhTrinh({
      studentId: c.student_id, cycleId, eventType: 'buoc_tiep', eventDate: demoToday(), title: `Sau thi: ${c.buoc_tiep_hen ? 'huỷ hẹn' : 'hoàn tác'} ${NHAN_SAU_THI[c.buoc_tiep as LuaChonSauThi]}`,
      refTable: 'learning_cycles', refId: cycleId, createdBy: p.userId, dedupKey: `buoc_tiep:${cycleId}:${nowIso()}`,
    });
    const sau = db().prepare('SELECT buoc_tiep FROM learning_cycles WHERE id = ?').get(cycleId) as any;
    ghiNhatKy({ actorUserId: p.userId, action: 'cycle.buoc_tiep', entityType: 'learning_cycle', entityId: cycleId,
      before: { buocTiep: c.buoc_tiep, buocTiepHen: c.buoc_tiep_hen ?? null }, after: { buocTiep: sau?.buoc_tiep ?? null, buocTiepHen: null, _boThamSo: g.thamSo, ...(viecHen ? { _viecHen: viecHen } : {}) } });
    /* Chủ SP 09/12 trưa: bỏ chọn = về chờ chọn — hạn đã qua → hôm nay + 3 · chuông người theo dõi. */
    docTruocGhi([() => docViec('buoc_tiep', cycleId), () => choBuocTiep(c.student_id), ...docChoXem(p, cycleId, c.student_id)]);
    const v = docViec('buoc_tiep', cycleId);
    hanKhiBoXong(p, v);
    baoSuaXong(v, p, MUC_BO_CHON);
    return trangThaiBuocTiep(p, cycleId);
  });
}

/** N254: Học tiếp hẹn tuần cũng tới hạn ở đây — mỗi loại một nhánh có chỉ mục một phần riêng (`idx_cycle_hen_lo_trinh`, `idx_cycle_hen_hoc_tiep`). */
export const docHenBatDau = (homNay: string) => db().prepare(`SELECT id, buoc_tiep FROM (SELECT id, buoc_tiep, buoc_tiep_hen FROM learning_cycles WHERE buoc_tiep = 'lo_trinh_moi' AND buoc_tiep_hen IS NOT NULL AND buoc_tiep_hen <= ?
      UNION ALL SELECT id, buoc_tiep, buoc_tiep_hen FROM learning_cycles WHERE buoc_tiep = 'hoc_tiep' AND buoc_tiep_hen IS NOT NULL AND buoc_tiep_hen <= ?) ORDER BY buoc_tiep_hen, id LIMIT 20`)
  .all(homNay, homNay) as any[];   // shortcut: 20 em / lượt quét, lượt sau làm tiếp

/**
 * HẸN BẮT ĐẦU tới tuần (OV-13m) — cron Thứ Hai (`chotVangDinhKy`) + quét khi đọc (`quetLenhDenHan`). Một câu rẻ khi không có gì đến hạn; mỗi lộ trình một giao dịch, đọc lại
 * trong giao dịch (chạy hai lần liền → lần hai không làm gì). Ngày bắt đầu = đúng Thứ Hai đã hẹn (tuần đó là tuần 1), kể cả khi quét muộn. Quyền theo người đã chọn; Lịch sử, tin ghi hệ thống theo hẹn của họ (Đợt 62h).
 */
export function batDauHenDenHan(homNay = demoToday(), /** Quét khi đọc: quá bấy nhiêu ms thì để phần còn lại cho lượt sau. */ ms?: number): number {
  const ds = docHenBatDau(homNay), batDau = Date.now();
  let n = 0;
  for (const { id, buoc_tiep: viec } of ds) {
    if (ms !== undefined && Date.now() - batDau > ms) break;
    try {
      theoHen(NHAN_SAU_THI[viec as LuaChonSauThi], () => tx(() => {
        const c = docLoTrinh(id);
        if (!c || (c.buoc_tiep !== 'lo_trinh_moi' && c.buoc_tiep !== 'hoc_tiep') || !c.buoc_tiep_hen || c.buoc_tiep_hen > homNay) return;
        const g = JSON.parse(c.buoc_tiep_json ?? '{}') as GhiBuocTiep, vh = henToiTuan(c.buoc_tiep_boi, c.student_id, g.viecHen, c.em_status), luc = nowIso();
        if (c.em_status === 'finished' && ketThucSau(c.student_id, lucHenBuocTiep(id, c.buoc_tiep_luc))) { boHenKetThuc({ userId: 0 }, c.student_id, { hen_quay_lai_tuan: null, hen_quay_lai: null }); return; }   // N555
        /* N543: việc đã sinh, đã báo lúc lưu hẹn thì ở đây chỉ thi hành; hẹn đặt trước Đợt 62i sinh như cũ. */
        const chay = (boi: number, fn: () => void, khoaMoi?: () => number | null) => (vh ? thiHanhHen(vh, c.student_id, boi, fn, khoaMoi) : fn());
        if (c.buoc_tiep === 'hoc_tiep') {
          /* Sang lớp khác: quyết định chuyển lớp chạy trước trong cùng lượt; chưa chuyển được (HV tạm dừng, lớp đóng) thì đợi, người ra quyết định đã có tin. */
          if (g.lenhId && (db().prepare('SELECT trang_thai FROM lenh_chuyen_lop WHERE id = ?').get(g.lenhId) as any)?.trang_thai === 'cho') return;
          /* N254: áp đúng đường "Ngay bây giờ" (`apHocTiep`) với đầu vào đã kiểm lúc chọn (`vao`), dưới tên người đã chọn; ngày = hôm nay (lần quét đầu của tuần hẹn). */
          const v = g.vao ?? {};
          const boi = vaiTheoHen(loadPrincipal(c.buoc_tiep_boi));
          const mucTieu = v.mucTieu ?? null;
          chay(boi.userId, () => apHocTiep(nguoiLam(boi, c, { heThong: true }), boi, c, homNay, g, {
            tg: mucTieu === null ? null : docTarget(mucTieu), mucTieu, lopMoiId: g.lenhId ? null : Number(v.lopMoiId) || null, thiTiep: typeof v.thiTiep === 'string' ? v.thiTiep : null,
            monHocTiep: v.monDangKy !== undefined ? luuMon(v.monDangKy as MonVao) : undefined, soMtHocTiep: v.soMt === undefined ? undefined : (v.soMt as number | null),
            taoViec: g.lenhId ? undefined : v.taoViec as boolean | undefined,   // sang lớp khác: việc của quyết định chuyển lớp đã đủ
          }));
          if (vh?.loai === 'hoc_tiep' && vh.tao) g.viecLuc = vh.luc;
          if (!vh && g.quayLaiTu && !g.tuLuuTru && !g.lenhId) tuyenLeHv(boi, 'quay_lai', c.student_id, c.student_id, [], false, false, null, { tru: g.viecLuc ? nguoiGiuViecMo('hoc_tiep', c.id) : [] });   // hẹn đặt trước Đợt 62i, HV nghỉ sau khi hẹn
          g.batDauTuan = c.buoc_tiep_hen;
          if (g.vao) delete g.vao.batDau;   // đã áp = như "Ngay bây giờ": sửa ô sau đó không gửi lại tuần đã qua (tuần giữ ở `batDauTuan`)
          n++;
        } else if (!g.lenhId) {
          const q = nguoiLam(vaiTheoHen(loadPrincipal(c.buoc_tiep_boi)), c, { heThong: true });
          chay(c.buoc_tiep_boi, () => batDauBangHocLai(q, c, { date: c.buoc_tiep_hen, lopMoiId: g.lopMoiId ?? null, mucTieu: g.mucTieu ?? null, taoViec: (g.vao?.taoViec as boolean | undefined) ?? (g.lopMoiId ? undefined : false) }, g), () => loTrinhCuoiCua(c.student_id));   // P7 · N200 ② ô Tạo việc: `g.loTrinhMoi` đi theo
          if (g.thiTiep) { const moi = loTrinhCuoiCua(c.student_id); if (moi && moi !== c.id) updateCycle(q, moi, { examDate: g.thiTiep }); }   // N126 ⑫
          datHuong(id, 'lo_trinh_moi', g.loTrinhMoi?.route ?? (g.lopMoiId ? (db().prepare('SELECT route FROM classes WHERE id = ?').get(g.lopMoiId) as any)?.route ?? null : null), g);
          n++;
        }
        if (vh?.veHoc) g.veHocLuc = luc;
        delete g.viecHen;
        db().prepare('UPDATE learning_cycles SET buoc_tiep_hen = NULL, buoc_tiep_json = ? WHERE id = ?').run(JSON.stringify(g), id);
      }));
    } catch (e) {
      /* Không bắt đầu được (Target / lớp / quyền đổi sau khi hẹn): ghi MỘT lần, lộ trình về "Chọn bước tiếp" (việc hiện lại, hạn cũ), báo người đã chọn — không thử lại mãi. */
      const loi = String((e as Error)?.message ?? e).slice(0, 300);
      console.error('[buoc-tiep] hẹn bắt đầu', id, loi);
      const tam = gapLoiTam(e);   // N546: giữ hẹn, lượt quét sau làm lại
      if (tam === 'dung') break;
      if (tam) continue;
      try {
        tx(() => {
          const c = db().prepare('SELECT id, student_id, buoc_tiep, buoc_tiep_boi, buoc_tiep_hen, buoc_tiep_json FROM learning_cycles WHERE id = ? AND buoc_tiep_hen IS NOT NULL').get(id) as any;
          if (!c) return;
          const loai = c.buoc_tiep === 'hoc_tiep' ? 'Học tiếp' : 'lộ trình mới';
          henKhongThanh((JSON.parse(c.buoc_tiep_json ?? '{}') as GhiBuocTiep).viecHen, loi);
          db().prepare('UPDATE learning_cycles SET buoc_tiep = NULL, buoc_tiep_luc = NULL, buoc_tiep_boi = NULL, buoc_tiep_json = NULL, buoc_tiep_hen = NULL WHERE id = ?').run(id);
          ghiHanhTrinh({ studentId: c.student_id, cycleId: id, eventType: 'buoc_tiep', eventDate: homNay, title: 'Sau thi: hẹn bắt đầu không thành', detail: loi,
            refTable: 'learning_cycles', refId: id, createdBy: null, dedupKey: `buoc_tiep_loi:${id}:${c.buoc_tiep_hen}` });
          ghiNhatKy({ actorUserId: null, action: 'cycle.buoc_tiep', entityType: 'learning_cycle', entityId: id,
            before: { buocTiep: c.buoc_tiep, buocTiepHen: c.buoc_tiep_hen }, after: { buocTiep: null, buocTiepHen: null, loi } });
          const ten = (db().prepare('SELECT full_name FROM students WHERE id = ?').get(c.student_id) as any)?.full_name ?? 'học viên';
          if (c.buoc_tiep_boi) notify({ nhom: 'viec', userId: c.buoc_tiep_boi, kind: 'buoc_tiep_loi', title: `Chưa bắt đầu được ${loai} · ${ten}`, body: `${loi} Chọn lại bước tiếp.`,
            entityType: 'student', entityId: c.student_id, dedupKey: `buoc_tiep_loi:${id}:${c.buoc_tiep_hen}`, duong: duongHoSoHocVien(c.student_id, { buocTiep: id }) });
        });
      } catch (e2) { console.error('[buoc-tiep] ghi lỗi hẹn', id, e2); }
    }
  }
  return n;
}

/**
 * OV-11d (HV-6) — KIỂM TRƯỚC DEPLOY, CHỈ ĐỌC: em có lộ trình FT mới nhất ĐÃ ĐÓNG mà còn ghi danh (đang học / tạm dừng), chưa Kết thúc học, chưa Lưu trữ —
 * những em Bước tiếp sẽ cho Kết thúc học + Học lại cùng giao dịch. Một câu `SELECT` (chạy được thẳng trên bản chính).
 */
export const SQL_DONG_CON_GHI_DANH = `SELECT s.id, s.student_code, s.full_name, c.code AS lop, cy.id AS cycle_id, cy.route, cy.status AS cycle_status
  FROM students s
  JOIN learning_cycles cy ON cy.student_id = s.id AND cy.route IS NOT NULL AND cy.status IN ('completed', 'abandoned')
   AND cy.seq = (SELECT MAX(x.seq) FROM learning_cycles x WHERE x.student_id = s.id)
  JOIN enrollments e ON e.id = (SELECT MAX(e2.id) FROM enrollments e2 WHERE e2.student_id = s.id AND e2.status IN ('active', 'paused'))
  JOIN classes c ON c.id = e.class_id
 WHERE s.status != 'finished' AND s.archived_at IS NULL
 ORDER BY c.code, s.full_name`;
export const emDongConGhiDanh = (conn: any): any[] => conn.prepare(SQL_DONG_CON_GHI_DANH).all() as any[];

// ------------------------------------------------------------------ việc QL / TVV "Chọn bước tiếp"
/** OV-13q: hạn chọn bước tiếp = hạn sau thi (ngày thi + 7, gia hạn) hoặc ngày có kết quả nếu muộn hơn (`trangThaiSauThi`) — việc Công việc, góc Cần làm của TVV,
 * panel Bước tiếp, hồ sơ cùng hàm. PR-06 (B2-01): hạn đặt tay ở Công việc thắng (`sauThiHieuLuc`). Không có ngày nào (dữ liệu cũ) → hôm nay. */
export const hanBuocTiep = (c: DongSauThi & { id: number }, today: string): string => sauThiHieuLuc({ ...c, buoc_tiep: null }, today).han ?? today;

/**
 * Lộ trình chờ chọn bước tiếp (chưa lọc quyền) — một nguồn cho việc QL / TVV (`viecBuocTiep`), ô "Chờ chọn bước tiếp" (OV-10c) và đếm trước deploy (`SQL_CHO_BUOC_TIEP`).
 * OV-13m: sinh NGAY khi có kết quả, cả khi em còn ghi danh (lộ trình còn mở); lộ trình đã đóng thì không đóng vì chuyển lớp. Lớp = lớp cuối (bản chụp) hoặc lớp đang giữ.
 */
export const SQL_CHO_BUOC_TIEP = `SELECT c.id, c.student_id, s.full_name AS ten, s.consultant_user_id AS tvv, ${COT_SAU_THI}, c.status, b.ket_luan,
       COALESCE(b.class_id, e.class_id) AS class_id, COALESCE(b.class_code, l.code) AS class_code, COALESCE(b.branch_id, l.branch_id) AS branch_id
  FROM learning_cycles c JOIN students s ON s.id = c.student_id LEFT JOIN ban_chup_lo_trinh b ON ${BAN_CHUP_CUOI} LEFT JOIN report_periods ep ON ep.id = c.exam_period_id
  LEFT JOIN enrollments e ON e.id = ${GHI_DANH} LEFT JOIN classes l ON l.id = e.class_id
 WHERE c.route IS NOT NULL AND c.buoc_tiep IS NULL AND s.archived_at IS NULL   -- chủ SP 26/11: HV trong Lưu trữ không còn việc Chọn bước tiếp (đã có Quay lại học; thay P7)
   AND (c.status = 'active' OR COALESCE(b.ly_do, '') != 'chuyen_lop') AND ${CO_KET_QUA}
   AND c.seq = (SELECT MAX(seq) FROM learning_cycles x WHERE x.student_id = c.student_id)`;
/** TD7: cả hệ thống nhớ trong request GET (Công việc, Học viên & Lớp gọi nhiều lần). Người gọi không sửa kết quả. */
export function choBuocTiep(studentId?: number): any[] {
  if (studentId) return db().prepare(`${SQL_CHO_BUOC_TIEP} AND c.student_id = ?`).all(studentId) as any[];
  return nho('cho-buoc-tiep', () => db().prepare(SQL_CHO_BUOC_TIEP).all() as any[]);
}

/**
 * Một dòng mỗi lộ trình chờ chọn. Ai thấy: người chọn được (`coQuyenBuocTiep` — Quản lý / Quản trị / TVV của chi nhánh), là việc của chính họ. Một câu cho cả tập;
 * quyền hỏi theo em (tập nhỏ: em có kết quả, chưa chọn). Dòng: "Chọn bước tiếp" · em · lớp · "đã thi T7 10/10 · OVR 6.5 · Đạt Target" (mockup OV-13 bước tiếp §3).
 */
export function viecBuocTiep(p: Principal, f: { today: string; branchId: number | null; studentId?: number; tatCa?: boolean }): any[] {
  if (!coTheGiuViecTvv(p) && !giaoChoNguoi(p.userId, 'buoc_tiep').length) return [];   // LPB-1: việc giao cho tôi
  const ds = choBuocTiep(f.studentId);
  napTruocPhamVi(ds.map((c) => c.student_id));   // quyền theo em đọc phạm vi một câu cho cả tập — không N+1
  const out: any[] = [];
  for (const c of ds) {
    if ((f.branchId && c.branch_id && c.branch_id !== f.branchId) || (f.studentId && c.student_id !== f.studentId)) continue;
    /* SV-TVV-VIEC: MỘT người giữ = TVV của em (không có → QL chi nhánh) — QL / TVV khác của chi nhánh vẫn chọn được (`coQuyenBuocTiep`) nhưng không là việc của họ. */
    /* LPB-1 (N73 ⑤): việc đã giao rời dòng TVV / Head; hạn đặt tay thắng hạn sau thi. */
    const chu = chuKhung(p, !!f.tatCa, 'buoc_tiep', c.id, coTheGiuViecTvv(p) ? chuViecTvv(p, c.student_id, c.tvv ?? null, f.tatCa, c.branch_id ?? null) : null);
    if (!chu) continue;
    const st = sauThiHieuLuc(c, f.today);   // PR-06 (B2-01): cùng hàm hạn với hồ sơ / HV của tôi (hạn đặt tay = `chu.han`)
    const han = st.han ?? f.today;
    /* SAU-THI-GON A3-13: phụ dòng việc "OVR 7.0 · Đạt Target" — không "Đã xong · …" (đọc như việc đã xong). */
    const kq = nhanDaXong({ khongThi: !!c.thi_that_khong_thi, ovr: c.outcome_score ?? null, ketLuan: ketLuanCua({ ...c, bc_ket_luan: c.ket_luan }) }, true);
    const ketQua = nhanDaXong({ khongThi: !!c.thi_that_khong_thi, ovr: c.outcome_score ?? null, ketLuan: c.ket_luan ?? c.outcome ?? null }, true);
    const thi = c.thi_that_ngay ? `đã thi ${ngay(c.thi_that_ngay, f.today)}` : null;
    out.push({
      key: `buoc_tiep:${c.id}`, group: 'buoc_tiep', urgency: f.today > han ? 'overdue' : st.han === f.today ? 'today' : 'normal',   // rà 25/11 PR 2: hạn hôm nay vào badge như `urgencyOf` (mywork)
      cycleId: c.id, daGiaHan: st.daGiaHan,
      studentId: c.student_id, studentName: c.ten, classId: c.class_id ?? null, classCode: c.class_code ?? null,
      attemptId: null, attemptNo: null, caseId: null, level: null, contextLabel: st.daGiaHan ? `${kq} · đã gia hạn` : kq, count: null,
      reason: [c.class_code ?? null, thi, ketQua].filter(Boolean).join(' · '),
      tieuDe: 'Chọn bước tiếp', phu: null, actionLabel: 'Chốt bước tiếp',
      href: duongHoSoHocVien(c.student_id, { buocTiep: c.id }), ownerId: chu.ownerId, owner: null, mine: chu.mine,
      ...(chu.giaoBoi ? { giaoBoi: chu.giaoBoi } : {}), khungViec: { loai: 'buoc_tiep', id: c.id },
      ...(khongTvvDong(chu, c.tvv) ? { khongTvv: khongTvvDong(chu, c.tvv)! } : {}),   // VAI-1 XM-2
      due: han, statusLabel: `hạn ${tuanLich(han, f.today)}`,
    });
  }
  return out;
}
