import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { useApi } from '../../lib/useApi.ts';
import { ApiError, api, invalidate } from '../../lib/api.ts';
import { useToast } from '../../ui/Toast.tsx';
import { Card, ErrorState, Field, Forbidden, Info, Skeleton } from '../../ui/ui.tsx';
import { KhungPanel } from '../../ui/KhungPanel.tsx';
import { NoiTren } from '../../ui/NoiTren.tsx';
import { useLoiForm } from '../../ui/loiForm.tsx';
import { O_TRONG, ATTEMPT_KIND_SHORT, MON_CHON, MON_GOI_Y, MON_GOP, MT_TOI_DA, dsBai, dsLoi, khoaMonNhap, kyHieuLop, maGoiY, oPhanCong, skillShort, tenMon as tenMonDu, tenMonNgan, thuTuKyHieu, type BaiTest, type LoiTruong } from '@shared/domain/index.ts';
import { ClassCreatePanel, PhanDoan } from '../classes/ClassCreatePanel.tsx';
import { useSession } from '../../lib/session.tsx';
import { NhatKyMuc } from './NhatKyChung.tsx';
import { SuaTaiDong } from './SuaTaiDong.tsx';
import { dich, t } from '@shared/i18n/index.ts';

type RouteRow = { code: string; name: string; note: string | null; seq: number; status: string; inUse: number; lichMt: number[]; lopDangChay: number };
type Programme = {
  code: string; name: string; weeks: number | null; scoringMode: string; status: string;
  skills: string[]; checkpoints: { kind: string; studyWeek: number }[]; nguongDat: number | null; lopDangChay: number; dau?: string;
  /** OV-6b2: liên tục — Checkpoint mỗi n tuần · `goc` = chương trình có sẵn (cách chấm khoá) · `coLop` = đã có lớp (độ dài khoá). */
  lapMoiTuan: number | null; goc: boolean; coLop: boolean;
  /** Đợt 50a: `lapMoiTuan` 0 = không có Test; ngày bật Báo cáo PH hằng tháng (null = tắt), chỉ có ở chương trình không có Test. */
  baoCaoPhTu?: string | null;
  /** MON-CT-1311: lý do Môn khoá (FT, Pre FOU); null = Quản trị sửa được (kể cả chương trình gốc, đang có lớp). */
  khoaMon: string | null;
  /** Đợt 50b: bài Test đặt tên riêng, theo tuần (không có = Progress / Final như `checkpoints`) · tên bài lặp mỗi n tuần. */
  bai?: BaiTest[]; tenLap?: string;
};
/** Một dòng của bảng: chương trình lớp thường, hoặc FT theo từng lộ trình (mockup §6); `moi` = panel "+ Chương trình" (OV-6b2). */
type Dong = { loai: 'ct'; ct: Programme } | { loai: 'ft'; lt: RouteRow } | { loai: 'moi' };

const khongTestCua = (d: Dong): boolean => d.loai === 'ct' && d.ct.lapMoiTuan === 0;
const moc = (p: Programme, kind: 'progress' | 'final') => p.checkpoints.find((c) => c.kind === kind)?.studyWeek ?? null;
const thuTu = (p: Programme) => thuTuKyHieu(kyHieuLop(p.code, null));
/** MH9: bộ môn của CHÍNH chương trình đó (FOU: L · R · G+V · P; Pre FOU: Tổng hợp) — không gộp mọi môn. */
function boMon(p: Programme) {
  if (p.lapMoiTuan === 0 && p.skills.join() === 'tong_hop') return t('Không chia môn');
  const mon = oPhanCong(p.code, p.skills).filter((o) => !o.laGvcn).map((o) => o.nhan);
  return (mon.length ? mon : p.skills.map(skillShort)).join(' · ');
}
type DongCo = Exclude<Dong, { loai: 'moi' }>;
const tenDong = (d: Dong) => (d.loai === 'moi' ? t('Chương trình mới') : d.loai === 'ft' ? `FT · ${d.lt.code}` : `${kyHieuLop(d.ct.code, null) ?? d.ct.code} · ${d.ct.name}`);
const khoaDong = (d: Dong) => (d.loai === 'moi' ? '+moi' : d.loai === 'ft' ? `ft:${d.lt.code}` : d.ct.code);
const conDung = (d: DongCo) => (d.loai === 'ft' ? d.lt.status : d.ct.status) === 'active';
const soLop = (d: Dong) => (d.loai === 'moi' ? 0 : d.loai === 'ft' ? d.lt.lopDangChay : d.ct.lopDangChay);
/** Độ dài: FT = tuần MT cuối của lộ trình (FT không có số tuần cố định); OV-6b2: "liên tục". */
const doDai = (d: DongCo): string => {
  if (d.loai === 'ct' && (d.ct.lapMoiTuan || (khongTestCua(d) && !d.ct.weeks))) return t('Liên tục');
  const n = d.loai === 'ft' ? d.lt.lichMt.at(-1) ?? null : d.ct.weeks;
  return n !== null ? t('{n} tuần', { n }) : O_TRONG;
};
/** "Progress tuần 5 · Final tuần 10" / "MT1 tuần 6 · MT2 tuần 12 · MT3 tuần 16"; `ngan` cho thẻ điện thoại: "Progress t5 · Final t10" / "MT t6 · t12 · t16". */
function chuMoc(d: DongCo, ngan = false): string {
  const tu = (n: number) => (ngan ? t('t{n}', { n }) : t('tuần {n}', { n }));
  if (d.loai === 'ct' && khongTestCua(d)) return [t('Không có Test'), d.ct.baoCaoPhTu ? t('Báo cáo PH') : null].filter(Boolean).join(' · ');
  if (d.loai === 'ct' && d.ct.lapMoiTuan) return t('{ten} cách {n} tuần', { ten: d.ct.tenLap ?? ATTEMPT_KIND_SHORT.checkpoint, n: d.ct.lapMoiTuan });
  if (d.loai === 'ft') return ngan ? `MT ${d.lt.lichMt.map(tu).join(' · ')}` : d.lt.lichMt.map((w, i) => t('MT{i} tuần {w}', { i: i + 1, w })).join(' · ');
  const dinh = (s: string) => s.replaceAll(' ', '\u00a0');   // tới 12 bài: xuống dòng giữa hai bài, không giữa "Unit 1", "tuần 8"
  if (d.ct.bai) return d.ct.bai.map((b) => (b.ten.length > 20 ? `${b.ten} ${dinh(tu(b.tuan!))}` : dinh(`${b.ten} ${tu(b.tuan!)}`))).join('\u00a0· ');
  const p = moc(d.ct, 'progress'); const f = moc(d.ct, 'final');
  return [p !== null ? `Progress ${tu(p)}` : null, f !== null ? `Final ${tu(f)}` : null].filter(Boolean).join(' · ') || O_TRONG;
}

/**
 * QUẢN TRỊ › CHƯƠNG TRÌNH (OV-6b1, mockup overhaul-3 §6) — mục 7.3, K1-46…K1-50.
 *
 * Một bảng: chương trình lớp thường + Fast Track theo từng lộ trình (LT1, LT2, RF). Sửa trong panel: tên, "Đạt từ" (đúng/tổng),
 * số tuần và mốc Test (lớp thường: danh sách bài, mỗi bài tên + tuần; FT: tuần học của từng MT; liên tục: một bài lặp mỗi n tuần). Đợt 50b-2: có lớp đang chạy
 * thì hộp hỏi "Áp cho": Lớp mở sau (mặc định, lớp đang chạy giữ bản chụp lúc tạo) hoặc cả lớp đang chạy. Cách chấm chỉ đọc. MON-CT-1311: Môn sửa được ở mọi chương trình lớp thường
 * (trừ Pre FOU) — áp cả bài Test chưa có điểm của lớp đang chạy; có lớp đang học thì máy chủ hỏi trước (hộp xác nhận chung).
 *
 * OV-6b2: "+ Chương trình" tạo mã mới (đúng/tổng; số tuần hoặc liên tục). Không xoá — mã đang có lớp dùng thì NGỪNG DÙNG (biến khỏi ô chọn, lớp cũ vẫn đọc được).
 */
