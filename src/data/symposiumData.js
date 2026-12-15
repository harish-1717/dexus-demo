export const SYMPOSIUM_INFO = {
  title: 'DEXUS 2K26',
  posterTitle: 'DEXUS - 2K26',
  brandWordmark: 'DEXUS',
  brandSubline: 'Data + Intelligence + Innovation',
  tagline: 'THINK BOLD. BUILD BEYOND.',
  posterMotto: 'DREAM BEYOND LIMITS, INNOVATE BEYOND IMAGINATION.',
  subtitle: 'AN INTERCOLLEGIATE TECHNOLOGY EXPERIENCE.',
  posterSubtitle: 'An Intercollegiate Technology Symposium',
  level: 'State Level Intercollegiate Meet',
  dateDisplay: '23 December 2026',
  posterDateDisplay: 'Wednesday 23rd, December 2K26',
  eventDateISO: '2026-12-23T09:00:00+05:30',
  onSpotCutoff: '9:30 AM',
  registrationFee: 200,
  currencySymbol: '₹',
  lunchProvided: true,
  email: 'datascience2025anjac@gmail.com',
  phoneNumbers: ['8838776711', '7904907825'],
  phonePlaceholders: [
    { label: 'Organizing Desk 1', value: '8838776711', isPlaceholder: false },
    { label: 'Organizing Desk 2', value: '7904907825', isPlaceholder: false },
  ],
  socialPlaceholders: [
    { platform: 'Instagram', handle: '@dexus2k26_anjac (Placeholder)', url: '#contact', isPlaceholder: true },
    { platform: 'LinkedIn', handle: 'Dept. of Data Science — ANJAC (Placeholder)', url: '#contact', isPlaceholder: true },
  ],
};

export const COLLEGE_INFO = {
  name: 'Ayya Nadar Janaki Ammal College',
  shortName: 'ANJAC',
  motto: 'PRO DEO ET PATRIA',
  location: 'Sivakasi - 626124, Tamil Nadu',
  accreditations: [
    'Autonomous, affiliated to Madurai Kamaraj University',
    "Re-accredited (4th cycle) with 'A+' Grade (CGPA 3.48 out of 4) by NAAC",
    'Recognized as College of Excellence and Mentor Institution by UGC',
    'STAR College Status by DBT',
    'Ranked 72nd at National Level in NIRF 2025',
    'DST-FIST (2024) Supported & ISO 9001 : 2015 Certified Institution',
  ],
  logoUrl: '/assets/college-logo.webp',
  logoFallbackUrl: '/assets/college-logo.png',
};

export const DEPARTMENT_INFO = {
  name: 'Department of Data Science',
  hostStatement:
    'Conducted by the Department of Data Science, Ayya Nadar Janaki Ammal College — uniting emerging technologists, coders, prompt architects, and AI creators across Tamil Nadu.',
  eligibleStreams: [
    'Computer Science',
    'Information Technology',
    'Data Science',
    'Computer Applications',
  ],
  ugPgNote: 'Eligible UG & PG programmes within the same discipline share one combined team per college: BSc CS & MSc CS, BSc IT & MSc IT, BSc DS & MSc DS, and BCA & MCA.',
  dexusLogoUrl: '/assets/dexus-logo.webp',
  dexusLogoFallbackUrl: '/assets/dexus-logo.png',
};

export const BROCHURE_IMAGES = {
  frontpage: '/assets/brochure-front-v3.webp',
  frontpageFallback: '/assets/brochure-front-v3.jpg',
  backpage: '/assets/brochure-back-v3.webp',
  backpageFallback: '/assets/brochure-back-v3.jpg',
};

