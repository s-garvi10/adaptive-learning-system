// Student profile
export const studentData = {
  name: 'Ananya',
  fullName: 'Ananya Sharma',
  email: 'ananya.sharma@student.edu',
  level: 'Advanced Learner',
  grade: '11th Grade',
  avatar: null,
  streak: 84,
  lessonsCompleted: 12,
  studyTimeToday: '1h 30m',
  studyTarget: '3h',
  successRate: 85,
  overallMastery: 78,
  joinDate: 'January 2024',
  bio: 'Passionate about mathematics and programming. Aiming for engineering entrance exams.',
  goals: ['Score 95%+ in Mathematics', 'Complete Python course', 'Improve Chemistry mastery'],
  preferredSubjects: ['Mathematics', 'Programming'],
  studySchedule: 'Evenings, 6–9 PM',
};

// KPI summary cards
export const kpiData = [
  {
    id: 1,
    label: 'Learning Streak',
    value: '84',
    unit: 'days',
    icon: 'Flame',
    trend: '+3 from last week',
    trendUp: true,
  },
  {
    id: 2,
    label: 'Lessons Done',
    value: '12',
    unit: 'today',
    icon: 'CheckCircle',
    trend: '4 remaining today',
    trendUp: true,
  },
  {
    id: 3,
    label: 'Study Time',
    value: '2h 30m',
    unit: 'today',
    icon: 'Clock',
    trend: '30 min to reach goal',
    trendUp: true,
  },
  {
    id: 4,
    label: 'Success Rate',
    value: '85%',
    unit: 'this week',
    icon: 'Star',
    trend: '+2% from last week',
    trendUp: true,
  },
];

// Performance bars for the chart
export const performanceData = [
  { category: 'Memory', score: 72 },
  { category: 'Progress', score: 85 },
  { category: 'Growth', score: 68 },
  { category: 'Efficiency', score: 91 },
  { category: 'Learning', score: 78 },
  { category: 'Mindset', score: 82 },
];

// Upcoming lessons list
export const upcomingLessons = [
  { id: 1, title: 'Quadratic Equations', duration: '25 min', subject: 'Mathematics', progress: 60 },
  { id: 2, title: "Newton's Laws", duration: '30 min', subject: 'Physics', progress: 30 },
  { id: 3, title: 'Organic Chemistry', duration: '45 min', subject: 'Chemistry', progress: 0 },
];

// Current active course
export const currentCourse = {
  title: 'Quadratic Equations',
  subject: 'Mathematics',
  mastery: 82,
  chapter: 20,
  exercises: 60,
  completedExercises: 42,
  timeLeft: '20 min',
};

// Learning path per subject
export const learningPathData = {
  Mathematics: [
    { id: 1, title: 'Number Systems', status: 'completed', score: 95 },
    { id: 2, title: 'Linear Equations', status: 'completed', score: 88 },
    { id: 3, title: 'Quadratic Equations', status: 'current', score: null },
    { id: 4, title: 'Probability', status: 'locked', score: null },
    { id: 5, title: 'Calculus', status: 'locked', score: null },
  ],
  Physics: [
    { id: 1, title: 'Mechanics', status: 'completed', score: 91 },
    { id: 2, title: "Newton's Laws", status: 'current', score: null },
    { id: 3, title: 'Thermodynamics', status: 'locked', score: null },
    { id: 4, title: 'Electromagnetism', status: 'locked', score: null },
  ],
  Chemistry: [
    { id: 1, title: 'Atomic Structure', status: 'completed', score: 87 },
    { id: 2, title: 'Chemical Bonding', status: 'completed', score: 82 },
    { id: 3, title: 'Organic Chemistry', status: 'current', score: null },
    { id: 4, title: 'Electrochemistry', status: 'locked', score: null },
  ],
  Programming: [
    { id: 1, title: 'Python Basics', status: 'completed', score: 96 },
    { id: 2, title: 'Data Structures', status: 'completed', score: 89 },
    { id: 3, title: 'Algorithms', status: 'current', score: null },
    { id: 4, title: 'System Design', status: 'locked', score: null },
  ],
};

