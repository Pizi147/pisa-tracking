import { trongBoNho } from '../platform/nguCanhRequest.ts';
import { daoDuoc, type BanGhiDao } from '../platform/ghiDao.ts';
import { boMonBanGiaoCt } from '../normal/regular.ts';
import { db } from '../db.ts';
import { CON_PHIEU_SQL, CO_PHIEU_SQL, LENH_BI_THAY_SQL, LENH_TU_DUYET_SQL, PERMISSIONS, coPhieu, dotBanGiao, kyNangPhuTrach, hienMoiVao, mocLoTrinh, nhanCotBg, tenMonNgan, XEM_TOI_KHI_XONG, xemDen } from '../../../shared/domain/index.ts';
import { addDays } from '../util.ts';
import { demoToday } from '../demoConfig.ts';
import { boVaiBpxl, can, chiXemCaCn, emChiXemBoTro, lopSapNhan, lopXemTam, type Principal } from '../permissions.ts';
import { HV_DANG_HOC_SQL } from '../students/tamDung.ts';
import { MDK_SQL, PC_CU_LENH_SQL, cungGvTuPhanCong, docPhiaDich, giuMonLuc, monBoCua, monCuaLenh, type DongGiu, type PhanCongLop } from './banGiao.ts';
import { CON_LAM } from '../worklist/hieuLuc.ts';
import type { DaiHocVien, DaiLop, LopTruoc, PhieuChuyen } from '../../../shared/domain/index.ts';
import { mocKetKhoa, type TienDoMoc } from './schedule.ts';
import { demChotTheoLop, khoaLenhNguoiKhac, quyenLenh } from './lenhChuyen.ts';
import { EM_GV_CU_DA_DAY_SQL, hvNguoiNhanDoc } from './banGiaoGv.ts';
import { coTheRaLenh, duocChuyenLop, phanCongO } from './quyenChuyenLop.ts';
import { EM_KQDR_FT_SQL, KQDR_HIEN_NGAY, laChiAdmin } from '../normal/kyVong.ts';
import { TUAN_LUOT_SQL } from '../fasttrack/mt0.ts';

/**
 * DỮ LIỆU CÁC DẢI của mockup 20 — chỉ ĐỌC, cho hồ sơ lớp (A · H) và hồ sơ học viên (E). Chữ do web dựng từ các trường này (mã tuần qua `tuanLich`).
 * Nút theo QUYỀN ở `viewer`/`nut`: web không tự đoán vai (máy chủ vẫn kiểm lại ở từng đường).
 */

/**
 * Hồ sơ lớp: tối đa 3 câu (phân công · lệnh nguồn/đích/dòng môn/GVCN/số đợt KQĐR gộp một UNION · đếm chưa lệnh khi tới Cuối khoá).
 * PR-B: cùng UNION thêm phân công lớp nguồn + lớp đích (môn cùng GV — chủ SP 30/10), việc bàn giao đổi GV của lớp, GV cũ chỉ xem — không thêm lượt.
 */
