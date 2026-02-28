'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuthContext';
import { updateUserProfile } from '@/lib/firestore';
import { getDefaultTitleRules } from '@/lib/relationship';
import { TitleRule, TitleRuleSet, RelationType } from '@/lib/types';
import { Tag, Save, RotateCcw, Edit3, X, Check, Info, Plus, Trash2 } from 'lucide-react';

const generationLabels: Record<number, string> = {
  [-3]: 'Cụ (3 đời trên)',
  [-2]: 'Ông Bà (2 đời trên)',
  [-1]: 'Bố Mẹ / Bác Chú Cô (1 đời trên)',
  [0]: 'Cùng đời (Anh/Chị/Em)',
  [1]: 'Con (1 đời dưới)',
  [2]: 'Cháu (2 đời dưới)',
  [3]: 'Chắt (3 đời dưới)',
};

const relationTypeLabels: Record<string, string> = {
  direct_parent: 'Cha/Mẹ trực tiếp',
  parent_sibling_older: 'Anh/chị của cha mẹ (Bác)',
  parent_sibling_younger_paternal: 'Em trai/gái cha (Chú/Cô)',
  parent_sibling_younger_maternal: 'Em trai/gái mẹ (Cậu/Dì)',
  grandparent: 'Ông/Bà',
  great_grandparent: 'Cụ',
  sibling_older: 'Anh/Chị',
  sibling_younger: 'Em',
  cousin: 'Anh/chị/em họ',
  child: 'Con',
  grandchild: 'Cháu',
  great_grandchild: 'Chắt',
  spouse: 'Vợ/Chồng',
  self: 'Bản thân',
  unknown: 'Không xác định',
};

const allRelationTypes: RelationType[] = [
  'direct_parent', 'parent_sibling_older', 'parent_sibling_younger_paternal',
  'parent_sibling_younger_maternal', 'grandparent', 'great_grandparent',
  'sibling_older', 'sibling_younger', 'cousin', 'child', 'grandchild',
  'great_grandchild', 'spouse', 'self', 'unknown',
];

