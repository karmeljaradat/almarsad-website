import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  MapPin,
  Search,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/auth/AuthContext';
import AdminLayout from '@/components/AdminLayout';

const BASE_URL = '';

interface City {
  id: number;
  arabicName: string;
  englishName: string;
}

interface CityForm {
  id?: number;
  arabicName: string;
  englishName: string;
}

const safeJson = async (res: Response): Promise<unknown | null> => {
  try {
    const text = await res.text();
    if (!text) return null;
    return JSON.parse(text);
  } catch {
    return null;
  }
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const getRecord = (value: unknown): Record<string, unknown> =>
  isRecord(value) ? value : {};

const getString = (record: Record<string, unknown>, keys: string[]) => {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string') return value;
    if (typeof value === 'number') return String(value);
  }
  return '';
};

const getNumber = (record: Record<string, unknown>, keys: string[]) => {
  for (const key of keys) {
    const value = record[key];

    if (typeof value === 'number') return value;

    if (
      typeof value === 'string' &&
      value.trim() !== '' &&
      !Number.isNaN(Number(value))
    ) {
      return Number(value);
    }
  }

  return 0;
};

const extractArray = (json: unknown): unknown[] => {
  if (Array.isArray(json)) return json;

  const root = getRecord(json);
  const data = root.data || root.Data;

  if (Array.isArray(data)) return data;

  const dataRecord = getRecord(data);

  if (Array.isArray(dataRecord.items)) return dataRecord.items;
  if (Array.isArray(dataRecord.Items)) return dataRecord.Items;
  if (Array.isArray(root.items)) return root.items;
  if (Array.isArray(root.Items)) return root.Items;

  return [];
};

const mapCity = (value: unknown): City => {
  const city = getRecord(value);

  return {
    id: getNumber(city, ['id', 'cityId', 'Id', 'CityId']),
    arabicName: getString(city, ['arabicName', 'ArabicName']),
    englishName: getString(city, ['englishName', 'EnglishName']),
  };
};

const getApiError = (json: unknown) => {
  const root = getRecord(json);
  const errorData = getRecord(root.error || root.Error);

  return {
    code: getString(errorData, ['code', 'Code']),
    message:
      getString(errorData, ['message', 'Message']) ||
      getString(root, ['message', 'Message']),
  };
};

const normalize = (value: string) => value.trim().toLowerCase();

