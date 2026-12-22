// The same rules as the server's utils/licenses.js, which has the final say.
// Here they only tell the buyer beforehand what a purchase will do.

const RANK = { free: 0, personal: 1, commercial: 2, enterprise: 3 };

/** One calendar month later. 31 January gives the last day of February. */
function addOneMonth(date) {
  const result = new Date(date);
  const day = result.getUTCDate();
  result.setUTCMonth(result.getUTCMonth() + 1);
  if (result.getUTCDate() !== day) result.setUTCDate(0);
  return result;
}

/** When a license bought now ends. Renewing early adds a month to the current one. */
export function newExpiry(user, licenseType) {
  const renews = user?.license === licenseType && user.licenseExpiresAt;
  return addOneMonth(renews ? user.licenseExpiresAt : Date.now());
}

/** Why there's no point in buying this license, or null if there is. */
export function purchaseBlocker(user, licenseType) {
  if (!user) return null;
  if (RANK[user.license] > RANK[licenseType]) return "Included in your current license";
  if (user.license === licenseType && !user.licenseExpiresAt) return "You already have this license, and it has no end date";
  return null;
}
