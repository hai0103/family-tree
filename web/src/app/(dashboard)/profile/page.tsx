'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuthContext';
import { updateUserProfile } from '@/lib/firestore';
import { updateProfile } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { UserCircle, Save, Camera, Calendar, Phone, Mail, Check, TreePine } from 'lucide-react';

export default function ProfilePage() {
  const { firebaseUser, userData, refreshUserData } = useAuth();
  const [displayName, setDisplayName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (userData) {
      setDisplayName(userData.displayName || '');
      setDateOfBirth(userData.dateOfBirth || '');
      setGender(userData.gender || 'male');
      setPhoneNumber(userData.phoneNumber || '');
    } else if (firebaseUser) {
      setDisplayName(firebaseUser.displayName || '');
    }
  }, [userData, firebaseUser]);

  const handleSave = async () => {
    if (!firebaseUser) return;
    setSaving(true);

    // Update Firebase Auth profile
    if (auth.currentUser) {
      await updateProfile(auth.currentUser, { displayName });
    }

    // Update Firestore
    await updateUserProfile(firebaseUser.uid, {
      displayName,
      dateOfBirth: dateOfBirth || undefined,
      gender,
      phoneNumber: phoneNumber || undefined,
    });

    await refreshUserData();
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const inputStyle = {
    background: 'var(--color-primary-50)',
    border: '1.5px solid var(--color-border)',
    color: 'var(--color-text-primary)',
  };

  return (
    <div className="animate-fade-in max-w-2xl">
      {/* Page Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold" style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-text-primary)' }}>
          Thông tin cá nhân
        </h1>
        <p className="text-sm mt-1" style={{ color: 'var(--color-text-muted)' }}>
          Quản lý thông tin cá nhân và tài khoản
        </p>
      </div>

      {/* Avatar Section */}
      <div className="glass-card p-6 mb-6" style={{ boxShadow: 'var(--shadow-md)' }}>
        <div className="flex items-center gap-6">
          <div className="relative group">
            <div className="w-24 h-24 rounded-2xl flex items-center justify-center text-3xl font-bold text-white"
              style={{
                background: 'linear-gradient(135deg, var(--color-primary), var(--color-primary-light))',
                boxShadow: '0 8px 32px rgba(8,145,178,0.25)',
              }}>
              {firebaseUser?.photoURL ? (
                <img src={firebaseUser.photoURL} alt="Avatar" className="w-full h-full rounded-2xl object-cover" />
              ) : (
                (displayName || 'U')[0].toUpperCase()
              )}
            </div>
            <div className="absolute inset-0 rounded-2xl flex items-center justify-center bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity duration-200 cursor-pointer">
              <Camera size={24} color="white" />
            </div>
          </div>
          <div>
            <h2 className="text-xl font-bold" style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-text-primary)' }}>
              {displayName || 'Người dùng'}
            </h2>
            <p className="text-sm mt-1" style={{ color: 'var(--color-text-muted)' }}>
              {firebaseUser?.email || userData?.phoneNumber || 'Chưa có thông tin liên hệ'}
            </p>
            <div className="flex items-center gap-2 mt-2">
              <TreePine size={14} style={{ color: 'var(--color-primary)' }} />
              <span className="text-xs" style={{ color: 'var(--color-primary)' }}>
                {userData?.familyTreeIds?.length || 0} gia phả
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Profile Form */}
      <div className="glass-card p-6" style={{ boxShadow: 'var(--shadow-md)' }}>
        <h3 className="text-base font-semibold mb-5" style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-text-primary)' }}>
          Chỉnh sửa thông tin
        </h3>

        <form onSubmit={(e) => { e.preventDefault(); handleSave(); }} className="space-y-5">
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>
              <UserCircle size={14} className="inline mr-1.5" />
              Họ và tên
            </label>
            <input type="text" value={displayName} onChange={e => setDisplayName(e.target.value)}
              className="w-full px-4 py-3 rounded-xl text-sm outline-none transition-all duration-200" style={inputStyle}
              onFocus={e => { e.target.style.borderColor = 'var(--color-primary)'; e.target.style.boxShadow = '0 0 0 3px rgba(8,145,178,0.1)'; }}
              onBlur={e => { e.target.style.borderColor = 'var(--color-border)'; e.target.style.boxShadow = 'none'; }}
              placeholder="Họ và tên" />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>
              Giới tính
            </label>
            <div className="flex gap-3">
              {(['male', 'female'] as const).map(g => (
                <button key={g} type="button" onClick={() => setGender(g)}
                  className="flex-1 py-3 rounded-xl text-sm font-medium cursor-pointer transition-all duration-200"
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
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>
              <Calendar size={14} className="inline mr-1.5" />
              Ngày sinh
            </label>
            <input type="date" value={dateOfBirth} onChange={e => setDateOfBirth(e.target.value)}
              className="w-full px-4 py-3 rounded-xl text-sm outline-none transition-all duration-200" style={inputStyle}
              onFocus={e => { e.target.style.borderColor = 'var(--color-primary)'; e.target.style.boxShadow = '0 0 0 3px rgba(8,145,178,0.1)'; }}
              onBlur={e => { e.target.style.borderColor = 'var(--color-border)'; e.target.style.boxShadow = 'none'; }} />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>
              <Phone size={14} className="inline mr-1.5" />
              Số điện thoại
            </label>
            <input type="tel" value={phoneNumber} onChange={e => setPhoneNumber(e.target.value)}
              className="w-full px-4 py-3 rounded-xl text-sm outline-none transition-all duration-200" style={inputStyle}
              onFocus={e => { e.target.style.borderColor = 'var(--color-primary)'; e.target.style.boxShadow = '0 0 0 3px rgba(8,145,178,0.1)'; }}
              onBlur={e => { e.target.style.borderColor = 'var(--color-border)'; e.target.style.boxShadow = 'none'; }}
              placeholder="0901234567" />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>
              <Mail size={14} className="inline mr-1.5" />
              Email
            </label>
            <input type="email" value={firebaseUser?.email || ''} disabled
              className="w-full px-4 py-3 rounded-xl text-sm outline-none cursor-not-allowed opacity-60"
              style={{ ...inputStyle, background: '#F1F5F9' }} />
            <p className="text-xs mt-1" style={{ color: 'var(--color-text-muted)' }}>Email được liên kết với tài khoản đăng nhập, không thể thay đổi</p>
          </div>

          {/* Account Info */}
          <div className="p-4 rounded-xl" style={{ background: 'var(--color-primary-50)', border: '1px solid var(--color-border)' }}>
            <p className="text-xs font-medium mb-2" style={{ color: 'var(--color-text-muted)' }}>Thông tin tài khoản</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>UID</p>
                <p className="text-xs font-mono truncate" style={{ color: 'var(--color-text-secondary)' }}>{firebaseUser?.uid}</p>
              </div>
              <div>
                <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>Số gia phả</p>
                <p className="text-sm font-semibold" style={{ color: 'var(--color-primary)' }}>{userData?.familyTreeIds?.length || 0}</p>
              </div>
            </div>
          </div>

          <button type="submit" disabled={saving}
            className="w-full py-3 rounded-xl text-sm font-semibold text-white cursor-pointer transition-all duration-200"
            style={{
              background: saved ? 'var(--color-success)' : 'var(--color-primary)',
              boxShadow: '0 4px 14px rgba(8,145,178,0.3)',
            }}>
            {saved ? <><Check size={16} className="inline mr-2" />Đã lưu</> : saving ? 'Đang lưu...' : <><Save size={16} className="inline mr-2" />Lưu thay đổi</>}
          </button>
        </form>
      </div>
    </div>
  );
}