export const ORGANIZING_COMMITTEE = [
  {
    role: 'PATRON',
    members: [
      { name: 'Thiru. V. AYYAN KODISWARAN, B.Tech.', title: 'CORRESPONDENT' },
    ],
  },
  {
    role: 'PRESIDENT',
    members: [
      { name: 'Dr. C. ASHOK, M.P.Ed., M.Phil., D.Y.Ed., Ph.D.', title: 'PRINCIPAL' },
    ],
  },
  {
    role: 'CONVENER',
    members: [
      { name: 'Dr. V. JAYA KUMAR, M.Sc., M.Phil., M.B.A., Ph.D.', title: 'HEAD OF THE DEPARTMENT' },
    ],
  },
  {
    role: 'ORGANIZING SECRETARIES',
    members: [
      { name: 'Dr. S. VIMALAJENIFER, M.Sc., M.Phil., Ph.D.', title: 'Organizing Secretary' },
      { name: 'Ms. C. ABIRAMI, M.Sc., NET.', title: 'Organizing Secretary' },
    ],
  },
  {
    role: 'ORGANIZING MEMBERS',
    members: [
      { name: 'Ms. P. SATHIYA, M.C.A., NET.', title: 'Organizing Member' },
      { name: 'Mrs. S. MUTHU SELVI, M.C.A.', title: 'Organizing Member' },
      { name: 'Mrs. R. KIRUTHIKA, M.Sc.', title: 'Organizing Member' },
      { name: 'Dr. G. SANGEETHA, M.Sc., M.Phil., Ph.D.', title: 'Organizing Member' },
    ],
  },
];

export const STUDENT_REP_SLOTS = [
  'V. Lokesh (I B.Sc DS)',
  'G. Siva Dharshini (I B.Sc DS)',
  'S. Manoj Kumar (II B.Sc DS)',
  'K. Sri Sahana (II B.Sc DS)',
  'S. Swetha (I M.Sc DS)',
  'P. Anusiya (I M.Sc DS)',
  'B. Selvamuthu Kumar (II M.Sc DS)',
  'B. Durga Devi (II M.Sc DS)',
];

export const GENERAL_RULES = [
  'Only one team per Department.',
  'One student can participate only one event to avoid time clash.',
  'Combination of UG & PG will be allowed like UG CS & PG CS, UG DS and PG DS, IT, BCA & MCA.',
  'Participants must bring their ID card and bonafide certificate from their respective HOD.',
  'Registration fee Rs: 200/- (including GST 18%) per participant.',
  'On-spot Registration Closed on 9:30 AM.',
  'Participants should be on time for their event.',
  'Any form of misconduct will lead to disqualification.',
  'Judges decision will be final.',
  'E-Certificate will be provided for winners, runners and all the participants.',
];

/**
 * Shared eligibility details derived strictly from official DEXUS 2K26 event & department eligibility.
 */
export function getEventEligibilityDetails(event) {
  if (!event) return [];
  const teamNote =
    event.teamSizeNote ||
    (event.teamBased
      ? event.minMembers === event.maxMembers
        ? `Team Event (${event.minMembers} members per team).`
        : `Team Event (${event.minMembers}–${event.maxMembers} members per team).`
      : 'Individual Participation Only (1 participant per entry).');

  return [
    {
      label: 'Participation Format',
      value: teamNote,
    },
    {
      label: 'Eligible Departments',
      value: DEPARTMENT_INFO.eligibleStreams.join(', '),
    },
    {
      label: 'UG & PG Streams',
      value: DEPARTMENT_INFO.ugPgNote,
    },
  ];
}

