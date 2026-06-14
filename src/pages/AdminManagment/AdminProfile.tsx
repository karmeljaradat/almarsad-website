import { useState, useEffect } from 'react';
import {
  User, Mail, Phone, MapPin, Shield, Lock,
  Edit2, Save, X, Loader2, CheckCircle,
  AlertCircle, Eye, EyeOff, Globe, Moon, Sun,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/auth/AuthContext';
import { useTheme } from '@/hooks/useTheme';
import AdminLayout from '@/components/AdminLayout';
import { API_BASE } from '@/config/api.config';

// Types 

interface ProfileData {
  firstName: string;
  secondName?: string;
  thirdName?: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  userName?: string;
  cityId?: number;
  birthDate?: string;
  role?: string;
}

interface City { id: number; arabicName: string; englishName: string; }

const safeJson = async (res: Response) => {
  try { const t = await res.text(); return t ? JSON.parse(t) : null; }
  catch { return null; }
};

const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

const ROLE_LABELS: Record<string, { ar: string; en: string; color: string }> = {
  MANAGER:          { ar: 'مدير',           en: 'Manager',      color: 'bg-green-100 text-green-700 border-green-200' },
  LEGAL_TEAM_MEMBER:{ ar: 'فريق قانوني',   en: 'Legal Team',   color: 'bg-purple-100 text-purple-700 border-purple-200' },
  ADMIN:            { ar: 'مدير النظام',    en: 'Admin',        color: 'bg-primary/10 text-primary border-primary/20' },
};

//  Main Component 
const AdminProfile = () => {
  const { lang, setLang } = useLanguage();
  const { adminUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const isAr = lang === 'ar';
  const token = adminUser?.token ?? '';
  const authHeaders = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

  //  Profile state 
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [cities, setCities] = useState<City[]>([]);

  //  Edit state 
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({ firstName: '', secondName: '', thirdName: '', lastName: '', phoneNumber: '', cityId: '' });
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState('');
  const [editSuccess, setEditSuccess] = useState(false);

  //  Password state 
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      try {
        const res = await fetch(`${API_BASE}/User/Profile`, { headers: { Authorization: `Bearer ${token}` } });
        const json = await safeJson(res);
        if (res.ok && json?.data) {
          const d = json.data;
          setProfile(d);
          setEditForm({
            firstName: d.firstName ?? '',
            secondName: d.secondName ?? '',
            thirdName: d.thirdName ?? '',
            lastName: d.lastName ?? '',
            phoneNumber: d.phoneNumber ?? '',
            cityId: d.cityId ? String(d.cityId) : '',
          });
        }
      } catch { /* ignore */ }
      finally { setLoading(false); }
    };
    if (token) fetchProfile();
  }, [token]);

  useEffect(() => {
    if (!token) return;
    fetch(`${API_BASE}/City`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.ok ? r.json() : null)
      .then(json => { if (Array.isArray(json?.data)) setCities(json.data); })
      .catch(() => {});
  }, [token]);

  const handleSave = async () => {
    if (!editForm.firstName.trim() || !editForm.lastName.trim()) {
      setEditError(isAr ? 'الاسم الأول والأخير مطلوبان' : 'First and last name are required');
      return;
    }
    setEditSaving(true);
    setEditError('');
    try {
      const res = await fetch(`${API_BASE}/User/Profile`, {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({
          firstName: editForm.firstName.trim(),
          secondName: editForm.secondName.trim(),
          thirdName: editForm.thirdName.trim(),
          lastName: editForm.lastName.trim(),
          phoneNumber: editForm.phoneNumber.trim(),
          cityId: editForm.cityId ? Number(editForm.cityId) : (profile?.cityId ?? 0),
        }),
      });
      const json = await safeJson(res);
      if (!res.ok) {
        setEditError(json?.error?.message || json?.message || (isAr ? 'فشل التحديث' : 'Update failed'));
        return;
      }
      setProfile(prev => prev ? { ...prev, ...editForm, cityId: editForm.cityId ? Number(editForm.cityId) : prev.cityId } : prev);
      setEditSuccess(true);
      setTimeout(() => { setEditing(false); setEditSuccess(false); }, 1200);
    } catch {
      setEditError(isAr ? 'تعذر الاتصال بالخادم' : 'Connection error');
    } finally { setEditSaving(false); }
  };

  const handleChangePassword = async () => {
    setPwError('');
    const { currentPassword, newPassword, confirmPassword } = pwForm;
    if (!currentPassword || !newPassword || !confirmPassword) {
      setPwError(isAr ? 'يرجى تعبئة جميع الحقول' : 'Please fill all fields'); return;
    }
    if (!passwordRegex.test(newPassword)) {
      setPwError(isAr ? 'كلمة المرور يجب أن تكون 8 أحرف على الأقل وتحتوي حرف كبير وصغير ورقم ورمز' : 'Password must be 8+ chars with uppercase, lowercase, number and symbol');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError(isAr ? 'كلمة المرور الجديدة غير متطابقة' : 'Passwords do not match'); return;
    }
    setPwSaving(true);
    try {
      const res = await fetch(`${API_BASE}/User/Password`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const json = await safeJson(res);
      if (!res.ok) {
        setPwError(json?.error?.message || json?.message || (isAr ? 'فشل تغيير كلمة المرور' : 'Failed to change password'));
        return;
      }
      setPwSuccess(true);
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setTimeout(() => { setShowPasswordDialog(false); setPwSuccess(false); }, 1200);
    } catch {
      setPwError(isAr ? 'تعذر الاتصال بالخادم' : 'Connection error');
    } finally { setPwSaving(false); }
  };

  const fullName = profile
    ? [profile.firstName, profile.secondName, profile.thirdName, profile.lastName].filter(Boolean).join(' ')
    : '';
  const initials = fullName.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase();
  const roleKey = profile?.role?.toUpperCase() ?? '';
  const roleInfo = ROLE_LABELS[roleKey];
  const cityName = profile?.cityId
    ? (cities.find(c => c.id === profile.cityId)?.[isAr ? 'arabicName' : 'englishName'] ?? String(profile.cityId))
    : (isAr ? 'غير محدد' : 'Not specified');

  const cancelEdit = () => {
    if (profile) {
      setEditForm({
        firstName: profile.firstName ?? '',
        secondName: profile.secondName ?? '',
        thirdName: profile.thirdName ?? '',
        lastName: profile.lastName ?? '',
        phoneNumber: profile.phoneNumber ?? '',
        cityId: profile.cityId ? String(profile.cityId) : '',
      });
    }
    setEditError('');
    setEditing(false);
  };

  if (loading) {
    return (
      <AdminLayout title={isAr ? 'الملف الشخصي' : 'Profile'}>
        <div className="max-w-2xl mx-auto space-y-4">
          {[1,2,3].map(i => <div key={i} className="h-32 rounded-2xl bg-muted animate-pulse" />)}
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title={isAr ? 'الملف الشخصي' : 'Profile'}>
      <div className="max-w-2xl mx-auto space-y-5">

        {/* Header Card */}
        <div className="rounded-2xl bg-gradient-to-br from-primary via-primary/90 to-accent/80 p-6 text-primary-foreground relative overflow-hidden shadow-lg">
          <div className="absolute top-0 right-0 w-40 h-40 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
          <div className="flex items-center gap-4 relative z-10">
            <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center text-white font-black text-2xl border-2 border-white/30">
              {initials || <User size={24} />}
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-xl font-black truncate">{fullName || (isAr ? 'المستخدم' : 'User')}</h2>
              <p className="text-primary-foreground/70 text-sm truncate">{profile?.email || adminUser?.email}</p>
              <div className="flex items-center gap-2 mt-2 flex-wrap">
                {roleInfo && (
                  <Badge variant="outline" className={`text-xs border ${roleInfo.color} bg-white/90`}>
                    <Shield size={10} className="mr-1" />
                    {isAr ? roleInfo.ar : roleInfo.en}
                  </Badge>
                )}
              </div>
            </div>
            {!editing && (
              <Button size="sm" variant="outline"
                className="bg-white/10 border-white/20 text-white hover:bg-white/20 gap-1 shrink-0"
                onClick={() => setEditing(true)}>
                <Edit2 size={13} />{isAr ? 'تعديل' : 'Edit'}
              </Button>
            )}
          </div>
        </div>

        {/* Personal Info */}
        <div className="rounded-2xl border border-border bg-card overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-muted/30 flex items-center justify-between">
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              {isAr ? 'البيانات الشخصية' : 'Personal Information'}
            </p>
            {editing && (
              <div className="flex gap-2">
                <Button size="sm" variant="ghost" onClick={cancelEdit} disabled={editSaving} className="h-7 text-xs gap-1">
                  <X size={12} />{isAr ? 'إلغاء' : 'Cancel'}
                </Button>
                <Button size="sm" onClick={handleSave} disabled={editSaving} className="h-7 text-xs gap-1">
                  {editSaving ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
                  {isAr ? 'حفظ' : 'Save'}
                </Button>
              </div>
            )}
          </div>

          {editError && (
            <div className="flex items-center gap-2 mx-4 mt-3 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm">
              <AlertCircle size={14} /> {editError}
            </div>
          )}
          {editSuccess && (
            <div className="flex items-center gap-2 mx-4 mt-3 p-3 rounded-xl bg-green-50 dark:bg-green-900/20 border border-green-200 text-green-700 text-sm">
              <CheckCircle size={14} /> {isAr ? 'تم التحديث بنجاح ✓' : 'Updated successfully ✓'}
            </div>
          )}

          <div className="divide-y divide-border">
            {editing ? (
              // Edit mode
              <div className="p-4 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { key: 'firstName', label: isAr ? 'الاسم الأول *' : 'First Name *' },
                    { key: 'secondName', label: isAr ? 'اسم الأب' : 'Second Name' },
                    { key: 'thirdName', label: isAr ? 'اسم الجد' : 'Third Name' },
                    { key: 'lastName', label: isAr ? 'اسم العائلة *' : 'Last Name *' },
                  ].map(({ key, label }) => (
                    <div key={key}>
                      <label className="text-xs font-medium text-muted-foreground mb-1 block">{label}</label>
                      <Input
                        value={editForm[key as keyof typeof editForm]}
                        onChange={e => setEditForm(p => ({ ...p, [key]: e.target.value }))}
                        disabled={editSaving}
                        className="h-10 rounded-xl bg-background text-right"
                      />
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1 block">{isAr ? 'رقم الهاتف' : 'Phone'}</label>
                    <Input
                      value={editForm.phoneNumber}
                      onChange={e => setEditForm(p => ({ ...p, phoneNumber: e.target.value }))}
                      disabled={editSaving}
                      className="h-10 rounded-xl bg-background text-right"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1 block">{isAr ? 'المدينة' : 'City'}</label>
                    <select
                      value={editForm.cityId}
                      onChange={e => setEditForm(p => ({ ...p, cityId: e.target.value }))}
                      disabled={editSaving}
                      className="w-full h-10 rounded-xl border border-input bg-background px-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring text-right"
                    >
                      <option value="">{isAr ? 'اختر المدينة' : 'Select City'}</option>
                      {cities.map(c => (
                        <option key={c.id} value={c.id}>
                          {isAr ? c.arabicName : c.englishName}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            ) : (
              // View mode
              <>
                {[
                  { icon: <User size={15} />, label: isAr ? 'الاسم الكامل' : 'Full Name', value: fullName },
                  { icon: <Mail size={15} />, label: isAr ? 'البريد الإلكتروني' : 'Email', value: profile?.email || adminUser?.email || '—' },
                  { icon: <Phone size={15} />, label: isAr ? 'رقم الهاتف' : 'Phone', value: profile?.phoneNumber || '—' },
                  { icon: <MapPin size={15} />, label: isAr ? 'المدينة' : 'City', value: cityName },
                ].map(({ icon, label, value }) => (
                  <div key={label} className="flex items-center gap-3 px-4 py-3.5">
                    <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center shrink-0 text-muted-foreground">
                      {icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-muted-foreground">{label}</p>
                      <p className="text-sm font-medium text-foreground truncate">{value}</p>
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
        </div>

        {/* Security */}
        <div className="rounded-2xl border border-border bg-card overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-muted/30">
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              {isAr ? 'الأمان' : 'Security'}
            </p>
          </div>
          <div className="divide-y divide-border">
            <button
              onClick={() => { setPwError(''); setPwSuccess(false); setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' }); setShowPasswordDialog(true); }}
              className="w-full flex items-center gap-3 px-4 py-3.5 hover:bg-muted/50 transition-colors text-start"
            >
              <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center shrink-0">
                <Lock size={15} className="text-muted-foreground" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-foreground">{isAr ? 'تغيير كلمة المرور' : 'Change Password'}</p>
                <p className="text-xs text-muted-foreground">{isAr ? 'تحديث كلمة المرور الخاصة بك' : 'Update your password'}</p>
              </div>
            </button>
          </div>
        </div>

        {/* Appearance */}
        <div className="rounded-2xl border border-border bg-card overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-muted/30">
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              {isAr ? 'المظهر' : 'Appearance'}
            </p>
          </div>
          <div className="divide-y divide-border">
            <div className="flex items-center gap-3 px-4 py-3.5">
              <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center shrink-0">
                {theme === 'light' ? <Moon size={15} className="text-muted-foreground" /> : <Sun size={15} className="text-muted-foreground" />}
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-foreground">{isAr ? 'المظهر' : 'Theme'}</p>
                <p className="text-xs text-muted-foreground">{theme === 'light' ? (isAr ? 'فاتح' : 'Light') : (isAr ? 'داكن' : 'Dark')}</p>
              </div>
              <button onClick={toggleTheme}
                className={`relative w-11 h-6 rounded-full transition-colors ${theme === 'dark' ? 'bg-accent' : 'bg-muted-foreground/30'}`}>
                <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${
                  theme === 'dark' ? (isAr ? 'right-0.5' : 'left-5') : (isAr ? 'right-5' : 'left-0.5')
                }`} />
              </button>
            </div>
            <div className="flex items-center gap-3 px-4 py-3.5">
              <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center shrink-0">
                <Globe size={15} className="text-muted-foreground" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-foreground">{isAr ? 'اللغة' : 'Language'}</p>
                <p className="text-xs text-muted-foreground">{isAr ? 'العربية' : 'English'}</p>
              </div>
              <button onClick={() => setLang(isAr ? 'en' : 'ar')}
                className="px-4 py-1.5 rounded-lg bg-accent/10 border border-accent/30 text-accent text-xs font-bold hover:bg-accent/20 transition-colors">
                {isAr ? 'English' : 'العربية'}
              </button>
            </div>
          </div>
        </div>

        {/* Password Dialog */}
        <Dialog open={showPasswordDialog} onOpenChange={v => { setShowPasswordDialog(v); if (!v) { setPwError(''); setPwSuccess(false); } }}>
          <DialogContent className="max-w-md" dir={isAr ? 'rtl' : 'ltr'}>
            <DialogHeader>
              <DialogTitle className="text-right">{isAr ? 'تغيير كلمة المرور' : 'Change Password'}</DialogTitle>
              <DialogDescription className="text-right">
                {isAr ? 'أدخل كلمة المرور الحالية والجديدة' : 'Enter your current and new password'}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3">
              {/* Current Password */}
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">{isAr ? 'كلمة المرور الحالية' : 'Current Password'}</label>
                <div className="relative">
                  <Input type={showCurrent ? 'text' : 'password'}
                    value={pwForm.currentPassword}
                    onChange={e => setPwForm(p => ({ ...p, currentPassword: e.target.value }))}
                    disabled={pwSaving}
                    className="h-10 rounded-xl bg-background text-right pe-10" />
                  <button type="button" onClick={() => setShowCurrent(v => !v)}
                    className="absolute top-1/2 -translate-y-1/2 end-3 text-muted-foreground hover:text-foreground">
                    {showCurrent ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </div>

              {/* New Password */}
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">{isAr ? 'كلمة المرور الجديدة' : 'New Password'}</label>
                <div className="relative">
                  <Input type={showNew ? 'text' : 'password'}
                    value={pwForm.newPassword}
                    onChange={e => setPwForm(p => ({ ...p, newPassword: e.target.value }))}
                    disabled={pwSaving}
                    className="h-10 rounded-xl bg-background text-right pe-10" />
                  <button type="button" onClick={() => setShowNew(v => !v)}
                    className="absolute top-1/2 -translate-y-1/2 end-3 text-muted-foreground hover:text-foreground">
                    {showNew ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">{isAr ? 'تأكيد كلمة المرور' : 'Confirm Password'}</label>
                <Input type="password"
                  value={pwForm.confirmPassword}
                  onChange={e => setPwForm(p => ({ ...p, confirmPassword: e.target.value }))}
                  disabled={pwSaving}
                  className="h-10 rounded-xl bg-background text-right" />
              </div>

              {pwError && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm">
                  <AlertCircle size={14} /> {pwError}
                </div>
              )}
              {pwSuccess && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-green-50 dark:bg-green-900/20 border border-green-200 text-green-700 text-sm">
                  <CheckCircle size={14} /> {isAr ? 'تم تغيير كلمة المرور بنجاح ✓' : 'Password changed successfully ✓'}
                </div>
              )}
            </div>

            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => setShowPasswordDialog(false)} disabled={pwSaving}>
                {isAr ? 'إلغاء' : 'Cancel'}
              </Button>
              <Button onClick={handleChangePassword} disabled={pwSaving} className="gap-1">
                {pwSaving && <Loader2 size={14} className="animate-spin" />}
                {isAr ? 'حفظ' : 'Save'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

      </div>
    </AdminLayout>
  );
};

export default AdminProfile;