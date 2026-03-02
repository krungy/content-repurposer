export type RepurposeChannel = "x" | "linkedin" | "blog";
export type RepurposeTone = "friendly" | "professional" | "casual";

export interface RepurposeRequest {
  sourceUrl: string;
  channel: RepurposeChannel;
  tone: RepurposeTone;
}

export interface RepurposeHistoryItem extends RepurposeRequest {
  id: string;
  output: string;
  createdAt: string;
}
