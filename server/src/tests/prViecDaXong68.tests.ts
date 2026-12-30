/**
 * PR-68 (N278 ①, `docs/superpowers/specs/2026-12-18-crm-ra-soat/ke-hoach.md` mục 1a–1e) — mọi ca ghi chạy trong giao dịch cuộn lại:
 *  ① bước SOS khép theo việc chính (N269 ①) vào Đã hoàn thành của người phụ trách bước · panel coi là xong · Mở lại → Đang làm, Hoàn tác về "theo việc chính"
 *  ② việc chính SOS người khác bấm thay (QT) / tự xong: vẫn ở Đã hoàn thành của người phụ trách (GVCN), "Hoàn thành · người bấm" (tự xong: không tên)
 *  ③ Trao đổi với PH lô-lẻ vẽ "Mô tả việc chính" · `PanelXemViec` dùng tầng cuối của khung chung
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');

export async function runPrViecDaXong68Tests(t: any) {
  const { check, assert, conn, TODAY, P, addDays } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const sc: any = await import('../yThuc/sosCha.ts');
  const vx: any = await import('../phanTich/viecDaXong.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const ht: any = await import('../worklist/hoanThanh.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nPR-68 · N278 ①: việc khép theo việc chính vào Đã hoàn thành · việc chính SOS người khác bấm / tự xong · Mô tả việc chính ở Trao đổi với PH');

  const doc = (f: string) => fs.readFileSync(path.join(REPO, f), 'utf8').replace(/\r/g, '');
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const run = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const LUC = `${TODAY}T03:00:00.000Z`;   // giờ máy ≠ ngày demo: đặt mốc xong về TODAY (10:00 giờ VN)
  /* Lượt SOS có bước GVCN đang mở (loại có hạn — vào sổ việc), việc chính chưa Hoàn thành, không thẻ chờ duyệt bỏ. */
  const KV = JSON.stringify(d.KHONG_VIEC_GVCN_SOS);
  const CO_HAN = JSON.stringify(d.maViecCoHan());
  const DK = `x.status = 'pending' AND x.phu_trach_id IS NULL AND x.kind NOT IN (SELECT value FROM json_each(?)) AND x.kind IN (SELECT value FROM json_each(?))`;
  const chonLuot = () => {
    const luot = one(`SELECT x.attempt_id AS id FROM sos_coordination_actions x LEFT JOIN viec_sos_cha vc ON vc.attempt_id = x.attempt_id
        WHERE ${DK} AND vc.xong_luc IS NULL AND NOT EXISTS (SELECT 1 FROM yeu_cau_duyet y WHERE y.doi_tuong_id = x.id AND y.trang_thai = 'cho')
        ORDER BY x.attempt_id LIMIT 1`, KV, CO_HAN)?.id as number;
    assert(luot, 'seed: cần lượt SOS có việc con GVCN đang mở (loại có hạn), việc chính chưa Hoàn thành');
    const pt = sc.chaCuaLuot([luot], P.admin).get(luot)?.phuTrach?.id as number;
    assert(pt && pt !== P.admin.userId, `phụ trách việc chính: ${pt}`);
    const buoc = one(`SELECT x.id FROM sos_coordination_actions x WHERE x.attempt_id = ? AND ${DK} ORDER BY x.id LIMIT 1`, luot, KV, CO_HAN).id as number;
    /* Hạn chọn: seed chưa có mốc N91 → việc không hạn trong cấu hình không vào sổ việc (luật cũ); hạn đặt tay luôn có (GV-1). */
    run('UPDATE sos_coordination_actions SET han_chon = ? WHERE id = ?', addDays(TODAY, 2), buoc);
    return { luot, pt, p: loadPrincipal(pt), buoc };
  };
  const veHomNay = (luot: number) => {
    run(`UPDATE sos_coordination_actions SET removed_at = ? WHERE attempt_id = ? AND remove_reason_code = 'system_theo_cha'`, LUC, luot);
    run('UPDATE viec_sos_cha SET xong_luc = ? WHERE attempt_id = ? AND xong_luc IS NOT NULL', LUC, luot);
  };
  const daXong = (p: any) => { xoaNho(); return vx.viecXongCua(p, { tu: addDays(TODAY, -7), den: TODAY }) as any[]; };
  const st = (id: number) => one('SELECT status, remove_reason_code r FROM sos_coordination_actions WHERE id = ?', id);

  check('PR-68 ① · GVCN Hoàn thành việc chính khi bước còn mở: bước "theo việc chính" ở Đã hoàn thành của GVCN (khoá phoi-hop-giao-xong:), panel coi là xong', thu(() => {
    const { luot, p, buoc } = chonLuot();
    xoaNho(); sc.hoanThanhCha(p, luot, {});
    assert(st(buoc).r === 'system_theo_cha', `bước khép theo: ${JSON.stringify(st(buoc))}`);
    veHomNay(luot);
    const ds = daXong(p);
    const b = ds.find((v) => v.key === `phoi-hop-giao-xong:${buoc}`);
    assert(b && b.xong === TODAY && b.mine !== false && b.nguoiXong === p.fullName, `bước khép theo ở Đã hoàn thành GVCN: ${JSON.stringify(b && { xong: b.xong, mine: b.mine, n: b.nguoiXong })}`);
    const k = one('SELECT x.kind, x.pb_moc, s.full_name ten FROM sos_coordination_actions x JOIN students s ON s.id = x.student_id WHERE x.id = ?', buoc);
    assert(b.tieuDe === `${d.tenViec(k.kind, k.pb_moc)} · ${k.ten}`, `tên bước đã xong = tên lúc mở (không "Phối hợp SOS"): ${b.tieuDe}`);
    /* BAOPH-0: bước TVV báo PH cùng lượt (dòng nguồn) xong — không vào Đã hoàn thành của GVCN (việc là `viec_bao_ph` của TVV). */
    run(`UPDATE sos_coordination_actions SET kind = 'talk_family', status = 'done', performed_on = ?, performed_by = ?, han_chon = ? WHERE id = (SELECT id FROM sos_coordination_actions WHERE attempt_id = ? AND id <> ? LIMIT 1)`, TODAY, P.admin.userId, TODAY, luot, buoc);
    const tvv = one(`SELECT id FROM sos_coordination_actions WHERE attempt_id = ? AND kind = 'talk_family' AND status = 'done'`, luot)?.id;
    assert(tvv && !daXong(p).some((v) => new RegExp(`^phoi-hop-(giao-)?xong:${tvv}(:|$)`).test(v.key)), `bước TVV không ở Đã hoàn thành GVCN (${tvv})`);
    const c = ds.find((v) => v.key === `sos_cha:${luot}`);
    assert(c && c.nguoiXong === p.fullName && c.mine !== false, `việc chính ở Đã hoàn thành GVCN: ${JSON.stringify(c && { n: c.nguoiXong, mine: c.mine })}`);
    xoaNho();
    assert(gv.laXong(gv.docViec('phoi_hop', buoc)) === true, 'panel: bước khép theo việc chính là đã xong (không "chưa xong")');
    /* Mở lại việc chính về sau (không phải Hoàn tác toast — N273 c8): việc chính rời Đã hoàn thành, bước đã khép vẫn ở đó. */
    xoaNho(); sc.hoanThanhCha(p, luot, { hoanTac: true });
    const sau = daXong(p);
    assert(!sau.some((v) => v.key === `sos_cha:${luot}`) && sau.some((v) => v.key === `phoi-hop-giao-xong:${buoc}`), 'Mở lại việc chính: việc chính rời, bước khép theo ở lại');
  }));

  check('PR-68 ① · Mở lại bước "theo việc chính" → Đang làm (không câu "bỏ theo điểm"); Hoàn tác trên toast → về "theo việc chính"; Hoàn thành thường sau đó vẫn cần Kết quả', thu(() => {
    const { luot, p, buoc } = chonLuot();
    xoaNho(); sc.hoanThanhCha(p, luot, {});
    xoaNho(); ht.hoanThanhViec(p, 'phoi_hop', buoc, { xong: false });
    assert(st(buoc).status === 'pending', `Mở lại: ${JSON.stringify(st(buoc))}`);
    xoaNho(); ht.hoanThanhViec(p, 'phoi_hop', buoc, { xong: true, nhanh: true });
    assert(st(buoc).r === 'system_theo_cha', `Hoàn tác Mở lại → về như cũ: ${JSON.stringify(st(buoc))}`);
    /* Mở lại lần hai, rồi Hoàn thành tay (không `nhanh`): đi đường thường — ghi xong theo Kết quả, không trả "theo việc chính". */
    xoaNho(); ht.hoanThanhViec(p, 'phoi_hop', buoc, { xong: false });
    run(`UPDATE sos_coordination_actions SET updated_at = ? WHERE id = ?`, `${TODAY}T05:00:00.000Z`, buoc);   // dòng đổi sau lần mở → bản chụp cũ không áp
    let loi = '';
    try { xoaNho(); ht.hoanThanhViec(p, 'phoi_hop', buoc, { xong: true, nhanh: true }); } catch (e: any) { loi = e?.message ?? String(e); }
    assert(st(buoc).r !== 'system_theo_cha', `dòng đã đổi sau Mở lại: không trả về "theo việc chính" (${loi || JSON.stringify(st(buoc))})`);
  }));

  check('PR-68 ② · QT Hoàn thành việc chính thay: GVCN vẫn có dòng việc chính ở Đã hoàn thành ("Hoàn thành · QT"), bước của GVCN vẫn mở (N86); QT cũng có dòng', thu(() => {
    const { luot, p, buoc } = chonLuot();
    xoaNho(); sc.hoanThanhCha(P.admin, luot, {});
    veHomNay(luot);
    assert(st(buoc).status === 'pending', `bước GVCN vẫn mở khi QT bấm: ${JSON.stringify(st(buoc))}`);
    const c = daXong(p).find((v) => v.key === `sos_cha:${luot}`);
    assert(c && c.nguoiXong === P.admin.fullName && c.mine !== false, `GVCN thấy việc chính QT bấm: ${JSON.stringify(c && { n: c.nguoiXong, mine: c.mine })}`);
    const q = daXong(P.admin).find((v) => v.key === `sos_cha:${luot}`);
    assert(q && q.nguoiXong === P.admin.fullName, `QT thấy việc chính mình bấm: ${JSON.stringify(q && { n: q.nguoiXong })}`);
  }));

  check('PR-68 ② · việc chính tự xong (không người bấm): ở Đã hoàn thành của GVCN, không tên người bấm', thu(() => {
    const { luot, p } = chonLuot();
    run(`INSERT INTO viec_sos_cha (attempt_id, xong_luc, xong_boi) VALUES (?1, ?2, NULL) ON CONFLICT(attempt_id) DO UPDATE SET xong_luc = ?2, xong_boi = NULL`, luot, LUC);
    const c = daXong(p).find((v) => v.key === `sos_cha:${luot}`);
    assert(c && !c.nguoiXong && c.mine !== false, `việc chính tự xong: ${JSON.stringify(c && { n: c.nguoiXong, mine: c.mine })}`);
  }));

  check('PR-68 ③ · Trao đổi với PH vẽ khối "Mô tả việc chính" (không chép chữ vào việc con) · PanelXemViec dùng khuôn chung', () => {
    const tvv = doc('web/src/modules/congViec/PanelBaoPhTvv.tsx');
    const k = doc('web/src/modules/congViec/KhoiGiaoViec.tsx');
    assert(/<ThanViec\b/.test(tvv) && /moTaChinh=\{coChu && g\.moTaChinh \? <MoTaChinhGap [^:]*: coChu && coVc && <><OMoTaChinh/.test(k) && !/NoiViecChinh/.test(tvv + k), 'PR-C: mọi nhánh báo PH vẽ Mô tả việc chính qua khuôn');
    const xem = doc('web/src/modules/congViec/PanelXemViec.tsx');
    assert(/<ThanViec gv=/.test(xem) && !/LichSuGap/.test(xem), 'PanelXemViec: Bình luận, Nhật ký của khuôn chung (ThanViec)');
  });
}
