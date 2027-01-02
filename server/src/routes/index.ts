import { shortDate } from '../../../shared/domain/display.ts';   // N268 ⑤
import express, { Router, type Request, type Response } from 'express';
import multer from 'multer';
import { db, docTruoc, docTruocSauCong, isInitialised, motLanTinh, tx } from '../db.ts';
import { cauHinhDay, cauHinhDich, laBanChinh, moDuongDemo } from '../moiTruong.ts';
import { dangKyDay, docDangKy, huyDay } from '../platform/dayTin.ts';
import { O_TRONG,
  CAU_PH_SQL, cauBaoPh, ENTRY_SKILLS, THEO_DONG, ghepMucTieu, tenMonNgan, canNamGan, docBoLocXuatMt, kiemGhiRoKhac, laKhac, soSanhLop, chuanHoaMaLop, transferReasonText,
  PERMISSIONS, ROLE_LABEL, coTheDoiGocNhin, vaiGocCua, WORK_SCOPES, chuongTrinhTuThamSo, ctTuyChon, khoangTuThamSo, thamSoNguoi, tuDauKhoang,
  khoangChiNhanhMacDinh, khoangTuUrl, loiKhoang, mondayOfDate,
  type Role, type TheoDong, type WorkScope,
} from '../../../shared/domain/index.ts';
import { demoToday, getConfig, mocPhien, scenarioMode, setConfig } from '../demoConfig.ts';
import { HttpError, badRequest, chuTuDo, forbidden, isIsoDate, loi, notFound, nowIso, toInt } from '../util.ts';
import { SESSION_COOKIE, createSession, datGocNhin, destroySession, principalOf, requireAuth } from '../auth.ts';
import { activeAt, bangLop, boVaiBpxl, boXemConViec, can, classScopeSql, coVaiCx, cnMacDinhBpxl, laGvSpeaking, loadPrincipal, lopDayDu, moXemCaCn, napTruocPhamVi, permissionSummary, phanCongGvDuoc, require_, scopeFor, xemTestSos, type Principal } from '../permissions.ts';
import { khungPhamVi, navOf } from '../platform/nav.ts';
import * as attachmentSvc from '../platform/attachments.ts';
import * as khoiPhucRacSvc from '../platform/khoiPhucRac.ts';
import * as timNguoiSvc from '../platform/timNguoi.ts';
import { chonTutor } from '../tutors/chon.ts';
import * as violationSvc from '../yThuc/violations.ts';
import * as accessSvc from '../yThuc/access.ts';
import * as xuLySvc from '../yThuc/xuLy.ts';
import * as loYThucSvc from '../yThuc/lo.ts';
import * as phoiHopSvc from '../yThuc/phoiHop.ts';
import * as chonBuocSvc from '../yThuc/chonBuocSos.ts';
import * as doiBuocSvc from '../yThuc/doiBuocSos.ts';
import * as deNghiBoSvc from '../yThuc/deNghiBo.ts';
import * as hoanThanhSvc from '../worklist/hoanThanh.ts';
import * as baoPhSvc from '../yThuc/baoPhTvv.ts';
import { KHONG_TVV_SQL } from '../worklist/nguoiNhan.ts';
import * as giaoViecSvc from '../worklist/giaoViec.ts';
import * as binhLuanSvc from '../worklist/binhLuan.ts';
import * as anhNguoiSvc from '../platform/anhNguoi.ts';
import { laXoaBanGiao, xoaBanGiao } from '../classes/xoaBanGiao.ts';
import * as ghiDeSvc from '../worklist/ghiDe.ts';
import * as doiNguoiChamSvc from '../worklist/doiNguoiCham.ts';
import * as deNghiHanSvc from '../worklist/deNghiHan.ts';
import * as tinhHinhSvc from '../yThuc/tinhHinh.ts';
import * as traLaiSvc from '../yThuc/traLai.ts';
import * as tuyenSvc from '../yThuc/tuyen.ts';
import * as sosChaSvc from '../yThuc/sosCha.ts';
import { deMoViecChinh, hoanTacDeMo } from '../worklist/tuXong.ts';
import * as theoDoiViecSvc from '../worklist/theoDoiViec.ts';
import { khongTvvCua, laLeadTvv } from '../worklist/viecTvv.ts';
import * as lienPhongSvc from '../classes/lienPhongBan.ts';
import * as sosAutoSvc from '../cases/sosAuto.ts';
import * as doiPaSvc from '../cases/doiPa.ts';
import { bangYThucLop, docBangYThucLop, lopYThucXemDuoc } from '../yThuc/board.ts';
import { maybeSimulateReadError, maybeSimulateSaveFailure, pInt, qInt, qStr, wrap } from './helpers.ts';

/**
 * PHẠM VI TRÊN ĐƯỜNG DẪN — sai giá trị thì BỎ QUA, không báo lỗi. Màn hình vẫn phải mở
 * được; máy chủ tự chọn mặc định theo vai khi tham số hỏng hoặc thiếu.
 */
const qScope = (req: Request): WorkScope | undefined => {
  const raw = qStr(req, 'scope');
  return (WORK_SCOPES as readonly string[]).includes(raw ?? '') ? (raw as WorkScope) : undefined;
};
import * as attemptSvc from '../fasttrack/attempts.ts';
import { chanLuotLtDong } from '../fasttrack/loTrinhDong.ts';
import * as skillScheduleSvc from '../fasttrack/skillSchedule.ts';
import * as hoanTacDiemSvc from '../fasttrack/hoanTacDiem.ts';
import * as absenceSvc from '../fasttrack/absence.ts';
import * as ketQuaHuySvc from '../fasttrack/ketQuaHuy.ts';
import * as effectiveness from '../cases/effectiveness.ts';
import * as cycleSvc from '../fasttrack/cycles.ts';
import * as thiThatSvc from '../loTrinh/thiThat.ts';
import * as buocTiepSvc from '../loTrinh/buocTiep.ts';
import * as veLoTrinhCuSvc from '../loTrinh/veLoTrinhCu.ts';
import * as khungSvc from '../worklist/khungViec.ts';
import { vaiViecMtEm } from '../worklist/viecKhoa.ts';
import * as tongKetSvc from '../loTrinh/tongKet.ts';
import * as profileSvc from '../students/profile.ts';
import { hanhTrinhHocVien } from '../students/hanhTrinh.ts';
import { suKienHocVien } from '../students/suKien.ts';
import { baoSapGio } from '../worklist/sapGio.ts';
import { THONG_BAO_TOI_DA, danhDau, docHet, docNhieu, thongBaoCua, tinChuaDoc, trangTin, xemChuong, type TabChuong } from '../platform/thongBao.ts';
import { cauLuiMoc, luiMocQuetSauGhi, quetConHan } from '../platform/mocHeThong.ts';
import { datSauGhi } from '../platform/nguCanhRequest.ts';
import { nhoDoc } from '../platform/boNhoDoc.ts';
import * as tongQuanQlSvc from '../worklist/tongQuanQl.ts';   // OV-15h1
import * as tongQuanV5Svc from '../worklist/tongQuanV5.ts';   // UI-TONG-QUAN
import * as chiNhanhSvc from '../phanTich/chiNhanh.ts';   // Phân tích V2 · Chi nhánh
import * as yeuCauSvc from '../duyet/yeuCau.ts';
import * as deXuatSuaSvc from '../duyet/deXuatSua.ts';
import * as classSvc from '../classes/classes.ts';
import * as scheduleSvc from '../classes/schedule.ts';
import * as intakeSvc from '../classes/intake.ts';
import * as transitionSvc from '../classes/transition.ts';
import * as lenhSvc from '../classes/lenhChuyen.ts';
import { duocChuyenLop } from '../classes/quyenChuyenLop.ts';
import * as hoanTacChuyenNgaySvc from '../classes/hoanTacChuyenNgay.ts';
import { raLenhCoHoanTac } from '../classes/hoanTacLenh.ts';
import { kiemMoc, lopCuaMoc } from '../classes/mocChuyen.ts';
import { maLuot } from '../classes/tinLuotChuyen.ts';
import * as phanCongGvSvc from '../classes/phanCongGv.ts';
import * as banGiaoSvc from '../classes/banGiao.ts';
import * as banGiaoGvSvc from '../classes/banGiaoGv.ts';
import * as baoCaoPhSvc from '../classes/baoCaoPh.ts';
import { chuDaGhiLop } from '../classes/chuDaGhi.ts';
import * as xuatBaoCaoPhSvc from '../classes/xuatBaoCaoPh.ts';
import { doiDotBaoCaoPh } from '../classes/dotBaoCaoPh.ts';
import { bcPhVuaMo, caseVuaTao, hopVuaChuyen, sosVuaRa } from '../worklist/viecSinhKhac.ts';
import { chiTietLopDotBc, panelDotBc } from '../classes/theoDoiBcPh.ts';
import { chonNguoiViet, doiNguoiViet } from '../classes/nguoiVietBc.ts';
import * as dichSvc from '../dich/dich.ts';
import * as loTrinhTiepSvc from '../classes/loTrinhTiep.ts';
import * as cuoiKhoaSvc from '../normal/cuoiKhoa.ts';
import * as kyVongSvc from '../normal/kyVong.ts';
import * as viecDaXongSvc from '../phanTich/viecDaXong.ts';
import { moViecTheoKhoa } from '../worklist/moViec.ts';
import * as gopYSvc from '../classes/gopYTuan.ts';
import * as tienDoLopSvc from '../classes/tienDoLop.ts';
import * as ghiTienDoSvc from '../classes/ghiTienDo.ts';
import * as baiLopSvc from '../students/baiTrenLop.ts';
import * as sExSvc from '../cham/sExpert.ts';
import { viecTheoEmCuaLop, viecXongCuaLop } from '../classes/viecTheoEm.ts';
import { ghiDanhGiaDauRa, xemDanhGiaDauRa } from '../classes/danhGiaDauRa.ts';
import * as luatLoTrinhSvc from '../classes/luatLoTrinh.ts';
import * as hocVienLopSvc from '../classes/hocVienLop.ts';
import * as lichThiSvc from '../classes/lichThi.ts';
import * as xuatDsSvc from '../classes/xuatDanhSach.ts';
import * as hocVienSosSvc from '../classes/hocVienSos.ts';
import { hocVienTheoVai } from '../classes/hocVienTheoVai.ts';
import * as luuTruSvc from '../classes/luuTru.ts';
import * as phanTichLopSvc from '../classes/phanTichLop.ts';
import { tabPhanTichLop } from '../classes/kyNangLop.ts';
import { canHoTroLop } from '../classes/canHoTro.ts';
import * as thongTinLopSvc from '../classes/thongTinLop.ts';
import * as xoaKetThucLopSvc from '../classes/xoaKetThucLop.ts';
import * as suaCaLopSvc from '../classes/suaCaLop.ts';
import * as hoanTacMonSvc from '../fasttrack/hoanTacMon.ts';
import * as doiLoTrinhSvc from '../fasttrack/doiLoTrinh.ts';
import * as xoaHocVienSvc from '../students/xoaHocVien.ts';
import * as xoaTaiKhoanSvc from '../platform/xoaTaiKhoan.ts';
import * as chiaNghiSvc from '../platform/chiaNghi.ts';
import * as studentSvc from '../students/students.ts';
import * as hangLoatSvc from '../students/hangLoat.ts';
import * as trangThaiHvSvc from '../students/trangThaiHv.ts';
import * as lichSuSuaSvc from '../students/lichSuSua.ts';
import * as lichSuSvc from '../platform/lichSu.ts';
import * as meetingSvc from '../worklist/meeting.ts';
import {
  PERIOD_WINDOW_PLANNING_FORWARD_WEEKS,
  ensurePeriod, listPeriods, periodById, periodWindow, reportEditWindow,
  mondayOf,
} from '../platform/week.ts';
import * as keHoachSvc from '../keHoach/keHoachTest.ts';
import * as xepLichLopSvc from '../classes/xepLichLop.ts';
import * as hoanTacLichSvc from '../keHoach/hoanTacLich.ts';
import { signalsFor } from '../worklist/signals.ts';
import * as accountSvc from '../platform/accounts.ts';
import * as gioiHan from '../platform/gioiHanThu.ts';
import * as sysconfigSvc from '../platform/sysconfig.ts';
import * as apChuongTrinhSvc from '../platform/apChuongTrinh.ts';
import * as bangQuyDoiSvc from '../platform/bangQuyDoi.ts';
import * as cauHinhCaseSosSvc from '../platform/cauHinhCaseSos.ts';
import * as nhatKyQuanTriSvc from '../platform/nhatKyQuanTri.ts';
import * as cauHinhSvc from '../platform/cauHinh.ts';
import * as moSuaLichTestSvc from '../platform/moSuaLichTest.ts';
import * as mgmtSvc from '../worklist/mgmttasks.ts';
import * as khungLap from '../worklist/khungLap.ts';
import { viecChinhVuaSinh } from '../worklist/tuyenChinh.ts';
import { moTaChinhChuyenLop } from '../worklist/moTaChinh.ts';
import * as highlightSvc from '../worklist/highlights.ts';
import * as tongQuanSvc from '../worklist/tongQuan.ts';
import * as bangSvc from '../worklist/bangChiNhanh.ts';
import * as tongHopSvc from '../phanTich/tongHop.ts';
import * as xuatMtSvc from '../phanTich/xuatMt.ts';
import * as hieuQuaPaSvc from '../phanTich/hieuQuaPa.ts';
import * as kyNangPaSvc from '../phanTich/kyNangPa.ts';
import * as yThucPhanTichSvc from '../phanTich/yThucPhanTich.ts';
import * as giaoVienPtSvc from '../phanTich/giaoVien.ts';
import * as vanHanhSvc from '../phanTich/vanHanh.ts';
import * as baoCaoSvc from '../phanTich/baoCao.ts';
import * as ketQuaThiSvc from '../phanTich/ketQuaThi.ts';
import * as thiThatTkSvc from '../phanTich/thiThatThongKe.ts';
import { oSapThiSos } from '../phanTich/sapThiSos.ts';
import * as tuanDaySvc from '../phanTich/tuanDay.ts';
import { GOP_TOI_DA, gopDuoc } from '../../../shared/domain/gopGet.ts';   // Đợt 86
import { khungPtGvTuThamSo } from '../../../shared/domain/index.ts';   // PR-Pb2-b: dòng riêng (Hợp đồng a↔b — không sửa import chung)
import { O_KE_HOACH, laMonRieng } from '../../../shared/domain/index.ts';   // MON-CT-1311: ô xếp lịch (cả L+S, R+W)
import { locLienHe, type ViecSinh } from '../../../shared/domain/index.ts';   // PR-27 A1
import { vaiPhVoiEm, xemGhiChuHv } from '../permissions.ts';   // PR-27 A1
/** PR-27 A1: đường ghi trả HÀNG `students` — tên / quan hệ / SĐT PH theo luật xem PH (`locLienHe`), Ghi chú theo `xemGhiChuHv` (N412). Vai đọc TRƯỚC khi ghi: chung bộ nhớ chi nhánh em với kiểm quyền, không thêm câu. */
/** Đợt 43c: đường ghi có thể giao việc, trả thêm `viecSinh` = việc chính vừa giao (`viecChinhVuaSinh`) + việc hàm ghi tự trả, web mở khung ngay. */
const wrapViec = (fn: (req: Request) => { viecSinh?: ViecSinh[] } | object | null) => wrap((req) => {
  const r = fn(req);
  return r && { ...r, viecSinh: [...viecChinhVuaSinh(principalOf(req)), ...('viecSinh' in r ? r.viecSinh as ViecSinh[] : [])] };
});
const voiPh = <T,>(p: Principal, id: number, lam: () => T): T => { const vai = vaiPhVoiEm(p, id), ghiChu = xemGhiChuHv(p, id);
  const r = lam();
  if (!r || typeof r !== 'object') return r;
  const d = { ...locLienHe(r, vai) } as T & { note?: unknown };
  if (!ghiChu) delete d.note;
  return d;
};
import { metricResponse, metricSet, rowsFor, PA_CHUA_CO_KET_QUA } from '../worklist/metrics.ts';
import { NHOM_VIEC_TVV, boQuaViec, gvDangXem, myWork, soViecNguoiChon, viecCuaNguoi, viecDoiBpxl, viecQuetCua } from '../worklist/mywork.ts';
import { datKhanDong, ganKhanDuoc } from '../worklist/khanDong.ts';
import { bangGvChiNhanh, hoSoGiaoVien, oHoSoGv, viecHoSoGv } from '../giaoVien/hoSo.ts';
import { timGiaoVien } from '../giaoVien/phamVi.ts';
import { nhinNhuQl, phamViXemViec } from '../worklist/xemViec.ts';
import { emCuaTvv, oChoBuocTiep, soHocVien } from '../worklist/hvCuaToi.ts';
import { hvCanChuY } from '../worklist/hvCanChuY.ts';
import { tongQuanMt } from '../worklist/tongQuanMt.ts';
import { gvTre } from '../worklist/gvTre.ts';   // M6 6b-4
import * as caseSvc from '../cases/cases.ts';
import * as nhanCaseSvc from '../cases/nhanCase.ts';
import * as ownerSvc from '../cases/owner.ts';
import * as regularSvc from '../normal/regular.ts';
import * as chamSvc from '../cham/canCham.ts';
import * as gvChamCotSvc from '../cham/gvChamCot.ts';
import * as thieuDiemSvc from '../cham/thieuDiem.ts';
import { dsBaiQuaHan30 } from '../cham/baiQuaHan30.ts';
import * as diemTheoLuotSvc from '../cham/diemTheoLuot.ts';

export const api = Router();

/*
 * PR-OV2a — TEST VÀ CÔNG VIỆC LÀ HAI KHU CÓ QUYỀN VÀO RIÊNG (`test.view`, `work.view`). TVV, CX có `attempt.view` để xem điểm / Case trong
 * hồ sơ HV, lớp, lượt — nhưng không vào danh sách của Test (Lịch Test, Điểm theo lớp, Kế hoạch Test) hay Công việc. Chặn ở đây, một chỗ,
 * theo đường; ghi điểm / xếp lịch vẫn tự kiểm quyền riêng. `/yeu-cau?studentId=` (đầu hồ sơ HV, hồ sơ lượt) không phải khu Công việc.
 */
const KHU_TEST = [/^\/cham\/lich-test\/?$/, /^\/diem-theo-lop(\/|$)/, /^\/ke-hoach-test(\/|$)/];
/** SUA-2211-B (chủ SP 22/11 ý 14): khu Phân tích cần `analysis.view` — TVV (không quyền này) 403 ở MỌI đường `/phan-tich/*`, kể cả đường vốn trả rỗng khi không phạm vi. */
const KHU_PHAN_TICH = /^\/phan-tich(\/|$)/;
/** N218: bảng Test + SOS — đường Phân tích DUY NHẤT mở thêm cho Chuyên viên Xếp lịch (`xemTestSos`). */
const KHU_TEST_SOS = /^\/phan-tich\/tong-hop(\/o)?\/?$/;
/* RA-2511 Q1 (chủ SP 25/11): `/metrics/*` — web chỉ gọi từ "Việc đang tồn" của Họp tuần (Công việc › Báo cáo, `SignalList` mở `/metrics/:id` của `/signals`);
   không màn TVV nào gọi → cùng khu Công việc (`work.view`): TVV 403, kể cả `?rows=1`. */
const KHU_VIEC = [/^\/my-work(\/|$)/, /^\/mgmt-tasks(\/|$)/, /^\/meeting(\/|$)/, /^\/tasks(\/|$)/, /^\/signals\/?$/, /^\/yeu-cau\/dem\/?$/, /^\/metrics(\/|$)/];
/** UI-CV-TVV (03 mục 3 "CẦN QUYỀN" 1): vai không có `work.view` vẫn đọc `GET /my-work` — route trả CHỈ việc TVV của chính mình (`NHOM_VIEC_TVV`). */
const laMyWorkTvv = (p: Principal, duong: string, method: string) =>
  method === 'GET' && ((/^\/my-work\/?$/.test(duong) && p.roleKeys.includes('consultant'))
    /* GV-1 (N58): tab "Đang theo dõi" mọi vai — chỉ đọc dòng theo dõi của chính người gọi. */
    || /^\/my-work\/theo-doi\/?$/.test(duong)
    /* CV-M2b: mục "Vừa xong 7 ngày" mọi vai — chỉ việc của chính người gọi. N142: Đã hoàn thành / Lưu trữ › Công việc — `nguoi` khác qua `gvDangXem` (403 ngoài phạm vi). */
    || /^\/my-work\/(vua-xong|da-xong|mo)\/?$/.test(duong));   // N251 ①: mở một việc theo khoá — quyền theo từng việc (`moViecTheoKhoa`)
/**
 * AU-2111 P1-01 (N59 / N62: giao việc Vận hành cho bất kỳ ai có tài khoản ở chi nhánh): vai không có khu Công việc (TVV…) vẫn mở / làm MỘT việc được giao —
 * chi tiết (GET), cập nhật tiến độ (POST …/update), sửa hạn / theo dõi (PATCH) — khi là người phụ trách / phụ trách việc con / người theo dõi đúng việc đó
 * (`coQuyenTheoViec`), tạo việc con của việc mình (`chaLoai` · `parentTaskId`). Danh sách, nhóm, Dừng lặp, tạo việc gốc: vẫn chặn. Tệp đi `/attachments` (quyền của việc, không qua cổng này).
 */
const laViecVhCuaToi = (p: Principal, duong: string, method: string, body?: any) => {
  /* TUYEN-1 (PTA chốt theo mockup v27): tạo VIỆC CON của việc Ý thức / Phối hợp / Trao đổi với PH (`chaLoai`) — người giữ việc cha (TVV, GV…) qua cổng; `createMgmtTask` kiểm người giữ. */
  if (method === 'POST' && /^\/mgmt-tasks\/?$/.test(duong) && body?.chaLoai != null && body.chaLoai !== '') return true;
  /* CHA-CON (chủ SP 30/11): người phụ trách một việc Vận hành chia việc con bên dưới việc của mình (`parentTaskId`) — `createMgmtTask` kiểm người phụ trách việc cha. */
  if (method === 'POST' && /^\/mgmt-tasks\/?$/.test(duong) && body?.parentTaskId != null && body.parentTaskId !== '') return true;
  /* N226 (L-VT1): mọi vai tạo + giao việc tay gốc (N287: cho bất kì tài khoản nào) · đọc Loại việc (`listNhom` lọc theo vai). */
  if ((method === 'POST' && /^\/mgmt-tasks\/?$/.test(duong)) || (method === 'GET' && /^\/mgmt-tasks\/nhom\/?$/.test(duong))) return true;
  /* N226: người giao Dừng lặp (`/lap`) · Xoá việc mình giao (`DELETE`) — hàm dịch vụ kiểm người giao. */
  const m = (method === 'GET' ? /^\/mgmt-tasks\/(\d+)(?:\/nhan-ban)?\/?$/ : method === 'PATCH' || method === 'DELETE' ? /^\/mgmt-tasks\/(\d+)\/?$/
    : method === 'POST' ? /^\/mgmt-tasks\/(\d+)\/(?:update|lap)\/?$/ : null)?.exec(duong);
  return !!m && (mgmtSvc.coQuyenTheoViec(p, Number(m[1])) || (method === 'GET' && mgmtSvc.toiDaXoaViec(p, Number(m[1]))));
};
api.use((req, _res, next) => {
  const p = req.principal;
  if (!p) { next(); return; }
  /* Express so đường KHÔNG phân biệt hoa thường (`/MY-WORK` vẫn tới `/my-work`) — so bản chữ thường, không thì đổi chữ là lọt chặn. */
  const duong = req.path.toLowerCase();
  const laViec = KHU_VIEC.some((r) => r.test(duong)) || (/^\/yeu-cau\/?$/.test(duong) && req.method === 'GET' && !req.query.studentId);
  if (KHU_PHAN_TICH.test(duong) && !can(KHU_TEST_SOS.test(duong) ? xemTestSos(p) : p, PERMISSIONS.ANALYSIS_VIEW, { anyScope: true })) { next(forbidden('Vai trò của bạn không có khu Phân tích.')); return; }
  const quyen = KHU_TEST.some((r) => r.test(duong)) ? PERMISSIONS.TEST_VIEW : laViec ? PERMISSIONS.WORK_VIEW : null;
  if (quyen && !can(p, quyen, { anyScope: true }) && !laMyWorkTvv(p, duong, req.method) && !(quyen === PERMISSIONS.WORK_VIEW && laViecVhCuaToi(p, duong, req.method, req.body))) {
    next(forbidden(quyen === PERMISSIONS.TEST_VIEW ? 'Vai trò của bạn không có khu Test.' : 'Vai trò của bạn không có khu Công việc.'));
    return;
  }
  next();
});

/*
 * N198 (chủ SP 10/12): MỘT cổng cho mọi đường GHI vào một lượt (`/attempts/:id/…` — điểm, xoá / huỷ điểm, dời, "-", bỏ kỹ năng, hạn, khôi phục): lượt của
 * lộ trình FT đã kết thúc → 403 trừ Head / Quản trị. Phối hợp SOS (việc theo Case, không sửa MT) không qua cổng. Đường theo body (`/ke-hoach-test/dot`,
 * Xếp hàng loạt) chặn trong hàm nghiệp vụ (`luuDot`, `thiLai`) — cùng `chanLuotLtDong`.
 * N363: đường chỉ ghi điểm (`DUONG_DIEM`: điểm, nhận xét ô, huỷ / khôi phục điểm) mở thêm cho GV, GVCN của lớp ghi trên lượt.
 */
const DUONG_DIEM = /^\/attempts\/[^/]+\/(scores\/[^/]+(\/phu-trach)?|skills\/[^/]+\/huy-diem)\/?$/i;
api.use((req, _res, next) => {
  if (req.method === 'GET' || !req.principal) { next(); return; }
  /* Express khớp route trên đường THÔ rồi giải mã `:id` và `pInt` đọc bằng `toInt` (`%31%32`, `0x0c`, `12.0` → 12) — cổng đọc id ĐÚNG như vậy, không `\d+`. */
  const m = /^\/attempts\/([^/]+)\/(?!phoi-hop-sos(\/|$))/i.exec(req.path);
  let id: number | null = null;
  try { id = m ? toInt(decodeURIComponent(m[1])) : null; } catch { id = null; }   // giải mã hỏng → route cũng 400, không tới hàm ghi
  if (id === null) { next(); return; }
  try { chanLuotLtDong(req.principal, id, DUONG_DIEM.test(req.path)); next(); } catch (e) { next(e); }
});

/*
 * TL-NEN (chủ SP 31/10): ghi thành công qua API → lùi mốc quét đường đọc → GET của BẤT KỲ ai (tiến trình nào) quét khi lượt trước đã ≥ 15 s — việc vừa xong
 * không còn báo chờ (GIAM-DOC-0611, chủ SP 06/11: trước quét ngay mỗi lần ghi; nay thẻ tự tạo / tự đóng trễ tối đa 15 s). Không tính đổi góc nhìn / phiên demo / đăng nhập (không đổi dữ liệu quét đọc). Xoá KHÔNG dựa mốc đọc lúc vào: một GET song song
 * có thể nhận lượt quét (đọc dữ liệu trước lần ghi này) sau khi request này đọc phiên — +1 câu mỗi lần ghi.
 */
const KHONG_XOA_MOC = /^\/(session\/goc-nhin|demo\/session|auth\/)/;
api.use((req, res, next) => {
  if (req.method !== 'GET' && req.principal && !KHONG_XOA_MOC.test(req.path.toLowerCase())) {
    const sauGhi = datSauGhi(cauLuiMoc);   // Đợt 86: giao dịch gộp đã lùi mốc cùng lượt `COMMIT` và sau đó không ghi gì thêm → thôi
    res.on('finish', () => { if (res.statusCode < 400 && !sauGhi.xong) { try { luiMocQuetSauGhi(); } catch (e) { console.error('[moc-quet]', e); } } });
  }
  next();
});

// ============================================================ Phiên demo

/*
 * BẢN CHÍNH: mọi đường /demo đều tắt, TRỪ hai đường mà đăng nhập thật cần:
 *   GET    /demo/session  — biết đã đăng nhập chưa, và ngày nghiệp vụ (`demoDate` = ngày thật ở bản chính)
 *   DELETE /demo/session  — đăng xuất
 * POST /demo/session là "Vào nhanh": đăng nhập bằng id KHÔNG cần mật khẩu — trên mạng là cửa sau, phải 404.
 * K11-06: bản chép dữ liệu thật chạy ở máy cũng tắt như bản chính, trừ khi bật rõ (`moDuongDemo`: cờ VAO_NHANH=1 hoặc CSDL seed).
 */
/** CSDL chưa khởi tạo (chưa có gì để lộ — web cần 503 "chạy seed") hoặc do `npm run seed` dựng (dấu `du_lieu_demo`). */
const laDuLieuDemo = () => !isInitialised() || !!db().prepare("SELECT 1 FROM demo_config WHERE key = 'du_lieu_demo'").get();
api.use('/demo', (req, res, next) => {
  if (moDuongDemo(laDuLieuDemo)) return next();
  const choQua = req.path === '/session' && (req.method === 'GET' || req.method === 'DELETE');
  if (choQua) return next();
  /* Bản chính: câu chung (không gợi ý gì). Máy (bản chép dữ liệu thật): nói cách bật — kịch bản bấm thử in ra câu này. */
  next(loi(404, laBanChinh() ? 'Không tìm thấy endpoint.' : 'Vào nhanh đang tắt (CSDL không phải bản seed) — chạy máy chủ với VAO_NHANH=1.'));
});

api.get('/demo/accounts', wrap(() => {
  if (!isInitialised()) throw new HttpError(503, 'Chưa có dữ liệu demo trong máy.', { needsSeed: true });
  const conn = db();
  const users = conn.prepare("SELECT * FROM users WHERE status = 'active' ORDER BY id").all() as any[];
  return users.map((u) => {
    const p = loadPrincipal(u.id);
    return {
      id: u.id, code: u.code, fullName: u.full_name, title: u.title,
      grants: p.grants.map((g) => ({
        role: g.roleKey,
        roleName: g.roleName,
        scope: g.branchName ?? 'Toàn hệ thống',
      })),
      assignmentCount: p.assignments.length,
    };
  });
}));

/**
 * Đợt 28c: phần kèm phiên lúc MỞ APP (`?kem=1`), mỗi khoá là một GET và giá trị là đúng câu trả lời của GET đó, web nạp vào bản nhớ (`getChung`) nên
 * khỏi gọi riêng. Phần nào lỗi thì bỏ phần đó: phiên vẫn trả, web tự gọi lẻ như cũ.
 */
const kemPhien = (p: Principal): Record<string, unknown> => {
  const phan: [string, () => unknown][] = [['/ref/branches', () => chiNhanhXem(p)], ['/anh-nguoi', () => anhNguoiSvc.dsAnh()]];
  /* Đến lượt quét yêu cầu thì để GET lẻ quét: phiên chặn màn đầu, không gánh lượt quét (có lúc ~1 s). */
  if (navOf(p).workApprove && quetConHan('quet:yeu-cau', demoToday())) phan.push(['/yeu-cau/dem?cuaToi=1', () => yeuCauSvc.demYeuCau(p, { branchId: null, cuaToi: true })]);
  return Object.fromEntries(phan.flatMap(([duong, doc]) => { try { return [[duong, doc()]]; } catch (e) { console.warn('[kem-phien]', duong, e); return []; } }));
};
const moiChiNhanh = () => db().prepare("SELECT id, code, name FROM branches WHERE status='active' ORDER BY id").all() as { id: number }[];
/** Chi nhánh người này xem được: `GET /ref/branches` không `muc` và phần kèm phiên. */
const chiNhanhXem = (p: Principal) => {
  const all = moiChiNhanh();
  const scope = scopeFor(p, PERMISSIONS.ATTEMPT_VIEW);
  if (scope.all || p.grants.some((g) => g.roleKey === 'scheduler')) return all;   // VAI-1 (N77): BPXL xếp lịch mọi chi nhánh — ô Chi nhánh của Test liệt kê đủ
  const quaLop = scope.classIds.length
    ? (db().prepare(`SELECT DISTINCT branch_id AS id FROM classes WHERE id IN (${scope.classIds.map(() => '?').join(',')})`).all(...scope.classIds) as { id: number }[]).map((r) => r.id)
    : [];
  const duoc = new Set([...scope.branchIds, ...quaLop]);
  return all.filter((b) => duoc.has(b.id));
};

/* Đợt 86: nhiều GET nhỏ một request (`shared/domain/gopGet.ts`). Mỗi đường chạy đúng route của nó với cùng người xem, nên quyền và nội dung như gọi lẻ; phần 4xx trả ở phần đó, lỗi khác là lỗi cả request (mất kết nối thì app.ts chạy lại). */
const goiTrong = (req: Request, duong: string) => new Promise<unknown>((xong, hong) => {
  const con = Object.create(req, { url: { value: duong, writable: true }, query: { value: Object.fromEntries(new URLSearchParams(duong.split('?')[1])) } });
  api(con, { headersSent: false, json: (data: unknown) => xong({ status: 200, data }) } as unknown as Response, (e?: unknown) => {
    if (e instanceof HttpError && e.status < 500) xong({ status: e.status, error: e.message, khoa: e.khoa, bien: e.bien, details: e.details ?? undefined });
    else hong(e ?? new Error(`gop: không có route ${duong}`));
  });
});
api.get('/gop', requireAuth, wrap(async (req) => {
  const ds = [req.query.d ?? []].flat();
  if (!ds.length || ds.length > GOP_TOI_DA || !ds.every((d): d is string => typeof d === 'string' && gopDuoc(d))) throw badRequest('Tham số không hợp lệ.');
  const ra: unknown[] = [];
  for (const d of ds) ra.push(await goiTrong(req, d));
  return ra;
}));

api.get('/demo/session', wrap((req) => {
  if (!isInitialised()) return { authenticated: false, needsSeed: true, demoDate: demoToday(), scenario: 'normal' };
  const p = req.principal;
  if (!p) return { authenticated: false, demoDate: demoToday(), scenario: scenarioMode() };
  const moc = mocPhien();   // N394: lấy TRƯỚC `demoDate` — đúng nửa đêm thì web cùng lắm hỏi lại một lần
  const conn = db();
  /* PR-TD: một câu IN cho mọi mã lớp của phân công, thay vì một câu mỗi phân công. */
  const maLopCua = new Map<number, string>();
  const ctLopCua = new Map<number, string | null>();
  const lopIds = [...new Set(p.assignments.map((a) => a.classId))];
  const docLop = () => (lopIds.length ? conn.prepare(`SELECT id, code, programme_code FROM classes WHERE id IN (${lopIds.map(() => '?').join(',')})`).all(...lopIds) as any[] : []);
  const docEmail = () => (conn.prepare('SELECT email FROM users WHERE id = ?').get(p.userId) as { email: string | null }).email;
  /* Đợt 28c: hàm vừa dậy chưa nhớ cấu hình, chương trình, lớp — hỏi chung một lượt thay vì từng câu. Đã nhớ thì các hàm này không hỏi gì. */
  docTruoc([docLop, docEmail, moSuaLichTestSvc.dangMoSuaLichTest, cauHinhSvc.dsBanHan, cauHinhSvc.dsBanKyVong, cauHinhSvc.dsBanNguong,
    () => cauHinhCaseSosSvc.cauHinhDangDung('nguyen_nhan'), regularSvc.allProgrammes, () => khungPhamVi(p), () => navOf(p), ...(req.query.kem === '1' ? [() => chiNhanhXem(p)] : [])]);
  for (const r of docLop()) {
    maLopCua.set(r.id, r.code);
    ctLopCua.set(r.id, r.programme_code ?? null);
  }
  return {
    authenticated: true,
    /* N376: email của chính người đang đăng nhập — hộp đăng nhập lại điền sẵn. Đọc ở đây (1 câu theo khoá chính), không gắn vào principal. */
    user: { id: p.userId, code: p.code, fullName: p.fullName, title: p.title,
      email: docEmail() },
    /* PR-EN: ngôn ngữ của tài khoản (null = chưa chọn) — web đồng bộ với máy (`web/src/lib/session.tsx`). */
    ngonNgu: p.ngonNgu ?? null,
    /* HD3-1: số phiên bản Hướng dẫn đã xem — nhỏ hơn phiên bản nội dung → chấm trên nút "?" + dải "Có gì mới". */
    daXemHuongDan: p.daXemHuongDan ?? 0,
    /* HD-V2 (đặc tả 9.3): phần "Chỉ GVCN" / "GV Speaking" của Hướng dẫn — tính từ principal đã nạp, 0 câu thêm. */
    laGvcn: p.assignments.some((a) => a.isCore && activeAt(a, demoToday())),
    coS: laGvSpeaking(p) || p.assignments.some((a) => a.skill === 'speaking' && activeAt(a, demoToday())),
    /* L4 / 2.4: đúng GV Speaking chấm chéo (`laGvSpeaking`, N7) — web mặc định "Tôi" ở ô GV chấm S chéo chỉ khi true; không thì bắt chọn. */
    gvS: laGvSpeaking(p),
    /* P14 DICH (N19): nút "Dịch" chỉ hiện khi máy chủ có khoá và không tắt — cờ đi theo phiên, không thêm lời gọi. */
    dichBat: cauHinhDich().bat,
    /* Mở sửa lịch Test (chủ SP 06/11): web bỏ chip khoá cuối tuần N15 cho người sửa được lịch — máy chủ vẫn kiểm lại từng lần ghi. */
    moSuaLichTest: moSuaLichTestSvc.dangMoSuaLichTest(),
    /* QTV2-HAN: các bản Hạn mặc định — web tính hạn bằng cùng hàm dùng chung (nhớ đệm, 0 câu khi không ai sửa). */
    hanMacDinh: cauHinhSvc.dsBanHan(),
    /* QTV2-BAND: Kỳ vọng MT FT + Ngưỡng lớp thường — cùng cách (nhớ đệm, 0 câu khi không ai sửa). */
    kyVongFt: cauHinhSvc.dsBanKyVong(), nguongThuong: cauHinhSvc.dsBanNguong(),
    roles: p.roleKeys,
    roleLabels: p.roleKeys.map((r) => nhanVai(p, r)),
    grants: permissionSummary(p),
    assignments: p.assignments.map((a) => (
      { classId: a.classId, classCode: maLopCua.get(a.classId) ?? null, skill: a.skill, isCore: a.isCore,
        /* K1-45: tên môn theo chương trình lớp, dựng sẵn (FOU "G+V"). */
        nhanMon: a.skill ? tenMonNgan(ctLopCua.get(a.classId) ?? null, a.skill) : null }
    )),
    demoDate: demoToday(), ...moc,
    scenario: scenarioMode(),
    /*
     * Trang mở đầu theo việc thường làm nhất: giáo viên vào thẳng các kỹ năng cần nhập điểm,
     * Admin chi nhánh vào danh sách cần cập nhật ngày, còn lại mở Tổng quan.
     * Chỉ đổi điểm vào, không đổi quyền.
     */
    /*
     * AI CŨNG VÀO TỔNG QUAN.
     *
     * Trước đây mỗi vai được đẩy tới một danh sách khác nhau, vì màn Tổng quan cũ là bảng số
     * theo tuần — không phải việc của ai cả. Nay Tổng quan CHÍNH LÀ việc của người đang xem,
     * nên không cần đường vòng: giáo viên mở ra thấy điểm mình phải nhập, Quản lý thấy em
     * đang cần hỗ trợ, Admin chi nhánh thấy lịch cần cập nhật.
     * GD-1 (Overhaul V6): GV (`nav.overview` false) — `/` chuyển thẳng sang Công việc ở web (`OverviewPage`), link cũ `/` vẫn chạy.
     */
    landing: '/',
    // Bốn khu vực + tab con, ẩn/hiện theo quyền (PR-O, server/src/platform/nav.ts).
    nav: navOf(p),
    /* Giao diện ẩn nhãn "Bản demo nội bộ" trên bản chính — cùng cờ máy chủ dùng để khoá các đường của bản demo. */
    banChinh: laBanChinh(),
    /* PR-NV (T9): chi nhánh mặc định của ô chi nhánh khi người xem chưa tự chọn (null = Tất cả). */
    chiNhanhGoiY: hocVienLopSvc.goiYChiNhanh(p, demoToday()),
    /* PR-OV2a: menu "Góc nhìn" — chỉ QL / Quản trị nắm ≥ 2 vai; null = không có menu. */
    gocNhin: gocNhinCua(p),
    /* UX-2 (5): khung có lớp trong phạm vi — công tắc Fast Track / Lớp thường. */
    khungPhamVi: khungPhamVi(p),
    /* CAU-HINH-CASE-SOS: bản cấu hình đang dùng cho ô chọn trên web (nhớ theo tiến trình — 0 câu khi không ai sửa). */
    cauHinh: { nguyen_nhan: cauHinhCaseSosSvc.cauHinhDangDung('nguyen_nhan'), phuong_an: cauHinhCaseSosSvc.cauHinhDangDung('phuong_an'), moc_sos: cauHinhCaseSosSvc.cauHinhDangDung('moc_sos') },
    /* MON-CT-1311 PR 2: bộ môn THẬT từng chương trình lớp thường (Quản trị sửa được) cho `boMonLich` ở web — nhớ theo tiến trình, 0 câu khi không ai sửa. */
    boMonCt: Object.fromEntries([...regularSvc.allProgrammes().values()].filter((x) => x.scoringMode === 'ratio').map((x) => [x.code, x.skills])),
    ...(req.query.kem === '1' ? { kem: kemPhien(p) } : {}),
  };
}));

/**
 * PR-OV2a: dữ liệu menu Góc nhìn + dải "Góc nhìn: {vai} · {phạm vi} · Về {vai gốc}". Phạm vi đọc từ MỌI grant / phân công của tài khoản
 * (principal của phiên đã lọc theo góc nhìn) — một lần đọc lại, chỉ cho người đổi được góc nhìn.
 */
/** VAI-0 (N77): BPXL xếp lịch mọi chi nhánh — không gửi `branchId` thì mở chi nhánh gán (`cnMacDinhBpxl`); gửi `branchId=all` = mọi chi nhánh. */
const cnBpxl = (req: Request, cn: number | null | undefined): number | null | undefined =>
  req.query?.branchId === undefined ? cnMacDinhBpxl(principalOf(req)) ?? cn : cn;
/** VAI-0: nhãn vai theo vai THẬT của grant (GĐCN mang `roleKey` Head, Lead TVV mang CX — `VAI_NHU`). */
const nhanVai = (p: Principal, r: string) => {
  const k = p.grants.some((x) => x.roleKey === r && !x.vaiThat) ? r : p.grants.find((x) => x.roleKey === r)?.vaiThat ?? r;
  return ROLE_LABEL[k as Role] ?? k;
};

function gocNhinCua(p: Principal) {
  const vaiGoc = p.vaiGoc ?? p.roleKeys;
  if (!coTheDoiGocNhin(vaiGoc)) return null;
  const du = p.gocNhin ? loadPrincipal(p.userId) : p;
  /* Chủ SP 07/11: dòng Giáo viên ghi gọn "{chi nhánh} · {n} lớp" (web ghép chữ từ `chiNhanh` + `soLop`) — không còn đọc bảng lớp để ghép chuỗi môn · lớp. */
  const soLop = new Set(du.assignments.map((a) => a.classId)).size;
  const chiNhanhGv = [...new Set(du.grants.filter((g) => g.roleKey === 'teacher' && g.branchName).map((g) => g.branchName as string))];
  const phamVi = (role: string) => {
    if (role === 'teacher') return [chiNhanhGv.length > 1 ? `${chiNhanhGv.length} CN` : chiNhanhGv[0], `${soLop} lớp`].filter(Boolean).join(' · ');
    const cn = du.grants.filter((g) => g.roleKey === role).map((g) => g.branchName ?? 'Toàn hệ thống');
    return [...new Set(cn)].join(' · ');
  };
  const goc = vaiGocCua(vaiGoc);
  return {
    dangChon: p.gocNhin ?? null,
    vaiGoc: goc,
    coThe: vaiGoc.map((role) => ({ role, nhan: nhanVai(du, role), phamVi: phamVi(role),
      ...(role === 'teacher' ? { chiNhanh: chiNhanhGv, soLop } : {}),
      soPhanCong: role === 'teacher' ? new Set(du.assignments.map((a) => `${a.classId}|${a.isCore}|${a.skill ?? ''}`)).size : 0 })),
  };
}

/** PR-OV2a: đổi góc nhìn (`role` = vai đang nắm) hoặc về vai gốc (`role: null`). Máy chủ lọc quyền theo vai này ở MỌI request sau. */
api.put('/session/goc-nhin', requireAuth, wrap((req) => {
  const p = principalOf(req);
  const role = req.body?.role ?? null;
  if (role !== null && typeof role !== 'string') throw badRequest('Vai không hợp lệ.');
  const vaiGoc = p.vaiGoc ?? p.roleKeys;
  if (!coTheDoiGocNhin(vaiGoc)) throw forbidden('Chỉ tài khoản nắm từ hai vai trở lên mới đổi được góc nhìn.');
  if (role !== null && !vaiGoc.includes(role)) throw forbidden('Tài khoản này không nắm vai đó.');
  datGocNhin(req.sessionToken!, role);
  return { ok: true, gocNhin: role };
}));

/** Vào tài khoản: bỏ phiên cũ của máy này, tạo phiên mới, phát cookie. */
function moPhien(req: Request, res: Response, userId: number) {
  if (req.sessionToken) destroySession(req.sessionToken);
  res.cookie(SESSION_COOKIE, createSession(userId), { httpOnly: true, sameSite: 'lax', path: '/', secure: laBanChinh() });
}

api.post('/demo/session', wrap((req, res) => {
  const userId = toInt(req.body?.userId);
  if (!userId) throw badRequest('Cần chọn tài khoản demo.');
  const user = db().prepare("SELECT * FROM users WHERE id = ? AND status = 'active'").get(userId) as any;
  if (!user) throw notFound('Tài khoản demo không tồn tại.');
  moPhien(req, res, userId);
  return { ok: true, userId };
}));

api.delete('/demo/session', wrap((req, res) => {
  if (req.sessionToken) destroySession(req.sessionToken);
  res.clearCookie(SESSION_COOKIE, { path: '/' });
  return { ok: true };
}));

api.get('/demo/config', wrap(() => ({
  demoDate: demoToday(),
  demoDateExplicit: getConfig('demo_date') || null,
  scenario: scenarioMode(),
  seededAt: getConfig('seeded_at') || null,
})));

api.put('/demo/config', requireAuth, wrap((req) => {
  const { demoDate, scenario } = req.body ?? {};
  if (demoDate !== undefined) {
    if (demoDate && !isIsoDate(demoDate)) throw badRequest('Ngày demo phải có dạng YYYY-MM-DD.');
    setConfig('demo_date', demoDate ?? '');
  }
  if (scenario !== undefined) {
    if (!['normal', 'loading', 'empty', 'error', 'save_failure'].includes(scenario)) {
      throw badRequest('Kịch bản không hợp lệ.');
    }
    setConfig('scenario_mode', scenario);
  }
  return { demoDate: demoToday(), scenario: scenarioMode() };
}));

// ============================================================ Dữ liệu tham chiếu

api.get('/ref/branches', requireAuth, wrap((req) => {
  const p = principalOf(req);
  /*
   * PR-QU (B): panel "+ Lớp mới" chỉ bày chi nhánh người này tạo lớp được (`duocTaoLop`). OV-13p: `phanCong` = đổi được GV ở chi nhánh đó (`phanCongGvDuoc`) — web hiện khối
   * Phân công theo cờ này (TVV / CX không có), không đoán qua lỗi 403 của `/ref/teachers`.
   */
  if (req.query.muc === 'tao-lop') {
    const all = moiChiNhanh(), duoc = new Set(hocVienLopSvc.chiNhanhTaoLop(p));
    return all.filter((b) => duoc.has(b.id)).map((b) => ({ ...b, phanCong: phanCongGvDuoc(p, { branchId: b.id }) }));
  }
  return chiNhanhXem(p);
}));

/** DOC-IT-4: phép kiểm bật → đọc mọi lớp rồi lọc trong mã như trước, để so JSON. */
export const refLopCuKhiKiem = { tat: false };
api.get('/ref/classes', requireAuth, wrap((req) => {
  const p = req.query.muc === 'test-sos' ? xemTestSos(principalOf(req)) : principalOf(req);   // N218: ô Lớp của Test + SOS
  const scope = scopeFor(p, PERMISSIONS.ATTEMPT_VIEW);
  if (scope.none) return [];
  const branchId = qInt(req, 'branchId');
  /* DOC-IT-4: phạm vi + chi nhánh lọc trong SQL — trước đọc MỌI lớp active cả hệ thống (+ đếm ghi danh từng lớp) rồi mới lọc ở dưới. */
  const pv = refLopCuKhiKiem.tat ? { sql: '1=1', params: [] } : classScopeSql(scope, 'c');
  const cn = branchId && !refLopCuKhiKiem.tat ? ' AND c.branch_id = ?' : '';
  /* N71 (chủ SP 25/11): ô tìm (Ctrl K) — `kemKetThuc=1` thêm lớp ĐÃ KẾT THÚC trong phạm vi xem (GV: lớp từng dạy), `ket_thuc: true`, xếp sau lớp đang chạy:
     câu riêng, không đếm ghi danh, lọc `q` (mã chuẩn hoá) nếu có, tối đa `TOI_DA_LOP_KET_THUC` lớp kết thúc gần nhất. */
  const kemKetThuc = qStr(req, 'kemKetThuc') === '1';
  const TOI_DA_LOP_KET_THUC = 40;
  const khoaQ = chuanHoaMaLop(qStr(req, 'q') ?? '');
  const ketThuc = !kemKetThuc ? [] : (db().prepare(
    `SELECT c.id, c.code, c.kind, c.route, c.branch_id, c.start_date, c.programme_code, pg.name AS programme_name, pg.scoring_mode,
            b.name AS branch_name, b.code AS branch_code, 0 AS student_count
       FROM classes c JOIN branches b ON b.id = c.branch_id LEFT JOIN programmes pg ON pg.code = c.programme_code
      WHERE c.status = 'finished' AND ${pv.sql}${cn} ORDER BY c.finished_at DESC, c.id DESC`,
  ).all(...pv.params, ...(cn ? [branchId] : [])) as any[])
    .filter((c) => !khoaQ || chuanHoaMaLop(c.code).includes(khoaQ)).slice(0, TOI_DA_LOP_KET_THUC).map((c) => ({ ...c, ket_thuc: true }));
  const rows = db()
    .prepare(
      /* Tên và cách chấm của chương trình đi kèm luôn: ô chọn lớp cần nói lớp đó học gì. */
      `SELECT c.id, c.code, c.kind, c.route, c.branch_id, c.start_date, c.programme_code,
              pg.name AS programme_name, pg.scoring_mode,
              b.name AS branch_name, b.code AS branch_code,
              (SELECT COUNT(*) FROM enrollments e WHERE e.class_id = c.id AND e.status='active') AS student_count
         FROM classes c JOIN branches b ON b.id = c.branch_id
         LEFT JOIN programmes pg ON pg.code = c.programme_code
        WHERE c.status = 'active' AND ${pv.sql}${cn} ORDER BY b.id, c.code`,
    )
    .all(...pv.params, ...(cn ? [branchId] : [])) as any[];
  rows.sort((a, b) => soSanhLop({ code: a.code, branchId: a.branch_id }, { code: b.code, branchId: b.branch_id }));
  rows.push(...ketThuc);
  /* Kế hoạch Test CHỈ dành cho Fast Track (sổ MT-01) — Normal thi theo lịch lớp, không xếp lượt. */
  const fastTrackOnly = qStr(req, 'fastTrackOnly') === '1';
  /* OV-11h (PT-10): `tg` = số tuần của Phân tích → thêm lớp đã kết thúc có lượt trong khoảng (`ket_thuc: true`, web xếp nhóm "Đã kết thúc"). */
  const tg = qInt(req, 'tg');
  const khoang = khoangOf(req);   // OV-15e: bộ chọn thời gian chung của Phân tích
  return [
    ...rows
      .filter((c) => scope.all || scope.branchIds.includes(c.branch_id) || scope.classIds.includes(c.id))
      .filter((c) => !branchId || c.branch_id === branchId),
    ...(khoang ? tongHopSvc.lopKetThucCoLuot(p, 0, branchId ?? null, khoang) : tg ? tongHopSvc.lopKetThucCoLuot(p, tg, branchId ?? null) : []),
  ].filter((c) => !fastTrackOnly || c.scoring_mode === 'ielts_band');
}));

api.get('/ref/periods', requireAuth, wrap(() => {
  // Luôn có kỳ của ngày demo, kể cả khi seed chưa tạo tới tuần đó.
  ensurePeriod(demoToday());
  return listPeriods(26).map((p) => ({
    id: p.id, code: p.code, weekStart: p.weekStart, weekEnd: p.weekEnd, range: p.range, year: p.year, month: p.month,
  }));
}));


/**
 * Cửa sổ tuần cho ô chọn tuần: hai tháng lịch sử quanh tuần đang xem, một tuần tương lai.
 * Không trả về toàn bộ lịch sử — đây là báo cáo vận hành, không phải kho lưu trữ.
 */
/*
 * Cửa sổ tuần. `scope=planning` mở XA về tương lai — lên kế hoạch MT là việc của tương lai,
 * còn các màn nói về kết quả thì giữ cửa sổ hẹp như cũ.
 */
api.get('/ref/period-window', requireAuth, wrap((req) => {
  ensurePeriod(demoToday());
  const anchor = toInt(req.query?.anchorId);
  const planning = qStr(req, 'scope') === 'planning';
  return periodWindow(anchor ?? null, planning ? { forward: PERIOD_WINDOW_PLANNING_FORWARD_WEEKS } : {}).map((p) => ({
    id: p.id, code: p.code, weekStart: p.weekStart, weekEnd: p.weekEnd, range: p.range,
    year: p.year, month: p.month, isAnchor: p.isAnchor,
    editWindow: reportEditWindow({ week_start: p.weekStart, week_end: p.weekEnd, code: p.code }),
  }));
}));

/**
 * RESOLVE ĐÚNG MỘT TUẦN THÀNH ID THẬT (sổ §13.8).
 *
 * Đường đọc `/ref/period-window` không còn tự tạo hàng cho cả cửa sổ — tuần chưa có hàng trả
 * về `id: null` để vẫn hiện/chọn được, nhưng bộ chọn tuần và các màn cần LƯU vào đúng tuần đó
 * phải gọi route này để lấy ID thật, đúng lúc cần, đúng một tuần — không phải hàng loạt.
 */
api.post('/ref/periods/resolve', requireAuth, wrap((req) => {
  const weekStart = req.body?.weekStart;
  if (!isIsoDate(weekStart)) throw badRequest('Cần một ngày hợp lệ (YYYY-MM-DD) để xác định tuần.');
  /* PR-DEPLOY (0b-1): mọi vai đều dùng bộ chọn tuần nên không đòi quyền ghi; chặn ngày ngoài ±3 năm để không ai ghi được `report_periods` rác (0001-01-01, 9999-12-27). */
  const tran = canNamGan(demoToday());
  if (weekStart < tran.toiThieu || weekStart > tran.toiDa) throw badRequest('Ngày nằm ngoài khoảng ba năm quanh hôm nay.');
  return ensurePeriod(weekStart);
}));

/**
 * Danh sách người cho ô `ChonNguoi` (PR-Form F-2) — chỉ cần đăng nhập
 * (mọi giáo viên tự chọn được người thực hiện), có ngưỡng ≥ 3 ký tự và tìm không dấu (Q2).
 */
api.get('/ref/nguoi', requireAuth, wrap((req) => {
  const nhom = qStr(req, 'nhom');
  return timNguoiSvc.timNguoi(principalOf(req), {
    q: qStr(req, 'q'),
    nhom: nhom === 'nhan_vien' || nhom === 'gv_speaking' ? nhom : 'giao_vien',
    studentId: qInt(req, 'studentId'),
    cungChiNhanh: qStr(req, 'cungChiNhanh') === '1',
    /* N287: chi nhánh chỉ để xếp thứ tự. Việc nháp chưa có chi nhánh: theo `cungVoi` (Phụ trách đã chọn, cùng hàm `cnChung` của đường tạo việc), không thì người giao. */
    chiNhanh: qInt(req, 'chiNhanh') ?? (nhom === 'giao_viec' ? mgmtSvc.cnChung(principalOf(req).userId, qInt(req, 'cungVoi') ?? null) ?? mgmtSvc.cnChung(principalOf(req).userId, null) : null),
    moiVai: nhom === 'giao_viec',   // N287: ô giao việc — mọi tài khoản còn làm việc
    /* PR-47 (b): id người trong tuyến (≤ 50 số nguyên dương) — chỉ đổi THỨ TỰ trong tập người đã được phép thấy, không mở rộng tập. */
    uuTien: (qStr(req, 'uuTien') ?? '').split(',').map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 50),
  });
}));

/** TU-a: ô chọn tutor (Ghi kết quả PA Tutor theo `paId`) — 3 số cuối SĐT, ≤ 20 dòng (`tutors/chon.ts`). */
api.get('/tutors/chon', requireAuth, wrap((req) =>
  chonTutor(principalOf(req), { q: qStr(req, 'q'), paId: qInt(req, 'paId') })));

api.get('/ref/users', requireAuth, wrap((req) => {
  const p = principalOf(req);
  if (!can(p, PERMISSIONS.MEETING_EDIT, { anyScope: true }) && !can(p, PERMISSIONS.ADMIN_CONFIG, { anyScope: true })) {
    return db().prepare('SELECT id, code, full_name AS fullName, title FROM users WHERE id = ?').all(p.userId);
  }
  /* PR-Dọn (quét #9): ngoài Quản trị (toàn hệ thống), chỉ người có vai đang hoạt động ở chi nhánh mình quản (cộng chính mình). */
  const scope = scopeFor(p, PERMISSIONS.MEETING_EDIT);
  if (scope.all || can(p, PERMISSIONS.ADMIN_CONFIG, { anyScope: true })) {
    return db().prepare("SELECT id, code, full_name AS fullName, title FROM users WHERE status='active' ORDER BY full_name").all();
  }
  const cn = scope.branchIds.length ? scope.branchIds : [-1];
  return db()
    .prepare(
      `SELECT id, code, full_name AS fullName, title FROM users u WHERE status='active'
         AND (u.id = ? OR EXISTS (SELECT 1 FROM user_roles ur WHERE ur.user_id = u.id AND ur.status = 'active'
                                   AND ur.branch_id IN (${cn.map(() => '?').join(',')})))
        ORDER BY full_name`,
    )
    .all(p.userId, ...cn);
}));

/**
 * GIÁO VIÊN CÓ THỂ PHÂN CÔNG, để form TẠO LỚP phân công được ngay trong cùng panel (mục 12.2).
 *
 * Phải có đường riêng vì lúc này LỚP CHƯA TỒN TẠI — đường `/classes/:id/teachers` cần một
 * lớp đã có. Tách một lớp ra rồi mới đi tìm người dạy là cách chắc chắn nhất để có những
 * lớp không ai phụ trách nằm im vài tuần.
 *
 * Kèm số lớp mỗi người đang dạy, để người phân công thấy ai đang gánh nhiều.
 */
api.get('/ref/teachers', requireAuth, wrap((req) =>
  classSvc.giaoVienPhanCong(principalOf(req), { branchId: qInt(req, 'branchId'), classId: qInt(req, 'classId') })));

// ============================================================ Tổng quan

/**
 * VIỆC CỦA CHÍNH NGƯỜI ĐANG XEM — thay bảng số theo tuần ở màn chính.
 * Chỉ trả về việc người này thực sự làm được; quyền kiểm ở tầng dịch vụ, không phải ẩn nút.
 */
/* PR-VN3 (GOP): web chỉ đọc `dong` + `summary` — bỏ `items` / `groups` khỏi JSON (nặng ~3 lần); hàm giữ nguyên cho Nhắc và hồ sơ GV. */
const nheMyWork = ({ items: _items, groups: _groups, cuaGv: _cuaGv, ...con }: any) => con;
/**
 * LG-8: "Test sắp tới" từng lớp (khối "Lớp của tôi" trang đầu) — CHỈ vai GV, vai khác JSON và số câu không đổi.
 * LG-13 (H7): `sapToi` 7 ngày (số PA tới kỳ + đợt Báo cáo PH mở) — cùng vai; không có gì thì không có khoá.
 * TU2-2: `paDangChay` (PA chưa tới hạn người xem giữ — `PaDangChay`) cùng câu với `sapToi`; không có PA thì không có khoá.
 */
const coTestSapToi = (p: Principal) => p.roleKeys.includes('teacher');
const kemTestSapToi = (p: Principal, kq: any, docSapToi: () => ReturnType<typeof tongQuanSvc.sapToiCuaGv>, docTest: () => ReturnType<typeof tongQuanSvc.testSapToiCuaGv>) => {
  if (!coTestSapToi(p)) return kq;
  const { sapToi, paDangChay } = docSapToi();
  const lopKetThuc = tongQuanSvc.lopKetThucCuaGv(p);   // N71: lớp đã kết thúc còn việc / trong hạn xem — 0 câu
  const lopTungDay = tongQuanSvc.lopTungDayCuaGv(p);   // N550
  return { ...kq, testSapToi: docTest(), ...(lopKetThuc.length ? { lopKetThuc } : {}), ...(lopTungDay.length ? { lopTungDay } : {}), ...(sapToi ? { sapToi } : {}), ...(paDangChay.length ? { paDangChay } : {}) };
};
/** `/my-work` mặc định ("Của tôi") — route `/my-work` và phần `cuaToi` của Tổng quan (TQ-QT-NHE A2) gọi CHUNG, JSON y hệt. */
/* PR-TB3 (N209 4.2): kèm `tinMoi` (tin chuông chưa đọc — pop-up tin mới, MỘT câu) trong lượt làm mới sẵn có của badge, không request riêng. */
const viecCuaToi = (p: Principal, branchId: number | null | undefined) => {
  /* Đợt 28b (N437): ba phần kèm khai trước cho `myWork` — đi chung lượt mạng với việc. */
  const docTin = motLanTinh(() => tinChuaDoc(p.userId, [], p)), docTest = motLanTinh(() => tongQuanSvc.testSapToiCuaGv(p));
  const docSapToi = motLanTinh(() => tongQuanSvc.sapToiCuaGv(p, branchId));   // rà #1864: `?branchId` lọc như dòng việc
  const f = { branchId, doc: coTestSapToi(p) ? [docTin, docSapToi, docTest] : [docTin], ...(can(p, PERMISSIONS.WORK_VIEW, { anyScope: true }) ? {} : { chiNhom: NHOM_VIEC_TVV }) };
  return { ...kemTestSapToi(p, nheMyWork(myWork(p, f)), docSapToi, docTest), tinMoi: docTin() };
};
/**
 * PR-Ra Q1–Q2: `?nguoi=` chọn góc nhìn — `toi` (mặc định) · `tat-ca` (Quản lý/Quản trị, Q1) ·
 * một ID giáo viên cụ thể (Q2, "Chọn giáo viên…"). Chuỗi lạ bị `thamSoNguoi` bỏ qua, coi như
 * không gửi — không báo lỗi cho một tham số hỏng, giữ đúng quy ước "phạm vi trên đường dẫn".
 */
api.get('/my-work', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const p = principalOf(req);
  const branchId = qInt(req, 'branchId');
  const nguoi = thamSoNguoi(qStr(req, 'nguoi'));
  /* PR-CT: quyết định chuyển lớp tới Thứ Hai thì thi hành (chạy lặp an toàn). Đợt 28b: chung lượt với các lượt quét của `myWork`. */
  lenhSvc.quetLenhDenHan(undefined, viecQuetCua(p, { nguoi: nguoi === 'tat-ca' ? nguoi : undefined, ...(can(p, PERMISSIONS.WORK_VIEW, { anyScope: true }) ? {} : { chiNhom: NHOM_VIEC_TVV }) }));
  /* UI-CV-TVV: không có khu Công việc (TVV) → chỉ việc TVV của chính mình; không xem việc người khác. */
  if (!can(p, PERMISSIONS.WORK_VIEW, { anyScope: true })) {
    if (nguoi === 'tat-ca' || typeof nguoi === 'number') throw forbidden('Bạn chỉ xem được việc của mình.');
    return viecCuaToi(p, branchId);
  }

  if (nguoi === 'tat-ca') {
    /* N118 (chủ SP 02/12): lead BPXL (BPXL toàn hệ thống) xem "Tất cả" — mọi việc của cả đội (`viecDoiBpxl`, N560 ⑤). */
    const leadBpxl = !phamViXemViec(p) && giaoViecSvc.laLeadBpxl(p);
    if (!phamViXemViec(p) && !leadBpxl) throw forbidden('Bạn chỉ xem được việc của mình.');
    /* TOC-PUT #1b (chủ SP 30/11, giảm compute): `cuaToi=<chi nhánh | 0>` — kèm CHÍNH "Của tôi" (`viecCuaToi`, như Tổng quan TQ-QT-NHE A2) trong CÙNG request:
       trang Công việc của QL tải lại "Tất cả" thì badge / chuông / "Của tôi" có luôn bản mới (bộ nhớ request dùng chung), khỏi GET `/my-work` thứ hai. */
    const cuaToiCn = qStr(req, 'cuaToi');
    const cuaToi = cuaToiCn === undefined ? {} : { cuaToi: viecCuaToi(p, Number(cuaToiCn) || null) };
    /* N274 (PR-59): Lead TVV "Của TVV" lọc theo vai người phụ trách (`ownerVai`, cùng câu tên người — 0 câu thêm). */
    const kq = { ...nheMyWork(leadBpxl ? viecDoiBpxl(p, branchId) : myWork(p, { branchId, nguoi: 'tat-ca', tachCuaToi: true, kemVai: laLeadTvv(p) })), ...cuaToi };
    ganKhanDuoc(p, kq.dong); ganKhanDuoc(p, (kq as any).cuaToi?.dong);   // KC-1b (N127): ai bật / tắt được Khẩn việc theo luật (0 câu)
    return kq;   // SUA-LOI-CV: web lọc Của tôi tại máy — có việc Chấm Speaking
  }
  if (typeof nguoi === 'number') return nheMyWork(viecCuaNguoi(p, nguoi, branchId));

  return viecCuaToi(p, branchId);
}));

/**
 * N141 (mockup v34 a1): hộp "Chọn GV / TVV / BPXL / người" — người xem được chọn (luật `nguoiChonDuoc`) + số việc / quá hạn của mỗi người. Chỉ gọi khi MỞ hộp
 * (web giữ trong phiên). Số ở `soViecNguoiChon`.
 */
api.get('/my-work/nguoi-chon', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const p = principalOf(req);
  return { ds: soViecNguoiChon(p, qInt(req, 'branchId')) };
}));
/** GV-1 (N58): tab "Đang theo dõi" — việc tôi theo dõi còn mở + vừa xong 7 ngày, chia theo loại. Chỉ gọi khi mở tab (không vào /my-work, không số đếm). */
api.get('/my-work/theo-doi', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const p = principalOf(req);
  /* TUYEN-0 (N72 ①): `tuyen` = một dòng một tuyến Ý thức & Phối hợp (gom việc N58 của tuyến — dòng `viec`); `nhom` cho web hiện tại, bỏ việc của tuyến đã "Bỏ theo dõi". */
  /* PR Theo dõi việc: + việc chấm / Báo cáo PH / Case (câu riêng — câu chính đã 19 / 20 vế UNION). */
  const v = giaoViecSvc.viecTheoDoi(p);
  return tuyenSvc.voiTuyen(p, { nhom: [...v.nhom, ...theoDoiViecSvc.nhomTheoDoiViec(p)] as typeof v.nhom });
}));
/** CV-M2b (PTA 02/12): mục "Vừa xong 7 ngày" — việc của tôi xong trong 7 ngày. Chỉ gọi khi mở mục (không vào /my-work, không số đếm). */
api.get('/my-work/vua-xong', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return { ds: viecDaXongSvc.vuaXongCuaToi(principalOf(req)) };
}));
/**
 * N142 (v34): Đã hoàn thành (30 ngày) + Lưu trữ › Công việc (`cu=1`, `tu` – `den`) — việc đã xong của tôi / người trong bộ chọn (`nguoi`, quyền như `/my-work?nguoi=`).
 * Chỉ gọi khi mở mục / tab, tìm, lọc lớp, Xem thêm (`sau`). Lọc `nhom` · `q` · `lop`.
 */
api.get('/my-work/da-xong', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const p = principalOf(req);
  const loc = { nhom: qStr(req, 'nhom'), q: qStr(req, 'q'), lop: qInt(req, 'lop'), cu: req.query.cu === '1', tu: qStr(req, 'tu'), den: qStr(req, 'den'), sau: qStr(req, 'sau'), khoa: qStr(req, 'khoa'), cn: qInt(req, 'branchId'), tabAdmin: req.query.tabAdmin === '1', loai: qStr(req, 'loai'), khung: qStr(req, 'khung'), loc: qStr(req, 'loc') };
  /* N274 (PR-59): Leader xem nhiều người — "Tất cả" (mình + mọi người trong phạm vi) · "gv" = Của GV / TVV / BPXL (người trong phạm vi, không việc quản lý). */
  const kieu = req.query.nguoi === 'tat-ca' || req.query.nguoi === 'gv' ? req.query.nguoi : null;
  if (kieu) return viecDaXongSvc.daXongPhamVi(p, kieu, loc);
  const nguoi = qInt(req, 'nguoi');
  return !nguoi || nguoi === p.userId ? viecDaXongSvc.daXongCua(p, loc) : viecDaXongSvc.daXongCuaNguoi(p, nguoi, loc);
}));
/** N251 ① (PR-38a): mở MỘT việc theo khoá dòng (chuông, `?viec=`) khi không có trong danh sách đã nạp — việc đã xong / người khác / qua tuyến; 403 · 404 khi không mở được. */
api.get('/my-work/mo', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const khoa = qStr(req, 'khoa');
  if (!khoa || khoa.length > 200) throw badRequest('Thiếu khoá việc.');
  return moViecTheoKhoa(principalOf(req), khoa);
}));
/** KC-1b (N127): { khoa, khan, khanCu } — bật / tắt Khẩn cấp việc THEO LUẬT (khoá dòng /my-work); việc giao đi `/giao-viec/:loai/:id/khan`. */
api.post('/viec-khan', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return datKhanDong(principalOf(req), (req.body ?? {}) as Record<string, unknown>);
}));
/** BO-QUA-XEP-MT: QL bỏ qua (`boQua: true`) / khôi phục (`false`) việc `moc:` — chỉ ẩn việc, không đổi lịch / PA. */
api.post('/my-work/bo-qua', requireAuth, wrap((req) => boQuaViec(principalOf(req), req.body?.key, req.body?.boQua !== false)));

/** OV-14c: hàng đợi "Chấm Speaking" của GV Speaking (panel của việc `KHOA_CHAM_SPEAKING`) — mỗi em một ô S Mock (`baiChamSpeaking`). */
api.get('/my-work/cham-speaking', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const p = principalOf(req);
  /* CV-SUA-1011: `nguoi` = QL theo dõi việc GV đó (dòng "Theo dõi · Chấm Speaking" mở thẳng hàng đợi của GV, không panel trống). */
  const nguoi = qInt(req, 'nguoi');
  /* S-CHEO-CN (chủ SP 16/11): `cn=khac` = mục "Chi nhánh khác" (chỉ tải khi mở). Theo dõi GV khác vẫn lọc theo chi nhánh người xem (`pv.branchIds`). */
  const cnKhac = req.query.cn === 'khac';
  if (!nguoi || nguoi === p.userId) return attemptSvc.baiChamSpeaking(p, undefined, null, cnKhac);
  const { pv, x } = gvDangXem(p, nguoi);
  return attemptSvc.baiChamSpeaking(p, undefined, { ai: x, cn: pv.branchIds }, cnKhac);
}));

/* OV-12h (chủ SP 14/10): bỏ hẳn Nhắc — `/my-work/nhac`, `/my-work/nhac-nhieu`, `/yeu-cau/nhac-nhieu`, `/lenh-chuyen/:id/nhac` (404). */
/* PR-S6F-b (D14): `/my-work/dem` đã bỏ — badge GV đọc `summary.overdue` của chính `/my-work` (web gộp GET đang bay, không tính `myWork` hai lần). */

// ============================================================ Mock Test

api.get('/attempts', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return attemptSvc.listAttempts(principalOf(req), {
    periodId: qInt(req, 'periodId'),
    branchId: qInt(req, 'branchId'),
    classId: qInt(req, 'classId'),
    studentId: qInt(req, 'studentId'),
    status: qStr(req, 'status'),
    need: qStr(req, 'need') as any,
    q: qStr(req, 'q'),
    scope: qScope(req),
  });
}));

/*
 * CÁC ĐƯỜNG DẪN CỐ ĐỊNH (`/attempts/xyz`) PHẢI ĐỨNG TRƯỚC `/attempts/:id`.
 * Express khớp theo thứ tự khai báo, nên đặt sau thì `:id` sẽ nuốt luôn chữ cố định —
 * request đi vào hàm chi tiết với một id không phải số.
 */

api.get('/attempts/:id', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const p = moXemCaCn(principalOf(req)), id = pInt(req, 'id'), ct = motLanTinh(() => attemptSvc.attemptDetail(p, id));
  docTruocSauCong(() => attemptSvc.cuaLuot(p, id), () => [ct, ...attemptSvc.docAttemptDetail(p, id)]);   // Đợt 28b (N437)
  return ct();
}));

/** Đợt 9: tuần chọn sẵn ở ô "Thi tuần" (hộp nhập điểm của phần đã huỷ) — chỉ gọi khi mở hộp đó. */
api.get('/attempts/:id/tuan-thi/:skill', requireAuth, wrap((req) => attemptSvc.tuanThiCuaO(principalOf(req), pInt(req, 'id'), String(req.params.skill))));

// -------------------------------------------------------------- PR-Rc2: Kế hoạch Test

api.get('/ke-hoach-test/lop', requireAuth, wrap((req) =>
  keHoachSvc.danhSachLop(principalOf(req), { branchId: cnBpxl(req, toInt(req.query?.branchId)) })));

api.get('/ke-hoach-test/ft/:classId', requireAuth, wrap((req) =>
  keHoachSvc.chiLich(principalOf(req), pInt(req, 'classId'), keHoachSvc.luoiFT(principalOf(req), pInt(req, 'classId')))));
/**
 * N201: lưới NHIỀU lớp FT một request (`?phan=3,4,…` — quy ước `taiTruocGop` như `/classes/:id/ho-so`): "Mở tất cả lớp", ngăn Xếp lịch MT, tải lại sau lưu.
 * Cùng `luoiFT` + `chiLich` như route lẻ; lớp lỗi (403 / 404) trả phần lỗi của nó, web tự gọi lẻ lớp đó. Web gửi ≤ 8 lớp / request (~11 câu mỗi lớp, trần 100 câu).
 */
api.get('/ke-hoach-test/ft', requireAuth, wrap((req) => {
  const p = principalOf(req);
  const ids = [...new Set((qStr(req, 'phan') ?? '').split(','))].map(Number);
  if (!ids.length || ids.length > 8 || ids.some((id) => !Number.isInteger(id) || id <= 0)) throw badRequest('Danh sách lớp không hợp lệ.');
  const out: Record<string, unknown> = {};
  for (const id of ids) {
    try { out[id] = { status: 200, data: keHoachSvc.chiLich(p, id, keHoachSvc.luoiFT(p, id)) }; } catch (e) {
      if (!(e instanceof HttpError)) throw e;
      out[id] = { status: e.status, error: e.message };
    }
  }
  return out;
}));

/** Đợt 50a: chương trình có môn tự đặt / 0 môn → gửi kèm bộ môn cho form ghi vi phạm (chương trình khác web tự biết). */
const monTuDat = (lop: number | null): { boMon?: string[] } => {
  const g = lop ? regularSvc.programmeOfClass(lop) : null;
  return g?.lapMoiTuan === 0 ? { boMon: g.skills } : {};
};
/** Đọc object tuần `{ listening: periodId, … }` — từng giá trị qua `toInt`, kỹ năng lạ bị bỏ. */
function tuanTheoKyNang(v: any): Record<string, number> {
  const out: Record<string, number> = {};
  if (!v || typeof v !== 'object') return out;
  for (const k of [...O_KE_HOACH, ...Object.keys(v).filter(laMonRieng)]) {   // Đợt 50a: môn tự đặt (môn có thuộc lượt không do dịch vụ kiểm); tong_hop: Pre FOU (PF6); L+S, R+W: KET / PET (MON-CT-1311)
    const n = toInt(v[k]);
    if (n) out[k] = n;
  }
  return out;
}

api.post('/ke-hoach-test/dot/kiem', requireAuth, wrap((req) => {
  const attemptId = toInt(req.body?.attemptId);
  if (!attemptId || !Array.isArray(req.body?.kyNang)) throw badRequest('Thiếu đợt hoặc kỹ năng cần kiểm.');
  const kyNang = req.body.kyNang.map((k: any) => ({ skill: String(k?.skill ?? ''), periodId: toInt(k?.periodId) }));
  if (kyNang.some((k: any) => !k.periodId)) throw badRequest('Thiếu tuần của một kỹ năng.');
  return keHoachSvc.kiemDot(principalOf(req), { attemptId, kyNang, doiSau: toInt(req.body?.doiSau) ?? undefined });
}));

api.post('/ke-hoach-test/dot', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const attemptId = toInt(req.body?.attemptId);
  if (!attemptId || !Array.isArray(req.body?.kyNang)) throw badRequest('Thiếu đợt hoặc kỹ năng cần đặt.');
  const kyNang = req.body.kyNang.map((k: any) => ({
    skill: String(k?.skill ?? ''), periodId: toInt(k?.periodId), bo: typeof k?.bo === 'boolean' ? k.bo : undefined,
    xepLai: k?.xepLai === true,   // N38 L5: Dời chọn đúng tuần đang có = xếp lại từ đầu
  }));
  const p = principalOf(req);
  return hoanTacLichSvc.emCoHoanTac(p, req.body?.hoanTac, { attemptId, chupSos: kyNang.some((k: any) => k.bo) }, () => keHoachSvc.luuLichKemGhiChu(p, ghiChuKem(req.body?.ghiChu), () => keHoachSvc.luuDot(p, {
    attemptId, kyNang, lyDoBo: req.body.lyDoBo ?? null, force: !!req.body.force, reason: req.body.reason ?? null, doiSau: toInt(req.body.doiSau) ?? undefined,
  })));
}));

/** R2 C2: Hoàn tác lần xếp lịch Test (lô / Xếp theo học viên) `{ dao: id | id[] }` — về y như trước; đổi tiếp sau đó / quá 15 phút → 409. */
api.post('/ke-hoach-test/hoan-tac', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return hoanTacLichSvc.hoanTacXep(principalOf(req), req.body?.dao);
}));

/** OV-15h2 (ý 5): ghi chú lịch thi đi kèm lần lưu lịch (`/dot`, `/xep-moi`) — một giao dịch; thiếu lớp → 400. */
function ghiChuKem(g: any) {
  if (g === undefined || g === null) return null;
  const classId = toInt(g?.classId);
  if (!classId) throw badRequest('Thiếu lớp của ghi chú.');
  return { classId, studentId: toInt(g.studentId), dot: typeof g.dot === 'string' ? g.dot : null, noiDung: g.noiDung };
}

/** Đợt 44: hộp "+ MT" — số và tuần xếp được của MT kế, MT thêm. */
api.get('/ke-hoach-test/them-mt/:studentId', requireAuth, wrap((req) => keHoachSvc.chonThemMt(principalOf(req), pInt(req, 'studentId'))));

api.post('/ke-hoach-test/xep-moi', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const studentId = toInt(req.body?.studentId);
  if (!studentId) throw badRequest('Thiếu học viên.');
  const tuan = tuanTheoKyNang(req.body?.tuan);
  const p = principalOf(req);
  const ghi = ghiChuKem(req.body?.ghiChu);
  if (req.body?.kind) {
    const classId = toInt(req.body?.classId);
    if (!classId) throw badRequest('Thiếu lớp.');
    return hoanTacLichSvc.emCoHoanTac(p, req.body?.hoanTac, { studentId }, () => keHoachSvc.luuLichKemGhiChu(p, ghi, () => keHoachSvc.xepMoiThuong(p, { classId, studentId, kind: req.body.kind, tuan, force: !!req.body.force, bo: Array.isArray(req.body?.bo) ? req.body.bo : [], lyDoBo: req.body?.lyDoBo ?? null })));
  }
  return hoanTacLichSvc.emCoHoanTac(p, req.body?.hoanTac, { studentId }, () => keHoachSvc.luuLichKemGhiChu(p, ghi, () => keHoachSvc.xepMoi(p, {
    studentId, attemptNo: toInt(req.body?.attemptNo) ?? undefined, tuan, bo: Array.isArray(req.body?.bo) ? req.body.bo : [],
    lyDoBo: req.body?.lyDoBo ?? null, force: !!req.body?.force, them: req.body?.them === true,
  })));
}));

api.post('/ke-hoach-test/hang-loat', requireAuth, wrap((req) => {
  if (!req.body?.xemTruoc) maybeSimulateSaveFailure();
  const classId = toInt(req.body?.classId);
  if (!classId) throw badRequest('Thiếu lớp.');
  /* T13b (PR-MTb): `attemptNo` = 'moi' (MT mới của từng em) hoặc số; giá trị rác → 400, không bỏ qua âm thầm. `kyNang` = kỹ năng được tick. */
  const dot = req.body?.attemptNo;
  const attemptNo = dot === 'moi' ? 'moi' as const : dot === undefined || dot === null || dot === '' ? undefined : (toInt(dot) ?? NaN);
  return keHoachSvc.xepHangLoat(principalOf(req), {
    classId, attemptNo, kind: req.body?.kind || undefined,
    kyNang: req.body?.kyNang === undefined || req.body?.kyNang === null ? undefined : req.body.kyNang,
    studentIds: Array.isArray(req.body?.studentIds) ? req.body.studentIds.map((x: any) => toInt(x)).filter(Boolean) : [],
    tuan: tuanTheoKyNang(req.body?.tuan), force: !!req.body?.force, xemTruoc: !!req.body?.xemTruoc,
    /* PR-XLMT (K4-17, T37): đợt riêng từng em (Quản lý bấm chip), kỹ năng cho thi lại, lý do. */
    dotTheoEm: req.body?.dotTheoEm && typeof req.body.dotTheoEm === 'object' ? req.body.dotTheoEm : undefined,
    thiLai: req.body?.thiLai && typeof req.body.thiLai === 'object' ? req.body.thiLai : undefined,
    lyDo: typeof req.body?.lyDo === 'string' ? req.body.lyDo : null,
    idempotencyKey: typeof req.body?.idempotencyKey === 'string' ? req.body.idempotencyKey : undefined,
  });
}));

/** N557 (lớp liên tục): công tắc "Tự xếp Checkpoint" của lớp; `dao` = Hoàn tác lần bật. */
api.put('/ke-hoach-test/cp-tu-dong', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const classId = toInt(req.body?.classId);
  if (!classId || typeof req.body?.bat !== 'boolean') throw badRequest('Thiếu lớp.');
  return keHoachSvc.datCpTuDong(principalOf(req), { classId, bat: req.body.bat, dao: toInt(req.body?.dao) });
}));
/** N557: "Xếp cả lớp theo đề xuất" của lớp liên tục; Hoàn tác ở `/ke-hoach-test/hoan-tac`. */
api.post('/ke-hoach-test/cp-ca-lop', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const classId = toInt(req.body?.classId);
  if (!classId) throw badRequest('Thiếu lớp.');
  return keHoachSvc.xepCaLopDeXuat(principalOf(req), classId);
}));

/* OV-15c: tìm lớp / học viên / email (C18), ghi chú lịch thi (C21), xuất Kế hoạch Test 13 cột (C17) + Xuất điểm Test. */
api.get('/ke-hoach-test/tim', requireAuth, wrap((req) =>
  keHoachSvc.timKeHoach(principalOf(req), { q: String(req.query?.q ?? '').slice(0, 100), branchId: toInt(req.query?.branchId) })));

api.post('/ke-hoach-test/ghi-chu', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const classId = toInt(req.body?.classId);
  if (!classId) throw badRequest('Thiếu lớp.');
  return keHoachSvc.luuGhiChu(principalOf(req), { classId, studentId: toInt(req.body?.studentId), dot: typeof req.body?.dot === 'string' ? req.body.dot : null, noiDung: req.body?.noiDung });
}));

api.get('/ke-hoach-test/ghi-chu/lich-su', requireAuth, wrap((req) => {
  const classId = toInt(req.query?.classId);
  if (!classId) throw badRequest('Thiếu lớp.');
  return keHoachSvc.lichSuGhiChu(principalOf(req), { classId, studentId: toInt(req.query?.studentId), dot: typeof req.query?.dot === 'string' ? req.query.dot : null });
}));

/** Danh sách id lớp `[1, 2]` — phần tử lạ → 400 (không bỏ qua âm thầm). */
function dsLop(v: unknown): number[] {
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v) || v.length > 200) throw badRequest('Danh sách lớp không hợp lệ.');
  const ids = v.map((x) => toInt(x));
  if (ids.some((x) => !x)) throw badRequest('Danh sách lớp không hợp lệ.');
  return [...new Set(ids as number[])];
}

api.post('/ke-hoach-test/xuat', requireAuth, wrap((req) =>
  keHoachSvc.xuatKeHoach(principalOf(req), { branchId: toInt(req.body?.branchId), classIds: dsLop(req.body?.classIds), xemTruoc: !!req.body?.xemTruoc })));

api.get('/ke-hoach-test/thuong/:classId', requireAuth, wrap((req) => {
  keHoachSvc.requireXem(principalOf(req), pInt(req, 'classId'));   // PTA rà #1987: kiểm quyền xem TRƯỚC khi quét (quét có ghi)
  regularSvc.quetCheckpoint(pInt(req, 'classId'));   // OV-6b2: lớp liên tục — Checkpoint kế tiếp cho em đã qua tuần thi
  return keHoachSvc.chiLich(principalOf(req), pInt(req, 'classId'), keHoachSvc.luoiThuong(principalOf(req), pInt(req, 'classId')));
}));

/**
 * OV-15e (C29): BỘ CHỌN THỜI GIAN CHUNG — `kieu`/`tu`/`den` (ngày) → khoảng; sai → 400. Không có `kieu` và thiếu một trong `tu`/`den` → null (đường cũ
 * giữ mặc định riêng: `tg`, `thang`, `tu` một mình của Hiệu quả PA).
 */
function khoangOf(req: Request): { tu: string; den: string } | null {
  const get = (k: string) => qStr(req, k) ?? null;
  if (!get('kieu') && !(get('tu') && get('den'))) return null;
  /* K7-15: web đảo khoảng ngược ngay khi đọc URL (`khoangTuUrl`); API vẫn 400 với `tu` > `den` gửi thẳng — không đoán ý người gọi. */
  const tuGoc = get('tu'), denGoc = get('den');
  const k = khoangTuUrl({ get }, demoToday());
  const l = loiKhoang(tuGoc && denGoc && tuGoc > denGoc ? { tu: tuGoc, den: denGoc } : k);
  if (l) throw badRequest(l);
  return { tu: k.tu, den: k.den };
}
/** Hiệu quả PA / Phân tích GV đọc theo TUẦN: Thứ Hai tuần đầu / tuần cuối của khoảng chung; không có khoảng chung → giá trị cũ. */
function tuanKhoangOf(req: Request, cu: { tu?: string | null; den?: string | null }) {
  const k = khoangOf(req);
  return k ? { tu: mondayOfDate(k.tu), den: mondayOfDate(k.den) } : cu;
}

/*
 * PHÂN TÍCH (PR-Pb, §3.3; PR-UX4) — Tổng hợp Test + SOS, Tổng hợp vấn đề HV, Hiệu quả PA, Ý thức, Bỏ quên.
 * Quyền `meeting.view` được kiểm ngay trong từng dịch vụ (`phanTich/phamVi.ts` cho các đường mới).
 */
const filterTongHopOf = (req: Request) => ({
  branchId: qInt(req, 'branchId') ?? null, ct: chuongTrinhTuThamSo(qStr(req, 'ct')),
  soTuan: khoangTuThamSo(qStr(req, 'tg')), classId: qInt(req, 'lop') ?? null,
  theo: (THEO_DONG as readonly string[]).includes(qStr(req, 'theo') ?? '') ? (qStr(req, 'theo') as TheoDong) : 'tuan',
  ...khoangOf(req),
});
api.get('/phan-tich/tong-hop', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const p = principalOf(req), rong = xemTestSos(p), f = filterTongHopOf(req);
  return tongHopSvc.tongHop(rong, f, undefined, p);
}));
api.get('/phan-tich/tong-hop/o', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const p = principalOf(req);
  return tongHopSvc.oTongHop(xemTestSos(p), {
    ...filterTongHopOf(req), khoa: qStr(req, 'khoa') ?? '', cot: qStr(req, 'cot') ?? '',
  }, p);
}));
/* Xuất Excel kết quả Test (PR-XUAT, YC-13.9): xem trước (GET, không ghi) và xuất (POST, ghi nhật ký `mt.xuat_excel`) cùng một hàm lọc. */
api.get('/xuat-mt/xem-truoc', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const f = docBoLocXuatMt(req.query as Record<string, unknown>);
  if (typeof f === 'string') { xuatMtSvc.chanKhongPhamVi(principalOf(req)); throw badRequest(f); }   // PR-24 (K11-03): 403 trước 400
  return xuatMtSvc.xemTruoc(principalOf(req), f);
}));
api.post('/xuat-mt', requireAuth, wrap((req) => {
  const f = docBoLocXuatMt((req.body ?? {}) as Record<string, unknown>);
  if (typeof f === 'string') throw badRequest(f);
  return xuatMtSvc.xuatExcel(principalOf(req), f);   // KHOI-DONG-LANH: web dịch bảng (`dichSheetXuat`), máy chủ không mang từ điển Anh
}));
/* Hiệu quả PA (PR-UX4; PR-Pb2-a): PA GV thêm / PA theo quy chế. `gv`, `tu`, `den` — tên CHỐT trong Hợp đồng a↔b; `tu`/`den` thắng `tg`. */
const filterHieuQuaPaOf = (req: Request) => ({
  branchId: qInt(req, 'branchId') ?? null, ct: chuongTrinhTuThamSo(qStr(req, 'ct')),
  classId: qInt(req, 'lop') ?? null, soTuan: khoangTuThamSo(qStr(req, 'tg')),
  gv: qStr(req, 'gv') ?? null, ...tuanKhoangOf(req, { tu: qStr(req, 'tu') ?? null, den: qStr(req, 'den') ?? null }),
});
api.get('/phan-tich/hieu-qua-pa', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return hieuQuaPaSvc.hieuQuaPa(principalOf(req), filterHieuQuaPaOf(req));
}));
api.get('/phan-tich/hieu-qua-pa/o', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return hieuQuaPaSvc.oHieuQuaPa(principalOf(req), {
    ...filterHieuQuaPaOf(req), dong: qStr(req, 'dong') ?? '', cot: qStr(req, 'cot') ?? '',
  });
}));
/* 39c: Kỹ năng và phương án (thay khối "PA nào hiệu quả") — cùng bộ lọc với Hiệu quả PA; quyền thật của người gọi, không mở thêm cho Xếp lịch. */
api.get('/phan-tich/ky-nang-pa', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  attemptSvc.batDiemGon();   // Đợt 48 lượt 2: bảng chỉ đếm từ điểm, không hiện ô điểm chi tiết
  return kyNangPaSvc.kyNangPa(principalOf(req), filterHieuQuaPaOf(req));
}));
api.get('/phan-tich/ky-nang-pa/o', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return kyNangPaSvc.oKyNangPa(principalOf(req), {
    ...filterHieuQuaPaOf(req), kn: qStr(req, 'kn') ?? '', dong: qStr(req, 'dong') ?? '', cot: qStr(req, 'cot') ?? '',
  });
}));
/* Ý thức & Phối hợp (PR-UX4): Học viên cần chú ý + Lớp nhiều vi phạm. Kỳ = từ đầu khoảng `tg` đến hôm nay. */
const filterYThucPhanTichOf = (req: Request) => ({
  branchId: qInt(req, 'branchId') ?? null, ct: null, classId: qInt(req, 'lop') ?? null,   // PR-Pb2-a (Q2): Ý thức luôn gộp hai khung — bỏ qua `ct`
  from: khoangOf(req)?.tu ?? tuDauKhoang(demoToday(), khoangTuThamSo(qStr(req, 'tg'))), to: khoangOf(req)?.den ?? demoToday(),
});
api.get('/phan-tich/y-thuc', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return yThucPhanTichSvc.yThucPhanTich(principalOf(req), filterYThucPhanTichOf(req));
}));
api.get('/phan-tich/y-thuc/o', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return yThucPhanTichSvc.oYThucPhanTich(principalOf(req), {
    ...filterYThucPhanTichOf(req), dong: qStr(req, 'dong') ?? '', cot: qStr(req, 'cot') ?? '',
  });
}));
/* PR-Pb2-b: bảng Phân tích giáo viên (Q30-5, Q31-9) + panel Chấm điểm của một GV. `cn`, `gv` số nguyên dương; khoảng `tu`/`den` (Thứ Hai) hoặc `thang`. */
const filterPtGvOf = (req: Request) => ({
  cn: soDuong(req.query.cn, 'cn'), ct: khungPtGvTuThamSo(qStr(req, 'ct')), v2: qStr(req, 'v2') === '1',
  ...(qStr(req, 'kieu') ? { ...tuanKhoangOf(req, {}), thang: null } : { tu: qStr(req, 'tu') ?? null, den: qStr(req, 'den') ?? null, thang: qStr(req, 'thang') ?? null }),
});
api.get('/phan-tich/giao-vien', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return giaoVienPtSvc.phanTichGiaoVien(principalOf(req), filterPtGvOf(req));
}));
/* Phân tích V2 · PR-5: sheet "Danh sách" của Excel Giáo viên — mọi bài / việc trong kỳ của mọi người (chỉ gọi lúc bấm Xuất). */
api.get('/phan-tich/giao-vien/danh-sach', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return giaoVienPtSvc.danhSachSoGv(principalOf(req), filterPtGvOf(req));
}));
/* OV-15e (C30): panel một chỉ số khác Chấm điểm của một GV — `cot` = ket-qua:<kỹ năng> · tien-bo · ghi-pa · vi-pham · pa-hieu-qua. */
api.get('/phan-tich/giao-vien/o', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  /* Sổ nghĩa vụ (PR-2): `gv=0` = dòng "Chưa phân công" của bảng. */
  const gv = req.query.gv === '0' ? 0 : soDuong(req.query.gv, 'gv');
  if (gv == null) throw badRequest('Thiếu giáo viên.');
  return giaoVienPtSvc.oChiSoGv(principalOf(req), { ...filterPtGvOf(req), gv, cot: qStr(req, 'cot') ?? '' });
}));
/* BẢNG VẬN HÀNH (spec tuyến quá hạn mục 6, mockup v32): khoảng chung `kieu`/`tu`/`den` (vắng = các tuần của tháng hiện tại, N122 ①); `cn` vắng = mọi chi nhánh
   trong phạm vi. Panel việc: `nguoi` = người · 0 = chưa có người giữ · vắng = Đang quá hạn cả phạm vi. */
const filterVhOf = (req: Request) => {
  const k = khoangOf(req) ?? khoangChiNhanhMacDinh(demoToday());
  return { cn: soDuong(req.query.cn, 'cn'), tu: k.tu, den: k.den };
};
api.get('/phan-tich/van-hanh', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return vanHanhSvc.bangVanHanh(principalOf(req), filterVhOf(req));
}));
api.get('/phan-tich/van-hanh/viec', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return vanHanhSvc.viecVanHanh(principalOf(req), { ...filterVhOf(req), nguoi: req.query.nguoi === '0' ? 0 : soDuong(req.query.nguoi, 'nguoi') });
}));
/* OV-15e: Báo cáo (C24–C26) + Kết quả thi (C27) — bộ chọn thời gian chung (`kieu`/`tu`/`den`; vắng = 2 tuần vừa qua). */
const filterBaoCaoOf = (req: Request) => {
  const k = khoangOf(req) ?? khoangTuUrl({ get: () => null }, demoToday());
  return { branchId: qInt(req, 'branchId') ?? null, ct: chuongTrinhTuThamSo(qStr(req, 'ct')), classId: qInt(req, 'lop') ?? null, tu: k.tu, den: k.den };
};
api.get('/phan-tich/bao-cao/ket-qua-mt', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return baoCaoSvc.ketQuaMt(principalOf(req), filterBaoCaoOf(req));
}));
api.get('/phan-tich/bao-cao/o', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return baoCaoSvc.oBaoCao(principalOf(req), { ...filterBaoCaoOf(req), o: qStr(req, 'o') ?? '' });
}));
api.get('/phan-tich/ket-qua-thi', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const f = filterBaoCaoOf(req);
  if (qStr(req, 'loai') === 'thi-that') return ketQuaThiSvc.ketQuaThiThatKq(principalOf(req), f);
  const kq = qStr(req, 'kq');
  return ketQuaThiSvc.ketQuaMockKq(principalOf(req), {
    ...f, xep: qStr(req, 'xep') === 'sos' ? 'sos' : 'lop', kq: kq === 'dat' || kq === 'chua-dat' || kq === 'chua-du' ? kq : null,
  });
}));
/* PR-4 THI-THAT: tab Thi thật — danh sách + Exceed / Đạt / Fail (Tổng · Từng kỹ năng · Theo GV cho QL / QT / CX) · panel ô số (`o`, xem `oThiThat`). */
api.get('/phan-tich/thi-that', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return thiThatTkSvc.thiThatTab(principalOf(req), filterBaoCaoOf(req));
}));
api.get('/phan-tich/thi-that/o', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const o = qStr(req, 'o') ?? '';
  /* GD-12b-a: ô "Sắp thi · còn SOS" (hiện trạng, không theo kỳ) — `sap-thi[:mức]`. */
  return o.startsWith('sap-thi') ? oSapThiSos(principalOf(req), { ...filterBaoCaoOf(req), o }) : thiThatTkSvc.oThiThat(principalOf(req), { ...filterBaoCaoOf(req), o });
}));
/* V8-PT-2: panel thẻ chỉ số Kết quả Test — `o` = luot · dat · chua-dat · chua-du · sos1-3 (Mock) | luot · dat · chua-dat · chua-chon (Thi thật). */
api.get('/phan-tich/ket-qua-thi/o', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return ketQuaThiSvc.oKetQuaThi(principalOf(req), { ...filterBaoCaoOf(req), loai: qStr(req, 'loai') === 'thi-that' ? 'thi-that' : 'mock', o: qStr(req, 'o') ?? '' });
}));

/** Việc sinh ra từ dữ liệu — tự hết khi nguồn được xử lý, không có nút đóng giả. */
api.get('/signals', requireAuth, wrap((req) => signalsFor(principalOf(req), {
  branchId: toInt(req.query?.branchId), periodId: toInt(req.query?.periodId),
})));

/** Đổi TUẦN kế hoạch — chỉ Quản lý. */
api.post('/attempts/:id/week', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const periodId = toInt(req.body?.periodId);
  if (!periodId) throw badRequest('Cần chọn tuần.');
  return attemptSvc.setPlanningWeek(principalOf(req), pInt(req, 'id'), periodId, req.body?.reason,
    { force: req.body?.force === true });
}));

/** PR-LM (Q-0310-1): "Huỷ lịch" một lượt = bỏ tuần, giữ lượt — các kỹ năng chưa thi về "Chưa xếp lịch". Lý do tuỳ chọn (T7). */
api.post('/attempts/:id/bo-tuan', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return skillScheduleSvc.boTuanLuot(principalOf(req), pInt(req, 'id'), { lyDo: typeof req.body?.lyDo === 'string' ? req.body.lyDo : null });
}));

/** PR-MTa (T2): Quản lý khôi phục kết quả MT đã huỷ do dời vượt `{ lyDo? }`. */
api.post('/attempts/:id/khoi-phuc-ket-qua', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return ketQuaHuySvc.khoiPhucKetQua(principalOf(req), pInt(req, 'id'), { lyDo: typeof req.body?.lyDo === 'string' ? req.body.lyDo : null });
}));

/** Đánh dấu một kỹ năng đánh giá là ngoài phạm vi yêu cầu của lượt này, hoặc bỏ đánh dấu. */
api.post('/attempts/:id/skills/:skill/skip', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return attemptSvc.setSkillSkip(principalOf(req), pInt(req, 'id'), String(req.params.skill),
    req.body?.skipped !== false, req.body?.reason, { xoaDiem: req.body?.xoaDiem === true });
}));

/** Chủ SP 06/11: "Xoá" một MT — mọi kỹ năng ra khỏi đợt (tuần giữ), ô "Đã xoá" + Khôi phục. */
api.post('/attempts/:id/xoa', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return attemptSvc.xoaLuot(principalOf(req), pInt(req, 'id'));
}));

/** PR-MTGON: Khôi phục MT — kỹ năng đã xoá / huỷ của lượt về đợt, một lần. `{ kyNang? }` (Hoàn tác của Xoá): chỉ các kỹ năng đó. */
api.post('/attempts/:id/dua-lai-ca-luot', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const kn = req.body?.kyNang;
  if (kn !== undefined && kn !== null && !(Array.isArray(kn) && kn.every((x: unknown) => typeof x === 'string'))) throw badRequest('Kỹ năng không hợp lệ.');
  return attemptSvc.duaLaiCaLuot(principalOf(req), pInt(req, 'id'), kn ?? null);
}));

/*
 * LỊCH THI RIÊNG TỪNG KỸ NĂNG (mục 10.1). Ba thao tác, ba câu hỏi khác nhau:
 * thi tuần nào · đã thi hay vắng · hạn chấm là ngày nào.
 *
 * Mỗi đường đi qua đúng hàm nghiệp vụ của nó, nên ràng buộc thứ tự đợt, quyền theo lớp và
 * nhật ký giữ nguyên dù người dùng vào từ màn chi tiết, bảng điểm hay panel Lịch Mock Test.
 */
api.post('/attempts/:id/skills/:skill/week', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const periodId = toInt(req.body?.periodId);
  if (!periodId) throw badRequest('Cần chọn tuần Test cho kỹ năng này.');
  /*
   * ĐƯỜNG NÀY LÀ DỜI CHỦ ĐỘNG. Dời vì em vắng đi qua `/attempts/:id/absence-move` — ở đó mới
   * có bộ đếm, người duyệt và hạn trả lời (mục 10.6).
   */
  const p = principalOf(req), attemptId = pInt(req, 'id');
  /* Đợt 63c (K5): web xin `hoanTac` → trả kèm `dao`, Hoàn tác ở `/ke-hoach-test/hoan-tac` như hộp dời MT. */
  return hoanTacLichSvc.emCoHoanTac(p, req.body?.hoanTac, { attemptId }, () => skillScheduleSvc.setSkillWeek(p, attemptId, String(req.params.skill), periodId, {
    reason: req.body?.reason ?? null,
    /* Chỉ vượt được CẢNH BÁO (hai đợt cách nhau một tuần), không vượt được ràng buộc thứ tự. */
    force: req.body?.force === true,
  }));
}));

api.post('/attempts/:id/skills/:skill/deadline', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const p = principalOf(req), attemptId = pInt(req, 'id');
  return hoanTacLichSvc.emCoHoanTac(p, req.body?.hoanTac, { attemptId }, () => skillScheduleSvc.setSkillDeadline(p, attemptId, String(req.params.skill),
    req.body?.deadline ?? null, req.body?.reason ?? null));
}));

/*
 * VẮNG (N38): gõ "-" / nút Vắng đi `saveScore` / `bao-vang`; chọn tuần = xếp lại đi `/ke-hoach-test/dot`. Còn `restore` cho lớp thường (dữ liệu
 * "đã huỷ" cũ). Gỡ `absence-move`, `khoi-phuc-chua-xep`, `xin-doi`, `khong-mock-lai` — web không còn gọi (Dời thay cả bốn).
 */
api.post('/attempts/:id/skills/:skill/restore', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const periodId = toInt(req.body?.periodId);
  if (!periodId) throw badRequest('Khôi phục thì phải đặt luôn tuần mới — không để kỹ năng treo không lịch.');
  return absenceSvc.restoreCancelledSkill(principalOf(req), pInt(req, 'id'), String(req.params.skill), periodId, {
    reason: req.body?.reason ?? null,
  });
}));

/** PR-XLMT (T38, K4-28) · N38: Báo vắng FT — ghi "-" mọi ô của kỹ năng + chốt ngay (lần 1 dời tuần sau tuần thi, lần 2 huỷ, MT cũ Không dự thi). */
api.post('/attempts/:id/skills/:skill/bao-vang', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return absenceSvc.baoVang(principalOf(req), pInt(req, 'id'), String(req.params.skill), typeof req.body?.lyDo === 'string' ? req.body.lyDo : null, undefined,
    req.body?.diemLucMo && typeof req.body.diemLucMo === 'object' ? req.body.diemLucMo : undefined);   // Đợt 71e
}));

/** NHAP-DIEM-a/b: Huỷ điểm / Khôi phục MỘT kỹ năng — `{ huy: boolean (mặc định true), lyDo? }`, một đường cho Mock / MT0 / lớp thường (`huyDiemKn`). */
api.post('/attempts/:id/skills/:skill/huy-diem', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return absenceSvc.huyDiemKn(principalOf(req), pInt(req, 'id'), String(req.params.skill), req.body?.huy !== false,
    typeof req.body?.lyDo === 'string' ? req.body.lyDo : null);
}));

api.post('/attempts/:id/deadline', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const p = principalOf(req), attemptId = pInt(req, 'id');
  return hoanTacLichSvc.emCoHoanTac(p, req.body?.hoanTac, { attemptId }, () => attemptSvc.setDeadlineOverride(p, attemptId,
    req.body?.deadline ?? null, req.body?.reason));
}));


api.post('/attempts/:id/reopen', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  /* PR-OV4a: Khôi phục lượt — `banId` chọn bản huỷ khi có > 1 (mặc định mới nhất). */
  const banId = req.body?.banId;
  if (banId != null && !Number.isInteger(banId)) throw badRequest('Bản huỷ không hợp lệ.');
  return attemptSvc.reopenAttempt(principalOf(req), pInt(req, 'id'), { banId: banId ?? null });
}));

/**
 * Ghi điểm MỘT kỹ năng. Payload KHÔNG nhận trường lịch nào — quyền nhập điểm không kèm
 * quyền đổi tuần MT.
 */
/** Rà chặn cứng ④ (rà #2602): Hoàn tác lần sửa điểm đè vừa lưu (`dao`) — người vừa lưu, trong `HOAN_TAC_PHUT`, chỉ khi lần đó không có hệ quả ngoài ô. */
api.post('/diem/hoan-tac', requireAuth, wrap((req) => hoanTacDiemSvc.hoanTacSuaDiem(principalOf(req), req.body?.dao)));
api.put('/attempts/:id/scores/:skill', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const skill = String(req.params.skill);
  if (!(ENTRY_SKILLS as readonly string[]).includes(skill)) throw badRequest('Kỹ năng không hợp lệ.');
  const b = req.body ?? {};
  const p = principalOf(req), kq = attemptSvc.saveScore(p, pInt(req, 'id'), skill, {
    rawScore: b.rawScore, rawTotal: b.rawTotal,
    criteria: b.criteria, resultDate: b.resultDate, note: b.note,
    /* T10 (PR-MTa): band trực tiếp (L/R thay số câu, W1/W2/S thay 4 tiêu chí) — `saveScore` kiểm bậc 0.5, không cả hai. */
    band: b.band,
    /* RB-5 — lý do hiệu chỉnh khi sửa ô đã có điểm; máy chủ tự quyết khi nào bắt buộc. */
    lyDo: b.lyDo,
    /* Dấu '-' "không có bài" (PR-G) — chỉ nhận đúng true/false, không hiểu chuỗi lạ thành lệnh. */
    noShow: b.noShow === true ? true : b.noShow === false ? false : undefined,
    /* PR-HSM: nhận xét W/S + GV chấm Speaking — máy chủ kiểm lại mọi luật trong `saveScore`. */
    nhanXet: b.nhanXet, gvCham: b.gvCham,
    /* OV-12b: nhóm nguyên nhân (ô MT dưới kỳ vọng) — `saveScore` kiểm mã (thiếu chỉ nhắc — LUAT-NX-MT). */
    nhomNguyenNhan: b.nhomNguyenNhan,
    /* Chấm trùng (PTA 30/11): điểm ô lúc mở — `saveScore` kiểm kiểu, khác điểm người khác vừa nhập → hỏi. */
    diemLucMo: b.diemLucMo,
    diemLucMoKia: b.diemLucMoKia && typeof b.diemLucMoKia === 'object' ? b.diemLucMoKia : undefined,
    nhanXetLucMo: b.nhanXetLucMo,   // Đợt 71e
    tuanThi: b.tuanThi,   // Đợt 9: phần đã huỷ — tuần HV thi thật
  }, undefined, { hang: qInt(req, 'hang') ?? null, hoanTacXoa: true });   // TOC-PUT: `?hang=<lớp của lưới>` → trả kèm hàng lưới vừa lưu
  const viecSinh = sosVuaRa(p);
  return viecSinh.length ? { ...kq, viecSinh } : kq;   // 43c (N499 ⑧)
}));

/** LG-5c: "GV chấm S" đầu cột lưới FT — người xem × lớp × đợt, nhớ ở máy chủ (`gv: null` = xoá về mặc định). */
api.put('/cham/gv-cham-cot', requireAuth, wrap((req) => gvChamCotSvc.ghiGvChamCot(principalOf(req), req.body ?? {})));

/** OV-13k: "Nhận xét GV phụ trách" + nhóm nguyên nhân ô Speaking Mock chấm chéo — GV phụ trách S của lớp, GVCN, Quản lý; không đụng điểm. */
api.put('/attempts/:id/scores/speaking/phu-trach', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const b = req.body ?? {};
  return attemptSvc.luuNhanXetPhuTrach(principalOf(req), pInt(req, 'id'), { nhanXetPhuTrach: b.nhanXetPhuTrach, nhomNguyenNhan: b.nhomNguyenNhan, nhanXetLucMo: b.nhanXetLucMo });
}));

/**
 * MỘT CỬA CHO BẢNG CHẤM (spec §3.5): máy chủ chọn đúng bảng theo loại lớp, giao diện không phải đoán. Mở
 * `/nhap-diem/:id` của một lớp thường thì đây là chỗ trả về lưới lớp thường.
 */
api.get('/classes/:classId/cham', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const tvv = qStr(req, 'tvv');   // LOC-TVV: chỉ khi Lịch Test gửi — nơi khác mở lưới không lọc
  const p = principalOf(req), id = pInt(req, 'classId');
  const o = { periodId: qInt(req, 'periodId') ?? null, kind: qStr(req, 'kind') ?? null, tvv: tvv ? chamSvc.tvvLoc(p, tvv) : null };
  const bang = motLanTinh(() => chamSvc.chamSheet(p, id, o));
  docTruocSauCong(() => chamSvc.cuaCham(p, id, o), () => [bang, ...chamSvc.docChamSheet(p, id, o)]);
  return bang();
}));

/** PR-DL — Điểm theo lớp: các lượt của lớp (mã `mt:<n>` / `thuong:<kind>` / OV-6b2 `cp:<n>`) + lượt mở sẵn. */
api.get('/classes/:classId/diem-theo-luot', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  regularSvc.quetCheckpoint(pInt(req, 'classId'));   // OV-6b2: lớp liên tục — Checkpoint kế tiếp cho em đã qua tuần thi
  const p = principalOf(req), id = pInt(req, 'classId'), ds = motLanTinh(() => diemTheoLuotSvc.danhSachLuot(p, id));
  docTruocSauCong(() => diemTheoLuotSvc.cuaDsLuot(p, id), () => [ds, ...diemTheoLuotSvc.docDanhSachLuot(p, id)]);
  return ds();
}));

/** PR-DL — bảng cả lớp của một lượt. Mã sai dạng/sai loại lớp → 400; lớp chưa có lượt đó → 404. Ghi điểm vẫn qua PUT /attempts/:id/scores/:skill. */
api.get('/classes/:classId/diem-theo-luot/:luot', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const p = principalOf(req), id = pInt(req, 'classId'), ma = String(req.params.luot), bang = motLanTinh(() => diemTheoLuotSvc.bangTheoLuot(p, id, ma));
  docTruocSauCong(() => diemTheoLuotSvc.cuaBangLuot(p, id, ma), () => [bang, ...diemTheoLuotSvc.docBangTheoLuot(p, id, ma)]);
  return bang();
}));

/** LG-13 (H1, H2): "Bạn đã ghi" của cả lớp — `?dot=` (Báo cáo PH) hoặc `?tu=&den=` (bàn giao); web gọi khi mở panel viết Báo cáo PH / bàn giao, một lần cho lớp. */
api.get('/classes/:classId/chu-da-ghi', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return chuDaGhiLop(principalOf(req), pInt(req, 'classId'), { tu: req.query.tu, den: req.query.den, dot: req.query.dot });
}));
/** BAO-CAO-PH: tab Báo cáo PH của hồ sơ lớp — bảng em × phần (một lớp × một đợt), panel một phần, lưu một (đợt, em, phần). */
api.get('/classes/:classId/bao-cao-ph', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return baoCaoPhSvc.trangBaoCaoPh(principalOf(req), pInt(req, 'classId'), typeof req.query.dot === 'string' ? req.query.dot : null);
}));
/** N587: chữ cụm "Tham khảo" ở ô viết từng kỹ năng — cả lớp cả kỳ, web gọi khi mở cụm lần đầu. */
api.get('/classes/:classId/bao-cao-ph/tham-khao', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return baoCaoPhSvc.thamKhaoBaoCaoPh(principalOf(req), pInt(req, 'classId'), typeof req.query.dot === 'string' ? req.query.dot : null);
}));
api.get('/classes/:classId/bao-cao-ph/phan', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return baoCaoPhSvc.phanBaoCaoPh(principalOf(req), pInt(req, 'classId'), typeof req.query.dot === 'string' ? req.query.dot : null, String(req.query.phan ?? ''));
}));
/** N172: lịch sử một ô (đợt, em, phần) — web đọc khi mở mục Lịch sử của form. */
/* Đợt 32b (N459): người viết một cột / riêng một HV. GET ?dot=&phan=&em= → danh sách chọn; POST { dot, phan, studentId?, userId | null, nguoiCu } hoặc { dot, hoanTac: luot } → { luot }. */
api.get('/classes/:classId/bao-cao-ph/nguoi', requireAuth, wrap((req) => chonNguoiViet(principalOf(req), pInt(req, 'classId'), qStr(req, 'dot'), qStr(req, 'phan') ?? '', qInt(req, 'em') ?? null)));
api.post('/classes/:classId/bao-cao-ph/nguoi', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return doiNguoiViet(principalOf(req), pInt(req, 'classId'), req.body ?? {});
}));
api.get('/classes/:classId/bao-cao-ph/lich-su', requireAuth, wrap((req) => baoCaoPhSvc.lichSuBaoCaoPh(principalOf(req), pInt(req, 'classId'),
  typeof req.query.dot === 'string' ? req.query.dot : null, String(req.query.phan ?? ''), toInt(req.query.em))));
/** BAO-CAO-PH b: Excel một lớp (`em` vắng) hoặc một em — QL, Admin, TVV. BCPH-PDF: `kieu=pdf` → nội dung từng em, web dựng PDF. */
api.get('/classes/:classId/bao-cao-ph/xuat', requireAuth, wrap((req) => xuatBaoCaoPhSvc.xuatLopBaoCaoPhDich(principalOf(req), pInt(req, 'classId'),
  typeof req.query.dot === 'string' ? req.query.dot : null, toInt(req.query.em), req.query.kieu === 'pdf' ? 'pdf' : 'xlsx', req.query.diem !== '0', req.query.goc === '1')));   // diem=0: không ghi điểm cả tệp · goc=1 (N120): bản gốc, không dịch
/** BC-DOT-QL: QL / Quản trị / Admin bỏ hoặc thêm đợt Báo cáo PH (một lớp hoặc nhiều lớp cùng chi nhánh); Hoàn tác = khôi phục / xoá. */
api.get('/bao-cao-ph/lop', requireAuth, wrap((req) => ({ rows: baoCaoPhSvc.lopChoQuyetDot(principalOf(req), qInt(req, 'branchId') ?? 0) })));
api.post('/bao-cao-ph/dot', requireAuth, wrap((req) => {
  const p = principalOf(req), r = doiDotBaoCaoPh(p, req.body ?? {});
  /* 43c: "Xem việc" cho lớp đang đứng (lớp đầu của lần gửi). */
  const lop = req.body?.viec === 'them' && 'ma' in r ? r.ma?.[0] : null;
  return lop ? { ...r, viecSinh: bcPhVuaMo(p, lop.classId, lop.ma) } : r;
}));
/* N234 PR-C: Admin theo dõi Báo cáo PH — panel đợt + chi tiết lớp (nạp khi bấm; ngoài chi nhánh / GV → 403). */
api.get('/bao-cao-ph/theo-doi/:key', requireAuth, wrap((req) => panelDotBc(principalOf(req), String(req.params.key))));
api.get('/bao-cao-ph/theo-doi/:key/lop/:classId', requireAuth, wrap((req) => chiTietLopDotBc(principalOf(req), String(req.params.key), pInt(req, 'classId'))));
api.put('/classes/:classId/bao-cao-ph', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return baoCaoPhSvc.luuBaoCaoPh(principalOf(req), pInt(req, 'classId'), req.body ?? {});
}));
/* BO-BAO-CAO-PH (chủ SP 26/11): Head / Quản trị / Admin bỏ / khôi phục Báo cáo PH của một em trong một đợt. */
api.post('/classes/:classId/bao-cao-ph/bo-em', requireAuth, wrap((req) => baoCaoPhSvc.boEmBaoCaoPh(principalOf(req), pInt(req, 'classId'), req.body ?? {})));


/**
 * Lịch Test (PR-UX1) — MỘT lời gọi đủ cho màn: dải số, Nợ tuần trước, mỗi lớp một hàng. Không truyền tuần thì theo vai
 * (`ngayMoTest`, N471). `phamVi` = "Lớp tôi dạy" (`cua-toi`) / "Tất cả" (`tat-ca`); `classId` = đang lọc một lớp.
 * 40a-1: `den` = vào bằng một lớp, trang vẫn đủ lớp (web gửi `den`; `classId` giữ cho đường gọi cũ).
 */
api.get('/cham/lich-test', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const p = principalOf(req), periodId = qInt(req, 'periodId'), pv = qStr(req, 'phamVi'), cn = cnBpxl(req, qInt(req, 'branchId')), o = {
    phamVi: pv === 'cua-toi' || pv === 'tat-ca' ? pv : null, classId: qInt(req, 'classId') ?? null, den: qInt(req, 'den') ?? null, tvv: chamSvc.tvvLoc(p, qStr(req, 'tvv')),
  } as const;
  return periodId ? chamSvc.lichTest(p, periodId, cn, demoToday(), o) : chamSvc.lichTestMoSan(p, cn, demoToday(), o);
}));

/** 40a-1 (N484, N494): khối Thiếu điểm — quyền ở `lopXemThieuDiem` (Head, GĐCN, Admin, Quản trị; GVCN lớp mình), `classId` ngoài quyền → 403. */
api.get('/cham/thieu-diem', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const p = principalOf(req);
  return thieuDiemSvc.thieuDiem(p, { branchId: cnBpxl(req, qInt(req, 'branchId')), classId: qInt(req, 'classId') ?? null, tvv: chamSvc.tvvLoc(p, qStr(req, 'tvv')) });
}));

/** 41a (N484): bài quá 30 ngày chưa chấm — Lưu trữ › Công việc và cuối khối Thiếu điểm. Phạm vi từng vai ở `dsBaiQuaHan30`, ngoài phạm vi thì rỗng. */
api.get('/cham/qua-30-ngay', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return dsBaiQuaHan30(principalOf(req), { branchId: cnBpxl(req, qInt(req, 'branchId')), classId: qInt(req, 'classId') ?? null, tvv: chamSvc.tvvLoc(principalOf(req), qStr(req, 'tvv')), khoi: qStr(req, 'khoi') === '1' }, qStr(req, 'rows') === '1');
}));

/** UX-2 (1): ô "Quá hạn chấm" của Lịch Test — `{ n, lop, khac, tieuDe }` từ `oQuaHanCham`; `?rows=1` thêm danh sách (panel `SoLieuO`, cùng hàm). */
api.get('/cham/lich-test/qua-han', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const pv = qStr(req, 'phamVi');
  const khung = qStr(req, 'khung');   // OV-14b: khung đang xem của Lịch Test
  return chamSvc.dsQuaHanCham(principalOf(req), {
    branchId: qInt(req, 'branchId'), phamVi: pv === 'cua-toi' || pv === 'tat-ca' ? pv : null, classId: qInt(req, 'classId') ?? null,
    khung: khung === 'ft' || khung === 'thuong' ? khung : null, tvv: chamSvc.tvvLoc(principalOf(req), qStr(req, 'tvv')),
  }, demoToday(), qStr(req, 'rows') === '1');
}));

// ============================================================ Lớp (Học viên lấy lớp làm gốc)

api.get('/classes', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  if (qStr(req, 'gon') === '1') return classSvc.lopGon(principalOf(req), qInt(req, 'branchId'));   // OV6-DOC-CHON: ô chọn lớp
  return classSvc.listClassSummaries(principalOf(req), {
    branchId: qInt(req, 'branchId'),
    q: qStr(req, 'q'),
    scope: qScope(req),
  });
}));

/** SV-LOP (C19): việc theo em của hồ sơ lớp — từng việc của `/my-work`, việc của người xem trước (`viecTheoEm.ts`). */
api.get('/classes/:id/viec-theo-em', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return viecTheoEmCuaLop(principalOf(req), pInt(req, 'id'), { chiToi: qStr(req, 'chi') === 'toi' });
}));
/** 41c: việc đã xong của lớp trong 4 tuần — chỉ gọi khi tắt "Chưa làm" ở cột Công việc. */
api.get('/classes/:id/viec-da-xong', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return viecXongCuaLop(principalOf(req), pInt(req, 'id'));
}));

/** UI-HO-SO-LOP (C17): nhận xét + đề xuất bước tiếp của GVCN khi đánh giá đầu ra lớp thường (`danhGiaDauRa.ts`). */
api.get('/classes/:id/danh-gia-dau-ra', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return xemDanhGiaDauRa(principalOf(req), pInt(req, 'id'));
}));
api.put('/classes/:id/danh-gia-dau-ra/:studentId', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return ghiDanhGiaDauRa(principalOf(req), pInt(req, 'id'), pInt(req, 'studentId'), req.body ?? {});
}));

/** Danh sách học viên của lớp — chỉ gọi khi người dùng mở rộng lớp đó. */
api.get('/classes/:id/roster', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  if (qStr(req, 'chiId') === '1') return classSvc.rosterIds(principalOf(req), pInt(req, 'id'));   // id + tên cho Trước/Sau (PR-TD2-b)
  docTruoc(classSvc.docClassRoster(principalOf(req), pInt(req, 'id'), qStr(req, 'q')));
  return rosterTrang(principalOf(req), pInt(req, 'id'), qStr(req, 'q'));
}));
/*
 * Đợt 42b (thay AUDIT-1611 gói 13): lớp FT — bảng Mock Test đọc mọi MT đã tới tuần của HV từ `timeline`. Bỏ lượt đã huỷ, lượt tuần sau, trường bảng không đọc
 * và trường rỗng để JSON nhẹ (web đọc thiếu = rỗng). Lớp thường giữ đủ (bảng điểm lớp thường đọc cả tiến trình). 0 câu thêm.
 */
const TL_BO = new Set(['cycleSeq', 'route', 'ratios', 'passedCount', 'failedCount', 'caseStatus', 'overdueSkills']);
const tlGon = (x: any) => Object.fromEntries(Object.entries(x).filter(([k, v]) => !TL_BO.has(k) && v !== null && v !== false && !(typeof v === 'object' && !Object.keys(v as object).length)));
function rosterTrang(p: Principal, classId: number, q?: string, rows: any[] = classSvc.classRoster(p, classId, q)) {
  if (!bangLop().get(classId)?.isFastTrack) return rows;
  const tuanNay = mondayOf(demoToday());
  return rows.map((r: any) => ({ ...r, timeline: r.timeline.filter((x: any) => x.status !== 'cancelled' && (x.weekStart ?? '') <= tuanNay).map((x: any) => ({ cho: [], myPending: [], ...tlGon(x) })) }));
}

/** N359 ③: nhóm "HV cũ" cuối bảng HV — GV, GVCN đang dạy lớp. */
const hvCuTrang = (p: Principal, classId: number) => rosterTrang(p, classId, undefined, classSvc.hvCuCuaLop(p, classId));
api.get('/classes/:id/hv-cu', requireAuth, wrap((req) => hvCuTrang(principalOf(req), pInt(req, 'id'))));

/**
 * TD-QUET (17/11, đề xuất 2): HỒ SƠ LỚP MỘT GET — các phần trang mở gọi cùng lúc (`?phan=overview,roster,…`), chạy trong CÙNG ngữ cảnh request nên lượt / điểm /
 * lịch / Case / phân công của lớp đọc MỘT lần cho mọi phần (`nho`, `nhoTheoId`) — trước mỗi GET lẻ đọc lại. Mỗi phần gọi đúng hàm của GET lẻ cùng tham số trang
 * (`viecCuaToi` = `viec-theo-em?chi=toi`, `cases` = `/cases?classId=`) → `data` trùng JSON GET lẻ; lỗi có chủ đích của một phần (403 / 404…) trả tại phần đó
 * `{ status, error, khoa, bien, details }` như GET lẻ, phần khác vẫn có. Quét nền (lệnh tới hạn, Checkpoint lớp liên tục) chạy một lần ĐẦU request.
 */
const PHAN_HO_SO_LOP: Record<string, (p: Principal, classId: number) => unknown> = {
  overview: (p, id) => classSvc.classOverview(p, id),
  roster: (p, id) => rosterTrang(p, id),
  hvCu: (p, id) => hvCuTrang(p, id),
  diemTheoLuot: (p, id) => diemTheoLuotSvc.danhSachLuot(p, id),
  viecCuaToi: (p, id) => viecTheoEmCuaLop(p, id, { chiToi: true }),
  /* N108: bỏ Xét lại lộ trình — trang web cũ còn mở (chưa tải lại sau deploy) vẫn xin phần này: trả rỗng thay 400 cả hồ sơ. ponytail: gỡ sau một đợt deploy. */
  xetLai: () => ({ em: [] }),
  xoaKetThuc: (p, id) => xoaKetThucLopSvc.xemXoaKetThuc(p, id),
  cases: (p, id) => caseSvc.listCases(p, {   // = GET /cases?classId= (lọc trống như `toInt` / `qStr` của đường đó)
    branchId: null, classId: id, studentId: null, status: undefined, origin: undefined, skill: undefined, queue: undefined, classKind: undefined,
    ownerUserId: null, noOwner: false, cycleId: null, kemTam: true,   // N271 a: bảng HV của lớp hiện Case tạm ("Chờ chốt SOS")
  }),
};
/**
 * R3-T3 (rà 24/11): `tuy=1` — trang gửi bó phần 2 CÙNG LÚC phần 1 (trước chờ `overview` về để biết phần nào áp dụng). Phần không áp dụng trả `{ status: 204 }`
 * (web không gọi lẻ lại): việc của tôi / Case cả lớp khi lớp đã kết thúc (tab mặc định Tổng kết), Case cả lớp ở lớp thường, phần người xem không có quyền (403). Lỗi khác vẫn trả như GET lẻ.
 */
const boQuaPhanHoSo = (k: string, id: number) => {
  const lop = lopDayDu().get(id);
  return (k === 'viecCuaToi' || k === 'cases') && lop?.status === 'finished' || (k === 'cases' && !!lop && !lop.is_fast_track)
    || (k === 'diemTheoLuot' && !!lop?.is_fast_track);   // Đợt 42b: lưới điểm cuối trang chỉ còn ở lớp thường
};
api.get('/classes/:id/ho-so', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const p = principalOf(req), id = pInt(req, 'id');
  const tuy = qStr(req, 'tuy') === '1';
  const phan = (qStr(req, 'phan') ?? '').split(',').filter(Boolean);
  if (!phan.length || phan.some((k) => !(k in PHAN_HO_SO_LOP))) throw badRequest('Phần hồ sơ lớp không hợp lệ.');
  lenhSvc.quetLenhDenHan();
  if (phan.includes('diemTheoLuot') && !(tuy && boQuaPhanHoSo('diemTheoLuot', id))) regularSvc.quetCheckpoint(id);
  /*
   * Đợt 20 Việc 3 (N387): câu đọc của các phần được xin không chờ nhau đi chung lượt mạng — chỉ sau khi người xem có quyền xem lớp; mỗi phần vẫn tự kiểm quyền.
   */
  if (can(p, PERMISSIONS.ATTEMPT_VIEW, { classId: id })) {
    const co = (k: string) => phan.includes(k) && !(tuy && boQuaPhanHoSo(k, id));
    docTruoc([...classSvc.docHoSoLop(p, id, co, () => PHAN_HO_SO_LOP.cases(p, id)),
      ...(co('diemTheoLuot') ? [() => PHAN_HO_SO_LOP.diemTheoLuot(p, id), () => diemTheoLuotSvc.tomTatLuotCuaLop(id)] : []),
      ...['viecCuaToi', 'xoaKetThuc'].filter(co).map((k) => () => PHAN_HO_SO_LOP[k](p, id))]);
  }
  const out: Record<string, unknown> = {};
  for (const k of new Set(phan)) {
    if (tuy && boQuaPhanHoSo(k, id)) { out[k] = { status: 204 }; continue; }
    try { out[k] = { status: 200, data: PHAN_HO_SO_LOP[k](p, id) }; } catch (e) {
      if (!(e instanceof HttpError)) throw e;
      if (tuy && e.status === 403) { out[k] = { status: 204 }; continue; }
      out[k] = { status: e.status, error: e.message, khoa: e.khoa, bien: e.bien, details: e.details ?? undefined };
    }
  }
  return out;
}));

/*
 * BẢNG PHÂN TÍCH VẤN ĐỀ CỦA MỘT LỚP (mục 13.4). Đường cũ của Bảng Ý thức của lớp (đếm số đợt Case) đã bỏ 21/09/2026:
 * Ý thức nay là vi phạm và biện pháp xử lý, dữ liệu ba khu vực ở `GET /classes/:id/y-thuc`.
 */
api.get('/classes/:id/issue-board', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const p = principalOf(req);
  const id = pInt(req, 'id');
  require_(boVaiBpxl(p), PERMISSIONS.ATTEMPT_VIEW, { classId: id }, 'Lớp này nằm ngoài phạm vi bạn được xem.');   /* RA-2511 (N57 / N63 ⑤): BPXL không xem Case / PA / Ý thức. */
  const category = qStr(req, 'category');
  if (!category) throw badRequest('Chưa chọn kỹ năng để phân tích.');
  return effectiveness.classIssueBoard(id, category, { fromDate: qStr(req, 'from') ?? null });
}));

/** Danh sách sau một SỐ ở bảng vấn đề / hiệu quả PA của một kỹ năng (PR-HVL, M5) — tính bằng chính `issueBoard`. */
api.get('/classes/:id/issue-board/o', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const category = qStr(req, 'category');
  const cot = qStr(req, 'cot');
  if (!category || !cot) throw badRequest('Thiếu kỹ năng hoặc cột cần xem.');
  return phanTichLopSvc.oPhanTichLop(principalOf(req), pInt(req, 'id'), category, cot, qStr(req, 'kind') ?? null);
}));

/* 39c: tab Phân tích lớp gọi đường thứ hai, để đóng khung là số của tab đọc lại (`invalidate` theo tiền tố). */
api.get(['/classes/:id/issue-board/needs-evaluation', '/classes/:id/phan-tich-lop/needs-evaluation'], requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const p = principalOf(req);
  const id = pInt(req, 'id');
  require_(boVaiBpxl(p), PERMISSIONS.ATTEMPT_VIEW, { classId: id }, 'Lớp này nằm ngoài phạm vi bạn được xem.');   /* RA-2511 (N57 / N63 ⑤): BPXL không xem Case / PA / Ý thức. */
  const category = qStr(req, 'category');   // 39c: trống = mọi kỹ năng của lớp
  const need = effectiveness.plansNeedingEvaluation({ classId: id, category, fromDate: qStr(req, 'from') ?? null });
  return { count: need.count, rows: rowsFor('phuong-an', need.ids, PA_CHUA_CO_KET_QUA, p, true) };   // PANEL-MC (B6): kèm việc Ghi kết quả (`lam` = `ghiDuocPaMany`)
}));

/**
 * KHO TỆP VÀ LIÊN KẾT DÙNG CHUNG (PR-N N5). Mọi đường đều đi qua `platform/attachments.ts`, nơi kiểm quyền của BẢN GHI CHỦ
 * — không có đường nào phục vụ tệp như một đường dẫn tĩnh. Tải tệp là MỘT request riêng: form đang nhập không bị đụng tới,
 * nên lỗi tải (mạng, quá dung lượng, sai loại) chỉ hiện ở dòng tệp và nội dung đang gõ còn nguyên.
 */
const uploadOne = multer({ storage: multer.memoryStorage(), limits: { fileSize: attachmentSvc.MAX_FILE_BYTES, files: 1, fields: 8 } }).single('file');

api.get('/attachments', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return { rows: attachmentSvc.listAttachments(moXemCaCn(principalOf(req)), qStr(req, 'ownerType') ?? '', qInt(req, 'ownerId') ?? 0) };
}));

api.post('/attachments/link', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return attachmentSvc.addLink(principalOf(req), {
    ownerType: String(req.body?.ownerType ?? ''), ownerId: toInt(req.body?.ownerId) ?? 0,
    url: String(req.body?.url ?? ''), displayName: req.body?.displayName ?? null,
  });
}));

api.post('/attachments/file', requireAuth, (req, res, next) => {
  uploadOne(req, res, (err: unknown) => {
    if (!err) return next();
    const code = (err as { code?: string }).code;
    next(code === 'LIMIT_FILE_SIZE' ? new HttpError(413, 'Tệp quá lớn: tối đa 4 MB.') : new HttpError(400, 'Không đọc được tệp tải lên.'));
  });
}, wrap((req) => {
  maybeSimulateSaveFailure();
  const file = (req as Request & { file?: Express.Multer.File }).file;
  if (!file) throw badRequest('Chưa chọn tệp.');
  /* Tên tệp trình duyệt gửi có thể bị mã hoá latin1 — đọc lại đúng UTF-8 để giữ dấu tiếng Việt. */
  const fileName = Buffer.from(file.originalname, 'latin1').toString('utf8');
  return attachmentSvc.addFile(principalOf(req), {
    ownerType: String(req.body?.ownerType ?? ''), ownerId: toInt(req.body?.ownerId) ?? 0,
    fileName, data: file.buffer, displayName: req.body?.displayName || null, khoi: req.body?.khoi ? String(req.body.khoi) : null,
  });
}));

/** PR-LUI-a1: chép một tệp đã tải sang nhiều bản ghi khác (một tệp trong kho, nhiều dòng). */
api.post('/attachments/chep', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const b = req.body ?? {};
  return { rows: attachmentSvc.chepTep(principalOf(req), {
    tuId: toInt(b.tuId) ?? 0, ownerType: String(b.ownerType ?? ''),
    ownerIds: Array.isArray(b.ownerIds) ? b.ownerIds.map((x: unknown) => toInt(x) ?? 0) : [],
  }) };
}));

/** Tải về — kiểm quyền XEM bản ghi chủ trước, luôn dạng tải về (không bao giờ mở như một trang). N244: ảnh raster (png / jpg / gif / webp — không SVG) vẫn hiện được qua `<img>` cùng gốc;
 *  `nosniff` + CSP sandbox giữ nguyên. */
api.get('/attachments/:id/download', requireAuth, wrap(async (req, res) => {
  const o = await attachmentSvc.openAttachment(moXemCaCn(principalOf(req)), pInt(req, 'id'));
  if (o.kind === 'link') { res.redirect(o.url); return undefined; }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
  res.setHeader('Content-Type', o.mimeType);
  /* N244: tệp theo id không bao giờ đổi nội dung → ảnh nhỏ mở lại panel không tải lại (riêng trình duyệt người đó). */
  if (o.mimeType.startsWith('image/')) res.setHeader('Cache-Control', 'private, max-age=3600');
  res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(o.downloadName)}`);
  res.send(o.duLieu);
  return undefined;
}));

api.delete('/attachments/:id', requireAuth, wrap(async (req) => {
  maybeSimulateSaveFailure();
  const { thungRacId } = await attachmentSvc.removeAttachment(principalOf(req), pInt(req, 'id'));
  return { ok: true, thungRacId };
}));

/**
 * Ý THỨC — VI PHẠM VÀ BIỆN PHÁP XỬ LÝ (PR-J, 21/09/2026). Module thứ chín: mọi đường đi qua `server/src/yThuc/`, nơi kiểm quyền ở MÁY
 * CHỦ (đặc tả mục 6) — giao diện chỉ ẩn nút cho gọn mắt. Không có đường nào tạo Case Ý thức: mô hình đó đã bỏ.
 */
const yThucBody = (req: Request) => (req.body ?? {}) as Record<string, any>;

api.get('/students/:id/violations', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const id = pInt(req, 'id');
  const result = violationSvc.listViolations(moXemCaCn(principalOf(req)), {
    studentId: id, trangThai: (qStr(req, 'trangThai') as any) ?? null, category: qStr(req, 'category') ?? null,
    from: qStr(req, 'from') ?? null, to: qStr(req, 'to') ?? null,
  });
  /*
   * Q14: chu kỳ hiện tại của em — FT theo lộ trình (`cycleId`), lớp thường theo khoá đang học (`classId`). MỌI học viên có
   * một dòng `learning_cycles` (intake.ts: "mở lộ trình cho mọi em"), nhưng chỉ FT có `route` (LT1/LT2…) — lớp thường có
   * `programme_code` mà `route = null` (đúng cách `cycleLabel` ở `students/profile.ts:48` phân biệt hai loại), nên `cycleId`
   * chỉ lấy khi `route` có; không thì so `classId` (lớp thường).
   */
  const cyc = cycleSvc.currentCycle(id);
  return { ...result, chuKy: { cycleId: cyc?.route ? cyc.id : null, classId: accessSvc.activeClassOf(id) } };
}));
/** Tab Ý thức của học viên (K3 §4f) + khung phải của tab lớp khi chọn em: thang, thanh việc, vi phạm, dòng thời gian trộn. */
api.get('/students/:id/y-thuc', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const p = moXemCaCn(principalOf(req));
  const sid = pInt(req, 'id'), o = { phamVi: qStr(req, 'pham-vi') === 'tat-ca' ? 'tat-ca' as const : 'chuoi' as const, loTrinh: qInt(req, 'lo-trinh') };
  docTruocSauCong(() => xuLySvc.cuaYThucHv(p, sid), () => [...xuLySvc.docYThucHocVien(p, sid, o), ...(o.loTrinh == null ? tuyenSvc.docTuyenEm(p, sid) : []),
    ...(o.phamVi === 'tat-ca' && o.loTrinh == null ? [() => khoiPhucRacSvc.viPhamDaXoa(principalOf(req), sid, null)] : [])], [() => xuLySvc.hocVien(sid)]);
  const v = xuLySvc.yThucHocVien(p, sid, o);
  /* N406 ②: chỉ hồ sơ HV (`tat-ca`) có Lịch sử vi phạm. Quyền theo người đăng nhập như lúc bấm Khôi phục. */
  const daXoa = v.phamVi === 'tat-ca' ? khoiPhucRacSvc.viPhamDaXoa(principalOf(req), v.studentId, v.chiXem ? qInt(req, 'lo-trinh') : null) : [];
  return { ...v, ...(daXoa.length ? { daXoa } : {}), ...(v.chiXem ? {} : tuyenSvc.tuyenCuaEm(p, v.studentId)) };   // TUYEN-0: tuyến "đang chờ xử lý" (panel Xử lý) + chuỗi chấm mọi tuyến của em
}));

/** Tab Ý thức của lớp — hai khung (M6): em theo nhóm + dòng thời gian cả lớp. Một request cho cả tab. */
api.get('/classes/:id/y-thuc', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const p = principalOf(req);
  const id = pInt(req, 'id'), bang = motLanTinh(() => bangYThucLop(p, id));
  docTruocSauCong(() => lopYThucXemDuoc(p, id), () => [bang, ...docBangYThucLop(p, id), ...tuyenSvc.docTuyenLo(p, () => tuyenSvc.khoaYThucLop(bang()))]);
  const b = bang();
  return { ...b, chuoiTuyen: tuyenSvc.chuoiYThucLop(p, b) };   // v31 a1: tóm tắt tuyến các dòng còn mở — cùng lời gọi
}));
/** OV-13d: chọn nhiều ở tab Ý thức lớp — mọi em đang học + em nào xác nhận cấp bậc được (lý do khi không). */
api.get('/classes/:id/y-thuc/lo', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return loYThucSvc.loYThucLop(principalOf(req), pInt(req, 'id'));
}));
/* VAI-0 (N77): CVXL nhận lớp — xem (ai xem được lịch lớp) · nhận / bỏ / gán hộ (`{ userId | null, cu }`) · Hoàn tác. */
api.get('/classes/:id/xep-lich', requireAuth, wrap((req) => {
  const id = pInt(req, 'id');
  if (!xepLichLopSvc.xemDuocXepLich(principalOf(req), id)) throw forbidden('Lớp này nằm ngoài phạm vi bạn được xem.');
  /* VAI-1: `ganHo` (Head / GĐCN / Quản trị / lead BPXL) → web hiện ô đổi người + danh sách BPXL (một câu, chỉ khi gán hộ được). */
  const ganHo = xepLichLopSvc.ganHoDuoc(principalOf(req), id);
  return { xepLich: xepLichLopSvc.xemXepLich(id), ganHo, ...(ganHo ? { ungVien: xepLichLopSvc.dsBpxl() } : {}) };
}));
api.post('/classes/:id/xep-lich', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const p = principalOf(req), { viecIds, ...r } = xepLichLopSvc.ganXepLich(p, pInt(req, 'id'), req.body ?? {});
  return { ...r, viecSinh: hopVuaChuyen(p, viecIds ?? []) };   // 43c
}));
api.post('/classes/:id/xep-lich/hoan-tac', requireAuth, wrap((req) => xepLichLopSvc.hoanTacXepLich(principalOf(req), pInt(req, 'id'))));
/** OV-13d: Xác nhận cấp bậc nhiều HV — mỗi em một giao dịch, kết quả từng em (`em[].ok` / `loi`). */
api.post('/classes/:id/y-thuc/lo/cap-bac', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return loYThucSvc.loCapBac(principalOf(req), pInt(req, 'id'), yThucBody(req));
}));
/** KHAI-BAC-LO: Hoàn tác cả lô Xác nhận cấp bậc — mỗi em về bậc trước (`truoc`), chỉ khi bậc vẫn là bậc vừa lưu. */
api.post('/classes/:id/y-thuc/lo/cap-bac/hoan-tac', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return loYThucSvc.loHoanTacCapBac(principalOf(req), pInt(req, 'id'), yThucBody(req));
}));
/** YT-6 "Theo thời gian" — HV ĐANG HỌC ở lớp, MỌI trạng thái (khác ba khu vực của `/classes/:id/y-thuc`, đi theo học viên). */
api.get('/classes/:id/violations', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return violationSvc.listViolations(principalOf(req), {
    activeInClassId: pInt(req, 'id'), trangThai: (qStr(req, 'trangThai') as any) ?? null, category: qStr(req, 'category') ?? null,
    from: qStr(req, 'from') ?? null, to: qStr(req, 'to') ?? null,
  });
}));
/* PR-VAI-a (K5-10): '/y-thuc/my-coordination' đã bỏ — Phối hợp SOS nay là việc `phoi_hop_sos` trong `/my-work` (cùng `myCoordinationLines`). */

/**
 * Cảnh báo trùng mềm (V06) — form gọi trước khi ghi để hiện "Xem vi phạm đó" / "Vẫn ghi vi phạm mới". Không chặn gì.
 * `defaultSkill` (YT-4) — môn tự điền theo phân công của người gọi ở lớp em đang học, để form điền sẵn ô Môn.
 */
api.get('/violations/similar', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const p = principalOf(req);
  const studentId = qInt(req, 'studentId') ?? 0;
  const { lopId: lop, gvcn } = accessSvc.gvcnCuaEm(studentId, demoToday());
  return {
    rows: violationSvc.similarViolations(p, {
      studentId, category: qStr(req, 'category') ?? '', occurredOn: qStr(req, 'occurredOn') ?? null,
    }),
    defaultSkill: violationSvc.defaultSkillFor(p, lop),
    /* PR-F (F1): form ghi có nút "Lưu và xử lý" khi người ghi là GVCN của em. */
    laGvcn: gvcn === p.userId,
    /* Đợt 40b: ô "Đề xuất nâng bậc" chỉ cho người không tự quyết được bậc. */
    deXuatDuoc: !accessSvc.canManageDiscipline(p, studentId),
    /* K5-47: form chọn môn theo chương trình lớp em đang học (`monViPham`). */
    chuongTrinh: lop ? regularSvc.programmeOfClass(lop)?.code ?? null : null,
    ...monTuDat(lop),
  };
}));
api.post('/violations', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const b = yThucBody(req);
  if (b.chiNhac) throw badRequest(violationSvc.BO_CHI_NHAC);
  const p = principalOf(req), r = violationSvc.recordViolation(p, {
    studentId: toInt(b.studentId) ?? 0, category: b.category, categories: Array.isArray(b.categories) ? b.categories : undefined, skills: Array.isArray(b.skills) ? b.skills : undefined, ten: b.ten ?? null, description: b.description, occurredOn: b.occurredOn ?? null,
    skill: 'skill' in b ? (b.skill ?? null) : undefined, idempotencyKey: b.idempotencyKey ?? null, cycleId: toInt(b.cycleId) ?? null,
    deXuatNangBac: b.deXuatNangBac === true,
  });
  return { ...r, viecSinh: r.vaoLan ? [] : tuyenSvc.viecSinhCua(p, [{ loai: 'vi_pham', khoa: `em${r.violation.studentId}`, vp: [r.violation.id] }]) };   // 42e
}));
/** PR-LUI-a1: một vi phạm cho nhiều học viên (≤ 8 mỗi lô) HOẶC nhiều vi phạm cho một học viên. Cả lần lưu một giao dịch (Đợt 28d); lỗi từng em trả về `loi`. */
api.post('/violations/nhieu', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const b = yThucBody(req);
  if (b.chiNhac) throw badRequest(violationSvc.BO_CHI_NHAC);
  const p = principalOf(req), r = violationSvc.recordViolations(p, {
    studentIds: Array.isArray(b.studentIds) ? b.studentIds.map((x: unknown) => toInt(x) ?? 0) : [],
    lines: Array.isArray(b.lines) ? b.lines : [], moTaRieng: b.moTaRieng ?? null, idempotencyKey: String(b.idempotencyKey ?? ''), cycleId: toInt(b.cycleId) ?? null,
    deXuatNangBac: b.deXuatNangBac === true,
  });
  return { ...r, viecSinh: tuyenSvc.viecSinhCua(p, r.ok.filter((x) => !x.vaoLan).map((x) => ({ loai: 'vi_pham', khoa: `em${x.studentId}`, vp: x.ids }))) };   // 42e
}));
/** LG-12: GVCN "Không xử lý" vi phạm được yêu cầu (lý do ≥ 8 ký tự, gửi người ghi) · Hoàn tác. Quyền như Xác nhận xử lý. */
api.post('/violations/:id/khong-xu-ly', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return xuLySvc.khongXuLy(principalOf(req), pInt(req, 'id'), { lyDo: yThucBody(req).lyDo });
}));
api.post('/violations/:id/khong-xu-ly/hoan-tac', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return xuLySvc.hoanTacKhongXuLy(principalOf(req), pInt(req, 'id'));
}));
/** N158: Khôi phục vi phạm từ Lịch sử về cụm chờ · Hoàn tác (60 giây). Quyền như Xác nhận xử lý. */
api.post('/violations/:id/khoi-phuc', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return xuLySvc.khoiPhucViPham(principalOf(req), pInt(req, 'id'));
}));
api.post('/violations/:id/khoi-phuc/hoan-tac', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return xuLySvc.hoanTacKhoiPhuc(principalOf(req), pInt(req, 'id'));
}));
/** N246: GVCN "Chỉ ghi nhận" mọi vi phạm chờ quyết của em · Hoàn tác (60 giây). Quyền như Xác nhận xử lý. */
api.post('/students/:id/y-thuc/ghi-nhan', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return xuLySvc.chiGhiNhan(principalOf(req), pInt(req, 'id'));
}));
api.post('/students/:id/y-thuc/ghi-nhan/hoan-tac', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return xuLySvc.hoanTacGhiNhan(principalOf(req), pInt(req, 'id'));
}));
api.get('/violations/:id', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return violationSvc.violationDetail(moXemCaCn(principalOf(req)), pInt(req, 'id'));
}));
api.patch('/violations/:id', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const b = yThucBody(req);
  return violationSvc.editViolation(principalOf(req), pInt(req, 'id'), {
    ten: 'ten' in b ? (b.ten ?? null) : undefined, description: b.description, category: b.category, skill: 'skill' in b ? (b.skill ?? null) : undefined,
    categories: Array.isArray(b.categories) ? b.categories : undefined, skills: Array.isArray(b.skills) ? b.skills : undefined,
    occurredOn: 'occurredOn' in b ? (b.occurredOn ?? null) : undefined, chiNhac: typeof b.chiNhac === 'boolean' ? b.chiNhac : undefined,
    capNhatLuc: typeof b.capNhatLuc === 'string' ? b.capNhatLuc : undefined,   // N205 A04: phiên bản lúc mở form — lệch → 409
    deXuatNangBac: typeof b.deXuatNangBac === 'boolean' ? b.deXuatNangBac : undefined,
  });
}));
/** XOÁ THẲNG (rulebook v3, V11′–V14′): không lý do, không "đánh dấu không chính xác". Trả số biện pháp đã bị gỡ vi phạm này. */
api.delete('/violations/:id', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return violationSvc.deleteViolation(principalOf(req), pInt(req, 'id'), qInt(req, 'rac') ?? undefined);
}));

/** PR-LUI-a1: Sửa vi phạm của lần xử lý đã xác nhận / Xoá lần xử lý mới nhất của chuỗi (bậc tính lại). Quyền kiểm ở `xuLy.ts` (Q5). */
api.patch('/discipline-measures/:id/vi-pham', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const b = yThucBody(req);
  return xuLySvc.suaViPhamXuLy(principalOf(req), pInt(req, 'id'), { violationIds: b.violationIds, them: b.them, bo: b.bo, hoanTac: b.hoanTac });
}));
/** N159 (Luồng D): Sửa CẢ LẦN xử lý trong một lần lưu — vi phạm · ghi chú · ngày · người · tệp bỏ; `traLaiId` = việc Sửa lần xử lý (lưu = gửi lại TVV);
 *  `capNhatLuc` lệch → 409. Quyền + kiểm ở `xuLy.ts`. */
api.put('/discipline-measures/:id/lan', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const b = yThucBody(req);
  return xuLySvc.suaLanXuLy(principalOf(req), pInt(req, 'id'), { violationIds: b.violationIds, note: b.note, performedOn: b.performedOn, performerSelf: b.performerSelf,
    performerUserId: b.performerUserId, performerName: b.performerName, tepBo: b.tepBo, traLaiId: b.traLaiId, capNhatLuc: b.capNhatLuc });
}));
/** N159: Hoàn tác Sửa cả lần (người vừa lưu, ≤ 60 giây). */
api.post('/discipline-measures/:id/lan/hoan-tac', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return xuLySvc.hoanTacSuaLan(principalOf(req), pInt(req, 'id'));
}));
/** LUAT-5: đường xoá cũ chỉ còn trả lỗi (GVCN 403 · QL 400) — lần xử lý đã lưu đi "Thu hồi…" kèm lý do. */
api.delete('/discipline-measures/:id', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return xuLySvc.xoaXuLy(principalOf(req), pInt(req, 'id'));
}));
/** LUAT-5 → N125 ①: Thu hồi — GVCN / Head áp ngay (không thẻ chờ duyệt); lý do bắt buộc (máy chủ kiểm). */
api.post('/discipline-measures/:id/thu-hoi', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const p = principalOf(req), r = xuLySvc.thuHoiXuLy(p, pInt(req, 'id'), { lyDo: yThucBody(req).lyDo, baoLai: yThucBody(req).baoLai });
  return { ...r, viecSinh: tuyenSvc.viecSinhCua(p, [{ loai: 'vi_pham', khoa: String(r.id) }]) };   // 42e
}));
/** N125 ①: Hoàn tác thu hồi (người vừa thu hồi, ≤ 60 giây). */
api.post('/discipline-measures/:id/thu-hoi/hoan-tac', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return xuLySvc.hoanTacThuHoi(principalOf(req), pInt(req, 'id'));
}));
/** N269 ⑧: Khôi phục lần đã thu hồi (sau khi toast Hoàn tác tắt) — người sửa được lần xử lý. */
api.post('/discipline-measures/:id/khoi-phuc', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return xuLySvc.khoiPhucThuHoi(principalOf(req), pInt(req, 'id'));
}));
/** N273 23: Hoàn tác Khôi phục (người vừa khôi phục, ≤ 60 giây). */
api.post('/discipline-measures/:id/khoi-phuc/hoan-tac', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return xuLySvc.hoanTacKhoiPhucThuHoi(principalOf(req), pInt(req, 'id'));
}));
/** OV-7a: sửa mô tả / ngày / người thực hiện của lần xử lý đã xong — chỉ trường có gửi mới đổi. Quyền như Sửa vi phạm. */
api.patch('/discipline-measures/:id', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const b = yThucBody(req);
  return xuLySvc.suaXuLy(principalOf(req), pInt(req, 'id'), { note: b.note, performedOn: b.performedOn, performerSelf: b.performerSelf, performerUserId: b.performerUserId, performerName: b.performerName });
}));

/** V4-7: Xác nhận xử lý một bước — bậc do máy chủ tính (`bacDaThay` lệch → 409). */
api.post('/students/:id/y-thuc/xu-ly', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const b = yThucBody(req);
  const p = principalOf(req), r = xuLySvc.xacNhanXuLy(p, pInt(req, 'id'), {
    violationIds: b.violationIds, performedOn: b.performedOn, performerUserId: b.performerUserId, performerName: b.performerName,
    note: b.note, idempotencyKey: b.idempotencyKey ?? null, bacDaThay: b.bacDaThay, tepBo: b.tepBo, nhapId: b.nhapId, moLuc: b.moLuc, taoMoi: b.taoMoi, khongNang: b.khongNang,
  });
  return { ...r, viecSinh: tuyenSvc.viecSinhCua(p, [{ loai: 'vi_pham', khoa: String(r.id) }]) };   // 42e
}));
/** N146: nháp tệp của Xác nhận xử lý — tải tệp / liên kết riêng trước khi lưu (WL cần bằng chứng lúc chốt). Đóng panel → DELETE /y-thuc/xu-ly/:id. */
api.post('/students/:id/y-thuc/xu-ly/nhap', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return xuLySvc.nhapXuLy(principalOf(req), pInt(req, 'id'));
}));
/** TEP-XU-LY (N116 ③): panel tạo lần xử lý — tệp các vi phạm đã chọn (`?ids=1,2`) để vẽ khối "Từ vi phạm" trước khi lưu. BPXL 403. */
api.get('/students/:id/y-thuc/tep-vi-pham', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return xuLySvc.tepViPham(principalOf(req), pInt(req, 'id'), (qStr(req, 'ids') ?? '').split(',').filter(Boolean));
}));
/** TEP-XU-LY: bỏ / lấy lại tệp gộp từ vi phạm (gửi CẢ danh sách bỏ; Hoàn tác = gửi lại danh sách cũ). Quyền = thêm / gỡ tệp của lần xử lý. */
api.patch('/discipline-measures/:id/tep-bo', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return xuLySvc.suaTepBo(principalOf(req), pInt(req, 'id'), { tepBo: yThucBody(req).tepBo });
}));
/** H5: khai bậc đã xử lý trước khi dùng web (GVCN, một lần mỗi chuỗi); PUT = QL sửa. */
api.post('/students/:id/y-thuc/khai-bac', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return xuLySvc.khaiBac(principalOf(req), pInt(req, 'id'), yThucBody(req));
}));
api.put('/students/:id/y-thuc/khai-bac', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return xuLySvc.suaKhaiBac(principalOf(req), pInt(req, 'id'), yThucBody(req));
}));
/** RA-2511 (N66): Hoàn tác khai / sửa cấp bậc một em { bac } | { ycId } — cùng lõi Hoàn tác lô (`loHoanTacCapBac`). */
api.post('/students/:id/y-thuc/khai-bac/hoan-tac', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const b = yThucBody(req);
  return loYThucSvc.hoanTacCapBacEm(principalOf(req), pInt(req, 'id'), { bac: b.bac, ycId: b.ycId });
}));
api.get('/y-thuc/xu-ly/:id', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  /* #6 (G3-5): `kemTep=1` — panel duyệt QL đọc vi phạm + bằng chứng trong MỘT request (chỉ khi mở panel).
     TEP-XU-LY (N116 ③): + `tepGop` (tệp các vi phạm trong đợt, cờ `bo`) — một câu cho cả hai, quyền xem đã kiểm ở `xemXuLy`. */
  const p = moXemCaCn(principalOf(req));
  const v = { ...xuLySvc.xemXuLy(p, pInt(req, 'id')), tuyen: tuyenSvc.tuyenTheoKhoa(p, { loai: 'vi_pham', khoa: String(pInt(req, 'id')) }) };   // TUYEN-0
  return qStr(req, 'kemTep') === '1' ? { ...v, ...xuLySvc.tepCuaXuLy(v.id, v.tepBo) } : v;
}));
/** V4-9/V4-10 (Q10): Đề xuất QL duyệt = nháp (để tải bằng chứng) → gửi (thẻ `y_thuc`). Đóng panel giữa chừng → xoá nháp. */
api.post('/students/:id/y-thuc/de-xuat', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const b = yThucBody(req);
  return xuLySvc.deXuat(principalOf(req), pInt(req, 'id'), { kind: b.kind, customName: b.customName, violationIds: b.violationIds, note: b.note, moLuc: b.moLuc, taoMoi: b.taoMoi });
}));
api.post('/y-thuc/xu-ly/:id/gui', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const p = principalOf(req), r = xuLySvc.guiDeXuat(p, pInt(req, 'id'), { taoMoi: yThucBody(req).taoMoi });
  return { ...r, viecSinh: tuyenSvc.viecSinhCua(p, [{ loai: 'vi_pham', khoa: String(pInt(req, 'id')) }]) };   // 42e
}));
/** [XM 5]: Hoàn tác Xác nhận xử lý (toast 10 s) — người vừa lưu, TVV chưa ghi; quá hạn thì Thu hồi. */
api.post('/y-thuc/xu-ly/:id/hoan-tac', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return xuLySvc.hoanTacXuLy(principalOf(req), pInt(req, 'id'));
}));
api.delete('/y-thuc/xu-ly/:id', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return xuLySvc.xoaNhap(principalOf(req), pInt(req, 'id'));
}));
/** TINH-HINH (chủ SP 12/11): GV báo tình hình cho TVV · TVV hỏi GVCN — gửi · sửa · rút (`hoanTac` ngay sau gửi = xoá) · GVCN trả lời / hoàn tác trả lời. Quyền kiểm trong `tinhHinh.ts`. */
api.post('/tinh-hinh', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const b = yThucBody(req);
  const p = principalOf(req), r = tinhHinhSvc.guiTinhHinh(p, { chieu: b.chieu, studentIds: b.studentIds, noiDung: b.noiDung });
  return { ...r, viecSinh: tuyenSvc.viecSinhCua(p, r.ids.map((id) => ({ loai: 'tinh_hinh', khoa: String(id) }))) };   // 42e
}));
api.patch('/tinh-hinh/:id', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return tinhHinhSvc.suaTinhHinh(principalOf(req), pInt(req, 'id'), { noiDung: yThucBody(req).noiDung, noiDungCu: typeof yThucBody(req).noiDungCu === 'string' ? yThucBody(req).noiDungCu as string : undefined });
}));
api.post('/tinh-hinh/:id/rut', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return tinhHinhSvc.rutTinhHinh(principalOf(req), pInt(req, 'id'), { hoanTac: yThucBody(req).hoanTac === true });
}));
api.post('/tinh-hinh/:id/rut/hoan-tac', requireAuth, wrap((req) => {   // đề xuất 10 (S4-LUAT): Hoàn tác ngay sau Rút
  maybeSimulateSaveFailure();
  return tinhHinhSvc.boRutTinhHinh(principalOf(req), pInt(req, 'id'));
}));
/*
 * TL-1 (N61, chủ SP 20/11): TRẢ LẠI VI PHẠM. Quyền kiểm trong `traLai.ts`: trả / rút = TVV của em · TVV cùng chi nhánh · CX · Head (GV, Admin, BPXL 403) ·
 * Hoàn tác = người trả ≤ 60 giây · gửi lại / giữ nguyên = người nhận việc, GVCN lớp em, Head. Xoá vi phạm: `DELETE /violations/:id` (tự đóng "đã xoá") ·
 * Thu hồi cả lần: `POST /discipline-measures/:id/thu-hoi` (tự đóng "thu hồi") · hạn / người phụ trách / theo dõi: `/giao-viec/tra_lai/:id/…`.
 */
api.post('/y-thuc/tra-lai', requireAuth, wrap((req) => {   // { violationId | measureId, lyDo }
  maybeSimulateSaveFailure();
  const b = yThucBody(req);
  return traLaiSvc.traLai(principalOf(req), { violationId: b.violationId, measureId: b.measureId, lyDo: b.lyDo });
}));
api.get('/y-thuc/tra-lai/:id', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const p = moXemCaCn(principalOf(req));
  return { ...traLaiSvc.xemTraLai(p, pInt(req, 'id')), tuyen: tuyenSvc.tuyenCuaViec(p, 'tra_lai', pInt(req, 'id')) };   // TUYEN-0
}));
api.post('/y-thuc/tra-lai/:id/hoan-tac', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const mid = traLaiSvc.suaLanCuaTraLai(pInt(req, 'id'));
  if (mid) { xuLySvc.hoanTacSuaLan(principalOf(req), mid); return { ok: true }; }
  return traLaiSvc.hoanTacTraLai(principalOf(req), pInt(req, 'id'));
}));
api.post('/y-thuc/tra-lai/:id/rut', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return traLaiSvc.rutTraLai(principalOf(req), pInt(req, 'id'));
}));
api.post('/y-thuc/tra-lai/:id/gui-lai', requireAuth, wrap((req) => {   // { sua?: thân sửa vi phạm (ten, description, category, skill, occurredOn) }
  maybeSimulateSaveFailure();
  return traLaiSvc.guiLaiTraLai(principalOf(req), pInt(req, 'id'), { sua: yThucBody(req).sua });
}));
api.post('/y-thuc/tra-lai/:id/giu-nguyen', requireAuth, wrap((req) => {   // { traLoi ≥ 8 }
  maybeSimulateSaveFailure();
  return traLaiSvc.giuNguyenTraLai(principalOf(req), pInt(req, 'id'), { traLoi: yThucBody(req).traLoi });
}));
/** SV-YT-TVV: việc Trao đổi với PH sau lưu xử lý — xem (lịch sử mọi lần ghi) · ghi kết quả (một / nhiều việc) · Kết thúc ngoại lệ (lý do bỏ). Quyền kiểm trong `baoPhTvv.ts`. */
/**
 * TUYEN-2 (mockup v27 T11a, PTA chốt): bảng Trao đổi với PH nhiều em — mỗi việc (`?ids=`) chuỗi chấm tuyến (em × lượt) + "Máy điền sẵn". Gọi KHI MỞ panel (không ở `/my-work`):
 * chỉ việc nằm trong danh sách Trao đổi với PH người xem làm / quản (`viecBaoPhCuaToi`, câu đã nhớ theo request) · MỘT câu tìm nguồn · tuyến theo LÔ · nội dung theo LÔ.
 */
api.get('/y-thuc/bao-ph-lo', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const p = principalOf(req);
  const xin = [...new Set(String(req.query.ids ?? '').split(',').map(Number).filter((n) => Number.isInteger(n) && n > 0))].slice(0, 50);
  if (!xin.length) return {};
  /* Rà PTA #2273 P2-2: việc trong danh sách Trao đổi với PH người xem làm / quản (`viecBaoPhCuaToi`) HOẶC việc được giao cho người xem (`phu_trach_id`) — như /my-work. */
  /* RA-2711: CX / Lead TVV xem "Tất cả" như QL (`nhinNhuQl`, như /my-work) — trước tập rỗng (CX) / chỉ việc mình chốt (Lead TVV): panel nhiều em trả {}. */
  const pXem = coVaiCx(p) && phamViXemViec(p) ? nhinNhuQl(p) : p;
  const cua = new Set(baoPhSvc.viecBaoPhCuaToi(pXem, { today: demoToday(), tatCa: true, branchId: null }).map((x) => x.viecId));
  /* LPB-2b: + việc nguồn Chuyển lớp (`lenh_chuyen_id`; gộp với Kết quả Final thì có cả hai) — cùng câu, cùng quyền. */
  /* N171 (mockup v35): + trạng thái · Kết quả (khối Kết quả, chưa có thì lần ghi cuối) · ngày báo · quyền ghi của từng em — CÙNG câu. Em đã xong rời danh sách việc
     của tôi nhưng ở lại trong lô (✓ + Mở lại) → việc không còn mở đọc được khi người xem ghi được (`coTheGhi`). */
  const nguon = (db().prepare(`SELECT v.id, v.phoi_hop_id AS ph, x.attempt_id AS luot, x.kind AS ph_kind, x.preset AS ph_preset, ${CAU_PH_SQL('v')} AS cau, v.lenh_chuyen_id AS lenh, v.tinh_hinh_id, v.nhac_nho_id, v.trang_thai, v.han_chon, v.student_id, v.phu_trach_id, s.full_name AS ten, s.student_code AS ma,
        s.consultant_user_id, ${baoPhSvc.CHI_NHANH_EM} AS em_branch, v.nguoi_luat, ${KHONG_TVV_SQL('s')} AS khong_tvv, kq.noi_dung AS kq, lc.ghi_chu AS kq_cu, lc.ngay AS ngay_bao,
        (v.id IN (SELECT value FROM json_each(?2)) OR v.phu_trach_id = ?3) AS cua
      FROM viec_bao_ph v JOIN students s ON s.id = v.student_id LEFT JOIN sos_coordination_actions x ON x.id = v.phoi_hop_id
      LEFT JOIN viec_ket_qua kq ON kq.loai = 'bao_ph' AND kq.ref_id = v.id
      LEFT JOIN viec_bao_ph_lan lc ON lc.id = (SELECT MAX(l.id) FROM viec_bao_ph_lan l WHERE l.viec_id = v.id)
      WHERE v.id IN (SELECT value FROM json_each(?1))`)
    .all(JSON.stringify(xin), JSON.stringify(xin.filter((id) => cua.has(id))), p.userId) as any[]);
  napTruocPhamVi(nguon.map((r) => r.student_id));
  const ghi = (r: any) => baoPhSvc.coTheGhi(p, { ...r, phoi_hop_id: r.ph });
  /* N171 r1: người chỉ xem (GVCN, theo dõi) mở panel lẻ đọc được khối em (cùng luật `xemViecBaoPh`); việc của tôi không tốn thêm câu. */
  const duoc = nguon.filter((r) => r.cua || ghi(r) || baoPhSvc.chiXemBaoPh(p, r, r.id));
  if (!duoc.length) return {};
  const coPh = duoc.filter((r) => r.luot != null);
  const chuoi = tuyenSvc.chuoiPhoiHop(p, coPh.map((r) => r.luot!));
  const cl = tuyenSvc.loChuyenLop(p, duoc.filter((r) => r.lenh != null).map((r) => r.lenh!));
  /* (a) PTA 08/12: gộp Kết quả Final + Chuyển lớp → mô tả Chuyển lớp thắng (c1). */
  const nd = phoiHopSvc.moTaBaoPhLo(p, coPh.filter((r) => r.lenh == null).map((r) => r.ph!));
  const fin = phoiHopSvc.ketQuaLuotThuongLo(Object.values(cl).map((l) => l.finalId).filter((x): x is number => x != null));
  const ngayDu = (d: string) => shortDate(d);
  /* N237 ④: Trao đổi với PH nguồn SOS hệ thống sinh — người không duyệt được gửi Đề nghị bỏ. Thẻ chờ: +1 câu khi lô có em nguồn Phối hợp (theo LOẠI nguồn như các câu khác); người duyệt được (Head, QT) không tốn câu này — TUYEN-2. */
  const deNghi = new Set(duoc.filter((r) => r.trang_thai === 'mo' && ghi(r) && baoPhSvc.phaiDeNghiBo(p, { ...r, phoi_hop_id: r.ph })).map((r) => r.id as number));
  const choDn = phoiHopSvc.deNghiBoCua(duoc.filter((r) => r.trang_thai === 'mo' && r.ph != null && ghi(r) && !can(p, PERMISSIONS.REQUEST_APPROVE, { studentId: r.student_id })).map((r) => r.ph as number));
  const moTaChinh = moTaChinhChuyenLop(p, duoc.filter((r) => r.lenh != null).map((r) => r.lenh!));   // N623: dòng gập của lô nhiều HV, tự lọc người không mở được việc chính
  return Object.fromEntries(duoc.map((r, i) => {
    const l = r.lenh != null ? cl[r.lenh] : undefined;
    const f = l?.finalId != null ? fin.get(l.finalId) : undefined;
    const moTa = l ? {
      cauDau: cauBaoPh(JSON.parse(r.cau), demoToday()),   // N524 ②
      luot: '', chuaDat: false,   // dòng 2 lô chuyển lớp = tuần vào lớp (`tuan`)
      dong: [
        ...(f?.pct != null ? [{ nhan: 'Thực trạng', chu: `Final **${f.pct}\u00a0%**${f.dat ? ', đạt' : f.dat === false ? ', chưa đạt' : ''}` }] : f?.dat ? [{ nhan: 'Thực trạng', chu: 'Đạt Final' }] : []),
        { nhan: 'Lớp', chu: `**${l.lopCu ?? O_TRONG} → ${l.lopMoi ?? O_TRONG}**` },
        ...(l.tuan ? [{ nhan: 'Vào lớp', chu: `**${l.tuan}**${l.ngayVao ? ` (thứ Hai ${ngayDu(l.ngayVao)})` : ''}` }] : []),
        { nhan: 'GVCN lớp mới', chu: l.gvcnMoi ?? '*chưa phân công*' },
      ],
      datMon: null,
    } : r.ph != null ? nd.get(r.ph) ?? null : null;
    return [r.id, {
      /* PR-28 [XM-A7]: lô mở từ bước tuyến (GVCN chỉ xem) không có dòng việc từng HV — tên + mã HV đi cùng câu này. */ ten: r.ten, ma: r.ma, emId: r.student_id,
      chuoi: (r.luot != null ? chuoi[r.luot]?.chuoi : l?.chuoi) ?? null, moTa,
      trangThai: r.trang_thai, ketQua: r.kq ?? null, ketQuaCu: r.kq ? null : r.kq_cu ?? null, ngayBao: r.trang_thai === 'xong' ? r.ngay_bao ?? null : null,
      /* Đợt 36c: HV chưa có TVV do Head giữ — không vào Kết quả chung, gán TVV ở panel của HV. */ coThe: ghi(r) && !baoPhSvc.chiGanTvv(p, r), ...(baoPhSvc.chiGanTvv(p, r) ? { ganTvv: khongTvvCua(r.consultant_user_id) } : {}),
      /* [XM-1] đầu lô đổi người / hạn cho mọi em chưa xong — giá trị đang thấy của TỪNG em (so-và-đổi). */ ptCu: r.phu_trach_id ?? null, hanChon: r.han_chon ?? null,
      ...(l ? { lopCu: l.lopCu, lopMoi: l.lopMoi, tuan: l.tuan, ngayVao: l.ngayVao, tvv: l.tvv } : {}),
      ...(deNghi.has(r.id) ? { deNghi: r.ph, choDeNghi: choDn.get(r.ph) ?? null } : {}),
      ...(i === 0 && moTaChinh.length ? { moTaChinh } : {}),
    }];
  }));
}));
api.get('/y-thuc/bao-ph/:id', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const p = moXemCaCn(principalOf(req));
  baoPhSvc.docTruocBaoPh(p, pInt(req, 'id'));
  const v = baoPhSvc.xemViecBaoPh(p, pInt(req, 'id'));
  return { ...v, tuyen: tuyenSvc.tuyenTheoKhoa(p, tuyenSvc.khoaBaoPh(v)) };   // TUYEN-0: khoá tuyến đọc từ panel (không câu tìm khoá)
}));
api.post('/y-thuc/bao-ph/ghi', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const b = yThucBody(req);
  return baoPhSvc.ghiKetQuaBaoPh(principalOf(req), { viecIds: b.viecIds, ketQua: b.ketQua, ngay: b.ngay, ghiChu: b.ghiChu, khoa: b.khoa, xuLyLuc: b.xuLyLuc });
}));
/* HAN-BAO-PH (chủ SP 03/11): sửa hạn { han: YYYY-MM-DD | null (về mặc định), hanCu } — quyền + 409 kiểm trong dịch vụ. */
api.post('/y-thuc/bao-ph/:id/han', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  giaoViecSvc.chanDeNghiHan(principalOf(req), 'bao_ph', pInt(req, 'id'));   // N119: người nhận giao tay chỉ đề nghị hạn
  return baoPhSvc.suaHanBaoPh(principalOf(req), pInt(req, 'id'), (req.body ?? {}) as Record<string, unknown>);
}));
api.post('/y-thuc/bao-ph/:id/bo', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const b = yThucBody(req);
  return baoPhSvc.boViecBaoPh(principalOf(req), pInt(req, 'id'), { lyDo: b.lyDo, lyDoKhac: b.lyDoKhac });
}));
/* PTA 30/11 (kiểm kê 2 Q3): Trao đổi với PH đã báo mà lịch họp đổi / huỷ sau đó → "Báo lại PH" mở lại CHÍNH việc đó (hạn mới) · `hoan-tac` = Hoàn tác khi chưa ghi lần mới. */
api.post('/y-thuc/bao-ph/:id/mo-lai', requireAuth, wrap((req) => {   // CV-M2: thay "Báo lại PH" — mở lại việc đã báo (nút trạng thái)
  maybeSimulateSaveFailure();
  return baoPhSvc.moLaiBaoPh(principalOf(req), pInt(req, 'id'));
}));
/* Q-RL2c: Khôi phục việc Trao đổi với PH đã bỏ (Hoàn tác 5 s của web gọi cùng đường) — quyền như Bỏ. */
api.post('/y-thuc/bao-ph/:id/khoi-phuc', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return baoPhSvc.khoiPhucViecBaoPh(principalOf(req), pInt(req, 'id'));
}));

/**
 * DRILL-DOWN DÙNG CHUNG CỦA MỌI CON SỐ (hợp đồng số liệu, PR-F). MỘT route, mọi chỉ số: nhận `id` của
 * chỉ số trong sổ và phạm vi, gọi ĐÚNG hàm đã sinh ra con số, áp CÙNG bộ quyền. Số là độ dài của tập;
 * `?rows=1` thêm dòng để vẽ danh sách. Hỏi chi nhánh ngoài quyền thì bị từ chối (403) — không trả tập
 * rút gọn; phạm vi rỗng trả rỗng, không hiểu thành toàn hệ thống.
 */
api.get('/metrics/:id', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const p = principalOf(req);
  const r = metricSet(p, String(req.params.id), {
    branchId: qInt(req, 'branchId'), skill: qStr(req, 'skill') ?? null,
    from: qStr(req, 'from') ?? null, to: qStr(req, 'to') ?? null, kind: qStr(req, 'kind') ?? null,
    program: ctTuyChon(qStr(req, 'ct')),   // PR-Pb2-a: vắng = gộp; chỉ số Ý thức / Phối hợp bỏ qua khung trong metricSet
    classId: qInt(req, 'classId'),
    ctLop: qStr(req, 'ctLop') ?? null,
  });
  return metricResponse(r, qStr(req, 'rows') === '1', p);
}));

api.get('/classes/:id/overview', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  lenhSvc.quetLenhDenHan();
  return classSvc.classOverview(principalOf(req), pInt(req, 'id'));
}));

/** Phân công giáo viên: ai đang dạy, ai xếp được, và ai đã từng dạy lớp này. */
api.get('/classes/:id/teachers', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return classSvc.classTeachers(principalOf(req), pInt(req, 'id'));
}));

/** Gửi nguyên bức tranh phân công đang hiển thị, không gửi từng thao tác thêm/bớt. */
api.put('/classes/:id/teachers', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return classSvc.setClassTeachers(principalOf(req), pInt(req, 'id'), req.body ?? {});
}));

/** PC-GV-A: lưu phân công NHIỀU lớp một lần, có hiệu lực (Ngay hôm nay / Từ tuần …) — một giao dịch, `lo` = khoá Hoàn tác. */
api.post('/phan-cong/luu', requireAuth, wrapViec((req) => {
  maybeSimulateSaveFailure();
  return phanCongGvSvc.luuPhanCong(principalOf(req), req.body ?? {});
}));
/** PC-GV-A: xem trước hộp Lưu — mỗi cặp đổi người: số Case / PA sẽ chuyển, ai viết bàn giao, số em (không ghi). */
api.post('/phan-cong/xem-truoc', requireAuth, wrap((req) => phanCongGvSvc.xemTruocLuu(principalOf(req), req.body ?? {})));
/** PC-GV-A: Hoàn tác một lần lưu (`lo`) hoặc Đổi mốc / Huỷ lịch đổi (`dao`) — 409 khi đã có thay đổi sau. */
api.post('/phan-cong/hoan-tac', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  phanCongGvSvc.hoanTacLuu(principalOf(req), { lo: req.body?.lo, dao: req.body?.dao });
  return { ok: true };
}));
/** PC-GV-A: lịch đổi chờ — Đổi mốc (tuần khác / Ngay hôm nay) · Huỷ lịch đổi. */
api.post('/phan-cong/cho/doi-moc', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return phanCongGvSvc.doiMocCho(principalOf(req), req.body?.ids, req.body?.hieuLuc);
}));
api.post('/phan-cong/cho/huy', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return phanCongGvSvc.huyCho(principalOf(req), req.body?.ids);
}));

/** Tạo lớp = lớp + phân công trong MỘT giao dịch (YC-1); tên lớp do máy ghép từ chương trình/lộ trình/số (T1). */
api.post('/classes', requireAuth, wrapViec((req) => {
  maybeSimulateSaveFailure();
  return intakeSvc.taoLopVaPhanCong(principalOf(req), req.body ?? {});
}));

/**
 * PR-QU (C): tạo NHIỀU lớp một lần — `{ rows, idempotencyKey, dryRun }`. Tất cả hoặc không gì; lỗi theo dòng trả 200 `{ ok:false, loi }`
 * để lưới gắn đúng ô (quyền sai vẫn 403 cả lô). `dryRun` = nút "Kiểm tra".
 */
api.post('/classes/bulk', requireAuth, wrapViec((req) => {
  const b = req.body ?? {};
  if (!b.dryRun) maybeSimulateSaveFailure();
  return intakeSvc.taoLopHangLoat(principalOf(req), { rows: b.rows, idempotencyKey: b.idempotencyKey ?? null, dryRun: !!b.dryRun, taoViec: b.taoViec });
}));

// ============================================================ Học viên & Lớp · hồ sơ lớp (PR-Qa)

/** Trang Học viên & Lớp: lớp + số đếm chip + cờ lọc từng học viên — một request cho cả trang (đặc tả §3.6). */
api.get('/hoc-vien-lop', requireAuth, wrap((req, res) => {
  maybeSimulateReadError();
  /* CP-HV-LOP (do-compute #2): nhớ 60 s theo principal (người + vai + phạm vi) + URL + lần ghi của trình duyệt; mọi câu ghi DB xoá (`boNhoDoc.ts`).
     `private, no-cache` + ETag sẵn của Express → trình duyệt hỏi lại kèm If-None-Match, không đổi thì 304 không thân. */
  res.set('Cache-Control', 'private, no-cache');
  const p = principalOf(req);
  return nhoDoc(`${demoToday()}|${JSON.stringify(p)}|${req.originalUrl}|${req.get('x-lu-ghi') ?? ''}`, () => trangHocVienLop(req, p));
}));
function trangHocVienLop(req: Request, p: Principal) {
  attemptSvc.batDiemGon();   // N201: câu điểm lô chỉ đọc cột tính toán (trang không có ô điểm chi tiết)
  /* OV-12f + SL2: góc "Đang SOS" = SOS hiện tại (`hv-sos-hien-tai`) trong phạm vi trang — không lọc tuần (link cũ `tuan=` bỏ qua). */
  const fSos = { phamVi: qStr(req, 'phamVi') ?? null, branchId: qInt(req, 'branchId') ?? null, cnNho: qInt(req, 'cnNho') ?? null, q: qStr(req, 'q') ?? null, tvv: qStr(req, 'tvv') ?? null };
  if (qStr(req, 'goc') === 'sos') return hocVienSosSvc.dangSos(p, fSos);
  const kem = qStr(req, 'kem'), kemSos = (kem === 'sos' || kem === 'sos-dem') && hocVienSosSvc.xemDuocSos(p), mucSos = kem === 'sos-dem' && hocVienSosSvc.chiXemMucSos(p);
  const lopKhac = () => studentSvc.timLopKhac(p, qStr(req, 'q'));
  const ds = hocVienLopSvc.danhSachHocVienLop(p, {
    branchId: qInt(req, 'branchId') ?? null, q: qStr(req, 'q') ?? null, phamVi: qStr(req, 'phamVi') ?? null,
    cnNho: qInt(req, 'cnNho') ?? null, them: qStr(req, 'them') === '1',   // OV-15h2: nhãn Bộ lọc thêm
    tvv: qStr(req, 'tvv') ?? null,   // HV-LOC-TVV: ô TVV (`toi` · id · `-` / `chua` — SV-TVV-VIEC "Bổ sung hồ sơ thiếu" của QL · `tat-ca`)
  }, { doc: [lopKhac], ...(kemSos || mucSos ? hocVienSosSvc.docTapSos(p, fSos) : {}) });
  const trang = { ...lopKhac(), ...ds };
  /* TURSO-1211: `kem=sos` — "Đang SOS" (số trên tab + góc) trong CÙNG request: lượt / điểm / Case đã nạp cho trang dùng lại (bản chép thật: SOS thêm ~50 %
     thay 100 % của request riêng). Không xem được Case → `sos: null` (trước: request riêng 403). */
  if (kem === 'sos') return { ...trang, sos: kemSos ? hocVienSosSvc.dangSos(p, fSos) : null };
  /* TD-QUET: `kem=sos-dem` — chỉ số trên tab "Đang SOS" (em · lớp · FT · TVV, cùng tập dòng `dangSos`), không Case / PA; bảng tải `goc=sos` khi mở tab. */
  if (mucSos) return { ...trang, sosDem: null, sosMuc: hocVienSosSvc.demSos(p, fSos) };
  if (kem === 'sos-dem') return { ...trang, sosDem: kemSos ? hocVienSosSvc.demSos(p, fSos) : null };
  return trang;
}

/** PC-GV-A: góc Phân công GV — cả chi nhánh một lần (QL / Quản trị / Admin chi nhánh sửa, CX xem; GV / TVV 403). */
api.get('/hoc-vien-lop/phan-cong', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return phanCongGvSvc.trangPhanCongGv(principalOf(req), qInt(req, 'branchId') ?? null);
}));
/** Trước/Sau của hồ sơ lớp mở bằng link (PR-TD2-b): id + cách chấm của `/hoc-vien-lop` mặc định, không nạp lượt. */
api.get('/hoc-vien-lop/ids', requireAuth, wrap((req) => hocVienLopSvc.idsHocVienLop(principalOf(req))));
/* OV-10b: Học viên & Lớp của TVV / CX — mỗi em một dòng theo việc của vai, chip = `chipHocVien` (cùng ô Tổng quan). */
api.get('/hoc-vien-lop/theo-vai', requireAuth, wrap((req) => {
  const p = principalOf(req);
  attemptSvc.batDiemGon();   // N201: như Học viên & Lớp (chỉ cờ / số của em, không ô điểm chi tiết)
  if (qStr(req, 'theoTrang') !== '1') return hocVienTheoVai(p, { phamVi: qStr(req, 'phamVi'), branchId: qInt(req, 'branchId') });
  /* TD-NGUOI: trang Học viên gửi CÙNG tham số phạm vi của `/hoc-vien-lop` → chọn phạm vi bằng chính `phamViTrang` (như trang trả về), để web gọi song song
     thay vì chờ `/hoc-vien-lop` về rồi mới gọi (bớt một lượt mạng). Kết quả như cũ: chi nhánh đang xem → `chi-nhanh`, còn lại mặc định của vai. */
  const { dangDung, chiNhanh, tvv } = hocVienLopSvc.phamViTrang(p, { phamVi: qStr(req, 'phamVi') ?? null, branchId: qInt(req, 'branchId') ?? null, cnNho: qInt(req, 'cnNho') ?? null, tvv: qStr(req, 'tvv') ?? null }, demoToday());
  const kq = hocVienTheoVai(p, dangDung === 'chi-nhanh' && chiNhanh ? { phamVi: 'chi-nhanh', branchId: chiNhanh } : dangDung !== 'cua-toi' && tvv !== null ? { phamVi: 'chi-nhanh' } : {});
  /* HV-LOC-TVV: ô TVV — cùng tập em với `/hoc-vien-lop` (máy chủ lọc, web không nhận em ngoài lựa chọn). */
  if (tvv === null || dangDung === 'cua-toi') return kq;
  const em = hocVienLopSvc.emTheoTvv(tvv);
  return { ...kq, rows: kq.rows.filter((r) => em.has(r.id)), ids: Object.fromEntries(Object.entries(kq.ids).map(([k, v]) => [k, v.filter((id) => em.has(id))])) as typeof kq.ids };
}));

/** OV-15f: Học viên & Lớp › Lịch thi — rà soát lịch thi thật theo tháng dự kiến (mockup 5); lưu một kết luận / ghi chú họp qua `updateCycle` + nhật ký. */
api.get('/hoc-vien-lop/lich-thi', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return lichThiSvc.danhSachLichThi(principalOf(req), {
    thang: qStr(req, 'thang') ?? null, branchId: qInt(req, 'branchId') ?? null, q: qStr(req, 'q') ?? null, phamVi: qStr(req, 'phamVi') ?? null, cnNho: qInt(req, 'cnNho') ?? null,
    tvv: qStr(req, 'tvv') ?? null,
  });
}));
api.get('/hoc-vien-lop/lich-thi/:cycleId/lich-su', requireAuth, wrap((req) => lichThiSvc.lichSuLichThiMotEm(principalOf(req), pInt(req, 'cycleId'))));
api.put('/hoc-vien-lop/lich-thi/:cycleId', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return lichThiSvc.luuLichThi(principalOf(req), pInt(req, 'cycleId'), req.body ?? {});
}));
/** OV-15f (C31): Xuất Excel danh sách học viên — nhận chính danh sách em web đang hiện (kế thừa bộ lọc), kiểm quyền xem từng em. `xemTruoc` không ghi nhật ký. */
/** BAO-CAO-PH b: Học viên & Lớp › Xuất Excel › mẫu Báo cáo PH — tập em đang hiện, chọn tháng; `xemTruoc` chỉ đếm. */
api.post('/hoc-vien-lop/xuat-bao-cao-ph', requireAuth, wrap((req) => xuatBaoCaoPhSvc.xuatBaoCaoPhNhieuDich(principalOf(req), req.body ?? {})));
api.post('/hoc-vien-lop/xuat', requireAuth, wrap((req) => xuatDsSvc.xuatDanhSach(principalOf(req), {
  ids: Array.isArray(req.body?.ids) ? req.body.ids.map(Number).filter((n: number) => Number.isInteger(n) && n > 0) : [],
  mau: req.body?.mau, cot: req.body?.cot, boLoc: req.body?.boLoc, pham: req.body?.pham, xemTruoc: !!req.body?.xemTruoc, sos: req.body?.sos,
})));

/** OV-12f: Panel một em (Học viên & Lớp › Mở) — mọi Case em người xem được thấy, tóm tắt cùng hàm với Đang SOS; ngoài phạm vi 403. */
api.get('/hoc-vien-lop/em/:id', requireAuth, wrap((req) => hocVienSosSvc.panelMotEm(principalOf(req), pInt(req, 'id'))));

/** Khu Lưu trữ (PR-LT, Q16/Q22): lớp đã kết thúc · học viên đã lưu trữ — ⋯ góc phải trang Học viên & Lớp. */
api.get('/hoc-vien-lop/luu-tru', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return luuTruSvc.danhSachLuuTru(principalOf(req), { branchId: qInt(req, 'branchId') ?? null, q: qStr(req, 'q') ?? null });
}));

/** Tab Phân tích lớp: kỹ năng × đợt, mỗi ô "số HV đạt / số HV có điểm" (đặc tả §3.7) + `kyNang` (39c: yếu gì, vì sao, phương án nào tăng điểm; BPXL null). */
api.get('/classes/:id/phan-tich-lop', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return tabPhanTichLop(principalOf(req), pInt(req, 'id'));
}));

/** Tab Học viên › Cần hỗ trợ (PR-HVL, M4): mỗi em có Case mở một khối — Case + PA + việc tiếp, theo lô (không N+1). */
api.get('/classes/:id/can-ho-tro', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return canHoTroLop(principalOf(req), pInt(req, 'id'));
}));

/** OV-3c: hồ sơ lớp FT › Học viên › Kết quả đầu ra — KQĐR QL đã chốt của em vào từ FOU/BE/ELE, 4 tuần theo đợt. Admin 403. */
api.get('/classes/:id/ket-qua-dau-ra', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return kyVongSvc.kqdrLopFt(principalOf(req), pInt(req, 'id'));
}));

/** OV-12g: Góp ý hàng tuần (chỉ đọc từ 27/10) — tuần đang xem + 3 tuần trước. */
api.get('/classes/:id/gop-y', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return gopYSvc.gopYTuan(principalOf(req), pInt(req, 'id'), qStr(req, 'tuan'));
}));
/** S12: Tiến độ trên lớp ở hồ sơ lớp — một tuần (ô lớp + bài các em); ghi ô của lớp (chữ rỗng = xoá). Bài của em đi `/students/:id/bai-tren-lop`. */
api.get('/classes/:id/tien-do', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return tienDoLopSvc.tienDoLop(principalOf(req), pInt(req, 'id'), qStr(req, 'tuan'));
}));
api.put('/classes/:id/tien-do', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return tienDoLopSvc.ghiTienDoLop(principalOf(req), pInt(req, 'id'), req.body ?? {});
}));
/** Đợt 42d-1: lưới Tiến độ ghi điểm, nhận xét, bài (một HV hoặc cả lớp) bằng một request; Hoàn tác theo lượt ghi. */
api.post('/classes/:id/tien-do/ghi', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return ghiTienDoSvc.ghiLoTienDo(principalOf(req), pInt(req, 'id'), req.body ?? {});
}));
api.post('/classes/:id/tien-do/hoan-tac', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return ghiTienDoSvc.hoanTacLuotTienDo(principalOf(req), pInt(req, 'id'), req.body ?? {});
}));
// R1-NO-NHO (D14, chủ SP 27/10): góp ý tuần chỉ đọc — ghi khoá với mọi vai, dữ liệu cũ + Lịch sử giữ.
api.put('/classes/:id/gop-y', requireAuth, wrap(() => {
  throw loi(403, 'Góp ý tuần đã chuyển sang chỉ đọc.');
}));

/** ⋮ Sửa thông tin lớp: mã lớp, LT (FT), ghi chú; chương trình chỉ khi lớp chưa có học viên và bài Test. */
api.patch('/classes/:id/thong-tin', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return thongTinLopSvc.capNhatThongTinLop(principalOf(req), pInt(req, 'id'), req.body ?? {});
}));

/** ⋮ Hồ sơ lớp › Xoá lớp / Kết thúc lớp — CHỈ Quản trị hệ thống (máy chủ kiểm `admin.config`, PR-UX3). */
api.get('/classes/:id/xoa-ket-thuc', requireAuth, wrap((req) => xoaKetThucLopSvc.xemXoaKetThuc(principalOf(req), pInt(req, 'id'))));
api.post('/classes/:id/xoa', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return xoaKetThucLopSvc.xoaLop(principalOf(req), pInt(req, 'id'));
}));
api.post('/classes/:id/ket-thuc', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return xoaKetThucLopSvc.ketThucLop(principalOf(req), pInt(req, 'id'));
}));
/** N602 ③: lớp đang hẹn kết thúc › Huỷ hẹn, và Hoàn tác của nó. */
api.post('/classes/:id/huy-hen-ket-thuc', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return xoaKetThucLopSvc.huyHenKetThuc(principalOf(req), pInt(req, 'id'));
}));
api.post('/classes/:id/huy-hen-ket-thuc/hoan-tac', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return xoaKetThucLopSvc.hoanTacHuyHen(principalOf(req), pInt(req, 'id'));
}));
/** PR-LUI-b: ⋮ Hồ sơ lớp đã kết thúc › Mở lại lớp — Quản lý của lớp hoặc Quản trị. */
api.post('/classes/:id/mo-lai', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return xoaKetThucLopSvc.moLaiLop(principalOf(req), pInt(req, 'id'), { lyDo: req.body?.lyDo, deViec: req.body?.deViec });
}));

/** ⋮ Sửa thông tin cả lớp (PR-SL): giá trị hiện tại của mọi em đang học (panel). */
api.get('/classes/:id/sua-ca-lop', requireAuth, wrap((req) => suaCaLopSvc.duLieuSuaCaLop(principalOf(req), pInt(req, 'id'))));
/** ⋮ Sửa thông tin cả lớp (PR-SL): xem trước — soát từng ô, cảnh báo MT sẽ dời. Không ghi gì. */
api.post('/classes/:id/sua-ca-lop/xem-truoc', requireAuth, wrap((req) => {
  const b = req.body ?? {};
  return suaCaLopSvc.xemTruocSuaCaLop(principalOf(req), pInt(req, 'id'), { rows: b.rows, lyDoTarget: b.lyDoTarget });
}));
/** Đợt 77d: đọc vùng dán từ Excel theo cột đã chọn, ghép với HV của lớp. Không ghi gì. */
api.post('/classes/:id/sua-ca-lop/dan', requireAuth, wrap((req) => suaCaLopSvc.docDanCaLop(principalOf(req), pInt(req, 'id'), req.body ?? {})));
/** Lưu: tất cả hoặc không gì, một giao dịch; khoá chống gửi trùng như Thêm học viên. */
api.post('/classes/:id/sua-ca-lop', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const b = req.body ?? {};
  return suaCaLopSvc.luuSuaCaLop(principalOf(req), pInt(req, 'id'), { rows: b.rows, lyDoTarget: b.lyDoTarget, idempotencyKey: b.idempotencyKey, hoanTac: b.hoanTac === true, doiMt: b.doiMt, daoMt: b.daoMt });
}));

// ============================================================ Thêm học viên hàng loạt

/** Tách dòng từ nội dung dán ở Excel/Google Sheets. Không ghi gì vào database. */
api.post('/intake/parse', requireAuth, wrap((req) => {
  const text = String(req.body?.text ?? '');
  if (!text.trim()) throw badRequest('Chưa có nội dung để đọc.');
  /* Đợt 77d: `cot` = cột người dùng đã chọn ở bảng dán, máy chủ kiểm lại. Không ghi gì nên không cần quyền mới. */
  return intakeSvc.parsePaste(text, {
    classId: Number(req.body?.classId) || null,
    coTieuDe: typeof req.body?.coTieuDe === 'boolean' ? req.body.coTieuDe : undefined,
    cot: req.body?.cot,
  }, principalOf(req));
}));

/** Xem trước: soát lỗi từng ô, gợi ý trùng hồ sơ. Vẫn không ghi gì. */
api.post('/intake/preview', requireAuth, wrap((req) => {
  const b = req.body ?? {};
  return intakeSvc.xemTruocNhap(principalOf(req), {
    rows: b.rows ?? [],
    /* Lớp của CẢ LÔ, chọn một lần ở đầu panel (mục 12.1). */
    classId: toInt(b.classId) || toInt(b.defaultClassId) || null,
    defaultStartWeek: b.defaultStartWeek ?? null,
  });
}));

api.post('/intake/commit', requireAuth, wrapViec((req) => {
  maybeSimulateSaveFailure();
  const b = req.body ?? {};
  return intakeSvc.commitIntake(principalOf(req), {
    rows: b.rows ?? [],
    classId: toInt(b.classId) || toInt(b.defaultClassId) || null,
    defaultStartWeek: b.defaultStartWeek ?? null, monDangKy: b.monDangKy ?? null,
    idempotencyKey: b.idempotencyKey, taoViec: b.taoViec,
  });
}));
/** R2 C5: Hoàn tác Thêm HV `{ nhap }` (id nhật ký của lô) — cả lô vào Thùng rác (Khôi phục 30 ngày); quá 15 phút → 409. */
api.post('/intake/hoan-tac', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return intakeSvc.hoanTacNhap(principalOf(req), req.body?.nhap);
}));

// ============================================================ Lớp thường (FOU/BE/ELE)

/** Bảng nhập điểm của lớp thường: điểm đạt / tổng điểm, đạt từ 70%. */
api.get('/regular/classes/:classId/sheet', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return regularSvc.regularSheet(principalOf(req), pInt(req, 'classId'), qStr(req, 'kind'));
}));

/** HSL-MAY-CHU: hồ sơ một lượt lớp thường — một dòng của bảng điểm lớp + lịch sử (FT: `GET /attempts/:id`). */
api.get('/regular/attempts/:id', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return regularSvc.regularAttemptDetail(moXemCaCn(principalOf(req)), pInt(req, 'id'), qStr(req, 'tong') === '1');
}));

/** N598: tổng số câu của lớp cho một bài, một môn (ô "Tổng số câu" của lưới). */
api.put('/regular/classes/:classId/tong-cau', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return regularSvc.luuTongCau(principalOf(req), pInt(req, 'classId'), req.body ?? {});
}));

/** Tạo hai bài kiểm tra của khoá theo đúng mốc TUẦN HỌC của chương trình. */
api.post('/regular/classes/:classId/plan', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const p = principalOf(req), classId = pInt(req, 'classId');
  return hoanTacLichSvc.lopCoHoanTac(p, classId, () => regularSvc.planRegularTests(p, classId));
}));

/** Nhập điểm một môn (cả điểm đạt và tổng), hoặc ghi/gỡ dấu "-" (C08 — môn đó tự dời sang tuần sau). */
api.put('/regular/attempts/:id/scores/:skill', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const b = req.body ?? {};
  return regularSvc.saveRegularScore(principalOf(req), pInt(req, 'id'), req.params.skill, {
    score: b.score, total: b.total, note: b.note, lyDo: b.lyDo, nhanXet: b.nhanXet,
    noShow: b.noShow === true ? true : b.noShow === false ? false : undefined, hoanTac: b.hoanTac === true,
    diemLucMo: b.diemLucMo,   // chấm trùng (PTA 30/11): [điểm, tổng] lúc mở
    nhanXetLucMo: b.nhanXetLucMo,   // Đợt 71e
  }, undefined, { hang: qInt(req, 'hang') ?? null });   // TOC-PUT: `?hang=<lớp của lưới>` → trả kèm hàng lưới vừa lưu
}));

/** Danh sách chương trình học đang dùng. */
/* Kèm `skills` + `checkpoints` của bảng: panel Tạo lớp vẽ ô phân công và dòng "10 tuần · Giữa khoá tuần 5 …" từ đây (PR-LOP). */
api.get('/ref/programmes', requireAuth, wrap(() =>
  [...regularSvc.allProgrammes().values()].filter((x) => x.active).sort((x, y) => x.code.localeCompare(y.code))));

// ============================================================ Lộ trình và Đánh giá GV

api.get('/students/:id/cycles', requireAuth, wrap((req) => {
  const p = principalOf(req);
  const id = pInt(req, 'id');
  require_(p, PERMISSIONS.STUDENT_VIEW, { studentId: id }, 'Học viên này nằm ngoài phạm vi bạn được xem.');
  return cycleSvc.cyclesOf(id);
}));

/** PR-TK (TK-7): khối "Các lộ trình" của hồ sơ HV — lộ trình đã đóng đọc từ bản chụp. */
api.get('/students/:id/lo-trinh', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return tongKetSvc.cacLoTrinh(moXemCaCn(principalOf(req)), pInt(req, 'id'));
}));
/** PR-TK (TK-7): ngăn "Tổng kết lộ trình" — chỉ lộ trình đã đóng (đang chạy → 404). */
api.get('/lo-trinh/:cycleId/tong-ket', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return tongKetSvc.tongKetLoTrinh(moXemCaCn(principalOf(req)), pInt(req, 'cycleId'));
}));
/** PR-TK (TK-7): tab "Tổng kết" của lớp ĐÃ KẾT THÚC. */
api.get('/classes/:id/tong-ket', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return tongKetSvc.tongKetLop(principalOf(req), pInt(req, 'id'));
}));

api.post('/students/:id/cycles', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  /* PR-Dọn (quét #20): chỉ lấy các khoá cần — không trải cả thân yêu cầu (ghi nguyên vào audit `after`). */
  const { route, targetScore, examPeriodId, startedAt, note } = (req.body ?? {}) as Record<string, any>;
  studentSvc.chanLuuTruHv(principalOf(req), pInt(req, 'id'));
  return cycleSvc.createCycle(principalOf(req), { route, targetScore, examPeriodId, startedAt, note, studentId: pInt(req, 'id') });
}));

/** Một lộ trình, để panel Kế hoạch học nạp đúng giá trị đang có. */
/** N287: xem một lộ trình — xem được HV, hoặc đang được giao Thi thật / Bước tiếp của đúng lộ trình này (đã ghi được từ LPB-1). */
const xemLoTrinh = (p: Principal, c: { id: number; student_id: number }): boolean => can(p, PERMISSIONS.STUDENT_VIEW, { studentId: c.student_id })
  || khungSvc.duocGiao(p, 'buoc_tiep', c.id) || khungSvc.duocGiao(p, 'thi_that', c.id)
  /* Sửa N287 (Đợt 3): người phụ trách / theo dõi việc dữ liệu MT của đúng HV này — panel Lịch MT / Chốt ngày thi của việc (không mở hồ sơ HV). */
  || vaiViecMtEm(p.userId, c.student_id, ['mt_trung', 'xep_lai_vang', 'mt_thi', 'du_kien_thi']) !== null;
api.get('/cycles/:id', requireAuth, wrap((req) => {
  const c = cycleSvc.cycleById(pInt(req, 'id'));
  if (!c) throw notFound('Không tìm thấy lộ trình');
  if (!xemLoTrinh(moXemCaCn(principalOf(req)), c)) throw forbidden('Học viên này nằm ngoài phạm vi bạn được xem.');
  /* THI-LAI-1-KN: KQ thi thật lần trước (đủ 4 kỹ năng) — form Kết quả thi thật lấy điểm kỹ năng em không thi lại. Một câu, chỉ lộ trình FT. */
  return c.route ? { ...c, thiTruoc: thiThatSvc.thiTruocCua(c) } : c;
}));

/** TL-GV (v20): hộp Tuần dạy khi bấm điểm thi thật — GV × số tuần × % của cả 5 kỹ năng, chỉ đọc khi bấm. */
api.get('/cycles/:id/tuan-day', requireAuth, wrap((req) => tuanDaySvc.tuanDayLoTrinh(moXemCaCn(principalOf(req)), pInt(req, 'id'))));

api.patch('/cycles/:id', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const { cu, ...b } = (req.body ?? {}) as Record<string, any>, id = pInt(req, 'id');
  return cycleSvc.neuChuaAiDoi(id, b, cu, () => cycleSvc.updateCycleCoHoanTac(principalOf(req), id, b));
}));
/** N351: MT nào dời nếu đổi Tuần bắt đầu LT và chọn "Dời MT theo" — không ghi. */
api.get('/cycles/:id/mt-se-doi', requireAuth, wrap((req) => cycleSvc.xemMtSeDoi(principalOf(req), pInt(req, 'id'), req.query.startWeek)));
/** B5-07: Hoàn tác lần đổi Tuần bắt đầu (toast) { dao }. */
api.post('/cycles/:id/tuan-bat-dau/hoan-tac', requireAuth, wrap((req) => cycleSvc.hoanTacTuanBatDau(principalOf(req), pInt(req, 'id'), (req.body ?? {}).dao)));

/** P8 MON-DANG-KY (N13): đổi môn đăng ký lộ trình FT { monDangKy: string[] | null, xemTruoc? } — xem trước = cùng hàm, không ghi. */
api.post('/cycles/:id/mon-dang-ky', requireAuth, wrap((req) => {
  const b = (req.body ?? {}) as Record<string, any>;
  if (!('monDangKy' in b)) throw badRequest('Thiếu môn học — gửi danh sách môn (null = đủ môn).');
  if (!b.xemTruoc) maybeSimulateSaveFailure();
  return cycleSvc.neuChuaAiDoi(pInt(req, 'id'), { monDangKy: b.monDangKy }, b.cu, () => hoanTacMonSvc.doiMonCoHoanTac(principalOf(req), pInt(req, 'id'), b.monDangKy, { xemTruoc: b.xemTruoc === true }));
}));
/** Đợt 52: Hoàn tác lần đổi môn { dao } — bài, Case, tín hiệu, việc về y như trước; đã có thay đổi sau đó thì 409. */
api.post('/cycles/:id/mon-dang-ky/hoan-tac', requireAuth, wrap((req) => hoanTacMonSvc.hoanTacMon(principalOf(req), pInt(req, 'id'), (req.body ?? {}).dao)));

/** LO-TRINH-THEO-HV (chủ SP 11/11): đổi lộ trình của em { route, lyDo? } — lịch MT theo lộ trình mới, lượt có điểm giữ; trả tóm tắt + `dao` (Hoàn tác). */
api.post('/cycles/:id/lo-trinh', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const b = (req.body ?? {}) as Record<string, unknown>;
  return cycleSvc.neuChuaAiDoi(pInt(req, 'id'), { route: b.route }, b.cu, () => doiLoTrinhSvc.doiLoTrinh(principalOf(req), pInt(req, 'id'), b));
}));
api.post('/cycles/:id/lo-trinh/hoan-tac', requireAuth, wrap((req) => doiLoTrinhSvc.hoanTacDoiLoTrinh(principalOf(req), pInt(req, 'id'), (req.body ?? {}).dao)));

/** Điểm xuất phát của lộ trình — phải ghi rõ NGUỒN, không lấy MT1 làm điểm đầu vào. */
api.put('/cycles/:id/baseline', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return cycleSvc.setBaseline(principalOf(req), pInt(req, 'id'), req.body ?? {});
}));

/** Kết luận cuối lộ trình. Đóng lộ trình về hành chính KHÁC với đạt Target. */
api.put('/cycles/:id/outcome', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  /* PR-TK (TK-K): thân mới { ngayThi, l, r, w, s, khongThi, ghiChu } = kết quả thi thật (máy tính OVR + Đạt / Chưa đạt). Thân cũ { outcome, score, note } giữ nguyên hành vi. */
  const body = (req.body ?? {}) as Record<string, any>;
  /* RKC (chủ SP 07/11, mở Q-B1): em đã Lưu trữ sửa được lộ trình, môn, đầu vào, Target, kết quả như em đang học — có lịch sử. */
  if (['ngayThi', 'l', 'r', 'w', 's', 'khongThi', 'ghiChu'].some((k) => k in body)) return thiThatSvc.datKetQuaThiThat(principalOf(req), pInt(req, 'id'), body);
  /* RA-2511 (N6): cờ `dongCaseKhiKetThuc` (đóng mọi Case) không nhận từ web — chỉ nơi gọi trong máy chủ truyền. */
  const { dongCaseKhiKetThuc: _bo, ...than } = body;
  return cycleSvc.setOutcome(principalOf(req), pInt(req, 'id'), than as any);
}));

/** SUA-LUU-TRU (chủ SP 07/11): Hoàn tác / Khôi phục bản trước của kết quả thi thật { auditId, hoanTac? } — cùng quyền nhập, cả em đã lưu trữ. */
api.post('/cycles/:id/thi-that/khoi-phuc', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return thiThatSvc.khoiPhucThiThat(principalOf(req), pInt(req, 'id'), req.body ?? {});
}));

/** OV-13q: Gia hạn sau thi { han, lyDo? } · `han: null` = Bỏ gia hạn — GVCN lớp cuối, Quản lý, Quản trị, TVV chi nhánh (GVBM / Admin / CX 403). */
api.get('/cycles/:id/han-sau-thi', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return thiThatSvc.docHanSauThi(principalOf(req), pInt(req, 'id'));
}));
api.put('/cycles/:id/han-sau-thi', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return thiThatSvc.datHanSauThi(principalOf(req), pInt(req, 'id'), req.body ?? {});
}));

/** OV-13m: panel Bước tiếp — trạng thái + "Đã xong" + hạn / hẹn; ai xem được hồ sơ HV thì đọc được; `coTheChon` nói người xem có chọn được không (N499 ②: GVCN có). */
api.get('/cycles/:id/buoc-tiep', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const p = moXemCaCn(principalOf(req));
  const c = cycleSvc.cycleById(pInt(req, 'id'));
  if (!c) throw notFound('Không tìm thấy lộ trình');
  /* LPB-1: người được giao Bước tiếp · N287: panel Thi thật (`quyen=1`) đọc thêm cờ này, người được giao Thi thật mở được panel của mình. */
  if (!(qStr(req, 'quyen') === '1' ? xemLoTrinh(p, c) : can(p, PERMISSIONS.STUDENT_VIEW, { studentId: c.student_id }) || khungSvc.duocGiao(p, 'buoc_tiep', c.id))) throw forbidden('Học viên này nằm ngoài phạm vi bạn được xem.');
  lenhSvc.quetLenhDenHan();   // hẹn bắt đầu tới tuần → bắt đầu trước khi đọc
  /* N224 lệch 1: chưa có KQ (mục null) — `quyen=1` (panel Thi thật) trả `coTheChon` (cùng hàm lúc chọn) + dữ liệu của form (Đợt 40c-2), không có `chon`. */
  return buocTiepSvc.trangThaiBuocTiep(p, c.id) ?? (qStr(req, 'quyen') === '1' ? buocTiepSvc.formBuocTiep(p, c.id) : null);
}));
/** Đợt 40c-2: việc và người nhận dưới ô "Giao việc" (`chon` = hoc_tiep | ket_thuc | tam_dung) — web gọi khi tích ô; cùng quyền lúc chọn. */
api.get('/cycles/:id/buoc-tiep/viec', requireAuth, wrap((req) => ({ viec: buocTiepSvc.viecSeGiaoBuocTiep(principalOf(req), pInt(req, 'id'), qStr(req, 'chon'), { tuan: qStr(req, 'tuan'), lop: qInt(req, 'lop') }) })));
/** P7 (N12, k1–k3): "Khi lưu, web sẽ" của panel Lộ trình mới — cùng hàm lúc thi hành; lỗi chọn (lớp sai loại, thiếu tên) ở `loi`. Ai xem được em thì đọc được. */
api.get('/cycles/:id/lo-trinh-moi/xem-truoc', requireAuth, wrap((req) => {
  const p = principalOf(req);
  const c = cycleSvc.cycleById(pInt(req, 'id'));
  if (!c) throw notFound('Không tìm thấy lộ trình');
  if (!can(p, PERMISSIONS.STUDENT_VIEW, { studentId: c.student_id }) && !khungSvc.duocGiao(p, 'buoc_tiep', c.id)) throw forbidden('Học viên này nằm ngoài phạm vi bạn được xem.');   // LPB-1
  return buocTiepSvc.xemTruocLoTrinhMoi(p, c.id, {
    route: qStr(req, 'route') || undefined, routeTen: qStr(req, 'routeTen') ?? undefined, boTarget: qStr(req, 'boTarget') === '1',
    lopMoiId: qStr(req, 'lopMoiId') || undefined, batDau: qStr(req, 'batDau') || undefined, mucTieu: qStr(req, 'mucTieu') || undefined,
    /* P8: `mon=listening,reading,…` (trống = chọn rỗng → lỗi ở `loi`); không gửi = môn lộ trình cũ. */
    monDangKy: qStr(req, 'mon') == null ? undefined : qStr(req, 'mon')!.split(',').filter(Boolean),
  });
}));
/** OV-8a: Bước tiếp sau thi thật — Quản lý / Quản trị (`cycle.edit` của em) và OV-12a: TVV cùng chi nhánh (`coQuyenBuocTiep`). Chọn / đổi = một giao dịch; DELETE = hoàn tác lựa chọn. */
api.post('/cycles/:id/buoc-tiep', requireAuth, wrapViec((req) => {
  maybeSimulateSaveFailure();
  return buocTiepSvc.chonBuocTiepCoHoanTac(principalOf(req), pInt(req, 'id'), req.body ?? {});   // R2 C6: Học tiếp đổi lớp trả `dao`
}));
api.delete('/cycles/:id/buoc-tiep', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return buocTiepSvc.boChonBuocTiep(principalOf(req), pInt(req, 'id'), req.query.sua === '1');   // N254: ?sua=1 = Hoàn tác một lần sửa ô
}));
/** R2 C6: Hoàn tác Học tiếp có đổi lớp `{ dao }` — em về lớp cũ, lựa chọn về "chờ chọn"; đổi tiếp sau đó → 409. */
api.post('/cycles/:id/buoc-tiep/hoan-tac-doi-lop', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return buocTiepSvc.hoanTacHocTiepDoiLop(principalOf(req), pInt(req, 'id'), req.body?.dao);
}));

/** N558: Về lộ trình cũ — Lộ trình mới đã chạy; quyền chọn Bước tiếp, không hạn thời gian. GET = hộp hỏi. */
api.get('/cycles/:id/ve-lo-trinh-cu', requireAuth, wrap((req) => veLoTrinhCuSvc.xemVeLoTrinhCu(principalOf(req), pInt(req, 'id'))));
api.post('/cycles/:id/ve-lo-trinh-cu', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return veLoTrinhCuSvc.veLoTrinhCu(principalOf(req), pInt(req, 'id'), { lopId: req.body?.lopId });
}));
api.post('/cycles/:id/ve-lo-trinh-cu/hoan-tac', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return veLoTrinhCuSvc.hoanTacVeLoTrinhCu(principalOf(req), pInt(req, 'id'), req.body?.dao);
}));

/** PR-DUYET (T44): GV của lớp gửi Đề xuất sửa thông tin HV — thành thẻ ở hộp Chờ duyệt. */
api.post('/students/:id/de-xuat-sua', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return deXuatSuaSvc.guiDeXuatSua(principalOf(req), pInt(req, 'id'), req.body ?? {});
}));

/** PR-CT (Q30-1, Q14): GVCN đề xuất chuyển lớp — thẻ Thông tin HV ở hộp Chờ duyệt; Quản lý duyệt = ra lệnh. */
api.post('/students/:id/de-xuat-chuyen-lop', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const b = (req.body ?? {}) as Record<string, any>;
  return lenhSvc.guiDeXuatChuyenLop(principalOf(req), pInt(req, 'id'), { toClassId: b.toClassId ? Number(b.toClassId) : null, tuan: typeof b.tuan === 'string' ? b.tuan : null, lyDo: b.lyDo, resetBac: b.resetBac });
}));

/** Đổi Target: có hiệu lực từ ngày ghi trở đi, KHÔNG chấm lại các lượt đã chốt. */
api.post('/cycles/:id/target-revision', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return cycleSvc.neuChuaAiDoi(pInt(req, 'id'), { target: req.body?.newTarget }, req.body?.cu, () => cycleSvc.doiTargetCoHoanTac(principalOf(req), pInt(req, 'id'), req.body ?? {}));
}));
/** Đợt 52: Hoàn tác lần đổi Target { dao }. */
api.post('/cycles/:id/target-revision/hoan-tac', requireAuth, wrap((req) => cycleSvc.hoanTacTuanBatDau(principalOf(req), pInt(req, 'id'), (req.body ?? {}).dao)));

/*
 * "GHI NHẬN NHANH CỦA GIÁO VIÊN" ĐÃ BỎ HẲN Ở VÒNG 4 — cùng với khu "Điểm chính thức".
 *
 * Owner chốt 13/09/2026: giữ thêm một đường chấm điểm chạy song song với điểm MT tạo ra hai
 * nguồn số liệu đá nhau, và đó là thứ đang làm bảng biểu lộn xộn. Giáo viên muốn ghi nhận
 * gì về một em thì bấm "+ Case" — ghi vào đó thì việc có người chịu trách nhiệm, có phương
 * án và có kết quả.
 */

// ============================================================ Lộ trình lớp và lịch MT

/** Lớp đang ở tuần thứ mấy, sắp thi gì, và đã hết chương trình chưa. */
api.get('/classes/:id/progress', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const id = pInt(req, 'id');
  require_(principalOf(req), PERMISSIONS.ATTEMPT_VIEW, { classId: id }, 'Lớp này nằm ngoài phạm vi bạn được xem.');   // PR-Dọn (quét #10)
  const pr = scheduleSvc.classProgress(id);
  /* K2-22: dòng tóm tắt MT của lớp FT (panel Tuần khai giảng) — chỉ người xem được lớp; người khác không có dòng này. */
  const tomTatMt = pr.programmeCode === 'FT' && can(principalOf(req), PERMISSIONS.ATTEMPT_VIEW, { classId: id }) ? scheduleSvc.tomTatMt(id) : null;
  /* B5-06: số bài dời theo mốc — panel báo "n bài sẽ về tuần đã qua" khi sửa mốc (lớp thường, một câu). */
  const baiTheoMoc = pr.totalWeeks ? scheduleSvc.soBaiTheoMoc(id, pr) : null;
  return { ...pr, tomTatMt, baiTheoMoc };
}));

/**
 * KẾ HOẠCH CHUYỂN TIẾP khi lớp học hết chương trình (mục 6.1) — chỉ đọc.
 * Trả về chương trình kế tiếp theo luồng mặc định, lớp chuyển đến đang có, và danh sách học viên.
 */
/** N50 (7) (rà PTA ⑨): lớp đích chi nhánh khác cho ô lớp của MỘT em ở trang Cuối khoá — chỉ tải khi QL mở ô đó. */
api.get('/classes/:id/transition/lop-khac', requireAuth, wrap((req) => transitionSvc.lopKhacChiNhanh(principalOf(req), pInt(req, 'id'))));
api.get('/classes/:id/transition', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  lenhSvc.quetLenhDenHan();
  const p = principalOf(req), id = pInt(req, 'id');
  return { ...transitionSvc.transitionPlan(p, id), luotChot: hoanTacChuyenNgaySvc.luotChotGanNhat(p, id) };
}));

/**
 * PR-CT (Q30-1): RA LỆNH chuyển lớp (không chuyển ngay) — Quản lý lớp nguồn quyết em nào · lớp chuyển đến · tuần bắt đầu; tới Thứ Hai đó web tự thi hành
 * (`thiHanhLenhDenHan`). GVCN, GVBM → 403.
 */
api.post('/classes/:id/transition', requireAuth, wrapViec((req) => {
  maybeSimulateSaveFailure();
  return hoanTacChuyenNgaySvc.chotCaLop(principalOf(req), pInt(req, 'id'), req.body ?? {});
}));
api.post('/classes/:id/hoan-tac-chuyen-ngay', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return hoanTacChuyenNgaySvc.hoanTacChuyenNgay(principalOf(req), pInt(req, 'id'), req.body?.dao, 'classes');
}));

api.patch('/lenh-chuyen/:id', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  lenhSvc.suaLenh(principalOf(req), pInt(req, 'id'), lenhSvc.suaTuBody(req.body));
  return { ok: true };
}));

api.post('/lenh-chuyen/:id/huy', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  lenhSvc.huyLenh(principalOf(req), pInt(req, 'id'), req.body?.lyDo);
  return { ok: true };
}));

/** Bàn giao (Q30-2): phiếu cả lớp nguồn (một lần đọc), một phiếu, GVBM ghi môn mình, GVCN xác nhận / nhắc. */
api.get('/lenh-chuyen/ban-giao', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const lop = qInt(req, 'lop');
  if (!lop) throw badRequest('Cần lớp (lop).');
  return banGiaoSvc.phieuBanGiao(principalOf(req), { lopNguonId: lop, mon: qStr(req, 'mon') ?? undefined, chon: qInt(req, 'lenh'), chiDot: qStr(req, 'dot') === '1', dich: qInt(req, 'dich'), sap: qStr(req, 'sap') === '1' });   // N261: `dich` = mở từ lớp đích   // BAN-GIAO-DOT: thêm đợt của em mở thẳng
}));
api.get('/lenh-chuyen/:id/ban-giao', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return banGiaoSvc.phieuBanGiao(moXemCaCn(principalOf(req)), { lenhId: pInt(req, 'id') });
}));
api.put('/lenh-chuyen/:id/ban-giao-mon', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  banGiaoSvc.ghiMon(principalOf(req), pInt(req, 'id'), String(req.body?.mon ?? ''), String(req.body?.noiDung ?? ''), req.body?.vuaLuu);   // `vuaLuu`: xem `giuChuMoi`
  return { ok: true };
}));
/** GD-20b: Hoàn tác "Chèn cho n em" — gỡ câu môn vừa chèn (chỉ khi câu còn đúng như vừa chèn). */
api.post('/lenh-chuyen/:id/ban-giao-mon/go-chen', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return { ok: banGiaoSvc.goMonVuaChen(principalOf(req), pInt(req, 'id'), String(req.body?.mon ?? ''), String(req.body?.noiDung ?? '')) };
}));
/** L05 c7: GVCN lớp nguồn / QL bỏ (✕) hoặc khôi phục một môn khỏi bàn giao của một em — `{ mon, bo }`. */
api.post('/lenh-chuyen/:id/ban-giao-mon/bo', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  banGiaoSvc.boMonBanGiao(principalOf(req), pInt(req, 'id'), String(req.body?.mon ?? ''), req.body?.bo !== false);
  return { ok: true };
}));
api.post('/lenh-chuyen/:id/xac-nhan', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  banGiaoSvc.xacNhanBanGiao(principalOf(req), pInt(req, 'id'), String(req.body?.nhanXetChung ?? ''), req.body?.vuaLuu);
  return { ok: true };
}));
/* N577: xác nhận một lần các HV `{ ids }` của lớp nguồn đã có nhận xét · Hoàn tác đúng lần bấm đó `{ ids, luc }`. */
api.post('/classes/:id/ban-giao/xac-nhan', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return banGiaoSvc.xacNhanNhieu(principalOf(req), pInt(req, 'id'), req.body ?? {});
}));
api.post('/classes/:id/ban-giao/xac-nhan/hoan-tac', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return banGiaoSvc.hoanTacXacNhanNhieu(principalOf(req), pInt(req, 'id'), req.body ?? {});
}));
/* OV-7a: sửa nhận xét chung của phiếu đã xác nhận (tới ngày thi hành lệnh; sau đó chỉ Quản lý). */
api.put('/lenh-chuyen/:id/ban-giao', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  banGiaoSvc.suaBanGiao(principalOf(req), pInt(req, 'id'), String(req.body?.nhanXetChung ?? ''), req.body?.vuaLuu);
  return { ok: true };
}));
/* N540 ③: sửa hạn bàn giao của MỘT HV — { han: 'YYYY-MM-DD' | null (về hạn theo tuần chuyển), hanCu, hoanTac? } → { lan }: gửi lại ở `hoanTac` để Hoàn tác. */
api.put('/lenh-chuyen/:id/han-ban-giao', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return { ok: true, ...banGiaoSvc.suaHanLenh(principalOf(req), pInt(req, 'id'), (req.body ?? {}) as Record<string, unknown>) };
}));
/* ④c (PTA 03/12): GVCN lớp nguồn / Head mở lại phiếu đã xác nhận — về chưa xác nhận, việc GVBM không sinh lại. */
api.post('/lenh-chuyen/:id/mo-lai', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  banGiaoSvc.moLaiBanGiao(principalOf(req), pInt(req, 'id'));
  return { ok: true };
}));
api.post('/lenh-chuyen/:id/mo-lai/hoan-tac', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  banGiaoSvc.hoanTacMoLaiBanGiao(principalOf(req), pInt(req, 'id'));
  return { ok: true };
}));
/* PR-B: nhận xét chung của GVCN lưu nháp khi rời ô (chưa xác nhận) — Xác nhận vẫn kiểm ≥ 15 ký tự. */
api.put('/lenh-chuyen/:id/nhan-xet-nhap', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  banGiaoSvc.luuNhapNhanXet(principalOf(req), pInt(req, 'id'), req.body?.nhanXetChung, req.body?.vuaLuu);
  return { ok: true };
}));

/** PR-B: bàn giao khi đổi GV — phiếu, góp ý mỗi em mỗi cột (lưu khi rời ô), nhận xét chung (tuỳ chọn), xác nhận. */
api.get('/ban-giao-gv/:id', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return banGiaoGvSvc.phieuBanGiaoGv(principalOf(req), pInt(req, 'id'));
}));
/** GD-20b: Hoàn tác "Chèn cho n em" — gỡ góp ý vừa chèn (chỉ khi góp ý còn đúng như vừa chèn). */
api.post('/ban-giao-gv/:id/gop-y/go-chen', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return { ok: banGiaoGvSvc.goGopYVuaChen(principalOf(req), pInt(req, 'id'), req.body ?? {}) };
}));
api.put('/ban-giao-gv/:id/gop-y', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  banGiaoGvSvc.ghiGopYGv(principalOf(req), pInt(req, 'id'), req.body ?? {});
  return { ok: true };
}));
api.put('/ban-giao-gv/:id/nhan-xet', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  banGiaoGvSvc.ghiNhanXetChungGv(principalOf(req), pInt(req, 'id'), req.body?.nhanXetChung, req.body?.vuaLuu);
  return { ok: true };
}));
api.post('/ban-giao-gv/:id/xac-nhan', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return { ok: true, ...banGiaoGvSvc.xacNhanBanGiaoGv(principalOf(req), pInt(req, 'id')) };
}));
/* N577: xác nhận một phần `{ ids }` · Hoàn tác đúng lần bấm đó `{ ids, luc }`. */
api.post('/ban-giao-gv/:id/xac-nhan-hv', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return banGiaoGvSvc.xacNhanHvGv(principalOf(req), pInt(req, 'id'), req.body ?? {});
}));
api.post('/ban-giao-gv/:id/xac-nhan-hv/hoan-tac', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return banGiaoGvSvc.hoanTacXacNhanHvGv(principalOf(req), pInt(req, 'id'), req.body ?? {});
}));
/* PR-38c (N251 mục 7): Mở lại bàn giao đã xác nhận · Hoàn tác Mở lại (người vừa mở, trong thời gian hoàn tác). */
api.post('/ban-giao-gv/:id/mo-lai', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  banGiaoGvSvc.moLaiBanGiaoGv(principalOf(req), pInt(req, 'id'));
  return { ok: true };
}));
api.post('/ban-giao-gv/:id/mo-lai/hoan-tac', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  banGiaoGvSvc.hoanTacMoLaiBanGiaoGv(principalOf(req), pInt(req, 'id'));
  return { ok: true };
}));

/**
 * Đổi tuần bắt đầu và mốc kiểm tra của lớp. Quyền: Admin CN và Quản lý CN (mục 7.6).
 * Đặt mốc về trống là quay lại mốc mặc định của chương trình, không phải xoá mốc.
 */
/** N351: MT nào dời nếu đổi khai giảng lớp FT và chọn "Dời MT theo" — không ghi. */
api.get('/classes/:id/progress/mt-se-doi', requireAuth, wrap((req) => scheduleSvc.xemMtKhaiGiang(principalOf(req), pInt(req, 'id'), Number(req.query.startPeriodId))));
api.patch('/classes/:id/progress', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return scheduleSvc.setClassProgress(principalOf(req), pInt(req, 'id'), req.body ?? {});
}));

/** Lịch MT hệ thống ĐỀ XUẤT cho một lộ trình FT, tính từ tuần bắt đầu học. */
api.get('/cycles/:id/suggested-mocks', requireAuth, wrap((req) => {
  /* PR-Dọn (quét #10): chỉ người xem được em của lộ trình. */
  const c = cycleSvc.cycleById(pInt(req, 'id'));
  if (!c) throw notFound('Không tìm thấy lộ trình');
  if (!xemLoTrinh(principalOf(req), c)) require_(principalOf(req), PERMISSIONS.STUDENT_VIEW, { studentId: c.student_id }, 'Học viên này nằm ngoài phạm vi bạn được xem.');
  /* PR-LM: lịch đề xuất ghép lượt thật (trạng thái, tuần từng kỹ năng, kỳ vọng) — panel Lộ trình xếp / dời / huỷ lịch / nhập điểm tại chỗ. */
  const bang = keHoachSvc.lichMtLoTrinh(c.id);
  const ctx = { classId: bang.classId, studentId: c.student_id };
  /* PR-OV2a: Admin xếp được lịch nhưng không khôi phục kết quả (`attempt.cancel`). */
  return { ...bang, coTheXep: moSuaLichTestSvc.choSuaLichTest(principalOf(req), ctx), coTheKhoiPhuc: moSuaLichTestSvc.choKhoiPhucLuot(principalOf(req), ctx),   // N63 ②
    ...moSuaLichTestSvc.coHopKyNang(principalOf(req), ctx) };   // RA-2511 (N57): cờ HopKyNang theo lớp
}));

/**
 * Áp lịch đề xuất vào thực tế. KHÔNG đụng vào lượt người đã chốt tay và lượt đã làm xong —
 * đó là toàn bộ ý nghĩa của thao tác này.
 */
api.post('/cycles/:id/apply-suggested-mocks', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  /* R2 C7: chụp lịch của em (`dao`) — Hoàn tác = `/ke-hoach-test/hoan-tac`, các lượt vừa tạo / dời về như trước. */
  const p = principalOf(req), id = pInt(req, 'id');
  return hoanTacLichSvc.emCoHoanTac(p, true, { studentId: cycleSvc.cycleById(id)?.student_id }, () => scheduleSvc.applySuggestedMockWeeks(p, id));
}));

// ============================================================ Case học vụ

/**
 * Giáo viên báo vấn đề — KHÔNG cần chờ Mock, không tạo bài đánh giá giả.
 * `sos_level` để trống: SOS 1/2/3 là số kỹ năng dưới kỳ vọng ở một bài, ở đây chưa có bài.
 */
api.post('/cases/report', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const b = req.body ?? {};
  /* CASE-NHIEU: có `kyNang` (mảng) = tạo nhiều kỹ năng một lần; không thì một kỹ năng như cũ. */
  return Array.isArray(b.kyNang) ? caseSvc.reportIssues(principalOf(req), b) : caseSvc.reportIssue(principalOf(req), b);
}));

/**
 * NHẬP BÙ MỘT CASE ĐÃ XỬ LÝ XONG TỪ LÂU (PR-C Task 3, mục 10.3). Xem `backfillCase` ở
 * `cases.ts` — reuse trọn vẹn `reportIssue`/`recordIntervention`/`closeCaseOutcome`, chỉ
 * khác ở những gì KHÔNG được sinh ra (bảy chốt chặn mục 10.4).
 */
api.post('/cases/backfill', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return caseSvc.backfillCase(principalOf(req), req.body ?? {});
}));

/* PR-LT2a (N4, Q14): bốn đường `/signals/pending…` đã bỏ — lớp thường không còn "Tạo Case / Bỏ qua"; Giữa khoá tự tạo Case. */

api.get('/cases', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return caseSvc.listCases(principalOf(req), {
    branchId: toInt(req.query?.branchId), classId: toInt(req.query?.classId),
    studentId: toInt(req.query?.studentId),
    status: qStr(req, 'status'), origin: qStr(req, 'origin'),
    skill: qStr(req, 'skill'), queue: qStr(req, 'queue'),
    classKind: qStr(req, 'classKind'),
    ownerUserId: toInt(req.query?.ownerUserId),
    noOwner: qStr(req, 'noOwner') === '1',
    /* Có `cycleId` = chỉ lộ trình đó; không có = TOÀN BỘ hành trình, kể cả lớp cũ. */
    cycleId: toInt(req.query?.cycleId),
    kemTam: qStr(req, 'kemTam') === '1',   // N271 a: hồ sơ lớp
  });
}));

/*
 * ĐƯỜNG `/outcomes` ĐÃ BỎ cùng với bảng "Phương án & kết quả" đứng riêng (mục 15.1).
 *
 * Nó là CÁCH ĐẾM THỨ HAI cho cùng một câu hỏi "những gì đã làm có ăn thua không", chạy
 * song song với `cases/effectiveness.ts`. Hai cách đếm cho một câu hỏi thì sớm muộn cũng ra
 * hai con số, và lúc đó không ai biết tin bên nào. Nay chỉ còn một nơi sở hữu luật 15.3.
 */

/* PR-GV: hồ sơ giáo viên + danh sách sau một số. `:id`/`lop`/`cn` là số nguyên dương (sai → 400); quyền kiểm ở `phamViHoSoGv`. */
const soDuong = (v: unknown, ten: string): number | null => {
  if (v === undefined || v === '') return null;
  const n = Number(v);
  if (typeof v !== 'string' || !/^\d+$/.test(v) || !Number.isSafeInteger(n) || n < 1) throw loi(400, 'Tham số "{ten}" không hợp lệ.', { ten });
  return n;
};
/** Bảng giáo viên của một chi nhánh (đặt TRƯỚC `/giao-vien/:id`). Không xếp hạng: sắp theo tên. */
/* UI-CON-LAI k1: nhóm Giáo viên của ô tìm thanh trên — chỉ GV người xem mở được hồ sơ (`phamViHoSoGv`). */
/* GD-1 "+ Task": tìm em (ô gõ tên) — một câu, phạm vi xem học viên (`timHocVien`). */
/* GD-4a [XM-A]: `lop=toi` — "+ Task" chỉ em lớp mình (trừ QL / Quản trị). */
api.get('/tim/hoc-vien', requireAuth, wrap((req) => studentSvc.timHocVien(principalOf(req), qStr(req, 'q'), qStr(req, 'lop') === 'toi')));
api.get('/tim/giao-vien', requireAuth, wrap((req) => timGiaoVien(principalOf(req), qStr(req, 'q'))));
api.get('/giao-vien', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return bangGvChiNhanh(principalOf(req), { cn: soDuong(req.query.cn, 'cn'), ct: qStr(req, 'ct') ?? null });
}));
api.get('/giao-vien/:id', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return hoSoGiaoVien(principalOf(req), soDuong(req.params.id, 'id') ?? pInt(req, 'id'));
}));
api.get('/giao-vien/:id/viec', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return viecHoSoGv(principalOf(req), soDuong(req.params.id, 'id') ?? pInt(req, 'id'));
}));
/* V5 SV-SO2: số hồ sơ GV theo kỳ (`tu`, `den` = Thứ Hai, ≤ 13 tuần; vắng = 4 tuần tới tuần này) + panel chỉ đọc của một số (`cot`). */
api.get('/giao-vien/:id/chi-so', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return giaoVienPtSvc.chiSoHoSoGv(principalOf(req), soDuong(req.params.id, 'id') ?? pInt(req, 'id'), { tu: qStr(req, 'tu') ?? null, den: qStr(req, 'den') ?? null, ct: qStr(req, 'ct') ?? null });
}));
api.get('/giao-vien/:id/chi-so/o', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return giaoVienPtSvc.oChiSoHoSoGv(principalOf(req), soDuong(req.params.id, 'id') ?? pInt(req, 'id'),
    { tu: qStr(req, 'tu') ?? null, den: qStr(req, 'den') ?? null, ct: qStr(req, 'ct') ?? null, cot: qStr(req, 'cot') ?? '', loc: qStr(req, 'loc') ?? null, cn: soDuong(req.query.cn, 'cn') });
}));
api.get('/giao-vien/:id/o', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return oHoSoGv(principalOf(req), soDuong(req.params.id, 'id') ?? pInt(req, 'id'), {
    cot: qStr(req, 'cot') ?? '', lop: soDuong(req.query.lop, 'lop'), tt: qStr(req, 'tt') ?? null,
    cn: soDuong(req.query.cn, 'cn'), ct: qStr(req, 'ct') ?? null, nhom: qStr(req, 'nhom') ?? null, qh: qStr(req, 'qh') === '1',
  });
}));

/**
 * Sự kiện nổi bật: tuần này, tuần tới, tuần nữa có gì đáng để ý (mục 3.5).
 * Đây là SỰ KIỆN sắp đến, không phải việc đang nợ — nên tách hẳn khỏi `/my-work`.
 */
api.get('/highlights', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return highlightSvc.highlights(principalOf(req), { branchId: qInt(req, 'branchId'), program: ctTuyChon(qStr(req, 'ct')) });   // GV: Lịch sắp tới gộp hai khung
}));

// ============================================================ Tổng quan (PR-Pa, đặc tả §3.2)

/** Tầng 1 Quản lý: Cần xử lý + Cần bạn quyết — theo khung `ct=ft|thuong` (SL2, 9.1-4); vắng = gộp hai khung. Mọi số đi qua `metricSet` — cùng số với `/metrics/:id`. */
api.get('/tong-quan/quan-ly', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  lenhSvc.quetLenhDenHan();
  return tongQuanSvc.tongQuanQuanLy(principalOf(req), { branchId: qInt(req, 'branchId') ?? null, ct: ctTuyChon(qStr(req, 'ct')) });
}));


/** Khối giáo viên (PR-VAI-a Q12): Lớp tôi dạy theo khung `ct=ft|thuong` — thay "Học viên cần hỗ trợ". */
/* OV-10c: Tổng quan TVV ("Học viên của tôi") / CX ("Số liệu") — ô đếm học viên, cùng nguồn chip Học viên & Lớp. */
api.get('/tong-quan/hoc-vien', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  if (qStr(req, 'o') === 'cho-buoc-tiep') return oChoBuocTiep(principalOf(req), { branchId: qInt(req, 'branchId') ?? null });   // PR-15 K1-20: panel của ô
  return soHocVien(principalOf(req), { branchId: qInt(req, 'branchId') ?? null, hop: qStr(req, 'hop') === '1' });
}));
/* OV-10c: Tổng quan Admin — tab "Mock Test" (4 ô + GV chấm quá hạn); mỗi số từ hàm của màn ô đó mở. */
api.get('/tong-quan/mock-test', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return tongQuanMt(principalOf(req), { branchId: cnBpxl(req, qInt(req, 'branchId')) ?? null });
}));
/* M6 6b-4: panel "GV chấm quá hạn" — không `gv`: Admin (cùng tập khối Mock Test); `gv` (id · 0 · -1): QL, cùng tập Trễ chấm của GV đó (Q8). */
api.get('/tong-quan/gv-tre', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const gvChu = req.query.gv === undefined ? null : String(req.query.gv).trim();
  if (gvChu !== null && !/^-?\d+$/.test(gvChu)) throw badRequest('Thiếu giáo viên.');
  return gvTre(principalOf(req), { branchId: qInt(req, 'branchId') ?? null, ct: chuongTrinhTuThamSo(qStr(req, 'ct')), ...(gvChu !== null ? { gv: Number(gvChu) } : {}) });
}));
api.get('/tong-quan/lop-toi-day', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return tongQuanSvc.lopToiDay(principalOf(req), { ct: chuongTrinhTuThamSo(qStr(req, 'ct')) });
}));
/** SV-TQ-GV: Tổng quan GV hai khối — Kỹ năng tôi dạy · Lớp tôi chủ nhiệm (chỉ lớp của chính người gọi). */
api.get('/tong-quan/lop-toi-day/hai-khoi', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return tongQuanSvc.lopToiDayHaiKhoi(principalOf(req), req.query.gon === '1');   // TURSO-5: `?gon=1` = hồ sơ GV (không `chiSo`)
}));
/** Một ô số của Lớp tôi dạy → danh sách tạo nên nó (G-10). Lớp không dạy → 403. */
api.get('/tong-quan/lop-toi-day/o', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const classId = qInt(req, 'classId');
  if (!classId) throw badRequest('Thiếu lớp.');
  return tongQuanSvc.oLopToiDay(principalOf(req), { ct: chuongTrinhTuThamSo(qStr(req, 'ct')), classId, cot: qStr(req, 'cot') ?? '' });
}));

/** OV-15h1: Tổng quan QL phần theo khung MỘT GET — Lớp cần chú ý + Tuần này + Trễ chấm theo GV, gọi lại đúng hàm của các đường cũ (số không đổi). */
api.get('/tong-quan/ql', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return tongQuanQlSvc.tongQuanQl(principalOf(req), { branchId: qInt(req, 'branchId') ?? null, ct: chuongTrinhTuThamSo(qStr(req, 'ct')) });
}));
/** UI-TONG-QUAN: Tổng quan V5 QL / QT / CX MỘT GET — chỉ số + Lớp cần chú ý (chế độ lớp) / Theo chi nhánh + Trễ chấm, gọi lại hàm tập của Phân tích. */
api.get('/tong-quan/v5', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  /* UI-PHAN-TICH: Báo cáo HV gửi khoảng đang chọn (`kieu`/`tu`/`den`) — vắng = kỳ mặc định của Tổng quan. */
  /* Phân tích V2 · Chi nhánh (XM-2, PTA chốt): `baoCao=chi-nhanh` = CHỈ phần báo cáo Chi nhánh cần (không Case / SOS / Trễ chấm của Tổng quan) — cùng hàm tập. */
  if (qStr(req, 'baoCao') === 'chi-nhanh') {
    const k = khoangOf(req) ?? khoangChiNhanhMacDinh(demoToday());
    return chiNhanhSvc.chiNhanhV2(principalOf(req), { branchId: qInt(req, 'branchId') ?? null, ct: chuongTrinhTuThamSo(qStr(req, 'ct')), tu: k.tu, den: k.den });
  }
  attemptSvc.batDiemGon();   // N201: như Học viên & Lớp
  const tq = tongQuanV5Svc.tongQuanV5(principalOf(req), { branchId: qInt(req, 'branchId') ?? null, ct: chuongTrinhTuThamSo(qStr(req, 'ct')), ky: khoangOf(req), gon: qStr(req, 'gon') === '1' });
  /* D-03: bỏ `kemBaoCao` + `GET /phan-tich/bao-cao` (không client nào gọi; web Báo cáo dùng `baoCao=chi-nhanh` + `/phan-tich/bao-cao/o`). */
  /* NHẸ HƠN PR-3 (PTA rà #2002, Turso): Tổng quan Head / Quản trị / Admin — kèm CHÍNH `dong` Công việc "Tất cả" (`myWork` nguoi=tat-ca, cùng hàm, cùng quyền
     route `/my-work`) trong CÙNG request: lượt / lịch kỹ năng / điểm đọc một lần cho cả SOS lẫn việc (bộ nhớ request `nhoTheoId`). */
  if (qStr(req, 'kemViec') === '1') {
    const p = principalOf(req);
    /* TQ-QT-NHE A2 (PTA 24/11): `cuaToi=<chi nhánh | 0>` — kèm CHÍNH `/my-work?branchId=` "Của tôi" (cùng hàm `viecCuaToi`) cho badge / chuông của App:
       trang Tổng quan khỏi một GET `/my-work` riêng (QT toàn hệ thống −41 câu, phần kèm +~18 nhờ bộ nhớ request). Web chỉ xin khi bản badge đã cũ. */
    const cuaToiCn = qStr(req, 'cuaToi');
    const cuaToi = cuaToiCn === undefined ? {} : (lenhSvc.quetLenhDenHan(), { cuaToi: viecCuaToi(p, Number(cuaToiCn) || null) });
    if (!can(p, PERMISSIONS.WORK_VIEW, { anyScope: true }) || !phamViXemViec(p)) return { ...tq, viec: null, ...cuaToi };
    return { ...tq, viec: nheMyWork(myWork(p, { branchId: tq.branchId, nguoi: 'tat-ca', tachCuaToi: true, kemVai: true })).dong, ...cuaToi };
  }
  return tq;
}));
/** Phân tích V2 · Chi nhánh: panel ô mới — `o` = vao · ket-thuc · chua-co-kq (em). Dưới `/tong-quan` như GET của báo cáo. */
api.get('/tong-quan/chi-nhanh-v2/o', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const k = khoangOf(req) ?? khoangChiNhanhMacDinh(demoToday());
  const f = { branchId: qInt(req, 'branchId') ?? null, ct: chuongTrinhTuThamSo(qStr(req, 'ct')), tu: k.tu, den: k.den, o: qStr(req, 'o') ?? '', khoa: qStr(req, 'khoa') ?? null };
  /* Cuối khoá lớp thường (PTA rà #1408): số EM theo dải % tổng — panel bảng bài, mỗi em một dòng. */
  if (f.o.startsWith('ck-')) return chiNhanhSvc.oCuoiKhoaChiNhanh(principalOf(req), f);
  const x = chiNhanhSvc.oChiNhanh(principalOf(req), f);
  return { n: x.n, unit: 'hoc-vien', tieuDe: x.tieuDe, rows: rowsFor('hoc-vien', x.ids, undefined, principalOf(req)) };
}));
/** GD-8a: trang đầu TVV MỘT GET — em của TVV (HV của tôi) + chỉ số; `tvv` = Quản lý / Quản trị xem em của một TVV. GD-8: thay `/tong-quan/tvv` (đã gỡ). */
api.get('/tong-quan/tvv/em', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return emCuaTvv(principalOf(req), { tvv: qInt(req, 'tvv') ?? null });
}));
api.get('/tong-quan/tvv/o', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return tongQuanV5Svc.oTongQuanTvv(principalOf(req), qStr(req, 'o') ?? '');
}));

/** Bảng Theo chi nhánh → lớp. Chỉ số của từng ô; danh sách ô ở route dưới. */
api.get('/tong-quan/chi-nhanh', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return bangSvc.bangChiNhanh(principalOf(req), { branchId: qInt(req, 'branchId') ?? null, ct: chuongTrinhTuThamSo(qStr(req, 'ct')) });
}));

/** Danh sách đúng những bản ghi tạo nên MỘT ô của bảng (G-10). */
api.get('/tong-quan/chi-nhanh/o', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return bangSvc.oBangChiNhanh(principalOf(req), {
    branchId: qInt(req, 'branchId') ?? null, ct: chuongTrinhTuThamSo(qStr(req, 'ct')),
    cot: qStr(req, 'cot') ?? '', khoa: qStr(req, 'khoa') ?? '',
    chuY: qStr(req, 'chuY') === '1',   // OV-15h1: ô của "Lớp cần chú ý"
  });
}));

/** Đợt 77e: Tổng quan CX, bảng "HV cần chú ý" (8 HV đầu, còn thiếu gì, ai phải làm). */
api.get('/tong-quan/hv-can-chu-y', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  attemptSvc.batDiemGon();
  return hvCanChuY(principalOf(req), { branchId: qInt(req, 'branchId') ?? null, ct: chuongTrinhTuThamSo(qStr(req, 'ct')) });
}));
/** TQ-SOS-CN: em SOS 2–3 của một chi nhánh (ô bảng "Theo chi nhánh", Tổng quan QT / CX) — chỉ đọc khi bấm. */
api.get('/tong-quan/chi-nhanh/sos23', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const ids = (qStr(req, 'ids') ?? '').split(',').map(Number).filter((x) => Number.isInteger(x) && x > 0);
  /* PR-15 K1-21: `tong=1` = em SOS 2–3 của CẢ phạm vi (ô Cần xử lý / HV cần chú ý) — máy chủ tự lấy tập, URL không mang ~227 id. */
  return bangSvc.sos23ChiNhanh(principalOf(req), { branchId: qInt(req, 'branchId') ?? null, ids, tong: qStr(req, 'tong') === '1' ? chuongTrinhTuThamSo(qStr(req, 'ct')) : null });
}));

/** P14 DICH (N19): dịch chữ GV nhập — máy chủ tự đọc chữ theo (bang, cot) cố định, quyền như đường đọc (gồm hồ sơ "Chỉ xem", N368 ④); không ghi đè chữ gốc. */
api.post('/dich', requireAuth, wrap((req) => dichSvc.dich(moXemCaCn(principalOf(req)), req.body ?? {})));
api.get('/cases/:id', requireAuth, wrap((req) => {
  const c = caseSvc.caseDetail(moXemCaCn(principalOf(req)), pInt(req, 'id'), true);
  return 'interventions' in c ? { ...c, ketQuaDaXoa: khoiPhucRacSvc.ketQuaDaXoa(principalOf(req), c.id, c.student?.id ?? null) } : c;   // Đợt 62b
}));

/** Đợt 39b: gợi ý ô "Bài, dạng bài" của Kết quả PA — web chỉ gọi khi bấm vào ô. Quyền thường, không mở cho người chỉ xem cả chi nhánh: họ không ghi kết quả. */
api.get('/cases/:id/goi-y-bai', requireAuth, wrap((req) => caseSvc.goiYBai(principalOf(req), pInt(req, 'id'))));

/** Ghi một tác động. Một Case có nhiều tác động. */
api.post('/cases/:id/interventions', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return caseSvc.recordIntervention(principalOf(req), pInt(req, 'id'), req.body ?? {});
}));

/**
 * CASE TỪ SOS (SOS v4, PR-SOS → OV-12c): Progress Test — Xác nhận Case MỘT bước (nhóm + mô tả + PA Bổ trợ); Case MT — nguyên nhân từ nhận xét,
 * chỉ Xác nhận PA theo quy chế; hoặc gửi "Không cần theo dõi" cho Quản lý duyệt. Quyền kiểm ở máy chủ theo ĐÚNG kỹ năng của Case (C02). Đường cũ `/confirm`, `/replace` đã gỡ.
 */
api.post('/cases/:id/xac-nhan', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return sosAutoSvc.xacNhanCase(principalOf(req), pInt(req, 'id'), (req.body ?? {}) as any);
}));
api.post('/interventions/:id/xac-nhan-pa', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return sosAutoSvc.xacNhanPaQuyChe(principalOf(req), pInt(req, 'id'), (req.body ?? {}) as any);
}));
/* OV-13b: Đề xuất PA khác cho PA mặc định — thẻ "Đề xuất PA" (QL duyệt); rút = `POST /yeu-cau/:id/rut`. */
api.post('/interventions/:id/de-xuat-doi-pa', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return doiPaSvc.deXuatDoiPa(principalOf(req), pInt(req, 'id'), (req.body ?? {}) as any);
}));
/** SOS-TAM-PA (chủ SP 11/11): "Chọn PA" · Giữ PA của tôi — thẻ QL `giu_pa_gv` hạn 3 ngày (quá hạn chốt theo GV); rút = `POST /yeu-cau/:id/rut`. */
api.post('/interventions/:id/giu-pa-gv', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return sosAutoSvc.giuPaGv(principalOf(req), pInt(req, 'id'), (req.body ?? {}) as any);
}));
/**
 * HOAN-TAC-XN (luật N3): Hoàn tác Xác nhận PA / Xác nhận Case — người vừa xác nhận, trong `HOAN_TAC_PA_MS` (+5 s); bị đè / quá giờ → 409. Trả Case.
 */
api.post('/interventions/:id/hoan-tac-xac-nhan', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return sosAutoSvc.hoanTacXacNhanPa(principalOf(req), pInt(req, 'id'));
}));
api.post('/cases/:id/hoan-tac-xac-nhan', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return sosAutoSvc.hoanTacXacNhanCase(principalOf(req), pInt(req, 'id'));
}));
api.post('/cases/:id/dismiss', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return sosAutoSvc.guiKhongTheoDoi(principalOf(req), pInt(req, 'id'), (req.body ?? {}) as any);
}));

/**
 * PHỐI HỢP SOS (rulebook v3, PR-T) — việc của GVCN sau một lượt Mock có SOS. Xem: mọi giáo viên dạy lớp; xác nhận / bỏ: GVCN của lớp em đang học và
 * Quản lý (P04). Kiểm ở máy chủ.
 */
api.get('/classes/:id/phoi-hop-sos', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const p = principalOf(req);
  const r = phoiHopSvc.coordinationOfClass(p, pInt(req, 'id'), { includeDone: qStr(req, 'includeDone') === '1' });
  return { ...r, chuoiTuyen: tuyenSvc.chuoiPhoiHop(p, r.rows.map((t) => t.attemptId)) };   // TUYEN-0: chuỗi chấm từng em × lượt
}));
api.get('/students/:id/phoi-hop-sos', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const p = moXemCaCn(principalOf(req));
  const r = phoiHopSvc.coordinationOfStudent(p, pInt(req, 'id'));
  return { ...r, chuoiTuyen: tuyenSvc.chuoiPhoiHopHv(p, pInt(req, 'id'), r.rows.map((t) => t.attemptId)) };   // TUYEN-0
}));
api.post('/phoi-hop-sos/:id/confirm', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const b = (req.body ?? {}) as Record<string, any>;
  return phoiHopSvc.confirmCoordination(principalOf(req), pInt(req, 'id'), {
    performedOn: b.performedOn ?? null, note: b.note ?? null, performerName: b.performerName ?? null,
    ...(b.updatedAt === undefined ? {} : { updatedAt: typeof b.updatedAt === 'string' ? b.updatedAt : null }),   // L3-web
  });
}));
/* OV-7a: Đưa lại Cần xử lý (việc đã xong) · Khôi phục (việc đã bỏ). */
api.post('/phoi-hop-sos/:id/mo-lai', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return chonBuocSvc.moLaiBuoc(principalOf(req), pInt(req, 'id'));
}));
/* HAN-BAO-PH (17.2): sửa hạn meeting CX / GĐCN — như `/y-thuc/bao-ph/:id/han`. */
api.post('/phoi-hop-sos/:id/han', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  giaoViecSvc.chanDeNghiHan(principalOf(req), 'phoi_hop', pInt(req, 'id'));   // N119
  return phoiHopSvc.suaHanPhoiHop(principalOf(req), pInt(req, 'id'), (req.body ?? {}) as Record<string, unknown>);
}));
/* N170: GVCN / người được giao đề nghị bỏ một việc hệ thống sinh — Head chi nhánh (QT) duyệt ở hộp Chờ duyệt. */
api.post('/phoi-hop-sos/:id/de-nghi-bo', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const b = (req.body ?? {}) as Record<string, unknown>;
  return deNghiBoSvc.deNghiBo(principalOf(req), pInt(req, 'id'), { reasonCode: b.reasonCode ?? null, reasonText: b.reasonText ?? null });
}));
api.post('/phoi-hop-sos/:id/remove', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const b = (req.body ?? {}) as Record<string, any>;
  return phoiHopSvc.removeCoordination(principalOf(req), pInt(req, 'id'), { reasonCode: b.reasonCode ?? null, reasonText: b.reasonText ?? null });
}));
/* N434: GVCN chọn bước phối hợp rồi Mở tuyến (Hoàn tác 60 giây). */
api.get('/phoi-hop-sos/:id/chon-buoc', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return chonBuocSvc.xemChon(moXemCaCn(principalOf(req)), pInt(req, 'id'));
}));
api.post('/phoi-hop-sos/:id/mo-tuyen', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return chonBuocSvc.moTuyen(principalOf(req), pInt(req, 'id'), (req.body ?? {}) as Record<string, unknown>);
}));
/* Đợt 41b: Khôi phục một kỹ năng GVCN đã bỏ. */
api.post('/phoi-hop-sos/:id/ky-nang/:caseId/khoi-phuc', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return chonBuocSvc.moLaiKyNang(principalOf(req), pInt(req, 'id'), pInt(req, 'caseId'));
}));
api.post('/phoi-hop-sos/:id/mo-tuyen/hoan-tac', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return chonBuocSvc.hoanTacMoTuyen(principalOf(req), pInt(req, 'id'));
}));
/* GV-1 (N58): Meeting CX / GĐCN — ba phần (Xếp lịch họp · Kết quả meeting · Trao đổi với PH của TVV) cho panel. */
api.get('/phoi-hop-sos/:id/meeting', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const p = moXemCaCn(principalOf(req));
  return { ...giaoViecSvc.xemMeeting(p, pInt(req, 'id')), tuyen: tuyenSvc.tuyenCuaViec(p, 'phoi_hop', pInt(req, 'id')) };   // TUYEN-0
}));
/* N282: Meeting của lần xử lý vi phạm (RP4 + Meeting · Ngoài thang Meeting CX) — cùng panel, tuyến Vi phạm của lần. */
api.get('/y-thuc/xu-ly/:id/meeting', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const p = moXemCaCn(principalOf(req));
  const m = giaoViecSvc.xemMeeting(p, pInt(req, 'id'), 'xu_ly_id');
  return { ...m, tuyen: tuyenSvc.tuyenCuaViec(p, 'meeting', m.phan[0].id) };
}));

/*
 * GV-1 (N58, chủ SP 20/11): GIAO VIỆC LIÊN PHÒNG BAN — `:loai` = bao_ph | phoi_hop | tinh_hinh | meeting, `:id` = id dòng việc. Quyền kiểm trong `giaoViec.ts`:
 * xem = người phụ trách / người giao / người theo dõi / người xem được em / Head-CX · đổi người = người đang phụ trách, Head, Quản trị, CX · theo dõi = + người giao.
 */
/* N147 (PTA 07/12): MỘT chỗ gắn tuyến vào khối giao việc — GET và mọi đường GHI khối trả cùng dạng. Trước đây đường ghi trả khối KHÔNG `tuyen` →
   panel dựng tuyến đơn "Tạo việc / Thực hiện" sau mỗi lần lưu hạn / người / Khẩn / theo dõi / chữ / Hoàn thành. Câu thêm chỉ cho đúng việc vừa ghi.
   Kết quả không phải khối (`{ ok: true }` khi người ghi rời quyền xem) → trả nguyên. */
const LOAI_KHOI_CO_TUYEN = new Set(['tinh_hinh', 'xu_ly', 'da_thuc_hien']);
const kemTuyen = <T extends object>(p: Principal, loai: string, id: number, g: T): T =>
  LOAI_KHOI_CO_TUYEN.has(loai) && 'loai' in g ? { ...g, tuyen: tuyenSvc.tuyenCuaViec(p, loai as 'tinh_hinh', id) } : g;
api.get('/giao-viec/:loai/:id', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const p = moXemCaCn(principalOf(req));
  const loai = giaoViecSvc.docLoai(req.params.loai);
  giaoViecSvc.docTruocGiaoViec(p, loai, pInt(req, 'id'));
  const g = giaoViecSvc.xemGiaoViec(p, loai, pInt(req, 'id'));
  /* LPB-0 (N73): việc BPXL Nhận thông tin — bảng em / cặp GV + tuyến (Đổi GV: một tuyến). Chuyển lớp: tuyến lô qua khung việc chính (`khungChinh` — panel tải `/tuyen` một lần, không tính hai lần ở đây; lô cũ chưa có khung → tuyến lô gửi kèm) — PR-28 (RC01) bỏ chuỗi chấm từng em. */
  if (loai === 'nhan_tin') {
    const nhanTin = lienPhongSvc.xemNhanTin(p, g.id);
    return { ...g, nhanTin, ...(nhanTin.loai === 'doi_gv' || !g.khungChinh ? { tuyen: tuyenSvc.tuyenCuaViec(p, 'nhan_tin', g.id) } : {}) };
  }
  /* TUYEN-0: Tình hình học tập (TVV hỏi → GVCN trả lời) không có đường panel riêng · BAOPH-0 Xử lý vi phạm / Đã thực hiện — tuyến đi cùng khối giao việc. */
  return kemTuyen(p, loai, g.id, g);
}));
/* N194 (chủ SP 10/12): bình luận + trả lời trong việc — `:loai` = LOAI_GIAO · van_hanh · case; quyền = quyền đọc việc (dịch vụ kiểm). */
/* N635: bản cũ của một bình luận, chỉ tải khi bấm "đã sửa". PHẢI khớp TRƯỚC `/binh-luan/:loai/:id`. */
api.get('/binh-luan/:id/ban-cu', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return binhLuanSvc.banCuBinhLuan(moXemCaCn(principalOf(req)), pInt(req, 'id'));
}));
api.get('/binh-luan/:loai/:id', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return binhLuanSvc.docBinhLuan(boXemConViec(principalOf(req)), binhLuanSvc.docLoaiBinhLuan(req.params.loai), pInt(req, 'id'), moXemCaCn(principalOf(req)));
}));
/* N197: danh sách "@" (người nhắc được) — tải một lần khi gõ "@" lần đầu, web lọc. */
api.get('/binh-luan/:loai/:id/nguoi', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return binhLuanSvc.nguoiNhac(principalOf(req), binhLuanSvc.docLoaiBinhLuan(req.params.loai), pInt(req, 'id'));
}));
/* N197: Hoàn tác "Đã thêm {tên} vào theo dõi" { userIds } — người viết bỏ dòng Theo dõi 'tag' mình vừa thêm. */
api.post('/binh-luan/:id/bo-nhac', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return binhLuanSvc.boNhac(principalOf(req), pInt(req, 'id'), (req.body ?? {}) as Record<string, unknown>);
}));
/* Khôi phục = Hoàn tác xoá. PHẢI khớp TRƯỚC `/binh-luan/:loai/:id` (không thì `123/khoi-phuc` rơi vào viết bình luận → Hoàn tác hỏng, mất bình luận). */
api.post('/binh-luan/:id/khoi-phuc', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return binhLuanSvc.xoaBinhLuan(principalOf(req), pInt(req, 'id'), false);
}));
/* { noiDung, traLoiId?, nhac? } → dòng vừa lưu + `daThem` (N197). */
api.post('/binh-luan/:loai/:id', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return binhLuanSvc.vietBinhLuan(principalOf(req), binhLuanSvc.docLoaiBinhLuan(req.params.loai), pInt(req, 'id'), (req.body ?? {}) as Record<string, unknown>);
}));
/* { noiDung, nhac?, suaLuc } hoặc { hoanTac: true, suaLuc } — chỉ người viết (N635). */
api.patch('/binh-luan/:id', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return binhLuanSvc.suaBinhLuan(principalOf(req), pInt(req, 'id'), (req.body ?? {}) as Record<string, unknown>);
}));
/* N360: { bat } — thả / bỏ một cảm xúc → cảm xúc mới của bình luận. */
api.put('/binh-luan/:id/cam-xuc/:loai', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return binhLuanSvc.datCamXuc(principalOf(req), pInt(req, 'id'), req.params.loai, (req.body ?? {}).bat);
}));
/* Xoá mềm (người viết · Quản trị) · khôi phục = Hoàn tác. */
api.delete('/binh-luan/:id', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return binhLuanSvc.xoaBinhLuan(principalOf(req), pInt(req, 'id'), true);
}));
/* LPB-1 (N73 ⑤): Bàn giao môn (lớp × môn) — id khung (tạo dòng lần đầu) { lopId, mon } → { id }. */
api.post('/giao-viec/ban_giao_mon/mo', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return giaoViecSvc.moBanGiaoMon(principalOf(req), (req.body ?? {}) as Record<string, unknown>);
}));
/* LPB-0 (N73): Nhận thông tin — "Xác nhận đã nhận" (không ô nhập) · mo-lai = Hoàn tác / Mở lại. Người giữ · lead BPXL · Head / Quản trị / CX của chi nhánh lớp. */
api.post('/giao-viec/nhan_tin/:id/xac-nhan', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return lienPhongSvc.xacNhanNhanTin(principalOf(req), pInt(req, 'id'));
}));
api.post('/giao-viec/nhan_tin/:id/mo-lai', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return lienPhongSvc.moLaiNhanTin(principalOf(req), pInt(req, 'id'));
}));
/**
 * TUYEN-0 (N72 ②–④): một tuyến Ý thức & Phối hợp — `:loai` vi_pham | phoi_hop | tinh_hinh | cap_bac, `:khoa` id (vi_pham: id lần xử lý hoặc `em{id}`).
 * Đang theo dõi + Chờ duyệt mở dòng. Khung cho người có mặt trong tuyến / xem được em; nội dung theo quyền sẵn có (C3). Theo dõi: DELETE = bỏ cả tuyến · POST = theo dõi lại.
 */
api.get('/tuyen/:loai/:khoa', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return tuyenSvc.xemTuyen(moXemCaCn(principalOf(req)), tuyenSvc.docKhoaTuyen(req.params.loai, req.params.khoa));
}));
/* N152: việc của một bước — người xem được tuyến, không đọc được việc → khối CHỈ ĐỌC (đường ghi giữ quyền cũ). */
api.get('/tuyen/:loai/:khoa/viec/:vloai/:vid', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return tuyenSvc.xemViecQuaTuyen(moXemCaCn(principalOf(req)), tuyenSvc.docKhoaTuyen(req.params.loai, req.params.khoa), req.params.vloai, pInt(req, 'vid'));
}));
/* N91 (chủ SP 30/11): việc chính "SOS · {HV}" của lượt — GVCN / Head sửa mô tả { moTa, moTaCu } · gia hạn { han, hanCu } · Mở lại { hoanTac, nhanh? } (N479: không còn Hoàn thành). */
api.post('/phoi-hop-sos/luot/:id/viec-chinh/mo-ta', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return sosChaSvc.suaMoTaCha(principalOf(req), pInt(req, 'id'), (req.body ?? {}) as Record<string, unknown>);
}));
api.post('/phoi-hop-sos/luot/:id/viec-chinh/han', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return sosChaSvc.suaHanCha(principalOf(req), pInt(req, 'id'), (req.body ?? {}) as Record<string, unknown>);
}));
/* PR SOS-chính (PTA 02/12): người theo dõi việc chính "SOS · {HV}". */
api.post('/phoi-hop-sos/luot/:id/viec-chinh/theo-doi', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return sosChaSvc.themTheoDoiCha(principalOf(req), pInt(req, 'id'), (req.body ?? {}) as Record<string, unknown>);
}));
api.delete('/phoi-hop-sos/luot/:id/viec-chinh/theo-doi/:userId', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return sosChaSvc.boTheoDoiCha(principalOf(req), pInt(req, 'id'), pInt(req, 'userId'));
}));
/* PR Theo dõi việc (PTA 02/12): người theo dõi + Nhật ký của việc chấm (`cham`), Báo cáo PH (`bc_ph`), Case (`case`) — khoá việc ở `?khoa=` (khoá Công việc có ":" / "|"). */
api.get('/theo-doi-viec/:loai', requireAuth, wrap((req) => theoDoiViecSvc.docTheoDoiViec(moXemCaCn(principalOf(req)), String(req.params.loai), String(req.query.khoa ?? ''))));
api.post('/theo-doi-viec/:loai', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return theoDoiViecSvc.themTheoDoiViec(principalOf(req), String(req.params.loai), String(req.query.khoa ?? ''), (req.body ?? {}) as Record<string, unknown>);
}));
api.delete('/theo-doi-viec/:loai/:userId', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return theoDoiViecSvc.boTheoDoiViec(principalOf(req), String(req.params.loai), String(req.query.khoa ?? ''), pInt(req, 'userId'));
}));
/* Đợt 3 · Việc 8 (N294 ③): khuôn dòng nhắc theo khoá (Khai bậc · Kỳ vọng · Theo dõi BC đợt · Chưa có người) — Theo dõi · Mô tả · Nhật ký. GET không ghi. */
api.get('/giao-viec-khoa/:loai', requireAuth, wrap((req) => theoDoiViecSvc.docKhoiKhoa(principalOf(req), String(req.params.loai), String(req.query.khoa ?? ''), { tt: req.query.tt === '1' })));
/* Đợt 7 · Việc 4: id dòng nhắc cho Bình luận (khuôn chưa có dòng `viec_khoa`). */
api.post('/giao-viec-khoa/:loai/id', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return theoDoiViecSvc.idKhoa(principalOf(req), String(req.params.loai), String(req.query.khoa ?? ''));
}));
api.post('/giao-viec-khoa/:loai/theo-doi', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return theoDoiViecSvc.themTheoDoiKhoa(principalOf(req), String(req.params.loai), String(req.query.khoa ?? ''), (req.body ?? {}) as Record<string, unknown>);
}));
api.delete('/giao-viec-khoa/:loai/theo-doi/:userId', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return theoDoiViecSvc.boTheoDoiKhoa(principalOf(req), String(req.params.loai), String(req.query.khoa ?? ''), pInt(req, 'userId'));
}));
api.put('/giao-viec-khoa/:loai/mo-ta', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return theoDoiViecSvc.suaMoTaKhoa(principalOf(req), String(req.params.loai), String(req.query.khoa ?? ''), (req.body ?? {}) as Record<string, unknown>);
}));
/* N273 c19: Head đổi người phụ trách việc chính (null = theo luật) · Hoàn tác lần đổi gần nhất. */
api.post('/phoi-hop-sos/luot/:id/viec-chinh/phu-trach', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return sosChaSvc.doiPhuTrachCha(principalOf(req), pInt(req, 'id'), (req.body ?? {}) as Record<string, unknown>);
}));
api.post('/phoi-hop-sos/luot/:id/viec-chinh/phu-trach/hoan-tac', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return sosChaSvc.hoanTacPhuTrachCha(principalOf(req), pInt(req, 'id'));
}));
api.post('/phoi-hop-sos/luot/:id/viec-chinh/hoan-thanh', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return sosChaSvc.bamTrangThaiCha(principalOf(req), pInt(req, 'id'), (req.body ?? {}) as Record<string, unknown>);
}));
/* Đợt 42a: Đổi bước sau khi mở tuyến — nhiều bước, kỹ năng một lần lưu · Hoàn tác 60 giây. */
api.post('/phoi-hop-sos/luot/:id/doi-buoc', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return doiBuocSvc.doiBuoc(principalOf(req), pInt(req, 'id'), (req.body ?? {}) as Record<string, unknown>);
}));
api.post('/phoi-hop-sos/luot/:id/doi-buoc/hoan-tac', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return doiBuocSvc.hoanTacDoiBuoc(principalOf(req), pInt(req, 'id'));
}));
/* N295 ㉑: "Để mở" việc chính vừa tự xong { viec: [{ loai, id }] } — chỉ người vừa xong việc con cuối. */
api.post('/viec-chinh/de-mo', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return deMoViecChinh(principalOf(req), (req.body ?? {}) as Record<string, unknown>);
}));
api.post('/viec-chinh/de-mo/hoan-tac', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return hoanTacDeMo(principalOf(req), (req.body ?? {}) as Record<string, unknown>);
}));
api.delete('/tuyen/:loai/:khoa/theo-doi', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return tuyenSvc.boTheoDoiTuyen(principalOf(req), tuyenSvc.docKhoaTuyen(req.params.loai, req.params.khoa));
}));
api.post('/tuyen/:loai/:khoa/theo-doi', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return tuyenSvc.theoDoiLaiTuyen(principalOf(req), tuyenSvc.docKhoaTuyen(req.params.loai, req.params.khoa));
}));
/* CV-M2 (N100, N105, N113): nút trạng thái { xong: true | false } — chỉ loại `LOAI_HOAN_THANH`; gọi đường xong / mở lại của luồng → khối mới. */
api.post('/giao-viec/:loai/:id/hoan-thanh', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const p = principalOf(req), loai = giaoViecSvc.docLoai(req.params.loai), id = pInt(req, 'id');
  return kemTuyen(p, loai, id, hoanThanhSvc.hoanThanhViec(p, loai, id, (req.body ?? {}) as Record<string, unknown>));
}));
/* CV-M2 (N100, N97): MỘT đường lưu ba khối chữ { khoi: mo_ta | ket_qua | mo_ta_chinh, noiDung, noiDungCu } → khối mới (409 khi chữ vừa bị sửa). */
api.put('/giao-viec/:loai/:id/chu', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  /* CV-M2b (PTA 02/12): khối Kết quả của việc chính SOS (`sos`, id = lượt) và việc tay (`van_hanh`) — cùng đường, quyền của từng loại. */
  if (req.params.loai === 'sos' || req.params.loai === 'van_hanh') return hoanThanhSvc.suaKetQuaRieng(principalOf(req), req.params.loai, pInt(req, 'id'), (req.body ?? {}) as Record<string, unknown>);
  const p = principalOf(req), loai = giaoViecSvc.docLoai(req.params.loai), id = pInt(req, 'id');
  return kemTuyen(p, loai, id, hoanThanhSvc.suaKhoiChu(p, loai, id, (req.body ?? {}) as Record<string, unknown>));
}));
/* { userId: số | null (về mặc định), phuTrachCu? } → khối + `hoanTac` (id bản ghi đảo; null = không đổi gì). */
api.post('/giao-viec/:loai/:id/phu-trach', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const p = principalOf(req), loai = giaoViecSvc.docLoai(req.params.loai), id = pInt(req, 'id');
  return kemTuyen(p, loai, id, giaoViecSvc.doiPhuTrach(p, loai, id, (req.body ?? {}) as Record<string, unknown>));
}));
api.post('/giao-viec/:loai/:id/phu-trach/hoan-tac', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const p = principalOf(req), loai = giaoViecSvc.docLoai(req.params.loai), id = pInt(req, 'id');
  return kemTuyen(p, loai, id, giaoViecSvc.hoanTacGiao(p, loai, id));
}));
/* N154 PR2: đổi người phụ trách việc TÍNH LÚC ĐỌC (khoá = khoá dòng Công việc). GET → hộp (người hiện tại + ứng viên); POST { khoa, userId | null, phuTrachCu } → hộp mới. */
api.get('/ghi-de/:loai', requireAuth, wrap((req) => ghiDeSvc.xemHopGhiDe(principalOf(req), req.params.loai, req.query.khoa)));
api.post('/ghi-de/:loai', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return ghiDeSvc.doiGhiDe(principalOf(req), req.params.loai, (req.body ?? {}) as Record<string, unknown>);
}));
/* N225: đổi người chấm nhóm bài đã thi (lớp × môn × tuần thi) GV lúc thi ↔ GV đang dạy. { classId, kn, tuan, theoDangDay, nguoiGiu, hoanTac? } → lựa chọn mới. */
api.post('/doi-nguoi-cham', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return doiNguoiChamSvc.doiNguoiCham(principalOf(req), (req.body ?? {}) as Record<string, unknown>);
}));
/* { han: YYYY-MM-DD | null, hanCu } — việc không hạn đặt hạn được (sửa N34 ②). */
api.post('/giao-viec/:loai/:id/han', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const p = principalOf(req), loai = giaoViecSvc.docLoai(req.params.loai), id = pInt(req, 'id');
  return kemTuyen(p, loai, id, giaoViecSvc.suaHan(p, loai, id, (req.body ?? {}) as Record<string, unknown>));
}));
/* N119: { han: YYYY-MM-DD, lyDo ≤ 200 } — người nhận việc giao tay đề nghị hạn mới → thẻ Chờ duyệt cho Head (rút / duyệt đi đường hộp `/yeu-cau/:id/...`). */
api.post('/giao-viec/:loai/:id/de-nghi-han', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const loai = req.params.loai === 'van_hanh' ? 'van_hanh' as const : giaoViecSvc.docLoai(req.params.loai);
  return deNghiHanSvc.deNghiHan(principalOf(req), loai, pInt(req, 'id'), (req.body ?? {}) as Record<string, unknown>);
}));
/* VH-1b (N62): { moTa: chữ ≤ 500 | '' (bỏ), moTaCu: chữ đang thấy | null } — Mô tả tuỳ chọn của việc N58 (409 khi người khác vừa sửa). */
api.put('/giao-viec/:loai/:id/mo-ta', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const p = principalOf(req), loai = giaoViecSvc.docLoai(req.params.loai), id = pInt(req, 'id');
  return kemTuyen(p, loai, id, giaoViecSvc.suaMoTa(p, loai, id, (req.body ?? {}) as Record<string, unknown>));
}));
/* N167 tên ghi đè (PTA 08/12): { ten: chữ ≤ 200 | '' (về tên máy), tenCu: tên riêng đang thấy | null } — 409 khi người khác vừa sửa; Hoàn tác = gửi lại tên cũ. */
api.put('/giao-viec/:loai/:id/ten', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const p = principalOf(req), loai = giaoViecSvc.docLoai(req.params.loai), id = pInt(req, 'id');
  return kemTuyen(p, loai, id, giaoViecSvc.suaTen(p, loai, id, (req.body ?? {}) as Record<string, unknown>));
}));
/* KHAN (N84): { khan: boolean, khanCu: boolean } — bật / tắt Khẩn cấp; `:loai` = LOAI_GIAO hoặc `van_hanh` (việc giao tay). Quyền kiểm ở `datKhan` / `datKhanVh`. */
api.post('/giao-viec/:loai/:id/khan', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const loai = req.params.loai === 'van_hanh' ? 'van_hanh' as const : giaoViecSvc.docLoai(req.params.loai);
  const p = principalOf(req), id = pInt(req, 'id');
  return kemTuyen(p, loai, id, giaoViecSvc.datKhan(p, loai, id, (req.body ?? {}) as Record<string, unknown>));
}));
/* N153 ③: Xoá việc Bàn giao (chuyển lớp: id = lớp nguồn · đổi GV: id phiếu) → { thungRacId } — Hoàn tác = POST /thung-rac/:id/khoi-phuc. */
api.delete('/giao-viec/:loai/:id', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const loai = req.params.loai;
  if (!laXoaBanGiao(loai)) throw badRequest('Loại việc này không xoá ở đây.');
  return xoaBanGiao(principalOf(req), loai, pInt(req, 'id'));
}));
/* { userIds: số[] } — thêm người theo dõi. DELETE …/theo-doi/:userId — bỏ (tự bỏ: ai cũng được). */
/* N499: việc Vận hành — chỉ chính mình bỏ / Hoàn tác (người khác: PATCH /mgmt-tasks/:id, quyền như cũ). */
api.post('/mgmt-tasks/:id/tu-theo-doi', requireAuth, wrap((req) => { maybeSimulateSaveFailure(); return mgmtSvc.tuTheoDoi(principalOf(req), pInt(req, 'id'), true); }));
api.delete('/mgmt-tasks/:id/tu-theo-doi', requireAuth, wrap((req) => { maybeSimulateSaveFailure(); return mgmtSvc.tuTheoDoi(principalOf(req), pInt(req, 'id'), false); }));
api.post('/giao-viec/:loai/:id/theo-doi', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const p = principalOf(req), loai = giaoViecSvc.docLoai(req.params.loai), id = pInt(req, 'id');
  return kemTuyen(p, loai, id, giaoViecSvc.themTheoDoi(p, loai, id, (req.body ?? {}) as Record<string, unknown>));
}));
api.delete('/giao-viec/:loai/:id/theo-doi/:userId', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const p = principalOf(req), loai = giaoViecSvc.docLoai(req.params.loai), id = pInt(req, 'id');
  return kemTuyen(p, loai, id, giaoViecSvc.boTheoDoi(p, loai, id, pInt(req, 'userId')));
}));
/* Phần Meeting: { ngayGio?: 'YYYY-MM-DD[ HH:MM]', ketQua? } Hoàn thành / lưu lại (sửa) · mo-lai = Hoàn tác. */
api.post('/giao-viec/meeting/:id/xong', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return giaoViecSvc.xongPhanMeeting(principalOf(req), pInt(req, 'id'), (req.body ?? {}) as Record<string, unknown>);
}));
api.post('/giao-viec/meeting/:id/mo-lai', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return giaoViecSvc.moLaiPhanMeeting(principalOf(req), pInt(req, 'id'));
}));
/* Khôi phục họp đã huỷ trong dữ liệu cũ (N312 ①: không còn đường huỷ họp). */
api.post('/giao-viec/meeting/:id/khoi-phuc-hop', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return giaoViecSvc.khoiPhucHop(principalOf(req), pInt(req, 'id'));
}));

/*
 * HỘP CHỜ DUYỆT (PR-DUYET, T41, §7.6): `hop=cho-duyet` (QL, Quản trị — 403 với GV) · `hop=cua-toi` (mọi vai: thẻ mình đã gửi).
 * Quyết định kiểm quyền theo phạm vi CỦA THẺ; thẻ đã xử lý → 400 "đã được xử lý" để giao diện làm mới danh sách.
 */
api.get('/yeu-cau', requireAuth, wrap((req) => {
  const p = principalOf(req);
  if (qStr(req, 'hop') === 'cua-toi') return yeuCauSvc.yeuCauCuaToi(p);
  const xem = qStr(req, 'xem');
  return yeuCauSvc.hopChoDuyet(p, {
    phanLoai: (qStr(req, 'phanLoai') as any) ?? null, xem: xem === 'da-xu-ly' || xem === 'de-biet' ? xem : 'cho',
    studentId: qInt(req, 'studentId') ?? null, branchId: qInt(req, 'branchId') ?? null, classId: qInt(req, 'lop') ?? null,
    quaHan: qStr(req, 'quaHan') === '1', boiCanh: qStr(req, 'boiCanh') === '1',   // PANEL-MC: panel duyệt QL xin chip SOS + điểm + Lịch sử · n
    cuaToi: qStr(req, 'cuaToi') === '1',   // PR-05 (B1-01): trang chưa chọn chi nhánh = chi nhánh mình làm Head (như chuông)
    theId: qInt(req, 'the') ?? null,   // N305 ⑤
  });
}));
/* OV-15h1: `branchId` — "Chờ bạn duyệt" ở Công việc đếm theo chi nhánh đang lọc (badge menu không gửi: mọi chi nhánh). */
api.get('/yeu-cau/dem', requireAuth, wrap((req) => yeuCauSvc.demYeuCau(principalOf(req), { branchId: qInt(req, 'branchId') ?? null, cuaToi: req.query.cuaToi === '1' })));
/** Đợt 71c (K7-L14): người gửi mở dòng đã có kết quả ở Yêu cầu của tôi = đã đọc tin của yêu cầu đó. */
api.post('/yeu-cau/:id/da-doc', requireAuth, wrap((req) => ({ daDoc: yeuCauSvc.docTinKetQua(principalOf(req), pInt(req, 'id')) })));
api.post('/yeu-cau/duyet-nhieu', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return yeuCauSvc.duyetNhieu(principalOf(req), (req.body ?? {}).ids);
}));
/* PR-LUI-a2: Từ chối nhiều — cùng luật Duyệt nhiều, một lý do chung. */
api.post('/yeu-cau/tu-choi-nhieu', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const b = (req.body ?? {}) as Record<string, any>;
  return yeuCauSvc.tuChoiNhieu(principalOf(req), b.ids, b.lyDo);
}));
/* PR-LUI-a2 + Q-RL2c: Huỷ quyết định bấm nhầm trong ngày — loại có `khiHuy` (Đề xuất PA, Thu hồi Ý thức) hoặc có bản ghi đảo `ghi_dao` (sửa thông tin, Không cần theo dõi, Ý thức, Từ chối các loại). */
api.post('/yeu-cau/:id/huy-quyet-dinh', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return yeuCauSvc.huyQuyetDinh(principalOf(req), pInt(req, 'id'));
}));
/** N279 ⑦: Hoàn tác ngay sau Huỷ quyết định — chỉ người vừa huỷ, 15 phút, dữ liệu còn y nguyên (`boHuyQuyetDinh`). */
api.post('/yeu-cau/:id/huy-quyet-dinh/hoan-tac', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return yeuCauSvc.boHuyQuyetDinh(principalOf(req), pInt(req, 'id'));
}));
/* Kèm `soLichSu` (một câu đếm) — panel duyệt cộng "Lịch sử · n" tại chỗ sau khi quyết. */
api.post('/yeu-cau/:id/duyet', requireAuth, wrapViec((req) => {
  maybeSimulateSaveFailure();
  const b = (req.body ?? {}) as Record<string, any>;
  const id = pInt(req, 'id');
  /* PR-88 (N295 ㉔): Head khác vừa quyết định → thẻ đề xuất đã tự đóng; báo ai vừa lưu thay "đã được xử lý". */
  if (b.duLieu?.moc) {
    const y = db().prepare(`SELECT hoc_vien_id FROM yeu_cau_duyet WHERE id = ? AND loai = 'de_xuat_chuyen_lop'`).get(id) as { hoc_vien_id: number | null } | undefined;
    if (y?.hoc_vien_id) kiemMoc(principalOf(req), y.hoc_vien_id, b.duLieu.moc);
  }
  const p = principalOf(req), r = yeuCauSvc.duyetYeuCau(p, id, { ghiChu: typeof b.ghiChu === 'string' ? b.ghiChu : null, duLieu: b.duLieu });
  const lan = db().prepare(`SELECT doi_tuong_id AS id FROM yeu_cau_duyet WHERE id = ? AND loai = 'y_thuc'`).get(id) as { id: number } | undefined;   // 43c
  return { ...r, soLichSu: yeuCauSvc.soLichSuYeuCau(id), viecSinh: lan ? tuyenSvc.viecSinhCua(p, [{ loai: 'vi_pham', khoa: String(lan.id) }]) : [] };
}));
api.post('/yeu-cau/:id/tu-choi', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const id = pInt(req, 'id');
  return { ...yeuCauSvc.tuChoiYeuCau(principalOf(req), id, (req.body ?? {}).lyDo), soLichSu: yeuCauSvc.soLichSuYeuCau(id) };
}));
/* Đợt 62b (N539 ②): quyết từng phần của thẻ "Bỏ n phần" { phan, dongY, lyDo } · Hoàn tác phần đó { phan }. */
api.post('/yeu-cau/:id/phan', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const id = pInt(req, 'id');
  return { ...yeuCauSvc.quyetPhan(principalOf(req), id, req.body ?? {}), soLichSu: yeuCauSvc.soLichSuYeuCau(id) };
}));
api.post('/yeu-cau/:id/phan/hoan-tac', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return yeuCauSvc.hoanTacPhan(principalOf(req), pInt(req, 'id'), (req.body ?? {}).phan);
}));
api.post('/yeu-cau/:id/tra-loi', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const id = pInt(req, 'id');
  return { ...yeuCauSvc.traLoiYeuCau(principalOf(req), id, (req.body ?? {}).traLoi), soLichSu: yeuCauSvc.soLichSuYeuCau(id) };
}));
/* OV-7a: QL sửa câu trả lời Xin ý kiến · người gửi Sửa / Rút thẻ còn chờ (Đề xuất sửa, chuyển lớp, Không cần theo dõi, Ý thức). */
api.post('/yeu-cau/:id/sua-tra-loi', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return yeuCauSvc.suaTraLoi(principalOf(req), pInt(req, 'id'), (req.body ?? {}).traLoi);
}));
api.put('/yeu-cau/:id', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return yeuCauSvc.suaYeuCau(principalOf(req), pInt(req, 'id'), req.body ?? {});
}));
api.post('/yeu-cau/:id/rut', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return yeuCauSvc.rutYeuCau(principalOf(req), pInt(req, 'id'));
}));
/** Rà Hoàn tác 25/11: Hoàn tác ngay sau Rút (`coTheHoanTac`) — chỉ người vừa rút, thẻ chưa bị xử lý khác (`boRutYeuCau`). */
api.post('/yeu-cau/:id/rut/hoan-tac', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return yeuCauSvc.boRutYeuCau(principalOf(req), pInt(req, 'id'));
}));

/**
 * CẬP NHẬT KẾT QUẢ — một thao tác duy nhất khép lại một chu kỳ xử lý (mục 7.7 [3], 7.9).
 *
 * Gộp ba nút cũ: "Đánh dấu đã làm" · "Ghi quan sát" · "Hướng xử lý". Payload hỏi đúng ba
 * câu: kết quả ra sao, ghi chú, và bước tiếp theo là gì.
 */
api.post('/interventions/:id/result', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return caseSvc.updateResult(principalOf(req), pInt(req, 'id'), req.body ?? {});   // PR-CT2: Người dạy tuần này không bắt buộc; dịch vụ chỉ kiểm định dạng khi có
}));

/** NHAP-KQ-PA (chủ SP 13/11): lưu nháp kết quả PA của kỳ đang chạy — không chốt; cùng quyền Ghi kết quả. */
api.put('/interventions/:id/nhap', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return caseSvc.luuNhapKetQua(principalOf(req), pInt(req, 'id'), req.body ?? {});
}));

/**
 * OV-7b: SỬA LẦN GHI KẾT QUẢ PA GẦN NHẤT — GET điền sẵn form (PA như trước lần ghi, giá trị cũ, câu chặn); POST cùng thân `/interventions/:id/result`:
 * giữ lựa chọn = sửa chữ, đổi lựa chọn = đảo hệ quả cũ + ghi lại (một giao dịch). Người đã ghi + Quản lý.
 */
api.get('/followups/:id/sua', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return caseSvc.moSuaKetQua(principalOf(req), pInt(req, 'id'));
}));
api.post('/followups/:id/sua', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return caseSvc.suaKetQua(principalOf(req), pInt(req, 'id'), req.body ?? {});
}));
/** Đợt 39b: Hoàn tác lần SỬA kết quả PA gần nhất (người vừa sửa, 15 phút). */
api.post('/interventions/:id/hoan-tac-sua', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return caseSvc.hoanTacSuaKetQua(principalOf(req), pInt(req, 'id'));
}));
/** OV-13b: Hoàn tác lần ghi kết quả vừa lưu (cùng quyền Sửa). */
api.post('/followups/:id/hoan-tac', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return caseSvc.hoanTacKetQua(principalOf(req), pInt(req, 'id'));
}));
/** VIEC-SAU-LOGIC (N37): xoá MỘT kết quả PA — cùng quyền Xoá PA (PA quy chế, người không phải QL → thẻ xin xoá). */
api.delete('/followups/:id', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return caseSvc.xoaKetQuaPa(principalOf(req), pInt(req, 'id'));
}));
/** OV-7b: sửa "Xem lại sau hỗ trợ" lần mới nhất (kết quả quan sát, ghi chú, ngày) — người đã ghi + Quản lý. */
api.patch('/followups/:id', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return caseSvc.suaXemLai(principalOf(req), pInt(req, 'id'), req.body ?? {});
}));

/** PR-PA (§8): SỬA PA — cùng form Thêm PA; Loại khoá; quyền như Kết quả. */
api.patch('/interventions/:id', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return caseSvc.suaPa(principalOf(req), pInt(req, 'id'), req.body ?? {});
}));

/**
 * CHỐT KẾT QUẢ CẢ CASE — chỉ mở khi mọi phương án đã có kết quả.
 * `decision` là 'end' (kết thúc hẳn) hoặc 'extend' (kéo dài theo dõi + thêm phương án).
 */
api.post('/cases/:id/outcome', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return caseSvc.closeCaseOutcome(principalOf(req), pInt(req, 'id'), req.body ?? {});
}));

/** PR-LUI-a2: Quản lý / Quản trị mở lại Case đã chốt — một bấm. OV-7b: cả người đã chốt Case (GV). */
api.post('/cases/:id/mo-lai', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return caseSvc.moLaiCase(principalOf(req), pInt(req, 'id'), { hoanTac: req.body?.hoanTac === true });   // rà 25/11 (5c): toast Hoàn tác của Chốt Case
}));
/** N140 PR-A2: người nhận chọn Tiếp tục / Dừng hẳn Case bàn giao sau kỳ cuối của GV cũ · Hoàn tác ngắn · Head "Bàn giao ngay" (K2). */
api.post('/cases/:id/nhan', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return nhanCaseSvc.nhanCase(principalOf(req), pInt(req, 'id'), req.body ?? {});
}));
api.post('/cases/:id/nhan/hoan-tac', requireAuth, wrap((req) => nhanCaseSvc.hoanTacNhanCase(principalOf(req), pInt(req, 'id'))));
api.post('/cases/:id/ban-giao-ngay/hoan-tac', requireAuth, wrap((req) => nhanCaseSvc.hoanTacBanGiaoNgay(principalOf(req), pInt(req, 'id'))));
api.post('/cases/:id/ban-giao-ngay', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return nhanCaseSvc.banGiaoNgay(principalOf(req), pInt(req, 'id'), req.body ?? {});
}));
/** PR-LUI-a2: Sửa Case (tên, mô tả, mức, kỹ năng khi chưa có PA, nhóm nguyên nhân) · Xoá Case báo tay tạo nhầm · Xoá PA (QL / QT). */
api.patch('/cases/:id', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return caseSvc.suaCase(principalOf(req), pInt(req, 'id'), (req.body ?? {}) as any);
}));
/** R1-NO-CU (D17): đổi người phụ trách Case — QL / Quản trị + GVCN lớp em; `ownerCu` lệch → 409. */
api.post('/cases/:id/nguoi-phu-trach', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return ownerSvc.doiChuCase(principalOf(req), pInt(req, 'id'), req.body ?? {});
}));
/** SV-NX-CASE (N8 ③): GV phụ trách S xác nhận Case Speaking sau khi người chấm chéo ghi nhận xét — `cach`: dung | giu | viet (+ `moTa`). */
api.post('/cases/:id/xac-nhan-s', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return caseSvc.xacNhanCaseS(principalOf(req), pInt(req, 'id'), (req.body ?? {}) as any);
}));
/** HOAN-TAC-XN: Hoàn tác Xác nhận Case Speaking — cùng luật Hoàn tác Xác nhận Case; trả Case. */
api.post('/cases/:id/hoan-tac-xac-nhan-s', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return caseSvc.hoanTacXacNhanCaseS(principalOf(req), pInt(req, 'id'));
}));
api.delete('/cases/:id', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return caseSvc.xoaCase(principalOf(req), pInt(req, 'id'), req.body?.lyDo);   // N37: Case hệ thống → thẻ xin xoá, kèm lý do (N636)
}));
/** OV-13a (C): GVCN / Quản lý kết thúc sớm PA theo quy chế đang chạy — lý do ≥ 10 ký tự; quyền kiểm ở máy chủ (`ketThucPaQuyChe`). */
api.post('/interventions/:id/ket-thuc', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return caseSvc.ketThucPaQuyChe(principalOf(req), pInt(req, 'id'), (req.body ?? {}) as any);
}));
/** Q-RL2c (N24 ②): Hoàn tác / Mở lại PA đã kết thúc sớm — quyền như Kết thúc PA (Case hiện tại); đã có thay đổi sau → 409 (`hoanTacKetThucPa`). */
/** N131 ② (PR-2): HV vắng buổi PA — xếp bù tuần sau (hạn kỳ +1 tuần); `{ lui: true }` = Hoàn tác. */
api.post('/interventions/:id/xep-bu', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return caseSvc.xepBuPa(principalOf(req), pInt(req, 'id'), { lui: req.body?.lui === true });
}));
api.post('/interventions/:id/hoan-tac-ket-thuc', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return caseSvc.hoanTacKetThucPa(principalOf(req), pInt(req, 'id'));
}));
api.delete('/interventions/:id', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return caseSvc.xoaPa(principalOf(req), pInt(req, 'id'));   // N37: PA quy chế → thẻ xin xoá
}));
/** SV-BAI-LOP-2: Hoàn tác Thêm PA — người vừa thêm, trong 10 s (+5 s mạng), PA chưa có kết quả / QL chưa trả lời; trả Case. */
api.post('/interventions/:id/hoan-tac-them', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return caseSvc.hoanTacThemPa(principalOf(req), pInt(req, 'id'));
}));

/* Rà 11/11 BD-3: bỏ PATCH /cases/:id/follow-until — không màn nào gọi (hạn theo luật hạn mặc định); `setFollowUntil` giữ cho phép kiểm. */

/**
 * BẢNG THEO DÕI HỖ TRỢ THEO KỸ NĂNG của một học viên — sáu hạng mục, luôn đủ sáu dòng.
 * Đây là phần giữa của hồ sơ học viên.
 */
api.get('/students/:id/skill-board', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return caseSvc.skillSupportBoard(moXemCaCn(principalOf(req)), pInt(req, 'id'), qInt(req, 'cycleId'));
}));

/** SV-BAI-LOP (C11, T18): hồ sơ HV › Bài trên lớp — tuỳ chọn, thang của bài, không vào MT / KPI, không sinh việc. Quyền kiểm ở máy chủ; lịch sử: /lich-su?loai=bai-lop. */
/** UI-HO-SO-HV (LUAT-NX-MT 7.1): S Expert đã chấm của em — Hành trình Speaking hiện cạnh S, không tính. Đường riêng: hồ sơ giữ trần 90 câu (PR-Dọn 9a). */
api.get('/students/:id/s-expert', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const p = moXemCaCn(principalOf(req)), id = pInt(req, 'id');
  require_(p, PERMISSIONS.STUDENT_VIEW, { studentId: id }, 'Học viên này nằm ngoài phạm vi bạn được xem.');
  return (sExSvc.sExCuaHv(p, [id]).get(id) ?? []).filter((x) => x.diem !== null).map((x) => ({ diem: x.diem!, tuan: x.tuan, tuanMa: x.tuanMa }));
}));
api.get('/students/:id/bai-tren-lop', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const p = moXemCaCn(principalOf(req)), id = pInt(req, 'id');
  docTruocSauCong(() => baiLopSvc.cuaBaiTrenLop(p, id), () => baiLopSvc.docBaiTrenLop(p, id));
  return baiLopSvc.dsBaiTrenLop(p, id);
}));
api.post('/students/:id/bai-tren-lop', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return baiLopSvc.themBaiTrenLop(principalOf(req), pInt(req, 'id'), req.body ?? {});
}));
api.put('/bai-tren-lop/:id', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return baiLopSvc.suaBaiTrenLop(principalOf(req), pInt(req, 'id'), req.body ?? {});
}));
api.delete('/bai-tren-lop/:id', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return baiLopSvc.xoaBaiTrenLop(principalOf(req), pInt(req, 'id'));
}));

/** SV-S-EXPERT: lượt S Expert — thêm / dời / xoá chỉ QL / Admin, chấm = GV Speaking cùng chi nhánh; đọc kèm Lịch Test + Kế hoạch Test; lịch sử: /lich-su?loai=s-ex. */
api.post('/s-expert', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return sExSvc.themSEx(principalOf(req), req.body ?? {});
}));
api.put('/s-expert/:id', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return sExSvc.suaSEx(principalOf(req), pInt(req, 'id'), req.body ?? {});
}));
api.delete('/s-expert/:id', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return sExSvc.xoaSEx(principalOf(req), pInt(req, 'id'));
}));
/* Q-RL2a THÙNG RÁC: Quản trị › Đã xoá (đọc) · Khôi phục một mục (Hoàn tác 5 s của web gọi cùng đường) — quyền như thao tác gốc. */
const LOAI_RAC = ['case', 'pa', 'ket_qua_pa', 'vi_pham', 'tep', 'hoc_vien', 'lop', 'tutor', 'nhan_xet_tutor', 'viec', 'xu_ly'] as const;
/* PR-03 (K3-10): `loai` nhận nhiều loại cách dấu phẩy (Lưu trữ › Đã xoá: học viên + việc tay — một request); loại lạ bỏ qua, không còn loại nào → null. */
const loaiRac = (v: string | undefined) => {
  const ds = (v ?? '').split(',').filter((x): x is (typeof LOAI_RAC)[number] => (LOAI_RAC as readonly string[]).includes(x));
  return ds.length ? ds : null;
};
api.get('/thung-rac', requireAuth, wrap((req) => khoiPhucRacSvc.danhSachRac(principalOf(req), loaiRac(qStr(req, 'loai')))));
/* GD-16: số tab "Đã xoá" ở Lưu trữ khi mở trang (danh sách chỉ nạp khi bấm tab). `loai` lạ → bỏ qua (null). */
api.get('/thung-rac/dem', requireAuth, wrap((req) => khoiPhucRacSvc.demRac(principalOf(req), loaiRac(qStr(req, 'loai')) ?? ['hoc_vien'], qInt(req, 'branchId'))));
api.post('/thung-rac/:id/khoi-phuc', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return khoiPhucRacSvc.khoiPhucRac(principalOf(req), pInt(req, 'id'));
}));
api.post('/s-expert/:id/khoi-phuc', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return sExSvc.khoiPhucSEx(principalOf(req), pInt(req, 'id'));
}));

/** Chủ đề Case mở được cho một học viên (F07) — form đọc route này thay vì tự đoán chương trình. */
api.get('/students/:id/case-topics', requireAuth, wrap((req) =>
  caseSvc.caseTopicsOf(moXemCaCn(principalOf(req)), pInt(req, 'id'), qInt(req, 'cycleId'))));

/** Tab Hành trình (PR-Qb; PR-VAI-b): chương theo lớp + trục tuần theo giai đoạn (lớp thường | Fast Track) — thay `/lich-su-lop`. */
api.get('/students/:id/hanh-trinh', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const gd = qStr(req, 'giai-doan');
  return hanhTrinhHocVien(moXemCaCn(principalOf(req)), pInt(req, 'id'), gd === 'thuong' || gd === 'ft' ? gd : null);
}));

/** Đợt 43a: tab Hành trình, sự kiện của một lộ trình (`lo-trinh` trống: lộ trình đang học). */
api.get('/students/:id/su-kien', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return suKienHocVien(moXemCaCn(principalOf(req)), pInt(req, 'id'), qInt(req, 'lo-trinh') ?? null);
}));

/* Rà 11/11 BD-3: bỏ POST /cases/:id/followups — Kết quả PA ghi qua /interventions/:id/result; `recordFollowUp` giữ cho phép kiểm. */

/*
 * ĐƯỜNG "HƯỚNG XỬ LÝ" ĐÃ BỎ (mục 9.3).
 *
 * Case chỉ còn MỘT đường kết thúc: nút "Chốt Case" → POST /cases/:id/outcome. Giữ hai
 * đường đóng song song là giữ hai dấu vết khác nhau cho cùng một việc, và sớm muộn sẽ có
 * Case đóng được ở đường này mà màn hình ở đường kia bảo là chưa đóng được.
 *
 * Bản ghi cũ vẫn đọc được hướng xử lý của mình; chỉ không sửa qua đường riêng nữa.
 */

// ============================================================ Liên hệ với HS và phụ huynh

/*
 * BA ENDPOINT LIÊN HỆ ĐÃ BỎ Ở VÒNG 4.
 *
 * Hai việc trao đổi nay là hai PHƯƠNG ÁN của Case Ý thức/Khác, nên chúng đi chung đường với
 * mọi phương án khác: `POST /cases/:id/interventions` để thêm, `POST /interventions/:id` để
 * đánh dấu đã làm. Ít hơn ba đường, và không còn chỗ nào phải cộng hai nguồn lại.
 */

// ============================================================ Học viên

api.get('/students', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const p = principalOf(req), gon = qStr(req, 'gon') === '1';
  const r = studentSvc.listStudents(p, {
    q: qStr(req, 'q'),
    branchId: qInt(req, 'branchId'),
    classId: qInt(req, 'classId'),
    needAttention: qStr(req, 'need') === 'attention',
    gioiHan: Math.min(Math.max(qInt(req, 'gioiHan') ?? 0, 0), 50) || undefined,   // OV6-DOC-CHON: ô tìm thanh trên (web 6)
    gon,
  });
  return gon ? { ...r, ...studentSvc.timLopKhac(p, qStr(req, 'q'), r.rows.map((x) => x.id)) } : r;   // N368 ④: ô tìm đầu trang — nhóm "Lớp khác"
}));

/**
 * HỒ SƠ HỌC VIÊN theo ĐÚNG MỘT LỘ TRÌNH.
 *
 * `cycleId` gửi tường minh; không có thì lấy lộ trình đang chạy. Không bao giờ trộn dữ
 * liệu hai lộ trình vào một khung nhìn, vì Target và thang điểm của chúng khác nhau.
 */
api.get('/students/:id', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  lenhSvc.quetLenhDenHan();
  /* N287: panel Bổ sung hồ sơ — người không sửa được HV chỉ nhận ô còn thiếu, khi đọc được đúng việc đó. */
  if (req.query.boSung === '1') {
    const h = studentSvc.hoSoChiThieu(principalOf(req), pInt(req, 'id'));
    if (h) { giaoViecSvc.xemGiaoViec(principalOf(req), 'bo_sung_ho_so', pInt(req, 'id')); return h; }
  }
  const d: any = profileSvc.studentProfile(moXemCaCn(principalOf(req)), pInt(req, 'id'), qInt(req, 'cycleId'), qInt(req, 'attemptId'));
  /* Người sửa được hồ sơ mà không đổi được Tuần / Target theo vai: được giao việc này thì điền được ô còn thiếu — cùng luật `updateCycle`. */
  if (req.query.boSung === '1' && d.cycle && d.viewer) {
    const lt = cycleSvc.truongGiaoLoTrinh(principalOf(req), { id: d.cycle.id, student_id: pInt(req, 'id'), status: 'active' });
    if (lt.length) d.viewer = { ...d.viewer, doiTuanBatDau: d.viewer.doiTuanBatDau || lt.includes('startWeek'), doiTarget: d.viewer.doiTarget || lt.includes('targetScore') };
  }
  return d;
}));

/* OV-13j: Lịch sử sửa thông tin học viên (mới nhất trước; `truoc` = con trỏ trang trước trả về). */
api.get('/students/:id/lich-su-sua', requireAuth, wrap((req) => lichSuSuaSvc.lichSuSua(principalOf(req), pInt(req, 'id'),
  { loai: qStr(req, 'loai'), truoc: qInt(req, 'truoc') })));
/* OV-15g (C22): Lịch sử thay đổi — một đường cho mọi đối tượng (`loai` = hv | lop | phan-cong | gop-y | nhap-hv | thi-that | o); quyền = quyền xem đối tượng. */
/* PANEL-MC (T11): `loai=yeu-cau` — nhật ký một thẻ Chờ duyệt (`{ dong: [{ luc, nguoi, chu }] }`), quyền = quyền xem thẻ. */
api.get('/lich-su', requireAuth, wrap((req) => (qStr(req, 'loai') === 'yeu-cau'
  ? yeuCauSvc.lichSuYeuCau(principalOf(req), qInt(req, 'id') ?? 0)
  : lichSuSvc.lichSu(principalOf(req), { loai: qStr(req, 'loai'), id: qInt(req, 'id'), loc: qStr(req, 'loc'), tiep: qInt(req, 'tiep') }))));

api.patch('/students/:id', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const p = principalOf(req), id = pInt(req, 'id');
  return voiPh(p, id, () => tx(() => studentSvc.updateStudent(p, id, req.body ?? {})));   // ý 84: so với lúc mở và ghi trong cùng giao dịch
}));

api.post('/students/:id/transfer', requireAuth, wrapViec((req) => {
  maybeSimulateSaveFailure();
  const {
    toClassId, effectiveDate, reasonCode, reasonNote, handoverNote, noHandoverNote, receiverUserId,
    nguoiNhan, mucTieu, thangThi,
  } = req.body ?? {};
  const sid = pInt(req, 'id');
  const enr = luatLoTrinhSvc.lopHienTaiCua(sid);
  const moc = req.body?.moc;   // PR-88 (N295 ㉔)
  if (enr && moc && lopCuaMoc(moc) !== enr.class_id) kiemMoc(principalOf(req), sid, moc);   // HV đã sang lớp khác: nói rõ, trước khi kiểm quyền ở lớp mới
  /* PR-24 (K11-03): kiểm quyền TRƯỚC đầu vào (và trước khi đọc lớp đích, AU-2111 B1-08). */
  if (enr && !duocChuyenLop(principalOf(req), enr.class_id)) throw lenhSvc.chanChuyenLop();   // N143: + Admin chi nhánh
  if (!toClassId) throw badRequest('Cần chọn lớp chuyển đến.');
  /* PR-CT: panel mới gửi thẳng `lyDo` (một ô chữ — N56 ② tuỳ chọn, để trống được); đường lý do chọn nhanh cũ giữ cho phép kiểm và client cũ. */
  const lyDoTuDo = typeof req.body?.lyDo === 'string' ? chuTuDo(req.body.lyDo, 'Lý do chuyển lớp', 2000) ?? '' : '';   // PR-Dọn (Q4, quét #24)
  /* RB-3: lý do chọn nhanh BẮT BUỘC; "Khác" phải ghi rõ ≥ 3 ký tự (T13). */
  if (!lyDoTuDo && laKhac(reasonCode)) {
    const ghiRo = kiemGhiRoKhac(reasonNote);
    if (ghiRo) throw loi(400, 'Lý do "Khác": {ghiRo}.', { ghiRo });
  }
  const reason = lyDoTuDo || transferReasonText(reasonCode, reasonNote);
  if (!reason && req.body?.lyDo === undefined) throw badRequest('Chọn lý do chuyển lớp (chọn "Khác" thì ghi rõ).');   // client cũ (lý do chọn nhanh)
  /*
   * PR-CT: em đang học một lớp → RA LỆNH (Quản lý); chỉ em CHƯA TỪNG xếp lớp (xếp lần đầu) mới đi đường cũ.
   * PR-CL (B1): bối cảnh + hướng do máy chủ tính (`huongChuyenMotEm`) — lớp thường đã tới Cuối khoá đi luật Cuối khoá. Lệnh `cho` của em được
   * SỬA (upsert theo học viên) — panel gọi đường này cả khi sửa lệnh.
   */
  if (enr) {
    /* Lớp đích không có → 404, không 500 ở `dich.id`. */
    const dich = luatLoTrinhSvc.lopDichHopLe(Number(toClassId), enr.class_id);
    if (!dich) {
      throw db().prepare('SELECT 1 FROM classes WHERE id = ?').get(Number(toClassId)) ? badRequest('Lớp chuyển đến không hợp lệ (đã kết thúc hoặc là lớp HV đang học) — chọn lớp khác đang hoạt động.') : notFound('Không tìm thấy lớp chuyển đến');
    }
    /* Q4 (chủ SP 29/10): tuần trước Final → hết tuần Final, Quản lý chọn có theo luồng chuyển tiếp lộ trình (Test đi kèm) hay không — mặc định có. */
    const theo = coTheoCuoiKhoa(req.body?.theoCuoiKhoa);
    const { boiCanh, huong } = luatLoTrinhSvc.huongChuyenMotEm(enr, dich, demoToday(), luatLoTrinhSvc.tuCuoiKhoaCua(enr, demoToday(), theo));
    /* R-C3 (M3: Target / KCK chỉ khi lệnh cũ và hướng mới đều Lên FT): sửa lệnh `cho` mà không gửi Target / Dự kiến thi → giữ giá trị của lệnh (không ghi đè lặng lẽ bằng Target khoá / trống). */
    const cu = db().prepare(`SELECT huong, muc_tieu, khong_cam_ket, ngay_thi FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`).get(sid) as any;
    const vang = (v: unknown) => v === undefined || v === null || v === '';
    const mucTieuGui = vang(mucTieu) && cu?.huong === 'fast_track' && huong === 'fast_track' ? (ghepMucTieu(cu.muc_tieu, cu.khong_cam_ket) ?? undefined) : mucTieu;
    const ngayThiGui = vang(req.body?.ngayThi ?? thangThi) && cu ? cu.ngay_thi ?? undefined : req.body?.ngayThi ?? thangThi;
    const raLenh = () => { kiemMoc(principalOf(req), sid, moc); return lenhSvc.raLenh(principalOf(req), {
      lopNguonId: enr.class_id, boiCanh, luuDe: req.body?.luuDe === true, luot: maLuot(req.body?.luot), tuanChung: req.body?.tuan ?? effectiveDate ?? null,
      dongs: [lenhSvc.dongTuBody({
        studentId: sid, huong, toClassId, lyDo: reason,
        mucTieu: mucTieuGui, ngayThi: ngayThiGui, resetBac: req.body?.resetBac,   // N36: vắng = giữ cờ của lệnh đang chờ
        banGiao: req.body?.banGiao,   // N153 ②: ô "Tạo Bàn giao" (vắng = giữ như lệnh đang chờ)
      })],
    }); };
    /* #8 (G4-14): "Ngay hôm nay" — chụp để Hoàn tác (`dao`); tuần sau (PR-84): chụp riêng dòng quyết định, cũng trả `dao`. */
    const r = (req.body?.tuan ?? effectiveDate) === demoToday()
      ? hoanTacChuyenNgaySvc.chuyenNgayCoHoanTac(principalOf(req), sid, [enr.class_id, dich.id], raLenh, (x) => x.daChuyen.includes(sid))
      : raLenhCoHoanTac(principalOf(req), sid, enr.class_id, raLenh);
    if (r.failed.length) throw badRequest(r.failed[0].message);
    return r;
  }
  return trangThaiHvSvc.xepLopCoHoanTac(principalOf(req), sid, Number(toClassId), () => studentSvc.transferStudent(principalOf(req), sid, Number(toClassId),
    effectiveDate ?? demoToday(), reason ?? '', {
      note: handoverNote ?? null,
      noNote: noHandoverNote === true,
      receiverUserId: receiverUserId ? Number(receiverUserId) : null,
      nguoiNhan: nguoiNhan ?? null,
      mucTieu: mucTieu === undefined || mucTieu === null ? null : Number(mucTieu),
      thangThi: thangThi ?? null,
    }));
}));

/** Q3: danh sách chi nhánh + lớp chuyển đến cho panel Chuyển lớp — không lộ học viên lớp khác. */
/** Q4: cờ "theo luồng chuyển tiếp lộ trình" của Chuyển lớp một em — '1' / true · '0' / false · khác = mặc định (`boiCanhMotEm`). */
const coTheoCuoiKhoa = (v: unknown): boolean | undefined => (v === true || v === '1' ? true : v === false || v === '0' ? false : undefined);
api.get('/chuyen-lop/lop-dich', requireAuth, wrap((req) => {
  const sid = qInt(req, 'studentId');
  if (!sid) throw badRequest('Cần studentId.');
  return luatLoTrinhSvc.lopDichChoChuyen(principalOf(req), sid, coTheoCuoiKhoa(qStr(req, 'theoCuoiKhoa')), qStr(req, 'bac') === '1');
}));

/** Case đang mở + luật áp dụng khi đã chọn lớp chuyển đến (Q13, Q14). */
api.get('/students/:id/chuyen-lop', requireAuth, wrap((req) => {
  const toClassId = qInt(req, 'toClassId');
  return luatLoTrinhSvc.xemChuyenLop(principalOf(req), pInt(req, 'id'), toClassId ?? null, coTheoCuoiKhoa(qStr(req, 'theoCuoiKhoa')), qStr(req, 'tuan'));
}));





/** OV-3b: nháp Lộ trình tiếp theo — chỉ Quản lý (`coTheRaLenh`); lô lỗi một phần (`failed`). Đọc nháp qua `GET /classes/:id/transition`. */
api.put('/classes/:id/lo-trinh-nhap', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return loTrinhTiepSvc.luuNhap(principalOf(req), pInt(req, 'id'), req.body ?? {});
}));
api.delete('/classes/:id/lo-trinh-nhap/:studentId', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return loTrinhTiepSvc.xoaNhap(principalOf(req), pInt(req, 'id'), pInt(req, 'studentId'));
}));

/* N22 ② (P9b): bỏ `PUT /students/:id/ket-qua-de-xuat` — Kỳ vọng FT chỉ QL đánh (`ket-luan-ft`, `classes/:id/ky-vong`); đề xuất cũ `kq_de_xuat_*` chỉ đọc. */

/** PR-KV (§3): panel "Kỳ vọng đầu ra · lớp" — em Lên FT của lớp BE/ELE + MT0 + gợi ý; Lưu một lần cả lớp (một tx). Chỉ Quản lý (`request.approve`). */
api.get('/classes/:id/ky-vong', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return kyVongSvc.panelKyVong(principalOf(req), pInt(req, 'id'));
}));
api.put('/classes/:id/ky-vong', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const p = principalOf(req), id = pInt(req, 'id');
  /* VH3 #5: lần lưu có bản ghi đảo `dao` — Hoàn tác trả kết luận + Case Kỳ vọng đúng như trước. */
  const sids = (Array.isArray(req.body?.dong) ? req.body.dong : []).map((x: any) => Number(x?.sid)).filter((x: number) => Number.isInteger(x) && x > 0);
  const { caseIds, ...r } = kyVongSvc.voiHoanTacKyVong(p, { bang: 'classes', id }, sids.slice(0, 500), [id], () => kyVongSvc.luuKyVong(p, id, req.body ?? {}));
  return { ...r, viecSinh: caseVuaTao(p, caseIds) };   // 43c
}));
/** VH3 #5: Hoàn tác một lần lưu Kỳ vọng (`dao` của PUT ky-vong / ket-luan-ft) — chỉ người lưu, trong HOAN_TAC_PHUT phút. */
api.post('/ky-vong/hoan-tac', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return kyVongSvc.hoanTacKyVong(principalOf(req), req.body?.dao);
}));

/** PR-LT2b (T49): Quản lý đánh dấu Đạt / Không đạt kỳ vọng đầu ra của em BE/ELE lên FT. Chỉ `request.approve` (máy chủ kiểm lại). */
api.put('/students/:id/ket-luan-ft', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const p = principalOf(req), sid = pInt(req, 'id');
  return kyVongSvc.voiHoanTacKyVong(p, { bang: 'students', id: sid }, [sid], [], () => cuoiKhoaSvc.ghiKetLuanFt(p, sid, req.body ?? {}));   // VH3 #5: `dao`
}));

/** PR-LT2b (M-05): ghi / sửa Mini Test ngoài form Ghi kết quả cuối (sửa: chỉ Quản lý, có lý do). */
api.put('/mini-test/:id', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return cuoiKhoaSvc.ghiMiniTest(principalOf(req), pInt(req, 'id'), req.body ?? {});
}));
/** Rà chặn cứng ①: Hoàn tác lần ghi / sửa Mini Test vừa lưu (`dao` máy chủ trả) — người vừa lưu, trong `HOAN_TAC_PHUT`. */
api.post('/mini-test/hoan-tac', requireAuth, wrap((req) => cuoiKhoaSvc.hoanTacMiniTest(principalOf(req), req.body?.dao)));

/** Những thứ còn dở của một em — để màn chuyển lớp bày sẵn, người chuyển không phải chép tay. */
api.get('/students/:id/handover', requireAuth, wrap((req) => {
  const p = principalOf(req);
  const id = pInt(req, 'id');
  require_(boVaiBpxl(p), PERMISSIONS.STUDENT_VIEW, { studentId: id }, 'Học viên này nằm ngoài phạm vi bạn được xem.');   /* RA-2511 (N57 / N63 ⑤): BPXL không xem Case / PA / Ý thức. */
  return studentSvc.handoverBrief(id);
}));

/** ⋮ Hồ sơ HV › Xoá học viên — Quản lý / Quản trị của em (máy chủ kiểm `cycle.edit` theo phạm vi em, OV-12a; PR-XOA). Xoá hẳn trong một giao dịch. */
api.get('/students/:id/xoa', requireAuth, wrap((req) => xoaHocVienSvc.xemXoaHocVien(principalOf(req), pInt(req, 'id'))));
api.post('/students/:id/xoa', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return xoaHocVienSvc.xoaHocVien(principalOf(req), pInt(req, 'id'), { maXacNhan: req.body?.maXacNhan });   // R2: không nhận `daKiemQuyen` từ thân yêu cầu
}));

api.post('/students/:id/status', requireAuth, wrapViec((req) => {
  maybeSimulateSaveFailure();
  const status = req.body?.status;
  if (!['active', 'inactive', 'finished'].includes(status)) throw badRequest('Trạng thái không hợp lệ.');
  /* RKC: em có quyết định chuyển lớp chờ → huỷ quyết định cùng lúc (`huyLenh: true` khi hộp đã nêu dòng đó; không thì máy hỏi). */
  const p = principalOf(req), id = pInt(req, 'id');
  return voiPh(p, id, () => trangThaiHvSvc.doiTrangThai(p, id, { status, date: req.body?.date ?? demoToday(), reason: req.body?.reason, endKind: req.body?.endKind ?? null, huyLenh: req.body?.huyLenh === true, taoViec: req.body?.taoViec }));
}));
/** P7 (N11, k2): "Khi lưu, web sẽ" của hộp Tạm dừng / Kết thúc học (`ketThuc=1` = ô "Có thể quay lại học" tắt) + câu chặn nếu có. */
api.get('/students/:id/trang-thai/xem-truoc', requireAuth, wrap((req) => trangThaiHvSvc.xemTruocTrangThai(principalOf(req), pInt(req, 'id'), qStr(req, 'ketThuc') === '1')));
/** P7 (N11, N22 ⑤, k5): Quay lại học từ Lưu trữ — hướng (lớp cũ · chọn lớp · Lộ trình mới · Học lại) + lớp gợi ý; làm; Hoàn tác (lớp cũ). */
api.get('/students/:id/quay-lai', requireAuth, wrap((req) => trangThaiHvSvc.thongTinQuayLai(principalOf(req), pInt(req, 'id'))));
api.post('/students/:id/quay-lai', requireAuth, wrapViec((req) => {
  maybeSimulateSaveFailure();
  const p = principalOf(req), id = pInt(req, 'id');
  return voiPh(p, id, () => trangThaiHvSvc.quayLaiHoc(p, id, req.body ?? {}));
}));
/** N224 ⑩: hẹn Quay lại học tới tuần { lam: 'huy' | 'khoi_phuc' | 'hoan_tac' } — Huỷ hẹn / Hoàn tác (sửa hẹn = POST /quay-lai lại). */
api.post('/students/:id/hen-quay-lai', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return trangThaiHvSvc.suaHenQuayLai(principalOf(req), pInt(req, 'id'), req.body?.lam, req.body?.luc);
}));
/** #8 (G4-14): Hoàn tác "Ngay hôm nay" { dao } — em về lớp cũ y như trước lần chuyển; có thay đổi sau đó → 409. */
api.post('/students/:id/hoan-tac-chuyen-ngay', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return hoanTacChuyenNgaySvc.hoanTacChuyenNgay(principalOf(req), pInt(req, 'id'), req.body?.dao);
}));
api.post('/students/:id/hoan-tac-quay-lai', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const p = principalOf(req), id = pInt(req, 'id');
  return voiPh(p, id, () => trangThaiHvSvc.hoanTacQuayLai(p, id));
}));

/** OV-11d (HV-21): Hoàn tác Tạm dừng — trả nguyên trạng, không tính lại hạn (ai Tạm dừng được thì hoàn tác được). */
api.post('/students/:id/hoan-tac-tam-dung', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  /* RKC-5b: trả lại quyết định chuyển lớp đã huỷ cùng lần Tạm dừng, cùng giao dịch. */
  const p = principalOf(req), id = pInt(req, 'id');
  /* PR-09 (B4-02): toast Hoàn tác gửi `chiCuaToi` — chỉ đảo lần Tạm dừng chính người bấm làm. */
  return voiPh(p, id, () => tx(() => { const s = studentSvc.hoanTacTamDung(p, id, { chiCuaToi: req.body?.chiCuaToi === true }) as any; const canhBao = trangThaiHvSvc.traLaiLenhDaHuy(p, id); return canhBao ? { ...s, canhBao } : s; }));
}));


/** PR-LUI-b: Học lại — đường lui của Kết thúc học (về lớp cũ, hoặc sang lớp mới + lộ trình mới). Chỉ Quản lý / Quản trị (máy chủ kiểm `plan.week` của học viên). */
api.post('/students/:id/hoc-lai', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const b = req.body ?? {};
  const p = principalOf(req), id = pInt(req, 'id');
  return voiPh(p, id, () => studentSvc.hocLai(p, id, {
    date: b.date ?? undefined, lyDo: b.lyDo, moLaiLop: b.moLaiLop === true,
    lopMoiId: b.lopMoiId ? Number(b.lopMoiId) : null, mucTieu: b.mucTieu ?? null, thangThi: b.thangThi ?? null, taoViec: b.taoViec,
  }));
}));
/** PR-LUI-b: làm nhiều học viên một lần — Kết thúc học · Lưu trữ · Bỏ lưu trữ · Học lại · Huỷ / Khôi phục chuyển lớp. Chỉ Quản lý / Quản trị (kiểm từng học viên ở máy chủ). */
api.post('/hang-loat-hoc-vien/xem-truoc', requireAuth, wrap((req) => hangLoatSvc.xemTruoc(principalOf(req), req.body ?? {})));
api.post('/hang-loat-hoc-vien', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return hangLoatSvc.chay(principalOf(req), req.body ?? {});
}));
/** PR-LUI-b: lớp cũ + lớp đang hoạt động để chọn "Sang lớp mới" (panel Học lại). */
api.get('/students/:id/hoc-lai/lop-dich', requireAuth, wrap((req) => {
  const p = principalOf(req), r = studentSvc.lopChoHocLai(p, pInt(req, 'id'), buocTiepSvc.cnGvcnChon(p, pInt(req, 'id')));
  /* Đợt 13 (N367): `hocTiep=1` (ô Lớp khác của Học tiếp) → kèm việc sẽ giao nếu chuyển ngay, cho hộp báo. */
  return qStr(req, 'hocTiep') === '1' ? buocTiepSvc.lopHocTiepKhac(p, pInt(req, 'id'), r) : r;
}));

// ============================================================ Họp tuần

api.get('/meeting/board', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  const periodId = qInt(req, 'periodId') ?? ensurePeriod(demoToday()).id;
  /* `month=YYYY-MM` đọc cả tháng; không có thì đọc đúng tuần đang chọn (mục 14.2). */
  const month = qStr(req, 'month');
  const board = meetingSvc.meetingBoard(principalOf(req), periodId, { month }) as any;
  const period = periodById(periodId);
  // Giao diện phải biết tuần này có đang mở để cập nhật không, và nếu không thì vì sao.
  return {
    ...board,
    editWindow: month
      ? { open: false, reason: 'Kỳ tháng chỉ để đọc — nhận định thuộc về tuần người ta viết nó.', opensOn: '' }
      : (period ? reportEditWindow(period) : null),
  };
}));

/* OV-13h (chủ SP 15/10): bỏ đường Quản trị mở lại tuần báo cáo — quá hạn vẫn nộp được, gắn nhãn "nộp muộn" (`reportEditWindow`). */
api.put('/meeting/units/:unitId/reports/:categoryKey', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const periodId = toInt(req.body?.periodId) ?? ensurePeriod(demoToday()).id;
  return meetingSvc.saveUnitReport(principalOf(req), pInt(req, 'unitId'), periodId,
    String(req.params.categoryKey), req.body ?? {});
}));

/** PR-Ra R6: nối/gỡ một việc Vận hành thật vào một ô báo cáo đơn vị (thay gợi ý tự động cũ). */
api.post('/meeting/reports/:reportId/tasks', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return meetingSvc.linkReportTask(principalOf(req), pInt(req, 'reportId'), toInt(req.body?.taskId) ?? 0);
}));
api.delete('/meeting/reports/:reportId/tasks/:taskId', requireAuth, wrap((req) =>
  meetingSvc.unlinkReportTask(principalOf(req), pInt(req, 'reportId'), pInt(req, 'taskId'))));

api.get('/tasks', requireAuth, wrap((req) => {
  maybeSimulateReadError();
  return meetingSvc.listTasks(principalOf(req), {
    periodId: qInt(req, 'periodId'),
    view: qStr(req, 'view'),
    assigneeId: qInt(req, 'assigneeId'),
    unitId: qInt(req, 'unitId'),
    q: qStr(req, 'q'),
  });
}));

api.post('/tasks', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return meetingSvc.createTask(principalOf(req), req.body ?? {});
}));

/* RA-2511 (N59): PATCH /tasks/:id cũ đã gỡ — web sửa / cập nhật việc qua `/mgmt-tasks/:id` (phiên bản, lý do, lịch sử, chuông, Hoàn tác). */

// ============================================================ Thông báo

/* Trang web mở từ trước Đợt 92 chờ một mảng; đổi dạng thì bấm chuông trắng cả trang. Gỡ đường này ở đợt sau, khi mọi trang cũ đã tải lại. */
api.get('/notifications', requireAuth, wrap((req) => {
  const p = principalOf(req);
  return thongBaoCua(p.userId, (qStr(req, 'tab') ?? 'tat-ca') as TabChuong, p, THONG_BAO_TOI_DA);
}));
/* CHUONG-V2 (XM-3): không còn thông báo tự động — việc của chuông đọc từ `/my-work` (web), ở đây chỉ tin một chiều. N235: `?tab=` Tất cả · Đang theo dõi · Đã đánh dấu.
   N638: `?truoc=` mốc tin cuối đang thấy → 7 ngày kế. */
api.get('/notifications/trang', requireAuth, wrap((req) => {
  const p = principalOf(req);
  return trangTin(p, (qStr(req, 'tab') ?? 'tat-ca') as TabChuong, qStr(req, 'truoc'), p.gocNhin && p.gocNhin !== vaiGocCua(p.vaiGoc ?? p.roleKeys) ? navOf(p) : null);
}));
/** N235: mở chuông — số "(n)" về 0 (một câu ghi `users.chuong_xem_luc`, chỉ của người gọi). */
api.post('/notifications/xem-chuong', requireAuth, wrap((req) => { xemChuong(principalOf(req).userId, nowIso()); return { ok: true }; }));
/** N235: đánh dấu / bỏ đánh dấu một tin `{ co: boolean }` — chỉ tin của người gọi. */
api.post('/notifications/:id/danh-dau', requireAuth, wrap((req) => ({ doi: danhDau(principalOf(req).userId, pInt(req, 'id'), req.body?.co) })));

/** Đợt 23 (N397): trang đang mở báo việc của mình còn không quá 1 giờ `{ viec: [{ khoa, nhom }] }` (1–20) — máy chủ kiểm lại rồi ghi tin. */
api.post('/notifications/sap-gio', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return baoSapGio(principalOf(req), (req.body ?? {}) as Record<string, unknown>);
}));
/** PR-VAI-a (Q18): "Đọc hết" — một câu UPDATE, chỉ thông báo của chính người gọi; không xoá dòng. */
api.post('/notifications/doc-het', requireAuth, wrap((req) => ({ daDoc: docHet(principalOf(req).userId, demoToday()) })));
/** DON-LUONG A6: đánh dấu đã đọc nhiều dòng một lệnh — ≤ 2000 id nguyên dương, chỉ dòng của người gọi. */
api.post('/notifications/doc-nhieu', requireAuth, wrap((req) => ({ daDoc: docNhieu(principalOf(req).userId, req.body?.ids, demoToday()) })));
/** GD-19: Hoàn tác "Đã xem hết" — bỏ đọc đúng các dòng vừa đánh dấu (≤ 2000, chỉ của người gọi). */
api.post('/notifications/bo-doc', requireAuth, wrap((req) => ({ boDoc: docNhieu(principalOf(req).userId, req.body?.ids, null) })));

api.post('/notifications/:id/read', requireAuth, wrap((req) => {
  const p = principalOf(req);
  const r = db().prepare('UPDATE notifications SET read_at = ? WHERE id = ? AND user_id = ?')
    .run(demoToday(), pInt(req, 'id'), p.userId);
  if (!r.changes) throw notFound('Không tìm thấy thông báo.');   // PR-24 (K11-05)
  return { ok: true };
}));

// ============================================================ Thông báo đẩy (S5 PR 2, L44)

/** Khoá công khai VAPID để trình duyệt đăng ký; `null` = máy chủ chưa cấu hình → web ẩn chỗ bật. Không câu SQL. */
api.get('/push/khoa', requireAuth, wrap(() => { const c = cauHinhDay(); return { khoa: c.bat ? c.khoaCong : null }; }));
/** Bật đẩy cho trình duyệt này (của chính người gọi). Endpoint chỉ dịch vụ đẩy của trình duyệt (chặn SSRF — `docDangKy`). */
api.post('/push/dang-ky', requireAuth, wrap((req) => {
  if (!cauHinhDay().bat) throw loi(409, 'Máy chủ chưa bật thông báo đẩy.');
  const d = docDangKy(req.body);
  if (!d) throw loi(400, 'Đăng ký thông báo đẩy không hợp lệ.');
  dangKyDay(principalOf(req).userId, d, nowIso());
  return { ok: true };
}));
/** Tắt đẩy cho trình duyệt này — chỉ dòng của chính người gọi. */
api.post('/push/huy', requireAuth, wrap((req) => ({ daHuy: huyDay(principalOf(req).userId, req.body?.endpoint) })));

// ============================================================ Tiến độ công việc (mục 8)

/* PR-Ra: giao diện mặc định "Đang mở" — route tự điền 'mo' khi không gửi progress, hàm dịch vụ (không progress) vẫn nghĩa "tất cả". */
api.get('/mgmt-tasks', requireAuth, wrap((req) => mgmtSvc.listMgmtTasks(principalOf(req), {
  branchId: qInt(req, 'branchId'),
  group: qStr(req, 'group'),
  groupId: qStr(req, 'groupId') === 'none' ? 'none' : qInt(req, 'groupId'),   // VH-1: nhóm tự đặt ('none' = Không phân loại)
  progress: qStr(req, 'progress') ?? 'mo',
  hang: qStr(req, 'hang'),
  assigneeUserId: qInt(req, 'assigneeUserId'),
  periodId: qInt(req, 'periodId'),
})));

/* VH-1 (N59): nhóm tự đặt — Head / Quản trị / CX (phạm vi chi nhánh). ĐẶT TRƯỚC `/mgmt-tasks/:id`. */
api.get('/mgmt-tasks/nhom', requireAuth, wrap((req) => mgmtSvc.listNhom(principalOf(req), qInt(req, 'branchId'), qStr(req, 'dem') === '1')));   // `dem` (N427): Quản trị › Hạng mục
api.get('/mgmt-tasks/theo-doi-goi-y', requireAuth, wrap((req) => mgmtSvc.goiYTheoDoi(principalOf(req), (qStr(req, 'hv') ?? '').split(',').map(Number))));   // N478 câu 20: trước `/:id`
api.post('/mgmt-tasks/nhom', requireAuth, wrap((req) => {
  const b = req.body ?? {};
  return mgmtSvc.taoNhom(principalOf(req), { ten: b.ten, branchId: b.branchId ? Number(b.branchId) : null, hangMuc: b.hangMuc });
}));
api.patch('/mgmt-tasks/nhom/:id', requireAuth, wrap((req) => {
  const b = req.body ?? {};
  return mgmtSvc.suaNhom(principalOf(req), pInt(req, 'id'), { ten: b.ten, tenCu: b.tenCu, an: b.an, doi: b.doi, branchId: b.branchId ? Number(b.branchId) : null });
}));
/* Đợt 98 (N640): VIỆC LẶP — mục "Việc lặp" (của chính người gọi) · khung · sửa · tạm dừng, tiếp tục · xoá. Mọi vai giao việc được nên qua cổng khu Công việc; hàm dịch vụ kiểm quyền từng khung. */
api.get('/viec-lap', requireAuth, wrap((req) => khungLap.dsKhung(principalOf(req))));
api.post('/viec-lap/dung', requireAuth, wrap((req) => khungLap.datDungTatCa(principalOf(req), { dung: req.body?.dung !== false, luot: req.body?.luot, hoanTac: req.body?.hoanTac === true })));
api.get('/viec-lap/:id', requireAuth, wrap((req) => khungLap.chiTietKhung(principalOf(req), pInt(req, 'id'), qInt(req, 'viec'))));
api.patch('/viec-lap/:id', requireAuth, wrap((req) => { maybeSimulateSaveFailure(); return khungLap.suaKhung(principalOf(req), pInt(req, 'id'), req.body ?? {}); }));
api.post('/viec-lap/:id/dung', requireAuth, wrap((req) => khungLap.datDungKhung(principalOf(req), pInt(req, 'id'), req.body?.dung !== false, req.body?.hoanTac === true)));
api.post('/viec-lap/:id/hien', requireAuth, wrap((req) => khungLap.hienNgay(principalOf(req), pInt(req, 'id'))));
api.delete('/viec-lap/:id', requireAuth, wrap((req) => { maybeSimulateSaveFailure(); return khungLap.xoaKhung(principalOf(req), pInt(req, 'id')); }));

/* VH-1: Dừng lặp (`dung: true`) / Hoàn tác (`dung: false`). */
api.post('/mgmt-tasks/:id/lap', requireAuth, wrap((req) => mgmtSvc.dungLap(principalOf(req), pInt(req, 'id'), (req.body ?? {}).dung !== false)));

api.get('/mgmt-tasks/:id', requireAuth, wrap((req) =>
  mgmtSvc.mgmtTaskDetail(principalOf(req), pInt(req, 'id'))));
/* N639: bản nháp Nhân bản (chỉ đọc) — giao lại bằng `POST /mgmt-tasks`. */
api.get('/mgmt-tasks/:id/nhan-ban', requireAuth, wrap((req) => mgmtSvc.nhanBanMgmt(principalOf(req), pInt(req, 'id'))));

api.post('/mgmt-tasks', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const b = req.body ?? {};
  return mgmtSvc.createMgmtTask(principalOf(req), {
    title: String(b.title ?? ''), group: b.group ? String(b.group) : null,
    groupId: b.groupId === undefined ? undefined : b.groupId === null || b.groupId === '' ? null : Number(b.groupId),
    theoDoiIds: Array.isArray(b.theoDoiIds) ? b.theoDoiIds.map(Number) : undefined,
    lap: b.lap ?? null,
    hangMuc: b.hangMuc, classId: b.classId, studentIds: b.studentIds,   // VH-1b (N62): không gửi → như cũ
    han: b.han, choTep: b.choTep === true,   // Đợt 98: hạn của việc lặp · web còn gửi tệp
    viecCon: b.viecCon, khan: b.khan, tepTu: b.tepTu,   // N226 tạo gộp: việc con nhanh · Khẩn · tệp chép từ việc nguồn (Nhân bản)
    branchId: b.branchId ? Number(b.branchId) : null,
    assigneeUserId: b.assigneeUserId ? Number(b.assigneeUserId) : null,
    assigneeName: typeof b.assigneeName === 'string' ? b.assigneeName : null,
    watcherUserId: b.watcherUserId ? Number(b.watcherUserId) : null,
    due: b.due ?? null, gio: b.gio, note: b.note ?? null,
    parentTaskId: b.parentTaskId ? Number(b.parentTaskId) : null,
    chaLoai: b.chaLoai, chaId: b.chaId, chaKhoa: b.chaKhoa,   // BAOPH-0 (4.6): việc con của việc Ý thức / Phối hợp / Trao đổi với PH · Đợt 3 Việc 9: dòng nhắc { loai, khoa }
    caseIds: Array.isArray(b.caseIds) ? b.caseIds.map(Number) : [],
    unitReportId: b.unitReportId ? Number(b.unitReportId) : null,
    idempotencyKey: b.idempotencyKey,   // PR-GVa: chuẩn hoá ở `chuanKhoaGui` (chuỗi lạ → không khoá)
    cuaApi: true,   // N226 (L-VT4): qua API thì bắt người nhận + hạn
  });
}));

api.post('/mgmt-tasks/:id/update', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  const b = req.body ?? {};
  return mgmtSvc.updateMgmtTask(principalOf(req), pInt(req, 'id'), {
    progress: String(b.progress ?? ''), note: b.note ?? null, reason: b.reason ?? null,
    on: b.on ?? null, reviewOn: b.reviewOn ?? null,
    helpUserId: b.helpUserId ? Number(b.helpUserId) : null, helpName: b.helpName ?? null,
    ...('phienBan' in b ? { phienBan: b.phienBan ?? null } : {}),   // VH-1 (PTA mục 9)
    nhanh: b.nhanh === true,   // PR-10: Hoàn tác ngay trên toast
    huyChuyen: b.huyChuyen === true,
  });
}));

api.patch('/mgmt-tasks/:id', requireAuth, wrap((req) =>
  mgmtSvc.editMgmtTask(principalOf(req), pInt(req, 'id'), req.body ?? {})));
/** R2 C8: Xoá việc vận hành chưa có cập nhật → Thùng rác (Hoàn tác / Khôi phục); đã có cập nhật → 400 (dùng Dừng hẳn). */
api.delete('/mgmt-tasks/:id', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return mgmtSvc.xoaViec(principalOf(req), pInt(req, 'id'), req.query.hoanTac === '1');
}));

// ============================================================ Quản trị (lối phụ)

api.put('/admin/role-permissions', requireAuth, wrap((req) => {
  const b = req.body ?? {};
  /* UX-C7 (Q23): chế độ "Sửa quyền" gửi `thayDoi: [{ roleKey, permissionKey, granted }]` — một lần lưu, một giao dịch. Dạng một ô cũ vẫn nhận. */
  if (b.thayDoi !== undefined) return sysconfigSvc.setRolePermissions(principalOf(req), b.thayDoi);
  return sysconfigSvc.setRolePermission(principalOf(req), {
    roleKey: String(b.roleKey ?? ''),
    permissionKey: String(b.permissionKey ?? ''),
    granted: !!b.granted,
  });
}));

/** PR-QU (D): ma trận vai × quyền (+ quyền suy ra cho cột GVCN, + lý do ô khoá) và tầm ảnh hưởng của một ô trước khi bật/tắt. */
api.get('/admin/permissions/matrix', requireAuth, wrap((req) => sysconfigSvc.maTranQuyen(principalOf(req))));

/* QTV2-QUYEN: Nhật ký chung của Quản trị (thay `/admin/overview` — 6 câu COUNT(*), đọc mọi tài khoản, 40 dòng nhật ký). */
/* QTV2-HAN: Hạn mặc định — Quản trị sửa, Quản lý xem; mỗi lần lưu một phiên bản (chỉ áp cho việc sinh sau). */
api.get('/admin/cau-hinh/han', requireAuth, wrap((req) => cauHinhSvc.xemHanMacDinh(principalOf(req))));
api.put('/admin/cau-hinh/han', requireAuth, wrap((req) => cauHinhSvc.luuHanMacDinh(principalOf(req), req.body ?? {})));
/* QTV2-BAND: Band & ngưỡng — Kỳ vọng MT FT, Ngưỡng lớp thường (Quản trị sửa, Quản lý xem; chỉ áp cho cái sinh sau). */
api.get('/admin/cau-hinh/:loai(ky-vong-ft|nguong-thuong)', requireAuth, wrap((req) => cauHinhSvc.xemBand(principalOf(req), String(req.params.loai))));
api.put('/admin/cau-hinh/:loai(ky-vong-ft|nguong-thuong)', requireAuth, wrap((req) => cauHinhSvc.luuBand(principalOf(req), String(req.params.loai), req.body ?? {})));
api.get('/admin/don-vi', requireAuth, wrap((req) => nhatKyQuanTriSvc.donViBaoCao(principalOf(req))));
api.get('/admin/nhat-ky', requireAuth, wrap((req) => nhatKyQuanTriSvc.nhatKyQuanTri(principalOf(req), {
  muc: typeof req.query.muc === 'string' ? req.query.muc : null, nguoi: toInt(req.query.nguoi) ?? null,
  tu: typeof req.query.tu === 'string' ? req.query.tu : null, den: typeof req.query.den === 'string' ? req.query.den : null,
  tiep: toInt(req.query.tiep) ?? null, gioiHan: toInt(req.query['gioi-han']) ?? null,
})));

// ==================================================================== tài khoản (vòng 4 phase 4)

/**
 * ĐĂNG NHẬP THẬT — email + mật khẩu (mục 7.1).
 *
 * Bản demo vẫn giữ nút "Đổi tài khoản demo" ở thanh trên: đó là công cụ để owner xem nhanh
 * cùng một màn hình bằng bốn con mắt khác nhau, và bỏ nó đi thì mỗi lần đổi vai phải gõ lại
 * mật khẩu. Hai đường cùng dẫn tới một `demo_sessions`, nên không có hai cơ chế phiên.
 */
/** Đợt 15 (N361): quên mật khẩu. Mã sai / hết hạn đếm theo IP: đổi email liên tục cũng không dò được mã. */
const demSaiMa = <T>(req: Request, viec: () => T): T => {
  const ip = gioiHan.ipCua(req);
  gioiHan.chanNeuBiKhoa('thu_ma_ip', ip, gioiHan.cauThuMaIp);
  try { return viec(); } catch (e) {
    if (e instanceof HttpError && ['MA_SAI', 'MA_HET_HAN'].includes((e.details as any)?.code)) gioiHan.ghiLanThu('thu_ma_ip', ip);
    throw e;
  }
};
api.post('/auth/quen-mat-khau/ma', wrap(async (req) => {
  demXinMa(req);
  return { ok: true, ...(await accountSvc.guiMaQuenMk(String(req.body?.email ?? ''))) };
}));
api.post('/auth/quen-mat-khau/kiem', wrap((req) => {
  demSaiMa(req, () => accountSvc.kiemMaQuenMk(String(req.body?.email ?? ''), req.body?.ma));
  return { ok: true };
}));
api.post('/auth/quen-mat-khau', wrap((req, res) => {
  const email = String(req.body?.email ?? '');
  const r = demSaiMa(req, () => accountSvc.datMatKhauMoi(email, req.body?.ma, String(req.body?.password ?? '')));
  gioiHan.xoaLanThu('dang_nhap_email', accountSvc.normalizeEmail(email));
  moPhien(req, res, r.userId);
  return { ok: true, userId: r.userId, fullName: r.fullName };
}));

api.post('/auth/login', wrap((req, res) => {
  /*
   * AN-1 (PR-AN): khoá theo email VÀ theo IP, kiểm TRƯỚC khi so mật khẩu — đang khoá thì mật khẩu đúng cũng không vào.
   * Chỉ lần sai mật khẩu/email (400) mới được đếm; tài khoản chờ duyệt/bị từ chối (403) là đúng mật khẩu, không đếm.
   */
  const email = accountSvc.normalizeEmail(String(req.body?.email ?? ''));
  const ip = gioiHan.ipCua(req);
  gioiHan.chanNeuBiKhoa('dang_nhap_email', email, gioiHan.cauKhoaDangNhap);
  gioiHan.chanNeuBiKhoa('dang_nhap_ip', ip, gioiHan.cauKhoaDangNhapIp);
  let r: accountSvc.LoginResult;
  try {
    r = accountSvc.login(email, String(req.body?.password ?? ''));
  } catch (e) {
    if (e instanceof HttpError && e.status === 400) {
      gioiHan.ghiLanThu('dang_nhap_email', email);
      gioiHan.ghiLanThu('dang_nhap_ip', ip);
    }
    throw e;
  }
  gioiHan.xoaLanThu('dang_nhap_email', email);
  moPhien(req, res, r.userId);
  return { ok: true, userId: r.userId, fullName: r.fullName };
}));

const formDangKy = (b: any) => ({
  email: String(b.email ?? ''), password: String(b.password ?? ''), fullName: String(b.fullName ?? ''),
  phone: b.phone ?? null, branches: Array.isArray(b.branches) ? b.branches : [], skills: Array.isArray(b.skills) ? b.skills : [], role: b.role,
});
/** Đợt 15: xin mã (đăng ký, quên mật khẩu). Mọi lần xin đều đếm theo IP, kể cả lần hỏng — không dò được email nào có tài khoản, không gửi thư hàng loạt. */
const demXinMa = (req: Request) => {
  const ip = gioiHan.ipCua(req);
  gioiHan.chanNeuBiKhoa('gui_ma_ip', ip, gioiHan.cauGuiMaIp);
  gioiHan.ghiLanThu('gui_ma_ip', ip);
};

/** Đợt 15 (N361): đăng ký = điền form → nhận mã 6 số qua thư → đúng mã là vào luôn, không ai phải duyệt. */
api.post('/auth/register/ma', wrap(async (req) => {
  demXinMa(req);
  return { ok: true, ...(await accountSvc.guiMaDangKy(formDangKy(req.body ?? {}))) };
}));
api.post('/auth/register', wrap((req, res) => {
  /* AN-1: mọi lần gửi đăng ký đều đếm theo IP (kể cả lần hỏng) — chặn tạo hàng loạt tài khoản, và cũng là trần thử mã theo mạng của đường này. */
  const ip = gioiHan.ipCua(req);
  gioiHan.chanNeuBiKhoa('dang_ky_ip', ip, gioiHan.cauKhoaDangKy);
  gioiHan.ghiLanThu('dang_ky_ip', ip);
  const r = accountSvc.register({ ...formDangKy(req.body ?? {}), ma: req.body?.ma });
  moPhien(req, res, r.userId);
  return { ok: true, userId: r.userId, fullName: r.fullName };
}));

/** Ô chọn chi nhánh trên màn đăng ký — chưa đăng nhập nên không đi qua `requireAuth`. */
api.get('/auth/branches', wrap(() => {
  if (!isInitialised()) throw new HttpError(503, 'Chưa có dữ liệu demo trong máy.', { needsSeed: true });
  return db().prepare("SELECT code, name FROM branches WHERE status='active' ORDER BY id").all();
}));

/** Thông tin cần cho màn đăng nhập: đuôi email bắt buộc và tài khoản mặc định của bản demo. */
api.get('/auth/info', wrap(() => ({
  emailSuffix: accountSvc.EMAIL_SUFFIX,
  /* Bản chính + bản chép dữ liệu thật (K11-06): không bao giờ gửi mật khẩu mặc định ra ngoài. */
  ...(moDuongDemo(laDuLieuDemo) ? { demoAdmin: { email: accountSvc.DEFAULT_ADMIN_EMAIL, password: accountSvc.DEFAULT_ADMIN_PASSWORD } } : {}),
  /* MH1: kỹ năng phụ trách được chỉ 5 ô L · R · W1 · W2 · S. */
  skills: [...ENTRY_SKILLS],
})));

/* N369 ảnh đại diện: ai đăng nhập cũng xem; đổi / bỏ / Hoàn tác chỉ ảnh của chính mình (không nhận id từ web). */
api.get('/anh-nguoi', requireAuth, wrap(() => anhNguoiSvc.dsAnh()));
api.get('/anh-nguoi/:userId/:tep', requireAuth, wrap(async (req, res) => {
  const o = await anhNguoiSvc.docAnh(pInt(req, 'userId'), req.params.tep);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
  res.setHeader('Content-Type', o.mime);
  res.setHeader('Cache-Control', 'private, max-age=31536000, immutable');   // tên tệp ngẫu nhiên, đổi ảnh = tên mới
  res.send(o.duLieu);
  return undefined;
}));
const docAnhGui = express.raw({ type: ['image/webp', 'image/jpeg', 'image/png'], limit: anhNguoiSvc.TRAN_ANH_NGUOI });
api.put('/me/anh', requireAuth, (req, res, next) => {
  docAnhGui(req, res, (e?: unknown) => next(e ? badRequest((e as { status?: number }).status === 413 ? 'Ảnh quá lớn: tối đa 300 KB.' : 'Không đọc được tệp tải lên.') : undefined));
}, wrap((req) => {
  maybeSimulateSaveFailure();
  return anhNguoiSvc.datAnh(principalOf(req), req.body);
}));
api.delete('/me/anh', requireAuth, wrap((req) => { maybeSimulateSaveFailure(); return anhNguoiSvc.boAnh(principalOf(req)); }));
api.post('/me/anh/hoan-tac', requireAuth, wrap((req) => { maybeSimulateSaveFailure(); return anhNguoiSvc.hoanTacAnh(principalOf(req)); }));

api.get('/me/profile', requireAuth, wrap((req) => accountSvc.myProfile(principalOf(req))));
api.patch('/me/profile', requireAuth, wrap((req) => accountSvc.updateProfile(principalOf(req), req.body ?? {}, req.sessionToken)));

api.get('/admin/accounts', requireAuth, wrap((req) => accountSvc.trangTaiKhoan(principalOf(req))));
api.post('/admin/accounts', requireAuth, wrap((req) => accountSvc.createAccount(principalOf(req), req.body ?? {})));
/** Tài khoản › ⋯ › Sửa thông tin — CHỈ Quản trị hệ thống (07/10): họ tên, email đăng nhập, điện thoại, chức danh, email khác. */
api.patch('/admin/accounts/:id', requireAuth, wrap((req) => accountSvc.adminUpdateAccount(principalOf(req), pInt(req, 'id'), req.body ?? {})));
api.post('/admin/accounts/:id/approve', requireAuth, wrap((req) => accountSvc.approve(
  principalOf(req), Number(req.params.id), req.body ?? {},
)));
api.post('/admin/accounts/:id/decline', requireAuth, wrap((req) => accountSvc.decline(
  principalOf(req), Number(req.params.id), String(req.body?.reason ?? ''),
)));
api.put('/admin/accounts/:id/roles', requireAuth, wrap((req) => accountSvc.setRoles(
  principalOf(req), Number(req.params.id), Array.isArray(req.body?.roles) ? req.body.roles : [], xoaTaiKhoanSvc.docChonNghi(req.body),
)));
api.post('/admin/accounts/:id/roles/hoan-tac', requireAuth, wrap((req) => accountSvc.hoanTacDoiVai(principalOf(req), Number(req.params.id), req.body?.nhatKyId)));   // E-4
api.put('/admin/accounts/:id/skills', requireAuth, wrap((req) => accountSvc.setUserSkills(
  principalOf(req), Number(req.params.id), Array.isArray(req.body?.skills) ? req.body.skills.map(String) : [],
)));
api.put('/admin/accounts/:id/permissions', requireAuth, wrap((req) => accountSvc.setUserPermissions(
  principalOf(req), Number(req.params.id), Array.isArray(req.body?.items) ? req.body.items : [], req.body?.lyDo ?? null,
)));
api.post('/admin/accounts/:id/password', requireAuth, wrap((req) => accountSvc.resetPassword(
  principalOf(req), Number(req.params.id), String(req.body?.password ?? ''), req.sessionToken,
)));
/** Tài khoản › ⋯ › Xoá tài khoản — CHỈ Quản trị hệ thống (PR-XOA): xoá hẳn nếu chưa có dấu vết, xoá mềm nếu có. */
api.post('/admin/accounts/:id/xoa', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return xoaTaiKhoanSvc.xoaTaiKhoan(principalOf(req), pInt(req, 'id'), xoaTaiKhoanSvc.docChonNghi(req.body));
}));
/** Đợt 77e (N585 ý 10): hộp chuyển HV, lớp, việc của một người: ai nhận được, việc nào theo HV, lớp nào; đọc một lần lúc mở, chỉ đọc. */
api.post('/chuyen-nguoi/:id/xem', requireAuth, wrap((req) => chiaNghiSvc.xemChuyen(principalOf(req), pInt(req, 'id'), req.body ?? {})));
api.post('/chuyen-nguoi/:id/doi-tvv', requireAuth, wrapViec((req) => {
  maybeSimulateSaveFailure();
  return chiaNghiSvc.doiTvv(principalOf(req), pInt(req, 'id'), req.body);
}));
api.post('/chuyen-nguoi/:id/thay-gv', requireAuth, wrapViec((req) => {
  maybeSimulateSaveFailure();
  return chiaNghiSvc.thayGv(principalOf(req), pInt(req, 'id'), req.body);
}));
api.post('/chuyen-nguoi/:id/hoan-tac', requireAuth, wrap((req) => chiaNghiSvc.hoanTacThay(principalOf(req), pInt(req, 'id'), req.body?.nhatKyId)));
/** RKC-6 (PTA 8): Tài khoản › Đã xoá › Khôi phục — CHỈ Quản trị hệ thống. */
api.post('/admin/accounts/:id/khoi-phuc', requireAuth, wrap((req) => {
  maybeSimulateSaveFailure();
  return xoaTaiKhoanSvc.khoiPhucTaiKhoan(principalOf(req), pInt(req, 'id'));
}));

/** Lộ trình và loại lớp — nay là dữ liệu, Quản trị hệ thống sửa được (mục 7.3). */
/* PR-Dọn (quét #10): danh mục cần đăng nhập; số "đang dùng" (lộ quy mô) chỉ ở bản Quản trị. */
api.get('/ref/routes', requireAuth, wrap(() => sysconfigSvc.listRoutes()));
api.get('/admin/routes', requireAuth, wrap((req) => {
  /* QTV2-CAU-HINH: Quản lý xem (chỉ đọc) — sửa vẫn `ADMIN_CONFIG` trong `saveRoute`. */
  if (!bangQuyDoiSvc.xemDuocBangQuyDoi(principalOf(req))) throw forbidden('Chỉ Quản trị hệ thống và Head xem được danh mục lộ trình đầy đủ.');
  return sysconfigSvc.listRoutes(true, can(principalOf(req), PERMISSIONS.ADMIN_CONFIG, { anyScope: true }));
}));
api.put('/admin/routes', requireAuth, wrap((req) => sysconfigSvc.saveRoute(principalOf(req), req.body ?? {})));
api.get('/admin/programmes', requireAuth, wrap((req) => sysconfigSvc.listProgrammes(principalOf(req))));
api.put('/admin/programmes', requireAuth, wrap((req) => sysconfigSvc.saveProgramme(principalOf(req), req.body ?? {})));
/** Đợt 80b câu 9: trước khi lưu Đạt từ, số HV SOS sẽ thêm / bớt (`?code=&nguongDat=&apCho=`). */
api.get('/admin/programmes/xem-truoc-nguong', requireAuth, wrap((req) => sysconfigSvc.xemTruocNguong(principalOf(req), req.query)));
/** Đợt 50b-2: Hoàn tác một lần sửa chương trình (`dao` của PUT): người vừa lưu, trong HOAN_TAC_PHUT phút. */
api.post('/admin/programmes/hoan-tac', requireAuth, wrap((req) => apChuongTrinhSvc.hoanTacChuongTrinh(principalOf(req), req.body?.dao)));
/* CHI-NHANH-LIEN-HE (chủ SP 07/11): Quản trị › Chi nhánh — tên hiển thị, địa chỉ, SĐT (đầu tệp Báo cáo PH). */
api.get('/admin/chi-nhanh', requireAuth, wrap((req) => sysconfigSvc.listChiNhanh(principalOf(req))));
api.put('/admin/chi-nhanh/:id', requireAuth, wrap((req) => sysconfigSvc.luuChiNhanh(principalOf(req), toInt(req.params.id) ?? 0, req.body ?? {})));
/* BAND-QUY-DOI: bảng quy đổi số câu → band. `/ref` = bảng đang dùng (hộp nhập điểm xem trước band); `/admin` = phiên bản (QT sửa, QL xem). */
api.get('/ref/bang-quy-doi', requireAuth, wrap(() => bangQuyDoiSvc.bangHienHanh()));
api.get('/admin/mo-sua-lich-test', requireAuth, wrap((req) => moSuaLichTestSvc.xemMoSua(principalOf(req))));
api.put('/admin/mo-sua-lich-test', requireAuth, wrap((req) => moSuaLichTestSvc.datMoSua(principalOf(req), req.body?.bat)));
api.get('/admin/bang-quy-doi', requireAuth, wrap((req) => bangQuyDoiSvc.xemBangQuyDoi(principalOf(req))));
api.put('/admin/bang-quy-doi', requireAuth, wrap((req) => bangQuyDoiSvc.luuBangQuyDoi(principalOf(req), req.body ?? {})));
/* CAU-HINH-CASE-SOS: nhóm nguyên nhân / PA / mốc SOS — QT sửa, QL xem; mỗi lần lưu một phiên bản (`tuPhienBan` chặn ghi đè). */
api.get('/admin/cau-hinh-case-sos', requireAuth, wrap((req) => cauHinhCaseSosSvc.xemCauHinh(principalOf(req))));
api.put('/admin/cau-hinh-case-sos/:loai', requireAuth, wrap((req) => cauHinhCaseSosSvc.luuCauHinh(principalOf(req), req.params.loai, req.body ?? {})));
