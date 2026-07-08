# Amend - Setup Guide

This guide provides detailed steps to set up the Amend project, including configuring all required third-party services and environment variables.

## 1. Prerequisites

Before you begin, ensure you have the following installed:
- [Node.js](https://nodejs.org/) (v18.17+ recommended)
- [pnpm](https://pnpm.io/installation) (The project uses `pnpm-workspace.yaml` and `pnpm-lock.yaml`)

## 2. Installation

Clone the repository and install dependencies:

```bash
# Install dependencies using pnpm
pnpm install
```

## 3. Environment Variables Setup

The application relies on several external services. You need to create a `.env.local` file in the root directory and populate it.

```bash
cp .env.example .env.local
```

Below is the detailed breakdown of where to get each required key.

### Database & Backend (Supabase)
We use Supabase for PostgreSQL database hosting.

1. Go to [Supabase](https://supabase.com/) and create a new project.
2. Go to **Project Settings > Database**:
   - `DATABASE_URL`: Use the **Transaction** or **Session** connection string (ensure `?pgbouncer=true` is appended).
   - `DIRECT_URL`: Use the **Direct** connection string (port 5432).
3. Go to **Project Settings > API**:
   - `NEXT_PUBLIC_SUPABASE_URL`: Your project URL.
   - `SUPABASE_SERVICE_ROLE_KEY`: Your `service_role` secret (do not expose this publicly).

### Google Maps
Used for rendering maps and location selection.

1. Go to [Google Cloud Console](https://console.cloud.google.com/).
2. Create a project and enable the **Maps JavaScript API**.
3. Go to **Credentials** and create an API Key. This is your `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`.
4. Go to **Map Management**, create a **Vector Map ID**. This is your `NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID`.

### Authentication (Firebase)
Used for user authentication.

1. Go to [Firebase Console](https://console.firebase.google.com/) and create a project.
2. Enable Authentication (e.g., Email/Password, Google).
3. Add a **Web App** to your project. The resulting configuration object contains:
   - `NEXT_PUBLIC_FIREBASE_API_KEY`
   - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
   - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
   - `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
   - `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
   - `NEXT_PUBLIC_FIREBASE_APP_ID`
4. To get the `FIREBASE_SERVICE_ACCOUNT_KEY` (for admin SDK operations):
   - Go to **Project settings > Service accounts**.
   - Click **Generate new private key** and download the JSON file.
   - Base64-encode the entire JSON file contents. You can do this in the terminal: 
     ```bash
     cat path/to/service-account.json | base64
     ```
   - Paste the base64 string as the value for `FIREBASE_SERVICE_ACCOUNT_KEY`.

### AI Features (Gemini)
Used for automated insights and categorization.

1. Go to [Google AI Studio](https://aistudio.google.com/apikey).
2. Create a new API key.
3. Set this as your `GEMINI_API_KEY`.

### Email Notifications (Resend)
Used for transactional emails.

1. Go to [Resend](https://resend.com/).
2. Go to **API Keys** and create a new key.
3. Set this as your `RESEND_API_KEY`.

### Web Push Notifications
Used for browser push notifications.

1. Generate VAPID keys locally by running:
   ```bash
   npx web-push generate-vapid-keys --json
   ```
2. From the output, set:
   - `NEXT_PUBLIC_VAPID_PUBLIC_KEY`
   - `VAPID_PRIVATE_KEY`

## 4. Database Initialization

Once your `.env.local` is fully populated, initialize the Prisma ORM and sync the database schema:

```bash
# Generate Prisma Client
pnpm prisma generate

# Push the schema to your Supabase database
pnpm prisma db push

# (Optional) If there is a seed script, you can run it to populate initial data:
# pnpm prisma db seed
```

## 5. Running the Application

Start the development server:

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the application running.
