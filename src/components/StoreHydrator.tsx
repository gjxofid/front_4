"use client";

import { useEffect } from "react";
import { useCart } from "@/store/cart";
import { useOrders } from "@/store/orders";
import { useAccount } from "@/store/account";

/** Reads the saved cart after the first render so the server HTML and the first client render match. */
export function StoreHydrator() {
  useEffect(() => {
    void useCart.persist.rehydrate();
    void useOrders.persist.rehydrate();
    void useAccount.persist.rehydrate();
  }, []);
  return null;
}
