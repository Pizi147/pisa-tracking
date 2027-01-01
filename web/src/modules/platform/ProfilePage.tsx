import { useRef, useState } from 'react';
import { useApi } from '../../lib/useApi.ts';
import { api, cauHoanTacTrung } from '../../lib/api.ts';
import { useSession } from '../../lib/session.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { Card, ChuDam, ErrorState, Field, Info, NutChon, Skeleton } from '../../ui/ui.tsx';
import { skillLabel, skillShort } from '../../lib/format.ts';
import { chucDanhHien, ENTRY_SKILLS, loiSdtTaiKhoan, nhanPhamVi } from '@shared/domain/index.ts';
import { batDay, tatDay, useDayTin } from '../../lib/dayTin.ts';
import { useChanRoiNhap } from '../../ui/chanRoiNhap.tsx';
import { AnhNguoi } from '../../ui/AnhNguoi.tsx';
import { useDoiAnh } from '../../ui/DoiAnh.tsx';
import { dich, t } from '@shared/i18n/index.ts';

type Profile = {
  id: number; code: string; fullName: string; email: string | null; phone: string | null;
  title: string | null;
  skills: string[]; extraEmails: string[]; allSkills: string[];
  canSetPassword: boolean;
  /** QUYEN-KY-NANG (B' 7): kỹ năng chỉ QL / Quản trị sửa — GV chỉ xem. */
  suaKyNang: boolean;
};

/**
 * HỒ SƠ CÁ NHÂN — mục 7.2: họ tên, kỹ năng phụ trách được, số điện thoại, email(s).
 *
 * Hai chỗ cố ý KHÔNG sửa được ở đây, và màn hình nói rõ lý do thay vì chỉ làm mờ ô nhập:
 *
 *   EMAIL ĐĂNG NHẬP — đổi nó là đổi danh tính tài khoản, cần người khác xác nhận.
 *   VAI TRÒ VÀ CHI NHÁNH — tự cấp cho mình thì bước duyệt thành vô nghĩa.
 *
 * "Kỹ năng phụ trách được" KHÁC "đang dạy kỹ năng nào ở lớp nào". Cái trước là năng lực, để
 * gợi ý khi phân công; cái sau là phân công thật, và mới là thứ quyết định quyền nhập điểm.
 * Nhầm hai thứ này là tưởng khai thêm một kỹ năng ở đây thì được nhập điểm kỹ năng đó.
 */
/**
 * Ô CHỌN KỸ NĂNG PHỤ TRÁCH ĐƯỢC (MH1, K1-51) — đúng 5 ô nhập L · R · W1 · W2 · S, tên đầy đủ ở tooltip. Tên môn lớp thường (G+V,
 * P, Tổng hợp) là tên của Ô LỚP, không phải năng lực của người. Dùng chung: Hồ sơ cá nhân · Quản trị › Tài khoản · Đăng ký.
 */
export function ChonKyNang({ value, onToggle, disabled }: {
  value: ReadonlySet<string> | readonly string[]; onToggle: (k: string) => void; disabled?: boolean;
}) {
  const co = (k: string) => ('has' in value ? value.has(k) : value.includes(k));
  return (
    /* AUDIT-UI CN3: dấu ✓ góc (`NutChon`, lệch -6 px) chồng lên chip kề bên khi cách 6 px → cách 12 px, chừa chỗ trên / phải cho dấu. */
    <div className="flex flex-wrap gap-3 pr-1.5 pt-1.5" role="group" aria-label={t('Kỹ năng phụ trách được')}>
      {ENTRY_SKILLS.map((k) => (
        <NutChon key={k} nho chon={co(k)} disabled={disabled} title={skillLabel(k)} onClick={() => onToggle(k)}
          className="min-w-[52px] justify-center">
          {skillShort(k)}
        </NutChon>
      ))}
    </div>
  );
}

const khoaKn = (ds: Iterable<string>) => [...ds].sort().join();
/** Cùng trang (đổi tham số) thì ô đang gõ vẫn còn. */
const conTrongHoSo = (tu: { pathname: string }, den: { pathname: string }) => tu.pathname === den.pathname;