export function CatalogAdmin() {
  const routes = useApi<RouteRow[]>('/admin/routes');
  const programmes = useApi<Programme[]>('/admin/programmes');
  const [them, setThem] = useState(false);
  const [taoLop, setTaoLop] = useState<string | null>(null);   // Đợt 50a: "Tạo lớp" trên thông báo vừa thêm → mở ngay tại đây, chọn sẵn chương trình
  /* QTV2-CAU-HINH: Quản lý xem (chỉ đọc) — không ô sửa, không công tắc, không + Chương trình. */
  const phien = useSession();
  const quanTri = !!phien.session?.nav?.admin;

  /* Không có quyền thì nói thẳng, đừng để một khối trống — xem chú thích ở `AccountsAdmin`. */
  /* 6c (lỗi 6): chỉ 403 mới là thiếu quyền — lỗi mạng / máy chủ thì nói thật + Thử lại. */
  const loiTai = routes.error ?? programmes.error;
  if (loiTai && loiTai.status !== 403) {
    return <Card title={t('Chương trình')}><ErrorState message={loiTai.message} hint={loiTai.hint} status={loiTai.status} onRetry={() => { routes.reload(); programmes.reload(); }} /></Card>;
  }
  if (loiTai) {
    return (
      <Forbidden
        message={t('Phần này chỉ dành cho Quản trị hệ thống.')}
        hint={t('Chương trình là cấu hình chung của cả trung tâm, nên chỉ Quản trị sửa được.')}
      />
    );
  }
  const dong: DongCo[] = [
    ...[...(programmes.data ?? [])].filter((p) => p.code !== 'FT').sort((a, b) => thuTu(a) - thuTu(b)).map((ct) => ({ loai: 'ct' as const, ct })),
    ...(routes.data ?? []).map((lt) => ({ loai: 'ft' as const, lt })),
  ];
  /* Lưu xong: tải lại đúng nguồn. MON-CT-1311 PR 2: phiên mang bộ môn chương trình (`boMonLich` ở web) — tải lại để các trang theo môn mới ngay. */
  const daLuu = (d: Dong) => {
    if (d.loai === 'ft') { routes.reload(); invalidate('/ref/routes'); } else { programmes.reload(); invalidate('/ref/programmes'); void phien.reload(); }
    invalidate('/admin/nhat-ky');
  };
  const ngung = (d: DongCo) => !conDung(d) && <span className="ml-1.5"><Info pending>{t('ngừng dùng')}</Info></span>;
  /* QTV2-CAU-HINH: hai nhóm (dải V21) — loại lớp thường · Fast Track theo lộ trình. */
  const nhom = [
    { key: 'thuong', ten: t('Lớp thường'), ds: dong.filter((d) => d.loai === 'ct') },
    { key: 'ft', ten: t('Fast Track · lộ trình'), ds: dong.filter((d) => d.loai === 'ft') },
  ].filter((g) => g.ds.length > 0);
  const dai = (g: (typeof nhom)[number]) => (
    <span className="flex items-center gap-2 text-[14px] font-bold text-slate-100">{g.ten}<span className="text-[13px] font-normal tabular-nums text-slate-400">{g.ds.length}</span></span>
  );
  /* GD-17b (mockup ⑩ K2): mỗi giá trị sửa được là MỘT ô có viền (bấm là sửa tại chỗ); ô khoá (Môn FT / Pre FOU, Độ dài FT / liên tục, Đạt từ FT) = chữ mờ không viền. */
  const khoa = (chu: ReactNode, title?: string) => <span className="text-slate-400" title={title}>{chu}</span>;
  const oTen = (d: DongCo) => (
    <span className="grid justify-items-start gap-0.5">
      {quanTri ? <OCt d={d} o="ten" mat={<span className={conDung(d) ? '' : 'text-faint'}>{tenDong(d)}</span>} onDaLuu={() => daLuu(d)} />
        : <span className={conDung(d) ? 'text-slate-100' : 'text-faint'}>{tenDong(d)}</span>}
      {!(khongTestCua(d) && conDung(d)) && <span className="flex items-center text-xs text-slate-400">{khongTestCua(d) ? null : d.loai === 'ft' || d.ct.scoringMode !== 'ratio' ? 'band IELTS' : t('đúng / tổng')}{ngung(d)}</span>}
    </span>
  );
  const oMon = (d: DongCo) => {
    const chu = d.loai === 'ft' ? 'L · R · W · S' : boMon(d.ct);
    const sua = d.loai === 'ct' && (coCauTruc(d) || !d.ct.khoaMon);
    return quanTri && sua ? <OCt d={d} o="mon" mat={chu} onDaLuu={() => daLuu(d)} /> : khoa(chu, d.loai === 'ct' && d.ct.khoaMon ? dich(d.ct.khoaMon) : undefined);
  };
  const oNguong = (d: DongCo) => {
    if (d.loai === 'ft' || d.ct.scoringMode !== 'ratio' || khongTestCua(d)) return khoa(O_TRONG);
    const chu = d.ct.nguongDat != null ? `${d.ct.nguongDat}\u00a0%` : O_TRONG;
    return quanTri ? <OCt d={d} o="nguong" mat={<span className="tabular-nums">{chu}</span>} onDaLuu={() => daLuu(d)} /> : chu;
  };
  const oDoDai = (d: DongCo) => {
    const sua = d.loai === 'ct' && (coCauTruc(d) || !!d.ct.weeks);
    return quanTri && sua ? <OCt d={d} o="so-tuan" mat={<span className="tabular-nums">{doDai(d)}</span>} onDaLuu={() => daLuu(d)} /> : khoa(<span className="tabular-nums">{doDai(d)}</span>);
  };
  const oMoc = (d: DongCo) => (quanTri
    ? <OCt d={d} o="moc" mat={<span className={`tabular-nums ${d.loai === 'ct' && (d.ct.bai || d.ct.tenLap) ? 'whitespace-normal [overflow-wrap:anywhere]' : ''}`}>{chuMoc(d)}</span>} onDaLuu={() => daLuu(d)} />
    : <span className="tabular-nums">{chuMoc(d)}</span>);

  return (
    <>
      {/* Đợt 34: Nhật ký đứng cạnh từ 1400 px — hẹp hơn thì xuống dưới, không thì chữ trong ô Môn, Độ dài, Mốc Test tràn viền. */}
      <div className="grid gap-4 min-[1400px]:grid-cols-[minmax(0,1fr)_320px]">
      <Card className="min-w-0" bodyClass="p-0">
        {routes.loading || programmes.loading ? <div className="p-4"><Skeleton rows={6} /></div> : (
          <>
            <div className="table-scroll bang-dinh max-sm:hidden"><table className="w-full table-fixed text-sm">
              {/* NH9: cột chia hết bề ngang, cột cuối sát mép phải; ô sửa không xuống dòng ("MT3 / tuần 16"). */}
              <colgroup>{(quanTri ? [19.2, 13.8, 8, 9.3, 29.8, 9.1, 10.8] : [22, 14, 9, 10, 35, 10]).map((w, i) => <col key={i} style={{ width: `${w}%` }} />)}</colgroup>
              <thead>
                <tr>
                  <th className="th pr-1">{t('Chương trình · cách chấm')}</th><th className="th">{t('Môn')}</th><th className="th">{t('Đạt từ')}</th><th className="th">{t('Độ dài')}</th>
                  <th className="th">{t('Mốc Test')}</th>{quanTri && <th className="th whitespace-normal text-center">{t('Lớp đang chạy')}</th>}<th className="th text-right">{t('Còn dùng')}</th>
                </tr>
              </thead>
              {nhom.map((g) => (
              <tbody key={g.key}>
                <tr><td colSpan={quanTri ? 7 : 6} className="td border-t" style={{ borderColor: 'var(--line)', background: 'var(--surface-2)', boxShadow: 'inset 3px 0 0 var(--accent)' }}>{dai(g)}</td></tr>
                {g.ds.map((d) => (
                  <tr key={khoaDong(d)}>
                    <td className="td pr-1">{oTen(d)}</td>
                    <td className={`td pr-0 ${coCauTruc(d) ? '[overflow-wrap:anywhere]' : 'whitespace-nowrap'}`}>{oMon(d)}</td>
                    <td className="td whitespace-nowrap">{oNguong(d)}</td>
                    <td className="td whitespace-nowrap pr-0">{oDoDai(d)}</td>
                    <td className="td pr-0 [&_button]:whitespace-nowrap">{oMoc(d)}</td>
                    {quanTri && <td className="td text-center tabular-nums text-slate-300">{soLop(d)}</td>}
                    <td className="td text-right">{quanTri ? <CongTacConDung d={d} onDaLuu={() => daLuu(d)} /> : <span className={conDung(d) ? 'text-slate-200' : 'text-slate-400'}>{conDung(d) ? t('Có') : t('Không')}</span>}</td>
                  </tr>
                ))}
              </tbody>
              ))}
            </table></div>
            {/* Điện thoại: mỗi chương trình một thẻ — cùng ô sửa tại chỗ (mở panel toàn màn), công tắc Còn dùng. */}
            <ul className="sm:hidden m-0 list-none p-0">
              {nhom.map((g) => [
                <li key={`dai-${g.key}`} className="flex min-h-[44px] items-center border-b px-4" style={{ borderColor: 'var(--line)', background: 'var(--surface-2)', boxShadow: 'inset 3px 0 0 var(--accent)' }}>{dai(g)}</li>,
                ...g.ds.map((d) => (
                <li key={khoaDong(d)} className="grid gap-2 border-b px-4 py-3 last:border-b-0" style={{ borderColor: 'var(--line)' }}>
                  {oTen(d)}
                  <span className="flex flex-wrap items-center gap-2 text-sm">{oMon(d)}{oNguong(d)}{oDoDai(d)}</span>
                  <span className="text-sm">{oMoc(d)}</span>
                  {quanTri && <CongTacConDung d={d} onDaLuu={() => daLuu(d)} />}
                </li>
                )),
              ])}
            </ul>
            {quanTri && (
              <div className="border-t px-4 py-2.5" style={{ borderColor: 'var(--line)' }}>
                <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={() => setThem(true)}>{t('+ Chương trình')}</button>
              </div>
            )}
          </>
        )}
      </Card>
      <NhatKyMuc muc="chuong-trinh" quanTri={quanTri} />
      </div>
      {them && <ThemChuongTrinh onClose={() => setThem(false)} onTaoLop={setTaoLop} onDone={() => { setThem(false); daLuu({ loai: 'moi' }); }} />}
      {taoLop && <ClassCreatePanel macDinh={{ chuongTrinh: taoLop }} onClose={() => setTaoLop(null)} />}
    </>
  );
}

