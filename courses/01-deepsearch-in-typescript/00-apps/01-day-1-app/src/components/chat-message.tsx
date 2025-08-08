import ReactMarkdown, { type Components } from "react-markdown";
import type {Message} from "ai"
import { Clock, CheckCircle } from "lucide-react";

export type MessagePart = NonNullable<
  Message["parts"]
>[number];

interface ChatMessageProps {
  role: string;
  userName: string;
  parts: MessagePart[];
  rateLimitInfo?: {
    isRateLimited: boolean;
    countdown: number;
    remaining: number;
    maxRequests: number;
    isCleared?: boolean;
  } | null;
}

const components: Components = {
  // Override default elements with custom styling
  p: ({ children }) => <p className="mb-4 first:mt-0 last:mb-0">{children}</p>,
  ul: ({ children }) => <ul className="mb-4 list-disc pl-4">{children}</ul>,
  ol: ({ children }) => <ol className="mb-4 list-decimal pl-4">{children}</ol>,
  li: ({ children }) => <li className="mb-1">{children}</li>,
  code: ({ className, children, ...props }) => (
    <code className={`${className ?? ""}`} {...props}>
      {children}
    </code>
  ),
  pre: ({ children }) => (
    <pre className="mb-4 overflow-x-auto rounded-lg bg-gray-700 p-4">
      {children}
    </pre>
  ),
  a: ({ children, ...props }) => (
    <a
      className="text-blue-400 underline"
      target="_blank"
      rel="noopener noreferrer"
      {...props}
    >
      {children}
    </a>
  ),
};

const Markdown = ({ children }: { children: string }) => {
  return <ReactMarkdown className={'text-white'} components={components}>{children}</ReactMarkdown>;
};

const ToolInvocation = ({
                          part,
                        }: {
  part: Extract<MessagePart, { type: "tool-invocation" }>;
}) => {
  const { toolInvocation } = part;
  const { state, toolName, args } = toolInvocation;

  return (
    <div className="mb-4 rounded-lg border border-gray-700 bg-white p-4">
      <div className="mb-2 flex items-center gap-2">
        <span className="text-sm font-medium text-gray-6  00">Tool:</span>
        <span className="text-sm text-gray-400">{toolName}</span>
      </div>
      <div className="mb-2">
        <span className="text-sm font-medium text-gray-400">State:</span>
        <span className="ml-2 text-sm text-gray-300">{state}</span>
      </div>
      <div className="mb-2">
        <span className="text-sm font-medium text-gray-400">Arguments:</span>
        <pre className="mt-1 overflow-x-auto rounded bg-gray-100 p-2 text-sm text-gray-400">
          {JSON.stringify(args, null, 2)}
        </pre>
      </div>
      {toolInvocation.state === "result" && toolInvocation.result && (
        <div>
          <span className="text-sm font-medium text-gray-400">Result:SUCCESS</span>
          {/*<pre className="mt-1 overflow-x-auto rounded bg-gray-100 p-2 text-sm text-gray-400">*/}
          {/*  {JSON.stringify(toolInvocation.result, null, 2)}*/}
          {/*</pre>*/}
        </div>
      )}
    </div>
  );
};

const Source = ({
  part,
}: {
  part: Extract<MessagePart, { type: "source" }>;
}) => {
  const { source } = part;

  return (
    <div className="mb-4 rounded-lg border border-blue-700 bg-blue-800/20 p-4">
      <div className="mb-2 flex items-center gap-2">
        <span className="text-sm font-medium text-blue-400">Source:</span>
        <a 
          href={source.url} 
          target="_blank" 
          rel="noopener noreferrer"
          className="text-sm text-blue-300 hover:text-blue-200 underline"
        >
          {source.title || source.url}
        </a>
      </div>
      {source.title && (
        <div className="text-sm text-gray-300">
          {source.title}
        </div>
      )}
    </div>
  );
};


const RateLimitDisplay = ({ rateLimitInfo }: { rateLimitInfo: NonNullable<ChatMessageProps['rateLimitInfo']> }) => {
  const isCleared = rateLimitInfo.isCleared;
  const isRateLimited = rateLimitInfo.isRateLimited && !isCleared;
  
  const colorClasses = isCleared 
    ? "border-green-700 bg-green-800/20"
    : "border-yellow-700 bg-yellow-800/20";
  
  const iconColorClass = isCleared ? "text-green-400" : "text-yellow-400";
  const titleColorClass = isCleared ? "text-green-400" : "text-yellow-400";
  const textColorClass = isCleared ? "text-green-300" : "text-yellow-300";
  
  return (
    <div className={`mt-3 flex items-center gap-3 rounded-lg border p-3 ${colorClasses}`}>
      {isCleared ? (
        <CheckCircle className={`size-4 flex-shrink-0 ${iconColorClass}`} />
      ) : (
        <Clock className={`size-4 flex-shrink-0 ${iconColorClass}`} />
      )}
      <div className="flex-1">
        <p className={`text-xs font-medium ${titleColorClass}`}>
          {isCleared ? "Rate Limit Cleared" : isRateLimited ? "Rate Limited" : "Rate Limit Status"}
        </p>
        <p className={`text-xs ${textColorClass}`}>
          {isCleared 
            ? "You can now send messages freely"
            : isRateLimited 
              ? `Please wait ${rateLimitInfo.countdown} seconds before sending another message`
              : `${rateLimitInfo.remaining}/${rateLimitInfo.maxRequests} requests remaining`
          }
        </p>
      </div>
    </div>
  );
};

export const ChatMessage = ({ role, userName, parts, rateLimitInfo }: ChatMessageProps) => {
  const isAI = role === "assistant";

  return (
    <div className="mb-6">
      <div
        className={`rounded-lg p-4 shadow-xl ${
          isAI ? " bg-[#754093] text-white" : "bg-gray-800 text-gray-700"
        }`}
      >
        <p className={"mb-2 text-sm font-semibold text-white "}>
          {isAI ? "MonitorApp_AI" : 'user'}
        </p>

        <div className="prose prose-invert max-w-none">
          {parts.map((part,index)=>{
            if(part.type==='text'){
              return <Markdown key={index}>{part.text}</Markdown>
            }if(part.type==='tool-invocation'){
              return  <ToolInvocation  key={index} part={part}/>
            }if(part.type==='source'){
              return  <Source  key={index} part={part}/>
            }
          })}
        </div>
        
        
        {rateLimitInfo && <RateLimitDisplay rateLimitInfo={rateLimitInfo} />}
      </div>
    </div>
  );
};
