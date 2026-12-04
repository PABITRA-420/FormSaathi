import {
  Language,
  NormalizedScholarship,
  Opportunity,
  RagCitation,
  Scholarship,
  StudentProfile,
  VoiceMessage,
} from "@/types";

export type KnowledgeCategory =
  | "scholarship"
  | "internship"
  | "job"
  | "hackathon"
  | "competition"
  | "research"
  | "ambassador"
  | "fellowship"
  | "guidance"
  | "platform";

export interface KnowledgeFacts {
  benefit?: string;
  eligibility?: string;
  documents?: string[];
  deadline?: string | null;
  freshVsRenewal?: string;
  verificationNotes?: string;
}

export interface KnowledgeConstraints {
  degrees?: string[];
  branches?: string[];
  academicYears?: string[];
  states?: string[];
  maxIncomeLakh?: number | null;
  institutionTypes?: string[];
}

export interface KnowledgeDocument {
  id: string;
  isDemo: boolean;
  title: string;
  organisation: string;
  category: KnowledgeCategory;
  sourceName: string;
  sourceBadge: string;
  url: string | null;
  description: string;
  keywords: string[];
  facts: KnowledgeFacts;
  constraints?: KnowledgeConstraints;
  rawScholarship?: NormalizedScholarship;
  rawOpportunity?: Opportunity;
  rawDemoScholarship?: Scholarship;
}

export interface RetrievedChunk {
  doc: KnowledgeDocument;
  score: number;
  matchedTerms: string[];
  profileMatchPct?: number;
  profileStatus?: string;
  snippet: string;
}

export interface RagAnswerResult {
  answerText: string;
  citations: RagCitation[];
  matchedScholarships: NonNullable<VoiceMessage["matchedScholarships"]>;
  actions: NonNullable<VoiceMessage["actions"]>;
  retrievalMode: "rag-local" | "rag-llm";
  usedChunks: RetrievedChunk[];
}

export interface RagQueryInput {
  query: string;
  profile: StudentProfile;
  lang: Language;
  isSignedIn: boolean;
  history?: Array<{ role: "user" | "assistant"; text: string }>;
}
