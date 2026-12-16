require('dotenv').config();
const connectDB = require('../config/db');
const User = require('../models/User');
const Category = require('../models/Category');
const Module = require('../models/Module');
const Lesson = require('../models/Lesson');
const Question = require('../models/Question');
const Quiz = require('../models/Quiz');
const Test = require('../models/Test');
const Puzzle = require('../models/Puzzle');

async function seedExtra() {
  await connectDB();

  const already = await Question.countDocuments({ topic: 'Ratios, Averages & Interest' });
  if (already > 0) {
    console.log('Extra content already added. Skipping.');
    return;
  }

  const admin = await User.findOne({ role: 'admin' });
  const cats = await Category.find();
  const c = {};
  cats.forEach((x) => (c[x.slug] = x));

  const mcq = (slug, topic, difficulty, questionText, options, correctOptionIndex, explanation) => ({
    category: c[slug]._id,
    topic,
    difficulty,
    questionText,
    options,
    correctOptionIndex,
    explanation,
    marks: 1,
  });

  // ---------- 40 MCQs (5 per category) ----------
  const T = {
    apt: 'Ratios, Averages & Interest',
    prog: 'Python & OOP Basics',
    dsa: 'Sorting, Linked Lists & Recursion',
    lr: 'Series, Coding & Directions',
    tech: 'Operating Systems & Networking',
    hr: 'Common HR Questions',
    comm: 'Group Discussion & Email Etiquette',
    res: 'Resume & LinkedIn Essentials',
  };

  const groups = {
    aptitude: [
      mcq('aptitude', T.apt, 'Easy', 'Two numbers are in the ratio 3:5 and their sum is 160. What is the larger number?', ['60', '80', '100', '120'], 2, 'Total parts = 8, so one part = 20. Larger number = 5 x 20 = 100.'),
      mcq('aptitude', T.apt, 'Medium', 'The average of 5 numbers is 24. If one number, 30, is removed, what is the average of the remaining numbers?', ['22', '22.5', '23', '24'], 1, 'Total = 120. After removing 30, total = 90 over 4 numbers = 22.5.'),
      mcq('aptitude', T.apt, 'Easy', 'What is the simple interest on Rs. 2000 at 5% per annum for 3 years?', ['Rs. 250', 'Rs. 300', 'Rs. 350', 'Rs. 330'], 1, 'SI = (P x R x T)/100 = (2000 x 5 x 3)/100 = 300.'),
      mcq('aptitude', T.apt, 'Easy', 'If 40% of a number is 80, what is 25% of that number?', ['40', '50', '60', '45'], 1, 'The number is 200. 25% of 200 = 50.'),
      mcq('aptitude', T.apt, 'Medium', 'A pipe fills a tank in 10 hours and another pipe empties it in 15 hours. If both are open, how long will the tank take to fill?', ['25 hours', '30 hours', '35 hours', '12 hours'], 1, 'Net rate = 1/10 - 1/15 = 1/30 per hour, so 30 hours.'),
    ],
    programming: [
      mcq('programming', T.prog, 'Easy', 'Which of these data types is mutable in Python?', ['tuple', 'string', 'list', 'int'], 2, 'Lists can be changed in place. Tuples, strings and ints are immutable.'),
      mcq('programming', T.prog, 'Easy', 'What does len({1, 2, 2, 3}) return in Python?', ['4', '3', '2', 'Error'], 1, 'A set removes duplicates, leaving {1, 2, 3}, so the length is 3.'),
      mcq('programming', T.prog, 'Easy', 'Which keyword is used to define a function in Python?', ['func', 'def', 'function', 'define'], 1, 'Python uses the def keyword to define functions.'),
      mcq('programming', T.prog, 'Medium', 'Which OOP concept lets a subclass provide its own version of a method already defined in its parent class?', ['Encapsulation', 'Method overriding', 'Abstraction', 'Data hiding'], 1, 'Method overriding lets a child class replace the parent implementation.'),
      mcq('programming', T.prog, 'Medium', 'In JavaScript, what does typeof null return?', ['"null"', '"undefined"', '"object"', '"number"'], 2, 'This is a long-standing quirk of JavaScript: typeof null is "object".'),
    ],
    dsa: [
      mcq('dsa', T.dsa, 'Easy', 'What is the worst-case time complexity of Bubble Sort?', ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'], 2, 'Bubble Sort compares adjacent pairs in nested loops, giving O(n^2).'),
      mcq('dsa', T.dsa, 'Medium', 'Which sorting algorithm uses divide and conquer with a pivot element?', ['Bubble Sort', 'Insertion Sort', 'Quick Sort', 'Selection Sort'], 2, 'Quick Sort partitions the array around a pivot and sorts the parts recursively.'),
      mcq('dsa', T.dsa, 'Easy', 'What is the time complexity of accessing the k-th element in a singly linked list?', ['O(1)', 'O(n)', 'O(log n)', 'O(n^2)'], 1, 'You must traverse from the head, so access is O(n) in the worst case.'),
      mcq('dsa', T.dsa, 'Hard', 'What is the time complexity of the naive recursive Fibonacci algorithm?', ['O(n)', 'O(n^2)', 'O(2^n)', 'O(log n)'], 2, 'Each call branches into two calls, giving exponential O(2^n) time.'),
      mcq('dsa', T.dsa, 'Easy', 'Which data structure is typically used to implement Breadth-First Search?', ['Stack', 'Queue', 'Heap', 'Trie'], 1, 'BFS visits nodes level by level using a queue.'),
    ],
    'logical-reasoning': [
      mcq('logical-reasoning', T.lr, 'Easy', 'Find the next number: 1, 4, 9, 16, 25, ?', ['30', '36', '49', '35'], 1, 'These are perfect squares. The next is 6^2 = 36.'),
      mcq('logical-reasoning', T.lr, 'Easy', 'If CAT is coded as DBU (each letter moved one step forward), how is DOG coded?', ['EPH', 'EPG', 'DPH', 'FQI'], 0, 'D->E, O->P, G->H gives EPH.'),
      mcq('logical-reasoning', T.lr, 'Medium', 'A man walks 5 km north, turns right and walks 3 km, then turns right again and walks 5 km. How far is he from his starting point?', ['3 km', '5 km', '8 km', '13 km'], 0, 'The north and south legs cancel out, leaving only the 3 km east displacement.'),
      mcq('logical-reasoning', T.lr, 'Easy', 'Rahul is taller than Sam, and Sam is taller than Tina. Who is the shortest?', ['Rahul', 'Sam', 'Tina', 'Cannot be determined'], 2, 'Rahul > Sam > Tina, so Tina is the shortest.'),
      mcq('logical-reasoning', T.lr, 'Easy', 'Find the odd one out: 2, 3, 5, 9, 11', ['2', '5', '9', '11'], 2, 'All others are prime numbers. 9 is not prime.'),
    ],
    'technical-interview': [
      mcq('technical-interview', T.tech, 'Medium', 'Which CPU scheduling algorithm can cause starvation of long processes?', ['Round Robin', 'First Come First Served', 'Shortest Job First', 'None of these'], 2, 'SJF keeps favouring short jobs, so long jobs may wait indefinitely.'),
      mcq('technical-interview', T.tech, 'Medium', 'Which of these is NOT a necessary condition for deadlock?', ['Mutual exclusion', 'Circular wait', 'Preemption', 'Hold and wait'], 2, 'The conditions are mutual exclusion, hold and wait, no preemption, and circular wait. Preemption prevents deadlock.'),
      mcq('technical-interview', T.tech, 'Easy', 'At which layer of the OSI model does the IP protocol operate?', ['Data Link', 'Network', 'Transport', 'Session'], 1, 'IP works at the Network layer (Layer 3).'),
      mcq('technical-interview', T.tech, 'Easy', 'Which protocol is connection-oriented and reliable?', ['UDP', 'TCP', 'IP', 'ICMP'], 1, 'TCP sets up a connection and guarantees ordered, reliable delivery.'),
      mcq('technical-interview', T.tech, 'Easy', 'What does HTTP status code 404 mean?', ['Unauthorized', 'Forbidden', 'Not Found', 'Internal Server Error'], 2, '404 means the requested resource could not be found.'),
    ],
    'hr-interview': [
      mcq('hr-interview', T.hr, 'Easy', 'What is the best way to answer "What is your biggest weakness?"', ['Say you have none', 'Share a real weakness and the steps you are taking to improve it', 'Mention a strength disguised as a weakness', 'Avoid the question'], 1, 'Honesty plus a clear improvement plan shows self-awareness.'),
      mcq('hr-interview', T.hr, 'Medium', 'When asked "Why should we hire you?", the strongest answer is:', ['Because I need a job', 'Because I am a hard worker', 'A match between my skills, a relevant example, and what the role needs', 'Because my friends work here'], 2, 'Link your skills and evidence directly to the role.'),
      mcq('hr-interview', T.hr, 'Easy', 'What is the best approach to "Where do you see yourself in 5 years?"', ['Running the company', 'I have no idea', 'Growing in skills and responsibility in a way that fits this role', 'In a different company'], 2, 'Show ambition that is aligned with the role and company.'),
      mcq('hr-interview', T.hr, 'Medium', 'If you do not know the answer to a technical question in an interview, you should:', ['Guess confidently', 'Stay silent', 'Admit it honestly and explain how you would approach finding the answer', 'Change the topic'], 2, 'Honesty and problem-solving approach are valued over bluffing.'),
      mcq('hr-interview', T.hr, 'Medium', 'For a fresher asked about salary expectations, the best response is:', ['Give a very high number', 'Refuse to answer', 'Say you are flexible and share a researched market range', 'Say any amount is fine'], 2, 'Researched, flexible ranges show preparation and professionalism.'),
    ],
    'communication-skills': [
      mcq('communication-skills', T.comm, 'Easy', 'In a group discussion, the best way to disagree with someone is to:', ['Interrupt and correct them', 'Acknowledge their point, then respectfully present your view', 'Stay silent', 'Raise your voice'], 1, 'Respectful disagreement builds credibility.'),
      mcq('communication-skills', T.comm, 'Easy', 'A good professional email subject line should be:', ['Left blank', 'Clear and specific', 'Written in all capitals', 'Very long'], 1, 'A clear subject helps the reader understand and prioritise the email.'),
      mcq('communication-skills', T.comm, 'Easy', 'What does the PREP speaking framework stand for?', ['Plan, Report, Edit, Present', 'Point, Reason, Example, Point', 'Prepare, Rehearse, Explain, Perform', 'Problem, Result, Effort, Plan'], 1, 'PREP is Point, Reason, Example, Point.'),
      mcq('communication-skills', T.comm, 'Medium', 'Which body language best shows confidence in an interview?', ['Avoiding eye contact', 'Crossed arms', 'Steady eye contact and upright posture', 'Constant fidgeting'], 2, 'Eye contact and posture signal confidence and attention.'),
      mcq('communication-skills', T.comm, 'Medium', 'Active listening means:', ['Waiting for your turn to speak', 'Fully focusing, understanding and responding thoughtfully', 'Nodding without paying attention', 'Taking notes only'], 1, 'Active listening involves attention, understanding and a thoughtful reply.'),
    ],
    'resume-career': [
      mcq('resume-career', T.res, 'Easy', 'What is the ideal resume length for a fresher?', ['1 page', '3 pages', '5 pages', 'No limit'], 0, 'Recruiters scan quickly, so freshers should keep to one page.'),
      mcq('resume-career', T.res, 'Easy', 'What does ATS stand for in recruitment?', ['Applicant Tracking System', 'Automated Talent Search', 'Application Testing Service', 'Annual Training Schedule'], 0, 'ATS software scans and filters resumes before humans see them.'),
      mcq('resume-career', T.res, 'Medium', 'Which resume bullet is strongest?', ['Worked on a website', 'Responsible for backend tasks', 'Reduced API response time by 30% by adding Redis caching', 'Helped the team with coding'], 2, 'Strong bullets pair an action with a technology and a measurable result.'),
      mcq('resume-career', T.res, 'Easy', 'Which of these should generally NOT be on a modern resume?', ['Skills', 'Projects', 'Marital status', 'Education'], 2, 'Personal details like marital status are unnecessary and may introduce bias.'),
      mcq('resume-career', T.res, 'Medium', 'What makes the best LinkedIn headline for a student?', ['Just "Student"', 'Target role plus key skills, such as "Aspiring Full-Stack Developer | React, Node.js"', 'A quote', 'Leave it empty'], 1, 'A keyword-rich headline helps recruiters find you.'),
    ],
  };

  const allNew = [];
  const bySlug = {};
  for (const slug of Object.keys(groups)) {
    const created = await Question.insertMany(groups[slug]);
    bySlug[slug] = created;
    allNew.push(...created);
  }

  // ---------- Quizzes: one per category ----------
  const quizSpecs = Object.keys(bySlug).map((slug) => ({
    title: `${c[slug].name} Practice Set`,
    category: c[slug]._id,
    topic: bySlug[slug][0].topic,
    difficulty: 'Mixed',
    description: `Five focused MCQs on ${bySlug[slug][0].topic}.`,
    questions: bySlug[slug].map((q) => q._id),
    timeLimitMinutes: 8,
  }));
  await Quiz.create(quizSpecs);

  // ---------- Extra free mock test ----------
  await Test.create({
    title: 'Core CS & Programming Practice Test',
    type: 'Technical Test',
    description: 'Python, DSA, Operating Systems and Networking questions in one timed test.',
    durationMinutes: 15,
    totalMarks: 15,
    questions: [...bySlug.programming, ...bySlug.dsa, ...bySlug['technical-interview']].map((q) => q._id),
    isPremium: false,
    isPublished: true,
  });

  // ---------- Puzzles ----------
  await Puzzle.create([
    { title: 'Sum of the First 50', category: 'Number puzzles', difficulty: 'Easy', prompt: 'What is the sum of all whole numbers from 1 to 50?', hints: ['Pair the first and last numbers.'], answer: '1275', acceptedAliases: ['1275'], explanation: 'Sum = n(n+1)/2 = 50 x 51 / 2 = 1275.', points: 20, isDailyPuzzle: false, solveCount: 0 },
    { title: 'Fibonacci Next', category: 'Number puzzles', difficulty: 'Easy', prompt: 'Find the next number: 1, 1, 2, 3, 5, 8, ?', hints: ['Add the previous two numbers.'], answer: '13', acceptedAliases: ['13', 'thirteen'], explanation: '5 + 8 = 13.', points: 20, isDailyPuzzle: false, solveCount: 0 },
    { title: 'The Echo Riddle', category: 'Logical reasoning', difficulty: 'Medium', prompt: 'I speak without a mouth and hear without ears. I have no body, but I come alive with wind. What am I?', hints: ['You hear it in mountains and canyons.'], answer: 'echo', acceptedAliases: ['an echo', 'echo'], explanation: 'An echo repeats sound without a body.', points: 30, isDailyPuzzle: false, solveCount: 0 },
    { title: 'Feathers vs Iron', category: 'Logical reasoning', difficulty: 'Easy', prompt: 'Which weighs more: 1 kg of feathers or 1 kg of iron? (Answer: feathers, iron, or same)', hints: ['Read the weights carefully.'], answer: 'same', acceptedAliases: ['equal', 'same weight', 'both'], explanation: 'Both weigh exactly 1 kg.', points: 15, isDailyPuzzle: false, solveCount: 0 },
    { title: 'Months of the Year', category: 'Pattern recognition', difficulty: 'Medium', prompt: 'What letter comes next? J, F, M, A, M, J, ?', hints: ['Think of the months.'], answer: 'j', acceptedAliases: ['j', 'july'], explanation: 'The letters are the first letters of January to June, so July gives J.', points: 25, isDailyPuzzle: false, solveCount: 0 },
    { title: 'Cube Sequence', category: 'Pattern recognition', difficulty: 'Medium', prompt: 'Find the next number: 1, 8, 27, 64, ?', hints: ['Look at 1^3, 2^3, 3^3...'], answer: '125', acceptedAliases: ['125'], explanation: 'These are cubes, and 5^3 = 125.', points: 25, isDailyPuzzle: false, solveCount: 0 },
    { title: 'Floating Point Surprise', category: 'Coding puzzles', difficulty: 'Medium', prompt: 'In JavaScript, does 0.1 + 0.2 === 0.3 evaluate to true or false?', hints: ['Think about how computers store decimals.'], answer: 'false', acceptedAliases: ['false'], explanation: '0.1 + 0.2 equals 0.30000000000000004 because of floating point precision.', points: 25, isDailyPuzzle: false, solveCount: 0 },
    { title: 'Decimal to Binary', category: 'Coding puzzles', difficulty: 'Easy', prompt: 'What is the binary representation of the decimal number 10?', hints: ['10 = 8 + 2.'], answer: '1010', acceptedAliases: ['1010'], explanation: '10 = 8 + 2, which is 1010 in binary.', points: 20, isDailyPuzzle: false, solveCount: 0 },
    { title: 'The Sheep Riddle', category: 'Brain teasers', difficulty: 'Easy', prompt: 'A farmer has 17 sheep. All but 9 run away. How many are left?', hints: ['Read "all but 9" slowly.'], answer: '9', acceptedAliases: ['9', 'nine'], explanation: '"All but 9" means 9 remain.', points: 15, isDailyPuzzle: false, solveCount: 0 },
    { title: 'Short Months', category: 'Brain teasers', difficulty: 'Easy', prompt: 'How many months of the year have at least 28 days?', hints: ['Not just February.'], answer: '12', acceptedAliases: ['12', 'twelve', 'all'], explanation: 'Every month has at least 28 days.', points: 15, isDailyPuzzle: false, solveCount: 0 },
  ]);

  // ---------- Extra modules ----------
  const moduleSpecs = [
    {
      slug: 'programming', title: 'Python Basics for Placements', mslug: 'python-basics-for-placements',
      shortDescription: 'Core Python syntax, data types and OOP ideas asked in campus interviews.',
      learningObjectives: ['Use lists, tuples, sets and dictionaries confidently', 'Explain classes, inheritance and overriding'],
      difficulty: 'Beginner', estimatedDurationMinutes: 45,
      summary: 'Python is the most common language in aptitude-plus-coding rounds.',
      importantPoints: ['Lists are mutable; tuples and strings are not.', 'Sets store unique values only.'],
      formulas: [{ label: 'List comprehension', expression: '[x*x for x in range(5)]' }],
      lessons: [
        { title: 'Data Types & Collections', order: 1, explanation: 'Python has lists, tuples, sets and dictionaries. Choose lists for ordered changeable data, tuples for fixed data, sets for unique items, and dictionaries for key-value lookups.', examples: [{ title: 'Remove duplicates', problem: 'Remove duplicates from [1, 2, 2, 3].', solution: 'Convert to a set: list(set([1, 2, 2, 3])) gives [1, 2, 3].' }], importantPoints: ['Dictionary lookups are O(1) on average.'], summary: 'Pick the right collection for the job.', estimatedMinutes: 20 },
        { title: 'Classes & Inheritance', order: 2, explanation: 'A class bundles data and methods. A subclass inherits from a parent class and can override its methods to change behaviour.', examples: [{ title: 'Overriding', problem: 'How does a child class change a parent method?', solution: 'Define a method with the same name in the child class.' }], importantPoints: ['Use super() to call the parent method.'], summary: 'Inheritance promotes reuse; overriding allows customisation.', estimatedMinutes: 25 },
      ],
    },
    {
      slug: 'technical-interview', title: 'Operating Systems Essentials', mslug: 'operating-systems-essentials',
      shortDescription: 'Processes, scheduling, deadlocks and memory basics for technical interviews.',
      learningObjectives: ['Compare processes and threads', 'Explain the four deadlock conditions'],
      difficulty: 'Intermediate', estimatedDurationMinutes: 50,
      summary: 'OS fundamentals appear in nearly every service and product company interview.',
      importantPoints: ['A process has its own memory; threads share memory within a process.', 'Deadlock needs mutual exclusion, hold and wait, no preemption and circular wait.'],
      formulas: [{ label: 'Turnaround time', expression: 'Completion time - Arrival time' }],
      lessons: [
        { title: 'Processes, Threads & Scheduling', order: 1, explanation: 'A process is a running program; a thread is a unit of execution inside a process. Schedulers such as FCFS, SJF and Round Robin decide which process runs next.', examples: [{ title: 'Starvation', problem: 'Which scheduler can starve long jobs?', solution: 'Shortest Job First, because short jobs keep arriving first.' }], importantPoints: ['Round Robin uses a fixed time quantum.'], summary: 'Know the trade-offs between scheduling algorithms.', estimatedMinutes: 25 },
        { title: 'Deadlocks', order: 2, explanation: 'A deadlock happens when processes wait on each other forever. All four conditions must hold together, so breaking any one prevents deadlock.', examples: [{ title: 'Circular wait', problem: 'P1 holds R1 and wants R2; P2 holds R2 and wants R1.', solution: 'Circular wait leads to deadlock.' }], importantPoints: ['Prevention, avoidance, detection and recovery are the main strategies.'], summary: 'Break one condition to prevent deadlock.', estimatedMinutes: 25 },
      ],
    },
    {
      slug: 'aptitude', title: 'Ratios, Averages & Simple Interest', mslug: 'ratios-averages-simple-interest',
      shortDescription: 'Fast methods for ratio, average and interest questions.',
      learningObjectives: ['Split quantities in a given ratio', 'Find averages after adding or removing values'],
      difficulty: 'Beginner', estimatedDurationMinutes: 40,
      summary: 'These three topics make up a large share of aptitude screening tests.',
      importantPoints: ['Average = Total / Count.', 'SI = (P x R x T) / 100.'],
      formulas: [{ label: 'Simple Interest', expression: '(P * R * T) / 100' }, { label: 'Average', expression: 'Sum / Count' }],
      lessons: [
        { title: 'Ratios & Averages', order: 1, explanation: 'To split a total in a ratio a:b, divide the total by (a + b) to get one part. For averages, always work with totals.', examples: [{ title: 'Ratio split', problem: 'Split 160 in the ratio 3:5.', solution: 'One part = 160 / 8 = 20, so the shares are 60 and 100.' }], importantPoints: ['Convert averages into totals first.'], summary: 'Work with parts and totals.', estimatedMinutes: 20 },
        { title: 'Simple Interest', order: 2, explanation: 'Simple interest grows linearly: the same amount is added every year, calculated on the original principal.', examples: [{ title: 'SI calculation', problem: 'SI on Rs. 2000 at 5% for 3 years?', solution: '(2000 x 5 x 3) / 100 = Rs. 300.' }], importantPoints: ['Total amount = Principal + Interest.'], summary: 'SI is linear; compound interest is not.', estimatedMinutes: 20 },
      ],
    },
  ];

  for (const spec of moduleSpecs) {
    const mod = await Module.create({
      category: c[spec.slug]._id,
      title: spec.title,
      slug: spec.mslug,
      shortDescription: spec.shortDescription,
      learningObjectives: spec.learningObjectives,
      difficulty: spec.difficulty,
      estimatedDurationMinutes: spec.estimatedDurationMinutes,
      summary: spec.summary,
      importantPoints: spec.importantPoints,
      formulas: spec.formulas,
      isPublished: true,
      createdBy: admin._id,
    });
    for (const l of spec.lessons) {
      await Lesson.create({ module: mod._id, ...l });
    }
  }

  console.log('Extra content added: 40 questions, 8 quizzes, 1 mock test, 10 puzzles, 3 modules.');
}

seedExtra()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Extra seed error:', err);
    process.exit(1);
  });