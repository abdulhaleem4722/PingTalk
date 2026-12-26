import { useState, useEffect, useRef } from 'react';
import { Send, MessageCircle, Check, CheckCheck, ArrowLeft, Image, X, Phone, PhoneMissed, PhoneOff, Mic, Trash2, Play, Pause } from 'lucide-react';
import { saveMessagesToCache, loadMessagesFromCache } from '../utils/offlineCache';
import { uploadImageToCloudinary } from '../api/cloudinary';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import { useCall } from '../context/CallContext';
import AudioMessage from './AudioMessage';

function ChatWindow({ selectedUser, onBack }) {
    const { user, socket, onlineUsers } = useAuth();
    const [messages, setMessages] = useState([]);
    const [text, setText] = useState('');
    const [loading, setLoading] = useState(false);
    const messagesEndRef = useRef(null);
    const myId = user._id || user.id;
    const [isTyping, setIsTyping] = useState(false);
    const typingTimeoutRef = useRef(null);
    const [selectedImage, setSelectedImage] = useState(null);
    const [imagePreview, setImagePreview] = useState(null);
    const [uploading, setUploading] = useState(false);
    const fileInputRef = useRef(null);
    const { startCall } = useCall();
    const [calls, setCalls] = useState([]);
    const [isRecording, setIsRecording] = useState(false);
    const [recordingTime, setRecordingTime] = useState(0);
    const mediaRecorderRef = useRef(null);
    const audioChunksRef = useRef([]);
    const recordingIntervalRef = useRef(null);

    useEffect(() => {
        if (!socket) return;

        const handleUserTyping = ({ senderId }) => {
            if (senderId?.toString() === selectedUser?._id?.toString()) {
                setIsTyping(true);
            }
        };

        const handleUserStoppedTyping = ({ senderId }) => {
            if (senderId?.toString() === selectedUser?._id?.toString()) {
                setIsTyping(false);
            }
        };

        socket.on('userTyping', handleUserTyping);
        socket.on('userStoppedTyping', handleUserStoppedTyping);
        return () => {
            socket.off('userTyping', handleUserTyping);
            socket.off('userStoppedTyping', handleUserStoppedTyping);
        };
    }, [socket, selectedUser]);

    useEffect(() => {
        setIsTyping(false);
    }, [selectedUser]);

    useEffect(() => {
        if (!selectedUser) return;

        // Show cached messages immediately (works offline too)
        const cached = loadMessagesFromCache(selectedUser._id);
        if (cached) {
            setMessages(cached);
            setLoading(false);
        } else {
            setLoading(true);
        }

        const fetchMessages = async () => {
            try {
                const res = await api.get(`/messages/${selectedUser._id}`);
                setMessages(res.data.messages);
                saveMessagesToCache(selectedUser._id, res.data.messages);

                await api.put(`/messages/read/${selectedUser._id}`);
                if (socket) {
                    socket.emit('markAsRead', { senderId: selectedUser._id, receiverId: myId });
                }
            } catch (error) {
                console.error('Could not fetch fresh messages (may be offline)', error);
            } finally {
                setLoading(false);
            }
        };
        fetchMessages();

        const fetchCalls = async () => {
            try {
                const res = await api.get(`/calls/${selectedUser._id}`);
                setCalls(res.data.calls);
            } catch (error) {
                console.error(error);
            }
        };
        fetchCalls();

    }, [selectedUser]);



    useEffect(() => {
        if (!socket) return;

        const handleNewMessage = (newMessage) => {
            if (
                newMessage.senderId === selectedUser?._id ||
                newMessage.receiverId === selectedUser?._id
            ) {
                setMessages((prev) => [...prev, newMessage]);
                saveMessagesToCache(selectedUser._id, [...messages, newMessage]);

                if (newMessage.senderId === selectedUser?._id) {
                    api.put(`/messages/read/${selectedUser._id}`);
                    socket.emit('markAsRead', { senderId: selectedUser._id, receiverId: myId });
                }
            }
        };

        const handleMessagesRead = ({ readBy }) => {
            if (readBy?.toString() === selectedUser?._id?.toString()) {
                setMessages((prev) =>
                    prev.map((msg) =>
                        msg.receiverId?.toString() === readBy?.toString() ? { ...msg, status: 'read' } : msg
                    )
                );
            }
        };

        const handleCallLogged = (call) => {
            const callerId = call.callerId?.toString();
            const receiverId = call.receiverId?.toString();
            if (callerId === selectedUser?._id || receiverId === selectedUser?._id) {
                setCalls((prev) => [...prev, call]);
            }
        };

        socket.on('callLogged', handleCallLogged);

        socket.on('newMessage', handleNewMessage);
        socket.on('messagesRead', handleMessagesRead);
        return () => {
            socket.off('newMessage', handleNewMessage);
            socket.off('messagesRead', handleMessagesRead);
            socket.off('callLogged', handleCallLogged);
        };
    }, [socket, selectedUser]);



    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
    }, [selectedUser, loading]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleTyping = (e) => {
        setText(e.target.value);

        if (!socket || !selectedUser) return;

        socket.emit('typing', { receiverId: selectedUser._id, senderId: myId });

        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

        typingTimeoutRef.current = setTimeout(() => {
            socket.emit('stopTyping', { receiverId: selectedUser._id, senderId: myId });
        }, 1500);
    };

    const handleImageSelect = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            alert('Please select an image file');
            return;
        }

        setSelectedImage(file);
        setImagePreview(URL.createObjectURL(file));
    };

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const mediaRecorder = new MediaRecorder(stream);
            mediaRecorderRef.current = mediaRecorder;
            audioChunksRef.current = [];

            mediaRecorder.ondataavailable = (e) => {
                if (e.data.size > 0) audioChunksRef.current.push(e.data);
            };

            mediaRecorder.start();
            setIsRecording(true);
            setRecordingTime(0);
            recordingIntervalRef.current = setInterval(() => {
                setRecordingTime((t) => t + 1);
            }, 1000);
        } catch (error) {
            console.error('Mic permission denied', error);
            alert('Microphone access is needed to record voice messages');
        }
    };

    const stopRecording = (send) => {
        const mediaRecorder = mediaRecorderRef.current;
        if (!mediaRecorder) return;

        clearInterval(recordingIntervalRef.current);
        setIsRecording(false);

        mediaRecorder.onstop = async () => {
            mediaRecorder.stream.getTracks().forEach((t) => t.stop());

            if (!send) {
                setRecordingTime(0);
                return;
            }

            const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
            const audioFile = new File([audioBlob], 'voice-message.webm', { type: 'audio/webm' });

            try {
                setUploading(true);
                const audioUrl = await uploadImageToCloudinary(audioFile);
                const res = await api.post(`/messages/${selectedUser._id}`, { audio: audioUrl });
                setMessages((prev) => [...prev, res.data.message]);
                saveMessagesToCache(selectedUser._id, [...messages, res.data.message]);
            } catch (error) {
                console.error('Failed to send voice message', error);
            } finally {
                setUploading(false);
                setRecordingTime(0);
            }
        };

        mediaRecorder.stop();
    };

    const removeSelectedImage = () => {
        setSelectedImage(null);
        setImagePreview(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const handleSend = async (e) => {
        e.preventDefault();
        if (!text.trim() && !selectedImage) return;

        try {
            let imageUrl = '';

            if (selectedImage) {
                setUploading(true);
                imageUrl = await uploadImageToCloudinary(selectedImage);
                setUploading(false);
            }

            const res = await api.post(`/messages/${selectedUser._id}`, {
                text: text.trim(),
                image: imageUrl,
            });
            setMessages((prev) => [...prev, res.data.message]);
            saveMessagesToCache(selectedUser._id, [...messages, res.data.message]);
            setText('');
            removeSelectedImage();
            socket.emit('stopTyping', { receiverId: selectedUser._id, senderId: myId });
        } catch (error) {
            console.error(error);
            setUploading(false);
        }
    };

    if (!selectedUser) {
        return (
            <div className="flex flex-1 items-center justify-center bg-[#f2faf7] dark:bg-[#0b141a] bg-[radial-gradient(rgba(18,140,126,0.14)_1.5px,transparent_1.5px)] bg-[size:22px_22px]">
                <div className="text-center">
                    <div className="w-16 h-16 rounded-3xl bg-[#06302b] flex items-center justify-center mx-auto mb-4">
                        <MessageCircle className="text-[#5ef2c8]" size={32} />
                    </div>
                    <p className="text-gray-500 dark:text-gray-400">Select a conversation to start chatting</p>
                </div>
            </div>
        );
    }

    const isOnline = onlineUsers.includes(selectedUser._id);

    return (
        <div className="flex-1 flex flex-col h-full bg-[#f2faf7] dark:bg-[#0b141a] bg-[radial-gradient(rgba(18,140,126,0.14)_1.5px,transparent_1.5px)] bg-[size:22px_22px]">
            {/* Header */}
            <div className="p-4 flex items-center gap-3 border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900">
                <button onClick={onBack} className="sm:hidden w-9 h-9 rounded-full flex items-center justify-center text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 active:bg-gray-200 dark:active:bg-gray-700 transition-colors">
                    <ArrowLeft size={20} />
                </button>
                <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-semibold overflow-hidden">
                    {selectedUser.profilePic ? (
                        <img src={selectedUser.profilePic} alt={selectedUser.name} className="w-full h-full object-cover" />
                    ) : (
                        selectedUser.name.charAt(0).toUpperCase()
                    )}
                </div>
                <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 dark:text-white truncate">{selectedUser.name}</p>
                    <p className="text-xs text-gray-400">
                        {isTyping ? (
                            <span className="text-primary">typing...</span>
                        ) : isOnline ? (
                            'Online'
                        ) : (
                            'Offline'
                        )}
                    </p>
                </div>
                <button
                    onClick={() => startCall(selectedUser)}
                    className="w-10 h-10 rounded-full flex items-center justify-center text-primary hover:bg-primary/10 active:scale-90 transition-all"
                >
                    <Phone size={20} />
                </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {loading ? (
                    <div className="flex justify-center pt-8">
                        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                    </div>
                ) : (
                    [...messages, ...calls.map((c) => ({ ...c, __isCall: true }))]
                        .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
                        .map((item, index, all) => {
                            const day = new Date(item.createdAt).toDateString();
                            const newDay = index === 0 || new Date(all[index - 1].createdAt).toDateString() !== day;
                            const dayLine = newDay && (
                                <div className="flex justify-center">
                                    <span className="px-3 py-1 rounded-xl bg-white dark:bg-gray-800 text-xs text-[#47655e] dark:text-gray-400 shadow-sm">
                                        {day === new Date().toDateString() ? 'Today' : new Date(item.createdAt).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })}
                                    </span>
                                </div>
                            );
                            if (item.__isCall) {
                                const isMe = item.callerId?.toString() === myId?.toString();
                                const label =
                                    item.status === 'answered'
                                        ? `Voice call · ${Math.floor(item.duration / 60)}:${(item.duration % 60).toString().padStart(2, '0')}`
                                        : item.status === 'missed'
                                            ? isMe ? 'Call not answered' : 'Missed voice call'
                                            : 'Call declined';
                                const Icon = item.status === 'answered' ? Phone : item.status === 'missed' ? PhoneMissed : PhoneOff;
                                return (
                                    <div key={item._id} className="space-y-3">
                                        {dayLine}
                                        <div className="flex justify-center">
                                        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gray-100 dark:bg-gray-800 text-xs text-gray-500 dark:text-gray-400">
                                            <Icon size={13} className={item.status !== 'answered' ? 'text-red-400' : ''} />
                                            <span>{label}</span>
                                            <span className="text-gray-400">
                                                {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </span>
                                        </div>
                                        </div>
                                    </div>
                                );
                            }

                            const msg = item;
                            const isMe = msg.senderId?.toString() === myId?.toString();
                            return (
                                <div key={msg._id} className="space-y-3">
                                    {dayLine}
                                    <div className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                                    <div
                                        className={`max-w-[75%] rounded-2xl text-sm overflow-hidden ${isMe
                                            ? 'bg-[#c4f7e6] text-[#06302b] dark:bg-[#0f5c50] dark:text-white rounded-br-sm shadow-sm'
                                            : 'bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-bl-sm shadow-sm'
                                            }`}
                                    >
                                        {msg.statusReply && (
                                            <div className={`mx-2 mt-2 p-2 rounded-lg border-l-4 flex items-center gap-2 ${isMe ? 'bg-[#06302b]/10 dark:bg-white/15 border-[#128c7e]' : 'bg-gray-100 dark:bg-gray-700 border-primary'
                                                }`}>
                                                {msg.statusReply.type === 'text' ? (
                                                    <div
                                                        className="w-9 h-9 rounded flex-shrink-0 flex items-center justify-center"
                                                        style={{ backgroundColor: msg.statusReply.backgroundColor }}
                                                    >
                                                        <span className="text-white text-[8px] px-0.5 text-center leading-tight line-clamp-3">
                                                            {msg.statusReply.content}
                                                        </span>
                                                    </div>
                                                ) : msg.statusReply.type === 'image' ? (
                                                    <img src={msg.statusReply.content} alt="status" className="w-9 h-9 rounded object-cover flex-shrink-0" />
                                                ) : (
                                                    <video src={msg.statusReply.content} className="w-9 h-9 rounded object-cover flex-shrink-0" muted />
                                                )}
                                                <p className={`text-xs ${isMe ? 'text-[#47655e] dark:text-white/80' : 'text-gray-500 dark:text-gray-400'}`}>
                                                    Replied to status
                                                </p>
                                            </div>
                                        )}
                                        {msg.image && (
                                            <img
                                                src={msg.image}
                                                alt="shared"
                                                className="w-full max-w-[280px] max-h-[280px] object-cover cursor-pointer"
                                                onClick={() => window.open(msg.image, '_blank')}
                                                onLoad={() => messagesEndRef.current?.scrollIntoView({ behavior: 'auto' })}
                                            />
                                        )}

                                        {msg.audio && <AudioMessage src={msg.audio} isMe={isMe} />}
                                       {(msg.text || (isMe && !msg.audio)) && (
                                            <div className="px-4 py-2 flex items-end gap-1.5 flex-wrap">
                                                {msg.text && <span>{msg.text}</span>}
                                                <span className={`text-[10px] ml-auto flex-shrink-0 flex items-center gap-1 ${isMe ? 'text-[#47655e] dark:text-white/70' : 'text-gray-400'}`}>
                                                    {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                    {isMe && (
                                                        msg.status === 'read' ? (
                                                            <CheckCheck size={14} className="text-sky-600 dark:text-sky-300" />
                                                        ) : (
                                                            <Check size={14} />
                                                        )
                                                    )}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                    </div>
                                </div>
                            );
                        })
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800">
                {imagePreview && (
                    <div className="px-3 pt-3">
                        <div className="relative inline-block">
                            <img src={imagePreview} alt="preview" className="h-20 w-20 object-cover rounded-lg" />
                            <button
                                onClick={removeSelectedImage}
                                className="absolute -top-2 -right-2 w-5 h-5 bg-gray-800 text-white rounded-full flex items-center justify-center"
                            >
                                <X size={12} />
                            </button>
                        </div>
                    </div>
                )}

                <form onSubmit={handleSend} className="p-3 flex items-center gap-2">
                    <input
                        type="file"
                        accept="image/*"
                        ref={fileInputRef}
                        onChange={handleImageSelect}
                        className="hidden"
                    />

                    {isRecording ? (
                        <div className="flex-1 flex items-center gap-3 px-4 py-2.5 rounded-full bg-red-50 dark:bg-red-500/10">
                            <div className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse flex-shrink-0"></div>
                            <span className="text-red-500 text-sm font-medium flex-1">
                                Recording... {Math.floor(recordingTime / 60)}:{(recordingTime % 60).toString().padStart(2, '0')}
                            </span>
                            <button
                                type="button"
                                onClick={() => stopRecording(false)}
                                className="text-gray-500 dark:text-gray-400 hover:text-red-500 transition-colors"
                            >
                                <Trash2 size={18} />
                            </button>
                        </div>
                    ) : (
                        <>
                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="w-10 h-10 rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 active:scale-90 flex items-center justify-center flex-shrink-0 transition-all duration-200"
                            >
                                <Image size={20} />
                            </button>
                            <input
                                type="text"
                                value={text}
                                onChange={handleTyping}
                                placeholder="Type a message..."
                                className="flex-1 px-4 py-2.5 rounded-full bg-gray-100 dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary"
                            />
                        </>
                    )}

                    {isRecording ? (
                        <button
                            type="button"
                            onClick={() => stopRecording(true)}
                            className="w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center active:scale-90 shadow-md transition-all duration-200 flex-shrink-0"
                        >
                            <Send size={18} />
                        </button>
                    ) : text.trim() ? (
                        <button
                            type="submit"
                            disabled={uploading}
                            className="w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center hover:bg-primary-dark active:scale-90 shadow-md hover:shadow-lg transition-all duration-200 flex-shrink-0 disabled:opacity-60"
                        >
                            {uploading ? (
                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            ) : (
                                <Send size={18} />
                            )}
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={startRecording}
                            disabled={uploading}
                            className="w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center hover:bg-primary-dark active:scale-90 shadow-md transition-all duration-200 flex-shrink-0 disabled:opacity-60"
                        >
                            {uploading ? (
                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            ) : (
                                <Mic size={18} />
                            )}
                        </button>
                    )}
                </form>
            </div>
        </div>
    );
}

export default ChatWindow;