import { useEffect, useState } from "react";
import { getLicenses } from "../catalog";

/**
 * The name and description a license is sold under on the licenses page.
 * undefined: still loading. null: none, or it couldn't be loaded.
 */
export function useLicenseDetails(licenseType) {
  const hasLicense = !!licenseType && licenseType !== "free";
  const [details, setDetails] = useState(undefined);

  useEffect(() => {
    if (!hasLicense) return;
    let ignore = false;
    getLicenses()
      .then((all) => !ignore && setDetails(all.find((license) => license._id === licenseType) || null))
      .catch(() => !ignore && setDetails(null));
    return () => {
      ignore = true;
    };
  }, [hasLicense, licenseType]);

  return hasLicense ? details : null;
}
