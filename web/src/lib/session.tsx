import { boDayKhiDangXuat } from './dayTin.ts';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { datNguonBoMon, datNguonCauHinh, type BanCauHinh, type LoaiCauHinh } from '@shared/domain/index.ts';
import { useNavigate } from 'react-router-dom';
import { api, datKhiDanhMucDoi, invalidateAll } from './api.ts';
import { DUONG_PHIEN_KEM, getChung } from './useApi.ts';
import { phienSauKhiTai } from './luuChac.ts';
import { chayDongHo, khopGio, quaNgay } from './dongHo.ts';
import { datNguoiDungKhung } from '../ui/CongTacKhung.tsx';
import { quaRoiNhap } from '../ui/chanRoiNhap.tsx';
import { dongBoNgonNgu } from './ngonNgu.ts';
import { datChuNhap, datNguonBand, datNguonHan, type BanHan, type BanPhienBan, type KyVongFt, type NavQuyen, type NguongThuong } from '@shared/domain/index.ts';
import { useToast } from '../ui/Toast.tsx';
import { t } from '@shared/i18n/index.ts';

const khoPhien = () => { try { return window.sessionStorage; } catch { return null; } };

export type Grant = {
  id: number; role: string; roleName: string;
  branchId: number | null; branchName: string | null; permissions: string[];
  /** VAI-1: mã vai thật khi khác `role` — GĐCN (`branch_director`, role Head), Lead TVV (`lead_consultant`, role CX). */
  vaiThat?: string;
};

export type Assignment = {
  classId: number; classCode: string | null; skill: string | null; isCore: boolean;
  /** K1-45: tên môn ngắn theo chương trình lớp, máy chủ dựng sẵn (FOU "G+V"). */
  nhanMon?: string | null;
};

export type Session = {
  /** CAU-HINH-CASE-SOS: bản cấu hình đang dùng (nhóm nguyên nhân / PA / mốc SOS) — ô chọn trên web đọc qua `datNguonCauHinh`. */
  cauHinh?: { [L in LoaiCauHinh]: BanCauHinh<L> };
  /** MON-CT-1311 PR 2: bộ môn từng chương trình lớp thường (`programme_skills`). */
  boMonCt?: Record<string, string[]>;
  authenticated: boolean;
  user?: { id: number; code: string; fullName: string; title: string | null; email: string | null };
  /** PR-EN: ngôn ngữ của tài khoản ('vi' | 'en'; null = chưa chọn). */
  ngonNgu?: string | null;
  /** HD-a: đã mở Hướng dẫn — nhớ theo tài khoản (HD-V2: chấm trên nút "?"). */
  /** HD3-1: số phiên bản Hướng dẫn đã xem (0 = chưa mở lần nào). */
  daXemHuongDan?: number;
  /** HD-V2: GV chủ nhiệm ít nhất một lớp · GV Speaking (phần riêng của Hướng dẫn). */
  laGvcn?: boolean; coS?: boolean;
  /** L4 / 2.4: GV Speaking chấm chéo đúng luật quyền (`laGvSpeaking`, N7) — "Tôi" là người chấm S chéo được. */
  gvS?: boolean;
  roles?: string[];
  roleLabels?: string[];
  grants?: Grant[];
  assignments?: Assignment[];
  demoDate: string;
  /** N394: giờ máy chủ lúc trả phiên (ms) + đang đặt ngày demo — đồng hồ chung `dongHo.ts`. */
  bayGio?: number; ngayDemo?: boolean;
  scenario: string;
  needsSeed?: boolean;
  /** Trang mở đầu theo vai trò — chỉ đổi điểm vào, không đổi quyền. */
  landing?: string;
  /** Bốn khu vực + tab con, do API quyết định theo quyền đã cấu hình (server/src/platform/nav.ts). */
  nav?: NavQuyen;
  /** Máy chủ đang chạy bản chính (`laBanChinh()`): ẩn nhãn "Bản demo nội bộ". */
  banChinh?: boolean;
  /** PR-NV (T9): chi nhánh mặc định khi chưa tự chọn — Quản lý/Quản trị theo vai, lớp mình dạy; null = Tất cả. */
  chiNhanhGoiY?: number | null;
  /** PR-PH: chỉ có ở web — lần tải lại phiên vừa lỗi mạng/máy chủ (phiên vẫn coi là còn). */
  loiKetNoi?: string;
  /** LUU-HET-PHIEN: chỉ có ở web — phiên hết giữa chừng; giữ phiên cũ (trang + chữ đang gõ còn), App hiện hộp đăng nhập lại. */
  hetPhien?: boolean;
  /** PR-OV2a: menu Góc nhìn (QL / Quản trị nắm ≥ 2 vai); null = không có. */
  gocNhin?: GocNhin | null;
  /** UX-2 (5): khung có lớp trong phạm vi người xem — công tắc Fast Track / Lớp thường. */
  khungPhamVi?: { ft: boolean; thuong: boolean };
  /** P14 DICH (N19): máy chủ có khoá dịch và không tắt — hiện nút "Dịch" cạnh chữ GV nhập. */
  dichBat?: boolean;
  /** Mở sửa lịch Test (chủ SP 06/11): công tắc Quản trị đang BẬT — người sửa được lịch Test bỏ chip khoá cuối tuần (máy chủ vẫn kiểm). */
  moSuaLichTest?: boolean;
  /** QTV2-HAN: các bản Hạn mặc định — hàm hạn dùng chung trên web tính đúng như máy chủ. */
  hanMacDinh?: BanHan[];
  /** QTV2-BAND: các bản Kỳ vọng MT FT + Ngưỡng lớp thường. */
  kyVongFt?: BanPhienBan<KyVongFt>[]; nguongThuong?: BanPhienBan<NguongThuong>[];
};

