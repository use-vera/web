/** Paystack's window says it's finished here, to the Vera page that opened it. */
const CHANNEL = "vera-checkout";

export const announceCheckoutDone = () => {
  const channel = new BroadcastChannel(CHANNEL);
  channel.postMessage("done");
  channel.close();
};

/** Calls back once a checkout window is done. Returns how to stop listening. */
export const onCheckoutDone = (done: () => void) => {
  const channel = new BroadcastChannel(CHANNEL);
  channel.onmessage = done;
  return () => channel.close();
};
