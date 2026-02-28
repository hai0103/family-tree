import { Member, RelationshipResult, RelationType, TitleRule, TitleRuleSet } from './types';

/**
 * Get default Vietnamese title rules
 */
export function getDefaultTitleRules(): TitleRuleSet {
  return {
    rules: [
      // Ancestors
      { generation: -3, relationType: 'great_grandparent', maleTitle: 'Cụ Ông', femaleTitle: 'Cụ Bà' },
      { generation: -2, relationType: 'grandparent', maleTitle: 'Ông', femaleTitle: 'Bà' },
      { generation: -1, relationType: 'direct_parent', maleTitle: 'Bố', femaleTitle: 'Mẹ' },
      { generation: -1, relationType: 'parent_sibling_older', maleTitle: 'Bác', femaleTitle: 'Bác' },
      { generation: -1, relationType: 'parent_sibling_younger_paternal', maleTitle: 'Chú', femaleTitle: 'Cô' },
      { generation: -1, relationType: 'parent_sibling_younger_maternal', maleTitle: 'Cậu', femaleTitle: 'Dì' },
      // Same generation
      { generation: 0, relationType: 'self', maleTitle: 'Tôi', femaleTitle: 'Tôi' },
      { generation: 0, relationType: 'sibling_older', maleTitle: 'Anh', femaleTitle: 'Chị' },
      { generation: 0, relationType: 'sibling_younger', maleTitle: 'Em', femaleTitle: 'Em' },
      { generation: 0, relationType: 'cousin', maleTitle: 'Anh/Em họ', femaleTitle: 'Chị/Em họ' },
      { generation: 0, relationType: 'spouse', maleTitle: 'Chồng', femaleTitle: 'Vợ' },
      // Descendants
      { generation: 1, relationType: 'child', maleTitle: 'Con trai', femaleTitle: 'Con gái' },
      { generation: 2, relationType: 'grandchild', maleTitle: 'Cháu trai', femaleTitle: 'Cháu gái' },
      { generation: 3, relationType: 'great_grandchild', maleTitle: 'Chắt trai', femaleTitle: 'Chắt gái' },
    ],
  };
}

/**
 * Calculate the relationship between two members in a family tree.
 *
 * Algorithm:
 * 1. Find the Lowest Common Ancestor (LCA) of currentUser and target
 * 2. Calculate generation difference
 * 3. Determine relation type based on branch and position
 */
export function calculateRelationship(
  members: Record<string, Member>,
  currentUserId: string,
  targetId: string,
  titleRules: TitleRuleSet
): RelationshipResult {
  if (currentUserId === targetId) {
    const target = members[targetId];
    return {
      generationDiff: 0,
      relationType: 'self',
      title: getTitleFromRules(titleRules, 0, 'self', target?.gender || 'male'),
      path: [currentUserId],
    };
  }

  // Check if target is spouse of current user
  const currentMember = members[currentUserId];
  if (currentMember?.spouseId === targetId) {
    const target = members[targetId];
    return {
      generationDiff: 0,
      relationType: 'spouse',
      title: getTitleFromRules(titleRules, 0, 'spouse', target?.gender || 'male'),
      path: [currentUserId, targetId],
    };
  }

  // Find path from currentUser to target via ancestor traversal
  const currentAncestors = getAncestorChain(members, currentUserId);
  const targetAncestors = getAncestorChain(members, targetId);

  // Find LCA (Lowest Common Ancestor)
  let lcaId: string | null = null;
  let currentDepth = 0;
  let targetDepth = 0;

  for (let i = 0; i < currentAncestors.length; i++) {
    const idx = targetAncestors.indexOf(currentAncestors[i]);
    if (idx !== -1) {
      lcaId = currentAncestors[i];
      currentDepth = i;
      targetDepth = idx;
      break;
    }
  }

  if (!lcaId) {
    const target = members[targetId];
    return {
      generationDiff: 0,
      relationType: 'unknown',
      title: 'Họ hàng',
      path: [],
    };
  }

  // Generation difference: positive = descendant, negative = ancestor
  const generationDiff = targetDepth - currentDepth;
  const target = members[targetId];
  const relationType = determineRelationType(
    members,
    currentUserId,
    targetId,
    lcaId,
    currentDepth,
    targetDepth,
    generationDiff
  );

  const title = getTitleFromRules(titleRules, generationDiff, relationType, target?.gender || 'male');

  const path = [
    ...currentAncestors.slice(0, currentDepth + 1).reverse(),
    ...targetAncestors.slice(0, targetDepth).reverse(),
  ];

  return { generationDiff, relationType, title, path };
}

