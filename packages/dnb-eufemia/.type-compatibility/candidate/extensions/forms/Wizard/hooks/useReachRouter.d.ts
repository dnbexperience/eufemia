export default function useReachRouter(id: string, { useLocation, navigate }: {
    navigate: any;
    useLocation: any;
}): {
    getIndex: () => number;
};
