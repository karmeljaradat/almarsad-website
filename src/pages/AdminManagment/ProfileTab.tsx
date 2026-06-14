import { useRef, useState, useEffect } from 'react';
import {
  User,
  Mail,
  Phone,
  Calendar,
  MapPin,
  Shield,
  Globe,
  Moon,
  Sun,
  ChevronRight,
  Lock,
  Trash2,
  Edit2,
  Activity,
  LogOut,
  Loader2,
  Save,
} from 'lucide-react';

import { useLanguage } from '@/i18n/LanguageContext';
import { useTheme } from '@/hooks/useTheme';
import { useAuth } from '@/auth/AuthContext';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';

import { API_BASE } from '@/config/api.config';

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const passwordRegex =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

const recentActivity = [
  { id: 'a1', code: '#1042', title: 'هدم منزل في الخليل', date: '20 فبراير', color: 'bg-green-500' },
  { id: 'a2', code: '#1039', title: 'اعتقال تعسفي عند حاجز', date: '18 فبراير', color: 'bg-amber-500' },
  { id: 'a3', code: '#1035', title: 'تجريف أراضٍ زراعية', date: '15 فبراير', color: 'bg-blue-500' },
];

interface ProfileTabProps {
  fullName: string;
  firstName: string;
  initials: string;
  handleLogout: () => void;
}

interface ProfileData {
  firstName: string;
  secondName?: string;
  thirdName?: string;
  lastName: string;
  email: string;
  phone: string;
  userName?: string;
  cityId?: number;
  cityName?: string;
  cityArabicName?: string;
  cityEnglishName?: string;
  birthDate?: string;
}

interface EditForm {
  firstName: string;
  secondName: string;
  thirdName: string;
  lastName: string;
  phone: string;
  email: string;
}

interface ApiResponse<T> {
  success?: boolean;
  data?: T;
  message?: string;
  error?: {
    message?: string;
  };
}

const ProfileRow = ({
  icon,
  label,
  value,
  onClick,
  danger,
}: {
  icon: React.ReactNode;
  label: string;
  value?: string;
  onClick?: () => void;
  danger?: boolean;
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-4 py-3.5 hover:bg-muted/60 transition-colors text-start ${
      danger ? 'text-destructive' : ''
    }`}
  >
    <div
      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
        danger ? 'bg-destructive/10' : 'bg-muted'
      }`}
    >
      <span className={danger ? 'text-destructive' : 'text-muted-foreground'}>{icon}</span>
    </div>

    <div className="flex-1 min-w-0">
      <p className={`text-sm font-semibold ${danger ? 'text-destructive' : 'text-foreground'}`}>
        {label}
      </p>

      {value && <p className="text-xs text-muted-foreground truncate mt-0.5">{value}</p>}
    </div>

    {!danger && onClick && <ChevronRight size={14} className="text-muted-foreground/50 shrink-0" />}
  </button>
);

