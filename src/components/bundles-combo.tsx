"use client";

import { useMemo, useState } from "react";
import type { Product } from "../lib/catalog";

const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "8885851441";
const BUNDLE_DISCOUNT_RATE = 0.1; // 10% off 3-jar combo
const PACK_WEIGHTS = ["250g", "500g", "1kg"] as const;
type PackWeight = (typeof PACK_WEIGHTS)[number];
type FoodFilter = "all" | "veg" | "non_veg";

function normalizeWeight(weight: string): string {
  return weight.toLowerCase().replace(/\s+/g, "");
}

function matchesWeight(variantWeight: string, target: PackWeight): boolean {
  const clean = normalizeWeight(variantWeight);
  if (target === "250g") return clean.includes("250");
  if (target === "500g") return clean.includes("500");
  return clean.includes("1kg") || clean.includes("1000");
}

function getVariantForWeight(product: Product, target: PackWeight) {
  const inStock = product.variants.filter(
    (v) => v.stock_quantity === null || v.stock_quantity > 0,
  );
  const pool = inStock.length > 0 ? inStock : product.variants;

  return pool.find((v) => matchesWeight(v.weight, target)) ?? pool[0];
}

function getJarPrice(product: Product, target: PackWeight): number {
  return Number(getVariantForWeight(product, target)?.price ?? 0);
}

function getJarWeightLabel(product: Product, target: PackWeight): string {
  return getVariantForWeight(product, target)?.weight ?? target;
}

function hasWeightVariant(product: Product, target: PackWeight): boolean {
  return product.variants.some((v) => matchesWeight(v.weight, target));
}

function buildWhatsAppUrl(message: string) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

interface DynamicTrio {
  id: string;
  name: string;
  foodType: "veg" | "non_veg";
  products: Product[];
  mrpTotal: number;
  discountedTotal: number;
  savings: number;
}

function WeightAndDietControls({
  packWeight,
  onWeightChange,
  foodFilter,
  onFoodChange,
  weightGroupLabel,
  dietGroupLabel,
}: {
  packWeight: PackWeight;
  onWeightChange: (w: PackWeight) => void;
  foodFilter: FoodFilter;
  onFoodChange: (f: FoodFilter) => void;
  weightGroupLabel: string;
  dietGroupLabel: string;
}) {
  return (
    <div className="pf-controls-center">
      <div
        className="pf-weight-switch"
        role="group"
        aria-label={weightGroupLabel}
      >
        {PACK_WEIGHTS.map((weight) => (
          <button
            key={weight}
            type="button"
            className={packWeight === weight ? "active" : ""}
            aria-pressed={packWeight === weight}
            onClick={() => onWeightChange(weight)}
          >
            {weight}
          </button>
        ))}
      </div>

      <div
        className="pf-diet-switch"
        role="group"
        aria-label={dietGroupLabel}
      >
        <button
          type="button"
          className={foodFilter === "all" ? "active" : ""}
          aria-pressed={foodFilter === "all"}
          onClick={() => onFoodChange("all")}
        >
          All
        </button>
        <button
          type="button"
          className={foodFilter === "veg" ? "active" : ""}
          aria-pressed={foodFilter === "veg"}
          onClick={() => onFoodChange("veg")}
        >
          <span className="pf-dot-veg" aria-hidden="true">
            ●
          </span>
          Veg
        </button>
        <button
          type="button"
          className={foodFilter === "non_veg" ? "active" : ""}
          aria-pressed={foodFilter === "non_veg"}
          onClick={() => onFoodChange("non_veg")}
        >
          <span className="pf-dot-nonveg" aria-hidden="true">
            ▲
          </span>
          Non-Veg
        </button>
      </div>
    </div>
  );
}

