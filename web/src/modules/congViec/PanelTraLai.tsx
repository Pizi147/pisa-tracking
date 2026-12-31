import { useState } from 'react';
import { ChipBacNho } from '../yThuc/DongYt31.tsx';
import { api, invalidate } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { KhungPanel, Truong, useNhap, useXoaNhap } from '../../ui/KhungPanel.tsx';
import { ChuLuu, dauViec, type TtLuu } from '../../ui/KhuonViec.tsx';
import { ONgay } from '../../ui/ONgay.tsx';
import { ChipHan, BadgeMo } from '../../ui/Nhan.tsx';
import { BoLocDoan, ErrorState, NutChon, Skeleton } from '../../ui/ui.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { useToast } from '../../ui/Toast.tsx';
import { useLoiForm } from '../../ui/loiForm.tsx';
import { O_TRONG, CHU_TOI_THIEU, TRAN_CHU_DAI, VI_PHAM_TEN_TOI_DA, VI_PHAM_TOI_DA_LAN, bacDu, monViPham, tenMonNgan } from '@shared/domain/index.ts';
import { OSoan } from '../../ui/ChuDinhDang.tsx';
import { boAnhVuaDan, useAnhO } from '../../ui/HangAnh.tsx';
import { dich, t } from '@shared/i18n/index.ts';
import type { XuLyView } from '../yThuc/kieu.ts';
import { MuiTenGap } from '../yThuc/NhanViPham.tsx';
import { DongViPham, DsViPham, NhanQuaCu } from '../yThuc/DongViPham.tsx';
import { TepTuViPham } from '../yThuc/TepTuViPham.tsx';
import { lucVn } from './gioVn.ts';
import { useGiaoViec } from './KhoiGiaoViec.tsx';
import { KhuonThan } from './KhuonThan.tsx';
import { ThanViec, chanViec } from './KhungViecChung.tsx';
import { chiXemAi } from './KhoiEmBaoPh.tsx';
import { DsViPhamBaoPh, HOAN_TAC_MS, LichSuViPham, hoanTacTraLai, lamMoiTraLai, loiLyDo, type TraLaiView } from '../yThuc/TraLai.tsx';
import { xoaViPham } from '../yThuc/DeleteViolationConfirm.tsx';
import { TuyenViec } from './MucViecCon.tsx';
import type { ViPhamV4 } from '../yThuc/kieu.ts';
import { banNen, banVp, boNhapDaGui, duongGuiSua, xungDotCua, type BanMoiVp, type SuaVp } from './traLaiNhap.ts';
import { useNgayHan } from '../../ui/hanNgan.ts';
type Cach = 'sua' | 'giu' | 'xoa' | 'thu_hoi';
const cungTap = (a: readonly number[], b: readonly number[]) => a.length === b.length && a.every((x) => b.includes(x));

/**
 * VIỆC GV "VI PHẠM BỊ TRẢ LẠI" / "LẦN XỬ LÝ BỊ TRẢ LẠI" (TL-2, N61; mockup `thiet-ke/v22/tra-lai-vi-pham.html` T4a–c, T5, T7, T8a).
 * Khối Phụ trách · Hạn · Theo dõi (GV-2, không "Đổi" — về đúng người ghi) · lời TVV trả · BA LỰA CHỌN (radio thật, nút chính đổi chữ theo lựa chọn):
 *  Sửa rồi gửi lại (một vi phạm: Ngày · Môn · Vi phạm · Mô tả → `gui-lai` với `sua`; cả lần — N187 / N159 ②: sửa TẠI CHỖ — tích vi phạm vào / ra, sửa từng
 *  vi phạm, tệp từ vi phạm, ghi chú GVCN → `PUT /discipline-measures/:id/lan` kèm `traLaiId` (lưu = gửi lại TVV); chỉ sửa nội dung vi phạm → `gui-lai`) ·
 *  Giữ nguyên + trả lời ≥ 8 (`giu-nguyen`) · Xoá vi phạm (đường xoá sẵn có — Đã xoá 30 ngày, khôi phục được; nút đỏ) · cả lần: Thu hồi (đường N5 sẵn có → chờ Head).
 * Đã xong / đã rút: chỉ đọc (kết quả · ai · lúc). Chữ đang gõ giữ theo việc (`useNhap`).
 */
