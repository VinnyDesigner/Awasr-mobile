import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, ClipboardCheck, Navigation, RotateCcw } from 'lucide-react';
import { MobileShell } from '../components/MobileShell';
import { PhotoCaptureWidget } from '../components/PhotoCaptureWidget';
import { TaskStatusBadge } from '../components/StatusBadges';
import { useFieldApp } from '../context/FieldAppContext';
import type { GeoCoordinate, GeotaggedPhoto, SurveyQuestion } from '../types/gis';

export const SurveyScreen: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { surveys, currentGps, refreshGps, saveSurveyProgress, pushToast } = useFieldApp();

  const survey = useMemo(() => surveys.find((s) => s.id === id) || surveys[0], [id, surveys]);
  const [responses, setResponses] = useState<Record<string, string | number | boolean | GeoCoordinate | null>>(
    () => survey?.responses || {}
  );
  const [photos, setPhotos] = useState<GeotaggedPhoto[]>(() => survey?.photos || []);
  const [autoSavedAt, setAutoSavedAt] = useState<string>('Auto-saved locally');
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [demoReturnedBanner, setDemoReturnedBanner] = useState(false);

  if (!survey) {
    return (
      <MobileShell title="Field Survey" showBack hideBottomNav>
        <p className="text-sm text-[#64748B]">Survey not found.</p>
      </MobileShell>
    );
  }

  const visibleQuestions = useMemo(() => {
    return survey.questions.filter((q) => {
      if (!q.conditionalOn) return true;
      return responses[q.conditionalOn.questionId] === q.conditionalOn.equals;
    });
  }, [responses, survey.questions]);

  const answeredCount = useMemo(() => {
    return visibleQuestions.filter((q) => {
      if (q.type === 'photo') return photos.length > 0;
      const val = responses[q.id];
      return val !== undefined && val !== '' && val !== null;
    }).length;
  }, [photos.length, responses, visibleQuestions]);

  const progressPct = Math.round((answeredCount / Math.max(visibleQuestions.length, 1)) * 100);

  const updateField = (qid: string, value: string | number | boolean | GeoCoordinate | null) => {
    setResponses((prev) => {
      const next = { ...prev, [qid]: value };
      return next;
    });
    setAutoSavedAt(`Auto-saved ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
  };

  const handleCaptureSurveyGps = async (qid: string) => {
    const res = await refreshGps();
    if (res.ok && res.coordinate) {
      updateField(qid, res.coordinate);
      pushToast({ title: 'Survey GPS Attached', tone: 'success' });
    }
  };

  const handleSave = async (mode: 'draft' | 'submit') => {
    const missing: string[] = [];
    if (mode === 'submit') {
      for (const q of visibleQuestions) {
        if (!q.required) continue;
        if (q.type === 'photo') {
          if (photos.length === 0) missing.push(q.label);
        } else {
          const val = responses[q.id];
          if (val === undefined || val === '' || val === null) missing.push(q.label);
        }
      }
    }
    setValidationErrors(missing);
    if (missing.length > 0) {
      pushToast({
        title: 'Complete Required Survey Questions',
        description: `${missing.length} required field(s) missing.`,
        tone: 'error',
      });
      return;
    }

    await saveSurveyProgress(
      {
        ...survey,
        responses,
        photos,
        businessStatus: demoReturnedBanner && mode === 'submit' ? 'Submitted' : survey.businessStatus,
      },
      mode
    );

    pushToast({
      title: mode === 'draft' ? 'Offline Survey Draft Saved' : 'Survey Submitted',
      description: mode === 'submit' ? 'Queued for Enterprise QA & Sync.' : 'Progress stored in IndexedDB.',
      tone: 'success',
    });

    if (mode === 'submit') navigate('/sync');
  };

  const renderQuestion = (q: SurveyQuestion) => {
    const val = responses[q.id];
    return (
      <div key={q.id} className="crystal-card rounded-2xl p-3.5 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <label className="text-[13.5px] font-bold text-[#172033]">
            {q.label} {q.required && <span className="text-[#DC2626]">*</span>}
          </label>
        </div>

        {q.type === 'radio' && q.options && (
          <div className="grid grid-cols-2 gap-2">
            {q.options.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => updateField(q.id, opt)}
                className={`touch-target rounded-xl border px-3 py-2 text-[13px] font-bold transition ${
                  val === opt
                    ? 'border-[#74158C] bg-[#74158C] text-white'
                    : 'border-slate-200 bg-slate-50 text-[#172033]'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        )}

        {q.type === 'dropdown' && q.options && (
          <select
            value={String(val || '')}
            onChange={(e) => updateField(q.id, e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-[13.5px]"
          >
            <option value="">Select an option...</option>
            {q.options.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        )}

        {(q.type === 'text' || q.type === 'number' || q.type === 'date') && (
          <input
            type={q.type}
            value={String(val ?? '')}
            onChange={(e) => updateField(q.id, q.type === 'number' ? Number(e.target.value) : e.target.value)}
            placeholder={q.placeholder}
            className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-[13.5px]"
          />
        )}

        {q.type === 'notes' && (
          <textarea
            rows={2}
            value={String(val ?? '')}
            onChange={(e) => updateField(q.id, e.target.value)}
            placeholder={q.placeholder}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-[13px]"
          />
        )}

        {q.type === 'checkbox' && (
          <label className="flex min-h-[44px] items-center gap-2.5 rounded-xl bg-slate-50 px-3 text-[13px] font-medium">
            <input
              type="checkbox"
              checked={Boolean(val)}
              onChange={(e) => updateField(q.id, e.target.checked)}
              className="h-4.5 w-4.5 accent-[#74158C]"
            />
            <span>Yes, add engineering observations below</span>
          </label>
        )}

        {q.type === 'gps' && (
          <div className="space-y-2">
            {val && typeof val === 'object' && 'lat' in val && (
              <div className="rounded-xl bg-emerald-50 px-3 py-2 text-[12px] font-mono font-semibold text-emerald-800">
                {(val as GeoCoordinate).lat.toFixed(5)}°N, {(val as GeoCoordinate).lng.toFixed(5)}°E (±
                {(val as GeoCoordinate).accuracyMeters ?? '?'}m)
              </div>
            )}
            <button
              type="button"
              onClick={() => void handleCaptureSurveyGps(q.id)}
              className="touch-target flex w-full items-center justify-center gap-2 rounded-xl bg-[#009CA6] px-3 py-2 text-[13px] font-bold text-white"
            >
              <Navigation className="h-4 w-4" />
              Capture Survey GPS Coordinate
            </button>
          </div>
        )}

        {q.type === 'photo' && (
          <PhotoCaptureWidget
            photos={photos}
            onAddPhoto={(p) => setPhotos((prev) => [...prev, p])}
            onRemovePhoto={(pid) => setPhotos((prev) => prev.filter((x) => x.id !== pid))}
            workOrderId={survey.workOrderId}
            surveyId={survey.id}
            defaultCategory="Site inspection"
            coordinate={currentGps}
            minRequired={1}
          />
        )}
      </div>
    );
  };

  const footerActions = (
    <div className="grid grid-cols-2 gap-2.5">
      <button
        type="button"
        onClick={() => void handleSave('draft')}
        className="crystal-pill touch-target rounded-xl px-3 py-2.5 text-[14px] font-bold text-[#172033] active:scale-95 transition"
      >
        Save Offline Draft
      </button>
      <button
        type="button"
        onClick={() => void handleSave('submit')}
        className="touch-target flex items-center justify-center gap-1.5 rounded-xl bg-[#74158C] px-3 py-2.5 text-[14px] font-bold text-white shadow-sm active:scale-95 transition"
      >
        <CheckCircle2 className="h-4.5 w-4.5" />
        {demoReturnedBanner ? 'Resubmit Survey' : 'Submit Survey'}
      </button>
    </div>
  );

  return (
    <MobileShell title={survey.id} showBack hideBottomNav footer={footerActions}>
      <div className="space-y-3.5 pb-4">
        {/* Survey Overview & Progress */}
        <section className="crystal-card rounded-2xl p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-full bg-[#AD008B]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#AD008B]">
              {survey.category}
            </span>
            <TaskStatusBadge status={demoReturnedBanner ? 'Returned for Correction' : survey.businessStatus} />
          </div>
          <h2 className="mt-1.5 text-[16.5px] font-extrabold text-[#172033]">{survey.title}</h2>
          <p className="mt-0.5 text-[12px] text-[#64748B]">
            {survey.workOrderId} • {survey.locationLabel} • {survey.assignedEngineer}
          </p>
          <p className="mt-2 rounded-xl bg-[#F5F7FB] p-2.5 text-[12px] text-[#172033]">{survey.siteInfo}</p>

          <div className="mt-3">
            <div className="flex items-center justify-between text-[11.5px] font-semibold">
              <span className="text-[#172033]">Checklist Progress ({progressPct}%)</span>
              <span className="text-[#009CA6]">{autoSavedAt}</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-[#009CA6] transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDemoReturnedBanner((v) => !v)}
            className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#74158C]"
          >
            <RotateCcw className="h-3 w-3" />
            {demoReturnedBanner ? 'Hide Returned-for-Correction Demo' : 'Preview Returned-for-Correction State'}
          </button>
        </section>

        {demoReturnedBanner && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-3.5 text-[12.5px] text-[#991B1B]">
            <p className="font-bold">Returned for Correction – Resubmission Required</p>
            <p className="mt-1">
              QA Reviewer: Please verify spare microduct count at HH-SEE-0415 and attach an updated corridor photo before resubmitting.
            </p>
          </div>
        )}

        {/* Required Activities */}
        <section className="crystal-card rounded-2xl p-3.5">
          <div className="flex items-center gap-1.5 text-[13px] font-bold text-[#172033] mb-1.5">
            <ClipboardCheck className="h-4 w-4 text-[#74158C]" />
            Required Survey Activities
          </div>
          <ul className="list-disc pl-5 text-[12px] text-[#64748B] space-y-0.5">
            {survey.requiredActivities.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </section>

        {/* Configurable Form Questions */}
        <div className="space-y-3">{visibleQuestions.map(renderQuestion)}</div>

        {validationErrors.length > 0 && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-3 text-[12px] text-[#991B1B]">
            <div className="flex items-center gap-1.5 font-bold">
              <AlertTriangle className="h-4 w-4" /> Missing Required Fields:
            </div>
            <ul className="mt-1 list-disc pl-4">
              {validationErrors.map((err) => (
                <li key={err}>{err}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </MobileShell>
  );
};