export type GocNhin = {
  /** Vai đang chọn; null = làm việc bằng mọi vai (vai gốc). */
  dangChon: string | null;
  vaiGoc: string;
  coThe: { role: string; nhan: string; phamVi: string; soPhanCong?: number; chiNhanh?: string[]; soLop?: number }[];
};

type Ctx = {
  session: Session | null;
  loading: boolean;
  reload: () => Promise<void>;
  /** CHAN-ROI-NHAP-2: còn nháp chưa lưu thì hỏi trước (đổi chủ xoá mọi nháp) — `false` = người dùng Ở lại, không đổi gì. */
  switchAccount: (userId: number) => Promise<boolean>;
  signOut: () => Promise<boolean>;
  /** PR-OV2a: đổi góc nhìn (null = về vai gốc) — máy chủ lưu ở phiên, tải lại toàn bộ dữ liệu theo quyền mới. */
  doiGocNhin: (role: string | null) => Promise<boolean>;
  can: (permission: string) => boolean;
  /** Số chi nhánh người dùng được cấp — bộ lọc chi nhánh chỉ hiện khi > 1. */
  branchCount: number;
};

const SessionCtx = createContext<Ctx>(null as unknown as Ctx);
export const useSession = () => useContext(SessionCtx);

const KHOA_CHU_PHIEN = 'pisa:chu-phien';

