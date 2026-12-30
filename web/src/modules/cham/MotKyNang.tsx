/**
 * CHẤM TRÊN ĐIỆN THOẠI — MỘT KỸ NĂNG MỘT LÚC (mockup 05a §3, phương án A).
 *
 * Đúng cách giáo viên chấm thật: xong cả lớp một kỹ năng rồi mới sang kỹ năng khác. Không có bảng năm cột, không cuộn
 * ngang. Trên cùng là hàng chip chọn kỹ năng kèm "{đã nhập}/{tổng}"; dưới là danh sách học viên, mỗi em MỘT ô to.
 *
 * KHÔNG CÓ LUẬT THỨ HAI: ô điểm là chính các ô của lưới (`ODiemMt` → hộp nhập điểm, tấm trượt từ dưới; `ODiemThuong`) ở cỡ `lon`,
 * lưu bằng chính `useSaveScore` / `useLuuThuong`. Nên "-" = Vắng, ô đã có điểm sửa tại chỗ (lớp thường, NHAP-DIEM-b) / trong hộp (FT), "Lưu · em tiếp ›"
 * (FT) / Enter↓ (lớp thường) xuống em kế tiếp, Esc huỷ — y hệt trên máy tính.
 *
 * Kỹ năng mình được phân công đứng trước; kỹ năng khác vẫn chọn được để đối chiếu, nhưng ô chỉ đọc.
 */
import { NgaySinh } from '../classes/TenEm.tsx';
import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ENTRY_SKILLS, tenMon, tenMonNgan, tuanLich, type NguoiChon,
} from '@shared/domain/index.ts';
import { conThieuFt, dotGvCham, duongDotTest, duongHoSoHocVien, lyDoHuy, type NguCanhDs } from '@shared/domain/index.ts';
import { ChipDaHuy, OChuaCham } from '../../ui/Nhan.tsx';
import { fmtBand, skillLabel } from '../../lib/format.ts';
import { Level } from '../../ui/ui.tsx';
import {
  ChoNutDau, ODiemThuong, apDiemVuaLuu, useSaveScore, type Cell,
} from '../fasttrack/ScoreEntry.tsx';
import { NutNhanXet, ODiemMt } from '../fasttrack/HopNhapDiem.tsx';
import { GOI_Y_COT_MT, NutGvCham, useGvChamCot } from './GvCham.tsx';
import { DongThi, LuotChinhContext, nhanKyNangFt } from './DongThi.tsx';
import { useThaoTacO } from './thaoTacO.tsx';
import { DauLuu, DauO, LuoiFT, VIEN_LOI, chiConHuy, khacTuanFt, khopKn, nutTuanGoc, oTrongFt, tenDotFt, type FtSheet, type HangMo, type PhienO } from './LuoiFT.tsx';
import { usePhienCham, type OnHet } from './phienCham.ts';
import {
  LuoiThuong, OHuyGo, ketQuaCua, lichCua, oThuong, tongPhoBien, useLuuThuong, useMenuOThuong, type ThuongSheet,
} from './LuoiThuong.tsx';
import { dich, t } from '@shared/i18n/index.ts';

const KHONG_PHAN_CONG = t('Bạn không được phân công kỹ năng này');

type Chung = { onReload: () => void; kn?: string | null; hv?: number | null; onHet?: OnHet };

export function MotKyNang(p: Chung & ({ mode: 'ielts_band'; data: FtSheet; hangMo?: HangMo[]; tuanDangXem?: string | null; conNgoai?: number } | { mode: 'ratio'; data: ThuongSheet; anNutTao?: boolean; tuanDangXem?: string | null })) {
  return p.mode === 'ielts_band'
    ? <MotKyNangFt data={p.data} onReload={p.onReload} kn={p.kn ?? null} hv={p.hv ?? null} hangMo={p.hangMo ?? []} tuanDangXem={p.tuanDangXem ?? null} onHet={p.onHet} conNgoai={p.conNgoai ?? 0} />
    : <MotKyNangThuong data={p.data} onReload={p.onReload} kn={p.kn ?? null} hv={p.hv ?? null} anNutTao={p.anNutTao} tuanDangXem={p.tuanDangXem ?? null} />;
}

