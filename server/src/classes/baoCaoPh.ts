/**
 * BÁO CÁO PH (đặc tả `docs/superpowers/specs/2026-11-05-bao-cao-ph/de-xuat.md` mục 10–12, mockup `thiet-ke/v15/bao-cao-ph.html`).
 * Tab "Báo cáo PH" ở hồ sơ lớp: bảng em × phần của MỘT lớp × MỘT đợt; panel viết một phần; lưu từng (đợt, em, phần).
 * Đợt TÍNH KHI ĐỌC từ lịch lớp (`dsDotLop`) — không lưu sẵn. Em trong đợt = em đang học lớp lúc hạn (đợt còn mở: hôm nay), còn đang học (`HV_DANG_HOC_SQL`).
 * Turso: mở tab ≈ 6 câu (lớp đã nhớ, tiến độ, phân công, em, bản ghi đợt); mở panel ≈ 5 câu (+ điểm gốc một câu); lưu một ô = 1 ghi + 1 nhật ký.
 */
import { tuanKnSql } from '../fasttrack/mt0.ts';
import { DS_JSON, chenNhieuDong, db, docGoi, docKhiMo, docNhoTheoId, docTruocGhi, ghiGop, theoLoJson, tx } from '../db.ts';
import { soTenViet } from '../../../shared/domain/tenViet.ts';
import { demoToday, getConfig } from '../demoConfig.ts';
import { KHOA_MOC_BC_PH_VIEC_GV } from '../migrate/prBcPhViecGv.ts';
import { GV_CON_DAY_SQL, activeAt, can, lopDayDu, vaiTaiChiNhanh, type Principal } from '../permissions.ts';
import { coNho, datNho, goiY, nho, nhoTheoId } from '../platform/nguCanhRequest.ts';
import { kyVongCuaLuot } from '../fasttrack/attempts.ts';
import { ghiNhatKy, writeAudit, writeAuditLo } from '../platform/audit.ts';
import { HV_DANG_HOC_SQL, ngayKetThucHoc, SU_KIEN_NGHI_SQL, quangThucHoc } from '../students/tamDung.ts';
import { badRequest, chuTuDo, conflict, forbidden, loi, notFound, nowIso, toInt } from '../util.ts';
import { classProgressMany, tienDoMocLop, type ClassProgress } from './schedule.ts';
import { allProgrammes, programmeByCode, tenBaiTu } from '../normal/regular.ts';
import { dongBoViecTvvLuot } from '../yThuc/baoPhTvv.ts';
import { khoaCuaNguoi, type VaiCuaViec } from '../worklist/viecKhoa.ts';
import { doiDuoc } from '../worklist/ghiDe.ts';
import { CON_LAM } from '../worklist/hieuLuc.ts';
import { fmtBand,
  MUC_BC, RATIO_PASS_THRESHOLD, khoaBai, nhanBai, addDaysIso, laLienTuc, khongCoTest, boPhanMon, mondayOfDate, nguoiVietO, owningMonthOf, VAI_XUAT_BC, boCuaDot, boPhanBc, docDiemSua, dotMacDinh, dotTruoc, oTrongBc, dsDotLop, emDuDot, kieuLopBc, nhanDotBc, phanDu, tenTabBaoCaoPh, phanKhongCan, soNgayQuaHan,

  PERMISSIONS, tieuChiPhan, chuTron, type BanGhiBc, type DiemGocBc, type DoiNguoiViet, type DotBc, type KhongCan, type MucBc, type NguoiViet, type PhanBc, type QuyetKyNang, type TuyChinhDot,
} from '../../../shared/domain/index.ts';

/** N324 (chủ SP 22/12): Admin viết hộ được như Head, chỉ quyền VIẾT; quyền giao / theo dõi việc vẫn là `qlViec`. */
const VAI_VIET_HO = ['manager', 'system_admin', 'office_admin'];
const VAI_QL_VIEC = ['manager', 'system_admin'];
/** BC-DOT-QL: ai quyết đợt nào cần báo cáo (bỏ / thêm đợt) — như quyền xuất, trừ TVV (chủ SP 06/11). */
const VAI_QUYET_DOT = ['manager', 'system_admin', 'office_admin'];

export type LopBc = Lop;
type Lop = { id: number; code: string; branch_id: number; programme_code: string | null; kind: string; is_fast_track: number; start_date: string | null;
  created_at: string; nguong_dat: number | null; status: string; moc_lap?: number | null; bai_test?: string | null; finished_at?: string | null };

export function docLop(classId: number): Lop {
  /* Đợt 86: request ghi gọi hàm này nhiều lần trước khi ghi, hỏi một lần (quên ở câu ghi kế tiếp). */
  const c = ((coNho() ? lopDayDu().get(classId) : null) ?? docNhoTheoId('docLop:', [classId], `SELECT * FROM classes WHERE id IN (${DS_JSON})`, 'id').get(classId)?.[0]) as Lop | undefined;
  if (!c) throw notFound('Không tìm thấy lớp');
  return c;
}

/**
 * Quyền theo vai ở chi nhánh lớp + phân công (đặc tả §7, §12): đọc = QL · QT · Admin · TVV + GV của lớp; viết = GV đúng phần (GVCN phần Chung) · QL viết hộ.
 * N83 (chủ SP 30/11): phần "của tôi" tính THEO ĐỢT (`cuaToi(d)` = người nhập phần đó của đợt — `nguoiPhanDot`), không theo phân công hôm nay.
 * Đợt 32b (N459): "của tôi" tính theo TỪNG Ô (`vietO`): người được đổi sang (cả cột hoặc riêng một HV) viết được, người vừa bị thay thôi viết. `cuaToi(d)` = phần có ít nhất một ô của tôi.
 * Rà #2353 P1-1: `xem` = cả lớp (vai / phân công đang chạy). GV ĐÃ RỜI lớp KHÔNG có `xem`: chỉ `gvCu()` = đợt → phần mình nhập mà còn thiếu (giữ tới khi xong,
 * N71; hoặc mình vừa sửa trong 1 ngày — panel đang mở không bị chặn ngay sau khi viết em cuối), cùng phần được đổi sang cho mình ở lớp mình không dạy. Tính lười: người ngoài lớp thêm một câu `docNguoiViet`.
 */
export function quyenBc(p: Principal, c: Pick<Lop, 'id' | 'branch_id'>, homNay = demoToday()) {
  const vai = vaiTaiChiNhanh(p, [c.branch_id]);
  const pc = p.assignments.filter((a) => a.classId === c.id && activeAt(a, homNay));
  /* 0 câu khi người xem không có phân công nào (đang / đã hết) ở lớp — QL, TVV, GV lớp khác. */
  const coTungPc = p.assignments.some((a) => a.classId === c.id) || !!p.lopPcHet?.includes(c.id);
  let doiCuaToi: boolean | undefined;
  /* Tập cha: được đổi sang ở lớp này, hoặc (Đợt 56) dạy / được đổi sang ở lớp cũ của HV mới vào lớp — đúng ô nào do `nv(d)` quyết. */
  const duocDoi = () => (doiCuaToi ??= (() => {
    const lop = kemLopCu([c.id]);
    return [...docNguoiViet(lop).values()].some((ds) => ds.some((x) => x.id === p.userId)) || (lop.length > 1 && dongPcBc(lop).some((r) => r.userId === p.userId));
  })());
  const nhoDot = new Map<string, NguoiVietDot>();
  const nv = (d: DotTinh): NguoiVietDot => nhoDot.get(d.ma) ?? nhoDot.set(d.ma, nguoiVietDot(c.id, d, homNay)).get(d.ma)!;
  const giuO = (d: DotTinh, phan: string, hv: number | null): boolean => (coTungPc || duocDoi()) && nv(d).nguoi(phan, hv).some((x) => x.id === p.userId);
  const giuDot = (d: DotTinh): Set<string> => new Set(!coTungPc && !duocDoi() ? [] : phanCuaNguoi(nv(d), p.userId));
  const xem = vai.some((v) => VAI_XUAT_BC.includes(v)) || pc.length > 0;
  let cu: Map<string, Set<string>> | undefined;
  const gvCu = (): Map<string, Set<string>> => (cu ??= xem || !(p.lopPcHet?.includes(c.id) || duocDoi()) ? new Map() : gvCuBc(p, c.id, giuDot, nv, homNay));
  return {
    xem,
    /** Rà #2353 P1-1: GV đã rời lớp — đợt → phần mình còn phải viết (rỗng = không được gì). */
    gvCu,
    vietHo: vai.some((v) => VAI_VIET_HO.includes(v)),
    /** Nhận ghi đè người phụ trách, sửa người theo dõi việc Báo cáo PH: Head / GĐCN / Quản trị (Admin không, N234 ④). */
    qlViec: vai.some((v) => VAI_QL_VIEC.includes(v)),
    /** PR b: xuất Excel — QL, Admin, TVV (chủ SP 05/11). */
    xuat: vai.some((v) => VAI_XUAT_BC.includes(v)),
    /** BC-DOT-QL: bỏ / thêm đợt — QL, Quản trị, Admin ở chi nhánh lớp (TVV, GV không); GĐCN mang `roleKey` 'manager' (VAI-0). N281: cũng là quyền sửa hạn đợt. */
    quyetDot: vai.some((v) => VAI_QUYET_DOT.includes(v)),
    cuaToi: (d: DotTinh): Set<string> => (xem ? giuDot(d) : gvCu().get(d.ma) ?? new Set()),
    /** Đợt 32b: tôi là người viết đúng ô (phần × HV) này. */
    vietO: (d: DotTinh, phan: string, hv: number): boolean => (xem || !!gvCu().get(d.ma)?.has(phan)) && giuO(d, phan, hv),
    /** Đợt 56 (N529): người vào lớp CHỈ nhờ ô của HV đổi lớp → đúng các HV đó (`phan`: chỉ HV mình giữ phần đó); null = không giới hạn thêm (xem cả lớp, giữ cột, được đổi sang). */
    chiHv: (dotMa: string, phan?: string): Set<number> | null => {
      const d = xem ? undefined : dotCuaLop(docLop(c.id), homNay)?.ds.find((x) => x.ma === dotMa);
      if (!d) return null;
      const v = nv(d), cua = v.rieng.filter((x) => x.id === p.userId && (!phan || x.phan === phan));
      if (!v.theoHv.length || v.doi.some((x) => x.id === p.userId && (!phan || x.phan === phan)) || (phan ? [phan] : [...v.luat.keys()]).some((ph) => v.nguoi(ph, null).some((x) => x.id === p.userId))) return null;
      return new Set(cua.map((x) => x.hv!));
    },
  };
}
type DotTinh = Pick<DotBc, 'loai' | 'ma' | 'mo' | 'han' | 'hanGoc'>;

/** Đợt 32b: vào được đợt này CHỈ nhờ được đổi sang (không xem được lớp, không quản lý việc), hoặc nhờ ô của HV đổi lớp (Đợt 56). */
export const nhoDoiNguoi = (p: Principal, c: Pick<Lop, 'id' | 'branch_id'>, dot: string): boolean => {
  const q = quyenBc(p, c);
  return !q.xem && !q.qlViec && (!!docNguoiViet([c.id]).get(c.id)?.some((r) => r.dot === dot && r.id === p.userId) || (!!q.chiHv(dot)?.size && q.gvCu().has(dot)));
};
/** Đợt 32b (N459): dòng đổi người viết của các lớp (mọi đợt), đã bỏ người nghỉ việc (rơi về mức dưới). Một câu, nhớ theo lớp, quên khi ghi bảng / tài khoản / vai. */
export type DongNguoiBc = DoiNguoiViet & { dot: string; giaoBoi: string | null };
const COT_NGUOI_BC = `SELECT n.class_id, n.dot, n.phan, n.student_id AS hv, n.user_id AS id, u.full_name AS ten, g.full_name AS giao_boi, NULL AS gd, NULL AS xong, NULL AS nghi
  FROM bao_cao_ph_nguoi n JOIN users u ON u.id = n.user_id LEFT JOIN users g ON g.id = n.giao_boi WHERE ${CON_LAM('n.user_id')}`;
const gomNguoiBc = (rows: any[]): Map<number, DongNguoiBc[]> => {
  const m = new Map<number, DongNguoiBc[]>();
  for (const r of rows) (m.get(r.class_id) ?? m.set(r.class_id, []).get(r.class_id)!).push({ dot: r.dot, phan: r.phan, hv: r.hv ?? null, id: r.id, ten: r.ten, giaoBoi: r.giao_boi ?? null });
  return m;
};
export function docNguoiViet(classIds: readonly number[]): Map<number, DongNguoiBc[]> {
  return nhoTheoId('nguoi-bc:', [...classIds, ...goiY('lop-bc')], (thieu) => {
    const rows: any[] = [];
    theoLoJson(thieu, (json) => { rows.push(...db().prepare(`${COT_NGUOI_BC} AND n.class_id IN (${DS_JSON})`).all(json)); });
    return gomNguoiBc(rows);
  }, ['bao_cao_ph_nguoi', 'users', 'user_roles']);
}
/**
 * Đợt 56 (N529): đợt tháng đầu tiên chọn người viết theo TỪNG HV; đợt trước đó đã qua hạn khi có luật nên giữ người cũ (không dồn việc quá hạn sang người khác).
 * Lên bản chính 02/01/2027, sau hạn tháng 12 (30/12) → bắt đầu từ tháng 1 (N615). Bộ kiểm dựng ở tháng 12 thì đặt lại `thang` (`run.ts`). ponytail: mốc cố định như `MOC_BC_THANG_LIEN_TUC`.
 */
export const MOC_BC_THEO_HV = { thang: '2027-01' };
const dauTheoHv = () => tuanCuaThang(MOC_BC_THEO_HV.thang)[0];
/** Quãng thật sự học (ghi danh trừ lúc nghỉ, `quangThucHoc`) của HV đã đổi lớp, chỉ ở lớp có báo cáo tháng (`coBcThang`). */
type QuangHoc = { hv: number; lop: number; tu: string; den: string | null; gd: number };
const LA_FT = (c: string) => `(${c}.programme_code = 'FT' OR ${c}.is_fast_track = 1)`, CO_BC_THANG = (c: string) => `(${LA_FT(c)} OR ${c}.moc_lap IS NOT NULL)`;
/** Lớp có báo cáo tháng: FT, chương trình liên tục, không có Test, và chương trình có mẫu. */
const coBcThang = (ct: string, mocLap: number | null): boolean => !!boPhanCua({ programme_code: ct, kind: ct, moc_lap: mocLap });
/* ponytail: đọc ghi danh của mọi lớp có báo cáo tháng một lần mỗi request (theo chỉ mục lớp, khoảng 3 ms ở bản chép 25/12); quá vài chục nghìn ghi danh thì thêm chỉ mục `ended_at`. */
const cotQuang = () => `SELECT e.class_id AS class_id, '@lop' AS dot, COALESCE(c.programme_code, c.kind) AS phan, e.student_id AS hv, c.moc_lap AS id, substr(e.started_at, 1, 10) AS ten, substr(e.ended_at, 1, 10) AS giao_boi,
    e.id AS gd, e.status = 'completed' AS xong, ${SU_KIEN_NGHI_SQL('e.student_id')} AS nghi
  FROM classes c CROSS JOIN enrollments e ON e.class_id = c.id
  WHERE e.status != 'withdrawn' AND ${CO_BC_THANG('c')} AND (e.ended_at IS NULL OR e.ended_at > '${dauTheoHv()}')
    AND EXISTS (SELECT 1 FROM enrollments e2 WHERE e2.student_id = e.student_id AND e2.id != e.id AND e2.status != 'withdrawn' AND (e2.ended_at IS NULL OR e2.ended_at > '${dauTheoHv()}'))`;   // ghi danh cũ có khi không ghi ngày hết: đếm quãng, không dựa vào ngày hết
