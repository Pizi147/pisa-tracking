/**
 * ĐỢT 37d (N489): GV dùng tiếng Anh — nút "Vẫn dời vào tuần này" hiện cả ở EN (Việc 7) và 38 câu lỗi còn lại của màn GV (Việc 8).
 * Không quét nguồn máy chủ (đợt khác đang sửa): câu mẫu chép trọn, biến thay bằng giá trị thật.
 */
import fs from 'node:fs';
import path from 'node:path';

export async function runPrDot37dTests({ check, checkAsync, assert }: any) {
  console.log('\nĐợt 37d (N489) — GV tiếng Anh: hỏi lại dời tuần, câu lỗi còn lại');
  const { napTuDienEn } = await import('../../../shared/i18n/tuDien.ts');
  const { dichMau, dichSang } = await import('../../../shared/i18n/index.ts');
  await napTuDienEn();
  const { ROOT } = await import('../db.ts');
  const KHOA = '{x} Xác nhận lại nếu vẫn muốn xếp vào tuần này.';

  check('37d-7 · hộp Dời lịch MT dò câu hỏi lại theo tiếng của trang', () => {
    const web = fs.readFileSync(path.join(ROOT, 'web/src/modules/fasttrack/HopThaoTacMt.tsx'), 'utf8');
    assert(!/\/Xác nhận lại\/|includes\(['"`]Xác nhận lại/.test(web), 'còn dò chữ Việt cố định trong e.message');
    assert(web.includes(`e.message.includes(t('${KHOA}', { x: '' }).trim())`), 'không dò bằng câu của trang');
    for (const nn of ['vi', 'en'] as const) {
      const cau = dichSang(nn, KHOA, { x: 'Chỉ cách MT2 đúng một tuần.' });
      assert(cau.includes(dichSang(nn, KHOA, { x: '' }).trim()), `${nn}: ${cau}`);
    }
  });

  /* Phần người gõ (tên Case) viết không dấu để phép so chữ Việt không đụng. */
  const CAU = [
    'Đã có Case Speaking mới — mở Case đó.',
    'Đã có Case Ý thức mới — mở Case đó.',
    'Đặt tên cho Case — một câu ngắn nói đúng vấn đề, ví dụ "Reading: chưa xử lý được dạng True/False/Not Given".',
    'Dời lịch thi thì phải chọn dời cái gì: Kế hoạch thi thật của HV hoặc Một kỹ năng trong đợt MT.',
    'Học viên này đã có một Case nhập bù "Reading TFNG" trùng khoảng W2 OCT → W3 OCT — có phải cùng một lần không?',
    'Kết quả "Kém hơn" chỉ kết thúc được bằng: Thay PA — cần kết thúc khác thì nhờ Head.',
    'Kết quả "Kém hơn" chỉ kết thúc được bằng: Giữ nguyên · Thay PA · Xin hỗ trợ từ Head — cần kết thúc khác thì nhờ Head.',
    'Người dạy: chọn tài khoản hoặc ghi tên, không cả hai.',
    'Số buổi: Từ 1 đến 60 buổi, hoặc để trống.',
    'Chọn ít nhất một PA để thay.',
    'Vai trò của bạn không có khu Test.',
    'Vai trò của bạn không có khu Công việc.',
    'Thiếu khoá việc.',
    'Khôi phục thì phải đặt luôn tuần mới — không để kỹ năng treo không lịch.',
    'Bản huỷ không hợp lệ.',
    'Phần hồ sơ lớp không hợp lệ.',
    'Chọn "GV chấm" trước khi lưu điểm Speaking chấm chéo — bạn không phải GV Speaking nên hệ thống không ghi bạn là người chấm.',
    'Không lấy một lượt Mock Test làm kết quả thi thật. Nhập điểm IELTS HV báo về, hoặc để trống nếu HV chưa thi.',
    'MT2 có kỹ năng ở tuần W2 OCT. Kỹ năng của lượt sau không được xếp trước phần cuối của lượt trước.',
    'Trùng tuần W2 OCT với MT2 (Listening Reading). Hai lượt không làm bài cùng một tuần.',
    'MT2 đã có kỹ năng ở tuần W2 OCT. Kỹ năng của lượt trước không được xếp vượt qua lượt kế tiếp.',
    'Chỉ cách MT2 đúng một tuần.',
    'Danh sách Case không hợp lệ.',
    'Mã Case không hợp lệ.',
    '"Tạm ngưng" phải ghi lý do — một việc tự nhiên im lặng mà không ai biết vì sao là thứ vài tháng sau không ai giải thích được.',
    'Người phụ trách chỉ sửa được tên, mô tả, hạn, người theo dõi và chuyển việc cho người khác.',
    'Ngoài thời gian nộp báo cáo tuần.',
    'Tuần W2 OCT chưa bắt đầu — chưa có gì để báo cáo.',
    'Danh sách học viên có mã không hợp lệ.',
    'Chọn chi nhánh cho công việc.',
    'Thiếu tên đang xem — mở lại việc rồi sửa.',
    'Thiếu tên mới (gửi chuỗi rỗng để về tên hệ thống đặt).',
    'Kết quả họp đã xong nên Xếp lịch tự xong.',
    'Danh sách việc cùng báo không hợp lệ.',
    'Việc giữ Kết quả không hợp lệ.',
    'Kết quả phải của cùng học viên.',
    'Thiếu nhóm việc — tải lại danh sách rồi thử lại.',
    'Bạn đang giữ việc này. Chọn người khác để theo dõi.',
    'Ô "Tạo việc": giá trị không hợp lệ.',
    'Thông tin đổi người chấm không hợp lệ.',
    'Người này không thuộc đội / phạm vi bạn được xem.',
    'Bạn chỉ xem được việc của mình.',
    'Mini Test: số câu đúng từ 0 đến tổng số câu (tổng 1–500).',
  ];
  await checkAsync('37d-8 · câu lỗi còn lại của màn GV có bản Anh trọn câu', async () => {
    const sot = CAU.filter((c) => /[À-ỹĐđ]/.test(dichMau('en', c))).map((c) => `${c}\n      → ${dichMau('en', c)}`);
    assert(!sot.length, `còn chữ Việt (${sot.length}):\n    ${sot.join('\n    ')}`);
  });
}
