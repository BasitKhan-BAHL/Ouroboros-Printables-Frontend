import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";

/**
 * True if the page was opened with ?add=1, which asks for its "add" form. The
 * address is cleaned up at once, so a reload doesn't open the form again.
 */
export function useAddLink() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [wasAsked] = useState(() => searchParams.get("add") === "1");

  useEffect(() => {
    if (wasAsked) setSearchParams({}, { replace: true });
  }, []);

  return wasAsked;
}
