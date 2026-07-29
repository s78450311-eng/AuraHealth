Here is the finalized, highly detailed specification document formatted specifically for **Devin AI** to execute.

---

# 🚀 Complete Product & Technical Specification

**Target Implementation Agent:** Devin AI

**Project:** Aura Health - Web Application

**Design Theme:** Bright, Modern, Vibrant, and Colorful UI

---

## 1. Environment & API Setup (`.env.local`)

Devin AI should construct the environment configuration file using these key bindings:

```env
# Supabase Database & Auth Setup
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# Groq API Engine
GROQ_API_KEY=your_groq_api_key

```

---

## 2. Tech Stack & Dependencies

* **Framework:** Next.js (App Router, TypeScript)
* **Styling:** Tailwind CSS (configured with vibrant primary/accent colors: Purple, Pink, Emerald, Blue, Amber)
* **Backend & Auth:** Supabase Auth (`@supabase/auth-helpers-nextjs`) & PostgreSQL Database
* **Storage:** Supabase Storage (`insurance-docs` bucket)
* **AI Engine:** Groq SDK (`@groq/groq-sdk`) running model `llama-3.3-70b-versatile`
* **Icons:** Lucide React (`lucide-react`)

---

## 3. Database Architecture (Supabase SQL)

Devin AI must run the following SQL script inside Supabase to create the tables, triggers, and storage buckets:

```sql
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Profiles Table (Automatically synced on auth signup)
CREATE TABLE profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT,
  created_at TIMESTAMP WITH TIMEZONE DEFAULT TIMEZONE('utc', NOW())
);

-- 2. Daily Health Vitals
CREATE TABLE daily_vitals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  steps INT DEFAULT 0,
  heart_rate INT DEFAULT 0,
  calories INT DEFAULT 0,
  UNIQUE(user_id, date)
);

-- 3. Cycle & Period Logs
CREATE TABLE cycle_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  cycle_day INT NOT NULL,
  is_period BOOLEAN DEFAULT FALSE,
  symptoms TEXT,
  logged_date DATE NOT NULL DEFAULT CURRENT_DATE
);

-- 4. Insurance & Medical Vault
CREATE TABLE insurance_docs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  doc_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  doc_type TEXT DEFAULT 'General',
  created_at TIMESTAMP WITH TIMEZONE DEFAULT TIMEZONE('utc', NOW())
);

-- 5. Appointments & Schedule
CREATE TABLE appointments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  appt_date DATE NOT NULL,
  appt_time TIME,
  status TEXT DEFAULT 'Scheduled'
);

-- Auto-create profile trigger on new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email)
  VALUES (new.id, new.email);
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- Supabase Storage Bucket Policy for PDFs
INSERT INTO storage.buckets (id, name, public) VALUES ('insurance-docs', 'insurance-docs', false);

```

---

## 4. Page Specs & Detailed UX Workflows

### A. Authentication Page (`/login`)

* **Route:** `/login`
* **Styling:** Vibrant split-screen design or colorful gradient card.
* **Functionality:**
* Toggle form for **Login** vs. **Sign Up**.
* Uses `supabase.auth.signInWithPassword` and `supabase.auth.signUp`.
* Middleware protection ensuring unauthenticated users are redirected back to `/login` if attempting to visit `/dashboard` or `/chatbot`.



---

### B. Health Dashboard Page (`/dashboard`)

* **Route:** `/dashboard`
* **Navigation Header:** Tabbed switching between `Overview`, `Period Tracker`, `Schedule`, `Vault`, and `Live Chat`.

#### 1. Overview Tab (Vibrant Metric Cards)

* **Cards Grid:**
* **Daily Steps Card:** Blue gradient badge (`#3b82f6`). Displays steps & goal.
* **Heart Rate Card:** Coral red badge (`#ef4444`). Displays BPM.
* **Nutrition Card:** Emerald green badge (`#10b981`). Displays logged kcal.
* **Period Tracker Card:** Bright pink badge (`#ec4899`). Displays cycle count.


* **Manual Entry Form:** Interactive inputs updating `daily_vitals` via Supabase `upsert()`.

#### 2. Period Tracker Tab (Cycle & Prediction Algorithm)

* **28-Day Grid Component:** Bright pink/amber highlighted grid.
* **Prediction Engine:**
* Queries historical `cycle_logs` to derive average cycle length.
* Highlights predicted start date for upcoming periods in bright rose (`#f43f5e`).
* Calculates and highlights estimated ovulation/fertile window (typically days 12-16) in gold amber (`#f59e0b`).


* **Symptom Drawer:** Allows logging daily symptoms and notes attached to individual days.

#### 3. Schedule Tab

* **Form & List View:** Input fields for Doctor Name, Date, and Time.
* Syncs immediately to the `appointments` table and reflects in an alert banner at the top of the dashboard.

#### 4. Insurance Vault Tab (PDF Uploads)

* **File Input:** Drag-and-drop zone strictly accepting `.pdf` files.
* **Supabase Upload Handler:**
* Uploads file to `insurance-docs` bucket under `user_id/filename.pdf`.
* Inserts document metadata row into `insurance_docs`.
* Renders a download/view link using `supabase.storage.from('insurance-docs').createSignedUrl()`.



#### 5. Embedded AI Dashboard Assistant Tab

* **Endpoint:** Internal call passing user's recent metrics (`daily_vitals`, `cycle_logs`, `appointments`) to Groq API.
* **System Instruction:** Focuses on quick wellness summaries based on the user's active logs.

---

### C. Standalone AI Chatbot Page (`/chatbot`)

* **Route:** `/chatbot`
* **API Route:** `app/api/chat/route.ts`
* **Implementation:**
* Calls Groq SDK with model `llama-3.3-70b-versatile`.
* System Instruction sets Aura as a comprehensive, all-around health, wellness, nutrition, and symptom guide.
* Fully responsive chat layout with typing indicator, message history, and error recovery.



---

This document provides all the technical clarity, database schema, and feature workflows necessary for Devin AI to build the application from end to end!
