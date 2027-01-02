/**
 * Đợt 23 phần máy chủ (N397): loại tin, người làm, khoá gộp ghi lúc gửi · chuông đếm theo dòng sau khi gộp · báo HV về TVV mới, HV không chuyển tới nữa.
 * Ca ghi dữ liệu chạy trong giao dịch rồi cuộn lại (`thu`).
 */
import fs from 'node:fs';
import path from 'node:path';
import { xepTin } from '../../../shared/domain/tinChuong.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrDot23aTests(t: any) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays, classId } = t;
  if (!conn) return;
  console.log('\nĐợt 23 · loại tin, người làm, khoá gộp · đếm theo dòng · hai tin mới');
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
    ['qua-han-30:2026:1:2', 'qua_han', '3 việc quá hạn > 30 ngày', 'biet', O, 'qua_han', 0, null],
    ['yt-moi:1', 'discipline_de_biet', 'Nhắc nhở · X', 'biet', O, 'vi_pham', 0, 'vi_pham'],
    ['yt-vao-lan:1', 'discipline_de_biet', 'Vi phạm mới · X · đã vào Lần 2', 'biet', O, 'vi_pham', 0, 'vi_pham'],
    ['vp-tvv:[1,2]', 'discipline_de_biet', 'Vi phạm mới · X', 'biet', O, 'vi_pham', 0, 'vi_pham'],
    ['vp-cn:[1,2]', 'discipline', 'Vi phạm mới · X', 'viec', O, 'xu_ly_vp', 1, null],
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

  // ================================================================ Việc 2 · đọc, đếm, gộp
  const tb: any = await import('../platform/thongBao.ts');
  const { ngayTheoGioVN } = await import('../../../shared/domain/display.ts');
  const dem = (u: number) => { xoaNho(); return tb.tinChuaDoc(u) as { n: number; moi: number; them: number; ds: any[] }; };
  const docHetCua = (u: number) => tb.docHet(u, TODAY);
  const chuong = (u: number, tab?: string) => { xoaNho(); return tb.thongBaoCua(u, tab) as any[]; };
  const sach = (u: number) => { sua('DELETE FROM notifications WHERE user_id = ?', u); sua('UPDATE users SET chuong_xem_luc = NULL WHERE id = ?', u); };
  /** Khoá dòng như web gộp. */
  const khoaDong = (x: any) => (x.gop ? `${x.gop}|${ngayTheoGioVN(x.created_at)}` : `#${x.id}`);
  const soDong = (ds: any[]) => new Set(ds.map(khoaDong)).size;

  check('20 HV Trao đổi với PH trong ngày (3 người làm): 20 tin, chuông tăng 1; Hoàn tác 5 còn 15 tin, hoàn tác hết thì số về như trước', thu(() => {
    const u = P.admin.userId, truoc = dem(u);
    const nguoi = [A, B, QL], gui = (i: number) => bam(nguoi[i % 3], () => notify({ nhom: 'biet', userId: u, kind: 'giao_viec', title: `Có kết quả · Trao đổi với PH · HV ${i}`, dedupKey: `gv:bao_ph:${991000 + i}:ket_qua:1` }));
    for (let i = 0; i < 20; i++) gui(i);
    const tin = () => chuong(u).filter((x) => /^gv:bao_ph:991/.test(x.dedup_key));
    assert(tin().length === 20 && soDong(tin()) === 1 && new Set(tin().map((x) => x.boi)).size === 3, `${tin().length} tin, ${soDong(tin())} dòng`);
    assert(dem(u).moi === truoc.moi + 1 && dem(u).n === truoc.n + 1, `moi ${truoc.moi} → ${dem(u).moi}`);
    sua(`DELETE FROM notifications WHERE user_id = ? AND id IN (SELECT id FROM notifications WHERE dedup_key GLOB 'gv:bao_ph:991*' ORDER BY id LIMIT 5)`, u);
    assert(tin().length === 15 && dem(u).moi === truoc.moi + 1, `${tin().length} tin, moi ${dem(u).moi}`);
    sua(`DELETE FROM notifications WHERE user_id = ? AND dedup_key GLOB 'gv:bao_ph:991*'`, u);
    assert(dem(u).moi === truoc.moi && dem(u).n === truoc.n, `hoàn tác hết: ${J(dem(u).moi)}`);
  }));

  check('tin 23:50 và 00:10 giờ Việt Nam cùng loại: hai dòng; cùng ngày Việt Nam mà khác ngày UTC: một dòng', thu(() => {
    const u = A.userId; sach(u);
    const gui = (i: number, luc: string) => { bam(QL, () => notify(taoTin({ userId: u, dedupKey: `gv:van_hanh:99200${i}:xong:1` }))); sua('UPDATE notifications SET created_at = ? WHERE user_id = ? AND dedup_key = ?', luc, u, `gv:van_hanh:99200${i}:xong:1`); };
    gui(1, '2026-12-20T16:50:00.000Z'); gui(2, '2026-12-20T17:10:00.000Z');
    assert(dem(u).n === 2 && dem(u).moi === 2, J(dem(u)));
    gui(3, '2026-12-21T01:00:00.000Z');
    assert(dem(u).n === 2 && soDong(chuong(u)) === 2, `n ${dem(u).n}`);
  }));

  check('năm tin để biết tới sau một việc mới: hộp góc màn vẫn có việc mới, không có tin để biết; 8 tin đầu, `them` là phần còn lại', thu(() => {
    const u = A.userId; sach(u);
    bam(QL, () => { notify(taoTin({ nhom: 'viec', userId: u, title: 'Việc mới · X', dedupKey: 'vh:lap:993000' })); for (let i = 1; i <= 5; i++) notify(taoTin({ userId: u, dedupKey: `gv:van_hanh:99300${i}:xong:1` })); });
    let r = dem(u);
    assert(r.ds.length === 1 && r.ds[0].loai === 'viec_moi' && r.ds[0].ten_boi === QL.fullName && r.them === 0 && r.n === 2, J(r));
    bam(QL, () => { for (let i = 1; i <= 10; i++) notify(taoTin({ nhom: 'viec', userId: u, title: `Việc ${i}`, dedupKey: `vh:lap:99310${i}` })); });
    r = dem(u);
    assert(tb.TIN_MOI_TOI_DA === 8 && r.ds.length === 8 && r.ds[0].title === 'Việc 10' && r.them === 3 && r.n === 12, `${r.ds.length} · thêm ${r.them} · n ${r.n}`);
    assert(!('tong_chua_doc' in r.ds[0]) && r.ds.every((x) => !Object.keys(x).some((k) => /^(tong_|so_)/.test(k))), Object.keys(r.ds[0]).join());
    sach(u);
    bam(QL, () => notify(taoTin({ userId: u })));
    r = dem(u);
    assert(r.n === 1 && r.moi === 1 && !r.ds.length && r.them === 0, `chỉ có tin để biết: ${J(r)}`);
    sach(u);
    assert(J(dem(u)) === J({ n: 0, moi: 0, them: 0, ds: [] }), `không có tin: ${J(dem(u))}`);
  }));

  check('số trên chuông = số dòng gộp có tin sau lần mở trước, tính lại từ /notifications (GV, GVCN, TVV, Head, Admin)', thu(() => {
    for (const [ten, u] of [['GV', B.userId], ['GVCN', A.userId], ['TVV', TVV()[0]], ['Head', QL.userId], ['Admin', P.admin.userId]] as [string, number][]) {
      const giua = mot(`SELECT created_at c FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 1 OFFSET 3`, u)?.c ?? null;
      sua('UPDATE users SET chuong_xem_luc = ? WHERE id = ?', giua, u);
      bam(QL, () => { for (let i = 0; i < 4; i++) { notify(taoTin({ userId: u, dedupKey: `gv:van_hanh:99400${i}:xong:1` })); notify(taoTin({ userId: u, nhom: 'viec', dedupKey: `vh:lap:99400${i}` })); } });
      const ds = chuong(u).filter((x) => !x.read_at), r = dem(u);
      assert(ds.length <= 200 && r.n === soDong(ds) && r.moi === soDong(ds.filter((x) => x.created_at > (giua ?? ''))), `${ten}: n ${r.n} / ${soDong(ds)} · moi ${r.moi} / ${soDong(ds.filter((x) => x.created_at > (giua ?? '')))}`);
    }
  }));

  check('HV trong `hv` đã nghỉ học hoặc đã xoá: không trả về; người làm không còn: câu vẫn chạy, `ten_boi` trống', thu(() => {
    const u = A.userId, em = [emMoi(), emMoi(), emMoi()]; sach(u);
    bam(QL, () => notify(taoTin({ userId: u, hv: [...em, 99999999] })));
    const doc = () => chuong(u)[0];
    assert(J(doc().hv.map((x: any) => x.id)) === J(em) && doc().hv.every((x: any) => /^D23 HV/.test(x.ten)) && doc().ten_boi === QL.fullName, J(doc().hv));
    sua(`UPDATE students SET status = 'finished' WHERE id = ?`, em[1]);
    assert(J(doc().hv.map((x: any) => x.id)) === J([em[0], em[2]]), J(doc().hv));
    sua(`UPDATE users SET deleted_at = '2026-12-20' WHERE id = ?`, QL.userId);
    assert(doc().ten_boi === QL.fullName, 'tài khoản đã ngưng: vẫn có tên cũ');
    sua('UPDATE notifications SET boi = 99999999 WHERE user_id = ?', u);
    assert(doc().ten_boi === null && doc().boi === 99999999, J(doc()));
    sua('UPDATE notifications SET hv = NULL, boi = NULL WHERE user_id = ?', u);
    assert(doc().hv === null && doc().ten_boi === null, J(doc()));
  }));

  check('250 tin chưa đọc: trả 200 dòng, số đếm đúng theo toàn bộ; tab Đang theo dõi cũng 200', thu(() => {
    const u = A.userId; sach(u);
    bam(QL, () => notifyLo(Array.from({ length: 250 }, (_, i) => taoTin({ userId: u, nhom: 'viec', duong: '/cong-viec?theo-doi=van_hanh:1', dedupKey: `vh:lap:${995000 + i}` }))));
    const r = dem(u);
    assert(tb.THONG_BAO_TOI_DA === 200 && chuong(u).length === 200 && chuong(u, 'theo-doi').length === 200, `${chuong(u).length} / ${chuong(u, 'theo-doi').length}`);
    assert(r.n === 250 && r.moi === 250 && r.ds.length === 8 && r.them === 242, `n ${r.n} · thêm ${r.them}`);
  }));

  check('tin cũ chưa xếp loại: máy chủ xếp lúc đọc, để riêng từng dòng (khớp số đếm)', thu(() => {
    const u = A.userId; sach(u);
    for (const i of [1, 2]) sua(`INSERT INTO notifications (user_id, kind, title, dedup_key, created_at) VALUES (?, 'giao_viec', 'Xong · D23', ?, '2026-11-01T03:00:00.000Z')`, u, `gv:van_hanh:99600${i}:xong:1`);
    const ds = chuong(u);
    assert(ds.every((x) => x.loai === 'xong' && x.cua_ban === 0 && x.gop === null) && dem(u).n === 2 && soDong(ds) === 2, J(ds.map((x) => [x.loai, x.cua_ban, x.gop])));
  }));

  // ================================================================ Việc 3 · HV về TVV mới · HV không chuyển tới nữa
  const st: any = await import('../students/students.ts');
  const scl: any = await import('../classes/suaCaLop.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const htl: any = await import('../classes/hoanTacLenh.ts');
  const htcn: any = await import('../classes/hoanTacChuyenNgay.ts');
  const llt: any = await import('../classes/luatLoTrinh.ts');
  const { loadPrincipal: vai } = await import('../permissions.ts');
  const { thongBaoCua, tinChuaDoc } = await import('../platform/thongBao.ts');
  const { migratePrChuongTinBo, KIND_DA_BO_CHUONG } = await import('../migrate/prChuongTinBo.ts');
  const FT = classId('MB FT 101') as number, FT2 = classId('MB FT 102') as number;
  check('loại tin còn gửi vào chuông (việc / để biết) không nằm trong danh sách đã bỏ chuông', () => {
    const tep = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (['tests', 'seed', 'migrate'].includes(e.name) ? [] : tep(path.join(d, e.name))) : e.name.endsWith('.ts') ? [path.join(d, e.name)] : []));
    let dem = 0;
    const sai: string[] = [];
    for (const f of tep(path.join(process.cwd(), 'server/src'))) for (const m of fs.readFileSync(f, 'utf8').matchAll(/nhom: '(?:viec|biet)',[^}]{0,80}?kind: '(\w+)'/g)) {
      dem++;
      if ((KIND_DA_BO_CHUONG as readonly string[]).includes(m[1])) sai.push(`${path.basename(f)}: ${m[1]}`);
    }
    assert(dem >= 30, `chỉ thấy ${dem} chỗ gửi, bộ quét hỏng`);
    assert(!sai.length, sai.join(', '));
  });

  /** Tin `tvv_moi` của `u` có kể HV `sid`. */
  const veTvv = (u: number, sid: number) => tinCua(u, 'doi-tvv:').filter((n) => (JSON.parse(n.hv ?? '[]') as number[]).includes(sid));

  /** `u` mở chuông thấy tin đó, còn chưa đọc, và số chuông có đếm; nâng cấp lại không đánh dấu đã đọc. */
  const thayTvv = (u: number, sid: number) => {
    migratePrChuongTinBo(conn, []);
    sua(`UPDATE notifications SET read_at = ? WHERE user_id = ? AND kind <> 'doi_tvv'`, TODAY, u);   // chỉ còn đếm tin này
    xoaNho();
    const n = thongBaoCua(u).find((x: any) => x.loai === 'tvv_moi' && x.hv?.some((h: any) => h.id === sid)) as any;
    return !!n && !n.read_at && tinChuaDoc(u).n === 1;
  };

  check('đổi TVV ở hồ sơ: chỉ TVV mới nhận một tin; TVV cũ không; người tự đổi cho mình không; lưu lại y nguyên thì không thêm', thu(() => {
    const [cu, moi] = TVV(), sid = emMoi();
    assert(cu && moi, 'tiền đề: MB có hai TVV');
    bam(QL, () => st.updateStudent(QL, sid, { consultantUserId: cu }));
    bam(QL, () => st.updateStudent(QL, sid, { consultantUserId: moi }));
    bam(QL, () => st.updateStudent(QL, sid, { consultantUserId: moi }));
    const n = veTvv(moi, sid);
    assert(n.length === 1 && n[0].loai === 'tvv_moi' && n[0].cua_ban === 0 && n[0].gop === 'tvv_moi' && n[0].boi === QL.userId && /D23 HV/.test(n[0].title), J(n));
    assert(thayTvv(moi, sid), 'TVV mới mở chuông không thấy tin, hoặc số chuông không đếm');
    assert(veTvv(cu, sid).length === 1, `TVV cũ chỉ có tin lúc chính họ thành TVV: ${J(veTvv(cu, sid))}`);
    bam(QL, () => st.updateStudent(QL, sid, { consultantUserId: null }));
    assert(veTvv(moi, sid).length === 1, 'bỏ trống TVV: không tin');
    const s2 = emMoi(), tu = vai(cu)!;
    bam(tu, () => st.updateStudent(tu, s2, { consultantUserId: cu }));
    assert(mot('SELECT consultant_user_id c FROM students WHERE id = ?', s2).c === cu && !veTvv(cu, s2).length, 'tự nhận về mình: không tin');
  }));

  check('Sửa cả lớp đổi TVV hai HV kèm tuần bắt đầu: TVV mới một tin mỗi HV, cùng khoá gộp, không tin nào khác về HV đó', thu(() => {
    const moi = TVV()[1], ds = [emMoi(), emMoi()], tuan = scl.duLieuSuaCaLop(QL, FT).rows.find((r: any) => r.studentId === ds[0]).startWeek;
    const id0 = mot('SELECT MAX(id) m FROM notifications').m as number;
    bam(QL, () => scl.luuSuaCaLop(QL, FT, { rows: ds.map((studentId) => ({ studentId, consultantUserId: moi, startWeek: addDays(tuan, 7) })) }));
    assert(ds.every((s) => mot('SELECT consultant_user_id c FROM students WHERE id = ?', s).c === moi), 'tiền đề: đã đổi TVV');
    const tin = tat(`SELECT ${COT} FROM notifications WHERE id > ? AND user_id = ?`, id0, moi);
    assert(tin.length === 2 && ds.every((s) => veTvv(moi, s).length === 1) && tin.every((n) => n.gop === 'tvv_moi'), J(tin));
  }));

  const them = (p: any, n: number, tvv: number, o: object = {}) => {
    const r = bam(p, () => intake.commitIntake(p, { classId: FT, rows: Array.from({ length: n }, () => ({ fullName: `D23 HV ${++so}`, target: 7, email: emailThu(), dob: '2010-01-01', consultantUserId: tvv })), ...o })) as any;
    assert(r.added === n, J(r.failed));
    return r as { nhap: number; studentIds: number[] };
  };
  check('thêm 3 HV có sẵn TVV: một tin cho cả lô, kể đủ ba HV; TVV tự thêm không nhận; Hoàn tác thì gỡ', thu(() => {
    const [u, u2] = TVV(), r = them(QL, 3, u);
    const n = tinCua(u, 'doi-tvv:').filter((x) => x.hv === J(r.studentIds));
    assert(n.length === 1 && n[0].loai === 'tvv_moi' && n[0].gop === 'tvv_moi' && n[0].cua_ban === 0 && /3 HV/.test(n[0].title), J(tinCua(u, 'doi-tvv:')));
    assert(thayTvv(u, r.studentIds[0]), 'TVV mở chuông không thấy tin của lô');
    assert(!r.studentIds.some((s) => veTvv(u2, s).length), 'TVV khác không nhận');
    const kq = bam(QL, () => intake.hoanTacNhap(QL, r.nhap));
    assert(kq.ok.length === 3 && !tinCua(u, 'doi-tvv:').some((x) => x.hv === J(r.studentIds)), 'Hoàn tác: gỡ tin');
    const tu = vai(u)!, r2 = them(tu, 1, u);
    assert(!veTvv(u, r2.studentIds[0]).length, 'tự thêm: không tin');
  }));

  check('thêm HV, TVV cũng là GVCN của lớp (đã nhận việc HV mới của lô): không thêm tin "về bạn"', thu(() => {
    const u = TVV()[0];
    sua(`UPDATE teacher_assignments SET user_id = ? WHERE class_id = ? AND is_core = 1 AND status = 'active'`, u, FT); xoaNho();
    const id0 = mot('SELECT MAX(id) m FROM notifications').m as number, r = them(QL, 2, u);
    const tin = tat(`SELECT ${COT} FROM notifications WHERE id > ? AND user_id = ?`, id0, u);
    assert(tin.length === 1 && !r.studentIds.some((s) => veTvv(u, s).length), J(tin));
  }));

  /** Quyết định chuyển từ MB FT 101, tuần sau (có chụp để Hoàn tác khi một HV). */
  const TUAN = (sid: number) => llt.xemChuyenLop(QL, sid).tuanChon[1] as string;
  const ra = (sids: number[], den: number, tuan = TUAN(sids[0]), p = QL) => bam(p, () => {
    const chay = () => lenh.raLenh(p, { lopNguonId: FT, boiCanh: 'giua-khoa', tuanChung: tuan, dongs: sids.map((studentId) => lenh.dongTuBody({ studentId, huong: 'chuyen_lop', toClassId: den, lyDo: 'D23' })) });
    const r = tuan === TODAY ? htcn.chuyenNgayCoHoanTac(p, sids[0], [FT, den], chay, (x: any) => x.daChuyen.includes(sids[0])) : sids.length === 1 ? htl.raLenhCoHoanTac(p, sids[0], FT, chay) : chay();
    assert(r.ok.length === sids.length, J(r.failed));
    return r as { dao?: number };
  });
  const lenhCua = (sid: number) => mot(`SELECT id FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`, sid)?.id as number;
  const sap = (u: number, lop: number) => tinCua(u, `sap_nhan:${lop}:${FT}:`).filter((n) => /^Sắp nhận/.test(n.title));
  const soSap = (u: number, lop: number) => sap(u, lop).map((n) => Number(/\d+/.exec(n.title)![0]));
  const kt = (u: number, sid?: number) => tinCua(u, 'khong-toi:').filter((n) => !sid || n.hv === J([sid]));
  const doc = (u: number, dau: string) => sua(`UPDATE notifications SET read_at = '2026-12-24T01:00:00.000Z' WHERE user_id = ? AND dedup_key GLOB ?`, u, `${dau}*`);
  const gvcnCua = (lop: number) => mot(`SELECT user_id u FROM teacher_assignments WHERE class_id = ? AND is_core = 1 AND status = 'active'`, lop).u as number;
  /** Lớp đến có đúng hai người nhận "Sắp nhận": GVCN và một GV nữa; không quyết định nào khác đang chờ. */
  const dungLop = (lop: number) => {
    const g = gvcnCua(lop), k = tat('SELECT id FROM users WHERE id NOT IN (?, ?) AND deleted_at IS NULL ORDER BY id DESC LIMIT 1', g, QL.userId)[0].id as number;
    sua(`UPDATE teacher_assignments SET user_id = ? WHERE class_id = ? AND is_core = 0 AND status = 'active'`, k, lop);
    sua(`DELETE FROM notifications WHERE dedup_key GLOB ?`, `sap_nhan:${lop}:*`);
    sua(`UPDATE lenh_chuyen_lop SET trang_thai = 'huy' WHERE lop_dich_id = ? AND trang_thai = 'cho'`, lop); xoaNho();
    return [g, k];
  };

  check('HV sang chi nhánh khác mà giữ TVV: không có tin "về bạn"', thu(() => {
    const u = TVV()[0], sid = emMoi(), CP = mot(`SELECT c.id FROM classes c JOIN branches b ON b.id = c.branch_id WHERE b.code = 'CP' AND c.is_fast_track = 1 AND c.status = 'active' ORDER BY c.id`).id;
    sua('UPDATE students SET consultant_user_id = ? WHERE id = ?', u, sid); xoaNho();
    ra([sid], CP, TODAY);
    assert(mot(`SELECT class_id c FROM enrollments WHERE student_id = ? AND status = 'active'`, sid).c === CP, 'tiền đề: đã sang CP');
    assert(!tat(`SELECT 1 FROM notifications WHERE loai = 'tvv_moi' AND hv = ?`, J([sid])).length, 'không tin');
  }));

  check('"Sắp nhận 3 HV", huỷ 1: ai đã đọc thấy còn 2 HV + một tin ghi tên HV; ai chưa đọc chỉ thấy 2 HV; người bấm không nhận', thu(() => {
    const [g, k] = dungLop(FT2), ds = [emMoi(), emMoi(), emMoi()];
    ra(ds, FT2); doc(g, 'sap_nhan:');
    assert(J(soSap(g, FT2)) === '[3]' && J(soSap(k, FT2)) === '[3]', `tiền đề: ${soSap(g, FT2)} / ${soSap(k, FT2)}`);
    bam(QL, () => lenh.huyLenh(QL, lenhCua(ds[1])));
    assert(J(soSap(g, FT2)) === '[2]' && J(soSap(k, FT2)) === '[2]' && sap(g, FT2)[0].read_at && !sap(k, FT2)[0].read_at, 'số còn 2, đã đọc vẫn đã đọc');
    const n = kt(g), ten = mot('SELECT full_name t FROM students WHERE id = ?', ds[1]).t;
    assert(n.length === 1 && n[0].hv === J([ds[1]]) && n[0].title.includes(ten) && n[0].loai === 'khong_toi' && n[0].gop === 'khong_toi' && !n[0].cua_ban && !n[0].read_at && n[0].boi === QL.userId, J(n));
    assert(!kt(k).length && !kt(QL.userId).length, 'chưa đọc / người bấm: không tin');
    const tu = vai(g)!; doc(g, 'sap_nhan:');
    bam(tu, () => lenh.demLaiSapNhan(tu, { id: FT, code: 'MB FT 101' }, [{ lop: FT2, lenh: lenhCua(ds[0]), sid: ds[0] }], TODAY));
    assert(kt(g).length === 1, 'chính người nhận bấm: không thêm tin');
  }));

  check('đổi HV sang lớp khác: người đã đọc ở lớp định chuyển tới nhận như huỷ; GVCN lớp mới nhận "Sắp nhận"; Hoàn tác thì tin mới mất, "Sắp nhận" về đã đọc', thu(() => {
    const FT3 = mot(`SELECT id FROM classes WHERE branch_id = (SELECT branch_id FROM classes WHERE id = ?) AND is_fast_track = 1 AND status = 'active' AND id NOT IN (?, ?) ORDER BY id`, FT, FT, FT2).id as number;
    const [g] = dungLop(FT2), [g3] = dungLop(FT3), sid = emMoi();
    ra([sid], FT2); doc(g, 'sap_nhan:');
    const dao = ra([sid], FT3).dao!;
    assert(!sap(g, FT2).length && kt(g, sid).length === 1 && J(soSap(g3, FT3)) === '[1]', `${J(kt(g))} · lớp mới ${soSap(g3, FT3)}`);
    bam(QL, () => htcn.hoanTacChuyenNgay(QL, sid, dao));
    assert(!kt(g).length && J(soSap(g, FT2)) === '[1]' && sap(g, FT2)[0].read_at, `Hoàn tác: ${J([kt(g), sap(g, FT2)])}`);
    assert(!sap(g3, FT3).length && !kt(g3).length, 'lớp mới chưa đọc: gỡ, không thêm tin');
  }));

  check('một lần lưu: HV này rời lớp, HV kia vào chính lớp đó → người đã đọc vẫn được báo HV rời, "Sắp nhận" kể đúng HV còn lại', thu(() => {
    const FT3 = mot(`SELECT id FROM classes WHERE branch_id = (SELECT branch_id FROM classes WHERE id = ?) AND is_fast_track = 1 AND status = 'active' AND id NOT IN (?, ?) ORDER BY id`, FT, FT, FT2).id as number;
    const [g] = dungLop(FT2), [di, den] = [emMoi(), emMoi()];
    ra([di], FT2); doc(g, 'sap_nhan:');
    const r = bam(QL, () => lenh.raLenh(QL, { lopNguonId: FT, boiCanh: 'giua-khoa', tuanChung: TUAN(den), dongs: [[di, FT3], [den, FT2]].map(([studentId, toClassId]) => lenh.dongTuBody({ studentId, huong: 'chuyen_lop', toClassId, lyDo: 'D23' })) }));
    assert(r.ok.length === 2 && kt(g, di).length === 1 && kt(g).length === 1 && J(soSap(g, FT2)) === '[1]' && sap(g, FT2)[0].hv === J([den]), J([r.failed, kt(g), sap(g, FT2)]));
  }));

  check('huỷ nhiều HV một lần rồi Hoàn tác: mỗi HV một tin, Hoàn tác mất hết, "Sắp nhận" đúng số, đã đọc vẫn đã đọc, không nhân đôi tin hôm trước', thu(() => {
    const [g, k] = dungLop(FT2), ds = [emMoi(), emMoi(), emMoi()];
    ra(ds, FT2); doc(g, 'sap_nhan:');
    for (const tatCa of [false, true]) {
      const ids = (tatCa ? ds : ds.slice(0, 2)).map(lenhCua);
      if (tatCa) sua(`UPDATE notifications SET dedup_key = REPLACE(dedup_key, ?, ?) WHERE dedup_key GLOB ?`, TODAY, addDays(TODAY, -1), `sap_nhan:${FT2}:${FT}:*`);
      bam(QL, () => lenh.huyNhieuLenh(QL, ids.slice(0, 2), null));
      assert(kt(g).length === 2 && !kt(k).length && J(soSap(g, FT2)) === '[1]', `huỷ 2: ${J(kt(g))} / ${soSap(g, FT2)}`);
      if (tatCa) { bam(QL, () => lenh.huyNhieuLenh(QL, ids.slice(2), null)); assert(kt(g).length === 3 && !sap(g, FT2).length, 'huỷ hết: gỡ tin cũ'); }
      const r = bam(QL, () => lenh.khoiPhucLenh(QL, ids));
      assert(r.ok.length === ids.length, J(r.failed));
      assert(!kt(g).length && J(soSap(g, FT2)) === '[3]' && J(soSap(k, FT2)) === '[3]' && sap(g, FT2)[0].read_at && !sap(k, FT2)[0].read_at, `${tatCa} Hoàn tác: ${J([kt(g), sap(g, FT2), sap(k, FT2)])}`);
    }
    /* Tin "Sắp nhận" gửi hôm trước còn đó: sửa tại chỗ, không thêm tin hôm nay. */
    sua(`UPDATE notifications SET dedup_key = REPLACE(dedup_key, ?, ?) WHERE dedup_key GLOB ?`, TODAY, addDays(TODAY, -1), `sap_nhan:${FT2}:${FT}:*`);
    const id = lenhCua(ds[0]);
    bam(QL, () => lenh.huyNhieuLenh(QL, [id], null)); bam(QL, () => lenh.khoiPhucLenh(QL, [id]));
    assert(J(soSap(g, FT2)) === '[3]' && J(soSap(k, FT2)) === '[3]', `một tin mỗi người: ${soSap(g, FT2)} / ${soSap(k, FT2)}`);
  }));

  check('đã đọc tin "không chuyển tới nữa" rồi HV lại được xếp về lớp đó: tin ấy gỡ, "Sắp nhận" của lần này là tin mới chưa đọc, tin cũ vẫn đã đọc', thu(() => {
    const [g] = dungLop(FT2), ds = [emMoi(), emMoi()];
    ra(ds, FT2); doc(g, 'sap_nhan:');
    bam(QL, () => lenh.huyLenh(QL, lenhCua(ds[0]))); doc(g, 'khong-toi:');
    ra([ds[0]], FT2);
    assert(!kt(g).length && J(soSap(g, FT2)) === '[1,1]' && J(sap(g, FT2).map((n) => [n.hv, !!n.read_at])) === J([[J([ds[1]]), true], [J([ds[0]]), false]]), J([kt(g), sap(g, FT2)]));
  }));

  check('tin "Sắp nhận" gửi trước Đợt 23 (không ghi HV): đọc tin của lượt cũ không tính là đã đọc về HV hôm nay; tin gửi từ ngày ra quyết định thì tính', thu(() => {
    const [g] = dungLop(FT2), ds = [emMoi(), emMoi()];
    ra(ds, FT2);
    const cu = (ngay: string) => sua(`INSERT INTO notifications (user_id, kind, title, entity_type, entity_id, dedup_key, created_at, read_at) VALUES (?, 'sap_nhan', 'Sắp nhận 4 em vào lớp', 'class', ?, ?, ?, ?)`, g, FT2, `sap_nhan:${FT2}:${FT}:${ngay}`, `${ngay}T02:00:00.000Z`, `${ngay}T03:00:00.000Z`);
    sua(`UPDATE lenh_chuyen_lop SET tao_luc = '2026-08-20T20:00:00.000Z' WHERE id IN (?, ?)`, lenhCua(ds[0]), lenhCua(ds[1]));   // 03:00 ngày 21/08 giờ Việt Nam
    cu('2026-08-20'); bam(QL, () => lenh.huyLenh(QL, lenhCua(ds[0])));
    assert(!kt(g).length, `tin lượt cũ: ${J(kt(g))}`);
    sua(`DELETE FROM notifications WHERE dedup_key = ?`, `sap_nhan:${FT2}:${FT}:2026-08-20`); cu('2026-08-21');
    bam(QL, () => lenh.huyLenh(QL, lenhCua(ds[1])));
    assert(kt(g, ds[1]).length === 1, `tin cùng ngày: ${J(kt(g))}`);
  }));

  check('đang chờ sang lớp này thì "Ngay hôm nay" sang lớp khác: người đã đọc nhận tin; Hoàn tác trả đúng như trước', thu(() => {
    const FT3 = mot(`SELECT id FROM classes WHERE branch_id = (SELECT branch_id FROM classes WHERE id = ?) AND is_fast_track = 1 AND status = 'active' AND id NOT IN (?, ?) ORDER BY id`, FT, FT, FT2).id as number;
    const [g] = dungLop(FT2), sid = emMoi();
    ra([sid], FT2); doc(g, 'sap_nhan:');
    const truoc = J(sap(g, FT2)), dao = ra([sid], FT3, TODAY).dao!;
    assert(dao && kt(g, sid).length === 1 && !sap(g, FT2).length, `chuyển ngay: ${J(kt(g))}`);
    bam(QL, () => htcn.hoanTacChuyenNgay(QL, sid, dao));
    assert(!kt(g).length && J(sap(g, FT2)) === truoc, `Hoàn tác: ${J([kt(g), sap(g, FT2)])}`);
  }));

  // ================================================================ Việc 6 · sắp tới giờ hạn
  const { mock } = await import('node:test');
  const { baoSapGio } = await import('../worklist/sapGio.ts');
  const { tinDayViec } = await import('../platform/audit.ts');
  const { myWork } = await import('../worklist/mywork.ts') as any;
  const { datGioHan } = await import('../worklist/hanGio.ts');
  const { suaHanCha, hoanThanhCha, chaCuaLuot } = await import('../yThuc/sosCha.ts') as any;
  /** Đồng hồ thật = `gio` giờ Việt Nam của ngày nghiệp vụ. */
  const luc = <T>(gio: string, fn: () => T, ngay = TODAY): T => { mock.timers.enable({ apis: ['Date'], now: new Date(`${ngay}T${gio}:20+07:00`) }); try { xoaNho(); return fn(); } finally { mock.timers.reset(); xoaNho(); } };
  const viecGio = (gio: string, giao = '08:00', due = TODAY) => luc(giao, () => bam(QL, () => mg.createMgmtTask(QL, { title: 'D23 có giờ', due, gio, assigneeUserId: A.userId }).id as number));
  const sg = (id: number, them: object = {}) => ({ khoa: `mgmt:${id}`, nhom: 'mgmt', ...them });
  const baoLuc = (gio: string, viec: unknown, p: any = A, ngay = TODAY) => luc(gio, () => bam(p, () => baoSapGio(p, { viec })).n, ngay);
  const loiLuc = (gio: string, viec: unknown, p: any = A) => { try { baoLuc(gio, viec, p); return 200; } catch (e: any) { return e?.status ?? String(e); } };
  const sapGio = (u = A.userId) => tinCua(u, 'sap-gio:');
  const thay = (u = A.userId) => luc('16:30', () => { const a = chuong(u).filter((x) => x.dedup_key.startsWith('sap-gio:')).map((x) => x.dedup_key), b = dem(u).ds.filter((x) => x.dedup_key.startsWith('sap-gio:')).map((x) => x.dedup_key); assert(J(a) === J(b), `chuông ${J(a)} / tin mới ${J(b)}`); return a as string[]; });
  const doiGio = (id: number, gio: string, giaoLuc: string) => luc(giaoLuc, () => bam(QL, () => mg.editMgmtTask(QL, id, { due: TODAY, gio })));

  check('hạn 17:00, hai tab báo lúc 16:00 → một tin của bạn, không người làm, không đẩy điện thoại; xong thì ẩn, mở lại thì hiện; đổi 18:00 thì tin cũ ẩn, 17:00 có tin mới', thu(() => {
    sach(A.userId); const id = viecGio('17:00'); sach(A.userId);
    assert(J([baoLuc('16:00', [sg(id)]), baoLuc('16:00', [sg(id)])]) === '[1,0]', 'hai tab');
    const [t] = sapGio();
    assert(sapGio().length === 1 && t.k === `sap-gio:van_hanh:${id}:${TODAY} 17:00` && t.title.startsWith('Sắp tới giờ hạn') && t.title.includes('D23 có giờ') && t.loai === 'sap_gio' && t.cua_ban === 1 && t.boi === null && t.gop === null, J(t));
    assert(J(thay()) === J([t.k]), 'đang mở: thấy');
    luc('16:10', () => bam(A, () => mg.updateMgmtTask(A, id, { progress: 'done' })));
    assert(!thay().length, 'xong: ẩn');
    luc('16:10', () => bam(A, () => docHetCua(A.userId)));
    luc('16:11', () => bam(A, () => mg.updateMgmtTask(A, id, { progress: 'doing' })));
    assert(J(thay()) === J([t.k]) && sapGio()[0].read_at === null, 'mở lại: hiện lại, vẫn chưa đọc');
    doiGio(id, '18:00', '16:15');
    assert(!thay().length && baoLuc('16:20', [sg(id)]) === 0, 'đổi giờ: tin cũ ẩn, chưa tới');
    assert(baoLuc('17:00', [sg(id)]) === 1 && J(thay()) === J([`sap-gio:van_hanh:${id}:${TODAY} 18:00`]), 'tin của giờ mới');
  }));

  check('chỉ báo trong 60 phút cuối; việc giao hay đổi giờ khi còn chưa tới 1 giờ thì không báo; hạn qua nửa đêm vẫn đúng', thu(() => {
    const id = viecGio('17:00');
    assert(J(['15:50', '15:59', '17:01'].map((g) => baoLuc(g, [sg(id)]))) === '[0,0,0]' && !sapGio().length, 'ngoài 60 phút');
    assert(baoLuc('17:00', [sg(id)]) === 1, 'đúng phút hạn vẫn kịp');
    const gap = viecGio('17:00', '16:30');
    assert(baoLuc('16:31', [sg(gap)]) === 0 && baoLuc('16:59', [sg(gap)]) === 0, 'giao lúc 16:30');
    const dem0 = viecGio('00:30', '08:00', addDays(TODAY, 1));
    assert(baoLuc('23:20', [sg(dem0)]) === 0 && baoLuc('23:40', [sg(dem0)]) === 1, 'hạn 00:30 hôm sau');
    const ngay = luc('08:00', () => bam(QL, () => mg.createMgmtTask(QL, { title: 'D23 hết ngày', due: TODAY, assigneeUserId: A.userId }).id as number));
    assert(baoLuc('23:30', [sg(ngay)]) === 0, 'hạn không giờ');
  }));

  check('việc người khác giữ, khoá lạ, việc đã xong → 404; nhóm lạ, danh sách rỗng, 21 việc, sai dạng → 400; không ghi tin nào kể cả cho việc đúng gửi cùng', thu(() => {
    const id = viecGio('17:00'), xong = viecGio('17:00');
    luc('09:00', () => bam(A, () => mg.updateMgmtTask(A, xong, { progress: 'done' })));
    assert(J([[B, [sg(id)]], [QL, [sg(id)]], [A, [sg(id), sg(99999999)]], [A, [sg(id), sg(xong)]], [A, [sg(id, { nhom: 'score' })]]].map(([p, v]) => loiLuc('16:30', v, p))) === '[404,404,404,404,404]', 'không giữ / khoá lạ');
    const sai = [undefined, [], 'x', Array.from({ length: 21 }, () => sg(id)), [sg(id), sg(id, { nhom: 'la' })], [sg(id, { nhom: 'toString' })], [sg(id, { nhom: undefined })], [{ nhom: 'mgmt' }], [sg(id, { khoa: 'x'.repeat(301) })], [null]];
    const kq = sai.map((v) => loiLuc('16:30', v));
    assert(kq.every((x) => x === 400), J(kq));
    assert(!mot(`SELECT 1 FROM notifications WHERE dedup_key GLOB 'sap-gio:*'`), 'không ghi');
    assert(baoLuc('16:30', [sg(id), sg(id)]) === 1, 'gửi trùng khoá: một tin');
  }));

  check('không có bản đẩy điện thoại', () => {
    assert(tinDayViec([{ nhom: 'biet', userId: 1, kind: 'giao_viec', title: 'x', dedupKey: 'sap-gio:van_hanh:1:2026-01-01 17:00' } as any]).length === 0, 'nhóm để biết không đẩy');
    assert(/nhom: 'biet'/.test(fs.readFileSync(path.resolve('server/src/worklist/sapGio.ts'), 'utf8')), 'gửi nhóm để biết');
  });

  /** Dòng Công việc đầu tiên khớp `loc` của một người, tìm trong mọi người đang làm. */
  const timDong = (loc: (x: any) => boolean) => {
    for (const { id } of tat(`SELECT DISTINCT user_id AS id FROM user_roles WHERE status = 'active' ORDER BY 1`)) {
      const p = vai(id); xoaNho();
      const it = luc('08:00', () => (myWork(p, {}).items ?? []).find((x: any) => x.mine && loc(x)));
      if (it) return { p, it };
    }
    return null;
  };

  check('việc chính SOS: báo theo giờ của chính nó; Hoàn thành thì ẩn, mở lại thì hiện', thu(() => {
    const r = timDong((x) => x.key.startsWith('sos_cha:')); assert(r, 'seed: cần việc chính SOS');
    const { p, it } = r!, a = it.attemptId as number;
    luc('08:00', () => bam(P.admin, () => suaHanCha(P.admin, a, { han: TODAY, hanCu: chaCuaLuot([a], P.admin).get(a).hanChon, gio: '17:00', gioCu: null })));
    assert(baoLuc('16:00', [{ khoa: it.key, nhom: it.group }], p) === 1, 'báo');
    const k = [`sap-gio:sos:${a}:${TODAY} 17:00`];
    assert(J(thay(p.userId)) === J(k), 'thấy');
    luc('16:10', () => bam(P.admin, () => hoanThanhCha(P.admin, a, {}))); assert(!thay(p.userId).length, 'xong: ẩn');
    luc('16:11', () => bam(P.admin, () => hoanThanhCha(P.admin, a, { hoanTac: true }))); assert(J(thay(p.userId)) === J(k), 'mở lại: hiện');
  }));

  check('Chọn bước tiếp (việc tính khi đọc, không có dòng trạng thái): chọn xong thì tin ẩn ngay, không chờ quét đêm; bỏ chọn thì hiện lại', thu(() => {
    const r = timDong((x) => x.group === 'buoc_tiep' && x.cycleId); assert(r, 'seed: cần HV chờ chọn bước tiếp');
    const { p, it } = r!, c = it.cycleId as number;
    luc('08:00', () => bam(P.admin, () => gv.suaHan(P.admin, 'buoc_tiep', c, { han: TODAY, hanCu: null, gio: '17:00', gioCu: null })));
    assert(baoLuc('16:00', [{ khoa: it.key, nhom: it.group }], p) === 1, 'báo');
    assert(thay(p.userId).length === 1, 'thấy');
    const n = dem(p.userId).n;
    sua(`UPDATE learning_cycles SET buoc_tiep = 'tam_dung' WHERE id = ?`, c); assert(!thay(p.userId).length, 'chọn xong: ẩn');
    assert(luc('16:30', () => dem(p.userId).n) === n - 1, 'số trên chuông bớt một');
    sua(`UPDATE learning_cycles SET buoc_tiep = NULL WHERE id = ?`, c); assert(thay(p.userId).length === 1, 'bỏ chọn: hiện lại');
  }));

  check('Bàn giao lớp: hết HV cần bàn giao thì tin ẩn ngay dù dòng trong bảng chưa đóng, số chuông bớt theo; có lại thì hiện lại', thu(() => {
    const r = timDong((x) => x.khungViec?.loai === 'ban_giao'); assert(r, 'seed: cần việc Bàn giao lớp');
    const { p, it } = r!, lop = it.khungViec.id as number;
    sua(`UPDATE lenh_chuyen_lop SET tao_luc = ? WHERE lop_nguon_id = ? AND trang_thai = 'cho'`, `${addDays(TODAY, -1)}T01:00:00.000Z`, lop);   // Đợt 25b (N407 ①): hạn đặt tay chỉ áp cho quyết định có trước lúc đặt
    luc('08:00', () => bam(P.admin, () => gv.suaHan(P.admin, 'ban_giao', lop, { han: TODAY, hanCu: gv.xemGiaoViec(P.admin, 'ban_giao', lop).hanChon ?? null, gio: '17:00' })));
    assert(baoLuc('16:00', [{ khoa: it.key, nhom: it.group }], p) === 1 && thay(p.userId).length === 1, 'thấy');
    const so = () => luc('16:30', () => dem(p.userId).n), n = so();
    const ids = tat(`SELECT id FROM lenh_chuyen_lop WHERE lop_nguon_id = ? AND trang_thai = 'cho'`, lop).map((x) => x.id).join(',');
    sua(`UPDATE lenh_chuyen_lop SET trang_thai = 'huy' WHERE id IN (${ids})`);
    assert(mot(`SELECT trang_thai t FROM viec_ban_giao WHERE id = ?`, lop).t === 'mo', 'dòng trong bảng vẫn mở');
    assert(!thay(p.userId).length && so() === n - 1, 'ẩn, số bớt một');
    sua(`UPDATE lenh_chuyen_lop SET trang_thai = 'cho' WHERE id IN (${ids})`);
    assert(thay(p.userId).length === 1 && so() === n, 'hiện lại');
  }));

  check('Hai việc Trao đổi với PH của một HV (N572): việc nào có giờ thì báo đúng việc đó; đã báo PH thì ẩn', thu(() => {
    const sid = emMoi(), p = vai(TVV()[0]);
    sua('UPDATE students SET consultant_user_id = ? WHERE id = ?', p.userId, sid); xoaNho();
    const vps = ['Không làm bài D23', 'Đi muộn D23'].map((ten) => viol.recordViolation(B, { studentId: sid, category: 'homework', ten, occurredOn: TODAY, chiNhac: false }).violation.id);   // N384: ghi trước lần đầu, không thì tự vào lần đó
    for (const vp of vps) bam(A, () => xu.xacNhanXuLy(A, sid, { violationIds: [vp], performedOn: TODAY, performerName: null, note: 'D23 đã nhắc em' }));
    const ds = luc('08:00', () => myWork(p, {}).items.filter((x: any) => x.mine && x.studentId === sid && x.key.startsWith('bao-ph:'))) as any[];
    assert(ds.length === 2, `cần hai dòng: ${J(ds.map((x) => x.key))}`);
    const it = ds.at(-1), id = it.viecId as number;
    sua(`UPDATE viec_bao_ph SET han_chon = ? WHERE id IN (${ds.map((x) => x.viecId).join(',')})`, TODAY);
    luc('08:00', () => datGioHan('bao_ph', id, TODAY, '17:00', null));
    assert(baoLuc('16:00', ds.map((x) => ({ khoa: x.key, nhom: x.group })), p) === 1 && J(thay(p.userId)) === J([`sap-gio:bao_ph:${id}:${TODAY} 17:00`]), J(sapGio(p.userId)));
    sua(`UPDATE viec_bao_ph SET trang_thai = 'xong' WHERE id = ?`, id); assert(!thay(p.userId).length, 'đã báo: ẩn');
  }));

  // ================================================================ Việc 6 · phần web: trang đang mở báo việc còn 1 giờ
  const dh: any = await import('../../../web/src/lib/dongHo.ts');
  const { invalidateAll, onInvalidate } = await import('../../../web/src/lib/api.ts');
  const { nhacGioHan } = await import('../../../web/src/modules/platform/nhacGioHan.ts') as any;
  const H = '2026-12-23', vn = (s: string) => Date.parse(`${s.replace(' ', 'T')}:00+07:00`);
  let nguoi = 900000;
  /** Trang giả lúc `gio`: `mo(dong)` = App nhận danh sách mới (gỡ lần trước); `goi` = các lời gọi đã gửi (khoá việc); `tra` = máy chủ trả gì. */
  const trangGio = async (gio: string, fn: (x: any) => Promise<void>, o: { demo?: boolean; lech?: number } = {}) => {
    const goc = globalThis.fetch, gocDoc = (globalThis as any).document, lech = o.lech ?? 0;
    (globalThis as any).document = { hidden: false, addEventListener() { /* giả */ }, removeEventListener() { /* giả */ } };
    mock.timers.enable({ apis: ['Date', 'setTimeout'], now: vn(`${H} ${gio}`) + lech });
    const phien = { userId: ++nguoi, demoDate: H, ngayDemo: !!o.demo };
    let bo = () => { /* chưa mở */ };
    const xong = async () => { for (let i = 0; i < 5; i++) await new Promise((r) => setImmediate(r)); };
    const x: any = {
      goi: [] as string[][], than: [] as any[], lamMoi: 0, tra: (viec: any[]) => [200, { ok: true, n: viec.length }],
      mo: async (dong: any[]) => { bo(); bo = nhacGioHan(dong, phien); await xong(); },
      di: async (phut: number) => { for (let i = 0; i < phut * 6; i++) mock.timers.tick(10_000); await xong(); },
    };
    globalThis.fetch = (async (u: string, r: any) => {
      assert(u === '/api/notifications/sap-gio' && r.method === 'POST', `gọi lạ: ${r?.method} ${u}`);
      const { viec } = JSON.parse(r.body); x.goi.push(viec.map((v: any) => v.khoa)); x.than.push(viec);
      const [status, body] = x.tra(viec);
      if (!status) throw new TypeError('Failed to fetch');
      return { ok: status < 300, status, text: async () => JSON.stringify(body) } as Response;
    }) as typeof fetch;
    dh.khopGio({ authenticated: true, demoDate: H, bayGio: Date.now() - lech, ngayDemo: !!o.demo });
    const tat = dh.chayDongHo(() => { /* không sang ngày */ }), boNghe = onInvalidate((p: string | null) => { if (p === '/my-work') x.lamMoi++; });
    try { await fn(x); } finally { bo(); boNghe(); tat(); dh.khopGio({ authenticated: false, demoDate: '' }); mock.timers.reset(); globalThis.fetch = goc; (globalThis as any).document = gocDoc; invalidateAll(); }
  };
  const vw = (key: string, gio: string | null, them: object = {}) => ({ key, group: 'van_hanh', mine: true, due: H, ...(gio ? { gio } : {}), ...them });

  await checkAsync('web · hạn 17:00: 15:59 chưa báo, 16:00 báo một lời gọi cho mọi việc cùng mốc, kể cả việc trong dòng gộp; sau đó thôi', () => trangGio('15:58', async (x) => {
    const ds = [vw('a', '17:00'), { ...vw('gop:1', '17:00'), con: [vw('b', '17:00'), vw('c', '18:00')] }];
    await x.mo(ds); await x.di(1.5);
    assert(!x.goi.length, `15:59:30: ${J(x.goi)}`);
    await x.di(1);
    assert(J(x.goi) === J([['a', 'b']]) && J(x.than[0][0]) === J({ khoa: 'a', nhom: 'van_hanh' }) && x.lamMoi === 1, `16:00: ${J(x.than)} · làm mới ${x.lamMoi}`);
    await x.mo([...ds]); await x.di(30);
    assert(x.goi.length === 1, `tải lại danh sách không báo lại: ${J(x.goi)}`);
    await x.di(35);
    assert(J(x.goi[1]) === J(['c']) && x.goi.length === 2, `17:00 báo việc hạn 18:00: ${J(x.goi)}`);
  }));

  await checkAsync('web · mở trang trong giờ cuối: báo ngay một lần; quá hạn, không giờ, ngày khác, không phải của mình, chờ GV sửa thì không', () => trangGio('16:30', async (x) => {
    await x.mo([vw('a', '17:00'), vw('dung', '16:30'), vw('qua', '16:29'), vw('ngay', null), vw('mai', '17:00', { due: '2026-12-24' }), vw('khac', '17:00', { mine: false }),
      vw('sua', '17:00', { choGvSua: true }), vw('xa', '17:31')]);
    assert(J(x.goi) === J([['a', 'dung']]), J(x.goi));
    await x.mo([vw('a', '17:20')]);
    assert(J(x.goi[1]) === J(['a']), `đổi giờ thì tính lại: ${J(x.goi)}`);
  }));

  await checkAsync('web · hạn 00:30 hôm sau: báo từ 23:30 hôm nay', () => trangGio('23:28', async (x) => {
    await x.mo([vw('a', '00:30', { due: '2026-12-24' })]); await x.di(1);
    assert(!x.goi.length, '23:29');
    await x.di(2);
    assert(J(x.goi) === J([['a']]), J(x.goi));
  }));

  await checkAsync('web · đang đặt ngày demo thì không chạy; đồng hồ máy lệch 3 giờ vẫn theo giờ máy chủ', async () => {
    await trangGio('16:30', async (x) => { await x.mo([vw('a', '17:00'), vw('b', '00:30')]); await x.di(60); assert(!x.goi.length, `ngày demo: ${J(x.goi)}`); }, { demo: true });
    await trangGio('15:58', async (x) => { await x.mo([vw('a', '17:00')]); await x.di(1); assert(!x.goi.length, 'chưa tới'); await x.di(2); assert(x.goi.length === 1, J(x.goi)); }, { lech: 3 * 3_600_000 });
  });

  await checkAsync('web · 21 việc cùng mốc → hai lời gọi (trần 20); máy chủ không có tin mới thì không tải lại danh sách', () => trangGio('16:30', async (x) => {
    x.tra = () => [200, { ok: true, n: 0 }];
    await x.mo(Array.from({ length: 21 }, (_, i) => vw(`v${i}`, '17:00')));
    assert(J(x.goi.map((g: string[]) => g.length)) === J([20, 1]) && x.lamMoi === 0, `${J(x.goi)} · ${x.lamMoi}`);
  }));

  await checkAsync('web · một việc vừa xong ở máy khác (404) không làm mất tin của việc còn lại, không gọi lặp; mất mạng thì lần sau báo lại', () => trangGio('16:30', async (x) => {
    x.tra = (viec: any[]) => (viec.some((v) => v.khoa === 'mat') ? [404, { error: 'x' }] : [200, { ok: true, n: viec.length }]);
    const ds = [vw('a', '17:00'), vw('mat', '17:00')];
    await x.mo(ds);
    assert(J(x.goi) === J([['a', 'mat'], ['a'], ['mat']]), J(x.goi));
    await x.mo([...ds]);
    assert(x.goi.length === 3, `404 không gọi lại: ${J(x.goi)}`);
    x.tra = () => [0, null]; await x.mo([vw('m', '17:00')]);
    x.tra = () => [200, { ok: true, n: 1 }]; await x.mo([vw('m', '17:00')]); await x.mo([vw('m', '17:00')]);
    assert(J(x.goi.slice(3)) === J([['m'], ['m']]), `mất mạng: ${J(x.goi)}`);
  }));
}