const docQuang = (rows: readonly any[]): QuangHoc[] => rows.filter((r) => coBcThang(r.phan, r.id))
  .flatMap((r) => quangThucHoc({ tu: r.ten, den: r.giao_boi ?? null, xong: !!r.xong }, r.nghi).map((q) => ({ hv: r.hv, lop: r.class_id, ...q, gd: r.gd })))
  .sort((x, y) => x.tu.localeCompare(y.tu) || x.gd - y.gd);   // cùng ngày: ghi danh sau là lớp sau
/** Mọi quãng học của HV đã đổi lớp từ tháng đầu theo luật, cũ trước. Một câu, nhớ tới lần ghi ghi danh. */
const docDoiLop = (): QuangHoc[] => nhoTheoId('doi-lop-bc:', [0], () => new Map([[0, docQuang(db().prepare(cotQuang()).all() as any[])]]), ['enrollments', 'classes', 'journey_events']).get(0) ?? [];
/** `ids` + lớp cũ của HV đổi lớp trong đó: phân công, dòng đổi người của lớp cũ góp vào người viết của HV (`luatTheoHv`). */
export function kemLopCu(ids: readonly number[]): number[] {
  const co = new Set(ids), ds = docDoiLop(), hv = new Set(ds.filter((x) => co.has(x.lop)).map((x) => x.hv));
  return [...new Set([...ids, ...ds.filter((x) => hv.has(x.hv)).map((x) => x.lop)])];
}
/** Lớp mà HV từng học ở `ids` sang SAU đó — GV của `ids` có thể còn phải viết cho HV ấy ở lớp mới. */
export function lopHvSang(ids: readonly number[]): number[] {
  const co = new Set(ids), daHoc = new Set<number>(), out = new Set<number>();
  for (const x of docDoiLop()) if (co.has(x.lop)) daHoc.add(x.hv); else if (daHoc.has(x.hv)) out.add(x.lop);   // `docDoiLop` xếp cũ trước
  return [...out];
}
/** Như `docNguoiViet`, thêm mọi lớp mà `uids` được đổi sang viết (người ngoài lớp vẫn có dòng việc) — một câu cho cả danh sách Công việc, đặt sẵn vào bộ nhớ theo lớp.
 *  Đợt 56: CÙNG câu trả luôn quãng học của HV đổi lớp (dòng `dot` = '@lop', đặt sẵn cho `docDoiLop`) và dòng đổi người của các lớp ấy. */
export function docNguoiVietCua(classIds: readonly number[], uids: readonly number[]): Map<number, DongNguoiBc[]> {
  const ids = [...new Set([...classIds, ...goiY('lop-bc')])].sort((a, b) => a - b), u = JSON.stringify([...uids].sort((a, b) => a - b));
  return nho(`nguoi-bc-cua:${ids.join(',')}:${u}`, () => {
    /* Đợt 48 lượt 2: quãng học đọc MỘT lần (`quang_`) cho cả ba chỗ dùng — viết thẳng thì SQLite đọc lại mọi ghi danh ở mỗi chỗ. */
    const rows = docGoi(`WITH quang_ AS MATERIALIZED (${cotQuang()}) ${COT_NGUOI_BC} AND (n.class_id IN (${DS_JSON}) OR n.class_id IN (SELECT class_id FROM bao_cao_ph_nguoi WHERE user_id IN (${DS_JSON})) OR n.class_id IN (SELECT class_id FROM quang_))
      UNION ALL SELECT * FROM quang_`, ['class_id', 'dot', 'phan', 'hv', 'id', 'ten', 'giao_boi', 'gd', 'xong', 'nghi'], JSON.stringify(ids), u);
    const m = gomNguoiBc(rows.filter((r) => r.dot !== '@lop')), quang = docQuang(rows.filter((r) => r.dot === '@lop'));
    datNho('doi-lop-bc:0', quang);
    for (const id of new Set([...ids, ...m.keys(), ...quang.map((x) => x.lop)])) datNho(`nguoi-bc:${id}`, m.get(id) ?? []);
    return m;
  });
}

/** Người viết của một lớp × đợt: `luat` (N359 / N368), `doi` (dòng đổi của đợt), `theoHv` (HV đổi lớp trong tháng, N529), `nguoi(phần, HV)` = `nguoiVietO`;
 *  `rieng` = mọi ô có người khác cột đang có hiệu lực: đổi riêng HV + theo HV. */
export type NguoiVietDot = { luat: Map<string, NguoiViet[]>; doi: DongNguoiBc[]; theoHv: DongTheoHv[]; rieng: DongTheoHv[]; nguoi: (phan: string, hv: number | null) => readonly NguoiViet[] };
type DongTheoHv = DoiNguoiViet & { giaoBoi: string | null; tay?: boolean };
/** `san`: phân công + dòng đổi ĐÃ đọc theo lô, cả của lớp cũ (`kemLopCu`) — nơi đọc nhiều lớp truyền vào, không đọc từng lớp. */
export function nguoiVietDot(classId: number, d: DotTinh, homNay: string, san?: { dong: readonly DongPcBc[]; doi: ReadonlyMap<number, readonly DongNguoiBc[]> }): NguoiVietDot {
  const lop = san ? [] : theoHvDot(d) ? kemLopCu([classId]) : [classId];
  const dong = san?.dong ?? dongPcBc(lop), moiDoi = san?.doi ?? docNguoiViet(lop);
  const luat = nguoiPhanDot(dong.filter((r) => r.classId === classId), d, homNay);
  const doiCua = (id: number) => (moiDoi.get(id) ?? []).filter((x) => x.dot === d.ma);
  const doi = doiCua(classId), theoHv = theoHvDot(d) ? luatTheoHv(classId, d, homNay, luat, dong, doiCua) : [];
  const rieng = [...doi.filter((x) => x.hv != null), ...theoHv.filter((x) => !doi.some((y) => y.phan === x.phan && (y.hv === x.hv || (y.hv == null && !x.tay)))
    && (x.tay || !theoHv.some((y) => y.tay && y.phan === x.phan && y.hv === x.hv)))];
  return { luat, doi, theoHv, rieng, nguoi: (phan, hv) => nguoiVietO(luat, doi, phan, hv, theoHv) };
}
const theoHvDot = (d: Pick<DotBc, 'loai' | 'ma'>): boolean => d.loai === 'thang' && d.ma >= `thang:${MOC_BC_THEO_HV.thang}`;
/**
 * Đợt 56 (N529, chủ SP 28/12): ô của HV đang ở lớp này mà trong tháng còn học lớp khác → GV dạy phần đó cho CHÍNH HV nhiều tuần nhất, cộng qua mọi lớp có báo cáo tháng
 * (`nguoiPhanDot` trên phân công cắt theo quãng học; bằng nhau → GV mới). Cột đã đổi người ở lớp cũ thì tuần ở đó tính cho người được đổi. HV đã đổi riêng ở lớp cũ → giữ người đó (`tay`).
 * Chỉ trả ô khác người của lớp; không ai đạt (GV cũ nghỉ, tuần chưa có GV) → ô theo lớp như trước.
 */
function luatTheoHv(classId: number, d: DotTinh, homNay: string, luat: ReadonlyMap<string, readonly NguoiViet[]>, dong: readonly DongPcBc[], doiCua: (lop: number) => readonly DongNguoiBc[]): DongTheoHv[] {
  const tuan = tuanCuaThang(d.ma.slice(6)), het = addDaysIso(tuan[tuan.length - 1], 7), moc = mocDot(d, homNay);
  const theoEm = new Map<number, QuangHoc[]>(), out: DongTheoHv[] = [], phanLop = new Set(boPhanCua(docLop(classId))?.map((x) => x.khoa));
  for (const x of docDoiLop()) if (x.tu <= moc && x.tu < het && (!x.den || x.den > tuan[0])) (theoEm.get(x.hv) ?? theoEm.set(x.hv, []).get(x.hv)!).push(x);
  for (const [hv, quang] of theoEm) {
    if (quang[quang.length - 1].lop !== classId || quang.every((x) => x.lop === classId)) continue;
    const tay = new Map<string, DongTheoHv>();
    for (const x of quang) if (x.lop !== classId) for (const r of doiCua(x.lop)) if (r.hv === hv) tay.set(r.phan, { ...r, tay: true });   // lớp gần nhất thắng
    const cuaHv = quang.flatMap((x, i): DongPcBc[] => {
      const den = [x.den, quang[i + 1]?.tu ?? null].filter((v): v is string => !!v).sort()[0] ?? null;   // quãng không ghi ngày hết thì hết khi vào lớp sau
      const cot = x.lop === classId ? [] : doiCua(x.lop).filter((r) => r.hv == null);
      return [...dong.filter((r) => r.classId === x.lop && !cot.some((c) => c.phan === r.k)), ...cot.map((c) => ({ classId: x.lop, userId: c.id, ten: c.ten, k: c.phan, tu: x.tu, den: null }))]
        .map((r) => ({ ...r, tu: r.tu > x.tu ? r.tu : x.tu, den: r.den && den ? (r.den < den ? r.den : den) : r.den ?? den }));
    }).filter((r) => tuan.some((t) => giuTai(r, t)));
    for (const [phan, ds] of nguoiPhanDot(cuaHv, d, homNay)) {
      const lop = luat.get(phan) ?? [];
      if (ds.length !== lop.length || ds.some((x) => !lop.some((y) => y.id === x.id))) out.push(...ds.map((x) => ({ ...x, phan, hv, giaoBoi: null })));
    }
    out.push(...tay.values());
  }
  return out.filter((x) => phanLop.has(x.phan));   // PET, KET có phần Writing, FT thì không
}
/** Phần mà `uid` giữ ít nhất một ô: người của cả cột, hoặc có ô riêng của một HV. */
export const phanCuaNguoi = (nv: NguoiVietDot, uid: number): string[] => [...new Set([...nv.luat.keys(), ...nv.doi.map((x) => x.phan), ...nv.rieng.map((x) => x.phan)])]
  .filter((ph) => nv.nguoi(ph, null).some((x) => x.id === uid) || nv.rieng.some((x) => x.phan === ph && x.id === uid));
/** Ô riêng của HV cho trang / panel (phần → người). Hai GV cùng dạy ô đó cả tháng → một mục hai tên. ponytail: `id` = người xem nếu là một trong hai, không thì người đầu. */
const riengCuaHv = (nv: NguoiVietDot, hv: number, toi: number): Record<string, NguoiViet> => {
  const m: Record<string, NguoiViet> = {};
  for (const r of nv.rieng) if (r.hv === hv) m[r.phan] = m[r.phan] ? { id: r.id === toi ? r.id : m[r.phan].id, ten: `${m[r.phan].ten}, ${r.ten}` } : { id: r.id, ten: r.ten };
  return m;
};
/**
 * N83 · rà #2353 P1-1, P2-3: đợt → phần GV đã rời lớp còn phải viết (người nhập + còn em thiếu phần đó), hoặc vừa sửa trong 1 ngày.
 * Đợt 32b: phần được đổi sang cho mình (còn HV trong đợt) luôn mở, kể cả đã viết xong. Một câu ghi danh (`docGhiDanhBc`) + MỘT câu bản ghi cho MỌI đợt họ nhập (tiến độ / tuỳ chỉnh đợt / phân công nhớ theo request).
 */
function gvCuBc(p: Principal, classId: number, giuDot: (d: DotBc) => Set<string>, nv: (d: DotBc) => NguoiVietDot, homNay: string): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  const c = docLop(classId);
  const d0 = dotCuaLop(c, homNay);
  const giu = (d0?.ds ?? []).map((d) => ({ d, k: giuDot(d) })).filter((x) => x.k.size);
  if (!d0 || !giu.length) return out;
  const rows = docGhiDanhBc(classId);
  const emDot = giu.map((x) => ({ ...x, em: emCuaDot(c, d0.bo, x.d, homNay, false, rows) }));
  const ids = [...new Set(emDot.flatMap((x) => x.em.map((e) => e.id)))];
  const du = new Set<string>(), vuaSua = new Set<string>();
  if (ids.length) {
    for (const r of db().prepare(`SELECT dot, student_id, phan, du, sua_boi, sua_luc FROM bao_cao_ph WHERE dot IN (SELECT value FROM json_each(?)) AND student_id IN (${DS_JSON})`)
      .all(JSON.stringify(giu.map((x) => x.d.ma)), JSON.stringify(ids)) as any[]) {
      if (r.du) du.add(`${r.dot}|${r.student_id}|${r.phan}`);
      if (r.sua_boi === p.userId && String(r.sua_luc ?? '').slice(0, 10) >= addDaysIso(homNay, -1)) vuaSua.add(`${r.dot}|${r.phan}`);
    }
  }
  for (const { d, k, em } of emDot) {
    const v = nv(d);
    const doiSang = (ph: string, hv: number) => v.doi.some((x) => x.phan === ph && x.hv == null) || v.rieng.some((x) => x.phan === ph && x.hv === hv);
    const con = new Set([...k].filter((ph) => vuaSua.has(`${d.ma}|${ph}`)
      || em.some((e) => !e.khong[ph] && v.nguoi(ph, e.id).some((x) => x.id === p.userId) && (doiSang(ph, e.id) || !du.has(`${d.ma}|${e.id}|${ph}`)))));
    if (con.size) out.set(d.ma, con);
  }
  return out;
}

/** Đợt 61 (ý 56): bản ghi CHƯA đủ (ô chữ trống) có mức tự chọn, điểm sửa tay hoặc "không in điểm" → "Nháp"; không thì như chưa viết. Cùng luật `trongBc`. */
export const CO_NHAP_SQL = (b: string): string => `(${b}.du = 0 AND (${b}.diem_sua IS NOT NULL OR ${b}.bo_diem = 1 OR EXISTS (SELECT 1 FROM json_each(CASE WHEN json_valid(${b}.muc) THEN ${b}.muc ELSE '{}' END) m
  WHERE m.key NOT IN (SELECT value FROM json_each(CASE WHEN json_valid(${b}.dat_san) THEN ${b}.dat_san ELSE '[]' END)))))`;

