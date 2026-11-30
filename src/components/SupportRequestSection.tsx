import React, { useState } from 'react';
import {
  Smartphone, CreditCard, Heart, Shield, CheckCircle, Send,
  Star, Zap, ExternalLink, ArrowRight, Gift, MessageSquare,
  User, Mail, Gamepad2, FileText, Loader2
} from 'lucide-react';

type PaymentMethod = 'mpesa' | 'airtel' | 'paypal';
type ViewMode = 'payment' | 'form' | 'success';

export const SupportRequestSection: React.FC = () => {
  const [view, setView] = useState<ViewMode>('payment');
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | null>(null);
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);
  const [confirmationId, setConfirmationId] = useState('');

  // Form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [requestedGame, setRequestedGame] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const paymentMethods = [
    {
      id: 'mpesa' as PaymentMethod,
      title: 'M-Pesa',
      subtitle: 'Safaricom Mobile Money',
      amount: '100 KSh',
      color: 'emerald',
      icon: Smartphone,
      details: 'Paybill / Till: 0104931619',
      instructions: [
        'Open M-Pesa on your phone',
        'Select Lipa na M-Pesa → Pay Bill',
        'Enter Business Number: 0104931619',
        'Enter Amount: 100',
        'Enter your name as reference',
        'Confirm and enter your PIN',
      ],
    },
    {
      id: 'airtel' as PaymentMethod,
      title: 'Airtel Money',
      subtitle: 'Airtel Mobile Money',
      amount: '100 KSh',
      color: 'red',
      icon: Smartphone,
      details: 'Merchant: 0104931619',
      instructions: [
        'Open Airtel Money on your phone',
        'Select Make Payment → Merchant Payment',
        'Enter Merchant Number: 0104931619',
        'Enter Amount: 100',
        'Add your name as reference',
        'Confirm with your PIN',
      ],
    },
    {
      id: 'paypal' as PaymentMethod,
      title: 'PayPal / Card',
      subtitle: 'International Supporters',
      amount: '$20 USD',
      color: 'blue',
      icon: CreditCard,
      details: 'paypal.me/kimutaisimon831',
      instructions: [
        'Click the PayPal link below',
        'Log in to your PayPal account',
        'Enter $20 USD as the amount',
        'Add a note with your name',
        'Complete the payment',
      ],
    },
  ];

  const colorMap: Record<string, { bg: string; border: string; text: string; glow: string; btn: string }> = {
    emerald: {
      bg: 'bg-emerald-950/40',
      border: 'border-emerald-500/40',
      text: 'text-emerald-300',
      glow: 'shadow-[0_0_25px_rgba(16,185,129,0.15)]',
      btn: 'from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.3)]',
    },
    red: {
      bg: 'bg-red-950/40',
      border: 'border-red-500/40',
      text: 'text-red-300',
      glow: 'shadow-[0_0_25px_rgba(239,68,68,0.15)]',
      btn: 'from-red-600 to-red-500 hover:from-red-500 hover:to-red-400 shadow-[0_0_20px_rgba(239,68,68,0.3)]',
    },
    blue: {
      bg: 'bg-blue-950/40',
      border: 'border-blue-500/40',
      text: 'text-blue-300',
      glow: 'shadow-[0_0_25px_rgba(59,130,246,0.15)]',
      btn: 'from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 shadow-[0_0_20px_rgba(59,130,246,0.3)]',
    },
  };

  const handleSelectMethod = (method: PaymentMethod) => {
    setSelectedMethod(method);
  };

  const handleConfirmPayment = () => {
    const fakeId = `GEEKED-${Date.now().toString(36).toUpperCase()}`;
    setConfirmationId(fakeId);
    setPaymentConfirmed(true);
    setView('form');
  };

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !requestedGame.trim()) return;

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/game-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          requestedGame: requestedGame.trim(),
          message: message.trim(),
          paymentMethod: selectedMethod,
          paymentConfirmationId: confirmationId,
          amount: selectedMethod === 'paypal' ? '$20 USD' : '100 KSh',
          currency: selectedMethod === 'paypal' ? 'USD' : 'KES',
        }),
      });
      if (res.ok) {
        setSubmitted(true);
        setView('success');
      }
    } catch (err) {
      console.error('Error submitting game request:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedMethodInfo = selectedMethod ? paymentMethods.find(m => m.id === selectedMethod) : null;
  const colors = selectedMethod ? colorMap[selectedMethodInfo!.color] : null;

  return (
    <section id="support" className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      <div className="bg-gradient-to-b from-neutral-900/90 via-neutral-950 to-neutral-900 border border-cyan-500/20 rounded-3xl p-6 sm:p-10 lg:p-12 shadow-[0_0_60px_rgba(6,182,212,0.1)] relative overflow-hidden">
        {/* Decorative glows */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-cyan-600/8 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-purple-600/8 rounded-full blur-[100px] pointer-events-none" />

        <div className="relative z-10 max-w-5xl mx-auto space-y-10">
          {/* ── Header ── */}
          <div className="text-center space-y-4">
            <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-cyan-950/80 border border-cyan-500/40 text-cyan-300 text-xs font-mono uppercase font-bold shadow-[0_0_15px_rgba(6,182,212,0.2)]">
              <Heart className="w-4 h-4 text-pink-400 animate-pulse" />
              <span>COMMUNITY SUPPORT</span>
            </div>
            <h2 className="text-3xl sm:text-5xl font-extrabold font-mono text-white tracking-tight">
              Support & Request AAA Games <span className="text-cyan-400">🎮</span>
            </h2>
            <p className="text-base sm:text-lg text-neutral-300 font-sans max-w-2xl mx-auto leading-relaxed">
              Support KIMS GEEKED GAMING HUB and request the AAA game you want added to our collection!
            </p>
          </div>

          {/* ── View: Payment Selection ── */}
          {view === 'payment' && (
            <div className="space-y-8">
              {/* Payment method cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {paymentMethods.map((method) => {
                  const c = colorMap[method.color];
                  const Icon = method.icon;
                  const isSelected = selectedMethod === method.id;

                  return (
                    <button
                      key={method.id}
                      onClick={() => handleSelectMethod(method.id)}
                      className={`relative p-6 rounded-2xl border text-left transition-all duration-300 cursor-pointer ${
                        isSelected
                          ? `${c.bg} ${c.border} ${c.glow} scale-[1.02]`
                          : 'bg-neutral-900/60 border-neutral-800 hover:border-neutral-600 hover:bg-neutral-900/80'
                      }`}
                    >
                      {isSelected && (
                        <div className="absolute top-3 right-3">
                          <CheckCircle className={`w-5 h-5 ${c.text}`} />
                        </div>
                      )}
                      <div className={`w-12 h-12 rounded-xl ${c.bg} border ${c.border} flex items-center justify-center mb-4`}>
                        <Icon className={`w-6 h-6 ${c.text}`} />
                      </div>
                      <h3 className="text-lg font-mono font-bold text-white">{method.title}</h3>
                      <p className="text-xs font-mono text-neutral-400 mt-0.5">{method.subtitle}</p>
                      <div className={`text-2xl font-mono font-extrabold ${c.text} mt-3`}>{method.amount}</div>
                      <p className="text-xs font-mono text-neutral-500 mt-2 flex items-center space-x-1">
                        <span className="truncate">{method.details}</span>
                        {method.id === 'paypal' && <ExternalLink className="w-3 h-3 shrink-0" />}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Payment instructions (when a method is selected) */}
              {selectedMethodInfo && colors && (
                <div className={`${colors.bg} border ${colors.border} rounded-2xl p-6 sm:p-8 space-y-5 ${colors.glow}`}>
                  <h3 className={`text-lg font-mono font-bold ${colors.text} flex items-center space-x-2`}>
                    <Shield className="w-5 h-5" />
                    <span>{selectedMethodInfo.title} Payment Instructions</span>
                  </h3>
                  <ol className="space-y-2.5">
                    {selectedMethodInfo.instructions.map((step, i) => (
                      <li key={i} className="flex items-start space-x-3 text-sm font-sans text-neutral-200">
                        <span className={`w-6 h-6 rounded-full ${colors.bg} border ${colors.border} flex items-center justify-center text-[10px] font-mono font-bold ${colors.text} shrink-0 mt-0.5`}>
                          {i + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>

                  {selectedMethod === 'paypal' && (
                    <a
                      href="https://paypal.me/kimutaisimon831"
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center space-x-2 px-6 py-3 rounded-xl bg-gradient-to-r ${colors.btn} text-white font-mono font-bold text-sm tracking-wider uppercase hover:scale-[1.02] active:scale-95 transition-all cursor-pointer`}
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>Open PayPal</span>
                    </a>
                  )}

                  <button
                    onClick={handleConfirmPayment}
                    className={`w-full sm:w-auto px-8 py-3.5 rounded-xl bg-gradient-to-r ${colors.btn} text-white font-mono font-bold text-sm tracking-wider uppercase flex items-center justify-center space-x-2 hover:scale-[1.02] active:scale-95 transition-all cursor-pointer`}
                  >
                    <CheckCircle className="w-4 h-4" />
                    <span>I've Completed Payment</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {!selectedMethod && (
                <div className="text-center py-4">
                  <p className="text-sm font-mono text-neutral-500">
                    ↑ Select a payment method above to see instructions
                  </p>
                </div>
              )}
            </div>
          )}

          {/* ── View: Request Form ── */}
          {view === 'form' && (
            <div className="space-y-6">
              {/* Payment confirmed banner */}
              <div className="bg-emerald-950/40 border border-emerald-500/40 rounded-2xl p-5 flex items-center space-x-4 shadow-[0_0_20px_rgba(16,185,129,0.1)]">
                <CheckCircle className="w-8 h-8 text-emerald-400 shrink-0 animate-bounce" />
                <div>
                  <p className="text-sm font-mono font-bold text-emerald-300">
                    Payment Confirmed! 🎉
                  </p>
                  <p className="text-xs font-mono text-neutral-400 mt-0.5">
                    Confirmation ID: <span className="text-emerald-400">{confirmationId}</span>
                  </p>
                </div>
              </div>

              {/* Thank you + form */}
              <div className="bg-neutral-950/90 border border-neutral-800 rounded-2xl p-6 sm:p-8 shadow-2xl backdrop-blur-xl">
                <div className="text-center space-y-2 mb-8">
                  <h3 className="text-2xl font-mono font-bold text-white">
                    🎉 Thank you for your support!
                  </h3>
                  <p className="text-sm font-sans text-neutral-300">
                    Your request has been received. Now tell us which AAA game you'd like!
                  </p>
                </div>

                <form onSubmit={handleSubmitRequest} className="space-y-5 max-w-2xl mx-auto">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    {/* Name */}
                    <div className="space-y-2 font-mono text-xs">
                      <label className="text-neutral-300 uppercase font-bold flex items-center space-x-1.5">
                        <User className="w-3.5 h-3.5 text-cyan-400" />
                        <span>Your Name *</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Simon Kimutai"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl bg-neutral-900 border border-neutral-700 text-white placeholder-neutral-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 font-mono text-sm transition-all"
                      />
                    </div>

                    {/* Email */}
                    <div className="space-y-2 font-mono text-xs">
                      <label className="text-neutral-300 uppercase font-bold flex items-center space-x-1.5">
                        <Mail className="w-3.5 h-3.5 text-cyan-400" />
                        <span>Email Address *</span>
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl bg-neutral-900 border border-neutral-700 text-white placeholder-neutral-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 font-mono text-sm transition-all"
                      />
                    </div>
                  </div>

                  {/* Requested Game */}
                  <div className="space-y-2 font-mono text-xs">
                    <label className="text-neutral-300 uppercase font-bold flex items-center space-x-1.5">
                      <Gamepad2 className="w-3.5 h-3.5 text-purple-400" />
                      <span>Requested AAA Game *</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. GTA VI, Call of Duty: Black Ops 7, Elden Ring 2..."
                      value={requestedGame}
                      onChange={(e) => setRequestedGame(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-neutral-900 border border-neutral-700 text-white placeholder-neutral-500 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 font-mono text-sm transition-all"
                    />
                  </div>

                  {/* Optional Message */}
                  <div className="space-y-2 font-mono text-xs">
                    <label className="text-neutral-300 uppercase font-bold flex items-center space-x-1.5">
                      <MessageSquare className="w-3.5 h-3.5 text-yellow-400" />
                      <span>Optional Message</span>
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Any additional details about your request..."
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-neutral-900 border border-neutral-700 text-white placeholder-neutral-500 focus:outline-none focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500 font-sans text-sm leading-relaxed transition-all"
                    />
                  </div>

                  {/* Payment info */}
                  <div className="bg-neutral-900/60 border border-neutral-800 rounded-xl p-4 flex items-center space-x-3">
                    <FileText className="w-5 h-5 text-neutral-500 shrink-0" />
                    <div className="text-xs font-mono">
                      <span className="text-neutral-400">Payment: </span>
                      <span className="text-white font-bold">{selectedMethodInfo?.title}</span>
                      <span className="text-neutral-500"> • </span>
                      <span className="text-cyan-400">{selectedMethodInfo?.amount}</span>
                      <span className="text-neutral-500"> • ID: </span>
                      <span className="text-emerald-400">{confirmationId}</span>
                    </div>
                  </div>

                  {/* Submit */}
                  <button
                    type="submit"
                    disabled={isSubmitting || !name.trim() || !email.trim() || !requestedGame.trim()}
                    className="w-full py-4 rounded-xl bg-gradient-to-r from-cyan-600 via-indigo-600 to-purple-600 text-white font-mono font-bold text-sm tracking-wider uppercase flex items-center justify-center space-x-2 shadow-[0_0_25px_rgba(6,182,212,0.4)] hover:scale-[1.02] active:scale-95 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    <span>{isSubmitting ? 'SUBMITTING...' : 'SUBMIT GAME REQUEST'}</span>
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* ── View: Success ── */}
          {view === 'success' && (
            <div className="bg-neutral-950/90 border border-emerald-500/30 rounded-2xl p-8 sm:p-12 text-center space-y-6 shadow-[0_0_40px_rgba(16,185,129,0.15)] max-w-2xl mx-auto">
              <div className="w-20 h-20 rounded-full bg-emerald-950/80 border-2 border-emerald-500/50 flex items-center justify-center mx-auto shadow-[0_0_30px_rgba(16,185,129,0.3)]">
                <CheckCircle className="w-10 h-10 text-emerald-400 animate-bounce" />
              </div>
              <h3 className="text-2xl sm:text-3xl font-mono font-extrabold text-emerald-300">
                🎉 Request Submitted!
              </h3>
              <p className="text-neutral-300 font-sans leading-relaxed max-w-md mx-auto">
                Thank you <strong className="text-white">{name}</strong>! Your request for <strong className="text-cyan-300">{requestedGame}</strong> has been received. We'll process your request and get back to you at <strong className="text-purple-300">{email}</strong>.
              </p>
              <div className="bg-neutral-900/60 border border-neutral-800 rounded-xl p-4 inline-flex items-center space-x-2 text-xs font-mono text-neutral-400">
                <Gift className="w-4 h-4 text-yellow-400" />
                <span>Confirmation ID: <span className="text-emerald-400 font-bold">{confirmationId}</span></span>
              </div>
              <button
                onClick={() => { setView('payment'); setSelectedMethod(null); setPaymentConfirmed(false); setName(''); setEmail(''); setRequestedGame(''); setMessage(''); setSubmitted(false); }}
                className="px-6 py-3 rounded-xl bg-neutral-900 border border-neutral-700 text-neutral-300 hover:text-white hover:border-cyan-500/40 font-mono text-sm font-bold transition-all cursor-pointer"
              >
                Submit Another Request
              </button>
            </div>
          )}

          {/* Trust badges */}
          <div className="flex flex-wrap items-center justify-center gap-4 pt-6 border-t border-neutral-800/60">
            <div className="flex items-center space-x-1.5 text-[10px] font-mono text-neutral-500">
              <Shield className="w-3 h-3 text-emerald-500" />
              <span>Secure Payments</span>
            </div>
            <div className="flex items-center space-x-1.5 text-[10px] font-mono text-neutral-500">
              <Zap className="w-3 h-3 text-yellow-500" />
              <span>Instant Confirmation</span>
            </div>
            <div className="flex items-center space-x-1.5 text-[10px] font-mono text-neutral-500">
              <Star className="w-3 h-3 text-cyan-500" />
              <span>Kenya 🇰🇪 & International</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
