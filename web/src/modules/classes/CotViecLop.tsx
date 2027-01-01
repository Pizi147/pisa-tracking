import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CHU_VIEC, LOAI_HAN_CUA_VIEC, NHOM_VIEC_LABEL, bacDu, chiaKhoi, chuDuTen, chuTenViec, demBai, demKhoi, dongKhoi, laCham, laChaSos, locKhoi, oLocKhoi, quaHanKhoi, tenViecDu, type LocKhoi, type NhomViec } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { invalidate } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { useSession } from '../../lib/session.tsx';
import { MuiChev } from '../../ui/HangNhom.tsx';
import { DemViecPanel, QuayLaiPanel } from '../../ui/KhungPanel.tsx';
import { BadgeMo, BadgeTabSo, ChipHan } from '../../ui/Nhan.tsx';
import { NutXemThem } from '../../ui/PhanTrang.tsx';
import { OChonThuong } from '../../ui/OChonThuong.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { useNgayHan } from '../../ui/hanNgan.ts';
import { PanelViec } from '../congViec/PanelViecLuoi.tsx';
import { dongDiem, kyNangO } from '../congViec/DanhSachViec.tsx';
import { TenGon } from '../congViec/TenGon.tsx';
import { ViecCungHv } from '../congViec/ViecKhacHv.tsx';
import { duongDoiTrang, lamTaiCho, moCaDong, moSangTest } from '../congViec/lamTaiCho.ts';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { useViecLop } from './ThanhViecLop.tsx';

/** Bấm dòng thì xổ từng HV (dòng "n HV" chỉ để nhìn, hoặc dòng gộp không có khung làm chung); còn lại mở khung việc. */
const xoRa = (it: WorkItem) => !!it.con?.length && !laChaSos(it) && !moCaDong(it) && it.group !== 'score';
/** `truoc`: việc mở trước khi bấm sang "Việc khác với HV này" (nút Quay lại). `ds` chụp lúc bấm: việc vừa xong rời danh sách vẫn đếm đúng "i / n" và tìm được việc kế. */
type DangMo = { it: WorkItem; ds: WorkItem[]; truoc?: DangMo };
const MOI: LocKhoi = { hangMuc: '', nguoi: null };

/**
 * CỘT "CÔNG VIỆC" Ở HỒ SƠ LỚP (đợt 41c, N226 ④, N409, N495 ⑤, N496 ⑧; khung `thiet-ke/v75/y/b-3-lop.js` `veCv`; thay dải chip "Việc cần làm" GD-6): có ở mọi tab, thu gọn được, nhớ
 * theo tài khoản và chỉ đổi khi người dùng bấm. GVCN, lãnh đạo thấy việc cả lớp (`cot`, máy chủ đã lọc theo người xem); GV bộ môn, TVV, BPXL chỉ việc mình.
 * Dữ liệu: GV không chủ nhiệm lớp dùng bản badge menu đã nạp (0 lời gọi), vai khác dùng phần việc của lượt tải trang; "Đã xong" gọi riêng khi tắt "Chưa làm".
 */
