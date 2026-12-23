export interface WrapperTheme {
  id: string;
  label: string;
  tagline: string;
  accent: string;
  surface: string;
  border: string;
  badgeText: string;
  motif: string;
}

export const WRAPPER_THEMES: WrapperTheme[] = [
  {
    id: "velvet-opera",
    label: "Velvet Opera",
    tagline: "Crimson curtain folds, brass opera glasses & candlelit drama",
    accent: "#8B1E3F",
    surface: "#230C16",
    border: "#D4AF37",
    badgeText: "#F8E7B9",
    motif: "opera-curtain",
  },
  {
    id: "porcelain-conservatory",
    label: "Porcelain Conservatory",
    tagline: "Glasshouse arches, pressed botanicals & cobalt china trim",
    accent: "#28558A",
    surface: "#F4F7FB",
    border: "#28558A",
    badgeText: "#FFFFFF",
    motif: "glasshouse-arch",
  },
  {
    id: "gilded-clockwork",
    label: "Gilded Clockwork",
    tagline: "Celestial brass astrolabes, sunburst rays & midnight enamel",
    accent: "#C89B3C",
    surface: "#12172A",
    border: "#E6C675",
    badgeText: "#12172A",
    motif: "astrolabe-star",
  },
  {
    id: "harlequin-salon",
    label: "Harlequin Salon",
    tagline: "Diamond check borders, lacquered ribbon & masquerade charm",
    accent: "#2A6F8E",
    surface: "#FAF4EA",
    border: "#6E1D2A",
    badgeText: "#FFF8EB",
    motif: "diamond-harlequin",
  },
  {
    id: "silk-atelier",
    label: "Silk Atelier",
    tagline: "Tailor chalk marks, pearl pins & scalloped ribbon frames",
    accent: "#B85D79",
    surface: "#FDF6F8",
    border: "#3B2832",
    badgeText: "#FFFFFF",
    motif: "scallop-ribbon",
  },
  {
    id: "riviera-postcard",
    label: "Riviera Postcard",
    tagline: "Awning stripes, postage stamps & sunlit citrus borders",
    accent: "#D96B27",
    surface: "#FFF9F0",
    border: "#2E6F5E",
    badgeText: "#FFFFFF",
    motif: "awning-stripe",
  },
];

export function getWrapperTheme(id?: string): WrapperTheme {
  return WRAPPER_THEMES.find((theme) => theme.id === id) ?? WRAPPER_THEMES[0]!;
}
