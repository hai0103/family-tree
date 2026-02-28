import {
  doc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  arrayUnion,
  arrayRemove,
  serverTimestamp,
  onSnapshot,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from './firebase';
import { FamilyTree, Member, FamilyEvent, Invitation, AppUser } from './types';

// ===================== FAMILY TREE =====================

/**
 * Create a new family tree
 */
export async function createFamilyTree(
  userId: string,
  name: string,
  description: string,
  rootMember: Omit<Member, 'id' | 'childrenIds'>
): Promise<string> {
  const treeRef = doc(collection(db, 'familyTrees'));
  const rootId = `member_${Date.now()}`;

  const rootMemberData: Member = {
    ...rootMember,
    id: rootId,
    childrenIds: [],
  };

  const treeData = {
    id: treeRef.id,
    name,
    description,
    createdBy: userId,
    rootMemberId: rootId,
    members: { [rootId]: rootMemberData },
    createdAt: serverTimestamp(),
  };

  await setDoc(treeRef, treeData);

  // Add tree to user's list
  const userRef = doc(db, 'users', userId);
  await updateDoc(userRef, {
    familyTreeIds: arrayUnion(treeRef.id),
  });

  return treeRef.id;
}

/**
 * Get a family tree by ID
 */
export async function getFamilyTree(treeId: string): Promise<FamilyTree | null> {
  const treeRef = doc(db, 'familyTrees', treeId);
  const snap = await getDoc(treeRef);
  return snap.exists() ? (snap.data() as FamilyTree) : null;
}

/**
 * Listen to real-time updates on a family tree
 */
export function onFamilyTreeChange(treeId: string, callback: (tree: FamilyTree | null) => void): Unsubscribe {
  const treeRef = doc(db, 'familyTrees', treeId);
  return onSnapshot(treeRef, (snap) => {
    callback(snap.exists() ? (snap.data() as FamilyTree) : null);
  });
}

/**
 * Get all family trees for a user
 */
export async function getUserFamilyTrees(userId: string): Promise<FamilyTree[]> {
  const userData = await getDoc(doc(db, 'users', userId));
  if (!userData.exists()) return [];

  const user = userData.data() as AppUser;
  const trees: FamilyTree[] = [];

  for (const treeId of user.familyTreeIds || []) {
    const tree = await getFamilyTree(treeId);
    if (tree) trees.push(tree);
  }

  return trees;
}

/**
 * Add a member to a family tree
 */
export async function addMember(
  treeId: string,
  member: Omit<Member, 'id' | 'childrenIds'>,
  parentId?: string,
  asSpouse?: boolean
): Promise<string> {
  const memberId = `member_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
  const treeRef = doc(db, 'familyTrees', treeId);
  const tree = await getFamilyTree(treeId);
  if (!tree) throw new Error('Family tree not found');

  const newMember: Member = {
    ...member,
    id: memberId,
    parentId: asSpouse ? undefined : parentId,
    childrenIds: [],
  };

  const updatedMembers = { ...tree.members, [memberId]: newMember };

  // If adding as child, update parent's childrenIds
  if (parentId && !asSpouse && updatedMembers[parentId]) {
    updatedMembers[parentId] = {
      ...updatedMembers[parentId],
      childrenIds: [...updatedMembers[parentId].childrenIds, memberId],
    };
  }

  // If adding as spouse, link the two
  if (asSpouse && parentId && updatedMembers[parentId]) {
    updatedMembers[parentId] = { ...updatedMembers[parentId], spouseId: memberId };
    updatedMembers[memberId] = { ...updatedMembers[memberId], spouseId: parentId };
  }

  await updateDoc(treeRef, { members: updatedMembers });
  return memberId;
}

/**
 * Update a member in a family tree
 */
export async function updateMember(
  treeId: string,
  memberId: string,
  updates: Partial<Member>
): Promise<void> {
  const tree = await getFamilyTree(treeId);
  if (!tree || !tree.members[memberId]) throw new Error('Member not found');

  const updatedMember = { ...tree.members[memberId], ...updates, id: memberId };
  const updatedMembers = { ...tree.members, [memberId]: updatedMember };

  await updateDoc(doc(db, 'familyTrees', treeId), { members: updatedMembers });
}

/**
 * Delete a member from a family tree (and re-link children to parent)
 */
export async function deleteMember(treeId: string, memberId: string): Promise<void> {
  const tree = await getFamilyTree(treeId);
  if (!tree || !tree.members[memberId]) throw new Error('Member not found');

  if (memberId === tree.rootMemberId) throw new Error('Cannot delete root member');

  const member = tree.members[memberId];
  const updatedMembers = { ...tree.members };

  // Re-link children to the deleted member's parent
  for (const childId of member.childrenIds) {
    if (updatedMembers[childId]) {
      updatedMembers[childId] = { ...updatedMembers[childId], parentId: member.parentId };
    }
  }

  // Remove from parent's childrenIds and add this member's children
  if (member.parentId && updatedMembers[member.parentId]) {
    const parent = updatedMembers[member.parentId];
    updatedMembers[member.parentId] = {
      ...parent,
      childrenIds: [
        ...parent.childrenIds.filter(id => id !== memberId),
        ...member.childrenIds,
      ],
    };
  }

  // Remove spouse link
  if (member.spouseId && updatedMembers[member.spouseId]) {
    updatedMembers[member.spouseId] = {
      ...updatedMembers[member.spouseId],
      spouseId: undefined,
    };
  }

  delete updatedMembers[memberId];
  await updateDoc(doc(db, 'familyTrees', treeId), { members: updatedMembers });
}

/**
 * Update family tree details
 */
export async function updateFamilyTree(treeId: string, updates: Partial<Pick<FamilyTree, 'name' | 'description'>>): Promise<void> {
  await updateDoc(doc(db, 'familyTrees', treeId), updates);
}

// ===================== EVENTS =====================

/**
 * Create a family event
 */
export async function createEvent(event: Omit<FamilyEvent, 'id' | 'createdAt'>): Promise<string> {
  const eventRef = doc(collection(db, 'events'));
  await setDoc(eventRef, {
    ...event,
    id: eventRef.id,
    createdAt: serverTimestamp(),
  });
  return eventRef.id;
}

/**
 * Get events for a family tree
 */
export async function getTreeEvents(familyTreeId: string): Promise<FamilyEvent[]> {
  const q = query(collection(db, 'events'), where('familyTreeId', '==', familyTreeId));
  const snap = await getDocs(q);
  return snap.docs.map(d => d.data() as FamilyEvent);
}

/**
 * Update an event
 */
export async function updateEvent(eventId: string, updates: Partial<FamilyEvent>): Promise<void> {
  await updateDoc(doc(db, 'events', eventId), updates);
}

/**
 * Delete an event
 */
export async function deleteEvent(eventId: string): Promise<void> {
  await deleteDoc(doc(db, 'events', eventId));
}

// ===================== INVITATIONS =====================

/**
 * Create an invitation
 */
export async function createInvitation(invitation: Omit<Invitation, 'id' | 'createdAt'>): Promise<string> {
  const invRef = doc(collection(db, 'invitations'));
  await setDoc(invRef, {
    ...invitation,
    id: invRef.id,
    createdAt: serverTimestamp(),
  });
  return invRef.id;
}

/**
 * Get pending invitations for a user (by email or phone)
 */
export async function getPendingInvitations(email?: string, phone?: string): Promise<Invitation[]> {
  const invitations: Invitation[] = [];

  if (email) {
    const q = query(
      collection(db, 'invitations'),
      where('invitedEmail', '==', email),
      where('status', '==', 'pending')
    );
    const snap = await getDocs(q);
    snap.docs.forEach(d => invitations.push(d.data() as Invitation));
  }

  if (phone) {
    const q = query(
      collection(db, 'invitations'),
      where('invitedPhone', '==', phone),
      where('status', '==', 'pending')
    );
    const snap = await getDocs(q);
    snap.docs.forEach(d => invitations.push(d.data() as Invitation));
  }

  return invitations;
}

/**
 * Accept an invitation (link user to member node)
 */
export async function acceptInvitation(invitationId: string, userId: string): Promise<void> {
  const invRef = doc(db, 'invitations', invitationId);
  const invSnap = await getDoc(invRef);
  if (!invSnap.exists()) throw new Error('Invitation not found');

  const invitation = invSnap.data() as Invitation;

  // Update member in tree to link user
  await updateMember(invitation.familyTreeId, invitation.targetMemberId, {
    linkedUserId: userId,
  });

  // Add tree to user's list
  await updateDoc(doc(db, 'users', userId), {
    familyTreeIds: arrayUnion(invitation.familyTreeId),
  });

  // Update invitation status
  await updateDoc(invRef, { status: 'accepted' });
}

/**
 * Reject an invitation
 */
export async function rejectInvitation(invitationId: string): Promise<void> {
  await updateDoc(doc(db, 'invitations', invitationId), { status: 'rejected' });
}

// ===================== USER PROFILE =====================

/**
 * Update user profile
 */
export async function updateUserProfile(userId: string, updates: Partial<AppUser>): Promise<void> {
  const { uid, createdAt, ...safeUpdates } = updates as AppUser;
  await updateDoc(doc(db, 'users', userId), safeUpdates);
}
