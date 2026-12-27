import SlowLoading from './SlowLoading';
import Workspace from './Workspace';

export function LearningLoader() {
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
            <g transform="translate(82 17)">
              <path fill="#225be7" d="M0 10L34 0 13 29 10 16Z" />
              <path fill="#112e74" d="M10 16L34 0 13 29Z" />
              <path fill="#538cff" d="M34 0L13 19 26 26Z" />
            </g>
          </g>
        </svg>
        <span>Opening your workspace</span>
        <div className="flight-track" aria-hidden="true" />
      </div>
      <SlowLoading />
      <div className="wait-grid" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <div key={i}>
            <i />
            <i />
            <i />
          </div>
        ))}
      </div>
      <div className="wait-list" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <div key={i}>
            <i />
            <i />
            <i />
          </div>
        ))}
      </div>
    </div>
  );
}
export default function LoadingWorkspace() {
  return (
    <Workspace>
      <LearningLoader />
    </Workspace>
  );
}
