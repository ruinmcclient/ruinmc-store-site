# RuinMC Store

The site runs as a Node.js web service on Render. It serves the frontend and
handles `/api/order` and `/api/recent-orders`. Orders are sent to Discord;
opted-in recent purchases are stored in Supabase.

The ranks page lets players open each rank's perks, commands, multi-currency
price, and supplied kit-preview image before choosing whether to purchase.

## Configure Supabase

1. Create a Supabase project.
2. Run `supabase.sql` in the Supabase SQL editor.
3. Copy the project URL and service-role key from your project settings.
   Keep the service-role key private.

## Deploy to Render

1. Push this project to a GitHub repository.
2. In Render, choose **New → Web Service** and connect the repository.
3. Set **Root Directory** to `.` (or leave it blank), **Runtime** to Node, and
   **Build Command** to `npm install`.
4. Set **Start Command** to `npm start`.
5. Add these Environment Variables in Render:
   - `DISCORD_WEBHOOK_URL`: the Discord order webhook.
   - `SUPABASE_URL`: the Supabase project URL.
   - `SUPABASE_SERVICE_ROLE_KEY`: the Supabase service-role key.
6. Create the web service. Render provides a public `onrender.com` URL.
   Optionally add your own domain in the service's **Settings → Custom
   Domains**.

If a webhook URL has been shared publicly, revoke it and create a replacement
in Discord before adding the new value to Render. Never put webhook URLs or
Supabase service-role keys in frontend files or source control.

Render supplies the `PORT` environment variable. `/healthz` is available as a
health-check endpoint. `netlify.toml` is retained for optional Netlify deploys;
Render starts the Node server with `npm start`.
