import fs from 'node:fs';
import { moDomGia } from './domGia.ts';

/** PHÉP KIỂM ĐỢT 85 (N605): lỗi của lượt bấm thử chung Đợt 81 đến 84. Ghi vắng W1, W2: CV1011-4 · Tab trong lưới: 81a-10. */
export async function runPrDot85Tests(t: any) {
  const { check, checkAsync, assert, conn } = t;
  console.log('\nĐợt 85 · sửa lỗi bấm thử chung (N605)');
  const json = (x: unknown) => JSON.stringify(x), bang = (co: unknown, can: unknown, ten = '') => assert(json(co) === json(can), `${ten}: có ${json(co)}, cần ${json(can)}`);
  const doc = (f: string) => fs.readFileSync(f, 'utf8');

  await checkAsync('85-1 · một lần Esc chỉ đóng khung, thông báo còn nút Hoàn tác; Esc lần nữa mới bỏ thông báo', async () => {
    const g = await moDomGia(`import { useEffect, useState } from 'react'; import { flushSync } from 'react-dom'; import { useToast } from './ui/Toast.tsx';
      export const Thu = () => { const toast = useToast(), [mo, setMo] = useState(true);
        /* Trình duyệt thật: React vẽ lại giữa hai bộ nghe phím, nên khung đã mất khi tới lượt thông báo. */
        useEffect(() => { const k = (e) => { if (e.key === 'Escape') flushSync(() => setMo(false)); }; document.addEventListener('keydown', k); return () => document.removeEventListener('keydown', k); }, []);
        return <>{mo && <div role="dialog">khung</div>}<button onClick={() => toast.hoanTac('Đã hoàn thành', () => {})}>Lưu</button></>; };`);
    await g.ve('Thu'); await g.bam('Lưu'); const co = () => [!!g.go1('[role="dialog"]'), g.tim('button', /Hoàn tác/).length]; bang(co(), [true, 1], 'dựng');
    await g.phat(g.doc.body, 'keydown', { key: 'Escape' }); bang(co(), [false, 1], 'Esc đóng khung');
    await g.phat(g.doc.body, 'keydown', { key: 'Escape' }); bang(co(), [false, 0], 'Esc bỏ thông báo'); await g.het();
  });

  const { dichSang }: any = await import('../../../shared/i18n/index.ts');
  check('85-2 · phiếu Test bản tiếng Anh: tên "GV chấm chéo" và lý do vắng đều dịch', () => {
    bang([dichSang('en', 'GV chấm chéo'), dichSang('en', 'Vắng — dấu "-"')], ['Cross-marker', 'Absent — "-"'], 'từ điển');
    const s = doc('web/src/modules/fasttrack/PhieuMt.tsx'); assert(s.includes('dich(m[k]!)') && s.includes('dichDu(r.sitNote)'), 'phiếu chưa dịch');
  });
  check('85-3 · viết bàn giao rồi đóng khung: hồ sơ HV tải lại, thẻ "Bàn giao chuyển lớp" đổi theo', () => {
    const s = doc('web/src/modules/classes/BanGiaoPanel.tsx'), than = /function useLamMoiPhieuKhiDong\(\) \{[\s\S]*?\r?\n\}/.exec(s)![0];
    assert(/const lamMoiPhieu = .*'\/lenh-chuyen'.*'\/students'/.test(s), 'thiếu hồ sơ HV'); bang([(than.match(/lamMoiPhieu\(\)/g) ?? []).length, /invalidate\(/.test(than)], [2, false], 'cả hai lối');
  });
  const { oKeTieuChi, donViDem }: any = await import('../../../shared/domain/index.ts');
  check('85-4 · N607 ①: bốn tiêu chí gõ dở thì Enter sang ô trống kế; đủ bốn, chưa gõ gì, hoặc "-" thì Enter là nút chính', () => {
    bang([oKeTieuChi(['6', '', '', ''], 0), oKeTieuChi(['6', '', '7', ''], 2), oKeTieuChi(['', '6', '6', '6'], 3), oKeTieuChi(['6', '6', '', '6'], 2), oKeTieuChi(['6', '', '', ''], -1)], [1, 3, 0, 2, 1], 'ô kế');
    bang([oKeTieuChi(['6', '6', '6', '6'], 3), oKeTieuChi(['', '', '', ''], 0), oKeTieuChi(['-', '', '', ''], 0)], [null, null, null], 'nút chính');
    assert(/oKeTieuChi\(vals/.test(doc('web/src/modules/fasttrack/HopNhapDiemHop.tsx')), 'hộp chấm chưa dùng');
  });
  check('85-5 · N607 ②: dòng Phối hợp SOS còn việc con cùng người giữ đếm hai việc và ghi "2 việc"', () => {
    const con = { key: 'viec:1', studentId: 1, urgency: 'overdue', ownerId: 9, group: 'phoi_hop_sos' }, cha = { key: 'sos_cha:5', studentId: 1, urgency: 'normal', ownerId: 9, group: 'phoi_hop_sos', con: [con] };
    bang([donViDem([cha]).length, donViDem([{ ...cha, con: [{ ...con, ownerId: 8 }] }]).length], [2, 1], 'số việc');
    assert(/laChaSos\(it\) \? donViDem\(\[it\]\)\.length/.test(doc('web/src/modules/congViec/DanhSachViec.tsx')), 'dòng chưa ghi số việc');
  });
  check('85-6 · link tới đợt Báo cáo PH đã bỏ: về đợt mặc định và nói đợt đó không còn', () => {
    assert(/status === 404 && dot\) \{ toast\.push\('info', t\('Đợt báo cáo trong link không còn'\)\); onDot\(null\)/.test(doc('web/src/modules/classes/TabBaoCaoPh.tsx')), 'im lặng đổi đợt');
    assert(dichSang('en', 'Đợt báo cáo trong link không còn') !== 'Đợt báo cáo trong link không còn', 'thiếu bản dịch');
  });
  const { migratePrDot85 }: any = await import('../migrate/prDot85.ts');
  check('85-8 · gỡ tin theo đối tượng đi chỉ mục; migrate chạy lặp không làm gì', () => {
    const ke = (sql: string) => (conn.prepare(`EXPLAIN QUERY PLAN ${sql}`).all() as any[]).map((x) => x.detail).join(' | '), cau = "DELETE FROM notifications WHERE entity_type = 'task' AND entity_id IN (1, 2)";
    conn.exec('BEGIN'); try {
      conn.exec('DROP INDEX idx_notifications_doi_tuong'); assert(/SCAN notifications/.test(ke(cau)), ke(cau));
      const a: string[] = []; migratePrDot85(conn, a); migratePrDot85(conn, a); bang(a.length, 1, 'chạy hai lần'); assert(/idx_notifications_doi_tuong/.test(ke(cau)), ke(cau));
    } finally { conn.exec('ROLLBACK'); }
  });
  check('85-9 · "Lưu · đóng" khi gõ dở bốn tiêu chí: lưu nháp rồi đóng; phiếu có dấu nháp; con trỏ vào đúng ô sai', () => {
    const hop = doc('web/src/modules/fasttrack/HopNhapDiemHop.tsx'), o = doc('web/src/modules/fasttrack/ODiemLon.tsx');
    assert(hop.includes('dong ? onDong : nhap ? () => undefined') && hop.includes('nhap && !dong'), 'nháp chặn nút đóng');
    assert(hop.includes(`querySelector<HTMLElement>('[aria-invalid="true"]') ??`), 'ô sai đứng sau ô đầu');
    assert((o.match(/Nháp: \{n\}\/4 tiêu chí/g) ?? []).length === 2, 'Writing và Speaking');
  });
  const { buocCase, dongNhac }: any = await import('../../../shared/domain/index.ts');
  check('85-10 · phiếu Test: Case chờ mô tả thì không ghi "PA đang làm"; hộp Nhắc việc gọi tên bậc như Công việc', () => {
    bang([buocCase('cho-nhan-xet', { chu: 'Mô tả Case', loaiHan: 'xac-minh-sos', han: null }), buocCase('dang-lam', { chu: 'Kết quả PA', loaiHan: 'cap-nhat-pa', han: null })], ['cho-mo-ta', 'dang-chay'], 'bước');
    assert(/buocCs === 'cho-mo-ta'/.test(doc('web/src/modules/fasttrack/PhieuMt.tsx')), 'phiếu');
    bang(dongNhac({ group: 'mgmt', title: 'Cập nhật kết quả meeting RP4' }).chu.replace(/\u00a0/g, ' '), 'Cập nhật kết quả meeting RP 2.1', 'tên việc');
  });
  check('85-11 · N608: link Test mở thẳng cũng ra phiếu, hồ sơ HV làm nền; phiếu chỉ ghi tuần khi khác đợt', () => {
    const mt = doc('web/src/modules/fasttrack/PhieuMt.tsx'), lt = doc('web/src/modules/fasttrack/LuotThuongPage.tsx');
    assert(mt.includes('if (data && !panel) return <MoTrenHoSo hv={data.student.id} />') && lt.includes('if (data && !panel) return <MoTrenHoSo hv={data.dong.studentId} />'), 'còn vẽ trang cũ');
    for (const s of [mt, lt]) assert(/trongPanel && [^<]*!cungTuan && <div className="mt-tuan">/.test(s), 'tuần trùng đợt còn lặp');
  });
}