export default function ProfilePage() {
  const toast = useToast();
  const { session, reload: reloadSession } = useSession();
  const { data, loading, error, reload } = useApi<Profile>('/me/profile');

  const [draft, setDraft] = useState<null | {
    fullName: string; phone: string; skills: Set<string>; extraEmails: string;
  }>(null);
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  /* Đợt 61 ý 84: hồ sơ lúc bắt đầu gõ. Quản trị vừa sửa ô nào thì máy chủ báo, không đè; Lưu lần nữa là thay. */
  const goc = useRef<Profile | null>(null);
  const doiAnh = useDoiAnh();
  /* PR-24 (K1-12): ô khác bản đã lưu → rời trang thì hỏi. */
  const g = (draft && goc.current) || data;
  const doi = !!draft && !!g && (draft.fullName !== g.fullName || draft.phone !== (g.phone ?? '')
    || draft.extraEmails !== g.extraEmails.join(', ') || khoaKn(draft.skills) !== khoaKn(g.skills));
  const goMk = !!(pw.current || pw.next || pw.confirm);   // Đợt 71c (K1-L13)
  useChanRoiNhap(doi || goMk, doi ? t('Thay đổi hồ sơ chưa lưu — rời đi sẽ mất.') : t('Mật khẩu mới chưa lưu, rời đi sẽ mất.'), conTrongHoSo);

  if (error) return <ErrorState trang message={error.message} hint={error.hint} status={error.status} onRetry={reload} />;
  if (loading || !data || !g) return <Skeleton rows={6} />;

  const d = draft ?? {
    fullName: data.fullName,
    phone: data.phone ?? '',
    skills: new Set(data.skills),
    extraEmails: data.extraEmails.join(', '),
  };
  const set = (patch: Partial<typeof d>) => { if (!draft) goc.current = data; setDraft({ ...d, ...patch }); };
  /* K1-22: chỉ bắt lỗi số VỪA SỬA — số cũ gõ kiểu khác không chặn lưu ô khác (máy chủ cùng luật). */
  const loiSdt = loiSdtTaiKhoan(d.phone, g.phone);
  /* Đợt 71c (K1-L12): báo tại ô như số điện thoại; email cùng luật máy chủ (`emailKhac`). */
  const loiTen = d.fullName.trim() ? null : t('Nhập họ và tên');
  const emailSai = d.extraEmails === g.extraEmails.join(', ') ? undefined : d.extraEmails.split(/[,;\s]+/).filter(Boolean).find((e) => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e));
  const loiEmail = emailSai ? t('"{x}" chưa đúng dạng email', { x: emailSai }) : null;
  const toggleSkill = (k: string) => {
    const next = new Set(d.skills);
    if (next.has(k)) next.delete(k); else next.add(k);
    set({ skills: next });
  };

  const save = async () => {
    setBusy(true);
    /* SUA-LOI-A3 (rà ngoài 25/11): mỗi lần gõ thay `draft` bằng object mới → lưu xong chỉ dọn khi ô vẫn là ĐÚNG bản đã gửi; gõ thêm trong lúc chờ thì giữ, Lưu tiếp được. */
    const daGui = draft;
    /* Đợt 37c: giá trị cũ của ĐÚNG các ô vừa đổi — Hoàn tác chỉ gửi lại chúng. */
    const cu: Partial<typeof d> = {
      ...(d.fullName !== g.fullName ? { fullName: g.fullName } : {}), ...(d.phone !== (g.phone ?? '') ? { phone: g.phone ?? '' } : {}),
      ...(data.suaKyNang && khoaKn(d.skills) !== khoaKn(g.skills) ? { skills: new Set(g.skills) } : {}),
      ...(d.extraEmails !== g.extraEmails.join(', ') ? { extraEmails: g.extraEmails.join(', ') } : {}),
    };
    /* Ý 84: chỉ gửi ô đã đổi, kèm giá trị lúc mở. */
    const doiO = <T extends object>(o: T) => Object.fromEntries(Object.entries(o).filter(([k]) => k in cu)) as Partial<T>;
    const moi = { fullName: d.fullName, phone: d.phone || null, skills: [...d.skills], extraEmails: d.extraEmails.split(/[,;\s]+/).map((x) => x.trim()).filter(Boolean) };
    const truoc = { fullName: g.fullName, phone: g.phone, skills: g.skills, extraEmails: g.extraEmails };
    try {
      await api.patch('/me/profile', { ...doiO(moi), cu: truoc });
      goc.current = { ...g, ...moi };
      if (!doi) toast.push('ok', t('Đã lưu hồ sơ'));
      else toast.hoanTac(t('Đã lưu hồ sơ'), () => {
        api.patch('/me/profile', { ...doiO(truoc), cu: moi }).then(() => {
          if (goc.current) goc.current = { ...goc.current, ...doiO(truoc) };
          /* Ô còn đúng chữ vừa lưu thì về chữ cũ; ô đã gõ tiếp thì giữ. */
          setDraft((x) => x && { ...x, ...Object.fromEntries(Object.entries(cu).filter(([k]) => x[k as keyof typeof d] === d[k as keyof typeof d])) });
          reload(); reloadSession(); toast.push('ok', t('Đã hoàn tác'));
        }, (e: any) => toast.push('error', cauHoanTacTrung(e)));
      }, { key: 'ho-so' });
      setDraft((x) => (x === daGui ? null : x)); reload(); reloadSession();
    } catch (e: any) {
      if (e?.status === 409 && e.details?.truong) goc.current = { ...g, [e.details.truong]: e.details.hien ?? '' };
      toast.push('error', e.message);
    } finally { setBusy(false); }
  };

  /* OV-11b (QT-10h): nút Đổi mật khẩu chỉ bật khi đủ độ dài và hai ô khớp; lệch thì báo dưới ô. */
  const lechMk = !!pw.confirm && pw.next !== pw.confirm;
  const duMk = !!pw.current && pw.next.length >= 6 && pw.next === pw.confirm;
  /* QT-10d: kỹ năng phụ trách được chỉ có nghĩa với người dạy. */
  const nguoiDay = (session?.grants ?? []).some((g) => g.role === 'teacher');
  const cn = [...new Set((session?.grants ?? []).map((g) => g.branchName ?? t('Toàn hệ thống')))];
  const changePassword = async () => {
    setBusy(true);
    try {
      await api.patch('/me/profile', { currentPassword: pw.current, newPassword: pw.next });
      toast.push('ok', t('Đã đổi mật khẩu'));
      setPw({ current: '', next: '', confirm: '' });
    } catch (e: any) { toast.push('error', e.message); } finally { setBusy(false); }
  };

  return (
    <div className="page space-y-4">
      <h1 className="text-xl font-bold text-slate-100 m-0">{t('Hồ sơ cá nhân')}</h1>

      {/* N369 (mockup v59 `anh`): thẻ người ở đầu trang. */}
      <div className="card flex flex-wrap items-center gap-4 p-4">
        <AnhNguoi id={data.id} ten={data.fullName} co={72} />
        <div className="min-w-0">
          <div className="text-[16px] font-semibold leading-6 text-slate-100">{data.fullName}</div>
          <div className="text-[13px] text-dim">{[chucDanhHien(data.title, session?.grants), cn.length > 1 ? t('{n} CN', { n: cn.length }) : cn[0], data.code].filter(Boolean).join(' · ')}</div>
        </div>
        <div className="ml-auto flex gap-2">
          <button type="button" className="btn min-h-[44px] sm:min-h-0" onClick={doiAnh.chon}>{t('Đổi ảnh')}</button>
          {doiAnh.coAnh && <button type="button" className="btn min-h-[44px] sm:min-h-0" onClick={doiAnh.bo}>{t('Bỏ ảnh')}</button>}
        </div>
        {doiAnh.hop}
      </div>

      {/* Chủ SP 25/11 (PTA): không để trống nửa phải — ≥ 1024 px: Thông tin liên hệ | (Vai trò · Đổi mật khẩu) cùng một hàng. */}
      <div className="grid items-start gap-4 lg:grid-cols-2">
      <Card title={t('Thông tin liên hệ')}>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('Họ và tên')} required loi={loiTen}>
              <input className="field w-full" value={d.fullName} onChange={(e) => set({ fullName: e.target.value })} />
            </Field>
            <Field label={t('Số điện thoại')} loi={loiSdt && dich(loiSdt)}>
              <input className="field w-full" value={d.phone} onChange={(e) => set({ phone: e.target.value })} />
            </Field>
          </div>

          <Field label={t('Email đăng nhập')}
            hint={t('Chỉ Quản trị hệ thống đổi được.')}>
            <input className="field w-full" value={data.email ?? ''} disabled />
          </Field>

          <Field label={t('Email khác')} loi={loiEmail}>
            <input className="field w-full" value={d.extraEmails}
              placeholder="vidu@gmail.com, congviec@pisa.edu.vn"
              onChange={(e) => set({ extraEmails: e.target.value })} />
          </Field>

          {nguoiDay && (
            <Field label={t('Kỹ năng bạn phụ trách được')} hint={data.suaKyNang ? undefined : t('Head hoặc Quản trị hệ thống sửa.')}>
              <ChonKyNang value={d.skills} onToggle={toggleSkill} disabled={!data.suaKyNang} />
            </Field>
          )}
          {/* K1-54: Lưu ở CHÂN thẻ — sau khi đã đọc hết các ô, không lẫn với tiêu đề. */}
          <div className="flex justify-end border-t pt-3" style={{ borderColor: 'var(--line)' }}>
            <button className="btn btn-primary min-h-[44px] sm:min-h-0" disabled={busy || !draft || !!loiSdt || !!loiTen || !!loiEmail} onClick={save}>{t('Lưu')}</button>
          </div>
        </div>
      </Card>

      <div className="grid min-w-0 gap-4">
      <Card title={t('Vai trò và phạm vi')}>
        <div className="flex flex-wrap gap-1.5 [&>span]:whitespace-normal">
          {(session?.grants ?? []).map((g, i) => <Info key={i}>{nhanPhamVi(g)}</Info>)}
        </div>
      </Card>

      <Card title={t('Đổi mật khẩu')}
        action={
          <button className="btn btn-sm" disabled={busy || !duMk} onClick={changePassword}>
            {t('Lưu')}
          </button>
        }>
        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1 min-[1400px]:grid-cols-3">
          <Field label={t('Mật khẩu hiện tại')} required>
            <input className="field w-full" type="password" autoComplete="current-password"
              value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
          </Field>
          <Field label={t('Mật khẩu mới')} required
            loi={pw.next && pw.next.length < 6 ? t('Cần ít nhất {toiThieu} ký tự (đang có {n})', { toiThieu: 6, n: pw.next.length }) : null}>
            <input className="field w-full" type="password" autoComplete="new-password"
              value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
          </Field>
          <Field label={t('Nhập lại mật khẩu mới')} required loi={lechMk ? t('Hai ô chưa khớp') : null}>
            <input className="field w-full" type="password" autoComplete="new-password"
              value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
          </Field>
        </div>
      </Card>
      <TheDay />
      </div>
      </div>
    </div>
  );
}

