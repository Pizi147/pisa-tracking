/**
 * PHÉP KIỂM Đợt 22 · phần 22c (`docs/superpowers/specs/2026-12-24-loi-co-san/ke-hoach.md`): Việc 9 hộp GV chấm · Việc 11 hai bảng bị cắt mép phải ·
 * Việc 12 chuyển lớp: gửi lại sau rớt mạng, "Lưu đè" sau khi đổi lớp / tuần. Việc 12 đi đường HTTP thật; phần so nội dung lấy từ chính `ChuyenLopPanel.tsx` (esbuild, không chép tay).
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

/** `daLuuRoi`, `chuaRo` của web: hai hàm thuần, cắt đúng dòng nguồn. */
async function napPanel(nguon: string): Promise<{ daLuuRoi: (c: any, g: any) => boolean; chuaRo: (e: any) => boolean }> {
  const ma = [/export const daLuuRoi = [\s\S]*?;\r?\n/, /export const chuaRo = [^\n]*\n/].map((r) => { const m = nguon.match(r); if (!m) throw new Error(`Không đọc được ${r}`); return m[0]; }).join('');
  const { transform } = await import('esbuild' as string);
  const thu = fs.mkdtempSync(path.join(os.tmpdir(), 'dot22c-')), tep = path.join(thu, 'panel.mjs');
  fs.writeFileSync(tep, (await transform(ma, { loader: 'ts', format: 'esm' })).code);
  try { return await import(pathToFileURL(tep).href); } finally { fs.rmSync(thu, { recursive: true, force: true }); }
}

