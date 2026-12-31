/**
 * Hướng dẫn TƯ VẤN VIÊN — HD-V2 (c), HD-V3-C (13/11). Đặc tả `docs/superpowers/specs/2026-11-05-huong-dan-v2/de-xuat.md`; mockup `thiet-ke/v14/huong-dan.html`.
 * Đối chiếu từng việc / màn / panel với mã main ở `docs/superpowers/specs/2026-11-13-huong-dan-v3/doi-chieu-tvv-cx.md` (SAI / CŨ / THIẾU → sửa ở đây).
 * Sự thật mã (kiểm 13/11): TVV có Công việc CHỈ việc của mình — một tab, bốn nhóm (Trao đổi với PH · Sau thi · Chốt ngày thi · Bổ sung hồ sơ); Test: CHỈ XEM Lịch Test tuần (22/11);
 * Case, điểm, Ý thức, Phối hợp SOS chỉ xem (ngoại lệ: ghi kết quả Trao đổi với PH); sửa thông tin / Target / Tạm dừng / thi thật / Lộ trình đang học / Môn học;
 * ở Hồ sơ HV các việc là NÚT trên đầu hồ sơ (không phải ⋯ — `vaiXemHocVien`). `lam` là MỘT nguồn (xem `ql.ts`). CX dùng lại phần lớn tệp này
 * (`cx.ts`, N52: CX làm thay phía TVV, không có việc của mình).
 */
import { HD_GV } from './gv.ts';
import { GIAO_VIEC, MUC_LOC_CV, VIEC_DUOC_GIAO, XEM_CHUONG } from './chung.ts';
import type { HuongDan, ManHd, MucHd, TinhHuongHd, TuHd, ViecHd, ViecVaiKhac } from './kieu.ts';

const CV = '/cong-viec';
const HV = '/hoc-vien';

export const mucGv = (man: string, id: string): MucHd => HD_GV.man.find((m) => m.id === man)!.muc.find((m) => m.id === id)!;
const KHONG_GV = { ten: 'Nhập điểm, ghi Case, PA', cua: 'việc của GV' } as const;
const KHONG_QL = { ten: 'Duyệt yêu cầu', cua: 'việc của Head' } as const;   // N286: TVV chuyển lớp được (CX từ N52)
const KHONG_VI_PHAM = { ten: 'Ghi vi phạm, xác nhận xử lý', cua: 'việc của GVCN' } as const;

