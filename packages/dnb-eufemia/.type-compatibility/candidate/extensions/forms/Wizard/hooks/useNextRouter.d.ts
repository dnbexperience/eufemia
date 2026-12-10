export default function useNextRouter(id: string, { useRouter, usePathname, useSearchParams }: {
    usePathname: any;
    useRouter: any;
    useSearchParams: any;
}): {
    getIndex: () => number;
};
