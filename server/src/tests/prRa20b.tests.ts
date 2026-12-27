/**
 * PR-20b (rà toàn web 16/12 · `docs/superpowers/specs/2026-12-16-ra-toan-web/02-ke-hoach-sua.md`): Công việc — panel.
 *   K2-20 hạn của "Đã thực hiện" đã xong · K2-18 / B3-07 tên việc · chủ SP 17/12: tuyến Chuyển lớp — Bàn giao một bước có bước con, BPXL cùng người một bước.
 */
export async function runPrRa20bTests(t: any) {
  const { check, checkAsync, assert, conn, P } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const ttMod: any = await import('../yThuc/trangThai.ts');
  const { xoaNho, soCauSql, chayTrongRequest } = await import('../platform/nguCanhRequest.ts') as any;
  const fs = await import('node:fs');
  console.log('\nPR-20b · Công việc: panel');

  check('RA20b-1 · K2-18 / B3-07: tên ngắn Xác nhận cấp bậc vi phạm HV cũ · Nhận Case là mục riêng trong Học thuật', () => {
    assert(d.tenNganViec({ key: 'k', group: 'khai_bac' }) === 'Xác nhận cấp bậc vi phạm HV cũ' && d.mucCuaViec({ key: 'k', group: 'nhan_case' }) === 'nhan-case'
      && d.nhanMucCv('nhan-case') === 'Nhận Case' && d.nhomCuaMucCv('nhan-case') === 'case-hoc-thuat' && !d.HANG_MUC_CV.some(([k]: [string]) => k === 'nhan-case'), 'tên ngắn · mục Nhận Case riêng (chỉ máy sinh)');
  });

  check('RA20b-2 · K2-20: hanThucHienTu — lần đã xong vẫn có hạn từ lúc duyệt; không lúc duyệt → null', () => {
    assert(typeof ttMod.hanThucHienTu('2026-12-10T03:00:00.000Z') === 'string' && ttMod.hanThucHienTu(null) === null, 'hạn');
  });

  check('RA20b-4 · K2-08 (PTA chọn A): demBuocSos số câu HẰNG theo lô — 1 dòng SOS = nhiều dòng; 0 dòng → 0 câu; số = tuyến', () => {
    const ids = (conn.prepare(`SELECT DISTINCT attempt_id AS a FROM sos_coordination_actions ORDER BY attempt_id LIMIT 6`).all() as { a: number }[]).map((r) => r.a);
    assert(ids.length >= 3, `bộ mẫu ít lượt SOS: ${ids.length}`);
    const cau = (x: number[]) => { let n = 0; xoaNho(); chayTrongRequest('GET', () => { const c0 = soCauSql(); tuyen.demBuocSos(x); n = soCauSql() - c0; }); xoaNho(); return n; };
    cau(ids);   // N479: mốc hạn nhớ theo kết nối — kết nối mới đọc một lần, sau đó 0
    const mot = cau(ids.slice(0, 1)), nhieu = cau(ids);
    assert(mot === nhieu && mot > 0, `1 dòng ${mot} câu · ${ids.length} dòng ${nhieu} câu`);
    assert(cau([]) === 0, 'không dòng SOS: 0 câu');
    const dem = tuyen.demBuocSos(ids); xoaNho();
    for (const a of ids) {
      const t = tuyen.dungTuyen(P.admin, { loai: 'phoi_hop', khoa: String(a) }); xoaNho();
      const d = dem.get(a);
      assert(d && d.xong === t.xong && d.tong === t.tong, `lượt ${a}: dem ${JSON.stringify(d)} · tuyến ${t.xong}/${t.tong}`);
    }
  });

  await checkAsync('RA20b-4b · Đợt 28b (đọc trước trên kết nối Turso giả): /my-work hỏi số bước SOS đúng một lần khi có việc chính SOS, không câu nào khi phạm vi không có; "xong / tổng" = tuyến', async () => {
    const { moKetNoiTurso, datKetNoiChoPhepKiem } = await import('../db.ts');
    const { myWork } = await import('../worklist/mywork.ts');
    const { chepDbKiem } = await import('./banSaoDb.ts');
    const { moTursoGia } = await import('./prDot19.tests.ts');
    const { default: Database } = await import('libsql');
    const { thuMuc, tep } = chepDbKiem('ra20b4');
    const gia = await moTursoGia(tep), c = moKetNoiTurso(gia.url, 'gia'), goc = new Database(tep);
    /** Các dòng SOS + số lần chạy câu dựng bước Phối hợp (cột `lan_chon` chỉ câu của `dungPhoiHop` có). */
    const mo = async (p: any, f: any) => {
      await gia.dem(); xoaNho(); datKetNoiChoPhepKiem(c);
      let ds: any[] = [];
      try { chayTrongRequest('GET', () => { ds = myWork(p, f).groups.flatMap((g: any) => g.items).filter((x: any) => x.key.startsWith('sos_cha:')); }); } finally { datKetNoiChoPhepKiem(conn); xoaNho(); }
      return { ds, hoi: (await gia.dem()).cau.filter((s: string) => /\bAS lan_chon\b/.test(s)).length };
    };
    const VAI: [string, any, any][] = [['GVCN', P.coreTeacher, {}], ['Head', P.mbManager, {}], ['Head, Tất cả', P.mbManager, { nguoi: 'tat-ca' }], ['QT, Tất cả', P.admin, { nguoi: 'tat-ca' }]];
    try {
      let coDong = 0;
      for (const [ten, p, f] of VAI) {
        const { ds, hoi } = await mo(p, f);
        coDong += ds.length;
        assert(ds.length ? hoi === 1 : hoi <= 1, `${ten}: ${ds.length} dòng SOS, hỏi ${hoi} lần`);
        for (const x of ds) { const b = tuyen.dungTuyen(P.admin, { loai: 'phoi_hop', khoa: x.key.slice(8) }); xoaNho(); assert(x.conXong === b.xong && x.conTong === b.tong, `${ten} ${x.key}: ${x.conXong}/${x.conTong} · tuyến ${b.xong}/${b.tong}`); }
      }
      assert(coDong > 0, 'ca vô nghĩa: không vai nào có dòng SOS');
      goc.exec("UPDATE assessment_attempts SET status = 'cancelled' WHERE COALESCE(kind, 'mock') = 'mock'");   // trên bản chép: không ai còn việc chính SOS
      for (const [ten, p, f] of VAI) { const { ds, hoi } = await mo(p, f); assert(!ds.length && !hoi, `${ten}, không có việc chính SOS: ${ds.length} dòng, vẫn hỏi ${hoi} lần`); }
    } finally { goc.close(); gia.dong(); try { fs.rmSync(thuMuc, { recursive: true, force: true }); } catch { /* Windows còn giữ tệp — run.ts dọn sau */ } }
  });

  check('RA20b-3 · chủ SP 17/12: tuyến Chuyển lớp — có bàn giao môn thì "GVCN bàn giao" là MỘT bước, bàn giao chung + từng môn là bước con (cha, trong dải cùng lúc); BPXL cùng người một bước', () => {
    const neo = (conn.prepare(`SELECT MIN(id) AS n FROM lenh_chuyen_lop GROUP BY lop_nguon_id, ngay_ra_lenh`).all() as { n: number }[]).map((r) => r.n);
    xoaNho();
    const ts: any[] = tuyen.dungTuyenLo(P.admin, neo.map((n) => ({ loai: 'chuyen_lop_lo', khoa: String(n) }))); xoaNho();
    let coNhom = 0;
    for (const x of ts) {
      const b: any[] = x.buoc;
      const mon = b.filter((s) => s.khoa.startsWith('ban_giao_mon'));
      const cha = b.find((s) => s.khoa === 'ban_giao_nhom');
      if (mon.length && b.some((s) => s.khoa === 'ban_giao')) {
        coNhom++;
        const con = b.filter((s) => s.cha === 'ban_giao_nhom');
        assert(cha && cha.cungLuc && !cha.cha && cha.ten === 'GVCN bàn giao' && con.length === mon.length + 1 && con.every((s) => s.cungLuc)
          && con.some((s) => s.khoa === 'ban_giao' && s.ten === 'GVCN bàn giao chung') && b.indexOf(cha) < b.indexOf(con[0]), `${x.tieuDe}: ${JSON.stringify(b.map((s) => [s.khoa, s.ten, s.cha]))}`);
        assert(cha.chiTiet === `${con.filter((s) => s.trangThai === 'xong' || s.trangThai === 'bo').length}/${con.length} việc con xong`, `chi tiết: ${cha.chiTiet}`);
      } else assert(!cha, `${x.tieuDe}: không bàn giao môn → không bước nhóm`);
      const nt = b.filter((s) => s.khoa.startsWith('nhan_tin:'));
      const nguoi = nt.map((s) => String(s.nguoi ?? s.khoa));
      assert(new Set(nguoi).size === nguoi.length, `${x.tieuDe}: BPXL trùng người phải gộp: ${JSON.stringify(nt.map((s) => [s.khoa, s.nguoi]))}`);
    }
    assert(ts.length > 0, 'bộ mẫu có tuyến Chuyển lớp');
    if (!coNhom) console.log('    (bộ mẫu chưa có lô có bàn giao môn — phần nhóm chỉ soát không có bước nhóm thừa)');
  });

  check('RA20b-5 · N242 ca Lê Quang Huy: dotDaXong — đợt đã xong mở khung việc đã xong (lần mới nhất / "Không xử lý" mới hơn), không gì thì "việc đã đóng"; còn chờ → form', () => {
    const vp = (id: number, trangThai: string, o: any = {}) => ({ id, trangThai, ...o });
    const lan = (id: number, ngay: string) => ({ loai: 'xu-ly', id, ngay });
    assert(d.dotDaXong({ viPham: [vp(1, 'moi')], dongThoiGian: [lan(9, '2026-09-01')] }) === null, 'còn vi phạm chờ → form');
    assert(d.dotDaXong({ viPham: [], lanDangDi: { id: 3 }, dongThoiGian: [] }) === null, 'lần đang đi → nhánh lần đang đi');
    assert(d.dotDaXong({ viPham: [], deXuat: { status: 'cho_duyet' }, dongThoiGian: [] }) === null, 'đề xuất chờ duyệt → form');
    assert(d.dotDaXong({ viPham: [vp(1, 'can_xu_ly', { yeuCauXuLy: true, dung: true })], dongThoiGian: [] }) === null, 'yêu cầu xử lý còn mở → form');
    const r = d.dotDaXong({ viPham: [vp(1, 'da_xu_ly')], dongThoiGian: [lan(7, '2026-08-01'), lan(24, '2026-09-14'), { loai: 'vi-pham', id: 99, ngay: '2026-09-15' }] });
    assert(r && r.lan === 24 && !r.dong, `lần mới nhất: ${JSON.stringify(r)}`);
    const k = d.dotDaXong({ viPham: [vp(5, 'da_ghi_nhan', { khongXuLy: { luc: '2026-09-15T02:00:00Z' } }), vp(6, 'da_ghi_nhan', { khongXuLy: { luc: '2026-09-15T03:00:00Z' } })], dongThoiGian: [lan(24, '2026-09-14')] });
    assert(k && k.lan === null && k.vpIds.sort().join() === '5,6' && !k.dong, `Không xử lý mới hơn: ${JSON.stringify(k)}`);
    const dg = d.dotDaXong({ viPham: [vp(1, 'tra_lai')], dongThoiGian: [] });
    assert(dg && dg.dong === true, 'không lần, không Không xử lý → việc đã đóng');
    const xn = fs.readFileSync('web/src/modules/yThuc/XacNhanXuLyPanel.tsx', 'utf8');
    assert(xn.indexOf('dotDaXong(d)') > 0 && xn.indexOf('dotDaXong(d)') < xn.indexOf("<NhomViPham ten={t('Chờ xử lý')}"), 'panel Xử lý xét đợt đã xong TRƯỚC khi vẽ khối "Chờ xử lý" (v42; tên khối đổi theo PR-90 N302)');
    /* N246 (PTA rà #3047): đợt "Chỉ ghi nhận" (dấu ≠ lúc tạo) → khung việc đã xong của đợt (không "việc đã đóng"), kể cả khi em có lần xử lý CŨ hơn;
       GVCN tự ghi (dấu = lúc tạo) không phải đợt ghi nhận; lần xử lý mới hơn đợt ghi nhận → lần đó. */
    const gnVp = (id: number, luc: string, tao = '2026-09-10T01:00:00Z') => vp(id, 'da_ghi_nhan', { ghiNhanLuc: luc, createdAt: tao });
    const gn = d.dotDaXong({ viPham: [gnVp(11, '2026-09-14T03:00:00Z'), gnVp(12, '2026-09-14T03:00:00Z'), gnVp(13, '2026-09-12T03:00:00Z')], dongThoiGian: [lan(7, '2026-08-01')] });
    assert(gn && gn.ghiNhan === '2026-09-14T03:00:00Z' && gn.lan === null && gn.vpIds.sort().join() === '11,12' && !gn.dong, `Chỉ ghi nhận mới nhất (có lần cũ): ${JSON.stringify(gn)}`);
    const tuGhi = d.dotDaXong({ viPham: [gnVp(14, '2026-09-10T01:00:00Z'), vp(15, 'tra_lai')], dongThoiGian: [] });
    assert(tuGhi && tuGhi.dong === true && !tuGhi.ghiNhan, `GVCN tự ghi (dấu = lúc tạo) + trả lại → việc đã đóng: ${JSON.stringify(tuGhi)}`);
    const lanMoi = d.dotDaXong({ viPham: [gnVp(16, '2026-09-01T03:00:00Z')], dongThoiGian: [lan(30, '2026-09-14')] });
    assert(lanMoi && lanMoi.lan === 30 && !lanMoi.ghiNhan, `lần xử lý mới hơn đợt ghi nhận → lần: ${JSON.stringify(lanMoi)}`);
    /* N251 (chủ SP 16/12): việc đã xong / đã đóng vẫn là CHÍNH panel, đủ nội dung + dòng trạng thái, vẫn đổi quyết định trong quyền — không màn rỗng "Việc đã đóng". */
    assert(!xn.includes('không còn vi phạm bắt buộc xử lý') && !xn.includes("t('Việc đã xong')"), 'panel Xử lý không còn màn rỗng "Việc đã đóng" / "Việc đã xong"');
    assert(xn.includes('if (daXong && !daXong.dong && !daXong.ghiNhan) return <XuLyDaXong'), 'Chỉ ghi nhận + đã đóng ở lại panel Xử lý; chỉ lần / Không xử lý mở khung đã xong (N238)');
    assert(xn.includes("<span aria-hidden className=\"text-ok\">✓</span>{t('Đã ghi nhận')}") && xn.includes("[t('Chỉ ghi nhận'), ngayNgan(lucGn), boiGn]") && xn.includes("t('Vi phạm · đã đóng')"),
      'dòng trạng thái: ✓ Đã ghi nhận · Chỉ ghi nhận · ngày · người / Việc đã đóng · lý do');
    /* PTA rà #3047 (K8 / B37 · K6): việc đã đóng — MỘT dòng trạng thái "Đã dừng · HV kết thúc học · dd/mm/yy" (máy chủ `luuTru`, cùng câu đọc HV), không chú thích tĩnh. */
    assert(xn.includes("[t('Đã dừng'), d.luuTru.ketThuc ? t('HV kết thúc học') : t('HV tạm dừng'), ngayNgan(d.luuTru.luc)]") && !xn.includes('vi phạm đã được trả lại, xoá hoặc dừng'),
      'việc đã đóng: dòng trạng thái Đã dừng · lý do · ngày, không chú thích tĩnh');
    assert(fs.readFileSync('server/src/yThuc/xuLy.ts', 'utf8').includes("luuTru: hv.archived_at && hv.status !== 'active' ? { luc: hv.archived_at.slice(0, 10), ketThuc: hv.status === 'finished' } : null"),
      '/students/:id/y-thuc trả luuTru từ câu đọc học viên (không câu mới)');
    assert(xn.includes('dauKhoi.map((v) => dongVp(v, true))') && xn.includes('const tuyenPanel = d.tuyen ?? tuyenXl ?? tuyenDot;') && xn.includes('<ThanViec gv={gvTich} tuyen={tuyenVe}'),
      'đã xong / đã đóng: danh sách vi phạm của đợt (kèm Khôi phục theo quyền) + Tuyến dựng từ vi phạm');
    assert(xn.includes('/y-thuc/ghi-nhan/hoan-tac') && xn.includes('/khoi-phuc') && xn.includes('oHt={oHt}') && /d\.canManage && <button ref=\{nutXl\}[^>]*onClick=\{xuLyLai\}/.test(xn),
      'đổi quyết định (GVCN / Head / QT — canManage): ✓ Hoàn thành bấm bỏ (Hoàn tác / Khôi phục) · Xử lý vi phạm (đưa lại vào lần); người theo dõi chỉ thấy ô tĩnh');
    const dx = fs.readFileSync('web/src/modules/yThuc/XuLyDaXong.tsx', 'utf8');
    assert(dx.includes("m?.coTheThuHoi && <button") && dx.includes('/thu-hoi`'), 'panel lần xử lý: "Thu hồi…" theo quyền, hỏi và thu hồi ngay tại panel (PR-E N298)');
  });

  check('RA20b-6 · N242: việc con của tuyến vi phạm đã khép có "Quay lại việc chính" (mở Xử lý đã xong); việc đã xong không ô "Chưa có hạn"; lô không báo việc chính', () => {
    const mvc = fs.readFileSync('web/src/modules/congViec/MucViecCon.tsx', 'utf8');
    assert(/onClick: \(xl\.viec \? moViec\?\.\(xl\.viec, em\) : null\) \?\? null/.test(mvc), 'TuyenViec: Quay lại theo lối mở máy chủ trả — không được xem lần xử lý thì không nút (PR-78)');
    assert(/const xlXong: ViecBuoc = \{ loai: 'xu_ly_xong', id: m\.id \}/.test(fs.readFileSync('server/src/yThuc/tuyen.ts', 'utf8')), 'đợt khép → máy chủ trả xu_ly_xong theo lần');
    const mbc = fs.readFileSync('web/src/modules/yThuc/moBuocChung.ts', 'utf8');
    assert(/v\.loai === 'xu_ly_xong'[\s\S]{0,200}key: `yt-xong:\$\{em\?\.id \?\? 0\}:lan\$\{v\.id\}`, group: 'yt_xu_ly', lanXuLy: v\.id/.test(mbc), 'moBuocChung dựng dòng yt-xong mang lần');
    assert(/it\.key\.startsWith\('yt-xong:'\)\) return <XuLyDaXong/.test(fs.readFileSync('web/src/modules/congViec/PanelViec.tsx', 'utf8')), 'PanelViec: yt-xong → XuLyDaXong');
    /* Mọi tuyến vi phạm của một LẦN có khoá là số (lần) — điều kiện để nút Quay lại mở được khi đợt đã khép. */
    const tu = fs.readFileSync('server/src/yThuc/tuyen.ts', 'utf8');
    assert(/loai: 'vi_pham', khoa: String\(m\.id\)/.test(tu), 'tuyến vi phạm của lần: khoa = id lần');
    assert(/\{\(g\.mo \|\| g\.han\) && !ht\?\.chiCase && <span className="kgv-o kgv-han">/.test(fs.readFileSync('web/src/modules/congViec/KhoiGiaoViec.tsx', 'utf8')), 'việc đã xong không hạn: không ô Hạn');
    assert(/khung \? than : <BaoDuongCha\.Provider value=\{null\}>\{than\}/.test(fs.readFileSync('web/src/modules/congViec/PanelBaoPhNhieu.tsx', 'utf8')), 'lô Trao đổi với PH (không khung): không báo "Việc chính: SOS"; lô khung Chuyển lớp giữ Quay lại (PR-28 XM-A7)');
  });
  check('RA20b-7 · N242: Quay lại việc chính đủ nơi — SOS cha mở được, Bàn giao đã xong (tuyến lô) về khung Vận hành, Theo dõi mở tại chỗ; Bàn giao không HV không "0/0"', () => {
    const mbc = fs.readFileSync('web/src/modules/yThuc/moBuocChung.ts', 'utf8');
    assert(/v\.loai === 'sos_cha'[\s\S]{0,120}key: `sos_cha:\$\{v\.id\}`, group: 'phoi_hop_sos'/.test(mbc), 'moBuocChung dựng dòng sos_cha');
    assert(/baoCha\(\{ nhan: gGoc\.tuyen\?\.cha\?\.ten[\s\S]{0,120}moViec\?\.\(\{ loai: 'sos_cha'/.test(fs.readFileSync('web/src/modules/congViec/KhoiGiaoViec.tsx', 'utf8')), 'việc con SOS báo việc chính sos_cha');
    const tu = fs.readFileSync('server/src/yThuc/tuyen.ts', 'utf8');
    assert(/khung\?: \{ id: number; ten: string \} \| null/.test(tu) && /return \{ \.\.\.t, khung: k \?\? null \}/.test(tu), 'tuyến lô chuyển lớp mang khung việc chính');
    assert(/baoCha\(\{ nhan: k\.ten, onClick: moViec\?\.\(\{ loai: 'mgmt', id: k\.id \}\)/.test(fs.readFileSync('web/src/modules/congViec/PanelViec.tsx', 'utf8')), 'TuyenLoXong: Quay lại khung mgmt');
    assert(/canEm\.length > 0 && <>/.test(fs.readFileSync('web/src/modules/classes/BanGiaoPanel.tsx', 'utf8')), 'Bàn giao không HV: không "0/0 HV đã ghi"');
    const td = fs.readFileSync('web/src/modules/congViec/TabTheoDoi.tsx', 'utf8');
    assert(/return <MoChinhTheoDoi key=\{khoaTd\(d\)\}[\s\S]{0,80}<ThanTheoDoi/.test(td), 'Theo dõi: panel bọc bộ mở tại chỗ + Quay lại');
  });

  check('RA20b-8 · N243: dòng em trong lô không ghi chữ "Chưa báo"; mỗi em một lối vào tuyến "Tuyến ›", N280 ① (chủ SP 19/12): góc phải đầu thẻ ĐẦU, hàng cuối chỉ khi em không có thẻ', () => {
    const lo = fs.readFileSync('web/src/modules/congViec/PanelBaoPhNhieu.tsx', 'utf8');
    assert(!/statusLabel|t\('Chưa báo'\)/.test(lo), 'dòng em không ghi "Chưa báo"');
    const em = fs.readFileSync('web/src/modules/congViec/KhoiEmBaoPh.tsx', 'utf8');
    assert(!/Tuyến · Nhật ký ›/.test(em) && /onClick=\{onLe\}>\{t\('Tuyến ›'\)\}/.test(em), 'dòng em: một link "Tuyến ›"');
    assert(/const tuyenCuoi = !noiDung && !em\.moTa \? lkTuyen : null;/.test(em) && (em.match(/\{t\('Tuyến ›'\)\}/g) ?? []).length === 1, 'hàng cuối chỉ có "Tuyến ›" khi em không có thẻ nội dung / Mô tả');
    const tvv = fs.readFileSync('web/src/modules/congViec/PanelBaoPhTvv.tsx', 'utf8');
    assert(/const coTuyen = !trongLo \|\| i === 0;/.test(tvv) && (tvv.match(/\{coTuyen && (<span className="nd-m nd-lk-hep">)?\{?tuyen\}/g) ?? []).length === 2, 'thẻ nội dung trong lô: chỉ thẻ đầu có "Tuyến ›" (cả hai chỗ vẽ)');
  });
  check('RA20b-9 · N242 tốc độ: GET /tuyen chuyen_lop_lo thêm ĐÚNG 1 câu (khung việc chính) và mang khung của lần chuyển; đường lô (dungTuyenLo) không thêm câu', () => {
    const neo = (conn.prepare(`SELECT MIN(id) AS n FROM lenh_chuyen_lop GROUP BY lop_nguon_id, ngay_ra_lenh`).all() as { n: number }[]).map((r) => r.n);
    assert(neo.length > 0, 'bộ mẫu có lệnh chuyển lớp');
    const k = { loai: 'chuyen_lop_lo', khoa: String(neo[0]) };
    const dem = (fn: () => any) => { let c = 0; let r: any; xoaNho(); chayTrongRequest('GET', () => { const c0 = soCauSql(); r = fn(); c = soCauSql() - c0; }); xoaNho(); return { c, r }; };
    const lo = dem(() => tuyen.dungTuyenLo(P.admin, [k])[0]);
    const mot = dem(() => tuyen.dungTuyen(P.admin, k));
    console.log(`    đo: /tuyen chuyen_lop_lo ${mot.c} câu (dựng lô ${lo.c} + khung)`);
    assert(mot.c <= lo.c + 1, `thêm quá 1 câu: ${lo.c} → ${mot.c}`);
    assert(lo.r && !('khung' in lo.r), 'đường lô không kèm khung');
    assert(mot.r.khung === null || (typeof mot.r.khung.id === 'number' && typeof mot.r.khung.ten === 'string'), `khung: ${JSON.stringify(mot.r.khung)}`);
    const co = conn.prepare(`SELECT 1 FROM tasks WHERE tuyen_loai = 'chuyen_lop' LIMIT 1`).get();
    if (co) assert(neo.some((n) => tuyen.dungTuyen(P.admin, { loai: 'chuyen_lop_lo', khoa: String(n) }).khung), 'có khung Vận hành Chuyển lớp → ít nhất một tuyến lô mang khung');
  });
  check('RA20b-10 · RC07: lối về việc chính MỘT kiểu — không chữ "Việc chính:", view trước khác việc chính nhường nút "Quay lại việc chính" (trừ lô / màn con `giu`); bước của chính việc không là link', () => {
    const kp = fs.readFileSync('web/src/ui/KhungPanel.tsx', 'utf8');
    assert(!/\{t\('Việc chính'\)\}: \{duongCha\.nhan\}/.test(kp), 'không còn dòng chữ "Việc chính: …"');
    assert(/const coNutCha = [^;]*!gopCha && !lui\?\.giu;/.test(kp) && /const luiHien = coNutCha \? undefined : lui;/.test(kp), 'có nút việc chính → không thêm nút view trước');
    assert(/\{luiHien && \(gopCha/.test(kp) && !/\{lui && \(gopCha/.test(kp), 'hàng nút chỉ vẽ luiHien');
    assert(/t\('Về nhóm'\), giu: true/.test(fs.readFileSync('web/src/modules/congViec/PanelBaoPhNhieu.tsx', 'utf8')), 'nhóm Trao đổi PH → em: giữ "‹ Về nhóm"');
    assert(/t\('Về việc'\), giu: true/.test(fs.readFileSync('web/src/modules/congViec/PanelBaoPhTvv.tsx', 'utf8')), 'màn nội dung → về việc: giữ');
    assert(/dang=\{o\.dang \?\? \(g \? laBuocCua\(g\) : undefined\)\}/.test(fs.readFileSync('web/src/modules/congViec/MucViecCon.tsx', 'utf8')), 'TuyenViec: bước của chính việc không là link (mặc định theo g)');
    const bg = fs.readFileSync('web/src/modules/classes/BanGiaoGvPanel.tsx', 'utf8');
    assert(/\{cho \? <span>\{t\('\{a\}\/\{b\} HV đủ góp ý'/.test(bg), 'RC16: Bàn giao đang chờ không lặp "n HV" cạnh "a/b HV đủ góp ý"');
  });
}
