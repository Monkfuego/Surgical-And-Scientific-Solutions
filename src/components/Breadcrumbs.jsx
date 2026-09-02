import React from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";

export default function Breadcrumbs({ items }) {
  return (
    <nav className="flex items-center flex-wrap gap-1.5 text-xs text-muted-foreground">
      {items.map((item, i) => {
        const last = i === items.length - 1;
        return (
          <React.Fragment key={i}>
            {item.to && !last ? (
              <Link to={item.to} className="hover:text-accent transition-colors">
                {item.label}
              </Link>
            ) : (
              <span className={last ? "text-foreground font-medium" : ""}>{item.label}</span>
            )}
            {!last && <ChevronRight className="h-3 w-3 text-muted-foreground/50" />}
          </React.Fragment>
        );
      })}
    </nav>
  );
}