import { createContext, useContext, useState, type ReactNode } from 'react';
import { tenMon, type DeadlineKind } from '@shared/domain/index.ts';
import { fmtBand } from '@shared/domain/display.ts';
import { dich, t } from '@shared/i18n/index.ts';
import type { CaseLuot } from '../yThuc/kieu.ts';
import { tenPa } from '../yThuc/KhoiChonPa.tsx';
import { ChipHan } from '../../ui/Nhan.tsx';
import { ChuDich, ChuViecTiep } from '../../ui/ChuDich.tsx';
import { MuiChev } from '../../ui/HangNhom.tsx';

/** E1 (mockup v33 e1): panel việc chính mở Case tại chỗ — view `case-{id}` trong ngăn xếp panel việc (‹ về việc chính). Null = nơi không hỗ trợ (chỉ xem). */
/* N179 ② (chủ SP 08/12 khuya: "chưa thấy list phương án / case đang chạy"): khối MỞ SẴN; gập một lần thì nhớ theo trình duyệt (khoá mới — bỏ trạng thái gập 03/12). */
const KHOA_GAP = 'pisa-cpa-gap';
export const MoCaseTaiCho = createContext<((caseId: number) => void) | null>(null);

/* N131 ④: MỘT bộ chữ trạng thái Case / PA. Dấu nhìn kèm chữ: vòng nét đứt = chờ · chấm đặc = đang chạy · ✓ = xong. */
type Tt = CaseLuot['trangThai'] | 'xac_nhan';
const TT: Record<Tt, { chu: () => string; dau: 'cho' | 'dang' | 'xong' }> = {
  cho_mo_ta: { chu: () => t('Chờ mô tả Case'), dau: 'cho' },
  cho_pa: { chu: () => t('Chờ PA'), dau: 'cho' },   // Đợt 6 (N317 ①): có nguyên nhân / mô tả, chưa có PA
  cho_xac_nhan: { chu: () => t('Chờ xác nhận PA'), dau: 'cho' },
  cho_chon: { chu: () => t('Chờ chọn PA'), dau: 'cho' },   // N331: MT mới còn SOS, PA cũ còn chạy
  xac_nhan: { chu: () => t('Chờ xác nhận PA'), dau: 'cho' },   // Đợt 42a: `cho_chon` mà PA chờ cùng loại PA đang chạy — chỉ là chữ hiện, máy chủ không có trạng thái này
  dang: { chu: () => t('Đang chạy'), dau: 'dang' },
  cho_ket: { chu: () => t('Chờ kết quả cuối'), dau: 'cho' },   // Đợt 42a: mọi PA xong, Case còn mở
  xong: { chu: () => t('Xong'), dau: 'xong' },
};
/** Đợt 71i (U1-L01): viết nguyên tên lớp — ghép chữ lúc chạy thì Tailwind bỏ màu của chấm trạng thái. */
const LOP_TT = { cho: 'tt-cho', dang: 'tt-dang', xong: 'tt-xong' } as const;
/** Đợt 42a (khung v75 màn 5): PA chờ cùng loại một PA đang chạy của Case → chỉ cần xác nhận (cùng luật `chiXacNhanPa`). */
export const cungLoaiPa = (cacPa: CaseLuot['cacPa'] = []): boolean => cacPa.some((x) => x.cho && cacPa.some((y) => !y.cho && y.loai === x.loai));
/** XM #2660 (e2): chữ trạng thái Case một bộ (N131 ④) — thẻ kỹ năng ở panel Case và dòng Case trong Tuyến. */
export const chuTtCase = (k: CaseLuot['trangThai'], chiXacNhan = false) => TT[k === 'cho_chon' && chiXacNhan ? 'xac_nhan' : k].chu();
const ttHien = (c: CaseLuot): Tt => (c.trangThai === 'cho_chon' && cungLoaiPa(c.cacPa) ? 'xac_nhan' : c.trangThai);

