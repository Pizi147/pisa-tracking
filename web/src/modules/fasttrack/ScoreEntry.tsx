import { createContext, useContext, useEffect, useId, useRef, useState } from 'react';
import { ODiem } from '../../ui/ODiem.tsx';
import { lopMuc } from '../../ui/TyLe.tsx';
import { api, invalidate, invalidateGop, type HoiTaiCho } from '../../lib/api.ts';
import { useToast } from '../../ui/Toast.tsx';
import { SK_HOAN_TAC_DIEM, nutHoanTacDiem, thongBaoTuDong, thongBaoVang } from '../cham/thongBaoVang.ts';
import { Info, Status } from '../../ui/ui.tsx';
import { useTrangThaiLuuO } from '../../ui/SaveState.tsx';
import { useChanRoiNhap } from '../../ui/chanRoiNhap.tsx';
import { Han } from '../../ui/Han.tsx';
import { LOP_DA_LUU } from '../../ui/KhuonViec.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { fmtBand, skillLabel } from '../../lib/format.ts';
import { useXemViec } from '../congViec/khoVuaSinh.ts';
import type { gvChamPayload } from '../cham/GvCham.tsx';
import { chuPhanTram, type MucSo,
  chuNutVang, lenhDau, nutTaiO, oLuoiThuong, tuanLich, ENTRY_SKILL_SHORT, HOAN_TAC_VANG_MS, type EntrySkill, type ThieuNhanXet, type VangRa,
} from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';

export type Cell = {
  skill: EntrySkill;
  /** P8 (N13): em không học ô này — "Không học", không nhận gõ. */
  khongHoc?: boolean;
  /** NHAP-DIEM-b: lượt đã huỷ (máy chủ chỉ gửi khi có) — ô chỉ đọc ghi "Lượt đã huỷ". */
  luotHuy?: boolean;
  /** N198: lộ trình đã kết thúc — người xem chỉ xem (Head / Quản trị sửa được; máy chủ chỉ gửi khi có). */
  ltDong?: boolean;
  assessedSkill: string;
  /** false khi Quản lý đã chốt trước là đợt này không yêu cầu kỹ năng đó. */
  required: boolean;
  rawScore: number | null;
  criteria: (number | null)[];
  band: number | null;
  resultDate: string | null;
  enteredByName: string | null;
  enteredAt: string | null;
  /** OV-14c: người nhập (id) — hộp chấm S "Đã chấm bởi … lúc …" khi là người khác. */
  enteredById?: number | null;
  /** Hạn chấm CỦA CHÍNH MÔN NÀY, tính từ tuần thi của nó — không phải hạn của cả đợt. */
  deadline: string | null;
  deadlineSource: 'skill_override' | 'attempt_override' | 'default' | 'none';
  overdue: boolean;
  progress: string;
  canEdit: boolean;
  /** LUAT-34: đợt "Đủ điểm" (hết Chủ nhật của tuần bắt buộc muộn nhất) — chỉ là trạng thái, không còn khoá (R11 bỏ). */
  khoa?: boolean;
  /** LUAT-34 (T20b): ô trống có điểm đã huỷ còn cất — hộp chấm có "Khôi phục điểm". */
  diemHuy?: boolean;
  /** Tuần thi riêng của môn này. W1 và W2 dùng chung lịch của môn Writing. */
  periodId?: number | null;
  periodCode?: string | null;
  weekStart?: string | null;
  weekRange?: string | null;
  sitStatus?: string;
  /** N484: quá 30 ngày chưa chấm — ô ghi "chưa chấm", không phải "Đã huỷ". */
  huyQuaHan?: boolean;
  /**
   * DẤU '-' "KHÔNG CÓ BÀI" (rule book §17.1). `null` = không có dấu nào còn hiệu lực. `text` là câu đã dựng sẵn
   * ở máy chủ: "Không có bài · Có thể sửa đến hết Chủ nhật 20/09", "Không dự thi · Tuần W3 SEP 2026", …
   */
  noShow?: {
    state: 'khong-co-bai' | 'khong-du-thi' | 'cho-ql-hieu-chinh' | 'da-huy';
    text: string; effectiveOn: string | null; editableUntil: string | null;
  } | null;
  /**
   * PR-BV: dấu "-" ĐÃ CHỐT còn trên ô — ô hiện "-" (kèm `→ W3 SEP` khi đã dời) tới khi có điểm. Xoá "-" (tẩy ô + Lưu) = hết vắng,
   * máy chủ trả lịch như trước khi gõ. `goDuoc` = người xem gỡ được lúc này (QL, GV chấm, GVCN — mọi lúc từ OV-13h).
   */
  daChot?: {
    doiSang: string | null; goDuoc: boolean;
    /** OV-11a: mã tuần có "-" (tuần gốc) — hộp tuần thi bù ghi "vắng lần 1 · dời từ W2 SEP". */
    tuTuan?: string;
    /** OV-4b: lần vắng · lúc ghi "-" · người ghi (hộp ô Vắng). */
    lan: number; ghiLuc: string | null; ghiBoi: string | null;
  } | null;
  /** NEN-SUA: ô ĐÃ CÓ ĐIỂM ở tuần thi bù — mã tuần có "-" (tuần cũ), dòng "vắng W3 SEP". */
  doiTu?: string;
  /** Đợt 26 (N410): ghi vắng bây giờ thì ra sao — chỉ có khi người xem ghi "-" được vào ô chưa có điểm. */
  vangRa?: VangRa;
  /** PR-HSM (YC-13.5), OV-4b: nhận xét của bài nhập (L/R/W1/W2/S). */
  nhanXet?: string | null;
  /** OV-12b (máy chủ tính, `thieuNhanXetMt`): nhóm nguyên nhân đã chọn (thứ tự) · lượt MT đòi nhận xét · kỳ vọng lượt · ô có điểm còn thiếu. */
  nhomNguyenNhan?: string[];
  nenCoNhanXet?: boolean;
  /** SV-NX-CASE: ô Mock có chip nhóm nguyên nhân (mọi MT); `nenCoNhanXet` = chỉ NHẮC (MT mới nhất của em). */
  coNhom?: boolean;
  kyVong?: number | null;
  thieuNhanXet?: ThieuNhanXet | null;
  /** PR-HSM (T39): GV chấm Speaking — tài khoản (`userId`) hoặc người ngoài (`userId: null`). */
  gvCham?: { userId: number | null; ten: string } | null;
  /** OV-13k: "Nhận xét GV phụ trách" của ô S chấm chéo (lưu riêng, dưới nhận xét người chấm). */
  nhanXetPhuTrach?: { chu: string; ten: string | null } | null;
};

export type SavePatch = {
  rawScore?: number | null;
  /** T10 (PR-MTa): band nhập thẳng (không cùng số câu / tiêu chí có giá trị). */
  band?: number | null;
  criteria?: (number | null)[]; resultDate?: string | null;
  /** `true` = báo "-" (không có bài), `false` = gỡ dấu. Không phải điểm 0. */
  noShow?: boolean;
  /** LUAT-34 (T20b): "Khôi phục điểm" — gọi `POST …/huy-diem { huy: false }` (Khôi phục, NHAP-DIEM-b) thay cho lưu điểm (cùng đường trạng thái lưu, không gửi máy chủ trường này). */
  khoiPhuc?: true;
  /** RB-5 — lý do khi sửa một ô ĐÃ CÓ điểm chính thức (máy chủ đòi khi giá trị đổi hoặc bị xoá). */
  lyDo?: string;
  /** PR-HSM, OV-4b: nhận xét (`null` = xoá) — không phải điểm: không lý do, không đổi "Nhập bởi". */
  nhanXet?: string | null;
  /** PR-HSM: GV chấm Speaking, dạng `nguoiThanhPayload` (`null` = xoá). */
  gvCham?: ReturnType<typeof gvChamPayload>;
  /** OV-12b: nhóm nguyên nhân (mã, thứ tự chọn) — ô MT dưới kỳ vọng. */
  nhomNguyenNhan?: string[];
  /** Chấm trùng (PTA 30/11): điểm ô lúc mở hộp (`diemLucMoCua`) — máy chủ hỏi khi người khác vừa nhập điểm khác. */
  diemLucMo?: (number | null)[];
  /** Đợt 71e: ghi "-" ở một task Writing — điểm task kia lúc mở hộp. */
  diemLucMoKia?: Record<string, (number | null)[]>;
  /** Đợt 71e: nhận xét lúc mở ô — người khác vừa sửa thì máy chủ trả 409 (`laTrungChu`). */
  nhanXetLucMo?: string | null;
  /** Đợt 9: phần đã huỷ — tuần HV thi thật (ISO), máy chủ xếp phần thi về tuần đó. */
  tuanThi?: string;
};

/** Chấm trùng: "điểm lúc mở" của ô FT — cùng thứ tự máy chủ so (`kiemChamTrung`): [số câu, band, 4 tiêu chí]. */
export const diemLucMoCua = (c: Pick<Cell, 'rawScore' | 'band' | 'criteria'>): (number | null)[] =>
  [c.rawScore, c.band, ...c.criteria];
/** Người dùng bấm "Giữ điểm" ở câu hỏi chấm trùng (409 `chamTrung`, đã đóng hộp hỏi). */
export const laGiuDiem = (e: any): boolean => !!e?.huy && !!e?.details?.chamTrung;
/** Đợt 71e: người khác vừa sửa nhận xét của ô (409) — nơi gõ hiện hai bản (`HaiBan`), không phải lỗi lưu. */
export const laTrungChu = (e: any): boolean => e?.status === 409 && e?.details?.truong === 'nhanXet';

