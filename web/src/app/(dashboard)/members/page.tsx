'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuthContext';
import { getUserFamilyTrees, updateMember, deleteMember, createInvitation } from '@/lib/firestore';
import { FamilyTree, Member } from '@/lib/types';
import {
  Users, Search, ChevronDown, Edit3, Trash2, UserPlus, X,
  Mail, Phone, User, Filter, UserMinus
} from 'lucide-react';

export default function MembersPage() {
  const { firebaseUser } = useAuth();
  const [trees, setTrees] = useState<FamilyTree[]>([]);
  const [selectedTreeId, setSelectedTreeId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [showInviteModal, setShowInviteModal] = useState<{ memberId: string; memberName: string } | null>(null);

  useEffect(() => {
    async function load() {
      if (!firebaseUser) return;
      const userTrees = await getUserFamilyTrees(firebaseUser.uid);
      setTrees(userTrees);
      if (userTrees.length > 0) setSelectedTreeId(userTrees[0].id);
      setLoading(false);
    }
    load();
  }, [firebaseUser]);

  const selectedTree = trees.find(t => t.id === selectedTreeId);
  const members = selectedTree ? Object.values(selectedTree.members) : [];
  const filteredMembers = members.filter(m =>
    m.fullName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleDeleteMember = async (memberId: string) => {
    if (!selectedTreeId) return;
    if (!confirm('Bạn có chắc muốn xóa thành viên này?')) return;
    try {
      await deleteMember(selectedTreeId, memberId);
      const userTrees = await getUserFamilyTrees(firebaseUser!.uid);
      setTrees(userTrees);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleUpdateMember = async (memberId: string, updates: Partial<Member>) => {
    if (!selectedTreeId) return;
    await updateMember(selectedTreeId, memberId, updates);
    const userTrees = await getUserFamilyTrees(firebaseUser!.uid);
    setTrees(userTrees);
    setEditingMember(null);
  };

  const handleInvite = async (memberId: string, email?: string, phone?: string) => {
    if (!selectedTreeId || !firebaseUser) return;
    await createInvitation({
      familyTreeId: selectedTreeId,
      invitedBy: firebaseUser.uid,
      invitedEmail: email,
      invitedPhone: phone,
      targetMemberId: memberId,
      status: 'pending',
    });
    alert('Đã gửi lời mời thành công!');
    setShowInviteModal(null);
  };

  const handleUnlinkUser = async (memberId: string) => {
    if (!selectedTreeId) return;
    if (!confirm('Bạn có chắc muốn gỡ liên kết tài khoản?')) return;
    await updateMember(selectedTreeId, memberId, { linkedUserId: undefined });
    const userTrees = await getUserFamilyTrees(firebaseUser!.uid);
    setTrees(userTrees);
  };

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
            Quản lý Thành viên
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--color-text-muted)' }}>
            Xem, chỉnh sửa và mời thành viên gia đình
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        {/* Tree Selector */}
        <select
          value={selectedTreeId || ''}
          onChange={e => setSelectedTreeId(e.target.value)}
          className="px-4 py-2.5 rounded-xl text-sm outline-none cursor-pointer flex-shrink-0"
          style={{
            background: 'var(--color-bg-card)',
            border: '1.5px solid var(--color-border)',
            color: 'var(--color-text-primary)',
            minWidth: '200px',
          }}
        >
          {trees.map(t => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </select>

        {/* Search */}
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--color-text-muted)' }} />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Tìm kiếm thành viên..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm outline-none transition-all duration-200"
            style={{
              background: 'var(--color-bg-card)',
              border: '1.5px solid var(--color-border)',
              color: 'var(--color-text-primary)',
            }}
            onFocus={e => e.target.style.borderColor = 'var(--color-primary)'}
            onBlur={e => e.target.style.borderColor = 'var(--color-border)'}
          />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Tổng thành viên', value: members.length, color: 'var(--color-primary)', bg: 'var(--color-primary-50)' },
          { label: 'Đã liên kết', value: members.filter(m => m.linkedUserId).length, color: 'var(--color-success)', bg: 'var(--color-success-50)' },
          { label: 'Còn sống', value: members.filter(m => !m.isDeceased).length, color: 'var(--color-primary)', bg: 'var(--color-primary-50)' },
          { label: 'Đã mất', value: members.filter(m => m.isDeceased).length, color: '#6B7280', bg: '#F3F4F6' },
        ].map((stat, i) => (
          <div key={i} className="glass-card p-4" style={{ boxShadow: 'var(--shadow-sm)' }}>
            <p className="text-2xl font-bold" style={{ fontFamily: 'var(--font-heading)', color: stat.color }}>{stat.value}</p>
            <p className="text-xs mt-1" style={{ color: 'var(--color-text-muted)' }}>{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Members List */}
      <div className="glass-card overflow-hidden" style={{ boxShadow: 'var(--shadow-md)' }}>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr style={{ background: 'var(--color-primary-50)', borderBottom: '1px solid var(--color-border)' }}>
                {['Thành viên', 'Giới tính', 'Sinh', 'Trạng thái', 'Tài khoản', 'Thao tác'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold" style={{ color: 'var(--color-text-muted)' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredMembers.map((member, idx) => (
                <tr key={member.id} className="transition-colors duration-200 cursor-pointer"
                  style={{ borderBottom: '1px solid var(--color-border-light)' }}
                  onMouseEnter={e => { e.currentTarget.style.background = 'var(--color-primary-50)'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white ${member.isDeceased ? 'member-deceased' : ''}`}
                        style={{
                          background: member.gender === 'male'
                            ? 'linear-gradient(135deg, #0891B2, #22D3EE)'
                            : 'linear-gradient(135deg, #EC4899, #F472B6)',
                        }}>
                        {member.fullName[0]?.toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>{member.fullName}</p>
                        {member.notes && <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>{member.notes}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs px-2 py-1 rounded-full"
                      style={{
                        background: member.gender === 'male' ? 'var(--color-primary-50)' : '#FCE7F3',
                        color: member.gender === 'male' ? 'var(--color-primary)' : '#EC4899',
                      }}>
                      {member.gender === 'male' ? 'Nam' : 'Nữ'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                    {member.dateOfBirth || '—'}
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs px-2 py-1 rounded-full"
                      style={{
                        background: member.isDeceased ? '#F3F4F6' : 'var(--color-success-50)',
                        color: member.isDeceased ? '#6B7280' : 'var(--color-success)',
                      }}>
                      {member.isDeceased ? 'Đã mất' : 'Còn sống'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {member.linkedUserId ? (
                      <div className="flex items-center gap-2">
                        <span className="text-xs px-2 py-1 rounded-full"
                          style={{ background: 'var(--color-success-50)', color: 'var(--color-success)' }}>
                          Đã liên kết
                        </span>
                        <button onClick={() => handleUnlinkUser(member.id)}
                          className="p-1 cursor-pointer rounded" style={{ color: 'var(--color-text-muted)' }}
                          title="Gỡ liên kết">
                          <UserMinus size={14} />
                        </button>
                      </div>
                    ) : (
                      <button onClick={() => setShowInviteModal({ memberId: member.id, memberName: member.fullName })}
                        className="flex items-center gap-1 text-xs px-2 py-1 rounded-full cursor-pointer transition-all duration-200"
                        style={{ background: 'var(--color-primary-50)', color: 'var(--color-primary)' }}
                        onMouseEnter={e => { e.currentTarget.style.background = 'var(--color-primary)'; e.currentTarget.style.color = 'white'; }}
                        onMouseLeave={e => { e.currentTarget.style.background = 'var(--color-primary-50)'; e.currentTarget.style.color = 'var(--color-primary)'; }}>
                        <UserPlus size={12} /> Mời
                      </button>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <button onClick={() => setEditingMember(member)}
                        className="p-1.5 rounded-lg cursor-pointer transition-colors duration-200"
                        style={{ color: 'var(--color-primary)' }}
                        onMouseEnter={e => { e.currentTarget.style.background = 'var(--color-primary-50)'; }}
                        onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}>
                        <Edit3 size={14} />
                      </button>
                      {member.id !== selectedTree?.rootMemberId && (
                        <button onClick={() => handleDeleteMember(member.id)}
                          className="p-1.5 rounded-lg cursor-pointer transition-colors duration-200"
                          style={{ color: 'var(--color-danger)' }}
                          onMouseEnter={e => { e.currentTarget.style.background = 'var(--color-danger-50)'; }}
                          onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}>
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredMembers.length === 0 && (
          <div className="text-center py-12">
            <Users size={40} style={{ color: 'var(--color-primary-200)', margin: '0 auto 12px' }} />
            <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
              {searchQuery ? 'Không tìm thấy thành viên nào' : 'Chưa có thành viên nào'}
            </p>
          </div>
        )}
      </div>

      {/* Edit Member Modal */}
      {editingMember && (
        <EditMemberModal
          member={editingMember}
          onClose={() => setEditingMember(null)}
          onSave={(updates) => handleUpdateMember(editingMember.id, updates)}
        />
      )}

      {/* Invite Modal */}
      {showInviteModal && (
        <InviteModal
          memberName={showInviteModal.memberName}
          onClose={() => setShowInviteModal(null)}
          onInvite={(email, phone) => handleInvite(showInviteModal.memberId, email, phone)}
        />
      )}
    </div>
  );
}

// ==================== EDIT MEMBER MODAL ====================
function EditMemberModal({ member, onClose, onSave }: { member: Member; onClose: () => void; onSave: (updates: Partial<Member>) => void }) {
  const [fullName, setFullName] = useState(member.fullName);
  const [gender, setGender] = useState(member.gender);
  const [dateOfBirth, setDateOfBirth] = useState(member.dateOfBirth || '');
  const [isDeceased, setIsDeceased] = useState(member.isDeceased);
  const [dateOfDeath, setDateOfDeath] = useState(member.dateOfDeath || '');
  const [dateOfDeathLunar, setDateOfDeathLunar] = useState(member.dateOfDeathLunar || '');
  const [notes, setNotes] = useState(member.notes || '');

  const titleOptions = [
    '', 'Ông nội', 'Bà nội', 'Ông ngoại', 'Bà ngoại',
    'Bố', 'Mẹ', 'Bác', 'Chú', 'Cô', 'Cậu', 'Dì',
    'Anh', 'Chị', 'Em',
    'Con trai', 'Con gái', 'Con dâu', 'Con rể',
    'Cháu trai', 'Cháu gái', 'Chắt trai', 'Chắt gái',
    'Chồng', 'Vợ',
  ];

  const inputStyle = {
    background: 'var(--color-primary-50)',
    border: '1.5px solid var(--color-border)',
    color: 'var(--color-text-primary)',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className="relative glass-card p-6 w-full max-w-md animate-scale-in max-h-[90vh] overflow-y-auto" style={{ boxShadow: 'var(--shadow-xl)' }}>
        {/* Header with close button */}
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-bold" style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-text-primary)' }}>
            Chỉnh sửa thành viên
          </h3>
          <button onClick={onClose} className="cursor-pointer p-1.5 rounded-lg transition-colors duration-200 hover:bg-gray-100"
            style={{ color: 'var(--color-text-muted)' }}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={(e) => {
          e.preventDefault();
          onSave({ fullName, gender, dateOfBirth: dateOfBirth || undefined, isDeceased, dateOfDeath: dateOfDeath || undefined, dateOfDeathLunar: dateOfDeathLunar || undefined, notes: notes || undefined });
        }} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>Họ và tên</label>
            <input type="text" value={fullName} onChange={e => setFullName(e.target.value)} required
              className="w-full px-4 py-2.5 rounded-xl text-sm outline-none" style={inputStyle} />
          </div>

          {/* Danh xưng selector */}
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>Danh xưng</label>
            <div className="relative">
              <select
                value={notes}
                onChange={e => setNotes(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl text-sm outline-none appearance-none cursor-pointer"
                style={inputStyle}
              >
                <option value="">— Chọn danh xưng —</option>
                {titleOptions.filter(t => t).map(title => (
                  <option key={title} value={title}>{title}</option>
                ))}
              </select>
              <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--color-text-muted)' }} />
            </div>
            {/* Allow custom input if not in list */}
            {notes && !titleOptions.includes(notes) && (
              <p className="text-xs mt-1" style={{ color: 'var(--color-primary)' }}>Danh xưng tùy chỉnh: {notes}</p>
            )}
            <input type="text" value={notes} onChange={e => setNotes(e.target.value)}
              placeholder="Hoặc nhập danh xưng tùy chỉnh..."
              className="w-full px-4 py-2 rounded-xl text-sm outline-none mt-2" style={inputStyle} />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>Giới tính</label>
            <div className="flex gap-3">
              {(['male', 'female'] as const).map(g => (
                <button key={g} type="button" onClick={() => setGender(g)}
                  className="flex-1 py-2.5 rounded-xl text-sm font-medium cursor-pointer transition-all duration-200"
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
              className="w-full px-4 py-2.5 rounded-xl text-sm outline-none" style={inputStyle} />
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
                  className="w-full px-4 py-2.5 rounded-xl text-sm outline-none" style={inputStyle} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>Ngày giỗ Âm lịch</label>
                <input type="text" value={dateOfDeathLunar} onChange={e => setDateOfDeathLunar(e.target.value)}
                  placeholder="DD/MM" className="w-full px-4 py-2.5 rounded-xl text-sm outline-none" style={inputStyle} />
              </div>
            </div>
          )}

          {/* Action buttons */}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 py-3 rounded-xl text-sm font-semibold cursor-pointer transition-all duration-200"
              style={{ color: 'var(--color-text-secondary)', border: '1.5px solid var(--color-border)', background: 'var(--color-bg-card)' }}>
              Đóng
            </button>
            <button type="submit"
              className="flex-1 py-3 rounded-xl text-sm font-semibold text-white cursor-pointer transition-all duration-200"
              style={{ background: 'var(--color-primary)', boxShadow: '0 4px 14px rgba(8,145,178,0.3)' }}>
              Lưu thay đổi
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==================== INVITE MODAL ====================
function InviteModal({ memberName, onClose, onInvite }: { memberName: string; onClose: () => void; onInvite: (email?: string, phone?: string) => void }) {
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  const inputStyle = {
    background: 'var(--color-primary-50)',
    border: '1.5px solid var(--color-border)',
    color: 'var(--color-text-primary)',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className="relative glass-card p-6 w-full max-w-md animate-scale-in" style={{ boxShadow: 'var(--shadow-xl)' }}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold" style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-text-primary)' }}>
            Mời tài khoản
          </h3>
          <button onClick={onClose} className="cursor-pointer" style={{ color: 'var(--color-text-muted)' }}><X size={20} /></button>
        </div>
        <p className="text-sm mb-4" style={{ color: 'var(--color-text-secondary)' }}>
          Mời người dùng tham gia vào vị trí <strong>{memberName}</strong> trong gia phả
        </p>
        <div className="space-y-3">
          <div className="relative">
            <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--color-text-muted)' }} />
            <input type="email" value={email} onChange={e => setEmail(e.target.value)}
              placeholder="Email người được mời" className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm outline-none" style={inputStyle} />
          </div>
          <div className="text-center text-xs font-medium" style={{ color: 'var(--color-text-muted)' }}>hoặc</div>
          <div className="relative">
            <Phone size={16} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--color-text-muted)' }} />
            <input type="tel" value={phone} onChange={e => setPhone(e.target.value)}
              placeholder="Số điện thoại" className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm outline-none" style={inputStyle} />
          </div>
          <button onClick={() => onInvite(email || undefined, phone || undefined)}
            disabled={!email && !phone}
            className="w-full py-3 rounded-xl text-sm font-semibold text-white cursor-pointer"
            style={{
              background: (!email && !phone) ? 'var(--color-text-muted)' : 'var(--color-primary)',
              boxShadow: (!email && !phone) ? 'none' : '0 4px 14px rgba(8,145,178,0.3)',
            }}>
            <UserPlus size={16} className="inline mr-2" /> Gửi lời mời
          </button>
        </div>
      </div>
    </div>
  );
}
