import { useId, useState } from 'react';
import { useApi } from '../../lib/useApi.ts';
import { LA_BAN_CHINH } from '../../lib/banChinh.ts';
import { api } from '../../lib/api.ts';
import { useSession } from '../../lib/session.tsx';
import { Alert, ChuDam, Field, Info, NutChon, SectionNote } from '../../ui/ui.tsx';
import { ChonKyNang } from './ProfilePage.tsx';
import { NutNgonNgu } from '../../ui/NutNgonNgu.tsx';
import { Modal } from '../../ui/Drawer.tsx';
import { BuocMa, DongO, OMatKhau, cauLoiDeDoc, maLoi, xinMa } from './MaXacNhan.tsx';

import { ROLES, ROLE_LABEL, VAI_CN_TUY_CHON, VAI_DANG_KY, docSoDienThoai, type Role } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';

type Account = {
  id: number; code: string; fullName: string; title: string | null;
  grants: { role: string; roleName: string; scope: string }[];
  assignmentCount: number;
};
type AuthInfo = {
  emailSuffix: string;
  /** Bản chính không gửi khoá này (không lộ mật khẩu mặc định). */
  demoAdmin?: { email: string; password: string };
  skills: string[];
};

/** Hướng dẫn tại chỗ khi bản demo chưa có dữ liệu — viết cho người không rành kỹ thuật. */
function SetupHelp({ serverDown, onRetry }: { serverDown: boolean; onRetry: () => void }) {
  return (
    <div className="card p-5 border-amber-300/40">
      <h2 className="text-base font-semibold text-amber-200">
        {serverDown ? t('Chưa kết nối được máy chủ dữ liệu') : t('Chưa có dữ liệu mẫu trong máy')}
      </h2>
      <p className="text-sm text-slate-300 mt-2 leading-relaxed">
        {serverDown
          ? t('Giao diện đã chạy nhưng phần máy chủ dữ liệu thì chưa. Thường là do cửa sổ dòng lệnh đã bị đóng hoặc bị dừng.')
          : t('Ứng dụng đã chạy đúng, chỉ là chưa có tài khoản và dữ liệu mẫu nào để hiển thị. Bạn cần tạo dữ liệu mẫu một lần.')}
      </p>

      <ol className="mt-4 space-y-3 text-sm text-slate-300">
        <li>
          <span className="text-slate-100 font-medium">{t('1. Mở cửa sổ dòng lệnh đang chạy ứng dụng')}</span>
          <div className="text-slate-400 text-xs mt-0.5">
            {t('Đó là cửa sổ màu xanh đen bạn đã gõ lệnh lúc nãy. Nếu đã đóng, mở lại theo hướng dẫn ở tệp README.')}
          </div>
        </li>
        <li>
          <span className="text-slate-100 font-medium">{t('2. Dừng ứng dụng')}</span>
          <div className="text-slate-400 text-xs mt-0.5">
            {t('Bấm')} <kbd className="surface-2 px-1.5 py-0.5 rounded border">Ctrl</kbd> +{' '}
            <kbd className="surface-2 px-1.5 py-0.5 rounded border">C</kbd> {t('trong cửa sổ đó.')}
          </div>
        </li>
        <li>
          <span className="text-slate-100 font-medium">{t('3. Gõ lệnh tạo dữ liệu mẫu, rồi bấm Enter')}</span>
          <pre className="surface-2 mt-1.5 px-3 py-2 rounded text-sky-200 text-xs">npm run seed</pre>
          <div className="text-slate-400 text-xs mt-1">
            {t('Đợi tới khi thấy dòng')} <span className="text-sky-200">Hoàn tất</span> {t('kèm bảng liệt kê số lượng (khoảng 62 học viên, 9 lớp). Nếu hiện chữ đỏ, chụp màn hình lại.')}
          </div>
        </li>
        <li>
          <span className="text-slate-100 font-medium">{t('4. Chạy lại ứng dụng')}</span>
          <pre className="surface-2 mt-1.5 px-3 py-2 rounded text-sky-200 text-xs">npm run dev</pre>
        </li>
        <li>
          <span className="text-slate-100 font-medium">{t('5. Quay lại trang này và bấm nút bên dưới')}</span>
        </li>
      </ol>

      <button className="btn btn-primary mt-4" onClick={onRetry}>{t('Tải lại danh sách tài khoản')}</button>

      <p className="text-xs text-slate-500 mt-3 leading-relaxed">
        {t('Lưu ý: phải gõ lệnh trong thư mục có tệp')} <code className="text-slate-400">package.json</code>.{' '}
        {t('Nếu báo lỗi')} <code className="text-slate-400">ENOENT ... package.json</code> {t('nghĩa là bạn đang đứng sai thư mục.')}
      </p>
    </div>
  );
}