const NHAN_O: Record<string, string> = { ma: t('Mã'), ten: t('Tên'), mon: t('Môn'), 'so-tuan': t('Độ dài'), moc: t('Mốc Test'), nguong: t('Đạt từ') };
const soNguyen = (v: string) => (/^\d+$/.test(v.trim()) ? Number(v) : NaN);

/** Môn chọn được (OV-6b2): danh sách cố định; môn gộp không đi cùng môn nó đã gồm. */
const monConChon = (da: readonly string[]) => (MON_CHON as readonly string[]).filter((k) => !da.includes(k)
  && !MON_GOP[k]?.some((x) => da.includes(x)) && !da.some((g) => MON_GOP[g]?.includes(k)));

const MON_4 = ['listening', 'speaking', 'reading', 'writing'];   // KET-PET-4KN: mặc định 4 môn ghi điểm riêng

/** Giá trị form của một dòng (chưa sửa) — panel "+ Chương trình", ô sửa tại chỗ và công tắc Còn dùng cùng điểm xuất phát. */
function fCua(d: Dong, suaCauTruc: boolean) {
  const ct = d.loai === 'ct' ? d.ct : null;
  const moi = d.loai === 'moi';
  return {
    ma: '',
    maTay: false,   // Mã sửa tay rồi thì thôi gợi ý theo tên
    ten: d.loai === 'moi' ? '' : d.loai === 'ft' ? d.lt.name : d.ct.name,
    /* Đợt 50a: không có Test — 0 môn lưu thành một ô Tổng hợp, ở ô Môn là trống. */
    mon: moi || (khongTestCua(d) && ct?.skills.join() === 'tong_hop') ? [] : [...(ct?.skills ?? [])],
    monCho: '',   // chữ đang gõ ở "+ Môn"
    monSai: false,   // rời ô mà chữ đó không thêm được
    khongTest: moi || khongTestCua(d),
    baoCaoPh: !!ct?.baoCaoPhTu,
    baoCaoPhTu: ct?.baoCaoPhTu ?? null,   // gửi lại đúng ngày này: Hoàn tác lần tắt không mất ngày bật
    nguong: khongTestCua(d) ? '' : ct?.nguongDat != null ? String(ct.nguongDat) : moi ? '70' : '',
    lienTuc: moi || !!ct?.lapMoiTuan || (khongTestCua(d) && !ct?.weeks),
    lap: ct?.lapMoiTuan ? String(ct.lapMoiTuan) : '6',
    soTuan: ct?.weeks ? String(ct.weeks) : suaCauTruc ? '10' : '',
    bai: ct && ct.lapMoiTuan === null ? (ct.bai ?? dsBai({ bai: [], lap: null }, moc(ct, 'progress'), moc(ct, 'final') ?? ct.weeks)).map((b) => ({ khoa: `${b.k}${b.so ?? ''}`, k: b.k, so: b.so, ten: b.ten, tuan: String(b.tuan) })) : baiMacDinh(ct?.weeks || 10),
    tenLap: ct?.tenLap ?? ATTEMPT_KIND_SHORT.checkpoint,
    mt: d.loai === 'ft' ? d.lt.lichMt.map(String) : [],
    conDung: d.loai === 'moi' || conDung(d),
    dau: ct?.dau,   // bản lúc mở ô: người khác lưu trước thì máy chủ báo, không đè
  };
}
type FormCt = ReturnType<typeof fCua>;
type OBai = { khoa: string; k?: BaiTest['k']; so?: number; ten: string; tuan: string };
function baiMacDinh(tuan: number): OBai[] {
  return [{ khoa: 'progress', k: 'progress', ten: ATTEMPT_KIND_SHORT.progress, tuan: String(Math.max(1, Math.round(tuan / 2))) }, { khoa: 'final', k: 'final', ten: ATTEMPT_KIND_SHORT.final, tuan: String(tuan) }];
}
/** Đổi được kiểu Mốc Test và Số tuần ↔ Liên tục: mọi chương trình Quản trị tạo (Đợt 50b-2: kể cả khi đã có lớp, áp cho lớp mở sau). Chương trình có sẵn giữ kiểu. */
const coCauTruc = (d: Dong) => d.loai === 'moi' || (d.loai === 'ct' && !d.ct.goc);
/** Bài cuối của chương trình đã có lớp, và Progress / Final của chương trình có sẵn, không bỏ được (cùng luật máy chủ `kiemBai`). */
const baiKhoa = (d: Dong, b: OBai) => d.loai === 'ct' && (b.k === 'final' ? d.ct.goc || d.ct.coLop : b.k === 'progress' && d.ct.goc);
const kieuCua = (f: FormCt) => (f.khongTest ? 'khong' : f.lienTuc ? 'lap' : 'co-dinh');
/** Số tuần đổi: bài cuối đang ở tuần cuối thì đi theo (10 → 12 thì bài cuối cũng 12). */
const doiSoTuan = (f: FormCt, soTuan: string): Partial<FormCt> => ({ soTuan, bai: f.bai.map((b, i) => (i === f.bai.length - 1 && b.tuan === f.soTuan ? { ...b, tuan: soTuan } : b)) });

