# Kế hoạch code N313 + N314 · mô tả gọn, "Đã thu hồi", lớp cũ, kỹ năng bị huỷ

> **Cho session code:** làm theo từng việc bên dưới bằng skill `executing-plans` (làm tại chỗ) hoặc `subagent-driven-development`. Ô `- [ ]` để đánh dấu.

**Mục tiêu:** mô tả lần xử lý chỉ còn một dòng, và mọi chỗ có kỹ năng bị huỷ đều nói rõ là bị huỷ (bảng điểm, mô tả SOS).

**Cách làm:** đổi chữ ở đúng hàm dựng mô tả của máy chủ (tính lúc đọc, không lưu), nên không migrate, không sửa dữ liệu cũ. Web chỉ vẽ lại từ dữ liệu có thêm vài trường, 0 câu SQL thêm.

**Công nghệ:** TypeScript, React, libsql. Không thêm gói.

**Model:** Opus 5.5 · high. **Phương án B:** Sonnet 5.5 · high. Skill: `karpathy-guidelines`, `ponytail` (lite vì có giao diện), `impeccable` (polish, critique), `unslop` (polish, chỉ đề xuất).

**Nguồn:** luật N313, N314 (`grep -nE "^\| N31[34] " plan.md`); mockup đã duyệt `thiet-ke/v46/1` đến `4`; luật liên quan N13, N38, N81, N134, N148, N174, N190, N251, N296.

## Ràng buộc chung
- Một đợt, một nhánh, một PR. Nền: `origin/main` mới nhất. Worktree riêng trong `.claude/worktrees/`.
- Chữ đã lưu trong DB giữ nguyên: `moTaTuDong` (`server/src/yThuc/xuLy.ts:181`), câu "Chèn" (`XacNhanXuLyPanel.tsx:432`), so và đổi `chuCuaLan` :522, `suaMoTaLan` :539. Không migrate. Bản chụp nội dung đã báo PH giữ nguyên.
- Mô tả do người gõ: không đổi một chữ.
- Không thêm quyền, không thêm điều kiện chặn, không thêm đường API.
- "HV", không "em". Nhãn 1–3 từ. Nhãn mới có bản tiếng Anh trong `shared/i18n/en/`.
- **Ngoài phạm vi:** số ở Công việc giữ như N148 (chủ SP đã xem, không đổi).
- Số dòng dưới đây lấy ở `64b5bc1bc`; lệch thì tìm theo tên hàm.
- Chạy một tệp phép kiểm: `npm run build:server` rồi `PISA_CHI_TEP=prN174 PISA_SO_NHOM=1 node dist-server/server/src/tests/run.js`.

## Bản đồ tệp
| Tệp | Đổi gì | Việc |
|---|---|---|
| `shared/domain/vang.ts` | thêm `lyDoHuyTuMa` | 1 |
| `shared/domain/diemDong.ts` | `TheSosLuot.huy`, `chuBiHuy`, `nhanDocTheSos` | 1 |
| `server/src/yThuc/phoiHop.ts` | mô tả SOS, thẻ, nội dung báo PH | 1 |
| `server/src/yThuc/tuyen.ts`, `web/.../yThuc/KhoiTuyen.tsx`, `kieu.ts` | bước "Máy báo SOS" | 1 |
| `web/src/ui/TheKetQuaSos.tsx`, `yThuc/BangPhoiHop.tsx`, `congViec/PanelBaoPhNhieu.tsx` | hiện kỹ năng huỷ | 1 |
| `server/src/students/profile.ts`, `students/StudentDetailPage.tsx` | bảng Mock Test | 2 |
| `classes.ts`, `BangHoSoLop.tsx`, `tongHop.ts`, `bangLuot.ts`, `BangLuotPanel.tsx`, `tongKet.ts`, `NganTongKet.tsx`, `HanhTrinhKyNang.tsx` | cùng luật ở bảng khác | 3 |
| `server/src/yThuc/baoPhTvv.ts`, `worklist/giaoViec.ts`, `congViec/KhoiGiaoViec.tsx` | mô tả một dòng | 4 |
| `yThuc/TraLai.tsx`, `XacNhanXuLyPanel.tsx`, `PanelBaoPhTvv.tsx` | mở sẵn lời GV | 5 |
| `ClassYThucCard.tsx`, `StudentYThucSection.tsx`, `XuLyDaXong.tsx`, `xuLy.ts` | Đã thu hồi, lớp cũ | 6 |
| `GopViPham.tsx`, `DongYt31.tsx`, `DongViPham.tsx`, `index.css`, `i18n/en/prE.ts` | nhãn, dấu "·", mũi tên | 7 |

---

