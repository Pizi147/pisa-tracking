import { useEffect, useMemo, useRef, useState } from 'react';
import { LOP_DA_LUU } from '../../ui/KhuonViec.tsx';
import { useApi } from '../../lib/useApi.ts';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { KhungPanel } from '../../ui/KhungPanel.tsx';
import { LuoiTrongPanel } from '../../ui/LuoiTrongPanel.tsx';
import { KHOA_CHAM_SPEAKING, dotGvCham, quyCheChamSpeaking } from '@shared/domain/index.ts';
import { KhoiDauCham } from './PanelNhapDiemTuan.tsx';
import { suaDuoc } from '../fasttrack/ScoreEntry.tsx';
import { LuoiFT, type FtSheet } from '../cham/LuoiFT.tsx';
import { conTroVaoO } from '../cham/LuoiChamLop.tsx';
import { NutGvCham, useGvChamCot } from '../cham/GvCham.tsx';
import type { NguoiChon } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import { TinLop } from './TinLop.tsx';
import { type Dong, type DuLieu, type Lop, duongChamSpeaking, gom, hanSom, laMt0, lopKe, lopNayChung, soCho, tuanCuaLop } from './chamSpeakingChung.ts';
import { MuiChev } from '../../ui/HangNhom.tsx';

/**
 * CHẤM SPEAKING (OV-14c; V6 GD-2; S-CHEO-CN 16/11; KHUÔN A 25/11 — mockup `thiet-ke/v26/cham-speaking.html`) — panel của MỘT LỚP trong việc chung "Chấm Speaking"
 * (GV Speaking chấm chéo S). Danh sách lớp là `ChamSpeakingMuc` (mỗi lớp một dòng); bấm dòng → panel này của đúng lớp đó (`lop`, địa chỉ `?lc=`): ô "GV chấm"
 * (lớp × đợt mới nhất, lưu máy chủ — `useGvChamCot`) + ĐÚNG lưới FT (`LuoiFT`, cột Speaking) + ngăn "Đã có điểm · n bài". Chân: "Lớp tiếp: {mã} ›" (theo thứ tự
 * danh sách) → hết lớp "Việc tiếp ›". Lớp thuộc "Chi nhánh khác" (không có trong hàng đợi chính) tải `?cn=khac` — không vào số việc.
 * Dữ liệu dùng chung với danh sách (`dungBanLuu`): mở panel không thêm request.
 */