export const EVENTS = [
  {
    id: 'python-clash',
    name: 'PYTHON CLASH',
    category: 'Programming & Algorithms',
    participationType: 'Individual Participation Only',
    modeBadge: 'Individual',
    teamSizeNote: 'Individual participation only',
    accentColor: '#FBBF24',
    secondaryColor: '#04D2FD',
    image: '/assets/python-clash-logo.webp',
    fallbackImage: '/assets/python-clash-logo.png',
    shortDescription:
      'Solve timed algorithmic and Python coding challenges relying purely on logic and Python mastery — zero internet, zero AI assistance.',
    rules: [
      'Individual Participation Only.',
      'Participants should solve the problems within given time limits using Python.',
      'Internet Access, AI tools, and External Assistance are prohibited.',
      'Only participants who submit executable code before the deadline will be considered.',
    ],
    highlights: ['Timed Python Arena', 'Offline Coding', 'Executable Submission'],
  },
  {
    id: 'human-vs-ai',
    name: 'HUMAN VS AI',
    category: 'Intelligence Face-Off',
    participationType: 'Individual Participation Only',
    modeBadge: 'Individual',
    teamSizeNote: 'Individual participation only',
    accentColor: '#04D2FD',
    secondaryColor: '#FBBF24',
    image: '/assets/human-vs-ai-logo.webp',
    fallbackImage: '/assets/human-vs-ai-logo.png',
    shortDescription:
      'Go head-to-head against AI on the exact same live challenge without any AI tools or external aid, decided with audience voting.',
    rules: [
      'Individual Participation Only.',
      'Both human and AI must receive the same challenge.',
      'Participants must not use AI or external assistance.',
      'Audience members can vote only once.',
    ],
    highlights: ['Human vs Machine Challenge', 'Zero AI Aid', 'Live Audience Vote'],
  },
  {
    id: 'digital-detectives',
    name: 'DIGITAL DETECTIVES',
    category: 'Tech Mystery & Clues',
    participationType: 'Team Event (3 Members)',
    modeBadge: 'Team · 3 Members',
    teamSizeNote: 'Each team must consist of 3 members (individual symposium registration applies per student)',
    accentColor: '#F59E0B',
    secondaryColor: '#04D2FD',
    image: '/assets/digital-detectives-logo.webp',
    fallbackImage: '/assets/digital-detectives-logo.png',
    shortDescription:
      'Follow sequential digital clues, decode hidden trails, and crack the final mystery in the shortest time without leaking clues.',
    rules: [
      'Each team must consist of 3 members.',
      'Teams must follow clues in the given order.',
      'Sharing clues with other teams is prohibited.',
      'The team solving the final mystery correctly in the shortest time wins.',
    ],
    highlights: ['3-Member Squad', 'Sequential Investigation', 'Fastest Correct Solve Wins'],
  },
  {
    id: 'prompt-wars',
    name: 'PROMPT WARS',
    category: 'Generative AI Engineering',
    participationType: 'Team Event (2 Members)',
    modeBadge: 'Team · 2 Members',
    teamSizeNote: 'Two members per team (individual symposium registration applies per student)',
    accentColor: '#D946EF',
    secondaryColor: '#04D2FD',
    image: '/assets/prompt-wars-logo.webp',
    fallbackImage: '/assets/prompt-wars-logo.png',
    shortDescription:
      'Craft original, high-precision prompts independently in a 2-member duo — evaluated purely on raw prompts and unmodified AI outputs.',
    rules: [
      'Two members per Team.',
      'All prompts must be created independently.',
      'Copying prompts or using pre-written prompts is prohibited.',
      'Manual modification of AI outputs is not allowed.',
      'Only submitted prompts and their generated outputs will be evaluated.',
    ],
    highlights: ['Original Prompt Craft', 'Zero Manual Edits', 'Prompt + Output Judging'],
  },
  {
    id: 'pixel-perfect',
    name: 'PIXEL PERFECT',
    category: 'AI Image Generation',
    participationType: 'Team Event (2 Members)',
    modeBadge: 'Team · 2 Members',
    teamSizeNote: 'Two members per team (individual symposium registration applies per student)',
    accentColor: '#FBBF24',
    secondaryColor: '#D946EF',
    image: '/assets/pixel-perfect-logo.webp',
    fallbackImage: '/assets/pixel-perfect-logo.png',
    shortDescription:
      'Translate the announced visual theme into a single pure AI-generated artwork without external image editing or pre-made assets.',
    rules: [
      'Two members per Team.',
      'The Theme will be given on the spot.',
      'Only one final image can be submitted.',
      'Downloaded or pre-generated images are prohibited.',
      'External image editing is not allowed.',
    ],
    highlights: ['AI Image Generation', 'On-the-Spot Theme', 'Single Final Render'],
  },
  {
    id: 'innovator-auction',
    name: 'INNOVATOR AUCTION',
    category: 'Strategy & Tech Innovation',
    participationType: 'Team Event (2–3 Members)',
    modeBadge: 'Team · 2–3 Members',
    teamSizeNote: 'Each team must consist of 2–3 members (individual symposium registration applies per student)',
    accentColor: '#FF0030',
    secondaryColor: '#F59E0B',
    image: '/assets/inovators-auction-logo.webp',
    fallbackImage: '/assets/inovators-auction-logo.png',
    shortDescription:
      'Bid strategically using an equal virtual budget to acquire announced tech resources and pitch a breakthrough solution built strictly with what you won.',
    rules: [
      'Each team must consist of 2-3 members.',
      'Every team will receive an equal virtual budget.',
      'Only the announced resources can be purchased.',
      'Teams must use their purchased resources in their proposed solution.',
      'Each team must present its final innovation within the given time.',
    ],
    highlights: ['Equal Virtual Budget', 'Resource Bidding', 'Timed Solution Pitch'],
  },
  {
    id: 'ai-director',
    name: 'AI DIRECTOR',
    category: 'AI Video Creation',
    participationType: 'Individual Participation Only',
    modeBadge: 'Individual',
    teamSizeNote: 'Individual participation only · Pre-submission deadline: 20.12.2026',
    accentColor: '#FF2A4B',
    secondaryColor: '#04D2FD',
    image: '/assets/ai-director-logo.webp',
    fallbackImage: '/assets/ai-director-logo.png',
    shortDescription:
      'Direct and generate an original AI-powered short video under 90 seconds on official symposium topics — submit on or before 20.12.2026.',
    rules: [
      'Individual Participation Only.',
      'Participants must follow any one of the official topics listed below.',
      'Generate the video using AI Tools.',
      'Pre-existing and downloaded movie clips are prohibited.',
      'Final video duration must not exceed 90 seconds.',
      'The completed video must be submitted on or before 20.12.2026.',
    ],
    topics: [
      'Earth was Never Home.',
      'The Last Human.',
      'When AI Learned to Dream.',
      'The Perfect World',
    ],
    highlights: ['AI Video Tools', 'Max 90 Seconds', 'Submit by 20.12.2026'],
  },
];

