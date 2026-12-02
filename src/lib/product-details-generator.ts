export type GeneratedProductDetails = {
  short_description: string;
  description: string;
  ingredients: string;
  storage_instructions: string;
  shelf_life: string | null;
};

type ProductKind =
  | "veg_pickle"
  | "nonveg_pickle"
  | "spice_powder";

export function generateProductDetails(
  name: string,
  category: string,
  foodType: "veg" | "non_veg",
): GeneratedProductDetails {
  const productName = name.trim();
  const normalized = `${productName} ${category}`.toLowerCase();

  const isPodi =
    normalized.includes("podi") ||
    normalized.includes("powder") ||
    normalized.includes("spice powder");

  const isGongura = normalized.includes("gongura");
  const isMango = normalized.includes("mango");
  const isAmla = normalized.includes("amla");
  const isChicken = normalized.includes("chicken");
  const isMutton = normalized.includes("mutton") ||
    normalized.includes("goat");
  const isPrawns = normalized.includes("prawn") ||
    normalized.includes("shrimp");
  const isCrab = normalized.includes("crab");
  const isFlaxseed = normalized.includes("flaxseed");

  let kind: ProductKind;

  if (isPodi) {
    kind = "spice_powder";
  } else if (foodType === "non_veg") {
    kind = "nonveg_pickle";
  } else {
    kind = "veg_pickle";
  }

  let baseIngredient = "vegetable ingredients";
  if (isMango) baseIngredient = "fresh raw mangoes";
  else if (isAmla) baseIngredient = "amla (Indian gooseberries)";
  else if (isGongura) baseIngredient = "gongura (sorrel leaves)";
  else if (isChicken) baseIngredient = "farm-fresh chicken";
  else if (isMutton) baseIngredient = "tender goat or mutton";
  else if (isPrawns) baseIngredient = "cleaned prawns or shrimp";
  else if (isCrab) baseIngredient = "crab";

  let shortDescription = "";
  let description = "";
  let ingredients = "";
  let storageInstructions = "";
  let shelfLife: string | null = null;

  if (kind === "spice_powder") {
    shortDescription = `${productName} – a traditional Andhra-style spice powder from Pickle Fusion.`;

    description =
      `${productName} is part of Pickle Fusion's range of traditional Andhra-style podis and spice powders. ` +
      `Prepared using the product's selected ingredients and spice blend.`;

    if (isFlaxseed) {
      ingredients =
        "Flaxseeds and the verified spices and seasonings used in the product recipe.";
    } else {
      ingredients =
        "The ingredients and spices used in this product's verified recipe.";
    }

    storageInstructions =
      "Store in a cool, dry place away from direct sunlight and heat. " +
      "Keep in an airtight container and always use a clean, completely dry spoon.";

    shelfLife =
      "4 to 6 months in an airtight container, subject to confirmation against the product label.";
  } else if (kind === "nonveg_pickle") {
    shortDescription =
      `Traditional Andhra-style ${productName}, made with ${baseIngredient}.`;

    description =
      `${productName} is a traditional Andhra-style pickle from Pickle Fusion, ` +
      `made in small batches using ${baseIngredient} and a blend of Andhra spices.`;

    ingredients =
      `May include ${baseIngredient}, Andhra red chilli powder, turmeric powder, ` +
      "roasted fenugreek powder, mustard seed powder, garlic, ginger-garlic paste, " +
      "groundnut or sesame oil, crystal salt and lemon juice. " +
      "The exact ingredients depend on the product recipe.";

    storageInstructions =
      "Store in a cool, dry place away from direct sunlight and heat. " +
      "Always use a clean, completely dry spoon and close the lid tightly after use. " +
      "Follow the storage directions on the product label. Refrigeration is recommended " +
      "for non-vegetarian pickles where specified on the label.";

    shelfLife =
      "Typically 3 to 4 months at room temperature or up to 6 months refrigerated, " +
      "only where validated and confirmed on the product label.";
  } else {
    shortDescription =
      `Traditional Andhra-style ${productName}, made with ${baseIngredient}.`;

    description =
      `${productName} is a traditional Andhra-style vegetarian pickle from Pickle Fusion, ` +
      `made in small batches using ${baseIngredient} and a blend of Andhra spices.`;

    ingredients =
      `May include ${baseIngredient}, Andhra red chilli powder, turmeric powder, ` +
      "roasted fenugreek powder, mustard seed powder, garlic, groundnut or sesame oil, " +
      "crystal salt and lemon juice. The exact ingredients depend on the product recipe.";

    storageInstructions =
      "Store in a cool, dry place away from direct sunlight and heat. " +
      "Always use a clean, completely dry spoon, close the lid tightly after use, " +
      "and follow the storage directions on the product label.";

    shelfLife =
      "Up to 6 to 12 months when stored properly, subject to confirmation against the product label.";
  }

  return {
    short_description: shortDescription,
    description,
    ingredients,
    storage_instructions: storageInstructions,
    shelf_life: shelfLife,
  };
}