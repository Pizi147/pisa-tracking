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
    assert(!a.chu().includes('Chưa chọn'), 'đủ mà báo thiếu'); await a.bam('Bỏ chọn'); await a.yen(60); assert(a.nut().hasAttribute('disabled') && a.chu().includes('Học viên: Chưa chọn'), `0 bài mà nút còn sáng, hoặc không nói thiếu gì: ${a.nut().textContent}`);
    const b = await mo(); await b.bam('Đóng', 0); assert(b.n() === 1, 'chưa chỉnh mà hỏi');
    const c = await mo(); await c.tichHv(); await c.bam('Đóng', 0); assert(c.n() === 0 && dem(c.chu(), 'Bỏ thay đổi?') === 1 && !c.chu().includes(HOI), 'bỏ tích HV rồi ✕ không hỏi, hoặc hỏi sai câu');
    for (const nut of ['BE', /^Bỏ chọn MB FOU 1/, 'Fast Track'] as (string | RegExp)[]) {
      const d = await mo(); await d.tichHv(); if (nut === 'Fast Track') await d.phat(d.tim('[role="tab"]', nut)[0], 'click'); else await d.bam(nut);
      assert(dem(d.chu(), 'Bỏ thay đổi?') === 1 && d.chu().includes('MB FOU 1') && d.n() === 0, `${nut}: không hỏi trước khi bỏ`);
      await d.bam('Bỏ thay đổi'); await d.yen(60); assert(!d.chu().includes('Bỏ thay đổi?'), `${nut}: hỏi hai lần`);
      if (nut === 'BE') assert(d.chu().includes('MB BE 4'), `đổi cấp chọn sai lớp: ${d.chu().slice(0, 300)}`);
    }
    const e = await mo(); await e.bam('BE'); assert(!e.chu().includes('Bỏ thay đổi?') && e.chu().includes('MB BE 4'), 'chưa chỉnh mà đổi cấp cũng hỏi');
  });

  await checkAsync('71b-6k · Tạo lớp: lưới Nhiều lớp đang soạn dở, đứng ở Một lớp mà ✕ vẫn hỏi; chưa gõ thì đóng ngay', async () => {
    const mo = async () => { let n = 0; const g = await moDomGia(`export { ClassCreatePanel } from './modules/classes/ClassCreatePanel.tsx';`, { api: (_m, u) => (u.startsWith('/ref/branches') ? [{ id: 1, name: 'CN A', code: 'MB', phanCong: false }] : u.startsWith('/ref/') ? [] : null) });
      await g.ve('ClassCreatePanel', { onClose: () => { n++; } }); await g.yen(20); return { ...g, n: () => n }; };
    const a = await mo(); await a.bam('Nhiều lớp'); await a.bam('Một lớp'); await a.bam('Đóng', 0); assert(a.n() === 1 && !a.chu().includes(HOI), 'chưa gõ mà hỏi');
    const b = await mo(); await b.bam('Nhiều lớp'); await b.go(b.doc.body.querySelectorAll('input').find((x: any) => x.getAttribute('inputmode') === 'numeric'), '955'); await b.bam('Một lớp'); await b.bam('Đóng', 0);
    assert(b.n() === 0 && dem(b.chu(), HOI) === 1, `đóng ${b.n()}, hộp ${dem(b.chu(), HOI)}`);
  });

  await checkAsync('71b-6l · Thêm học viên: dán lần hai nối xuống dưới, chọn lại cột thì chỉ thay lần dán cuối; dòng nào cũng bỏ được, có Hoàn tác', async () => {
    const g = await moDomGia(`export { IntakePanel } from './modules/students/IntakePanel.tsx';`, { nhanh: 50, api: (_m, u, b) => (u === '/ref/classes' ? [{ id: 1, code: 'MB FOU 1', programme_code: 'FOU', scoring_mode: 'ratio', branch_id: 1, start_date: '2026-12-07' }]
      : u === '/intake/parse' ? { rows: b.text.split('\n').slice(b.coTieuDe ? 1 : 0).map((x: string) => ({ fullName: x })), cotBoQua: [], coTieuDe: !!b.coTieuDe }
      : u === '/intake/preview' ? { rows: b.rows.map((_: any, i: number) => ({ row: i + 1, issues: [] })), issues: [], tvv: [] } : null) });
    await g.ve('IntakePanel', { defaultClass: { id: 1, code: 'MB FOU 1' }, onClose: () => {}, onDone: () => {} }); await g.yen(30);
    const ten = () => g.doc.body.querySelectorAll('input').filter((x: any) => /^Họ tên|^Họ và tên/.test(x.getAttribute('aria-label') ?? '')).map((x: any) => x.value).join(',');
    const vao = async () => { await g.bam(/Dán 1 cột/); await g.yen(30); };   // Đợt 77d: dán → bảng chọn cột → Dán
    const dan = async (s: string) => { if (!g.go1('textarea')) await g.bam('Dán thêm'); await g.phat(g.go1('textarea'), 'paste', { clipboardData: { getData: () => s } }); };
    await dan('HV A\nHV B'); await vao(); assert(ten() === 'HV A,HV B', `lần đầu: ${ten()}`);
    await g.go(g.doc.body.querySelectorAll('input').find((x: any) => x.value === 'HV A'), 'HV A sửa');
    await dan('Tên\nHV C'); await vao(); assert(ten() === 'HV A sửa,HV B,HV C', `dán lần hai: ${ten()}`);
    await g.bam('Chọn lại cột'); const oTd = g.doc.body.querySelectorAll('input').find((x: any) => x.getAttribute('type') === 'checkbox'); await g.tich(oTd); if (!g.tim('button', /Dán 1 cột/).length) await g.go(g.go1('select[aria-label="Cột 1: dán vào"]'), 'fullName'); await vao();
    assert(ten() === 'HV A sửa,HV B,Tên,HV C', `chọn lại cho lần dán cuối: ${ten()}`); await g.bam('Bỏ dòng 3');
    await g.bam('Bỏ dòng 2'); assert(ten() === 'HV A sửa,HV C', `bỏ dòng sẵn sàng: ${ten()}`);
    await g.bam(/Hoàn tác \(/); assert(ten() === 'HV A sửa,HV B,HV C', `Hoàn tác bỏ dòng: ${ten()}`);
  });

  /* ------------------------------------------------------------------ Nhóm 10 · panel Case */
  await checkAsync('71b-10a · tự lưu (K7-L06): gõ thêm lúc lần trước chưa về thì tự gửi tiếp, "Đã lưu" chỉ hiện khi đúng chữ trên màn', async () => {
    const g = await moDomGia(`export { OGoTuLuu, BaoLuuCase } from './modules/cases/TaiCho.tsx'; import { OGoTuLuu, BaoLuuCase } from './modules/cases/TaiCho.tsx';
      export const O = ({ bao, ...p }) => <BaoLuuCase.Provider value={bao}><OGoTuLuu {...p} /></BaoLuuCase.Provider>;`, { nhanh: 50 });
    const gui: string[] = [], cho: (() => void)[] = []; let dong = 0, chan: any = null;
    await g.ve('O', { dau: '', toiThieu: 3, nhan: 'Mô tả', bao: (x: any) => { chan = x; }, onDong: () => { dong++; }, luu: (v: string) => { gui.push(v); return new Promise<void>((r) => cho.push(r)); } });
    const o = () => g.go1('textarea');
    await g.go(o(), 'câu một'); await g.yen(40); assert(gui.join('|') === 'câu một' && chan?.tt === 'dang', `lần đầu: ${gui}`);
    await g.go(o(), 'câu một, câu hai'); await g.yen(40); assert(gui.length === 1, 'gửi chồng khi lần trước chưa về');
    cho[0](); await g.yen(); assert(!g.chu().includes('Đã lưu') && chan?.tt !== 'da', 'còn chữ chưa lưu mà báo "Đã lưu"');
    await g.yen(40); assert(gui[1] === 'câu một, câu hai', `phần gõ thêm không tự gửi: ${gui.join('|')}`);
    cho[1](); await g.yen(); assert(g.chu().includes('Đã lưu') && chan?.tt === 'da', 'lưu đủ mà không báo');
    await g.go(o(), 'câu một, câu hai, câu ba'); assert(!g.chu().includes('Đã lưu') && chan?.tt !== 'da', 'gõ tiếp mà chân panel còn "Đã lưu"');
    const h = await moDomGia(`export { OGoTuLuu } from './modules/cases/TaiCho.tsx';`); let xong: any; dong = 0;
    await h.ve('OGoTuLuu', { mot: true, dau: '', toiThieu: 3, nhan: 'Tên', onDong: () => { dong++; }, luu: () => new Promise<void>((r) => { xong = r; }) });
    await h.go(h.go1('input'), 'abc'); await h.phat(h.go1('input'), 'keydown', { key: 'Enter' }); await h.go(h.go1('input'), 'abcd'); xong(); await h.yen();
    assert(dong === 0 && h.go1('input').value === 'abcd', 'Enter rồi gõ thêm: ô đóng, mất phần gõ thêm');
  });

  const PA = (id: number, p: any = {}) => ({ id, kind: 'tutor', status: 'started', description: `Nội dung ${id}`, startedDate: '2026-12-07', approvalState: 'approved', actionDue: '2026-12-31', cycleNo: 1, ky: null, ghiDuoc: true, confirmedAt: '2026-12-07', ...p });
  const CASE = (p: any = {}) => ({ id: 9, originKind: 'manual', status: 'open', title: 'Case nghe', category: 'listening', categoryLabel: 'Listening', topic: 'listening', summary: 'Mô tả đủ dài của Case', capNhatLuc: 'L1', ownerUserId: 1, owner: 'GV A',
    student: { id: 2, name: 'HV A' }, issues: [{ id: 1, role: 'primary', code: 'l.detail', label: 'Nghe chi tiết', observation: null }], interventions: [], followups: [], milestones: [], history: [], closeBlockers: [], urgency: 'normal',
    sos: { fromSos: false, hasCause: true, laMt: false }, viewer: { canEdit: true, coTheSua: true, canClose: true, canApprove: false, coTheKetThucPa: true, xoa: 'ngay' }, ...p });
  const CASEP = `import { useState } from 'react'; import { KhungPanel, HienLaiPanel } from './ui/KhungPanel.tsx'; import { ThanCase } from './modules/cases/CasePanel.tsx';
    export const Than = ({ data, dong, an, ...p }) => { const [d, setD] = useState(data); return <HienLaiPanel.Provider value={an ? () => {} : null}><KhungPanel tieuDe="Case" onDong={dong}><ThanCase data={d} setData={setD} reload={() => {}} onDaXoaCase={() => {}} {...p} /></KhungPanel></HienLaiPanel.Provider>; };`;
  const moCase = async (data: any, p: any = {}, api?: any) => {
    const g = await moDomGia(CASEP, { nhanh: 50, api: api ?? ((_m: string, u: string) => (u.startsWith('/attachments') ? { rows: [] } : null)) }); let n = 0; const cuon: any[] = [];
    Object.getPrototypeOf(g.doc.body).scrollIntoView = function () { cuon.push(this); };
    await g.ve('Than', { data, dong: () => { n++; }, ...p }); await g.yen(20);
    return { ...g, n: () => n, cuon, dsPa: () => g.go1('[data-pa-id]')?.parentNode, thu: () => g.go1('[data-pa-thu]')?.textContent ?? null };
  };

  await checkAsync('71b-10b · Đề xuất lại (K7-L02), Sửa tên Case (K7-L04): đang gõ thì ✕ hỏi, chưa gõ thì đóng ngay', async () => {
    const tuChoi = CASE({ interventions: [PA(1, { doiPa: { trangThai: 'tu_choi', loaiMoi: 'self_study', guiLuc: '2026-12-20', lyDoTuChoi: 'chưa rõ' } })] });
    for (const go of [false, true]) {
      const g = await moCase(tuChoi, { dich: { loai: 'pa', paId: 1 } }); await g.bam('Đề xuất lại');
      if (go) await g.go(g.go1('textarea'), 'Nội dung gửi lại Head');
      await g.bam('Đóng', 0); assert(g.n() === (go ? 0 : 1) && dem(g.chu(), HOI) === (go ? 1 : 0), `Đề xuất lại, gõ=${go}: đóng ${g.n()}, hộp ${dem(g.chu(), HOI)}`);
    }
    for (const go of [false, true]) {
      const g = await moDomGia(`export { NganCase } from './modules/students/NganCase.tsx';`, { nhanh: 50, api: (_m, u) => (u.startsWith('/cases/9') ? CASE() : u.startsWith('/attachments') ? { rows: [] } : null) }); let n = 0;
      await g.ve('NganCase', { caseId: 9, onClose: () => { n++; } }); await g.yen(30);
      await g.bam(/Sửa tên/); if (go) await g.go(g.go1('input[maxlength="80"]'), 'Case nghe tên mới');
      await g.bam('Đóng', 0); assert(n === (go ? 0 : 1) && dem(g.chu(), HOI) === (go ? 1 : 0), `Sửa tên, gõ=${go}: đóng ${n}, hộp ${dem(g.chu(), HOI)}`);
    }
  });

  await checkAsync('71b-10c · Nguyên nhân "Khác" (K7-L05, L15): đủ chữ thì chọn thêm nhóm là lưu; thiếu chữ thì một câu, nút Xong mờ, ✕ hỏi', async () => {
    const gui: any[] = [];
    const data = CASE({ issues: [{ id: 1, role: 'primary', code: 'l.other', label: 'Khác', observation: 'Chưa quen dạng mới' }] });
    const mo = async () => { const g = await moCase(data, { dich: { loai: 'mo-ta' } }, (m: string, u: string, b: any) => { if (m === 'PATCH') { gui.push(b); return { ...data, capNhatLuc: 'L2', issues: b.nhom.map((c: string, i: number) => ({ id: i, role: i ? 'secondary' : 'primary', code: c, label: c, observation: i ? null : b.observation ?? null })) }; } return u.startsWith('/attachments') ? { rows: [] } : null; });
      await g.bam(/Sửa nguyên nhân/); return g; };
    const nhom = (g: any) => g.doc.body.querySelectorAll('button').filter((x: any) => x.getAttribute('aria-pressed') === 'false' && x.textContent.trim());
    const g = await mo(); await g.phat(nhom(g)[0], 'click'); await g.yen(20);
    assert(gui.length === 1 && gui[0].nhom.length === 2 && gui[0].nhom[0] === 'l.other' && gui[0].observation === 'Chưa quen dạng mới', `chọn thêm nhóm không lưu: ${JSON.stringify(gui)}`);
    await g.bam('Đóng', 0); assert(g.n() === 1 && !g.chu().includes('Bỏ'), 'đã lưu mà ✕ còn hỏi');
    const h = await mo(); const o = h.doc.body.querySelectorAll('input').find((x: any) => x.value === 'Chưa quen dạng mới'); await h.go(o, 'ab'); await h.phat(o, 'blur'); await h.phat(o, 'focusout');
    assert(dem(h.chu(), 'Ghi rõ') === 2, `phải còn đúng nhãn ô và một câu báo: ${h.chu().slice(0, 900)}`);
    assert(h.tim('button', 'Xong')[0].hasAttribute('disabled') && gui.length === 1, 'thiếu chữ mà Xong bấm được, hoặc đã gửi');
    await h.bam('Đóng', 0); assert(h.n() === 0, 'ghi rõ chưa lưu mà ✕ đóng luôn');
  });

  await checkAsync('71b-10d · Xếp bù tuần sau lỗi (K7-L10): báo không lưu được, "Thử lại" xếp bù lại, không nói "Kỳ này đã có người lưu"', async () => {
    const g = await moDomGia(`export { GhiKetQuaPanel } from './modules/cases/CapNhatTuan.tsx';`, { nhanh: 50 }); let n = 0;
    await g.ve('GhiKetQuaPanel', { pa: { ...PA(1), boConPaChay: false, batBuoc: false, lanCuoi: false }, caseId: 9, onClose: () => {}, onSaved: () => {}, onXepBu: async () => { n++; if (n === 1) throw new Error('Máy chủ hỏng'); } });
    await g.bam('Xếp bù tuần sau'); await g.yen(20);
    assert(n === 1 && !g.chu().includes('Kỳ này đã có người lưu') && g.chu().includes('Máy chủ hỏng'), `báo sai: ${g.chu().slice(-400)}`);
    await g.bam('Thử lại'); await g.yen(20); assert(n === 2 && !g.chu().includes('Máy chủ hỏng'), `Thử lại không xếp bù lại (${n})`);
  });

  await checkAsync('71b-10e · hai PA cùng loại (K7-L11): hai dòng khác chữ ở Phương án, Kết quả, lúc thu; một PA thì không thêm chữ', async () => {
    const { chuPhanBietPa, tomPaCase, paCanThay } = await import('../../../shared/domain/index.ts');
    const pb = (...ds: [string, string, string?][]) => [...chuPhanBietPa(ds.map(([ten, moTa, tu], i) => ({ id: i + 1, ten, moTa, tu: tu ?? null }))).values()].join(' | ');
    assert(pb(['A', 'x'], ['B', 'y']) === '', 'khác loại mà thêm chữ');
    assert(pb(['A', 'Nghe chép'], ['A', 'Từ vựng'], ['B', 'z']) === 'Nghe chép | Từ vựng', pb(['A', 'Nghe chép'], ['A', 'Từ vựng'], ['B', 'z']));
    assert(pb(['A', 'Luyện nghe mỗi ngày với phần một'], ['A', 'Luyện nghe mỗi ngày với phần hai']) === '… một | … hai', `mở đầu giống nhau: ${pb(['A', 'Luyện nghe mỗi ngày với phần một'], ['A', 'Luyện nghe mỗi ngày với phần hai'])}`);
    assert(pb(['A', 'Giống hệt', 'từ 05/10'], ['A', 'Giống hệt', 'từ 19/10']) === 'từ 05/10 | từ 19/10', 'giống hết thì lấy ngày bắt đầu');
    assert(tomPaCase([{ id: 1, ten: 'Kèm 1-1', chay: true }, { id: 2, ten: 'Tự học', chay: true }, { id: 3, ten: 'Khác', chay: false }], new Map()) === '2 PA đang chạy · Kèm 1-1, Tự học', 'chữ lúc thu');
    assert(!paCanThay({ status: 'started' }) && !paCanThay({ status: 'completed', doiPa: { trangThai: 'tu_choi' } }), 'PA chạy bình thường không giữ bước mở');
    for (const x of [{ awaitingConfirmation: true }, { approvalState: 'pending' }, { theXoa: {} }, { theKetThuc: {} }, { yeuCau: {} }, { xinYKien: { trangThai: 'cho' } }, { status: 'started', doiPa: { trangThai: 'cho' } }, { chuaChay: true }]) assert(paCanThay(x), `phải còn thấy: ${JSON.stringify(x)}`);
    const g = await moCase(CASE({ interventions: [PA(1, { description: 'Nghe chép mỗi ngày' }), PA(2, { description: 'Học từ vựng theo chủ đề' })] }));
    assert(/2 PA đang chạy/.test(g.thu() ?? '') && g.thu()!.includes('Nghe chép') && g.thu()!.includes('Học từ vựng'), `lúc thu: ${g.thu()}`);
    const dong = (c: string) => g.doc.body.querySelectorAll(c).map((x: any) => x.textContent);
    for (const c of ['.pa-bam', '[data-kq-pa]']) { const d = dong(c); assert(d.length === 2 && d.some((x: string) => x.includes('Nghe chép')) && d.some((x: string) => x.includes('Học từ vựng')), `${c}: ${d.join(' / ')}`); }
    const h = await moCase(CASE({ interventions: [PA(1)] })); assert(!h.go1('.chu-pb'), 'một PA mà thêm chữ phân biệt');
  });

  await checkAsync('71b-10f · bước Phương án đã ✓ thu một dòng (K7-L13): bấm thì bung; vào thẳng một PA, PA chờ xác nhận, chờ Head thì vẫn bày đủ; bước Kết quả còn nguyên', async () => {
    const hai = [PA(1), PA(2, { kind: 'self_study' })];
    const g = await moCase(CASE({ interventions: hai }), { dich: { loai: 'ghi-ket-qua', paId: 1 } });
    assert(g.thu() && g.dsPa().hasAttribute('hidden'), 'chưa thu'); assert(g.doc.body.querySelectorAll('[data-kq-pa]').length === 2 && !!g.go1('[data-ket-qua] textarea'), 'thu mà mất bước Kết quả');
    assert(g.tim('button', '+ Thêm PA').length === 1, 'thu mà mất + Thêm PA');
    await g.bam('Xem PA'); assert(!g.thu() && !g.dsPa().hasAttribute('hidden'), 'bấm không bung'); await g.bam('Thu gọn', g.tim('button', 'Thu gọn').length - 1); assert(!!g.thu(), 'không thu lại được');
    for (const [ten, ds, p] of [['vào thẳng PA', hai, { dich: { loai: 'pa', paId: 2 } }], ['PA chờ xác nhận', [PA(1), PA(2, { kind: 'self_study', awaitingConfirmation: true, confirmedAt: null, status: 'planned' })], {}],
      ['chờ Head duyệt', [PA(1), PA(2, { kind: 'self_study', approvalState: 'pending', status: 'planned' })], {}], ['chờ Head xoá', [PA(1, { theXoa: { id: 5, nguoiXinId: 1, taoLuc: '2026-12-20', cuaToi: true } })], {}]] as [string, any[], any][]) {
      const h = await moCase(CASE({ interventions: ds }), p); assert(!h.thu() && !h.dsPa().hasAttribute('hidden'), `${ten}: bị thu`);
    }
    const mot = await moCase(CASE({ interventions: [PA(1)] })); await mot.bam('Xem PA'); assert(!!mot.go1('[data-pa-id="1"] .pa-than'), 'một PA: bấm một lần phải thấy nội dung');
  });

  await checkAsync('71b-10g · khung nhiều HV (K7-L12): mở và quay lại thân HV đều cuộn tới form kết quả; thân đang ẩn thì không', async () => {
    const data = CASE({ interventions: [PA(1), PA(2, { kind: 'self_study' })] }), p = { dich: { loai: 'ghi-ket-qua', paId: 1 }, dauKhoi: { han: null, an: true } };
    const toi = (g: any) => g.cuon.filter((x: any) => x.parentNode?.hasAttribute?.('data-ket-qua')).length;
    const g = await moCase(data, p); assert(toi(g) >= 1, 'mở dòng nhiều HV không cuộn tới form');
    const h = await moCase(data, { ...p, an: true }); assert(toi(h) === 0, 'thân ẩn mà cuộn'); await h.ve('Than', { ...p, data, dong: () => {}, an: false }); assert(toi(h) >= 1, 'quay lại HV không cuộn tới form');
  });

  await checkAsync('71b-10h · form Kết quả PA (K7-L17): phần chỉ đọc mang nhãn "PA", chỉ một ô tên "Nhận xét"', async () => {
    const g = await moCase(CASE({ interventions: [PA(1, { kind: 'self_study', description: 'Nghe chép mỗi ngày' })] }), { dich: { loai: 'ghi-ket-qua', paId: 1 } });
    const nhan = g.doc.body.querySelectorAll('[data-ket-qua] p').map((x: any) => x.textContent.trim());
    assert(nhan.includes('PA') && !nhan.includes('Nội dung'), `nhãn: ${nhan.join(' / ')}`);
  });

  await checkAsync('71b-10i · xoá Case (K7-L22): đầu panel, câu hỏi, dải đã xoá cùng một tên', async () => {
    const data = CASE({ title: '[MT2] Listening không đạt [SOS 2]', tenSos: { muc: 2, mt: 1 }, interventions: [PA(1)] });
    const g = await moDomGia(`export { NganCase } from './modules/students/NganCase.tsx';`, { nhanh: 50, api: (m, u) => (m === 'DELETE' ? { thungRacId: 3 } : u.startsWith('/cases/9') ? data : u.startsWith('/attachments') ? { rows: [] } : null) });
    await g.ve('NganCase', { caseId: 9, onClose: () => {} }); await g.yen(30); assert(g.chu().includes('Case Listening · MT1'), 'đầu panel');
    if (!g.tim('button', 'Xoá Case').length && !g.tim('[role="menuitem"]', 'Xoá Case').length) await g.bam(/Thao tác|Thêm thao tác|⋯/);
    const muc = g.doc.body.querySelectorAll('button').find((x: any) => x.textContent.trim() === 'Xoá Case'); await g.phat(muc, 'click'); await g.yen(20);
    const hoi = g.go1('[role="alertdialog"]'); assert(hoi?.textContent.includes('Listening · MT1') && !hoi.textContent.includes('không đạt'), `câu hỏi: ${hoi?.textContent}`);
    await g.phat(hoi.querySelectorAll('button').find((x: any) => /^Xoá/.test(x.textContent.trim())), 'click'); await g.yen(30);
    assert(g.chu().includes('Đã xoá Case Listening · MT1') && !g.chu().includes('không đạt'), `dải: ${g.chu().slice(0, 300)}`);
  });

  await checkAsync('71b-10k · dòng Kết quả PA một HV hai PA (K7-L25): tên HV ở đầu panel, không cột danh sách; hai HV thì như cũ', async () => {
    const con = (k: number, sid: number, paId: number) => ({ key: `k${k}`, group: 'ghi_ket_qua_pa', studentId: sid, studentName: `HV ${sid}`, caseId: 9, paId, classCode: 'IE 1', kn: 'listening' });
    for (const [ds, mot] of [[[con(1, 2, 1), con(2, 2, 2)], true], [[con(3, 2, 1), { ...con(4, 3, 2), caseId: 10 }], false]] as [any[], boolean][]) {
      const g = await moDomGia(`export { CaseLo } from './modules/congViec/CaseLo.tsx';`, { nhanh: 50, api: (_m, u) => (u.startsWith('/cases/') ? CASE({ id: Number(/\d+/.exec(u)![0]), interventions: [PA(1), PA(2)] }) : u.startsWith('/attachments') ? { rows: [] } : null) });
      await g.ve('CaseLo', { it: { key: mot ? 'n1' : 'n2', group: 'ghi_ket_qua_pa', con: ds, classCode: 'IE 1', due: '2026-12-31', owner: 'GV A', ownerId: 1 }, loai: 'ghi-ket-qua', onDong: () => {}, onDaLam: () => {} }); await g.yen(30);
      assert(!g.go1('.cs-lo-ds') === mot && g.chu().includes(mot ? 'Kết quả PA · HV 2' : 'Kết quả PA · 2 HV'), `${mot ? 'một' : 'hai'} HV: ${g.chu().slice(0, 160)}`);
    }
  });

  await checkAsync('71b-10l · gập Case khi form còn chữ: mở lại chữ còn nguyên (hồ sơ HV, lượt Test); rời trang vẫn hỏi, đúng Case; huỷ form thì về Case', async () => {
    const api = (_m: string, u: string) => (u.startsWith('/cases/9') ? CASE({ sos: { fromSos: false, hasCause: true, laMt: false } }) : u.startsWith('/attachments') ? { rows: [] } : null);
    const the = { id: 9, title: 'Case nghe', status: 'open', topic: 'listening', canEdit: true, sosLevel: null, trangThaiV4: { t: 'dang', chu: 'Đang theo dõi' }, viecTiep: null, plans: [], attempts: [], openedOn: '2026-12-01' };
    for (const [nguon, ten, p] of [
      [`export { CotCaseHv as O } from './modules/students/CotCaseHv.tsx';`, 'hồ sơ HV', { rows: [{ category: 'listening', label: 'Listening', cases: [the] }], attempts: [], ratio: false, tenKn: 'Listening', mo: { caseId: 9, viec: 'them-pa', n: 1 }, hocVien: 'HV A', onChanged: () => {} }],
      [`import { useState } from 'react'; import { CaseLuotKn } from './modules/fasttrack/CaseLuotKn.tsx'; export const O = (p) => { const [f, d] = useState(9); return <CaseLuotKn {...p} form={f} onForm={d} />; };`, 'lượt Test', { cards: [the], studentId: 2, chiDoc: false, onMoCase: () => {}, onDoi: () => {} }],
    ] as [string, string, any][]) {
      const g = await moDomGia(`${nguon} export { khoRoiNhap } from './ui/chanRoiNhap.tsx'; export { boChuRoi } from './ui/KhungPanel.tsx';`, { nhanh: 50, api }); await g.ve('O', p); await g.yen(30);
      const o = () => g.go1('textarea[aria-label="Nội dung"]'), dau = () => g.doc.body.querySelectorAll('button').find((x: any) => x.getAttribute('aria-expanded') !== null);
      await g.go(o(), 'PA đang viết dở'); await g.phat(dau(), 'click'); await g.yen(20); assert(dau().getAttribute('aria-expanded') === 'false', `${ten}: bấm không gập`);
      assert(g.m.khoRoiNhap.giu({ pathname: '/a', search: '' }, { pathname: '/b', search: '' }, 'PUSH'), `${ten}: gập rồi rời trang không hỏi`); g.m.boChuRoi(() => {}); await g.yen(20);
      assert(dau().getAttribute('aria-expanded') === 'true' && dem(g.chu(), HOI) === 1, `${ten}: hỏi ở Case đang ẩn`); await g.bam('Ở lại');
      await g.phat(dau(), 'click'); await g.phat(dau(), 'click'); await g.yen(20); assert(o()?.value === 'PA đang viết dở', `${ten}: gập rồi mở lại mất chữ`);
    }
  });

  await checkAsync('71b-10m · Xếp nhiều MT: đã chỉnh mà đổi khung hoặc đổi cách xếp thì hỏi; chưa chỉnh thì đổi ngay', async () => {
    const lop = { id: 1, code: 'FT 1', loai: 'ft', chiXem: false, soHv: 1 };
    const mo = async () => { const g = await moDomGia(`export { NganXepLichMt } from './modules/test/keHoach/NganXepLichMt.tsx';`, { nhanh: 50, api: (_m, u, b) => (u.startsWith('/ke-hoach-test/ft') ? { classId: 1, classCode: 'FT 1', diem: false, cot: [], hang: [{ studentId: 2, ten: 'HV A', ma: 'A1', vaoMuon: false, dot: {}, soKeTiep: 1 }] }
      : u.startsWith('/ke-hoach-test/hang-loat') ? { dong: b.studentIds.map((s: number) => ({ studentId: s, ten: 'HV A', hanhDong: 'tao', attemptNo: 2, bai: [] })) } : u === '/ref/periods/resolve' ? { id: 7, weekStart: b.weekStart } : null) }); let doi = 0;
      await g.ve('NganXepLichMt', { chiNhanhDau: null, lopDs: [lop], lopMoSan: 1, coThuong: true, onDoiKhung: () => { doi++; }, onClose: () => {}, onDone: () => {} }); await g.yen(40); return { ...g, doi: () => doi }; };
    const a = await mo(); await a.bam('Lớp thường'); assert(a.doi() === 1, 'chưa chỉnh mà không đổi khung'); await a.bam('Xếp theo học viên'); assert(!a.chu().includes('Bỏ thay đổi'), 'chưa chỉnh mà hỏi');
    const b = await mo(); await b.bam(/^\|?Lịch riêng/); await b.bam(/Tuần sau/, 1); await b.yen(40);
    await b.bam('Lớp thường'); assert(b.doi() === 0 && b.tim('button', 'Ở lại').length === 1, `đổi khung không hỏi: đổi ${b.doi()}`); await b.bam('Ở lại');
    await b.bam('Xếp theo học viên'); assert(b.tim('button', 'Ở lại').length === 1, 'đổi cách xếp không hỏi'); await b.bam('Bỏ thay đổi'); assert(!b.tim('button', 'Ở lại').length, 'bỏ rồi còn hỏi');
  });

  await checkAsync('71b-10n · Nguyên nhân: bấm hai nhóm thật nhanh thì gửi lần lượt, không tự báo "Có người vừa lưu"; giữ đủ hai nhóm', async () => {
    let moc = 1; const gui: any[] = [], cho: (() => void)[] = [];
    const data = CASE({ capNhatLuc: 'L1' });
    const g = await moCase(data, { dich: { loai: 'mo-ta' } }, async (m: string, u: string, b: any) => {
      if (m !== 'PATCH') return u.startsWith('/attachments') ? { rows: [] } : null;
      gui.push(b); if (gui.length === 1) await new Promise<void>((r) => cho.push(r));
      if (b.luc !== `L${moc}`) return { ma: 409, than: { error: 'Case vừa đổi', details: { luc: `L${moc}`, nhom: [], moTa: null } } };
      moc++; return { ...data, capNhatLuc: `L${moc}`, issues: b.nhom.map((c: string, i: number) => ({ id: i + 1, role: i ? 'secondary' : 'primary', code: c, label: c, observation: null })) };
    });
    await g.bam(/Sửa nguyên nhân/); const nhom = () => g.doc.body.querySelectorAll('button').filter((x: any) => x.getAttribute('aria-pressed') === 'false' && x.textContent.trim() && x.textContent.trim() !== 'Khác');
    await g.phat(nhom()[0], 'click'); await g.phat(nhom()[0], 'click'); assert(gui.length === 1, 'gửi chồng khi lần trước chưa về'); cho[0](); await g.yen(30);
    assert(gui.length === 2 && gui[1].luc === 'L2' && gui[1].nhom.length === 3 && !g.chu().includes('Có người vừa lưu'), `gửi: ${JSON.stringify(gui)}`);
    await g.bam('Đóng', 0); assert(g.n() === 1, 'đã lưu đủ mà ✕ còn hỏi');
  });

  await checkAsync('71b-10o · Nguyên nhân "Khác": gõ mới ô Ghi rõ rồi bấm thẳng nhóm khác thì gửi lần lượt, không tự đụng với chính mình', async () => {
    let moc = 1; const gui: any[] = [], cho: (() => void)[] = [];
    const data = CASE({ capNhatLuc: 'L1', issues: [{ id: 1, role: 'primary', code: 'l.other', label: 'Khác', observation: 'Chưa quen dạng mới' }] });
    const g = await moCase(data, { dich: { loai: 'mo-ta' } }, async (m: string, u: string, b: any) => {
      if (m !== 'PATCH') return u.startsWith('/attachments') ? { rows: [] } : null;
      gui.push(b); if (gui.length === 1) await new Promise<void>((r) => cho.push(r)); if (b.luc !== `L${moc}`) return { ma: 409, than: { error: 'Case vừa đổi', details: { luc: `L${moc}`, nhom: [], moTa: null } } };
      moc++; return { ...data, capNhatLuc: `L${moc}`, issues: b.nhom.map((c: string, i: number) => ({ id: i + 1, role: i ? 'secondary' : 'primary', code: c, label: c, observation: i ? null : b.observation ?? null })) };
    });
    await g.bam(/Sửa nguyên nhân/); const o = g.doc.body.querySelectorAll('input').find((x: any) => x.value === 'Chưa quen dạng mới');
    const khac = g.doc.body.querySelectorAll('button').find((x: any) => x.getAttribute('aria-pressed') === 'false' && x.textContent.trim());
    await g.go(o, 'Chữ mới gõ xong, chưa rời ô'); await g.phat(o, 'blur'); await g.phat(o, 'focusout'); await g.phat(khac, 'click'); cho[0]?.(); await g.yen(60);
    assert(!g.chu().includes('Có người vừa lưu') && gui.map((x) => x.luc).join() === 'L1,L2', `tự đụng: ${JSON.stringify(gui)}`);
    assert(gui[1].nhom.length === 2 && gui[1].observation === 'Chữ mới gõ xong, chưa rời ô', `mất phần vừa chọn: ${JSON.stringify(gui[1])}`);
  });

  await checkAsync('71b-10p · bước Phương án đã bung thì giữ bung tới khi người dùng tự thu: viết lại PA, Rút, Head trả lời tại thẻ', async () => {
    const giu = PA(2, { kind: 'self_study', confirmedAt: '2026-12-08', doiPa: { trangThai: 'tu_choi', giuPaGv: true, loaiMoi: 'tutor', guiLuc: '2026-12-20', lyDoTuChoi: 'cần theo quy chế' } });
    const g = await moCase(CASE({ interventions: [PA(1), giu] }), { dich: { loai: 'mo-ta' } }, (m: string, u: string, b: any) => (m === 'PATCH' ? CASE({ capNhatLuc: 'L2', interventions: [PA(1), { ...giu, ...b, doiPa: null }] }) : u.startsWith('/attachments') ? { rows: [] } : null));
    assert(!g.thu(), 'dựng ca sai: Head từ chối mà bước bị thu'); await g.bam('viết lại nội dung'); const o = () => g.doc.body.querySelectorAll('textarea').find((x: any) => x.value === 'Nội dung 2' || x.value.startsWith('Viết lại'));
    assert(!!o(), `không mở ô nội dung: ${g.doc.body.querySelectorAll('textarea').map((x: any) => x.value).join('|')}`);
    await g.go(o(), 'Viết lại theo quy chế, dài đủ chữ'); await g.phat(o(), 'blur'); await g.phat(o(), 'focusout'); await g.yen(1300);
    assert(!g.thu() && !g.dsPa().hasAttribute('hidden'), 'lưu xong thì ô đang gõ biến mất');
    await g.bam('Thu gọn', g.tim('button', 'Thu gọn').length - 1); assert(!!g.thu(), 'người dùng tự thu mà không thu');
    /* Rút, Head trả lời, Kết thúc sớm: cùng một kiểu, điều phải thấy mất đi sau khi lưu. */
    for (const [ten, p] of [['Rút đề xuất', { doiPa: { trangThai: 'cho', loaiMoi: 'tutor', guiLuc: '2026-12-20', laNguoiGui: true } }], ['Head duyệt', { approvalState: 'pending', status: 'planned' }], ['xin kết thúc', { theKetThuc: { id: 3, lyDo: 'xong', cuaToi: true } }]] as [string, any][]) {
      const h = await moDomGia(`${CASEP} export const Doi = ({ truoc, sau }) => { const [d, s] = useState(truoc); return <><button onClick={() => s(sau)}>đổi</button><ThanCase data={d} setData={s} reload={() => {}} onDaXoaCase={() => {}} /></>; };`, { nhanh: 50, api: (_m, u) => (u.startsWith('/attachments') ? { rows: [] } : null) });
      await h.ve('Doi', { truoc: CASE({ interventions: [PA(1), PA(2, { kind: 'self_study', ...p })] }), sau: CASE({ interventions: [PA(1), PA(2, { kind: 'self_study' })] }) }); await h.yen(20);
      assert(!h.go1('[data-pa-thu]'), `${ten}: dựng ca sai`); await h.bam('đổi'); assert(!h.go1('[data-pa-thu]'), `${ten}: xong thì bước tự thu`);
    }
  });

  await checkAsync('71b-10q · PA bị Head từ chối: vẫn thấy khi còn PA khác chạy, không tính là đã xong; đã có PA lập sau đó thì không tự bung', async () => {
    const { tomPaCase, ttBuocPa } = await import('../../../shared/domain/index.ts');
    const x = (id: number, ten: string, p: any = {}) => ({ id, ten, chay: false, ...p });
    assert(tomPaCase([x(1, 'Kèm 1-1', { chay: true }), x(2, 'Khác', { tuChoi: true })], new Map()) === '1 PA đang chạy · Kèm 1-1 · 1 bị từ chối', tomPaCase([x(1, 'Kèm 1-1', { chay: true }), x(2, 'Khác', { tuChoi: true })], new Map()));
    assert(tomPaCase([x(1, 'Kèm 1-1'), x(2, 'Khác', { tuChoi: true })], new Map()) === '1 PA đã xong · Kèm 1-1 · 1 bị từ chối', 'PA bị từ chối tính là đã xong');
    { const g = tomPaCase([x(1, 'Bổ trợ', { dung: true })], new Map()), h = tomPaCase([x(1, 'Bổ trợ', { dung: true }), x(2, 'Kèm 1-1')], new Map()); assert(g === '1 PA đã dừng · Bổ trợ' && h === '1 PA đã xong · Kèm 1-1', `Đợt 85, PA huỷ theo Case: ${g} | ${h}`); }
    assert(ttBuocPa({ canDong: true, ds: [{ approvalState: 'declined' }], cho: false, dangLam: false }) === 'dang' && ttBuocPa({ canDong: false, ds: [{ approvalState: 'declined' }], cho: false, dangLam: false }) === 'cho', 'chỉ có PA bị từ chối mà bước ✓');
    const tc = PA(2, { kind: 'other_proposal', status: 'cancelled', approvalState: 'declined', approvalAt: '2026-12-20T03:00:00Z', approvalNote: 'chưa rõ', createdAt: '2026-12-18T03:00:00Z' });
    const g = await moCase(CASE({ interventions: [PA(1, { createdAt: '2026-12-07T03:00:00Z' }), tc] })); assert(!g.thu() && g.chu().includes('Bị từ chối'), `PA bị từ chối bị giấu: ${g.thu()}`);
    await g.bam('Thu gọn', g.tim('button', 'Thu gọn').length - 1); assert(/bị từ chối/.test(g.thu() ?? ''), `thu rồi phải còn nói bị từ chối: ${g.thu()}`);
    const h = await moCase(CASE({ interventions: [PA(3, { createdAt: '2026-12-21T03:00:00Z' }), tc] })); assert(/1 PA đang chạy.* 1 bị từ chối/.test(h.thu() ?? ''), `đã thay bằng PA khác mà còn bung: ${h.thu()}`);
    const k = await moCase(CASE({ status: 'done', viewer: { canEdit: false }, interventions: [PA(1, { status: 'completed' }), tc] })); assert(/1 PA đã xong.* 1 bị từ chối/.test(k.thu() ?? ''), `Case đã đóng: ${k.thu()}`);
  });

  await checkAsync('71b-10r · Sửa tên Case đang gõ: bấm lại tên thì chữ còn; chưa gõ thì đóng ô như cũ', async () => {
    const g = await moDomGia(`export { NganCase } from './modules/students/NganCase.tsx';`, { nhanh: 50, api: (_m, u) => (u.startsWith('/cases/9') ? CASE() : u.startsWith('/attachments') ? { rows: [] } : null) });
    await g.ve('NganCase', { caseId: 9, onClose: () => {} }); await g.yen(30); const o = () => g.go1('input[maxlength="80"]');
    await g.bam(/Sửa tên/); await g.bam(/Sửa tên/); assert(!o(), 'chưa gõ mà không đóng được'); await g.bam(/Sửa tên/); await g.go(o(), 'Tên mới'); await g.bam(/Sửa tên/); assert(o()?.value === 'Tên mới', 'bấm lại thì mất chữ');
  });

  await checkAsync('71b-6m · Đề xuất sửa: đổi loại thông tin rồi quay lại, chữ đã gõ còn; đổi loại không làm ✕ hỏi', async () => {
    const mo = async () => { const g = await moDomGia(`export { DeXuatSuaPanel } from './modules/duyet/DeXuatSuaPanel.tsx';`); let n = 0; await g.ve('DeXuatSuaPanel', { studentId: 1, studentName: 'HV A', truongDau: 'khac', onClose: () => { n++; } }); return { ...g, n: () => n }; };
    const g = await mo(), o = () => g.doc.body.querySelectorAll('input').at(-1); await g.go(o(), 'Sửa email'); await g.bam('Target'); assert(o().value === '', 'giá trị loại này dính sang loại kia'); await g.bam('Thông tin khác'); assert(o().value === 'Sửa email', 'đổi loại thì mất chữ');
    await g.bam('Target'); await g.bam('Đóng'); assert(g.n() === 0, 'còn chữ ở loại kia mà ✕ đóng luôn');
    const h = await mo(); await h.bam('Target'); await h.bam('Đóng'); assert(h.n() === 1, 'chưa gõ mà hỏi');
  });

  await checkAsync('71b-6n · Ghi chú lớp: lưu lỗi thì có "Thử lại"; không còn dòng hướng dẫn phím', async () => {
    let hong = true; const gui: any[] = [];
    const g = await moDomGia(`export { GhiChuTaiCho } from './modules/test/keHoach/GhiChuLichThi.tsx';`, { api: (m, _u, b) => { if (m === 'POST') gui.push(b); return hong ? { ma: 500, than: { error: 'Máy chủ hỏng' } } : { ghiChu: null }; } });
    await g.ve('GhiChuTaiCho', { khoa: { classId: 1 }, ghiChu: null, onDoi: () => {}, them: '+ Ghi chú lớp', nhan: 'Ghi chú lớp' }); await g.bam('+ Ghi chú lớp'); assert(!g.chu().includes('Esc'), 'còn chú thích tĩnh');
    await g.go(g.go1('input'), 'Đổi phòng'); g.go1('input').blur(); await g.yen(20); assert(g.chu().includes('Máy chủ hỏng') && g.tim('button', 'Thử lại').length === 1, `lỗi mà không có Thử lại: ${g.chu()}`);
    hong = false; await g.bam('Thử lại'); await g.yen(20); assert(gui.length === 2 && gui[1].noiDung === 'Đổi phòng' && g.chu().includes('Đã lưu'), 'Thử lại không lưu');
  });

  await checkAsync('71b-10s · Case đủ ba PA cùng loại (soi màn thật 1280): lúc thu tên PA nói một lần, câu dài đứng riêng dòng, không nút tắt; bung thì có lý do ở dòng riêng', async () => {
    const chan = 'Đủ 3 PA đang chạy — hoàn thành hoặc xoá một PA trước.';
    const g = await moCase(CASE({ themPaChan: chan, interventions: [PA(1, { description: 'Bổ trợ dàn ý và chữa câu' }), PA(2, { description: 'Học kèm ở trung tâm mỗi tuần' }), PA(3, { description: 'Giám sát viết từng câu một' })] }));
    const o = () => g.go1('[data-pa-thu]'); assert(dem(o()?.textContent ?? '', 'Học Tutor') === 1 && (o()?.textContent ?? '').split(';').length === 3 && o().getAttribute('class').includes('basis-full'), `lúc thu: ${o()?.textContent}`);
    assert(!g.tim('button', '+ Thêm PA').length && !g.chu().includes(chan), 'lúc thu còn nút tắt'); await g.bam('Xem PA');
    assert(g.tim('button', '+ Thêm PA')[0]?.hasAttribute('disabled') && g.doc.body.querySelectorAll('.ly-do').some((x: any) => x.textContent === chan && x.getAttribute('class').includes('basis-full')), 'bung mà không thấy lý do');
  });
}
