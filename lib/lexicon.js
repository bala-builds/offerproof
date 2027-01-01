export const COMPANY_SUFFIXES = [
  'Pvt. Ltd.', 'Pvt Ltd', 'Private Limited', 'Pvt. Limited', 'Limited', 'Ltd.', 'Ltd', 'LLP', 'Inc.',
  'Corporation', 'Corp.', 'Technologies', 'Technology', 'Solutions', 'Infotech', 'Systems', 'Labs',
  'Laboratories', 'Consulting', 'Enterprises', 'Industries', 'Ventures', 'Services', 'Group', 'Digital',
  'Sciences', 'Institute', 'University', 'College', 'Academy', 'Analytics', 'Media', 'Studios', 'Foundation',
];

export const FREE_MAIL_DOMAINS = [
  'gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.in', 'yahoo.co.in', 'outlook.com', 'hotmail.com',
  'live.com', 'msn.com', 'rediffmail.com', 'protonmail.com', 'proton.me', 'icloud.com', 'aol.com',
  'mail.com', 'gmx.com', 'yandex.com', 'zohomail.com', 'tutanota.com',
];

export const EMAIL_DOMAINS = [
  'gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.in', 'yahoo.co.in', 'outlook.com', 'hotmail.com',
  'live.com', 'msn.com', 'rediffmail.com', 'protonmail.com', 'proton.me', 'icloud.com', 'aol.com',
  'mail.com', 'gmx.com', 'yandex.com', 'zoho.com', 'zohomail.com', 'tutanota.com', 'example.com',
];

export const UPI_HANDLES = [
  'ybl', 'ibl', 'okaxis', 'okhdfcbank', 'okicici', 'oksbi', 'okbizaxis', 'paytm', 'apl', 'upi',
  'axisb', 'sbi', 'hdfcbank', 'hdfc', 'icici', 'kotak', 'airtel', 'fbl', 'jupiteraxis', 'yesg',
  'dbs', 'idfcbank', 'cnrb', 'unionbank', 'pnb', 'indus', 'federal', 'rbl', 'hsbc', 'sc', 'citi',
  'barodampay', 'freecharge', 'slice', 'naviaxis', 'timecosmos', 'waaxis', 'waicici', 'wasbi',
];

export const FEE_TERMS = [
  'registration fee', 'registration fees', 'registration charge', 'registration charges',
  'security deposit', 'refundable deposit', 'caution deposit', 'training fee', 'training charges',
  'onboarding fee', 'joining fee', 'verification fee', 'processing fee', 'processing charge',
  'seat confirmation fee', 'confirmation fee', 'documentation fee', 'certificate fee', 'kit fee',
  'laptop fee', 'software fee', 'application fee', 'service charge', 'service charges',
  'fee', 'fees', 'charges', 'deposit', 'రుసుము', 'ఫీజు', 'చెల్లింపు', 'డిపాజిట్',
  'చెల్లించండి', 'చెల్లించాలి', 'చెల్లించు', 'జమ చేయండి', 'బదిలీ చేయండి', 'డబ్బు పంపండి',
];

export const FEE_NEGATIONS = [
  'no registration fee', 'no fee', 'no fees', 'no charges', 'no charge', 'without any fee',
  'without any charge', 'free of cost', 'free of charge', 'we do not charge', 'we never charge',
  'do not charge', 'does not charge', 'never ask for money', 'never ask for any money',
  'no payment required', 'no money required', 'zero fee', 'not charge any', 'no amount',
  'రుసుము లేదు', 'ఫీజు లేదు', 'డబ్బు అవసరం లేదు',
];

