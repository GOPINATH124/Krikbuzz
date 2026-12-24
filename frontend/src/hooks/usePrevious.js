import { useEffect, useRef } from 'react';

// Remembers the value from the previous render so UI can flash on score updates.
export function usePrevious(value) {
  const ref = useRef(value);
  useEffect(() => {
    ref.current = value;
  }, [value]);
  return ref.current;
}
