/**
 * Đợt 23 phần máy chủ (N397): loại tin, người làm, khoá gộp ghi lúc gửi · chuông đếm theo dòng sau khi gộp · báo HV về TVV mới, HV không chuyển tới nữa.
 * Ca ghi dữ liệu chạy trong giao dịch rồi cuộn lại (`thu`).
 */
import fs from 'node:fs';
import path from 'node:path';
import { xepTin } from '../../../shared/domain/tinChuong.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrDot23aTests(t: any) {
  const { check, assert, conn, P, TODAY, addDays, classId } = t;
  if (!conn) return;
  console.log('\nĐợt 23 · loại tin, người làm, khoá gộp · đếm theo dòng · hai tin mới');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho, chayTrongRequest, datNguoiLam } = await import('../platform/nguCanhRequest.ts');
  const { notify, notifyLo } = await import('../platform/audit.ts') as any;
  const mg: any = await import('../worklist/mgmttasks.ts');
  const gv: any = await import('../worklist/giaoViec.ts');
  const tx: any = await import('../worklist/tuXong.ts');
  const bl: any = await import('../worklist/binhLuan.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const intake: any = await import('../classes/intake.ts');
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const tat = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const sua = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  /** Chạy như một request ghi của `p` (có người làm). */
  const bam = <T>(p: any, fn: () => T): T => { xoaNho(); try { return chayTrongRequest('POST', () => { datNguoiLam(p.userId); return fn(); }) as T; } finally { xoaNho(); } };
  const COT = 'user_id AS u, title, dedup_key AS k, boi, loai, cua_ban, gop, hv, read_at';
  const tinCua = (u: number, dau: string) => tat(`SELECT id, ${COT} FROM notifications WHERE user_id = ? AND dedup_key GLOB ? ORDER BY id`, u, `${dau}*`);
  const J = JSON.stringify;
  const HAN = addDays(TODAY, 5), QL = P.mbManager, A = P.coreTeacher, B = P.subjectTeacher;
  let so = 0;
  const emMoi = (ten = `D23 HV ${++so}`) => {
    intake.commitIntake(P.admin, { classId: classId('MB FT 101'), rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `d23-${ten}` } as any);
    xoaNho();
    return mot('SELECT id FROM students WHERE full_name = ?', ten).id as number;
  };
  const TVV = () => tat(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN branches b ON b.id = ur.branch_id
      WHERE r.key = 'consultant' AND ur.status = 'active' AND b.code = 'MB' ORDER BY ur.user_id`).map((r) => r.id as number);

  // ================================================================ Việc 1 · loại tin
  /* [khoá, kind, chữ, nhóm, dấu thêm, loại, của bạn, gộp] */
  type Ca = [string, string, string, 'viec' | 'biet' | null, object, string, 0 | 1, string | null];
  const G = 'giao_viec', TAY = { tay: true }, CB = { cuaBan: true }, O = {};
  const BANG: Ca[] = [
    ['gv:bao_ph:1:giao:9', G, 'Đổi người phụ trách · X', 'viec', TAY, 'giao', 1, null],
    ['gv:bao_ph:1:giao:9', G, 'Đổi người phụ trách · X', 'biet', TAY, 'doi_nguoi', 0, 'doi_nguoi'],
    ['gv:bao_ph:1:giao:9:3', G, 'Việc về lại bạn · X', 'viec', O, 'viec_moi', 1, null],
    ['gv:van_hanh:1:giao:1', G, 'Việc mới · X', 'viec', O, 'viec_moi', 1, null],
    ['ghi-de:1:2', G, 'Việc được giao cho bạn: X', 'viec', TAY, 'giao', 1, null],
    ['ghi-de:1:2', G, 'Việc chuyển sang B: X', 'biet', O, 'doi_nguoi', 0, 'doi_nguoi'],
    ['gv:sos:1:pt:2:3', G, 'A giao bạn phụ trách · X', 'viec', TAY, 'giao', 1, null],
    ['doi-cham:1|reading|2026-12-21', G, 'A chuyển 3 bài cho bạn chấm', 'viec', TAY, 'giao', 1, null],
    ['doi-cham:1|reading|2026-12-21', G, 'A chuyển 3 bài sang B chấm', 'biet', O, 'doi_nguoi', 0, 'doi_nguoi'],
    ['xep-lich-lop:5:moi', 'cap_nhat', 'Bạn được gán xếp lịch lớp', 'viec', TAY, 'giao', 1, null],
    ['xep-lich-lop:5', 'cap_nhat', 'Lớp X: người khác đã nhận', 'biet', O, 'doi_nguoi', 0, 'doi_nguoi'],
    ['nguoi_nghi:1:2026', 'case_giao', 'Bạn nhận việc của A', 'viec', TAY, 'giao', 1, null],
    ...['vh:lap:1', 'hop-moi:1:2', 'bao-ph-moi:1:2', 'bao-ph-moi:1:them:2:3', 'kl-ft:1:2', 'tra-lai:1:nhan:2', 'doi-cn:1:2', 'cl-bg:1:2', 'cl-nt:1:2', 'doi-gv:1'].map((k): Ca => [k, G, 'Việc mới · X', 'viec', O, 'viec_moi', 1, null]),
    ...['case_giao:1', 'case_nhan:1:2', 'pa_moi:1'].map((k): Ca => [k, 'case_giao', 'Phụ trách Case X', 'viec', O, 'viec_moi', 1, null]),
    ['phan_cong_moi:1:sau-han', 'phan_cong_moi', 'Bạn nhận lớp', 'viec', O, 'viec_moi', 1, null],
    ...['signal:1', 'sos-case:1', 'case_review:1:2'].map((k): Ca => [k, 'sos', 'Xác nhận Case X', 'viec', O, 'viec_moi', 1, null]),
    ['chot-ho:1', G, 'Bạn sẽ chốt: X', 'viec', O, 'den_luot', 1, null],
    ['gv:meeting:1:ket_qua:2', G, 'Đến lượt bạn · Kết quả họp · X', 'biet', O, 'den_luot', 1, null],
    ['gv:van_hanh:1:xong:2026-12-24T01:00:00.000Z', G, 'Mọi việc con đã xong · X', 'biet', O, 'con_xong', 1, null],
    ['de-nghi-han:1', G, 'Đề nghị hạn mới · X', 'viec', O, 'xin_han', 1, null],
    ['gv:bao_ph:1:khan:2', G, 'Khẩn cấp · X', 'viec', O, 'khan', 1, null],
    ['khan-dong:score:1|mock|p2:3', G, 'Khẩn cấp · X', 'viec', O, 'khan', 1, null],
    ['bl:nhac:1:2', G, 'A nhắc bạn', 'viec', O, 'nhac_ten', 1, null],
    ['bl:cx:1', G, '♥ A', 'biet', O, 'cam_xuc', 0, null],
    ['bl:case:7:9', G, 'A bình luận · X', 'biet', O, 'binh_luan', 0, 'bl:case:7'],
    ['bl:case:7:9', G, 'A trả lời bình luận · X', 'biet', CB, 'binh_luan', 1, 'bl:case:7'],
    ['gv:bao_ph:7:binh_luan:9', G, 'A trả lời bình luận · X', 'biet', CB, 'binh_luan', 1, 'bl:bao_ph:7'],
    ['duyet_ket_qua:1', 'duyet_ket_qua', 'Yêu cầu X · đã duyệt', 'biet', CB, 'yc_kq', 1, null],
    ['duyet_ket_qua:1', 'duyet_tu_choi', 'Yêu cầu X · từ chối', 'viec', O, 'yc_kq', 1, null],
    ['duyet_ket_qua:1', 'duyet_ket_qua', 'Yêu cầu X · đã duyệt', 'biet', O, 'yc_kq', 0, null],
    ['sua_tra_loi:1:2', 'duyet_ket_qua', 'Head đã sửa câu trả lời', 'biet', CB, 'yc_kq', 1, null],
    ['duyet_huy:1:huy:2', 'duyet_ket_qua', 'Head đã huỷ', 'biet', CB, 'yc_kq', 1, null],
    ['duyet_moi:1', 'duyet_moi', 'Chờ duyệt', 'viec', O, 'cho_duyet', 1, null],
    ['duyet-yt:1', G, 'Việc mới · Duyệt X', 'viec', O, 'cho_duyet', 1, null],
    ['dang_ky:1', 'dang_ky', 'Tài khoản mới', 'viec', O, 'cho_duyet', 1, null],
    ['move:1:2', 'schedule_move', 'Đề nghị dời lịch', 'viec', O, 'cho_duyet', 1, null],
    ['move:1:2', 'schedule_move', 'Đã huỷ lịch', 'biet', O, 'khac', 0, null],
    ...['tinh-hinh-hoi:1', 'tinh-hinh-tra-loi:1', 'tinh-hinh-tu-chot:1'].map((k): Ca => [k, 'tinh_hinh', 'Hỏi tình hình', 'biet', O, 'tinh_hinh', 1, null]),
    ['tra-lai-kq:1', 'tra_lai_vi_pham', 'GV đã sửa · X', 'biet', O, 'da_sua_vp', 1, null],
    ['tra-lai-kq:1', 'tra_lai_vi_pham', 'TVV đã rút yêu cầu · X', 'biet', O, 'khac', 0, null],
    ['tra-lai-kp:1:2', 'tra_lai_vi_pham', 'GV đã hoàn tác xoá · X', 'biet', O, 'da_sua_vp', 1, null],
    ['tra-lai:1', 'tra_lai_vi_pham', 'Vi phạm bị trả lại · X', 'viec', O, 'tra_lai', 1, null],
    ['tra-lai:1:cu:2', G, 'Việc bị trả lại chuyển sang B', 'biet', O, 'doi_nguoi', 0, 'doi_nguoi'],
    ...['lenh_loi', 'phan_cong_loi', 'buoc_tiep_loi', 'hen_quay_lai_loi'].map((k): Ca => [`${k}:1`, k, 'Chưa làm được', 'viec', O, 'loi_may', 1, null]),
    ['tu_duyet_loi:1:2', 'duyet_ket_qua', 'Chưa làm theo được', 'viec', O, 'loi_may', 1, null],
    ['yt-da-duyet:1', 'yt_da_duyet', 'Head đã duyệt', 'viec', O, 'head_duyet', 1, null],
    ['lam_lai_ban_giao:1:2026', 'lam_lai_ban_giao', 'Cần làm lại bàn giao', 'viec', O, 'lam_lai_bg', 1, null],
    ['sos:1:2', 'sos', 'SOS 1 · X', 'viec', O, 'sos', 1, null],
    ['vang-thuong:1:reading:2', 'sos', 'X vắng', 'viec', O, 'sos', 1, null],
    ['yt-bat-buoc:1:2026', 'discipline', 'Cần xử lý · X', 'viec', O, 'xu_ly_vp', 1, null],
    ['yt-yc:1', 'discipline', 'Cần xử lý · X', null, O, 'xu_ly_vp', 1, null],
    ['nxs:1', 'nhan_xet_speaking', 'Nhận xét Speaking', 'viec', { gop: 'nxs:3:2' }, 'nx_speaking', 1, 'nxs:3:2'],
    ['transfer:1', 'transfer_in', 'X chuyển vào lớp', 'viec', O, 'hv_vao', 1, null],
    ['transfer:1', 'transfer_in', 'X chuyển vào lớp', 'biet', O, 'hv_moi_lop', 0, 'hv_moi_lop'],
    ['hv-moi:1:2', 'hv_moi', 'HV mới · X', 'biet', O, 'hv_moi_lop', 0, 'hv_moi_lop'],
    ['sap_nhan:1:2:2026-12-24', 'sap_nhan', 'Đã nhận 2 HV vào lớp X', 'viec', O, 'hv_vao', 1, null],
    ['sap_nhan:1:2:2026-12-24', 'sap_nhan', 'Đã nhận 2 HV vào lớp X', 'biet', O, 'hv_moi_lop', 0, 'hv_moi_lop'],
    ['sap_nhan:1:2:2026-12-24', 'sap_nhan', 'Sắp nhận 2 HV vào lớp X', 'viec', O, 'sap_nhan', 1, null],
    ['cl-luot:1:2', 'cl_luot', 'Chuyển lớp · 5 HV', 'viec', O, 'chuyen_luot', 1, null],
    ['cl-luot:1:2', 'cl_luot', 'Chuyển lớp · 5 HV', 'biet', O, 'chuyen_luot', 0, null],
    ['vang_lop:1:2026-12-21', 'vang_lop', '2 HV vắng', 'biet', O, 'vang_test', 0, null],
    ['gv:bao_ph:1:ket_qua:2', G, 'Có kết quả · Trao đổi với PH · X', 'biet', O, 'bao_ph', 0, 'bao_ph'],
    ['gv:bao_ph:1:xong:2', G, 'Xong · Trao đổi với PH · X', 'biet', O, 'bao_ph', 0, 'bao_ph'],
    ['bao-ph-vp:1', 'discipline_de_biet', 'TVV đã báo PH vi phạm', 'biet', O, 'bao_ph', 0, 'bao_ph'],
    ['tinh-hinh-bao:1', 'tinh_hinh', 'TVV đã báo PH tình hình', 'biet', O, 'bao_ph', 0, 'bao_ph'],
    ['gv:van_hanh:1:xong:2', G, 'Xong · X', 'biet', O, 'xong', 0, 'xong'],
    ['gv:nhan_tin:1:ket_qua:2', G, 'Có kết quả · X', 'biet', O, 'xong', 0, 'xong'],
    ['gv:van_hanh:1:dung:2', G, 'Dừng hẳn · X', 'biet', O, 'dung', 0, 'dung'],
    ['gv:bao_ph:1:bo:2', G, 'Đã bỏ việc · X', 'biet', O, 'dung', 0, 'dung'],
    ['gv:van_hanh:1:huy_cha:2', G, 'Việc chính đã huỷ · X', 'biet', O, 'dung', 0, 'dung'],
    ['xoa-vh:1', G, 'A đã xoá việc', 'biet', O, 'dung', 0, 'dung'],
    ['doi-cn:1:2', G, 'Việc chuyển chi nhánh', 'biet', O, 'doi_nguoi', 0, 'doi_nguoi'],
    ['gv:meeting:1:ket_qua:2', G, 'Có kết quả · Kết quả họp · X', 'biet', O, 'hop_kq', 0, 'hop_kq'],
    ['gv:meeting:1:doi_ket_qua:2', G, 'Đổi kết quả · Kết quả họp · X', 'biet', O, 'hop_kq', 0, 'hop_kq'],
    ['gv:meeting:1:doi_ket_qua:2', G, 'Đổi kết quả · Xếp lịch họp · X', 'biet', O, 'hop_doi', 0, 'hop_doi'],
    ['hop-bo:yt:1', G, 'Huỷ họp · X', 'biet', O, 'hop_huy', 0, 'hop_huy'],
    ['qua-han-vh:1:2026', 'qua_han', 'Quá hạn · X', 'viec', O, 'qua_han_toi', 1, null],
    ['qua-han-vh:1:2026', 'qua_han', 'Quá hạn · X', 'biet', O, 'qua_han', 0, 'qua_han'],
    ['qua-han:bao_ph:1:2', 'qua_han', 'Việc quá hạn', 'biet', O, 'qua_han', 0, 'qua_han'],
    ['qua-han-30:2026:1:2', 'qua_han', '3 việc quá hạn > 30 ngày', 'biet', O, 'qua_han', 0, 'qua_han'],
    ['yt-moi:1', 'discipline_de_biet', 'Nhắc nhở · X', 'biet', O, 'vi_pham', 0, 'vi_pham'],
    ['vp-tvv:[1,2]', 'discipline_de_biet', 'Vi phạm mới · X', 'biet', O, 'vi_pham', 0, 'vi_pham'],
    ...['yt-khong:1:2', 'yt-thu-hoi:1', 'yt-thay-the:1', 'yt-da-duyet:1', 'yt-khoi-phuc:1:2'].map((k): Ca => [k, 'discipline_de_biet', 'X', 'biet', O, 'vp_doi', 0, 'vp_doi']),
    ['ket-thuc-hoc:2026:1:,2,', 'ket_thuc_hoc', 'Kết thúc học · X', 'biet', O, 'nghi_hoc', 0, 'nghi_hoc'],
    ['tuyen-le:tam_dung:1:2:2026', G, 'Tạm dừng · X', 'biet', O, 'tam_dung', 0, 'tam_dung'],
    ['tam-dung-lo:2026:1:,2,', G, 'Tạm dừng · 2 HV', 'biet', O, 'tam_dung', 0, 'tam_dung'],
    ['tuyen-le:quay_lai:1:gv:2:2026', 'hv_moi', 'Quay lại học · X', 'biet', O, 'quay_lai', 0, 'quay_lai'],
    ['case_dong_gv:1:2026', 'case_dong_gv', 'A đã đóng Case', 'biet', O, 'case_dong', 0, 'case_dong'],
    ['case_dong_gv_cu:1', 'case_dong_gv', 'A ghi kết quả cuối', 'biet', O, 'case_dong', 0, 'case_dong'],
    ['hoc_tiep:1:2026', 'hoc_tiep', 'Học tiếp · X', 'biet', O, 'hoc_tiep', 0, 'hoc_tiep'],
    ['ban_giao_xong:1', 'ban_giao_xong', 'Đã có bàn giao · X', 'biet', O, 'co_bg', 0, 'co_bg'],
    ['bc_ph_dot:MB:giua:2026-12-24', 'bc_ph_dot', 'Giữa khoá: 5 lớp thiếu', 'biet', O, 'bc_ph_dot', 0, 'bc_ph_dot:MB:giua:thieu'],
    ['bc_ph_dot:xong:MB:giua', 'bc_ph_dot', 'Giữa khoá: đủ 8 / 8 lớp', 'biet', O, 'bc_ph_dot', 0, 'bc_ph_dot:MB:giua:du'],
    ['bc-ph-han:1:them:2', 'bc_ph_han', 'Hạn sớm hơn', 'biet', O, 'bc_ph_han', 0, null],
    ['gv:bao_ph:1:sua:2:3', G, 'A đã sửa kết quả · X', 'biet', O, 'sua_xong', 0, null],
    ['doi-tvv:1:2:2026', 'doi_tvv', 'HV mới về bạn · X', 'biet', O, 'tvv_moi', 0, 'tvv_moi'],
    ['khong-toi:1:2026', 'sap_nhan', 'Không chuyển tới nữa · X', 'biet', O, 'khong_toi', 0, 'khong_toi'],
    ['la:1', 'la', 'X', 'viec', O, 'khac', 1, null],
    ['la:1', 'la', 'X', 'biet', O, 'khac', 0, null],
    /* Tin cũ, chưa ghi nhóm. */
    ['la:1', 'la', 'X', null, O, 'khac', 0, null],
    ['tudong:cham:1', 'cham_qua_han', 'X', null, O, 'khac', 1, null],
    ['gv:van_hanh:1:giao:2', G, 'Đổi người phụ trách · X', null, O, 'viec_moi', 1, null],
    ['gv:van_hanh:1:giao:2:3', G, 'Việc chuyển sang B · X', null, O, 'doi_nguoi', 0, 'doi_nguoi'],
    ['transfer:1', 'transfer_in', 'X chuyển vào lớp', null, O, 'hv_moi_lop', 0, 'hv_moi_lop'],
    ['move:1:2', 'schedule_move', 'Khôi phục phần thi Reading', null, O, 'khac', 1, null],
    /* Khoá khớp loại để biết mà chỗ gửi nói là việc: không xếp thành để biết. */
    ['gv:van_hanh:1:xong:2', G, 'X', 'viec', O, 'khac', 1, null],
  ];
  check('xepTin: mỗi dòng bảng loại tin ra đúng loại, của bạn, khoá gộp', () => {
    const sai = BANG.flatMap(([dedupKey, kind, title, nhom, them, loai, cua_ban, gop]) => {
      const r = xepTin({ dedupKey, kind, title, nhom, ...them } as any);
      return J([r.loai, r.cua_ban, r.gop]) === J([loai, cua_ban, gop]) ? [] : [`${dedupKey} (${nhom}) → ${J(r)}, đúng ra ${J([loai, cua_ban, gop])}`];
    });
    assert(!sai.length, `${sai.length} / ${BANG.length} sai:\n${sai.join('\n')}`);
  });
  check('quét mã nguồn: mọi chỗ gửi nhóm `viec` là tin của bạn, không gộp (trừ bình luận, nhận xét Speaking)', () => {
    const goc = [path.join(process.cwd(), 'server/src')].find((d) => fs.existsSync(d))!;
    const tep = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === 'tests' || e.name === 'seed' ? [] : tep(path.join(d, e.name))) : e.name.endsWith('.ts') ? [path.join(d, e.name)] : []));
    let dem = 0;
    const sai: string[] = [];
    for (const f of tep(goc)) {
      const s = fs.readFileSync(f, 'utf8');
      for (const m of s.matchAll(/\bnhom: 'viec'/g)) {
        let i = m.index!, sau = 0;
        for (; i > 0; i--) { if (s[i] === '}') sau++; else if (s[i] === '{' && !sau--) break; }
        let j = i, mo = 0;
        for (; j < s.length; j++) { if (s[j] === '{') mo++; else if (s[j] === '}' && !--mo) break; }
        const o = s.slice(i, j + 1);
        if (!o.includes('dedupKey')) continue;
        dem++;
        const kind = o.match(/kind: '(\w+)'/)?.[1] ?? 'giao_viec', khoa = (o.match(/dedupKey: `([^`]*)`/)?.[1] ?? 'la:1').replace(/\$\{[^}]*\}/g, '1');
        const r = xepTin({ kind, dedupKey: khoa, title: 'X', nhom: 'viec', ...(/\btay: true/.test(o) ? { tay: true } : {}) });
        if (r.cua_ban !== 1 || (r.gop && !['binh_luan', 'nx_speaking'].includes(r.loai))) sai.push(`${path.basename(f)} ${khoa} → ${J(r)}`);
      }
    }
    assert(dem >= 35, `chỉ thấy ${dem} chỗ gửi, bộ quét hỏng`);
    assert(!sai.length, sai.join('\n'));
  });

  const taoTin = (them: object = {}) => ({ nhom: 'biet', userId: A.userId, kind: 'giao_viec', title: 'D23 thử', dedupKey: `gv:van_hanh:990001:xong:1`, ...them });
  check('notify và notifyLo ghi cùng năm cột, cả khi trùng khoá', thu(() => {
    const doc = (u: number) => { const { u: _, ...r } = mot(`SELECT ${COT} FROM notifications WHERE user_id = ? AND dedup_key = 'gv:van_hanh:990001:xong:1'`, u); return J(r); };
    bam(QL, () => { notify(taoTin({ hv: [3, 4] })); notifyLo([taoTin({ userId: B.userId, hv: [3, 4] }), taoTin({ userId: P.admin.userId, hv: [3, 4] })]); });
    const x = mot(`SELECT ${COT} FROM notifications WHERE user_id = ? AND dedup_key = 'gv:van_hanh:990001:xong:1'`, A.userId);
    assert(x.boi === QL.userId && x.loai === 'xong' && x.cua_ban === 0 && x.gop === 'xong' && x.hv === '[3,4]', J(x));
    assert(doc(A.userId) === doc(B.userId), `${doc(A.userId)} ≠ ${doc(B.userId)}`);
    /* Trùng khoá: người làm khác, chữ đổi nghĩa, hết `hv`. */
    const sau = { title: 'Mọi việc con đã xong · D23', cuaBan: true };
    bam(P.admin, () => { notify(taoTin(sau)); notifyLo([taoTin({ ...sau, userId: B.userId }), taoTin({ ...sau, userId: P.admin.userId })]); });
    const y = mot(`SELECT ${COT} FROM notifications WHERE user_id = ? AND dedup_key = 'gv:van_hanh:990001:xong:1'`, A.userId);
    assert(y.boi === P.admin.userId && y.loai === 'con_xong' && y.cua_ban === 1 && y.gop === null && y.hv === null, J(y));
    assert(doc(A.userId) === doc(B.userId), `trùng khoá: ${doc(A.userId)} ≠ ${doc(B.userId)}`);
    /* Không có người bấm (việc đêm, lệnh máy). */
    xoaNho(); notify(taoTin()); notifyLo([taoTin({ userId: B.userId }), taoTin({ userId: P.admin.userId })]);
    assert([A.userId, B.userId].every((u) => mot(`SELECT boi FROM notifications WHERE user_id = ? AND dedup_key = 'gv:van_hanh:990001:xong:1'`, u).boi === null), 'máy tự làm mà có người làm');
  }));

  check('GVCN xử lý vi phạm: việc Trao đổi với PH của TVV là "Việc mới" có người làm; Head giao tay là "giao"', thu(() => {
    const sid = emMoi(), tvv = TVV()[0];
    sua('UPDATE students SET consultant_user_id = ? WHERE id = ?', tvv, sid); xoaNho();
    const vp = viol.recordViolation(B, { studentId: sid, category: 'homework', ten: 'Không làm bài D23', occurredOn: TODAY, chiNhac: false }).violation.id;
    bam(A, () => xu.xacNhanXuLy(A, sid, { violationIds: [vp], performedOn: TODAY, performerName: null, note: 'D23 đã nhắc em' }));
    const viec = mot('SELECT id FROM viec_bao_ph WHERE student_id = ? ORDER BY id DESC', sid);
    const [x] = tinCua(tvv, 'bao-ph-moi:');
    assert(viec && x?.loai === 'viec_moi' && x.cua_ban === 1 && x.boi === A.userId && x.gop === null, J(x));
    const nhan = TVV().find((u) => u !== tvv) ?? A.userId;
    bam(QL, () => gv.doiPhuTrach(QL, 'bao_ph', viec.id, { userId: nhan, phuTrachCu: null }));
    const [y] = tinCua(nhan, `gv:bao_ph:${viec.id}:giao:`), [z] = tinCua(tvv, `gv:bao_ph:${viec.id}:giao:`);
    assert(y?.loai === 'giao' && y.cua_ban === 1 && y.boi === QL.userId, `người nhận ${J(y)}`);
    assert(z?.loai === 'doi_nguoi' && z.cua_ban === 0 && z.gop === 'doi_nguoi', `người vừa mất việc ${J(z)}`);
  }));

  check('giao việc tay: tạo việc và đổi người phụ trách đều là "giao"', thu(() => {
    const id = bam(QL, () => mg.createMgmtTask(QL, { title: 'D23 giao', due: HAN, assigneeUserId: A.userId }).id);
    assert(tinCua(A.userId, `gv:van_hanh:${id}:giao:`)[0]?.loai === 'giao', J(tinCua(A.userId, `gv:van_hanh:${id}:`)));
    bam(QL, () => mg.editMgmtTask(QL, id, { assigneeUserId: B.userId }));
    const b = tinCua(B.userId, `gv:van_hanh:${id}:giao:`)[0], a = tinCua(A.userId, `gv:van_hanh:${id}:giao:`).at(-1);
    assert(b?.loai === 'giao' && b.boi === QL.userId && a?.loai === 'doi_nguoi', J({ a, b }));
  }));

  check('việc con cuối xong → Để mở → Hoàn tác: loại xong → con_xong → xong, "của bạn" đổi theo', thu(() => {
    const cha = bam(QL, () => mg.createMgmtTask(QL, { title: 'D23 chính', due: HAN, assigneeUserId: A.userId }).id), con = bam(QL, () => mg.createMgmtTask(QL, { title: 'D23 con', due: HAN, parentTaskId: cha, assigneeUserId: B.userId }).id);
    bam(B, () => mg.updateMgmtTask(B, con, { progress: 'done' }));
    const doc = () => tinCua(A.userId, `gv:van_hanh:${cha}:xong`).map((x) => [x.loai, x.cua_ban, x.gop, x.boi]);
    const viec = [{ loai: 'van_hanh', id: cha }];
    assert(J(doc()) === J([['xong', 0, 'xong', B.userId]]), `tự xong ${J(doc())}`);
    bam(B, () => tx.deMoViecChinh(B, { viec }));
    assert(J(doc()) === J([['con_xong', 1, null, B.userId]]), `để mở ${J(doc())}`);
    bam(B, () => tx.hoanTacDeMo(B, { viec }));
    assert(J(doc()) === J([['xong', 0, 'xong', B.userId]]), `hoàn tác ${J(doc())}`);
  }));

  check('người được trả lời bình luận: tin của bạn; người phụ trách không được trả lời: để biết, cùng khoá gộp', thu(() => {
    const id = bam(QL, () => mg.createMgmtTask(QL, { title: 'D23 bình luận', due: HAN, assigneeUserId: A.userId }).id);
    const goc = bam(QL, () => bl.vietBinhLuan(QL, 'van_hanh', id, { noiDung: 'gốc' }));
    bam(P.admin, () => bl.vietBinhLuan(P.admin, 'van_hanh', id, { noiDung: 'trả lời', traLoiId: goc.id }));
    const q = tinCua(QL.userId, `gv:van_hanh:${id}:binh_luan:`).at(-1), a = tinCua(A.userId, `gv:van_hanh:${id}:binh_luan:`);
    assert(q?.loai === 'binh_luan' && q.cua_ban === 1 && q.gop === `bl:van_hanh:${id}`, `được trả lời ${J(q)}`);
    assert(a.length === 2 && a.every((x) => x.cua_ban === 0 && x.gop === `bl:van_hanh:${id}`), `phụ trách ${J(a)}`);
  }));

  const { migratePrDot23Cot, migratePrDot23 } = await import('../migrate/prDot23.ts' as string).catch(() => ({})) as any;
  check('migrate: thêm năm cột, điền tin 14 ngày gần nhất, chạy lần hai không đổi gì, không mất dòng', thu(() => {
    sua('DROP TABLE IF EXISTS notifications_d23');
    const n0 = mot('SELECT COUNT(*) n FROM notifications').n, luc = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();
    for (const c of ['boi', 'loai', 'cua_ban', 'gop', 'hv']) conn.exec(`ALTER TABLE notifications DROP COLUMN ${c}`);
    const chen = (k: string, d: number) => sua(`INSERT INTO notifications (user_id, kind, title, dedup_key, created_at) VALUES (?, 'giao_viec', 'Xong · D23', ?, ?)`, A.userId, k, luc(d));
    chen('gv:van_hanh:990002:xong:1', 2); chen('gv:van_hanh:990003:xong:1', 30);
    const ap: string[] = [];
    migratePrDot23Cot(conn, ap); migratePrDot23(conn, ap);
    const doc = (id: number) => mot(`SELECT boi, loai, cua_ban, gop, hv FROM notifications WHERE dedup_key = ?`, `gv:van_hanh:${id}:xong:1`);
    assert(J(doc(990002)) === J({ boi: null, loai: 'xong', cua_ban: 0, gop: 'xong', hv: null }), `mới ${J(doc(990002))}`);
    assert(doc(990003).loai === null, `cũ quá 14 ngày ${J(doc(990003))}`);
    assert(ap.length > 0 && mot('SELECT COUNT(*) n FROM notifications').n === n0 + 2, `${ap.length} bước, số dòng`);
    const lan2: string[] = [], truoc = J(tat('SELECT * FROM notifications ORDER BY id'));
    migratePrDot23Cot(conn, lan2); migratePrDot23(conn, lan2);
    assert(!lan2.length && truoc === J(tat('SELECT * FROM notifications ORDER BY id')), `lần hai: ${J(lan2)}`);
  }));
}
