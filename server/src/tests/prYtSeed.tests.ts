/**
 * YT-0 (N126 pha 2): bộ demo Ý thức (`buildYtDemo`, chỉ `npm run seed` gọi) dựng đủ việc cho từng vai — để chủ SP / PTA bấm thử và chụp ảnh cặp.
 * Chạy trên bản chép DB riêng (tệp độc lập) nên không đổi seed của phép kiểm khác.
 */
export async function runPrYtSeedTests(t: any) {
  const { check, assert, conn } = t;
  const { buildYtDemo } = await import('../seed/ytSeed.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  console.log('\nYT-0 — bộ demo Ý thức & phối hợp');

  check('YT-0 · GĐCN / Lead TVV / Lead BPXL có tài khoản; GĐCN nhận Kết quả meeting; GV ghi có "Sửa vi phạm"; GVCN có Thực hiện xử lý, Hỏi tình hình, cấp bậc HV cũ; Head có thẻ Không nâng', () => {
    const kq = buildYtDemo(conn);
    xoaNho();
    const nhom = (id: number) => new Set((myWork(loadPrincipal(id)).items ?? []).filter((x: any) => x.mine).map((x: any) => x.group as string));
    for (const [ten, id] of [['GĐCN', kq.gdcn], ['Lead TVV', kq.leadTvv], ['Lead BPXL', kq.leadBpxl]] as const) assert(one('SELECT 1 AS c FROM user_roles WHERE user_id = ?', id), `${ten} chưa có vai`);
    assert(nhom(kq.gdcn).has('meeting_ket_qua'), `GĐCN không có Kết quả meeting: ${[...nhom(kq.gdcn)]}`);
    assert(kq.traLaiViPham && kq.traLaiLan, `trả lại: ${kq.traLaiViPham} · ${kq.traLaiLan}`);
    const nhan = one('SELECT nguoi_nhan FROM vi_pham_tra_lai WHERE id = ?', kq.traLaiViPham).nguoi_nhan as number;
    assert(nhom(nhan).has('yt_tra_lai'), 'người ghi không có việc Sửa vi phạm');
    const gvcn = one(`SELECT id FROM users WHERE full_name = 'Trần Ngọc Hà'`).id as number;
    const g = nhom(gvcn);
    for (const k of ['yt_hoi_tinh_hinh', 'khai_bac'])   // PR-70: bỏ yt_thuc_hien (N278 ②)
      assert(g.has(k), `GVCN thiếu ${k}: ${[...g]}`);
    assert(kq.khaiBac.length === 2, 'cần 2 HV cấp bậc cũ');
    assert(one(`SELECT 1 AS c FROM yeu_cau_duyet WHERE loai = 'y_thuc' AND trang_thai = 'cho' AND doi_tuong_id = ?`, kq.khongNang), 'không có thẻ Head cho Không nâng');
  });
}