/** Việc dùng chung TVV / CX (CX lấy lại, đổi chỗ khác nhau) — mỗi việc một lối chính. */
export const VIEC_TVV: ViecHd[] = [
  /* ---------------------------------------------------------------- Học viên và lớp */
  {
    id: 'xem-viec', ten: 'Xem việc của bạn', nhom: 'khac',
    loiChinh: { man: 'cong-viec', chu: 'Công việc', duong: CV, chi: { hd: 'nav-cong-viec', chu: 'Bấm <b>Công việc</b> — mọi việc của bạn ở đây.' } },
    buoc: ['Mở <b>Công việc</b>, cột trái: <b>Học thuật</b> · <b>Ý thức & PH</b> · <b>Hồ sơ & lộ trình</b> · <b>Vận hành</b>.',
      'Bấm dòng HV: panel mở bên phải, xong không rời trang.',
      '<b>Trạng thái</b> xem cả việc đã xong; xong hơn 30 ngày ở <b>Lưu trữ ›</b>.'],
    tuKhac: ['việc', 'todo', 'tasks'],
  },
  {
    id: 'xem-thi-thang', ten: 'Xem HV thi tháng này', nhom: 'hv',
    loiChinh: { man: 'cong-viec', chu: 'Công việc', duong: CV },
    loiTat: ['hoc-vien'], cung: 'mở cùng danh sách.',
    buoc: ['Mở <b>Danh sách học sinh</b>, tab <b>Lịch thi</b>: HV xếp theo tháng thi, HV chưa chốt ngày ở đầu.',
      'Ở <b>Công việc</b>, khung <b>HV của tôi</b> bên phải ghi trạng thái, ngày thi từng HV.'],
    tuKhac: ['sắp thi', 'ngày thi', 'exam month', 'thi', 'chờ kết quả'],
  },
  {
    /* HD3-3: một thẻ cho dòng "Trao đổi với PH" (vi phạm · báo lại sau thu hồi · tình hình học tập — cùng panel, nút, hạn). Sửa câu cũ "có việc ngay kể cả khi Chờ QL
       duyệt": chỉ Nâng 1 bậc có việc ngay, cách khác khi QL duyệt / máy chốt (`xuLy.ts:206, 1086`). */
    id: 'bao-ph', ten: 'Trao đổi với PH', nhom: 'hv', tab: 'bao-ph', viecWeb: ['bao_ph_yt'],
    tep: ['web/src/modules/congViec/PanelBaoPhTvv.tsx', 'web/src/modules/congViec/KhoiGiaoViec.tsx', 'web/src/ui/DongHan.tsx', 'server/src/worklist/mywork.ts', 'server/src/yThuc/baoPhTvv.ts'],
    loiChinh: { man: 'cong-viec', chu: 'Công việc › Ý thức & PH › Trao đổi với PH', duong: CV, chi: { hd: ['p-bao-ph-kq', 'cv-dong'], duong: CV, chu: 'Bấm dòng <b>Trao đổi với PH</b>: ghi kết quả gọi, bấm dấu tròn <b>Chưa hoàn thành</b> trong panel.' } },
    loiTat: ['p-bao-ph'], cung: 'mở cùng panel.',
    khiCo: 'Vi phạm, thu hồi, GV báo tình hình, hoặc kết quả Progress / Final lớp thường.',
    buoc: ['Gọi PH, ghi <b>Kết quả / ghi chú</b> (PH nói gì, hẹn gì).', 'Bấm dấu tròn <b>Chưa hoàn thành</b>.'],
    xong: 'Việc xong · Hoàn tác trên dải báo.',
    han: '{hang:cn_4}; vi phạm {han:bao_ph_vi_pham}; đổi thì bấm ô <b>Hạn</b>.',
    sai: 'Bấm nhầm: <b>Hoàn tác</b>; bỏ nhầm: <b>Khôi phục</b>.',
    khongDuoc: ['HV chưa có TVV: Lead TVV giữ, không có thì Head.'],
    sau: 'GVCN hoặc người báo tình hình nhận tin.',
    tuKhac: ['báo phụ huynh', 'phụ huynh', 'gọi', 'vi phạm', 'ý thức', 'tình hình', 'parent', 'call', 'thu hồi', 'progress', 'final', 'kết quả test'],
  },
  {
    id: 'bao-ph-meeting', ten: 'Trao đổi với PH · Kết quả meeting', nhom: 'hv', tab: 'bao-ph', viecWeb: ['phoi_hop_tvv'],
    tep: ['web/src/modules/yThuc/BangPhoiHop.tsx', 'web/src/modules/congViec/KhoiGiaoViec.tsx', 'server/src/worklist/mywork.ts', 'server/src/yThuc/baoPhTvv.ts'],
    loiChinh: { man: 'cong-viec', chu: 'Công việc › Ý thức & PH › Trao đổi với PH', duong: CV, chi: { hd: 'cv-dong', duong: CV, chu: 'Bấm dòng <b>Trao đổi với PH · Kết quả meeting</b>.' } },
    loiTat: ['p-phoi-hop'], cung: 'mở cùng bảng.',
    khiCo: 'HV lên SOS sau lượt Mock: việc đến khi GVCN mở tuyến, cùng lúc với việc của người khác.',
    buoc: ['Bấm dòng: panel mở bên phải.', 'Gọi PH, gõ <b>Kết quả / ghi chú</b>.', 'Bấm dấu tròn <b>Chưa hoàn thành</b>.'],
    xong: 'Dấu tròn ghi <b>Hoàn thành</b>.',
    han: '{hang:cn_4}, tính từ lúc GVCN mở tuyến.',
    sai: 'Bấm lại dấu tròn để mở việc, sửa rồi bấm xong.',
    khongDuoc: ['HV chưa có TVV: Lead TVV báo, không có thì Head gán TVV.'],
    sau: 'Kết quả hiện ở Phối hợp SOS, GV đọc được.',
    tuKhac: ['meeting', 'gđcn', 'cx', 'họp', 'sos 3', 'phối hợp sos', 'báo phụ huynh'],
  },
  {
    /* GV-1 (N58, B2): hai phần Meeting CX / GĐCN — BPXL xếp lịch, GĐCN/CX ghi kết quả họp; TVV xếp khi chi nhánh chưa có BPXL, nhập hộ CX. */
    id: 'meeting-phan', ten: 'Xếp lịch meeting, Kết quả meeting', nhom: 'hv', tab: 'case-hoc-thuat', viecWeb: ['meeting_xep_lich', 'meeting_ket_qua'],
    loiChinh: { man: 'cong-viec', chu: 'Công việc › Học thuật › Phối hợp SOS', duong: CV },
    loiTat: ['p-phoi-hop'], cung: 'mở cùng bảng.',
    khiCo: 'HV lên SOS sau lượt Mock: việc đến khi GVCN mở tuyến, cùng lúc với việc của người khác.',
    buoc: ['<b>Xếp lịch meeting</b>: hẹn xong thì bấm dấu tròn <b>Chưa hoàn thành</b>.', '<b>Kết quả meeting</b>: ghi kết quả rồi bấm dấu tròn; TVV cũng ghi hộ được.', 'Meeting vi phạm: ở <b>Ý thức & PH › Vi phạm</b>.'],
    xong: 'Phần đó Hoàn thành; ba phần không chờ nhau.',
    sai: 'Bấm <b>Hoàn tác</b> hoặc sửa rồi lưu lại.',
    khongDuoc: ['Chi nhánh chưa có CVXL: TVV của HV xếp lịch; chưa có GĐCN / CX: Head ghi kết quả.'],
    tuKhac: ['meeting', 'xếp lịch họp', 'kết quả meeting', 'kết quả họp', 'bpxl', 'cx', 'gđcn', 'họp'],
  },
  {
    id: 'han-bao-ph', ten: 'Sửa hạn, bỏ việc Trao đổi với PH', nhom: 'hv',
    loiChinh: { man: 'cong-viec', chu: 'Công việc › Ý thức & PH › Trao đổi với PH', duong: CV },
    loiTat: ['p-bao-ph'], cung: 'mở cùng panel.',
    buoc: ['Trong panel, bấm ô <b>Hạn</b>, chọn ngày: lưu ngay, không xin duyệt; <b>Về mặc định</b> trả hạn cũ.',
      'Không cần báo nữa: <b>⋯ › Bỏ việc…</b> (việc theo quy chế: <b>Đề nghị bỏ…</b>, Head duyệt), ghi lý do; <b>Hoàn tác</b> hoặc <b>Khôi phục</b> được.'],
    tuKhac: ['hạn', 'gia hạn', 'bỏ việc', 'deadline', 'extend'],
  },
  {
    /* A3-14 (N61): TVV / CX / Head trả lại; GV nhận việc "Vi phạm bị trả lại". */
    id: 'tra-lai-vi-pham', ten: 'Trả lại vi phạm', nhom: 'hv', tab: 'bao-ph',
    loiChinh: { man: 'cong-viec', chu: 'Công việc › Ý thức & PH › Trao đổi với PH', duong: CV },
    khiCo: 'Vi phạm GVCN ghi chưa đúng, HV chưa thể báo PH.',
    buoc: ['Panel Trao đổi với PH về vi phạm: bấm <b>Trả lại</b> ở vi phạm đó, gõ <b>Lý do trả lại</b>.',
      'Lấy lại: <b>Rút</b>; bấm nhầm: <b>Hoàn tác</b>.'],
    xong: 'GV nhận việc Sửa vi phạm; hạn Trao đổi với PH tạm dừng.',
    khongDuoc: ['Trao đổi với PH đã xong thì không trả lại.'],
    tuKhac: ['trả lại', 'vi phạm', 'rút', 'return', 'violation', 'withdraw'],
  },
  {
    id: 'doi-nguoi-han', ten: 'Đổi người, hạn, theo dõi', nhom: 'hv',
    loiChinh: { man: 'cong-viec', chu: 'Công việc', duong: CV },
    cung: 'mở cùng panel.',
    khiCo: 'Việc Trao đổi với PH, Meeting, Hỏi tình hình cần người khác làm, hoặc đổi hạn.',
    buoc: ['Đầu panel việc, bấm ô <b>Phụ trách</b>, chọn người → <b>Giao</b>; <b>Về mặc định</b> trả lại người theo luật.',
      'Bấm ô <b>Hạn</b> đặt hạn mới; <b>Thêm người theo dõi</b>, ✕ bỏ người.'],
    xong: 'Người nhận làm đúng việc đó; mọi thay đổi có Lịch sử.',
    sai: 'Bấm <b>Hoàn tác</b> ngay; hoặc <b>Về mặc định</b>.',
    khongDuoc: ['Không bắt lý do; người theo dõi chỉ xem.'],
    tuKhac: ['giao việc', 'đổi người', 'phụ trách', 'hạn', 'theo dõi', 'assign', 'owner', 'follower'],
  },
  {
    id: 'dang-theo-doi', ten: 'Xem việc đang theo dõi', nhom: 'khac', tab: 'theo-doi',
    loiChinh: { man: 'cong-viec', chu: 'Công việc', duong: CV },
    buoc: ['<b>Công việc</b>, cột trái, mục <b>Đang theo dõi</b>: việc người khác làm cho HV của bạn, việc bạn được thêm vào <b>Theo dõi</b>; chỉ xem.',
      'Chuông, tab <b>Đang theo dõi</b>: tin khi việc xong, dừng, quá hạn.'],
    tuKhac: ['theo dõi', 'follow', 'followed', 'watching'],
  },
  {
    id: 'bo-sung', ten: 'Bổ sung hồ sơ thiếu', nhom: 'hv', tab: 'bo-sung', viecWeb: ['bo_sung_ho_so'],
    loiChinh: { man: 'cong-viec', chu: 'Công việc › Hồ sơ & lộ trình › Bổ sung hồ sơ', duong: CV },
    loiTat: ['hoc-vien', 'p-sua-thong-tin'], cung: 'mở cùng chỗ.',
    khiCo: 'HV của TVV thiếu Ngày sinh, Email, Tuần bắt đầu LT hoặc Target (FT).',
    buoc: ['Bấm <b>Bổ sung</b> ở dòng: mở lần lượt từng HV.', 'Điền ô thiếu; đổi Target ghi lý do nếu cần.', 'Bấm <b>Lưu</b>; việc nhiều HV: <b>Lưu · HV tiếp ›</b> hoặc <b>Bỏ qua ›</b>.'],
    xong: 'Mọi HV đủ bốn thông tin.',
    sai: 'Bấm <b>Hoàn tác</b> sau khi lưu; về sau sửa lại, xem <b>Lịch sử</b>.',
    khongDuoc: ['HV chưa có TVV: Lead TVV làm, không có thì Head.'],
    sau: 'Có Target thì hệ thống tính được kỳ vọng MT của HV.',
    tuKhac: ['thiếu', 'hồ sơ', 'missing', 'profile'],
  },
  {
    id: 'sua-hv', ten: 'Sửa thông tin, đổi Target', nhom: 'hv',
    loiChinh: { man: 'ho-so-hv', chu: 'Hồ sơ HV › ⋯ › Sửa thông tin' },
    loiTat: ['hoc-vien', 'ho-so-lop', 'luu-tru', 'p-sua-thong-tin', 'p-sua-ca-lop'], tatThem: ['⋯ dòng HV'], cung: 'mở cùng chỗ.',
    buoc: ['Ở hồ sơ HV, bấm <b>⋯ › Sửa thông tin</b> (liên hệ, Dự kiến thi, Target, ghi chú).', 'Đổi Target: ghi <b>Lý do đổi Target</b> nếu cần.',
      'Cả lớp: hồ sơ lớp › ⋯ <b>Thao tác khác</b> › <b>Sửa thông tin học viên</b>.'],
    tuKhac: ['target', 'liên hệ', 'họ tên', 'dự kiến thi', 'edit student', 'ghi chú'],
  },
  {
    id: 'tam-dung', ten: 'Tạm dừng / Kết thúc học', nhom: 'hv',
    loiChinh: { man: 'ho-so-hv', chu: 'Hồ sơ HV › ⋯ › Tạm dừng / Kết thúc học' },
    loiTat: ['hoc-vien', 'luu-tru'], tatThem: ['⋯ dòng HV'], cung: 'mở cùng hộp.',
    buoc: ['Ở hồ sơ HV, bấm <b>⋯ › Tạm dừng / Kết thúc học</b>.', 'Ô <b>Có thể quay lại học</b> bật là Tạm dừng, tắt là Kết thúc học; ghi <b>Lý do</b>, <b>Từ ngày</b>.',
      'HV về học, kể cả đã Kết thúc học: bấm <b>Quay lại học</b> ở hồ sơ HV hoặc trang Lưu trữ.'],
    tuKhac: ['nghỉ học', 'thôi học', 'dừng', 'pause', 'stop', 'quit', 'quay lại học'],
  },
  {
    id: 'xem-case', ten: 'Xem Case của HV', nhom: 'case',
    loiChinh: { man: 'ho-so-hv', chu: 'Hồ sơ HV › Case & phương án' },
    loiTat: ['hoc-vien', 'p-case'], cung: 'mở cùng Case.',
    buoc: ['Mở hồ sơ HV, tab <b>Học thuật</b>, bấm ô kỹ năng.', 'Khối <b>Case & phương án</b>: bấm Case để xem — chỉ xem, GV và Head ghi.'],
    tuKhac: ['Case', 'phương án', 'sos', 'phụ huynh', 'gọi'],
  },
  {
    id: 'lich-su', ten: 'Xem Lịch sử', nhom: 'hv',
    loiChinh: { man: 'ho-so-hv', chu: 'Hồ sơ HV › Lịch sử' },
    loiTat: ['ho-so-lop'], cung: 'mở cùng chỗ.',
    buoc: ['Ở hồ sơ HV hoặc hồ sơ lớp, bấm <b>Lịch sử</b>: ai sửa gì, lúc nào, nguồn, lý do.', 'Lọc ở ô <b>Lọc lịch sử</b>; <b>Xem thêm</b> để đọc bản cũ hơn.'],
    tuKhac: ['nhật ký', 'ai sửa', 'history', 'audit', 'log'],
  },
  {
    id: 'loc-hv', ten: 'Lọc nhóm HV cần theo dõi', nhom: 'hv',
    loiChinh: { man: 'hoc-vien', chu: 'Danh sách học sinh › lọc', duong: HV, chi: { hd: 'hvl-goc', duong: HV, chu: 'Góc nhìn và lọc phụ ở hàng này.' } },
    buoc: ['Ô cạnh tên trang: <b>HV của tôi</b> (mặc định, khi bạn có HV được gán) hoặc mọi HV của một chi nhánh; đoạn <b>Tất cả</b> · <b>Đang SOS</b> · <b>Lịch thi</b>.',
      'Tích ô ở cột <b>Lọc</b>: SOS, <b>Có việc</b>, <b>Quá hạn</b>, <b>Thi tháng này</b>, <b>Tạm dừng</b>, <b>Sắp thi</b>, <b>Thiếu thông tin</b>, <b>Chờ bước tiếp</b>.',
      'Bấm <b>tên</b> HV mở hồ sơ; <b>⋯</b> cuối dòng: <b>Hỏi tình hình học tập</b>, <b>Sửa thông tin</b>, <b>Kết quả thi thật</b>…'],
    tuKhac: ['quá hạn', 'sos', 'hv của tôi', 'filter', 'chi nhánh'],
  },
  {
    id: 'them-hv', ten: 'Thêm lớp, thêm học viên', nhom: 'hv',
    loiChinh: { man: 'hoc-vien', chu: 'Danh sách học sinh › + Thêm học viên', duong: HV },
    loiTat: ['p-them-hv'], cung: 'mở cùng panel.',
    buoc: ['Mở <b>Danh sách học sinh</b> › <b>+ Thêm học viên</b>: gõ từng HV, hoặc dán bảng từ Excel, chọn cột rồi bấm <b>Dán</b>.',
      'Lớp mới: nút <b>+ Lớp</b>. Ở một lớp: <b>⋯</b> › <b>+ Học viên</b> (lớp điền sẵn).', 'Bảng <b>Sửa thông tin học viên</b> của lớp cũng dán Excel được. Phân công giáo viên do Head làm.'],
    tuKhac: ['lớp mới', 'dán excel', 'import', 'new student', 'new class', 'thêm HV'],
  },
  {
    id: 'tim-kiem', ten: 'Tìm HV, lớp', nhom: 'khac',
    loiChinh: { chu: 'Ô tìm trên thanh trên', chi: { hd: 'tim-hv', chu: 'Gõ tên, email HV hoặc mã lớp.' } },
    buoc: ['Bấm <b>/</b> hoặc <b>Ctrl K</b> (hoặc ô tìm trên thanh trên), gõ ít nhất 2 chữ.', 'Kết quả chia <b>Học viên · Lớp</b>, chỉ người bạn được xem; ↑ ↓ Enter để mở. Gõ "ft101" ra lớp MB FT 101.',
      'Không thấy HV: <b>Tìm trong HV lưu trữ ›</b> mở trang Lưu trữ.'],
    tuKhac: ['tìm', 'search', 'find', 'ft101'],
  },
  {
    id: 'luu-tru', ten: 'Xem học viên, lớp đã lưu trữ', nhom: 'hv',
    loiChinh: { man: 'luu-tru', chu: 'Ô tìm › Tìm trong HV lưu trữ', duong: '/hoc-vien/luu-tru' },
    buoc: ['Ở ô tìm trên thanh trên, gõ tên HV rồi bấm <b>Tìm trong HV lưu trữ ›</b>.', 'Tab <b>Lớp đã kết thúc</b> · <b>Học viên đã lưu trữ</b>; bấm tên HV mở hồ sơ.',
      'HV Tạm dừng hay Kết thúc học: bấm <b>Quay lại học</b> (hoặc <b>Chọn nhiều học viên</b>).'],
    tuKhac: ['lưu trữ', 'đã nghỉ', 'archive', 'lớp cũ'],
  },
  {
    id: 'xuat-ds', ten: 'Xuất Excel danh sách học viên', nhom: 'khac',
    loiChinh: { man: 'hoc-vien', chu: 'Danh sách học sinh › Xuất Excel', duong: HV, chi: { hd: 'hvl-xuat', duong: HV, chu: 'Nút <b>Xuất Excel</b> ở đầu trang.' } },
    loiTat: ['p-xuat-ds'], cung: 'mở cùng ngăn.',
    buoc: ['Mở <b>Danh sách học sinh</b>, đặt bộ lọc, bấm <b>Xuất Excel</b>.', 'Khối <b>Mẫu</b>: <b>Danh sách</b> hoặc <b>Báo cáo PH</b> (chọn <b>Tháng</b>); bấm nút xuất.'],
    tuKhac: ['excel', 'xuất', 'export', 'báo cáo ph', 'danh sách'],
  },
  {
    id: 'phan-tich', ten: 'Xem thống kê theo kỳ', nhom: 'khac',
    loiChinh: { man: 'phan-tich', chu: 'Phân tích', duong: '/phan-tich', chi: { hd: 'pt-goc', duong: '/phan-tich', chu: 'Chọn tab ở hàng này.' } },
    buoc: ['Mở <b>Phân tích</b>; tab <b>Chi nhánh</b> · <b>Thi thật</b> · <b>SOS</b> (lớp thường: <b>Test</b>).',
      'Kỳ: <b>Toàn bộ</b> hoặc <b>Chọn khoảng tuần</b> (hai ô tuần); Chi nhánh, Thi thật mặc định một tháng; SOS 3 tháng; tab khác 2 tuần.',
      'Bấm số mở danh sách tại trang; <b>Xuất Excel</b> ở hàng lọc.'],
    tuKhac: ['thống kê', 'báo cáo', 'analytics', 'report', 'excel'],
  },
];

