import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

const HotelOperationsNavContext = createContext(null);

/**
 * Optional navigation guard for new booking (unsaved changes).
 * Only the booking create page should register a guard.
 */
export function HotelOperationsNavProvider({ children }) {
  const [guard, setGuard] = useState(null);

  const registerNavGuard = useCallback((nextGuard) => {
    setGuard(nextGuard);
  }, []);

  const unregisterNavGuard = useCallback(() => {
    setGuard(null);
  }, []);

  const value = useMemo(
    () => ({ guard, registerNavGuard, unregisterNavGuard }),
    [guard, registerNavGuard, unregisterNavGuard],
  );

  return (
    <HotelOperationsNavContext.Provider value={value}>
      {children}
    </HotelOperationsNavContext.Provider>
  );
}

export function useHotelOperationsNav() {
  const ctx = useContext(HotelOperationsNavContext);
  if (!ctx) {
    return {
      guard: null,
      registerNavGuard: () => {},
      unregisterNavGuard: () => {},
    };
  }
  return ctx;
}