// Resource library
export const resourcesData = [
  { id: 1, title: 'Quadratic Equations Masterclass', subject: 'Mathematics', type: 'Video', duration: '25 min', difficulty: 'Beginner', rating: 4.8, views: 12400 },
  { id: 2, title: "Newton's Laws Deep Dive", subject: 'Physics', type: 'Course', duration: '2h 15m', difficulty: 'Intermediate', rating: 4.6, views: 8900 },
  { id: 3, title: 'Organic Chemistry Complete Guide', subject: 'Chemistry', type: 'Article', duration: '15 min', difficulty: 'Advanced', rating: 4.7, views: 5600 },
  { id: 4, title: 'Probability & Statistics', subject: 'Mathematics', type: 'Course', duration: '3h 40m', difficulty: 'Intermediate', rating: 4.9, views: 15200 },
  { id: 5, title: 'Python for Data Science', subject: 'Programming', type: 'Course', duration: '5h 20m', difficulty: 'Beginner', rating: 4.8, views: 22100 },
  { id: 6, title: 'Algorithm Design Patterns', subject: 'Programming', type: 'Video', duration: '45 min', difficulty: 'Advanced', rating: 4.7, views: 9800 },
  { id: 7, title: 'Quadratic Equations Practice Set', subject: 'Mathematics', type: 'Practice', duration: '30 min', difficulty: 'Intermediate', rating: 4.5, views: 7300 },
  { id: 8, title: 'Thermodynamics Explained', subject: 'Physics', type: 'Video', duration: '35 min', difficulty: 'Intermediate', rating: 4.6, views: 6100 },
];

// Subject progress
export const subjectProgress = [
  { subject: 'Mathematics', mastery: 82, lessons: 24, completed: 18 },
  { subject: 'Physics', mastery: 74, lessons: 20, completed: 14 },
  { subject: 'Chemistry', mastery: 79, lessons: 22, completed: 16 },
  { subject: 'Programming', mastery: 91, lessons: 30, completed: 28 },
];

// Weekly study hours
export const weeklyStudyData = [
  { day: 'Mon', hours: 2.5 },
  { day: 'Tue', hours: 3.0 },
  { day: 'Wed', hours: 1.8 },
  { day: 'Thu', hours: 2.2 },
  { day: 'Fri', hours: 3.5 },
  { day: 'Sat', hours: 4.0 },
  { day: 'Sun', hours: 1.5 },
];

// Quiz performance over weeks
export const quizPerformanceData = [
  { week: 'Wk 1', score: 72 },
  { week: 'Wk 2', score: 78 },
  { week: 'Wk 3', score: 75 },
  { week: 'Wk 4', score: 82 },
  { week: 'Wk 5', score: 85 },
  { week: 'Wk 6', score: 88 },
];

// Assignments
export const assignmentsData = [
  { id: 1, title: 'Quadratic Equations Problem Set', subject: 'Mathematics', dueDate: 'Oct 10, 2026', status: 'pending', score: null, priority: 'high' },
  { id: 2, title: "Newton's Laws Application", subject: 'Physics', dueDate: 'Oct 12, 2026', status: 'submitted', score: null, priority: 'medium' },
  { id: 3, title: 'Organic Molecules Identification', subject: 'Chemistry', dueDate: 'Oct 8, 2026', status: 'overdue', score: null, priority: 'high' },
  { id: 4, title: 'Data Structures Assignment', subject: 'Programming', dueDate: 'Oct 15, 2026', status: 'pending', score: null, priority: 'low' },
  { id: 5, title: 'Linear Algebra Quiz', subject: 'Mathematics', dueDate: 'Sep 28, 2026', status: 'completed', score: 88, priority: 'medium' },
  { id: 6, title: 'Mechanics Problem Set', subject: 'Physics', dueDate: 'Sep 20, 2026', status: 'completed', score: 92, priority: 'low' },
  { id: 7, title: 'Python Functions Exercise', subject: 'Programming', dueDate: 'Sep 15, 2026', status: 'completed', score: 95, priority: 'low' },
];