/**
 * E1 (mockup v33 e1, thiết kế E · N91 · N95 · N103): khối "Case & phương án" trong panel việc chính SOS — mỗi kỹ năng một dòng: kỹ năng + điểm thiếu · nguyên nhân · PA ·
 * trạng thái. Bấm dòng = bung tại chỗ (điểm / kỳ vọng · MT trước · mô tả · phương án · việc tiếp) + "Mở Case ›" (panel Case, ‹ về việc chính). Một dòng một kiểu mở (không link trong dòng).
 * Dữ liệu đi CÙNG câu việc chính (`chaCuaLuot` `kemCase`) — 0 request thêm.
 */
export function KhoiCasePa({ cases, nhanLuot, gapSan = false }: { cases: CaseLuot[]; /** "W4 NOV MT2" — chữ mờ cạnh tiêu đề. */ nhanLuot: string | null;
  /** Chủ SP duyệt #2785 (08/12): trong panel việc tuyến SOS khối GẬP sẵn, bấm mở (không nhớ); hồ sơ HV / Theo dõi vẫn mở sẵn + nhớ gập. */ gapSan?: boolean }) {
  const moCase = useContext(MoCaseTaiCho);
  const [mo, setMo] = useState<number | null>(null);
  const [moKhoi, setMoKhoi] = useState(() => { if (gapSan) return false; try { return localStorage.getItem(KHOA_GAP) !== '1'; } catch { return true; } });
  const doiKhoi = () => { const v = !moKhoi; setMoKhoi(v); if (gapSan) return; try { if (v) localStorage.removeItem(KHOA_GAP); else localStorage.setItem(KHOA_GAP, '1'); } catch { /* không lưu được: lần sau mở */ } };
  if (!cases.length) return null;
  return (
    <KhungCasePa tt={cases.map(ttHien)} nhanLuot={nhanLuot} mo={moKhoi} onDoi={doiKhoi}>
      {moKhoi && <>
      <div className="cpa-cot" aria-hidden><span>{t('Kỹ năng')}</span><span>{t('Nguyên nhân')}</span><span>{t('Phương án')}</span><span>{t('Người giữ')}</span><span>{t('Trạng thái')}</span><span>{t('Hạn')}</span><span /></div>
      {cases.map((c) => {
        const bung = mo === c.id;
        const thieu = c.band != null && c.kyVong != null && c.band < c.kyVong ? c.kyVong - c.band : null;
        const tt = TT[ttHien(c)];
        const dangCho = c.trangThai === 'cho_chon' || c.trangThai === 'cho_xac_nhan';
        const dsPa = (dayDu: boolean) => c.cacPa.map((x, i) => {
          const cho = x.cho && dangCho && c.cacPa.length > 1;   // PA chờ: dòng gọn chữ nhạt (cột Trạng thái đã ghi), bung ra thì ghi "chờ"
          return <span key={i} className={`block ${!dayDu && cho ? 'text-dim' : ''}`} title={dayDu ? undefined : x.ten ?? tenPa(x.loai)}>{x.ten ?? tenPa(x.loai)}{dayDu && cho && <span className="text-dim"> · {t('chờ')}</span>}</span>;
        });
        const kn = tenMon(null, c.kyNang);
        return (
          <div key={c.id}>
            <div className={`cp-h ${bung ? 'mo' : ''}`} role="button" tabIndex={0} aria-expanded={bung}
              onClick={() => setMo(bung ? null : c.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setMo(bung ? null : c.id); } }}>
              <span className="cp-kn"><b>{kn}</b>{thieu != null && <b className="so chua">−{fmtBand(thieu)}</b>}</span>
              <span className="cp-case">{c.nguyenNhan ? dich(c.nguyenNhan) : <span className="text-faint">{t('chưa mô tả')}</span>}</span>
              <span className="cp-pa">{c.cacPa.length ? dsPa(false) : <span className="text-faint">—</span>}</span>
              <span className="cp-ng">{c.nguoiGiu ?? <span className="text-faint">—</span>}</span>
              <span className={`cp-tt ${LOP_TT[tt.dau]}`}>{tt.dau === 'xong'
                ? <svg className="cp-dau xong" viewBox="0 0 14 14" aria-hidden><path d="M2.5 7.5l3 3 6-6.5" /></svg>
                : <i className={`cp-dau ${LOP_TT[tt.dau]}`} aria-hidden />}{tt.chu()}</span>
              {/* N179 ②: hạn việc tiếp (thường là Ghi kết quả PA) ngay trên dòng — không phải bung mới thấy. */}
              <span className="cp-han">{tt.dau !== 'xong' && c.viecTiep?.han && c.viecTiep.loaiHan ? <ChipHan loai={c.viecTiep.loaiHan as DeadlineKind} han={c.viecTiep.han} ky={c.viecTiep.ky} /> : null}</span>
              <MuiChev noi nho mo={bung} cl="chev" />
            </div>
            {bung && (
              <div className="cp-ct">
                {/* XM #2660 (e1b): dải điểm như panel Case (`cs-diem`): Điểm · Kỳ vọng · MT trước. */}
                <div className="cs-diem">
                  <span>{t('Điểm')} <b className={thieu != null ? 'xau' : ''}>{c.band != null ? fmtBand(c.band) : '—'}</b></span>
                  {c.kyVong != null && <span>{t('Kỳ vọng')} <b>{fmtBand(c.kyVong)}</b></span>}
                  {c.truoc != null && <span>{t('MT trước')} <b>{fmtBand(c.truoc)}</b></span>}
                </div>
                <div className="cp-kv">
                  <span className="lb">{t('Mô tả')}</span><span>{c.moTa ? <ChuDich chu={c.moTa} nguon={c.mtId != null ? { bang: 'case_issues', id: c.mtId, cot: 'observation' } : null} /> : <span className="text-faint">{t('chưa mô tả')}</span>}</span>
                  <span className="lb">{t('Phương án')}</span><span>{c.cacPa.length ? dsPa(true) : '—'}</span>
                  {/* XM #2660 (e1b, N95): việc kế của Case · người · hạn — cùng luật việc tiếp với HV & Lớp, đến cùng lần gọi panel. */}
                  {c.viecTiep && <><span className="lb">{t('Việc tiếp')}</span><span><ChuViecTiep v={c.viecTiep} />{c.viecTiep.nguoi && ` · ${c.viecTiep.nguoi}`}
                    {c.viecTiep.han && c.viecTiep.loaiHan && <> · <ChipHan loai={c.viecTiep.loaiHan as DeadlineKind} han={c.viecTiep.han} ky={c.viecTiep.ky} /></>}</span></>}
                </div>
                {moCase && <button type="button" className="btn btn-sm min-h-[44px] justify-self-start sm:min-h-[32px]" onClick={() => moCase(c.id)}>{t('Mở Case {kn} ›', { kn })}</button>}
              </div>
            )}
          </div>
        );
      })}
      </>}
    </KhungCasePa>
  );
}

