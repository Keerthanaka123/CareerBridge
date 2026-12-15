require('dotenv').config();
const path = require('path');
const connectDB = require('../config/db');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const MentorProfile = require('../models/MentorProfile');
const Category = require('../models/Category');
const Module = require('../models/Module');
const Lesson = require('../models/Lesson');
const Resource = require('../models/Resource');
const Question = require('../models/Question');
const Quiz = require('../models/Quiz');
const Test = require('../models/Test');
const Puzzle = require('../models/Puzzle');
const Booking = require('../models/Booking');
const Review = require('../models/Review');
const LearningProgress = require('../models/LearningProgress');
const QuizAttempt = require('../models/QuizAttempt');
const { generateStudyPdf } = require('./pdfGenerator');
const { normalizeIndianPhone } = require('../validators/authValidators');

function getFutureDate(daysAhead) {
  const d = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  return d.toISOString().split('T')[0];
}

async function seedDatabase({ skipConnect = false } = {}) {
  if (!skipConnect) {
    await connectDB();
  }

  const existingCategories = await Category.countDocuments();
  if (existingCategories > 0) {
    console.log('CareerBridge seed data already exists. Skipping duplicate seeding.');
    return;
  }

  console.log('Seeding CareerBridge database...');

  // 1. Admin Account
  const adminEmail = (process.env.ADMIN_SEED_EMAIL || 'admin@careerbridge.edu').trim().toLowerCase();
  const adminPhone = normalizeIndianPhone(process.env.ADMIN_SEED_PHONE || '9876543210') || '+919876543210';
  const adminUser = await User.create({
    fullName: process.env.ADMIN_SEED_NAME || 'CareerBridge Administrator',
    email: adminEmail,
    phone: adminPhone,
    password: process.env.ADMIN_SEED_PASSWORD || 'Admin@12345',
    role: 'admin',
    acceptedTermsAt: new Date(),
  });

  // 2. Demo Students
  const student1 = await User.create({
    fullName: 'Aarav Sharma',
    email: 'aarav@careerbridge.edu',
    phone: '+919811223344',
    password: 'Student@123',
    role: 'student',
    acceptedTermsAt: new Date(),
  });
  await StudentProfile.create({
    user: student1._id,
    college: 'RV Institute of Technology',
    degree: 'B.E.',
    branch: 'Information Science & Engineering',
    graduationYear: 2027,
    skills: ['JavaScript', 'React', 'Node.js', 'SQL', 'DSA'],
    careerGoal: 'Full-Stack Software Engineer',
    bio: 'Final-year ISE student preparing for campus placements and product engineering roles.',
    points: 120,
    badges: [
      { name: 'CareerBridge Explorer', description: 'Joined CareerBridge to build career readiness.' },
      { name: 'Early Achiever', description: 'Started practicing placement aptitude and DSA.' },
    ],
  });

  const student2 = await User.create({
    fullName: 'Diya Nair',
    email: 'diya@careerbridge.edu',
    phone: '+919822334455',
    password: 'Student@123',
    role: 'student',
    acceptedTermsAt: new Date(),
  });
  await StudentProfile.create({
    user: student2._id,
    college: 'BMS College of Engineering',
    degree: 'B.E.',
    branch: 'Computer Science',
    graduationYear: 2027,
    skills: ['Python', 'Java', 'DBMS', 'Aptitude'],
    careerGoal: 'Backend & Cloud Engineer',
    points: 80,
    badges: [{ name: 'CareerBridge Explorer', description: 'Joined CareerBridge.' }],
  });

  // 3. Demo Mentors (3 Approved, 1 Pending)
  const mentorUser1 = await User.create({
    fullName: 'Ananya Deshmukh',
    email: 'ananya.mentor@careerbridge.edu',
    phone: '+919845012345',
    password: 'Mentor@123',
    role: 'mentor',
    acceptedTermsAt: new Date(),
  });
  const mentorProfile1 = await MentorProfile.create({
    user: mentorUser1._id,
    professionalTitle: 'Senior Software Engineer',
    company: 'Infosys Finacle',
    qualifications: 'M.Tech CSE, NIT Surathkal',
    experienceYears: 7,
    expertise: ['Data Structures and Algorithms', 'Technical Interview Preparation', 'Programming'],
    bio: '7+ years mentoring undergraduate engineering students for product-based and tier-1 IT placements.',
    approvalStatus: 'approved',
    ratingAverage: 4.9,
    ratingCount: 1,
    completedSessionsCount: 14,
    services: [
      {
        title: '1-on-1 DSA & Coding Mock Interview',
        category: 'Mock Interview',
        description: '45-minute live coding round with real placement questions and detailed feedback.',
        durationMinutes: 45,
        price: 299,
      },
      {
        title: 'Technical Resume & Project Review',
        category: 'Resume Review',
        description: 'Line-by-line review of your ATS resume and academic projects.',
        durationMinutes: 30,
        price: 199,
      },
      {
        title: 'Free Placement Strategy Intro Call',
        category: 'Career Guidance',
        description: '15-minute introductory roadmap session for students.',
        durationMinutes: 20,
        price: 0,
      },
    ],
    availableSlots: [
      { date: getFutureDate(2), startTime: '17:00', endTime: '17:45', isBooked: false },
      { date: getFutureDate(3), startTime: '18:30', endTime: '19:15', isBooked: false },
      { date: getFutureDate(4), startTime: '11:00', endTime: '11:45', isBooked: false },
    ],
  });

  const mentorUser2 = await User.create({
    fullName: 'Vikramaditya Kulkarni',
    email: 'vikram.mentor@careerbridge.edu',
    phone: '+919845067890',
    password: 'Mentor@123',
    role: 'mentor',
    acceptedTermsAt: new Date(),
  });
  const mentorProfile2 = await MentorProfile.create({
    user: mentorUser2._id,
    professionalTitle: 'Lead HR & Talent Partner',
    company: 'Zoho Corp',
    qualifications: 'MBA HR, XLRI',
    experienceYears: 9,
    expertise: ['HR Interview Preparation', 'Communication Skills', 'Resume and Career Preparation'],
    bio: 'Conducted 1,200+ campus recruitment HR interviews across Indian engineering colleges.',
    approvalStatus: 'approved',
    ratingAverage: 4.8,
    ratingCount: 1,
    completedSessionsCount: 22,
    services: [
      {
        title: 'HR & Behavioural Mock Interview',
        category: 'Mock Interview',
        description: 'Practice STAR-method answers, salary questions, and communication poise.',
        durationMinutes: 45,
        price: 249,
      },
      {
        title: 'Career Roadmap & Internship Guidance',
        category: 'Career Guidance',
        description: 'Personalized action plan for off-campus and campus hiring.',
        durationMinutes: 40,
        price: 149,
      },
    ],
    availableSlots: [
      { date: getFutureDate(2), startTime: '16:00', endTime: '16:45', isBooked: false },
      { date: getFutureDate(5), startTime: '19:00', endTime: '19:45', isBooked: false },
    ],
  });

  const mentorUser3 = await User.create({
    fullName: 'Rohan Malhotra',
    email: 'rohan.mentor@careerbridge.edu',
    phone: '+919880011223',
    password: 'Mentor@123',
    role: 'mentor',
    acceptedTermsAt: new Date(),
  });
  await MentorProfile.create({
    user: mentorUser3._id,
    professionalTitle: 'Quantitative Aptitude Coach',
    company: 'CareerBridge Partner Faculty',
    qualifications: 'B.E. Mechanical, IIT Madras',
    experienceYears: 5,
    expertise: ['Aptitude', 'Logical Reasoning'],
    bio: 'Specializes in fast mental math tricks and placement aptitude test strategies.',
    approvalStatus: 'approved',
    ratingAverage: 4.7,
    ratingCount: 0,
    completedSessionsCount: 9,
    services: [
      {
        title: 'Aptitude Speed & Accuracy Clinic',
        category: 'Career Guidance',
        description: 'Master percentages, time & work, and permutation shortcuts.',
        durationMinutes: 45,
        price: 199,
      },
    ],
    availableSlots: [
      { date: getFutureDate(3), startTime: '10:00', endTime: '10:45', isBooked: false },
    ],
  });

  const pendingMentorUser = await User.create({
    fullName: 'Meera Iyer',
    email: 'meera.pending@careerbridge.edu',
    phone: '+919880044556',
    password: 'Mentor@123',
    role: 'mentor',
    acceptedTermsAt: new Date(),
  });
  await MentorProfile.create({
    user: pendingMentorUser._id,
    professionalTitle: 'Cloud Architect',
    company: 'TechMahindra',
    qualifications: 'B.Tech IT',
    experienceYears: 6,
    expertise: ['Technical Interview Preparation'],
    bio: 'AWS & DevOps specialist awaiting admin verification.',
    approvalStatus: 'pending',
  });

  // 4. 8 Learning Categories
  const categorySpecs = [
    { name: 'Aptitude', slug: 'aptitude', description: 'Quantitative formulas, percentages, time & work, and speed math.', icon: 'Calculator', order: 1 },
    { name: 'Programming', slug: 'programming', description: 'Core JavaScript, Python, C++, OOP, and database fundamentals.', icon: 'Code2', order: 2 },
    { name: 'Data Structures and Algorithms', slug: 'dsa', description: 'Arrays, linked lists, trees, sorting, recursion, and complexity.', icon: 'GitBranch', order: 3 },
    { name: 'Logical Reasoning', slug: 'logical-reasoning', description: 'Syllogisms, seating arrangements, blood relations, and series.', icon: 'Brain', order: 4 },
    { name: 'Technical Interview Preparation', slug: 'technical-interview', description: 'DBMS, OS, Computer Networks, and system design essentials.', icon: 'Cpu', order: 5 },
    { name: 'HR Interview Preparation', slug: 'hr-interview', description: 'STAR framework, strengths/weaknesses, and behavioural clarity.', icon: 'Users', order: 6 },
    { name: 'Communication Skills', slug: 'communication-skills', description: 'Group discussions, email etiquette, and structured speaking.', icon: 'MessageSquare', order: 7 },
    { name: 'Resume and Career Preparation', slug: 'resume-career', description: 'ATS-friendly resumes, LinkedIn profiles, and portfolio strategy.', icon: 'FileText', order: 8 },
  ];

  const categories = await Category.insertMany(categorySpecs);
  const catBySlug = {};
  categories.forEach((c) => {
    catBySlug[c.slug] = c;
  });

  // 5. Learning Modules + Lessons + Generated PDFs
  const moduleSpecs = [
    {
      category: catBySlug['aptitude']._id,
      categoryName: 'Aptitude',
      title: 'Percentages, Profit & Loss Mastery',
      slug: 'percentages-profit-loss-mastery',
      shortDescription: 'Build rock-solid speed in percentage conversions, successive changes, and profit/loss.',
      learningObjectives: [
        'Convert fractions to percentages mentally in seconds',
        'Solve successive percentage increase/decrease problems accurately',
        'Master cost price, selling price, discount, and markup equations',
      ],
      difficulty: 'Beginner',
      estimatedDurationMinutes: 50,
      summary: 'Percentages and Profit & Loss appear in over 80% of campus aptitude screening tests.',
      importantPoints: [
        '1/8 = 12.5%, 1/6 = 16.67%, 1/7 = 14.28%',
        'Successive change formula: a + b + (ab/100)%',
        'Profit or loss is always calculated on Cost Price unless stated otherwise.',
      ],
      formulas: [
        { label: 'Profit %', expression: '((SP - CP) / CP) * 100' },
        { label: 'Successive %', expression: 'a + b + (a * b) / 100' },
      ],
      lessons: [
        {
          title: 'Fraction-to-Percentage Shortcuts',
          order: 1,
          explanation:
            'Memorizing standard fraction equivalents eliminates tedious multiplication during timed placement tests. Instead of computing 12.5% of 640 via decimals, divide 640 by 8 to get 80 immediately.',
          examples: [
            {
              title: 'Quick Percentage Calculation',
              problem: 'Find 16.67% of 480 + 12.5% of 320.',
              solution: '16.67% is 1/6, so 480/6 = 80. 12.5% is 1/8, so 320/8 = 40. Total = 80 + 40 = 120.',
            },
          ],
          formulas: [{ name: 'Fraction Equivalence', formula: 'x% = x / 100', note: 'Use 1/n equivalents for speed' }],
          importantPoints: ['Always simplify ratios before multiplying.', 'Check whether the base value is original or final.'],
          summary: 'Fraction shortcuts cut calculation time by more than half.',
          estimatedMinutes: 20,
        },
        {
          title: 'Profit, Loss & Marked Price',
          order: 2,
          explanation:
            'Merchants mark up goods above Cost Price (CP) to arrive at Marked Price (MP), then offer a discount on MP to reach Selling Price (SP). Keep CP as 100 units when no absolute price is provided.',
          examples: [
            {
              title: 'Markup and Discount Problem',
              problem: 'An item is marked 40% above CP and sold at a 20% discount. Find the net profit %.',
              solution: 'Let CP = 100. MP = 140. Discount = 20% of 140 = 28. SP = 140 - 28 = 112. Profit = 12%.',
            },
          ],
          formulas: [{ name: 'Discount %', formula: '((MP - SP) / MP) * 100', note: 'Discount is always on Marked Price' }],
          importantPoints: ['Discount is on MP; Profit/Loss is on CP.'],
          summary: 'Assume CP = 100 for ratio-based profit and loss questions.',
          estimatedMinutes: 30,
        },
      ],
      pdfFileName: 'Aptitude_Percentages_Profit_Loss_Notes.pdf',
    },
    {
      category: catBySlug['programming']._id,
      categoryName: 'Programming',
      title: 'Modern JavaScript & Async Foundations',
      slug: 'modern-javascript-async-foundations',
      shortDescription: 'Understand closures, event loop, Promises, async/await, and clean ES6+ patterns.',
      learningObjectives: [
        'Explain lexical scope and closures clearly in interviews',
        'Trace microtask vs macrotask execution in the JS event loop',
        'Write clean asynchronous code using async/await with try/catch',
      ],
      difficulty: 'Intermediate',
      estimatedDurationMinutes: 60,
      summary: 'A foundational module for MERN developers and technical coding interviews.',
      importantPoints: [
        'let and const are block-scoped; var is function-scoped.',
        'Microtasks (Promises) run before macrotasks (setTimeout) after the call stack clears.',
      ],
      formulas: [{ label: 'Promise Chaining', expression: 'fetch(url).then(res => res.json()).catch(err => ...)' }],
      lessons: [
        {
          title: 'Scope, Hoisting & Closures',
          order: 1,
          explanation:
            'A closure is formed when an inner function remembers and accesses variables from its outer lexical scope even after the outer function has finished executing.',
          examples: [
            {
              title: 'Counter Factory with Closure',
              problem: 'Create a private counter function without global variables.',
              solution: 'Return an inner function that increments and returns a local count variable.',
              codeSnippet: 'function createCounter() {\n  let count = 0;\n  return () => ++count;\n}\nconst next = createCounter();\nconsole.log(next(), next()); // 1, 2',
            },
          ],
          importantPoints: ['Closures power data encapsulation, memoization, and React hooks.'],
          summary: 'Closures bind inner functions to their creation environment.',
          estimatedMinutes: 30,
        },
        {
          title: 'Promises, Event Loop & Async/Await',
          order: 2,
          explanation:
            'JavaScript runs on a single main thread with a call stack, Web APIs, microtask queue, and callback queue. Async/await is syntactic sugar over Promises that makes asynchronous flow readable.',
          examples: [
            {
              title: 'Parallel Async Requests',
              problem: 'Fetch user profile and notifications concurrently.',
              solution: 'Use Promise.all to await independent requests together.',
              codeSnippet: 'const [profile, notifs] = await Promise.all([fetchProfile(), fetchNotifs()]);',
            },
          ],
          importantPoints: ['Always wrap await calls in try/catch for graceful error handling.'],
          summary: 'Use Promise.all for independent async tasks to avoid sequential waterfalls.',
          estimatedMinutes: 30,
        },
      ],
      pdfFileName: 'Modern_JavaScript_Async_Guide.pdf',
    },
    {
      category: catBySlug['dsa']._id,
      categoryName: 'Data Structures and Algorithms',
      title: 'Arrays, Two Pointers & Sliding Window',
      slug: 'arrays-two-pointers-sliding-window',
      shortDescription: 'Solve O(n^2) subarray problems in O(n) time using two pointers and sliding windows.',
      learningObjectives: [
        'Identify when two pointers reduce nested loops',
        'Apply fixed and variable sliding windows to strings and arrays',
        'Analyze time and space complexity using Big-O notation',
      ],
      difficulty: 'Intermediate',
      estimatedDurationMinutes: 65,
      summary: 'Master the two most frequently tested coding interview patterns.',
      importantPoints: [
        'Sorted arrays are strong candidates for opposite-end two pointers.',
        'Variable sliding windows expand right and shrink left when constraints break.',
      ],
      formulas: [{ label: 'Time Complexity', expression: 'O(n) linear pass vs O(n^2) brute force' }],
      lessons: [
        {
          title: 'Two-Pointer Technique',
          order: 1,
          explanation:
            'By maintaining two indices (left and right, or slow and fast), you can pair elements or partition arrays in a single pass with O(1) extra space.',
          examples: [
            {
              title: 'Two Sum in Sorted Array',
              problem: 'Find two numbers in a sorted array that sum to target.',
              solution: 'Start left=0, right=n-1. Move left++ if sum < target, right-- if sum > target.',
              codeSnippet: 'while (l < r) {\n  const s = arr[l] + arr[r];\n  if (s === target) return [l, r];\n  s < target ? l++ : r--;\n}',
            },
          ],
          importantPoints: ['Verify whether the array must be sorted first.'],
          summary: 'Two pointers eliminate redundant inner-loop scans.',
          estimatedMinutes: 30,
        },
      ],
      pdfFileName: 'DSA_Two_Pointers_Sliding_Window.pdf',
    },
    {
      category: catBySlug['logical-reasoning']._id,
      categoryName: 'Logical Reasoning',
      title: 'Syllogisms, Blood Relations & Seating',
      slug: 'syllogisms-blood-relations-seating',
      shortDescription: 'Use Venn diagrams and family trees to solve reasoning puzzles with 100% accuracy.',
      learningObjectives: [
        'Draw minimal Venn diagrams for All, Some, and No statements',
        'Decode multi-generation blood relation chains reliably',
      ],
      difficulty: 'Beginner',
      estimatedDurationMinutes: 45,
      summary: 'Structured visual notation prevents careless mistakes in logical reasoning rounds.',
      importantPoints: ['Never assume "Some A are B" means "Some A are not B".'],
      lessons: [
        {
          title: 'Venn Diagram Rules for Syllogisms',
          order: 1,
          explanation:
            'A definite conclusion must hold true in ALL possible Venn diagrams that satisfy the premises. If even one valid diagram contradicts the conclusion, it does not follow.',
          examples: [
            {
              title: 'Classic Syllogism Check',
              problem: 'Statements: All pens are books. Some books are blue. Conclusion: Some pens are blue.',
              solution: 'Does not definitely follow, because blue books could be completely outside the pens circle.',
            },
          ],
          importantPoints: ['Test edge-case overlap diagrams before marking a definite conclusion.'],
          summary: 'Visual diagrams turn tricky verbal logic into clear set relationships.',
          estimatedMinutes: 25,
        },
      ],
      pdfFileName: 'Logical_Reasoning_Workbook.pdf',
    },
    {
      category: catBySlug['technical-interview']._id,
      categoryName: 'Technical Interview Preparation',
      title: 'DBMS Normalization, Indexing & SQL',
      slug: 'dbms-normalization-indexing-sql',
      shortDescription: 'Ace core CS interview questions on ACID, 1NF–BCNF, B-Tree indexes, and SQL joins.',
      learningObjectives: [
        'Explain ACID properties with real transaction examples',
        'Distinguish between 1NF, 2NF, 3NF, and BCNF',
        'Understand how database indexes speed up reads vs write overhead',
      ],
      difficulty: 'Intermediate',
      estimatedDurationMinutes: 55,
      summary: 'Core DBMS concepts asked in almost every software engineering interview.',
      importantPoints: ['ACID stands for Atomicity, Consistency, Isolation, Durability.'],
      lessons: [
        {
          title: 'ACID Properties & Normalization',
          order: 1,
          explanation:
            'Normalization reduces data redundancy and update anomalies. 1NF enforces atomic values, 2NF removes partial dependency, and 3NF removes transitive dependency.',
          examples: [
            {
              title: 'Real-World Atomicity Example',
              problem: 'Why do bank transfers require Atomicity?',
              solution: 'Both debit from Account A and credit to Account B must succeed together or roll back completely.',
            },
          ],
          importantPoints: ['Use composite indexes wisely on frequently filtered columns.'],
          summary: 'Clean schema design balances normalization with query performance.',
          estimatedMinutes: 30,
        },
      ],
      pdfFileName: 'DBMS_Technical_Interview_Cheatsheet.pdf',
    },
    {
      category: catBySlug['hr-interview']._id,
      categoryName: 'HR Interview Preparation',
      title: 'STAR Method & Behavioural Excellence',
      slug: 'star-method-behavioural-excellence',
      shortDescription: 'Structure compelling stories for teamwork, conflict, leadership, and career goals.',
      learningObjectives: [
        'Answer "Tell me about yourself" in a crisp 60-second pitch',
        'Apply Situation-Task-Action-Result (STAR) to behavioural prompts',
      ],
      difficulty: 'Beginner',
      estimatedDurationMinutes: 40,
      summary: 'Turn your academic projects and team experiences into memorable HR answers.',
      importantPoints: ['Focus 60% of a STAR answer on Action and measurable Result.'],
      lessons: [
        {
          title: 'Crafting Your 60-Second Introduction',
          order: 1,
          explanation:
            'Structure your introduction as Present (degree, key skills) -> Past (impactful projects/internships) -> Future (why this role and company excite you).',
          examples: [
            {
              title: 'Sample ISE Student Intro',
              problem: 'How to introduce a MERN project without sounding generic?',
              solution: 'Mention the concrete problem solved, architecture chosen, and measurable outcome.',
            },
          ],
          importantPoints: ['Keep your tone warm, confident, and conversational.'],
          summary: 'Preparation makes behavioural answers sound natural, not rehearsed.',
          estimatedMinutes: 20,
        },
      ],
      pdfFileName: 'HR_Interview_STAR_Playbook.pdf',
    },
    {
      category: catBySlug['communication-skills']._id,
      categoryName: 'Communication Skills',
      title: 'Group Discussions & Workplace Clarity',
      slug: 'group-discussions-workplace-clarity',
      shortDescription: 'Contribute meaningfully in campus Group Discussions and professional emails.',
      learningObjectives: [
        'Use the PREP framework (Point, Reason, Example, Point) when speaking',
        'Write concise, polite professional emails to recruiters and mentors',
      ],
      difficulty: 'Beginner',
      estimatedDurationMinutes: 35,
      summary: 'Strong communication multiplies the impact of your technical skills.',
      importantPoints: ['Listen actively in Group Discussions and build on others’ points respectfully.'],
      lessons: [
        {
          title: 'The PREP Speaking Framework',
          order: 1,
          explanation:
            'Whenever asked an open-ended question, state your Point first, back it with a Reason, illustrate with a brief Example, and restate your Point.',
          examples: [
            {
              title: 'GD Entry Example',
              problem: 'How to enter a noisy group discussion politely?',
              solution: 'Acknowledge the previous speaker briefly and introduce a fresh perspective with PREP.',
            },
          ],
          importantPoints: ['Clarity and composure matter far more than speaking loudly.'],
          summary: 'Structured speaking keeps you calm under pressure.',
          estimatedMinutes: 20,
        },
      ],
      pdfFileName: 'Communication_and_GD_Guide.pdf',
    },
    {
      category: catBySlug['resume-career']._id,
      categoryName: 'Resume and Career Preparation',
      title: 'ATS-Ready Technical Resume Blueprint',
      slug: 'ats-ready-technical-resume-blueprint',
      shortDescription: 'Design a crisp 1-page engineering resume with strong action verbs and impact.',
      learningObjectives: [
        'Structure Education, Skills, Projects, and Experience for ATS parsers',
        'Replace weak descriptions with action-verb + tech-stack + outcome bullets',
      ],
      difficulty: 'Beginner',
      estimatedDurationMinutes: 40,
      summary: 'Your resume gets 7 seconds of initial scan—make every line count.',
      importantPoints: ['Stick to 1 page for freshers, clean typography, and zero typos.'],
      lessons: [
        {
          title: 'Writing Impactful Project Bullets',
          order: 1,
          explanation:
            'Follow the Google XYZ formula: Accomplished [X] as measured by [Y], by doing [Z]. Highlight real APIs, databases, and validation rather than vague buzzwords.',
          examples: [
            {
              title: 'Before vs After Bullet',
              problem: 'Weak: "Made a website for students."',
              solution: 'Strong: "Built a MERN career portal with JWT RBAC, Razorpay order verification, and 20 MongoDB models serving student assessments."',
            },
          ],
          importantPoints: ['Tailor keywords from the job description honestly.'],
          summary: 'Specificity and measurable outcomes make resumes stand out.',
          estimatedMinutes: 20,
        },
      ],
      pdfFileName: 'ATS_Resume_Blueprint.pdf',
    },
  ];

  const createdModules = [];
  for (const spec of moduleSpecs) {
    const mod = await Module.create({
      category: spec.category,
      title: spec.title,
      slug: spec.slug,
      shortDescription: spec.shortDescription,
      learningObjectives: spec.learningObjectives,
      difficulty: spec.difficulty,
      estimatedDurationMinutes: spec.estimatedDurationMinutes,
      summary: spec.summary,
      importantPoints: spec.importantPoints,
      formulas: spec.formulas || [],
      isPublished: true,
      createdBy: adminUser._id,
    });
    createdModules.push(mod);

    for (const l of spec.lessons) {
      await Lesson.create({
        module: mod._id,
        ...l,
      });
    }

    // Generate genuine PDF file for download
    const pdfPath = path.join(__dirname, '..', 'uploads', 'sample-pdfs', spec.pdfFileName);
    const { fileSizeBytes } = await generateStudyPdf({
      filePath: pdfPath,
      title: spec.title,
      categoryName: spec.categoryName,
      summary: spec.summary,
      points: spec.importantPoints,
      formulas: spec.formulas || [],
    });

    await Resource.create({
      module: mod._id,
      title: `${spec.title} — Study Notes (PDF)`,
      description: `Downloadable revision handbook for ${spec.title}.`,
      fileName: spec.pdfFileName,
      storedFileName: spec.pdfFileName,
      filePath: pdfPath,
      mimeType: 'application/pdf',
      fileSizeBytes,
      uploadedBy: adminUser._id,
    });
  }

  // 6. Question Bank (20+ MCQs across categories)
  const questionSpecs = [
    // Aptitude
    {
      category: catBySlug['aptitude']._id,
      module: createdModules[0]._id,
      topic: 'Percentages & Profit',
      difficulty: 'Easy',
      questionText: 'If the price of a book is increased by 20% and then decreased by 20%, what is the net percentage change?',
      options: ['0% (No change)', '4% decrease', '4% increase', '2% decrease'],
      correctOptionIndex: 1,
      explanation: 'Using successive percentage formula: +20 - 20 + (20 * -20)/100 = -4%, which is a 4% decrease.',
      marks: 1,
    },
    {
      category: catBySlug['aptitude']._id,
      module: createdModules[0]._id,
      topic: 'Percentages & Profit',
      difficulty: 'Medium',
      questionText: 'A shopkeeper marks an article 40% above cost price and allows a 25% discount. What is the profit percentage?',
      options: ['5%', '10%', '15%', '12%'],
      correctOptionIndex: 0,
      explanation: 'Let CP = 100. MP = 140. Discount = 25% of 140 = 35. SP = 105. Profit = 5%.',
      marks: 1,
    },
    {
      category: catBySlug['aptitude']._id,
      topic: 'Time and Work',
      difficulty: 'Medium',
      questionText: 'A can finish a task in 12 days and B can finish it in 24 days. Working together, how many days will they take?',
      options: ['6 days', '8 days', '10 days', '9 days'],
      correctOptionIndex: 1,
      explanation: 'Combined rate = 1/12 + 1/24 = 3/24 = 1/8 per day. Total time = 8 days.',
      marks: 1,
    },
    {
      category: catBySlug['aptitude']._id,
      topic: 'Speed and Distance',
      difficulty: 'Easy',
      questionText: 'A train 150 m long passes a pole in 10 seconds. What is its speed in km/hr?',
      options: ['45 km/hr', '54 km/hr', '60 km/hr', '36 km/hr'],
      correctOptionIndex: 1,
      explanation: 'Speed = 150/10 = 15 m/s. Convert to km/hr: 15 * (18/5) = 54 km/hr.',
      marks: 1,
    },
    // Programming
    {
      category: catBySlug['programming']._id,
      module: createdModules[1]._id,
      topic: 'JavaScript Fundamentals',
      difficulty: 'Easy',
      questionText: 'Which keyword declares a block-scoped variable whose binding cannot be reassigned in JavaScript?',
      options: ['var', 'let', 'const', 'static'],
      correctOptionIndex: 2,
      explanation: 'const creates a block-scoped binding that cannot be reassigned after initialization.',
      marks: 1,
    },
    {
      category: catBySlug['programming']._id,
      module: createdModules[1]._id,
      topic: 'JavaScript Fundamentals',
      difficulty: 'Medium',
      questionText: 'In the JavaScript event loop, which queue has higher priority right after the synchronous call stack empties?',
      options: ['Macrotask queue (setTimeout)', 'Microtask queue (Promise callbacks)', 'I/O polling queue', 'Render queue'],
      correctOptionIndex: 1,
      explanation: 'Microtasks such as Promise .then callbacks execute completely before the next macrotask.',
      marks: 1,
    },
    {
      category: catBySlug['programming']._id,
      topic: 'Object-Oriented Programming',
      difficulty: 'Easy',
      questionText: 'Which OOP principle hides internal implementation details and exposes only essential features?',
      options: ['Polymorphism', 'Abstraction', 'Inheritance', 'Overloading'],
      correctOptionIndex: 1,
      explanation: 'Abstraction hides internal complexity and exposes only what the caller needs.',
      marks: 1,
    },
    {
      category: catBySlug['programming']._id,
      topic: 'JavaScript Fundamentals',
      difficulty: 'Hard',
      questionText: 'What does Promise.allSettled() resolve to when one of three promises rejects?',
      options: [
        'It immediately rejects with that error',
        'It resolves with an array of status objects for all three promises',
        'It returns only the two fulfilled values',
        'It hangs indefinitely',
      ],
      correctOptionIndex: 1,
      explanation: 'Unlike Promise.all, Promise.allSettled waits for every promise to settle and returns { status, value/reason } for each.',
      marks: 2,
    },
    // DSA
    {
      category: catBySlug['dsa']._id,
      module: createdModules[2]._id,
      topic: 'Arrays & Complexity',
      difficulty: 'Easy',
      questionText: 'What is the worst-case time complexity of Binary Search on a sorted array of size n?',
      options: ['O(n)', 'O(log n)', 'O(n log n)', 'O(1)'],
      correctOptionIndex: 1,
      explanation: 'Binary Search halves the search space in each step, resulting in O(log n) time.',
      marks: 1,
    },
    {
      category: catBySlug['dsa']._id,
      module: createdModules[2]._id,
      topic: 'Arrays & Complexity',
      difficulty: 'Medium',
      questionText: 'Which data structure follows LIFO (Last-In, First-Out) order and is ideal for balanced parenthesis checking?',
      options: ['Queue', 'Stack', 'Min-Heap', 'Hash Table'],
      correctOptionIndex: 1,
      explanation: 'A Stack pushes opening brackets and pops when matching closing brackets appear.',
      marks: 1,
    },
    {
      category: catBySlug['dsa']._id,
      topic: 'Trees & Graphs',
      difficulty: 'Medium',
      questionText: 'Which traversal of a Binary Search Tree (BST) produces node values in sorted ascending order?',
      options: ['Preorder', 'Inorder', 'Postorder', 'Level-order'],
      correctOptionIndex: 1,
      explanation: 'Inorder traversal visits Left -> Root -> Right, yielding sorted ascending keys in a BST.',
      marks: 1,
    },
    {
      category: catBySlug['dsa']._id,
      topic: 'Trees & Graphs',
      difficulty: 'Hard',
      questionText: 'Which algorithm finds the shortest path in an unweighted graph?',
      options: ['Depth-First Search (DFS)', 'Breadth-First Search (BFS)', 'Kruskal’s Algorithm', 'Topological Sort'],
      correctOptionIndex: 1,
      explanation: 'BFS explores nodes level by level, guaranteeing the shortest path in unweighted graphs.',
      marks: 2,
    },
    // Logical Reasoning
    {
      category: catBySlug['logical-reasoning']._id,
      module: createdModules[3]._id,
      topic: 'Syllogisms & Logic',
      difficulty: 'Easy',
      questionText: 'Find the next number in the series: 3, 7, 15, 31, 63, ?',
      options: ['95', '127', '125', '119'],
      correctOptionIndex: 1,
      explanation: 'Each term follows (previous * 2) + 1: 63 * 2 + 1 = 127.',
      marks: 1,
    },
    {
      category: catBySlug['logical-reasoning']._id,
      module: createdModules[3]._id,
      topic: 'Syllogisms & Logic',
      difficulty: 'Medium',
      questionText: 'Pointing to a photograph, Ravi said, "He is the only son of my mother’s father." How is the person related to Ravi?',
      options: ['Brother', 'Maternal Uncle', 'Cousin', 'Father'],
      correctOptionIndex: 1,
      explanation: 'Mother’s father is maternal grandfather; his only son is Ravi’s maternal uncle.',
      marks: 1,
    },
    // Technical Interview
    {
      category: catBySlug['technical-interview']._id,
      module: createdModules[4]._id,
      topic: 'DBMS & SQL',
      difficulty: 'Easy',
      questionText: 'Which SQL clause filters groups created by GROUP BY?',
      options: ['WHERE', 'HAVING', 'ORDER BY', 'DISTINCT'],
      correctOptionIndex: 1,
      explanation: 'WHERE filters individual rows before grouping; HAVING filters grouped aggregates.',
      marks: 1,
    },
    {
      category: catBySlug['technical-interview']._id,
      module: createdModules[4]._id,
      topic: 'DBMS & SQL',
      difficulty: 'Medium',
      questionText: 'Which normal form eliminates transitive dependencies of non-key attributes on a candidate key?',
      options: ['1NF', '2NF', '3NF', 'Unnormalized'],
      correctOptionIndex: 2,
      explanation: 'Third Normal Form (3NF) ensures no non-prime attribute depends transitively on a candidate key.',
      marks: 1,
    },
    {
      category: catBySlug['technical-interview']._id,
      topic: 'Operating Systems & Networks',
      difficulty: 'Medium',
      questionText: 'Which HTTP status code indicates that a request succeeded and a new resource was created?',
      options: ['200', '201', '204', '409'],
      correctOptionIndex: 1,
      explanation: 'HTTP 201 Created confirms successful resource creation on the server.',
      marks: 1,
    },
    // HR & Communication
    {
      category: catBySlug['hr-interview']._id,
      module: createdModules[5]._id,
      topic: 'Behavioural & HR',
      difficulty: 'Easy',
      questionText: 'In the STAR interview framework, what does the "R" stand for?',
      options: ['Reason', 'Result', 'Research', 'Responsibility'],
      correctOptionIndex: 1,
      explanation: 'STAR stands for Situation, Task, Action, Result.',
      marks: 1,
    },
  ];

  const createdQuestions = await Question.insertMany(questionSpecs);

  // 7. Quizzes
  await Quiz.create([
    {
      title: 'Placement Aptitude Quick Drill',
      category: catBySlug['aptitude']._id,
      topic: 'Percentages & Profit',
      difficulty: 'Mixed',
      description: 'Test your quantitative speed with aptitude questions.',
      questions: createdQuestions.slice(0, 4).map((q) => q._id),
      timeLimitMinutes: 10,
    },
    {
      title: 'JavaScript & DSA Core Sprint',
      category: catBySlug['dsa']._id,
      topic: 'Arrays & Complexity',
      difficulty: 'Mixed',
      description: 'Essential programming and DSA interview MCQs.',
      questions: createdQuestions.slice(4, 12).map((q) => q._id),
      timeLimitMinutes: 15,
    },
  ]);

  // 8. Mock Tests (2 Free, 1 Premium for Razorpay testing)
  await Test.create([
    {
      title: 'Campus Placement Aptitude & Logic Mock Test',
      type: 'Aptitude Test',
      description: 'Timed screening assessment covering percentages, speed/distance, work, and reasoning.',
      durationMinutes: 20,
      totalMarks: 6,
      questions: [...createdQuestions.slice(0, 4), ...createdQuestions.slice(12, 14)].map((q) => q._id),
      isPremium: false,
      isPublished: true,
    },
    {
      title: 'Full-Stack & DSA Technical Assessment',
      type: 'Technical Test',
      description: 'Evaluates JavaScript, OOP, DSA, DBMS, and HTTP concepts under placement time limits.',
      durationMinutes: 25,
      totalMarks: 12,
      questions: [...createdQuestions.slice(4, 12), ...createdQuestions.slice(14, 17)].map((q) => q._id),
      isPremium: false,
      isPublished: true,
    },
    {
      title: 'All-India Placement Simulation (Premium)',
      type: 'Full-Length Placement Test',
      description: 'Complete multi-section placement test simulating top tech company screening.',
      durationMinutes: 35,
      totalMarks: 20,
      questions: createdQuestions.map((q) => q._id),
      isPremium: true,
      price: 149,
      isPublished: true,
    },
  ]);

  // 9. Interactive Puzzles across 5 categories
  await Puzzle.create([
    {
      title: 'The Missing Prime Leap',
      category: 'Number puzzles',
      difficulty: 'Easy',
      prompt: 'Look closely at the sequence: 2, 6, 12, 20, 30, 42, ?. What number replaces the question mark?',
      hints: ['Find the difference between consecutive numbers.', 'Alternatively, notice 1*2, 2*3, 3*4...'],
      answer: '56',
      acceptedAliases: ['fifty six', '56'],
      explanation: 'The nth term is n*(n+1): 1*2=2, 2*3=6, 3*4=12, 4*5=20, 5*6=30, 6*7=42, and 7*8=56.',
      points: 20,
      isDailyPuzzle: true,
      solveCount: 18,
    },
    {
      title: 'Three Light Switches',
      category: 'Logical reasoning',
      difficulty: 'Medium',
      prompt: 'Outside a closed room are 3 switches; inside is 1 incandescent bulb. You may flip switches as you like, then enter the room ONCE. Which switch number (1, 2, or 3) would you leave ON for 5 minutes and then turn OFF before flipping another switch ON?',
      hints: ['Light bulbs emit heat as well as light.', 'Answer with a short phrase like "warm bulb" or "1".'],
      answer: 'warm bulb',
      acceptedAliases: ['heat', '1', 'switch 1', 'temperature'],
      explanation: 'Turn Switch 1 ON for 5 minutes then OFF, turn Switch 2 ON, and enter. Lit = Switch 2; Off & Warm = Switch 1; Off & Cold = Switch 3.',
      points: 30,
      isDailyPuzzle: false,
      solveCount: 9,
    },
    {
      title: 'Diagonal Grid Pattern',
      category: 'Pattern recognition',
      difficulty: 'Easy',
      prompt: 'If CAT = 24 and DOG = 26 (using A=1, B=2 ... Z=26), what is the value of CODE?',
      hints: ['Sum the alphabetical positions of each letter.'],
      answer: '27',
      acceptedAliases: ['27'],
      explanation: 'C(3) + O(15) + D(4) + E(5) = 27.',
      points: 20,
      isDailyPuzzle: false,
      solveCount: 12,
    },
    {
      title: 'Array XOR Single Element',
      category: 'Coding puzzles',
      difficulty: 'Medium',
      prompt: 'Given the array [4, 1, 2, 1, 2], every number appears twice except one. What is the result of XORing all elements together?',
      hints: ['Remember x ^ x = 0 and x ^ 0 = x.'],
      answer: '4',
      acceptedAliases: ['4'],
      explanation: '1^1 = 0 and 2^2 = 0, leaving 4 ^ 0 = 4 in O(n) time and O(1) space.',
      points: 25,
      isDailyPuzzle: false,
      solveCount: 15,
    },
    {
      title: 'The Honest & Dishonest Twin',
      category: 'Brain teasers',
      difficulty: 'Hard',
      prompt: 'A clock shows 3:15. What is the acute angle (in degrees, e.g. 7.5) between the hour hand and the minute hand?',
      hints: ['The hour hand moves 0.5 degrees every minute past 3 o’clock.'],
      answer: '7.5',
      acceptedAliases: ['7.5 degrees', '7.5°'],
      explanation: 'At 3:15, minute hand is at 90°. Hour hand is at 3*30 + 15*0.5 = 97.5°. Difference = 7.5°.',
      points: 40,
      isDailyPuzzle: false,
      solveCount: 6,
    },
  ]);

  // 10. Sample Learning Progress, Quiz Attempt, Completed Booking & Verified Review for realistic demonstration
  await LearningProgress.create({
    user: student1._id,
    module: createdModules[0]._id,
    progressPercent: 50,
    isCompleted: false,
  });

  await QuizAttempt.create({
    user: student1._id,
    category: catBySlug['aptitude']._id,
    topic: 'Percentages & Profit',
    difficulty: 'Easy',
    totalQuestions: 4,
    correctCount: 3,
    scorePercent: 75,
    timeTakenSeconds: 185,
  });

  const sampleBooking1 = await Booking.create({
    student: student1._id,
    mentor: mentorUser1._id,
    mentorProfile: mentorProfile1._id,
    serviceId: mentorProfile1.services[0]._id,
    serviceTitle: mentorProfile1.services[0].title,
    serviceCategory: 'Mock Interview',
    slotId: mentorProfile1.services[0]._id, // Historical completed slot ref
    date: '2026-11-20',
    startTime: '18:00',
    endTime: '18:45',
    price: 299,
    paymentStatus: 'paid',
    status: 'completed',
    hasReviewed: true,
  });

  await Review.create({
    student: student1._id,
    mentor: mentorUser1._id,
    mentorProfile: mentorProfile1._id,
    booking: sampleBooking1._id,
    serviceTitle: sampleBooking1.serviceTitle,
    rating: 5,
    comment: 'Ananya broke down sliding window and recursion patterns with total clarity. Best mock interview I have taken!',
    moderationStatus: 'approved',
  });

  const sampleBooking2 = await Booking.create({
    student: student2._id,
    mentor: mentorUser2._id,
    mentorProfile: mentorProfile2._id,
    serviceId: mentorProfile2.services[0]._id,
    serviceTitle: mentorProfile2.services[0].title,
    serviceCategory: 'Mock Interview',
    slotId: mentorProfile2.services[0]._id,
    date: '2026-11-25',
    startTime: '17:00',
    endTime: '17:45',
    price: 249,
    paymentStatus: 'paid',
    status: 'completed',
    hasReviewed: true,
  });

  await Review.create({
    student: student2._id,
    mentor: mentorUser2._id,
    mentorProfile: mentorProfile2._id,
    booking: sampleBooking2._id,
    serviceTitle: sampleBooking2.serviceTitle,
    rating: 5,
    comment: 'Vikramaditya helped me structure my STAR stories and boosted my confidence for HR rounds.',
    moderationStatus: 'approved',
  });

  console.log('CareerBridge database seeded successfully!');
}

if (require.main === module) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed error:', err);
      process.exit(1);
    });
}

module.exports = { seedDatabase };
