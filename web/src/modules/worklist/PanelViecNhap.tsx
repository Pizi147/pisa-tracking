import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ApiError, api, invalidate } from '../../lib/api.ts';
import { nhoBanXem, useApi } from '../../lib/useApi.ts';
import { useSession } from '../../lib/session.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { BaoCha, KhungPanel } from '../../ui/KhungPanel.tsx';
import { NoiTren } from '../../ui/NoiTren.tsx';
import { useDienThoai } from '../../ui/TheDong.tsx';
import { ChonNguoi, type NguoiTrongDs, type TimXa } from '../../ui/PeoplePicker.tsx';
import { ONgay } from '../../ui/ONgay.tsx';
import { OSoan } from '../../ui/ChuDinhDang.tsx';
import { laTepDong, useAnhO, type TepO } from '../../ui/HangAnh.tsx';
import { useLoiForm } from '../../ui/loiForm.tsx';
import { TepCho, loiChonTep, taiTepCho, type TepChoMuc } from '../../ui/TepCho.tsx';
import { IconCanhBao, IconKhan, IconMoRong } from '../../ui/BieuTuong.tsx';
import { useBamNgoai } from '../../ui/useBamNgoai.ts';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { HOP_DON_VI_BAT, TRAN_CHU_DAI, cacLan, daQuaHan, moiKhoaGui, type HanLap, type LichLap, type NguoiChon } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import { AnhNguoi } from '../../ui/AnhNguoi.tsx';
import { NganViecVanHanh, useTimNguoi } from './MgmtTasksPage.tsx';
import { ChuHanThat, HaiDongLap, OHanLap, hanGui, hanLoi, hanTu, hanTuNgay, lapTu, lichLoi, lichTu, thuNgayGio, type HanNhap, type LanToi, type LapNhap } from './LapLai.tsx';
import { PanelViecLap, type ChiTietKhung } from './PanelViecLap.tsx';
import { ChipHangMuc, type Noi, type NhomViec } from './NhomViec.tsx';
import { phuHv } from '../classes/TenEm.tsx';

/**
 * N226 (mockup v39 `viec-tay.html` a0–a5 · 01-thiet-ke 6.1–6.3): "+ Task" › "Việc tuỳ chỉnh" (N458) = PANEL VIỆC ở trạng thái NHÁP — cùng khối, cùng thứ tự với panel đã giao
 * (tên · Phụ trách · Theo dõi · Hạn · Khẩn · Hạng mục · Mô tả 📎 · Liên quan · Lặp lại · Việc con). Giao việc = MỘT `POST /mgmt-tasks` (việc con đi
 * cùng `viecCon`, một giao dịch) → panel chuyển sang đã giao TẠI CHỖ (`NganViecVanHanh`, đọc bản máy chủ vừa trả — không GET thêm).
 * Mở panel: 0 request (ô người / HV / lớp / Hạng mục chỉ gọi khi gõ / mở).
 */
/* PR-03 (K3-21): `onGiao` của trang = mở việc vừa giao qua `?viec=mgmt:<id>` (tải lại vẫn còn panel); vắng → chuyển tại chỗ như cũ. */
export function PanelViecNhap({ onGiao, ...props }: { onDong: () => void; onDone: () => void; defaultGroup?: string; unitReportId?: number | null; veKyHop?: string | null;
  /** N458: Liên quan điền sẵn (mở từ hồ sơ lớp / HV) — bỏ được, chưa tính là đang gõ dở. */ lienQuan?: NguoiTrongDs[];
  /** Đợt 98: mở từ "Tạo việc lặp" — chọn sẵn Hằng tuần. */ lapSan?: boolean;
  onGiao?: (id: number, ten: string) => void }) {
  const [daGiao, setDaGiao] = useState<number | null>(null);
  if (daGiao !== null) return <NganViecVanHanh taskId={daGiao} onClose={props.onDong} onDone={props.onDone} />;
  return <FormNhap {...props} onGiao={onGiao ?? setDaGiao} />;
}

/** Liên quan: id âm = lớp (máy chủ giữ MỘT lớp), dương = học viên. */
type Nhap = { ten: string; nguoi: NguoiChon | null; han: string; /** N326: giờ của hạn. */ gio: string | null; theo: NguoiTrongDs[]; /** Người dùng đã sửa ô Theo dõi → thôi điền sẵn theo HV. */ theoSua?: boolean; khan: boolean; moTa: string; lq: NguoiTrongDs[]; lap: LapNhap;
  /** Hạn sau khi bắt đầu, khi có lặp; null = chưa gõ (việc con: theo việc chính). `han` giữ nguyên để bỏ lặp thì về ngày cũ. */ hanLap: HanNhap | null };
type Con = Nhap & { k: number };

const tenNguoi = (n: NguoiChon | null) => (!n ? null : n.kieu === 'toi' ? t('Tôi') : n.ten);
const lqGui = (lq: NguoiTrongDs[]) => {
  const lop = lq.find((x) => x.id < 0);
  return { ...(lop ? { classId: -lop.id } : {}), ...(lq.some((x) => x.id > 0) ? { studentIds: lq.filter((x) => x.id > 0).map((x) => x.id) } : {}) };
};

type BanNguon = { ten: string; moTa: string | null; nguoi: NguoiTrongDs | null; han: string | null; gio: string | null; theo: NguoiTrongDs[]; khan: boolean;
  lop: { id: number; ma: string } | null; hv: NguoiTrongDs[]; lap: LichLap | null; hanLap: HanLap | null; tep: (TepO & { sizeBytes: number | null })[] };
/** N639: `GET /mgmt-tasks/:id/nhan-ban`. `cha` có = nhân bản một việc con → việc con mới của cùng việc chính. */
export type BanNhanBan = BanNguon & Noi & { cha: { ten: string } | null; con: BanNguon[]; /** Số việc con người bấm không xem được. */ boQua: number; daNghi: string[]; boKhac: string[] };
const TRAN_CON = 20;
const tepSan = (ds: BanNguon['tep']): TepChoMuc[] => ds.map((x) => ({ key: -x.id, kind: 'san', id: x.id, ten: x.displayName, co: x.sizeBytes }));
const idTepSan = (ds: TepChoMuc[]) => ds.flatMap((x) => (x.kind === 'san' ? [x.id] : []));