/** ponytail: mốc cố định ngày bật Báo cáo PH tháng KET / PET (đợt tháng 12/2026 là đợt đầu); thành cấu hình nếu cần đổi theo chi nhánh. */
export const MOC_BC_THANG_LIEN_TUC = '2026-12-01';
export const lopFt = (c: Pick<Lop, 'programme_code' | 'is_fast_track'>): boolean => (c.programme_code ?? '') === 'FT' || !!c.is_fast_track;
/** Đợt chấm theo band (FT): đợt tháng, hoặc đợt thêm của lớp FT. */
export const laDotFt = (c: Pick<Lop, 'programme_code' | 'is_fast_track'>, d: Pick<DotBc, 'loai'>): boolean => lopFt(c) && (d.loai === 'thang' || d.loai === 'them');   // KET-PET-BC: đợt tháng lớp liên tục chấm đúng/tổng

/**
 * BC-DOT-QL: quyết định đợt của NHIỀU lớp — MỘT câu (`bao_cao_ph_dot`, chỉ mục theo lớp). Lớp không có dòng nào → không có trong kết quả.
 * Nơi đọc nhiều lớp gọi một lần rồi truyền vào `dotCuaLop` (không đọc từng lớp).
 */
export function docTuyChinhDot(classIds: readonly number[]): Map<number, TuyChinhDot> {
  /* PR-21b: nhớ theo LỚP (`nhoTheoId`, quên khi ghi `bao_cao_ph_dot`) — tập lớp chồng nhau (Báo cáo PH của GV + quá hạn của QL ở `/my-work`) chỉ đọc lớp còn thiếu. Kết quả chỉ đọc. */
  const m = nhoTheoId('tuy-chinh-dot:', [...classIds, ...goiY('lop-bc')], (thieu) => new Map([...tinhTuyChinhDot(thieu)].map(([k, v]) => [k, [v]])), ['bao_cao_ph_dot', 'bao_cao_ph_han']);
  return new Map([...m].map(([k, [v]]) => [k, v]));
}
function tinhTuyChinhDot(classIds: readonly number[]): Map<number, TuyChinhDot> {
  const out = new Map<number, { bo: Set<string>; them: DotBc[]; han: Map<string, string> }>();
  theoLoJson([...new Set(classIds)], (json) => {
    /* N281: hạn đợt đã sửa (`bao_cao_ph_han`) đọc CÙNG câu — không thêm câu. */
    for (const r of db().prepare(`SELECT id AS id, class_id AS class_id, ma AS ma, loai AS loai, ten AS ten, mo AS mo, han AS han FROM bao_cao_ph_dot WHERE class_id IN (${DS_JSON}) AND xoa_luc IS NULL
        UNION ALL SELECT NULL, class_id, ma, 'han', NULL, NULL, han FROM bao_cao_ph_han WHERE class_id IN (${DS_JSON}) ORDER BY id`).all(json, json) as any[]) {
      const o = out.get(r.class_id) ?? { bo: new Set<string>(), them: [], han: new Map<string, string>() };
      if (r.loai === 'han') o.han.set(r.ma, r.han);
      else if (r.loai === 'bo') o.bo.add(r.ma);
      else o.them.push({ ma: `them:${r.id}`, loai: 'them', mo: r.mo, han: r.han, ten: r.ten });
      out.set(r.class_id, o);
    }
  });
  return out;
}

/** Bộ phần của MỘT lớp: mẫu có sẵn theo chương trình; chương trình không có Test đã bật Báo cáo PH (Đợt 50a) → Chung + từng môn; còn lại null (không tab, không việc). */
export function boPhanCua(c: Pick<Lop, 'programme_code' | 'kind' | 'moc_lap'>): readonly PhanBc[] | null {
  const mau = boPhanBc(c.programme_code ?? c.kind);
  if (mau || !khongCoTest(c)) return mau;
  const g = programmeByCode(c.programme_code);
  return g?.baoCaoPhTu ? boPhanMon(g.code, g.skills) : null;
}
/** Lịch lớp → mọi đợt + bộ phần. Chương trình chưa có mẫu (PET, KET, Pre FOU) → null (không có tab). */
/** `tienDo`: tiến độ lớp đã đọc theo lô (`classProgressMany`) · `tuyChinh`: quyết định đợt đã đọc theo lô (`docTuyChinhDot`) — nơi đọc nhiều lớp truyền vào, không đọc từng lớp. */
export function dotCuaLop(c: Lop, homNay = demoToday(), tienDo?: Map<number, { progressWeekStart: string | null; finalWeekStart: string | null; startWeekStart: string | null }>,
  tuyChinh?: Map<number, TuyChinhDot>): { bo: readonly PhanBc[]; ds: DotBc[]; dau: DotBc | null; daBo: DotBc[]; sapMo: DotBc[] } | null {
  const bo = boPhanCua(c);
  if (!bo) return null;
  const ft = lopFt(c);
  const thang = ft || laLienTuc(c);   // KET-PET-BC: lớp liên tục (KET / PET) không Progress / Final → đợt tháng như FT
  /* BC-PH-MOC: FT tính từ TUẦN KHAI GIẢNG (`start_period_id`, cùng nguồn "tuần n" đầu trang — Sửa lịch lớp đổi cái này); `start_date` chỉ khi chưa chọn tuần.
     Tiến độ nhớ theo request: hồ sơ lớp đã nạp → không thêm câu. */
  const pr = (tienDo ?? classProgressMany([c.id])).get(c.id) ?? null;
  const khaiGiang = (pr?.startWeekStart ?? c.start_date ?? c.created_at).slice(0, 10);
  /* KET-PET-BC (PTA rà #2350): lớp liên tục không có đợt tháng trước mốc bật — deploy không sinh việc quá hạn cho tháng cũ. */
  /* Đợt 50a: chương trình không có Test tính từ ngày Quản trị bật. */
  const batDau = ft ? khaiGiang : thang ? [khaiGiang, khongCoTest(c) ? programmeByCode(c.programme_code)?.baoCaoPhTu ?? homNay : MOC_BC_THANG_LIEN_TUC].sort()[1] : null;
  const kq = dsDotLop({ ft: thang, batDau,
    progress: pr?.progressWeekStart ?? null, final: pr?.finalWeekStart ?? null }, homNay, (tuyChinh ?? docTuyChinhDot([c.id])).get(c.id));
  /* N273 24 (Q4): lớp đã kết thúc → bỏ đợt MỞ SAU ngày kết thúc (không việc, chip, nhắc); đợt mở trước vẫn làm tới khi xong (N71). */
  const het = c.status === 'finished' && c.finished_at ? c.finished_at.slice(0, 10) : null;
  if (!het) return { bo, ...kq };
  const truoc = (d: DotBc) => d.mo <= het;
  return { bo, ds: kq.ds.filter(truoc), dau: kq.dau && truoc(kq.dau) ? kq.dau : null, daBo: kq.daBo.filter(truoc), sapMo: kq.sapMo.filter(truoc) };
}

/** Chip trên tab (đặc tả §12): đợt đang mở "Tháng 11 · hạn 30/11"; đợt quá hạn mà lớp chưa đủ → "quá hạn n ngày" — N71 (chủ SP 25/11): còn tới khi viết đủ, cùng việc GV
 *  (`viecBaoCaoPhGv`: không đợt có hạn trước ngày bật — N124 bỏ hẳn, chip cũng không báo). Không quyền / không mẫu → null. */
/** N234 A2: `tab` = tên tab theo loại lớp. */
export function chipBaoCaoPh(p: Principal, classId: number): { coTab: true; tab: string; dot: string | null; nhan: string | null; han: string | null; quaHan: number } | null {
  const c = docLop(classId);
  if (!quyenBc(p, c).xem) return null;
  const homNay = demoToday();
  const d = dotCuaLop(c, homNay);
  if (!d) return null;
  const tab = tenTabBaoCaoPh(kieuLopBc(c));
  const khong = { coTab: true as const, tab, dot: null, nhan: null, han: null, quaHan: 0 };
  /* RA-LOI-0711j: đợt QL thêm (BC-DOT-QL) làm `ds[0]` không còn là "đợt cần nhắc" — đợt đang mở (bất kỳ) thắng; không có thì đợt quá hạn ≤ 7 ngày
     MỚI NHẤT còn thiếu. Không có đợt thêm: đúng như cũ (một đợt, hai câu); có đợt thêm trong 7 ngày: thêm hai câu cho mỗi đợt đã đủ đứng trước. */
  const mo = d.ds.find((x) => soNgayQuaHan(x, homNay) === 0);
  if (mo) return { coTab: true, tab, dot: mo.ma, nhan: nhanDotBc(mo, homNay), han: mo.han, quaHan: 0 };
  const batTu = getConfig(KHOA_MOC_BC_PH_VIEC_GV) || homNay;
  /* N71 + N124 (chủ SP 02/12 "báo cáo PH cũ chưa làm thì cứ bỏ đi hết"): CÙNG điều kiện việc GV (`viecBaoCaoPhGv`: hạn đợt ≥ mốc bật) — đợt hạn trước mốc đã bỏ, chip không
     báo quá hạn (trước: còn báo ≤ 7 ngày dù Công việc / sổ không có việc). Quá hạn từ mốc: giữ tới khi đủ. HAI câu cho MỌI đợt ứng viên (ghi danh lớp + số bản đủ theo đợt × em),
     không một cặp câu mỗi đợt — số câu không lớn theo số đợt; trả đợt mới nhất còn thiếu. */
  const x = dotThieuLo([{ c, bo: d.bo, ds: d.ds.filter((x) => x.han >= batTu) }], homNay).get(c.id);
  return x ? { coTab: true, tab, dot: x.ma, nhan: nhanDotBc(x, homNay), han: x.han, quaHan: soNgayQuaHan(x, homNay) } : khong;
}

/**
 * Đợt MỚI NHẤT còn thiếu Báo cáo PH của từng lớp (`ds` mới trước; null = mọi đợt đủ) — lõi chung của chip tab (`chipBaoCaoPh`) và lớp tự vào Lưu trữ (N229).
 * HAI câu cho cả LÔ (ghi danh các lớp + bản đủ theo đợt × em), không theo số lớp / số đợt. Em đủ = mọi phần CẦN LÀM đủ (`emDuDot`, BC-PH-KY-NANG).
 */
function dotThieuLo(lops: readonly { c: Lop; bo: readonly PhanBc[]; ds: readonly DotBc[] }[], homNay: string): Map<number, DotBc | null> {
  const out = new Map<number, DotBc | null>(lops.map((l) => [l.c.id, null]));
  const can = lops.filter((l) => l.ds.length);
  if (!can.length) return out;
  const ghiDanh = db().prepare(
    `SELECT e.class_id, s.id, substr(e.started_at, 1, 10) AS tu, substr(e.ended_at, 1, 10) AS den, ${COT_BAI_ROI('e')} AS bai, ${COT_KET_THUC('s', 'e')} AS kt, ${COT_BO_EM('s', 'e')} AS bo, ${COT_MON_EM('e')} AS mon, ${COT_MOI_FT('e')}
       FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id IN (${DS_JSON}) AND ${HV_DANG_HOC_SQL('s')} AND e.status != 'withdrawn'`,
  ).all(JSON.stringify(can.map((l) => l.c.id))) as any[];
  const emDot = new Map(can.flatMap((l) => l.ds.map((x) => {
    const thay = new Set<number>();
    return [`${l.c.id}|${x.ma}`, ghiDanh.filter((r) => r.class_id === l.c.id && emTrongDot(r, x, homNay) && !thay.has(r.id) && thay.add(r.id))
      .map((r) => ({ id: r.id as number, khong: khongCuaEm(r, l.c, l.bo, x, homNay) }))] as const;
  })));
  const moiEm = [...new Set([...emDot.values()].flat().map((e) => e.id))];
  const du = new Set<string>();
  if (moiEm.length) {
    for (const r of db().prepare(`SELECT dot, student_id, phan FROM bao_cao_ph WHERE du = 1 AND dot IN (SELECT value FROM json_each(?)) AND student_id IN (${DS_JSON})`)
      .all(JSON.stringify([...new Set(can.flatMap((l) => l.ds.map((x) => x.ma)))]), JSON.stringify(moiEm)) as any[]) du.add(`${r.dot}|${r.student_id}|${r.phan}`);
  }
  for (const l of can) {
    out.set(l.c.id, l.ds.find((x) => emDot.get(`${l.c.id}|${x.ma}`)!.some((e) => !emDuDot(l.bo, e.khong, (k) => du.has(`${x.ma}|${e.id}|${k}`)))) ?? null);
  }
  return out;
}

/**
 * N229 (chủ SP 15/12 khuya): lớp nào trong `classIds` ĐỦ Báo cáo PH — mọi đợt cần viết (cùng tập đợt với chip / việc GV: đợt đã mở, chưa bỏ, hạn từ mốc bật N124) có mọi em đủ;
 * chương trình không có mẫu (không tab) = đủ; còn đợt QL thêm chưa mở = chưa. Theo LÔ: lớp + tiến độ (`tienDoSan` nếu nơi gọi đã đọc) + tuỳ chỉnh đợt + `dotThieuLo` — không câu theo từng lớp.
 */
export function lopDuBaoCaoPh(classIds: readonly number[], homNay = demoToday(), tienDoSan?: Map<number, ClassProgress>): Set<number> {
  const du = new Set<number>();
  if (!classIds.length) return du;
  const lops = db().prepare(`SELECT * FROM classes WHERE id IN (${DS_JSON})`).all(JSON.stringify(classIds)) as Lop[];
  const tienDo = tienDoSan ?? classProgressMany([...classIds]), tuyChinh = tinhTuyChinhDot(classIds);   // rà #2949 (7): nơi gọi đã đọc tiến độ thì dùng lại
  const batTu = getConfig(KHOA_MOC_BC_PH_VIEC_GV) || homNay;
  const xet: { c: Lop; bo: readonly PhanBc[]; ds: readonly DotBc[] }[] = [];
  for (const c of lops) {
    const d = dotCuaLop(c, homNay, tienDo, tuyChinh);
    if (!d) du.add(c.id);
    else if (!d.sapMo.length) xet.push({ c, bo: d.bo, ds: d.ds.filter((x) => x.han >= batTu) });
  }
  for (const [id, thieu] of dotThieuLo(xet, homNay)) if (!thieu) du.add(id);
  return du;
}

/** Ngày mốc xét HV / môn của đợt: hạn TÍNH (đợt còn mở: hôm nay). N281: sửa hạn chỉ đổi hạn, không thêm / bớt HV của đợt. */
const mocDot = (d: Pick<DotBc, 'han' | 'hanGoc'>, homNay: string): string => { const h = d.hanGoc ?? d.han; return h < homNay ? h : homNay; };
/**
 * Em trong đợt: ghi danh lớp phủ ngày mốc (hạn, hoặc hôm nay khi đợt còn mở) + em đang học (đặc tả §4). Xếp theo tên.
 * BO-BAO-CAO-PH: em đã bỏ đợt này không có — `kemBo`: có, `bo: true` (tab lớp hiện mờ "Không báo cáo"; lưu bài vẫn nhận, chữ đang gõ không mất).
 */
export type EmDot = { id: number; ten: string; dob: string | null; bo: boolean; quyet: QuyetKyNang | null; /** N531: mới lên FT một tuần · đang tự "Không báo cáo" (không ai chọn). */ motTuanFt: boolean; tuBo: boolean; khong: KhongCan; khongHoc: string[] };
/**
 * BC-PH-KY-NANG: `khong` = phần em không cần làm (`phanKhongCan`); `quyet` = quyết định theo kỹ năng của Head / QT / Admin (null: chưa có);
 * `khongHoc` = kỹ năng em không học theo môn đăng ký, TRƯỚC ghi đè "Cần báo cáo" (thanh chọn hiện nút Cần cho đúng các kỹ năng này).
 */
