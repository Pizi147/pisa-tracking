/**
 * PHÉP KIỂM ĐỢT 60b (N537): bảy lỗi web. Không mở database: đọc nguồn web và từ điển; chỗ nào cũng đã đo bằng trình duyệt (`ban-giao-60b.md`).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { EN } from '../../../shared/i18n/en.ts';
import { dichMau } from '../../../shared/i18n/index.ts';

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../web/src');
const doc = (f: string) => fs.readFileSync(path.join(WEB, f), 'utf8');

export function runPrDot60bTests({ check, assert }: any) {
  console.log('\nĐợt 60b · lỗi web');

  check('D60b-1 · chữ do component vẽ panel giữ (lý do bỏ bước SOS) cũng báo về panel ngoài cùng; vừa mở tuyến thì không hỏi', () => {
    const k = doc('ui/KhungPanel.tsx');
    assert(/<BaoSuaPanel\.Provider value=\{suaNgoai \?\? baoSua\}><BaoChuGo\.Provider value=\{goNgoai \?\? baoGo\}>/.test(k), 'NhapViec không nhận báo đang sửa');
    assert(/const vietSua = !trongKhung && !!nhap\?\.conSua/.test(k) && /const daSua = [^;]*conSuaDu/.test(k) && /const mat = [^;]*vietSua/.test(k), 'panel ngoài cùng không đọc báo của NhapViec');
    const c = doc('modules/yThuc/KhoiChonBuoc.tsx');
    assert(/useNhapTich\(muc, !!id && !daMo\)/.test(c) && /if \(!id\) setDaMo\(false\)/.test(c), 'đã mở tuyến còn hỏi, hoặc Hoàn tác rồi không hỏi lại');
  });

  check('D60b-2 · Mở lại Case, Hoàn tác Chốt Case, Mở lại PA không đi đường "đã làm"', () => {
    const c = doc('modules/cases/CasePanel.tsx');
    assert(/<MoLaiCase data=\{data\} onXong=\{\(\) => \{ setVuaHt\(null\); veMo\(\); \}\} \/>/.test(c) && /onHoanTac=\{\(\) => \{ setVuaHt\(null\); veMo\(\); \}\}/.test(c), 'mở lại / hoàn tác Case còn gọi lamMoi');
    assert(/t\('Đã mở lại PA'\)\); onHoanTac\(\)/.test(c), 'Mở lại PA còn gọi lamMoi');
    assert(/<BaoHoanTacCase\.Provider value=\{caseVeMo\}>/.test(doc('modules/congViec/PanelViec.tsx')), 'panel việc không nhận báo Case về mở');
  });

  check('D60b-3 · cột Bàn giao của dải Sắp chuyển: tên người còn nợ xuống dòng, không cắt', () => {
    assert(/className="sap-chuyen-ai"/.test(doc('modules/classes/DaiChuyenLop.tsx')), 'thiếu lớp sap-chuyen-ai');
    assert(/td:has\(> \.sap-chuyen-ai\) \{ overflow: visible; white-space: normal; \}/.test(doc('index.css')), 'CSS còn cắt tên');
  });

  check('D60b-4 · link tab Tình hình học tập - SOS có hv= đợi đủ dữ liệu rồi cuộn; dòng có mốc', () => {
    const c = doc('modules/yThuc/ClassYThucCard.tsx');
    assert(/\[d, coord\.data, coord\.error, roster\.data, roster\.error\]/.test(c), 'cuộn không đợi lượt SOS và danh sách HV');
    assert(/neo=\{`th-\$\{x\.studentId\}`\}/.test(c) && /data-neo=\{`sos-\$\{r\.id\}`\}/.test(doc('modules/yThuc/BangSosLop.tsx')), 'dòng thiếu mốc cuộn');
  });

  check('D60b-5 · lưới Tiến độ: cột cuối nhận phần dư, cột ô tích giữ đúng 44 px như chỗ đứng yên của cột tên', () => {
    const l = doc('modules/classes/LuoiTienDo.tsx');
    assert(/<col style=\{\{ width: 44 \}\} \/>/.test(l) && /i === phan\.length - 1 \? undefined/.test(l) && /\.btd-g\.co-tich tr > \.ten \{ left: 44px; \}/.test(doc('index.css')), 'cột ô tích và cột tên lệch nhau');
  });

  check('D60b-6 · bản Anh: tên vai và đợt đã xong không còn chữ Việt', () => {
    const sai = ['GVCN', 'TVV', 'GV', 'HV', 'Tổng hợp', 'Toàn hệ thống', '3 chi nhánh của bạn', 'GVCN trao đổi ngắn với HV', 'MT2 đã xong', 'GVCN Hà', 'Chưa có TVV', 'Lead TVV', 'TVV đã nghỉ'].filter((x) => { const e = dichMau('en', x); return e === x || /\b(GVCN|TVV|HV|GV)\b|đã|của bạn/.test(e); });
    assert(!sai.length && EN['MT{n} đã xong'], `chưa dịch: ${sai.join(' | ')}`);
    assert(/ng\.id \|\| !ng\.ten \? ng\.ten : dich\(ng\.ten\)/.test(doc('modules/yThuc/KhoiChonBuoc.tsx')), 'Chọn bước SOS: chữ thay tên người (id 0) chưa dịch');
    /* Nhãn cứng ngoài t(): cột, chip, nhãn ô. KhungThiThat thuộc Đợt 43a-2, sửa ở đó. */
    const con: string[] = [];
    const duyet = (d: string) => { for (const e of fs.readdirSync(path.join(WEB, d), { withFileTypes: true })) {
      const f = `${d}/${e.name}`;
      if (e.isDirectory()) duyet(f);
      else if (f.endsWith('.tsx') && !f.includes('/dev/') && !f.endsWith('hoSo/KhungThiThat.tsx')) for (const m of doc(f).matchAll(/nhan: '(?:GVCN|TVV|GV|HV)'|nhan="(?:GVCN|TVV|GV|HV)"|>(?:GVCN|TVV|GV|HV)<\/|\?\? 'TVV'/g)) con.push(`${f}: ${m[0]}`);
    } };
    duyet('modules');
    assert(!con.length, con.join(' | '));
  });

  check('D60b-7 · mã Tình hình học tập và Phối hợp SOS không ai gọi đã gỡ', () => {
    assert(!/TheTinhHinh|BuocTinhHinh|ThaoTacTh|'tra-loi'/.test(doc('modules/yThuc/TinhHinh.tsx')), 'TinhHinh.tsx còn mã cũ');
    assert(!fs.existsSync(path.join(WEB, 'modules/yThuc/PhoiHopSosSection.tsx')), 'PhoiHopSosSection.tsx còn');
  });
}