type SucKhoe = { ok: boolean; seeded: boolean };

/**
 * BẢN CHÍNH KHÔNG VÀO ĐƯỢC (AN-7). Bản chính tắt `/demo/accounts`, nên không suy "máy chủ chưa chạy" từ đó được như máy dev —
 * hỏi `/api/health`. Không có hướng dẫn gõ lệnh: người đọc là giáo viên, không phải người chạy máy.
 */
function BanChinhChuaVaoDuoc({ chuaKhoiTao, onRetry }: { chuaKhoiTao: boolean; onRetry: () => void }) {
  return (
    <div className="card p-5 border-amber-300/40">
      <h2 className="text-base font-semibold text-amber-200">
        {chuaKhoiTao ? t('Hệ thống chưa được khởi tạo') : t('Chưa kết nối được hệ thống dữ liệu')}
      </h2>
      <p className="text-sm text-slate-300 mt-2 leading-relaxed">
        {chuaKhoiTao
          ? t('Chưa có tài khoản nào để đăng nhập. Báo Quản trị hệ thống.')
          : t('Hệ thống chưa phản hồi — thử lại sau ít phút, vẫn lỗi thì báo Quản trị hệ thống.')}
      </p>
      <button className="btn btn-primary mt-4" onClick={onRetry}>{t('Thử lại')}</button>
    </div>
  );
}

/**
 * MÀN VÀO HỆ THỐNG — ba đường, và chúng khác nhau thật chứ không phải ba cái tên.
 *
 *   ĐĂNG NHẬP     email + mật khẩu, đường thật của mọi người dùng (mục 7.1).
 *   ĐĂNG KÝ       khai vai và chi nhánh, nhận mã 6 số qua thư, đúng mã là vào luôn (Đợt 15, N361).
 *   TÀI KHOẢN DEMO  bấm một cái là vào — GIỮ LẠI vì owner mở cùng một màn hình bằng bốn con
 *                 mắt khác nhau liên tục, và bắt gõ mật khẩu mỗi lần đổi vai là bắt làm một
 *                 việc vô nghĩa hai mươi lần một buổi.
 *
 * Cả ba đường cùng tạo một phiên như nhau, nên không có hai cơ chế đăng nhập song song.
 */
