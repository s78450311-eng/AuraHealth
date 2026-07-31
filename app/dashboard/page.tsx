'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Activity, Heart, Flame, Calendar, RefreshCw } from 'lucide-react';

export default function DashboardPage() {
  const router = useRouter();

  // Load user profile from localStorage
  const [userProfile, setUserProfile] = useState<any>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('userProfile');
      return saved ? JSON.parse(saved) : null;
    }
    return null;
  });

  const [activeTab, setActiveTab] = useState<'dashboard' | 'period' | 'calendar' | 'vault' | 'chat'>('dashboard');
  const [steps, setSteps] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('steps');
      return saved ? JSON.parse(saved) : 0;
    }
    return 0;
  });
  const [heartRate, setHeartRate] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('heartRate');
      return saved ? JSON.parse(saved) : 0;
    }
    return 0;
  });
  const [calories, setCalories] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('calories');
      return saved ? JSON.parse(saved) : 0;
    }
    return 0;
  });
  const [isSyncing, setIsSyncing] = useState(false);

  // Period tracker state with monthly calendar
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const [periodDays, setPeriodDays] = useState<Record<string, number[]>>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('periodDays');
      return saved ? JSON.parse(saved) : {};
    }
    return {};
  });
  const [symptomLog, setSymptomLog] = useState<Record<string, { [day: number]: any }>>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('symptomLog');
      return saved ? JSON.parse(saved) : {};
    }
    return {};
  });
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [currentSymptom, setCurrentSymptom] = useState<string>('');
  const [symptomSeverity, setSymptomSeverity] = useState<'mild' | 'moderate' | 'severe'>('mild');
  const [symptomType, setSymptomType] = useState<string>('');
  const [cycleHistory, setCycleHistory] = useState<Array<{ date: string; cycleDay: number; symptoms: string; severity: string }>>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('cycleHistory');
      return saved ? JSON.parse(saved) : [];
    }
    return [];
  });
  const [showCycleInsights, setShowCycleInsights] = useState(false);

  const [appointments, setAppointments] = useState<Array<{ id: number; title: string; date: string; time: string; status: string; doctorName: string; specialty: string; appointmentType: string; notes: string; healthContext: string }>>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('appointments');
      return saved ? JSON.parse(saved) : [];
    }
    return [];
  });
  const [documents, setDocuments] = useState<Array<{ id: number; name: string; date: string; type: string; status: string; analysis: string; requiredActions: string }>>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('documents');
      return saved ? JSON.parse(saved) : [];
    }
    return [];
  });

  const [chatMessages, setChatMessages] = useState([
    { sender: 'bot', text: 'Hello! I am Aura, your personal AI health assistant. How can I help you today?' }
  ]);
  const [userQuery, setUserQuery] = useState('');

  const [apptTitle, setApptTitle] = useState('');
  const [apptDate, setApptDate] = useState('');
  const [apptTime, setApptTime] = useState('');
  const [apptDoctorName, setApptDoctorName] = useState('');
  const [apptSpecialty, setApptSpecialty] = useState('');
  const [apptType, setApptType] = useState('checkup');
  const [apptNotes, setApptNotes] = useState('');
  const [docName, setDocName] = useState('');
  const [docType, setDocType] = useState('insurance');
  const [analyzingDoc, setAnalyzingDoc] = useState(false);

  // Save data to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('periodDays', JSON.stringify(periodDays));
  }, [periodDays]);

  useEffect(() => {
    localStorage.setItem('symptomLog', JSON.stringify(symptomLog));
  }, [symptomLog]);

  useEffect(() => {
    localStorage.setItem('cycleHistory', JSON.stringify(cycleHistory));
  }, [cycleHistory]);

  useEffect(() => {
    localStorage.setItem('appointments', JSON.stringify(appointments));
  }, [appointments]);

  useEffect(() => {
    localStorage.setItem('documents', JSON.stringify(documents));
  }, [documents]);

  useEffect(() => {
    localStorage.setItem('steps', JSON.stringify(steps));
  }, [steps]);

  useEffect(() => {
    localStorage.setItem('heartRate', JSON.stringify(heartRate));
  }, [heartRate]);

  useEffect(() => {
    localStorage.setItem('calories', JSON.stringify(calories));
  }, [calories]);

  useEffect(() => {
    localStorage.setItem('currentMonth', JSON.stringify(currentMonth));
  }, [currentMonth]);

  useEffect(() => {
    localStorage.setItem('currentYear', JSON.stringify(currentYear));
  }, [currentYear]);

  // Get the day of the week for the first day of the month (0 = Sunday, 6 = Saturday)
  const getFirstDayOfMonth = (month: number, year: number) => {
    return new Date(year, month, 1).getDay();
  };

  // Get the number of days in a month
  const getDaysInMonth = (month: number, year: number) => {
    return new Date(year, month + 1, 0).getDate();
  };

  // Get the month name
  const getMonthName = (month: number) => {
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 
                    'July', 'August', 'September', 'October', 'November', 'December'];
    return months[month];
  };

  // Get the key for storing period days for a specific month
  const getMonthKey = (month: number, year: number) => {
    return `${year}-${month}`;
  };

  // Toggle period day for current month
  const togglePeriodDay = (day: number) => {
    const monthKey = getMonthKey(currentMonth, currentYear);
    setPeriodDays(prev => {
      const monthDays = prev[monthKey] || [];
      const newMonthDays = monthDays.includes(day) 
        ? monthDays.filter(d => d !== day)
        : [...monthDays, day];
      return {
        ...prev,
        [monthKey]: newMonthDays
      };
    });
  };

  // Check if a day is a period day
  const isPeriodDay = (day: number) => {
    const monthKey = getMonthKey(currentMonth, currentYear);
    return (periodDays[monthKey] || []).includes(day);
  };

  // Check if a day is in the fertile window (days 12-16)
  const isFertileWindow = (day: number) => {
    return day >= 12 && day <= 16;
  };

  // Get total period days across all months
  const getTotalPeriodDays = () => {
    return Object.values(periodDays).flat().length;
  };

  // Get symptom log for current month
  const getMonthSymptomLog = () => {
    const monthKey = getMonthKey(currentMonth, currentYear);
    return symptomLog[monthKey] || {};
  };

  // Navigate months
  const navigateMonth = (direction: 'prev' | 'next') => {
    if (direction === 'prev') {
      if (currentMonth === 0) {
        setCurrentMonth(11);
        setCurrentYear(currentYear - 1);
      } else {
        setCurrentMonth(currentMonth - 1);
      }
    } else {
      if (currentMonth === 11) {
        setCurrentMonth(0);
        setCurrentYear(currentYear + 1);
      } else {
        setCurrentMonth(currentMonth + 1);
      }
    }
  };

  // Determine if period tracker should be shown
  const shouldShowPeriodTracker = () => {
    if (!userProfile) return true; // Default to show if no profile
    const gender = userProfile.gender || userProfile.birthAssignedGender;
    return gender === 'female' || gender === 'other';
  };

  // Calculate personalized step goal based on activity level
  const getPersonalizedStepGoal = () => {
    if (!userProfile) return 10000;
    const activityLevel = userProfile.activityLevel;
    switch (activityLevel) {
      case 'sedentary': return 5000;
      case 'light': return 7000;
      case 'moderate': return 10000;
      case 'active': return 12000;
      case 'very_active': return 15000;
      default: return 10000;
    }
  };

  // Calculate BMI if weight and height are available (imperial units: lbs and inches)
  const calculateBMI = () => {
    if (!userProfile || !userProfile.weight || !userProfile.height) return null;
    const weightLbs = parseFloat(userProfile.weight);
    const heightInches = parseFloat(userProfile.height);
    // BMI formula for imperial: (weight in lbs × 703) / (height in inches²)
    const bmi = (weightLbs * 703) / (heightInches * heightInches);
    return bmi.toFixed(1);
  };

  // Get age from date of birth
  const getAge = () => {
    if (!userProfile || !userProfile.dateOfBirth) return null;
    const birthDate = new Date(userProfile.dateOfBirth);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  const handleSyncDevice = () => {
    setIsSyncing(true);
    setTimeout(() => {
      alert('No wearable connected! Enter values manually below.');
      setIsSyncing(false);
    }, 800);
  };

  const handleSaveSymptom = () => {
    if (selectedDay === null) return;
    
    const monthKey = getMonthKey(currentMonth, currentYear);
    const newEntry = {
      type: symptomType,
      severity: symptomSeverity,
      notes: currentSymptom,
      date: new Date().toISOString()
    };
    
    setSymptomLog(prev => ({
      ...prev,
      [monthKey]: {
        ...(prev[monthKey] || {}),
        [selectedDay]: newEntry
      }
    }));
    
    // Add to cycle history
    const historyEntry = {
      cycleDay: selectedDay,
      date: `${getMonthName(currentMonth)} ${selectedDay}, ${currentYear}`,
      symptoms: symptomType || 'General note',
      severity: symptomSeverity,
      notes: currentSymptom
    };
    
    setCycleHistory(prev => [...prev, historyEntry]);
    
    // Reset form
    setCurrentSymptom('');
    setSymptomType('');
    setSymptomSeverity('mild');
    
    alert('Symptom details saved successfully!');
  };

  const generateCycleInsights = () => {
    if (cycleHistory.length < 2) return [];
    
    const insights = [];
    const severeSymptoms = cycleHistory.filter(log => log.severity === 'severe');
    const commonSymptoms = cycleHistory.reduce((acc, log) => {
      acc[log.symptoms] = (acc[log.symptoms] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    if (severeSymptoms.length > 0) {
      insights.push(`You've had ${severeSymptoms.length} severe symptoms this cycle. Consider consulting a healthcare provider.`);
    }
    
    const mostCommon = Object.entries(commonSymptoms).sort((a, b) => b[1] - a[1])[0];
    if (mostCommon) {
      insights.push(`Most common symptom: "${mostCommon[0]}" (occurred ${mostCommon[1]} times)`);
    }
    
    return insights;
  };

  const handleAddAppointment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!apptTitle || !apptDate) return;
    
    // Generate health context based on current vitals
    let healthContext = '';
    if (heartRate > 100) healthContext += ' Elevated heart rate detected. ';
    if (heartRate < 60 && heartRate > 0) healthContext += ' Low heart rate detected. ';
    if (steps < 5000) healthContext += ' Low activity level. ';
    if (getTotalPeriodDays() > 5) healthContext += ' During period. ';
    
    setAppointments([
      ...appointments,
      { 
        id: Date.now(), 
        title: apptTitle, 
        date: apptDate, 
        time: apptTime || 'All Day', 
        status: 'Scheduled',
        doctorName: apptDoctorName,
        specialty: apptSpecialty,
        appointmentType: apptType,
        notes: apptNotes,
        healthContext: healthContext.trim()
      }
    ]);
    setApptTitle('');
    setApptDate('');
    setApptTime('');
    setApptDoctorName('');
    setApptSpecialty('');
    setApptType('checkup');
    setApptNotes('');
  };

  const analyzeDocumentWithAI = async (docName: string, docType: string) => {
    setAnalyzingDoc(true);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          message: `Analyze this ${docType} document named "${docName}". Provide: 1) What this document is saying, 2) What needs to be signed or done, 3) Any important deadlines or requirements, 4) Overall status summary.`
        }),
      });
      const data = await res.json();
      
      return data.reply || 'Analysis not available';
    } catch (error) {
      return 'Failed to analyze document';
    } finally {
      setAnalyzingDoc(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userQuery.trim()) return;

    const userText = userQuery.trim();
    setChatMessages((prev) => [...prev, { sender: 'user', text: userText }]);
    setUserQuery('');
    setChatMessages((prev) => [...prev, { sender: 'bot', text: 'Thinking...' }]);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userText }),
      });
      const data = await res.json();

      setChatMessages((prev) => [
        ...prev.slice(0, -1),
        { sender: 'bot', text: data.reply || "I couldn't respond right now." }
      ]);
    } catch (err) {
      setChatMessages((prev) => [
        ...prev.slice(0, -1),
        { sender: 'bot', text: 'Connection error. Please try again.' }
      ]);
    }
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f1f5f9', fontFamily: 'system-ui, sans-serif', paddingBottom: '100px' }}>
      
      {/* Navigation Header */}
      <nav style={{
        backgroundColor: '#ffffff',
        borderBottom: '1px solid #e2e8f0',
        padding: '18px 36px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 50
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '42px', height: '42px', backgroundColor: '#8b5cf6', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 'bold', fontSize: '22px' }}>A</div>
          <span style={{ fontSize: '24px', fontWeight: 'bold', color: '#000000' }}>Aura Health</span>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <button onClick={() => setActiveTab('dashboard')} style={getTabStyle(activeTab === 'dashboard')}>📊 Overview</button>
          <button onClick={() => setActiveTab('period')} style={getTabStyle(activeTab === 'period')}>🌸 Period Tracker</button>
          <button onClick={() => setActiveTab('calendar')} style={getTabStyle(activeTab === 'calendar')}>📅 Schedule</button>
          <button onClick={() => setActiveTab('vault')} style={getTabStyle(activeTab === 'vault')}>📄 Vault</button>
          <button onClick={() => setActiveTab('chat')} style={getTabStyle(activeTab === 'chat')}>💬 Live Chat</button>

          <button onClick={handleSignOut} style={{
            marginLeft: '12px',
            padding: '10px 16px',
            borderRadius: '10px',
            border: '1px solid #cbd5e1',
            backgroundColor: '#ffffff',
            color: '#ef4444',
            fontWeight: '600',
            cursor: 'pointer'
          }}>Sign Out</button>
        </div>
      </nav>

      {/* Main Area */}
      <main style={{ maxWidth: '1300px', margin: '0 auto', padding: '36px 24px' }}>
        
        {activeTab === 'dashboard' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px' }}>
              <div>
                <h1 style={{ margin: 0, fontSize: '32px', color: '#000000' }}>
                  {userProfile ? `Welcome back, ${userProfile.firstName || 'User'}!` : 'Health Dashboard'}
                </h1>
                <p style={{ margin: '6px 0 0 0', color: '#000000', fontSize: '18px' }}>
                  {userProfile ? `Personalized health overview based on your ${userProfile.primaryObjectives || 'health'} goals` : 'Daily fitness & vitals overview with AI insights'}
                </p>
              </div>
              <button onClick={handleSyncDevice} style={primaryButtonStyle}>
                <RefreshCw size={20} />
                {isSyncing ? 'Syncing...' : 'Sync Device'}
              </button>
            </div>

            {/* Personalized Info Cards */}
            {userProfile && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '28px' }}>
                <div style={{ ...cardStyle, borderTop: '4px solid #8b5cf6' }}>
                  <span style={{ fontSize: '12px', color: '#64748b' }}>Age</span>
                  <p style={{ margin: '4px 0 0 0', fontSize: '20px', fontWeight: 'bold', color: '#000000' }}>{getAge() || 'N/A'}</p>
                </div>
                <div style={{ ...cardStyle, borderTop: '4px solid #10b981' }}>
                  <span style={{ fontSize: '12px', color: '#64748b' }}>BMI</span>
                  <p style={{ margin: '4px 0 0 0', fontSize: '20px', fontWeight: 'bold', color: '#000000' }}>{calculateBMI() || 'N/A'}</p>
                </div>
                <div style={{ ...cardStyle, borderTop: '4px solid #f59e0b' }}>
                  <span style={{ fontSize: '12px', color: '#64748b' }}>Activity Level</span>
                  <p style={{ margin: '4px 0 0 0', fontSize: '14px', fontWeight: 'bold', color: '#000000' }}>{userProfile?.activityLevel?.replace('_', ' ') || 'N/A'}</p>
                </div>
                <div style={{ ...cardStyle, borderTop: '4px solid #ec4899' }}>
                  <span style={{ fontSize: '12px', color: '#64748b' }}>Step Goal</span>
                  <p style={{ margin: '4px 0 0 0', fontSize: '20px', fontWeight: 'bold', color: '#000000' }}>{getPersonalizedStepGoal().toLocaleString()}</p>
                </div>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px', marginBottom: '36px' }}>
              <div style={{ ...cardStyle, borderTop: '4px solid #3b82f6' }}>
                <Activity color="#3b82f6" size={28} />
                <h4 style={{ margin: '8px 0 4px 0', color: '#000000' }}>Daily Steps</h4>
                <p style={{ margin: 0, fontSize: '28px', fontWeight: 'bold', color: '#000000' }}>{steps > 0 ? steps.toLocaleString() : '0'}</p>
                <span style={{ fontSize: '12px', color: '#64748b' }}>{steps < getPersonalizedStepGoal() ? `⚠️ ${Math.round((steps/getPersonalizedStepGoal())*100)}% of goal` : '✅ Goal reached!'}</span>
              </div>
              <div style={{ ...cardStyle, borderTop: '4px solid #ef4444' }}>
                <Heart color="#ef4444" size={28} />
                <h4 style={{ margin: '8px 0 4px 0', color: '#000000' }}>Heart Rate</h4>
                <p style={{ margin: 0, fontSize: '28px', fontWeight: 'bold', color: '#000000' }}>{heartRate > 0 ? `${heartRate} BPM` : '0 BPM'}</p>
                <span style={{ fontSize: '12px', color: '#64748b' }}>{heartRate > 100 ? '⚠️ Elevated' : heartRate < 60 && heartRate > 0 ? '⚠️ Low' : '✅ Normal'}</span>
              </div>
              <div style={{ ...cardStyle, borderTop: '4px solid #10b981' }}>
                <Flame color="#10b981" size={28} />
                <h4 style={{ margin: '8px 0 4px 0', color: '#000000' }}>Calories Burned</h4>
                <p style={{ margin: 0, fontSize: '28px', fontWeight: 'bold', color: '#000000' }}>{calories > 0 ? `${calories} kcal` : '0 kcal'}</p>
                <span style={{ fontSize: '12px', color: '#64748b' }}>{calories < 1500 ? '⚠️ Low intake' : '✅ On track'}</span>
              </div>
              {shouldShowPeriodTracker() && (
                <div style={{ ...cardStyle, borderTop: '4px solid #ec4899' }}>
                  <Calendar color="#ec4899" size={28} />
                  <h4 style={{ margin: '8px 0 4px 0', color: '#000000' }}>Period Tracker</h4>
                  <p style={{ margin: 0, fontSize: '28px', fontWeight: 'bold', color: '#000000' }}>{getTotalPeriodDays()} Days Marked</p>
                  <span style={{ fontSize: '12px', color: '#64748b' }}>{cycleHistory.length} total entries</span>
                </div>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '24px', marginBottom: '36px' }}>
              <div style={boxStyle}>
                <h3 style={{ margin: '0 0 20px 0', color: '#000000', fontSize: '22px' }}>✏️ Log Vitals</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
                  <div>
                    <label style={labelStyle}>Steps</label>
                    <input type="number" placeholder="8000" onKeyDown={(e) => { if (e.key === 'Enter') setSteps(Number((e.target as HTMLInputElement).value)) }} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Heart Rate (BPM)</label>
                    <input type="number" placeholder="75" onKeyDown={(e) => { if (e.key === 'Enter') setHeartRate(Number((e.target as HTMLInputElement).value)) }} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Calories</label>
                    <input type="number" placeholder="2000" onKeyDown={(e) => { if (e.key === 'Enter') setCalories(Number((e.target as HTMLInputElement).value)) }} style={inputStyle} />
                  </div>
                </div>
                <p style={{ color: '#94a3b8', fontSize: '14px', marginTop: '12px' }}>Press Enter to save values.</p>
              </div>

              <div style={boxStyle}>
                <h3 style={{ margin: '0 0 20px 0', color: '#000000', fontSize: '22px' }}>📊 Personalized Health Insights</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {userProfile?.allergies && (
                    <div style={{ padding: '12px', backgroundColor: '#fef2f2', borderRadius: '8px', border: '1px solid #ef4444' }}>
                      <span style={{ fontSize: '13px', color: '#dc2626', fontWeight: '600' }}>⚠️ Allergy Alert:</span>
                      <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#991b1b' }}>Allergies noted: {userProfile.allergies}</p>
                    </div>
                  )}
                  {userProfile?.healthConditions && (
                    <div style={{ padding: '12px', backgroundColor: '#fef3c7', borderRadius: '8px', border: '1px solid #f59e0b' }}>
                      <span style={{ fontSize: '13px', color: '#92400e', fontWeight: '600' }}>🏥 Health Conditions:</span>
                      <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#78350f' }}>Conditions: {userProfile.healthConditions}</p>
                    </div>
                  )}
                  {steps < getPersonalizedStepGoal() && (
                    <div style={{ padding: '12px', backgroundColor: '#fef3c7', borderRadius: '8px', border: '1px solid #f59e0b' }}>
                      <span style={{ fontSize: '13px', color: '#92400e', fontWeight: '600' }}>🚶 Activity Alert:</span>
                      <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#78350f' }}>Your step count is below your personalized goal of {getPersonalizedStepGoal().toLocaleString()}. Consider increasing activity to meet your {userProfile?.primaryObjectives || 'health'} goals.</p>
                    </div>
                  )}
                  {heartRate > 100 && (
                    <div style={{ padding: '12px', backgroundColor: '#fef2f2', borderRadius: '8px', border: '1px solid #ef4444' }}>
                      <span style={{ fontSize: '13px', color: '#dc2626', fontWeight: '600' }}>❤️ Heart Rate Alert:</span>
                      <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#991b1b' }}>Your heart rate is elevated. Consider resting and monitoring.</p>
                    </div>
                  )}
                  {shouldShowPeriodTracker() && getTotalPeriodDays() > 0 && (
                    <div style={{ padding: '12px', backgroundColor: '#fce7f3', borderRadius: '8px', border: '1px solid #ec4899' }}>
                      <span style={{ fontSize: '13px', color: '#be185d', fontWeight: '600' }}>🌸 Cycle Tracking:</span>
                      <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#9d174d' }}>You've logged {getTotalPeriodDays()} period days across all months. Continue tracking for better insights.</p>
                    </div>
                  )}
                  {appointments.length > 0 && (
                    <div style={{ padding: '12px', backgroundColor: '#dcfce7', borderRadius: '8px', border: '1px solid #10b981' }}>
                      <span style={{ fontSize: '13px', color: '#15803d', fontWeight: '600' }}>📅 Upcoming Appointments:</span>
                      <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#166534' }}>You have {appointments.length} appointment(s) scheduled. Stay organized!</p>
                    </div>
                  )}
                  {userProfile && steps >= getPersonalizedStepGoal() && heartRate >= 60 && heartRate <= 100 && !shouldShowPeriodTracker() && appointments.length === 0 && (
                    <div style={{ padding: '12px', backgroundColor: '#dcfce7', borderRadius: '8px', border: '1px solid #10b981' }}>
                      <span style={{ fontSize: '13px', color: '#15803d', fontWeight: '600' }}>✅ Health Status:</span>
                      <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#166534' }}>Great progress towards your {userProfile.primaryObjectives || 'health'} goals! Keep up the healthy habits.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'period' && (
          <div>
            {shouldShowPeriodTracker() ? (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px' }}>
                  <div>
                    <h1 style={{ margin: 0, fontSize: '32px', color: '#000000' }}>🌸 Advanced Period Tracker</h1>
                    <p style={{ margin: '6px 0 0 0', color: '#000000', fontSize: '18px' }}>Track your cycle with detailed symptoms and AI-powered insights</p>
                  </div>
                  <button 
                    onClick={() => setShowCycleInsights(!showCycleInsights)}
                    style={{
                      padding: '12px 20px',
                      borderRadius: '12px',
                      border: '1px solid #8b5cf6',
                      backgroundColor: showCycleInsights ? '#8b5cf6' : 'white',
                      color: showCycleInsights ? 'white' : '#8b5cf6',
                      fontWeight: '600',
                      cursor: 'pointer'
                    }}
                  >
                    {showCycleInsights ? 'Hide Insights' : 'Show Insights'}
                  </button>
                </div>

                {showCycleInsights && (
                  <div style={{ 
                    backgroundColor: '#fef3c7', 
                    border: '2px solid #f59e0b', 
                    padding: '20px', 
                    borderRadius: '16px', 
                    marginBottom: '24px' 
                  }}>
                    <h3 style={{ margin: '0 0 16px 0', color: '#92400e', fontSize: '20px' }}>📊 Cycle Insights</h3>
                    {generateCycleInsights().length > 0 ? (
                      <ul style={{ margin: 0, paddingLeft: '20px', color: '#78350f' }}>
                        {generateCycleInsights().map((insight, i) => (
                          <li key={i} style={{ marginBottom: '8px' }}>{insight}</li>
                        ))}
                      </ul>
                    ) : (
                      <p style={{ color: '#78350f', margin: 0 }}>Log more symptoms to see personalized insights</p>
                    )}
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '24px' }}>
                  <div style={boxStyle}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                      <button 
                        onClick={() => navigateMonth('prev')}
                        style={{
                          padding: '8px 16px',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          backgroundColor: 'white',
                          cursor: 'pointer',
                          fontWeight: '600'
                        }}
                      >
                        ← Previous
                      </button>
                      <h3 style={{ margin: 0, color: '#000000', fontSize: '22px' }}>
                        {getMonthName(currentMonth)} {currentYear}
                      </h3>
                      <button 
                        onClick={() => navigateMonth('next')}
                        style={{
                          padding: '8px 16px',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          backgroundColor: 'white',
                          cursor: 'pointer',
                          fontWeight: '600'
                        }}
                      >
                        Next →
                      </button>
                    </div>
                    
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '8px', marginBottom: '16px' }}>
                      {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                        <div key={day} style={{ textAlign: 'center', fontWeight: 'bold', color: '#64748b', fontSize: '12px' }}>
                          {day}
                        </div>
                      ))}
                    </div>
                    
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '8px', marginBottom: '20px' }}>
                      {/* Empty cells for days before the first day of the month */}
                      {Array.from({ length: getFirstDayOfMonth(currentMonth, currentYear) }).map((_, i) => (
                        <div key={`empty-${i}`} style={{ padding: '12px' }}></div>
                      ))}
                      
                      {/* Actual days of the month */}
                      {Array.from({ length: getDaysInMonth(currentMonth, currentYear) }, (_, i) => i + 1).map((day) => (
                        <button
                          key={day}
                          onClick={() => { togglePeriodDay(day); setSelectedDay(day); }}
                          style={{
                            padding: '12px',
                            borderRadius: '8px',
                            border: isPeriodDay(day) ? '1px solid #f43f5e' : isFertileWindow(day) ? '2px solid #f59e0b' : '1px solid #e2e8f0',
                            backgroundColor: isPeriodDay(day) ? '#f43f5e' : isFertileWindow(day) ? '#fef3c7' : '#ffffff',
                            color: isPeriodDay(day) ? 'white' : isFertileWindow(day) ? '#92400e' : '#1e293b',
                            fontWeight: 'bold',
                            cursor: 'pointer',
                            boxShadow: isPeriodDay(day) ? '0 4px 12px rgba(244, 63, 94, 0.3)' : isFertileWindow(day) ? '0 2px 8px rgba(245, 158, 11, 0.2)' : 'none',
                            fontSize: '14px'
                          }}
                        >
                          {day}
                        </button>
                      ))}
                    </div>
                    
                    <div style={{ display: 'flex', gap: '16px', fontSize: '14px', color: '#64748b', marginTop: '16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <div style={{ width: '16px', height: '16px', backgroundColor: '#f43f5e', borderRadius: '4px' }}></div>
                        <span>Period Flow ({(periodDays[getMonthKey(currentMonth, currentYear)] || []).length} days this month)</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <div style={{ width: '16px', height: '16px', backgroundColor: '#fef3c7', borderRadius: '4px', border: '2px solid #f59e0b' }}></div>
                        <span>Fertile Window (days 12-16)</span>
                      </div>
                    </div>
                  </div>

                  <div style={boxStyle}>
                    <h3 style={{ margin: '0 0 20px 0', color: '#000000', fontSize: '22px' }}>
                      {selectedDay !== null ? `📝 ${getMonthName(currentMonth)} ${selectedDay}, ${currentYear} Details` : 'Select a day to log details'}
                    </h3>
                    {selectedDay !== null ? (
                      <div>
                        <div style={{ marginBottom: '20px', padding: '16px', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                          <span style={{ fontSize: '15px', color: '#64748b' }}>Status:</span>
                          <p style={{ margin: '6px 0 0 0', fontWeight: 'bold', fontSize: '18px', color: isPeriodDay(selectedDay) ? '#be185d' : '#1e293b' }}>
                            {isPeriodDay(selectedDay) ? '🩸 Period Day' : '⚪ Regular Day'}
                          </p>
                          {getMonthSymptomLog()[selectedDay] && (
                            <p style={{ margin: '10px 0 0 0', fontSize: '15px', color: '#4c1d95', backgroundColor: '#f3e8ff', padding: '10px 14px', borderRadius: '8px' }}>
                              Current Note: "{getMonthSymptomLog()[selectedDay]?.notes || 'No notes'}"
                            </p>
                          )}
                        </div>

                        <div style={{ marginBottom: '16px' }}>
                          <label style={labelStyle}>Symptom Type</label>
                          <select 
                            value={symptomType} 
                            onChange={(e) => setSymptomType(e.target.value)}
                            style={inputStyle}
                          >
                            <option value="">Select symptom type...</option>
                            <option value="cramps">Cramps</option>
                            <option value="headache">Headache</option>
                            <option value="bloating">Bloating</option>
                            <option value="fatigue">Fatigue</option>
                            <option value="mood_changes">Mood Changes</option>
                            <option value="back_pain">Back Pain</option>
                            <option value="other">Other</option>
                          </select>
                        </div>

                        <div style={{ marginBottom: '16px' }}>
                          <label style={labelStyle}>Severity</label>
                          <div style={{ display: 'flex', gap: '12px' }}>
                            <button 
                              type="button"
                              onClick={() => setSymptomSeverity('mild')}
                              style={{
                                padding: '8px 16px',
                                borderRadius: '8px',
                                border: '1px solid #10b981',
                                backgroundColor: symptomSeverity === 'mild' ? '#10b981' : 'white',
                                color: symptomSeverity === 'mild' ? 'white' : '#10b981',
                                cursor: 'pointer',
                                fontWeight: '600'
                              }}
                            >
                              Mild
                            </button>
                            <button 
                              type="button"
                              onClick={() => setSymptomSeverity('moderate')}
                              style={{
                                padding: '8px 16px',
                                borderRadius: '8px',
                                border: '1px solid #f59e0b',
                                backgroundColor: symptomSeverity === 'moderate' ? '#f59e0b' : 'white',
                                color: symptomSeverity === 'moderate' ? 'white' : '#f59e0b',
                                cursor: 'pointer',
                                fontWeight: '600'
                              }}
                            >
                              Moderate
                            </button>
                            <button 
                              type="button"
                              onClick={() => setSymptomSeverity('severe')}
                              style={{
                                padding: '8px 16px',
                                borderRadius: '8px',
                                border: '1px solid #ef4444',
                                backgroundColor: symptomSeverity === 'severe' ? '#ef4444' : 'white',
                                color: symptomSeverity === 'severe' ? 'white' : '#ef4444',
                                cursor: 'pointer',
                                fontWeight: '600'
                              }}
                            >
                              Severe
                            </button>
                          </div>
                        </div>

                        <div style={{ marginBottom: '16px' }}>
                          <label style={labelStyle}>Detailed Notes</label>
                          <textarea
                            placeholder="Describe your symptoms in detail..."
                            value={currentSymptom}
                            onChange={(e) => setCurrentSymptom(e.target.value)}
                            style={{
                              ...inputStyle,
                              minHeight: '80px',
                              resize: 'vertical'
                            }}
                          />
                        </div>

                        <button onClick={handleSaveSymptom} style={primaryButtonStyle}>
                          Save Symptom Details
                        </button>
                      </div>
                    ) : (
                      <p style={{ color: '#94a3b8', fontSize: '16px' }}>Click any day on the calendar to log detailed symptoms and track patterns</p>
                    )}
                  </div>
                </div>

                <div style={{ ...boxStyle, marginTop: '24px' }}>
                  <h3 style={{ margin: '0 0 20px 0', color: '#000000', fontSize: '22px' }}>📜 All Cycle History</h3>
                  {cycleHistory.length === 0 ? (
                    <p style={{ color: '#94a3b8', fontSize: '16px' }}>No cycle history recorded yet. Start logging to see your patterns.</p>
                  ) : (
                    <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                      {cycleHistory.map((entry, index) => (
                        <div key={index} style={{ 
                          padding: '16px', 
                          backgroundColor: '#f8fafc', 
                          borderRadius: '12px', 
                          border: '1px solid #e2e8f0', 
                          marginBottom: '12px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}>
                          <div>
                            <p style={{ margin: '0 0 4px 0', fontWeight: 'bold', color: '#1e293b' }}>{entry.date}</p>
                            <p style={{ margin: 0, fontSize: '14px', color: '#64748b' }}>{entry.symptoms}</p>
                            {entry.notes && <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#475569' }}>Notes: {entry.notes}</p>}
                          </div>
                          <span style={{ 
                            padding: '4px 12px', 
                            borderRadius: '16px', 
                            fontSize: '12px', 
                            fontWeight: '600',
                            backgroundColor: entry.severity === 'severe' ? '#fef2f2' : entry.severity === 'moderate' ? '#fef3c7' : '#dcfce7',
                            color: entry.severity === 'severe' ? '#dc2626' : entry.severity === 'moderate' ? '#d97706' : '#15803d'
                          }}>
                            {entry.severity}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div style={{ 
                padding: '40px', 
                backgroundColor: '#fef3c7', 
                borderRadius: '16px', 
                border: '2px solid #f59e0b',
                textAlign: 'center'
              }}>
                <span style={{ fontSize: '48px', marginBottom: '16px', display: 'block' }}>🚫</span>
                <h2 style={{ margin: '0 0 12px 0', color: '#92400e', fontSize: '24px' }}>Period Tracker Not Available</h2>
                <p style={{ margin: 0, color: '#78350f', fontSize: '16px' }}>
                  Based on your profile information, the period tracker is not relevant to your health journey. 
                  Please focus on the other health tracking features available in your dashboard.
                </p>
                <button 
                  onClick={() => setActiveTab('dashboard')}
                  style={{
                    marginTop: '20px',
                    padding: '12px 24px',
                    borderRadius: '12px',
                    border: '1px solid #8b5cf6',
                    backgroundColor: '#8b5cf6',
                    color: 'white',
                    fontWeight: '600',
                    cursor: 'pointer'
                  }}
                >
                  Go to Dashboard Overview
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'calendar' && (
          <div>
            <div style={{ marginBottom: '28px' }}>
              <h1 style={{ margin: 0, fontSize: '32px', color: '#000000' }}>📅 Smart Appointment Schedule</h1>
              <p style={{ margin: '6px 0 0 0', color: '#000000', fontSize: '18px' }}>Manage appointments with health-based reminders and context</p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))', gap: '24px' }}>
              <div style={boxStyle}>
                <h3 style={{ margin: '0 0 20px 0', color: '#000000', fontSize: '22px' }}>Schedule New Appointment</h3>
                <form onSubmit={handleAddAppointment} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div>
                    <label style={labelStyle}>Appointment Title</label>
                    <input 
                      type="text" 
                      placeholder="e.g. Annual Checkup" 
                      value={apptTitle} 
                      onChange={(e) => setApptTitle(e.target.value)} 
                      style={inputStyle} 
                      required 
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Doctor Name</label>
                    <input 
                      type="text" 
                      placeholder="Dr. Smith" 
                      value={apptDoctorName} 
                      onChange={(e) => setApptDoctorName(e.target.value)} 
                      style={inputStyle} 
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Specialty</label>
                    <select 
                      value={apptSpecialty} 
                      onChange={(e) => setApptSpecialty(e.target.value)}
                      style={inputStyle}
                    >
                      <option value="">Select specialty...</option>
                      <option value="general_practice">General Practice</option>
                      <option value="cardiology">Cardiology</option>
                      <option value="dermatology">Dermatology</option>
                      <option value="gynecology">Gynecology</option>
                      <option value="orthopedics">Orthopedics</option>
                      <option value="neurology">Neurology</option>
                      <option value="pediatrics">Pediatrics</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label style={labelStyle}>Appointment Type</label>
                    <select 
                      value={apptType} 
                      onChange={(e) => setApptType(e.target.value)}
                      style={inputStyle}
                    >
                      <option value="checkup">Regular Checkup</option>
                      <option value="followup">Follow-up Visit</option>
                      <option value="consultation">Consultation</option>
                      <option value="procedure">Procedure</option>
                      <option value="emergency">Emergency</option>
                      <option value="screening">Screening Test</option>
                    </select>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <div>
                      <label style={labelStyle}>Date</label>
                      <input 
                        type="date" 
                        value={apptDate} 
                        onChange={(e) => setApptDate(e.target.value)} 
                        style={inputStyle} 
                        required 
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>Time</label>
                      <input 
                        type="time" 
                        value={apptTime} 
                        onChange={(e) => setApptTime(e.target.value)} 
                        style={inputStyle} 
                      />
                    </div>
                  </div>
                  <div>
                    <label style={labelStyle}>Notes</label>
                    <textarea
                      placeholder="Any specific concerns or preparation needed..."
                      value={apptNotes}
                      onChange={(e) => setApptNotes(e.target.value)}
                      style={{
                        ...inputStyle,
                        minHeight: '60px',
                        resize: 'vertical'
                      }}
                    />
                  </div>
                  <button type="submit" style={primaryButtonStyle}>Add Appointment</button>
                </form>
              </div>

              <div style={boxStyle}>
                <h3 style={{ margin: '0 0 20px 0', color: '#000000', fontSize: '22px' }}>Upcoming Appointments</h3>
                {appointments.length === 0 ? (
                  <p style={{ color: '#94a3b8', fontSize: '16px' }}>No appointments scheduled yet.</p>
                ) : (
                  <div style={{ maxHeight: '500px', overflowY: 'auto' }}>
                    {appointments.map((appt) => (
                      <div key={appt.id} style={{ 
                        padding: '20px', 
                        backgroundColor: '#f8fafc', 
                        borderRadius: '12px', 
                        border: '1px solid #e2e8f0', 
                        marginBottom: '16px',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease'
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                          <span style={{ fontWeight: 'bold', color: '#1e293b', fontSize: '18px' }}>{appt.title}</span>
                          <span style={{ 
                            padding: '4px 12px', 
                            borderRadius: '16px', 
                            fontSize: '12px', 
                            fontWeight: '600',
                            backgroundColor: appt.status === 'Scheduled' ? '#dcfce7' : '#fef3c7',
                            color: appt.status === 'Scheduled' ? '#15803d' : '#d97706'
                          }}>
                            {appt.status}
                          </span>
                        </div>
                        
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '12px' }}>
                          <div>
                            <span style={{ fontSize: '14px', color: '#64748b' }}>📅 Date:</span>
                            <span style={{ fontSize: '14px', color: '#1e293b', marginLeft: '8px' }}>{appt.date}</span>
                          </div>
                          <div>
                            <span style={{ fontSize: '14px', color: '#64748b' }}>⏰ Time:</span>
                            <span style={{ fontSize: '14px', color: '#1e293b', marginLeft: '8px' }}>{appt.time}</span>
                          </div>
                        </div>

                        {appt.doctorName && (
                          <div style={{ marginBottom: '8px' }}>
                            <span style={{ fontSize: '14px', color: '#64748b' }}>👨‍⚕️ Doctor:</span>
                            <span style={{ fontSize: '14px', color: '#1e293b', marginLeft: '8px' }}>{appt.doctorName}</span>
                          </div>
                        )}

                        {appt.specialty && (
                          <div style={{ marginBottom: '8px' }}>
                            <span style={{ fontSize: '14px', color: '#64748b' }}>🏥 Specialty:</span>
                            <span style={{ fontSize: '14px', color: '#1e293b', marginLeft: '8px' }}>{appt.specialty}</span>
                          </div>
                        )}

                        {appt.healthContext && (
                          <div style={{ 
                            marginTop: '12px', 
                            padding: '12px', 
                            backgroundColor: '#fef3c7', 
                            borderRadius: '8px', 
                            border: '1px solid #f59e0b' 
                          }}>
                            <span style={{ fontSize: '13px', color: '#92400e', fontWeight: '600' }}>⚡ Health Context:</span>
                            <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#78350f' }}>{appt.healthContext}</p>
                          </div>
                        )}

                        {appt.notes && (
                          <div style={{ marginTop: '8px' }}>
                            <span style={{ fontSize: '14px', color: '#64748b' }}>📝 Notes:</span>
                            <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#1e293b' }}>{appt.notes}</p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'vault' && (
          <div>
            <div style={{ marginBottom: '28px' }}>
              <h1 style={{ margin: 0, fontSize: '32px', color: '#000000' }}>📄 AI-Powered Medical Vault</h1>
              <p style={{ margin: '6px 0 0 0', color: '#000000', fontSize: '18px' }}>Secure document storage with AI analysis and signing workflow</p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))', gap: '24px' }}>
              <div style={boxStyle}>
                <h3 style={{ margin: '0 0 20px 0', color: '#000000', fontSize: '22px' }}>Upload New Document</h3>
                <form onSubmit={async (e) => {
                  e.preventDefault();
                  if (!docName) return;
                  
                  const analysis = await analyzeDocumentWithAI(docName, docType);
                  
                  setDocuments([
                    ...documents,
                    { 
                      id: Date.now(),
                      name: `${docName}.pdf`, 
                      date: new Date().toISOString().split('T')[0], 
                      type: docType,
                      status: 'pending_review',
                      analysis: analysis,
                      requiredActions: 'Review and sign if required'
                    }
                  ]);
                  setDocName('');
                  setDocType('insurance');
                }} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div>
                    <label style={labelStyle}>Document Name</label>
                    <input 
                      type="text" 
                      placeholder="e.g. Insurance Claim Form" 
                      value={docName} 
                      onChange={(e) => setDocName(e.target.value)} 
                      style={inputStyle} 
                      required 
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Document Type</label>
                    <select 
                      value={docType} 
                      onChange={(e) => setDocType(e.target.value)}
                      style={inputStyle}
                    >
                      <option value="insurance">Insurance Document</option>
                      <option value="medical">Medical Record</option>
                      <option value="prescription">Prescription</option>
                      <option value="lab_result">Lab Results</option>
                      <option value="consent">Consent Form</option>
                      <option value="billing">Billing Statement</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label style={labelStyle}>Upload File</label>
                    <div style={{
                      width: '100%',
                      padding: '20px',
                      borderRadius: '12px',
                      border: '2px dashed #cbd5e1',
                      backgroundColor: '#f8fafc',
                      textAlign: 'center',
                      cursor: 'pointer'
                    }}>
                      <span style={{ fontSize: '14px', color: '#64748b' }}>Click to upload PDF (Max 10MB)</span>
                    </div>
                  </div>
                  <button 
                    type="submit" 
                    disabled={analyzingDoc}
                    style={{
                      ...primaryButtonStyle,
                      opacity: analyzingDoc ? 0.5 : 1,
                      cursor: analyzingDoc ? 'not-allowed' : 'pointer'
                    }}
                  >
                    {analyzingDoc ? 'Analyzing with AI...' : 'Upload & Analyze'}
                  </button>
                </form>
              </div>

              <div style={boxStyle}>
                <h3 style={{ margin: '0 0 20px 0', color: '#000000', fontSize: '22px' }}>Document Status & Actions</h3>
                {documents.length === 0 ? (
                  <p style={{ color: '#94a3b8', fontSize: '16px' }}>No documents uploaded yet.</p>
                ) : (
                  <div style={{ maxHeight: '500px', overflowY: 'auto' }}>
                    {documents.map((doc) => (
                      <div key={doc.id} style={{ 
                        padding: '20px', 
                        backgroundColor: '#f8fafc', 
                        borderRadius: '12px', 
                        border: '1px solid #e2e8f0', 
                        marginBottom: '16px'
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                          <div>
                            <p style={{ margin: '0 0 4px 0', fontWeight: 'bold', color: '#1e293b', fontSize: '16px' }}>📄 {doc.name}</p>
                            <span style={{ fontSize: '12px', color: '#64748b' }}>Added: {doc.date}</span>
                          </div>
                          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                            <span style={{ 
                              padding: '4px 12px', 
                              borderRadius: '16px', 
                              fontSize: '11px', 
                              fontWeight: '600',
                              backgroundColor: doc.status === 'signed' ? '#dcfce7' : doc.status === 'pending_review' ? '#fef3c7' : '#fef2f2',
                              color: doc.status === 'signed' ? '#15803d' : doc.status === 'pending_review' ? '#d97706' : '#dc2626'
                            }}>
                              {doc.status.replace('_', ' ').toUpperCase()}
                            </span>
                            <span style={{ 
                              padding: '4px 12px', 
                              borderRadius: '16px', 
                              fontSize: '11px', 
                              fontWeight: '600',
                              backgroundColor: '#e0e7ff',
                              color: '#4338ca'
                            }}>
                              {doc.type}
                            </span>
                          </div>
                        </div>

                        {doc.analysis && (
                          <div style={{ 
                            marginTop: '12px', 
                            padding: '12px', 
                            backgroundColor: '#f0f9ff', 
                            borderRadius: '8px', 
                            border: '1px solid #0ea5e9' 
                          }}>
                            <span style={{ fontSize: '13px', color: '#0369a1', fontWeight: '600' }}>🤖 AI Analysis:</span>
                            <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#0c4a6e', lineHeight: '1.4' }}>{doc.analysis}</p>
                          </div>
                        )}

                        {doc.requiredActions && (
                          <div style={{ 
                            marginTop: '8px', 
                            padding: '10px', 
                            backgroundColor: '#fef3c7', 
                            borderRadius: '8px', 
                            border: '1px solid #f59e0b' 
                          }}>
                            <span style={{ fontSize: '12px', color: '#92400e', fontWeight: '600' }}>⚡ Required Actions:</span>
                            <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#78350f' }}>{doc.requiredActions}</p>
                          </div>
                        )}

                        <div style={{ marginTop: '12px', display: 'flex', gap: '8px' }}>
                          <button 
                            onClick={() => {
                              setDocuments(documents.map(d => 
                                d.id === doc.id ? { ...d, status: 'signed' } : d
                              ));
                            }}
                            disabled={doc.status === 'signed'}
                            style={{
                              padding: '8px 16px',
                              borderRadius: '8px',
                              border: '1px solid #10b981',
                              backgroundColor: doc.status === 'signed' ? '#10b981' : 'white',
                              color: doc.status === 'signed' ? 'white' : '#10b981',
                              cursor: doc.status === 'signed' ? 'default' : 'pointer',
                              fontWeight: '600',
                              fontSize: '13px'
                            }}
                          >
                            {doc.status === 'signed' ? '✓ Signed' : 'Mark as Signed'}
                          </button>
                          <button 
                            style={{
                              padding: '8px 16px',
                              borderRadius: '8px',
                              border: '1px solid #3b82f6',
                              backgroundColor: 'white',
                              color: '#3b82f6',
                              cursor: 'pointer',
                              fontWeight: '600',
                              fontSize: '13px'
                            }}
                          >
                            Download
                          </button>
                          <button 
                            onClick={() => {
                              setDocuments(documents.filter(d => d.id !== doc.id));
                            }}
                            style={{
                              padding: '8px 16px',
                              borderRadius: '8px',
                              border: '1px solid #ef4444',
                              backgroundColor: 'white',
                              color: '#ef4444',
                              cursor: 'pointer',
                              fontWeight: '600',
                              fontSize: '13px'
                            }}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'chat' && (
          <div style={{ ...boxStyle, height: '500px', display: 'flex', flexDirection: 'column' }}>
            <h2>💬 AI Chatbot</h2>
            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {chatMessages.map((msg, i) => (
                <div key={i} style={{
                  alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                  backgroundColor: msg.sender === 'user' ? '#8b5cf6' : '#f1f5f9',
                  color: msg.sender === 'user' ? 'white' : '#0f172a',
                  padding: '12px 18px',
                  borderRadius: '12px',
                  maxWidth: '70%'
                }}>
                  {msg.text}
                </div>
              ))}
            </div>
            <form onSubmit={handleSendMessage} style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
              <input type="text" placeholder="Ask a health question..." value={userQuery} onChange={(e) => setUserQuery(e.target.value)} style={inputStyle} />
              <button type="submit" style={primaryButtonStyle}>Send</button>
            </form>
          </div>
        )}

      </main>
    </div>
  );
}

function getTabStyle(isActive: boolean): React.CSSProperties {
  return {
    padding: '10px 18px',
    borderRadius: '10px',
    border: 'none',
    backgroundColor: isActive ? '#8b5cf6' : 'transparent',
    color: isActive ? 'white' : '#000000',
    fontWeight: '600',
    cursor: 'pointer'
  };
}

const boxStyle: React.CSSProperties = {
  backgroundColor: '#ffffff',
  padding: '24px',
  borderRadius: '16px',
  border: '1px solid #e2e8f0'
};

const cardStyle: React.CSSProperties = {
  backgroundColor: '#ffffff',
  padding: '20px',
  borderRadius: '16px',
  border: '1px solid #e2e8f0',
  color: '#000000'
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: '14px',
  fontWeight: '600',
  color: '#000000',
  marginBottom: '6px'
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '12px 16px',
  borderRadius: '10px',
  border: '1px solid #cbd5e1',
  boxSizing: 'border-box',
  color: '#000000'
};

const primaryButtonStyle: React.CSSProperties = {
  backgroundColor: '#8b5cf6',
  color: 'white',
  border: 'none',
  padding: '12px 20px',
  borderRadius: '10px',
  fontWeight: '600',
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  gap: '8px'
};