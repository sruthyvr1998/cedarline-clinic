"use client";

import { useEffect } from "react";
import { leadSourceFromVisit, rememberLeadSource } from "@/lib/lead-source";

/**
 * Notes where the visitor came from (UTM tags, or the website that linked here) when a page is
 * first opened, so the booking form can send it with the request. It sits in the root layout,
 * which stays on screen when the visitor moves between pages, so it runs once per page load.
 * Renders nothing.
 */
export function LeadSourceTracker() {
  useEffect(() => {
    rememberLeadSource(leadSourceFromVisit(window.location.href, document.referrer));
  }, []);
  return null;
}
