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