/** MON-CT-1311 PR 2: một bộ nhớ cho cả lượt gọi (cả NGOÀI request) — bộ môn chương trình (`boMonCt`) đọc một lần, không một câu mỗi lệnh / em. */
export function daiLop(p: Principal, classId: number, o: { pr: TienDoMoc; ft: boolean; ct: string | null }): DaiLop { return trongBoNho(() => daiLopGoc(p, classId, o)); }
/** Lớp cũ của HV sắp đến / mới vào lớp này: hai tham số (lớp, từ ngày). */
const LOP_CU_SQL = `SELECT lop_nguon_id FROM lenh_chuyen_lop WHERE lop_dich_id = ? AND (trang_thai = 'cho' OR (trang_thai = 'da_chuyen' AND tuan_bat_dau >= ?))`;
function daiLopGoc(p: Principal, classId: number, o: { pr: TienDoMoc; ft: boolean; ct: string | null }): DaiLop {
  const conn = db();
  const homNay = demoToday();
  const ra = coTheRaLenh(p, classId);
  const tuMoi = addDays(homNay, -45), cu = [classId, tuMoi];   // tham số của `LOP_CU_SQL`
  const rows = conn.prepare(
    `SELECT 'nguon' AS k, l.id AS a, l.huong AS b, l.trang_thai AS c, l.tuan_bat_dau AS d, l.xac_nhan_luc AS e, CASE WHEN ${CON_PHIEU_SQL('l')} THEN l.han_gvcn END AS f, l.han_gvbm AS g, l.loi AS h
       FROM lenh_chuyen_lop l WHERE l.lop_nguon_id = ? AND l.trang_thai != 'huy' AND NOT ${LENH_BI_THAY_SQL('l')}   -- N255: bỏ quyết định đã có quyết định sau thay
     UNION ALL SELECT 'td', l.id, NULL, NULL, NULL, NULL, NULL, NULL, NULL   -- N273 c1: HV Tạm dừng giữ quyết định chờ — hạn bàn giao dừng (không tính vào hạn dải)
       FROM lenh_chuyen_lop l JOIN students s ON s.id = l.student_id WHERE l.lop_nguon_id = ? AND l.trang_thai = 'cho' AND s.status = 'inactive'
     UNION ALL SELECT 'dich', l.lop_nguon_id, n.code, l.trang_thai, l.tuan_bat_dau, l.xac_nhan_luc, l.student_id, s.full_name, ${CON_PHIEU_SQL('l')}   -- PR-85: HV sắp nhận có tên · h = có phiếu bàn giao
       FROM lenh_chuyen_lop l JOIN classes n ON n.id = l.lop_nguon_id JOIN students s ON s.id = l.student_id
      WHERE l.lop_dich_id = ? AND ((l.trang_thai = 'cho' AND NOT ${LENH_BI_THAY_SQL('l')}) OR (l.trang_thai = 'da_chuyen' AND l.tuan_bat_dau >= ? AND ${CO_PHIEU_SQL('l')}))   -- Sắp nhận đếm mọi HV như chuông; N268 ②: Đã nhận không phiếu → không đếm · N269 ⑫: HV đã rời lớp này không còn ở Đã nhận
     UNION ALL SELECT 'mon', b.lenh_id, b.mon, NULL, NULL, NULL, NULL, NULL, NULL
       FROM ban_giao_mon b WHERE b.lam_lai = 0 AND b.lenh_id IN (SELECT id FROM lenh_chuyen_lop WHERE lop_nguon_id = ?)
     UNION ALL SELECT 'gvcn', COUNT(*), NULL, NULL, NULL, NULL, NULL, NULL, NULL
       FROM teacher_assignments WHERE class_id = ? AND is_core = 1 AND status = 'active'
     UNION ALL SELECT 'ld', l.id, l.lop_dich_id, NULL, NULL, NULL, NULL, NULL, NULL
       FROM lenh_chuyen_lop l WHERE l.lop_nguon_id = ? AND l.trang_thai != 'huy' AND l.xac_nhan_luc IS NULL AND l.lop_dich_id IS NOT NULL
     UNION ALL SELECT 'mdk', l.id, ${MDK_SQL('l')}, l.mon_bo, NULL, NULL, NULL, NULL, NULL
       FROM lenh_chuyen_lop l WHERE l.lop_nguon_id = ? AND l.trang_thai != 'huy' AND l.xac_nhan_luc IS NULL
     UNION ALL SELECT 'ta', ta.class_id, c.programme_code, ta.user_id, ta.skill, ta.is_core, u.full_name, substr(ta.effective_from, 1, 10), NULL
       FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id JOIN users u ON u.id = ta.user_id
      WHERE ta.status = 'active' AND (ta.class_id = ? OR ta.class_id IN (SELECT lop_dich_id FROM lenh_chuyen_lop WHERE lop_nguon_id = ? AND trang_thai != 'huy' AND (xac_nhan_luc IS NULL OR trang_thai = 'cho'))
        OR ta.class_id IN (${LOP_CU_SQL}))
     UNION ALL SELECT 'tc', ta.class_id, NULL, ta.user_id, ta.skill, ta.is_core, u.full_name, substr(ta.effective_from, 1, 10), substr(ta.effective_to, 1, 10)   -- 43b-2 (N83): GV cũ còn giữ phần bàn giao của quyết định ra lúc họ dạy
       FROM teacher_assignments ta JOIN users u ON u.id = ta.user_id WHERE (ta.class_id = ? OR ta.class_id IN (${LOP_CU_SQL})) AND ${PC_CU_LENH_SQL('ta')}
     UNION ALL SELECT 'sap', l.id, l.student_id, s.full_name, l.lop_nguon_id, l.lop_dich_id, json_object('st', s.status, 'tt', l.trang_thai, 'huong', l.huong, 'tuan', l.tuan_bat_dau, 'ngay', substr(l.ngay_ra_lenh, 1, 10), 'xn', l.xac_nhan_luc, 'phieu', ${CON_PHIEU_SQL('l')},
         'ma', CASE WHEN l.lop_nguon_id = ? THEN d.code ELSE n.code END, 'ct', n.programme_code, 'mdk', ${MDK_SQL('l')}, 'bo', l.mon_bo),
         (SELECT group_concat(b.mon) FROM ban_giao_mon b WHERE b.lenh_id = l.id AND b.lam_lai = 0), (SELECT MAX(b.ghi_luc) FROM ban_giao_mon b WHERE b.lenh_id = l.id AND b.lam_lai = 0)   -- Đợt 42b: Sắp chuyển hai chiều + Mới vào (45 ngày = hạn dài nhất của nhãn)
       FROM lenh_chuyen_lop l JOIN students s ON s.id = l.student_id JOIN classes n ON n.id = l.lop_nguon_id JOIN classes d ON d.id = l.lop_dich_id
      WHERE l.id IN (SELECT id FROM lenh_chuyen_lop WHERE lop_nguon_id = ? AND trang_thai = 'cho' UNION ALL SELECT id FROM lenh_chuyen_lop WHERE lop_dich_id = ? AND (trang_thai = 'cho' OR (trang_thai = 'da_chuyen' AND tuan_bat_dau >= ?)))
        AND l.huong NOT IN ('dung_hoc', 'bao_luu') AND NOT ${LENH_BI_THAY_SQL('l')}
     UNION ALL SELECT 'giao', v.id, NULL, v.phu_trach_id, u.full_name, NULL, NULL, NULL, NULL
       FROM viec_ban_giao v JOIN users u ON u.id = v.phu_trach_id WHERE v.trang_thai = 'mo' AND (v.id = ? OR v.id IN (${LOP_CU_SQL})) AND ${CON_LAM('v.phu_trach_id')}
     UNION ALL SELECT 'giao', v.lop_id, v.mon, v.phu_trach_id, u.full_name, NULL, NULL, NULL, NULL
       FROM viec_ban_giao_mon v JOIN users u ON u.id = v.phu_trach_id WHERE v.trang_thai = 'mo' AND (v.lop_id = ? OR v.lop_id IN (${LOP_CU_SQL})) AND ${CON_LAM('v.phu_trach_id')}
     UNION ALL SELECT 'bgv', b.id, uc.full_name, b.trang_thai, b.han, b.nguoi_lam, b.xong_luc, b.nguoi_cu, b.hieu_luc
       FROM ban_giao_gv b JOIN users uc ON uc.id = b.nguoi_cu WHERE b.class_id = ? AND (b.trang_thai = 'mo' OR (b.trang_thai = 'xong' AND b.xong_luc >= ?))
     UNION ALL SELECT 'bgm', m.ban_giao_id, m.mon, um.full_name, m.nguoi_moi, NULL, NULL, NULL, NULL
       FROM ban_giao_gv_mon m JOIN ban_giao_gv b ON b.id = m.ban_giao_id JOIN users um ON um.id = m.nguoi_moi
      WHERE b.class_id = ? AND m.trang_thai = 'mo' AND (b.trang_thai = 'mo' OR (b.trang_thai = 'xong' AND b.xong_luc >= ?))
     UNION ALL SELECT 'bge', x.ban_giao_id, x.mon, x.student_id, NULL, NULL, NULL, NULL, NULL
       FROM ban_giao_gv_em x JOIN ban_giao_gv b ON b.id = x.ban_giao_id AND b.class_id = ? AND b.trang_thai = 'mo'
       JOIN enrollments e ON e.student_id = x.student_id AND e.class_id = b.class_id AND e.status = 'active' JOIN students s ON s.id = x.student_id AND ${HV_DANG_HOC_SQL('s')}
     UNION ALL SELECT 'hv', COUNT(*), NULL, NULL, NULL, NULL, NULL, NULL, NULL
       FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = ? AND e.status = 'active' AND ${HV_DANG_HOC_SQL('s')}
         AND EXISTS (SELECT 1 FROM ban_giao_gv b WHERE b.class_id = e.class_id AND b.trang_thai = 'mo' AND ${EM_GV_CU_DA_DAY_SQL('e', 'b.hieu_luc', 'b.tao_luc')})
     UNION ALL SELECT 'xt', d.khoa, um.full_name, d.nguoi_moi, d.hieu_luc, d.id, NULL, NULL, NULL
       FROM doi_phan_cong d JOIN users um ON um.id = d.nguoi_moi WHERE d.class_id = ? AND d.nguoi_cu = ? AND d.trang_thai = 'da_ap' AND d.xem_den IS NOT NULL
     UNION ALL SELECT 'kqdr', COUNT(DISTINCT substr(e.started_at, 1, 10)), NULL, NULL, NULL, NULL, NULL, NULL, NULL ${EM_KQDR_FT_SQL}`,
  ).all(classId, classId, classId, addDays(homNay, -14), classId, classId, classId, classId, classId, classId, ...cu, classId, ...cu, classId, classId, classId, tuMoi, classId, ...cu, classId, ...cu, classId, addDays(homNay, -14), classId, addDays(homNay, -14), classId, classId, classId, p.userId,
    classId, addDays(homNay, -KQDR_HIEN_NGAY)) as any[];
  const min = (xs: (string | null)[]) => xs.filter((x): x is string => !!x).sort()[0] ?? null;

  /* N153 ②: hạn rỗng = tắt "Tạo Bàn giao" (không phiếu). */
  const nguonHet = rows.filter((r) => r.k === 'nguon' && coPhieu(r.b) && !!r.f).map((r) => ({ ...r, id: r.a as number, tuan_bat_dau: r.d as string, xac_nhan_luc: r.e as string | null }));
  /* BAN-GIAO-DOT (chủ SP 26/11; PTA rà #2249): dải "a/b đã xác nhận" = các đợt (tuần chuyển) còn em chờ; hết chờ → đợt mới nhất — cùng hàm với panel và Công việc. */
  const nguon = dotBanGiao(nguonHet);
  const chuaXn = nguon.filter((r) => !r.e);
  const tamDung = new Set(rows.filter((r) => r.k === 'td').map((r) => r.a as number));
  const chuaXnChay = chuaXn.filter((r) => !tamDung.has(r.id));   // hạn đang chạy (HV Tạm dừng: mọi hạn dừng)
  const coGvcn = (rows.find((r) => r.k === 'gvcn')?.a ?? 0) > 0;
  const hanGvcn = min(chuaXnChay.map((r) => r.f));
  const qlThay = ra && (!coGvcn || (!!hanGvcn && homNay > hanGvcn));
  const banGiao = nguon.length && (chuaXn.length || nguon.some((r) => r.c === 'cho'))
    ? { daXacNhan: nguon.length - chuaXn.length, tong: nguon.length, hanGvcn } : null;

  const daGhi = new Map<string, Set<number>>();
  for (const r of rows.filter((x) => x.k === 'mon')) {
    if (!daGhi.has(r.b)) daGhi.set(r.b, new Set());
    daGhi.get(r.b)!.add(r.a);
  }
  /* Chủ SP 30/10: môn ở lớp mới vẫn đúng GV cũ dạy → không cần bàn giao (không tính vào số em của GVBM). */
  const pcLop: PhanCongLop = new Map([[classId, { ct: o.ct, rows: [] }]]);
  for (const r of rows.filter((x) => x.k === 'ta')) {
    const x = pcLop.get(r.a) ?? { ct: (r.b ?? null) as string | null, rows: [] };
    x.rows.push({ user_id: r.c, skill: r.d ?? null, is_core: r.e });
    pcLop.set(r.a, x);
  }
  /* TL-HVL: phân công của người xem ở lớp lấy từ các dòng `ta` vừa đọc — không theo phiên: đổi góc nhìn làm rỗng `p.assignments`. */
  const cuaToi = pcLop.get(classId)!.rows.filter((r) => r.user_id === p.userId);
  const pc = { gvcn: cuaToi.some((r) => !!r.is_core), kyNang: new Set(cuaToi.flatMap((r) => (r.skill ? [r.skill] : []))) };
  const cung = cungGvTuPhanCong(rows.filter((x) => x.k === 'ld').map((r) => ({ id: r.a as number, lop_nguon_id: classId, lop_dich_id: r.b as number })), pcLop);
  /* Audit 03/11 F05: W1 · W2 riêng; em không học môn (N13) không tính. Lệnh đã xác nhận không có dòng `mdk` — đủ môn như cũ. */
  const mdk = new Map(rows.filter((r) => r.k === 'mdk').map((r) => [r.a as number, (r.b ?? null) as string | null]));
  const bo = new Map(rows.filter((r) => r.k === 'mdk').map((r) => [r.a as number, monBoCua({ mon_bo: r.c })]));   // L05 c7: môn đã bỏ khỏi bàn giao
  const hoc = (lenhId: number, m: string) => boMonBanGiaoCt(o.ct, mdk.get(lenhId)).includes(m) && !bo.get(lenhId)?.has(m);
  /* #8 (G4-06): GVCN dạy luôn môn → viết trong phiếu GVCN (dải "Bàn giao"), không thêm dải môn; GVBM nhiều môn → MỘT dải "Bàn giao môn L · R". */
  const banGiaoMon = gopMonDai(chuaXn.length && !pc.gvcn
    ? boMonBanGiaoCt(o.ct).filter((m) => kyNangPhuTrach(o.ct, m).some((k) => pc.kyNang.has(k))).map((m) => {
      const can = nguon.filter((r) => hoc(r.a, m) && !cung.get(r.a)?.mon.has(m));
      return {
        mon: m, monNgan: tenMonNgan(o.ct, m), daGhi: can.filter((r) => daGhi.get(m)?.has(r.a)).length, tong: can.length,
        han: min(chuaXnChay.filter((r) => hoc(r.a, m) && !daGhi.get(m)?.has(r.a) && !cung.get(r.a)?.mon.has(m)).map((r) => r.g)),
      };
    }).filter((x) => x.tong > 0)
    : []);
  const { banGiaoGv, xemTam } = daiBanGiaoGv(p, classId, o.ct, rows, ra, homNay);

  const nhom = (dich: any[]) => dich.length
    ? {
      n: dich.length, tuLop: [...new Map(dich.map((r) => [r.a as number, { id: r.a as number, code: r.b as string }])).values()],
      tuan: min(dich.map((r) => r.d))!, daXacNhan: dich.filter((r) => !!r.e).length,
    } : null;
  const dsSap = rows.filter((r) => r.k === 'dich' && r.c === 'cho');
  /* PR-85 (N305): "Sắp nhận" ghi tên HV (≤ 3); bấm mở hồ sơ khi người xem có quyền xem HV ở lớp đang học. */
  /* N268 ②: phần "đã xác nhận" chỉ tính HV có phiếu; nút Xem mở lớp nguồn có phiếu đã xác nhận (lớp không phiếu mở ra rỗng). */
  const coBg = dsSap.filter((r) => !!r.h), xnBg = coBg.filter((r) => !!r.e);
  const hvSap = (ds: any[]) => (dsSap.length <= 3 ? ds.map((r) => ({ id: r.f as number, ten: r.g as string, mo: can(p, PERMISSIONS.STUDENT_VIEW, { classId: r.a as number }) })) : []);
  const sapNhan = nhom(dsSap) && { ...nhom(dsSap)!, phieu: coBg.length, daXacNhan: xnBg.length, lopXem: (xnBg[0]?.a ?? null) as number | null, hv: hvSap(dsSap),
    dot: [...new Set(dsSap.map((r) => r.d as string))].sort().map((tuan) => { const ds = dsSap.filter((r) => r.d === tuan), g = nhom(ds)!; return { tuan, n: g.n, tuLop: g.tuLop, hv: hvSap(ds) }; }) };
  const daNhan = nhom(rows.filter((r) => r.k === 'dich' && r.c === 'da_chuyen'));
  /* BAN-GIAO-2: lớp nguồn — lệnh đã chuyển ≤ 14 ngày khi dải Bàn giao đã hết (xác nhận đủ): người viết vẫn có chỗ mở / sửa phiếu. */
  /* Dải "Đã chuyển" (hết đợt chờ): đợt mới nhất (cùng hàm) — panel mở không chọn em cũng ra đúng đợt này. */
  const daDi = banGiao ? [] : nguon.filter((r) => r.c === 'da_chuyen' && r.d >= addDays(homNay, -14));
  const daChuyen = daDi.length ? { daXacNhan: daDi.filter((r) => !!r.e).length, tong: daDi.length } : null;

  /* OV-3b: thanh nhắc "Lộ trình tiếp theo" (Quản lý, lớp thường) — CÙNG hàm với việc QL "Chốt lộ trình" (N20: từ thứ Hai tuần trước Final, còn em chưa chốt). */
  const den = o.pr?.finalWeekStart ? homNay >= mocLoTrinh(o.pr.finalWeekStart).nhacTu : mocKetKhoa(o.pr, homNay).hetKhoa;   // lọc rẻ trước khi đếm
  /* GD-6 (mockup ② K6): dải hiện cho MỌI người xem lớp khi lớp tới bước chốt (lời 40) — "6/6 em đã chốt" vẫn hiện tới hết khoá; nút "Cuối khoá ›"
     (QL quyết hướng, GV ghi nhận xét). Một câu đếm cho đúng lớp này (`demChotTheoLop`, cùng câu với việc QL). Lớp liên tục (không số tuần) không có. */
  const d = !o.ft && den && o.pr?.totalWeeks ? demChotTheoLop([classId]).get(classId) : undefined;
  const hanChot = d?.chuaLenh && o.pr?.finalWeekStart ? mocLoTrinh(o.pr.finalWeekStart).hanChot : null;
  const loTrinh: DaiLop['loTrinh'] = d ? { hanChot, tong: d.tong, daChot: d.tong - d.chuaLenh, do: !!hanChot && homNay > hanChot } : null;
  /* PR-S5F-a: lệnh lỗi (kể cả Dừng học hẳn) — Quản lý thấy ngay ở hồ sơ lớp để sửa (trang Cuối khoá). R5.3: lớp FT không còn dải này (không còn Chuyển tiếp lớp). */
  const loi = ra && !o.ft ? rows.filter((r) => r.k === 'nguon' && r.c === 'cho' && r.h) : [];
  const chuaChuyenDuoc = loi.length ? { n: loi.length, loi: loi[0].h as string } : null;
  /* OV-3c: số đợt "Kết quả đầu ra" lớp FT còn trong 4 tuần — 0 thì web ẩn cách xem (Admin luôn 0, máy chủ chặn đường đọc). */
  const kqdrDot = laChiAdmin(p) ? 0 : rows.find((r) => r.k === 'kqdr')?.a ?? 0;   // đường đọc kiểm `attempt.view`; ở đây không gọi `can()` (thêm câu tra chi nhánh)
  const lich = !ra && !cuaToi.length ? lopSapNhan(p).get(classId) : undefined;
  const sapDay = lich ? { tu: lich[0].tu, monNgan: [...new Set(lich.filter((x) => x.tu === lich[0].tu).map((x) => nhanCotBg(o.ct, x.khoa)))] } : null;
  const { sapChuyen, moiVao } = sapVaMoiVao(p, classId, rows, pcLop, homNay);
  const oMoi = new Set(moiVao.map((x) => x.studentId));
  const gop = { banGiao: nguon.every((r) => r.c === 'cho'), sapNhan: true, daNhan: rows.every((r) => r.k !== 'dich' || r.c !== 'da_chuyen' || oMoi.has(r.f)) };
  return { sapChuyen, moiVao, gop, loTrinh, banGiao, daChuyen, kqdrDot, banGiaoMon, sapNhan, daNhan, chuaChuyenDuoc, banGiaoGv, xemTam, sapDay, viewer: { coTheRaLenh: ra, laGvcn: pc.gvcn, xacNhanDuoc: pc.gvcn || qlThay } };
}

