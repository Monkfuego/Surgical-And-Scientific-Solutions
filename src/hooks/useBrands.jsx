import { useQuery } from "@tanstack/react-query";

const BRANDS = [
  { id: "sss", name: "Surgical & Scientific Solution" },
  { id: "medline", name: "Medline" },
  { id: "surgi", name: "SurgiCare" },
  { id: "careplus", name: "CarePlus" },
];

export function useBrands() {
  return useQuery({
    queryKey: ["brands"],
    queryFn: async () => BRANDS,
    staleTime: 5 * 60 * 1000,
  });
}