/**
 * N252 (chủ SP 16/12): ghi chung cho nhóm — Trao đổi với PH "Kết quả chung" + "Hoàn thành {n} HV"; Bàn giao "Dùng cho {n} HV chưa ghi".
 * Câu logic [M] (docs/pta/cau-hoi-logic.md): E4 · E5 · F1 + `theoLuot` (thứ tự, trần, lỗi không dừng mục khác).
 */
import fs from 'node:fs';

export async function runPrN252Tests(t: { check: any; checkAsync: any; assert: any; conn: any }) {
  const { check, checkAsync, assert, conn } = t;
  console.log('\nN252 — ghi chung cho nhóm');
  const { theoLuot } = await import('../../../web/src/lib/luuChac.ts');

  await checkAsync('theoLuot: giữ thứ tự, không quá trần cùng lúc, một mục lỗi không dừng mục khác', async () => {
    let dang = 0, dinh = 0;
    const ra = await theoLuot([5, 1, 4, 2, 3, 0], 3, async (x) => {
      dang++; dinh = Math.max(dinh, dang);
      await new Promise((r) => setTimeout(r, x));
      dang--;
      if (x === 4) throw new Error('hỏng');
      return x * 10;
    });
    assert(dinh === 3, `trần 3, đỉnh ${dinh}`);
    assert(ra.map((r) => (r.status === 'fulfilled' ? r.value : 'x')).join() === '50,10,x,20,30,0', JSON.stringify(ra));
    assert((await theoLuot([], 3, async () => 1)).length === 0, 'rỗng');
  });

  check('Nguồn: Trao đổi PH nhóm — Kết quả chung + Hoàn thành {n} HV gửi 3 HV một lượt, một lần làm mới, một Hoàn tác; Bàn giao có nút chép nhận xét', () => {
    const p = fs.readFileSync('web/src/modules/congViec/PanelBaoPhNhieu.tsx', 'utf8');
    assert(/t\('Kết quả chung'\)/.test(p) && /t\('Hoàn thành \{n\} HV'/.test(p), 'khối Kết quả chung');
    assert(/theoLuot\(gui, 3, \(c\) => hang\.get\(c\.viecId!\)!\.xongChung\(chung, ngay, chungCu\)\)/.test(p), 'gửi theo lượt 3');
    assert((p.match(/useApi</g) ?? []).length === 1, 'không thêm GET mới');
    assert(/toast\.hoanTac\(t\('Đã báo PH · \{n\} HV'/.test(p) && /xong: false, nhanh: true/.test(p), 'một Hoàn tác, mở lại nhanh');
    assert(!/noiDungCu: x\./.test(p), 'Hoàn tác giữ Kết quả đã ghi vào HV (không xoá chữ — như Hoàn tác một HV)');
    const k = fs.readFileSync('web/src/modules/congViec/KhoiEmBaoPh.tsx', 'utf8');
    assert(/hoanTacChung\(vua, chuChung\)/.test(p) && /setChungVua\(chuChung\); setChung\(\(c\) => \(c\.trim\(\) \? c : chuChung\)\)/.test(p)
      && /chuLo\.every\(\(x\) => x === chuLo\[0\]\)/.test(p) && /useBaoDangSua\(!!chung\.trim\(\) && chung\.trim\(\) !== chungCu\)/.test(p)
      && /e\.chu\.trim\(\) !== chungCu \? <span/.test(p) && /chu\.trim\(\) !== chungCu/.test(p), 'Hoàn tác cả nhóm → chữ chung về ô Kết quả chung, dòng HV mang chữ chung không "Riêng"');
    assert(/const cu = laChungCu \? \(doi \? chungCu : luu \?\? ''\) : '';/.test(k) && /const rieng = laChungCu \? '' : chu\.trim\(\);/.test(k) && /noiDungCu: cu \}/.test(k), 'Hoàn thành lại sau Hoàn tác → HV mang chữ chung cũ nhận chữ chung MỚI');
    assert(/ngayNgan\(e\.ngayBao\)/.test(p) && /ngayNgan\(e\.ngayBao\)/.test(k) && !/shortDate\(e\.ngayBao/.test(p + k), 'K7: "Đã báo dd/mm/yy"');
    assert(/t\('\{a\}\/\{b\} HV đã chọn', \{ a: dsChon\.length/.test(p) && /t\('Hoàn thành \{n\} HV', \{ n: dsChon\.length \}\)/.test(p), 'C3: số trên nút = số HV đã chọn');
    assert(/const khoiChung = duocChung\.length > 0 &&/.test(p), 'U5: không khối chung rỗng');
    assert(/baoDoi\?\.\(\{ loai: 'bao_ph', id: gv\.g\.id, khan: !!gv\.g\.khan, han: gv\.g\.han, moLai: true \}\)/.test(p)
      && /new Set\(\[\.\.\.khop, \.\.\.\(chon \? \[chon\.key\] : \[\]\)\]\)/.test(fs.readFileSync('web/src/modules/congViec/HoTroHocVienTab.tsx', 'utf8')), 'H3: Hoàn tác cả nhóm → danh sách bỏ giữ dòng nhóm "✓ đã xong"');
    const b = fs.readFileSync('web/src/modules/classes/BanGiaoPanel.tsx', 'utf8');
    assert(/t\('Dùng cho \{n\} HV chưa ghi'/.test(b) && /theoLuot\(ds, 3,/.test(b), 'Bàn giao chép nhận xét');
    assert(/!e\.xacNhan && !e\.gvcnCung && !\(nhanXet\[e\.lenhId\] \?\? e\.nhanXetChung \?\? ''\)\.trim\(\)/.test(b), 'chỉ HV chưa xác nhận, ô trống');
  });

  if (!conn) return;
  const { nguoiGiuBaoPh } = await import('../yThuc/baoPhTvv.ts');
  const { hoanThanhViec, suaKhoiChu } = await import('../worklist/hoanThanh.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts') as any;
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };

  check('E4 · E5 · F1: cùng Kết quả chung cho 2 HV → mỗi HV xong, kết quả = chữ chung · Hoàn tác nhanh → mở lại, hạn giữ nguyên', thu(() => {
    const ds = conn.prepare(`SELECT v.id, v.student_id, v.nguoi_luat, v.han FROM viec_bao_ph v WHERE v.trang_thai = 'mo'
      AND NOT EXISTS (SELECT 1 FROM viec_bao_ph o WHERE o.student_id = v.student_id AND o.trang_thai = 'mo' AND o.id != v.id) ORDER BY v.id LIMIT 2`).all() as any[];
    assert(ds.length === 2 && ds[0].student_id !== ds[1].student_id, 'seed cần 2 HV, mỗi HV một việc Trao đổi với PH đang mở');
    const chung = 'Đã gọi PH, PH nắm lịch lớp mới';
    for (const v of ds) {
      const p = loadPrincipal(nguoiGiuBaoPh(v.student_id, v.nguoi_luat)[0]);
      suaKhoiChu(p, 'bao_ph', v.id, { khoi: 'ket_qua', noiDung: chung, noiDungCu: '' });
      hoanThanhViec(p, 'bao_ph', v.id, { xong: true });
      const r = get('SELECT trang_thai t FROM viec_bao_ph WHERE id = ?', v.id);
      assert(r.t === 'xong', `HV ${v.student_id}: ${r.t}`);
      assert(get(`SELECT noi_dung n FROM viec_ket_qua WHERE loai = 'bao_ph' AND ref_id = ?`, v.id)?.n === chung, 'kết quả = chữ chung');
      hoanThanhViec(p, 'bao_ph', v.id, { xong: false, nhanh: true });
      const s = get('SELECT trang_thai t, han FROM viec_bao_ph WHERE id = ?', v.id);
      assert(s.t === 'mo' && s.han === v.han, `mở lại, hạn giữ: ${s.t} ${s.han} / ${v.han}`);
      /* Sau Hoàn tác: sửa chữ chung rồi Hoàn thành lại → HV nhận chữ MỚI (web gửi noiDungCu = chữ chung cũ). */
      const moi = 'PH hẹn gặp GVCN thứ Bảy';
      suaKhoiChu(p, 'bao_ph', v.id, { khoi: 'ket_qua', noiDung: moi, noiDungCu: chung });
      hoanThanhViec(p, 'bao_ph', v.id, { xong: true });
      assert(get(`SELECT noi_dung n FROM viec_ket_qua WHERE loai = 'bao_ph' AND ref_id = ?`, v.id)?.n === moi, 'Hoàn thành lại → kết quả = chữ chung mới');
    }
  }));
}
