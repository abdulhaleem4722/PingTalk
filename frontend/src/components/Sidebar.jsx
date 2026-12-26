import { useState, useEffect } from 'react';
import { MessageCircle, Search, LogOut, User, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { saveUsersToCache, loadUsersFromCache } from '../utils/offlineCache';
import api from '../api/axios';

function Sidebar({ selectedUser, setSelectedUser }) {
  const { user, logout, onlineUsers, socket } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [searchResult, setSearchResult] = useState(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');

  const fetchUsers = async () => {
    const cached = loadUsersFromCache();
    if (cached) {
      setUsers(cached);
      setLoading(false);
    }

    try {
      const res = await api.get('/users');
      setUsers(res.data.users);
      saveUsersToCache(res.data.users);
    } catch (error) {
      console.error('Could not fetch fresh users (may be offline)', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [selectedUser]);

  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (newMessage) => {
      setUsers((prevUsers) => {
        const senderId = newMessage.senderId?.toString();
        const receiverId = newMessage.receiverId?.toString();
        const otherUserId = senderId === (user._id || user.id)?.toString() ? receiverId : senderId;

        const isCurrentlyOpen = selectedUser?._id?.toString() === otherUserId;
        const existingUserIndex = prevUsers.findIndex((u) => u._id.toString() === otherUserId);

        let updated;
        if (existingUserIndex === -1) {
          // New conversation - fetch full user list to get this person's info
          fetchUsers();
          return prevUsers;
        } else {
          const updated = prevUsers.map((u) => {
            if (u._id.toString() === otherUserId) {
              return {
                ...u,
                lastMessage: {
                  text: newMessage.text,
                  image: newMessage.image,
                  audio: newMessage.audio,
                  createdAt: newMessage.createdAt,
                },
                unreadCount: isCurrentlyOpen ? 0 : (u.unreadCount || 0) + (senderId === otherUserId ? 1 : 0),
              };
            }
            return u;
          });
        }

        const sorted = [...updated].sort((a, b) => {
          const timeA = a.lastMessage ? new Date(a.lastMessage.createdAt) : 0;
          const timeB = b.lastMessage ? new Date(b.lastMessage.createdAt) : 0;
          return timeB - timeA;
        });

        return sorted;
      });
    };

    socket.on('newMessage', handleNewMessage);
    return () => socket.off('newMessage', handleNewMessage);
  }, [socket, selectedUser, user]);

  useEffect(() => {
    if (!selectedUser) return;
    setUsers((prevUsers) =>
      prevUsers.map((u) =>
        u._id.toString() === selectedUser._id.toString() ? { ...u, unreadCount: 0 } : u
      )
    );
  }, [selectedUser]);

  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearch(value);
    setSearchResult(null);
    setSearchError('');
  };

  const handleEmailSearch = async (e) => {
    e.preventDefault();
    if (!search.trim() || !search.includes('@')) return;

    setSearching(true);
    setSearchError('');
    setSearchResult(null);
    try {
      const res = await api.get(`/users/search?email=${encodeURIComponent(search.trim())}`);
      setSearchResult(res.data.user);
    } catch (error) {
      setSearchError(error.response?.data?.message || 'User not found');
    } finally {
      setSearching(false);
    }
  };

  const startChatWithSearchResult = () => {
    setSelectedUser(searchResult);
    setSearch('');
    setSearchResult(null);
  };

  const clearSearch = () => {
    setSearch('');
    setSearchResult(null);
    setSearchError('');
  };

  const filteredUsers = users.filter((u) =>
    u.name.toLowerCase().includes(search.toLowerCase())
  );

  const isEmailSearch = search.includes('@');

  return (
    <div className="w-full sm:w-80 h-full flex flex-col bg-[#06302b] text-white border-r border-white/10">
      {/* Header */}
      <div className="p-4 flex items-center justify-between border-b border-white/10">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-[#5ef2c8] flex items-center justify-center">
            <MessageCircle className="text-[#06302b]" size={18} />
          </div>
          <span className="font-extrabold text-lg text-white">PingTalk</span>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/profile')}
            className="w-9 h-9 rounded-full bg-primary/20 flex items-center justify-center overflow-hidden hover:ring-2 hover:ring-primary active:scale-95 transition-all duration-200"
            title="Profile"
          >
            {user?.profilePic ? (
              <img src={user.profilePic} alt="me" className="w-full h-full object-cover" />
            ) : (
              <User size={16} className="text-primary" />
            )}
          </button>
          <button
            onClick={logout}
            className="w-9 h-9 rounded-full flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-500/10 active:scale-95 transition-all duration-200"
            title="Logout"
          >
            <LogOut size={20} />
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="p-3">
        <form onSubmit={handleEmailSearch} className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input
            type="text"
            placeholder="Search by name, or email to start a chat..."
            value={search}
            onChange={handleSearchChange}
            className="w-full pl-9 pr-8 py-2.5 rounded-full bg-[#12413b] text-sm text-white placeholder:text-[#b7ded5]/70 focus:outline-none focus:ring-2 focus:ring-[#5ef2c8]"
          />
          {search && (
            <button
              type="button"
              onClick={clearSearch}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
            >
              <X size={16} />
            </button>
          )}
        </form>
      </div>

      <div className="hidden sm:flex gap-2 px-3 pb-2 text-sm font-semibold">
        <span className="px-4 py-1.5 rounded-full bg-[#5ef2c8] text-[#06302b]">Chats</span>
        <button onClick={() => navigate('/status')} className="px-4 py-1.5 rounded-full text-white hover:bg-white/10">Status</button>
      </div>

      {/* Email search result */}
      {isEmailSearch && (
        <div className="px-3 pb-2">
          {searching ? (
            <div className="flex justify-center py-3">
              <div className="w-5 h-5 border-2 border-[#5ef2c8] border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : searchResult ? (
            <button
              onClick={startChatWithSearchResult}
              className="w-full flex items-center gap-3 p-3 rounded-lg bg-white/10 hover:bg-white/15 transition-colors"
            >
              <div className="w-11 h-11 rounded-full bg-[#5ef2c8] flex items-center justify-center text-[#06302b] font-extrabold overflow-hidden flex-shrink-0">
                {searchResult.profilePic ? (
                  <img src={searchResult.profilePic} alt={searchResult.name} className="w-full h-full object-cover" />
                ) : (
                  searchResult.name.charAt(0).toUpperCase()
                )}
              </div>
              <div className="text-left min-w-0">
                <p className="font-semibold text-white truncate">{searchResult.name}</p>
                <p className="text-xs text-[#5ef2c8]">Start new chat</p>
              </div>
            </button>
          ) : searchError ? (
            <p className="text-center text-sm text-gray-400 py-3">{searchError}</p>
          ) : (
            <p className="text-center text-xs text-gray-400 py-2">Press Enter to search</p>
          )}
        </div>
      )}

      {/* Users list (existing conversations only) */}
      {!isEmailSearch && (
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex justify-center pt-8">
              <div className="w-6 h-6 border-2 border-[#5ef2c8] border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="text-center px-6 pt-8">
              <p className="text-sm text-gray-400">No conversations yet</p>
              <p className="text-xs text-gray-400 mt-1">Search someone's email above to start chatting</p>
            </div>
          ) : (
            filteredUsers.map((u) => {
              const isOnline = onlineUsers.includes(u._id);
              const isSelected = selectedUser?._id === u._id;
              const hasUnread = u.unreadCount > 0;
              return (
                <button
                  key={u._id}
                  onClick={() => setSelectedUser(u)}
                  className={`w-[calc(100%-16px)] mx-2 rounded-2xl flex items-center gap-3 p-3 transition-colors ${isSelected ? 'bg-[#12514a]' : 'hover:bg-white/5'
                    }`}
                >
                  <div className="relative">
                    <div className="w-11 h-11 rounded-full bg-[#5ef2c8] flex items-center justify-center text-[#06302b] font-extrabold overflow-hidden">
                      {u.profilePic ? (
                        <img src={u.profilePic} alt={u.name} className="w-full h-full object-cover" />
                      ) : (
                        u.name.charAt(0).toUpperCase()
                      )}
                    </div>
                    {isOnline && (
                      <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-[#06302b] rounded-full"></span>
                    )}
                  </div>
                  <div className="flex-1 text-left min-w-0">
                    <p className="font-semibold text-white truncate">{u.name}</p>
                    <p className={`text-xs truncate ${hasUnread ? 'text-white font-semibold' : 'text-[#b7ded5]'}`}>
                      {u.lastMessage
                        ? u.lastMessage.audio
                          ? '🎤 Voice message'
                         : u.lastMessage.image
                            ? '📷 Photo'
                            : u.lastMessage.text
                        : isOnline
                          ? 'Online'
                          : 'Offline'}
                    </p>
                  </div>
                  {hasUnread && (
                    <span className="flex-shrink-0 min-w-[20px] h-5 px-1.5 rounded-full bg-[#5ef2c8] text-[#06302b] text-xs font-extrabold flex items-center justify-center">
                      {u.unreadCount}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

export default Sidebar;