/** Thân PUT của một dòng từ giá trị form — một chỗ cho panel, ô sửa tại chỗ, công tắc Còn dùng và Hoàn tác. */
function yeuCauLuu(d: Dong, f: FormCt): [string, Record<string, unknown>] {
  const ct = d.loai === 'ct' ? d.ct : null;
  const thuong = d.loai === 'moi' || ct?.scoringMode === 'ratio';
  const suaCauTruc = coCauTruc(d);
  const suaMon = suaCauTruc || (!!ct && !ct.khoaMon);
  const nguongDat = Number(f.nguong.replace(',', '.'));
  const soTuan = soNguyen(f.soTuan);
  const trangThai = f.conDung ? 'active' : 'inactive';
  if (d.loai === 'ft') return ['/admin/routes', { code: d.lt.code, name: f.ten, note: d.lt.note, status: trangThai, lichMt: f.mt.map(Number) }];
  const baoCaoPh = f.baoCaoPh ? f.baoCaoPhTu ?? true : false;
  const cauTruc = f.khongTest ? { weeks: f.lienTuc ? null : soTuan, lapMoiTuan: 0, baoCaoPh }  : f.lienTuc ? { nguongDat, weeks: null, lapMoiTuan: Number(f.lap), tenLap: f.tenLap }
    : { ...(thuong ? { nguongDat } : {}), weeks: soTuan, lapMoiTuan: null, bai: f.bai.map((b) => ({ k: b.k, so: b.so, ten: b.ten, tuan: Number(b.tuan) })) };
  if (d.loai === 'moi') return ['/admin/programmes', { taoMoi: true, code: f.ma, name: f.ten, skills: f.mon, scoringMode: 'ratio', status: trangThai, ...cauTruc }];
  return ['/admin/programmes', { code: d.ct.code, dau: f.dau, name: f.ten, status: trangThai, ...(suaMon ? { skills: f.mon } : {}), ...cauTruc }];
}

/**
 * FORM MỘT DÒNG (mockup §6 · GD-17b): giá trị · kiểm lỗi dưới ô (cùng luật máy chủ `sysconfig.ts`) · lưu. Panel "+ Chương trình" dùng đủ trường;
 * ô sửa tại chỗ (K2) dùng một trường — lưu vẫn gửi đủ dòng (các trường khác giữ nguyên giá trị đang có).
 */
function useFormCt(d: Dong) {
  const ct = d.loai === 'ct' ? d.ct : null;
  const ft = d.loai === 'ft';
  const moi = d.loai === 'moi';
  const thuong = moi || ct?.scoringMode === 'ratio';
  const maMon = ct?.code ?? null;   // tên môn theo chương trình (FOU: W → G+V, S → P)
  const suaCauTruc = coCauTruc(d);
  /* MON-CT-1311: Môn sửa được ở mọi chương trình lớp thường, trừ chương trình máy chủ khoá (FT, Pre FOU — lý do ghi tại ô). */
  const suaMon = suaCauTruc || (!!ct && !ct.khoaMon);
  const [f, setF] = useState(() => fCua(d, suaCauTruc));
  const [goc, setGoc] = useState(() => JSON.stringify(f));   // luật I1: đã sửa → "Huỷ thay đổi"
  const [loiMay, setLoiMay] = useState<LoiTruong | null>(null);
  const lf = useLoiForm();
  const doi = (patch: Partial<FormCt>) => { setLoiMay(null); setF((x) => ({ ...x, ...patch })); };
  const datLai = () => { const x = fCua(d, suaCauTruc); setF(x); setGoc(JSON.stringify(x)); setLoiMay(null); };
  const coSoTuan = suaCauTruc ? !f.lienTuc : !!ct?.weeks && !f.khongTest;
  const lapDuoc = !f.khongTest && (suaCauTruc ? f.lienTuc : !!ct?.lapMoiTuan);

  const loi: LoiTruong[] = [...dsLoi([{ khoa: 'ten', nhan: t('Tên'), toiThieu: 1 }], { ten: f.ten })];
  if (moi && !/^[A-Z][A-Z0-9]{1,5}$/.test(f.ma)) loi.push({ khoa: 'ma', nhan: t('Mã'), lyDo: t('2–6 chữ in hoa / số, bắt đầu bằng chữ') });
  if (suaMon && f.monSai) loi.push({ khoa: 'mon', nhan: t('Môn'), lyDo: t('Tên môn 1 đến 20 ký tự, không dùng dấu , | : ".') });
  else if (suaMon && !f.khongTest && !f.mon.length) loi.push({ khoa: 'mon', nhan: t('Môn'), lyDo: t('Chọn ít nhất một môn') });
  const soTuan = soNguyen(f.soTuan);
  if (thuong && !f.khongTest) {
    const ng = Number(f.nguong.replace(',', '.'));
    if (f.nguong.trim() === '' || !Number.isFinite(ng) || ng < 1 || ng > 100) loi.push({ khoa: 'nguong', nhan: t('Đạt từ'), lyDo: t('Từ 1 đến 100 %') });
  }
  if (ft) {
    const ds = f.mt.map(soNguyen);
    if (ds.some((w) => !Number.isInteger(w) || w < 1 || w > 104)) loi.push({ khoa: 'moc', nhan: t('Mốc Test'), lyDo: t('Tuần học từ 1 đến 104') });
    else if (ds.some((w, i) => i > 0 && w <= ds[i - 1])) loi.push({ khoa: 'moc', nhan: t('Mốc Test'), lyDo: t('MT sau phải ở tuần sau MT trước') });
  } else if (lapDuoc) {
    const n = soNguyen(f.lap);
    if (!Number.isInteger(n) || n < 1 || n > 52) loi.push({ khoa: 'moc', nhan: t('Mốc Test'), lyDo: t('Lặp mỗi 1–52 tuần') });
    else if (f.tenLap.trim().length > 40) loi.push({ khoa: 'moc', nhan: t('Mốc Test'), lyDo: t('Tên bài Test 1 đến {n} ký tự.', { n: 40 }) });
  } else if (coSoTuan) {
    if (!Number.isInteger(soTuan) || soTuan < 1 || soTuan > 104) loi.push({ khoa: 'so-tuan', nhan: t('Độ dài'), lyDo: t('Từ 1 đến 104 tuần') });
    else if (f.khongTest) { /* không mốc nào để kiểm */ }
    else { const x = loiBai(d, f.bai, soTuan); if (x) loi.push({ khoa: 'moc', nhan: t('Mốc Test'), lyDo: x.lyDo }); }
  }
  if (loiMay) loi.push(loiMay);

  /** Gửi dòng; lỗi máy chủ có `details.o` → báo dưới đúng ô (chữ đã gõ giữ nguyên) rồi ném lại cho nơi gọi. */
  const gui = async (them: Record<string, unknown> = {}) => {
    const [duong, than] = yeuCauLuu(d, f);
    try { return await api.put<{ dao?: number; lop?: number; dau?: string }>(duong, { ...than, ...them }); } catch (e) {
      const o = e instanceof ApiError ? (e.details?.o as string | undefined) : undefined;
      if (o && NHAN_O[o]) { lf.bam(); setLoiMay({ khoa: o, nhan: NHAN_O[o], lyDo: (e as Error).message }); }
      throw e;
    }
  };
  return { d, f, doi, datLai, loi, lf, gui, daSua: JSON.stringify(f) !== goc, ct, ft, moi, thuong, suaCauTruc, suaMon, lapDuoc, maMon };
}
type Form = ReturnType<typeof useFormCt>;
/** Cùng luật máy chủ `kiemBai`; câu đảo thứ tự bài cũ để máy chủ nói. `o` = các ô sai (`ten` / `tuan` + khoá bài). */
function loiBai(d: Dong, bai: readonly OBai[], soTuan: number): { lyDo: string; o: string[] } | null {
  const ten = bai.map((b) => b.ten.trim().toLowerCase()), tuan = bai.map((b) => soNguyen(b.tuan)), cuoi = bai.find((b) => baiKhoa(d, b) && b.k === 'final');
  const sai = (lyDo: string, o: 'ten' | 'tuan', dung: (i: number) => boolean) => { const ds = bai.filter((_, i) => dung(i)).map((b) => o + b.khoa); return ds.length ? { lyDo, o: ds } : null; };
  return sai(t('Tên bài Test 1 đến {n} ký tự.', { n: 40 }), 'ten', (i) => !ten[i] || ten[i].length > 40)
    ?? sai(t('Tên bài Test bị trùng.'), 'ten', (i) => ten.indexOf(ten[i]) < i)
    ?? sai(t('Tuần từ 1 đến {n}', { n: soTuan }), 'tuan', (i) => !(tuan[i] >= 1 && tuan[i] <= soTuan))
    ?? sai(t('Hai bài Test không cùng một tuần.'), 'tuan', (i) => tuan.indexOf(tuan[i]) < i)
    ?? (cuoi ? sai(t('{ten} phải ở sau mọi bài khác.', { ten: cuoi.ten.trim() }), 'tuan', (i) => bai[i] === cuoi && tuan[i] < Math.max(...tuan)) : null);
}
type TruongO = 'ma' | 'ten' | 'mon' | 'nguong' | 'so-tuan' | 'moc';