/**
 * Đợt 42b (N497 ②, N498): HV sắp đi / sắp đến và nhãn Mới vào, từ các vế `sap`, `ta`, `giao` của `daiLop` (0 câu thêm). Ai còn nợ: cùng luật việc Bàn giao
 * (`viecBanGiaoGoc`): người giữ môn / GVCN ngày ra quyết định của từng HV (`giuMonLuc`); việc đã giao tay thì người được giao; GVCN ghi môn mình trong phần GVCN; bỏ môn HV không học, môn đã bỏ, môn cùng GV ở lớp mới.
 */
function lenhConNo(p: Principal, classId: number | null, rows: any[], pcLop: PhanCongLop) {
  const ds = rows.filter((r) => r.k === 'sap').map((r) => ({ id: r.a as number, sid: r.b as number, ten: r.c as string, lop_nguon_id: r.d as number, lop_dich_id: r.e as number,
    ...(JSON.parse(r.f) as { st: string; tt: string; huong: string; tuan: string; ngay: string; xn: string | null; phieu: number; ma: string; ct: string | null; mdk: string | null; bo: string | null }),
    mon: new Set(String(r.g ?? '').split(',').filter(Boolean)), monLuc: (r.h ?? null) as string | null }));
  for (const l of ds) if (!pcLop.has(l.lop_nguon_id)) pcLop.set(l.lop_nguon_id, { ct: l.ct, rows: [] });
  const ten = new Map<number, string>(rows.flatMap((r) => (r.k === 'ta' || r.k === 'tc' ? [[r.c, r.f]] : r.k === 'giao' ? [[r.c, r.d]] : []) as [number, string][]));
  const giao = new Map<string, number>(rows.filter((r) => r.k === 'giao').map((r) => [r.b ? `${r.a}:${r.b}` : String(r.a), r.c]));
  const giu = new Map<number, (DongGiu & { userId: number })[]>();
  for (const r of rows) if (r.k === 'ta' || r.k === 'tc') (giu.get(r.a) ?? giu.set(r.a, []).get(r.a)!).push({ userId: r.c, skill: r.d ?? null, core: !!r.e, tu: r.g, den: r.h ?? null });
  const cung = cungGvTuPhanCong(ds, pcLop), khongBpxl = boVaiBpxl(p), xem = new Map<number, boolean>();
  const xemLop = (id: number) => {
    if (!xem.has(id)) xem.set(id, !!pcLop.get(id)?.rows.some((r) => r.user_id === p.userId) || can(khongBpxl, PERMISSIONS.STUDENT_VIEW, { classId: id }));
    return xem.get(id)!;
  };
  const cho = (l: (typeof ds)[number], keDung = false): DaiLop['sapChuyen'][number]['cho'] => {
    if (!l.phieu || (l.st !== 'active' && !keDung)) return [];   // HV tạm dừng: việc Bàn giao cũng không còn (`viecBanGiaoGoc`)
    const no = (u: number | null | undefined, mon: string | null) => ({ ten: u ? ten.get(u) ?? null : null, toi: u === p.userId, mon });
    const luc = (m: string) => [...giuMonLuc(giu.get(l.lop_nguon_id) ?? [], l.ct, m, l.ngay)], bo = monBoCua({ mon_bo: l.bo });
    const cnGiao = giao.get(String(l.lop_nguon_id)), cn = luc('gvcn');
    const gv = (m: string) => { const pt = giao.get(`${l.lop_nguon_id}:${m}`); return (pt ? [pt] : luc(m)).filter((u) => u !== cnGiao && !cn.includes(u)); };
    return [
      ...monCuaLenh(l.ct, l.mdk, l.mon, !!l.xn, bo).filter((m) => !l.mon.has(m) && !cung.get(l.id)?.mon.has(m)).flatMap((m) => gv(m).map((u) => no(u, m))),
      ...(l.xn ? [] : [no(cnGiao ?? cn[0], null)]),
    ];
  };
  /* Cùng quyền đọc phiếu `phieuBanGiao`: phía lớp cũ (kể cả người được giao) đọc hết; phía lớp mới theo `docPhiaDich` (đọc trước: chỉ ở hồ sơ của chính lớp đến). */
  const doc = (l: (typeof ds)[number], no: { toi: boolean }[]) => !!l.phieu && (no.some((x) => x.toi) || xemLop(l.lop_nguon_id) || !!docPhiaDich({ xacNhanLuc: l.xn, trangThai: l.tt }, xemLop(l.lop_dich_id), l.lop_dich_id === classId && !!pcLop.get(classId)?.rows.some((r) => r.user_id === p.userId)));
  return { ds, cho, doc };
}
function sapVaMoiVao(p: Principal, classId: number, rows: any[], pcLop: PhanCongLop, homNay: string): Pick<DaiLop, 'sapChuyen' | 'moiVao'> {
  if (!rows.some((r) => r.k === 'sap')) return { sapChuyen: [], moiVao: [] };
  const { ds, cho, doc } = lenhConNo(p, classId, rows, pcLop);
  const xemEm = emChiXemBoTro(p, classId);   // người dạy bổ trợ, GV chấm chéo chỉ mở được hồ sơ HV của mình (như bảng HV ngay dưới)
  return {
    sapChuyen: ds.filter((l) => l.tt === 'cho').sort((a, b) => a.tuan.localeCompare(b.tuan) || a.id - b.id).map((l) => {
      const di = l.lop_nguon_id === classId, no = cho(l);
      return { lenhId: l.id, studentId: l.sid, ten: l.ten, chieu: di ? 'di' : 'den', lopId: di ? l.lop_dich_id : l.lop_nguon_id, lop: l.ma, huong: l.huong, tuan: l.tuan, phieu: !!l.phieu, doc: doc(l, no),
        mo: di ? !xemEm || xemEm.has(l.sid) : can(p, PERMISSIONS.STUDENT_VIEW, { classId: l.lop_nguon_id }), nghi: l.st !== 'active', cho: no };
    }),
    moiVao: ds.filter((l) => l.tt === 'da_chuyen' && l.phieu).flatMap((l) => {
      const no = cho(l), du = no.length || l.st !== 'active' ? null : [l.xn, l.monLuc].filter((x): x is string => !!x).sort().at(-1)?.slice(0, 10) ?? null;   // ponytail: `ghi_luc` là lần sửa cuối; sửa câu sau khi đủ thì nhãn dài thêm
      return hienMoiVao({ vao: l.tuan, du, homNay }) ? [{ studentId: l.sid, lenhId: l.id, phieu: doc(l, no) }] : [];
    }),
  };
}

