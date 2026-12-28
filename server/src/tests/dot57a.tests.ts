/**
 * Đợt 57a (N532, chủ SP 28/12): Kết quả đầu ra lớp thường. Head bấm Chốt ngay ở dòng của HV, thiếu gì thì nói đúng thứ đó;
 * GVCN gõ nhận xét, rời ô là lưu. Không đường API mới: chốt một HV đi cùng đường chốt cả lớp. Mọi ca ghi chạy trong giao dịch cuộn lại.
 */
import { readFileSync } from 'node:fs';

export async function runDot57aTests(t: { check: any; checkAsync: any; assert: any; conn: any; P: any }) {
  const { check, checkAsync, assert, conn, P } = t;
  console.log('\nĐợt 57a · N532: Kết quả đầu ra lớp thường, chốt từng dòng, nhận xét lưu ngay');
  const d: any = await import('../../../shared/domain/index.ts');
  const dong: any = await import('../../../web/src/modules/classes/dongKetQua.ts');
  const web = (x: string) => readFileSync(`web/src/modules/classes/${x}`, 'utf8');

  // ------------------------------------------------------------------ Một dòng chốt được chưa
  /** Dòng HV Lên lớp đủ ô; `goiY` len. Câu lỗi lấy từ `kiemDongLenh` thật, như trang làm. */
  const NAY = '2026-09-14', TUAN = '2026-09-21';
  const thieu = (o: Record<string, any> = {}, them: Record<string, any> = {}) => {
    const x = { huong: 'len_lop', lop: 9 as number | null, tuan: TUAN, lyDo: '', xemLai: null as string | null, mucTieu: null as any, ft: false, goiY: 'len', ...o };
    const sai = x.huong ? d.kiemDongLenh({
      huong: x.huong, lopDichId: x.lop, lopDichFt: x.ft, nguonFt: false, tuan: x.tuan || null, homNay: NAY, lyDo: x.lyDo || null,
      khacGoiY: d.khacGoiY(x.huong, { huong: x.goiY }), mucTieu: x.mucTieu, ngayXemLai: x.xemLai,
    }) : null;
    return dong.thieuDeChot({ huong: x.huong, sai, doi: true, ...them });
  };
  check('Đ57a-1 · dòng đủ ô thì chốt được; thiếu ô nào nói đúng ô đó, theo thứ tự Bước tiếp, Lớp mới, Tuần, Lý do', () => {
    assert(thieu() === null, 'đủ ô mà chưa chốt được');
    const ca: [string, Record<string, any>, string, string][] = [
      ['chưa chọn gì', { huong: '', lop: null, tuan: '' }, 'huong', 'Chọn bước tiếp'],
      ['có bước, thiếu cả lớp và tuần', { lop: null, tuan: '' }, 'lop', 'Chọn lớp mới'],
      ['thiếu tuần', { tuan: '' }, 'tuan', 'Chọn tuần'],
      ['tuần đã qua', { tuan: '2026-09-07' }, 'tuan', d.LOI_TUAN_BAT_DAU],
      ['khác gợi ý, chưa ghi lý do', { huong: 'hoc_lai' }, 'duoi', 'Ghi lý do'],
      ['lên FT chưa có Target', { huong: 'fast_track', ft: true }, 'duoi', 'Ghi Target (hoặc KCK)'],
      ['tạm dừng, chưa có tuần xem lại', { huong: 'bao_luu', lop: null, lyDo: 'Đi xa' }, 'tuan', 'Chọn tuần xem lại'],
    ];
    for (const [ten, o, noi, chu] of ca) { const r = thieu(o); assert(r?.o === noi && r?.chu === chu, `${ten}: ${JSON.stringify(r)}`); }
  });
  check('Đ57a-2 · khác gợi ý có lý do, dừng học có lý do, lên FT có Target: chốt được', () => {
    assert(thieu({ huong: 'hoc_lai', lyDo: 'PH xin' }) === null, 'khác gợi ý');
    assert(thieu({ huong: 'dung_hoc', lop: null, lyDo: 'Chuyển nhà' }) === null, 'dừng học');
    assert(thieu({ huong: 'fast_track', ft: true, mucTieu: 6 }) === null, 'lên FT');
  });
  check('Đ57a-3 · đang sửa quyết định cũ mà chưa đổi gì thì không gửi; câu lỗi khác (lớp chi nhánh khác, Kỳ vọng) giữ nguyên chữ', () => {
    const r = thieu({}, { doi: false });
    assert(r?.o === 'huong' && r?.chu === 'Chưa đổi gì', JSON.stringify(r));
    const k = dong.thieuDeChot({ huong: 'len_lop', sai: 'Lớp CP BE 01 ở chi nhánh khác', doi: true });
    assert(k?.o === 'duoi' && k?.chu === 'Lớp CP BE 01 ở chi nhánh khác', JSON.stringify(k));
  });

  // ------------------------------------------------------------------ Nhận xét: rời ô là lưu
  await checkAsync('Đ57a-4 · rời ô: chỉ gửi khi chữ khác bản đã lưu; gõ thêm lúc đang lưu thì gửi tiếp với mốc mới; lỗi thì chữ còn nguyên', async () => {
    assert(!dong.nhanXetKhac(null, '  ') && !dong.nhanXetKhac('Chăm', 'Chăm ') && dong.nhanXetKhac('Chăm', '') && dong.nhanXetKhac(null, 'Chăm'), 'so chữ');
    const gui: string[] = []; let o = 'Chăm';
    const kq = await dong.luuToiKhiHet(() => o, async (v: string) => { gui.push(v); if (v === 'Chăm') o = 'Chăm học'; });
    assert(gui.join('|') === 'Chăm|Chăm học' && kq === 'Chăm học', gui.join('|'));
    let loi = ''; o = 'Đang gõ';
    try { await dong.luuToiKhiHet(() => o, async () => { throw new Error('mất mạng'); }); } catch (e: any) { loi = e.message; }
    assert(loi === 'mất mạng' && o === 'Đang gõ', 'nuốt lỗi');
  });

  // ------------------------------------------------------------------ Trang: đi đường có sẵn, không mất thao tác
  check('Đ57a-5 · Hồ sơ Lớp: nút Chốt ở dòng gọi `chot` với một HV; nhận xét đi PUT đang có, thay tại chỗ, không tải lại cả lớp', () => {
    const s = web('CuoiKhoaLop.tsx');
    assert(/chot\(\[e\.id\], undefined, true\)/.test(s) && (s.match(/\$\{classId\}\/transition`/g) ?? []).length === 2, 'đường chốt thứ hai');
    const luu = s.match(/const luuMotNhanXet = async[\s\S]*?\n {2}\};/)?.[0] ?? '';
    assert(/danh-gia-dau-ra/.test(luu) && /luc/.test(luu) && /kh\.setData\(/.test(luu) && !/kh\.reload/.test(luu), 'lưu một nhận xét');
  });
  if (!conn) return;

  const { chotCaLop, hoanTacChuyenNgay }: any = await import('../classes/hoanTacChuyenNgay.ts');
  const { transitionPlan }: any = await import('../classes/transition.ts');
  const { ghiDanhGiaDauRa }: any = await import('../classes/danhGiaDauRa.ts');
  const { chay }: any = await import('../students/hangLoat.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const ma = (fn: () => unknown): number => { try { fn(); return 200; } catch (e: any) { return e?.status ?? -1; } };
  const QL = P.mbManager;
  const lop = get(`SELECT id FROM classes WHERE code = 'MB FOU 14'`).id as number;
  const den = get(`SELECT id FROM classes WHERE code = 'MB BE 09'`).id as number;
  const gvcn = loadPrincipal(get(`SELECT user_id u FROM teacher_assignments WHERE class_id = ? AND is_core = 1 AND status = 'active'`, lop).u);
  const plan = (p: any) => { xoaNho(); return transitionPlan(p, lop); };
  const chotMot = (p: any, sid: number) => { xoaNho(); return chotCaLop(p, lop, { tuanChung: null, dongs: [{ studentId: sid, huong: 'len_lop', toClassId: den, tuan: plan(QL).tuanChon[0], lyDo: 'Đ57a' }] }); };
  const daChot = () => plan(QL).students.filter((s: any) => s.lenh).map((s: any) => s.id).join();

  check('Đ57a-6 · chốt hai HV từng dòng: chỉ HV đó có quyết định và ngày chốt; Hoàn tác lượt sau không đụng lượt trước, Bỏ chốt trả về chưa chốt', thu(() => {
    const [a, b] = plan(QL).students.map((s: any) => s.id);
    chotMot(QL, a);
    assert(daChot() === String(a), `sau dòng 1: ${daChot()}`);
    assert(/^\d{4}-\d\d-\d\d/.test(plan(QL).students[0].lenh.ngayRaLenh ?? ''), 'thiếu ngày chốt');
    const r = chotMot(QL, b);
    assert(daChot() === `${a},${b}`, `sau dòng 2: ${daChot()}`);
    xoaNho(); hoanTacChuyenNgay(QL, lop, [r.dao], 'classes');
    assert(daChot() === String(a), `hoàn tác dòng 2: ${daChot()}`);
    xoaNho(); const h = chay(QL, { viec: 'huy-lenh', studentIds: [a], lyDo: '' });
    assert(!h.failed.length && daChot() === '', `bỏ chốt: ${JSON.stringify(h.failed)} ${daChot()}`);
  }));
  check('Đ57a-7 · quyền như nay: GVCN không chốt được (403) và không nhận danh sách lớp đến; GVCN ghi được nhận xét, GV ngoài lớp thì 403', thu(() => {
    const sid = plan(QL).students[0].id;
    assert(ma(() => chotMot(gvcn, sid)) === 403, 'GVCN chốt được');
    const pg = plan(gvcn);
    assert(!pg.coTheRaLenh && pg.laGvcn && !pg.candidates.length, 'GVCN nhận dữ liệu chốt');
    xoaNho();
    assert(ghiDanhGiaDauRa(gvcn, lop, sid, { nhanXet: 'Chăm', luc: null }).nhanXet === 'Chăm', 'GVCN ghi');
    const ngoai = loadPrincipal(get(`SELECT id FROM users WHERE email = 'yen.bui.pisa@gmail.com'`).id);
    assert(ma(() => { xoaNho(); ghiDanhGiaDauRa(ngoai, lop, sid, { nhanXet: 'x' }); }) === 403, 'GV ngoài lớp ghi được');
  }));
  check('Đ57a-8 · hai người cùng sửa nhận xét: người lưu sau bị báo 409 kèm mốc mới, chữ người trước còn; Hoàn tác về chữ cũ bằng cùng đường', thu(() => {
    const sid = plan(QL).students[0].id;
    const r1 = ghiDanhGiaDauRa(gvcn, lop, sid, { nhanXet: 'Bản một', luc: null });
    let e409: any = null;
    try { xoaNho(); ghiDanhGiaDauRa(QL, lop, sid, { nhanXet: 'Bản hai', luc: null }); } catch (e) { e409 = e; }
    assert(e409?.status === 409 && e409.details?.luc === r1.luc, `409: ${JSON.stringify(e409?.details)}`);
    assert(plan(QL).students[0].nhanXet === 'Bản một', 'đè im lặng');
    const r2 = ghiDanhGiaDauRa(gvcn, lop, sid, { nhanXet: 'Bản ba', luc: r1.luc });
    ghiDanhGiaDauRa(gvcn, lop, sid, { nhanXet: 'Bản một', luc: r2.luc });
    assert(plan(QL).students[0].nhanXet === 'Bản một', 'hoàn tác');
  }));
}
