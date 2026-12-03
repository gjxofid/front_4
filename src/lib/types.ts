export type Category = "keyboard" | "keycaps" | "deskmat" | "accessory";

export const CATEGORY_LABELS: Record<Category, string> = {
  keyboard: "키보드",
  keycaps: "키캡",
  deskmat: "데스크 매트",
  accessory: "액세서리",
};

/** What the product preview draws. Each kind reads the choices it needs from the selection. */
export type PreviewKind = "keyboard" | "keycaps" | "deskmat" | "wristrest" | "cable";

export type KeyboardLayout = "65" | "75" | "tkl";

/** Colours used by the code-drawn previews (no photos needed). */
export interface Swatch {
  /** main fill (alpha keys, mat surface, housing) */
  base: string;
  /** modifier keys */
  mod?: string;
  /** accent keys (Esc, Enter, arrows) */
  accent?: string;
  /** legend / stitching colour */
  legend?: string;
}

export interface Choice {
  id: string;
  label: string;
  /** one short line shown under the label */
  note?: string;
  /** added to the product's base price, in KRW */
  priceDelta: number;
  /** units in stock for this component; undefined = not tracked */
  stock?: number;
  swatch?: Swatch;
  layout?: KeyboardLayout;
  /** this choice only works with one of these choices in another group */
  requires?: { group: string; anyOf: string[] };
}

export interface OptionGroup {
  id: string;
  label: string;
  choices: Choice[];
}

export interface Product {
  slug: string;
  name: string;
  category: Category;
  tagline: string;
  description: string;
  basePrice: number;
  /** stock for products whose choices don't track stock */
  stock: number;
  preview: PreviewKind;
  optionGroups: OptionGroup[];
  specs: { label: string; value: string }[];
  badges?: string[];
}

/** groupId → choiceId */
export type Selection = Record<string, string>;
