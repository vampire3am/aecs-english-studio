'use client';
import { useContext } from 'react';
import { Entered } from './LearningSession';
import SlowLoading from './SlowLoading';

export function LearningLoader() {
  if (useContext(Entered))
    return (
      <div role="status" className="pageWait">
        <div className="flight-track" aria-hidden="true" />
        <span className="sr-only">Loading page</span>
        <SlowLoading />
      </div>
    );
  return (
    <div className="learning-wait" role="status" aria-live="polite">
      <div className="learning-flight">
        <svg viewBox="0 0 198 64" width="198" height="64" aria-hidden="true">
          <path
            d="M4 45 Q42 18 69 42 T142 32 T194 16"
            fill="none"
            stroke="#99b6f3"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="2 7"
          />
          <g className="paper-wing">
            <circle cx="99" cy="32" r="31" fill="white" />
            <image href="/aecs-studio.png" x="71" y="4" width="56" height="56" clipPath="circle(28px at 99px 32px)" />
          </g>
        </svg>
        <span>Opening your workspace</span>
        <div className="flight-track" aria-hidden="true" />
      </div>
      <SlowLoading />
    </div>
  );
}
export default LearningLoader;
