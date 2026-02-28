'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuthContext';
import { getUserFamilyTrees, createFamilyTree, addMember } from '@/lib/firestore';
import { calculateRelationship } from '@/lib/relationship';
import { FamilyTree, Member } from '@/lib/types';
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch';
import {
  Plus, ZoomIn, ZoomOut, Maximize2, ChevronDown,
  User, UserPlus, X, Heart, Calendar as CalIcon
} from 'lucide-react';

// ==================== MEMBER NODE COMPONENT ====================
function MemberNode({
  member,
  tree,
  currentUserMemberId,
  titleRules,
  onAddChild,
  onAddSpouse,
  onSelectMember,
}: {
  member: Member;
  tree: FamilyTree;
  currentUserMemberId?: string;
  titleRules: any;
  onAddChild: (parentId: string) => void;
  onAddSpouse: (memberId: string) => void;
  onSelectMember: (member: Member) => void;
}) {
  const relationship = currentUserMemberId
    ? calculateRelationship(tree.members, currentUserMemberId, member.id, titleRules)
    : null;

  const age = member.dateOfBirth
    ? member.isDeceased && member.dateOfDeath
      ? Math.floor(
          (new Date(member.dateOfDeath).getTime() - new Date(member.dateOfBirth).getTime()) / (365.25 * 24 * 60 * 60 * 1000)
        )
      : new Date().getFullYear() - new Date(member.dateOfBirth).getFullYear()
    : null;

  return (
    <div className="flex flex-col items-center">
      {/* Couple Row */}
      <div className="flex items-center gap-2">
        {/* Main Member Card */}
        <div
          className={`relative cursor-pointer transition-all duration-200 hover:shadow-lg group ${member.isDeceased ? 'member-deceased' : ''}`}
          style={{
            background: 'var(--color-bg-card)',
            borderRadius: 'var(--radius-lg)',
            border: `2px solid ${member.gender === 'male' ? 'var(--color-primary-200)' : '#FBCFE8'}`,
            padding: '12px',
            minWidth: '160px',
            boxShadow: 'var(--shadow-md)',
          }}
          onClick={() => onSelectMember(member)}
        >
          {/* Avatar */}
          <div className="flex items-center gap-3 mb-2">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 text-white text-sm font-bold"
              style={{
                background: member.gender === 'male'
                  ? 'linear-gradient(135deg, #0891B2, #22D3EE)'
                  : 'linear-gradient(135deg, #EC4899, #F472B6)',
              }}
            >
              {member.photoURL ? (
                <img src={member.photoURL} alt={member.fullName} className="w-full h-full rounded-full object-cover" />
              ) : (
                member.fullName[0]?.toUpperCase()
              )}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate" style={{ color: 'var(--color-text-primary)', fontFamily: 'var(--font-heading)' }}>
                {member.fullName}
              </p>
              {relationship && relationship.relationType !== 'self' && (
                <span className="text-xs px-1.5 py-0.5 rounded-full" style={{
                  background: 'var(--color-primary-50)',
                  color: 'var(--color-primary)',
                  fontSize: '10px',
                }}>
                  {relationship.title}
                </span>
              )}
            </div>
          </div>

          {/* Info Row */}
          <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--color-text-muted)' }}>
            {age !== null && (
              <span className="flex items-center gap-1">
                <CalIcon size={10} />
                {member.isDeceased ? `Mất lúc ${age} tuổi` : `${age} tuổi`}
              </span>
            )}
          </div>

          {member.isDeceased && member.dateOfDeathLunar && (
            <div className="mt-1 text-xs" style={{ color: 'var(--color-text-muted)', fontStyle: 'italic' }}>
              Ngày giỗ: {member.dateOfDeathLunar} (Âm lịch)
            </div>
          )}

          {/* Gender indicator */}
          <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center text-white"
            style={{ background: member.gender === 'male' ? 'var(--color-primary)' : '#EC4899', fontSize: '8px' }}>
            {member.gender === 'male' ? '♂' : '♀'}
          </div>

          {/* Linked user badge */}
          {member.linkedUserId && (
            <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center"
              style={{ background: 'var(--color-success)', border: '2px solid white' }}>
              <User size={10} color="white" />
            </div>
          )}

          {/* Action buttons on hover */}
          <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            <button onClick={(e) => { e.stopPropagation(); onAddChild(member.id); }}
              className="w-6 h-6 rounded-full flex items-center justify-center text-white cursor-pointer"
              style={{ background: 'var(--color-success)', fontSize: '10px' }}
              title="Thêm con">
              <Plus size={12} />
            </button>
            {!member.spouseId && (
              <button onClick={(e) => { e.stopPropagation(); onAddSpouse(member.id); }}
                className="w-6 h-6 rounded-full flex items-center justify-center text-white cursor-pointer"
                style={{ background: '#EC4899', fontSize: '10px' }}
                title="Thêm vợ/chồng">
                <Heart size={12} />
              </button>
            )}
          </div>
        </div>

        {/* Spouse Card (if exists) */}
        {member.spouseId && tree.members[member.spouseId] && (
          <>
            <div className="w-6 h-0.5" style={{ background: '#EC4899' }} />
            <Heart size={14} style={{ color: '#EC4899' }} />
            <div className="w-6 h-0.5" style={{ background: '#EC4899' }} />
            <MemberNode
              member={tree.members[member.spouseId]}
              tree={tree}
              currentUserMemberId={currentUserMemberId}
              titleRules={titleRules}
              onAddChild={onAddChild}
              onAddSpouse={onAddSpouse}
              onSelectMember={onSelectMember}
            />
          </>
        )}
      </div>

      {/* Children - filter out spouse nodes to avoid duplicates */}
      {member.childrenIds.length > 0 && (() => {
        const spouseIds = new Set(
          Object.values(tree.members)
            .filter(m => m.spouseId)
            .map(m => m.spouseId!)
        );
        const childNodes = member.childrenIds
          .filter(cid => tree.members[cid] && !spouseIds.has(cid))
          .sort((a, b) => (tree.members[a]?.birthOrder || 0) - (tree.members[b]?.birthOrder || 0));
        if (childNodes.length === 0) return null;
        return (
          <>
            {/* Vertical connector */}
            <div className="w-0.5 h-8" style={{ background: 'var(--color-primary-200)' }} />
            {/* Horizontal connector for multiple children */}
            {childNodes.length > 1 && (
              <div className="h-0.5" style={{
                background: 'var(--color-primary-200)',
                width: `${Math.max((childNodes.length - 1) * 200, 100)}px`,
              }} />
            )}
            <div className="flex gap-8 mt-0">
              {childNodes.map(childId => (
                <div key={childId} className="flex flex-col items-center">
                  <div className="w-0.5 h-4" style={{ background: 'var(--color-primary-200)' }} />
                  <MemberNode
                    member={tree.members[childId]}
                    tree={tree}
                    currentUserMemberId={currentUserMemberId}
                    titleRules={titleRules}
                    onAddChild={onAddChild}
                    onAddSpouse={onAddSpouse}
                    onSelectMember={onSelectMember}
                  />
                </div>
              ))}
            </div>
          </>
        );
      })()}
    </div>
  );
}

