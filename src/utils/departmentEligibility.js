import { normalizeCollegeSlug } from './idGenerator.js';

/**
 * Configurable registry of approved combined UG + PG programme groups.
 * Display names follow academic naming:
 *   - Standalone programmes: `B.Sc CS`, `M.Sc CS`
 *   - Standalone self-only option: `B.Sc CS - Self` (only where `selfEligible: true`)
 *   - Combined team option: `B.Sc CS and M.Sc CS` (never suffixed with `- Self`)
 */
export const ELIGIBLE_PROGRAMME_GROUPS = [
  {
    groupId: 'computer-science',
    groupName: 'Computer Science (B.Sc CS and M.Sc CS)',
    combinedLabel: 'B.Sc CS and M.Sc CS',
    shortLabel: 'Computer Science',
    groupPattern: /^(?:computer\s*science|cs|ug\s*(?:&|and)?\s*pg\s*cs|computer\s*science\s*\(\s*b\.?\s*sc\.?\s*cs\s*(?:&|and)\s*m\.?\s*sc\.?\s*cs\s*\)|b\.?\s*sc\.?\s*(?:cs|computer\s*science)\s*(?:&|and|\+|\/)\s*m\.?\s*sc\.?\s*(?:cs|computer\s*science))$/i,
    programmes: [
      {
        id: 'bsc-cs',
        label: 'B.Sc CS',
        shortCode: 'BSc CS',
        selfEligible: true,
        selfLabel: 'B.Sc CS - Self',
        pattern: /^(?:b\.?\s*sc\.?\s*(?:\(\s*cs\s*\)|cs|computer\s*science)|ug\s*cs|bachelor\s+of\s+science\s+(?:in\s+)?computer\s*science)$/i,
      },
      {
        id: 'msc-cs',
        label: 'M.Sc CS',
        shortCode: 'MSc CS',
        selfEligible: false,
        pattern: /^(?:m\.?\s*sc\.?\s*(?:\(\s*cs\s*\)|cs|computer\s*science)|pg\s*cs|master\s+of\s+science\s+(?:in\s+)?computer\s*science)$/i,
      },
    ],
  },
  {
    groupId: 'bsc-msc-it',
    groupName: 'Information Technology (B.Sc IT and M.Sc IT)',
    combinedLabel: 'B.Sc IT and M.Sc IT',
    shortLabel: 'Information Technology',
    groupPattern: /^(?:it|info(?:rmation)?\s*tech(?:nology)?|it\s*\(\s*b\.?\s*sc\.?\s*it\s*(?:&|and)\s*m\.?\s*sc\.?\s*it(?:\s*combined)?\s*\)|information\s*technology\s*\(\s*b\.?\s*sc\.?\s*it\s*(?:&|and)\s*m\.?\s*sc\.?\s*it\s*\)|b\.?\s*sc\.?\s*it\s*(?:&|and|\+|\/)\s*m\.?\s*sc\.?\s*it(?:\s*combined)?)$/i,
    programmes: [
      {
        id: 'bsc-it',
        label: 'B.Sc IT',
        shortCode: 'BSc IT',
        selfEligible: true,
        selfLabel: 'B.Sc IT - Self',
        pattern: /^(?:b\.?\s*sc\.?\s*(?:\(\s*it\s*\)|it|info(?:rmation)?\s*tech(?:nology)?)|ug\s*it|bachelor\s+of\s+science\s+(?:in\s+)?info(?:rmation)?\s*tech(?:nology)?)$/i,
      },
      {
        id: 'msc-it',
        label: 'M.Sc IT',
        shortCode: 'MSc IT',
        selfEligible: false,
        pattern: /^(?:m\.?\s*sc\.?\s*(?:\(\s*it\s*\)|it|info(?:rmation)?\s*tech(?:nology)?)|pg\s*it|master\s+of\s+science\s+(?:in\s+)?info(?:rmation)?\s*tech(?:nology)?)$/i,
      },
    ],
  },
  {
    groupId: 'data-science',
    groupName: 'Data Science (B.Sc DS and M.Sc DS)',
    combinedLabel: 'B.Sc DS and M.Sc DS',
    shortLabel: 'Data Science',
    groupPattern: /^(?:data\s*science|ds|ug\s*(?:&|and)?\s*pg\s*ds|data\s*science\s*\(\s*b\.?\s*sc\.?\s*ds\s*(?:&|and)\s*m\.?\s*sc\.?\s*ds\s*\)|b\.?\s*sc\.?\s*(?:ds|data\s*science)\s*(?:&|and|\+|\/)\s*m\.?\s*sc\.?\s*(?:ds|data\s*science))$/i,
    programmes: [
      {
        id: 'bsc-ds',
        label: 'B.Sc DS',
        shortCode: 'BSc DS',
        selfEligible: true,
        selfLabel: 'B.Sc DS - Self',
        pattern: /^(?:b\.?\s*sc\.?\s*(?:\(\s*ds\s*\)|ds|data\s*science)|ug\s*ds|bachelor\s+of\s+science\s+(?:in\s+)?data\s*science)$/i,
      },
      {
        id: 'msc-ds',
        label: 'M.Sc DS',
        shortCode: 'MSc DS',
        selfEligible: false,
        pattern: /^(?:m\.?\s*sc\.?\s*(?:\(\s*ds\s*\)|ds|data\s*science)|pg\s*ds|master\s+of\s+science\s+(?:in\s+)?data\s*science)$/i,
      },
    ],
  },
  {
    groupId: 'computer-applications',
    groupName: 'Computer Applications (BCA and MCA)',
    combinedLabel: 'BCA and MCA',
    shortLabel: 'Computer Applications',
    groupPattern: /^(?:computer\s*applications(?:\s*\(\s*bca\s*(?:&|\/|and)\s*mca\s*\))?|ca|bca\s*(?:&|and|\+|\/)\s*mca)$/i,
    programmes: [
      {
        id: 'bca',
        label: 'BCA',
        shortCode: 'BCA',
        selfEligible: true,
        selfLabel: 'BCA - Self',
        pattern: /^(?:bca|b\.?\s*c\.?\s*a\.?|bachelor\s+of\s+computer\s*applications)$/i,
      },
      {
        id: 'mca',
        label: 'MCA',
        shortCode: 'MCA',
        selfEligible: false,
        pattern: /^(?:mca|m\.?\s*c\.?\s*a\.?|master\s+of\s+computer\s*applications)$/i,
      },
    ],
  },
];