/**
 * PR-B: dải bàn giao đổi GV của hồ sơ lớp (từ các vế UNION của `daiLop`). Việc đang mở: người viết (`viet`) + QL / GV cũ (`doc`); việc xong
 * ≤ 14 ngày: GV mới + QL (`doc`). GV cũ chỉ xem (đã hết ô ở lớp, còn hạn xem): dải "Chỉ xem · …" + việc bàn giao của chính người đó.
 */
function daiBanGiaoGv(p: Principal, classId: number, ct: string | null, rows: any[], ql: boolean, homNay: string): Pick<DaiLop, 'banGiaoGv' | 'xemTam'> {
  const cot = rows.filter((r) => r.k === 'bgm');
  const gop = rows.filter((r) => r.k === 'bge');
  const tong = rows.find((r) => r.k === 'hv')?.a ?? 0;
  const banGiaoGv: DaiLop['banGiaoGv'] = [];
  /* Đợt 77c (N581 câu 16): GV nhận môn thấy dải từ lúc có HV đã xác nhận. Chỉ người nhận mới thêm một câu. */
  const nhan = hvNguoiNhanDoc(p, rows.filter((r) => r.k === 'bgv' && r.c === 'mo' && cot.some((x) => x.a === r.a && x.d === p.userId)).map((r) => r.a as number));
  for (const b of rows.filter((r) => r.k === 'bgv')) {
    const c = cot.filter((x) => x.a === b.a).sort((x, y) => Number(x.b === 'gvcn') - Number(y.b === 'gvcn'));   // kỹ năng trước, GVCN cuối (như phiếu)
    if (!c.length) continue;
    const mo = b.c === 'mo';
    const viet = mo && (b.e === p.userId || (ql && (b.e === null || homNay > b.d)));
    const thay = mo ? viet || ql || b.g === p.userId : ql || c.some((x) => x.d === p.userId);
    const em = new Map<number, Set<string>>();
    for (const x of gop.filter((y) => y.a === b.a)) em.set(x.c, (em.get(x.c) ?? new Set()).add(x.b));
    const doc = thay ? 0 : [...em.keys()].filter((id) => nhan.get(b.a)?.has(id)).length;
    if (!thay && !doc) continue;
    banGiaoGv.push({
      id: b.a, monNgan: c.map((x) => nhanCotBg(ct, x.b)), nguoiMoi: [...new Set(c.map((x) => x.c as string))].join(', '), nguoiCu: b.b,
      du: !thay ? doc : mo ? [...em.values()].filter((s) => c.every((x) => s.has(x.b))).length : tong, tong: mo ? tong : 0, han: b.d, vai: viet ? 'viet' : thay ? 'doc' : 'nhan', xong: !mo,
    });
  }
  /* Mỗi môn theo lần giao CUỐI của môn đó; cùng người, cùng ngày thì gộp một cụm (N388, Đợt 24a mục 8). */
  const xt = rows.filter((r) => r.k === 'xt').sort((x, y) => x.e - y.e);
  const con = lopXemTam(p, homNay).find((x) => x.classId === classId);
  const cua = banGiaoGv.find((x) => !x.xong && rows.some((r) => r.k === 'bgv' && r.a === x.id && r.g === p.userId)) ?? null;
  const giao = new Map<string, NonNullable<DaiLop['xemTam']>['giao'][number]>();
  for (const [khoa, r] of new Map(xt.map((x) => [x.a as string, x]))) {
    const g = giao.get(`${r.c}|${r.d}`) ?? { id: r.c, ten: r.b, monNgan: [] as string[], tu: r.d };
    const mon = nhanCotBg(ct, khoa);
    if (!g.monNgan.includes(mon)) g.monNgan.push(mon);
    giao.set(`${r.c}|${r.d}`, g);
  }
  const xemTam: DaiLop['xemTam'] = con && xt.length ? {
    giao: [...giao.values()], den: xt.map((r) => xemDen(r.d as string)).sort().reverse()[0], ...(con.den === XEM_TOI_KHI_XONG && !cua ? { conViec: true as const } : {}),   // N68: cùng hàm với quyền (`xemCuDen`), không đọc mốc đã lưu
    banGiao: cua ? { id: cua.id, du: cua.du, tong: cua.tong } : null,
  } : null;
  return { banGiaoGv, xemTam };
}

