import { z } from "zod";

// Our Content Security Policy blocks eval(). To build faster parsers, zod first
// tests whether eval works with `new Function("")`. The browser blocks that test
// and reports it as a CSP violation, even though zod catches the error.
// jitless turns off both the test and the eval-based fast path.
z.config({ jitless: true });

export { z };
