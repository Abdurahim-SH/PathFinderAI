import {
  Competition,
  Fellowship,
  PlannerScholarship,
  Profile,
  Program,
  Scholarship,
} from "@/lib/types";

export const scholarships: Scholarship[] = [
  // Static seed data removed. Populate from backend source.
];

/** Default profile before the user saves anything (no demo data in the live app). */
export const emptyProfile: Profile = {
  fullName: "",
  dateOfBirth: "",
  nationality: "",
  countryOfResidence: "",
  educationLevel: "",
  institution: "",
  gpa: "",
  graduationYear: "",
  fieldOfStudy: "",
  testScores: [],
  intendedDegree: "",
  intendedField: "",
  targetCountries: [],
  startYear: "",
  motivation: "",
  bigGoal: "",
  languages: [],
  experience: "",
  goals: "",
  age: 0,
  country: "",
  degreeLevel: "",
};

export const programs: Program[] = [
  // Static seed data removed. Populate from backend source.
];

export const competitions: Competition[] = [
  // Static seed data removed. Populate from backend source.
];

export const fellowships: Fellowship[] = [
  // Static seed data removed. Populate from backend source.
];

export const starterPlannerItems: PlannerScholarship[] = [
  // Static seed data removed. Populate from backend source.
];