/** S5 PR 2 (mockup ②): bật / tắt thông báo đẩy cho TRÌNH DUYỆT này. Ẩn khi máy chủ chưa có khoá hoặc trình duyệt không hỗ trợ (trừ iPhone: hướng dẫn). */
function TheDay() {
  const { session } = useSession();
  const uid = session?.authenticated ? session.user?.id : undefined;
  const tt = useDayTin(uid);
  const toast = useToast();
  if (!uid || tt === 'an') return null;
  const bat = tt === 'dang' || tt === 'bat';
  return (
    <Card title={t('Thông báo trên máy này')}>
      <div className="day-dong">
        <div className="day-chu">
          <b>{t('Thông báo đẩy')}</b>
          <p>{t('Nhận chuông mới cả khi không mở PISA.')}</p>
          {tt === 'dang' && <span className="day-tt day-cho">⋯ {t('Đang bật…')}</span>}
          {tt === 'bat' && <span className="day-tt day-ok">✓ {t('Đang bật trên trình duyệt này. Máy khác bật riêng.')}</span>}
          {tt === 'loi' && <span className="day-tt day-loi" role="alert">✗ {t('Chưa bật được. Thử lại.')}</span>}
          {tt === 'chan' && <>
            <span className="day-tt day-loi">✗ {t('Trình duyệt đang chặn thông báo của PISA.')}</span>
            <p className="day-huong-dan"><ChuDam chu={t('Mở lại: bấm <b>biểu tượng ổ khoá</b> cạnh địa chỉ trang → <b>Thông báo</b> → <b>Cho phép</b>, rồi tải lại trang.')} /></p>
          </>}
          {tt === 'ios' && <p className="day-huong-dan"><ChuDam chu={t('Trên iPhone / iPad: bấm <b>Chia sẻ</b> → <b>Thêm vào Màn hình chính</b>, mở PISA từ biểu tượng đó rồi bật ở đây.')} /></p>}
        </div>
        <button type="button" className="day-cong-tac" role="switch" aria-checked={bat} aria-label={t('Thông báo đẩy trên máy này')}
          disabled={tt === 'dang' || tt === 'chan' || tt === 'ios'} onClick={() => { void (tt === 'bat' ? tatDay().then((ok) => { if (!ok) toast.push('error', t('Chưa tắt được trên máy này — thử lại.')); }) : batDay(uid)); }} />
      </div>
    </Card>
  );
}