/** Tuỳ chọn của một lần lưu. `nem` = ném lỗi ra cho nơi gọi (hộp lý do hiện câu lỗi ngay tại ô) thay vì chỉ toast. */
/** `xoaDiem` (NHAP-DIEM-b): lần lưu này xoá một điểm đã có (ô trống + Lưu) — nơi lưu báo kèm Hoàn tác (= Khôi phục bản cất). */
export type SaveOpts = { nem?: boolean; xoaDiem?: boolean;
  /** CV-4 (mockup v30 d2): hỏi chấm trùng TẠI Ô (trong hộp nhập điểm neo ở ô) thay hộp chung giữa màn — `api.put` gọi hàm này với câu máy chủ. */
  hoi?: HoiTaiCho };


/** Ô KHÔNG nhận lệnh "-" mới: đang mang dấu của chính tuần này. "-" đã chốt mà bài đã dời (`doiSang`) là dấu tuần cũ — tuần mới vẫn báo vắng được. */
export const chanDau = (cell: Cell) => !!cell.noShow || (!!cell.daChot && !cell.daChot.doiSang);
/** Ô sửa được ở lưới: quyền nhập thường, HOẶC gỡ được dấu "-" đã chốt (PR-BV). RKC: ô vắng / huỷ / lớp kết thúc / em lưu trữ — máy chủ quyết
 * `canEdit`, thao tác hậu quả lớn thì máy chủ hỏi (`canXacNhan`); web không tự khoá thêm. */
export const suaDuoc = (cell: Cell) => cell.canEdit || !!cell.daChot?.goDuoc;

/** Ô đã có điểm chính thức. */
export const coDiemChinhThuc = (cell: Cell) => cell.band !== null || cell.rawScore !== null;

/** N120 (chủ SP 02/12): ô MỞ được hộp chấm — sửa được, HOẶC có điểm / nhận xét để xem (người không quyền: hộp chỉ xem + nút Dịch). */
export const moDuoc = (cell: Cell) => suaDuoc(cell) || coDiemChinhThuc(cell) || !!cell.nhanXet?.trim() || !!cell.nhanXetPhuTrach?.chu.trim();

/** T10: gợi ý band ở tooltip ô L/R. */

/** T10: ô Band của hộp tiêu chí — đầu vào là band đã lưu khi ô chỉ có band (bốn tiêu chí trống). */
export const bandBanDau = (cell: Cell) => (cell.band !== null && cell.criteria.every((v) => v === null) ? fmtBand(cell.band) : '');

/** Vì sao ô này chỉ đọc — MỘT câu cho ô số câu và ô tiêu chí (RKC: chỉ còn lý do quyền). */
export const LY_DO_CHI_DOC = t('Bạn không được phân công kỹ năng này');
/** NHAP-DIEM-b (đặc tả 5.5 "ô chỉ đọc nói đúng lý do"): lượt đã huỷ · kỹ năng ngoài đợt · chưa phân công. */
export const lyDoChiDoc = (c: { required: boolean; luotHuy?: boolean; ltDong?: boolean }) => (c.luotHuy ? t('Lượt đã huỷ') : c.ltDong ? LY_DO_LT_DONG
  : c.required ? LY_DO_CHI_DOC : t('Không có trong đợt này'));
/** N198: ô / lượt của lộ trình đã kết thúc. */
export const LY_DO_LT_DONG = t('Lộ trình đã kết thúc');

/**
 * HOTFIX-3 (OV-13o): điểm vừa lưu (dòng `score` máy chủ trả về) đè lên ô cũ tới khi bảng tải lại được — tải lại hỏng thì ô vẫn hiện
 * điểm đã lưu, không quay về "Nhập" chờ Thử lại.
 */
export const apDiemVuaLuu = (cell: Cell, s?: { band?: number | null; raw_score?: number | null; c1?: number | null; c2?: number | null; c3?: number | null; c4?: number | null }): Cell =>
  (!s ? cell : { ...cell, band: s.band ?? null, rawScore: s.raw_score ?? null, criteria: [s.c1 ?? null, s.c2 ?? null, s.c3 ?? null, s.c4 ?? null] });

/**
 * TOC-PUT #7 (chủ SP 30/11, giảm compute): lưới đang mở (`LuoiChamLop` có `thayDuLieu`) — lưu ô gửi `?hang=<lop>`, máy chủ trả hàng vừa lưu (cùng hàm dựng
 * lưới) và `thay` đặt hàng đó vào dữ liệu lưới; `true` = đã thay → nơi gọi khỏi tải lại lưới (`onSaved(true)`). Không có (hồ sơ Mock, hàng lịch MT…) = như cũ.
 */
export const HangLuoiCtx = createContext<{ lop: number; thay: (hang: { attemptId: number }) => boolean } | null>(null);
/** `?hang=` của lần lưu (lưới đang mở) — dùng chung cho lưới FT và lớp thường. */
export const thamSoHang = (h: { lop: number } | null) => (h ? `?hang=${h.lop}` : '');
/**
 * PR-21 (log 24h: lưu MỘT ô → tải lại mọi lưới lớp đang mở): lưu từ lưới của lớp `h.lop` chỉ vô hiệu đường của CHÍNH lớp đó — điểm một lượt chỉ nằm ở lưới lớp
 * của lượt; lưới lớp khác đang mở (Lịch Test "Mở tất cả lớp", nhiều panel) khỏi tải lại. Không có lưới (trang lượt, hồ sơ HV) → cả `/classes` như cũ.
 */
export const duongLopLuu = (h: { lop: number } | null): string[] => (h ? [`/classes/${h.lop}/`, `/classes/${h.lop}$`] : ['/classes']);

/**
 * Lưu điểm một kỹ năng. Khi lỗi, giữ nguyên giá trị người dùng vừa gõ để họ bấm lại,
 * không âm thầm quay về giá trị cũ.
 */
