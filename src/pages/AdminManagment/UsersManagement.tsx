import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowLeft,
  Plus,
  Pencil,
  ShieldCheck,
  UserX,
  UserCheck,
  Search,
  Loader2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useLanguage } from "@/i18n/LanguageContext";
import { useAuth } from "@/auth/AuthContext";
import AdminLayout from '@/components/AdminLayout';

const BASE_URL = "";

type Role = "admin" | "manager" | "legal" | "researcher" | "citizen";

interface City {
  id: number;
  arabicName: string;
  englishName: string;
}

interface User {
  id: string;
  firstName: string;
  secondName: string;
  thirdName: string;
  lastName: string;
  userName: string;
  email: string;
  phone: string;
  accountStatus: number;
  birthDate: string;
  role: Role;
  cityId?: number;
}

interface UserForm {
  firstName: string;
  secondName: string;
  thirdName: string;
  lastName: string;
  email: string;
  phone: string;
  birthDate: string;
  userName: string;
  password: string;
  cityId: string;
  role: Role;
}

interface EditForm {
  firstName: string;
  secondName: string;
  thirdName: string;
  lastName: string;
  email: string;
  phone: string;
  cityId: string;
  accountStatus: string;
  resetPassword: boolean;
  newPassword: string;
}

interface NameSearch {
  firstName: string;
  secondName: string;
  thirdName: string;
  lastName: string;
}

interface UserCounts {
  admin: number;
  manager: number;
  legal: number;
  researcher: number;
  citizen: number;
}

const roleColors: Record<Role, string> = {
  admin: "bg-primary/10 text-primary border-primary/20",
  legal: "bg-accent/10 text-accent border-accent/20",
  manager: "bg-green-100 text-green-700 border-green-200",
  researcher: "bg-amber-100 text-amber-700 border-amber-200",
  citizen: "bg-blue-100 text-blue-700 border-blue-200",
};

const roleApiMap: Record<Role, string> = {
  admin: "ADMIN",
  manager: "MANAGER",
  legal: "LEGAL_TEAM_MEMBER",
  researcher: "FIELD_RESEARCHER",
  citizen: "CITIZEN",
};

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

const safeJson = async (res: Response): Promise<unknown | null> => {
  try {
    const text = await res.text();
    if (!text) return null;
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const getRecord = (value: unknown): Record<string, unknown> =>
  isRecord(value) ? value : {};

const getString = (record: Record<string, unknown>, keys: string[]) => {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string") return value;
    if (typeof value === "number") return String(value);
  }
  return "";
};

const getNumber = (record: Record<string, unknown>, keys: string[]) => {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "number") return value;
    if (
      typeof value === "string" &&
      value.trim() !== "" &&
      !Number.isNaN(Number(value))
    ) {
      return Number(value);
    }
  }
  return 0;
};

const normalize = (value: string) => value.trim().toLowerCase();

const mapRoleFromApi = (role: string): Role => {
  const upper = role.toUpperCase();

  if (upper === "ADMIN") return "admin";
  if (upper === "MANAGER") return "manager";
  if (upper === "LEGAL_TEAM_MEMBER" || upper === "LEGAL") return "legal";
  if (upper === "FIELD_RESEARCHER" || upper === "RESEARCHER") return "researcher";
  if (upper === "CITIZEN") return "citizen";

  return "legal";
};

const mapStatusFromApi = (status: unknown) => {
  if (status === "Active" || status === "ACTIVE" || status === "active") return 1;
  if (
    status === "Inactive" ||
    status === "INACTIVE" ||
    status === "Disabled" ||
    status === "DISABLED"
  )
    return 0;

  if (status === 0) return 1;
  if (status === 1) return 0;

  return 1;
};

const extractArray = (json: unknown): unknown[] => {
  if (Array.isArray(json)) return json;

  const root = getRecord(json);
  const data = root.data;

  if (Array.isArray(data)) return data;

  const dataRecord = getRecord(data);
  if (Array.isArray(dataRecord.items)) return dataRecord.items;
  if (Array.isArray(root.items)) return root.items;

  return [];
};

const extractSingle = (json: unknown): unknown => {
  const root = getRecord(json);
  const data = root.data;

  if (isRecord(data) && data.item) return data.item;
  if (data) return data;
  if (root.item) return root.item;

  return json;
};

const mapUser = (value: unknown): User => {
  const user = getRecord(value);

  return {
    id: getString(user, ["id", "userId", "Id", "UserId"]),
    firstName: getString(user, ["firstName", "FirstName"]),
    secondName: getString(user, ["secondName", "SecondName"]),
    thirdName: getString(user, ["thirdName", "ThirdName"]),
    lastName: getString(user, ["lastName", "LastName"]),
    userName: getString(user, ["userName", "username", "UserName"]),
    email: getString(user, ["email", "Email"]),
    phone: getString(user, ["phoneNumber", "PhoneNumber", "phone"]),
    accountStatus: mapStatusFromApi(user.accountStatus ?? user.AccountStatus),
    birthDate: getString(user, ["birthDate", "BirthDate"]),
    role: mapRoleFromApi(getString(user, ["role", "roleName", "RoleName"])),
    cityId: getNumber(user, ["cityId", "CityId"]) || undefined,
  };
};

