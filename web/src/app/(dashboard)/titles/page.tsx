'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuthContext';
import { updateUserProfile } from '@/lib/firestore';
import { getDefaultTitleRules } from '@/lib/relationship';
import { TitleRule, TitleRuleSet } from '@/lib/types';
import { Tag, Save, RotateCcw, Edit3, X, Check, Info } from 'lucide-react';

const generationLabels: Record<number, string> = {
  [-3]: 'Cụ (3 đời trên)',
  [-2]: 'Ông Bà (2 đời trên)',
  [-1]: 'Bố Mẹ / Bác Chú Cô (1 đời trên)',
  [0]: 'Cùng đời (Anh/Chị/Em)',
  [1]: 'Con (1 đời dưới)',
  [2]: 'Cháu (2 đời dưới)',
  [3]: 'Chắt (3 đời dưới)',
};

export default function TitlesPage() {
  const { firebaseUser, userData, refreshUserData } = useAuth();
  const [rules, setRules] = useState<TitleRule[]>([]);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (userData?.titleRules?.rules) {
      setRules([...userData.titleRules.rules]);
    } else {
      setRules(getDefaultTitleRules().rules);
    }
  }, [userData]);

  const handleSave = async () => {
    if (!firebaseUser) return;
    setSaving(true);
    const titleRules: TitleRuleSet = { rules };
    await updateUserProfile(firebaseUser.uid, { titleRules });
    await refreshUserData();
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleReset = () => {
    if (confirm('Bạn có chắc muốn đặt lại danh xưng về mặc định?')) {
      setRules(getDefaultTitleRules().rules);
    }
  };

  const updateRule = (index: number, field: keyof TitleRule, value: string | number) => {
    const updated = [...rules];
    (updated[index] as any)[field] = value;
    setRules(updated);
  };

  // Group rules by generation
  const groupedRules: Record<number, { rules: TitleRule[]; indices: number[] }> = {};
  rules.forEach((rule, index) => {
    const gen = rule.generation;
    if (!groupedRules[gen]) groupedRules[gen] = { rules: [], indices: [] };
    groupedRules[gen].rules.push(rule);
    groupedRules[gen].indices.push(index);
  });

  const sortedGenerations = Object.keys(groupedRules).map(Number).sort((a, b) => a - b);

  return (
    <div className="animate-fade-in max-w-4xl">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-text-primary)' }}>
            Quản lý Danh xưng
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--color-text-muted)' }}>
            Tuỳ chỉnh cách gọi các mối quan hệ trong gia phả
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={handleReset}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium cursor-pointer transition-all duration-200"
            style={{ color: 'var(--color-text-secondary)', border: '1.5px solid var(--color-border)', background: 'var(--color-bg-card)' }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--color-primary)'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--color-border)'; }}>
            <RotateCcw size={16} /> Mặc định
          </button>
          <button onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white cursor-pointer"
            style={{
              background: saved ? 'var(--color-success)' : 'var(--color-primary)',
              boxShadow: '0 4px 14px rgba(8,145,178,0.3)',
            }}>
            {saved ? <><Check size={16} /> Đã lưu</> : saving ? 'Đang lưu...' : <><Save size={16} /> Lưu thay đổi</>}
          </button>
        </div>
      </div>

      {/* Info Box */}
      <div className="glass-card p-4 mb-6 flex items-start gap-3" style={{ boxShadow: 'var(--shadow-sm)', borderLeft: '4px solid var(--color-primary)' }}>
        <Info size={20} style={{ color: 'var(--color-primary)', flexShrink: 0, marginTop: '2px' }} />
        <div>
          <p className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>
            Danh xưng được tính toán động
          </p>
          <p className="text-xs mt-1" style={{ color: 'var(--color-text-muted)' }}>
            Hệ thống tự động tính danh xưng dựa trên vị trí của bạn trong sơ đồ gia phả.
            Bảng dưới đây cho phép tuỳ chỉnh cách gọi theo vùng miền hoặc gia đình.
          </p>
        </div>
      </div>

      {/* Rules by Generation */}
      <div className="space-y-4">
        {sortedGenerations.map(gen => (
          <div key={gen} className="glass-card overflow-hidden" style={{ boxShadow: 'var(--shadow-md)' }}>
            <div className="px-5 py-3 flex items-center gap-2"
              style={{
                background: gen === 0 ? 'var(--color-primary-50)'
                  : gen < 0 ? '#FFF7ED'
                  : '#ECFDF5',
                borderBottom: '1px solid var(--color-border)',
              }}>
              <Tag size={16} style={{
                color: gen === 0 ? 'var(--color-primary)'
                  : gen < 0 ? '#D97706'
                  : 'var(--color-success)',
              }} />
              <h3 className="text-sm font-semibold" style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-text-primary)' }}>
                {generationLabels[gen] || `Thế hệ ${gen > 0 ? '+' : ''}${gen}`}
              </h3>
              <span className="text-xs px-2 py-0.5 rounded-full ml-auto"
                style={{
                  background: gen === 0 ? 'var(--color-primary)' : gen < 0 ? '#D97706' : 'var(--color-success)',
                  color: 'white',
                }}>
                G = {gen}
              </span>
            </div>

            <div className="divide-y" style={{ borderColor: 'var(--color-border-light)' }}>
              {groupedRules[gen].rules.map((rule, ruleIdx) => {
                const globalIdx = groupedRules[gen].indices[ruleIdx];
                const isEditing = editingIndex === globalIdx;

                return (
                  <div key={globalIdx} className="flex items-center gap-4 px-5 py-3 transition-colors duration-200"
                    onMouseEnter={e => { e.currentTarget.style.background = 'var(--color-primary-50)'; }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}>
                    <div className="flex-1">
                      <p className="text-xs font-medium mb-1" style={{ color: 'var(--color-text-muted)' }}>
                        {rule.relationType.replace(/_/g, ' ')}
                      </p>
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                          <span className="text-xs" style={{ color: 'var(--color-primary)' }}>♂</span>
                          {isEditing ? (
                            <input type="text" value={rule.maleTitle} onChange={e => updateRule(globalIdx, 'maleTitle', e.target.value)}
                              className="px-2 py-1 rounded-lg text-sm outline-none w-24"
                              style={{ background: 'var(--color-primary-50)', border: '1px solid var(--color-primary)', color: 'var(--color-text-primary)' }} />
                          ) : (
                            <span className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>{rule.maleTitle}</span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs" style={{ color: '#EC4899' }}>♀</span>
                          {isEditing ? (
                            <input type="text" value={rule.femaleTitle} onChange={e => updateRule(globalIdx, 'femaleTitle', e.target.value)}
                              className="px-2 py-1 rounded-lg text-sm outline-none w-24"
                              style={{ background: '#FCE7F3', border: '1px solid #EC4899', color: 'var(--color-text-primary)' }} />
                          ) : (
                            <span className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>{rule.femaleTitle}</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => setEditingIndex(isEditing ? null : globalIdx)}
                      className="p-2 rounded-lg cursor-pointer transition-colors duration-200"
                      style={{ color: isEditing ? 'var(--color-success)' : 'var(--color-text-muted)' }}>
                      {isEditing ? <Check size={16} /> : <Edit3 size={16} />}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