export default function TitlesPage() {
  const { firebaseUser, userData, refreshUserData } = useAuth();
  const [rules, setRules] = useState<TitleRule[]>([]);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);

  // New rule form state
  const [newGeneration, setNewGeneration] = useState(0);
  const [newRelationType, setNewRelationType] = useState<RelationType>('unknown');
  const [newMaleTitle, setNewMaleTitle] = useState('');
  const [newFemaleTitle, setNewFemaleTitle] = useState('');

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
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (updated[index] as any)[field] = value;
    setRules(updated);
  };

  const handleAddRule = () => {
    if (!newMaleTitle.trim() || !newFemaleTitle.trim()) {
      alert('Vui lòng nhập đầy đủ danh xưng nam và nữ.');
      return;
    }
    const exists = rules.some(r => r.generation === newGeneration && r.relationType === newRelationType);
    if (exists) {
      alert('Đã tồn tại danh xưng với thế hệ và loại quan hệ này.');
      return;
    }
    const newRule: TitleRule = {
      generation: newGeneration,
      relationType: newRelationType,
      maleTitle: newMaleTitle.trim(),
      femaleTitle: newFemaleTitle.trim(),
    };
    setRules([...rules, newRule]);
    setNewGeneration(0);
    setNewRelationType('unknown');
    setNewMaleTitle('');
    setNewFemaleTitle('');
    setShowAddForm(false);
  };

  const handleDeleteRule = (index: number) => {
    if (!confirm('Bạn có chắc muốn xóa danh xưng này?')) return;
    const updated = [...rules];
    updated.splice(index, 1);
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

  const inputStyle = {
    background: 'var(--color-primary-50)',
    border: '1.5px solid var(--color-border)',
    color: 'var(--color-text-primary)',
  };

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
          <button onClick={() => setShowAddForm(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white cursor-pointer transition-all duration-200"
            style={{ background: 'var(--color-success)', boxShadow: '0 4px 14px rgba(5,150,105,0.3)' }}>
            <Plus size={16} /> Thêm mới
          </button>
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
            Bảng dưới đây cho phép tuỳ chỉnh cách gọi theo vùng miền hoặc gia đình. Bạn có thể thêm, sửa hoặc xóa danh xưng.
          </p>
        </div>
      </div>

      {/* Add Rule Modal */}
      {showAddForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={() => setShowAddForm(false)} />
          <div className="relative glass-card p-6 w-full max-w-md animate-scale-in" style={{ boxShadow: 'var(--shadow-xl)' }}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold" style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-text-primary)' }}>
                Thêm danh xưng mới
              </h3>
              <button onClick={() => setShowAddForm(false)} className="cursor-pointer p-1.5 rounded-lg transition-colors duration-200"
                style={{ color: 'var(--color-text-muted)' }}>
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>Thế hệ (G)</label>
                <select value={newGeneration} onChange={e => setNewGeneration(Number(e.target.value))}
                  className="w-full px-4 py-2.5 rounded-xl text-sm outline-none cursor-pointer" style={inputStyle}>
                  {[-3, -2, -1, 0, 1, 2, 3].map(g => (
                    <option key={g} value={g}>{generationLabels[g] || `G = ${g}`} (G = {g})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>Loại quan hệ</label>
                <select value={newRelationType} onChange={e => setNewRelationType(e.target.value as RelationType)}
                  className="w-full px-4 py-2.5 rounded-xl text-sm outline-none cursor-pointer" style={inputStyle}>
                  {allRelationTypes.map(rt => (
                    <option key={rt} value={rt}>{relationTypeLabels[rt] || rt}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>
                    <span style={{ color: 'var(--color-primary)' }}>♂</span> Danh xưng Nam
                  </label>
                  <input type="text" value={newMaleTitle} onChange={e => setNewMaleTitle(e.target.value)}
                    placeholder="VD: Ông" className="w-full px-4 py-2.5 rounded-xl text-sm outline-none" style={inputStyle} />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>
                    <span style={{ color: '#EC4899' }}>♀</span> Danh xưng Nữ
                  </label>
                  <input type="text" value={newFemaleTitle} onChange={e => setNewFemaleTitle(e.target.value)}
                    placeholder="VD: Bà" className="w-full px-4 py-2.5 rounded-xl text-sm outline-none" style={inputStyle} />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button onClick={() => setShowAddForm(false)}
                  className="flex-1 py-3 rounded-xl text-sm font-semibold cursor-pointer transition-all duration-200"
                  style={{ color: 'var(--color-text-secondary)', border: '1.5px solid var(--color-border)', background: 'var(--color-bg-card)' }}>
                  Hủy
                </button>
                <button onClick={handleAddRule}
                  className="flex-1 py-3 rounded-xl text-sm font-semibold text-white cursor-pointer transition-all duration-200"
                  style={{ background: 'var(--color-success)', boxShadow: '0 4px 14px rgba(5,150,105,0.3)' }}>
                  <Plus size={16} className="inline mr-1" /> Thêm
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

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
                        {relationTypeLabels[rule.relationType] || rule.relationType.replace(/_/g, ' ')}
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
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setEditingIndex(isEditing ? null : globalIdx)}
                        className="p-2 rounded-lg cursor-pointer transition-colors duration-200"
                        style={{ color: isEditing ? 'var(--color-success)' : 'var(--color-text-muted)' }}>
                        {isEditing ? <Check size={16} /> : <Edit3 size={16} />}
                      </button>
                      <button
                        onClick={() => handleDeleteRule(globalIdx)}
                        className="p-2 rounded-lg cursor-pointer transition-colors duration-200"
                        style={{ color: 'var(--color-text-muted)' }}
                        onMouseEnter={e => { e.currentTarget.style.color = 'var(--color-danger)'; }}
                        onMouseLeave={e => { e.currentTarget.style.color = 'var(--color-text-muted)'; }}
                        title="Xóa danh xưng">
                        <Trash2 size={16} />
                      </button>
                    </div>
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
