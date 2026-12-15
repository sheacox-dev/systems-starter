import { createClient } from "@supabase/supabase-js";

// Both values come from app/.env.local and are built into the browser code,
// so only PUBLIC values belong here: the project URL and the publishable key.
// The secret key must never be used in this app's browser code. Row Level
// Security (architecture/policies.sql) is what keeps each user's rows private.
//
// Next.js only fills these in when they are written out in full like this:
// process.env.NEXT_PUBLIC_..., not looked up by a name held in a variable.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!url || !publishableKey) {
  throw new Error(
    "Supabase isn't set up: fill in NEXT_PUBLIC_SUPABASE_URL and " +
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in app/.env.local, then restart `npm run dev`.",
  );
}

if (publishableKey.startsWith("sb_secret_")) {
  throw new Error(
    "app/.env.local has the SECRET key. Use the publishable key (sb_publishable_...) instead.",
  );
}

export const supabase = createClient(url, publishableKey);
