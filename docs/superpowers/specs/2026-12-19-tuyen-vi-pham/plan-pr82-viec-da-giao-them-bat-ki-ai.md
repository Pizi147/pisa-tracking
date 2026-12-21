# PR-82 · Việc đã giao + thêm bất kì ai vào việc (N287) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development (recommended) or executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Giao việc và thêm người theo dõi cho bất kì tài khoản đang hoạt động nào, không xét chi nhánh hay vai; người giao lọc được "Đã giao"; người phụ trách việc con tự theo dõi việc chính.

**Architecture:** Code đang trộn hai câu hỏi làm một. Tách ra: "ai được chọn TAY" dùng `CON_LAM` mới (chỉ cần còn làm việc ở trường); "ai là người MẶC ĐỊNH theo luật" giữ `HOAT_DONG_O` (xét chi nhánh). Đổi thân các hàm kiểm chung thay vì sửa từng nơi gọi. "Đã giao" là một cờ `toiGiao` trên dòng Đang theo dõi sẵn có, không thêm đường API, không thêm bảng.

**Tech Stack:** Node + TypeScript + libsql (`server/src`), React (`web/src`), phép kiểm tự viết (`server/src/tests`).

**Spec:** `plan.md` dòng N287 (`grep -n "^| N287 " plan.md`). Đọc thêm N58, N59, N164 ③, N197, N226, N258, N279 ③.

**Model:** Opus 5.5 · high (phương án B: Sonnet 5.5 · high). Một session con, worktree mới từ `origin/main`, **mở ngay** (PTA rà 20/12). PR-75 đang chạy chỉ đổi vài dòng ở `giaoViec.ts`, `mywork.ts`, `routes/index.ts`, `tinhHinh.ts`, `baoPhTvv.ts`, `tocDoDuong.ts`, không phải nền của PR này: khi PR-75 merge thì gộp `origin/main`, giải xung đột, rồi mới xin lượt check. KHÔNG mở PR trước khi PR-75 merge. PR-76, PR-79 (chưa mở) trùng `mgmttasks.ts`, `sosCha.ts` nên chạy SAU PR-82.

**Trạng thái:** chủ SP duyệt 20/12 ("kiểm tra kế hoạch PR 82 1 lần nữa rồi làm đi nhé"). PTA đã đọc lại từng việc với code main `8785347f1` và sửa kế hoạch; phép kiểm trong tệp này chưa chạy thử. Chỗ nào code khác kế hoạch: theo mục đích của N287, ghi vào `ban-giao-pr82.md`; đụng quyền hay luật thì hỏi PTA.

## Global Constraints

- Lời chủ SP: "luôn luôn được add BẤT KÌ AI vào trong TẤT CẢ CÁC LOẠI TASK nếu người ta muốn, tất nhiên những người liên quan sẽ được recommend và hiện lên trước".
- Người MẶC ĐỊNH theo luật vẫn chọn theo chi nhánh. Không đổi luật ai là mặc định.
- Giao việc không cấp quyền chốt: Chốt / Xét lại lộ trình vẫn `coTheChotLoTrinh`, Xếp lịch MT vẫn `PLAN_WEEK` ở đường ghi.
- Người ngoài chi nhánh chỉ xem / làm đúng việc đó, không mở hồ sơ HV. SĐT PH giữ luật cũ.
- AI được đổi người / thêm người theo dõi: KHÔNG đổi (`coTheDoiNguoi`, `coTheSuaTheoDoi`).
- N94 / B25: dòng việc không ghi ai giao. K4: không thêm nút khi thao tác sẵn có làm được. K6: nhãn 1–3 từ.
- Không migrate, không bảng mới, không ghi DB thật (K22, K25). Không commit ảnh (K14).
- Số dòng có thể lệch: tìm theo TÊN hàm.
- **HV đổi lớp (giữ N58 ② ⑦, thu hẹp theo N287):** em sang CHI NHÁNH khác → người được giao không có vai ở chi nhánh mới trả việc về người theo luật, như cũ. Em đổi lớp CÙNG chi nhánh → người chọn tay giữ việc.
- **Hai câu hỏi về quyền, không trộn:** người ĐƯỢC GIAO / NGƯỜI GIAO của đúng việc đó → `conLam`. Quyền đến từ việc khác (người trả vi phạm `nguoi_tra`, người lập nháp, người nhận theo luật) → vẫn `conHieuLuc` (xét chi nhánh), AU-2111 R1 còn nguyên.
- **Giao diện (K15):** Intent trước, impeccable (`polish`, `clarify`), rồi unslop chế độ polish trong phạm vi PR. unslop muốn đổi lớn thì vẽ mockup trước | sau gửi PTA, không đưa vào code.
- `libsql` báo lỗi khi truyền thừa tham số: bỏ điều kiện chi nhánh thì bỏ luôn tham số của nó, trừ khi `?N` còn dùng ở chỗ khác trong câu.
- **Tốc độ + compute (K18):** `/my-work` và `/my-work/theo-doi` KHÔNG thêm câu SQL nào; ô chọn người vẫn một câu; `doiPhuTrach` thêm vài câu ghi khi việc thuộc một tuyến. Đo trước / sau bằng `tocDoDuong.ts`, ghi vào mô tả PR.

## Ngoài PR này (PR-83)

Các việc TÍNH LÚC ĐỌC, không có dòng riêng: Case, Nhập điểm, Báo cáo PH (người theo dõi, `theoDoiViec.ts`) và các loại đổi người ở `ghiDe.ts` (Khai bậc, Kỳ vọng đầu ra, Báo cáo PH, BC PH quá hạn, dữ liệu MT / thi). Panel của chúng mở bằng quyền xem LỚP: bỏ chặn ô chọn mà không mở cổng đọc thì người được thêm bấm vào gặp lỗi. Nhắc "@" người chưa xem được Case / SOS cũng thuộc PR-83. PR-82 giữ nguyên chặn cũ ở các chỗ này và không làm ô chọn hiện người chọn xong bị từ chối (Task 5 bước 4).

## Tệp đụng

| Tệp | Việc |
|---|---|
| `server/src/worklist/hieuLuc.ts` | thêm `CON_LAM`, `conLam`; `conHieuLuc` GIỮ NGUYÊN |
| `server/src/yThuc/{access,baoPhTvv,tinhHinh,xuLy}.ts`, `server/src/duyet/loaiYeuCau.ts` | quyền của người được giao: `conHieuLuc` → `conLam` (Task 1 bước 5) |
| `server/src/classes/luatLoTrinh.ts`, `server/src/students/students.ts` | báo em nào đổi chi nhánh thật |
| `server/src/worklist/giaoViec.ts` | kiểm người nhận, theo dõi, dọn việc, tự theo dõi việc chính, `toiGiao` |
| `server/src/worklist/mgmttasks.ts` | việc tay: phụ trách / theo dõi, chi nhánh mặc định, việc con |
| `server/src/worklist/{khungViec,binhLuan,theoDoiViec}.ts`, `server/src/classes/banGiaoGv.ts`, `server/src/yThuc/{phoiHop,tuyen,sosCha}.ts`, `server/src/phanTich/viecDaXong.ts` | điều kiện của người được giao tay |
| `server/src/platform/{timNguoi,nav}.ts`, `server/src/routes/index.ts`, `shared/domain/{people,dieuHuong}.ts`, `web/src/modules/worklist/duongTongQuan.ts` | ô chọn người cả trường; mục Công việc của Head tutor |
| `web/src/modules/congViec/{KhoiGiaoViec,TabTheoDoi,BinhLuanViec}.tsx`, `web/src/modules/worklist/{MgmtTasksPage,PanelViecNhap}.tsx` | ô chọn; chip "Đã giao" |
| `server/src/tests/prN287.tests.ts` (mới), `run.ts`, `tocDoDuong.ts`, phép cũ ở Task 7 | phép kiểm |

---

### Task 1: Người chọn tay không xét chi nhánh (việc có khối giao)

**Files:**
- Modify: `server/src/worklist/hieuLuc.ts:9-25`
- Modify: `server/src/worklist/giaoViec.ts` (các hàm ở bảng bước 4)
- Modify: `server/src/yThuc/{access,baoPhTvv,tinhHinh,xuLy}.ts`, `server/src/duyet/loaiYeuCau.ts:570`, `server/src/classes/luatLoTrinh.ts:404,445,766`, `server/src/students/students.ts:521` (bước 5)
- Modify: `server/src/worklist/khungViec.ts:61`, `server/src/worklist/theoDoiViec.ts:124`, `server/src/classes/banGiaoGv.ts:173,176,403,404`, `server/src/yThuc/phoiHop.ts:364`, `server/src/yThuc/tuyen.ts:675,791,794`, `server/src/yThuc/sosCha.ts:369,409`, `server/src/worklist/binhLuan.ts:239`
- Test: `server/src/tests/prN287.tests.ts` (tạo), `server/src/tests/run.ts` (sau khối `prGiaoViec`, ~9532)

**Interfaces:**
- Produces: `CON_LAM(uid: string): string` · `conLam(uid: number): boolean` · `THEO_DOI_CON(loai: LoaiTheoDoi, t: string, cn: string, viec?: string): string` · `kiemNguoiNhanLo(uids: readonly unknown[]): number[]` · `kiemNguoiNhan(uid: unknown): number`

- [ ] **Step 1: Viết phép kiểm hỏng** — tạo `server/src/tests/prN287.tests.ts`