## Việc 1 · Mô tả SOS nói rõ kỹ năng bị huỷ (N314 ②)

**Ca thật chủ SP gửi (đã kiểm trên bản chép):** MT5 có 4 kỹ năng, L huỷ điểm tay, R và W huỷ vì vắng 2 lần, chỉ S có điểm 5.5. Điểm đã chốt nên sinh SOS, nhưng mô tả chỉ ghi "Overall: — · Kỹ năng trượt: S". TVV đọc thành "chưa có đủ điểm" và cứ chờ.

**Câu mới:** ngay sau dòng Overall có thêm
`- **Bị huỷ 3 kỹ năng:** L (huỷ tay) · R, W (vắng 2 lần). Điểm đã chốt, không có Overall`

Luật chữ:
- Chỉ tính kỹ năng HV **phải học** (`required = 1`, N13), đang huỷ và **không có điểm**. Kỹ năng có điểm thì coi như có điểm.
- W1 + W2 là một kỹ năng "W".
- "Điểm đã chốt, không có Overall" chỉ khi Overall trống và lượt đã chốt (`tam = false`). Lượt còn tạm: chỉ nêu kỹ năng huỷ, vì điểm khác còn đang chờ.
- Kỹ năng **chưa có điểm** (chưa huỷ) không được ghi là bị huỷ.

- [ ] **1.1 Viết phép kiểm hỏng trước** trong tệp mới `server/src/tests/prN314.tests.ts` (đăng ký như các tệp `pr*.tests.ts` khác):

```ts
check('N314-1 · chuBiHuy gộp theo lý do; nhanDocTheSos nêu kỹ năng huỷ', () => {
  const huy = [{ kn: 'L', ma: 2 }, { kn: 'R', ma: 1 }, { kn: 'W', ma: 1 }];
  assert(d.chuBiHuy(huy) === 'L (huỷ tay) · R, W (vắng 2 lần)', d.chuBiHuy(huy));
  assert(d.chuBiHuy([{ kn: 'S', ma: 3 }]) === 'S (quá hạn chấm)', 'quá hạn');
  assert(d.chuBiHuy([{ kn: 'S', ma: 0 }]) === 'S (Head từ chối dời)', 'mã cũ');
  const the = { luot: 'MT5', ovr: null, moc: 6.5, truot: ['S'], tam: false, huy };
  assert(d.nhanDocTheSos(the).includes('bị huỷ L (huỷ tay) · R, W (vắng 2 lần)'), d.nhanDocTheSos(the));
  assert(!d.nhanDocTheSos({ ...the, huy: undefined }).includes('huỷ'), 'không huỷ thì không chữ');
});
```

Ca trên DB seed, cùng tệp (dựng bằng `conn`, trả lại bằng SAVEPOINT như các tệp khác):

```ts
check('N314-2 · mô tả SOS, nội dung báo PH và thẻ cùng nói kỹ năng huỷ; chưa có điểm thì không', () => {
  /* Lượt SOS có việc con, đủ 4 kỹ năng, đã chốt. */
  const id = (conn.prepare(`SELECT DISTINCT x.attempt_id AS id FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id
      WHERE x.status != 'removed' AND a.status != 'cancelled' AND a.kind = 'mock'
        AND (SELECT COUNT(*) FROM attempt_skills s WHERE s.attempt_id = a.id AND s.required = 1) = 4 LIMIT 1`).get() as any).id as number;
  conn.exec('SAVEPOINT n314');
  try {
    for (const [k, ma] of [['listening', 2], ['reading', 1]] as const) {
      conn.prepare('DELETE FROM assessment_scores WHERE attempt_id = ? AND skill = ?').run(id, k);
      conn.prepare(`UPDATE attempt_skills SET sit_status = 'cancelled', huy_vang = ? WHERE attempt_id = ? AND skill = ?`).run(ma, id, k);
    }
    xoaNho();
    const s = ph.moTaSosTuDong([id]).get(id) as string;
    assert(/^- \*\*Bị huỷ 2 kỹ năng:\*\* L \(huỷ tay\) · R \(vắng 2 lần\)/m.test(s), s);
    /* Đổi R thành chưa có điểm: không còn trong câu huỷ. */
    conn.prepare(`UPDATE attempt_skills SET sit_status = 'scheduled', huy_vang = NULL WHERE attempt_id = ? AND skill = 'reading'`).run(id);
    xoaNho();
    const s2 = ph.moTaSosTuDong([id]).get(id) as string;
    assert(/^- \*\*Bị huỷ 1 kỹ năng:\*\* L \(huỷ tay\)$/m.test(s2) && !s2.includes('Điểm đã chốt'), s2);
  } finally { conn.exec('ROLLBACK TO n314; RELEASE n314'); xoaNho(); }
});
```