const ICON_TEP = <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4 fill-none stroke-current" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"><path d="M10.5 4.5 5.6 9.4a1.6 1.6 0 0 0 2.3 2.3l5-5a3 3 0 0 0-4.3-4.3l-5 5a4.4 4.4 0 0 0 6.2 6.2l4.2-4.2" /></svg>;

export function FormNhap({ onDong, onDone, onGiao, defaultGroup, unitReportId, veKyHop, lienQuan = [], nhanBan, lapSan, onHoanTac = onDong }: {
  onDong: () => void; onDone: () => void; onGiao: (id: number, ten: string) => void; defaultGroup?: string; unitReportId?: number | null; veKyHop?: string | null; lienQuan?: NguoiTrongDs[]; lapSan?: boolean;
  /** N639: nháp điền sẵn từ việc `id`. */ nhanBan?: { id: number; ban: BanNhanBan };
  /** Sau khi Hoàn tác lần giao (mặc định: đóng). */ onHoanTac?: (id: number) => void;
}) {
  const toast = useToast();
  const navigate = useNavigate();
  const { session } = useSession();
  const toi = session?.user;
  const { homNay, gioNay } = useNgayNghiepVu();
  const cnGrant = [...new Set((session?.grants ?? []).map((g) => g.branchId))];
  const cnMot = cnGrant.length === 1 ? cnGrant[0] : null;
  const timNguoi = useTimNguoi(cnMot);   // máy chủ lấy chi nhánh chung của người giao + người nhận (L-VT1)
  /* Theo dõi của bản nhân bản coi như đã chọn (`theoSua`): gợi ý theo HV không điền đè. */
  const tuBan = (x: BanNguon): Nhap => ({ ten: x.ten, nguoi: x.nguoi && (x.nguoi.id === toi?.id ? { kieu: 'toi' } : { kieu: 'tai_khoan', id: x.nguoi.id, ten: x.nguoi.ten }), han: x.han ?? '', gio: x.gio,
    theo: x.theo, theoSua: true, khan: x.khan, moTa: x.moTa ?? '', lq: [...(x.lop ? [{ id: -x.lop.id, ten: x.lop.ma }] : []), ...x.hv],
    lap: lapTu(x.lap, homNay), hanLap: x.hanLap && hanTu(x.hanLap) });
  const ban = nhanBan?.ban, laCon = !!ban?.cha;
  const [v, setV] = useState<Nhap>(() => (ban ? { ...tuBan(ban), ten: t('{ten} (bản sao)', { ten: ban.ten.slice(0, 185) }) }
    : { ten: '', nguoi: null, han: '', gio: null, theo: [], khan: false, moTa: '', lq: lienQuan, lap: { ...lapTu(null, homNay), ...(lapSan ? { kieu: 'tuan' } : {}) }, hanLap: null }));
  const sua = (x: Partial<Nhap>) => setV((c) => ({ ...c, ...x }));
  /* N478 câu 20: chọn HV ở Liên quan → Theo dõi điền sẵn (GVCN, GVBM, TVV của HV, Head, GĐCN), bỏ ra được. Người dùng đã sửa ô (`theoSua`) thì không điền đè.
     Việc tự giao cho mình: không điền (N226 ④). Người nhận việc không theo dõi việc của mình. */
  const idCua = (n: NguoiChon | null) => (n?.kieu === 'toi' ? toi?.id ?? null : n?.kieu === 'tai_khoan' ? n.id : null);
  const hvLq = v.lq.filter((x) => x.id > 0).map((x) => x.id).join();
  const duongGoiY = hvLq && !v.theoSua && (!v.nguoi || idCua(v.nguoi) !== toi?.id) ? `/mgmt-tasks/theo-doi-goi-y?hv=${hvLq}` : null;
  const goiY = useApi<NguoiTrongDs[]>(duongGoiY, [duongGoiY]);
  const theoCua = (ds: NguoiTrongDs[] | null | undefined) => (v.theoSua ? v.theo : duongGoiY ? (ds ?? []).filter((x) => x.id !== idCua(v.nguoi)) : []);
  /* N427: không chọn → Vận hành › Khác (null). Mở từ báo cáo kỳ họp: nhóm đã biết (đọc nhóm một lần). */
  const [noi, setNoi] = useState<Noi | null>(ban ? { hangMuc: ban.hangMuc, groupId: ban.groupId, tenLoai: ban.tenLoai } : null);
  const nhomSan = useApi<{ rows: NhomViec[] }>(defaultGroup && !noi ? '/mgmt-tasks/nhom' : null, [defaultGroup, !noi]);
  const gSan = defaultGroup ? nhomSan.data?.rows.find((x) => String(x.id) === defaultGroup || x.khoa === defaultGroup) : null;
  const noiHl: Noi = noi ?? (gSan && !gSan.an ? { hangMuc: gSan.hangMuc ?? null, groupId: gSan.id, tenLoai: gSan.ten } : { hangMuc: null, groupId: null, tenLoai: null });
  const [tep, setTep] = useState<TepChoMuc[]>(() => tepSan((ban?.tep ?? []).filter(laTepDong)));
  /* N244: ảnh dán vào Mô tả việc chính — chờ tới khi giao (việc có id) rồi tải lên. Việc con nháp: dán ảnh sau khi giao (mở việc con) — [XM] khop-khac. */
  /* Ảnh Mô tả của việc gốc: gỡ ở nháp chỉ bỏ khỏi nháp, không xoá ảnh của việc gốc. */
  const [anhSan, setAnhSan] = useState(() => (ban?.tep ?? []).filter((x) => !laTepDong(x)));
  const coLap = v.lap.kieu !== 'khong';
  const anh = { ...useAnhO({ ownerType: coLap ? 'khung_viec' : 'task', ownerId: null, khoi: 'mo_ta', tenO: t('Mô tả'), tep: anhSan }), go: async (r: TepO) => setAnhSan((ds) => ds.filter((x) => x.id !== r.id)) };
  const [con, setCon] = useState<Con[]>(() => (ban?.con ?? []).map((c, i) => ({ ...tuBan(c), k: i + 1 })));
  /** Tệp của việc con nháp (theo `k`) — tải lên sau khi giao, khi việc con đã có id (mockup a3: 📎 cùng kiểu việc chính). */
  const [tepCon, setTepCon] = useState<Record<number, TepChoMuc[]>>(() => Object.fromEntries((ban?.con ?? []).map((c, i) => [i + 1, tepSan(c.tep)])));
  /** Việc con đang "Mở rộng" (đủ ô, cùng panel — L16 "‹ Quay lại việc chính"). */
  const [moCon, setMoCon] = useState<number | null>(null);
  /** Vừa tạo việc lặp chưa tới giờ hiện: khung việc lặp đứng vào chỗ nháp; Hoàn tác thì về nháp còn nguyên chữ. */
  const [daLap, setDaLap] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  /* Form chung (N1 (7)): bấm Giao việc khi còn thiếu → hiện lỗi mọi ô + cuộn tới ô lỗi đầu. */
  const loiForm = useLoiForm();
  const bam = loiForm.daBam;
  const [loi, setLoi] = useState<{ chu: string; mang: boolean } | null>(null);
  /* Một khoá gửi cho một lần mở (PR-GVa F01): Thử lại sau lỗi mạng gửi lại đúng khoá → máy chủ trả việc đã có, không giao hai lần. */
  const khoa = useRef(moiKhoaGui('cv'));
  const seq = useRef(con.length);
  const tepInput = useRef<HTMLInputElement>(null);
  /* Nhân bản: con trỏ ở cuối tên có sẵn (`autoFocus` đặt ở đầu). */
  useEffect(() => { const o = document.activeElement; if (nhanBan && o instanceof HTMLTextAreaElement) o.setSelectionRange(o.value.length, o.value.length); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  /* Người giao nhiều chi nhánh: Theo dõi + việc con xếp người cùng chi nhánh với Phụ trách lên trước (N287: chỉ là thứ tự). */
  const timCung = useTimNguoi(cnMot, idCua(v.nguoi));

  /* Đợt 98: việc con của việc lặp đi theo lịch việc chính; việc chính không lặp thì việc con tự lặp được. */
  const lapCua = (c: Nhap): LapNhap => (coLap ? v.lap : c.lap);
  const hanCua = (c: Nhap): HanNhap => c.hanLap ?? (coLap ? v.hanLap : null) ?? hanTu(null);
  const thieuHan = (c: Nhap) => hanLoi(hanCua(c), lapCua(c).gio) === '';
  const saiHan = (c: Nhap) => !!hanLoi(hanCua(c), lapCua(c).gio);
  /* N273 c16: việc con chỉ bắt Tên — thiếu người / hạn thì theo việc chính (máy chủ cũng vậy). */
  const conLap = (c: Con) => lapCua(c).kieu !== 'khong';
  const thieuCua = (c: Con) => !c.ten.trim() || (conLap(c) && thieuHan(c)), xemLaiCua = (c: Con) => conLap(c) && (saiHan(c) || (!coLap && !!lichLoi(c.lap)));
  const tenCon = (loi: (c: Con) => boolean) => con.flatMap((c, i) => (loi(c) ? [t('Việc con {n}', { n: i + 1 })] : []));
  const thieu = [!v.ten.trim() && t('Tên'), !v.nguoi && (laCon ? t('Người thực hiện') : t('Phụ trách')), (coLap ? thieuHan(v) : !v.han) && t('Hạn'), ...tenCon(thieuCua)].filter(Boolean) as string[];
  const xemLai = [coLap && saiHan(v) && t('Hạn'), lichLoi(v.lap) && t('Lịch lặp'), ...tenCon(xemLaiCua)].filter(Boolean) as string[];
  const lanCua = (l: LapNhap, n = 1) => { const lich = lichTu(l); return lich ? cacLan(lich, { tuNgay: homNay }, n) : []; };
  const toiCua = (l: LapNhap): LanToi => ({ lich: lichTu(l), lan: lanCua(l)[0] ?? null, nhan: t('lần đầu') });
  /** Đổi lịch: vừa chọn lặp mà đã có hạn theo ngày thì đổi ra số ngày từ lần đầu. */
  const doiLap = (c: Nhap, lap: LapNhap): Partial<Nhap> => ({ lap, ...(c.lap.kieu === 'khong' && lap.kieu !== 'khong' && !c.hanLap && c.han ? { hanLap: hanTuNgay(c.han, c.gio, lanCua(lap)[0] ?? null, homNay) } : {}) });
  /* Nhân bản: chưa sửa gì thì đóng không hỏi. */
  const chuKy = JSON.stringify([v, noi, con, tep, tepCon, anhSan, anh.dang.length]);
  const [chuKyDau] = useState(chuKy);
  const daSua = ban ? chuKy !== chuKyDau : !!(v.ten || v.moTa || v.nguoi || v.han || v.theoSua || v.lq.some((x) => !lienQuan.some((y) => y.id === x.id)) || v.khan || con.length || tep.length || noi || anh.coAnh || v.hanLap) || v.lap.kieu !== (lapSan ? 'tuan' : 'khong');
  const conMo = con.find((c) => c.k === moCon) ?? null;
  const tepDang = conMo ? tepCon[conMo.k] ?? [] : tep;
  const datTep = (f: (ds: TepChoMuc[]) => TepChoMuc[]) => (conMo ? setTepCon((m) => ({ ...m, [conMo.k]: f(m[conMo.k] ?? []) })) : setTep(f));
  const tepMoi = [...tep, ...con.flatMap((c) => tepCon[c.k] ?? [])];
  const canTai = (ds: TepChoMuc[]) => ds.filter((x) => x.kind !== 'san');

  const themCon = () => {
    const k = (seq.current += 1);
    setCon((ds) => [...ds, { k, ten: '', nguoi: v.nguoi, theo: [], khan: false, moTa: '', lq: [], lap: lapTu(null, homNay),
      han: v.han, gio: v.gio, hanLap: null }]);   // người làm = người nhận việc chính, hạn = hạn việc chính (chủ SP 17/12, PR-64)
  };
  const doiLapChinh = (lap: LapNhap) => {
    sua(doiLap(v, lap));
    /* Việc con đặt hạn riêng cũng đổi ra số ngày; hạn giống việc chính thì theo việc chính. */
    if (!coLap && lap.kieu !== 'khong') setCon((ds) => ds.map((c) => (!c.hanLap && c.han && (c.han !== v.han || c.gio !== v.gio) ? { ...c, hanLap: hanTuNgay(c.han, c.gio, lanCua(lap)[0] ?? null, homNay) } : c)));
  };
  const suaCon = (k: number, x: Partial<Nhap>) => setCon((ds) => ds.map((c) => (c.k === k ? { ...c, ...x } : c)));

  const giao = async () => {
    loiForm.bam();
    if (thieu.length || xemLai.length) { requestAnimationFrame(() => document.querySelector('[data-vt-nhap]')?.closest('section')?.querySelector<HTMLElement>('[aria-invalid="true"], .vt-mr.vt-sai')?.focus()); return; }   // focus ô thiếu đầu tiên
    if (busy) return;
    if (tepMoi.some((x) => x.loi && !x.daGui)) { setLoi({ chu: t('Bỏ tệp lỗi trước khi giao.'), mang: false }); return; }
    setBusy(true); setLoi(null);
    try {
      /* Bấm Giao việc trước khi gợi ý về: chờ gợi ý; gợi ý lỗi thì giao bình thường, không chặn. */
      const theo = theoCua(goiY.data ?? (duongGoiY ? await api.get<NguoiTrongDs[]>(duongGoiY).catch(() => []) : []));
      /* Lặp có tệp mới: việc chờ tệp vào khung rồi mới hiện (`choTep`), không thì lần đầu thiếu tệp. */
      const choTep = coLap && (canTai(tep).length > 0 || anh.dang.length > 0 || con.some((c) => canTai(tepCon[c.k] ?? []).length > 0));
      const lichHan = (c: Nhap, l: LapNhap, lap = true) => ({ ...(lap ? { lap: lichTu(l) } : {}), han: hanGui(hanCua(c), l.gio) });
      const r = await api.post<{ id: number | null; khungMoi?: number; khung?: ChiTietKhung; conMoi?: { viec: number | null; khungViec: number | null }[] }>('/mgmt-tasks', {
        title: v.ten.trim(), assigneeUserId: idCua(v.nguoi), khan: v.khan, ...(coLap ? { ...lichHan(v, v.lap), choTep } : { due: v.han, gio: v.gio }),
        theoDoiIds: theo.map((x) => x.id), note: v.moTa.trim() || null,
        ...(laCon ? { parentTaskId: nhanBan!.id } : { hangMuc: noiHl.hangMuc, groupId: noiHl.groupId }), ...lqGui(v.lq), tepTu: [...anhSan.map((x) => x.id), ...idTepSan(tep)],
        viecCon: laCon ? undefined : con.map((c) => ({ title: c.ten.trim(), assigneeUserId: idCua(c.nguoi ?? v.nguoi), ...(conLap(c) ? lichHan(c, lapCua(c), !coLap) : { due: c.han || v.han, gio: c.han ? c.gio : v.gio }), khan: c.khan, note: c.moTa.trim() || null,
          theoDoiIds: c.theo.map((x) => x.id), ...lqGui(c.lq), tepTu: idTepSan(tepCon[c.k] ?? []) })),
        unitReportId: unitReportId ?? null, idempotencyKey: khoa.current,
      });
      /* Tệp đi SAU khi việc có id (luật `attachments.ts`: lỗi tải tệp không làm mất việc). */
      const vaoKhung = r.id === null ? r.khung?.viec : undefined;   // lặp, chưa hiện: tệp vào việc của khung
      const noiTep = (id: number) => ({ ownerType: vaoKhung ? 'khung_viec' : 'task', ownerIds: [id] });
      const idChinh = vaoKhung?.[0].id ?? r.id!;
      const tepSau = canTai(tep).length ? await taiTepCho(canTai(tep), noiTep(idChinh)) : [];
      const coAnh = anh.dang.length > 0, tepAnh = anh.dang.map((x) => x.file);   // tải xong thì ảnh rời nháp: giữ lại cho Hoàn tác
      const loiAnh = coAnh ? await anh.taiLen(idChinh) : 0;
      /* Việc con: id theo thứ tự tạo (= thứ tự dòng gửi, id tăng dần). Không khớp id → để lại chưa tải, báo như tệp lỗi. */
      const idsCon = (vaoKhung?.slice(1) ?? ((r as any).subtasks ?? []) as { id: number }[]).map((x) => x.id).sort((a, b) => a - b);
      for (const [i, c] of con.entries()) {
        const ds = canTai(tepCon[c.k] ?? []), moi = r.conMoi?.[i];
        if (!ds.length) continue;
        /* Việc con tự lặp dưới việc không lặp: tệp vào khung của nó, và vào việc đã hiện hôm nay. */
        if (moi?.khungViec) tepSau.push(...await taiTepCho(ds, { ownerType: 'khung_viec', ownerIds: [moi.khungViec] }));
        const id = moi ? moi.viec : idsCon[i];
        if (id) tepSau.push(...await taiTepCho(ds, noiTep(id))); else if (!moi?.khungViec) tepSau.push(...ds);
      }
      const id = choTep ? (await api.post<{ viecId: number | null }>(`/viec-lap/${r.khungMoi}/hien`, {}).catch(() => null))?.viecId ?? null : r.id;   // rớt mạng ở bước này: việc lặp đã có, lượt 15 phút cho hiện
      invalidate('/mgmt-tasks'); invalidate('/my-work'); invalidate('/viec-lap');
      /* Bản máy chủ vừa trả (chi tiết đủ) = bản panel đã giao đọc → 0 GET thêm. Có tệp vừa tải: panel đọc lại để thấy tệp. */
      if (r.id && !tepSau.length && !coAnh) nhoBanXem(`/mgmt-tasks/${r.id}`, r);
      if (tepSau.some((x) => !x.xong) || loiAnh) toast.push('error', t('Đã giao việc · còn tệp chưa tải lên — đính lại bằng 📎 trong panel.'));
      else {
        /* R2 C8: giao nhầm → Hoàn tác (Thùng rác). PR-03 (K3-20): kèm việc con cũng Hoàn tác — xoá từng việc con rồi việc chính (máy chủ chặn xoá việc chính còn con). */
        const key = `giao-viec-${id ?? `lap-${r.khungMoi}`}`;
        const boKhung = async () => { if (r.khungMoi) await api.del(`/viec-lap/${r.khungMoi}`); };
        const lamMoi = () => { invalidate('/mgmt-tasks'); invalidate('/my-work'); invalidate('/viec-lap'); };
        const xongHoan = () => { lamMoi(); onDone(); toast.push('ok', t('Đã hoàn tác'), { key }); };
        const hong = (e: any) => { lamMoi(); toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.'), { key }); };
        const lan = lanCua(v.lap)[0];
        if (!id) toast.hoanTac(t('Đã tạo việc lặp · {ten} nhận lúc {luc}', { ten: tenNguoi(v.nguoi)!, luc: lan ? thuNgayGio(lan) : '–' }), async () => {
          try { await boKhung(); khoa.current = moiKhoaGui('cv'); setDaLap(null); void anh.them(tepAnh); xongHoan(); } catch (e: any) { hong(e); }
        }, { key });
        else toast.hoanTac(con.length ? t('Đã giao việc · kèm {n} việc con', { n: con.length }) : t('Đã giao việc'), async () => {
          try {
            /* Việc lặp hiện ngay: bỏ khung trước, rồi việc vừa hiện. */
            await boKhung();
            const dsCon = r.khungMoi && !r.id ? (await api.get<{ subtasks: { id: number }[] }>(`/mgmt-tasks/${id}`)).subtasks.map((x) => x.id) : idsCon;
            for (const c of dsCon) await api.del(`/mgmt-tasks/${c}?hoanTac=1`);
            await api.del(`/mgmt-tasks/${id}?hoanTac=1`); xongHoan(); onHoanTac(id);
          } catch (e: any) { hong(e); }
        }, { key });
      }
      onDone(); if (id) onGiao(id, v.ten.trim()); else setDaLap(r.khungMoi!);
      if (HOP_DON_VI_BAT && unitReportId && veKyHop) navigate(`/cong-viec/bao-cao?periodId=${veKyHop}`);
    } catch (e: any) {
      const mang = !(e instanceof ApiError) || e.status === 0 || e.status >= 500;
      setLoi({ chu: mang ? t('Mất kết nối, chưa giao') : e?.message ?? t('Không lưu được'), mang });
    } finally { setBusy(false); }
  };

  /* Chân: lỗi (chữ đang gõ còn nguyên) + Thử lại · còn thiếu gì · nháp. */
  const thieuDay = conMo ? [!conMo.ten.trim() && t('Tên'), conLap(conMo) && thieuHan(conMo) && t('Hạn')].filter(Boolean) as string[] : thieu;
  const xemLaiDay = conMo ? [conLap(conMo) && saiHan(conMo) && t('Hạn'), !coLap && lichLoi(conMo.lap) && t('Lịch lặp')].filter(Boolean) as string[] : xemLai;
  const lanDau = lanCua(v.lap)[0];
  const trai: ReactNode = loi ? (
    /* mockup a5: MỘT hàng — ⚠ + chữ + "Thử lại" dạng chữ. */
    <span className="flex min-w-0 flex-wrap items-center gap-x-2 font-semibold text-late">
      <span className="inline-flex items-center gap-1.5"><IconCanhBao />{loi.chu}{loi.mang && <span className="font-normal text-dim max-sm:hidden"> · {t('chữ đang gõ còn nguyên')}</span>}</span>
      {loi.mang && <button type="button" data-nut-luu className="link min-h-[44px] border-0 bg-transparent p-0 sm:min-h-0" onClick={() => void giao()}>{t('Thử lại')}</button>}
    </span>
  ) : thieuDay.length || xemLaiDay.length ? (
    <span className={`vt-thieu ${bam ? 'vt-sai' : ''}`}>
      {thieuDay.length > 0 && <>{t('Còn thiếu')}: <b>{thieuDay.join(' · ')}</b></>}{thieuDay.length > 0 && xemLaiDay.length > 0 && ' · '}{xemLaiDay.length > 0 && <>{t('Xem lại')}: <b>{xemLaiDay.join(' · ')}</b></>}
    </span>
  ) : <span className="vt-nhap">{conMo ? t('Nháp · lưu cùng việc chính') : con.length ? t('Nháp · kèm {n} việc con', { n: con.length }) : t('Nháp · chưa giao')}
    {!conMo && lanDau && ` · ${lanDau <= `${homNay} ${gioNay}` ? t('lần đầu ngay khi giao') : t('lần đầu {luc}', { luc: thuNgayGio(lanDau) })}`}</span>;

  const oTen = (gt: string, doi: (s: string) => void, nhan: string, goiY: string) => (
    <span className={`vt-ten ${bam && !gt.trim() ? 'vt-sai' : ''}`}><textarea rows={1} maxLength={200} autoFocus value={gt} placeholder={goiY} aria-label={nhan} aria-required
      aria-invalid={(bam && !gt.trim()) || undefined} onChange={(e) => doi(e.target.value.replace(/\n/g, ' '))} onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }} /></span>
  );
  const dc = conMo ? (x: Partial<Nhap>) => suaCon(conMo.k, x) : sua;
  const cur = conMo ?? { ...v, theo: theoCua(goiY.data) };
  const tre = (han: string, gio: string | null) => daQuaHan(han, gio, homNay, gioNay) || undefined;
  const lapDay = lapCua(cur);
  const boRa = !ban ? [] : [
    ban.daNghi.length && t('Bỏ {ten}: đã nghỉ', { ten: ban.daNghi.join(', ') }),
    ban.boKhac.length && t('Bỏ {ten}: không gắn lại được', { ten: ban.boKhac.join(', ') }),
    ban.boQua && t('Bỏ {n} việc con: bạn không xem được', { n: ban.boQua }),
    con.length > TRAN_CON && t('Có {n} việc con, mỗi lần giao tối đa {max}: bỏ bớt {thua}', { n: con.length, max: TRAN_CON, thua: con.length - TRAN_CON }),
  ].filter(Boolean) as string[];

  if (daLap !== null) return <PanelViecLap id={daLap} onDong={onDong} />;
  return (
    <KhungPanel tieuDe={conMo ? t('Việc con: {x}', { x: conMo.ten.trim() || '…' }) : v.ten.trim() || t('Việc mới')} onDong={onDong}
      dau={{ tieu: conMo ? oTen(conMo.ten, (s) => dc({ ten: s }), t('Tên việc con'), t('Tên việc con')) : oTen(v.ten, (s) => sua({ ten: s }), t('Tên việc (bắt buộc)'), t('Tên việc')),
        dong2: conMo ? [] : laCon ? [<span key="m" className="vt-meta">{t('Việc con mới · chưa giao')}</span>, t('Việc chính: {ten}', { ten: ban!.cha!.ten })] : [<span key="m" className="vt-meta">{t('Việc mới · chưa giao')}</span>] }}
      /* Vùng aria-live LUÔN có mặt (báo khi chữ đổi), không role=alert: chân giữ MỘT hàng (mockup a4, a5) — `KhungPanel` đẩy dòng có alert lên hàng riêng. */
      chan={{ daSua, huy: null, trai: <span aria-live="polite" className="contents">{trai}</span>,
        chinh: <button type="button" className="btn btn-primary vt-giao min-h-[44px] sm:min-h-0" aria-disabled={busy || thieu.length > 0 || xemLai.length > 0 || undefined} onClick={() => void giao()}>
          {busy ? t('Đang giao…') : t('Giao việc')}</button> }}>
      {conMo && <BaoCha d={{ nhan: v.ten.trim() || t('Việc mới'), onClick: () => setMoCon(null), khoa: `nhap-con-${conMo.k}` }} />}
      <fieldset data-vt-nhap disabled={busy} className="m-0 grid min-w-0 gap-[18px] border-0 p-0 pt-3.5">
        {!conMo && boRa.length > 0 && <div role="status" className="grid gap-1">{boRa.map((x) => <p key={x} className="vt-nho">{x}</p>)}</div>}
        <KhoiDau v={cur} doi={dc} con={!!conMo || laCon} bam={bam} homNay={homNay} gioNay={gioNay} tim={conMo ? timCung : timNguoi} timTheo={timCung} toi={toi ? { id: toi.id, ten: t('Bạn') } : null}
          lap={lapDay.kieu === 'khong' ? undefined : { han: hanCua(cur), onHan: (hanLap) => dc({ hanLap }), gio: lapDay.gio, toi: toiCua(lapDay) }}
          duoi={conMo && coLap ? undefined : <HaiDongLap key={conMo?.k ?? 0} value={cur.lap} onChange={(lap) => (conMo ? suaCon(conMo.k, doiLap(conMo, lap)) : doiLapChinh(lap))} hienLoi={bam} homNay={homNay} baLan={lanCua(cur.lap, 3)} nhanBaLan={t('Ba lần đầu')} />} />
        {!conMo && !laCon && <ChipHangMuc noi={noiHl} onDoi={setNoi} />}
        <section className="grid gap-2" aria-label={conMo ? t('Mô tả việc con') : t('Mô tả')}>
          <h3 className="muc-h m-0">{conMo ? t('Mô tả việc con') : t('Mô tả')}</h3>
          <OSoan key={conMo?.k ?? 0} anh={conMo ? undefined : { o: anh, coTheGo: () => true }} thap toiDa={TRAN_CHU_DAI} ariaLabel={conMo ? t('Mô tả việc con') : t('Mô tả')} value={cur.moTa} onChange={(s) => dc({ moTa: s })} placeholder={t('Thêm mô tả…')}
            thanhThem={<button type="button" aria-label={t('Đính tệp')} title={t('Đính tệp')} onClick={() => tepInput.current?.click()}>{ICON_TEP}</button>} />
          <input ref={tepInput} type="file" multiple hidden aria-hidden tabIndex={-1}
            onChange={(e) => { const f = Array.from(e.target.files ?? []); e.target.value = '';
              if (f.length) datTep((ds) => [...ds, ...f.map((file) => ({ key: (seq.current += 1), kind: 'file' as const, file, loi: loiChonTep(file) }))]); }} />
          {tepDang.length > 0 && <TepCho value={tepDang} onChange={(ds) => datTep(() => ds)} khoa={busy} />}
        </section>
        <div className="vt-2 kl-mot"><div className="grid content-start gap-1.5"><span className="vt-nhan">{t('Liên quan')}</span><OLienQuan key={conMo?.k ?? 0} value={cur.lq} onChange={(lq) => dc({ lq })} /></div></div>
        {!conMo && !laCon && (
          <section className="vt-vc grid gap-2" aria-labelledby="vt-vc-h">
            <div className="flex items-center gap-2"><h3 id="vt-vc-h" className="muc-h m-0">{t('Việc con')}</h3>{con.length > 0 && <span className="text-[13px] text-dim tabular-nums">{con.length}</span>}</div>
            {con.length > 0 && (
              <div className="vt-ds-con">
                {coLap && <div className="vt-con kl-cot" aria-hidden><span>{t('Việc')}</span><span>{t('Người thực hiện')}</span><span>{t('Hạn sau khi bắt đầu')}</span></div>}
                {con.map((c, i) => (
                  <div key={c.k} className={`vt-con ${coLap ? 'kl-con' : ''}`} role="group" aria-label={t('Việc con {n}', { n: i + 1 })}>
                    <input className={`field vt-con-ten ${bam && !c.ten.trim() ? 'vt-sai' : ''}`} maxLength={200} autoFocus={!c.ten} value={c.ten} placeholder={t('Mô tả việc con')}
                      aria-label={t('Mô tả việc con {n}', { n: i + 1 })} aria-invalid={(bam && !c.ten.trim()) || undefined} onChange={(e) => suaCon(c.k, { ten: e.target.value })} />
                    <span className="vt-con-ng">
                      <ONutNguoi chu={tenNguoi(c.nguoi ?? v.nguoi)} trong={t('Người thực hiện')}
                        nhan={t('Người thực hiện việc con {n}', { n: i + 1 })}>
                        {(dong, roi) => <ChonNguoi value={null} onBlur={roi} onChange={(n) => { suaCon(c.k, { nguoi: n }); if (n) dong(); }} nhom="nhan_vien" tim={timCung} tinh tuMo choToi choNgoai={false}
                          placeholder={t('Gõ tên người')} ariaLabel={t('Người thực hiện')} tieuDe={t('Người thực hiện')} />}
                      </ONutNguoi></span>
                    {coLap ? <span className="vt-con-han"><OHanLap value={hanCua(c)} onChange={(hanLap) => suaCon(c.k, { hanLap })} nhan={t('Hạn việc con {n}', { n: i + 1 })} sai={saiHan(c) || (bam && thieuHan(c))} />
                      <span className="kl-that"><ChuHanThat han={hanCua(c)} gioBatDau={v.lap.gio} toi={toiCua(v.lap)} /></span></span>
                    : conLap(c) ? <span className="vt-con-han text-[13px] text-dim">{t('tự lặp')}</span>
                    : <span className="vt-con-han" data-tre={tre(c.han || v.han, c.han ? c.gio : v.gio)}><ONgay kieu="ngay" nutTrong value={c.han || v.han} onChange={(h) => suaCon(c.k, { han: h })} gio={c.han ? c.gio : v.gio} onGio={(gio) => suaCon(c.k, { han: c.han || v.han, gio })} toiThieu={homNay}
                      ariaLabel={t('Hạn việc con {n}', { n: i + 1 })} /></span>}
                    {/* N233 (chủ SP 16/12): dòng chỉ Tên · Phụ trách · Hạn · ⤢ · ✕ — Theo dõi, mô tả, lặp đặt trong view Mở rộng. */}
                    <button type="button" className={`vt-bo vt-mr ${bam && (thieuCua(c) || xemLaiCua(c)) ? 'vt-sai' : ''}`} title={t('Mở rộng')} onClick={() => setMoCon(c.k)}
                      aria-label={c.theo.length ? t('Mở rộng việc con {n} · theo dõi: {x}', { n: i + 1, x: c.theo.map((x) => x.ten).join(', ') }) : t('Mở rộng việc con {n}', { n: i + 1 })}>
                      <IconMoRong size={14} /></button>
                    <button type="button" className="vt-bo" aria-label={t('Bỏ việc con {n}', { n: i + 1 })} onClick={() => setCon((ds) => ds.filter((x) => x.k !== c.k))}>✕</button>
                  </div>
                ))}
              </div>
            )}
            <button type="button" className="btn btn-sm vt-them-con min-h-[44px] sm:min-h-[32px]" disabled={con.length >= TRAN_CON} onClick={themCon}>{t('+ Việc con')}</button>
          </section>
        )}
      </fieldset>
    </KhungPanel>
  );
}

/** Khối đầu (mockup v39 `.kgv3`): hàng 1 Phụ trách / Người thực hiện · Theo dõi, hàng 2 Hạn · Khẩn cấp. Việc chính: người giao tự vào Theo dõi ("Bạn" cố định). */
export function KhoiDau({ v, doi, con, bam, homNay, gioNay, tim, timTheo, toi, lap, duoi, bao, batBuoc = !con }: {
  v: Pick<Nhap, 'nguoi' | 'theo' | 'khan' | 'han' | 'gio'>; doi: (x: Partial<Nhap>) => void; con: boolean; bam: boolean; homNay: string; gioNay: string; tim: TimXa; timTheo: TimXa; toi: { id: number; ten: string } | null;
  /** Đợt 98: việc lặp — hạn tính từ lúc bắt đầu. */ lap?: { han: HanNhap; onHan: (h: HanNhap) => void; onRoi?: (h: HanNhap) => void; gio: string; toi: LanToi };
  /** Dòng Lặp lại, Bắt đầu. */ duoi?: ReactNode; /** Dòng báo ngay dưới ô (form việc lặp tự lưu). */ bao?: (o: 'nguoi' | 'han') => ReactNode; batBuoc?: boolean;
}) {
  const sao = !batBuoc ? null : <span aria-hidden className="vt-sao"> *</span>;
  const nhanNg = con ? t('Người thực hiện') : t('Phụ trách');
  const tenNg = v.nguoi?.kieu === 'toi' ? t('Tôi') : v.nguoi?.ten ?? null;
  const theo = [...(!con && toi ? [toi] : []), ...v.theo].map((x) => x.ten).join(', ');
  return (
    <div role="group" aria-label={con ? t('Người thực hiện, hạn, theo dõi') : t('Phụ trách, hạn, theo dõi')} className={`kgv vt-kgv kl-kgv ${con ? 'vt-kgv-con' : ''}`}>
      <span className="kgv-o kgv-pt"><span className="kgv-nhan">{nhanNg}{sao}</span>
        <span className="kgv-gt">
          <ONutNguoi key={String(con)} chu={tenNg} anh={v.nguoi?.kieu === 'toi' ? { id: toi?.id, ten: toi?.ten ?? tenNg } : v.nguoi?.kieu === 'tai_khoan' ? v.nguoi : undefined} trong={t('Chọn người')} sai={bam && !v.nguoi} nhan={con ? nhanNg : t('Phụ trách (bắt buộc)')}>
            {(dong, roi) => <ChonNguoi value={null} onBlur={roi} onChange={(n) => { doi({ nguoi: n }); if (n) dong(); }} nhom="nhan_vien" tim={tim} tinh tuMo choToi choNgoai={false}
              placeholder={t('Gõ tên người')} ariaLabel={nhanNg} tieuDe={nhanNg} />}
          </ONutNguoi>
        </span></span>
      <span className="kgv-o kgv-theo"><span className="kgv-nhan">{t('Theo dõi')}</span>
        <span className="kgv-gt">
          <ONutNguoi key={String(con)} chu={theo || null} trong={t('Thêm người')} nhan={t('Người theo dõi')}>
            {(_, roi) => <ChonNguoi value={null} onBlur={roi} onChange={() => {}} nhom="nhan_vien" tim={timTheo} tinh tuMo choToi={false} choNgoai={false}
              nhieu={{ chon: v.theo, toiDa: 20, onDoi: (ds) => doi({ theo: ds.filter((x) => x.id !== toi?.id), theoSua: true }), donVi: t('người'), coDinh: !con && toi ? [toi] : undefined }}
              placeholder={t('Gõ tên người')} ariaLabel={t('Người theo dõi')} tieuDe={t('Người theo dõi')} />}
          </ONutNguoi>
        </span></span>
      {bao?.('nguoi')}
      <span className="kgv-o kgv-han"><span className="kgv-nhan">{t('Hạn')}{sao}</span>
        <span className="kgv-gt">{lap ? <span className="vt-ngay"><OHanLap value={lap.han} onChange={lap.onHan} onRoi={lap.onRoi} nhan={t('Hạn')} sai={!!hanLoi(lap.han, lap.gio) || (bam && hanLoi(lap.han, lap.gio) === '')} /></span>
          : <span className="vt-ngay" data-tre={daQuaHan(v.han, v.gio, homNay, gioNay) || undefined}><ONgay kieu="ngay" nutTrong value={v.han} onChange={(h) => doi({ han: h })} gio={v.gio} onGio={(gio) => doi({ gio })} toiThieu={homNay} invalid={bam && !v.han}
          ariaLabel={con ? t('Hạn việc con') : t('Hạn (bắt buộc)')} /></span>}</span></span>
      <span className="kgv-o vt-khan">
        <button type="button" className="nut-khan" aria-pressed={v.khan} onClick={() => doi({ khan: !v.khan })} title={v.khan ? t('Tắt Khẩn cấp') : t('Bật Khẩn cấp')}>
          <span className={v.khan ? 'text-bad' : 'text-faint'}><IconKhan /></span>{t('Khẩn cấp')}</button></span>
      {lap ? <p className="kl-duoi vt-nho"><ChuHanThat dai han={lap.han} gioBatDau={lap.gio} toi={lap.toi} /></p> : bam && !v.han && <p className="vt-loi" role="alert">{t('Chọn hạn để giao việc.')}</p>}
      {bao?.('han')}
      {duoi}
    </div>
  );
}

/** Ô bấm người (`.o-bam` như panel đã giao): bấm → hộp nhỏ có ô tìm, danh sách tại chỗ. Một người: chọn là đóng; nhiều người: chọn dần, bấm ra ngoài / Esc đóng. */
/* 375: `ChonNguoi` tự mở màn chọn toàn trang → hộp nhỏ ẩn đi, đóng theo màn đó (‹ / Xong gọi `roi`). */
export function ONutNguoi({ chu, anh, trong, sai, nhan, children }: { chu: string | null; /** N369: người đã chọn là tài khoản → ảnh cạnh tên. */ anh?: { id?: number; ten: string | null }; trong: string; sai?: boolean; nhan: string; children: (dong: () => void, roi?: () => void) => ReactNode }) {
  const dt = useDienThoai();
  const [mo, setMo] = useState(false);
  const nut = useRef<HTMLButtonElement>(null);
  const hop = useRef<HTMLDivElement>(null);
  const dong = () => { setMo(false); nut.current?.focus(); };
  const bamNgoai = useBamNgoai(mo, () => setMo(false), hop, nut);
  return (
    <>
      <button ref={nut} type="button" className={`o-bam ${chu ? '' : 'vt-trong'} ${sai ? 'vt-sai' : ''}`} aria-haspopup="dialog" aria-expanded={mo}
        aria-invalid={sai || undefined} aria-label={`${nhan}: ${chu ?? t('chưa chọn')}`} onClick={() => setMo(!mo)}>
        {anh?.id && <AnhNguoi id={anh.id} ten={anh.ten} co={24} />}{chu ? <b className="truncate">{chu}</b> : <span>{trong}</span>}<span aria-hidden className="mui">▾</span></button>
      {mo && (
        <NoiTren ref={hop} neo={nut} cach={4} {...bamNgoai} role="dialog" aria-label={nhan} className={`vt-hop-ng ${dt ? 'vt-hop-an' : ''}`}
          onKeyDownCapture={(e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); dong(); } }}>
          {children(dong, dt ? dong : undefined)}
        </NoiTren>
      )}
    </>
  );
}

