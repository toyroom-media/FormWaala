export type ExamCategoryId =
  | 'upsc'
  | 'ssc'
  | 'railways'
  | 'banking'
  | 'defence'
  | 'state-psc'
  | 'engineering'
  | 'medical'
  | 'boards'
  | 'university'
  | 'teaching'
  | 'design-law';

export interface ExamDirectoryItem {
  code: string;
  nameEn: string;
  nameHi: string;
  body: string;
  category: ExamCategoryId;
  url: string;
}

export const EXAM_CATEGORIES: Array<{ id: ExamCategoryId | 'all'; en: string; hi: string }> = [
  { id: 'all', en: 'All', hi: 'सभी' },
  { id: 'upsc', en: 'UPSC', hi: 'UPSC' },
  { id: 'ssc', en: 'SSC', hi: 'SSC' },
  { id: 'railways', en: 'Railways', hi: 'रेलवे' },
  { id: 'banking', en: 'Banking', hi: 'बैंकिंग' },
  { id: 'defence', en: 'Defence', hi: 'रक्षा' },
  { id: 'state-psc', en: 'State PSC', hi: 'राज्य PSC' },
  { id: 'engineering', en: 'Engineering', hi: 'इंजीनियरिंग' },
  { id: 'medical', en: 'Medical', hi: 'मेडिकल' },
  { id: 'boards', en: 'Board Exams', hi: 'बोर्ड परीक्षा' },
  { id: 'university', en: 'University', hi: 'विश्वविद्यालय' },
  { id: 'teaching', en: 'Teaching', hi: 'शिक्षण' },
  { id: 'design-law', en: 'Design & Law', hi: 'डिज़ाइन व लॉ' },
];