export default function WelcomePage() {
  const accounts = useApi<Account[]>(LA_BAN_CHINH ? null : '/demo/accounts');
  const info = useApi<AuthInfo>('/auth/info');
  /* AN-7: bản chính hỏi /api/health (máy dev vẫn suy từ /demo/accounts như cũ). */
  const suKhoe = useApi<SucKhoe>(LA_BAN_CHINH ? '/health' : null);
  /* Trả 200 mà không phải JSON sức khoẻ (trang index.html dự phòng) → thiếu ok → coi là chưa kết nối; đang tải thì vẫn hiện form. */
  const banChinhHong = LA_BAN_CHINH && (!!suKhoe.error || (!!suKhoe.data && (suKhoe.data.ok !== true || suKhoe.data.seeded === false)));
  const [mode, setMode] = useState<'login' | 'quen' | 'register' | 'demo'>('login');
  const [email, setEmail] = useState('');   // một ô email cho đăng nhập, quên mật khẩu, đăng ký: chuyển qua lại không gõ lại

  const serverDown = accounts.error?.status === 500 || accounts.error?.status === 502;
  /* K11-06: 404 = máy chủ tắt đường demo (bản chép dữ liệu thật, không cờ VAO_NHANH) — vẫn đăng nhập bằng mật khẩu, chỉ ẩn Vào nhanh. */
  const demoTat = LA_BAN_CHINH || accounts.error?.status === 404;
  const noData = !accounts.loading && ((accounts.error && !demoTat) || (accounts.data && accounts.data.length === 0));

  return (
    <div className="min-h-full flex items-start justify-center p-6">
      <div className={`w-full ${mode === 'demo' ? 'max-w-3xl' : 'max-w-xl'}`}>
        <div className="flex items-center gap-3 mb-1">
          <div className="w-9 h-9 rounded-lg bg-sky-300/12 border border-sky-300/40 grid place-items-center text-sky-200 font-bold">P</div>
          <div>
            <h1 className="text-xl font-semibold text-slate-100">PISA Tracking</h1>
            <div className="text-xs text-slate-500">{LA_BAN_CHINH ? t('Hệ thống quản lý học vụ và vận hành') : t('Hệ thống quản lý học vụ và vận hành — bản demo chạy local')}</div>
          </div>
          {!LA_BAN_CHINH && <div className="ml-auto"><Alert tone="warn">{t('Dữ liệu demo')}</Alert></div>}
        </div>
        {/* PR-EN (chủ SP 07/10): hai nút to ngay trên khung đăng nhập — người không đọc được tiếng Việt vẫn thấy "English". */}
        <div className="mt-4"><NutNgonNgu kieu="to" daDangNhap={false} /></div>

        {banChinhHong ? (
          <div className="mt-4">
            <BanChinhChuaVaoDuoc chuaKhoiTao={!suKhoe.error && suKhoe.data?.ok === true && suKhoe.data?.seeded === false} onRetry={suKhoe.reload} />
          </div>
        ) : noData ? (
          <div className="mt-4"><SetupHelp serverDown={!!serverDown} onRetry={accounts.reload} /></div>
        ) : (
          <>
            <div className="flex flex-wrap gap-1 mt-4 mb-4 border-b pb-2" style={{ borderColor: 'var(--line)' }}>
              <Tab active={mode === 'login' || mode === 'quen'} onClick={() => setMode('login')}>{t('Đăng nhập')}</Tab>
              <Tab active={mode === 'register'} onClick={() => setMode('register')}>{t('Đăng ký')}</Tab>
              {!demoTat && <Tab active={mode === 'demo'} onClick={() => setMode('demo')}>{t('Vào nhanh bằng tài khoản demo')}</Tab>}
            </div>

            {mode === 'login' && <LoginForm info={info.data ?? null} email={email} setEmail={setEmail} onQuen={() => setMode('quen')} />}
            {mode === 'quen' && <QuenMatKhau info={info.data ?? null} email={email} setEmail={setEmail} onVe={() => setMode('login')} onDangKy={() => setMode('register')} />}
            {mode === 'register' && <RegisterForm info={info.data ?? null} email={email} setEmail={setEmail} onDangNhap={() => setMode('login')} onQuen={() => setMode('quen')} />}
            {!demoTat && mode === 'demo' && <DemoAccounts accounts={accounts.data ?? []} loading={accounts.loading} />}
          </>
        )}
      </div>
    </div>
  );
}

function Tab({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick}
      className={`px-3 py-1.5 rounded-lg text-sm border transition-colors ${
        active
          ? 'bg-[color:var(--accent-soft)] text-[color:var(--accent-strong)] border-[color:var(--accent-line)]'
          : 'text-slate-300 border-transparent bam'
      }`}>
      {children}
    </button>
  );
}

/**
 * LUU-HET-PHIEN (GV báo 03/12): phiên hết giữa chừng (deploy sang DB mới, 30 ngày không dùng) — hộp đăng nhập lại ĐÈ lên trang đang làm, trang + chữ đang gõ
 * giữ nguyên; vào lại xong bấm lưu lại là lưu. ✕ = đóng hộp (lần lưu sau gặp 401 thì hộp mở lại).
 */
