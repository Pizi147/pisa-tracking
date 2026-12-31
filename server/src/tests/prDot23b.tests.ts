/**
 * PHÉP KIỂM ĐỢT 23b (N397): gộp tin để biết theo loại + ngày Việt Nam (`gopTin`), viết câu một dòng chuông (`cauDong`), các hàng khi trải (`hangTrai`), giờ ở cột phải (`gioDong`).
 * Hàm thuần, không đụng DB. Tên trong ca là tên giả.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot23bTests(t: YThucTestKit) {
  const { check, assert } = t as any;
  console.log('\nĐợt 23b · chuông: gộp dòng, câu, giờ');
  const { gopTin, cauDong, hangTrai, gioDong, lopGon }: any = await import('../../../shared/domain/index.ts');
  const NAY = '2026-12-24', GIO = '09:35';
  let so = 0;
  const tin = (o: Record<string, unknown>): any => ({
    id: ++so, kind: 'giao_viec', title: '', body: null, dedup_key: `k:${so}`, duong: null, entity_type: null, entity_id: null, created_at: '2026-12-24T02:00:00.000Z', read_at: null, danh_dau: 0,
    student_id: null, ten_hv: null, lop: null, han: null, loai: 'khac', cua_ban: 0, gop: null, boi: null, ten_boi: null, hv: null, ...o,
  });
  const HV = (id: number, ten: string) => ({ student_id: id, ten_hv: ten, hv: [{ id, ten }] });
  const HAN = HV(1, 'Trần Gia Hân'), LONG = HV(2, 'Phạm Bảo Long'), ANH = HV(3, 'Vũ Đức Anh'), NAM = HV(4, 'Hoàng Nhật Nam'), TUNG = HV(5, 'Đỗ Thanh Tùng');
  const MQ = { boi: 11, ten_boi: 'Minh Quân' }, LP = { boi: 12, ten_boi: 'Lan Phương' }, TH = { boi: 13, ten_boi: 'Thu Hà' };
  /** Câu của một dòng, viết liền: "**đậm** thường | việc | mẩu · mẩu(!nay) | «lời»". */
  const chu = (ds: any[], theoDoi = false) => {
    const d = gopTin(ds, true); assert(d.length === 1, `phải ra một dòng, được ${d.length}`);
    const c = cauDong(d[0], NAY, GIO, theoDoi);
    return [c.dau.map((x: any) => (x.dam ? `**${x.chu}**` : x.chu)).join(''), c.viec ?? '', c.duoi.map((x: any) => x.chu + (x.mau ? `(${x.mau})` : '')).join(' · '), c.loiNhan ? `«${c.loiNhan}»` : ''].join(' | ').replace(/( \| )+$/, '');
  };
  const bang = (ten: string, ds: any[], mong: string, dau?: string, theoDoi = false) => check(`D23b câu · ${ten}`, () => {
    const duoc = chu(ds, theoDoi); assert(duoc === mong, `mong "${mong}"\n      được "${duoc}"`);
    if (dau) { const c = cauDong(gopTin(ds, true)[0], NAY, GIO, theoDoi); assert(`${c.bieuTuong}/${c.mau}` === dau, `dấu ${c.bieuTuong}/${c.mau}, mong ${dau}`); }
  });

  // ---------------------------------------------------------------- gopTin
  check('D23b gộp · 20 HV, 3 người, 4 lớp trong một ngày → một dòng', () => {
    const ds = Array.from({ length: 20 }, (_, i) => tin({ loai: 'bao_ph', gop: 'bao_ph', ...HV(100 + i, `HV ${i}`), lop: `FT ${i % 4}`, ten_boi: `Người ${i % 3}`, boi: i % 3 + 1 }));
    const d = gopTin(ds, true);
    assert(d.length === 1 && d[0].soHv === 20 && d[0].nguoi.length === 3 && d[0].lop.length === 4 && d[0].traiDuoc, JSON.stringify({ n: d.length, hv: d[0]?.soHv }));
    assert(chu(ds) === '**20 HV** đã trao đổi với PH |  | 3 người · 4 lớp', chu(ds));
  });
  check('D23b gộp · cùng HV hai lần đếm một HV, giữ hai tin; tin không gắn HV đếm theo tin', () => {
    const [d] = gopTin([tin({ loai: 'bao_ph', gop: 'bao_ph', ...HAN }), tin({ loai: 'bao_ph', gop: 'bao_ph', ...HAN })], true);
    assert(d.soHv === 1 && d.ds.length === 2 && d.traiDuoc, `${d.soHv}/${d.ds.length}`);
    const [e] = gopTin([tin({ loai: 'bao_ph', gop: 'bao_ph', ...HAN }), tin({ loai: 'bao_ph', gop: 'bao_ph' })], true);
    assert(e.soHv === 2, `có một tin không gắn HV: ${e.soHv}`);
  });
  check('D23b gộp · 23:50 và 00:10 giờ Việt Nam → hai dòng, dòng mới đứng trên', () => {
    const d = gopTin([tin({ loai: 'bao_ph', gop: 'bao_ph', ...HAN, created_at: '2026-12-23T16:50:00.000Z' }), tin({ loai: 'bao_ph', gop: 'bao_ph', ...LONG, created_at: '2026-12-23T17:10:00.000Z' })], true);
    assert(d.length === 2 && d[0].ds[0].ten_hv === 'Phạm Bảo Long', String(d.length));
  });
  check('D23b gộp · đã đọc 20 rồi thêm 2 → dòng chưa đọc, 22 HV, giờ của tin mới nhất', () => {
    const cu = Array.from({ length: 20 }, (_, i) => tin({ loai: 'bao_ph', gop: 'bao_ph', ...HV(200 + i, `HV ${i}`), read_at: '2026-12-24T01:30:00.000Z', created_at: '2026-12-24T01:00:00.000Z' }));
    const moi = [0, 1].map((i) => tin({ loai: 'bao_ph', gop: 'bao_ph', ...HV(300 + i, `Mới ${i}`), created_at: `2026-12-24T02:0${i}:00.000Z` }));
    const [d] = gopTin([...moi, ...cu], true);
    assert(d.chuaDoc && d.soHv === 22 && d.luc === '2026-12-24T02:01:00.000Z' && d.ds[0].ten_hv === 'Mới 1', JSON.stringify({ c: d.chuaDoc, n: d.soHv, l: d.luc }));
  });
  check('D23b gộp · gộp tắt (Đã đánh dấu) hoặc tin không có khoá gộp → mỗi tin một dòng; xếp đúng theo giờ, chưa đọc không nhảy lên', () => {
    const ds = [tin({ loai: 'bao_ph', gop: 'bao_ph', ...HAN }), tin({ loai: 'bao_ph', gop: 'bao_ph', ...LONG })];
    assert(gopTin(ds, false).length === 2, 'gop = false');
    const d = gopTin([tin({ created_at: '2026-12-24T00:00:00.000Z' }), tin({ created_at: '2026-12-24T03:00:00.000Z', read_at: 'x' })], true);
    assert(d.length === 2 && !d[0].chuaDoc && d[1].chuaDoc, 'theo giờ');
  });
  check('D23b gộp · hai người xem cùng dữ liệu cho cùng khoá dòng (dòng đang trải giữ nguyên khi có tin mới)', () => {
    const a = tin({ loai: 'bao_ph', gop: 'bao_ph', ...HAN }), b = tin({ loai: 'bao_ph', gop: 'bao_ph', ...LONG });
    assert(gopTin([a], true)[0].khoa === gopTin([b, a], true)[0].khoa, 'khoá đổi khi thêm tin');
  });
  check('D23b gộp · 250 tin chưa đọc không vỡ', () => {
    const d = gopTin(Array.from({ length: 250 }, (_, i) => tin({ loai: 'giao', cua_ban: 1, ...HV(i, `HV ${i}`) })), true);
    assert(d.length === 250 && d.every((x: any) => x.chuaDoc), String(d.length));
  });

  // ---------------------------------------------------------------- cauDong: tin của bạn
  const cb = (loai: string, o: Record<string, unknown>) => tin({ loai, cua_ban: 1, ...o });
  bang('giao', [cb('giao', { ...HAN, ...MQ, lop: 'FT 214', title: 'Việc mới · Ghi kết quả meeting · Trần Gia Hân · hạn 24/12' })], '**Minh Quân** giao bạn | Ghi kết quả meeting · Trần Gia Hân | FT 214 · hạn hôm nay(hom-nay)', 'cong/nhan');
  bang('giao, hạn có giờ hôm nay', [cb('giao', { ...HAN, ...MQ, title: 'Việc mới · Ghi kết quả meeting · Trần Gia Hân', body: 'hạn 17:00 24/12/26' })], '**Minh Quân** giao bạn | Ghi kết quả meeting · Trần Gia Hân | hạn 17:00 hôm nay(hom-nay)');
  bang('giao, không rõ người giao', [cb('giao', { ...HAN, title: 'Việc mới · Ghi kết quả meeting · Trần Gia Hân' })], 'Việc mới | Ghi kết quả meeting · Trần Gia Hân');
  bang('viec_moi', [cb('viec_moi', { ...ANH, ...MQ, lop: 'FT 214', han: '2026-12-26', title: 'Việc mới · Trao đổi với PH · Vũ Đức Anh' })], 'Việc mới | Trao đổi với PH · Vũ Đức Anh | FT 214 · hạn 26/12/26', 'cong/nhan');
  bang('viec_moi, hạn đã qua', [cb('viec_moi', { ...ANH, han: '2026-12-23', title: 'Việc mới · Trao đổi với PH · Vũ Đức Anh' })], 'Việc mới | Trao đổi với PH · Vũ Đức Anh | hạn 23/12/26(qua)');
  bang('den_luot', [cb('den_luot', { ...HAN, title: 'Đến lượt bạn · Kết quả meeting · Trần Gia Hân' })], 'Đến lượt bạn | Kết quả meeting · Trần Gia Hân', 'cong/nhan');
  bang('den_luot, chốt', [cb('den_luot', { title: 'Bạn sẽ chốt: Meeting lớp FT 214' })], 'Đến lượt bạn | Meeting lớp FT 214');
  bang('con_xong', [cb('con_xong', { ...LONG, title: 'Mọi việc con đã xong · SOS 2 · Phạm Bảo Long' })], 'Việc con đã xong | SOS 2 · Phạm Bảo Long', 'cong/nhan');
  bang('xin_han', [cb('xin_han', { ...HAN, ...LP, title: 'Đề nghị hạn mới · Ghi kết quả meeting · Trần Gia Hân', body: 'PH bận tuần này' })], '**Lan Phương** đề nghị hạn mới | Ghi kết quả meeting · Trần Gia Hân |  | «PH bận tuần này»');
  bang('qua_han_toi', [cb('qua_han_toi', { ...HAN, title: 'Quá hạn · Gọi PH · Trần Gia Hân' })], 'Quá hạn từ hôm nay | Gọi PH · Trần Gia Hân', 'dong_ho/do');
  bang('hv_vao', [cb('hv_vao', { ...NAM, lop: 'FT 214', kind: 'transfer_in', title: 'Hoàng Nhật Nam chuyển vào lớp FT 214', body: 'Từ FT 109 · Học tiếp sau thi' })], 'HV mới vào lớp | Hoàng Nhật Nam | Từ FT 109 · FT 214 · Học tiếp sau thi', 'nguoi/nhan');
  bang('sap_nhan', [cb('sap_nhan', { kind: 'sap_nhan', title: 'Sắp nhận 2 HV vào lớp FT 214', body: 'Từ FT 109 · vào lớp từ W5 DEC', hv: [NAM.hv[0], ANH.hv[0]] })], 'HV sắp chuyển tới | Hoàng Nhật Nam, Vũ Đức Anh | Từ FT 109 · vào FT 214 · W5 DEC', 'nguoi/nhan');
  bang('sap_nhan, tin cũ không có tên', [cb('sap_nhan', { kind: 'sap_nhan', title: 'Sắp nhận 2 HV vào lớp FT 214', body: 'Từ FT 109 · vào lớp từ W5 DEC' })], 'HV sắp chuyển tới | 2 HV | Từ FT 109 · vào FT 214 · W5 DEC');
  const nx = (h: any) => cb('nx_speaking', { ...h, ...MQ, lop: 'FT 118', gop: 'nxs:7:3', kind: 'nhan_xet_speaking', title: `Nhận xét Speaking chấm chéo · ${h.ten_hv} · MT3`, body: 'FT 118 · chấm bởi Minh Quân' });
  bang('nx_speaking một HV', [nx(HAN)], '**Minh Quân** nhận xét Speaking | Trần Gia Hân | FT 118 · MT3', 'bong_bong/nhan');
  bang('nx_speaking nhiều HV', [nx(HAN), nx(LONG)], '**Minh Quân** nhận xét Speaking | 2 HV | FT 118 · MT3');
  const luot = JSON.stringify({ ds: [{ sid: 1, hv: 'Trần Gia Hân', tin: { 'cl-bg:1:2': 'Bàn giao · hạn 28/12' } }, { sid: 2, hv: 'Phạm Bảo Long', tin: { 'cl-bg:1:3': 'Bàn giao · hạn 28/12' } }] });
  bang('chuyen_luot', [cb('chuyen_luot', { kind: 'cl_luot', title: 'Chuyển lớp · 2 HV', body: luot })], 'Việc mới | Chuyển lớp · 2 HV', 'cong/nhan');
  bang('chuyen_luot, chỉ để biết', [tin({ loai: 'chuyen_luot', kind: 'cl_luot', title: 'Chuyển lớp · 2 HV', body: luot })], '**2 HV** chuyển lớp');
  bang('khan', [cb('khan', { ...HAN, ...MQ, title: 'Khẩn cấp · Gọi PH · Trần Gia Hân' })], '**Minh Quân** đặt Khẩn cấp | Gọi PH · Trần Gia Hân', 'tia/do');
  bang('nhac_ten', [cb('nhac_ten', { ...LONG, ...LP, title: 'Lan Phương nhắc bạn trong bình luận · SOS · Phạm Bảo Long', body: 'Chị xem lại phần Writing giúp em nhé.' })], '**Lan Phương** nhắc bạn | SOS · Phạm Bảo Long |  | «Chị xem lại phần Writing giúp em nhé.»', 'a_cong/nhan');
  const bl = (o: any) => cb('binh_luan', { ...TUNG, gop: 'bl:case:5', lop: 'FT 118', ...o });
  bang('binh_luan trả lời', [bl({ ...LP, title: 'Lan Phương trả lời bình luận · Case · Đỗ Thanh Tùng', body: 'Em đã hẹn PH.' })], '**Lan Phương** trả lời bạn | Case · Đỗ Thanh Tùng | FT 118 | «Em đã hẹn PH.»', 'bong_bong/nhan');
  bang('binh_luan, tên rất dài', [bl({ boi: 9, ten_boi: 'Nguyễn Hoàng Phương Quỳnh Anh', title: 'Nguyễn Hoàng Phương Quỳnh Anh bình luận · Case · Đỗ Thanh Tùng', body: 'Ok' })], '**Nguyễn Hoàng Phương Quỳnh Anh** bình luận | Case · Đỗ Thanh Tùng | FT 118 | «Ok»');
  const baBl = [bl({ ...TH, title: 'Thu Hà bình luận · Case · Đỗ Thanh Tùng' }), bl({ ...LP, title: 'Lan Phương bình luận · Case · Đỗ Thanh Tùng' }), bl({ ...TH, title: 'Thu Hà bình luận · Case · Đỗ Thanh Tùng' })];
  bang('binh_luan nhiều', baBl, '**3 bình luận** mới | Case · Đỗ Thanh Tùng | Thu Hà và 1 người khác · FT 118');
  check('D23b · bình luận và đợt Báo cáo PH không trải', () => { assert(!gopTin(baBl, true)[0].traiDuoc, 'bình luận'); assert(!gopTin([tin({ loai: 'bc_ph_dot', gop: 'x' }), tin({ loai: 'bc_ph_dot', gop: 'x' })], true)[0].traiDuoc, 'đợt'); });
  bang('yc_kq từ chối', [cb('yc_kq', { ...ANH, ...MQ, kind: 'duyet_tu_choi', title: 'Yêu cầu Hạ bậc vi phạm · Vũ Đức Anh · Bị từ chối: Chưa đủ 4 tuần.' })], '**Minh Quân** từ chối yêu cầu | Hạ bậc vi phạm · Vũ Đức Anh |  | «Chưa đủ 4 tuần.»', 'quay/do');
  bang('yc_kq duyệt', [cb('yc_kq', { ...ANH, ...MQ, kind: 'duyet_ket_qua', title: 'Yêu cầu Hạ bậc vi phạm · Vũ Đức Anh · Đã duyệt' })], '**Minh Quân** đã duyệt yêu cầu | Hạ bậc vi phạm · Vũ Đức Anh', 'xong/la');
  bang('yc_kq trả lời', [cb('yc_kq', { ...ANH, ...MQ, kind: 'duyet_ket_qua', title: 'Yêu cầu Hỏi Head · Vũ Đức Anh · Đã trả lời: Giữ nguyên' })], '**Minh Quân** trả lời yêu cầu | Hỏi Head · Vũ Đức Anh |  | «Giữ nguyên»');
  bang('yc_kq khác giữ nguyên chữ đầu', [cb('yc_kq', { ...ANH, kind: 'duyet_ket_qua', title: 'Head đã huỷ, đang chờ duyệt lại · Hạ bậc vi phạm · Vũ Đức Anh' })], 'Head đã huỷ, đang chờ duyệt lại | Hạ bậc vi phạm · Vũ Đức Anh');
  bang('tra_lai', [cb('tra_lai', { ...HAN, ...MQ, kind: 'tra_lai_vi_pham', lop: 'FT 118', han: '2026-12-26', title: 'Vi phạm bị trả lại · Trần Gia Hân · hạn 26/12', body: 'Bổ sung bằng chứng' })], '**Minh Quân** trả lại vi phạm | Trần Gia Hân | FT 118 · hạn 26/12/26 | «Bổ sung bằng chứng»', 'quay/do');
  bang('da_sua_vp', [cb('da_sua_vp', { ...HAN, ...LP, kind: 'tra_lai_vi_pham', title: 'GV đã sửa · Trần Gia Hân · Lan Phương', body: 'Không nộp BTVN' })], '**Lan Phương** đã sửa vi phạm | Trần Gia Hân |  | «Không nộp BTVN»', 'xong/la');
  bang('da_sua_vp, đã xoá', [cb('da_sua_vp', { ...HAN, ...LP, kind: 'tra_lai_vi_pham', title: 'GV đã xoá vi phạm · Trần Gia Hân' })], '**Lan Phương** đã xoá vi phạm | Trần Gia Hân');
  bang('sos', [cb('sos', { ...TUNG, kind: 'sos', lop: 'FT 118', han: '2026-12-23', title: 'SOS 1 · Đỗ Thanh Tùng', body: 'MT3' })], '**SOS 1** | Đỗ Thanh Tùng | FT 118 · MT3 · hạn 23/12/26(qua)', 'tam_giac/do');
  bang('sos không có mức: câu không đậm', [cb('sos', { ...TUNG, kind: 'sos', title: 'Xác nhận Case Writing · Đỗ Thanh Tùng' })], 'Xác nhận Case Writing | Đỗ Thanh Tùng');
  bang('xu_ly_vp', [cb('xu_ly_vp', { ...HAN, ...LP, kind: 'discipline', title: 'Yêu cầu xử lý · Trần Gia Hân · BTVN · Lan Phương ghi · trước 26/12/2026' })], 'Cần xử lý vi phạm | BTVN · Trần Gia Hân | Lan Phương · hạn 26/12/26', 'tam_giac/do');
  bang('head_duyet', [cb('head_duyet', { ...HAN, kind: 'yt_da_duyet', han: '2026-12-28', title: 'Head đã duyệt Report 1 · Trần Gia Hân · ghi "Đã thực hiện"' })], 'Head đã duyệt | RP 1.1 · Trần Gia Hân | hạn 28/12/26', 'xong/la');
  bang('tinh_hinh hỏi', [cb('tinh_hinh', { ...HAN, ...TH, title: 'TVV hỏi tình hình học tập · Trần Gia Hân · hạn 26/12' })], '**Thu Hà** hỏi tình hình học tập | Trần Gia Hân | hạn 26/12/26', 'hoi/nhan');
  bang('tinh_hinh trả lời', [cb('tinh_hinh', { ...HAN, ...LP, title: 'GVCN đã trả lời tình hình học tập · Trần Gia Hân' })], '**Lan Phương** trả lời tình hình học tập | Trần Gia Hân');
  bang('lam_lai_bg', [cb('lam_lai_bg', { ...HAN, kind: 'lam_lai_ban_giao', lop: 'FT 118', title: 'Cần làm lại bàn giao · Trần Gia Hân · FT 118', body: 'Head đổi lộ trình' })], 'Cần làm lại bàn giao | Trần Gia Hân | FT 118 | «Head đổi lộ trình»', 'quay/do');
  bang('loi_may', [cb('loi_may', { kind: 'phan_cong_loi', title: 'Chưa đổi được phân công FT 118: lớp đã kết thúc' })], 'Chưa làm được | Chưa đổi được phân công FT 118: lớp đã kết thúc', 'tam_giac/do');
  bang('loi_may, máy tự duyệt: không lặp "chưa làm"', [cb('loi_may', { kind: 'duyet_ket_qua', title: 'Chưa làm theo được: Tuần vào lớp W1 OCT đã qua · Đề xuất chuyển lớp · Trần Gia Hân' })], 'Chưa làm được | Tuần vào lớp W1 OCT đã qua · Đề xuất chuyển lớp · Trần Gia Hân');
  bang('cho_duyet', [cb('cho_duyet', { ...ANH, ...LP, lop: 'FT 214', title: 'Việc mới · Duyệt Hạ bậc vi phạm · Vũ Đức Anh' })], '**Lan Phương** chờ duyệt | Hạ bậc vi phạm · Vũ Đức Anh | FT 214', 'cong/nhan');
  bang('sap_gio', [cb('sap_gio', { ...HAN, lop: 'FT 214', han: '2026-12-24', dedup_key: 'sap-gio:bao_ph:5:2026-12-24T10:30', title: 'Trao đổi với PH · Trần Gia Hân' })], 'Sắp tới giờ hạn | Trao đổi với PH · Trần Gia Hân | FT 214 · hạn 10:30 hôm nay(hom-nay)', 'dong_ho/vang');
  bang('sap_gio, giờ đã qua', [cb('sap_gio', { ...HAN, han: '2026-12-24', dedup_key: 'sap-gio:bao_ph:5:2026-12-24T09:00', title: 'Trao đổi với PH · Trần Gia Hân' })], 'Sắp tới giờ hạn | Trao đổi với PH · Trần Gia Hân | hạn 09:00 hôm nay(qua)');

  // ---------------------------------------------------------------- cauDong: để biết
  const db = (loai: string, o: Record<string, unknown>) => tin({ loai, gop: loai, ...o });
  const ph = (h: any, o = {}) => db('bao_ph', { ...h, ...TH, lop: 'FT 214', title: `Có kết quả · Trao đổi với PH · Vi phạm · Report 1 · ${h.ten_hv}`, body: 'PH đã nhận thông tin', ...o });
  bang('bao_ph một HV', [ph(HAN)], '**Trần Gia Hân** đã trao đổi với PH |  | Thu Hà · FT 214', 'xong/la');
  bang('bao_ph gộp', [ph(HAN), ph(LONG)], '**2 HV** đã trao đổi với PH |  | Thu Hà · FT 214', 'xong/la');
  const xg = (h: any, o = {}) => db('xong', { ...h, ...TH, lop: 'FT 214', title: `Xong · CVXL nhận thông tin · ${h.ten_hv}`, ...o });
  bang('xong một', [xg(HAN)], '**CVXL nhận thông tin** đã xong |  | Thu Hà · Trần Gia Hân · FT 214', 'xong/la');
  bang('xong gộp đếm việc', [xg(HAN), xg(HAN), xg(LONG, { lop: 'FT 118', ...MQ })], '**3 việc** đã xong |  | 2 người · 2 lớp');
  bang('dung một', [db('dung', { ...HAN, ...TH, lop: 'FT 214', title: 'Dừng hẳn · Trao đổi với PH · Trần Gia Hân' })], '**Trao đổi với PH** đã dừng |  | Thu Hà · Trần Gia Hân · FT 214', 'dung/vang');
  bang('doi_nguoi gộp', [db('doi_nguoi', { ...HAN, title: 'Đổi người phụ trách · Gọi PH · Trần Gia Hân' }), db('doi_nguoi', { ...LONG, title: 'Đổi người phụ trách · Gọi PH · Phạm Bảo Long' })], '**2 việc** đổi người phụ trách', 'doi/nhan');
  bang('hop_kq một', [db('hop_kq', { ...LONG, ...LP, lop: 'FT 118', title: 'Có kết quả · Meeting phụ huynh · Phạm Bảo Long' })], '**Meeting phụ huynh** đã có kết quả |  | Lan Phương · Phạm Bảo Long · FT 118', 'lich/nhan');
  bang('hop_kq gộp', [db('hop_kq', { ...LONG }), db('hop_kq', { ...HAN })], '**2 meeting** đã có kết quả');
  bang('hop_doi gộp', [db('hop_doi', { ...LONG }), db('hop_doi', { ...HAN })], '**2 meeting** đổi lịch');
  bang('hop_huy gộp', [db('hop_huy', { ...LONG }), db('hop_huy', { ...HAN })], '**2 meeting** đã huỷ');
  const qh = (h: any) => db('qua_han', { ...h, kind: 'qua_han', title: `Việc quá hạn ≥ 7 ngày · ${h.ten_hv}`, body: 'Việc vẫn của người giữ — đã vào Đang theo dõi của bạn.' });
  bang('qua_han gộp', [qh(HAN), qh(LONG)], '**2 việc** quá hạn, đã vào Đang theo dõi', 'dong_ho/do');
  bang('qua_han ở tab Đang theo dõi', [qh(HAN), qh(LONG)], '**2 việc** quá hạn', undefined, true);
  bang('qua_han một', [qh(HAN)], '**Trần Gia Hân** có việc quá hạn, đã vào Đang theo dõi');
  bang('qua_han tự đóng giữ nguyên chữ', [db('qua_han', { gop: null, kind: 'qua_han', dedup_key: 'qua-han-30:1', title: '4 việc quá hạn > 30 ngày đã tự đóng', body: 'Giữ lịch sử' })], '4 việc quá hạn > 30 ngày đã tự đóng');
  const vp = (h: any, o = {}) => db('vi_pham', { ...h, ...LP, lop: 'FT 118', kind: 'discipline_de_biet', title: `Vi phạm mới · ${h.ten_hv} · Thiếu BTVN · Lan Phương ghi`, ...o });
  bang('vi_pham gộp', [vp(LONG), vp(HAN), vp(ANH)], '**3 vi phạm** mới |  | Lan Phương · FT 118', 'tam_giac/do');
  bang('vi_pham một', [vp(LONG)], '**Phạm Bảo Long** có vi phạm mới |  | Thiếu BTVN · Lan Phương · FT 118');
  const nn = (h: any) => vp(h, { title: `Nhắc nhở mới · ${h.ten_hv} · đã vào Lần 2` });   // Đợt 18 (N384)
  bang('nhắc nhở mới đã vào lần xử lý', [nn(LONG)], '**Phạm Bảo Long** có nhắc nhở mới |  | đã vào Lần 2 · Lan Phương · FT 118');
  bang('nhắc nhở mới gộp', [nn(LONG), nn(HAN)], '**2 nhắc nhở** mới |  | Lan Phương · FT 118');
  bang('nhắc nhở lẫn vi phạm', [nn(LONG), vp(HAN)], '**2 vi phạm** mới |  | Lan Phương · FT 118');
  bang('vi_pham ghi cả lô trong một tin', [vp(LONG, { hv: [LONG.hv[0], HAN.hv[0]] })], '**2 vi phạm** mới |  | Lan Phương · FT 118');
  bang('vp_doi một', [db('vp_doi', { ...LONG, ...LP, kind: 'discipline_de_biet', title: 'Không xử lý vi phạm · Phạm Bảo Long · Thiếu BTVN', body: 'đã nhắc nhở' })], '**Phạm Bảo Long** có vi phạm đã đổi |  | GVCN không xử lý · Lan Phương | «đã nhắc nhở»', 'quay/vang');
  /* Tin gắn với LỚP (không gắn một HV): máy chủ không trả `lop`, lớp nằm trong tiêu đề — chữ đúng như chỗ gửi (`lenhChuyen.ts`, `intake.ts`, `tuyenLe.ts`). */
  const LOP = { entity_type: 'class', entity_id: 9, student_id: null, ten_hv: null, lop: null }, hv = (...ds: any[]) => ds.map((x) => x.hv[0]);
  bang('khong_toi: lớp trong tiêu đề', [db('khong_toi', { ...LOP, ...MQ, hv: hv(LONG), title: 'Phạm Bảo Long không chuyển tới lớp MB FT 102 nữa', body: 'Từ MB FT 101' })], '**Phạm Bảo Long** không chuyển tới nữa |  | Minh Quân · MB FT 102');
  bang('tvv_moi: một lô thêm HV', [db('tvv_moi', { ...LOP, ...MQ, hv: hv(LONG, HAN, ANH), title: 'HV mới về bạn · 3 HV · MB FT 102' })], '**3 HV** mới về bạn |  | Minh Quân · MB FT 102');
  bang('hv_moi_lop: một HV', [db('hv_moi_lop', { ...LOP, ...MQ, hv: hv(LONG), title: 'HV mới · Phạm Bảo Long · MB FT 102' })], '**Phạm Bảo Long** mới vào lớp |  | Minh Quân · MB FT 102');
  bang('hv_moi_lop: đã nhận', [db('hv_moi_lop', { ...LOP, ...MQ, kind: 'sap_nhan', hv: hv(LONG, HAN, ANH), title: 'Đã nhận 3 HV vào lớp MB FT 102', body: 'Từ MB FT 101 · vào lớp từ hôm nay' })], '**3 HV** mới vào lớp |  | Minh Quân · MB FT 102');
  bang('tin cũ giữ nguyên chữ: lớp đã có trong câu thì không lặp', [db('hv_moi_lop', { ...LOP, kind: 'sap_nhan', hv: null, title: 'Đã nhận 1 HV vào lớp MB FT 102' })], 'Đã nhận 1 HV vào lớp MB FT 102');
  bang('hai lớp trong một dòng thì đếm lớp', [db('khong_toi', { ...LOP, ...MQ, hv: hv(LONG), title: 'Phạm Bảo Long không chuyển tới lớp MB FT 102 nữa' }), db('khong_toi', { ...LOP, ...MQ, hv: hv(HAN), title: 'Trần Gia Hân không chuyển tới lớp MB FT 103 nữa' })], '**2 HV** không chuyển tới nữa |  | Minh Quân · 2 lớp');
  bang('hv_moi_lop gộp', [db('hv_moi_lop', { ...LONG, ...MQ, lop: 'FT 214' }), db('hv_moi_lop', { ...HAN, ...MQ, lop: 'FT 214' })], '**2 HV** mới vào lớp |  | Minh Quân · FT 214', 'nguoi/nhan');
  for (const [loai, sau, dau] of [['nghi_hoc', 'nghỉ học', 'dung/do'], ['tam_dung', 'tạm dừng', 'dung/vang'], ['quay_lai', 'quay lại học', 'nguoi/la'], ['hoc_tiep', 'học tiếp', 'nguoi/nhan'], ['co_bg', 'đã có bàn giao', 'thu_muc/nhan'],
    ['tvv_moi', 'mới về bạn', 'nguoi/nhan'], ['khong_toi', 'không chuyển tới nữa', 'doi/nhan']] as const) {
    bang(`${loai} một`, [db(loai, { ...NAM, ...TH, lop: 'FT 214', title: `x · Hoàng Nhật Nam` })], `**Hoàng Nhật Nam** ${sau} |  | Thu Hà · FT 214`, dau);
    bang(`${loai} gộp`, [db(loai, { ...NAM }), db(loai, { ...HAN })], `**2 HV** ${sau}`, dau);
  }
  bang('case_dong một', [db('case_dong', { ...LONG, ...MQ, lop: 'FT 118', kind: 'case_dong_gv', title: 'Minh Quân đã đóng Case Speaking của Phạm Bảo Long' })], '**Phạm Bảo Long** đã đóng Case |  | Minh Quân · FT 118', 'thu_muc/la');
  bang('case_dong gộp', [db('case_dong', LONG), db('case_dong', LONG)], '**2 Case** đã đóng');
  bang('bc_ph_dot thiếu', [db('bc_ph_dot', { kind: 'bc_ph_dot', title: 'Báo cáo PH · MT3 · W4 DEC: 5 lớp thiếu', body: 'FT 1, FT 2 +3 lớp' })], '**5 lớp** còn thiếu Báo cáo PH |  | MT3 · W4 DEC', 'dong_ho/do');
  for (const c of ['Báo cáo Checkpoint · Tháng 12', 'Báo cáo Checkpoint tháng 12']) bang(`bc_ph_dot ${c}`, [db('bc_ph_dot', { kind: 'bc_ph_dot', title: `${c}: 5 lớp thiếu` })], '**5 lớp** còn thiếu Báo cáo PH |  | Báo cáo Checkpoint tháng 12', 'dong_ho/do');
  bang('bc_ph_dot đủ', [db('bc_ph_dot', { kind: 'bc_ph_dot', title: 'Báo cáo PH · MT3 · W4 DEC: đủ 8 / 8 lớp' })], 'Báo cáo PH đủ **8/8 lớp** |  | MT3 · W4 DEC', 'xong/la');
  bang('bc_ph_han', [db('bc_ph_han', { gop: null, kind: 'bc_ph_han', lop: 'FT 118', title: 'Báo cáo PH FT 118: hạn sớm hơn, 26/12/26', body: 'MT3 · trước là 30/12/26 · còn 4 HV' })], '**Hạn Báo cáo PH** sớm hơn |  | FT 118 · hạn 26/12/26 · MT3 · trước là 30/12/26 · còn 4 HV', 'dong_ho/vang');
  const vang = { soEm: 4, lop: 'FT 118', tuan: '2026-12-21', em: [1, 2, 3, 4].map((i) => ({ ten: `Em ${i}`, mt: 3, kn: ['listening'], huy: i === 4, tuanMoi: i === 4 ? null : '2026-12-28', luc: null })) };
  bang('vang_test', [db('vang_test', { gop: null, kind: 'vang_lop', title: '4 HV vắng · FT 118', body: JSON.stringify(vang) })], '**4 HV** vắng Test, 3 đã dời lịch, 1 đã huỷ |  | FT 118 · W4 DEC', 'nguoi_bo/vang');
  bang('cam_xuc', [db('cam_xuc', { ...LONG, gop: null, title: 'Thu Hà và 2 người khác đã thả cảm xúc · SOS · Phạm Bảo Long' })], '**Thu Hà** và 2 người khác thả cảm xúc |  | SOS · Phạm Bảo Long', 'tim/nhan');
  bang('cam_xuc một người', [db('cam_xuc', { ...LONG, gop: null, title: 'Thu Hà đã thả cảm xúc · SOS · Phạm Bảo Long' })], '**Thu Hà** thả cảm xúc |  | SOS · Phạm Bảo Long');
  bang('sua_xong', [db('sua_xong', { ...HAN, ...TH, gop: null, title: 'Thu Hà đã sửa kết quả · Trao đổi với PH · Trần Gia Hân' })], '**Thu Hà** đã sửa kết quả |  | Trao đổi với PH · Trần Gia Hân', 'quay/nhan');
  bang('khac giữ nguyên tiêu đề', [tin({ title: 'Head tự duyệt · Không cần theo dõi · Trần Gia Hân', ...HAN })], 'Head tự duyệt · Không cần theo dõi · Trần Gia Hân');

  check('D23b · loại nào cũng ra câu không trống, kể cả tin cũ thiếu tên HV và thân JSON hỏng', () => {
    const LOAI = ['giao', 'viec_moi', 'den_luot', 'con_xong', 'xin_han', 'qua_han_toi', 'hv_vao', 'sap_nhan', 'nx_speaking', 'chuyen_luot', 'khan', 'nhac_ten', 'binh_luan', 'yc_kq', 'tra_lai', 'da_sua_vp', 'sos', 'xu_ly_vp', 'head_duyet', 'tinh_hinh',
      'lam_lai_bg', 'loi_may', 'cho_duyet', 'sap_gio', 'bao_ph', 'xong', 'dung', 'doi_nguoi', 'hop_kq', 'hop_doi', 'hop_huy', 'qua_han', 'vi_pham', 'vp_doi', 'hv_moi_lop', 'nghi_hoc', 'tam_dung', 'quay_lai', 'case_dong', 'hoc_tiep', 'co_bg', 'bc_ph_dot',
      'bc_ph_han', 'tvv_moi', 'khong_toi', 'vang_test', 'cam_xuc', 'sua_xong', 'khac', 'loai_chua_biet'];
    for (const loai of LOAI) for (const cua_ban of [0, 1]) for (const kind of ['giao_viec', 'cl_luot', 'vang_lop']) {
      const [d] = gopTin([tin({ loai, cua_ban, kind, title: 'Một tin cũ', body: '{hỏng' })], true), c = cauDong(d, NAY, GIO);
      const ca = c.dau.map((x: any) => x.chu).join('').trim();
      assert(ca && !/undefined|null|NaN|\{/.test(ca) && c.bieuTuong, `${loai}/${cua_ban}/${kind}: "${ca}"`);
      assert(JSON.stringify([c.dau, c.viec]).includes('Một tin cũ') || !d.cuaBan || ['sap_nhan', 'chuyen_luot'].includes(loai), `${loai}/${cua_ban}: mất chữ của tin ("${ca}" · ${c.viec})`);
    }
  });

  check('B1 (N429) lopGon · nhiều tin cùng hiện: mã lớp sau dòng nhỏ; nhiều lớp hoặc câu đã có lớp thì không', () => {
    const lop = (ds: any[]) => { const [d] = gopTin(ds, true); return lopGon(d, cauDong(d, NAY, GIO)); };
    const sos = (h: any, o = {}) => cb('sos', { ...h, kind: 'sos', lop: 'FT 118', title: `SOS 3 · ${h.ten_hv}`, ...o });
    assert(lop([sos(TUNG)]) === 'FT 118', `SOS một HV: ${lop([sos(TUNG)])}`);
    assert(lop([sos(TUNG, { lop: null })]) === null, 'tin không có lớp');
    assert(lop([ph(HAN), ph(LONG, { lop: 'FT 118' })]) === null, 'tin gộp hai lớp');
    assert(lop([tin({ lop: 'FT 118', title: 'Phân công FT 118 đã đổi' })]) === null, 'câu đã có mã lớp');
  });

  // ---------------------------------------------------------------- hàng khi trải, giờ
  check('D23b trải · mỗi tin một hàng: tên HV, phần còn lại của việc', () => {
    const r = hangTrai(gopTin([ph(HAN), ph(LONG)], true)[0]);
    assert(r.length === 2 && r.some((x: any) => x.ten === 'Trần Gia Hân' && x.chu === 'Vi phạm · RP 1.1'), JSON.stringify(r.map((x: any) => [x.ten, x.chu])));
    const v = hangTrai(gopTin([vp(LONG), vp(HAN)], true)[0]);
    assert(v.every((x: any) => x.chu === 'Thiếu BTVN'), JSON.stringify(v.map((x: any) => x.chu)));
  });
  check('D23b trải · tin TVV đã báo PH: hàng từng HV chỉ còn nội dung, không lặp câu đầu; dòng một HV không đổi', () => {
    const bao = (h: any, x: string, o = {}) => ph(h, { title: `TVV đã báo PH ${x} · ${h.ten_hv}`, ...o });
    const chu = (...ds: any[]) => hangTrai(gopTin(ds, true)[0]).map((x: any) => x.chu).sort().join(' | ');
    assert(chu(bao(HAN, 'vi phạm · RP 1.1'), bao(LONG, 'tình hình học tập')) === 'Tình hình học tập | Vi phạm · RP 1.1', chu(bao(HAN, 'vi phạm · RP 1.1'), bao(LONG, 'tình hình học tập')));
    assert(chu(bao(HAN, 'vi phạm · RP 1.1, RP 1.2'), bao(LONG, 'vi phạm · WL 1', { lop: 'FT 118' })) === 'Vi phạm · RP 1.1, RP 1.2 · FT 214 | Vi phạm · WL1 · FT 118', 'khác lớp');
  });
  bang('bao_ph một HV, tin TVV đã báo PH', [ph(HAN, { title: `TVV đã báo PH vi phạm · RP 1.1 · ${HAN.ten_hv}` })], '**Trần Gia Hân** đã trao đổi với PH |  | Thu Hà · FT 214', 'xong/la');
  check('D23b trải · khác lớp thì ghi lớp; một tin nhiều HV ra nhiều hàng, chỉ hàng đầu có nút đánh dấu', () => {
    const r = hangTrai(gopTin([xg(HAN), xg(LONG, { lop: 'FT 118' })], true)[0]);
    assert(r.some((x: any) => x.chu === 'CVXL nhận thông tin · FT 118'), JSON.stringify(r.map((x: any) => x.chu)));
    const v = hangTrai(gopTin([vp(LONG, { hv: [LONG.hv[0], HAN.hv[0]] })], true)[0]);
    assert(v.length === 2 && v[0].dau && !v[1].dau && new Set(v.map((x: any) => x.khoa)).size === 2, JSON.stringify(v.map((x: any) => [x.ten, x.dau])));
  });
  check('D23b trải · tin vắng Test và lượt chuyển lớp trải từng HV từ thân tin', () => {
    const [d] = gopTin([db('vang_test', { gop: null, kind: 'vang_lop', title: 'x', body: JSON.stringify(vang) })], true);
    const r = hangTrai(d);
    assert(d.traiDuoc && r.length === 4 && r[0].chu === 'MT3 · L vắng · đã dời sang W5 DEC' && r[3].chu === 'MT3 · vắng lần 2 · đã huỷ', JSON.stringify(r.map((x: any) => x.chu)));
    const [l] = gopTin([cb('chuyen_luot', { kind: 'cl_luot', title: 'Chuyển lớp · 2 HV', body: luot })], true);
    assert(l.traiDuoc && hangTrai(l)[0].chu === 'Bàn giao · hạn 28/12' && l.soHv === 2, JSON.stringify(hangTrai(l)));
  });
  check('D23b giờ · Hôm nay, Hôm qua chỉ giờ; Tuần này kèm thứ; Trước đó dd/mm/yy', () => {
    for (const [iso, mong] of [['2026-12-24T02:32:00Z', '09:32'], ['2026-12-23T09:40:00Z', '16:40'], ['2026-12-22T10:20:00Z', 'Thứ Ba 17:20'], ['2026-12-18T10:20:00Z', '18/12/26']] as const) assert(gioDong(iso, NAY) === mong, `${iso} → ${gioDong(iso, NAY)}`);
  });
}