export const PAYMENT_PLACEHOLDER_DETAILS = {
  feeAmount: 200,
  feeFormatted: '₹200',
  qrStatus: 'Official UPI QR active.',
  accountHolder: '[Account Holder Name — Placeholder]',
  bankName: '[Bank Name — Placeholder]',
  accountNumber: '[Account Number — Placeholder]',
  ifscCode: '[IFSC Code — Placeholder]',
  branch: '[Branch Name — Placeholder]',
  upiId: 'sathiyapalaniselvam1010-1@okaxis',
};

export const PAYMENT_STATUSES = ['pending', 'verified', 'rejected'];
export const REGISTRATION_STATUSES = ['pending', 'confirmed', 'rejected', 'cancelled'];
export const YEARS_OF_STUDY = ['1st Year UG', '2nd Year UG', '3rd Year UG', '1st Year PG', '2nd Year PG'];

export const DEFAULT_PAYMENT_SETTINGS = {
  upiId: 'sathiyapalaniselvam1010-1@okaxis',
  accountHolder: 'DEXUS 2K26 — Dept. of Data Science, ANJAC',
  bankName: 'Configure in Admin Settings',
  accountNumber: 'Configure in Admin Settings',
  ifscCode: 'Configure in Admin Settings',
  branch: 'Sivakasi',
  instructions:
    'Scan the UPI QR or pay to the official UPI ID above. Enter your 12-digit UTR / UPI Transaction ID below. All payments remain Pending until verified by an administrator.',
  allowUserEdit: false,
  allowUserCancel: true,
};