export function CotViecLop({ classId, gvcn, onDoi }: { classId: number; gvcn: boolean; onDoi: () => void }) {
  const { session } = useSession();
  const { homNay } = useNgayNghiepVu();
  const ngayHan = useNgayHan();
  const navigate = useNavigate();
  const toiId = session?.user?.id ?? 0, h = homNay ?? '';
  const { data, error, reload } = useViecLop(classId, true, gvcn);

  const khoaNho = `pisa.lop.cv.u${toiId}`;
  const [thu, setThu] = useState(() => { try { return localStorage.getItem(khoaNho) === 'thu'; } catch { return false; } });
  const bamThu = () => { const m = !thu; setThu(m); try { if (m) localStorage.setItem(khoaNho, 'thu'); else localStorage.removeItem(khoaNho); } catch { /* trình duyệt chặn: chỉ không nhớ */ } };
  const [loc, setLoc] = useState<LocKhoi>(MOI);
  const [chuaLam, setChuaLam] = useState(true);
  const [het, setHet] = useState(false);
  const [xo, setXo] = useState<ReadonlySet<string>>(new Set());
  const [mo, setMo] = useState<DangMo | null>(null);

  const daXong = useApi<{ ds: WorkItem[] }>(chuaLam || thu ? null : `/classes/${classId}/viec-da-xong`, [classId]);
  const xong = useMemo(() => (chuaLam ? [] : (daXong.data?.ds ?? []).map((x) => ({ ...x, mine: x.ownerId === toiId, owner: x.nguoiXong ?? x.owner }))), [chuaLam, daXong.data, toiId]);
  const viec = data?.cot ?? data?.cuaToi;
  const dong = useMemo(() => dongKhoi(viec ?? [], h), [viec, h]);
  const loai = useMemo(() => dongKhoi(locKhoi(viec ?? [], loc), h), [viec, loc, h]);
  const oLoc = useMemo(() => oLocKhoi(viec ?? [], loc, toiId, h, xong), [viec, loc, toiId, h, xong]);

  if (error && !viec) return <section className="lcv" aria-label={t('Công việc')}><p className="lcv-rong" role="alert">{t('Chưa tải được công việc.')} <button type="button" className="link" onClick={reload}>{t('Thử lại')}</button></p></section>;
  if (!viec) return <div className={thu ? 'lcv-dai' : 'lcv lcv-cho'} aria-busy="true" aria-label={t('Công việc')} />;
  if (!dong.length && !xong.length && chuaLam && !mo) return null;

  const quaHan = quaHanKhoi(dong), soViec = demKhoi(dong);
  const ten = <><b>{t('Công việc')}</b>{soViec > 0 && <BadgeMo so={soViec} />}<BadgeTabSo b={{ so: quaHan, n: soViec, quaHan, ganHan: 0 }} /></>;
  const haiNhom = gvcn && !!data?.cot && loc.nguoi === null;
  const cl = chiaKhoi(loai, { haiNhom, het, xong: locKhoi(xong, loc) });
  const TEN_NHOM = { '': '', 'Của bạn': t('Của bạn'), 'Người khác': t('Người khác'), 'Đã xong': t('Đã xong') };

  /* "Việc tiếp ›" đi theo danh sách đang lọc, từng HV của dòng "n HV" lần lượt; đang chia hai nhóm thì đi trong nhóm của việc vừa bấm. */
  const thuTu = loai.flatMap((d) => (xoRa(d) ? d.con! : [d])).filter((x) => lamTaiCho(x) && !(x.mine && moSangTest(x, false)));
  const bam = (it: WorkItem) => {
    const test = it.mine ? moSangTest(it, false) : null;
    if (test) { navigate(test); return; }
    if (!lamTaiCho(it) && !it.xong) { navigate(duongDoiTrang(it)); return; }
    setMo({ it, ds: haiNhom ? thuTu.filter((x) => !!x.mine === !!it.mine) : thuTu });
  };
  const con = new Set(thuTu.map((x) => x.key));
  const i = mo ? mo.ds.findIndex((x) => x.key === mo.it.key) : -1;
  const ke = mo && i >= 0 ? mo.ds.slice(i + 1).find((x) => con.has(x.key)) ?? null : null;
  const daLam = () => { invalidate('/my-work'); onDoi(); };

  const veDong = (it: WorkItem) => {
    const mor = xoRa(it), moRa = mor && xo.has(it.key), v = tenViecDu(it), cham = it.group === 'score';
    const soHv = it.con?.length ? new Set(it.con.map((c) => c.studentId)).size : it.emIds?.length ?? it.emTen?.length ?? 0;
    /* Đợt 79b: một HV có hai dòng trong nhóm → mỗi dòng ghi mốc (lượt Test) và hạn; đầu nhóm ghi cả số HV lẫn số việc để khớp số dòng mở ra. */
    const lap = new Set(it.con?.map((c) => c.studentId).filter((id, i, ds) => ds.indexOf(id) !== i));
    const nHv = [t('{n} HV', { n: soHv }), ...(lap.size ? [t('{n} việc', { n: it.con!.length })] : [])].join(' · ');
    const doi = cham ? t('{n} bài', { n: it.con?.length ? demBai(laCham(it)).n : it.soBai ?? it.count ?? 0 }) : it.studentId != null ? it.studentName : soHv > 1 || lap.size ? nHv : it.con?.[0]?.studentName ?? it.emBoSung?.[0]?.ten ?? it.hocVienLienQuan ?? '';
    const ai = it.mine ? '' : it.owner ?? (it.ownerId == null ? t('Chưa có người phụ trách') : '');
    return (
      <li key={it.key}>
        <button type="button" data-hd="lop-viec" data-khoa={it.key} className="lcv-v" title={[bacDu(chuDuTen(v)), it.phanBiet, ai].filter(Boolean).join(' · ')} aria-expanded={mor ? moRa : undefined} aria-current={mo?.it.key === it.key ? 'true' : undefined}
          onClick={() => (mor ? setXo((s) => { const n = new Set(s); if (!n.delete(it.key)) n.add(it.key); return n; }) : bam(it))}>
          <span className="lcv-ten">{v.viec && bacDu(v.viec)}{v.dau && ` ${bacDu(v.dau)}`}{cham && v.nhat && ` · ${v.nhat}`}{it.phanBiet && <span className="lcv-pb"> · {it.phanBiet}</span>}</span>
          {it.xong ? <span className="lcv-xong"><span aria-hidden>✓</span> {ngayHan(it.xong)}</span> : <ChipHan loai={LOAI_HAN_CUA_VIEC[it.group] ?? 'viec-van-hanh'} han={it.due} gio={it.gio} />}
          <span className="lcv-phu">
            <span className="lcv-hv"><span>{doi}</span>{mor && <MuiChev mo={moRa} />}{kyNangO(it, dongDiem(it)).map((k) => <span key={k} className="cv-kn">{k}</span>)}</span>
            {ai && <span className="lcv-ai"><TenGon ten={ai} /></span>}
          </span>
        </button>
        {moRa && <ul className="lcv-con">{it.con!.map((c) => <li key={c.key}><button type="button" data-khoa={c.key} aria-current={mo?.it.key === c.key ? 'true' : undefined} onClick={() => bam(c)}>
          <span>{c.studentName}{lap.has(c.studentId) && (c.phanBiet || c.phu) && <span className="lcv-pb"> · {dich(c.phanBiet || c.phu!)}</span>}</span>{(c.due !== it.due || lap.has(c.studentId)) && <ChipHan loai={LOAI_HAN_CUA_VIEC[c.group] ?? 'viec-van-hanh'} han={c.due} gio={c.gio} />}</button></li>)}</ul>}
      </li>
    );
  };

  return (
    <>
      {thu ? <button type="button" className="lcv-dai" aria-expanded={false} onClick={bamThu}>{ten}<MuiChev mo={false} /></button> : (
        <section className="lcv" aria-label={t('Công việc')}>
          <button type="button" className="lcv-dau" aria-expanded onClick={bamThu}>{ten}<MuiChev mo={false} cl="rotate-180" /></button>
          <div className={`lcv-loc ${data?.cot ? '' : 'mot'}`}>
            <OChonThuong aria-label={t('Hạng mục')} dangLoc={!!loc.hangMuc} value={loc.hangMuc} onChange={(e) => { setHet(false); setLoc({ ...loc, hangMuc: e.target.value as NhomViec | '' }); }}>
              <option value="">{t('Hạng mục')}</option>
              {oLoc.hangMuc.map((x) => <option key={x.khoa} value={x.khoa}>{NHOM_VIEC_LABEL[x.khoa]} · {x.so}</option>)}
            </OChonThuong>
            {data?.cot && <OChonThuong aria-label={t('Người phụ trách')} dangLoc={loc.nguoi !== null} value={loc.nguoi ?? ''} onChange={(e) => { setHet(false); setLoc({ ...loc, nguoi: e.target.value === '' ? null : Number(e.target.value) }); }}>
              <option value="">{t('Người phụ trách')}</option>
              {oLoc.nguoi.map((x) => <option key={x.id} value={x.id}>{x.id === toiId ? t('Bạn') : x.ten ?? t('Chưa có người phụ trách')} · {x.so}</option>)}
            </OChonThuong>}
            <label className="lcv-gat"><span>{CHU_VIEC.chuaXong}</span>
              <button type="button" role="switch" aria-checked={chuaLam} aria-label={CHU_VIEC.chuaXong} className="day-cong-tac" onClick={() => { setHet(false); setChuaLam(!chuaLam); }} /></label>
          </div>
          {cl.nhom.map((n) => <div key={n.ten}>{n.ten && <h3>{TEN_NHOM[n.ten]}<BadgeMo so={n.so} /></h3>}<ul>{n.hien.map(veDong)}</ul></div>)}
          {!chuaLam && daXong.error && <p className="lcv-rong" role="alert">{t('Chưa tải được việc đã xong.')} <button type="button" className="link" onClick={daXong.reload}>{t('Thử lại')}</button></p>}
          {!cl.nhom.length && !(daXong.error && !chuaLam) && <p className="lcv-rong">{!chuaLam && daXong.loading ? t('Đang tải…') : t('Không có việc nào')}</p>}
          {(cl.conLai > 0 || het) && <NutXemThem n={cl.conLai} mo={het} onBam={() => setHet(!het)} donVi={t('việc')} />}
        </section>
      )}
      {mo && (
        <ViecCungHv.Provider value={{ ds: viec, mo: (it) => setMo({ it, ds: [], truoc: mo }) }}>
          <QuayLaiPanel.Provider value={mo.truoc ? { nhan: bacDu(chuTenViec(tenViecDu(mo.truoc.it))), khoa: mo.truoc.it.key, onClick: () => setMo(mo.truoc!) } : null}>
            <DemViecPanel.Provider value={i >= 0 ? { i: i + 1, n: mo.ds.length, nhan: t('Công việc') } : null}>
              <PanelViec key={mo.it.key} it={mo.it} onDong={() => setMo(null)} onDaLam={daLam} onTiep={ke ? () => setMo({ it: ke, ds: mo.ds }) : null} />
            </DemViecPanel.Provider>
          </QuayLaiPanel.Provider>
        </ViecCungHv.Provider>
      )}
    </>
  );
}