export const COMBINED_IT_DEPARTMENT_ID = 'bsc-msc-it';
export const COMBINED_IT_DEPARTMENT_NAME = 'Information Technology (B.Sc IT and M.Sc IT)';
export const COMBINED_IT_PROGRAMMES = ['B.Sc IT', 'M.Sc IT'];

const SELF_SUFFIX_PATTERN = /^(.*?)\s*(?:-|\u2013|\u2014)?\s*(?:\(\s*self\s*\)|-\s*self|\bself\s*only)\s*$/i;
const DEGREE_PREFIX_PATTERN =
  /^(?:b\.?\s*sc\.?|m\.?\s*sc\.?|b\.?\s*c\.?\s*a\.?|m\.?\s*c\.?\s*a\.?|b\.?\s*com\.?|m\.?\s*com\.?|b\.?\s*b\.?\s*a\.?|m\.?\s*b\.?\s*a\.?|b\.?\s*tech\.?|m\.?\s*tech\.?|b\.?\s*e\.?|m\.?\s*e\.?|b\.?\s*voc\.?|m\.?\s*voc\.?|b\.?\s*a\.?|m\.?\s*a\.?|ug\b|pg\b|bachelor\b|master\b)/i;

function normalizeParsedProgrammeLabel(part = '') {
  return cleanDepartmentDisplayName(part)
    .replace(/\b(b)\.?\s*(sc)\.?\b/gi, 'B.Sc')
    .replace(/\b(m)\.?\s*(sc)\.?\b/gi, 'M.Sc')
    .replace(/\b(b)\.?\s*(c)\.?\s*(a)\.?\b/gi, 'BCA')
    .replace(/\b(m)\.?\s*(c)\.?\s*(a)\.?\b/gi, 'MCA')
    .replace(/\b(b)\.?\s*(tech)\.?\b/gi, 'B.Tech')
    .replace(/\b(m)\.?\s*(tech)\.?\b/gi, 'M.Tech')
    .replace(/\b(b)\.?\s*(com)\.?\b/gi, 'B.Com')
    .replace(/\b(m)\.?\s*(com)\.?\b/gi, 'M.Com')
    .replace(/\b(b)\.?\s*(b)\.?\s*(a)\.?\b/gi, 'BBA')
    .replace(/\b(m)\.?\s*(b)\.?\s*(a)\.?\b/gi, 'MBA')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extracts constituent individual programmes from any combined UG + PG label
 * such as "B.Sc AI and M. Sc AI", "B.Sc Physics & M.Sc Physics", or "B.Com and M.Com".
 * Single compound names like "B.Sc AI & ML" or "AI & DS" return [] because the
 * right-hand segment is not an independent degree programme.
 */
export function parseCombinedProgrammes(input = '') {
  const raw = cleanDepartmentDisplayName(input);
  if (!raw) return [];
  const { isSelf } = stripSelfSuffix(raw);
  if (isSelf) return [];

  const innerParen = raw.match(/\(([^)]+)\)\s*$/);
  const candidate = innerParen && innerParen[1] ? cleanDepartmentDisplayName(innerParen[1]) : raw;

  const parts = candidate
    .split(/\s+and\s+|\s*(?:&|\+|\/)\s*/i)
    .map((p) => normalizeParsedProgrammeLabel(p))
    .filter(Boolean);

  if (parts.length < 2) return [];
  if (!parts.every((part) => DEGREE_PREFIX_PATTERN.test(part))) {
    return [];
  }

  const deduped = [];
  const seen = new Set();
  for (const part of parts) {
    const key = normalizeDepartmentComparisonKey(part);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    deduped.push(part);
  }
  return deduped.length >= 2 ? deduped : [];
}