export function emCuaDot(c: Lop, bo: readonly PhanBc[], d: DotBc, homNay: string, kemBo = false, rows?: readonly any[]): EmDot[] {
  const moc = mocDot(d, homNay);
  const thay = new Set<number>();
  return (rows ?? docGhiDanhBc(c.id, moc)).filter((r) => r.tu <= moc && emTrongDot(r, d, homNay, kemBo) && !thay.has(r.id) && thay.add(r.id))
    .map((r) => {
      const b = quyetCuaEm(r, d);
      const goc = phanKhongCan(bo, hocTheoMon(c), monCuaDot(r.mon, d, homNay), null);
      return { id: r.id, ten: r.full_name, dob: r.dob ?? null, bo: b === 'em', quyet: b === 'em' ? null : b, motTuanFt: moiFtMotTuan(r, d), tuBo: b === 'em' && !boCuaDot(r.bo, d.ma), khong: khongCuaEm(r, c, bo, d, homNay), khongHoc: Object.keys(goc) };
    });
}

/** PR-63 (N273 24, N71): em Kết thúc học CÙNG NGÀY lớp kết thúc (Kết thúc lớp còn em) — vẫn trong đợt mở trước ngày kết thúc ở tab lớp (trước: "0/0 HV"). */
const KET_THUC_CUNG_LOP = `(s.status = 'finished' AND e.status = 'completed' AND EXISTS (SELECT 1 FROM classes c_k WHERE c_k.id = e.class_id AND c_k.status = 'finished'
  AND substr(c_k.finished_at, 1, 10) = substr(s.finished_at, 1, 10)))`;
/** Ghi danh lớp cho đợt (bắt đầu ≤ `moc`; không nêu: mọi ghi danh — đọc một lần cho nhiều đợt, `emCuaDot` lọc lại theo mốc từng đợt). Xếp theo tên. */
function docGhiDanhBc(classId: number, moc = '9999-12-31'): any[] {
  return (db().prepare(
    `SELECT s.id, s.full_name, s.dob, substr(e.started_at, 1, 10) AS tu, substr(e.ended_at, 1, 10) AS den, ${COT_BAI_ROI('e')} AS bai, ${COT_KET_THUC('s', 'e')} AS kt, ${COT_BO_EM('s', 'e')} AS bo, ${COT_MON_EM('e')} AS mon, ${COT_MOI_FT('e')}
       FROM enrollments e JOIN students s ON s.id = e.student_id
      WHERE e.class_id = ? AND (${HV_DANG_HOC_SQL('s')} OR ${KET_THUC_CUNG_LOP}) AND substr(e.started_at, 1, 10) <= ? AND e.status != 'withdrawn'
      ORDER BY s.id`,
  ).all(classId, moc) as any[]).sort((x: any, y: any) => soTenViet(x.full_name, y.full_name));   // L41 (N123): tên kiểu Việt
}

/** N71: loại bài Progress / Final em có ở lớp của ghi danh ĐÃ RỜI (`group_concat`); ghi danh còn mở → NULL, không đọc lượt. `e` bí danh `enrollments`. */
export const COT_BAI_ROI = (e: string) => `CASE WHEN ${e}.ended_at IS NOT NULL OR ${e}.status = 'completed' THEN (SELECT group_concat(DISTINCT a.kind) FROM assessment_attempts a
  WHERE a.student_id = ${e}.student_id AND a.class_id = ${e}.class_id AND a.kind IN ('progress', 'final') AND a.status != 'cancelled') END`;
/** Đợt 60a: HV đã Học lại ở lớp khác, ghi danh lớp cũ đã xong mà trống ngày hết → các lần Kết thúc học, `emTrongDot` lấy ra ngày hết; dòng khác NULL (không đọc Hành trình). */
export const COT_KET_THUC = (s: string, e: string) => `CASE WHEN ${e}.status = 'completed' AND ${e}.ended_at IS NULL AND ${s}.status = 'active' THEN ${SU_KIEN_NGHI_SQL(`${e}.student_id`)} END`;
/**
 * BO-BAO-CAO-PH (chủ SP 26/11): mã các đợt Head / Quản trị / Admin đã bỏ báo cáo của em Ở LỚP CỦA GHI DANH (`group_concat`, khoá em × lớp × đợt) — cột kèm
 * câu ghi danh, KHÔNG thêm câu. `s` bí danh `students`, `e` bí danh `enrollments`. Bỏ theo lớp (PTA 26/11): lớp khác của em không bị ảnh hưởng. Mọi nơi đếm em trong đợt đi qua `emTrongDot` nên em bỏ rời mọi nơi cùng lúc.
 */
/* BC-PH-KY-NANG: mỗi dòng ghép "đợt" (bỏ cả em) hoặc "đợt={bo, can}" (`phan` JSON), cách nhau "|" — đọc bằng `boCuaDot`. */
export const COT_BO_EM = (s: string, e: string) => `(SELECT group_concat(b.dot || CASE WHEN b.phan IS NULL THEN '' ELSE '=' || b.phan END, '|')
  FROM bao_cao_ph_bo_em b WHERE b.student_id = ${s}.id AND b.class_id = ${e}.class_id)`;
/**
 * N531 (chủ SP 28/12): cột kèm câu ghi danh (không thêm câu) cho luật "mới lên FT một tuần": `ft` = mọi ghi danh của HV ở lớp có báo cáo tháng (JSON), `nghi` = lúc Tạm dừng, Kết thúc học,
 * `ghi` = đợt tháng quanh ngày vào lớp mà HV đã có chữ, mức hoặc điểm. Chỉ đọc khi ghi danh ở lớp FT bắt đầu từ tháng đầu theo luật; còn lại NULL.
 */
/** N531 giữ từ tháng 12/2026: báo cáo không cần viết thì đợt đã qua hạn cũng không đòi (N615 chỉ dời người viết). */
const MOC_MOI_FT = 'thang:2026-12', DAU_MOI_FT = tuanCuaThang(MOC_MOI_FT.slice(6))[0];
export const COT_MOI_FT = (e: string) => {
  const moi = `${e}.started_at >= '${DAU_MOI_FT}' AND EXISTS (SELECT 1 FROM classes c_ft WHERE c_ft.id = ${e}.class_id AND ${LA_FT('c_ft')})`, thang = (lui: string) => `'thang:' || strftime('%Y-%m', substr(${e}.started_at, 1, 10), 'start of month', '${lui}')`;
  return `CASE WHEN ${moi} THEN (SELECT json_group_array(json_array(substr(e_ft.started_at, 1, 10), substr(e_ft.ended_at, 1, 10), e_ft.status = 'completed', ${LA_FT('c_f')}, COALESCE(c_f.programme_code, c_f.kind), c_f.moc_lap)) FROM enrollments e_ft JOIN classes c_f ON c_f.id = e_ft.class_id
    WHERE e_ft.student_id = ${e}.student_id AND e_ft.status != 'withdrawn' AND ${CO_BC_THANG('c_f')}) END AS ft,
  CASE WHEN ${moi} THEN ${SU_KIEN_NGHI_SQL(`${e}.student_id`)} END AS nghi,
  CASE WHEN ${moi} THEN (SELECT group_concat(DISTINCT b_ft.dot) FROM bao_cao_ph b_ft WHERE b_ft.student_id = ${e}.student_id AND b_ft.dot IN (${thang('-1 month')}, ${thang('+0 month')}, ${thang('+1 month')})
    AND (b_ft.du = 1 OR b_ft.chu != '' OR b_ft.diem_sua IS NOT NULL OR b_ft.muc NOT IN ('', '{}'))) END AS ghi`;
};
type DongMoiFt = { ft?: string | null; nghi?: string | null; ghi?: string | null };
/** N531: tuần FT đầu tiên của HV nằm trong tháng của đợt và cộng mọi lớp có báo cáo tháng chỉ được một tuần (đếm như `luatTheoHv`: thứ Hai, bỏ lúc nghỉ; tính cả tuần sắp tới của tháng). */
export function moiFtMotTuan(r: DongMoiFt, d: Pick<DotBc, 'loai' | 'ma'>): boolean {
  if (!r.ft || d.loai !== 'thang' || d.ma < MOC_MOI_FT) return false;
  const tuan = tuanCuaThang(d.ma.slice(6)), gd = JSON.parse(r.ft) as [string, string | null, number, number, string, number | null][];
  if (gd.some(([tu, , , ft]) => ft && tu < tuan[0])) return false;
  const quang = gd.filter(([, , , , ct, moc]) => coBcThang(ct, moc)).flatMap(([tu, den, xong]) => quangThucHoc({ tu, den, xong: !!xong }, r.nghi));
  return tuan.filter((t) => quang.some((x) => giuTai(x, t))).length <= 1;
}
/** Quyết định cho HV ở đợt: Head / Quản trị / Admin chọn (`bo` = cột `COT_BO_EM`) → N531 tự "Không báo cáo" (chưa ghi gì) → null. MỘT chỗ cho mọi nơi đọc. */
const quyetCuaEm = (r: { bo?: string | null } & DongMoiFt, d: Pick<DotBc, 'loai' | 'ma'>): 'em' | QuyetKyNang | null =>
  boCuaDot(r.bo, d.ma) ?? (moiFtMotTuan(r, d) && !r.ghi?.split(',').includes(d.ma) ? 'em' : null);
/** Em không cần CẢ báo cáo đợt `d`? */
export const emBoDot = (r: { bo?: string | null } & DongMoiFt, d: Pick<DotBc, 'loai' | 'ma'>): boolean => quyetCuaEm(r, d) === 'em';
/**
 * BC-PH-KY-NANG (chủ SP 28/11; PTA rà #2335 P1): môn đăng ký (N13) của MỌI lộ trình FT của em, "seq#ngày bắt đầu#môn" cách nhau "|" — cột kèm câu ghi danh
 * (`e` bí danh `enrollments`), không thêm câu. `monCuaDot` chọn lộ trình theo MỐC đợt — em đổi lộ trình (thêm W) không làm đợt cũ đã đủ thành thiếu.
 * N518: lớp của chương trình không có Test (`moc_lap = 0`) thì lấy lộ trình của chương trình đó, không lấy lộ trình FT.
 * ponytail: đổi môn TRONG cùng một lộ trình (không lưu lịch sử môn) thì đợt cũ đọc theo môn mới — cần lịch sử môn mới sửa được (Việc để sau).
 */
export const COT_MON_EM = (e: string) => `(SELECT group_concat(lc.seq || '#' || COALESCE(substr(lc.started_at, 1, 10), '') || '#' || COALESCE(lc.mon_dang_ky, ''), '|')
  FROM learning_cycles lc LEFT JOIN classes c_m ON c_m.id = ${e}.class_id AND c_m.moc_lap = 0
  WHERE lc.student_id = ${e}.student_id AND lc.status <> 'abandoned' AND CASE WHEN c_m.id IS NULL THEN lc.route IS NOT NULL ELSE lc.route IS NULL AND lc.programme_code = c_m.programme_code END)`;   // PTA rà #2335: lộ trình bỏ dở không tính
/** Môn của lộ trình FT có seq lớn nhất đã bắt đầu tới mốc đợt (hạn; đợt còn mở: hôm nay). Không lộ trình nào → null (đủ môn). */
export function monCuaDot(raw: string | null | undefined, d: Pick<DotBc, 'han' | 'hanGoc'>, homNay: string): string | null {
  if (!raw) return null;
  const moc = mocDot(d, homNay);
  let chon: { seq: number; mon: string } | null = null;
  for (const x of raw.split('|')) {
    const [seq, tu, ...mon] = x.split('#');
    if (tu && tu > moc) continue;
    if (!chon || Number(seq) > chon.seq) chon = { seq: Number(seq), mon: mon.join('#') };
  }
  return chon?.mon || null;
}
/** Phần em không cần làm ở đợt `d` (`bo`, `mon` = cột `COT_BO_EM`, `COT_MON_EM`). Mọi nơi đếm đi qua hàm này. */
export const khongCuaEm = (r: { bo?: string | null; mon?: string | null }, c: Pick<Lop, 'programme_code' | 'is_fast_track' | 'moc_lap'>, bo: readonly PhanBc[], d: Pick<DotBc, 'ma' | 'han' | 'hanGoc'>,
  homNay: string): KhongCan => {
  const b = boCuaDot(r.bo, d.ma);
  return phanKhongCan(bo, hocTheoMon(c), monCuaDot(r.mon, d, homNay), b === 'em' ? null : b);
};
/** Lớp FT · N518: lớp của chương trình không có Test chỉ đòi phần của môn HV đăng ký. */
const hocTheoMon = (c: Pick<Lop, 'programme_code' | 'is_fast_track' | 'moc_lap'>): boolean | 'mon' => lopFt(c) || (khongCoTest(c) && 'mon');
/**
 * Em có trong đợt: ghi danh phủ ngày mốc (hạn; đợt còn mở: hôm nay). N71 (chủ SP 25/11): em rời lớp TRONG đợt Progress / Final (Cuối khoá "Ngay hôm nay" /
 * "Từ tuần", chuyển một em) mà bài đợt đó ở lớp này → vẫn trong đợt tới khi GV lớp cũ viết xong — trước: em rơi khỏi đợt ngay ngày rời lớp.
 * `emCuaDot` và `emTheoLo` (việc GV / Admin / QL, xuất) dùng chung. BO-BAO-CAO-PH: em Head / Quản trị / Admin đã bỏ đợt này → không trong đợt (`kemBo`: vẫn tính, để tab lớp
 * hiện "Không báo cáo" + Khôi phục).
 */
export function emTrongDot(r: { tu: string | null; den: string | null; bai: string | null; kt?: string | null; bo?: string | null } & DongMoiFt, d: DotBc, homNay: string, kemBo = false): boolean {
  if (!kemBo && emBoDot(r, d)) return false;
  const moc = mocDot(d, homNay);
  if (!r.tu || r.tu > moc) return false;
  const den = r.den ?? (r.kt ? ngayKetThucHoc(r.kt, r.tu) : null);
  if (!den || den > moc) return true;
  return (d.loai === 'progress' || d.loai === 'final') && den >= d.mo && (r.bai ?? '').split(',').includes(d.loai);
}

/**
 * N83 (chủ SP 30/11): dòng phân công của các lớp — đang chạy + đã kết thúc (người còn dạy ở chi nhánh — N69: GV nghỉ không giữ việc cũ). Một câu, nhớ theo request.
 * `k` = phần báo cáo ('chung' = GVCN, còn lại = kỹ năng). `tu` / `den` = ngày (YYYY-MM-DD); `den` = ngày người sau bắt đầu (đổi GV ghi cùng ngày).
 */
