/**
 * Màu nghĩa đọc từ `web/src/index.css :root` (một chỗ khai báo) qua bộ ba RGB → dùng được độ trong (`bg-bad/15`).
 * `text-ok` · `bg-ok-bg` · `border-ok-line`; `late` không nền riêng ở chỗ dùng chữ, nhưng vẫn có `bg-late-bg`.
 */
const v = (n) => `rgb(var(--${n}-rgb) / <alpha-value>)`;
const nghia = (n) => ({ DEFAULT: v(n), bg: v(`${n}-bg`), line: v(`${n}-line`) });

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './web/src/**/*.{ts,tsx}'],
  /*
   * AUDIT-LOI F02: phủ định JS (`!k`, `!pt`, `!rong`…) trùng tên lớp tự viết ở index.css → Tailwind coi là lớp "important" và chép lại khối CSS đó;
   * trong `@media` bản chép mất selector (`{ grid-… }` — 14 cảnh báo css-syntax-error khi build). Chặn đúng các chữ này; phép kiểm
   * `scripts/kiem-css.mjs` (trong `npm run check`) báo chữ mới trùng tên lớp để thêm vào đây.
   */
  /* Đợt 42d-1: lớp lưới Tiến độ (.ngang .gv .nx .tich .nhom) và biến `chua` / `xd` trùng phủ định JS. */
  blocklist: ['!rieng', '!noi', '!giao', '!viec', '!can', '!canh', '!ngang', '!gv', '!nx', '!tich', '!nhom', '!chua', '!xd',
    '!bam', '!tran', '!cho', '!bao', '!chan', '!thu', '!bang', '!bc', '!san', '!du', '!cham', '!chon', '!ct', '!cu', '!cua', '!doi', '!dong', '!gon', '!h', '!k', '!loi', '!lu', '!moi', '!nhat', '!hai', '!nguon', '!nhap', '!p', '!pt',
    '!qua', '!rong', '!so', '!t', '!td', '!th', '!thieu', '!trong', '!tvv', '!ls', '!dau', '!cuoi',
    /* CASE-PA-UI: lớp mới của panel Case (v16) trùng phủ định JS. */ '!muc', '!dem', '!ban', '!chu', '!da', '!dang', '!mo', '!hang', '!ngay', '!nhan',
    /* GD-20a: lớp khối "Bạn đã ghi" (.viet-ghi.mot, .da-ghi .cau, .da-ghi.gap) + biến `gan` trùng phủ định JS. */ '!mot', '!cau', '!gap', '!gan',
    /* N373: lớp `.hs-*` con của khối điểm Hồ sơ HV (.ten, .dam, .nay, .luon, .diem, .dich) trùng phủ định JS. */ '!ten', '!dam', '!nay', '!luon', '!diem', '!dich', '!mt', '!thi', '!vao', '!o',
    /* PR-39: biến `go` (ô Mô tả Case đang gõ) trùng phủ định JS. */ '!go',
    /* Đợt 93: lớp `.bl-su-dong.them` (dòng thêm ở các lần sửa bình luận) trùng phủ định JS. */ '!them',
    /* N171: biến `nut` / `xong` / `le` / `het` của lô Trao đổi với PH trùng phủ định JS. */ '!nut', '!xong', '!le', '!het',
    /* N194: lớp `.bl-dong.to` / `.xoa` của khối Bình luận trùng phủ định JS (`!to`, `!xoa`). */ '!to', '!xoa',
    /* PR-TB3: lớp Nhắc việc (.pu .giu .m .han .ok .khan .tra .loai .nd) trùng phủ định JS. */ '!pu', '!giu', '!m', '!han', '!ok', '!khan', '!tra', '!loai', '!nd',
    /* PR-TB3 B2: lớp `.c` (chấm dòng tin) + biến `tb` (`!tb.data`) của hộp chuông trùng phủ định JS. */ '!c', '!tb',
    /* Đợt 80a: lớp `.nv-so.duyet` trùng phủ định JS. */ '!duyet',
    /* N126 ② (KC-2): .vb.sua (ô đang sửa) · biến `link` của ô soạn trùng phủ định JS. */ '!sua', '!link',
    /* Đợt 89: lớp `.bn-dau.tuan`, `.co-dau .lui`, `.ds-d .d` của phiếu Bàn giao trùng phủ định JS. */ '!tuan', '!lui', '!d',
    /* Vi phạm bộ B: biến `tl` (trả lại) của dòng vi phạm trùng phủ định JS. */ '!tl',
    /* N428: lớp `.tbc-cau b.sos` (chữ SOS đỏ ở tin và chuông) trùng phủ định JS. */ '!sos',
    /* N223: lớp thẻ nội dung (.nd.bo · .nd-m.lop) + biến `tron` trùng phủ định JS. */ '!bo', '!lop', '!tron',
    /* N234 PR-C: lớp panel theo dõi BC (.tien .lon · .l1 .gvcn · .thieu-ds .phan / .em) trùng phủ định JS. */ '!lon', '!gvcn', '!phan', '!em',
    /* N349: lớp `.vang` (số vàng), `.nv-dong .l` / `.nv-dong.tay` (khung Nhắc việc) trùng phủ định JS. */ '!vang', '!l', '!tay', '!vua',
    /* N382: lớp `.pc-d .ten` / `.cuoi` (hộp Lưu phân công) trùng phủ định JS. */ '!ten', '!cuoi',
    /* N360: lớp `.cx .e` (mặt cảm xúc bình luận) trùng phủ định JS. */ '!e'],   // LICH-THI-UI: .ngay (.lt-ls .ngay) trùng phủ định JS
  theme: {
    /*
     * NHẸ HƠN (chủ SP 22/11, thay NEN-TYPO-MAU): THANG CHỮ 12 · 13 · 14 · 16 · 20 · 26 — đặt `fontSize` (không extend) để lớp ngoài thang không sinh được.
     * 13 dùng `text-[13px]`. Line-height Việt: một dòng có cắt ≥ 1,5; nhiều dòng ≥ 1,45; tiêu đề ≥ 1,3. Phép kiểm `prNenTypoMau` K-CHU-1/2.
     */
    fontSize: {
      xs: ['12px', '1.4'],    // tối thiểu: badge, dòng phụ ô điểm, chú thích
      sm: ['14px', '1.45'],   // lưới dày, giá trị trong panel
      base: ['14px', '1.5'],  // chữ thường, ô bảng, nút
      lg: ['16px', '1.35'],   // tiêu đề khối / panel
      xl: ['20px', '1.3'],    // tiêu đề trang
      '2xl': ['26px', '1.1'], // số lớn
    },
    extend: {
      /* NEN-V8: bóng nổi (menu, panel, hộp, toast) theo mockup v8 — một biến `--bong-noi` (index.css) cho tối và sáng. */
      boxShadow: { lg: 'var(--bong-noi)', xl: 'var(--bong-noi)', '2xl': 'var(--bong-noi)' },
      colors: {
        // NEN-TYPO-MAU: kết quả điểm — chỉ tô chính con số / ký hiệu ✓ ✗ (`text-kq-vuot`), không nền.
        'kq-vuot': v('kq-vuot'), 'kq-bang': v('kq-bang'), 'kq-duoi': v('kq-duoi'), 'kq-thieu10': v('kq-thieu10'),
        ok: nghia('ok'), bad: nghia('bad'), late: nghia('late'), soon: nghia('soon'),
        doing: nghia('doing'), done: nghia('done'), muted: nghia('muted'),
        dat: nghia('dat'),
        // SOS: viền (`border-sos1`) + chữ (`text-sos1-chu`); nền SOS 2 / 3 là `--sos2-nen` / `--sos3-nen` (`lopSos`); nền hàng đã thi `bg-da-thi`.
        sos1: { DEFAULT: v('sos1'), chu: v('sos1-chu') }, sos2: { DEFAULT: v('sos2'), chu: v('sos2-chu') }, sos3: { DEFAULT: v('sos3'), chu: v('sos3-chu') },
        'da-thi': v('da-thi-bg'),
        dim: v('text-dim'), faint: v('text-faint'),
        // Ghi đè (PR-SANG, Q5): MỌI cấp màu Tailwind còn dùng trong web/src đi qua biến của index.css → đổi theo chế độ sáng/tối,
        // không sửa từng component. Tên (`slate-100`, `white`…) là tên CŨ; giá trị theo chế độ. Phép kiểm `prSang` S6 báo cấp dùng mà chưa ánh xạ.
        rose: { 200: v('bad'), 300: v('bad'), 400: v('bad') },
        amber: { 100: v('soon'), 200: v('soon'), 300: v('soon'), 400: v('soon'), 500: v('soon') },
        sky: { 200: v('doing'), 300: v('doing'), 400: v('doing'), 500: v('doing') },
        emerald: { 200: v('ok'), 300: v('ok') },
        // slate-100/200/300 = chữ chính/phụ (tối sáng · sáng đậm) · 400/500 = chữ phụ · 600/700 = CHỈ dấu trang trí (—, /, →)
        slate: { 100: v('chu-1'), 200: v('chu-2'), 300: v('chu-3'), 400: v('text-dim'), 500: v('text-faint'), 600: v('chu-mo'), 700: v('chu-mo-2') },
        white: v('phu'), // lớp phủ rê chuột (`bg-white/5`, `hover:text-white`): trắng ở tối, mực ở sáng
      },
      fontFamily: {
        sans: ['var(--font-sans)'], // 'Be Vietnam Pro' tự phục vụ + dự phòng: khai ở index.css
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      // D4 bổ sung (chủ SP 27/10: web phải dịu như mockup): mockup V5 không dùng 800 — `font-extrabold` cũ hiện ra 700.
      fontWeight: { extrabold: '700' },
      /* v60: `rounded` 4 · `rounded-md`, `rounded-lg` 8 · `rounded-khung`, `rounded-xl` 12; trong panel giữ cỡ cũ (biến ở index.css). */
      borderRadius: { sm: 'var(--bo-2)', md: 'var(--bo-6)', khung: 'var(--bo-10)', xl: '0.75rem', '2xl': '1rem' },
    },
  },
  plugins: [],
};
