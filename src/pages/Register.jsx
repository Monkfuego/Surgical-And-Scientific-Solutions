import React from 'react';
import { useState } from 'react';
import { UserPlus, Mail, Lock, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import AuthLayout from '@/components/AuthLayout';
import GoogleIcon from '@/components/GoogleIcon';
import { toast } from '@/components/ui/use-toast';
import { safeReturnTo } from '@/lib/authReturnTo';
import { setSessionUser } from '@/lib/AuthContext';
import { authAPI } from '@/admin/api';

export default function Register() {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showOtp, setShowOtp] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const googleButtonRef = React.useRef(null);
  const googleConfigured = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);

  const handleGoogleCredential = React.useCallback(async (response) => {
    setError('');
    setLoading(true);
    try {
      const result = await authAPI.google(response.credential);
      if (!result?.data?.user || !result?.data?.token) throw new Error('Google sign-in failed');
      setSessionUser({ ...result.data.user, token: result.data.token });
      window.location.href = safeReturnTo();
    } catch (err) {
      setError(err.message || 'Google sign-in failed');
    } finally {
      setLoading(false);
    }

  }, []);

  React.useEffect(() => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (!clientId || !googleButtonRef.current) return undefined;
    const render = () => {
      if (!window.google?.accounts?.id || !googleButtonRef.current) return;
      window.google.accounts.id.initialize({ client_id: clientId, callback: handleGoogleCredential });
      window.google.accounts.id.renderButton(googleButtonRef.current, { theme: 'outline', size: 'large', width: 360 });
    };
    if (window.google?.accounts?.id) {
      render();
      return undefined;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = render;
    document.head.appendChild(script);
    return () => script.remove();
  }, [handleGoogleCredential]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (password.length < 8) {
      setError('Choose a password with at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('The passwords do not match. Please check them and try again.');
      return;
    }
    setLoading(true);
    try {
      const response = await authAPI.register({ name: name.trim(), email: email.trim(), password });
      if (!response?.data?.email) throw new Error('Registration failed');
      setShowOtp(true);
    } catch (err) {
      setError(getFriendlyAuthError(err, 'We could not create your account. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    setError('');
    setLoading(true);
    try {
      if (otpCode.trim().length < 6) {
        throw new Error('Invalid verification code');
      }
      const response = await authAPI.verifyEmail(email.trim(), otpCode.trim());
      if (!response?.data?.user || !response?.data?.token) throw new Error('Email verification failed');
      setSessionUser({ ...response.data.user, token: response.data.token });
      window.location.href = safeReturnTo();
    } catch (err) {
      setError(getFriendlyAuthError(err, 'That code could not be verified. Please check it and try again.'));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError('');
    setLoading(true);
    try {
      const response = await authAPI.resendVerification(email.trim());
      toast({ title: 'New code sent', description: response?.message || 'Check your inbox for a new verification code.' });
    } catch (err) {
      setError(getFriendlyAuthError(err, 'We could not resend the code. Please try again shortly.'));
    } finally {
      setLoading(false);
    }
  };

  if (showOtp) {
    return (
      <AuthLayout icon={Mail} title="Verify your email" subtitle={`We sent a code to ${email}`}>
        {error && <div className="mb-4 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">{error}</div>}
        <div className="flex justify-center mb-6">
          <InputOTP maxLength={6} value={otpCode} onChange={setOtpCode} autoFocus autoComplete="one-time-code">
            <InputOTPGroup>
              <InputOTPSlot index={0} />
              <InputOTPSlot index={1} />
              <InputOTPSlot index={2} />
              <InputOTPSlot index={3} />
              <InputOTPSlot index={4} />
              <InputOTPSlot index={5} />
            </InputOTPGroup>
          </InputOTP>
        </div>
        <Button className="w-full h-12 font-medium" onClick={handleVerify} disabled={loading || otpCode.length < 6}>
          {loading ? (<><Loader2 className="w-4 h-4 mr-2 animate-spin" />Verifying...</>) : ('Verify')}
        </Button>
        <p className="text-center text-sm text-muted-foreground mt-4">Didn't receive the code? <button type="button" onClick={handleResend} className="text-primary font-medium hover:underline">Resend</button></p>
      </AuthLayout>
    );
  }

  function getFriendlyAuthError(error, fallback) {
    const message = String(error?.message || '');
    if (/already registered|already exists/i.test(message)) return 'An account with this email already exists. Try logging in instead.';
    if (/verification email|send.*email|email service/i.test(message)) return 'We could not send the verification email. Check the email address and try again shortly.';
    if (/invalid email/i.test(message)) return 'Please enter a valid email address.';
    if (/network|failed to fetch|fetch/i.test(message)) return 'We could not reach the server. Please check your connection and try again.';
    if (/invalid or expired/i.test(message)) return 'That code is invalid or expired. Request a new code and try again.';
    return fallback;
  }

  return (
    <AuthLayout
      icon={UserPlus}
      title="Create your account"
      subtitle="Sign up to get started"
      footer={
        <>
          Already have an account?{' '}
          <Link to={'/login' + (safeReturnTo() !== '/' ? '?returnTo=' + encodeURIComponent(safeReturnTo()) : '')} className="text-primary font-medium hover:underline">
            Log in
          </Link>
        </>
      }
    >
      {googleConfigured ? (
        <div ref={googleButtonRef} className="mb-6 flex min-h-10 justify-center" />
      ) : (
        <Button type="button" variant="outline" className="mb-6 h-12 w-full text-sm font-medium" onClick={() => setError('Google sign-in is not configured. Add VITE_GOOGLE_CLIENT_ID to the frontend .env file and restart Vite.')}>
          <GoogleIcon className="mr-2 h-5 w-5" />
          Continue with Google
        </Button>
      )}

      <div className="relative mb-6">
        <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border" /></div>
        <div className="relative flex justify-center text-xs uppercase"><span className="bg-card px-3 text-muted-foreground">or</span></div>
      </div>

      {error && <div className="mb-4 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="name">Full name</Label>
          <Input id="name" type="text" autoComplete="name" placeholder="Your full name" value={name} onChange={(e) => setName(e.target.value)} className="h-12" required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
            <Input id="email" type="email" autoComplete="email" autoFocus placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className="pl-10 h-12" required />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
            <Input id="password" type="password" autoComplete="new-password" placeholder="At least 8 characters" value={password} onChange={(e) => setPassword(e.target.value)} className="pl-10 h-12" minLength={8} required />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="confirm">Confirm Password</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
            <Input id="confirm" type="password" autoComplete="new-password" placeholder="••••••••" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="pl-10 h-12" required />
          </div>
        </div>

        <Button type="submit" className="w-full h-12 font-medium" disabled={loading}>
          {loading ? (<><Loader2 className="w-4 h-4 mr-2 animate-spin" />Creating account...</>) : ('Create account')}
        </Button>
      </form>
    </AuthLayout>
  );
}
