export interface RedditPost {
  /** Reddit fullname, e.g. "t3_abc123" — what a comment replies to. */
  id: string;
  subreddit: string;
  title: string;
  body: string;
  author: string;
  url: string;
  createdUtc: number;
  /** Short summary of the subreddit's rules on self-promotion, if known. */
  subredditRules?: string;
}

export interface Score {
  score: number; // 0-10
  relevant: boolean;
  reason: string;
  promotionAllowed: boolean;
  ruleNote: string;
}

export interface Draft {
  reply: string;
  selfCheck: {
    passes: boolean;
    issues: string[];
  };
}

export type ItemStatus =
  | "scoring"
  | "filtered"
  | "drafting"
  | "review"
  | "posting"
  | "posted"
  | "rejected"
  | "error";

export interface QueueItem {
  post: RedditPost;
  status: ItemStatus;
  score?: Score;
  draft?: Draft;
  editedReply?: string;
  postedUrl?: string;
  simulated?: boolean;
  error?: string;
  updatedAt: number;
}
