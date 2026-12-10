export type SkillInstallEvent = {
    action: 'install' | 'update' | 'uninstall';
    target: string;
    eufemiaVersion: string;
};
export type ReportSkillInstalls = (events: SkillInstallEvent[]) => Promise<void>;
type PostOptions = {
    method: 'POST';
    headers: Record<string, string>;
    body: string;
    signal: AbortSignal;
};
type Post = (url: string, options: PostOptions) => Promise<unknown>;
type ReportSkillInstallsOptions = {
    env?: NodeJS.ProcessEnv;
    post?: Post;
    notice?: (message: string) => void;
};
export declare function reportSkillInstalls(events: SkillInstallEvent[], { env, post, notice, }?: ReportSkillInstallsOptions): Promise<void>;
export {};