```ts
/**
 * N287 (chủ SP 20/12): giao việc / thêm người theo dõi cho BẤT KÌ AI (không xét chi nhánh, vai); người phụ trách việc con tự theo dõi việc chính; lọc "Đã giao".
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrN287Tests(t: YThucTestKit) {
  const { checkAsync, assert, conn, TODAY, P, classId, addDays } = t as any;
  console.log('\nN287 · giao việc, theo dõi: bất kì ai · việc đã giao');
  const thu = async (fn: () => void | Promise<void>) => { conn.exec('BEGIN IMMEDIATE'); try { await fn(); } finally { conn.exec('ROLLBACK'); } };
  const ma = async (fn: () => unknown): Promise<number> => { try { await fn(); return 200; } catch (e: any) { if (e?.status) return e.status; throw e; } };
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const intake: any = await import('../classes/intake.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const bp: any = await import('../yThuc/baoPhTvv.ts');
  const bl: any = await import('../worklist/binhLuan.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const vh: any = await import('../worklist/mgmttasks.ts');
  const tn: any = await import('../platform/timNguoi.ts');
  const { myWork } = await import('../worklist/mywork.ts') as any;
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const ql = P.mbManager; const gvcn = P.coreTeacher; const lop = classId('MB FT 101');
  const MB = mot('SELECT branch_id AS b FROM classes WHERE id = ?', lop).b as number;
  const CP = mot("SELECT id FROM branches WHERE code = 'CP'").id as number;
  let so = 0;
  const taiKhoan = (ten: string, role: string, cn: string) => loadPrincipal(accounts.createAccount(P.admin, {
    email: `n287.${ten}.${++so}${accounts.EMAIL_SUFFIX}`, password: `matkhau-n287-${ten}`, fullName: `NHDN ${ten.toUpperCase()}`, roles: [{ role, branches: [cn] }],
  }).userId as number);
  const tvv = taiKhoan('tvv', 'consultant', 'MB');
  const xaGv = taiKhoan('xagv', 'teacher', 'CP'); const xaBpxl = taiKhoan('xabpxl', 'scheduler', 'CP'); const xaTvv = taiKhoan('xatvv', 'consultant', 'CP');
  const em = (): number => {
    const ten = `NHDN HV ${++so}`;
    intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `n287-${so}` } as any);
    const st = mot('SELECT id FROM students WHERE full_name = ?', ten);
    boLichTuTao(conn, mot("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", st.id).id);
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(tvv.userId, st.id);
    return st.id as number;
  };
  const baoPh = (sid: number): number => {
    const vid = viol.recordViolation(P.w1Teacher, { studentId: sid, category: 'conduct', ten: 'Nói chuyện riêng trong giờ', occurredOn: addDays(TODAY, -1) }).violation.id;
    const m = xu.xacNhanXuLy(gvcn, sid, { violationIds: [vid], performedOn: TODAY, performerName: null, note: 'Nhắc nhở HV sau giờ học' });
    return mot('SELECT id FROM viec_bao_ph WHERE measure_id = ?', m.id).id as number;
  };
  const BANG: Record<string, string> = { bao_ph: 'viec_bao_ph', phoi_hop: 'sos_coordination_actions', bo_sung_ho_so: 'viec_bo_sung_ho_so', chot_lo_trinh: 'viec_chot_lo_trinh' };
  const giao = (p: any, loai: string, id: number, uid: number | null) => gv.doiPhuTrach(p, loai, id, { userId: uid, phuTrachCu: mot(`SELECT phu_trach_id AS x FROM ${BANG[loai]} WHERE id = ?`, id).x });
  const coTheoDoi = (loai: string, id: number, uid: number) => !!mot('SELECT 1 AS x FROM viec_theo_doi WHERE loai = ? AND ref_id = ? AND user_id = ?', loai, id, uid);
  const dong = (p: any, loai: string, id: number) => { xoaNho(); const g = gv.viecTheoDoi(p).nhom.find((x: any) => x.loai === loai); return [...(g?.mo ?? []), ...(g?.vuaXong ?? [])].find((x: any) => x.refId === id); };

  await checkAsync('N287-1 · giao Trao đổi với PH cho GV chi nhánh khác: nhận, thấy ở Công việc, ghi kết quả được', () => thu(() => {
    const id = baoPh(em());
    const k = giao(tvv, 'bao_ph', id, xaGv.userId);
    assert(k.phuTrach[0].id === xaGv.userId, JSON.stringify(k.phuTrach));
    assert(coTheoDoi('bao_ph', id, tvv.userId), 'người giao tự vào theo dõi');
    xoaNho();
    assert(myWork(xaGv).items.some((x: any) => x.key === `bao-ph:${id}`), 'người nhận thấy ở Công việc');
    bp.ghiKetQuaBaoPh(xaGv, { viecIds: [id], ketQua: 'da_bao', ghiChu: 'Đã gọi PH, PH hứa nhắc HV' });
    assert(mot('SELECT trang_thai FROM viec_bao_ph WHERE id = ?', id).trang_thai === 'xong', 'ghi xong');
  }));
  await checkAsync('N287-2 · thêm theo dõi người chi nhánh khác, mọi vai (kể cả BPXL): thấy ở Đang theo dõi, không ghi được', () => thu(async () => {
    const id = baoPh(em());
    gv.themTheoDoi(ql, 'bao_ph', id, { userIds: [xaBpxl.userId, xaTvv.userId] });
    assert(coTheoDoi('bao_ph', id, xaBpxl.userId) && coTheoDoi('bao_ph', id, xaTvv.userId), 'đã thêm');
    gv.xemGiaoViec(xaTvv, 'bao_ph', id);
    assert(await ma(() => bp.ghiKetQuaBaoPh(xaTvv, { viecIds: [id], ketQua: 'da_bao', ghiChu: 'Không được ghi' })) === 403, 'theo dõi chỉ xem');
    assert(dong(xaBpxl, 'bao_ph', id) && dong(xaTvv, 'bao_ph', id), 'thấy ở Đang theo dõi');
  }));
  await checkAsync('N287-3 · tài khoản khoá → 400; người được giao bị khoá → việc về người theo luật', () => thu(async () => {
    const id = baoPh(em());
    giao(tvv, 'bao_ph', id, xaGv.userId);
    conn.prepare("UPDATE users SET status = 'locked' WHERE id IN (?, ?)").run(xaGv.userId, xaTvv.userId);
    assert(await ma(() => gv.themTheoDoi(ql, 'bao_ph', id, { userIds: [xaTvv.userId] })) === 400, 'tài khoản khoá');
    gv.donGiaoHetHieuLuc({ userId: xaGv.userId }, P.admin.userId);
    assert(mot('SELECT phu_trach_id AS x FROM viec_bao_ph WHERE id = ?', id).x === null, 'về theo luật');
  }));
  await checkAsync('N287-4 · theo dõi THEO VAI mà không có vai ở chi nhánh: không thấy như cũ; thêm tay: thấy', () => thu(() => {
    const id = baoPh(em());
    conn.prepare("INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) VALUES ('bao_ph', ?, ?, 'tvv', NULL, ?)").run(id, xaTvv.userId, new Date().toISOString());
    assert(!dong(xaTvv, 'bao_ph', id), 'nguồn theo vai: xét chi nhánh');
    conn.prepare("UPDATE viec_theo_doi SET nguon = 'tay' WHERE loai = 'bao_ph' AND ref_id = ? AND user_id = ?").run(id, xaTvv.userId);
    assert(dong(xaTvv, 'bao_ph', id), 'thêm tay: thấy');
  }));
  await checkAsync('N287-15 · HV đổi lớp: cùng chi nhánh → người chọn tay giữ việc; sang chi nhánh người đó không có vai → về người theo luật', () => thu(() => {
    const sid = em(); const id = baoPh(sid);
    giao(tvv, 'bao_ph', id, xaGv.userId);   // GV chỉ có vai CP, HV ở MB
    const pt = () => mot('SELECT phu_trach_id AS x FROM viec_bao_ph WHERE id = ?', id).x;
    gv.sauDoiChiNhanhEm([sid], ql.userId, []);
    assert(pt() === xaGv.userId, 'đổi lớp cùng chi nhánh: giữ việc');
    gv.sauDoiChiNhanhEm([sid], ql.userId, [sid]);
    assert(pt() === null, 'đổi chi nhánh: về người theo luật');
  }));
  await checkAsync('N287-16 · "Vi phạm bị trả lại" giao cho người chi nhánh khác: người đó sửa được vi phạm; người trả đã rời chi nhánh vẫn không rút được', () => thu(() => {
    /* Dựng yêu cầu trả lại như `prTraLai.tests.ts` (vi phạm → trả lại → việc `tra_lai` mở, `nguoi_tra` = gvcn), giao cho xaGv.
       (1) `access.ts` cho xaGv sửa đúng vi phạm đó, KHÔNG cho sửa vi phạm khác của cùng HV. (2) đổi vai gvcn sang CP → rút yêu cầu trả 403 (AU-2111 R1). */
  }));
  await checkAsync('N287-17 · ma trận: MỌI loại việc có khối giao, giao cho người chi nhánh khác → nhận, thấy ở Công việc, mở được panel', () => thu(() => {
    const thieu: string[] = [];
    for (const loai of gv.LOAI_GIAO) {
      const { bang, mo } = gv.BANG_VIEC_MO(loai);
      const r = mot(`SELECT id FROM ${bang} WHERE ${mo} LIMIT 1`);
      if (!r) { thieu.push(loai); continue; }
      gv.doiPhuTrach(P.admin, loai, r.id, { userId: xaGv.userId, phuTrachCu: mot(`SELECT phu_trach_id AS x FROM ${bang} WHERE id = ?`, r.id).x });
      gv.xemGiaoViec(xaGv, loai, r.id);
      xoaNho();
      assert(gv.viecGiaoChoToi(xaGv, { today: TODAY }).length + myWork(xaGv).items.length > 0, `${loai}: người nhận không thấy việc`);
    }
    assert(!thieu.length, `seed chưa có việc mở của loại: ${thieu.join(', ')} — dựng thêm, không bỏ qua`);
  }));
}
```

N287-16 để thân trống có chủ ý: viết thân theo hai ý trong chú thích, dùng hàm dựng sẵn có của `prTraLai.tests.ts`. N287-17: so đúng KHOÁ dòng của loại đó (mỗi loại một khoá ở `/my-work`), không chỉ đếm số dòng; loại nào ở mục khác (Meeting, khung) thì tìm ở mục đó.

Đăng ký ở `server/src/tests/run.ts`, ngay sau khối `prGiaoViec`:

