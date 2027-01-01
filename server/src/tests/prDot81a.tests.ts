/**
 * PHÉP KIỂM ĐỢT 81a (N598; `docs/superpowers/specs/2027-01-01-dot-81/ke-hoach.md`, số ca = số mục): lưới chấm lớp thường sau lượt bấm thử. Phần máy chủ chạy trên lớp
 * demo rồi trả lại nguyên; phần lưới và danh sách quá 30 ngày vẽ bằng DOM giả, máy chủ giả. Tên HV trong phần DOM là tên giả.
 */
import { readFileSync } from 'node:fs';
import { moDomGia } from './domGia.ts';
import { TRAN_TONG_CAU } from './tocDoDuong.ts';

export async function runPrDot81aTests({ check, checkAsync, assert, conn, P, classId }: any) {
  console.log('\nĐợt 81a · Lưới chấm lớp thường sau bấm thử');
  const X: any = await import('../../../shared/domain/index.ts'), regular: any = await import('../normal/regular.ts');
  const { migratePrDot81a }: any = await import('../migrate/prDot81a.ts'), { xoaNho, chayTrongRequest, soCauSql }: any = await import('../platform/nguCanhRequest.ts');
  const json = (x: unknown) => JSON.stringify(x);
  const bang = (co: unknown, can: unknown, ten = '') => assert(json(co) === json(can), `${ten}: có ${json(co)}, cần ${json(can)}`);
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const lam = <T>(fn: () => T): T => { xoaNho(); try { return fn(); } finally { xoaNho(); } };
  const ma = (fn: () => unknown): number => { try { lam(fn); return 200; } catch (e: any) { return e?.status ?? -1; } };
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };

  // ---------------------------------------------------------------- Máy chủ
  const LOP = classId('MB FOU 12') as number, QL = P.mbManager;
  const luoi = (bai?: string, p = QL) => lam(() => regular.regularSheet(p, LOP, bai)) as any;
  check('81a-1a · chưa ai gõ tổng: số hay gặp nhất; hai đề bằng số HV thì giữ số có bài chấm sớm hơn, không lấy số lớn hơn', () => {
    const d = (tong: number | null, luc: string | null) => ({ tong, luc });
    bang(X.tongHayGap([d(25, '2026-09-01'), d(25, '2026-09-04'), d(38, '2026-09-02'), d(38, '2026-09-03')]), 25, 'bằng nhau');
    bang(X.tongHayGap([d(38, '2026-09-02'), d(38, '2026-09-03'), d(25, '2026-09-04'), d(25, '2026-09-05')]), 38, 'đảo lại');
    bang(X.tongHayGap([d(38, '2026-09-02'), d(25, null)]), 25, 'dòng cũ không ghi lúc chấm là có trước');
    bang([X.tongHayGap([d(25, 'a'), d(38, 'b'), d(38, 'c')]), X.tongHayGap([d(null, null)]), X.tongHayGap([])], [38, null, null], 'nhiều hơn thắng; cột trống');
  });
  check('81a-1b · tổng GV gõ: máy chủ nhớ theo bài và môn, tải lại và người khác mở đều thấy, bài khác không dính; bỏ nhớ được; có nhật ký; không đổi điểm nào', thu(() => {
    const bai = luoi().rows[0].kind as string, k = luoi(bai).programme.skills[0] as string;
    const diem = () => json(all('SELECT attempt_id, skill, raw_score, raw_total, entered_at FROM assessment_scores ORDER BY id')), truoc = diem();
    const nk = () => all(`SELECT COUNT(*) n FROM audit_logs WHERE action = 'regular.tong_cau'`)[0].n as number, n0 = nk();
    bang(luoi(bai).tongCau, {}, 'chưa gõ');
    bang(lam(() => regular.luuTongCau(QL, LOP, { bai, skill: k, tong: 33 })), { truoc: null }, 'lần đầu'); bang(lam(() => regular.luuTongCau(QL, LOP, { bai, skill: k, tong: 35 })), { truoc: 33 }, 'lần hai');
    bang([luoi(bai).tongCau, luoi(bai, P.admin).tongCau], [{ [bai]: { [k]: 35 } }, { [bai]: { [k]: 35 } }], 'người khác mở');
    lam(() => regular.luuTongCau(QL, LOP, { bai, skill: k, tong: 35 })); bang(nk() - n0, 2, 'nhật ký, gõ lại số cũ thì không ghi');
    lam(() => regular.luuTongCau(QL, LOP, { bai, skill: k, tong: null })); bang(luoi(bai).tongCau, {}, 'bỏ nhớ'); bang(diem() === truoc, true, 'điểm đã lưu giữ nguyên');
  }));
  check('81a-1c · quyền ghi tổng = nhập được điểm môn đó ở bài đó, máy chủ hỏi chính lưới: GV môn khác, người ngoài lớp bị từ chối; quyền, số, bài, môn sai đều không ghi', thu(() => {
    const bai = luoi().rows[0].kind as string, mon = luoi(bai).programme.skills as string[];
    for (const p of [P.normalSubjectTeacher, P.mbManager, P.admin]) for (const k of mon) {
      let duoc = false; try { duoc = luoi(bai, p).rows.some((r: any) => r.skillSchedule.find((s: any) => s.skill === k)?.canEdit); } catch { /* không mở được lớp */ }
      bang(ma(() => regular.luuTongCau(p, LOP, { bai, skill: k, tong: 31 })) === 200, duoc, `người ${p.userId}, môn ${k}`);
    }
    conn.exec('DELETE FROM tong_cau_lop');
    for (const tong of [0, -3, 1000, 2.5, '25', 'abc']) bang(ma(() => regular.luuTongCau(QL, LOP, { bai, skill: mon[0], tong })), 400, `tổng ${tong}`);
    bang(ma(() => regular.luuTongCau(QL, LOP, { bai: 'mock', skill: mon[0], tong: 30 })), 400, 'bài lạ'); bang(ma(() => regular.luuTongCau(QL, LOP, { bai, skill: 'khong-co', tong: 30 })), 403, 'môn lạ');
    bang(all('SELECT * FROM tong_cau_lop'), [], 'không ghi gì');
  }));
  check('81a-1d · migrate chỉ thêm một bảng trống, chạy lần hai không đổi, cùng hình với schema.sql; xoá lớp trống thì dòng đi theo', thu(() => {
    const hinh = () => json(all(`SELECT name, type, "notnull", pk FROM pragma_table_info('tong_cau_lop')`)), goc = hinh(), a: string[] = [];
    migratePrDot81a(conn, a); bang(a, [], 'đã có bảng'); conn.exec('DROP TABLE tong_cau_lop'); migratePrDot81a(conn, a); migratePrDot81a(conn, a);
    bang([a.length, hinh(), all('SELECT COUNT(*) n FROM tong_cau_lop')[0].n], [1, goc, 0], 'chạy lại');
    assert(readFileSync('server/src/classes/xoaKetThucLop.ts', 'utf8').includes('DELETE FROM tong_cau_lop WHERE class_id = ?'), 'xoá lớp');
  }));
  const dem = (method: string, fn: () => unknown) => { xoaNho(); let n = 0; chayTrongRequest({ method } as any, () => { const d = soCauSql(); fn(); n = soCauSql() - d; }); return n; };
  check(`81a-1e · tổng đi kèm gói lưới, không thêm câu SQL khi mở; một lần lưu tổng không quá ${TRAN_TONG_CAU.luu} câu; hỏi tổng cho danh sách quá 30 ngày thêm không quá ${TRAN_TONG_CAU.them30} câu`, thu(() => {
    const s = luoi(), bai = s.rows[0].kind, k = luoi(bai).programme.skills[0], mo = () => dem('GET', () => regular.regularSheet(QL, LOP)), n0 = mo();
    const luu = dem('PUT', () => regular.luuTongCau(QL, LOP, { bai, skill: k, tong: 30 })); bang(mo(), n0, 'mở lưới');
    const mot = (t: boolean) => dem('GET', () => regular.regularAttemptDetail(QL, s.rows[0].attemptId, t)), them = mot(true) - mot(false); console.log(`    đo: mở lưới ${n0} câu, lưu tổng ${luu} câu, danh sách quá 30 ngày thêm ${them} câu`);
    assert(luu <= TRAN_TONG_CAU.luu && them <= TRAN_TONG_CAU.them30, `lưu ${luu}, thêm ${them}`);
  }));
  const moi = () => { const s = luoi(); for (const r of s.rows) for (const m of r.skillSchedule) if (m.canEdit && r.result.skills.find((x: any) => x.skill === m.skill)?.score == null && m.progress !== 'upcoming' && !m.noShow && m.sitStatus !== 'cancelled') return { r, k: m.skill as string }; throw new Error('dựng: không có ô trống'); };
  check('81a-2b · máy chủ từ chối tổng quá 999 ở ô điểm; số cũ đã lưu quá 999 thì vẫn sửa được điểm', thu(() => {
    const { r, k } = moi(); bang([ma(() => regular.saveRegularScore(QL, r.attemptId, k, { score: 20, total: 1000 })), ma(() => regular.saveRegularScore(QL, r.attemptId, k, { score: 20, total: 999 }))], [400, 200], 'tổng mới');
    conn.prepare('UPDATE assessment_scores SET raw_total = 1200 WHERE attempt_id = ? AND skill = ?').run(r.attemptId, k); bang(ma(() => regular.saveRegularScore(QL, r.attemptId, k, { score: 21, total: 1200 })), 200, 'số cũ');
  }));
  check('81a-5b · trang một lượt: có `tongLop` khi danh sách quá 30 ngày hỏi, cùng số với lưới (đã gõ, hoặc hay gặp nhất)', thu(() => {
    const { r, k } = moi(), lop = () => (lam(() => regular.regularAttemptDetail(QL, r.attemptId, true)) as any).tongLop[k];
    const s = luoi(r.kind), hay = X.tongHayGap(s.rows.map((x: any) => ({ tong: x.result.skills.find((y: any) => y.skill === k)?.total ?? null, luc: x.skillSchedule.find((y: any) => y.skill === k)?.nhapLuc ?? null })));
    bang(lop(), hay, 'chưa gõ'); lam(() => regular.luuTongCau(QL, LOP, { bai: r.kind, skill: k, tong: 37 })); bang(lop(), 37, 'đã gõ');
    bang('tongLop' in (lam(() => regular.regularAttemptDetail(QL, r.attemptId)) as any), false, 'trang lượt không đọc thừa');
  }));
  check('81a-6b · huỷ tay một môn từng vắng: máy chủ không ghi là huỷ vì vắng; huỷ do vắng thì có', thu(() => {
    const { r, k } = moi(), o = () => luoi().rows.find((x: any) => x.attemptId === r.attemptId).skillSchedule.find((x: any) => x.skill === k);
    const dat = (huy: number) => conn.prepare(`UPDATE attempt_skills SET sit_status = 'cancelled', huy_vang = ? WHERE attempt_id = ? AND skill = ?`).run(huy, r.attemptId, k);
    dat(2); bang([o().huyVang, o().huyTay], [false, true], 'huỷ tay'); dat(1); bang(o().huyVang, true, 'vắng');
  }));
  check('81a-13 · việc Nhập điểm ở Công việc: L, R, W thi tuần này chờ hết tuần, Speaking có ngay (luật 39a-2, giữ nguyên)', () => {
    const v = (skill: string, nay: string) => X.vaoChamTest({ skill, weekStart: '2026-09-14', overdue: false }, nay);
    bang([v('listening', '2026-09-14'), v('speaking', '2026-09-14'), v('listening', '2026-09-21')], [false, true, true], 'lớp PET, L và S cùng tuần W3 SEP');
  });

  // ---------------------------------------------------------------- Lưới trên DOM giả
  const NAY = '2026-12-30', TUAN = '2026-12-28', TRUOC = '2026-12-21';
  const NGUON = `
    import { useState } from 'react';
    import { LuoiThuong, KetQua } from './modules/cham/LuoiThuong.tsx';
    import { PanelQuaHan30 } from './modules/cham/PanelQuaHan30.tsx';
    import { HangLuoiCtx } from './modules/fasttrack/ScoreEntry.tsx';
    import { OTrongPanel } from './ui/LuoiTrongPanel.tsx';
    export { KetQua, PanelQuaHan30 };
    export function Luoi({ lay, panel, tuan }) { const [, dat] = useState(0); const ve = () => dat((n) => n + 1);
      return <HangLuoiCtx.Provider value={{ lop: 1, thay: () => { ve(); return true; } }}><OTrongPanel.Provider value={!!panel}><LuoiThuong data={lay()} onReload={ve} tuanDangXem={tuan} anNutTao /></OTrongPanel.Provider></HangLuoiCtx.Provider>; }`;
  type O = { d?: number | null; t?: number; luc?: string; vang?: boolean; huy?: 'tay' | 'vang'; tungVang?: boolean; tuan?: string; dauCu?: boolean; chiDoc?: boolean };
  type Kho = Record<string, O>[];
  const MON = ['listening', 'reading'];
  const hang = (os: Record<string, O>, i: number) => {
    const o = (k: string) => os[k] ?? {}, diem = MON.map((k) => ({ skill: k, label: k, score: o(k).d ?? null, total: o(k).d == null ? null : o(k).t ?? 40, ratio: o(k).d == null ? null : o(k).d! / (o(k).t ?? 40), outcome: o(k).d == null ? 'missing' : 'pass' }));
    const tinh = diem.filter((s) => !o(s.skill).huy), co = tinh.filter((s) => s.score !== null);
    return { attemptId: 10 + i, kind: 'progress', kindLabel: 'Progress Test', studentId: 100 + i, studentName: `Học Viên ${i + 1}`, dob: null, studentCode: '', studentStatus: 'active', periodCode: null, status: 'open', deadline: null, overdue: false,
      skillSchedule: MON.map((k) => ({ skill: k, label: k, periodCode: null, weekRange: null, weekStart: o(k).dauCu ? '2027-01-04' : o(k).vang ? '2027-01-04' : o(k).tuan ?? TUAN, deadline: '2026-12-29', progress: o(k).huy ? 'cancelled' : 'due', sitStatus: o(k).huy ? 'cancelled' : 'scheduled', overdue: false,
        noShow: !!(o(k).vang || o(k).dauCu || o(k).tungVang), movedFrom: null, movedFromStart: o(k).vang || o(k).dauCu ? TUAN : o(k).tungVang ? TRUOC : null, canEdit: !o(k).chiDoc, goDau: !!(o(k).vang || o(k).dauCu),
        huyTay: !!o(k).huy, huyVang: o(k).huy === 'vang', nhapLuc: o(k).luc ?? null, nhanXetDuoc: true, vangRa: o(k).d == null && !o(k).huy ? { kq: 'doi', tuanMoi: '2027-01-04' } : undefined })),
      result: { skills: diem, scored: co.length, required: tinh.length, complete: false, failedCount: 0, sosLevel: null, passThreshold: 0.7, mocNguong: null, tyLeTong: null, daHuy: MON.filter((k) => o(k).huy) }, cases: [], caseId: null, caseStatus: null, caseLevel: null };
  };
  const mo = async (kho: Kho, o: { panel?: boolean; tuan?: string | null; tra?: (u: string, b: any) => any; nho?: Record<string, number> } = {}) => {
    const goi: string[] = [], nho: Record<string, number> = { ...o.nho }, dao: [number, string, O][] = [];
    const phieu = () => ({ class: { id: 1, code: 'LỚP MẪU', branchName: '', startDate: null }, programme: { code: 'BE', name: '', weeks: 12, skills: MON, checkpoints: [] }, skillLabels: {}, editableSkills: MON, canPlan: true, laGvcn: true, diem: true, han: false, passThreshold: 0.7,
      tongCau: { progress: { ...nho } }, rows: kho.map(hang), today: NAY });
    const g = await moDomGia(NGUON, { api: async (m, u, b) => {
      if (m === 'GET') return null;
      const rieng = o.tra?.(u, b);
      if (u.endsWith('/tong-cau')) { goi.push(`tổng ${b.bai} ${b.skill[0].toUpperCase()} ${b.tong}`); if (rieng) return rieng; const truoc = nho[b.skill] ?? null; if (b.tong === null) delete nho[b.skill]; else nho[b.skill] = b.tong; return { truoc }; }
      if (u === '/diem/hoan-tac') { const [i, k, cu] = dao[b.dao - 1]; kho[i] = { ...kho[i], [k]: cu }; return { score: null }; }
      const [, a, k] = /attempts\/(\d+)\/scores\/(\w+)/.exec(u)!, i = Number(a) - 10, cu = kho[i][k] ?? {};
      goi.push(`${i + 1}${k[0].toUpperCase()} ${'noShow' in b ? `vắng=${b.noShow}` : `${b.score}/${b.total}`}`); if (rieng) return rieng;
      if ('noShow' in b) { kho[i] = { ...kho[i], [k]: b.noShow ? { vang: true } : { d: cu.d, t: cu.t } }; return { moved: true, tuanMoi: 'W1 JAN', hang: {} }; }
      kho[i] = { ...kho[i], [k]: { d: b.score, t: b.total, luc: '2026-12-30T10' } }; if (cu.d == null) return { hang: {} };
      dao.push([i, k, cu]); return { hang: {}, dao: dao.length };
    } });
    await g.ve('Luoi', { lay: phieu, panel: o.panel, tuan: o.tuan === undefined ? null : o.tuan });
    const td = (hv: number, k = 'listening') => g.go1(`tr[data-hv="${99 + hv}"]`).querySelector(`td[data-kn="${k}"]`);
    const so = (hv: number, k = 'listening') => td(hv, k).querySelectorAll('input')[0], tong = (hv: number, k = 'listening') => td(hv, k).querySelectorAll('input')[1];
    const oTong = (k = 'listening') => g.go1(`[data-tong="${k}"]`) ?? g.doc.body.querySelectorAll('input').find((x: any) => /Tổng số câu chung/.test(x.getAttribute('aria-label') ?? '') && !x.closest('td'));
    const noi = () => { const x = g.doc.activeElement, c = x.closest?.('td[data-kn]'), h = x.closest?.('tr[data-hv]'); return !x.isConnected || x === g.doc.body ? 'mất' : c ? `${Number(h.getAttribute('data-hv')) - 99}${c.getAttribute('data-kn')[0].toUpperCase()} ${x.nodeName}` : x.getAttribute('data-tong') ? `tổng ${x.getAttribute('data-tong')[0].toUpperCase()}` : x.nodeName; };
    const phim = (key: string, them: any = {}) => g.phat(g.doc.activeElement, 'keydown', { key, ...them });
    return { g, goi, nho, td, so, tong, oTong, noi, phim, loi: () => g.doc.body.querySelectorAll('.o-cap [role="alert"], .tong-bao [role="alert"]').map((x: any) => x.textContent) };
  };

  await checkAsync('81a-1 · cột đang /25, đến HV thứ tư làm đề 38: cả cột vẫn 25. GV gõ 30 ở "Tổng số câu": ô trống thành 30, máy chủ nhận đúng bài và môn; mở lại vẫn 30 dù điểm đã lưu là 25, 38', async () => {
    const kho: Kho = [{ listening: { d: 20, t: 25, luc: '1' } }, { listening: { d: 20, t: 25, luc: '2' } }, { listening: { d: 30, t: 38, luc: '3' } }, { listening: { d: 30, t: 38, luc: '4' } }, {}];
    const m = await mo(kho); bang([m.oTong().value, m.tong(5).value], ['25', '25'], 'hai đề bằng nhau');
    await m.g.go(m.oTong(), '30'); await m.phim('Enter'); await m.g.yen(10); bang([m.goi, m.tong(5).value, m.oTong().value], [['tổng progress L 30'], '30', '30'], 'gõ 30');
    await m.g.het(); const r = await mo(kho, { nho: m.nho }); bang([r.oTong().value, r.tong(5).value, r.tong(1).value], ['30', '30', '25'], 'mở lại'); await r.g.het();
    const t = await mo([{}, {}]); await t.g.go(t.tong(1), '27'); await t.g.go(t.so(1), '20'); await t.phim('Enter'); await t.g.yen(20); bang([t.goi, t.tong(2).value], [['1L 20/27'], '27'], 'HV đầu tiên của cột trống đặt tổng'); await t.g.het();
  });
  await checkAsync('81a-2 · ô tổng: đang gõ thì lưới chưa đổi; Enter hay rời ô mới nhận; Esc bỏ; 0, chữ, bốn chữ số báo tại ô và không nhận; "✓ Đã lưu · Hoàn tác" trả số cũ', async () => {
    const m = await mo([{ listening: { d: 20, t: 25 } }, {}]);
    await m.g.go(m.oTong(), '3'); bang([m.tong(2).value, m.goi], ['25', []], 'đang gõ'); await m.phim('Escape'); bang(m.oTong().value, '25', 'Esc');
    for (const sai of ['0', 'abc', '1000', '-5', '2.5']) { await m.g.go(m.oTong(), sai); await m.phim('Enter'); bang([m.loi(), m.oTong().value, m.oTong().getAttribute('aria-invalid'), m.tong(2).value, m.goi], [['Từ 1 đến 999'], sai, 'true', '25', []], `gõ ${sai}`); }
    await m.g.go(m.oTong(), '30'); m.oTong().blur(); await m.g.yen(10); bang([m.loi(), m.goi, m.tong(2).value], [[], ['tổng progress L 30'], '30'], 'rời ô');
    assert(/✓ Đã lưu/.test(m.g.chu()), 'phải có "✓ Đã lưu"'); await m.g.bam('Hoàn tác'); await m.g.yen(10); bang([m.goi[1], m.tong(2).value, m.noi(), /Đã lưu/.test(m.g.chu())], ['tổng progress L null', '25', 'tổng L', false], 'Hoàn tác');
    await m.g.het();
    const h = await mo([{ listening: { d: 20, t: 25 } }, {}], { tra: (u) => (u.endsWith('/tong-cau') ? { ma: 500, than: { error: 'Máy chủ bận', message: 'Máy chủ bận' } } : null) });
    await h.g.go(h.oTong(), '30'); await h.phim('Enter'); await h.g.yen(20); bang([h.loi().length, h.oTong().value, h.tong(2).value, /Đã lưu/.test(h.g.chu())], [1, '30', '25', false], 'lưu hỏng: giữ số đang gõ, lưới về số cũ, không báo đã lưu'); await h.g.het();
  });
  await checkAsync('81a-3 · ô "Vắng" của tuần cũ khi tuần mới đã có điểm: rê thấy "Đã có 18/20 ở …"; gõ số thì báo tại ô, giữ chữ, Enter đứng lại, không gửi; Esc về "-"; xoá dấu vẫn là bỏ vắng', async () => {
    const m = await mo([{ listening: { d: 18, t: 20, dauCu: true } }, {}], { tuan: TUAN }), CAU = `Đã có 18/20 ở ${X.tuanLich('2027-01-04', NAY)}`;
    const nut = m.td(1).querySelector('button.o-chu'); assert(nut.getAttribute('title').includes(CAU), nut.getAttribute('title')); nut.focus(); await m.g.yen();
    await m.g.go(m.so(1), '25'); bang([m.so(1).value, m.loi()], ['25', [CAU]], 'gõ 25');
    for (const key of ['Enter', 'Tab']) assert((await m.phim(key)).defaultPrevented, `${key} phải đứng lại`); bang([m.noi(), m.so(1).value, m.goi], ['1L INPUT', '25', []], 'đứng lại');
    await m.phim('Escape'); bang([m.so(1).value, m.loi()], ['-', []], 'Esc'); await m.g.go(m.so(1), ''); await m.phim('Enter'); await m.g.yen(20); bang(m.goi, ['1L vắng=false'], 'xoá dấu'); await m.g.het();
  });
  await checkAsync('81a-4 · hộp mở từ ⋯ (Dời lịch, Vắng, Lịch sử) ghi tên HV, lớp, tuần như hộp Nhận xét', async () => {
    for (const muc of [/^Dời lịch/, /^Lịch sử/]) {
      const m = await mo([{}]); await m.g.phat(m.td(1).querySelector('.o-ba button'), 'click');
      const x = m.g.doc.body.querySelectorAll('[role="menuitem"]').find((y: any) => muc.test(y.textContent)); assert(x, `không có mục ${muc}`); await m.g.phat(x, 'click'); await m.g.yen(20);
      const hop = m.g.doc.body.querySelectorAll('[role="dialog"]').map((y: any) => y.textContent).join(' ') || m.g.chu().replace(/^.*?Kết quả/, '');
      assert(hop.includes('Học Viên 1') && hop.includes('LỚP MẪU') && hop.includes(X.tuanLich(TUAN, NAY)), `${muc}: ${hop.slice(0, 200)}`); await m.g.het();
    }
  });
  await checkAsync('81a-6 · môn Huỷ tay (kể cả từng vắng) không ghi "vắng"; huỷ do vắng thì ghi', async () => {
    const g = await moDomGia(NGUON), xem = async (o: O) => { const r = hang({ listening: { d: 30 }, reading: o }, 0); await g.ve('KetQua', { row: r, sheet: { programme: { code: 'BE', skills: MON }, today: NAY, rows: [r] }, luoi: true }); return g.doc.body.querySelectorAll('[title]')[0].getAttribute('title') as string; };
    const tay = await xem({ huy: 'tay' }), tayVang = await xem({ huy: 'tay', tungVang: true }), vang = await xem({ huy: 'vang', tungVang: true });
    assert(/Reading: đã huỷ\./.test(tay) && !/vắng/.test(tay), tay); assert(!/vắng/.test(tayVang), tayVang); assert(/Reading: đã huỷ, vắng 2 lần/.test(vang), vang); await g.het();
  });
  check('81a-7 · câu dưới cặp ô ở cột hẹp không đè vạch hàng: panel nhấc cặp ô lên trong hàng 62, danh sách quá 30 ngày chừa khoảng cách', () => {
    const css = readFileSync('web/src/index.css', 'utf8');
    assert(/\.luoi-thuong-pn \.o-khung:has\(\.o-da-luu, \[role='alert'\]\) \{ top: -7px; \}/.test(css), 'panel'); assert(/\.qh30 \.o-cap > \[role='alert'\] \{ margin-top: 4px; \}/.test(css), 'danh sách quá 30 ngày');
  });
  await checkAsync('81a-14 · N599: chưa chấm đủ môn thì cột Kết quả đếm trên đủ số môn HV phải thi (trừ môn đã huỷ), chữ mờ; chấm đủ thì màu như N597; Final vẫn %', async () => {
    const g = await moDomGia(NGUON), BON = ['listening', 'reading', 'writing', 'speaking'];
    const xem = async (diem: (number | null)[], huy: string[] = [], them: any = {}) => {
      const phai = BON.filter((k) => !huy.includes(k)), skills = phai.map((k, i) => ({ skill: k, label: k, score: diem[i] ?? null, total: diem[i] == null ? null : 40, ratio: diem[i] == null ? null : diem[i]! / 40, outcome: diem[i] == null ? 'missing' : diem[i]! / 40 >= 0.7 ? 'pass' : 'fail' }));
      const scored = skills.filter((s) => s.score !== null).length, goc = hang({}, 0), r = { ...goc, ...them, result: { ...goc.result, skills, scored, required: phai.length, complete: scored === phai.length, failedCount: skills.filter((s) => s.outcome === 'fail').length, daHuy: huy, ...them.result } };
      await g.ve('KetQua', { row: r, sheet: { programme: { code: 'BE', skills: BON }, today: NAY, rows: [r] }, luoi: true });
      const v = g.doc.body.querySelector('[data-muc]'), goi = g.doc.body.querySelectorAll('[title]')[0]?.getAttribute('title') ?? ''; if (v && / môn đạt/.test(v.textContent)) assert(goi.startsWith(v.textContent), `rê chuột khác viên: ${goi}`); return v ? [v.textContent, v.getAttribute('data-muc')] : [g.chu().trim(), null];
    };
    bang(await xem([30]), ['1/4 môn đạt', 'cho'], 'mới một môn'); bang(await xem([30, 12, 30]), ['2/4 môn đạt', 'cho'], 'ba môn'); bang(await xem([30], ['speaking']), ['1/3 môn đạt', 'cho'], 'một môn đã huỷ');
    bang(await xem([30, 30, 30, 30]), ['4/4 môn đạt', 'ok'], 'đủ, đạt hết'); bang(await xem([30, 12, 30, 30]), ['3/4 môn đạt', 'muted'], 'đủ, một môn chưa đạt'); bang(await xem([30, 30, 30], ['speaking']), ['3/3 môn đạt', 'ok'], 'đủ số môn còn lại');
    bang((await xem([]))[1], null, 'chưa chấm môn nào'); bang((await xem([30], [], { kind: 'final' }))[1], null, 'Final chưa đủ môn vẫn "–"');
    assert(/\.kq-vien\[data-muc='cho'\] \{ color: var\(--text-dim\); \}/.test(readFileSync('web/src/index.css', 'utf8')), 'chữ mờ'); await g.het();
  });
  await checkAsync('81a-8 · vừa lưu: đúng một dấu ✓ cho HV đó, không dấu ở góc ô; lưu lỗi thì hộp báo có tên HV', async () => {
    const m = await mo([{ listening: { d: 25 } }, {}]); await m.g.go(m.so(1), '30'); await m.phim('Enter'); await m.g.yen(20);
    bang((m.g.go1('tr[data-hv="100"]').textContent.match(/✓/g) ?? []).length, 1, 'số dấu ✓'); await m.g.go(m.so(2), '20'); await m.phim('Enter'); await m.g.yen(20);
    bang(['100', '101'].map((h) => (m.g.go1(`tr[data-hv="${h}"] td[data-kn="listening"]`).textContent.match(/✓/g) ?? []).length), [0, 1], 'ô cũ hết dấu'); await m.g.het();
    const h = await mo([{}, {}], { tra: () => ({ ma: 500, than: { error: 'Máy chủ bận', message: 'Máy chủ bận' } }) }); await h.g.go(h.so(2), '20'); await h.g.go(h.tong(2), '40'); await h.phim('Enter'); await h.g.yen(20);
    assert(/Listening · Học Viên 2: /.test(h.g.chu()), h.g.chu().slice(-200)); await h.g.het();
  });
  await checkAsync('81a-9 · con trỏ không mất: bấm Vắng, bấm Hoàn tác (vắng và điểm), Enter ở HV cuối, Alt + ↓ rồi Esc đều về ô đó; người dùng đã sang ô khác thì không kéo về', async () => {
    const m = await mo([{}, { listening: { d: 20 } }], { tuan: TUAN }); m.so(1).focus(); await m.g.yen(); await m.g.bam(/Vắng/); await m.g.yen(20);
    bang([m.goi, m.noi()], [['1L vắng=true'], '1L BUTTON'], 'bấm Vắng'); assert(/Hoàn tác/.test(m.td(1).textContent), '"✓ Hoàn tác" còn hiện'); await m.g.bam('Hoàn tác'); await m.g.yen(20); bang([m.goi[1], m.noi()], ['1L vắng=false', '1L INPUT'], 'Hoàn tác vắng');
    await m.g.go(m.so(2), '30'); await m.phim('Enter'); await m.g.yen(20); bang(m.noi(), '2L INPUT', 'Enter ở HV cuối'); await m.g.bam('Hoàn tác'); await m.g.yen(20); bang([m.so(2).value, m.noi()], ['20', '2L INPUT'], 'Hoàn tác điểm');
    m.so(1).focus(); await m.g.yen(); await m.phim('ArrowDown', { altKey: true }); await m.g.yen(); bang(m.g.doc.activeElement.getAttribute('role'), 'menuitem', 'mở ⋯'); await m.phim('Escape'); bang(m.noi(), '1L INPUT', 'Esc'); await m.g.het();
    const r = await mo([{}, { reading: { d: 20 } }], { tuan: TUAN }); r.so(1).focus(); await r.g.yen(); await r.g.bam(/Vắng/); r.so(2, 'reading').focus(); await r.g.yen(20); bang(r.noi(), '2R INPUT', 'đã sang ô khác'); await r.g.het();
  });
  await checkAsync('81a-10 · lưới có ô nhập được: môn của GV khác, ô tuần khác và ⋯ của chúng ngoài đường Tab; lưới chỉ xem giữ như cũ', async () => {
    const tab = (x: any) => [x.getAttribute('tabindex'), x.querySelector('.o-ba button').getAttribute('tabindex')], ten = (x: any) => x.g.doc.body.querySelectorAll('.ten-ho-so').map((a: any) => a.getAttribute('tabindex'));
    const m = await mo([{ reading: { d: 20, chiDoc: true } }, { reading: { chiDoc: true, tuan: '2027-01-11' } }], { tuan: TUAN }); bang([1, 2].map((i) => tab(m.td(i, 'reading'))), [['-1', '-1'], ['-1', '-1']], 'có ô nhập'); assert(m.so(1).getAttribute('tabindex') !== '-1', 'ô của mình'); bang(ten(m), ['-1', '-1'], 'Đợt 85: tên HV, Tab không rời lưới'); await m.g.het();
    const c = { chiDoc: true }, x = await mo([{ listening: c, reading: { d: 20, ...c } }], { tuan: TUAN }); bang(tab(x.td(1, 'reading')), ['0', null], 'chỉ xem'); bang(ten(x), [null], 'chỉ xem: tên HV'); await x.g.het();
  });
  await checkAsync('81a-12 · lần lưu kéo theo việc ngoài ô (máy chủ không cấp `dao`): giữ "✓ Đã lưu", không có Hoàn tác', async () => {
    const m = await mo([{ listening: { d: 30 } }, {}], { tra: (u, b) => (b.score === 10 ? { hang: {}, tuDong: { caseMoi: [1] } } : null) }); await m.g.go(m.so(1), '10'); await m.phim('Enter'); await m.g.yen(20);
    assert(!m.td(1).querySelectorAll('button').some((x: any) => x.textContent === 'Hoàn tác'), m.td(1).textContent); await m.g.het();
  });

  await checkAsync('81a-5, 81a-11 · danh sách quá 30 ngày: ô tổng điền sẵn tổng của lớp; Enter xong tự mở bài kế của mình, bỏ qua bài của người khác; bỏ trống rồi rời ô thì đóng; đã bấm sang dòng khác thì không kéo về', async () => {
    const dong = (i: number, them: any = {}) => ({ attemptId: 20 + i, skill: 'listening', studentId: i, ten: `Học Viên ${i}`, lop: 'LỚP MẪU', classId: 1, luot: 'Progress Test', tuan: TRUOC, ct: 'BE', khung: 'thuong', thuong: true, sua: true, suaLai: true, gv: 'GV A', chung: false, doi: null, ...them });
    const dung = async (ds = [dong(1), dong(2, { sua: false }), dong(3), dong(4)]) => {
      let rows = ds; const goi: string[] = [];
      const g = await moDomGia(NGUON, { api: async (m, u, b) => {
        if (u.startsWith('/cham/qua-30-ngay')) return { n: rows.length, nFt: 0, rows };
        const a = /\/regular\/attempts\/(\d+)/.exec(u); if (!a) return null; const id = Number(a[1]);
        if (m === 'GET') return { programme: { code: 'BE' }, dong: { ...hang({}, 0), attemptId: id }, ...(u.includes('tong=1') ? { tongLop: { listening: 25 } } : {}) };
        goi.push(`${id - 20} ${b.score}/${b.total}`); rows = rows.filter((x) => x.attemptId !== id); return {};
      } });
      await g.ve('PanelQuaHan30', { onDong: () => undefined }); await g.yen(30);
      const o = () => g.doc.body.querySelectorAll('td.phai input'), cua = () => o()[0]?.closest('tr').querySelector('a')?.textContent ?? null;
      return { g, goi, o, cua, phim: (key: string) => g.phat(g.doc.activeElement, 'keydown', { key }) };
    };
    const p = await dung(); await p.g.bam(/chưa chấm/, 0); await p.g.yen(20); bang([p.cua(), p.o()[1].value], ['Học Viên 1', '25'], 'điền sẵn');
    p.o()[0].blur(); await p.g.yen(20); bang(p.o().length, 0, 'bỏ trống rồi rời ô'); await p.g.bam(/chưa chấm/, 0); await p.g.yen(20);
    await p.g.go(p.o()[0], '20'); await p.phim('Enter'); await p.g.yen(40); bang([p.goi, p.cua(), p.g.doc.activeElement === p.o()[0]], [['1 20/25'], 'Học Viên 3', true], 'bài kế');
    await p.g.go(p.o()[0], '21'); await p.phim('Enter'); await p.g.yen(40); await p.g.go(p.o()[0], '22'); await p.phim('Enter'); await p.g.yen(40); bang([p.goi.length, p.o().length], [3, 0], 'hết bài'); await p.g.het();
    assert(/^TD$/.test((await (async () => { const f = await dung([dong(1), dong(5, { thuong: false, khung: 'ft' })]); await f.g.bam(/chưa chấm/, 0); await f.g.yen(20); await f.g.go(f.o()[0], '20'); await f.phim('Enter'); await f.g.yen(40); const a = f.g.doc.activeElement; bang([a.nodeName, a.closest('tr').querySelector('a').textContent], ['BUTTON', 'Học Viên 5'], 'bài kế là MT: con trỏ tới nút'); const cha = a.parentNode.nodeName; await f.g.het(); return cha; })())), 'nút "chưa chấm" phải đứng thẳng trong ô bảng (viền ở `.phai > button`)');
    const q = await dung(); await q.g.bam(/chưa chấm/, 0); await q.g.yen(20); await q.g.go(q.o()[0], '20'); const nut = q.g.doc.body.querySelectorAll('tr')[4].querySelector('button'); await q.phim('Enter'); nut.focus(); await q.g.phat(nut, 'click'); await q.g.yen(40);
    assert(q.g.doc.activeElement.closest('tr')?.textContent.includes('Học Viên 4'), `con trỏ phải ở dòng người dùng vừa bấm: ${q.g.doc.activeElement.closest?.('tr')?.textContent}`); await q.g.het();
  });
}
