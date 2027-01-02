// N589 (chủ SP 31/12) — BỘ QUY ƯỚC CHUNG: 11 thứ, mỗi thứ một kiểu cho cả web (`DESIGN.md` "Quy ước chung (N589)", mẫu `thiet-ke/v80/quy-uoc.html`).
// Thêm N584 (chủ SP 31/12): một chữ "meeting", không còn "họp" / "gặp" (nghĩa buổi gặp mặt).
// Quét chuỗi, JSX và lớp CSS trong web/src, shared, server/src (không quét chú thích, phép kiểm, seed, trang mẫu `dev`); chỗ cố ý khác nằm ở NGOAI_LE kèm lý do.
//   node scripts/kiem-quy-uoc.mjs              báo số chỗ còn lại, thoát 0
//   … --chi-tiet [--phan 78b] [--thu o-trong]  từng chỗ `tệp:dòng · hàm · chữ`      … --md  bảng cho truy-vet.md
//   … --chat [--phan 78a,78b]                   còn chỗ nào thì thoát 1 (check chặn phần đã xong; xong 78c, 78d thì bỏ `--phan`)
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const K = ts.SyntaxKind;
/** Thứ → [tên, dùng cái gì]. `so`: thuộc nhóm số và thời gian (78b làm ở mọi nơi). */
const THU = {
  'dang-chon': ['Mục đang chọn', 'viền 1 px bốn cạnh: `BoLocDoan`, `.doan`, `CHON`; `NutChon` chọn MỘT truyền `dau={null}`'],
  'xem-them': ['Mở thêm dòng', '`NutXemThem` / `XemThem` (sang trang khác: "Xem tất cả ›")'],
  'so-tieu-de': ['Số cạnh tiêu đề', '`DauMuc so`, `BadgeMo`, `.so-dem` (viên tròn nhỏ, mỗi số một viên); quá hạn: `BadgeTabSo`'],
  'bac': ['Bậc vi phạm', '`BacVp` (dự kiến: `BadgeDuKien`; đang xử lý: `ChipCham`)'],
  'sos': ['SOS của một HV, số HV theo mức', '`NhanS` / `ChipSos` + `KnSos`; số HV: `DemMuc`'],
  'case-mo': ['Case chưa chốt', '`CaseMo` / `CHU_CASE_MO`; PA: `CHU_PA_CHAY`'],
  'viec': ['Việc chưa xong', '`CHU_VIEC`: Chưa xong · Quá hạn · Làm muộn'],
  'ngay-thang': ['Ngày và tháng', '`ngay` / `ngayNgan` · `tuanLich` · `nhanThang`', true],
  'phan-tram': ['Phần trăm', '`chuPhanTram` ("67 %"); cạnh tỉ số: `SoTiLe` ("57 % · 4/7")', true],
  'ti-so': ['Tỉ số', '`tiSo` ("4/7"); cạnh phần trăm: `SoTiLe`', true],
  'o-trong': ['Ô chưa có số', '`O_TRONG` / `<OTrong />`', true],
  'meeting': ['Một chữ "meeting"', '"meeting", ghi ai với ai ("Xếp lịch meeting với PH")', true],
};
/** `thu|tệp[|hàm, hoặc chuỗi bắt đầu bằng]` → lý do. Không ghi số dòng: tệp đổi vẫn đúng. */
const VIEC = 'nghĩa người theo dõi việc, không phải Case';
const MOC = 'điểm so với kỳ vọng / Target / ngưỡng, không phải tỉ số';
const NGOAI_LE = {
  'o-trong|shared/domain/display.ts|ngayTep': 'ngày ghi vào tệp Excel (`ngayTep`)',
  'o-trong|shared/xlsxDep.ts': 'tệp Excel: căn giữa ô trống',
  'o-trong|server/src/classes/intake.ts': 'đọc dữ liệu người dùng dán vào, nhận mọi kiểu gạch',
  'o-trong|shared/domain/nhapHocVien.ts': 'đọc dữ liệu người dùng dán vào, nhận mọi kiểu gạch',
  'o-trong|shared/domain/phanTich.ts|bangXuatTongHop': 'tệp Excel',
  'o-trong|web/src/modules/phanTich/xuatV2.ts': 'tệp Excel',
  'o-trong|web/src/modules/phanTich/xuatMock.ts': 'tệp Excel',
  'o-trong|web/src/modules/phanTich/BaoCao.tsx|xuatExcel': 'tệp Excel',
  'o-trong|web/src/modules/phanTich/PhanTichGiaoVien.tsx|xuatExcel': 'tệp Excel',
  'o-trong|server/src/ops/kiemDuLieuMt.ts': 'bảng in ở dòng lệnh, không lên web',
  'o-trong|web/src/modules/phanTich/BangVanHanh.tsx|xuatExcel': 'tệp Excel',
  'o-trong|web/src/modules/phanTich/KetQuaThi.tsx|xuatExcel': 'tệp Excel',
  'o-trong|web/src/modules/phanTich/YThucPhoiHop.tsx|xuatExcel': 'tệp Excel (cột ± kỳ trước)',
  'o-trong|shared/domain/keHoachOv15c.ts|tuanNam': 'tệp Excel; màn dùng `tuanNamChu`',
  'o-trong|server/src/worklist/viecHen.ts|baoCapNhatHen': 'đọc tin đã lưu trước N589',
  'o-trong|shared/domain/danBang.ts': 'đọc dữ liệu người dùng dán vào, nhận mọi kiểu gạch',
  'o-trong|web/src/modules/phanTich/TongHopTestSos.tsx|kn[0].goiY': 'cắt câu ở dấu gạch câu, không phải ô trống',
  'phan-tram|shared/domain/xuatMt.ts|bangThuong': 'tên cột tệp Excel',
  'phan-tram|web/src/ui/HopCatAnh.tsx|HopCatAnh': 'tên đọc của thanh kéo thu phóng ảnh',
  'phan-tram|server/src/ops/thuNhacViec.ts': 'kiểu dáng thư điện tử',
  'phan-tram|server/src/migrate.ts': 'nhật ký của lần chuyển dữ liệu đã chạy',
  'phan-tram|server/src/yThuc/phoiHop.ts|monBoKhoiBaoPh': 'mẫu tìm trong cơ sở dữ liệu',
  'ngay-thang|server/src/ops/suaLichMt.ts': 'so với ngày sinh "dd/mm" ở đuôi tên trong tệp',
  'ngay-thang|shared/domain/khoangThoiGian.ts|ngayThang': 'khoảng "28/09 – 11/10/26": năm ở mốc cuối, thêm ở mốc đầu khi khác năm',
  'dang-chon|web/src/modules/yThuc/NhomYThucLop.tsx': 'vạch dưới của hàng đang mở, không phải mục trong bộ chọn',
  'dang-chon|web/src/modules/students/SuaCaLopPanel.tsx': '"Chọn tất cả" là ô đánh dấu nhiều, giữ ✓',
  'dang-chon|web/src/modules/platform/SuaVaiChiNhanh.tsx': 'mục của nhóm chọn nhiều, giữ ✓',
  'ti-so|web/src/ui/SoLieu.tsx|DongDiem': MOC,
  'ti-so|web/src/ui/SoLieu.tsx|<span className="text-dim"> / {chuDiem(d.soVoi.v': MOC,
  'ti-so|web/src/ui/SoLieu.tsx|<span className="text-dim"> / {fmtBand(r.diemCase': MOC,
  'ti-so|web/src/modules/yThuc/BangPhoiHop.tsx|DiemMotDong': MOC,
  'ti-so|web/src/modules/classes/PhanTichLopTab.tsx|<>{ft ? <NutDiemMt': MOC,
  'ti-so|web/src/modules/classes/LuoiTienDo.tsx|HopBai': 'ô nhập thang điểm sau dấu "/"',
  'ti-so|web/src/modules/yThuc/CaseSosControls.tsx|diemCase': MOC,
  'ti-so|web/src/modules/yThuc/KhaiBacLoPanel.tsx|bacChonChung': 'hai tên bậc của hai lộ trình, không phải tỉ số',
  'case-mo|web/src/modules/congViec/HoTroHocVienTab.tsx': VIEC,
  'case-mo|web/src/modules/congViec/KhoiGiaoViec.tsx': VIEC,
  'case-mo|web/src/modules/congViec/PanelBaoPhTvv.tsx': VIEC,
  'case-mo|web/src/modules/congViec/TabTheoDoi.tsx': VIEC,
  'case-mo|web/src/modules/platform/HopChuong.tsx': VIEC,
  'xem-them|web/src/modules/platform/NhacViec.tsx': 'tin góc màn theo khung v82 ①: "+n tin nữa" mở hộp chuông',
  'case-mo|shared/huongDan/tvv.ts': VIEC,
  'case-mo|web/src/modules/yThuc/KhoiTuyen.tsx': 'tên đọc của bước trong Tuyến, không phải Case',
  'case-mo|shared/domain/trangThai.ts': 'nhãn chung cho việc, phối hợp; Case dùng `CHU_CASE_MO`',
  'viec|server/src/ops/kiemOLop.ts': 'bảng in ở dòng lệnh, không lên web',
  'meeting|web/src/modules/yThuc/XacNhanXuLyPanel.tsx|Ví dụ: Gặp phụ huynh': 'chữ mẫu cho câu người dùng tự gõ, "gặp" là động từ',
};
const BO_QUA = /[\\/](tests|node_modules|dist|migrate|seed|dev)[\\/]|\.tests?\.|[\\/]i18n[\\/]|\.d\.ts$/;   // i18n: khoá bản Anh đi theo chuỗi `t()`, đổi cùng lúc với chỗ gọi
const LA_CSS = /calc\(|gradient|translate|minmax|px\b|rem\b|var\(--|color-mix|\[[^\]]*%|SELECT|LIKE|WHERE/;
/** N584: chữ cũ của buổi meeting. "Họp đơn vị", "kỳ họp", "họp tuần" là họp quản lý; "gặp khó khăn / lỗi" không phải buổi gặp mặt. */
const CHU_CU_MEETING = /(?<!\p{L})(?:(?<![Kk]ỳ )(?:[Hh]ọp|HỌP)(?! đơn vị| tuần)|buổi gặp|[Gg]ặp (?:HV|PH|phụ huynh|học viên|GVCN|CX|GĐCN)|[Gg]ặp $)(?!\p{L})|Trao đổi với PH · Meeting CX\/GĐCN(?! với HV)|Meeting CX\/GĐCN \(sau Mock\)/u;
const CO_KIEU = /^(style|className|cl|d|points|transform|sizes|width|height|left|right|top|bottom|flex|flexBasis|minWidth|maxWidth|backgroundSize|rong)$/;

const phanCua = (f, thu) => (!f.startsWith('web/src/modules/') || THU[thu][2] ? (f.startsWith('web/src/ui/') || f === 'web/src/index.css' ? '78a' : '78b') : /^web\/src\/modules\/(students|classes)\//.test(f) ? '78c' : '78d');

function duyet(d, ra = []) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (e.name !== 'node_modules' && e.name !== 'dist') duyet(p, ra); }
    else if (/\.tsx?$/.test(e.name) && !BO_QUA.test(p)) ra.push(p);
  }
  return ra;
}
const LA_CHUOI = new Set([K.StringLiteral, K.NoSubstitutionTemplateLiteral]);
const LA_MANH = new Set([K.TemplateHead, K.TemplateMiddle, K.TemplateTail]);

