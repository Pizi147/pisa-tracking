/**
 * PHÉP KIỂM ĐỢT 23b, viết lại ở Đợt 92 (N629, N630, N631): mỗi tin một dòng (`dongTinChuong`), câu ghi rõ ai làm gì (`cauDong`, bảng câu cuối mẫu `thiet-ke/v82/chuong.html`),
 * các hàng khi trải (`hangTrai`), giờ ở cột phải (`gioDong`). Hàm thuần, không đụng DB. Tên trong ca là tên giả.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot23bTests(t: YThucTestKit) {
  const { check, assert } = t as any;
  console.log('\nĐợt 23b · chuông: mỗi tin một dòng, câu, giờ');
  const { dongTinChuong, cauDong, hangTrai, gioDong }: any = await import('../../../shared/domain/index.ts');
  const NAY = '2026-12-24', GIO = '09:35';
  let so = 0;
  const tin = (o: Record<string, unknown>): any => ({
    id: ++so, kind: 'giao_viec', title: '', body: null, dedup_key: `k:${so}`, duong: null, entity_type: null, entity_id: null, created_at: '2026-12-24T02:00:00.000Z', read_at: null, danh_dau: 0,
    student_id: null, ten_hv: null, lop: null, han: null, loai: 'khac', cua_ban: 0, gop: null, boi: null, ten_boi: null, hv: null, ...o,
  });
  const HV = (id: number, ten: string) => ({ student_id: id, ten_hv: ten, hv: [{ id, ten }] });
  const HAN = HV(1, 'Trần Gia Hân'), LONG = HV(2, 'Phạm Bảo Long'), ANH = HV(3, 'Vũ Đức Anh'), NAM = HV(4, 'Hoàng Nhật Nam'), TUNG = HV(5, 'Đỗ Thanh Tùng');
  const MQ = { boi: 11, ten_boi: 'Lê Minh Quân' }, LP = { boi: 12, ten_boi: 'Vũ Lan Phương' }, TH = { boi: 13, ten_boi: 'Nguyễn Thu Hà' }, L = { lop: 'MB FT 118' };
  const nhieu = (...ds: any[]) => ({ student_id: null, ten_hv: null, hv: ds.map((x) => x.hv[0]), entity_type: 'class', entity_id: 9 });
  /** "câu | lớp | nội dung | hạn(màu) | «lời»", bỏ ô trống ở cuối. */
  const chuCua = (n: any, du = false) => {
    const c = cauDong(dongTinChuong([n])[0], NAY, GIO, du), o = (k: string) => c.duoi.filter((x: any) => x.o === k).map((x: any) => x.chu + (x.mau ? `(${x.mau})` : '')).join('!!');
    return [c.dau.map((x: any) => (x.dam ? `**${x.chu}**` : x.chu)).join(''), o('lop'), o('nd'), o('han'), c.loiNhan ? `«${c.loiNhan}»` : ''].join(' | ').replace(/( \| )+$/, '');
  };
  const bang = (ten: string, n: any, mong: string, dau?: string) => check(`D92 câu · ${ten}`, () => {
    const c = cauDong(dongTinChuong([n])[0], NAY, GIO), ra = chuCua(n);
    assert(ra === mong, `\n        có   ${ra}\n        cần  ${mong}`);
    if (dau) assert(`${c.bieuTuong}/${c.mau}` === dau, `dấu ${c.bieuTuong}/${c.mau}, cần ${dau}`);
  });
  const cb = (loai: string, o: Record<string, unknown>) => tin({ loai, cua_ban: 1, ...o }), db = (loai: string, o: Record<string, unknown>) => tin({ loai, gop: loai, ...o });

  // ---------------------------------------------------------------- dòng
  check('D92 dòng · mỗi tin một dòng, kể cả cùng loại cùng ngày; mới nhất trước, chưa đọc không nhảy lên', () => {
    const d = dongTinChuong([tin({ loai: 'bao_ph', gop: 'bao_ph', ...HAN, created_at: '2026-12-24T01:00:00.000Z' }), tin({ loai: 'bao_ph', gop: 'bao_ph', ...LONG, created_at: '2026-12-24T03:00:00.000Z', read_at: 'x' }), tin({ loai: 'bao_ph', gop: 'bao_ph', ...ANH, created_at: '2026-12-24T02:00:00.000Z' })]);
    assert(d.map((x: any) => x.n.ten_hv).join() === 'Phạm Bảo Long,Vũ Đức Anh,Trần Gia Hân' && d.every((x: any) => !x.traiDuoc), JSON.stringify(d.map((x: any) => x.n.ten_hv)));
  });

  // ---------------------------------------------------------------- việc của bạn
  bang('giao', cb('giao', { ...HAN, ...MQ, ...L, title: 'Việc mới · Ghi kết quả meeting · Trần Gia Hân · hạn 24/12' }), '**Minh Quân** giao bạn **Ghi kết quả meeting** của **Gia Hân** | MB FT 118 |  | hạn hôm nay(hom-nay)', 'cong/nhan');
  bang('giao, hạn có giờ', cb('giao', { ...HAN, ...MQ, title: 'Việc mới · Ghi kết quả meeting · Trần Gia Hân', body: 'hạn 17:00 24/12/26' }), '**Minh Quân** giao bạn **Ghi kết quả meeting** của **Gia Hân** |  |  | hạn 17:00 hôm nay(hom-nay)');
  bang('giao Báo cáo PH', cb('giao', { ...MQ, han: '2026-12-30', title: 'Việc mới · Viết Báo cáo PH Chung,L,W1 · Báo cáo tháng · Tháng 12 · MB FT 101' }), '**Minh Quân** giao bạn **Viết Báo cáo PH** | MB FT 101 | Báo cáo tháng · Tháng 12 · Chung, L, W1 | hạn 30/12/26');
  bang('viec_moi có người làm', cb('viec_moi', { ...ANH, ...MQ, ...L, han: '2026-12-26', title: 'Việc mới · Trao đổi với PH · Vi phạm · RP 1.1 · Vũ Đức Anh' }), '**Minh Quân** giao bạn **Trao đổi với PH** của **Đức Anh** | MB FT 118 | Vi phạm · RP 1.1 | hạn 26/12/26', 'cong/nhan');
  bang('viec_moi không có người giao, hạn đã qua', cb('viec_moi', { ...ANH, han: '2026-12-23', title: 'Việc mới · Trao đổi với PH · Vũ Đức Anh' }), 'Việc mới **Trao đổi với PH** của **Đức Anh** |  |  | hạn 23/12/26(qua)');
  bang('viec_moi nhiều HV', cb('viec_moi', { ...MQ, ...nhieu(HAN, LONG, ANH, NAM), title: 'Việc mới · Trao đổi với PH · Vi phạm · 4 HV' }), '**Minh Quân** giao bạn **Trao đổi với PH** của **Gia Hân**, **Bảo Long** và **2 HV** |  | Vi phạm');
  bang('nhận Case', cb('viec_moi', { ...MQ, ...nhieu(HAN, LONG), kind: 'case_giao', title: 'Nhận Case · 2 HV', body: 'MB FT 118 · từ Trần Ngọc Hà' }), '**Minh Quân** giao bạn **Nhận Case** của **Gia Hân**, **Bảo Long** | MB FT 118 | Từ Trần Ngọc Hà');
  bang('tuyến SOS gọi bằng tên loại việc', cb('con_xong', { ...LONG, title: 'Mọi việc con đã xong · SOS · Phạm Bảo Long' }), 'Việc con đã xong, bạn làm tiếp **Phối hợp SOS** của **Bảo Long**', 'cong/nhan');
  bang('den_luot', cb('den_luot', { ...HAN, title: 'Đến lượt bạn · Kết quả meeting · Trần Gia Hân' }), 'Đến lượt bạn **Kết quả meeting** của **Gia Hân**', 'cong/nhan');
  bang('xin_han', cb('xin_han', { ...MQ, han: '2026-12-29', title: 'Đề nghị hạn mới · Rà lịch Test tháng 1 · hạn 27/12/26 → 29/12/26', body: 'Em xin thêm hai ngày.' }), '**Minh Quân** đề nghị hạn mới cho **Rà lịch Test tháng 1** |  | Hạn 27/12/26 → 29/12/26 |  | «Em xin thêm hai ngày.»', 'lich/nhan');
  bang('qua_han_toi', cb('qua_han_toi', { ...HAN, ...L, han: '2026-12-23', title: 'Quá hạn · Trao đổi với PH · Vi phạm · WL1 · Trần Gia Hân', body: 'Hạn 23/12' }), '**Trao đổi với PH** của **Gia Hân** đã quá hạn | MB FT 118 | Vi phạm · WL1 | hạn 23/12/26(qua)', 'dong_ho/do');
  bang('sap_gio', cb('sap_gio', { ...HAN, ...L, han: '2026-12-24', dedup_key: 'sap-gio:bao_ph:5:2026-12-24T10:30', title: 'Trao đổi với PH · Trần Gia Hân' }), '**Trao đổi với PH** của **Gia Hân** sắp tới hạn | MB FT 118 |  | hạn 10:30 hôm nay(hom-nay)', 'dong_ho/vang');
  bang('khan', cb('khan', { ...HAN, ...MQ, title: 'Khẩn cấp · Trao đổi với PH · Trần Gia Hân' }), '**Minh Quân** đặt Khẩn cấp **Trao đổi với PH** của **Gia Hân**', 'tia/do');
  bang('hv_vao', cb('hv_vao', { ...NAM, ...MQ, ...L, kind: 'transfer_in', title: 'Hoàng Nhật Nam chuyển vào lớp MB FT 118', body: 'Từ MB FT 109 · Học tiếp sau thi' }), '**Minh Quân** chuyển **Nhật Nam** vào lớp bạn | MB FT 118 | Từ MB FT 109 · Học tiếp sau thi', 'nguoi/nhan');
  bang('sap_nhan', cb('sap_nhan', { ...MQ, ...nhieu(NAM, ANH), kind: 'sap_nhan', title: 'Sắp nhận 2 HV vào lớp MB FT 118', body: 'Từ MB FT 109 · vào lớp từ W5 DEC' }), '**Minh Quân** sắp chuyển **Nhật Nam**, **Đức Anh** tới lớp bạn | MB FT 118 | Từ MB FT 109 · W5 DEC', 'nguoi/nhan');
  bang('sap_nhan cũ, không có tên', cb('sap_nhan', { kind: 'sap_nhan', entity_type: 'class', title: 'Sắp nhận 2 HV vào lớp MB FT 118', body: 'Từ MB FT 109 · vào lớp từ W5 DEC' }), '**2 HV** sắp chuyển tới lớp bạn | MB FT 118 | Từ MB FT 109 · W5 DEC');
  bang('nx_speaking', cb('nx_speaking', { ...HAN, ...MQ, ...L, kind: 'nhan_xet_speaking', title: 'Nhận xét Speaking chấm chéo · Trần Gia Hân · MT3', body: 'MB FT 118 · chấm bởi Lê Minh Quân' }), '**Minh Quân** nhận xét Speaking của **Gia Hân** | MB FT 118 | MT3', 'bong_bong/nhan');
  const luot = (chu: string[]) => JSON.stringify({ ds: [HAN, LONG, ANH, NAM].slice(0, chu.length).map((h, i) => ({ sid: h.student_id, hv: h.ten_hv, tin: { [`cl-bg:${i}`]: chu[i] } })) });
  bang('chuyen_luot, việc của bạn', cb('chuyen_luot', { ...MQ, kind: 'cl_luot', title: 'Nhận thông tin · Chuyển lớp · 3 HV', body: luot(['A', 'B', 'B'].map((g) => `MB BE 30 → MB FT 118 · W2 JAN · GVCN ${g}`)) }),
    '**Minh Quân** giao bạn **Nhận thông tin** của **Gia Hân**, **Bảo Long**, **Đức Anh** | MB FT 118 | Chuyển lớp · từ MB BE 30 · W2 JAN', 'cong/nhan');
  bang('chuyen_luot, chung GVCN: GVCN chỉ ở phần trải', cb('chuyen_luot', { ...MQ, kind: 'cl_luot', title: 'Nhận thông tin · Chuyển lớp · 2 HV', body: luot(['A', 'A'].map((g) => `MB BE 30 → MB FT 118 · W2 JAN · GVCN ${g}`)) }),
    '**Minh Quân** giao bạn **Nhận thông tin** của **Gia Hân**, **Bảo Long** | MB FT 118 | Chuyển lớp · từ MB BE 30 · W2 JAN');
  bang('chuyen_luot một HV', cb('chuyen_luot', { ...MQ, kind: 'cl_luot', title: 'Bàn giao · 1 HV', body: luot(['MB BE 30 → MB FT 118 · W2 JAN']) }), '**Minh Quân** giao bạn **Bàn giao** của **Gia Hân** | MB FT 118 | Từ MB BE 30 · W2 JAN');
  bang('chuyen_luot, để biết', tin({ ...MQ, loai: 'chuyen_luot', kind: 'cl_luot', title: 'Chuyển lớp · 2 HV', body: luot(['MB BE 30 → MB FT 118 · W2 JAN', 'MB BE 31 → MB FT 118 · W2 JAN']) }), '**Minh Quân** chuyển lớp **Gia Hân**, **Bảo Long** |  | W2 JAN');
  bang('nhac_ten', cb('nhac_ten', { ...LONG, ...LP, ...L, title: 'Vũ Lan Phương nhắc bạn trong bình luận · SOS · Phạm Bảo Long', body: 'Chị xem lại phần Writing giúp em nhé.' }), '**Lan Phương** nhắc bạn ở việc **Phối hợp SOS** của **Bảo Long** | MB FT 118 |  |  | «Chị xem lại phần Writing giúp em nhé.»', 'a_cong/nhan');
  bang('binh_luan trả lời', cb('binh_luan', { ...TUNG, ...LP, ...L, title: 'Vũ Lan Phương trả lời bình luận · Trao đổi với PH · SOS 1 · Đỗ Thanh Tùng', body: 'Em đã hẹn PH.' }), '**Lan Phương** trả lời bạn ở việc **Trao đổi với PH** của **Thanh Tùng** | MB FT 118 | SOS 1 |  | «Em đã hẹn PH.»', 'bong_bong/nhan');
  bang('binh_luan cũ: tên người lấy trong tiêu đề', cb('binh_luan', { ...TUNG, title: 'Vũ Lan Phương bình luận · Bàn giao · Đỗ Thanh Tùng', body: 'Ok' }), '**Lan Phương** bình luận ở việc **Bàn giao** của **Thanh Tùng** |  |  |  | «Ok»');
  bang('yc_kq từ chối', cb('yc_kq', { ...ANH, ...MQ, kind: 'duyet_tu_choi', title: 'Yêu cầu Hạ bậc vi phạm · Vũ Đức Anh · Bị từ chối: Chưa đủ 4 tuần.' }), '**Minh Quân** từ chối yêu cầu **Hạ bậc vi phạm** của **Đức Anh** |  |  |  | «Chưa đủ 4 tuần.»', 'quay/do');
  bang('yc_kq duyệt', cb('yc_kq', { ...ANH, ...MQ, kind: 'duyet_ket_qua', title: 'Yêu cầu Hạ bậc vi phạm · Vũ Đức Anh · Đã duyệt' }), '**Minh Quân** đã duyệt yêu cầu **Hạ bậc vi phạm** của **Đức Anh**', 'xong/la');
  bang('yc_kq duyệt, không rõ người', cb('yc_kq', { ...ANH, kind: 'duyet_ket_qua', title: 'Yêu cầu Hạ bậc vi phạm · Vũ Đức Anh · Đã duyệt' }), 'Yêu cầu **Hạ bậc vi phạm** của **Đức Anh** đã được duyệt');
  bang('yc_kq trả lời', cb('yc_kq', { ...ANH, ...MQ, kind: 'duyet_ket_qua', title: 'Yêu cầu Hỏi Head · Vũ Đức Anh · Đã trả lời: Giữ nguyên' }), '**Minh Quân** trả lời yêu cầu **Hỏi Head** của **Đức Anh** |  |  |  | «Giữ nguyên»');
  bang('yc_kq câu riêng của máy chủ', cb('yc_kq', { ...ANH, kind: 'duyet_ket_qua', title: 'Head tự duyệt · Không cần theo dõi · Vũ Đức Anh' }), 'Head tự duyệt **Không cần theo dõi** của **Đức Anh**');
  bang('cho_duyet', cb('cho_duyet', { ...ANH, ...LP, ...L, han: '2026-12-26', title: 'Việc mới · Duyệt Bỏ bước SOS · Vũ Đức Anh', body: 'Con đang ôn thi thật.' }), '**Lan Phương** xin duyệt **Bỏ bước SOS** của **Đức Anh** | MB FT 118 |  | hạn 26/12/26 | «Con đang ôn thi thật.»', 'cong/nhan');
  bang('cho_duyet, yêu cầu tên "Xin …"', cb('cho_duyet', { ...ANH, ...LP, title: 'Chờ duyệt · Xin xoá · Vũ Đức Anh' }), '**Lan Phương** chờ bạn duyệt **Xin xoá** của **Đức Anh**');
  bang('cho_duyet quá hạn', cb('cho_duyet', { ...ANH, title: 'Quá hạn duyệt · Xin xoá · Vũ Đức Anh · hạn 23/12' }), '**Xin xoá** của **Đức Anh** đã quá hạn duyệt |  |  | hạn 23/12/26(qua)');
  bang('tra_lai', cb('tra_lai', { ...HAN, ...MQ, ...L, kind: 'tra_lai_vi_pham', han: '2026-12-26', title: 'Vi phạm bị trả lại · Trần Gia Hân · hạn 26/12', body: 'Bổ sung bằng chứng' }), '**Minh Quân** trả lại vi phạm của **Gia Hân** | MB FT 118 |  | hạn 26/12/26 | «Bổ sung bằng chứng»', 'quay/do');
  bang('da_sua_vp', cb('da_sua_vp', { ...HAN, ...LP, kind: 'tra_lai_vi_pham', title: 'GV đã sửa · Trần Gia Hân · Vũ Lan Phương', body: 'Không nộp BTVN' }), '**Lan Phương** đã sửa vi phạm của **Gia Hân** |  |  |  | «Không nộp BTVN»', 'xong/la');
  bang('da_sua_vp, đã xoá', cb('da_sua_vp', { ...HAN, ...LP, kind: 'tra_lai_vi_pham', title: 'GV đã xoá vi phạm · Trần Gia Hân' }), '**Lan Phương** đã xoá vi phạm của **Gia Hân**');
  bang('sos', cb('sos', { ...TUNG, ...L, ...MQ, kind: 'sos', han: '2026-12-23', title: 'SOS 1 · Đỗ Thanh Tùng', body: 'MT3' }), '**Thanh Tùng** vào **SOS 1**, bạn chọn bước | MB FT 118 | MT3 | hạn 23/12/26(qua)', 'tam_giac/do');
  bang('sos: vắng lần hai', cb('sos', { ...TUNG, ...L, kind: 'sos', title: 'Đỗ Thanh Tùng vắng W Progress Test lần 2 — đã dời sang W5 DEC', body: 'Vắng từ lần hai trở đi — GVCN xem có cần trao đổi với HV / phụ huynh.' }), '**Thanh Tùng** vắng W Progress Test lần 2 — đã dời sang W5 DEC | MB FT 118');
  bang('xu_ly_vp', cb('xu_ly_vp', { ...HAN, ...LP, ...L, kind: 'discipline', title: 'Yêu cầu xử lý · Trần Gia Hân · BTVN · Vũ Lan Phương ghi · trước 26/12/2026' }), '**Lan Phương** ghi vi phạm của **Gia Hân**, cần bạn xử lý | MB FT 118 | BTVN | hạn 26/12/26', 'tam_giac/do');
  bang('xu_ly_vp cả lớp', cb('xu_ly_vp', { ...LP, ...nhieu(HAN, LONG, ANH, NAM), kind: 'discipline', title: 'Vi phạm mới · 4 HV · MB FT 118', body: JSON.stringify({ rieng: { 1: 'Thiếu BTVN' } }) }), '**Lan Phương** ghi vi phạm của **Gia Hân**, **Bảo Long** và **2 HV** | MB FT 118');
  bang('head_duyet', cb('head_duyet', { ...HAN, ...L, kind: 'yt_da_duyet', han: '2026-12-28', title: 'Head đã duyệt Report 1 · Trần Gia Hân · ghi "Đã thực hiện"' }), 'Head đã duyệt **RP 1.1** của **Gia Hân**, bạn làm tiếp | MB FT 118 |  | hạn 28/12/26', 'xong/la');
  bang('tinh_hinh hỏi', cb('tinh_hinh', { ...HAN, ...TH, title: 'TVV hỏi tình hình học tập · Trần Gia Hân · hạn 26/12' }), '**Thu Hà** hỏi tình hình học tập của **Gia Hân** |  |  | hạn 26/12/26', 'hoi/nhan');
  bang('tinh_hinh trả lời', cb('tinh_hinh', { ...HAN, ...LP, title: 'GVCN đã trả lời tình hình học tập · Trần Gia Hân', body: 'Con nộp đủ bài.' }), '**Lan Phương** trả lời tình hình học tập của **Gia Hân** |  |  |  | «Con nộp đủ bài.»');
  bang('lam_lai_bg', cb('lam_lai_bg', { ...HAN, ...MQ, ...L, kind: 'lam_lai_ban_giao', title: 'Cần làm lại bàn giao · Trần Gia Hân · MB FT 118', body: 'Head đổi lộ trình' }), '**Minh Quân** cần bạn làm lại bàn giao của **Gia Hân** | MB FT 118 |  |  | «Head đổi lộ trình»', 'quay/do');
  bang('loi_may', cb('loi_may', { kind: 'duyet_ket_qua', title: 'Chưa làm theo được: Tuần vào lớp W1 OCT đã qua · Đề xuất chuyển lớp · Trần Gia Hân', ten_hv: 'Trần Gia Hân' }), 'Chưa làm được: Tuần vào lớp W1 OCT đã qua · Đề xuất chuyển lớp · **Gia Hân**', 'tam_giac/do');
  bang('người nghỉ việc', cb('giao', { ...MQ, dedup_key: 'nguoi_nghi:5', title: 'Bạn nhận việc của Trần Bảo Châu: 2 lớp · 5 HV', body: JSON.stringify({ ds: [{ ten: 'Lớp MB FT 118', chu: 'GVCN', duong: '/x' }, { ten: 'Lớp MB FT 104', chu: 'R', duong: '/y' }] }) }), '**Minh Quân** giao bạn việc của **Bảo Châu** |  | 2 lớp · 5 HV');

  // ---------------------------------------------------------------- việc tay viết hoa từng chữ: không phải tên HV (PTA rà 02/01)
  check('D92 câu · việc tay "Họp Phụ Huynh", "Đề Thi Thử": mọi loại tin ghi đủ tên việc, không đoán thành HV', () => {
    for (const [v, k] of [['Họp Phụ Huynh', 'Phụ Huynh'], ['Đề Thi Thử', 'Thi Thử']]) for (const [loai, dau, can] of [
      ['giao', 'Việc mới', 'giao bạn'], ['viec_moi', 'Việc mới', 'giao bạn'], ['viec_moi', 'Việc lặp lại', ''], ['den_luot', 'Đến lượt bạn', 'Đến lượt bạn'], ['con_xong', 'Mọi việc con đã xong', 'làm tiếp'], ['xin_han', 'Đề nghị hạn mới', 'đề nghị hạn mới'],
      ['khan', 'Khẩn cấp', 'Khẩn cấp'], ['qua_han_toi', 'Quá hạn', 'quá hạn'], ['qua_han', 'Quá hạn', 'quá hạn'], ['nhac_ten', 'Lê Minh Quân nhắc bạn trong bình luận', 'nhắc bạn'], ['binh_luan', 'Lê Minh Quân bình luận', 'bình luận'], ['binh_luan', 'Lê Minh Quân trả lời bình luận', 'trả lời bạn'],
      ['cam_xuc', 'Lê Minh Quân đã thả ❤️', 'thả'], ['xong', 'Lê Minh Quân đã xong', 'đã xong'], ['xong', 'Xong', 'đã xong'], ['dung', 'Dừng hẳn', 'dừng'], ['dung', 'Đã bỏ việc', 'bỏ việc'], ['dung', 'Lê Minh Quân đã xoá việc', 'xoá việc'],
      ['doi_nguoi', 'Việc chuyển sang Trần Ngọc Lan', 'chuyển'], ['doi_nguoi', 'Đổi người phụ trách', 'phụ trách'], ['doi_nguoi', 'Đã hoàn tác giao việc', 'hoàn tác'], ['sua_xong', 'Lê Minh Quân đã sửa hạn', 'sửa'], ['sua_xong', 'Lê Minh Quân đã sửa kết quả', 'sửa']] as const) {
      const d = dongTinChuong([tin({ loai, ...MQ, title: `${dau} · ${v}` })])[0], cau = chuCua(d.n);
      assert(d.hv.length === 0 && cau.includes(v) && !cau.replaceAll(v, '').includes(k) && cau.includes(can), `${loai} · ${dau}: HV ${JSON.stringify(d.hv)} · ${cau}`);
      const co = dongTinChuong([tin({ loai, ...MQ, title: `${dau} · ${v} · Trần Gia Hân` })])[0];
      assert(co.hv.length === 1 && co.hv[0].ten === 'Trần Gia Hân' && chuCua(co.n).includes(v), `${loai} · ${dau}, có HV: ${JSON.stringify(co.hv)} · ${chuCua(co.n)}`);
    }
    for (const title of ['Chuyển lớp · Trần Gia Hân', 'Việc mới · Chuyển lớp · Trần Gia Hân', 'Cập nhật · Chuyển lớp · Trần Gia Hân · MB FT 101 → MB FT 118', 'Vi phạm mới · Trần Gia Hân · BTVN']) assert(dongTinChuong([tin({ loai: 'giao', title })])[0].hv[0]?.ten === 'Trần Gia Hân', title);
  });

  check('D92 câu · tin cũ ghi tên vai cũ ("QL", "Quản lý") đọc như "Head", không thành tên người', () => {
    for (const [loai, duoi] of [['head_duyet', 'đã duyệt Report 1 · Trần Gia Hân'], ['vp_doi', 'đã thu hồi Report 1 · Trần Gia Hân'], ['vp_doi', 'đã duyệt Report 1 · Trần Gia Hân']]) {
      const [moi, ...cu] = ['Head', 'QL', ...(loai === 'head_duyet' ? ['Quản lý'] : [])].map((v) => chuCua(tin({ loai, ...HAN, title: `${v} ${duoi}` })));
      assert(moi.includes('Gia Hân') && cu.every((c) => c === moi), `${loai}: ${moi} ≠ ${cu.join(' | ')}`);
    }
    for (const v of ['GVCN', 'QL', 'Quản lý', 'Hệ thống']) assert(!/^(GVCN|QL|Quản lý|Hệ thống) đã xong/.test(chuCua(tin({ loai: 'xong', title: `${v} đã xong · Họp` }))), v);
  });

  // ---------------------------------------------------------------- để biết
  bang('bao_ph', db('bao_ph', { ...HAN, ...TH, ...L, title: 'Có kết quả · Trao đổi với PH · Vi phạm · Report 1 · Trần Gia Hân', body: 'Mẹ đồng ý nhắc con.' }), '**Thu Hà** đã trao đổi với PH của **Gia Hân** | MB FT 118 | Vi phạm · RP 1.1 |  | «Mẹ đồng ý nhắc con.»', 'xong/la');
  bang('bao_ph, chữ "TVV đã báo PH"', db('bao_ph', { ...HAN, ...TH, title: 'TVV đã báo PH vi phạm · RP 1.1, RP 1.2 · Trần Gia Hân' }), '**Thu Hà** đã trao đổi với PH của **Gia Hân** |  | Vi phạm · RP 1.1, RP 1.2');
  bang('bao_ph không rõ người', db('bao_ph', { ...HAN, title: 'TVV đã báo PH tình hình học tập · Trần Gia Hân' }), 'Đã trao đổi với PH của **Gia Hân** |  | Tình hình học tập');
  bang('vi_pham', db('vi_pham', { ...LONG, ...LP, ...L, kind: 'discipline_de_biet', title: 'Vi phạm mới · Phạm Bảo Long · BTVN · Vũ Lan Phương ghi', body: 'Thiếu BTVN' }), '**Lan Phương** ghi vi phạm của **Bảo Long** | MB FT 118 | Thiếu BTVN', 'tam_giac/do');
  bang('nhắc nhở', db('vi_pham', { ...LONG, ...LP, ...L, kind: 'discipline_de_biet', title: 'Nhắc nhở mới · Phạm Bảo Long · đã vào Lần 2' }), '**Lan Phương** ghi nhắc nhở của **Bảo Long** | MB FT 118 | Đã vào Lần 2');
  bang('vi_pham cả lớp', db('vi_pham', { ...LP, ...nhieu(HAN, LONG, ANH), ...L, kind: 'discipline_de_biet', title: 'Vi phạm mới · 3 HV · BTVN · Vũ Lan Phương ghi' }), '**Lan Phương** ghi vi phạm của **Gia Hân**, **Bảo Long**, **Đức Anh** | MB FT 118 | BTVN');
  bang('vp_doi không xử lý', db('vp_doi', { ...LONG, ...LP, kind: 'discipline_de_biet', title: 'Không xử lý vi phạm · Phạm Bảo Long · Thiếu BTVN · Vũ Lan Phương', body: 'đã nhắc nhở' }), '**Lan Phương** không xử lý vi phạm của **Bảo Long** |  | Thiếu BTVN |  | «đã nhắc nhở»', 'quay/vang');
  bang('vp_doi thu hồi', db('vp_doi', { ...LONG, ...LP, kind: 'discipline_de_biet', title: 'Đã thu hồi Report 1 · Phạm Bảo Long · để biết' }), '**Lan Phương** đã thu hồi **RP 1.1** của **Bảo Long**');
  bang('xong', db('xong', { ...HAN, ...TH, ...L, title: 'Nguyễn Thu Hà đã xong · Xếp lịch meeting · Trần Gia Hân' }), '**Thu Hà** đã xong **Xếp lịch meeting** của **Gia Hân** | MB FT 118', 'xong/la');
  bang('xong, máy tự khép', db('xong', { ...HAN, ...TH, title: 'Xong · HV mới · Trần Gia Hân', body: 'Tự xong theo việc con' }), '**HV mới** **Gia Hân** đã xong');
  bang('dung: bỏ việc', db('dung', { ...HAN, ...TH, ...L, title: 'Đã bỏ việc · Trao đổi với PH · Nhắc nhở · Trần Gia Hân', body: 'không cần thiết' }), '**Thu Hà** đã bỏ việc **Trao đổi với PH** của **Gia Hân** | MB FT 118 | Nhắc nhở |  | «không cần thiết»', 'dung/vang');
  bang('dung: dừng hẳn', db('dung', { ...HAN, ...TH, title: 'Dừng hẳn · Chuyển lớp · Trần Gia Hân', body: 'Dừng hẳn · thừa task' }), '**Thu Hà** đã dừng việc **Chuyển lớp** của **Gia Hân** |  |  |  | «thừa task»');
  bang('dung: xoá việc', db('dung', { title: 'Nguyễn Thu Hà đã xoá việc · Chạy lại số buổi SPM' }), '**Thu Hà** đã xoá việc **Chạy lại số buổi SPM**');
  bang('doi_nguoi', db('doi_nguoi', { ...HAN, ...MQ, title: 'Việc chuyển sang Trần Ngọc Lan · Xác nhận PA · Trần Gia Hân' }), '**Minh Quân** chuyển **Xác nhận PA** của **Gia Hân** cho **Ngọc Lan**', 'doi/nhan');
  bang('doi_nguoi, người mới ở thân tin', db('doi_nguoi', { ...HAN, title: 'Đổi người phụ trách · Xác nhận PA · Trần Gia Hân', body: 'Phụ trách: Trần Ngọc Lan' }), '**Xác nhận PA** của **Gia Hân** chuyển cho **Ngọc Lan**');
  bang('doi_nguoi: hoàn tác giao', db('doi_nguoi', { ...MQ, title: 'Đã hoàn tác giao việc · Viết Báo cáo PH' }), '**Minh Quân** đã hoàn tác giao **Viết Báo cáo PH**');
  bang('hop_kq', db('hop_kq', { ...LONG, ...LP, ...L, title: 'Có kết quả · GVCN meeting với HV · Meeting CX/GĐCN · Phạm Bảo Long', body: 'HV cam kết đi học đúng giờ.' }), '**Lan Phương** đã ghi kết quả meeting với **Bảo Long** | MB FT 118 | Meeting CX/GĐCN |  | «HV cam kết đi học đúng giờ.»', 'lich/nhan');
  bang('hop_kq chỉ "Hoàn thành"', db('hop_kq', { ...LONG, ...LP, title: 'Có kết quả · Meeting CX/GĐCN · Phạm Bảo Long', body: 'Hoàn thành' }), '**Lan Phương** đã ghi kết quả meeting với **Bảo Long** |  | Meeting CX/GĐCN');
  bang('hop_huy', db('hop_huy', { ...LONG, ...LP, title: 'Huỷ meeting · Phạm Bảo Long' }), '**Lan Phương** đã huỷ meeting với **Bảo Long**', 'lich/vang');
  bang('qua_han', db('qua_han', { ...HAN, ...L, kind: 'qua_han', han: '2026-12-15', title: 'Quá hạn · Trao đổi với PH · Vi phạm · WL2 · Trần Gia Hân', body: 'Phụ trách: Nguyễn Thu Hà' }), '**Thu Hà** quá hạn **Trao đổi với PH** của **Gia Hân** | MB FT 118 | Vi phạm · WL2 | hạn 15/12/26(qua)', 'dong_ho/do');
  check('D92 câu · qua_han: vòng chữ đầu là người giữ việc, tin không ghi người giữ thì không có', () => {
    const nguoi = (body: string) => cauDong(dongTinChuong([db('qua_han', { ...HAN, kind: 'qua_han', title: 'Quá hạn · Trao đổi với PH · Trần Gia Hân', body })])[0], NAY, '').nguoi;
    assert(nguoi('Phụ trách: Nguyễn Thu Hà') === 'Nguyễn Thu Hà' && nguoi('') === undefined, String(nguoi('Phụ trách: Nguyễn Thu Hà')));
  });
  bang('qua_han cũ, thiếu dữ liệu', db('qua_han', { ...HAN, kind: 'qua_han', title: 'Việc quá hạn ≥ 7 ngày · Trần Gia Hân', body: 'Việc vẫn của người giữ — đã vào Đang theo dõi của bạn.' }), '**Gia Hân** có việc quá hạn');
  bang('qua_han tự đóng giữ nguyên chữ', db('qua_han', { gop: null, kind: 'qua_han', dedup_key: 'qua-han-30:1', title: '4 việc quá hạn > 30 ngày đã tự đóng', body: 'Giữ lịch sử' }), '4 việc quá hạn > 30 ngày đã tự đóng');
  bang('hv_moi_lop chuyển tới', db('hv_moi_lop', { ...LONG, ...MQ, lop: 'MB FT 102', title: 'Phạm Bảo Long chuyển vào lớp MB FT 102', body: 'Từ MB FT 98 (Monbay)' }), '**Minh Quân** chuyển **Bảo Long** vào lớp | MB FT 102 | Từ MB FT 98 (Monbay)', 'nguoi/nhan');
  bang('hv_moi_lop HV mới', db('hv_moi_lop', { ...MQ, ...nhieu(LONG), title: 'HV mới · Phạm Bảo Long · MB FT 102' }), '**Minh Quân** thêm **Bảo Long** vào lớp | MB FT 102');
  bang('hv_moi_lop đã nhận', db('hv_moi_lop', { ...MQ, ...nhieu(LONG, HAN, ANH), kind: 'sap_nhan', title: 'Đã nhận 3 HV vào lớp MB FT 102', body: 'Từ MB FT 101 · vào lớp từ hôm nay' }), '**Minh Quân** chuyển **Bảo Long**, **Gia Hân**, **Đức Anh** vào lớp | MB FT 102 | Từ MB FT 101 · hôm nay');
  for (const [loai, co, khong, dau] of [['nghi_hoc', 'cho **Nhật Nam** nghỉ học', 'nghỉ học', 'dung/do'], ['tam_dung', 'cho **Nhật Nam** tạm dừng', 'tạm dừng', 'dung/vang'], ['quay_lai', 'cho **Nhật Nam** quay lại học', 'quay lại học', 'nguoi/la'],
    ['hoc_tiep', 'cho **Nhật Nam** học tiếp', 'học tiếp', 'nguoi/nhan'], ['co_bg', 'đã bàn giao **Nhật Nam** cho bạn', 'đã có bàn giao', 'thu_muc/nhan'], ['tvv_moi', 'chuyển **Nhật Nam** cho bạn', 'mới về bạn', 'nguoi/nhan'], ['khong_toi', 'không chuyển **Nhật Nam** tới lớp nữa', 'không chuyển tới nữa', 'doi/nhan']] as const) {
    bang(`${loai}`, db(loai, { ...NAM, ...TH, lop: 'MB FT 214', title: 'x · Hoàng Nhật Nam' }), `**Thu Hà** ${co} | MB FT 214`, dau);
    bang(`${loai} không rõ người`, db(loai, { ...NAM, title: 'x · Hoàng Nhật Nam' }), `**Nhật Nam** ${khong}`);
  }
  bang('hẹn học tiếp có tuần', db('hoc_tiep', { ...NAM, ...TH, title: 'Học tiếp · Hoàng Nhật Nam · MB FT 104', body: 'Bắt đầu W5 DEC' }), '**Thu Hà** cho **Nhật Nam** học tiếp | MB FT 104 | Từ W5 DEC');
  bang('co_bg', db('co_bg', { ...NAM, ...TH, lop: 'MB FT 101', title: 'Đã có bàn giao · Hoàng Nhật Nam · MB FT 98 → MB FT 101', body: 'Chưa bàn giao: S' }), '**Thu Hà** đã bàn giao **Nhật Nam** cho bạn | MB FT 101 | Từ MB FT 98 · Chưa bàn giao: S');
  bang('xác nhận bàn giao', tin({ ...NAM, ...TH, dedup_key: 'ban_giao_xn:5', title: 'Nguyễn Thu Hà đã xác nhận bàn giao Hoàng Nhật Nam · MB FT 98', entity_type: 'student' }), '**Thu Hà** đã xác nhận bàn giao **Nhật Nam** | MB FT 98');
  bang('case_dong', db('case_dong', { ...LONG, ...MQ, ...L, kind: 'case_dong_gv', title: 'Lê Minh Quân đã đóng Case Speaking của Phạm Bảo Long' }), '**Minh Quân** đã đóng Case của **Bảo Long** | MB FT 118 | Speaking', 'thu_muc/la');
  bang('bc_ph_dot thiếu', db('bc_ph_dot', { kind: 'bc_ph_dot', han: '2026-12-23', title: 'Báo cáo Checkpoint · Tháng 12: 5 lớp thiếu', body: 'MB FT 98, MB FT 104, MB BE 1 +2' }), '**Báo cáo Checkpoint tháng 12** còn thiếu **MB FT 98**, **MB FT 104** và **3 lớp** |  |  | hạn 23/12/26(qua)', 'dong_ho/do');
  bang('bc_ph_dot thiếu hai lớp', db('bc_ph_dot', { kind: 'bc_ph_dot', title: 'Báo cáo PH · MT3 · W4 DEC: 2 lớp thiếu', body: 'MB FT 98, MB FT 104' }), '**MT3 · W4 DEC** còn thiếu **MB FT 98**, **MB FT 104**');
  bang('bc_ph_dot đủ', db('bc_ph_dot', { kind: 'bc_ph_dot', title: 'Báo cáo Checkpoint tháng 12: đủ 8 / 8 lớp' }), '**Báo cáo Checkpoint tháng 12** đã đủ **8/8 lớp**', 'xong/la');
  bang('bc_ph_han', db('bc_ph_han', { gop: null, kind: 'bc_ph_han', ...L, title: 'Báo cáo PH MB FT 118: hạn sớm hơn, 26/12/26', body: 'MT3 · trước là 30/12/26 · còn 4 HV' }), '**Hạn Báo cáo PH** sớm hơn | MB FT 118 | MT3 · trước là 30/12/26 · còn 4 HV | hạn 26/12/26', 'dong_ho/vang');
  const vang = { soEm: 4, lop: 'MB FT 118', tuan: '2026-12-21', em: [HAN, LONG, ANH, NAM].map((h, i) => ({ ten: h.ten_hv, mt: 3, kn: ['listening'], huy: i === 3, tuanMoi: i === 3 ? null : '2026-12-28', luc: null })) };
  bang('vang_test', db('vang_test', { gop: null, ...MQ, kind: 'vang_lop', title: '4 HV vắng · MB FT 118', body: JSON.stringify(vang) }), '**Minh Quân** ghi vắng Test của **Gia Hân**, **Bảo Long** và **2 HV** | MB FT 118 | W4 DEC', 'nguoi_bo/vang');
  bang('vang_test một HV: nói luôn kỹ năng, tuần mới', db('vang_test', { gop: null, kind: 'vang_lop', title: '1 HV vắng · MB FT 118', body: JSON.stringify({ ...vang, soEm: 1, em: [vang.em[0]] }) }), '**Gia Hân** vắng Test | MB FT 118 | MT3 · L · dời sang W5 DEC');
  bang('cam_xuc', db('cam_xuc', { ...LONG, ...TH, ...L, gop: null, title: 'Nguyễn Thu Hà đã thả 👍 · SOS · Phạm Bảo Long', body: 'Đã hẹn PH' }), '**Thu Hà** thả 👍 vào bình luận của bạn | MB FT 118 | Phối hợp SOS · Bảo Long |  | «Đã hẹn PH»', 'tim/nhan');
  bang('cam_xuc cũ', db('cam_xuc', { ...LONG, gop: null, title: 'Nguyễn Thu Hà và 2 người khác đã thả cảm xúc · SOS · Phạm Bảo Long' }), '**Thu Hà** và 2 người khác thả cảm xúc vào bình luận của bạn |  | Phối hợp SOS · Bảo Long');
  bang('sua_xong', db('sua_xong', { ...HAN, ...TH, gop: null, title: 'Nguyễn Thu Hà đã sửa kết quả, bỏ hoàn thành · Trao đổi với PH · Trần Gia Hân' }), '**Thu Hà** đã sửa kết quả, bỏ hoàn thành **Trao đổi với PH** của **Gia Hân**', 'quay/nhan');
  bang('sua_xong thi thật', db('sua_xong', { ...HAN, ...TH, gop: null, title: 'Nguyễn Thu Hà đã sửa kết quả thi thật · Cập nhật KQ thi thật · Trần Gia Hân' }), '**Thu Hà** đã sửa kết quả thi thật của **Gia Hân**');
  bang('đổi hạn', tin({ ...HAN, ...MQ, title: 'Đổi hạn · Trao đổi với PH · Vi phạm · RP 1.1 · Trần Gia Hân', body: 'Hạn mới: 26/12' }), '**Minh Quân** đổi hạn **Trao đổi với PH** của **Gia Hân** |  | Vi phạm · RP 1.1 | hạn 26/12/26');
  bang('đổi lịch MT', tin({ ...HAN, ...L, dedup_key: 'doi-mt:5', title: 'MT2 · Trần Gia Hân · dời sang W5 DEC', body: 'Lê Minh Quân đổi lịch.' }), '**Minh Quân** đổi lịch **MT2** của **Gia Hân** | MB FT 118 | Sang W5 DEC');
  bang('về lại lớp cũ', tin({ ...HAN, ...MQ, title: 'HV về lại lớp cũ · Trần Gia Hân · MB FT 98' }), '**Minh Quân** chuyển **Gia Hân** về lại lớp cũ | MB FT 98', 'nguoi/nhan');
  bang('tin không khớp mẫu giữ nguyên chữ, tên rút gọn, đậm', tin({ ...HAN, ...MQ, title: 'Lộ trình mới · Trần Gia Hân · MB FT 118', body: 'MB FT 118 · không tạo việc' }), '**Lộ trình mới** của **Gia Hân** | MB FT 118');

  check('D92 câu · rê chuột: đủ họ tên người làm và mọi HV', () => {
    const n = db('vi_pham', { ...LP, ...nhieu(HAN, LONG, ANH, NAM), title: 'Vi phạm mới · 4 HV · BTVN · Vũ Lan Phương ghi' });
    const ra = chuCua(n, true), mong = '**Vũ Lan Phương** ghi vi phạm của **Trần Gia Hân**, **Phạm Bảo Long**, **Vũ Đức Anh**, **Hoàng Nhật Nam** |  | BTVN';
    assert(ra === mong, ra);
  });
  check('D92 câu · loại nào cũng ra câu không trống, kể cả tin cũ thiếu tên HV và thân JSON hỏng', () => {
    const LOAI = ['giao', 'viec_moi', 'den_luot', 'con_xong', 'xin_han', 'qua_han_toi', 'hv_vao', 'sap_nhan', 'nx_speaking', 'chuyen_luot', 'khan', 'nhac_ten', 'binh_luan', 'yc_kq', 'tra_lai', 'da_sua_vp', 'sos', 'xu_ly_vp', 'head_duyet', 'tinh_hinh',
      'lam_lai_bg', 'loi_may', 'cho_duyet', 'sap_gio', 'bao_ph', 'xong', 'dung', 'doi_nguoi', 'hop_kq', 'hop_doi', 'hop_huy', 'qua_han', 'vi_pham', 'vp_doi', 'hv_moi_lop', 'nghi_hoc', 'tam_dung', 'quay_lai', 'case_dong', 'hoc_tiep', 'co_bg', 'bc_ph_dot',
      'bc_ph_han', 'tvv_moi', 'khong_toi', 'vang_test', 'cam_xuc', 'sua_xong', 'khac', 'loai_chua_biet'];
    for (const loai of LOAI) for (const cua_ban of [0, 1]) for (const kind of ['giao_viec', 'cl_luot', 'vang_lop']) for (const ai of [{}, MQ]) {
      const c = cauDong(dongTinChuong([tin({ loai, cua_ban, kind, ...ai, title: 'Một tin cũ', body: '{hỏng' })])[0], NAY, GIO), ca = c.dau.map((x: any) => x.chu).join('').trim();
      assert(ca.includes('Một tin cũ') && !/undefined|null|NaN|[{}]/.test(ca) && c.bieuTuong, `${loai}/${cua_ban}/${kind}: "${ca}"`);
    }
  });

  // ---------------------------------------------------------------- hàng khi trải, giờ
  check('D92 trải · tin nhiều HV: mỗi HV một hàng, họ tên đủ, nội dung riêng; phần chung đã ở hàng dưới thì không lặp', () => {
    const r = (n: any) => { const [d] = dongTinChuong([n]); return [d.traiDuoc, ...hangTrai(d, NAY).map((x: any) => `${x.ten}: ${x.chu}`)].join(' | '); }, la = (co: string, can: string) => assert(co === can, `\n        có   ${co}\n        cần  ${can}`);
    la(r(db('vi_pham', { ...LP, ...nhieu(HAN, LONG), title: 'x', body: JSON.stringify({ rieng: { 1: 'Thiếu BTVN', 2: 'Đi muộn' } }) })), 'true | Trần Gia Hân: Thiếu BTVN | Phạm Bảo Long: Đi muộn');
    la(r(cb('chuyen_luot', { kind: 'cl_luot', title: 'Bàn giao · 2 HV', body: luot(['MB BE 30 → MB FT 118 · W2 JAN · GVCN A', 'MB BE 30 → MB FT 118 · W2 JAN · GVCN B']) })), 'true | Trần Gia Hân: GVCN A | Phạm Bảo Long: GVCN B');
    la(r(cb('chuyen_luot', { kind: 'cl_luot', title: 'Bàn giao · 2 HV', body: luot(['MB BE 30 → MB FT 118 · W2 JAN · GVCN A', 'MB BE 30 → MB FT 118 · W2 JAN · GVCN A']) })), 'true | Trần Gia Hân: GVCN A | Phạm Bảo Long: GVCN A');
    la(r(db('vang_test', { kind: 'vang_lop', title: 'x', body: JSON.stringify({ ...vang, em: vang.em.slice(2) }) })), 'true | Vũ Đức Anh: MT3 · L · dời sang W5 DEC | Hoàng Nhật Nam: MT3 · L · vắng lần 2, đã huỷ');
    la(r(db('tvv_moi', { ...MQ, ...nhieu(HAN), title: 'HV mới về bạn · Trần Gia Hân' })), 'false | Trần Gia Hân: ');
  });
  check('D92 giờ · Hôm nay, Hôm qua chỉ giờ; Tuần này "T3 17:20"; Trước đó dd/mm/yy', () => {
    for (const [iso, mong] of [['2026-12-24T02:32:00Z', '09:32'], ['2026-12-23T09:40:00Z', '16:40'], ['2026-12-22T10:20:00Z', 'T3 17:20'], ['2026-12-18T10:20:00Z', '18/12/26']] as const) assert(gioDong(iso, NAY) === mong, `${iso} → ${gioDong(iso, NAY)}`);
    assert(gioDong('2026-12-27T10:20:00Z', '2027-01-02') === '27/12/26' && gioDong('2026-12-27T10:20:00Z', '2026-12-29') === '27/12/26', 'tuần trước');
  });
}
