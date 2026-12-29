# Coaching Growth OS

Vite + React starter MVP for coaching institutes.

Included: Supabase email auth, institute workspace creation, leads with follow-up dates and pipeline status, student records, manual fee payments, dashboard summary, and starter per-institute RLS policies.

Not implemented yet: Razorpay billing and plan limits, attendance, staff roles, WhatsApp templates, expenses/profit, advanced analytics/charts, CSV export, super-admin, support, demo mode, public marketing pages.

Setup: create a Supabase project; run supabase/schema.sql; configure Auth redirect URLs; copy .env.example to .env and add project URL and anon key; npm install; npm run dev. Build with npm run build (output dist/). Never use the service-role key in the browser.

Netlify: connect this repository. Build command npm run build; publish directory dist. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY as environment variables. This is an early MVP foundation, not a production-complete SaaS. Test tenant isolation before real student data. Cash collected is not automatically recognised revenue.
