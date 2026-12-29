/**
 * PHÉP KIỂM ĐỢT 62h ⑤ (N542, chủ SP 29/12): việc phần mềm tự làm gọi là "hệ thống", không gọi "máy".
 *  a · quét mọi chuỗi trong web, máy chủ, shared (chú thích không tính) · b · chữ đã lưu từ trước đọc ra "hệ thống", chữ người gõ giữ nguyên ·
 *  c · Nhận thông tin tự chốt trước Đợt 62: người xác nhận vẫn gỡ được câu tự chốt cũ
 */
import { readFileSync, readdirSync } from 'node:fs';
import ts from 'typescript';

/** "máy" của người dùng, máy chủ: được dùng. So trên cụm có chữ trước và sau. */
const MIEN = [
  /máy (chủ|dev|tính(?! (Overall|được)))/iu, /(trên|của) máy này/iu, /Máy khác bật riêng/u, /Theo máy/u, /(tải về|nghe|giữ ở) máy/iu,
  /(giữ|gõ) trên máy/iu, /dữ liệu (mẫu|demo) trong máy/iu, /máy (cũ|bận)/iu,
];
/** Không phải chữ người dùng đọc trên màn, hoặc chính là chỗ nhận chữ cũ. */
const BO_TEP = /\/(tests|migrate|ops)\/|server\/src\/(db|migrate)\.ts$|shared\/domain\/chuHeThong\.ts$/;