- [ ] **1.2 Chạy, thấy hỏng** (`chuBiHuy is not a function`).
- [ ] **1.3 `shared/domain/vang.ts`**, ngay dưới `lyDoHuy`:

```ts
/** N314: lý do từ mã `attempt_skills.huy_vang` của kỹ năng đã huỷ (1 vắng 2 lần · 2 huỷ tay · 3 quá hạn chấm · khác: dữ liệu trước N38). Huỷ tay → null như `lyDoHuy`. */
export const lyDoHuyTuMa = (ma: number | null | undefined): string | null =>
  lyDoHuy({ huyVang: ma === 1, huyTay: ma === 2, huyQuaHan: ma === 3, sit: 'cancelled' });
```

- [ ] **1.4 `shared/domain/diemDong.ts`**: thêm vào `TheSosLuot`

```ts
  /** N314: kỹ năng phải học, bị huỷ, không có điểm ("L" + mã `huy_vang`). Không có thì bỏ trường. */
  huy?: { kn: string; ma: number }[];
```

và hàm chữ dùng chung (sửa luôn `nhanDocTheSos` để nối thêm):

```ts
/** N314: "L (huỷ tay) · R, W (vắng 2 lần)" — gộp theo lý do, giữ thứ tự kỹ năng. */
export function chuBiHuy(huy: NonNullable<TheSosLuot['huy']>): string {
  const nhom = new Map<string, string[]>();
  for (const x of huy) { const ly = lyDoHuyTuMa(x.ma) ?? t('huỷ tay'); nhom.set(ly, [...(nhom.get(ly) ?? []), x.kn]); }
  return [...nhom].map(([ly, kn]) => `${kn.join(', ')} (${ly})`).join(' · ');
}
// cuối nhanDocTheSos:
return [dich, chuTruotSos(th), th.huy?.length ? t('bị huỷ {ds}', { ds: chuBiHuy(th.huy) }) : null].filter(Boolean).join(', ');
```

- [ ] **1.5 `phoiHop.ts`**: một hàm lấy kỹ năng huỷ, `theSosTuKetQua` nhận thêm dòng kỹ năng.

```ts
/** N314: kỹ năng phải học bị huỷ, không điểm, của một lượt — từ dòng kỹ năng đã nạp, 0 câu. */
const huyCuaLuot = (rows: readonly any[] | undefined, r: AttemptResult): NonNullable<TheSosLuot['huy']> =>
  (rows ?? []).filter((k) => k.required === 1 && k.sit_status === 'cancelled' && r.verdicts.find((v) => v.skill === k.skill)?.band == null)
    .map((k) => ({ kn: tenMonNgan(null, k.skill), ma: k.huy_vang ?? 0 }));
```

  - `theSosTuKetQua(a, { ft }, rows?)`: thêm `...(huy.length ? { huy } : {})`. Ba nơi gọi (:455, :712, :717) truyền `bundle.skillRows.get(id)`. Lớp thường không truyền.
  - `ketQuaLuotSos` trả `{ a, r, rows }`; `diemSosLuot` trả thêm `huy`.
  - Trước khi viết, in một lượt xem `verdicts` có dòng cho kỹ năng huỷ không và tên kỹ năng ở `attempt_skills` (`writing` hay `writing1`): so đúng tên, không đoán. Bản chép hiện chỉ có `writing`.
  - `moTaSosTuDong`: chèn sau dòng Overall. Overall trống và không kỹ năng nào có điểm thì `kn` rỗng, bỏ phần sau dấu hai chấm.

```ts
const huy = huyCuaLuot(k.rows, r), chot = !(r.provisional || !r.chot);
const dongHuy = huy.length ? `- **Bị huỷ ${huy.length} kỹ năng:** ${chuBiHuy(huy)}${r.overall == null && chot ? '. Điểm đã chốt, không có Overall' : ''}` : null;
```

  - `noiDungLuot` (:1176) và `moTaBaoPhLo` nhánh Mock (:1212): thêm cùng dòng, nhãn "Bị huỷ {n} kỹ năng", sau "Overall", trước "Kỹ năng trượt". `MoTaBaoPh` thêm `huy?: string[]` (chữ ngắn "L", "R", "W") cho dòng 2 của lô.
  - Để một câu không viết ba lần: tách `dongBiHuy(the: TheSosLuot): { nhan: string; chu: string } | null` dùng `the.ovr`, `the.tam`, `the.huy`; ba nơi cùng gọi.
