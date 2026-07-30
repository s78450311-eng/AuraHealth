'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabase';

export default function LoginPage() {
  const router = useRouter();
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [loading, setLoading] = useState(false);

  // Additional signup fields
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [allergies, setAllergies] = useState('');
  const [healthConditions, setHealthConditions] = useState('');
  const [primaryObjectives, setPrimaryObjectives] = useState('');
  const [gender, setGender] = useState('');
  const [activityLevel, setActivityLevel] = useState('');
  const [birthAssignedGender, setBirthAssignedGender] = useState('');

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setLoading(true);

    try {
      console.log('Attempting authentication...', { email, isSignUp });

      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({ 
          email, 
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/dashboard`
          }
        });
        console.log('Sign up result:', { data, error });
        if (error) throw error;
        
        // Store user profile data in localStorage
        const userProfile = {
          firstName,
          lastName,
          dateOfBirth,
          weight,
          height,
          phoneNumber,
          allergies,
          healthConditions,
          primaryObjectives,
          gender,
          activityLevel,
          birthAssignedGender: gender === 'other' ? birthAssignedGender : null
        };
        localStorage.setItem('userProfile', JSON.stringify(userProfile));
        
        if (data.user && !data.session) {
          alert('Account created! Please check your email to confirm your account, then log in.');
        } else {
          alert('Account created successfully! You can now log in.');
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        console.log('Sign in result:', { data, error });
        if (error) throw error;
        
        // Check if we have a session
        const { data: { session } } = await supabase.auth.getSession();
        console.log('Session after login:', session);

        if (session) {
          console.log('Login successful, redirecting to dashboard');
          // Use router.push instead of window.location for better Next.js handling
          router.push('/dashboard');
          router.refresh();
        } else {
          throw new Error('Login successful but no session created');
        }
      }
    } catch (err: any) {
      console.error('Authentication error:', err);
      setErrorMessage(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #a855f7 0%, #ec4899 100%)',
      fontFamily: 'system-ui, sans-serif'
    }}>
      <div style={{
        backgroundColor: '#ffffff',
        padding: '40px',
        borderRadius: '24px',
        width: '100%',
        maxWidth: '500px',
        maxHeight: '90vh',
        overflowY: 'auto',
        boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)'
      }}>
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <h1 style={{ fontSize: '32px', fontWeight: 'bold', color: '#000000', margin: 0 }}>Aura Health</h1>
          <p style={{ color: '#000000', fontSize: '15px', marginTop: '6px' }}>
            {isSignUp ? 'Create a new account' : 'Welcome back'}
          </p>
          {!isSignUp && (
            <p style={{ color: '#64748b', fontSize: '13px', marginTop: '8px' }}>
              Don't have an account? <span style={{ color: '#8b5cf6', cursor: 'pointer', fontWeight: '600' }} onClick={() => setIsSignUp(true)}>Sign up</span>
            </p>
          )}
        </div>

        {errorMessage && (
          <div style={{
            backgroundColor: '#fef2f2',
            border: '1px solid #fca5a5',
            color: '#991b1b',
            padding: '12px 16px',
            borderRadius: '12px',
            fontSize: '14px',
            marginBottom: '20px'
          }}>
            {errorMessage}
            {errorMessage.includes('Invalid login credentials') && (
              <div style={{ marginTop: '8px', fontSize: '13px', color: '#7f1d1d' }}>
                Please check your email and password, or <span style={{ cursor: 'pointer', textDecoration: 'underline' }} onClick={() => setIsSignUp(true)}>create a new account</span>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleAuth} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#000000', marginBottom: '6px' }}>Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              style={{
                width: '100%',
                padding: '12px 16px',
                borderRadius: '12px',
                border: '1px solid #cbd5e1',
                fontSize: '15px',
                boxSizing: 'border-box',
                color: '#000000'
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#000000', marginBottom: '6px' }}>Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              style={{
                width: '100%',
                padding: '12px 16px',
                borderRadius: '12px',
                border: '1px solid #cbd5e1',
                fontSize: '15px',
                boxSizing: 'border-box',
                color: '#000000'
              }}
            />
          </div>

          {isSignUp && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#000000', marginBottom: '6px' }}>First Name</label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="John"
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      borderRadius: '12px',
                      border: '1px solid #cbd5e1',
                      fontSize: '15px',
                      boxSizing: 'border-box',
                      color: '#000000'
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#000000', marginBottom: '6px' }}>Last Name</label>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Doe"
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      borderRadius: '12px',
                      border: '1px solid #cbd5e1',
                      fontSize: '15px',
                      boxSizing: 'border-box',
                      color: '#000000'
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#000000', marginBottom: '6px' }}>Date of Birth</label>
                <input
                  type="date"
                  required
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    borderRadius: '12px',
                    border: '1px solid #cbd5e1',
                    fontSize: '15px',
                    boxSizing: 'border-box',
                    color: '#000000'
                  }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#000000', marginBottom: '6px' }}>Weight (lbs)</label>
                  <input
                    type="number"
                    required
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    placeholder="150"
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      borderRadius: '12px',
                      border: '1px solid #cbd5e1',
                      fontSize: '15px',
                      boxSizing: 'border-box',
                      color: '#000000'
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#000000', marginBottom: '6px' }}>Height (inches)</label>
                  <input
                    type="number"
                    required
                    value={height}
                    onChange={(e) => setHeight(e.target.value)}
                    placeholder="70"
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      borderRadius: '12px',
                      border: '1px solid #cbd5e1',
                      fontSize: '15px',
                      boxSizing: 'border-box',
                      color: '#000000'
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#000000', marginBottom: '6px' }}>Phone Number</label>
                <input
                  type="tel"
                  required
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="+1 234 567 8900"
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    borderRadius: '12px',
                    border: '1px solid #cbd5e1',
                    fontSize: '15px',
                    boxSizing: 'border-box',
                    color: '#000000'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#000000', marginBottom: '6px' }}>Gender</label>
                <select
                  required
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    borderRadius: '12px',
                    border: '1px solid #cbd5e1',
                    fontSize: '15px',
                    boxSizing: 'border-box',
                    color: '#000000'
                  }}
                >
                  <option value="">Select gender...</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>

              {gender === 'other' && (
                <div>
                  <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#000000', marginBottom: '6px' }}>Birth Assigned Gender</label>
                  <select
                    required
                    value={birthAssignedGender}
                    onChange={(e) => setBirthAssignedGender(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      borderRadius: '12px',
                      border: '1px solid #cbd5e1',
                      fontSize: '15px',
                      boxSizing: 'border-box',
                      color: '#000000'
                    }}
                  >
                    <option value="">Select birth assigned gender...</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </select>
                </div>
              )}

              <div>
                <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#000000', marginBottom: '6px' }}>Activity Level</label>
                <select
                  required
                  value={activityLevel}
                  onChange={(e) => setActivityLevel(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    borderRadius: '12px',
                    border: '1px solid #cbd5e1',
                    fontSize: '15px',
                    boxSizing: 'border-box',
                    color: '#000000'
                  }}
                >
                  <option value="">Select activity level...</option>
                  <option value="sedentary">Sedentary (little to no exercise)</option>
                  <option value="light">Light (1-3 days/week)</option>
                  <option value="moderate">Moderate (3-5 days/week)</option>
                  <option value="active">Active (6-7 days/week)</option>
                  <option value="very_active">Very Active (intense daily)</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#000000', marginBottom: '6px' }}>Allergies</label>
                <input
                  type="text"
                  value={allergies}
                  onChange={(e) => setAllergies(e.target.value)}
                  placeholder="None or list (e.g. peanuts, penicillin)"
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    borderRadius: '12px',
                    border: '1px solid #cbd5e1',
                    fontSize: '15px',
                    boxSizing: 'border-box',
                    color: '#000000'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#000000', marginBottom: '6px' }}>Existing Health Conditions</label>
                <input
                  type="text"
                  value={healthConditions}
                  onChange={(e) => setHealthConditions(e.target.value)}
                  placeholder="None or list (e.g. diabetes, asthma)"
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    borderRadius: '12px',
                    border: '1px solid #cbd5e1',
                    fontSize: '15px',
                    boxSizing: 'border-box',
                    color: '#000000'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#000000', marginBottom: '6px' }}>Primary Health Objectives</label>
                <input
                  type="text"
                  required
                  value={primaryObjectives}
                  onChange={(e) => setPrimaryObjectives(e.target.value)}
                  placeholder="e.g. weight loss, muscle gain, general wellness"
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    borderRadius: '12px',
                    border: '1px solid #cbd5e1',
                    fontSize: '15px',
                    boxSizing: 'border-box',
                    color: '#000000'
                  }}
                />
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              backgroundColor: '#a855f7',
              color: 'white',
              border: 'none',
              padding: '14px',
              borderRadius: '12px',
              fontSize: '16px',
              fontWeight: '600',
              cursor: 'pointer',
              marginTop: '10px'
            }}
          >
            {loading ? 'Processing...' : isSignUp ? 'Create Account' : 'Sign In'}
          </button>
        </form>

        <div style={{ marginTop: '24px', textAlign: 'center' }}>
          <button
            onClick={() => { setIsSignUp(!isSignUp); setErrorMessage(''); }}
            style={{ background: 'none', border: 'none', color: '#a855f7', fontWeight: '600', cursor: 'pointer', fontSize: '14px' }}
          >
            {isSignUp ? 'Already have an account? Sign In' : "Don't have an account? Sign Up"}
          </button>
        </div>
      </div>
    </div>
  );
}