/** Ô MỘT TRƯỜNG của form (panel "+ Chương trình" vẽ đủ; ô sửa tại chỗ vẽ một). */
function TruongCt({ o, form }: { o: TruongO; form: Form }) {
  const { d, f, doi, loi, lf, ct, ft, thuong, suaCauTruc, suaMon, lapDuoc } = form;
  const oSo = 'field w-20 tabular-nums';
  if (o === 'ma') return (
    <Field label={t('Mã')} required loi={lf.loiCua(loi, 'ma')}>
      <input className="field w-28 uppercase tabular-nums" maxLength={6} autoComplete="off" {...lf.o(loi, 'ma')} value={f.ma}
        onChange={(e) => { const ma = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); doi({ ma, maTay: !!ma }); }} />
    </Field>
  );
  if (o === 'ten') return (
    <Field label={t('Tên')} required loi={lf.loiCua(loi, 'ten')}>
      <input className="field w-full" maxLength={200} {...lf.o(loi, 'ten')} value={f.ten}
        onChange={(e) => doi({ ten: e.target.value, ...(f.maTay ? {} : { ma: maGoiY(e.target.value) }) })} />
    </Field>
  );
  if (o === 'mon') return suaMon ? (
    <OMonCt form={form} />
  ) : (
    <dl className="m-0 grid grid-cols-[max-content_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm">
      <dt className="text-slate-400">{t('Môn')}</dt>
      <dd className="m-0 text-slate-200">{ct ? boMon(ct) : 'L · R · W · S'}
        {ct?.khoaMon && <span className="block text-xs text-slate-400">{dich(ct.khoaMon)}</span>}</dd>
    </dl>
  );
  if (o === 'nguong') return thuong && !f.khongTest ? (
    <Field label={t('Đạt từ')} loi={lf.loiCua(loi, 'nguong')}>
      <span className="flex items-center gap-2">
        <input inputMode="decimal" className={oSo} {...lf.o(loi, 'nguong')} value={f.nguong} onChange={(e) => doi({ nguong: e.target.value })} />
        <span className="text-slate-400">%</span>
      </span>
    </Field>
  ) : null;
  if (o === 'so-tuan') {
    if (suaCauTruc) return (
      <Field as="div" label={t('Độ dài')} loi={lf.loiCua(loi, 'so-tuan')}>
        <span className="flex flex-wrap items-center gap-2">
          <PhanDoan nhan={t('Độ dài')} giaTri={f.lienTuc ? 'lien-tuc' : 'so-tuan'} onChon={(v) => doi({ lienTuc: v === 'lien-tuc' })}
            muc={[{ v: 'so-tuan', nhan: t('Số tuần') }, { v: 'lien-tuc', nhan: t('Liên tục') }]} />
          {!f.lienTuc && (
            <span className="flex items-center gap-2">
              <input inputMode="numeric" aria-label={t('Số tuần')} className={oSo} {...lf.o(loi, 'so-tuan')} value={f.soTuan}
                onChange={(e) => doi(doiSoTuan(f, e.target.value))} />
              <span className="text-slate-400">{t('tuần')}</span>
            </span>
          )}
        </span>
      </Field>
    );
    if (ct?.weeks) return (
      <Field label={t('Độ dài')} loi={lf.loiCua(loi, 'so-tuan')}>
        <span className="flex items-center gap-2">
          <input inputMode="numeric" className={oSo} {...lf.o(loi, 'so-tuan')} value={f.soTuan}
            onChange={(e) => doi(doiSoTuan(f, e.target.value))} />
          <span className="text-slate-400">{t('tuần')}</span>
        </span>
      </Field>
    );
    if (ct?.lapMoiTuan) return (
      <dl className="m-0 grid grid-cols-[max-content_minmax(0,1fr)] gap-x-4 text-sm">
        <dt className="text-slate-400">{t('Độ dài')}</dt><dd className="m-0 text-slate-200">{t('Liên tục')}</dd>
      </dl>
    );
    return ft && f.mt.length > 0
      ? <p className="m-0 text-sm text-slate-400">{t('Độ dài')} <span className="tabular-nums text-slate-200">{t('{n} tuần', { n: f.mt.at(-1) || O_TRONG })}</span> {t('· tới MT cuối')}</p> : null;
  }
  /* o === 'moc' */
  if (!(ft || ct?.weeks || lapDuoc || suaCauTruc || f.khongTest)) return null;
  /* Đợt 50a: không có Test thì Độ dài tự do; có Test thì đi cặp — tuần cố định ↔ số tuần, lặp ↔ liên tục. Bật Test khi chưa chọn môn → bốn môn mặc định. */
  const doiMoc = (v: string) => doi(v === 'khong' ? { khongTest: true }
    : { khongTest: false, lienTuc: v === 'lap', ...(f.mon.length || f.monCho ? {} : { mon: [...MON_4] }) });
  return (
    <Field as="div" label={t('Mốc Test')} loi={lf.loiCua(loi, 'moc')}>
      {suaCauTruc && (
        <span className="mb-2 block">
          <PhanDoan nhan={t('Mốc Test')} giaTri={kieuCua(f)} onChon={doiMoc}
            muc={[{ v: 'khong', nhan: t('Không có Test') }, { v: 'co-dinh', nhan: t('Tuần cố định') }, { v: 'lap', nhan: t('Lặp mỗi n tuần') }]} />
        </span>
      )}
      {f.khongTest ? (
        <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm text-slate-100 sm:min-h-[36px]">
          <input type="checkbox" className="h-[18px] w-[18px] accent-[color:var(--accent)]" checked={f.baoCaoPh} onChange={(e) => doi({ baoCaoPh: e.target.checked })} />
          {t('Báo cáo PH hằng tháng')}
        </label>
      ) : ft ? (
        <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
          {f.mt.map((w, i) => (
            <span key={i} className="flex items-center gap-1.5">
              <span className="text-slate-400">{t('MT{i} tuần', { i: i + 1 })}</span>
              <input inputMode="numeric" aria-label={t('Tuần học của MT{i}', { i: i + 1 })} className="field w-16 tabular-nums" {...(i === 0 ? lf.o(loi, 'moc') : {})}
                aria-invalid={!!lf.loiCua(loi, 'moc')} value={w} onChange={(e) => doi({ mt: f.mt.map((x, k) => (k === i ? e.target.value : x)) })} />
            </span>
          ))}
          <span className="flex items-center gap-1">
            {f.mt.length < MT_TOI_DA && (
              <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0"
                onClick={() => doi({ mt: [...f.mt, String((Number(f.mt.at(-1)) || 0) + 4)] })}>+ MT</button>
            )}
            {f.mt.length > 1 && (
              <button type="button" className="btn btn-sm btn-ghost min-h-[44px] sm:min-h-0" aria-label={t('Bỏ MT{n}', { n: f.mt.length })}
                onClick={() => doi({ mt: f.mt.slice(0, -1) })}>{t('Bỏ MT{n}', { n: f.mt.length })}</button>
            )}
          </span>
        </span>
      ) : lapDuoc ? (
        <span className="flex flex-wrap items-center gap-2.5">
          <input className="field min-w-0 flex-1 sm:max-w-[220px]" aria-label={t('Tên bài')} maxLength={40} value={f.tenLap} onChange={(e) => doi({ tenLap: e.target.value })} />
          <span className="text-slate-400">{t('mỗi')}</span>
          <input inputMode="numeric" aria-label={t('Lặp mỗi bao nhiêu tuần')} className="field w-16 tabular-nums" {...lf.o(loi, 'moc')}
            value={f.lap} onChange={(e) => doi({ lap: e.target.value })} />
          <span className="text-slate-400">{t('tuần')}</span>
        </span>
      ) : (
        <DsBai d={d} form={form} />
      )}
    </Field>
  );
}

