import { useEffect, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { useApi } from '../../lib/useApi.ts';
import { api, invalidate } from '../../lib/api.ts';
import { Khoi, KhungPanel, Truong } from '../../ui/KhungPanel.tsx';
import { useLoiForm, type MucThieu } from '../../ui/loiForm.tsx';
import { WeekPicker } from '../../ui/Filters.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { ErrorState, NutChon } from '../../ui/ui.tsx';
import { ChonNguoi } from '../../ui/PeoplePicker.tsx';
import { LuoiTaoLop, chuongTrinhThuong, dongMoi, type TrangThaiLuoi } from './LuoiTaoLop.tsx';
import { O_TRONG,
  CHO_TAO_PRE_FOU, ENTRY_SKILLS, PROGRAMME_TEMPLATES,
  ATTEMPT_KIND_SHORT, chonKhiDoiTach, dienTheoGvcn, docBaiTest, dsBai, chuanHoaMaLop, dsLoi, ghepMaLop, kiemPhanCong, kiemSoLop, kyHieuLop, kyNangGoiY, locSoLop, nhanDayDuoc, oPhanCong, slotsTuO,
  type LoiPhanCong, type LoiTruong, type NguoiChon, type OPhanCong,
} from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';

type Branch = { id: number; code: string; name: string; phanCong?: boolean };
type Programme = {
  code: string; name: string; weeks: number | null; skills: readonly string[]; checkpoints: readonly { kind: string; studyWeek: number }[];
  /** OV-6b2: liên tục — Checkpoint mỗi n tuần. Đợt 50a: 0 = không có Test. */
  lapMoiTuan?: number | null;
  /** Đợt 50b: tên bài Test tự đặt (JSON, `docBaiTest`). */
  baiTest?: string;
};
type Kieu = 'FT' | 'THUONG';

/**
 * TẠO LỚP MỚI (PR-LOP, mockup 21 mục 1–3) — MỘT lệnh `POST /classes` tạo lớp + phân công cùng giao dịch (YC-1).
 * Tên lớp do máy ghép `{CN} {ký hiệu} {số}`: người dùng chỉ chọn kiểu lớp/lộ trình/chương trình và gõ số (T1).
 * Mỗi ô phân công MỘT người (YC-4); lỗi luật phân công hiện ngay tại ô và khoá nút Tạo lớp (Q2) — cùng hàm máy chủ kiểm.
 * Lỗi ô thường theo PR-N1 (YC-12.5.2, `useLoiForm`): hiện khi rời ô / sau khi bấm; chân một dòng xám `n ô cần sửa ↑`.
 * PR-QU (C): "Nhiều lớp" = lưới `LuoiTaoLop` (một lớp là trường hợp riêng); chỉ hiện khi mở từ "+ Lớp mới" (không `macDinh`).
 */
export function ClassCreatePanel({ onClose, onDone, macDinh, moHoSo, khoa, quayLai, cnDangXem }: {
  onClose: () => void;
  /** PR-18 (K4-07): chi nhánh trang gọi đang xem (Học viên & Lớp) — chọn sẵn nếu người này tạo lớp được ở đó; không khoá ô như `macDinh`. */
  cnDangXem?: number | null;
  /** CHOT-LO-TRINH-PANEL (v25): mở THAY nội dung khe panel (không đè) — "‹ Quay lại" về panel gọi, phần đang sửa của nơi gọi giữ nguyên. */
  quayLai?: { nhan: string; onClick: () => void };
  /** P9b (trang Cuối khoá, "+ Mở lớp mới…"): chương trình (suy từ hướng) + chi nhánh (lớp nguồn) khoá theo `macDinh`; `khoa` = ngữ cảnh dưới tiêu đề. */
  khoa?: string;
  onDone?: (lop: { id: number; code: string }) => void;
  macDinh?: { branchId?: number; chuongTrinh?: string; loTrinh?: string | null; so?: string; startPeriodId?: number | null; previousClassId?: number };
  /** Mặc định true: tạo xong mở hồ sơ lớp. Chuyển tiếp truyền false. */
  moHoSo?: boolean;
}) {
  const toast = useToast();
  const navigate = useNavigate();
  /* PR-QU (B): chỉ chi nhánh người này tạo lớp được (máy chủ `duocTaoLop`). */
  const branches = useApi<Branch[]>('/ref/branches?muc=tao-lop');
  const routes = useApi<{ code: string; name: string }[]>('/ref/routes');
  const programmes = useApi<Programme[]>('/ref/programmes');

  /* Giá trị mặc định lúc mở — gốc của "đang sửa" (lỗi 6), KHÔNG đọc từ state đã sửa. */
  const kieu0: Kieu = macDinh?.chuongTrinh && macDinh.chuongTrinh !== 'FT' ? 'THUONG' : 'FT';
  const loTrinh0 = macDinh?.loTrinh ?? 'LT1';
  const chuongTrinh0 = macDinh?.chuongTrinh && macDinh.chuongTrinh !== 'FT' ? macDinh.chuongTrinh : 'FOU';
  const so0 = locSoLop(macDinh?.so ?? '');
  const [branchId, setBranchId] = useState<number | null>(macDinh?.branchId ?? null);
  const [kieu, setKieu] = useState<Kieu>(kieu0);
  const [loTrinh, setLoTrinh] = useState(loTrinh0);
  const [chuongTrinh, setChuongTrinh] = useState(chuongTrinh0);
  const [so, setSo] = useState(so0);
  const [startPeriodId, setStartPeriodId] = useState<number | null>(macDinh?.startPeriodId ?? null);
  const [chon, setChon] = useState<Record<string, number | ''>>({});
  const lf = useLoiForm();
  const [busy, setBusy] = useState(false);
  const [cheDo, setCheDo] = useState<'mot' | 'nhieu'>('mot');
  /* Lưới giữ ở đây: đổi qua lại Một lớp / Nhiều lớp không mất dòng đang soạn. */
  const [luoi, setLuoi] = useState<TrangThaiLuoi | null>(null);
  /* AUDIT-1611 P1-16: máy chủ đã tạo lớp → form hết "đang sửa", không so "trùng" với chính lớp vừa tạo (trước: hộp "Bỏ chữ đang gõ?" chặn chuyển trang). */
  const [daTao, setDaTao] = useState(false);

  const lopDaCo = useApi<{ code: string }[]>(branchId ? `/ref/classes?branchId=${branchId}` : null, [branchId]);

  /* A2 §2.5: người tạo chỉ có một chi nhánh → chọn sẵn. PR-18 (K4-07): nhiều chi nhánh → chi nhánh trang đang xem (nếu tạo lớp được ở đó). */
  const dsCn = branches.data ?? [];
  const cnGoiY = dsCn.length === 1 ? dsCn[0].id : dsCn.find((b) => b.id === cnDangXem)?.id ?? null;
  useEffect(() => { if (branchId === null && cnGoiY !== null) setBranchId(cnGoiY); }, [branches.data, branchId]); // eslint-disable-line react-hooks/exhaustive-deps
  const branch = dsCn.find((b) => b.id === branchId) ?? null;
  /* Lỗi 5: chi nhánh đang tải → khoá ô; tải lỗi → ErrorState + Thử lại (không im lặng coi là "không có chi nhánh"). Mở từ Chuyển lớp / Cuối khoá với chi nhánh
     NGOÀI quyền tạo lớp (`macDinh.branchId` không có trong danh sách) → báo rõ, không tự đổi sang chi nhánh khác. */
  const cnDangTai = !branches.data && !branches.error;
  const cnNgoaiQuyen = !!branches.data && branchId !== null && !branch;
  /* OV-13p: khối Phân công theo cờ máy chủ `phanCong` (`phanCongGvDuoc` ở chi nhánh: Head, Admin) — TVV / CX, GV được cấp riêng `class.create` không có. */
  const ganDuoc = !!branch?.phanCong;
  const teachers = useApi<{ id: number; name: string; classCount: number; skills?: string[] }[]>(
    ganDuoc && branchId ? `/ref/teachers?branchId=${branchId}` : null, [branchId, ganDuoc]);

  const ct = kieu === 'FT' ? 'FT' : chuongTrinh;
  const lt = kieu === 'FT' ? loTrinh : null;
  const prog = (programmes.data ?? []).find((p) => p.code === ct);
  const mau = prog ?? (PROGRAMME_TEMPLATES as Record<string, Programme | undefined>)[ct];
  const kyNang: string[] = ct === 'FT' ? [...ENTRY_SKILLS] : [...(mau?.skills ?? [])];
  const fou = useTachFou(ct, kyNang, chon, setChon);
  const oList = fou.oList;
  const khoaO = oList.map((o) => o.khoa).join('|');
  /* Đổi kiểu lớp/chương trình → bỏ chọn của ô không còn. */
  useEffect(() => {
    setChon((c) => Object.fromEntries(Object.entries(c).filter(([k]) => khoaO.split('|').includes(k))));
  }, [khoaO]);
  const slots = ganDuoc ? slotsTuO(oList, chon) : [];

  const ma = branch && !kiemSoLop(so) ? ghepMaLop(branch.code, ct, lt, so) : null;
  const trung = !daTao && !!ma && (lopDaCo.data ?? []).some((l) => chuanHoaMaLop(l.code) === chuanHoaMaLop(ma));
  const loiPc = kiemPhanCong(ct, kyNang, slots);
  const loiPcO = (khoa: string) => loiTaiO(loiPc, oList, khoa);

  /* Lỗi ô thường: hiện khi rời ô / sau khi bấm Tạo lớp; riêng số sai mẫu / trùng tên hiện ngay khi đã gõ. */
  const kiemSo = kiemSoLop(so);
  const loiSo = kiemSo ? dich(kiemSo) : trung ? t('Đã có lớp {ma}', { ma }) : null;
  const loi: LoiTruong[] = [
    ...dsLoi([{ khoa: 'chi-nhanh', nhan: t('Chi nhánh'), chon: true }], { 'chi-nhanh': branchId }),
    ...(loiSo ? [{ khoa: 'so', nhan: t('Số lớp'), lyDo: loiSo }] : []),
    ...dsLoi(kieu === 'THUONG' ? [{ khoa: 'tuan', nhan: t('Tuần khai giảng'), chon: true }] : [], { tuan: startPeriodId }),
  ];
  const loiHien = (khoa: string) => (khoa === 'so' && so !== '' ? loiSo : lf.loiCua(loi, khoa));
  const o = (khoa: string) => ({ ...lf.o(loi, khoa), 'aria-invalid': !!loiHien(khoa) });
  /* Chân: ô thường sau khi bấm; lỗi LUẬT phân công (ô đã chọn, sai luật) tính ngay — hiện tại ô + khoá nút (Q2). */
  const conThieu: MucThieu[] = [
    ...(lf.conThieu(loi) ?? []), ...oList.filter((x) => loiPcO(x.khoa)).map((x) => ({ nhan: x.nhan, oId: lf.oId(x.khoa) })),
  ];

  const moc = (k: string) => mau?.checkpoints.find((c) => c.kind === k)?.studyWeek;
  const lopSeCo = ct === 'FT'
    ? t('Lịch MT theo từng HV')
    : prog?.lapMoiTuan === 0 ? prog.weeks && t('{n} tuần', { n: prog.weeks })
    : prog?.lapMoiTuan ? t('Liên tục · {ten} cách {n} tuần', { ten: docBaiTest(prog.baiTest).lap ?? ATTEMPT_KIND_SHORT.checkpoint, n: prog.lapMoiTuan })
    : [mau?.weeks && t('{n} tuần', { n: mau.weeks }), ...dsBai(docBaiTest(prog?.baiTest), moc('progress'), moc('final')).map((b) => t('{ten} tuần {n}', { ten: b.ten, n: b.tuan! }))]
      .filter(Boolean).join(' · ');

  /* Lỗi 6: "đang sửa" = khác GIÁ TRỊ MẶC ĐỊNH lúc mở (như `cases/CapNhatTuan.tsx` F06). Gốc dựng từ mặc định + hai ô máy tự điền: chi nhánh duy nhất
     (A2 §2.5) và tuần khai giảng WeekPicker neo lần đầu (mũi tên khoá tới khi neo xong) — PTA rà #2144 ④: gõ số lớp / đổi kiểu TRƯỚC khi tuần nạp
     xong vẫn là "đang sửa". Ô GV trống `''` = chưa chọn. */
  const chup = JSON.stringify([branchId, kieu, loTrinh, chuongTrinh, so, startPeriodId,
    Object.entries(chon).filter(([, v]) => v !== '').sort(([a], [b]) => a.localeCompare(b))]);
  const tuanDau = useRef<number | null>(macDinh?.startPeriodId ?? null);
  if (tuanDau.current === null && startPeriodId !== null) tuanDau.current = startPeriodId;
  const cn0 = macDinh?.branchId ?? cnGoiY;
  const goc = branches.data && tuanDau.current !== null ? JSON.stringify([cn0, kieu0, loTrinh0, chuongTrinh0, so0, tuanDau.current, []]) : null;
  const daSua = !daTao && (goc !== null ? chup !== goc : so !== so0 || kieu !== kieu0 || chuongTrinh !== chuongTrinh0 || loTrinh !== loTrinh0 || Object.values(chon).some((v) => v !== ''));

  const tao = async () => {
    lf.bam();
    if (loi.length || loiPc.length) return;
    setBusy(true);
    try {
      const r = await api.post<{ id: number; code: string }>('/classes', {
        branchId, chuongTrinh: ct, loTrinh: lt, so, startPeriodId, slots, previousClassId: macDinh?.previousClassId,
      });
      flushSync(() => setDaTao(true));   // P1-16: đánh dấu đã lưu NGAY khi máy chủ trả về, rồi mới tải lại danh sách / đóng / chuyển trang
      invalidate('/classes'); invalidate('/ref/classes'); invalidate('/hoc-vien-lop'); invalidate('/my-work');
      toast.push('ok', t('Đã tạo lớp {code}', { code: r.code }));
      onDone?.(r);
      if (moHoSo !== false) navigate(`/hoc-vien/lop/${r.id}`); else onClose();
    } catch (e: any) { toast.push('error', e.message); } finally { setBusy(false); }
  };


  const nutCheDo = macDinh ? null : (
    <PhanDoan nhan={t('Số lớp tạo')} giaTri={cheDo} muc={[{ v: 'mot', nhan: t('Một lớp') }, { v: 'nhieu', nhan: t('Nhiều lớp') }]}
      onChon={(v) => {
        /* Lần đầu sang Nhiều lớp: dòng 1 lấy theo form một lớp. */
        if (v === 'nhieu' && !luoi) {
          setLuoi({ daSua, dong: [dongMoi({ branchId, chuongTrinh: ct, loTrinh, so, soTay: so !== '', startPeriodId })] });
        }
        setCheDo(v as 'mot' | 'nhieu');
      }} />
  );
  if (cheDo === 'nhieu' && luoi) {
    return (
      <LuoiTaoLop cheDo={nutCheDo} luoi={luoi} branches={dsCn} onClose={onClose}
        setLuoi={(f) => setLuoi((l) => (l ? f(l) : l))} />
    );
  }

  const loiPcDau = loiPc[0] ? `${oList.find((o) => o.khoa === loiPc[0].khoa || o.gop?.includes(loiPc[0].khoa))?.nhan ?? ''}: ${dich(loiPc[0].lyDo)}` : undefined;

  return (
    <KhungPanel tieuDe={khoa ? t('Mở lớp mới') : t('Tạo lớp mới')} ngCanh={khoa} longTrong={!!khoa && !quayLai} quayLai={quayLai} onDong={onClose}
      chan={{
        /* 6c (lỗi 5): số lớp đã gõ hoặc GV đã chọn chưa tạo lớp → ✕ hỏi. K4-L09: cả lưới Nhiều lớp đang soạn dở ở tab bên. */
        daSua: daSua || !!luoi?.daSua,
        chinh: (
          <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={tao}
            disabled={busy || loiPc.length > 0 || !branches.data || cnNgoaiQuyen} title={loiPcDau}>{khoa ? t('Mở lớp') : t('Tạo lớp')}</button>
        ),
        conThieu,
      }}>
      <div className="space-y-3 pt-3.5">
        {branches.error && <ErrorState message={branches.error.message} hint={branches.error.hint} status={branches.error.status} onRetry={branches.reload} />}
        {cnNgoaiQuyen && <p role="alert" className="m-0 text-sm text-late">{t('Bạn chưa có quyền tạo lớp ở chi nhánh này — nhờ Head chi nhánh mở lớp.')}</p>}
        {nutCheDo}
        {khoa ? (
          <div className="grid grid-cols-2 gap-2.5">
            <Truong nhan={t('Chương trình')}><input className="field w-full" value={kieu === 'FT' ? 'Fast Track' : kyHieuLop(ct, lt) ?? ct} disabled /></Truong>
            <Truong nhan={t('Chi nhánh')}><input className="field w-full" value={branch?.name ?? (cnDangTai ? '…' : O_TRONG)} disabled /></Truong>
            {kieu === 'FT' && (
              <div className="col-span-2"><Truong nhan={t('Lịch MT mặc định')} as="div">
                <PhanDoan nhan={t('Lịch MT mặc định')} giaTri={loTrinh} onChon={setLoTrinh} muc={(routes.data ?? []).map((r) => ({ v: r.code, nhan: r.code, title: r.name }))} />
              </Truong></div>
            )}
          </div>
        ) : <>
        <Truong nhan={t('Chi nhánh')} batBuoc loi={loiHien('chi-nhanh')}>
          <select className="field w-full" {...o('chi-nhanh')} value={branchId ?? ''} disabled={cnDangTai} aria-busy={cnDangTai || undefined}
            onChange={(e) => { setBranchId(e.target.value ? Number(e.target.value) : null); setChon({}); }}>
            <option value="">{t('— Chọn chi nhánh —')}</option>
            {dsCn.map((b) => <option key={b.id} value={b.id}>{b.name} ({b.code})</option>)}
          </select>
        </Truong>

        <Truong nhan={t('Kiểu lớp')} as="div">
          <PhanDoan nhan={t('Kiểu lớp')} giaTri={kieu} onChon={(v) => setKieu(v as Kieu)}
            muc={[{ v: 'FT', nhan: 'Fast Track' }, { v: 'THUONG', nhan: t('Lớp thường') }]} />
        </Truong>

        {kieu === 'FT' ? (
          /* #9 (G4-16): lộ trình theo EM (#1329) — lộ trình của lớp chỉ là lịch MT mặc định cho em mới vào. */
          <Truong nhan={t('Lịch MT mặc định')} as="div">
            <PhanDoan nhan={t('Lịch MT mặc định')} giaTri={loTrinh} onChon={setLoTrinh}
              muc={(routes.data ?? []).map((r) => ({ v: r.code, nhan: r.code, title: r.name }))} />
          </Truong>
        ) : (
          <Truong nhan={t('Chương trình')} as="div" phu={CHO_TAO_PRE_FOU ? undefined : t('Mở cùng đợt cập nhật hệ môn học')}>
            <PhanDoan nhan={t('Chương trình')} giaTri={chuongTrinh} onChon={setChuongTrinh}
              muc={chuongTrinhThuong(programmes.data).map((c) => ({
                v: c, nhan: kyHieuLop(c, null) ?? c, tat: c === 'PREFOU' && !CHO_TAO_PRE_FOU,
                title: c === 'PREFOU' && !CHO_TAO_PRE_FOU ? t('Mở cùng đợt cập nhật hệ môn học') : undefined,
              }))} />
          </Truong>
        )}
        </>}

        <div>
          <Truong nhan={t('Số lớp')} batBuoc luat={t('1–4 chữ số, được thêm một chữ cái cuối (101A)')} loi={loiHien('so')}>
            <input className="field w-28 tabular-nums" aria-label={t('Số lớp')} {...o('so')} inputMode="numeric" autoComplete="off"
              value={so} onChange={(e) => setSo(locSoLop(e.target.value))} />
          </Truong>
          <p className="m-0 mt-2 text-sm tabular-nums" aria-live="polite">
            {ma
              ? <>{t('Lớp sẽ là')} <strong className="text-slate-100">{ma}</strong></>
              : <span className="text-slate-500">{t('Lớp sẽ là')} {branch?.code ?? '…'} {kyHieuLop(ct, lt)} …</span>}
          </p>
        </div>

        <Truong nhan={t('Tuần khai giảng')} as="div" batBuoc={kieu === 'THUONG'} loi={loiHien('tuan')}>
          <div {...o('tuan')}><WeekPicker periodId={startPeriodId} label={null} scope="planning" onPeriod={setStartPeriodId} /></div>
        </Truong>
        {lopSeCo && <p className="m-0 text-xs text-slate-400 tabular-nums">{t('Lớp này sẽ có: {x}', { x: lopSeCo })}</p>}
      </div>

      {ganDuoc && <Khoi tieuDe={t('Phân công')} luat={oList.length === 1 ? undefined : t('Mỗi ô một người. Một người nhận nhiều ô được. Thiếu ô nào vẫn tạo được lớp — bổ sung ở hồ sơ lớp.')}>
        <LuoiPhanCong oList={oList} chon={chon} nguoi={teachers.data ?? []} loi={loiPcO} oId={lf.oId} chuongTrinh={ct}
          onChon={(khoa, v) => setChon((c) => dienTheoGvcn(oList, { ...c, [khoa]: v }, khoa, v, teachers.data ?? [], ct))} />
        <NutTachFou fou={fou} />
        {/* AUDIT-1611 A2-27: câu luật vào ⓘ của khối; chỉ giữ câu trạng thái Pre FOU. */}
        {oList.length === 1 && <p className="m-0 text-xs text-slate-500">{ct === 'PREFOU' ? t('Lớp Pre FOU không chia môn — GVCN dạy luôn.') : t('Lớp không chia môn, chỉ có GVCN')}</p>}
      </Khoi>}
    </KhungPanel>
  );
}

/** Lỗi luật phân công của một ô; ô gộp (FOU "L · R · G+V") nhận lỗi của môn nó chứa. */
export function loiTaiO(loiPc: readonly LoiPhanCong[], oList: readonly OPhanCong[], khoa: string): string | null {
  const gop = oList.find((o) => o.khoa === khoa)?.gop ?? [];
  return loiPc.find((l) => l.khoa === khoa || gop.includes(l.khoa))?.lyDo ?? null;
}

/**
 * Q31-5 — lớp FOU mặc định 2 ô môn "L · R · G+V" và "P"; "Tách từng môn" ra 4 ô (người đã chọn đi theo). Gộp lại chỉ được khi L, R, G+V
 * cùng một người (hoặc trống). `gop` null = chương trình không có ô gộp (không hiện nút).
 */
export function useTachFou(ct: string | null, kyNang: readonly string[], chon: Record<string, number | ''>,
  setChon: (f: (c: Record<string, number | ''>) => Record<string, number | ''>) => void) {
  const [tach, setTach] = useState(false);
  const gop = oPhanCong(ct, kyNang, { tach: false }).find((o) => o.gop)?.gop ?? null;
  const coTheGop = !!gop && new Set(gop.map((k) => chon[k]).filter(Boolean)).size <= 1;
  return {
    oList: oPhanCong(ct, kyNang, { tach }), tach, gop, coTheGop, setTach,
    doi: () => { if (gop) setChon((c) => chonKhiDoiTach(c, gop, !tach)); setTach(!tach); },
  };
}

/** Link nhỏ dưới lưới phân công lớp FOU: "Tách từng môn" / "Gộp L · R · G+V" + câu dẫn hai giáo viên (Q31-5). */
export function NutTachFou({ fou, chiXem }: { fou: ReturnType<typeof useTachFou>; chiXem?: boolean }) {
  if (!fou.gop) return null;
  const tat = fou.tach && !fou.coTheGop;
  return (
    <div className="flex flex-wrap items-center gap-x-3 text-xs text-slate-400">
      <span>{t('FOU thường 2 GV: L · R · G+V và P.')}</span>
      {!chiXem && (
        <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 text-xs disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-0"
          disabled={tat} title={tat ? t('L, R, G+V đang do nhiều người dạy') : undefined} onClick={fou.doi}>
          {fou.tach ? t('Gộp L · R · G+V') : t('Tách từng môn')}
        </button>
      )}
    </div>
  );
}

/**
 * Lưới ô phân công (mockup 21 mục 1, 4) — Tạo lớp và Sửa phân công dùng chung: nhãn trái cùng bề rộng, mỗi ô MỘT người,
 * lỗi một dòng dưới ô. `nhanTrong` thay chữ mục rỗng (dữ liệu cũ nhiều người một ô hiện cả tên); có `nhanTrong` thì ✕ = Chưa có (Đợt 66b).
 * PR-O-CHON (chủ sản phẩm 07/10): ô là `ChonNguoi` kiểu `ds` — gõ tên rồi chọn ở danh sách bên dưới, đúng danh sách `nguoi`.
 */
export function LuoiPhanCong({ oList, chon, onChon, nguoi, loi, oId, nhanTrong, chiXem, chuongTrinh = null, oMo = null, khoa = false, duoi }: {
  oList: OPhanCong[]; chon: Record<string, number | ''>; onChon: (khoa: string, v: number | '') => void; oId: (khoa: string) => string;
  nguoi: { id: number; name: string; classCount: number; skills?: string[] }[];
  loi: (khoa: string) => string | null; nhanTrong?: (khoa: string) => string | undefined; chiXem?: boolean;
  /** Mã chương trình lớp — gợi ý theo `kyNangGoiY` (ô W/G+V → người khai W1/W2; ô P → S). */
  chuongTrinh?: string | null;
  /** AUDIT-1611 B3-11: ô vừa bấm "Đổi" ở dải GV hồ sơ lớp — focus + mở danh sách chọn ngay. */
  oMo?: string | null;
  /** Đợt 36b: đang lưu một ô → khoá mọi ô; `duoi` = dòng lưu ngay dưới ô. */
  khoa?: boolean; duoi?: (khoa: string) => ReactNode;
}) {
  /* MH6, T55, Q7: GỢI Ý = người khai kỹ năng hợp ô đứng trước + dòng phụ "dạy được …"; KHÔNG tự điền. Ô GVCN không gợi ý. */
  const hop = (o: OPhanCong, t: { skills?: string[] }) => {
    /* Ô gộp FOU: người khai MỘT trong L / R / W1 / W2 là gợi ý (Q31-5). */
    const can = (o.gop ?? (o.skill ? [o.skill] : [])).flatMap((k) => kyNangGoiY(chuongTrinh, k));
    return (t.skills ?? []).filter((k) => can.includes(k));
  };
  const xep = (o: OPhanCong) => [...nguoi].sort((a, b) => Number(hop(o, b).length > 0) - Number(hop(o, a).length > 0));
  return (
    <div className="grid grid-cols-[6rem_minmax(0,1fr)] items-start gap-x-2.5 gap-y-1.5">
      {oList.map((o) => {
        const l = loi(o.khoa);
        return (
          <div key={o.khoa} className="contents">
            <label htmlFor={oId(o.khoa)} className="pt-3 text-xs font-bold text-slate-200 max-sm:pt-4">{o.nhan}</label>
            <ChonNguoi id={oId(o.khoa)} nhom="giao_vien" choToi={false} choNgoai={false} disabled={chiXem || khoa} invalid={!!l} tuMo={!chiXem && o.khoa === oMo}
              ariaLabel={t('{nhan}: chọn giáo viên', { nhan: o.nhan })} choTrong={t('Chưa có')} macDinhTrong={nhanTrong?.(o.khoa)} xBo={!!nhanTrong}
              anh ds={xep(o).map((t) => ({ id: t.id, ten: t.name, phu: phuGv(t, nhanDayDuoc(chuongTrinh, o, t.skills ?? [])) }))}
              value={chonNguoi(chon[o.khoa], nguoi, (t) => phuGv(t, nhanDayDuoc(chuongTrinh, o, t.skills ?? [])))}
              onChange={(v) => onChon(o.khoa, v?.kieu === 'tai_khoan' ? v.id : '')} />
            {l && <span className="col-start-2 -mt-0.5 text-xs text-late">{dich(l)}</span>}
            {duoi && <div className="col-start-2 empty:hidden [&>span]:mx-0">{duoi(o.khoa)}</div>}
          </div>
        );
      })}
    </div>
  );
}

/** Dòng phụ một GV trong ô phân công: `3 lớp · dạy được L, R` (PR-S6F-a: tên môn theo chương trình lớp, không mã FT). */
export function phuGv(gv: { classCount: number }, dayDuoc: string[] = []): string {
  return [gv.classCount ? t('{n} lớp', { n: gv.classCount }) : '', dayDuoc.length ? t('dạy được {ds}', { ds: dayDuoc.join(', ') }) : ''].filter(Boolean).join(' · ');
}

/** Giá trị ô `ChonNguoi` từ id đã chọn; id không có trong danh sách (đang tải) hiện "…". */
export function chonNguoi<T extends { id: number; name: string }>(id: number | '' | undefined, ds: T[], phu: (t: T) => string): NguoiChon | null {
  if (!id) return null;
  const t = ds.find((x) => x.id === id);
  return { kieu: 'tai_khoan', id, ten: t?.name ?? '…', phu: t ? phu(t) : undefined };
}

/** Một hàng lựa chọn trong form: `NutChon` (đang chọn nền nhấn nhạt + viền nhấn + ✓, không `btn-primary` — B3, Q19). */
export function PhanDoan({ nhan, giaTri, onChon, muc }: {
  nhan: string; giaTri: string; onChon: (v: string) => void;
  muc: { v: string; nhan: string; tat?: boolean; title?: string }[];
}) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={nhan}>
      {muc.map((m) => (
        <NutChon dau={null} key={m.v} nho chon={m.v === giaTri} disabled={m.tat} title={m.title} className="disabled:opacity-40"
          onClick={() => onChon(m.v)}>{m.nhan}</NutChon>
      ))}
    </div>
  );
}