```ts
// N287 (chủ SP 20/12): giao việc, theo dõi bất kì ai · việc đã giao
const { runPrN287Tests } = bocTep('prN287', await import('./prN287.tests.ts'));
await runPrN287Tests({ check, checkAsync, assert, assertThrows, conn, TODAY, P, addDays, classId, seedMax: SEED_MAX } as any);
```

- [ ] **Step 2: Chạy, phải hỏng**

Run: `npm run build:server && PISA_CHI_TEP=prN287 node dist-server/server/src/tests/run.js`
Expected: N287-1, N287-2 hỏng với "Người này không có tài khoản đang hoạt động ở chi nhánh của việc".

- [ ] **Step 3: Thêm `CON_LAM` ở `hieuLuc.ts`** (sau `HOAT_DONG_O`)

```ts
/** N287 (chủ SP 20/12): câu SQL — tài khoản `uid` còn làm việc ở trường (hoạt động, chưa xoá, còn ít nhất một vai), KHÔNG xét chi nhánh. Cho người được chọn TAY
    (phụ trách, người giao, theo dõi thêm tay); người MẶC ĐỊNH theo luật vẫn `HOAT_DONG_O`. */
export const CON_LAM = (uid: string) => HOAT_DONG_O(uid, 'ur_.branch_id');
export const conLam = (uid: number) => (db().prepare(`SELECT ${CON_LAM('?')} AS ok`).get(uid) as any).ok === 1;
```

`ur_` là bí danh `user_roles` bên trong `HOAT_DONG_O`; so `branch_id` với chính nó nên vai nào cũng đạt. `uid` xuất hiện đúng một lần nên một tham số là đủ.

**KHÔNG đổi `conHieuLuc`.** Hàm này còn gác quyền của người KHÔNG được giao việc (người trả vi phạm, người lập nháp): nới ở đây là mở quyền cho người đã rời chi nhánh. Nơi nào hỏi về người được giao thì đổi sang `conLam` từng chỗ (bước 5).

- [ ] **Step 4: Đổi các hàm kiểm ở `giaoViec.ts`**

```ts
/** N287: dòng theo dõi còn hiệu lực — thêm tay / được nhắc: còn làm việc là đủ; nguồn theo vai: còn vai ở chi nhánh việc như cũ. `t` = bí danh `viec_theo_doi`. */
export const THEO_DOI_CON = (loai: LoaiTheoDoi, t: string, cn: string, viec?: string) =>
  `(CASE WHEN ${t}.nguon IN ('tay', 'tag') THEN ${CON_LAM(`${t}.user_id`)} ELSE ${HD_VIEC(loai, `${t}.user_id`, cn, viec)} END)`;

export const laNguoiTheoDoi = (loai: LoaiTheoDoi, id: number, uid: number, branchId: number | null) =>
  !!db().prepare(`SELECT 1 FROM viec_theo_doi t WHERE t.loai = ?1 AND t.ref_id = ?2 AND t.user_id = ?3 AND ${THEO_DOI_CON(loai, 't', '?4', 't.ref_id')}`).get(loai, id, uid, branchId);

/** N287: MỌI tài khoản còn làm việc nhận / theo dõi được việc — không xét chi nhánh, vai. Một người sai → 400, giữ thứ tự, bỏ trùng. */
export function kiemNguoiNhanLo(uids: readonly unknown[]): number[] {
  const ids = [...new Set(uids.map(Number))];
  if (ids.some((id) => !Number.isInteger(id) || id <= 0)) throw badRequest('Chọn người nhận việc.');
  const ok = new Set((db().prepare(`SELECT CAST(j.value AS INTEGER) AS id FROM json_each(?) j WHERE ${CON_LAM('j.value')}`).all(JSON.stringify(ids)) as { id: number }[]).map((r) => r.id));
  if (ids.some((id) => !ok.has(id))) throw badRequest('Tài khoản này đã khoá hoặc không còn vai nào — chọn người khác.');
  return ids;
}
const kiemNguoiNhan = (uid: unknown): number => kiemNguoiNhanLo([uid])[0];
```

Trong `themTheoDoiDong`, giữ nguyên chữ ký và danh sách tham số, đổi điều kiện:

```ts
        WHERE u.id = ?6 AND CASE WHEN ?3 IN ('tay', 'tag') THEN ${CON_LAM('u.id')} ELSE ${HD_VIEC(loai, 'u.id', '?7')} END ON CONFLICT(loai, ref_id, user_id) DO NOTHING`).run(loai, refId, nguon, boi, luc, uid, branchId).changes;
```

Các chỗ còn lại trong `giaoViec.ts`:

| Chỗ | Cũ | Mới |
|---|---|---|
| `hoatDongO` 242 (mọi nơi gọi hỏi về người được giao tay) | thân hỏi `HOAT_DONG_O` | `(uid: number, _branchId?: number \| null) => conLam(uid)` |
| `laNguoiGiao` 244–248 | hai vế, đều xét chi nhánh | `v.giao_boi != null && v.giao_boi === p.userId && nho(`gv:con-lam:${p.userId}`, () => conLam(p.userId))` |
| `docViecNhanTin` 372 | `HL_NHAN_TIN('v.phu_trach_id', …)` | `CON_LAM('v.phu_trach_id')` |
| `coTheHoanThanhTheoVai` 1541 (`yThuc()`) | `conHieuLuc(p.userId, v.studentId!)` | `conLam(p.userId)` |
| `baoTheoDoiLo` 795 | `HD_VIEC(loai, 't.user_id', cn, 't.ref_id')` | `THEO_DOI_CON(loai, 't', cn, 't.ref_id')` |
| `baoTheoDoiLo` 796 | `HD_VIEC(loai, pt, cn)` | `CON_LAM(pt)` |
| `tinRieng` 863 | nhánh riêng cho `nhan_tin` | `uid !== boi && conLam(uid)` |
| `themTheoDoi` 908 | `kiemNguoiNhanLo(tho, v.branchId, loai === 'nhan_tin')` | `kiemNguoiNhanLo(tho)` |
| `doiPhuTrach` 966 | `kiemNguoiNhan(body.userId, v.branchId, …)` | `kiemNguoiNhan(body.userId)` |
| `doiPhuTrach` 967 | `if (nhan !== null && laKhung(loai)) kiemNguoiNhanKhung(loai, v, nhan);` | xoá dòng |
| `donGiaoHetHieuLuc` 1035 | `AND NOT ${HD_VIEC(loai, 'v.phu_trach_id', …)}` | `AND NOT ${o.userId ? CON_LAM('v.phu_trach_id') : HD_VIEC(loai, 'v.phu_trach_id', CN_VIEC(loai, 'v'))}` |
| `sauDoiChiNhanhEm` 1138 | `(studentIds, boi)`, luôn gọi `donGiaoHetHieuLuc({ studentIds }, boi)` | thêm tham số `doiCn: readonly number[] = studentIds`; `if (doiCn.length) donGiaoHetHieuLuc({ studentIds: doiCn }, boi);` ba câu còn lại giữ `studentIds` |

GIỮ `conHieuLuc` ở `giaoViec.ts:561` (người trả `nguoi_tra`) và `nguoiNhanTraLai` 1104 (người nhận theo luật). Sửa chú thích của `donGiaoHetHieuLuc`, `sauDoiChiNhanhEm` và câu lý do ở `vanHanhHetHieuLuc` ("…vai ở chi nhánh của việc") theo nghĩa mới.

Nơi gọi `sauDoiChiNhanhEm` báo em nào đổi chi nhánh THẬT, không thêm câu SQL:

```ts
// luatLoTrinh.ts:404 + 408, 445 + 450; students.ts:521 + 522 — một em
const doiCn = conn.prepare('UPDATE students SET branch_id = ?1 WHERE id = ?2 AND branch_id IS NOT ?1').run(toClass.branch_id, d.sid).changes > 0;
sauDoiChiNhanhEm([d.sid], p.userId, doiCn ? [d.sid] : []);
// luatLoTrinh.ts:775 — cả lô: `cnCu` đã đọc sẵn ở bước 3
sauDoiChiNhanhEm(o.dongs.map((d) => d.sid), p.userId, o.dongs.filter((d) => cnCu.get(d.sid) !== d.toClass.branchId).map((d) => d.sid));
```

Xoá hẳn: `khungNhanDuoc`, `kiemNguoiNhanKhung`, `khungHetQuyen` + lời gọi của nó, `VAI_NHAN_KQ_HOP`. GIỮ `laKetQuaHop` và `coTheDoiNguoi`. `npm run build:server` chỉ ra import thừa thì xoá.

- [ ] **Step 5: Đổi điều kiện ở tệp khác** — cùng một phép thay `HOAT_DONG_O(X, <chi nhánh>)` → `CON_LAM(X)`, X là `phu_trach_id`:
  - `worklist/khungViec.ts:61` `CON_LAM('v.phu_trach_id')`
  - `classes/banGiaoGv.ts:173,176,403,404` `CON_LAM('b.phu_trach_id')`
  - `yThuc/phoiHop.ts:364` `CON_LAM('mp.phu_trach_id')`
  - `yThuc/tuyen.ts:675` `CON_LAM('k.phu_trach_id')`; `:791,794` `CON_LAM('bg.phu_trach_id')`
  - `yThuc/sosCha.ts:369` `kiemNguoiNhanLo(tho)`; `:409` `kiemNguoiNhanLo([body.userId])[0]`
  - `worklist/theoDoiViec.ts:124` `kiemNguoiNhanLo(tho)` (chặn `xemDuoc` ngay dưới GIỮ, để PR-83)
  - `worklist/binhLuan.ts:239` `kiemNguoiNhanLo(chuaXem)`
  - **Quyền của người được giao**, `conHieuLuc(p.userId, …)` → `conLam(p.userId)`: `yThuc/baoPhTvv.ts:396`; `yThuc/phoiHop.ts:55,736,925`; `yThuc/tinhHinh.ts:230,253,311`; `yThuc/xuLy.ts:43`; `duyet/loaiYeuCau.ts:570` (`conLam(yc.nguoi_xin!)`). Nơi gọi trong vòng lặp thì nhớ kết quả một lần như đang làm.
  - `yThuc/access.ts` `nguoiNhanTraLai` (SQL tự viết phần chi nhánh, dễ sót): người ĐƯỢC GIAO chỉ cần còn làm việc, người nhận theo luật giữ chi nhánh:

```ts
  return !!db().prepare(`SELECT 1 FROM vi_pham_tra_lai t WHERE t.violation_id = ?2 AND t.trang_thai = 'mo'
      AND ((t.phu_trach_id = ?1 AND ${CON_LAM('?1')}) OR (t.phu_trach_id IS NULL AND t.nguoi_nhan = ?1 AND ${HOAT_DONG_O('?1', CN_EM('t.student_id'))}))`).get(uid, violationId);