export const DEFAULT_EVENTS_SEED = [
  {
    id: 'python-clash',
    name: 'PYTHON CLASH',
    category: 'Technical',
    subCategory: 'Programming & Algorithms',
    description:
      'Solve timed algorithmic and Python coding challenges relying purely on logic and Python mastery — zero internet, zero AI assistance.',
    registrationFee: 200,
    pricingModel: 'per_person',
    teamBased: false,
    minMembers: 1,
    maxMembers: 1,
    registrationOpen: true,
    accentColor: '#FBBF24',
    secondaryColor: '#04D2FD',
    image: '/assets/python-clash-logo.webp',
    fallbackImage: '/assets/python-clash-logo.png',
    rules: [
      'Individual Participation Only.',
      'Participants should solve the problems within given time limits using Python.',
      'Internet Access, AI tools, and External Assistance are prohibited.',
      'Only participants who submit executable code before the deadline will be considered.',
    ],
    highlights: ['Timed Python Arena', 'Offline Coding', 'Executable Submission'],
  },
  {
    id: 'human-vs-ai',
    name: 'HUMAN VS AI',
    category: 'Technical',
    subCategory: 'Intelligence Face-Off',
    description:
      'Go head-to-head against AI on the exact same live challenge without any AI tools or external aid, decided with audience voting.',
    registrationFee: 200,
    pricingModel: 'per_person',
    teamBased: false,
    minMembers: 1,
    maxMembers: 1,
    registrationOpen: true,
    accentColor: '#04D2FD',
    secondaryColor: '#FBBF24',
    image: '/assets/human-vs-ai-logo.webp',
    fallbackImage: '/assets/human-vs-ai-logo.png',
    rules: [
      'Individual Participation Only.',
      'Both human and AI must receive the same challenge.',
      'Participants must not use AI or external assistance.',
      'Audience members can vote only once.',
    ],
    highlights: ['Human vs Machine Challenge', 'Zero AI Aid', 'Live Audience Vote'],
  },
  {
    id: 'digital-detectives',
    name: 'DIGITAL DETECTIVES',
    category: 'Non-Technical',
    subCategory: 'Tech Mystery & Clues',
    description:
      'Follow sequential digital clues, decode hidden trails, and crack the final mystery in the shortest time without leaking clues.',
    registrationFee: 200,
    pricingModel: 'per_person',
    teamBased: true,
    minMembers: 3,
    maxMembers: 3,
    registrationOpen: true,
    accentColor: '#F59E0B',
    secondaryColor: '#04D2FD',
    image: '/assets/digital-detectives-logo.webp',
    fallbackImage: '/assets/digital-detectives-logo.png',
    rules: [
      'Each team must consist of 3 members.',
      'Teams must follow clues in the given order.',
      'Sharing clues with other teams is prohibited.',
      'The team solving the final mystery correctly in the shortest time wins.',
    ],
    highlights: ['3-Member Squad', 'Sequential Investigation', 'Fastest Correct Solve Wins'],
  },
  {
    id: 'prompt-wars',
    name: 'PROMPT WARS',
    category: 'Technical',
    subCategory: 'Generative AI Engineering',
    description:
      'Craft original, high-precision prompts independently in a 2-member duo — evaluated purely on raw prompts and unmodified AI outputs.',
    registrationFee: 200,
    pricingModel: 'per_person',
    teamBased: true,
    minMembers: 2,
    maxMembers: 2,
    registrationOpen: true,
    accentColor: '#D946EF',
    secondaryColor: '#04D2FD',
    image: '/assets/prompt-wars-logo.webp',
    fallbackImage: '/assets/prompt-wars-logo.png',
    rules: [
      'Two members per Team.',
      'All prompts must be created independently.',
      'Copying prompts or using pre-written prompts is prohibited.',
      'Manual modification of AI outputs is not allowed.',
      'Only submitted prompts and their generated outputs will be evaluated.',
    ],
    highlights: ['Original Prompt Craft', 'Zero Manual Edits', 'Prompt + Output Judging'],
  },
  {
    id: 'pixel-perfect',
    name: 'PIXEL PERFECT',
    category: 'Non-Technical',
    subCategory: 'AI Image Generation',
    description:
      'Translate the announced visual theme into a single pure AI-generated artwork without external image editing or pre-made assets.',
    registrationFee: 200,
    pricingModel: 'per_person',
    teamBased: true,
    minMembers: 2,
    maxMembers: 2,
    registrationOpen: true,
    accentColor: '#FBBF24',
    secondaryColor: '#D946EF',
    image: '/assets/pixel-perfect-logo.webp',
    fallbackImage: '/assets/pixel-perfect-logo.png',
    rules: [
      'Two members per Team.',
      'The Theme will be given on the spot.',
      'Only one final image can be submitted.',
      'Downloaded or pre-generated images are prohibited.',
      'External image editing is not allowed.',
    ],
    highlights: ['AI Image Generation', 'On-the-Spot Theme', 'Single Final Render'],
  },
  {
    id: 'innovator-auction',
    name: 'INNOVATOR AUCTION',
    category: 'Non-Technical',
    subCategory: 'Strategy & Tech Innovation',
    description:
      'Bid strategically using an equal virtual budget to acquire announced tech resources and pitch a breakthrough solution built strictly with what you won.',
    registrationFee: 200,
    pricingModel: 'per_person',
    teamBased: true,
    minMembers: 2,
    maxMembers: 3,
    registrationOpen: true,
    accentColor: '#FF0030',
    secondaryColor: '#F59E0B',
    image: '/assets/inovators-auction-logo.webp',
    fallbackImage: '/assets/inovators-auction-logo.png',
    rules: [
      'Each team must consist of 2-3 members.',
      'Every team will receive an equal virtual budget.',
      'Only the announced resources can be purchased.',
      'Teams must use their purchased resources in their proposed solution.',
      'Each team must present its final innovation within the given time.',
    ],
    highlights: ['Equal Virtual Budget', 'Resource Bidding', 'Timed Solution Pitch'],
  },
  {
    id: 'ai-director',
    name: 'AI DIRECTOR',
    category: 'Technical',
    subCategory: 'AI Video Creation',
    description:
      'Direct and generate an original AI-powered short video under 90 seconds on official symposium topics — submit on or before 20.12.2026.',
    registrationFee: 200,
    pricingModel: 'per_person',
    teamBased: false,
    minMembers: 1,
    maxMembers: 1,
    registrationOpen: true,
    accentColor: '#FF2A4B',
    secondaryColor: '#04D2FD',
    image: '/assets/ai-director-logo.webp',
    fallbackImage: '/assets/ai-director-logo.png',
    rules: [
      'Individual participation.',
      'Participants must follow the official topics: Earth was Never Home, The Last Human, When AI Learned to Dream, The Perfect World.',
      'Generate the video using AI Tools.',
      'Pre-existing and downloaded movie clips are prohibited.',
      'Final video duration must not exceed 90 seconds.',
      'The completed video must be submitted on or before 20.12.2026.',
    ],
    topics: [
      'Earth was Never Home.',
      'The Last Human.',
      'When AI Learned to Dream.',
      'The Perfect World',
    ],
    highlights: ['AI Video Tools', 'Max 90 Seconds', 'Submit by 20.12.2026'],
  },
];

