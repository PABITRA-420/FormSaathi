import { UnifiedOpportunity } from "@/lib/opportunities/unified/types";
import { Language, StudentProfile } from "@/types";
import { buildGroundedRagAnswer } from "./generator";
import { buildKnowledgeBase } from "./knowledgeBase";
import { retrieveRelevantChunks } from "./retriever";
import { RagAnswerResult } from "./types";

export function runRagQuery(params: {
  query: string;
  profile: StudentProfile;
  lang: Language;
  isSignedIn: boolean;
  liveItems?: UnifiedOpportunity[];
  topK?: number;
}): RagAnswerResult {
  const { query, profile, lang, isSignedIn, liveItems, topK = 4 } = params;
  const docs = buildKnowledgeBase({ isSignedIn, lang, liveItems });
  const chunks = retrieveRelevantChunks({
    query,
    docs,
    profile,
    lang,
    topK,
  });

  return buildGroundedRagAnswer({
    query,
    chunks,
    profile,
    lang,
    isSignedIn,
  });
}

export * from "./generator";
export * from "./knowledgeBase";
export * from "./retriever";
export * from "./types";
