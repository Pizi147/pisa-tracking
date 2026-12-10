/**
 * N194 (chủ SP 10/12, mockup `thiet-ke/v38/binh-luan.html`): BÌNH LUẬN + TRẢ LỜI trong MỌI panel việc — một khối, đặt ngay trên Nhật ký (panel lô: cuối thân).
 * Ai mở được việc thì đọc + viết (máy chủ cùng cổng đọc việc). Trả lời MỘT tầng. Sửa: chỉ của mình, rời ô là lưu + Hoàn tác (không nút Huỷ).
 * Xoá mềm + Hoàn tác (người viết · Quản trị). Gửi lỗi → chữ còn nguyên, "Gửi lại". `?bl=<id>` (chuông) → cuộn tới + tô nhẹ.
 * Tốc độ: MỘT GET khi mở panel; gửi / sửa / xoá chỉ thay dòng vừa đổi (không tải lại danh sách, không đụng `/my-work`).
 */
import { useEffect, useRef, useState } from 'react';
import { DauMuc } from '../../ui/DauMuc.tsx';
import { useSearchParams } from 'react-router-dom';
import { ROLE_LABEL, TRAN_CHU_DAI, type Role } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import { api } from '../../lib/api.ts';
import { useApi, ngheBanMoi } from '../../lib/useApi.ts';
import { OSoan } from '../../ui/ChuDinhDang.tsx';
import { ChuDich } from '../../ui/ChuDich.tsx';
import { MenuDong, MucDauPanel } from '../../ui/MenuDong.tsx';
import { useNhap } from '../../ui/KhungPanel.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { NUT_DONG } from '../../ui/khungPanelChung.ts';
import { lucVn } from './gioVn.ts';

export type LoaiBinhLuan = string;   // khoá việc máy chủ: loại khối giao việc · 'van_hanh' · 'case'
type Dong = {
  id: number; chaId: number | null; nguoi: { id: number; ten: string | null; vai: string | null };
  noiDung: string | null; taoLuc: string; suaLuc: string | null; traLoi: string | null; cuaToi: boolean; xoaDuoc: boolean;
};

const VAI_NGAN: Record<string, string> = { system_admin: t('Quản trị'), teacher: t('GV'), consultant: t('TVV'), scheduler: 'BPXL' };
const vaiNgan = (v: string | null) => (v ? VAI_NGAN[v] ?? ROLE_LABEL[v as Role] ?? '' : '');
const chuDau = (ten: string | null) => (ten ?? '?').trim().split(/\s+/).slice(-2).map((w) => w[0] ?? '').join('').toUpperCase();
const luc = (iso: string) => {
  const s = lucVn(iso);
  return s.slice(0, 10) === lucVn(new Date().toISOString()).slice(0, 10) ? `${t('Hôm nay')} ${s.slice(11)}` : s;
};
const trong = (s: string) => !s.trim();

/** `id` null (việc chưa có / đang tải) → không vẽ. */
export function BinhLuanViec({ loai, id }: { loai: LoaiBinhLuan; id: number | null | undefined }) {
  return id ? <KhoiBinhLuan key={`${loai}:${id}`} loai={loai} id={id} /> : null;
}

