export function StageOneToTwoConnector({ flowing }: { flowing: boolean }) {
  return (
    <svg
      className={`viz-connector${flowing ? " is-flowing" : ""}`}
      viewBox="0 0 48 150"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path className="viz-wire" d="M 0 75 C 22 75, 22 28, 48 28" />
      <path className="viz-wire" d="M 0 75 L 48 75" />
      <path className="viz-wire" d="M 0 75 C 22 75, 22 122, 48 122" />
      <path className="viz-pulse" d="M 0 75 C 22 75, 22 28, 48 28" />
      <path className="viz-pulse viz-pulse-d1" d="M 0 75 L 48 75" />
      <path className="viz-pulse viz-pulse-d2" d="M 0 75 C 22 75, 22 122, 48 122" />
    </svg>
  );
}

export function StageTwoToThreeConnector({ flowing }: { flowing: boolean }) {
  return (
    <svg
      className={`viz-connector${flowing ? " is-flowing" : ""}`}
      viewBox="0 0 48 150"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path className="viz-wire" d="M 0 28 C 24 28, 24 34, 48 34" />
      <path className="viz-wire" d="M 0 28 C 24 28, 24 75, 48 75" />
      <path className="viz-wire" d="M 0 75 C 24 75, 24 34, 48 34" />
      <path className="viz-wire" d="M 0 75 L 48 75" />
      <path className="viz-wire" d="M 0 75 C 24 75, 24 116, 48 116" />
      <path className="viz-wire" d="M 0 122 C 24 122, 24 75, 48 75" />
      <path className="viz-wire" d="M 0 122 C 24 122, 24 116, 48 116" />
      <path className="viz-pulse" d="M 0 28 C 24 28, 24 75, 48 75" />
      <path className="viz-pulse viz-pulse-d1" d="M 0 75 L 48 75" />
      <path className="viz-pulse viz-pulse-d2" d="M 0 122 C 24 122, 24 116, 48 116" />
    </svg>
  );
}