const BAI_TOI_DA = 12;
/** Danh sách bài Test của chương trình có số tuần (Đợt 50b-2, bản vẽ v76): mỗi dòng tên · tuần · ✕; "+ Bài" thêm vào khoảng trống trước bài cuối. */
function DsBai({ d, form: { f, doi, loi, lf } }: { d: Dong; form: Form }) {
  const vung = useRef<HTMLDivElement>(null);
  const dong = (v: string | null) => vung.current?.querySelector<HTMLElement>(v ? `[data-bai="${CSS.escape(v)}"] input` : '[data-them]');
  /* Đỏ đúng ô sai (máy chủ báo thì chưa biết ô nào: ô đầu); con trỏ và "n ô cần sửa" tới ô đỏ đầu tiên. */
  const sai = lf.loiCua(loi, 'moc') ? loiBai(d, f.bai, soNguyen(f.soTuan))?.o ?? [`ten${f.bai[0].khoa}`] : [], neo = sai[0] ?? `ten${f.bai[0].khoa}`;
  const oBai = (o: 'ten' | 'tuan', khoa: string) => ({ ...(o + khoa === neo ? { id: lf.oId('moc') } : {}), onBlur: lf.roi('moc'), 'aria-invalid': sai.includes(o + khoa) });
  const doiBai = (khoa: string, x: Partial<OBai>) => doi({ bai: f.bai.map((b) => (b.khoa === khoa ? { ...b, ...x } : b)) });
  const them = () => {
    const n = f.bai.length, cuoi = f.bai[n - 1], tuan = new Set(f.bai.map((b) => soNguyen(b.tuan))), den = soNguyen(cuoi.tuan), tu = n > 1 ? soNguyen(f.bai[n - 2].tuan) : 0;
    const giua = Math.floor((tu + den) / 2), con = Array.from({ length: Math.max(0, (den || 1) - 1) }, (_, i) => i + 1).filter((w) => !tuan.has(w)).sort((a, b) => Math.abs(a - giua) - Math.abs(b - giua))[0];
    let so = n; while (f.bai.some((b) => b.ten.trim() === t('Bài {n}', { n: so }))) so++;
    const khoa = `moi${Math.max(0, ...f.bai.map((b) => Number(/^moi(\d+)$/.exec(b.khoa)?.[1] ?? 0))) + 1}`;
    doi({ bai: [...f.bai.slice(0, -1), { khoa, ten: t('Bài {n}', { n: so }), tuan: con ? String(con) : '' }, cuoi].sort((a, b) => (Number(a.tuan) || 999) - (Number(b.tuan) || 999)) });
    requestAnimationFrame(() => (dong(khoa) as HTMLInputElement | null)?.select());
  };
  const bo = (b: OBai) => { const con = f.bai.filter((x) => x !== b); doi(con.length ? { bai: con } : { bai: baiMacDinh(soNguyen(f.soTuan) || 10), khongTest: true }); requestAnimationFrame(() => dong(null)?.focus()); };
  return (
    <div ref={vung} className="grid gap-2 [&_.field[aria-invalid=false]:not(:focus)]:border-[color:var(--o-nhap-vien)] [&_.field[aria-invalid=false]:not(:focus)]:ring-0">
      {f.bai.map((b, i) => (
        <div key={b.khoa} data-bai={b.khoa} className="flex items-center gap-2.5 text-sm text-slate-400">
          <input className="field min-w-0 flex-1 sm:max-w-[220px]" aria-label={t('Tên bài {n}', { n: i + 1 })} maxLength={40} {...oBai('ten', b.khoa)}
            value={b.ten} onChange={(e) => doiBai(b.khoa, { ten: e.target.value })} />
          {t('tuần')}
          <input inputMode="numeric" className="field w-20 tabular-nums" aria-label={t('Tuần của {ten}', { ten: b.ten })} {...oBai('tuan', b.khoa)} value={b.tuan} onChange={(e) => doiBai(b.khoa, { tuan: e.target.value })} />
          {!baiKhoa(d, b) && (
            <button type="button" className="h-11 w-11 shrink-0 cursor-pointer appearance-none rounded-lg border-0 bg-transparent p-0 text-slate-400 hover:text-slate-100 sm:h-9 sm:w-9" aria-label={t('Bỏ {ten}', { ten: b.ten })} onClick={() => bo(b)}>✕</button>
          )}
        </div>
      ))}
      {f.bai.length < BAI_TOI_DA && <button type="button" data-them className="btn btn-sm min-h-[44px] justify-self-start sm:min-h-[34px]" onClick={them}>{t('+ Bài')}</button>}
    </div>
  );
}

/**
 * Ô MÔN (Đợt 50a, bản vẽ v76): mỗi môn một thẻ "‹ tên ✕" (‹ = đưa lên trước một bậc: thứ tự cột Nhập điểm, báo cáo) + ô "+ Môn" gõ tên hoặc chọn gợi ý.
 * Nhận môn chuẩn và tên tự đặt (Đợt 50b: cả chương trình có Test); không có Test thì để trống cũng được. Chữ gõ dở được thêm khi rời ô.
 */
