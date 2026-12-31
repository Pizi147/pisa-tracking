/**
 * PHÉP KIỂM ĐỢT 75a (N578, mở rộng N409): Báo cáo PH cùng kỳ của nhiều lớp chung một dòng "n lớp" để nhìn; mỗi lớp vẫn mở, viết, lưu, đếm riêng.
 */
import * as D from '../../../shared/domain/index.ts';
import { loadPrincipal } from '../permissions.ts';
import { xoaNho } from '../platform/nguCanhRequest.ts';
import { myWork } from '../worklist/mywork.ts';
import { chuCua, napDanhSach, napVe } from './prDot25d.tests.ts';

export async function runPrDot75aTests(t: { check: any; assert: any; conn: any; TODAY: string; addDays: (d: string, n: number) => string }) {
  const { check, assert, conn, TODAY, addDays } = t;
  console.log('\nĐỢT 75a — Báo cáo PH của nhiều lớp chung một dòng');
  const nhu = (a: unknown, b: unknown, cho: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${cho}:\n      được ${JSON.stringify(a)}\n      mong ${JSON.stringify(b)}`);
  const bc = (lop: number, o: any = {}): any => ({
    key: `bc-ph:7:${lop}:thang:2026-12`, group: 'bao_cao_ph', urgency: 'today', due: TODAY, studentId: null, studentName: `Lớp MB FT ${lop}`, classId: lop, classCode: `MB FT ${lop}`, ownerId: 7, owner: 'Người giữ', mine: true,
    khung: 'ft', contextLabel: 'Báo cáo tháng · Tháng 12', count: 7, hvBc: { du: 3, tong: 10 }, href: '/', actionLabel: 'Viết ›', tieuDe: 'Viết Báo cáo PH', reason: '', ...o,
  });
  const gop = (ds: any[], xong: string[] = []) => D.gopDeHien(ds, (g: string) => g, TODAY, new Set(xong)) as any[];
  const hinh = (ds: any[]) => ds.map((x) => (x.con ? `[${x.con.map((c: any) => c.classId).join(' ')}]` : x.classId));

  check('D75a-1 · cùng kỳ, cùng khoảng hạn, cùng người giữ → một dòng "n lớp"; khác một điều thì tách; một lớp là dòng thường', () => {
    const [g, ...het] = gop([bc(1), bc(2), bc(3)]);
    nhu([hinh([g]), het.length, g.actionLabel, g.gopHien, g.classCode, g.ownerId, D.chuDuTen(D.tenViecDu(g))], [['[1 2 3]'], 0, '3 lớp', true, undefined, 7, 'Báo cáo PH · Tháng 12'], 'dòng gộp');
    const khac: Record<string, any> = { 'kỳ': { contextLabel: 'Báo cáo Progress · W2 DEC' }, 'khoảng hạn': { due: addDays(TODAY, 21), urgency: 'normal' }, 'quá hạn': { due: addDays(TODAY, -1), urgency: 'overdue' }, 'người giữ': { ownerId: 8 }, 'Khẩn': { khan: true } };
    nhu(Object.entries(khac).filter(([, o]) => gop([bc(1), bc(2, o)]).length !== 2).map(([k]) => k), [], 'phải tách');
    assert(!/\s/.test(g.key), `khoá nhóm thành id / aria-controls, không được có khoảng trắng: ${g.key}`);
    const mot = bc(1); assert(gop([mot])[0] === mot, 'một lớp giữ nguyên dòng');
    nhu(hinh(gop([bc(1), bc(1, { key: 'bc-ph:7:1:them:4' })])), [1, 1], 'hai kỳ của MỘT lớp không thành "2 lớp"');
  });

  check('D75a-2 · đếm từng lớp như khi chưa chung dòng; lớp vừa viết xong nằm cuối nhóm, không tính vào "n lớp"', () => {
    const ds = [bc(1), bc(2), bc(3)];
    nhu([D.donViDem(gop(ds)).length, D.demDongViec(gop(ds)).n], [3, D.demDongViec(ds).n], 'số việc');
    const [g] = gop(ds, [ds[0].key]);
    nhu([hinh([g]), g.actionLabel], [['[2 3 1]'], '2 lớp'], 'xong lớp đầu');
  });

  check('D75a-3 · máy chủ gửi số HV đã viết đủ của từng lớp, mọi người của dữ liệu mẫu; mỗi việc có mặt đúng một lần sau khi gộp', () => {
    let co = 0, nhom = 0; const lech: string[] = [];
    for (const { id } of conn.prepare(`SELECT id FROM users WHERE status = 'active' AND deleted_at IS NULL`).all() as { id: number }[]) {
      let items: any[]; try { xoaNho(); items = (myWork(loadPrincipal(id), {}) as any).items ?? []; } catch { continue; }
      const ds = items.filter((x) => x.group === 'bao_cao_ph'); co += ds.length;
      for (const x of ds) if (!x.hvBc || x.hvBc.tong - x.hvBc.du !== x.count || x.hvBc.du < 0) lech.push(`${x.key} ${JSON.stringify(x.hvBc)}`);
      const ra = gop(ds); nhom += ra.filter((x) => x.gopHien).length;
      nhu(ra.flatMap((x) => (x.gopHien ? x.con : [x])).map((x: any) => x.key).sort(), ds.map((x) => x.key).sort(), `người ${id}`);
    }
    nhu(lech, [], 'lệch'); assert(co > 0 && nhom > 0, `phép so rỗng: ${co} việc, ${nhom} nhóm`);
  });

  const ve = await napDanhSach();
  const veDs = (items: any[], mo: boolean, xong: string[] = []) => chuCua(ve({ muc: [{ key: 'han-hom-nay', label: 'Hôm nay', items }], dem: new Map([['han-hom-nay', { n: 3, quaHan: 0, ganHan: 3 }]]), soHien: 50, onOpen() {}, chon: null, xong: new Set(xong),
    moTrang: () => false, moCaDong: () => false, theoDoi: () => false, nhomXo: { mo: () => mo, dat() {} } }));
  check('D75a-4 · Công việc: gập ghi "2 lớp · Báo cáo PH · Tháng 12"; xổ ra từng lớp ghi mã lớp và "3/10 HV", không lặp tên việc; lớp đứng riêng cũng ghi "3/10 HV"', () => {
    const ds = gop([bc(1), bc(2, { hvBc: { du: 0, tong: 5 } })]), dong = veDs(ds, false), xo = veDs(ds, true);
    assert(/2 lớp\s+Báo cáo PH\s+Tháng 12/.test(dong) && !dong.includes('MB FT 1'), `gập: ${dong}`);
    assert(/MB FT 1\s+3\/10 HV/.test(xo) && /MB FT 2\s+0\/5 HV/.test(xo) && xo.split('Báo cáo PH').length === 2, `xổ: ${xo}`);
    assert(/MB FT 1\s+3\/10 HV/.test(veDs([bc(1)], false)), 'một lớp');
    const vaiHv = veDs([bc(1, { tenHv: ['Trần Thử Mẫu'], count: 1, hvBc: { du: 0, tong: 1 } })], false);
    assert(/MB FT 1\s+(Trần )?Thử Mẫu/.test(vaiHv), `một HV vẫn ghi tên: ${vaiHv}`);
    const vua = [bc(1), bc(2)], trong = veDs(gop(vua, [vua[0].key]), true, [vua[0].key]);
    assert(/MB FT 1\s+(✓ )?10\/10 HV/.test(trong) && /MB FT 2\s+3\/10 HV/.test(trong), `vừa xong, trong nhóm: ${trong}`);
    assert(/MB FT 1\s+(✓ )?10\/10 HV/.test(veDs([bc(1)], false, [bc(1).key])), 'vừa xong, đứng riêng');
  });

  check('D75a-5 · Nhắc việc: cùng một dòng "n lớp" như Công việc, số ở mục vẫn đếm từng lớp', () => {
    const ds = [bc(1), bc(2), bc(3, { contextLabel: 'Báo cáo Progress · W2 DEC' })];
    const [g] = D.gomNhacViec(ds, TODAY) as any[];
    nhu([g.ten, hinh(g.ds), D.demNhacViec('nay', ds)], ['Báo cáo PH', ['[1 2]', 3], 3], 'gom');
    nhu([D.dongNhac(g.ds[0]), D.dongNhac(bc(1))], [{ lop: '2 lớp', chu: 'Tháng 12', ten: [] }, { lop: 'MB FT 1', chu: '3/10 HV', ten: [] }], 'chữ của dòng');
    nhu(D.dongNhac(bc(1), true).chu, '10/10 HV', 'vừa xong');
    nhu(hinh((D.gomNhacViec(ds, TODAY, new Set([ds[0].key])) as any[])[0].ds), ['[2 1]', 3], 'lớp vừa xong xuống cuối nhóm');
  });

  const nv = await napVe('NhacViec', 'platform', 'NhomNhac');
  check('D75a-6 · khung Nhắc việc: gập ghi "2 lớp · Tháng 12", nút có aria-expanded; xổ ra từng lớp có "3/10 HV", mở đúng việc của lớp; vừa xong ghi "10/10 HV ✓ Xong"', () => {
    const ds = [bc(1), bc(2)], ve1 = (xo: boolean, xong: string[] = [], muc = 'nay') => { const [g] = D.gomNhacViec(ds, TODAY, new Set(xong)) as any[]; return nv.ve({ ds: g.ds, loai: g.ten, muc, chon: null, xong: new Set(xong), xo: new Set(xo ? [`${muc}:${g.ds[0].key}`] : []), onXo() {}, onMo() {}, onDi() {} }) as string; };
    const gap = ve1(false), mo = ve1(true);
    assert(/2 lớp\s+Tháng 12/.test(chuCua(gap)) && !gap.includes('MB FT 1') && /aria-expanded="false"/.test(gap) && !gap.includes('aria-controls'), `gập: ${gap}`);
    const id = /aria-controls="([^"]+)"/.exec(mo)?.[1];
    assert(!!id && !/\s/.test(id) && mo.includes(`<ul id="${id}" class="nv-con"`) && /aria-expanded="true"/.test(mo), `xổ: ${mo}`);
    assert(/MB FT 1\s+3\/10 HV\s+MB FT 2\s+3\/10 HV/.test(chuCua(mo)), `lớp con: ${chuCua(mo)}`);
    const vua = chuCua(ve1(true, [ds[0].key]));
    assert(/1 lớp\s+Tháng 12.*MB FT 2\s+3\/10 HV.*MB FT 1\s+10\/10 HV\s+✓ Xong/.test(vua), `vừa xong: ${vua}`);
    assert(/\d\d\/\d\d/.test(chuCua(ve1(false, [], 'muon'))), 'mục Muộn: dòng nhóm có hạn');
  });
}
