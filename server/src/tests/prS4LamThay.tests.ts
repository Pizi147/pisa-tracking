/**
 * PHÉP KIỂM S4-LUAT phần 3 (chủ SP 20/11 — `docs/superpowers/specs/2026-11-19-ra-sau-tutor/s4-giam-buoc.md`):
 *   Đề xuất 2 (hỏi một lần mỗi phiếu) đã bỏ theo N64: bàn giao không còn hỏi "vẫn làm thay" (PTA rà #1983) — `apiNho` / `quenXacNhan` gỡ.
 *   N56 ① → N64 (chủ SP 22/11): mở việc của GV khác làm thay được → vào thẳng form, không nút "Làm thay" / "Chỉ xem"; không quyền → tóm tắt.
 *     Nút dòng = tên hành động như chủ việc (không "Làm thay" / "Nhập hộ").
 */
import fs from 'node:fs';

export async function runPrS4LamThayTests(t: any) {
  const { checkAsync, check, assert } = t;
  const api: any = await import('../../../web/src/lib/api.ts');
  console.log('\nS4-LUAT · đề xuất 2 hỏi một lần mỗi phiếu · N56 ① làm thay vào thẳng form');

  /* N64 (PTA rà #1983): bàn giao không còn hỏi → bỏ `apiNho` / `quenXacNhan` (mã chết); `api` thường vẫn hỏi mỗi câu `canXacNhan` như cũ. */
  await checkAsync('S4 · api thường: mỗi lần 409 canXacNhan hỏi một lần rồi gửi lại kèm mã', async () => {
    const MA = 'Câu hỏi thử của phép kiểm';
    const goc = globalThis.fetch;
    globalThis.fetch = (async (_url: string, init?: RequestInit) => {
      const da = String(((init?.headers ?? {}) as Record<string, string>)['x-xac-nhan'] ?? '').split(',').map(decodeURIComponent).includes(MA);
      return da ? { ok: true, status: 200, text: async () => '{"ok":true}' } as Response
        : { ok: false, status: 409, text: async () => JSON.stringify({ error: MA, details: { canXacNhan: true, ma: MA } }) } as Response;
    }) as typeof fetch;
    let hoi = 0;
    const bo = api.datHoiXacNhan(async () => { hoi += 1; return true; });
    try {
      await api.api.put('/x', {}); await api.api.put('/x', {});
      assert(hoi === 2 && !('apiNho' in api) && !('quenXacNhan' in api), `api thường hỏi mỗi lần: ${hoi}`);
    } finally { bo(); globalThis.fetch = goc; }
  });

  check('S4 · hai panel bàn giao không còn apiNho / quenXacNhan / chú thích "vẫn làm thay"', () => {
    for (const f of ['BanGiaoGvPanel.tsx', 'BanGiaoPanel.tsx']) {
      const s = fs.readFileSync(`web/src/modules/classes/${f}`, 'utf8');
      assert(!/apiNho|quenXacNhan|apiPhieu|vẫn làm thay/.test(s), f);
    }
  });

  check('S4 N64 · HoTroHocVienTab: làm thay được → form ngay (khoaPanel chỉ khi không quyền); không nút "Làm thay" / "Chỉ xem"; nút dòng = tên hành động', () => {
    const s = fs.readFileSync('web/src/modules/congViec/HoTroHocVienTab.tsx', 'utf8');
    assert(!/TomTatTheoDoi|khoaPanel/.test(s), 'còn tóm tắt / khoaPanel (KC-2: mọi việc mở form ngay)');
    assert(!/onLamThay|onThoi|setChiXem|t\('Làm thay'\)}<\/button>|t\('Chỉ xem'\)}<\/button>/.test(s), 'không còn nút Làm thay / Chỉ xem');
    const ds = fs.readFileSync('web/src/modules/congViec/DanhSachViec.tsx', 'utf8');
    assert(!/t\('Nhập hộ'\)|t\('Làm thay'\)/.test(ds), 'DanhSachViec: nút dòng không "Làm thay" / "Nhập hộ"');
    for (const f of ['server/src/classes/banGiao.ts', 'server/src/classes/banGiaoGv.ts']) assert(!/canXacNhan/.test(fs.readFileSync(f, 'utf8')), `${f}: không còn hộp hỏi làm thay`);
  });

  /* bcph 30/11 (chủ SP chốt (5), thay N56 ① / N64 phần dải): có quyền sửa → bấm là làm ngay; KHÔNG dải "Bạn đang làm thay …", nhãn "Làm thay · …" / "· viết hộ" /
     "Bạn nhập hộ", số đếm "n làm thay", nút "Viết hộ" / "Nhập hộ"; người phụ trách ở trường "Phụ trách" bình thường; quyền máy chủ không đổi. */
  check('bcph · bỏ "làm thay" toàn web: không dải / nhãn / số đếm / nút; Báo cáo PH mở thẳng form khi viết được', () => {
    const quet = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((x) => x.isDirectory() ? quet(`${d}/${x.name}`) : /\.tsx?$/.test(x.name) ? [`${d}/${x.name}`] : []);
    const CAM = /DaiLamThay|daiLamThay|t\('(Làm thay|Viết hộ|viết hộ|Bạn nhập hộ[^']*|Bạn đang làm thay[^']*|\{n\} làm thay|Nhập hộ \{mon\}|\{ten\} nhập hộ CX|Bạn làm thay được\.|Bạn nhập hộ được\.|[^']*— bạn làm thay\.)'/;
    const sai = [...quet('web/src'), ...quet('shared/domain')].filter((f) => CAM.test(fs.readFileSync(f, 'utf8')));
    assert(!sai.length, 'còn chữ / dải làm thay: ' + sai.join(', '));
    assert(!fs.existsSync('web/src/ui/DaiLamThay.tsx'), 'gỡ DaiLamThay.tsx');
    const tab = fs.readFileSync('web/src/modules/classes/TabBaoCaoPh.tsx', 'utf8') + fs.readFileSync('web/src/modules/classes/VietBc.tsx', 'utf8');
    /* N172 (chủ SP 08/12): mọi người mở cùng một form (khoá khi không viết được) — không còn panel đọc trung gian. */
    assert(!/function PanelDocBc/.test(tab) && tab.includes('<PanelVietBc '), 'ô Báo cáo PH: mở thẳng form (không panel đọc trung gian)');
    assert(!/onVietHo/.test(tab), 'PanelDocBc không còn nút Viết hộ');
  });

  /* PTA chốt 30/11 [XM] #2372: đầu nhóm "n việc · m quá hạn" đếm ĐÚNG danh sách đang nhìn (Của tôi / Của GV / Tất cả) — không "0 việc" trên dòng của GV khác.
     Badge menu + số tab vẫn chỉ việc của tôi (`cuaBan`). */
  check('bcph · đầu nhóm Công việc đếm theo danh sách đang nhìn (không lọc dòng của người khác)', () => {
    const s = fs.readFileSync('web/src/modules/congViec/HoTroHocVienTab.tsx', 'utf8');
    const dem = s.slice(s.indexOf('const demMuc = useMemo('), s.indexOf('// ----', s.indexOf('const demMuc = useMemo(')));
    assert(dem.length > 50 && !/cuaBan\(/.test(dem), 'demMuc không lọc cuaBan');
    const ds = fs.readFileSync('web/src/modules/congViec/DanhSachViec.tsx', 'utf8');
    const tach = ds.slice(ds.indexOf('const tachNhom = '), ds.indexOf('export function DanhSachViec'));   // CV-1: một mục một thẻ (hàm mũi tên)
    assert(tach.length > 50 && !/lamThay/.test(tach), 'tachNhom không bỏ dòng làm được của người khác');
    assert(/badgeTab\(dongCuaTab\(cuaBan\(items\), k\)(, homNay)?\)/.test(s), 'số tab vẫn đếm việc của tôi');
  });
}
