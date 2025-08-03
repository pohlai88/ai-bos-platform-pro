import React, { useState, useRef, useEffect } from 'react';

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
  model?: string;
  confidence?: number;
  processingTime?: number;
  cost?: number;
}

interface AIChatInterfaceProps {
  models?: string[];
  onSend?: (message: string, model: string) => void;
  className?: string;
}

export function AIChatInterface({ 
  models = ['llama2', 'codellama', 'mistral'], 
  onSend,
  className = '' 
}: AIChatInterfaceProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [selectedModel, setSelectedModel] = useState(models[0] || 'llama2');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!inputText.trim() || isLoading) return;

    const userMessage: Message = {
      id: `user_${Date.now()}`,
      text: inputText,
      isUser: true,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/ai/ask', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('authToken') || 'demo-token'}`
        },
        body: JSON.stringify({
          query: inputText,
          model: selectedModel,
          maxLength: 1000,
          contentFiltering: true
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      const aiMessage: Message = {
        id: `ai_${Date.now()}`,
        text: data.data.response,
        isUser: false,
        timestamp: new Date(),
        model: data.data.model,
        confidence: data.data.confidence,
        processingTime: data.data.processingTime,
        cost: data.data.cost?.totalCost
      };

      setMessages(prev => [...prev, aiMessage]);
      
      if (onSend) {
        onSend(inputText, selectedModel);
      }
    } catch (error) {
      console.error('Error sending message:', error);
      const errorMessage: Message = {
        id: `error_${Date.now()}`,
        text: `Error: ${error instanceof Error ? error.message : 'Failed to get response'}`,
        isUser: false,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className={`ai-chat-interface ${className}`}>
      {/* Model Selection */}
      <div className="model-selector mb-4 p-3 bg-gray-50 rounded-lg">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          AI Model:
        </label>
        <select
          value={selectedModel}
          onChange={(e) => setSelectedModel(e.target.value)}
          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        >
          {models.map(model => (
            <option key={model} value={model}>
              {model.charAt(0).toUpperCase() + model.slice(1)}
            </option>
          ))}
        </select>
      </div>

      {/* Messages */}
      <div className="messages-container h-96 overflow-y-auto border border-gray-200 rounded-lg p-4 mb-4 bg-white">
        {messages.length === 0 ? (
          <div className="text-center text-gray-500 mt-8">
            <p>Start a conversation with AI!</p>
            <p className="text-sm mt-2">Try asking: "What is artificial intelligence?"</p>
          </div>
        ) : (
          messages.map(message => (
            <div
              key={message.id}
              className={`message mb-4 ${message.isUser ? 'text-right' : 'text-left'}`}
            >
              <div
                className={`inline-block max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                  message.isUser
                    ? 'bg-blue-500 text-white'
                    : 'bg-gray-100 text-gray-800'
                }`}
              >
                <p className="text-sm">{message.text}</p>
                {!message.isUser && message.model && (
                  <div className="text-xs mt-2 opacity-75">
                    <span className="font-medium">Model:</span> {message.model}
                    {message.confidence && (
                      <span className="ml-2">
                        <span className="font-medium">Confidence:</span> {(message.confidence * 100).toFixed(1)}%
                      </span>
                    )}
                    {message.processingTime && (
                      <span className="ml-2">
                        <span className="font-medium">Time:</span> {message.processingTime}ms
                      </span>
                    )}
                    {message.cost !== undefined && (
                      <span className="ml-2">
                        <span className="font-medium">Cost:</span> ${message.cost.toFixed(6)}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))
        )}
        {isLoading && (
          <div className="message text-left">
            <div className="inline-block bg-gray-100 text-gray-800 px-4 py-2 rounded-lg">
              <div className="flex items-center space-x-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>
                <span className="text-sm">AI is thinking...</span>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="input-container flex space-x-2">
        <textarea
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Type your message here..."
          className="flex-1 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
          rows={3}
          disabled={isLoading}
        />
        <button
          onClick={handleSend}
          disabled={!inputText.trim() || isLoading}
          className="px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
        >
          {isLoading ? 'Sending...' : 'Send'}
        </button>
      </div>

      {/* Status */}
      <div className="status mt-4 text-sm text-gray-600">
        <p>Using {selectedModel} model • {messages.length} messages</p>
        {messages.some(m => m.cost !== undefined) && (
          <p>Total cost: ${messages.reduce((sum, m) => sum + (m.cost || 0), 0).toFixed(6)}</p>
        )}
      </div>
    </div>
  );
} 