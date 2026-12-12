import { useCallback, useMemo, useRef, useState } from 'react';
import { getCities } from '@/api/blueApi';
import { useApp } from '@/context/AppContext';
import { CityOption } from '@/types';
import { DropdownOption } from '@/components/SearchableDropdown';

/**
 * Reusable hook that powers a searchable city dropdown using the
 * Stridenex Blue `get_cities` API with debounced search and stale-request protection.
 */
export function useCitySearch(includeAllLabel?: string) {
  const { cities: defaultCities, citiesLoading: defaultCitiesLoading } =
    useApp();
  const [searchedCities, setSearchedCities] = useState<CityOption[]>([]);
  const [searching, setSearching] = useState(false);
  const [hasQuery, setHasQuery] = useState(false);
  const reqIdRef = useRef(0);

  const onSearchChange = useCallback((query: string) => {
    const clean = query.trim();
    const reqId = ++reqIdRef.current;

    if (!clean) {
      setHasQuery(false);
      setSearching(false);
      setSearchedCities([]);
      return;
    }

    setHasQuery(true);
    setSearching(true);
    getCities(clean, 20)
      .then(list => {
        if (reqIdRef.current === reqId) {
          setSearchedCities(list);
        }
      })
      .catch(() => {
        if (reqIdRef.current === reqId) {
          setSearchedCities([]);
        }
      })
      .finally(() => {
        if (reqIdRef.current === reqId) {
          setSearching(false);
        }
      });
  }, []);

  const options = useMemo<DropdownOption[]>(() => {
    const source = hasQuery ? searchedCities : defaultCities;
    const mapped: DropdownOption[] = source.map(c => ({
      value: c.name,
      label: c.name,
    }));
    if (includeAllLabel) {
      return [{ value: 'All', label: includeAllLabel }, ...mapped];
    }
    return mapped;
  }, [hasQuery, searchedCities, defaultCities, includeAllLabel]);

  const loading =
    searching ||
    (!hasQuery && defaultCitiesLoading && defaultCities.length === 0);

  return { options, loading, onSearchChange };
}