export function BundlesAndCombo({ products }: { products: Product[] }) {
  const [trioWeight, setTrioWeight] = useState<PackWeight>("250g");
  const [builderWeight, setBuilderWeight] = useState<PackWeight>("250g");
  const [trioFilter, setTrioFilter] = useState<FoodFilter>("all");
  const [builderFilter, setBuilderFilter] = useState<FoodFilter>("all");
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([]);
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);

  const builderProducts = useMemo(() => {
    return products.filter(
      (p) => builderFilter === "all" || p.foodType === builderFilter,
    );
  }, [products, builderFilter]);

  const trios = useMemo<DynamicTrio[]>(() => {
    const veg = products.filter((p) => p.foodType === "veg");
    const nonVeg = products.filter((p) => p.foodType === "non_veg");

    const buildTrio = (
      id: string,
      name: string,
      foodType: "veg" | "non_veg",
      items: Product[],
    ): DynamicTrio | null => {
      if (items.length < 3) return null;
      const picked = items.slice(0, 3);
      const mrpTotal = picked.reduce(
        (sum, item) => sum + getJarPrice(item, trioWeight),
        0,
      );
      const discountedTotal = Math.round(
        mrpTotal * (1 - BUNDLE_DISCOUNT_RATE),
      );

      return {
        id,
        name,
        foodType,
        products: picked,
        mrpTotal,
        discountedTotal,
        savings: mrpTotal - discountedTotal,
      };
    };

    const rawTrios = [
      buildTrio("non-veg-1", "Non-Veg Signature Trio", "non_veg", nonVeg),
      buildTrio("veg-1", "Veg Heritage Trio", "veg", veg),
      buildTrio(
        "non-veg-2",
        "Coastal & Spice Trio",
        "non_veg",
        nonVeg.slice(3, 6),
      ),
      buildTrio("veg-2", "Everyday Table Trio", "veg", veg.slice(3, 6)),
    ].filter((t): t is DynamicTrio => Boolean(t));

    return rawTrios.filter(
      (t) => trioFilter === "all" || t.foodType === trioFilter,
    );
  }, [products, trioWeight, trioFilter]);

  const selectedProducts = useMemo(() => {
    return selectedSlugs
      .map((slug) => products.find((p) => p.slug === slug))
      .filter((p): p is Product => Boolean(p));
  }, [selectedSlugs, products]);

  const subtotal = useMemo(
    () =>
      selectedProducts.reduce(
        (sum, p) => sum + getJarPrice(p, builderWeight),
        0,
      ),
    [selectedProducts, builderWeight],
  );
  const isComplete = selectedSlugs.length === 3;
  const discount = isComplete ? Math.round(subtotal * BUNDLE_DISCOUNT_RATE) : 0;
  const total = subtotal - discount;

  const addJar = (slug: string) => {
    setSelectedSlugs((prev) => (prev.length >= 3 ? prev : [...prev, slug]));
  };

  const removeJar = (index: number) => {
    setSelectedSlugs((prev) => prev.filter((_, i) => i !== index));
  };

  const customOrderMessage = isComplete
    ? `Hi Pickle Fusion! I'd like to order a Custom 3-Jar Combo (${builderWeight} each, 10% off):\n${selectedProducts
        .map(
          (p, i) =>
            `${i + 1}. ${p.name} (${getJarWeightLabel(p, builderWeight)}) - ₹${getJarPrice(p, builderWeight)}`,
        )
        .join("\n")}\n\nSubtotal: ₹${subtotal}\nDiscount (10%): -₹${discount}\nTotal: ₹${total}`
    : "";

  if (products.length === 0) return null;

  return (
    <section className="pf-combo-wrap" aria-label="Combo Packs and Builder">
      {/* Top Section Header + Centered Controls */}
      <div className="pf-combo-header">
        <span className="pf-combo-kicker">3-JAR BUNDLES · 10% OFF</span>
        <h2 className="pf-combo-heading">Curated Trios &amp; Custom Box</h2>

        <WeightAndDietControls
          packWeight={trioWeight}
          onWeightChange={setTrioWeight}
          foodFilter={trioFilter}
          onFoodChange={setTrioFilter}
          weightGroupLabel="Select trio jar weight"
          dietGroupLabel="Filter trios by food type"
        />
      </div>

      {/* Curated Trios Grid */}
      {trios.length > 0 && (
        <div className="pf-trio-grid">
          {trios.map((trio) => {
            const waText = `Hi Pickle Fusion! I'd like to order *${trio.name}* (${trioWeight} jars · ₹${trio.discountedTotal}):\n${trio.products
              .map((p) => `• ${p.name} (${getJarWeightLabel(p, trioWeight)})`)
              .join("\n")}`;

            return (
              <article key={trio.id} className="pf-trio-card">
                <div className="pf-trio-meta">
                  <span className={`pf-diet-dot ${trio.foodType}`}>
                    {trio.foodType === "veg" ? "● Veg" : "▲ Non-Veg"}
                  </span>
                  <span className="pf-weight-pill">3 × {trioWeight}</span>
                </div>

                <h3 className="pf-trio-title">{trio.name}</h3>

                <ul className="pf-trio-list">
                  {trio.products.map((item) => (
                    <li key={item.slug}>
                      <span>{item.name}</span>
                      <strong>₹{getJarPrice(item, trioWeight)}</strong>
                    </li>
                  ))}
                </ul>

                <div className="pf-trio-bottom">
                  <div className="pf-trio-price">
                    <strong>₹{trio.discountedTotal}</strong>
                    <del>₹{trio.mrpTotal}</del>
                    <em>Save ₹{trio.savings}</em>
                  </div>

                  <a
                    href={buildWhatsAppUrl(waText)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pf-trio-cta"
                  >
                    Order on WhatsApp
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Expandable Customize Your Box Banner */}
      <div className={`pf-custom-shell ${isBuilderOpen ? "open" : ""}`}>
        <button
          type="button"
          className="pf-custom-banner"
          aria-expanded={isBuilderOpen}
          aria-controls="pf-custom-builder-panel"
          onClick={() => setIsBuilderOpen((prev) => !prev)}
        >
          <div className="pf-banner-copy">
            <span className="pf-banner-kicker">
              ✦ 10% BUNDLE SAVINGS · 3 × {builderWeight}
            </span>
            <h3>Customize Your Box</h3>
            <p>
              {selectedSlugs.length > 0
                ? `${selectedSlugs.length}/3 jars picked · ${
                    isComplete ? `Total ₹${total}` : `Subtotal ₹${subtotal}`
                  }`
                : "Pick any 3 pickles & podis from our live kitchen menu."}
            </p>
          </div>

          <span className="pf-banner-toggle">
            {isBuilderOpen ? "Hide Builder ↑" : "Customize Box ↓"}
          </span>
        </button>

        {isBuilderOpen && (
          <div id="pf-custom-builder-panel" className="pf-custom-box">
            <div className="pf-custom-head">
              <h3>Pick Any 3 Jars ({builderWeight} each)</h3>
              <p>
                Select 3 varieties below to apply your automatic 10% combo
                savings.
              </p>

              <WeightAndDietControls
                packWeight={builderWeight}
                onWeightChange={setBuilderWeight}
                foodFilter={builderFilter}
                onFoodChange={setBuilderFilter}
                weightGroupLabel="Select custom jar weight"
                dietGroupLabel="Filter custom jars by food type"
              />
            </div>

            <div className="pf-custom-checkout-bar">
              <div className="pf-slots-row">
                {[0, 1, 2].map((idx) => {
                  const jar = selectedProducts[idx];
                  return (
                    <div key={idx} className={`pf-slot ${jar ? "active" : ""}`}>
                      {jar ? (
                        <>
                          <span>
                            {jar.name} ·{" "}
                            <strong>₹{getJarPrice(jar, builderWeight)}</strong>
                          </span>
                          <button
                            type="button"
                            aria-label={`Remove ${jar.name}`}
                            onClick={() => removeJar(idx)}
                          >
                            ×
                          </button>
                        </>
                      ) : (
                        <span>
                          Slot {idx + 1} ({builderWeight})
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="pf-custom-checkout">
                <div className="pf-custom-summary">
                  <span>{selectedSlugs.length} of 3 selected</span>
                  {isComplete ? (
                    <strong>
                      ₹{total} <small>(Saved ₹{discount})</small>
                    </strong>
                  ) : (
                    <strong>₹{subtotal}</strong>
                  )}
                </div>

                {isComplete ? (
                  <a
                    href={buildWhatsAppUrl(customOrderMessage)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pf-trio-cta"
                  >
                    Order Box on WhatsApp
                  </a>
                ) : (
                  <button type="button" className="pf-trio-cta" disabled>
                    Select {3 - selectedSlugs.length} more
                  </button>
                )}
              </div>
            </div>

            {/* Live Product Picker */}
            <div className="pf-pick-grid">
              {builderProducts.map((product) => {
                const count = selectedSlugs.filter(
                  (s) => s === product.slug,
                ).length;
                const atLimit = selectedSlugs.length >= 3;
                const price = getJarPrice(product, builderWeight);
                const weightLabel = getJarWeightLabel(product, builderWeight);
                const exactMatch = hasWeightVariant(product, builderWeight);

                return (
                  <div
                    key={product.slug}
                    className={`pf-pick-card ${count > 0 ? "selected" : ""}`}
                  >
                    <div className="pf-pick-info">
                      <span className={`pf-diet-dot ${product.foodType}`}>
                        {product.foodType === "veg" ? "●" : "▲"}
                      </span>
                      <div>
                        <h4>{product.name}</h4>
                        <p>
                          {weightLabel} · ₹{price}
                          {!exactMatch ? " (nearest size)" : ""}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="pf-pick-btn"
                      disabled={atLimit}
                      onClick={() => addJar(product.slug)}
                    >
                      {count > 0 ? `Added (${count})` : "+ Add"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}