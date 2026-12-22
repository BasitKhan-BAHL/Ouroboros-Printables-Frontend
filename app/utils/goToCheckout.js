/**
 * Sends the browser to Stripe's payment page. The promise settles only if the
 * visitor comes back with the Back button and the browser restores this page as
 * it was, so a button stays disabled while leaving but works again on return.
 */
export function goToCheckout(url) {
  return new Promise((resolve) => {
    window.addEventListener("pageshow", resolve, { once: true });
    window.location.assign(url);
  });
}