/** Hồ sơ HV (E): lệnh đang chờ hoặc đã chuyển ≤ 14 ngày (Q17) — 2 câu. */
/** MON-CT-1311 PR 2: một bộ nhớ cho cả lượt gọi (cả NGOÀI request) — bộ môn chương trình (`boMonCt`) đọc một lần, không một câu mỗi lệnh / em. */
export function daiHocVien(p: Principal, studentId: number): DaiHocVien | null { return trongBoNho(() => daiHocVienGoc(p, studentId)); }
function daiHocVienGoc(p: Principal, studentId: number): DaiHocVien | null {
  const conn = db();
  const homNay = demoToday();
  const l = conn.prepare(
    `SELECT l.*, n.code AS nguon, n.programme_code AS ct, d.code AS dich, d.programme_code AS ct_dich, u.full_name AS ra, xn.full_name AS xn_ten, ${LENH_TU_DUYET_SQL('l')} AS tu_duyet,
            (SELECT GROUP_CONCAT(b.mon) FROM ban_giao_mon b WHERE b.lenh_id = l.id AND b.lam_lai = 0) AS mon_da_ghi, ${MDK_SQL('l')} AS mdk,
            (SELECT status FROM students WHERE id = l.student_id) AS hv_status,
            CASE WHEN l.trang_thai = 'cho' AND l.huong = 'fast_track' THEN (SELECT ${TUAN_LUOT_SQL('a')} FROM assessment_attempts a JOIN learning_cycles cy ON cy.id = a.cycle_id
              WHERE a.student_id = l.student_id AND a.kind = 'mt0' AND a.status != 'cancelled' AND cy.status = 'active' ORDER BY a.id DESC LIMIT 1) END AS mt0_tuan,
            (SELECT g.id FROM ghi_dao g WHERE l.trang_thai = 'da_chuyen' AND g.loai = 'lenh.chuyen_ngay' AND g.bang = 'students' AND g.doi_tuong_id = l.student_id
              AND g.dao_luc IS NULL AND g.luc >= l.thi_hanh_luc ORDER BY g.id DESC LIMIT 1) AS dao,
            (SELECT json_group_array(json_array(ta.class_id, ta.user_id, ta.skill, ta.is_core)) FROM teacher_assignments ta
              WHERE ta.status = 'active' AND ta.class_id IN (l.lop_nguon_id, l.lop_dich_id)) AS pc_json
       FROM lenh_chuyen_lop l JOIN classes n ON n.id = l.lop_nguon_id LEFT JOIN classes d ON d.id = l.lop_dich_id
       LEFT JOIN users u ON u.id = l.nguoi_ra_lenh LEFT JOIN users xn ON xn.id = l.xac_nhan_boi
      WHERE l.student_id = ? AND (l.trang_thai = 'cho' OR (l.trang_thai = 'da_chuyen' AND l.tuan_bat_dau >= ?))
      ORDER BY l.id DESC LIMIT 1`,
  ).get(studentId, addDays(homNay, -14)) as any;
  if (!l) return deXuatDangCho(conn, studentId);
  const pc = phanCongO(conn, p.userId, l.lop_nguon_id);
  const ra = coTheRaLenh(p, l.lop_nguon_id);
  /* Chủ SP 30/10: môn cùng GV ở lớp mới tính như đã bàn giao (không cần câu). */
  const pcLop: PhanCongLop = new Map();
  pcLop.set(l.lop_nguon_id, { ct: l.ct ?? null, rows: [] });
  if (l.lop_dich_id) pcLop.set(l.lop_dich_id, { ct: l.ct_dich ?? null, rows: [] });
  for (const [classId, user_id, skill, is_core] of JSON.parse(l.pc_json ?? '[]') as any[][]) pcLop.get(classId)?.rows.push({ user_id, skill, is_core });
  const cung = cungGvTuPhanCong([l], pcLop).get(l.id);   // cùng câu, không thêm lượt — VH3: cả sau GVCN xác nhận (nút Bàn giao môn của GVBM còn sau đó)
  const daGhi = new Set<string>([...String(l.mon_da_ghi ?? '').split(',').filter(Boolean), ...(cung?.mon ?? [])]);
  const mons = boMonBanGiaoCt(l.ct, l.mdk).filter((m) => !monBoCua(l).has(m));   // L05 c7
  const phieu = coPhieu(l.huong) && !!l.han_gvcn;   // N153 ②: tắt "Tạo Bàn giao" → hạn rỗng, không phiếu
  const qlThay = ra;   // VH3 (N64, chủ SP 22/11): QL lớp nguồn làm thay mọi lúc — như máy chủ `quyenBanGiao` (trước: chỉ khi quá hạn GVCN)
  const nut: DaiHocVien['nut'] = [];
  /* #8 (G4-06): mọi môn còn thiếu của người xem — MỘT nút (mở bảng nhiều cột); GVCN viết trong phiếu GVCN, không thêm nút môn. */
  const monToiDs = pc.gvcn ? [] : mons.filter((m) => !daGhi.has(m) && kyNangPhuTrach(l.ct, m).some((k) => pc.kyNang.has(k)));
  const monToi = monToiDs.length ? monToiDs.join(',') : null;
  if (phieu && !l.xac_nhan_luc && l.trang_thai !== 'huy' && (pc.gvcn || qlThay)) nut.push('ban-giao');
  /* VH3 (N78 · N80): việc GVBM bắt đầu SAU khi GVCN xác nhận — nút môn không mất lúc đó (trước: chỉ khi chưa xác nhận). */
  if (phieu && l.trang_thai !== 'huy' && monToi) nut.push('ban-giao-mon');
  /* VH3: nút Huỷ theo đúng quyền máy chủ `huyLenh` (lệnh cuối khoá do Head ra — CX không huỷ được, trước hiện nút rồi 403). N286: cả Admin / TVV chuyển lớp được (không cần `ra`). */
  const suaDuoc = l.trang_thai === 'cho' && quyenLenh(p, l);
  if (suaDuoc) nut.push('huy-lenh');   // PR-S5F-a: cả lệnh đã tới tuần mà chưa chuyển được
  if (phieu && (l.xac_nhan_luc || l.trang_thai === 'da_chuyen')) nut.push('doc-ban-giao');   // ai xem được hồ sơ thì đọc được phiếu đã xác nhận / đã chuyển (Q15)
  /* N273 c13: lệnh "Chuyển ngay" còn bản ghi Hoàn tác → nút cho người chuyển lớp được (cùng cổng `hoanTacChuyenNgay`); lệnh theo tuần không có bản ghi → không nút. */
  /* Chỉ khi còn đảo được (`daoDuoc`: mọi dòng còn đúng "sau") — bản chép thật 17/12: 8/8 lần chuyển ngay > 1 tuần đã có thay đổi sau, nút sẽ luôn báo lỗi. */
  const dao = l.dao && duocChuyenLop(p, l.lop_nguon_id) && !khoaLenhNguoiKhac(p, l)
    && daoDuoc(db().prepare('SELECT * FROM ghi_dao WHERE id = ?').get(l.dao) as BanGhiDao | null) ? l.dao as number : null;
  if (dao) nut.push('hoan-tac-chuyen');
  return {
    loai: l.trang_thai === 'cho' ? 'sap' : 'da', lenhId: l.id, lopNguon: { id: l.lop_nguon_id, code: l.nguon },
    lopDich: l.lop_dich_id ? { id: l.lop_dich_id, code: l.dich } : null, huong: l.huong, tuan: l.tuan_bat_dau, nguoiRaLenh: l.tu_duyet ? null : l.ra ?? null, tuDuyet: !!l.tu_duyet, ngayRaLenh: l.ngay_ra_lenh, mt0Tuan: l.mt0_tuan ?? null,
    banGiao: phieu ? {   // N273 c1: HV Tạm dừng — mọi hạn dừng (hạn GVCN không hiện)
      soMon: mons.length, daGhi: daGhi.size, mon: mons.map((m) => ({ ngan: tenMonNgan(l.ct, m), xong: daGhi.has(m) })), hanGvcn: l.hv_status === 'inactive' ? null : l.han_gvcn ?? null, daXacNhan: !!l.xac_nhan_luc, nguoiXacNhan: l.xn_ten ?? null,
      ngayXacNhan: l.xac_nhan_luc ?? null, thay: !!l.xac_nhan_thay,
    } : null,
    loi: ra || suaDuoc ? l.loi ?? null : null,   // "Chưa chuyển được: …" chỉ cho người sửa được quyết định
    nut,
    mon: monToi ? { ma: monToi, ngan: monToiDs.map((m) => tenMonNgan(l.ct, m)).join(' · ') } : null,
    ...(dao ? { dao } : {}),
  };
}

