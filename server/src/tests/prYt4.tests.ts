/** PHÉP KIỂM PR-YT4 — Ý thức v4: một hàm trạng thái, thang bắt buộc, QL duyệt biện pháp nặng. Harness do `run.ts` truyền vào. */
import type { YThucTestKit } from './yThuc.tests.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrYt4Tests(t: YThucTestKit) {
  const { check, assert } = t;
  const d = await import('../../../shared/domain/index.ts');
  const banChup: any = await import('../loTrinh/banChup.ts');
  console.log('\nPR-YT4 · Ý thức v4');

  // ------------------------------------------------------------------ Task 1 · luật thuần (ngày cố định: 14/09/2026 là Thứ Hai)
  type Xl = { id: number; kind: string; status: any; performedOn: string | null; quyetLuc: string | null };
  const vp = (id: number, occurredOn: string, reportedOn = occurredOn, ghiNhan: string | null = null, xuLy: Xl[] = []) =>
    ({ id, occurredOn, reportedOn, ghiNhan, xuLy } as { id: number; occurredOn: string; reportedOn: string; ghiNhan: string | null; xuLy: Xl[]; boRaTu?: string | null; khoiPhuc?: string | null });
  const n = (homNay: string, mocLop: string | null = null, tamDung = false, them: { dangDi?: boolean; xongGanNhat?: string | null } = {}) => ({ homNay, mocLop, tamDung, ...them });
  /* N246: hai vi phạm đầu GVCN đã "Chỉ ghi nhận" — vi phạm thứ 3 làm em chạm ngưỡng → cả ba bắt buộc, hạn theo ngày chạm ngưỡng. */
  const ba = [vp(1, '2026-09-07', '2026-09-07', '2026-09-08'), vp(2, '2026-09-09', '2026-09-09', '2026-09-10'), vp(3, '2026-09-15')];
  const tt = (ds: ReturnType<typeof vp>[], id: number, nn: ReturnType<typeof n>) => {
    const bb = d.batBuocTu(ds);
    return d.trangThaiViPham(ds.find((v) => v.id === id)!, bb.get(id) ?? null, nn);
  };

  check('YT4 (1) · 2 vi phạm trong 2 tuần → không bắt buộc', () => {
    assert(d.batBuocTu(ba.slice(0, 2)).size === 0, 'không bắt buộc');
  });
  check('YT4 (1) · 3 vi phạm (T2, T4 tuần trước + T3 tuần này) → bắt buộc từ ngày ghi vi phạm thứ 3', () => {
    const bb = d.batBuocTu(ba);
    assert(bb.size === 3 && [...bb.values()].every((x) => x === '2026-09-15'), JSON.stringify([...bb]));
  });
  check('YT4 (1) · bắt buộc "dính" (K5-23): 14 ngày sau vẫn Quá hạn, không tự hết khi sang tuần', () => {
    const r = tt(ba, 1, n('2026-09-29'));
    assert(r.t === 'qua_han' && r.lyDoQuaHan === 'xu-ly' && r.quaHanNgay === 10, JSON.stringify(r));
  });
  check('YT4 (1) · vi phạm tuần trước nữa không đếm', () => {
    assert(d.batBuocTu([vp(1, '2026-09-04'), vp(2, '2026-09-09'), vp(3, '2026-09-15')]).size === 0, 'tuần trước nữa');
  });
  check('YT4 (1) · ghi muộn (xảy ra −10 ngày): cửa sổ theo NGÀY GHI, bắt buộc từ ngày ghi muộn', () => {
    const bb = d.batBuocTu([vp(1, '2026-09-16'), vp(2, '2026-09-17'), vp(3, '2026-09-08', '2026-09-18')]);
    assert(bb.size === 3 && bb.get(1) === '2026-09-18', JSON.stringify([...bb]));
  });
  check('YT4 (1) · Đã ghi nhận + đủ 3 → Cần xử lý (M-10, V4-6)', () => {
    const ds = [vp(1, '2026-09-07', '2026-09-07', '2026-09-08'), vp(2, '2026-09-09'), vp(3, '2026-09-15')];
    const r = tt(ds, 1, n('2026-09-16'));
    assert(r.t === 'can_xu_ly' && r.han === '2026-09-19', JSON.stringify(r));
  });
  check('YT4 (1) · lần xử lý xong phủ 2/3 → vi phạm còn lại không bắt buộc', () => {
    const xong: Xl = { id: 9, kind: 'report_1', status: 'done', performedOn: '2026-09-15', quyetLuc: null };
    const ds = [vp(1, '2026-09-07', '2026-09-07', null, [xong]), vp(2, '2026-09-09', '2026-09-09', null, [xong]), vp(3, '2026-09-15')];
    assert(d.batBuocTu(ds).size === 0, 'không bắt buộc');
    assert(tt(ds, 1, n('2026-09-16')).nhan === 'Đã xử lý · RP 1.1', 'nhãn đã xử lý');
  });
  check('YT4 (1) · Chờ QL duyệt không bao giờ Quá hạn; Đã duyệt · chờ thực hiện có hạn ngày quyết + 4', () => {
    const cho = tt([vp(1, '2026-09-01', '2026-09-01', null, [{ id: 9, kind: 'wl_3', status: 'cho_duyet', performedOn: null, quyetLuc: null }])], 1, n('2026-09-29'));
    assert(cho.t === 'cho_duyet' && cho.nhan === 'Chờ Head duyệt' && cho.han === null, JSON.stringify(cho));
    const duyet = tt([vp(1, '2026-09-01', '2026-09-01', null, [{ id: 9, kind: 'wl_3', status: 'da_duyet', performedOn: null, quyetLuc: '2026-09-10' }])], 1, n('2026-09-16'));
    assert(duyet.t === 'cho_duyet' && duyet.nhan === 'Đã duyệt · chờ thực hiện' && duyet.han === '2026-09-14' && duyet.quaHanNgay === 2, JSON.stringify(duyet));
  });
  check('YT4 (1) · QL từ chối → Cần xử lý từ ngày quyết (V4-10)', () => {
    const ds = [vp(1, '2026-09-01', '2026-09-01', '2026-09-02', [{ id: 9, kind: 'suspension', status: 'tu_choi', performedOn: null, quyetLuc: '2026-09-20' }])];
    assert(d.batBuocTu(ds).get(1) === '2026-09-20', 'từ ngày quyết');
    const r = tt(ds, 1, n('2026-09-22'));
    assert(r.t === 'can_xu_ly' && r.han === '2026-09-24', JSON.stringify(r));
  });
  check('YT4 (1) · hạn = ngày ghi thứ 3 + 4 (tính cả ngày đầu); hôm sau hạn → Quá hạn 1 ngày', () => {
    assert(tt(ba, 3, n('2026-09-19')).t === 'can_xu_ly', 'đúng hạn');
    const r = tt(ba, 3, n('2026-09-20'));
    assert(r.t === 'qua_han' && r.quaHanNgay === 1 && r.nhan === 'Quá hạn 1 ngày', JSON.stringify(r));
  });
  check('YT4 (1) · chuyển lớp (M-08): hạn đặt lại từ ngày vào lớp mới', () => {
    const r = tt(ba, 1, n('2026-09-26', '2026-09-25'));
    assert(r.t === 'can_xu_ly' && r.han === '2026-09-29', JSON.stringify(r));
  });
  check('YT4 (1) · Tạm dừng (T65): không Quá hạn, không hạn', () => {
    const r = tt(ba, 1, n('2026-09-29', null, true));
    assert(r.t === 'can_xu_ly' && r.han === null, JSON.stringify(r));
    assert(tt([vp(1, '2026-09-20')], 1, n('2026-09-29', null, true)).t === 'moi', 'Mới vẫn Mới');
  });
  check('N246 (1) · Chờ GVCN quyết: hạn 5 ngày từ ngày ghi (tính cả ngày đầu); hôm sau hạn → Quá hạn (`xem`)', () => {
    const r = tt([vp(1, '2026-09-08', '2026-09-10')], 1, n('2026-09-14'));
    assert(r.t === 'moi' && r.nhan === 'Chờ xử lý' && r.han === '2026-09-14' && r.lyDoQuaHan === null, JSON.stringify(r));
    const q = tt([vp(1, '2026-09-08', '2026-09-10')], 1, n('2026-09-16'));
    assert(q.t === 'qua_han' && q.lyDoQuaHan === 'xem' && q.quaHanNgay === 2, JSON.stringify(q));
  });
  check('N246 (1) · hạn chờ quyết đặt lại từ max(ngày ghi, Khôi phục, mốc lớp, lần xử lý xong gần nhất); có lần đang đi → không hạn', () => {
    const v = vp(1, '2026-09-08', '2026-09-10');
    assert(d.trangThaiViPham({ ...v, khoiPhuc: '2026-09-20' }, null, n('2026-09-22')).han === '2026-09-24', 'Khôi phục');
    assert(tt([v], 1, n('2026-09-22', '2026-09-21')).han === '2026-09-25', 'mốc lớp');
    assert(tt([v], 1, n('2026-09-22', null, false, { xongGanNhat: '2026-09-19' })).han === '2026-09-23', 'lần xử lý xong gần nhất');
    const di = tt([v], 1, n('2026-09-29', null, false, { dangDi: true }));
    assert(di.t === 'moi' && di.han === null, JSON.stringify(di));
  });
  check('N246 (1) · "Chỉ ghi nhận" hoặc bị lần xử lý bỏ ra → Đã ghi nhận NGAY (bỏ 14 ngày), không hạn', () => {
    const g = tt([vp(1, '2026-09-08', '2026-09-10', '2026-09-11')], 1, n('2026-12-23'));
    assert(g.t === 'da_ghi_nhan' && g.nhan === 'Đã ghi nhận' && g.han === null, JSON.stringify(g));
    const bo = d.trangThaiViPham({ ...vp(1, '2026-09-08', '2026-09-10'), boRaTu: '2026-09-15' }, null, n('2026-09-15'));
    assert(bo.t === 'da_ghi_nhan' && bo.nhan === 'Đã ghi nhận', JSON.stringify(bo));
  });
  check('N246 (1) · luật 3: ngưỡng chạm TRƯỚC ngày ghi nhận (dấu cũ) không sống lại; chờ quyết + chạm ngưỡng → hạn = min(chờ quyết, bắt buộc)', () => {
    const cu = d.trangThaiViPham(vp(1, '2026-09-07', '2026-09-07', '2026-09-20'), '2026-09-15', n('2026-09-22'));
    assert(cu.t === 'da_ghi_nhan', `ghi nhận sau ngưỡng: ${JSON.stringify(cu)}`);
    const ds = [vp(1, '2026-09-07'), vp(2, '2026-09-09', '2026-09-09', '2026-09-10'), vp(3, '2026-09-15')];
    const r1 = tt(ds, 1, n('2026-09-16'));
    assert(r1.t === 'qua_han' && r1.han === '2026-09-11' && r1.quaHanNgay === 5 && r1.lyDoQuaHan === 'xu-ly', `chờ quyết quá hạn trước ngưỡng: ${JSON.stringify(r1)}`);
    assert(tt(ds, 3, n('2026-09-16')).han === '2026-09-19', 'vi phạm làm chạm ngưỡng: hạn bắt buộc');
  });
  check('YT4 (1) · chuoiThang: lớp thường FOU → BE → ELE liền nhau một chuỗi (Q-C)', () => {
    const c = [{ id: 1, seq: 1, route: null, status: 'completed' }, { id: 2, seq: 2, route: null, status: 'completed' }, { id: 3, seq: 3, route: null, status: 'active' }];
    assert(d.chuoiThang(c, 3).join() === '1,2,3', d.chuoiThang(c, 3).join());
  });
  check('YT4 (1) · chuoiThang: FT → lớp thường và FT → FT gãy chuỗi (giữ như cũ — N36 chỉ đổi chiều lớp thường → FT)', () => {
    const c = [{ id: 1, seq: 1, route: 'LT1', status: 'completed' }, { id: 2, seq: 2, route: null, status: 'active' }];
    assert(d.chuoiThang(c, 2).join() === '2' && d.chuoiThang(c, 1).join() === '1', 'FT gãy chuỗi');
    const ft = [{ id: 5, seq: 1, route: 'LT1', status: 'completed' }, { id: 6, seq: 2, route: 'LT2', status: 'active' }];
    assert(d.chuoiThang(ft, 6).join() === '6', 'LT2 riêng');
  });
  check('YT4 (1) · chuoiThang: nghỉ học (abandoned) rồi quay lại → chuỗi mới', () => {
    const c = [{ id: 1, seq: 1, route: null, status: 'abandoned' }, { id: 2, seq: 2, route: null, status: 'active' }];
    assert(d.chuoiThang(c, 2).join() === '2' && d.chuoiThang(c, 1).join() === '1', d.chuoiThang(c, 2).join());
  });
  /* N36 (chủ SP 05/11): lớp thường → lớp thường / FT mặc định GIỮ bậc; chỉ gãy khi lộ trình mới có cờ Reset bậc. */
  check('N36 · chuoiThang: lớp thường → FT nối tiếp (giữ bậc); FT rồi về lớp thường gãy', () => {
    const c = [{ id: 1, seq: 1, route: null, status: 'completed' }, { id: 2, seq: 2, route: null, status: 'completed' }, { id: 3, seq: 3, route: 'LT1', status: 'completed' },
      { id: 4, seq: 4, route: null, status: 'active' }];
    assert(d.chuoiThang(c, 3).join() === '1,2,3' && d.chuoiThang(c, 2).join() === '1,2,3', d.chuoiThang(c, 3).join());
    assert(d.chuoiThang(c, 4).join() === '4', `FT → lớp thường gãy: ${d.chuoiThang(c, 4).join()}`);
  });
  check('N36 · chuoiThang: cờ Reset bậc gãy chuỗi ở chính lộ trình có cờ — LT → FT và LT → LT', () => {
    const ft = [{ id: 1, seq: 1, route: null, status: 'completed' }, { id: 2, seq: 2, route: 'LT1', status: 'active', resetBac: true }];
    assert(d.chuoiThang(ft, 2).join() === '2' && d.chuoiThang(ft, 1).join() === '1', d.chuoiThang(ft, 2).join());
    const lt = [{ id: 1, seq: 1, route: null, status: 'completed' }, { id: 2, seq: 2, route: null, status: 'completed', resetBac: true }, { id: 3, seq: 3, route: null, status: 'active' }];
    assert(d.chuoiThang(lt, 3).join() === '2,3' && d.chuoiThang(lt, 1).join() === '1', d.chuoiThang(lt, 3).join());
    const bo = [{ id: 1, seq: 1, route: null, status: 'abandoned' }, { id: 2, seq: 2, route: 'LT1', status: 'active' }];
    assert(d.chuoiThang(bo, 2).join() === '2', 'sau nghỉ học (abandoned) vẫn gãy');
  });
  check('YT4 (1) · bậc: max(lần xử lý xong, khai); ngoài thang không đẩy; bậc kế không bao giờ hết', () => {
    assert(d.bacHienTai([{ kind: 'report_1' }, { kind: 'meeting_cx' }], 2) === 2, 'khai thắng');
    assert(d.bacHienTai([{ kind: 'wl_1' }], null) === 3 && d.bacHienTai([], null) === 0, 'từ kind');
    /* N66: mốc. Khai sau lần xử lý → khai (hạ được); lần xử lý sau khai → max; mốc khai cũ chỉ-ngày = đầu ngày (lần cùng ngày vẫn đẩy). */
    const x = (kind: string, moc: string | null) => ({ kind, moc });
    assert(d.bacHienTai([x('report_2', '2026-09-10T03:00:00.000Z')], 1, '2026-09-11T03:00:00.000Z') === 1, 'khai sau: hạ');
    assert(d.bacHienTai([x('report_2', '2026-09-12T03:00:00.000Z')], 1, '2026-09-11T03:00:00.000Z') === 2, 'xử lý sau: max');
    assert(d.bacHienTai([x('wl_1', '2026-09-14T09:00:00.000Z')], 2, '2026-09-14') === 3 && d.bacHienTai([x('wl_1', '2026-09-13T09:00:00.000Z')], 2, '2026-09-14') === 2, 'mốc chỉ-ngày');
    assert(d.bacHienTai([x('wl_1', null)], 1, '2026-09-14T00:00:00.000Z') === 3 && d.bacHienTai([x('wl_1', '2026-01-01')], 1, null) === 3, 'thiếu mốc: tính như cũ');
    assert(d.bacKeTiep(2, false)!.kind === 'wl_1' && d.bacKeTiep(0, false)!.kind === 'report_1' && d.bacKeTiep(0, false)!.bac === 1, 'kế');
    assert(d.bacKeTiep(5, false).kind === 'wl_2' && d.bacKeTiep(6, false).kind === 'report_7', 'sau WL2 là RP 3.1, không hết thang');
  });
  check('YT4 (1) · WL3 + ngoài thang cần QL (NGOAI_THANG); bậc trong thang và RP 3.1+ thì không; loại lạ → "Xử lý (loại cũ)"', () => {
    const ngoai = (k: string) => (d.NGOAI_THANG as readonly string[]).includes(k);
    assert(['wl_3', 'suspension', 'meeting_cx', 'other'].every(ngoai) && !['report_4_meeting', 'report_5', 'wl_2', 'report_8'].some(ngoai), 'ngoài thang');
    assert(d.nhanLoaiXuLy('talk_short') === 'Xử lý (loại cũ)' && d.nhanLoaiXuLy('other', 'Meeting với PH') === 'Meeting với PH' && d.nhanLoaiXuLy('wl_2') === 'WL2', 'nhãn');
  });
  check('YT4 (1) · nhomEm: vừa chờ duyệt vừa quá hạn → Quá hạn; đã xử lý 7 ngày gần nhất', () => {
    assert(d.nhomEm({ ds: ['cho_duyet', 'qua_han'], coDeXuatCho: true, xuLyGanNhat: null }, '2026-09-14') === 'qua_han', 'quá hạn thắng');
    assert(d.nhomEm({ ds: ['can_xu_ly', 'moi'], coDeXuatCho: false, xuLyGanNhat: null }, '2026-09-14') === 'bat_buoc', 'bắt buộc');
    assert(d.nhomEm({ ds: ['da_ghi_nhan'], coDeXuatCho: false, xuLyGanNhat: '2026-09-08' }, '2026-09-14') === 'da_xu_ly', '7 ngày');
    assert(d.nhomEm({ ds: ['da_ghi_nhan'], coDeXuatCho: false, xuLyGanNhat: '2026-09-07' }, '2026-09-14') === null, 'quá 7 ngày');
  });
  check('YT4 (1) · macDinhTick (K3-36): chưa xử lý từ T2 tuần trước + mọi Mới + bắt buộc; Đã ghi nhận cũ → Cũ hơn', () => {
    const r = d.macDinhTick([
      { id: 1, t: 'da_ghi_nhan', occurredOn: '2026-09-08' }, { id: 2, t: 'da_ghi_nhan', occurredOn: '2026-09-01' },
      { id: 3, t: 'moi', occurredOn: '2026-08-20' }, { id: 4, t: 'qua_han', occurredOn: '2026-08-25' }, { id: 5, t: 'da_xu_ly', occurredOn: '2026-09-10' },
    ], '2026-09-16');
    assert(r.tick.join() === '1,3,4' && r.cuHon.join() === '2', JSON.stringify(r));
  });
  check('YT4 (1) · dongThang(2, khai 2) → hai bậc "khai", bậc 3 "lần này", sáu bậc mạch chính + RP 3.1', () => {
    const t2 = d.dongThang(2, { bac: 2 }, false);
    assert(t2.map((x) => x.trangThai).join() === 'khai,khai,lan-nay,sau,sau,sau,sau', t2.map((x) => x.trangThai).join());
    assert(t2.map((x) => x.nhan).join('|') === 'RP 1.1|RP 1.2|WL1|RP 2.1 + M|RP 2.2|WL2|RP 3.1', t2.map((x) => x.nhan).join('|'));
    assert(d.dongThang(3, { bac: 2 }, false).map((x) => x.trangThai).join() === 'khai,khai,qua,lan-nay,sau,sau,sau', 'qua sau khai');
  });
  check('NHẸ HƠN PR-6 · oThang: bậc nổi (dang) = bậc đã xử lý gần nhất, bậc kế "ke", luôn 7 ô', () => {
    const tt = (bac: number, khai: { bac: number } | null) => d.oThang(d.dongThang(bac, khai, false)).map((x) => x.tt).join();
    assert(tt(0, null) === 'ke,sau,sau,sau,sau,sau,sau', `chưa xử lý: ${tt(0, null)}`);
    assert(tt(2, null) === 'qua,dang,ke,sau,sau,sau,sau', `R2: ${tt(2, null)}`);
    assert(tt(2, { bac: 2 }) === 'khai,dang,ke,sau,sau,sau,sau' && d.oThang(d.dongThang(2, { bac: 2 }, false))[1].khai === true, `khai: ${tt(2, { bac: 2 })}`);
    assert(tt(3, { bac: 2 }) === 'khai,khai,dang,ke,sau,sau,sau', `khai + qua: ${tt(3, { bac: 2 })}`);
    assert(tt(6, null) === 'qua,qua,qua,qua,qua,dang,ke', `WL2: ${tt(6, null)}`);
    const t8 = d.oThang(d.dongThang(8, null, false));
    assert(t8.length === 7 && t8.map((x) => x.ngan).join() === '…,RP 2.2,WL2,RP 3.1,RP 3.2,RP 3.3,RP 3.4' && t8.map((x) => x.tt).join() === 'gop,qua,qua,qua,dang,ke,sau' && t8[0].soGop === 4, JSON.stringify(t8));
    assert(d.oThang(d.dongThang(1, null, false)).map((x) => x.ngan).join() === 'RP 1.1,RP 1.2,WL1,RP 2.1 + M,RP 2.2,WL2,RP 3.1', 'tên ngắn');
  });
  check('YT4 (1) · Sau WL2 thang không có đỉnh: RP 3.1, 8, 9… (số = bậc), không cần QL; WL3 ngoài thang', () => {
    assert(d.bacKeTiep(5, false).kind === 'wl_2' && d.bacKeTiep(6, false).kind === 'report_7' && d.bacKeTiep(7, false).kind === 'report_8', 'bậc kế');
    assert(d.bacCuaLoai('report_5') === 5 && d.bacCuaLoai('wl_2') === 6 && d.bacCuaLoai('report_9') === 9 && d.bacCuaLoai('report_3') === 0 && d.bacCuaLoai('wl_3') === 0, 'bậc của loại');
    assert(d.nhanLoaiXuLy('report_5') === 'RP 2.2' && d.nhanLoaiXuLy('report_9') === 'RP 3.3' && d.nhanLoaiXuLy('report_3') === 'Xử lý (loại cũ)', 'nhãn');
    assert(d.khoaLoaiXuLy('report_9') === 'report_tiep' && d.khoaLoaiXuLy('report_5') === 'report_5' && d.bacHienTai([{ kind: 'wl_2' }, { kind: 'report_7' }, { kind: 'wl_3' }], null) === 7, 'khoá thống kê + bậc hiện tại');
    const t8 = d.dongThang(8, null, false);
    assert(t8.length === 9 && t8[8].nhan === 'RP 3.3' && t8[8].trangThai === 'lan-nay' && t8[7].trangThai === 'qua', 'thang dài thêm theo bậc');
  });

  // ------------------------------------------------------------------ Task 2 · migrate cấu trúc
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const { default: SqliteDb } = await import('libsql');
  const { migratePrYt4 } = await import('../migrate/prYt4.ts');
  const { migratePrPb2b } = await import('../migrate/prPb2b.ts');
  const { migratePrTinhHinh } = await import('../migrate/prTinhHinh.ts');
  const { migratePrYeuCauXuLy: migLg12 } = await import('../migrate/prYeuCauXuLy.ts');
  const { migratePrViPhamNhieu } = await import('../migrate/prViPhamNhieu.ts');
  const { migratePrTuyenQuaHan } = await import('../migrate/prTuyenQuaHan.ts');
  const { migratePrN158 } = await import('../migrate/prN158.ts');
  const { migratePrDot40b } = await import('../migrate/prDot40b.ts');
  const { themCotPrBaoPh0 } = await import('../migrate/prBaoPh0.ts');
  const { themCotPrTepXuLy } = await import('../migrate/prTepXuLy.ts');
  const { migratePrN159 } = await import('../migrate/prN159.ts');
  const { migratePrDot69 } = await import('../migrate/prDot69.ts');
  const { catN159 } = await import('./catBaoPh0.ts');
  const { migratePrN246, KHOA_PR_N246 } = await import('../migrate/prN246.ts');
  const { demoToday } = await import('../demoConfig.ts');
  const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
  const SCHEMA = fs.readFileSync(path.join(REPO, 'server/src/schema.sql'), 'utf8');
  const cot = (db: any, bang: string) => (db.prepare(`PRAGMA table_info(${bang})`).all() as any[]).map((c) => `${c.name}:${c.type}:${c.notnull}:${c.pk}`);
  /* DB thời trước YT4: cắt phần YT4 khỏi CHỮ schema.sql (libsql lỗi "incomplete input" khi DROP COLUMN trên bảng có chú thích). */
  const truocYt4 = () => {
    const cat = catN159(SCHEMA.replace(/\r\n/g, '\n'))   // N159: hai cột cuối discipline_measures — so cột chạy lại migratePrN159 sau cùng
      /* BAOPH-0 (4.6): cột giao việc "Đã thực hiện" thêm SAU quyet_luc + chỉ mục của nó — cắt trước nhất; so cột chạy lại themCotPrBaoPh0 sau cùng. */
      /* TEP-XU-LY (N116 ③): tep_bo thêm SAU BAOPH-0 — cắt cùng khối; so cột chạy lại themCotPrTepXuLy sau themCotPrBaoPh0. */
      .replace(/,\n  -- BAOPH-0 \(N72 ⑥, 4\.6\): giao việc[^\n]*\n  phu_trach_id[^\n]*\n  -- TEP-XU-LY[^\n]*\n  tep_bo TEXT\n\);/, '\n);')
      .replace(/CREATE INDEX IF NOT EXISTS idx_dm_giao [^\n]*\n/, '')
      /* VI-PHAM-NHIEU (N82): hai cột thêm SAU LG-12 — cắt trước nhất; so cột chạy lại migratePrViPhamNhieu sau LG-12. */
      .replace(/,\n  -- VI-PHAM-NHIEU \(N82[\s\S]*?(?:(?:ky_nang_ds|rut_luc|khoi_phuc_luc) TEXT|de_xuat_nang_bac INTEGER NOT NULL DEFAULT 0)\n\);/, '\n);')   // + tuyến quá hạn: rut_luc
      /* LG-12: bốn cột thêm SAU TINH-HINH — cắt trước nhất; so cột chạy lại migratePrYeuCauXuLy sau cùng. */
      .replace(/,\n  -- LG-12 \(chủ SP lời 47, 48\)[\s\S]*?khong_xu_ly_vuot INTEGER NOT NULL DEFAULT 0\n\);/, '\n);')   // + DUONG-LUI-2 khong_xu_ly_vuot (cùng migratePrYeuCauXuLy)
      /* TINH-HINH: cột thêm SAU Pb2-b — cắt trước; so cột chạy lại migratePrTinhHinh sau. */
      .replace(/,\n  -- TINH-HINH \(chủ SP 12\/11\)[^\n]*\n  chi_nhac INTEGER NOT NULL DEFAULT 0\n\);/, '\n);')
      /* PR-Pb2-b thêm hai cột SAU ghi_nhan_boi → cắt trước; (2b) chạy lại migratePrPb2b theo đúng thứ tự migrate.ts. */
      .replace(/,\n  -- PR-Pb2-b \(Q14\)[\s\S]*?phan_hoi_ngay TEXT\n\);/, '\n);')
      .replace(/,\n  -- PR-YT4 \(§5\.4[\s\S]*?ghi_nhan_boi INTEGER REFERENCES users\(id\)\n\);/, '\n);')
      .replace(/,\n  -- PR-YT4: ngày QL duyệt[^\n]*\n  quyet_luc TEXT\n\);/, '\n);')
      .replace(/CREATE TABLE y_thuc_khai_bac \([\s\S]*?\n\);/, '');
    if (/ghi_nhan_luc|yeu_cau_xu_ly|nhom_ds|\n  quyet_luc TEXT\n\)|y_thuc_khai_bac \(/.test(cat)) throw new Error('schema.sql đổi khuôn — sửa bộ cắt của phép kiểm YT4 (2)');
    const m = new SqliteDb(':memory:');
    m.exec(cat);
    return m;
  };

  check('YT4 (2) · migrate chạy lặp được: lần một đủ 4 bước, lần hai không báo gì; DB thật (test) không đổi', () => {
    const m = truocYt4();
    const a: string[] = []; migratePrYt4(m, a);
    const b: string[] = []; migratePrYt4(m, b);
    assert(a.length === 4 && b.length === 0, `${a.join(' | ')} ‖ ${b.join(' | ')}`);
    const c: string[] = []; migratePrYt4(t.conn, c);
    assert(c.length === 0, `DB dựng từ schema.sql vẫn bị đổi: ${c.join(' | ')}`);
  });
  check('YT4 (2) · DB migrate có cột/bảng GIỐNG HỆT DB dựng từ schema.sql (tên, kiểu, NOT NULL, thứ tự)', () => {
    const m = truocYt4();
    migratePrYt4(m, []);
    migratePrPb2b(m, []);
    migratePrTinhHinh(m, []);
    migLg12(m, []);
    migratePrViPhamNhieu(m, []);
    migratePrTuyenQuaHan(m, []);   // tuyến quá hạn: violations.rut_luc (cột cuối)
    migratePrN158(m, []);   // N158: violations.khoi_phuc_luc
    migratePrDot40b(m, []);   // Đợt 40b: violations.de_xuat_nang_bac (cột cuối)
    themCotPrBaoPh0(m, []);   // BAOPH-0: bước cuối thêm cột discipline_measures
    themCotPrTepXuLy(m, []);   // TEP-XU-LY: cột cuối discipline_measures
    migratePrN159(m, []);   // N159: mo_luc + thay_cho
    migratePrDot69(m, []);   // Đợt 69: kind_goc (cột cuối discipline_measures)
    const moi = new SqliteDb(':memory:');
    moi.exec(SCHEMA);
    for (const b of ['violations', 'discipline_measures', 'y_thuc_khai_bac']) {
      assert(JSON.stringify(cot(m, b)) === JSON.stringify(cot(moi, b)), `${b}:
  ${cot(m, b).join(',')}
  ${cot(moi, b).join(',')}`);
    }
  });
  /* N246 mục 4.8: migrate một lần — vi phạm cũ (> 14 ngày, chưa xử lý, không yêu cầu, không "Không xử lý") → Đã ghi nhận · máy; vi phạm mới / bắt buộc / đã thuộc lần xử lý giữ; chạy lại không đổi. */
  check('N246 · migrate một lần: vi phạm cũ hơn 14 ngày → Đã ghi nhận · máy; vi phạm 14 ngày gần nhất, cờ yêu cầu, đã thuộc lần xử lý giữ nguyên; DB mới đã có khoá; chạy lại không đổi', () => {
    const m = new SqliteDb(':memory:');
    m.exec(SCHEMA);
    m.exec('PRAGMA foreign_keys = OFF');
    const hom = demoToday();
    const vp = (ngay: string, yc = 0) => Number(m.prepare(`INSERT INTO violations (student_id, class_id, category, occurred_on, reported_on, reported_by, description, created_at, yeu_cau_xu_ly)
      VALUES (1, 1, 'homework', ?, ?, 1, 'Vi phạm thử N246', ?, ?)`).run(ngay, ngay, `${ngay}T03:00:00.000Z`, yc).lastInsertRowid);
    const cu = vp(t.addDays(hom, -20)); const moi = vp(t.addDays(hom, -3)); const ycCu = vp(t.addDays(hom, -20), 1); const daXl = vp(t.addDays(hom, -20));
    m.prepare(`INSERT INTO discipline_measures (id, student_id, kind, status, note, created_at, created_by) VALUES (1, 1, 'other', 'done', 'x', ?, 1)`).run(`${hom}T03:00:00.000Z`);
    m.prepare('INSERT INTO measure_violations (measure_id, violation_id, added_at) VALUES (1, ?, ?)').run(daXl, `${hom}T03:00:00.000Z`);
    const a: string[] = []; migratePrN246(m, a);
    const gn = (id: number) => (m.prepare('SELECT ghi_nhan_luc AS g, ghi_nhan_boi AS b FROM violations WHERE id = ?').get(id) as any);
    assert(a.length === 1 && /^N246: 1 vi phạm cũ/.test(a[0]) && gn(cu).g && gn(cu).b == null && !gn(moi).g && !gn(ycCu).g && !gn(daXl).g, `${a.join(' | ')} · ${JSON.stringify([cu, moi, ycCu, daXl].map(gn))}`);
    const cu2 = vp(t.addDays(hom, -30));
    const b: string[] = []; migratePrN246(m, b);
    assert(!b.length && !gn(cu2).g && m.prepare('SELECT 1 AS x FROM demo_config WHERE key = ?').get(KHOA_PR_N246), 'chạy lại không đổi (khoá một lần)');
    const c: string[] = []; migratePrN246(t.conn, c);
    assert(!c.length, `DB dựng mới phải có sẵn khoá: ${c.join(' | ')}`);
  });
  check('YT4 (2) · UNIQUE (HV, chuỗi) chặn khai bậc lần hai; nhãn nhật ký tiếng Việt cho 6 thao tác mới', () => {
    const m = new SqliteDb(':memory:');
    m.exec(SCHEMA);
    m.exec('PRAGMA foreign_keys = OFF');
    const them = () => m.prepare(`INSERT INTO y_thuc_khai_bac (student_id, chuoi_cycle_id, bac, ghi_chu, khai_luc) VALUES (1, 1, 2, 'x', '2026-09-14')`).run();
    them();
    let loi = '';
    try { them(); } catch (e: any) { loi = String(e?.message ?? e); }
    assert(/UNIQUE/i.test(loi), `khai lần hai phải bị chặn: ${loi}`);
    for (const ma of ['acknowledge', 'handle', 'propose', 'performed', 'declare_level', 'declare_level_edit']) {
      assert(d.nhanHanhDongNhatKy(`discipline.${ma}`) !== 'Thao tác hệ thống', `thiếu nhãn discipline.${ma}`);
    }
  });

  // ------------------------------------------------------------------ Task 3 · một cửa trạng thái máy chủ + quyền lớp đang học
  const { conn, P, TODAY, addDays } = t;
  const intake: any = await import('../classes/intake.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const { loadPrincipal, can } = await import('../permissions.ts');
  const tt3: any = await import('../yThuc/trangThai.ts');
  const board: any = await import('../yThuc/board.ts');
  const xuLyHv: any = await import('../yThuc/xuLy.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const classesSvc: any = await import('../classes/classes.ts');
  const dongHv: any = await import('../classes/dongHocVien.ts');
  const metricsSvc: any = await import('../worklist/metrics.ts');
  const tongQuanSvc: any = await import('../worklist/tongQuan.ts');
  const myworkYt: any = await import('../worklist/mywork.ts');
  const giaoViecYt: any = await import('../worklist/giaoViec.ts');
  const { soCauSql, voiXacNhan } = await import('../platform/nguCanhRequest.ts');
  const mbId = (conn.prepare("SELECT id FROM branches WHERE code = 'MB'").get() as any).id as number;
  const LOP = t.classId('MB FT 101');
  const gvbm = P.w1Teacher;
  let seq = 0;
  /** Học viên thử riêng từng phép kiểm (không lẫn số). */
  const hv = (lop = LOP): number => {
    const ten = `YT4 HV ${++seq}`;
    intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `yt4-${seq}` });
    const id = (conn.prepare('SELECT id FROM students WHERE full_name = ?').get(ten) as any).id as number;
    const cy = conn.prepare("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'").get(id) as any;
    if (cy) boLichTuTao(conn, cy.id);
    /* Ngày vào lớp cũ hẳn — hạn chỉ phụ thuộc ngày ghi vi phạm trong phép kiểm (mocLop không chen vào). */
    conn.prepare("UPDATE enrollments SET started_at = '2026-08-03' WHERE student_id = ?").run(id);
    return id;
  };
  /** Vi phạm ghi thẳng bảng (cần ngày ghi quá khứ): `ngay` = ngày xảy ra = ngày ghi, trừ khi truyền `ghi`. */
  const vpDb = (sid: number, ngay: string, o: { ghi?: string; ghiNhan?: string | null; tao?: string } = {}) => Number(conn.prepare(
    `INSERT INTO violations (student_id, class_id, category, occurred_on, reported_on, reported_by, description, created_at, ghi_nhan_luc)
     VALUES (?, (SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'active' ORDER BY id DESC LIMIT 1), 'homework', ?, ?, ?,
             'Vi phạm thử của phép kiểm YT4', ?, ?)`,
  ).run(sid, sid, ngay, o.ghi ?? ngay, gvbm.userId, o.tao ?? new Date().toISOString(), o.ghiNhan ?? null).lastInsertRowid);
  const em = (sid: number, homNay = TODAY) => tt3.trangThaiYThuc([sid], homNay).get(sid);
  /** N158: vi phạm cũ bị một lần xử lý (ghi ngày `ngayXl`, gồm `gom`) bỏ ra — `created_at` vi phạm sớm hơn lần xử lý 1 ngày. */
  const boRaDb = (sid: number, ngayXl: string, gom: number[] = []) => {
    const m = Number(conn.prepare(`INSERT INTO discipline_measures (student_id, kind, status, performed_on, note, created_at, created_by) VALUES (?, 'other', 'done', ?, 'Lần xử lý thử N158', ?, ?)`)
      .run(sid, ngayXl, `${ngayXl}T03:00:00.000Z`, gvbm.userId).lastInsertRowid);
    for (const v of gom) conn.prepare('INSERT INTO measure_violations (measure_id, violation_id, added_at) VALUES (?, ?, ?)').run(m, v, `${ngayXl}T03:00:00.000Z`);
    return m;
  };
  const vpCu = (sid: number, ngayXl: string) => vpDb(sid, addDays(ngayXl, -1), { tao: `${addDays(ngayXl, -1)}T03:00:00.000Z` });
  /** Lớp riêng + GVCN riêng (tài khoản giáo viên MB không dạy lớp MB FT 101). */
  const lopMoi = (ma: string) => {
    const gv = (conn.prepare(
      `SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id
        WHERE r.key = 'teacher' AND ur.user_id NOT IN (SELECT user_id FROM teacher_assignments WHERE class_id = ? AND status = 'active')
        ORDER BY ur.user_id LIMIT 1`).get(LOP) as any).id as number;
    const c = intake.createClass(P.admin, { code: ma, branchId: mbId, kind: 'FT', isFastTrack: true, startDate: '2026-08-03' }) as any;
    conn.prepare(`INSERT INTO teacher_assignments (class_id, user_id, skill, is_core, status, effective_from, created_at) VALUES (?, ?, NULL, 1, 'active', '2026-01-01', ?)`)
      .run(c.id, gv, new Date().toISOString());
    return { id: c.id as number, gvcn: loadPrincipal(gv) };
  };
  /** Chuyển lớp bằng SQL (điều khiển được ngày): ghi danh cũ `transferred`, ghi danh mới `active` từ `ngay`. */
  const chuyen = (sid: number, lop: number, ngay: string) => {
    conn.prepare(`UPDATE enrollments SET status = 'transferred', ended_at = ? WHERE student_id = ? AND status = 'active'`).run(ngay, sid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?, ?, 'active', ?, ?)`).run(sid, lop, ngay, new Date().toISOString());
  };
  const ba3 = (sid: number, tu = addDays(TODAY, -3)) => [0, 1, 2].map((i) => vpDb(sid, addDays(tu, i)));
  const REPO3 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');

  check('YT4 (3) · K1-26 → N158: vi phạm vào Lịch sử (ghi ≥ 14 ngày) KHÔNG ở số quá hạn nào (nhóm, chỉ số hv-can-xu-ly, nhãn dòng HV)', () => {
    const sid = hv();
    vpCu(sid, addDays(TODAY, -14)); boRaDb(sid, addDays(TODAY, -14));   // N158: bị lần xử lý 14 ngày trước bỏ ra
    const e = em(sid);
    assert(e.nhom === null && e.soBatBuoc === 0 && e.soMoi === 0, JSON.stringify({ nhom: e.nhom }));
    const ids = metricsSvc.metricSet(P.mbManager, 'hv-can-xu-ly', { branchId: mbId }).ids as number[];
    assert(!ids.includes(sid), 'không ở hv-can-xu-ly');
    assert(!dongHv.canhBaoTheoHocVien(P.coreTeacher, LOP).has(sid), 'không nhãn dòng HV');
  });
  check('YT4 (3) · N246 (thay LG-11): chờ GVCN quyết 7 ngày → Quá hạn (`xem`, hạn ngày ghi + 4) — vào hv-can-xu-ly + nhãn dòng HV như mọi Quá hạn; 3 ngày → chưa', () => {
    const sid = hv();
    const v = vpDb(sid, addDays(TODAY, -7));
    const e = em(sid);
    assert(e.nhom === 'qua_han' && e.viPham.get(v).lyDoQuaHan === 'xem' && e.hanXem === addDays(TODAY, -3) && e.soBatBuoc === 0, JSON.stringify(e.viPham.get(v)));
    assert((metricsSvc.metricSet(P.mbManager, 'hv-can-xu-ly', { branchId: mbId }).ids as number[]).includes(sid), 'hv-can-xu-ly');
    assert(dongHv.canhBaoTheoHocVien(P.coreTeacher, LOP).get(sid)?.nhom === 'qua_han', 'nhãn dòng HV');
    const moi = hv(); vpDb(moi, addDays(TODAY, -3));
    assert(em(moi).nhom === 'moi' && !dongHv.canhBaoTheoHocVien(P.coreTeacher, LOP).get(moi), 'còn hạn: nhóm chờ quyết, không nhãn');
  });
  check('YT4 (3) · chuyển lớp (M-08): hạn đặt lại từ ngày vào lớp mới; GVCN cũ mất quyền xử lý, GVCN mới có quyền (K5-34)', () => {
    const sid = hv();
    ba3(sid, addDays(TODAY, -12));
    assert(em(sid).nhom === 'qua_han', 'trước khi chuyển: quá hạn');
    const moi = lopMoi('MB FT YT4CL');
    chuyen(sid, moi.id, addDays(TODAY, -1));
    const e = em(sid);
    assert(e.nhom === 'bat_buoc' && e.han === addDays(TODAY, 3) && e.lopId === moi.id && e.gvcnId === moi.gvcn.userId, JSON.stringify({ n: e.nhom, h: e.han }));
    assert(!can(loadPrincipal(P.coreTeacher.userId), 'discipline.manage', { studentId: sid }), 'GVCN cũ không còn quyền');
    assert(can(moi.gvcn, 'discipline.manage', { studentId: sid }), 'GVCN mới có quyền');
    assert(!can(loadPrincipal(P.coreTeacher.userId), 'student.edit', { studentId: sid }), 'GVCN cũ không sửa hồ sơ (Q17)');
  });
  /* Lưu trữ (chủ SP 26/11, thay T65 "Quay lại → hạn tính lại"): vi phạm chưa xử lý trước lần quay lại thật dừng hẳn — không việc, không hạn. */
  check('YT4 (3) · Tạm dừng (T65): không Quá hạn, không hạn; Quay lại học → vi phạm cũ dừng hẳn (Lưu trữ 26/11)', () => {
    const sid = hv();
    ba3(sid, addDays(TODAY, -14));
    conn.prepare(`UPDATE students SET status = 'inactive' WHERE id = ?`).run(sid);
    conn.prepare(`UPDATE enrollments SET status = 'paused' WHERE student_id = ? AND status = 'active'`).run(sid);
    const dung = em(sid);
    assert(dung.tamDung && dung.nhom === 'bat_buoc' && dung.han === null, JSON.stringify({ n: dung.nhom, h: dung.han }));
    conn.prepare(`UPDATE students SET status = 'active' WHERE id = ?`).run(sid);
    conn.prepare(`UPDATE enrollments SET status = 'active' WHERE student_id = ? AND status = 'paused'`).run(sid);
    conn.prepare(`INSERT INTO journey_events (student_id, event_type, event_date, title, created_at) VALUES (?, 'pause', ?, 'Tạm dừng học', ?), (?, 'resume', ?, 'Quay lại học', ?)`)
      .run(sid, addDays(TODAY, -5), new Date().toISOString(), sid, addDays(TODAY, -2), new Date().toISOString());
    const lai = em(sid);
    assert(!lai.tamDung && lai.soBatBuoc === 0 && lai.han === null && [...lai.viPham.values()].every((x: any) => x.nhan === 'Dừng — HV vào Lưu trữ'),
      JSON.stringify({ n: lai.nhom, h: lai.han, t: [...lai.viPham.values()].map((x: any) => x.nhan) }));
  });
  check('YT4 (3) · 30 HV → cửa trạng thái nạp ≤ 3 câu SQL (kế hoạch ≤ 6; không N+1)', () => {
    const ids = (conn.prepare(`SELECT id FROM students ORDER BY id LIMIT 30`).all() as any[]).map((r) => r.id as number);
    const truoc = soCauSql();
    tt3.trangThaiYThuc(ids, TODAY);   // ngày truyền vào: đọc ngày nghiệp vụ (cấu hình) không tính là nạp
    const n = soCauSql() - truoc;
    assert(n <= 3, `${n} câu`);
  });
  check('YT4 (3) · Sửa ngày xảy ra ra khỏi cửa sổ 2 tuần → hết bắt buộc (Q1: không lưu cột, tự tính lại)', () => {
    const sid = hv();
    const [a] = ba3(sid);
    assert(em(sid).nhom === 'bat_buoc', 'trước khi sửa');
    viol.editViolation(P.admin, a, { occurredOn: addDays(TODAY, -20) });
    assert(em(sid).nhom !== 'bat_buoc', `sau khi sửa: ${em(sid).nhom}`);
  });
  check('YT4 (3) · Nhãn vi phạm ở mọi danh sách đọc CÙNG cửa trạng thái (listViolations = trangThaiYThuc)', () => {
    const sid = hv();
    ba3(sid);
    vpCu(sid, addDays(TODAY, -20)); boRaDb(sid, addDays(TODAY, -20));   // N158: bị bỏ ra 20 ngày trước → Lịch sử
    const e = em(sid);
    const rows = viol.listViolations(P.coreTeacher, { studentId: sid }).rows as any[];
    assert(rows.length === 4 && rows.every((r) => r.trangThai === e.viPham.get(r.id).t && r.nhanTrangThai === e.viPham.get(r.id).nhan), JSON.stringify(rows.map((r) => r.trangThai)));
    assert(rows.filter((r) => r.trangThai === 'can_xu_ly').length === 3 && rows.some((r) => r.trangThai === 'da_ghi_nhan'), 'ba Cần xử lý + một Đã ghi nhận');
  });
  check('YT4 (3) · Bảng lớp (M6): mỗi HV đúng MỘT nhóm, đúng thứ tự Quá hạn › Bắt buộc › Chờ QL › Mới › Đã xử lý', () => {
    const lop = lopMoi('MB FT YT4NH');
    const a = hv(lop.id); ba3(a, addDays(TODAY, -12));   // LG-11: Quá hạn chỉ còn vì bắt buộc xử lý
    const b = hv(lop.id); ba3(b);
    const c = hv(lop.id); vpDb(c, TODAY);
    hv(lop.id);
    const bd = board.bangYThucLop(lop.gvcn, lop.id) as any;
    assert(Object.keys(bd.nhom).join() === 'qua_han,bat_buoc,cho_duyet,moi,da_xu_ly', Object.keys(bd.nhom).join());
    const tat = Object.values(bd.nhom).flat() as any[];
    assert(tat.length === 3 && new Set(tat.map((x) => x.studentId)).size === 3, 'mỗi HV một nhóm, HV sạch không có');
    assert(bd.nhom.qua_han[0].studentId === a && bd.nhom.bat_buoc[0].studentId === b && bd.nhom.moi[0].studentId === c, 'đúng nhóm');
    /* N246 luật 3: hạn = min(hạn chờ quyết của vi phạm đầu — ghi TODAY−3, hạn bắt buộc TODAY+3) = TODAY+1. */
    assert(bd.nhom.bat_buoc[0].keTiep.nhan === 'RP 1.1' && bd.nhom.bat_buoc[0].soBatBuoc === 3 && bd.nhom.bat_buoc[0].han === addDays(TODAY, 1), JSON.stringify(bd.nhom.bat_buoc[0]));
    assert(bd.nhom.moi[0].moiTuoi === 0, 'tuổi vi phạm Mới');
  });
  check('UI-Y-THUC-LOP · Hàng HV: vi phạm chờ (cũ nhất trước) · Trao đổi với PH mới nhất · HV sạch còn việc Trao đổi với PH mở vào "Chờ TVV báo PH" · UI-Y-THUC-HV: tab HV cùng ô', () => {
    const lop = lopMoi('MB FT YTLOP');
    const b = hv(lop.id); ba3(b);
    const d = hv(lop.id);
    const bp = (sid: number, han: string, tt = 'mo') => conn.prepare(
      `INSERT INTO viec_bao_ph (student_id, nhan, han, trang_thai, tao_luc) VALUES (?, 'RP 1.1', ?, ?, ?)`).run(sid, han, tt, `${TODAY}T03:00:00Z`);
    bp(d, addDays(TODAY, -1));
    const bd = board.bangYThucLop(lop.gvcn, lop.id) as any;
    const hb = bd.nhom.bat_buoc[0];
    assert(hb.viPhamCho.length === 3 && hb.viPhamCho.every((v: any) => v.trangThai === 'can_xu_ly' && v.ten)
      && hb.viPhamCho[0].ngay <= hb.viPhamCho[2].ngay, JSON.stringify(hb.viPhamCho));
    assert(hb.baoPh === null && hb.thuHoi === null, 'HV chưa có xử lý: không Trao đổi với PH, không thu hồi');
    assert(bd.choBaoPh.length === 1 && bd.choBaoPh[0].studentId === d, JSON.stringify(bd.choBaoPh));
    const x = bd.choBaoPh[0].baoPh;
    assert(x.trangThai === 'mo' && x.quaHan === true && x.nhanTrangThai === 'Chưa báo' && x.coTheGhi === false, `GVCN không ghi Trao đổi với PH: ${JSON.stringify(x)}`);
    assert(board.bangYThucLop(P.mbManager, lop.id).choBaoPh[0].baoPh.coTheGhi === true, 'QL chi nhánh ghi được');
    /* UI-Y-THUC-HV: dòng trạng thái của tab HV = đúng ô của hàng em tab lớp (một hàm `hangCuaEm`, một số liệu). */
    for (const nguoi of [lop.gvcn, P.mbManager]) {
      const hangHv = xuLyHv.yThucHocVien(nguoi, d).hang, hangLop = board.bangYThucLop(nguoi, lop.id).choBaoPh[0];
      assert(JSON.stringify(hangHv.baoPh) === JSON.stringify(hangLop.baoPh) && JSON.stringify(hangHv.thuHoi) === JSON.stringify(hangLop.thuHoi)
        && hangHv.xuLyGanNhat === hangLop.xuLyGanNhat, `tab HV khác tab lớp: ${JSON.stringify(hangHv)}`);
    }
    assert(xuLyHv.yThucHocVien(lop.gvcn, b).hang.baoPh === null, 'HV chưa có xử lý: tab HV không có Trao đổi với PH');
    /* Rà 25/11 PR 2 (5b): việc mới đã xong KHÔNG giấu việc cũ còn mở (Công việc vẫn có nó) — hết việc mở mới rời hàng. */
    bp(d, TODAY, 'xong');
    assert(board.bangYThucLop(lop.gvcn, lop.id).choBaoPh[0]?.baoPh?.id === x.id, 'việc cũ còn mở bị việc mới đã xong giấu');
    conn.prepare(`UPDATE viec_bao_ph SET trang_thai = 'xong' WHERE id = ?`).run(x.id);
    assert(board.bangYThucLop(lop.gvcn, lop.id).choBaoPh.length === 0, 'hết việc mở → HV sạch không còn hàng');
  });
  check('YT4 (3) · Bảng lớp: dòng thời gian CẢ LỚP có tên HV, mới nhất trước; không có thang', () => {
    const lop = lopMoi('MB FT YT4DT');
    const a = hv(lop.id); vpDb(a, addDays(TODAY, -5));
    const b = hv(lop.id); vpDb(b, addDays(TODAY, -1));
    const bd = board.bangYThucLop(lop.gvcn, lop.id) as any;
    assert(bd.dongThoiGian.length === 2 && bd.dongThoiGian[0].studentId === b && bd.dongThoiGian[0].ten && bd.dongThoiGian[1].studentId === a, JSON.stringify(bd.dongThoiGian.map((x: any) => x.studentId)));
    assert(!('thang' in bd) && bd.dongThoiGian.every((x: any) => x.loai === 'vi-pham' && x.nhanTrangThai), 'không thang, có nhãn');
  });
  check('YT4 (3) · Bảng lớp — quyền: GVBM đọc (không quản lý, ghi được), QL quản lý, QL chi nhánh khác bị chặn', () => {
    const bdGvbm = board.bangYThucLop(loadPrincipal(gvbm.userId), LOP) as any;
    assert(bdGvbm.canManage === false && bdGvbm.canRecord === true, 'GVBM');
    assert(board.bangYThucLop(P.mbManager, LOP).canManage === true, 'QL');
    let loi = '';
    try { board.bangYThucLop(P.cpManager, LOP); } catch (e: any) { loi = e.message; }
    assert(/phạm vi|quyền/.test(loi), `QL CP: ${loi}`);
  });
  check('YT4 (3) · Vấn đề đi theo HV sang lớp mới: bảng lớp mới có HV (Bắt buộc), bảng lớp cũ không còn', () => {
    const cu = lopMoi('MB FT YT4C1');
    const moi = lopMoi('MB FT YT4C2');
    const sid = hv(cu.id); ba3(sid);
    chuyen(sid, moi.id, TODAY);
    const tat = (bd: any) => (Object.values(bd.nhom).flat() as any[]).map((x) => x.studentId);
    assert(tat(board.bangYThucLop(moi.gvcn, moi.id)).includes(sid) && !tat(board.bangYThucLop(cu.gvcn, cu.id)).includes(sid), 'đi theo HV');
  });
  check('YT4 (3) · Danh sách lớp: nhãn cho HV Quá hạn + Bắt buộc; đầu trang đếm mọi HV ở tầng Cần xử lý, kể cả vi phạm mới (Đợt 71h)', () => {
    const lop = lopMoi('MB FT YT4HH');
    ba3(hv(lop.id)); ba3(hv(lop.id), addDays(TODAY, -12)); vpDb(hv(lop.id), addDays(TODAY, -9)); vpDb(hv(lop.id), TODAY);   // N246: chờ quyết quá 5 ngày = Quá hạn (có nhãn); ghi hôm nay thì chưa
    const ov = classesSvc.classOverview(P.admin, lop.id) as any;
    const roster = classesSvc.classRoster(P.admin, lop.id) as any[];
    assert(ov.canhBaoYThuc === 4 && roster.filter((s) => s.canhBaoYThuc).length === 3, `${ov.canhBaoYThuc} · ${roster.filter((s) => s.canhBaoYThuc).length}`);
  });
  check('YT4 (3) · (PR-VAI-a) Tổng quan GV: Ý thức nằm ở việc yt_* của khối "Việc của tôi" — Quá hạn / Cần làm theo hạn, có hạn (K1-17)', () => {
    const q = hv(); ba3(q, addDays(TODAY, -12));   // LG-11: việc Ý thức quá hạn = Xử lý vi phạm quá hạn (Mới không còn việc)
    const b = hv(); ba3(b);
    const items = (myworkYt.myWork(P.coreTeacher).items as any[]);
    const iq = items.find((i) => i.studentId === q && i.group === 'yt_xu_ly');
    const ib = items.find((i) => i.studentId === b && i.group === 'yt_xu_ly');
    assert(iq && iq.urgency === 'overdue' && iq.due, `HV vi phạm để lâu → việc Ý thức quá hạn có hạn: ${JSON.stringify(iq)}`);
    assert(ib && ib.urgency !== 'overdue' && ib.due && /3/.test(ib.reason), `HV 3 vi phạm → Xử lý vi phạm (Cần làm) có hạn: ${JSON.stringify(ib)}`);
    assert(!('hocVienCanHoTro' in tongQuanSvc), 'khối Học viên cần hỗ trợ đã bỏ');
  });
  check('YT4 (3) · Cảnh báo mềm đã gỡ: không còn canhBao.ts', () => {
    assert(!fs.existsSync(path.join(REPO3, 'server/src/yThuc/canhBao.ts')), 'canhBao.ts còn');
  });

  // ------------------------------------------------------------------ Task 4 · Ghi nhận · Xác nhận xử lý · Khai bậc · Đã thực hiện · thông báo
  const xuLy: any = await import('../yThuc/xuLy.ts');
  const yc: any = await import('../duyet/yeuCau.ts');
  const tepSvc: any = await import('../platform/attachments.ts');
  const gvcn = P.coreTeacher;
  const ghiVp = (who: any, sid: number, ngay = TODAY, category = 'homework') =>
    (viol.recordViolation(who, { studentId: sid, category, description: 'Vi phạm ghi qua máy chủ cho khối 4', skill: 'writing1', occurredOn: ngay }) as any).violation.id as number;
  /** N146: thư cảnh cáo riêng cho bước nâng WL — nháp tệp có liên kết, truyền `nhapId` vào xử lý. */
  const thuWl = (sid: number) => { const n = xuLy.nhapXuLy(gvcn, sid); tepSvc.addLink(gvcn, { ownerType: 'discipline_measure', ownerId: n.id, url: 'https://example.com/thu-wl', displayName: 'Thư WL' }); return { nhapId: n.id }; };
  const xl = (who: any, sid: number, ids: number[], extra: Record<string, unknown> = {}) =>
    xuLy.xacNhanXuLy(who, sid, { violationIds: ids, performedOn: TODAY, note: 'Đã trao đổi với HV và gia đình', ...extra });
  const loiCua = (fn: () => unknown): { status: number; msg: string } => {
    try { fn(); return { status: 0, msg: '' }; } catch (e: any) { return { status: e.status ?? 500, msg: String(e.message) }; }
  };
  const thongBao = (uid: number, like: string) => conn.prepare(`SELECT * FROM notifications WHERE user_id = ? AND dedup_key LIKE ?`).all(uid, like) as any[];
  const hocVienTen = (sid: number) => (conn.prepare('SELECT full_name FROM students WHERE id = ?').get(sid) as any).full_name as string;
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { quanLyCuaChiNhanh: qlCn } = await import('../platform/audit.ts');
  const { createApp } = await import('../app.ts');
  const { createSession } = await import('../auth.ts');

  const { TRAN_GHI_LO } = await import('./tocDoDuong.ts');
  await t.checkAsync('N246 (2) · POST /students/:id/y-thuc/ghi-nhan "Chỉ ghi nhận": GVCN 200 → mọi vi phạm chờ quyết Đã ghi nhận, việc xong; GVBM 403; Hoàn tác 60 s → chờ quyết lại; /bo-ghi-nhan · /lo/ghi-nhan vẫn 404', async () => {
    const sid = hv();
    const v = ghiVp(gvbm, sid, addDays(TODAY, -1)); const w = ghiVp(gvbm, sid);
    const server = createApp().listen(0);
    const port = (server.address() as any).port as number;
    const viecYt = (who: any, s: number) => (myworkYt.myWork(loadPrincipal(who.userId)).items as any[]).find((i) => i.key === `yt_xu_ly:${s}`);
    const goi = async (url: string, uid = gvcn.userId) => { const r = await fetch(`http://127.0.0.1:${port}/api${url}`, {
      method: 'POST', headers: { 'content-type': 'application/json', cookie: `pisa_demo_session=${createSession(uid)}` }, body: JSON.stringify({ violationIds: [v], studentIds: [sid] }) });
      return { st: r.status, body: await r.json().catch(() => null) as any }; };
    try {
      assert((await goi(`/students/${sid}/y-thuc/bo-ghi-nhan`)).st === 404 && (await goi(`/classes/${LOP}/y-thuc/lo/ghi-nhan`)).st === 404, 'đường cũ còn');
      assert((await goi(`/students/${sid}/y-thuc/ghi-nhan`, gvbm.userId)).st === 403, 'GVBM phải 403');
      xoaNho();
      assert(viecYt(gvcn, sid)?.actionLabel === 'Ghi nhận / Xử lý', 'trước: việc chờ quyết');
      const truoc = soCauSql();
      const r = await goi(`/students/${sid}/y-thuc/ghi-nhan`);
      const cauGn = soCauSql() - truoc;
      if (process.env.PISA_IN_DO) console.log(`      [đo] Chỉ ghi nhận ${cauGn} câu (cả HTTP)`);
      assert(cauGn <= TRAN_GHI_LO.chiGhiNhan, `Chỉ ghi nhận ${cauGn} câu > ${TRAN_GHI_LO.chiGhiNhan}`);
      xoaNho();
      assert(r.st === 200 && r.body.ids.sort().join() === [v, w].sort().join(), JSON.stringify(r));
      const e = em(sid);
      assert([v, w].every((x) => e.viPham.get(x).t === 'da_ghi_nhan' && e.viPham.get(x).nhan === 'Đã ghi nhận') && !viecYt(gvcn, sid), 'đã ghi nhận + việc xong');
      const row = conn.prepare('SELECT ghi_nhan_boi, phan_hoi_ngay FROM violations WHERE id = ?').get(v) as any;
      assert(row.ghi_nhan_boi === gvcn.userId && row.phan_hoi_ngay, `người ghi nhận + phản hồi: ${JSON.stringify(row)}`);
      assert(conn.prepare(`SELECT 1 FROM audit_logs WHERE action = 'violation.ghi_nhan' AND entity_id = ?`).get(sid)
        && conn.prepare(`SELECT 1 FROM violation_history WHERE violation_id = ? AND field = 'ghi_nhan'`).get(v), 'nhật ký + lịch sử');
      assert((await goi(`/students/${sid}/y-thuc/ghi-nhan`)).st === 409, 'không còn gì chờ → 409');
      const tuGhi = ghiVp(gvcn, sid, addDays(TODAY, -20));   // GVCN tự ghi (ngoài 2 tuần — không chạm luật 3) trong 60 s: Hoàn tác "Chỉ ghi nhận" không đụng vào
      const truocHt = soCauSql();
      const ht = await goi(`/students/${sid}/y-thuc/ghi-nhan/hoan-tac`);
      const cauHt = soCauSql() - truocHt;
      if (process.env.PISA_IN_DO) console.log(`      [đo] Hoàn tác Chỉ ghi nhận ${cauHt} câu (cả HTTP)`);
      assert(cauHt <= TRAN_GHI_LO.hoanTacChiGhiNhan, `Hoàn tác Chỉ ghi nhận ${cauHt} câu > ${TRAN_GHI_LO.hoanTacChiGhiNhan}`);
      xoaNho();
      assert(ht.st === 200 && em(sid).viPham.get(v).t === 'moi' && viecYt(gvcn, sid) && em(sid).viPham.get(tuGhi).t === 'da_ghi_nhan', `Hoàn tác: ${JSON.stringify(ht)}`);
      assert((conn.prepare('SELECT ghi_nhan_luc, phan_hoi_ngay FROM violations WHERE id = ?').get(v) as any).phan_hoi_ngay === null, 'Hoàn tác bỏ phản hồi');
      conn.prepare('UPDATE violations SET ghi_nhan_luc = ?, ghi_nhan_boi = ? WHERE id = ?').run(new Date(Date.now() - 61_000).toISOString(), gvcn.userId, v);
      assert((await goi(`/students/${sid}/y-thuc/ghi-nhan/hoan-tac`)).st === 409, 'quá 60 s → 409');
      /* Luật 3: đủ 3 vi phạm / 2 tuần → 400 kèm câu lý do, không đổi gì. */
      const s3 = hv(); ba3(s3);
      const l = await goi(`/students/${s3}/y-thuc/ghi-nhan`);
      assert(l.st === 400 && /3 vi phạm trong 2 tuần, phải xử lý/.test(JSON.stringify(l.body)), JSON.stringify(l));
      assert(!(conn.prepare('SELECT COUNT(*) n FROM violations WHERE student_id = ? AND ghi_nhan_luc IS NOT NULL').get(s3) as any).n, 'bắt buộc: không ghi gì');
    } finally { server.close(); }
  });
  check('YT4 (4) · Q5 → N246 luật 4: GVCN lớp đang học tự ghi → Đã ghi nhận (người ghi nhận = GVCN); GVBM ghi → Chờ GVCN quyết; lần ghi làm bắt buộc (kể cả GVCN tự ghi) → Cần xử lý (M-10)', () => {
    const sid = hv();
    const a = ghiVp(gvcn, sid, addDays(TODAY, -2));
    const b = ghiVp(gvbm, sid, addDays(TODAY, -1));
    assert(em(sid).viPham.get(a).t === 'da_ghi_nhan' && em(sid).viPham.get(b).t === 'moi', 'GVCN tự ghi: Đã ghi nhận · GVBM: chờ quyết');
    assert((conn.prepare('SELECT ghi_nhan_boi FROM violations WHERE id = ?').get(a) as any).ghi_nhan_boi === gvcn.userId, 'người ghi nhận');
    const n = (viol.recordViolation(gvcn, { studentId: sid, category: 'homework', description: 'Nhắc nhở GVCN tự ghi', skill: 'writing1', chiNhac: true }) as any).violation.id;
    assert(!(conn.prepare('SELECT ghi_nhan_luc FROM violations WHERE id = ?').get(n) as any).ghi_nhan_luc, 'nhắc nhở: không dấu ghi nhận');
    const c = ghiVp(gvcn, sid, TODAY);
    const e = em(sid);
    assert([a, b, c].every((x) => e.viPham.get(x).t === 'can_xu_ly'), JSON.stringify([...e.viPham.values()].map((x: any) => x.t)));
  });
  check('YT4 (4) · Xác nhận xử lý: bậc TỰ ĐIỀN RP 1.1 → RP 1.2 (client không gửi loại); vi phạm "Đã xử lý · RP 1.1"', () => {
    const sid = hv();
    const [a, b] = [ghiVp(gvbm, sid), ghiVp(gvbm, sid, addDays(TODAY, -1))];
    const m1 = xl(gvcn, sid, [a], { kind: 'wl_3' });
    assert(m1.kind === 'report_1' && m1.status === 'done' && m1.bac === 1, JSON.stringify(m1));
    assert(em(sid).viPham.get(a).nhan === 'Đã xử lý · RP 1.1' && em(sid).keTiep.kind === 'report_2', 'nhãn + bậc kế');
    const m2 = xl(gvcn, sid, [b]);
    assert(m2.kind === 'report_2' && em(sid).bac === 2, `${m2.kind} · ${em(sid).bac}`);
  });
  check('YT4 (4) · Hai GVCN bấm cùng lúc: panel còn bậc cũ (bacDaThay lệch) → 409 "Bậc đã đổi"; không ghi gì', () => {
    const sid = hv();
    const [a, b] = [ghiVp(gvbm, sid), ghiVp(gvbm, sid, addDays(TODAY, -1))];
    xl(gvcn, sid, [a], { bacDaThay: 0 });
    const truoc = (conn.prepare('SELECT COUNT(*) n FROM discipline_measures WHERE student_id = ?').get(sid) as any).n;
    const l = loiCua(() => xl(gvcn, sid, [b], { bacDaThay: 0 }));
    assert(l.status === 409 && /Bậc đã đổi/.test(l.msg), `${l.status} ${l.msg}`);
    assert((conn.prepare('SELECT COUNT(*) n FROM discipline_measures WHERE student_id = ?').get(sid) as any).n === truoc, 'không ghi');
  });
  check('YT4 (4) · Kiểm dữ liệu: mô tả quá dài (ngắn thì vẫn nhận, K9-L11), ngày tương lai, không chọn vi phạm, vi phạm HV khác, vi phạm đã xử lý → 400', () => {
    const sid = hv(); const khac = hv();
    const v = ghiVp(gvbm, sid); const vk = ghiVp(gvbm, khac);
    for (const [ten, extra, re] of [
      ['mô tả quá dài', { note: 'x'.repeat(100_000) }, /Tối đa/], ['ngày tương lai', { performedOn: addDays(TODAY, 1) }, /tương lai/],
      ['không vi phạm', { violationIds: [] }, /ít nhất một vi phạm/], ['HV khác', { violationIds: [vk] }, /không thuộc học viên này/],
    ] as const) {
      const l = loiCua(() => xuLy.xacNhanXuLy(gvcn, sid, { ...{ violationIds: [v], performedOn: TODAY, note: 'Đã trao đổi với HV và gia đình' }, ...(extra as Record<string, unknown>) }));
      assert(l.status === 400 && re.test(l.msg), `${ten}: ${l.status} ${l.msg}`);
    }
    xl(gvcn, sid, [v]);
    const l = loiCua(() => xl(gvcn, sid, [v]));
    assert(l.status === 400 && /đã được xử lý/.test(l.msg), l.msg);
  });
  check('YT4 (4) · Người thực hiện: tên ngoài giữ nguyên (NEN Q13 → V4-7); không chọn ai → người bấm; gửi lại cùng khoá → cùng lần xử lý', () => {
    const sid = hv();
    const [a, b] = [ghiVp(gvbm, sid), ghiVp(gvbm, sid, addDays(TODAY, -1))];
    const m1 = xl(gvcn, sid, [a], { performerName: 'Cô Lan (CX)', idempotencyKey: `yt4-k-${sid}` });
    const lai = xl(gvcn, sid, [a], { performerName: 'Cô Lan (CX)', idempotencyKey: `yt4-k-${sid}` });
    assert(m1.nguoi === 'Cô Lan (CX)' && lai.id === m1.id, JSON.stringify({ n: m1.nguoi, a: m1.id, b: lai.id }));
    const m2 = xl(gvcn, sid, [b]);
    assert((conn.prepare('SELECT performed_by FROM discipline_measures WHERE id = ?').get(m2.id) as any).performed_by === gvcn.userId, 'người bấm');
  });
  check('YT4 (4) · Quyền: GVBM không Xác nhận xử lý (403); GVCN cũ sau chuyển lớp 403, GVCN mới làm được (K5-34, M-08)', () => {
    const sid = hv(); const v = ghiVp(gvbm, sid);
    assert(loiCua(() => xl(gvbm, sid, [v])).status === 403, 'GVBM');
    /* Vi phạm đã Đã ghi nhận (không việc): GVCN cũ sau chuyển lớp hết quyền. N246 + N219 A3: vi phạm còn CHỜ QUYẾT khi em rời lớp trước hạn → GVCN cũ giữ việc. */
    conn.prepare('UPDATE violations SET ghi_nhan_luc = ? WHERE id = ?').run(`${TODAY}T01:00:00.000Z`, v);
    const moi = lopMoi('MB FT YT4Q4');
    chuyen(sid, moi.id, TODAY);
    xoaNho();
    assert(loiCua(() => xl(loadPrincipal(gvcn.userId), sid, [v])).status === 403, 'GVCN cũ');
    assert(xl(moi.gvcn, sid, [v]).kind === 'report_1', 'GVCN mới');
    const viecYtCu = (who: any, s: number) => (myworkYt.myWork(who).items as any[]).find((i) => i.key === `yt_xu_ly:${s}`);
    const s2 = hv(); const v2 = ghiVp(gvbm, s2);
    chuyen(s2, moi.id, TODAY);
    xoaNho();
    const pCu = loadPrincipal(gvcn.userId);
    const hs = xuLy.yThucHocVien(pCu, s2);
    /* N273 c14 (chủ SP 18/12, thay N219 A3 cho việc vi phạm): em chuyển lớp → việc chờ quyết về GVCN lớp mới; GVCN cũ hết quyền. */
    assert(!hs.canManage, `GVCN cũ: panel không nút ${JSON.stringify([hs.canManage, hs.gvcn])}`);
    assert(!viecYtCu(pCu, s2)?.mine && viecYtCu(moi.gvcn, s2)?.mine, 'việc nằm ở GVCN lớp mới');
    assert(loiCua(() => xl(pCu, s2, [v2])).status === 403 && xl(moi.gvcn, s2, [v2]).kind === 'report_1', 'GVCN cũ 403, GVCN mới làm được');
  });
  check('YT4 (4) · Khai bậc 2 (H5) → lần kế WL1; thang có hai bậc "khai"; khai lần hai 400', () => {
    const sid = hv();
    xuLy.khaiBac(gvcn, sid, { bac: 2, thang: '2026-08', ghiChu: 'RP 1.2 tháng 8 (giấy)' });
    const e = em(sid);
    assert(e.bac === 2 && e.keTiep.kind === 'wl_1' && e.khai.bac === 2 && e.khai.boi, JSON.stringify(e.khai));
    const hs = xuLy.yThucHocVien(gvcn, sid);
    assert(hs.dongThang.filter((x: any) => x.trangThai === 'khai').length === 2 && hs.dongThang[2].trangThai === 'lan-nay' && !hs.coTheKhai, 'thang');
    const l = loiCua(() => xuLy.khaiBac(gvcn, sid, { bac: 3, ghiChu: 'khai lần hai' }));
    assert(l.status === 409 && /đã xác nhận cấp bậc vi phạm/.test(l.msg), l.msg);   // N66: so-và-đổi → 409
  });
  /* OV-7a (chủ SP 13/10) thay "GVCN 403 · QL 400 sau lần xử lý": GVCN sửa bậc mình khai khi chuỗi chưa có lần xử lý; QL sửa cả sau lần xử lý (prOv7a 2c). */
  check('YT4 (4) · Sửa khai: GVCN + QL sửa được; N50 (8): sau lần xử lý đầu GVCN VẪN sửa (nhật ký), QL vẫn sửa; khai lại (chưa khai) sau lần xử lý → 400', () => {
    const sid = hv();
    xuLy.khaiBac(gvcn, sid, { bac: 1, ghiChu: 'RP 1.1 tháng 8' });
    /* N70 (chủ SP 24/11): GVCN sửa bậc đã khai → gửi Head duyệt, bậc giữ tới khi duyệt (chi tiết: prN70). */
    const g1 = xuLy.suaKhaiBac(gvcn, sid, { bac: 2, ghiChu: 'GVCN tự sửa' });
    assert(g1.guiDuyet === true && em(sid).bac === 1, 'N70: GVCN sửa → gửi Head duyệt, bậc giữ');
    yc.duyetYeuCau(P.mbManager, g1.yeuCauId);
    assert(em(sid).bac === 2, 'Head duyệt: GVCN sửa có hiệu lực');
    xuLy.suaKhaiBac(P.mbManager, sid, { bac: 2, ghiChu: 'Head sửa theo hồ sơ giấy' });
    assert(em(sid).bac === 2, 'QL sửa');
    xl(gvcn, sid, [ghiVp(gvbm, sid)], thuWl(sid));
    yc.duyetYeuCau(P.mbManager, xuLy.suaKhaiBac(gvcn, sid, { bac: 1, ghiChu: 'Sửa sau khi đã xử lý' }).yeuCauId);
    assert((conn.prepare(`SELECT bac FROM y_thuc_khai_bac WHERE student_id = ?`).get(sid) as any).bac === 1, 'N50 (8) + N70: GVCN sửa sau lần xử lý (Head duyệt)');
    xuLy.suaKhaiBac(P.mbManager, sid, { bac: 2, ghiChu: 'Head sửa sau khi đã xử lý' });
    const sid2 = hv(); xl(gvcn, sid2, [ghiVp(gvbm, sid2)]);
    assert(xuLy.khaiBac(gvcn, sid2, { bac: 2, ghiChu: 'Khai sau khi xử lý' }).ok === true && em(sid2).bac === 2, 'N66: khai (chưa khai) sau lần xử lý được');
  });
  /* N66 (chủ SP 24/11 "Cho GVCN sửa luôn"): khai / sửa MỚI HƠN lần xử lý xong gần nhất = bậc đã tới (nâng hoặc hạ); lần xử lý mới hơn khai → max. */
  check('N66 · GVCN khai / sửa cấp bậc mọi lúc: hạ về R1 dù đã có R2 → kế R2; nâng WL1 → kế R4; xử lý mới sau khai → max; so-và-đổi 409; GVBM / TVV 403 (hoàn tác lô: KHAI-BAC-LO)', () => {
    const sid = hv();
    const cho = [1, 2, 3].map(() => ghiVp(gvbm, sid));   // N384: ghi trước mọi lần — ghi khi lần kia còn chờ TVV thì mục tự vào lần đó
    const m1 = xl(gvcn, sid, [cho[0]]); const m2 = xl(gvcn, sid, [cho[1]]);
    conn.prepare(`UPDATE discipline_measures SET confirmed_at = '2026-01-01T00:00:00.000Z' WHERE id IN (?, ?)`).run(m1.id, m2.id);   // tách mốc rõ ràng (không phụ thuộc mili giây)
    assert(em(sid).bac === 2 && xuLy.yThucHocVien(gvcn, sid).coTheKhai === true, 'đã có RP 1.2 trên web: vẫn có nút khai');
    const g66 = xuLy.khaiBac(gvcn, sid, { bac: 1, ghiChu: 'Thực ra mới RP 1.1' });
    assert(g66.guiDuyet && em(sid).bac === 2, 'N580: GVCN khai thấp hơn → chờ Head, bậc giữ');
    yc.duyetYeuCau(P.mbManager, g66.yeuCauId);
    assert(em(sid).bac === 1 && em(sid).keTiep.kind === 'report_2', `hạ: bậc ${em(sid).bac}`);
    assert(xuLy.yThucHocVien(gvcn, sid).canSuaKhai === true && xuLy.yThucHocVien(gvcn, sid).bac === 1, 'hồ sơ cùng bậc, có Sửa');
    /* N70: sửa bậc đã khai áp ngay chỉ với Head / Quản trị — phép tính bậc theo mốc (N66) giữ nguyên. */
    xuLy.suaKhaiBac(P.mbManager, sid, { bac: 3, ghiChu: 'WL1 bản giấy', bacCu: 1 });
    assert(em(sid).bac === 3 && em(sid).keTiep.kind === 'report_4_meeting', 'nâng WL1 → kế RP 2.1');
    assert(loiCua(() => xuLy.suaKhaiBac(gvcn, sid, { bac: 2, ghiChu: 'so-và-đổi', bacCu: 1 })).status === 409 && em(sid).bac === 3, 'bậc đã đổi → 409, không ghi');
    /* Lần xử lý MỚI sau khai: bậc theo max (khai 1, Report 2 mới → 2; lần cũ trước khai không đẩy). */
    xuLy.suaKhaiBac(P.mbManager, sid, { bac: 0, ghiChu: 'Chưa có xử lý' });
    conn.prepare(`UPDATE y_thuc_khai_bac SET sua_luc = '2026-02-01T00:00:00.000Z' WHERE student_id = ?`).run(sid);
    assert(em(sid).bac === 0 && em(sid).keTiep.kind === 'report_1', 'hạ về 0 dù đã có hai lần');
    const m3 = xl(gvcn, sid, [cho[2]]);
    assert(m3.kind === 'report_1' && em(sid).bac === 1 && em(sid).keTiep.kind === 'report_2', `xử lý sau khai: bậc ${em(sid).bac}`);
    assert(xuLy.yThucHocVien(gvcn, sid).dongThoiGian.filter((x: any) => x.loai === 'xu-ly').length >= 3, 'lần xử lý cũ vẫn trong lịch sử');
    /* Quyền: GVBM, TVV 403 — DB không đổi. */
    const bacDb = () => (conn.prepare('SELECT bac FROM y_thuc_khai_bac WHERE student_id = ?').get(sid) as any).bac;
    const tvvId = (conn.prepare(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'consultant' ORDER BY ur.user_id LIMIT 1`).get() as any)?.id;
    for (const [ten, p] of [['GVBM', gvbm], ['TVV', tvvId ? loadPrincipal(tvvId) : null]] as const) {
      assert(!!p, `${ten}: thiếu tài khoản thử`);
      assert(loiCua(() => xuLy.suaKhaiBac(p, sid, { bac: 5, ghiChu: 'x' })).status === 403 && bacDb() === 0, `${ten} sửa: 403`);
    }
    const sid3 = hv(); xl(gvcn, sid3, [ghiVp(gvbm, sid3)]);
    assert(loiCua(() => xuLy.khaiBac(gvbm, sid3, { bac: 2, ghiChu: 'x' })).status === 403, 'GVBM khai: 403');
  });
  /* KHAI-BAC-LO (chủ SP 28/10): ghi chú tuỳ chọn — chỉ bậc sai mới 400. */
  check('YT4 (4) · Khai bậc: bậc ngoài 0–6 → 400; ghi chú ngắn / rỗng hợp lệ', () => {
    const sid = hv();
    assert(/RP 1\.1 … WL2/.test(loiCua(() => xuLy.khaiBac(gvcn, sid, { bac: 7, ghiChu: 'RP 3.1' })).msg), 'bậc 7');
    assert(xuLy.khaiBac(gvcn, sid, { bac: 2, ghiChu: 'x' }).ok === true, 'ghi chú ngắn vẫn lưu');
  });
  check('YT4 (4) · Xoá vi phạm trong lần xử lý đã xong (V4-12): lần xử lý còn, bậc KHÔNG lùi', () => {
    const sid = hv(); const v = ghiVp(gvbm, sid);
    const m = xl(gvcn, sid, [v]);
    viol.deleteViolation(gvcn, v);
    assert(em(sid).bac === 1 && xuLy.xemXuLy(gvcn, m.id).viPham.length === 0, 'bậc giữ');
  });
  check('YT4 (4) · Chuỗi thang (Q-C, N36): lớp thường FOU → BE giữ bậc; sang FT vẫn giữ (RP 1.1 → kế RP 1.2); FT có cờ Reset bậc → về RP 1.1', () => {
    const sid = hv();
    const cy = (conn.prepare('SELECT id FROM learning_cycles WHERE student_id = ? ORDER BY seq').get(sid) as any).id as number;
    conn.prepare(`UPDATE learning_cycles SET route = NULL, programme_code = 'FOU', status = 'completed', seq = 1 WHERE id = ?`).run(cy);
    /* CN-3a (rà #743): lộ trình đóng phải có bản chụp (bất biến PR-TK) — dựng thẳng thì ghi luôn, như mọi đường đóng thật. */
    banChup.ghiBanChup(conn, [cy], { lyDo: 'sua_tay', ngay: TODAY });
    const be = Number(conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, started_at, status, created_at) VALUES (?, 2, NULL, 'BE', '2026-08-03', 'active', ?)`)
      .run(sid, new Date().toISOString()).lastInsertRowid);
    conn.prepare(`INSERT INTO discipline_measures (student_id, cycle_id, kind, status, performed_on, note, created_at, created_by) VALUES (?, ?, 'report_1', 'done', ?, 'RP 1.1 ở khoá FOU', ?, ?)`)
      .run(sid, cy, addDays(TODAY, -30), new Date().toISOString(), gvcn.userId);
    const e = em(sid);
    assert(e.chuoi.join() === `${cy},${be}` && e.bac === 1 && e.keTiep.kind === 'report_2' && e.nhanChuoi === 'lớp thường', JSON.stringify({ c: e.chuoi, b: e.bac }));
    conn.prepare(`UPDATE learning_cycles SET status = 'completed' WHERE id = ?`).run(be);
    banChup.ghiBanChup(conn, [be], { lyDo: 'sua_tay', ngay: TODAY });
    const ft = Number(conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, started_at, status, created_at) VALUES (?, 3, 'LT1', '2026-09-07', 'active', ?)`).run(sid, new Date().toISOString()).lastInsertRowid);
    const f = em(sid);
    assert(f.chuoi.join() === `${cy},${be},${ft}` && f.bac === 1 && f.keTiep.kind === 'report_2' && f.nhanChuoi === 'lớp thường → LT1', JSON.stringify({ c: f.chuoi, b: f.bac }));
    conn.prepare('UPDATE learning_cycles SET reset_bac_y_thuc = 1 WHERE id = ?').run(ft);
    const g = em(sid);
    assert(g.chuoi.join() === `${ft}` && g.bac === 0 && g.keTiep.kind === 'report_1', JSON.stringify({ c: g.chuoi, b: g.bac }));
    /* N36: bậc khai ở lộ trình FT (đầu chuỗi theo luật cũ) vẫn tính khi chuỗi nối dài về lớp thường — không còn ở đầu chuỗi. */
    conn.prepare(`INSERT INTO y_thuc_khai_bac (student_id, chuoi_cycle_id, bac, ghi_chu, khai_boi, khai_luc) VALUES (?, ?, 3, 'Khai ở FT', ?, ?)`).run(sid, ft, gvcn.userId, TODAY);
    conn.prepare('UPDATE learning_cycles SET reset_bac_y_thuc = 0 WHERE id = ?').run(ft);
    const h = em(sid);
    assert(h.chuoi.join() === `${cy},${be},${ft}` && h.bac === 3 && h.khai?.cycleId === ft, JSON.stringify({ c: h.chuoi, b: h.bac, k: h.khai }));
  });
  check('YT4 (4) · WL3 đã thực hiện là ngoài thang: không đẩy bậc, vẫn Xác nhận xử lý được ở bậc kế (RP 1.1)', () => {
    const sid = hv();
    conn.prepare(`INSERT INTO discipline_measures (student_id, cycle_id, kind, status, performed_on, note, created_at, created_by)
      VALUES (?, (SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'), 'wl_3', 'done', ?, 'WL3', ?, ?)`)
      .run(sid, sid, addDays(TODAY, -5), new Date().toISOString(), gvcn.userId);
    assert(em(sid).bac === 0 && em(sid).keTiep.kind === 'report_1', 'bậc giữ 0');
    assert(xl(gvcn, sid, [ghiVp(gvbm, sid)]).kind === 'report_1', 'vẫn xử lý được');
  });
  check('YT4 (4) · N246 luật 1 + N503: người khác ghi → GVCN một tin "Vi phạm mới" mỗi lần và MỘT việc "Vi phạm · {HV} (n)" (Ghi nhận / Xử lý, hạn ngày ghi + 4); lần ghi thứ 3 → tin "3 vi phạm trong 2 tuần" + việc chuyển bắt buộc (vẫn một việc); GVCN tự ghi không việc, không tin', () => {
    const sid = hv();
    const v1 = ghiVp(gvbm, sid, addDays(TODAY, -2)); const v2 = ghiVp(gvbm, sid, addDays(TODAY, -1));
    const vpMoi = (v: number) => thongBao(gvcn.userId, `vp-cn:[${v}]`).length;
    assert(vpMoi(v1) === 1 && vpMoi(v2) === 1, 'mỗi lần ghi một tin Vi phạm mới');
    const viecEm = () => (myworkYt.myWork(gvcn).items as any[]).filter((i) => i.studentId === sid && /^yt_/.test(i.group));
    const it = viecEm();
    assert(it.length === 1 && it[0].tieuDe === `Vi phạm · ${hocVienTen(sid)} (2)` && it[0].reason === '2 vi phạm chờ xử lý' && it[0].actionLabel === 'Ghi nhận / Xử lý'
      && it[0].statusLabel === 'Chờ xử lý' && it[0].due === addDays(TODAY, 4) && /mo=xu-ly/.test(it[0].href), JSON.stringify(it));
    const khoi = giaoViecYt.xemGiaoViec(gvcn, 'xu_ly', sid);
    assert(khoi.han === it[0].due && khoi.hanMacDinh === it[0].due, `khối Phụ trách · Hạn = hạn việc (chờ quyết): ${khoi.han} ≠ ${it[0].due}`);
    const v3 = ghiVp(gvbm, sid, TODAY);
    const bb = thongBao(gvcn.userId, `yt-bat-buoc:${sid}:%`);
    assert(bb.length === 1 && /3 vi phạm trong 2 tuần · trước \d\d\/\d\d/.test(bb[0].title) && !vpMoi(v3), JSON.stringify(bb.map((x) => x.title)));
    const it3 = viecEm();
    assert(it3.length === 1 && it3[0].actionLabel === 'Xác nhận xử lý' && it3[0].due === addDays(TODAY, 4) && /^Xử lý vi phạm · /.test(it3[0].tieuDe), `một em một việc: ${JSON.stringify(it3)}`);
    const v4 = ghiVp(gvbm, sid, TODAY);
    assert(thongBao(gvcn.userId, `yt-bat-buoc:${sid}:%`).length === 1 && vpMoi(v4) === 1 && viecEm().length === 1, 'không đôi tin bắt buộc; lần ghi thứ 4 một tin Vi phạm mới; vẫn một việc');
    const sid2 = hv(); const v5 = ghiVp(gvcn, sid2);
    assert(vpMoi(v5) === 0 && thongBao(gvcn.userId, `yt-%:${sid2}:%`).length === 0, 'tự ghi không tự báo');
    assert(!(myworkYt.myWork(gvcn).items as any[]).some((i) => i.studentId === sid2), 'tự ghi không việc cho chính mình');
  });
  /* N158 (cụm) + N246 luật 2: xử lý cả cụm (bỏ tích được); vi phạm bị một lần xử lý bỏ ra → Đã ghi nhận NGAY (bỏ 14 ngày), vẫn chọn được để xử lý (L07). */
  check('YT4 (4) · N158 + N246: xử lý cả cụm — tích sẵn chờ quyết / bắt buộc, bỏ tích một vi phạm → Đã ghi nhận ngay; vi phạm Đã ghi nhận không tích sẵn nhưng chọn được', () => {
    const sid = hv();
    const cu = vpCu(sid, addDays(TODAY, -20)); boRaDb(sid, addDays(TODAY, -20));
    const a = ghiVp(gvbm, sid, addDays(TODAY, -2)); const b = ghiVp(gvbm, sid, addDays(TODAY, -1));
    const e0 = em(sid);
    assert(e0.viPham.get(cu).t === 'da_ghi_nhan' && e0.viPham.get(cu).nhan === 'Đã ghi nhận' && e0.soMoi === 2, JSON.stringify([...e0.viPham]));
    const tick = d.macDinhTick(e0.dsViPham.map((v: any) => ({ id: v.id, t: e0.viPham.get(v.id).t, occurredOn: v.occurredOn })), TODAY);
    assert(tick.tick.sort().join() === [a, b].sort().join() && tick.cuHon.join() === String(cu), `tick ${JSON.stringify(tick)}`);
    xl(gvcn, sid, [a]);   // bỏ tích b
    const e1 = em(sid);
    assert(e1.viPham.get(a).t === 'da_xu_ly' && e1.viPham.get(b).t === 'da_ghi_nhan' && !e1.conViecXuLy, `bỏ tích: ${e1.viPham.get(a).t} · ${e1.viPham.get(b).t}`);
    xl(gvcn, sid, [b, cu]);   // Đã ghi nhận → chọn lại vào lần xử lý
    assert(em(sid).viPham.get(cu).t === 'da_xu_ly' && em(sid).viPham.get(b).t === 'da_xu_ly', 'vi phạm Đã ghi nhận xử lý được');
  });
  const { TRAN_GHI_LO: TRAN_KP } = await import('./tocDoDuong.ts');
  check('YT4 (4) · N246: GVCN chưa quyết → chờ mãi (Quá hạn, không tự vào Lịch sử); Khôi phục Đã ghi nhận → chờ quyết, lần xử lý TRƯỚC Khôi phục không tính lại; Hoàn tác về Đã ghi nhận; GVBM 403', () => {
    const sid = hv();
    const le = vpDb(sid, addDays(TODAY, -60), { tao: `${addDays(TODAY, -60)}T03:00:00.000Z` });
    assert(em(sid).viPham.get(le).t === 'qua_han' && em(sid).viPham.get(le).lyDoQuaHan === 'xem', 'chưa quyết: chờ mãi, Quá hạn');
    assert(!(myworkYt.myWork(gvcn).items as any[]).some((i) => i.studentId === sid && /^yt_/.test(i.group)), 'N246 luật 6: chờ quyết quá hạn > 30 ngày → việc ẩn (N203), vi phạm vẫn Quá hạn ở tab Ý thức');
    const cu = vpCu(sid, addDays(TODAY, -20)); boRaDb(sid, addDays(TODAY, -20), [le]);
    assert(em(sid).viPham.get(cu).nhan === 'Đã ghi nhận', 'bị bỏ ra → Đã ghi nhận');
    assert(loiCua(() => xuLy.khoiPhucViPham(gvbm, cu)).status === 403, 'GVBM không Khôi phục');
    assert(loiCua(() => xuLy.khoiPhucViPham(gvcn, le)).status === 409, 'vi phạm đã xử lý không Khôi phục');
    let truoc = soCauSql();
    xuLy.khoiPhucViPham(gvcn, cu);
    const cauKp = soCauSql() - truoc;
    if (process.env.PISA_IN_DO) console.log(`      [đo] Khôi phục ${cauKp} câu`);
    assert(cauKp <= TRAN_KP.khoiPhuc, `Khôi phục ${cauKp} câu > ${TRAN_KP.khoiPhuc}`);
    assert(em(sid).viPham.get(cu).t === 'moi' && em(sid).viPham.get(cu).han === addDays(TODAY, 4), `Khôi phục → chờ quyết, hạn từ hôm nay: ${JSON.stringify(em(sid).viPham.get(cu))}`);
    assert(loiCua(() => xuLy.khoiPhucViPham(gvcn, cu)).status === 409, 'Khôi phục hai lần → 409');
    const ls = () => conn.prepare(`SELECT old_value, new_value, reason FROM violation_history WHERE violation_id = ? AND field = 'khoi_phuc' ORDER BY id`).all(cu) as any[];
    assert(ls().length === 1 && !!ls()[0].new_value, JSON.stringify(ls()));
    truoc = soCauSql();
    xuLy.hoanTacKhoiPhuc(gvcn, cu);
    const cauHt = soCauSql() - truoc;
    if (process.env.PISA_IN_DO) console.log(`      [đo] Hoàn tác Khôi phục ${cauHt} câu`);
    assert(cauHt <= TRAN_KP.hoanTacKhoiPhuc, `Hoàn tác ${cauHt} câu > ${TRAN_KP.hoanTacKhoiPhuc}`);
    assert(em(sid).viPham.get(cu).nhan === 'Đã ghi nhận' && ls().length === 2 && ls()[1].new_value === null, `Hoàn tác: ${JSON.stringify(ls())}`);
    assert(loiCua(() => xuLy.hoanTacKhoiPhuc(gvcn, cu)).status === 409, 'Hoàn tác khi chưa Khôi phục → 409');
    xuLy.khoiPhucViPham(gvcn, cu);
    const moi = ghiVp(gvbm, sid); xl(gvcn, sid, [moi]);   // lần xử lý SAU Khôi phục bỏ cu ra → Đã ghi nhận ngay
    assert(em(sid).viPham.get(cu).nhan === 'Đã ghi nhận', 'bỏ ra lại sau Khôi phục → Đã ghi nhận');
  });
  check('YT4 (4) · N246: luật 3 bị bỏ ra → Đã ghi nhận (ngưỡng chạm TRƯỚC ngày ghi nhận không sống lại, không Quá hạn); vi phạm có người yêu cầu thì giữ việc; dấu Đã xem cũ = Đã ghi nhận', () => {
    const tao = (sid: number, ngay: string) => vpDb(sid, ngay, { tao: `${ngay}T02:00:00.000Z` });
    const a = hv(); const ba = [-22, -21, -20].map((k) => tao(a, addDays(TODAY, k))); boRaDb(a, addDays(TODAY, -19));
    assert(ba.every((id) => em(a).viPham.get(id).nhan === 'Đã ghi nhận') && em(a).soBatBuoc === 0 && em(a).nhom !== 'qua_han', JSON.stringify([...em(a).viPham]));
    const b = hv(); const yc = tao(b, addDays(TODAY, -21)); conn.prepare('UPDATE violations SET yeu_cau_xu_ly = 1 WHERE id = ?').run(yc); boRaDb(b, addDays(TODAY, -20));
    assert(em(b).viPham.get(yc).t === 'qua_han', `yêu cầu xử lý giữ việc: ${JSON.stringify(em(b).viPham.get(yc))}`);
    const c = hv(); const cu = vpDb(c, addDays(TODAY, -20), { ghiNhan: addDays(TODAY, -14) }); const moi = vpDb(c, addDays(TODAY, -5), { ghiNhan: addDays(TODAY, -5) });
    assert(em(c).viPham.get(cu).nhan === 'Đã ghi nhận' && em(c).viPham.get(moi).nhan === 'Đã ghi nhận', 'Đã xem cũ = Đã ghi nhận');
    xuLy.khoiPhucViPham(gvcn, cu);
    assert(em(c).viPham.get(cu).t === 'moi', 'Khôi phục bỏ qua dấu Đã xem cũ → chờ quyết');
  });
  check('YT4 (4) · N158 (rà code-review): bỏ vi phạm khỏi lần xử lý CŨ (> 14 ngày) khi Sửa → về cụm chờ (Mới), không vào Lịch sử ngay', () => {
    const sid = hv();
    const x = vpCu(sid, addDays(TODAY, -30)); const y = vpCu(sid, addDays(TODAY, -30));
    const m = boRaDb(sid, addDays(TODAY, -30), [x, y]);
    xuLy.suaViPhamXuLy(gvcn, m, { violationIds: [x] });
    assert(em(sid).viPham.get(y).t === 'moi', `bỏ khỏi lần cũ: ${JSON.stringify(em(sid).viPham.get(y))}`);
  });
  check('YT4 (4) · PR-TB2 + N246 luật 5: "Chỉ nhắc nhở" là nhật ký — không tin; lớp không có GVCN → KHÔNG tin "Vi phạm mới" cho Head (việc thay tin)', () => {
    const sid = hv();
    const n = (viol.recordViolation(gvbm, { studentId: sid, category: 'homework', description: 'Nhắc nhở thử', skill: 'writing1', chiNhac: true }) as any).violation.id;
    const tin = thongBao(gvcn.userId, `yt-moi:${n}`);
    assert(!tin.length, `PR-TB2: Nhắc nhở vẫn có tin: ${JSON.stringify(tin)}`);
    assert(!(myworkYt.myWork(gvcn).items as any[]).some((i) => i.studentId === sid && /^yt_/.test(i.group)), 'N246 mục 7: nhắc nhở không sinh việc');
    conn.exec('SAVEPOINT lg11');
    try {
      conn.prepare('UPDATE teacher_assignments SET is_core = 0 WHERE class_id = ?').run(LOP);
      xoaNho();
      const sid3 = hv(); const v = ghiVp(gvbm, sid3);
      const ql = conn.prepare(`SELECT user_id FROM notifications WHERE dedup_key = ?`).all(`yt-moi:${v}`).map((r: any) => r.user_id as number);
      assert(!ql.length && (qlCn(mbId) as number[]).includes(P.mbManager.userId), `không tin: ${ql}`);
    } finally { conn.exec('ROLLBACK TO lg11'); conn.exec('RELEASE lg11'); xoaNho(); }
  });
  /* ---------------------------------------------------------------- LG-12 VI-PHAM-YEU-CAU-XU-LY (chủ SP lời 47, 48) */
  const { TRAN_GHI_LO: TRAN_LG12 } = await import('./tocDoDuong.ts');
  const { migratePrYeuCauXuLy } = await import('../migrate/prYeuCauXuLy.ts');
  /* N230 (chủ SP 15/12): web không còn công tắc, máy chủ bỏ qua `yeuCauXuLy` — giả dòng CŨ đã bật cờ để giữ phép kiểm việc GVCN / "Không xử lý". */
  const ghiYc = (who: any, sid: number) => {
    const id = (viol.recordViolation(who, { studentId: sid, category: 'homework', description: 'Không làm bài, cần GVCN xử lý', skill: 'writing1' }) as any).violation.id as number;
    conn.prepare('UPDATE violations SET yeu_cau_xu_ly = 1 WHERE id = ?').run(id);
    xoaNho();
    return viol.loadViolation(id) as any;
  };
  const viecYt = (who: any, sid: number) => (myworkYt.myWork(loadPrincipal(who.userId)).items as any[]).find((i) => i.key === `yt_xu_ly:${sid}`);
  check('LG-12 (1) · N230 + N246: gửi `yeuCauXuLy: true` (một HV và theo lô) → máy chủ bỏ qua: không cờ, việc GVCN chỉ là "chờ GVCN quyết" (không bắt buộc), không tin', () => {
    const sid = hv();
    const v = (viol.recordViolation(gvbm, { studentId: sid, category: 'homework', description: 'Không làm bài, cần GVCN xử lý', skill: 'writing1', yeuCauXuLy: true } as any) as any).violation;
    assert(v.yeuCauXuLy === false && v.trangThai === 'moi' && viecYt(gvcn, sid)?.actionLabel === 'Ghi nhận / Xử lý', JSON.stringify(v));
    assert((conn.prepare('SELECT yeu_cau_xu_ly y FROM violations WHERE id = ?').get(v.id) as any).y === 0, 'cột giữ 0');
    assert(!thongBao(gvcn.userId, `yt-moi:${v.id}`).length && !thongBao(gvcn.userId, `yt-yc:${v.id}`).length, 'không tin Vi phạm mới, không tin Yêu cầu xử lý');
    const a = hv(), b = hv();
    const r = viol.recordViolations(gvbm, { studentIds: [a, b], lines: [{ category: 'homework', ten: 'Không nộp bài', skill: 'writing1' }], idempotencyKey: `lg12-lo-${a}`, yeuCauXuLy: true } as any);
    assert(r.loi.length === 0 && [a, b].every((x) => viecYt(gvcn, x)?.actionLabel === 'Ghi nhận / Xử lý'), JSON.stringify(r));
  });
  check('LG-12 (2) · N230: vi phạm CŨ đã bật cờ → GVCN vẫn có việc Xử lý vi phạm, hạn như luật 3 (ngày ghi + 4)', () => {
    const sid = hv(); const v = ghiYc(gvbm, sid);
    assert(v.yeuCauXuLy === true && v.khongXuLy === null && v.trangThai === 'can_xu_ly' && v.han === addDays(TODAY, 4), JSON.stringify(v));
    const it = viecYt(gvcn, sid);
    assert(it && it.mine && it.due === addDays(TODAY, 4) && it.reason === '1 vi phạm được yêu cầu xử lý', JSON.stringify(it));
  });
  check('LG-12 (3) · "Không xử lý": lý do < 8 ký tự → 400; xong → việc hết, vi phạm GIỮ ("Không xử lý"), người ghi nhận MỘT tin kèm lý do, lịch sử + nhật ký; lần hai → 409; GVBM → 403; Xác nhận xử lý sau vẫn được', () => {
    const sid = hv(); const v = ghiYc(gvbm, sid);
    assert(loiCua(() => xuLy.khongXuLy(gvcn, v.id, { lyDo: 'ngắn' })).status === 400, 'lý do ngắn');
    assert(loiCua(() => xuLy.khongXuLy(gvbm, v.id, { lyDo: 'HV đã nộp bù rồi ạ' })).status === 403, 'GVBM không có quyền');
    const truoc = soCauSql();
    const r = xuLy.khongXuLy(gvcn, v.id, { lyDo: 'HV đã nộp bù rồi ạ' });
    const cau = soCauSql() - truoc;
    assert(cau <= TRAN_LG12.khongXuLy, `${cau} câu > ${TRAN_LG12.khongXuLy}`);
    assert(r.violation.trangThai === 'da_ghi_nhan' && r.violation.nhanTrangThai === 'Không xử lý' && r.violation.khongXuLy?.lyDo === 'HV đã nộp bù rồi ạ' && r.violation.han === null, JSON.stringify(r.violation));
    assert(!viecYt(gvcn, sid), 'việc xong');
    const tin = thongBao(gvbm.userId, `yt-khong:${v.id}:%`);
    assert(tin.length === 1 && tin[0].kind === 'discipline_de_biet' && tin[0].body === 'HV đã nộp bù rồi ạ' && tin[0].title.startsWith('Không xử lý vi phạm · '), JSON.stringify(tin));
    assert(conn.prepare(`SELECT 1 FROM violation_history WHERE violation_id = ? AND field = 'khong_xu_ly' AND new_value = ?`).get(v.id, 'HV đã nộp bù rồi ạ'), 'lịch sử');
    assert(conn.prepare(`SELECT 1 FROM audit_logs WHERE action = 'violation.khong_xu_ly' AND entity_id = ?`).get(v.id), 'nhật ký');
    assert(loiCua(() => xuLy.khongXuLy(gvcn, v.id, { lyDo: 'HV đã nộp bù rồi ạ' })).status === 409, 'lần hai');
    assert(xl(gvcn, sid, [v.id]).kind === 'report_1', 'Xác nhận xử lý sau vẫn được');
  });
  check('LG-12 (4) · sau "Không xử lý" vi phạm VẪN đếm luật 3 / 2 tuần: thêm 2 vi phạm → bắt buộc lại cả 3; HV đang đủ 3 thì GVCN "Không xử lý" → 400, không đổi gì; QL → 409 hỏi nêu luật, đồng ý → ghi + nhật ký vuotLuat (N50 câu 5)', () => {
    const sid = hv(); const v = ghiYc(gvbm, sid);
    xuLy.khongXuLy(gvcn, v.id, { lyDo: 'Đã nhắc riêng HV trên lớp' });
    ghiVp(gvbm, sid); ghiVp(gvbm, sid);
    const it = viecYt(gvcn, sid);
    assert(it && /^3 vi phạm trong 2 tuần/.test(it.reason) && em(sid).viPham.get(v.id).t === 'can_xu_ly', JSON.stringify(it));
    const s2 = hv(); ghiVp(gvbm, s2); ghiVp(gvbm, s2); const v2 = ghiYc(gvbm, s2);
    assert(loiCua(() => xuLy.khongXuLy(gvcn, v2.id, { lyDo: 'Đã nhắc riêng HV trên lớp' })).status === 400, 'đủ 3 → phải xử lý');
    assert(!(conn.prepare('SELECT khong_xu_ly_luc FROM violations WHERE id = ?').get(v2.id) as any).khong_xu_ly_luc && viecYt(gvcn, s2), 'không đổi gì');
    assert(loiCua(() => xuLy.khongXuLy(P.mbManager, v2.id, { lyDo: 'Head đã meeting với phụ huynh' })).status === 409, 'QL → hỏi');
    voiXacNhan(() => xuLy.khongXuLy(P.mbManager, v2.id, { lyDo: 'Head đã meeting với phụ huynh' }));
    assert((conn.prepare('SELECT khong_xu_ly_luc FROM violations WHERE id = ?').get(v2.id) as any).khong_xu_ly_luc, 'QL vượt → đã ghi');
    const au = conn.prepare(`SELECT after_json a FROM audit_logs WHERE action = 'violation.khong_xu_ly' AND entity_id = ? ORDER BY id DESC LIMIT 1`).get(v2.id) as any;
    assert(JSON.parse(au.a).vuotLuat === true, `nhật ký vuotLuat: ${au?.a}`);
    /* Rà PTA ④: vượt xong thì vi phạm ra khỏi luật 3 / 2 tuần — em hết bắt buộc; N246: hai vi phạm kia còn chờ GVCN quyết (việc chuyển về "Ghi nhận / Xử lý"). */
    assert(viecYt(gvcn, s2)?.actionLabel === 'Ghi nhận / Xử lý' && em(s2).soBatBuoc === 0, `vượt xong hết bắt buộc: ${JSON.stringify(viecYt(gvcn, s2))} · ${em(s2).soBatBuoc}`);
  });
  check('LG-12 (5) · Hoàn tác "Không xử lý": việc quay lại (hạn cũ), tin chưa đọc của người ghi bị gỡ, phản hồi bỏ, lịch sử ghi; Hoàn tác lần hai → 409', () => {
    const sid = hv(); const v = ghiYc(gvbm, sid);
    xuLy.khongXuLy(gvcn, v.id, { lyDo: 'HV đã nộp bù rồi ạ' });
    const truoc = soCauSql();
    const r = xuLy.hoanTacKhongXuLy(gvcn, v.id);
    const cau = soCauSql() - truoc;
    assert(cau <= TRAN_LG12.hoanTacKhongXuLy, `${cau} câu > ${TRAN_LG12.hoanTacKhongXuLy}`);
    assert(r.violation.khongXuLy === null && r.violation.trangThai === 'can_xu_ly' && viecYt(gvcn, sid)?.due === addDays(TODAY, 4), JSON.stringify(r.violation));
    assert(!thongBao(gvbm.userId, `yt-khong:${v.id}:%`).length, 'tin chưa đọc gỡ');
    assert((conn.prepare('SELECT phan_hoi_ngay FROM violations WHERE id = ?').get(v.id) as any).phan_hoi_ngay === null, 'bỏ phản hồi');
    assert(conn.prepare(`SELECT 1 FROM violation_history WHERE violation_id = ? AND field = 'khong_xu_ly' AND new_value IS NULL`).get(v.id), 'lịch sử Hoàn tác');
    assert(loiCua(() => xuLy.hoanTacKhongXuLy(gvcn, v.id)).status === 409, 'lần hai');
    /* Rà #1735 P1: Hoàn tác chỉ trong 60 giây — sau đó Xác nhận xử lý. */
    xuLy.khongXuLy(gvcn, v.id, { lyDo: 'HV đã nộp bù rồi ạ' });
    conn.prepare('UPDATE violations SET khong_xu_ly_luc = ? WHERE id = ?').run(new Date(Date.now() - 2 * 60_000).toISOString(), v.id);
    const qua = loiCua(() => xuLy.hoanTacKhongXuLy(gvcn, v.id));
    assert(qua.status === 409 && /Xác nhận xử lý/.test(qua.msg), JSON.stringify(qua));
  });
  check('LG-12 (8) · rà #1735 P1: lớp KHÔNG có GVCN — vi phạm cũ được yêu cầu → việc yt_xu_ly của Quản lý chi nhánh (Của tôi)', () => {
    conn.exec('SAVEPOINT lg12b');
    try {
      const lop = lopMoi('MB FT LG12K');
      conn.prepare('UPDATE teacher_assignments SET is_core = 0 WHERE class_id = ?').run(lop.id);
      xoaNho();
      const sid = hv(lop.id); const v = ghiYc(loadPrincipal(lop.gvcn.userId), sid);   // nạp lại: GV này giờ chỉ là GV bộ môn của lớp
      assert(v.yeuCauXuLy, JSON.stringify(v));
      const it = (myworkYt.myWork(loadPrincipal(P.mbManager.userId)).items as any[]).find((i) => i.key === `yt_xu_ly:${sid}`);
      assert(it && it.mine && it.ownerId === P.mbManager.userId && it.due === addDays(TODAY, 4) && /được yêu cầu/.test(it.reason), JSON.stringify(it));
    } finally { conn.exec('ROLLBACK TO lg12b'); conn.exec('RELEASE lg12b'); xoaNho(); }
  });
  check('LG-12 (6) · đổi GVCN giữa chừng: việc sang GVCN mới (cùng hạn); GVCN cũ hết việc, "Không xử lý" → 403; GVCN mới làm được', () => {
    const lop = lopMoi('MB FT LG12');
    const sid = hv(lop.id); const v = ghiYc(P.mbManager, sid);
    assert(viecYt(lop.gvcn, sid), 'GVCN cũ có việc');
    conn.prepare('UPDATE teacher_assignments SET user_id = ? WHERE class_id = ? AND is_core = 1').run(P.coreTeacher.userId, lop.id);
    xoaNho();
    const moi = loadPrincipal(P.coreTeacher.userId), cu = loadPrincipal(lop.gvcn.userId);
    assert(!viecYt(cu, sid) && viecYt(moi, sid)?.due === addDays(TODAY, 4), 'việc sang GVCN mới');
    assert(loiCua(() => xuLy.khongXuLy(cu, v.id, { lyDo: 'Không phải lớp tôi nữa' })).status === 403, 'GVCN cũ');
    assert(xuLy.khongXuLy(moi, v.id, { lyDo: 'Đã trao đổi với HV' }).ok, 'GVCN mới');
  });
  check('LG-12 (7) · migrate prYeuCauXuLy chạy 2 lần không đổi (cột đã có)', () => {
    const a: string[] = []; migratePrYeuCauXuLy(conn, a); migratePrYeuCauXuLy(conn, a);
    assert(a.length === 0, a.join(' | '));
  });
  check('YT4 (4) · PR-TB2 (N209 bảng 5, thay K5-16): QL "để biết" khi WL1 / RP 2.1 là nhật ký — không tin; RP 1.1 không báo', () => {
    const sid = hv();
    const cho = [1, 2, 3].map(() => ghiVp(gvbm, sid));   // N384: ghi trước mọi lần
    const r1 = xl(gvcn, sid, [cho[0]]);
    xl(gvcn, sid, [cho[1]]);
    const w1 = xl(gvcn, sid, [cho[2]], thuWl(sid));
    assert(thongBao(P.mbManager.userId, `yt-xu-ly:${r1.id}`).length === 0, 'RP 1.1 không báo');
    const n = thongBao(P.mbManager.userId, `yt-xu-ly:${w1.id}`);
    assert(!n.length && xuLy.xemXuLy(gvcn, w1.id), `PR-TB2: QL vẫn nhận tin WL1: ${JSON.stringify(n)}`);
  });
  check('YT4 (4) · GET /students/:id/y-thuc: thang một dòng 6 bậc + RP 3.1, tick mặc định (K3-36), dòng thời gian trộn, dòng đếm cuối theo nhóm', () => {
    const sid = hv();
    const a = ghiVp(gvbm, sid, addDays(TODAY, -1)); ghiVp(gvbm, sid, TODAY, 'attendance');
    xl(gvcn, sid, [a]);
    const hs = xuLy.yThucHocVien(gvcn, sid);
    assert(hs.dongThang.length === 7 && hs.dongThang[0].trangThai === 'qua' && hs.dongThang[1].trangThai === 'lan-nay', 'thang');
    assert(hs.macDinh.tick.length === 1 && hs.dongThoiGian.some((x: any) => x.loai === 'xu-ly' && x.nhan === 'RP 1.1'), 'tick + dòng xử lý');
    assert(hs.demCuoi.tong === 2 && hs.demCuoi.theoNhom.length === 2 && hs.canManage && hs.coTheKhai, JSON.stringify(hs.demCuoi));   // N66: đã xử lý vẫn khai được
  });

  // ------------------------------------------------------------------ Task 5 · Đề xuất QL duyệt (thẻ y_thuc) + Báo QL (bao_len_y_thuc)
  const theCho = (loai: string, doiTuongId: number) => conn.prepare(`SELECT * FROM yeu_cau_duyet WHERE loai = ? AND doi_tuong_id = ? ORDER BY id DESC`).get(loai, doiTuongId) as any;
  const deXuatGui = (who: any, sid: number, kind: string, ids: number[], extra: Record<string, unknown> = {}) => {
    const nhap = xuLy.deXuat(who, sid, { kind, violationIds: ids, note: 'HV vi phạm nhiều lần, cần Head quyết', ...extra });
    attachments.addLink(who, { ownerType: 'discipline_measure', ownerId: nhap.id, url: 'https://example.com/bang-chung', displayName: 'Biên bản' });
    return xuLy.guiDeXuat(who, nhap.id);
  };
  const attachments: any = await import('../platform/attachments.ts');

  check('YT4 (5) · Đề xuất: WL3 đề xuất được bất kỳ lúc nào (không cần là bậc kế); bậc kế (mặc định) → 400 — TINH-HINH: vượt bậc nay đề xuất được; "Khác" thiếu tên → 400', () => {
    const sid = hv(); const v = ghiVp(gvbm, sid);
    assert(xuLy.deXuat(gvcn, sid, { kind: 'wl_3', violationIds: [v], note: 'Đề xuất WL3 sớm' }).kind === 'wl_3', 'WL3 bất kỳ lúc nào');
    assert(/Chọn cách cần Head duyệt/.test(loiCua(() => xuLy.deXuat(gvcn, sid, { kind: 'report_1', violationIds: [v], note: 'Bậc kế là mặc định' })).msg), 'bậc kế');
    assert(xuLy.deXuat(gvcn, sid, { kind: 'report_2', violationIds: [v], note: 'Vượt bậc lên RP 1.2' }).kind === 'report_2', 'vượt bậc');
    assert(/Khác/.test(loiCua(() => xuLy.deXuat(gvcn, sid, { kind: 'other', customName: 'x', violationIds: [v], note: 'Loại khác thiếu tên' })).msg), 'Khác');
  });
  check('YT4 (5) · (N117: tệp tuỳ chọn) nháp chưa gửi không đổi trạng thái vi phạm; xoá được nháp, không xoá được đề xuất đã gửi', () => {
    const sid = hv(); const v = ghiVp(gvbm, sid);
    const nhap = xuLy.deXuat(gvcn, sid, { kind: 'suspension', violationIds: [v], note: 'Đình chỉ vì vi phạm nặng' });
    assert(em(sid).viPham.get(v).t === 'moi' && em(sid).deXuat === null, 'nháp không vào trạng thái');
    xuLy.xoaNhap(gvcn, nhap.id);
    assert(!conn.prepare('SELECT 1 FROM discipline_measures WHERE id = ?').get(nhap.id), 'đã xoá nháp');
    const gui = deXuatGui(gvcn, sid, 'suspension', [v]);
    assert(/chưa gửi/.test(loiCua(() => xuLy.xoaNhap(gvcn, gui.id)).msg), 'không xoá đề xuất đã gửi');
  });
  check('YT4 (5) · Gửi → thẻ y_thuc chờ, hạn hôm nay + 4, bằng chứng có id tệp; vi phạm "Chờ QL duyệt", nhóm HV Chờ QL duyệt', () => {
    const sid = hv(); const ids = ba3(sid);
    const m = deXuatGui(gvcn, sid, 'meeting_cx', ids);
    const the = theCho('y_thuc', m.id);
    const tep = (conn.prepare(`SELECT id FROM attachments WHERE owner_type = 'discipline_measure' AND owner_id = ?`).all(m.id) as any[]).map((r) => r.id);
    assert(the.trang_thai === 'cho' && the.han_duyet === addDays(TODAY, 4) && JSON.parse(the.bang_chung).join() === tep.join() && the.nguoi_xin === gvcn.userId, JSON.stringify(the));
    assert(ids.every((x) => em(sid).viPham.get(x).nhan === 'Chờ Head duyệt') && em(sid).nhom === 'cho_duyet', 'nhãn + nhóm');
  });
  check('YT4 (5) · (bấm thử) thẻ Ý thức nói có bao nhiêu bằng chứng — QL biết mà bấm Mở xem trước khi duyệt (V4-10)', () => {
    const sid = hv(); deXuatGui(gvcn, sid, 'suspension', [ghiVp(gvbm, sid)]);
    const the = yc.hopChoDuyet(P.mbManager, { studentId: sid }).the.find((x: any) => x.loai === 'y_thuc');
    assert(/1 bằng chứng/.test(the.phu ?? '') && /tab=y-thuc/.test(the.mo ?? ''), JSON.stringify([the.phu, the.dong]));   // #6: bằng chứng xem trong panel duyệt
  });
  check('YT4 (5) · GVCN không duyệt được (403) — thẻ chỉ QL / Quản trị (T69, K5-32)', () => {
    const sid = hv(); const m = deXuatGui(gvcn, sid, 'suspension', [ghiVp(gvbm, sid)]);
    assert(loiCua(() => yc.duyetYeuCau(gvcn, theCho('y_thuc', m.id).id)).status === 403, 'GVCN duyệt');
  });
  check('YT4 (5) · QL duyệt Đình chỉ → xong ngay (N278 ②): "Đã xử lý · Đình chỉ học tạm thời", ngày thực hiện = ngày duyệt; thẻ nói "Bậc thang kế tiếp: RP 1.1"; bậc GIỮ (M-11)', () => {
    const sid = hv(); const v = ghiVp(gvbm, sid);
    const m = deXuatGui(gvcn, sid, 'suspension', [v]);
    const the = yc.hopChoDuyet(P.mbManager, { studentId: sid }).the.find((x: any) => x.loai === 'y_thuc');
    assert(the.tieuDe === 'Ngoài thang · Đình chỉ học tạm thời' && the.dong.some((d: string) => d === 'Bậc thang kế tiếp: RP 1.1'), JSON.stringify(the.dong));
    yc.duyetYeuCau(P.mbManager, the.id);
    const r = conn.prepare('SELECT status, quyet_luc, performed_on FROM discipline_measures WHERE id = ?').get(m.id) as any;
    assert(r.status === 'done' && r.quyet_luc === TODAY && r.performed_on === TODAY, JSON.stringify(r));
    assert(em(sid).viPham.get(v).nhan === 'Đã xử lý · Đình chỉ học tạm thời' && em(sid).bac === 0, 'bậc giữ');
  });
  check('YT4 (5) · QL từ chối → vi phạm về Cần xử lý từ ngày quyết, bậc giữ; lý do ở thẻ; người đề xuất nhận thông báo', () => {
    const sid = hv(); const v = ghiVp(gvbm, sid);
    const m = deXuatGui(gvcn, sid, 'suspension', [v]);
    const theId = theCho('y_thuc', m.id).id;
    yc.tuChoiYeuCau(P.mbManager, theId, 'Chưa đủ căn cứ để đình chỉ');
    const e = em(sid);
    assert(e.viPham.get(v).t === 'can_xu_ly' && e.han === addDays(TODAY, 4) && e.bac === 0, JSON.stringify(e.viPham.get(v)));
    assert(theCho('y_thuc', m.id).ly_do_tu_choi === 'Chưa đủ căn cứ để đình chỉ' && thongBao(gvcn.userId, `duyet_ket_qua:${theId}`).length === 1, 'thẻ + thông báo');
  });
  check('YT4 (5) · WL3 duyệt (xong ngay — N278 ②) → ngoài thang, bậc GIỮ 6 (WL2), bậc kế vẫn RP 3.1', () => {
    const sid = hv();
    xuLy.khaiBac(gvcn, sid, { bac: 6, ghiChu: 'WL2 tháng 8 (giấy)' });
    const m = deXuatGui(gvcn, sid, 'wl_3', [ghiVp(gvbm, sid)]);
    yc.duyetYeuCau(P.mbManager, theCho('y_thuc', m.id).id);
    assert(em(sid).bac === 6 && em(sid).keTiep.kind === 'report_7', `bậc ${em(sid).bac}`);
  });
  check('YT4 (5) · MA-QL-VIEC (PTA 16/11, thay Q-D): QL gửi đề xuất → áp thẳng một bước, không thẻ Chờ duyệt; đã duyệt, nhãn giữ', () => {
    const sid = hv();
    const m = deXuatGui(P.mbManager, sid, 'other', [ghiVp(gvbm, sid)], { customName: 'Meeting với phụ huynh tại trung tâm' });
    const v = xuLy.xemXuLy(P.mbManager, m.id);
    assert(!theCho('y_thuc', m.id) && v.status === 'done' && v.nhan === 'Meeting với phụ huynh tại trung tâm', JSON.stringify(v));
  });
  check('YT4 (5) · N206 Q1: HV Quá hạn / Head đã duyệt chưa thực hiện quá 5 ngày → KHÔNG thẻ Báo Head (Head xem quá hạn ở Tổng quan); N246: chờ quyết quá 5 ngày = Quá hạn ở việc GVCN', () => {
    const sid0 = hv(); ba3(sid0, addDays(TODAY, -12));
    const sid = hv(); vpDb(sid, addDays(TODAY, -8));
    const sid2 = hv(); const v2 = ghiVp(gvbm, sid2);
    const m = deXuatGui(gvcn, sid2, 'suspension', [v2]);
    yc.duyetYeuCau(P.mbManager, theCho('y_thuc', m.id).id);
    conn.prepare(`UPDATE discipline_measures SET quyet_luc = ? WHERE id = ?`).run(addDays(TODAY, -6), m.id);
    yc.quetYeuCau(TODAY);
    for (const x of [sid0, sid, sid2]) assert(!theCho('bao_len_y_thuc', x), `HV ${x}: không thẻ Báo Head`);
    const e = em(sid);
    assert(e.nhom === 'qua_han' && [...e.viPham.values()].every((x: any) => x.t === 'qua_han' && x.lyDoQuaHan === 'xem') && e.hanXem === addDays(TODAY, -4), `chờ quyết quá hạn: ${JSON.stringify([...e.viPham.values()])}`);
    const it = (myworkYt.myWork(P.coreTeacher).items as any[]).find((i) => i.studentId === sid);
    assert(it?.urgency === 'overdue' && it.statusLabel === 'Quá hạn' && it.actionLabel === 'Ghi nhận / Xử lý', `việc GVCN quá hạn: ${JSON.stringify(it)}`);
  });
  check('YT4 (5) · Thẻ Ý thức tự đóng khi đề xuất không còn chờ (HV lưu trữ) — "Không còn chờ duyệt"', () => {
    const sid = hv(); const m = deXuatGui(gvcn, sid, 'suspension', [ghiVp(gvbm, sid)]);
    conn.prepare(`UPDATE students SET archived_at = ? WHERE id = ?`).run(TODAY, sid);
    yc.quetYeuCau(TODAY);
    const the = theCho('y_thuc', m.id);
    conn.prepare(`UPDATE students SET archived_at = NULL WHERE id = ?`).run(sid);
    assert(the.trang_thai === 'tu_dong' && the.ly_do_dong === 'Không còn chờ duyệt', JSON.stringify(the));
  });

  // ------------------------------------------------------------------ Task 6 · việc Ý thức thật có hạn + Tổng quan + chuyển lớp
  const myworkSvc: any = await import('../worklist/mywork.ts');
  const authN64: any = await import('../auth.ts');
  const ltSvc: any = await import('../classes/luatLoTrinh.ts');
  const viec = (who: any, key: string, o: Record<string, unknown> = {}) => (myworkSvc.myWork(who, o).items as any[]).find((x) => x.key === key);

  check('YT4 (6) · GVCN có việc "Xử lý vi phạm · {HV} (3) · bậc kế tiếp: RP 1.1", hạn = min(chờ quyết của vi phạm đầu, ngày ghi thứ 3 + 4) (N246), mở tab lớp chọn sẵn HV + panel', () => {
    const sid = hv(); ba3(sid);
    const it = viec(gvcn, `yt_xu_ly:${sid}`);
    assert(it && it.group === 'yt_xu_ly' && it.due === addDays(TODAY, 1) && it.mine, JSON.stringify(it));
    assert(/^Xử lý vi phạm · YT4 HV \d+ \(3\) · bậc kế tiếp: RP 1\.1$/.test(it.tieuDe) && it.href === `/hoc-vien/lop/${LOP}?tab=y-thuc&hv=${sid}&mo=xu-ly`, `${it.tieuDe} · ${it.href}`);
    assert(d.nhomViecCua('yt_xu_ly') === 'y-thuc' && d.LOAI_HAN_CUA_VIEC.yt_xu_ly === 'xu-ly-vi-pham', 'nhóm + loại hạn');
  });
  check('YT4 (6) · Quá hạn → urgency overdue; nhóm "Ý thức & Phối hợp" TỰ MỞ (bỏ luật W02)', () => {
    const sid = hv(); ba3(sid, addDays(TODAY, -12));
    const it = viec(gvcn, `yt_xu_ly:${sid}`);
    assert(it?.urgency === 'overdue' && it.statusLabel === 'Quá hạn', JSON.stringify(it));
    const g = d.gomNhomViec([it]).find((x: any) => x.key === 'y-thuc');
    assert(g?.moSan === true && g.quaHan === 1, JSON.stringify(g));
  });
  check('YT4 (6) · GVBM không có việc Ý thức; HV Tạm dừng không sinh việc (T65)', () => {
    const sid = hv(); ba3(sid);
    assert(!viec(gvbm, `yt_xu_ly:${sid}`), 'GVBM');
    conn.prepare(`UPDATE students SET status = 'inactive' WHERE id = ?`).run(sid);
    assert(!viec(gvcn, `yt_xu_ly:${sid}`), 'Tạm dừng');
    conn.prepare(`UPDATE students SET status = 'active' WHERE id = ?`).run(sid);
  });
  check('YT4 (6) · Xác nhận xử lý xong → dòng biến mất; gửi đề xuất → "Xử lý vi phạm" hết, ra khỏi Công việc', () => {
    const sid = hv(); const ids = ba3(sid);
    xl(gvcn, sid, ids);
    assert(!viec(gvcn, `yt_xu_ly:${sid}`), 'xử lý xong');
    const s2 = hv(); const ids2 = ba3(s2);
    deXuatGui(gvcn, s2, 'suspension', ids2);
    assert(!viec(gvcn, `yt_xu_ly:${s2}`), 'đã gửi đề xuất');
  });
  /* N64 (chủ SP 22/11 "Có, làm thay" — thay SV-SO1 "QL chỉ theo dõi"): QL / Quản trị ở góc nhìn QL làm thay "Xử lý vi phạm" của GVCN —
     cờ `lamThay` = đúng quyền máy chủ kiểm khi lưu (DISCIPLINE_MANAGE); Head chi nhánh khác / GVBM: cờ false, lưu 403, DB không đổi. */
  /* N64 (PTA rà #1983 — "mọi loại việc"): cờ lamThay của các loại còn lại = phép kiểm máy chủ khi lưu; Head chi nhánh khác / GVBM false. */
  check('N64-2 · cờ lamThay: Khai bậc · Phối hợp · Hỏi tình hình · Trả lại (trừ người trả) · Bước tiếp · Thi thật · Xem NX S · Mini Test — Head lớp true, Head CP / GVBM false; khai bậc Head lưu 200, CP / GVBM 403 DB không đổi', () => {
    const sid = hv();
    const dong = (group: string, o: Record<string, unknown> = {}) => ({ key: `${group}:${sid}`, group, classId: LOP, studentId: sid, caseId: null, ownerId: gvcn.userId, mine: false, ...o }) as any;
    const lt = (p: any, it: any) => myworkSvc.lamThayCua(p, [it])(it);
    for (const g of ['khai_bac', 'phoi_hop', 'yt_hoi_tinh_hinh', 'yt_tra_lai', 'buoc_tiep', 'thi_that', 'xem_nx_s', 'mini_test']) {
      const it = dong(g);
      assert(lt(P.mbManager, it) === true, `Head lớp: ${g} phải true`);
      assert(lt(P.cpManager, it) === false && lt(gvbm, it) === false, `Head CP / GVBM: ${g} phải false`);
    }
    assert(lt(P.mbManager, dong('yt_tra_lai', { nguoiTraId: P.mbManager.userId })) === false, 'người trả không làm thay việc trả lại của mình');
    /* PTA rà #1989 P1: "Của một GV" — dòng Mini Test mang cờ đặt sẵn của GV đang được xem; người xem không quyền (GVBM / Head CP) vẫn false. */
    assert(lt(gvbm, dong('mini_test', { lamThay: true })) === false && lt(P.cpManager, dong('mini_test', { lamThay: true })) === false, 'mini_test: không tin cờ đặt sẵn');
    const gvcnSo = (myworkSvc.viecCuaNguoi(P.mbManager, gvcn.userId).items as any[]).filter((i) => i.group === 'mini_test');
    assert(gvcnSo.every((i) => i.lamThay === lt(P.mbManager, i)), '"Của một GV": cờ Mini Test = quyền người xem');
    assert(lt(P.mbManager, dong('khai_bac', { classId: null })) === false && lt(P.mbManager, dong('khai_bac', { ownerId: null })) === false, 'không lớp / chưa có người: false');
    /* Khai bậc — cùng quyền máy chủ: Head lưu được (200), Head CP / GVBM 403, DB không đổi. */
    const khai = () => (conn.prepare('SELECT COUNT(*) n FROM y_thuc_khai_bac WHERE student_id = ?').get(sid) as any).n as number;
    for (const [ten, p] of [['Head CP', P.cpManager], ['GVBM', gvbm]] as const) {
      assert(loiCua(() => xuLy.khaiBac(p, sid, { bac: 1, ghiChu: 'RP 1.1 tháng 8' })).status === 403 && khai() === 0, `${ten}: 403, DB không đổi`);
    }
    xuLy.khaiBac(P.mbManager, sid, { bac: 1, ghiChu: 'RP 1.1 tháng 8 (Head khai thay)' });
    assert(khai() === 1 && (conn.prepare('SELECT khai_boi FROM y_thuc_khai_bac WHERE student_id = ?').get(sid) as any).khai_boi === P.mbManager.userId, 'Head khai thay: đã ghi, người khai = Head');
  });
  check('N64 · Xử lý vi phạm: QL + QT (góc nhìn QL) lamThay true, lưu 200 ghi đúng người làm; Head CP / GVBM lamThay false, 403, DB không đổi', () => {
    const { apGocNhin } = authN64;
    conn.exec('SAVEPOINT n64');
    try {
      const sid = hv(); const ids = ba3(sid); const s2 = hv(); const ids2 = ba3(s2);
      conn.prepare(`INSERT INTO user_roles (user_id, role_id, branch_id, status, created_at) VALUES (?, (SELECT id FROM roles WHERE key = 'manager'), ?, 'active', ?)`)
        .run(P.admin.userId, mbId, new Date().toISOString());
      xoaNho();
      const qt = apGocNhin(loadPrincipal(P.admin.userId), 'manager');
      for (const [ten, p, s] of [['QL', P.mbManager, sid], ['QT góc nhìn QL', qt, s2]] as const) {
        const it = viec(p, `yt_xu_ly:${s}`, { nguoi: 'tat-ca' });
        assert(it && !it.mine && it.ownerId === gvcn.userId && it.lamThay === true, `${ten}: ${JSON.stringify(it && { m: it.mine, o: it.ownerId, lt: it.lamThay })}`);
      }
      const dong = viec(P.mbManager, `yt_xu_ly:${sid}`, { nguoi: 'tat-ca' });
      const soLan = () => (conn.prepare('SELECT COUNT(*) n FROM discipline_measures WHERE student_id = ?').get(sid) as any).n as number;
      for (const [ten, p] of [['Head CP', P.cpManager], ['GVBM', gvbm]] as const) {
        assert(!myworkYt.lamThayCua(p, [dong])(dong), `${ten}: lamThay false`);
        assert(loiCua(() => xl(p, sid, ids)).status === 403, `${ten} phải 403`);
        assert(soLan() === 0, `${ten}: DB không đổi`);
      }
      const a = xl(P.mbManager, sid, ids);
      const b = xl(qt, s2, ids2);
      const m = (id: number) => conn.prepare('SELECT created_by, confirmed_by FROM discipline_measures WHERE id = ?').get(id) as any;
      assert(m(a.id).created_by === P.mbManager.userId && m(a.id).confirmed_by === P.mbManager.userId, `QL: người làm = QL ${JSON.stringify(m(a.id))}`);
      assert(m(b.id).created_by === P.admin.userId && m(b.id).confirmed_by === P.admin.userId, `QT: người làm = QT ${JSON.stringify(m(b.id))}`);
      assert(conn.prepare(`SELECT 1 FROM audit_logs WHERE action = 'discipline.handle' AND entity_id = ? AND actor_user_id = ?`).get(a.id, P.mbManager.userId), 'nhật ký ghi QL');
      xoaNho();
      assert(!viec(P.mbManager, `yt_xu_ly:${sid}`, { nguoi: 'tat-ca' }) && !viec(gvcn, `yt_xu_ly:${sid}`), 'làm thay xong: việc hết ở cả QL lẫn GVCN');
    } finally { conn.exec('ROLLBACK TO n64'); conn.exec('RELEASE n64'); xoaNho(); }
  });
  check('YT4 (6) · N246: vi phạm người khác ghi → việc `yt_xu_ly` (một việc, không loại "Xem" riêng) ở Công việc + hồ sơ HV', () => {
    const sid = hv(); const v = ghiVp(gvbm, sid);
    const ds = (myworkSvc.myWork(gvcn, {}).items as any[]).filter((i) => i.studentId === sid);
    assert(ds.length === 1 && ds[0].key === `yt_xu_ly:${sid}`, `Công việc: ${JSON.stringify(ds)}`);
    assert(!/yt_xem/.test(fs.readFileSync(path.join(REPO3, 'server/src/students/viecHocVien.ts'), 'utf8').replace(/LG-11 bỏ `yt_xem`/, '')), 'hồ sơ HV');
    assert(em(sid).viPham.get(v)?.t === 'moi', 'chờ quyết');
  });
  check('YT4 (6) · N278 ② (PR-70): QL duyệt → GVCN KHÔNG có việc "Thực hiện xử lý" (lần xử lý xong ngay, chỉ còn việc TVV)', () => {
    const sid = hv(); const m = deXuatGui(gvcn, sid, 'suspension', [ghiVp(gvbm, sid)]);
    yc.duyetYeuCau(P.mbManager, theCho('y_thuc', m.id).id);
    assert(!viec(gvcn, `yt_thuc_hien:${m.id}`), 'không việc Thực hiện xử lý');
  });
  check('YT4 (6) · QL "Của GV" (nguoi=tat-ca) thấy dòng của GVCN (OV-12h: không còn Nhắc); "Của tôi" của QL thì không', () => {
    const sid = hv(); ba3(sid, addDays(TODAY, -12));
    const it = viec(P.mbManager, `yt_xu_ly:${sid}`, { nguoi: 'tat-ca' });
    assert(it && !it.mine && it.ownerId === gvcn.userId && !('nhac' in it), JSON.stringify(it));
    assert(!viec(P.mbManager, `yt_xu_ly:${sid}`), 'Của tôi');
  });
  check('YT4 (6) · Chuyển lớp: thông báo cho GVCN lớp mới kèm "· đang có n vi phạm cần xử lý" (K5-18)', () => {
    const sid = hv(); ba3(sid);
    const moi = lopMoi('MB FT YT4TB');
    ltSvc.thongBaoChuyenVao({ sid, tenHocVien: 'HV thử', enrollmentMoiId: 900000 + sid, actorUserId: P.admin.userId, tuMa: 'MB FT 101', tuChiNhanh: 'Monbay',
      lyDo: null, denLop: { id: moi.id, code: 'MB FT YT4TB', branchId: mbId } });
    const tb = thongBao(moi.gvcn.userId, `transfer:${900000 + sid}`);
    assert(tb.length === 1 && /· đang có 3 vi phạm cần xử lý$/.test(tb[0].body), JSON.stringify(tb));
  });
  check('YT4 (6) · Hai loại hạn Ý thức cũ đã bỏ; "Xử lý vi phạm · hạn dd/mm/yyyy"; dòng nhắc chỉ còn Phối hợp SOS', () => {
    assert(!(d.DEADLINE_KINDS as readonly string[]).some((k) => k === 'thuc-hien-y-thuc' || k === 'hoan-thanh-y-thuc'), 'loại cũ');
    assert(d.deadlineView({ kind: 'xu-ly-vi-pham', due: '2026-09-18', today: TODAY }).text === 'Xử lý vi phạm · hạn 18/09/26', 'nhãn hạn');
    /* PR-VAI-a (K5-10): dòng nhắc mềm Phối hợp SOS đã thành việc thật — YThucReminders.tsx đã xoá cùng /y-thuc/my-coordination. */
    const f3 = path.join(REPO3, 'web/src/modules/yThuc/YThucReminders.tsx');
    assert(!fs.existsSync(f3) || !/my-warnings/.test(fs.readFileSync(f3, 'utf8')), 'còn gọi /y-thuc/my-warnings');
  });

  // ------------------------------------------------------------------ Task 7 · chỉ số và Phân tích Ý thức theo trạng thái v4
  const tk: any = await import('../yThuc/thongKe.ts');
  const ptYt: any = await import('../phanTich/yThucPhanTich.ts');
  const ms7 = (id: string, f: Record<string, unknown> = {}) => tk.yThucMetric(P.mbManager, id, { branchId: mbId, ...f });

  check('YT4 (7) · vi-pham-chua-xu-ly = Mới + Cần xử lý + Quá hạn; Đã ghi nhận, Chờ QL duyệt, Đã xử lý KHÔNG tính (K1-26)', () => {
    const lop = lopMoi('MB FT YT4M1');
    const a = hv(lop.id); const moi = vpDb(a, TODAY); const ghi = vpCu(a, addDays(TODAY, -20)); boRaDb(a, addDays(TODAY, -20));   // N158: bị bỏ ra → Lịch sử
    const b = hv(lop.id); const bb = ba3(b);
    const c = hv(lop.id); const cc = vpDb(c, TODAY); deXuatGui(lop.gvcn, c, 'suspension', [cc]);
    const ids = ms7('vi-pham-chua-xu-ly', { classId: lop.id }).ids as number[];
    assert(ids.includes(moi) && bb.every((x) => ids.includes(x)) && !ids.includes(ghi) && !ids.includes(cc) && ids.length === 4, JSON.stringify(ids));
  });
  check('YT4 (7) · bien-phap-da-thuc-hien: lần xử lý xong (theo ngày thực hiện) — MỘT lần dù gom 3 vi phạm; đề xuất chờ chưa tính, Head duyệt (= xong, N278 ②) thì tính', () => {
    const sid = hv(); const m = xl(gvcn, sid, ba3(sid));
    const s2 = hv(); const d2 = deXuatGui(gvcn, s2, 'suspension', [ghiVp(gvbm, s2)]);
    const da = () => ms7('bien-phap-da-thuc-hien', { from: TODAY, to: TODAY }).ids as number[];
    assert(da().filter((x) => x === m.id).length === 1 && !da().includes(d2.id), 'một lần; đề xuất chưa tính');
    yc.duyetYeuCau(P.mbManager, theCho('y_thuc', d2.id).id);
    assert(da().includes(d2.id), 'Head duyệt thì tính');
  });
  /* N66 (PTA rà #2016; N278 ② dời từ "Đã thực hiện" về lúc Head duyệt): đề xuất bậc thang tạo trước khi GVCN sửa cấp bậc → Head duyệt 409, đề xuất còn chờ. */
  check('N66 · đề xuất vượt bậc (WL1), GVCN sửa cấp bậc sau đó → Head duyệt 409, đề xuất còn chờ; ngoài thang vẫn duyệt được', () => {
    const sid = hv(); const cho = [1, 2].map(() => ghiVp(gvbm, sid)); xl(gvcn, sid, [cho[0]]);   // N384: ghi trước mọi lần
    const d = deXuatGui(gvcn, sid, 'wl_1', [cho[1]]);
    conn.prepare(`UPDATE discipline_measures SET created_at = '2026-01-01T00:00:00.000Z' WHERE id = ?`).run(d.id);
    yc.duyetYeuCau(P.mbManager, xuLy.khaiBac(gvcn, sid, { bac: 0, ghiChu: 'Thực ra chưa xử lý lần nào' }).yeuCauId);   // N580: khai thấp hơn qua Head
    const l = loiCua(() => yc.duyetYeuCau(P.mbManager, theCho('y_thuc', d.id).id));
    const st = (conn.prepare('SELECT status FROM discipline_measures WHERE id = ?').get(d.id) as any).status;
    assert(l.status === 409 && /Bậc HV đã đổi/.test(l.msg) && st === 'cho_duyet' && em(sid).bac === 0, JSON.stringify({ l, st }));
    const s2 = hv(); const d2 = deXuatGui(gvcn, s2, 'suspension', [ghiVp(gvbm, s2)]);
    conn.prepare(`UPDATE discipline_measures SET created_at = '2026-01-01T00:00:00.000Z' WHERE id = ?`).run(d2.id);
    xuLy.khaiBac(gvcn, s2, { bac: 2, ghiChu: 'R2 bản giấy' });
    yc.duyetYeuCau(P.mbManager, theCho('y_thuc', d2.id).id);
    assert((conn.prepare('SELECT status FROM discipline_measures WHERE id = ?').get(d2.id) as any).status === 'done', 'ngoài thang: ghi được');
  });
  check('YT4 (7) · bien-phap-theo-loai: mười loại (+ report_tiep = RP 3.1+, loai-cu cho dòng cũ, Q2) tách riêng; lọc kind; tổng = bien-phap-da-thuc-hien', () => {
    const sid = hv(); const cho = [1, 2].map(() => ghiVp(gvbm, sid)); xl(gvcn, sid, [cho[0]]); const r2 = xl(gvcn, sid, [cho[1]]);   // N384: ghi trước mọi lần
    const r = ms7('bien-phap-theo-loai');
    assert(Object.keys(r.byKind).join() === [...d.MEASURE_KINDS, 'report_tiep', 'loai-cu'].join(), Object.keys(r.byKind).join());
    assert(r.byKind.report_2.includes(r2.id) && !r.byKind.report_1.includes(r2.id), 'RP 1.2 riêng');
    assert(ms7('bien-phap-theo-loai', { kind: 'report_2' }).ids.join() === r.byKind.report_2.join(), 'lọc kind');
    assert(r.ids.length === ms7('bien-phap-da-thuc-hien').ids.length, 'tổng các loại = tổng chỉ số');
  });
  check('YT4 (7) · bien-phap-cho-duyet (thay "đang chuẩn bị"): đề xuất gửi → vào tập; QL duyệt → ra', () => {
    const sid = hv(); const m = deXuatGui(gvcn, sid, 'meeting_cx', [ghiVp(gvbm, sid)]);
    assert(ms7('bien-phap-cho-duyet').byKind.meeting_cx.includes(m.id), 'vào');
    yc.duyetYeuCau(P.mbManager, theCho('y_thuc', m.id).id);
    assert(!ms7('bien-phap-cho-duyet').ids.includes(m.id), 'ra');
    assert(d.metricById('bien-phap-dang-chuan-bi') === null && d.metricById('bien-phap-cho-duyet'), 'sổ chỉ số');
  });
  check('YT4 (7) · hv-theo-bac: HV đang học chia bậc 0–7 (7 = RP 3.1+) theo cửa trạng thái; khai bậc 2 → khoá "2"', () => {
    const sid = hv(); xuLy.khaiBac(gvcn, sid, { bac: 2, ghiChu: 'RP 1.2 (giấy)' });
    const s0 = hv();
    const r = ms7('hv-theo-bac');
    assert(Object.keys(r.byKind).join() === '0,1,2,3,4,5,6,7' && r.byKind['2'].includes(sid) && r.byKind['0'].includes(s0), JSON.stringify(Object.keys(r.byKind)));
    assert(ms7('hv-theo-bac', { kind: '2' }).ids.includes(sid) && /không hợp lệ/.test(loiCua(() => ms7('hv-theo-bac', { kind: '9' })).msg), 'lọc kind');
  });
  check('YT4 (7) · Ý thức nằm NGOÀI bảng hiệu quả hỗ trợ: xử lý / đề xuất không đổi pa-co-ket-qua, ty-le-co-cai-thien', () => {
    const hq = () => ['pa-co-ket-qua', 'ty-le-co-cai-thien'].map((id) => metricsSvc.metricSet(P.mbManager, id, { branchId: mbId }).ids.length).join();
    const truoc = hq();
    const sid = hv(); xl(gvcn, sid, ba3(sid));
    assert(hq() === truoc, `${truoc} → ${hq()}`);
  });
  check('YT4 (7) · Phân tích lọc đúng một lớp = tab Ý thức của lớp: "chưa xử lý" cùng tập, "HV cần chú ý" = HV Quá hạn · Bắt buộc · Chờ QL', () => {
    const lop = lopMoi('MB FT YT4PT');
    const a = hv(lop.id); vpDb(a, addDays(TODAY, -8));
    const b = hv(lop.id); ba3(b);
    const c = hv(lop.id); deXuatGui(lop.gvcn, c, 'suspension', [vpDb(c, TODAY)]);
    const e = hv(lop.id); vpCu(e, addDays(TODAY, -14)); boRaDb(e, addDays(TODAY, -14));   // N158: bị bỏ ra đủ 14 ngày → Lịch sử
    const kq = ptYt.yThucPhanTich(P.mbManager, { branchId: mbId, ct: null, classId: lop.id, from: addDays(TODAY, -30), to: TODAY });
    const bd = board.bangYThucLop(lop.gvcn, lop.id);
    const tabCanChuY = [...bd.nhom.qua_han, ...bd.nhom.bat_buoc, ...bd.nhom.cho_duyet].map((x: any) => x.studentId).sort().join();
    assert(kq.hvCanChuY.map((x: any) => x.studentId).sort().join() === tabCanChuY, `${kq.hvCanChuY.map((x: any) => x.studentId)} ≠ ${tabCanChuY}`);
    const tabChua = bd.dongThoiGian.filter((x: any) => x.loai === 'vi-pham' && ['moi', 'can_xu_ly', 'qua_han'].includes(x.trangThai)).length;
    assert(kq.lop[0]?.chuaXuLy === tabChua && tabChua === 4, `${kq.lop[0]?.chuaXuLy} ≠ ${tabChua}`);
  });
  check('YT4 (7) · Góc nhìn Phân tích tên "Ý thức"; không còn "bước tiếp theo · Sắp Thư CC" (BUOC_TIEP, buocTiepTheo, laHvCanChuY)', () => {
    assert(d.GOC_NHIN_LABEL['y-thuc'] === 'Ý thức', d.GOC_NHIN_LABEL['y-thuc']);
    assert(!('BUOC_TIEP' in d) && !('buocTiepTheo' in d) && !('laHvCanChuY' in d), 'còn luật v3');
  });

  // ------------------------------------------------------------------ Task 8–10 · web: thang, nhãn, panel, tab lớp M6, tab HV (soi mã nguồn)
  const docW = (f: string) => fs.readFileSync(path.join(REPO3, f), 'utf8');
  const boChuThich = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/.*$/gm, '$1');
  const YT = 'web/src/modules/yThuc';
  const tepYt = fs.readdirSync(path.join(REPO3, YT)).filter((f) => /\.tsx?$/.test(f));

  check('YT4 (8) · Không còn chữ v3 trong web/src/modules/yThuc (trừ Phối hợp SOS / Case SOS): Phương án · PA · Đang chuẩn bị · Thư cảnh cáo · Ghi nhận vi phạm', () => {
    const sai = tepYt.filter((f) => !/CaseSosControls|KhoiChonPa|KhoiChonBuoc/.test(f))   // Đợt 41b: khối chọn bước SOS có kỹ năng cần PA; KhoiTuyen chỉ được đúng nhãn nhóm đó
      .filter((f) => /Phương án|\bPA\b|Đang chuẩn bị|Thư cảnh cáo|Ghi nhận vi phạm/.test(boChuThich(docW(`${YT}/${f}`)).replaceAll('Kỹ năng cần PA', '')));
    assert(!sai.length, sai.join(', '));
    assert(!/Ghi nhận vi phạm|Thư cảnh cáo|Đang chuẩn bị/.test(boChuThich(docW('shared/domain/hocVienLop.ts'))), 'hocVienLop.ts');
  });
  check('YT4 (8) · Panel v3 đã xoá, không còn import: CreateMeasurePanel · PhuongAnPanel · ConfirmMeasurePanel · XemPhuongAnPanel', () => {
    for (const f of ['CreateMeasurePanel', 'PhuongAnPanel', 'ConfirmMeasurePanel', 'XemPhuongAnPanel']) {
      assert(!tepYt.includes(`${f}.tsx`), `${f}.tsx còn`);
      assert(!tepYt.some((x) => docW(`${YT}/${x}`).includes(`./${f}.tsx`)), `còn import ${f}`);
    }
  });
  /* NHẸ HƠN PR-6 (v23 ⑧, thay UI-Y-THUC-HV): thanh bước — lưới ô bằng nhau, KHÔNG xuống dòng ở mọi cỡ (cả 375); tên ngắn một dòng, tên đủ ở title / ⓘ. */
  check('YT4 (8) · Thang: thanh bước lưới ô bằng nhau, không xuống dòng (cả 375); dấu tích là SVG (không ký tự ✓)', () => {
    const s = docW(`${YT}/ThangYThuc.tsx`);
    const thang = /<ol aria-label=\{aria\}[^>]*>/.exec(s)?.[0] ?? '';
    assert(/\bgrid\b/.test(thang) && /repeat\(\$\{o\.length\}, minmax\(0, 1fr\)\)/.test(thang) && !/flex-wrap/.test(thang) && /whitespace-nowrap/.test(s), 'lưới ô bằng nhau, không xuống dòng');
    assert(!/hidden sm:inline/.test(s) && /<DauTich/.test(s) && !/✓/.test(boChuThich(s)), 'đủ tên + SVG');
    assert(/<svg/.test(docW(`${YT}/NhanViPham.tsx`)) && /strokeWidth="1.5"/.test(docW(`${YT}/NhanViPham.tsx`)), 'SVG nét 1.5');
  });
  check('YT4 (8) · NhanViPham đủ sáu trạng thái §5.4; "Đã ghi nhận" chữ xám, không nền (chủ sản phẩm 02/10: bỏ "· vẫn tính")', () => {
    const s = docW(`${YT}/NhanViPham.tsx`);
    for (const t of d.TRANG_THAI_VP) assert(new RegExp(`\\b${t}:`).test(s), `thiếu ${t}`);
    const dong = /da_ghi_nhan: '([^']*)'/.exec(s)?.[1] ?? '';
    assert(!/bg-/.test(dong) && /text-slate-400/.test(dong) && /'Đã ghi nhận'/.test(s) && !/vẫn tính/.test(boChuThich(s)), dong);
  });
  check('YT4 (8) · Xác nhận xử lý: client KHÔNG gửi loại (bậc máy chủ quyết), gửi bacDaThay; 409 → mở lại "Bậc vừa đổi"', () => {
    const s = docW(`${YT}/XacNhanXuLyPanel.tsx`);
    const payload = /y-thuc\/xu-ly`, \{([\s\S]*?)\}\);/.exec(s)?.[1] ?? '';
    assert(payload && !/\bkind\b/.test(payload) && /bacDaThay/.test(payload), payload);
    assert(/status === 409/.test(s) && /Bậc vừa đổi — đã mở lại với bậc mới/.test(s), '409');
  });
  check('YT4 (8) · Đề xuất QL duyệt: MỘT màn (#6): bằng chứng chọn trong form (tuỳ chọn — N117) → "Gửi Quản lý duyệt" = nháp → tải tệp → gửi; đóng khi dở xoá nháp', () => {
    const s = docW(`${YT}/XacNhanXuLyPanel.tsx`);
    assert(/y-thuc\/de-xuat/.test(s) && /\/gui`/.test(s) && /t\('Gửi Head duyệt( · \{n\} vi phạm)?'/.test(s) && /taiTepCho\(/.test(s) && !/Tiếp: đính kèm bằng chứng/.test(s), 'luồng');
    assert(/api\.del\(`\/y-thuc\/xu-ly\/\$\{nhapDo\.current\}`\)/.test(s) && !/Cần đính kèm tệp hoặc liên kết/.test(s), 'xoá nháp; tệp không bắt buộc (N117)');
    /* TINH-HINH (mockup v20 D): không còn nút chữ "Đề xuất QL duyệt" — chọn cách xử lý tại chỗ (4 ô). */
    /* CV-6 (mockup v30 d7): "Cách xử lý" → nút đoạn "Bậc xử lý" (4 cách, ẩn cách không dùng được). */
    assert(/(role="radiogroup" aria-label=|<ChipRadio nhan=)\{t\('Cách xử lý'\)\}|<BoLocDoan v8 ariaLabel=\{t\('Bậc xử lý'\)\}/.test(s) && /t\('Xác nhận cấp bậc'\)/.test(s), '4 cách xử lý + dòng Xác nhận cấp bậc (Q7; rà 11/11 G3-11)');
  });
  /* KHAI-BAC-LO (chủ SP 28/10): ghi chú khai TUỲ CHỌN (từng em và theo lô). */
  check('YT4 (8) · Khai bậc: bậc 0 "Chưa có xử lý vi phạm" (OV-13d) + sáu bậc (RP 1.1 … WL2), ngày / tháng tuỳ chọn (N70), ghi chú tuỳ chọn; sửa bằng PUT', () => {
    const s = docW(`${YT}/KhaiBacPanel.tsx`);
    assert(/ds=\{bacChon\(d\.rf/.test(s) && /\[0, \.\.\.thangCua\(rf\)/.test(docW(`${YT}/KhaiBacLoPanel.tsx`)) && !/GHI_CHU_MIN/.test(s) && /nhan=\{t\('Ghi chú'\)\} tuyChon/.test(s) && /api\.put</.test(s) && /kieu="ngay-hoac-thang"/.test(s), 'khai bậc');
  });
  check('YT4 (8) · + Vi phạm (T31, N479): tiêu đề "Ghi vi phạm", KHÔNG chọn sẵn nhóm (K3-35), nhóm bắt buộc chọn', () => {
    const s = docW(`${YT}/RecordViolationPanel.tsx`);
    assert(/t\('Vi phạm'\);/.test(s) && /nhom: \[\]/.test(s) && /dsLoiGhiViPham/.test(s), 'panel ghi (nhóm không chọn sẵn, bắt buộc chọn — luật ở dsLoiGhiViPham)');
    assert(!/Ghi nhận vi phạm/.test(boChuThich(s)), 'chữ cũ');
  });
  /* UI-Y-THUC-LOP (mockup V5): hai khung M6 thay bằng bảng theo HV — nhóm em (NhomHang), bốn khối nghĩa, chi tiết mở dưới hàng. */
  check('YT4 (9) · Tab lớp V5: bảng theo HV theo nhóm, chi tiết mở dưới hàng; không còn bốn chip, hai chế độ, ô tick, khoảng ngày', () => {
    const s = docW(`${YT}/ClassYThucCard.tsx`);
    /* YT-a (mockup v19, chủ SP duyệt #1482): một em một khối (KhoiEm), mỗi lần một dòng (DongLan), lịch sử tại chỗ (KhungLs), thang ở chip bậc (ThangEm). */
    /* v31 a1 (chủ SP duyệt 02/12): một HV một khối (KhoiEm), mỗi tuyến một dòng, lịch sử bảng 4 cột (BangLs31), thang ở chip bậc (ThangEm). */
    /* v42 (N246, chủ SP duyệt 16/12): nhóm theo việc — dòng Chờ quyết (DongCho) · Đang xử lý (DongDang) · Các HV khác (DongKhac). */
    /* Đợt 40b (N494, khung v75 màn 7): bốn tầng Cần xử lý, Đang chờ, Bậc của HV, Lịch sử; dòng và cột ở `TangViPham.tsx`, chung với hồ sơ HV. N641: Lịch sử chia theo từng HV (`LichSuLop`). */
    assert(['TangVp', 'DongCan', 'DongDangCho', 'LichSuLop'].every((x) => s.includes(`<${x}`)) && /<BuocGon/.test(docW(`${YT}/TangViPham.tsx`)) && /function ThangEm/.test(s), 'bốn tầng');
    assert(!/BO_LOC_PHU|hopBoLocPhu|tuNgayTheoKhoang|byTime|type="checkbox"|Theo thời gian/.test(s), 'bộ lọc v3');
    assert(/params\.get\('mo'\)/.test(s) && /t\('Tình hình học tập'\)/.test(s), '?mo, tab con Tình hình học tập');
  });
  check('YT4 (9) · GVBM (canManage = false) không thấy Ghi nhận / Xác nhận xử lý / Xác nhận cấp bậc trên tab lớp; vẫn có + Vi phạm (canRecord)', () => {
    const s = docW(`${YT}/ClassYThucCard.tsx`);
    /* Y-THUC-V2: Bước tiếp — Xác nhận xử lý / Đề xuất / Đã xem chỉ khi canManage; Khai bậc trong hộp thang theo quyền gốc (hv.coTheKhai / canSuaKhai — PR-33). */
    /* Đợt 40b: Khai cấp bậc, Chọn nhiều ra ngoài ⋯; nút Chỉ ghi nhận / Xử lý theo `lamDuoc`; Lịch sử theo `nutLichSu(…, canManage)`. */
    assert(/const lamDuoc = [^\n]*d\.canManage && \(d\.laGvcn \|\| !!viecVp\(sid\)\)/.test(s) && /nut=\{lamDuoc\(x\.sid\) && nutCho\(x\)\}/.test(s) && /<NutDongLs x=\{x\} canManage=\{d\.canManage\}/.test(s) && /d\.coTheDuyet && \(xin \|\| x\.status === 'cho_duyet'\) \? khayDuyet/.test(s)
      && /const coNut = d\.canManage/.test(docW(`${YT}/ThangYThuc.tsx`)) && /\(hv\?\.coTheKhai \|\| hv\?\.canSuaKhai\) && <button/.test(s) && /d\.canManage && <button[^\n]*t\('Khai cấp bậc'\)/.test(s) && /d\.canManage && bacMo && [^\n]*chonN\.batTat/.test(s), 'ẩn theo quyền');
    assert(/d\.canRecord && <button[\s\S]{0,200}?t\('\+ Vi phạm'\)/.test(s), '+ Vi phạm');
  });
  check('YT4 (9) · Phối hợp (K3-38): "Meeting CX/GĐCN với HV (sau Mock)" — nhãn một chỗ', () => {
    /* EN-e: nhãn ở MỘT chỗ — COORDINATION_KIND_LABEL (sos.ts). */
    assert(/Meeting CX\/GĐCN với HV \(sau Mock\)/.test(docW('shared/domain/sos.ts')) && !/Meeting CX\/GĐCN với HV \(sau Mock\)/.test(boChuThich(docW(`${YT}/BangPhoiHop.tsx`))), 'nhãn');
  });
  /* UI-Y-THUC-HV (mockup v7): thanh việc thay bằng dòng đầu khối vi phạm + dòng trạng thái; dòng thời gian vào Nhật ký gập. */
  check('UI-Y-THUC-HV · tab HV tự biết lớp thường khi không truyền `thuong` (panel Công việc yt_xem): "Phối hợp" không chữ SOS', () => {
    const s = docW(`${YT}/StudentYThucSection.tsx`);
    assert(/const thuong = thuongVao \?\? d\.chuoi\.nhan === 'lớp thường'/.test(s) && !/thuong = false/.test(s), 'tự biết lớp thường');
    /* SOS-YT (30/11): việc `yt_xem` đã bỏ (LG-11) — panel PanelXemViPham gỡ cùng mã chết. */
  });
  check('YT4 (10) · Tab HV (ĐB-1 mockup v31 b1–b6 + N126 ㉖): HAI tab của hồ sơ (Đợt 43a: Ý thức - Vi phạm · Tình hình học tập - SOS gồm Phối hợp SOS; link `sub=phoi-hop` cũ: phép 43a1-4) · bốn tầng Bậc, Cần xử lý, Đang chờ, Lịch sử (đợt 40b, N494) · Lịch sử luôn thấy, xem HẾT (không "Cả lịch sử"; dòng cũ mờ + nhãn lớp), lọc loại, không ô tick', () => {
    const s = docW(`${YT}/StudentYThucSection.tsx`);
    assert(!/<TabNho/.test(s) && !/get\('sub'\)/.test(s) && /phan === 'tinh-hinh' \? <>/.test(s) && /<KhoiPhoiHop coord=\{coord\}/.test(s) && /<DongYtHv/.test(s) && ['Bậc', 'Cần xử lý', 'Đang chờ'].every((x) => s.includes(`ten={t('${x}')}`)) && /<LichSuVp /.test(s) && !/'Cả lịch sử'/.test(s) && /duongYThucHv\(studentId, loTrinh\)/.test(s) && /`\/students\/\$\{id\}\/y-thuc\?pham-vi=tat-ca/.test(docW(`${YT}/kieu.ts`)) && ['XacNhanXuLyPanel', 'KhaiBacPanel'].every((f) => /duongYThucHv\(studentId\)/.test(docW(`${YT}/${f}.tsx`))) && /data-cu=\{x\.trongChuoi === false/.test(docW(`${YT}/TangViPham.tsx`)) && !/Ý thức đang chờ/.test(s) && !/<LichSuGap/.test(s) && !/t\('Cả quá trình'\)/.test(s), 'bố cục');
    assert(/key: 'vi-pham'/.test(s) && /key: 'nhac-nho'/.test(s) && !/type="checkbox"|coCotChon/.test(s), 'lọc, không tick');
    assert(!/violation-warning/.test(docW('web/src/modules/students/StudentDetailPage.tsx')), 'hồ sơ không gọi violation-warning');
  });
  check('N126 ㉖a · cửa sổ luật 3 vi phạm / 2 tuần một hàm (batBuocTu / macDinhTick) · N158: bỏ nhóm "Đã xem trong 2 tuần" ở web (mọi `da_ghi_nhan` ở Lịch sử)', () => {
    /* Hôm nay T2 14/09/2026 → cửa sổ từ T2 07/09 (Thứ Hai tuần trước). */
    assert(d.dauCuaSoLuat3('2026-09-14') === '2026-09-07' && d.dauCuaSoLuat3('2026-09-20') === '2026-09-07', 'đầu cửa sổ');
    assert(d.conTrongCuaSoLuat3('2026-09-08', '2026-09-14') && d.conTrongCuaSoLuat3('2026-09-07', '2026-09-14') && !d.conTrongCuaSoLuat3('2026-09-06', '2026-09-14'), 'trong / ngoài cửa sổ');
    const y = fs.readFileSync(path.join(REPO3, 'shared/domain/yThuc.ts'), 'utf8');
    assert((y.match(/dauCuaSoLuat3\((v\.reportedOn|homNay)\)/g) ?? []).length >= 2 && !/addDaysIso\(mondayOfDate\((v\.reportedOn|homNay)\), -7\)/.test(y), 'batBuocTu / macDinhTick không dùng chung hàm cửa sổ');
    const s = docW(`${YT}/StudentYThucSection.tsx`);
    /* N158: vi phạm chỉ "Vào lịch sử" sau ≥ 14 ngày kể từ lần bỏ ra → luôn ngoài cửa sổ 2 tuần; nhóm "Đã xem trong 2 tuần" + dấu ✓ đã gỡ. */
    const c = docW(`${YT}/ClassYThucCard.tsx`);
    assert(![s, c].some((x) => /Đã xem trong 2 tuần|daXemCuaSo|daXemCho|daXem: true/.test(x)) && !/v\.daXem/.test(docW(`${YT}/DongYt31.tsx`)), 'web còn nhóm "Đã xem trong 2 tuần" / dấu ✓ đã xem');
  });
  check('N126 ⑤ · hồ sơ lớp tab Ý thức đồng bộ hồ sơ HV: Lịch sử xem HẾT (không "Cả lịch sử", dòng ngoài chuỗi mờ + mã lớp `lopCu`) · ㉖a cùng hàm cửa sổ · số tab = số việc của khối Ý thức trong tab', () => {
    const c = docW(`${YT}/ClassYThucCard.tsx`);
    assert(!/'Cả lịch sử'/.test(c) && !/hopPhamVi|setPhamVi/.test(c) && /duongYThucHv\(sid\)/.test(c) && /<LichSuLop /.test(c) && /data-cu=\{x\.trongChuoi === false[\s\S]{0,140}x\.lopCu/.test(docW(`${YT}/TangViPham.tsx`)), 'hồ sơ lớp: còn phạm vi Lộ trình | Cả lịch sử / dòng cũ chưa mờ + mã lớp');
    assert(/dauCuaSoLuat3\(homNay\)/.test(c) && !/addDaysIso\(mondayOfDate\(homNay\), -7\)/.test(c), 'hồ sơ lớp: cửa sổ 2 tuần không dùng hàm chung');
    assert(/lopCu: v\.classCode/.test(fs.readFileSync(path.join(REPO3, 'server/src/yThuc/board.ts'), 'utf8')), 'board: dòng ngoài chuỗi chưa mang mã lớp');
    const pg = docW('web/src/modules/classes/ClassOverviewPage.tsx');
    assert([pg, c].every((x) => /laViecChamCheo\(x\) && laViecYThucLop\(x\)\), moCaDong\)/.test(x)) && /so: b\.n/.test(pg), 'số tab Ý thức chưa cùng tập dòng với khối trong tab');
  });
  check('YT4 (10) · Luật v3 đã gỡ khỏi miền chung: không còn chín loại/chuỗi thư/cảnh báo mềm/bốn chip/patch PA', () => {
    for (const k of ['VIOLATION_STATES', 'violationWarning', 'violationAgeLabel', 'MEASURE_KINDS_V3', 'WARNING_CHAIN', 'measureMissing', 'CANH_BAO_NGAY',
      'chiaThemViPham', 'thanPatchPhuongAn', 'BO_LOC_PHU', 'hopBoLocPhu', 'tuNgayTheoKhoang', 'trongChuKyHienTai', 'dongViPhamLop']) {
      assert(!(k in d), `còn ${k}`);
    }
    assert(!fs.existsSync(path.join(REPO3, 'shared/domain/viPhamLop.ts')), 'viPhamLop.ts còn');
  });
  check('YT4 (10) · Nhãn lịch sử vi phạm nói "lần xử lý"; cảnh báo trùng theo trạng thái v4', () => {
    assert(d.nhanLichSuViPham({ id: 1, field: 'measure', oldValue: null, newValue: '3', actorUserId: 1, actorName: null, createdAt: '2026-09-01T00:00:00Z' }, TODAY).moi === 'Gắn vào lần xử lý', 'lịch sử');
    assert(d.cauCanhBaoTrung([{ category: 'homework', occurredOn: TODAY, trangThai: 'cho_duyet' }], TODAY) === `Đã có 1 vi phạm BTVN ngày ${d.ngay(TODAY, TODAY)}`, 'chờ duyệt không "chưa xử lý"');
  });
  check('YT4 (11) · PR-34 N246 (v42): nhóm rỗng không vẽ (U5), dòng chờ quyết mở việc của người xem (D1), Chỉ ghi nhận có Hoàn tác (E1)', () => {
    const s = docW(`${YT}/ClassYThucCard.tsx`);
    /* Đợt 42b: hết tab con; số cạnh tab lớn là việc của người xem (`42b2-5`). */
    /* Đợt 40b: mỗi vi phạm đúng một tầng do `tangCuaDong` (phép 40b-6), không còn đếm lặp. */
    assert(/tangCuaDong\(x\) === 'can'/.test(s) && /tangCuaDong\(x\) === 'cho'/.test(s) && /laDongLs\(x\)\)/.test(s) && /lsDaNap\(sid\)\.filter/.test(s), 'một vi phạm một tầng');   // N641: Lịch sử gom theo HV, lọc bằng `laDongLs` (chính là tầng 'ls')
    assert(/\{canHien\.length > 0 && \(/.test(s) && /\{lsHien\.length > 0 && </.test(s) && /\{choHien\.length > 0 && \(/.test(s), 'U5: nhóm rỗng không vẽ');
    assert(/const moDongCho = [^\n]*viecVp\(sid\)[^\n]*setViecMo\(w\)/.test(s), 'D1: dòng chờ quyết mở PanelViec của việc "Vi phạm · {HV}" khi là việc người xem');
    const tg = docW(`${YT}/TangViPham.tsx`);
    assert(/useChiGhiNhan\(/.test(s) && /y-thuc\/ghi-nhan`\)/.test(tg) && /toast\.hoanTac\(t\('Đã ghi nhận · \{n\} vi phạm · \{ten\}'/.test(tg) && /y-thuc\/ghi-nhan\/hoan-tac`/.test(tg), 'E1: Chỉ ghi nhận + Hoàn tác');
    assert(/\{!luat && <button[^\n]*t\('Chỉ ghi nhận'\)/.test(tg), 'luật 4.3: bắt buộc thì không "Chỉ ghi nhận"');
    /* N246 (PTA rà #3066): mỗi em một việc → 6 HV đếm 6; Đợt 16: 6 dòng — số tab Ý thức = chip = số dòng. */
    const it = (sid: number, group: string) => ({ key: `${group}:${sid}`, group, studentId: sid, studentName: `HV${sid}`, classId: 10, classCode: 'L10', ownerId: 27, mine: true,
      urgency: 'normal', due: '2026-12-20', contextLabel: 'Ý thức' }) as any;
    for (const g of ['yt_xu_ly', 'yt_thuc_hien', 'yt_hoi_tinh_hinh']) {
      const dong = d.dongNhinThay(d.gopViecTheoLop([1, 2, 3, 4, 5, 6].map((s) => it(s, g)), (x: string) => x));
      assert(dong.length === 6 && d.donViDem(dong).length === 6, `${g}: 6 HV = 6 dòng = đếm 6 (được ${dong.length} dòng, đếm ${d.donViDem(dong).length})`);
    }
  });
}