- [ ] **1.6 Tuyến:** `tuyen.ts:1170` truyền `...(d.huy.length ? { huy: d.huy } : {})` trong `them`; kiểu ở `web/src/modules/yThuc/kieu.ts:103`; `KhoiTuyen.tsx` `truongThem` thêm dòng `[t('Bị huỷ'), x?.huy?.length ? chuBiHuy(x.huy) : null]` ngay sau "Thiếu".
- [ ] **1.7 Web:** `TheKetQuaSos.tsx` và `DiemMotDong` (`BangPhoiHop.tsx:49`): sau khối "Trượt", thêm khối cùng dáng, nhãn `t('Huỷ')`, các chip kỹ năng màu trung tính, `title` = `chuBiHuy(th.huy)`. `PanelBaoPhNhieu.tsx` `lyDoEm`: khi không có Overall mà `mt.huy?.length` thì cột hai là "MT5 · huỷ L, R, W". Chữ dòng Overall KHÔNG đổi, nên `startsWith('—')` giữ nguyên.
- [ ] **1.8 Bản Anh:** `'huỷ tay': 'cancelled manually'`, `'bị huỷ {ds}': 'cancelled {ds}'`, `'Bị huỷ': 'Cancelled'`, `'Huỷ': 'Cancelled'`, `'huỷ {ds}': 'cancelled {ds}'` (tra trước, có rồi thì dùng lại).
- [ ] **1.9 Chạy** prN314, prSosThe, prCvM2b, prQuaHanChung, prNhanTrangThai, prN91, sosV3. prCvM2b giữ regex Overall. Phép nào so cả đoạn thì thêm dòng mới, không nới lỏng.
- [ ] **1.10 Commit** `N314: mô tả SOS nói rõ kỹ năng bị huỷ`.

---

## Việc 2 · Bảng Mock Test ở hồ sơ HV (N314 ①)

**Luật ô:** có điểm → điểm · bị huỷ → chip "Đã huỷ" (rê thấy lý do) · đang vắng, chưa có điểm → chữ "Vắng" · còn lại → "–". Không dùng ✗ một mình vì ✗ đang nghĩa là dưới kỳ vọng.

- [ ] **2.1 Phép kiểm** (prN314): lượt có L huỷ mã 2, R vắng, S có điểm; đọc hồ sơ HV bằng hàm `prTk` / `prMtb` đang dùng, thấy `huyKn.listening === 2`, `vangKn` có `reading`, không có `speaking`; kỹ năng `required = 0` không bao giờ có mặt. Đo số câu của `/students/{hv}` bằng `soCauSql`: bằng trước khi sửa.
- [ ] **2.2 `profile.ts`:** câu nạp `lichCua` (:605) thêm cột `huy_vang`; `base` cạnh `huyPhan` thêm

```ts
/* N314: kỹ năng phải học bị huỷ (mã lý do) · đang vắng — bảng Mock Test nói rõ, "–" chỉ còn nghĩa chưa có điểm. */
huyKn: Object.fromEntries((kyNangCua.get(a.id) ?? []).filter((k) => k.sit_status === 'cancelled').map((k) => [k.skill, k.huy_vang ?? 0])) as Record<string, number>,
vangKn: (kyNangCua.get(a.id) ?? []).filter((k) => k.sit_status === 'absent').map((k) => k.skill as string),
```

- [ ] **2.3 `StudentDetailPage.tsx`:** nhánh cuối của `diemKyNang` (`: fmtBand(b)`) đổi thành

```tsx
: oTrong(a, k)
// cạnh diemKyNang; dòng kỹ năng có thể ghi `writing` hoặc `writing1` / `writing2`
const maHuy = (a: any, k: string): number | undefined => a.huyKn?.[k] ?? (k.startsWith('writing') ? a.huyKn?.writing : undefined);
const vang = (a: any, k: string) => !!a.vangKn?.some((x: string) => x === k || (x === 'writing' && k.startsWith('writing')));
const oTrong = (a: any, k: string) => {
  const ma = maHuy(a, k);
  return ma !== undefined ? <ChipDaHuy ly={lyDoHuyTuMa(ma)} /> : vang(a, k) ? <span className="text-dim">{t('Vắng')}</span> : fmtBand(null);
};
```

  - Cả lượt đã huỷ (`a.status === 'cancelled'`) giữ cách vẽ hiện tại.
  - Lượt chưa tới tuần (`chuaToi`): kỹ năng đã huỷ sớm vẫn hiện chip, còn lại "–".
  - Bản hẹp (:811): lọc `coDiem(a, k) || maHuy(a, k) !== undefined || vang(a, k)`.
  - `KetQuaMt`: "SOS 1 · 1/4 kỹ năng" giữ. Nếu có `huyKn`, `title` thêm "3 kỹ năng bị huỷ".
