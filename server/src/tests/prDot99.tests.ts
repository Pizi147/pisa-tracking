/**
 * ĐỢT 99 (N641, chủ SP 02/01/2027): tầng Lịch sử ở tab Ý thức - Vi phạm của hồ sơ lớp chia theo từng HV. Vẽ `ClassYThucCard` thật trong DOM giả.
 * Kế hoạch: `docs/superpowers/specs/2027-01-02-dot-99/ke-hoach.md`. Tên trong ca là tên giả.
 */
import { moDomGia } from './domGia.ts';

const NGUON = `import { useEffect } from 'react'; import { useSearchParams } from 'react-router-dom'; import { ClassYThucCard } from './modules/yThuc/ClassYThucCard.tsx';
  export const Tab = ({ hv }) => { const [p, dat] = useSearchParams(); useEffect(() => { if (hv) dat({ hv: String(hv) }); }, []); return !hv || p.get('hv') ? <ClassYThucCard classId={3} phan="vi-pham" thuong /> : null; };`;
const TEN: Record<number, string> = { 1: 'An Một', 2: 'Bình Hai', 3: 'Chi Ba', 4: 'Dũng Bốn' };
let so = 0;
const vp = (sid: number, ngay: string, o: any = {}): any => ({ loai: 'vi-pham', id: ++so, studentId: sid, ten: TEN[sid], ngay, nhom: 'BTVN', category: 'homework', categories: ['homework'], mon: null, viPham: `Lỗi ${so}`, trangThai: 'da_ghi_nhan',
  nhanTrangThai: '', han: null, nguoiGhi: 'Cô Ghi', nguoiGhiId: 8, xemBoi: null, xemLuc: null, trongChuoi: true, moTa: '', ...o });
const day = (sid: number, n: number, tu: number, o: any = {}) => Array.from({ length: n }, (_, i) => vp(sid, `2026-${String(tu - Math.floor(i / 28)).padStart(2, '0')}-${String(28 - (i % 28)).padStart(2, '0')}`, o));
const bang = (dong: any[], o: any = {}) => ({
  classId: 3, classCode: 'MB FT 01', homNay: '2026-12-30', canManage: false, canRecord: false, coTheDuyet: false, coTheBao: false, coTheHoi: false, gvcn: 'Cô Chủ nhiệm', laGvcn: false, chuoiTuyen: [], tinhHinh: [], sosMo: [],
  nhom: { bat_buoc: [], cho_duyet: [], moi: [], da_xu_ly: [] }, choBaoPh: [], choThuHoi: [], catLs: false,
  dongThoiGian: [...dong].sort((a, b) => b.ngay.localeCompare(a.ngay)),
  emLop: [1, 2, 3, 4].map((id) => ({ studentId: id, ten: TEN[id], bac: id === 1 ? 2 : 0, bacNhan: id === 1 ? 'Report 2' : null, bacKe: 'Report 1', tvv: null, soLs: dong.filter((x) => x.studentId === id).length })), ...o,
});

