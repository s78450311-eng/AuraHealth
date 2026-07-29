'use client';

import { useState, useEffect } from 'react';
import { Activity, Heart, Flame, Calendar, RefreshCw, LogOut } from 'lucide-react';
import HealthCard from '../components/HealthCard';
import { supabase } from '../../lib/supabase';
import { useRouter } from 'next/navigation';

export default function ChatbotPage() {
  const router = useRouter();
  
  // Navigation State
  const [activeTab, setActiveTab] = useState<'dashboard' | 'period' | 'calendar' | 'vault' | 'chat'>('chat');

  // User State
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Daily Vitals State
  const [steps, setSteps] = useState<number>(0);
  const [heartRate, setHeartRate] = useState<number>(0);
  const [calories, setCalories] = useState<number>(0);
  const [isSyncing, setIsSyncing] = useState(false);

  // Period Tracking State
  const [periodDays, setPeriodDays] = useState<number[]>([]);
  const [symptomLog, setSymptomLog] = useState<{ [day: number]: string }>({});
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [currentSymptom, setCurrentSymptom] = useState<string>('');
  const [predictedDays, setPredictedDays] = useState<number[]>([]);
  const [averageCycleLength, setAverageCycleLength] = useState<number>(28);

  // Appointments State
  const [appointments, setAppointments] = useState<Array<{ id: string; title: string; date: string; time: string; status: string }>>([]);

  // Paperwork Vault State
  const [documents, setDocuments] = useState<Array<{ id: string; name: string; date: string; type: string; file_path: string }>>([]);
  const [uploading, setUploading] = useState(false);

  // Live Chat Messages
  const [chatMessages, setChatMessages] = useState([
    { sender: 'bot', text: 'Hello! I am Aura, your personal AI health and wellness assistant. Ask me anything about fitness, nutrition, symptoms, or medical questions!' }
  ]);
  const [userQuery, setUserQuery] = useState('');

  // Form Input States
  const [apptTitle, setApptTitle] = useState('');
  const [apptDate, setApptDate] = useState('');
  const [apptTime, setApptTime] = useState('');
  const [docName, setDocName] = useState('');

  // Fetch user data on mount
  useEffect(() => {
    const fetchUserData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUser(user);
        await fetchDailyVitals(user.id);
        await fetchCycleLogs(user.id);
        await fetchAppointments(user.id);
        await fetchDocuments(user.id);
      }
      setLoading(false);
    };

    fetchUserData();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setUser(session.user);
      } else {
        setUser(null);
        router.push('/login');
      }
    });

    return () => subscription.unsubscribe();
  }, [router]);

  // Fetch Daily Vitals
  const fetchDailyVitals = async (userId: string) => {
    const today = new Date().toISOString().split('T')[0];
    const { data } = await supabase
      .from('daily_vitals')
      .select('*')
      .eq('user_id', userId)
      .eq('date', today)
      .single();

    if (data) {
      setSteps(data.steps);
      setHeartRate(data.heart_rate);
      setCalories(data.calories);
    }
  };

  // Fetch Cycle Logs
  const fetchCycleLogs = async (userId: string) => {
    const { data } = await supabase
      .from('cycle_logs')
      .select('*')
      .eq('user_id', userId)
      .order('logged_date', { ascending: false });

    if (data) {
      const periodDays = data.filter(log => log.is_period).map(log => log.cycle_day);
      const symptoms: { [day: number]: string } = {};
      data.forEach(log => {
        if (log.symptoms) {
          symptoms[log.cycle_day] = log.symptoms;
        }
      });
      setPeriodDays(periodDays);
      setSymptomLog(symptoms);
      
      // Calculate predictions
      calculatePredictions(data);
    }
  };

  // Calculate cycle predictions based on historical data
  const calculatePredictions = (cycleLogs: any[]) => {
    if (cycleLogs.length < 2) {
      setPredictedDays([]);
      setAverageCycleLength(28);
      return;
    }

    // Get all period days with their dates
    const periodEntries = cycleLogs
      .filter(log => log.is_period)
      .sort((a, b) => new Date(a.logged_date).getTime() - new Date(b.logged_date).getTime());

    if (periodEntries.length < 2) {
      setPredictedDays([]);
      setAverageCycleLength(28);
      return;
    }

    // Calculate average cycle length based on historical data
    const cycleLengths: number[] = [];
    for (let i = 1; i < periodEntries.length; i++) {
      const daysDiff = Math.floor(
        (new Date(periodEntries[i].logged_date).getTime() - new Date(periodEntries[i-1].logged_date).getTime()) 
        / (1000 * 60 * 60 * 24)
      );
      if (daysDiff > 0 && daysDiff <= 45) { // Reasonable cycle range
        cycleLengths.push(daysDiff);
      }
    }

    const avgLength = cycleLengths.length > 0 
      ? Math.round(cycleLengths.reduce((sum, len) => sum + len, 0) / cycleLengths.length)
      : 28;
    
    setAverageCycleLength(avgLength);

    // Predict next period start based on most recent period
    const lastPeriod = periodEntries[periodEntries.length - 1];
    const lastPeriodDate = new Date(lastPeriod.logged_date);
    const nextPeriodDate = new Date(lastPeriodDate.getTime() + (avgLength * 24 * 60 * 60 * 1000));
    
    // Calculate which days in the current 28-day view are predicted period days
    const today = new Date();
    const cycleStart = new Date(today);
    cycleStart.setDate(today.getDate() - (today.getDate() % 28)); // Align to 28-day cycle
    
    const predicted: number[] = [];
    for (let i = 0; i < 5; i++) { // Predict up to 5 days
      const predictedDate = new Date(nextPeriodDate.getTime() + (i * 24 * 60 * 60 * 1000));
      const dayDiff = Math.floor((predictedDate.getTime() - cycleStart.getTime()) / (24 * 60 * 60 * 1000));
      if (dayDiff >= 1 && dayDiff <= 28) {
        predicted.push(dayDiff);
      }
    }
    
    setPredictedDays(predicted);
  };

  // Fetch Appointments
  const fetchAppointments = async (userId: string) => {
    const { data } = await supabase
      .from('appointments')
      .select('*')
      .eq('user_id', userId)
      .order('appt_date', { ascending: true });

    if (data) {
      setAppointments(data.map(apt => ({
        id: apt.id,
        title: apt.title,
        date: apt.appt_date,
        time: apt.appt_time || 'All Day',
        status: apt.status
      })));
    }
  };

  // Fetch Documents
  const fetchDocuments = async (userId: string) => {
    const { data } = await supabase
      .from('insurance_docs')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (data) {
      setDocuments(data.map(doc => ({
        id: doc.id,
        name: doc.doc_name,
        date: new Date(doc.created_at).toLocaleDateString(),
        type: doc.doc_type,
        file_path: doc.file_path
      })));
    }
  };

  // Handle Sign Out
  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  // Handle File Upload
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user || !docName) return;

    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('docName', docName);
      formData.append('userId', user.id);

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();

      if (data.success) {
        // Refresh documents list
        await fetchDocuments(user.id);
        setDocName('');
        alert('Document uploaded successfully!');
      } else {
        alert(data.error || 'Failed to upload document');
      }
    } catch (error) {
      console.error('Upload error:', error);
      alert('Failed to upload document');
    } finally {
      setUploading(false);
    }
  };

  // Handle Download Document
  const handleDownload = async (filePath: string, docName: string) => {
    try {
      const { data, error } = await supabase
        .storage
        .from('insurance-docs')
        .createSignedUrl(filePath, 60); // 60 seconds expiry

      if (error) throw error;

      if (data?.signedUrl) {
        window.open(data.signedUrl, '_blank');
      }
    } catch (error) {
      console.error('Download error:', error);
      alert('Failed to generate download link');
    }
  };

  // Sync Device Button
  const handleSyncDevice = () => {
    setIsSyncing(true);
    setTimeout(() => {
      alert('No wearable device connected yet! Please log your vitals manually below.');
      setIsSyncing(false);
    }, 800);
  };

  // Save Daily Vitals
  const saveDailyVitals = async () => {
    if (!user) return;
    const today = new Date().toISOString().split('T')[0];
    
    await supabase
      .from('daily_vitals')
      .upsert({
        user_id: user.id,
        date: today,
        steps,
        heart_rate: heartRate,
        calories
      });
  };

  // Toggle Period Day in Calendar
  const togglePeriodDay = async (day: number) => {
    if (!user) return;
    
    const newPeriodDays = periodDays.includes(day)
      ? periodDays.filter((d) => d !== day)
      : [...periodDays, day];
    
    setPeriodDays(newPeriodDays);

    // Update in database
    const today = new Date().toISOString().split('T')[0];
    const isPeriod = newPeriodDays.includes(day);
    
    await supabase
      .from('cycle_logs')
      .upsert({
        user_id: user.id,
        cycle_day: day,
        is_period: isPeriod,
        symptoms: symptomLog[day] || null,
        logged_date: today
      });
  };

  // Save Symptom
  const handleSaveSymptom = async () => {
    if (!user || selectedDay === null || !currentSymptom.trim()) return;
    
    const newSymptomLog = { ...symptomLog, [selectedDay]: currentSymptom };
    setSymptomLog(newSymptomLog);

    // Update in database
    const today = new Date().toISOString().split('T')[0];
    const isPeriod = periodDays.includes(selectedDay);
    
    await supabase
      .from('cycle_logs')
      .upsert({
        user_id: user.id,
        cycle_day: selectedDay,
        is_period: isPeriod,
        symptoms: currentSymptom,
        logged_date: today
      });

    setCurrentSymptom('');
  };

  // Add Appointment Handler
  const handleAddAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !apptTitle || !apptDate) return;

    const { data } = await supabase
      .from('appointments')
      .insert({
        user_id: user.id,
        title: apptTitle,
        appt_date: apptDate,
        appt_time: apptTime || null,
        status: 'Scheduled'
      })
      .select()
      .single();

    if (data) {
      setAppointments([
        ...appointments,
        { id: data.id, title: data.title, date: data.appt_date, time: data.appt_time || 'All Day', status: data.status }
      ]);
      setApptTitle('');
      setApptDate('');
      setApptTime('');
    }
  };

  // Real AI Assistant Handler with Health Context
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userQuery.trim()) return;

    const userText = userQuery.trim();
    const newMsgs = [...chatMessages, { sender: 'user', text: userText }];
    setChatMessages(newMsgs);
    setUserQuery('');

    // Temporary loading indicator
    setChatMessages((prev) => [...prev, { sender: 'bot', text: 'Thinking...' }]);

    try {
      // Prepare health context for the AI
      const healthContext = {
        dailyVitals: {
          steps: steps,
          heartRate: heartRate,
          calories: calories
        },
        cycleTracking: {
          periodDaysCount: periodDays.length,
          averageCycleLength: averageCycleLength,
          predictedDays: predictedDays
        },
        appointments: appointments.slice(0, 3).map(apt => ({
          title: apt.title,
          date: apt.date,
          time: apt.time
        }))
      };

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          message: userText,
          healthContext: healthContext
        }),
      });
      const data = await res.json();

      setChatMessages((prev) => [
        ...prev.slice(0, -1),
        { sender: 'bot', text: data.reply }
      ]);
    } catch (err) {
      setChatMessages((prev) => [
        ...prev.slice(0, -1),
        { sender: 'bot', text: 'Failed to connect to the AI service. Please try again.' }
      ]);
    }
  };

  if (loading) {
    return (
      <div style={{ 
        minHeight: '100vh', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        backgroundColor: '#f1f5f9',
        fontFamily: 'system-ui, -apple-system, sans-serif'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ 
            width: '48px', 
            height: '48px', 
            border: '4px solid #e2e8f0', 
            borderTop: '4px solid #8b5cf6', 
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 16px'
          }} />
          <p style={{ color: '#000000', fontSize: '16px' }}>Loading your health dashboard...</p>
        </div>
        <style>{`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 font-sans pb-24">
      
      {/* App Navigation Bar */}
      <nav className="bg-white border-b border-gray-200 px-9 py-4 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-purple-600 rounded-xl flex items-center justify-center text-white font-bold text-xl">A</div>
          <span className="text-2xl font-bold text-gray-900">Aura Health</span>
        </div>

        <div className="flex gap-2 flex-wrap items-center">
          <button 
            onClick={() => setActiveTab('dashboard')} 
            className={`px-5 py-3 rounded-xl font-semibold text-sm transition-all ${
              activeTab === 'dashboard' 
                ? 'bg-purple-600 text-white' 
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            📊 Overview
          </button>
          <button 
            onClick={() => setActiveTab('period')} 
            className={`px-5 py-3 rounded-xl font-semibold text-sm transition-all ${
              activeTab === 'period' 
                ? 'bg-pink-500 text-white' 
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            🌸 Period Tracker
          </button>
          <button 
            onClick={() => setActiveTab('calendar')} 
            className={`px-5 py-3 rounded-xl font-semibold text-sm transition-all ${
              activeTab === 'calendar' 
                ? 'bg-emerald-500 text-white' 
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            📅 Schedule
          </button>
          <button 
            onClick={() => setActiveTab('vault')} 
            className={`px-5 py-3 rounded-xl font-semibold text-sm transition-all ${
              activeTab === 'vault' 
                ? 'bg-blue-500 text-white' 
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            📄 Vault
          </button>
          <button 
            onClick={() => setActiveTab('chat')} 
            className={`px-5 py-3 rounded-xl font-semibold text-sm transition-all ${
              activeTab === 'chat' 
                ? 'bg-amber-500 text-white' 
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            💬 Live Chat
          </button>
          <button 
            onClick={handleSignOut}
            className="px-5 py-3 rounded-xl bg-red-500 text-white font-semibold text-sm hover:bg-red-600 transition-colors flex items-center gap-2"
          >
            <LogOut size={18} />
            Sign Out
          </button>
        </div>
      </nav>

      {/* Main Content Container */}
      <main className="max-w-6xl mx-auto px-6 py-9">
        
        {/* Banner Alert */}
        {appointments.length > 0 ? (
          <div className="bg-purple-50 border-l-4 border-purple-600 p-5 rounded-xl mb-8 flex items-center justify-between text-lg">
            <div>
              <span className="font-bold text-purple-900">🔔 Next Doctor Appointment: </span>
              <span className="text-purple-800">{appointments[0].title} on {appointments[0].date}</span>
            </div>
            <button 
              onClick={() => setActiveTab('calendar')} 
              className="bg-transparent border-none text-purple-700 font-bold cursor-pointer underline text-lg hover:text-purple-900"
            >
              View Schedule
            </button>
          </div>
        ) : (
          <div className="bg-white border-l-4 border-purple-600 p-5 rounded-xl mb-8 text-gray-600 text-lg">
            🌸 <strong>Welcome to Aura Health!</strong> Use the tabs above to log your daily health metrics, track your period cycle, or chat with our AI assistant.
          </div>
        )}

        {/* --- TAB 1: OVERVIEW DASHBOARD --- */}
        {activeTab === 'dashboard' && (
          <div>
            <div className="flex justify-between items-center mb-7">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 m-0">Health Dashboard</h1>
                <p className="text-gray-500 text-lg mt-1 m-0">Daily fitness, vitals, and wellness snapshot</p>
              </div>
              <button 
                onClick={handleSyncDevice} 
                className="bg-purple-600 text-white border-none px-6 py-3 rounded-xl font-semibold text-base cursor-pointer flex items-center gap-2 hover:bg-purple-700 transition-colors"
              >
                <RefreshCw size={20} />
                {isSyncing ? 'Syncing...' : 'Sync Device'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-9">
              <HealthCard title="Daily Steps" value={steps > 0 ? steps.toLocaleString() : '0'} subtext="Goal: 10,000 steps" color="#3b82f6" bgColor="#eff6ff" Icon={Activity} />
              <HealthCard title="Heart Rate" value={heartRate > 0 ? `${heartRate} BPM` : '0 BPM'} subtext="Not recorded" color="#ef4444" bgColor="#fef2f2" Icon={Heart} />
              <HealthCard title="Nutrition" value={calories > 0 ? `${calories} kcal` : '0 kcal'} subtext="Logged today" color="#10b981" bgColor="#ecfdf5" Icon={Flame} />
              <HealthCard title="Period Tracker" value={`${periodDays.length} Days`} subtext="Days logged this cycle" color="#ec4899" bgColor="#fdf2f8" Icon={Calendar} />
            </div>

            <div className="bg-white p-7 rounded-2xl border border-gray-200 shadow-sm">
              <h3 className="text-2xl font-bold text-gray-900 m-0 mb-5">✏️ Log Vitals Manually</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div>
                  <label className="block text-sm font-semibold text-gray-600 mb-2">Steps</label>
                  <input 
                    type="number" 
                    placeholder="e.g. 8000" 
                    value={steps || ''}
                    onChange={(e) => setSteps(Number(e.target.value))}
                    onBlur={saveDailyVitals}
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:border-purple-500 focus:outline-none transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-600 mb-2">Heart Rate (BPM)</label>
                  <input 
                    type="number" 
                    placeholder="e.g. 75" 
                    value={heartRate || ''}
                    onChange={(e) => setHeartRate(Number(e.target.value))}
                    onBlur={saveDailyVitals}
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:border-purple-500 focus:outline-none transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-600 mb-2">Calories</label>
                  <input 
                    type="number" 
                    placeholder="e.g. 2000" 
                    value={calories || ''}
                    onChange={(e) => setCalories(Number(e.target.value))}
                    onBlur={saveDailyVitals}
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:border-purple-500 focus:outline-none transition-colors"
                  />
                </div>
              </div>
              <p className="text-sm text-gray-400 mt-4">Press Enter inside any input field to update values.</p>
            </div>
          </div>
        )}

        {/* --- TAB 2: PERIOD TRACKER --- */}
        {activeTab === 'period' && (
          <div>
            <div className="mb-7">
              <h1 className="text-3xl font-bold text-gray-900 m-0">🌸 Cycle & Period Calendar Tracker</h1>
              <p className="text-gray-500 text-lg mt-1 m-0">Click any day on the 28-day cycle calendar to mark period flow or log symptoms.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-white p-7 rounded-2xl border border-gray-200 shadow-sm">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-2xl font-bold text-gray-900 m-0">28-Day Cycle Grid</h3>
                  <div className="flex gap-3 items-center">
                    <span className="text-sm font-bold text-pink-800 bg-pink-100 px-3 py-1 rounded-full">
                      🩸 {periodDays.length} Days Marked
                    </span>
                    {averageCycleLength !== 28 && (
                      <span className="text-sm font-bold text-amber-800 bg-amber-100 px-3 py-1 rounded-full">
                        📊 Avg: {averageCycleLength} days
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-3 mb-7">
                  {Array.from({ length: 28 }, (_, i) => i + 1).map((day) => {
                    const isPeriod = periodDays.includes(day);
                    const isPredicted = predictedDays.includes(day);
                    const isSelected = selectedDay === day;
                    const isFertile = day >= 12 && day <= 16;

                    let bgClass = 'bg-white';
                    let textClass = 'text-gray-900';
                    let borderClass = isSelected ? 'border-3 border-purple-600' : 'border border-gray-200';
                    let icon = null;

                    if (isPeriod) {
                      bgClass = 'bg-rose-500';
                      textClass = 'text-white';
                      borderClass = isSelected ? 'border-3 border-purple-600' : 'border-2 border-rose-500';
                      icon = <span className="text-xs">🩸</span>;
                    } else if (isPredicted) {
                      bgClass = 'bg-pink-100';
                      textClass = 'text-pink-800';
                      borderClass = isSelected ? 'border-3 border-purple-600' : 'border-2 border-rose-500';
                      icon = <span className="text-xs">🔮</span>;
                    } else if (isFertile) {
                      bgClass = 'bg-amber-100';
                      textClass = 'text-amber-900';
                      borderClass = isSelected ? 'border-3 border-purple-600' : 'border-2 border-amber-500';
                      icon = <span className="text-xs text-amber-600">✨</span>;
                    }

                    return (
                      <button
                        key={day}
                        onClick={() => { togglePeriodDay(day); setSelectedDay(day); }}
                        className={`aspect-square rounded-xl ${borderClass} ${bgClass} ${textClass} font-bold cursor-pointer flex flex-col items-center justify-center text-lg transition-all hover:opacity-80`}
                      >
                        <span>{day}</span>
                        {icon}
                      </button>
                    );
                  })}
                </div>

                <div className="flex gap-5 text-sm text-gray-600 border-t border-gray-200 pt-4 flex-wrap">
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-rose-500 rounded"></div>
                    <span>Period Flow</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-pink-100 rounded border-2 border-rose-500"></div>
                    <span>Predicted Period</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-amber-100 rounded border-2 border-amber-500"></div>
                    <span>Fertile Window (Days 12-16)</span>
                  </div>
                </div>
              </div>

              <div className="bg-white p-7 rounded-2xl border border-gray-200 shadow-sm">
                <h3 className="text-2xl font-bold text-gray-900 m-0 mb-5">
                  {selectedDay !== null ? `📝 Log Symptoms for Day ${selectedDay}` : 'Click a day on the calendar to log symptoms'}
                </h3>

                {selectedDay !== null ? (
                  <div>
                    <div className="mb-5 p-4 bg-gray-50 rounded-xl border border-gray-200">
                      <span className="text-sm text-gray-500">Current Status for Day {selectedDay}:</span>
                      <p className={`mt-1 font-bold text-lg ${periodDays.includes(selectedDay) ? 'text-pink-800' : 'text-gray-900'} m-0`}>
                        {periodDays.includes(selectedDay) ? '🩸 Period Marked' : '⚪ Regular Day'}
                      </p>
                      {symptomLog[selectedDay] && (
                        <p className="mt-2 text-sm text-purple-800 bg-purple-100 p-2 rounded-lg m-0">
                          Saved Note: "{symptomLog[selectedDay]}"
                        </p>
                      )}
                    </div>

                    <label className="block text-sm font-semibold text-gray-600 mb-2">Add Symptom / Mood Note:</label>
                    <input 
                      type="text" 
                      placeholder="e.g. Mild cramps, low energy..." 
                      value={currentSymptom} 
                      onChange={(e) => setCurrentSymptom(e.target.value)} 
                      className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:border-purple-500 focus:outline-none transition-colors mb-4"
                    />
                    <button onClick={handleSaveSymptom} className="w-full bg-purple-600 text-white border-none px-6 py-3 rounded-xl font-semibold text-base cursor-pointer hover:bg-purple-700 transition-colors">Save Symptom Note</button>
                  </div>
                ) : (
                  <p className="text-gray-400 text-base">Select any day square (1-28) from the calendar to track symptoms.</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* --- TAB 3: SCHEDULE --- */}
        {activeTab === 'calendar' && (
          <div>
            <h1 className="text-3xl font-bold text-gray-900 m-0 mb-7">Appointments & Reminders</h1>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-7">
              <div className="bg-white p-7 rounded-2xl border border-gray-200 shadow-sm">
                <h3 className="text-2xl font-bold text-gray-900 m-0 mb-5">Schedule New Appointment</h3>
                <form onSubmit={handleAddAppointment} className="flex flex-col gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-600 mb-2">Doctor / Clinic Name</label>
                    <input type="text" placeholder="Dr. Patel - Dermatology" value={apptTitle} onChange={(e) => setApptTitle(e.target.value)} className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:border-purple-500 focus:outline-none transition-colors" required />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-600 mb-2">Date</label>
                    <input type="date" value={apptDate} onChange={(e) => setApptDate(e.target.value)} className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:border-purple-500 focus:outline-none transition-colors" required />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-600 mb-2">Time</label>
                    <input type="time" value={apptTime} onChange={(e) => setApptTime(e.target.value)} className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:border-purple-500 focus:outline-none transition-colors" />
                  </div>
                  <button type="submit" className="w-full bg-purple-600 text-white border-none px-6 py-3 rounded-xl font-semibold text-base cursor-pointer hover:bg-purple-700 transition-colors">+ Add to Schedule</button>
                </form>
              </div>

              <div className="bg-white p-7 rounded-2xl border border-gray-200 shadow-sm">
                <h3 className="text-2xl font-bold text-gray-900 m-0 mb-5">Upcoming Schedule</h3>
                {appointments.length === 0 ? (
                  <p className="text-gray-400 text-base">No appointments scheduled yet.</p>
                ) : (
                  <div className="flex flex-col gap-4">
                    {appointments.map((appt) => (
                      <div key={appt.id} className="p-4 rounded-xl bg-gray-50 border border-gray-200">
                        <div className="flex justify-between mb-1">
                          <span className="font-bold text-gray-900 text-lg">{appt.title}</span>
                          <span className="text-sm bg-purple-100 text-purple-800 px-3 py-1 rounded-full font-bold">{appt.status}</span>
                        </div>
                        <span className="text-sm text-gray-500">📅 {appt.date} | ⏰ {appt.time}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* --- TAB 4: VAULT --- */}
        {activeTab === 'vault' && (
          <div>
            <h1 className="text-3xl font-bold text-gray-900 m-0 mb-7">Insurance & Medical Vault</h1>
            <div className="bg-white p-7 rounded-2xl border border-gray-200 shadow-sm">
              <h3 className="text-2xl font-bold text-gray-900 m-0 mb-4">Stored Documents</h3>
              {documents.length === 0 ? (
                <p className="text-gray-400 text-base mb-7">Your paperwork vault is currently empty.</p>
              ) : (
                <div className="flex flex-col gap-3 mb-7">
                  {documents.map((doc) => (
                    <div key={doc.id} className="p-4 bg-gray-50 rounded-xl border border-gray-200 flex justify-between items-center">
                      <div>
                        <p className="font-bold text-gray-900 text-base m-0">📄 {doc.name}</p>
                        <span className="text-sm text-gray-500">Added on {doc.date}</span>
                      </div>
                      <div className="flex gap-2 items-center">
                        <span className="text-sm bg-emerald-100 text-emerald-800 px-3 py-1 rounded-lg font-semibold">{doc.type}</span>
                        <button 
                          onClick={() => handleDownload(doc.file_path, doc.name)}
                          className="px-4 py-2 bg-blue-500 text-white border-none rounded-lg font-semibold text-sm cursor-pointer hover:bg-blue-600 transition-colors"
                        >
                          Download
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex gap-3 items-start">
                <div className="flex-1">
                  <input 
                    type="text" 
                    placeholder="Document title (e.g. Dental Insurance Card)" 
                    value={docName} 
                    onChange={(e) => setDocName(e.target.value)} 
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:border-purple-500 focus:outline-none transition-colors"
                  />
                  <input 
                    id="fileInput"
                    type="file" 
                    accept=".pdf"
                    onChange={handleFileUpload}
                    disabled={uploading || !docName}
                    className="w-full mt-3 p-2 rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 cursor-not-allowed disabled:opacity-50"
                  />
                </div>
                <button 
                  onClick={() => document.getElementById('fileInput')?.click()}
                  disabled={uploading || !docName}
                  className="bg-purple-600 text-white border-none px-6 py-3 rounded-xl font-semibold text-base cursor-pointer hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {uploading ? 'Uploading...' : 'Upload PDF'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* --- TAB 5: LIVE AI CHAT --- */}
        {activeTab === 'chat' && (
          <div>
            <h1 className="text-3xl font-bold text-gray-900 m-0 mb-7">Aura Health Assistant Chat</h1>
            
            <div className="bg-white p-7 rounded-2xl border border-gray-200 shadow-sm h-[550px] flex flex-col">
              <div className="flex-1 overflow-y-auto pr-3 flex flex-col gap-4">
                {chatMessages.map((msg, index) => (
                  <div 
                    key={index} 
                    className={`self-stretch ${msg.sender === 'user' ? 'ml-auto bg-purple-600 text-white' : 'mr-auto bg-gray-100 text-gray-900'} px-5 py-3 rounded-2xl max-w-[75%] text-base leading-relaxed`}
                  >
                    {msg.text}
                  </div>
                ))}
              </div>

              <form onSubmit={handleSendMessage} className="flex gap-3 mt-5">
                <input 
                  type="text" 
                  placeholder="Ask Aura anything about health, symptoms, fitness, or nutrition..." 
                  value={userQuery} 
                  onChange={(e) => setUserQuery(e.target.value)} 
                  className="flex-1 px-4 py-3 rounded-lg border border-gray-300 focus:border-purple-500 focus:outline-none transition-colors"
                />
                <button type="submit" className="bg-purple-600 text-white border-none px-6 py-3 rounded-xl font-semibold text-base cursor-pointer hover:bg-purple-700 transition-colors">Send</button>
              </form>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}