export function PanelTraLai({ id, lop, onDong, onDaLam, onTiep }: {
  id: number; lop: string | null; onDong: () => void; onDaLam: () => void; onTiep: (() => void) | null;
}) {
  const { homNay } = useNgayNghiepVu();
  const ngayHan = useNgayHan();
  const hn = homNay ?? '';
  const { data: d, error, reload } = useApi<TraLaiView>(`/y-thuc/tra-lai/${id}`, [id]);
  const gv = useGiaoViec('tra_lai', id);
  const caLan = d ? d.measureId != null : false;
  const vp = d && !caLan ? d.viPham[0] ?? null : null;
  const [cach, setCach] = useNhap<Cach>('cach', 'sua');
  const [ngay, setNgay] = useNhap<string | null>('ngay', null);
  /** N82: môn chọn nhiều; `undefined` = chưa đụng ô (không gửi — giữ đủ kỹ năng đang có). */
  const [mon, setMon] = useNhap<string[] | undefined>('mon', undefined);
  const [ten, setTen] = useNhap<string | null>('ten', null);
  const [moTa, setMoTa] = useNhap<string | null>('mo-ta', null);
  const [traLoi, setTraLoi] = useNhap('tra-loi', '');
  const [lyDoTh, setLyDoTh] = useNhap('ly-do-thu-hoi', '');
  const xoaNhap = useXoaNhap();
  const lf = useLoiForm();
  const [tt, setTt] = useState<TtLuu | null>(null);
  const [loi, setLoi] = useState<string | null>(null);
  const toast = useToast();
  /* N187: cả lần — lần xử lý đọc khi việc còn làm được (vi phạm trong lần + vi phạm chưa xử lý của em + mốc sửa); `undefined` / `null` = chưa đụng ô. */
  const docLan = d && d.measureId != null && d.trangThai === 'mo' && d.coTheLam ? `/y-thuc/xu-ly/${d.measureId}` : null;
  const { data: lan, error: loiLanTai, reload: taiLan } = useApi<XuLyView>(docLan, [docLan]);
  const [chonLan, setChonLan] = useNhap<number[] | undefined>('vi-pham-lan', undefined);
  const [ghiChu, setGhiChu] = useNhap<string | null>('ghi-chu-gvcn', null);
  const [tepBo, setTepBo] = useNhap<number[] | undefined>('tep-bo', undefined);
  const [suaVp, setSuaVp] = useNhap<Record<number, SuaVp>>('sua-vi-pham', {});
  const [moVp, setMoVp] = useState<number | null>(null);
  const [moCu, setMoCu] = useState(false);
  /* N205 A04: phiên bản vi phạm lúc gõ chữ đầu (một vi phạm) · A03: bản máy chủ trả sau mỗi PATCH đã lưu (cả lần) · A04: bản mới kèm 409 — hiện dưới dòng. */
  const [banMot, setBanMot] = useNhap<string | null>('ban-vi-pham', null);
  const [daLuu, setDaLuu] = useState<Record<number, ViPhamV4>>({});
  const [xungDot, setXungDot] = useState<Record<number, BanMoiVp>>({});
  /* N244: ảnh Ghi chú GVCN — lần xử lý đã có (ô chỉ hiện khi lần đã thực hiện): ảnh tải ngay vào lần, chữ lưu khi Gửi lại. */
  const anhGhiChu = useAnhO({ ownerType: 'discipline_measure', ownerId: lan?.status === 'done' ? lan.id : null, khoi: 'noi_dung', tenO: t('Ghi chú GVCN') });

  const tieuDe = caLan && d ? t('Lần xử lý bị trả lại') : t('Sửa vi phạm');
  /* TUYEN-1: hạn chỉ ở khối Phụ trách · Hạn (đầu panel không lặp ngày; còn chip khi khối không tải được). */
  const dau = dauViec({ han: d && d.trangThai === 'mo' && !gv.g ? <ChipHan chuThuong loai="viec-van-hanh" han={d.han} gio={d.gio} /> : null, em: d ? { id: d.studentId, ten: d.tenEm } : null, lop,
    ngCanh: caLan && d?.nhanXuLy ? <ChipBacNho nhan={bacDu(d.nhanXuLy)} /> : d?.lanXuLy ? <ChipBacNho nhan={bacDu(d.lanXuLy.nhan)} /> : null });
  dau.loai = `${t('Việc')} · ${t('Ý thức')}`;
  if (error) return <KhungPanel hd="vi-pham" tieuDe={tieuDe} dau={dau} onDong={onDong}><ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /></KhungPanel>;
  if (!d) return <KhungPanel hd="vi-pham" tieuDe={tieuDe} dau={dau} onDong={onDong}><div className="pt-3"><Skeleton rows={6} /></div></KhungPanel>;

  const mo = d.trangThai === 'mo';
  const nguoiTra = d.nguoiTra.ten ?? t('TVV');   // N504: TVV, CX, Head hoặc GVCN
  const lamDuoc = mo && d.coTheLam;
  const dsCach: [Cach, string][] = [['sua', t('Sửa rồi gửi lại')], ['giu', t('Giữ nguyên')],
    ...(caLan ? (d.coTheThuHoi ? [['thu_hoi', t('Thu hồi')] as [Cach, string]] : []) : d.coTheXoa ? [['xoa', t('Xoá vi phạm')] as [Cach, string]] : [])];
  const c: Cach = dsCach.some(([k]) => k === cach) ? cach : 'sua';
  /* Ô sửa: giá trị gốc của vi phạm cho tới khi người dùng gõ (null / undefined = chưa đổi). */
  const vNgay = ngay ?? vp?.occurredOn ?? '';
  const vMon = mon ?? vp?.skills ?? (vp?.skill ? [vp.skill] : []);
  const vTen = ten ?? vp?.ten ?? '';
  const vMoTa = moTa ?? vp?.moTa ?? '';
  /* ponytail: chương trình lấy từ mã lớp "{CN} {MÃ} {số}" (ViolationView chưa có mã chương trình) — sai mã thì về 5 ô FT. */
  const ct = vp?.classCode?.split(' ')[1] ?? null;
  /* N1: lỗi dưới ô (useLoiForm) — một ô bắt buộc theo lựa chọn. */
  const loiChu = c === 'sua' && vp ? (!vTen.trim() ? t('Nhập vi phạm') : vTen.trim().length > VI_PHAM_TEN_TOI_DA ? t('Tối đa {VI_PHAM_TEN_TOI_DA} ký tự (đang có {n})', { VI_PHAM_TEN_TOI_DA, n: vTen.trim().length }) : null)
    : c === 'giu' ? loiLyDo(traLoi) : c === 'thu_hoi' ? loiLyDo(lyDoTh) : null;
  const khoaO = c === 'sua' ? 'ten' : c === 'giu' ? 'tra-loi' : 'ly-do';
  /* N187 cả lần: giá trị đang thấy = chữ đã gõ, chưa gõ thì của lần xử lý. */
  const suaLan = c === 'sua' && caLan && !!lan;
  /* N205 A01: sửa cả lần mà lần xử lý chưa tải / tải lỗi → 'cho' = không gửi (nút khoá, nháp giữ), không rơi sang đường một vi phạm. */
  const duong = c === 'sua' ? duongGuiSua(caLan, !!lan) : null;
  const vChon = chonLan ?? lan?.viPham.map((v) => v.id) ?? [];
  /* N384: tối đa 8 mục, chỉ chặn THÊM — lần cũ quá 8 vẫn tích lại được mục của chính nó. */
  const vuotTran = (id: number) => vChon.length >= VI_PHAM_TOI_DA_LAN && [...vChon, id].some((x) => !lan?.viPham.some((v) => v.id === x));
  const vGhiChu = ghiChu ?? lan?.note ?? '';
  const dsVpLan = lan ? [...lan.viPham, ...lan.chuaXuLy].map((v) => banNen(v, daLuu)).sort((a, b) => a.occurredOn.localeCompare(b.occurredOn) || a.id - b.id) : [];
  /** N451: vi phạm quá cũ chưa vào lần này — gập, mở ra mới tích được. */
  const cuGap = !lan ? [] : dsVpLan.filter((v) => v.quaCu && !lan.viPham.some((x) => x.id === v.id) && !chonLan?.includes(v.id)).map((v) => v.id);
  const loiTenVp = (s: SuaVp) => (!s.ten.trim() ? t('Nhập vi phạm') : s.ten.trim().length > VI_PHAM_TEN_TOI_DA ? t('Tối đa {VI_PHAM_TEN_TOI_DA} ký tự (đang có {n})', { VI_PHAM_TEN_TOI_DA, n: s.ten.trim().length }) : null);
  const vpLoi = suaLan ? Object.entries(suaVp).find(([, s]) => loiTenVp(s)) : undefined;
  const loiO = [
    ...(loiChu ? [{ khoa: khoaO, nhan: c === 'sua' ? t('Vi phạm') : c === 'giu' ? t('Trả lời {ten}', { ten: nguoiTra }) : t('Lý do thu hồi'), lyDo: loiChu }] : []),
    ...(suaLan && !vChon.length ? [{ khoa: 'vi-pham-lan', nhan: t('Vi phạm của lần'), lyDo: t('Còn ít nhất 1 vi phạm') }] : []),
    ...(vpLoi ? [{ khoa: `vp-${vpLoi[0]}`, nhan: t('Vi phạm'), lyDo: loiTenVp(vpLoi[1])! }] : []),
    ...(suaLan && ghiChu !== null && ghiChu.trim() && ghiChu.trim().length < CHU_TOI_THIEU
      ? [{ khoa: 'ghi-chu', nhan: t('Ghi chú GVCN'), lyDo: t('Cần ít nhất {n} ký tự', { n: CHU_TOI_THIEU }) }] : []),
  ];
  const daGo = ngay !== null || mon !== undefined || ten !== null || moTa !== null || !!traLoi.trim() || !!lyDoTh.trim()
    || chonLan !== undefined || ghiChu !== null || tepBo !== undefined || Object.keys(suaVp).length > 0 || anhGhiChu.conDo;

  const sau = () => { anhGhiChu.chot(); xoaNhap(); setTt(null); setMoVp(null); setDaLuu({}); setXungDot({}); lf.datLai(); lamMoiTraLai(); reload(); taiLan(); gv.reload(); onDaLam(); };
  /* B1-11 (AUDIT-2111): Gửi lại / Giữ nguyên có Hoàn tác 60 giây (như Trả lại) — máy chủ đảo yêu cầu về "mở", Trao đổi với PH dừng lại, tin TVV gỡ. */
  const coHoanTac = (chu: string) => toast.hoanTac(chu, () => {
    hoanTacTraLai(id).then(() => { reload(); gv.reload(); onDaLam(); toast.push('ok', t('Đã hoàn tác')); },
      (e: any) => toast.push('error', e?.message ?? t('Không hoàn tác được')));
  }, { ms: HOAN_TAC_MS });
  const gui = async (): Promise<boolean> => {
    lf.bam();
    if (loiO.length || tt === 'dang' || duong === 'cho') return false;
    setTt('dang'); setLoi(null);
    try {
      if (suaLan && lan) {
        /* N187: nội dung từng vi phạm lưu trước (đường sửa vi phạm sẵn có); lỗi ở bước sau → bấm lại không gửi lại phần đã lưu.
           N205 A03: dòng đã lưu hiện bản máy chủ trả (`daLuu`) · A02: bỏ nháp chỉ khi nháp vẫn là bản đã gửi · A04: kèm phiên bản, 409 → giữ nháp + hiện bản mới. */
        for (const [k, s] of Object.entries(suaVp)) {
          const vid = Number(k);
          const nen = dsVpLan.find((v) => v.id === vid);
          let moi: ViPhamV4;
          try {
            moi = await api.patch<ViPhamV4>(`/violations/${k}`, { occurredOn: s.ngay, ...(s.mon ? { skills: s.mon } : {}), ten: s.ten.trim(), description: s.moTa.trim(),
              capNhatLuc: s.ban ?? (nen ? banVp(nen) : undefined) });
          } catch (e) {
            const x = xungDotCua(e);
            if (x) { setXungDot((m) => ({ ...m, [vid]: x })); setSuaVp((m) => (m[vid] ? { ...m, [vid]: { ...m[vid], ban: x.capNhatLuc } } : m)); setMoVp(vid); taiLan(); }
            throw e;
          }
          setDaLuu((m) => ({ ...m, [vid]: moi }));
          setXungDot((m) => { const n = { ...m }; delete n[vid]; return n; });
          setSuaVp((x) => boNhapDaGui(x, vid, s));
        }
        const doiLan = (chonLan !== undefined && !cungTap(chonLan, lan.viPham.map((v) => v.id))) || (ghiChu !== null && ghiChu.trim() !== (lan.note ?? '').trim())
          || (tepBo !== undefined && !cungTap(tepBo, lan.tepBo));
        if (doiLan) {
          const mid = lan.id;
          await api.put(`/discipline-measures/${mid}/lan`, { violationIds: vChon, ...(ghiChu !== null && lan.status === 'done' ? { note: ghiChu.trim() } : {}),
            ...(tepBo !== undefined ? { tepBo } : {}), traLaiId: id, capNhatLuc: lan.capNhatLuc });
          const anhVua = anhGhiChu.chot();   // N244 ③: Hoàn tác gỡ cả ảnh dán vào Ghi chú trong lần sửa này
          toast.hoanTac(t('Đã sửa lần xử lý · TVV nhận tin'), () => {
            boAnhVuaDan(anhVua).then(() => api.post(`/discipline-measures/${mid}/lan/hoan-tac`)).then(() => { lamMoiTraLai(); reload(); taiLan(); gv.reload(); onDaLam(); toast.push('ok', t('Đã hoàn tác')); },
              (e: any) => toast.push('error', e?.message ?? t('Không hoàn tác được')));
          }, { ms: HOAN_TAC_MS });
        } else {
          await api.post(`/y-thuc/tra-lai/${id}/gui-lai`, {});
          coHoanTac(t('Đã gửi lại · {ten} nhận tin', { ten: nguoiTra }));
        }
      } else if (c === 'sua') {
        const sua = vp ? { occurredOn: vNgay, ...(mon !== undefined ? { skills: mon } : {}), ten: vTen.trim(), description: vMoTa.trim(), capNhatLuc: banMot ?? banVp(vp) } : undefined;
        try {
          await api.post(`/y-thuc/tra-lai/${id}/gui-lai`, { sua });
        } catch (e) {
          const x = vp && xungDotCua(e);   // N205 A04: người khác vừa sửa — giữ chữ đang gõ, hiện bản mới, lưu lần nữa = ghi bản này
          if (x) { setXungDot({ [vp.id]: x }); setBanMot(x.capNhatLuc); reload(); }
          throw e;
        }
        coHoanTac(t('Đã gửi lại · {ten} nhận tin', { ten: nguoiTra }));
      } else if (c === 'giu') {
        await api.post(`/y-thuc/tra-lai/${id}/giu-nguyen`, { traLoi: traLoi.trim() });
        coHoanTac(t('Đã gửi trả lời · {ten} nhận tin', { ten: nguoiTra }));
      } else if (c === 'xoa' && vp) {
        await xoaViPham(toast, vp.id);   // đường xoá sẵn có: toast Hoàn tác + Đã xoá 30 ngày; máy chủ tự đóng yêu cầu "đã xoá"
      } else if (c === 'thu_hoi' && d.measureId) {
        /* N125 ①: thu hồi áp ngay (không Head duyệt) — Hoàn tác 60 giây. */
        const mid = d.measureId;
        await api.post(`/discipline-measures/${mid}/thu-hoi`, { lyDo: lyDoTh.trim() });
        invalidate('/yeu-cau');
        toast.hoanTac(t('Đã thu hồi'), () => {
          api.post(`/discipline-measures/${mid}/thu-hoi/hoan-tac`).then(() => { invalidate('/yeu-cau'); reload(); gv.reload(); onDaLam(); toast.push('ok', t('Đã hoàn tác')); },
            (e: any) => toast.push('error', e?.message ?? t('Không hoàn tác được')));
        }, { ms: HOAN_TAC_MS });
      }
      sau();
      return true;
    } catch (e: any) {
      if (e?.huy) { setTt(null); return false; }   // N298 ⑬: "Sửa tiếp" ở hộp hỏi — ở lại sửa, không phải lỗi
      setTt('loi'); setLoi(e?.message ?? null); return false;
    }
  };

  const nutChinh = c === 'giu' ? t('Gửi trả lời') : c === 'xoa' ? t('Xoá vi phạm') : c === 'thu_hoi' ? t('Thu hồi') : t('Gửi lại');
  /* Tuyến quá hạn (spec 02/12 4.1): việc chính hoãn hạn một kiểu — hôm nay + 3 ngày (không rút ngắn); thu hồi không cần duyệt (N125). */
  const quyChe = !lamDuoc ? null : c === 'sua' ? t('{ten} nhận tin · Trao đổi với PH hạn mới 3 ngày · giữ bậc', { ten: nguoiTra })
    : c === 'giu' ? t('{ten} nhận trả lời · Trao đổi với PH hạn mới 3 ngày', { ten: nguoiTra })
    : c === 'xoa' ? t('Vào Đã xoá 30 ngày · khôi phục được') : t('Áp ngay → "Đã thu hồi" · giữ dòng + lịch sử · Hoàn tác 60 giây');
  const chan = lamDuoc ? {
    ...chanViec({ onDong, onTiep, luong: <button type="button" className={`btn min-h-[44px] sm:min-h-0 ${c === 'xoa' ? 'btn-danger' : 'btn-primary'}`} disabled={tt === 'dang' || duong === 'cho'} onClick={() => void gui()}>
      {tt === 'loi' ? t('Thử lại') : nutChinh}</button> }),
    huy: { nhan: t('Đóng'), onClick: onDong, disabled: tt === 'dang' }, daSua: daGo, conThieu: lf.conThieu(loiO),
    trai: duong === 'cho' ? <span className="text-dim">{loiLanTai ? t('Chưa tải được lần xử lý — bấm Thử lại') : t('Đang tải lần xử lý…')}</span>
      : tt === 'loi' ? <ChuLuu tt="loi" loi={loi} /> : tt === 'dang' ? <ChuLuu tt="dang" /> : daGo ? <ChuLuu tt="nhap" /> : null,
  } : chanViec({ onDong, onTiep, xem: mo ? chiXemAi(gv.g) : null });   // N251: xong / rút → trạng thái MỘT chỗ (khối ngay dưới lời trả), chân không lặp
  /* N205 A04: bản người khác vừa lưu, ngay dưới ô sửa — chữ của bạn giữ nguyên, Gửi lại lần nữa = ghi bản của bạn. */
  const baoXungDot = (vid: number) => xungDot[vid] && (
    <p role="alert" className="m-0 break-words text-[13px] text-bad">{t('Vừa có người sửa thành «{ten}» — chữ của bạn còn nguyên; bấm Gửi lại để ghi bản của bạn', { ten: xungDot[vid].ten })}</p>
  );
  const dangLuu = tt === 'dang';

  /* CV-6 (mockup v30 d8): phần riêng — lời TVV trả (nhãn "{TVV} trả lại · {lúc}" + khung chữ) · kết quả · form Cách xử lý. */
  const rieng = (
    <>
      <div className="grid gap-1.5">
        <span className="text-[13px] font-semibold text-slate-300">{caLan ? t('{ten} trả lại cả lần xử lý', { ten: d.nguoiTra.ten ?? O_TRONG }) : t('{ten} trả lại', { ten: d.nguoiTra.ten ?? O_TRONG })}
          {' · '}<span className="tabular-nums">{lucVn(d.traLuc)}</span></span>
        <span className="whitespace-pre-line break-words rounded-khung border px-4 py-3 text-sm leading-relaxed text-slate-100" style={{ borderColor: 'var(--line)', background: 'var(--surface-2)' }}>{d.lyDo}</span>
      </div>
      {/* N251: xong / rút vẫn thấy vi phạm nào bị trả lại — chỉ đọc (khối giao việc đã mang). */}
      {!mo && !!gv.g?.viPham?.length && <DsViPhamBaoPh viPham={gv.g.viPham} mo={[]} coTheTraLai={false} hn={hn} onTraLai={async () => {}} />}
      {!mo && (
        <div role="status" className="grid gap-1 rounded-lg border border-ok-line bg-ok-bg px-3.5 py-2.5 text-sm">
          <b>{d.trangThai === 'rut' ? t('Đã rút yêu cầu') : d.nhanKetQua}</b>
          {(d.xongBoi || d.xongLuc) && <span className="text-dim">{[d.xongBoi, d.xongLuc && lucVn(d.xongLuc)].filter(Boolean).join(' · ')}</span>}
          {d.traLoi && <span className="whitespace-pre-line break-words">«{d.traLoi}»</span>}
          {/* N251: việc xong vẫn Hoàn tác được trong quyền (máy chủ `hoanTacDuoc`: người vừa làm, trong hạn Hoàn tác). */}
          {d.trangThai === 'xong' && d.hoanTacDuoc && <span><button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 font-semibold sm:min-h-0"
            onClick={() => void hoanTacTraLai(id).then(() => { reload(); gv.reload(); onDaLam(); }, (e: any) => toast.push('error', e?.message ?? t('Không lưu được')))}>{t('Hoàn tác')}</button></span>}
        </div>
      )}
      {lamDuoc && (
        /* N205 A02: đang lưu → khoá MỌI ô (input, nút Môn, lịch, ô tích, nút đoạn; ô soạn chữ readOnly riêng) — không gõ được bản mới để rồi bị xoá. */
        <fieldset disabled={dangLuu} className="m-0 flex min-w-0 flex-col gap-4 border-0 p-0">
          <Truong nhan={t('Cách xử lý')} as="div">
            {/* CV-6 (mockup v30 d8): một nút đoạn như "Bậc xử lý" (d7). */}
            <div><BoLocDoan v8 ariaLabel={t('Cách xử lý')} value={c} muc={dsCach.map(([k, chu]) => ({ key: k, nhan: chu }))} onChange={(k) => { setCach(k); lf.datLai(); if (tt === 'loi') setTt(null); }} /></div>
          </Truong>
          {c === 'sua' && vp && (
            <>
              <KhoiSuaVp vid={vp.id} gt={{ ngay: vNgay, mon: vMon, ten: vTen, moTa: vMoTa }} ct={ct} hn={hn} loi={lf.loiCua(loiO, 'ten')} oTen={lf.o(loiO, 'ten')} khoa={dangLuu}
                onDoi={(x) => { if (banMot === null) setBanMot(banVp(vp)); if (x.ngay !== undefined) setNgay(x.ngay); if (x.mon !== undefined) setMon(x.mon); if (x.ten !== undefined) setTen(x.ten); if (x.moTa !== undefined) setMoTa(x.moTa); }} />
              {baoXungDot(vp.id)}
              <LichSuViPham id={vp.id} hn={hn} />
            </>
          )}
          {/* N187 (N159 ②, chủ SP 10/12): cả lần sửa TẠI CHỖ — khối vi phạm như panel Xử lý (ô tích vào / ra, vi phạm chưa xử lý của em tích thêm được),
              Sửa từng vi phạm mở ngay dưới dòng; tệp từ vi phạm; ghi chú GVCN (lần đã thực hiện). Không đổi trang. */}
          {c === 'sua' && caLan && (!lan ? (loiLanTai ? <ErrorState message={loiLanTai.message} hint={loiLanTai.hint} status={loiLanTai.status} onRetry={taiLan} /> : <Skeleton rows={3} />) : (
            <>
              <Truong nhan={t('Vi phạm của lần')} phuNhan={<BadgeMo so={vChon.length < VI_PHAM_TOI_DA_LAN ? vChon.length : `${vChon.length}/${VI_PHAM_TOI_DA_LAN}`} />} as="div" batBuoc loi={lf.loiCua(loiO, 'vi-pham-lan')}>
                <DsViPham id={lf.oId('vi-pham-lan')}>
                  {dsVpLan.filter((v) => moCu || !cuGap.includes(v.id)).map((v) => {
                    const s = suaVp[v.id];
                    const trong = vChon.includes(v.id);
                    const goc: SuaVp & { mon: string[] } = { ngay: s?.ngay ?? v.occurredOn, mon: s?.mon ?? v.skills ?? (v.skill ? [v.skill] : []), ten: s?.ten ?? v.ten, moTa: s?.moTa ?? v.moTa };
                    const ctV = v.classCode?.split(' ')[1] ?? null;
                    const moSua = moVp === v.id || (!!s && !!loiTenVp(s));
                    const doi = (x: Partial<SuaVp>) => setSuaVp((m) => ({ ...m, [v.id]: { ngay: goc.ngay, ten: goc.ten, moTa: goc.moTa, ...(s?.mon ? { mon: s.mon } : {}), ban: s?.ban ?? banVp(v), ...x } }));
                    return (
                        <DongViPham key={v.id} v={{ ...v, ten: goc.ten, moTa: goc.moTa }} ngay={ngayHan(goc.ngay)} bo={!trong}
                          truoc={<label className="-m-3 block cursor-pointer p-3"><input type="checkbox" className="block h-[18px] w-[18px]" checked={trong} disabled={tt === 'dang' || (!trong && vuotTran(v.id))}
                            onChange={() => setChonLan(trong ? vChon.filter((x) => x !== v.id) : [...vChon, v.id])} aria-label={`${ngayHan(goc.ngay)} ${goc.ten}`} /></label>}
                          nguoi={v.reportedByName} tienTo={dich(v.categoryLabel)}
                          nhan={<>{!lan.viPham.some((x) => x.id === v.id) && t('Chưa xử lý')} {v.quaCu && <NhanQuaCu />}</>}
                          nut={lan.canManage && <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 text-xs sm:min-h-0" aria-expanded={moSua}
                            onClick={() => setMoVp(moSua ? null : v.id)}>{moSua ? t('Thu gọn') : t('Sửa')}</button>}
                          duoi={s ? t('Đã sửa, lưu khi gửi lại') : daLuu[v.id] ? t('Đã lưu') : undefined}>
                        {moSua && <div className="flex flex-col gap-3 rounded-lg p-3" style={{ background: 'var(--surface-2)' }}>
                          <KhoiSuaVp vid={v.id} gt={goc} ct={ctV} hn={hn} loi={lf.loiCua(loiO, `vp-${v.id}`)} oTen={lf.o(loiO, `vp-${v.id}`)} onDoi={doi} khoa={dangLuu} />
                        </div>}
                        {baoXungDot(v.id)}
                        </DongViPham>
                    );
                  })}
                </DsViPham>
                {cuGap.length > 0 && <button type="button" className="btn btn-sm mt-2 min-h-[44px] justify-self-start sm:min-h-[30px]" aria-expanded={moCu} onClick={() => setMoCu((x) => !x)}>{t('Vi phạm khác')} · {cuGap.length} <MuiTenGap mo={moCu} /></button>}
              </Truong>
              <TepTuViPham studentId={d.studentId} ids={vChon} bo={new Set(tepBo ?? lan.tepBo)} onBo={(x) => setTepBo([...x])} khoa={tt === 'dang'} />
              {lan.status === 'done' && (
                <Truong nhan={t('Ghi chú GVCN')} loi={lf.loiCua(loiO, 'ghi-chu')}>
                  <OSoan thap toiDa={TRAN_CHU_DAI} id={lf.oId('ghi-chu')} invalid={!!lf.loiCua(loiO, 'ghi-chu')} onBlur={lf.roi('ghi-chu')} ariaLabel={t('Ghi chú GVCN')} readOnly={dangLuu} value={vGhiChu} placeholder={t('Để trống: hệ thống ghi bậc · vi phạm')} onChange={setGhiChu}
                    anh={{ o: anhGhiChu, coTheGo: () => true }} />
                </Truong>
              )}
            </>
          ))}
          {(c === 'giu' || c === 'xoa') && vp && (
            <div className="grid grid-cols-[96px_minmax(0,1fr)] gap-x-3 gap-y-1 rounded-khung px-4 py-3 text-sm max-sm:grid-cols-1" style={{ background: 'var(--surface-2)' }}>
              <span className="text-[13px] text-dim">{c === 'xoa' ? t('Sẽ xoá') : t('Vi phạm')}</span>
              <span className="min-w-0 break-words">{[ngayHan(vp.occurredOn), (vp.skills ?? (vp.skill ? [vp.skill] : [])).map((m) => tenMonNgan(ct, m)).join(' · '), vp.ten].filter(Boolean).join(' · ')}</span>
              {c === 'xoa' && d.lanXuLy && <>
                <span className="text-[13px] text-dim">{t('Còn')}</span>
                <span className="min-w-0">{t('{n} vi phạm trong {lan}', { n: d.lanXuLy.soViPham - 1, lan: bacDu(d.lanXuLy.nhan) })}</span>
              </>}
            </div>
          )}
          {c === 'giu' && (
            <Truong nhan={t('Trả lời {ten}', { ten: nguoiTra })} batBuoc loi={lf.loiCua(loiO, 'tra-loi')}>
              <textarea className="field w-full" name="tra-loi" {...lf.o(loiO, 'tra-loi')} rows={3} maxLength={500} autoComplete="off" value={traLoi} placeholder={t('Vì sao giữ nguyên')} onChange={(e) => setTraLoi(e.target.value)} />
            </Truong>
          )}
          {c === 'thu_hoi' && (
            <Truong nhan={t('Lý do thu hồi')} batBuoc loi={lf.loiCua(loiO, 'ly-do')}>
              <textarea className="field w-full" name="ly-do-thu-hoi" {...lf.o(loiO, 'ly-do')} rows={3} maxLength={500} autoComplete="off" value={lyDoTh} onChange={(e) => setLyDoTh(e.target.value)} />
            </Truong>
          )}
        </fieldset>
      )}
    </>
  );

  return (
    <KhungPanel hd="vi-pham" tieuDe={tieuDe} dau={dau} onDong={onDong} chan={chan} quyChe={quyChe ? { chu: quyChe } : null}>
      <div className="pt-4">{gv.g ? <ThanViec gv={gv} mo={mo} anDoi tuyen={d.tuyen} onDaDoi={() => { reload(); onDaLam(); }} rieng={rieng} /> : <KhuonThan rieng={rieng} tuyen={<TuyenViec g={null} tuyen={d.tuyen} />} />}</div>
    </KhungPanel>
  );
}

