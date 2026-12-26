import { useNavigate, useLocation } from 'react-router-dom';
import { MessageCircle, CircleDot } from 'lucide-react';

function BottomNav() {
  const navigate = useNavigate();
  const location = useLocation();

  const isChats = location.pathname === '/chat';
  const isStatus = location.pathname === '/status';

  return (
    <div className="sm:hidden flex items-center justify-around bg-[#0f2624] border-t border-white/10 py-2 pb-safe">
      <button
        onClick={() => navigate('/chat')}
        className={`flex flex-col items-center gap-1 px-6 py-1.5 rounded-xl transition-colors ${
          isChats ? 'text-[#5ef2c8]' : 'text-[#8fb3aa]'
        }`}
      >
        <MessageCircle size={22} fill={isChats ? 'currentColor' : 'none'} strokeWidth={isChats ? 1.5 : 2} />
        <span className="text-xs font-medium">Chats</span>
      </button>
      <button
        onClick={() => navigate('/status')}
        className={`flex flex-col items-center gap-1 px-6 py-1.5 rounded-xl transition-colors ${
          isStatus ? 'text-[#5ef2c8]' : 'text-[#8fb3aa]'
        }`}
      >
        <CircleDot size={22} strokeWidth={isStatus ? 2.5 : 2} />
        <span className="text-xs font-medium">Status</span>
      </button>
    </div>
  );
}

export default BottomNav;