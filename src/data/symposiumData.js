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
  dexusLogoLightUrl: '/assets/dexus-logo-light.webp',
  dexusLogoLightFallbackUrl: '/assets/dexus-logo-light.png',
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

export const EVENT_ENQUIRY_CONTACTS = ['8838776711', '7904907825'];

export const EVENT_RICH_DETAILS = {
  'digital-detectives': {
    id: 'digital-detectives',
    name: 'TREASURE HUNT',
    subCategory: 'QR Clue Hunt & Mystery',
    participationType: 'Team Event (3 Members)',
    modeBadge: 'Team · 3 Members',
    shortDescription:
      'Scan QR clues across the campus and crack the final mystery together — bring one mobile phone per team for QR scanning.',
    bringRequirement: {
      title: 'Bring Mobile Phone for QR Scanning',
      detail: 'Bring your mobile phone for QR code scanning. Only ONE phone per team is sufficient.',
      badge: '1 Phone / Team Sufficient',
      icon: 'qr',
    },
    instructions: [
      'Bring your mobile phone for QR code scanning.',
      'Only ONE phone per team is sufficient.',
    ],
    enquiries: EVENT_ENQUIRY_CONTACTS,
  },
  'prompt-wars': {
    id: 'prompt-wars',
    name: 'PROMPT WARS',
    alternativeName: 'AI Prompting',
    subCategory: 'Generative AI Engineering',
    participationType: 'Team Event (2 Members)',
    modeBadge: 'Team · 2 Members',
    duration: '2 Rounds · 15 Mins Each',
    shortDescription:
      'Two 15-minute rounds testing prompt craft: Round 1 (Prompt Snippet) for a given scenario and Round 2 (Reverse Prompting) from an AI image.',
    rounds: [
      {
        roundNumber: 1,
        title: 'Round 1 – Prompt Snippet',
        duration: '15 Minutes',
        instructions: [
          'Participants will be provided with a specific scenario or use case.',
          'Participants must craft an effective prompt tailored to that scenario.',
          'Design the prompt to clearly guide the AI towards the exact goal.',
        ],
      },
      {
        roundNumber: 2,
        title: 'Round 2 – Reverse Prompting',
        duration: '15 Minutes',
        instructions: [
          'Participants will be given an AI-generated image.',
          'Participants must recreate that exact image using their prompt-engineering skills.',
        ],
      },
    ],
    enquiries: EVENT_ENQUIRY_CONTACTS,
  },
  'human-vs-ai': {
    id: 'human-vs-ai',
    name: 'HUMAN VS AI',
    alternativeName: 'THINK BEYOND AI',
    tagline: 'AI Gives the Start. Humans Take It Further!',
    subCategory: 'Intelligence Face-Off',
    participationType: 'Individual',
    modeBadge: 'Individual',
    duration: '1 Hour',
    writingDuration: '15 Minutes',
    shortDescription:
      'Receive a scenario with two AI-generated points and build practical, original continuation points within 15 minutes, followed by judges’ Q&A.',
    overview:
      'Participants will receive a real-world or hypothetical scenario, along with two AI-generated points related to it. Each participant must continue the response by adding their own suitable points, showing practical thinking, logic and creativity.',
    objective:
      'To explore how human intelligence, creativity and practical problem-solving can build beyond an AI-generated starting point.',
    instructions: [
      'This is an individual participation event. Each participant will receive a real-world or hypothetical scenario (e.g., "What if there is no electricity for 30 days?") along with two AI-generated points related to it.',
      'Participants must continue the AI-generated answer by adding their own relevant points. Do not repeat or simply rephrase the points provided by AI.',
      'Participants will have 15 minutes to write their answers.',
      'All added points must be practical, realistic, logical and directly suitable for the given scenario.',
      'Answers should be clear and well-structured, demonstrating independent thinking, creativity and problem-solving skills.',
      'After the writing session, judges will ask questions based on the participants\' answers. Participants should be prepared to explain their ideas.',
    ],
    enquiries: EVENT_ENQUIRY_CONTACTS,
  },
  'pixel-perfect': {
    id: 'pixel-perfect',
    name: 'PIXEL PERFECT',
    alternativeName: 'AI Image Generation',
    subCategory: 'AI Image Generation',
    participationType: 'Team Event (2 Members)',
    modeBadge: 'Team · 2 Members',
    shortDescription:
      'Generate one final AI image matching the on-the-spot topic and style using any AI tool — submit both the image and prompt without manual editing.',
    submissionNote: 'Only one final image must be submitted (along with the AI prompt used).',
    restrictions: [
      'Using downloaded, pre-existing or previously generated images is strictly prohibited.',
      'Manual editing using Photoshop or other editing software is not allowed.',
      'Only one final image must be submitted.',
    ],
    conditions: [
      'The topic and an image style will be given on the spot.',
      'Participants can use any AI image-generation tool (ChatGPT, Gemini, Copilot, etc.).',
      'Both free and premium versions are allowed.',
      'Only one final image must be submitted.',
      'Using downloaded, pre-existing or previously generated images is strictly prohibited.',
      'Manual editing using Photoshop or other editing software is not allowed.',
      'Participants must provide the AI prompt used to generate the image along with their final image.',
      'Images must match the given topic and style.',
      "Judges' decisions will be final.",
    ],
    enquiries: EVENT_ENQUIRY_CONTACTS,
  },
  'innovator-auction': {
    id: 'innovator-auction',
    name: 'INNOVATOR AUCTION',
    alternativeName: 'Tech Auction',
    subCategory: 'Strategy & Tech Innovation',
    participationType: 'Team Event (2–3 Members)',
    modeBadge: 'Team · 2–3 Members',
    shortDescription:
      'Bring your mobile phone to bid on live technologies, design a solution for the on-the-spot problem statement, and present it to the judges.',
    bringRequirement: {
      title: 'Bring Your Own Mobile Phone',
      detail: 'Bring your own mobile phone to access the auction website and place live bids for technologies.',
      badge: 'Personal Mobile Required',
      icon: 'phone',
    },
    processFlow: ['Problem Statement', 'Technology Auction', 'Solution Planning', 'Presentation'],
    instructions: [
      'Bring your own mobile phone.',
      'Access the auction website using your mobile phone.',
      'A problem statement will be given on the spot.',
      'Technologies will be displayed on the main screen one by one.',
      'Place your bids for the required technologies using your mobile phone.',
      'Use the technologies you win in the auction to plan your solution.',
      'Present your solution to the judges and explain how you would use the selected technologies to solve the given problem.',
    ],
    enquiries: EVENT_ENQUIRY_CONTACTS,
  },
  'python-clash': {
    id: 'python-clash',
    name: 'PYTHON CLASH',
    alternativeName: 'Software Contest',
    subCategory: 'Programming & Algorithms',
    participationType: 'Individual',
    modeBadge: 'Individual',
    duration: '1 Hour',
    languageRestriction: 'Python ONLY',
    environmentHighlight: 'Online Editor / Compiler Provided',
    shortDescription:
      'A 1-hour LeetCode-style competitive programming challenge solved strictly in Python inside the provided online coding environment.',
    overview:
      'A competitive programming challenge where participants solve problem statements using Python.',
    instructions: [
      'Questions will be provided in a format similar to LeetCode.',
      'Total duration: 1 Hour.',
      'Python is the ONLY permitted programming language.',
      'An online coding editor/compiler will be provided.',
      'Participants must write and execute their code exclusively within the provided online coding environment.',
      'Logical thinking and problem-solving ability are important.',
    ],
    importantNotice:
      'All coding must be performed inside the provided online coding environment. Using external coding environments is not permitted.',
    enquiries: EVENT_ENQUIRY_CONTACTS,
  },
  'ai-director': {
    id: 'ai-director',
    name: 'AI DIRECTOR',
    alternativeName: 'AI Video Generation',
    subCategory: 'AI Video Creation',
    participationType: 'Individual Participation Only',
    modeBadge: 'Individual',
    duration: 'Max 90 Seconds',
    enquiries: EVENT_ENQUIRY_CONTACTS,
  },
};

