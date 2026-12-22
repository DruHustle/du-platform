import React from "react";
import { act, create } from "react-test-renderer";
import { expect, it, vi } from "vitest";
import { CartProvider, useCart } from "../src/cart";

const session = vi.hoisted(() => ({ user: null }));
vi.mock("../src/session", () => ({ useSession: () => session }));

it("keeps a guest basket through sign-in and clears it on leaving the account", async () => {
  const before = globalThis.IS_REACT_ACT_ENVIRONMENT;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  let cart, view;
  const Probe = () => { cart = useCart(); return null; };
  const render = () => <CartProvider><Probe /></CartProvider>;
  try {
    await act(async () => { view = create(render()); });
    await act(async () => cart.add({ id: 1, stock_qty: 3 }));
    session.user = { id: 7 };
    await act(async () => view.update(render()));
    expect(cart.items).toHaveLength(1);
    session.user = null;
    await act(async () => view.update(render()));
    expect(cart.items).toHaveLength(0);
  } finally {
    session.user = null;
    if (view) await act(async () => view.unmount());
    globalThis.IS_REACT_ACT_ENVIRONMENT = before;
  }
});
