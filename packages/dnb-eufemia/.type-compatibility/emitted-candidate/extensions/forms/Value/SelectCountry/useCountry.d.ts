import type { CountryType } from '../../../../shared/constants/countries';
export default function useCountry(): {
    getCountryNameByIso: (iso: CountryType['iso']) => string | string[];
};
