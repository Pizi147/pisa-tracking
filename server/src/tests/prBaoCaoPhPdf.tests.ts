/**
 * PHÉP KIỂM BCPH-PDF (chủ SP 07/11, plan.md mục 4 "BÁO CÁO PH XUẤT PDF Y HỆT MẪU"):
 *  · điểm FT sửa tay thành CHỮ tự do ("6.5 - 7.0") — lưu / đọc lại, Excel + PDF in nguyên chữ; lớp thường vẫn chỉ số;
 *  · chữ điểm PDF: FT band / chữ sửa; lớp thường "29/40 - ĐẠT" / "CHƯA ĐẠT" theo `kqDiemBc`;
 *  · nội dung PDF = cùng nguồn Excel (một hàm dựng), đầu trang lấy địa chỉ / SĐT chi nhánh lớp; GVCN theo phân công LÚC HẠN đợt;
 *  · dựng PDF (pdf-lib, phông Quicksand trong repo) ở Node: FT / lớp thường / FOU (P không tiêu chí) / chữ rất dài → tệp PDF hợp lệ, nhiều trang khi cần.
 */
import fs from 'node:fs';
import path from 'node:path';

export async function runPrBaoCaoPhPdfTests(t: { check: any; checkAsync: any; assert: any; assertThrows: any; conn: any; P: any; classId: (c: string) => number }) {
  const { check, checkAsync, assert, assertThrows, conn, P, classId } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const bc: any = await import('../classes/baoCaoPh.ts');
  const xbc: any = await import('../classes/xuatBaoCaoPh.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nBCPH-PDF — Báo cáo PH xuất PDF như mẫu: điểm chữ, nội dung chung Excel / PDF, dựng PDF');
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const lop = classId('MB FT 101');

  check('PDF-1 · chữ điểm PDF: FT band / chữ sửa giữ nguyên; lớp thường "29/40 - ĐẠT" / "CHƯA ĐẠT"; không điểm → null', () => {
    const ft = { so: 6.5, tong: null, kyVong: 6, nguong: null, luot: 'MT4', tuan: null };
    assert(d.chuDiemPdf(null, ft) === '6.5' && d.chuDiemPdf('6.5 - 7.0', ft) === '6.5 - 7.0' && d.chuDiemPdf(7, ft) === '7.0', 'FT');
    const th = { so: 29, tong: 40, kyVong: null, nguong: 0.7, luot: 'Progress', tuan: null };
    assert(d.chuDiemPdf(null, th) === '29/40 - ĐẠT' && d.chuDiemPdf(20, th) === '20/40 - CHƯA ĐẠT', `${d.chuDiemPdf(null, th)} · ${d.chuDiemPdf(20, th)}`);
    assert(d.chuDiemPdf(null, null) === null, 'không điểm');
  });

  check('PDF-2 · điểm FT sửa thành chữ tự do: lưu + đọc lại nguyên chữ; số vẫn kiểm band; quá 20 ký tự / lớp thường chữ → lỗi', () => thu(() => {
    const tr = bc.trangBaoCaoPh(P.mbManager, lop, null);
    const sid = tr.em[0].id;
    bc.luuBaoCaoPh(P.mbManager, lop, { dot: tr.dot, phan: 'listening', studentId: sid, muc: {}, chu: '', diemSua: ' 6.5 - 7.0 ' });
    const pn = bc.phanBaoCaoPh(P.mbManager, lop, tr.dot, 'listening').em.find((e: any) => e.id === sid);
    assert(pn.banGhi.diemSua === '6.5 - 7.0', JSON.stringify(pn.banGhi));
    bc.luuBaoCaoPh(P.mbManager, lop, { dot: tr.dot, phan: 'listening', studentId: sid, muc: {}, chu: '', diemSua: '6,5' });
    assert(bc.phanBaoCaoPh(P.mbManager, lop, tr.dot, 'listening').em.find((e: any) => e.id === sid).banGhi.diemSua === 6.5, 'chữ số → số');
    assertThrows(() => bc.luuBaoCaoPh(P.mbManager, lop, { dot: tr.dot, phan: 'listening', studentId: sid, muc: {}, chu: '', diemSua: '6.3' }), /Band/, 'band lẻ dạng chữ');
    assertThrows(() => bc.luuBaoCaoPh(P.mbManager, lop, { dot: tr.dot, phan: 'listening', studentId: sid, muc: {}, chu: '', diemSua: 'x'.repeat(21) }), /20/, 'chữ quá dài');
    const th = (conn.prepare(`SELECT c.id FROM classes c WHERE c.is_fast_track = 0 AND c.status = 'active' AND c.programme_code IN ('FOU','BE','ELE')`).all() as any[]).map((r) => r.id);
    for (const id of th) {
      const t2 = bc.trangBaoCaoPh(P.admin, id, null);
      if (!t2.dot || !t2.em.length) continue;
      assertThrows(() => bc.luuBaoCaoPh(P.admin, id, { dot: t2.dot, phan: 'listening', studentId: t2.em[0].id, muc: {}, chu: '', diemSua: '6.5 - 7.0' }), /./, 'lớp thường chữ');
      break;
    }
  }));

  check('PDF-3 · xuất PDF một lớp: mỗi HV một báo cáo, đầu trang = địa chỉ / SĐT chi nhánh lớp, phần + tiêu chí + mức + điểm chữ cùng nguồn Excel', () => thu(() => {
    const tr = bc.trangBaoCaoPh(P.mbManager, lop, null);
    const sid = tr.em[0].id;
    conn.prepare(`UPDATE branches SET dia_chi = 'Số 1 Thử', so_dien_thoai = '0900' WHERE id = (SELECT branch_id FROM classes WHERE id = ?)`).run(lop);
    bc.luuBaoCaoPh(P.mbManager, lop, { dot: tr.dot, phan: 'listening', studentId: sid, muc: { c1: 'tot', c2: 'kha' }, chu: 'Nghe ổn', diemSua: '6.5 - 7.0' });
    const r = xbc.xuatLopBaoCaoPh(P.mbManager, lop, tr.dot, null, 'pdf');
    assert(r.ds.length === tr.em.length && r.lop === 'MB FT 101', `${r.ds.length} / ${tr.em.length}`);
    const em = r.ds.find((x: any) => x.hocVien === tr.em[0].ten);
    assert(em.ft && em.diaChi === 'Số 1 Thử' && em.soDienThoai === '0900' && em.lop === 'MB FT 101', JSON.stringify({ ...em, phan: undefined }));
    assert(em.phan.map((p: any) => p.ngan).join() === 'Chung,L,R,W1,W2,S', em.phan.map((p: any) => p.ngan).join());
    const L = em.phan[1];
    assert(L.diem === '6.5 - 7.0' && L.chu === 'Nghe ổn' && L.nhom[0].ds[0].muc === 'tot' && L.nhom[0].ds[2].muc === null && L.nhom[0].ds[0].en, JSON.stringify(L));
    const xl = xbc.xuatLopBaoCaoPh(P.mbManager, lop, tr.dot, sid).sheets[0].aoa;
    assert(xl.some((h: any[]) => h[0] === 'Điểm:\nScore:' && h[1] === '6.5 - 7.0'), 'Excel in điểm chữ');
    const mot = xbc.xuatLopBaoCaoPh(P.mbManager, lop, tr.dot, sid, 'pdf');
    assert(mot.ds.length === 1 && mot.ds[0].hocVien === tr.em[0].ten, 'một HV');
    assertThrows(() => xbc.xuatLopBaoCaoPh(P.lrTeacher, lop, tr.dot, null, 'pdf'), /./, 'GV không xuất');
  }));

  check('PDF-4 · GVCN in theo phân công LÚC HẠN đợt (đổi GVCN sau hạn → báo cáo đợt cũ vẫn tên người cũ), Excel và PDF như nhau', () => thu(() => {
    const tr = bc.trangBaoCaoPh(P.mbManager, lop, null);
    const cu = tr.dsDot.find((x: any) => x.han < tr.dsDot[0].mo) ?? tr.dsDot[1];
    assert(cu, 'lớp có đợt đã qua hạn');
    const gv = get(`SELECT ta.id, u.full_name ten FROM teacher_assignments ta JOIN users u ON u.id = ta.user_id WHERE ta.class_id = ? AND ta.is_core = 1 AND ta.status = 'active'`, lop);
    const khac = get(`SELECT id, full_name ten FROM users WHERE full_name != ? ORDER BY id LIMIT 1`, gv.ten);
    const doi = d.addDaysIso(cu.han, 3);
    conn.prepare(`UPDATE teacher_assignments SET status = 'ended', effective_to = ? WHERE id = ?`).run(doi, gv.id);
    conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?, ?, NULL, 1, ?, 'active', ?)`)
      .run(khac.id, lop, doi, `${doi}T00:00:00.000Z`);
    xoaNho();
    const pdf = xbc.xuatLopBaoCaoPh(P.mbManager, lop, cu.ma, null, 'pdf');
    assert(pdf.ds[0].phan[0].gv === gv.ten, `PDF: ${pdf.ds[0].phan[0].gv} ≠ ${gv.ten}`);
    const xl = xbc.xuatLopBaoCaoPh(P.mbManager, lop, cu.ma, null).sheets[0].aoa;
    assert(xl[1][1] === gv.ten, `Excel: ${xl[1][1]}`);
  }));

  await checkAsync('PDF-5 · dựng PDF ở Node (pdf-lib + Quicksand trong repo): FT 1 HV, lớp thường, FOU (P không tiêu chí), chữ 4 000 ký tự → PDF hợp lệ, trang A4', async () => {
    const lib: any = await import('pdf-lib');
    const fontkit: any = (await import('@pdf-lib/fontkit')).default;
    const { dungPdfBaoCao } = await import('../../../shared/domain/pdfBaoCaoPh.ts');
    const thu = path.resolve('web/src/assets/quicksand');
    const phong = { r: fs.readFileSync(path.join(thu, 'Quicksand-Regular.ttf')), b: fs.readFileSync(path.join(thu, 'Quicksand-Bold.ttf')) };
    const mau = (ct: string, ft: boolean, chu: string) => ({
      ft, diaChi: 'Số 48 Tô Hiệu, Cẩm Phả, Quảng Ninh', soDienThoai: '082.228.9288', hocVien: 'Nguyễn Văn Ấn', lop: `CP ${ct} 01`,
      phan: d.boPhanBc(ct).map((p: any) => ({ khoa: p.khoa, ngan: p.ngan, gv: 'Trần Thị Ể', chu, diem: p.coDiem ? '6.5 - 7.0' : null,
        nhom: p.nhom.map((n: any) => ({ vi: n.vi, en: n.en, ds: n.ds.map((x: any, i: number) => ({ vi: x.vi, en: x.en, muc: [null, ...d.MUC_BC][i % 6] })) })) })),
    });
    const logo = fs.readFileSync(path.resolve('web/src/assets/logo-pisa-hong.png'));
    /* N318: lớp thường cũng khổ dọc, chữ 7,4 pt — chữ 4 000 ký tự ở mọi phần vẫn nhiều trang. */
    for (const [ct, ft, chu, toiThieu] of [['FT', true, 'Nhận xét ngắn.', 2], ['ELE', false, 'Ổn.', 2], ['FOU', false, 'Ổn.', 2], ['ELE', false, 'Rất dài. '.repeat(440), 4]] as const) {
      const byte = await dungPdfBaoCao(lib, fontkit, phong, mau(ct, ft, chu) as any, logo);
      const doc = await lib.PDFDocument.load(byte);
      const [w, h] = [doc.getPage(0).getWidth(), doc.getPage(0).getHeight()];
      assert(doc.getPageCount() >= toiThieu && w < h && Math.abs(w - 595.3) < 1, `${ct}: ${doc.getPageCount()} trang ${w}×${h}`);
      assert(doc.getTitle() === `CP ${ct} 01 - Nguyễn Văn Ấn`, String(doc.getTitle()));
    }
  });

  await checkAsync('N232 · ô song ngữ "Anh\\n\\nViệt": PDF có MỘT dòng trống (không dồn dòng); Excel Báo cáo PH ô wrapText + hàng cao theo số dòng, chữ giữ \\n\\n', async () => {
    const lib: any = await import('pdf-lib');
    const fontkit: any = (await import('@pdf-lib/fontkit')).default;
    const { dungPdfBaoCao } = await import('../../../shared/domain/pdfBaoCaoPh.ts');
    const thu = path.resolve('web/src/assets/quicksand');
    const phong = { r: fs.readFileSync(path.join(thu, 'Quicksand-Regular.ttf')), b: fs.readFileSync(path.join(thu, 'Quicksand-Bold.ttf')) };
    const mau = (chu: string) => ({ ft: false, diaChi: null, soDienThoai: null, hocVien: 'An', lop: 'CP ELE 01',
      phan: [{ khoa: 'chung', ngan: 'C', gv: 'GV', chu, diem: null, nhom: [] }] });
    /* 120 đoạn ngắn: "\n" một lần = 120 dòng; "\n\n" = 240 dòng → nhiều trang hơn (trước N232 "\n\n" chỉ xuống một dòng → bằng nhau). */
    const logo = fs.readFileSync(path.resolve('web/src/assets/logo-pisa-hong.png'));
    const trang = async (chu: string) => (await lib.PDFDocument.load(await dungPdfBaoCao(lib, fontkit, phong, mau(chu) as any, logo))).getPageCount();
    const [mot, hai] = [await trang('Good.\n'.repeat(120)), await trang('Good.\n\n'.repeat(120))];
    assert(hai > mot, `"\\n\\n" phải thêm dòng trống: ${mot} trang / ${hai} trang`);
    const XLSX: any = await import('xlsx');
    const { unzipSync, strFromU8 } = await import('fflate');
    const { dungXlsxSheet } = await import('../../../shared/xlsxSheet.ts');
    const chu = `${'Good progress in speaking this month. '.repeat(3)}\n\nViệt: tiến bộ tốt.`;
    const z = unzipSync(dungXlsxSheet(XLSX.default ?? XLSX, [{ ten: 'CP', aoa: [['CP', 'An'], ['Nhận xét chung (General comment):', chu]] }], true));
    const kieu = strFromU8(z['xl/styles.xml']), ws = strFromU8(z['xl/worksheets/sheet1.xml']);
    assert(/<cellXfs[\s\S]*wrapText="1"[\s\S]*<\/cellXfs>/.test(kieu), `styles thiếu wrapText: ${kieu.slice(0, 400)}`);
    const ht = Number(/<row r="2"[^>]*\sht="([\d.]+)"/.exec(ws)?.[1]);
    assert(ht >= 15 * 5 && ws.includes('\n\nViệt: tiến bộ tốt.'), `hàng 2 cao ${ht}pt / chữ mất \\n\\n`);
    const thuong = strFromU8(unzipSync(dungXlsxSheet(XLSX.default ?? XLSX, [{ ten: 'S', aoa: [['a'], ['b']] }]))['xl/styles.xml']);
    assert(!thuong.includes('wrapText'), 'xuất Excel khác (không xuong) không được đổi kiểu ô');
  });

  await checkAsync('N318-1 · xếp trang: khối vừa → in liền; không vừa + trống < 30 % → sang trang nguyên khối; trống ≥ 30 % hoặc dài hơn trang → cắt (đầu ≥ dau + 2, sau ≥ 2, phần sau lặp)', async () => {
    const { xepTrang } = await import('../../../shared/domain/pdfBaoCaoPh.ts');
    const o = (dauTrang1: number) => ({ cao: 100, cach: 0, dauTrang1 });
    const k = (n: number, dau = 1, h = 10) => ({ cao: Array(n).fill(h), dau, lap: [5, 5] });
    const s = (x: unknown) => JSON.stringify(x);
    const p = (tu: number, den: number, lap = false, khoi = 0) => ({ khoi, tu, den, lap });
    let r = xepTrang([k(3)], o(50));
    assert(s(r) === s([[p(0, 3)]]), `vừa: ${s(r)}`);
    r = xepTrang([k(5)], o(75));
    assert(s(r) === s([[], [p(0, 5)]]), `trống 25 %: ${s(r)}`);
    r = xepTrang([k(8)], o(60));
    assert(s(r) === s([[p(0, 4)], [p(4, 8, true)]]), `trống 40 %: ${s(r)}`);
    r = xepTrang([k(5, 0)], o(55));
    assert(s(r) === s([[p(0, 3)], [p(3, 5, true)]]), `phần sau ≥ 2 hàng: ${s(r)}`);
    r = xepTrang([k(15)], o(90));
    assert(s(r) === s([[], [p(0, 10)], [p(10, 15, true)]]), `dài hơn trang: ${s(r)}`);
    r = xepTrang([k(2), k(3)], o(0));
    assert(s(r) === s([[p(0, 2), p(0, 3, false, 1)]]), `hai khối một trang: ${s(r)}`);
    r = xepTrang([{ cao: [150], dau: 0, lap: [5] }, k(2)], o(30));
    assert(s(r) === s([[], [p(0, 1)], [p(0, 2, false, 1)]]), `hàng cao hơn trang: ${s(r)}`);
    /* Không trang nào kết thúc bằng hàng tên khối / hàng mức: mọi phần bị cắt có đủ đầu khối + 2 hàng; phần sau ≥ 2 hàng, mở đầu bằng hàng lặp. */
    for (let d = 0; d < 100; d += 7) {
      const ds = [k(11, 3, 9), k(8, 4, 13), k(20, 4, 11), k(6, 2, 17)];
      for (const t of xepTrang(ds, o(d))) for (const x of t) {
        if (x.den < ds[x.khoi].cao.length) assert(x.den - x.tu >= (x.lap ? 2 : ds[x.khoi].dau + 2), `đầu ${d}: ${s(x)}`);
        assert(ds[x.khoi].cao.length - x.tu >= 2 || x.tu === 0, `phần sau < 2 hàng ${d}: ${s(x)}`);
        assert(x.lap === (x.tu > 0), `lặp ${d}: ${s(x)}`);
      }
    }
  });

  await checkAsync('N318-2 · khổ dọc theo mockup v47: lớp thường + FT mọi trang A4 dọc, logo một ảnh ở trang 1, "II. THÁI ĐỘ"; mẫu lớp thường 2 trang, FT nhận xét dài 3 trang như mockup', async () => {
    const lib: any = await import('pdf-lib');
    const fontkit: any = (await import('@pdf-lib/fontkit')).default;
    const { dungPdfBaoCao } = await import('../../../shared/domain/pdfBaoCaoPh.ts');
    const thu = path.resolve('web/src/assets/quicksand');
    const phong = { r: fs.readFileSync(path.join(thu, 'Quicksand-Regular.ttf')), b: fs.readFileSync(path.join(thu, 'Quicksand-Bold.ttf')) };
    const logo = fs.readFileSync(path.resolve('web/src/assets/logo-pisa-hong.png'));
    /* Chữ của ba mẫu trong mockup `thiet-ke/v47/bao-cao-ph-doc.html` (tên giả); tiêu chí lấy bộ thật. */
    const NGAN = 'Em có khả năng nghe hiểu khá tốt và tiến bộ ổn định. Em nên mở rộng vốn từ theo chủ đề, luyện bài nghe khó hơn và chú ý các cách diễn đạt đồng nghĩa để tăng độ chính xác.';
    const DAI = 'Em thể hiện thái độ học tập tốt và tiến bộ rõ qua từng buổi. Em nhận diện từ vựng theo ngữ cảnh tương đối chính xác, nắm bắt tốt thông tin cụ thể và hiểu được ý chính của bài. Khả năng phân biệt âm khá tốt giúp em xử lý thông tin hiệu quả và ít bỏ lỡ chi tiết quan trọng. Trong thời gian tới em nên duy trì phong độ, mở rộng vốn từ vựng theo chủ đề, luyện tập với các bài có độ khó cao hơn và chú ý những cách diễn đạt đồng nghĩa. Mỗi ngày em nên dành mười lăm phút nghe lại bài cũ, ghi chép từ mới vào sổ và tự kiểm tra cuối tuần. Giáo viên sẽ theo dõi thêm qua các buổi Tutor và gửi nhận xét chi tiết hơn ở lần báo cáo sau. '.repeat(3);
    const W1 = 'Em ít tham gia được các ca học với lớp nên giáo viên cần theo dõi thêm để nhận xét chi tiết.';
    const CHU: Record<string, Record<string, [string, string, string | null]>> = {
      thuong: {
        Chung: ['Lê Thu Trang', 'Em đi học đều, đúng giờ, hoà đồng với các bạn. Em đã cố gắng ở nhiều môn, vẫn còn môn cần đầu tư thêm thời gian ôn tập. Mong học kỳ tới em tiếp tục tự giác và bứt phá ở môn còn yếu.', null],
        L: ['Mr. David Tran', NGAN, '32/40'], R: ['Ms. Hoàng Mai', 'Em đọc khá tốt, nắm chắc nội dung và làm bài tương đối chính xác. Em nên chủ động học thêm từ vựng mới để tự tin với dạng bài khó hơn.', '36/40 (Đạt)'],
        W: ['Ms. Hoàng Mai', 'Em đã làm quen các dạng bài thường gặp và nắm cấu trúc ngữ pháp cơ bản. Em cần chủ động hơn trong việc trau dồi ngữ pháp, từ vựng và cách hành văn.', '31 (Đạt)'],
        S: ['Mr. Steven Cole', 'Em nên luyện thêm phát âm và cách phát triển ý: chú ý trọng âm từ, âm cuối và sắp xếp ý logic. Mỗi ngày dành năm phút luyện shadowing.', '34/40'],
      },
      ft: {
        Chung: ['Đặng Thu Hà', 'Trong tháng em có thái độ học tập tích cực, lắng nghe chỉ dẫn của giáo viên và tập trung vào nội dung học. Em nên duy trì chuyên cần như hiện tại.', null],
        L: ['Mr. Dũng Nguyễn', NGAN, null], R: ['Ms. Vi Nguyên', 'Dù vào lớp sau các bạn, em thể hiện thái độ học tốt, nhận biết các cụm paraphrase khá tốt. Em nên xem lại các buổi trước về dạng điền từ và T/F/NG.', null],
        W1: ['Ms. Mai Anh', W1, null], W2: ['Ms. Mai Anh', W1, null],
        S: ['Mr. Hà Đặng', 'Em nói khá liên tục nhưng đôi khi dừng để tìm ý hoặc tìm từ. Em đã thử dùng câu phức và từ vựng đa dạng hơn nhưng còn lỗi, phát âm cần cải thiện nhiều.', null],
      },
    };
    CHU.dai = { ...CHU.ft, L: [CHU.ft.L[0], DAI, null], S: [CHU.ft.S[0], DAI, null] };
    const mau = (ma: string) => {
      const ft = ma !== 'thuong';
      return { ft, diaChi: 'Số A2-16-17, khu đô thị Monbay, P.Hồng Hải, TP. Hạ Long, Quảng Ninh.', soDienThoai: '02033.659.199/082.228.9288',
        hocVien: ft ? 'Trần Hà Phương' : 'Nguyễn Minh Anh', lop: ft ? 'MB FT 564' : 'MB BE 116',
        phan: d.boPhanBc(ft ? 'FT' : 'BE').map((p: any) => ({ khoa: p.khoa, ngan: p.ngan, gv: CHU[ma][p.ngan][0], chu: CHU[ma][p.ngan][1], diem: CHU[ma][p.ngan][2],
          nhom: p.nhom.map((n: any) => ({ vi: n.vi, en: n.en, ds: n.ds.map((x: any) => ({ vi: x.vi, en: x.en, muc: 'tot' })) })) })) };
    };
    const soAnh = (pg: any) => { const x = pg.node.Resources()?.lookup(lib.PDFName.of('XObject')); return x ? x.keys().length : 0; };
    for (const [ma, n] of [['thuong', 2], ['ft', 2], ['dai', 3]] as const) {
      const doc = await lib.PDFDocument.load(await dungPdfBaoCao(lib, fontkit, phong, mau(ma) as any, logo));
      const kt = doc.getPages().map((pg: any) => `${Math.round(pg.getWidth())}×${Math.round(pg.getHeight())}·${soAnh(pg)}`);
      assert(kt.length === n && kt.every((x: string, i: number) => x === `595×842·${i ? 0 : 1}`), `${ma}: ${kt.join(' | ')}`);
    }
    assert(fs.readFileSync(path.resolve('shared/domain/pdfBaoCaoPh.ts'), 'utf8').includes("'II. THÁI ĐỘ HỌC TẬP'"), 'II. THÁI ĐỘ');
  });

  await checkAsync('PDF-6 · tên tệp từng HV có đợt (U05): "{Lớp} - {Tên} - {Đợt}.pdf"; ký tự cấm bị lọc; trùng tên → (2), (3)', async () => {
    const { tenTepPdf } = await import('../../../shared/domain/pdfBaoCaoPh.ts');
    const co: Record<string, unknown> = {};
    const em = { lop: 'CP ELE 01', hocVien: 'An' };
    const a = tenTepPdf(em, 'W2 OCT', co); co[a] = 1;
    const b = tenTepPdf(em, 'W2 OCT', co); co[b] = 1;
    const c = tenTepPdf(em, 'W2 OCT', co);
    assert(a === 'CP ELE 01 - An - W2 OCT.pdf' && b === 'CP ELE 01 - An - W2 OCT (2).pdf' && c === 'CP ELE 01 - An - W2 OCT (3).pdf', `${a} | ${b} | ${c}`);
    const x = tenTepPdf({ lop: 'A/B', hocVien: 'Lê "Bo": Ân?' }, 'Đợt 1 · tháng 10', {});
    assert(x === 'A-B - Lê -Bo- Ân- - Đợt 1 - tháng 10.pdf', x);
  });
}
