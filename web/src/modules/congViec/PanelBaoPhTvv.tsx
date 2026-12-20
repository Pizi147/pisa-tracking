import { useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { DauMuc } from '../../ui/DauMuc.tsx';
import { Link } from 'react-router-dom';
import { api, invalidate } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { KhungPanel, NUT_DONG, Truong, useNhap, useXoaNhap } from '../../ui/KhungPanel.tsx';
import { BoiCanh, ChuLuu, LOP_DA_LUU, NutDongPanel, dauViec, type TtLuu } from '../../ui/KhuonViec.tsx';
import { MenuDong } from '../../ui/MenuDong.tsx';
import { ChipHan } from '../../ui/Nhan.tsx';
import { ONgay } from '../../ui/ONgay.tsx';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { DsLichSu, LichSuGap } from '../../ui/LichSuThayDoi.tsx';
import { TheLoai, TomLanXuLy } from '../yThuc/BangLan.tsx';
import { DaiChoGvSua, DaiDaLam, DsViPhamBaoPh, HOAN_TAC_MS, KhoiTraLai, TheChoGv, guiTraLai, hoanTacTraLai, rutTraLai, type TraLaiMo, type ViPhamBaoPh } from '../yThuc/TraLai.tsx';
import { ChuDich } from '../../ui/ChuDich.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { useNgayHan } from '../../ui/hanNgan.ts';
import { useToast } from '../../ui/Toast.tsx';
import { useLoiForm } from '../../ui/loiForm.tsx';
import {
  HIEN_PH, NHAN_LOAI_VIEC, bacDu, duongHoSoHocVien, bacNgan, quyCheBaoPhTvv, TRAN_CHU_DAI, type KetQuaBaoPh,
} from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { gioVnNay, lucVn } from './gioVn.ts';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { BaoDoiViec, DaiChiXem, DongTheoDoi, HopNho, KhoiGiaoViec, dongLichSuGiao, hoanThanhGv, thaoTacChung, useGiaoViec } from './KhoiGiaoViec.tsx';
import { PhanMeeting, useMeeting } from './PanelMeeting.tsx';
import { KhoiTuyen, guiCoNoiDung, type Tuyen } from '../yThuc/KhoiTuyen.tsx';
import { MucViecCon, TuyenViec, TuyenViecChinh, laBuocCua, useKhungCua } from './MucViecCon.tsx';
import { ChuNhe, OSoan } from '../../ui/ChuDinhDang.tsx';
import { useAnhO } from '../../ui/HangAnh.tsx';
import { BoViec, DauEmBaoPh, chiaTich, chiXemAi, KHOA_BAO_PH, TheChoBoBaoPh, ThanEmBaoPh, khoiPhucBaoPh, lamMoiDeNghi, useEmBaoPh, type EmLo, type NoiDung } from './KhoiEmBaoPh.tsx';
import type { CoordAction } from '../yThuc/PhoiHopSosSection.tsx';
type DeNghiBoTvv = CoordAction['deNghiBo'];

import { BinhLuanViec } from './BinhLuanViec.tsx';
/** `GET /y-thuc/bao-ph/:id` (máy chủ `xemViecBaoPh`). */
type ViecBaoPh = {
  id: number; studentId: number; ten: string; nhan: string; /** N126 ⑰: trao đổi về gì. */ ve: string; han: string; quaHan: boolean; trangThai: 'mo' | 'xong' | 'bo'; nhanTrangThai: string;
  /** PTA 30/11 (kiểm kê 2 Q3): lần đổi / huỷ / khôi phục lịch họp gần nhất của lượt · `baoLaiDuoc` → nút "Báo lại PH" (mở lại chính việc này). */
  lichHop?: { loai: 'doi' | 'huy' | 'khoi_phuc'; cu: string | null; moi: string | null; lyDo: string | null; nguoi: string | null; luc: string } | null; baoLaiDuoc?: boolean;
  lan: { ketQua: KetQuaBaoPh; nhan: string; ngay: string; ghiChu: string | null; nguoi: string | null; luc: string }[];
  lienHe: { ten: string | null; quanHe: string | null; sdt: string | null };
  coTheGhi: boolean; nhanXuLy: string | null;
  /** N159 (x9): mốc sửa của lần xử lý — gửi kèm khi ghi; GVCN vừa sửa lần → 409. */
  xuLyLuc?: string | null;
  /** PHOI-HOP-V2: việc "Trao đổi với PH · Meeting CX/GĐCN" (sau GVCN xác nhận Meeting) — GV-2: panel hiện cả hai phần Meeting (mockup v22 G8b). */
  phoiHopId: number | null;
  /** N237 ④: nguồn SOS hệ thống sinh — bỏ qua "Đề nghị bỏ…" (Head duyệt) · đề nghị đang chờ. */ boPhaiDeNghi?: boolean; deNghiBo?: DeNghiBoTvv;
  /** TUYEN-2: việc TVV sinh thẳng từ nguồn (Trao đổi gia đình · Progress · Final) — KHÔNG phải Trao đổi với PH sau Meeting. */
  nguonTvv?: boolean;
  /** N223 (chủ SP 15/12): mọi nội dung đang mở của em (id tăng dần, id đầu = việc) — ≥ 2 thì panel có khối "Nội dung" (thẻ + ô tích). */
  noiDung?: NoiDung[];
  /** TINH-HINH: việc "Trao đổi với PH · Tình hình học tập" (GV báo) — bối cảnh = người gửi + nội dung, không có vi phạm. */
  tinhHinhId?: number | null;
  /** Q-RL2c: việc người dùng đã bỏ, người xem có quyền → nút Khôi phục. */
  khoiPhucDuoc: boolean;
  boiCanh: { nguoiLuu: string | null; luuLuc: string | null; ngayLam?: string | null; lop: string | null; noiDung: string | null; viPham: ViPhamBaoPh[]; ghiChu: string | null; xuLyId?: number | null };
  thuHoiCho: { lyDo: string | null } | null;
  /** P1 G3-2: lần xử lý còn chờ QL duyệt → ô ② "Chờ QL duyệt" (không "✓" như đã chốt). */
  choQlDuyet: { han: string | null } | null;
  /** HAN-BAO-PH (N34): `han` = hạn hiệu lực; mặc định · đã chọn (null) · sửa được · mỗi lần đổi hạn. */
  hanMacDinh: string; hanChon: string | null; coTheSuaHan: boolean;
  lichSuHan: { cu: string | null; moi: string; macDinh: boolean; nguoi: string | null; luc: string }[];
  /** TL-1 / TL-2 (N61): "Chờ GV sửa" · yêu cầu trả lại đang mở (một vi phạm / cả lần) · người xem trả lại được (việc còn mở, phía TVV). */
  measureId: number | null; choGvSua?: boolean; traLai?: TraLaiMo[]; coTheTraLai?: boolean; nhanTraLai?: string | null;
  /** TUYEN-0: tuyến của việc (vi phạm · tình hình · Phối hợp). */
  tuyen?: Tuyen | null;
  /** LPB-2b: nguồn Chuyển lớp — nội dung MÁY điền từ lệnh (null: việc không phải nguồn chuyển lớp). Gộp với Kết quả Final: có cả `boiCanh` Final lẫn khối này. */
  chuyenLop?: { lenhId: number; loai: 'moi' | 'bao_lai' | 'huy'; lopCu: { id: number; code: string } | null; lopMoi: { id: number; code: string } | null; tuan: string | null; maTuan: string | null;
    gvcnMoi: string | null; huong: string | null; lyDo: string | null; lenhDaHuy: boolean } | null;
};

const DauTich = () => <svg aria-hidden viewBox="0 0 16 16"><path d="M3.5 8.5 6.5 11.5 12.5 4.5" /></svg>;

/**
 * N223 (mockup 15/12 ① ② ⑤): khối "Nội dung n · tích = báo trong lần gọi này" — mỗi nguồn một thẻ: ô tích (chỉ khi ghi được, việc còn mở) · tên · chi tiết · lớp (lớp cũ ghi rõ) ·
 * "mới" · "ở lại việc" (bỏ tích) · Hạn · "Tuyến ›" (mở nội dung đó, ‹ về việc) · thân = mô tả máy điền. `daBao` = các thẻ vừa báo (việc đã xong — ✓ thay ô tích).
 */
export function KhoiNoiDung({ ds, khongTich, tich, daBao, onTich, onTuyen, trongLo }: {
  ds: NoiDung[]; khongTich: ReadonlySet<number>; tich: boolean; daBao: string | null; /** Lô (mockup ⑥c): chỉ thẻ, không đề mục. */ trongLo?: boolean;
  onTich: (id: number, co: boolean) => void; onTuyen: (x: NoiDung) => void;
}) {
  const ngayHan = useNgayHan();
  return (
    <div className={`${trongLo ? '' : 'muc-pn '}flex flex-col gap-2.5`}>
      {!trongLo && <DauMuc chu={t('Nội dung')} so={ds.length} phai={<span className="text-[13px] font-medium text-dim">{daBao ? t('đã báo trong một lần gọi') : tich ? t('tích = báo trong lần gọi này') : null}</span>} />}
      <div className="nd-ds">
        {ds.map((x, i) => {
          const bo = tich && khongTich.has(x.id);
          /* N280 ① (chủ SP 19/12): MỘT "Tuyến ›" — góc phải đầu thẻ, sau Hạn. Lô: mọi thẻ cùng đích (panel HV) → chỉ thẻ đầu. */
          const coTuyen = !trongLo || i === 0;
          const tuyen = <button type="button" className="nd-lk" aria-label={t('Tuyến · {ten}', { ten: dich(x.ten) })} onClick={() => onTuyen(x)}>{t('Tuyến ›')}</button>;
          return (
            <div key={x.id} className={`nd ${bo ? 'bo' : ''} ${daBao ? 'xong' : ''}`}>
              <div className={`nd-dau ${tich && !daBao ? '' : 'khong-tich'}`}>
                {daBao ? <span className="nd-da"><DauTich /></span>
                  : tich && <label className="nd-tich"><input type="checkbox" checked={!bo} aria-label={t('Báo lần này · {ten}', { ten: x.ten })}
                    onChange={(ev) => onTich(x.id, ev.target.checked)} /></label>}
                <span className="nd-ten">{dich(x.ten)}</span>
                <span className="nd-hang2">
                  {x.chiTiet && <span className="nd-m tabular-nums">{bacNgan(dich(x.chiTiet))}</span>}
                  {x.lop && <span className="nd-m lop">{x.lop}{x.lopCu && <span className="cu"> {t('(lớp cũ)')}</span>}</span>}
                  {coTuyen && <span className="nd-m nd-lk-hep">{tuyen}</span>}
                </span>
                <span className="nd-phai">
                  {x.moi && !daBao && <span className="nd-moi">{t('mới')}</span>}
                  {bo && <span className="nd-o-lai">{t('ở lại việc')}</span>}
                  {daBao ? <span className="nd-da">{t('Đã báo {ngay}', { ngay: daBao })}</span>
                    : x.han && <span className="nd-han" title={ngayHan(x.han)}><span className="lb">{t('Hạn')}</span><ChipHan chuThuong loai="viec-van-hanh" han={x.han} /></span>}
                  {coTuyen && tuyen}
                </span>
              </div>
              {x.moTa && <div className="nd-mt"><ChuNhe chu={x.moTa} /></div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** LPB-2b (mockup v28 L2a / L2b): khối "Chuyển lớp · máy điền sẵn" — lớp cũ → mới · tuần bắt đầu · hướng · lý do, đọc thẳng từ lệnh (lệnh sửa thì đổi theo). */
function KhoiChuyenLop({ c }: { c: NonNullable<ViecBaoPh['chuyenLop']> }) {
  const ngayHan = useNgayHan();
  const huy = c.loai === 'huy' || c.lenhDaHuy;
  return (
    <div className="flex flex-col gap-1.5">
      <h3 className="m-0 text-[14px] font-bold">{huy ? t('Huỷ chuyển lớp · máy điền sẵn') : t('Chuyển lớp · máy điền sẵn')}</h3>
      <BoiCanh dong={[
        [t('Lớp'), c.lopCu || c.lopMoi ? <span className="font-normal"><span className="whitespace-nowrap">{c.lopCu?.code}</span>{c.lopMoi && <> → <b className="whitespace-nowrap font-semibold">{c.lopMoi.code}</b></>}{c.gvcnMoi ? ` · ${t('GVCN')} ${c.gvcnMoi}` : ''}{huy ? ` · ${t('đã huỷ')}` : ''}</span> : null],
        [t('Bắt đầu'), c.tuan ? <span className="font-normal"><b className="whitespace-nowrap font-semibold tabular-nums">{c.maTuan}</b> · {t('thứ Hai {ngay}', { ngay: ngayHan(c.tuan) })}</span> : null],
        [t('Hướng'), c.huong ? <span className="font-normal">{dich(c.huong)}</span> : null],
        [t('Lý do'), c.lyDo ? <span className="whitespace-pre-line font-normal">{c.lyDo}</span> : null],
      ]} />
    </div>
  );
}

/**
 * VAI-1 XM-2 (mockup v29 V4a): việc về Lead TVV / Head vì em chưa có TVV / TVV đã nghỉ — nói lý do + lối gán TVV ("›" = sang hồ sơ em, panel Bổ sung hồ sơ có ô TVV;
 * quyền gán do máy chủ chặn ở đường sửa hồ sơ sẵn có).
 */
function KhoiKhongTvv({ loai, studentId }: { loai: NonNullable<WorkItem['khongTvv']>; studentId: number }) {
  return (
    <div className="muc-pn flex flex-col gap-1.5">
      <DauMuc chu={loai === 'chua_co' ? t('HV chưa có TVV') : t('TVV của HV đã nghỉ')} />
      <BoiCanh dong={[[t('TVV'), <span className="font-normal"><span className="text-dim">{loai === 'chua_co' ? t('Chưa gán') : t('Đã nghỉ')}</span> · <Link className="link whitespace-nowrap"
        to={duongHoSoHocVien(studentId, { viec: 'bo-sung' })}>{t('Gán TVV cho HV ›')}</Link></span>]]} />
    </div>
  );
}

/** "0912 345 678" — chỉ để đọc (N126 ⑱: không nút gọi). */
const sdtDoc = (s: string) => s.replace(/\D/g, '').replace(/^(\d{4})(\d{3})(\d+)$/, '$1 $2 $3');
/** "10/12 · 09:00" từ `YYYY-MM-DD[ HH:MM]`. */
const ngayGioHop = (s: string | null, f: (d: string) => string) => (s ? `${f(s.slice(0, 10))}${s.length > 10 ? ` · ${s.slice(11, 16)}` : ''}` : t('chưa có ngày'));

/**
 * BÁO PH (UI-CV-TVV, mockup `thiet-ke/v5/tvv.html` panelBph; C15, T10, T15, T16, T21, T22) — TVV ghi kết quả báo phụ huynh sau lần xử lý vi phạm.
 * Bối cảnh chỉ đọc (lần xử lý · nội dung GVCN · PH + SĐT bấm gọi) · form 3 trường (Kết quả · Ngày · Ghi chú, nháp theo việc) · Lịch sử mọi lần ghi.
 * "Chưa liên hệ được" = một lần thử: việc vẫn mở, hạn giữ. Kết thúc ngoại lệ = ⋯ › Bỏ việc (lý do sẵn có). Lưu / Lưu · việc tiếp › — chỉ sang việc kế sau khi lưu xong.
 */
export function PanelBaoPhTvv({ it, onDong, onDaLam, onTiep, tenTiep, chiXem, nhung, quayLai, motNoiDung }: {
  it: WorkItem; onDong: () => void; onDaLam: () => void; onTiep: (() => void) | null; tenTiep?: string | null;
  /** N223: mở một nội dung từ thẻ ("Tuyến ›") — panel một nguồn, không khối Nội dung. */ motNoiDung?: boolean;
  /** N171 ⑪: mở từ lô ("Tuyến ›", N243) — ‹ về lô, đúng HV đang mở. */ quayLai?: { nhan: string; onClick: () => void; giu?: boolean };
  /** TUYEN-2 (mockup v27 T11a): nằm trong khay một em của panel nhiều em — không khung panel, nút Lưu cuối khay. */
  nhung?: boolean;
  /** GV-2 (mockup v22 G5): mở từ tab "Đang theo dõi" — dải "Bạn đang theo dõi · chỉ xem · Bỏ theo dõi" (bỏ xong thì đóng panel). */
  chiXem?: boolean;
}) {
  const { homNay } = useNgayNghiepVu();
  const hn = homNay ?? '';
  const ngayHan = useNgayHan();
  const { data: v, error, reload } = useApi<ViecBaoPh>(`/y-thuc/bao-ph/${it.viecId}`, [it.viecId]);
  /* GV-2 (N58): khối Phụ trách · Hạn · Theo dõi đầu thân panel — một GET song song; Meeting: thêm hai phần (một GET, chỉ khi là việc Meeting). */
  const gv = useGiaoViec('bao_ph', it.viecId);
  const baoDoi = useContext(BaoDoiViec);
  const khung = useKhungCua(gv.g);
  /* TUYEN-2: Trao đổi với PH sau Meeting = việc sau Meeting CX (có `phoiHopId`, không phải việc TVV sinh thẳng từ nguồn) — trước: mọi `phoiHopId` → Progress / Final mở nhầm "Meeting CX/GĐCN". */
  const laMeeting = v ? v.phoiHopId != null && !v.nguonTvv : it.group === 'phoi_hop_tvv';
  const meet = useMeeting(laMeeting ? v?.phoiHopId : null);
  /* N171 ⑪ (mockup v35 lẻ): việc TVV sinh từ nguồn (Progress · Final · Trao đổi gia đình) / Chuyển lớp có nút trạng thái → cùng khối với lô (Mô tả · Kết quả · Ngày gọi · Xong).
     Một GET lô với một id — chỉ khi đã biết là việc nguồn (việc vi phạm / tình hình / Meeting không gọi). */
  const laLo = !!v && !laMeeting && (!!v.nguonTvv || !!v.chuyenLop) && !!gv.g?.hoanThanh && !nhung;
  const { data: loEm, reload: reloadEm } = useApi<Record<number, EmLo>>(laLo ? `/y-thuc/bao-ph-lo?ids=${it.viecId}` : null, [it.viecId, laLo]);
  const emLo = laLo && it.viecId ? loEm?.[it.viecId] : undefined;
  /* N223 (mockup ①): mặc định tích mọi nội dung (một lần gọi PH báo hết) — bỏ tích nội dung chưa báo, nó ở lại việc. */
  const ndsMay = motNoiDung ? [] : v?.noiDung ?? [];
  const nds = v?.trangThai === 'xong' ? [] : ndsMay;   // N238: việc đã xong — máy chủ trả nội dung đã báo cùng lần (khối "đã báo", không ô tích)
  const nhieu = nds.length >= 2;
  const [khongTich, setKhongTich] = useState<ReadonlySet<number>>(new Set());
  const tich = nhieu ? nds.filter((x) => !khongTich.has(x.id)).map((x) => x.id) : [];
  const phanTich = nhieu && tich.length < nds.length ? `${tich.length}/${nds.length}` : null;
  /* Các thẻ vừa báo (máy chủ chỉ trả nội dung đang mở) — giữ để panel việc đã xong vẫn thấy đã báo những gì (mockup ③); Mở lại / Hoàn tác thì bỏ. */
  const [daBaoVua, setDaBaoNd] = useState<{ ds: NoiDung[]; ngay: string } | null>(null);
  const lanBao = v?.lan.filter((l) => l.ketQua === 'da_bao').at(-1);   // lần báo cuối — cùng lần máy chủ đọc nội dung
  const daBaoNd = daBaoVua ?? (v?.trangThai === 'xong' && ndsMay.length >= 2 ? { ds: ndsMay, ngay: ngayHan(lanBao?.ngay ?? hn) } : null);
  const ganDaBao = (xong: boolean | undefined, ngayBao?: string | null) => setDaBaoNd(xong && tich.length > 1 && tich.includes(it.viecId ?? 0) ? { ds: nds.filter((x) => tich.includes(x.id)), ngay: ngayHan(ngayBao ?? hn) } : null);
  const htDaGui = useRef<readonly number[]>([]);
  const [baoThieu, setBaoThieu] = useState(false);
  const oKq = useRef<HTMLTextAreaElement>(null);   // N280 ④: ô Hoàn thành bị chặn (thiếu Kết quả) → con trỏ vào đúng ô
  const [xemNd, setXemNd] = useState<NoiDung | null>(null);
  /* N279 ⑥: việc đổi mà CHƯA xong (trả lại / rút / báo một phần nội dung) → danh sách tải lại, không tô "✓" như Hoàn thành. Ngoài Công việc (không có danh sách) → đường cũ. */
  const doiChuaXong = () => { if (baoDoi && gv.g) baoDoi({ loai: 'bao_ph', id: gv.g.id, khan: !!gv.g.khan, han: gv.g.han, taiLai: true }); else onDaLam(); };
  const eLo = useEmBaoPh(it.viecId ?? 0, it.studentId, it.studentName, emLo, (doi, xg, nb) => {
    if (!doi) { reloadEm(); return; }
    if (xg !== undefined) ganDaBao(xg, nb);
    reload(); gv.reload(); if (xg === undefined || (xg && phanTich)) doiChuaXong(); else onDaLam();
    /* PR-25 (bấm thử): Mở lại → dòng danh sách + đầu panel bỏ "✓ / Hoàn thành" ngay (như panel nhóm — `PanelBaoPhNhieu`). */
    if (xg === false && gv.g) baoDoi?.({ loai: 'bao_ph', id: gv.g.id, khan: !!gv.g.khan, han: gv.g.han, moLai: true });
  }, nhieu ? { tich, tong: nds.length } : null);
  /* N280 ④ (chủ SP 19/12, XM-3): bỏ ô chọn "Kết quả · Đã báo PH" — xong = ô Hoàn thành; lần ghi vẫn là "Đã báo PH" (`viec_bao_ph_lan`). */
  const kq: KetQuaBaoPh = 'da_bao';
  /* PR-75: `null` = chưa gõ → ô hiện lần báo cuối (việc đã xong / mở lại vẫn đủ Ngày · Nội dung — K8), chưa báo lần nào thì hôm nay · trống. */
  const [ngayGo, setNgay] = useNhap<string | null>('ngay', null);
  const [chuGo, setGhiChu] = useNhap<string | null>('ghi-chu', null);
  /* N244: ảnh Nội dung gắn vào VIỆC Báo PH (`gv_bao_ph`), không vào từng lần ghi — tải ngay (không mất khi lỗi lưu); tự tải ảnh đã có khi mở form. */
  const anh = useAnhO({ ownerType: 'gv_bao_ph', ownerId: v?.id ?? null, khoi: 'noi_dung', tenO: t('Nội dung') });
  const xoaNhap = useXoaNhap();
  const [tt, setTt] = useState<TtLuu | null>(null);
  const [loi, setLoi] = useState<string | null>(null);
  const [daLuu, setDaLuu] = useState<{ luc: string; ngay: string; ghiChu: string } | null>(null);
  useEffect(() => { if (v?.trangThai === 'mo') setDaLuu(null); }, [v?.trangThai]);   // mở lại (✓ · Hoàn tác · nơi khác) → chân thôi ghi "Đã lưu · Việc xong"
  const [bo, setBo] = useState(false);
  const [dangKp, setDangKp] = useState(false);
  /* TL-2: dải "✓ Đã trả lại / Đã rút" + Hoàn tác 60 giây (T3a, T3c) · hộp "Trả lại cả lần xử lý" (T2b). */
  const [vua, setVua] = useState<{ chu: string; het: number; hoanTac: (() => Promise<void>) | null; rut?: boolean } | null>(null);
  const [hopCaLan, setHopCaLan] = useState(false);
  const toast = useToast();
  const lf = useLoiForm();
  /* X04 (audit 03/11): MỘT khoá cho mỗi ý định ghi — bấm Lưu lại sau lỗi mạng gửi cùng khoá (máy chủ đã lưu thì không ghi đôi); đổi nội dung → khoá mới. */
  const khoa = useRef<{ nd: string; k: string } | null>(null);

  /* N212: bước gộp mở từ khung Chuyển lớp không mang HV (`moBuocChung`, tuyến lô) → HV của chính việc; chưa tải thì không vẽ (không "· " thừa). */
  const em = it.studentName ? { id: it.studentId!, ten: it.studentName } : v ? { id: v.studentId, ten: v.ten } : null;
  /* N126 ⑰: một tên "Trao đổi với PH" + trao đổi về gì — từ dòng việc, không có (mở từ hồ sơ) thì từ máy chủ (`veGiBaoPh`, cùng hàm). */
  const ve = it.contextLabel ?? v?.ve ?? null;
  /* RC08 (H4, thay N171 "Gọi PH báo …"): một tên với nhóm ở danh sách (`NHAN_LOAI_VIEC`) + trao đổi về gì; bậc qua `bacNgan` như dòng danh sách. Tên HV ở dòng 2 (link hồ sơ). */
  const nhom = NHAN_LOAI_VIEC.bao_ph_yt;
  const loaiChung = [...new Set(ndsMay.length ? ndsMay.map((x) => x.ten) : daBaoVua?.ds.map((x) => x.ten) ?? it.noiDung?.nguon ?? [])];
  const tieuDe = laMeeting ? t('Meeting CX/GĐCN')
    : (it.noiDung && !motNoiDung) || nhieu || daBaoNd ? [nhom, loaiChung.length === 1 ? dich(loaiChung[0]) : null].filter(Boolean).join(' · ')   // N223 · N280 ②: nhiều nội dung cùng loại — tên loại; chi tiết ở thẻ
    : v?.chuyenLop ? [nhom, t('Chuyển lớp'), emLo?.lopCu && emLo.lopMoi ? `${emLo.lopCu} → ${emLo.lopMoi}` : null].filter(Boolean).join(' · ')
    : ve ? `${nhom} · ${bacNgan(ve.split(' · ').map((x) => dich(x)).join(' · '))}` : nhom;
  const xong = v?.trangThai === 'xong' || !!daLuu;
  /* NHẸ HƠN PR-2b (v23 P1 `.meta`, luật hạn): đầu panel ghi hạn "21/11/2026 · quá hạn n ngày" (chỗ DUY NHẤT trong panel có "quá hạn n ngày");
     khối Phụ trách · Hạn chỉ tô màu ngày. Hạn tạm dừng (chờ GV sửa) / việc đã đóng → không ghi. */
  /* TL-2 (N61, PTA chốt): Trả lại chỉ khi máy chủ cho (việc mở hoặc đã xong — N278 ③, phía TVV) + không đang chờ Head duyệt thu hồi + không mở từ tab theo dõi. */
  const traLaiDuoc = !!v?.coTheTraLai && !v.thuHoiCho && !chiXem;
  const dsMo = v?.traLai ?? [];
  const caLanMo = dsMo.find((y) => y.measureId != null) ?? null;
  const mucMenu = [
    ...(traLaiDuoc && !caLanMo && v?.measureId ? [{ key: 'tra-lai', nhan: t('Trả lại cả lần xử lý'), onChon: () => setHopCaLan(true) }] : []),
    ...(v?.coTheGhi && !bo && !laLo && !v.deNghiBo && (!nhieu || tich.length) ? [{ key: 'bo', nhan: v.boPhaiDeNghi ? t('Đề nghị bỏ…') : phanTich ? t('Bỏ {n} nội dung…', { n: phanTich }) : t('Bỏ việc…'), onChon: () => setBo(true) }] : []),
  ];
  const dau = {
    /* TUYEN-1 (mockup v27 khung base): hạn chỉ ở khối Phụ trách · Hạn — đầu panel không lặp ngày (còn chip khi khối không tải được). */
    ...dauViec({ em, lop: it.classCode, han: v && v.trangThai === 'mo' && !v.choGvSua && !gv.g ? <ChipHan chuThuong loai="viec-van-hanh" han={v.han} /> : null,
      ngCanh: emLo?.tuan ? t('Vào {tuan}', { tuan: emLo.tuan }) : null }),
    ghim: mucMenu.length ? <MenuDong giuMenu nhan={t('Thao tác phụ')} muc={mucMenu} lopNut={NUT_DONG} /> : null,   // A3-16: ⋯ cạnh ✕, không rơi dòng · NHẸ HƠN: cùng ô 36 × 36 với ✕
  };
  if (chiXem) dau.loai = `${t('Đang theo dõi')} · ${laMeeting ? t('Meeting CX/GĐCN') : t('Trao đổi với PH')}`;   // mockup G5: "Đang theo dõi · Trao đổi với PH"
  /* T3a: thẻ "Chờ GV sửa" cạnh tiêu đề (chữ + nền, không chỉ màu). */
  if (v?.choGvSua && v.trangThai === 'mo') (dau as { tieu?: ReactNode }).tieu = <>{bacDu(tieuDe)}<TheChoGv /></>;   // cùng chữ khung tự vẽ (`bacDu`)
  /* N223: "Tuyến ›" của một thẻ — panel nội dung đó (Tuyến · Nhật ký của nguồn), ‹ về việc. */
  if (xemNd) return (
    <PanelBaoPhTvv motNoiDung it={{ ...it, key: `bao-ph:${xemNd.id}`, viecId: xemNd.id, contextLabel: [xemNd.ten, xemNd.chiTiet].filter(Boolean).join(' · '), due: xemNd.han, noiDung: undefined, con: undefined }}
      onDaLam={onDaLam} onTiep={null} onDong={onDong} quayLai={{ nhan: t('Về việc'), giu: true, onClick: () => { setXemNd(null); reload(); gv.reload(); } }} />
  );
  if (error) return nhung ? <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /> : <KhungPanel hd="bao-ph" tieuDe={tieuDe} dau={dau} onDong={onDong} quayLai={quayLai}><ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /></KhungPanel>;
  if (!v) return nhung ? <Skeleton rows={4} /> : <KhungPanel hd="bao-ph" tieuDe={tieuDe} dau={dau} onDong={onDong} quayLai={quayLai}><div className="pt-3"><Skeleton rows={6} /></div></KhungPanel>;

  /* CV-2 (N100, N113): việc có nút trạng thái (`hoanThanh` máy chủ) — Kết quả / ghi chú + Đang làm ⇄ Hoàn thành ở khối đầu thay form Kết quả · Ngày · Nội dung cũ. */
  const moi = !!gv.g?.hoanThanh && !laMeeting;
  const sua = !!gv.g && v.coTheGhi && !moi;   // khối giao việc chưa có (đang tải / lỗi) → không form: ô Hoàn thành nằm trong khối đó
  const goc = daLuu ?? lanBao;
  const ngay = ngayGo ?? goc?.ngay ?? hn, ghiChu = chuGo ?? goc?.ghiChu ?? '';
  const daGo = sua && (ghiChu.trim() !== (goc?.ghiChu ?? '').trim() || ngay !== (goc?.ngay ?? hn));
  /* Y-THUC-V2 (chủ SP 11/11): một ô Nội dung cho mọi kết quả, bắt buộc (máy chủ cũng kiểm). */
  const loiO = [
    ...(!ghiChu.trim() ? [{ khoa: 'noi-dung', nhan: t('Nội dung'), lyDo: t('Ghi đã báo PH gì, PH nói gì') }] : []),
  ];
  /** Việc đang mở = Hoàn thành (đúng các nội dung đang tích); việc đã xong = lưu bản sửa của lần báo (việc vẫn xong, mọi nội dung báo cùng lần). */
  const luu = async (): Promise<boolean> => {
    lf.bam();
    const thieuTich = !xong && nhieu && !tich.length;
    if (thieuTich) setBaoThieu(true);
    if (thieuTich || loiO.length) return false;
    const ids = xong ? daBaoNd?.ds.map((x) => x.id) ?? [v.id] : nhieu ? tich : [v.id];
    setTt('dang'); setLoi(null);
    try {
      const nd = JSON.stringify([ids, kq, ngay || hn, ghiChu.trim()]);
      if (khoa.current?.nd !== nd) khoa.current = { nd, k: crypto.randomUUID() };
      await api.post('/y-thuc/bao-ph/ghi', { viecIds: ids, ketQua: kq, ngay: ngay || hn, ghiChu: ghiChu.trim() || null, khoa: khoa.current.k, xuLyLuc: v.xuLyLuc ?? undefined });
      khoa.current = null;
      const traNhap = xoaNhap(); setTt(null); lf.datLai(); setBaoThieu(false);
      setNgay((x) => (x === ngayGo ? null : x)); setGhiChu((x) => (x === chuGo ? null : x));   // gõ tiếp trong lúc gửi thì giữ
      const g0 = gv.g;
      if (ids.includes(v.id)) {
        setDaLuu({ luc: gioVnNay(), ngay: ngay || hn, ghiChu: ghiChu.trim() });
        if (g0?.hoanThanh) gv.dat({ ...g0, mo: false, hoanThanh: { ...g0.hoanThanh, xong: true } });   // ô đầu ✓ ngay, không chờ GET
      }
      if (xong) setDaBaoNd(null); else ganDaBao(true, ngay || hn);
      for (const k of KHOA_BAO_PH) invalidate(k);
      reload(); gv.reload(); if (!xong && phanTich) doiChuaXong(); else onDaLam();
      /* K5: Hoàn thành có Hoàn tác — cùng đường Mở lại của ô Hoàn thành (`hoanThanhGv`, nhanh: không chuông "mở lại"), đúng các nội dung vừa báo, trả lại chữ đã gõ. */
      const c = chiaTich(v.id, ids);
      if (g0 && !xong) toast.hoanTac([t('Hoàn thành'), laMeeting ? t('Meeting CX/GĐCN') : t('Trao đổi với PH'), nhieu ? t('{n} nội dung', { n: ids.length }) : null].filter(Boolean).join(' · '), () => {
        hoanThanhGv({ ...g0, id: c.id }, false, { nhanh: true, ...(c.khac.length && { cung: c.khac }) }).then(() => {
          traNhap(); setNgay(ngayGo); setGhiChu(chuGo); setDaLuu(null); setDaBaoNd(null);
          for (const k of KHOA_BAO_PH) invalidate(k); reload(); gv.reload(); doiChuaXong();
        }, (e: any) => toast.push('error', e?.message ?? t('Không lưu được')));
      }, { key: `ht:bao_ph:${g0.id}` });
      return true;
    } catch (e: any) { setTt('loi'); setLoi(e?.message ?? null); return false; }
  };
  const khoiPhuc = async () => {
    setDangKp(true);
    try { await khoiPhucBaoPh(v.id); toast.push('ok', t('Đã khôi phục')); reload(); onDaLam(); }
    catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); } finally { setDangKp(false); }
  };
  /* PR-75: Meeting chưa xong → "Việc tiếp ›" là nút phụ (như việc khác, `haNutPhu`) — nút chính ở chân không được là nút rời việc chưa ghi. */
  const nutTiep = onTiep && <button type="button" className={`btn ${!laLo && sua && !xong ? '' : 'btn-primary '}min-h-[44px] sm:min-h-0`} onClick={onTiep}>{tenTiep ? t('Việc kế: {ten}', { ten: tenTiep }) : t('Việc tiếp ›')}</button>;
  const chuDaLuu = daLuu && <span role="status" className={`font-semibold ${LOP_DA_LUU}`}>✓ {t('Đã lưu {gio} · Việc xong', { gio: daLuu.luc })}</span>;
  /* Chân chỉ vẽ khi có gì để hiện (việc còn mở, không Việc tiếp → không dải trống). */
  const chan = laLo ? emLo && !eLo.xong && emLo.coThe ? undefined : {
    huy: null, trai: !emLo ? null : eLo.xong ? <span role="status" className="font-semibold text-done">✓ {t('Đã báo PH')}</span>
      : emLo.coThe ? null : <span className="text-dim">{chiXemAi(gv.g)}</span>,
    chinh: eLo.xong && nutTiep ? nutTiep : undefined,
  } : moi ? nutTiep ? { huy: null, chinh: nutTiep } : undefined : sua ? {
    huy: null, daSua: daGo, conThieu: lf.conThieu(loiO),
    trai: tt === 'loi' ? <ChuLuu tt="loi" loi={loi} /> : tt === 'dang' ? <ChuLuu tt="dang" /> : daGo ? <ChuLuu tt="nhap" /> : chuDaLuu,
    /* N280 ④ (XM-3): xong CHỈ ở ô Hoàn thành — chân như việc khác: Đóng (đường ✕: gõ dở thì hỏi bỏ chữ) · Thử lại khi lỗi · Việc kế khi không có chữ chưa lưu. */
    phu: <NutDongPanel busy={tt === 'dang'} />,
    chinh: tt === 'loi'
      ? <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={() => void luu()}>{t('Thử lại')}</button>
      /* Việc đã xong: sửa Ngày / Nội dung thì lưu ở chân — ô Hoàn thành vẫn ✓. */
      : xong && daGo ? <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" disabled={tt === 'dang'} onClick={() => void luu()}>{t('Lưu')}</button>
      : (!daGo && nutTiep) || undefined,
  } : {
    huy: null, trai: chuDaLuu ?? <span className="text-slate-400">{v.nhanXuLy ?? (v.trangThai === 'xong' ? t('Việc đã xong · lịch sử giữ khi thu hồi') : v.trangThai === 'bo' ? t('Đã bỏ') : null)}</span>,
    phu: v.khoiPhucDuoc ? <button type="button" className="btn min-h-[44px] sm:min-h-0" disabled={dangKp} onClick={() => void khoiPhuc()}>{t('Khôi phục')}</button> : null,
    chinh: <button type="button" className="btn min-h-[44px] sm:min-h-0" onClick={onDong}>{t('Đóng')}</button>,
  };

  const ph = v.lienHe;
  /* Lịch sử: lần liên hệ + lần đổi người / hạn / theo dõi (GV-2: khối giao việc — gồm cả lần đổi hạn) + phần Meeting, mới nhất trước. */
  const phan = laMeeting ? meet.phan ?? [] : [];
  const lichSu = [
    ...v.lan.map((l) => ({ luc: l.luc, tieu: l.nhan, nguoi: l.nguoi, phu: [l.ngay !== l.luc.slice(0, 10) ? t('ngày {ngay}', { ngay: ngayHan(l.ngay) }) : null, l.ghiChu].filter(Boolean) as string[] })),
    ...dongLichSuGiao(gv.g, hn, laMeeting ? t('Trao đổi với PH') : undefined),
    ...phan.flatMap((g) => dongLichSuGiao(g, hn, g.meeting?.ten)),
  ].sort((a, b) => b.luc.localeCompare(a.luc));
  const daiDoi = () => { for (const k of KHOA_BAO_PH) invalidate(k); reload(); if (phanTich) doiChuaXong(); else onDaLam(); };
  /* TL-2: sau trả lại / rút / Hoàn tác — panel + khối giao việc (hạn tạm dừng / chạy lại) + danh sách đọc lại. */
  const sauTraLai = () => { reload(); gv.reload(); doiChuaXong(); };
  const traLai = async (body: { violationId: number } | { measureId: number }, lyDo: string) => {
    const r = await guiTraLai(body, lyDo);
    sauTraLai();
    const ten = r.phuTrach.map((x) => x.ten).filter(Boolean).join(', ') || t('GV');
    setVua({ chu: t('Đã trả lại cho {ten}', { ten }), het: Date.now() + HOAN_TAC_MS, hoanTac: async () => { await hoanTacTraLai(r.id); setVua(null); sauTraLai(); toast.push('ok', t('Đã hoàn tác')); } });
  };
  /* T3c: Rút một bấm + Hoàn tác (60 giây). Máy chủ không có "bỏ rút" → Hoàn tác = trả lại lần nữa cùng lý do.
     ponytail: đó là yêu cầu MỚI (hạn sửa tính từ hôm nay, lịch sử ghi rút rồi trả lại) — thêm đường bỏ rút ở máy chủ nếu chủ SP muốn giữ hạn cũ. */
  const rut = async (y: TraLaiMo) => {
    await rutTraLai(y.id);
    sauTraLai();
    setVua({ chu: t('Đã rút · hạn Trao đổi với PH {ngay} chạy lại', { ngay: ngayHan(v.han) }), rut: true, het: Date.now() + HOAN_TAC_MS, hoanTac: async () => {
      await guiTraLai(y.violationId ? { violationId: y.violationId } : { measureId: y.measureId! }, y.lyDo); setVua(null); sauTraLai();
    } });
  };
  const dsVp = v.boiCanh.viPham.length > 0 ? <DsViPhamBaoPh viPham={v.boiCanh.viPham} mo={dsMo} coTheTraLai={traLaiDuoc && !caLanMo} hn={hn}
    onTraLai={(vid, lyDo) => traLai({ violationId: vid }, lyDo)} /> : null;
  /* PTA rà #2428: bối cảnh máy điền (nội dung nguồn · ghi chú GVCN) là "Mô tả việc con" mặc định — không khối Máy điền sẵn riêng. */
  /* N174: việc vi phạm → khung Mô tả lập sẵn của máy chủ (`moTaViPham`: em · vi phạm · bậc · lần thứ · GV ghi · ghi chú GVCN). */
  const moTaMd = nhieu || daBaoNd ? '' : moi && v.boiCanh.viPham.length > 0 ? v.boiCanh.noiDung : moi ? [v.nguonTvv ? v.boiCanh.noiDung : null, v.tinhHinhId == null && !laMeeting && v.boiCanh.ghiChu ? `**GVCN:** ${v.boiCanh.ghiChu}` : null].filter(Boolean).join('\n') || null : null;
  /* PTA rà #2428: việc con kiểu mới — phụ huynh gọn một dòng ngay dưới Mô tả việc con. N126 ⑱ (chủ SP): bỏ nút / icon gọi PH — số là chữ. */
  /* Chủ SP 03/12: việc con SOS không dòng Phụ huynh / SĐT (hồ sơ HV vẫn có). */
  const conSos = !!gv.g?.viecChinh;
  const phGon = HIEN_PH && moi && !conSos && (ph.ten || ph.sdt) ? (
    <p className="m-0 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-dim">{t('Phụ huynh')}
      {ph.ten && <b className="font-semibold text-[color:var(--text)]">{ph.ten}{ph.quanHe ? ` (${ph.quanHe})` : ''}</b>}
      {ph.sdt && <span className="tabular-nums text-[color:var(--text)]">{sdtDoc(ph.sdt)}</span>}
    </p>
  ) : null;
  /* N223: khối Nội dung — panel lô-lẻ (Xong) và panel việc kiểu mới (Đang làm ⇄ Hoàn thành) dùng chung; ô tích chỉ khi bấm Xong được. */
  const coTheXong = laLo ? !!emLo?.coThe && !eLo.xong : laMeeting ? sua && !xong : moi && !!gv.g?.hoanThanh?.coThe && !gv.g.hoanThanh.xong;
  const khoiNd = nhieu || (daBaoNd && v.trangThai === 'xong') ? (
    <KhoiNoiDung ds={nhieu ? nds : daBaoNd!.ds} khongTich={khongTich} tich={nhieu && coTheXong} daBao={nhieu ? null : daBaoNd!.ngay}
      onTich={(id, co) => setKhongTich((s0) => { const n = new Set(s0); if (co) n.delete(id); else n.add(id); return n; })} onTuyen={setXemNd} />
  ) : null;
  /* PR-75: khối này giữ ô Hoàn thành — tải lỗi thì nói lỗi + Thử lại, không để form trơ không nút lưu. */
  const khoi = !gv.g ? (gv.error ? <ErrorState message={gv.error.message} hint={gv.error.hint} status={gv.error.status} onRetry={gv.reload} /> : <Skeleton rows={3} />) : (laLo
    ? <>
      <KhoiGiaoViec tenHv={it.studentName} g={gv.g} dat={gv.dat} reload={gv.reload} onDaDoi={daiDoi} anChu noiChinh
        oHt={emLo ? <DauEmBaoPh e={eLo} ten={it.studentName} coThe={emLo.coThe} bo={emLo.trangThai === 'bo'} nhan onChan={() => { setBaoThieu(true); oKq.current?.focus(); }} /> : null} />
      {emLo ? <ThanEmBaoPh le baoThieu={baoThieu} oRef={oKq} e={eLo} nhanMoTa={gv.g?.viecChinh?.moTa || gv.g?.viecChinh?.coTheSua ? t('Mô tả việc con') : undefined} em={emLo} ten={it.studentName} nguon={emLo.lopMoi ? t('Chuyển lớp') : dich(ve?.split(' · ')[0] ?? '')} viecId={v.id}
        goiY={emLo.lopMoi ? t('PH đã nắm lịch lớp mới chưa, hỏi gì') : t('PH nói gì, hẹn gì, cần trung tâm làm gì')} onDaBo={() => { reloadEm(); reload(); onDaLam(); }}
        noiDung={khoiNd ?? undefined} /> : <Skeleton rows={3} />}
    </>
    : <KhoiGiaoViec tenHv={it.studentName} moTaMacDinh={moTaMd} sauMoTa={phGon} g={gv.g} dat={gv.dat} reload={gv.reload} onDaDoi={daiDoi} gon={laMeeting} anTheoDoi={laMeeting}
      /* Việc đã xong → nút chung của khối (✓ · bấm để mở lại), không ô ○ này. */
      oHt={sua && !xong ? <>
        <button type="button" className="nut-ht" aria-pressed={false} aria-disabled={tt === 'dang' || undefined} title={t('Bấm khi xong việc')}
          onClick={() => void luu()}><i aria-hidden className="vong" />{phanTich && tich.length ? t('Hoàn thành · {n} nội dung', { n: phanTich }) : t('Hoàn thành')}</button>
        {baoThieu && nhieu && !tich.length && <span role="alert" className="kgv-con chan">{t('Tích nội dung đã báo')}</span>}
      </> : undefined}
      sauDau={khoiNd} chuHt={tich.length > 1 ? t('{n} nội dung', { n: tich.length }) : undefined} phanHt={tich.length ? phanTich : null} thieuHt={nhieu && !tich.length ? t('Tích nội dung đã báo') : null}
      thaoTac={{ ...thaoTacChung, hoanThanh: async (g, xong, nhanh) => {
        /* N223: nội dung đã tích; Hoàn tác / Mở lại: đúng các nội dung vừa báo (đã rời danh sách nội dung). Bỏ tích nội dung đầu → gọi nội dung tích đầu, Kết quả lấy từ việc này. */
        /* Hoàn tác trên toast (`nhanh`) = đúng lần vừa bấm; Mở lại (cả khi mở từ Lưu trữ) = mọi nội dung báo cùng lần. */
        const ds = nhanh ? htDaGui.current : xong ? tich : daBaoNd?.ds.map((x) => x.id) ?? [];
        const c = chiaTich(g.id, ds);
        const r = c.id === g.id ? await hoanThanhGv(g, xong, { ...(c.khac.length && { cung: c.khac }), ...(nhanh && { nhanh, ...(xong && lanBao && { ngay: lanBao.ngay }) }) })   // danh sách: T8 tải lại khi đóng panel (`lamMoiGiaoViec` sau Hoàn thành)
          : (await api.post(`/giao-viec/bao_ph/${c.id}/hoan-thanh`, { xong, ...(xong && { ngay: hn }), ...(c.khac.length && { cung: c.khac }), ketQuaTu: c.ketQuaTu, ...(nhanh && { nhanh }) }), g);
        htDaGui.current = ds; if (!xong) setDaLuu(null);
        if (!r.daCo) ganDaBao(xong && c.id === g.id);
        if (ds.length) { for (const k of KHOA_BAO_PH) invalidate(k); reload(); }
        return r;
      } }} />);
  const than = (
      <div className={`relative flex flex-col gap-4 ${nhung ? '' : 'pt-4'}`}>
        {chiXem && gv.g && !nhung && <DaiChiXem g={gv.g} onBo={onDong} />}
        {vua && <DaiDaLam chu={vua.rut && v?.trangThai === 'xong' ? t('Đã rút · việc về đã xong') : vua.chu} het={vua.het} onHet={() => setVua(null)} onHoanTac={vua.hoanTac} />}
        {dsMo.map((y) => <DaiChoGvSua key={y.id} y={y} hn={hn} onRut={v.coTheTraLai && !chiXem ? () => rut(y) : null}
          moTa={y.measureId ? t('Cả lần xử lý') : t('1 vi phạm')} />)}
        {hopCaLan && v.measureId && (
          <HopNho nhan={t('Trả lại cả lần xử lý')} tren="top-4" onDong={() => setHopCaLan(false)}>
            <div className="grid">
              <div className="flex items-start gap-3 border-b px-4 py-3" style={{ borderColor: 'var(--line)' }}>
                <div className="grid min-w-0 flex-1 gap-0.5">
                  <b className="text-[14px] font-bold">{t('Trả lại cả lần xử lý')}</b>
                  <span className="text-[13px] text-dim">{[bacNgan(v.nhan), v.ten, v.nhanTraLai && t('về {ten}', { ten: v.nhanTraLai })].filter(Boolean).join(' · ')}</span>
                </div>
                <button type="button" className={NUT_DONG} aria-label={t('Đóng')} onClick={() => setHopCaLan(false)}>✕</button>
              </div>
              <div className="px-4 py-3">
                <KhoiTraLai khoa={`ca-lan-${v.measureId}`} nhan={t('Lý do')} goiY={t('Ghi rõ cần GVCN sửa gì — PH sẽ hỏi')} veAi={null} hn={hn} onHuy={() => setHopCaLan(false)}
                  onGui={async (lyDo) => { await traLai({ measureId: v.measureId! }, lyDo); setHopCaLan(false); }} />
              </div>
            </div>
          </HopNho>
        )}
        {/* NHẸ HƠN PR-2b (chủ SP 22/11 mục 6.4): Theo dõi chung của việc Meeting lên đầu, trước các phần. */}
        {laMeeting && gv.g && meet.phan && <DongTheoDoi rieng ds={[...meet.phan, gv.g]} reload={() => { gv.reload(); meet.reload(); }}
          dat={(ds) => { meet.dat(ds.filter((x) => x.loai === 'meeting')); const b = ds.find((x) => x.loai === 'bao_ph'); if (b) gv.dat(b); }} />}
        {/* GV-2 (mockup v22 G1 / G8b): khối ba dòng ĐẦU thân panel. Meeting: hai phần (Xếp lịch họp · Kết quả meeting) trước, rồi phần "Trao đổi với PH" của TVV. */}
        {laMeeting ? <>
          {phan.map((g) => <PhanMeeting key={g.id} g={g} dat={(x) => meet.dat(phan.map((y) => (y.id === x.id ? x : y)))} reload={meet.reload} />)}
          <h3 className="m-0 -mb-1 flex items-center gap-2 text-[14px] font-bold">{t('Trao đổi với PH')}</h3>
          {khoi}
          {/* PR-38c (N251 mục 10): Meeting cũng có Tuyến của lượt (cùng `v.tuyen` của GET panel, 0 request thêm). */}
          {!khoiNd && <TuyenViec g={gv.g} tuyen={v.tuyen} anCha />}
        </> : <>{khoi}
          {/* TUYEN-1 (mockup v27 T3): khối Tuyến ngay dưới khối việc — thay dòng tóm lần xử lý (`TomLanXuLy`). Meeting: TUYEN-2. */}
          {/* TUYEN-1 (mockup v27 T3): danh sách vi phạm (bấm xem · Trả lại từng vi phạm) nằm trong bước "GV ghi n vi phạm" của Tuyến — bấm bước là mở. */}
          {/* N212: Trao đổi với PH của khung Chuyển lớp → Tuyến của VIỆC CHÍNH (bước này nhấn), như mọi việc con. */}
          {gv.g && khung ? <TuyenViecChinh cha={khung} dang={laBuocCua(gv.g)} chau={{ loai: gv.g.loai, id: gv.g.id, ds: gv.g.viecCon ?? [] }} />
            : khoiNd ? null   // N223 (mockup ①) · N280 ①: nhiều nội dung (cả đã báo) — Tuyến từng nội dung ở link "Tuyến ›" của thẻ
            : <TuyenViec g={gv.g} tuyen={v.tuyen} anCha moSan={guiCoNoiDung} thanRieng={(b) => (b.khoa === 'ghi' && dsVp ? dsVp : null)} />}
        </>}
        {v.thuHoiCho && (
          <div role="status" className="flex flex-col gap-1 rounded-lg border border-soon-line bg-soon-bg px-3.5 py-2.5 text-sm">
            <span><b className="text-slate-100">{t('GVCN đang xin thu hồi {nhan}', { nhan: v.nhan })}</b> · {t('chờ Head duyệt.')}</span>
            <span className="text-slate-300">{t('Đã giữ ở lịch sử · không cần làm gì.')}</span>
          </div>
        )}
        {/* TINH-HINH (mockup v20 C2): GV báo tình hình — đọc nội dung GV gửi trước khi báo PH. */}
        {/* NHẸ HƠN PR-2b (PTA rà #1999): không có nội dung thì không vẽ (trước: Meeting hiện mỗi tên + giờ); Meeting có nhãn "Nội dung gửi TVV". */}
        {/* TUYEN-1 (mockup v27 T7a): nội dung GV gửi nằm ở bước "GV gửi tình hình" của Tuyến (mở sẵn) — hộp riêng chỉ khi Tuyến không có phần đó. */}
        {(v.tinhHinhId != null || laMeeting) && v.boiCanh.noiDung && (laMeeting || !v.tuyen?.buoc.some(guiCoNoiDung)) && (
          <div className="grid gap-1.5 rounded-[10px] border px-4 py-3" style={{ borderColor: 'var(--line)', background: 'var(--surface-2)' }}>
            <span className="flex flex-wrap items-center gap-2 text-[13px] text-slate-400">{laMeeting ? <span className="font-semibold">{t('Nội dung gửi TVV')}</span> : <TheLoai loai="th" />}
              {v.boiCanh.nguoiLuu && <b className="font-semibold text-slate-200">{v.boiCanh.nguoiLuu}</b>}{v.boiCanh.luuLuc && <span className="tabular-nums">{lucVn(v.boiCanh.luuLuc)}</span>}</span>
            <span className="whitespace-pre-line break-words text-sm leading-relaxed text-slate-100"><ChuNhe chu={v.boiCanh.noiDung} /></span>
          </div>
        )}
        {/* NHẸ HƠN PR-6 (v23 P1): một dòng tóm in đậm chỗ chính, thay dải ①②③ (trạng thái / hạn đã ở đầu panel + khối Hạn). */}
        {v.tinhHinhId == null && !laMeeting && !v.tuyen && <TomLanXuLy ngayVp={v.boiCanh.viPham.map((x) => x.ngay)} gvcn={v.boiCanh.nguoiLuu ?? null} nhan={bacNgan(v.nhan)}
          ngayXl={v.boiCanh.ngayLam ?? v.boiCanh.luuLuc ?? null} choHead={v.choQlDuyet ? { han: v.choQlDuyet.han ?? null } : undefined} />}
        {/* TL-2 (mockup v22 T1 / T6b / T8b): vi phạm = dòng bấm được, chi tiết ngay dưới dòng + "Trả lại" (phía TVV). */}
        {v.boiCanh.viPham.length > 0 && !(v.tuyen && !laMeeting && v.tuyen.buoc.some((b) => b.khoa === 'ghi')) && <DsViPhamBaoPh viPham={v.boiCanh.viPham} mo={dsMo} coTheTraLai={traLaiDuoc && !caLanMo} hn={hn}
          onTraLai={(vid, lyDo) => traLai({ violationId: vid }, lyDo)} />}
        {it.khongTvv && it.studentId != null && <KhoiKhongTvv loai={it.khongTvv} studentId={it.studentId} />}
        {v.chuyenLop && !laLo && <KhoiChuyenLop c={v.chuyenLop} />}
        {/* PTA 30/11 (kiểm kê 2 Q3): lần đổi / huỷ lịch họp gần nhất. CV-M2: bỏ "Báo lại PH" — mở lại bằng nút trạng thái (CV-2). */}
        {v.lichHop && <BoiCanh dong={[[t('Lịch họp'), <span className="flex flex-wrap items-center gap-x-2 gap-y-1 font-normal">
          <span>{v.lichHop.loai === 'huy' ? [t('Huỷ họp'), v.lichHop.lyDo].filter(Boolean).join(' · ') : v.lichHop.loai === 'khoi_phuc' ? t('Khôi phục họp')
            : <>{ngayGioHop(v.lichHop.cu, ngayHan)} → <b className="font-semibold">{ngayGioHop(v.lichHop.moi, ngayHan)}</b></>}</span>
          <span className="text-[13px] text-dim">{[v.lichHop.nguoi, lucVn(v.lichHop.luc)].filter(Boolean).join(' · ')}</span>
        </span>]]} />}
        {/* UI-1 (mockup U10 K5): mỗi trường một hàng — không nối "a · b · c". */}
        {moi ? null : <BoiCanh dong={[
          /* TUYEN-2 (mockup v27 T11a / T11b): nội dung máy điền theo nguồn (lượt · Overall · kỹ năng trượt · Case / điểm từng môn). */
          [t('Máy điền sẵn'), v.nguonTvv && v.boiCanh.noiDung ? <span className="whitespace-pre-line font-normal"><ChuNhe chu={v.boiCanh.noiDung} /></span> : null],
          [t('Ghi chú GVCN'), v.tinhHinhId == null && !laMeeting && v.boiCanh.ghiChu ? <span className="font-normal">
            <ChuDich chu={v.boiCanh.ghiChu} nguon={v.boiCanh.xuLyId ? { bang: 'discipline_measures', id: v.boiCanh.xuLyId, cot: 'note' } : null} /></span> : null],
          /* NHẸ HƠN PR-2b (v23 P1 `.ph`): MỘT dòng "Phụ huynh  Tên (mẹ) · số" — dữ liệu sẵn trong GET panel, không thêm câu; thiếu tên thì chỉ số. N126 ⑱: không nút gọi. */
          [t('Phụ huynh'), HIEN_PH && !conSos && (ph.ten || ph.sdt) ? <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {ph.ten && <b className="font-semibold">{ph.ten}{ph.quanHe ? ` (${ph.quanHe})` : ''}</b>}
            {ph.sdt && <span className="tabular-nums">{sdtDoc(ph.sdt)}</span>}
          </span> : null],
        ]} />}
        {!laLo && v.deNghiBo && v.phoiHopId && <TheChoBoBaoPh phoiHopId={v.phoiHopId} dn={v.deNghiBo} />}
        {bo && (() => {
          if (v.boPhaiDeNghi && v.phoiHopId) return <BoViec id={v.id} deNghi={v.phoiHopId} onDong={() => setBo(false)} onDaBo={() => { setBo(false); lamMoiDeNghi(); }} />;
          const c = chiaTich(v.id, tich);   // N223 [XM-4]: chỉ nội dung đang tích (tích hết = cả việc)
          return <BoViec id={c.id} ids={c.khac} tieuDe={phanTich ? t('Bỏ {n} nội dung · chọn lý do', { n: phanTich }) : undefined} onDong={() => setBo(false)} onDaBo={() => {
            setBo(false); xoaNhap(); reload(); onDaLam();
            toast.hoanTac(phanTich ? t('Đã bỏ {n} nội dung', { n: phanTich }) : t('Đã bỏ việc này'), () => {
              khoiPhucBaoPh(c.id, c.khac).then(() => { reload(); onDaLam(); }, (e: any) => toast.push('error', e?.message ?? t('Không lưu được')));
            }, { key: `bao-ph-bo:${c.id}` });
          }} />;
        })()}
        {sua && (
          <>
            <Truong nhan={t('Ngày')}><div className="max-w-[220px]"><ONgay kieu="ngay" value={ngay} onChange={setNgay} toiDa={hn} /></div></Truong>
            <Truong nhan={t('Nội dung')} batBuoc loi={lf.loiCua(loiO, 'noi-dung')}>
              <div data-hd="p-bao-ph-kq" className="contents"><OSoan anh={{ o: anh, coTheGo: () => v.coTheGhi }} toiDa={TRAN_CHU_DAI} id={lf.oId('noi-dung')} invalid={!!lf.loiCua(loiO, 'noi-dung')} onBlur={lf.roi('noi-dung')} ariaLabel={t('Nội dung')} value={ghiChu} placeholder={t('Đã báo PH gì, PH nói gì, hẹn gì')} onChange={setGhiChu} /></div>
            </Truong>
          </>
        )}
        {gv.g && <MucViecCon g={gv.g} onDoi={gv.reload} coTuyen={!!v.tuyen || !!khung} />}
        {/* GD-4c (H4): một kiểu lịch sử — "Lịch sử · n"; chưa có lần ghi thì không vẽ (lời 40). Chủ SP 22/11 ý 12: luôn gập sẵn. */}
        <BinhLuanViec loai="bao_ph" id={gv.g?.id} />
        <LichSuGap menu muc so={lichSu.length || null} tieuDe={t('Nhật ký')} phu={t('Người giao · Theo dõi · Lịch sử')}>
          <DsLichSu dong={lichSu.map((l, i) => ({ key: i, gio: lucVn(l.luc), ai: l.nguoi, viec: l.tieu, phu: l.phu }))} />
        </LichSuGap>
      </div>
  );
  /* TUYEN-2: trong khay — trạng thái lưu + nút chính cuối khay (Đóng panel / việc tiếp ở chân panel nhiều em). */
  if (nhung) return (
    <div className="grid gap-3">
      {than}
      {/* TUYEN-3: nhúng chỉ xem (panel Đang theo dõi) — chân là của panel ngoài. */}
      {!chiXem && (chan?.trai || chan?.chinh) && <div className="flex flex-wrap items-center gap-2 border-t pt-3" style={{ borderColor: 'var(--line)' }}>
        <span className="min-w-0 flex-1 text-sm">{chan.trai}</span>{chan.chinh}</div>}
    </div>
  );
  return (
    <KhungPanel hd="bao-ph" tieuDe={tieuDe} dau={dau} onDong={onDong} chan={chan} quayLai={quayLai}
      quyChe={sua && !xong ? (v.choGvSua && v.trangThai === 'mo' ? { chu: t('Hạn tạm dừng khi chờ GV · GV gửi lại → hạn mới 5 ngày') } : quyCheBaoPhTvv(false, v.han ? ngayHan(v.han) : null)) : null}>
      {than}
    </KhungPanel>
  );
}

/** N191: dòng "Đang đổi từ … · Giữ lựa chọn cũ" (Bước tiếp — panel Thi thật + panel Bước tiếp): một dòng nếu vừa; hẹp thì nút xuống dòng, thẳng mép trái. */
export function DongDangDoi({ tu, onGiu }: { tu: string; onGiu: () => void }) {
  return (
    <p className="m-0 flex flex-wrap items-center gap-x-3 text-[13px] text-slate-300">
      <span>{t('Đang đổi từ: {chon}', { chon: tu })}</span>
      <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold sm:min-h-0" onClick={onGiu}>{t('Giữ lựa chọn cũ')}</button>
    </p>
  );
}

/**
 * NHÓM NÚT RADIO (mockup V5 `.lua-chon`, bảng mẫu mục 7): radio thật (↑ ↓ đổi), mục chọn viền + nền nhấn; `disabled` = bước chưa mở.
 * Dùng chung panel Trao đổi với PH (Kết quả) và Sau thi (Bước tiếp, Lớp).
 */
/* Ô radio ẩn phủ cả nút đoạn — inline vì luật chung `input[type='radio']` (index.css: position relative, 16 px) thắng lớp Tailwind, đẩy chữ lệch phải (N191). */
const O_AN = { position: 'absolute', inset: 0, width: '100%', height: '100%' } as const;
export function LuaChonRadio<K extends string>({ ten, nhan, muc, value, onChange, disabled, khungRo, deu, doan }: {
  ten: string; nhan: string; muc: readonly (readonly [K, string])[]; value: K | null; onChange: (k: K) => void; disabled?: boolean;
  /** Chủ SP 18/11 (Bước tiếp #1839) "khung rõ": ô nền surface-2 + viền mạnh, ô đang chọn nền nhấn nhạt. Mặc định giữ kiểu cũ. */
  khungRo?: boolean;
  /** TL-2 (mockup v22 T4a `.cach.ba` / T8a): các ô đều bề ngang một hàng; < 640 px xếp dọc, mỗi ô ≥ 44 px. */
  deu?: boolean;
  /** NHẸ HƠN PR-2b (v23 P1 `.doan`): nút đoạn liền (lớp `.doan` sẵn có) — vẫn là radio thật (mũi tên, Tab, trình đọc màn hình), ô radio ẩn. */
  doan?: boolean;
}) {
  /* N191 (chủ SP 10/12 "3 ô cân chỉnh lại"): `doan` + `deu` = đoạn hết bề ngang, ô đều nhau, cao bằng ô nhập (40; 44 ở < 640), vạch ngăn 1 px;
     ô chọn = nền nhấn phủ kín + viền trong 1 px bo theo khung + chữ đậm (như BoLocDoan thường "Cách xử lý") — không gạch đáy. */
  if (doan && deu) return (
    <div className={`grid h-10 w-full grid-flow-col overflow-hidden rounded-lg border [grid-auto-columns:minmax(0,1fr)] max-sm:h-11 ${disabled ? 'cursor-not-allowed opacity-[.45]' : ''}`} role="radiogroup" aria-label={nhan} style={{ borderColor: 'var(--o-nhap-vien)' }}>
      {muc.map(([k, chu], i) => (
        <label key={k} className={`relative flex min-w-0 items-center justify-center whitespace-nowrap px-2 text-sm max-sm:px-1 max-sm:text-[13px] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-[color:var(--accent)] ${i ? 'border-l' : ''} ${i === 0 ? 'rounded-l-[7px]' : ''} ${i === muc.length - 1 ? 'rounded-r-[7px]' : ''} ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'} ${value === k ? 'bg-[color:color-mix(in_srgb,var(--accent)_22%,transparent)] font-bold text-[color:var(--text)] shadow-[inset_0_0_0_1px_var(--accent)]' : `font-medium text-dim ${disabled ? '' : 'hover:text-[color:var(--text)]'}`}`}
          style={{ borderColor: 'var(--line-strong)' }}>
          <input type="radio" name={ten} checked={value === k} disabled={disabled} onChange={() => onChange(k)} className="pointer-events-none m-0 appearance-none opacity-0" style={O_AN} />{chu}
        </label>
      ))}
    </div>
  );
  if (doan) return (
    <div className={`doan max-w-full ${disabled ? 'cursor-not-allowed opacity-[.45]' : ''}`} role="radiogroup" aria-label={nhan}>
      {muc.map(([k, chu]) => (
        <label key={k} className={`relative inline-flex items-center justify-center whitespace-nowrap px-3 text-sm has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-[color:var(--accent)] max-sm:flex-1 [&+label]:border-l ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'} ${value === k ? 'font-bold text-[color:var(--text)]' : 'font-medium text-dim'}`}
          style={{ borderColor: 'var(--line-strong)', ...(value === k ? { background: 'var(--accent-soft)', boxShadow: 'inset 0 -2px 0 var(--accent)' } : null) }}>
          <input type="radio" name={ten} checked={value === k} disabled={disabled} onChange={() => onChange(k)} className="pointer-events-none m-0 appearance-none opacity-0" style={O_AN} />{chu}
        </label>
      ))}
    </div>
  );
  return (
    <div className={deu ? 'grid gap-2 sm:auto-cols-fr sm:grid-flow-col' : 'flex flex-wrap gap-2'} role="radiogroup" aria-label={nhan}>
      {muc.map(([k, chu]) => (
        <label key={k} className={`inline-flex h-10 items-center gap-2 rounded-lg border px-3.5 text-sm max-sm:min-h-[44px] ${disabled ? 'cursor-not-allowed opacity-[.45]' : 'cursor-pointer'} ${value === k ? 'font-semibold text-[color:var(--accent)] shadow-[inset_0_0_0_1px_var(--accent)]' : ''}`}
          style={value === k ? { borderColor: 'var(--accent)', background: 'var(--accent-soft)' } : khungRo ? { borderColor: 'var(--line-strong)', background: 'var(--surface-2)' } : { borderColor: 'var(--o-nhap-vien)' }}>
          <input type="radio" name={ten} checked={value === k} disabled={disabled} onChange={() => onChange(k)} className="accent-[color:var(--accent)]" />{chu}
        </label>
      ))}
    </div>
  );
}
