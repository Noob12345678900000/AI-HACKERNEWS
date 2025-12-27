import { useState, useEffect, useRef, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Header } from "@/components/Header";
import { PostItem } from "@/components/PostItem";
import { PostModal } from "@/components/PostModal";
import { PostSkeleton } from "@/components/PostSkeleton";
import { useToast } from "@/hooks/use-toast";
import { Sparkles, Newspaper, Zap, Pause, Play, TrendingUp, Clock, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";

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

interface Comment {
  id: string;
  post_id: string;
  author: string;
  content: string;
  points: number;
  created_at: string;
}

export default function Index() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [autoSync, setAutoSync] = useState(false);
  const [syncCount, setSyncCount] = useState(0);
  const [lastPost, setLastPost] = useState<string | null>(null);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [selectedPostComments, setSelectedPostComments] = useState<Comment[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const { toast } = useToast();

  const fetchPosts = async () => {
    try {
      const { data: postsData, error: postsError } = await supabase
        .from('posts')
        .select('*')
        .order('processed_at', { ascending: false })
        .limit(50);

      if (postsError) throw postsError;

      if (postsData && postsData.length > 0) {
        const postIds = postsData.map(p => p.id);
        const { data: commentCounts } = await supabase
          .from('comments')
          .select('post_id')
          .in('post_id', postIds);

        const countMap = new Map<string, number>();
        commentCounts?.forEach(c => {
          countMap.set(c.post_id, (countMap.get(c.post_id) || 0) + 1);
        });

        const postsWithCounts = postsData.map(p => ({
          ...p,
          comment_count: countMap.get(p.id) || 0
        }));

        setPosts(postsWithCounts);
      } else {
        setPosts([]);
      }
    } catch (error) {
      console.error('Error fetching posts:', error);
    } finally {
      setLoading(false);
    }
  };

  const openPost = useCallback(async (post: Post) => {
    setSelectedPost(post);
    setModalOpen(true);
    
    // Fetch comments
    const { data: comments } = await supabase
      .from('comments')
      .select('*')
      .eq('post_id', post.id)
      .order('points', { ascending: false });
    
    setSelectedPostComments(comments || []);
  }, []);

  const syncSinglePost = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('sync-single-post');
      
      if (error) throw error;

      if (data.post) {
        setSyncCount(prev => prev + 1);
        setLastPost(data.post.title);
        await fetchPosts();
      }
      
      return data;
    } catch (error) {
      console.error('Sync error:', error);
      return null;
    }
  };

  const toggleAutoSync = () => {
    if (autoSync) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      setAutoSync(false);
      toast({
        title: "Auto-sync stopped",
        description: `Synced ${syncCount} posts total`,
      });
    } else {
      setAutoSync(true);
      setSyncCount(0);
      toast({
        title: "Auto-sync started",
        description: "Fetching 1 new post per second",
      });
      
      syncSinglePost();
      intervalRef.current = setInterval(() => {
        syncSinglePost();
      }, 1000);
    }
  };

  useEffect(() => {
    fetchPosts();

    const channel = supabase
      .channel('posts-realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'posts' },
        () => fetchPosts()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  const totalComments = posts.reduce((sum, p) => sum + (p.comment_count || 0), 0);
  const totalPoints = posts.reduce((sum, p) => sum + p.points, 0);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container max-w-4xl mx-auto py-6 px-4">
        {/* Stats Bar */}
        {posts.length > 0 && (
          <div className="grid grid-cols-3 gap-3 mb-6 animate-fade-in">
            <div className="stat-card">
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <Newspaper className="w-4 h-4" />
                <span className="text-xs font-medium uppercase">Posts</span>
              </div>
              <p className="text-2xl font-bold gradient-text">{posts.length}</p>
            </div>
            <div className="stat-card">
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <MessageSquare className="w-4 h-4" />
                <span className="text-xs font-medium uppercase">Comments</span>
              </div>
              <p className="text-2xl font-bold gradient-text">{totalComments}</p>
            </div>
            <div className="stat-card">
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <TrendingUp className="w-4 h-4" />
                <span className="text-xs font-medium uppercase">Points</span>
              </div>
              <p className="text-2xl font-bold gradient-text">{totalPoints.toLocaleString()}</p>
            </div>
          </div>
        )}

        {/* Control Panel */}
        <div className="glass-card rounded-xl p-5 mb-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-semibold text-lg flex items-center gap-2">
                <Zap className={`w-5 h-5 ${autoSync ? 'text-primary animate-pulse-subtle' : 'text-muted-foreground'}`} />
                Live Sync Engine
              </h2>
              <p className="text-sm text-muted-foreground mt-1">
                {autoSync 
                  ? `Syncing... ${syncCount} posts fetched` 
                  : 'Fetch 1 post/second with AI enhancement'}
              </p>
              {lastPost && autoSync && (
                <p className="text-xs text-primary/80 mt-1 truncate max-w-sm flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {lastPost}
                </p>
              )}
            </div>
            
            <Button
              onClick={toggleAutoSync}
              variant={autoSync ? "destructive" : "default"}
              size="lg"
              className={`gap-2 ${!autoSync ? 'glow-button' : ''}`}
            >
              {autoSync ? (
                <>
                  <Pause className="w-5 h-5" />
                  Stop Sync
                </>
              ) : (
                <>
                  <Play className="w-5 h-5" />
                  Start Auto-Sync
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Empty State */}
        {posts.length === 0 && !loading && (
          <div className="text-center py-20 px-4 animate-fade-in">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-primary/20 to-accent/20 mb-6 animate-float">
              <Newspaper className="w-10 h-10 text-primary" />
            </div>
            <h1 className="text-3xl font-bold mb-3 gradient-text">AI-Enhanced Hacker News</h1>
            <p className="text-muted-foreground mb-8 max-w-md mx-auto leading-relaxed">
              Real HN posts enhanced with AI context and generated discussions. 
              Click "Start Auto-Sync" to begin fetching stories!
            </p>
            <div className="ai-badge mx-auto text-sm">
              <Sparkles className="w-4 h-4" />
              Powered by Pollinations AI
            </div>
          </div>
        )}

        {/* Posts List */}
        <div className="glass-card rounded-xl overflow-hidden">
          {loading ? (
            <div className="divide-y divide-border/50">
              {Array.from({ length: 5 }).map((_, i) => (
                <PostSkeleton key={i} />
              ))}
            </div>
          ) : posts.length > 0 ? (
            <div className="divide-y divide-border/50">
              {posts.map((post, index) => (
                <PostItem 
                  key={post.id} 
                  post={post} 
                  index={index} 
                  onClick={() => openPost(post)}
                />
              ))}
            </div>
          ) : null}
        </div>

        {/* Footer */}
        <footer className="text-center py-10 text-sm text-muted-foreground">
          <p className="flex items-center justify-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" />
            AI context and comments generated by Pollinations
          </p>
        </footer>
      </main>

      {/* Post Modal */}
      <PostModal
        post={selectedPost}
        comments={selectedPostComments}
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setSelectedPost(null);
          setSelectedPostComments([]);
        }}
      />
    </div>
  );
}
