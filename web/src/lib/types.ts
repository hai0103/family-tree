import { Timestamp } from "firebase/firestore";

// ===================== USER =====================
export interface AppUser {
  uid: string;
  displayName: string;
  email?: string;
  phoneNumber?: string;
  photoURL?: string;
  dateOfBirth?: string; // YYYY-MM-DD
  gender?: "male" | "female";
  familyTreeIds: string[];
  titleRules: TitleRuleSet;
  createdAt: Timestamp;
}

// ===================== FAMILY TREE =====================
export interface FamilyTree {
  id: string;
  name: string;
  description?: string;
  createdBy: string; // User UID
  rootMemberId: string;
  members: Record<string, Member>;
  createdAt: Timestamp;
}

export interface Member {
  id: string;
  fullName: string;
  gender: "male" | "female";
  dateOfBirth?: string; // YYYY-MM-DD (solar)
  dateOfDeath?: string; // YYYY-MM-DD (solar)
  dateOfDeathLunar?: string; // Lunar date string
  isDeceased: boolean;
  photoURL?: string;
  linkedUserId?: string; // Firebase Auth UID if linked
  parentId?: string; // Parent member ID
  spouseId?: string; // Spouse member ID
  childrenIds: string[];
  birthOrder?: number;
  notes?: string;
}

// ===================== EVENTS =====================
export type EventType = "death_anniversary" | "birthday" | "wedding" | "custom";

export interface FamilyEvent {
  id: string;
  familyTreeId: string;
  title: string;
  description?: string;
  date: string; // YYYY-MM-DD
  isLunar: boolean;
  type: EventType;
  linkedMemberId?: string;
  createdBy: string;
  createdAt: Timestamp;
}

// ===================== INVITATIONS =====================
export type InvitationStatus = "pending" | "accepted" | "rejected";

export interface Invitation {
  id: string;
  familyTreeId: string;
  invitedBy: string;
  invitedEmail?: string;
  invitedPhone?: string;
  targetMemberId: string;
  status: InvitationStatus;
  createdAt: Timestamp;
}

// ===================== TITLE / DANH XƯNG =====================
export interface TitleRule {
  generation: number; // Negative = ancestor, positive = descendant
  relationType: RelationType;
  maleTitle: string;
  femaleTitle: string;
}

export type RelationType =
  | "direct_parent"
  | "parent_sibling_older"
  | "parent_sibling_younger_paternal"
  | "parent_sibling_younger_maternal"
  | "grandparent"
  | "great_grandparent"
  | "sibling_older"
  | "sibling_younger"
  | "cousin"
  | "child"
  | "grandchild"
  | "great_grandchild"
  | "spouse"
  | "self"
  | "unknown";

export interface TitleRuleSet {
  rules: TitleRule[];
}

// ===================== RELATIONSHIP ENGINE =====================
export interface RelationshipResult {
  generationDiff: number;
  relationType: RelationType;
  title: string;
  path: string[]; // Member IDs forming the path
}

// ===================== LUNAR CALENDAR =====================
export interface LunarDate {
  day: number;
  month: number;
  year: number;
  isLeapMonth: boolean;
  dayName: string; // e.g. "Mùng 1"
}

// ===================== UI STATE =====================
export interface TreeViewState {
  selectedTreeId: string | null;
  selectedMemberId: string | null;
  scale: number;
  positionX: number;
  positionY: number;
}