export function HopDangNhapLai({ onClose }: { onClose: () => void }) {
  const info = useApi<AuthInfo>('/auth/info');
  const [email, setEmail] = useState(useSession().session?.user?.email ?? '');   // N376: người đang làm dở
  const [quen, setQuen] = useState(false);
  return (
    <Modal open onClose={onClose} title={t('Phiên đăng nhập đã hết')} width="max-w-md" z="z-[95]">
      <p className="m-0 mb-4 text-sm text-slate-300">{t('Đăng nhập lại để làm tiếp. Chữ đang gõ vẫn giữ.')}</p>
      {quen ? <QuenMatKhau info={info.data ?? null} email={email} setEmail={setEmail} onVe={() => setQuen(false)} trongHop />
        : <LoginForm info={info.data ?? null} email={email} setEmail={setEmail} onQuen={() => setQuen(true)} trongHop />}
    </Modal>
  );
}

type OEmail = { email: string; setEmail: (v: string) => void };

function LoginForm({ info, email, setEmail, onQuen, trongHop }: OEmail & { info: AuthInfo | null; onQuen: () => void; /** Trong hộp đăng nhập lại: không khung thẻ thứ hai. */ trongHop?: boolean }) {
  const { reload } = useSession();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr(null);
    try {
      await api.post('/auth/login', { email, password });
      await reload();
    } catch (x: unknown) { setErr(cauLoiDeDoc(x)); } finally { setBusy(false); }
  };

  return (
    <form className={trongHop ? 'space-y-4' : 'card p-5 space-y-4'} onSubmit={submit}>
      <DongO nhan={t('Email của trung tâm')}>
        {(id) => <input id={id} className="field w-full" type="email" autoComplete="username" value={email}
          onChange={(e) => setEmail(e.target.value)} placeholder={info ? `ten${info.emailSuffix}` : 'email'} />}
      </DongO>
      <OMatKhau nhan={t('Mật khẩu')} value={password} onChange={setPassword}
        phai={<button type="button" className="link-nho" onClick={onQuen}>{t('Quên mật khẩu?')}</button>} />

      {err && <p className="text-sm text-rose-200 m-0">{err}</p>}

      <button className="btn btn-primary w-full justify-center" disabled={busy || !email || !password}>
        {busy ? t('Đang vào…') : t('Đăng nhập')}
      </button>

      {/*
        MẬT KHẨU DEMO HIỆN RÕ. Đây là bản demo nội bộ chạy trên máy của chính owner; giấu nó
        đi chỉ tạo ra một câu hỏi phải nhắn tin mới trả lời được.
      */}
      {info?.demoAdmin && (
        <SectionNote>
          <ChuDam chu={t('Tài khoản <b>Quản trị hệ thống</b> mặc định:')} /> <code className="text-sky-200">{info.demoAdmin.email}</code>{' '}
          · {t('mật khẩu')} <code className="text-sky-200">{info.demoAdmin.password}</code>. {t('Mọi tài khoản mẫu khác dùng chung mật khẩu đó, email theo mẫu')}{' '}
          <code className="text-slate-300">ten.ho{info.emailSuffix}</code>.{' '}
          {t('Bản demo không gửi email thật: mã in ở cửa sổ dòng lệnh.')}
        </SectionNote>
      )}
    </form>
  );
}

/**
 * Quên mật khẩu (N361, khung v59 `qmk`): email → nhập mã → mật khẩu mới → vào luôn. Mã hết hạn lúc đang gõ mật khẩu mới thì về bước mã,
 * mật khẩu đã gõ vẫn giữ. Trong hộp đăng nhập lại: không mời Đăng ký (đang có trang dở của tài khoản cũ).
 */