/** Việc chỉ của TVV: nằm ở Công việc (CX không có Công việc) hoặc quyền riêng của TVV. */
const VIEC_RIENG_TVV: ViecHd[] = [
  {
    /* N286 (chủ SP 19/12): TVV chuyển lớp được cho HV đang học lớp thuộc chi nhánh của mình. */
    id: 'chuyen-lop', ten: 'Chuyển lớp một HV', nhom: 'hv',
    loiChinh: { man: 'ho-so-hv', chu: 'Hồ sơ HV › ⋯ › Chuyển lớp…' },
    loiTat: ['ho-so-lop', 'p-chuyen-lop'], tatThem: ['⋯ dòng HV'], cung: 'mở cùng chỗ.',
    khiCo: 'PH muốn HV sang lớp khác: bạn tự chuyển, không cần nhờ Head.',
    buoc: ['Ở hồ sơ HV, bấm <b>⋯ › Chuyển lớp…</b>', 'Chọn <b>Lớp chuyển đến</b>, <b>Tuần bắt đầu</b>, ghi <b>Lý do</b>.',
      '<b>Chuyển ngay</b> (hôm nay, có Hoàn tác) hoặc lưu quyết định cho tuần khác; quyết định lộ trình Head đã chốt: nhờ Head sửa.'],
    tuKhac: ['đổi lớp', 'chuyển lớp', 'sang lớp', 'ph muốn chuyển lớp', 'phụ huynh xin chuyển', 'change class', 'transfer'],
  },
  {
    /* N108 (chủ SP 01/12): không còn là việc ở Công việc — Lịch thi + hồ sơ HV ghi "Chưa chốt ngày thi", HV đó lên đầu (không quá hạn, không đếm). */
    id: 'chot-ngay-thi', ten: 'Chốt ngày thi', nhom: 'hv',
    tep: ['web/src/modules/students/GocLichThi.tsx', 'web/src/modules/students/HangLichThi.tsx'],
    loiChinh: { man: 'hoc-vien', chu: 'Danh sách học sinh › Lịch thi', duong: HV },
    khiCo: 'HV FT đã tới tháng Dự kiến thi mà chưa có ngày thi; không thành việc ở Công việc.',
    buoc: ['Tab <b>Lịch thi</b>: HV <b>Chưa chốt ngày thi</b> ở đầu danh sách.', 'Bấm ô lịch thi: gõ <b>dd/mm/yyyy</b> rồi <b>Chốt ngày</b>, hoặc <b>mm/yyyy</b> rồi <b>Đặt tháng</b>.'],
    xong: 'Có ngày thi, hoặc đã dời sang tháng mới.',
    sai: 'Sửa ngày ở Danh sách học sinh, góc Lịch thi.',
    khongDuoc: ['HV chưa có TVV: Lead TVV làm, không có thì Head.'],
    sau: 'Hôm sau ngày thi → việc Cập nhật kết quả thi thật.',
    tuKhac: ['ngày thi', 'lịch thi', 'dời tháng', 'exam date'],
  },
  {
    id: 'thi-that', ten: 'Cập nhật kết quả thi thật', nhom: 'hv', tab: 'sau-thi', viecWeb: ['thi_that'],
    loiChinh: { man: 'cong-viec', chu: 'Công việc › Hồ sơ & lộ trình › Thi thật', duong: CV, chi: { hd: 'cv-dong', duong: CV, chu: 'Bấm dòng <b>Cập nhật kết quả thi thật</b> ở mục <b>Thi thật</b>.' } },
    loiTat: ['ho-so-hv', 'hoc-vien', 'p-sau-thi'], tatThem: ['⋯ dòng HV'], cung: 'mở cùng chỗ.',
    khiCo: 'Hôm sau ngày thi của HV FT, khi chưa đủ kết quả.',
    han: '{hang:kq_thi_that} tính cả ngày thi.',
    buoc: ['HV không thi: tích <b>Không thi</b>, <b>Lưu</b>.', 'Có điểm: gõ L R W S, bấm <b>Lưu</b> (chọn sẵn <b>Bước tiếp</b> thì lưu cả hai).'],
    xong: 'Đủ bốn kỹ năng, hoặc đã ghi Không thi.',
    sai: 'Bấm <b>Hoàn tác</b>; về sau: hồ sơ HV, <b>⋯ › Kết quả thi thật</b>.',
    khongDuoc: ['HV chưa có TVV: Lead TVV làm, không có thì Head; TVV khác, GVCN, CX nhập được từ hồ sơ HV.'],
    sau: '<b>Bước tiếp</b> mở ngay trong panel.',
    tuKhac: ['ielts', 'điểm thi', 'kết quả thi', 'exam result', 'ket', 'pet'],
  },
  {
    id: 'buoc-tiep', ten: 'Chọn bước tiếp', nhom: 'hv', tab: 'sau-thi', viecWeb: ['buoc_tiep'],
    loiChinh: { man: 'cong-viec', chu: 'Công việc › Hồ sơ & lộ trình › Thi thật', duong: CV },
    loiTat: ['ho-so-hv', 'p-sau-thi', 'p-lo-trinh'], cung: 'mở cùng chỗ.',
    khiCo: 'HV FT có KQ thi thật, chưa chọn bước tiếp.',
    buoc: ['Chọn <b>Kết thúc</b>, <b>Học tiếp</b> hoặc <b>Lộ trình mới</b>.', 'Kết thúc mà còn có thể học lại: bật <b>Có thể quay lại học</b>.', 'Tích <b>Giao việc</b> để giao luôn việc đi kèm, rồi bấm <b>Lưu</b>.'],
    xong: 'Đã chọn bước tiếp.',
    han: '{han:buoc_tiep_sau_thi} từ ngày có kết quả; đổi thì bấm ô <b>Hạn</b>.',
    sai: 'Vừa chốt: <b>Hoàn tác</b>; về sau: hồ sơ HV, <b>Đổi</b>.',
    khongDuoc: ['HV chưa có TVV: Lead TVV, không có thì Head.'],
    sau: 'Tạm dừng, kết thúc: HV vào Lưu trữ.',
    tuKhac: ['lộ trình mới', 'học tiếp', 'thi thật', 'next step', 'sau thi', 'gia hạn'],
  },
  {
    id: 'doi-lo-trinh', ten: 'Đổi lộ trình, môn học đang học', nhom: 'hv',
    loiChinh: { man: 'ho-so-hv', chu: 'Hồ sơ HV › ⋯ › Sửa thông tin' },
    loiTat: ['hoc-vien', 'p-sua-thong-tin'], cung: 'mở cùng hộp.',
    buoc: ['Ở hồ sơ HV, bấm <b>⋯ › Sửa thông tin</b>, khối <b>Lộ trình đang học</b>: chọn LT1, LT2, LT3 hoặc RF; <b>Môn học</b>: TVV, CX, Head, GVCN đổi được.',
      'Lượt MT đã có điểm giữ nguyên lịch; lượt chưa thi xếp lại theo lộ trình mới, không về tuần đã qua.',
      'Môn, Target, điểm đầu vào giữ nguyên; xem lại ở <b>Lịch sử</b>.',
      /* N317 ⑥ */ 'Lộ trình đã kết thúc ghi nhầm: bấm lộ trình đó ở hàng lộ trình đầu hồ sơ, bấm tên ở dòng <b>Lộ trình</b>, chọn lại; chỉ đổi tên, có <b>Hoàn tác</b>.'],
    tuKhac: ['lt1', 'lt2', 'rf', 'đổi lộ trình', 'môn', 'route', 'ghi nhầm lộ trình', 'sửa lộ trình cũ', 'lộ trình đã kết thúc'],
  },
  {
    id: 'bao-cao-ph-lop', ten: 'Xem, xuất báo cáo PH của lớp', nhom: 'hv',
    loiChinh: { man: 'ho-so-lop', chu: 'Hồ sơ lớp › Báo cáo' },
    buoc: ['Mở hồ sơ lớp có mẫu (FT, FOU, BE, ELE), tab <b>Báo cáo</b> (FT: <b>Báo cáo tháng/tuần</b>); chọn đợt ở chip đầu tab.',
      'Bấm <b>Xuất</b>, chọn cả lớp hoặc HV đang mở, Excel hoặc PDF, rồi <b>Tải</b>.', 'Bạn chỉ xem và xuất; viết báo cáo là việc của giáo viên.'],
    tuKhac: ['báo cáo phụ huynh', 'pdf', 'excel', 'parent report', 'đợt'],
  },
];

