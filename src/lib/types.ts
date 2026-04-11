export type Priority = "High" | "Medium" | "Low";
export type TaskColumn = "todo" | "inProgress" | "done";

export type TestScore = {
  test: string;
  score: string;
};

export type Profile = {
  // Step 1 — Identity
  fullName: string;
  dateOfBirth: string;
  nationality: string;
  countryOfResidence: string;

  // Step 2 — Academics
  educationLevel: string;
  institution: string;
  gpa: string;
  graduationYear: string;
  fieldOfStudy: string;

  // Step 3 — Test scores
  testScores: TestScore[];

  // Step 4 — Goals
  intendedDegree: string;
  intendedField: string;
  targetCountries: string[];
  startYear: string;
  motivation: string;
  bigGoal: string;

  // Derived / legacy — kept for AI matching compatibility
  languages: string[];
  experience: string;
  goals: string;
  age: number;
  country: string;
  degreeLevel: string;
};

export type Scholarship = {
  id: string;
  name: string;
  country: string;
  flag: string;
  funding: string;
  deadline: string;
  degree: string;
  tags: string[];
  fieldHints: string[];
  languageHints: string[];
};

export type PlannerTask = {
  id: string;
  title: string;
  description?: string;
  dueDate?: string;
  priority: Priority;
  column: TaskColumn;
};

export type PlannerScholarship = {
  scholarshipId: string;
  tasks: PlannerTask[];
};

export type Program = {
  id: string;
  name: string;
  country: string;
  flag: string;
  duration: string;
  field: string;
  deadline: string;
  funding: string;
  tags: string[];
};

export type Competition = {
  id: string;
  name: string;
  scope: string;
  flag: string;
  field: string;
  prize: string;
  deadline: string;
  tags: string[];
};

export type Fellowship = {
  id: string;
  name: string;
  country: string;
  flag: string;
  focus: string;
  funding: string;
  deadline: string;
  tags: string[];
};

export type EssayReviewResult = {
  overall: number;
  authenticity: number;
  relevance: number;
  clarity: number;
  motivation: number;
  strengths: string[];
  improvements: string[];
  fixes: string[];
  verdict: string;
};