/**
 * Ô "Liên quan" (01-thiet-ke 6.6): MỘT ô — gõ mã lớp hoặc tên HV. Lớp đọc một lần khi gõ lần đầu (`/classes?gon=1`), HV tìm theo chữ (`/tim/hoc-vien`, ≥ 2 chữ).
 * ponytail: máy chủ giữ MỘT lớp liên quan (`tasks.class_id`) — chọn lớp thứ hai thay lớp trước; nhiều lớp cần bảng nối riêng.
 */
export function OLienQuan({ value, onChange }: { value: NguoiTrongDs[]; onChange: (v: NguoiTrongDs[]) => void }) {
  const lop = useRef<Promise<{ id: number; code: string; studentCount: number }[]> | null>(null);
  const [tim] = useState<TimXa>(() => ({
    toiThieu: 1, goiY: t('Gõ mã lớp hoặc tên HV'),
    goi: async (q: string) => {
      lop.current ??= api.get<{ rows: { id: number; code: string; studentCount: number }[] }>('/classes?gon=1').then((r) => r.rows, (e) => { lop.current = null; throw e; });
      const go = q.trim().toLowerCase();
      const [dsLop, em] = await Promise.all([lop.current, go.length >= 2 ? api.get<{ id: number; ten: string; lop: string; dob?: string | null }[]>(`/tim/hoc-vien?q=${encodeURIComponent(q.trim())}`) : Promise.resolve([])]);
      return [
        ...dsLop.filter((c) => c.code.toLowerCase().includes(go)).slice(0, 8).map((c) => ({ id: -c.id, ten: c.code, phu: t('{n} HV', { n: c.studentCount }), nhom: t('Lớp') })),
        ...em.slice(0, 12).map((e) => ({ id: e.id, ten: e.ten, phu: phuHv(e.lop, e.dob), nhom: t('Học viên') })),
      ];
    },
  }));
  return (
    <ChonNguoi value={null} onChange={() => {}} nhom="nhan_vien" choToi={false} choNgoai={false} tim={tim}
      nhieu={{ chon: value, toiDa: 51, donVi: t('mục'), onDoi: (ds) => {
        const lopMoi = [...ds].reverse().find((x) => x.id < 0);
        onChange(ds.filter((x) => x.id > 0 || x === lopMoi));
      } }}
      placeholder={value.length ? t('Thêm…') : t('Gõ mã lớp hoặc tên HV')} ariaLabel={t('Liên quan: gõ mã lớp hoặc tên HV')} tieuDe={t('Liên quan')} />
  );
}