/** Việc của vai khác — chỉ hiện trong kết quả tìm. */
export const VAI_KHAC_TVV: ViecVaiKhac[] = [
  { ten: 'Nhập điểm, chấm Test', cua: 'việc của GV', tuKhac: ['chấm', 'điểm', 'score', 'grade'] },
  { ten: 'Xác nhận Case, PA', cua: 'việc của GV', tuKhac: ['case', 'phương án', 'sos'] },
  { ten: 'Ghi vi phạm, xác nhận xử lý', cua: 'việc của GVCN', tuKhac: ['vi phạm', 'xử lý', 'ý thức', 'discipline'] },
  { ten: 'Phối hợp SOS (trao đổi ngắn, meeting với HV)', cua: 'việc của GVCN', tuKhac: ['phối hợp', 'meeting', 'sos 3'] },
  { ten: 'Duyệt yêu cầu', cua: 'việc của Head', tuKhac: ['duyệt', 'approve'] },
  { ten: 'Xếp, dời lịch Test', cua: 'việc của Head', tuKhac: ['dời lịch', 'lịch mt', 'reschedule'] },
  { ten: 'Xoá tài khoản', cua: 'việc của Quản trị', tuKhac: ['tài khoản', 'account'] },
];

/* ---------------------------------------------------------------- Màn dùng chung TVV / CX */

const THI_THAT_CX: MucHd = { id: 'cx-hv-thi-that', viec: 'thi-that', ten: 'Ghi kết quả thi thật', buoc: ['Đầu hồ sơ: <b>⋯ › Kết quả thi thật</b> (lộ trình FT hoặc KET / PET).', 'Gõ <b>Ngày thi</b>, điểm L R W S, bấm <b>Lưu điểm</b>; HV không thi: tích <b>Không thi</b> cạnh Ngày thi, bấm <b>Lưu</b>.', 'Có kết quả: <b>Bước tiếp</b> ngay trong cùng panel — việc của Head hoặc TVV; CX chọn thay được.'] };
const THI_THAT_TVV: MucHd = { id: 'tvv-hv-thi-that', viec: 'thi-that', ten: 'Cập nhật kết quả thi thật', buoc: ['Đầu hồ sơ: <b>⋯ › Kết quả thi thật</b> (lộ trình FT hoặc KET / PET), hoặc dòng <b>Nhập KQ</b> thi thật ở khối <b>Công việc</b>.', 'Gõ <b>Ngày thi</b>, điểm L R W S, bấm <b>Lưu điểm</b>; HV không thi: tích <b>Không thi</b> cạnh Ngày thi, bấm <b>Lưu</b>.', 'Có kết quả: <b>Bước tiếp</b> ngay trong cùng panel (Lộ trình mới · Học tiếp · Kết thúc).'] };

/** Phần CHỈ của TVV (CX không có): mảng literal được gõ theo kiểu đích — spread `cx ? [] : […]` làm chuỗi thành `string`. */
/* ponytail: hai hàm chỉ để TypeScript gõ literal theo `ManHd` / `MucHd` (spread `cx ? [] : […]` làm chuỗi thành `string`); gộp khi vai thứ ba dùng chung. */
const chiTvvMan = (cx: boolean, x: ManHd[]): ManHd[] => (cx ? [] : x);
const chiTvvMuc = (cx: boolean, x: MucHd[]): MucHd[] => (cx ? [] : x);

/** Màn chung TVV / CX: Hồ sơ HV (CX: Kết quả thi thật là lối chính, không Bước tiếp / Lộ trình), Hồ sơ lớp, Hồ sơ cá nhân, Hướng dẫn, Lưu trữ… */
export const manHoSoHv = (cx = false): ManHd => ({
  id: 'ho-so-hv', ten: 'Hồ sơ học viên', duong: [`${HV}/`],
  dangO: { cau: cx ? 'Một HV: điểm, Case, ý thức, lộ trình; sửa thông tin, Tạm dừng, ghi kết quả thi thật.' : 'Một HV: điểm, Case, ý thức, lộ trình; sửa thông tin, Tạm dừng, kết quả thi thật, bước tiếp.', truoc: { chu: 'Danh sách học sinh', duong: HV } },
  khongLam: [KHONG_GV, KHONG_QL],
  muc: [
    { id: 'tvv-hv-nut', ten: 'Nút trên đầu hồ sơ', buoc: cx
      ? ['<b>⋯</b>: <b>Sửa thông tin</b> · <b>Tạm dừng / Kết thúc học</b> · <b>Kết quả thi thật</b> · <b>Lịch sử</b>; HV đang Tạm dừng: <b>Quay lại học</b>.', 'CX sửa được việc TVV: đổi Lộ trình đang học, Môn học, chọn Bước tiếp.']
      : ['<b>⋯</b>: <b>Sửa thông tin</b> · <b>Tạm dừng / Kết thúc học</b> · <b>Kết quả thi thật</b> · <b>Lịch sử</b>; HV tạm dừng: <b>Quay lại học</b>.',
        'Khối <b>Công việc</b> đầu hồ sơ: bấm dòng mở panel ngay tại hồ sơ.',
        '<b>+ Task</b> đầu hồ sơ: <b>Hỏi tình hình học tập</b> — gửi GVCN của HV.'] },
    cx ? THI_THAT_CX : THI_THAT_TVV,
    { id: 'tvv-hv-tab', ten: 'Các tab', buoc: ['<b>Học thuật</b>: điểm, Case, PA, chỉ xem.', '<b>Hành trình</b>: các mốc theo từng MT, <b>Lớp đã học</b>; chỉ xem.',
      cx ? '<b>Ý thức - Vi phạm</b>: ghi <b>Vi phạm</b>, <b>Ghi kết quả báo PH</b> thay TVV; <b>Tình hình học tập - SOS</b>: <b>Phối hợp SOS</b> chỉ xem.'
        : '<b>Ý thức - Vi phạm</b> › <b>Đang chờ</b> › <b>TVV trao đổi với PH</b>.'] },
  ],
});