function KhoiBinhLuan({ loai, id }: { loai: string; id: number }) {
  const { data, error, setData, reload } = useApi<Dong[]>(`/binh-luan/${loai}/${id}`);
  const toast = useToast();
  const [params] = useSearchParams();
  const [to, setTo] = useState<number | null>(() => Number(params.get('bl')) || null);
  const [moi, setMoi, daGuiMoi] = useNhap<string>(`bl-moi`, '');
  const [tra, setTra] = useState<{ luong: number; dong: number; ten: string | null } | null>(null);
  const [chuTra, setChuTra, daGuiTra] = useNhap<string>(`bl-tra`, '');
  const [dang, setDang] = useState<'moi' | 'tra' | null>(null);
  const [loi, setLoi] = useState<{ o: 'moi' | 'tra'; chu: string } | null>(null);
  const [sua, setSua] = useState<{ id: number; chu: string; goc: string } | null>(null);
  const khoi = useRef<HTMLElement>(null);
  useEffect(() => ngheBanMoi(`/binh-luan/${loai}/${id}`, (d) => setData(d as Dong[])), [loai, id, setData]);

  /* `true`: khối khác cùng việc đang mở (Case ở thân trang + panel) nhận luôn bản mới, không gọi thêm. */
  const thay = (d: Dong) => setData((ds) => (ds ?? []).some((x) => x.id === d.id) ? (ds ?? []).map((x) => (x.id === d.id ? d : x)) : [...(ds ?? []), d], true);

  /* Chuông → cuộn tới dòng, tô nhẹ rồi tắt. */
  useEffect(() => {
    if (!to || !data) return undefined;
    document.getElementById(`bl-${to}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    const h = setTimeout(() => setTo(null), 2600);
    return () => clearTimeout(h);
  }, [to, !!data]);   // eslint-disable-line react-hooks/exhaustive-deps

  const gui = async (o: 'moi' | 'tra') => {
    const chu = o === 'moi' ? moi : chuTra;
    if (trong(chu) || dang) return;
    setDang(o); setLoi(null);
    try {
      const d = await api.post<Dong>(`/binh-luan/${loai}/${id}`, { noiDung: chu, traLoiId: o === 'tra' ? tra?.dong : undefined });
      thay(d); setTo(d.id);
      if (o === 'moi') { daGuiMoi(chu); setMoi(''); } else { daGuiTra(chu); setChuTra(''); setTra(null); }
    } catch (e) {
      setLoi({ o, chu: (e as Error).message || t('Chưa gửi được — chữ còn nguyên.') });
    } finally { setDang(null); }
  };

  const luuSua = async () => {
    if (!sua) return;
    const { id: blId, chu, goc } = sua;
    setSua(null);
    if (trong(chu) || chu === goc) return;
    try {
      thay(await api.patch<Dong>(`/binh-luan/${blId}`, { noiDung: chu }));
      toast.hoanTac(t('Đã lưu sửa bình luận'), async () => { thay(await api.patch<Dong>(`/binh-luan/${blId}`, { noiDung: goc })); }, { key: `bl-sua-${blId}` });
    } catch (e) {
      setSua({ id: blId, chu, goc });   // lỗi: mở lại ô với chữ đang gõ
      toast.push('error', (e as Error).message || t('Không lưu được — chữ còn nguyên.'));
    }
  };

  const xoa = async (d: Dong) => {
    try {
      thay(await api.del<Dong>(`/binh-luan/${d.id}`));
      toast.hoanTac(t('Đã xoá bình luận'), async () => { thay(await api.post<Dong>(`/binh-luan/${d.id}/khoi-phuc`)); }, { key: `bl-xoa-${d.id}` });
    } catch (e) { toast.push('error', (e as Error).message || t('Chưa xoá được.')); }
  };

  if (error && !data) return (
    <section className="bl muc-pn" aria-label={t('Bình luận')}>
      <DauMuc cap={4} chu={t('Bình luận')} />
      <p className="bl-goi" role="alert">{t('Chưa tải được bình luận.')} <button type="button" className="link" onClick={reload}>{t('Thử lại')}</button></p>
    </section>
  );
  const ds = data ?? [];
  const goc = ds.filter((d) => d.chaId == null);
  const con = (cha: number) => ds.filter((d) => d.chaId === cha && d.noiDung != null);
  const n = ds.filter((d) => d.noiDung != null).length;

  const oSoan = (o: 'moi' | 'tra', nhan: string) => {
    const chu = o === 'moi' ? moi : chuTra;
    const doi = o === 'moi' ? setMoi : setChuTra;
    const l = loi?.o === o ? loi.chu : null;
    return (
      <div className={`bl-o${trong(chu) ? '' : ' mo'}`}>
        <OSoan value={chu} onChange={(v) => { doi(v); if (l) setLoi(null); }} ariaLabel={nhan} placeholder={`${nhan}…`} thap toiDa={TRAN_CHU_DAI}
          invalid={!!l} describedBy={l ? `bl-loi-${o}` : undefined}
          onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !e.nativeEvent.isComposing) { e.preventDefault(); void gui(o); } }}
          cuoiThanh={<button type="button" className="btn btn-primary btn-sm" disabled={trong(chu) || !!dang} aria-busy={dang === o || undefined} onClick={() => void gui(o)}>
            {dang === o ? t('Đang gửi…') : l ? t('Gửi lại') : t('Gửi')}</button>} />
        {l && <p className="bl-loi" id={`bl-loi-${o}`} role="alert">{l} {t('Chữ còn nguyên.')}</p>}
      </div>
    );
  };

  const dong = (d: Dong, luong: number) => {
    if (d.noiDung == null) return (
      <div className="bl-dong xoa" id={`bl-${d.id}`} key={d.id}><span className="bl-av rong" aria-hidden="true" /><p className="bl-xoa">{t('Bình luận đã xoá')}</p></div>
    );
    const dangSua = sua?.id === d.id;
    const muc = [
      ...(d.cuaToi ? [{ key: 'sua', nhan: t('Sửa'), onChon: () => setSua({ id: d.id, chu: d.noiDung!, goc: d.noiDung! }) }] : []),
      ...(d.xoaDuoc ? [{ key: 'xoa', nhan: t('Xoá'), nguyHiem: true, onChon: () => void xoa(d) }] : []),
    ];
    return (
      <div className={`bl-dong${to === d.id ? ' to' : ''}`} id={`bl-${d.id}`} key={d.id}>
        <span className="bl-av" aria-hidden="true">{chuDau(d.nguoi.ten)}</span>
        <div className="bl-than">
          <div className="bl-tren">
            <b className="bl-ten">{d.nguoi.ten ?? t('Tài khoản đã xoá')}</b>
            {vaiNgan(d.nguoi.vai) && <span className="bl-vai">{vaiNgan(d.nguoi.vai)}</span>}
            {d.chaId != null && <span className="bl-tra-ai"><span className="bl-mui" aria-hidden="true">↳</span> {t('trả lời')} <b>{d.traLoi ?? ds.find((x) => x.id === d.chaId)?.nguoi.ten ?? ''}</b></span>}
            <span className="bl-luc"><time dateTime={d.taoLuc}>{luc(d.taoLuc)}</time>{d.suaLuc ? ` · ${t('đã sửa')}` : ''}</span>
            {!dangSua && muc.length > 0 && <span className="bl-them"><MenuDong muc={muc} giuMenu nhan={t('Thao tác với bình luận')} /></span>}
          </div>
          {dangSua
            ? <div className="bl-o mo dang-sua">
                <OSoan value={sua.chu} onChange={(v) => setSua((s) => (s ? { ...s, chu: v } : s))} ariaLabel={t('Sửa bình luận')} thap toiDa={TRAN_CHU_DAI}
                  onBlur={() => void luuSua()} onKeyDown={(e) => {
                    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setSua(null); }
                    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); (e.currentTarget as HTMLElement).blur(); }
                  }} />
              </div>
            : <div className="bl-nd"><ChuDich chu={d.noiDung} nguon={{ bang: 'viec_binh_luan', id: d.id, cot: 'noi_dung' }} /></div>}
          {!dangSua && <div className="bl-duoi">
            <button type="button" className="link" onClick={() => { setTra({ luong, dong: d.id, ten: d.nguoi.ten }); setLoi(null); requestAnimationFrame(() => khoi.current?.querySelector<HTMLElement>('.bl-tra [role=textbox]')?.focus()); }}>{t('Trả lời')}</button>
            {d.chaId == null && con(d.id).length > 0 && <span className="bl-dem">{t('{n} trả lời', { n: con(d.id).length })}</span>}
          </div>}
        </div>
      </div>
    );
  };

  return (
    <MucDauPanel.Provider value={[]}>
      {/* Bấm nút không cướp focus của ô đang gõ: ô rỗng mất focus thì co lại → panel đang cuộn đáy dịch, cú bấm trượt (bấm thử 10/12). */}
      <section ref={khoi} className="bl muc-pn" aria-labelledby={`bl-dau-${loai}-${id}`} data-bl-khoi=""
        onMouseDown={(e) => { if ((e.target as HTMLElement).closest('button')) e.preventDefault(); }}>
        <DauMuc cap={4} id={`bl-dau-${loai}-${id}`} chu={t('Bình luận')} so={n} />
        {goc.length > 0 && <ol className="bl-ds">
          {goc.map((g) => {
            const cs = con(g.id);
            if (g.noiDung == null && !cs.length) return null;
            const moTra = tra?.luong === g.id;
            return (
              <li className="bl-luong" key={g.id}>
                {dong(g, g.id)}
                {(cs.length > 0 || moTra) && <div className="bl-con">
                  {cs.map((c) => dong(c, g.id))}
                  {moTra && <div className="bl-tra">
                    <div className="bl-tra-dau"><span>{t('Trả lời')} <b>{tra.ten ?? ''}</b></span>
                      <button type="button" className={`${NUT_DONG} -my-1.5 max-sm:-my-2.5`} aria-label={t('Đóng ô trả lời (giữ nháp)')} onClick={() => setTra(null)}>✕</button></div>
                    {oSoan('tra', t('Trả lời {ten}', { ten: tra.ten ?? '' }))}
                  </div>}
                </div>}
              </li>
            );
          })}
        </ol>}
        {oSoan('moi', t('Viết bình luận'))}
      </section>
    </MucDauPanel.Provider>
  );
}