export type DongPcBc = { classId: number; userId: number; ten: string; k: string; tu: string; den: string | null };
export function dongPcBc(classIds: readonly number[]): DongPcBc[] {
  const ids = [...new Set(classIds)].sort((a, b) => a - b);
  if (!ids.length) return [];
  return nho(`dong-pc-bc:${ids.join(',')}`, () => {
    const out: DongPcBc[] = [];
    theoLoJson(ids, (json) => {
      for (const r of docGoi(
        `SELECT ta.class_id, ta.user_id, u.full_name, ta.skill, ta.is_core, substr(ta.effective_from, 1, 10) AS tu, substr(ta.effective_to, 1, 10) AS den
           FROM teacher_assignments ta JOIN users u ON u.id = ta.user_id
          WHERE ta.class_id IN (${DS_JSON}) AND (ta.status = 'active' OR (ta.status = 'ended' AND ${GV_CON_DAY_SQL('ta')})) ORDER BY ta.id`,
        ['class_id', 'user_id', 'full_name', 'skill', 'is_core', 'tu', 'den'], json)) {
        const k = r.is_core ? 'chung' : r.skill;
        if (k) out.push({ classId: r.class_id, userId: r.user_id, ten: r.full_name, k, tu: r.tu, den: r.den ?? null });
      }
    });
    return out;
  });
}
/** Dòng giữ lớp ở tuần bắt đầu `t2` — dòng kết thúc đúng ngày đó là của người sau (đổi GV từ thứ Hai: tuần đó là của GV mới). */
const giuTai = (r: Pick<DongPcBc, 'tu' | 'den'>, t2: string) => r.tu <= t2 && (!r.den || r.den > t2);
/** Các thứ Hai thuộc tháng `ym` (YYYY-MM) — tháng sở hữu theo thứ Năm, như mã tuần (W1 OCT…). */
function tuanCuaThang(ym: string): string[] {
  const out: string[] = [];
  for (let i = 0, t = mondayOfDate(`${ym}-01`); i < 6; i++, t = addDaysIso(t, 7)) {
    const o = owningMonthOf(t);
    if (`${o.year}-${String(o.month).padStart(2, '0')}` === ym) out.push(t);
  }
  return out;
}
/**
 * N83 (chủ SP 30/11) — MỘT hàm chọn NGƯỜI NHẬP mỗi phần của một đợt (tab, quyền viết, việc GV, Sắp tới, xuất cùng hàm):
 *  · đợt tháng (N359, chủ SP 23/12): người giữ phần NHIỀU TUẦN NHẤT trong tháng của đợt; bằng nhau → người có tuần giữ cuối muộn hơn (GV mới); vẫn bằng (dạy cùng lúc) → cả hai;
 *  · đợt Progress / Final / QL thêm (PTA 30/11): người giữ phần ở ngày mở đợt (tuần thi — khớp người chấm);
 *  · không ai → người giữ ở hạn đợt, rồi người đang giữ hôm nay. Hai GV cùng phần cùng lúc: cả hai. Đổi GV giữa tuần: tuần tính theo người giữ thứ Hai. `dong` = dòng của MỘT lớp.
 */
export function nguoiPhanDot(dong: readonly DongPcBc[], d: Pick<DotBc, 'loai' | 'ma' | 'mo' | 'han'>, homNay: string): Map<string, { id: number; ten: string }[]> {
  const theoK = new Map<string, DongPcBc[]>();
  for (const r of dong) theoK.set(r.k, [...(theoK.get(r.k) ?? []), r]);
  const out = new Map<string, { id: number; ten: string }[]>();
  for (const [k, rs] of theoK) {
    const luc = (t: string) => rs.filter((r) => giuTai(r, t));
    let chon: DongPcBc[] = [];
    if (d.loai === 'thang') {
      const tuan = tuanCuaThang(d.ma.slice(6));
      const diem = new Map<number, number>();   // số tuần × 10 + thứ tự tuần giữ cuối (tháng ≤ 5 tuần) — so số tuần trước, tuần cuối sau
      tuan.forEach((t, i) => { for (const u of new Set(luc(t).map((r) => r.userId))) diem.set(u, (Math.floor((diem.get(u) ?? 0) / 10) + 1) * 10 + i); });
      const nhat = Math.max(0, ...diem.values());
      chon = rs.filter((r) => diem.has(r.userId) && diem.get(r.userId) === nhat);
    } else chon = luc(d.mo);
    if (!chon.length) chon = luc(d.han);   // rà #2353 P2-2: không ai → người giữ ở hạn đợt, rồi mới hôm nay
    if (!chon.length) chon = luc(homNay);
    const ds: { id: number; ten: string }[] = [];
    for (const r of chon) if (!ds.some((x) => x.id === r.userId)) ds.push({ id: r.userId, ten: r.ten });
    if (ds.length) out.set(k, ds);
  }
  return out;
}

const docBanGhi = (r: any): BanGhiBc => ({
  id: r.id, muc: r.muc ? JSON.parse(r.muc) : {}, datSan: r.dat_san ? JSON.parse(r.dat_san) : [], chu: r.chu ?? '', diemSua: r.diem_sua ?? null, boDiem: !!r.bo_diem,
});

/** N172: ảnh một ô cho lịch sử (`bao_cao_ph_ls.truoc / sau`) — mức theo thứ tự khoá để so bằng chuỗi; đặt sẵn không ghi (chỉ là gợi ý đợt trước). */
const anhBc = (b: BanGhiBc): string => JSON.stringify({
  muc: Object.fromEntries(Object.keys(b.muc).sort().map((k) => [k, b.muc[k]])), chu: b.chu, diemSua: b.diemSua ?? null, boDiem: !!b.boDiem, du: !!b.chu.trim(),
});
/** Lưu tự động liên tiếp của cùng người trong khoảng này gộp vào một dòng lịch sử (gõ một đoạn không thành chục dòng). */
const GOP_LS_MS = 10 * 60_000;
const DAU_LS = 'INSERT INTO bao_cao_ph_ls (class_id, dot, student_id, phan, nguoi, luc, kieu, truoc, sau)';

export function chonDot(ds: readonly DotBc[], ma: string | null | undefined, homNay: string): DotBc {
  const d = ma ? ds.find((x) => x.ma === ma) : dotMacDinh(ds, homNay);
  if (!d) throw notFound('Đợt báo cáo không có ở lớp này');
  return d;
}

/**
 * Rà #2353 P1-1: GV đã rời lớp (`q.gvCu()`) chỉ thấy ĐỢT mình còn phần phải viết — đợt khác (`dotMa`) 403; không đợt đã bỏ / sắp mở / đợt đầu.
 */
export function napChung(p: Principal, classId: number, dotMa?: string | null) {
  const c = docLop(classId);
  const q = quyenBc(p, c);
  const homNay = demoToday();
  const qv = !q.xem ? quaViecBc(p.userId, c, homNay) : null;   // cả GV cũ còn phần của mình: việc được giao thêm ở lớp cũ vẫn mở được (bấm thử 23/12)
  if (!q.xem && !q.gvCu().size && !qv?.size) throw forbidden('Lớp này nằm ngoài phạm vi bạn được xem.');
  if (!q.xem && dotMa && !q.gvCu().has(dotMa) && !qv?.has(dotMa)) throw forbidden('Bạn chỉ xem được đợt báo cáo mình còn phải viết ở lớp cũ.');
  const d = dotCuaLop(c, homNay);
  if (!d) throw badRequest('Chương trình của lớp chưa có mẫu báo cáo PH');
  const hvXem = (ma: string, phan?: string) => hvDuocXem(q, qv, ma, phan);
  if (!q.xem) return { c, q, qv, hvXem, homNay, ...d, ds: d.ds.filter((x) => q.gvCu().has(x.ma) || qv?.has(x.ma)), dau: null, daBo: [] as DotBc[], sapMo: [] as DotBc[] };
  return { c, q, qv, hvXem, homNay, ...d };
}

/**
 * Đợt 3 (N287 ③): người phụ trách / theo dõi việc Báo cáo PH của lớp (khoá `bc-ph:{GV}:{lớp}:{đợt}` — phần GV đó viết ở đợt đó)
 * xem được ĐÚNG đợt + phần đó; người phụ trách viết được (Việc 3), người theo dõi / từng giữ chỉ xem; người viết từng cột / HV ở `bao_cao_ph_nguoi` (Đợt 32b), không qua khoá. Đợt → phần → vai (phụ trách thắng).
 * Một câu khoá + (chỉ khi có khoá) đợt / phân công của lớp — nơi gọi chỉ gọi khi quyền sẵn có đã hỏng.
 */
const khoaViecBc = (uid: number, lop: number) => [() => khoaCuaNguoi(uid, ['bc_ph'], `bc-ph:*:${lop}:*`)];
type QuaViecBc = Map<string, Map<string, VaiCuaViec>> & { /** Đợt 56: `{đợt}|{phần}` → HV đọc được nhờ việc; null = cả phần. */ hv: Map<string, Set<number> | null> };
function quaViecBc(uid: number, c: Lop, homNay: string): QuaViecBc {
  const khoa = khoaViecBc(uid, c.id).flatMap((f) => f());
  const m: QuaViecBc = Object.assign(new Map<string, Map<string, VaiCuaViec>>(), { hv: new Map<string, Set<number> | null>() });
  const dot = khoa.length ? dotCuaLop(c, homNay) : null;
  if (!dot) return m;
  for (const k of khoa) {
    const t = k.khoa.split(':');
    if (t[2] !== String(c.id)) continue;   // GLOB `*` qua cả ":" — đúng lớp ở đúng vị trí
    const d = dot.ds.find((x) => x.ma === t.slice(3).join(':'));
    if (!d) continue;
    const phan = phanCuaGv(c.id, d, Number(t[1]), homNay);
    if (!phan.length) continue;   // rà bảo mật Đợt 3: khoá không còn phần nào → không mở đợt (danh sách HV)
    const pv = m.get(d.ma) ?? m.set(d.ma, new Map()).get(d.ma)!;
    const gv = Number(t[1]), nv = nguoiVietDot(c.id, d, homNay), cu = k.tungGiu ? tungGiuBc(uid, c.id, d.ma) : null;
    for (const ph of phan) {
      if (cu && !cu.get(ph)?.size) continue;   // Đợt 61 (ý 55): phần khác của người viết mới, người xem chưa từng giữ
      if (pv.get(ph) !== 'phu_trach') pv.set(ph, k.vai);
      /* Đợt 56: người chỉ TỪNG giữ → đúng các ô mình đã giữ; người theo dõi → cả phần khi người viết giữ cả cột, không thì đúng HV của người viết. */
      const caPhan = nv.nguoi(ph, null).some((x) => x.id === gv);
      const hv = cu ? cu.get(ph) ?? new Set<number>() : caPhan ? null : new Set(nv.rieng.filter((x) => x.phan === ph && x.id === gv).map((x) => x.hv!));
      const khoaHv = `${d.ma}|${ph}`, da = m.hv.get(khoaHv);
      m.hv.set(khoaHv, hv === null || da === null ? null : new Set([...(da ?? []), ...hv]));
    }
  }
  return m;
}
/** Ô (phần → HV) `uid` từng giữ ở lớp × đợt, theo nhật ký các lượt đổi người (`before.giu`, `ghiLuot` ở nguoiVietBc.ts). null = không có nhật ký (lượt giao trước Đợt 32b): như trước. */
function tungGiuBc(uid: number, classId: number, dot: string): Map<string, Set<number>> | null {
  const rows = db().prepare(`SELECT json_extract(before_json, '$.giu."' || ?1 || '"') AS giu FROM audit_logs WHERE entity_type = 'class' AND entity_id = ?2
    AND action IN ('bao_cao_ph.nguoi', 'bao_cao_ph.nguoi_hoan') AND json_extract(before_json, '$.dot') = ?3`).all(String(uid), classId, dot) as { giu: string | null }[];
  return gopGiu(rows.map((r) => r.giu));
}
/** Gộp `before.giu` của MỘT người ở nhiều lượt: phần → HV; null = không có gì. */
export function gopGiu(giu: readonly (string | null)[]): Map<string, Set<number>> | null {
  const m = new Map<string, Set<number>>();
  for (const x of giu) for (const [ph, ds] of Object.entries(JSON.parse(x ?? '{}') as Record<string, number[]>)) m.set(ph, new Set([...(m.get(ph) ?? []), ...ds]));
  return m.size ? m : null;
}
/** Đợt 61 (ý 55): người của khoá đang viết ít nhất một ô `uid` từng giữ (không có nhật ký: coi như có, như trước). */
export function dangVietOTungGiu(uid: number, classId: number, gv: number, dot: string): boolean {
  const cu = tungGiuBc(uid, classId, dot), homNay = demoToday(), d = cu && dotCuaLop(docLop(classId), homNay)?.ds.find((x) => x.ma === dot);
  if (!cu || !d) return true;
  const nv = nguoiVietDot(classId, d, homNay);
  return [...cu].some(([ph, ds]) => ds.size > 0 && [...ds].some((hv) => nv.nguoi(ph, hv).some((x) => x.id === gv)));
}
/** Đợt 56: HV người xem đọc được ở đợt (một phần, hoặc bất kỳ phần nào khi không nêu `phan`) = ô của mình (`chiHv`) + ô nhờ việc (`quaViecBc`). null = mọi HV của đợt. */
function hvDuocXem(q: ReturnType<typeof quyenBc>, qv: QuaViecBc | null, dot: string, phan?: string): Set<number> | null {
  if (q.xem) return null;
  const cua = q.gvCu().get(dot);
  const nguon = [...(cua && (!phan || cua.has(phan)) ? [q.chiHv(dot, phan)] : []),
    ...[...(qv?.get(dot)?.keys() ?? [])].filter((k) => !phan || k === phan).map((k) => qv!.hv.get(`${dot}|${k}`) ?? null)];
  return nguon.includes(null) ? null : new Set(nguon.flatMap((x) => [...x!]));
}

