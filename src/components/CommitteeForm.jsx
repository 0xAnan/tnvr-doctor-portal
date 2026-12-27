import React, { useRef, useState } from 'react';
import { AlertCircle, Camera, Check, ImagePlus, Loader2, Minus, Plus, X } from 'lucide-react';
import { monthYearOptions } from '../data/mockData';
import { buildCommitteeTitle, inferCommitteeCity, normalizeArabic } from '../utils/committeeCatalog';
import { COMMITTEE_TYPES, getCommitteeDoctors } from '../utils/committeeStats';
import { formatNumber, todayIso } from '../utils/format';
import { compressImageVersions } from '../utils/imageCompressor';
import { useFeedback } from './Feedback';
import Overlay, { PageHeader } from './Overlay';

const monthNames = [...new Set(monthYearOptions.map(option => option.split(' ')[0]))];

function campaignMonth(date) {
  const [year, month] = date.split('-').map(Number);
  return year && month ? `${monthNames[month - 1]} ${year}` : '';
}

function initialValues(committee) {
  if (!committee) {
    const date = todayIso();
    return {
      type: '', city: '', location: '', date, monthYear: campaignMonth(date),
      malesCount: 0, femalesCount: 0, doctors: [''], notes: '', images: [], _preserveExistingImages: false
    };
  }
  const doctors = getCommitteeDoctors(committee);
  return {
    ...committee,
    city: inferCommitteeCity(committee),
    location: committee.location || '',
    date: committee.date || todayIso(),
    monthYear: committee.monthYear || campaignMonth(committee.date || todayIso()),
    malesCount: Number(committee.malesCount) || 0,
    femalesCount: Number(committee.femalesCount) || 0,
    doctors: doctors.length > 0 ? [...doctors] : [''],
    notes: committee.notes || '',
    images: committee.images ? [...committee.images] : [],
    _preserveExistingImages: Boolean(committee._preserveExistingImages)
  };
}

function Stepper({ id, label, tone, value, onChange }) {
  const number = Number(value) || 0;
  return (
    <div className="flex items-center justify-between gap-3 py-3">
      <label htmlFor={id} className={`text-lg font-bold ${tone}`}>{label}</label>
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => onChange(Math.max(0, number - 1))} disabled={number === 0} aria-label={`إنقاص ${label}`} className="icon-btn bg-sunken disabled:opacity-40"><Minus className="h-5 w-5" /></button>
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min="0"
          value={value}
          onFocus={event => event.target.select()}
          onChange={event => onChange(event.target.value.replace(/\D/g, ''))}
          className="field w-20 px-1 text-center font-display text-xl font-bold"
        />
        <button type="button" onClick={() => onChange(number + 1)} aria-label={`زيادة ${label}`} className="icon-btn bg-sunken"><Plus className="h-5 w-5" /></button>
      </div>
    </div>
  );
}