/** Các quyết định `ds` (id, cung) kèm phân công, việc giao tay của các lớp `lm` (lop, cu = lớp cũ): đủ vế cho `lenhConNo`. */
const lenhKemPcSql = () => `SELECT 'sap' AS k, l.id AS a, l.student_id AS b, s.full_name AS c, l.lop_nguon_id AS d, l.lop_dich_id AS e, json_object('st', s.status, 'tt', l.trang_thai, 'huong', l.huong, 'tuan', l.tuan_bat_dau,
           'ngay', substr(l.ngay_ra_lenh, 1, 10), 'xn', l.xac_nhan_luc, 'phieu', ${CON_PHIEU_SQL('l')}, 'thay', ${LENH_BI_THAY_SQL('l')}, 'ma', n.code, 'ct', n.programme_code, 'mdk', ${MDK_SQL('l')}, 'bo', l.mon_bo, 'cung', (SELECT cung FROM ds WHERE ds.id = l.id), 'maDich', d.code, 'nguoi', ur.full_name, 'lyDo', l.ly_do) AS f,
           (SELECT group_concat(b.mon) FROM ban_giao_mon b WHERE b.lenh_id = l.id AND b.lam_lai = 0) AS g, (SELECT MAX(b.ghi_luc) FROM ban_giao_mon b WHERE b.lenh_id = l.id AND b.lam_lai = 0) AS h
         FROM lenh_chuyen_lop l JOIN students s ON s.id = l.student_id JOIN classes n ON n.id = l.lop_nguon_id LEFT JOIN classes d ON d.id = l.lop_dich_id LEFT JOIN users ur ON ur.id = l.nguoi_ra_lenh WHERE l.id IN (SELECT id FROM ds)
       UNION ALL SELECT 'ta', ta.class_id, c.programme_code, ta.user_id, ta.skill, ta.is_core, u.full_name, substr(ta.effective_from, 1, 10), NULL
         FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id JOIN users u ON u.id = ta.user_id WHERE ta.status = 'active' AND ta.class_id IN (SELECT lop FROM lm)
       UNION ALL SELECT 'tc', ta.class_id, NULL, ta.user_id, ta.skill, ta.is_core, u.full_name, substr(ta.effective_from, 1, 10), substr(ta.effective_to, 1, 10)
         FROM teacher_assignments ta JOIN users u ON u.id = ta.user_id WHERE ta.class_id IN (SELECT lop FROM lm WHERE cu = 1) AND ${PC_CU_LENH_SQL('ta')}
       UNION ALL SELECT 'giao', v.id, NULL, v.phu_trach_id, u.full_name, NULL, NULL, NULL, NULL
         FROM viec_ban_giao v JOIN users u ON u.id = v.phu_trach_id WHERE v.trang_thai = 'mo' AND v.id IN (SELECT lop FROM lm WHERE cu = 1) AND ${CON_LAM('v.phu_trach_id')}
       UNION ALL SELECT 'giao', v.lop_id, v.mon, v.phu_trach_id, u.full_name, NULL, NULL, NULL, NULL
         FROM viec_ban_giao_mon v JOIN users u ON u.id = v.phu_trach_id WHERE v.trang_thai = 'mo' AND v.lop_id IN (SELECT lop FROM lm WHERE cu = 1) AND ${CON_LAM('v.phu_trach_id')}`;