/** Hồ sơ lớp: TVV có tab Báo cáo PH + khối "Ở lớp này"; CX không. */
const manHoSoLop = (cx = false): ManHd => ({
  id: 'ho-so-lop', ten: 'Hồ sơ lớp', duong: [`${HV}/lop`],
  dangO: { cau: cx ? 'Một lớp: HV, điểm các lượt (chỉ xem); sửa thông tin cả lớp.' : 'Một lớp: HV, điểm các lượt (chỉ xem); sửa thông tin cả lớp; báo cáo PH.', truoc: { chu: 'Danh sách học sinh', duong: HV } },
  khongLam: [KHONG_GV, KHONG_QL],
  muc: [
    { id: 'tvv-lop-sua', viec: 'sua-hv', ten: 'Sửa thông tin cả lớp', buoc: ['⋯ <b>Thao tác khác</b> › <b>Sửa thông tin học viên</b>: bảng cả lớp, sửa nhiều HV một lần.',
      'Cột Target: đổi nhiều HV, một <b>Lý do đổi Target</b> chung.'] },
    { id: 'tvv-lop-tab', ten: 'Các tab của lớp', buoc: cx
      ? ['Tab <b>Học viên</b> · <b>Ý thức - Vi phạm</b> · <b>Tình hình học tập - SOS</b> · <b>Phân tích lớp</b> · <b>Báo cáo</b>; phần còn lại chỉ xem.']
      : ['Tab <b>Học viên</b> · <b>Ý thức - Vi phạm</b> · <b>Tình hình học tập - SOS</b> · <b>Phân tích lớp</b> · <b>Báo cáo</b> (chỉ lớp có mẫu); <b>Tổng hợp</b> · <b>Kết quả đầu ra</b> · <b>Thông tin lớp</b> chỉ xem.',
        'Tab <b>Học viên</b>: khối <b>Ở lớp này · học viên của tôi</b>; đầu trang ghi <b>TVV</b> của lớp.'] },
    ...chiTvvMuc(cx, [{ id: 'tvv-lop-bcph', ten: 'Báo cáo PH của lớp', buoc: ['Mở tab <b>Báo cáo</b> (FT: <b>Báo cáo tháng/tuần</b>), chọn đợt ở chip đầu tab.', '<b>Xuất</b>: cả lớp hoặc HV đang mở, Excel hoặc PDF.'] }]),
  ],
});

const MAN_LUU_TRU: ManHd = {
  id: 'luu-tru', ten: 'Lưu trữ', duong: ['/hoc-vien/luu-tru'],
  dangO: { cau: 'Lớp đã kết thúc và HV đã Tạm dừng / Kết thúc học — để xem lại, sửa thông tin, cho HV quay lại học.', truoc: { chu: 'Danh sách học sinh', duong: HV } },
  khongLam: [{ ten: 'Mở lại lớp, khôi phục thứ đã xoá', cua: 'việc của Head' }],
  muc: [{ id: 'lt-xem', ten: 'Xem HV, lớp đã lưu trữ', buoc: ['Tab <b>Lớp đã kết thúc</b> (nút <b>Tổng kết</b>) · <b>Học viên đã lưu trữ</b> (<b>Sửa thông tin</b> · <b>Quay lại học</b> · <b>Tổng kết</b>).',
    'HV Tạm dừng hay Kết thúc học: bấm <b>Quay lại học</b> (hoặc <b>Chọn nhiều học viên</b>).', 'Kết quả thi thật nhập ở hồ sơ HV, kể cả khi đã lưu trữ.'] }, { id: 'tvv-lt-viec', ten: 'Việc đã xong hơn 30 ngày', buoc: ['Tab <b>Công việc</b>: theo nhóm việc · đợt MT · HV · lớp · tháng.', '<b>Tìm trong Lưu trữ…</b> · <b>Ngày hoàn thành</b> · bấm dòng mở việc.'] }],
};

const MAN_LUOT_TEST: ManHd = {
  id: 'luot-test', ten: 'Hồ sơ lượt Test', duong: ['/mock-test', '/luot-test'],
  dangO: { cau: 'Điểm một lượt Test của một HV — chỉ xem.', truoc: { chu: 'Danh sách học sinh', duong: HV } },
  khongLam: [{ ten: 'Nhập điểm, dời lịch Test', cua: 'việc của GV' }, { ten: 'Xếp, dời lịch Test', cua: 'việc của Head' }],
  muc: [{ id: 'lt-diem', ten: 'Đọc điểm lượt Test', buoc: ['Điểm từng kỹ năng, nhận xét, Case của lượt; không có ô nhập.', 'Mở từ ô điểm ở hồ sơ HV; mọi thay đổi ở khối <b>Lịch sử · n</b> cuối trang.'] }],
};

/* ponytail: màn này chỉ để phủ route `/giao-vien/:id` (HD-ROUTE: `nav.analysis` đủ để phép kiểm coi TVV / CX vào được; máy chủ 403). Gỡ khi route có cổng riêng. */
const MAN_HO_SO_GV: ManHd = {
  id: 'ho-so-gv', ten: 'Hồ sơ giáo viên', duong: ['/giao-vien'],
  dangO: { cau: 'Trang của giáo viên (lớp dạy, số liệu); vai của bạn không mở được.', truoc: { chu: 'Tổng quan', duong: '/' } },
  khongLam: [{ ten: 'Xem hồ sơ, số liệu giáo viên', cua: 'việc của Head' }],
  muc: [{ id: 'hsgv-khong', ten: 'Vì sao không mở được', buoc: ['Hồ sơ giáo viên chỉ giáo viên xem của chính mình và Head xem.', 'Cần số liệu một giáo viên: nhờ Head.'] }],
};

const MAN_HO_SO_CA_NHAN: ManHd = {
  id: 'ho-so-ca-nhan', ten: 'Hồ sơ cá nhân', duong: ['/ho-so-ca-nhan'],
  dangO: { cau: 'Thông tin và mật khẩu của bạn.' },
  muc: [mucGv('ho-so-ca-nhan', 'hs-sua')],
};
const MAN_HUONG_DAN: ManHd = {
  id: 'huong-dan', ten: 'Hướng dẫn', duong: ['/huong-dan'],
  dangO: { cau: 'Mọi việc của bạn trên một trang, in được.' },
  muc: [mucGv('huong-dan', 'hd-dung')],
};