export default function CommitteeForm({ committee, existingDoctors, existingCities, onSave, onClose }) {
  const { confirm, notify } = useFeedback();
  const [values, setValues] = useState(() => initialValues(committee));
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState({});
  const [uploading, setUploading] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const formRef = useRef(null);
  const askingRef = useRef(false);

  const update = changes => {
    setDirty(true);
    setValues(previous => ({ ...previous, ...(typeof changes === 'function' ? changes(previous) : changes) }));
  };

  const requestClose = async () => {
    if (saving || askingRef.current) return;
    if (dirty) {
      askingRef.current = true;
      const leave = await confirm({
        title: 'الخروج دون حفظ؟',
        body: 'ستفقد ما كتبته في هذه اللجنة.',
        confirmLabel: 'خروج دون حفظ',
        cancelLabel: 'متابعة الكتابة',
        danger: true
      });
      askingRef.current = false;
      if (!leave) return;
    }
    onClose();
  };

  const setDoctor = (index, name) => update(previous => ({
    doctors: previous.doctors.map((doctor, position) => (position === index ? name : doctor))
  }));
  const addKnownDoctor = name => update(previous => {
    const empty = previous.doctors.findIndex(doctor => !doctor.trim());
    return {
      doctors: empty === -1
        ? [...previous.doctors, name]
        : previous.doctors.map((doctor, index) => (index === empty ? name : doctor))
    };
  });
  const suggestedDoctors = existingDoctors.filter(name => !values.doctors.some(doctor => doctor.trim() === name.trim()));

  const addPhotos = async event => {
    const files = Array.from(event.target.files);
    event.target.value = '';
    if (files.length === 0) return;

    setUploading(true);
    setPhotoError('');
    let failed = 0;
    for (const file of files) {
      const versions = await compressImageVersions(file).catch(() => null);
      if (!versions) {
        failed += 1;
        continue;
      }
      update(previous => ({
        images: [...previous.images, { ...versions, caption: file.name.replace(/\.[^/.]+$/, ''), date: todayIso() }]
      }));
    }
    if (failed > 0) setPhotoError(`تعذر فتح ${formatNumber(failed)} من الملفات. جرّب صورًا بصيغة JPG أو PNG.`);
    setUploading(false);
  };

  const submit = async event => {
    event.preventDefault();
    if (saving || uploading) return;

    const missing = {
      // Older committees have no type; do not block other edits to them.
      type: values.type || committee ? '' : 'اختر نوع اللجنة',
      city: values.city.trim() ? '' : 'اختر المدينة أو اكتبها',
      location: values.location.trim() ? '' : 'اكتب موقع اللجنة',
      date: values.date ? '' : 'اختر تاريخ اللجنة'
    };
    setErrors(missing);
    const firstMissing = Object.keys(missing).find(name => missing[name]);
    if (firstMissing) {
      const field = formRef.current.elements[firstMissing];
      (field instanceof RadioNodeList ? field[0] : field)?.focus();
      return;
    }

    const doctors = values.doctors.map(doctor => doctor.trim()).filter(Boolean);
    const malesCount = Number(values.malesCount) || 0;
    const femalesCount = Number(values.femalesCount) || 0;
    const entry = {
      ...values,
      title: buildCommitteeTitle(values, committee),
      city: values.city.trim(),
      location: values.location.trim(),
      malesCount,
      femalesCount,
      count: malesCount + femalesCount,
      doctors: doctors.length > 0 ? doctors : ['د. طبيب بيطري'],
      doctorInCharge: doctors[0] || 'د. طبيب بيطري'
    };
    // The photo list is unknown here, so do not save an empty one over it.
    if (entry._preserveExistingImages) delete entry.images;

    setSaveError('');
    setSaving(true);
    try {
      const result = await onSave(entry);
      if (result?.ok || result?.queued) {
        onClose();
        notify(result.ok ? 'تم حفظ اللجنة' : result.message);
        return;
      }
      setSaveError(result?.message || 'لم تُحفظ اللجنة. حاول مرة أخرى.');
    } catch (error) {
      console.error('Unexpected committee save failure:', error);
      setSaveError('حدث خطأ غير متوقع. بياناتك ما زالت هنا، حاول الحفظ مرة أخرى.');
    } finally {
      setSaving(false);
    }
  };

  const total = (Number(values.malesCount) || 0) + (Number(values.femalesCount) || 0);
  const months = monthYearOptions.includes(values.monthYear) || !values.monthYear
    ? monthYearOptions
    : [values.monthYear, ...monthYearOptions];
  const textField = (name, label, placeholder) => (
    <div>
      <label htmlFor={`field-${name}`} className="label">{label}</label>
      <input
        id={`field-${name}`}
        name={name}
        type="text"
        placeholder={placeholder}
        value={values[name]}
        onChange={event => update({ [name]: event.target.value })}
        aria-invalid={Boolean(errors[name])}
        aria-describedby={errors[name] ? `error-${name}` : undefined}
        className="field"
      />
      {errors[name] && <p id={`error-${name}`} className="mt-1.5 text-[15px] font-medium text-danger">{errors[name]}</p>}
    </div>
  );
  const title = committee ? 'تعديل اللجنة' : 'لجنة جديدة';

  return (
    <Overlay label={title} onClose={requestClose}>
      <PageHeader title={title} onBack={requestClose} />

      <form id="committee-form" ref={formRef} onSubmit={submit} noValidate className="flex-1 space-y-7 overflow-y-auto overscroll-contain p-4 pb-8">
        <div className="space-y-4">
          <fieldset aria-describedby={errors.type ? 'error-type' : undefined}>
            <legend className="label">النوع</legend>
            <div className="grid grid-cols-2 gap-2">
              {COMMITTEE_TYPES.map(type => (
                <label key={type} className={`btn cursor-pointer border focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary ${values.type === type ? 'btn-primary border-primary' : 'border-line bg-surface'}`}>
                  <input type="radio" name="type" value={type} checked={values.type === type} onChange={() => update({ type })} className="sr-only" />
                  {type}
                </label>
              ))}
            </div>
            {errors.type && <p id="error-type" className="mt-1.5 text-[15px] font-medium text-danger">{errors.type}</p>}
          </fieldset>
          <div>
            {textField('city', 'المدينة', 'اختر من الأسفل أو اكتب مدينة جديدة')}
            {existingCities.length > 0 && (
              <div role="group" aria-label="مدن سبق تسجيلها" className="no-scrollbar -mx-4 mt-2 flex gap-2 overflow-x-auto px-4">
                {existingCities.map(city => (
                  <button type="button" key={city} aria-pressed={normalizeArabic(values.city) === normalizeArabic(city)} onClick={() => update({ city })} className="chip">{city}</button>
                ))}
              </div>
            )}
          </div>
          {textField('location', 'الموقع', 'الحي السابع، خلف الجامعة البريطانية')}
          <div className="grid grid-cols-2 gap-3">
            <div className="min-w-0">
              <label htmlFor="field-month" className="label">فترة الحملة</label>
              <select id="field-month" value={values.monthYear} onChange={event => update({ monthYear: event.target.value })} className="field px-2.5">
                {months.map(option => <option key={option} value={option}>{option}</option>)}
              </select>
            </div>
            <div className="min-w-0">
              <label htmlFor="field-date" className="label">التاريخ</label>
              <input id="field-date" name="date" type="date" value={values.date} onChange={event => update({ date: event.target.value })} aria-invalid={Boolean(errors.date)} className="field px-2.5" />
              {errors.date && <p className="mt-1.5 text-[15px] font-medium text-danger">{errors.date}</p>}
            </div>
          </div>
        </div>

        <section>
          <h3 className="mb-2 text-lg font-bold">عدد الكلاب</h3>
          <div className="panel divide-y divide-line px-4">
            <Stepper id="field-males" label="ذكور" tone="text-male" value={values.malesCount} onChange={malesCount => update({ malesCount })} />
            <Stepper id="field-females" label="إناث" tone="text-female" value={values.femalesCount} onChange={femalesCount => update({ femalesCount })} />
            <p className="flex items-center justify-between py-3 text-lg font-bold">
              الإجمالي
              <output className="min-w-20 px-3 text-center font-display text-xl">{formatNumber(total)}</output>
            </p>
          </div>
        </section>

        <section>
          <h3 className="mb-2 text-lg font-bold">الأطباء</h3>
          <div className="space-y-2">
            {values.doctors.map((doctor, index) => (
              <div key={index} className="flex gap-1">
                <input type="text" aria-label={`اسم الطبيب ${index + 1}`} placeholder="اسم الطبيب" value={doctor} onChange={event => setDoctor(index, event.target.value)} className="field flex-1" />
                {values.doctors.length > 1 && (
                  <button type="button" onClick={() => update(previous => ({ doctors: previous.doctors.filter((_, position) => position !== index) }))} aria-label={`حذف الطبيب ${index + 1}`} className="icon-btn text-muted"><X className="h-5 w-5" /></button>
                )}
              </div>
            ))}
          </div>
          {suggestedDoctors.length > 0 && (
            <div role="group" aria-label="أطباء سبق تسجيلهم" className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4">
              {suggestedDoctors.map(name => (
                <button type="button" key={name} onClick={() => addKnownDoctor(name)} className="chip"><Plus className="h-4 w-4" />{name}</button>
              ))}
            </div>
          )}
          <button type="button" onClick={() => update(previous => ({ doctors: [...previous.doctors, ''] }))} className="mt-1 flex min-h-12 items-center gap-1.5 font-bold text-primary">
            <Plus className="h-5 w-5" />إضافة طبيب آخر
          </button>
        </section>

        <section>
          <h3 className="mb-2 text-lg font-bold">الصور{values.images.length > 0 && ` (${formatNumber(values.images.length)})`}</h3>
          {values._preserveExistingImages ? (
            <p className="rounded-xl bg-notice p-3.5 font-medium leading-relaxed text-noticeink">
              تعذر تحميل صور هذه اللجنة الآن. يمكنك تعديل باقي البيانات، وستبقى الصور كما هي.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2">
                <label className="btn cursor-pointer border border-line bg-surface focus-within:outline focus-within:outline-2 focus-within:outline-primary">
                  <Camera className="h-5 w-5" />التقاط صورة
                  <input type="file" accept="image/*" capture="environment" onChange={addPhotos} disabled={uploading} className="sr-only" />
                </label>
                <label className="btn cursor-pointer border border-line bg-surface focus-within:outline focus-within:outline-2 focus-within:outline-primary">
                  <ImagePlus className="h-5 w-5" />من المعرض
                  <input type="file" accept="image/*" multiple onChange={addPhotos} disabled={uploading} className="sr-only" />
                </label>
              </div>
              {uploading && <p role="status" className="mt-3 flex items-center gap-2 text-muted"><Loader2 className="h-5 w-5 animate-spin" />جاري تجهيز الصور</p>}
              {photoError && <p role="alert" className="mt-3 font-medium text-danger">{photoError}</p>}
              {values.images.length > 0 && (
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {values.images.map((image, index) => (
                    <div key={index} className="relative aspect-square overflow-hidden rounded-xl bg-sunken">
                      <img src={image.thumbnailUrl || image.url} alt={image.caption || ''} className="h-full w-full object-cover" />
                      <button type="button" onClick={() => update(previous => ({ images: previous.images.filter((_, position) => position !== index) }))} aria-label={`حذف الصورة ${index + 1}`} className="absolute end-0 top-0 flex h-11 w-11 items-center justify-center">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-black/75 text-white"><X className="h-4 w-4" /></span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </section>

        <div>
          <label htmlFor="field-notes" className="mb-2 block font-display text-lg font-bold">الملاحظات</label>
          <textarea id="field-notes" rows="4" placeholder="الحالة الصحية، التطعيمات، أي ملاحظة بيطرية" value={values.notes} onChange={event => update({ notes: event.target.value })} className="field leading-relaxed" />
        </div>
      </form>

      <div className="safe-bottom shrink-0 border-t border-line bg-surface px-4 pt-3">
        {saveError && (
          <p role="alert" className="mb-3 flex items-start gap-2 font-medium text-danger"><AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />{saveError}</p>
        )}
        <button type="submit" form="committee-form" disabled={saving || uploading} className="btn btn-primary w-full">
          {saving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Check className="h-5 w-5" />}
          {saving ? 'جاري الحفظ' : 'حفظ اللجنة'}
        </button>
      </div>
    </Overlay>
  );
}
