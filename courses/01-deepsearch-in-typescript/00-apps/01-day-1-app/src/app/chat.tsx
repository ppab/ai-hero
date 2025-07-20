"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { AlertCircle, Loader2, X } from "lucide-react";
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

    if (lastDataItem && isNewChat) {
      router.push(`?id=${chatId}`);
    }
  }, [data]);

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
                return (
                  <ChatMessage
                    key={index}
                    parts={message.parts ?? []}
                    role={message.role}
                    userName={userName}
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
              return (
                <ChatMessage
                  key={index}
                  parts={message.parts ?? []}
                  role={message.role}
                  userName={userName}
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
                placeholder="Say something..."
                autoFocus
                aria-label="Chat input"
                disabled={isLoading}
                className="flex-1 rounded border border-gray-700 bg-gray-800 p-2 text-gray-200 placeholder-gray-400 focus:border-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-400 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={isLoading || !input.trim()}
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