/* `onSaved(daThay)`: `true` = hàng lưới đã thay bằng bản máy chủ trả (TOC-PUT #7) — khỏi tải lại lưới. */
export function useSaveScore(attemptId: number, onSaved?: (daThay?: boolean) => void, tenHv?: string) {
  const hangLuoi = useContext(HangLuoiCtx);
  const toast = useToast(), xemViec = useXemViec();
  const [saving, setSaving] = useState<string | null>(null);
  /*
   * TRẠNG THÁI LƯU THEO TỪNG Ô (PR-UX1, lỗi thật bản chính 24/09): trước đây dòng chỉ nhớ lần lưu CUỐI — ô L hỏng rồi
   * ô R lưu được thì dòng hiện "Đã lưu". Nay mỗi ô một trạng thái (`o`, `loi`); dòng chỉ "đã lưu" khi không còn ô lỗi,
   * còn thì "n ô chưa lưu" + Lưu lại. Lỗi nói rõ ở ô nào, không một lỗi chung cho cả bảng.
   */
  const tt = useTrangThaiLuuO<SavePatch>(`ft:${attemptId}`);
  const inflight = useRef(new Set<string>());
  /* HOTFIX-3: dòng điểm vừa lưu theo kỹ năng — nơi gọi xoá khi dữ liệu bảng đổi (`xoaVuaLuu`). */
  const [vuaLuu, setVuaLuu] = useState<Record<string, any>>({});

  /** `'trung'` = cùng ô đang gửi (R1-LUU-TIEP: hộp nhập coi là "đang lưu", không báo lỗi). */
  const save = async (skill: string, patch: SavePatch, opts: SaveOpts = {}): Promise<boolean | 'trung'> => {
    if (inflight.current.has(skill)) return 'trung';   // chặn gửi lặp cùng một ô
    inflight.current.add(skill);
    setSaving(skill);
    tt.batDau(skill);
    try {
      const r = patch.khoiPhuc
        ? await api.post<any>(`/attempts/${attemptId}/skills/${encodeURIComponent(skill)}/huy-diem`, { huy: false })   // NHAP-DIEM-b: một đường Huỷ điểm ⇄ Khôi phục
        : await api.put<any>(`/attempts/${attemptId}/scores/${encodeURIComponent(skill)}${thamSoHang(hangLuoi)}`, patch, opts.hoi ? { hoi: opts.hoi } : undefined);
      if (patch.khoiPhuc) toast.push('ok', t('Đã khôi phục điểm {x}{x2}', { x: ((r?.o as string[] | undefined) ?? [skill]).map((k) => ENTRY_SKILL_SHORT[k as EntrySkill]).join(' + '), x2: tenHv ? ` · ${tenHv}` : '' }));
      /* PR-BV: xoá "-" đã chốt — máy chủ trả tuần bài về / giữ (mockup bản 2). */
      if (r?.goVang?.tuanVe) {
        /* CV-SUA-1011: "Đã bỏ vắng · Hoàn tác" như gõ "-". Đợt 45: Hoàn tác = máy chủ trả đúng dấu, lịch, lần vắng như trước khi bỏ (`dao`) — ghi lại "-" thì môn đã huỷ bị chặn. */
        toast.push('ok', t('Đã bỏ vắng {x}{x2} · {x3} {tuanVe}', { x: ENTRY_SKILL_SHORT[skill as EntrySkill], x2: tenHv ? ` · ${tenHv}` : '', x3: r.goVang.giuLich ? t('giữ') : t('về'), tuanVe: r.goVang.tuanVe }),
          nutHoanTacDiem(toast, `vang:${attemptId}:${skill}`, r.goVang.dao, () => sauHoanTac(null)));
      } else if (r?.boKhongDuThi) {
        /* KIEM-TAY-1011 · N342: gỡ "-" ở MT0 / MT cũ (ô "Đã huỷ") — tuần không đổi; Hoàn tác = ghi lại "-" (máy chủ chốt lại như cũ). */
        toast.push('ok', t('Đã khôi phục {mon}{ai}', { mon: ENTRY_SKILL_SHORT[skill as EntrySkill], ai: tenHv ? ` · ${tenHv}` : '' }),
          { key: `vang:${attemptId}:${skill}`, ms: HOAN_TAC_VANG_MS, demLui: true, hanhDong: { nhan: t('Hoàn tác'), onBam: () => void save(skill, { noShow: true }) } });
      }
      /* W1: điểm thường → gộp vô hiệu 1,5 s (mỗi ô từng kéo cả lưới lớp + /my-work tải lại); "-" / bỏ vắng / khôi phục đổi lịch → ngay.
         PR-S6F-a: /my-work có trong danh sách — badge quá hạn của GV vẫn tải lại sau khi nhập điểm. */
      /* Đợt 20b (N387, D20B-8): lần lưu không đổi việc nào (`dao` không kèm `doiViec`) → khỏi gọi lại /my-work. */
      const ds = ['/attempts', '/tong-quan', ...duongLopLuu(hangLuoi), '/students', ...(r?.dao && !r.tuDong && !r.doiViec ? [] : ['/my-work']), ...(r?.tuDong?.chamBu ? ['/cham/qua-30-ngay'] : [])];
      if (patch.noShow !== undefined || patch.khoiPhuc || r?.goVang) ds.forEach((p) => invalidate(p)); else invalidateGop(...ds);
      /* K4: gõ "-" và nút "Vắng" (điện thoại) cùng đi qua đây — một thông báo ngắn; LUAT-34: kèm "Hoàn tác" 10 giây (= gỡ "-"). */
      /* G1-06: "-" ở một task Writing là vắng cả buổi (W1 + W2 cùng dời) — toast nói đúng điều đã xảy ra. */
      const caBuoi = skill === 'writing1' || skill === 'writing2';
      if (patch.noShow === true) {
        /* NHAP-DIEM-b: "-" đè lên điểm (máy chủ cất điểm, `daCat`) → Hoàn tác = Khôi phục (điểm về + bỏ vắng), không chỉ gỡ "-". */
        thongBaoVang(toast, `${attemptId}:${skill}`, caBuoi ? `${ENTRY_SKILL_SHORT.writing1} · ${ENTRY_SKILL_SHORT.writing2}` : ENTRY_SKILL_SHORT[skill as EntrySkill], tenHv, r?.vang,
          r?.lapVang ? undefined : () => void save(skill, r?.daCat ? { khoiPhuc: true } : { noShow: false }));   // Đợt 61 ý 47: gửi lặp, không ghi gì → không có gì để hoàn tác
      }
      const sauHoanTac = (s: any) => { setVuaLuu((v) => { const { [skill]: _bo, ...con } = v; return s ? { ...con, [skill]: s } : con; }); window.dispatchEvent(new CustomEvent(SK_HOAN_TAC_DIEM, { detail: `${attemptId}:${skill}` })); onSaved?.(); };
      thongBaoTuDong(toast, `${attemptId}:${skill}`, ENTRY_SKILL_SHORT[skill as EntrySkill], tenHv, r?.tuDong, r?.dao ? { dao: r.dao, sauKhi: sauHoanTac } : null);   // rà chặn cứng ⑤
      /* N539 ⑦: MỌI lần lưu điểm, nhập lần đầu hay đè, một thông báo có Hoàn tác (`dao`: máy chủ trả cả Case, PA, SOS, tin). Một khoá: nhập liền nhiều ô thì thay nhau, không chồng.
         43c (N499 ⑧): lần lưu làm lượt ra SOS thì kèm "Xem việc", con trỏ ở lại ô. */
      const xem = r?.viecSinh?.length ? xemViec(r.viecSinh) : undefined;
      if (r?.dao && !r.tuDong) {
        const chu = { mon: ENTRY_SKILL_SHORT[skill as EntrySkill], ai: tenHv ? ` · ${tenHv}` : '' };
        /* Đợt 63c: xoá trắng cũng một thông báo có Hoàn tác; N541: SOS hết chốt thì nói luôn. */
        const xoa = r.score?.band == null && r.score?.rawScore == null;
        toast.push('ok', xem ? t('Đã lưu {mon}{ai} — {viec}', { ...chu, viec: t('ra SOS') }) : r.sosVeTam ? t('Đã bỏ điểm {mon}{ai} — {viec}', { ...chu, viec: t('SOS về tạm') }) : xoa ? t('Đã bỏ điểm {mon}{ai}', chu) : t('Đã lưu {mon}{ai}', chu), { ...nutHoanTacDiem(toast, 'luu-diem', r.dao, sauHoanTac), phu: xem });
      } else if (xem) toast.push('info', r.viecSinh[0].ten, { key: 'ra-sos', ms: 8000, phu: xem });
      if (r?.score && patch.noShow === undefined) setVuaLuu((v) => ({ ...v, [skill]: r.score }));
      tt.thanhCong(skill);
      onSaved?.(!!(r?.hang && hangLuoi?.thay(r.hang)));   // SAU vô hiệu gộp ở trên (mốc `banTu` của lưới ≥ mốc lần ghi)
      return true;
    } catch (e: any) {
      /* Chấm trùng: "Giữ điểm" — không phải lỗi, không "Lưu lại"; tải lại để ô hiện điểm người kia vừa nhập. */
      if (laGiuDiem(e)) { tt.bo(skill); onSaved?.(); if (opts.nem) throw e; return false; }
      /*
       * Hộp lý do đang mở thì câu lỗi hiện ngay trong hộp — không toast, không bật "Lưu lại" ở ô (người dùng sửa ngay
       * trong hộp; Huỷ là bỏ, không còn gì để thử lại).
       */
      if (opts.nem || laTrungChu(e)) { tt.bo(skill); throw e; }
      /*
       * Máy chủ TỪ CHỐI lệnh "-" (sai luật lịch, quá hạn sửa dấu…): gửi lại y nguyên không bao giờ thành — báo đúng câu
       * của máy chủ, ô giữ nguyên, không có "Lưu lại". Lỗi mạng / 5xx vẫn có "Lưu lại".
       */
      if (patch.noShow !== undefined && laTuChoi(e)) {
        tt.bo(skill);
        toast.push('error', `${skillLabel(skill)}: ${e.message}`);
        return false;
      }
      tt.hongO(skill, patch, e.message);
      toast.push('error', `${skillLabel(skill)}: ${e.message}`);
      return false;
    } finally {
      inflight.current.delete(skill);
      setSaving(null);
    }
  };

  /** Gửi lại đúng lệnh đã hỏng của một ô / của mọi ô lỗi trên dòng. */
  const luuLai = (skill: string) => { const p = tt.hong.current.get(skill); if (p) void save(skill, p); };
  const retry = () => { for (const k of [...tt.hong.current.keys()]) luuLai(k); };

  return {
    save, saving, status: tt.status, lastError: tt.lastError, retry, o: tt.o, loi: tt.loi, luuLai, soLoi: tt.soLoi,
    loiNhap: tt.loiNhap, coGuiLai: tt.coGuiLai,
    vuaLuu, xoaVuaLuu: () => setVuaLuu((v) => (Object.keys(v).length ? {} : v)),
  };
}

/**
 * NÚT "VẮNG" CỦA MÀN ĐIỆN THOẠI (`lon`, C2). Bàn phím số của iPhone (`inputMode="numeric"`/`"decimal"`) không có phím "-",
 * nên trên điện thoại lệnh "-" phải có một nút: bấm nút = gõ "-", đúng cùng một đường lưu — ghi ngay, toast có Hoàn tác
 * (Q11). Nút có chữ (dấu "−" trơ trọi không ai hiểu). `an` = ô này không nhận "-" lúc này (đã có điểm, đã mang dấu…) —
 * nút vẫn giữ chỗ cho các dòng thẳng cột, chỉ ẩn đi. `onMouseDown` chặn để ô số không mất con trỏ (không kích hoạt
 * lưu-khi-rời-ô). Máy tính không dùng nút này.
 */
function NutDau({ title, an, tat, onBam }: { title: string; an: boolean; tat: boolean; onBam: () => void }) {
  return (
    <button type="button" tabIndex={-1}
      className={`btn btn-ghost shrink-0 h-11 w-14 min-w-[44px] justify-center px-0 text-sm text-slate-300 ${an ? 'invisible' : ''}`}
      title={title} aria-label={t('Vắng — {title}', { title })} aria-hidden={an || undefined} disabled={an || tat}
      onMouseDown={(e) => e.preventDefault()} onClick={onBam}>
      {t('Vắng')}
    </button>
  );
}

/** Chỗ trống đúng bằng nút "Vắng" — dòng chỉ đọc / dòng chữ trạng thái của màn điện thoại vẫn thẳng cột với dòng có nút. */
export function ChoNutDau() {
  return <span aria-hidden className="inline-block shrink-0 w-14 h-11" />;
}

