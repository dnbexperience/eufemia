export default function useNavigationTarget(enabled: boolean, sectionIds?: string[]): {
    targetId: string;
    navigate: (id: string) => void;
};
