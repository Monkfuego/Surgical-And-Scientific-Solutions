import React from "react";
import { getCategories } from "@/lib/categoryStore";

export function useCategories() {
  const [categories, setCategories] = React.useState(getCategories);

  React.useEffect(() => {
    const refresh = () => setCategories(getCategories());
    window.addEventListener("sss-categories-updated", refresh);
    return () => window.removeEventListener("sss-categories-updated", refresh);
  }, []);

  return categories;
}