/** HD3-3 — Trường hợp của TVV (Máy làm gì · Bạn làm gì · Ai khác nhận việc). */
const TINH_HUONG_TVV: TinhHuongHd[] = [
  {
    id: 'em-chua-co-tvv', ten: 'HV chưa có TVV / đổi TVV',
    may: ['HV chưa có TVV: Lead TVV giữ việc của TVV, không có thì Head.', 'Đổi TVV: việc đang mở sang TVV mới, hạn giữ nguyên.'],
    ban: 'Gán TVV ngay ở việc báo PH, hoặc ở hồ sơ HV, <b>⋯ › Sửa thông tin</b>.',
    tuKhac: ['chưa có tvv', 'đổi tvv', 'gán tvv'],
  },
  {
    id: 'ph-khong-nghe', ten: 'Phụ huynh không nghe máy', the: 'bao-ph',
    may: ['Dấu tròn còn ghi <b>Chưa hoàn thành</b> thì việc vẫn mở, giữ hạn.'],
    ban: 'Ghi lần gọi vào <b>Kết quả / ghi chú</b>, gọi lại trước hạn; cần thêm ngày: bấm ô <b>Hạn</b>.',
    tuKhac: ['không nghe máy', 'không liên lạc', 'gọi lại', 'no answer'],
  },
  {
    id: 'em-thi-that', ten: 'HV thi thật xong', the: 'thi-that',
    may: ['Hôm sau ngày thi có việc Cập nhật kết quả thi thật, hạn {hang:kq_thi_that} tính cả ngày thi.', 'Có kết quả → Chọn bước tiếp trong {han:buoc_tiep_sau_thi}; thi thật không tự kết thúc lộ trình.'],
    ban: 'Nhập điểm, hoặc tích Không thi ngay ở dòng việc, Lịch thi hay hồ sơ; rồi chọn bước tiếp trong cùng panel.',
    ai: ['HV chưa có TVV: Lead TVV, không có thì Head; GVCN lớp cuối cũng nhập được kết quả.'],
    tuKhac: ['thi thật', 'ielts', 'kết quả thi', 'exam'],
  },
  {
    id: 'em-tam-dung', ten: 'HV tạm dừng / kết thúc học', the: 'tam-dung',
    may: ['HV vào Lưu trữ: Trao đổi với PH ẩn, hạn dừng; Bổ sung hồ sơ hết.', 'Vẫn còn: Cập nhật kết quả thi thật, và Chọn bước tiếp khi HV tạm dừng.'],
    ban: 'Hồ sơ HV: <b>⋯ › Tạm dừng / Kết thúc học</b>; HV quay lại: <b>Quay lại học</b>.',
    ai: ['Head, GĐCN, CX, Admin cũng cho HV quay lại học được.'],
    tuKhac: ['tạm dừng', 'nghỉ học', 'thôi học', 'pause'],
  },
  {
    id: 'viec-qua-han', ten: 'Việc quá hạn',
    may: ['Dòng việc đỏ, lên đầu mục; vẫn làm được.'],
    ban: 'Mở dòng làm như thường; cần thêm ngày: bấm ô <b>Hạn</b> trong panel.',
    ai: ['Head thấy việc quá hạn ở Công việc.'],
    tuKhac: ['quá hạn', 'trễ', 'overdue'],
  },
  {
    id: 'khong-thay-nut', ten: 'Không thấy nút / không có quyền',
    may: ['Danh sách chỉ có việc bạn giữ; việc của TVV khác cùng chi nhánh sửa được từ hồ sơ HV.', 'Case, điểm, Ý thức, Phối hợp SOS: bạn chỉ xem, trừ ghi Trao đổi với PH.'],
    ban: 'Không phải việc của bạn thì nhờ đúng người.',
    ai: ['Lịch Test: Head; điểm, Case: GV; vi phạm, Phối hợp: GVCN.'],
    tuKhac: ['quyền', 'không thấy', 'permission'],
  },
  {
    id: 'luu-loi', ten: 'Không lưu được, mất mạng',
    may: ['Chân panel báo không lưu được, chữ đang gõ vẫn giữ.', 'Trao đổi với PH bấm lưu lại không ghi đôi.'],
    ban: 'Bấm <b>Thử lại</b>; đừng đóng trình duyệt khi còn chưa lưu.',
    tuKhac: ['lỗi', 'mất mạng', 'không lưu', 'offline'],
  },
  {
    id: 'xu-ly-thu-hoi', ten: 'GVCN thu hồi / Head từ chối xử lý', the: 'bao-ph',
    may: ['Việc chưa báo thành Đã bỏ, kèm lý do; việc đã báo giữ nguyên, bạn nhận tin.', 'Thu hồi có nhờ báo lại → việc mới Trao đổi với PH đã thu hồi.'],
    ban: 'Việc đã bỏ không cần làm; báo lại khi có việc mới.',
    tuKhac: ['thu hồi', 'từ chối', 'đã bỏ', 'revoke'],
  },
  {
    id: 'em-chuyen-lop', ten: 'HV chuyển lớp, PH xin chuyển', the: 'chuyen-lop',
    may: ['Việc theo HV, không theo lớp: dòng ghi lớp HV đang học.', 'Tình hình học tập hỏi trước đó → GVCN lớp mới trả lời.',
      /* N315 */ 'Progress, Final chưa có điểm theo lịch lớp mới; lớp mới đã qua mốc thì huỷ.',
      /* N317 ④ */ 'Từ FT sang lớp thường: việc Phối hợp SOS của lộ trình FT tự đóng.'],
    ban: 'PH muốn chuyển: bạn tự chuyển ở hồ sơ HV › <b>⋯</b> › <b>Chuyển lớp…</b>; rồi Trao đổi với PH về lớp mới.',
    tuKhac: ['chuyển lớp', 'đổi lớp', 'ph muốn chuyển lớp', 'phụ huynh xin chuyển', 'transfer'],
  },
  /* N317 ⑤ ② ① (21/12): câu TVV hỏi thật — viết theo cái web làm hôm nay. */
  {
    id: 'ph-hoi-tinh-hinh', ten: 'PH hỏi tình hình học tập',
    may: ['GVCN lớp HV nhận câu hỏi, hạn {hang:tinh_hinh} tính cả ngày hỏi; lớp chưa có GVCN thì Head.', 'GVCN trả lời → bạn nhận chuông; hệ thống không tự sinh việc gọi lại PH.'],
    ban: 'Bấm <b>Hỏi tình hình học tập</b> (<b>⋯</b> dòng HV, hoặc <b>+ Task</b> đầu hồ sơ), gõ <b>Câu hỏi</b>, <b>Gửi GVCN</b>; có trả lời thì mở chuông đọc rồi gọi PH.',
    tuKhac: ['ph hỏi', 'học thế nào', 'hỏi gv', 'hỏi gvcn', 'tình hình'],
  },
  {
    id: 'ph-hoi-chi-tiet', ten: 'PH hỏi kỹ kết quả Test',
    may: ['Hồ sơ HV có đủ: điểm từng kỹ năng, kỳ vọng, nhận xét GV, Case, PA của từng lượt.'],
    ban: 'Hồ sơ HV, tab <b>Học thuật</b>: bấm ô điểm mở lượt Test (điểm, nhận xét, Case); khối <b>Case & phương án</b>: nguyên nhân, PA; cần GV giải thích thêm: <b>Hỏi tình hình học tập</b>.',
    tuKhac: ['ph hỏi kỹ', 'kỹ năng nào', 'vì sao sos', 'nhận xét', 'chi tiết điểm'],
  },
  {
    id: 'ai-giu-case', ten: 'Xem ai đang giữ Case',
    /* PTA 21/12: theo luật N8 ② (Case của kỹ năng) + N154 (chỉ Head đổi người giữ) + N219 A2 / N140 · N271 (GV tự mở được Case; GV lớp của bài, kể cả lớp cũ; chưa có → GVCN — `chonChuCase`). */
    may: ['Case là của kỹ năng: hệ thống mở khi HV có SOS ở kỹ năng đó, GV cũng tự mở được; không có người giao.', 'Người giữ là GV dạy kỹ năng đó ở lớp của bài, kể cả lớp cũ; chưa có thì GVCN.', 'Case chưa có PA vẫn có người giữ.'],
    ban: 'Khối <b>Case & phương án</b> (hồ sơ HV, panel Trao đổi với PH) › dòng kỹ năng › dòng <b>Việc tiếp</b>: việc · người giữ · hạn; chỉ Head đổi người giữ (bấm tên), bạn cần đổi thì nhắn Head.',
    tuKhac: ['ai giữ', 'ai phụ trách', 'ai giao', 'chưa có pa', 'người giữ Case'],
  },
  {
    /* N317 ④ (chủ SP 21/12 "Giữ, sửa hướng dẫn"): việc báo kết quả lớp cũ không tự đóng khi HV lên lớp; nguồn bao_ph_tvv → TVV bỏ thẳng (không qua Đề nghị bỏ). */
    id: 'bao-ket-qua-lop-cu', ten: 'Việc báo kết quả của lớp cũ',
    may: ['HV chuyển lớp hay lên FT: việc Trao đổi với PH về kết quả Progress / Final của lớp cũ vẫn giữ tới khi bạn báo xong.', 'Dòng việc ghi mã lớp của bài, không phải lớp mới.'],
    ban: 'Gọi PH, ghi <b>Kết quả / ghi chú</b>, bấm dấu tròn; PH đã biết qua kênh khác: ghi vậy rồi bấm xong, hoặc <b>⋯ › Bỏ việc…</b>, ghi lý do.',
    tuKhac: ['lớp cũ', 'đã chuyển lớp', 'lên ft', 'việc cũ', 'kết quả final', 'báo final', 'báo progress'],
  },
];
/** HD3-3 — Trường hợp CX gặp (N52: CX không có việc của mình; học thuật chỉ xem). */
export const TINH_HUONG_CX: TinhHuongHd[] = [
  {
    id: 'cx-chi-xem', ten: 'Không thấy nút / chỉ xem',
    may: ['Học thuật (điểm, Case, PA) và Cuối khoá: CX chỉ xem, Head chốt.'],
    ban: 'Việc của người khác thì nhờ TVV, GV, GVCN hoặc Head.',
    ai: ['Chọn bước tiếp sau thi: CX chọn được, như TVV của HV, GVCN hoặc quản lý.'],
    tuKhac: ['quyền', 'chỉ xem', 'permission'],
  },
  {
    id: 'cx-thi-that', ten: 'HV thi thật xong', the: 'thi-that',
    may: ['Thi thật không tự kết thúc lộ trình.'],
    ban: 'Hồ sơ HV: <b>Kết quả thi thật</b>, gõ ngày thi và điểm, bấm <b>Lưu điểm</b> (hoặc <b>Không thi</b>); được cả khi HV đã Lưu trữ.',
    ai: ['TVV của HV, GVCN hoặc quản lý chọn bước tiếp; CX chọn được.'],
    tuKhac: ['thi thật', 'ielts', 'kết quả thi', 'exam'],
  },
  TINH_HUONG_TVV[6],
];