/**
 * Đợt 43a (N477 mục 6f, N496 ③): các lần chuyển lớp CÙNG lộ trình của một HV (đầu hồ sơ "từ FT 21, FT 18", mới trước) và nhãn Mới vào của lớp đang học. MỘT câu theo
 * `ix_lenh_hv`; nhãn đi qua đúng `sapVaMoiVao` của Hồ sơ Lớp, nhận mọi hướng vào lớp (cả lên Fast Track), chỉ ở lộ trình hiện tại (`lt.nay`). Lần chuyển mở hoặc đóng
 * lộ trình có ngày trùng mốc của lộ trình nên lớp trước so chặt hai đầu.
 */
export function lopTruocCua(p: Principal, studentId: number, lt: { tu: string; den: string | null; nay: boolean }, lopNay: number | null): { lopTruoc: LopTruoc[]; moiVao: { lenhId: number; phieu: boolean } | null } {
  return trongBoNho(() => {
    const homNay = demoToday();
    const rows = db().prepare(
      `WITH ds AS (SELECT l.id, l.lop_nguon_id AS n, l.lop_dich_id AS d, l.tuan_bat_dau AS tu, l.huong = 'chuyen_lop' AND l.tuan_bat_dau > ?2 AND l.tuan_bat_dau < ?3 AS cung FROM lenh_chuyen_lop l
          WHERE l.student_id = ?1 AND l.trang_thai = 'da_chuyen' AND (cung OR (l.lop_dich_id = ?4 AND l.tuan_bat_dau >= ?5 AND l.huong NOT IN ('dung_hoc', 'bao_luu')))),
        lm AS (SELECT n AS lop, 1 AS cu FROM ds WHERE d = ?4 AND tu >= ?5 UNION SELECT d, 0 FROM ds WHERE d = ?4 AND tu >= ?5)
       ${lenhKemPcSql()}`,
    ).all(studentId, lt.tu, lt.den ?? '9999', (lt.nay && lopNay) || 0, addDays(homNay, -45)) as any[];
    const sap = rows.filter((r) => r.k === 'sap').sort((a, b) => b.a - a.a);
    if (!sap.length) return { lopTruoc: [], moiVao: null };
    const xem = xemLenhCua(p, studentId);
    const lopTruoc = sap.filter((r) => JSON.parse(r.f).cung).map((r) => {
      const x = JSON.parse(r.f) as LenhF, mo = xem(r);
      return { lenhId: r.a as number, code: x.ma, coPhieu: !!x.phieu, doc: !!x.phieu && mo, ...(!x.phieu && mo ? { chuyen: phieuChuyen(x) } : {}) };
    });
    const moi = lt.nay && lopNay ? sap.find((r) => r.e === lopNay && !JSON.parse(r.f).thay) : undefined;
    const pcLop: PhanCongLop = new Map();
    for (const r of rows) if (r.k === 'ta') (pcLop.get(r.a) ?? pcLop.set(r.a, { ct: r.b ?? null, rows: [] }).get(r.a)!).rows.push({ user_id: r.c, skill: r.d ?? null, is_core: r.e });
    const m = moi ? sapVaMoiVao(p, lopNay!, [moi, ...rows.filter((r) => r.k !== 'sap')], pcLop, homNay).moiVao[0] : undefined;
    return { lopTruoc, moiVao: m ? { lenhId: m.lenhId, phieu: m.phieu } : null };
  });
}