export const DEFAULT_COLLEGES_SEED = [
  {
    id: 'anjac-sivakasi',
    name: 'Ayya Nadar Janaki Ammal College (ANJAC)',
    code: 'ANJAC01',
    location: 'Sivakasi, Tamil Nadu',
    departments: ['Computer Science', 'Information Technology', 'Data Science', 'Computer Applications'],
  },
  {
    id: 'mepco-sivakasi',
    name: 'Mepco Schlenk Engineering College',
    code: 'MEPCO02',
    location: 'Sivakasi, Tamil Nadu',
    departments: ['Computer Science & Engineering', 'Information Technology', 'Artificial Intelligence & Data Science', 'MCA'],
  },
  {
    id: 'virudhunagar-hindu',
    name: 'Virudhunagar Hindu Nadars Senthikumara Nadar College',
    code: 'VHNSN03',
    location: 'Virudhunagar, Tamil Nadu',
    departments: ['Computer Science', 'Information Technology', 'Computer Applications (BCA/MCA)'],
  },
  {
    id: 'american-college-madurai',
    name: 'The American College',
    code: 'TAC04',
    location: 'Madurai, Tamil Nadu',
    departments: ['Computer Science', 'Data Science', 'Information Technology', 'Computer Applications'],
  },
  {
    id: 'thiagarajar-madurai',
    name: 'Thiagarajar College',
    code: 'TCE05',
    location: 'Madurai, Tamil Nadu',
    departments: ['Computer Science', 'Information Technology', 'Data Science'],
  },
];