/**
 * KỸ NĂNG ĐANG CHỌN. Mở từ Lịch Test / Việc cần làm với `?kn=` thì chọn sẵn kỹ năng đó (`writing` = W1 của FT); không thì kỹ năng đầu
 * tiên của mình còn ô trống, rồi kỹ năng đầu tiên của mình, rồi kỹ năng đầu tiên.
 *
 * OV-11a (CV-5): `kn` truyền vào chỉ đặt chip LẦN ĐẦU; sau đó chỉ `?kn=` trên đường dẫn thật đổi mới đặt lại. `kn` của việc ở Công việc đổi
 * sau mỗi lần lưu (`/my-work` tải lại) — chip đang chọn GIỮ NGUYÊN, điểm không vào nhầm kỹ năng.
 */
function useKyNangChon(dsKn: string[], cuaMinh: (k: string) => boolean, conTrong: (k: string) => boolean, kn: string | null) {
  const tim = (x: string | null) => (x ? dsKn.find((k) => khopKn(k, x)) ?? null : null);
  const macDinh = () => tim(kn)
    ?? dsKn.find((k) => cuaMinh(k) && conTrong(k)) ?? dsKn.find(cuaMinh) ?? dsKn[0] ?? null;
  const [chon, setChon] = useState<string | null>(macDinh);
  const knUrl = useSearchParams()[0].get('kn');
  useEffect(() => {
    const k = tim(knUrl);
    if (k) setChon(k);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ theo `?kn=` trên đường dẫn
  }, [knUrl]);
  return [chon && dsKn.includes(chon) ? chon : macDinh(), setChon] as const;
}