export async function runPrDot99Tests({ checkAsync, assert }: any) {
  console.log('\nĐợt 99 · Lịch sử vi phạm của lớp theo từng HV');
  const nhu = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} (mong ${JSON.stringify(b)})`);
  const mo = async (b: any, { hv, khongMo = [], rieng = {}, toi }: { hv?: number; khongMo?: number[]; rieng?: Record<number, any[]>; toi?: number } = {}) => {
    const goi: string[] = [], cuon: string[] = [];
    const g = await moDomGia(NGUON, { toi, api: (_m, url) => {
      goi.push(url);
      const em = /^\/students\/(\d+)\/y-thuc/.exec(url)?.[1];
      if (em) return rieng[Number(em)] ? { dongThoiGian: rieng[Number(em)] } : { ma: 404, than: { error: 'không có' } };
      return url.startsWith('/classes/3/y-thuc') ? b : url.includes('/roster') ? b.emLop.map((e: any) => ({ id: e.studentId, fullName: e.ten, ...(khongMo.includes(e.studentId) ? { xemHoSo: false } : {}) })) : { dong: [], cuaToi: [], dongToi: [], theoEm: {} };
    } });
    const lop = Object.getPrototypeOf(g.doc.body), cu = lop.scrollIntoView; lop.scrollIntoView = function () { cuon.push(this.id); };
    try { await g.ve('Tab', { hv }); await g.yen(20); } finally { lop.scrollIntoView = cu; }
    const tang = () => g.go1('section[aria-label="Lịch sử"]');
    const dong = (x: any) => x.querySelectorAll('.vp4-ls').filter((y: any) => !y.hasAttribute('aria-hidden'));
    /** [tên, số ở đầu nhóm, số dòng, nút]. */
    const nhom = () => tang().querySelectorAll('.vp4-nhom').map((x: any) => [x.getAttribute('aria-label'), Number(x.querySelector('.so-dem')?.textContent ?? 0), dong(x).length, x.querySelector('.xem-them')?.textContent ?? null]);
    const soTang = () => Number(tang().querySelector('.vp4-tang-dau .so-dem')?.textContent ?? 0);
    return { ...g, goi, cuon, tang, dong, nhom, soTang, bamO: async (i: number) => { await g.phat(tang().querySelectorAll('.vp4-nhom')[i].querySelector('.xem-them'), 'click'); await g.yen(20); } };
  };

  await checkAsync('99-1 · mỗi HV một nhóm mở sẵn, HV có mục gần nhất trước, mỗi nhóm 3 mục mới nhất rồi "Xem thêm", bấm lại thì thu gọn; tên cột một lần, không cột Học viên', async () => {
    const ds = [...day(1, 1, 10), ...day(2, 20, 12), ...day(3, 4, 11), ...day(4, 3, 9)], g = await mo(bang(ds));
    nhu(g.nhom(), [['Bình Hai', 20, 3, 'Xem thêm 17'], ['Chi Ba', 4, 3, 'Xem thêm 1'], ['An Một', 1, 1, null], ['Dũng Bốn', 3, 3, null]], 'nhóm');
    nhu(g.soTang(), 28, 'số ở đầu tầng');
    const dau = g.tang().querySelectorAll('.vp4-dauc');
    nhu([dau.length, dau[0].children.map((x: any) => x.textContent)], [1, ['Ngày', 'Vi phạm', 'Người ghi', 'Kết quả']], 'hàng tên cột');
    nhu([1, 2].map((i) => g.go1(`[id="yt-ls-${i}"]`).querySelectorAll('.vp4-nhom-dau button').length), [1, 0], 'chip bậc nay chỉ ở HV có bậc');
    const ten = () => g.dong(g.go1('[id="yt-ls-2"]')).map((x: any) => x.querySelector('.vp4-ten').textContent.replace('BTVN · ', ''));
    const cua2 = ds.filter((x) => x.studentId === 2).map((x) => x.viPham);
    nhu(ten(), cua2.slice(0, 3), 'ba mục mới nhất của chính HV');
    await g.bamO(0); nhu([ten(), g.nhom()[0][3]], [cua2, 'Thu gọn'], 'xem thêm');
    await g.bamO(0); nhu(g.nhom()[0], ['Bình Hai', 20, 3, 'Xem thêm 17'], 'thu gọn');
    assert(!g.goi.some((u) => u.startsWith('/students/')), `lớp đủ dòng thì không đọc thêm: ${g.goi}`);
    await g.het();
  });

  await checkAsync('99-2 · lọc nhóm, tìm HV, Tôi ghi: nhóm không còn mục khớp thì ẩn, số ở tầng và ở HV bằng số dòng khớp', async () => {
    const KL = { nhom: 'Kỷ luật lớp học', category: 'classroom', categories: ['classroom', 'homework'] };
    const ds = [...day(1, 2, 10), ...day(1, 1, 8, { nhom: 'Chuyên cần', category: 'attendance', categories: ['attendance'] }), ...day(2, 5, 12, { nguoiGhiId: 7 }), ...day(2, 4, 9, KL), ...day(3, 4, 11)];
    const g = await mo(bang(ds, { canRecord: true }));
    const chon = g.go1('select[aria-label="Nhóm vi phạm"]'), tim = g.go1('input[aria-label="Tìm HV"]');
    await g.go(chon, 'classroom'); nhu([g.nhom(), g.soTang()], [[['Bình Hai', 4, 3, 'Xem thêm 1']], 4], 'lọc theo một trong các nhóm của vi phạm');
    await g.go(chon, 'attendance'); nhu([g.nhom(), g.soTang()], [[['An Một', 1, 1, null]], 1], 'lọc Chuyên cần');
    await g.go(chon, 'conduct'); nhu([g.nhom(), g.tang().textContent.includes('Không có vi phạm thuộc nhóm này')], [[], true], 'không khớp: ô lọc vẫn còn');
    await g.go(chon, ''); await g.go(tim, 'chi'); nhu([g.nhom(), g.soTang()], [[['Chi Ba', 4, 3, 'Xem thêm 1']], 4], 'tìm HV');
    await g.go(tim, ''); await g.bam(/^\|Tôi ghi/); nhu([g.nhom(), g.soTang()], [[['Bình Hai', 5, 3, 'Xem thêm 2']], 5], 'Tôi ghi');
    await g.het();
  });

  await checkAsync('99-3 · chỉ một nhóm có nút thì mọi dòng và hàng tên cột vẫn chừa cùng cột nút; không ai có nút thì không chừa; GV dạy bổ trợ thấy tên là chữ thường', async () => {
    const ds = [...day(1, 2, 10, { nguoiGhiId: 7 }), ...day(2, 2, 12, { chiNhac: true })];
    for (const [canManage, mong] of [[true, [5]], [false, [0]]] as const) {
      const g = await mo(bang(ds, { canManage }), { khongMo: [2] }), moi = g.tang().querySelectorAll('.vp4-ls');
      nhu([...new Set(moi.map((x: any) => (x.hasAttribute('data-nut') ? x.children.length : 0)))], mong, `canManage ${canManage}`);
      nhu([1, 2].map((i) => !!g.go1(`[id="yt-ls-${i}"]`).querySelector('a')), [true, false], 'tên HV');
      await g.het();
    }
  });

  await checkAsync('99-4 · lớp bị cắt 150 dòng: HV thiếu dòng có số đủ, bấm "Xem thêm" mới đọc và chỉ đọc HV đó; HV bị cắt hết dòng vẫn có nhóm; không còn "Xem đủ theo từng HV"', async () => {
    const c1 = day(1, 5, 12), c2 = day(2, 6, 11), c3 = day(3, 4, 3), dong = [...c1, ...c2.slice(0, 2)], rieng = { 2: c2, 3: c3 };
    const emLop = bang(dong).emLop.map((e: any) => ({ ...e, soLs: [5, 6, 4, 0][e.studentId - 1] }));
    const g = await mo(bang(dong, { catLs: true, emLop }), { rieng }), hs = () => g.goi.filter((u) => u.startsWith('/students/')).map((u) => u.split('/')[2]);
    nhu([g.nhom(), g.soTang(), hs()], [[['An Một', 5, 3, 'Xem thêm 2'], ['Bình Hai', 6, 2, 'Xem thêm 4'], ['Chi Ba', 4, 0, 'Xem thêm 4']], 15, []], 'lúc mở');
    assert(!g.chu().includes('Xem đủ theo từng HV'), 'nút cũ');
    await g.bamO(2); nhu([g.nhom()[2], g.soTang(), hs()], [['Chi Ba', 4, 4, 'Thu gọn'], 15, ['3']], 'HV bị cắt hết');
    await g.bamO(1); nhu([g.nhom()[1], g.soTang(), hs()], [['Bình Hai', 6, 6, 'Thu gọn'], 15, ['3', '2']], 'HV thiếu dòng');
    await g.bamO(1); await g.bamO(1); nhu([g.nhom()[1][2], hs().length], [6, 2], 'mở lại không đọc lần nữa');
    await g.het();
  });

  await checkAsync('99-5 · link từ việc, chuông `?hv=`: HV chỉ có lịch sử thì cuộn tới nhóm của HV đó; HV không có gì thì mở tầng Bậc', async () => {
    const ds = [...day(1, 2, 10), ...day(2, 2, 12)];
    const g = await mo(bang(ds), { hv: 1 }); nhu([g.cuon, !!g.go1('[id="yt-ls-1"]').hasAttribute('data-chon')], [['yt-ls-1'], true], 'có lịch sử'); await g.het();
    const k = await mo(bang(ds), { hv: 4 }); nhu(k.cuon, ['yt-bac-4'], 'không có gì'); await k.het();
  });

  await checkAsync('99-6 · kỹ năng ở Lịch sử là badge, mỗi kỹ năng một badge, không in lẫn vào dòng chữ', async () => {
    const g = await mo(bang([vp(1, '2026-12-20', { skills: ['writing1', 'reading'], khongXuLy: { lyDo: 'Đã trao đổi', luc: '2026-12-21', nguoi: 'Cô Ghi' } }), vp(2, '2026-12-19', { skills: [] })]));
    const o = (sid: number) => g.dong(g.go1(`[id="yt-ls-${sid}"]`))[0].querySelector('.vp4-cach'), badge = (sid: number) => o(sid).querySelectorAll('.vp4-mon').map((x: any) => x.textContent);
    nhu([badge(1), badge(2)], [['W1', 'R'], []], 'badge');
    nhu([o(1).querySelector('small').textContent, o(2).querySelectorAll('small').length], ['W1RLý do: Đã trao đổi', 0], 'dòng phụ');
    await g.het();
  });
}
