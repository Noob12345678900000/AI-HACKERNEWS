import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const usernames = [
  "pg", "sama", "dang", "tptacek", "patio11", "jacobolus", "tlb", "cperciva",
  "grellas", "shykes", "antirez", "ColinWright", "jacquesm", "tokenadult",
  "mechanical_fish", "edw519", "raganwald", "swombat", "jedberg", "aaronbrethorst"
];

// Generate AI context using Pollinations
async function getAIContext(title: string, url: string | null): Promise<string> {
  try {
    const prompt = encodeURIComponent(
      `In 1-2 sentences, give insightful context about: "${title}". Be concise.`
    );
    const response = await fetch(`https://text.pollinations.ai/openai/${prompt}`);
    if (!response.ok) return '';
    return (await response.text()).trim();
  } catch {
    return '';
  }
}

// Generate a single comment
async function generateComment(title: string): Promise<string> {
  try {
    const prompts = [
      `Short HN comment (1 sentence) about: "${title}"`,
      `Brief tech observation about: "${title}"`,
      `Quick skeptical take on: "${title}"`,
    ];
    const prompt = encodeURIComponent(prompts[Math.floor(Math.random() * prompts.length)]);
    const response = await fetch(`https://text.pollinations.ai/openai/${prompt}`);
    if (!response.ok) return '';
    return (await response.text()).trim();
  } catch {
    return '';
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Fetch top story IDs
    const topStoriesRes = await fetch('https://hacker-news.firebaseio.com/v0/topstories.json');
    const topStoryIds: number[] = await topStoriesRes.json();
    
    // Get existing posts
    const { data: existingPosts } = await supabase
      .from('posts')
      .select('hn_id');
    
    const existingIds = new Set(existingPosts?.map(p => p.hn_id) || []);
    
    // Find first new story
    const newStoryId = topStoryIds.find(id => !existingIds.has(id));
    
    if (!newStoryId) {
      return new Response(
        JSON.stringify({ success: true, message: 'No new stories', post: null }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Fetch story details
    const storyRes = await fetch(`https://hacker-news.firebaseio.com/v0/item/${newStoryId}.json`);
    const story = await storyRes.json();
    
    if (!story || story.type !== 'story' || story.dead || story.deleted) {
      return new Response(
        JSON.stringify({ success: true, message: 'Story unavailable', post: null }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Processing: ${story.title}`);
    
    // Get AI context
    const aiContext = await getAIContext(story.title, story.url);
    
    // Insert post
    const { data: post, error: postError } = await supabase
      .from('posts')
      .insert({
        hn_id: story.id,
        title: story.title,
        url: story.url || null,
        author: story.by || 'unknown',
        points: story.score || 0,
        ai_context: aiContext,
        created_at: new Date(story.time * 1000).toISOString()
      })
      .select()
      .single();
    
    if (postError) {
      console.error('Post insert error:', postError);
      throw postError;
    }
    
    // Generate random comments (5-25)
    const numComments = Math.floor(Math.random() * 21) + 5;
    const comments = [];
    
    // Generate comments in parallel for speed
    const commentPromises = Array.from({ length: Math.min(numComments, 8) }, () => 
      generateComment(story.title)
    );
    
    const generatedTexts = await Promise.all(commentPromises);
    
    for (const text of generatedTexts) {
      if (text) {
        comments.push({
          post_id: post.id,
          author: usernames[Math.floor(Math.random() * usernames.length)],
          content: text,
          points: Math.floor(Math.random() * 100),
          created_at: new Date(Date.now() - Math.random() * 86400000).toISOString()
        });
      }
    }
    
    if (comments.length > 0) {
      await supabase.from('comments').insert(comments);
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        post: {
          id: post.id,
          title: story.title,
          commentsAdded: comments.length
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Sync error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