/** Panel làm việc đang mở (`KhungPanel hd=…`). `cx` = CX chỉ có các panel CX mở được; mục bước riêng (`viec`) chỉ cho việc vai đó có. */
export const manPanelTvvCx = (cx: boolean): ManHd[] => [
  {
    id: 'p-case', ten: 'Case đang mở', duong: [], panel: 'ngan-case',
    dangO: { cau: 'Một Case của HV: PA, kết quả, người phụ trách — bạn chỉ xem.' },
    khongLam: [{ ten: 'Ghi mô tả, PA, kết quả PA', cua: 'việc của GV' }, { ten: 'Duyệt đề xuất PA', cua: 'việc của Head' }],
    muc: [{ id: 'pc-xem', ten: 'Xem Case', buoc: ['Đọc mô tả, PA, kết quả, lịch sử; người ghi là GV hoặc Head.'] }],
  },
  ...chiTvvMan(cx, [
    {
      id: 'p-bao-ph', ten: 'Trao đổi với PH về vi phạm đang mở', duong: [], panel: 'bao-ph', the: 'bao-ph',
      dangO: { cau: 'Một lần xử lý vi phạm của một HV cần bạn báo PH.' },
      khongLam: [KHONG_VI_PHAM],
      muc: [{ id: 'pbp-ghi', viec: 'bao-ph', ten: 'Ghi kết quả báo PH', buoc: ['Ghi <b>Kết quả / ghi chú</b> (PH nói gì, hẹn gì).', 'Bấm dấu tròn <b>Chưa hoàn thành</b>.'] },
        { id: 'pbp-han', viec: 'han-bao-ph', ten: 'Sửa hạn, bỏ việc', buoc: ['Bấm ô <b>Hạn</b>, chọn ngày: lưu ngay; <b>Về mặc định</b> được.', '<b>⋯ › Bỏ việc…</b> (việc theo quy chế: <b>Đề nghị bỏ…</b>, Head duyệt); <b>Khôi phục</b> được.'] }],
    },
    {
      id: 'p-phoi-hop', ten: 'Phối hợp SOS đang mở', duong: [], panel: 'phoi-hop-sos', the: 'bao-ph-meeting',
      dangO: { cau: 'Bảng Phối hợp SOS của một lớp: bạn chỉ ghi kết quả báo PH, không chờ meeting CX/GĐCN.' },
      khongLam: [{ ten: 'Thêm việc, đánh dấu đã làm', cua: 'việc của GVCN' }],
      muc: [{ id: 'pph-ghi', viec: 'bao-ph-meeting', ten: 'Ghi kết quả báo PH', buoc: ['Cột <b>Trao đổi với PH · kết quả</b>: <b>Ghi kết quả</b> ở HV chờ bạn.', 'Gõ <b>Nội dung</b>; <b>Hoàn thành</b>.'] }],
    },
  ]),
  {
    id: 'p-sau-thi', ten: cx ? 'Kết quả thi thật đang mở' : 'Thi thật đang mở', duong: [], panel: 'sau-thi', the: 'thi-that',
    dangO: { cau: cx ? 'Ghi kết quả thi thật của một HV; bước tiếp do TVV của HV, GVCN hoặc quản lý chọn, CX chọn được.' : 'Kết quả thi thật rồi tới bước tiếp của một HV, trong cùng panel.' },
    khongLam: [KHONG_QL],
    muc: cx ? [{ id: 'pst-kq', viec: 'thi-that', ten: 'Ghi kết quả thi thật', buoc: ['<b>Ngày thi</b>, điểm L R W S, <b>Lưu</b>; không thi: tích <b>Không thi</b>, <b>Lưu</b>.', '<b>Bước tiếp</b>: chọn được ngay trong panel, lưu cùng một lần.'] }]
      : [{ id: 'pst-kq', viec: 'thi-that', ten: 'Ghi kết quả thi thật', buoc: ['Gõ điểm L R W S, bấm <b>Lưu</b>; không thi: tích <b>Không thi</b>, bấm <b>Lưu</b>.', 'Sai điểm: <b>Hoàn tác</b>, hoặc bấm vào ô gõ lại rồi <b>Lưu</b>.'] },
        { id: 'pst-tiep', viec: 'buoc-tiep', ten: 'Chọn bước tiếp', buoc: ['<b>Kết thúc</b> (ô <b>Có thể quay lại học</b>), <b>Học tiếp</b> hoặc <b>Lộ trình mới</b>; tích <b>Giao việc</b> để giao luôn việc đi kèm.', 'Hạn {han:buoc_tiep_sau_thi} từ ngày có kết quả; đổi thì bấm ô <b>Hạn</b>.'] }],
  },
  ...chiTvvMan(cx, [{
    id: 'p-lo-trinh', ten: 'Lộ trình mới đang mở', duong: [], panel: 'lo-trinh', the: 'buoc-tiep',
    dangO: { cau: 'Chọn lộ trình học tiếp cho HV sau kỳ thi thật.' },
    khongLam: [KHONG_QL],
    muc: [{ id: 'plt-chon', viec: 'buoc-tiep', ten: 'Chọn lộ trình mới', buoc: ['Chọn lộ trình; môn học và Target giữ (đã đạt: gợi ý +1.0), sửa được.', 'Đầu vào là kết quả thi thật gần nhất.'] }],
  }]),
  ...chiTvvMan(cx, [{
    id: 'p-chuyen-lop', ten: 'Chuyển lớp đang mở', duong: [], panel: 'chuyen-lop',
    dangO: { cau: 'Chuyển một hay nhiều HV sang lớp khác.' },
    khongLam: [KHONG_QL],
    muc: [{ id: 'pcl-chuyen', viec: 'chuyen-lop', ten: 'Chuyển lớp', buoc: ['Chọn <b>Lớp chuyển đến</b> và <b>Tuần bắt đầu</b>, ghi <b>Lý do</b>.', '<b>Chuyển ngay</b> có Hoàn tác; ô <b>Reset bậc vi phạm</b> khi cần.'] }],
  }]),
  {
    id: 'p-sua-thong-tin', ten: 'Sửa thông tin đang mở', duong: [], panel: 'sua-thong-tin', the: 'sua-hv',
    dangO: { cau: cx ? 'Sửa thông tin một HV: liên hệ, Dự kiến thi, Target.' : 'Sửa thông tin một HV: liên hệ, Dự kiến thi, Target, lộ trình đang học.' },
    khongLam: [KHONG_GV],
    muc: [{ id: 'pst-sua', viec: 'sua-hv', ten: 'Sửa thông tin, đổi Target', buoc: ['Sửa ô cần đổi; đổi Target thì ghi <b>Lý do đổi Target</b> nếu cần.', '<b>Lưu</b>; hộp ghi <b>Lịch sử</b>.'] },
      ...chiTvvMuc(cx, [{ id: 'pst-lt', viec: 'doi-lo-trinh', ten: 'Đổi lộ trình, môn học', buoc: ['Khối <b>Lộ trình đang học</b>: chọn LT1, LT2, LT3 hoặc RF; ô <b>Môn học</b> chọn môn HV học.', 'MT đã có điểm giữ nguyên; MT chưa thi xếp lại; <b>Lưu</b>.'] },
        { id: 'pst-bs', viec: 'bo-sung', ten: 'Bổ sung hồ sơ thiếu', buoc: ['Điền phần còn thiếu, bấm <b>Lưu</b>; việc nhiều HV: <b>Lưu · HV tiếp ›</b> hoặc <b>Bỏ qua ›</b>.', 'Đổi <b>Tuần bắt đầu LT</b>: web hỏi <b>Dời MT theo</b> hay <b>Không dời</b>; MT đã có điểm giữ nguyên.'] }])],
  },
  {
    id: 'p-sua-ca-lop', ten: 'Sửa thông tin cả lớp đang mở', duong: [], panel: 'sua-ca-lop', the: 'sua-hv',
    dangO: { cau: cx ? 'Bảng cả lớp: sửa nhiều HV một lần (Target).' : 'Bảng cả lớp: sửa nhiều HV một lần (Target, môn học, Tuần bắt đầu LT).' },
    khongLam: [KHONG_GV],
    muc: [{ id: 'pcl-sua', viec: 'sua-hv', ten: 'Sửa nhiều HV một lần', buoc: ['Sửa ô trong bảng.', 'Đổi <b>Tuần bắt đầu LT</b>: web hỏi <b>Dời MT theo</b> hay <b>Không dời</b>; MT đã có điểm giữ nguyên.', 'Đổi Target nhiều HV: một <b>Lý do đổi Target</b> chung; <b>Lưu</b>.'] }],
  },
  {
    id: 'p-them-hv', ten: 'Thêm học viên đang mở', duong: [], panel: 'them-hv', the: 'them-hv',
    dangO: { cau: 'Thêm một hoặc nhiều học viên vào lớp.' },
    khongLam: [{ ten: 'Phân công giáo viên', cua: 'việc của Head' }],
    muc: [{ id: 'pth-them', viec: 'them-hv', ten: 'Thêm học viên', buoc: ['Chọn <b>Thêm vào lớp</b>, gõ từng HV hoặc dán bảng từ Excel / Google Sheets.', 'Hệ thống gợi ý cột. Chưa đúng thì chọn lại, rồi bấm <b>Dán</b>.', 'Kiểm lại dòng đỏ, bấm nút <b>Thêm học viên</b>.'] }],
  },
  {
    id: 'p-xuat-ds', ten: 'Xuất Excel đang mở', duong: [], panel: 'xuat-ds', the: 'xuat-ds',
    dangO: { cau: 'Xuất danh sách học viên hoặc báo cáo PH theo tháng.' },
    khongLam: [{ ten: 'Viết báo cáo PH', cua: 'việc của GV' }],
    muc: [{ id: 'pxd-xuat', viec: 'xuat-ds', ten: 'Xuất Excel', buoc: ['Khối <b>Mẫu</b>: <b>Danh sách</b> hoặc <b>Báo cáo PH</b> (chọn <b>Tháng</b>).', 'Bấm nút xuất.'] }],
  },
];

/** TVV và CX cùng bộ màn, riêng Hồ sơ lớp / Hồ sơ HV theo vai. */
export const manHoSoVai = (cx: boolean): ManHd[] => [manHoSoLop(cx), manHoSoHv(cx), MAN_LUU_TRU, MAN_LUOT_TEST, MAN_HO_SO_GV, MAN_HO_SO_CA_NHAN, MAN_HUONG_DAN];

