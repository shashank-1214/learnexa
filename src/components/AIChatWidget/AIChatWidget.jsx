import React, { useState, useEffect, useRef } from 'react';
import { FiMessageSquare, FiX, FiSend, FiCpu } from 'react-icons/fi';
import chatbotData from '../../data/chatbotData.json';
import './AIChatWidget.css';

const AIChatWidget = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  /* ── Auto-scroll to latest message ── */
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  /* ── Focus input when chat opens ── */
  useEffect(() => {
    if (isOpen && inputRef.current) {
      const timer = setTimeout(() => inputRef.current?.focus(), 320);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  /* ── Time-based greeting on first open ── */
  useEffect(() => {
    if (!isOpen || messages.length > 0) return;

    const hour = new Date().getHours();
    let period;
    if (hour >= 5 && hour < 12) period = 'morning';
    else if (hour >= 12 && hour < 17) period = 'afternoon';
    else if (hour >= 17 && hour < 21) period = 'evening';
    else period = 'night';

    const greeting = chatbotData.greetings[period];
    setIsTyping(true);

    const timer = setTimeout(() => {
      setIsTyping(false);
      setMessages([{ role: 'bot', text: greeting.message, id: Date.now() }]);
      setShowSuggestions(true);
    }, 900);

    return () => clearTimeout(timer);
  }, [isOpen, messages.length]);

  /* ── Normalize query text ── */
  const normalizeQuery = (text) =>
    text.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();

  /* ── Keyword-based FAQ matching ── */
  const findAnswer = (query) => {
    const normalized = normalizeQuery(query);
    const words = normalized.split(/\s+/);

    let bestMatch = null;
    let bestScore = 0;

    for (const faq of chatbotData.faqs) {
      const score = faq.keywords.filter((kw) =>
        words.some((w) => w.includes(kw) || kw.includes(w))
      ).length;
      if (score > bestScore) {
        bestScore = score;
        bestMatch = faq;
      }
    }

    if (bestScore >= 1) return { answer: bestMatch.answer, fallback: false };
    return { answer: chatbotData.fallback, fallback: true };
  };

  /* ── Send message handler ── */
  const sendMessage = (text) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const userMsg = { role: 'user', text: trimmed, id: Date.now() };
    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setShowSuggestions(false);
    setIsTyping(true);

    const delay = 600 + Math.random() * 400;
    setTimeout(() => {
      const { answer, fallback } = findAnswer(trimmed);
      setIsTyping(false);
      setMessages((prev) => [
        ...prev,
        { role: 'bot', text: answer, id: Date.now() + 1 },
      ]);
      if (fallback) setShowSuggestions(true);
    }, delay);
  };

  /* ── Enter key support ── */
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(inputValue);
    }
  };

  /* ── Toggle chat open/close ── */
  const handleToggle = () => {
    setIsOpen((prev) => !prev);
  };

  return (
    <>
      {/* ────────────── Floating Action Button ────────────── */}
      <button
        id="fluxai-fab-btn"
        className={`fluxai-fab${isOpen ? ' fluxai-fab--open' : ''}`}
        onClick={handleToggle}
        aria-label={isOpen ? 'Close AI Chat' : 'Open AI Chat'}
        title={isOpen ? 'Close FluxAI' : 'Chat with FluxAI'}
      >
        {!isOpen && <span className="fluxai-fab-pulse" aria-hidden="true" />}
        {isOpen ? (
          <FiX className="fluxai-fab-icon" />
        ) : (
          <FiMessageSquare className="fluxai-fab-icon" />
        )}
      </button>

      {/* ────────────── Chat Window ────────────── */}
      <div
        id="fluxai-chat-window"
        className={`fluxai-window${isOpen ? ' fluxai-window--visible' : ''}`}
        role="dialog"
        aria-label="FluxAI Chat"
        aria-hidden={!isOpen}
      >
        {/* Header */}
        <div className="fluxai-header">
          <div className="fluxai-header-left">
            <div className="fluxai-avatar-wrap" aria-hidden="true">
              <FiCpu className="fluxai-avatar-icon" />
              <span className="fluxai-status-pulse" />
            </div>
            <div className="fluxai-header-info">
              <span className="fluxai-bot-name">FluxAI Helper</span>
              <span className="fluxai-bot-subtitle">AI Assistant • Online</span>
            </div>
          </div>
          <button
            id="fluxai-close-btn"
            className="fluxai-header-close"
            onClick={handleToggle}
            aria-label="Close chat"
          >
            <FiX />
          </button>
        </div>

        {/* Messages area */}
        <div
          className="fluxai-messages"
          id="fluxai-messages-container"
          role="log"
          aria-live="polite"
        >
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`fluxai-msg fluxai-msg--${msg.role}`}
            >
              {msg.role === 'bot' && (
                <div className="fluxai-bot-icon" aria-hidden="true">
                  <FiCpu />
                </div>
              )}
              <div className="fluxai-bubble">{msg.text}</div>
            </div>
          ))}

          {/* Typing indicator */}
          {isTyping && (
            <div className="fluxai-msg fluxai-msg--bot">
              <div className="fluxai-bot-icon" aria-hidden="true">
                <FiCpu />
              </div>
              <div className="fluxai-bubble fluxai-typing" aria-label="Bot is typing">
                <span />
                <span />
                <span />
              </div>
            </div>
          )}

          {/* Quick suggestion pills */}
          {showSuggestions && !isTyping && (
            <div className="fluxai-suggestions" role="group" aria-label="Quick questions">
              {chatbotData.suggestions.map((s, i) => (
                <button
                  key={i}
                  id={`fluxai-suggestion-${i}`}
                  className="fluxai-pill"
                  onClick={() => sendMessage(s)}
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Footer / Input */}
        <div className="fluxai-footer">
          <input
            ref={inputRef}
            id="fluxai-input-field"
            className="fluxai-input"
            type="text"
            placeholder="Ask me anything..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            aria-label="Chat message input"
            autoComplete="off"
          />
          <button
            id="fluxai-send-btn"
            className={`fluxai-send${inputValue.trim() ? ' fluxai-send--active' : ''}`}
            onClick={() => sendMessage(inputValue)}
            disabled={!inputValue.trim()}
            aria-label="Send message"
          >
            <FiSend />
          </button>
        </div>
      </div>
    </>
  );
};

export default AIChatWidget;