/** Các đoạn "… máy …" sai trong một tệp: `dòng: đoạn`. */
export function chuMaySai(ten: string, nguon: string): string[] {
  if (!/máy/iu.test(nguon)) return [];
  const sf = ts.createSourceFile(ten, nguon, ts.ScriptTarget.Latest, false, ten.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS), ra: string[] = [];
  const xem = (x: ts.Node): void => {
    if (ts.isStringLiteralLike(x) || ts.isJsxText(x) || x.kind === ts.SyntaxKind.TemplateHead || x.kind === ts.SyntaxKind.TemplateMiddle || x.kind === ts.SyntaxKind.TemplateTail) {
      const chu = nguon.slice(x.getStart(sf), x.end).replace(/\/\*[\s\S]*?\*\//g, '').replace(/--[^\n]*/g, '');   // chú thích trong câu SQL
      for (const m of chu.matchAll(/(?<!\p{L})máy(?!\p{L})/giu)) {
        const cum = chu.slice(Math.max(0, m.index - 20), m.index + 25);
        if (!MIEN.some((r) => [...cum.matchAll(new RegExp(r.source, 'giu'))].some((k) => k.index <= Math.min(20, m.index) && k.index + k[0].length >= Math.min(20, m.index) + 3)))
          ra.push(`${sf.getLineAndCharacterOfPosition(x.getStart(sf)).line + 1}: ${cum}`);
      }
    }
    ts.forEachChild(x, xem);
  };
  xem(sf);
  return ra;
}

export async function runPrDot62hHeThongTests(t: any) {
  const { check, assert, conn, P } = t;
  console.log('\nĐợt 62h ⑤ · "hệ thống", không "máy"');
  const d: any = await import('../../../shared/domain/index.ts');
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;

  check('D62h-5a · quét chữ: không còn "máy" nghĩa hệ thống; máy của người dùng, máy chủ, chú thích thì qua', () => {
    for (const x of ["'Quá hạn thì máy chốt.'", "'Máy làm gì'", '`Máy báo SOS ${n}`', "'Có Target thì máy tính được kỳ vọng.'", "'Máy chủ bận thì máy chốt.'"]) assert(chuMaySai('a.ts', `const x = ${x};`).length === 1, `phải bắt ${x}`);
    for (const x of ["'Máy chủ đang bận'", "'Thông báo trên máy này'", "'Theo máy'", "'Tệp tải về máy'", "'không nghe máy'", "'dùng máy tính'", "'nháp giữ trên máy'", '1 /* máy chốt */', '`SELECT 1 -- máy sinh\n`'])
      assert(!chuMaySai('a.ts', `const x = ${x};`).length, `không được bắt ${x}`);
    const sai: string[] = [];
    let tep = 0;
    for (const goc of ['web/src', 'server/src', 'shared']) for (const f of readdirSync(goc, { recursive: true }) as string[]) {
      const p = `${goc}/${f.replaceAll('\\', '/')}`;
      if (!/\.tsx?$/.test(p) || BO_TEP.test(p)) continue;
      tep += 1;
      sai.push(...chuMaySai(p, readFileSync(p, 'utf8')).map((x) => `${p}:${x}`));
    }
    assert(tep > 500, `chỉ quét ${tep} tệp`);
    assert(!sai.length, `${sai.length} chỗ gọi hệ thống là "máy":\n${sai.slice(0, 20).join('\n')}`);
  });

  check('D62h-5b · chữ đã lưu từ trước đọc ra "hệ thống"; chữ người gõ, chữ mới giữ nguyên', () => {
    const cap: [string, string][] = [
      ['Máy chốt · HV đã vào lớp', 'Hệ thống chốt · HV đã vào lớp'], ['Máy thu hồi · GV không phản hồi trả lại', 'Hệ thống thu hồi · GV không phản hồi trả lại'],
      ['Máy rút · GV không phản hồi', 'Hệ thống rút · GV không phản hồi'], ['Máy mở đủ bước · SOS · HV A', 'Hệ thống mở đủ bước · SOS · HV A'],
      ['Hỏi tình hình · HV A · Không có trả lời (máy chốt sau 7 ngày)', 'Hỏi tình hình · HV A · Không có trả lời (hệ thống chốt sau 7 ngày)'],
      ['Hết vi phạm — máy rút vì GV không phản hồi trả lại', 'Hết vi phạm — hệ thống rút vì GV không phản hồi trả lại'],
      ['VP1 · Hoàn tác Khôi phục vi phạm máy rút', 'VP1 · Hoàn tác Khôi phục vi phạm hệ thống rút'], ['Không dự thi — máy tự dời', 'Không dự thi — hệ thống tự dời'],
    ];
    for (const [cu, moi] of cap) { assert(d.chuHeThong(cu) === moi, `${cu} → ${d.chuHeThong(cu)}`); assert(d.chuHeThong(moi) === moi, `đổi hai lần: ${moi}`); }
    for (const x of ['HV làm bài máy móc', 'Máy tính của HV hỏng', 'máy báo là quá hạn', 'Máy chủ đang bận', '', null]) assert(d.chuHeThong(x) === x, `không được đổi: ${x}`);
    assert(d.chuHeThong(d.CHOT_NHAN_TIN_CU) === d.LUAT_QUA_HAN.nhan_tin.tuChot.ketQua, 'câu tự chốt cũ phải ra đúng câu mới');
  });

  const tin: any = await import('../platform/thongBao.ts');
  const lpb: any = await import('../classes/lienPhongBan.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  check('D62h-5c · dòng cũ trong DB: chuông, Kết quả hiện "Hệ thống", DB giữ nguyên; xác nhận Nhận thông tin gỡ câu tự chốt cũ', () => {
    const luc = new Date().toISOString(), u = P.admin.userId;
    const id = Number(conn.prepare(`INSERT INTO notifications (user_id, kind, title, body, entity_type, entity_id, dedup_key, created_at) VALUES (?, 'tinh_hinh', 'Máy thu hồi · GV không phản hồi · HV A', NULL, '', NULL, 'd62h5:1', ?)`).run(u, luc).lastInsertRowid);
    const r = tin.thongBaoCua(u).find((x: any) => x.id === id);
    assert(r?.title === 'Hệ thống thu hồi · GV không phản hồi · HV A', `chuông: ${r?.title}`);
    assert(one('SELECT title FROM notifications WHERE id = ?', id).title.startsWith('Máy thu hồi'), 'không ghi lại DB');
    const v = one(`SELECT id FROM viec_nhan_tin WHERE trang_thai = 'mo' ORDER BY id LIMIT 1`)?.id as number | undefined;
    assert(v, 'bộ mẫu cần một việc Nhận thông tin đang mở');
    const admin = loadPrincipal(u);
    conn.prepare(`INSERT OR REPLACE INTO viec_ket_qua (loai, ref_id, noi_dung, sua_boi, sua_luc) VALUES ('nhan_tin', ?, ?, NULL, ?)`).run(v, d.CHOT_NHAN_TIN_CU, luc);
    assert(gv.xemGiaoViec(admin, 'nhan_tin', v).ketQua?.noiDung === 'Hệ thống chốt · HV đã vào lớp', 'panel Kết quả');
    lpb.xacNhanNhanTin(admin, v);
    assert(!one(`SELECT 1 AS x FROM viec_ket_qua WHERE loai = 'nhan_tin' AND ref_id = ?`, v), 'câu tự chốt cũ phải được gỡ');
  });
}
