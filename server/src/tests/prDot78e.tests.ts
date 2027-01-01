/** PHÉP KIỂM ĐỢT 78e (N594 ②, N595, N597): lưới chấm lớp thường phương án B. Lưới thật vẽ bằng DOM giả, máy chủ giả giữ điểm; mỗi ca gõ, Tab, Enter như GV. Tên HV là tên giả. */
import { readFileSync } from 'node:fs';
import { moDomGia } from './domGia.ts';

export async function runPrDot78eTests(t: any) {
  const { check, checkAsync, assert } = t;
  console.log('\nĐợt 78e · Lưới chấm lớp thường: ô tổng, cột Kết quả');
  const json = (x: unknown) => JSON.stringify(x);
  const bang = (co: unknown, can: unknown, ten = '') => assert(json(co) === json(can), `${ten}: có ${json(co)}, cần ${json(can)}`);
  const X: any = await import('../../../shared/domain/index.ts');
  const NAY = '2026-12-30', TUAN = '2026-12-28', TRUOC = '2026-12-21', MON = ['listening', 'reading'];
  const NGUON = `
    import { useState } from 'react';
    import { LuoiThuong, KetQua } from './modules/cham/LuoiThuong.tsx';
    import { HangLuoiCtx, ODiemThuong } from './modules/fasttrack/ScoreEntry.tsx';
    import { OTrongPanel } from './ui/LuoiTrongPanel.tsx';
    export { KetQua, ODiemThuong };
    export function Luoi({ lay, panel, tuan }) { const [, dat] = useState(0); const ve = () => dat((n) => n + 1);
      return <HangLuoiCtx.Provider value={{ lop: 1, thay: () => { ve(); return true; } }}><OTrongPanel.Provider value={!!panel}><LuoiThuong data={lay()} onReload={ve} tuanDangXem={tuan} anNutTao /></OTrongPanel.Provider></HangLuoiCtx.Provider>; }`;

  type O = { d?: number | null; t?: number | null; /** Đợt 81a: lúc nhập. */ luc?: string; vang?: 'lan1' | 'tuan-nay'; huy?: boolean; tuan?: string; chiDoc?: boolean; qua?: boolean; ra?: string };
  type Kho = Record<string, O>[];
  const hang = (os: Record<string, O>, i: number, them: any = {}) => {
    const diem = MON.map((k) => os[k] ?? {}).map((o, j) => ({ skill: MON[j], label: MON[j], score: o.d ?? null, total: o.d == null ? null : o.t ?? 40, ratio: o.d == null ? null : o.d / (o.t ?? 40),
      outcome: o.d == null ? 'missing' : o.d / (o.t ?? 40) >= 0.7 ? 'pass' : 'fail' }));
    const tinh = diem.filter((_, j) => !os[MON[j]]?.huy), co = tinh.filter((s) => s.score !== null), du = co.length === tinh.length && tinh.length > 0;
    return { attemptId: 10 + i, kind: 'progress', kindLabel: 'Progress Test', studentId: 100 + i, studentName: `Học Viên ${i + 1}`, dob: null, studentCode: '', studentStatus: 'active', periodCode: null, status: 'open', deadline: null, overdue: false,
      skillSchedule: MON.map((k) => { const o = os[k] ?? {}; return { skill: k, label: k, periodCode: null, weekRange: null, weekStart: o.tuan ?? TUAN, deadline: '2026-12-29', progress: o.huy ? 'cancelled' : 'due', sitStatus: o.huy ? 'cancelled' : 'scheduled', overdue: !!o.qua,
        noShow: !!o.vang, movedFrom: null, movedFromStart: o.vang === 'lan1' ? TRUOC : o.vang ? TUAN : null, ...(o.vang === 'tuan-nay' ? { weekStart: '2027-01-04' } : {}), canEdit: !o.chiDoc, goDau: !!o.vang, huyTay: !!o.huy, nhapLuc: o.luc ?? null,
        vangRa: o.d == null && !o.huy ? { kq: o.ra ?? 'doi', tuanMoi: '2027-01-04' } : undefined }; }),
      result: { skills: diem, scored: co.length, required: tinh.length, complete: du, failedCount: co.filter((s) => s.outcome === 'fail').length, sosLevel: null, passThreshold: 0.7, mocNguong: null,
        tyLeTong: du ? co.reduce((n, s) => n + s.score!, 0) / co.reduce((n, s) => n + s.total!, 0) : null, daHuy: MON.filter((k) => os[k]?.huy) },
      cases: [{ id: 1, status: 'open', level: 1, skill: 'reading', category: 'x' }], caseId: 1, caseStatus: 'open', caseLevel: 1, ...them };
  };
  const phieu = (kho: Kho) => ({ class: { id: 1, code: 'LỚP MẪU', branchName: '', startDate: null }, programme: { code: 'BE', name: '', weeks: 12, skills: MON, checkpoints: [] }, skillLabels: {}, editableSkills: MON, canPlan: false, diem: true, han: false, passThreshold: 0.7,
    rows: kho.map((o, i) => hang(o, i)), today: NAY });

  /** Mở lưới. `goi` = lời gọi ghi theo thứ tự; `cham` = ms máy chủ giả trả lời chậm; `tra` đổi câu trả lời. */
  const mo = async (kho: Kho, o: { cham?: number; panel?: boolean; tuan?: string | null; tra?: (m: string, u: string, b: any) => any } = {}) => {
    const goi: string[] = []; let daoCu: [number, string, O][] = [];
    const g = await moDomGia(NGUON, { api: async (m, u, b) => {
      if (m === 'GET') return null;
      if (u === '/diem/hoan-tac') { goi.push(`hoan-tac ${b.dao}`); const [i, k, cu] = daoCu[b.dao - 1]; kho[i] = { ...kho[i], [k]: cu }; return { score: null }; }
      const [, a, k] = /attempts\/(\d+)\/scores\/(\w+)/.exec(u)!, i = Number(a) - 10;
      goi.push(`${i + 1}${k[0].toUpperCase()} ${'noShow' in b ? `vắng=${b.noShow}` : `${b.score}/${b.total}`}`);
      const rieng = o.tra?.(m, u, b); if (rieng) return rieng;
      if (o.cham) await new Promise((r) => setTimeout(r, o.cham));
      const cu = kho[i][k] ?? {};
      if ('noShow' in b) { kho[i] = { ...kho[i], [k]: b.noShow ? { vang: 'tuan-nay' } : {} }; return { moved: true, tuanMoi: 'W1 JAN', hang: {} }; }
      kho[i] = { ...kho[i], [k]: { ...cu, vang: undefined, d: b.score, t: b.total, luc: '2026-12-30' } };
      if (cu.d == null) return { hang: {} };
      daoCu.push([i, k, cu]); return { hang: {}, dao: daoCu.length };
    } });
    await g.ve('Luoi', { lay: () => phieu(kho), panel: o.panel, tuan: o.tuan === undefined ? null : o.tuan });
    const td = (hv: number, k: string) => g.go1(`tr[data-hv="${99 + hv}"]`).querySelector(`td[data-kn="${k}"]`);
    const o2 = (hv: number, k: string) => td(hv, k).querySelectorAll('input');
    const so = (hv: number, k = 'listening') => o2(hv, k)[0], tong = (hv: number, k = 'listening') => o2(hv, k)[1];
    const dung = () => { const x = g.doc.activeElement, c = x.closest?.('td[data-kn]'), h = x.closest?.('tr[data-hv]'); return c && x.nodeName === 'INPUT' ? `${Number(h.getAttribute('data-hv')) - 99}${c.getAttribute('data-kn')[0].toUpperCase()}${c.querySelectorAll('input')[0] === x ? '' : ' tổng'}` : x.nodeName; };
    /** Phím có hành vi riêng của trình duyệt: Tab sang phần tử kế không bị chặn; ký tự chèn vào cuối ô. */
    const phim = async (key: string, them: any = {}) => {
      const x = g.doc.activeElement, e = await g.phat(x, 'keydown', { key, ...them });
      if (e.defaultPrevented) return false;
      if (key === 'Tab') {
        const ds = g.doc.body.querySelectorAll('input,button,a,td').filter((y: any) => y.getAttribute('tabindex') !== '-1' && !y.disabled && !y.hasAttribute('disabled') && (y.nodeName !== 'TD' || y.hasAttribute('tabindex')));
        const i = ds.indexOf(x) + (them.shiftKey ? -1 : 1); ds[i] ? ds[i].focus() : x.blur(); await g.yen();
      } else if (key.length === 1) await g.go(x, x.value + key);
      return true;
    };
    const go = async (x: any, chu: string) => { x.focus(); await g.yen(); await g.go(x, ''); for (const c of chu) await phim(c); };
    return { g, goi, td, so, tong, dung, phim, go, loi: () => g.doc.body.querySelectorAll('td[data-kn] [role="alert"]').map((x: any) => x.textContent) };
  };
  const lop = (x: any) => (x.getAttribute('class') ?? '').split(/\s+/);

  // ---------------------------------------------------------------- Ô tổng: bảng trạng thái
  await checkAsync('78e-1 · ô tổng: chưa chấm và thường là chữ mờ ngoài đường Tab; đề khác tổng của lớp thì vàng, rê vào ghi "Cả lớp 40 câu"; lớp chưa có tổng thì vào được bằng Tab', async () => {
    const m = await mo([{}, { listening: { d: 30 } }, { listening: { d: 30 } }, { listening: { d: 30, t: 38 } }]);
    for (const hv of [1, 2, 4]) { assert(lop(m.tong(hv)).includes('o-tong') && m.tong(hv).getAttribute('tabindex') === '-1', `HV ${hv}: ${m.tong(hv).getAttribute('class')}`); }
    bang([1, 2, 4].map((hv) => [m.tong(hv).value, lop(m.tong(hv)).includes('o-khac')]), [['40', false], ['40', false], ['38', true]], 'số và màu');
    bang(m.tong(4).getAttribute('title'), 'Cả lớp 40 câu', 'rê vào');
    await m.g.het();
    const r = await mo([{}]); assert(r.tong(1).getAttribute('tabindex') !== '-1' && r.tong(1).value === '', 'chưa có tổng: Tab phải tới được ô tổng'); await r.g.het();
  });
  await checkAsync('78e-2 · gõ "30/38": "/" đưa con trỏ sang ô tổng, không lọt vào số; Enter lưu cả hai rồi xuống HV kế. Dán "25/38" cũng tách đôi', async () => {
    const m = await mo([{}, {}, { reading: { d: 20 }, listening: { d: 20 } }]);
    await m.go(m.so(1), '30'); assert(!(await m.phim('/')), '"/" phải bị chặn'); bang([m.dung(), m.so(1).value, m.goi], ['1L tổng', '30', []], 'sau "/"');
    await m.g.go(m.tong(1), '38'); await m.phim('Enter'); await m.g.yen(20);
    bang([m.goi, m.dung()], [['1L 30/38'], '2L'], 'Enter'); assert(lop(m.tong(1)).includes('o-khac'), 'tổng riêng phải vàng');
    await m.g.go(m.so(2), '25/38'); bang([m.so(2).value, m.tong(2).value, m.dung()], ['25', '38', '2L tổng'], 'dán');
    await m.phim('Enter'); await m.g.yen(20); bang(m.goi[1], '2L 25/38', 'dán rồi Enter');
    /* Ô đã có điểm, đang chọn cả số: "/" không được xoá mất số. */
    m.so(3).focus(); await m.g.yen(); await m.phim('/'); bang([m.so(3).value, m.dung()], ['20', '3L tổng'], 'ô đã có điểm');
    await m.g.het();
  });
  await checkAsync('78e-3 · xoá trống ô tổng: về tổng của lớp, không báo lỗi; lớp chưa có tổng thì báo như cũ', async () => {
    const m = await mo([{ listening: { d: 30, t: 38 } }, { listening: { d: 30 } }, { listening: { d: 20 } }, {}]);
    await m.g.go(m.tong(1), ''); await m.phim('Enter'); await m.g.yen(20);
    bang([m.goi, m.loi(), m.tong(1).value], [['1L 30/40'], [], '40'], 'ô có điểm');
    await m.g.go(m.tong(2), ''); m.tong(2).blur(); await m.g.yen(20); bang([m.goi.length, m.tong(2).value], [1, '40'], 'tổng vốn đã là của lớp: không gửi gì');
    await m.g.go(m.tong(4), '38'); m.tong(4).blur(); await m.g.yen(); bang(m.tong(4).value, '38', 'gõ tổng trước, chưa có điểm: giữ chữ');
    await m.g.go(m.so(4), '30'); await m.phim('Enter'); await m.g.yen(20); bang(m.goi[1], '4L 30/38', 'tổng gõ trước đi cùng điểm');
    await m.g.het();
    const r = await mo([{}]); await r.g.go(r.so(1), '30'); await r.phim('Enter'); await r.g.yen();
    bang([r.goi, r.loi(), r.dung()], [[], ['Nhập cả tổng số câu.'], '1L tổng'], 'lớp chưa có tổng'); await r.g.het();
  });
  await checkAsync('78e-4 · sửa tổng nhỏ hơn số câu đúng: đỏ ở ô tổng, "Ít nhất 30", con trỏ đứng lại ở ô tổng; sai do số câu đúng thì "Từ 0 đến 40" ở ô điểm. Tab và Enter cùng đứng lại, không gửi gì', async () => {
    for (const key of ['Enter', 'Tab']) {
      const m = await mo([{ listening: { d: 30 }, reading: { d: 20 } }, {}]);
      await m.g.go(m.tong(1), '20'); assert(!(await m.phim(key)), `${key} ở ô tổng phải bị chặn`);
      bang([m.loi(), m.dung(), m.tong(1).getAttribute('aria-invalid'), m.so(1).getAttribute('aria-invalid'), m.goi], [['Ít nhất 30'], '1L tổng', 'true', null, []], `${key}: tổng sai`);
      await m.g.go(m.tong(1), '0'); await m.phim(key); bang(m.loi(), ['Ít nhất 30'], `${key}: tổng 0`);
      await m.phim('Escape'); bang([m.loi(), m.tong(1).value], [[], '40'], 'Esc trả số cũ');
      await m.g.go(m.so(2), '50'); assert(!(await m.phim(key)), `${key} ở ô điểm phải bị chặn`);
      bang([m.loi(), m.dung(), m.so(2).getAttribute('aria-invalid'), m.goi], [['Từ 0 đến 40'], '2L', 'true', []], `${key}: điểm sai`);
      await m.g.het();
    }
  });

  // ---------------------------------------------------------------- Tab, lưu, Hoàn tác, chấm trùng
  await checkAsync('78e-5 · Tab đi thẳng ô điểm kế, lưu xong con trỏ vẫn ở ô kế và chữ đang gõ ở đó còn nguyên; ⋯ mở được bằng Alt + ↓', async () => {
    const m = await mo([{ listening: { d: 20 } }, { reading: { d: 20 } }], { cham: 30 });
    await m.g.go(m.so(2), '25'); await m.phim('Tab'); bang(m.dung(), '2R', 'sau Tab');
    await m.g.go(m.so(2, 'reading'), '3'); await m.g.yen(60); bang([m.goi, m.dung(), m.so(2, 'reading').value], [['2L 25/40'], '2R', '3'], 'lưu xong');
    assert(!(await m.phim('ArrowDown', { altKey: true })) && m.g.doc.body.querySelectorAll('[role="menuitem"]').length > 0, 'Alt + ↓ phải mở ⋯');
    await m.g.het();
  });
  await checkAsync('78e-6 · bấm Hoàn tác ở ô trước khi ô khác còn chữ đang gõ: chữ đó được lưu trước, rồi mới hoàn tác; chữ sai thì ở lại kèm câu lỗi', async () => {
    for (const [chu, can] of [['26', ['1L 30/40', '2L 26/40', 'hoan-tac 1']], ['99', ['1L 30/40', 'hoan-tac 1']]] as const) {
      const m = await mo([{ listening: { d: 25 } }, {}, { listening: { d: 20 } }]);
      await m.g.go(m.so(1), '30'); await m.phim('Enter'); await m.g.yen(20); bang(m.dung(), '2L', 'Enter xuống HV kế');
      assert(/✓/.test(m.td(1, 'listening').textContent) && m.tong(1).value === '40', 'vừa lưu: ✓ và tổng cùng hiện');
      await m.g.go(m.so(2), chu); await m.g.bam('Hoàn tác'); await m.g.yen(40);
      bang([m.goi, m.so(1).value, m.so(2).value], [can, '25', chu], `gõ ${chu}`);
      if (chu === '99') bang(m.loi(), ['Từ 0 đến 40'], 'chữ sai');
      await m.g.het();
    }
  });
  await checkAsync('78e-7 · chấm trùng vẫn hỏi ngay dưới hàng; Giữ điểm thì không ghi đè', async () => {
    const m = await mo([{}, { listening: { d: 20 } }], { tra: () => ({ ma: 409, than: { error: 'Người khác vừa chấm 26', message: 'Người khác vừa chấm 26', details: { canXacNhan: true, ma: 'cham-trung', chamTrung: true, nut: 'Ghi đè', khong: 'Giữ điểm' } } }) });
    await m.g.go(m.so(1), '30'); await m.phim('Enter'); await m.g.yen(20);
    assert(m.g.go1('[role="alertdialog"]'), 'phải có câu hỏi'); await m.g.bam('Giữ điểm'); await m.g.yen(20);
    bang([m.goi, m.so(1).value, !!m.g.go1('[role="alertdialog"]')], [['1L 30/40'], '', false], 'Giữ điểm'); await m.g.het();
  });

  // ---------------------------------------------------------------- Chữ trong lưới
  await checkAsync('78e-8 · dưới ô không còn chữ: HV đã vắng một lần có chữ mờ "vắng" trong ô, tuần vắng và hạn chấm ở rê chuột; tuần vắng ghi "Vắng", bấm vào gõ được như cũ', async () => {
    const m = await mo([{ listening: { vang: 'lan1', qua: true }, reading: { vang: 'tuan-nay' } }, { listening: { d: 20 }, reading: { d: 30, tuan: TRUOC } }, { listening: { vang: 'lan1', ra: 'khong-du-thi' }, reading: { huy: true } }], { tuan: TUAN });
    const than = m.g.doc.body.querySelectorAll('td[data-kn]').map((x: any) => x.textContent.replace(/[⋯•]/g, ''));
    bang(than, ['/', 'Vắng', '/', '/', '/', 'Đã huỷ'], 'chữ trên mặt ô');
    assert(m.so(1).getAttribute('placeholder') === 'vắng' && !m.so(2).getAttribute('placeholder'), 'chữ mờ');
    assert(/Vắng W4 DEC/.test(m.so(1).getAttribute('title')) && /29\/12/.test(m.so(1).getAttribute('title')), m.so(1).getAttribute('title'));
    assert(/W4 DEC/.test(m.so(2, 'reading').getAttribute('title')), m.so(2, 'reading').getAttribute('title'));
    m.so(1).focus(); await m.g.yen(); bang(m.td(1, 'listening').querySelector('.nut-vang').textContent, 'Vắng', 'còn dời được');
    m.so(3).focus(); await m.g.yen(); bang(m.td(3, 'listening').querySelector('.nut-vang').textContent, 'Vắng → huỷ', 'lần này là huỷ');
    await m.g.bam(/^Vắng|: Vắng/, 0); await m.g.yen(); assert(m.so(1, 'reading')?.value === '-', 'bấm "Vắng" mở ô đang mang dấu');
    await m.g.go(m.so(1, 'reading'), ''); await m.phim('Enter'); await m.g.yen(20); bang(m.goi, ['1R vắng=false'], 'xoá dấu = bỏ vắng');
    await m.g.het();
  });
  await checkAsync('78e-8b · ô chỉ đọc của tuần vắng cũng ghi "Vắng" như ô sửa được, không ghi "-"', async () => {
    const m = await mo([{ reading: { vang: 'tuan-nay', chiDoc: true } }, { reading: { vang: 'tuan-nay' } }], { tuan: TUAN });
    bang([1, 2].map((i) => m.td(i, 'reading').textContent.replace(/[⋯•]/g, '').trim()), ['Vắng', 'Vắng'], 'chữ trên mặt ô');
    assert(!m.td(1, 'reading').querySelector('input, .o-chu[type]'), 'ô chỉ đọc không bấm vào gõ được');
    await m.g.het();
  });
  await checkAsync('78e-9 · ghi vắng: gõ "-" rồi Enter, ô thành "Vắng" có ✓ Hoàn tác ngay cạnh', async () => {
    const m = await mo([{}, { listening: { d: 20 } }], { tuan: TUAN });
    await m.g.go(m.so(1), '-'); await m.phim('Enter'); await m.g.yen(20);
    const o = m.td(1, 'listening'); assert(/Vắng/.test(o.textContent) && /✓/.test(o.textContent) && !m.so(1), o.textContent); bang([m.goi, m.dung()], [['1L vắng=true'], '2L'], 'gửi và con trỏ');
    await m.g.bam('Hoàn tác'); await m.g.yen(20); bang(m.goi[1], '1L vắng=false', 'Hoàn tác'); await m.g.het();
  });
  await checkAsync('78e-10 · cột Kết quả "1/2 môn đạt", không Case, không "còn … chưa chấm", giống nhau ở trang Test và panel việc; màu chỉ khi đủ môn', async () => {
    const kho: Kho = [{ listening: { d: 30 } }, { listening: { d: 30 }, reading: { d: 30 } }, { listening: { d: 12 }, reading: { d: 25 } }, { listening: { d: 30 }, reading: { d: 12 } }, { listening: { d: 12 } }, {}];
    const can = [['1/2 môn đạt', 'cho'], ['2/2 môn đạt', 'ok'], ['0/2 môn đạt', 'danger'], ['1/2 môn đạt', 'muted'], ['0/2 môn đạt', 'cho'], ['-', null]];
    for (const panel of [false, true]) {
      const m = await mo(kho.map((x) => ({ ...x })), { panel });
      for (const [i, [chu, mau]] of can.entries()) {
        const o = m.g.go1(`tr[data-hv="${100 + i}"]`).querySelectorAll('td').pop(), v = o.querySelector('[data-muc]');
        bang([(v ?? o).textContent.replace('–', '-').trim(), v?.getAttribute('data-muc') ?? null], [chu, mau], `${panel ? 'panel' : 'Test'}, HV ${i + 1}`);
        assert(!/Case|chưa chấm|quá hạn/.test(o.textContent), o.textContent);
      }
      assert(!/\/40/.test(m.g.go1('thead').textContent), 'đầu cột không còn "/40"');
      await m.g.het();
    }
    const g = await moDomGia(NGUON), r = (d: any, them: any) => ({ row: { ...hang(d, 0), ...them }, sheet: phieu([d]) }), v = () => g.doc.body.querySelector('[data-muc]');
    await g.ve('KetQua', { ...r({ listening: { d: 24 }, reading: { d: 30 } }, { kind: 'final' }), luoi: true }); bang([v().textContent, v().getAttribute('data-muc')], [X.chuPhanTram(67.5), 'muted'], 'Final đủ môn');
    await g.ve('KetQua', { ...r({ listening: { d: 24 } }, { kind: 'final' }), luoi: true }); assert(!v() && /–|-/.test(g.chu()), `Final thiếu môn: ${g.chu()}`);
    await g.het();
  });

  // ---------------------------------------------------------------- Giữ như nay
  await checkAsync('78e-11 · bản điện thoại và ô chỉ đọc giữ như cũ; điện thoại vẫn Tab qua ô tổng, "/" là chữ sai như trước', async () => {
    const g = await moDomGia(NGUON), cell = { diem: 30, tong: 38, dau: false, tuanDoiTu: null, tuanHienTai: 'W5 DEC', vang: null };
    const ve = (p: any) => g.ve('ODiemThuong', { key: Math.random(), cell, tongCot: 40, canEdit: true, onSave: async () => true, onDau: async () => true, tenMon: 'L', ...p });
    await ve({ lon: true }); const [a, b] = g.doc.body.querySelectorAll('input');
    assert(!lop(b).includes('o-tong') && b.getAttribute('tabindex') !== '-1' && /h-11/.test(b.getAttribute('class')), b.getAttribute('class'));
    const e = await g.phat(a, 'keydown', { key: '/' }); assert(!e.defaultPrevented, 'điện thoại không đổi phím');
    await ve({ canEdit: false }); assert(!g.go1('input') && /30/.test(g.chu()) && /38/.test(g.chu()), g.chu()); await g.het();
  });
  check('78e-12 · khung: ô tổng giữ sẵn 38 px, câu lỗi và "✓ Hoàn tác" nằm ngoài luồng nên hàng không xê dịch; Vắng và lỗi ở ô điểm mới che tổng', () => {
    const css = readFileSync('web/src/index.css', 'utf8');
    assert(/\.o-hai-so > \.o-tong \{[^}]*width: 38px/.test(css), 'bề rộng ô tổng');
    assert(/\.luoi-thuong \.o-cap > \[role='alert'\] \{[^}]*position: absolute/.test(css) && /\.o-canh \{ position: absolute/.test(css), 'ngoài luồng');
    assert(!/che-tong/.test(css), 'luật che tổng cũ đã bỏ');
  });
}