// Practice quiz questions
export const practiceQuestions = [
  {
    id: 1,
    question: 'Solve the quadratic equation: x² + 5x + 6 = 0',
    options: ['x = −2 and x = −3', 'x = 2 and x = 3', 'x = −2 and x = 3', 'x = 2 and x = −3'],
    correct: 0,
    explanation: 'Factoring: x² + 5x + 6 = (x + 2)(x + 3) = 0, so x = −2 or x = −3.',
    subject: 'Mathematics',
    difficulty: 'Intermediate',
  },
  {
    id: 2,
    question: 'What is the discriminant of 2x² − 4x + 2 = 0?',
    options: ['8', '0', '−8', '16'],
    correct: 1,
    explanation: 'Discriminant = b² − 4ac = (−4)² − 4(2)(2) = 16 − 16 = 0.',
    subject: 'Mathematics',
    difficulty: 'Intermediate',
  },
  {
    id: 3,
    question: 'Which method best solves x² − 9 = 0?',
    options: ['Quadratic formula only', 'Difference of squares: (x−3)(x+3) = 0', 'Completing the square only', 'Graphing only'],
    correct: 1,
    explanation: 'x² − 9 = 0 factors as (x − 3)(x + 3) = 0 using the difference of squares.',
    subject: 'Mathematics',
    difficulty: 'Beginner',
  },
  {
    id: 4,
    question: 'For x² + bx + c = 0, the sum of the roots equals:',
    options: ['c', '−b', 'b', '−c'],
    correct: 1,
    explanation: "By Vieta's formulas, sum of roots = −b/a = −b when a = 1.",
    subject: 'Mathematics',
    difficulty: 'Advanced',
  },
  {
    id: 5,
    question: 'How many real solutions does x² + 4 = 0 have?',
    options: ['Two real solutions', 'One real solution', 'No real solutions', 'Infinitely many'],
    correct: 2,
    explanation: 'Discriminant = 0 − 16 = −16 < 0, so there are no real solutions.',
    subject: 'Mathematics',
    difficulty: 'Intermediate',
  },
  {
    id: 6,
    question: 'What are the roots of x² − 6x + 9 = 0?',
    options: ['x = 3 only (repeated root)', 'x = 3 and x = −3', 'x = −3 only', 'x = 6 and x = −6'],
    correct: 0,
    explanation: 'x² − 6x + 9 = (x − 3)² = 0, so x = 3 is a repeated root.',
    subject: 'Mathematics',
    difficulty: 'Beginner',
  },
  {
    id: 7,
    question: 'Using the quadratic formula, the solutions to ax² + bx + c = 0 are:',
    options: ['x = (−b ± √(b²+4ac)) / 2a', 'x = (b ± √(b²−4ac)) / 2a', 'x = (−b ± √(b²−4ac)) / 2a', 'x = (b ± √(b²+4ac)) / a'],
    correct: 2,
    explanation: 'The quadratic formula is x = (−b ± √(b² − 4ac)) / 2a.',
    subject: 'Mathematics',
    difficulty: 'Intermediate',
  },
  {
    id: 8,
    question: 'If the discriminant b² − 4ac > 0, the equation has:',
    options: ['No real solutions', 'Exactly one real solution', 'Two distinct real solutions', 'Infinitely many solutions'],
    correct: 2,
    explanation: 'A positive discriminant means two distinct real roots.',
    subject: 'Mathematics',
    difficulty: 'Beginner',
  },
  {
    id: 9,
    question: 'What is the vertex form of a quadratic equation?',
    options: ['y = ax² + bx + c', 'y = a(x − h)² + k', 'y = (x + p)(x + q)', 'y = mx + b'],
    correct: 1,
    explanation: 'Vertex form is y = a(x − h)² + k, where (h, k) is the vertex.',
    subject: 'Mathematics',
    difficulty: 'Intermediate',
  },
  {
    id: 10,
    question: 'For the equation x² − 5x + 6 = 0, the product of the roots equals:',
    options: ['5', '−5', '6', '−6'],
    correct: 2,
    explanation: "By Vieta's formulas, the product of roots = c/a = 6/1 = 6.",
    subject: 'Mathematics',
    difficulty: 'Advanced',
  },
];

