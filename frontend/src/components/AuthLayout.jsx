import { Link } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';

const styles = `
@import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;800&display=swap');
@keyframes pt-ping { from { transform: scale(.55); opacity: 0 } 30% { opacity: 1 } to { transform: scale(1.15); opacity: 0 } }
@keyframes pt-float { 50% { transform: translateY(-12px) } }
@keyframes pt-rise { from { transform: translateY(0); opacity: 0 } 15%, 80% { opacity: 1 } to { transform: translateY(-110vh); opacity: 0 } }
.pt-ring { animation: pt-ping 4s ease-out infinite }
.pt-float { animation: pt-float 5s ease-in-out infinite }
.pt-rise { animation: pt-rise linear infinite }
@media (prefers-reduced-motion: reduce) { .pt-ring, .pt-float, .pt-rise { animation: none } }
`;

// left %, top %, width px, duration s, delay s, opacity
const bubbles = [
  [4, 80, 64, 11, 0, 0.3], [14, 55, 38, 9, -4, 0.22], [2, 30, 46, 13, -8, 0.18], [84, 75, 56, 10, -2, 0.28],
  [92, 45, 34, 8, -5, 0.22], [76, 90, 44, 12, -9, 0.25], [30, 92, 30, 9, -6, 0.2], [62, 96, 52, 14, -11, 0.16],
];

function Logo({ className, size }) {
  return (
    <div className={`flex items-center justify-center rounded-[28%] ${className}`}>
      <MessageCircle size={size} />
    </div>
  );
}

function AuthLayout({ active, title, subtitle, children }) {
  const tab = (to, label, key) => (
    <Link
      to={to}
      className={`flex-1 text-center rounded-full py-2.5 text-sm font-semibold ${active === key ? 'bg-[#06302b] text-white' : 'text-[#47655e]'}`}
    >
      {label}
    </Link>
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#f2faf7] text-[#06302b]" style={{ fontFamily: 'Sora, sans-serif' }}>
      <style>{styles}</style>

      <div className="lg:flex-[1.3] bg-[#06302b] text-white p-6 lg:p-12 flex flex-col justify-between gap-6 overflow-hidden">
        <div className="flex items-center gap-3 text-xl font-extrabold">
          <Logo className="w-10 h-10 bg-[#128c7e]" size={22} />
          PingTalk
        </div>

        <div className="hidden lg:block relative h-[410px] w-full max-w-[520px] self-center" aria-hidden="true">
          {[180, 290, 410].map((d, i) => (
            <div
              key={d}
              className="pt-ring absolute left-1/2 top-1/2 rounded-full border-[1.5px] border-[#5ef2c8]/50"
              style={{ width: d, height: d, marginLeft: -d / 2, marginTop: -d / 2, animationDelay: `${i * 1.3}s` }}
            />
          ))}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
            <Logo className="w-[104px] h-[104px] bg-[#5ef2c8] text-[#06302b]" size={60} />
          </div>
          <div className="pt-float absolute left-0 top-10 bg-white text-[#06302b] px-4 py-3 rounded-[18px] rounded-bl-[4px] text-sm font-semibold">
            Ping! You there?
          </div>
          <div className="pt-float absolute right-0 bottom-11 bg-[#5ef2c8] text-[#06302b] px-4 py-3 rounded-[18px] rounded-bl-[4px] text-sm font-semibold" style={{ animationDelay: '-2.5s' }}>
            On my way ✓✓
          </div>
        </div>

        <div className="hidden lg:block">
          <h2 className="text-4xl font-extrabold mb-2">Ping. <span className="text-[#5ef2c8]">Talk.</span></h2>
          <p className="text-sm text-[#b7ded5]">Chats, voice notes, status and voice calls.</p>
        </div>
      </div>

      <div className="relative flex-1 flex items-center justify-center px-4 py-10 overflow-hidden">
        {bubbles.map(([left, top, w, duration, delay, opacity]) => (
          <div
            key={`${left}-${top}`}
            aria-hidden="true"
            className="pt-rise absolute pointer-events-none rounded-[50%] rounded-bl-[4px]"
            style={{ left: `${left}%`, top: `${top}%`, width: w, height: w * 0.7, background: `rgba(18,140,126,${opacity})`, animationDuration: `${duration}s`, animationDelay: `${delay}s` }}
          />
        ))}

        <div className="relative w-full max-w-[420px] bg-white rounded-[28px] p-8 shadow-[0_24px_60px_rgba(6,48,43,0.14)]">
          <div className="flex gap-1 p-1 rounded-full bg-[#e3f2ed] mb-5">
            {tab('/login', 'Log in', 'login')}
            {tab('/', 'Sign up', 'signup')}
          </div>
          <h1 className="text-3xl font-extrabold mb-2">{title}</h1>
          <p className="text-sm text-[#47655e] mb-5">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}

export default AuthLayout;