/**
 * C9 — CÂU LỖI NHẬP NGAY DƯỚI Ô (không chỉ ở tooltip): xuống dòng, không cắt (OV-11e, CA3-11), chữ đầy đủ nằm trong DOM cho trình đọc màn hình
 * (`role="alert"`, ô trỏ tới bằng `aria-describedby`). Báo QL dòng (`onLoiNhap`) để dòng đếm "n ô chưa lưu".
 */
function DongLoiNhap({ id, cau }: { id: string; cau: string | null }) {
  if (!cau) return null;
  return <span id={id} role="alert" data-phu-odiem="" className="block max-w-[10rem] text-xs leading-4 text-bad [overflow-wrap:anywhere] max-sm:max-w-[14rem] max-sm:text-right">{cau}</span>;
}
/** Đợt 26: chữ vắng mờ dưới ô. */
const DongVang = ({ id, chu }: { id?: string; chu: string | null }) => (chu
  ? <span id={id} className="whitespace-nowrap text-xs leading-4 tabular-nums text-slate-400" data-phu-odiem="">{chu}</span> : null);
/** K5-02: rời trang (link, Back) khi ô còn chữ đang gõ chưa gửi — URL khác là mất chữ. Khai ngoài component (hàm ổn định). */
type Cho = { pathname: string; search: string; state?: unknown };
/* Đợt 71e (K8-L04): Lịch Test tự ghi tuần ĐANG XEM lên địa chỉ (`state.ghimTuan`) thì lưới giữ nguyên, không mất chữ đang gõ → không giữ lại. */
/* Back về mục lịch sử mang `ghimTuan` là đổi trang thật → vẫn hỏi. */
export const cungUrl = (tu: Cho, den: Cho, kieu?: string) => tu.pathname === den.pathname && (tu.search === den.search || (kieu !== 'POP' && !!(den.state as { ghimTuan?: boolean } | null | undefined)?.ghimTuan));
function useBaoLoiNhap(cau: string | null, onLoiNhap?: (cau: string | null) => void) {
  const bao = useRef(onLoiNhap);
  bao.current = onLoiNhap;
  useEffect(() => { bao.current?.(cau); }, [cau]);
  useEffect(() => () => { bao.current?.(null); }, []);
}

/**
 * GÕ "-" LÊN Ô SỐ ĐANG HIỆN "-": giá trị không đổi (đè lên "-" đang chọn) hoặc thành "--" (con trỏ sau "-") — cả hai
 * đều không phải điều người dùng muốn. Ô không bao giờ thành "--"; phím đó gọi `khiGoLai` (lớp thường: dời tiếp khi
 * được; FT: không làm gì — FT không có "dời tiếp").
 *
 * BA LỐI VÀO, MỖI PHÍM ĐI ĐÚNG MỘT LỐI: `phim` (keydown máy tính, bỏ qua Ctrl/Cmd/Alt + "-" là phím thu nhỏ trang —
 * chặn phím thì không còn `beforeinput`/`input`); `beforeinput` gắn qua `gan` (bàn phím ảo Android báo `key:
 * 'Unidentified'` nên keydown không nhận ra — chặn được thì không còn `input`); `doi` (onChange thấy "--": dự phòng khi
 * `beforeinput` không chặn được — lúc đó lối trước đã bỏ qua). `phim`/`doi` trả `true` khi đã xử lý.
 */
function useGoLaiDau(giaTri: string, khiGoLai: () => void, inputRef?: (el: HTMLInputElement | null) => void) {
  const moi = useRef({ giaTri, khiGoLai });
  moi.current = { giaTri, khiGoLai };
  const o = useRef<HTMLInputElement | null>(null);
  const nghe = useRef((ev: Event) => {
    const e = ev as InputEvent;
    if (!e.cancelable || e.data !== '-' || moi.current.giaTri.trim() !== '-') return;
    e.preventDefault();
    moi.current.khiGoLai();
  }).current;
  const gan = (el: HTMLInputElement | null) => {
    if (o.current !== el) {
      o.current?.removeEventListener('beforeinput', nghe);
      el?.addEventListener('beforeinput', nghe);
      o.current = el;
    }
    inputRef?.(el);
  };
  const phim = (e: React.KeyboardEvent<HTMLInputElement>): boolean => {
    if (e.key !== '-' || e.ctrlKey || e.metaKey || e.altKey || giaTri.trim() !== '-') return false;
    e.preventDefault();
    khiGoLai();
    return true;
  };
  const doi = (v: string): boolean => {
    const tt = v.trim();
    if (giaTri.trim() !== '-' || tt.length < 2 || !/^-+$/.test(tt)) return false;
    khiGoLai();
    return true;
  };
  return { gan, phim, doi };
}

/** Lỗi máy chủ TỪ CHỐI (4xx: sai luật, thiếu quyền…) — thử lại y nguyên không bao giờ thành, nên không có "Thử lại". */
export const laTuChoi = (e: any) => typeof e?.status === 'number' && e.status >= 400 && e.status < 500;

/**
 * HẠN CHẤM CỦA CHÍNH MÔN NÀY — không phải hạn của cả đợt.
 *
 * Môn chưa tới tuần thi thì chưa nợ ai cái gì, nên nó hiện tuần thi chứ không hiện một
 * cái hạn trông như đang đếm ngược. Đây là chỗ dễ đọc nhầm nhất của lịch tách tuần.
 */
export function DeadlinePill({ cell, mo }: { cell: Cell; mo?: boolean }) {
  const { homNay } = useNgayNghiepVu();
  if (!cell.required) return <Info pending>{t('Ngoài phạm vi')}</Info>;
  if (cell.progress === 'cancelled') return <Info pending>{cell.huyQuaHan ? t('chưa chấm') : t('Đã huỷ')}</Info>;
  /* MT lịch sử (T34): không hạn, không "Quá hạn" — chỉ là nhập bù. */
  if (cell.progress === 'lich_su') return <Info pending>{t('Nhập bù, không tính hạn')}</Info>;
  /*
   * HAI MỐC KHÔNG THAY NHAU (rule book §17.1): "Hạn nhập điểm 23/09" là hạn cho bài CÓ thực hiện; còn bài GV đã
   * báo "-" thì không nợ điểm mà có mốc chốt Chủ nhật — hai cái tên khác nhau, không dùng chung một chỗ.
   */
  if (cell.noShow) return <Info>{dich(cell.noShow.text)}</Info>;
  /* "Đã nhập" là TRẠNG THÁI CÔNG VIỆC, không phải điểm tốt — nên không tô xanh lá. */
  if (cell.band !== null) return <Status kind="done">{t('Đã nhập')}</Status>;
  if (cell.progress === 'absent') return <Info pending>{t('Đã vắng · chưa dời')}</Info>;
  if (!cell.deadline) return <Info pending>{t('Chưa xếp tuần')}</Info>;
  /*
   * Giữ NGUYÊN NGHĨA, đổi ĐƯỜNG RENDER (PR-E Step 2): bốn nhánh chuỗi tự dựng ở đây ("Hạn
   * riêng môn này" / "Hạn riêng cả đợt" / "Hạn" / "Quá hạn") nay đi qua `<Han>` — nên hạn nhập
   * điểm nói rõ là hạn NHẬP ĐIỂM, quá hạn nói rõ bao nhiêu ngày, và cùng một câu ở mọi màn.
   * Nguồn hạn (riêng môn / riêng cả đợt) chuyển thành ghi chú đứng sau, không mất thông tin.
   */
  if (cell.progress === 'upcoming') {
    return <Han loai="nhap-diem" han={cell.deadline} tienTo={t('Làm bài {tuan}', { tuan: cell.weekStart ? tuanLich(cell.weekStart, homNay) : cell.weekRange ?? cell.periodCode ?? '' }).trim()} mo={mo} />;
  }
  const ghiChu = cell.deadlineSource === 'skill_override' ? t('riêng môn này')
    : cell.deadlineSource === 'attempt_override' ? t('riêng cả đợt')
    : undefined;
  return <Han loai="nhap-diem" han={cell.deadline} ghiChu={ghiChu} mo={mo} />;
}


/**
 * Tỉ lệ để HIỆN, viết kiểu Việt: dấu phẩy thập phân ("82,5%"). Làm tròn chỉ để hiện — xét đạt/chưa đạt đã làm ở máy
 * chủ trên số chính xác.
 */
const phanTram = (r: number | null | undefined) =>
  (r === null || r === undefined ? null : chuPhanTram(r * 100));

/** "Đạt · 82,5%" / "Chưa đạt · 67,5%" — chữ kết quả đứng trước (bấm thử C10). Chưa có kết quả thì null. */
export function datPhanTram(ketQua: 'pass' | 'fail' | 'missing' | 'chi-diem' | undefined, tiLe: number | null | undefined): string | null {
  const chu = ketQua === 'pass' ? t('Đạt') : ketQua === 'fail' ? t('Chưa đạt') : null;
  const pt = phanTram(tiLe);
  return chu && pt ? `${chu} · ${pt}` : null;
}