export const CONDITION_TERMS = [
  'to confirm your seat', 'to confirm your slot', 'to confirm your admission', 'to confirm the seat',
  'to reserve your seat', 'to block your seat', 'to lock your seat', 'to accept the offer',
  'to accept this offer', 'before joining', 'before you join', 'to receive the offer letter',
  'to release the offer letter', 'to proceed further', 'as a refundable', 'to complete onboarding',
  'seat will be released', 'seat will be cancelled', 'to get the joining kit',
  'సీటు కన్ఫర్మ్', 'సీట్ బుక్', 'చేరడానికి ముందు',
  'seat confirmation', 'confirm your seat', 'confirmation fee', 'before the interview',
  'before the pre-screening', 'to complete the pre-screening', 'to complete pre-screening',
  'to start the process', 'to move ahead', 'to be considered',
];

/* Scarcity: seats running out, a batch closing, a waitlist. Separate from urgency,
   which is about the clock; this is about the supply of the seat. */
export const SCARCITY_TERMS = [
  'seats left', 'seat left', 'only a few seats', 'limited seats', 'few slots',
  'batch closes', 'batch closing', 'waitlist', 'wait list', 'last few seats',
  'closing today', 'closes today', 'first come',
];

export const URGENCY_TERMS = [
  'within 10 minutes', 'within ten minutes', 'within 15 minutes', 'within 30 minutes',
  'within 24 hours', 'within 48 hours', 'within two hours', 'within 2 hours', 'within an hour',
  'within one hour', 'immediately', 'right now', 'asap', 'urgent', 'urgently', 'hurry',
  'last date', 'last chance', 'today itself', 'today only', 'limited seats', 'few seats left',
  'only a few slots', 'expires today', 'expires soon', 'before 6 pm', 'before 5 pm',
  'don\'t delay', 'do not delay', 'no extension', 'act fast',
  'వెంటనే', 'ఇప్పుడే', 'తక్షణమే', 'త్వరగా', 'చివరి తేదీ', 'గడువు', 'నిమిషాల్లో', 'గంటల్లో',
];

export const THREAT_TERMS = [
  'seat will be cancelled', 'seat will be released', 'offer will be withdrawn', 'offer will be cancelled',
  'opportunity will be lost', 'will be rejected', 'cancelled automatically', 'no extension',
  'we will not consider', 'your candidature will be cancelled', 'seat will be given to another',
  'సీటు రద్దు', 'అవకాశం పోతుంది',
];

export const SENSITIVE_CATEGORIES = [
  {
    id: 'otp',
    label: 'One-time password or card details',
    weight: 4,
    terms: ['otp', 'one time password', 'one-time password', 'cvv', 'card number', 'debit card', 'credit card', 'upi pin', 'atm pin', 'net banking password', 'ఓటీపీ', 'పాస్వర్డ్'],
  },
  {
    id: 'aadhaar',
    label: 'Aadhaar details',
    weight: 3,
    terms: ['aadhaar', 'aadhar', 'adhar', 'ఆధార్', 'ఆధార్ కార్డు'],
  },
  {
    id: 'pan',
    label: 'PAN details',
    weight: 3,
    terms: ['pan card', 'pan number', 'పాన్ కార్డు'],
  },
  {
    id: 'bank',
    label: 'Bank account details',
    weight: 3,
    terms: ['bank account', 'account number', 'ifsc', 'passbook', 'బ్యాంక్ ఖాతా', 'ఖాతా నంబర్'],
  },
  {
    id: 'documents',
    label: 'Original documents',
    weight: 2,
    terms: ['original documents', 'original certificates', 'marks memo', 'passport', 'voter id', 'school certificate'],
  },
];

export const ROLE_WORDS = [
  'web development', 'frontend', 'front end', 'backend', 'back end', 'full stack', 'data entry',
  'data science', 'data analyst', 'machine learning', 'software development', 'software engineer',
  'android', 'ios', 'python', 'java', 'digital marketing', 'content writing', 'content writer',
  'graphic design', 'ui/ux', 'human resources', 'hr', 'business development', 'sales', 'marketing',
  'testing', 'qa', 'devops', 'cloud', 'cyber security', 'support', 'operations', 'finance',
  'video editing', 'social media',
];

export const NEGATION_WORDS = ['no', 'not', 'never', 'without', 'zero', 'nil', 'లేదు', 'అవసరం లేదు'];