type LenhF = { ma: string; maDich: string | null; phieu: number; huong: string; tuan: string; nguoi: string | null; lyDo: string | null };
const phieuChuyen = (x: LenhF): PhieuChuyen => ({ tu: x.ma, den: x.maDich ?? '', tuan: x.tuan, nguoi: x.nguoi, lyDo: x.lyDo?.trim() || null });
/** Cùng cửa đọc với `phieuBanGiao` (quyết định đã chuyển): xem được lớp cũ, lớp mới, hoặc hồ sơ nhờ cùng chi nhánh. BPXL không. */
function xemLenhCua(p: Principal, studentId: number): (r: { d: number; e: number }) => boolean {
  const q = boVaiBpxl(p), xem = (l: number) => can(q, PERMISSIONS.STUDENT_VIEW, { classId: l });
  return (r) => xem(r.d) || xem(r.e) || chiXemCaCn(p, studentId, r.e);
}
/** Đợt 43a: mọi lần chuyển lớp đã xong của HV từ ngày `tu` tới trước ngày `den` (một lộ trình), mốc ở tab Hành trình. MỘT câu; ai còn nợ bàn giao theo đúng luật nhãn Mới vào, không có hạn ngày. `+` ở `trang_thai`: đi từ HV, không từ khoảng ngày của cả trung tâm. */
export function chuyenLopCuaHv(p: Principal, studentId: number, tu: string, den: string): { id: number; ngay: string; huong: string; tu: string; den: string; banGiao: { cho: string[]; du: boolean; doc: boolean } | null; chuyen?: PhieuChuyen }[] {
  return trongBoNho(() => {
    const rows = db().prepare(
      `WITH ds AS (SELECT l.id, l.lop_nguon_id AS n, l.lop_dich_id AS d, 0 AS cung FROM lenh_chuyen_lop l WHERE l.student_id = ?1 AND +l.trang_thai = 'da_chuyen'
          AND l.huong NOT IN ('dung_hoc', 'bao_luu') AND l.lop_dich_id IS NOT NULL AND l.tuan_bat_dau >= ?2 AND l.tuan_bat_dau < ?3),
        lm AS (SELECT n AS lop, 1 AS cu FROM ds UNION SELECT d, 0 FROM ds)
       ${lenhKemPcSql()}`,
    ).all(studentId, tu, den) as any[];
    const pcLop: PhanCongLop = new Map();
    for (const r of rows) if (r.k === 'ta') (pcLop.get(r.a) ?? pcLop.set(r.a, { ct: r.b ?? null, rows: [] }).get(r.a)!).rows.push({ user_id: r.c, skill: r.d ?? null, is_core: r.e });
    const { ds, cho, doc } = lenhConNo(p, null, rows, pcLop), xem = xemLenhCua(p, studentId), f = new Map(rows.filter((r) => r.k === 'sap').map((r) => [r.a as number, JSON.parse(r.f) as LenhF]));
    return ds.map((l) => {
      const no = cho(l), x = f.get(l.id)!, mo = xem({ d: l.lop_nguon_id, e: l.lop_dich_id });
      return { id: l.id, ngay: l.tuan, huong: l.huong, tu: x.ma, den: x.maDich ?? '',
        banGiao: l.phieu ? { cho: [...new Set(no.map((n) => n.ten ?? 'Head'))], du: !cho(l, true).length, doc: mo || doc(l, no) } : null, ...(!l.phieu && mo ? { chuyen: phieuChuyen(x) } : {}) };
    });
  });
}

/** Chưa có lệnh nhưng GVCN đã gửi đề xuất chuyển lớp còn chờ Quản lý (`yeu_cau_duyet`) → dải "Chờ QL duyệt đề xuất". */
function deXuatDangCho(conn: ReturnType<typeof db>, studentId: number): DaiHocVien | null {
  const y = conn.prepare(
    `SELECT y.lop_id, y.du_lieu, y.tao_luc, u.full_name AS gui, n.code AS nguon
       FROM yeu_cau_duyet y LEFT JOIN users u ON u.id = y.nguoi_xin LEFT JOIN classes n ON n.id = y.lop_id
      WHERE y.trang_thai = 'cho' AND y.loai = 'de_xuat_chuyen_lop' AND y.doi_tuong_loai = 'student:chuyen-lop' AND y.doi_tuong_id = ?`,
  ).get(studentId) as any;
  if (!y) return null;
  let d: { lopDichId?: number | null; tuan?: string | null } = {};
  try { d = y.du_lieu ? JSON.parse(y.du_lieu) : {}; } catch { d = {}; }
  const dich = d.lopDichId ? conn.prepare('SELECT id, code FROM classes WHERE id = ?').get(d.lopDichId) as any : null;
  return {
    loai: 'cho-duyet', lenhId: 0, lopNguon: { id: y.lop_id, code: y.nguon }, lopDich: dich ? { id: dich.id, code: dich.code } : null, huong: '',
    tuan: d.tuan ?? '', nguoiRaLenh: y.gui ?? null, ngayRaLenh: y.tao_luc, banGiao: null, loi: null, nut: [], mon: null,
  };
}

/** #8 (G4-06): nhiều dải môn của CÙNG người xem → một dải ("L · R", hạn sớm nhất); AUDIT-1611 A1-22: số từng môn ở `tung` (như dòng Công việc `mywork.ts`). */
function gopMonDai<T extends { mon: string; monNgan: string; daGhi: number; tong: number; han: string | null }>(ds: T[]): T[] {
  if (ds.length < 2) return ds;
  return [{ ...ds[0], mon: ds.map((x) => x.mon).join(','), monNgan: ds.map((x) => x.monNgan).join(' · '),
    daGhi: ds.reduce((a, x) => a + x.daGhi, 0), tong: ds.reduce((a, x) => a + x.tong, 0), han: ds.map((x) => x.han).filter((x): x is string => !!x).sort()[0] ?? null,
    tung: ds.map((x) => ({ monNgan: x.monNgan, daGhi: x.daGhi, tong: x.tong })) }];
}