- [ ] **2.4 Bề ngang:** chip "Đã huỷ" khoảng 52 px. Đo ở 1440 và 1280, dòng có 4 ô huỷ: bảng không được cuộn ngang, chip không tràn ô. Nếu chật: nới năm cột điểm bằng nhau, lấy từ cột tên / Kết quả (K9), không thu chữ.
- [ ] **2.5 Chạy** prN314, prMtb, prMtGon, prTk, prXuat, prXlmt. **Commit.**

## Việc 3 · Cùng luật ở các bảng điểm khác
Chủ SP chỉ chụp một bảng, nhưng cùng một kỹ năng huỷ không thể nơi ghi "Đã huỷ", nơi ghi "–". Mỗi chỗ chỉ thêm trường từ dòng đã đọc, 0 câu.

| Chỗ | Nguồn | Sửa |
|---|---|---|
| Hồ sơ trong lớp `BangHoSoLop.tsx` :426–434 và ô ở bảng lớp :180–182 | `classes.ts` ~:530, có `bundle.skillRows.get(a.id)` | thêm `huyKn`, `vangKn` như Việc 2; ô không điểm vẽ chip |
| Bảng lượt ở Phân tích `BangLuotPanel.tsx` :229 | `tongHop.ts` ~:465 | `DongLuotDiem` (`bangLuot.ts:18`) thêm `huyKn?: Partial<Record<KnLuot, number>>`; `v === null && huyKn` thì chip |
| Tổng kết lộ trình `NganTongKet.tsx` `diem5` :99 | `tongKet.ts` ~:157, dòng chụp có `bo_qua` | `kyNang` thêm `huy: r.bo_qua === 1`; kiểm `bo_qua` có đúng nghĩa huỷ không (HV không học kỹ năng đó cũng có thể là 1); nếu lẫn thì KHÔNG vẽ chip ở đây, ghi vào báo cáo |
| Biểu đồ kỹ năng `HanhTrinhKyNang.tsx` :265 | cùng `attempts` của Việc 2 | `chu`: có `huyKn` → "đã huỷ · {lý do}", thay "chưa có điểm" |

Tách `maHuy` / `vang` ra một tệp dùng chung (`web/src/ui/ODiem.tsx` hoặc cạnh `ChipDaHuy` trong `Nhan.tsx`) khi nơi thứ hai cần, đừng chép.
Soát, chỉ sửa nếu đang ghi "–" / "chưa có điểm" cho kỹ năng huỷ: `MoRongSos.tsx:102`, `RatioAttempts` (`StudentDetailPage.tsx:~921`), `CuoiKhoaLop.tsx:531`.
- [ ] Phép kiểm cho hai nguồn `classes.ts`, `tongHop.ts` (cùng ca Việc 2) · chạy các tệp chạm · commit.

---

## Việc 4 · Mô tả lần xử lý một dòng (N313 ①)

Danh sách vi phạm luôn nằm ngay dưới Mô tả, nên Mô tả không kể lại. Kết quả:

| Ca | Chữ |
|---|---|
| Nhiều vi phạm | **Report 1** · 2 vi phạm · 14/12 – 15/12 |
| Một vi phạm, hoặc cùng ngày | **Report 1** · 1 vi phạm · 08/12 |
| Việc chờ xử lý | **Report 1** (bậc kế) · 1 vi phạm · 08/12 |
| Nhắc nhở, không bậc | 1 vi phạm · 08/12 |
| Đã thực hiện, GVCN có gõ ghi chú | dòng trên, thêm dòng "- **Ghi chú GVCN:** …" |

- [ ] **4.1 Sửa phép kiểm trước** (`prN174.tests.ts` N174-1, N174-2; `prF.tests.ts:163`; `prN187.tests.ts` 71, 79, 81, 90, 96). Bộ ca của `moTaViPham`:

```ts
const v = (ngay: string) => ({ ngay });
assert(bp.moTaViPham([v('2026-12-14'), v('2026-12-15')], 'Report 1') === '**Report 1** · 2 vi phạm · 14/12 – 15/12', 'nhiều');
assert(bp.moTaViPham([v('2026-12-08')], 'Report 1 (bậc kế)') === '**Report 1** (bậc kế) · 1 vi phạm · 08/12', 'bậc kế: chỉ đậm tên bậc');
assert(bp.moTaViPham([v('2026-12-08'), v('2026-12-08')], null) === '2 vi phạm · 08/12', 'cùng ngày, không bậc');
assert(bp.moTaViPham([v('2026-12-08')], 'Report 1', 'Gọi PH\n- hẹn lại') === '**Report 1** · 1 vi phạm · 08/12\n- **Ghi chú GVCN:** Gọi PH · hẹn lại', 'ghi chú người gõ');
assert(bp.moTaViPham([], 'Report 1', ' Ghi chú ') === 'Ghi chú' && bp.moTaViPham([], null) === null, 'không vi phạm');
```

  Giữ nguyên các phép kiểm `tachTenMoTa`, `chuMotDong` trong N174-1.
