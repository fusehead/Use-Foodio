import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { PartnerLayout } from '../../components/partner/PartnerLayout';
import { usePartner } from '../../context/PartnerContext';
import { Button } from '../../components/common/Button';
import { ArrowLeft, Save, Plus, Trash2, CheckCircle2, Clock } from 'lucide-react';
import { WeeklyOpeningHours } from '../../types';
import { to24h, from24h, validateHours, scheduleState } from '../../services/openingHours';

export const PartnerHoursPage: React.FC = () => {
  const { restaurant, updateWeeklyHours } = usePartner();
  const [hours, setHours] = useState<WeeklyOpeningHours[]>(restaurant.openingHours);
  const [toast, setToast] = useState(false);
  const [problems, setProblems] = useState<string[]>([]);
  const now = scheduleState(hours);

  const toggleDayOpen = (index: number) => {
    setHours(prev =>
      prev.map((day, i) => (i === index ? { ...day, isOpen: !day.isOpen } : day))
    );
  };

  const updateSlot = (
    dayIndex: number,
    slotIndex: number,
    field: 'open' | 'close',
    value: string
  ) => {
    setHours(prev =>
      prev.map((day, i) => {
        if (i !== dayIndex) return day;
        const newSlots = day.slots.map((s, si) =>
          si === slotIndex ? { ...s, [field]: value } : s
        );
        return { ...day, slots: newSlots };
      })
    );
  };

  const addSlot = (dayIndex: number) => {
    setHours(prev =>
      prev.map((day, i) => {
        if (i !== dayIndex) return day;
        return {
          ...day,
          slots: [...day.slots, { open: '05:00 PM', close: '11:00 PM' }],
        };
      })
    );
  };

  const removeSlot = (dayIndex: number, slotIndex: number) => {
    setHours(prev =>
      prev.map((day, i) => {
        if (i !== dayIndex) return day;
        if (day.slots.length <= 1) return day;
        return {
          ...day,
          slots: day.slots.filter((_, si) => si !== slotIndex),
        };
      })
    );
  };

  const handleSave = () => {
    const found = validateHours(hours);
    setProblems(found);
    if (found.length > 0) return;
    updateWeeklyHours(hours);
    setToast(true);
    setTimeout(() => setToast(false), 2500);
  };

  return (
    <PartnerLayout>
      <div className="space-y-6 max-w-3xl mx-auto animate-fadeIn">
        {toast && (
          <div className="fixed bottom-6 right-6 z-50 bg-[#111418] text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 text-xs font-bold animate-slideUp">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Opening hours saved and published to customers.</span>
          </div>
        )}

        <Link
          to="/partner/restaurant"
          className="inline-flex items-center gap-2 text-xs font-bold text-neutral-600 hover:text-neutral-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Restaurant Profile</span>
        </Link>

        {/* Header */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-neutral-900">
              Weekly Operating Schedule
            </h1>
            <p className="text-xs text-neutral-500 mt-1">
              Set your daily opening and closing times (Bangladesh time). Customers see your restaurant as Closed outside these hours
              and it opens by itself when the time comes. Split shifts (lunch and dinner) are supported.
            </p>
            <p className={`text-[11px] font-bold mt-2 ${now.open ? 'text-emerald-600' : 'text-amber-700'}`}>
              {now.open ? 'Right now: inside your opening hours.' : `Right now: outside your hours. ${now.nextOpenText || ''}`}
            </p>
          </div>

          <Button
            variant="primary"
            size="md"
            icon={<Save className="w-4 h-4" />}
            onClick={handleSave}
            className="self-start sm:self-auto shadow-sm"
          >
            Save Hours
          </Button>
        </div>

        {problems.length > 0 && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700 space-y-1">
            {problems.map(m => (
              <p key={m}>{m}</p>
            ))}
          </div>
        )}

        {/* Days Table */}
        <div className="bg-white rounded-3xl p-6 border border-neutral-200/80 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_6px_20px_rgba(16,24,40,0.05)] divide-y divide-neutral-100 text-xs">
          {hours.map((day, dayIndex) => (
            <div
              key={day.day}
              className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
            >
              {/* Day title & open toggle */}
              <div className="w-40 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => toggleDayOpen(dayIndex)}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                    day.isOpen ? 'bg-emerald-500' : 'bg-neutral-300'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition duration-200 ease-in-out ${
                      day.isOpen ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>

                <div>
                  <strong className="text-neutral-900 font-bold text-sm block">
                    {day.day}
                  </strong>
                  <span className="text-[11px] font-semibold text-neutral-400">
                    {day.isOpen ? 'Open for Orders' : 'Closed'}
                  </span>
                </div>
              </div>

              {/* Time Slots */}
              <div className="flex-1 space-y-2">
                {day.isOpen ? (
                  <>
                    {day.slots.map((slot, slotIndex) => (
                      <div
                        key={slotIndex}
                        className="flex items-center gap-2 flex-wrap"
                      >
                        <input
                          type="time"
                          value={to24h(slot.open)}
                          onChange={e =>
                            updateSlot(dayIndex, slotIndex, 'open', from24h(e.target.value))
                          }
                          className="w-28 px-3 py-1.5 border border-neutral-300 rounded-xl bg-white text-xs font-semibold text-neutral-800"
                        />
                        <span className="text-neutral-400">to</span>
                        <input
                          type="time"
                          value={to24h(slot.close)}
                          onChange={e =>
                            updateSlot(dayIndex, slotIndex, 'close', from24h(e.target.value))
                          }
                          className="w-28 px-3 py-1.5 border border-neutral-300 rounded-xl bg-white text-xs font-semibold text-neutral-800"
                        />

                        {day.slots.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeSlot(dayIndex, slotIndex)}
                            className="p-1.5 text-neutral-400 hover:text-rose-600 rounded-lg"
                            title="Remove Slot"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={() => addSlot(dayIndex)}
                      className="text-[11px] font-bold text-[#FF3B14] hover:underline flex items-center gap-1 pt-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Split Shift (e.g. Lunch & Dinner)</span>
                    </button>
                  </>
                ) : (
                  <div className="text-neutral-400 italic py-1">
                    Kitchen closed all day
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </PartnerLayout>
  );
};