// ==================== ADD MEMBER MODAL ====================
function AddMemberModal({
  isOpen,
  onClose,
  onSubmit,
  parentId,
  isSpouse,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: Partial<Member>) => void;
  parentId: string;
  isSpouse: boolean;
}) {
  const [fullName, setFullName] = useState('');
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [isDeceased, setIsDeceased] = useState(false);
  const [dateOfDeath, setDateOfDeath] = useState('');
  const [dateOfDeathLunar, setDateOfDeathLunar] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      fullName,
      gender,
      dateOfBirth: dateOfBirth || undefined,
      isDeceased,
      dateOfDeath: isDeceased ? dateOfDeath || undefined : undefined,
      dateOfDeathLunar: isDeceased ? dateOfDeathLunar || undefined : undefined,
    });
    setFullName('');
    setGender('male');
    setDateOfBirth('');
    setIsDeceased(false);
    setDateOfDeath('');
    setDateOfDeathLunar('');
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
            {isSpouse ? 'Thêm vợ/chồng' : 'Thêm thành viên'}
          </h3>
          <button onClick={onClose} className="cursor-pointer p-1 rounded-lg transition-colors" style={{ color: 'var(--color-text-muted)' }}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>Họ và tên *</label>
            <input type="text" value={fullName} onChange={e => setFullName(e.target.value)} required
              className="w-full px-4 py-2.5 rounded-xl text-sm outline-none transition-all duration-200" style={inputStyle}
              onFocus={e => e.target.style.borderColor = 'var(--color-primary)'}
              onBlur={e => e.target.style.borderColor = 'var(--color-border)'}
              placeholder="Nhập họ tên" />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>Giới tính</label>
            <div className="flex gap-3">
              {(['male', 'female'] as const).map(g => (
                <button key={g} type="button" onClick={() => setGender(g)}
                  className="flex-1 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer"
                  style={{
                    background: gender === g ? (g === 'male' ? 'var(--color-primary)' : '#EC4899') : 'var(--color-primary-50)',
                    color: gender === g ? 'white' : 'var(--color-text-secondary)',
                    border: `1.5px solid ${gender === g ? 'transparent' : 'var(--color-border)'}`,
                  }}>
                  {g === 'male' ? '♂ Nam' : '♀ Nữ'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>Ngày sinh</label>
            <input type="date" value={dateOfBirth} onChange={e => setDateOfBirth(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl text-sm outline-none transition-all duration-200" style={inputStyle} />
          </div>

          <div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={isDeceased} onChange={e => setIsDeceased(e.target.checked)}
                className="w-4 h-4 rounded" style={{ accentColor: 'var(--color-primary)' }} />
              <span className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>Đã qua đời</span>
            </label>
          </div>

          {isDeceased && (
            <div className="space-y-3 animate-fade-in">
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>Ngày mất (Dương lịch)</label>
                <input type="date" value={dateOfDeath} onChange={e => setDateOfDeath(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl text-sm outline-none transition-all duration-200" style={inputStyle} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>Ngày giỗ Âm lịch (VD: 15/7)</label>
                <input type="text" value={dateOfDeathLunar} onChange={e => setDateOfDeathLunar(e.target.value)}
                  placeholder="DD/MM" className="w-full px-4 py-2.5 rounded-xl text-sm outline-none transition-all duration-200" style={inputStyle} />
              </div>
            </div>
          )}

          <button type="submit"
            className="w-full py-3 rounded-xl text-sm font-semibold text-white cursor-pointer transition-all duration-200"
            style={{ background: 'var(--color-success)', boxShadow: '0 4px 14px rgba(5,150,105,0.3)' }}>
            <UserPlus size={16} className="inline mr-2" />
            {isSpouse ? 'Thêm vợ/chồng' : 'Thêm thành viên'}
          </button>
        </form>
      </div>
    </div>
  );
}

// ==================== CREATE TREE MODAL ====================
function CreateTreeModal({
  isOpen,
  onClose,
  onSubmit,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (name: string, description: string, rootName: string, rootGender: 'male' | 'female') => void;
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [rootName, setRootName] = useState('');
  const [rootGender, setRootGender] = useState<'male' | 'female'>('male');

  if (!isOpen) return null;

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
            Tạo gia phả mới
          </h3>
          <button onClick={onClose} className="cursor-pointer p-1" style={{ color: 'var(--color-text-muted)' }}><X size={20} /></button>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); onSubmit(name, description, rootName, rootGender); onClose(); }} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>Tên gia phả *</label>
            <input type="text" value={name} onChange={e => setName(e.target.value)} required
              placeholder="VD: Gia phả họ Nguyễn"
              className="w-full px-4 py-2.5 rounded-xl text-sm outline-none" style={inputStyle} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>Mô tả</label>
            <textarea value={description} onChange={e => setDescription(e.target.value)}
              placeholder="Mô tả ngắn về gia phả..." rows={2}
              className="w-full px-4 py-2.5 rounded-xl text-sm outline-none resize-none" style={inputStyle} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>Người gốc (đời đầu tiên) *</label>
            <input type="text" value={rootName} onChange={e => setRootName(e.target.value)} required
              placeholder="Họ tên người gốc"
              className="w-full px-4 py-2.5 rounded-xl text-sm outline-none" style={inputStyle} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>Giới tính người gốc</label>
            <div className="flex gap-3">
              {(['male', 'female'] as const).map(g => (
                <button key={g} type="button" onClick={() => setRootGender(g)}
                  className="flex-1 py-2.5 rounded-xl text-sm font-medium cursor-pointer"
                  style={{
                    background: rootGender === g ? (g === 'male' ? 'var(--color-primary)' : '#EC4899') : 'var(--color-primary-50)',
                    color: rootGender === g ? 'white' : 'var(--color-text-secondary)',
                    border: `1.5px solid ${rootGender === g ? 'transparent' : 'var(--color-border)'}`,
                  }}>
                  {g === 'male' ? '♂ Nam' : '♀ Nữ'}
                </button>
              ))}
            </div>
          </div>
          <button type="submit"
            className="w-full py-3 rounded-xl text-sm font-semibold text-white cursor-pointer"
            style={{ background: 'var(--color-primary)', boxShadow: '0 4px 14px rgba(8,145,178,0.3)' }}>
            Tạo gia phả
          </button>
        </form>
      </div>
    </div>
  );
}

// ==================== MAIN TREE PAGE ====================
export default function TreePage() {
  const { firebaseUser, userData } = useAuth();
  const [trees, setTrees] = useState<FamilyTree[]>([]);
  const [selectedTree, setSelectedTree] = useState<FamilyTree | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [addMemberModal, setAddMemberModal] = useState<{ isOpen: boolean; parentId: string; isSpouse: boolean }>({
    isOpen: false, parentId: '', isSpouse: false,
  });
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [showTreeSelector, setShowTreeSelector] = useState(false);

  const loadTrees = useCallback(async () => {
    if (!firebaseUser) return;
    setLoading(true);
    const userTrees = await getUserFamilyTrees(firebaseUser.uid);
    setTrees(userTrees);
    if (userTrees.length > 0 && !selectedTree) {
      setSelectedTree(userTrees[0]);
    }
    setLoading(false);
  }, [firebaseUser, selectedTree]);

  useEffect(() => {
    loadTrees();
  }, [loadTrees]);

  const handleCreateTree = async (name: string, description: string, rootName: string, rootGender: 'male' | 'female') => {
    if (!firebaseUser) return;
    await createFamilyTree(firebaseUser.uid, name, description, {
      fullName: rootName,
      gender: rootGender,
      isDeceased: false,
    });
    await loadTrees();
  };

  const handleAddMember = async (data: Partial<Member>) => {
    if (!selectedTree) return;
    await addMember(
      selectedTree.id,
      {
        fullName: data.fullName || 'Thành viên',
        gender: data.gender || 'male',
        dateOfBirth: data.dateOfBirth,
        dateOfDeath: data.dateOfDeath,
        dateOfDeathLunar: data.dateOfDeathLunar,
        isDeceased: data.isDeceased || false,
      },
      addMemberModal.parentId,
      addMemberModal.isSpouse
    );
    await loadTrees();
    // Refresh selected tree
    const updated = await getUserFamilyTrees(firebaseUser!.uid);
    const current = updated.find(t => t.id === selectedTree.id);
    if (current) setSelectedTree(current);
  };

  // Find current user's member node in tree
  const currentUserMemberId = selectedTree
    ? Object.values(selectedTree.members).find(m => m.linkedUserId === firebaseUser?.uid)?.id
    : undefined;

  if (loading) {
    return (
      <div className="text-center py-20">
        <div className="w-12 h-12 mx-auto mb-3 rounded-full skeleton" />
        <div className="w-40 h-4 mx-auto skeleton" />
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-text-primary)' }}>
            Sơ đồ Gia phả
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--color-text-muted)' }}>
            Xem và quản lý sơ đồ phả hệ gia đình
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Tree Selector */}
          {trees.length > 0 && (
            <div className="relative">
              <button onClick={() => setShowTreeSelector(!showTreeSelector)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium cursor-pointer transition-all duration-200"
                style={{
                  background: 'var(--color-bg-card)',
                  border: '1.5px solid var(--color-border)',
                  color: 'var(--color-text-primary)',
                }}>
                {selectedTree?.name || 'Chọn gia phả'}
                <ChevronDown size={16} />
              </button>
              {showTreeSelector && (
                <div className="absolute right-0 top-full mt-2 w-64 rounded-xl overflow-hidden animate-scale-in z-20"
                  style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-lg)' }}>
                  {trees.map(tree => (
                    <button key={tree.id}
                      onClick={() => { setSelectedTree(tree); setShowTreeSelector(false); }}
                      className="w-full text-left px-4 py-3 text-sm cursor-pointer transition-colors duration-200"
                      style={{
                        color: tree.id === selectedTree?.id ? 'var(--color-primary)' : 'var(--color-text-primary)',
                        background: tree.id === selectedTree?.id ? 'var(--color-primary-50)' : 'transparent',
                        borderBottom: '1px solid var(--color-border-light)',
                      }}
                      onMouseEnter={e => { if (tree.id !== selectedTree?.id) e.currentTarget.style.background = 'var(--color-primary-50)'; }}
                      onMouseLeave={e => { if (tree.id !== selectedTree?.id) e.currentTarget.style.background = 'transparent'; }}
                    >
                      <p className="font-medium">{tree.name}</p>
                      {tree.description && <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-muted)' }}>{tree.description}</p>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <button onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white cursor-pointer transition-all duration-200"
            style={{ background: 'var(--color-success)', boxShadow: '0 4px 14px rgba(5,150,105,0.3)' }}>
            <Plus size={16} />
            Tạo mới
          </button>
        </div>
      </div>

      {/* Tree Content */}
      {!selectedTree ? (
        <div className="text-center py-20 glass-card" style={{ boxShadow: 'var(--shadow-md)' }}>
          <div className="w-20 h-20 mx-auto mb-4 rounded-2xl flex items-center justify-center"
            style={{ background: 'var(--color-primary-50)' }}>
            <User size={40} style={{ color: 'var(--color-primary-200)' }} />
          </div>
          <h3 className="text-lg font-semibold mb-2" style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-text-primary)' }}>
            Chưa có gia phả nào
          </h3>
          <p className="text-sm mb-6" style={{ color: 'var(--color-text-muted)' }}>
            Tạo gia phả đầu tiên để bắt đầu quản lý phả hệ gia đình
          </p>
          <button onClick={() => setShowCreateModal(true)}
            className="px-6 py-3 rounded-xl text-sm font-semibold text-white cursor-pointer"
            style={{ background: 'var(--color-primary)', boxShadow: '0 4px 14px rgba(8,145,178,0.3)' }}>
            <Plus size={16} className="inline mr-2" />
            Tạo gia phả
          </button>
        </div>
      ) : (
        <div className="glass-card overflow-hidden" style={{ boxShadow: 'var(--shadow-md)', minHeight: '500px' }}>
          <TransformWrapper
            initialScale={0.8}
            minScale={0.3}
            maxScale={2}
            centerOnInit
          >
            {({ zoomIn, zoomOut, resetTransform }) => (
              <>
                {/* Zoom Controls */}
                <div className="absolute top-4 right-4 z-10 flex flex-col gap-2">
                  <button onClick={() => zoomIn()}
                    className="w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer transition-all duration-200"
                    style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-sm)' }}>
                    <ZoomIn size={18} style={{ color: 'var(--color-text-primary)' }} />
                  </button>
                  <button onClick={() => zoomOut()}
                    className="w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer transition-all duration-200"
                    style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-sm)' }}>
                    <ZoomOut size={18} style={{ color: 'var(--color-text-primary)' }} />
                  </button>
                  <button onClick={() => resetTransform()}
                    className="w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer transition-all duration-200"
                    style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-sm)' }}>
                    <Maximize2 size={18} style={{ color: 'var(--color-text-primary)' }} />
                  </button>
                </div>

                <TransformComponent wrapperStyle={{ width: '100%', height: '600px' }}
                  contentStyle={{ padding: '60px', display: 'flex', justifyContent: 'center' }}>
                  {selectedTree.members[selectedTree.rootMemberId] && (
                    <MemberNode
                      member={selectedTree.members[selectedTree.rootMemberId]}
                      tree={selectedTree}
                      currentUserMemberId={currentUserMemberId}
                      titleRules={userData?.titleRules || { rules: [] }}
                      onAddChild={(parentId) =>
                        setAddMemberModal({ isOpen: true, parentId, isSpouse: false })
                      }
                      onAddSpouse={(memberId) =>
                        setAddMemberModal({ isOpen: true, parentId: memberId, isSpouse: true })
                      }
                      onSelectMember={setSelectedMember}
                    />
                  )}
                </TransformComponent>
              </>
            )}
          </TransformWrapper>

          {/* Members count badge */}
          <div className="absolute bottom-4 left-4 px-3 py-1.5 rounded-lg text-xs font-medium"
            style={{ background: 'var(--color-primary-50)', color: 'var(--color-primary)', border: '1px solid var(--color-border)' }}>
            {Object.keys(selectedTree.members).length} thành viên
          </div>
        </div>
      )}

      {/* Member Detail Sidebar */}
      {selectedMember && (
        <div className="fixed top-0 right-0 bottom-0 w-80 z-40 animate-slide-right"
          style={{ background: 'var(--color-bg-card)', borderLeft: '1px solid var(--color-border)', boxShadow: 'var(--shadow-xl)' }}>
          <div className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold" style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-text-primary)' }}>
                Chi tiết
              </h3>
              <button onClick={() => setSelectedMember(null)} className="cursor-pointer" style={{ color: 'var(--color-text-muted)' }}>
                <X size={20} />
              </button>
            </div>

            <div className="text-center mb-6">
              <div className="w-16 h-16 rounded-full mx-auto mb-3 flex items-center justify-center text-xl font-bold text-white"
                style={{
                  background: selectedMember.gender === 'male'
                    ? 'linear-gradient(135deg, #0891B2, #22D3EE)'
                    : 'linear-gradient(135deg, #EC4899, #F472B6)',
                }}>
                {selectedMember.fullName[0]?.toUpperCase()}
              </div>
              <h4 className="text-base font-semibold" style={{ color: 'var(--color-text-primary)' }}>{selectedMember.fullName}</h4>
              <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
                {selectedMember.gender === 'male' ? 'Nam' : 'Nữ'}
                {selectedMember.isDeceased && ' • Đã mất'}
              </p>
            </div>

            <div className="space-y-3">
              {selectedMember.dateOfBirth && (
                <div className="p-3 rounded-xl" style={{ background: 'var(--color-primary-50)' }}>
                  <p className="text-xs font-medium mb-1" style={{ color: 'var(--color-text-muted)' }}>Ngày sinh</p>
                  <p className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>{selectedMember.dateOfBirth}</p>
                </div>
              )}
              {selectedMember.spouseId && selectedTree?.members[selectedMember.spouseId] && (
                <div className="p-3 rounded-xl" style={{ background: '#FCE7F3' }}>
                  <p className="text-xs font-medium mb-1 flex items-center gap-1" style={{ color: 'var(--color-text-muted)' }}>
                    <Heart size={12} style={{ color: '#EC4899' }} /> Vợ/Chồng
                  </p>
                  <p className="text-sm font-medium" style={{ color: '#EC4899' }}>
                    {selectedTree.members[selectedMember.spouseId].fullName}
                  </p>
                </div>
              )}
              {selectedMember.isDeceased && selectedMember.dateOfDeath && (
                <div className="p-3 rounded-xl" style={{ background: 'var(--color-danger-50)' }}>
                  <p className="text-xs font-medium mb-1" style={{ color: 'var(--color-text-muted)' }}>Ngày mất</p>
                  <p className="text-sm font-medium" style={{ color: 'var(--color-danger)' }}>{selectedMember.dateOfDeath}</p>
                  {selectedMember.dateOfDeathLunar && (
                    <p className="text-xs mt-1" style={{ color: 'var(--color-text-muted)' }}>Âm lịch: {selectedMember.dateOfDeathLunar}</p>
                  )}
                </div>
              )}
              {selectedMember.notes && (
                <div className="p-3 rounded-xl" style={{ background: 'var(--color-primary-50)' }}>
                  <p className="text-xs font-medium mb-1" style={{ color: 'var(--color-text-muted)' }}>Danh xưng</p>
                  <p className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>{selectedMember.notes}</p>
                </div>
              )}
              {selectedMember.linkedUserId && (
                <div className="p-3 rounded-xl" style={{ background: 'var(--color-success-50)' }}>
                  <p className="text-xs font-medium mb-1" style={{ color: 'var(--color-text-muted)' }}>Tài khoản liên kết</p>
                  <p className="text-sm font-medium" style={{ color: 'var(--color-success)' }}>Đã liên kết</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <CreateTreeModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSubmit={handleCreateTree}
      />
      <AddMemberModal
        isOpen={addMemberModal.isOpen}
        onClose={() => setAddMemberModal({ isOpen: false, parentId: '', isSpouse: false })}
        onSubmit={handleAddMember}
        parentId={addMemberModal.parentId}
        isSpouse={addMemberModal.isSpouse}
      />
    </div>
  );
}