function QuenMatKhau({ info, email, setEmail, onVe, onDangKy, trongHop }: OEmail & { info: AuthInfo | null; onVe: () => void; onDangKy?: () => void; trongHop?: boolean }) {
  const { reload } = useSession();
  const [buoc, setBuoc] = useState<'email' | 'ma' | 'mk'>('email');
  const [cho, setCho] = useState(0);
  const [hetHan, setHetHan] = useState(false);
  const [ma, setMa] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [chuaCo, setChuaCo] = useState(false);

  const guiMa = () => xinMa(() => api.post<{ choGiay: number }>('/auth/quen-mat-khau/ma', { email }));
  const chay = async (e: React.FormEvent, viec: () => Promise<void>) => {
    e.preventDefault();
    setBusy(true); setErr(null); setChuaCo(false);
    try { await viec(); } catch (x: unknown) {
      if (maLoi(x) === 'CHUA_CO_TK') setChuaCo(true);
      else if (maLoi(x) === 'MA_HET_HAN') { setHetHan(true); setCho(0); setBuoc('ma'); }
      else setErr(cauLoiDeDoc(x));
    } finally { setBusy(false); }
  };

  const khung = trongHop ? 'space-y-4' : 'card p-5 space-y-4';
  const ve = <div><button type="button" className="link-nho" onClick={onVe}>{t('Về đăng nhập')}</button></div>;
  const loi = err && <p role="alert" className="text-sm text-rose-200 m-0">{err}</p>;

  if (buoc === 'ma') {
    return (
      <div className={khung}>
        <BuocMa email={email} choGiay={cho} hetHan={hetHan} onDoi={() => setBuoc('email')} onGuiLai={guiMa} chan={ve}
          onDu={async (m) => { await api.post('/auth/quen-mat-khau/kiem', { email, ma: m }); setMa(m); setBuoc('mk'); }} />
      </div>
    );
  }
  if (buoc === 'mk') {
    return (
      <form className={khung} onSubmit={(e) => chay(e, async () => { await api.post('/auth/quen-mat-khau', { email, ma, password }); await reload(); })}>
        <h2 className="m-0 text-base font-semibold text-[color:var(--text)]">{t('Mật khẩu mới')}</h2>
        {/* Ô ẩn cho trình quản lý mật khẩu biết mật khẩu mới thuộc email nào. */}
        <input type="email" autoComplete="username" value={email} readOnly hidden />
        <OMatKhau nhan={t('Mật khẩu mới')} moi tuFocus value={password} onChange={setPassword} />
        {loi}
        <button className="btn btn-primary w-full justify-center" disabled={busy || password.length < 6}>{busy ? t('Đang vào…') : t('Lưu và đăng nhập')}</button>
        {ve}
      </form>
    );
  }
  return (
    <form className={khung} onSubmit={(e) => chay(e, async () => { setCho(await guiMa()); setHetHan(false); setBuoc('ma'); })}>
      <h2 className="m-0 text-base font-semibold text-[color:var(--text)]">{t('Quên mật khẩu')}</h2>
      <DongO nhan={t('Email của trung tâm')}
        loi={chuaCo && <>{t('Chưa có tài khoản dùng email này.')}{onDangKy && <> <button type="button" className="link-nho" onClick={onDangKy}>{t('Đăng ký')}</button></>}</>}>
        {(id, sai) => <input id={id} {...sai} className={`field w-full ${chuaCo ? '!border-late' : ''}`} type="email" autoComplete="username" value={email} autoFocus
          onChange={(e) => { setEmail(e.target.value); setChuaCo(false); }} placeholder={info ? `ten${info.emailSuffix}` : 'email'} />}
      </DongO>
      {loi}
      <button className="btn btn-primary w-full justify-center" disabled={busy || !email}>{busy ? t('Đang gửi…') : t('Nhận mã')}</button>
      {ve}
    </form>
  );
}