- [ ] **4.2 Thay ruột hàm** (`baoPhTvv.ts:619`), bỏ tham số `hv` vì không dùng nữa:

```ts
/** N313 (thay khung N174): một dòng "**bậc** · n vi phạm · ngày" — danh sách vi phạm ngay dưới Mô tả đã kể đủ. `vp` ngày tăng dần. */
export function moTaViPham(vp: readonly Pick<ViPhamXuLy, 'ngay'>[], bac: string | null, ghiChu?: string | null): string | null {
  if (!vp.length) return ghiChu?.trim() || null;
  const ngay = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
  const tu = ngay(vp[0].ngay), den = ngay(vp[vp.length - 1].ngay);
  const dau = [bac?.replace(/^(.+?)( \(bậc kế\))?$/, '**$1**$2'), `${vp.length} vi phạm`, tu === den ? tu : `${tu} – ${den}`].filter(Boolean).join(' · ');
  const chu = ghiChu ? ghiChu.split(/\r?\n/).map((l) => l.replace(/^\s*[-•]\s+/, '').trim()).filter(Boolean).join(' · ') : '';
  return chu ? `${dau}\n- **Ghi chú GVCN:** ${chu}` : dau;
}
```

- [ ] **4.3 Nơi gọi:** `giaoViec.ts:1922` (hai chỗ), `:1939`, `moTaTuLan` :652, `baoPhTvv.ts` :715, :724; `git grep -n "moTaViPham("` để không sót.
  - `:1922` việc Đã thực hiện: `r.note` qua `ghiChuNguoiGo(r, viPham.map((x) => x.ten))`, để câu máy tự ghi không lặp.
  - `:1939` (Mô tả việc chính của Trao đổi với PH): truyền `bac` thay `null`.
  - `moTaTuLan`: khi có chữ người gõ, giữ như cũ.
- [ ] **4.4 Nút Dịch:** Mô tả lập sẵn không còn chữ GV, nên `chuGv` (`giaoViec.ts:1694`, `:1934`; `KhoiGiaoViec.tsx:63`, `:545`) chỉ còn ghi chú GVCN người gõ của việc Đã thực hiện; không có thì không nút Dịch ở Mô tả. Nút Dịch trong từng dòng vi phạm giữ. Cập nhật `prN187`.
- [ ] **4.5 Chỗ KHÔNG đổi**, vì đọc chữ đã lưu và không có danh sách bên dưới: `tuyen.ts:297, 305`, `chuDaGhi.ts:99`, `platform/audit.ts:93, 116`, Excel, chuông. Riêng `XuLyDaXong.tsx:171`: có danh sách ngay dưới, nên khi `m.note` là câu máy tự ghi thì hiện một dòng. Máy chủ trả sẵn `moTaMay: string | null` trong `xemXuLy` (`ghiChuNguoiGo(...) === ''` thì `moTaViPham(vp, nhan)`, ngược lại null); web hiện `m.moTaMay ?? m.note`. Bấm sửa: ô sửa vẫn mở với chữ gốc `m.note`, không ghi đè bằng câu một dòng.
- [ ] **4.6** Chạy prN174, prF, prN187, prC, prN278z, prN91, prRa16, prUiCvTvv. **Commit.**

## Việc 5 · Mở sẵn lời giáo viên ở việc đang mở (N313 ①)

Mô tả hết kể lại thì lời GV phải đọc được ngay. Dòng vi phạm **có lời GV** mở sẵn khi việc còn mở; bấm thì gập, như cũ.

| Nơi | Mở sẵn |
|---|---|
| Việc của TVV (`KhoiGiaoViec.tsx:484` → `ViPhamCuaViec` → `DsViPhamBaoPh` → `DongVp`) | việc đang mở |
| Thẻ nội dung gộp (`PanelBaoPhTvv.tsx:126`) | việc đang mở |
| GVCN xử lý (`XacNhanXuLyPanel.tsx:527`, `DongViPham` có sẵn `moSan`) | nhóm "Chờ xử lý"; không mở "Đã ghi nhận, nhắc nhở" |
| Việc đã xong, đã trả lại (`PanelTraLai.tsx:228`) | không |