/**
 * Normalizes spacing, punctuation, dots, and conjunctions for reliable duplicate
 * detection across minor capitalization or formatting differences.
 */
export function normalizeDepartmentComparisonKey(input = '') {
  return String(input || '')
    .trim()
    .toLowerCase()
    .replace(/\b(b)\.?\s*(sc)\b\.?/gi, 'bsc')
    .replace(/\b(m)\.?\s*(sc)\b\.?/gi, 'msc')
    .replace(/\b(b)\.?\s*(c)\.?\s*(a)\.?\b/gi, 'bca')
    .replace(/\b(m)\.?\s*(c)\.?\s*(a)\.?\b/gi, 'mca')
    .replace(/[&+/]/g, ' and ')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s*-\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function cleanDepartmentDisplayName(input = '') {
  return String(input || '').trim().replace(/\s+/g, ' ');
}

function stripSelfSuffix(raw = '') {
  const compact = cleanDepartmentDisplayName(raw);
  const match = compact.match(SELF_SUFFIX_PATTERN);
  if (match && match[1]) {
    return {
      isSelf: true,
      baseName: cleanDepartmentDisplayName(match[1]),
    };
  }
  return {
    isSelf: false,
    baseName: compact,
  };
}

/**
 * Resolves any department/programme selection or entered label into a stable canonical
 * team identity.
 *
 * Rules:
 * - Explicit `custom` options (`optionType === 'custom' || isCustom === true`) get
 *   isolated deterministic `custom-...` IDs and NEVER auto-merge with existing groups.
 * - Standalone `- Self` selections resolve to an isolated `-self` team ID so they remain
 *   separate from paired UG + PG combined teams.
 * - Configured UG & PG programmes (e.g. `B.Sc CS`, `M.Sc CS`, `B.Sc CS and M.Sc CS`)
 *   resolve to the shared `group.groupId` while preserving the student's actual programme.
 */
export function resolveDepartmentIdentity(departmentInput = '', metadata = {}) {
  const raw = cleanDepartmentDisplayName(departmentInput);
  const inputSlug = normalizeCollegeSlug(raw);

  // 1. Custom user-created departments stay isolated by `custom-*` ID, while still
  // supporting dynamic combined UG + PG teams (e.g. "B.Sc AI and M.Sc AI")
  if (metadata?.isCustom || metadata?.optionType === 'custom' || inputSlug.startsWith('custom-')) {
    const customId = metadata?.departmentId || (inputSlug.startsWith('custom-') ? inputSlug : `custom-${inputSlug || 'department'}`);
    const isSelfCustom = Boolean(metadata?.isSelfOnly) || stripSelfSuffix(raw).isSelf;
    const parsedCombined = !isSelfCustom
      ? Array.isArray(metadata?.combinedProgrammes) && metadata.combinedProgrammes.length >= 2
        ? metadata.combinedProgrammes
        : parseCombinedProgrammes(raw)
      : [];
    const isCombinedCustom = parsedCombined.length >= 2;
    return {
      departmentId: customId,
      departmentName: raw || 'Custom Department',
      groupShortLabel: raw || 'Custom Department',
      programmeId: customId,
      programmeName: raw || 'Custom Department',
      isCombinedTeam: isCombinedCustom,
      isSelfOnly: isSelfCustom,
      isCustom: true,
      parentGroupId: isCombinedCustom ? customId : '',
      parentGroupName: isCombinedCustom ? raw || 'Custom Department' : '',
      combinedProgrammes: isCombinedCustom ? parsedCombined : [],
      constituentProgrammeIds: isCombinedCustom
        ? parsedCombined.map((p) => normalizeCollegeSlug(p)).filter(Boolean)
        : [],
    };
  }

  // 2. Check standalone `- Self` option (e.g., `B.Sc CS - Self`)
  const { isSelf, baseName } = stripSelfSuffix(raw);
  if (isSelf || metadata?.isSelfOnly) {
    const targetName = baseName || raw;
    const targetSlug = normalizeCollegeSlug(targetName);
    for (const group of ELIGIBLE_PROGRAMME_GROUPS) {
      const prog = group.programmes.find(
        (p) => p.pattern.test(targetName) || targetSlug === p.id || targetSlug === `${p.id}-self`
      );
      if (prog) {
        const selfId = `${prog.id}-self`;
        const selfDisplay = prog.selfLabel || `${prog.label} - Self`;
        return {
          departmentId: selfId,
          departmentName: selfDisplay,
          groupShortLabel: selfDisplay,
          programmeId: selfId,
          programmeName: selfDisplay,
          isCombinedTeam: false,
          isSelfOnly: true,
          isCustom: false,
          combinedProgrammes: [],
        };
      }
    }

    const standaloneSelfSlug = targetSlug.endsWith('-self') ? targetSlug : `${targetSlug || 'department'}-self`;
    return {
      departmentId: standaloneSelfSlug,
      departmentName: raw || `${targetName} - Self`,
      groupShortLabel: raw || `${targetName} - Self`,
      programmeId: standaloneSelfSlug,
      programmeName: raw || `${targetName} - Self`,
      isCombinedTeam: false,
      isSelfOnly: true,
      isCustom: false,
      combinedProgrammes: [],
    };
  }

  // 3. Match configured combined UG + PG groups or their standalone UG/PG programmes
  for (const group of ELIGIBLE_PROGRAMME_GROUPS) {
    const matchedProgramme = group.programmes.find(
      (prog) =>
        prog.pattern.test(raw) ||
        inputSlug === prog.id ||
        normalizeDepartmentComparisonKey(raw) === normalizeDepartmentComparisonKey(prog.label)
    );
    if (matchedProgramme) {
      return {
        departmentId: matchedProgramme.id,
        departmentName: matchedProgramme.label,
        groupShortLabel: matchedProgramme.shortCode || matchedProgramme.label,
        programmeId: matchedProgramme.id,
        programmeName: matchedProgramme.shortCode || matchedProgramme.label,
        isCombinedTeam: false,
        isSelfOnly: false,
        isCustom: false,
        parentGroupId: group.groupId,
        parentGroupName: group.combinedLabel,
        selfLabel: matchedProgramme.selfEligible
          ? matchedProgramme.selfLabel || `${matchedProgramme.label} - Self`
          : '',
        combinedProgrammes: [],
        constituentProgrammeIds: [],
      };
    }

    if (
      group.groupPattern.test(raw) ||
      inputSlug === group.groupId ||
      inputSlug === normalizeCollegeSlug(group.groupName) ||
      normalizeDepartmentComparisonKey(raw) === normalizeDepartmentComparisonKey(group.combinedLabel)
    ) {
      return {
        departmentId: group.groupId,
        departmentName: group.groupName,
        groupShortLabel: group.shortLabel,
        programmeId: group.groupId,
        programmeName: group.combinedLabel,
        isCombinedTeam: true,
        isSelfOnly: false,
        isCustom: false,
        parentGroupId: group.groupId,
        parentGroupName: group.combinedLabel,
        selfLabel: '',
        combinedProgrammes: group.programmes.map((p) => p.label),
        constituentProgrammeIds: group.programmes.map((p) => p.id),
      };
    }
  }

  // 4. Fallback department name — still detect explicit dynamic combined UG+PG pairs (e.g. "B.Sc AI and M.Sc AI")
  const slug = inputSlug || 'department';
  const fallbackCombined = parseCombinedProgrammes(raw);
  if (fallbackCombined.length >= 2) {
    return {
      departmentId: slug,
      departmentName: raw || 'Department',
      groupShortLabel: raw || 'Department',
      programmeId: slug,
      programmeName: raw || 'Department',
      isCombinedTeam: true,
      isSelfOnly: false,
      isCustom: false,
      parentGroupId: slug,
      parentGroupName: raw || 'Department',
      combinedProgrammes: fallbackCombined,
      constituentProgrammeIds: fallbackCombined.map((p) => normalizeCollegeSlug(p)).filter(Boolean),
    };
  }

  return {
    departmentId: slug,
    departmentName: raw || 'Department',
    groupShortLabel: raw || 'Department',
    programmeId: slug,
    programmeName: raw || 'Department',
    isCombinedTeam: false,
    isSelfOnly: false,
    isCustom: false,
    combinedProgrammes: [],
    constituentProgrammeIds: [],
  };
}

/**
 * Generates clean, organized dropdown options using actual college departments when
 * available, expanding configured UG + PG combinations cleanly without creating
 * confusing "Combined - Self" labels or duplicating entries.
 */
export function buildDepartmentDropdownOptions({
  collegeDepartments = [],
  programmeGroups = ELIGIBLE_PROGRAMME_GROUPS,
} = {}) {
  const options = [];
  const seenKeys = new Set();

  const pushUnique = (opt) => {
    const cmpKey = normalizeDepartmentComparisonKey(opt.label);
    if (!cmpKey || seenKeys.has(cmpKey)) return;
    seenKeys.add(cmpKey);
    options.push(opt);
  };

  const pushGroupOptions = (group) => {
    const combinedProgrammes = group.programmes.map((p) => p.label);
    const constituentProgrammeIds = group.programmes.map((p) => p.id);

    group.programmes.forEach((prog) => {
      pushUnique({
        value: prog.label,
        label: prog.label,
        categoryGroup: `${group.shortLabel} (Standalone Programmes)`,
        optionType: 'programme',
        departmentId: prog.id,
        programmeId: prog.id,
        programmeName: prog.label,
        isCombinedTeam: false,
        isSelfOnly: false,
        isCustom: false,
        parentGroupId: group.groupId,
        parentGroupName: group.combinedLabel,
        combinedProgrammes: [],
        constituentProgrammeIds: [],
      });

      if (prog.selfEligible) {
        const selfLabel = prog.selfLabel || `${prog.label} - Self`;
        pushUnique({
          value: selfLabel,
          label: selfLabel,
          categoryGroup: 'Standalone - Self Only (Separate Team)',
          optionType: 'self',
          departmentId: `${prog.id}-self`,
          programmeId: `${prog.id}-self`,
          programmeName: selfLabel,
          isCombinedTeam: false,
          isSelfOnly: true,
          isCustom: false,
          combinedProgrammes: [],
          constituentProgrammeIds: [],
        });
      }
    });

    // Combined UG + PG option (strictly combined names only — never `- Self`)
    pushUnique({
      value: group.combinedLabel,
      label: group.combinedLabel,
      categoryGroup: 'Combined UG & PG Team',
      optionType: 'combined',
      departmentId: group.groupId,
      programmeId: group.groupId,
      programmeName: group.combinedLabel,
      isCombinedTeam: true,
      isSelfOnly: false,
      isCustom: false,
      parentGroupId: group.groupId,
      parentGroupName: group.combinedLabel,
      combinedProgrammes,
      constituentProgrammeIds,
    });
  };

  const activeDocs = (Array.isArray(collegeDepartments) ? collegeDepartments : []).filter(
    (d) => d && d.active !== false && cleanDepartmentDisplayName(d.name)
  );

  if (activeDocs.length > 0) {
    const matchedGroupIds = new Set();
    const standaloneDocs = [];
    const customDocs = [];
    let hasAdminManagedDocs = false;

    activeDocs.forEach((deptDoc) => {
      const name = cleanDepartmentDisplayName(deptDoc.name);
      if (deptDoc.isCustom || deptDoc.optionType === 'custom') {
        customDocs.push(deptDoc);
        return;
      }

      hasAdminManagedDocs = true;
      const { isSelf, baseName } = stripSelfSuffix(name);
      if (isSelf) {
        const identity = resolveDepartmentIdentity(name, { isSelfOnly: true });
        pushUnique({
          value: name,
          label: name,
          categoryGroup: 'Standalone - Self Only (Separate Team)',
          optionType: 'self',
          departmentId: identity.departmentId,
          programmeId: identity.programmeId,
          programmeName: name,
          isCombinedTeam: false,
          isSelfOnly: true,
          isCustom: false,
          combinedProgrammes: [],
        });
        return;
      }

      const matchedGroup = programmeGroups.find(
        (g) =>
          g.groupPattern.test(baseName) ||
          g.programmes.some((p) => p.pattern.test(baseName))
      );

      if (matchedGroup) {
        matchedGroupIds.add(matchedGroup.groupId);
      } else {
        standaloneDocs.push(deptDoc);
      }
    });

    programmeGroups.forEach((group) => {
      if (!hasAdminManagedDocs || matchedGroupIds.has(group.groupId)) {
        pushGroupOptions(group);
      }
    });

    standaloneDocs.forEach((docItem) => {
      const label = cleanDepartmentDisplayName(docItem.name);
      const slug = normalizeCollegeSlug(label);
      const combinedProgs =
        Array.isArray(docItem.combinedProgrammes) && docItem.combinedProgrammes.length >= 2
          ? docItem.combinedProgrammes
          : parseCombinedProgrammes(label);
      const isCombined = combinedProgs.length >= 2;
      pushUnique({
        value: label,
        label,
        categoryGroup: isCombined ? 'Combined UG & PG Team' : 'College Departments',
        optionType: isCombined ? 'combined' : 'standalone',
        departmentId: docItem.departmentSlug || slug,
        programmeId: docItem.departmentSlug || slug,
        programmeName: label,
        isCombinedTeam: isCombined,
        isSelfOnly: false,
        isCustom: false,
        combinedProgrammes: isCombined ? combinedProgs : [],
        constituentProgrammeIds: isCombined
          ? combinedProgs.map((p) => normalizeCollegeSlug(p)).filter(Boolean)
          : [],
      });
    });

    customDocs.forEach((docItem) => {
      const label = cleanDepartmentDisplayName(docItem.name);
      const customId = docItem.departmentId || `custom-${normalizeCollegeSlug(label)}`;
      const isSelf = Boolean(docItem.isSelfOnly) || stripSelfSuffix(label).isSelf;
      const combinedProgs = !isSelf
        ? Array.isArray(docItem.combinedProgrammes) && docItem.combinedProgrammes.length >= 2
          ? docItem.combinedProgrammes
          : parseCombinedProgrammes(label)
        : [];
      const isCombined = combinedProgs.length >= 2;
      pushUnique({
        value: label,
        label,
        categoryGroup: isCombined
          ? 'Added Combined UG & PG Teams'
          : 'Added College Departments & Combinations',
        optionType: 'custom',
        departmentId: customId,
        programmeId: customId,
        programmeName: label,
        isCombinedTeam: isCombined,
        isSelfOnly: isSelf,
        isCustom: true,
        combinedProgrammes: isCombined ? combinedProgs : [],
        constituentProgrammeIds: isCombined
          ? combinedProgs.map((p) => normalizeCollegeSlug(p)).filter(Boolean)
          : [],
      });
    });
  } else {
    programmeGroups.forEach((group) => {
      pushGroupOptions(group);
    });
  }

  return options;
}

/**
 * Checks if a user-submitted custom department name is already covered by any
 * existing dropdown option or college Firestore department document.
 */
export function findEquivalentDepartmentOption(rawName, existingOptions = [], existingDocs = []) {
  const targetKey = normalizeDepartmentComparisonKey(rawName);
  if (!targetKey) return null;

  const matchedOpt = (existingOptions || []).find(
    (opt) => normalizeDepartmentComparisonKey(opt.label || opt.value) === targetKey
  );
  if (matchedOpt) return matchedOpt;

  const matchedDoc = (existingDocs || []).find(
    (docItem) => normalizeDepartmentComparisonKey(docItem.name) === targetKey
  );
  if (matchedDoc) {
    return {
      value: matchedDoc.name,
      label: matchedDoc.name,
      optionType: matchedDoc.isCustom ? 'custom' : 'standalone',
      departmentId: matchedDoc.departmentId || `custom-${normalizeCollegeSlug(matchedDoc.name)}`,
      isCustom: Boolean(matchedDoc.isCustom),
    };
  }

  return null;
}

export function buildTeamKey(collegeIdOrName = '', departmentIdOrName = '', metadata = {}) {
  const collegeId = normalizeCollegeSlug(collegeIdOrName) || 'college';
  const { departmentId } = resolveDepartmentIdentity(departmentIdOrName, metadata);
  return `${collegeId}__${departmentId}`;
}

export function isEligibleCombinedProgramme(departmentInput = '') {
  return resolveDepartmentIdentity(departmentInput).isCombinedTeam;
}

export function isCombinedItDepartment(departmentInput = '') {
  return resolveDepartmentIdentity(departmentInput).departmentId === COMBINED_IT_DEPARTMENT_ID;
}

/**
 * Returns true if the supplied value represents a combined UG + PG group label
 * rather than an individual student programme (e.g., "B.Sc CS and M.Sc CS"
 * or "Computer Science (B.Sc CS and M.Sc CS)").
 */
export function isCombinedGroupLabel(value = '') {
  const raw = cleanDepartmentDisplayName(value);
  if (!raw) return false;
  const key = normalizeDepartmentComparisonKey(raw);
  const slug = normalizeCollegeSlug(raw);

  const matchesStaticGroup = ELIGIBLE_PROGRAMME_GROUPS.some((group) => {
    if (group.programmes.some((p) => p.pattern.test(raw) || slug === p.id)) {
      return false;
    }
    return (
      group.groupPattern.test(raw) ||
      slug === group.groupId ||
      slug === normalizeCollegeSlug(group.groupName) ||
      key === normalizeDepartmentComparisonKey(group.combinedLabel) ||
      key === normalizeDepartmentComparisonKey(group.groupName)
    );
  });

  if (matchesStaticGroup) return true;
  return parseCombinedProgrammes(raw).length >= 2;
}

/**
 * Normalizes a participant's individual programme while strictly blocking
 * combined programme group names from ever being stored as an individual value.
 */
export function sanitizeIndividualProgramme(value = '') {
  const cleaned = cleanDepartmentDisplayName(value);
  if (!cleaned || isCombinedGroupLabel(cleaned)) {
    return '';
  }
  return cleaned;
}

/**
 * Computes the default individual programme for a newly created member slot
 * based on Step 0 department selection:
 *   - Specific UG/PG programme (e.g. "B.Sc CS"): defaults to "B.Sc CS"
 *   - Combined group ("B.Sc CS and M.Sc CS"): returns "" (requires per-participant choice)
 *   - Standalone department (e.g. "B.Sc CS - Self"): defaults to that standalone programme
 */
export function getDefaultMemberProgramme(deptIdentity, rawDepartmentName = '') {
  if (!deptIdentity) return '';
  if (deptIdentity.isCombinedTeam) {
    for (const group of ELIGIBLE_PROGRAMME_GROUPS) {
      if (group.groupId === deptIdentity.departmentId) {
        const matchedProg = group.programmes.find((p) => p.id === deptIdentity.programmeId);
        if (matchedProg) {
          return matchedProg.label;
        }
      }
    }
    return '';
  }
  return sanitizeIndividualProgramme(rawDepartmentName || deptIdentity.departmentName);
}

/**
 * Returns the list of mutually exclusive department IDs within the SAME college
 * for a given department choice (supporting BOTH built-in UG+PG groups AND
 * dynamic/custom combined pairs like "B.Sc AI and M.Sc AI"):
 *   - Standalone UG/PG (`bsc-ds`, `b-sc-ai`, `custom-b-sc-ai`): conflicts with its
 *     paired Combined UG+PG team (`data-science` or any college combined doc whose
 *     constituents cover it). Never conflicts with the separate PG/UG team,
 *     `- Self`, or unrelated departments.
 *   - Combined UG+PG (`data-science`, `custom-b-sc-ai-and-m-sc-ai`): conflicts with
 *     all constituent standalone UG/PG teams (`bsc-ds`/`msc-ds`, `b-sc-ai`/`custom-b-sc-ai`, etc.).
 *   - `- Self`: no conflicts (always allowed independently).
 */
export function getDepartmentConflictSpecs(input, metadata = null, collegeDepartments = []) {
  const identity =
    input && typeof input === 'object' && input.departmentId
      ? {
          ...resolveDepartmentIdentity(input.label || input.departmentName || input.departmentId, {
            isCustom: input.isCustom,
            isSelfOnly: input.isSelfOnly,
            departmentId: input.departmentId,
            combinedProgrammes: input.combinedProgrammes,
          }),
          ...input,
        }
      : resolveDepartmentIdentity(input || '', metadata);

  if (!identity.departmentId || identity.isSelfOnly) {
    return { identity, conflicts: [] };
  }

  const conflictsMap = new Map();
  const addConflict = (spec) => {
    if (!spec?.departmentId || spec.departmentId === identity.departmentId) return;
    if (!conflictsMap.has(spec.departmentId)) {
      conflictsMap.set(spec.departmentId, spec);
    }
  };

  if (identity.isCombinedTeam) {
    const matchedGroup = ELIGIBLE_PROGRAMME_GROUPS.find((g) => g.groupId === identity.departmentId);
    if (matchedGroup) {
      matchedGroup.programmes.forEach((prog) => {
        addConflict({
          departmentId: prog.id,
          label: prog.label,
          type: 'standalone',
        });
      });
    }

    const constituentLabels =
      Array.isArray(identity.combinedProgrammes) && identity.combinedProgrammes.length > 0
        ? identity.combinedProgrammes
        : matchedGroup
        ? matchedGroup.programmes.map((p) => p.label)
        : [];
    const constituentKeys = new Set(
      constituentLabels.map((lbl) => normalizeDepartmentComparisonKey(lbl)).filter(Boolean)
    );

    constituentLabels.forEach((progLabel) => {
      const slug = normalizeCollegeSlug(progLabel);
      const compactSlug = normalizeCollegeSlug(normalizeDepartmentComparisonKey(progLabel));
      [slug, compactSlug]
        .filter(Boolean)
        .forEach((candidate) => {
          addConflict({
            departmentId: candidate,
            label: progLabel,
            type: 'standalone',
          });
          if (!candidate.startsWith('custom-')) {
            addConflict({
              departmentId: `custom-${candidate}`,
              label: progLabel,
              type: 'standalone',
            });
          }
        });
    });

    (Array.isArray(collegeDepartments) ? collegeDepartments : []).forEach((docItem) => {
      if (!docItem || docItem.active === false) return;
      const docName = cleanDepartmentDisplayName(docItem.name);
      if (!docName || stripSelfSuffix(docName).isSelf || docItem.isSelfOnly) return;
      const docKey = normalizeDepartmentComparisonKey(docName);
      if (constituentKeys.has(docKey)) {
        const docDeptId = docItem.departmentId || normalizeCollegeSlug(docName);
        addConflict({
          departmentId: docDeptId,
          label: docName,
          type: 'standalone',
        });
      }
    });

    return { identity, conflicts: Array.from(conflictsMap.values()) };
  }

  if (identity.parentGroupId) {
    addConflict({
      departmentId: identity.parentGroupId,
      label: identity.parentGroupName || identity.parentGroupId,
      type: 'combined',
    });
  }

  // Also check any college-specific/custom combined UG + PG teams whose constituents match this standalone programme
  const targetKey = normalizeDepartmentComparisonKey(identity.departmentName);
  if (targetKey) {
    (Array.isArray(collegeDepartments) ? collegeDepartments : []).forEach((docItem) => {
      if (!docItem || docItem.active === false) return;
      const docName = cleanDepartmentDisplayName(docItem.name);
      if (!docName || stripSelfSuffix(docName).isSelf || docItem.isSelfOnly) return;
      const docCombined =
        Array.isArray(docItem.combinedProgrammes) && docItem.combinedProgrammes.length >= 2
          ? docItem.combinedProgrammes
          : parseCombinedProgrammes(docName);
      if (docCombined.length < 2) return;

      const matchesStandalone = docCombined.some(
        (progLabel) => normalizeDepartmentComparisonKey(progLabel) === targetKey
      );
      if (matchesStandalone) {
        const combinedDeptId = docItem.departmentId || normalizeCollegeSlug(docName);
        addConflict({
          departmentId: combinedDeptId,
          label: docName,
          type: 'combined',
        });
      }
    });
  }

  return { identity, conflicts: Array.from(conflictsMap.values()) };
}