export const EXAM_DIRECTORY: ExamDirectoryItem[] = [
  // UPSC
  { code: 'UPSC CSE', nameEn: 'Civil Services Examination (IAS / IPS / IFS)', nameHi: 'सिविल सेवा परीक्षा (IAS / IPS / IFS)', body: 'UPSC', category: 'upsc', url: 'https://upsc.gov.in/' },
  { code: 'UPSC NDA', nameEn: 'National Defence Academy & Naval Academy', nameHi: 'राष्ट्रीय रक्षा अकादमी परीक्षा (NDA)', body: 'UPSC', category: 'upsc', url: 'https://upsconline.nic.in/' },
  { code: 'UPSC CDS', nameEn: 'Combined Defence Services Exam', nameHi: 'सम्मिलित रक्षा सेवा परीक्षा (CDS)', body: 'UPSC', category: 'upsc', url: 'https://upsconline.nic.in/' },
  { code: 'UPSC CAPF', nameEn: 'Central Armed Police Forces (AC)', nameHi: 'केंद्रीय सशस्त्र पुलिस बल (AC)', body: 'UPSC', category: 'upsc', url: 'https://upsc.gov.in/' },
  { code: 'UPSC IES/ISS', nameEn: 'Indian Economic / Statistical Service', nameHi: 'भारतीय आर्थिक / सांख्यिकी सेवा', body: 'UPSC', category: 'upsc', url: 'https://upsc.gov.in/' },
  { code: 'UPSC ESE', nameEn: 'Engineering Services Examination', nameHi: 'इंजीनियरिंग सेवा परीक्षा (ESE)', body: 'UPSC', category: 'upsc', url: 'https://upsc.gov.in/' },
  { code: 'UPSC CMS', nameEn: 'Combined Medical Services Examination', nameHi: 'सम्मिलित चिकित्सा सेवा परीक्षा', body: 'UPSC', category: 'upsc', url: 'https://upsc.gov.in/' },
  { code: 'UPSC EPFO', nameEn: 'EPFO Enforcement / Accounts Officer', nameHi: 'EPFO प्रवर्तन / लेखा अधिकारी', body: 'UPSC', category: 'upsc', url: 'https://upsconline.nic.in/' },

  // SSC
  { code: 'SSC CGL', nameEn: 'Combined Graduate Level Examination', nameHi: 'संयुक्त स्नातक स्तरीय परीक्षा (CGL)', body: 'SSC', category: 'ssc', url: 'https://ssc.gov.in/' },
  { code: 'SSC CHSL', nameEn: 'Combined Higher Secondary Level (10+2)', nameHi: 'संयुक्त उच्चतर माध्यमिक स्तर (CHSL)', body: 'SSC', category: 'ssc', url: 'https://ssc.gov.in/' },
  { code: 'SSC GD', nameEn: 'Constable (GD) in CAPFs, SSF & Assam Rifles', nameHi: 'कांस्टेबल (GD) भर्ती परीक्षा', body: 'SSC', category: 'ssc', url: 'https://ssc.gov.in/' },
  { code: 'SSC MTS', nameEn: 'Multi-Tasking (Non-Technical) Staff & Havaldar', nameHi: 'मल्टी-टास्किंग स्टाफ व हवलदार (MTS)', body: 'SSC', category: 'ssc', url: 'https://ssc.gov.in/' },
  { code: 'SSC CPO', nameEn: 'SI in Delhi Police & CAPFs', nameHi: 'दिल्ली पुलिस व CAPF सब-इंस्पेक्टर', body: 'SSC', category: 'ssc', url: 'https://ssc.gov.in/' },
  { code: 'SSC JE', nameEn: 'Junior Engineer (Civil, Mechanical, Electrical)', nameHi: 'जूनियर इंजीनियर परीक्षा (SSC JE)', body: 'SSC', category: 'ssc', url: 'https://ssc.gov.in/' },
  { code: 'SSC Steno', nameEn: 'Stenographer Grade C & D Examination', nameHi: 'स्टेनोग्राफर ग्रेड C एवं D परीक्षा', body: 'SSC', category: 'ssc', url: 'https://ssc.gov.in/' },
  { code: 'SSC Selection', nameEn: 'Selection Post Phase Recruitment', nameHi: 'सिलेक्शन पोस्ट भर्ती परीक्षा', body: 'SSC', category: 'ssc', url: 'https://ssc.gov.in/' },

  // Railways
  { code: 'RRB NTPC', nameEn: 'Non-Technical Popular Categories', nameHi: 'रेलवे NTPC भर्ती परीक्षा', body: 'RRB', category: 'railways', url: 'https://www.rrbapply.gov.in/' },
  { code: 'RRB Group D', nameEn: 'Level-1 Posts (Track Maintainer, Helper)', nameHi: 'रेलवे ग्रुप D (लेवल-1) भर्ती', body: 'RRB / RRC', category: 'railways', url: 'https://www.rrbapply.gov.in/' },
  { code: 'RRB ALP', nameEn: 'Assistant Loco Pilot Recruitment', nameHi: 'सहायक लोको पायलट (ALP)', body: 'RRB', category: 'railways', url: 'https://www.rrbapply.gov.in/' },
  { code: 'RRB JE', nameEn: 'Junior Engineer, DMS & CMA', nameHi: 'रेलवे जूनियर इंजीनियर (JE)', body: 'RRB', category: 'railways', url: 'https://www.rrbapply.gov.in/' },
  { code: 'RRB Technician', nameEn: 'Technician Grade I & III Recruitment', nameHi: 'रेलवे तकनीशियन भर्ती', body: 'RRB', category: 'railways', url: 'https://www.rrbapply.gov.in/' },
  { code: 'RPF SI / Const.', nameEn: 'Railway Protection Force SI & Constable', nameHi: 'RPF सब-इंस्पेक्टर व कांस्टेबल', body: 'RRB / RPF', category: 'railways', url: 'https://www.rrbapply.gov.in/' },
  { code: 'RRB Paramedical', nameEn: 'Paramedical Categories (Nursing, Pharmacist)', nameHi: 'रेलवे पैरामेडिकल भर्ती', body: 'RRB', category: 'railways', url: 'https://www.rrbapply.gov.in/' },

  // Banking & Insurance
  { code: 'IBPS PO', nameEn: 'Probationary Officer / Management Trainee', nameHi: 'IBPS प्रोबेशनरी ऑफिसर (PO)', body: 'IBPS', category: 'banking', url: 'https://www.ibps.in/' },
  { code: 'IBPS Clerk', nameEn: 'Customer Service Associate / Clerk', nameHi: 'IBPS क्लर्क परीक्षा', body: 'IBPS', category: 'banking', url: 'https://www.ibps.in/' },
  { code: 'IBPS RRB', nameEn: 'Regional Rural Bank Officer & Assistant', nameHi: 'IBPS ग्रामीण बैंक (RRB)', body: 'IBPS', category: 'banking', url: 'https://www.ibps.in/' },
  { code: 'IBPS SO', nameEn: 'Specialist Officer Recruitment', nameHi: 'IBPS स्पेशलिस्ट ऑफिसर (SO)', body: 'IBPS', category: 'banking', url: 'https://www.ibps.in/' },
  { code: 'SBI PO', nameEn: 'State Bank of India Probationary Officer', nameHi: 'SBI प्रोबेशनरी ऑफिसर (PO)', body: 'SBI', category: 'banking', url: 'https://sbi.co.in/web/careers' },
  { code: 'SBI Clerk', nameEn: 'SBI Junior Associates (Customer Support)', nameHi: 'SBI क्लर्क (जूनियर एसोसिएट)', body: 'SBI', category: 'banking', url: 'https://sbi.co.in/web/careers' },
  { code: 'RBI Grade B', nameEn: 'Reserve Bank of India Officers Grade B', nameHi: 'RBI ग्रेड B अधिकारी परीक्षा', body: 'RBI', category: 'banking', url: 'https://opportunities.rbi.org.in/' },
  { code: 'RBI Assistant', nameEn: 'RBI Assistant Recruitment Exam', nameHi: 'RBI असिस्टेंट भर्ती', body: 'RBI', category: 'banking', url: 'https://opportunities.rbi.org.in/' },
  { code: 'NABARD Grade A', nameEn: 'NABARD Assistant Manager Grade A', nameHi: 'NABARD ग्रेड A अधिकारी', body: 'NABARD', category: 'banking', url: 'https://www.nabard.org/careers-notices1.aspx' },
  { code: 'LIC AAO / ADO', nameEn: 'LIC Assistant Administrative / Dev. Officer', nameHi: 'LIC AAO / ADO भर्ती परीक्षा', body: 'LIC', category: 'banking', url: 'https://licindia.in/careers' },
  { code: 'UIIC / NIACL', nameEn: 'Public Sector Insurance Assistant & AO', nameHi: 'UIIC / NIACL असिस्टेंट व AO', body: 'UIIC / NIACL', category: 'banking', url: 'https://uiic.co.in/careers' },

  // Defence
  { code: 'Army Agniveer', nameEn: 'Indian Army Agniveer Common Entrance Exam', nameHi: 'भारतीय सेना अग्निवीर भर्ती', body: 'Indian Army', category: 'defence', url: 'https://joinindianarmy.nic.in/' },
  { code: 'AF Agniveer', nameEn: 'Indian Air Force Agniveer Vayu', nameHi: 'भारतीय वायु सेना अग्निवीर वायु', body: 'IAF', category: 'defence', url: 'https://agnipathvayu.cdac.in/' },
  { code: 'Navy Agniveer', nameEn: 'Indian Navy Agniveer (SSR / MR)', nameHi: 'भारतीय नौसेना अग्निवीर (SSR / MR)', body: 'Indian Navy', category: 'defence', url: 'https://www.joinindiannavy.gov.in/' },
  { code: 'AFCAT', nameEn: 'Air Force Common Admission Test', nameHi: 'एयर फोर्स कॉमन एडमिशन टेस्ट', body: 'IAF', category: 'defence', url: 'https://afcat.cdac.in/' },
  { code: 'Coast Guard', nameEn: 'Indian Coast Guard Navik & Yantrik', nameHi: 'भारतीय तटरक्षक नाविक व यांत्रिक', body: 'ICG', category: 'defence', url: 'https://joinindiancoastguard.cdac.in/' },
  { code: 'DRDO CEPTAM', nameEn: 'DRDO Senior Tech Assistant & Technician', nameHi: 'DRDO CEPTAM तकनीकी भर्ती', body: 'DRDO', category: 'defence', url: 'https://www.drdo.gov.in/' },

  // State PSC
  { code: 'UPPSC', nameEn: 'Uttar Pradesh Public Service Commission', nameHi: 'उत्तर प्रदेश लोक सेवा आयोग', body: 'UPPSC', category: 'state-psc', url: 'https://uppsc.up.nic.in/' },
  { code: 'UPSSSC', nameEn: 'UP Subordinate Services Selection Commission (PET)', nameHi: 'UPSSSC (PET व समूह ग भर्ती)', body: 'UPSSSC', category: 'state-psc', url: 'https://upsssc.gov.in/' },
  { code: 'BPSC', nameEn: 'Bihar Public Service Commission', nameHi: 'बिहार लोक सेवा आयोग', body: 'BPSC', category: 'state-psc', url: 'https://www.bpsc.bih.nic.in/' },
  { code: 'MPPSC', nameEn: 'Madhya Pradesh Public Service Commission', nameHi: 'मध्य प्रदेश लोक सेवा आयोग', body: 'MPPSC', category: 'state-psc', url: 'https://mppsc.mp.gov.in/' },
  { code: 'RPSC', nameEn: 'Rajasthan Public Service Commission', nameHi: 'राजस्थान लोक सेवा आयोग', body: 'RPSC', category: 'state-psc', url: 'https://rpsc.rajasthan.gov.in/' },
  { code: 'MPSC', nameEn: 'Maharashtra Public Service Commission', nameHi: 'महाराष्ट्र लोक सेवा आयोग', body: 'MPSC', category: 'state-psc', url: 'https://mpsc.gov.in/' },
  { code: 'GPSC', nameEn: 'Gujarat Public Service Commission', nameHi: 'गुजरात लोक सेवा आयोग', body: 'GPSC', category: 'state-psc', url: 'https://gpsc.gujarat.gov.in/' },
  { code: 'HPSC / HSSC', nameEn: 'Haryana Public Service & Staff Selection', nameHi: 'हरियाणा लोक सेवा व चयन आयोग', body: 'HPSC', category: 'state-psc', url: 'https://hpsc.gov.in/' },
  { code: 'DSSSB', nameEn: 'Delhi Subordinate Services Selection Board', nameHi: 'दिल्ली अधीनस्थ सेवा चयन बोर्ड', body: 'DSSSB', category: 'state-psc', url: 'https://dsssb.delhi.gov.in/' },
  { code: 'TNPSC', nameEn: 'Tamil Nadu Public Service Commission', nameHi: 'तमिलनाडु लोक सेवा आयोग', body: 'TNPSC', category: 'state-psc', url: 'https://www.tnpsc.gov.in/' },
  { code: 'KPSC', nameEn: 'Karnataka Public Service Commission', nameHi: 'कर्नाटक लोक सेवा आयोग', body: 'KPSC', category: 'state-psc', url: 'https://kpsc.kar.nic.in/' },
  { code: 'Kerala PSC', nameEn: 'Kerala Public Service Commission (Thulasi)', nameHi: 'केरल लोक सेवा आयोग', body: 'Kerala PSC', category: 'state-psc', url: 'https://www.keralapsc.gov.in/' },
  { code: 'WBPSC', nameEn: 'West Bengal Public Service Commission', nameHi: 'पश्चिम बंगाल लोक सेवा आयोग', body: 'WBPSC', category: 'state-psc', url: 'https://psc.wb.gov.in/' },
  { code: 'APPSC', nameEn: 'Andhra Pradesh Public Service Commission', nameHi: 'आंध्र प्रदेश लोक सेवा आयोग', body: 'APPSC', category: 'state-psc', url: 'https://psc.ap.gov.in/' },
  { code: 'TSPSC', nameEn: 'Telangana State Public Service Commission', nameHi: 'तेलंगाना लोक सेवा आयोग', body: 'TGPSC', category: 'state-psc', url: 'https://www.tgpsc.gov.in/' },
  { code: 'OPSC', nameEn: 'Odisha Public Service Commission', nameHi: 'ओडिशा लोक सेवा आयोग', body: 'OPSC', category: 'state-psc', url: 'https://www.opsc.gov.in/' },
  { code: 'JPSC', nameEn: 'Jharkhand Public Service Commission', nameHi: 'झारखंड लोक सेवा आयोग', body: 'JPSC', category: 'state-psc', url: 'https://www.jpsc.gov.in/' },
  { code: 'UKPSC', nameEn: 'Uttarakhand Public Service Commission', nameHi: 'उत्तराखंड लोक सेवा आयोग', body: 'UKPSC', category: 'state-psc', url: 'https://psc.uk.gov.in/' },
  { code: 'APSC', nameEn: 'Assam Public Service Commission', nameHi: 'असम लोक सेवा आयोग', body: 'APSC', category: 'state-psc', url: 'https://apsc.nic.in/' },
  { code: 'CGPSC', nameEn: 'Chhattisgarh Public Service Commission', nameHi: 'छत्तीसगढ़ लोक सेवा आयोग', body: 'CGPSC', category: 'state-psc', url: 'https://psc.cg.gov.in/' },

  // Engineering
  { code: 'JEE Main', nameEn: 'Joint Entrance Examination (Main)', nameHi: 'JEE मेन प्रवेश परीक्षा', body: 'NTA', category: 'engineering', url: 'https://jeemain.nta.nic.in/' },
  { code: 'JEE Advanced', nameEn: 'IIT Joint Entrance Examination (Advanced)', nameHi: 'IIT JEE एडवांस्ड परीक्षा', body: 'IITs', category: 'engineering', url: 'https://jeeadv.ac.in/' },
  { code: 'GATE', nameEn: 'Graduate Aptitude Test in Engineering', nameHi: 'GATE इंजीनियरिंग प्रवेश परीक्षा', body: 'IIT / IISc', category: 'engineering', url: 'https://gate2026.iitg.ac.in/' },
  { code: 'BITSAT', nameEn: 'BITS Pilani Admission Test', nameHi: 'BITS पिलानी प्रवेश परीक्षा', body: 'BITS Pilani', category: 'engineering', url: 'https://www.bitsadmission.com/' },
  { code: 'MHT CET', nameEn: 'Maharashtra Common Entrance Test', nameHi: 'महाराष्ट्र CET प्रवेश परीक्षा', body: 'State CET Cell', category: 'engineering', url: 'https://cetcell.mahacet.org/' },
  { code: 'KCET', nameEn: 'Karnataka Common Entrance Test', nameHi: 'कर्नाटक CET प्रवेश परीक्षा', body: 'KEA', category: 'engineering', url: 'https://cetonline.karnataka.gov.in/kea/' },
  { code: 'WBJEE', nameEn: 'West Bengal Joint Entrance Exam', nameHi: 'पश्चिम बंगाल संयुक्त प्रवेश परीक्षा', body: 'WBJEEB', category: 'engineering', url: 'https://wbjeeb.nic.in/' },
  { code: 'COMEDK', nameEn: 'COMEDK UGET Engineering Entrance', nameHi: 'COMEDK UGET इंजीनियरिंग परीक्षा', body: 'COMEDK', category: 'engineering', url: 'https://www.comedk.org/' },

  // Medical
  { code: 'NEET UG', nameEn: 'National Eligibility cum Entrance Test (UG)', nameHi: 'NEET UG मेडिकल प्रवेश परीक्षा', body: 'NTA', category: 'medical', url: 'https://exams.nta.ac.in/NEET/' },
  { code: 'NEET PG', nameEn: 'National Eligibility cum Entrance Test (PG)', nameHi: 'NEET PG मेडिकल परीक्षा', body: 'NBEMS', category: 'medical', url: 'https://natboard.edu.in/' },
  { code: 'AIIMS INI CET', nameEn: 'Institute of National Importance CET', nameHi: 'AIIMS INI CET परीक्षा', body: 'AIIMS', category: 'medical', url: 'https://www.aiimsexams.ac.in/' },
  { code: 'FMGE', nameEn: 'Foreign Medical Graduate Examination', nameHi: 'FMGE चिकित्सा परीक्षा', body: 'NBEMS', category: 'medical', url: 'https://natboard.edu.in/' },
  { code: 'AIAPGET', nameEn: 'All India AYUSH Post Graduate Entrance', nameHi: 'AYUSH पोस्ट ग्रेजुएट प्रवेश', body: 'NTA', category: 'medical', url: 'https://exams.nta.ac.in/AIAPGET/' },

  // Board Exams
  { code: 'CBSE', nameEn: 'Central Board of Secondary Education (10th / 12th)', nameHi: 'CBSE बोर्ड (10वीं / 12वीं)', body: 'CBSE', category: 'boards', url: 'https://www.cbse.gov.in/' },
  { code: 'CISCE / ICSE', nameEn: 'ICSE & ISC Board Examinations', nameHi: 'ICSE व ISC बोर्ड परीक्षा', body: 'CISCE', category: 'boards', url: 'https://cisce.org/' },
  { code: 'NIOS', nameEn: 'National Institute of Open Schooling', nameHi: 'राष्ट्रीय मुक्त विद्यालयी शिक्षा संस्थान', body: 'NIOS', category: 'boards', url: 'https://www.nios.ac.in/' },
  { code: 'UP Board', nameEn: 'UP Madhyamik Shiksha Parishad (10th / 12th)', nameHi: 'यूपी बोर्ड (UPMSP)', body: 'UPMSP', category: 'boards', url: 'https://upmsp.edu.in/' },
  { code: 'Bihar Board', nameEn: 'Bihar School Examination Board (BSEB)', nameHi: 'बिहार बोर्ड (BSEB)', body: 'BSEB', category: 'boards', url: 'https://biharboardonline.bihar.gov.in/' },
  { code: 'RBSE', nameEn: 'Board of Secondary Education Rajasthan', nameHi: 'राजस्थान माध्यमिक शिक्षा बोर्ड', body: 'RBSE', category: 'boards', url: 'https://rajeduboard.rajasthan.gov.in/' },
  { code: 'MPBSE', nameEn: 'MP Board of Secondary Education', nameHi: 'मध्य प्रदेश बोर्ड (MPBSE)', body: 'MPBSE', category: 'boards', url: 'https://mpbse.nic.in/' },
  { code: 'MSBSHSE', nameEn: 'Maharashtra State Board (SSC / HSC)', nameHi: 'महाराष्ट्र बोर्ड (SSC / HSC)', body: 'MSBSHSE', category: 'boards', url: 'https://mahahsscboard.in/' },

  // University & Management
  { code: 'CUET UG', nameEn: 'Common University Entrance Test (UG)', nameHi: 'CUET UG विश्वविद्यालय प्रवेश', body: 'NTA', category: 'university', url: 'https://cuet.nta.nic.in/' },
  { code: 'CUET PG', nameEn: 'Common University Entrance Test (PG)', nameHi: 'CUET PG स्नातकोत्तर प्रवेश', body: 'NTA', category: 'university', url: 'https://exams.nta.ac.in/CUET-PG/' },
  { code: 'CAT', nameEn: 'Common Admission Test (IIM MBA)', nameHi: 'CAT प्रबंधन प्रवेश परीक्षा', body: 'IIMs', category: 'university', url: 'https://iimcat.ac.in/' },
  { code: 'IGNOU', nameEn: 'Indira Gandhi National Open University', nameHi: 'इग्नू (IGNOU) प्रवेश व परिणाम', body: 'IGNOU', category: 'university', url: 'https://www.ignou.ac.in/' },
  { code: 'MAT', nameEn: 'Management Aptitude Test', nameHi: 'MAT प्रबंधन परीक्षा', body: 'AIMA', category: 'university', url: 'https://mat.aima.in/' },

  // Teaching
  { code: 'CTET', nameEn: 'Central Teacher Eligibility Test', nameHi: 'केंद्रीय शिक्षक पात्रता परीक्षा (CTET)', body: 'CBSE', category: 'teaching', url: 'https://ctet.nic.in/' },
  { code: 'UGC NET', nameEn: 'University Grants Commission NET / JRF', nameHi: 'UGC NET / JRF परीक्षा', body: 'NTA', category: 'teaching', url: 'https://ugcnet.nta.ac.in/' },
  { code: 'CSIR NET', nameEn: 'CSIR UGC National Eligibility Test', nameHi: 'CSIR NET विज्ञान परीक्षा', body: 'NTA', category: 'teaching', url: 'https://csirnet.nta.ac.in/' },
  { code: 'KVS', nameEn: 'Kendriya Vidyalaya Sangathan Recruitment', nameHi: 'केंद्रीय विद्यालय शिक्षक भर्ती (KVS)', body: 'KVS', category: 'teaching', url: 'https://kvsangathan.nic.in/' },
  { code: 'NVS', nameEn: 'Navodaya Vidyalaya Samiti Recruitment', nameHi: 'नवोदय विद्यालय भर्ती (NVS)', body: 'NVS', category: 'teaching', url: 'https://navodaya.gov.in/' },
  { code: 'REET', nameEn: 'Rajasthan Eligibility Exam for Teachers', nameHi: 'राजस्थान शिक्षक पात्रता परीक्षा (REET)', body: 'RBSE', category: 'teaching', url: 'https://rajeduboard.rajasthan.gov.in/' },

  // Design & Law
  { code: 'CLAT', nameEn: 'Common Law Admission Test (NLUs)', nameHi: 'CLAT लॉ प्रवेश परीक्षा', body: 'Consortium of NLUs', category: 'design-law', url: 'https://consortiumofnlus.ac.in/' },
  { code: 'AILET', nameEn: 'All India Law Entrance Test (NLU Delhi)', nameHi: 'AILET लॉ प्रवेश परीक्षा', body: 'NLU Delhi', category: 'design-law', url: 'https://nationallawuniversitydelhi.in/' },
  { code: 'NIFT', nameEn: 'National Institute of Fashion Technology', nameHi: 'NIFT फैशन डिज़ाइन प्रवेश', body: 'NTA / NIFT', category: 'design-law', url: 'https://www.nift.ac.in/' },
  { code: 'NID DAT', nameEn: 'National Institute of Design Aptitude Test', nameHi: 'NID डिज़ाइन प्रवेश परीक्षा', body: 'NID', category: 'design-law', url: 'https://admissions.nid.edu/' },
  { code: 'UCEED / CEED', nameEn: 'IIT Design Entrance Exams (UG & PG)', nameHi: 'IIT डिज़ाइन प्रवेश (UCEED / CEED)', body: 'IIT Bombay', category: 'design-law', url: 'https://www.uceed.iitb.ac.in/' },
  { code: 'NATA', nameEn: 'National Aptitude Test in Architecture', nameHi: 'NATA आर्किटेक्चर प्रवेश परीक्षा', body: 'CoA', category: 'design-law', url: 'https://www.nata.in/' },
];