- [ ] **5.1 Số tệp đi cùng câu sẵn có** (`viPhamXuLy`, `baoPhTvv.ts:597`): cột con `(SELECT COUNT(*) FROM attachments WHERE owner_type = 'violation' AND owner_id = <id vi phạm>) AS so_tep`, cùng điều kiện với `soTep` ở `board.ts:192`. Thêm `soTep: number` vào `ViPhamXuLy`, `ViPhamBaoPh`. `ChiTietVp` chỉ gắn `TepViPham` khi `x.soTep > 0`. Không làm bước này thì mỗi dòng mở sẵn gọi một `/attachments` (K18). Phép kiểm: số câu của `xemGiaoViec` không tăng; `soTep` đúng khi 0 và 1 tệp.
- [ ] **5.2 `DsViPhamBaoPh`:** nhận `moSan?: boolean`.

```tsx
const [tay, setTay] = useState<ReadonlyMap<number, boolean>>(new Map());
const dangMo = (x: ViPhamBaoPh) => tay.get(x.id) ?? (moSan && !!x.moTa.trim());
// DongVp: mo={dangMo(x)}  onBam={() => setTay((m) => new Map(m).set(x.id, !dangMo(x)))}
```

  Trước đây chỉ mở một dòng một lúc; nay mỗi dòng tự mở, gập riêng. Giữ dòng đã bấm khi dữ liệu tải lại.
- [ ] **5.3 Bản mở sẵn gọn như mockup:** `ChiTietVp` nhận `gon` khi dòng mở sẵn mà người dùng chưa bấm (`!tay.has(x.id)`): bỏ dòng "Ngày · người ghi" vì đã có ở dòng; giữ Mô tả, Tệp, Lịch sử, nút Dịch.
- [ ] **5.4** Truyền `moSan` ở bốn nơi trong bảng. Không gọi thêm request khi mở panel: xem tab mạng, số request trước và sau bằng nhau. **Commit.**

---

## Việc 6 · "Đã thu hồi" một kiểu (N313 ②) và lần ở lớp cũ (N313 ③)

**Đã thu hồi:** chữ mờ, gạch chân mờ (`MO_LAN`, `DongYt31.tsx:34`), bấm mở lần xử lý, nút Khôi phục ngay cạnh khi `x.coTheKhoiPhuc`. Hết chữ gạch ngang. Người chỉ xem: không nút.

- [ ] **6.1** Một thành phần trong `DongYt31.tsx`:

```tsx
/** N313 ②: lần đã thu hồi — một kiểu ở mọi danh sách: chữ mờ bấm mở lần xử lý + Khôi phục cạnh bên khi được. */
export const DaThuHoi = ({ onMo, khoiPhuc }: { onMo: () => void; khoiPhuc?: ReactNode }) => (
  <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
    <button type="button" className={`appearance-none border-0 bg-transparent p-0 text-left text-[13px] text-faint ${MO_LAN}`} onClick={onMo}>{t('Đã thu hồi')}</button>{khoiPhuc}
  </span>
);
```

  Dùng ở `ClassYThucCard.tsx` :283 (thay "Báo lại · đã thu hồi"), :343–344, :366; `StudentYThucSection.tsx` :215, :249–251. Bỏ khoá `'Báo lại · đã thu hồi'` ở `shared/i18n/en/sotQuanTri.ts:419` khi không còn nơi dùng. `:366` hiện chưa bấm được: thêm `onMo` = `xemXl(x.id)`. Tương phản chữ mờ ≥ 4.5 : 1.
- [ ] **6.2 Lớp cũ:** câu `SELECT m.*…` của `xemXuLy` (`xuLy.ts`) thêm cột con mã lớp của `m.class_id`; `XuLyView` thêm `lopCu: string | null` (mã lớp khi khác lớp đang học, ngược lại null). `XuLyDaXong.tsx:77`: `dong2: [m?.lopCu ?? lop ?? null, …]` → "CP FT 138 · RP1 · 17/11/26". Phép kiểm: HV chuyển lớp, lần cũ trả mã lớp cũ, lần mới trả null, `class_id` trống trả null, 0 câu thêm. **Commit.**

## Việc 7 · Nhãn và nét nhỏ (N313 ④, ⑥)
- [ ] `GopViPham.tsx` :38 "Chưa vào lần xử lý nào" → "Vi phạm khác" · :40 "Thêm vào lần này · {n}" → "Thêm · {n}" · :48 tên đọc màn → "Thêm: {ten} {ngay}". Bản Anh `prE.ts:4–6`: `Other violations`, `Add · {n}`, `Add: {ten} {ngay}`; bỏ khoá cũ.
- [ ] `vpOCua` (`DongYt31.tsx:52`): `${v.nhom} — ${v.ten}` → `${v.nhom} · ${v.ten}`; tìm nơi khác ghép nhóm và tên bằng " — " trong ô vi phạm, đổi cùng.
- [ ] Mũi tên không rơi một mình xuống dòng: `index.css` `.vp-ten { padding: 0 15px 0 0 }`, `.vp-ten > svg { margin-right: -15px }` (7 px cách + 8 px mũi tên); `DongViPham.tsx:57–60`: span chữ và svg đứng sát, không khoảng trắng. Thử tên dài vừa đúng một dòng. **Commit.**