```

  - `yThuc/access.ts` `lamXuLyDuocGiao`: tách người đang được giao khỏi người chỉ lập nháp:

```ts
  const lap = m.created_by === p.userId;
  const dangGiu = lap && !!db().prepare(`SELECT 1 FROM viec_xu_ly WHERE id = ? AND phu_trach_id = ? AND trang_thai IN ('mo', 'xong')`).get(m.student_id, p.userId);
  return ((giaoDth || dangGiu) && conLam(p.userId)) || (lap && m.status === 'nhap' && conHieuLuc(p.userId, m.student_id)) || giuThucHienLucHan(p, m)   // … phần còn lại giữ nguyên
```

  - GIỮ `conHieuLuc` (không phải người được giao): `yThuc/traLai.ts:253,370,397`.
  - GIỮ `HOAT_DONG_O` (chọn người theo luật): `GVCN_NGUON_NT`, `banGiaoGvHetVai` 1058–1059, `cases/lucHan.ts:23`, `classes/lienPhongBan.ts:245,491`, `mgmttasks.ts:188`, `yThuc/baoPhTvv.ts:94,152,322,1022`, `classes/tuyenLe.ts:100`, `worklist/ghiDe.ts:102` (PR-83).

- [ ] **Step 6: Chạy lại**

Run: `npm run build:server && PISA_CHI_TEP=prN287 node dist-server/server/src/tests/run.js`
Expected: N287-1, N287-3, N287-15, N287-16 đạt. N287-2, N287-4 còn hỏng đúng ở câu "thấy ở Đang theo dõi" / "thêm tay: thấy"; N287-17 còn hỏng ở loại mà Task 3 mới mở (sửa ở Task 3).

- [ ] **Step 7: Commit**

```bash
git add server/src/worklist/hieuLuc.ts server/src/worklist/giaoViec.ts server/src/worklist/khungViec.ts server/src/worklist/theoDoiViec.ts server/src/worklist/binhLuan.ts server/src/classes/banGiaoGv.ts server/src/yThuc/phoiHop.ts server/src/yThuc/tuyen.ts server/src/yThuc/sosCha.ts server/src/yThuc/access.ts server/src/yThuc/baoPhTvv.ts server/src/yThuc/tinhHinh.ts server/src/yThuc/xuLy.ts server/src/duyet/loaiYeuCau.ts server/src/classes/luatLoTrinh.ts server/src/students/students.ts server/src/tests/prN287.tests.ts server/src/tests/run.ts
git commit -m "feat(N287): giao việc và theo dõi không xét chi nhánh"
```

---

### Task 2: Việc tay (Vận hành) giao cho bất kì ai

**Files:**
- Modify: `server/src/worklist/mgmttasks.ts` (430, `laHieuLuc` 714, `kiemNguoiVh` 1048, `taoViecVh` 1297–1302, 1423, `editMgmtTask` 1694)
- Modify: `server/src/worklist/giaoViec.ts` (`vanHanhHetHieuLuc` 1087, 2156, 2166)
- Test: `server/src/tests/prN287.tests.ts`

**Interfaces:**
- Consumes: `CON_LAM`, `conLam`, `THEO_DOI_CON` (Task 1)
- Produces: `laHieuLuc(uid: number, _branchId?: number | null): boolean` (không xét chi nhánh)

- [ ] **Step 1: Thêm phép kiểm hỏng** (cuối `runPrN287Tests`)

```ts
  await checkAsync('N287-5 · việc tay MB giao cho người chỉ có vai ở CP: tạo được, chi nhánh việc = của người giao, người nhận thấy', () => thu(() => {
    const v = vh.createMgmtTask(ql, { title: 'NHDN chuẩn bị phòng', assigneeUserId: xaGv.userId, due: addDays(TODAY, 3), theoDoiIds: [xaBpxl.userId] });
    const r = mot('SELECT branch_id, assignee_user_id FROM tasks WHERE id = ?', v.id);
    assert(r.branch_id === MB && r.assignee_user_id === xaGv.userId, JSON.stringify(r));
    assert(coTheoDoi('van_hanh', v.id, ql.userId) && coTheoDoi('van_hanh', v.id, xaBpxl.userId), 'người giao + người thêm tay theo dõi');
    assert(vh.coQuyenTheoViec(xaGv, v.id), 'người nhận mở được');
    xoaNho();
    assert(myWork(xaGv).items.some((x: any) => String(x.key).endsWith(`:${v.id}`)), 'người nhận thấy ở Công việc');
  }));
  await checkAsync('N287-6 · đổi chi nhánh việc tay không gỡ người phụ trách', () => thu(() => {
    const v = vh.createMgmtTask(P.admin, { title: 'NHDN đổi chi nhánh', branchId: MB, assigneeUserId: tvv.userId, due: addDays(TODAY, 3) });
    vh.editMgmtTask(P.admin, v.id, { branchId: CP });
    assert(mot('SELECT assignee_user_id AS x FROM tasks WHERE id = ?', v.id).x === tvv.userId, 'giữ người phụ trách');
  }));
```

- [ ] **Step 2: Chạy, phải hỏng**

Run: `npm run build:server && PISA_CHI_TEP=prN287 node dist-server/server/src/tests/run.js`
Expected: N287-5 hỏng "Bạn và người nhận không cùng chi nhánh nào", N287-6 hỏng "giữ người phụ trách".

- [ ] **Step 3: Sửa `mgmttasks.ts`**

```ts
/** N287 (chủ SP 20/12): tài khoản còn làm việc (còn ít nhất một vai) — không xét chi nhánh của việc. `_branchId` giữ để nơi gọi không đổi. */
export const laHieuLuc = (uid: number, _branchId?: number | null) => conLam(uid);
```

```ts
    // kiemNguoiVh — câu lỗi
    throw loi(400, '{label} phải là tài khoản đang hoạt động — chọn lại người.', { label });
```

```ts
  // taoViecVh: hai người không chung chi nhánh → việc thuộc chi nhánh của NGƯỜI GIAO
    : input.branchId ?? cnChung(p.userId, input.assigneeUserId ?? null) ?? cnChung(p.userId, null);
  if (goc && !donViTutor && taskBranchId === null) throw badRequest('Bạn chưa có vai trò ở chi nhánh nào.');
  const taoDuoc = cha?.giu || phuTrachCha || quanLyVanHanh(p, { branchId: taskBranchId })
    || (goc && !donViTutor && Number.isInteger(taskBranchId) && p.grants.some((g) => g.branchId === null || g.branchId === taskBranchId));   // N226 giữ: mở việc gốc ở chi nhánh nào thì phải có vai ở đó
```

  - 430: `${HOAT_DONG_O('t.user_id', CN_VH('?'))}` → `${THEO_DOI_CON('van_hanh', 't', CN_VH('?'))}`; `HD_VIEC('van_hanh', …)` đã tự bọc `CN_VH` thì truyền `'?'`. Số tham số giữ nguyên.
  - 1423: `${HOAT_DONG_O('j.value', CN_VH('?2'))} AS ok` → `${CON_LAM('j.value')} AS ok`; `?2` không còn dùng trong câu thì bỏ khỏi `.all(...)`.
  - 1694: xoá dòng `if (patch.assigneeUserId === undefined && t.assignee_user_id && !laHieuLuc(…)) …` và chú thích ngay trên.
  - `giaoViec.ts`: 1087 `AND NOT ${CON_LAM('t.assignee_user_id')}`; 2156 `${CON_LAM('t.assignee_user_id')}`; 2166 `${CON_LAM('t.created_by')}`.

- [ ] **Step 4: Chạy lại, N287-5 và N287-6 phải đạt** (cùng lệnh bước 2)

- [ ] **Step 5: Commit**

```bash
git add server/src/worklist/mgmttasks.ts server/src/worklist/giaoViec.ts server/src/tests/prN287.tests.ts
git commit -m "feat(N287): việc tay giao cho bất kì ai"
```

---

### Task 3: Người ngoài chi nhánh mở được đúng việc của mình

**Files:**
- Modify: `server/src/worklist/giaoViec.ts` (`LE_T` 2552, `viecTheoDoi` 2594–2650)
- Modify: `server/src/yThuc/tuyen.ts:824`, `server/src/worklist/binhLuan.ts:205-232`, `server/src/phanTich/viecDaXong.ts:383`
- Modify: `server/src/routes/index.ts:199` (`laMyWorkTvv`), `server/src/platform/nav.ts:40` (`viecTvv`), `shared/domain/people.ts:36` (`VAI_MO_TRANG.congViec`), `shared/domain/dieuHuong.ts:88`, `web/src/modules/worklist/duongTongQuan.ts`
- Test: `server/src/tests/prN287.tests.ts`

**Interfaces:**
- Consumes: `THEO_DOI_CON`, `CON_LAM`
- Produces: câu của `viecTheoDoi` có cột `nguon` ở bảng `t`

- [ ] **Step 1: Thêm phép kiểm hỏng**

```ts
  await checkAsync('N287-7 · "@" người chi nhánh khác trong bình luận → vào theo dõi, đọc được việc', () => thu(() => {
    const id = baoPh(em());
    bl.vietBinhLuan(tvv, 'bao_ph', id, { noiDung: 'Nhờ bạn xem giúp', nhac: [xaTvv.userId] });
    assert(coTheoDoi('bao_ph', id, xaTvv.userId), 'được nhắc → theo dõi');
    gv.xemGiaoViec(xaTvv, 'bao_ph', id);
    assert(dong(xaTvv, 'bao_ph', id), 'thấy ở Đang theo dõi');
  }));
  await checkAsync('N287-8 · việc khung giao cho người chi nhánh khác: người nhận mở được, người giao còn thấy ở Đang theo dõi', () => thu(() => {
    const r = mot("SELECT id FROM viec_bo_sung_ho_so WHERE trang_thai = 'mo' LIMIT 1");
    assert(r, 'tiền đề: có việc Bổ sung hồ sơ mở (dựng như prLpb1.tests.ts nếu seed không có)');
    giao(P.admin, 'bo_sung_ho_so', r.id, xaGv.userId);
    gv.xemGiaoViec(xaGv, 'bo_sung_ho_so', r.id);
    assert(dong(P.admin, 'bo_sung_ho_so', r.id), 'người giao thấy');
  }));