function OMonCt({ form }: { form: Form }) {
  const { f, doi, loi, lf, maMon } = form;
  const uid = useId();
  const o = useRef<HTMLInputElement>(null);
  const [mo, setMo] = useState(false);
  const [re, setRe] = useState(-1);
  const ten = (k: string) => tenMonNgan(maMon, k);
  const trung = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
  const q = f.monCho.trim();
  /** Chữ gõ → khoá môn: tên ngắn của chính chương trình trước (FOU: G+V, P), rồi luật chung. */
  const khoaCua = (chu: string) => (MON_CHON as readonly string[]).find((k) => trung(ten(k), chu)) ?? khoaMonNhap(chu);
  const con = [...monConChon(f.mon), ...MON_GOI_Y.filter((k) => !f.mon.some((x) => trung(x, k)))];
  const khop = con.filter((k) => !q || ten(k).toLowerCase().includes(q.toLowerCase()) || tenMonDu(maMon, k).toLowerCase().includes(q.toLowerCase()));
  const moi = q ? khoaCua(q) : null;
  const goi = [...khop.map((k) => ({ k, nhan: ten(k) === tenMonDu(maMon, k) ? ten(k) : `${ten(k)} · ${tenMonDu(maMon, k)}` })),
    ...(moi && !f.mon.some((x) => trung(x, moi)) && !khop.some((x) => trung(x, moi)) ? [{ k: moi, nhan: t('Thêm “{ten}”', { ten: q }) }] : [])];
  const them = (k: string) => { doi({ mon: f.mon.some((x) => trung(x, k)) ? f.mon : [...f.mon, k], monCho: '', monSai: false }); setMo(false); setRe(-1); };
  const chot = () => {
    if (!q) return;
    const k = khoaCua(q);
    if (k) them(k); else doi({ monSai: true });
  };
  const phim = (e: KeyboardEvent<HTMLInputElement>) => {
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && goi.length) {
      e.preventDefault(); setMo(true); setRe((i) => (e.key === 'ArrowDown' ? (i + 1) % goi.length : (i <= 0 ? goi.length : i) - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault(); if (mo && goi[re]) them(goi[re].k); else chot();
    } else if (e.key === 'Backspace' && !f.monCho && f.mon.length) doi({ mon: f.mon.slice(0, -1) });
    else if (e.key === 'Escape' && mo) { e.stopPropagation(); setMo(false); }
  };
  return (
    <Field as="div" label={t('Môn')} required={!f.khongTest} loi={lf.loiCua(loi, 'mon')}>
      <span className="flex flex-wrap items-center gap-2">
        {f.mon.map((k, i) => (
          <span key={k} className="inline-flex h-11 items-center rounded-lg border bg-[color:var(--surface)] text-sm font-semibold text-slate-100 sm:h-9" style={{ borderColor: 'var(--line-strong)' }}>
            {i > 0 && (
              <button type="button" className="h-full w-8 cursor-pointer appearance-none border-0 bg-transparent p-0 text-slate-400 hover:text-slate-100" aria-label={t('Đưa {mon} lên trước', { mon: ten(k) })}
                onClick={() => doi({ mon: f.mon.map((x, j) => (j === i - 1 ? k : j === i ? f.mon[i - 1] : x)) })}>‹</button>
            )}
            <span className={i > 0 ? '' : 'pl-3'}>{ten(k)}</span>
            <button type="button" className="h-full w-8 cursor-pointer appearance-none border-0 bg-transparent p-0 text-slate-400 hover:text-slate-100" aria-label={t('Bỏ môn {mon}', { mon: ten(k) })}
              onClick={() => { doi({ mon: f.mon.filter((x) => x !== k) }); o.current?.focus(); }}>✕</button>
          </span>
        ))}
        <input ref={o} {...lf.o(loi, 'mon')} className="field h-11 w-[168px] sm:h-9" placeholder={t('+ Môn')} aria-label={t('Thêm môn')} maxLength={40} autoComplete="off"
          role="combobox" aria-expanded={mo && goi.length > 0} aria-controls={`${uid}-ds`} aria-autocomplete="list" aria-activedescendant={mo && goi[re] ? `${uid}-${re}` : undefined}
          value={f.monCho} onClick={() => setMo(true)} onKeyDown={phim}
          onChange={(e) => { doi({ monCho: e.target.value, monSai: false }); setMo(true); setRe(-1); }}
          onBlur={() => { setMo(false); setRe(-1); lf.roi('mon')(); chot(); }} />
        {mo && goi.length > 0 && (
          <NoiTren neo={o} rongNeo cach={4} id={`${uid}-ds`} role="listbox" aria-label={t('Thêm môn')} className="oc-ds" onMouseDown={(e) => e.preventDefault()}>
            {goi.map((g, i) => (
              <button key={g.k} id={`${uid}-${i}`} type="button" role="option" aria-selected={i === re} tabIndex={-1} className={`oc-muc${i === re ? ' re' : ''}`}
                onMouseEnter={() => setRe(i)} onClick={() => them(g.k)}><span className="t">{g.nhan}</span></button>
            ))}
          </NoiTren>
        )}
      </span>
    </Field>
  );
}

/** Câu hậu quả của Fast Track (chỉ áp cho lớp mở sau). Chương trình lớp thường: `ApCho`. */
const cauApDung = (n: number) => <>{t('Áp cho lớp mở sau khi lưu ·')} <span className="tabular-nums">{n}</span> {t('lớp đang chạy giữ lịch cũ')}</>;

/** "Áp cho" (Đợt 50b-2, bản vẽ v76): chỉ hiện khi có lớp đang chạy; đổi kiểu Mốc Test thì chỉ còn Lớp mở sau. */
function ApCho({ n, chay, khoa, chu, onChon, them }: { n: number; chay: boolean; khoa: boolean; chu: string | null; onChon: (chay: boolean) => void; them?: ReactNode }) {
  return (
    <Field as="div" label={t('Áp cho')}>
      <PhanDoan nhan={t('Áp cho')} giaTri={chay ? 'chay' : 'sau'} onChon={(v) => onChon(v === 'chay')}
        muc={[{ v: 'sau', nhan: t('Lớp mở sau') }, { v: 'chay', nhan: n > 1 ? t('Cả {n} lớp đang chạy', { n }) : t('{n} lớp đang chạy', { n }), ...(khoa ? { tat: true, title: t('Đổi kiểu Mốc Test chỉ áp cho lớp mở sau.') } : {}) }]} />
      {chay && chu && <p className="m-0 mt-2 text-[13px] text-dim">{chu}</p>}
      {them}
    </Field>
  );
}

/** Đợt 80b câu 9 (N596): trước khi lưu Đạt từ, máy chủ đếm số "Đang SOS" đổi mấy HV. "Lớp mở sau" mà không HV nào đổi thì không hiện gì. */
function SosSeDoi({ code, nguong, chay }: { code: string; nguong: string; chay: boolean }) {
  const [kq, setKq] = useState<{ them: number; bot: number } | 'loi' | null>(null);
  const so = Number(nguong.replace(',', '.')), hop = nguong.trim() !== '' && so >= 1 && so <= 100;
  useEffect(() => {
    setKq(null);
    if (!hop) return undefined;
    let bo = false;
    const h = setTimeout(() => {
      api.get<{ them: number; bot: number }>(`/admin/programmes/xem-truoc-nguong?code=${code}&nguongDat=${so}&apCho=${chay ? 'chay' : 'sau'}`)
        .then((x) => { if (!bo) setKq(x); }, () => { if (!bo) setKq('loi'); });
    }, 300);
    return () => { bo = true; clearTimeout(h); };
  }, [code, so, hop, chay]);
  if (!hop || (!chay && (!kq || kq === 'loi' || !(kq.them + kq.bot)))) return null;
  return (
    <p className="m-0 mt-2 text-sm font-semibold tabular-nums" aria-live="polite">
      {!kq ? t('Đang đếm HV SOS…') : kq === 'loi' ? t('Chưa đếm được HV SOS')
        : [kq.them && t('Sẽ thêm {n} HV SOS', { n: kq.them }), kq.bot && t('Sẽ bớt {n} HV SOS', { n: kq.bot })].filter(Boolean).join(' · ') || t('Số HV SOS không đổi')}
    </p>
  );
}

/**
 * PANEL "+ CHƯƠNG TRÌNH" (OV-6b2, GIỮ panel — [XM-3]: tạo mới cần Mã + Tên + Môn + Độ dài + Mốc cùng lúc). Sửa dòng có sẵn: tại ô (`OCt`).
 */
function ThemChuongTrinh({ onClose, onDone, onTaoLop }: { onClose: () => void; onDone: () => void; onTaoLop: (ma: string) => void }) {
  const toast = useToast();
  const form = useFormCt({ loai: 'moi' });
  const [busy, setBusy] = useState(false);
  const luu = async () => {
    form.lf.bam();
    if (form.loi.length > 0 || busy) return;
    setBusy(true);
    try {
      await form.gui();
      const ma = form.f.ma;
      toast.push('ok', t('Đã thêm {ten}', { ten: form.f.ten.trim() }), { ms: 10_000, hanhDong: { nhan: t('Tạo lớp'), onBam: () => onTaoLop(ma) } });
      onDone();
    } catch (e) { if (!(e instanceof ApiError && e.details?.o)) toast.push('error', (e as Error).message); } finally { setBusy(false); }
  };
  return (
    <KhungPanel tieuDe={t('Chương trình mới')} onDong={onClose}
      chan={{
        daSua: form.daSua, huy: { onClick: onClose, disabled: busy },
        conThieu: form.lf.conThieu(form.loi),
        chinh: <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={luu} disabled={busy}>{busy ? t('Đang lưu…') : t('Lưu')}</button>,
      }}>
      <div className="space-y-5 pt-4">
        <div className="flex gap-4 max-sm:flex-col">
          <div className="min-w-0 flex-1"><TruongCt o="ten" form={form} /></div>
          <TruongCt o="ma" form={form} />
        </div>
        {(['mon', 'so-tuan', 'moc', 'nguong'] as const).map((o) => <TruongCt key={o} o={o} form={form} />)}
      </div>
    </KhungPanel>
  );
}

/**
 * Ô SỬA TẠI CHỖ (GD-17b, mockup ⑩ K2 — cùng mẫu Chi nhánh / Tài khoản `SuaTaiDong`): ô có viền = bấm là sửa; hộp neo dưới ô (điện thoại: panel toàn màn)
 * với đúng một trường + Huỷ thay đổi · Lưu; bấm ra ngoài khi đã gõ → hỏi một lần. Lưu xong toast Hoàn tác: máy chủ trả đúng mọi dòng lần lưu đã đổi (`dao`);
 * Môn, Fast Track gửi lại dòng như trước khi sửa.
 */
function OCt({ d, o, mat, onDaLuu }: { d: DongCo; o: TruongO; mat: ReactNode; onDaLuu: () => void }) {
  const toast = useToast();
  const form = useFormCt(d);
  const truoc = useRef<FormCt>(form.f);
  const [chay, setChay] = useState(false);
  const { f } = form, doiKieu = kieuCua(f) !== kieuCua(truoc.current);
  /* Không có Test: ô Mốc Test chỉ còn Báo cáo PH, áp ngay cho mọi lớp như trước. */
  const apCho = d.loai === 'ct' && soLop(d) > 0 && (o === 'so-tuan' || o === 'nguong' || (o === 'moc' && !(f.khongTest && !doiKieu)));
  const apChay = apCho && chay && !doiKieu;
  return (
    <SuaTaiDong vien nhan={NHAN_O[o] ?? o} tieuDe={NHAN_O[o] ?? o} ten={tenDong(d)} mat={mat} daDoi={form.daSua || apChay}
      loiTruoc={false}
      phu={apCho ? <ApCho n={soLop(d)} chay={apChay} khoa={doiKieu} onChon={setChay} chu={f.khongTest ? null : o === 'nguong' ? t('Bài đã có điểm tính lại đạt, chưa đạt.') : t('Bài đã có điểm giữ nguyên.')}
        them={o === 'nguong' ? <SosSeDoi code={d.ct.code} nguong={f.nguong} chay={apChay} /> : undefined} />
        : d.loai === 'ft' && o === 'moc' ? <p className="m-0 rounded-md px-3 py-2 text-[13px] text-dim surface-2">{cauApDung(soLop(d))}</p> : undefined}
      onMo={() => { form.datLai(); setChay(false); truoc.current = fCua(d, form.suaCauTruc); }}
      onLuu={async () => {
        form.lf.bam();
        if (form.loi.length) throw new Error(form.loi[0].lyDo ?? form.loi[0].nhan);
        const kq = await form.gui(apChay ? { apCho: 'chay', o } : {});
        onDaLuu();
        const [duong, than] = yeuCauLuu(d, truoc.current), ten = d.loai === 'ft' ? tenDong(d) : kyHieuLop(d.ct.code, null) ?? d.ct.code;
        toast.hoanTac(kq?.lop ? t('Đã lưu {ten}, áp cho {n} lớp đang chạy', { ten, n: kq.lop }) : t('Đã lưu {ten}', { ten }), async () => {
          try { await (kq?.dao ? api.post('/admin/programmes/hoan-tac', { dao: kq.dao }) : api.put(duong, { ...than, dau: kq?.dau })); onDaLuu(); toast.push('ok', t('Đã hoàn tác')); } catch (e) { toast.push('error', (e as Error).message); }
        }, { key: `ct:${khoaDong(d)}:${o}` });
      }}>
      <div className="[&>*>.label]:sr-only"><TruongCt o={o} form={form} /></div>
      {o === 'moc' && khongTestCua(d) && !form.f.khongTest && <TruongCt o="nguong" form={form} />}
    </SuaTaiDong>
  );
}

/** Công tắc CÒN DÙNG tại dòng (GD-17b, mockup K2 — cùng dáng công tắc Quyền): bấm là lưu ngay + toast Hoàn tác (bấm lại). */
function CongTacConDung({ d, onDaLuu }: { d: DongCo; onDaLuu: () => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const bat = conDung(d);
  const dat = async (gt: boolean, hoanTac: boolean, dau?: string) => {
    const f = { ...fCua(d, coCauTruc(d)), conDung: gt, ...(hoanTac ? { dau } : {}) };
    const [duong, than] = yeuCauLuu(d, f);
    const kq = await api.put<{ dau?: string }>(duong, than);
    onDaLuu();
    if (!hoanTac) toast.hoanTac(gt ? t('Đã bật lại {ten}', { ten: tenDong(d) }) : t('Đã ngừng dùng {ten}', { ten: tenDong(d) }),
      async () => { try { await dat(!gt, true, kq?.dau); toast.push('ok', t('Đã hoàn tác')); } catch (e) { toast.push('error', (e as Error).message); } }, { key: `ct-dung:${khoaDong(d)}` });
  };
  return (
    <button type="button" role="switch" aria-checked={bat} disabled={busy} aria-label={`${t('Còn dùng')} · ${tenDong(d)}: ${bat ? t('Có') : t('Không')}`}
      onClick={async () => { setBusy(true); try { await dat(!bat, false); } catch (e) { toast.push('error', (e as Error).message); } finally { setBusy(false); } }}
      className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 border-0 bg-transparent text-[13px] font-semibold sm:min-h-[34px] ${bat ? 'text-slate-100' : 'text-slate-400'}`}>
      <span aria-hidden className={`relative h-[22px] w-[38px] shrink-0 rounded-full border transition-colors ${bat ? 'border-[color:var(--accent)] bg-[color:var(--accent)]' : 'border-[color:var(--line-strong)] bg-[color:var(--surface-2)]'}`}>
        <span className={`absolute left-0 top-[2px] h-4 w-4 rounded-full transition-transform ${bat ? 'translate-x-[18px] bg-[color:var(--bg)]' : 'translate-x-[2px] bg-slate-400'}`} />
      </span>
      {bat ? t('Có') : t('Không')}
    </button>
  );
}