export function PanelChamSpeaking({ onDong, onDaLam, lop: lopUrl = null, onLop = null, onTiep = null, nguoi = null }: { onDong: () => void; onDaLam: () => void;
  /** CV-SUA-1011: QL theo dõi việc GV này ("Của GV") — hàng đợi của GV đó; ô sửa được theo quyền người xem. */
  nguoi?: number | null;
  /** R1-LUU-TIEP: việc kế (Công việc) — "Việc tiếp ›" ở chân panel khi hết lớp. */
  onTiep?: (() => void) | null;
  /** Lớp đang mở (mã lớp, địa chỉ `?lc=`); không có → lớp đầu còn bài. */
  lop?: number | null;
  /** Báo nơi gọi lớp vừa chọn ("Lớp tiếp ›") để giữ trên địa chỉ. */
  onLop?: ((classId: number) => void) | null;
}) {
  const { data, error, reload } = useApi<DuLieu>(duongChamSpeaking(nguoi, false), [nguoi], { dungBanLuu: true });
  const [lopNoi, setLopNoi] = useState<number | null>(lopUrl);
  useEffect(() => { setLopNoi(lopUrl); }, [lopUrl]);
  const dsChinh = useMemo(() => gom(data?.rows ?? []), [data]);
  /* Lớp không có trong hàng đợi chính = lớp của "Chi nhánh khác" → tải `?cn=khac` (danh sách đã mở mục đó thì có sẵn bản — `dungBanLuu`). */
  const laKhac = lopNoi !== null && !!data && !dsChinh.some((l) => l.classId === lopNoi);
  const khac = useApi<DuLieu>(laKhac ? duongChamSpeaking(nguoi, true) : null, [nguoi, laKhac], { dungBanLuu: true });
  const dsKhac = useMemo(() => gom(khac.data?.rows ?? []), [khac.data]);
  const ds = laKhac ? dsKhac : dsChinh;
  const dl = laKhac ? khac.data : data;
  /* N251: hết bài chờ → vẫn mở lớp đầu (ngăn "Đã có điểm" sửa được), không màn chữ rỗng. */
  const hien = lopNoi !== null ? ds.find((l) => l.classId === lopNoi) ?? null : dsChinh.find((l) => soCho(l.rows)) ?? dsChinh[0] ?? null;
  /* K3 chân: "✓ Đã lưu n bài" — số lần lưu trong lần mở panel này (cả chi nhánh khác). */
  const [soLuu, setSoLuu] = useState(0);
  /* KHUÔN A: việc chung còn bài ở lớp khác → KHÔNG báo "đã làm" (sẽ ẩn cả danh sách lớp sau lần lưu đầu); chỉ báo khi hàng đợi hết hẳn. */
  const daLuu = () => { setSoLuu((n) => n + 1); reload(); };
  const hetHet = soLuu > 0 && data?.soBai === 0;
  useEffect(() => { if (hetHet) onDaLam(); }, [hetHet]);   // eslint-disable-line react-hooks/exhaustive-deps -- một lần khi hết
  /* Chi nhánh khác không vào số việc — chỉ tải lại phần đó. */
  const daLuuKhac = () => { setSoLuu((n) => n + 1); khac.reload(); };
  /* Đợt 87: "Lớp tiếp ›" đặt con trỏ vào ô trống đầu của lớp đó, như panel Nhập điểm. */
  const [conTro, setConTro] = useState<number | null>(null);
  const doiLop = (l: Lop) => { setConTro(l.classId); setLopNoi(l.classId); onLop?.(l.classId); };
  const ke = hien ? lopKe(ds, hien) : null;
  const onHet = () => (ke ? { nhan: t('Lớp tiếp: {lop} ›', { lop: ke.classCode }), onClick: () => doiLop(ke) } : onTiep ? { nhan: t('Việc tiếp ›'), onClick: onTiep } : null);
  const hetLop = !!hien && soCho(hien.rows) === 0;
  /* Ảnh chụp tập bài chờ lúc mở lớp: bài vừa chấm đứng nguyên trong lưới (không nhảy sang "Đã có điểm" giữa phiên chấm) tới khi đóng panel / đổi lớp. */
  const luoi = useRef<{ khoa: string; cho: ReadonlySet<number> } | null>(null);
  if (hien && luoi.current?.khoa !== hien.khoa) luoi.current = { khoa: hien.khoa, cho: new Set(hien.rows.filter((r) => r.cho).map((r) => r.attemptId)) };
  const trongLuoi = (r: Dong) => r.cho || !!luoi.current?.cho.has(r.attemptId);
  /* N627: đầu panel nói về mọi bài của lưới chờ (lớp hết bài: mọi bài đã có điểm), dưới tên HV chỉ ghi phần khác đầu panel. */
  const oLuoi = hien?.rows.filter(trongLuoi) ?? [];
  const nguon = (oLuoi.length ? oLuoi : hien?.rows ?? []).map((r) => ({ ...r, cho: true }));
  const tuan = tuanCuaLop(nguon), mt0 = laMt0(nguon), nay = lopNayChung(nguon);   // N475
  const motTuan = new Set(nguon.map((r) => r.weekStart)).size === 1 ? nguon[0].weekStart : undefined;
  const dau = {
    /* GD-1b (lời 24): không ghi "Việc chung" — cùng dạng đầu panel việc khác ("Việc · {tab}"). */
    loai: t('Việc · Chấm Speaking'),
    /* CV-4 (mockup v30 b2): dòng phụ = lớp · mã tuần (nhiều tuần = tuần xa nhất + "+"); hạn ở khối đầu, số còn ở chân. */
    /* Hết bài của lớp: "đã chấm n bài" (mockup A3). */
    dong2: hien ? [<TinLop key="w" phan={[hien.classCode, mt0 ? `MT0 ${tuan}`.trim() : tuan, nay ? nayO(nay) : ''].filter(Boolean)} />, ...(hetLop ? [<TinLop key="n" phan={[t('đã chấm {n} bài', { n: hien.rows.length })]} />] : [])] : [],
  };
  const tiep = onHet();
  const chinh = tiep ? <button type="button" className={hetLop || !hien ? 'btn btn-primary min-h-[44px] sm:min-h-0' : 'btn min-h-[44px] sm:min-h-0'} onClick={tiep.onClick}>{tiep.nhan}</button> : null;
  /* CV-4 (mockup b2 chân): số bài còn của lớp (K3-L17: một HV thi hai lượt là hai ô, đếm bài cho khớp bảng) + dấu đã lưu khi có lần lưu trong lần mở này. */
  const demLuu = soLuu > 0 || (hien && !hetLop) ? (
    <span role="status" className="text-[13px]">{soLuu > 0 && <span className={`font-semibold ${LOP_DA_LUU}`}>✓ {t('Đã lưu {n} bài', { n: soLuu })}</span>}
      {hien && !hetLop && <span className="tabular-nums text-dim">{soLuu > 0 ? ' · ' : ''}{t('còn {n} bài', { n: soCho(hien.rows) })}</span>}</span>
  ) : undefined;
  return (
    <KhungPanel hd="nhap-diem" tieuDe={t('Chấm Speaking')} dau={dau} loai={dau.loai} onDong={onDong}
      /* GD-4b Q10 / Q12: `nguoi` = hàng đợi của GV khác (QL theo dõi, nhập hộ). */
      quyChe={data?.rows.length ? quyCheChamSpeaking(nguoi != null) : null}
      chan={{ trai: demLuu, chinh: chinh ?? undefined }}>
      {error ? <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} />
        : !data || (laKhac && !khac.data && !khac.error) ? <div className="pt-3"><Skeleton rows={6} /></div>
          : khac.error && laKhac ? <ErrorState message={khac.error.message} hint={khac.error.hint} status={khac.error.status} onRetry={khac.reload} />
            : !hien || !dl ? <p role="status" className={`m-0 pt-4 text-[14px] font-semibold ${LOP_DA_LUU}`}>✓ {t('Đã chấm hết')}</p>
              : <>
                <div className="pt-4"><KhoiDauCham it={{ key: KHOA_CHAM_SPEAKING, mine: false, owner: null, ownerId: null, due: hetLop ? null : hanSom(hien.rows) }} /></div>
                <ThanLop key={hien.khoa} n={hien} trongLuoi={trongLuoi} dauTuan={motTuan} dauNay={nay} onDaLuu={laKhac ? daLuuKhac : daLuu} onHet={onHet} gvChamCot={dl.gvChamCot} datConTro={conTro === hien.classId} />
              </>}
    </KhungPanel>
  );
}