/** N187: bốn ô sửa một vi phạm (Ngày · Môn · Vi phạm · Mô tả) — trả lại một vi phạm và từng dòng của "cả lần" dùng chung. `ct` = mã chương trình (môn). */
function KhoiSuaVp({ vid, gt, ct, hn, loi, oTen, onDoi, khoa }: {
  /** N244: vi phạm đang sửa — ảnh dán vào Mô tả tải ngay vào vi phạm này (chữ lưu khi Gửi lại). */ vid: number;
  gt: { ngay: string; mon: string[]; ten: string; moTa: string }; ct: string | null; hn: string; loi: string | null;
  oTen: { id: string; onBlur: () => void; 'aria-invalid': boolean }; onDoi: (x: Partial<SuaVp>) => void; /** N205 A02: đang lưu — ô soạn chữ không nhận gõ (ô thường khoá theo fieldset bọc ngoài). */ khoa?: boolean;
}) {
  const dsMon = monViPham(ct);
  const anh = useAnhO({ ownerType: 'violation', ownerId: vid, khoi: 'mo_ta', tenO: t('Mô tả vi phạm') });
  return (
    <>
      <div className="grid grid-cols-[220px_minmax(0,1fr)] gap-4 max-sm:grid-cols-1">
        <Truong nhan={t('Ngày vi phạm')}><ONgay kieu="ngay" value={gt.ngay} onChange={(x) => onDoi({ ngay: x })} toiDa={hn} /></Truong>
        {dsMon.length > 0 && <Truong nhan={t('Môn')} as="div">
          <div className="flex flex-wrap gap-1.5">{[...dsMon, ...gt.mon.filter((m) => !dsMon.includes(m))].map((m) => <NutChon key={m} nho chon={gt.mon.includes(m)} onClick={() => onDoi({ mon: gt.mon.includes(m) ? gt.mon.filter((x) => x !== m) : [...gt.mon, m] })}>{tenMonNgan(ct, m)}</NutChon>)}</div>
        </Truong>}
      </div>
      <Truong nhan={t('Vi phạm')} batBuoc loi={loi} dem={{ co: gt.ten.trim().length, toiDa: VI_PHAM_TEN_TOI_DA }}>
        <input className="field w-full" name="vi-pham" {...oTen} autoComplete="off" value={gt.ten} onChange={(e) => onDoi({ ten: e.target.value })} />
      </Truong>
      <Truong nhan={t('Mô tả vi phạm')}>
        <OSoan thap toiDa={TRAN_CHU_DAI} ariaLabel={t('Mô tả')} readOnly={khoa} value={gt.moTa} placeholder={t('Ghi rõ HV làm gì, bao lâu, đã nhắc chưa')} onChange={(x) => onDoi({ moTa: x })}
          anh={{ o: anh, coTheGo: () => true }} />
      </Truong>
    </>
  );
}