export async function runPrDot22cTests(t: any) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays } = t;
  const doc = (f: string) => fs.readFileSync(path.join(process.cwd(), f), 'utf8');
  console.log('\nĐỢT 22c — hộp GV chấm · bảng vừa khung · chuyển lớp gửi lại');

  check('22C-9 · GV chấm Speaking: hộp nhỏ neo dưới nút, mở là gõ được ngay, chọn xong lưu và đóng; không panel chồng panel', () => {
    const s = doc('web/src/modules/cham/GvCham.tsx');
    const hop = s.slice(s.indexOf('<HopNeo'), s.indexOf('</HopNeo>'));
    assert(hop.includes('neo={neo}') && hop.includes('onNgoai={() => setMo(false)}'), 'hộp neo vào nút, bấm ra ngoài / Esc thì đóng');
    assert(/<ChonNguoi value=\{null\} onChange=\{\(v\) => \{ onChange\(v\); setMo\(false\); \}\}[^>]*nhom="gv_speaking"[^>]*choNgoai[^>]*tuMo/.test(hop), 'chọn là lưu rồi đóng; danh sách mở sẵn');
    assert(!s.includes('KhungPanel') && !/from '..\/..\/ui\/Drawer/.test(s), 'không còn panel');
    assert((s.match(/ref=\{neo\}/g) ?? []).length >= 1 && s.includes('aria-expanded={mo}'), 'nút có neo + báo đang mở');
  });

  check('22C-11a · Tổng kết lộ trình: ô Kết quả tự xuống dòng khi chật (chip SOS, dòng "Không đạt"), không đẩy bảng tràn khung', () => {
    const s = doc('web/src/modules/students/NganTongKet.tsx');
    const o = s.split('\n').find((x) => x.includes('<Nhan tone={nl.tone}>{nl.chu}</Nhan>{nl.phu')) ?? '';
    assert(o.includes('!whitespace-normal') && o.includes('O_CHIP_XUONG_DONG') && !o.includes('whitespace-nowrap'), 'chip và dòng phụ phải được xuống dòng: ' + o.trim());
  });

  check('22C-11b · Theo dõi Báo cáo PH: cột tên + sáu phần vừa panel 1280 (727 px)', () => {
    const s = doc('web/src/modules/congViec/PanelTheoDoiBc.tsx');
    const ten = Number(/key: 'ten'[^\n]*rong: (\d+)/.exec(s)?.[1]), phan = Number(/b\.phan\.map\(\(p\): CotBang[^\n]*rong: (\d+)/.exec(s)?.[1]);
    assert(ten + 6 * phan <= 727, `${ten} + 6 × ${phan} rộng hơn panel → cột cuối bị khuất`);
    assert(phan >= 90, `cột phần ${phan} px không đủ cho "✕ Chưa viết"`);
  });

  /* ---------- Việc 12 ---------- */
  const accounts: any = await import('../platform/accounts.ts');
  const intake: any = await import('../classes/intake.ts');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const { createApp } = await import('../app.ts');
  const panel = doc('web/src/modules/students/ChuyenLopPanel.tsx');
  const { daLuuRoi, chuaRo } = await napPanel(panel);
  const hang = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const FT = mot(`SELECT id FROM classes WHERE code = 'MB FT 101'`).id as number, FT2 = mot(`SELECT id FROM classes WHERE code = 'MB FT 102'`).id as number;
  const taiKhoan = (n: number, role: string) => accounts.createAccount(P.admin, { email: `d22c.${n}${accounts.EMAIL_SUFFIX}`, password: `matkhau-d22c-${n}`, fullName: `D22C ${n}`, roles: [{ role, branches: ['MB'] }] }).userId as number;
  const toi = taiKhoan(1, 'consultant'), khac = taiKhoan(2, 'consultant'), gvcn = taiKhoan(3, 'teacher');
  conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,NULL,1,'2026-01-01','active',?)`).run(gvcn, FT, new Date().toISOString());
  let dem = 0;
  const moiEm = (): number => {
    const ten = `D22C HV ${++dem}`;
    intake.commitIntake(P.admin, { classId: FT, rows: [{ fullName: ten, target: 7, email: `d22c.hv${dem}@example.com`, dob: '2010-01-01' }], idempotencyKey: `d22c-${dem}` });
    xoaNho();
    return mot('SELECT id FROM students WHERE full_name = ?', ten).id as number;
  };
  const may = createApp().listen(0), goc = `http://127.0.0.1:${(may.address() as any).port}/api`, ck = new Map<number, string>();
  const goi = async (u: number, method: string, url: string, body?: unknown): Promise<{ status: number; json: any }> => {
    if (!ck.has(u)) {
      const s = await fetch(`${goc}/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: u }) });
      ck.set(u, (s.headers.get('set-cookie') ?? '').split(';')[0]);
    }
    const r = await fetch(`${goc}${url}`, { method, headers: { 'content-type': 'application/json', cookie: ck.get(u)! }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: r.status, json: await r.json().catch(() => null) };
  };
  const duoc = (r: { status: number; json: any }, viec: string) => { assert(r.status === 200, `${viec}: ${r.status} ${JSON.stringify(r.json)}`); return r.json; };
  const tuanSau = addDays(TODAY, 14 - ((new Date(`${TODAY}T00:00:00Z`).getUTCDay() + 6) % 7)), tuanSau2 = addDays(tuanSau, 7);
  const mocCua = async (u: number, sid: number) => duoc(await goi(u, 'GET', `/students/${sid}/chuyen-lop`), 'xem trước').moc as string;
  const gui = (u: number, sid: number, o: any) => goi(u, 'POST', `/students/${sid}/transfer`, o);
  const lenhCua = (sid: number) => hang('SELECT * FROM lenh_chuyen_lop WHERE student_id = ? ORDER BY id', sid);
  /** Mọi thứ một lần lưu sinh ra: quyết định, chuông, việc, bản ghi Hoàn tác, nhật ký. */
  const dau = () => JSON.stringify(['notifications', 'ghi_dao', 'audit_logs', 'lenh_chuyen_lop', 'enrollments', 'viec_nhan_tin', 'viec_bao_ph'].map((b) => mot(`SELECT count(*) AS n, max(rowid) AS m FROM ${b}`)));

  try {
    await checkAsync('22C-12a · gửi hai lần cùng nội dung (rớt mạng sau khi máy chủ đã lưu): một quyết định, một bộ chuông; lần hai nhận lại đúng mã Hoàn tác và Hoàn tác được', async () => {
      for (const tuan of [tuanSau, TODAY]) for (const banGiao of [true, false]) {
        const a = moiEm(), moc = await mocCua(toi, a), nd = { toClassId: FT2, tuan, lyDo: 'Đổi giờ học', banGiao, resetBac: false }, ten = `${tuan === TODAY ? 'ngay hôm nay' : 'tuần sau'}, bàn giao ${banGiao}`;
        const l1 = duoc(await gui(toi, a, { ...nd, moc }), 'lần đầu'), truoc = dau();
        const l2 = await gui(toi, a, { ...nd, moc }), c = l2.json?.details?.cuaToi;
        assert(l2.status === 409 && daLuuRoi(c, nd), `${ten}: phải nhận ra quyết định của chính mình: ${l2.status} ${JSON.stringify(l2.json)}`);
        assert(l1.dao && c.dao === l1.dao && c.daChuyen === (tuan === TODAY), `${ten}: mã Hoàn tác ${l1.dao} | ${JSON.stringify(c)}`);
        assert(dau() === truoc && lenhCua(a).length === 1, `${ten}: lần hai không ghi gì thêm`);
        duoc(await goi(toi, 'POST', `/students/${a}/hoan-tac-chuyen-ngay`, { dao: c.dao }), `${ten}: Hoàn tác`);
        assert(!lenhCua(a).some((l) => l.trang_thai !== 'huy') && mot(`SELECT class_id AS c FROM enrollments WHERE student_id = ? AND status = 'active'`, a).c === FT, `${ten}: về như trước khi lưu`);
      }
    });

    await checkAsync('22C-12b · Duyệt đề xuất gửi hai lần: nhận ra quyết định của thẻ đó, không ghi lần hai, Hoàn tác qua thẻ', async () => {
      const a = moiEm();
      duoc(await goi(gvcn, 'POST', `/students/${a}/de-xuat-chuyen-lop`, { toClassId: FT2, tuan: tuanSau, lyDo: 'Hợp lịch' }), 'đề xuất');
      const yc = mot(`SELECT id FROM yeu_cau_duyet WHERE loai = 'de_xuat_chuyen_lop' AND hoc_vien_id = ?`, a).id, head = P.mbManager.userId as number, moc = await mocCua(head, a);
      const nd = { lopDichId: FT2, tuan: tuanSau, lyDo: 'Hợp lịch', resetBac: false, moc };
      duoc(await goi(head, 'POST', `/yeu-cau/${yc}/duyet`, { duLieu: nd }), 'duyệt'); const truoc = dau();
      const r = await goi(head, 'POST', `/yeu-cau/${yc}/duyet`, { duLieu: nd }), c = r.json?.details?.cuaToi;
      assert(r.status === 409 && daLuuRoi(c, { ...nd, toClassId: FT2 }) && c.yeuCau === yc && dau() === truoc, `duyệt lần hai: ${r.status} ${JSON.stringify(r.json)}`);
      duoc(await goi(head, 'POST', `/yeu-cau/${yc}/huy-quyet-dinh`, {}), 'Hoàn tác');
      assert(!lenhCua(a).some((l) => l.trang_thai === 'cho'), 'quyết định đã gỡ');
    });

    await checkAsync('22C-12c · người khác sửa thật → vẫn báo, không lộ nội dung; của mình mà khác nội dung → vẫn báo', async () => {
      const a = moiEm(), moc = await mocCua(toi, a), nd = { toClassId: FT2, tuan: tuanSau, lyDo: 'Đổi giờ học', banGiao: true };
      duoc(await gui(toi, a, { ...nd, moc }), 'mình lưu');
      const khacNd = await gui(toi, a, { ...nd, tuan: tuanSau2, moc });
      assert(khacNd.status === 409 && khacNd.json.details.cuaToi && !daLuuRoi(khacNd.json.details.cuaToi, { ...nd, tuan: tuanSau2 }), `khác tuần: ${JSON.stringify(khacNd.json)}`);
      const tatBg = await gui(toi, a, { ...nd, banGiao: false, moc });
      assert(tatBg.status === 409 && !daLuuRoi(tatBg.json.details.cuaToi, { ...nd, banGiao: false }), 'mình tắt Bàn giao sau khi đã lưu: vẫn báo');
      duoc(await gui(khac, a, { ...nd, moc: await mocCua(khac, a), lyDo: 'Người khác sửa' }), 'người khác sửa');
      const r = await gui(toi, a, { ...nd, moc });
      assert(r.status === 409 && r.json.details.trung && !('cuaToi' in r.json.details) && r.json.error.includes('D22C 2'), `người khác sửa: ${JSON.stringify(r.json)}`);
      assert(lenhCua(a)[0].ly_do === 'Người khác sửa', 'bản của người khác còn nguyên');
      const b = moiEm(); duoc(await gui(khac, b, { ...nd, tuan: TODAY }), 'người khác chuyển ngay');
      const rb = await gui(toi, b, { ...nd, tuan: TODAY, moc: `${FT}:-` });
      assert(rb.status === 409 && !('cuaToi' in rb.json.details), `HV người khác đã chuyển: ${JSON.stringify(rb.json)}`);
    });

    check('22C-12d · so nội dung: lệch một ô là báo, ô không gửi thì bỏ qua; mất mạng / cổng quá giờ mới là "chưa rõ"', () => {
      const c = { lopDichId: 2, tuan: tuanSau, lyDo: null, mucTieu: 6.5, resetBac: false, banGiao: true, cuoiKhoa: true }, g = { toClassId: 2, tuan: tuanSau, lyDo: '' };
      assert(daLuuRoi(c, g) && daLuuRoi(c, { ...g, mucTieu: 6.5, resetBac: false, banGiao: true, theoCuoiKhoa: true }), 'trùng');
      for (const o of [{ toClassId: 3 }, { tuan: tuanSau2 }, { lyDo: 'x' }, { mucTieu: 7 }, { mucTieu: 'KCK' }, { resetBac: true }, { banGiao: false }, { theoCuoiKhoa: false }]) assert(!daLuuRoi(c, { ...g, ...o }), `phải báo: ${JSON.stringify(o)}`);
      assert(!daLuuRoi(undefined, g), 'không phải của mình');
      assert([0, 200, 502, 504].every((status) => chuaRo({ status })) && [400, 403, 409, 500, 503].every((status) => !chuaRo({ status })), 'chưa rõ');
    });

    check('22C-12e · "Lưu đè": danh sách việc đổi so với lần trả lời hộp → hỏi lại; panel nhiều HV nhớ theo từng HV', () => {
      assert(panel.includes('if (!duyet && viecGiao.length && daHoi.current?.viec !== viec)') && panel.includes('daHoi.current = { viec, giao }; return luu(giao, de);'), 'một HV');
      assert(panel.includes('cu?.viec === JSON.stringify(viecCua(dsGui[0]))') && panel.includes('daHoi.current[r.e.studentId] = { viec: JSON.stringify(viecCua(r)), giao }'), 'nhiều HV');
      assert(!panel.includes('giaoRef'), 'không còn lựa chọn giữ mãi');
    });
  } finally { await new Promise((xong) => may.close(xong)); }
}