/** Khung + thanh gập "Case & phương án · n kỹ năng · tóm tắt trạng thái" — khối trên và Case của từng HV trong việc nhóm (N323) dùng chung. */
export function KhungCasePa({ tt, nhanLuot = null, mo, onDoi, children }: { tt: Tt[]; nhanLuot?: string | null; mo: boolean; onDoi: () => void; children: ReactNode }) {
  /* Đợt 61: đếm theo CHỮ — `cho_xac_nhan` và `xac_nhan` cùng là "Chờ xác nhận PA". */
  const chu = (['cho_mo_ta', 'cho_pa', 'cho_xac_nhan', 'xac_nhan', 'cho_chon', 'dang', 'cho_ket', 'xong'] as const).flatMap((k) => tt.filter((x) => x === k).map(() => TT[k].chu()));
  const tom = [...new Set(chu)].map((c) => `${chu.filter((x) => x === c).length} ${c.charAt(0).toLowerCase()}${c.slice(1)}`).join(' · ');
  return (
    <div className="cpa-bo"><section className={`cpa ${mo ? '' : 'gap'}`} aria-label={t('Case và phương án')}>
      <button type="button" className="cpa-dau" aria-expanded={mo} onClick={onDoi}>
        <h4>{t('Case & phương án')}</h4><span className="text-dim">{[t('{n} kỹ năng', { n: tt.length }), nhanLuot].filter(Boolean).join(' · ')}</span>
        {!mo && <span className="cpa-tom">{tom}</span>}{/* Đợt 6 (v48 khung 1): mở thì bảng đã đủ, không lặp */}
        <MuiChev noi nho mo={mo} cl="chev" />
      </button>
      {children}
    </section></div>
  );
}
