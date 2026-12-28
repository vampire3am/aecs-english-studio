'use client';
import { createContext, useContext, useEffect, useState } from 'react';
export const Entered = createContext(false);
const Ready = createContext<(ready: boolean) => void>(() => {});
export function LearningSession({ children }: { children: React.ReactNode }) {
  const [entered, setEntered] = useState(false);
  return (
    <Ready.Provider value={setEntered}>
      <Entered.Provider value={entered}>{children}</Entered.Provider>
    </Ready.Provider>
  );
}
export function PageReady() {
  const mark = useContext(Ready);
  useEffect(() => {
    mark(true);
  }, [mark]);
  return null;
}
