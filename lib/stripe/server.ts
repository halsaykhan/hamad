import Stripe from "stripe";

let client: Stripe | undefined;

function getClient() {
  if (!client) {
    client = new Stripe(process.env.STRIPE_SECRET_KEY!, {
      apiVersion: "2026-06-24.dahlia",
    });
  }
  return client;
}

// Lazily constructed so simply importing this module (e.g. during a build's
// route page-data collection) doesn't require STRIPE_SECRET_KEY to be set —
// only actually calling a Stripe method does.
export const stripe: Stripe = new Proxy({} as Stripe, {
  get(_target, prop, receiver) {
    return Reflect.get(getClient(), prop, receiver);
  },
});