/** Phần `gv` đang giữ (ít nhất một ô) ở đợt = phần của việc `bc-ph:{người}:{lớp}:{đợt}` — đổi người việc đó là đổi mọi ô này. */
const phanCuaGv = (classId: number, d: DotBc, gv: number, homNay: string): string[] => phanCuaNguoi(nguoiVietDot(classId, d, homNay), gv);
/** GET /classes/:id/bao-cao-ph?dot= — chọn đợt + bảng em × phần (ô: đủ / nháp / chưa viết). */
export function trangBaoCaoPh(p: Principal, classId: number, dotMa?: string | null) {
  const { c, q, qv, hvXem, homNay, bo, ds, dau, daBo, sapMo } = napChung(p, classId, dotMa);
  /* N83: cột phần = người nhập của ĐỢT đang xem (`nguoiPhanDot`) — GV cũ giữ nhiều tuần hơn vẫn đứng tên, GV mới không (N359). */
  /* Đợt 32b (N459): `nguoi` = người viết của cột, `luat` = người theo luật ("Về mặc định"), `doi` = cột đã đổi người, `gv` = mọi người giữ ít nhất một ô (`phanCuaViecBc`). */
  const doiNguoi = doiDuoc(p, c.branch_id, 'bc_ph');
  const phanCot = (nv: NguoiVietDot | null, toi: ReadonlySet<string>, giao?: ReadonlyMap<string, VaiCuaViec>, em: readonly { id: number }[] = []) => bo.map((x) => {
    const nguoi = nv?.nguoi(x.khoa, null) ?? [];
    const gv = new Map([...nguoi, ...(nv?.rieng ?? []).filter((r) => r.phan === x.khoa && em.some((e) => e.id === r.hv))].map((r) => [r.id, r.ten]));
    return { khoa: x.khoa, ngan: x.ngan, ten: x.ten, cuaToi: toi.has(x.khoa), duocGiao: giao?.get(x.khoa) === 'phu_trach', nguoi, laToi: nguoi.length === 1 && nguoi[0].id === p.userId,
      gv: [...gv].map(([id, ten]) => ({ id, ten })), luat: nv?.luat.get(x.khoa) ?? [], doi: !!nv?.doi.some((r) => r.phan === x.khoa && r.hv == null),
      ...(q.xem || toi.has(x.khoa) || giao?.has(x.khoa) ? {} : { khongXem: true }) };
  });
  /* N281: `hanGoc` = hạn tính khi đợt đã sửa hạn (web: "Về mặc định"). */
  const dsDot = ds.map((x) => ({ ma: x.ma, nhan: nhanDotBc(x, homNay), mo: x.mo, han: x.han, hanGoc: x.hanGoc ?? null, them: x.loai === 'them', ten: x.ten ?? null }));
  /* BC-DOT-QL: đợt đã bỏ chỉ QL / Admin thấy (để Khôi phục); chọn đúng một đợt bỏ → không bảng, chỉ thẻ "Không báo cáo". */
  const dsBo = q.quyetDot ? daBo.map((x) => ({ ma: x.ma, nhan: nhanDotBc(x, homNay), mo: x.mo })) : [];
  /* LG-2: đợt thêm chưa tới ngày mở — mọi người xem lớp đều thấy "sắp mở {ngày}"; QL / Admin sửa / xoá. `id` = dòng `bao_cao_ph_dot`. */
  const dsSapMo = sapMo.map((x) => ({ ma: x.ma, id: Number(x.ma.slice(5)), nhan: nhanDotBc(x, homNay), ten: x.ten ?? null, mo: x.mo, han: x.han }));
  /* Đợt 50a: chương trình không có mẫu sẵn → gửi kèm bộ phần (web không tự dựng được). */
  const chungTrang = { lop: { id: c.id, ma: c.code, cn: c.branch_id, ft: lopFt(c), ct: c.programme_code ?? c.kind, ...(khongCoTest(c) ? { bo } : {}) }, dsDot, dsBo, dsSapMo, quyetDot: q.quyetDot, vietHo: q.vietHo, xuat: q.xuat, doiNguoi };
  const daChon = dotMa ? dsBo.find((x) => x.ma === dotMa) ?? null : null;
  const sapChon = dotMa ? dsSapMo.find((x) => x.ma === dotMa) ?? null : !ds.length ? dsSapMo[0] ?? null : null;
  if (!ds.length || daChon || sapChon) {
    return { ...chungTrang, dot: null, daBo: daChon, sapMo: daChon ? null : sapChon, dotDau: dau && !daChon && !sapChon ? nhanDotBc(dau, homNay) : null,
      phan: phanCot(null, new Set()), em: [] };
  }
  const d = chonDot(ds, dotMa, homNay);
  /* BO-BAO-CAO-PH: em đã bỏ vẫn trả (`bo` = ai, lúc nào) — web hiện mờ cuối bảng, không đếm "n/N"; QL / Admin Khôi phục. Một câu người bỏ, chỉ khi có em bỏ. */
  const chi = hvXem(d.ma);   // Đợt 56: GV lớp cũ chỉ thấy HV của mình, không thấy cả lớp
  const em = emCuaDot(c, bo, d, homNay, true).filter((e) => !chi || chi.has(e.id));
  const o = new Map<string, 'du' | 'nhap'>(), giao = qv?.get(d.ma), cuaToi = q.cuaToi(d);
  const trong = new Map<number, Record<string, string[]>>(em.map((e) => [e.id, {}]));   // Đợt 65b: ô còn trống của phần người xem mở được
  if (em.length) {
    for (const r of db().prepare(`SELECT b.* FROM bao_cao_ph b WHERE b.dot = ? AND b.student_id IN (${DS_JSON}) AND (b.du = 1 OR ${CO_NHAP_SQL('b')})`)
      .all(d.ma, JSON.stringify(em.map((e) => e.id))) as any[]) {
      o.set(`${r.student_id}:${r.phan}`, r.du ? 'du' : 'nhap');
      const ph = bo.find((x) => x.khoa === r.phan), ds = ph && (q.xem || cuaToi.has(r.phan) || giao?.has(r.phan)) ? oTrongBc(ph, docBanGhi(r)) : [];
      if (ds.length) trong.get(r.student_id)![r.phan] = ds;
    }
  }
  const boBoi = new Map<number, { ten: string | null; luc: string }>();
  if (em.some((e) => e.bo)) {
    for (const r of db().prepare(`SELECT b.student_id, b.luc, u.full_name FROM bao_cao_ph_bo_em b LEFT JOIN users u ON u.id = b.nguoi WHERE b.dot = ? AND b.class_id = ? AND b.student_id IN (${DS_JSON})`)
      .all(d.ma, classId, JSON.stringify(em.filter((e) => e.bo).map((e) => e.id))) as any[]) boBoi.set(r.student_id, { ten: r.full_name ?? null, luc: r.luc });
  }
  const nv = nguoiVietDot(classId, d, homNay);
  return {
    ...chungTrang, dot: d.ma, daBo: null, sapMo: null, dotDau: null, phan: phanCot(nv, cuaToi, giao, em),
    em: em.map((e) => ({ id: e.id, ten: e.ten, dob: e.dob, trong: Object.fromEntries(bo.flatMap((x) => { const ds = !e.khong[x.khoa] && trong.get(e.id)![x.khoa]; return ds ? [[x.khoa, ds]] : []; })), nguoi: riengCuaHv(nv, e.id, p.userId), o: Object.fromEntries(bo.map((x) => [x.khoa, o.get(`${e.id}:${x.khoa}`) ?? null])),
      bo: e.bo ? boBoi.get(e.id) ?? { ten: null, luc: '' } : null, khong: e.khong, khongHoc: e.khongHoc, ghiDe: e.quyet?.can.filter((k) => e.khongHoc.includes(k)) ?? [] })),
  };
}

/**
 * ĐIỂM GỐC (đặc tả §6, §10) — MỘT câu cho cả nhóm em: FT = band của lượt Mock gần nhất có điểm trong tháng của đợt (tuần thi thuộc tháng đó);
 * N401 ②: tháng, hạn, thứ tự đều theo tuần thi của ĐÚNG kỹ năng (W1 / W2 = Writing), kỹ năng chưa có tuần riêng → tuần của lượt;
 * lớp thường = điểm / tổng của lượt Progress / Final ở lớp này. Lượt huỷ, dấu "-" không có điểm thì bỏ.
 */
export const diemGoc = (c: Lop, d: DotBc, phanKhoa: string, emIds: readonly number[]): Map<number, DiemGocBc> =>
  new Map([...diemGocNhieu(c, d, [phanKhoa], emIds)].map(([id, x]) => [id, x[phanKhoa]]));
/** Như `diemGoc`, nhiều kỹ năng trong MỘT câu: HV → kỹ năng → điểm (Đợt 42d-2: hàng điểm ở phần Chung). */
export function diemGocNhieu(c: Lop, d: DotBc, phanKhoa: readonly string[], emIds: readonly number[]): Map<number, Record<string, DiemGocBc>> {
  const out = new Map<number, Record<string, DiemGocBc>>();
  const kn = phanKhoa.filter((k) => k !== 'chung');
  if (!emIds.length || !kn.length) return out;
  const ft = laDotFt(c, d);
  /* BC-DOT-QL: đợt thêm bất chợt = lượt gần nhất CÓ ĐIỂM, tuần thi ≤ hạn (FT: Mock; lớp thường: Progress / Final của lớp này; lượt chưa gắn tuần: tính). */
  const them = d.loai === 'them';
  const cp = !ft && d.loai === 'thang';   // KET-PET-BC: đợt tháng lớp liên tục = Checkpoint của lớp có tuần thi trong tháng
  const trongHan = '(pr.week_start IS NULL OR pr.week_start <= ?)';
  const rows = db().prepare(
    `SELECT a.student_id, sc.skill, a.kind, a.attempt_no, a.target_at_attempt, a.created_at, COALESCE(a.route_at_attempt, cy.route) AS route, pr.week_start AS tuan, sc.band, sc.raw_score, sc.raw_total
       FROM assessment_attempts a JOIN assessment_scores sc ON sc.attempt_id = a.id AND sc.skill IN (${DS_JSON})
       LEFT JOIN learning_cycles cy ON cy.id = a.cycle_id LEFT JOIN report_periods pr ON pr.id = ${tuanKnSql('a.id', 'sc.skill', 'a.planned_period_id', 'id')}
      WHERE a.student_id IN (${DS_JSON}) AND a.status != 'cancelled'
        AND ${ft ? `a.kind = 'mock' AND sc.band IS NOT NULL AND ${them ? trongHan : 'pr.year = ? AND pr.month = ?'}`
          : `${them ? "a.kind IN ('progress', 'final', 'checkpoint')" : cp ? "a.kind = 'checkpoint'" : 'a.kind = ?'} AND a.class_id = ? AND sc.raw_score IS NOT NULL${them ? ` AND ${trongHan}` : cp ? ' AND pr.year = ? AND pr.month = ?' : ''}`}
      ORDER BY pr.week_start DESC, a.attempt_no DESC, a.id DESC`,
  ).all(JSON.stringify(kn), JSON.stringify(emIds), ...(ft ? (them ? [d.han] : [Number(d.mo.slice(0, 4)), Number(d.mo.slice(5, 7))]) : them ? [c.id, d.han] : cp ? [c.id, Number(d.mo.slice(0, 4)), Number(d.mo.slice(5, 7))] : [d.loai, c.id])) as any[];
  const nguong = c.nguong_dat === 0 ? null : c.nguong_dat ?? RATIO_PASS_THRESHOLD;   // Đợt 50a: 0 = không xét đạt
  for (const r of rows) {
    const cua = out.get(r.student_id) ?? out.set(r.student_id, {}).get(r.student_id)!;
    if (cua[r.skill]) continue;   // mới nhất trước
    cua[r.skill] = ft
      ? { so: r.band, tong: null, kyVong: kyVongCuaLuot(r), nguong: null, luot: `MT${r.attempt_no}`, tuan: r.tuan ?? null }
      : { so: r.raw_score, tong: r.raw_total ?? null, kyVong: null, nguong, luot: tenBaiTu(c.bai_test, r.kind, r.attempt_no) ?? (r.kind === 'progress' ? 'Progress' : r.kind === 'checkpoint' ? nhanBai(khoaBai(r.kind, r.attempt_no)) : 'Final'), tuan: r.tuan ?? null };
  }
  return out;
}

/** Khoảng đọc tối đa — một đợt tháng / Progress; chặn đọc cả lịch sử. */
export const TOI_DA_NGAY = 120;
/** Kỳ của một đợt Báo cáo PH: đợt tháng = từ ngày 1 tháng của đợt tới hạn; đợt khác = từ ngày mở đợt trước (không có: hạn − 120 ngày) tới hạn. Luôn ≤ 120 ngày. */
export function khoangCua(d: DotBc, ds: readonly DotBc[]): { tu: string; den: string } {
  const tu = d.loai === 'thang' ? `${d.mo.slice(0, 8)}01` : dotTruoc(d, ds)?.mo ?? addDaysIso(d.han, -TOI_DA_NGAY);
  return { tu: [tu, addDaysIso(d.han, -TOI_DA_NGAY)].sort().at(-1)!, den: d.han };
}

type KyThamKhao = { den: string; tuanDau: string; tuanCuoi: string };
/** Đợt tháng = đúng các tuần của tháng (tuần thuộc tháng theo thứ Năm), kể cả khi hạn được dời; đợt khác theo `khoangCua`. */
function kyThamKhao(d: DotBc, ds: readonly DotBc[]): KyThamKhao {
  const { tu, den } = khoangCua(d, ds), t = d.loai === 'thang' ? tuanCuaThang(d.ma.slice(6)) : null;
  return { den, tuanDau: t?.[0] ?? mondayOfDate(tu), tuanCuoi: t?.at(-1) ?? den };
}
type DongThamKhao = { loai: 'lop' | 'mt'; student_id: number; skill: string; tuan: string | null; so: number | null; ten: string | null; diem: number | null; thang: number | null; band: number | null; chu: string | null };
/**
 * N587 / N588 — MỘT câu cho cả danh sách HV × kỹ năng: dòng Tiến độ trên lớp trong kỳ, ở mọi lớp HV học (mới nhất trước) + nhận xét của Mock Test GẦN NHẤT
 * (Mock Test gần nhất chưa có nhận xét thì không lấy nhận xét cũ hơn). `kemChu = false`: chỉ đủ để đếm, không đọc chữ. Quyền: nơi gọi kiểm.
 */
function docThamKhao(emIds: readonly number[], kn: readonly string[], ky: KyThamKhao, kemChu: boolean): DongThamKhao[] {
  const chu = (x: string) => (kemChu ? x : 'NULL');
  const ids = JSON.stringify(emIds), mon = JSON.stringify(kn);
  return db().prepare(
    `SELECT 'lop' AS loai, b.student_id AS student_id, b.skill AS skill, b.tuan AS tuan, NULL AS so, ${chu('COALESCE(b.ten_bai, bc.ten)')} AS ten, ${chu('b.diem')} AS diem,
            ${chu('b.thang')} AS thang, ${chu('b.band')} AS band, ${chu('b.nhan_xet')} AS chu, b.id AS id
       FROM bai_tren_lop b LEFT JOIN bai_chung bc ON bc.id = b.bai_chung_id
      WHERE b.student_id IN (${DS_JSON}) AND b.skill IN (${DS_JSON}) AND b.tuan BETWEEN ? AND ?
        AND COALESCE(NULLIF(TRIM(b.ten_bai), ''), NULLIF(TRIM(bc.ten), ''), NULLIF(TRIM(b.nhan_xet), '')) IS NOT NULL
     UNION ALL
     SELECT 'mt', x.student_id, x.skill, NULL, x.attempt_no, NULL, NULL, NULL, NULL, ${chu('x.chu')}, x.id
       FROM (SELECT a.student_id, s.skill, a.attempt_no, a.id, COALESCE(NULLIF(TRIM(s.nhan_xet_phu_trach), ''), NULLIF(TRIM(s.comment), '')) AS chu,
                    ROW_NUMBER() OVER (PARTITION BY a.student_id, s.skill ORDER BY a.attempt_no DESC, a.id DESC) AS thu
               FROM assessment_attempts a JOIN assessment_scores s ON s.attempt_id = a.id AND s.skill IN (${DS_JSON})
               LEFT JOIN report_periods pr ON pr.id = ${tuanKnSql('a.id', 's.skill', 'a.planned_period_id', 'id')}
              WHERE a.student_id IN (${DS_JSON}) AND a.kind IN ('mock', 'mt0') AND a.status != 'cancelled'
                AND NOT (s.no_show_period_id IS NOT NULL AND s.band IS NULL AND s.raw_score IS NULL)
                /* Số lượt đếm lại ở mỗi lộ trình: chỉ lấy Mock Test của lộ trình đang học trong đợt. */
                AND a.cycle_id IS (SELECT cy.id FROM learning_cycles cy WHERE cy.student_id = a.student_id AND substr(cy.started_at, 1, 10) <= ? ORDER BY cy.seq DESC LIMIT 1)
                /* Ghi nhận xét trước khi có điểm: xét theo tuần thi của lượt (chưa xếp tuần thì vẫn lấy). */
                AND COALESCE(s.nhap_dau_ngay, pr.week_start, '') <= ?) x
      WHERE x.thu = 1 AND x.chu IS NOT NULL
     ORDER BY 4 DESC, 11 DESC`,
  ).all(ids, mon, ky.tuanDau, ky.tuanCuoi, mon, ids, ky.den, ky.den) as DongThamKhao[];
}

