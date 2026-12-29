export type Prompt = {
  task:
    | "welcome"
    | "plan"
    | "navigate"
    | "help"
    | "description"
    | "discover"
    | "coach";
  system: string;
  user: string;
  schema?: object;
  stream?: boolean;
};
export type Speech = { lang: string; text: string; speaker?: string };
export type Transcript = { lang: string; text: string };
export type Decision = {
  choice: "explain" | "act" | "other";
  confidence: number;
};
