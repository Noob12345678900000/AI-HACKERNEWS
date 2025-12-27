import { useState, useCallback } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CommentItem } from "@/components/CommentItem";
import { 
  ExternalLink, ChevronUp, User, Clock, MessageSquare, Sparkles, 
  Brain, Lightbulb, HelpCircle, Send, Loader2, X, Wand2, Zap
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { supabase } from "@/integrations/supabase/client";

interface Post {
  id: string;
  hn_id: number;
  title: string;
  url: string | null;
  author: string;
  points: number;
  ai_context: string | null;
  created_at: string;
}

interface Comment {
  id: string;
  author: string;
  content: string;
  points: number;
  created_at: string;
}

interface PostModalProps {
  post: Post | null;
  comments: Comment[];
  open: boolean;
  onClose: () => void;
}

function getDomain(url: string | null): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname.replace('www.', '');
  } catch {
    return null;
  }
}

export function PostModal({ post, comments, open, onClose }: PostModalProps) {
  const [question, setQuestion] = useState("");
  const [aiResponse, setAiResponse] = useState<string | null>(null);
  const [isAsking, setIsAsking] = useState(false);
  const [isGettingContext, setIsGettingContext] = useState(false);
  const [extendedContext, setExtendedContext] = useState<string | null>(null);

  const askAI = useCallback(async (prompt: string) => {
    if (!post) return;
    setIsAsking(true);
    setAiResponse(null);
    
    try {
      const fullPrompt = encodeURIComponent(
        `Context: The article "${post.title}" ${post.url ? `from ${post.url}` : ''}. ${post.ai_context || ''}\n\nQuestion: ${prompt}\n\nProvide a helpful, insightful answer in 2-3 sentences.`
      );
      
      const response = await fetch(`https://text.pollinations.ai/openai/${fullPrompt}`);
      if (!response.ok) throw new Error('Failed to get AI response');
      
      const text = await response.text();
      setAiResponse(text.trim());
    } catch (error) {
      setAiResponse("Sorry, I couldn't process that request. Please try again.");
    } finally {
      setIsAsking(false);
    }
  }, [post]);

  const getMoreContext = useCallback(async () => {
    if (!post) return;
    setIsGettingContext(true);
    
    try {
      const prompt = encodeURIComponent(
        `Provide detailed background context about "${post.title}" in 4-5 sentences. Include historical context, key players, and why this matters for the tech industry.`
      );
      
      const response = await fetch(`https://text.pollinations.ai/openai/${prompt}`);
      if (!response.ok) throw new Error('Failed');
      
      setExtendedContext((await response.text()).trim());
    } catch {
      setExtendedContext("Could not fetch extended context.");
    } finally {
      setIsGettingContext(false);
    }
  }, [post]);

  const quickQuestions = [
    { icon: Lightbulb, text: "Why is this important?" },
    { icon: HelpCircle, text: "Explain like I'm 5" },
    { icon: Zap, text: "Key takeaways?" },
  ];

  if (!post) return null;

  const domain = getDomain(post.url);
  const timeAgo = formatDistanceToNow(new Date(post.created_at), { addSuffix: true });

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-4xl h-[90vh] p-0 gap-0 glass-card overflow-hidden">
        <div className="flex flex-col h-full">
          {/* Header */}
          <DialogHeader className="p-6 pb-4 border-b border-border/50 bg-gradient-to-b from-secondary/50 to-transparent">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <DialogTitle className="text-xl font-bold leading-tight mb-2">
                  {post.url ? (
                    <a 
                      href={post.url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="hn-link inline-flex items-start gap-2 group"
                    >
                      {post.title}
                      <ExternalLink className="w-4 h-4 mt-1 opacity-50 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                    </a>
                  ) : (
                    post.title
                  )}
                </DialogTitle>
                
                {domain && (
                  <span className="hn-domain text-sm">({domain})</span>
                )}
                
                <div className="hn-meta flex flex-wrap items-center gap-x-3 gap-y-1 mt-2">
                  <span className="flex items-center gap-1 font-medium text-primary">
                    <ChevronUp className="w-4 h-4" />
                    {post.points} points
                  </span>
                  <span className="flex items-center gap-1">
                    <User className="w-4 h-4" />
                    {post.author}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    {timeAgo}
                  </span>
                  <span className="flex items-center gap-1">
                    <MessageSquare className="w-4 h-4" />
                    {comments.length} comments
                  </span>
                </div>
              </div>
            </div>
          </DialogHeader>

          {/* Content */}
          <ScrollArea className="flex-1">
            <div className="p-6 space-y-6">
              {/* AI Context Card */}
              {(post.ai_context || extendedContext) && (
                <div className="ai-context-card animate-fade-in">
                  <div className="relative z-10">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="ai-badge">
                        <Sparkles className="w-3.5 h-3.5" />
                        AI Context
                      </div>
                    </div>
                    <p className="text-foreground leading-relaxed">
                      {post.ai_context}
                    </p>
                    {extendedContext && (
                      <div className="mt-4 pt-4 border-t border-primary/20">
                        <div className="flex items-center gap-2 mb-2">
                          <Brain className="w-4 h-4 text-primary" />
                          <span className="text-sm font-medium text-primary">Extended Context</span>
                        </div>
                        <p className="text-foreground/90 leading-relaxed">
                          {extendedContext}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* AI Actions */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                  <Wand2 className="w-4 h-4" />
                  AI Actions
                </h3>
                
                {/* Get More Context Button */}
                <Button
                  onClick={getMoreContext}
                  disabled={isGettingContext}
                  variant="outline"
                  className="w-full glow-button justify-start gap-3 h-12"
                >
                  {isGettingContext ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Brain className="w-5 h-5 text-primary" />
                  )}
                  <span>{isGettingContext ? "Analyzing..." : "Get Deep Context"}</span>
                </Button>

                {/* Quick Questions */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {quickQuestions.map(({ icon: Icon, text }) => (
                    <Button
                      key={text}
                      onClick={() => askAI(text)}
                      disabled={isAsking}
                      variant="secondary"
                      size="sm"
                      className="justify-start gap-2 h-10"
                    >
                      <Icon className="w-4 h-4" />
                      <span className="truncate">{text}</span>
                    </Button>
                  ))}
                </div>

                {/* Custom Question */}
                <div className="flex gap-2">
                  <Input
                    placeholder="Ask anything about this post..."
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && question.trim() && askAI(question)}
                    className="flex-1"
                  />
                  <Button
                    onClick={() => askAI(question)}
                    disabled={!question.trim() || isAsking}
                    className="glow-button gap-2"
                  >
                    {isAsking ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    Ask
                  </Button>
                </div>

                {/* AI Response */}
                {aiResponse && (
                  <div className="p-4 rounded-xl bg-secondary/80 border border-border animate-slide-up">
                    <div className="flex items-center gap-2 mb-2">
                      <Sparkles className="w-4 h-4 text-primary" />
                      <span className="text-sm font-medium">AI Response</span>
                    </div>
                    <p className="text-foreground leading-relaxed">{aiResponse}</p>
                  </div>
                )}
              </div>

              {/* Comments Section */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                  <MessageSquare className="w-4 h-4" />
                  Comments ({comments.length})
                  <span className="ai-badge text-xs py-0.5">AI Generated</span>
                </h3>
                
                {comments.length > 0 ? (
                  <div className="space-y-3">
                    {comments.map((comment, index) => (
                      <CommentItem key={comment.id} comment={comment} index={index} />
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-center py-8">
                    No comments yet
                  </p>
                )}
              </div>
            </div>
          </ScrollArea>
        </div>
      </DialogContent>
    </Dialog>
  );
}