---

## Tốc độ + compute (K18)
| Đường | Đổi | Số câu thêm |
|---|---|---|
| `/students/{hv}` (trần 90, `tocDoDuong.ts:333, 379`) | thêm cột `huy_vang` trong câu sẵn có | 0 |
| Khối việc, thẻ SOS, Tuyến | dùng dòng kỹ năng đã nạp; cột con số tệp | 0 |
| Mở panel việc vi phạm | mở sẵn lời GV, tệp chỉ tải khi có | 0 request nếu không có tệp |

Ghi số câu trước / sau của ba đường này vào mô tả PR.

## Câu hỏi logic (K19, điền trong mô tả PR)
| Câu | Trả lời mong đợi | Kiểm |
|---|---|---|
| Kỹ năng HV không học có bị ghi "Đã huỷ"? | Không, chỉ `required = 1` | N314-2 và Việc 2 |
| Huỷ rồi nhập điểm lại thì sao? | Có điểm là hiện điểm, hết chữ huỷ | thêm một ca |
| Chưa có điểm có bị nói là huỷ? | Không | N314-2 |
| Lượt chưa chốt có ghi "Điểm đã chốt"? | Không | N314-2 |
| TVV, GV chỉ xem có thấy đủ như GVCN? | Có, trừ nút họ không có quyền | bấm thử |
| Mô tả người gõ có bị đổi? | Không | prN174, prF |
| Nội dung đã báo PH có đổi theo? | Không, bản chụp | một ca |

## Bấm thử cuối đợt (K13, một lượt, ≤ 30 phút, trước check đầy đủ)
Skill `nguoi-dung-bam-thu` trên bản chép `mig.sqlite`, vai GVCN, TVV, GV chỉ xem, Head:
1. TVV mở Trao đổi với PH của HV có kỹ năng huỷ: đọc Mô tả, nói lại được vì sao có SOS, còn phải chờ điểm không.
2. GVCN mở "SOS · HV" cùng HV đó: Mô tả, Tuyến, thẻ kết quả nói giống nhau.
3. Hồ sơ HV, bảng Mock Test: có điểm, huỷ, vắng, chưa có điểm, chưa tới tuần. Rê chip thấy lý do.
4. Hồ sơ trong lớp và Phân tích, cùng HV: cùng chữ "Đã huỷ".
5. TVV mở việc 2 vi phạm: Mô tả một dòng, lời GV thấy ngay, gập / mở từng dòng, trả lại một vi phạm.
6. GVCN mở việc Xử lý vi phạm: nhóm Chờ xử lý mở sẵn, nhóm Đã ghi nhận gập.
7. Việc đã xong: dòng gập, Mô tả một dòng; bấm sửa Mô tả thấy đúng chữ gốc.
8. Lần đã thu hồi ở thẻ lớp và hồ sơ HV: bấm mở, Khôi phục, Hoàn tác. GV chỉ xem: không nút.
9. Lần xử lý ở lớp cũ: dòng 2 ghi lớp cũ.
10. "Vi phạm khác" → "Thêm · n".

## Xong khi
- [ ] Bảng truy vết khung v46 → thành phần → ảnh; ảnh cặp mockup | web ở 1440, thêm 1280 cho bảng Mock Test và hồ sơ lớp; ảnh trước | sau của ca SOS có kỹ năng huỷ. Ảnh không commit (K14).
- [ ] `khop-khac-n313.md`: bảng thao tác TRƯỚC → SAU (K11).
- [ ] `impeccable critique` + `audit`, `unslop` polish; đề xuất ngoài phạm vi chỉ ghi lại.
- [ ] `/ponytail-review`; liệt kê chú thích `ponytail:`.
- [ ] Gộp `origin/main`, `npm run check` đầy đủ EXIT 0 và đủ mọi bước kiem-*.
- [ ] Mở PR, gửi ảnh cho PTA. **Chủ SP duyệt ảnh mới merge.** Không deploy.

## Chữ do PTA đề xuất, chủ SP xem ở ảnh
"Bị huỷ 3 kỹ năng: L (huỷ tay) · R, W (vắng 2 lần). Điểm đã chốt, không có Overall" · chip "Đã huỷ" thay dấu ✗ · "Vắng" cho kỹ năng đang vắng.
