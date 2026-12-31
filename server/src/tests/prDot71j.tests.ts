/**
 * PHÉP KIỂM ĐỢT 71j (nhóm 14 của lượt rà K1–K10): trang Công việc. Số bước SOS (K9-L10) kiểm ở `prDot42a1` (cùng bộ dựng tuyến).
 * Tên trong ca là tên giả.
 */
import { readFileSync } from 'node:fs';
import { chuCua, napDanhSach, napVe } from './prDot25d.tests.ts';

export async function runPrDot71jTests(t: { check: any; assert: any; TODAY: string; addDays: (d: string, n: number) => string }) {
  const { check, assert, TODAY, addDays } = t;
  console.log('\nĐợt 71j · Trang Công việc');
  const nhu = (a: unknown, b: unknown, cho: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${cho}: được ${JSON.stringify(a)}, mong ${JSON.stringify(b)}`);
  const ma = (tep: string) => readFileSync(`web/src/modules/congViec/${tep}`, 'utf8').replace(/\r\n/g, '\n');
  const hv = await napVe('HvCuaToi'), td = await napVe('TabTheoDoi', 'congViec', 'DongGop'), ds = await napDanhSach();

  check('D71j-1 · HV của tôi: ngày thi hiện khi còn 0 đến 21 ngày, qua tháng, qua năm; đã qua hoặc còn xa thì không', () => {
    const co = (ngay: string, homNay: string) => hv.thiSapToi({ ngay }, homNay);
    nhu([co('2027-01-02', '2026-12-30'), co('2027-01-20', '2026-12-30'), co('2026-12-30', '2026-12-30')], ['2027-01-02', '2027-01-20', '2026-12-30'], 'trong 21 ngày');
    nhu([co('2027-01-21', '2026-12-30'), co('2026-12-29', '2026-12-30'), hv.thiSapToi({ tuan: '2027-01-04' }, '2026-12-30'), hv.thiSapToi({ thang: '2027-01' }, '2026-12-30'), hv.thiSapToi(undefined, '2026-12-30')], [null, null, null, null, null], 'ngoài khoảng, chưa chốt ngày');
  });

  const em = (id: number, ten: string, lop: string[], o: any = {}): any => ({ id, ten, status: 'active', lop: lop.map((x, i) => ({ id: id * 10 + i, ma: x })), ...o });
  check('D71j-2 · HV của tôi: gõ không dấu ra như gõ có dấu; gõ mã lớp ra HV của lớp, kể cả lớp thứ hai', () => {
    const e = [em(1, 'Nguyễn Thử Một', ['MB FOU 98']), em(2, 'Đỗ Thử Hai', ['MB BE 97', 'MB FT 996'])];
    const ra = (q: string) => e.filter((x) => hv.khopHv(x, q)).map((x) => x.id);
    nhu([ra('nguyen'), ra('Nguyễn'), ra(' NGUYEN '), ra('do thu'), ra('fou 98'), ra('ft 996'), ra('khong co')], [[1], [1], [1], [2], [1], [2], []], 'tìm');
  });
  check('D71j-3 · HV của tôi vẽ ra: HV thi trong 21 ngày có chip ngày thi; HV đang SOS vẫn chỉ chip SOS (chờ chủ SP)', () => {
    const ngay = addDays(TODAY, 20);
    const chu = chuCua(hv.ve({ em: [em(1, 'Nguyễn Thử Một', ['MB FOU 98'], { thi: { ngay } }), em(2, 'Đỗ Thử Hai', ['MB FOU 98'], { thi: { ngay }, sos: 3 })], viec: [], onMo() {}, dangTai: false, loi: null }));
    nhu((chu.match(/Thi \d\d\/\d\d\/\d\d/g) ?? []).length, 1, chu);
  });

  const cham = (o: any = {}): any => ({ key: 'score:1', group: 'score', urgency: 'today', due: TODAY, studentId: null, studentName: 'Lớp MB FT 996', classId: 1, classCode: 'MB FT 996', ownerId: 7, owner: 'Người giữ', mine: false, khung: 'ft', contextLabel: 'W2 DEC',
    count: 3, soBai: 5, emIds: [1, 2, 3], tenHv: ['A Thử', 'B Thử', 'C Thử'], kns: ['listening', 'reading'], href: '/', actionLabel: 'Nhập điểm', tieuDe: 'Nhập điểm L R', reason: '', ...o });
  const veDs = (items: any[]) => chuCua(ds({ muc: [{ key: 'han-hom-nay', label: 'Hôm nay', items }], dem: new Map([['han-hom-nay', { n: 1, quaHan: 0, ganHan: 1 }]]), soHien: 50, onOpen() {}, chon: null, xong: new Set(), moTrang: () => false, moCaDong: () => false, theoDoi: () => false }));
  check('D71j-4 · Chấm Test luôn đếm "n bài" (khung v75), kể cả việc hai kỹ năng; một HV thì ghi tên', () => {
    const hai = veDs([cham()]), mot = veDs([cham({ kns: ['listening'], soBai: 3 })]);
    assert(/\b5 bài\b/.test(hai) && !/3 HV/.test(hai), `hai kỹ năng: ${hai}`);
    assert(/\b3 bài\b/.test(mot), `một kỹ năng: ${mot}`);
    const le = veDs([cham({ studentId: 1, studentName: 'Trần Thử Mẫu', emIds: undefined, tenHv: undefined, count: 1, soBai: 2 })]);
    assert(/Thử Mẫu/.test(le) && !/bài/.test(le), `một HV: ${le}`);
  });

  const theo = (o: any = {}): any => ({ loai: 'tuyen', refId: 0, tieuDe: 'Vi phạm · WL 1', studentId: 1, studentName: 'Trần Thử Mẫu', classCode: 'MB FT 996', phuTrach: null, han: TODAY, quaHan: false, trangThai: 'mo', nhanTrangThai: 'Đang ở Xử lý vi phạm · Người Giữ', xongLuc: null, cn: 1,
    tuyen: { loai: 'vi_pham', khoa: '1', tieuDe: '', nhan: '', viec: [], chuoi: [], bac: { ten: 'WL 1' } }, ...o });
  check('D71j-5 · Đang theo dõi: dòng gộp dùng ô mũi tên của danh sách việc; một HV có hai việc thì ghi tên HV, nhiều HV ghi "n HV"', () => {
    const ve = (d: any[], o: any = {}) => td.ve({ ds: d, bung: false, onBam() {}, theoLop: true, ...o }) as string;
    const mot = ve([theo(), theo()]), hai = ve([theo(), theo({ studentId: 2, studentName: 'Lê Thử Khác' })]);
    assert(mot.includes('mui-mo nho') && !mot.includes('M3 4.5L6 7.5 9 4.5') && ve([theo(), theo()], { bung: true }).includes('data-mo="true"'), `mũi tên: ${mot}`);
    assert(/Thử Mẫu/.test(chuCua(mot)) && !/1 HV/.test(chuCua(mot)), `một HV: ${chuCua(mot)}`);
    assert(/2 HV/.test(chuCua(hai)) && /2 HV/.test(chuCua(ve([theo(), theo({ studentId: 2, studentName: 'Lê Thử Khác' })], { theoLop: false }))), `hai HV: ${chuCua(hai)}`);
    assert(/2 việc/.test(chuCua(ve([theo({ studentId: null, studentName: null }), theo({ studentId: null, studentName: null })]))), 'việc không HV vẫn "n việc"');
  });

  const trang = ma('HoTroHocVienTab.tsx');
  check('D71j-6 · Ô tìm: hết 300 ms thì ghi vào địa chỉ mới nhất, không phải địa chỉ lúc gõ; không gọi máy chủ khi gõ', () => {
    const hen = trang.slice(trang.indexOf("if (go.trim() === q.trim())"), trang.indexOf('}, [go]);'));
    assert(/paramsMoi\.current = params;/.test(trang) && hen.includes('new URLSearchParams(paramsMoi.current)') && !hen.includes('URLSearchParams(params)'), hen);
    assert(!/qs\.set\('q'/.test(trang) && /const url = `\/my-work\$\{/.test(trang), '/my-work không mang chữ tìm');
  });
  check('D71j-7 · Đang nạp phạm vi khác mà chưa có dòng nào để hiện: khung chờ, không "Không còn việc đang mở"', () => {
    const i = trang.indexOf("laViec && mucHien.length === 0 && tt !== 'da' && !dxDangTai && (");
    assert(i > 0 && /^[^\n]*\(cu \? <Card><Skeleton rows=\{8\} \/><\/Card> :/.test(trang.slice(i)), trang.slice(i, i + 260));
  });
  check('D71j-8 · Cột mục: lọc lớp hay tìm thì số Đang theo dõi theo đúng bộ lọc; bộ lọc đổi mà danh sách chưa đếm lại thì không số', () => {
    const f = /const soTheo = [^\n]*/.exec(trang)?.[0] ?? '';
    assert(f, 'thiếu soTheo');
    const so = (demTheo: any, dangTim: boolean, locTheo: string) => new Function('demTheo', 'cnLoc', 'branchId', 'dangTim', 'locTheo', `${f.replace(/\/\*.*?\*\/|\/\/.*$/g, '')}; return soTheo;`)(demTheo, null, 1, dangTim, locTheo);
    const d = { loc: 0, tat: 74, cn: 1, bo: 'a|5' };
    nhu([so(d, true, 'a|5'), so(d, true, 'a|6'), so(d, false, '|'), so({ ...d, cn: 2 }, false, '|'), so(null, false, '|')], [0, null, 74, null, null], 'số ở cột');
    assert(/\}, \[soLoc, soTat, cn, lopLoc, tim\]\);/.test(ma('TabTheoDoi.tsx')), 'đổi bộ lọc mà số không đổi vẫn báo lại');
  });
  check('D71j-9 · Người khác vừa đổi Phụ trách: tải lại danh sách, đóng hộp, báo đang là ai; việc mở ra đã giao người khác thì danh sách tải lại lúc đóng khung', () => {
    const o = ma('OPtGhiDe.tsx'), k = o.slice(o.indexOf('e.status === 409'), o.indexOf("setLoi(e?.message ?? t('Không lưu được'))"));
    assert(k.includes("invalidate('/my-work')") && k.includes('onDong()') && k.includes("t('Vừa đổi sang {ten}'"), `nhánh 409: ${k}`);
    const kg = ma('KhoiGiaoViec.tsx');
    assert(/if \(gGoc\.daGiaoCho\) baoDoi\?\.\(\{[^}]*daGiao: true \}\)/.test(kg) && /if \(v\.daGiao\) \{[^\n]*\.mine[^\n]*invalidate\('\/my-work'\)/.test(trang), 'việc đã giao đi: chỉ tải lại khi danh sách còn ghi của tôi');
    assert(/onXungDot=\{\(\) => \{ reload\(\); invalidate\('\/my-work'\); \}\}/.test(kg), 'hộp đổi người của việc giao tay');
    assert(/if \(!v\.daGiao\) k\.lam\(cua\)/.test(ma('CaseKhacViec.tsx')), 'khung Case khác không coi là đã làm');
    const en = readFileSync('shared/i18n/en/dot71j.ts', 'utf8');
    for (const x of ['Vừa đổi sang {ten}', 'Người khác vừa đổi người phụ trách']) assert(en.includes(x), `bản Anh: ${x}`);
  });
}