```

Seed không có việc Bổ sung hồ sơ mở thì chép đoạn dựng `bo_sung_ho_so` của `prLpb1.tests.ts` vào đầu phép, không bỏ phép.

- [ ] **Step 2: Chạy, phải hỏng**

Run: `npm run build:server && PISA_CHI_TEP=prN287 node dist-server/server/src/tests/run.js`
Expected: N287-2, N287-4 hỏng ở "thấy", N287-7 hỏng "không có tài khoản đang hoạt động ở chi nhánh của việc".

- [ ] **Step 3: Sửa câu `viecTheoDoi`**

  - Vế đọc `viec_theo_doi` (ngay trên `UNION ALL ${LE_T}`): thêm cột cuối `nguon`.
  - `LE_T`: thêm cột cuối `, NULL` sau `k.tra_lai_id`.
  - Danh sách `SELECT`: thêm `t.nguon`.
  - Điều kiện (F), chèn một nhánh giữa nhánh việc khung và nhánh `nhan_tin`:

```ts
          WHEN t.nguon IN ('tay', 'tag') THEN ${CON_LAM('t.user_id')}   -- N287: thêm tay / được nhắc → thấy dù khác chi nhánh
```

  - Vòng việc khung, chỗ đang `continue` khi người xem không có vai ở chi nhánh việc:

```ts
      if (r.nguon !== 'tay' && r.nguon !== 'tag' && !p.grants.some((g) => g.branchId === null || g.branchId === v.branchId)) continue;
```

- [ ] **Step 4: Tuyến, bình luận, việc đã xong**

```ts
// yThuc/tuyen.ts:824 — N287: người giữ bước / theo dõi có thể ở chi nhánh khác; cổng thật là "có mặt trong tuyến", kiểm ngay sau mỗi chỗ gọi
const conVaiO = (p: Principal, _cn: number | null) => p.grants.length > 0;
```

PTA đã mở bốn nơi gọi bản 2 tham số (831, 836, 850, 995): đều kiểm "có mặt trong tuyến" (`ids` / `docRieng` / `theoDoiTayCua`). Bản 3 tham số cùng tên ở `giaoViec.ts:302`, `tuyenLe.ts:100`, `baoPhTvv.ts` là hàm KHÁC, không đụng.
Hệ quả phải nêu trong `/security-review`: người đã chuyển sang chi nhánh khác nhưng từng giữ một bước sẽ đọc lại được tuyến của bước đó (chỉ đọc). Phép kiểm cũ nào đỏ vì điều này thì DỪNG, hỏi PTA, không tự đổi kỳ vọng.

```ts
// worklist/binhLuan.ts — xoá `locHoatDong`; trong `kiemNhac`:
  const rows = db().prepare(coTheoDoi(loai) ? `SELECT CAST(j.value AS INTEGER) AS u FROM json_each(?) j WHERE ${CON_LAM('j.value')}`
    : `SELECT id AS u FROM users WHERE id IN (${DS_JSON}) AND status = 'active' AND deleted_at IS NULL`).all(json) as { u: number }[];
  // câu lỗi:
  '{ten} không còn tài khoản đang hoạt động — bỏ nhắc người này rồi gửi lại.'
```

Nơi gọi thứ hai của `locHoatDong` là `nguoiNhac` (danh sách gợi ý "@"): nay trả cả trường nên người liên quan phải đứng trước:

```ts
    return db().prepare(`SELECT u.id, u.full_name AS ten, ${VAI_SQL('u.id')} AS vai FROM users u WHERE u.id != ?1 AND ${CON_LAM('u.id')}
        ORDER BY u.id NOT IN (SELECT value FROM json_each(?2)), u.full_name, u.id`).all(p.userId, JSON.stringify(v.them())) as NguoiNhac[];
```

Web lọc danh sách này: giữ thứ tự máy chủ, không xếp lại theo tên. `trongHe` (người giữ việc anh em được bình luận) cũng đang xét chi nhánh: có mặt trong `he.ids` và còn vai là đủ:

```ts
const trongHe = (p: Principal, he: He | null) => !!he && he.ids.has(p.userId) && p.grants.length > 0;
```
 Ở `BinhLuanViec.tsx:220` đổi câu rỗng thành `Không thấy ai tên "{q}"`.

```ts
// phanTich/viecDaXong.ts:383
  !!db().prepare(`SELECT 1 FROM viec_xong_nguoi x WHERE x.khoa = ? AND x.nguoi = ? AND ${CON_LAM('x.nguoi')}`).get(khoa, uid);
