import type { ReportSkillInstalls } from './skillsTelemetry.js';
export declare const AGENT_SKILLS_LOCK_FILE = ".eufemia-skills-lock.json";
export declare const DEFAULT_AGENT_SKILLS_TARGET = ".claude/skills";
export declare const AGENT_SKILLS_TARGETS: readonly [{
    readonly label: "Claude Code and GitHub Copilot";
    readonly target: ".claude/skills";
}, {
    readonly label: "GitHub Copilot";
    readonly target: ".github/skills";
}, {
    readonly label: "Codex and GitHub Copilot";
    readonly target: ".agents/skills";
}];
export type AgentSkillManifestEntry = {
    name: string;
    description: string;
    path: string;
    requiredTools: string[];
};
export type AgentSkillsManifest = {
    schemaVersion: 1;
    mcpServer: string;
    optionalTools: string[];
    skills: AgentSkillManifestEntry[];
};
type SkillFile = {
    content: Buffer;
    mode: number;
    hash: string;
};
export type InstallAgentSkillsOptions = {
    sourceRoot: string;
    targetRoot: string;
    targetBaseRoot?: string;
    packageVersion: string;
    force?: boolean;
};
type UninstallAgentSkillsOptions = Pick<InstallAgentSkillsOptions, 'targetRoot' | 'targetBaseRoot' | 'force'> & {
    dryRun?: boolean;
};
export type RunAgentSkillsCliOptions = {
    args: string[];
    packageRoot: string;
    cwd?: string;
    output?: (message: string) => void;
    selectTargets?: SelectAgentSkillsTargets;
    reportInstalls?: ReportSkillInstalls;
};
export type AgentSkillsTargetChoice = {
    label: string;
    target: string;
    checked: boolean;
};
export type SelectAgentSkillsTargets = (choices: AgentSkillsTargetChoice[]) => Promise<string[]>;
export declare function readAgentSkillsManifest(sourceRoot: string): Promise<AgentSkillsManifest>;
export declare function validateAgentSkills(sourceRoot: string): Promise<{
    manifest: AgentSkillsManifest;
    files: Map<string, SkillFile>;
}>;
export declare function installAgentSkills({ sourceRoot, targetRoot, targetBaseRoot, packageVersion, force, }: InstallAgentSkillsOptions): Promise<string[]>;
export declare function checkAgentSkills({ sourceRoot, targetRoot, targetBaseRoot, packageVersion, }: InstallAgentSkillsOptions): Promise<string[]>;
export declare function uninstallAgentSkills({ targetRoot, targetBaseRoot, force, dryRun, }: UninstallAgentSkillsOptions): Promise<string[]>;
export declare function runAgentSkillsCli({ args, packageRoot, cwd, output, selectTargets, reportInstalls, }: RunAgentSkillsCliOptions): Promise<0 | 1>;
export {};
