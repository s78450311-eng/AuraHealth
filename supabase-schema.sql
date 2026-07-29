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

-- Storage policies (adjust as needed for your security requirements)
CREATE POLICY "Users can upload their own documents"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'insurance-docs' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can view their own documents"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'insurance-docs' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Row Level Security (RLS) policies
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);

ALTER TABLE daily_vitals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own vitals" ON daily_vitals FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own vitals" ON daily_vitals FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own vitals" ON daily_vitals FOR UPDATE USING (auth.uid() = user_id);

ALTER TABLE cycle_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own cycle logs" ON cycle_logs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own cycle logs" ON cycle_logs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own cycle logs" ON cycle_logs FOR UPDATE USING (auth.uid() = user_id);

ALTER TABLE insurance_docs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own documents" ON insurance_docs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own documents" ON insurance_docs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own documents" ON insurance_docs FOR DELETE USING (auth.uid() = user_id);

ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own appointments" ON appointments FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own appointments" ON appointments FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own appointments" ON appointments FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own appointments" ON appointments FOR DELETE USING (auth.uid() = user_id);