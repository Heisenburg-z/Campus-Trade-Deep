// client/src/components/EnhancedMessagesTab.js
import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import ConversationList from './EnhancedMessagesTab/ConversationList';
import MessageArea from './EnhancedMessagesTab/MessageArea';
import MessageHeader from './EnhancedMessagesTab/MessageHeader';
import MessageInput from './EnhancedMessagesTab/MessageInput';
import MessageStatusIndicator from './EnhancedMessagesTab/MessageStatusIndicator';
import { FiMessageSquare, FiSearch, FiMoreVertical, FiUsers } from 'react-icons/fi';
import { IoIosSend } from 'react-icons/io';
import { BsEmojiSmile, BsImage, BsMic } from 'react-icons/bs';

const EnhancedMessagesTab = ({ user }) => {
  const [state, setState] = useState({
    conversations: [],
    messagesByThread: {},
    draftsByThread: {},
    sendingByThread: {},
    sendErrorsByThread: {},
    loadedThreads: {},
    historyErrors: {},
    selectedConversation: null,
    searchQuery: '',
    isLoading: true,
    error: null,
    showEmojiPicker: false,
    isMobileView: window.innerWidth < 768,
    showConversationList: window.innerWidth >= 768,
    unreadCount: 0,
    onlineUsers: [],
    typingUsers: {}
  });

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const inFlightSends = useRef(new Set());
  const [historyAttempt, setHistoryAttempt] = useState(0);
  const threadId = state.selectedConversation?.conversation_id;
  const messages = state.messagesByThread[threadId];
  const draft = state.draftsByThread[threadId] || '';
  const sending = Boolean(state.sendingByThread[threadId]);
  const historyLoaded = Boolean(state.loadedThreads[threadId]);
  const sendError = state.sendErrorsByThread[threadId];
  const historyError = state.historyErrors[threadId];

  // Update multiple state properties
  const updateState = (updates) => {
    setState(prev => ({ ...prev, ...(typeof updates === 'function' ? updates(prev) : updates) }));
  };

  // Profile colors based on username
  const getColorForUser = useCallback((username) => {
    const colors = [
      'bg-gradient-to-r from-purple-500 to-pink-500',
      'bg-gradient-to-r from-blue-500 to-cyan-500',
      'bg-gradient-to-r from-green-500 to-emerald-500',
      'bg-gradient-to-r from-orange-500 to-red-500',
      'bg-gradient-to-r from-indigo-500 to-purple-500'
    ];
    const charSum = [...username].reduce((sum, char) => sum + char.charCodeAt(0), 0);
    return colors[charSum % colors.length];
  }, []);

  // Fetch conversations
  const fetchConversations = useCallback(async () => {
    updateState({ error: null, isLoading: true });
    try {
      const token = localStorage.getItem('campusTradeToken');
      const response = await axios.get(
        `https://campus-trade-deep-production-7247.up.railway.app/api/messages/conversations`,
        { headers: { Authorization: `Bearer ${token}` }}
      );
      
      const formattedConversations = response.data.map(conv => ({
        ...conv,
        color: getColorForUser(conv.participant1 === user.username ? conv.participant2 : conv.participant1),
        lastMessage: conv.last_message,
        lastMessageAt: conv.last_message_at,
        unread: conv.unread || 0,
        lastActive: conv.lastActive || getRandomLastActive(),
        status: Math.random() > 0.7 ? 'online' : 'offline'
      }));
      
      // Calculate total unread count
      const totalUnread = formattedConversations.reduce((sum, conv) => sum + (conv.unread || 0), 0);
      
      updateState({
        conversations: formattedConversations,
        selectedConversation: formattedConversations[0] || null,
        unreadCount: totalUnread,
        isLoading: false
      });
      
    } catch (error) {
      updateState({ error: 'Failed to load conversations', isLoading: false });
    }
  }, [user, getColorForUser]);

  useEffect(() => {
    if (!threadId) return;
    let active = true;
    updateState(prev => ({
      loadedThreads: { ...prev.loadedThreads, [threadId]: false },
      historyErrors: { ...prev.historyErrors, [threadId]: null }
    }));
    const token = localStorage.getItem('campusTradeToken');

    axios.get(
      `https://campus-trade-deep-production-7247.up.railway.app/api/messages/${threadId}`,
      { headers: { Authorization: `Bearer ${token}` } }
    ).then(({ data }) => {
      if (!active) return;
      updateState(prev => {
        const receivedIds = new Set(data.map(message => message.message_id));
        const justSent = (prev.messagesByThread[threadId] || [])
          .filter(message => message.status === 'sent' && !receivedIds.has(message.message_id));
        return {
          messagesByThread: { ...prev.messagesByThread, [threadId]: [...data, ...justSent] },
          loadedThreads: { ...prev.loadedThreads, [threadId]: true }
        };
      });
    }).catch(() => {
      if (!active) return;
      updateState(prev => ({
        historyErrors: { ...prev.historyErrors, [threadId]: 'Failed to load messages.' }
      }));
    });

    return () => { active = false; };
  }, [threadId, historyAttempt]);

  const sendMessage = useCallback(async () => {
    const content = draft.trim();
    if (!content || !threadId || !historyLoaded || inFlightSends.current.has(threadId)) return;
    inFlightSends.current.add(threadId);
    updateState(prev => ({
      sendingByThread: { ...prev.sendingByThread, [threadId]: true },
      sendErrorsByThread: { ...prev.sendErrorsByThread, [threadId]: null }
    }));
    try {
      const token = localStorage.getItem('campusTradeToken');
      const { data } = await axios.post(
        'https://campus-trade-deep-production-7247.up.railway.app/api/messages',
        { conversationId: threadId, content },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      updateState(prev => {
        const threadMessages = prev.messagesByThread[threadId] || [];
        return {
          messagesByThread: {
            ...prev.messagesByThread,
            [threadId]: threadMessages.some(message => message.message_id === data.message_id)
              ? threadMessages
              : [...threadMessages, { ...data, status: 'sent' }]
          },
          draftsByThread: { ...prev.draftsByThread, [threadId]: '' },
          conversations: prev.conversations.map(conv => conv.conversation_id === threadId
            ? { ...conv, lastMessage: data.content, lastMessageAt: data.sent_at }
            : conv)
        };
      });
    } catch {
      updateState(prev => ({
        sendErrorsByThread: { ...prev.sendErrorsByThread, [threadId]: 'Message not sent. Your draft is still here; try again.' }
      }));
    } finally {
      inFlightSends.current.delete(threadId);
      updateState(prev => ({
        sendingByThread: { ...prev.sendingByThread, [threadId]: false }
      }));
    }
  }, [draft, threadId, historyLoaded]);

  const handleMessageChange = useCallback((e) => {
    const value = e.target.value;
    updateState(prev => ({ draftsByThread: { ...prev.draftsByThread, [threadId]: value } }));
  }, [threadId]);

  // Handle key press
  const handleKeyPress = useCallback((e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }, [sendMessage]);

  // Scroll to bottom
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  // Initialize
  useEffect(() => {
    fetchConversations();
    
    const handleResize = () => {
      const mobileView = window.innerWidth < 768;
      updateState({
        isMobileView: mobileView,
        showConversationList: !mobileView
      });
    };
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [fetchConversations]);

  // Auto-scroll when messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // Helper functions
  function getRandomLastActive() {
    const options = ['Just now', '5m ago', '15m ago', '1h ago', '3h ago'];
    return options[Math.floor(Math.random() * options.length)];
  }

  // Render loading/error states
  if (state.isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="w-12 h-12 border-3 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading conversations...</p>
        </div>
      </div>
    );
  }

  if (state.error) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center p-6 bg-red-50 rounded-lg border border-red-200">
          <div className="text-red-500 text-4xl mb-3">⚠️</div>
          <h3 className="text-lg font-semibold text-red-700 mb-2">Error</h3>
          <p className="text-red-600 mb-4">{state.error}</p>
          <button 
            onClick={fetchConversations}
            className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-lg h-[600px] overflow-hidden flex flex-col">
      {/* Header */}
      <MessageHeader
        title="Messages"
        unreadCount={state.unreadCount}
        isMobileView={state.isMobileView}
        showConversationList={state.showConversationList}
        onToggleConversationList={() => updateState({ showConversationList: !state.showConversationList })}
      />

      <div className="flex flex-1 overflow-hidden">
        {/* Conversation List */}
        {(!state.isMobileView || state.showConversationList) && (
          <ConversationList
            conversations={state.conversations}
            selectedConversation={state.selectedConversation}
            onSelectConversation={(conv) => updateState({
              selectedConversation: conv,
              showConversationList: !state.isMobileView
            })}
            searchQuery={state.searchQuery}
            onSearchChange={(value) => updateState({ searchQuery: value })}
            user={user}
            getColorForUser={getColorForUser}
          />
        )}

        {/* Messages Area */}
        {state.selectedConversation && (
          <div className="flex-1 flex flex-col">
            {/* Chat Header */}
            <div className="border-b border-gray-200 px-4 py-3 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className={`w-10 h-10 rounded-full ${getColorForUser(
                  state.selectedConversation.participant1 === user.username 
                    ? state.selectedConversation.participant2 
                    : state.selectedConversation.participant1
                )} flex items-center justify-center text-white font-semibold`}>
                  {(state.selectedConversation.participant1 === user.username 
                    ? state.selectedConversation.participant2 
                    : state.selectedConversation.participant1
                  ).charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="font-semibold text-gray-800">
                    {state.selectedConversation.participant1 === user.username 
                      ? state.selectedConversation.participant2 
                      : state.selectedConversation.participant1}
                  </h3>
                  <p className="text-xs text-gray-500 flex items-center">
                    <span className={`w-2 h-2 rounded-full mr-1 ${
                      state.selectedConversation.status === 'online' ? 'bg-green-500' : 'bg-gray-400'
                    }`}></span>
                    {state.selectedConversation.status === 'online' ? 'Online' : state.selectedConversation.lastActive}
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <button className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg">
                  <FiUsers size={20} />
                </button>
                <button className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg">
                  <FiMoreVertical size={20} />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
              {historyError ? (
                <div role="alert">
                  {historyError}{' '}
                  <button type="button" className="underline" onClick={() => setHistoryAttempt(attempt => attempt + 1)}>
                    Retry loading messages
                  </button>
                </div>
              ) : !historyLoaded ? (
                <p role="status">Loading messages...</p>
              ) : !messages?.length ? (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mb-4">
                    <FiMessageSquare className="text-blue-500" size={32} />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-700 mb-2">Start a conversation</h3>
                  <p className="text-gray-500 max-w-sm">
                    Say hello and start chatting about products, orders, or anything else!
                  </p>
                </div>
              ) : (
                messages.map((msg, idx) => {
                  const isSender = msg.sender_id === user.user_id;
                  return (
                    <div key={msg.message_id || idx} className={`flex ${isSender ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[70%] rounded-2xl px-4 py-3 ${
                        isSender 
                          ? 'bg-blue-500 text-white rounded-tr-none' 
                          : 'bg-white text-gray-800 border border-gray-200 rounded-tl-none'
                      }`}>
                        <p className="text-sm">{msg.content}</p>
                        <div className="flex items-center justify-end mt-1 space-x-1">
                          <span className="text-xs opacity-80">
                            {new Date(msg.sent_at || msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                          </span>
                          {isSender && <MessageStatusIndicator status={msg.status} />}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            {sendError && <p role="alert" className="px-4 pt-2 text-sm text-red-700">{sendError}</p>}
            <MessageInput
              newMessage={draft}
              disabled={sending || !historyLoaded}
              onMessageChange={handleMessageChange}
              onKeyPress={handleKeyPress}
              onSend={sendMessage}
              inputRef={inputRef}
              showEmojiPicker={state.showEmojiPicker}
              onToggleEmojiPicker={() => updateState({ showEmojiPicker: !state.showEmojiPicker })}
            />
          </div>
        )}

        {/* No conversation selected */}
        {!state.selectedConversation && (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-24 h-24 bg-gradient-to-r from-blue-100 to-purple-100 rounded-full flex items-center justify-center mb-6">
              <FiMessageSquare className="text-blue-500" size={40} />
            </div>
            <h3 className="text-xl font-semibold text-gray-800 mb-3">Select a conversation</h3>
            <p className="text-gray-600 max-w-md mb-6">
              Choose a conversation from the list to start messaging, or start a new conversation from a product page.
            </p>
            <button className="px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors font-medium">
              Browse Products
            </button>
          </div>
        )}
      </div>

      {/* Status Bar */}
      <div className="border-t border-gray-200 px-4 py-2 flex items-center justify-between text-xs text-gray-500 bg-gray-50">
        <div className="flex items-center space-x-2">
          <span className="flex items-center">
            <span className="w-2 h-2 bg-green-500 rounded-full mr-1"></span>
            {state.onlineUsers.length} online
          </span>
          <span>•</span>
          <span>{state.conversations.length} conversations</span>
        </div>
        <div className="flex items-center space-x-3">
          <span>Last updated: {new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
        </div>
      </div>
    </div>
  );
};

export default EnhancedMessagesTab;
