/**
 * N286 (chủ SP 19/12): TVV chuyển lớp được cho HV đang học lớp thuộc chi nhánh TVV được gán — xem trước, ra, sửa, huỷ, khôi phục, "Ngay hôm nay" + Hoàn tác, nhiều HV.
 * Quyền hẹp suy từ vai (`laTvvChiNhanh` trong `duocChuyenLop`): không `class.edit` / `cycle.edit`, không chốt lộ trình, không đụng quyết định Cuối khoá Head chốt.
 * Kèm: `huy-lenh` / `khoi-phuc-lenh` hàng loạt (nút Hoàn tác của MỘT HV cũng đi đường này) theo luật chuyển lớp — trước đòi `cycle.edit`, CX / Lead TVV bị 403.
 * Đường quyền gọi HTTP thật. Tệp độc lập (bản chép DB riêng) nên ghi thẳng, mỗi phép một HV mới.
 */
export async function runPrN286Tests(t: any) {
  const { checkAsync, assert, conn, P, TODAY, addDays } = t;
  const accounts: any = await import('../platform/accounts.ts');
  const intake: any = await import('../classes/intake.ts');
  const classes: any = await import('../classes/classes.ts');
  const { PERMISSIONS, ROLE_LABEL } = await import('../../../shared/domain/index.ts') as any;
  const { loadPrincipal, can, laAdminCua } = await import('../permissions.ts') as any;
  const { chayTrongRequest, soCauSql, xoaNho, voiXacNhan } = await import('../platform/nguCanhRequest.ts') as any;
  const { createApp } = await import('../app.ts');
  console.log('\nN286 TVV CHUYỂN LỚP · trong chi nhánh được gán · chi nhánh khác / hết vai 403 · CX, Lead TVV huỷ + Hoàn tác được');

  const hang = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const lop = (code: string) => mot('SELECT id FROM classes WHERE code = ?', code).id as number;
  const FT = lop('MB FT 101'), FT2 = lop('MB FT 102'), CP = lop('CP FT 110');
  const LENH_HEAD = 'HV đã có quyết định lộ trình do Head chốt — nhờ Head sửa hoặc huỷ.';

  let soTk = 0;
  const taiKhoan = (role: string, cn: string[]) => accounts.createAccount(P.admin, { email: `n286.${role}.${++soTk}${accounts.EMAIL_SUFFIX}`, password: `matkhau-n286-${soTk}`,
    fullName: `N286 ${role} ${soTk}`, roles: [{ role, branches: cn }] }).userId as number;
  const tvv = taiKhoan('consultant', ['MB']), tvvCp = taiKhoan('consultant', ['CP']), cx = taiKhoan('cx', []), lead = taiKhoan('lead_consultant', ['MB']);
  const bpxl = taiKhoan('scheduler', ['MB']), gv = taiKhoan('teacher', ['MB']), ad = taiKhoan('office_admin', ['MB']);
  const head = P.mbManager.userId as number;
  let dem = 0;
  const moiEm = (): number => {
    const ten = `N286 HV ${++dem}`;
    intake.commitIntake(P.admin, { classId: FT, rows: [{ fullName: ten, target: 7, email: `n286.hv${dem}@example.com`, dob: '2010-01-01' }], idempotencyKey: `n286-${dem}` });
    return mot('SELECT id FROM students WHERE full_name = ?', ten).id as number;
  };
  const lenhCho = (sid: number) => mot(`SELECT * FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`, sid);
  const lopCua = (sid: number) => mot(`SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'active'`, sid)?.class_id as number | undefined;
  /** Quyết định chờ thành "Cuối khoá do Head chốt" (điều kiện của `khoaLenhNguoiKhac`). */
  const headChot = (sid: number) => conn.prepare(`UPDATE lenh_chuyen_lop SET boi_canh = 'cuoi-khoa', nguoi_ra_lenh = ? WHERE student_id = ?`).run(head, sid);

  const may = createApp().listen(0);
  const goc = `http://127.0.0.1:${(may.address() as any).port}/api`;
  const ck = new Map<number, string>();
  const goi = async (u: number, method: string, url: string, body?: unknown): Promise<{ status: number; json: any }> => {
    if (!ck.has(u)) {
      const s = await fetch(`${goc}/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: u }) });
      ck.set(u, (s.headers.get('set-cookie') ?? '').split(';')[0]);
    }
    const r = await fetch(`${goc}${url}`, { method, headers: { 'content-type': 'application/json', cookie: ck.get(u)! }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: r.status, json: await r.json().catch(() => null) };
  };
  const duoc = (r: { status: number; json: any }, viec: string) => assert(r.status === 200 && !r.json?.failed?.length, `${viec}: ${r.status} ${JSON.stringify(r.json?.error ?? r.json?.failed)}`);
  const tuanSau = addDays(TODAY, 14 - ((new Date(`${TODAY}T00:00:00Z`).getUTCDay() + 6) % 7));
  const ra = (u: number, sid: number, den = FT2, tuan = tuanSau) => goi(u, 'POST', `/students/${sid}/transfer`, { toClassId: den, tuan, lyDo: 'Thử N286', mucTieu: 6.5 });
  const lo = (u: number, viec: string, ids: number[]) => goi(u, 'POST', '/hang-loat-hoc-vien', { viec, studentIds: ids });

  try {
    await checkAsync('N286-1 · TVV đúng chi nhánh, một HV (không phải HV mình phụ trách): ô lớp, xem trước, ra, sửa, huỷ, khôi phục; lớp đích chi nhánh khác được', async () => {
      const a = moiEm();
      const ds = await goi(tvv, 'GET', `/chuyen-lop/lop-dich?studentId=${a}`);
      duoc(ds, 'ô lớp');
      assert(ds.json.lop.some((l: any) => l.id === FT2) && ds.json.lop.some((l: any) => l.id === CP), 'ô lớp có lớp MB + chi nhánh khác');
      duoc(await goi(tvv, 'GET', `/students/${a}/chuyen-lop?toClassId=${FT2}`), 'xem trước');
      duoc(await ra(tvv, a), 'ra');
      const id = lenhCho(a)?.id;
      assert(lenhCho(a)?.lop_dich_id === FT2, 'quyết định chờ đúng lớp');
      duoc(await ra(tvv, a, CP), 'sửa ở panel sang lớp chi nhánh khác');
      assert(lenhCho(a)?.id === id && lenhCho(a).lop_dich_id === CP, 'sửa đúng quyết định đó');
      duoc(await goi(tvv, 'PATCH', `/lenh-chuyen/${id}`, { lyDo: 'Sửa lý do' }), 'sửa lý do');
      duoc(await goi(tvv, 'POST', `/lenh-chuyen/${id}/huy`, {}), 'huỷ');
      assert(!lenhCho(a), 'đã huỷ');
      duoc(await lo(tvv, 'khoi-phuc-lenh', [a]), 'Hoàn tác huỷ');
      assert(lenhCho(a)?.id === id, 'khôi phục đúng quyết định');
      duoc(await lo(tvv, 'huy-lenh', [a]), 'Hoàn tác sau khi ra quyết định');
      assert(!lenhCho(a), 'Hoàn tác: hết quyết định');
    });

    await checkAsync('N286-2 · TVV nhiều HV lớp FT: ra từng HV, Huỷ chuyển lớp cả lô (xem trước + chạy) + Hoàn tác', async () => {
      const ids = [moiEm(), moiEm()];
      for (const s of ids) duoc(await ra(tvv, s), 'ra');
      const xt = await goi(tvv, 'POST', '/hang-loat-hoc-vien/xem-truoc', { viec: 'huy-lenh', studentIds: ids });
      assert(xt.status === 200 && xt.json.tong.duoc === 2, `xem trước: ${xt.status} ${JSON.stringify(xt.json)}`);
      const h = await lo(tvv, 'huy-lenh', ids); duoc(h, 'huỷ lô');
      assert(h.json.ok.length === 2 && !ids.some(lenhCho), 'đã huỷ cả hai');
      const k = await lo(tvv, 'khoi-phuc-lenh', ids); duoc(k, 'khôi phục lô');
      assert(k.json.ok.length === 2 && ids.every(lenhCho), 'đã khôi phục cả hai');
    });

    await checkAsync('N286-3 · TVV chuyển "Ngay hôm nay" → Hoàn tác: HV về lớp cũ; dải hồ sơ có nút Hoàn tác / Huỷ đúng quyền', async () => {
      const a = moiEm();
      const r = await ra(tvv, a, FT2, TODAY); duoc(r, 'chuyển ngay');
      assert(lopCua(a) === FT2 && r.json.dao, `đã sang lớp mới: ${JSON.stringify(r.json)}`);
      const nut = async (u: number) => (await goi(u, 'GET', `/students/${a}`)).json?.dai?.nut ?? [];
      assert((await nut(tvv)).includes('hoan-tac-chuyen'), `dải: ${await nut(tvv)}`);
      assert((await goi(tvvCp, 'POST', `/students/${a}/hoan-tac-chuyen-ngay`, { dao: r.json.dao })).status === 403 && lopCua(a) === FT2, 'TVV chi nhánh khác 403');
      duoc(await goi(tvv, 'POST', `/students/${a}/hoan-tac-chuyen-ngay`, { dao: r.json.dao }), 'Hoàn tác');
      assert(lopCua(a) === FT, 'về lớp cũ');
      duoc(await ra(tvv, a), 'ra lại');
      for (const [ten, u] of [['TVV', tvv], ['Admin', ad], ['Head', head], ['CX', cx]] as const) assert((await nut(u)).includes('huy-lenh'), `${ten}: dải Sắp chuyển có nút Huỷ: ${await nut(u)}`);
      assert(!(await nut(gv)).includes('huy-lenh'), 'GV không nút Huỷ');
    });

    await checkAsync('N286-4 · TVV chi nhánh khác, TVV đổi chi nhánh, TVV hết vai, GV, BPXL: 403 ở mọi đường, dữ liệu không đổi', async () => {
      const a = moiEm(), b = moiEm(), c = moiEm();
      duoc(await ra(head, b), 'Head ra');
      duoc(await ra(head, c), 'Head ra'); duoc(await lo(head, 'huy-lenh', [c]), 'Head huỷ');
      const id = lenhCho(b).id;
      const doi = taiKhoan('consultant', ['MB']), het = taiKhoan('consultant', ['MB']);
      voiXacNhan(() => accounts.setRoles(P.admin, doi, [{ role: 'consultant', branches: ['CP'] }]));
      conn.prepare(`UPDATE user_roles SET status = 'ended' WHERE user_id = ?`).run(het);
      xoaNho();
      const sai: string[] = [];
      for (const [ten, u] of [['TVV CP', tvvCp], ['TVV đổi CN', doi], ['TVV hết vai', het], ['GV', gv], ['BPXL', bpxl]] as const) {
        for (const [viec, m, url, body] of [
          ['xem trước', 'GET', `/students/${a}/chuyen-lop?toClassId=${FT2}`],
          ['ra', 'POST', `/students/${a}/transfer`, { toClassId: FT2, tuan: tuanSau, lyDo: 'x' }],
          ['ra hôm nay', 'POST', `/students/${a}/transfer`, { toClassId: FT2, tuan: TODAY, lyDo: 'x' }],
          ['sửa', 'PATCH', `/lenh-chuyen/${id}`, { lyDo: 'x' }],
          ['huỷ', 'POST', `/lenh-chuyen/${id}/huy`, {}],
          ['xem trước huỷ lô', 'POST', '/hang-loat-hoc-vien/xem-truoc', { viec: 'huy-lenh', studentIds: [b] }],
          ['huỷ lô', 'POST', '/hang-loat-hoc-vien', { viec: 'huy-lenh', studentIds: [b] }],
          ['khôi phục lô', 'POST', '/hang-loat-hoc-vien', { viec: 'khoi-phuc-lenh', studentIds: [c] }],
        ] as [string, string, string, unknown?][]) {
          const r = await goi(u, m, url, body);
          if (r.status !== 403) sai.push(`${ten} ${viec}: ${r.status} ${r.json?.error ?? ''}`);
        }
      }
      assert(!sai.length, sai.join(' | '));
      assert(!lenhCho(a) && lopCua(a) === FT && lenhCho(b)?.id === id && !lenhCho(c), 'dữ liệu không đổi');
      const cau = (await ra(gv, a)).json.error as string;
      assert(cau.includes(ROLE_LABEL.consultant), `câu chặn kể TVV: ${cau}`);
    });

    await checkAsync('N286-5 · quyết định Cuối khoá Head chốt: TVV / CX / Admin không sửa, huỷ, khôi phục (câu "nhờ Head", cả lô); TVV không chốt cả lớp, nháp lộ trình', async () => {
      const a = moiEm(), b = moiEm();
      for (const s of [a, b]) { duoc(await ra(head, s), 'Head ra'); headChot(s); }
      const id = lenhCho(a).id;
      duoc(await lo(head, 'huy-lenh', [b]), 'Head huỷ');
      const sai: string[] = [];
      assert((await goi(head, 'GET', `/students/${a}/chuyen-lop`)).json?.lenh?.khoa === null, 'Head: panel sửa được');
      for (const [ten, u] of [['TVV', tvv], ['CX', cx], ['Admin', ad]] as const) {
        const khoa = (await goi(u, 'GET', `/students/${a}/chuyen-lop`)).json?.lenh?.khoa;   // panel chỉ hiện, không bày nút Huỷ / Lưu rồi 403
        if (khoa !== LENH_HEAD) sai.push(`${ten} panel: ${khoa}`);
        for (const [viec, r] of [
          ['ghi đè', await ra(u, a)], ['sửa', await goi(u, 'PATCH', `/lenh-chuyen/${id}`, { lyDo: 'x' })], ['huỷ', await goi(u, 'POST', `/lenh-chuyen/${id}/huy`, {})],
          ['huỷ lô', await lo(u, 'huy-lenh', [a])], ['khôi phục lô', await lo(u, 'khoi-phuc-lenh', [b])],
        ] as const) {
          const cau = r.json?.error ?? r.json?.failed?.[0]?.message;
          if ((r.status === 200 && !r.json?.failed?.length) || cau !== LENH_HEAD) sai.push(`${ten} ${viec}: ${r.status} ${cau}`);
        }
        /* Kết thúc học cả lô huỷ luôn quyết định chờ → HV này phải bị bỏ ngay ở bước xem trước, cùng câu như hộp một HV. */
        for (const viec of ['ket-thuc', 'huy-lenh']) {
          const kt = await goi(u, 'POST', '/hang-loat-hoc-vien/xem-truoc', { viec, studentIds: [a] });
          if (kt.json?.rows?.[0]?.lyDoBo !== LENH_HEAD) sai.push(`${ten} xem trước ${viec}: ${kt.status} ${kt.json?.rows?.[0]?.lyDoBo}`);
        }
      }
      assert(!sai.length, sai.join(' | '));
      assert(lenhCho(a)?.id === id && !lenhCho(b), 'quyết định của Head không đổi');
      const th = lop('MB FOU 12');
      for (const [viec, m, url, body] of [
        ['chốt cả lớp', 'POST', `/classes/${th}/transition`, { dongs: [] }], ['nháp lộ trình', 'PUT', `/classes/${th}/lo-trinh-nhap`, { dong: [] }],
        ['Hoàn tác chốt cả lớp', 'POST', `/classes/${th}/hoan-tac-chuyen-ngay`, { dao: 1 }],
      ] as const) {
        const r = await goi(tvv, m, url, body);
        assert(r.status === 403 || (viec === 'Hoàn tác chốt cả lớp' && r.status === 404), `${viec}: ${r.status} ${r.json?.error}`);
      }
    });

    await checkAsync('N286-6 · không lan quyền: TVV không sửa lớp / chu kỳ, không là Admin; cờ lớp chỉ thêm Chuyển lớp; Xoá / Lưu trữ lô 403', async () => {
      const p = loadPrincipal(tvv);
      assert(!can(p, PERMISSIONS.CLASS_EDIT, { classId: FT }) && !can(p, PERMISSIONS.CYCLE_EDIT, { classId: FT }) && !laAdminCua(p, { classId: FT }), 'quyền gốc không đổi');
      xoaNho();
      const v = classes.classOverview(p, FT).viewer;
      assert(v.coTheChuyenLop === true, 'cờ chuyển lớp');
      for (const k of ['coTheChuyenTiep', 'coTheTamDung', 'coTheNhapThiThat', 'coTheSuaLoTrinh', 'canSuaLoTrinh', 'canEditProgress', 'canEditSchedule', 'canAssign', 'coTheXoaKetThuc', 'coTheKetThucLop', 'coTheSuaHocVien'])
        assert(!v[k], `${k} phải tắt`);
      assert((await goi(tvv, 'GET', `/classes/${CP}/overview`)).status === 403, 'lớp chi nhánh khác: không mở được');
      const a = moiEm();
      for (const viec of ['xoa', 'luu-tru', 'bo-luu-tru']) { const r = await goi(tvv, 'POST', '/hang-loat-hoc-vien/xem-truoc', { viec, studentIds: [a] }); assert(r.status === 403, `${viec}: ${r.status}`); }
      const hs = (await goi(tvv, 'GET', `/students/${a}`)).json;
      assert(hs.lopHoc?.quyen.chuyenLop === true && !hs.lopHoc.quyen.deXuatChuyenLop && !hs.lopHoc.quyen.ghiLoTrinhTiep && !hs.viewer.coTheXoa && !hs.viewer.coTheNhapThiThat, `hồ sơ: ${JSON.stringify(hs.lopHoc)} ${JSON.stringify(hs.viewer)}`);
    });

    await checkAsync('N286-7 · CX / Lead TVV: huỷ lô + Hoàn tác quyết định mình ra (trước: 403 vì đòi cycle.edit)', async () => {
      for (const [ten, u] of [['CX', cx], ['Lead TVV', lead]] as const) {
        const a = moiEm();
        duoc(await ra(u, a), `${ten} ra`);
        duoc(await lo(u, 'huy-lenh', [a]), `${ten} huỷ`); assert(!lenhCho(a), `${ten}: đã huỷ`);
        duoc(await lo(u, 'khoi-phuc-lenh', [a]), `${ten} khôi phục`); assert(!!lenhCho(a), `${ten}: đã khôi phục`);
      }
    });

    await checkAsync('N286-8 · TVV ra quyết định: việc Báo PH + Nhận thông tin sinh đúng một lần (sửa không nhân đôi), không chuông cho chính TVV; huỷ → đóng', async () => {
      const a = moiEm();
      conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv, a);
      duoc(await ra(tvv, a), 'ra'); duoc(await ra(tvv, a, CP), 'sửa');
      const id = lenhCho(a).id as number;
      const bao = () => hang(`SELECT trang_thai FROM viec_bao_ph WHERE lenh_chuyen_id = ?`, id);
      const nhan = () => hang(`SELECT d.mau, v.trang_thai FROM viec_nhan_tin_dong d JOIN viec_nhan_tin v ON v.id = d.viec_id WHERE d.lenh_id = ? AND (d.mau IS NULL OR d.mau <> 'x')`, id);
      assert(bao().length === 1 && bao()[0].trang_thai === 'mo', `Báo PH: ${JSON.stringify(bao())}`);
      assert(nhan().length >= 1, `Nhận thông tin: ${JSON.stringify(nhan())}`);
      const soNhan = nhan().length;
      duoc(await ra(tvv, a, CP), 'lưu lại không đổi');
      assert(bao().length === 1 && nhan().length === soNhan, 'không nhân đôi');
      const cuaMinh = hang(`SELECT kind, title FROM notifications WHERE user_id = ? AND entity_type = 'student' AND entity_id = ?`, tvv, a);
      assert(!cuaMinh.length, `không chuông cho chính mình: ${JSON.stringify(cuaMinh)}`);
      duoc(await goi(tvv, 'POST', `/lenh-chuyen/${id}/huy`, {}), 'huỷ');
      assert(bao().every((x) => x.trang_thai !== 'mo') && !nhan().length, `huỷ → đóng: ${JSON.stringify(bao())} ${JSON.stringify(nhan())}`);
    });

    await checkAsync('N286-10 · tuyến Chuyển lớp ghi đúng vai người ra quyết định (trước: luôn "Head chuyển lớp")', async () => {
      const sai: string[] = [];
      for (const [vai, u] of [['TVV', tvv], ['Admin', ad], ['CX', cx], ['Lead TVV', lead], ['Head', head]] as const) {
        const a = moiEm(); duoc(await ra(u, a), vai);
        const t = await goi(head, 'GET', `/tuyen/chuyen_lop/${lenhCho(a).id}`);
        const ten = (t.json?.tuyen ?? t.json)?.buoc?.[0]?.ten;
        if (ten !== `${vai} chuyển lớp`) sai.push(`${vai}: ${t.status} ${ten}`);
      }
      assert(!sai.length, sai.join(' | '));
    });

    await checkAsync('N286-11 · HV đã sang chi nhánh khác: TVV chi nhánh cũ xem trước Khôi phục / Huỷ quyết định không thấy tên, mã, lớp; HV còn ở lớp nguồn vẫn Hoàn tác được', async () => {
      const a = moiEm(), b = moiEm();
      for (const s of [a, b]) { duoc(await ra(tvv, s), 'ra'); duoc(await lo(tvv, 'huy-lenh', [s]), 'huỷ'); }
      duoc(await ra(head, a, CP, TODAY), 'sang CP ngay hôm nay');
      assert(lopCua(a) === CP, 'HV đã ở lớp CP');
      assert((await goi(tvv, 'GET', `/students/${a}`)).status === 403, 'TVV cũ không còn mở được hồ sơ');
      for (const viec of ['khoi-phuc-lenh', 'huy-lenh']) {
        const mot = await goi(tvv, 'POST', '/hang-loat-hoc-vien/xem-truoc', { viec, studentIds: [a] });
        assert(mot.status === 403, `${viec} một HV: ${mot.status} ${JSON.stringify(mot.json?.rows)}`);
      }
      const ca = await goi(tvv, 'POST', '/hang-loat-hoc-vien/xem-truoc', { viec: 'khoi-phuc-lenh', studentIds: [a, b] });
      const d = ca.json?.rows?.find((x: any) => x.studentId === a);
      assert(ca.status === 200 && d?.ten === `#${a}` && d.ma === '' && d.lop === null, `cả lô: ${JSON.stringify(d)}`);
      assert((await lo(tvv, 'khoi-phuc-lenh', [a])).status === 403 && !lenhCho(a), 'gọi thẳng: 403');
      duoc(await lo(tvv, 'khoi-phuc-lenh', [b]), 'HV còn ở lớp nguồn'); assert(!!lenhCho(b), 'đã khôi phục');
    });

    await checkAsync('N286-9 · compute: quyền suy từ vai đã nạp — `duocChuyenLop` chỉ đọc chi nhánh của lớp một lần (nhớ trong request)', async () => {
      const { duocChuyenLop } = await import('../classes/quyenChuyenLop.ts') as any;
      const p = loadPrincipal(tvv);
      const cau = chayTrongRequest('GET', () => { const n = soCauSql(); for (let i = 0; i < 30; i++) duocChuyenLop(p, FT); return soCauSql() - n; });
      assert(cau <= 1, `${cau} câu / 30 lần`);
    });
  } finally { may.close(); }
}