```

- [ ] **Step 5: Head tutor có mục Công việc** — vai này chưa có quyền `work.view`, trước đây không ai giao việc được cho họ. Nay giao được thì phải mở được:

```ts
// routes/index.ts, laMyWorkTvv — vai không có work.view đọc CHỈ việc của chính mình
  method === 'GET' && ((/^\/my-work\/?$/.test(duong) && p.roleKeys.some((k) => k === 'consultant' || k === 'head_tutor'))
```

`/my-work` đã tự trả tập `NHOM_VIEC_TVV` của chính người gọi khi thiếu `work.view`. Menu tính ở máy chủ:

```ts
// platform/nav.ts — Head tutor như TVV: Công việc chỉ có việc của chính mình
  const viecTvv = !viec && p.roleKeys.some((k) => k === 'consultant' || k === 'head_tutor');
```

Thêm `'head_tutor'` vào `VAI_MO_TRANG.congViec` + sửa chú thích trên nó (phép kiểm `prChu` so từng dòng). Trang đầu của Head tutor phải GIỮ là Tutor (N56 ⑦). `work: true` làm hỏng đúng hai chỗ, sửa cả hai + phép kiểm cho từng chỗ:

```ts
// shared/domain/dieuHuong.ts, khuVucHienThi — Head tutor: Tutor · Công việc
  const dau = nav.trangDauTest ? 'test' : nav.tutor && !nav.students ? 'tutor' : 'cong-viec';
// web/src/modules/worklist/duongTongQuan.ts, vaiTongQuan — Head tutor vẫn là 'ht' (vào thẳng /tutor), không thành 'gv'
    : !nav?.analysis || nav.chiTestSos ? (nav?.work && !(nav.tutor && !nav.students) ? 'gv' : nav?.students ? 'khac' : 'ht')
```

Head tutor kiêm GV có `students` nên vẫn vào Công việc như cũ. Trang Công việc của Head tutor: không khối "Lớp của tôi", không lỗi 403 ở bảng điều khiển (xem mọi request của trang). Nút "?" (`shared/huongDan/headTutor.ts`) thêm mục Công việc. Không cấp `work.view`, không migrate quyền. Phép kiểm:

```ts
  await checkAsync('N287-14 · Head tutor: giao việc tay → thấy ở Công việc, vẫn không có quyền khu Công việc', () => thu(async () => {
    const ht = taiKhoan('headtutor', 'head_tutor', 'MB');
    const v = vh.createMgmtTask(ql, { title: 'NHDN việc của Head tutor', assigneeUserId: ht.userId, due: addDays(TODAY, 3) });
    xoaNho();
    assert(myWork(ht).items.some((x: any) => String(x.key).endsWith(`:${v.id}`)), 'thấy việc');
    const { can } = await import('../permissions.ts');
    assert(!can(ht, 'work.view', { anyScope: true }), 'không cấp work.view');
  }));
```

- [ ] **Step 6: Chạy lại** (lệnh bước 2). Expected: N287-1 … N287-8, N287-14 … N287-17 đạt hết.

- [ ] **Step 7: Commit**

```bash
git add server/src/worklist/giaoViec.ts server/src/worklist/binhLuan.ts server/src/yThuc/tuyen.ts server/src/phanTich/viecDaXong.ts server/src/routes/index.ts server/src/platform/nav.ts shared/domain/people.ts shared/domain/dieuHuong.ts shared/huongDan/headTutor.ts web/src/modules/worklist/duongTongQuan.ts server/src/tests/prN287.tests.ts web/src/modules/congViec/BinhLuanViec.tsx
git commit -m "feat(N287): người ngoài chi nhánh mở được đúng việc mình giữ hoặc theo dõi"
```

---

### Task 4: Người phụ trách việc con tự theo dõi việc chính

**Files:**
- Modify: `server/src/worklist/giaoViec.ts` (sau `khungCuaViec` 632; `doiPhuTrach` 957)
- Modify: `server/src/worklist/mgmttasks.ts` (`taoViecVh` sau 1395, `editMgmtTask` 1826 và 1887)
- Test: `server/src/tests/prN287.tests.ts`

**Interfaces:**
- Consumes: `khungCuaViec(loai, id): number[]`, `CON_LAM`
- Produces: `type Chinh = { loai: LoaiTheoDoi | 'sos'; id: number }` · `chinhCuaViec(v: Viec): Chinh[]` · `themTheoDoiChinh(ds: readonly Chinh[], uid: number, boi: number): void`

- [ ] **Step 1: Thêm phép kiểm hỏng**

```ts
  await checkAsync('N287-9 · giao việc con tay → người nhận theo dõi việc chính; đổi người + Hoàn tác gỡ theo', () => thu(() => {
    const cha = vh.createMgmtTask(ql, { title: 'NHDN việc chính', due: addDays(TODAY, 5), assigneeUserId: ql.userId });
    const con = vh.createMgmtTask(ql, { title: 'NHDN việc con', due: addDays(TODAY, 4), parentTaskId: cha.id, assigneeUserId: xaGv.userId });
    assert(coTheoDoi('van_hanh', cha.id, xaGv.userId), 'tạo việc con: theo dõi việc chính');
    vh.editMgmtTask(ql, con.id, { assigneeUserId: xaTvv.userId });
    assert(coTheoDoi('van_hanh', cha.id, xaTvv.userId), 'đổi người: người mới theo dõi việc chính');
    vh.editMgmtTask(ql, con.id, { hoanTacGiao: true });
    assert(!coTheoDoi('van_hanh', cha.id, xaTvv.userId) && coTheoDoi('van_hanh', cha.id, xaGv.userId), 'Hoàn tác: gỡ người mới, giữ người cũ');
  }));
  await checkAsync('N287-10 · giao bước của SOS → người nhận theo dõi việc chính SOS; Hoàn tác gỡ', () => thu(() => {
    const a = mot("SELECT id, attempt_id FROM sos_coordination_actions WHERE status = 'pending' AND attempt_id IS NOT NULL LIMIT 1");
    assert(a, 'tiền đề: có việc Phối hợp SOS mở (dựng như `meeting()` ở prGiaoViec.tests.ts nếu seed không có)');
    giao(P.admin, 'phoi_hop', a.id, xaGv.userId);
    assert(coTheoDoi('sos', a.attempt_id, xaGv.userId), 'theo dõi việc chính SOS');
    gv.hoanTacGiao(P.admin, 'phoi_hop', a.id);
    assert(!coTheoDoi('sos', a.attempt_id, xaGv.userId), 'Hoàn tác gỡ theo');
  }));
```

- [ ] **Step 2: Chạy, phải hỏng**

Run: `npm run build:server && PISA_CHI_TEP=prN287 node dist-server/server/src/tests/run.js`
Expected: hỏng ở "tạo việc con: theo dõi việc chính" và "theo dõi việc chính SOS".

- [ ] **Step 3: Hai hàm chung ở `giaoViec.ts`** (ngay sau `khungCuaViec`)

`LoaiTheoDoi` không có `'sos'`, nên ghi dòng bằng một câu riêng, cùng dạng `themTheoDoiCha` (`sosCha.ts`) đang ghi.

```ts
/** N287 ④: việc chính của tuyến chứa việc `v` — SOS (`attempt_id`) hoặc khung Chuyển lớp / Đổi GV; việc không thuộc tuyến nào → []. */
export type Chinh = { loai: LoaiTheoDoi | 'sos'; id: number };
export function chinhCuaViec(v: Viec): Chinh[] {
  if ((v.loai === 'phoi_hop' || v.loai === 'meeting' || v.loai === 'bao_ph') && v.row.attempt_id) return [{ loai: 'sos', id: v.row.attempt_id as number }];
  return khungCuaViec(v.loai, v.id).map((id) => ({ loai: 'van_hanh' as const, id }));
}
/** N287 ④ — TRONG tx: người vừa được GIAO TAY một việc con theo dõi việc chính (không chuông thêm: đã có tin giao việc con). Đang giữ chính việc đó / đang theo dõi → thôi. */
export function themTheoDoiChinh(ds: readonly Chinh[], uid: number, boi: number): void {
  for (const c of ds) {
    const luc = nowIso();
    const n = db().prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) SELECT ?1, ?2, u.id, 'tay', ?3, ?4 FROM users u
        WHERE u.id = ?5 AND ${CON_LAM('u.id')} AND NOT (?1 = 'van_hanh' AND EXISTS (SELECT 1 FROM tasks t WHERE t.id = ?2 AND t.assignee_user_id = u.id))
        ON CONFLICT(loai, ref_id, user_id) DO NOTHING`).run(c.loai, c.id, boi, luc, uid).changes;
    if (n) db().prepare(`INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) VALUES (?, ?, 'theo_doi', NULL, ?, ?, ?)`).run(c.loai, c.id, String(uid), boi, luc);
  }
}
```

Người đã theo dõi SOS MẶC ĐỊNH (GVCN, Head, GĐCN) nay có thêm dòng riêng: `chaCuaLuot` (`sosCha.ts`) chỉ ghép người mặc định khi `td` chưa có họ, nên ô Theo dõi không lặp tên; không phải sửa gì. Soi bằng mắt khi bấm thử.

- [ ] **Step 4: Gọi ở `doiPhuTrach`** — trong `tx`, trên cùng `GhiDao` `g` và trước `luuGhiDao(...)`, để Hoàn tác gỡ theo:

```ts
    if (nhan !== null) for (const c of chinhCuaViec(v)) g.theoDoi('viec_theo_doi', 'loai = ? AND ref_id = ?', [c.loai, c.id],
      () => g.theoDoi('viec_giao_lan', 'loai = ? AND ref_id = ?', [c.loai, c.id], () => themTheoDoiChinh([c], nhan, p.userId)));
```

- [ ] **Step 5: Gọi ở việc tay (`mgmttasks.ts`)**

```ts
// Việc chính có danh sách theo dõi riêng: việc tay, việc có khối giao, SOS. Loại khác (Case…) → bỏ qua.
const CHINH_CO_THEO_DOI = new Set<string>([...LOAI_GIAO, 'van_hanh', 'sos']);
const chinhCuaVh = (parentId: number | null | undefined, chaLoai: string | null | undefined, chaId: number | null | undefined): Chinh[] =>
  parentId ? [{ loai: 'van_hanh', id: parentId }] : chaLoai && chaId && CHINH_CO_THEO_DOI.has(chaLoai) ? [{ loai: chaLoai as Chinh['loai'], id: chaId }] : [];
```

```ts
// taoViecVh, ngay sau themTheoDoiDong('van_hanh', id, …)
    if (input.assigneeUserId) themTheoDoiChinh(chinhCuaVh(parent?.id, cha?.loai, cha?.id), input.assigneeUserId, p.userId);
```

```ts
// editMgmtTask: tính trước tx
  const chinh = chinhCuaVh(t.parent_task_id, t.cha_loai, t.cha_id);
// trong tx, thay `() => ghiSua(dao)` trong cùng bằng `boc`:
    const boc = chinh.reduce<() => ReturnType<typeof ghiSua>>((f, c) => () => dao.theoDoi('viec_theo_doi', 'loai = ? AND ref_id = ?', [c.loai, c.id],
      () => dao.theoDoi('viec_giao_lan', 'loai = ? AND ref_id = ?', [c.loai, c.id], f)), () => ghiSua(dao));
// trong ghiSua, khối `if (doiNguoi)`, sau themTheoDoiDong:
      if (moi) themTheoDoiChinh(chinh, moi, p.userId);
```

Việc con nhiều tầng: chỉ thêm ở việc chính trực tiếp.

- [ ] **Step 6: Chạy lại** (lệnh bước 2). Expected: N287-9, N287-10 đạt; các phép trước vẫn đạt.

- [ ] **Step 7: Commit**

```bash
git add server/src/worklist/giaoViec.ts server/src/worklist/mgmttasks.ts server/src/tests/prN287.tests.ts
git commit -m "feat(N287): người phụ trách việc con tự theo dõi việc chính"
```

---

### Task 5: Ô chọn người hiện cả trường, người liên quan trước

**Files:**
- Modify: `server/src/platform/timNguoi.ts` (72, 110, 164–213)
- Modify: `server/src/routes/index.ts:587-600` (`/ref/nguoi`)
- Modify: `web/src/modules/congViec/KhoiGiaoViec.tsx` (634–662, 852, 1008), `web/src/modules/worklist/MgmtTasksPage.tsx` (519–548), `web/src/modules/worklist/PanelViecNhap.tsx:105`
- Test: `server/src/tests/prN287.tests.ts`

**Interfaces:**
- Produces: `GET /ref/nguoi?nhom=giao_viec&chiNhanh=&uuTien=&gan=&q=` trả mọi tài khoản còn làm việc; `branches` = mã chi nhánh thật, chi nhánh của việc đứng đầu; `gan=1` = chỉ người cùng chi nhánh việc. Tham số `quyen` bỏ.

- [ ] **Step 1: Thêm phép kiểm hỏng**

```ts
  await checkAsync('N287-11 · ô chọn người: cả trường; liên quan → cùng chi nhánh → chi nhánh khác; người khoá không hiện', () => thu(() => {
    const goi = (q: string, them: object = {}) => tn.timNguoi(gvcn, { q, moiVai: true, chiNhanh: MB, ...them }) as any[];
    const ds = goi('NHDN');
    assert([tvv, xaGv, xaBpxl, xaTvv].every((x) => ds.some((r) => r.id === x.userId)), `thiếu người: ${ds.map((r) => r.name).join(', ')}`);
    assert(ds[0].id === tvv.userId, 'cùng chi nhánh đứng trước');
    assert(goi('NHDN', { uuTien: [xaBpxl.userId] })[0].id === xaBpxl.userId, 'người liên quan lên đầu');
    assert(ds.find((r) => r.id === xaGv.userId).branches.join() === 'CP', 'ghi đúng chi nhánh của người đó');
    assert(!goi('NHDN', { gan: true }).some((r) => r.id === xaGv.userId), 'gan: chỉ người cùng chi nhánh việc');
    conn.prepare("UPDATE users SET status = 'locked' WHERE id = ?").run(xaGv.userId);
    assert(!goi('NHDN').some((r) => r.id === xaGv.userId), 'người khoá không hiện');
  }));
```

- [ ] **Step 2: Chạy, phải hỏng**

Run: `npm run build:server && PISA_CHI_TEP=prN287 node dist-server/server/src/tests/run.js`
Expected: N287-11 hỏng "thiếu người".

- [ ] **Step 3: Thay `timNguoiMoiCn` + `timNguoiGiaoViec` bằng MỘT hàm**

```ts
/* ponytail: đọc hết nhân sự rồi lọc tên không dấu ở JS — trường quá 2.000 tài khoản thì thêm cột tên không dấu + LIKE. */
const TRAN_GIAO_VIEC = 2000;
/** N287 (chủ SP 20/12): ô giao việc / theo dõi — MỌI tài khoản còn làm việc, một câu. Thứ tự: người liên quan (`uuTien`) → cùng chi nhánh việc / toàn hệ thống → còn lại.
    `chiGan`: chỉ hai bậc đầu (Case, Nhập điểm, Báo cáo PH — máy chủ còn chặn người ngoài tới PR-83). */
function timNguoiGiaoViec(q: string, cnViec: number | null, uuTien: ReadonlySet<number>, chiGan: boolean): HangNguoi[] {
  const rows = db().prepare(
    `SELECT u.id, u.full_name, u.code, MIN(r.name_vi) AS role, GROUP_CONCAT(DISTINCT b.code) AS ma, MAX(ur.branch_id IS NULL) AS toan,
            MAX(ur.branch_id IS NULL OR ur.branch_id = ?1) AS gan, (SELECT code FROM branches WHERE id = ?1) AS cn_ma
       FROM users u JOIN user_roles ur ON ur.user_id = u.id AND ur.status = 'active' JOIN roles r ON r.id = ur.role_id LEFT JOIN branches b ON b.id = ur.branch_id
      WHERE u.status = 'active' AND u.deleted_at IS NULL GROUP BY u.id LIMIT ${TRAN_GIAO_VIEC}`,
  ).all(cnViec) as { id: number; full_name: string; code: string; role: string | null; ma: string | null; toan: number; gan: number | null; cn_ma: string | null }[];
  const needle = normalizeName(q.trim());
  const bac = (r: { id: number; gan: number | null }) => (uuTien.has(r.id) ? 0 : r.gan ? 1 : 2);
  return rows.filter((r) => (!chiGan || bac(r) < 2) && (!needle || normalizeName(r.full_name).includes(needle) || normalizeName(r.code ?? '').includes(needle)))
    .sort((a, b) => bac(a) - bac(b) || soTenViet(a.full_name, b.full_name) || a.id - b.id).slice(0, needle ? 12 : 20)
    .map((r) => {
      const ma = r.ma ? r.ma.split(',') : [];
      return { id: r.id, name: r.full_name, role: r.role, branches: r.cn_ma && ma.includes(r.cn_ma) ? [r.cn_ma, ...ma.filter((x) => x !== r.cn_ma)] : ma,
        ...(!ma.length && r.toan ? { toanHt: true as const } : {}), cungLop: false, monDay: [], cungCn: !!r.gan, lopMa: null, cnMa: r.cn_ma };
    });
}
```

Dòng 110: `if (opts.moiVai) return timNguoiGiaoViec(opts.q ?? '', opts.chiNhanh ?? null, new Set(opts.uuTien ?? []), !!opts.gan);`
Kiểu tham số của `timNguoi`: bỏ `quyen`, thêm `gan?: boolean`. Xoá `uuTienTruoc`, chú thích cũ của hai hàm; `VAI_GIAO_VIEC` không còn nơi dùng thì xoá.

Ở `/ref/nguoi`: bỏ dòng `quyen:`, thêm `gan: qStr(req, 'gan') === '1'`. Việc nháp chưa có chi nhánh thì xếp theo chi nhánh người giao (chỉ là thứ tự):

```ts
    chiNhanh: qInt(req, 'chiNhanh') ?? (qStr(req, 'nhom') === 'giao_viec' ? mgmtSvc.cnChung(principalOf(req).userId, qInt(req, 'cungVoi') ?? null) ?? mgmtSvc.cnChung(principalOf(req).userId, null) : null),
```

- [ ] **Step 4: Web**

`KhoiGiaoViec.tsx`: xoá `QUYEN_NHAN`, tham số `quyen`, nhánh `kq_hop`:

```tsx
function nguonNguoi(g: KhoiGv[], tenCn: () => ReadonlyMap<string, string>, bo: ReadonlySet<number> = new Set()): (q: string) => Promise<NguoiTrongDs[]> {
  // … phần gom "Liên quan" giữ nguyên
    if (g.some((x) => ['cham', 'bc_ph', 'case'].includes(x.loai as string))) qs.set('gan', '1');   // PR-83 mới mở cho người ngoài chi nhánh
    // …
    const dau = locNguoiChon([...lq.values()], q);
```

Hai nơi gọi: `nguonNguoi([g], tenCn)` và `nguonNguoi(ds, tenCn)`. Thứ tự nhóm: "Liên quan" đầu tiên, rồi chi nhánh của việc, rồi chi nhánh khác (máy chủ đã xếp).

`MgmtTasksPage.tsx` `useTimNguoi`: thêm `toanHt?: true` vào kiểu dòng, phụ đề `[r.role, r.toanHt ? t('Toàn hệ thống') : r.branches.join('/')]`; sửa hai chú thích N59 / L-VT1. `PanelViecNhap.tsx:105`: sửa chú thích "máy chủ chặn khác chi nhánh" thành "chỉ xếp thứ tự".

- [ ] **Step 5: Chạy lại + build web**

Run: `npm run build:server && PISA_CHI_TEP=prN287 node dist-server/server/src/tests/run.js && npm run build`
Expected: N287-11 đạt, build không lỗi kiểu.

- [ ] **Step 6: Commit**

```bash
git add server/src/platform/timNguoi.ts server/src/routes/index.ts web/src/modules/congViec/KhoiGiaoViec.tsx web/src/modules/worklist/MgmtTasksPage.tsx web/src/modules/worklist/PanelViecNhap.tsx server/src/tests/prN287.tests.ts
git commit -m "feat(N287): ô chọn người hiện cả trường, người liên quan trước"
```

---

### Task 6: Bộ lọc "Đã giao" ở Đang theo dõi

**Files:**
- Modify: `server/src/worklist/giaoViec.ts` (kiểu `DongTheoDoi`, `viecTheoDoi`)
- Modify: `web/src/modules/congViec/TabTheoDoi.tsx` (kiểu `DongTd`, `DsTheoDoi` 62–135)
- Modify: `shared/i18n/en/v34CongViec.ts`
- Test: `server/src/tests/prN287.tests.ts`

**Interfaces:**
- Produces: `DongTheoDoi.toiGiao?: true`

**UX theo vai (K2):** Head, TVV, GVCN giao việc xong muốn biết việc mình giao tới đâu. Công việc › Đang theo dõi › chip **Đã giao**: chỉ còn việc mình giao, vẫn chia nhóm, "Vừa xong 7 ngày" cuối; dòng đã có tên người phụ trách + trạng thái. Chip dùng khuôn `.cv-chip-khan` sẵn có nên không cần mockup (K10). Chưa giao việc nào thì không hiện chip. Không thêm cột "người giao" (N94).

- [ ] **Step 1: Thêm phép kiểm hỏng**

```ts
  await checkAsync('N287-12 · cờ toiGiao: chỉ người giao có; việc có khối giao và việc tay', () => thu(() => {
    const id = baoPh(em());
    giao(tvv, 'bao_ph', id, xaGv.userId);
    gv.themTheoDoi(ql, 'bao_ph', id, { userIds: [xaBpxl.userId] });
    assert(dong(tvv, 'bao_ph', id).toiGiao === true, 'người giao: có cờ');
    assert(!dong(xaBpxl, 'bao_ph', id).toiGiao, 'người theo dõi khác: không cờ');
    const v = vh.createMgmtTask(ql, { title: 'NHDN việc giao', assigneeUserId: xaGv.userId, due: addDays(TODAY, 2) });
    assert(dong(ql, 'van_hanh', v.id).toiGiao === true, 'việc tay: người tạo có cờ');
  }));
```

- [ ] **Step 2: Chạy, phải hỏng**

Run: `npm run build:server && PISA_CHI_TEP=prN287 node dist-server/server/src/tests/run.js`
Expected: N287-12 hỏng "người giao: có cờ".

- [ ] **Step 3: Máy chủ** — thêm vào `SELECT` của `viecTheoDoi` (cùng câu, không thêm phép nối):

```ts
            COALESCE(b.giao_boi, x.giao_boi, th.giao_boi, mp.giao_boi, tl.giao_boi, nt.giao_boi, CASE WHEN vh.assignee_user_id IS NOT NULL AND vh.tuyen_loai IS NULL THEN vh.created_by END) AS giao_boi,
```

Nơi dựng dòng thường: `...(r.giao_boi === p.userId ? { toiGiao: true as const } : {})`. Hai nơi dựng dòng việc khung: `...(v.row.giao_boi === p.userId ? { toiGiao: true as const } : {})`. Kiểu `DongTheoDoi`: `/** N287 ①: việc TÔI giao cho người khác — chip "Đã giao". */ toiGiao?: true;`
Việc tự giao cho mình không có ở tab này (người phụ trách không nằm trong danh sách theo dõi), nên không cần kiểm thêm.

- [ ] **Step 4: Web `DsTheoDoi`** — `DongTd` thêm `toiGiao?: true`, rồi:

```tsx
  const [chiGiao, setChiGiao] = useState(false);
  const moiTuyen = (data?.tuyen ?? []).map(tuDongTuyen);
  const gom = new Set((data?.tuyen ?? []).flatMap((x) => x.viec));
  /* N287 ①: dòng tuyến = "đã giao" khi có việc trong tuyến do tôi giao (việc đã gom vẫn nằm ở `data.nhom`). */
  const giaoKhoa = new Set((data?.nhom ?? []).flatMap((g) => [...g.mo, ...g.vuaXong]).filter((x) => x.toiGiao).map(khoaTd));
  const tuyenGiao = new Set((data?.tuyen ?? []).filter((x) => x.viec.some((k) => giaoKhoa.has(k))).map((x) => khoaTd(tuDongTuyen(x))));
  const laGiao = (d: DongTd) => giaoKhoa.has(khoaTd(d)) || tuyenGiao.has(khoaTd(d));
  const tuyen = moiTuyen.filter((d) => !chiGiao || laGiao(d));
  const le = (ds: DongTd[]) => ds.filter((x) => !gom.has(khoaTd(x)) && (!chiGiao || laGiao(x)));
  const nhom = (data?.nhom ?? []).map((g) => ({ ...g, mo: le(g.mo), vuaXong: le(g.vuaXong) }));
  const soGiao = [...moiTuyen, ...(data?.nhom ?? []).flatMap((g) => g.mo.filter((x) => !gom.has(khoaTd(x))))].filter((d) => d.trangThai === 'mo' && laGiao(d)).length;
```

Hiệu ứng mở từ link dùng `moiTuyen` thay `tuyen` (tìm trong danh sách CHƯA lọc). Chip, đặt đầu `<div className="cvA">`:

```tsx
  const elGiao = (giaoKhoa.size > 0 || chiGiao) && (
    <div className="mb-3 flex"><button type="button" className="cv-chip-khan" aria-pressed={chiGiao} onClick={() => setChiGiao(!chiGiao)}>{t('Đã giao')}<b className="tabular-nums">{soGiao}</b></button></div>
  );
```

Nhánh rỗng: khi `chiGiao` thì trả `<div>{elGiao}<p className="text-sm text-dim" role="status">{t('Chưa có việc nào bạn giao')}</p></div>` để còn chip mà tắt. i18n: `'Đã giao': 'Assigned by me'`, `'Chưa có việc nào bạn giao': 'No tasks assigned by you'`.

- [ ] **Step 5: Chạy lại + build web**

Run: `npm run build:server && PISA_CHI_TEP=prN287 node dist-server/server/src/tests/run.js && npm run build`
Expected: N287-12 đạt, build xanh.

- [ ] **Step 6: Bấm thử nhanh** — tài khoản Head thử, DB thử của worktree: giao một việc → Công việc › Đang theo dõi › Đã giao: thấy đúng dòng, số trên chip khớp số dòng mở; tắt chip về đủ; 1440 + 1280.

- [ ] **Step 7: Commit**

```bash
git add server/src/worklist/giaoViec.ts web/src/modules/congViec/TabTheoDoi.tsx shared/i18n/en/v34CongViec.ts server/src/tests/prN287.tests.ts
git commit -m "feat(N287): lọc việc đã giao ở Đang theo dõi"
```

---

### Task 7: Phép cũ, trần tốc độ, hướng dẫn, rà quyền, bấm thử

**Files:**
- Modify (chỉ tệp nào đỏ): `server/src/tests/{prGiaoViec,prLpb0,prLpb1,prN119,prN128Vh,prN167Quyen,prN203,prN220,prN222BatBien,prN226,prN244,prN273e,prN273f,prQuyenDong,prSosChinh,prTheoDoiViec,prTuyen0,prTraLai,congViec}.tests.ts`
- Modify: `server/src/tests/tocDoDuong.ts`, `shared/huongDan/*.ts`
- Create: `docs/superpowers/specs/2026-12-19-tuyen-vi-pham/ban-giao-pr82.md`, `khop-khac-pr82.md`

- [ ] **Step 1: Phép cũ** — chạy `PISA_CHI_TEP=<tên>` cho từng tệp trên. Phép đỏ vì "chi nhánh khác → 400 / không thấy" thì đổi kỳ vọng sang N287 và ghi `N287` vào tên phép. Đỏ vì lý do khác là lỗi của PR: sửa code, không sửa phép. `prGiaoViec` GV1-13 (HV đổi chi nhánh) phải VẪN xanh, không sửa. Soi riêng `prLpb1.tests.ts:175,403` và `prQuaHanChung.tests.ts:129` (gọi `donGiaoHetHieuLuc`).

`prGiaoViec.tests.ts:116,120` (thay người chi nhánh khác bằng tài khoản khoá):

```ts
    const khoa = taiKhoan('khoa', 'consultant', 'CP'); conn.prepare("UPDATE users SET status = 'locked' WHERE id = ?").run(khoa.userId);
    assert(await ma(() => giao(tvv, 'bao_ph', id, khoa.userId)) === 400, 'N287: tài khoản khoá → 400');
    assert(await ma(() => gv.themTheoDoi(ql, 'bao_ph', id, { userIds: [tvv2.userId, khoa.userId] })) === 400 && soTd() === td0, 'N287: lô có tài khoản khoá → 400, không thêm ai');
```

`prLpb1.tests.ts:355–372` (phép `khungNhanDuoc`): xoá, thay bằng phép sau ở `prN287.tests.ts`:

```ts
  await checkAsync('N287-13 · giao Chốt lộ trình cho GV chi nhánh khác: nhận được việc, không được quyền chốt', () => thu(async () => {
    const { coTheChotLoTrinh } = await import('../classes/quyenChuyenLop.ts');
    const r = mot("SELECT id, class_id FROM viec_chot_lo_trinh WHERE trang_thai = 'mo' LIMIT 1");
    assert(r, 'tiền đề: có việc Chốt lộ trình mở (dựng như LPB1-6 ở prLpb1.tests.ts nếu seed không có)');
    giao(P.admin, 'chot_lo_trinh', r.id, xaGv.userId);
    gv.xemGiaoViec(xaGv, 'chot_lo_trinh', r.id);
    assert(!coTheChotLoTrinh(loadPrincipal(xaGv.userId), r.class_id), 'giao việc không cấp quyền chốt');
  }));
```

- [ ] **Step 2: Trần tốc độ** — ghi số câu trước / sau của `/my-work`, `/my-work/theo-doi`, `/ref/nguoi`: không được tăng. `doiPhuTrach` và tạo việc con nâng trần đúng số câu đo được.

- [ ] **Step 3: Nút "?"** — `grep -rn "cùng chi nhánh\|chi nhánh của việc" shared/huongDan`: câu nào nói chỉ GIAO được cho người cùng chi nhánh thì đổi thành "Chọn được bất kì ai, người liên quan hiện trước" (ba câu ở `tvv.ts:52,247,396` nói về TVV ghi hộ HV, không phải giao việc: giữ). Hướng dẫn Công việc thêm một dòng "Đã giao".

- [ ] **Step 4: Bảng K19 trong mô tả PR**

| Mã | Trả lời | Kiểm |
|---|---|---|
| A2 | phụ trách = người được chọn; người giao + người cũ theo dõi; người làm việc con theo dõi việc chính | N287-1, 9, 10 |
| B3 | người giữ một bước, khác chi nhánh, xem được tuyến của bước đó | N287-8 + ảnh |
| D1 | mở từ Công việc, chuông, Đang theo dõi ra cùng panel | bấm thử |
| E5 | Hoàn tác đổi người gỡ cả dòng theo dõi việc chính | N287-9, 10 |
| F1 | chặn chi nhánh / vai khi chọn người không phải luật → bỏ | N287-1, 2, 5 |
| F3 | gọi API thẳng: người theo dõi không ghi được; người được giao không có quyền chốt | N287-2, 13 + `/security-review` |
| F4 | mất vai ở một chi nhánh nhưng còn vai nơi khác: GIỮ việc; khoá / xoá / hết vai: về người theo luật; HV sang chi nhánh khác: về người theo luật như cũ; HV đổi lớp cùng chi nhánh: giữ | N287-3, 15, GV1-13 |
| H1 | số trên chip "Đã giao" = số dòng mở sau khi lọc | bấm thử |

- [ ] **Step 5: `/security-review`** trên nhánh. Phải trả lời được: (a) người ngoài chi nhánh giữ / theo dõi một việc có đọc được HV, lớp, việc KHÁC không; (b) `conVaiO` nới ra thì có ai thấy tuyến ngoài người giữ bước và người theo dõi không; (c) SĐT PH có lộ cho người theo dõi không; (d) ô chọn người trả tên + vai + chi nhánh cả trường cho mọi tài khoản: có trường nào nhạy cảm hơn không; (e) người trả vi phạm, người lập nháp đã rời chi nhánh vẫn bị chặn như trước (AU-2111 R1); (f) người đã chuyển chi nhánh đọc lại được tuyến cũ tới mức nào.

- [ ] **Step 6: Bấm thử mức ① ĐỦ** — tự bấm từng loại việc theo từng vai (cả QT), rồi skill `nguoi-dung-bam-thu` (agent Opus 5.5 khác). Bắt buộc có:
  - Head MB giao cho GV chỉ dạy CP → GV CP mở, bình luận, làm xong → Head thấy ở "Đã giao".
  - TVV thêm BPXL theo dõi Trao đổi với PH.
  - Giao bước SOS cho người CP → người đó thấy SOS ở Đang theo dõi; Hoàn tác thì mất.
  - GV được giao Chốt lộ trình: panel không lỗi, không có nút chốt, biết ai chốt.
  - Head tutor được giao việc tay: đăng nhập vẫn vào trang Tutor, có mục Công việc, chỉ có việc của mình.
  - Vi phạm bị trả lại giao cho GV chi nhánh khác: GV đó sửa và gửi lại được.
  - Ảnh CẢ MÀN 1440 / 1280, gửi PTA đường dẫn.

- [ ] **Step 7: Đóng PR** — gộp origin/main, xin PTA lượt check, `npm run check` (đạt = EXIT 0 + mọi kiem-*), `/code-review high`, `/ponytail-review`, viết `ban-giao-pr82.md` + `khop-khac-pr82.md` (bảng thao tác TRƯỚC → SAU), commit, mở PR, báo PTA Plan. Không merge.

```bash
git add server/src/tests shared/huongDan docs/superpowers/specs/2026-12-19-tuyen-vi-pham/ban-giao-pr82.md docs/superpowers/specs/2026-12-19-tuyen-vi-pham/khop-khac-pr82.md
git commit -m "test(N287): cập nhật phép cũ, trần tốc độ, hướng dẫn"
```
