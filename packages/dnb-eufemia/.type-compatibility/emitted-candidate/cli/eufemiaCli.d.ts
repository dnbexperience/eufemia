import { type SelectAgentSkillsTargets } from './agentSkills.js';
import { type ReportSkillInstalls } from './skillsTelemetry.js';
export type RunEufemiaCliOptions = {
    args: string[];
    packageRoot: string;
    cwd?: string;
    output?: (message: string) => void;
    selectTargets?: SelectAgentSkillsTargets;
    reportInstalls?: ReportSkillInstalls;
};
export declare function runEufemiaCli({ args, packageRoot, cwd, output, selectTargets, reportInstalls, }: RunEufemiaCliOptions): Promise<0 | 1>;
