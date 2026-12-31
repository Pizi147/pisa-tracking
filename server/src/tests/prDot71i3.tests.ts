/**
 * PHÉP KIỂM ĐỢT 71i3 (`docs/superpowers/specs/2026-12-30-dot-71-sua-loi-ra/ke-hoach.md`, nhóm 18): bản tiếng Anh.
 * K9-L12 (câu máy viết còn tiếng Việt, một vai hai tên) · K5-L15 (bàn giao môn) · K7-L24 ("PA" thành "action") · K9-L16 (câu báo ô vi phạm trống).
 */
import fs from 'node:fs';
import path from 'node:path';

export async function runPrDot71i3Tests(t: { check: (ten: string, fn: () => void) => void; assert: (ok: unknown, chu: string) => void }) {
  const { check, assert } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const i18n: any = await import('../../../shared/i18n/index.ts');
  const { BANG_EN }: any = await import('../../../shared/i18n/tuDien.ts');
  const { dongMacDinh }: any = await import('../worklist/dongMacDinh.ts');
  console.log('\nĐỢT 71i3: bản tiếng Anh');

  const CO_DAU = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i;
  const conViet = (ds: readonly (string | null)[], dich: (s: string) => string) =>
    ds.filter((s): s is string => !!s).map((s) => dich(s)).filter((e) => CO_DAU.test(e));

  /* Ai giữ việc không nằm trong DB phép kiểm → chủ ngữ "Head" / "TVV" / "GVCN" theo `gvcn`. */
  const viec = (loai: string, row: object, o: object = {}) => dongMacDinh({
    loai, id: 999999, row, tieuDe: 'Xếp lịch MT2 · An', tenEm: 'FT1', sos: { sos: 2, attemptNo: 1 }, soVp: 3, bac: 'Report 1.1',
    giu: 5, giaoTay: false, tenGiu: null, gvcn: 5, tvv: null, cn: null, ...o,
  }) as string;

  check('71i3-1 (K9-L12, K5-L15) · mọi câu máy viết ở Mô tả dịch trọn khi giao diện tiếng Anh', () => {
    const ds = [
      viec('phoi_hop', { kind: 'gvcn_meeting' }),
      viec('phoi_hop', { kind: 'gvcn_meeting' }, { sos: null }),
      viec('phoi_hop', { kind: 'talk_student' }),
      viec('phoi_hop', { kind: 'talk_student' }, { sos: { sos: null, attemptNo: 2 } }),
      viec('phoi_hop', { kind: 'cx_meeting_student' }),
      viec('meeting', { phan: 'xep_lich', xu_ly_id: null }),
      viec('meeting', { phan: 'xep_lich', xu_ly_id: 1 }),
      viec('meeting', { phan: 'ket_qua', xu_ly_id: null }),
      viec('meeting', { phan: 'ket_qua', xu_ly_id: 1 }),
      viec('meeting', { phan: 'ket_qua', xu_ly_id: 1 }, { bac: null, soVp: null }),
      viec('tra_lai', { nguoi_tra: 5, measure_id: null }),
      viec('tra_lai', { nguoi_tra: 5, measure_id: 1 }),
      viec('buoc_tiep', {}), viec('thi_that', {}), viec('chot_lo_trinh', {}), viec('bo_sung_ho_so', {}),
      viec('xep_lich_mt', {}),
      viec('xep_lich_mt', {}, { tieuDe: 'Nhập dự kiến thi · An' }),
      /* Câu cần DB để sinh (`cauNhanTin`, bàn giao): đúng dạng `dongMacDinh.ts` ghép. */
      'BPXL nắm thông tin chuyển lớp của **FT1**: 0 HV.',
      'BPXL nắm thông tin chuyển lớp của **FT1**: từ FT2, FT3 · 3 HV.',
      'BPXL nắm thông tin chuyển lớp của **FT1**: từ FT2 · 1 HV · vào W2 DEC.',
      'TVV nắm thông tin đổi GV của **FT1**: 2 môn · từ W2 DEC.',
      'BPXL nắm thông tin đổi GV của **FT1**: 1 môn.',
      'GVCN bàn giao HV lớp FT1 cho GVCN lớp FT2.',
      'Head bàn giao HV lớp FT1 cho GVCN lớp mới.',
      'GV Reading bàn giao phần Reading lớp FT1 cho GV lớp FT2.',
      'GV bàn giao phần Listening, Speaking lớp FT1 cho GV lớp mới.',
      'GV bàn giao lớp FT1: Listening cho GV lớp FT2; Speaking cho GV lớp FT3.',
      'Head bàn giao lớp FT1 cho GV mới.',
      'TVV sửa lần xử lý bị trả lại, gửi lại TVV.',
      'GVCN sửa vi phạm bị trả lại, gửi lại CX.',
    ];
    assert(ds.every(Boolean), 'có loại việc không sinh câu');
    const con = conViet(ds, (s) => i18n.dichMau('en', s));
    assert(!con.length, `${con.length}/${ds.length}: ${con.join(' | ')}`);
    /* Giao tay: chủ ngữ là tên người — tên giữ nguyên, phần còn lại vẫn dịch; web phải dịch kiểu này (không bỏ cả câu vì còn tên). */
    const ten = 'Trần Thị Đào';
    for (const loai of ['buoc_tiep', 'bo_sung_ho_so', 'thi_that']) {
      const e = i18n.dichMau('en', viec(loai, {}, { giaoTay: true, tenGiu: ten })) as string;
      assert(e.startsWith(ten) && !CO_DAU.test(e.replace(ten, '')), e);
    }
    assert(!/dichDu\(macDinh\)/.test(fs.readFileSync(path.resolve('web/src/modules/congViec/KhoiGiaoViec.tsx'), 'utf8')), 'ô Mô tả còn bỏ cả câu khi có tên người');
    assert(!/dichDu\(moTa\.cauDau\)/.test(fs.readFileSync(path.resolve('web/src/modules/congViec/KhoiEmBaoPh.tsx'), 'utf8')), 'câu đầu Trao đổi với PH còn bỏ cả câu khi có tên người');
    assert(/\{dich\(g\.mon\)\}/.test(fs.readFileSync(path.resolve('web/src/modules/congViec/PanelNhanTin.tsx'), 'utf8')), 'bảng GV lớp mới còn in thẳng nhãn "GVCN"');
  });

  check('71i3-2 (K9-L12) · mô tả vi phạm nhiều dòng: từng dòng máy viết đều dịch, chữ GV gõ giữ nguyên', () => {
    const vp = [{ ngay: '2026-12-01' }, { ngay: '2026-12-03' }];
    const ds: string[] = [];
    for (const [bac, kind] of [['Report 1.1', 'report_1_1'], ['Report 1.1 (bậc kế)', 'report_1_1'], ['Report 1.1 (Nâng bậc)', 'report_1_1'],
      ['Report 1.1 (Thu hồi)', 'report_1_1'], ['Report 1.1 + M', 'report_1_1_meeting'], ['Không nâng bậc VP', 'other']] as const) {
      ds.push(d.moTaViPham(vp, bac, null, kind, kind === 'other'));
      ds.push(d.moTaViPham(vp.slice(0, 1), bac, null, kind, kind === 'other'));
      ds.push(d.moTaViPham(vp.slice(0, 1), bac));
    }
    ds.push(d.moTaViPham(vp, null, null, null));
    const con = conViet(ds, (s) => i18n.dichMau('en', s));
    assert(!con.length, `${con.length}/${ds.length}: ${con.slice(0, 4).join(' | ')}`);
    const goChu = i18n.dichMau('en', d.moTaViPham(vp, 'Report 1.1', 'Phụ huynh đã biết', 'report_1_1')) as string;
    const dong = goChu.split('\n');
    assert(dong.filter((x) => CO_DAU.test(x)).length === 1 && dong.some((x) => /^- \*\*[A-Za-z' ]+:\*\* Phụ huynh đã biết$/.test(x)), goChu);
  });

  check('71i3-3 (K9-L12, K5-L15) · tên bước và dòng phụ của Tuyến dịch hết', () => {
    const ds = [
      d.tenBuocTuyen(d.BUOC_CL.gvcn, 'GVCN', true), d.tenBuocTuyen(d.BUOC_CL.mon('R'), 'GVBM', true), d.tenBuocTuyen(d.BUOC_CL.mon('L + S'), 'GVBM', true),
      `${d.tenBuocTuyen(d.BUOC_CL.mon('R'), 'GVBM', true)} · W1 DEC`, d.tenBuocTuyen('Bàn giao'), d.tenBuocTuyen('Lưu phân công'), d.tenBuocTuyen('Quyết định chuyển lớp', 'TVV'),
      d.tenBuocTuyen('Bàn giao môn', 'GVBM', true), 'GVCN bàn giao chung', 'GV ghi 2 vi phạm', 'Vào lớp mới', 'Đã chuyển lớp ngay hôm nay', 'sau khi xử lý', 'đề xuất Không nâng bậc VP', 'Đã báo PH', 'Không nâng bậc VP',
    ];
    const con = conViet(ds, (s) => i18n.dichMau('en', s));
    assert(!con.length, `${con.length}/${ds.length}: ${con.join(' | ')}`);
  });

  check('71i3-4 (K9-L12, K7-L24) · mỗi vai một tên tiếng Anh; "PA" là "action" ở mọi câu tiếng Anh', () => {
    const chu = (Object.entries(BANG_EN) as [string, unknown][]).map(([k, e]) => {
      if (typeof e === 'string') return e;
      try { return String((e as (b: unknown) => string)(new Proxy({}, { get: () => 2 }))); } catch { return k; }
    });
    for (const [ten, re] of [['GVCN: Core teacher', /\bhomeroom/i], ['TVV: Consultant', /\bcounsell?or/i], ['PA → action', /\bPAs?\b/], ['không còn viết tắt vai tiếng Việt', /(^|[^A-Za-zÀ-ỹ])(GVCN|GVBM|TVV|GĐCN|BPXL)($|[^A-Za-zÀ-ỹ])/]] as const) {
      const con = chu.filter((s) => re.test(s));
      assert(!con.length, `${ten}: còn ${con.length} câu, vd ${con.slice(0, 3).join(' | ')}`);
    }
    const sai = chu.filter((s) => /\b(actions? actions?|a action|an? actions)\b/i.test(s));
    assert(!sai.length, `đổi PA hỏng câu: ${sai.slice(0, 5).join(' | ')}`);
  });

  check('71i3-5 (K9-L16) · ô tên vi phạm trống: câu báo là lời nhắc nhập, không trùng tên nút', () => {
    const loi = d.kiemTenViPham('') as string;
    assert(i18n.dichMau('en', loi) === 'Enter the incident', `${loi} → ${i18n.dichMau('en', loi)}`);
    const panel = fs.readFileSync(path.resolve('web/src/modules/congViec/PanelTraLai.tsx'), 'utf8');
    assert(!/t\('Ghi vi phạm'\)/.test(panel), 'PanelTraLai còn dùng tên nút làm câu báo');
  });
}