export function SessionProvider({ children }: { children: ReactNode }) {
  const { cat } = useToast();
  const [session, setSessionState] = useState<Session | null>(null);
  /* LUU-HET-PHIEN: `reload` so phiên mới với phiên ĐANG dùng — ref đặt cùng lúc (đăng xuất / đổi tài khoản đặt null trước khi tải lại). */
  const phienRef = useRef<Session | null>(null);
  const setSession = useCallback((s: Session | null) => { phienRef.current = s; setSessionState(s); }, []);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  /* Đặt nguồn hạn ngay khi vẽ (trước con) — không đợi effect, lần vẽ đầu có phiên đã tính theo bản trong DB. */
  const dsHan = session?.hanMacDinh;
  datNguonHan(dsHan?.length ? () => dsHan : null);
  const dsKv = session?.kyVongFt, dsNg = session?.nguongThuong;
  datNguonBand(dsKv?.length ? () => dsKv : null, dsNg?.length ? () => dsNg : null);

  const reload = useCallback(async () => {
    try {
      const moi = await getChung<Session>(phienRef.current?.authenticated ? '/demo/session' : DUONG_PHIEN_KEM);   // Đợt 28c: mở app / đổi người thì kèm số chờ duyệt + chi nhánh; CP-MO-APP: hai lần tải liền (StrictMode, online) dùng chung MỘT lời gọi
      const cu = phienRef.current;
      const kq = phienSauKhiTai(cu, moi);
      /* Người khác đăng nhập vào hộp đăng nhập lại → tải lại cả trang về trang đầu của họ: không giữ dữ liệu / chữ của người trước. */
      if (kq === 'doi-nguoi') { window.location.assign(moi.landing ?? '/'); return; }
      khopGio(moi);
      /* Cùng người vào lại: các khối vừa gặp 401 tải lại; sang ngày mới (N394): số quá hạn, thứ tự theo ngày mới. Ô đang gõ không đụng. */
      if ((cu?.hetPhien && !kq.hetPhien) || quaNgay(cu, kq)) invalidateAll();
      setSession(kq);
    } catch (e) {
      /*
       * PR-PH (03/10): lỗi mạng / 5xx / 503 KHÔNG có nghĩa là đã đăng xuất (cookie vẫn đúng — tải lại là vào được).
       * Đã có phiên → giữ nguyên, chỉ báo mất kết nối. Chưa có phiên (lần tải đầu) → màn chào kèm lỗi để biết đường xử lý
       * (máy chủ chưa chạy / chưa seed), như trước.
       */
      const loi = e instanceof Error ? e.message : t('Không gọi được máy chủ.');
      const cu = phienRef.current;
      setSession(cu?.authenticated ? { ...cu, loiKetNoi: loi } : { authenticated: false, demoDate: '', scenario: 'normal', loiKetNoi: loi });
    } finally {
      setLoading(false);
    }
  }, [setSession]);

  useEffect(() => { void reload(); }, [reload]);
  useEffect(() => chayDongHo(() => void reload()), [reload]);
  useEffect(() => {
    const f = (e: StorageEvent) => { if (e.key === KHOA_CHU_PHIEN) void reload(); };
    window.addEventListener('storage', f);
    return () => window.removeEventListener('storage', f);
  }, [reload]);
  /* CAU-HINH-CASE-SOS: chọn nhóm / loại PA vừa bị Quản trị ẩn → tải lại phiên (mang cấu hình mới); câu lỗi "Danh mục vừa đổi, đã tải lại". */
  useEffect(() => datKhiDanhMucDoi(() => void reload()), [reload]);
  /* PR-EN: mỗi lần vào một tài khoản — đồng bộ ngôn ngữ máy ↔ tài khoản (có thể tải lại trang một lần). */
  const uid = session?.authenticated ? session.user?.id : undefined;
  useEffect(() => { if (uid) dongBoNgonNgu(session?.ngonNgu); }, [uid]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* CAU-HINH-CASE-SOS: cấp nguồn cấu hình cho `shared/` (issuesForTopic, nhãn PA…) trước khi trang con đọc; chưa có phiên → bản gốc. */
  const ch = session?.cauHinh;
  datNguonCauHinh(ch ? { hienTai: (l) => ch[l] as any, theoPb: (l, id) => (ch[l].id === id ? ch[l] as any : null) } : null);
  /* MON-CT-1311 PR 2: bộ môn THẬT của chương trình cho `boMonLich(ct)` (Tổng quan, Kế hoạch Test, Ghi vi phạm, Cuối khoá…) — trước khi trang con đọc. */
  datNguonBoMon(session?.boMonCt);
  /* Q7: khung đã nhớ (CongTacKhung) theo người — đặt trước khi trang con đọc. */
  datNguoiDungKhung(session?.user?.id ?? null, session?.gocNhin?.dangChon ?? null, session?.khungPhamVi ?? null);
  /* NEN-PANEL (rà #530): nháp panel thuộc một người + góc nhìn — phiên đã tải (không phải lỗi mạng) mà đổi chủ thì xoá hết nháp, trước khi trang con đọc. */
  const chuPhien = session && !session.loiKetNoi ? (session.authenticated ? `${session.user?.id}|${session.gocNhin?.dangChon ?? ''}` : 'khach') : null;
  if (chuPhien) datChuNhap(khoPhien(), chuPhien);
  /* N205 A07: các tab cùng cookie — tab này đổi chủ phiên thì ghi một khoá; tab khác nhận sự kiện `storage` (chỉ khi giá trị đổi, không thêm request lúc thường)
     rồi tải lại phiên → người / góc nhìn khác = tải lại cả trang (`phienSauKhiTai`), hết phiên = hộp đăng nhập lại. */
  useEffect(() => { if (chuPhien) try { localStorage.setItem(KHOA_CHU_PHIEN, chuPhien); } catch { /* trình duyệt chặn bộ nhớ: thôi đồng bộ tab */ } }, [chuPhien]);

  const switchAccount = useCallback((userId: number) => quaRoiNhap(async () => {
    await api.post('/demo/session', { userId });
    cat();
    invalidateAll();          // dữ liệu của tài khoản cũ không được dùng lại cho phạm vi mới
    setSession(null);
    setLoading(true);
    const s = await getChung<Session>(DUONG_PHIEN_KEM);
    khopGio(s);
    setSession(s);
    setLoading(false);
    navigate(s.landing ?? '/', { replace: true });
  }), [navigate, setSession, cat]);

  const signOut = useCallback(() => quaRoiNhap(async () => {
    await boDayKhiDangXuat();   // S5 PR 2: máy dùng chung không nhận tiếp chuông của người vừa ra
    await api.del('/demo/session');
    cat();
    invalidateAll();
    setSession(null);
    await reload();
    navigate('/', { replace: true });
  }), [navigate, reload, setSession, cat]);

  const doiGocNhin = useCallback((role: string | null) => quaRoiNhap(async () => {
    await api.put('/session/goc-nhin', { role });
    /* Như đổi tài khoản: gỡ trang của góc nhìn cũ TRƯỚC khi bỏ dữ liệu nhớ — không thì trang cũ tải lại bằng quyền mới (403). */
    setSession(null);
    setLoading(true);
    invalidateAll();
    await reload();
    /* PR-61 ④: ở lại mục đang xem (Công việc, HV & Lớp…; bỏ tham số lọc / việc đang mở / trang con của góc cũ); góc mới không có mục đó → Tổng quan. */
    const muc = `/${window.location.pathname.split('/')[1] ?? ''}`, nav = phienRef.current?.nav;
    const coMuc: Record<string, boolean | undefined> = { '/cong-viec': nav?.work, '/test': nav?.test, '/phan-tich': nav?.analysis, '/quan-tri': nav?.admin || nav?.bangQuyDoi, '/hoc-vien': true, '/huong-dan': true, '/ho-so-ca-nhan': true };
    navigate(coMuc[muc] ? muc : '/', { replace: true });
  }), [navigate, reload, setSession]);

  /** Chỉ dùng để hiện/ẩn giao diện. Quyền thật luôn do API quyết định. */
  const can = useCallback(
    (permission: string) => !!session?.grants?.some((g) => g.permissions.includes(permission)),
    [session],
  );

  const branchCount = useMemo(() => {
    const g = session?.grants ?? [];
    if (g.some((x) => x.branchId === null)) return 99;   // toàn hệ thống
    return new Set(g.map((x) => x.branchId)).size;
  }, [session]);

  const value = useMemo<Ctx>(
    () => ({ session, loading, reload, switchAccount, signOut, doiGocNhin, can, branchCount }),
    [session, loading, reload, switchAccount, signOut, doiGocNhin, can, branchCount],
  );
  return <SessionCtx.Provider value={value}>{children}</SessionCtx.Provider>;
}
