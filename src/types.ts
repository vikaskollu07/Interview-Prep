import { LucideIcon } from "lucide-react";

export interface Course {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: string;
  level: "Beginner" | "Intermediate" | "Advanced";
  roadmap: Topic[];
}

export interface Topic {
  id: string;
  title: string;
  content: string;
  interviewQuestions: Question[];
  projects: ProjectIdea[];
}

export interface Question {
  id: string;
  question: string;
  answer: string;
}

export interface ProjectIdea {
  id: string;
  title: string;
  description: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  architecture?: string;
}

export interface UserProgress {
  userId: string;
  completedTopics: string[];
  codingStats: {
    solved: number;
    total: number;
  };
  interviewPerformance: {
    score: number;
    feedback: string;
    date: string;
  }[];
}
