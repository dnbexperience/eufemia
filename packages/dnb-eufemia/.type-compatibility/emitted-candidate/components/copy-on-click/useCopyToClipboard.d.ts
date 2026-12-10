export default function useCopyToClipboard(): {
    active: boolean;
    copyCount: number;
    copy: (str: string) => Promise<void>;
};
