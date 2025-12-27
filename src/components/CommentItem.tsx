import { ChevronUp, Clock } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface Comment {
  id: string;
  author: string;
  content: string;
  points: number;
  created_at: string;
}

interface CommentItemProps {
  comment: Comment;
  index: number;
}

export function CommentItem({ comment, index }: CommentItemProps) {
  const timeAgo = formatDistanceToNow(new Date(comment.created_at), { addSuffix: true });

  return (
    <div 
      className="hn-comment animate-fade-in bg-secondary/30 rounded-lg"
      style={{ animationDelay: `${index * 30}ms` }}
    >
      {/* Comment Header */}
      <div className="hn-meta flex items-center gap-2 mb-2">
        <button className="hn-upvote p-0.5 rounded hover:bg-primary/10">
          <ChevronUp className="w-3.5 h-3.5" />
        </button>
        <span className="font-semibold text-foreground">{comment.author}</span>
        <span className="flex items-center gap-1 text-xs">
          <Clock className="w-3 h-3" />
          {timeAgo}
        </span>
        <span className="text-xs px-1.5 py-0.5 rounded bg-primary/10 text-primary font-medium">
          {comment.points} pts
        </span>
      </div>
      
      {/* Comment Content */}
      <p className="text-sm text-foreground/90 leading-relaxed whitespace-pre-wrap pl-1">
        {comment.content}
      </p>
    </div>
  );
}