/**
 * Ai đọc được Tham khảo của HV × kỹ năng: người xem được điểm lớp này; hoặc người đang được giao viết đúng ô đó (N529: GV lớp cũ) và còn xem được một lớp HV đã học
 * (người viết hộ chưa từng dạy HV thì không). Ghi danh của cả danh sách đọc MỘT câu, chỉ khi cần.
 */
function quyenThamKhao(p: Principal, classId: number, d: DotBc, q: ReturnType<typeof quyenBc>, qv: QuaViecBc | null, hvXem: (ma: string, phan?: string) => Set<number> | null, emIds: readonly number[]) {
  const xemLop = can(p, PERMISSIONS.ATTEMPT_VIEW, { classId }), chi = new Map<string, Set<number> | null>();
  let lop: Map<number, number[]> | undefined;
  const tungDay = (hv: number): boolean => {
    if (!lop) {
      lop = new Map();
      for (const r of db().prepare(`SELECT student_id AS hv, class_id AS lop FROM enrollments WHERE status != 'withdrawn' AND student_id IN (${DS_JSON})`)
        .all(JSON.stringify(emIds)) as { hv: number; lop: number }[]) (lop.get(r.hv) ?? lop.set(r.hv, []).get(r.hv)!).push(r.lop);
    }
    return !!lop.get(hv)?.some((x) => can(p, PERMISSIONS.ATTEMPT_VIEW, { classId: x }));
  };
  return (hv: number, k: string): boolean => {
    if (!chi.has(k)) chi.set(k, hvXem(d.ma, k));
    if (chi.get(k)?.has(hv) === false) return false;
    return xemLop || ((q.vietO(d, k, hv) || qv?.get(d.ma)?.get(k) === 'phu_trach') && tungDay(hv));
  };
}

/**
 * GET /classes/:id/bao-cao-ph/tham-khao?dot= — chữ của cụm "Tham khảo" (N587): cả lớp, cả kỳ, mọi kỹ năng người xem mở được, web gọi khi mở cụm lần đầu.
 * Quyền theo từng HV × kỹ năng (`quyenThamKhao`) — không được thì nhận rỗng, không lỗi.
 */
export function thamKhaoBaoCaoPh(p: Principal, classId: number, dotMa: string | null | undefined) {
  const { c, q, qv, hvXem, homNay, bo, ds } = napChung(p, classId, dotMa);
  const d = chonDot(ds, dotMa, homNay);
  const kn = bo.map((x) => x.khoa).filter((k) => k !== 'chung' && (q.xem || q.cuaToi(d).has(k) || qv?.get(d.ma)?.has(k)));
  const em: Record<number, Record<string, { lop: { tuan: string; ten: string | null; kq: string | null; nx: string | null }[]; mt: { nhan: string; nx: string } | null }>> = {};
  if (!kn.length) return { em };
  const tatCa = emCuaDot(c, bo, d, homNay).map((e) => e.id), duoc = quyenThamKhao(p, classId, d, q, qv, hvXem, tatCa);
  const ids = tatCa.filter((hv) => kn.some((k) => duoc(hv, k)));
  const gon = (s: string | null) => chuTron(s ?? '').trim() || null;
  for (const r of ids.length ? docThamKhao(ids, kn, kyThamKhao(d, ds), true) : []) {
    if (!duoc(r.student_id, r.skill)) continue;
    const x = ((em[r.student_id] ??= {})[r.skill] ??= { lop: [], mt: null });
    if (r.loai === 'mt') x.mt = { nhan: `MT${r.so}`, nx: gon(r.chu) ?? '' };
    else x.lop.push({ tuan: r.tuan!, ten: gon(r.ten), nx: gon(r.chu),
      kq: r.diem != null ? (r.thang != null ? `${Number(r.diem)}/${Number(r.thang)}` : String(Number(r.diem))) : r.band != null ? fmtBand(r.band) : null });
  }
  return { em };
}

/** GET /classes/:id/bao-cao-ph/phan?dot=&phan= — panel một phần: em, bản ghi đợt này, mức đợt trước (đặt sẵn), điểm gốc, người sửa cuối. */
export function phanBaoCaoPh(p: Principal, classId: number, dotMa: string | null | undefined, phanKhoa: string) {
  const { c, q, qv, hvXem, homNay, bo, ds } = napChung(p, classId, dotMa);
  const ph = bo.find((x) => x.khoa === phanKhoa);
  if (!ph) throw badRequest('Phần báo cáo không hợp lệ');
  const d = chonDot(ds, dotMa, homNay);
  /* Rà #2353 P1-1: GV đã rời lớp chỉ mở phần mình còn phải viết của đợt đó. Đợt 3: người của việc — đúng phần của việc. */
  if (!q.xem && !q.cuaToi(d).has(ph.khoa) && !qv?.get(d.ma)?.has(ph.khoa)) throw forbidden('Bạn chỉ xem được phần mình viết ở lớp cũ.');
  const truoc = dotTruoc(d, ds);
  /* BC-PH-KY-NANG: em không cần phần này (không học / Head bỏ) không có trong panel — không phải viết. */
  const chi = hvXem(d.ma, ph.khoa);
  const em = emCuaDot(c, bo, d, homNay).filter((e) => !e.khong[phanKhoa] && (!chi || chi.has(e.id)));
  const ids = JSON.stringify(em.map((e) => e.id));
  const bg = new Map<string, any>();
  if (em.length) {
    for (const r of db().prepare(
      `SELECT b.*, u.full_name AS sua_ten FROM bao_cao_ph b LEFT JOIN users u ON u.id = b.sua_boi
        WHERE b.phan = ? AND b.dot IN (?, ?) AND b.student_id IN (${DS_JSON})`,
    ).all(phanKhoa, d.ma, truoc?.ma ?? '', ids) as any[]) bg.set(`${r.dot}:${r.student_id}`, r);
  }
  const goc = ph.coDiem ? diemGoc(c, d, phanKhoa, em.map((e) => e.id)) : new Map();
  /* N588: dòng gập "Tham khảo · n tuần trên lớp · nhận xét MT1" — chỉ đếm, không đọc chữ (chữ tải khi mở cụm: `thamKhaoBaoCaoPh`). */
  const tk = new Map<number, [Set<string>, string | null]>();
  const duoc = phanKhoa !== 'chung' ? quyenThamKhao(p, classId, d, q, qv, hvXem, em.map((e) => e.id)) : null;
  const emTk = duoc ? em.map((e) => e.id).filter((hv) => duoc(hv, phanKhoa)) : [];
  if (emTk.length) {
    for (const r of docThamKhao(emTk, [phanKhoa], kyThamKhao(d, ds), false)) {
      const x = tk.get(r.student_id) ?? tk.set(r.student_id, [new Set(), null]).get(r.student_id)!;
      if (r.loai === 'mt') x[1] = `MT${r.so}`; else x[0].add(r.tuan!);
    }
  }
  /* Đợt 3 (N287 ③): người phụ trách việc viết được mọi ô của phần (cả khi xem được lớp) — hỏi khoá chỉ khi chưa viết được. Đợt 32b: còn lại theo từng HV. */
  const vietCua = new Set(em.filter((e) => q.vietO(d, ph.khoa, e.id)).map((e) => e.id));
  const vietHet = !q.vietHo && vietCua.size < em.length && (qv ?? quaViecBc(p.userId, c, homNay)).get(d.ma)?.get(ph.khoa) === 'phu_trach';
  const nv = nguoiVietDot(classId, d, homNay);
  return {
    lop: { id: c.id, ma: c.code }, dot: { ma: d.ma, nhan: nhanDotBc(d, homNay), han: d.han }, dotTruoc: truoc ? nhanDotBc(truoc, homNay) : null,
    phan: ph.khoa, vietHo: q.vietHo, ft: laDotFt(c, d),
    viet: vietHet || q.cuaToi(d).has(ph.khoa),
    em: em.map((e) => {
      const r = bg.get(`${d.ma}:${e.id}`);
      const t = truoc && bg.get(`${truoc.ma}:${e.id}`);
      return {
        id: e.id, ten: e.ten, dob: e.dob, nguoi: riengCuaHv(nv, e.id, p.userId)[ph.khoa] ?? null, viet: q.vietHo || vietHet || vietCua.has(e.id), banGhi: r ? docBanGhi(r) : null, du: !!r?.du,
        mucTruoc: t ? docBanGhi(t).muc : null, goc: goc.get(e.id) ?? null,
        sua: r ? { ten: r.sua_ten ?? null, luc: r.sua_luc } : null,
        ...(tk.has(e.id) && { tk: { tuan: tk.get(e.id)![0].size, mt: tk.get(e.id)![1] } }),
      };
    }),
  };
}

/**
 * GET /classes/:id/bao-cao-ph/lich-su?dot=&phan=&em= — N172 (chủ SP 08/12 "vẫn cần phải có phần lịch sử"): lịch sử MỘT ô (đợt, em, phần), mới nhất trước.
 * Quyền như mở panel phần (`phanBaoCaoPh`); em phải từng học lớp này (mã đợt dùng chung giữa các lớp). Web gọi khi mở mục Lịch sử — không nạp cùng danh sách.
 * Turso: lớp (nhớ) + đợt (tiến độ, tuỳ chỉnh) + MỘT câu lịch sử (chỉ mục đợt × em × phần).
 */
export function lichSuBaoCaoPh(p: Principal, classId: number, dotMa: string | null | undefined, phanKhoa: string, studentId: number | null) {
  const { c, q, qv, hvXem, homNay, bo, ds } = napChung(p, classId, dotMa);
  const ph = bo.find((x) => x.khoa === phanKhoa);
  if (!ph) throw badRequest('Phần báo cáo không hợp lệ');
  if (!studentId) throw badRequest('Thiếu học viên');
  const d = chonDot(ds, dotMa, homNay);
  if (!q.xem && !q.cuaToi(d).has(ph.khoa) && !qv?.get(d.ma)?.has(ph.khoa)) throw forbidden('Bạn chỉ xem được phần mình viết ở lớp cũ.');
  if (hvXem(d.ma, ph.khoa)?.has(studentId) === false) throw forbidden('Bạn chỉ xem được phần mình viết ở lớp cũ.');
  const dong = db().prepare(
    `SELECT l.id, l.luc, l.kieu, l.truoc, l.sau, u.full_name AS ten FROM bao_cao_ph_ls l LEFT JOIN users u ON u.id = l.nguoi
      WHERE l.dot = ? AND l.student_id = ? AND l.phan = ? AND EXISTS (SELECT 1 FROM enrollments e WHERE e.student_id = l.student_id AND e.class_id = ?)
      ORDER BY l.id DESC LIMIT 100`,
  ).all(d.ma, studentId, ph.khoa, c.id) as any[];
  return { dong: dong.map((r) => ({ id: r.id, luc: r.luc, nguoi: r.ten ?? null, kieu: r.kieu, truoc: r.truoc ? JSON.parse(r.truoc) : null, sau: r.sau ? JSON.parse(r.sau) : null })) };
}