const ProfileTab = ({ fullName, firstName, initials, handleLogout }: ProfileTabProps) => {
  const { lang, setLang } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const { adminUser } = useAuth();

  const [isPasswordDialogOpen, setIsPasswordDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isTwoFactorEnabled, setIsTwoFactorEnabled] = useState(false);
  const [profileImage, setProfileImage] = useState<string | null>(null);

  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);

  const [editForm, setEditForm] = useState<EditForm>({
    firstName: '',
    secondName: '',
    thirdName: '',
    lastName: '',
    phone: '',
    email: '',
  });

  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState('');
  const [editSuccess, setEditSuccess] = useState(false);

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const toggleLang = () => setLang(lang === 'ar' ? 'en' : 'ar');

  const getToken = () => {
    return adminUser?.token || localStorage.getItem('token') || localStorage.getItem('adminToken') || '';
  };

  const getEmailErrorMessage = () =>
    lang === 'ar' ? 'صيغة البريد الإلكتروني غير صحيحة' : 'Invalid email format';

  const getPasswordErrorMessage = () =>
    lang === 'ar'
      ? 'كلمة المرور يجب أن تكون 8 أحرف على الأقل وتحتوي حرف كبير، حرف صغير، رقم ورمز'
      : 'Password must be at least 8 characters and include uppercase, lowercase, number and symbol';

  const readJson = async <T,>(res: Response): Promise<ApiResponse<T>> => {
    const text = await res.text();

    if (!text) return {};

    try {
      return JSON.parse(text) as ApiResponse<T>;
    } catch {
      throw new Error(
        lang === 'ar'
          ? 'الاستجابة ليست JSON. تأكدي من إعدادات proxy'
          : 'Response is not JSON. Check proxy settings',
      );
    }
  };

  useEffect(() => {
    const fetchProfile = async () => {
      const token = getToken();

      if (!token) {
        setProfileLoading(false);
        return;
      }

      try {
        setProfileLoading(true);

        const res = await fetch(`${API_BASE}/User/Profile`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const json = await readJson<ProfileData>(res);

        if (!res.ok || json.success === false || !json.data) {
          throw new Error(
            json?.error?.message ||
              json?.message ||
              (lang === 'ar' ? 'فشل تحميل الملف الشخصي' : 'Failed to load profile'),
          );
        }

        const d = json.data;

        const profileData: ProfileData = {
          firstName: d.firstName || '',
          secondName: d.secondName || '',
          thirdName: d.thirdName || '',
          lastName: d.lastName || '',
          email: d.email || adminUser?.email || '',
          phone: d.phone || (d as { phoneNumber?: string }).phoneNumber || '',
          userName: d.userName || '',
          cityId: d.cityId,
          cityName: d.cityName || '',
          cityArabicName: d.cityArabicName || '',
          cityEnglishName: d.cityEnglishName || '',
          birthDate: d.birthDate || '',
        };

        setProfile(profileData);

        setEditForm({
          firstName: profileData.firstName,
          secondName: profileData.secondName || '',
          thirdName: profileData.thirdName || '',
          lastName: profileData.lastName,
          phone: profileData.phone,
          email: profileData.email,
        });
      } catch {
        setProfile({
          firstName,
          secondName: '',
          thirdName: '',
          lastName: '',
          email: adminUser?.email || '',
          phone: '',
        });
      } finally {
        setProfileLoading(false);
      }
    };

    fetchProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminUser?.token]);

  const handleUpdateProfile = async () => {
    const token = getToken();

    if (!token) return;

    if (!editForm.email.trim() || !emailRegex.test(editForm.email.trim())) {
      setEditError(getEmailErrorMessage());
      return;
    }

    setEditSaving(true);
    setEditError('');
    setEditSuccess(false);

    try {
      const payload = {
        FirstName: editForm.firstName.trim(),
        SecondName: editForm.secondName.trim(),
        ThirdName: editForm.thirdName.trim(),
        LastName: editForm.lastName.trim(),
        PhoneNumber: editForm.phone.trim(),
        Email: editForm.email.trim(),

        ...(profile?.cityId ? { CityId: Number(profile.cityId) } : {}),
      };

      const res = await fetch(`${API_BASE}/User/Profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const json = await readJson<ProfileData>(res);

      if (!res.ok || json.success === false) {
        throw new Error(
          json?.error?.message ||
            json?.message ||
            (lang === 'ar' ? 'فشل التحديث' : 'Update failed'),
        );
      }

      setProfile((prev) =>
        prev
          ? {
              ...prev,
              firstName: editForm.firstName.trim(),
              secondName: editForm.secondName.trim(),
              thirdName: editForm.thirdName.trim(),
              lastName: editForm.lastName.trim(),
              phone: editForm.phone.trim(),
              email: editForm.email.trim(),
            }
          : prev,
      );

      setEditSuccess(true);

      setTimeout(() => {
        setIsEditDialogOpen(false);
        setEditSuccess(false);
      }, 1200);
    } catch (error: unknown) {
      setEditError(
        error instanceof Error
          ? error.message
          : lang === 'ar'
            ? 'تعذر الاتصال بالخادم'
            : 'Server connection failed',
      );
    } finally {
      setEditSaving(false);
    }
  };

  const displayName = profile
    ? [profile.firstName, profile.secondName, profile.thirdName, profile.lastName]
        .filter(Boolean)
        .join(' ')
    : fullName;

  const displayEmail = profile?.email || adminUser?.email || '';
  const displayPhone = profile?.phone || '';
  const displayUsername = profile?.userName || '';

  const displayCity =
    lang === 'ar'
      ? profile?.cityArabicName || profile?.cityName || profile?.cityEnglishName || ''
      : profile?.cityEnglishName || profile?.cityName || profile?.cityArabicName || '';

  const displayBirthDate = profile?.birthDate
    ? new Date(profile.birthDate).toLocaleDateString('en-GB')
    : lang === 'ar'
      ? 'غير محدد'
      : 'Not specified';

  const handleProfileImageClick = () => {
    fileInputRef.current?.click();
  };

  const handleProfileImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];

    if (!file) return;

    setProfileImage(URL.createObjectURL(file));
  };

  const handleChangePassword = async () => {
    const token = getToken();
    const { currentPassword, newPassword, confirmPassword } = passwordForm;

    setPasswordError('');
    setPasswordSuccess(false);

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError(lang === 'ar' ? 'يرجى تعبئة جميع الحقول' : 'Please fill in all fields');
      return;
    }

    if (!passwordRegex.test(newPassword)) {
      setPasswordError(getPasswordErrorMessage());
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError(lang === 'ar' ? 'كلمة المرور الجديدة غير متطابقة' : 'New password does not match confirmation');
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/User/ChangePassword`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          CurrentPassword: currentPassword,
          NewPassword: newPassword,
          ConfirmPassword: confirmPassword,
        }),
      });

      const json = await readJson<unknown>(res);

      if (!res.ok || json.success === false) {
        throw new Error(
          json?.error?.message ||
            json?.message ||
            (lang === 'ar' ? 'فشل تغيير كلمة المرور' : 'Failed to change password'),
        );
      }

      setPasswordSuccess(true);

      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });

      setTimeout(() => {
        setIsPasswordDialogOpen(false);
        setPasswordSuccess(false);
        setPasswordError('');
      }, 1000);
    } catch (error: unknown) {
      setPasswordError(
        error instanceof Error
          ? error.message
          : lang === 'ar'
            ? 'تعذر الاتصال بالخادم'
            : 'Server connection failed',
      );
    }
  };

  const handleToggleTwoFactor = () => {
    setIsTwoFactorEnabled((prev) => !prev);
  };

  const handleDeleteAccount = () => {
    alert(lang === 'ar' ? 'تم طلب حذف الحساب' : 'Account deletion requested');
    setIsDeleteDialogOpen(false);
  };

  return (
    <div className="space-y-5 max-w-2xl mx-auto">
      <div className="rounded-2xl bg-gradient-to-br from-primary via-primary/90 to-accent/80 p-6 text-primary-foreground relative overflow-hidden shadow-lg">
        <div className="absolute top-0 right-0 w-40 h-40 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />

        <div className="flex items-center gap-4 relative z-10">
          <div className="relative">
            <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center text-white font-black text-2xl backdrop-blur-sm border-2 border-white/30 overflow-hidden">
              {profileImage ? (
                <img src={profileImage} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                initials || firstName.charAt(0)
              )}
            </div>

            <button
              type="button"
              onClick={handleProfileImageClick}
              className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-accent flex items-center justify-center border-2 border-primary shadow-md"
            >
              <Edit2 size={10} className="text-accent-foreground" />
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleProfileImageChange}
            />
          </div>

          <div>
            <h2 className="text-xl font-black">
              {profileLoading ? (lang === 'ar' ? 'جاري التحميل...' : 'Loading...') : displayName}
            </h2>

            <p className="text-primary-foreground/70 text-sm">
              {displayUsername ? `@${displayUsername}` : displayEmail}
            </p>

            <div className="flex items-center gap-2 mt-2">
              <Badge className="bg-white/20 text-white border-white/30 text-xs px-2.5 py-0.5">
                <Shield size={9} className="mr-1" />
                {lang === 'ar' ? 'باحث ميداني' : 'Field Researcher'}
              </Badge>

              <Badge className="bg-green-400/30 text-green-100 border-green-400/40 text-xs px-2.5 py-0.5">
                {lang === 'ar' ? 'نشط' : 'Active'}
              </Badge>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 mt-5 relative z-10">
          {[
            { label: lang === 'ar' ? 'مُسنَدة' : 'Assigned', value: '12' },
            { label: lang === 'ar' ? 'مكتملة' : 'Completed', value: '45' },
            { label: lang === 'ar' ? 'معلقة' : 'Pending', value: '3' },
          ].map((s) => (
            <div key={s.label} className="text-center bg-white/10 rounded-xl py-2.5 backdrop-blur-sm">
              <p className="text-lg font-black text-white">{s.value}</p>
              <p className="text-xs text-white/70">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="px-4 py-3 border-b border-border bg-muted/30">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
            {lang === 'ar' ? 'المعلومات الشخصية' : 'Personal Information'}
          </p>
        </div>

        <div className="divide-y divide-border">
          <ProfileRow
            icon={<User size={15} />}
            label={lang === 'ar' ? 'الاسم الكامل' : 'Full Name'}
            value={displayName}
            onClick={() => setIsEditDialogOpen(true)}
          />

          <ProfileRow
            icon={<span className="text-xs font-bold">@</span>}
            label={lang === 'ar' ? 'اسم المستخدم' : 'Username'}
            value={displayUsername}
          />

          <ProfileRow
            icon={<Mail size={15} />}
            label={lang === 'ar' ? 'البريد الإلكتروني' : 'Email'}
            value={displayEmail}
            onClick={() => setIsEditDialogOpen(true)}
          />

          <ProfileRow
            icon={<Phone size={15} />}
            label={lang === 'ar' ? 'رقم الهاتف' : 'Phone Number'}
            value={displayPhone}
            onClick={() => setIsEditDialogOpen(true)}
          />

          <ProfileRow
            icon={<Calendar size={15} />}
            label={lang === 'ar' ? 'تاريخ الميلاد' : 'Date of Birth'}
            value={displayBirthDate}
          />
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="px-4 py-3 border-b border-border bg-muted/30">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
            {lang === 'ar' ? 'معلومات العمل' : 'Work Information'}
          </p>
        </div>

        <div className="divide-y divide-border">
          <ProfileRow
            icon={<Shield size={15} />}
            label={lang === 'ar' ? 'الدور الوظيفي' : 'Role'}
            value={lang === 'ar' ? 'باحث ميداني' : 'Field Researcher'}
          />

          <ProfileRow
            icon={<MapPin size={15} />}
            label={lang === 'ar' ? 'المحافظة المُسنَدة' : 'Assigned Province'}
            value={displayCity || (lang === 'ar' ? 'غير محدد' : 'Not specified')}
          />

          <ProfileRow
            icon={<User size={15} />}
            label={lang === 'ar' ? 'المشرف القانوني' : 'Legal Supervisor'}
            value="—"
          />

          <ProfileRow
            icon={<Calendar size={15} />}
            label={lang === 'ar' ? 'تاريخ الانضمام' : 'Join Date'}
            value={lang === 'ar' ? 'يناير 2024' : 'January 2024'}
          />
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="px-4 py-3 border-b border-border bg-muted/30">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
            {lang === 'ar' ? 'النشاط الأخير' : 'Recent Activity'}
          </p>
        </div>

        <div className="divide-y divide-border">
          {recentActivity.map((a) => (
            <div key={a.id} className="flex items-center gap-3 px-4 py-3">
              <div className={`w-2 h-2 rounded-full shrink-0 ${a.color}`} />

              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">
                  {a.code} · {a.title}
                </p>
              </div>

              <span className="text-xs text-muted-foreground shrink-0">{a.date}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="px-4 py-3 border-b border-border bg-muted/30">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
            {lang === 'ar' ? 'المظهر والإعدادات' : 'Appearance & Settings'}
          </p>
        </div>

        <div className="divide-y divide-border">
          <div className="flex items-center gap-3 px-4 py-3.5">
            <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center shrink-0">
              {theme === 'light' ? (
                <Moon size={15} className="text-muted-foreground" />
              ) : (
                <Sun size={15} className="text-muted-foreground" />
              )}
            </div>

            <div className="flex-1">
              <p className="text-sm font-semibold text-foreground">
                {theme === 'light'
                  ? lang === 'ar'
                    ? 'الوضع الداكن'
                    : 'Dark Mode'
                  : lang === 'ar'
                    ? 'الوضع الفاتح'
                    : 'Light Mode'}
              </p>

              <p className="text-xs text-muted-foreground">
                {lang === 'ar' ? 'تبديل مظهر التطبيق' : 'Toggle app appearance'}
              </p>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              className={`relative w-11 h-6 rounded-full transition-colors ${
                theme === 'dark' ? 'bg-accent' : 'bg-muted-foreground/30'
              }`}
            >
              <span
                className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${
                  theme === 'dark'
                    ? lang === 'ar'
                      ? 'right-0.5'
                      : 'left-5'
                    : lang === 'ar'
                      ? 'right-5'
                      : 'left-0.5'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center gap-3 px-4 py-3.5">
            <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center shrink-0">
              <Globe size={15} className="text-muted-foreground" />
            </div>

            <div className="flex-1">
              <p className="text-sm font-semibold text-foreground">
                {lang === 'ar' ? 'اللغة' : 'Language'}
              </p>

              <p className="text-xs text-muted-foreground">
                {lang === 'ar' ? 'العربية' : 'English'}
              </p>
            </div>

            <button
              type="button"
              onClick={toggleLang}
              className="px-4 py-1.5 rounded-lg bg-accent/10 border border-accent/30 text-accent text-xs font-bold hover:bg-accent/20 transition-colors"
            >
              {lang === 'ar' ? 'English' : 'العربية'}
            </button>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="px-4 py-3 border-b border-border bg-muted/30">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
            {lang === 'ar' ? 'الأمان والخصوصية' : 'Security & Privacy'}
          </p>
        </div>

        <div className="divide-y divide-border">
          <ProfileRow
            icon={<Lock size={15} />}
            label={lang === 'ar' ? 'تغيير كلمة المرور' : 'Change Password'}
            onClick={() => {
              setPasswordError('');
              setPasswordSuccess(false);
              setPasswordForm({
                currentPassword: '',
                newPassword: '',
                confirmPassword: '',
              });
              setIsPasswordDialogOpen(true);
            }}
          />

          <ProfileRow
            icon={<Activity size={15} />}
            label={lang === 'ar' ? 'التحقق بخطوتين' : 'Two-Factor Authentication'}
            value={
              isTwoFactorEnabled
                ? lang === 'ar'
                  ? 'مفعّل'
                  : 'Enabled'
                : lang === 'ar'
                  ? 'غير مفعّل'
                  : 'Disabled'
            }
            onClick={handleToggleTwoFactor}
          />

          <ProfileRow
            icon={<Trash2 size={15} />}
            label={lang === 'ar' ? 'حذف الحساب' : 'Delete Account'}
            danger
            onClick={() => setIsDeleteDialogOpen(true)}
          />
        </div>
      </div>

      <button
        type="button"
        onClick={handleLogout}
        className="w-full py-4 rounded-2xl bg-destructive/10 border border-destructive/20 text-destructive font-bold text-sm hover:bg-destructive/20 transition-colors flex items-center justify-center gap-2"
      >
        <LogOut size={16} />
        {lang === 'ar' ? 'تسجيل الخروج' : 'Sign Out'}
      </button>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className={lang === 'ar' ? 'text-right' : 'text-left'}>
              {lang === 'ar' ? 'تعديل الملف الشخصي' : 'Edit Profile'}
            </DialogTitle>

            <DialogDescription className={lang === 'ar' ? 'text-right' : 'text-left'}>
              {lang === 'ar' ? 'عدّل معلوماتك الشخصية' : 'Update your personal information'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">
                  {lang === 'ar' ? 'الاسم الأول' : 'First Name'}
                </label>

                <Input
                  value={editForm.firstName}
                  onChange={(e) => setEditForm((p) => ({ ...p, firstName: e.target.value }))}
                  className={lang === 'ar' ? 'text-right bg-background' : 'text-left bg-background'}
                  disabled={editSaving}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">
                  {lang === 'ar' ? 'اسم الأب' : 'Second Name'}
                </label>

                <Input
                  value={editForm.secondName}
                  onChange={(e) => setEditForm((p) => ({ ...p, secondName: e.target.value }))}
                  className={lang === 'ar' ? 'text-right bg-background' : 'text-left bg-background'}
                  disabled={editSaving}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">
                  {lang === 'ar' ? 'اسم الجد' : 'Third Name'}
                </label>

                <Input
                  value={editForm.thirdName}
                  onChange={(e) => setEditForm((p) => ({ ...p, thirdName: e.target.value }))}
                  className={lang === 'ar' ? 'text-right bg-background' : 'text-left bg-background'}
                  disabled={editSaving}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">
                  {lang === 'ar' ? 'اسم العائلة' : 'Last Name'}
                </label>

                <Input
                  value={editForm.lastName}
                  onChange={(e) => setEditForm((p) => ({ ...p, lastName: e.target.value }))}
                  className={lang === 'ar' ? 'text-right bg-background' : 'text-left bg-background'}
                  disabled={editSaving}
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">
                {lang === 'ar' ? 'البريد الإلكتروني' : 'Email'}
              </label>

              <Input
                type="email"
                value={editForm.email}
                onChange={(e) => {
                  setEditForm((p) => ({ ...p, email: e.target.value }));
                  setEditError('');
                }}
                className={lang === 'ar' ? 'text-right bg-background' : 'text-left bg-background'}
                disabled={editSaving}
                autoComplete="email"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">
                {lang === 'ar' ? 'رقم الهاتف' : 'Phone Number'}
              </label>

              <Input
                value={editForm.phone}
                onChange={(e) => setEditForm((p) => ({ ...p, phone: e.target.value }))}
                className={lang === 'ar' ? 'text-right bg-background' : 'text-left bg-background'}
                disabled={editSaving}
                autoComplete="tel"
              />
            </div>

            <div className="rounded-xl bg-muted/50 p-3 text-xs text-muted-foreground">
              {lang === 'ar'
                ? 'المحافظة تظهر في الملف الشخصي فقط ولا يمكن تعديلها من هنا.'
                : 'Assigned province is shown in profile only and cannot be edited here.'}
            </div>

            {editError && <p className="text-sm text-destructive text-right">{editError}</p>}

            {editSuccess && (
              <p className="text-sm text-green-600 text-right">
                {lang === 'ar' ? 'تم التحديث بنجاح ✓' : 'Updated successfully ✓'}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)} disabled={editSaving}>
              {lang === 'ar' ? 'إلغاء' : 'Cancel'}
            </Button>

            <Button onClick={handleUpdateProfile} disabled={editSaving}>
              {editSaving ? (
                <Loader2 size={16} className="animate-spin me-1" />
              ) : (
                <Save size={16} className="me-1" />
              )}
              {lang === 'ar' ? 'حفظ' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={isPasswordDialogOpen}
        onOpenChange={(open) => {
          setIsPasswordDialogOpen(open);

          if (!open) {
            setPasswordError('');
            setPasswordSuccess(false);
            setPasswordForm({
              currentPassword: '',
              newPassword: '',
              confirmPassword: '',
            });
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className={lang === 'ar' ? 'text-right' : 'text-left'}>
              {lang === 'ar' ? 'تغيير كلمة المرور' : 'Change Password'}
            </DialogTitle>

            <DialogDescription className={lang === 'ar' ? 'text-right' : 'text-left'}>
              {lang === 'ar' ? 'أدخل كلمة المرور الحالية والجديدة' : 'Enter your current and new password'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <Input
              type="password"
              name="profile-current-password"
              placeholder={lang === 'ar' ? 'كلمة المرور الحالية' : 'Current password'}
              value={passwordForm.currentPassword}
              onChange={(e) => {
                setPasswordForm((prev) => ({ ...prev, currentPassword: e.target.value }));
                setPasswordError('');
              }}
              className={lang === 'ar' ? 'text-right bg-background' : 'text-left bg-background'}
              autoComplete="current-password"
            />

            <Input
              type="password"
              name="profile-new-password"
              placeholder={lang === 'ar' ? 'كلمة المرور الجديدة' : 'New password'}
              value={passwordForm.newPassword}
              onChange={(e) => {
                const value = e.target.value;

                setPasswordForm((prev) => ({ ...prev, newPassword: value }));
                setPasswordError(value && !passwordRegex.test(value) ? getPasswordErrorMessage() : '');
              }}
              className={lang === 'ar' ? 'text-right bg-background' : 'text-left bg-background'}
              autoComplete="new-password"
            />

            <Input
              type="password"
              name="profile-confirm-new-password"
              placeholder={lang === 'ar' ? 'تأكيد كلمة المرور الجديدة' : 'Confirm new password'}
              value={passwordForm.confirmPassword}
              onChange={(e) => {
                setPasswordForm((prev) => ({ ...prev, confirmPassword: e.target.value }));
                setPasswordError('');
              }}
              className={lang === 'ar' ? 'text-right bg-background' : 'text-left bg-background'}
              autoComplete="new-password"
            />

            {passwordError && <p className="text-sm text-destructive text-right">{passwordError}</p>}

            {passwordSuccess && (
              <p className="text-sm text-green-600 text-right">
                {lang === 'ar' ? 'تم تغيير كلمة المرور بنجاح ✓' : 'Password changed successfully ✓'}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsPasswordDialogOpen(false)}>
              {lang === 'ar' ? 'إلغاء' : 'Cancel'}
            </Button>

            <Button onClick={handleChangePassword}>{lang === 'ar' ? 'حفظ' : 'Save'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className={lang === 'ar' ? 'text-right' : 'text-left'}>
              {lang === 'ar' ? 'تأكيد حذف الحساب' : 'Confirm Account Deletion'}
            </DialogTitle>

            <DialogDescription className={lang === 'ar' ? 'text-right' : 'text-left'}>
              {lang === 'ar'
                ? 'هل أنت متأكد؟ لا يمكن التراجع عن هذا الإجراء.'
                : 'Are you sure? This action cannot be undone.'}
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
              {lang === 'ar' ? 'إلغاء' : 'Cancel'}
            </Button>

            <Button variant="destructive" onClick={handleDeleteAccount}>
              {lang === 'ar' ? 'حذف' : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ProfileTab;