/**
 * Get ancestor chain from a member to root (inclusive)
 */
function getAncestorChain(members: Record<string, Member>, memberId: string): string[] {
  const chain: string[] = [];
  let currentId: string | undefined = memberId;
  const visited = new Set<string>();

  while (currentId && !visited.has(currentId)) {
    visited.add(currentId);
    chain.push(currentId);
    currentId = members[currentId]?.parentId;
  }

  return chain;
}

/**
 * Determine the specific relation type
 */
function determineRelationType(
  members: Record<string, Member>,
  currentUserId: string,
  targetId: string,
  lcaId: string,
  currentDepthToLCA: number,
  targetDepthToLCA: number,
  generationDiff: number
): RelationType {
  const target = members[targetId];
  const current = members[currentUserId];

  // Direct ancestor/descendant
  if (currentDepthToLCA === 0) {
    // Current user IS the LCA, target is a descendant
    if (generationDiff === 1) return 'child';
    if (generationDiff === 2) return 'grandchild';
    if (generationDiff >= 3) return 'great_grandchild';
  }

  if (targetDepthToLCA === 0) {
    // Target IS the LCA, target is an ancestor
    if (generationDiff === -1) return 'direct_parent';
    if (generationDiff === -2) return 'grandparent';
    if (generationDiff <= -3) return 'great_grandparent';
  }

  // Same generation (siblings/cousins)
  if (generationDiff === 0) {
    if (currentDepthToLCA === 1 && targetDepthToLCA === 1) {
      // Direct siblings (same parent)
      const currentBirth = current?.birthOrder ?? 0;
      const targetBirth = target?.birthOrder ?? 0;
      return targetBirth < currentBirth ? 'sibling_older' : 'sibling_younger';
    }
    return 'cousin';
  }

  // Uncle/Aunt level (target is one generation above, but not direct parent)
  if (generationDiff === -1 && targetDepthToLCA === 0 && currentDepthToLCA === 2) {
    // Target is sibling of current's parent
    const lca = members[lcaId];
    const parentOfCurrent = members[current?.parentId || ''];
    const parentBirthOrder = parentOfCurrent?.birthOrder ?? 0;
    const targetBirthOrder = target?.birthOrder ?? 0;

    if (targetBirthOrder < parentBirthOrder) {
      return 'parent_sibling_older'; // Bác
    }
    // Younger sibling of parent - paternal by default
    return 'parent_sibling_younger_paternal';
  }

  // Other cases: use generation to determine
  if (generationDiff < 0) {
    if (generationDiff === -1) return 'parent_sibling_older';
    if (generationDiff === -2) return 'grandparent';
    return 'great_grandparent';
  } else {
    if (generationDiff === 1) return 'child';
    if (generationDiff === 2) return 'grandchild';
    return 'great_grandchild';
  }
}

/**
 * Get title string from rules
 */
function getTitleFromRules(
  titleRules: TitleRuleSet,
  generation: number,
  relationType: RelationType,
  gender: 'male' | 'female'
): string {
  // Find exact match first
  const exactMatch = titleRules.rules.find(
    r => r.generation === generation && r.relationType === relationType
  );
  if (exactMatch) {
    return gender === 'male' ? exactMatch.maleTitle : exactMatch.femaleTitle;
  }

  // Fallback: find by generation only
  const genMatch = titleRules.rules.find(r => r.generation === generation);
  if (genMatch) {
    return gender === 'male' ? genMatch.maleTitle : genMatch.femaleTitle;
  }

  // Default fallback
  if (generation < 0) return 'Bề trên';
  if (generation > 0) return 'Bề dưới';
  return 'Họ hàng';
}