/** Mọi chỗ trái quy ước trong một tệp: `{ thu, dong, ham, chu }`. */
export function soiTep(nguon, ten = 'x.tsx') {
  const sf = ts.createSourceFile(ten, nguon, ts.ScriptTarget.Latest, true, ten.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const ra = [], trongUi = ten.includes('web/src/ui/'), laWeb = !ten.includes('server/') && !ten.includes('shared/');
  const hamCua = (n) => { for (let x = n; x; x = x.parent) if ((ts.isFunctionDeclaration(x) || ts.isVariableDeclaration(x) || ts.isMethodDeclaration(x)) && x.name && ts.isIdentifier(x.name) && (ts.isFunctionDeclaration(x) || x.parent?.parent?.parent === sf || /^[A-Z]/.test(x.name.text))) return x.name.text; return ''; };
  const them = (thu, n, chu) => ra.push({ thu, dong: sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1, ham: hamCua(n), chu: chu.replace(/\s+/g, ' ').trim().slice(0, 70) });
  /** Chuỗi nằm trong style / className / thuộc tính kích cỡ, hay cả mẫu là CSS, SQL. */
  const laCss = (n) => {
    for (let x = n; x && !ts.isStatement(x) && !ts.isArrowFunction(x); x = x.parent) {
      if (ts.isTemplateExpression(x) && LA_CSS.test(x.getText(sf))) return true;
      if ((ts.isJsxAttribute(x) || ts.isPropertyAssignment(x)) && CO_KIEU.test(x.name.getText(sf).replace(/['"]/g, '')) || (ts.isPropertyAssignment(x) && /^['"]--/.test(x.name.getText(sf)))) return true;
    }
    return LA_CSS.test(n.getText(sf));
  };
  const manhCha = (n) => (n.kind === K.TemplateHead ? n.parent : n.parent.parent).getText(sf);
  const manhSau = (n) => { const m = n.kind === K.TemplateHead ? n.parent : n.parent.parent, i = n.kind === K.TemplateHead ? 0 : m.templateSpans.findIndex((x) => x.literal === n) + 1; return m.templateSpans[i]?.literal.text ?? ''; };
  /** Thẻ JSX gần nhất bọc chỗ này. */
  const the = (n) => { for (let x = n.parent; x; x = x.parent) { if (ts.isJsxElement(x)) return x.openingElement.tagName.getText(sf); if (ts.isJsxSelfClosingElement(x)) return x.tagName.getText(sf); if (ts.isArrowFunction(x) && ts.isBlock(x.body)) return ''; } return ''; };
  (function v(n) {
    const laJsx = n.kind === K.JsxText, chuoi = LA_CHUOI.has(n.kind), manh = LA_MANH.has(n.kind);
    if (laJsx || chuoi || manh) {
      const tho = laJsx ? n.getFullText(sf) : n.text, chu = tho.normalize('NFC'), gon = chu.trim();
      const boQua = ts.isImportDeclaration(n.parent) || ts.isLiteralTypeNode(n.parent);
      if (!boQua && gon) {
        /* Chú thích trong câu SQL bỏ qua; `tuKhac` là từ khoá tìm trợ giúp, giữ chữ người dùng hay gõ. */
        const tuKhac = ts.isArrayLiteralExpression(n.parent) && ts.isPropertyAssignment(n.parent.parent) && n.parent.parent.name.getText(sf) === 'tuKhac';
        if (!tuKhac && CHU_CU_MEETING.test(chu.replace(/--.*|\/\*[\s\S]*?\*\//g, ''))) them('meeting', n, chu);
        /* "—" đứng một mình. `${a} — ${b}`, join(' — ') là dấu câu. */
        if ((chuoi && chu === '—') || (laJsx && gon === '—' && !n.parent.children.some((x) => x !== n && !(x.kind === K.JsxText && !x.getFullText(sf).trim()))) || (!manh && /^— ·|· —$/.test(gon))) them('o-trong', n, chuoi ? n.parent.getText(sf) : n.parent.getText(sf));
        /* phần trăm viết liền: `${x}%`, `{x}%`, '{pt}%', 'Từ 70%'; hoặc cách bằng khoảng trắng thường (gãy dòng được): `${x} %`, `{x} %` */
        if ((manh && n.kind !== K.TemplateHead && /^ ?%/.test(chu) && !/^`%/.test(manhCha(n))) || (laJsx && /^ ?%/.test(chu) && n.parent.children?.indexOf(n) > 0) || (/\{\w+\}%|\d%/.test(chu) && /[\p{L}{]/u.test(chu)) || (chuoi && gon === '%' && ts.isBinaryExpression(n.parent) && n.parent.operatorToken.kind === K.PlusToken)) {
          if (!laCss(n)) them('phan-tram', n, manh ? manhCha(n) : laJsx ? n.parent.getText(sf) : chu);
        }
        if ((manh && n.kind === K.TemplateMiddle && /^ \/ $/.test(chu)) || (laJsx && /^\s*\/\s+$|^\s+\/\s*$/.test(chu)) || /\{\w+\} \/ \{\w+\}/.test(chu)) { if (!laCss(n)) them('ti-so', n, laJsx ? n.parent.getText(sf) : manh ? n.parent.parent.getText(sf) : chu); }
        if (/(^|\s)T\{\w+\}|Tháng \{m\} ·/.test(chu) || (manh && /(^|\s)T$/.test(chu) && !/^[:+Z\d]/.test(manhSau(n)) && !/T\$\{[^}]*(gio|Gio|gh|hh)/i.test(n.parent.getText(sf)))) them('ngay-thang', n, manhCha(n));
        if (laWeb && !trongUi) {
          /* "+ n", "Còn n" chỉ tính khi là nút mở dòng; "Còn 3 HV thiếu góp ý", "+2 bước" trong câu thì không. */
          if (/^Xem hết( ›)?$|^Xem thêm \{\w+\}( |$)|^Xem đủ \{|^Còn \{\w+\} (lớp|GV)$/.test(gon) || (/^\+ ?\{\w+\} /.test(gon) && /^(button|Link)$/.test(the(n)))) them('xem-them', n, chu);
          if (/^\p{L}[^{}·]* · \{n\}$/u.test(gon) && /^(p|h[1-6]|li|span|b|div|summary|section)$/.test(the(n)) || /(^|\s)hvl-dai-t\b/.test(chu) || (laJsx && /^\p{L}[^·]* ·\s*$/u.test(chu) && /^h[1-6]$/.test(the(n)))) them('so-tieu-de', n, laJsx || chuoi ? n.parent.parent.getText(sf) : chu);
          if (/(^|\s)cv-nhan-bac\b|cv-nhan border-bad|(^|\s)chip-bac\b/.test(chu)) them('bac', n, chu);
          if (/shadow-\[inset_0_-\dpx_0_var\(--accent\)\]/.test(chu)) them('dang-chon', n, 'gạch dưới');
        }
        /* "Case đang mở" (tên cột, tên mục) đã đúng chữ. */
        if (/^Case đang (theo dõi|làm)|đang theo dõi$/i.test(gon) || gon === 'Đang làm') them('case-mo', n, chuoi ? n.parent.parent.getText(sf) : chu);
        if (/^(Chưa làm|Muộn|Trễ)$|^Trễ \{/.test(gon)) them('viec', n, chu);
      }
    }
    if (ts.isCallExpression(n) && /\.slice$/.test(n.expression.getText(sf)) && /^(ngay|ngayNgan|shortDate|fmtDate|ddmm)\(/.test(n.expression.getText(sf)) && n.arguments.map((a) => a.getText(sf)).join() === '0,5') them('ngay-thang', n, n.getText(sf));
    /* tự cắt "dd/mm" không năm: `${d.slice(8, 10)}/${d.slice(5, 7)}` */
    if ((ts.isTemplateExpression(n) || ts.isBinaryExpression(n)) && /slice\(8, 10\)[^,;]*\/[^,;]*slice\(5, 7\)/.test(n.getText(sf)) && !/slice\((0|2), 4\)/.test(n.getText(sf))) them('ngay-thang', n, n.getText(sf));
    if (laWeb && !trongUi) {
      if (ts.isIdentifier(n) && (n.text === 'CHIP_SOS' || n.text === 'lopSos') && !ts.isImportSpecifier(n.parent) && n.text === 'lopSos') them('sos', n, n.parent.parent?.parent?.parent?.getText(sf) ?? n.text);
      if ((ts.isJsxOpeningElement(n) || ts.isJsxSelfClosingElement(n)) && /^ChipBac(Nho)?$/.test(n.tagName.getText(sf))) them('bac', n, n.getText(sf));
      if ((ts.isJsxOpeningElement(n) || ts.isJsxSelfClosingElement(n)) && n.tagName.getText(sf) === 'NutChon') {
        const tt = (k) => n.attributes.properties.find((a) => ts.isJsxAttribute(a) && a.name.getText(sf) === k);
        const e = tt('chon')?.initializer?.expression;
        const nhieu = !e || /\.(includes|has|some|every)\(/.test(e.getText(sf)) || !(ts.isBinaryExpression(e) || ts.isPrefixUnaryExpression(e) || ts.isIdentifier(e) || ts.isPropertyAccessExpression(e));
        if (!tt('dau') && !nhieu) them('dang-chon', n, `NutChon chon={${e.getText(sf)}}`);
      }
    }
    ts.forEachChild(n, v);
  })(sf);
  return ra;
}

// Tự kiểm: mỗi thứ bắt được kiểu cũ và bỏ qua kiểu đúng.
const THU_NGHIEM = [
  ['meeting', "const a = t('Xếp lịch họp'); const b = `${ai} gặp ${x}`; const c = t('Trao đổi với PH · Meeting CX/GĐCN');", "const a = t('Họp đơn vị'); const b = t('HV gặp khó khăn'); const c = t('Meeting CX/GĐCN với HV (sau Mock)'); const d = { tuKhac: ['họp'] };"],
  ['o-trong', "const a = x ?? '—';", "const a = t('Không lưu được — thử lại'); const b = '–'; const c = '-'; const d = `${x} — ${y}`; const e = ds.join(' — ');"],
  ['phan-tram', 'const a = `${n}%`; const b = t("Từ 70%"); const c = `${n} %`;', 'const a = <i style={{ width: `${n}%` }} />; const b = `${n}\u00a0%`; const c = `LIKE \'${q}%\'`;'],
  ['ti-so', 'const a = <b>{x} / {y}</b>;', 'const a = <b>{x}/{y}</b>; const b = t("Đủ / thiếu");'],
  ['ngay-thang', "const a = ngay(d, h).slice(0, 5); const b = t('dự kiến T{n}'); const c = `${d.slice(8, 10)}/${d.slice(5, 7)}`;", 'const a = ngay(d, h); const b = s.slice(0, 5); const e = `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(2, 4)}`; const c = `${d}T00:00:00Z`;'],
  ['xem-them', "const a = <button>{t('+ {n} người')}</button>;", "const a = t('Xem tất cả ›'); const b = <NutXemThem n={3} />; const c = <i>{t('+{n} bước')}</i>; const d = t('Còn {n} HV thiếu góp ý');"],
  ['so-tieu-de', "const a = <p>{t('Vi phạm · {n}', { n })}</p>;", "const a = <button>{t('Thêm · {n}', { n })}</button>; const b = <DauMuc chu={t('Vi phạm')} so={n} />;"],
  ['bac', 'const a = <span className="cv-nhan cv-nhan-bac" />;', 'const a = <BacVp nhan="RP 1.1" />;'],
  ['sos', 'const a = <span className={`${CHIP_SOS} ${lopSos(2)}`}>SOS 2</span>;', "const a = <NhanS muc={2} />; const b = t('SOS {n} sau MT{mt}');"],
  ['case-mo', "const a = t('Đang theo dõi');", "const a = <CaseMo />; const b = t('Đang chờ');"],
  ['viec', "const a = t('Chưa làm'); const b = t('Trễ {n} ngày');", "const a = CHU_VIEC.quaHan; const b = t('Làm muộn');"],
  ['dang-chon', "const a = <NutChon chon={k === v} />;", "const a = <NutChon chon={k === v} dau={null} />; const b = <NutChon chon={ds.includes(k)} />;"],
];
for (const [thu, sai, dung] of THU_NGHIEM) {
  if (!soiTep(sai).some((x) => x.thu === thu)) { console.error(`kiem-quy-uoc: phép tự kiểm "${thu}" không bắt được kiểu cũ`); process.exit(1); }
  const nham = soiTep(dung).filter((x) => x.thu === thu);
  if (nham.length) { console.error(`kiem-quy-uoc: phép tự kiểm "${thu}" báo nhầm: ${nham[0].chu}`); process.exit(1); }
}

const co = (k) => process.argv.includes(k), gt = (k) => (co(k) ? process.argv[process.argv.indexOf(k) + 1] : null);
const dung = new Set(), con = [];
for (const d of ['web/src', 'shared', 'server/src']) for (const f of duyet(d)) {
  const ten = f.split(path.sep).join('/');
  for (const x of soiTep(fs.readFileSync(f, 'utf8'), ten)) {
    const k = Object.keys(NGOAI_LE).find((n) => { const [thu, tep, chu] = n.split('|'); return thu === x.thu && tep === ten && (!chu || x.ham === chu || x.chu.startsWith(chu)); });
    if (k) dung.add(k); else con.push({ ...x, tep: ten, phan: phanCua(ten, x.thu) });
  }
}
/* Dòng đã sửa xong mà ngoại lệ còn nằm lại thì báo, để danh sách không phình. */
const thua = Object.keys(NGOAI_LE).filter((k) => !dung.has(k));
if (thua.length) console.log(`kiem-quy-uoc: ngoại lệ không còn chỗ nào dùng: ${thua.join(' · ')}`);

const loc = con.filter((x) => (!gt('--phan') || gt('--phan').split(',').includes(x.phan)) && (!gt('--thu') || x.thu === gt('--thu')));
if (co('--md')) for (const [k, [ten, dungGi]] of Object.entries(THU)) {
  const nhom = new Map();   // một dòng một hàm
  for (const x of loc.filter((c) => c.thu === k)) { const n = `${x.phan}|${x.tep}|${x.ham}`; nhom.set(n, [...(nhom.get(n) ?? []), x]); }
  if (!nhom.size) continue;
  console.log(`\n### ${ten}\n\nDùng: ${dungGi}.\n\n| Chỗ | Kiểu nay | Phần |\n|---|---|---|`);
  for (const [, ds] of [...nhom].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const x = ds[0], dau = '`'.repeat(x.chu.includes('`') ? 2 : 1), dong = [...new Set(ds.map((d) => d.dong))];
    console.log(`| \`${x.tep.replace('web/src/modules/', '')}:${dong.join(',')}\`${x.ham ? ` ${x.ham}` : ''} | ${dau} ${x.chu.replace(/\|/g, '\\|')} ${dau} | ${x.phan} |`);
  }
}
else {
  if (co('--chi-tiet')) for (const x of loc) console.log(`${x.phan}  ${x.thu.padEnd(11)} ${x.tep}:${x.dong} · ${x.ham} · ${x.chu}`);
  const PHAN = ['78a', '78b', '78c', '78d'], so = (thu, p) => con.filter((x) => (!thu || x.thu === thu) && (!p || x.phan === p)).length;
  console.log(`\nkiem-quy-uoc (N589): còn ${con.length} chỗ, ${new Set(con.map((x) => x.tep)).size} tệp`);
  console.log(`${''.padEnd(34)}${PHAN.map((p) => p.padStart(6)).join('')}   tổng`);
  for (const [k, [ten]] of Object.entries(THU)) console.log(`${ten.padEnd(34)}${PHAN.map((p) => String(so(k, p)).padStart(6)).join('')}${String(so(k)).padStart(7)}`);
  console.log(`${'Tổng'.padEnd(34)}${PHAN.map((p) => String(so(null, p)).padStart(6)).join('')}${String(con.length).padStart(7)}`);
}
if (co('--chat') && loc.length) { console.error(`kiem-quy-uoc: còn ${loc.length} chỗ trái bộ quy ước chung (N589); xem bằng --chi-tiet`); process.exit(1); }
