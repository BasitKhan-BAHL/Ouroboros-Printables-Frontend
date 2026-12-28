// The same rules as the server's utils/licenses.js, which has the final say.
// Here they only tell the buyer beforehand what a purchase will do.

const RANK = { free: 0, personal: 1, commercial: 2, enterprise: 3 };

const LICENSE_PERIODS = { "1 month": 1, "3 months": 3, "6 months": 6, "1 year": 12 };
/** What an admin can pick from. */
export const PERIOD_NAMES = Object.keys(LICENSE_PERIODS);

/** How long a license lasts once bought. Texts from before the list above mean one month. */
export const periodName = (license) => (Object.hasOwn(LICENSE_PERIODS, license.period) ? license.period : "1 month");

/** Calendar months later. 31 January plus one gives the last day of February. */
function addMonths(date, months) {
  const result = new Date(date);
  const day = result.getUTCDate();
  result.setUTCMonth(result.getUTCMonth() + months);
  if (result.getUTCDate() !== day) result.setUTCDate(0);
  return result;
}

/** Whether paying for this license adds time to the one the user already has. */
export const isRenewal = (user, licenseType) => !!user && user.license === licenseType;

/** When this license ends if bought now. Renewing early adds to the current one. */
export function newExpiry(user, license) {
  const renews = isRenewal(user, license._id) && user.licenseExpiresAt;
  return addMonths(renews ? user.licenseExpiresAt : Date.now(), LICENSE_PERIODS[periodName(license)]);
}

/** Why there's no point in buying this license, or null if there is. */
export function purchaseBlocker(user, licenseType) {
  if (!user) return null;
  if (RANK[user.license] > RANK[licenseType]) return "Included in your current license";
  if (user.license === licenseType && !user.licenseExpiresAt) return "You already have this license, and it has no end date";
  return null;
}
