'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/hooks/useAuthContext';
import { getUserFamilyTrees, getTreeEvents, createEvent, deleteEvent } from '@/lib/firestore';
import { solarToLunar, formatLunarDate, getCanChiYear, parseLunarDateString, isDeathAnniversaryToday } from '@/lib/lunar-calendar';
import { FamilyTree, FamilyEvent, Member } from '@/lib/types';
import {
  Calendar as CalIcon, ChevronLeft, ChevronRight, Plus, X,
  Sun, Moon, Heart, Cake, Bell, Trash2
} from 'lucide-react';

const WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const MONTHS = ['Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6',
  'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'];

const eventTypeConfig: Record<string, { label: string; color: string; bg: string; icon: any }> = {
  death_anniversary: { label: 'Ngày giỗ', color: '#6B7280', bg: '#F3F4F6', icon: Heart },
  birthday: { label: 'Sinh nhật', color: '#EC4899', bg: '#FCE7F3', icon: Cake },
  wedding: { label: 'Kỷ niệm cưới', color: '#D97706', bg: '#FFFBEB', icon: Heart },
  custom: { label: 'Sự kiện', color: '#0891B2', bg: '#ECFEFF', icon: Bell },
};

export default function CalendarPage() {
  const { firebaseUser } = useAuth();
  const [trees, setTrees] = useState<FamilyTree[]>([]);
  const [events, setEvents] = useState<FamilyEvent[]>([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [showAddEvent, setShowAddEvent] = useState(false);
  const [loading, setLoading] = useState(true);

  // Today info
  const today = new Date();
  const todayLunar = solarToLunar(today.getDate(), today.getMonth() + 1, today.getFullYear());
  const canChi = getCanChiYear(todayLunar.year);

  useEffect(() => {
    async function load() {
      if (!firebaseUser) return;
      const userTrees = await getUserFamilyTrees(firebaseUser.uid);
      setTrees(userTrees);
      const allEvents: FamilyEvent[] = [];
      for (const tree of userTrees) {
        const treeEvents = await getTreeEvents(tree.id);
        allEvents.push(...treeEvents);
      }
      setEvents(allEvents);
      setLoading(false);
    }
    load();
  }, [firebaseUser]);

  // Death anniversaries for today
  const todayAnniversaries = useMemo(() => {
    const result: { member: Member; tree: FamilyTree }[] = [];
    for (const tree of trees) {
      for (const member of Object.values(tree.members)) {
        if (member.isDeceased && member.dateOfDeathLunar) {
          const parsed = parseLunarDateString(member.dateOfDeathLunar);
          if (parsed && isDeathAnniversaryToday(parsed.day, parsed.month, {
            day: today.getDate(), month: today.getMonth() + 1, year: today.getFullYear(),
          })) {
            result.push({ member, tree });
          }
        }
      }
    }
    return result;
  }, [trees, today]);

  // Calendar grid
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const calendarDays: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) calendarDays.push(null);
  for (let d = 1; d <= daysInMonth; d++) calendarDays.push(d);

  const getEventsForDate = (day: number) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return events.filter(e => e.date === dateStr);
  };

  const isToday = (day: number) =>
    day === today.getDate() && month === today.getMonth() && year === today.getFullYear();

  const handleDeleteEvent = async (eventId: string) => {
    await deleteEvent(eventId);
    setEvents(events.filter(e => e.id !== eventId));
  };

  return (
    <div className="animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-text-primary)' }}>
            Lịch biểu
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--color-text-muted)' }}>
            Quản lý sự kiện gia đình, ngày giỗ
          </p>
        </div>
        <button onClick={() => setShowAddEvent(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white cursor-pointer"
          style={{ background: 'var(--color-success)', boxShadow: '0 4px 14px rgba(5,150,105,0.3)' }}>
          <Plus size={16} /> Thêm sự kiện
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Today Card */}
        <div className="lg:col-span-1 space-y-4">
          {/* Today info */}
          <div className="glass-card p-6" style={{ boxShadow: 'var(--shadow-md)' }}>
            <div className="flex items-center gap-2 mb-4">
              <Sun size={20} style={{ color: 'var(--color-warning-light)' }} />
              <h3 className="text-base font-semibold" style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-text-primary)' }}>
                Hôm nay
              </h3>
            </div>
            <div className="text-center">
              <p className="text-5xl font-bold mb-1" style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-primary)' }}>
                {today.getDate()}
              </p>
              <p className="text-sm font-medium" style={{ color: 'var(--color-text-secondary)' }}>
                {MONTHS[today.getMonth()]} {today.getFullYear()}
              </p>
              <div className="mt-4 p-3 rounded-xl" style={{ background: 'var(--color-primary-50)' }}>
                <div className="flex items-center justify-center gap-2 mb-1">
                  <Moon size={14} style={{ color: 'var(--color-primary)' }} />
                  <span className="text-xs font-medium" style={{ color: 'var(--color-primary)' }}>Âm lịch</span>
                </div>
                <p className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                  {formatLunarDate(todayLunar)}
                </p>
                <p className="text-xs mt-1" style={{ color: 'var(--color-text-muted)' }}>
                  Năm {canChi}
                </p>
              </div>
            </div>
          </div>

          {/* Death Anniversaries Today */}
          {todayAnniversaries.length > 0 && (
            <div className="glass-card p-5" style={{ boxShadow: 'var(--shadow-md)', borderLeft: '4px solid var(--color-danger)' }}>
              <h3 className="text-sm font-semibold mb-3 flex items-center gap-2" style={{ color: 'var(--color-danger)' }}>
                <Heart size={16} /> Ngày giỗ hôm nay
              </h3>
              {todayAnniversaries.map(({ member, tree }) => (
                <div key={member.id} className="flex items-center gap-3 py-2"
                  style={{ borderTop: '1px solid var(--color-border-light)' }}>
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white"
                    style={{ background: '#6B7280' }}>
                    {member.fullName[0]}
                  </div>
                  <div>
                    <p className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>{member.fullName}</p>
                    <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>{tree.name}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Upcoming Events */}
          <div className="glass-card p-5" style={{ boxShadow: 'var(--shadow-md)' }}>
            <h3 className="text-sm font-semibold mb-3" style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-text-primary)' }}>
              Sự kiện sắp tới
            </h3>
            {events.length === 0 ? (
              <p className="text-xs py-4 text-center" style={{ color: 'var(--color-text-muted)' }}>
                Chưa có sự kiện nào
              </p>
            ) : (
              <div className="space-y-2">
                {events
                  .filter(e => new Date(e.date) >= today)
                  .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
                  .slice(0, 5)
                  .map(event => {
                    const cfg = eventTypeConfig[event.type] || eventTypeConfig.custom;
                    const Icon = cfg.icon;
                    return (
                      <div key={event.id} className="flex items-center gap-3 p-2.5 rounded-xl cursor-pointer transition-all duration-200"
                        style={{ background: cfg.bg }}
                        onMouseEnter={e => { e.currentTarget.style.transform = 'translateX(4px)'; }}
                        onMouseLeave={e => { e.currentTarget.style.transform = 'translateX(0)'; }}>
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: cfg.color + '20' }}>
                          <Icon size={14} style={{ color: cfg.color }} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium truncate" style={{ color: 'var(--color-text-primary)' }}>{event.title}</p>
                          <p className="text-xs" style={{ color: cfg.color }}>{event.date}</p>
                        </div>
                        <button onClick={() => handleDeleteEvent(event.id)}
                          className="p-1 rounded cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity"
                          style={{ color: 'var(--color-danger)' }}>
                          <Trash2 size={12} />
                        </button>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </div>

        {/* Calendar Grid */}
        <div className="lg:col-span-2">
          <div className="glass-card p-6" style={{ boxShadow: 'var(--shadow-md)' }}>
            {/* Month Navigation */}
            <div className="flex items-center justify-between mb-6">
              <button onClick={() => setCurrentDate(new Date(year, month - 1, 1))}
                className="p-2 rounded-xl cursor-pointer transition-all duration-200"
                style={{ color: 'var(--color-text-primary)' }}
                onMouseEnter={e => { e.currentTarget.style.background = 'var(--color-primary-50)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}>
                <ChevronLeft size={20} />
              </button>
              <h3 className="text-lg font-bold" style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-text-primary)' }}>
                {MONTHS[month]} {year}
              </h3>
              <button onClick={() => setCurrentDate(new Date(year, month + 1, 1))}
                className="p-2 rounded-xl cursor-pointer transition-all duration-200"
                style={{ color: 'var(--color-text-primary)' }}
                onMouseEnter={e => { e.currentTarget.style.background = 'var(--color-primary-50)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}>
                <ChevronRight size={20} />
              </button>
            </div>

            {/* Weekday headers */}
            <div className="grid grid-cols-7 gap-1 mb-2">
              {WEEKDAYS.map(d => (
                <div key={d} className="text-center text-xs font-semibold py-2"
                  style={{ color: d === 'CN' ? 'var(--color-danger)' : 'var(--color-text-muted)' }}>
                  {d}
                </div>
              ))}
            </div>

            {/* Calendar days */}
            <div className="grid grid-cols-7 gap-1">
              {calendarDays.map((day, idx) => {
                if (!day) return <div key={`empty-${idx}`} className="aspect-square" />;
                const dayEvents = getEventsForDate(day);
                const isTodayDate = isToday(day);
                const lunar = solarToLunar(day, month + 1, year);
                const isSelected = selectedDate?.getDate() === day && selectedDate?.getMonth() === month;

                return (
                  <button
                    key={day}
                    onClick={() => setSelectedDate(new Date(year, month, day))}
                    className="aspect-square rounded-xl p-1 flex flex-col items-center justify-center cursor-pointer transition-all duration-200 relative"
                    style={{
                      background: isTodayDate ? 'var(--color-primary)' : isSelected ? 'var(--color-primary-50)' : 'transparent',
                      border: isSelected ? '1px solid var(--color-primary)' : '1px solid transparent',
                    }}
                    onMouseEnter={e => {
                      if (!isTodayDate && !isSelected) e.currentTarget.style.background = 'var(--color-primary-50)';
                    }}
                    onMouseLeave={e => {
                      if (!isTodayDate && !isSelected) e.currentTarget.style.background = 'transparent';
                    }}
                  >
                    <span className="text-sm font-semibold" style={{
                      color: isTodayDate ? 'white' : 'var(--color-text-primary)',
                      fontFamily: 'var(--font-heading)',
                    }}>
                      {day}
                    </span>
                    <span className="text-[9px]" style={{
                      color: isTodayDate ? 'rgba(255,255,255,0.7)' : 'var(--color-text-muted)',
                    }}>
                      {lunar.day === 1 ? `${lunar.day}/${lunar.month}` : lunar.dayName}
                    </span>
                    {dayEvents.length > 0 && (
                      <div className="flex gap-0.5 mt-0.5">
                        {dayEvents.slice(0, 3).map((e, i) => (
                          <div key={i} className="w-1 h-1 rounded-full"
                            style={{ background: isTodayDate ? 'white' : (eventTypeConfig[e.type]?.color || 'var(--color-primary)') }} />
                        ))}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Date Events */}
          {selectedDate && (
            <div className="glass-card p-5 mt-4 animate-fade-in" style={{ boxShadow: 'var(--shadow-md)' }}>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                  Sự kiện ngày {selectedDate.getDate()}/{selectedDate.getMonth() + 1}/{selectedDate.getFullYear()}
                </h3>
                <button onClick={() => setSelectedDate(null)} className="cursor-pointer" style={{ color: 'var(--color-text-muted)' }}>
                  <X size={16} />
                </button>
              </div>
              {getEventsForDate(selectedDate.getDate()).length === 0 ? (
                <p className="text-xs py-2" style={{ color: 'var(--color-text-muted)' }}>Không có sự kiện</p>
              ) : (
                getEventsForDate(selectedDate.getDate()).map(event => (
                  <div key={event.id} className="flex items-center gap-3 p-2 rounded-lg"
                    style={{ background: eventTypeConfig[event.type]?.bg || 'var(--color-primary-50)' }}>
                    <p className="text-sm font-medium flex-1" style={{ color: 'var(--color-text-primary)' }}>{event.title}</p>
                    <button onClick={() => handleDeleteEvent(event.id)} className="cursor-pointer p-1" style={{ color: 'var(--color-danger)' }}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Add Event Modal */}
      {showAddEvent && (
        <AddEventModal
          isOpen={showAddEvent}
          onClose={() => setShowAddEvent(false)}
          trees={trees}
          userId={firebaseUser?.uid || ''}
          onEventCreated={(event) => setEvents([...events, event as FamilyEvent])}
        />
      )}
    </div>
  );
}

// ==================== ADD EVENT MODAL ====================
function AddEventModal({
  isOpen, onClose, trees, userId, onEventCreated
}: {
  isOpen: boolean;
  onClose: () => void;
  trees: FamilyTree[];
  userId: string;
  onEventCreated: (event: Omit<FamilyEvent, 'createdAt'> & { id: string }) => void;
}) {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [type, setType] = useState<string>('custom');
  const [treeId, setTreeId] = useState(trees[0]?.id || '');
  const [isLunar, setIsLunar] = useState(false);
  const [description, setDescription] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const eventId = await createEvent({
      familyTreeId: treeId,
      title,
      date,
      type: type as any,
      isLunar,
      description: description || undefined,
      createdBy: userId,
    });
    onEventCreated({ id: eventId, familyTreeId: treeId, title, date, type: type as any, isLunar, description, createdBy: userId });
    onClose();
  };

  const inputStyle = {
    background: 'var(--color-primary-50)',
    border: '1.5px solid var(--color-border)',
    color: 'var(--color-text-primary)',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className="relative glass-card p-6 w-full max-w-md animate-scale-in" style={{ boxShadow: 'var(--shadow-xl)' }}>
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-bold" style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-text-primary)' }}>
            Thêm sự kiện
          </h3>
          <button onClick={onClose} className="cursor-pointer" style={{ color: 'var(--color-text-muted)' }}><X size={20} /></button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>Tên sự kiện *</label>
            <input type="text" value={title} onChange={e => setTitle(e.target.value)} required
              className="w-full px-4 py-2.5 rounded-xl text-sm outline-none" style={inputStyle} placeholder="VD: Giỗ ông nội" />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>Gia phả</label>
            <select value={treeId} onChange={e => setTreeId(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl text-sm outline-none cursor-pointer" style={inputStyle}>
              {trees.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>Loại sự kiện</label>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(eventTypeConfig).map(([key, cfg]) => (
                <button key={key} type="button" onClick={() => setType(key)}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium cursor-pointer transition-all duration-200"
                  style={{
                    background: type === key ? cfg.color : cfg.bg,
                    color: type === key ? 'white' : cfg.color,
                    border: `1px solid ${type === key ? cfg.color : 'transparent'}`,
                  }}>
                  <cfg.icon size={14} /> {cfg.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>Ngày</label>
            <input type="date" value={date} onChange={e => setDate(e.target.value)} required
              className="w-full px-4 py-2.5 rounded-xl text-sm outline-none" style={inputStyle} />
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={isLunar} onChange={e => setIsLunar(e.target.checked)}
              className="w-4 h-4 rounded" style={{ accentColor: 'var(--color-primary)' }} />
            <span className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>Ngày Âm lịch</span>
          </label>

          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>Ghi chú</label>
            <textarea value={description} onChange={e => setDescription(e.target.value)} rows={2}
              className="w-full px-4 py-2.5 rounded-xl text-sm outline-none resize-none" style={inputStyle}
              placeholder="Ghi chú thêm..." />
          </div>

          <button type="submit"
            className="w-full py-3 rounded-xl text-sm font-semibold text-white cursor-pointer"
            style={{ background: 'var(--color-primary)', boxShadow: '0 4px 14px rgba(8,145,178,0.3)' }}>
            Thêm sự kiện
          </button>
        </form>
      </div>
    </div>
  );
}
