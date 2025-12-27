import { ChevronUp, MessageSquare, ExternalLink, Sparkles, Clock, User, ArrowUpRight } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface Post {
  id: string;
  hn_id: number;
  title: string;
  url: string | null;
  author: string;
  points: number;
  ai_context: string | null;
  created_at: string;
  comment_count?: number;
}

interface PostItemProps {
  post: Post;
  index: number;
  onClick: () => void;
}

function getDomain(url: string | null): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname.replace('www.', '');
  } catch {
    return null;
  }
}

export function PostItem({ post, index, onClick }: PostItemProps) {
  const domain = getDomain(post.url);
  const timeAgo = formatDistanceToNow(new Date(post.created_at), { addSuffix: true });

  return (
    <article 
      className="hn-post-item animate-fade-in group"
      style={{ animationDelay: `${index * 40}ms` }}
      onClick={onClick}
    >
      <div className="flex gap-3 sm:gap-4">
        {/* Rank & Upvote */}
        <div className="flex flex-col items-center gap-1.5 pt-0.5 min-w-[44px]">
          <span className="text-sm text-muted-foreground font-mono font-medium">{index + 1}.</span>
          <button 
            className="hn-upvote p-1.5 rounded-lg hover:bg-primary/10 group/upvote"
            onClick={(e) => e.stopPropagation()}
          >
            <ChevronUp className="w-5 h-5 group-hover/upvote:text-primary transition-colors" />
          </button>
          <span className="text-xs font-medium text-primary">{post.points}</span>
        </div>
        
        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* Title Row */}
          <div className="flex items-start gap-2">
            <h2 className="text-base font-semibold leading-snug group-hover:text-primary transition-colors">
              {post.title}
            </h2>
            <ArrowUpRight className="w-4 h-4 mt-1 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
          </div>
          
          {/* Domain */}
          {domain && (
            <a 
              href={post.url!} 
              target="_blank" 
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="hn-domain inline-flex items-center gap-1 hover:text-primary transition-colors mt-0.5"
            >
              ({domain})
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
          
          {/* Meta Row */}
          <div className="hn-meta mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="flex items-center gap-1">
              <User className="w-3.5 h-3.5" />
              {post.author}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {timeAgo}
            </span>
            <span className="flex items-center gap-1 text-primary/80">
              <MessageSquare className="w-3.5 h-3.5" />
              {post.comment_count ?? 0} comments
            </span>
          </div>
          
          {/* AI Context Preview */}
          {post.ai_context && (
            <div className="mt-3 p-3 rounded-lg bg-gradient-to-r from-primary/5 to-transparent border-l-2 border-primary/40">
              <div className="flex items-center gap-1.5 mb-1">
                <Sparkles className="w-3.5 h-3.5 text-primary" />
                <span className="text-xs font-medium text-primary">AI Context</span>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed line-clamp-2">
                {post.ai_context}
              </p>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