const CityManagement = () => {
  const { lang } = useLanguage();
  const { adminUser } = useAuth();
  const BackArrow = lang === 'ar' ? ArrowRight : ArrowLeft;

  const [cities, setCities] = useState<City[]>([]);
  const [cityCount, setCityCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const [draftSearch, setDraftSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');

  const [editDialog, setEditDialog] = useState<CityForm | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const authHeaders = {
    'Content-Type': 'application/json',
    ...(adminUser?.token ? { Authorization: `Bearer ${adminUser.token}` } : {}),
  };

  const authOnlyHeaders = {
    ...(adminUser?.token ? { Authorization: `Bearer ${adminUser.token}` } : {}),
  };

  const isCityLinkedToUsersError = (message: string) => {
    const msg = message.toLowerCase();

    return (
      msg.includes('city') &&
      msg.includes('appuser') &&
      (msg.includes('not nullable') ||
        msg.includes('relationship') ||
        msg.includes('foreign key') ||
        msg.includes('severed') ||
        msg.includes('required'))
    );
  };

  const getDeleteCityErrorMessage = (
    status: number,
    code: string,
    message: string,
  ) => {
    if (message?.toLowerCase().includes('related resource is in use')) {
  return lang === 'ar'
    ? 'لا يمكن حذف المدينة لأنها مستخدمة داخل النظام.'
    : 'Cannot delete city because it is used in the system.';
}

    if (message) return message;

    if (status === 409 || code === 'CONFLICT') {
      return lang === 'ar'
        ? 'حدث تعارض أثناء حذف المدينة.'
        : 'A conflict occurred while deleting the city.';
    }

    return lang === 'ar' ? 'فشل حذف المدينة' : 'Failed to delete city';
  };

  const fetchCityCount = useCallback(async () => {
    try {
      const res = await fetch(`${BASE_URL}/api/City/Count`, {
        headers: authOnlyHeaders,
      });

      const json = await safeJson(res);

      if (!res.ok || getRecord(json).success === false) {
        setCityCount(0);
        return;
      }

      const root = getRecord(json);
      const data = root.data || root.Data;

      const count =
        typeof data === 'number'
          ? data
          : getNumber(getRecord(data || root), [
              'count',
              'Count',
              'total',
              'Total',
              'citiesCount',
              'CitiesCount',
              'cityCount',
              'CityCount',
            ]);

      setCityCount(count);
    } catch {
      setCityCount(0);
    }
  }, [adminUser?.token]);

  const fetchCities = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const params = new URLSearchParams();

      if (appliedSearch.trim()) {
        params.set('Search', appliedSearch.trim());
      }

      const url = params.toString()
        ? `${BASE_URL}/api/City?${params.toString()}`
        : `${BASE_URL}/api/City`;

      const res = await fetch(url, {
        headers: authOnlyHeaders,
      });

      const json = await safeJson(res);

      if (!res.ok || getRecord(json).success === false) {
        const { message } = getApiError(json);

        setCities([]);
        setError(
          message ||
            (lang === 'ar'
              ? 'حدث خطأ أثناء تحميل المدن.'
              : 'An error occurred while loading cities.'),
        );
        return;
      }

      setCities(
        extractArray(json)
          .map(mapCity)
          .filter((city) => city.id !== 0),
      );
    } catch {
      setCities([]);
      setError(lang === 'ar' ? 'تعذر الاتصال بالخادم' : 'Server connection failed');
    } finally {
      setLoading(false);
    }
  }, [adminUser?.token, appliedSearch, lang]);

  useEffect(() => {
    fetchCities();
  }, [fetchCities]);

  useEffect(() => {
    fetchCityCount();
  }, [fetchCityCount]);

  const checkCityDuplicate = (
    field: 'arabicName' | 'englishName',
    value: string,
    currentCityId?: number,
  ) => {
    if (!value.trim()) return '';

    const exists = cities.some((city) => {
      if (currentCityId && city.id === currentCityId) return false;

      if (field === 'arabicName') {
        return normalize(city.arabicName) === normalize(value);
      }

      return normalize(city.englishName) === normalize(value);
    });

    return exists
      ? lang === 'ar'
        ? 'هذه المدينة موجودة مسبقاً'
        : 'This city already exists'
      : '';
  };

  const validateCity = () => {
    if (!editDialog) return false;

    const errors: Record<string, string> = {};

    if (!editDialog.arabicName.trim()) {
      errors.arabicName =
        lang === 'ar' ? 'اسم المدينة بالعربية مطلوب' : 'Arabic name is required';
    }

    if (!editDialog.englishName.trim()) {
      errors.englishName =
        lang === 'ar'
          ? 'اسم المدينة بالإنجليزية مطلوب'
          : 'English name is required';
    }

    const arabicError = checkCityDuplicate(
      'arabicName',
      editDialog.arabicName,
      editDialog.id,
    );

    const englishError = checkCityDuplicate(
      'englishName',
      editDialog.englishName,
      editDialog.id,
    );

    if (arabicError) errors.arabicName = arabicError;
    if (englishError) errors.englishName = englishError;

    setFieldErrors(errors);

    return Object.keys(errors).length === 0;
  };

  const openNew = () => {
    setEditDialog({ arabicName: '', englishName: '' });
    setIsNew(true);
    setError('');
    setFieldErrors({});
  };

  const openEdit = (city: City) => {
    setEditDialog({
      id: city.id,
      arabicName: city.arabicName,
      englishName: city.englishName,
    });

    setIsNew(false);
    setError('');
    setFieldErrors({});
  };

  const handleSearch = () => {
    setAppliedSearch(draftSearch);
  };

  const clearSearch = () => {
    setDraftSearch('');
    setAppliedSearch('');
  };

  const save = async () => {
  if (!editDialog) return;
  if (!validateCity()) return;

  setSaving(true);
  setError('');

  try {
    const url = isNew
      ? `${BASE_URL}/api/City`
      : `${BASE_URL}/api/City/${editDialog.id}`;

    const cityPayload = {
      ArabicName: editDialog.arabicName.trim(),
      EnglishName: editDialog.englishName.trim(),
    };

    const res = await fetch(url, {
      method: isNew ? 'POST' : 'PUT',
      headers: authHeaders,
      body: JSON.stringify(cityPayload),
    });

    const json = await safeJson(res);

    if (!res.ok || getRecord(json).success === false) {
      const { code, message } = getApiError(json);

      if (code === 'DUPLICATE_RESOURCE') {
        setFieldErrors({
          arabicName:
            lang === 'ar' ? 'هذه المدينة موجودة مسبقاً' : 'This city already exists',
          englishName:
            lang === 'ar' ? 'هذه المدينة موجودة مسبقاً' : 'This city already exists',
        });
        return;
      }

      setError(
        message ||
          (lang === 'ar'
            ? 'حدث خطأ أثناء حفظ المدينة.'
            : 'An error occurred while saving the city.'),
      );
      return;
    }

    if (isNew) {
      const savedCity = mapCity(getRecord(json).data || getRecord(json).Data);

      if (savedCity.id !== 0) {
        setCities((prev) => [savedCity, ...prev]);
        setCityCount((prev) => prev + 1);
      } else {
        await fetchCities();
        await fetchCityCount();
      }
    } else {
      setCities((prev) =>
        prev.map((city) =>
          city.id === editDialog.id
            ? {
                ...city,
                arabicName: cityPayload.ArabicName,
                englishName: cityPayload.EnglishName,
              }
            : city,
        ),
      );
    }

    setEditDialog(null);
    setFieldErrors({});
  } catch {
    setError(lang === 'ar' ? 'تعذر الاتصال بالخادم' : 'Server connection failed');
  } finally {
    setSaving(false);
  }
};

  const remove = async (id: number) => {
  setDeleting(true);
  setError('');

  try {
    const res = await fetch(`${BASE_URL}/api/City/${id}`, {
      method: 'DELETE',
      headers: authOnlyHeaders,
    });

    const json = await safeJson(res);

    if (!res.ok || getRecord(json).success === false) {
      const { code, message } = getApiError(json);

      setError(getDeleteCityErrorMessage(res.status, code, message));
      return;
    }

    setCities((prev) => prev.filter((city) => city.id !== id));
    setCityCount((prev) => Math.max(0, prev - 1));
    setDeleteConfirm(null);
  } catch {
    setError(lang === 'ar' ? 'تعذر الاتصال بالخادم' : 'Server connection failed');
  } finally {
    setDeleting(false);
  }
};

  const inputErrorClass =
    'w-full px-3 py-2 rounded-lg border border-destructive bg-background text-sm focus:outline-none focus:ring-2 focus:ring-destructive/50';

  const FieldError = ({ field }: { field: string }) =>
    fieldErrors[field] ? (
      <p className="text-xs text-destructive mt-1 text-right">
        ⚠ {fieldErrors[field]}
      </p>
    ) : null;

  return (
    <AdminLayout title={lang === 'ar' ? 'إدارة المدن' : 'City Management'}>

      <div>
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="glass-card p-4 text-center">
            <p className="text-2xl font-black text-foreground">{cityCount}</p>
            <p className="text-xs text-muted-foreground mt-1">
              {lang === 'ar' ? 'إجمالي المدن' : 'Total Cities'}
            </p>
          </div>

          <div className="glass-card p-4 text-center">
            <p className="text-2xl font-black text-accent">{cities.length}</p>
            <p className="text-xs text-muted-foreground mt-1">
              {lang === 'ar' ? 'نتائج البحث' : 'Search Results'}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-6">
          <div
            className="relative flex-1 w-full"
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSearch();
            }}
          >
            <Search
              size={16}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />

            <Input
              placeholder={lang === 'ar' ? 'بحث باسم المدينة...' : 'Search by city name...'}
              value={draftSearch}
              onChange={(e) => setDraftSearch(e.target.value)}
              className="pr-9"
            />
          </div>

          <div className="flex gap-2">
            <Button variant="outline" onClick={clearSearch}>
              {lang === 'ar' ? 'مسح' : 'Clear'}
            </Button>

            <Button onClick={handleSearch}>
              {lang === 'ar' ? 'بحث' : 'Search'}
            </Button>

            <Button onClick={openNew} className="gap-1 shrink-0">
              <Plus size={16} />
              {lang === 'ar' ? 'إضافة مدينة' : 'Add City'}
            </Button>
          </div>
        </div>

        <div className="glass-card overflow-hidden">
          {error && (
            <div className="m-4 bg-destructive/10 border border-destructive/30 text-destructive rounded-lg p-3 text-sm text-right">
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 size={28} className="animate-spin text-accent" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">#</TableHead>
                  <TableHead className="text-right">
                    {lang === 'ar' ? 'الاسم بالعربية' : 'Arabic Name'}
                  </TableHead>
                  <TableHead className="text-right">
                    {lang === 'ar' ? 'الاسم بالإنجليزية' : 'English Name'}
                  </TableHead>
                  <TableHead className="text-right">
                    {lang === 'ar' ? 'الإجراءات' : 'Actions'}
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {cities.map((city, idx) => (
                  <TableRow key={city.id}>
                    <TableCell className="text-right text-muted-foreground text-sm">
                      {idx + 1}
                    </TableCell>

                    <TableCell className="font-medium text-right">
                      {city.arabicName}
                    </TableCell>

                    <TableCell className="text-right text-muted-foreground">
                      {city.englishName}
                    </TableCell>

                    <TableCell className="text-right">
                      <div className="flex gap-1 justify-end">
                        <Button size="sm" variant="ghost" onClick={() => openEdit(city)}>
                          <Pencil size={14} />
                        </Button>

                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-destructive hover:text-destructive"
                          onClick={() => setDeleteConfirm(city.id)}
                        >
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {!loading && cities.length === 0 && (
            <p className="text-center text-muted-foreground py-10">
              {lang === 'ar' ? 'لا توجد مدن' : 'No cities found'}
            </p>
          )}
        </div>
      </div>

      <Dialog
        open={!!editDialog}
        onOpenChange={(open) => {
          if (!open) {
            setEditDialog(null);
            setError('');
            setFieldErrors({});
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-right">
              {isNew
                ? lang === 'ar'
                  ? 'إضافة مدينة جديدة'
                  : 'Add New City'
                : lang === 'ar'
                  ? 'تعديل المدينة'
                  : 'Edit City'}
            </DialogTitle>

            <DialogDescription className="text-right text-muted-foreground">
              {lang === 'ar'
                ? 'أدخل اسم المدينة بالعربية والإنجليزية'
                : 'Enter city name in Arabic and English'}
            </DialogDescription>
          </DialogHeader>

          {error && (
            <div className="bg-destructive/10 border border-destructive/30 text-destructive rounded-lg p-3 text-sm text-right">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-right block mb-1">
                {lang === 'ar' ? 'الاسم بالعربية' : 'Arabic Name'} *
              </label>

              <Input
                value={editDialog?.arabicName ?? ''}
                onChange={(e) => {
                  const value = e.target.value;

                  setEditDialog((prev) =>
                    prev ? { ...prev, arabicName: value } : prev,
                  );

                  setFieldErrors((prev) => ({
                    ...prev,
                    arabicName: checkCityDuplicate(
                      'arabicName',
                      value,
                      editDialog?.id,
                    ),
                  }));
                }}
                className={
                  fieldErrors.arabicName ? `${inputErrorClass} text-right` : 'text-right'
                }
                placeholder="الخليل"
                disabled={saving}
              />

              <FieldError field="arabicName" />
            </div>

            <div>
              <label className="text-sm font-medium text-right block mb-1">
                {lang === 'ar' ? 'الاسم بالإنجليزية' : 'English Name'} *
              </label>

              <Input
                value={editDialog?.englishName ?? ''}
                onChange={(e) => {
                  const value = e.target.value;

                  setEditDialog((prev) =>
                    prev ? { ...prev, englishName: value } : prev,
                  );

                  setFieldErrors((prev) => ({
                    ...prev,
                    englishName: checkCityDuplicate(
                      'englishName',
                      value,
                      editDialog?.id,
                    ),
                  }));
                }}
                className={fieldErrors.englishName ? inputErrorClass : ''}
                placeholder="Hebron"
                disabled={saving}
              />

              <FieldError field="englishName" />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setEditDialog(null);
                setError('');
                setFieldErrors({});
              }}
              disabled={saving}
            >
              {lang === 'ar' ? 'إلغاء' : 'Cancel'}
            </Button>

            <Button
              onClick={save}
              disabled={!editDialog?.arabicName || !editDialog?.englishName || saving}
            >
              {saving && <Loader2 size={14} className="animate-spin mr-1" />}
              {isNew
                ? lang === 'ar'
                  ? 'إضافة'
                  : 'Add'
                : lang === 'ar'
                  ? 'حفظ'
                  : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={deleteConfirm !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteConfirm(null);
        }}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-right">
              {lang === 'ar' ? 'تأكيد الحذف' : 'Confirm Delete'}
            </DialogTitle>

            <DialogDescription className="text-right text-muted-foreground">
              {lang === 'ar'
                ? 'هل أنت متأكد من حذف هذه المدينة؟'
                : 'Are you sure you want to delete this city?'}
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="flex gap-2 sm:justify-start">
            <Button
              variant="destructive"
              onClick={() => {
                if (deleteConfirm !== null) remove(deleteConfirm);
              }}
              disabled={deleting}
            >
              {deleting && <Loader2 size={14} className="animate-spin mr-1" />}
              {lang === 'ar' ? 'حذف' : 'Delete'}
            </Button>

            <Button
              variant="outline"
              onClick={() => setDeleteConfirm(null)}
              disabled={deleting}
            >
              {lang === 'ar' ? 'إلغاء' : 'Cancel'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default CityManagement;