const nayO = (lop: string) => t('nay ở {lop}', { lop });   // N475: HV đã sang lớp khác

/** Thân panel của một lớp: ô "GV chấm" + lưới FT bài chờ + ngăn con "Đã có điểm". Tuần, lớp mới dưới tên HV CHỈ khi khác đầu panel (`dauTuan`, `dauNay`; N627). */
function ThanLop({ n, trongLuoi, dauTuan, dauNay, onDaLuu, onHet, gvChamCot, datConTro }: {
  trongLuoi: (r: Dong) => boolean;
  /** Tuần đã ghi ở đầu panel; `undefined` = bài chờ ở nhiều tuần. */
  dauTuan: string | null | undefined;
  dauNay: string | null;
  datConTro: boolean;
  gvChamCot?: { chon: Record<string, NguoiChon | null>; macDinh: NguoiChon | null };
  n: Lop; onDaLuu: () => void; onHet: () => { nhan: string; onClick: () => void } | null;
}) {
  /* Ô "GV chấm" nhớ theo lớp × đợt: đợt của tuần mới nhất (dòng đầu — `gom` xếp tuần mới trên); chọn một lần dùng cho mọi bài lưu ở lớp này. */
  const moi = n.rows.filter((r) => r.weekStart === n.rows[0]?.weekStart);
  const periodId = moi[0]?.cell.periodId ?? null;
  const dot = dotGvCham(periodId, moi.map((r) => r.attemptNo));
  const tuMayChu = !gvChamCot ? null : dot && `${n.classId}:${dot}` in gvChamCot.chon ? gvChamCot.chon[`${n.classId}:${dot}`] : gvChamCot.macDinh;
  const [gv, setGv] = useGvChamCot(n.classId, dot, tuMayChu);
  const luot = (r: Dong) => (r.mt0Sos ? 'MT0' : `MT${r.attemptNo}`);
  const dong = (r: Dong, phu: string | null) => ({ ...r, lopNay: r.lopNay === dauNay ? undefined : r.lopNay, phu });
  const bc = n.rows.filter(trongLuoi), bd = n.rows.filter((r) => !trongLuoi(r));
  const khacTuan = (rs: Dong[]) => rs.some((r) => r.weekStart !== dauTuan);
  /* Cùng tuần mà nhiều lượt: lưới không hiện cột tuần nên không tự ghi "MTn". */
  const ghiLuot = !khacTuan(bc) && new Set(bc.map(luot)).size > 1;
  const cho = bc.map((r) => dong(r, ghiLuot ? luot(r) : null));
  /* GOPY-S (N42): chỉ người chấm đã ghi, người nhập không phải người chấm. N104 (chủ SP 01/12): bỏ giờ chấm (+ cột Kết quả, `anKetQua`). */
  const gvCua = (r: Dong) => (r.cell.gvCham?.ten ? t('GV chấm: {ten}', { ten: r.cell.gvCham.ten }) : null);
  const gvChung = new Set(bd.map(gvCua)).size === 1 ? gvCua(bd[0]) : null;
  const daCo = bd.map((r) => dong(r, gvChung ? null : gvCua(r)));
  const khung = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!datConTro) return undefined;
    const id = requestAnimationFrame(() => { const o = khung.current?.querySelector<HTMLElement>('[data-trong]'); if (o) conTroVaoO(o); });
    return () => cancelAnimationFrame(id);
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps -- một lần khi sang lớp (`key` theo lớp)
  const sua = n.rows.some((r) => suaDuoc(r.cell));
  const sheet = (rs: Dong[]): FtSheet => ({
    classId: n.classId, classCode: n.classCode, branchName: '',
    /* Một tuần trong lưới → đợt đó; nhiều tuần → không gắn đợt (tuần ghi ở từng dòng). */
    period: periodId !== null && rs.length && rs.every((r) => r.cell.periodId === periodId) && rs[0].weekStart
      ? { id: periodId, code: rs[0].cell.periodCode ?? '', weekStart: rs[0].weekStart, weekEnd: '' } : null,
    editableSkills: sua ? ['speaking'] : [], rows: rs,
  });
  return (
    <div ref={khung} className="pb-1 pt-4">
      {sua && dot && cho.length > 0 && <div className="max-w-[420px] pb-4"><NutGvCham hang nhan={t('GV chấm')} value={gv} onChange={setGv} /></div>}
      {/* CV-4 (mockup b2 `.lc-s`): lưới bài chờ trong khung viền như lưới Nhập điểm — cột HV · S. */}
      {cho.length > 0 && <LuoiTrongPanel className="luoi-trong-panel luoi-khung"><LuoiFT data={sheet(cho)} onReload={onDaLuu} chiCot={['speaking']} gon anKetQua hienTuan={khacTuan(bc)} gvCham={gv} onHet={onHet} /></LuoiTrongPanel>}
      {daCo.length > 0 && (
        <details className="mt-1" open={!cho.length || undefined}>
          <summary className="flex min-h-[44px] cursor-pointer list-none sm:min-h-[40px] items-center gap-2 px-3 text-[13px] font-semibold text-slate-400">
            <span>{t('Đã có điểm · {n} bài', { n: daCo.length })}{gvChung && ` · ${gvChung}`}</span><MuiChev noi nho mo={false} />
          </summary>
          <LuoiFT data={sheet(daCo)} onReload={onDaLuu} chiCot={['speaking']} gon anKetQua hienTuan={khacTuan(bd)} gvCham={gv} />
        </details>
      )}
    </div>
  );
}