/**
 * DÒNG PHỤ DUY NHẤT dưới hai số của ô đã có điểm trên LƯỚI (G-3). Ô chưa có điểm không bao giờ có dòng này, nên không
 * tranh chỗ với "Quá hạn dd/mm" (chỉ hiện khi CHƯA có điểm). `leading-none` để ô hai dòng vẫn vừa hàng cao 56px — mọi
 * dòng của lưới cao bằng nhau (G-2). Màn điện thoại (`lon`) không vẽ dòng này dưới ô: câu đó nằm ở dòng phụ dưới tên em.
 */
function DongDatPhanTram({ ketQua, tiLe, muc, chiChu = false }: { ketQua?: 'pass' | 'fail' | 'missing' | 'chi-diem'; tiLe?: number | null; muc?: MucSo | null; chiChu?: boolean }) {
  /* `chiChu`: chỉ "Đạt"/"Chưa đạt" (lưới Pre FOU: % đã ở cột Kết quả — không hiện hai lần). */
  const chu = chiChu ? datPhanTram(ketQua, tiLe)?.split(' · ')[0] ?? null : datPhanTram(ketQua, tiLe);
  if (!chu) return null;
  return (
    <span className={`block text-xs leading-none mt-0.5 whitespace-nowrap tabular-nums ${lopMuc(muc) || 'text-slate-400'}`}>
      {chu}
    </span>
  );
}
const SO_NGUYEN = /^\d+$/;

/**
 * Ô vừa lưu (Đợt 40a-2, 78e): "✓ Hoàn tác" đứng SAU ô tổng, không che; lần lưu có hệ quả ngoài ô thì chỉ "✓ Đã lưu". Dùng cho cặp ô và cho ô "Vắng" của lưới.
 * Bấm Hoàn tác khi ô KHÁC còn chữ đang gõ: con trỏ rời ô kia trước (rời ô = lưu), rồi mới hoàn tác.
 */
export function DauDaLuu({ vuaLuu }: { vuaLuu: { lui?: () => void; vang?: true } }) {
  return (
    <span className="o-canh o-da-luu" role="status">
      <b className={vuaLuu.vang ? 'text-soon' : LOP_DA_LUU}>✓ <span className={vuaLuu.lui ? 'sr-only' : undefined}>{vuaLuu.vang ? t('Vắng') : t('Đã lưu')}</span></b>
      {vuaLuu.lui && <button type="button" className="link-nho" onMouseDown={(e) => e.preventDefault()} onClick={(e) => {
        const o = e.currentTarget.closest('.o-cap')?.querySelector('input');
        if (o) o.focus(); else (document.activeElement as HTMLElement | null)?.blur();
        vuaLuu.lui!();
      }}>{t('Hoàn tác')}</button>}
    </span>
  );
}

/** Đợt 81a: đang xem tuần vắng mà điểm đã nhập ở tuần khác — "Đã có 18/20 ở W3 SEP". */
export const chuDaCoO = (c: { diem: number | null; tong: number | null; tuanHienTai: string | null }) =>
  t('Đã có {diem} ở {tuan}', { diem: `${c.diem}/${c.tong ?? '?'}`, tuan: c.tuanHienTai ?? t('tuần mới') });

/**
 * MỘT Ô CỦA LƯỚI LỚP THƯỜNG: số câu đúng / tổng số câu.
 *
 * Gõ "-" ở ô trái là một LỆNH, không phải một số: em không làm bài → môn này dời sang tuần sau (C08). Xoá dấu "-"
 * đang có là gỡ dấu và trả lịch về tuần cũ. Ô đã có điểm thì không nhận dấu "-" — muốn sửa thì bấm vào ô.
 * Ô đang mang dấu mà tuần thi mới ĐÃ TỚI: gõ lại "-" là em lại không làm bài — môn dời tiếp (Q4). Tuần mới chưa tới
 * thì gõ lại không làm gì. Ô CHƯA TỚI TUẦN THI không nhận "-" lần đầu (phán quyết controller, máy chủ cũng chặn).
 * Máy chủ từ chối lệnh "-" (ví dụ Q5: vượt qua đợt kế tiếp) → câu của máy chủ hiện ở toast, ô về giá trị đã lưu.
 *
 * KHÔNG BAO GIỜ GỬI một ô chưa có điểm mà ô số câu đúng vẫn trống: con trỏ đi qua ô vừa được ↓ điền tổng không được
 * thành một dòng chỉ có tổng (và người nhập) cho bài chưa chấm. Tổng vừa điền vẫn hiện trong ô, lưu cùng số câu đúng.
 *
 * Lưu khi rời CẢ CẶP ô (hoặc Enter), không lưu khi chỉ nhảy từ ô trái sang ô tổng — nếu không, gõ xong số câu đúng rồi
 * Tab sang ô tổng là máy chủ đã báo "thiếu tổng". Ô tổng viền vàng khi khác tổng đầu cột (em làm đề khác — Q7).
 *
 * Ô TỔNG (Đợt 78e, N597; máy tính): chữ mờ "/ 40" trong chỗ giữ sẵn, ngoài thứ tự Tab. Vào bằng chuột, hoặc gõ "/" ở ô số câu đúng ("30/38"). Xoá trống = về
 * tổng của lớp (`tongCot`); lớp chưa có tổng thì ô có khung, Tab tới được và vẫn báo thiếu. Sửa tổng nhỏ hơn số câu đúng thì lỗi nằm ở ô tổng. Còn sai thì Enter
 * và Tab cùng đứng lại.
 *
 * Các trường thêm của `cell` (không bắt buộc): `dau` (ô đang mang dấu "-", mặc định suy từ `tuanDoiTu`), `chuaToiTuan`
 * (chưa tới tuần thi — ô chỉ đọc hiện tuần thi thay cho "—"), `tiLe`/`ketQua` (để tô và ghi tooltip đạt/chưa đạt).
 *
 * `lon` = cỡ điện thoại (hai ô cao 44px). `tongLaySan` = ô tổng CÒN TRỐNG hiện sẵn `tongCot` (chưa phải bản nháp: không
 * gõ gì thì không gửi gì; gõ số câu đúng thì lưu kèm tổng đó) — màn điện thoại không có ô tổng đầu cột + nút ↓.
 */
