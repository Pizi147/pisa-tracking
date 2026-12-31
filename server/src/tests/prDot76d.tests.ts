/**
 * PHÉP KIỂM ĐỢT 76d (N584, N592 ⑦): một chữ "meeting", người làm là CVXL. Máy chặn chữ cũ trong mã ở `scripts/kiem-quy-uoc.mjs`;
 * ở đây là phần dữ liệu: tin, tên việc đã lưu từ trước đọc ra chữ mới, vẫn mở đúng panel, chữ người gõ và DB giữ nguyên.
 */
export async function runPrDot76dTests(t: any) {
  const { check, assert, conn, P } = t;
  console.log('\nĐợt 76d · một chữ "meeting"');
  const d: any = await import('../../../shared/domain/index.ts');
  const hop = `Họp ${d.ngayNgan('2027-01-05')} 14:00 · Đã thống nhất`;
  /** [chữ đã lưu, chữ hiện ra] — đúng nguyên câu phần mềm từng ghi. */
  const CAP: [string, string][] = [
    ['Huỷ họp · HV A', 'Huỷ meeting · HV A'],
    ['Việc mới · Xếp lịch họp với HV + Kết quả họp với HV · HV A', 'Việc mới · Xếp lịch meeting với HV + Kết quả meeting với HV · HV A'],
    ['Đến lượt bạn · Kết quả họp · HV A', 'Đến lượt bạn · Kết quả meeting · HV A'],
    ['Xếp lịch họp với PH · HV A', 'Xếp lịch meeting với PH · HV A'],
    [hop, hop.replace('Họp', 'Meeting')],
    ['Trao đổi với PH · Meeting CX/GĐCN · HV A', 'Trao đổi với PH · Meeting CX/GĐCN với HV · HV A'],
    ['Meeting CX/GĐCN (sau Mock) · HV · HV A', 'Meeting CX/GĐCN với HV (sau Mock) · HV A'],
    ['BPXL nhận thông tin · MB BE 09', 'CVXL nhận thông tin · MB BE 09'],
  ];

  check('D76d-1 · chữ đã lưu đọc ra "meeting" / CVXL; chữ người gõ, chữ mới giữ nguyên', () => {
    for (const [cu, moi] of CAP) { assert(d.chuHeThong(cu) === moi, `${cu} → ${d.chuHeThong(cu)}`); assert(d.chuHeThong(moi) === moi, `đổi hai lần: ${moi}`); }
    for (const x of ['Họp đơn vị', 'PH xin họp vào thứ Bảy', 'Đã xếp lịch họp với cô chủ nhiệm', 'HV gặp khó khăn', 'Họp phụ huynh đầu năm', 'Hỏi BPXL giúp'])
      assert(d.chuHeThong(x) === x, `không được đổi: ${x} → ${d.chuHeThong(x)}`);
  });

  check('D76d-2 · dòng Đang theo dõi mang tên cũ hiện như tên mới (cùng loại việc, cùng panel)', () => {
    for (const [loai, cu] of [['meeting', 'Xếp lịch họp với HV'], ['meeting', 'Kết quả họp với PH'], ['bao_ph', 'Trao đổi với PH · Meeting CX/GĐCN'], ['van_hanh', 'BPXL nhận thông tin']] as const) {
      const ten = (tieuDe: string) => JSON.stringify(d.tenTheoDoi({ loai, tieuDe: `${tieuDe} · HV A`, studentName: 'HV A', classCode: null }));
      assert(ten(cu) === ten(d.chuHeThong(cu)), `${cu}: ${ten(cu)} ≠ ${ten(d.chuHeThong(cu))}`);
    }
    const bao = JSON.stringify(d.tenTheoDoi({ loai: 'bao_ph', tieuDe: 'Trao đổi với PH · Meeting CX/GĐCN · HV A', studentName: 'HV A', classCode: null }));
    assert(!bao.includes('Họp') && bao.includes('meeting'), bao);
    const doiLich = d.xepTin({ kind: 'giao_viec', dedupKey: 'gv:meeting:1:doi_ket_qua:1', title: 'Đã sửa · Xếp lịch họp với HV · HV A', body: null, nhom: null });
    assert(doiLich.loai === 'hop_doi', `tin đổi lịch cũ: ${doiLich.loai}`);
  });

  const tin: any = await import('../platform/thongBao.ts');
  check('D76d-3 · tin cũ trong DB: chuông hiện chữ mới, link mở panel giữ nguyên, DB không ghi lại', () => {
    const u = P.admin.userId, title = CAP[1][0], duong = '/cong-viec?viec=meeting%3A1';
    const id = Number(conn.prepare(`INSERT INTO notifications (user_id, kind, title, body, entity_type, entity_id, duong, dedup_key, created_at) VALUES (?, 'giao_viec', ?, ?, '', NULL, ?, 'd76d-tin-cu', ?)`)
      .run(u, title, hop, duong, new Date().toISOString()).lastInsertRowid);
    const r = tin.thongBaoCua(u).find((x: any) => x.id === id);
    assert(r?.title === CAP[1][1] && r.body === hop.replace('Họp', 'Meeting') && r.duong === duong, `chuông: ${JSON.stringify(r)}`);
    const goc = conn.prepare('SELECT title, body FROM notifications WHERE id = ?').get(id) as any;
    assert(goc.title === title && goc.body === hop, 'không ghi lại DB');
    conn.prepare('DELETE FROM notifications WHERE id = ?').run(id);
  });
}
