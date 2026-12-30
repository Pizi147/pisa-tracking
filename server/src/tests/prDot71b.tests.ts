/**
 * PHÉP KIỂM ĐỢT 71b (`docs/superpowers/specs/2026-12-30-dot-71-sua-loi-ra/ke-hoach.md` nhóm 6, 10): đóng khung không mất chữ, panel Case.
 * Không mở database: chạy component thật của web bằng React thật trên DOM giả (`domGia.ts`), bấm và gõ như người dùng. Tên trong ca là tên giả.
 */
import { moDomGia } from './domGia.ts';

const HOI = 'Bỏ chữ đang gõ?';
const dem = (s: string, x: string) => s.split(x).length - 1;

export async function runPrDot71bTests({ checkAsync, assert }: any) {
  console.log('\nĐợt 71b · đóng khung mất chữ, panel Case');

  /* ------------------------------------------------------------------ Nhóm 6 · gốc KhungPanel */
  const KHUNG = `
    import { useState } from 'react';
    import { KhungPanel, KhungTrongThe, KhungTrongCot, HienLaiPanel, boChuRoi, coPanelDangSua, useBaoDangSua } from './ui/KhungPanel.tsx';
    import { khoRoiNhap } from './ui/chanRoiNhap.tsx';
    export { boChuRoi, coPanelDangSua, khoRoiNhap };
    const Form = ({ bao, onDong, chiChon }) => { const [v, d] = useState(''); if (bao) useBaoDangSua(!!v, chiChon);
      return <KhungPanel tieuDe="Thêm PA" onDong={onDong} chan={{ v3: true, daSua: bao && chiChon ? false : !!v }}><input aria-label="nd" value={v} onChange={(e) => d(e.target.value)} /></KhungPanel>; };
    /* kieu 'the' = form trong thẻ của panel Case · 'cot' = Case trong cột, form trong thẻ của nó (ba tầng) · 'noi' = panel nổi mở đè */
    export const Ngoai = ({ kieu = 'the', dong, tuHoi, bao, chiChon, an }) => { const [mo, setMo] = useState(true); const [hien, setHien] = useState(!an);
      const form = mo && <KhungTrongThe.Provider value><Form bao={bao} chiChon={chiChon} onDong={() => setMo(false)} /></KhungTrongThe.Provider>;
      return <KhungPanel tieuDe="Case" onDong={dong} chan={{ tuHoi }}>{!mo && <i>form đã đóng</i>}{hien && <i>đang hiện</i>}
        {kieu === 'the' ? form : kieu === 'noi' ? mo && <KhungPanel tieuDe="Nổi" longTrong onDong={() => setMo(false)}><Form onDong={() => {}} /></KhungPanel>
          : <HienLaiPanel.Provider value={hien ? null : () => setHien(true)}><KhungTrongCot.Provider value><KhungPanel tieuDe="Case con" onDong={dong}>{form}</KhungPanel></KhungTrongCot.Provider></HienLaiPanel.Provider>}</KhungPanel>; };`;
  const moKhung = async (p: any = {}) => {
    const g = await moDomGia(KHUNG); let n = 0;
    const dong = p.dongQua ? () => g.m.boChuRoi(() => { n++; }, 'Bỏ chữ, đóng') : () => { n++; };
    await g.ve('Ngoai', { ...p, dong });
    return { ...g, soDong: () => n, o: () => g.go1('[aria-label="nd"]') };
  };

  await checkAsync('71b-6a · form lồng có chữ: ✕ của khung ngoài hỏi một lần; Ở lại thì chữ còn; Bỏ chữ thì đóng đúng một lần', async () => {
    for (const p of [{}, { kieu: 'cot' }]) {
      const g = await moKhung(p);
      await g.go(g.o(), 'abc'); await g.bam('Đóng');
      assert(g.soDong() === 0 && dem(g.chu(), HOI) === 1, `${JSON.stringify(p)}: ✕ đóng luôn, hoặc không đúng một hộp hỏi (đóng ${g.soDong()}, hộp ${dem(g.chu(), HOI)})`);
      await g.bam('Ở lại'); assert(g.o().value === 'abc' && !g.chu().includes(HOI), 'Ở lại mà mất chữ hoặc hộp còn');
      await g.bam('Đóng'); await g.bam('Bỏ chữ, đóng');
      assert(g.soDong() === 1 && !g.chu().includes(HOI), `bỏ chữ: đóng ${g.soDong()} lần, còn hộp ${dem(g.chu(), HOI)}`);
    }
  });

  await checkAsync('71b-6b · form lồng chưa gõ, hoặc đã tự đóng: ✕ khung ngoài đóng ngay, không hỏi', async () => {
    const g = await moKhung(); await g.bam('Đóng');
    assert(g.soDong() === 1 && !g.chu().includes(HOI), 'chưa gõ mà hỏi');
    const h = await moKhung(); await h.go(h.o(), 'x'); await h.go(h.o(), ''); await h.bam('Đóng');
    assert(h.soDong() === 1 && !h.chu().includes(HOI), 'xoá hết chữ rồi mà còn hỏi');
    const k = await moKhung(); await k.go(k.o(), 'x'); await k.phat(k.o(), 'keydown', { key: 'Escape' });
    assert(dem(k.chu(), HOI) === 1 && k.soDong() === 0, 'Esc trong form lồng không hỏi đúng một lần');
    await k.bam('Bỏ chữ, đóng'); assert(k.chu().includes('form đã đóng') && k.soDong() === 0, 'Esc bỏ chữ phải chỉ đóng form');
    await k.bam('Đóng'); assert(k.soDong() === 1 && !k.chu().includes(HOI), 'form đã đóng mà khung ngoài còn hỏi');
  });

  await checkAsync('71b-6c · đổi việc, rời trang: chỉ một nơi hỏi, bỏ chữ rồi thì không hỏi lần hai (form tự báo cũng vậy)', async () => {
    for (const p of [{}, { bao: true }, { kieu: 'cot' }, { kieu: 'cot', bao: true }]) {
      const g = await moKhung(p); await g.go(g.o(), 'abc'); let di = 0;
      /* Việc kế đi qua bộ hỏi lần nữa, như nơi gọi đóng rồi chuyển trang. */
      g.m.boChuRoi(() => { const giu = g.m.khoRoiNhap.giu({ pathname: '/a', search: '' }, { pathname: '/b', search: '' }, 'PUSH'); if (giu) return; g.m.boChuRoi(() => { di++; }); });
      await g.yen(); assert(dem(g.chu(), HOI) === 1 && di === 0, `${JSON.stringify(p)}: đổi việc hỏi ${dem(g.chu(), HOI)} hộp`);
      await g.bam('Bỏ chữ, sang việc khác');
      assert(di === 1 && !g.chu().includes(HOI), `${JSON.stringify(p)}: bỏ chữ rồi còn bị hỏi lần hai`);
    }
  });

  await checkAsync('71b-6d · khung tự hỏi (`tuHoi`, khung nhiều HV): hỏi một lần tại đúng thân đang giữ chữ, thân ẩn thì hiện lại', async () => {
    const g = await moKhung({ kieu: 'cot', tuHoi: true, dongQua: true, an: true });
    await g.go(g.o(), 'abc'); assert(!g.chu().includes('đang hiện'), 'dựng ca sai'); await g.bam('Đóng');
    assert(dem(g.chu(), HOI) === 1 && g.chu().includes('đang hiện'), `hỏi sai chỗ: ${g.chu().slice(-200)}`);
    await g.bam('Bỏ chữ, đóng'); assert(g.soDong() === 1 && !g.chu().includes(HOI), `đóng ${g.soDong()} lần, hộp ${dem(g.chu(), HOI)}`);
  });

  await checkAsync('71b-6e · form lồng chỉ có ô chọn: hộp "Bỏ thay đổi?"; panel nổi có ✕ riêng thì khung dưới không hỏi hộ', async () => {
    const g = await moKhung({ bao: true, chiChon: true }); await g.go(g.o(), 'a'); await g.bam('Đóng');
    assert(g.chu().includes('Bỏ thay đổi?') && !g.chu().includes(HOI), 'ô chọn mà hỏi như chữ gõ');
    const h = await moKhung({ kieu: 'noi' }); await h.go(h.o(), 'a');
    await h.phat(h.go1('[role="dialog"][aria-label="Case"]').querySelector('[aria-label="Đóng"]'), 'click'); assert(h.soDong() === 1 && !h.chu().includes(HOI), 'panel nổi mở đè: khung dưới không được hỏi hộ');
  });

  /* ------------------------------------------------------------------ Nhóm 6 · từng form khai "đã sửa" */
  await checkAsync('71b-6f · Đề xuất sửa thông tin: chưa gõ thì ✕ đóng ngay; gõ lý do thì hỏi', async () => {
    for (const go of [false, true]) {
      const g = await moDomGia(`export { DeXuatSuaPanel } from './modules/duyet/DeXuatSuaPanel.tsx';`); let n = 0;
      await g.ve('DeXuatSuaPanel', { studentId: 1, studentName: 'HV A', truongDau: 'target', sua: { id: 3, truong: 'target', moi: '6.5', lyDo: 'đã có' }, onClose: () => { n++; } });
      if (go) await g.go(g.go1('textarea'), 'đã có thêm');
      await g.bam('Đóng'); assert(n === (go ? 0 : 1) && dem(g.chu(), HOI) === (go ? 1 : 0), `gõ=${go}: đóng ${n}, hộp ${dem(g.chu(), HOI)}`);
    }
  });

  await checkAsync('71b-6g1 · Thêm PA trong panel Case (K7-L01): form thật vừa mở thì ✕ đóng ngay, đang ghi dở thì hỏi', async () => {
    for (const dung of [false, true]) {
      const g = await moDomGia(`import { KhungPanel, KhungTrongThe } from './ui/KhungPanel.tsx'; import { ThemPaPanel } from './modules/cases/ThaoTacCase.tsx';
        export const Them = ({ dong }) => <KhungPanel tieuDe="Case" onDong={dong}><KhungTrongThe.Provider value><ThemPaPanel caseId={1} studentId={2} onClose={() => {}} onSaved={() => {}} /></KhungTrongThe.Provider></KhungPanel>;`); let n = 0;
      await g.ve('Them', { dong: () => { n++; } }); if (dung) await g.go(g.go1('textarea[aria-label="Nội dung"]'), 'Học thêm phần nghe');
      await g.bam('Đóng', 0); assert(n === (dung ? 0 : 1) && dem(g.chu(), HOI) === (dung ? 1 : 0), `ghi dở=${dung}: đóng ${n}, hộp ${dem(g.chu(), HOI)}`);
    }
  });

  await checkAsync('71b-6g · Chốt Case điền sẵn: chưa sửa thì không "Huỷ thay đổi", ✕ đóng ngay; sửa hoặc mở lại sau Hoàn tác thì hỏi', async () => {
    const CHOT = `import { KhungPanel, KhungTrongThe } from './ui/KhungPanel.tsx'; import { HoanThanhCasePanel } from './modules/cases/ThaoTacCase.tsx';
      export const Chot = ({ dong, ...p }) => <KhungPanel tieuDe="Case" onDong={dong}><KhungTrongThe.Provider value><HoanThanhCasePanel caseId={1} category="reading" ratio={false} ketLuanSan="PA đã chạy đủ, HV đọc nhanh hơn" onClose={() => {}} onSaved={() => {}} {...p} /></KhungTrongThe.Provider></KhungPanel>;`;
    const mo = async (p: any = {}) => { const g = await moDomGia(CHOT); let n = 0; await g.ve('Chot', { ...p, dong: () => { n++; } }); return { ...g, n: () => n }; };
    const a = await mo(); assert(!a.chu().includes('Huỷ thay đổi'), 'chưa sửa đã có "Huỷ thay đổi"'); await a.bam('Đóng', 0); assert(a.n() === 1 && !a.chu().includes(HOI), 'chưa sửa mà hỏi');
    const b = await mo(); await b.go(b.go1('textarea'), 'Ghi khác hẳn'); assert(b.chu().includes('Huỷ thay đổi'), 'đã sửa mà không có "Huỷ thay đổi"'); await b.bam('Đóng', 0); assert(b.n() === 0 && dem(b.chu(), HOI) === 1, 'đã sửa mà ✕ không hỏi');
    const c = await mo({ giu: { current: { outcome: 'better', note: 'Chữ vừa gửi rồi hoàn tác', closedOn: '2026-12-30', diem: null } } }); await c.bam('Đóng', 0); assert(c.n() === 0 && dem(c.chu(), HOI) === 1, 'mở lại sau Hoàn tác mà mất chữ');
  });

  await checkAsync('71b-6h · Ghi chú lớp: rời ô là lưu, có "Đã lưu · Hoàn tác"; lưu lỗi thì chữ còn và rời trang bị hỏi', async () => {
    const gui: any[] = []; let hong = false;
    const g = await moDomGia(`export { GhiChuTaiCho } from './modules/test/keHoach/GhiChuLichThi.tsx'; export { khoRoiNhap } from './ui/chanRoiNhap.tsx';`, { api: (m, u, b) => { if (m === 'POST') gui.push(b); return hong ? { ma: 500, than: { error: 'Máy chủ hỏng' } } : { ghiChu: null }; } });
    const p = { khoa: { classId: 1 }, ghiChu: null, onDoi: () => {}, them: '+ Ghi chú lớp', nhan: 'Ghi chú lớp' }, roi = () => g.m.khoRoiNhap.giu({ pathname: '/a', search: '' }, { pathname: '/b', search: '' }, 'PUSH');
    await g.ve('GhiChuTaiCho', p); await g.bam('+ Ghi chú lớp'); assert(!roi(), 'chưa gõ mà đã chặn rời trang');
    await g.go(g.go1('input'), 'Đổi phòng'); assert(roi(), 'đang gõ mà rời trang không hỏi');
    g.go1('input').blur(); await g.yen(20);
    assert(gui.length === 1 && gui[0].noiDung === 'Đổi phòng' && !g.go1('input') && g.chu().includes('Đã lưu'), `rời ô không lưu: ${JSON.stringify(gui)} · ${g.chu()}`);
    await g.bam('Hoàn tác'); assert(gui.length === 2 && gui[1].noiDung === '' && !g.chu().includes('Đã lưu'), 'Hoàn tác không trả chữ cũ');
    hong = true; await g.bam('+ Ghi chú lớp'); await g.go(g.go1('input'), 'Lần hai'); g.go1('input').blur(); await g.yen(20);
    assert(g.go1('input')?.value === 'Lần hai' && roi(), 'lưu lỗi mà mất chữ hoặc rời trang không hỏi');
  });

  await checkAsync('71b-6i · Xếp lịch Test: bỏ tích HV rồi ✕, đổi cấp, bỏ lớp đều hỏi một lần; tự chọn lớp còn học, có HV; 0 bài thì nút mờ', async () => {
    const lop = (id: number, code: string, chuongTrinh: string, soHv: number, tomTat = 'đang tuần 3/8') => ({ id, code, loai: 'thuong', chiNhanh: 'MB', chuongTrinh, soHv, chuaCoLichTiep: 0, hvChuaCoLich: soHv, tomTat, vangTuanNay: 0 });
    const ds = [lop(1, 'MB FOU 1', 'FOU', 2), lop(2, 'MB BE 2', 'BE', 0, 'đã hết khoá'), lop(3, 'MB BE 3', 'BE', 1, 'đã hết khoá'), lop(4, 'MB BE 4', 'BE', 2)];
    const luoi = (id: number) => ({ classId: id, classCode: `L${id}`, chuongTrinh: 'FOU', khaiGiang: '2026-12-07', tongTuan: 8, tuanHienTai: '2026-12-28', hvChuaCoLich: 2, boMon: ['listening', 'reading'], cot: [{ kind: 'progress', nhan: 'Giữa khoá', deXuat: '2027-01-04', nhanDeXuat: null }],
      hang: [{ studentId: 11, ten: 'HV A', ma: 'a', dot: {} }, { studentId: 12, ten: 'HV B', ma: 'b', dot: {} }] });
    const mo = async () => {
      let n = 0;
      const g = await moDomGia(`export { NganXepHangLoat } from './modules/test/keHoach/NganXepHangLoat.tsx';`, { nhanh: 50, api: (_m, u, b) => (u.startsWith('/ke-hoach-test/thuong/') ? luoi(Number(u.split('/')[3])) : u === '/ref/periods/resolve' ? { id: 5, weekStart: b.weekStart }
        : u === '/ke-hoach-test/hang-loat' ? { daLuu: 0, dong: b.studentIds.map((s: number) => ({ studentId: s, ten: `HV ${s}`, hanhDong: 'tao', loi: null, bai: [{ skill: 'listening', tu: null, den: '2027-01-04', ghiChu: 'moi', cau: null }] })) } : null) });
      await g.ve('NganXepHangLoat', { lopThuong: ds, classIdBanDau: 1, coFt: true, onDoiKhung: () => { n += 10; }, onClose: () => { n++; }, onDone: () => {} }); await g.yen(60);
      return { ...g, n: () => n, nut: () => g.tim('button', /^\|Lưu lịch cho/)[0], tichHv: () => g.tich(g.doc.body.querySelectorAll('input[type="checkbox"]')[0]) };
    };
    const a = await mo(); assert(/2 HV/.test(a.nut().textContent) && !a.nut().hasAttribute('disabled'), `dựng ca sai: ${a.nut().textContent}`);
    await a.bam('Bỏ chọn'); await a.yen(60); assert(a.nut().hasAttribute('disabled'), `0 bài mà nút còn sáng: ${a.nut().textContent}`);
    const b = await mo(); await b.bam('Đóng', 0); assert(b.n() === 1 && !b.chu().includes(HOI), 'chưa chỉnh mà hỏi');
    const c = await mo(); await c.tichHv(); await c.bam('Đóng', 0); assert(c.n() === 0 && dem(c.chu(), HOI) === 1, 'bỏ tích HV rồi ✕ không hỏi');
    for (const nut of ['BE', /^Bỏ chọn MB FOU 1/, 'Fast Track'] as (string | RegExp)[]) {
      const d = await mo(); await d.tichHv(); if (nut === 'Fast Track') await d.phat(d.tim('[role="tab"]', nut)[0], 'click'); else await d.bam(nut);
      assert(dem(d.chu(), HOI) === 1 && d.chu().includes('MB FOU 1') && d.n() === 0, `${nut}: không hỏi trước khi bỏ`);
      await d.bam('Bỏ thay đổi'); await d.yen(60); assert(!d.chu().includes(HOI), `${nut}: hỏi hai lần`);
      if (nut === 'BE') assert(d.chu().includes('MB BE 4'), `đổi cấp chọn sai lớp: ${d.chu().slice(0, 300)}`);
    }
    const e = await mo(); await e.bam('BE'); assert(!e.chu().includes(HOI) && e.chu().includes('MB BE 4'), 'chưa chỉnh mà đổi cấp cũng hỏi');
  });

  await checkAsync('71b-6k · Tạo lớp: lưới Nhiều lớp đang soạn dở, đứng ở Một lớp mà ✕ vẫn hỏi; chưa gõ thì đóng ngay', async () => {
    const mo = async () => { let n = 0; const g = await moDomGia(`export { ClassCreatePanel } from './modules/classes/ClassCreatePanel.tsx';`, { api: (_m, u) => (u.startsWith('/ref/branches') ? [{ id: 1, name: 'CN A', code: 'MB', phanCong: false }] : u.startsWith('/ref/') ? [] : null) });
      await g.ve('ClassCreatePanel', { onClose: () => { n++; } }); await g.yen(20); return { ...g, n: () => n }; };
    const a = await mo(); await a.bam('Nhiều lớp'); await a.bam('Một lớp'); await a.bam('Đóng', 0); assert(a.n() === 1 && !a.chu().includes(HOI), 'chưa gõ mà hỏi');
    const b = await mo(); await b.bam('Nhiều lớp'); await b.go(b.doc.body.querySelectorAll('input').find((x: any) => x.getAttribute('inputmode') === 'numeric'), '955'); await b.bam('Một lớp'); await b.bam('Đóng', 0);
    assert(b.n() === 0 && dem(b.chu(), HOI) === 1, `đóng ${b.n()}, hộp ${dem(b.chu(), HOI)}`);
  });

  await checkAsync('71b-6l · Thêm học viên: dán lần hai nối xuống dưới, đọc lại thì chỉ thay lần dán cuối; dòng nào cũng bỏ được, có Hoàn tác', async () => {
    const g = await moDomGia(`export { IntakePanel } from './modules/students/IntakePanel.tsx';`, { nhanh: 50, api: (_m, u, b) => (u === '/ref/classes' ? [{ id: 1, code: 'MB FOU 1', programme_code: 'FOU', scoring_mode: 'ratio', branch_id: 1, start_date: '2026-12-07' }]
      : u === '/intake/parse' ? { rows: (b.coTieuDe === undefined ? b.text.split('\n') : b.text.split('\n').slice(1)).map((x: string) => ({ fullName: x })), cotBoQua: [], cach: { coTieuDe: !!b.coTieuDe, boQua: [], thuTu: ['fullName'], thua: 0, thieu: 0 } }
      : u === '/intake/preview' ? { rows: b.rows.map((_: any, i: number) => ({ row: i + 1, issues: [] })), issues: [], tvv: [] } : null) });
    await g.ve('IntakePanel', { defaultClass: { id: 1, code: 'MB FOU 1' }, onClose: () => {}, onDone: () => {} }); await g.yen(30);
    const ten = () => g.doc.body.querySelectorAll('input').filter((x: any) => /^Họ tên|^Họ và tên/.test(x.getAttribute('aria-label') ?? '')).map((x: any) => x.value).join(',');
    const dan = (s: string) => g.phat(g.go1('textarea'), 'paste', { clipboardData: { getData: () => s } });
    await dan('HV A\nHV B'); await g.yen(30); assert(ten() === 'HV A,HV B', `lần đầu: ${ten()}`);
    await g.go(g.doc.body.querySelectorAll('input').find((x: any) => x.value === 'HV A'), 'HV A sửa');
    await dan('Tên\nHV C'); await g.yen(30); assert(ten() === 'HV A sửa,HV B,Tên,HV C', `dán lần hai: ${ten()}`);
    await g.bam('Dòng đầu là tiêu đề?'); await g.yen(30); assert(ten() === 'HV A sửa,HV B,HV C', `đọc lại lần dán cuối: ${ten()}`);
    await g.bam('Bỏ dòng 2'); assert(ten() === 'HV A sửa,HV C', `bỏ dòng sẵn sàng: ${ten()}`);
    await g.bam(/Hoàn tác/); assert(ten() === 'HV A sửa,HV B,HV C', `Hoàn tác bỏ dòng: ${ten()}`);
  });
}
