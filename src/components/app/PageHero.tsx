import type { ReactNode } from "react";

type PageHeroProps = {
  eyebrow: ReactNode;
  title: ReactNode;
  copy?: ReactNode;
  children?: ReactNode;
};

export function PageHero({ eyebrow, title, copy, children }: PageHeroProps) {
  return (
    <section className="app-page-hero">
      <p className="app-eyebrow">
        <span aria-hidden="true" className="app-eyebrow-dot" />
        {eyebrow}
      </p>
      <h1 className="app-page-title">{title}</h1>
      {copy && <p className="app-lede">{copy}</p>}
      {children && <div className="app-page-actions">{children}</div>}
    </section>
  );
}