/** PUT /classes/:id/bao-cao-ph — lưu MỘT (đợt, em, phần): mức, đặt sẵn, ô chữ, điểm sửa tay. Sửa sau hạn được (không khoá cứng); đợt chưa mở thì chặn. */
export const luuBaoCaoPh = (...a: Parameters<typeof luuMotO>): ReturnType<typeof luuMotO> => ghiGop(() => luuMotO(...a));   // Đợt 28a (N437): giao dịch gộp
function luuMotO(p: Principal, classId: number, body: any) {
  docTruocGhi([() => docLop(classId), () => docTuyChinhDot([classId]), () => dongPcBc(kemLopCu([classId])), () => docNguoiViet(kemLopCu([classId])), () => tienDoMocLop(classId), () => docGhiDanhBc(classId), demoToday, allProgrammes,
    ...(p.assignments.some((a) => a.classId === classId) ? [] : khoaViecBc(p.userId, classId))]);
  const c = docLop(classId);
  const homNay = demoToday();
  const q = quyenBc(p, c, homNay);
  let qv: Map<string, Map<string, VaiCuaViec>> | undefined;
  const viecBc = () => (qv ??= quaViecBc(p.userId, c, homNay));   // Đợt 3 (N287 ③): người phụ trách việc Báo cáo PH — chỉ hỏi khi quyền sẵn có hỏng
  if (!q.xem && !q.gvCu().size && !viecBc().size) throw forbidden('Lớp này nằm ngoài phạm vi bạn được xem.');   // PR-27 A8: phạm vi trước đợt / phần
  /* BC-GOP-HANG: chỉ cần mốc tuần để tính đợt — bỏ câu đếm em đang học của `classProgressMany` (tự lưu chạy nhiều lần mỗi ngày). */
  const moc = tienDoMocLop(classId);
  const d0 = dotCuaLop(c, homNay, moc ? new Map([[classId, moc]]) : undefined);
  if (!d0) throw badRequest('Chương trình của lớp chưa có mẫu báo cáo PH');
  const d = d0.ds.find((x) => x.ma === String(body?.dot ?? ''));
  if (!d) throw badRequest('Đợt báo cáo chưa mở hoặc không có ở lớp này');
  const ph = d0.bo.find((x) => x.khoa === body?.phan);
  if (!ph) throw badRequest('Phần báo cáo không hợp lệ');
  const sid = toInt(body?.studentId);
  const toi = (sid ? q.vietO(d, ph.khoa, sid) : q.cuaToi(d).has(ph.khoa)) || viecBc().get(d.ma)?.get(ph.khoa) === 'phu_trach';
  if (!toi && !q.vietHo) throw forbidden('Bạn không được phân công viết phần này.');
  /* BO-BAO-CAO-PH: em vừa bị bỏ đợt này vẫn lưu được (panel đang mở — chữ đang gõ không mất); em bỏ không tính "lớp đủ". */
  const emDot = emCuaDot(c, d0.bo, d, homNay, true, docGhiDanhBc(classId));
  if (!sid || !emDot.some((e) => e.id === sid)) throw badRequest('Học viên không có trong đợt báo cáo này');

  const khoaTc = new Set(tieuChiPhan(ph).map((x) => x.khoa));
  const muc: Record<string, MucBc> = {};
  for (const [k, v] of Object.entries(body?.muc && typeof body.muc === 'object' ? body.muc : {})) {
    if (!khoaTc.has(k) || !(MUC_BC as readonly unknown[]).includes(v)) throw badRequest('Mức tiêu chí không hợp lệ');
    muc[k] = v as MucBc;
  }
  const datSan = (Array.isArray(body?.datSan) ? body.datSan : []).filter((k: unknown): k is string => typeof k === 'string' && k in muc);
  const chu = chuTuDo(body?.chu, ph.khoa === 'chung' ? 'Nhận xét chung' : 'Đề xuất cải thiện', 4000) ?? '';
  let diemSua: number | string | null = null;
  if (body?.diemSua != null && String(body.diemSua).trim() !== '') {
    if (!ph.coDiem) throw badRequest('Phần này không có ô điểm');
    if (typeof body.diemSua !== 'number' && typeof body.diemSua !== 'string') throw badRequest('Điểm không hợp lệ');
    const ft = laDotFt(c, d);
    const tong = ft ? null : diemGoc(c, d, ph.khoa, [sid]).get(sid)?.tong ?? null;
    if (!ft && tong == null) throw badRequest('Chưa có điểm bài để sửa');
    /* BCPH-PDF: FT sửa được thành CHỮ tự do ("6.5 - 7.0", như mẫu PDF); chữ số vẫn kiểm band / tổng. */
    const r = docDiemSua(body.diemSua, ft, tong);
    if (r.loi) throw badRequest(r.loi);
    diemSua = r.gt;
  }
  /* BC-PH-KY-NANG (chủ SP 28/11 "cho thêm cả lựa chọn không ghi / để lại điểm trong báo cáo"): `boDiem` = không in điểm phần này vào tệp; điểm gốc / sửa tay giữ để bật lại. */
  if (body?.boDiem !== undefined && typeof body.boDiem !== 'boolean') throw badRequest('Yêu cầu không hợp lệ');
  const boDiem = body?.boDiem === true;
  if (boDiem && !ph.coDiem) throw badRequest('Phần này không có ô điểm');
  const b: BanGhiBc = { muc, datSan, chu, diemSua, boDiem };
  const du = phanDu(ph, b) ? 1 : 0;
  const luc = nowIso();
  /* N172: lịch sử — MỘT câu đọc bản đang lưu + dòng lịch sử cuối của ô; đọc + ghi lịch sử + ghi bài cùng MỘT giao dịch (hai người lưu cùng ô: lịch sử không lệch bài; bài lỗi → lịch sử cuộn lại). */
  const banDangLuu = () => db().prepare(
      `SELECT b.id, b.muc, b.dat_san, b.chu, b.diem_sua, b.bo_diem, b.sua_luc, u.full_name AS sua_ten, l.id AS ls_id, l.nguoi AS ls_nguoi, l.luc AS ls_luc, l.kieu AS ls_kieu
         FROM (SELECT ? AS dot, ? AS sid, ? AS phan) k
         LEFT JOIN bao_cao_ph b ON b.dot = k.dot AND b.student_id = k.sid AND b.phan = k.phan
         LEFT JOIN users u ON u.id = b.sua_boi
         LEFT JOIN bao_cao_ph_ls l ON l.id = (SELECT MAX(id) FROM bao_cao_ph_ls WHERE dot = k.dot AND student_id = k.sid AND phan = k.phan)`,
    ).get(d.ma, sid, ph.khoa) as any;
  docKhiMo([banDangLuu]);
  tx(() => {
    const cu = banDangLuu();
    /* PR-11 (K10-01): so-và-đổi — `suaLuc` = mốc ô web đang thấy (null = ô trống); ô đã được lưu sau mốc đó → 409, không đè. So trong CÙNG giao dịch
       (BEGIN IMMEDIATE) với câu đọc sẵn có — không thêm vòng đọc. Thân không có `suaLuc` (đường cũ) thì không so. */
    if (body && 'suaLuc' in body && (cu?.sua_luc ?? null) !== (body.suaLuc ?? null)) {
      throw cu?.sua_ten ? loi(409, '{ten} vừa sửa, tải lại?', { ten: cu.sua_ten }) : conflict('Người khác vừa sửa, tải lại?');
    }
    const truoc = cu?.id ? anhBc(docBanGhi(cu)) : null;
    const sau = anhBc(b);
    if (truoc !== sau) {
      if (cu?.ls_id && cu.ls_kieu === 'luu' && cu.ls_nguoi === p.userId && Date.parse(luc) - Date.parse(cu.ls_luc) < GOP_LS_MS) {
        db().prepare('UPDATE bao_cao_ph_ls SET sau = ?, luc = ? WHERE id = ?').run(sau, luc, cu.ls_id);
      } else db().prepare(`${DAU_LS} VALUES (?,?,?,?,?,?,?,?,?)`).run(classId, d.ma, sid, ph.khoa, p.userId, luc, 'luu', truoc, sau);
    }
    db().prepare(
      `INSERT INTO bao_cao_ph (class_id, dot, student_id, phan, muc, dat_san, chu, diem_sua, du, sua_boi, sua_luc, bo_diem)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
       ON CONFLICT (dot, student_id, phan) DO UPDATE SET class_id = excluded.class_id, muc = excluded.muc, dat_san = excluded.dat_san, chu = excluded.chu,
         diem_sua = excluded.diem_sua, du = excluded.du, sua_boi = excluded.sua_boi, sua_luc = excluded.sua_luc, bo_diem = excluded.bo_diem`,
    ).run(classId, d.ma, sid, ph.khoa, JSON.stringify(muc), JSON.stringify(datSan), chu, diemSua, du, p.userId, luc, boDiem ? 1 : 0);
    ghiNhatKy({ actorUserId: p.userId, action: 'bao_cao_ph.luu', entityType: 'student', entityId: sid, entityLabel: c.code,
      after: { dot: d.ma, phan: ph.khoa, du: !!du, vietHo: !toi, ...(boDiem ? { boDiem } : {}) } });
  });
  return { du: !!du, suaLuc: luc };
}

/** Tối đa em một lần bỏ / khôi phục (lớp đông nhất ~40 em). */
const TOI_DA_BO_EM = 200;
/**
 * POST /classes/:id/bao-cao-ph/bo-em { dot, studentIds, khoiPhuc? } — BO-BAO-CAO-PH (chủ SP 26/11: "cho Admin/ Head có thể bỏ không báo cáo của một vài học sinh đơn lẻ"
 * · "cho chọn tick nhiều đi"). Bỏ: các em không cần Báo cáo PH ĐỢT NÀY Ở LỚP NÀY (đợt sau vẫn báo cáo) — rời việc GV, chip tab, việc Admin / QL, "n/N", tệp xuất
 * (`emTrongDot`). Bài đã viết GIỮ (không xoá chữ); không có trạng thái "đã gửi" (xuất là ảnh lúc bấm) nên bỏ được cả em đã đủ. Khôi phục (= Hoàn tác) xoá dòng.
 * Quyền như bỏ đợt (`quyetDot`: Head · Quản trị · Admin chi nhánh lớp; GV / TVV 403). Một em không thuộc lớp × đợt → 404 cả lô (không ghi gì). Em đã ở trạng thái
 * đích bỏ qua (bấm Hoàn tác hai lần không lỗi); `doi` = em thật sự đổi. Nhật ký mỗi em (hồ sơ HV › Lịch sử).
 * BC-PH-KY-NANG (chủ SP 28/11 "chọn cụ thể hơn là kĩ năng nào không cần hoặc có cần"): `phan` (mảng kỹ năng, không 'chung') = bỏ ĐÚNG các kỹ năng đó (thay quyết
 * định cũ của em đợt này); không có `phan` = bỏ cả em. `truoc` = quyết định trước của từng em đổi — web Hoàn tác trả đúng về đó.
 * Turso: lớp (nhớ) + đợt (tiến độ, tuỳ chỉnh) + em (1) + 1 ghi nhiều dòng + 1 nhật ký nhiều dòng — không theo số em; lần bỏ làm lớp đủ → + 1 câu em + 2 câu tin Admin "đủ".
 */
export function boEmBaoCaoPh(p: Principal, classId: number, body: any) {
  const c = docLop(classId);
  const homNay = demoToday();
  if (!quyenBc(p, c, homNay).quyetDot) throw forbidden('Chỉ Head, Quản trị, Admin của chi nhánh bỏ được báo cáo PH của học viên.');
  if (body?.khoiPhuc !== undefined && typeof body.khoiPhuc !== 'boolean') throw badRequest('Yêu cầu không hợp lệ');
  const tho = Array.isArray(body?.studentIds) ? body.studentIds : [];
  const sids = [...new Set(tho.map(toInt))] as (number | null)[];
  if (!sids.length || sids.some((x) => !x || x < 1)) throw badRequest('Chọn ít nhất một học viên');
  if (sids.length > TOI_DA_BO_EM) throw loi(400, 'Tối đa {n} học viên một lần', { n: TOI_DA_BO_EM });
  const d0 = dotCuaLop(c, homNay);
  if (!d0) throw badRequest('Chương trình của lớp chưa có mẫu báo cáo PH');
  const d = d0.ds.find((x) => x.ma === String(body?.dot ?? ''));
  if (!d) throw badRequest('Đợt báo cáo chưa mở hoặc không có ở lớp này');
  const khoiPhuc = body?.khoiPhuc === true, veLuat = body?.veLuat === true;   // `veLuat` = Hoàn tác về đúng "tự Không báo cáo" (N531, `truoc` = 'tu_dong')
  /* Theo kỹ năng: `phan` = không cần, `can` = cần dù không học (PTA chốt 28/11 "không cần HOẶC CÓ CẦN"). Đúng khoá phần của lớp, không 'chung'
     (bỏ Nhận xét chung = bỏ cả em); một kỹ năng không ở cả hai; theo thứ tự bộ phần để so / lưu ổn định. */
  let phan: QuyetKyNang | null = null;
  if ((body?.phan !== undefined || body?.can !== undefined) && !khoiPhuc) {
    const ky = d0.bo.filter((x) => x.khoa !== 'chung').map((x) => x.khoa);
    const doc = (v: unknown) => {
      if (v === undefined) return [];
      if (!Array.isArray(v) || v.some((k: unknown) => typeof k !== 'string' || !ky.includes(k))) throw badRequest('Kỹ năng không hợp lệ');
      return ky.filter((k) => v.includes(k));
    };
    phan = { bo: doc(body.phan), can: doc(body.can) };
    if (!phan.bo.length && !phan.can.length) throw badRequest('Chọn ít nhất một kỹ năng');
    if (phan.bo.some((k) => phan!.can.includes(k))) throw badRequest('Kỹ năng không hợp lệ');
  }
  const emDot = emCuaDot(c, d0.bo, d, homNay, true);
  const theoId = new Map(emDot.map((e) => [e.id, e]));
  if (sids.some((x) => !theoId.has(x!))) throw notFound('Học viên không có trong đợt báo cáo này');   // em lớp khác (kể cả id thật) qua id lớp mình
  const ke = (e: EmDot): 'em' | QuyetKyNang | null => (e.bo ? 'em' : e.quyet), GIU: QuyetKyNang = { bo: [], can: [] };
  /* Đích TỪNG em (PTA rà #2335 P2-3): "Cần" chỉ ghi cho kỹ năng em đó thật sự không học; em không có gì áp được (vd chỉ bấm "Cần W1" mà em học W1) → GIỮ quyết định cũ. */
  const dichCua = (e: EmDot): 'em' | QuyetKyNang | null => {
    if (veLuat) return null;
    if (khoiPhuc) return e.motTuanFt && ke(e) ? GIU : null;   // N531: xoá dòng thì luật tự động bỏ lại, nên ghi "vẫn cần"
    if (!phan) return 'em';
    const q = { bo: phan.bo, can: phan.can.filter((k) => e.khongHoc.includes(k)) };
    return q.bo.length || q.can.length ? q : ke(e);
  };
  const doi = sids.map((x) => theoId.get(x!)!).filter((e) => JSON.stringify(ke(e)) !== JSON.stringify(dichCua(e)));
  if (!doi.length) return { doi: [] as number[], truoc: {} };
  const luc = nowIso();
  const xoa = doi.filter((e) => dichCua(e) === null), ghi = doi.filter((e) => dichCua(e) !== null);
  const nganKy = (ds: string[]) => ds.map((k) => d0.bo.find((x) => x.khoa === k)!.ngan).join(' · ');
  const nganQ = (q: QuyetKyNang) => [q.bo.length ? `Không cần ${nganKy(q.bo)}` : '', q.can.length ? `Cần ${nganKy(q.can)}` : ''].filter(Boolean).join(' · ');
  tx(() => {
    if (xoa.length) db().prepare(`DELETE FROM bao_cao_ph_bo_em WHERE class_id = ? AND dot = ? AND student_id IN (${DS_JSON})`).run(classId, d.ma, JSON.stringify(xoa.map((e) => e.id)));
    if (ghi.length) {
      chenNhieuDong('INSERT INTO bao_cao_ph_bo_em (student_id, dot, class_id, nguoi, luc, phan)', ghi.map((e) => {
        const q = dichCua(e);
        return [e.id, d.ma, classId, p.userId, luc, q === 'em' ? null : JSON.stringify(q)];
      }), ' ON CONFLICT (student_id, class_id, dot) DO UPDATE SET nguoi = excluded.nguoi, luc = excluded.luc, phan = excluded.phan');
    }
    writeAuditLo(doi.map((e) => {
      const q = veLuat ? 'em' : khoiPhuc ? null : dichCua(e);
      return { actorUserId: p.userId, action: q === null ? 'bao_cao_ph.bo_em_khoi_phuc' : q === 'em' ? 'bao_cao_ph.bo_em' : 'bao_cao_ph.bo_phan', entityType: 'student',
        entityId: e.id, entityLabel: c.code, after: { dot: d.ma, nhan: nhanDotBc(d, homNay), ...(q && q !== 'em' ? { phan: nganQ(q) } : {}) } };
    }));
  });
  return { doi: doi.map((e) => e.id), truoc: Object.fromEntries(doi.map((e) => [e.id, e.tuBo ? 'tu_dong' as const : JSON.stringify(ke(e)) === JSON.stringify(GIU) ? null : ke(e)])), luc };
}

/** GET /bao-cao-ph/lop?branchId= — lớp cùng chi nhánh người xem quyết được đợt (hộp "Áp thêm lớp" của BC-DOT-QL). Một câu (`lopDayDu`, nhớ theo request). */
export function lopChoQuyetDot(p: Principal, branchId: number): { id: number; ma: string; ft: boolean; ct: string }[] {
  return [...lopDayDu().values() as Iterable<Lop>].filter((c) => c.branch_id === branchId && c.status === 'active' && boPhanCua(c) && quyenBc(p, c).quyetDot)
    .sort((a, b) => a.code.localeCompare(b.code)).map((c) => ({ id: c.id, ma: c.code, ft: lopFt(c), ct: c.programme_code ?? c.kind }));
}