const mapCity = (value: unknown): City => {
  const city = getRecord(value);

  return {
    id: getNumber(city, ["id", "cityId", "Id"]),
    arabicName: getString(city, ["arabicName", "ArabicName"]),
    englishName: getString(city, ["englishName", "EnglishName"]),
  };
};

const UsersManagement = () => {
  const { lang } = useLanguage();
  const { adminUser } = useAuth();
  const BackArrow = lang === "ar" ? ArrowRight : ArrowLeft;

  const [users, setUsers] = useState<User[]>([]);
  const [cities, setCities] = useState<City[]>([]);

  const [draftSearch, setDraftSearch] = useState<NameSearch>({
    firstName: "",
    secondName: "",
    thirdName: "",
    lastName: "",
  });

  const [appliedSearch, setAppliedSearch] = useState<NameSearch>({
    firstName: "",
    secondName: "",
    thirdName: "",
    lastName: "",
  });

  const [counts, setCounts] = useState<UserCounts>({
    admin: 0,
    manager: 0,
    legal: 0,
    researcher: 0,
    citizen: 0,
  });

  const [page, setPage] = useState(1);
  const [pageSize] = useState(8);
  const [totalPages, setTotalPages] = useState(1);

  const [loadingUsers, setLoadingUsers] = useState(true);
  const [addDialog, setAddDialog] = useState(false);
  const [editDialog, setEditDialog] = useState<User | null>(null);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [form, setForm] = useState<UserForm>({
    firstName: "",
    secondName: "",
    thirdName: "",
    lastName: "",
    email: "",
    phone: "",
    birthDate: "",
    userName: "",
    password: "",
    cityId: "",
    role: "legal",
  });

  const [editForm, setEditForm] = useState<EditForm>({
    firstName: "",
    secondName: "",
    thirdName: "",
    lastName: "",
    email: "",
    phone: "",
    cityId: "",
    accountStatus: "1",
    resetPassword: false,
    newPassword: "",
  });

  const roleLabels: Record<Role, string> = {
    admin: lang === "ar" ? "مدير النظام" : "Admin",
    legal: lang === "ar" ? "الفريق القانوني" : "Legal Team",
    manager: lang === "ar" ? "المدير" : "Manager",
    researcher: lang === "ar" ? "باحث ميداني" : "Field Researcher",
    citizen: lang === "ar" ? "مواطن" : "Citizen",
  };

  const authHeaders = {
    "Content-Type": "application/json",
    ...(adminUser?.token ? { Authorization: `Bearer ${adminUser.token}` } : {}),
  };

  const getFullName = (u: User) =>
    `${u.firstName} ${u.secondName} ${u.thirdName} ${u.lastName}`
      .replace(/\s+/g, " ")
      .trim();

  const getFormFullName = () =>
    `${form.firstName} ${form.secondName} ${form.thirdName} ${form.lastName}`
      .replace(/\s+/g, " ")
      .trim();

  const getEditFullName = () =>
    `${editForm.firstName} ${editForm.secondName} ${editForm.thirdName} ${editForm.lastName}`
      .replace(/\s+/g, " ")
      .trim();

  const buildUserQuery = () => {
    const params = new URLSearchParams();

    params.set("Page", String(page));
    params.set("PageSize", String(pageSize));

    if (appliedSearch.firstName.trim()) params.set("FirstName", appliedSearch.firstName.trim());
    if (appliedSearch.secondName.trim()) params.set("SecondName", appliedSearch.secondName.trim());
    if (appliedSearch.thirdName.trim()) params.set("ThirdName", appliedSearch.thirdName.trim());
    if (appliedSearch.lastName.trim()) params.set("LastName", appliedSearch.lastName.trim());

    return params.toString();
  };

  const fetchUsers = useCallback(async () => {
    setLoadingUsers(true);

    try {
      const res = await fetch(`${BASE_URL}/api/User?${buildUserQuery()}`, {
        headers: authHeaders,
      });

      const json = await safeJson(res);

      if (!res.ok || getRecord(json).success === false) {
        setUsers([]);
        setTotalPages(1);
        return;
      }

      const root = getRecord(json);
      const data = getRecord(root.data);

      const items = Array.isArray(data.items) ? data.items : extractArray(json);
      setUsers(items.map(mapUser));

      const pagination = getRecord(data.pagination);

      const totalItems = getNumber(pagination, ["totalItems"]);
      const apiPageSize = getNumber(pagination, ["pageSize"]) || pageSize;

      const calculatedTotalPages = Math.max(1, Math.ceil(totalItems / apiPageSize));

      setTotalPages(calculatedTotalPages);
    } catch {
      setError(lang === "ar" ? "تعذر تحميل المستخدمين" : "Failed to load users");
    } finally {
      setLoadingUsers(false);
    }
  }, [
    adminUser?.token,
    page,
    pageSize,
    appliedSearch.firstName,
    appliedSearch.secondName,
    appliedSearch.thirdName,
    appliedSearch.lastName,
    lang,
  ]);

  const fetchUserCounts = useCallback(async () => {
    try {
      const res = await fetch(`${BASE_URL}/api/User/UserCounts?t=${Date.now()}`, {
        method: "GET",
        headers: authHeaders,
        cache: "no-store",
      });

      const json = await safeJson(res);

      if (!res.ok || getRecord(json).success === false) return;

      const root = getRecord(json);
      const data = getRecord(root.data);

      setCounts({
        admin: getNumber(data, ["adminsCount"]),
        manager: getNumber(data, ["managersCount"]),
        legal: getNumber(data, ["legalTeamCount"]),
        researcher: getNumber(data, ["fieldResearchersCount"]),
        citizen: getNumber(data, ["citizensCount"]),
      });
    } catch {
      // ignore counts error
    }
  }, [adminUser?.token]);

  const fetchCities = useCallback(async () => {
    try {
      const res = await fetch(`${BASE_URL}/api/City`, {
        headers: authHeaders,
      });

      const json = await safeJson(res);

      if (!res.ok || getRecord(json).success === false) return;

      setCities(extractArray(json).map(mapCity));
    } catch {
      // ignore
    }
  }, [adminUser?.token]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    fetchCities();
    fetchUserCounts();
  }, [fetchCities, fetchUserCounts]);

  const resetForm = () => {
    setForm({
      firstName: "",
      secondName: "",
      thirdName: "",
      lastName: "",
      email: "",
      phone: "",
      birthDate: "",
      userName: "",
      password: "",
      cityId: "",
      role: "legal",
    });
    setError("");
    setFieldErrors({});
  };

  const getDuplicateMessage = (field: "fullName" | "email" | "phone" | "userName") => {
    const messages: Record<string, string> = {
      fullName: lang === "ar" ? "هذا الاسم الكامل موجود مسبقاً" : "Full name already exists",
      email: lang === "ar" ? "البريد الإلكتروني موجود مسبقاً" : "Email already exists",
      phone: lang === "ar" ? "رقم الهاتف موجود مسبقاً" : "Phone already exists",
      userName: lang === "ar" ? "اسم المستخدم موجود مسبقاً" : "Username already exists",
    };

    return messages[field];
  };

  const checkUserDuplicate = (
    field: "fullName" | "email" | "phone" | "userName",
    value: string,
    currentUserId?: string,
  ) => {
    if (!value.trim()) return "";

    const exists = users.some((user) => {
      if (currentUserId && user.id === currentUserId) return false;

      if (field === "fullName") return normalize(getFullName(user)) === normalize(value);
      if (field === "email") return normalize(user.email) === normalize(value);
      if (field === "phone") return normalize(user.phone) === normalize(value);
      if (field === "userName") return normalize(user.userName) === normalize(value);

      return false;
    });

    return exists ? getDuplicateMessage(field) : "";
  };

  const FieldError = ({ field }: { field: string }) =>
    fieldErrors[field] ? (
      <p className="text-xs text-destructive mt-1 text-right">⚠ {fieldErrors[field]}</p>
    ) : null;

  const getEmailFormatMessage = () =>
    lang === "ar" ? "صيغة البريد الإلكتروني غير صحيحة" : "Invalid email format";

  const getPasswordFormatMessage = () =>
    lang === "ar"
      ? "كلمة المرور يجب أن تكون 8 أحرف على الأقل وتحتوي حرف كبير، حرف صغير، رقم ورمز"
      : "Password must be at least 8 characters and include uppercase, lowercase, number and symbol";

  const validateAddUser = () => {
    const errors: Record<string, string> = {};

    const fullNameError = checkUserDuplicate("fullName", getFormFullName());
    const emailDuplicateError = checkUserDuplicate("email", form.email);
    const phoneError = checkUserDuplicate("phone", form.phone);
    const usernameError = checkUserDuplicate("userName", form.userName);

    if (fullNameError) errors.fullName = fullNameError;
    if (emailDuplicateError) errors.email = emailDuplicateError;
    if (phoneError) errors.phone = phoneError;
    if (usernameError) errors.userName = usernameError;

    if (form.email.trim() && !emailRegex.test(form.email.trim())) {
      errors.email = getEmailFormatMessage();
    }

    if (form.password.trim() && !passwordRegex.test(form.password.trim())) {
      errors.password = getPasswordFormatMessage();
    }

    setFieldErrors(errors);

    return Object.keys(errors).length === 0;
  };

  const validateEditUser = () => {
    if (!editDialog) return false;

    const errors: Record<string, string> = {};

    const fullNameError = checkUserDuplicate("fullName", getEditFullName(), editDialog.id);
    const emailDuplicateError = checkUserDuplicate("email", editForm.email, editDialog.id);
    const phoneError = checkUserDuplicate("phone", editForm.phone, editDialog.id);

    if (fullNameError) errors.editFullName = fullNameError;
    if (emailDuplicateError) errors.editEmail = emailDuplicateError;
    if (phoneError) errors.editPhone = phoneError;

    if (editForm.email.trim() && !emailRegex.test(editForm.email.trim())) {
      errors.editEmail = getEmailFormatMessage();
    }

    if (
      editForm.resetPassword &&
      editForm.newPassword.trim() &&
      !passwordRegex.test(editForm.newPassword.trim())
    ) {
      errors.editPassword = getPasswordFormatMessage();
    }

    setFieldErrors(errors);

    return Object.keys(errors).length === 0;
  };

  const handleSearch = () => {
    setPage(1);
    setAppliedSearch(draftSearch);
  };

  const clearSearch = () => {
    const empty = { firstName: "", secondName: "", thirdName: "", lastName: "" };
    setDraftSearch(empty);
    setAppliedSearch(empty);
    setPage(1);
  };

  const handleAdd = async () => {
    if (!form.firstName || !form.lastName || !form.email || !form.password || !form.userName) return;
    if (!validateAddUser()) return;

    setSaving(true);
    setError("");

    try {
      const res = await fetch(`${BASE_URL}/api/Auth/Register`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({
          FirstName: form.firstName,
          SecondName: form.secondName,
          ThirdName: form.thirdName,
          LastName: form.lastName,
          PhoneNumber: form.phone,
          UserName: form.userName,
          BirthDate: form.birthDate,
          CityId: form.cityId ? Number(form.cityId) : null,
          Email: form.email,
          Password: form.password,
          RoleName: roleApiMap[form.role],
        }),
      });

      const json = await safeJson(res);

      if (!res.ok || getRecord(json).success === false) {
        const root = getRecord(json);
        const errorData = getRecord(root.error);

        setError(
          getString(errorData, ["message", "Message"]) ||
            getString(root, ["message", "Message"]) ||
            (lang === "ar" ? "فشل إضافة المستخدم" : "Failed to add user"),
        );
        return;
      }

      const returnedUser = mapUser(extractSingle(json));
      const createdUser: User = {
        id: returnedUser.id,
        firstName: returnedUser.firstName || form.firstName,
        secondName: returnedUser.secondName || form.secondName,
        thirdName: returnedUser.thirdName || form.thirdName,
        lastName: returnedUser.lastName || form.lastName,
        userName: returnedUser.userName || form.userName,
        email: returnedUser.email || form.email,
        phone: returnedUser.phone || form.phone,
        accountStatus: returnedUser.accountStatus || 1,
        birthDate: returnedUser.birthDate || form.birthDate,
        role: returnedUser.role || form.role,
        cityId: returnedUser.cityId || (form.cityId ? Number(form.cityId) : undefined),
      };

      if (createdUser.id) {
        setUsers((prev) => [createdUser, ...prev]);
        setCounts((prev) => ({
          ...prev,
          [createdUser.role]: prev[createdUser.role] + 1,
        }));
      }

      setAddDialog(false);
      resetForm();
    } catch {
      setError(lang === "ar" ? "تعذر الاتصال بالخادم" : "Server connection failed");
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (user: User) => {
    setEditDialog(user);
    setEditForm({
      firstName: user.firstName,
      secondName: user.secondName,
      thirdName: user.thirdName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone,
      cityId: String(user.cityId || ""),
      accountStatus: String(user.accountStatus),
      resetPassword: false,
      newPassword: "",
    });
    setError("");
    setFieldErrors({});
  };

  const handleEdit = async () => {
    if (!editDialog) return;
    if (!validateEditUser()) return;

    setSaving(true);
    setError("");

    try {
      const body: Record<string, unknown> = {
        FirstName: editForm.firstName,
        SecondName: editForm.secondName,
        ThirdName: editForm.thirdName,
        LastName: editForm.lastName,
        PhoneNumber: editForm.phone,
        Email: editForm.email,
        CityId: editForm.cityId ? Number(editForm.cityId) : editDialog.cityId ?? 0,
        resetPassword: editForm.resetPassword,
      };

      if (editForm.resetPassword && editForm.newPassword) body.Password = editForm.newPassword;

      const res = await fetch(`${BASE_URL}/api/User/${editDialog.id}`, {
        method: "PUT",
        headers: authHeaders,
        body: JSON.stringify(body),
      });

      const json = await safeJson(res);

      if (!res.ok || getRecord(json).success === false) {
        const root = getRecord(json);
        const errorData = getRecord(root.error);

        setError(
          getString(errorData, ["message", "Message"]) ||
            getString(root, ["message", "Message"]) ||
            (lang === "ar" ? "فشل تحديث المستخدم" : "Failed to update user"),
        );
        return;
      }

      let updatedUser: User = {
        ...editDialog,
        firstName: editForm.firstName,
        secondName: editForm.secondName,
        thirdName: editForm.thirdName,
        lastName: editForm.lastName,
        email: editForm.email,
        phone: editForm.phone,
        cityId: editForm.cityId ? Number(editForm.cityId) : undefined,
      };

      const returnedUser = mapUser(extractSingle(json));
      if (returnedUser.id) {
        updatedUser = { ...updatedUser, ...returnedUser };
      }

      setUsers((prev) => prev.map((u) => (u.id === editDialog.id ? updatedUser : u)));

      setEditDialog(null);
    } catch {
      setError(lang === "ar" ? "تعذر الاتصال بالخادم" : "Server connection failed");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (user: User) => {
    if (togglingId) return;

    const uiNewStatus = user.accountStatus === 1 ? 0 : 1;
    const apiStatus = user.accountStatus === 1 ? 1 : 0;

    setTogglingId(user.id);

    setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, accountStatus: uiNewStatus } : u)));

    try {
      const res = await fetch(`${BASE_URL}/api/User/AccountStatus/${user.id}`, {
        method: "PATCH",
        headers: authHeaders,
        body: JSON.stringify({ Status: apiStatus }),
      });

      const json = await safeJson(res);

      if (!res.ok || getRecord(json).success === false) {
        setUsers((prev) =>
          prev.map((u) => (u.id === user.id ? { ...u, accountStatus: user.accountStatus } : u)),
        );

        const root = getRecord(json);
        const errorData = getRecord(root.error);

        setError(
          getString(errorData, ["message", "Message"]) ||
            getString(root, ["message", "Message"]) ||
            (lang === "ar" ? "فشل تغيير حالة الحساب" : "Failed to change account status"),
        );

        return;
      }

      setCounts((prev) => ({
        ...prev,
        [user.role]: Math.max(0, prev[user.role] + (uiNewStatus === 1 ? 1 : -1)),
      }));
    } catch {
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, accountStatus: user.accountStatus } : u)),
      );

      setError(lang === "ar" ? "تعذر الاتصال بالخادم" : "Server connection failed");
    } finally {
      setTogglingId(null);
    }
  };

  const inputClass =
    "w-full px-3 py-2 rounded-lg border border-input bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring";

  const CitySelect = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={inputClass}>
      <option value="">{lang === "ar" ? "اختر المدينة..." : "Select city..."}</option>
      {cities.map((c) => (
        <option key={c.id} value={String(c.id)}>
          {lang === "ar" ? c.arabicName : c.englishName}
        </option>
      ))}
    </select>
  );

  const renderCount = (role: Role) => counts[role];

  return (
    <AdminLayout title={lang === 'ar' ? 'إدارة المستخدمين' : 'Users Management'}>

      <div>
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-1 mb-6">
          {(["admin", "manager", "legal", "researcher", "citizen"] as Role[]).map((role) => (
            <div key={role} className="glass-card p-4 flex items-center gap-3">
              <ShieldCheck
                size={20}
                className={(roleColors[role] ?? "bg-muted text-muted-foreground border-border").split(" ")[1]}
              />
              <div>
                <p className="text-xl font-bold text-foreground">{renderCount(role)}</p>
                <p className="text-xs text-muted-foreground">{roleLabels[role]}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="glass-card p-4 mb-6">
          <div className="flex items-center gap-2 mb-3">
            <Search size={16} className="text-muted-foreground" />
            <h2 className="font-semibold text-foreground">{lang === "ar" ? "البحث حسب الاسم" : "Search by name"}</h2>
          </div>

          <div
            className="flex flex-wrap items-center gap-3"
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSearch();
            }}
          >
            <Input
              placeholder={lang === "ar" ? "الاسم الأول" : "First name"}
              value={draftSearch.firstName}
              onChange={(e) => setDraftSearch((p) => ({ ...p, firstName: e.target.value }))}
              className="text-right flex-1 min-w-[120px]"
            />
            <Input
              placeholder={lang === "ar" ? "اسم الأب" : "Second name"}
              value={draftSearch.secondName}
              onChange={(e) => setDraftSearch((p) => ({ ...p, secondName: e.target.value }))}
              className="text-right flex-1 min-w-[120px]"
            />
            <Input
              placeholder={lang === "ar" ? "اسم الجد" : "Third name"}
              value={draftSearch.thirdName}
              onChange={(e) => setDraftSearch((p) => ({ ...p, thirdName: e.target.value }))}
              className="text-right flex-1 min-w-[120px]"
            />
            <Input
              placeholder={lang === "ar" ? "اسم العائلة" : "Last name"}
              value={draftSearch.lastName}
              onChange={(e) => setDraftSearch((p) => ({ ...p, lastName: e.target.value }))}
              className="text-right flex-1 min-w-[120px]"
            />
            <Button variant="outline" onClick={clearSearch} className="shrink-0">
              {lang === "ar" ? "مسح" : "Clear"}
            </Button>
            <Button onClick={handleSearch} className="shrink-0">
              {lang === "ar" ? "بحث" : "Search"}
            </Button>
          </div>
        </div>

        <div className="flex justify-end mb-6">
          <Button
            onClick={() => {
              resetForm();
              setAddDialog(true);
            }}
            className="gap-1"
          >
            <Plus size={16} />
            {lang === "ar" ? "إضافة مستخدم" : "Add User"}
          </Button>
        </div>

        <div className="glass-card overflow-hidden">
          {loadingUsers ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 size={28} className="animate-spin text-muted-foreground" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">{lang === "ar" ? "الاسم الكامل" : "Full Name"}</TableHead>
                  <TableHead className="text-right">{lang === "ar" ? "اسم المستخدم" : "Username"}</TableHead>
                  <TableHead className="text-right">{lang === "ar" ? "البريد الإلكتروني" : "Email"}</TableHead>
                  <TableHead className="text-right">{lang === "ar" ? "الهاتف" : "Phone"}</TableHead>
                  <TableHead className="text-right">{lang === "ar" ? "الدور" : "Role"}</TableHead>
                  <TableHead className="text-right">{lang === "ar" ? "الحالة" : "Status"}</TableHead>
                  <TableHead className="text-right">{lang === "ar" ? "الإجراءات" : "Actions"}</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {users.map((user) => (
                  <TableRow key={user.id} className={user.accountStatus === 0 ? "opacity-50" : ""}>
                    <TableCell className="font-medium text-right">{getFullName(user)}</TableCell>
                    <TableCell className="text-right text-muted-foreground text-sm">{user.userName || "-"}</TableCell>
                    <TableCell className="text-right text-muted-foreground text-sm">{user.email}</TableCell>
                    <TableCell className="text-right text-muted-foreground text-sm">{user.phone}</TableCell>
                    <TableCell className="text-right">
                      <Badge variant="outline" className={roleColors[user.role]}>
                        {roleLabels[user.role]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge
                        variant="outline"
                        className={
                          user.accountStatus === 1
                            ? "bg-green-100 text-green-700 border-green-200"
                            : "bg-muted text-muted-foreground"
                        }
                      >
                        {user.accountStatus === 1 ? (lang === "ar" ? "نشط" : "Active") : lang === "ar" ? "معطل" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex gap-1 justify-end">
                        <Button size="sm" variant="ghost" onClick={() => openEdit(user)}>
                          <Pencil size={14} />
                        </Button>

                        <Button size="sm" variant="ghost" onClick={() => toggleActive(user)} disabled={togglingId === user.id}>
                          {togglingId === user.id ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : user.accountStatus === 1 ? (
                            <UserX size={14} />
                          ) : (
                            <UserCheck size={14} />
                          )}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {!loadingUsers && users.length === 0 && (
            <p className="text-center text-muted-foreground py-10">{lang === "ar" ? "لا يوجد مستخدمون" : "No users found"}</p>
          )}
        </div>

        <div className="flex items-center justify-center gap-3 mt-6">
          <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}>
            {lang === "ar" ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </Button>

          <span className="text-sm text-muted-foreground">
            {lang === "ar" ? `صفحة ${page} من ${totalPages}` : `Page ${page} of ${totalPages}`}
          </span>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
          >
            {lang === "ar" ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
          </Button>
        </div>
      </div>

      <Dialog
        open={addDialog}
        onOpenChange={(v) => {
          if (!v) {
            setAddDialog(false);
            resetForm();
          }
        }}
      >
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-right">{lang === "ar" ? "إضافة مستخدم جديد" : "Add New User"}</DialogTitle>
            <DialogDescription className="text-right text-muted-foreground">
              {lang === "ar" ? "أدخل بيانات المستخدم الجديد" : "Enter new user details"}
            </DialogDescription>
          </DialogHeader>

          {error && (
            <div className="bg-destructive/10 border border-destructive/30 text-destructive rounded-lg p-3 text-sm text-right">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-right block mb-1">{lang === "ar" ? "الاسم الأول *" : "First Name *"}</label>
                <input
                  value={form.firstName}
                  onChange={(e) => setForm((p) => ({ ...p, firstName: e.target.value }))}
                  className={fieldErrors.fullName ? `${inputClass} border-destructive` : inputClass}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-right block mb-1">{lang === "ar" ? "اسم الأب *" : "Second Name *"}</label>
                <input
                  value={form.secondName}
                  onChange={(e) => setForm((p) => ({ ...p, secondName: e.target.value }))}
                  className={fieldErrors.fullName ? `${inputClass} border-destructive` : inputClass}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-right block mb-1">{lang === "ar" ? "اسم الجد" : "Third Name"}</label>
                <input
                  value={form.thirdName}
                  onChange={(e) => setForm((p) => ({ ...p, thirdName: e.target.value }))}
                  className={fieldErrors.fullName ? `${inputClass} border-destructive` : inputClass}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-right block mb-1">{lang === "ar" ? "اسم العائلة *" : "Last Name *"}</label>
                <input
                  value={form.lastName}
                  onChange={(e) => setForm((p) => ({ ...p, lastName: e.target.value }))}
                  className={fieldErrors.fullName ? `${inputClass} border-destructive` : inputClass}
                />
              </div>
            </div>

            <FieldError field="fullName" />

            <div>
              <label className="text-xs font-medium text-right block mb-1">{lang === "ar" ? "اسم المستخدم *" : "Username *"}</label>
              <input
                value={form.userName}
                onChange={(e) => {
                  const value = e.target.value;
                  setForm((p) => ({ ...p, userName: value }));
                  setFieldErrors((p) => ({
                    ...p,
                    userName: checkUserDuplicate("userName", value),
                  }));
                }}
                className={fieldErrors.userName ? `${inputClass} border-destructive` : inputClass}
              />
              <FieldError field="userName" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-right block mb-1">{lang === "ar" ? "البريد الإلكتروني *" : "Email *"}</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => {
                    const value = e.target.value;
                    setForm((p) => ({ ...p, email: value }));
                    setFieldErrors((p) => ({
                      ...p,
                      email: value && !emailRegex.test(value) ? getEmailFormatMessage() : checkUserDuplicate("email", value),
                    }));
                  }}
                  className={fieldErrors.email ? `${inputClass} border-destructive` : inputClass}
                />
                <FieldError field="email" />
              </div>

              <div>
                <label className="text-xs font-medium text-right block mb-1">{lang === "ar" ? "الهاتف" : "Phone"}</label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => {
                    const value = e.target.value;
                    setForm((p) => ({ ...p, phone: value }));
                    setFieldErrors((p) => ({
                      ...p,
                      phone: checkUserDuplicate("phone", value),
                    }));
                  }}
                  className={fieldErrors.phone ? `${inputClass} border-destructive` : inputClass}
                />
                <FieldError field="phone" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-right block mb-1">{lang === "ar" ? "تاريخ الميلاد" : "Birth Date"}</label>
                <input type="date" value={form.birthDate} onChange={(e) => setForm((p) => ({ ...p, birthDate: e.target.value }))} className={inputClass} />
              </div>

              <div>
                <label className="text-xs font-medium text-right block mb-1">{lang === "ar" ? "المدينة" : "City"}</label>
                <CitySelect value={form.cityId} onChange={(v) => setForm((p) => ({ ...p, cityId: v }))} />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-right block mb-1">{lang === "ar" ? "كلمة المرور *" : "Password *"}</label>
              <input
                type="password"
                name="new-user-password"
                value={form.password}
                onChange={(e) => {
                  const value = e.target.value;
                  setForm((p) => ({ ...p, password: value }));
                  setFieldErrors((p) => ({
                    ...p,
                    password: value && !passwordRegex.test(value) ? getPasswordFormatMessage() : "",
                  }));
                }}
                autoComplete="new-password"
                className={fieldErrors.password ? `${inputClass} border-destructive` : inputClass}
                placeholder="••••••••"
              />
              <FieldError field="password" />
            </div>

            <div>
              <label className="text-xs font-medium text-right block mb-1">{lang === "ar" ? "الدور *" : "Role *"}</label>
              <Select value={form.role} onValueChange={(v) => setForm((p) => ({ ...p, role: v as Role }))}>
                <SelectTrigger className="text-right">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">{lang === "ar" ? "مدير النظام" : "Admin"}</SelectItem>
                  <SelectItem value="manager">{lang === "ar" ? "المدير" : "Manager"}</SelectItem>
                  <SelectItem value="legal">{lang === "ar" ? "الفريق القانوني" : "Legal Team"}</SelectItem>
                  <SelectItem value="researcher">{lang === "ar" ? "باحث ميداني" : "Field Researcher"}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => { setAddDialog(false); resetForm(); }} disabled={saving}>
              {lang === "ar" ? "إلغاء" : "Cancel"}
            </Button>

            <Button
              onClick={handleAdd}
              disabled={!form.firstName || !form.lastName || !form.email || !form.password || !form.userName || saving}
            >
              {saving && <Loader2 size={14} className="animate-spin mr-1" />}
              {lang === "ar" ? "إضافة" : "Add"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!editDialog}
        onOpenChange={(v) => {
          if (!v) {
            setEditDialog(null);
            setError("");
            setFieldErrors({});
          }
        }}
      >
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-right">{lang === "ar" ? "تعديل المستخدم" : "Edit User"}</DialogTitle>
            <DialogDescription className="text-right text-muted-foreground">
              {editDialog ? getFullName(editDialog) : ""}
            </DialogDescription>
          </DialogHeader>

          {error && (
            <div className="bg-destructive/10 border border-destructive/30 text-destructive rounded-lg p-3 text-sm text-right">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-right block mb-1">{lang === "ar" ? "الاسم الأول" : "First Name"}</label>
                <input
                  value={editForm.firstName}
                  onChange={(e) => setEditForm((p) => ({ ...p, firstName: e.target.value }))}
                  className={fieldErrors.editFullName ? `${inputClass} border-destructive` : inputClass}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-right block mb-1">{lang === "ar" ? "اسم الأب" : "Second Name"}</label>
                <input
                  value={editForm.secondName}
                  onChange={(e) => setEditForm((p) => ({ ...p, secondName: e.target.value }))}
                  className={fieldErrors.editFullName ? `${inputClass} border-destructive` : inputClass}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-right block mb-1">{lang === "ar" ? "اسم الجد" : "Third Name"}</label>
                <input
                  value={editForm.thirdName}
                  onChange={(e) => setEditForm((p) => ({ ...p, thirdName: e.target.value }))}
                  className={fieldErrors.editFullName ? `${inputClass} border-destructive` : inputClass}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-right block mb-1">{lang === "ar" ? "اسم العائلة" : "Last Name"}</label>
                <input
                  value={editForm.lastName}
                  onChange={(e) => setEditForm((p) => ({ ...p, lastName: e.target.value }))}
                  className={fieldErrors.editFullName ? `${inputClass} border-destructive` : inputClass}
                />
              </div>
            </div>

            <FieldError field="editFullName" />

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-right block mb-1">{lang === "ar" ? "البريد الإلكتروني" : "Email"}</label>
                <input
                  type="email"
                  value={editForm.email}
                  onChange={(e) => {
                    const value = e.target.value;
                    setEditForm((p) => ({ ...p, email: value }));
                    setFieldErrors((p) => ({
                      ...p,
                      editEmail: value && !emailRegex.test(value) ? getEmailFormatMessage() : checkUserDuplicate("email", value, editDialog?.id),
                    }));
                  }}
                  className={fieldErrors.editEmail ? `${inputClass} border-destructive` : inputClass}
                />
                <FieldError field="editEmail" />
              </div>

              <div>
                <label className="text-xs font-medium text-right block mb-1">{lang === "ar" ? "الهاتف" : "Phone"}</label>
                <input
                  type="tel"
                  value={editForm.phone}
                  onChange={(e) => {
                    const value = e.target.value;
                    setEditForm((p) => ({ ...p, phone: value }));
                    setFieldErrors((p) => ({
                      ...p,
                      editPhone: checkUserDuplicate("phone", value, editDialog?.id),
                    }));
                  }}
                  className={fieldErrors.editPhone ? `${inputClass} border-destructive` : inputClass}
                />
                <FieldError field="editPhone" />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3">
              <div>
                <label className="text-xs font-medium text-right block mb-1">{lang === "ar" ? "المدينة" : "City"}</label>
                <CitySelect value={editForm.cityId} onChange={(v) => setEditForm((p) => ({ ...p, cityId: v }))} />
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-lg border border-border bg-muted/30">
              <input
                type="checkbox"
                id="resetPassword"
                checked={editForm.resetPassword}
                onChange={(e) => {
                  setEditForm((p) => ({
                    ...p,
                    resetPassword: e.target.checked,
                    newPassword: "",
                  }));
                  setFieldErrors((p) => ({ ...p, editPassword: "" }));
                }}
                className="w-4 h-4 accent-accent cursor-pointer"
              />
              <label htmlFor="resetPassword" className="text-sm font-medium text-foreground cursor-pointer">
                {lang === "ar" ? "تغيير كلمة المرور" : "Reset Password"}
              </label>
            </div>

            {editForm.resetPassword && (
              <div>
                <label className="text-xs font-medium text-right block mb-1">
                  {lang === "ar" ? "كلمة المرور الجديدة *" : "New Password *"}
                </label>
                <input
                  type="password"
                  name="edit-user-new-password"
                  value={editForm.newPassword}
                  onChange={(e) => {
                    const value = e.target.value;
                    setEditForm((p) => ({ ...p, newPassword: value }));
                    setFieldErrors((p) => ({
                      ...p,
                      editPassword: value && !passwordRegex.test(value) ? getPasswordFormatMessage() : "",
                    }));
                  }}
                  autoComplete="new-password"
                  className={fieldErrors.editPassword ? `${inputClass} border-destructive` : inputClass}
                  placeholder="••••••••"
                />
                <FieldError field="editPassword" />
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setEditDialog(null);
                setError("");
                setFieldErrors({});
              }}
              disabled={saving}
            >
              {lang === "ar" ? "إلغاء" : "Cancel"}
            </Button>

            <Button onClick={handleEdit} disabled={saving || (editForm.resetPassword && !editForm.newPassword)}>
              {saving && <Loader2 size={14} className="animate-spin mr-1" />}
              {lang === "ar" ? "حفظ" : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default UsersManagement;