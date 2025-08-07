import { PlusIcon } from "lucide-react";
import Link from "next/link";
import { auth } from "~/server/auth/index.ts";
import { ChatPage } from "./chat.tsx";
import { AuthButton } from "../components/auth-button.tsx";
import { getChats, getChat } from "~/server/db/queries";
import type { Message } from "ai";
export function MenuBarHeaderIcon() {
  return (
    <div className={"mx-auto flex items-center justify-center"}>
      <svg
        width="40"
        height="40"
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M13.1385 20.6975H8.86151C8.30923 20.6975 7.86151 21.1452 7.86151 21.6975V27.3025C7.86151 27.8548 8.30923 28.3025 8.86151 28.3025H13.1385C13.6908 28.3025 14.1385 27.8548 14.1385 27.3025V21.6975C14.1385 21.1452 13.6908 20.6975 13.1385 20.6975Z"
          fill="#50E3C2"
        />
        <path
          d="M22.1385 15.6975H17.8615C17.3092 15.6975 16.8615 16.1452 16.8615 16.6975V27.3025C16.8615 27.8548 17.3092 28.3025 17.8615 28.3025H22.1385C22.6908 28.3025 23.1385 27.8548 23.1385 27.3025V16.6975C23.1385 16.1452 22.6908 15.6975 22.1385 15.6975Z"
          fill="#C38CF3"
        />
        <path
          d="M31.1385 11.6975H26.8615C26.3092 11.6975 25.8615 12.1452 25.8615 12.6975V27.3025C25.8615 27.8548 26.3092 28.3025 26.8615 28.3025H31.1385C31.6908 28.3025 32.1385 27.8548 32.1385 27.3025V12.6975C32.1385 12.1452 31.6908 11.6975 31.1385 11.6975Z"
          fill="#6EB5FF"
        />
      </svg>
    </div>
  );
}

export default async function HomePage({
                                         searchParams,
                                       }: {
  searchParams: Promise<{ id?: string }>;
}) {
  const session = await auth();
  const userName = session?.user?.name ?? "Guest";
  const isAuthenticated = !!session?.user;
  const { id: chatIdFromUrl } = await searchParams;

  const chatId=chatIdFromUrl??crypto.randomUUID()
  const isNewChat=!chatIdFromUrl
  // Fetch chats if user is authenticated
  const chats =
    isAuthenticated && session.user?.id
      ? await getChats({ userId: session.user.id })
      : [];

  // Fetch active chat if chatId is present and user is authenticated
  const activeChat =
    chatId && isAuthenticated && session.user?.id
      ? await getChat({ userId: session.user.id, chatId })
      : null;

  // Map the messages to the correct format for useChat
  const initialMessages =
    activeChat?.messages.map((msg) => ({
      id: msg.id,
      role: msg.role as "user" | "assistant",
      parts: msg.content as Message["parts"],
      content: "",
    })) ?? [];

  return (
    <div className="flex h-screen  ">
      {/* Sidebar */}
      <div className="flex w-64 flex-col border-r border-gray-700 bg-white">
        <div className="p-4">
          <div className="flex items-center justify-between">
            <div className={"flex gap-2 items-center"}>
<div className={"w-[100px]"}>

           <img src={"https://sistema.melypackaging.com/static/media/logo-mely.6e3208ff2a2213d30233b9243cb3d3bb.svg"} alt={"none"}/>
</div>
            </div>
            {isAuthenticated && (
              <Link
                href="/"
                className="flex size-8 items-center justify-center rounded-lg bg-gray-800 text-gray-300 hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-400"
                title="New Chat"
              >
                <PlusIcon className="size-5" />
              </Link>
            )}
          </div>
        </div>
        <div className="-mt-1 flex-1 space-y-2 overflow-y-auto px-4 pt-1 scrollbar-thin scrollbar-track-gray-800 scrollbar-thumb-gray-600">
          {chats.length > 0 ? (
            chats.map((chat) => (
              <div key={chat.id} className="flex items-center gap-2">
                <Link
                  href={`/?id=${chat.id}`}
                  className={`flex-1 rounded-lg p-3 text-left text-sm text-white focus:outline-none focus:ring-1 focus:ring-white ${
                    chat.id === chatId
                      ? "bg-orange-500 text-white"
                      : "hover:text-white bg-orange-300"
                  }`}
                >
                  {chat.title}
                </Link>
              </div>
            ))
          ) : (
            <p className="text-sm text-white/50">
              {isAuthenticated
                ? "No chats yet. Start a new conversation!"
                : "Sign in to start chatting"}
            </p>
          )}
        </div>
        <div className="p-4">
          <AuthButton
            isAuthenticated={isAuthenticated}
            userImage={session?.user?.image}
          />
        </div>
      </div>

      <ChatPage
        key={chatId}
        userName={userName}
        isNewChat={isNewChat}
        isAuthenticated={isAuthenticated}
        chatId={chatId}
        initialMessages={initialMessages}
      />
    </div>
  );
}