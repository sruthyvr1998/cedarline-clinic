import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

// Language-aware versions of Next.js navigation. <Link href="/book"> points to /book on
// English pages and to /ar/book on Arabic pages, and usePathname() returns "/book" on both.
export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