export const EVENTS = [
  {
    id: 'python-clash',
    name: 'PYTHON CLASH',
    alternativeName: 'Software Contest',
    category: 'Programming & Algorithms',
    subCategory: 'Programming & Algorithms',
    participationType: 'Individual',
    modeBadge: 'Individual',
    duration: '1 Hour',
    teamSizeNote: 'Individual participation only',
    accentColor: '#FBBF24',
    secondaryColor: '#04D2FD',
    image: '/assets/python-clash-logo.webp',
    fallbackImage: '/assets/python-clash-logo.png',
    shortDescription:
      'A 1-hour LeetCode-style competitive programming challenge solved strictly in Python inside the provided online coding environment.',
    overview: EVENT_RICH_DETAILS['python-clash'].overview,
    languageRestriction: EVENT_RICH_DETAILS['python-clash'].languageRestriction,
    environmentHighlight: EVENT_RICH_DETAILS['python-clash'].environmentHighlight,
    importantNotice: EVENT_RICH_DETAILS['python-clash'].importantNotice,
    instructions: EVENT_RICH_DETAILS['python-clash'].instructions,
    rules: EVENT_RICH_DETAILS['python-clash'].instructions,
    highlights: ['1 Hour Duration', 'Python ONLY', 'Online Editor Provided'],
    enquiries: EVENT_ENQUIRY_CONTACTS,
  },
  {
    id: 'human-vs-ai',
    name: 'HUMAN VS AI',
    alternativeName: 'THINK BEYOND AI',
    tagline: 'AI Gives the Start. Humans Take It Further!',
    category: 'Intelligence Face-Off',
    subCategory: 'Intelligence Face-Off',
    participationType: 'Individual',
    modeBadge: 'Individual',
    duration: '1 Hour',
    writingDuration: '15 Minutes',
    teamSizeNote: 'Individual participation only',
    accentColor: '#04D2FD',
    secondaryColor: '#FBBF24',
    image: '/assets/human-vs-ai-logo.webp',
    fallbackImage: '/assets/human-vs-ai-logo.png',
    shortDescription:
      'Receive a scenario with two AI-generated points and build practical, original continuation points within 15 minutes, followed by judges’ Q&A.',
    overview: EVENT_RICH_DETAILS['human-vs-ai'].overview,
    objective: EVENT_RICH_DETAILS['human-vs-ai'].objective,
    instructions: EVENT_RICH_DETAILS['human-vs-ai'].instructions,
    rules: EVENT_RICH_DETAILS['human-vs-ai'].instructions,
    highlights: ['1 Hour Overall', '15 Mins Writing', 'Individual'],
    enquiries: EVENT_ENQUIRY_CONTACTS,
  },
  {
    id: 'digital-detectives',
    name: 'TREASURE HUNT',
    category: 'QR Clue Hunt & Mystery',
    subCategory: 'QR Clue Hunt & Mystery',
    participationType: 'Team Event (3 Members)',
    modeBadge: 'Team · 3 Members',
    teamSizeNote: 'Each team must consist of 3 members (individual symposium registration applies per student)',
    accentColor: '#F59E0B',
    secondaryColor: '#04D2FD',
    image: '/assets/digital-detectives-logo.webp',
    fallbackImage: '/assets/digital-detectives-logo.png',
    shortDescription:
      'Scan QR clues across the campus and crack the final mystery together — bring one mobile phone per team for QR scanning.',
    bringRequirement: EVENT_RICH_DETAILS['digital-detectives'].bringRequirement,
    instructions: EVENT_RICH_DETAILS['digital-detectives'].instructions,
    rules: EVENT_RICH_DETAILS['digital-detectives'].instructions,
    highlights: ['3-Member Squad', 'QR Code Scanning', '1 Phone Per Team'],
    enquiries: EVENT_ENQUIRY_CONTACTS,
  },
  {
    id: 'prompt-wars',
    name: 'PROMPT WARS',
    alternativeName: 'AI Prompting',
    category: 'Generative AI Engineering',
    subCategory: 'Generative AI Engineering',
    participationType: 'Team Event (2 Members)',
    modeBadge: 'Team · 2 Members',
    duration: '2 Rounds · 15 Mins Each',
    teamSizeNote: 'Two members per team (individual symposium registration applies per student)',
    accentColor: '#D946EF',
    secondaryColor: '#04D2FD',
    image: '/assets/prompt-wars-logo.webp',
    fallbackImage: '/assets/prompt-wars-logo.png',
    shortDescription:
      'Two 15-minute rounds testing prompt craft: Round 1 (Prompt Snippet) for a given scenario and Round 2 (Reverse Prompting) from an AI image.',
    rounds: EVENT_RICH_DETAILS['prompt-wars'].rounds,
    rules: [
      'Round 1 – Prompt Snippet (15 Minutes): Craft an effective prompt tailored to a given scenario.',
      'Round 2 – Reverse Prompting (15 Minutes): Recreate a given AI-generated image using prompt engineering.',
    ],
    highlights: ['Round 1: 15 Mins', 'Round 2: 15 Mins', 'AI Prompting'],
    enquiries: EVENT_ENQUIRY_CONTACTS,
  },
  {
    id: 'pixel-perfect',
    name: 'PIXEL PERFECT',
    alternativeName: 'AI Image Generation',
    category: 'AI Image Generation',
    subCategory: 'AI Image Generation',
    participationType: 'Team Event (2 Members)',
    modeBadge: 'Team · 2 Members',
    teamSizeNote: 'Two members per team (individual symposium registration applies per student)',
    accentColor: '#FBBF24',
    secondaryColor: '#D946EF',
    image: '/assets/pixel-perfect-logo.webp',
    fallbackImage: '/assets/pixel-perfect-logo.png',
    shortDescription:
      'Generate one final AI image matching the on-the-spot topic and style using any AI tool — submit both the image and prompt without manual editing.',
    submissionNote: EVENT_RICH_DETAILS['pixel-perfect'].submissionNote,
    restrictions: EVENT_RICH_DETAILS['pixel-perfect'].restrictions,
    conditions: EVENT_RICH_DETAILS['pixel-perfect'].conditions,
    rules: EVENT_RICH_DETAILS['pixel-perfect'].conditions,
    highlights: ['1 Final Image Only', 'No Manual Editing', 'Include AI Prompt'],
    enquiries: EVENT_ENQUIRY_CONTACTS,
  },
  {
    id: 'innovator-auction',
    name: 'INNOVATOR AUCTION',
    alternativeName: 'Tech Auction',
    category: 'Strategy & Tech Innovation',
    subCategory: 'Strategy & Tech Innovation',
    participationType: 'Team Event (2–3 Members)',
    modeBadge: 'Team · 2–3 Members',
    teamSizeNote: 'Each team must consist of 2–3 members (individual symposium registration applies per student)',
    accentColor: '#FF0030',
    secondaryColor: '#F59E0B',
    image: '/assets/inovators-auction-logo.webp',
    fallbackImage: '/assets/inovators-auction-logo.png',
    shortDescription:
      'Bring your mobile phone to bid on live technologies, design a solution for the on-the-spot problem statement, and present it to the judges.',
    bringRequirement: EVENT_RICH_DETAILS['innovator-auction'].bringRequirement,
    processFlow: EVENT_RICH_DETAILS['innovator-auction'].processFlow,
    instructions: EVENT_RICH_DETAILS['innovator-auction'].instructions,
    rules: EVENT_RICH_DETAILS['innovator-auction'].instructions,
    highlights: ['Bring Own Mobile', 'Live Tech Bidding', 'Solution Pitch'],
    enquiries: EVENT_ENQUIRY_CONTACTS,
  },
  {
    id: 'ai-director',
    name: 'AI DIRECTOR',
    alternativeName: 'AI Video Generation',
    category: 'AI Video Creation',
    subCategory: 'AI Video Creation',
    participationType: 'Individual Participation Only',
    modeBadge: 'Individual',
    duration: 'Max 90 Seconds',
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
    enquiries: EVENT_ENQUIRY_CONTACTS,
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
    alternativeName: 'Software Contest',
    category: 'Technical',
    subCategory: 'Programming & Algorithms',
    duration: '1 Hour',
    description:
      'A 1-hour LeetCode-style competitive programming challenge solved strictly in Python inside the provided online coding environment.',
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
    rules: EVENT_RICH_DETAILS['python-clash'].instructions,
    highlights: ['1 Hour Duration', 'Python ONLY', 'Online Editor Provided'],
  },
  {
    id: 'human-vs-ai',
    name: 'HUMAN VS AI',
    alternativeName: 'THINK BEYOND AI',
    tagline: 'AI Gives the Start. Humans Take It Further!',
    category: 'Technical',
    subCategory: 'Intelligence Face-Off',
    duration: '1 Hour',
    writingDuration: '15 Minutes',
    description:
      'Receive a scenario with two AI-generated points and build practical, original continuation points within 15 minutes, followed by judges’ Q&A.',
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
    rules: EVENT_RICH_DETAILS['human-vs-ai'].instructions,
    highlights: ['1 Hour Overall', '15 Mins Writing', 'Individual'],
  },
  {
    id: 'digital-detectives',
    name: 'TREASURE HUNT',
    category: 'Non-Technical',
    subCategory: 'QR Clue Hunt & Mystery',
    description:
      'Scan QR clues across the campus and crack the final mystery together — bring one mobile phone per team for QR scanning.',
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
    rules: EVENT_RICH_DETAILS['digital-detectives'].instructions,
    highlights: ['3-Member Squad', 'QR Code Scanning', '1 Phone Per Team'],
  },
  {
    id: 'prompt-wars',
    name: 'PROMPT WARS',
    alternativeName: 'AI Prompting',
    category: 'Technical',
    subCategory: 'Generative AI Engineering',
    duration: '2 Rounds · 15 Mins Each',
    description:
      'Two 15-minute rounds testing prompt craft: Round 1 (Prompt Snippet) for a given scenario and Round 2 (Reverse Prompting) from an AI image.',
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
      'Round 1 – Prompt Snippet (15 Minutes): Craft an effective prompt tailored to a given scenario.',
      'Round 2 – Reverse Prompting (15 Minutes): Recreate a given AI-generated image using prompt engineering.',
    ],
    highlights: ['Round 1: 15 Mins', 'Round 2: 15 Mins', 'AI Prompting'],
  },
  {
    id: 'pixel-perfect',
    name: 'PIXEL PERFECT',
    alternativeName: 'AI Image Generation',
    category: 'Non-Technical',
    subCategory: 'AI Image Generation',
    description:
      'Generate one final AI image matching the on-the-spot topic and style using any AI tool — submit both the image and prompt without manual editing.',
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
    rules: EVENT_RICH_DETAILS['pixel-perfect'].conditions,
    highlights: ['1 Final Image Only', 'No Manual Editing', 'Include AI Prompt'],
  },
  {
    id: 'innovator-auction',
    name: 'INNOVATOR AUCTION',
    alternativeName: 'Tech Auction',
    category: 'Non-Technical',
    subCategory: 'Strategy & Tech Innovation',
    description:
      'Bring your mobile phone to bid on live technologies, design a solution for the on-the-spot problem statement, and present it to the judges.',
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
    rules: EVENT_RICH_DETAILS['innovator-auction'].instructions,
    highlights: ['Bring Own Mobile', 'Live Tech Bidding', 'Solution Pitch'],
  },
  {
    id: 'ai-director',
    name: 'AI DIRECTOR',
    alternativeName: 'AI Video Generation',
    category: 'Technical',
    subCategory: 'AI Video Creation',
    duration: 'Max 90 Seconds',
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