// Teacher's student list
export const teacherStudents = [
  { id: 1, name: 'Ananya Sharma', progress: 78, mastery: 82, lastActivity: '2 hours ago', status: 'good', streak: 84 },
  { id: 2, name: 'Rohan Mehta', progress: 62, mastery: 65, lastActivity: '1 day ago', status: 'needs-attention', streak: 12 },
  { id: 3, name: 'Priya Patel', progress: 45, mastery: 48, lastActivity: '3 days ago', status: 'at-risk', streak: 2 },
  { id: 4, name: 'Arjun Singh', progress: 88, mastery: 91, lastActivity: '30 min ago', status: 'good', streak: 45 },
  { id: 5, name: 'Kavya Nair', progress: 71, mastery: 74, lastActivity: '5 hours ago', status: 'good', streak: 28 },
  { id: 6, name: 'Dev Kumar', progress: 55, mastery: 58, lastActivity: '2 days ago', status: 'needs-attention', streak: 7 },
  { id: 7, name: 'Shreya Gupta', progress: 93, mastery: 95, lastActivity: '1 hour ago', status: 'good', streak: 92 },
  { id: 8, name: 'Aditya Roy', progress: 38, mastery: 41, lastActivity: '5 days ago', status: 'at-risk', streak: 0 },
];

// Teacher KPIs
export const teacherKpis = [
  { label: 'Total Students', value: '32', icon: 'Users', trend: '+3 this month' },
  { label: 'Average Performance', value: '74%', icon: 'TrendingUp', trend: '+5% vs last month' },
  { label: 'Students At Risk', value: '4', icon: 'AlertTriangle', trend: '2 need immediate help', alert: true },
  { label: 'Active Assignments', value: '7', icon: 'ClipboardList', trend: '3 due this week' },
];

// Admin platform stats
export const adminStats = {
  totalUsers: 2847,
  totalStudents: 2541,
  totalTeachers: 186,
  totalCourses: 120,
  totalResources: 892,
  activeToday: 1243,
  newThisWeek: 87,
};

// Strong and weak topics for analytics
export const strongWeakTopics = {
  strong: [
    { topic: 'Python Programming', score: 96, subject: 'Programming' },
    { topic: 'Data Structures', score: 89, subject: 'Programming' },
    { topic: 'Mechanics', score: 91, subject: 'Physics' },
    { topic: 'Linear Equations', score: 88, subject: 'Mathematics' },
  ],
  weak: [
    { topic: 'Quadratic Equations', score: 58, subject: 'Mathematics' },
    { topic: 'Organic Chemistry', score: 52, subject: 'Chemistry' },
    { topic: 'Thermodynamics', score: 61, subject: 'Physics' },
    { topic: 'Probability', score: 65, subject: 'Mathematics' },
  ],
};

// Monthly learning efficiency
export const efficiencyData = [
  { month: 'Apr', efficiency: 65 },
  { month: 'May', efficiency: 70 },
  { month: 'Jun', efficiency: 68 },
  { month: 'Jul', efficiency: 74 },
  { month: 'Aug', efficiency: 80 },
  { month: 'Sep', efficiency: 78 },
  { month: 'Oct', efficiency: 85 },
];
