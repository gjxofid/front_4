"use client";

import { useEffect } from "react";
import { useCart } from "@/store/cart";

/** Reads the saved cart after the first render so the server HTML and the first client render match. */
export function StoreHydrator() {
  useEffect(() => {
    void useCart.persist.rehydrate();
  }, []);
  return null;
}
