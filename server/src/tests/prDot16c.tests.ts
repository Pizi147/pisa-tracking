/**
 * Đợt 16c: tên việc trong thư nhắc như trang Công việc (N376 ③), Công việc mở ở "Chưa xong" (N462, thay N377), chữ "Bạn cần đăng nhập lại" (N380).
 */
import { readFileSync } from 'node:fs';
import type { YThucTestKit } from './yThuc.tests.ts';

const doc = (f: string) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');

export async function runPrDot16cTests(t: YThucTestKit) {
  const { check, assert, conn } = t;
  console.log('\nĐợt 16c · thư nhắc đúng tên việc, Công việc mở ở Chưa xong, chữ đăng nhập lại');
  const d: any = await import('../../../shared/domain/index.ts');
  const vx: any = await import('../../../web/src/modules/congViec/vuaXong.ts');
  const i18n: any = await import('../../../shared/i18n/en.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const quyen: any = await import('../permissions.ts');
  const xong: any = await import('../phanTich/viecDaXong.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const cv = doc('web/src/modules/congViec/HoTroHocVienTab.tsx');

  /* ---------------------------------------------------------------- Việc 7 (N377) */
  check('N462 · Trạng thái: không có tt = Chưa xong; chua, da, tat đúng ba kiểu; chọn Chưa xong thì bỏ tt khỏi địa chỉ; vào trang không gọi việc đã xong', () => {
    assert(['', 'chua', 'la', 'da', 'tat'].map((x) => vx.trangThaiTu(x || null)).join() === 'chua,chua,chua,da,tat', 'đọc tt');
    for (const loc of d.LOC_NHANH) assert(vx.trangThaiXem(vx.trangThaiTu(null), loc) === 'chua', `mặc định + ${loc}`);
    assert(cv.includes("const xemXong = tt !== 'chua';") && cv.includes("const taiXong = xemXong || (dangTim && ttChon === 'chua');") && cv.includes('useDaXong(coMucDx && taiXong ? `/my-work/da-xong?${qsDx}` : null'), 'Chưa xong, không tìm: không gọi /my-work/da-xong');
    const nhan = ['Chưa xong', 'Đã xong', 'Tất cả'];
    assert(nhan.every((x) => cv.split(`t('${x}')`).length > 2) && nhan.map((x) => i18n.EN[x]).join() === 'Not done,Done,All', `nhãn ba nút và ô gọn; tiếng Anh ${nhan.map((x) => i18n.EN[x])}`);
    assert(cv.includes("trangThaiTu(params.get('tt'))"), 'trang dùng hàm này');
    assert((cv.match(/setParam\('tt', k === 'chua' \? null : k\)/g) ?? []).length === 2, 'hai chỗ chọn (ba nút, ô xổ)');
    assert(cv.includes("ttChon !== 'chua' ? 'o-cn-loc'"), 'ô gọn chỉ tô khi khác Chưa xong');
  });

  const v = (key: string, due: string | null, them: object = {}) => ({ key, group: 'cause', urgency: 'normal', due, studentId: 1, ...them });
  check('D16c-7 · Tất cả: việc chưa xong đúng thứ tự như Chưa hoàn thành, việc đã xong đứng sau trong cùng mục (mọi nhóm và một nhóm)', () => {
    const homNay = '2026-12-22';
    const mo = [v('a', '2026-12-21', { urgency: 'overdue' }), v('b', '2026-12-23'), v('c', null, { group: 'ghi_nhan_xet' }), v('k', '2026-12-26', { khan: true })];
    const xong = [v('x1', null, { xong: '2026-12-21' }), v('x2', null, { xong: '2026-12-22', group: 'ghi_nhan_xet' }), v('x3', null, { xong: '2026-12-20', group: 'xac_nhan_pa' })];
    for (const [tab, mucs] of [['tat-ca', d.chiaMoiViec(mo, homNay)], ['case-hoc-thuat', d.chiaMucTab(mo)]] as [string, any[]][]) {
      const phang = (ms: any[]) => ms.flatMap((m) => m.items.map((x: any) => x.key));
      const ra = vx.ghepMucXong(mucs, xong, 'tat', tab, homNay);
      assert(phang(ra).filter((k: string) => !k.startsWith('x')).join() === phang(mucs).join(), `${tab}: thứ tự việc chưa xong đổi: ${phang(ra)}`);
      assert(phang(ra).length === 7, `${tab}: đủ dòng: ${phang(ra)}`);
      for (const m of ra) { const i = m.items.findIndex((x: any) => x.xong); assert(i < 0 || m.items.slice(i).every((x: any) => x.xong), `${tab}: việc đã xong chen giữa ở ${m.key}`); }
      assert(phang(vx.ghepMucXong(mucs, [], 'tat', tab, homNay)).join() === phang(mucs).join(), 'chưa tải việc đã xong: danh sách y như Chưa hoàn thành');
      assert(phang(vx.ghepMucXong(mucs, xong, 'da', tab, homNay)).every((k: string) => k.startsWith('x')), 'Đã hoàn thành: chỉ việc đã xong');
    }
  });

  check('D16c-7 · Số đã xong = số máy chủ đếm + việc vừa xong trong phiên mà bản đó chưa đếm: lưu xong tổng không tụt, đổi nhóm không đếm hai lần', () => {
    const nhom = (x: any) => x.g;
    const p = [{ key: 'a', g: 'n1' }, { key: 'b', g: 'n2' }];
    const dem = { n1: 3 };
    assert(JSON.stringify(vx.congDemPhien(dem, p, new Set(), nhom, () => 1)) === '{"n1":4,"n2":1}', 'cộng việc trong phiên');
    assert(JSON.stringify(vx.congDemPhien(dem, p, new Set(['a']), nhom, () => 1)) === '{"n1":3,"n2":1}', 'việc máy chủ đã đếm thì thôi');
    assert(vx.congDemPhien(dem, p, new Set(['a', 'b']), nhom, () => 1) === dem && dem.n1 === 3, 'không có gì thêm thì giữ nguyên bản');
  });

  check('D16c-7 · Đã hoàn thành đã tải thì giữ: lưu một việc và quay lại nhóm không gọi lại; hoàn tác, sửa việc đã xong, đổi tài khoản, quá 5 phút thì tải lại', () => {
    const kho = vx.taoKhoDx();
    assert(kho.canTai('/a') === true && kho.lay('/a') === null, 'chưa có thì tải');
    kho.cat('/a', { n: 1 }, new Set(['k']), 0); kho.cat('/b', { n: 2 }, new Set(), 0);
    kho.danhDauCu();
    assert(!kho.canTai('/a') && !kho.canTai('/b') && kho.lay('/a').trang.n === 1 && kho.lay('/a').daCo.has('k'), 'lưu việc: cả hai nhóm vẫn dùng bản đang có');
    kho.taiLai();
    assert(kho.canTai('/a') && kho.canTai('/b') && kho.lay('/a').trang.n === 1, 'tải lại: còn hiện bản cũ trong lúc chờ');
    kho.cat('/a', { n: 3 }, new Set(), 0);
    assert(!kho.canTai('/a') && kho.canTai('/b'), 'chỉ đường vừa tải là mới');
    kho.vaoTrang(1000);
    assert(kho.lay('/a')?.trang.n === 3 && kho.lay('/b') === null, 'vào lại trang: bản mới dùng tiếp, bản cần tải lại bỏ');
    kho.danhDauCu(); kho.vaoTrang(1000);
    assert(kho.lay('/a') === null, 'đã lưu việc thì lần vào trang sau tải bản mới');
    kho.cat('/a', { n: 4 }, new Set(), 0); kho.vaoTrang(5 * 60_000);
    assert(kho.lay('/a') === null, 'quá 5 phút');
    for (let i = 0; i < 60; i += 1) kho.cat(`/q${i}`, {}, new Set(), 0);
    assert(kho.lay('/q0') === null && kho.lay('/q59') !== null, 'tìm nhiều lần không giữ mãi');
    kho.xoa();
    assert(kho.lay('/q59') === null, 'đổi tài khoản');
    const dx = doc('web/src/modules/congViec/useDaXong.ts');
    assert(/if \(p === null\) kho\.xoa\(\)/.test(dx) && cv.includes('xong, moDaXong:'), 'trang nối đúng kho');
  });

  check('D16c-7 · Việc rời danh sách không do phiên này (lưu một việc làm xong việc khác, người khác làm xong) → tải lại Đã hoàn thành', () => {
    const s = (...k: string[]) => new Set(k);
    assert(vx.matNgoaiPhien(s('a', 'b'), s('a'), s()) === true, 'b mất, phiên không làm b');
    assert(vx.matNgoaiPhien(s('a', 'b'), s('a'), s('b')) === false && vx.matNgoaiPhien(s('a'), s('a', 'c'), s()) === false, 'phiên vừa làm b, hoặc thêm việc mới');
  });

  check('D16c-7 · Số đầu trang ở Tất cả là "–" tới khi đủ số; lọc Hôm nay, Tuần này hay một loại việc vẫn kèm việc đã xong khớp (chủ SP 24/12)', () => {
    assert(cv.includes("n: xongKhop === null ? null : tong.n + xongKhop"), 'không ghi tạm số chưa xong');
    assert(cv.includes("const xemXong = tt !== 'chua';") && cv.includes('const coMucDx = laViec && !!data;'), 'trạng thái đang xem quyết định có việc đã xong');
    for (const x of ["if (loai) qsDx.set('loai', loai);", "if (loc !== 'tat-ca') qsDx.set('loc', loc);", "if (khung !== 'tat-ca') qsDx.set('khung', khung);", "qsDx.set('nhom', tabVe);"]) assert(cv.includes(x), `gửi máy chủ: ${x}`);
    assert(cv.includes("const khoaTim = `${tim}|${lopLoc ?? ''}|${nguoi}|${khung}|${loc}|${loai ?? ''}`;"), 'đổi bộ lọc thì không dùng số của bộ lọc trước');
    assert(!/khopTim\(x\) && cuaLopLoc\(x\)/.test(cv) && cv.includes('vuaXong.filter((x) => theoKhung([x]).length > 0 && khopLocNhanh(x, loc, homNay))'), 'việc vừa xong trong phiên cũng theo bộ lọc');
    assert(cv.includes("const xongKhop = !xemXong ? 0 : xongCuaTab('tat-ca', loc === 'khan' ? demLocDx : demDx);") && cv.includes('if (xemXong) {'), 'đầu trang và cột cùng một điều kiện');
  });

  check('D16b-N403 · Tất cả + Quá hạn, Tất cả + Khẩn cấp: chỉ việc chưa xong; Hôm nay, Tuần này, Đến hết tuần vẫn kèm; tự chọn Đã hoàn thành thì giữ', () => {
    for (const loc of d.LOC_NHANH) {
      const chi = loc === 'qua-han' || loc === 'khan';
      assert(vx.trangThaiXem('tat', loc) === (chi ? 'chua' : 'tat'), `Tất cả + ${loc}: ${vx.trangThaiXem('tat', loc)}`);
      assert(vx.trangThaiXem('da', loc) === 'da' && vx.trangThaiXem('chua', loc) === 'chua', `tự chọn + ${loc}`);
    }
    assert(['hom-nay', 'tuan-nay', 'qua-han', 'khan'].every((x) => d.LOC_NHANH.includes(x)), `tên bộ lọc: ${d.LOC_NHANH}`);
    const mo = [v('a', '2026-12-21', { urgency: 'overdue' })], xongDs = [v('x1', '2026-12-20', { xong: '2026-12-22' })];
    const ve = (loc: string) => { const tt = vx.trangThaiXem('tat', loc); return vx.ghepMucXong(d.chiaMoiViec(mo, '2026-12-22'), tt === 'chua' ? [] : xongDs, tt, 'tat-ca', '2026-12-22', 'Đã hoàn thành'); };
    assert(!ve('qua-han').some((m: any) => m.key === 'xong-het') && ve('hom-nay').some((m: any) => m.key === 'xong-het'), 'mục Đã hoàn thành');
    /* Trang: danh sách, số đầu trang, số trên cột cùng đọc `tt` đã tính; ô Trạng thái vẫn hiện lựa chọn của người dùng. */
    assert(cv.includes('const tt = trangThaiXem(ttChon, loc);') && cv.includes("const taiXong = xemXong || (dangTim && ttChon === 'chua');"), 'trạng thái đang xem');
    assert(cv.includes("useDaXong(coMucDx && taiXong ?") && cv.includes('if (!taiXong || demTim?.k !== khoaTim) return [null, null];') && cv.includes('!(coMucDx && taiXong && !demDx)'), 'không gọi, không dùng số cũ, không chờ số không bao giờ về');
    assert(cv.includes("(loc === 'qua-han' ? { ...x, n: x.quaHan } : x)") && cv.includes('soTheoHan(badgeTab(dongCuaTab(cuaBan(items), k), homNay))') && cv.includes('soTheoHan(demDongViec(laQuanLy ?'), 'số đầu trang, số trên cột = danh sách Quá hạn');
    assert(cv.includes('value={ttChon}') && cv.includes('k === ttChon)![1]') && cv.includes("ttChon !== 'chua' ? 'o-cn-loc'"), 'ô Trạng thái');
    assert(cv.includes("setParam('tt', trangThaiXem('tat', loc) === 'tat' ? 'tat' : 'da')"), '"· Xem" mở đúng nơi có việc đã xong');
  });

  check('D16c-7 · Việc đã xong theo bộ lọc (chủ SP 24/12): một loại việc, xong trễ hạn, hạn tuần này, khung lớp; số khớp từng dòng', () => {
    const dx = (p: any, o: any) => { const out: any[] = []; let sau: string | undefined, dem: any; do { const r = xong.daXongCua(p, { ...o, sau }); if (!sau && o.loc) { const { loc: _bo, ...k } = o; assert(JSON.stringify(r.dem) === JSON.stringify(xong.daXongCua(p, k).dem), 'số trên cột chưa áp lọc hạn, như việc đang làm'); } dem ??= r.demLoc ?? r.dem; out.push(...r.ds); sau = r.tiep ?? undefined; } while (sau); return { ds: out, n: Object.values(dem as Record<string, number>).reduce((a, b) => a + b, 0) }; };
    const khoa = (ds: any[]) => ds.map((x) => x.key + x.xong).join();
    let tre = 0, loaiN = 0, tuan = 0;
    for (const p of Object.values(t.P) as any[]) {
      const het = dx(p, {}).ds;
      const so = (ten: string, o: any, dung: (x: any) => boolean) => { const r = dx(p, o), muon = het.filter(dung); assert(khoa(r.ds) === khoa(muon) && r.n === muon.length, `${ten}: ${r.ds.length} dòng, số ${r.n}, phải ${muon.length}`); return muon.length; };
      tre += so('Quá hạn = xong trễ hạn', { loc: 'qua-han' }, (x) => !x.dung);
      tuan += so('Tuần này', { loc: 'tuan-nay' }, (x) => d.khopLocNhanh({ urgency: 'normal', due: x.due }, 'tuan-nay', t.TODAY));
      for (const g of new Set(het.map((x) => x.group))) loaiN += so(`loại ${g}`, { loai: g }, (x) => x.group === g);
      so('Fast Track', { khung: 'ft' }, (x) => !x.khung || x.khung === 'ft');
      so('loại + trễ', { loai: het[0]?.group ?? 'cause', loc: 'qua-han' }, (x) => x.group === (het[0]?.group ?? 'cause') && !x.dung);
    }
    assert(tre > 0 && loaiN > 0 && tuan >= 0, `seed: trễ ${tre}, theo loại ${loaiN}`);
  });

  check('D16c-7 · Khẩn cấp: chỉ việc đã xong từng bật Khẩn cấp; tên dòng không đổi', () => {
    const p = (Object.values(t.P) as any[]).find((x) => xong.daXongCua(x, {}).ds.some((y: any) => !y.khungViec && y.group === 'score')) ?? (Object.values(t.P) as any[]).find((x) => xong.daXongCua(x, {}).ds.length)!;
    const truoc = xong.daXongCua(p, { loc: 'khan' }).ds.length, x = xong.daXongCua(p, {}).ds[0];
    const g = gv.giaoCuaDong(x), chay = g ? [`INSERT INTO viec_khan (loai, ref_id, luc) VALUES (?, ?, '2026-01-01')`, g[0], g[1]] : [`INSERT INTO viec_khan_dong (khoa, han, luc) VALUES (?, ?, '2026-01-01')`, d.khoaCoKhan(x.key), x.due];
    conn.exec('SAVEPOINT d16c');
    try {
      conn.prepare(chay[0]).run(...chay.slice(1));
      const sau = xong.daXongCua(p, { loc: 'khan' }).ds;
      assert(sau.length === truoc + 1 && sau.some((y: any) => y.key === x.key && y.tieuDe === x.tieuDe), `${truoc} → ${sau.length} (${x.key})`);
    } finally { conn.exec('ROLLBACK TO d16c; RELEASE d16c'); }
  });

  check('D16c-7 · Đang tải việc đã xong: không báo hết việc; chưa có phạm vi thì vẫn nói rõ; tìm không khớp gì vẫn sang được Lưu trữ', () => {
    assert(cv.includes("mucHien.length === 0 && tt !== 'da' && !dxDangTai && ("), 'trạng thái rỗng chờ tải xong');
    assert(cv.includes("data.scopeEmpty && (tt === 'chua' || dxRong)"), 'câu chưa có phạm vi');
    assert(cv.includes("tim && coMucDx && (tt === 'chua' ? demDx : dxRong) ?"), 'lối sang Lưu trữ');
  });

  check('D16c-7 · F5 ở nhóm chỉ còn việc đã xong: giữ nhóm, không nhảy về Mọi việc; mở việc bằng link không chờ Đã hoàn thành; "Việc tiếp ›" chỉ từ việc chưa xong', () => {
    assert(cv.includes('if (xemXong && !demDx && tabUrl) conGiu.add(tabUrl);'), 'giữ nhóm trên địa chỉ');
    assert(cv.includes("const dxCho = coMucDx && tt === 'da' && !taiDx.ds && !taiDx.loi;"), 'mở link như trước');
    const i = cv.indexOf('const thuTu = useMemo');
    assert(i > 0 && cv.slice(i, i + 700).includes('mucTheoTab.get(k)') && !/mucHien|ganDay|taiDx/.test(cv.slice(i, i + 700)), 'việc tiếp không đọc việc đã xong');
  });

  /* ---------------------------------------------------------------- Việc 6 (N376 ③) */
  const nhac: any = await import('../ops/thuNhacViec.ts');
  const goc = { studentId: 7, studentName: 'HV Một', classCode: 'FT-1', due: '2026-12-20', urgency: 'overdue', mine: true, actionLabel: '', key: 'k' };
  const ten = (o: object) => nhac.dongThu([{ ...goc, ...o }])[0].ten;
  check('D16c-6 · Tên trong thư = tên trang Công việc với mọi loại việc: tên ngắn của dòng, không có thì tên loại việc', () => {
    for (const g of Object.keys(d.NHAN_LOAI_VIEC).filter((x) => x !== 'mgmt' && x !== 'bc_ph_dot')) {
      const x = { group: g, tieuDe: 'Chữ riêng của máy chủ · Nội dung' };
      const dung = d.tenNganViec({ key: 'k', ...x }) ?? d.tenNhomNhac(x);
      assert(ten({ ...x, ten: d.tenNganViec({ key: 'k', ...x }) ?? undefined }) === dung, `${g}: ${ten(x)} thay vì ${dung}`);
    }
    assert(ten({ group: 'bao_ph_yt', loaiBaoPh: 'vi_pham', tieuDe: 'x' }) === 'Trao đổi với PH về vi phạm', 'Trao đổi với PH ghi về việc gì');
    assert(ten({ group: 'mgmt', tieuDe: 'Gọi phụ huynh lớp mới' }) === 'Gọi phụ huynh lớp mới', 'việc được giao giữ tên người giao đặt');
  });
  check('D16c-6 · Đuôi phân biệt hai dòng cùng HV giữ nguyên: kỳ MT, bài Writing, môn bàn giao', () => {
    assert(ten({ group: 'ghi_ket_qua_pa', tieuDe: 'Kết quả cuối · ND', kyNang: ['W'], kn: 'writing2', luot: 'mt:1' }) === 'Kết quả PA MT1 W2', ten({ group: 'ghi_ket_qua_pa', tieuDe: 'Kết quả cuối · ND', kyNang: ['W'], kn: 'writing2', luot: 'mt:1' }));
    assert(ten({ group: 'ban_giao', ten: 'Bàn giao', tieuDe: 'Bàn giao môn L, W1', kyNang: ['L', 'W'] }) === 'Bàn giao L, W1', 'môn bàn giao');
    assert(ten({ group: 'ban_giao', ten: 'Bàn giao', tieuDe: 'Bàn giao môn S · HV Một → FT-2', kyNang: ['S'] }) === 'Bàn giao S', 'chỉ môn, không kèm HV và lớp đích');
  });
  check('D16c-6 · Quá hạn 20 việc: thư ghi 15 dòng và "và 5 việc nữa"', () => {
    const ds = nhac.chiaViec(nhac.dongThu(Array.from({ length: 20 }, (_x, i) => ({ ...goc, key: `k${i}`, group: 'cause', tieuDe: 'x' }))), '2026-12-22');
    const x = nhac.thuNhac('a.pisa@gmail.com', ds, '');
    assert((x.html.match(/<tr>/g) ?? []).length === 15 && x.html.includes('và 5 việc nữa') && x.chu.includes('và 5 việc nữa') && x.tieuDe === '20 việc quá hạn', x.tieuDe);
  });
  check('D16c-6 · Trên dữ liệu mẫu: mọi việc của mọi người có tên trong thư bắt đầu bằng tên trên trang Công việc', () => {
    const { myWork } = mw; let n = 0;
    for (const u of conn.prepare("SELECT DISTINCT user_id AS id FROM user_roles WHERE status = 'active'").all() as { id: number }[]) {
      for (const it of (myWork(quyen.loadPrincipal(u.id), { nguoi: 'toi' }).dong ?? []) as any[]) {
        const x = nhac.dongThu([it]); if (!x.length) continue;
        const dung = [it, ...(it.con ?? [])].map((y: any) => y.ten ?? (y.group === 'mgmt' ? d.tachViec(y).ten : d.tenNganViec(y) ?? d.tenNhomNhac(y)));
        for (const y of x) { n += 1; assert(dung.some((c) => y.ten.startsWith(c)), `${it.key}: "${y.ten}" không phải ${dung[0]}`); }
      }
    }
    assert(n > 20, `chỉ soi được ${n} dòng`);
  });

  /* ---------------------------------------------------------------- Việc 8 (N380) */
  const api: any = await import('../../../web/src/lib/api.ts');
  check('D16c-8 · Bốn chỗ báo hết phiên ghi "Bạn cần đăng nhập lại"; bản Anh đủ, khoá cũ đã gỡ', () => {
    assert(api.cauHetPhien() === 'Bạn cần đăng nhập lại để lưu', api.cauHetPhien());
    const w = doc('web/src/modules/platform/WelcomePage.tsx');
    const hop = w.slice(w.indexOf('export function HopDangNhapLai'));
    assert(hop.includes("title={t('Bạn cần đăng nhập lại')}") && hop.includes("{t('Chữ đang gõ vẫn giữ.')}"), 'hộp đăng nhập lại');
    assert(doc('server/src/auth.ts').includes("new HttpError(401, 'Bạn cần đăng nhập lại.')"), 'câu lỗi 401');
    const en: Record<string, unknown> = i18n.EN;
    assert(en['Bạn cần đăng nhập lại'] === 'Please sign in again' && en['Bạn cần đăng nhập lại để lưu'] === 'Please sign in again to save' && en['Bạn cần đăng nhập lại.'] === 'Please sign in again.', 'bản Anh');
    assert(!Object.keys(en).some((k) => /hiên đăng nhập đã hết/.test(k)), 'khoá cũ còn');
  });
}
