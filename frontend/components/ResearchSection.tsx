import type { ReactNode } from "react";
import Image from "next/image";

export function ResearchSection({
  id,
  eyebrow,
  title,
  intro,
  children,
}: {
  id: string;
  eyebrow?: string;
  title: string;
  intro: string;
  children: ReactNode;
}) {
  const heading = id + "-title";
  return <section id={id} className="wrap research" aria-labelledby={heading} tabIndex={-1}>
    <header className="research-header">
      {eyebrow && <span className="eyebrow">{eyebrow}</span>}
      <h2 id={heading}>{title}</h2>
      <p>{intro}</p>
    </header>
    {children}
  </section>;
}

export function ResearchFigure({ name, alt, caption }: { name: string; alt: string; caption: string }) {
  return <figure className="research-figure">
    <div className="figure-image">
      <Image src={"/api/figure/" + name} alt={alt} fill unoptimized sizes="(max-width: 700px) 100vw, 50vw" />
    </div>
    <figcaption>{caption}</figcaption>
  </figure>;
}