/** Đăng ký hai bước (N361, khung v59 `dk`): điền form → nhập mã → vào luôn. "Đổi" về form với mọi thứ đã gõ; form chỉ ở bộ nhớ trang (có mật khẩu). */
function RegisterForm({ info, email, setEmail, onDangNhap, onQuen }: OEmail & { info: AuthInfo | null; onDangNhap: () => void; onQuen: () => void }) {
  const { reload } = useSession();
  const branches = useApi<{ code: string; name: string }[]>('/auth/branches');
  const [form, setForm] = useState({ fullName: '', password: '', phone: '' });
  const [role, setRole] = useState<Role>('teacher');
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [skills, setSkills] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [daCo, setDaCo] = useState(false);
  /** Báo lỗi SĐT khi rời ô (hoặc bấm Nhận mã), không báo lúc đang gõ dở. */
  const [xetSdt, setXetSdt] = useState(false);
  const loiSdt = docSoDienThoai(form.phone).loi;
  /** Số giây chờ gửi lại khi đang ở bước nhập mã; null = đang ở form. */
  const [cho, setCho] = useState<number | null>(null);

  const toggle = (set: Set<string>, k: string, fn: (s: Set<string>) => void) => {
    const next = new Set(set);
    if (next.has(k)) next.delete(k); else next.add(k);
    fn(next);
  };

  /** Ô bắt buộc còn trống, gọi đúng nhãn trên form (N376). Chưa gõ gì thì không nhắc. */
  const thieu = [
    !form.fullName && t('Họ và tên'), !email && t('Email của trung tâm'), !form.password && t('Mật khẩu'),
    !picked.size && !VAI_CN_TUY_CHON.includes(role) && t('Chi nhánh'),
  ].filter(Boolean);
  const nhacThieu = thieu.length > 0 && !!(form.fullName || form.phone || email || form.password || picked.size);
  const idThieu = useId();

  const than = () => ({ ...form, email, role, branches: [...picked], skills: role === 'teacher' ? [...skills] : [] });
  const guiMa = () => xinMa(() => api.post<{ choGiay: number }>('/auth/register/ma', than()));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loiSdt) { setXetSdt(true); return; }
    setBusy(true); setErr(null); setDaCo(false);
    try { setCho(await guiMa()); } catch (x: unknown) {
      if (maLoi(x) === 'EMAIL_DA_CO') setDaCo(true); else setErr(cauLoiDeDoc(x));
    } finally { setBusy(false); }
  };

  if (cho !== null) {
    return (
      <div className="card p-5 space-y-4">
        <BuocMa email={email} choGiay={cho} onDoi={() => setCho(null)} onGuiLai={guiMa}
          onDu={async (ma) => { await api.post('/auth/register', { ...than(), ma }); await reload(); }} />
      </div>
    );
  }

  return (
    <form className="card p-5 space-y-4" onSubmit={submit}>
      <div className="grid gap-4 sm:grid-cols-2">
        <DongO nhan={t('Họ và tên')}>
          {(id) => <input id={id} className="field w-full" autoComplete="name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />}
        </DongO>
        <DongO nhan={t('Số điện thoại')} loi={xetSdt && loiSdt && dich(`${loiSdt[0].toUpperCase()}${loiSdt.slice(1)}`)}>
          {(id, sai) => <input id={id} {...sai} className={`field w-full ${xetSdt && loiSdt ? '!border-late' : ''}`} type="tel" autoComplete="tel" value={form.phone}
            onChange={(e) => { setForm({ ...form, phone: e.target.value }); setXetSdt(false); }} onBlur={() => setXetSdt(true)} />}
        </DongO>
        <DongO nhan={t('Email của trung tâm')} goi={info ? t('Đuôi {duoi}', { duoi: info.emailSuffix }) : undefined}
          loi={daCo && <>{t('Email này đã có tài khoản.')} <button type="button" className="link-nho" onClick={onDangNhap}>{t('Đăng nhập')}</button> {t('hoặc')} <button type="button" className="link-nho" onClick={onQuen}>{t('Quên mật khẩu')}</button></>}>
          {(id, sai) => <input id={id} {...sai} className={`field w-full ${daCo ? '!border-late' : ''}`} type="email" autoComplete="username" value={email}
            onChange={(e) => { setEmail(e.target.value); setDaCo(false); }} placeholder={info ? `ten${info.emailSuffix}` : 'email'} />}
        </DongO>
        <OMatKhau nhan={t('Mật khẩu')} moi value={form.password} onChange={(password) => setForm({ ...form, password })} />
      </div>

      {/* Danh sách trắng `VAI_DANG_KY` (máy chủ kiểm lại): không có Quản trị, GĐCN, Lead, Head tutor. */}
      <Field as="div" label={t('Vai trò')}>
        <div className="flex flex-wrap gap-2">
          {VAI_DANG_KY.map((r) => (
            <NutChon key={r} nho chon={role === r} onClick={() => setRole(r)}>{ROLE_LABEL[r]}</NutChon>
          ))}
        </div>
      </Field>

      <Field as="div" label={t('Chi nhánh')}>
        <div className="flex flex-wrap gap-2">
          {(branches.data ?? []).map((b) => (
            <NutChon key={b.code} nho chon={picked.has(b.code)} onClick={() => toggle(picked, b.code, setPicked)}>
              {b.name}
            </NutChon>
          ))}
        </div>
      </Field>

      {role === 'teacher' && (
        <Field as="div" label={t('Kỹ năng phụ trách được')}>
          <ChonKyNang value={skills} onToggle={(s) => toggle(skills, s, setSkills)} />
        </Field>
      )}

      {err && <p role="alert" className="text-sm text-rose-200 m-0">{err}</p>}

      <div>
        <button className="btn btn-primary w-full justify-center" disabled={busy || thieu.length > 0} aria-describedby={nhacThieu ? idThieu : undefined}>
          {busy ? t('Đang gửi…') : t('Nhận mã')}
        </button>
        {nhacThieu && <p id={idThieu} className="m-0 mt-2 text-[13px] leading-5 text-dim">{t('Còn thiếu: {ds}', { ds: thieu.join(', ') })}</p>}
      </div>
    </form>
  );
}