export const LUAT_TVV: MucHd[] = [
  { id: 'tvv-luat-target', ten: 'Đổi Target', buoc: ['TVV, CX, Head sửa thẳng; <b>Lý do đổi Target</b> không bắt buộc.', 'Target mới tính từ hôm nay; kỳ vọng các lượt đã làm bài giữ nguyên.'] },
  { id: 'tvv-luat-tam-dung', ten: 'Tạm dừng', buoc: ['HV Tạm dừng: mọi hạn của HV dừng, việc ẩn, không quá hạn.', 'Bấm nhầm: <b>Hoàn tác</b> ngay trên thông báo.'] },
  { id: 'tvv-luat-thi-that', ten: 'Kết quả thi thật', buoc: ['Nhập được cả khi HV đã Lưu trữ.', 'Có kết quả → việc <b>Chọn bước tiếp</b>; TVV của HV, GVCN hoặc quản lý chọn. Hạn {han:buoc_tiep_sau_thi} từ ngày có kết quả (hoặc từ ngày thi nếu muộn hơn), đổi được ở ô <b>Hạn</b>.'] },
  { id: 'tvv-luat-bao-ph', ten: 'Trao đổi với PH về vi phạm', buoc: ['GVCN lưu Nâng 1 bậc hoặc Báo PH, không nâng bậc → có việc ngay; cách khác → có việc khi Head duyệt / hệ thống chốt. Hạn {han:bao_ph_vi_pham}, tính cả ngày lưu.',
    'Chưa gọi được: việc vẫn mở, giữ hạn. Đổi hạn: TVV, GVCN lớp HV, Head; không trần, không xin duyệt.', 'GVCN thu hồi lần xử lý: lần báo của bạn giữ trong lịch sử; có nhờ báo lại thì có việc mới.'] },
  { id: 'tvv-luat-phoi-hop', ten: 'Phối hợp SOS', buoc: ['Phối hợp SOS chỉ GVCN làm; Head theo dõi và sửa được. TVV chỉ xem; CX sửa được phần TVV.',
    'Meeting CX/GĐCN: CVXL xếp lịch, GĐCN meeting với HV, ghi kết quả (không có thì CX, rồi Head), TVV báo PH — không chờ nhau. HV chưa có TVV: Lead TVV báo, không có thì Head gán TVV.'] },
  { id: 'tvv-luat-lo-trinh', ten: 'Đổi lộ trình đang học', buoc: ['TVV, GVCN, Head, CX đổi. MT đã có điểm giữ nguyên, MT chưa thi xếp lại theo lộ trình mới.', 'Có nhật ký ở <b>Lịch sử</b>.',
    /* N317 ⑥ */ 'Lộ trình đã kết thúc: chỉ sửa tên (bấm tên ở dòng <b>Lộ trình</b> đầu hồ sơ); lịch, kỳ vọng, SOS giữ nguyên.'] },
  { id: 'tvv-luat-hoc-thuat', ten: 'Học thuật', buoc: ['Điểm, Case, PA, Ý thức: GV và Head ghi; TVV xem.'] },
];

export const TU_TVV: TuHd[] = [
  ...HD_GV.tu,   // UX-1: đủ như GV (TVV / CX đọc cùng hồ sơ, Case, PA)
  { ten: 'HV của tôi', nghia: 'HV có TVV là bạn (ô TVV trong Sửa thông tin).' },
  { ten: 'Cần chú ý trước', nghia: 'Cách xếp HV trong lớp: việc quá hạn lên đầu, rồi SOS cao.' },
  { ten: 'Sắp thi', nghia: 'HV thi IELTS trong 6 tuần tới.' },
  { ten: 'Thiếu thông tin', nghia: 'Hồ sơ chưa đủ để theo dõi; điền đủ là hết.' },
  { ten: 'Bước tiếp', nghia: 'Hướng sau thi thật: Lộ trình mới · Học tiếp · Kết thúc.' },
  { ten: 'Phối hợp SOS', nghia: 'Việc GVCN làm với HV, gia đình khi HV SOS (trao đổi, meeting); TVV chỉ báo PH, không chờ meeting CX/GĐCN.' },
];

const THU_TU = ['xem-viec', 'xem-chuong', 'giao-viec', 'viec-duoc-giao', 'xem-thi-thang', 'bao-ph', 'bao-ph-meeting', 'meeting-phan', 'han-bao-ph', 'tra-lai-vi-pham', 'doi-nguoi-han', 'dang-theo-doi', 'chot-ngay-thi', 'bo-sung', 'thi-that', 'buoc-tiep', 'sua-hv', 'doi-lo-trinh', 'chuyen-lop', 'tam-dung', 'xem-case', 'lich-su',
  'loc-hv', 'them-hv', 'tim-kiem', 'luu-tru', 'xuat-ds', 'bao-cao-ph-lop'];

export const HD_TVV: HuongDan = {
  viec: [],
  lam: THU_TU.map((id) => [...VIEC_TVV, ...VIEC_RIENG_TVV, XEM_CHUONG, GIAO_VIEC, VIEC_DUOC_GIAO].find((v) => v.id === id)!),
  tuan: [
    { nhip: 'Hằng ngày', viec: ['xem-viec', 'xem-chuong', 'xem-thi-thang', 'loc-hv'] },
    { nhip: 'Hằng tháng', viec: ['xuat-ds', 'bao-cao-ph-lop'] },
    { nhip: 'Khi có', viec: ['giao-viec', 'viec-duoc-giao', 'bao-ph', 'bao-ph-meeting', 'meeting-phan', 'han-bao-ph', 'tra-lai-vi-pham', 'doi-nguoi-han', 'dang-theo-doi', 'bo-sung', 'chot-ngay-thi', 'thi-that', 'buoc-tiep', 'sua-hv', 'doi-lo-trinh', 'chuyen-lop', 'tam-dung', 'xem-case', 'them-hv', 'lich-su', 'tim-kiem', 'luu-tru'] },
  ],
  /* HD3-3: tab "Trường hợp" của TVV (15 mục 4.7) — nguồn từng câu ở `docs/anh/hd3-3-tvv-cx/khop-khac.md`. */
  tinhHuong: TINH_HUONG_TVV,
  vaiKhac: VAI_KHAC_TVV,
  man: [
    {
      /* UI-CV-TVV (C05): TVV có Công việc — chỉ việc của mình. */
      id: 'cong-viec', ten: 'Công việc', duong: [CV, '/'],   // `/` chuyển thẳng sang Công việc (GD-8, như GV GD-1)
      /* GD-8 (mockup v21 ④): trang đầu TVV — dải 5 chỉ số trên, việc trái, HV của tôi phải; "+ Task" = Hỏi tình hình học tập. */
      dangO: { cau: 'Trang đầu của bạn: năm chỉ số, việc của bạn (Trao đổi với PH, sau thi, bổ sung hồ sơ) và HV của tôi.', sau: { chu: 'Danh sách học sinh', duong: HV } },
      khongLam: [KHONG_GV, KHONG_QL],
      muc: [{ id: 'tvv-cv-nhom', ten: 'Cách làm một việc', buoc: ['Bấm dòng HV: panel mở bên phải, làm xong không rời trang; <b>Việc tiếp ›</b> sang việc kế.',
        'Hạn: Trao đổi với PH về vi phạm {han:bao_ph_vi_pham}, việc khác {hang:cn_4}; KQ thi thật {hang:kq_thi_that} tính cả ngày thi; Bước tiếp sau thi {han:buoc_tiep_sau_thi} từ ngày có kết quả; Bổ sung hồ sơ không hạn.', 'Chỉ có việc của bạn; Head, Lead TVV xem được việc người khác.'] },
      { id: 'tvv-cv-hv', ten: 'HV của tôi · + Task', buoc: ['Chưa chọn việc: khung phải là <b>HV của tôi</b> — tình trạng từng HV, nút việc mở ngay tại trang; quá hạn màu đỏ.',
        'HV không việc, không tình trạng gập ở <b>n HV khác</b>; ô <b>Tìm HV</b> lọc cả nhóm gập.', '<b>+ Task</b> › <b>Hỏi tình hình học tập</b>: chọn HV của bạn, gõ câu hỏi, gửi GVCN.'] },
      MUC_LOC_CV,
      { id: 'tvv-cv-lead', ten: 'Lead TVV', buoc: ['Ô <b>Của tôi · Của TVV · Tất cả</b>: xem việc của TVV trong đội; một người: chọn ở ô cạnh đó.'] }],
    },
    {
      id: 'hoc-vien', ten: 'Danh sách học sinh', duong: [HV],
      dangO: { cau: 'Tìm HV, lớp; thêm lớp, học viên; xuất Excel; xem nhanh một HV không rời trang.', truoc: { chu: 'Công việc', duong: CV } },
      khongLam: [KHONG_GV, KHONG_QL],
      muc: [
        { id: 'hv-tim', ten: 'Tìm HV, lớp', buoc: ['Bấm <b>/</b> hoặc <b>Ctrl K</b> (hoặc ô tìm trên thanh trên), gõ ít nhất 2 chữ.', 'Kết quả chia <b>Học viên · Lớp</b>, chỉ người bạn được xem; ↑ ↓ Enter để mở. Không thấy: <b>Tìm trong HV lưu trữ ›</b>.'],
          chi: { hd: 'tim-hv', chu: 'Gõ tên, email HV hoặc mã lớp.' } },
        { id: 'tvv-hvl-cot', ten: 'Bảng và thao tác dòng', buoc: ['Cột <b>Việc cần làm</b>: chip việc của bạn với HV đó, bấm để làm ngay tại trang; bấm <b>tên</b> HV mở hồ sơ.', '<b>⋯</b> cuối dòng: <b>Hỏi tình hình học tập</b>, <b>Sửa thông tin</b>, <b>Kết quả thi thật</b>…'] },
        mucGv('hoc-vien', 'hv-lich-thi'),
      ],
    },
    /* SUA-2211-B2 (chủ SP 22/11): TVV chỉ XEM Lịch Test tuần (test.view) — không Kế hoạch Test, không nhập điểm, không xếp lịch. */
    {
      id: 'lich-test', ten: 'Lịch Test tuần', duong: ['/test', '/test/lich', '/nhap-diem', '/bang-diem-thuong'],
      dangO: { cau: 'Test của một tuần: lớp có Test, bài chưa chấm.', truoc: { chu: 'Danh sách học sinh', duong: HV } },
      khongLam: [KHONG_GV, KHONG_QL],
      muc: [{ id: 'tvv-lt', ten: 'Xem Test tuần', buoc: ['Chọn tuần ở <b>‹ W3 SEP ›</b> hoặc <b>Tuần này</b>; bấm dòng lớp mở lưới điểm để xem.',
        'Nhập điểm, xếp / dời lịch Test là việc của GV, Admin.'] }],
    },
    ...manHoSoVai(false),
    ...manPanelTvvCx(false),
  ],
  luat: LUAT_TVV,
  tu: TU_TVV,
};
