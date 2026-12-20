type TokenStageProps = {
  active: boolean;
  tokens: string[];
};

export function TokenStage({ active, tokens }: TokenStageProps) {
  return (
    <div className={`viz-layer${active ? " is-active" : ""}`}>
      <div className="viz-layer-head">
        <span className="viz-layer-code">01 · PREPROCESSOR</span>
        <span className="viz-layer-meta">{tokens.length} token</span>
      </div>
      <div className="viz-token-cloud">
        {tokens.slice(0, 12).map((tok, idx) => (
          <span
            key={`${tok}-${idx}`}
            className={`viz-token${tok.startsWith("tok_") ? " is-entity" : ""}`}
            style={{ transitionDelay: `${Math.min(idx * 28, 280)}ms` }}
          >
            {tok}
          </span>
        ))}
      </div>
    </div>
  );
}