/** Tài khoản xem được kịch bản mới — PR-MT (Task 10): MT lịch sử, lớp RF, dời do vắng lần 2 · PR-YT4 (K1-55): Ý thức v4 · PR-XLMT: xếp lịch MT nhiều lớp. */
const XEM_DUOC: Record<string, string[]> = {
  'Nguyễn Khánh Vy': [t('Xem được: MT cũ, lớp RF, dời lần 2'), t('Chờ duyệt Ý thức + Báo Head'), t('Xếp lịch MT nhiều lớp, Chưa đủ MT'), t('Progress Test lớp thường: thẻ kế hoạch bổ trợ chờ duyệt (MB FOU 15)')],
  'Trần Ngọc Hà': [t('Xem được: MT cũ, lớp RF, dời lần 2'), t('Ý thức: HV quá hạn, HV bắt buộc, xác nhận cấp bậc vi phạm, WL2'), t('Progress Test lớp thường: nộp kế hoạch bổ trợ, Trao đổi với PH về kết quả Test (MB FOU 15)')],
};

function DemoAccounts({ accounts, loading }: { accounts: Account[]; loading: boolean }) {
  const { switchAccount } = useSession();
  const [busy, setBusy] = useState<number | null>(null);

  return (
    <div>
      <p className="text-sm text-slate-400 mb-4 leading-relaxed">
        {t('Bấm một tài khoản để vào. Dữ liệu giả.')}
      </p>
      {loading && <div className="text-slate-400">{t('Đang tải danh sách tài khoản…')}</div>}

      {ROLES.map((role) => {
        const group = accounts.filter((a) => a.grants.some((g) => g.role === role));
        if (!group.length) return null;
        return (
          <section key={role} className="mb-4">
            <h2 className="text-xs  text-slate-500 font-semibold mb-2">
              {ROLE_LABEL[role as Role]} <span className="text-slate-500">({group.length})</span>
            </h2>
            <div className="grid sm:grid-cols-2 gap-2">
              {group.map((a) => (
                <button
                  key={a.id}
                  disabled={busy !== null}
                  className="text-left card p-3 hover:border-sky-300/40 disabled:opacity-50"
                  onClick={async () => { setBusy(a.id); await switchAccount(a.id); }}
                >
                  <div className="font-medium text-slate-100">{a.fullName}</div>
                  <div className="text-xs text-slate-400 mb-2">{a.title && dich(a.title)}</div>
                  <div className="flex flex-wrap gap-1">
                    {a.grants.map((r, i) => <Info key={i}>{dich(r.roleName)} · {dich(r.scope)}</Info>)}
                    {a.assignmentCount > 0 && <Info>{t('{n} phân công', { n: a.assignmentCount })}</Info>}
                  </div>
                  {XEM_DUOC[a.fullName] && (
                    <div className="mt-2 space-y-0.5 text-xs text-slate-500">{XEM_DUOC[a.fullName].map((x) => <div key={x}>{x}</div>)}</div>
                  )}
                </button>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