/** Hàng chip kỹ năng: "L 3/8" — chữ tắt có tooltip tên đầy đủ (G-7); kỹ năng không phân công viền đứt. */
function HangChip({ ds, chon, onChon, ct = null }: {
  ds: { k: string; cuaMinh: boolean; daNhap: number; tong: number }[];
  chon: string | null; onChon: (k: string) => void;
  /** Mã chương trình lớp (lớp thường) — tên môn FOU G+V/P (MH2). FT: null. */
  ct?: string | null;
}) {
  return (
    <div className="flex flex-wrap gap-1 px-3 pt-3 pb-2" role="group" aria-label={t('Chọn kỹ năng để chấm')}>
      {ds.map(({ k, cuaMinh, daNhap, tong }) => {
        const on = k === chon;
        return (
          <button key={k} type="button" aria-pressed={on} onClick={() => onChon(k)}
            title={t('{tenMon} — đã nhập {daNhap}/{tong}{x}', { tenMon: tenMon(ct, k), daNhap, tong, x: cuaMinh ? '' : `. ${KHONG_PHAN_CONG}` })}
            className={`inline-flex items-center gap-1 min-h-[44px] min-w-[44px] justify-center px-2 rounded-full border text-sm tabular-nums ${
              on ? 'bg-[color:var(--accent-soft)] border-[color:var(--accent-line)] text-[color:var(--accent-strong)]'
                : cuaMinh ? 'border-[color:var(--line-strong)] text-slate-200'
                  : 'border-dashed border-[color:var(--line-strong)] text-slate-500'}`}>
            <span className="font-semibold">{tenMonNgan(ct, k)}</span>
            <span className={on ? '' : 'text-slate-500'}>{daNhap}/{tong}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Enter/↓ xuống em kế tiếp CÓ Ô NHẬP, ↑ lên — cùng cách của lưới (Enter bỏ qua ô chỉ đọc — R1-LUU-TIEP). */
function useDiChuyen() {
  const o = useRef<(HTMLInputElement | null)[]>([]);
  const di = (i: number, d: number, boChiDoc = false) => {
    for (let r = i + d; r >= 0 && r < o.current.length; r += d) {
      const el = o.current[r];
      if (el && !(boChiDoc && el.readOnly)) { el.focus(); el.select(); return; }
    }
  };
  const phim = (i: number) => (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === 'ArrowDown') { e.preventDefault(); di(i, 1, e.key === 'Enter'); }
    if (e.key === 'ArrowUp') { e.preventDefault(); di(i, -1); }
  };
  const dangKy = (i: number) => (el: HTMLInputElement | null) => { o.current[i] = el; };
  return { phim, dangKy };
}

/** Một dòng học viên: tên + TỐI ĐA một dòng phụ ngắn bên trái (G-3), một ô to bên phải. */
function DongHv({ studentId, active, ten, dob, href, nhanLuot, ds, phu, phuTitle, phuDo = false, luu, children, nhan, thi, mo = false, thuong = false }: {
  studentId: number; active: boolean; ten: string; dob?: string | null; href: string;
  /** TEN-HV-LINK: nhãn link hồ sơ lượt ('MT2', 'Progress Test') — tên em mở hồ sơ HV. */
  nhanLuot: string;
  /** R1-LUU-TIEP: danh sách lượt nguồn cho hồ sơ MT ("Lưu · em tiếp ›"). */
  ds?: NguCanhDs;
  /** LICH-TEST-GON: lớp thường — một lưới một bài, ghi ở hàng lớp (Lịch Test không lặp "{bài} ›" ở mọi em). */
  thuong?: boolean;
  /** OV-1d: em đã Kết thúc học / Lưu trữ — dòng mờ. */
  mo?: boolean;
  phu: string; phuTitle?: string; phuDo?: boolean; luu: React.ReactNode; children: React.ReactNode;
  /** Nhãn cạnh tên (em ngừng học). N33 ④: bỏ nhãn "Đủ điểm". */
  nhan?: React.ReactNode;
  /** Dòng "Thi W1 OCT" — chỉ hiện ở Điểm theo lớp (`DongThiContext`). */
  thi?: React.ComponentProps<typeof DongThi>['muc'];
}) {
  const luotChinh = useContext(LuotChinhContext);   /* LICH-TEST-GON: em cùng đợt chính (FT) / mọi em lớp thường → không ghi lại lượt */
  const anLuot = luotChinh !== null && (thuong || nhanLuot === luotChinh);
  return (
    <li data-hv={studentId}
      className={`flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 min-h-[60px] border-t ${mo ? 'row-muted' : ''} ${active ? 'row-active' : ''}`}
      style={{ borderColor: 'var(--line)' }}>
      {/* OV-14b: tên giữ ≥ 8rem (375: không vỡ từng chữ cái) — cụm ô chật thì xuống dòng dưới tên. */}
      <div className="min-w-[8rem] flex-1">
        <div className="min-w-0">
          {/* N55 (chủ SP 19/11): dòng tên chỉ có tên (không cắt "…"); "{lượt} ›" đầu dòng phụ, như lưới 1440. */}
          <Link className="ten-hv ten-ho-so max-sm:inline-flex max-sm:min-h-[40px] max-sm:items-end" to={duongHoSoHocVien(studentId)}>{ten}</Link>
          {nhan && <div className="mt-0.5">{nhan}</div>}
        </div>
        <div className="flex flex-wrap items-baseline gap-x-1.5 text-xs text-slate-500 min-w-0 tabular-nums">
          <NgaySinh dob={dob} />
          {!anLuot && <Link className="link whitespace-nowrap text-[13px] font-normal max-sm:inline-flex max-sm:min-h-[40px] max-sm:items-start max-sm:pt-0.5" to={href} state={ds ? { ds } : undefined}>{nhanLuot} ›</Link>}
          <span className={`truncate ${phuDo ? 'text-rose-300' : ''}`} title={phuTitle}>{phu}</span>
          {luu}
        </div>
        {thi && <DongThi muc={thi} />}
      </div>
      {children}
    </li>
  );
}

/* ------------------------------------------------------------------ Lớp Fast Track */

const oCua = (r: FtSheet['rows'][number], k: string): Cell | undefined => r.cells.find((c) => c.skill === k);
/** Ô tính vào "{đã nhập}/{tổng}" của chip: kỹ năng bắt buộc, không huỷ, không vắng chờ xếp lại. "-" tính là đã nhập. */
const tinhFt = (c: Cell | undefined): c is Cell => !!c && c.required && c.progress !== 'cancelled' && c.progress !== 'absent';

function MotKyNangFt({ data, onReload, kn, hv, hangMo, tuanDangXem, onHet, conNgoai }: {
  data: FtSheet; onReload: () => void; kn: string | null; hv: number | null; hangMo: HangMo[]; tuanDangXem: string | null; onHet?: OnHet;
  /** K5-06: như `LuoiFT` — bài còn thiếu của người xem ở các em bị lọc ra (màn hẹp). */
  conNgoai: number;
}) {
  const minh = useMemo(() => new Set(data.editableSkills), [data.editableSkills]);
  const dsKn = useMemo(
    () => [...ENTRY_SKILLS.filter((k) => minh.has(k)), ...ENTRY_SKILLS.filter((k) => !minh.has(k))] as string[],
    [minh],
  );
  /* CA3-9: 375 = 1440 — ô thi tuần khác tuần đang xem (`khacTuanFt`, như lưới) ghi mã tuần, không "Nhập", không đếm vào chip. */
  const khac = (c: Cell) => khacTuanFt(c, tuanDangXem);
  const tuanXem = tuanDangXem ?? data.period?.weekStart ?? null;
  const conTrong = (k: string) => data.rows.some((r) => { const c = oCua(r, k); return !r.ngungHoc && !!c && oTrongFt(c) && !khac(c); });
  const [chon, setChon] = useKyNangChon(dsKn, (k) => minh.has(k), conTrong, kn);
  /* Hộp đang mở (lượt × kỹ năng). R1-LUU-TIEP: "Lưu · bài tiếp ›" sang bài còn thiếu kế (cùng luật lưới máy tính); đổi kỹ năng → đổi chip. */
  const [mo, setMo] = useState<number | null>(null);
  const [moChon, setMoChon] = useState<string | null>(null);
  const phien = usePhienCham();
  /* K4-24: GV chấm chọn một lần cho cả lớp × tuần — cùng ô nhớ với tiêu đề cột S của lưới máy tính. */
  const dot = dotGvCham(data.period?.id, data.rows.map((r) => r.attemptNo));
  const [gvCot, setGvCot] = useGvChamCot(data.classId, dot, data.gvChamCot);
  const thaoO = useThaoTacO(data, onReload);

  if (data.rows.length === 0 || !chon) return <LuoiFT data={data} onReload={onReload} kn={kn} hv={hv} hangMo={hangMo} onHet={onHet} conNgoai={conNgoai} />;

  const chips = dsKn.map((k) => {
    const cs = data.rows.filter((r) => !r.ngungHoc).map((r) => oCua(r, k)).filter(tinhFt).filter((c) => !khac(c));   // OV-1d: em đã Kết thúc học / Lưu trữ không tính
    return { k, cuaMinh: minh.has(k), daNhap: cs.filter((c) => c.band !== null || !!c.noShow).length, tong: cs.length };
  });
  const nhieuMt = new Set(data.rows.map((r) => r.attemptNo)).size > 1;
  /* OV-11a (TE-12): cùng bộ lọc lưới máy tính — hàng chỉ còn ô "Đã huỷ" ở tuần đang xem không hiện. */
  const rows = data.rows.filter((r) => !chiConHuy(r, tuanDangXem));
  const dsAid = () => rows.map((r) => r.attemptId);
  const kyNangToi = dsKn.filter((k) => minh.has(k));
  const conThieu = (v: { khoa: number; kyNang: string }) => {
    const r = rows.find((x) => x.attemptId === v.khoa);
    const c = r && !r.ngungHoc ? oCua(r, v.kyNang) : undefined;
    return !!c && conThieuFt(c) && !khac(c);
  };
  const tiep = (aid: number, daLuu: boolean) => {
    const k = phien.tiep({ khoa: aid, kyNang: chon }, daLuu, conThieu, kyNangToi, dsAid);
    if (!k) return;
    if (k.kyNang !== chon) setChon(k.kyNang);
    setMo(k.khoa); setMoChon(k.kyNang);
  };
  const keMo = mo !== null && !phien.het ? phien.ke({ khoa: mo, kyNang: chon }, conThieu, kyNangToi, dsAid) : null;
  const tenKe = keMo && rows.find((r) => r.attemptId === keMo.khoa)?.studentName;
  const rowMo = mo !== null ? rows.find((r) => r.attemptId === mo) : undefined;
  const cellMo = rowMo && oCua(rowMo, chon);
  const hop: PhienO = {
    nhanTiep: keMo && tenKe ? (keMo.kyNang !== chon ? `${skillLabel(keMo.kyNang)} · ${tenKe}` : tenKe) : null,
    ketThuc: phien.het ? { phamVi: `${data.classCode} · ${tuanXem ? tuanLich(tuanXem) : tenDotFt(data)}`, daLuu: phien.soDaLuu(), conNgoai, nut: onHet?.() ?? null } : null,
    thaoTac: rowMo && cellMo ? thaoO.cua(rowMo, cellMo) : undefined,
  };

  return (
    <div>
      <HangChip ds={chips} chon={chon} onChon={setChon} />
      {/* VIEC-NHO-2: hàng "GV chấm S [tên ▾]" có viền ngay dưới chip — cả Điểm theo lớp xem theo MT (nhớ theo lớp × MT). */}
      {chon === 'speaking' && minh.has('speaking') && dot && (
        <NutGvCham hang nhan={t('GV chấm S')} value={gvCot} onChange={setGvCot} goiY={data.period ? undefined : GOI_Y_COT_MT} />
      )}
      <ul className="m-0 p-0 list-none">
        {rows.map((r) => (
          <DongFt key={r.attemptId} row={r} k={chon} nhieuMt={nhieuMt} lop={data.classCode} tuanDangXem={tuanDangXem} tuanXem={tuanXem}
            active={hv !== null && r.studentId === hv} onReload={onReload} gvMacDinh={gvCot}
            mo={mo === r.attemptId && moChon === chon} hop={mo === r.attemptId && moChon === chon ? hop : null} dsLuot={{ loai: 'luot', ids: rows.filter((x) => !x.ngungHoc).map((x) => x.attemptId), nhan: data.classCode }}
            onMo={(m) => { if (m) phien.mo(dsAid); else phien.dong(); setMo(m ? r.attemptId : null); setMoChon(chon); }}
            onTiep={(d) => tiep(r.attemptId, d)} />
        ))}
        {/* PR-DL: em chưa có lịch lượt này — hàng mờ cuối danh sách, không có ô. */}
        {hangMo.map((h) => (
          <li key={`mo-${h.studentId}`} data-hv={h.studentId} className="px-3 py-2 min-h-[60px] border-t text-slate-500"
            style={{ borderColor: 'var(--line)' }}>
            <div><Link className="ten-hv text-slate-500 di-trang" to={`/hoc-vien/${h.studentId}`}>{h.ten}</Link><NgaySinh dob={h.dob} /></div>
            <div className="text-xs text-slate-400">{h.chu}</div>
          </li>
        ))}
      </ul>
      {thaoO.hopTt}
    </div>
  );
}

function DongFt({ row, k, nhieuMt, lop, active, onReload, gvMacDinh, mo, hop, dsLuot, onMo, onTiep, tuanDangXem, tuanXem }: {
  row: FtSheet['rows'][number]; k: string; nhieuMt: boolean; lop: string; active: boolean; onReload: () => void;
  gvMacDinh: NguoiChon | null; tuanDangXem: string | null; tuanXem: string | null;
  mo: boolean; hop: PhienO | null; dsLuot: NguCanhDs; onMo: (mo: boolean) => void; onTiep: (daLuu: boolean) => void;
}) {
  const { save, status, lastError, retry, o, loi, luuLai, soLoi, coGuiLai, vuaLuu, xoaVuaLuu } = useSaveScore(row.attemptId, onReload, row.studentName);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- bảng tải lại (dòng mới) thì bỏ điểm tạm
  useEffect(() => { xoaVuaLuu(); }, [row]);
  const c0 = oCua(row, k);
  const c = c0 && apDiemVuaLuu(c0, vuaLuu[k]);
  const kv = row.result?.expectation ?? null;
  const phu = [kv !== null ? t('KV {x}', { x: fmtBand(kv) }) : null, row.lopCu ?? null]   // MT-CU-CHUYEN-LOP: MT thi ở lớp FT cũ
    .filter(Boolean).join(' · ');
  return (
    <DongHv studentId={row.studentId} active={active} ten={row.studentName} dob={row.dob} href={duongDotTest({ id: row.attemptId }, k)} nhanLuot={`MT${row.attemptNo}`} ds={dsLuot}
      phu={phu} phuTitle={kv !== null ? t('Kỳ vọng (KV) của lượt này: {fmtBand}', { fmtBand: fmtBand(kv) }) : undefined}
      luu={<DauLuu lon status={status} error={lastError} onRetry={coGuiLai ? retry : undefined} soLoi={soLoi} />}
      mo={!!row.ngungHoc}
      nhan={row.ngungHoc ? <Level tone="muted">{dich(row.ngungHoc)}</Level> : undefined}
      thi={row.cells.filter((x) => x.required && x.progress !== 'cancelled')
        .map((x) => ({ nhan: nhanKyNangFt(x.skill), weekStart: x.weekStart ?? null }))}>
      <div className={`shrink-0 flex items-center justify-end gap-1 rounded-md ${o[k] === 'loi' ? VIEN_LOI : ''}`} data-kn={k}
        data-trong={!row.ngungHoc && c && oTrongFt(c) && !khacTuanFt(c, tuanDangXem) ? '1' : undefined} data-luu={o[k]}>
        <DauO lon tt={o[k]} loi={loi[k]} onLuuLai={() => luuLai(k)} />
        {!c ? <span className="text-slate-500">—</span>
          /* CA3-9: cùng điều kiện ô tuần khác của lưới máy tính (`LuoiFT` › `oKhacTuan`). */
          : khacTuanFt(c, tuanDangXem) && !nutTuanGoc(c) ? (
            <span className="text-xs tabular-nums text-slate-500">{c.daChot?.doiSang ? t('Đã dời sang {doiSang}', { doiSang: c.daChot.doiSang }) : tuanLich(c.weekStart)}</span>
          ) : (
          <ODiemMt lon cell={c} mo={mo} onMo={onMo} onTiep={onTiep} onSave={(p, x) => save(k, p, x)} tuanXem={tuanXem} {...hop}
            gvMacDinh={k === 'speaking' ? gvMacDinh : null}
            ctx={{ attemptId: row.attemptId, tenHv: row.studentName, lop, luot: `MT${row.attemptNo}`, kyVong: kv, mt0: !!row.mt0Sos,
              bandTaskKia: k === 'writing1' ? oCua(row, 'writing2')?.band ?? null : k === 'writing2' ? oCua(row, 'writing1')?.band ?? null : undefined }} />
        )}
      </div>
    </DongHv>
  );
}

/* ------------------------------------------------------------------ Lớp thường */

type DongThuongRow = ThuongSheet['rows'][number];
/** Môn tính vào "{đã nhập}/{tổng}": có lịch, không huỷ, không vắng chờ xếp lại. Vắng đã dời = chưa nhập; chỉ "không dự thi" là xong (N410). */
const tinhThuong = (r: DongThuongRow, k: string) => {
  const s = lichCua(r, k);
  return !!s && s.progress !== 'cancelled' && s.progress !== 'absent';
};

function MotKyNangThuong({ data, onReload, kn, hv, anNutTao, tuanDangXem }: {
  data: ThuongSheet; onReload: () => void; kn: string | null; hv: number | null; anNutTao?: boolean; tuanDangXem: string | null;
}) {
  const skills = data.programme.skills;
  const minh = (k: string) => data.editableSkills.includes(k) || data.rows.some((r) => lichCua(r, k)?.canEdit);
  const dsKn = [...skills.filter(minh), ...skills.filter((k) => !minh(k))];
  const conTrong = (k: string) => data.rows.some((r) => oThuong(r, k, data.today, tuanDangXem).trong);
  const [chon, setChon] = useKyNangChon(dsKn, minh, conTrong, kn);
  /* Ô "tổng số câu của đề" — lấy sẵn tổng hay gặp nhất của cột; gõ thì giữ đúng chữ đã gõ (riêng từng môn). */
  const [tongGo, setTongGo] = useState<Record<string, string>>({});
  const { phim, dangKy } = useDiChuyen();

  if (data.rows.length === 0 || !chon) return <LuoiThuong data={data} onReload={onReload} kn={kn} hv={hv} anNutTao={anNutTao} />;

  const chips = dsKn.map((k) => {
    const rs = data.rows.filter((r) => tinhThuong(r, k));
    return {
      k, cuaMinh: minh(k), tong: rs.length,
      daNhap: rs.filter((r) => ketQuaCua(r, k)?.score != null || !!lichCua(r, k)?.khongDuThi).length,
    };
  });
  const macDinh = tongPhoBien(data.rowsTong ?? data.rows, chon);   // P1-10: cả lớp, không chỉ hàng của việc
  const chuTong = tongGo[chon] ?? (macDinh === null ? '' : String(macDinh));
  const tongCot = /^\d+$/.test(chuTong.trim()) && Number(chuTong) > 0 ? Number(chuTong) : null;
  const tenMonChon = tenMon(data.programme.code, chon);

  return (
    <div>
      {skills.length === 1 ? (
        /* PF6 (Pre FOU): một môn — không có gì để chọn, nên không hàng chip; một dòng nói bài nào, môn nào. */
        <div className="flex min-h-[44px] items-center gap-1.5 px-3 pt-3 pb-2 text-sm">
          <span className="font-semibold text-slate-100">{data.rows[0].kindLabel}</span>
          <span className="text-slate-500" aria-hidden>·</span>
          <span className="text-slate-200">{tenMonChon}</span>
          <span className="ml-auto tabular-nums text-xs text-slate-500">{chips[0].daNhap}/{chips[0].tong}</span>
        </div>
      ) : <HangChip ds={chips} chon={chon} onChon={setChon} ct={data.programme.code} />}
      {minh(chon) && (
        <label className="flex items-center justify-end gap-2 px-3 pb-2 text-xs text-slate-500">
          <span title={t('Tổng số câu đề cả lớp; HV làm đề khác thì sửa ô của HV đó.')}>
            {t('Tổng số câu của đề')}
          </span>
          <input className="field w-[60px] h-11 px-1 text-center tabular-nums text-base" inputMode="numeric"
            value={chuTong} placeholder="—" aria-label={t('Tổng số câu chung của {tenMonChon}', { tenMonChon })}
            onChange={(e) => setTongGo((t) => ({ ...t, [chon]: e.target.value }))} />
        </label>
      )}
      <ul className="m-0 p-0 list-none">
        {data.rows.map((r, i) => (
          <DongThuongMot key={r.attemptId} row={r} k={chon} sheet={data} tongCot={tongCot} tuanDangXem={tuanDangXem}
            active={hv !== null && r.studentId === hv} onReload={onReload}
            inputRef={dangKy(i)} onKeyDown={phim(i)} />
        ))}
      </ul>
    </div>
  );
}

function DongThuongMot({ row, k, sheet, tongCot, active, onReload, inputRef, onKeyDown, tuanDangXem }: {
  row: DongThuongRow; k: string; sheet: ThuongSheet; tongCot: number | null; active: boolean; onReload: () => void; tuanDangXem: string | null;
  inputRef: (el: HTMLInputElement | null) => void; onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
}) {
  const { luu, luuHuy, dau, nhanXet, status, lastError, retry, o, loi, luuLai, soLoi, loiNhap, coGuiLai } = useLuuThuong(row.attemptId, onReload, sheet.programme.code, row.studentName);
  const { s, canEdit, trong, dung, chuDung, quaHan, cell } = oThuong(row, k, sheet.today, tuanDangXem);
  /* NHAP-DIEM-b: 375 có ⋯ (Vắng · Huỷ điểm / Khôi phục · Lịch sử…) như lưới — cùng hook. */
  const { menuO, hopO, lichSuO } = useMenuOThuong(row, sheet, onReload, dau);
  const tenMonO = tenMon(sheet.programme.code, k);
  /*
   * MỘT dòng phụ (G-3): ô mang "-" nói tuần mới (Q17: lớp thường không đếm ngược) → quá hạn chấm → chưa tới tuần thi
   * → kết quả của ô đã có điểm ("Đạt · 82,5%" — trên lưới câu này nằm dưới hai số; ở đây nằm dưới tên để mọi dòng cao
   * bằng nhau) → trống (OV-13f: không hiện mã HV).
   */
  /* SUA-2211-B (chủ SP 22/11 ý 11): môn đã huỷ chưa điểm = chip "Đã huỷ" thay ô nhập (như lưới) — Khôi phục ở ⋯. */
  const huy = dung && s!.progress === 'cancelled';
  const lyHuy = huy ? lyDoHuy({ huyTay: s!.huyTay, huyQuaHan: s!.huyQuaHan, huyVang: s!.noShow, sit: 'cancelled' }) : null;
  const phu = (cell.khongDuThi ? t('Đã huỷ') : null)
    ?? (dung && canEdit && !huy ? chuDung : null)
    ?? (cell.dau && cell.diem === null && cell.tuanHienTai ? t('Đã dời sang {tuanHienTai}', { tuanHienTai: cell.tuanHienTai }) : null)
    ?? quaHan
    ?? (cell.chuaToiTuan && cell.tuanHienTai ? t('Làm bài {tuan}', { tuan: cell.tuanHienTai }) : null)
    ?? '';   // SUA-UI #4: kết quả đã nằm dưới ô điểm (`lon`), không lặp ở dòng phụ dưới tên
  return (
    <DongHv studentId={row.studentId} active={active} ten={row.studentName} dob={row.dob} href={duongDotTest({ id: row.attemptId, kind: row.kind.split(':')[0], classId: sheet.class.id }, k)} nhanLuot={row.nhanHv ?? row.kindLabel} thuong={!row.nhanHv}
      phu={phu} phuTitle={tenMonO}
      luu={<DauLuu lon status={status} error={lastError} onRetry={coGuiLai ? retry : undefined} soLoi={soLoi} />}
      thi={row.skillSchedule.filter((x) => x.progress !== 'cancelled' && x.progress !== 'skipped')
        .map((x) => ({ nhan: tenMonNgan(sheet.programme.code, x.skill), weekStart: x.weekStart }))}>
      <div className={`shrink-0 flex items-center justify-end gap-1 rounded-md ${o[k] === 'loi' ? VIEN_LOI : ''}`} data-kn={k}
        data-trong={trong ? '1' : undefined} data-luu={o[k]}>
        <DauO lon tt={o[k]} loi={loi[k]} onLuuLai={() => luuLai(k)} />
        {huy && !canEdit ? <span className="inline-flex min-h-11 items-center">{s!.huyQuaHan ? <OChuaCham /> : <ChipDaHuy ly={lyHuy} />}</span>
        : (dung && !canEdit) || !s ? (
          <span className="inline-flex items-center gap-1">
            <span className="text-xs text-slate-500" title={`${tenMonO}: ${chuDung ?? t('không có lịch')}`}>
              {chuDung ?? '—'}
            </span>
            {/* Giữ chỗ nút "−" để chữ trạng thái thẳng cột với ô nhập của các dòng khác. */}
            <ChoNutDau />
          </span>
        ) : (
          (() => {
            const o = <ODiemThuong lon tongLaySan cell={cell} tongCot={tongCot} canEdit={canEdit} tenMon={tenMonO} tenHv={row.studentName}
              onSave={(p, o) => (huy && !s.huyQuaHan ? luuHuy : luu)(k, p, o)} onDau={(bat, ht, mo) => dau(k, bat, ht, mo)} onLoiNhap={(x) => loiNhap(k, x)}
              inputRef={inputRef} onKeyDown={onKeyDown} />;
            /* PTA [XM] 22/11: môn đã huỷ — chip, bấm thành ô nhập; gõ điểm = tự khôi phục (Hoàn tác ở toast). */
            return huy ? <OHuyGo ly={lyHuy} chuaCham={s.huyQuaHan}>{o}</OHuyGo> : o;
          })()
        )}
        {/* NHAP-DIEM-b: Nhận xét + ⋯ thẳng hàng ô nhập (cao 44) — không theo giữa khối khi dưới ô có dòng "Đạt · %". */}
        <span className="inline-flex min-h-11 items-center gap-1 self-start">
          {s && (s.nhanXetDuoc ?? canEdit) && !dung && (
            <NutNhanXet lon tenMon={tenMonO} giaTri={s.nhanXet ?? null}
              phu={[row.studentName, sheet.class.code, s.weekStart ? tuanLich(s.weekStart) : null].filter(Boolean).join(' · ')}
              nguon={{ bang: 'assessment_scores', id: row.attemptId, cot: 'comment', kyNang: k }} onLuu={(v, mo) => nhanXet(k, v, mo)} />
          )}
          {s && menuO(k, true)}
        </span>
        {hopO}{lichSuO}
      </div>
    </DongHv>
  );
}
