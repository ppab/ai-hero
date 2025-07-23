"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { AlertCircle, Loader2, X, Clock } from "lucide-react";
import { ChatMessage } from "~/components/chat-message";
import { SignInModal } from "~/components/sign-in-modal";
import { StickToBottom } from "use-stick-to-bottom";
import type { Message } from "ai";

interface ChatProps {
  userName: string;
  isAuthenticated: boolean;
  chatId: string | undefined;
  isNewChat: boolean;
  initialMessages: Message[];
}

export const ChatPage = ({ isNewChat, initialMessages, chatId, userName, isAuthenticated }: ChatProps) => {
  const [showSignInModal, setShowSignInModal] = useState(false);
  const [showError, setShowError] = useState(true);
  const [rateLimitInfo, setRateLimitInfo] = useState<{
    isRateLimited: boolean;
    retryAfter: number;
    resetTime: number;
    remaining: number;
    maxRequests: number;
  } | null>(null);
  const [countdown, setCountdown] = useState<number>(0);
  const [rateLimitCleared, setRateLimitCleared] = useState<boolean>(false);
  
  const shouldStickToBottom = false;

  const {
    messages,
    input,
    handleInputChange,
    handleSubmit: originalHandleSubmit,
    isLoading,
    error,
    data//access data stream
  } = useChat({
    body: {
      chatId,
      isNewChat
    },
    initialMessages
  });

  const router = useRouter();

  useEffect(() => {
    const lastDataItem = data?.[data.length - 1];
    console.log("lastDataItem->>>",lastDataItem)

    if (lastDataItem) {
      // Handle new chat creation
      if (lastDataItem.type === "NEW_CHAT_CREATED" && isNewChat) {
        router.push(`?id=${chatId}`);
      }
      
      // Handle rate limit info - show immediately when received
      if (lastDataItem.type === "RATE_LIMIT_INFO") {
        const { remaining, resetTime, totalHits, maxRequests } = lastDataItem;
        
        if (remaining === 0) {
          const waitTime = Math.ceil((resetTime - Date.now()) / 1000);
          setRateLimitInfo({
            isRateLimited: true,
            retryAfter: waitTime,
            resetTime: resetTime,
            remaining: remaining,
            maxRequests: maxRequests,
          });
        } else {
          // Still show rate limit info but not as "rate limited"
          setRateLimitInfo({
            isRateLimited: false,
            retryAfter: 0,
            resetTime: resetTime,
            remaining: remaining,
            maxRequests: maxRequests,
          });
        }
      }
      
      // Handle live rate limit updates during waiting
      if (lastDataItem.type === "RATE_LIMIT_UPDATE") {
        const { timeRemaining } = lastDataItem;
        setCountdown(timeRemaining);
        
        // Update rate limit info if it exists
        if (rateLimitInfo) {
          setRateLimitInfo({
            ...rateLimitInfo,
            retryAfter: timeRemaining,
          });
        }
      }
      
      // Handle rate limit cleared
      if (lastDataItem.type === "RATE_LIMIT_CLEARED") {
        setRateLimitCleared(true);
        setCountdown(0);
        
        // Show green "cleared" state for 2 seconds, then hide
        setTimeout(() => {
          setRateLimitCleared(false);
          setRateLimitInfo(null);
        }, 1000);
      }
      
      // Handle rate limit failed
      if (lastDataItem.type === "RATE_LIMIT_FAILED") {
        setRateLimitInfo(null);
        setCountdown(0);
        // Could show an error message here
      }
    }
  }, [data, isNewChat, chatId, router]);


  // Countdown timer for rate limit
  useEffect(() => {
    if (rateLimitInfo?.isRateLimited) {
      const timer = setInterval(() => {
        const remaining = Math.max(0, Math.ceil((rateLimitInfo.resetTime - Date.now()) / 1000));
        setCountdown(remaining);
        
        if (remaining === 0) {
          setRateLimitInfo(null);
          setCountdown(0);
        }
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [rateLimitInfo]);

  // Log our messages
  console.log(messages);
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!isAuthenticated) {
      setShowSignInModal(true);
      return;
    }

    originalHandleSubmit(e);
  };

  return (
    <>
      <div className="flex flex-1 flex-col">
        {shouldStickToBottom ? (
          <StickToBottom className="mx-auto w-full max-w-[65ch] flex-1 overflow-y-auto p-4 scrollbar-thin scrollbar-track-gray-800 scrollbar-thumb-gray-600 hover:scrollbar-thumb-gray-500">
            <StickToBottom.Content
              role="log"
              aria-label="Chat messages"
            >
              {messages.map((message, index) => {
                const isLastAssistantMessage = message.role === 'assistant' && 
                  index === messages.length - 1;
                return (
                  <ChatMessage
                    key={index}
                    parts={message.parts ?? []}
                    role={message.role}
                    userName={userName}
                    rateLimitInfo={isLastAssistantMessage && (rateLimitInfo?.isRateLimited || rateLimitCleared) ? {
                      isRateLimited: rateLimitInfo?.isRateLimited ?? false,
                      countdown: countdown,
                      remaining: rateLimitInfo?.remaining ?? 0,
                      maxRequests: rateLimitInfo?.maxRequests ?? 0,
                      isCleared: rateLimitCleared
                    } : null}
                  />
                );
              })}
            </StickToBottom.Content>
          </StickToBottom>
        ) : (
          <div
            className="mx-auto w-full max-w-[65ch] flex-1 overflow-y-auto p-4 scrollbar-thin scrollbar-track-gray-800 scrollbar-thumb-gray-600 hover:scrollbar-thumb-gray-500"
            role="log"
            aria-label="Chat messages"
          >
            {messages.map((message, index) => {
              const isLastAssistantMessage = message.role === 'assistant' && 
                index === messages.length - 1;
              return (
                <ChatMessage
                  key={index}
                  parts={message.parts ?? []}
                  role={message.role}
                  userName={userName}
                  rateLimitInfo={isLastAssistantMessage && (rateLimitInfo?.isRateLimited || rateLimitCleared) ? {
                    isRateLimited: rateLimitInfo?.isRateLimited ?? false,
                    countdown: countdown,
                    remaining: rateLimitInfo?.remaining ?? 0,
                    maxRequests: rateLimitInfo?.maxRequests ?? 0,
                    isCleared: rateLimitCleared
                  } : null}
                />
              );
            })}
          </div>
        )}

        {error && showError && (
          <div className="mx-auto w-full max-w-[65ch] px-4">
            <div className="mb-4 flex items-center gap-3 rounded-lg border border-red-700 bg-red-800/20 p-4">
              <AlertCircle className="size-5 text-red-400 flex-shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-medium text-red-400">Error</p>
                <p className="text-sm text-red-300">{error.message}</p>
              </div>
              <button
                onClick={() => setShowError(false)}
                className="text-red-400 hover:text-red-300"
                aria-label="Dismiss error"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>
        )}


        <div className="border-t border-gray-700">
          <form
            onSubmit={handleSubmit}
            className="mx-auto max-w-[65ch] p-4"
          >
            <div className="flex gap-2">
              <input
                value={input}
                onChange={handleInputChange}
                placeholder={rateLimitInfo?.isRateLimited ? `Rate limited - wait ${countdown}s` : "Say something..."}
                autoFocus
                aria-label="Chat input"
                disabled={isLoading || rateLimitInfo?.isRateLimited}
                className="flex-1 rounded border border-gray-700 bg-gray-800 p-2 text-gray-200 placeholder-gray-400 focus:border-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-400 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={isLoading || !input.trim() || rateLimitInfo?.isRateLimited}
                className="rounded bg-gray-700 px-4 py-2 text-white hover:bg-gray-600 focus:border-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-400 disabled:opacity-50 disabled:hover:bg-gray-700"
              >
                {isLoading ? <Loader2 className="size-4 animate-spin" /> : "Send"}
              </button>
            </div>
          </form>
        </div>
      </div>

      <SignInModal isOpen={showSignInModal} onClose={() => setShowSignInModal(false)} />
    </>
  );
};
