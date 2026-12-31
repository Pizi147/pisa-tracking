/**
 * PHÉP KIỂM 6c-1 PANEL-AP (kế hoạch `docs/superpowers/plans/2026-10-28-6c-panel-ap.md`, bảng kê `docs/superpowers/specs/2026-10-27-panel-inventory.md`):
 *  ① lỗi 5 — panel còn chữ / lựa chọn chưa lưu: ✕ / Esc / nền hỏi một lần (`chan.daSua`, `daSua`, `useBaoDangSua`);
 *  ② lỗi 6 — lỗi tải hiện `ErrorState` + Thử lại, không như rỗng / quay mãi;
 *  ③ lỗi 9 — không panel chồng panel;
 *  ⑥ nợ 6b — `luotChu` theo mã lượt, gỡ `GET /tong-quan/ql/tre`, lưới Nhập hộ gọn, "·" đầu dòng ở 375.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const doc = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const W = 'web/src/modules/';

export async function runPr6cPanelApTests(t: { check: (ten: string, f: () => void) => void; assert: (c: unknown, m: string) => void }) {
  const { check, assert } = t;
  console.log('\n6c-1 PANEL-AP — chống mất chữ, lỗi tải ≠ rỗng, không panel chồng, nợ 6b');

  check('6c ① KhungPanel: form trong con báo qua useBaoDangSua; panel không chân có prop daSua; cả hai vào cùng đường hỏi', () => {
    const s = doc('web/src/ui/KhungPanel.tsx');
    assert(/export function useBaoDangSua\(co: boolean, oChon = false\)/.test(s), 'thiếu useBaoDangSua');
    assert(s.includes('!!chan?.daSua || !!daSuaRieng || conSua ||'), 'daSua chưa gộp prop + báo từ con');
    assert(s.includes('<BaoSuaPanel.Provider value={baoSua}><BaoChuGo.Provider value={baoGo}>{children}</BaoChuGo.Provider></BaoSuaPanel.Provider>'), 'thân panel chưa cấp BaoSuaPanel');
  });

  check('6c ① mỗi panel trong bảng kê lỗi 5 báo "đang sửa"', () => {
    const can: [string, RegExp][] = [
      ['classes/ThongTinLopPanel.tsx', /useBaoDangSua\(dangSua && daDoi, oChon\)/],
      ['classes/BanGiaoPanel.tsx', /daSua: daSuaNx/],
      ['classes/ClassCreatePanel.tsx', /const daSua = !daTao && \(goc !== null \? chup !== goc/],
      ['test/keHoach/NganXepLichMt.tsx', /daSua: Object\.keys\(rieng\)/],
      ['test/keHoach/XepTheoHocVien.tsx', /daSua: soThayDoi > 0/],
      ['test/keHoach/NganXepHangLoat.tsx', /daSua: daChinh/],
      ['test/keHoach/HopKyNang.tsx', /if \(daSua \|\| doiGhi\) setHoiDong\(true\)/],
      ['congViec/PanelSauThi.tsx', /daSua: !!chon \|\| !!ghiChu\.trim\(\)/],
      ['worklist/MeetingPage.tsx', /daSua=\{!chiDoc && /],
      ['worklist/MgmtTasksPage.tsx', /daSua: title !== task\.title/],
      ['duyet/TheYeuCau.tsx', /const coChu = [\s\S]*?oPhan\?\.chu\.trim\(\)[\s\S]*useBaoDangSua\(coChu\)/],
      ['students/KetLuanKhoa.tsx', /daSua: nn !== /],
      ['yThuc/KhaiBacPanel.tsx', /const doiSauLuu = bac !== goc\.bac[\s\S]*daSua: doiSauLuu/],
      ['yThuc/RecordViolationPanel.tsx', /const daSua = editing && violation\n[\s\S]*chan=\{\{[\s\S]*daSua, huyPhai/],
    ];
    const thieu = can.filter(([f, re]) => !re.test(doc(W + f).replace(/\r\n/g, '\n'))).map(([f]) => f);
    assert(thieu.length === 0, `chưa báo đang sửa: ${thieu.join(', ')}`);
  });

  check('6c ② lỗi tải có ErrorState / dòng "Không tải được" + Thử lại (không như rỗng, không "Đang tải…" mãi)', () => {
    const can: [string, RegExp][] = [
      ['students/StudentPlanPanel.tsx', /cycle\.error \? <ErrorState[^]*sugg\.error \? <ErrorState/],
      ['students/HangLichMt.tsx', /if \(ct\.error\) return <ErrorState/],
      ['students/DauHoSo.tsx', /<LoiTaiNho /],
      ['platform/HopChuong.tsx', /tb\.error \? trong\([^\n]*Chưa tải được[^\n]*onClick=\{tb\.reload\}>\{t\('Thử lại'\)\}/],
      ['worklist/SignalList.tsx', /if \(error\) return <Card[^\n]*<ErrorState/],
      ['yThuc/XacNhanXuLyPanel.tsx', /<ErrorState message=\{loiTai\.message\}/],
      ['yThuc/KhaiBacPanel.tsx', /<ErrorState message=\{loiTai\.message\}/],
      ['yThuc/ChiTietViPham.tsx', /if \(loiTai\) return <ErrorState/],
    ];
    const thieu = can.filter(([f, re]) => !re.test(doc(W + f).replace(/\r\n/g, '\n'))).map(([f]) => f);
    assert(thieu.length === 0, `lỗi tải còn hiện như rỗng: ${thieu.join(', ')}`);
    assert(/export function LoiTaiNho\(/.test(doc('web/src/ui/ui.tsx')), 'thiếu dòng lỗi tải gọn LoiTaiNho');
  });

  check('6c ② Tài khoản / Chương trình: chỉ nói "chỉ dành cho Quản trị" khi máy chủ trả 403; lỗi mạng → ErrorState + Thử lại', () => {
    for (const f of ['platform/AccountsAdmin.tsx', 'platform/CatalogAdmin.tsx']) {
      const s = doc(W + f);
      assert(/\.status !== 403/.test(s) && /<ErrorState /.test(s), `${f}: lỗi mạng vẫn báo thiếu quyền`);
    }
  });

  check('6c ③ không panel chồng panel: Gia hạn = hộp nhỏ; Sửa công việc = view kế (‹ về việc, ✕ đóng cả panel)', () => {
    const gh = doc(W + 'students/HopGiaHan.tsx');
    assert(!/<KhungPanel/.test(gh) && /<Modal open onClose=\{dong\}/.test(gh), 'Gia hạn vẫn là KhungPanel đè');
    const mg = doc(W + 'worklist/MgmtTasksPage.tsx');
    assert(/if \(data && editing\) return <SuaViec /.test(mg), 'Sửa việc chưa thay view');
    assert(/tieuDe=\{t\('Sửa công việc'\)\} hocVien=\{task\.title\} rong="rong" quayLai=\{\{ nhan: task\.title, onClick: huySua \}\} onDong=\{\(\) => \{ void anhNote\.huyMoi\(\); dongCa\(\); \}\}/.test(mg), 'Sửa việc còn longTrong / thiếu ‹');
  });

  check('6c ⑥ Nhập hộ gọn (#641 XM-2): không cột Kết quả, không nút "Cả lớp"; "·" không đứng đầu dòng 2 đầu panel (XM-3)', () => {
    const pv = doc(W + 'congViec/PanelViec.tsx');
    assert(/nutCaLop=\{!chiEmViec\} anKetQua=\{chiEmViec\}/.test(pv), 'PanelNhapDiem chưa gọn khi chiEmViec');
    assert(/kq: !anKetQua/.test(doc(W + 'cham/LuoiFT.tsx')), 'LuoiFT chưa ẩn được cột Kết quả');
    const kp = doc('web/src/ui/KhungPanel.tsx');
    assert(/overflow-x-clip[^\n]*\n\s*<p className="m-0 -ml-5 flex flex-wrap/.test(kp.replace(/\r\n/g, '\n')) && /w-5 flex-none text-center/.test(kp), 'dòng 2 đầu panel vẫn có thể "·" đầu dòng');
  });

  check('6c ⑥ gỡ GET /tong-quan/ql/tre + oTreCham (web không còn gọi); gvTre: luotChu lấy từ mã lượt, không cắt chuỗi contextLabel', () => {
    assert(!doc('server/src/routes/index.ts').includes("'/tong-quan/ql/tre'"), 'route cũ còn');
    assert(!/export function oTreCham/.test(doc('server/src/worklist/tongQuanQl.ts')), 'oTreCham còn');
    const g = doc('server/src/worklist/gvTre.ts');
    assert(!/contextLabel[^\n]*\.replace\(/.test(g) && /luotChu: chuLuot\(it\.classId \?\? null, it\.luot\)/.test(g) && /luotChu: nhanLuotLop\(a\.class_id \?\? null, m\)/.test(g) && /const nhanLuotLop[^\n]*\?\? nhanMaLuot\(m\)/.test(g), 'luotChu chưa theo mã lượt ở cả hai vai');
  });

  check('6c ⑥ (#644 XM-4): view Case mở từ việc không lặp ô ghi nhanh / Xác nhận PA / Kết quả của chính PA đó', () => {
    assert(/viecBanDau=\{\{ loai: 'case' \}\} paViec=\{p\.it\.paId \?\? null\}/.test(doc(W + 'congViec/PanelViec.tsx')), 'PanelViec chưa truyền paViec');
    const nc = doc(W + 'students/NganCase.tsx');
    /* CASE-PA-UI (v16): việc đang mở = thẻ PA đó mở sẵn + viền nhấn (`dich`), không lặp nút ở chân. */
    assert(/paId \?\? paViec/.test(nc) && !/nutChinh/.test(nc), 'NganCase chưa đưa PA của việc thành thẻ đích');
    const cp = doc(W + 'cases/CasePanel.tsx');
    /* v16: không còn view việc dưới panel → thẻ PA của việc CHÍNH LÀ chỗ làm (nút trạng thái / form trong thẻ), không có bản thứ hai để lặp. */
    assert(/dich=\{dichPa === iv\.id\}/.test(cp) && /const formHien: FormThe \| null = form && [^\n]* \? form : mo && xacNhanDuoc \? 'xac-nhan' : null/.test(cp), 'thẻ PA của việc không là thẻ đích / không mở sẵn form');
  });

  const { conn } = t as any;
  if (!conn) return;   // chạy riêng phép kiểm đọc nguồn (không DB)
  const { gvTre } = await import('../worklist/gvTre.ts');
  const { treCham } = await import('../worklist/tongQuanQl.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const d: any = await import('../../../shared/domain/index.ts');
  check('6c ⑥ gvTre (Admin + QL): mọi dòng có lượt → luotChu = nhanMaLuot(docMaLuot(luot))', () => {
    const id = (sql: string) => (conn.prepare(sql).get() as any)?.id as number | undefined;
    const ads = (conn.prepare(`SELECT DISTINCT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'office_admin'`).all() as any[]).map((r) => r.id as number);
    const ql = id(`SELECT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'branch_manager' ORDER BY ur.user_id LIMIT 1`);
    let n = 0;
    const kiem = (r: any) => { for (const g of r.nhom) for (const x of g.dong) if (x.luot) { n++; assert(x.luotChu === d.nhanMaLuot(d.docMaLuot(x.luot)), `${x.luot}: "${x.luotChu}"`); } };
    for (const ad of ads) kiem(gvTre(loadPrincipal(ad), {}));
    if (ql) {
      const p = loadPrincipal(ql);
      for (const ct of ['ft', 'thuong'] as const) for (const g of treCham(p, null, ct).dong) kiem(gvTre(p, { ct, gv: g.khoa }));
    }
    assert(n > 0 || !ads.length, 'seed không có dòng GV trễ nào để kiểm');
  });

  /* ---------------------------------------------------------------- 6c-2 ④ Bỏ: mã chết theo bảng kê mục 3 (0 nơi gọi) */
  check('6c-2 ④ Bỏ: ô số SoLieu, NutMoDanhSach, BangGiaoVienChiNhanh, tham số kqMacDinh / trongPanel của BangMock', () => {
    assert(!/export function SoLieu\(/.test(doc('web/src/ui/SoLieu.tsx')), 'ô số SoLieu còn');
    assert(!/NutMoDanhSach/.test(doc(W + 'phanTich/dungChung.tsx')), 'NutMoDanhSach còn');
    assert(!fs.existsSync(path.join(ROOT, W + 'giaoVien/BangGiaoVienChiNhanh.tsx')), 'BangGiaoVienChiNhanh còn');
    /* THI-THAT (05/11): tab Thi thật bỏ hẳn phần Mock — `BangMock` không còn (Excel Mock ở ⋯ Test + SOS, `xuatMock.ts`). */
    assert(!/function BangMock/.test(doc(W + 'phanTich/KetQuaThi.tsx')), 'BangMock còn');
  });

  /* ---------------------------------------------------------------- 6c-2 lỗi 9 (PTA 28/10): hộp xác nhận ngắn = hộp nhỏ, không KhungPanel đè */
  check('6c-2 ③ Xoá PA · Kết thúc PA · Xoá Case · Xoá vi phạm · Thu hồi / Rút xử lý = ConfirmDialog; ô lý do đang gõ → hỏi một lần', () => {
    /* N37 (PTA 05/11): Xoá PA không còn hộp hỏi (Hoàn tác + Thùng rác) — MenuXoaPa chỉ còn hộp Kết thúc PA; Xoá Case hỏi khi còn PA (`useXoaCase`). */
    /* CASE-PA-UI (v16 f3 · j3): Xoá Case hỏi MỘT lần NGAY TẠI CHỖ (`.hoi-xoa`), Kết thúc PA sớm = lý do trong thẻ — không hộp đè; MenuXoaPa gỡ. */
    /* DUONG-LUI-2 (B1-10): Xoá vi phạm không còn hộp hỏi (Hoàn tác + Thùng rác) — chỉ còn hộp Thu hồi / Rút xử lý. */
    assert(!/<ConfirmDialog /.test(doc(W + 'yThuc/DeleteViolationConfirm.tsx')), 'Xoá vi phạm không còn hộp hỏi');
    const can: [string, number][] = [['yThuc/XuLyDaXong.tsx', 1]];
    for (const [f, n] of can) {
      const s = doc(W + f);
      assert((s.match(/<ConfirmDialog /g) ?? []).length === n && !/<KhungPanel[^>]*longTrong/.test(s), `${f}: còn panel đè / thiếu hộp nhỏ`);
    }
    assert(/useBaoDangSua\(!!lyDo\.trim\(\)\)/.test(doc(W + 'cases/CasePanel.tsx')) && /daSua=\{!rutDuoc && !!lyDo\.trim\(\)\}/.test(doc(W + 'yThuc/XuLyDaXong.tsx')), 'ô lý do chưa giữ chữ');
    /* PTA 28/10: dòng PA gọn (`DongPaGon`) phải có "Kết thúc PA" — PA quy chế đang chạy chỉ vẽ dạng gọn. */
    const cp = doc(W + 'cases/CasePanel.tsx');
    assert(/nut\.ketThuc && <button[^\n]*'ket-thuc-mt' : 'ket-thuc'\)/.test(cp) && (cp.match(/coTheKetThucPa: vw\.coTheKetThucPa/g) ?? []).length === 1,
      'dòng PA gọn thiếu Kết thúc PA');
    /* N273 c18: dòng HV vắng không còn "Kết thúc PA" (giữ Xếp bù) · PR-55 lỗi 1: Thêm PA xong báo Case đổi · lỗi 2: id ô lỗi theo PA. */
    const cnt = doc(W + 'cases/CapNhatTuan.tsx');
    assert(!/setKetThucVang/.test(cnt) && /Xếp bù tuần sau/.test(cnt) && /useLoiForm\(`pa\$\{pa\.id\}`\)/.test(cnt), 'CapNhatTuan: HV vắng / id ô lỗi');
    assert(/onChanged\?\.\(x\?\.paId \?\? -1\)/.test(cp), 'Thêm PA không báo Case đổi');
    assert(/o-\$\{tienTo\}-/.test(doc(W.replace('modules/', '') + 'ui/loiForm.tsx')), 'loiForm thiếu tiền tố id');
    const dr = doc('web/src/ui/Drawer.tsx');
    assert(/const dong = busy \? \(\) => \{\} : daSua \? \(\) => setHoi\(true\) : onClose;/.test(dr) && /export function HopBoChu\(/.test(dr), 'ConfirmDialog chưa hỏi khi còn chữ');
  });

  /* ---------------------------------------------------------------- 6c-2 (PTA 28/10): một danh sách một kiểu mở — link "Hồ sơ" cùng chỗ mọi dòng (BO-MUI-TEN: không còn ↗) */
  check('6c-2 panel số: mọi kiểu dòng (Case nhóm, chỉ đọc, làm được) có link "Hồ sơ" cuối dòng; dòng chỉ đọc thân không bấm; không dòng nào cả dòng là link', () => {
    const s = doc('web/src/ui/SoLieu.tsx').replace(/\r\n/g, '\n');
    assert((s.match(/\{nutHoSo\(r\)\}/g) ?? []).length === 2 && /to=\{r\.href\}[^>]*title=\{t\('Mở hồ sơ/.test(s), 'thiếu link hồ sơ ở một kiểu dòng (Case: tên HV là link — mockup ⑬)');
    assert(!/<Link to=\{r\.href\} className="min-w-0 flex-1/.test(s) && !/t\('Xem hồ sơ'\)/.test(s), 'còn dòng mà cả tên là link / "Xem hồ sơ" lặp trong phần mở rộng');
    const chiDoc = s.slice(s.indexOf('if (!v?.lam && !r.xong) {'), s.indexOf('const nen = moRong'));
    assert(!/<button/.test(chiDoc), 'dòng chỉ đọc còn thân bấm được');
  });

  /* ---------------------------------------------------------------- 6c-2 ⑤ (#632 XM-1): dòng danh sách Case có điểm lượt mở Case */
  const { rowsFor } = await import('../worklist/metrics.ts');
  check('6c-2 ⑤ rowsFor(case): diem = mốc mở / lặp Case gần nhất có band (điểm, kỳ vọng, MT n); Case không mốc điểm → null; một câu cho cả lô', () => {
    const ids = (conn.prepare(`SELECT id FROM sos_cases ORDER BY id LIMIT 60`).all() as any[]).map((r) => r.id as number);
    const moc = new Map<number, any>();
    for (const m of conn.prepare(`SELECT case_id, attempt_no, band, expectation FROM case_milestones WHERE kind IN ('opened', 'repeat') AND band IS NOT NULL ORDER BY occurred_on, id`).all() as any[]) moc.set(m.case_id, m);
    let co = 0, khong = 0;
    for (const r of rowsFor('case', ids) as any[]) {
      const m = moc.get(r.id);
      if (!m) { khong++; assert(r.diemCase == null, `Case ${r.id} không mốc điểm mà có diem`); continue; }
      co++;
      assert(r.diemCase && r.diemCase.so === Number(m.band) && r.diemCase.kyVong === (m.expectation == null ? null : Number(m.expectation)) && (!m.attempt_no || !!r.diemCase.luot),
        `Case ${r.id}: ${JSON.stringify(r.diemCase)} ≠ mốc ${JSON.stringify(m)}`);
    }
    assert(co > 0, 'seed không có Case nào có mốc điểm');
    assert(/FROM case_milestones m LEFT JOIN assessment_attempts a ON a\.id = m\.attempt_id\s+WHERE m\.case_id IN \(\$\{ph\}\)/.test(doc('server/src/worklist/metrics.ts')), 'điểm phải đọc theo lô (IN), không mỗi dòng một câu');
  });
}
