export type PkgInfo = {
  version: string;
  mainUse: string;
  docs: string;
};

export type Category = {
  key: string;
  description: string;
  dependencies?: Record<string, PkgInfo>;
  devDependencies?: Record<string, PkgInfo>;
};

export type ConventionLevel = "must" | "should" | "consider";

export type ConventionGuideline = {
  id: string;
  level: ConventionLevel;
  statement: string;
  details?: string;
  references?: string[];
  notes?: string[];
};

export type ConventionSet = {
  key: string;
  title: string;
  description: string;
  scope: string[];
  tags?: string[];
  guidelines: ConventionGuideline[];
};