export function ODiemThuong({
  cell, tongCot, canEdit, onSave, onDau, inputRef, onKeyDown, tenMon = t('Môn'), tenHv,
  lon = false, tongLaySan = false, chiChuKetQua = false, onLoiNhap, vuaLuu = null, ghiChu = '', tro,
}: {
  cell: {
    diem: number | null; tong: number | null; tuanDoiTu: string | null; tuanHienTai: string | null;
    /** Đợt 26: ô HIỆN "-" ở tuần đang xem (`oVang`). Ô ở tuần mới trống dù `tuanDoiTu` có tuần cũ. */
    dau: boolean; chuaToiTuan?: boolean;
    /** Đợt 26: chữ mờ dưới ô — "→ W3 SEP" ở tuần có "-", "vắng W2 SEP" ở tuần mới · ghi vắng bây giờ thì ra sao (nút nổi). */
    vang?: string | null; vangRa?: VangRa; tiLe?: number | null; ketQua?: 'pass' | 'fail' | 'missing' | 'chi-diem'; /** N590: màu theo ngưỡng của lớp. */ muc?: MucSo | null;
    /** OV-11a (Q1): ô "-" ở tuần thi đã qua ≥ 2 tuần — Không dự thi (không dời). */
    khongDuThi?: boolean;
    /** NHAP-DIEM-b: lượt đã huỷ — ô chỉ đọc ghi đúng lý do. */
    luotHuy?: boolean;
    /** PR-BV: người xem gỡ được dấu "-" lúc này · `oTuanCu` = đang xem đúng tuần có dấu (tuần mới có thể đã có điểm). */
    goDau?: boolean; oTuanCu?: boolean;
  };
  tongCot: number | null;
  canEdit: boolean;
  /** `diemLucMo` (chấm trùng, PTA 30/11): [điểm, tổng] của ô trước lần sửa này — máy chủ hỏi khi người khác vừa nhập khác. */
  onSave: (patch: { score: number | null; total: number | null; lyDo?: string; diemLucMo?: (number | null)[] }, opts?: SaveOpts) => Promise<boolean>;
  /** `hoanTac`: lệnh gỡ "-" ĐI QUA Ô (để ô bỏ "-" ngay khi lưới chưa tải lại) — nơi gọi dùng cho nút Hoàn tác của toast (#1418). */
  onDau: (bat: boolean, hoanTac?: () => void, /** Đợt 71e: [điểm, tổng] ô đang hiện. */ lucMo?: (number | null)[]) => Promise<boolean>;
  inputRef?: (el: HTMLInputElement | null) => void;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  tenMon?: string;
  tenHv?: string;
  lon?: boolean;
  tongLaySan?: boolean;
  /** Dưới ô chỉ "Đạt"/"Chưa đạt", không % (Pre FOU: % ở cột Kết quả). */
  chiChuKetQua?: boolean;
  /** C9: báo câu lỗi nhập (hoặc `null`) lên dòng — dòng đếm vào "n ô chưa lưu". */
  onLoiNhap?: (cau: string | null) => void;
  /** Đợt 78e: điều nơi gọi biết thêm về ô (quá hạn chấm, tuần đã thi) — đứng đầu chữ rê chuột, không còn dòng chữ dưới ô. */
  ghiChu?: string;
  /** Đợt 81a: lưới giữ con trỏ — `giu` khi ô gửi lệnh mà con trỏ đang ở trong ô, `tra` khi ô mở lại (`DongThuong`). */
  tro?: { giu: () => void; tra: () => void };
  /** Đợt 40a-2: ô vừa lưu (lưới giữ, một ô mỗi lúc) → `DauDaLuu`. Không `lui` = lần lưu có hệ quả ngoài ô, không hoàn tác một bấm. */
  vuaLuu?: { lui?: () => void; /** Vừa ghi vắng. */ vang?: true } | null;
}) {
  const toast = useToast();
  const { homNay } = useNgayNghiepVu();
  const idLoi = useId(), idVang = useId();
  /* Rà 11/11 G1-03: "-" vừa ghi / gỡ thành công — ô theo ngay, không chờ lưới tải lại (xoá "-" nhanh sau khi ghi trước đây không gửi gì). */
  const [dauTam, setDauTam] = useState<boolean | null>(null);
  useEffect(() => { setDauTam(null); }, [cell.dau, cell.tuanDoiTu]);
  const dau = dauTam ?? cell.dau;
  const daDoi = cell.tuanDoiTu !== null && !cell.khongDuThi;
  /* Đợt 71e: điểm của ô ở phím ĐẦU TIÊN — hàng tải lại giữa lúc đang gõ thì vẫn so với bản người gõ đã thấy. */
  const lucGo = useRef<(number | null)[] | null>(null);
  const diemLucGo = () => (dirty && lucGo.current) || [cell.diem, cell.tong];
  const batDauGo = () => { if (!dirty) lucGo.current = [cell.diem, cell.tong]; setDirty(true); };
  const doiDau = async (bat: boolean): Promise<boolean> => {
    const ok = await onDau(bat, bat ? () => void doiDau(false) : undefined, diemLucGo());
    if (ok) setDauTam(bat);
    return ok;
  };
  const coDiem = cell.diem !== null;
  const diemDaLuu = () => (coDiem ? String(cell.diem) : dau ? '-' : '');
  const tongDaLuu = () => (cell.tong !== null ? String(cell.tong)
    : tongLaySan && !coDiem && tongCot !== null ? String(tongCot) : '');
  const [diem, setDiem] = useState(diemDaLuu());
  const [tong, setTong] = useState(tongDaLuu());
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [canhBao, setCanhBao] = useState<{ o: 'diem' | 'tong'; cau: string } | null>(null);
  const cap = useRef<HTMLSpanElement>(null);
  const dangGui = useRef(false);
  /* Ô trái vừa được GÕ thật — ↓ điền tổng hay con trỏ đi qua không bao giờ tính là gõ lại "-". */
  const goDiem = useRef(false);
  /* NHAP-DIEM-b: chỉ cú bấm VÀO ô (lần focus đầu) giữ chọn cả số; bấm tiếp đặt con trỏ như thường. */
  const vuaVao = useRef(false);
  const tongRef = useRef<HTMLInputElement>(null);
  /* PR-BV (L2): ô "-" của tuần cũ khi tuần mới đã có điểm — xoá là bỏ vắng; gõ số thì giữ chữ và báo điểm đang ở tuần nào (Đợt 81a). */
  const [goCu, setGoCu] = useState('-');
  /* Đợt 40a-2: con trỏ đang ở ô nào của cặp — ô số câu đúng thì chỗ ô tổng là nút Vắng, ô tổng thì trả chỗ để gõ đề khác. */
  const [vao, setVao] = useState<'diem' | 'tong' | null>(null);
  useBaoLoiNhap(canhBao?.cau ?? null, onLoiNhap);
  /* K5-02: ô còn chữ đang gõ (chưa rời ô, hoặc lỗi chưa sửa) → rời trang hỏi một lần. Đang gửi thì không giữ (lưu xong là xong);
     tổng ↓ điền sẵn của ô chưa có điểm không tính là chữ đang gõ. */
  useChanRoiNhap(dirty && !busy && (diem.trim() !== diemDaLuu() || (coDiem && tong.trim() !== tongDaLuu()) || !!canhBao),
    t('Còn điểm đang gõ — rời đi sẽ mất.'), cungUrl);

  useEffect(() => {
    if (!dirty) { setDiem(diemDaLuu()); setTong(tongDaLuu()); }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- hai hàm chỉ đọc ba trường đã có trong danh sách
  }, [cell.diem, cell.tong, dau, dirty, tongLaySan ? tongCot : null]);

  const soTong = SO_NGUYEN.test(tong.trim()) ? Number(tong.trim()) : null;
  const o = oLuoiThuong({ diem: cell.diem, tong: coDiem ? cell.tong : soTong, tongCot });
  const pt = phanTram(cell.tiLe);
  const ketQuaChu = cell.ketQua === 'pass' ? t('Đạt') : cell.ketQua === 'fail' ? t('Chưa đạt') : null;
  const lamBu = daDoi && coDiem && cell.tuanHienTai
    ? t('Làm bù ở {tuanHienTai}{x}.', { tuanHienTai: cell.tuanHienTai, x: cell.tuanDoiTu ? t(' (dời từ {tuanDoiTu})', { tuanDoiTu: cell.tuanDoiTu }) : '' }) : '';

  /* `laDau` = lệnh "-" (ghi/gỡ dấu): không thành thì ô về giá trị đã lưu — không để một "-" nằm đó như đã ghi. */
  const gui = async (lam: () => Promise<boolean>, laDau = false) => {
    dangGui.current = true;
    if (cap.current?.contains(document.activeElement)) tro?.giu();
    setBusy(true);
    setVao(null);   // ô tắt lúc gửi: trình duyệt bỏ con trỏ mà không báo blur
    const ok = await lam();
    dangGui.current = false;
    setBusy(false);
    if (ok || laDau) { setDirty(false); goDiem.current = false; }   // lỗi điểm thì giữ bản nháp để sửa và thử lại
  };

  useEffect(() => { if (!busy) tro?.tra(); }, [busy]);   // eslint-disable-line react-hooks/exhaustive-deps

  /** Tổng sẽ gửi: ô tổng xoá trống = tổng của lớp (Đợt 78e). */
  const tongGui = () => tong.trim() || (!lon && tongCot !== null ? String(tongCot) : '');
  /** Lỗi nhập của cặp ô chưa có điểm (ngoài lệnh "-") — một luật cho `commit` và cho phím Enter, Tab (A5). `oTong` = đang rời ô tổng: tổng nhỏ hơn số câu đúng là lỗi của ô tổng. */
  const loiNhap = (d: string, tt: string, oTong: boolean): { o: 'diem' | 'tong'; cau: string } | null => {
    const tongDung = SO_NGUYEN.test(tt) && Number(tt) > 0, dung = SO_NGUYEN.test(d) ? Number(d) : 0;
    if (!lon && tt !== '' && (!tongDung || (oTong && dung > Number(tt)))) return { o: 'tong', cau: t('Ít nhất {n}', { n: Math.max(1, dung) }) };
    if (d !== '' && !SO_NGUYEN.test(d)) return { o: 'diem', cau: tongDung ? t('Từ 0 đến {n}', { n: tt }) : t('Số câu đúng là số nguyên, hoặc "-" nếu HV không làm bài.') };
    if (tt !== '' && !tongDung) return { o: 'tong', cau: t('Tổng số câu là số nguyên lớn hơn 0.') };
    if (d !== '' && tt === '') return { o: 'tong', cau: t('Nhập cả tổng số câu.') };
    if (d !== '' && Number(d) > Number(tt)) return { o: 'diem', cau: t('Từ 0 đến {n}', { n: tt }) };
    return null;
  };

  const commit = async (oTong = false) => {
    if (!dirty || dangGui.current) return;
    const d = diem.trim();
    const tt = tongGui();
    /* Đã mang dấu: chỉ dời tiếp khi tuần mới đã tới VÀ người dùng thật sự gõ lại "-" (Q4). NHAP-DIEM-b: "-" lần đầu trước tuần thi = báo trước
       (máy chủ ghi đúng tuần thi, dời tuần sau nó) — không còn chặn. */
    const lenh = lenhDau({ chu: d, hienDau: dau, daDoi, chuaToiTuan: !!cell.chuaToiTuan, goLai: goDiem.current });
    if (lenh === 'thoi') { setDirty(false); goDiem.current = false; return; }
    if (lenh) { setCanhBao(null); return gui(() => doiDau(lenh === 'ghi'), true); }
    const loi = loiNhap(d, tt, oTong);
    if (loi) { setCanhBao(loi); return; }
    /*
     * Ô CHƯA CÓ ĐIỂM mà số câu đúng vẫn trống: không gửi gì. Lưới máy tính GIỮ bản nháp khi tổng vừa gõ khác tổng của lớp
     * (lưu cùng số câu đúng khi gõ); điện thoại thì ô tổng trống tự hiện lại tổng của cột nên bỏ bản nháp luôn.
     */
    if (d === '' && cell.diem === null) {
      setCanhBao(null);
      if (tongLaySan && cell.tong === null && (lon || tt === tongDaLuu())) setDirty(false);
      return;
    }
    const score = d === '' ? null : Number(d);
    const total = tt === '' ? null : Number(tt);
    setCanhBao(null);
    if (score === cell.diem && total === cell.tong) { setDirty(false); return; }
    return gui(() => onSave({ score, total, diemLucMo: diemLucGo() }, score === null && cell.diem !== null ? { xoaDiem: true } : undefined));
  };
  const huy = () => { setDiem(diemDaLuu()); setTong(tongDaLuu()); setDirty(false); setCanhBao(null); goDiem.current = false; };

  /*
   * LỆNH "-" KHÔNG QUA CHỮ TRONG Ô — một đường cho nút − của điện thoại và cho "gõ '-' lên ô đang hiện '-'". Ghi ngay
   * (có toast báo). NHAP-DIEM-b: ô có điểm cũng nhận (máy chủ cất điểm), chưa tới tuần thi = báo trước; chỉ không nhận khi đang gửi.
   */
  const ghiDau = () => {
    if (dangGui.current) return;
    setCanhBao(null);
    void gui(() => doiDau(true), true);
  };
  /*
   * GÕ "-" LÊN Ô ĐANG HIỆN "-": giá trị không đổi (đè lên "-" đang chọn) hoặc thành "--" (con trỏ sau "-") — cả hai
   * đều không phải điều người dùng muốn. Ô mang dấu → đó là lệnh gõ lại "-" (dời tiếp khi tuần mới đã tới); "-" đang gõ
   * dở của ô chưa có dấu → chỉ chặn "--", "-" đó lưu khi rời ô như thường. Ba lối vào: xem `useGoLaiDau`.
   */
  const goLaiDau = () => { if (dau) ghiDau(); };
  /* Nút "Vắng" (điện thoại, C2): đúng lệnh của gõ "-" — thông báo ngắn do `onDau` lo (K4, không Hoàn tác). */
  const bamVang = () => {
    if (dangGui.current) return;
    setCanhBao(null);
    void gui(() => doiDau(true), true);
  };
  const goLai = useGoLaiDau(diem, goLaiDau, inputRef);

  const phim = (e: React.KeyboardEvent<HTMLInputElement>) => {
    /* Ô tổng bị khoá khi ô trái đang là "-", nên phím này chỉ có thể tới từ ô trái. */
    if (goLai.phim(e)) return;
    const d = diem.trim(), oTong = !!tongRef.current && e.currentTarget === tongRef.current;
    /* Đợt 78e: "30/38" — "/" sang ô tổng (ô đang giữ "-" thì không có tổng). Chặn phím nên số đang chọn cả ô không bị xoá. */
    if (!lon && e.key === '/' && !oTong) { e.preventDefault(); if (d !== '-') tongRef.current?.focus(); return; }
    /* Tab còn đi trong cặp ô (lùi về ô điểm; sang ô tổng khi lớp chưa có tổng) thì chưa kiểm. */
    const tabRoiO = e.key === 'Tab' && !lon && !(oTong && e.shiftKey) && !(!oTong && !e.shiftKey && tongCot === null);
    if (e.key === 'Enter' || tabRoiO) {
      if (e.key === 'Enter') void commit(oTong);   // Tab: rời ô là lưu (`onBlur` của cặp ô)
      /*
       * A5 (Z2c-c): cặp ô còn lỗi (thiếu tổng, sai số…) thì Enter và Tab KHÔNG đi — câu cảnh báo nằm ở ô vừa rời thì không
       * ai thấy, dễ bỏ sót cả em đó. Thiếu hoặc sai tổng thì đưa con trỏ sang ô tổng.
       */
      const loi = dirty && d !== '-' && !(d === '' && dau) ? loiNhap(d, tongGui(), oTong) : null;
      if (loi) {
        e.preventDefault();
        setCanhBao(loi);
        if (loi.o === 'tong') tongRef.current?.focus(); else cap.current?.querySelector('input')?.focus();
        return;
      }
    }
    /* Esc HUỶ ô đang sửa: trả về giá trị đã lưu, không gửi gì lên máy chủ. */
    if (e.key === 'Escape' && dirty) { e.preventDefault(); huy(); }
    onKeyDown?.(e);
  };

  const oSo = lon ? 'field w-[52px] h-11 px-1 text-center tabular-nums text-base' : 'field tabular-nums';   // máy tính: cỡ ô ở `.o-hai-so` (index.css)
  const nutDauTitle = daDoi ? t('HV lại không làm bài — môn này dời tiếp sang tuần sau')
    : t('HV không làm bài — môn này dời sang tuần sau');

  /* Đợt 26: chữ mờ dưới ô, chỉ còn ở điện thoại (Đợt 78e: máy tính ở chữ rê chuột). Vừa ghi / gỡ mà lưới chưa tải lại thì chữ cũ hết đúng → ẩn. "→ W3 SEP" đã có ở dòng dưới tên. */
  const duoi = lon && cell.vang && dau === cell.dau && !dau ? cell.vang : null;

  /*
   * ---- PR-BV (L2, rủi ro 1): xem TUẦN CÓ "-" mà tuần mới đã có điểm — ô hiện "-" kèm tuần mới. Xoá "-" (tẩy ô + Enter / rời ô) = hết
   * vắng: lần vắng −1, lịch và điểm ở tuần mới giữ nguyên. Gõ số: ô báo điểm đang ở tuần nào, Enter / Tab đứng lại, Esc về "-" (Đợt 81a).
   */
  if (cell.oTuanCu && dau && coDiem) {
    const daCo = chuDaCoO(cell), tieuDe = `${daCo}. ${t('Xoá "-" để bỏ vắng.')}`;
    if (!cell.goDau) {
      return <span className={lon ? 'tabular-nums text-slate-400' : 'o-chu'} title={daCo}>{lon ? '-' : t('Vắng')}</span>;
    }
    const chuCu = goCu.trim(), sai = chuCu !== '' && chuCu !== '-';
    /* Máy chủ từ chối (quá khung, mạng…) → ô về "-": không để một ô trống trông như đã gỡ. */
    const goNgay = () => {
      if (sai) { setCanhBao({ o: 'diem', cau: daCo }); return; }
      if (chuCu === '-' || dangGui.current) return;
      void gui(async () => { const ok = await doiDau(false); if (!ok) setGoCu('-'); return ok; }, true);
    };
    return (
      <span className="o-cap relative inline-flex flex-col items-center" data-loi={canhBao?.o}>
      <span ref={cap} className={lon ? 'inline-flex flex-col items-end gap-0.5' : 'o-hai-so'}>
        <input ref={inputRef} className={`${oSo} o-dung ${canhBao ? 'border-rose-400/70' : ''}`} inputMode="numeric" value={goCu} disabled={busy} title={tieuDe}
          aria-invalid={canhBao ? true : undefined} aria-describedby={canhBao ? idLoi : undefined}
          aria-label={t('{tenMon} — dấu "-" tuần này. Xoá để bỏ vắng', { tenMon })}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => { const v = e.target.value.replace(/^\s*-+(?=.)/, ''); setGoCu(v); setCanhBao(/\d/.test(v) ? { o: 'diem', cau: daCo } : null); }}
          onBlur={goNgay}
          onKeyDown={(e) => {
            if (e.key === 'Enter') goNgay();
            if (sai && (e.key === 'Enter' || (e.key === 'Tab' && !lon))) { e.preventDefault(); setCanhBao({ o: 'diem', cau: daCo }); return; }
            if (e.key === 'Escape' && goCu !== '-') { e.preventDefault(); setGoCu('-'); setCanhBao(null); }
            onKeyDown?.(e);
          }} />
      </span>
      <DongLoiNhap id={idLoi} cau={canhBao?.cau ?? null} />
      </span>
    );
  }

  /* ---- Chỉ đọc: môn không được phân công. */
  if (!canEdit) {
    const khongDay = [ghiChu, cell.luotHuy ? `${t('Lượt đã huỷ')}.` : t('Bạn không được phân công kỹ năng này.')].filter(Boolean).join(' · ');
    if (coDiem) {
      return (
        <span className="inline-flex flex-col items-center justify-center tabular-nums text-slate-400"
          title={[khongDay, pt && ketQuaChu ? `${ketQuaChu} · ${pt}.` : '', lamBu].filter(Boolean).join(' ')}>
          {lon ? (
            <>
              <span className="inline-flex items-center gap-1">
                <span className={lopMuc(cell.muc)}>{o.hien || `${cell.diem}/?`}</span>
                <ChoNutDau />
              </span>
              <DongDatPhanTram ketQua={cell.ketQua} tiLe={cell.tiLe} muc={cell.muc} chiChu={chiChuKetQua} />
            </>
          ) : (
            <ODiem kieu="ti-le" so={String(cell.diem)} tong={cell.tong ?? undefined} tongCot={tongCot ?? undefined} nhan={tenMon}
              kq={cell.ketQua === 'pass' ? 'dat' : cell.ketQua === 'fail' ? 'duoi' : null} muc={cell.muc} />
          )}
        </span>
      );
    }
    /* OV-15b (4 dáng ô): ô của người khác chưa có điểm = trống (chữ chỉ cho trình đọc màn hình). */
    const chu = cell.khongDuThi ? t('Đã huỷ') : dau ? '-' : cell.chuaToiTuan && cell.tuanHienTai ? cell.tuanHienTai : <><span className="sr-only">{t('Chưa có')}</span><span className="text-transparent" aria-hidden>0</span></>;
    const title = cell.khongDuThi ? t('{khongDay} Đã huỷ · không thi · {x}', { khongDay, x: cell.tuanHienTai ?? '' }).trim()
      : dau && cell.tuanHienTai ? t('{khongDay} Đã dời sang {tuanHienTai}.', { khongDay, tuanHienTai: cell.tuanHienTai })
      : cell.chuaToiTuan && cell.tuanHienTai ? t('{khongDay} Làm bài {tuan}.', { khongDay, tuan: cell.tuanHienTai }) : khongDay;
    if (!lon && dau) return <span className="o-chu" title={title}>{cell.khongDuThi ? t('Đã huỷ') : t('Vắng')}</span>;   // một chữ với ô sửa được
    const chuDoc = <span className="inline-flex flex-col items-center text-xs text-slate-500 tabular-nums" title={title}><span>{chu}</span><DongVang chu={duoi} /></span>;
    /* Điện thoại: giữ chỗ nút "−" để chữ thẳng cột với ô nhập của các dòng khác. */
    return lon ? <span className="inline-flex items-center gap-1">{chuDoc}<ChoNutDau /></span> : chuDoc;
  }

  /* ---- Hai ô nhập. Ô trái nhận số câu đúng hoặc "-". NHAP-DIEM-b (chủ SP 14/11, thay RB-5 "hộp lý do"): ô ĐÃ CÓ điểm sửa ngay tại ô — đổi số +
   * Enter lưu, xoá trống = xoá điểm, gõ "-" = vắng (máy chủ cất điểm; Hoàn tác / Khôi phục trả lại). */
  const dangDau = diem.trim() === '-';
  const loiGoi = coDiem ? [pt && ketQuaChu ? `${ketQuaChu} · ${pt}.` : '', t('Đã có điểm — bấm để sửa.'), lamBu].filter(Boolean).join(' ')
    : cell.khongDuThi ? t('Đã huỷ · không thi · {x}. Xoá "-" để khôi phục; gõ số khi HV đã làm bài.', { x: cell.tuanHienTai ?? '' })
    : dau && !cell.chuaToiTuan
      ? t('Đã dời sang {x} (từ {x2}). Gõ số khi HV đã làm bài; HV lại không làm bài thì gõ lại "-" để dời tiếp.', { x: cell.tuanHienTai ?? t('tuần này'), x2: cell.tuanDoiTu ?? t('tuần cũ') })
    : !dau && daDoi ? (cell.chuaToiTuan
      ? t('Vắng {x}, làm bài {tuan}. Gõ số câu đúng khi HV đã làm bài.', { x: cell.tuanDoiTu ?? '', tuan: cell.tuanHienTai ?? t('tuần này') })
      : t('Vắng {x}, làm bài {tuan}. Gõ số câu đúng, hoặc "-" nếu HV lại không làm bài.', { x: cell.tuanDoiTu ?? '', tuan: cell.tuanHienTai ?? t('tuần này') }))
    : dau ? t('Đã dời sang {x}. Xoá dấu "-" để trả lịch về {x2}; gõ số khi HV đã làm bài.', { x: cell.tuanHienTai ?? t('tuần sau'), x2: cell.tuanDoiTu ?? t('tuần cũ') })
    : t('Số câu đúng. Gõ "-" nếu HV không làm bài: môn này dời sang tuần sau.');
  const titleDiem = canhBao?.o === 'diem' ? canhBao.cau : [ghiChu, loiGoi].filter(Boolean).join(' · ');
  const titleTong = canhBao?.o === 'tong' ? canhBao.cau : o.vienVang ? t('Cả lớp {n} câu', { n: tongCot! }) : t('Tổng số câu của đề HV làm.');
  /* Đợt 40a-2 (N495 ⑬): nút Vắng nằm đúng chỗ "/ tổng" nên hàng không nhảy; "✓ Hoàn tác" đứng sau tổng (Đợt 78e). */
  const canh = lon || vao === 'tong' ? null : nutTaiO({ dungO: vao === 'diem', coDiem, coVang: dau, vuaLuu: !!vuaLuu && !dirty && !busy,
    ghiVangDuoc: !!cell.vangRa && !busy && diem.trim() === '' && !cell.chuaToiTuan });
  const huyLuon = !!cell.vangRa && cell.vangRa.kq !== 'doi';   // ghi vắng lần này là huỷ bài, không dời nữa
  return (
    <span className="o-cap relative inline-flex flex-col items-center" data-loi={canhBao?.o}>
    <span ref={cap} className={lon ? 'inline-flex items-center justify-center gap-1' : 'o-hai-so'}
      onBlur={(e) => { if (!cap.current?.contains(e.relatedTarget as Node)) void commit(!!tongRef.current && e.target === tongRef.current); }}>
      <input ref={goLai.gan}
        className={`${oSo} ${lon ? '' : 'o-dung'} ${canhBao?.o === 'diem' ? 'border-rose-400/70' : ''} ${dangDau ? 'text-slate-400' : ''} ${coDiem && !dirty ? `font-bold ${lopMuc(cell.muc)}` : ''}`}
        aria-invalid={canhBao?.o === 'diem' ? true : undefined} aria-describedby={[canhBao?.o === 'diem' ? idLoi : null, duoi ? idVang : null].filter(Boolean).join(' ') || undefined}
        inputMode="numeric" value={diem} disabled={busy} title={titleDiem} placeholder={!lon && !dau && daDoi && !coDiem ? t('vắng') : undefined}
        /* NHAP-DIEM-b: ô đã có điểm — vào ô là chọn cả số, gõ là thay (như hộp sửa cũ); bấm chuột không bỏ chọn. Ô đang "-" cũng vậy (không thành "-30"). */
        onFocus={(e) => { setVao('diem'); if (coDiem || dau) { e.currentTarget.select(); vuaVao.current = true; } }}
        onBlur={() => setVao(null)}
        onMouseUp={(e) => { if (vuaVao.current) { vuaVao.current = false; e.preventDefault(); } }}
        aria-label={t('{tenMon} — số câu đúng. Gõ "-" nếu HV không làm bài', { tenMon })}
        onChange={(e) => {
          const v = e.target.value.trim();
          /* Dự phòng: "--" lọt vào ô (bàn phím ảo không cho chặn trước) → giữ "-", đi đúng đường gõ lại "-". */
          if (goLai.doi(v)) return;
          /* Dán "25/38" (hay bàn phím không báo phím "/"): tách đôi, "/" không bao giờ nằm trong ô điểm. */
          const gach = lon ? -1 : v.indexOf('/');
          setDiem(gach < 0 ? e.target.value : v.slice(0, gach).trim()); batDauGo(); goDiem.current = true;
          if (gach >= 0) { if (v.slice(gach + 1).trim()) setTong(v.slice(gach + 1).trim()); tongRef.current?.focus(); }
          if (canhBao?.o === 'diem') setCanhBao(null);
        }} onKeyDown={phim} />
      <span className="text-slate-500">/</span>
      <input ref={tongRef} tabIndex={lon || tongCot === null ? undefined : -1}
        className={lon ? `${oSo} ${canhBao?.o === 'tong' ? 'border-rose-400/70' : o.vienVang ? 'border-amber-400/80' : ''}` : `${oSo} o-tong ${o.vienVang ? 'o-khac' : ''}`}
        inputMode="numeric" value={dangDau ? '' : tong} disabled={busy || dangDau} placeholder={dangDau ? '' : t('tổng')}
        title={dangDau ? t('Ô mang dấu "-" chưa cần tổng.') : titleTong}
        aria-invalid={canhBao?.o === 'tong' ? true : undefined} aria-describedby={canhBao?.o === 'tong' ? idLoi : undefined}
        aria-label={t('{tenMon} — tổng số câu', { tenMon })}
        onFocus={(e) => { setVao('tong'); if (!lon) { e.currentTarget.select(); vuaVao.current = true; } }}
        onMouseUp={(e) => { if (vuaVao.current) { vuaVao.current = false; e.preventDefault(); } }}
        onBlur={() => { setVao(null); if (!tong.trim()) setTong(tongGui()); }}
        onChange={(e) => { setTong(e.target.value); batDauGo(); if (canhBao?.o === 'tong') setCanhBao(null); }} onKeyDown={phim} />
      {lon && <NutDau title={nutDauTitle} an={!!cell.khongDuThi || (daDoi && !!cell.chuaToiTuan)} tat={busy} onBam={bamVang} />}
    </span>
    {/* Bấm chuột giữ con trỏ ở ô (`onMouseDown` chặn mặc định) nên không kích lưu-khi-rời-ô. Nút Vắng ngoài thứ tự Tab: bàn phím gõ "-", Tab đi thẳng ô điểm kế. */}
    {canh === 'vang' && <button type="button" tabIndex={-1} className="nut-vang o-canh" onMouseDown={(e) => e.preventDefault()} onClick={ghiDau}
      title={chuNutVang(cell.vangRa, homNay)} aria-label={chuNutVang(cell.vangRa, homNay)} data-huy={huyLuon || undefined}>{huyLuon ? t('Vắng → huỷ') : t('Vắng')}</button>}
    {canh === 'da-luu' && <DauDaLuu vuaLuu={vuaLuu!} />}
    <DongVang id={idVang} chu={duoi} />
    {lon && coDiem && <DongDatPhanTram ketQua={cell.ketQua} tiLe={cell.tiLe} muc={cell.muc} chiChu={chiChuKetQua} />}
    {lon && cell.khongDuThi && dangDau && <span className="text-xs leading-4 text-slate-400" data-phu-odiem="">{t('Đã huỷ')}</span>}
    <DongLoiNhap id={idLoi} cau={canhBao?.cau ?? null} />
    </span>
  );
}
